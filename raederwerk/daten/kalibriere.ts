/**
 * Macht aus den Rohdaten die Kalibrierungsdatei src/land/<land>/kalibrierung.json.
 * Aufruf: node daten/kalibriere.ts [de|at]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import type { Haushalt } from '../src/land/typen.ts'
import { LANDDATEN } from './land.ts'

const land = process.argv[2] === 'at' ? 'at' : 'de', LD = LANDDATEN[land]
const abrechnen = LD.abrechnen
const roh = (n: string) => JSON.parse(readFileSync(new URL(`roh/${land}/${n}.json`, import.meta.url), 'utf8'))
const w = (n: string) => roh(n).werte as Record<string, number>
const summe = (a: number[]) => a.reduce((x, y) => x + y, 0)
const rund = (x: number, n = 6) => (Number.isFinite(x) ? +x.toPrecision(n) : 0)

/** Biproportionale Anpassung (RAS) einer Matrix an Zeilen- und Spaltensummen. */
function ras(m: number[][], zeilen: number[], spalten: number[], runden = 400): number[][] {
  const a = m.map((z) => [...z])
  for (let k = 0; k < runden; k++) {
    a.forEach((z, i) => { const s = summe(z); if (s > 0) z.forEach((_, j) => (z[j] *= zeilen[i] / s)) })
    spalten.forEach((ziel, j) => { const s = summe(a.map((z) => z[j])); if (s > 0) a.forEach((z) => (z[j] *= ziel / s)) })
  }
  return a
}

// ---------------------------------------------------------------- Branchen
const BRANCHEN: [string, string, string[], string[]][] = [
  // Schlüssel, Name, Gütergruppen der Input-Output-Tabelle, Abschnitte der Erwerbstätigenrechnung
  ['agrar', 'Landwirtschaft und Lebensmittel', ['A01', 'A02', 'A03', 'C10-12'], ['A', 'C10-C12']],
  ['oel', 'Öl, Gas, Bergbau, Raffinerien', ['B', 'C19'], ['B', 'C19']],
  ['konsum', 'Textil, Holz, Papier, Möbel', ['C13-15', 'C16', 'C17', 'C18', 'C31_32'], ['C13-C15', 'C16', 'C17', 'C18', 'C31_C32']],
  ['chemie', 'Chemie, Pharma, Kunststoff', ['C20', 'C21', 'C22'], ['C20', 'C21', 'C22']],
  ['metall', 'Metall, Glas, Baustoffe', ['C23', 'C24', 'C25'], ['C23', 'C24', 'C25']],
  ['maschinen', 'Maschinen und Elektro', ['C26', 'C27', 'C28', 'C33'], ['C26', 'C27', 'C28', 'C33']],
  ['fahrzeuge', 'Fahrzeugbau', ['C29', 'C30'], ['C29', 'C30']],
  ['energie', 'Strom, Gas, Wasser, Entsorgung', ['D', 'E36', 'E37-39'], ['D35', 'E36', 'E37-E39']],
  ['bau', 'Bau', ['F'], ['F']],
  ['grosshandel', 'Großhandel und Kfz-Handel', ['G45', 'G46'], ['G45', 'G46']],
  ['einzelhandel', 'Einzelhandel', ['G47'], ['G47']],
  ['verkehr', 'Verkehr, Logistik, Post', ['H49', 'H50', 'H51', 'H52', 'H53'], ['H']],
  ['gast', 'Gastgewerbe', ['I'], ['I']],
  ['ikt', 'IT, Telekom, Medien', ['J58', 'J59_60', 'J61', 'J62_63'], ['J']],
  ['finanz', 'Banken und Versicherungen', ['K64', 'K65', 'K66'], ['K']],
  ['wohnen', 'Immobilien und Vermietung', ['L68A', 'L68B'], ['L']],
  ['dienste', 'Unternehmensdienste, Zeitarbeit', ['M69_70', 'M71', 'M72', 'M73', 'M74_75', 'N77', 'N78', 'N79', 'N80-82'], ['M', 'N']],
  ['staat', 'Verwaltung und Bildung', ['O', 'P'], ['O', 'P']],
  ['gesundheit', 'Gesundheit und Pflege', ['Q86', 'Q87_88'], ['Q']],
  ['kultur', 'Kultur, Sport, persönliche Dienste', ['R90-92', 'R93', 'S94', 'S95', 'S96', 'T', 'U'], ['R', 'S', 'T']],
]
const NB = BRANCHEN.length
const io = w('io')
const zelle = (f: string, nutz: string, gut: string) => io[`${f}|${nutz}|${gut}`] ?? 0
const zeile = (f: string, nutz: string, b: number) => summe(BRANCHEN[b][2].map((g) => zelle(f, nutz, 'CPA_' + g)))
const block = (f: string, i: number, j: number) => summe(BRANCHEN[j][2].map((g) => zeile(f, 'CPA_' + g, i)))
const wert = (zeileName: string, j: number) => summe(BRANCHEN[j][2].map((g) => zelle('TOTAL', 'CPA_' + g, zeileName)))

const P1 = BRANCHEN.map((_, j) => wert('P1', j))
const aDom = BRANCHEN.map((_, i) => BRANCHEN.map((_, j) => block('DOM', i, j) / P1[j]))
const aImp = BRANCHEN.map((_, i) => BRANCHEN.map((_, j) => block('IMP', i, j) / P1[j]))
const importAnteil = BRANCHEN.map((_, j) => summe(aImp.map((z) => z[j])))
const lohnAnteilRoh = BRANCHEN.map((_, j) => wert('D1', j) / P1[j])
const bws = BRANCHEN.map((_, j) => wert('B1G', j))

const erw = w('erwerbstaetige')
const std = w('stunden')
const erwB = (art: string, j: number) => summe(BRANCHEN[j][3].map((n) => erw[`${n}|${art}`] ?? 0))
const stdB = (art: string, j: number) => summe(BRANCHEN[j][3].map((n) => std[`${n}|${art}`] ?? 0))
const personen = BRANCHEN.map((_, j) => erwB('EMP_DC', j))
const arbeitnehmer = BRANCHEN.map((_, j) => erwB('SAL_DC', j))
// Selbständige erhalten einen kalkulatorischen Lohn (halber Arbeitnehmerverdienst der Branche)
const lohnAnteil = lohnAnteilRoh.map((l, j) => l * (1 + 0.5 * (personen[j] - arbeitnehmer[j]) / Math.max(1, arbeitnehmer[j])))
  .map((l, j) => Math.min(l, 0.95 * bws[j] / P1[j]))

// ---------------------------------------------------------------- Endnachfrage nach Branchen
const T = 1000 // Mio. auf Mrd.
const spalte = (nutz: string, f: string) => BRANCHEN.map((_, i) => zeile(f, nutz, i) / T)
const gfcf = { DOM: spalte('P51G', 'DOM'), IMP: spalte('P51G', 'IMP') }
const iBau = BRANCHEN.findIndex((b) => b[0] === 'bau')
const iDienste = BRANCHEN.findIndex((b) => b[0] === 'dienste')
const inv = summe(gfcf.DOM) + summe(gfcf.IMP)
const sk = w('sektorkonten')
const P5G = (s: string) => sk[`PAID|P5G|${s}`] / T
const antW = P5G('S14_S15') / LD.investitionen
const antG = P5G('S13') / LD.investitionen
const wohnbau = { DOM: BRANCHEN.map((_, i) => inv * antW * (i === iBau ? 0.9 : i === iDienste ? 0.1 : 0)), IMP: BRANCHEN.map(() => 0) }
const restInv = summe(gfcf.DOM) - gfcf.DOM[iBau] + summe(gfcf.IMP)
const staatInv = {
  DOM: BRANCHEN.map((_, i) => inv * antG * (i === iBau ? 0.55 : 0.45 * gfcf.DOM[i] / restInv)),
  IMP: BRANCHEN.map((_, i) => inv * antG * 0.45 * gfcf.IMP[i] / restInv),
}
const untInv = {
  DOM: gfcf.DOM.map((x, i) => Math.max(0, x - wohnbau.DOM[i] - staatInv.DOM[i])),
  IMP: gfcf.IMP.map((x, i) => Math.max(0, x - staatInv.IMP[i])),
}
const plus = (a: number[], b: number[]) => a.map((x, i) => x + b[i])
const konsumSp = { DOM: plus(spalte('P3_S14', 'DOM'), spalte('P3_S15', 'DOM')), IMP: plus(spalte('P3_S14', 'IMP'), spalte('P3_S15', 'IMP')) }
const staatSp = { DOM: spalte('P3_S13', 'DOM'), IMP: spalte('P3_S13', 'IMP') }
const exportSp = { DOM: spalte('P6', 'DOM'), IMP: spalte('P6', 'IMP') }

/** Direkter und indirekter Importgehalt einer Nachfragekomponente. */
function leontief(d: number[]): number[] {
  let x = [...d]
  for (let k = 0; k < 200; k++) x = d.map((v, i) => v + summe(aDom[i].map((a, j) => a * x[j])))
  return x
}
function importgehalt(sp: { DOM: number[]; IMP: number[] }): number {
  const x = leontief(sp.DOM)
  return (summe(x.map((v, j) => v * importAnteil[j])) + summe(sp.IMP)) / (summe(sp.DOM) + summe(sp.IMP))
}

// ---------------------------------------------------------------- Konsumzwecke
const ZWECKE: [string, string, string[]][] = [
  // Schlüssel, Name, COICOP
  ['nahrung', 'Nahrungsmittel', ['CP01']],
  ['genuss', 'Alkohol und Tabak', ['CP02']],
  ['kleidung', 'Kleidung und Schuhe', ['CP03']],
  ['wohnen', 'Miete und Wohnen', ['CP041', 'CP042', 'CP043', 'CP044']],
  ['energie', 'Strom, Gas, Heizung', ['CP045']],
  ['einrichtung', 'Möbel und Haushaltsgeräte', ['CP05']],
  ['gesundheit', 'Gesundheit', ['CP06']],
  ['verkehr', 'Auto, Bus, Bahn', ['CP07']],
  ['kommunikation', 'Telefon und Internet', ['CP08']],
  ['freizeit', 'Freizeit, Kultur, Bildung', ['CP09', 'CP10']],
  ['gast', 'Restaurants und Hotels', ['CP11']],
  ['sonstiges', 'Versicherungen und Sonstiges', ['CP12']],
]
const NZ = ZWECKE.length
const co22 = w('konsum_io')
const co24 = w('konsum')
const zweck22 = ZWECKE.map((z) => summe(z[2].map((c) => co22[c] ?? 0)) / T)
// Klassifikation 2018: Telefone zu CP08, Versicherungen CP12 plus Sonstiges CP13
const zweck24roh = ZWECKE.map((z) => summe(z[2].map((c) => co24[c] ?? 0)) / T)
zweck24roh[11] += co24.CP13 / T
// Mehrwertsteueranteil am Endpreis und spezielle Verbrauchsteuern je Zweck (Mrd. Euro 2022)
const verbrauchst = LD.verbrauchsteuern
const mwst = ZWECKE.map((_, k) => zweck22[k] * summe(LD.mwstAnteile[k].map((a, i) => (a * LD.mwstSaetze[i]) / (1 + LD.mwstSaetze[i]))))
const basisPreis = zweck22.map((x, k) => Math.max(1, x - mwst[k] - verbrauchst[k]))
// Vorwissen: welche Branche welchen Zweck beliefert (Handel als eigene Zeile)
const muster: Record<string, number[]> = {
  agrar: [100, 30, 0, 0, 0, 0, 0, 0, 0, 3, 0, 1], oel: [0, 0, 0, 0, 30, 0, 0, 70, 0, 0, 0, 0],
  konsum: [2, 3, 40, 1, 2, 40, 2, 1, 1, 25, 0, 8], chemie: [1, 0, 1, 2, 0, 12, 60, 6, 0, 5, 0, 20],
  metall: [0, 0, 0, 5, 0, 30, 0, 3, 0, 1, 0, 2], maschinen: [0, 0, 0, 2, 0, 40, 6, 3, 15, 30, 0, 4],
  fahrzeuge: [0, 0, 0, 0, 0, 0, 0, 100, 0, 1, 0, 0], energie: [0, 0, 0, 22, 78, 0, 0, 0, 0, 0, 0, 0],
  bau: [0, 0, 0, 100, 0, 2, 0, 0, 0, 0, 0, 0], grosshandel: [18, 6, 8, 1, 2, 8, 8, 55, 2, 8, 2, 4],
  einzelhandel: [38, 9, 22, 1, 1, 14, 10, 3, 3, 12, 1, 8], verkehr: [0, 0, 0, 0, 0, 0, 0, 92, 4, 3, 0, 0],
  gast: [0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 97, 0], ikt: [0, 0, 0, 0, 0, 0, 0, 0, 65, 35, 0, 0],
  finanz: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100], wohnen: [0, 0, 0, 100, 0, 0, 0, 0, 0, 0, 0, 0],
  dienste: [0, 0, 0, 5, 0, 1, 1, 18, 0, 45, 5, 25], staat: [0, 0, 0, 3, 0, 0, 0, 2, 0, 70, 0, 12],
  gesundheit: [0, 0, 0, 0, 0, 0, 70, 0, 0, 0, 0, 30], kultur: [0, 0, 1, 1, 0, 4, 0, 0, 1, 45, 0, 48],
}
const konsumHH = plus(spalte('P3_S14', 'DOM'), spalte('P3_S14', 'IMP'))
const skalaZ = summe(konsumHH) / summe(basisPreis)
const bruecke = ras(BRANCHEN.map((b) => muster[b[0]].map((x) => x + 0.01)), konsumHH, basisPreis.map((x) => x * skalaZ))
const impAnteilKonsum = BRANCHEN.map((_, i) => zeile('IMP', 'P3_S14', i) / T / konsumHH[i])
// Kostenanteile je Zweck: heimische Branche, Importe, Steuern
const zweckDom = ZWECKE.map((_, k) => BRANCHEN.map((_, i) => bruecke[i][k] * (1 - impAnteilKonsum[i]) / (basisPreis[k] * skalaZ)))
const zweckImp = ZWECKE.map((_, k) => summe(BRANCHEN.map((_, i) => bruecke[i][k] * impAnteilKonsum[i])) / (basisPreis[k] * skalaZ))
const C24 = (sk['PAID|P3|S14_S15'] ?? 0) / T
const zweck24 = zweck24roh.map((x) => (x / summe(zweck24roh)) * C24)

// ---------------------------------------------------------------- Synthetische Haushalte
const GRUPPEN = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10a', '10b', '10c']
const GRENZEN = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.99, 0.999, 1]
const gruppeVon = (rang: number) => GRENZEN.findIndex((g) => rang <= g)

const ez = w('einkommen_zehntel')
const stuetz: [number, number][] = [[0, 3000], ...[1, 2, 3, 4, 5].map((p) => [p / 100, ez[`P${p}|TC|EUR`]] as [number, number]),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => [d / 10, ez[`D${d}|TC|EUR`]] as [number, number]),
  ...[95, 96, 97, 98, 99].map((p) => [p / 100, ez[`P${p}|TC|EUR`]] as [number, number])]
const PARETO = 1.9 // Spitze oberhalb des 99. Perzentils; Umfragen unterschätzen sie, deshalb Pareto
function quantil(u: number): number {
  if (u >= 0.99) return stuetz[stuetz.length - 1][1] * ((1 - 0.99) / (1 - Math.min(u, 0.99995))) ** (1 / PARETO)
  let k = 1
  while (stuetz[k][0] < u) k++
  const [u0, y0] = stuetz[k - 1], [u1, y1] = stuetz[k]
  return Math.exp(Math.log(y0) + ((u - u0) / (u1 - u0)) * Math.log(y1 / y0))
}
const typ = w('einkommen_typ')
const lognormal = (kuerzel: string) => {
  const med = typ[`${kuerzel}|MED_EI`], mw = typ[`${kuerzel}|MEAN_EI`]
  return { med, sigma: Math.sqrt(2 * Math.log(mw / med)) }
}
function normal(u: number): number { // Umkehrfunktion der Normalverteilung (Acklam)
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239]
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572]
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416]
  if (u < 0.02425) { const q = Math.sqrt(-2 * Math.log(u)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) }
  if (u > 1 - 0.02425) return -normal(1 - u)
  const q = u - 0.5, r = q * q
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
}
// Bevölkerung in Mio. Haushalten (Mikrozensus/EU-SILC; Restgruppen mit drei und mehr Erwachsenen den Paaren zugeschlagen)
const ANZAHL = LD.haushalte, GS = LD.hilfsbezieher
interface Roh { typ: number; gewicht: number; ekv: number; bau: (y: number) => Haushalt; skala: number; koepfe: number }
const rohliste: Roh[] = []
const STELLEN = [...Array.from({ length: 22 }, (_, i) => [(i + 0.5) * 0.04, 0.04]), [0.895, 0.03], [0.925, 0.03], [0.955, 0.03], [0.98, 0.02], [0.994, 0.008], [0.9985, 0.0015], [0.9996, 0.0005]] as [number, number][]
const g0 = summe(STELLEN.map((s) => s[1]))
const miete = LD.miete
function dazu(t: number, n: number, kuerzel: string, skala: number, koepfe: number, bau: (y: number, u: number) => Haushalt) {
  const { med, sigma } = lognormal(kuerzel)
  for (const [u, g] of STELLEN) rohliste.push({ typ: t, gewicht: (n * g) / g0, ekv: med * Math.exp(sigma * normal(u)), skala, koepfe, bau: (y) => bau(y, u) })
}
// Kapital- und Selbständigenanteil am Marktgeld steigen mit dem Rang
const kapAnteil = (u: number) => 0.01 + 0.04 * u + 0.34 * Math.max(0, (u - 0.9) / 0.1) ** 2.5
const selbstAnteil = (u: number) => 0.03 + 0.05 * u + 0.3 * Math.max(0, (u - 0.85) / 0.15) ** 1.5
const erwerb = (n: 1 | 2, k: number, zweit: (u: number) => number) => (y: number, u: number): Haushalt => {
  const s = selbstAnteil(u), c = kapAnteil(u), z = n === 2 ? zweit(u) : 0
  return { erwachsene: n, kinder: k, lohn: [y * (1 - s - c) * (1 - z), y * (1 - s - c) * z], selbst: y * s, rente: 0, kapital: y * c, warmmiete_m: miete(n + k) }
}
dazu(0, ANZAHL.single - GS.single, 'A1_LT65' in typ ? 'A1_LT65' : 'A1', 1, 1, erwerb(1, 0, () => 0))
dazu(1, ANZAHL.allein - GS.allein, 'A1_DCH', 1.4, 2.4, erwerb(1, 1, () => 0))
dazu(2, ANZAHL.paar - GS.paar, 'A2_2LT65', 1.5, 2, erwerb(2, 0, (u) => 0.22 + 0.18 * u))
dazu(3, (ANZAHL.familie - GS.familie) * 0.42, 'A2_DCH1', 1.8, 3, erwerb(2, 1, (u) => 0.12 + 0.22 * u))
dazu(3, (ANZAHL.familie - GS.familie) * 0.58, 'A2_DCH2', 2.15, 4.2, erwerb(2, 2, (u) => 0.08 + 0.22 * u))
const rente = (n: 1 | 2) => (y: number, u: number): Haushalt => {
  const c = 0.02 + 0.1 * u + 0.4 * Math.max(0, (u - 0.8) / 0.2) ** 1.5
  return { erwachsene: n, kinder: 0, lohn: [0, 0], selbst: 0, rente: y * (1 - c), kapital: y * c, warmmiete_m: miete(n) }
}
dazu(4, ANZAHL.rentner1 - GS.rentner * 0.75, 'A1', 1, 1, rente(1))
dazu(4, ANZAHL.rentner2 - GS.rentner * 0.25, 'A2_GE1_GE65', 1.5, 2, rente(2))
// Grundsicherung: kein oder kleiner Verdienst
const gs = (t: [1 | 2, number], lohn: number, n: number, skala: number, koepfe: number) => {
  const h: Haushalt = { erwachsene: t[0], kinder: t[1], lohn: [lohn * 12, 0], selbst: 0, rente: 0, kapital: 0, warmmiete_m: miete(t[0] + t[1]) }
  rohliste.push({ typ: 5, gewicht: n, ekv: abrechnen(h).netto / skala, skala, koepfe, bau: () => h })
}
gs([1, 0], 0, GS.single * 0.8, 1, 1); gs([1, 0], 450, GS.single * 0.2, 1, 1)
gs([1, 1], 0, GS.allein * 0.7, 1.4, 2.4); gs([1, 1], 700, GS.allein * 0.3, 1.4, 2.4)
gs([2, 0], 0, GS.paar, 1.5, 2); gs([2, 2], 0, GS.familie * 0.6, 2.15, 4.2); gs([2, 2], 1200, GS.familie * 0.4, 2.15, 4.2)
if (GS.rentner) gs([1, 0], 0, GS.rentner, 1, 1)

// Rang nach Köpfen, dann Zuordnung zur amtlichen Quantilsfunktion: Die Randverteilung stimmt damit exakt.
rohliste.sort((a, b) => a.ekv - b.ekv)
const koepfeGesamt = summe(rohliste.map((h) => h.gewicht * h.koepfe))
let lauf = 0
const haushalte = rohliste.map((r) => {
  const rang = (lauf + (r.gewicht * r.koepfe) / 2) / koepfeGesamt
  lauf += r.gewicht * r.koepfe
  const zielNetto = quantil(rang) * r.skala * LD.fortschreibung // Einkommen 2023 auf das Recht 2026 fortgeschrieben
  // Österreich: Nur gezählte Bezieher bekommen Sozialhilfe; kleine Pensionen betragen mindestens 60 Prozent der Ausgleichszulage
  const mindest = r.typ === 4 ? LD.mindestrente(r.koepfe) : 0
  const bau = (y: number): Haushalt => { const h = r.bau(y); return { ...h, ...(LD.nurBezieher && r.typ < 4 ? { ohneHilfe: true } : {}), ...(mindest ? { rente: Math.max(h.rente, mindest) } : {}) } }
  let h = bau(zielNetto)
  if (r.typ !== 5) {
    let tief = 0, hoch = zielNetto * 3
    for (let k = 0; k < 50; k++) { const mitte = (tief + hoch) / 2; if (abrechnen(bau(mitte)).netto < zielNetto) tief = mitte; else hoch = mitte }
    h = bau(hoch)
  }
  return { typ: r.typ, gruppe: gruppeVon(rang), rang, gewicht: r.gewicht, koepfe: r.koepfe, h }
})

// ---------------------------------------------------------------- Konsum, Vermögen und Körbe je Gruppe
const ekv = w('ekv')
const fuenftel = (i: string) => ['QU1', 'QU2', 'QU3', 'QU4', 'QU5'].map((q) => ekv[`${q}|TOTAL|TOTAL|${i}`])
const mitten = [0.1, 0.3, 0.5, 0.7, 0.9]
const gruppenMitte = GRENZEN.map((g, i) => (g + (i ? GRENZEN[i - 1] : 0)) / 2)
function interpoliere(werte: number[], u: number): number {
  if (u <= mitten[0]) return werte[0] + ((werte[1] - werte[0]) / 0.2) * (u - 0.1) * 0.5
  if (u >= mitten[4]) return werte[4] + ((werte[4] - werte[3]) / 0.2) * (u - 0.9) * 1.2
  const k = Math.min(3, Math.floor((u - 0.1) / 0.2))
  return werte[k] + ((werte[k + 1] - werte[k]) * (u - mitten[k])) / 0.2
}
const DI = fuenftel('DI'), EX = fuenftel('EXPN_CONS'), WN = fuenftel('WLTH_NET')
const konsumquote = gruppenMitte.map((u) => interpoliere(DI.map((d, i) => EX[i] / d), u) * (u > 0.99 ? 0.55 : 1) * (u > 0.999 ? 0.55 : 1))
const vermoegenRel = gruppenMitte.map((u) => interpoliere(WN, u))
vermoegenRel[9] = WN[4] * 1.45; vermoegenRel[10] = WN[4] * 9; vermoegenRel[11] = WN[4] * 75 // Spitze: Umfragen erfassen sie kaum
const kb = w('koerbe')
const korbRoh = ZWECKE.map((z) => [1, 2, 3, 4, 5].map((q) => {
  const v = (c: string) => kb[`QU${q}|${c}`] ?? 0
  if (z[0] === 'wohnen') return v('CP04') - v('CP045')
  if (z[0] === 'freizeit') return v('CP09') + v('CP10')
  return v(z[2][0])
}))
const korb = GRUPPEN.map((_, g) => {
  const u = Math.min(gruppenMitte[g], 0.97)
  const z = korbRoh.map((k) => Math.max(0.5, interpoliere(k, u)))
  return z.map((x) => x / summe(z))
})

// ---------------------------------------------------------------- Sektorkonten
const b = (r: string, i: string, s: string) => (sk[`${r}|${i}|${s}`] ?? 0) / T
const staat = w('staat')
const st = (s: string, i: string) => (staat[`${s}|${i}`] ?? 0) / T
const steuer = w('steuern')
const bil = w('bilanzen')
const best = (s: string, art: string, i: string) => (bil[`${s}|${art}|${i}`] ?? 0) / T
const bip = w('bip')
const sach = w('sachvermoegen')
const zins = roh('zinsen')
const loehne = w('loehne_branchen')
const niedrig = w('niedriglohn')
const abschnitt: Record<string, string> = { agrar: 'C', oel: 'B', konsum: 'C', chemie: 'C', metall: 'C', maschinen: 'C', fahrzeuge: 'C', energie: 'D', bau: 'F', grosshandel: 'G', einzelhandel: 'G', verkehr: 'H', gast: 'I', ikt: 'J', finanz: 'K', wohnen: 'L', dienste: 'N', staat: 'P', gesundheit: 'Q', kultur: 'R' }
const lohnFaktor: Record<string, number> = { agrar: 0.68, oel: 1, konsum: 0.85, metall: 0.93, fahrzeuge: 1.25, maschinen: 1.08, grosshandel: 1.12, einzelhandel: 0.88, dienste: 1.35 }

const D1 = b('PAID', 'D1', 'S11') + b('PAID', 'D1', 'S12') + b('PAID', 'D1', 'S13') + b('PAID', 'D1', 'S14_S15')
const kal = {
  stand: { basisjahr: 2024, inputOutput: 2022, recht: '2026-07-01', erzeugt: 'daten/kalibriere.ts' },
  bip: { Y: bip.B1GQ / T, C: C24, G: bip.P3_S13 / T, X: bip.P6 / T, M: bip.P7 / T, IU: P5G('S11') + P5G('S12'), IW: P5G('S14_S15'), IG: P5G('S13'), guetersteuern: bip.D21X31 / T, bws: bip.B1G / T },
  konten: {
    bws: { HH: b('RECV', 'B1G', 'S14_S15'), UN: b('RECV', 'B1G', 'S11'), FI: b('RECV', 'B1G', 'S12'), GK: b('RECV', 'B1G', 'S13') - st('S1314', 'B1G'), SV: st('S1314', 'B1G') },
    lohnZahlt: { HH: b('PAID', 'D1', 'S14_S15'), UN: b('PAID', 'D1', 'S11'), FI: b('PAID', 'D1', 'S12'), GK: b('PAID', 'D1', 'S13') - st('S1314', 'D1PAY'), SV: st('S1314', 'D1PAY'), AU: b('PAID', 'D1', 'S2') },
    lohnErhaelt: { HH: b('RECV', 'D1', 'S14_S15'), AU: b('RECV', 'D1', 'S2') },
    dividendeZahlt: { UN: b('PAID', 'D42', 'S11'), FI: b('PAID', 'D42', 'S12') },
    dividendeErhaelt: { HH: b('RECV', 'D42', 'S14_S15'), UN: b('RECV', 'D42', 'S11'), FI: b('RECV', 'D42', 'S12'), GK: b('RECV', 'D42', 'S13') },
    est: steuer.D51A_C1 / T, unternehmensteuer: { UN: b('PAID', 'D5', 'S11'), FI: b('PAID', 'D5', 'S12') },
    mwst: steuer.D211 / T, energiesteuer: steuer.D214A / T,
    beitraege: LD.beitraege(st), geldleistungenSV: st('S1314', 'D62PAY'), geldleistungenGK: b('PAID', 'D62', 'S13') - st('S1314', 'D62PAY'),
    renten: st('S13', 'D62PAY_GF1002'), arbeitslosengeld: st('S13', 'D62PAY_GF1005'),
    b9: { HH: b('PAID', 'B9', 'S14_S15'), UN: b('PAID', 'B9', 'S11'), FI: b('PAID', 'B9', 'S12'), GK: st('S13', 'B9') - st('S1314', 'B9'), SV: st('S1314', 'B9'), AU: land === 'at' ? -(b('PAID', 'B9', 'S14_S15') + b('PAID', 'B9', 'S11') + b('PAID', 'B9', 'S12') + st('S13', 'B9')) : b('PAID', 'B9', 'S2') },
    verfuegbar: b('PAID', 'B6G', 'S14_S15') || b('RECV', 'B6G', 'S14_S15'),
    lohnsumme: D1, arbeitgeberbeitraege: b('RECV', 'D12', 'S14_S15'),
  },
  bestaende: {
    einlagenHH: best('S14_S15', 'ASS', 'F2'), einlagenUN: best('S11', 'ASS', 'F2'), sichtAnteil: (best('S14_S15', 'ASS', 'F21') + best('S14_S15', 'ASS', 'F22')) / best('S14_S15', 'ASS', 'F2'),
    versicherungHH: best('S14_S15', 'ASS', 'F6'), aktienHH: best('S14_S15', 'ASS', 'F5'), anleihenHH: best('S14_S15', 'ASS', 'F3'),
    wohnkredite: LD.wohnkredite, konsumkredite: best('S14_S15', 'LIAB', 'F4') - LD.wohnkredite, unternehmenskredite: LD.unternehmenskredite ?? best('S122_S123', 'ASS', 'F4') - best('S14_S15', 'LIAB', 'F4') - 250,
    staatsschuld: best('S13', 'LIAB', 'F3') + best('S13', 'LIAB', 'F4'), immobilienHH: (sach['S14_S15|N111N'] + sach['S14_S15|N211N']) / T,
  },
  zinsen: { einlagensatz: zins.einlagensatz.monat >= "2026-12" ? 2.75 : zins.einlagensatz.wert, lang: zins.rendite_bund_10j.wert, unternehmen: zins.zins_unternehmen_neu.wert, wohnbau: zins.zins_wohnbau_neu.wert, konsum: zins.zins_konsum_neu.wert, tagesgeld: zins.zins_tagesgeld.wert, termingeld: zins.zins_termingeld_neu.wert },
  arbeit: { erwerbstaetige: erw['TOTAL|EMP_DC'] / T, arbeitnehmer: erw['TOTAL|SAL_DC'] / T, arbeitslose: LD.arbeitslose, quote: LD.quote },
  branchen: BRANCHEN.map((br, j) => ({
    id: br[0], name: br[1], produktion: rund(P1[j] / T), bws: rund(bws[j] / T), lohnAnteil: rund(lohnAnteil[j]), importAnteil: rund(importAnteil[j]),
    personen: rund(personen[j] / T), stunden: rund(stdB('EMP_DC', j) / T), stundenlohn: rund(loehne[abschnitt[br[0]]] * (lohnFaktor[br[0]] ?? 1)), niedriglohn: rund(niedrig[abschnitt[br[0]]] * (br[0] === 'agrar' ? 2.6 : br[0] === 'einzelhandel' ? 1.25 : br[0] === 'grosshandel' ? 0.6 : br[0] === 'dienste' ? 0.55 : 1) / 100),
  })),
  energieImport: aImp[1].map((x) => rund(x, 4)),
  aDom: aDom.map((z) => z.map((x) => rund(x, 4))),
  nachfrage: Object.fromEntries(Object.entries({ C: konsumSp, G: staatSp, IU: untInv, IW: wohnbau, IG: staatInv, X: exportSp }).map(([k, sp]) => [k, {
    dom: sp.DOM.map((x) => rund(x)), imp: rund(summe(sp.IMP)), importgehalt: rund(importgehalt(sp)),
  }])),
  zwecke: ZWECKE.map((z, k) => ({ id: z[0], name: z[1], ausgaben: rund(zweck24[k]), regel: LD.mwstAnteile[k][0], ermaessigt: LD.mwstAnteile[k][1], grundnahrung: LD.mwstAnteile[k][2] ?? 0, verbrauchsteuer: rund(verbrauchst[k] / zweck22[k]), importe: rund(zweckImp[k]), energieImporte: rund(bruecke[1][k] * impAnteilKonsum[1] / (basisPreis[k] * skalaZ)), dom: zweckDom[k].map((x) => rund(x, 4)) })),
  gruppen: GRUPPEN.map((g, i) => ({ id: g, anteil: GRENZEN[i] - (i ? GRENZEN[i - 1] : 0), konsumquote: rund(konsumquote[i]), vermoegen: rund(vermoegenRel[i]), korb: korb[i].map((x) => rund(x, 4)) })),
  haushalte: haushalte.map((x) => [x.typ, x.gruppe, rund(x.gewicht, 5), x.h.erwachsene, x.h.kinder, ...[x.h.lohn[0], x.h.lohn[1], x.h.selbst, x.h.rente, x.h.kapital].map(Math.round), x.h.warmmiete_m, ...(x.h.ohneHilfe ? [1] : [])]),
}
writeFileSync(new URL(`../src/land/${land}/kalibrierung.json`, import.meta.url), JSON.stringify(kal))

// ---------------------------------------------------------------- Kontrollausgabe
const hoch = (f: (a: ReturnType<typeof abrechnen>, h: Haushalt) => number) => summe(haushalte.map((x) => x.gewicht * f(abrechnen(x.h), x.h))) / 1000
console.log('Haushalte', haushalte.length, 'Mio.', rund(summe(haushalte.map((h) => h.gewicht)), 4))
console.log('Lohn', hoch((_, h) => h.lohn[0] + h.lohn[1]).toFixed(0), 'selbst', hoch((_, h) => h.selbst).toFixed(0), 'Rente', hoch((_, h) => h.rente).toFixed(0), 'Kapital', hoch((_, h) => h.kapital).toFixed(0))
console.log('ESt', hoch((a) => a.einkommensteuer).toFixed(0), 'KapSt', hoch((a) => a.kapitalsteuer).toFixed(0), 'SV AN', hoch((a) => a.beitragAN).toFixed(0), 'AG', hoch((a) => a.beitragAG).toFixed(0), 'GS', hoch((a) => a.grundsicherung).toFixed(0), 'WG/KiZ', hoch((a) => a.wohngeldKiz).toFixed(0), 'KG', hoch((a) => a.kindergeld).toFixed(0), 'Netto', hoch((a) => a.netto).toFixed(0))
console.log('Importgehalte', Object.entries(kal.nachfrage).map(([k, v]) => `${k} ${v.importgehalt}`).join(', '))
console.log('MwSt Haushalte 2022', summe(mwst).toFixed(0), 'Zwecke 2024', kal.zwecke.map((z) => `${z.id} ${z.ausgaben.toFixed(0)}`).join(' '))
console.log('Lohnanteile', kal.branchen.map((x) => `${x.id} ${x.lohnAnteil.toFixed(2)}/${x.importAnteil.toFixed(2)}`).join(' '))
console.log('Konsumquoten', kal.gruppen.map((g) => g.konsumquote.toFixed(2)).join(' '))
console.log(kal.bip, kal.konten, kal.bestaende, kal.arbeit, kal.zinsen)
console.log('Spitze', haushalte.slice(-3).map((x) => JSON.stringify([x.gruppe, x.gewicht, x.h.lohn[0] + x.h.lohn[1] + x.h.selbst + x.h.kapital])))
const pg = GRUPPEN.map((_, g) => haushalte.filter((x) => x.gruppe === g).length); console.log('Haushalte je Gruppe', pg.join(' '))
