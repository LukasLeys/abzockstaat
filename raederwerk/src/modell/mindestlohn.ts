/**
 * Mindestlohn: Lohnverteilung je Branche, Lohnlücke und Ausstrahlung.
 * Lognormale Stundenlöhne, so gestreckt, dass der amtliche Niedriglohnanteil getroffen wird.
 */
import kal from './kalibrierung.json' with { type: 'json' }
import { RECHT_2026 } from './recht.ts'

const M0 = RECHT_2026.mindestlohn
const SCHWELLE = (19.39 * 2) / 3 // Niedriglohnschwelle der Verdiensterhebung 2022
/** Lohnwachstum von der Erhebung bis 2026; trifft die IAB-Angabe, dass 13,90 Euro rund 10 Prozent der Stellen berühren. */
export const FORTSCHREIBUNG = 1.29
const N = 200
/** Stellen nahe am Mindestlohn sind häufig Teilzeit- und Minijobs; so stimmt auch die IAB-Angabe zur Lohnsumme. */
const stunden = (lohn: number) => (lohn < 1.05 * M0 ? 0.65 : 1)

function phi(x: number): number { // Verteilungsfunktion der Normalverteilung
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989423 * Math.exp((-x * x) / 2)
  const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return x > 0 ? 1 - q : q
}
function quantilNormal(u: number): number {
  let a = -6, b = 6
  for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (phi(m) < u) a = m; else b = m }
  return (a + b) / 2
}
const Z = Array.from({ length: N }, (_, i) => quantilNormal((i + 0.5) / N))
export const LOEHNE = kal.branchen.map((b) => {
  const med = b.stundenlohn * FORTSCHREIBUNG
  const sigma = Math.max(0.2, Math.min(0.6, Math.log(b.stundenlohn / SCHWELLE) / -quantilNormal(Math.min(0.49, b.niedriglohn))))
  const s = b.stundenlohn <= SCHWELLE ? 0.3 : sigma
  return Z.map((z) => med * Math.exp(s * z))
})

export interface Mindestlohnwirkung {
  lohnsumme: Float64Array // relative Änderung der Lohnsumme je Branche
  betroffen: number // Anteil der Stellen unter dem neuen Mindestlohn
  gesamt: number // relative Änderung der gesamten Lohnsumme
  lohnDerBetroffenen: number // mittlere Lohnänderung der betroffenen Stellen
  lohnDarueber: number // mittlere Lohnänderung der Stellen zwischen dem neuen Mindestlohn und seinem 1,33-Fachen
}
export function mindestlohnwirkung(m: number, rho: number): Mindestlohnwirkung {
  const n = kal.branchen.length
  const aus = new Float64Array(n)
  let koepfe = 0, betroffen = 0, summeAlt = 0, summeNeu = 0, plusBetroffen = 0, unten = 0, plusUnten = 0
  const d = m - M0
  for (let b = 0; b < n; b++) {
    const g = kal.branchen[b].personen
    let alt = 0, neu = 0
    for (const x of LOEHNE[b]) {
      const w0 = Math.max(x, M0)
      let w1 = Math.max(w0, m)
      if (d < 0 && x < M0) w1 = w0 + 0.5 * (Math.max(x, m) - M0) // Löhne sinken nur zur Hälfte
      if (d > 0) {
        const oben = 1.33 * m
        if (w0 < oben) { w1 = Math.max(w1, w0 + rho * d * Math.min(1, (oben - w0) / (oben - m))); if (w0 >= m) { unten += g; plusUnten += g * (w1 / w0 - 1) } }
        if (w0 < m) { betroffen += g / N; plusBetroffen += (g / N) * (w1 / w0 - 1) }
      }
      alt += w0 * stunden(w0)
      neu += w1 * stunden(w0)
    }
    aus[b] = neu / alt - 1
    koepfe += g
    summeAlt += g * alt
    summeNeu += g * neu
  }
  return { lohnsumme: aus, betroffen: betroffen / koepfe, gesamt: summeNeu / summeAlt - 1, lohnDerBetroffenen: betroffen ? plusBetroffen / betroffen : 0, lohnDarueber: unten ? plusUnten / unten : 0 }
}
/** Verteilung der Mindestlohnwirkung auf die zwölf Einkommensgruppen (Annahme nach dem Anteil niedriger Stundenlöhne). */
export const GRUPPENGEWICHT = [0.17, 0.19, 0.17, 0.14, 0.11, 0.08, 0.06, 0.04, 0.03, 0.01, 0, 0]
