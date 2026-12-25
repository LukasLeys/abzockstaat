/** Referenzschocks aus dem Bundesbank-Modell BbkM-DE, Technical Paper 01/2022. Wirkung in Prozent je Jahr. */
import type { Szenario } from '../src/modell/szenario.ts'
type Ziel = [groesse: string, jahr: 1 | 2 | 3 | 4 | 'min', soll: number]
export const REFERENZ: { name: string; szenario: Partial<Szenario>; ziele: Ziel[] }[] = [
  { name: 'Staatskonsum +1 % BIP', szenario: { hebel: { staatskonsum: 1 }, fest: { kurs: true } }, ziele: [['y', 1, 1.03], ['y', 2, 1.15], ['y', 3, 1.11], ['y', 4, 1.05], ['pC', 4, 0.53]] },
  { name: 'Indirekte Steuern +1 %', szenario: { indirekt: 1, fest: { kurs: true } }, ziele: [['y', 1, -0.48], ['y', 4, -0.76], ['pC', 1, 1.18], ['pC', 4, 1.24]] },
  { name: 'Zehnjahreszins +1', szenario: { hebel: { laufzeit: 1 }, fest: { kurs: true } }, ziele: [['y', 1, -0.15], ['y', 2, -0.38], ['y', 3, -0.38], ['y', 4, -0.33], ['iw', 'min', -1.78], ['pC', 4, -0.12]] },
  { name: 'Kurzfristzins +1', szenario: { hebel: { leitzins: 3.75 }, fest: { kurs: true, lang: true } }, ziele: [['y', 1, -0.02], ['y', 4, -0.11], ['iu', 'min', -0.71], ['iw', 'min', -0.37], ['pC', 4, -0.02]] },
]
