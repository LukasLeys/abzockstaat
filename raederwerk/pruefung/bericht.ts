/** Prüfergebnisse eines Landes als JSON, für die Anzeige auf der Seite. */
import { gegenproben, REFERENZ } from '#pruefung'
import { rechne, VOR } from '../src/modell/modell.ts'

const jahr = (r: Float64Array, a: number) => { let s = 0; for (let q = 0; q < 4; q++) s += r[VOR + 4 * (a - 1) + q]; return (100 * s) / 4 }
const NAMEN: Record<string, string> = { y: 'BIP', pC: 'Verbraucherpreise', iu: 'Unternehmensinvestitionen', iw: 'Wohnungsbau' }
const vorbild = REFERENZ.map((r) => { const z = rechne(r.szenario); return { name: r.name, zeilen: r.ziele.map(([id, art, soll]) => {
  const w = [1, 2, 3, 4, 5].map((a) => jahr(z.v[id], a))
  return { groesse: `${NAMEN[id]}, ${art === 'min' ? 'Tiefpunkt' : `Jahr ${art}`}`, soll, ist: +(art === 'min' ? Math.min(...w) : w[art - 1]).toFixed(2) } }) } })
console.log(JSON.stringify({ vorbild, empirie: gegenproben() }))
