/**
 * Räderwerk: Rechenkern.
 *
 * Alle Größen sind Abweichungen vom Basispfad, einem gleichmäßigen Wachstumspfad mit den Strukturen
 * von 2024. Mengen, Preise und Löhne stehen als relative Abweichung (0.01 = 1 Prozent), Zinsen und
 * Quoten als Abweichung in Prozentpunkten geteilt durch 100, Geldgrößen in Mrd. Euro je Jahr.
 * Ohne Hebel sind alle Abweichungen null; das ist der Korrekturterm des Konzepts.
 *
 * Jede Gleichung ist ein Eintrag der Liste GLEICHUNGEN. Aus ihr entstehen Rechnung, Räderwerk und Karten.
 */
import { F, GLEICHUNGSTEXTE, kal, TEXTE } from '#land'
import type { SteuerArt } from '../land/typen.ts'
import { BASIS_TABELLEN, EINS, lies, MASSE, NG, NT, tabellieren, type Tabellen } from './haushalte.ts'
import { GRUPPENGEWICHT, mindestlohnwirkung, type Mindestlohnwirkung } from './mindestlohn.ts'
import { type ParamName, type Werte, zentralwerte } from './parameter.ts'
import { abweichung, LEER, rechtNach, RECHTSHEBEL, type HebelName, type Szenario } from './szenario.ts'

export const QUARTALE = 40
export const VOR = 8 // Vorlauf auf dem Basispfad für verzögerte Größen
const L = QUARTALE + VOR
const NB = kal.branchen.length
const NZ = kal.zwecke.length
const WACHSTUM = 0.03 / 4 // nominales Wachstum des Basispfads je Quartal

const summe = (a: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s }

// ================================================================ Basiswerte
const Y0 = kal.bip.Y
const A = { C: kal.bip.C, G: kal.bip.G, IU: kal.bip.IU, IW: kal.bip.IW, IG: kal.bip.IG, X: kal.bip.X, M: kal.bip.M }
const D = kal.konten, B = kal.bestaende
const LOHN0 = D.lohnErhaelt.HH - D.arbeitgeberbeitraege // Bruttolöhne und -gehälter
const T0 = BASIS_TABELLEN
const tab0 = (p: 'steuer' | 'beitragAN' | 'beitragAG' | 'grundsicherung' | 'kindergeld') => summe(T0.gruppe[p].map((z) => z[EINS]))
const AG0 = F.agAnteil * D.beitraege, AN0 = F.anAnteil * D.beitraege // Aufteilung der Sozialbeiträge (Betriebe, Versicherte)
const GRUNDSICHERUNG0 = F.grundsicherung
/** Faktoren von der Haushaltsschicht auf die Volkswirtschaftlichen Gesamtrechnungen; öffentlich ausgewiesen. */
export const SKALA = {
  lohn: LOHN0 / summe(MASSE.gruppe.lohn),
  rente: 1,
  steuer: D.est / tab0('steuer'),
  beitragAN: AN0 / tab0('beitragAN'),
  beitragAG: AG0 / tab0('beitragAG'),
  grundsicherung: GRUNDSICHERUNG0 / tab0('grundsicherung'),
  kindergeld: 1,
}
const RENTE0 = summe(MASSE.gruppe.rente)
const DIV0 = D.dividendeErhaelt.HH
const MIET0 = D.bws.HH - D.lohnZahlt.HH - summe(MASSE.gruppe.selbst) // Betriebsüberschuss ohne Selbständigeneinkommen, vor allem Wohnen
const vermoegenAnteil = (() => { const a = kal.gruppen.map((g) => g.anteil * g.vermoegen); const s = summe(a); return a.map((x) => x / s) })()

/** Jahreseinkommen der Gruppen in Mrd. Euro auf dem Basispfad. */
const E0 = kal.gruppen.map((_, g) => {
  const lohn = MASSE.gruppe.lohn[g] * SKALA.lohn
  const kap = (DIV0 * MASSE.gruppe.kapital[g]) / summe(MASSE.gruppe.kapital)
  const e = {
    lohn, selbst: MASSE.gruppe.selbst[g], rente: MASSE.gruppe.rente[g], kapital: kap, miete: 0,
    steuer: T0.gruppe.steuer[g][EINS] * SKALA.steuer, beitragAN: T0.gruppe.beitragAN[g][EINS] * SKALA.beitragAN,
    beitragAG: T0.gruppe.beitragAG[g][EINS] * SKALA.beitragAG,
    grundsicherung: T0.gruppe.grundsicherung[g][EINS] * SKALA.grundsicherung, kindergeld: T0.gruppe.kindergeld[g][EINS],
    netto: 0,
  }
  e.netto = lohn + e.selbst + e.rente + kap + e.grundsicherung + e.kindergeld - e.steuer - e.beitragAN
  return e
})
{ // Mieten und übrige Einkommen im Verhältnis des Nettoeinkommens, sodass die Summe der Gesamtrechnung entspricht
  const s = summe(E0.map((e) => e.netto)), rest = D.verfuegbar - s
  for (const e of E0) { e.miete = (rest * e.netto) / s; e.netto += e.miete }
}
export const EINKOMMEN0 = E0
const C0 = (() => { const c = E0.map((e, g) => e.netto * kal.gruppen[g].konsumquote); const s = summe(c); return c.map((x) => (x * A.C) / s) })()
const VERDIENER = Array.from(MASSE.gruppe.verdiener), PAARE = Array.from(MASSE.gruppe.paare)
const verdienerSumme = summe(VERDIENER)
/** Qualifikation: Anteil gering, mittel, hoch qualifizierter Arbeit an der Lohnsumme je Gruppe (Annahme). */
const QUALI = kal.gruppen.map((_, g) => { const u = Math.min(1, g / 9); const gering = 0.35 * (1 - u) + 0.02, hoch = 0.08 + 0.62 * u; return [gering, 1 - gering - hoch, hoch] })
const LOHNANTEIL_Q = [0, 1, 2].map((q) => summe(E0.map((e, g) => (e.lohn * QUALI[g][q]) / LOHN0)))

const nachfrage = kal.nachfrage as Record<'C' | 'G' | 'IU' | 'IW' | 'IG' | 'X', { dom: number[]; imp: number; importgehalt: number }>
const anteile = Object.fromEntries(Object.entries(nachfrage).map(([k, n]) => {
  const s = summe(n.dom) + n.imp
  return [k, { dom: n.dom.map((x) => x / s), imp: n.imp / s, gehalt: n.importgehalt }]
})) as Record<keyof typeof nachfrage, { dom: number[]; imp: number; gehalt: number }>
// Importgewichte der Nachfragekomponenten: Gehalt mal Größe, auf die Importsumme normiert
const IMPGEW = (() => { const g = (['C', 'G', 'IU', 'IW', 'IG', 'X'] as const).map((k) => anteile[k].gehalt * A[k]); const s = summe(g); return g.map((x) => x / s) })()

// Leontief-Inverse der heimischen Verflechtung
const LEONTIEF = (() => {
  const inv = Array.from({ length: NB }, (_, i) => Float64Array.from({ length: NB }, (_, j) => +(i === j)))
  let pot = inv.map((z) => Float64Array.from(z))
  for (let k = 0; k < 60; k++) {
    const neu = Array.from({ length: NB }, () => new Float64Array(NB))
    for (let i = 0; i < NB; i++) for (let m = 0; m < NB; m++) { const a = kal.aDom[i][m]; if (a) for (let j = 0; j < NB; j++) neu[i][j] += a * pot[m][j] }
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) inv[i][j] += neu[i][j]
    pot = neu
  }
  return inv
})()
// Endnachfrage je Branche nach Verwendung; Konsum über die zwölf Zwecke
const konsumDom = kal.zwecke.map((z) => { const s = summe(z.dom); return z.dom.map((x) => (x * z.ausgaben * s) / s) })
const skalaC = (() => { const s = summe(nachfrage.C.dom); const k = summe(konsumDom.map((z) => summe(z))); return s / k })()
const X0 = (() => {
  const d = Array.from({ length: NB }, (_, i) => summe(konsumDom.map((z) => z[i])) * skalaC + nachfrage.G.dom[i] + nachfrage.IU.dom[i] + nachfrage.IW.dom[i] + nachfrage.IG.dom[i] + nachfrage.X.dom[i])
  return LEONTIEF.map((z) => summe(z.map((l, j) => l * d[j])))
})()
const BWS = kal.branchen.map((b) => b.bws), BWS0 = summe(BWS)
const KOEPFE = kal.branchen.map((b) => b.personen), KOEPFE0 = summe(KOEPFE)

// ================================================================ Zustand
type Reihe = Float64Array
export interface Lauf {
  s: Szenario; p: Werte; T: Tabellen; ml: Mindestlohnwirkung | null
  v: Record<string, Reihe>; vek: Record<string, Reihe[]>
}
export interface Gleichung {
  id: string; name: string; block: string; einheit: 'prozent' | 'punkte' | 'mrd'
  formel: string; erklaerung: string; von: string[]; param: ParamName[]
  rechne: (z: Lauf, t: number) => number
}
export interface Vektorgleichung extends Omit<Gleichung, 'rechne'> { n: number; rechne: (z: Lauf, t: number, i: number) => number }

const h = (z: Lauf, n: HebelName, t: number) => abweichung(z.s, n, t - VOR)
const vorjahr = (r: Reihe, t: number) => r[t] - r[t - 4]

/** Mittlerer angekündigter Leitzinspfad über die nächsten n Quartale. */
function erwarteterLeitzins(z: Lauf, t: number, n: number): number {
  let s = 0
  for (let k = 0; k < n; k++) s += h(z, 'leitzins', t + k)
  return s / n / 100
}

const G = (id: string, name: string, block: string, einheit: Gleichung['einheit'], formel: string, erklaerung: string, von: string[], param: ParamName[], rechne: Gleichung['rechne']): Gleichung =>
  ({ id, name, block, einheit, formel, erklaerung, von, param, rechne })
const V = (n: number, ...a: Parameters<typeof G> extends [...infer K, any] ? [...K, Vektorgleichung['rechne']] : never): Vektorgleichung =>
  ({ ...(G as any)(...a), n }) as Vektorgleichung

/** Woran sich die Gegenfinanzierung ausrichtet: Schuldenquote oder Schuldenstand, in Mrd. Euro. */
const schuldenmass = (z: Lauf, t: number) => (F.schuldenregel === 'quote' ? z.v.schuldenquote[t] * Y0 : z.v.schulden[t])
const tarifZeile = (z: Lauf, t: number, posten: 'steuer' | 'beitragAN' | 'beitragAG' | 'grundsicherung', g: number, w: number, art: 'gruppe' | 'typ' = 'gruppe') => {
  const T = t >= VOR ? z.T[art] : T0[art]
  const index = z.s.tarifAufRaedern ? 1 : F.tarifindex // Teil der Inflation, um den der Tarif steigt
  if (index && posten === 'steuer') { const p = 1 + index * z.v.pC[t - 1]; return p * lies(T.steuer[g], w / p) }
  return lies(T[posten][g], w)
}
/** Lohnfaktor einer Gruppe: Stundenlohn einschließlich Mindestlohnwirkung mal Stunden je Kopf. */
const lohnfaktor = (z: Lauf, t: number, g: number) => (1 + z.v.w[t]) * (1 + z.vek.mlGruppe[g][t]) * (1 + z.v.stunden[t])

const ALLE: (Gleichung | Vektorgleichung)[] = [
  // ------------------------------------------------------------ Zinsen
  G('leitzins', 'Leitzins', 'Zinsen', 'punkte', 'i = Hebel + 0,28 · (1,5 · Inflation + 0,5 · Lücke), falls Zinsregel an',
    'Der Einlagensatz der EZB. Er ist ein Hebel. Mit eingeschalteter Zinsregel reagiert die EZB auf Deutschland mit dessen Gewicht im Euroraum, rund 28 Prozent.', ['pC', 'luecke'], [],
    ({ v, s }, t) => abweichung(s, 'leitzins', t - VOR) / 100 + (s.zinsregel ? 0.7 * (v.leitzins[t - 1] - abweichung(s, 'leitzins', t - 1 - VOR) / 100) + 0.3 * F.euroGewicht * (1.5 * vorjahr(v.pC, t - 1) + 0.5 * v.luecke[t - 1]) : 0)),
  G('langzins', 'Zehnjahreszins', 'Zinsen', 'punkte', 'l = Mittel des angekündigten Leitzinses über 40 Quartale + Laufzeitaufschlag',
    'Anleger rechnen mit dem angekündigten Leitzinspfad. Ein kurzer Zinsschritt bewegt den langen Zins deshalb kaum, ein dauerhafter voll.', ['leitzins'], [],
    (z, t) => (z.s.fest?.lang || t < VOR ? 0 : erwarteterLeitzins(z, t, 40) + 0.3 * (z.v.leitzins[t] - h(z, 'leitzins', t) / 100)) + h(z, 'laufzeit', t) / 100),
  G('zUN', 'Zins für Unternehmenskredite', 'Zinsen', 'punkte', 'z = z₋₁ + 0,5 · (Weitergabe · (Gewicht · i + (1 − Gewicht) · l) + Risiko · (−Lücke) − z₋₁)',
    'Banken geben Zinsänderungen zum Teil weiter. In schwachen Zeiten steigt der Risikoaufschlag.', ['leitzins', 'langzins', 'luecke'], ['zinsUN', 'kurzUN', 'risiko'],
    ({ v, p }, t) => 0.5 * v.zUN[t - 1] + 0.5 * (p.zinsUN * (p.kurzUN * v.leitzins[t] + (1 - p.kurzUN) * v.langzins[t]) - p.risiko * v.luecke[t - 1])),
  G('zWohn', 'Bauzins', 'Zinsen', 'punkte', 'z = z₋₁ + 0,6 · (Weitergabe · (Gewicht · i + (1 − Gewicht) · l) − z₋₁)',
    'Zins für neue Wohnungsbaukredite. Er folgt vor allem dem langen Zins.', ['langzins', 'leitzins'], ['zinsWohn', 'kurzWohn'],
    ({ v, p }, t) => 0.4 * v.zWohn[t - 1] + 0.6 * p.zinsWohn * (p.kurzWohn * v.leitzins[t] + (1 - p.kurzWohn) * v.langzins[t])),
  G('zKonsum', 'Zins für Konsumkredite', 'Zinsen', 'punkte', 'z = z₋₁ + 0,4 · (Weitergabe · i − z₋₁)', 'Ratenkredite reagieren träge.', ['leitzins'], ['zinsKonsum'],
    ({ v, p }, t) => 0.6 * v.zKonsum[t - 1] + 0.4 * p.zinsKonsum * v.leitzins[t]),
  G('zTag', 'Tagesgeldzins', 'Zinsen', 'punkte', 'z = z₋₁ + 0,5 · (Weitergabe · i − z₋₁)', 'Banken geben höhere Zinsen kaum an Sparer auf Tagesgeldkonten weiter.', ['leitzins'], ['zinsTag'],
    ({ v, p }, t) => 0.5 * v.zTag[t - 1] + 0.5 * p.zinsTag * v.leitzins[t]),
  G('zTermin', 'Termingeldzins', 'Zinsen', 'punkte', 'z = z₋₁ + 0,5 · (Weitergabe · i − z₋₁)', 'Festgeld folgt dem Leitzins viel enger als Tagesgeld.', ['leitzins'], ['zinsTermin'],
    ({ v, p }, t) => 0.5 * v.zTermin[t - 1] + 0.5 * p.zinsTermin * v.leitzins[t]),
  G('bUN', 'Durchschnittszins laufender Unternehmenskredite', 'Zinsen', 'punkte', 'b = b₋₁ + 0,08 · (zUN − b₋₁)', 'Alte Verträge laufen aus und werden zum neuen Zins ersetzt.', ['zUN'], [],
    ({ v }, t) => v.bUN[t - 1] + 0.08 * (v.zUN[t] - v.bUN[t - 1])),
  G('bWohn', 'Durchschnittszins laufender Baukredite', 'Zinsen', 'punkte', 'b = b₋₁ + 0,03 · (zWohn − b₋₁)', 'Lange Zinsbindungen schützen Hausbesitzer über Jahre.', ['zWohn'], [],
    ({ v }, t) => v.bWohn[t - 1] + F.bindungWohn * (v.zWohn[t] - v.bWohn[t - 1])),
  G('bStaat', 'Durchschnittszins der Staatsschuld', 'Zinsen', 'punkte', 'b = b₋₁ + 0,035 · (l − b₋₁)', 'Der Bund ersetzt jedes Quartal einen kleinen Teil seiner Anleihen.', ['langzins'], [],
    ({ v }, t) => v.bStaat[t - 1] + 0.035 * (v.langzins[t] - v.bStaat[t - 1])),
  G('erwartung', 'Erwartete Inflation', 'Preise', 'punkte', 'πᵉ = (1 − Anker) · Inflation der letzten vier Quartale', 'Haushalte und Betriebe glauben teils an das Inflationsziel, teils an die jüngste Erfahrung.', ['pC'], ['anker'],
    ({ v, p }, t) => (1 - p.anker) * vorjahr(v.pC, t - 1)),
  G('kurs', 'Außenwert des Euro', 'Außenhandel', 'prozent', 'e = Reaktion · Summe der erwarteten Zinsdifferenz über fünf Jahre + Schock',
    'Höhere Zinsen als im Rest der Welt machen den Euro attraktiver. Er wertet auf.', ['leitzins'], ['kurs'],
    (z, t) => (z.s.fest?.kurs || t < VOR ? 0 : z.p.kurs * (erwarteterLeitzins(z, t, 20) * 5 + (z.v.leitzins[t] - h(z, 'leitzins', t) / 100))) + h(z, 'wechselkurs', t) / 100),

  // ------------------------------------------------------------ Mindestlohn
  V(NG, 'mlGruppe', 'Mindestlohnwirkung je Einkommensgruppe', 'Löhne', 'prozent', 'Lohnplus der Branchen, verteilt nach Anteil niedriger Stundenlöhne',
    'Vom höheren Mindestlohn profitieren vor allem Haushalte der unteren Hälfte.', [], ['mlAusstrahlung'],
    (z, t, g) => (z.ml && t >= VOR ? (z.ml.gesamt * LOHN0 * GRUPPENGEWICHT[g]) / Math.max(E0[g].lohn, 0.004 * LOHN0) : 0) * Math.min(1, (t - VOR + 1) / 2)),
  V(NB, 'mlBranche', 'Mindestlohnwirkung je Branche', 'Löhne', 'prozent', 'Lohnlücke unter der neuen Grenze + Ausstrahlung bis zum 1,33-Fachen',
    'Gastgewerbe, Einzelhandel und Zeitarbeit zahlen häufig nahe am Mindestlohn und spüren ihn am stärksten.', [], ['mlAusstrahlung'],
    (z, t, b) => (z.ml && t >= VOR ? z.ml.lohnsumme[b] : 0) * Math.min(1, (t - VOR + 1) / 2)),
  G('mlStellen', 'Stellen durch Mindestlohn', 'Arbeit', 'prozent', 'Δ Stellen = Elastizität regulär · 0,84 + Elastizität Minijobs · 0,16, mal Lohnplus der Betroffenen',
    'Die Forschung findet kaum Verluste regulärer Stellen, aber einige weniger Minijobs.', [], ['mlRegulaer', 'mlMinijob'],
    (z, t) => (z.ml && t >= VOR ? z.ml.betroffen * z.ml.lohnDerBetroffenen * ((1 - F.mindestlohn.minijobAnteil) * z.p.mlRegulaer + F.mindestlohn.minijobAnteil * z.p.mlMinijob) : 0) * Math.min(1, (t - VOR + 1) / 4)),

  // ------------------------------------------------------------ Löhne und Arbeit
  G('agKosten', 'Arbeitgeberbeiträge', 'Löhne', 'prozent', 'Δ Beiträge der Betriebe / Arbeitskosten', 'Höhere Beitragssätze verteuern Arbeit, ohne dass der Bruttolohn steigt.', ['w'], [],
    (z, t) => { let s = 0, b = 0; for (let g = 0; g < NG; g++) { const w = lohnfaktor(z, t, g); s += tarifZeile(z, t, 'beitragAG', g, w) / w; b += T0.gruppe.beitragAG[g][EINS] } return (SKALA.beitragAG * (s - b) + 0.5 * z.v.svZusatz[t]) / (LOHN0 + AG0) }),
  G('lohnabgabe', 'Lohnabgaben der Betriebe', 'Löhne', 'prozent', 'Δ Satz / Arbeitskosten', 'FLAF-Beitrag und Kommunalsteuer: Abgaben auf die Lohnsumme, die nicht in die Sozialversicherung fließen.', [], [],
    (z, t) => (F.lohnabgaben / (LOHN0 + AG0)) * (abgabenJe(z, t) - 1)),
  G('w', 'Bruttolohn je Stunde', 'Löhne', 'prozent', 'Δw = Tempo · (w* − w₋₁) + Phillips · Anspannung / 4;  w* = Anteil · Preise + Produktivität − getragene Abgaben der Betriebe',
    'Löhne steigen, wenn Arbeitskräfte knapp sind, und holen Preissteigerungen mit Verzögerung auf. Einen Teil der Betriebsabgaben tragen am Ende die Beschäftigten.', ['anspannung', 'pC', 'agKosten', 'steuerUN'], ['phillips', 'lohnPreis', 'tempoLohn', 'lohnAG', 'lohnGewerbe'],
    (z, t) => { const { v, p } = z; const ziel = p.lohnPreis * v.pC[t - 1] + h(z, 'produktivitaet', t) / 100 - p.lohnAG * (v.agKosten[t] + v.lohnabgabe[t]) - (p.lohnGewerbe * h(z, F.gewinnsteuerLohn.hebel, t) * F.gewinnsteuerLohn.je / 100) / F.gewinnsteuerLohn.netto
      return v.w[t - 1] + p.tempoLohn * (ziel - v.w[t - 1]) + (p.phillips * v.anspannung[t - 1]) / 100 / 4 + (h(z, 'kvlohn', t) - h(z, 'kvlohn', t - 1)) / 100 }),
  G('anspannung', 'Anspannung am Arbeitsmarkt', 'Arbeit', 'punkte', 'offene Stellen je Arbeitslosen: θ = −Reaktion · Δu / u₀', 'Weniger Arbeitslose und mehr offene Stellen stärken die Verhandlungsmacht der Beschäftigten.', ['u'], ['anspannungU'],
    ({ v, p }, t) => (-p.anspannungU * v.u[t]) / (kal.arbeit.quote / 100)),
  G('lohnkosten', 'Reale Arbeitskosten', 'Löhne', 'prozent', 'Lohn + Arbeitgeberbeiträge − Verkaufspreise', 'Was eine Arbeitsstunde den Betrieb im Verhältnis zu seinen Preisen kostet.', ['w', 'agKosten', 'pY'], [],
    ({ v }, t) => v.w[t] + v.agKosten[t] + v.lohnabgabe[t] - v.pY[t]),
  V(3, 'l', 'Arbeitsnachfrage nach Qualifikation', 'Arbeit', 'prozent', 'l = l₋₁ + Tempo · (Beschäftigte je Prozent · (Produktion − Produktivität) − Stellenabbau durch Lohnkosten − l₋₁)',
    'Betriebe brauchen Arbeit für ihre Produktion. Wird Arbeit teurer, ersetzen sie einfache Tätigkeiten am ehesten.', ['y', 'lk'], ['koepfe', 'tempoArbeit'],
    (z, t, q) => z.vek.l[q][t - 1] + z.p.tempoArbeit * (z.p.koepfe * (z.v.y[t] - h(z, 'produktivitaet', t) / 100) - z.vek.lk[q][t] - z.vek.l[q][t - 1])),
  V(3, 'lk', 'Stellenabbau durch Lohnkosten', 'Arbeit', 'prozent', 'k = k₋₁ + Tempo · (Elastizität · reale Arbeitskosten − k₋₁)', 'Betriebe stellen ihre Arbeitsweise nur langsam um, wenn Arbeit teurer wird.', ['lohnkosten'], ['nachfrageGering', 'nachfrageMittel', 'nachfrageHoch', 'tempoLohnkosten'],
    ({ v, vek, p }, t, q) => vek.lk[q][t - 1] + p.tempoLohnkosten * ([p.nachfrageGering, p.nachfrageMittel, p.nachfrageHoch][q] * v.lohnkosten[t] - vek.lk[q][t - 1])),
  G('e', 'Erwerbstätige', 'Arbeit', 'prozent', 'e = Summe der Qualifikationen, gewichtet + Stellen durch Mindestlohn', 'Zahl der Menschen mit Arbeit.', ['l', 'mlStellen'], [],
    ({ v, vek }, t) => { let s = v.mlStellen[t]; for (let q = 0; q < 3; q++) s += LOHNANTEIL_Q[q] * vek.l[q][t]; return s }),
  G('stunden', 'Stunden je Kopf', 'Arbeit', 'prozent', 'Teil der Produktion, den Überstunden und Kurzarbeit auffangen', 'Betriebe ändern zuerst die Arbeitszeit und erst danach die Zahl der Stellen.', ['y', 'e'], [],
    ({ v }, t) => 0.7 * v.stunden[t - 1] + 0.3 * 0.35 * (v.y[t] - v.e[t])),
  V(NG, 'netto', 'Nettolohn je Einkommensgruppe', 'Haushalte', 'prozent', 'Bruttolohn − Einkommensteuer − Beiträge, nach dem Recht 2026 je Haushalt gerechnet',
    'Hier greift das vollständige Steuer- und Abgabenrecht: Tarif, Splitting, Beitragsgrenzen, Günstigerprüfung.', ['w', 'mlGruppe'], [],
    (z, t, g) => { const e = E0[g]; if (e.lohn < 1) return 0; const w = lohnfaktor(z, t, g)
      const neu = e.lohn * w - SKALA.steuer * tarifZeile(z, t, 'steuer', g, w) - SKALA.beitragAN * tarifZeile(z, t, 'beitragAN', g, w) - (z.v.estZusatz[t] * e.steuer) / D.est - (0.5 * z.v.svZusatz[t] * e.beitragAN) / AN0
      const alt = e.lohn - e.steuer - e.beitragAN
      return (neu - alt) / Math.max(alt, 0.3 * e.lohn) }),
  G('angebot', 'Arbeitsangebot', 'Arbeit', 'prozent', 'a = a₋₁ + Tempo · (Σ Elastizität · realer Nettolohn + Ermutigung · Erwerbstätige − a₋₁)',
    'Lohnt sich Arbeit netto mehr, arbeiten mehr Menschen oder länger. Die Wirkung ist gemessen, aber klein.', ['netto', 'pC', 'e'], ['angebotSingle', 'angebotPaar', 'tempoAngebot', 'ermutigung'],
    ({ v, vek, p }, t) => { let s = 0; for (let g = 0; g < NG; g++) { const el = PAARE[g] * p.angebotPaar + (VERDIENER[g] - PAARE[g]) * p.angebotSingle; s += (el / verdienerSumme) * (vek.netto[g][t] - v.pC[t]) }
      return v.angebot[t - 1] + p.tempoAngebot * (s - v.angebot[t - 1]) }),
  G('u', 'Arbeitslosenquote', 'Arbeit', 'punkte', 'Δu = (1 − u₀) · ((1 − Ermutigung) · (Angebot − Erwerbstätige))', 'Anteil der Menschen, die Arbeit suchen und keine finden.', ['e', 'angebot'], ['ermutigung'],
    ({ v, p }, t) => Math.max(-0.05, (1 - kal.arbeit.quote / 100) * (v.angebot[t] - (1 - p.ermutigung) * v.e[t]))),

  // ------------------------------------------------------------ Preise
  G('pM', 'Importpreise', 'Preise', 'prozent', 'pM = pM₋₁ + 0,5 · (−Weitergabe · Außenhandelsanteil · Kurs − pM₋₁)', 'Ein stärkerer Euro macht Einfuhren billiger.', ['kurs'], ['kursPreis', 'aussenEuro'],
    ({ v, p }, t) => 0.5 * v.pM[t - 1] - 0.5 * p.kursPreis * p.aussenEuro * v.kurs[t]),
  G('pEnergie', 'Preis importierter Energie', 'Preise', 'prozent', 'Schock − Kurs', 'Öl und Gas werden in Dollar gehandelt.', ['kurs'], [],
    (z, t) => 0.4 * z.v.pEnergie[t - 1] + 0.6 * (h(z, 'energiepreis', t) / 100 - 0.8 * z.v.kurs[t])),
  V(NB, 'pB', 'Erzeugerpreise der Branchen', 'Preise', 'prozent', 'pB = pB₋₁ + Tempo · (Vorleistungen + Importe + Überwälzung · Lohnstückkosten + Marge − pB₋₁)',
    'Jede Branche kalkuliert mit den Preisen ihrer Zulieferer, mit Importen und Löhnen. So wandert eine Kostenänderung durch die Lieferketten.', ['w', 'agKosten', 'mlBranche', 'pM', 'pEnergie', 'luecke', 'steuerUN'], ['ueberwaelzung', 'tempoPreis', 'auslastung', 'mlPreis'],
    (z, t, j) => { const { v, vek, p } = z, b = kal.branchen[j]
      let vor = 0; for (let i = 0; i < NB; i++) vor += kal.aDom[i][j] * vek.pB[i][t]
      const en = kal.energieImport[j], lohn = v.w[t] + v.agKosten[t] + v.lohnabgabe[t] - h(z, 'produktivitaet', t) / 100
      let domVor = 0; for (let i = 0; i < NB; i++) domVor += kal.aDom[i][j]
      const marge = Math.max(0, 1 - domVor - b.importAnteil - b.lohnAnteil)
      const ziel = vor + (b.importAnteil - en) * v.pM[t] + en * v.pEnergie[t] + b.lohnAnteil * (p.ueberwaelzung * lohn + p.mlPreis * vek.mlBranche[j][t]) +
        marge * (0.5 * v.pY[t - 1] + 0.25 * v.steuerUN[t]) + p.auslastung * v.luecke[t]
      return vek.pB[j][t - 1] + p.tempoPreis * (ziel - vek.pB[j][t - 1]) }),
  V(NZ, 'pZ', 'Verbraucherpreise je Konsumzweck', 'Preise', 'prozent', 'pZ = Branchenpreise und Importe laut Brückenmatrix + Überwälzung · Steueränderung',
    'Zwölf Körbe von Nahrung bis Restaurant. Mehrwert- und Verbrauchsteuern setzen hier an.', ['pB', 'pM', 'pEnergie', 'steuerpreis'], [],
    (z, t, k) => { const { v, vek } = z, c = kal.zwecke[k]
      let s = (c.importe - c.energieImporte) * v.pM[t] + c.energieImporte * v.pEnergie[t]
      for (let i = 0; i < NB; i++) if (c.dom[i]) s += c.dom[i] * vek.pB[i][t]
      let netto = 1 - c.verbrauchsteuer
      for (const m of F.mwst) netto -= (c[m.feld] * m.satz) / (1 + m.satz)
      return netto * s + vek.steuerpreis[k][t] }),
  V(NZ, 'steuerpreis', 'Steuern im Verbraucherpreis', 'Staat', 'prozent', 'Überwälzung · Δ Steuer / Preis', 'Händler geben Steueränderungen bei Autos und Möbeln fast ganz weiter, bei Lebensmitteln zu rund drei Vierteln.', ['mwstZusatz'], ['mwstGebrauch', 'mwstVerbrauch'],
    (z, t, k) => { const c = kal.zwecke[k], gebrauch = ['kleidung', 'einrichtung', 'verkehr', 'kommunikation'].includes(c.id)
      const pass = gebrauch ? z.p.mwstGebrauch : z.p.mwstVerbrauch
      return pass * steuerZweck(z, t, k) * 0.75 + 0.25 * (t > VOR ? pass * steuerZweck(z, t - 1, k) : 0) }),
  G('pC', 'Verbraucherpreise', 'Preise', 'prozent', 'gewichtetes Mittel der zwölf Konsumzwecke', 'Preisniveau im Vergleich zum Basispfad. Die Inflation ist seine Veränderung.', ['pZ'], [],
    ({ vek }, t) => { let s = 0; for (let k = 0; k < NZ; k++) s += (kal.zwecke[k].ausgaben / A.C) * vek.pZ[k][t]; return s }),
  V(NG, 'pG', 'Preisniveau je Einkommensgruppe', 'Haushalte', 'prozent', 'Zweckpreise, gewichtet mit dem Warenkorb der Gruppe', 'Ärmere Haushalte geben mehr für Miete, Energie und Essen aus. Ihre Inflation weicht deshalb ab.', ['pZ'], [],
    ({ vek }, t, g) => { let s = 0; const k0 = kal.gruppen[g].korb; for (let k = 0; k < NZ; k++) s += k0[k] * vek.pZ[k][t]; return s }),
  G('pG_', 'Preise staatlicher Leistungen', 'Preise', 'prozent', 'Branchenpreise laut Staatsnachfrage', 'Überwiegend Löhne von Lehrkräften, Pflege und Verwaltung.', ['pB'], [], (z, t) => nachfragepreis(z, t, 'G')),
  G('pI', 'Investitionsgüterpreise', 'Preise', 'prozent', 'Branchenpreise laut Investitionsnachfrage', 'Maschinen, Fahrzeuge, Bauten.', ['pB', 'pM'], [], (z, t) => (nachfragepreis(z, t, 'IU') * A.IU + nachfragepreis(z, t, 'IW') * A.IW + nachfragepreis(z, t, 'IG') * A.IG) / (A.IU + A.IW + A.IG)),
  G('pBau', 'Baukosten', 'Preise', 'prozent', 'Branchenpreise laut Wohnungsbau', 'Was ein neues Haus ohne Grundstück kostet.', ['pB'], [], (z, t) => nachfragepreis(z, t, 'IW')),
  G('pX', 'Exportpreise', 'Außenhandel', 'prozent', 'Branchenpreise laut Exportnachfrage', 'Preise deutscher Ausfuhren in Euro.', ['pB'], [], (z, t) => nachfragepreis(z, t, 'X')),
  G('pY', 'Preisniveau der Produktion', 'Preise', 'prozent', 'Verwendungspreise abzüglich Importpreise', 'Deflator des Bruttoinlandsprodukts.', ['pC', 'pI', 'pX', 'pM'], [],
    ({ v }, t) => (A.C * v.pC[t] + A.G * v.pG_[t] + (A.IU + A.IW + A.IG) * v.pI[t] + A.X * v.pX[t] - A.M * (0.93 * v.pM[t] + 0.07 * v.pEnergie[t])) / Y0),

  // ------------------------------------------------------------ Einkommen der Haushalte
  G('rentenanpassung', 'Rentenanpassung', 'Haushalte', 'prozent', 'Rente = Rente₋₁ + 0,3 · (Lohn vor fünf Quartalen − Rente₋₁)', 'Renten folgen den Löhnen mit rund einem Jahr Verzögerung.', ['w'], [],
    ({ v }, t) => v.rentenanpassung[t - 1] + 0.3 * ((F.rentenNach === 'lohn' ? v.w : v.pC)[t - 5] - v.rentenanpassung[t - 1])),
  G('gewinn', 'Unternehmensgewinne', 'Unternehmen', 'prozent', 'Wertschöpfung − Arbeitskosten − Unternehmensteuern − Zinsen', 'Was nach Löhnen, Zinsen und Steuern übrig bleibt.', ['y', 'pY', 'w', 'steuerUN', 'bUN'], [],
    (z, t) => { const f = flussGewinn(z, t); return f / GEWINN0 }),
  G('dividende', 'Ausschüttungen', 'Unternehmen', 'prozent', 'd = d₋₁ + Tempo · (Gewinn − d₋₁)', 'Unternehmen glätten ihre Ausschüttungen.', ['gewinn'], ['ausschuettung'],
    ({ v, p }, t) => v.dividende[t - 1] + p.ausschuettung * (v.gewinn[t] - v.dividende[t - 1])),
  V(NG, 'yd', 'Verfügbares Einkommen je Gruppe', 'Haushalte', 'prozent', 'Löhne + Gewinne + Renten + Leistungen + Zinsen − Steuern − Beiträge',
    'Was nach Steuern, Abgaben und Leistungen zum Ausgeben oder Sparen bleibt, noch ohne Bereinigung um Preise.', ['netto', 'e', 'rentenanpassung', 'dividende', 'zTermin', 'bWohn'], [],
    (z, t, g) => { const e = einkommen(z, t, g); return e / E0[g].netto - 1 }),
  G('ydReal', 'Reales verfügbares Einkommen', 'Haushalte', 'prozent', 'Summe der Gruppen, geteilt durch die Verbraucherpreise', 'Kaufkraft aller Haushalte.', ['yd', 'pC'], [],
    ({ v, vek }, t) => { let s = 0; for (let g = 0; g < NG; g++) s += vek.yd[g][t] * E0[g].netto; return (1 + s / D.verfuegbar) / (1 + v.pC[t]) - 1 }),
  G('aktien', 'Aktienkurse', 'Vermögen', 'prozent', 'a = a₋₁ + 0,3 · (Gewinn · 0,5 − Reaktion · (l − πᵉ) − a₋₁)', 'Kurse spiegeln Gewinne und den Zins, mit dem Anleger sie abzinsen.', ['gewinn', 'langzins', 'erwartung'], ['aktienZins'],
    ({ v, p }, t) => v.aktien[t - 1] + 0.3 * (0.5 * v.dividende[t] - p.aktienZins * (v.langzins[t] - v.erwartung[t]) - v.aktien[t - 1])),
  G('hauspreis', 'Hauspreise', 'Vermögen', 'prozent', 'h = h₋₁ + Tempo · (Einkommen + Preise − Reaktion · (Bauzins − πᵉ) − h₋₁)', 'Billige Kredite und steigende Einkommen treiben Hauspreise. Sie reagieren über Jahre.', ['ydReal', 'pC', 'zWohn', 'erwartung'], ['hausZins', 'tempoHaus'],
    ({ v, p }, t) => v.hauspreis[t - 1] + p.tempoHaus * (v.ydReal[t] + v.pC[t] - p.hausZins * (v.zWohn[t] - v.erwartung[t]) - v.hauspreis[t - 1])),
  V(NG, 'vermoegen', 'Nettovermögen je Gruppe', 'Vermögen', 'mrd', 'V = V₋₁ + Ersparnis + Umbewertung von Aktien und Immobilien', 'Vermögen wächst durch Sparen und durch steigende Kurse und Hauspreise.', ['yd', 'cG', 'aktien', 'hauspreis'], [],
    (z, t, g) => { const { v, vek } = z
      const spar = (E0[g].netto * vek.yd[g][t] - C0[g] * ((1 + vek.cG[g][t]) * (1 + vek.pG[g][t]) - 1)) / 4
      const um = vermoegenAnteil[g] * (B.aktienHH * (v.aktien[t] - v.aktien[t - 1]) + B.immobilienHH * (v.hauspreis[t] - v.hauspreis[t - 1]))
      return vek.vermoegen[g][t - 1] / (1 + WACHSTUM) + spar + um }),
  V(NG, 'cG', 'Konsum je Einkommensgruppe', 'Haushalte', 'prozent', 'c = c₋₁ + Tempo · (c* − c₋₁) + (sofortige Quote / Konsumquote − Tempo) · Δ Einkommen;  c* = Einkommen + Vermögenseffekt − Realzins',
    'Einen Teil jeder Einkommensänderung geben Haushalte sofort aus, untere Gruppen mehr als obere. Der Rest folgt nach und nach.', ['yd', 'pG', 'vermoegen', 'zTermin', 'erwartung'], ['mpcUnten', 'mpcOben', 'tempoKonsum', 'vermoegen', 'zinsSparen'],
    (z, t, g) => { const { v, vek, p } = z
      const real = (k: number) => (1 + vek.yd[g][k]) / (1 + vek.pG[g][k]) - 1
      const quote = p.mpcUnten + ((p.mpcOben - p.mpcUnten) * Math.min(g, 9)) / 9
      const sofort = Math.min(1, (quote * E0[g].netto) / C0[g])
      const vermoegen = (p.vermoegen * (vek.vermoegen[g][t - 1] - vermoegenAnteil[g] * (B.immobilienHH + B.aktienHH) * v.pC[t])) / C0[g]
      const ziel = real(t) + Math.max(-0.2, Math.min(0.2, vermoegen)) - p.zinsSparen * (v.zTermin[t] - v.erwartung[t])
      return vek.cG[g][t - 1] + p.tempoKonsum * (ziel - vek.cG[g][t - 1]) + (sofort - p.tempoKonsum) * (real(t) - real(t - 1)) }),
  G('c', 'Privater Konsum', 'Haushalte', 'prozent', 'Summe der Gruppen', 'Gut die Hälfte des Bruttoinlandsprodukts.', ['cG'], [],
    ({ vek }, t) => { let s = 0; for (let g = 0; g < NG; g++) s += C0[g] * vek.cG[g][t]; return s / A.C }),
  V(NZ, 'cZ', 'Konsum je Zweck', 'Haushalte', 'prozent', 'Konsum der Gruppen laut Warenkorb − Ausweichen · relativer Preis', 'Wird ein Zweck teurer als die übrigen, weichen Haushalte teilweise aus.', ['cG', 'pZ'], ['preisKonsum'],
    ({ v, vek, p }, t, k) => { let s = 0, b = 0; for (let g = 0; g < NG; g++) { const x = C0[g] * kal.gruppen[g].korb[k]; b += x; s += x * vek.cG[g][t] }
      return s / b - p.preisKonsum * (vek.pZ[k][t] - v.pC[t]) }),

  // ------------------------------------------------------------ Investitionen und Kredit
  G('steuerUN', 'Unternehmensteuersatz', 'Staat', 'punkte', 'Körperschaftsteuer · (1 + Soli) + Gewerbesteuer', 'Gesamtbelastung einbehaltener Gewinne, zurzeit rund 30 Prozent.', [], [],
    (z, t) => F.gewinnsteuer((n) => h(z, n, t))),
  G('nutzungskosten', 'Kapitalnutzungskosten', 'Unternehmen', 'prozent', '(Kreditanteil · (zUN − πᵉ) + 0,2 · l) / 10 % + Steuergewicht · Steuersatz', 'Was es kostet, eine Maschine ein Jahr lang zu nutzen: Zins, Verschleiß, Steuern.', ['zUN', 'langzins', 'erwartung', 'steuerUN'], ['kreditanteil', 'steuerkosten'],
    ({ v, p }, t) => (p.kreditanteil * (v.zUN[t] - v.erwartung[t])) / 0.1 + p.steuerkosten * v.steuerUN[t]),
  G('k', 'Kapitalstock der Unternehmen', 'Unternehmen', 'prozent', 'k = k₋₁ + 2,2 % · (Investitionen − k₋₁)', 'Maschinen, Gebäude und Software.', ['iu'], [],
    ({ v }, t) => v.k[t - 1] + 0.022 * (v.iu[t] - v.k[t - 1])),
  G('iu', 'Unternehmensinvestitionen', 'Unternehmen', 'prozent', 'i = i₋₁ + Tempo · (Akzelerator · Produktion − Elastizität · Nutzungskosten + Lücke / 2,2 % · (Zielkapital − k) − i₋₁)',
    'Betriebe investieren mehr, wenn sie mehr verkaufen, und weniger, wenn Kapital teurer wird.', ['y', 'nutzungskosten', 'k'], ['akzelerator', 'kapitalkosten', 'luecke', 'tempoInvest'],
    ({ v, p }, t) => { const ziel = v.y[t] - p.kapitalkosten * v.nutzungskosten[t]
      return v.iu[t - 1] + p.tempoInvest * (p.akzelerator * v.y[t] - p.kapitalkosten * v.nutzungskosten[t] + (p.luecke / 0.022) * (ziel - v.k[t - 1]) - v.iu[t - 1]) }),
  G('iw', 'Wohnungsbau', 'Bau', 'prozent', 'i = i₋₁ + Tempo · (Einkommen − Zinsreaktion · (Bauzins − πᵉ) + Preisreaktion · (Hauspreise − Baukosten) − i₋₁)',
    'Der zinsempfindlichste Teil der Wirtschaft: Schon ein Punkt Bauzins entscheidet über viele Bauvorhaben.', ['ydReal', 'zWohn', 'erwartung', 'hauspreis', 'pBau'], ['wohnZins', 'wohnEink', 'wohnPreis', 'tempoWohn'],
    ({ v, p }, t) => v.iw[t - 1] + p.tempoWohn * (p.wohnEink * v.ydReal[t] - p.wohnZins * (v.zWohn[t] - v.erwartung[t]) + p.wohnPreis * (v.hauspreis[t] - v.pBau[t]) - v.iw[t - 1])),
  G('kreditUN', 'Unternehmenskredite', 'Kredit', 'prozent', 'L = L₋₁ + Tempo · (Kapital + Preise − Zinsreaktion · zUN − L₋₁)', 'Bestand der Bankkredite an Unternehmen.', ['iu', 'k', 'pI', 'zUN'], ['kreditZins', 'tempoKredit'],
    ({ v, p }, t) => v.kreditUN[t - 1] + p.tempoKredit * (0.7 * v.k[t] + 0.3 * v.iu[t] + v.pI[t] - p.kreditZins * v.zUN[t] - v.kreditUN[t - 1])),
  G('kreditWohn', 'Baukredite', 'Kredit', 'prozent', 'L = L₋₁ + Tempo / 2 · (0,6 · Hauspreise + 0,4 · (Wohnungsbau + Baukosten) − Zinsreaktion · Bauzins − L₋₁)', 'Bestand der Wohnungsbaukredite privater Haushalte.', ['hauspreis', 'iw', 'pBau', 'zWohn'], ['kreditZins', 'tempoKredit'],
    ({ v, p }, t) => v.kreditWohn[t - 1] + 0.5 * p.tempoKredit * (0.6 * v.hauspreis[t] + 0.4 * (v.iw[t] + v.pBau[t]) - p.kreditZins * v.zWohn[t] - v.kreditWohn[t - 1])),
  G('kreditKonsum', 'Konsumkredite', 'Kredit', 'prozent', 'L = L₋₁ + Tempo · (Konsum + Preise − Zinsreaktion · zKonsum − L₋₁)', 'Ratenkredite und Überziehungen.', ['c', 'pC', 'zKonsum'], ['kreditZins', 'tempoKredit'],
    ({ v, p }, t) => v.kreditKonsum[t - 1] + p.tempoKredit * (v.c[t] + v.pC[t] - p.kreditZins * v.zKonsum[t] - v.kreditKonsum[t - 1])),

  // ------------------------------------------------------------ Staat, Ausland, Gesamtwirtschaft
  G('g', 'Staatskonsum', 'Staat', 'prozent', 'Hebel − Kürzung zur Finanzierung', 'Verwaltung, Schulen, Gesundheit, Verteidigung.', ['kuerzung'], [],
    (z, t) => (h(z, 'staatskonsum', t) / 100) * (Y0 / A.G) - z.v.kuerzung[t] / A.G),
  G('ig', 'Öffentliche Investitionen', 'Staat', 'prozent', 'Hebel', 'Straßen, Schienen, Schulen, Netze.', [], [], (z, t) => (h(z, 'staatsinvest', t) / 100) * (Y0 / A.IG)),
  G('x', 'Exporte', 'Außenhandel', 'prozent', 'x = x₋₁ + Tempo · (Weltnachfrage − Elastizität · (Exportpreise + Kurs · Außenhandelsanteil) − x₋₁)', 'Deutsche Ausfuhren hängen an der Weltkonjunktur und an ihren Preisen im Vergleich zur Konkurrenz.', ['pX', 'kurs'], ['exportPreis', 'aussenEuro', 'tempoExport'],
    (z, t) => { const { v, p } = z; const welt = h(z, 'weltnachfrage', t) / 100
      return v.x[t - 1] + p.tempoExport * (-p.exportPreis * (v.pX[t] + p.aussenEuro * v.kurs[t]) - (v.x[t - 1] - v.welt[t - 1])) + (welt - v.welt[t - 1]) }),
  G('welt', 'Weltnachfrage', 'Außenhandel', 'prozent', 'Schock', 'Nachfrage auf den Absatzmärkten.', [], [], (z, t) => h(z, 'weltnachfrage', t) / 100),
  G('m', 'Importe', 'Außenhandel', 'prozent', 'm = Σ Importgehalt · Komponente + (kurzfristige Elastizität − 1) · Δ Nachfrage + Preisreaktion · (Inlandspreise − Importpreise)',
    'Jede Verwendung hat ihren eigenen Importgehalt: Maschinen viel, Behörden wenig.', ['c', 'iu', 'x', 'pY', 'pM'], ['importNachfrage', 'importPreis'],
    ({ v, p }, t) => { const komp = [v.c[t], v.g[t], v.iu[t], v.iw[t], v.ig[t], v.x[t]]; let s = 0; for (let k = 0; k < 6; k++) s += IMPGEW[k] * komp[k]
      const vor = (IMPGEW[0] * v.c[t - 4] + IMPGEW[1] * v.g[t - 4] + IMPGEW[2] * v.iu[t - 4] + IMPGEW[3] * v.iw[t - 4] + IMPGEW[4] * v.ig[t - 4])
      return s + (p.importNachfrage - 1) * 0.5 * (s - IMPGEW[5] * v.x[t] - vor) + p.importPreis * (v.pY[t] - v.pM[t]) }),
  G('y', 'Bruttoinlandsprodukt', 'Gesamtwirtschaft', 'prozent', 'Y = Konsum + Staat + Investitionen + Exporte − Importe', 'Alles, was in Deutschland in einem Quartal produziert wird, ohne Preisänderungen.', ['c', 'g', 'iu', 'iw', 'ig', 'x', 'm'], [],
    ({ v }, t) => (A.C * v.c[t] + A.G * v.g[t] + A.IU * v.iu[t] + A.IW * v.iw[t] + A.IG * v.ig[t] + A.X * v.x[t] - A.M * v.m[t]) / Y0),
  G('potenzial', 'Produktionspotenzial', 'Gesamtwirtschaft', 'prozent', '0,65 · Arbeitsangebot + 0,35 · Kapital + Produktivität', 'Was die Wirtschaft bei normaler Auslastung herstellen kann.', ['angebot', 'k'], [],
    (z, t) => 0.65 * z.v.angebot[t] + 0.35 * (z.v.k[t] * 0.6 + z.v.kStaat[t] * 0.15) + h(z, 'produktivitaet', t) / 100),
  G('kStaat', 'Öffentlicher Kapitalstock', 'Staat', 'prozent', 'k = k₋₁ + 1,5 % · (öffentliche Investitionen − k₋₁)', 'Bessere Straßen und Netze erhöhen langsam das Potenzial.', ['ig'], [], ({ v }, t) => v.kStaat[t - 1] + 0.015 * (v.ig[t] - v.kStaat[t - 1])),
  G('luecke', 'Produktionslücke', 'Gesamtwirtschaft', 'prozent', 'Produktion − Potenzial', 'Positiv heißt überausgelastet: Preise und Löhne steigen schneller.', ['y', 'potenzial'], [], ({ v }, t) => v.y[t] - v.potenzial[t]),

  // ------------------------------------------------------------ Finanzierung
  G('saldo', 'Haushaltssaldo des Staates', 'Staat', 'mrd', 'Einnahmen − Ausgaben aller öffentlichen Haushalte', 'Abweichung vom Basispfad, auf das Jahr gerechnet. Negativ heißt mehr Defizit.', ['steuereinnahmen', 'g', 'bStaat', 'rentenanpassung'], [], (z, t) => staatssaldo(z, t)),
  G('schulden', 'Staatsschulden', 'Staat', 'mrd', 'S = S₋₁ / (1 + Wachstum) − Saldo / 4', 'Schulden im Vergleich zum Basispfad.', ['saldo'], [], ({ v }, t) => v.schulden[t - 1] / (1 + WACHSTUM) - v.saldo[t] / 4),
  G('schuldenquote', 'Schuldenquote', 'Staat', 'punkte', '(Schulden) / nominales BIP', 'Staatsschulden im Verhältnis zur Wirtschaftsleistung.', ['schulden', 'y', 'pY'], [],
    ({ v }, t) => (B.staatsschuld + v.schulden[t]) / (Y0 * (1 + v.y[t]) * (1 + v.pY[t])) - B.staatsschuld / Y0),
  G('bedarf', 'Finanzierungsbedarf', 'Staat', 'mrd', 'f = f₋₁ + 0,25 · Defizit₋₁ + Rückführung der Schuldenquote', 'Greift nur, wenn eine Gegenfinanzierung gewählt ist. Die Schuldenquote kehrt dann in rund fünf Jahren zum Basispfad zurück.', ['saldo', 'schuldenquote'], [],
    (z, t) => { const { v, s } = z; return (s.finanzierung === 'schulden' || t < VOR ? 0 : 0.98 * v.bedarf[t - 1] + 0.7 * (schuldenmass(z, t - 1) - schuldenmass(z, t - 2)) + 0.08 * schuldenmass(z, t - 1)) }),
  G('estZusatz', 'Einkommensteuer zur Finanzierung', 'Staat', 'mrd', 'Bedarf, falls über Einkommensteuer finanziert', 'Aufschlag im Verhältnis zur bisherigen Steuer.', ['bedarf'], [], ({ v, s }, t) => (s.finanzierung === 'est' ? v.bedarf[t] : 0)),
  G('mwstZusatz', 'Mehrwertsteuer zur Finanzierung', 'Staat', 'punkte', 'Bedarf / Aufkommen je Punkt', 'Aufschlag auf den Regelsatz.', ['bedarf'], [], ({ v, s }, t) => (s.finanzierung === 'mwst' ? v.bedarf[t] / F.mwstBasis : 0)),
  G('kuerzung', 'Ausgabenkürzung zur Finanzierung', 'Staat', 'mrd', 'Bedarf, falls über Kürzung finanziert', 'Geringerer Staatskonsum.', ['bedarf'], [], ({ v, s }, t) => (s.finanzierung === 'kuerzung' ? v.bedarf[t] : 0)),
  G('svSaldo', 'Saldo der Sozialversicherung', 'Staat', 'mrd', 'Beiträge − Renten und Sachleistungen, vor Ausgleich', 'Fehlbeträge gleicht der Bund aus oder, je nach Schalter, der Beitragssatz.', ['w', 'e', 'rentenanpassung'], [], (z, t) => sozialsaldo(z, t)),
  G('svZusatz', 'Zusätzliche Sozialbeiträge', 'Staat', 'mrd', 'Fehlbetrag, falls über Beiträge ausgeglichen', 'Je zur Hälfte von Beschäftigten und Betrieben.', ['svSaldo'], [], ({ v, s }, t) => (s.sozialversicherung === 'beitrag' && t >= VOR ? 0.7 * v.svZusatz[t - 1] - 0.3 * v.svSaldo[t - 1] : 0)),
  G('steuereinnahmen', 'Steuern und Beiträge', 'Staat', 'mrd', 'Summe aller Steuern und Sozialbeiträge', 'Abweichung vom Basispfad, auf das Jahr gerechnet.', ['yd', 'w', 'e', 'c', 'gewinn'], [], (z, t) => { const s = steuern(z, t); return s.est + s.unternehmen + s.mwst + s.verbrauch + s.sonstige + s.beitraege + s.lohnabgaben }),

  // ------------------------------------------------------------ Branchen
  V(NB, 'xB', 'Produktion je Branche', 'Branchen', 'prozent', 'Leontief-Inverse mal Endnachfrage, auf das BIP abgeglichen', 'Die Nachfrage trifft zuerst einzelne Branchen und dann deren Zulieferer.', ['cZ', 'g', 'iu', 'iw', 'ig', 'x', 'y'], [],
    (z, t, j) => { let s = 0; const row = LEONTIEF[j]; for (let i = 0; i < NB; i++) s += row[i] * endnachfrage(z, t, i); return s / X0[j] }),
  V(NB, 'eB', 'Beschäftigte je Branche', 'Branchen', 'prozent', 'Beschäftigung folgt der Produktion der Branche, auf die Gesamtbeschäftigung abgeglichen', 'Verteilt die gesamtwirtschaftliche Beschäftigung auf die Branchen.', ['xB', 'e'], ['koepfe', 'tempoArbeit'],
    ({ vek, p }, t, j) => vek.eB[j][t - 1] + p.tempoArbeit * (p.koepfe * vek.xB[j][t] - vek.eB[j][t - 1])),
]

/** Setzt landesübliche Wörter ein, etwa Pension statt Rente. */
const wort = (s: string) => TEXTE.woerter.reduce((a, [von, nach]) => a.replaceAll(von, nach), s)
/** Räder, die es im Land gibt, mit dessen Texten. */
export const GLEICHUNGEN = ALLE.filter((g) => g.id !== 'lohnabgabe' || F.lohnabgaben > 0).map((g) => ({ ...g, name: wort(g.name), formel: wort(g.formel), erklaerung: wort(g.erklaerung), ...GLEICHUNGSTEXTE[g.id] }))
if (F.lohnabgaben > 0) for (const id of ['w', 'lohnkosten', 'pB']) GLEICHUNGEN.find((g) => g.id === id)!.von.push('lohnabgabe')

// ================================================================ Hilfsrechnungen
function nachfragepreis(z: Lauf, t: number, k: keyof typeof anteile): number {
  const a = anteile[k]; let s = a.imp * z.v.pM[t]
  for (let i = 0; i < NB; i++) if (a.dom[i]) s += a.dom[i] * z.vek.pB[i][t]
  return s
}
/** Steueranteil am Preis eines Konsumzwecks: Änderung durch Mehrwert- und Verbrauchsteuern. */
function steuerZweck(z: Lauf, t: number, k: number): number {
  const c = kal.zwecke[k]
  const breit = z.s.indirekt && t >= VOR ? ((z.s.indirekt / 100) * Y0) / A.C : 0
  let s = 0
  F.mwst.forEach((m, i) => { s += (c[m.feld] * (h(z, m.hebel, t) / 100 + (i ? 0 : z.v.mwstZusatz[t]))) / (1 + m.satz) })
  return s + (c.verbrauchsteuer * h(z, 'energiesteuer', t)) / 100 + breit
}
function endnachfrage(z: Lauf, t: number, i: number): number {
  const { v, vek } = z; let s = 0
  for (let k = 0; k < NZ; k++) s += skalaC * konsumDom[k][i] * vek.cZ[k][t]
  return s + nachfrage.G.dom[i] * v.g[t] + nachfrage.IU.dom[i] * v.iu[t] + nachfrage.IW.dom[i] * v.iw[t] + nachfrage.IG.dom[i] * v.ig[t] + nachfrage.X.dom[i] * v.x[t]
}
/** Lohnsumme einer Gruppe im Verhältnis zum Basispfad: Lohnfaktor mal Beschäftigung ihrer Qualifikationen. */
function beschaeftigung(z: Lauf, t: number, g: number): number {
  let s = z.v.mlStellen[t] * GRUPPENGEWICHT[g] * 6
  for (let q = 0; q < 3; q++) s += QUALI[g][q] * z.vek.l[q][t]
  return s
}
interface Haushaltsposten { lohn: number; selbst: number; rente: number; kapital: number; miete: number; zinsen: number; hilfe: number; kindergeld: number; alg: number; steuer: number; beitragAN: number; beitragAG: number }
const ZINS = F.zinsen // Durchschnittszinsen der Bestände
const einlagenzins = (z: Lauf, t: number) => 0.65 * z.v.zTag[t] + 0.35 * z.v.zTermin[t]
/** Nettozinsen des Haushaltssektors, Abweichung in Mrd. Euro je Jahr. */
function zinsenHH(z: Lauf, t: number) {
  const { v } = z
  return {
    einlagen: B.einlagenHH * einlagenzins(z, t) + (z.v.einlagenHH[t - 1]) * (ZINS.einlagen + einlagenzins(z, t)),
    wohn: B.wohnkredite * ((1 + v.kreditWohn[t - 1]) * (ZINS.wohn + v.bWohn[t]) - ZINS.wohn),
    konsum: B.konsumkredite * ((1 + v.kreditKonsum[t - 1]) * (ZINS.konsum + 0.5 * v.zKonsum[t]) - ZINS.konsum),
  }
}
const einkommenRest = E0.map((e) => e.netto / D.verfuegbar)
/** Alle Einkommensposten einer Gruppe, Niveau in Mrd. Euro je Jahr. */
function posten(z: Lauf, t: number, g: number): Haushaltsposten {
  const { v } = z, e = E0[g], w = lohnfaktor(z, t, g), b = beschaeftigung(z, t, g)
  const T = t >= VOR ? z.T.gruppe : T0.gruppe
  const nominal = (1 + v.y[t]) * (1 + v.pY[t])
  const kap = e.kapital * (1 + v.dividende[t])
  const zi = zinsenHH(z, t)
  const zinsen = vermoegenAnteil[g] * 0.6 * zi.einlagen + einkommenRest[g] * (0.4 * zi.einlagen - zi.konsum) - (0.5 * vermoegenAnteil[g] + 0.5 * einkommenRest[g]) * zi.wohn
  const rente = T.rente[g] * (1 + v.rentenanpassung[t])
  const steuerLohn = SKALA.steuer * tarifZeile(z, t, 'steuer', g, w)
  const steuer = steuerLohn + e.steuer * 0.9 * Math.min(1, e.lohn / Math.max(1, e.lohn + e.selbst + e.rente + e.kapital)) * b + F.grenz.kapital * (kap - e.kapital + 0.5 * zinsen) + F.grenz.selbst * e.selbst * (nominal - 1) + F.grenz.rente * (rente - T.rente[g]) + (v.estZusatz[t] * e.steuer) / D.est
  const beitragAN = SKALA.beitragAN * tarifZeile(z, t, 'beitragAN', g, w) + e.beitragAN * 0.85 * b + F.grenz.renteBeitrag * (rente - T.rente[g]) + (0.5 * v.svZusatz[t] * e.beitragAN) / AN0
  const beitragAG = SKALA.beitragAG * tarifZeile(z, t, 'beitragAG', g, w) + e.beitragAG * b + (0.5 * v.svZusatz[t] * e.beitragAG) / AG0
  const hilfe = SKALA.grundsicherung * tarifZeile(z, t, 'grundsicherung', g, w) + e.grundsicherung * 0.5 * v.pC[t - 3]
  return {
    lohn: e.lohn * w * (1 + b), selbst: e.selbst * nominal, rente, kapital: kap, miete: e.miete * (1 + v.pY[t]), zinsen,
    hilfe, kindergeld: T.kindergeld[g][EINS], alg: -0.35 * e.lohn * b * (0.5 + 0.5 * (g < 10 ? 1 : 0)), steuer, beitragAN, beitragAG,
  }
}
function einkommen(z: Lauf, t: number, g: number): number {
  const p = posten(z, t, g)
  return p.lohn + p.selbst + p.rente + p.kapital + p.miete + p.zinsen + p.hilfe + p.kindergeld + p.alg - p.steuer - p.beitragAN
}
function haushaltssumme(z: Lauf, t: number): Haushaltsposten {
  const s: Haushaltsposten = { lohn: 0, selbst: 0, rente: 0, kapital: 0, miete: 0, zinsen: 0, hilfe: 0, kindergeld: 0, alg: 0, steuer: 0, beitragAN: 0, beitragAG: 0 }
  for (let g = 0; g < NG; g++) { const p = posten(z, t, g); for (const k in s) s[k as keyof Haushaltsposten] += p[k as keyof Haushaltsposten] }
  return s
}
const HH0: Haushaltsposten = (() => { const s = { lohn: LOHN0, selbst: 0, rente: 0, kapital: DIV0, miete: 0, zinsen: 0, hilfe: GRUNDSICHERUNG0, kindergeld: 0, alg: 0, steuer: D.est, beitragAN: AN0, beitragAG: AG0 }; for (const e of E0) { s.selbst += e.selbst; s.rente += e.rente; s.miete += e.miete; s.kindergeld += e.kindergeld } return s })()

const MWST_HH = F.mwstHaushalte * D.mwst // Rest: Staat, Wohnungsbau und nicht abzugsfähige Käufe
const VERBRAUCH0 = F.verbrauchsteuern
const SONSTIGE0 = kal.bip.guetersteuern - D.mwst - VERBRAUCH0
export type Steuern = Record<SteuerArt, number>
/** Einnahmen je Steuerart, Abweichung in Mrd. Euro je Jahr. */
function steuern(z: Lauf, t: number): Steuern {
  const { v, vek } = z, s = haushaltssumme(z, t)
  let mw = 0, vb = 0
  for (let k = 0; k < NZ; k++) {
    const c = kal.zwecke[k], wert = c.ausgaben * (1 + vek.cZ[k][t]) * (1 + vek.pZ[k][t])
    const breit = z.s.indirekt && t >= VOR ? ((z.s.indirekt / 100) * Y0) / A.C : 0
    let satz = 0, satz0 = 0
    F.mwst.forEach((m, i) => { satz += (c[m.feld] * (m.satz + h(z, m.hebel, t) / 100 + (i ? 0 : v.mwstZusatz[t]))) / (1 + m.satz); satz0 += (c[m.feld] * m.satz) / (1 + m.satz) })
    mw += wert * (satz + breit) - c.ausgaben * satz0
    vb += c.verbrauchsteuer * c.ausgaben * ((1 + vek.cZ[k][t]) * (1 + h(z, 'energiesteuer', t) / 100) - 1)
  }
  const rest = (D.mwst - MWST_HH) * ((0.5 * (v.iw[t] + v.pBau[t]) + 0.5 * (v.g[t] + v.pG_[t])) + (h(z, 'mwst', t) / 100 + v.mwstZusatz[t]) / F.mwst[0].satz)
  const gewinnVorSteuer = flussGewinnVorSteuer(z, t) / GEWINN0V
  const un0 = D.unternehmensteuer.UN + D.unternehmensteuer.FI
  return {
    est: s.steuer - HH0.steuer, unternehmen: un0 * ((1 + gewinnVorSteuer) * (1 + v.steuerUN[t] / F.gewinnsteuerSatz) - 1),
    mwst: mw * F.mwstEffizienz + rest, verbrauch: vb, sonstige: SONSTIGE0 * (0.5 * v.y[t] + 0.5 * (v.iw[t] + v.hauspreis[t])),
    beitraege: s.beitragAN - HH0.beitragAN + s.beitragAG - HH0.beitragAG, lohnabgaben: abgabenPrivat(z, t, s) + abgabenStaat(z, t),
  }
}
/** Lohnkosten der Volkswirtschaft, Niveau in Mrd. Euro je Jahr. */
const lohnkostenSumme = (z: Lauf, t: number, s: Haushaltsposten) => D.lohnsumme + s.lohn - LOHN0 + s.beitragAG - AG0
const LOHN_PRIVAT = D.lohnZahlt.UN + D.lohnZahlt.FI
/** Löhne des Staates: folgen dem Lohnsatz, den Arbeitgeberbeiträgen und dem Staatskonsum. */
const lohnStaat = (z: Lauf, t: number) => (1 + z.v.w[t]) * (1 + z.v.agKosten[t]) * (1 + z.v.g[t]) - 1
const LOHN_STAAT = D.lohnZahlt.GK + D.lohnZahlt.SV
/** Lohnabgaben der Betriebe (in Österreich FLAF-Beitrag und Kommunalsteuer), Abweichung. Der Staat zahlt seinen Teil an sich selbst. */
const abgabenJe = (z: Lauf, t: number) => 1 + (h(z, 'flaf', t) + h(z, 'kommunal', t)) / F.lohnabgabenSatz
const ABG_STAAT = (F.lohnabgaben * LOHN_STAAT) / D.lohnsumme, ABG_PRIVAT = F.lohnabgaben - ABG_STAAT
const abgabenStaat = (z: Lauf, t: number) => ABG_STAAT * ((1 + lohnStaat(z, t)) * abgabenJe(z, t) - 1)
const abgabenPrivat = (z: Lauf, t: number, s: Haushaltsposten) => ABG_PRIVAT * ((lohnPrivat(z, t, s) / LOHN_PRIVAT) * abgabenJe(z, t) - 1)
const GEWINN0V = D.bws.UN + D.bws.FI - LOHN_PRIVAT - ABG_PRIVAT
const GEWINN0 = GEWINN0V - D.unternehmensteuer.UN - D.unternehmensteuer.FI - B.unternehmenskredite * ZINS.un
const lohnPrivat = (z: Lauf, t: number, s: Haushaltsposten) => (LOHN_PRIVAT / (LOHN_PRIVAT + D.lohnZahlt.HH)) * (lohnkostenSumme(z, t, s) - D.lohnsumme - LOHN_STAAT * lohnStaat(z, t)) + LOHN_PRIVAT
/** Wertschöpfung zu Herstellungspreisen: nominales BIP ohne Gütersteuern. */
function wertschoepfung(z: Lauf, t: number, gueter: number): number {
  const v = z.v
  const nominal = A.C * (1 + v.c[t]) * (1 + v.pC[t]) + A.G * (1 + v.g[t]) * (1 + v.pG_[t]) + (A.IU * (1 + v.iu[t]) + A.IW * (1 + v.iw[t]) + A.IG * (1 + v.ig[t])) * (1 + v.pI[t]) +
    A.X * (1 + v.x[t]) * (1 + v.pX[t]) - A.M * (1 + v.m[t]) * (1 + 0.93 * v.pM[t] + 0.07 * v.pEnergie[t])
  return nominal - (A.C + A.G + A.IU + A.IW + A.IG + A.X - A.M) + Y0 - kal.bip.guetersteuern - gueter
}
function flussGewinnVorSteuer(z: Lauf, t: number): number { return z.v.t_gewinn[t] }
function flussGewinn(z: Lauf, t: number): number {
  const s = haushaltssumme(z, t), v = z.v
  const st = v.t_gueter[t]
  const staat = LOHN_STAAT * lohnStaat(z, t) + abgabenStaat(z, t)
  const bws = wertschoepfung(z, t, st) - kal.bip.bws
  const privat = (D.bws.UN + D.bws.FI) / (kal.bip.bws - D.bws.GK - D.bws.SV)
  const lohn = lohnPrivat(z, t, s) - LOHN_PRIVAT
  const vorSteuer = privat * (bws - staat) - lohn - abgabenPrivat(z, t, s)
  v.t_gewinn[t] = vorSteuer
  const un0 = D.unternehmensteuer.UN + D.unternehmensteuer.FI
  const steuer = un0 * ((1 + vorSteuer / GEWINN0V) * (1 + v.steuerUN[t] / F.gewinnsteuerSatz) - 1)
  const zins = B.unternehmenskredite * ((1 + v.kreditUN[t - 1]) * (ZINS.un + v.bUN[t]) - ZINS.un)
  return vorSteuer - steuer - zins
}
const SACH_SV = F.sachleistungenSV
function sozialsaldo(z: Lauf, t: number): number {
  const s = haushaltssumme(z, t), v = z.v
  return s.beitragAN - AN0 + s.beitragAG - AG0 - (s.rente - HH0.rente) - s.alg - SACH_SV * ((1 + v.pG_[t]) - 1)
}
function staatssaldo(z: Lauf, t: number): number {
  const s = haushaltssumme(z, t), v = z.v, st = steuern(z, t)
  v.t_gueter[t] = st.mwst + st.verbrauch + st.sonstige
  const zins = B.staatsschuld * v.bStaat[t] + v.schulden[t - 1] * (ZINS.staat + v.bStaat[t])
  const ausgaben = A.G * ((1 + v.g[t]) * (1 + v.pG_[t]) - 1) + A.IG * ((1 + v.ig[t]) * (1 + v.pI[t]) - 1) +
    s.rente - HH0.rente + s.hilfe - HH0.hilfe + s.kindergeld - HH0.kindergeld + s.alg + zins
  return st.est + st.unternehmen + st.mwst + st.verbrauch + st.sonstige + st.beitraege + st.lohnabgaben - ausgaben
}

// ================================================================ Lösung
const skalar = GLEICHUNGEN.filter((g) => !('n' in g)) as Gleichung[]
const vektoren = GLEICHUNGEN.filter((g) => 'n' in g) as Vektorgleichung[]
export const ANZAHL_GLEICHUNGEN = skalar.length + vektoren.reduce((s, g) => s + g.n, 0)
export const HILFSREIHEN = ['t_gueter', 't_gewinn', 'einlagenHH', ...(F.lohnabgaben > 0 ? [] : ['lohnabgabe'])]
/** Reine Ausgabegrößen, von denen nichts zurückwirkt; sie werden nach der Iteration einmal gerechnet. */
const NACHLAUF = new Set(['xB', 'eB'])

export interface Ergebnis extends Lauf { konvergiert: boolean; runden: number }

export function rechne(szenario: Partial<Szenario> = {}, parameter?: Partial<Werte>, optionen: { ohneBranchen?: boolean; eingefroren?: string[]; genauigkeit?: number } = {}): Ergebnis {
  const s: Szenario = { ...LEER, ...szenario }
  const p: Werte = { ...zentralwerte(), ...parameter }
  const reform = RECHTSHEBEL.some((n) => s.hebel[n] !== undefined && abweichung(s, n, 0) !== 0)
  const T = reform ? tabellieren(rechtNach(s.hebel), (s.hebel.rentenniveau ?? 100) / 100) : T0
  const ml = abweichung(s, 'mindestlohn', 0) !== 0 ? mindestlohnwirkung(F.mindestlohn.jeStunde(s.hebel.mindestlohn!), p.mlAusstrahlung) : null
  const v: Record<string, Reihe> = {}, vek: Record<string, Reihe[]> = {}
  for (const g of skalar) v[g.id] = new Float64Array(L)
  for (const n of HILFSREIHEN) v[n] = new Float64Array(L)
  for (const g of vektoren) vek[g.id] = Array.from({ length: g.n }, () => new Float64Array(L))
  const z: Ergebnis = { s, p, T, ml, v, vek, konvergiert: true, runden: 0 }
  const kern = GLEICHUNGEN.filter((g) => !NACHLAUF.has(g.id) && !optionen.eingefroren?.includes(g.id))
  for (let t = VOR; t < L; t++) {
    // Startwert: Vorquartal
    for (const g of skalar) v[g.id][t] = v[g.id][t - 1]
    for (const g of vektoren) for (const r of vek[g.id]) r[t] = r[t - 1]
    v.t_gueter[t] = v.t_gueter[t - 1]; v.t_gewinn[t] = v.t_gewinn[t - 1]
    let fertig = false
    for (let runde = 0; runde < 80 && !fertig; runde++) {
      let groesste = 0
      for (const g of kern) {
        const skala = g.einheit === 'mrd' ? 1000 : 1
        if ('n' in g) {
          const r = vek[g.id]
          for (let i = 0; i < g.n; i++) { const neu = g.rechne(z, t, i); const d = Math.abs(neu - r[i][t]) / skala; if (d > groesste) groesste = d; r[i][t] = neu }
        } else { const neu = g.rechne(z, t); const d = Math.abs(neu - v[g.id][t]) / skala; if (d > groesste) groesste = d; v[g.id][t] = neu }
      }
      z.runden++
      if (!Number.isFinite(groesste) || groesste > 1e3) { z.konvergiert = false; return z }
      fertig = groesste < (optionen.genauigkeit ?? 1e-9)
    }
    if (!fertig) z.konvergiert = false
    v.einlagenHH[t] = einlagenBestand(z, t)
    if (!optionen.ohneBranchen) nachlauf(z, t)
  }
  return z
}
/** Aufteilung zusätzlicher Ersparnis der Haushalte (Annahme, nach der Struktur der Geldvermögensbildung). */
export const ANLAGE = { einlagen: 0.45, versicherung: 0.25, aktien: 0.25, anleihen: 0.05 }
/** Einlagen sind der Puffer der Haushalte: Finanzierungssaldo plus neue Kredite minus Käufe von Aktien, Anleihen, Versicherungen. */
function einlagenBestand(z: Lauf, t: number): number {
  const { v } = z, spar = buchung(z, t).saldo.HH - D.b9.HH
  const kredit = B.wohnkredite * (v.kreditWohn[t] - v.kreditWohn[t - 1] / (1 + WACHSTUM)) + B.konsumkredite * (v.kreditKonsum[t] - v.kreditKonsum[t - 1] / (1 + WACHSTUM))
  return v.einlagenHH[t - 1] / (1 + WACHSTUM) + (ANLAGE.einlagen * spar) / 4 + kredit
}
function nachlauf(z: Lauf, t: number) {
  const x = vektoren.find((g) => g.id === 'xB')!, e = vektoren.find((g) => g.id === 'eB')!
  let s = 0
  for (let j = 0; j < NB; j++) { z.vek.xB[j][t] = x.rechne(z, t, j); s += (BWS[j] / BWS0) * z.vek.xB[j][t] }
  const korr = z.v.y[t] - s // Abgleich auf das BIP des Kerns
  for (let j = 0; j < NB; j++) z.vek.xB[j][t] += korr
  let b = 0
  for (let j = 0; j < NB; j++) { z.vek.eB[j][t] = e.rechne(z, t, j); b += (KOEPFE[j] / KOEPFE0) * z.vek.eB[j][t] }
  for (let j = 0; j < NB; j++) z.vek.eB[j][t] += z.v.e[t] - b
}

// ================================================================ Buchhaltung
export const SEKTOREN = ['HH', 'UN', 'FI', 'ZB', 'GK', 'SV', 'AU'] as const
export type Sektor = (typeof SEKTOREN)[number]
export const SEKTORNAMEN: Record<Sektor, string> = { HH: 'Haushalte', UN: 'Unternehmen', FI: 'Banken und Versicherungen', ZB: 'Zentralbank', GK: 'Bund, Länder, Gemeinden', SV: 'Sozialversicherung', AU: 'Ausland' }
export interface Buchung { zeilen: { name: string; werte: Record<Sektor, number> }[]; saldo: Record<Sektor, number> }
const nullen = (): Record<Sektor, number> => ({ HH: 0, UN: 0, FI: 0, ZB: 0, GK: 0, SV: 0, AU: 0 })

/** Übrige Übertragungen des Basisjahrs: schließen jede Spalte auf den amtlichen Finanzierungssaldo. */
let UEBRIGE: Record<Sektor, number> | null = null
const ZUSCHUSS0 = F.zuschussSV

/** Transaktionsmatrix eines Quartals, in Mrd. Euro auf das Jahr gerechnet. Zahler negativ, Empfänger positiv. */
export function buchung(z: Lauf, t: number): Buchung {
  const { v } = z, s = haushaltssumme(z, t), st = steuern(z, t)
  const zeilen: Buchung['zeilen'] = []
  const zeile = (name: string, posten: Partial<Record<Sektor, number>>) => { zeilen.push({ name: wort(name), werte: { ...nullen(), ...posten } }) }
  // Güterkäufe und Wertschöpfung: Summe der Käufe gleich Summe der Wertschöpfung plus Gütersteuern
  const kC = A.C * (1 + v.c[t]) * (1 + v.pC[t]), kG = A.G * (1 + v.g[t]) * (1 + v.pG_[t])
  const kW = A.IW * (1 + v.iw[t]) * (1 + v.pI[t]), kU = A.IU * (1 + v.iu[t]) * (1 + v.pI[t]), kI = A.IG * (1 + v.ig[t]) * (1 + v.pI[t])
  const kX = A.X * (1 + v.x[t]) * (1 + v.pX[t]) - A.M * (1 + v.m[t]) * (1 + 0.93 * v.pM[t] + 0.07 * v.pEnergie[t])
  const gueter = st.mwst + st.verbrauch + st.sonstige + kal.bip.guetersteuern
  const bws = kC + kG + kW + kU + kI + kX - gueter
  const staatslohn = lohnStaat(z, t), gk = D.bws.GK + D.lohnZahlt.GK * staatslohn + abgabenStaat(z, t), sv = D.bws.SV + D.lohnZahlt.SV * staatslohn
  const privat = bws - gk - sv, basis = D.bws.HH + D.bws.UN + D.bws.FI
  const svSach = SACH_SV * (1 + v.pG_[t])
  const kaeufe = { HH: -kC - kW, UN: -kU, GK: -(kG - svSach) - kI, SV: -svSach, AU: -kX }
  const wert = { HH: (privat * D.bws.HH) / basis, UN: (privat * D.bws.UN) / basis, FI: (privat * D.bws.FI) / basis, GK: gk + gueter, SV: sv }
  zeile('Käufe und Wertschöpfung', { HH: kaeufe.HH + wert.HH, UN: kaeufe.UN + wert.UN, FI: wert.FI, GK: kaeufe.GK + wert.GK, SV: kaeufe.SV + wert.SV, AU: kaeufe.AU })
  const paar = (name: string, von: Sektor, an: Sektor, betrag: number) => zeile(name, { [von]: -betrag, [an]: betrag })
  // Löhne einschließlich Arbeitgeberbeiträge
  const plus = lohnkostenSumme(z, t, s) - D.lohnsumme - LOHN_STAAT * staatslohn, q = (x: number) => x + (plus * x) / (LOHN_PRIVAT + D.lohnZahlt.HH)
  const lohn = { HH: -q(D.lohnZahlt.HH), UN: -q(D.lohnZahlt.UN), FI: -q(D.lohnZahlt.FI), GK: -D.lohnZahlt.GK * (1 + staatslohn), SV: -D.lohnZahlt.SV * (1 + staatslohn), AU: -D.lohnZahlt.AU + D.lohnErhaelt.AU }
  zeile('Löhne', { ...lohn, HH: lohn.HH - (lohn.HH + lohn.UN + lohn.FI + lohn.GK + lohn.SV + lohn.AU) })
  paar('Sozialbeiträge', 'HH', 'SV', s.beitragAN + s.beitragAG)
  paar('Einkommensteuer', 'HH', 'GK', s.steuer)
  const un = D.unternehmensteuer.UN + D.unternehmensteuer.FI + st.unternehmen
  zeile('Unternehmensteuern', { UN: (-un * D.unternehmensteuer.UN) / (D.unternehmensteuer.UN + D.unternehmensteuer.FI), FI: (-un * D.unternehmensteuer.FI) / (D.unternehmensteuer.UN + D.unternehmensteuer.FI), GK: un })
  if (F.lohnabgaben) {
    const ab = ABG_PRIVAT + abgabenPrivat(z, t, s), q0 = D.lohnZahlt.UN / LOHN_PRIVAT
    zeile('Lohnabgaben (FLAF, Kommunalsteuer)', { UN: -ab * q0, FI: -ab * (1 - q0), GK: ab })
  }
  paar('Renten und Arbeitslosengeld', 'SV', 'HH', D.geldleistungenSV + s.rente - HH0.rente + s.alg)
  paar('Grundsicherung und Kindergeld', 'GK', 'HH', D.geldleistungenGK + s.hilfe - HH0.hilfe + s.kindergeld - HH0.kindergeld)
  paar('Ausschüttungen', 'UN', 'HH', s.kapital)
  // Zinsen
  const zi = zinsenHH(z, t)
  paar('Zinsen auf Einlagen', 'FI', 'HH', B.einlagenHH * ZINS.einlagen + zi.einlagen)
  paar('Zinsen auf Haushaltskredite', 'HH', 'FI', B.wohnkredite * ZINS.wohn + B.konsumkredite * ZINS.konsum + zi.wohn + zi.konsum)
  paar('Zinsen auf Unternehmenskredite', 'UN', 'FI', B.unternehmenskredite * (1 + v.kreditUN[t - 1]) * (ZINS.un + v.bUN[t]))
  const zs = (B.staatsschuld + v.schulden[t - 1]) * ZINS.staat + (B.staatsschuld + v.schulden[t - 1]) * v.bStaat[t]
  zeile('Zinsen auf Staatsschulden', { GK: -zs, FI: F.schuldInland * zs, AU: (1 - F.schuldInland) * zs })
  // Ausgleich der Sozialversicherung über den Bundeszuschuss; bei Ausgleich über Beiträge bleibt er fest
  const luecke = z.s.sozialversicherung === 'zuschuss' ? -(v.svSaldo[t]) : 0
  paar('Bundeszuschuss', 'GK', 'SV', ZUSCHUSS0 + luecke)
  const vor = nullen(); for (const x of zeilen) for (const k of SEKTOREN) vor[k] += x.werte[k]
  if (!UEBRIGE) { const u = nullen(); for (const k of SEKTOREN) u[k] = (k === 'ZB' ? 0 : D.b9[k as Exclude<Sektor, 'ZB'>]) - vor[k]; UEBRIGE = u }
  zeile('Übrige Übertragungen', UEBRIGE)
  const saldo = nullen(); for (const k of SEKTOREN) saldo[k] = vor[k] + UEBRIGE[k]
  return { zeilen, saldo }
}
{ // Übrige Übertragungen auf dem Basispfad festlegen
  const leerV: Record<string, Reihe> = {}, leerK: Record<string, Reihe[]> = {}
  for (const g of skalar) leerV[g.id] = new Float64Array(L)
  for (const n of HILFSREIHEN) leerV[n] = new Float64Array(L)
  for (const g of vektoren) leerK[g.id] = Array.from({ length: g.n }, () => new Float64Array(L))
  buchung({ s: LEER, p: zentralwerte(), T: T0, ml: null, v: leerV, vek: leerK }, VOR)
}

/**
 * Bilanzmatrix: Bestände als Abweichung vom Basispfad in Mrd. Euro, Forderungen positiv, Schulden negativ.
 * Jede Zeile summiert sich zu null. Die Zentralbank wird nicht eigens gerechnet: Ihre beiden Posten,
 * Bankenkredit und Auslandssaldo, müssen sich von selbst ausgleichen. Das ist die Gegenprobe der Buchhaltung.
 */
export function bilanz(z: Lauf): { zeilen: { name: string; werte: Record<Sektor, number> }[]; probe: number }[] {
  const aus: ReturnType<typeof bilanz> = []
  const st = { versicherung: 0, aktien: 0, anleihen: 0, einlagenUN: 0, einlagenSV: 0, zbFI: 0, zbAU: 0, einlagenHH: 0, schuldenGK: 0 }
  const { v } = z, w = 1 + WACHSTUM
  const strom = (r: Reihe, basis: number, t: number) => basis * (r[t] - r[t - 1] / w)
  for (let t = VOR; t < L; t++) {
    const s = buchung(z, t).saldo, d = (k: Exclude<Sektor, 'ZB'>) => (s[k] - D.b9[k]) / 4
    const kUN = strom(v.kreditUN, B.unternehmenskredite, t), kW = strom(v.kreditWohn, B.wohnkredite, t), kK = strom(v.kreditKonsum, B.konsumkredite, t)
    const f = { vers: ANLAGE.versicherung * d('HH'), akt: ANLAGE.aktien * d('HH'), anl: ANLAGE.anleihen * d('HH') }
    const eHH = d('HH') - f.vers - f.akt - f.anl + kW + kK
    const eUN = d('UN') + kUN + f.akt, eSV = d('SV'), neu = -d('GK')
    const anlFI = F.schuldInland * (neu - f.anl), anlAU = (1 - F.schuldInland) * (neu - f.anl)
    const zbFI = -(d('FI') - (kUN + kW + kK) - anlFI + eHH + eUN + eSV + f.vers) // Kredit der Zentralbank an Banken, Rest der Bankbilanz
    const zbAU = d('AU') - anlAU // Forderung des Auslands an die Zentralbank (TARGET)
    const fort = (k: keyof typeof st, x: number) => { st[k] = st[k] / w + x }
    fort('einlagenHH', eHH); fort('versicherung', f.vers); fort('aktien', f.akt); fort('anleihen', f.anl); fort('einlagenUN', eUN); fort('einlagenSV', eSV); fort('schuldenGK', neu); fort('zbFI', zbFI); fort('zbAU', zbAU)
    const zl = (name: string, x: Partial<Record<Sektor, number>>) => ({ name, werte: { ...nullen(), ...x } })
    const kr = B.unternehmenskredite * v.kreditUN[t], hk = B.wohnkredite * v.kreditWohn[t] + B.konsumkredite * v.kreditKonsum[t]
    aus.push({ probe: st.zbFI - st.zbAU, zeilen: [
      zl('Einlagen', { HH: st.einlagenHH, UN: st.einlagenUN, SV: st.einlagenSV, FI: -(st.einlagenHH + st.einlagenUN + st.einlagenSV) }),
      zl('Unternehmenskredite', { UN: -kr, FI: kr }), zl('Bau- und Konsumkredite', { HH: -hk, FI: hk }),
      zl('Staatsanleihen', { GK: -st.schuldenGK, HH: st.anleihen, FI: F.schuldInland * (st.schuldenGK - st.anleihen), AU: (1 - F.schuldInland) * (st.schuldenGK - st.anleihen) }),
      zl('Aktien (Käufe)', { HH: st.aktien, UN: -st.aktien }), zl('Versicherungen', { HH: st.versicherung, FI: -st.versicherung }),
      zl('Zentralbankkredit und TARGET', { FI: -st.zbFI, ZB: st.zbFI - st.zbAU, AU: st.zbAU }),
    ] })
  }
  return aus
}

export { steuern, posten, haushaltssumme, HH0, A as VERWENDUNG0, Y0, C0 as KONSUM0, KOEPFE, BWS, B as BESTAENDE0, D as KONTEN0, LOHN0, MASSE, NB, NZ, NG, NT, T0, tarifZeile }
