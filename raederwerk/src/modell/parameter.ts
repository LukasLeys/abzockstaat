/** Form der Stellgrößen. Werte, Bänder und Quellen stehen im Länderpaket. */
import { PARAMETER } from '#land'
export type Status = 'geprüft' | 'entnommen' | 'übernommen' | 'Annahme' | 'kalibriert'
export interface Parameter { name: string; wert: number; band: [number, number]; status: Status; quelle?: number; einheit?: string }
export function P(name: string, wert: number, unten: number, oben: number, status: Status, quelle?: number, einheit?: string): Parameter {
  return { name, wert, band: [unten, oben], status, quelle, einheit }
}
export type ParamName = keyof typeof PARAMETER
export type Werte = Record<ParamName, number>
export const zentralwerte = (): Werte =>
  Object.fromEntries(Object.entries(PARAMETER).map(([k, p]) => [k, p.wert])) as Werte
