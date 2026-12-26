/** Hebel für Österreich. Der Ausgangswert ist das geltende Recht. */
import { H, type Hebel, type HebelName } from '../typen.ts'
import { RECHT, type Recht } from './recht.ts'
const r = RECHT

export const HEBEL = {
  leitzins: H('Leitzins', 'Geldpolitik', '%', 2.75, 0, 6, 0.25, 'Einlagensatz der EZB. Gilt im ganzen Euroraum; das Modell zeigt nur die Wirkung in Österreich.', { dauerWaehlbar: true }),
  mindestlohn: H('Mindestlohn', 'Arbeit', '€/Monat', 1600, 1600, 2600, 10, 'Österreich hat keinen gesetzlichen Mindestlohn, Kollektivverträge regeln die Untergrenzen. Der Hebel führt eine Grenze ein, brutto bei Vollzeit, 14-mal im Jahr. 1.600 Euro bedeutet: keine zusätzliche Grenze.'),
  kvlohn: H('Lohnrunde', 'Arbeit', '%', 0, -5, 5, 0.1, 'Einmaliger Abschluss der Kollektivverträge über oder unter dem, was sonst vereinbart worden wäre. Der Vorsprung schmilzt danach langsam.'),
  grundfreibetrag: H('Steuerfrei bis', 'Einkommensteuer', '€', 13539, 9000, 21000, 100, 'Bis zu diesem Jahreseinkommen fällt keine Tarifsteuer an.'),
  eingangssatz: H('Eingangssteuersatz', 'Einkommensteuer', '%', 20, 0, 30, 0.5, 'Zweite Tarifstufe, bis 21.992 Euro.'),
  satz30: H('Steuersatz ab 21.992 €', 'Einkommensteuer', '%', 30, 15, 45, 0.5, 'Dritte Tarifstufe, bis 36.458 Euro.'),
  satz40: H('Steuersatz ab 36.458 €', 'Einkommensteuer', '%', 40, 20, 55, 0.5, 'Vierte Tarifstufe, bis 70.365 Euro.'),
  satz48: H('Steuersatz ab 70.365 €', 'Einkommensteuer', '%', 48, 30, 60, 0.5, 'Fünfte Tarifstufe, bis 104.859 Euro.'),
  spitzensatz: H('Steuersatz ab 104.859 €', 'Einkommensteuer', '%', 50, 35, 65, 0.5, 'Sechste Tarifstufe, bis eine Million Euro.'),
  reichensatz: H('Steuersatz ab 1 Million €', 'Einkommensteuer', '%', 55, 45, 75, 0.5, 'Höchste Tarifstufe.'),
  sechstel: H('Steuer auf 13. und 14. Gehalt', 'Einkommensteuer', '%', 6, 0, 40, 0.5, 'Fester Satz auf Urlaubs- und Weihnachtsgeld über 620 Euro Freibetrag.'),
  kest: H('Kapitalertragsteuer', 'Einkommensteuer', '%', 27.5, 15, 50, 0.5, 'Satz auf Dividenden und Kursgewinne; das Modell wendet ihn auf alle Kapitalerträge der Haushalte an.'),
  familienbonus: H('Familienbonus Plus', 'Einkommensteuer', '€/Jahr', 2000.16, 0, 4000, 50, 'Abzug von der Steuer je Kind unter 18 Jahren.'),
  rente: H('Pensionsbeitrag', 'Sozialabgaben', '%', 22.8, 16, 28, 0.1, 'Beitragssatz zur Pensionsversicherung: 10,25 Prozent Beschäftigte, 12,55 Prozent Betriebe.'),
  kranken: H('Krankenversicherungsbeitrag', 'Sozialabgaben', '%', 7.65, 4, 12, 0.05, 'Beschäftigte und Betriebe tragen ihn fast je zur Hälfte.'),
  arbeitslosen: H('Arbeitslosenbeitrag', 'Sozialabgaben', '%', 5.9, 0, 8, 0.1, 'Je zur Hälfte; für kleine Löhne zahlen Beschäftigte weniger.'),
  bemessung: H('Höchstbeitragsgrundlage', 'Sozialabgaben', '%', 100, 80, 200, 5, 'Einkommen, bis zu dem Beiträge fällig werden, im Verhältnis zu heute (6.930 Euro im Monat).'),
  flaf: H('FLAF-Beitrag', 'Lohnabgaben', '%', 3.7, 0, 6, 0.1, 'Beitrag der Betriebe zum Familienlastenausgleichsfonds, auf die gesamte Lohnsumme.'),
  kommunal: H('Kommunalsteuer', 'Lohnabgaben', '%', 3, 0, 6, 0.1, 'Steuer der Gemeinden auf die Lohnsumme.'),
  mwst: H('Umsatzsteuer', 'Verbrauch', '%', 20, 10, 27, 0.5, 'Regelsatz.', { dauerWaehlbar: true }),
  mwstErm: H('Ermäßigter Satz', 'Verbrauch', '%', 10, 0, 20, 0.5, 'Gilt vor allem für übrige Lebensmittel, Mieten, Gaststätten, Bücher und Verkehrsmittel. Die wenigen Güter zu 13 Prozent rechnet das Modell mit.', { dauerWaehlbar: true }),
  mwstLm: H('Satz für Grundnahrungsmittel', 'Verbrauch', '%', 4.9, 0, 20, 0.1, 'Seit 1. Juli 2026; vorher 10 Prozent.', { dauerWaehlbar: true }),
  energiesteuer: H('Verbrauchsteuern', 'Verbrauch', '%', 100, 0, 200, 5, 'Mineralöl-, Energie-, Tabak-, Alkohol- und Versicherungsteuer im Verhältnis zu heute.'),
  koerperschaft: H('Körperschaftsteuer', 'Unternehmen', '%', 23, 10, 35, 0.5, 'Satz auf Gewinne von Kapitalgesellschaften.'),
  regelsatz: H('Sozialhilfe', 'Transfers', '€/Monat', r.sozialhilfe_m, 800, 1600, 10, 'Höchstsatz für Alleinstehende samt Wohnanteil; die übrigen Sätze folgen im selben Verhältnis.'),
  kindergeld: H('Familienbeihilfe', 'Transfers', '€/Monat', r.familienbeihilfe_m, 0, 500, 5, 'Je Kind von drei bis neun Jahren, samt Kinderabsetzbetrag.'),
  rentenniveau: H('Pensionshöhe', 'Transfers', '%', 100, 85, 115, 1, 'Alle Pensionen im Verhältnis zu heute.'),
  staatskonsum: H('Staatskonsum', 'Staatsausgaben', '% des BIP', 0, -3, 3, 0.1, 'Zusätzliche laufende Ausgaben für Personal, Güter und Dienste.', { dauerWaehlbar: true }),
  staatsinvest: H('Öffentliche Investitionen', 'Staatsausgaben', '% des BIP', 0, -2, 3, 0.1, 'Zusätzliche Ausgaben für Straßen, Schulen, Netze.', { dauerWaehlbar: true }),
  weltnachfrage: H('Weltnachfrage', 'Äußere Schocks', '%', 0, -15, 15, 0.5, 'Nachfrage auf den Absatzmärkten österreichischer Exporteure, vor allem Deutschland.', { dauerWaehlbar: true, extern: true }),
  energiepreis: H('Energie-Importpreise', 'Äußere Schocks', '%', 0, -50, 150, 5, 'Preise für importiertes Öl und Gas.', { dauerWaehlbar: true, extern: true }),
  wechselkurs: H('Aufwertung des Euro', 'Äußere Schocks', '%', 0, -20, 20, 1, 'Zusätzlich zur Reaktion auf die Zinsen.', { dauerWaehlbar: true, extern: true }),
  laufzeit: H('Aufschlag auf lange Zinsen', 'Äußere Schocks', 'Punkte', 0, -2, 3, 0.1, 'Zehnjahreszins steigt ohne Änderung des Leitzinses.', { dauerWaehlbar: true, extern: true }),
  produktivitaet: H('Produktivität', 'Äußere Schocks', '%', 0, -5, 5, 0.25, 'Mehr Produktion je Stunde, dauerhaft.', { extern: true }),
} satisfies Partial<Record<HebelName, Hebel>>

/** Steuer- und Transferrecht nach der Reform. Mindestlohn und Lohnabgaben wirken über eigene Gleichungen. */
export function rechtNach(hebel: Partial<Record<HebelName, number>>): Recht {
  const v = (n: keyof typeof HEBEL) => hebel[n] ?? HEBEL[n].basis
  const saetze = [v('eingangssatz'), v('satz30'), v('satz40'), v('satz48'), v('spitzensatz'), v('reichensatz')]
  const pv = v('rente') / HEBEL.rente.basis, kv = v('kranken') / HEBEL.kranken.basis, av = v('arbeitslosen') / HEBEL.arbeitslosen.basis
  return {
    ...r,
    stufen: r.stufen.map(([ab], i) => [i === 0 ? v('grundfreibetrag') : ab, saetze[i] / 100]),
    sechstelSatz: v('sechstel') / 100, kest: v('kest') / 100, familienbonus: v('familienbonus'),
    an: { ...r.an, pv: r.an.pv * pv, kv: r.an.kv * kv, av: r.an.av * av },
    ag: { ...r.ag, pv: r.ag.pv * pv, kv: r.ag.kv * kv, av: r.ag.av * av },
    pvSelbst: r.pvSelbst * pv, kvSelbst: r.kvSelbst * kv,
    hbg_m: (r.hbg_m * v('bemessung')) / 100, hbgSelbst_m: (r.hbgSelbst_m * v('bemessung')) / 100,
    sozialhilfe_m: v('regelsatz'), familienbeihilfe_m: v('kindergeld'),
  }
}
export const RECHTSHEBEL: HebelName[] = ['grundfreibetrag', 'eingangssatz', 'satz30', 'satz40', 'satz48', 'spitzensatz', 'reichensatz', 'sechstel', 'kest', 'familienbonus', 'rente', 'kranken', 'arbeitslosen', 'bemessung', 'regelsatz', 'kindergeld', 'rentenniveau']
