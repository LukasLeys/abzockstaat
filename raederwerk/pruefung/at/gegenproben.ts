/** Gegenproben mit Schätzungen, an die nicht angepasst wurde. Verfehlte Bänder werden ausgewiesen. */
import { F } from '#land'
import { mindestlohnwirkung } from '../../src/modell/mindestlohn.ts'
import { rechne, VOR, Y0 } from '../../src/modell/modell.ts'
import type { Gegenprobe } from '../typen.ts'

const jahr = (r: Float64Array, a: number) => { let s = 0; for (let q = 0; q < 4; q++) s += r[VOR + 4 * (a - 1) + q]; return s / 4 }
export function gegenproben(): Gegenprobe[] {
  const aus: Gegenprobe[] = []
  const dazu = (name: string, ist: number, band: [number, number], einheit: string, anmerkung: string) =>
    aus.push({ name, ist, band, einheit, trifft: ist >= band[0] - 1e-9 && ist <= band[1] + 1e-9, anmerkung })
  /** Mehr BIP im vierten Jahr je Euro, den die Senkung im ersten Quartal kostet. */
  const multiplikator = (hebel: Parameters<typeof rechne>[0] & object) => { const z = rechne(hebel); return (jahr(z.v.y, 4) * Y0) / -z.v.steuereinnahmen[VOR] }
  const zins = rechne({ hebel: { leitzins: 3.75 }, dauer: { leitzins: 4 } })
  dazu('Leitzins ein Jahr +1 Punkt: größte BIP-Wirkung', 100 * Math.min(...zins.v.y), [-1, -0.3], '%', 'Band aus der Metaanalyse der EZB für den ganzen Euroraum. Rückwirkungen über die Partnerländer fehlen im Modell.')
  dazu('Leitzins ein Jahr +1 Punkt: Preisniveau nach vier Jahren', 100 * zins.v.pC[VOR + 15], [-0.7, -0.2], '%', 'Wie oben.')
  dazu('Öffentliche Investitionen, 1 Euro: mehr BIP im ersten Jahr', 100 * jahr(rechne({ hebel: { staatsinvest: 1 } }).v.y, 1), [0.65, 0.95], 'Euro', 'Fiskalrat (Holler, Schuster): 0,79; Band plus oder minus ein Fünftel.')
  dazu('Einkommensteuer, 1 Euro weniger: mehr BIP im vierten Jahr', multiplikator({ hebel: { grundfreibetrag: 15000 } }), [0.52, 1.12], 'Euro', 'Fiskalrat 0,65 (minus ein Fünftel), Crespo Cuaresma und Holler 1,12.')
  dazu('Lohnabgaben der Betriebe, 1 Euro weniger: mehr BIP im vierten Jahr', multiplikator({ hebel: { flaf: 1.7 } }), [0.7, 1.06], 'Euro', 'Fiskalrat 0,88, plus oder minus ein Fünftel. Dort schaffen niedrigere Lohnkosten viel mehr Stellen als hier.')
  dazu('Körperschaftsteuer, 1 Euro weniger: mehr BIP im vierten Jahr', multiplikator({ hebel: { koerperschaft: 21 } }), [0.11, 0.97], 'Euro', 'Von der Nationalbank (0,11) bis zum Fiskalrat (0,97). Die Schätzungen gehen weit auseinander.')
  // Die IHS-Studie rechnet mit Löhnen von 2024; 2.000 Euro damals entsprechen rund 2.130 Euro heute
  const ml = mindestlohnwirkung(F.mindestlohn.jeStunde(2130), 0)
  dazu('Mindestlohn 2.000 Euro zu Löhnen von 2024: betroffene Stellen', 100 * ml.betroffen, [5.8, 8.6], '%', 'IHS 2025: 7,2 Prozent, plus oder minus ein Fünftel.')
  dazu('Mindestlohn 2.000 Euro zu Löhnen von 2024: Lohnsumme', 100 * ml.gesamt, [0.56, 0.84], '%', 'IHS 2025: 0,7 Prozent, plus oder minus ein Fünftel, ohne Ausstrahlung auf höhere Löhne.')
  return aus
}
