/** Empirische Gegenproben. Ergebnis wird öffentlich ausgewiesen, auch wenn ein Band verfehlt wird. */
import { rechne, VOR } from '../src/modell/modell.ts'
import { mindestlohnwirkung } from '../src/modell/mindestlohn.ts'
import { zentralwerte } from '../src/modell/parameter.ts'
import kal from '../src/modell/kalibrierung.json' with { type: 'json' }

export interface Gegenprobe { name: string; ist: number; band: [number, number]; einheit: string; trifft: boolean; anmerkung: string }
export function gegenproben(): Gegenprobe[] {
  const aus: Gegenprobe[] = []
  const dazu = (name: string, ist: number, band: [number, number], einheit: string, anmerkung: string) =>
    aus.push({ name, ist, band, einheit, trifft: ist >= band[0] - 1e-9 && ist <= band[1] + 1e-9, anmerkung })
  const zins = rechne({ hebel: { leitzins: 3.75 }, dauer: { leitzins: 4 } })
  dazu('Leitzins ein Jahr +1 Punkt: größte BIP-Wirkung', 100 * Math.min(...zins.v.y), [-1, -0.3], '%', 'Band aus der Metaanalyse der EZB für den ganzen Euroraum. Rückwirkungen über die Partnerländer fehlen im Modell.')
  dazu('Leitzins ein Jahr +1 Punkt: Preisniveau nach vier Jahren', 100 * zins.v.pC[VOR + 15], [-0.7, -0.2], '%', 'Wie oben. Das Bundesbank-Modell, an dem die Parameter hängen, reagiert auf Zinsen ebenfalls schwach.')
  const mw = rechne({ hebel: { mwst: 16, mwstErm: 5 }, dauer: { mwst: 2, mwstErm: 2 } })
  let s = 0, g = 0
  kal.zwecke.forEach((z, k) => { const a = z.ausgaben * (z.regel + z.ermaessigt); s += a * mw.vek.pZ[k][VOR + 1] / Math.max(0.3, z.regel + z.ermaessigt); g += a })
  dazu('Mehrwertsteuersenkung 2020: Preise der betroffenen Güter', (100 * s) / g, [-2.4, -1.5], '%', 'ZEW-Gutachten 2021.')
  // Von 10,45 auf 12 Euro sind 14,8 Prozent; gerechnet als gleich großer Schritt ab dem heutigen Mindestlohn
  const m = 13.9 * (12 / 10.45), ml = rechne({ hebel: { mindestlohn: m } }), w = mindestlohnwirkung(m, zentralwerte().mlAusstrahlung)
  dazu('Mindestlohn +15 % (wie 2022 auf 12 Euro): Beschäftigte', 1000 * kal.arbeit.erwerbstaetige * ml.v.mlStellen[VOR + 7], [-150, 0], 'Tausend', 'Mindestlohnkommission und IAB. Reguläre Stellen reagieren kaum, Minijobs etwas.')
  dazu('Mindestlohn +15 %: Stundenlöhne knapp darüber', 100 * w.lohnDarueber, [3, 4], '%', 'Ausstrahlung auf Stellen bis zum 1,33-Fachen des Mindestlohns; bei 12 Euro waren das Löhne bis 16 Euro. Der Parameter ist an dieses Band angepasst, also keine unabhängige Probe.')
  return aus
}
