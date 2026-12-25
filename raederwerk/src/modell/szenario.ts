/** Hebel des Modells. Null oder der Ausgangswert heißt: keine Änderung gegenüber dem Basispfad. */
import { RECHT_2026, type Recht } from './recht.ts'

export interface Hebel {
  name: string; bereich: string; einheit: string
  basis: number; min: number; max: number; schritt: number
  dauerWaehlbar?: boolean // nur diese Hebel können befristet werden
  extern?: boolean // äußerer Schock, nur in der privaten Fassung
  erklaerung: string
}
const H = (name: string, bereich: string, einheit: string, basis: number, min: number, max: number, schritt: number, erklaerung: string, mehr: Partial<Hebel> = {}): Hebel =>
  ({ name, bereich, einheit, basis, min, max, schritt, erklaerung, ...mehr })
const r = RECHT_2026

export const HEBEL = {
  leitzins: H('Leitzins', 'Geldpolitik', '%', 2.75, 0, 6, 0.25, 'Einlagensatz der EZB. Gilt im ganzen Euroraum; das Modell zeigt nur die Wirkung in Deutschland.', { dauerWaehlbar: true }),
  mindestlohn: H('Mindestlohn', 'Arbeit', '€/Std.', r.mindestlohn, 12, 18, 0.1, 'Gesetzliche Untergrenze je Stunde. Ab 1. Januar 2027 gelten 14,60 Euro.'),
  grundfreibetrag: H('Grundfreibetrag', 'Einkommensteuer', '€', r.grundfreibetrag, 9000, 20000, 100, 'Bis zu diesem zu versteuernden Einkommen fällt keine Einkommensteuer an.'),
  spitzensatz: H('Spitzensteuersatz', 'Einkommensteuer', '%', 42, 35, 55, 0.5, 'Grenzsatz ab dem Eckwert der dritten Tarifzone.'),
  spitzeAb: H('Spitzensatz gilt ab', 'Einkommensteuer', '€', r.zone3, 50000, 120000, 1000, 'Zu versteuerndes Einkommen, ab dem der Spitzensteuersatz greift.'),
  reichensatz: H('Höchststeuersatz', 'Einkommensteuer', '%', 45, 42, 70, 0.5, 'Grenzsatz ab 277.826 Euro zu versteuerndem Einkommen.'),
  soli: H('Solidaritätszuschlag', 'Einkommensteuer', '%', 5.5, 0, 10, 0.5, 'Zuschlag auf Einkommen-, Kapitalertrag- und Körperschaftsteuer.'),
  rente: H('Rentenbeitrag', 'Sozialabgaben', '%', 18.6, 14, 24, 0.1, 'Beitragssatz zur Rentenversicherung, je zur Hälfte von Beschäftigten und Betrieben.'),
  kranken: H('Krankenkassenbeitrag', 'Sozialabgaben', '%', 17.5, 12, 22, 0.1, 'Allgemeiner Satz plus durchschnittlicher Zusatzbeitrag.'),
  pflege: H('Pflegebeitrag', 'Sozialabgaben', '%', 3.6, 2, 6, 0.1, 'Beitragssatz zur Pflegeversicherung ohne Zuschlag für Kinderlose.'),
  arbeitslosen: H('Arbeitslosenbeitrag', 'Sozialabgaben', '%', 2.6, 0, 5, 0.1, 'Beitragssatz zur Arbeitslosenversicherung.'),
  bemessung: H('Bemessungsgrenzen', 'Sozialabgaben', '%', 100, 80, 200, 5, 'Einkommen, bis zu dem Beiträge fällig werden, im Verhältnis zu heute.'),
  mwst: H('Mehrwertsteuer', 'Verbrauch', '%', 19, 10, 27, 0.5, 'Regelsatz.', { dauerWaehlbar: true }),
  mwstErm: H('Ermäßigter Satz', 'Verbrauch', '%', 7, 0, 19, 0.5, 'Gilt vor allem für Lebensmittel, Bücher, Nahverkehr und Speisen.', { dauerWaehlbar: true }),
  energiesteuer: H('Verbrauchsteuern', 'Verbrauch', '%', 100, 0, 200, 5, 'Energie-, Tabak-, Alkohol- und Versicherungsteuer im Verhältnis zu heute.'),
  koerperschaft: H('Körperschaftsteuer', 'Unternehmen', '%', 15, 5, 30, 0.5, 'Satz auf Gewinne von Kapitalgesellschaften.'),
  gewerbe: H('Gewerbesteuer-Hebesatz', 'Unternehmen', '%', 410, 200, 600, 10, 'Durchschnitt über alle Gemeinden.'),
  regelsatz: H('Bürgergeld-Regelsatz', 'Transfers', '€/Monat', r.regelsatz_m, 400, 800, 5, 'Regelbedarf für Alleinstehende; die übrigen Stufen folgen im selben Verhältnis.'),
  kindergeld: H('Kindergeld', 'Transfers', '€/Monat', r.kindergeld_m, 0, 500, 5, 'Je Kind.'),
  rentenniveau: H('Rentenhöhe', 'Transfers', '%', 100, 85, 115, 1, 'Alle Renten im Verhältnis zu heute.'),
  staatskonsum: H('Staatskonsum', 'Staatsausgaben', '% des BIP', 0, -3, 3, 0.1, 'Zusätzliche laufende Ausgaben für Personal, Güter und Dienste.', { dauerWaehlbar: true }),
  staatsinvest: H('Öffentliche Investitionen', 'Staatsausgaben', '% des BIP', 0, -2, 3, 0.1, 'Zusätzliche Ausgaben für Straßen, Schulen, Netze.', { dauerWaehlbar: true }),
  weltnachfrage: H('Weltnachfrage', 'Äußere Schocks', '%', 0, -15, 15, 0.5, 'Nachfrage auf den Absatzmärkten deutscher Exporteure.', { dauerWaehlbar: true, extern: true }),
  energiepreis: H('Energie-Importpreise', 'Äußere Schocks', '%', 0, -50, 150, 5, 'Preise für importiertes Öl und Gas.', { dauerWaehlbar: true, extern: true }),
  wechselkurs: H('Aufwertung des Euro', 'Äußere Schocks', '%', 0, -20, 20, 1, 'Zusätzlich zur Reaktion auf die Zinsen.', { dauerWaehlbar: true, extern: true }),
  laufzeit: H('Aufschlag auf lange Zinsen', 'Äußere Schocks', 'Punkte', 0, -2, 3, 0.1, 'Zehnjahreszins steigt ohne Änderung des Leitzinses.', { dauerWaehlbar: true, extern: true }),
  produktivitaet: H('Produktivität', 'Äußere Schocks', '%', 0, -5, 5, 0.25, 'Mehr Produktion je Stunde, dauerhaft.', { extern: true }),
} satisfies Record<string, Hebel>

export type HebelName = keyof typeof HEBEL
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
  return d !== undefined && q >= d ? 0 : w - HEBEL[n].basis
}

/** Steuer- und Transferrecht nach der Reform. Der Mindestlohn wirkt über einen eigenen Block. */
export function rechtNach(s: Szenario): Recht {
  const v = (n: HebelName) => s.hebel[n] ?? HEBEL[n].basis
  const n = { ...RECHT_2026 }
  n.grundfreibetrag = v('grundfreibetrag')
  n.zone2 = r.zone2 + n.grundfreibetrag - r.grundfreibetrag
  n.zone3 = Math.max(v('spitzeAb'), n.zone2 + 1000)
  n.spitzensatz = v('spitzensatz') / 100
  n.hoechstsatz = Math.max(v('reichensatz') / 100, n.spitzensatz)
  n.soliSatz = v('soli') / 100
  n.rv = v('rente') / 100
  n.kv = v('kranken') / 100
  n.pv = v('pflege') / 100
  n.av = v('arbeitslosen') / 100
  n.bbgKV = (r.bbgKV * v('bemessung')) / 100
  n.bbgRV = (r.bbgRV * v('bemessung')) / 100
  n.regelsatz_m = v('regelsatz')
  n.kindergeld_m = v('kindergeld')
  return n
}
export const RECHTSHEBEL: HebelName[] = ['grundfreibetrag', 'spitzensatz', 'spitzeAb', 'reichensatz', 'soli', 'rente', 'kranken', 'pflege', 'arbeitslosen', 'bemessung', 'regelsatz', 'kindergeld', 'rentenniveau']
