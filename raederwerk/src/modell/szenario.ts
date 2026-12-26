/** Szenario: welche Hebel stehen wo, wie lange, wer bezahlt. Ausgangswerte und Grenzen kommen vom Land. */
import { HEBEL as LANDESHEBEL } from '#land'
import type { Hebel, HebelListe, HebelName } from '../land/typen.ts'
export type { Hebel, HebelName }
export { rechtNach, RECHTSHEBEL } from '#land'
export const HEBEL: HebelListe = LANDESHEBEL

export type Finanzierung = 'schulden' | 'est' | 'mwst' | 'kuerzung'

export interface Szenario {
  hebel: Partial<Record<HebelName, number>>
  dauer: Partial<Record<HebelName, number>> // Quartale; fehlt die Angabe, gilt der Hebel dauerhaft
  finanzierung: Finanzierung
  sozialversicherung: 'zuschuss' | 'beitrag'
  zinsregel: boolean
  tarifAufRaedern: boolean
  /** Nur für Prüfungen: Größen, die auf ihrem Basispfad festgehalten werden. */
  fest?: { lang?: boolean; kurs?: boolean }
  /** Nur für Prüfungen: indirekte Steuern in Prozent des BIP, breit gestreut. */
  indirekt?: number
}
export const LEER: Szenario = { hebel: {}, dauer: {}, finanzierung: 'schulden', sozialversicherung: 'zuschuss', zinsregel: false, tarifAufRaedern: false }

/** Abweichung eines Hebels vom Ausgangswert in Quartal q (0 = erstes Quartal der Änderung). */
export function abweichung(s: Szenario, n: HebelName, q: number): number {
  const w = s.hebel[n]
  if (w === undefined || q < 0) return 0
  const d = s.dauer[n]
  return d !== undefined && q >= d ? 0 : w - (HEBEL[n]?.basis ?? w)
}

