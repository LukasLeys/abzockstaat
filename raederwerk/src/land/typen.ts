/** Gemeinsame Formen der Länderpakete. Der Rechenkern kennt nur diese Typen, nie ein bestimmtes Land. */
export interface Haushalt {
  erwachsene: 1 | 2
  kinder: number
  alterKinder?: number
  lohn: [number, number] // Bruttolöhne der beiden Erwachsenen, Euro je Jahr
  selbst: number // Einkünfte aus selbständiger Tätigkeit
  rente: number
  kapital: number
  warmmiete_m: number
  ohneHilfe?: boolean // bezieht keine Sozialhilfe, obwohl das gemessene Einkommen darunter liegt
}
export interface Abrechnung {
  brutto: number
  einkommensteuer: number // ohne Familienleistungen
  kapitalsteuer: number
  beitragAN: number // Arbeitnehmer, Selbständige, Rentner
  beitragAG: number
  kindergeld: number
  grundsicherung: number
  wohngeldKiz: number
  netto: number
}
export interface Hebel {
  name: string; bereich: string; einheit: string
  basis: number; min: number; max: number; schritt: number
  dauerWaehlbar?: boolean // nur diese Hebel können befristet werden
  extern?: boolean // äußerer Schock, nur in der privaten Fassung
  erklaerung: string
}
export const H = (name: string, bereich: string, einheit: string, basis: number, min: number, max: number, schritt: number, erklaerung: string, mehr: Partial<Hebel> = {}): Hebel =>
  ({ name, bereich, einheit, basis, min, max, schritt, erklaerung, ...mehr })

/** Alle Hebel, die es in mindestens einem Land gibt. Fehlt einer im Land, ist seine Abweichung immer null. */
export type HebelName =
  | 'leitzins' | 'mindestlohn' | 'kvlohn'
  | 'grundfreibetrag' | 'eingangssatz' | 'satz30' | 'satz40' | 'satz48' | 'spitzensatz' | 'spitzeAb' | 'reichensatz' | 'soli' | 'sechstel' | 'kest'
  | 'rente' | 'kranken' | 'pflege' | 'arbeitslosen' | 'bemessung' | 'flaf' | 'kommunal'
  | 'mwst' | 'mwstErm' | 'mwstLm' | 'energiesteuer' | 'koerperschaft' | 'gewerbe'
  | 'regelsatz' | 'kindergeld' | 'familienbonus' | 'rentenniveau' | 'staatskonsum' | 'staatsinvest'
  | 'weltnachfrage' | 'energiepreis' | 'wechselkurs' | 'laufzeit' | 'produktivitaet'
export type HebelListe = Partial<Record<HebelName, Hebel>>
export type SteuerArt = 'est' | 'unternehmen' | 'mwst' | 'verbrauch' | 'sonstige' | 'beitraege' | 'lohnabgaben'

export interface Festwerte {
  id: 'de' | 'at'
  grundsicherung: number // Ausgaben für bedarfsgeprüfte Leistungen, Mrd. Euro
  agAnteil: number; anAnteil: number // Aufteilung der Sozialbeiträge
  euroGewicht: number // Anteil an der Wirtschaftsleistung des Euroraums
  tarifindex: number // Teil der Inflation, um den der Steuertarif von Gesetzes wegen steigt
  rentenNach: 'lohn' | 'preis'
  gewinnsteuerSatz: number
  gewinnsteuer: (h: (n: HebelName) => number) => number // Änderung des Gesamtsatzes in Punkten / 100
  gewinnsteuerLohn: { hebel: HebelName; je: number; netto: number }
  /** Umsatzsteuersätze; der erste ist der Regelsatz und trägt eine etwaige Gegenfinanzierung. */
  mwst: { hebel: HebelName; satz: number; feld: 'regel' | 'ermaessigt' | 'grundnahrung' }[]
  mwstBasis: number // Mrd. Euro Aufkommen je 100 Punkte Regelsatz
  mwstHaushalte: number; mwstEffizienz: number
  verbrauchsteuern: number
  lohnabgaben: number // Lohnabgaben der Betriebe außerhalb der Sozialversicherung, Mrd. Euro
  lohnabgabenSatz: number // zugehöriger Gesamtsatz in Prozent
  sachleistungenSV: number; zuschussSV: number
  zinsen: { einlagen: number; un: number; wohn: number; konsum: number; staat: number }
  bindungWohn: number // Anteil der Baukredite, der je Quartal neu verzinst wird
  schuldenregel: 'quote' | 'stand' // Ziel der Gegenfinanzierung
  schuldInland: number // Anteil der Staatsschuld bei heimischen Banken und Versicherungen
  grenz: { kapital: number; selbst: number; rente: number; renteBeitrag: number }
  mindestlohn: {
    basis: number; jeStunde: (w: number) => number // Hebelwert in Euro je Stunde
    schwelle: number; fortschreibung: number; minijobAnteil: number
  }
}
export interface Gleichungstext { name?: string; formel?: string; erklaerung?: string; von?: string[] }
export interface Landestexte {
  land: string; inLand: string; genitiv: string
  adjektiv: string // „deutschen“, „österreichischen“
  steuerarten: [string, SteuerArt][]
  typen: string[]
  reihen: Record<string, string> // abweichende Namen einzelner Zeitreihen
  woerter: [string, string][] // landesübliche Wörter in den Texten der Gleichungen und Buchungen
  vorbild: string; vorbildKurz: string
  zinsregel: string; tarifAufRaedern: string; svAusgleich: string; finEst: string; finMwst: string
  verbraucherHinweis: string
  lohnHinweis: string
  pruefSatz: string
  probenTitel: string; probenKopf: string
  rechtspruefung: (skala: { steuer: number; lohn: number }) => string
  grenzen: string[]
  daten: string
}
