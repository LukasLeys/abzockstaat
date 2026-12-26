/**
 * Referenzschocks für Österreich, Wirkung in Prozent je Jahr.
 * Zinsen und Weltnachfrage: OeNB-Modell AQM (Working Paper 132, 2006), indirekte Steuern dort Tabelle 5,
 * auf 1 Prozent des BIP umgerechnet. Staatskonsum: Holler/Schuster für den Fiskalrat; das ältere
 * OeNB-Modell liegt mit 1,6 bis 1,9 mehr als doppelt so hoch.
 */
import type { Referenz } from '../typen.ts'
export const REFERENZ: Referenz[] = [
  { name: 'Staatskonsum +1 % BIP (Fiskalrat)', szenario: { hebel: { staatskonsum: 1 }, fest: { kurs: true } }, ziele: [['y', 1, 0.7], ['y', 2, 0.67], ['y', 4, 0.65]] },
  { name: 'Indirekte Steuern +1 %', szenario: { indirekt: 1, fest: { kurs: true } }, ziele: [['y', 1, -0.23], ['y', 3, -0.5], ['pC', 3, 1.5]] },
  { name: 'Leitzins +1, zwei Jahre', szenario: { hebel: { leitzins: 3.75 }, dauer: { leitzins: 8 } }, ziele: [['y', 1, -0.19], ['y', 2, -0.19], ['y', 3, -0.12], ['pC', 2, -0.17], ['pC', 4, -0.17], ['iu', 'min', -0.55]] },
  { name: 'Weltnachfrage +1 %', szenario: { hebel: { weltnachfrage: 1 } }, ziele: [['y', 1, 0.29], ['y', 2, 0.4], ['y', 4, 0.5], ['pC', 2, 0.13], ['pC', 4, 0.4]] },
]
