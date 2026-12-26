/** Angaben je Land, die nicht aus den Eurostat-Tabellen kommen: Recht, Haushaltszahlen, Steueranteile. */
import type { Abrechnung, Haushalt } from '../src/land/typen.ts'
import * as de from '../src/land/de/recht.ts'
import * as at from '../src/land/at/recht.ts'

interface Landdaten {
  abrechnen: (h: Haushalt) => Abrechnung
  investitionen: number // Bruttoanlageinvestitionen insgesamt, Mrd. Euro
  mwstSaetze: number[]
  mwstAnteile: number[][] // je Konsumzweck: Anteil der Ausgaben zu jedem Satz (Rechtsstand 2026)
  verbrauchsteuern: number[] // je Konsumzweck, Mrd. Euro 2022
  haushalte: { single: number; allein: number; paar: number; familie: number; rentner1: number; rentner2: number } // Mio.
  hilfsbezieher: { single: number; allein: number; paar: number; familie: number; rentner: number } // Mio. Haushalte
  miete: (koepfe: number) => number
  nurBezieher: boolean; mindestrente: (koepfe: number) => number
  fortschreibung: number
  wohnkredite: number; unternehmenskredite?: number
  arbeitslose: number; quote: number
  beitraege: (st: (sektor: string, posten: string) => number) => number
}
const HD = 41.7, HA = 4.19
export const LANDDATEN: Record<'de' | 'at', Landdaten> = {
  de: {
    abrechnen: (h) => de.abrechnen(h, de.RECHT),
    investitionen: 916.8,
    mwstSaetze: [0.19, 0.07],
    mwstAnteile: [[0.12, 0.88], [1, 0], [1, 0], [0.05, 0.03], [0.93, 0.07], [0.95, 0], [0.45, 0.05], [0.85, 0.09], [0.97, 0], [0.6, 0.18], [0.3, 0.68], [0.32, 0.01]],
    verbrauchsteuern: [0, 17.5, 0, 0, 8.5, 0, 0, 24.5, 0, 0, 0, 9.5], // Tabak, Alkohol; Strom, Gas; Kraftstoffe; Versicherungsteuer
    // Mikrozensus und EU-SILC; Haushalte mit drei und mehr Erwachsenen den Paaren zugeschlagen
    haushalte: { single: 0.265 * HD, allein: 1.75, paar: (0.162 + 0.042) * HD, familie: (0.073 + 0.075 + 0.026 + 0.021) * HD, rentner1: 0.15 * HD, rentner2: 0.144 * HD },
    hilfsbezieher: { single: 1.75, allein: 0.5, paar: 0.18, familie: 0.42, rentner: 0.72 }, // Bedarfsgemeinschaften nach SGB II und XII
    miete: (k) => 500 + 155 * (k - 1),
    nurBezieher: false, mindestrente: () => 0,
    fortschreibung: 1.07,
    wohnkredite: 1600,
    arbeitslose: 2.79, quote: 6.0,
    beitraege: (st) => st('S1314', 'D61REC'),
  },
  at: {
    abrechnen: (h) => at.abrechnen(h, at.RECHT),
    investitionen: 118.992,
    // Regelsatz 20, ermäßigt 10 (samt den wenigen Gütern zu 13), Grundnahrungsmittel seit 1.7.2026 4,9 Prozent.
    // Anteile aus der Güterliste des Gesetzes geschätzt; Mieten für Eigentümer sind steuerfrei.
    mwstSaetze: [0.2, 0.1, 0.049],
    mwstAnteile: [[0.11, 0.57, 0.32], [1, 0, 0], [1, 0, 0], [0.06, 0.33, 0], [0.93, 0.07, 0], [0.97, 0, 0], [0.08, 0.3, 0], [0.85, 0.13, 0], [0.97, 0, 0], [0.6, 0.2, 0], [0.33, 0.65, 0], [0.35, 0.02, 0]],
    verbrauchsteuern: [0, 2.4, 0, 0, 0.6, 0, 0, 3.6, 0, 0, 0, 1.4], // Tabak, Alkohol; Energieabgabe; Mineralölsteuer, NoVA; Versicherungsteuer
    haushalte: { single: 0.245 * HA, allein: 0.027 * HA, paar: (0.164 + 0.036) * HA, familie: (0.087 + 0.084 + 0.035 + 0.032) * HA, rentner1: 0.14 * HA, rentner2: (0.125 + 0.025) * HA },
    // Haushalte mit drei und mehr Erwachsenen: 3,6 Prozent bei den Paaren, 2,5 Prozent bei den Pensionistenpaaren
    hilfsbezieher: { single: 0.07, allein: 0.012, paar: 0.008, familie: 0.02, rentner: 0 }, // Sozialhilfe; die Ausgleichszulage folgt aus den Pensionen
    miete: (k) => 480 + 130 * (k - 1),
    nurBezieher: true, mindestrente: (k) => 0.6 * 14 * (k === 1 ? at.RECHT.ausgleichszulage_m : at.RECHT.ausgleichszulagePaar_m),
    fortschreibung: 1.1,
    wohnkredite: 134, unternehmenskredite: 216, // EZB, Bestände Oktober 2026
    arbeitslose: 0.298, quote: 7.0, // AMS, nationale Berechnung 2024
    beitraege: (st) => st('S13', 'D611REC') + st('S13', 'D613REC'), // samt Arbeitslosenbeitrag, den in Österreich der Bund verbucht
  },
}
