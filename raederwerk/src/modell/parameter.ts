/**
 * Parameterregister. Jeder Parameter trägt Zentralwert, Band, Quelle und Status.
 *  geprüft     gegen die Primärquelle gegengeprüft
 *  entnommen   aus einer Primärquelle, nicht gegengeprüft
 *  Annahme     übliche Größenordnung ohne geprüfte Quelle
 *  kalibriert  nicht beobachtbar; so gewählt, dass das Modell die Referenzwerte der Bundesbank trifft
 */
export type Status = 'geprüft' | 'entnommen' | 'Annahme' | 'kalibriert'
export interface Parameter { name: string; wert: number; band: [number, number]; status: Status; quelle?: number; einheit?: string }

export const QUELLEN: Record<number, [string, string]> = {
  1: ['Mindestlohnkommission, Fünfter Bericht (2025)', 'https://www.sozialpolitik-aktuell.de/files/sozialpolitik-aktuell/_Politikfelder/Einkommen-Armut/Dokumente/2025_06_Mindestlohnkommission_Bericht2025.pdf'],
  3: ['IAB-Kurzbericht 15/2025', 'https://doku.iab.de/kurzber/2025/kb2025-15.pdf'],
  4: ['Link, CESifo Working Paper 7575', 'https://www.cesifo.org/DocDL/cesifo1_wp7575_0.pdf'],
  5: ['Bargain, Orsini, Peichl, IZA DP 6735', 'https://docs.iza.org/dp6735.pdf'],
  6: ['ZEW-EviSTA, Discussion Paper 22-026', 'https://ftp.zew.de/pub/zew-docs/dp/dp22026.pdf'],
  7: ['ZEW-Gutachten zur Mehrwertsteuersenkung (2021)', 'https://ftp.zew.de/pub/zew-docs/gutachten/ZEWBerichtVerbraucherpreisentwicklungnachSenkungMehrwertsteuer2021.pdf'],
  8: ['Fuest, Peichl, Siegloch (2018), American Economic Review', 'https://www.aeaweb.org/content/file?id=6260'],
  9: ['EZB Occasional Paper 377', 'https://www.ecb.europa.eu/pub/pdf/scpops/ecb.op377en.pdf'],
  11: ['EZB Economic Bulletin 8/2023, Kasten 8', 'https://www.ecb.europa.eu/pub/economic-bulletin/focus/2024/html/ecb.ebbox202308_08~09682c131a.en.html'],
  12: ['Bundesbank Technical Paper 02/2024', 'https://www.bundesbank.de/resource/blob/914850/7e51bbe9f6f649f9f3fef4c321007b1e/mL/2024-02-technical-paper-data.pdf'],
  13: ['Stirböck, Bundesbank-Diskussionspapier 39/2006', 'https://www.bundesbank.de/resource/blob/703364/c8e698d141197ced78e76e91ef550491/mL/2006-12-08-dkp-39-data.pdf'],
  14: ['Behringer, Gechert (2018)', 'https://aeaweb.org/conference/2018/preliminary/powerpoint/h5RtkNNG'],
  15: ['Bundesbank Technical Paper 01/2022 (BbkM-DE)', 'https://www.bundesbank.de/resource/blob/888376/7495ae46eccc5fa1dcdfe29a461e0833/mL/2022-01-technical-paper-data.pdf'],
}

const P = (name: string, wert: number, unten: number, oben: number, status: Status, quelle?: number, einheit?: string): Parameter =>
  ({ name, wert, band: [unten, oben], status, quelle, einheit })
/** Kalibrierte Tempo- und Skalengrößen: Band plus/minus 25 Prozent. */
const K = (name: string, wert: number): Parameter => P(name, wert, +(wert * 0.75).toPrecision(3), +(wert * 1.25).toPrecision(3), 'kalibriert', 15)

export const PARAMETER = {
  // Zinsen
  zinsUN: P('Weitergabe an Unternehmenskredite', 0.8, 0.55, 0.9, 'entnommen', 9),
  zinsWohn: P('Weitergabe an Baukredite', 0.8, 0.6, 1, 'Annahme'),
  zinsKonsum: P('Weitergabe an Konsumkredite', 0.5, 0.3, 0.7, 'Annahme'),
  zinsTag: P('Weitergabe an Tagesgeld', 0.1, 0.05, 0.3, 'entnommen', 11),
  zinsTermin: P('Weitergabe an Termingeld', 0.8, 0.6, 1, 'entnommen', 11),
  kurzUN: K('Gewicht des kurzen Zinses bei Unternehmenskrediten', 0.33),
  kurzWohn: K('Gewicht des kurzen Zinses bei Baukrediten', 0.29),
  risiko: P('Risikoaufschlag je Prozent Produktionslücke', 0.05, 0, 0.1, 'Annahme', undefined, 'Punkte'),
  // Preiserwartung und Wechselkurs
  anker: P('Gewicht des Inflationsziels in den Erwartungen', 0.7, 0.5, 0.9, 'Annahme'),
  kurs: P('Reaktion des Wechselkurses auf erwartete Zinsen', 1, 0.5, 1.5, 'Annahme'),
  aussenEuro: P('Anteil des Handels außerhalb des Euroraums', 0.62, 0.58, 0.66, 'Annahme'),
  kursPreis: P('Weitergabe des Wechselkurses an Importpreise', 0.5, 0.3, 0.7, 'Annahme'),
  // Konsum
  mpcUnten: P('Sofortige Konsumquote aus Zusatzeinkommen, unterstes Fünftel', 0.6, 0.5, 0.75, 'Annahme', 14),
  mpcOben: P('Sofortige Konsumquote aus Zusatzeinkommen, oberstes Fünftel', 0.4, 0.25, 0.5, 'Annahme', 14),
  vermoegen: P('Vermögenseffekt im Konsum', 0.03, 0.01, 0.05, 'Annahme', undefined, 'Euro je Euro'),
  zinsSparen: K('Weniger Konsum je Punkt Realzins', 0.37),
  tempoKonsum: K('Tempo: Konsum folgt Einkommen', 0.24),
  preisKonsum: P('Ausweichen auf billigere Konsumzwecke', 0.4, 0.2, 0.7, 'Annahme'),
  // Investitionen
  kapitalkosten: P('Zielkapital zu Nutzungskosten', 0.5, 0.25, 1, 'Annahme'),
  kreditanteil: P('Anteil der Kreditfinanzierung an Investitionen', 0.35, 0.25, 0.5, 'Annahme'),
  steuerkosten: P('Nutzungskosten je Punkt Unternehmensteuer', 0.36, 0.2, 0.5, 'Annahme'),
  akzelerator: K('Investitionen folgen der Produktion', 1.1),
  tempoInvest: K('Tempo: Unternehmensinvestitionen', 0.8),
  luecke: K('Schließen der Kapitallücke je Quartal', 0.011),
  wohnZins: K('Wohnungsbau zu Bauzins (Prozent je Punkt)', 1.9),
  wohnEink: P('Wohnungsbau zu Realeinkommen', 0.8, 0.4, 1.2, 'Annahme'),
  wohnPreis: P('Wohnungsbau zu Hauspreisen relativ zu Baukosten', 0.2, 0.1, 0.4, 'Annahme'),
  tempoWohn: K('Tempo: Wohnungsbau', 0.48),
  hausZins: P('Hauspreise zu Bauzins (Prozent je Punkt)', 5, 2, 8, 'Annahme'),
  tempoHaus: P('Tempo: Hauspreise', 0.06, 0.03, 0.1, 'Annahme'),
  kreditZins: P('Kreditnachfrage zu Kreditzins (Prozent je Punkt)', 2, 1, 3, 'Annahme'),
  tempoKredit: P('Tempo: Kreditbestand', 0.08, 0.04, 0.12, 'Annahme'),
  // Außenhandel
  exportPreis: P('Exporte zu relativen Preisen', 0.6, 0.3, 1, 'Annahme'),
  tempoExport: P('Tempo: Exporte', 0.2, 0.1, 0.3, 'Annahme'),
  importNachfrage: P('Importe zu Inlandsnachfrage, kurzfristig', 1.5, 1.5, 1.6, 'entnommen', 13),
  importPreis: P('Importe zu relativen Preisen', 0.1, 0, 0.3, 'entnommen', 13),
  // Arbeit
  nachfrageGering: P('Arbeitsnachfrage zu Lohn, gering qualifiziert', 1.05, 0.79, 1.31, 'entnommen', 6),
  nachfrageMittel: P('Arbeitsnachfrage zu Lohn, mittel qualifiziert', 0.37, 0.28, 0.46, 'entnommen', 6),
  nachfrageHoch: P('Arbeitsnachfrage zu Lohn, hoch qualifiziert', 0.56, 0.42, 0.7, 'entnommen', 6),
  tempoLohnkosten: P('Tempo: Betriebe reagieren auf Lohnkosten', 0.05, 0.03, 0.08, 'Annahme'),
  koepfe: P('Beschäftigte je Prozent Produktion', 0.6, 0.4, 0.8, 'Annahme'),
  tempoArbeit: P('Tempo: Beschäftigung', 0.2, 0.12, 0.3, 'Annahme'),
  angebotSingle: P('Arbeitsangebot zu Nettolohn, Alleinstehende', 0.2, 0.14, 0.25, 'geprüft', 5),
  angebotPaar: P('Arbeitsangebot zu Nettolohn, Paare', 0.19, 0.14, 0.25, 'geprüft', 5),
  tempoAngebot: P('Tempo: Arbeitsangebot', 0.06, 0.03, 0.1, 'Annahme'),
  ermutigung: P('Mehr Bewerber bei mehr Stellen', 0.3, 0.1, 0.5, 'Annahme'),
  // Löhne
  anspannungU: K('Anspannung je Prozent weniger Arbeitslose', 2.8),
  phillips: P('Lohnanstieg je Anspannung am Arbeitsmarkt', 0.8, 0.2, 1, 'entnommen', 12),
  lohnPreis: K('Löhne holen Preise auf', 0.53),
  tempoLohn: K('Tempo: Lohnanpassung', 0.054),
  lohnAG: P('Beschäftigte tragen Arbeitgeberbeiträge', 0.5, 0.3, 0.8, 'Annahme'),
  lohnGewerbe: P('Gewerbesteuer drückt Löhne', 0.39, 0.15, 0.48, 'geprüft', 8),
  // Mindestlohn
  mlRegulaer: P('Mindestlohn: reguläre Stellen je Prozent Lohn', 0, -0.1, 0, 'geprüft', 1),
  mlMinijob: P('Mindestlohn: Minijobs je Prozent Lohn', -0.2, -0.3, 0, 'geprüft', 3),
  mlAusstrahlung: P('Mindestlohn: Ausstrahlung auf höhere Löhne', 0.62, 0.52, 0.7, 'geprüft', 1),
  mlPreis: P('Mindestlohn: Überwälzung auf Preise', 0.85, 0.65, 0.9, 'geprüft', 4),
  // Preise
  ueberwaelzung: K('Überwälzung von Kosten auf Preise', 0.63),
  tempoPreis: K('Tempo: Preisanpassung', 0.23),
  auslastung: K('Preisaufschlag je Prozent Produktionslücke', 0.3),
  mwstGebrauch: P('Mehrwertsteuer auf Preise, Gebrauchsgüter', 0.96, 0.9, 1, 'geprüft', 7),
  mwstVerbrauch: P('Mehrwertsteuer auf Preise, Verbrauchsgüter', 0.76, 0.7, 0.9, 'geprüft', 7),
  // Unternehmen und Vermögen
  ausschuettung: P('Tempo: Ausschüttungen folgen Gewinnen', 0.1, 0.05, 0.2, 'Annahme'),
  aktienZins: P('Aktienkurse zu langem Zins (Prozent je Punkt)', 6, 3, 10, 'Annahme'),
} satisfies Record<string, Parameter>

export type ParamName = keyof typeof PARAMETER
export type Werte = Record<ParamName, number>
export const zentralwerte = (): Werte =>
  Object.fromEntries(Object.entries(PARAMETER).map(([k, p]) => [k, p.wert])) as Werte
