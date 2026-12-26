/**
 * Steuer- und Transferrecht, Österreich, Stand 1.7.2026.
 * Reine Funktionen: Haushalt hinein, Abgaben und Leistungen heraus. Beträge in Euro je Jahr,
 * sofern der Name nicht auf _m (je Monat) endet. Löhne und Pensionen werden 14-mal gezahlt.
 */
import type { Abrechnung, Haushalt } from '../typen.ts'

export interface Recht {
  /** Tarifstufen: untere Grenze und Grenzsatz. Die erste Grenze ist das steuerfreie Existenzminimum. */
  stufen: [ab: number, satz: number][]
  sechstelSatz: number // Steuersatz auf 13. und 14. Gehalt
  kest: number
  verkehrsabsetzbetrag: number
  zuschlagVab: number; zuschlagVon: number; zuschlagBis: number
  pensionistenabsetzbetrag: number; pabVon: number; pabBis: number
  alleinverdiener: [number, number, number] // ein, zwei Kinder, je weiteres
  avGrenze: number // Zuverdienstgrenze des Partners
  familienbonus: number
  kindermehrbetrag: number
  svRueckMax: number; svRueckPension: number
  werbungskosten: number
  gewinnfreibetrag: number; gewinnfreibetragMax: number
  an: { kv: number; pv: number; av: number; ak: number; wf: number }
  ag: { kv: number; pv: number; av: number; ie: number; uv: number; wf: number }
  kvPension: number
  kvSelbst: number; pvSelbst: number
  hbg_m: number; hbgSelbst_m: number
  geringfuegig_m: number
  familienbeihilfe_m: number // Kind von 3 bis 9 Jahren samt Kinderabsetzbetrag
  sozialhilfe_m: number // Alleinstehende; die übrigen Sätze folgen im selben Verhältnis
  ausgleichszulage_m: number; ausgleichszulagePaar_m: number // 14-mal im Jahr
}
export const RECHT: Recht = {
  stufen: [[13539, 0.2], [21992, 0.3], [36458, 0.4], [70365, 0.48], [104859, 0.5], [1_000_000, 0.55]],
  sechstelSatz: 0.06,
  kest: 0.275,
  verkehrsabsetzbetrag: 496,
  zuschlagVab: 804, zuschlagVon: 19761, zuschlagBis: 30259,
  pensionistenabsetzbetrag: 1020, pabVon: 21614, pabBis: 31494,
  alleinverdiener: [612, 828, 273],
  avGrenze: 7411,
  familienbonus: 2000.16,
  kindermehrbetrag: 700,
  svRueckMax: 496, svRueckPension: 723,
  werbungskosten: 132,
  gewinnfreibetrag: 0.15, gewinnfreibetragMax: 33000,
  an: { kv: 0.0387, pv: 0.1025, av: 0.0295, ak: 0.005, wf: 0.005 },
  ag: { kv: 0.0378, pv: 0.1255, av: 0.0295, ie: 0.001, uv: 0.011, wf: 0.005 },
  kvPension: 0.06,
  kvSelbst: 0.068, pvSelbst: 0.185,
  hbg_m: 6930, hbgSelbst_m: 8085,
  geringfuegig_m: 551.1,
  familienbeihilfe_m: 148 + 70.9,
  sozialhilfe_m: 1229.89,
  ausgleichszulage_m: 1308.39, ausgleichszulagePaar_m: 2064.12,
}

/** Einkommensteuertarif nach § 33 EStG: feste Grenzsätze je Stufe. */
export function tarif(x: number, r: Recht): number {
  let t = 0
  r.stufen.forEach(([ab, satz], i) => { const bis = r.stufen[i + 1]?.[0] ?? Infinity; if (x > ab) t += satz * (Math.min(x, bis) - ab) })
  return t
}
/** Steuer auf 13. und 14. Gehalt: 620 Euro frei, dann feste Sätze. Kleine Bezüge bleiben ganz frei. */
export function sonderzahlungssteuer(brutto: number, sv: number, r: Recht): number {
  if (brutto <= 2615) return 0
  const x = brutto - sv
  const stufe = (von: number, bis: number, satz: number) => satz * Math.max(0, Math.min(x, bis) - von)
  return stufe(620, 25000, r.sechstelSatz) + stufe(25000, 50000, 0.27) + stufe(50000, 83333, 0.3575) + stufe(83333, Infinity, 0.5)
}
/** Arbeitslosenbeitrag der Beschäftigten: für kleine Löhne gestaffelt ermäßigt. */
const avSatz = (m: number, r: Recht) => (m <= 2225 ? 0 : m <= 2427 ? Math.min(0.01, r.an.av) : m <= 2630 ? Math.min(0.02, r.an.av) : r.an.av)

export interface Lohnbeitraege { an: number; anLaufend: number; anSonder: number; ag: number }
export function sozialbeitraege(lohn: number, r: Recht): Lohnbeitraege {
  if (lohn <= 0) return { an: 0, anLaufend: 0, anSonder: 0, ag: 0 }
  const m = lohn / 14
  if (m <= r.geringfuegig_m) return { an: 0, anLaufend: 0, anSonder: 0, ag: r.ag.uv * lohn }
  const laufend = 12 * Math.min(m, r.hbg_m), sonder = 2 * Math.min(m, r.hbg_m)
  const satz = r.an.kv + r.an.pv + avSatz(m, r)
  const anLaufend = laufend * (satz + r.an.ak + r.an.wf), anSonder = sonder * satz
  const satzAG = r.ag.kv + r.ag.pv + r.ag.av + r.ag.ie + r.ag.uv
  return { an: anLaufend + anSonder, anLaufend, anSonder, ag: laufend * (satzAG + r.ag.wf) + sonder * satzAG }
}
const einschleifen = (x: number, betrag: number, von: number, bis: number) => betrag * Math.max(0, Math.min(1, (bis - x) / (bis - von)))
const alleinverdiener = (kinder: number, r: Recht) => (kinder === 0 ? 0 : kinder === 1 ? r.alleinverdiener[0] : r.alleinverdiener[1] + (kinder - 2) * r.alleinverdiener[2])

/** Monatliches Netto eines laufenden Gehalts, wie es der Betrieb abrechnet (ohne Arbeitnehmerveranlagung). */
export function monatsnetto(brutto_m: number, r: Recht, kinderAlleinverdiener = 0): { netto: number; sv: number } {
  const sv = brutto_m <= r.geringfuegig_m ? 0 : Math.min(brutto_m, r.hbg_m) * (r.an.kv + r.an.pv + avSatz(brutto_m, r) + r.an.ak + r.an.wf)
  const steuer = Math.max(0, tarif(12 * (brutto_m - sv) - r.werbungskosten, r) - r.verkehrsabsetzbetrag - alleinverdiener(kinderAlleinverdiener, r)) / 12
  return { netto: brutto_m - sv - steuer, sv }
}

interface Person { lohn: number; selbst: number; rente: number }
interface Personensteuer { sv: number; ag: number; tarif: number; sonder: number; nachAbsetz: number; svGrund: number; rueckMax: number; rueckSatz: number; einkommen: number }
function person(p: Person, r: Recht): Personensteuer {
  const s = sozialbeitraege(p.lohn, r)
  const svSelbst = Math.min(Math.max(0, p.selbst), 12 * r.hbgSelbst_m) * (r.kvSelbst + r.pvSelbst)
  const kvRente = p.rente * r.kvPension
  const laufend = (12 / 14) * p.lohn - s.anLaufend, renteLaufend = (12 / 14) * (p.rente - kvRente)
  const nachSV = Math.max(0, p.selbst) - svSelbst, gewinn = nachSV - r.gewinnfreibetrag * Math.min(nachSV, r.gewinnfreibetragMax)
  const einkommen = Math.max(0, laufend - (p.lohn > 0 ? r.werbungskosten : 0)) + renteLaufend + gewinn
  const t = tarif(einkommen, r)
  let absetz = 0, rueckMax = 0, rueckSatz = 0
  if (p.lohn > 0) {
    const zu = einschleifen(einkommen, r.zuschlagVab, r.zuschlagVon, r.zuschlagBis)
    absetz = r.verkehrsabsetzbetrag + zu
    if (p.lohn / 14 > r.geringfuegig_m) { rueckMax = r.svRueckMax + zu; rueckSatz = 0.55 }
  } else if (p.rente > 0) { absetz = einschleifen(renteLaufend, r.pensionistenabsetzbetrag, r.pabVon, r.pabBis); rueckMax = r.svRueckPension; rueckSatz = 0.8 }
  return { sv: s.an + svSelbst + kvRente, ag: s.ag, tarif: t,
    sonder: sonderzahlungssteuer((2 / 14) * p.lohn, s.anSonder, r) + sonderzahlungssteuer((2 / 14) * p.rente, (2 / 14) * kvRente, r),
    nachAbsetz: absetz, svGrund: s.an + kvRente, rueckMax, rueckSatz, einkommen }
}

/** Vollständige Abrechnung eines Haushalts nach Arbeitnehmerveranlagung. Paare werden einzeln besteuert. */
export function abrechnen(h: Haushalt, r: Recht): Abrechnung {
  const n = h.erwachsene
  // Pensionen von Paaren: zwei Drittel, ein Drittel
  const p = [person({ lohn: h.lohn[0], selbst: h.selbst, rente: n === 2 ? 0.65 * h.rente : h.rente }, r)]
  if (n === 2) p.push(person({ lohn: h.lohn[1], selbst: 0, rente: 0.35 * h.rente }, r))
  const beitragAN = p.reduce((s, x) => s + x.sv, 0), beitragAG = p.reduce((s, x) => s + x.ag, 0)

  // Familienbonus Plus: wo er sich voll auswirkt, höchstens bis zur Tarifsteuer
  let bonus = h.kinder * r.familienbonus, steuer = 0
  const allein = h.kinder > 0 && (n === 1 || p[1].einkommen <= r.avGrenze)
  p.forEach((x, i) => {
    const fb = Math.min(bonus, x.tarif); bonus -= fb
    let t = x.tarif - fb - x.nachAbsetz
    if (t < 0) t = -Math.min(-t, x.rueckSatz * x.svGrund, x.rueckMax) // Rückerstattung von Sozialversicherungsbeiträgen
    if (i === 0 && allein) t -= alleinverdiener(h.kinder, r) // wird auch als Negativsteuer ausgezahlt
    steuer += t + x.sonder
  })
  const erwerb = h.lohn[0] + h.lohn[1] + h.selbst > 0
  if (allein && erwerb) steuer -= Math.max(0, r.kindermehrbetrag * h.kinder - p[0].tarif)
  const kapitalsteuer = r.kest * Math.max(0, h.kapital)

  const geschwister = h.kinder < 2 ? 0 : h.kinder === 2 ? 8.6 : 21.1
  const kindergeld = 12 * h.kinder * (r.familienbeihilfe_m + geschwister)
  const brutto = h.lohn[0] + (n === 2 ? h.lohn[1] : 0) + h.selbst + h.rente + h.kapital
  const vorTransfer = brutto - steuer - kapitalsteuer - beitragAN

  let grundsicherung = 0
  if (h.rente > 0) {
    // Ausgleichszulage: füllt kleine Pensionen auf, abzüglich Krankenversicherung
    const satz = n === 2 ? r.ausgleichszulagePaar_m : r.ausgleichszulage_m
    grundsicherung = 14 * (1 - r.kvPension) * Math.max(0, satz - (h.rente + h.kapital) / 14)
  } else if (!h.ohneHilfe) {
    // Sozialhilfe samt Wohnanteil, Kinderrichtsätze nach dem niederösterreichischen Gesetz
    const jeKind = [0, 0.25, 0.2, 0.15, 0.125][Math.min(4, h.kinder)]
    const zuschlag = n === 1 ? [0, 0.12, 0.21, 0.27][Math.min(3, h.kinder)] : 0
    const bedarf = r.sozialhilfe_m * ((n === 2 ? 1.4 : 1) + h.kinder * jeKind + zuschlag)
    const frei = 0.15 * (h.lohn[0] + h.lohn[1])
    grundsicherung = Math.max(0, 12 * bedarf - Math.max(0, vorTransfer - frei))
  }
  return {
    brutto, einkommensteuer: steuer, kapitalsteuer, beitragAN, beitragAG,
    kindergeld, grundsicherung, wohngeldKiz: 0,
    netto: vorTransfer + kindergeld + grundsicherung,
  }
}
