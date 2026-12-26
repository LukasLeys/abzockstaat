/**
 * Passt die nicht beobachtbaren Parameter (Status „kalibriert“) an die Referenzschocks der
 * jeweiligen Notenbank an. Aufruf: node [--conditions=at] daten/anpassen.ts [Sekunden]
 * Das Ergebnis wird ausgegeben und von Hand in src/land/<land>/parameter.ts übernommen.
 */
import { rechne, VOR } from '../src/modell/modell.ts'
import { PARAMETER } from '#land'
import type { ParamName, Werte } from '../src/modell/parameter.ts'
import { REFERENZ } from '#pruefung'

const namen = (Object.keys(PARAMETER) as ParamName[]).filter((k) => PARAMETER[k].status === 'kalibriert')
const start = Object.fromEntries(namen.map((k) => [k, PARAMETER[k].wert])) as Partial<Werte>
const jahr = (r: Float64Array, a: number) => { let s = 0; for (let q = 0; q < 4; q++) s += r[VOR + 4 * (a - 1) + q]; return (100 * s) / 4 }

function fehler(p: Partial<Werte>, zeigen = false): number {
  let f = 0
  for (const ref of REFERENZ) {
    const z = rechne(ref.szenario, p, { ohneBranchen: true })
    if (!z.konvergiert) return 1e6
    for (const [id, art, soll] of ref.ziele) {
      const w = [1, 2, 3, 4].map((a) => jahr(z.v[id], a))
      const ist = art === 'min' ? Math.min(...w, jahr(z.v[id], 5)) : w[art - 1]
      const e = (ist - soll) / Math.max(Math.abs(soll), 0.05)
      f += e * e + (Math.abs(e) > 0.3 ? 20 * (Math.abs(e) - 0.3) ** 2 : 0)
      if (zeigen) console.log(ref.name.padEnd(22), id.padEnd(4), String(art).padEnd(4), 'Soll', soll.toFixed(2), 'Ist', ist.toFixed(2), Math.abs(e) > 1 / 3 ? '  <<<' : '')
    }
  }
  // Schwache Bindung an die Ausgangswerte, damit kein Parameter ohne Not davonläuft
  for (const k of namen) f += 0.05 * Math.log(p[k]! / start[k]!) ** 2
  return f
}
let bester = { ...start }, f = fehler(bester)
const schritt = Object.fromEntries(namen.map((k) => [k, 0.3]))
const ende = Date.now() + 1000 * Number(process.argv[2] ?? 50)
while (Date.now() < ende && Math.max(...Object.values(schritt)) > 0.01)
  for (const k of namen) for (const r of [1, -1]) {
    const neu = { ...bester, [k]: bester[k]! * Math.exp(r * schritt[k]) }
    if (['ueberwaelzung', 'lohnPreis', 'kurzUN', 'kurzWohn'].includes(k) && neu[k]! > 1) continue
    const g = fehler(neu)
    if (g < f) { bester = neu; f = g; schritt[k] *= 1.3; break }
    if (r === -1) schritt[k] *= 0.6
  }
fehler(bester, true)
console.log('Fehler', f.toFixed(3))
console.log(JSON.stringify(Object.fromEntries(namen.map((k) => [k, +bester[k]!.toPrecision(2)]))))
