/** Texte, die nur für Österreich gelten. */
import type { Gleichungstext, Landestexte } from '../typen.ts'
import type { Szenario } from '../../modell/szenario.ts'

const zahl = (x: number) => Math.round(x)
export const TEXTE: Landestexte = {
  land: 'Österreich', inLand: 'in Österreich', genitiv: 'Österreichs', adjektiv: 'österreichischen',
  steuerarten: [['Einkommen- und Lohnsteuer', 'est'], ['Körperschaftsteuer', 'unternehmen'], ['Umsatzsteuer', 'mwst'], ['Verbrauchsteuern', 'verbrauch'], ['Übrige Gütersteuern', 'sonstige'], ['Sozialbeiträge', 'beitraege'], ['FLAF, Kommunalsteuer', 'lohnabgaben']],
  typen: ['Alleinstehende', 'Alleinerziehende', 'Paare ohne Kind', 'Paare mit Kindern', 'Pensionistenhaushalte', 'Sozialhilfe'],
  reihen: {},
  woerter: [['Renten und', 'Pensionen und'], ['Rentenanpassung', 'Pensionsanpassung'], ['Renten', 'Pensionen'], ['Rente', 'Pension'], ['Mehrwertsteuer', 'Umsatzsteuer'], ['Mehrwert- und', 'Umsatz- und'], ['Grundsicherung', 'Sozialhilfe'], ['Kindergeld', 'Familienbeihilfe'],
    ['in Deutschland', 'in Österreich'], ['auf Deutschland', 'auf Österreich'], ['Deutsche', 'Österreichische'], ['deutscher', 'österreichischer'], ['Tagesgeld', 'Sparkonto']],
  vorbild: 'den Modellen von Nationalbank und Fiskalrat', vorbildKurz: 'Vorbild',
  zinsregel: 'EZB reagiert auf Österreich', tarifAufRaedern: 'Kalte Progression ganz abschaffen statt zu zwei Dritteln', svAusgleich: 'Sozialkassen gleichen über Beiträge aus, nicht über den Bund',
  finEst: 'Höhere oder niedrigere Einkommensteuer', finMwst: 'Höhere oder niedrigere Umsatzsteuer',
  verbraucherHinweis: 'Verbraucherpreise nach Zweck, einschließlich Umsatz- und Verbrauchsteuern.',
  lohnHinweis: 'Die Kurve zeigt den Durchschnittslohn, also einschließlich der Wirkung eines Mindestlohns. Die Formel beschreibt die allgemeine Lohnentwicklung.',
  pruefSatz: 'An Rechnungen der Nationalbank und des Fiskalrats wurde es angepasst; dass es sie ungefähr trifft (Abweichung bis zu 40 Prozent), ist also kein unabhängiger Beweis. Das Modell der Nationalbank stammt von 2006. Bei Staatsausgaben gibt es fast dreimal so starke Wirkungen aus wie neuere Studien; dort folgt das Räderwerk den neueren.',
  probenTitel: 'Gegenprobe mit anderen Schätzungen', probenKopf: 'Schätzungen',
  rechtspruefung: (s) => `Lohnsteuer und Sozialversicherung stimmen für 46 Monatslöhne zwischen 700 und 7.000 Euro auf den Cent mit der Brutto-Netto-Tabelle 2026 der Wirtschaftskammer überein. Familienbonus, Absetzbeträge, Pensionen und Sozialhilfe sind nach dem Gesetz nachgebaut, aber nur an Einzelfällen geprüft. Die 210 nachgebildeten Haushalte ergeben hochgerechnet ${zahl(100 / s.steuer)} % der amtlichen Einkommensteuer und ${zahl(100 / s.lohn)} % der Löhne; ein fester Faktor gleicht das aus. Sozialhilfe ist Ländersache; gerechnet wird mit den Kindersätzen Niederösterreichs.`,
  grenzen: [
    'Es sagt keine Konjunktur voraus. Es beantwortet nur, was anders wäre, wenn ein Hebel anders stünde.',
    'Es ist nachfragegetrieben. Mehr Anreize zu arbeiten oder zu investieren wirken nur langsam und klein. Wer an starke Angebotswirkungen glaubt, findet sie hier nicht.',
    'Österreich verkauft mehr als die Hälfte seiner Wirtschaftsleistung ins Ausland. Eine Leitzinsänderung trifft auch Deutschland und Italien; dieser Umweg fehlt. Zinsschritte wirken deshalb eher zu schwach.',
    'Viele Reaktionen von Betrieben und Beschäftigten sind für Deutschland gemessen und auf Österreich übertragen. Sie sind als „übernommen“ gekennzeichnet.',
    'Kollektivverträge der einzelnen Branchen bildet es nicht ab, nur eine Lohnrunde für alle und eine gemeinsame Untergrenze.',
    'Abwanderung, Steuerflucht und Folgen für Erfindungen sind nicht enthalten. Hohe Sätze für Spitzenverdiener bringen in Wirklichkeit vermutlich weniger ein.',
    'Haushalte sind aus veröffentlichten Tabellen nachgebildet, nicht aus Einzeldaten. Das oberste Prozent ist besonders unsicher.',
  ],
  daten: 'Daten: Eurostat (Gesamtrechnungen 2024, Input-Output-Tabelle 2022, EU-SILC, Verbrauchsstichprobe), EZB (Zinsen und Kredite, Oktober 2026), AMS (Arbeitslose 2024). Steuer- und Sozialrecht: Stand 1. Juli 2026. Leitzins: Stand 23. Dezember 2026.',
}
export const GLEICHUNGSTEXTE: Record<string, Gleichungstext> = {
  leitzins: { formel: 'i = Hebel + 0,03 · (1,5 · Inflation + 0,5 · Lücke), falls Zinsregel an', erklaerung: 'Der Einlagensatz der EZB. Er ist ein Hebel. Mit eingeschalteter Zinsregel reagiert die EZB auf Österreich mit dessen Gewicht im Euroraum, rund 3 Prozent, also kaum.' },
  bWohn: { formel: 'b = b₋₁ + 0,12 · (zWohn − b₋₁)', erklaerung: 'Mehr als ein Drittel der Wohnkredite ist variabel verzinst. Höhere Zinsen kommen deshalb schneller bei den Haushalten an als in Deutschland.' },
  rentenanpassung: { formel: 'Pension = Pension₋₁ + 0,3 · (Preise vor fünf Quartalen − Pension₋₁)', erklaerung: 'Pensionen werden nach dem Gesetz jedes Jahr um die Teuerung des Vorjahres erhöht, nicht um den Lohnanstieg.', von: ['pC'] },
  mlStellen: { formel: 'Δ Stellen = Elastizität regulär · 0,75 + Elastizität geringfügig · 0,25, mal Lohnplus der Betroffenen' },
  mlBranche: { erklaerung: 'Im Gastgewerbe und bei persönlichen Diensten liegen die Löhne am häufigsten unter einer neuen Grenze.' },
  mlGruppe: { erklaerung: 'Von einer Lohnuntergrenze profitieren vor allem Haushalte der unteren Hälfte.' },
  netto: { erklaerung: 'Hier greift das vollständige Steuer- und Abgabenrecht: Tarifstufen, begünstigtes 13. und 14. Gehalt, Familienbonus, Höchstbeitragsgrundlage.' },
  steuerUN: { formel: 'Körperschaftsteuer', erklaerung: 'Belastung einbehaltener Gewinne, zurzeit 23 Prozent. Eine Gewerbesteuer gibt es nicht.' },
  bedarf: { formel: 'f = 0,98 · f₋₁ + 0,7 · Δ Schulden + 0,08 · Schulden', erklaerung: 'Greift nur, wenn eine Gegenfinanzierung gewählt ist. Der Schuldenstand kehrt dann in rund fünf Jahren zum Basispfad zurück.', von: ['schulden'] },
  bStaat: { erklaerung: 'Die Republik ersetzt jedes Quartal einen kleinen Teil ihrer Anleihen.' },
  g: { erklaerung: 'Verwaltung, Schulen, Gesundheit, Bundesheer.' },
  w: { erklaerung: 'Löhne steigen, wenn Arbeitskräfte knapp sind, und holen in den Kollektivverträgen Preissteigerungen mit Verzögerung auf. Einen Teil der Betriebsabgaben tragen am Ende die Beschäftigten.' },
}
export const BEISPIELE: [string, Partial<Szenario>, privat?: boolean][] = [
  ['Leitzins auf 4 %', { hebel: { leitzins: 4 } }],
  ['Mindestlohn 2.000 € im Monat', { hebel: { mindestlohn: 2000 } }],
  ['13. und 14. Gehalt steuerfrei', { hebel: { sechstel: 0 } }],
  ['Kommunalsteuer abschaffen', { hebel: { kommunal: 0 } }],
  ['Keine Umsatzsteuer auf Grundnahrungsmittel', { hebel: { mwstLm: 0 } }],
  ['Umsatzsteuer 22 %', { hebel: { mwst: 22 } }],
  ['Steuerfrei bis 15.000 €', { hebel: { grundfreibetrag: 15000 } }],
  ['Pensionsbeitrag 25 %', { hebel: { rente: 25 } }],
  ['1 % des BIP mehr öffentliche Investitionen', { hebel: { staatsinvest: 1 } }],
  ['Energiepreise verdoppelt', { hebel: { energiepreis: 100 }, dauer: { energiepreis: 8 } }, true],
  ['Weltnachfrage −10 %', { hebel: { weltnachfrage: -10 } }, true],
]
