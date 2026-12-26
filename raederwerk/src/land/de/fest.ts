/** Feste Größen für Deutschland, die weder Steuerrecht noch Stellgröße sind. */
import type { Festwerte } from '../typen.ts'
import { RECHT } from './recht.ts'

export const F: Festwerte = {
  id: 'de',
  grundsicherung: 62, // Bürgergeld, Grundsicherung im Alter, Wohngeld, Kinderzuschlag; Haushaltsansätze 2024, gerundet
  agAnteil: 0.45, anAnteil: 0.55,
  euroGewicht: 0.28,
  tarifindex: 0,
  rentenNach: 'lohn',
  gewinnsteuerSatz: 0.30175, // 15 Prozent mal 1,055 plus Messzahl 3,5 mal Hebesatz 410
  gewinnsteuer: (h) => ((15 + h('koerperschaft')) * (1 + (5.5 + h('soli')) / 100) + 0.035 * (410 + h('gewerbe')) - (15 * 1.055 + 0.035 * 410)) / 100,
  gewinnsteuerLohn: { hebel: 'gewerbe', je: 0.035, netto: 0.7 },
  mwst: [{ hebel: 'mwst', satz: 0.19, feld: 'regel' }, { hebel: 'mwstErm', satz: 0.07, feld: 'ermaessigt' }],
  mwstBasis: 1330, mwstHaushalte: 0.72, mwstEffizienz: 0.94,
  verbrauchsteuern: 95,
  lohnabgaben: 0, lohnabgabenSatz: 1,
  sachleistungenSV: 362, zuschussSV: 130,
  zinsen: { einlagen: 0.0125, un: 0.034, wohn: 0.023, konsum: 0.072, staat: 0.017 },
  bindungWohn: 0.03,
  schuldenregel: 'quote',
  schuldInland: 0.55,
  grenz: { kapital: 0.26, selbst: 0.3, rente: 0.1, renteBeitrag: 0.12 },
  // Die Fortschreibung trifft die IAB-Angabe, dass 13,90 Euro rund 10 Prozent der Stellen berühren
  mindestlohn: { basis: RECHT.mindestlohn, jeStunde: (w) => w, schwelle: (19.39 * 2) / 3, fortschreibung: 1.29, minijobAnteil: 0.45 },
}
