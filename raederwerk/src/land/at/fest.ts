/** Feste Größen für Österreich, die weder Steuerrecht noch Stellgröße sind. */
import type { Festwerte } from '../typen.ts'

export const F: Festwerte = {
  id: 'at',
  grundsicherung: 2.6, // Sozialhilfe rund 1,3 und Ausgleichszulage rund 1,3 Mrd. Euro (2024, gerundet)
  agAnteil: 36.092 / 77.423, anAnteil: 41.331 / 77.423, // Eurostat gov_10a_taxag 2024, D611 und D613
  euroGewicht: 0.033,
  tarifindex: 2 / 3, // zwei Drittel der Inflation werden von Gesetzes wegen abgegolten
  rentenNach: 'preis',
  gewinnsteuerSatz: 0.23,
  gewinnsteuer: (h) => h('koerperschaft') / 100,
  gewinnsteuerLohn: { hebel: 'koerperschaft', je: 1, netto: 0.77 },
  mwst: [{ hebel: 'mwst', satz: 0.2, feld: 'regel' }, { hebel: 'mwstErm', satz: 0.1, feld: 'ermaessigt' }, { hebel: 'mwstLm', satz: 0.049, feld: 'grundnahrung' }],
  // Ein Drittel des Aufkommens kommt von Staat, Wohnungsbau und ausländischen Gästen (Annahme)
  mwstBasis: 165, mwstHaushalte: 0.65, mwstEffizienz: 0.945,
  verbrauchsteuern: 10, // Verbrauchsteuern 8,2, Versicherungsteuer 1,6, NoVA 0,2 (2024)
  lohnabgaben: 12.15, lohnabgabenSatz: 7.05, // D29C 2024; FLAF 3,7, Kommunalsteuer 3, Zuschlag der Wirtschaftskammer im Mittel 0,35 Prozent
  // Beiträge samt Arbeitslosenversicherung; der Zuschuss ist um die Beiträge gekürzt, die der Bund einnimmt
  sachleistungenSV: 19.93, zuschussSV: 6.4,
  zinsen: { einlagen: 0.011, un: 0.037, wohn: 0.0294, konsum: 0.072, staat: 0.0165 }, // EZB, Bestandszinsen Oktober 2026; Einlagen und Konsum geschätzt
  bindungWohn: 0.12, // 37 Prozent der Baukredite sind variabel verzinst (OeNB)
  // Ausgabenkürzungen senken hier das BIP so stark, dass die Quote zunächst steigt; das Ziel ist deshalb der Schuldenstand
  schuldenregel: 'stand',
  schuldInland: 0.35,
  grenz: { kapital: 0.27, selbst: 0.35, rente: 0.2, renteBeitrag: 0.06 },
  // Die Fortschreibung ist so gewählt, dass die Zahl der Betroffenen nahe an der IHS-Studie liegt.
  // 1.600 Euro steht für „keine zusätzliche Grenze“. Stundenlohn ohne 13. und 14. Gehalt wie in der Verdiensterhebung
  mindestlohn: { basis: 1600, jeStunde: (w) => w / 173.33, schwelle: (17.65 * 2) / 3, fortschreibung: 1.2, minijobAnteil: 0.25 },
}
