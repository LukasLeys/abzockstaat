import type { Szenario } from '../src/modell/szenario.ts'
export type Ziel = [groesse: string, jahr: 1 | 2 | 3 | 4 | 'min', soll: number]
export interface Referenz { name: string; szenario: Partial<Szenario>; ziele: Ziel[] }
export interface Gegenprobe { name: string; ist: number; band: [number, number]; einheit: string; trifft: boolean; anmerkung: string }
