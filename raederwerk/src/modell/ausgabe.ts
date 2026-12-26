/** Auswertung eines Laufs: Zeitreihen, Verteilung, Kanäle und Unsicherheitsband. */
import { F, kal, PARAMETER, TEXTE } from '#land'
import { EINS, GITTER, lies, MASSE } from './haushalte.ts'
import { EINKOMMEN0, KONTEN0, NB, NG, NT, NZ, QUARTALE, rechne, SKALA, T0, tarifZeile, VOR, type Ergebnis, type Lauf } from './modell.ts'
import { zentralwerte, type ParamName, type Werte } from './parameter.ts'
import type { Szenario } from './szenario.ts'

/** Zeitreihen, die Oberfläche und Export anbieten. Faktor 100 macht aus Anteilen Prozent. */
export const REIHEN: { id: string; name: string; einheit: '%' | 'Pkt.' | 'Mrd. €'; gruppe: string }[] = [
  { id: 'y', name: 'Bruttoinlandsprodukt', einheit: '%', gruppe: 'Wirtschaftsleistung' },
  { id: 'c', name: 'Privater Konsum', einheit: '%', gruppe: 'Wirtschaftsleistung' },
  { id: 'g', name: 'Staatskonsum', einheit: '%', gruppe: 'Wirtschaftsleistung' },
  { id: 'iu', name: 'Unternehmensinvestitionen', einheit: '%', gruppe: 'Wirtschaftsleistung' },
  { id: 'iw', name: 'Wohnungsbau', einheit: '%', gruppe: 'Wirtschaftsleistung' },
  { id: 'x', name: 'Exporte', einheit: '%', gruppe: 'Wirtschaftsleistung' },
  { id: 'm', name: 'Importe', einheit: '%', gruppe: 'Wirtschaftsleistung' },
  { id: 'luecke', name: 'Produktionslücke', einheit: '%', gruppe: 'Wirtschaftsleistung' },
  { id: 'pC', name: 'Verbraucherpreise', einheit: '%', gruppe: 'Preise und Löhne' },
  { id: 'inflation', name: 'Inflationsrate', einheit: 'Pkt.', gruppe: 'Preise und Löhne' },
  { id: 'w', name: 'Bruttolohn je Stunde', einheit: '%', gruppe: 'Preise und Löhne' },
  { id: 'nettoReal', name: 'Nettolohn, real', einheit: '%', gruppe: 'Preise und Löhne' },
  { id: 'e', name: 'Erwerbstätige', einheit: '%', gruppe: 'Arbeit und Einkommen' },
  { id: 'u', name: 'Arbeitslosenquote', einheit: 'Pkt.', gruppe: 'Arbeit und Einkommen' },
  { id: 'ydReal', name: 'Kaufkraft der Haushalte', einheit: '%', gruppe: 'Arbeit und Einkommen' },
  { id: 'gewinn', name: 'Unternehmensgewinne', einheit: '%', gruppe: 'Arbeit und Einkommen' },
  { id: 'leitzins', name: 'Leitzins', einheit: 'Pkt.', gruppe: 'Zinsen und Kredit' },
  { id: 'langzins', name: 'Zehnjahreszins', einheit: 'Pkt.', gruppe: 'Zinsen und Kredit' },
  { id: 'zUN', name: 'Zins Unternehmenskredite', einheit: 'Pkt.', gruppe: 'Zinsen und Kredit' },
  { id: 'zWohn', name: 'Bauzins', einheit: 'Pkt.', gruppe: 'Zinsen und Kredit' },
  { id: 'kreditUN', name: 'Unternehmenskredite', einheit: '%', gruppe: 'Zinsen und Kredit' },
  { id: 'kreditWohn', name: 'Baukredite', einheit: '%', gruppe: 'Zinsen und Kredit' },
  { id: 'kreditKonsum', name: 'Konsumkredite', einheit: '%', gruppe: 'Zinsen und Kredit' },
  { id: 'hauspreis', name: 'Hauspreise', einheit: '%', gruppe: 'Vermögen und Außenwert' },
  { id: 'aktien', name: 'Aktienkurse', einheit: '%', gruppe: 'Vermögen und Außenwert' },
  { id: 'kurs', name: 'Außenwert des Euro', einheit: '%', gruppe: 'Vermögen und Außenwert' },
  { id: 'steuereinnahmen', name: 'Steuern und Beiträge', einheit: 'Mrd. €', gruppe: 'Staat' },
  { id: 'saldo', name: 'Haushaltssaldo', einheit: 'Mrd. €', gruppe: 'Staat' },
  { id: 'schuldenquote', name: 'Schuldenquote', einheit: 'Pkt.', gruppe: 'Staat' },
  { id: 'gini', name: 'Ungleichheit (Gini × 100)', einheit: 'Pkt.', gruppe: 'Arbeit und Einkommen' },
]
for (const r of REIHEN) r.name = TEXTE.reihen[r.id] ?? r.name
const anteile = kal.gruppen.map((g) => g.anteil)
/** Gini-Koeffizient zwischen den zwölf Gruppen, gewichtet nach Köpfen. */
function gini(einkommen: number[]): number {
  const s = einkommen.reduce((a, b) => a + b, 0)
  const ord = einkommen.map((e, i) => [e / anteile[i], e / s, anteile[i]]).sort((a, b) => a[0] - b[0])
  let kum = 0, flaeche = 0
  for (const [, e, a] of ord) { flaeche += a * (2 * kum + e); kum += e }
  return 1 - flaeche
}
const GINI0 = gini(EINKOMMEN0.map((e) => e.netto))

/** Eine Zeitreihe über 40 Quartale in Anzeigeeinheiten. */
const lohnsummen = kal.branchen.map((b) => b.produktion * b.lohnAnteil), lohnsumme0 = lohnsummen.reduce((a, b) => a + b, 0)
export function reihe(z: Lauf, id: string): number[] {
  const { v, vek } = z
  const f = (g: (t: number) => number) => Array.from({ length: QUARTALE }, (_, q) => g(q + VOR))
  if (id === 'inflation') return f((t) => 100 * (v.pC[t] - v.pC[t - 4]))
  // Angezeigt wird der Durchschnittslohn: allgemeine Lohnentwicklung und Mindestlohnwirkung zusammen
  if (id === 'w') return f((t) => 100 * ((1 + v.w[t]) * (1 + vek.mlBranche.reduce((s, m, j) => s + m[t] * lohnsummen[j], 0) / lohnsumme0) - 1))
  if (id === 'gini') return f((t) => 100 * (gini(EINKOMMEN0.map((e, g) => (e.netto * (1 + vek.yd[g][t])) / (1 + vek.pG[g][t]))) - GINI0))
  if (id === 'nettoReal') return f((t) => { let s = 0, b = 0; for (let g = 0; g < NG; g++) { const n = EINKOMMEN0[g].lohn; b += n; s += n * vek.netto[g][t] } return 100 * ((1 + s / b) / (1 + v.pC[t]) - 1) })
  return f((t) => (id === 'steuereinnahmen' || id === 'saldo' || id === 'schulden' ? 1 : 100) * v[id][t])
}
/** Kaufkraft je Einkommensgruppe, Änderung in Prozent. */
export const kaufkraft = (z: Lauf, q: number): number[] => Array.from({ length: NG }, (_, g) => 100 * ((1 + z.vek.yd[g][q + VOR]) / (1 + z.vek.pG[g][q + VOR]) - 1))
export const branchenwerte = (z: Lauf, q: number) => Array.from({ length: NB }, (_, j) => ({
  name: kal.branchen[j].name, produktion: 100 * z.vek.xB[j][q + VOR], preis: 100 * z.vek.pB[j][q + VOR],
  lohn: 100 * ((1 + z.v.w[q + VOR]) * (1 + z.vek.mlBranche[j][q + VOR]) - 1), stellen: 1000 * kal.branchen[j].personen * z.vek.eB[j][q + VOR],
}))
export const zweckwerte = (z: Lauf, q: number) => Array.from({ length: NZ }, (_, k) => ({ name: kal.zwecke[k].name, preis: 100 * z.vek.pZ[k][q + VOR], menge: 100 * z.vek.cZ[k][q + VOR] }))

/** Kaufkraft je Haushaltstyp, Änderung in Prozent. */
export function typwerte(z: Lauf, q: number): number[] {
  const t = q + VOR, { v } = z, m = MASSE.typ, kapital = m.kapital.reduce((a, b) => a + b, 0)
  const preis = [v.pC[t], z.vek.pG[2][t], v.pC[t], v.pC[t], z.vek.pG[4][t], z.vek.pG[0][t]]
  return Array.from({ length: NT }, (_, i) => {
    let ml = 0, ls = 0
    for (let g = 0; g < NG; g++) { ls += EINKOMMEN0[g].lohn; ml += EINKOMMEN0[g].lohn * z.vek.mlGruppe[g][t] }
    const w = (1 + v.w[t]) * (1 + ml / ls) * (1 + v.stunden[t]), nominal = (1 + v.y[t]) * (1 + v.pY[t])
    const netto = (T: typeof T0.typ, basis: boolean) => {
      const x = basis ? 1 : w, l = m.lohn[i] * SKALA.lohn
      const st = basis ? T.steuer[i][EINS] : tarifZeile(z, t, 'steuer', i, x, 'typ')
      return l * x * (basis ? 1 : 1 + 0.65 * v.e[t]) + m.selbst[i] * (basis ? 1 : nominal) + T.rente[i] * (basis ? 1 : 1 + v.rentenanpassung[t]) +
        ((KONTEN0.dividendeErhaelt.HH * m.kapital[i]) / kapital) * (basis ? 1 : 1 + v.dividende[t]) - SKALA.steuer * st - SKALA.beitragAN * lies(T.beitragAN[i], x) +
        SKALA.grundsicherung * lies(T.grundsicherung[i], x) * (basis ? 1 : 1 + 0.5 * v.pC[t - 3]) + T.kindergeld[i][EINS] -
        (basis ? 0 : (v.estZusatz[t] * T0.typ.steuer[i][EINS] * SKALA.steuer) / KONTEN0.est + (0.5 * v.svZusatz[t] * T0.typ.beitragAN[i][EINS] * SKALA.beitragAN) / (F.anAnteil * KONTEN0.beitraege))
    }
    return 100 * (netto(z.T.typ, false) / netto(T0.typ, true) / (1 + preis[i]) - 1)
  })
}

/** Kanäle: Welche Räder werden angehalten, um ihren Beitrag zu messen? */
export const KANAELE: { name: string; raeder: string[] }[] = [
  { name: 'Wechselkurs', raeder: ['kurs'] },
  { name: 'Kapitalkosten der Betriebe', raeder: ['nutzungskosten'] },
  { name: 'Wohnungsbau', raeder: ['iw'] },
  { name: 'Aktienkurse und Hauspreise', raeder: ['aktien', 'hauspreis'] },
  { name: 'Löhne', raeder: ['w'] },
  { name: 'Verbraucherpreise', raeder: ['pZ'] },
  { name: 'Einkommen der Haushalte', raeder: ['yd'] },
  { name: 'Arbeitsangebot', raeder: ['angebot'] },
]
export function kanaele(s: Partial<Szenario>, p: Partial<Werte> | undefined, id: string, q: number) {
  const voll = reihe(rechne(s, p, { ohneBranchen: true, genauigkeit: 1e-7 }), id)[q]
  const teile = KANAELE.map((k) => ({ name: k.name, beitrag: voll - reihe(rechne(s, p, { ohneBranchen: true, genauigkeit: 1e-7, eingefroren: k.raeder }), id)[q] }))
  return { voll, teile, rest: voll - teile.reduce((a, b) => a + b.beitrag, 0) }
}

/** Zufallszahlen mit festem Startwert (mulberry32), damit das Band bei jedem Aufruf gleich ist. */
function zufall(saat: number) { return () => { saat = (saat + 0x6d2b79f5) | 0; let t = Math.imul(saat ^ (saat >>> 15), 1 | saat); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
function dreieck(u: number, a: number, c: number, b: number): number {
  if (b === a) return a
  const f = (c - a) / (b - a)
  return u < f ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c))
}
export interface Band { unten: Record<string, number[]>; oben: Record<string, number[]>; laeufe: number; verworfen: number }
/** Zieht Parameter aus ihren Bändern. Tempoparameter bleiben fest; das Band zeigt die Unsicherheit über die Stärke. */
export function* bandLaeufe(s: Partial<Szenario>, eigene: Partial<Werte> = {}, n = 200, ids = REIHEN.map((r) => r.id)): Generator<number, Band> {
  const w = zufall(20261225), mitte = { ...zentralwerte(), ...eigene }
  const namen = (Object.keys(PARAMETER) as ParamName[]).filter((k) => !k.startsWith('tempo') && !(k in eigene))
  const sammlung = Object.fromEntries(ids.map((id) => [id, [] as number[][]]))
  let verworfen = 0
  for (let i = 0; i < n; i++) {
    const p = { ...mitte }
    for (const k of namen) { const [a, b] = PARAMETER[k].band; p[k] = dreieck(w(), a, Math.min(b, Math.max(a, mitte[k])), b) }
    const z = rechne(s, p, { ohneBranchen: true, genauigkeit: 1e-6 })
    if (z.konvergiert) for (const id of ids) sammlung[id].push(reihe(z, id)); else verworfen++
    yield (i + 1) / n
  }
  const unten: Band['unten'] = {}, oben: Band['oben'] = {}
  for (const id of ids) {
    const spalten = Array.from({ length: QUARTALE }, (_, q) => sammlung[id].map((r) => r[q]).sort((a, b) => a - b))
    unten[id] = spalten.map((x) => x[Math.floor(0.1 * (x.length - 1))]); oben[id] = spalten.map((x) => x[Math.ceil(0.9 * (x.length - 1))])
  }
  return { unten, oben, laeufe: n - verworfen, verworfen }
}
export { GITTER, type Ergebnis }
