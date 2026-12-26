/** Texte, die nur für Deutschland gelten. */
import type { Gleichungstext, Landestexte } from '../typen.ts'
import type { Szenario } from '../../modell/szenario.ts'

const zahl = (x: number) => Math.round(x)
export const TEXTE: Landestexte = {
  land: 'Deutschland', inLand: 'in Deutschland', genitiv: 'Deutschlands', adjektiv: 'deutschen',
  steuerarten: [['Einkommensteuer', 'est'], ['Unternehmensteuern', 'unternehmen'], ['Mehrwertsteuer', 'mwst'], ['Verbrauchsteuern', 'verbrauch'], ['Übrige Steuern', 'sonstige'], ['Sozialbeiträge', 'beitraege']],
  typen: ['Alleinstehende', 'Alleinerziehende', 'Paare ohne Kind', 'Paare mit Kindern', 'Rentnerhaushalte', 'Grundsicherung'],
  reihen: {}, woerter: [],
  vorbild: 'dem Modell der Bundesbank', vorbildKurz: 'Bundesbank',
  zinsregel: 'EZB reagiert auf Deutschland', tarifAufRaedern: 'Steuertarif steigt mit den Preisen', svAusgleich: 'Sozialkassen gleichen über Beiträge aus, nicht über den Bund',
  finEst: 'Höhere oder niedrigere Einkommensteuer', finMwst: 'Höhere oder niedrigere Mehrwertsteuer',
  verbraucherHinweis: 'Verbraucherpreise nach Zweck, einschließlich Mehrwert- und Verbrauchsteuern.',
  lohnHinweis: 'Die Kurve zeigt den Durchschnittslohn, also einschließlich der Wirkung des Mindestlohns. Die Formel beschreibt die allgemeine Lohnentwicklung.',
  pruefSatz: 'An die Rechnungen der Bundesbank wurde es angepasst; dass es sie trifft, ist also kein unabhängiger Beweis.',
  probenTitel: 'Gegenprobe mit gemessenen Wirkungen', probenKopf: 'Messung',
  rechtspruefung: (s) => `Einkommensteuer, Sozialbeiträge, Kindergeld, Grundsicherung, Wohngeld und Kinderzuschlag stimmen für 220 Musterhaushalte mit dem Forschungsmodell GETTSIM überein (höchstens 1 % Abweichung beim Nettoeinkommen, 3 % bei Wohngeld und Kinderzuschlag). Die 211 nachgebildeten Haushalte ergeben hochgerechnet ${zahl(100 / s.steuer)} % der amtlichen Einkommensteuer und ${zahl(100 / s.lohn)} % der Löhne; ein fester Faktor gleicht das aus. Grundsicherung und Wohngeld zählt die Rechnung mehr als doppelt so hoch wie die Haushaltsansätze, weil viele Berechtigte keinen Antrag stellen.`,
  grenzen: [
    'Es sagt keine Konjunktur voraus. Es beantwortet nur, was anders wäre, wenn ein Hebel anders stünde.',
    'Es ist nachfragegetrieben, wie das Modell der Bundesbank. Mehr Anreize zu arbeiten oder zu investieren wirken nur langsam und klein. Wer an starke Angebotswirkungen glaubt, findet sie hier nicht.',
    'Zinsschritte wirken eher zu schwach. Rückwirkungen über die Partnerländer im Euroraum fehlen.',
    'Abwanderung, Steuerflucht und Folgen für Erfindungen sind nicht enthalten. Hohe Sätze für Spitzenverdiener bringen in Wirklichkeit vermutlich weniger ein.',
    'Sehr große Eingriffe liegen außerhalb dessen, was je beobachtet wurde. Dort sind die Zahlen nur grobe Anhaltspunkte.',
    'Haushalte sind aus veröffentlichten Tabellen nachgebildet, nicht aus Einzeldaten. Das oberste Prozent ist besonders unsicher.',
  ],
  daten: 'Daten: Eurostat (Gesamtrechnungen 2024, Input-Output-Tabelle 2022, EU-SILC, Verbrauchsstichprobe), Deutsche Bundesbank (Zinsen). Steuer- und Sozialrecht: Stand 1. Juli 2026. Leitzins: Stand 23. Dezember 2026.',
}
export const GLEICHUNGSTEXTE: Record<string, Gleichungstext> = {}
export const BEISPIELE: [string, Partial<Szenario>, privat?: boolean][] = [
  ['Leitzins auf 4 %', { hebel: { leitzins: 4 } }],
  ['Mindestlohn 15 €', { hebel: { mindestlohn: 15 } }],
  ['Mehrwertsteuer 16 % für ein halbes Jahr', { hebel: { mwst: 16, mwstErm: 5 }, dauer: { mwst: 2, mwstErm: 2 } }],
  ['Grundfreibetrag 15.000 €', { hebel: { grundfreibetrag: 15000 } }],
  ['Rentenbeitrag 21 %', { hebel: { rente: 21 } }],
  ['1 % des BIP mehr öffentliche Investitionen', { hebel: { staatsinvest: 1 } }],
  ['Spitzensteuersatz 49 %', { hebel: { spitzensatz: 49, reichensatz: 49 } }],
  ['Energiepreise verdoppelt', { hebel: { energiepreis: 100 }, dauer: { energiepreis: 8 } }, true],
  ['Weltnachfrage −10 %', { hebel: { weltnachfrage: -10 } }, true],
]
