/** Rechnet im Hintergrund: Lauf, Einflüsse zwischen den Rädern, Beiträge der Hebel und Kanäle, Unsicherheitsband. */
import { kal, TEXTE } from '#land'
import { bandLaeufe, branchenwerte, KANAELE, kaufkraft, reihe, REIHEN, typwerte, zweckwerte } from '../src/modell/ausgabe.ts'
import { buchung, GLEICHUNGEN, NG, rechne, steuern, VOR, type Lauf } from '../src/modell/modell.ts'
import type { Szenario } from '../src/modell/szenario.ts'

export const N = 40
const Q = Array.from({ length: N }, (_, i) => i)
const zusatz = GLEICHUNGEN.filter((g) => !('n' in g) && !REIHEN.some((r) => r.id === g.id))
const drehe = (m: number[][]) => m[0].map((_, i) => m.map((z) => z[i]))
export function alleReihen(z: Lauf): Record<string, number[]> {
  const aus: Record<string, number[]> = {}
  for (const r of REIHEN) aus[r.id] = reihe(z, r.id)
  for (const g of zusatz) aus[g.id] = Q.map((q) => (g.einheit === 'mrd' ? 1 : 100) * z.v[g.id][q + VOR])
  return aus
}
export function lauf(s: Szenario) {
  const z = rechne(s), b = Q.map((q) => branchenwerte(z, q)), zw = Q.map((q) => zweckwerte(z, q)), st = Q.map((q) => steuern(z, q + VOR))
  const b0 = Q.map((q) => buchung(z, q + VOR))
  return {
    reihen: alleReihen(z), gruppen: drehe(Q.map((q) => kaufkraft(z, q))), typen: drehe(Q.map((q) => typwerte(z, q))),
    branchen: { produktion: drehe(b.map((x) => x.map((y) => y.produktion))), preis: drehe(b.map((x) => x.map((y) => y.preis))), stellen: drehe(b.map((x) => x.map((y) => y.stellen))) },
    zwecke: { preis: drehe(zw.map((x) => x.map((y) => y.preis))), menge: drehe(zw.map((x) => x.map((y) => y.menge))) },
    steuern: TEXTE.steuerarten.map(([name, k]) => ({ name, werte: st.map((x) => x[k]) })),
    buchung: b0[0].zeilen.map((zl, i) => ({ name: zl.name, HH: b0.map((x) => x.zeilen[i].werte.HH), UN: b0.map((x) => x.zeilen[i].werte.UN), FI: b0.map((x) => x.zeilen[i].werte.FI), GK: b0.map((x) => x.zeilen[i].werte.GK), SV: b0.map((x) => x.zeilen[i].werte.SV), AU: b0.map((x) => x.zeilen[i].werte.AU) })),
    konvergiert: z.konvergiert,
  }
}
export type Ergebnis = ReturnType<typeof lauf>
/** Räder, deren Durchgriff gemessen wird: Was fehlt den anderen, wenn dieses Rad stillsteht? */
export const MESSRAEDER = ['leitzins', 'langzins', 'zUN', 'zWohn', 'kurs', 'w', 'pB', 'pC', 'e', 'yd', 'c', 'iu', 'iw', 'x', 'm', 'hauspreis', 'aktien', 'nutzungskosten', 'gewinn', 'netto', 'angebot', 'u', 'g']
const kurz = { ohneBranchen: true, genauigkeit: 1e-6 }
const minus = (a: Record<string, number[]>, b: Record<string, number[]>) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k].map((x, i) => x - b[k][i])]))
const kanaele = (s: Szenario) => { const v = alleReihen(rechne(s, undefined, kurz)); return KANAELE.map((k) => ({ name: k.name, beitrag: minus(v, alleReihen(rechne(s, undefined, { ...kurz, eingefroren: k.raeder }))) })) }

let neueste = 0
if (typeof document === 'undefined' && typeof self !== 'undefined') self.onmessage = async (m: MessageEvent) => {
  const { art, nr, s } = m.data as { art: string; nr: number; s: Szenario }
  neueste = Math.max(neueste, nr)
  const luft = () => new Promise((r) => setTimeout(r)) // lässt neuere Aufträge durch
  await luft(); if (nr < neueste) return
  if (art === 'lauf') { self.postMessage({ art, nr, d: lauf(s) }); return }
  if (art === 'einfluss') {
    const voll = alleReihen(rechne(s, undefined, kurz)), einfluss: Record<string, Record<string, number[]>> = {}
    for (const r of MESSRAEDER) { einfluss[r] = minus(voll, alleReihen(rechne(s, undefined, { ...kurz, eingefroren: [r] }))); await luft(); if (nr < neueste) return }
    const kan = kanaele(s); await luft(); if (nr < neueste) return
    const hebel: { id: string; beitrag: Record<string, number[]>; kanaele: ReturnType<typeof kanaele> }[] = []
    for (const id of Object.keys(s.hebel).slice(0, 8)) {
      const solo = { ...s, hebel: { [id]: (s.hebel as never)[id] } } as Szenario
      hebel.push({ id, beitrag: alleReihen(rechne(solo, undefined, kurz)), kanaele: kanaele(solo) }); await luft(); if (nr < neueste) return
    }
    self.postMessage({ art, nr, d: { einfluss, kanaele: kan, hebel, voll } }); return
  }
  if (art === 'band') {
    const g = bandLaeufe(s, {}, 100); let r = g.next()
    while (!r.done) { if (Math.round(r.value * 100) % 5 === 0) { await luft(); if (nr < neueste) return } r = g.next() }
    self.postMessage({ art, nr, d: r.value })
  }
}
export type Einfluss = { einfluss: Record<string, Record<string, number[]>>; kanaele: ReturnType<typeof kanaele>; hebel: { id: string; beitrag: Record<string, number[]>; kanaele: ReturnType<typeof kanaele> }[]; voll: Record<string, number[]> }
export { NG, kal }
