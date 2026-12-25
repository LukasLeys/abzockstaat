/**
 * Steuer- und Transferrecht, Deutschland, Stand 1.7.2026.
 * Reine Funktionen: Haushalt hinein, Abgaben und Leistungen heraus. Beträge in Euro je Jahr,
 * sofern der Name nicht auf _m (je Monat) endet.
 */

export interface Recht {
  grundfreibetrag: number
  zone2: number // Ende der ersten Progressionszone
  zone3: number // Beginn des Spitzensteuersatzes
  zone4: number // Beginn des Höchststeuersatzes
  eingangssatz: number
  zwischensatz: number // Grenzsatz am Beginn der zweiten Progressionszone
  spitzensatz: number
  hoechstsatz: number
  soliSatz: number
  soliFreigrenze: number
  abgeltungssatz: number
  sparerpauschbetrag: number
  werbungskosten: number
  kinderfreibetrag: number // beide Eltern zusammen, je Kind
  kindergeld_m: number
  entlastungAlleinerziehend: number
  rv: number
  av: number
  kv: number // allgemeiner Satz plus durchschnittlicher Zusatzbeitrag
  pv: number
  pvKinderlos: number
  pvAbschlagKind: number
  bbgKV: number
  bbgRV: number
  mindestlohn: number
  midijobgrenze_m: number
  rentenAnteilSteuerpflichtig: number
  regelsatz_m: number // Regelbedarfsstufe 1; die übrigen Stufen folgen im selben Verhältnis
  kinderzuschlag_m: number
  unterhaltsvorschuss_m: number // je Kind bei Alleinerziehenden (Altersstufe 6 bis 11)
}

export const RECHT_2026: Recht = {
  grundfreibetrag: 12348,
  zone2: 17799,
  zone3: 69878,
  zone4: 277825,
  eingangssatz: 0.14,
  zwischensatz: 0.2397,
  spitzensatz: 0.42,
  hoechstsatz: 0.45,
  soliSatz: 0.055,
  soliFreigrenze: 20350,
  abgeltungssatz: 0.25,
  sparerpauschbetrag: 1000,
  werbungskosten: 1230,
  kinderfreibetrag: 2 * (3414 + 1464),
  kindergeld_m: 259,
  entlastungAlleinerziehend: 4260,
  rv: 0.186,
  av: 0.026,
  kv: 0.146 + 0.029,
  pv: 0.036,
  pvKinderlos: 0.006,
  pvAbschlagKind: 0.0025,
  bbgKV: 69750,
  bbgRV: 101400,
  mindestlohn: 13.9,
  midijobgrenze_m: 2000,
  rentenAnteilSteuerpflichtig: 0.84,
  regelsatz_m: 563,
  kinderzuschlag_m: 297,
  unterhaltsvorschuss_m: 299,
}

/** Eurobeträge des Rechts, die ein „Tarif auf Rädern“ mit den Preisen fortschreibt. */
export const TARIF_BETRAEGE = [
  'grundfreibetrag', 'zone2', 'zone3', 'zone4', 'soliFreigrenze', 'sparerpauschbetrag', 'werbungskosten',
  'kinderfreibetrag', 'entlastungAlleinerziehend',
] as const

export interface Haushalt {
  erwachsene: 1 | 2
  kinder: number
  alterKinder?: number
  lohn: [number, number] // Bruttolöhne der beiden Erwachsenen
  selbst: number // Einkünfte aus selbständiger Tätigkeit
  rente: number
  kapital: number
  warmmiete_m: number
}

export interface Abrechnung {
  brutto: number
  einkommensteuer: number // ohne Kindergeldverrechnung, einschließlich Solidaritätszuschlag
  kapitalsteuer: number
  beitragAN: number // Arbeitnehmer, Selbständige, Rentner
  beitragAG: number
  beitragRV: number // Bemessungsgrundlagen für die Aufteilung auf die Zweige
  kindergeld: number // einschließlich Unterhaltsvorschuss
  grundsicherung: number
  wohngeldKiz: number
  netto: number
}

/** Einkommensteuertarif nach § 32a EStG in der Form stückweise linearer Grenzsteuersätze. */
export function tarif(zvE: number, r: Recht): number {
  if (zvE <= r.grundfreibetrag) return 0
  const a = Math.min(zvE, r.zone2) - r.grundfreibetrag
  const breite1 = r.zone2 - r.grundfreibetrag
  let t = r.eingangssatz * a + (breite1 > 0 ? ((r.zwischensatz - r.eingangssatz) / (2 * breite1)) * a * a : 0)
  if (zvE > r.zone2) {
    const b = Math.min(zvE, r.zone3) - r.zone2
    const breite2 = r.zone3 - r.zone2
    t += r.zwischensatz * b + ((r.spitzensatz - r.zwischensatz) / (2 * breite2)) * b * b
  }
  if (zvE > r.zone3) t += r.spitzensatz * (Math.min(zvE, r.zone4) - r.zone3)
  if (zvE > r.zone4) t += r.hoechstsatz * (zvE - r.zone4)
  return t
}

function soli(steuer: number, faktor: number, r: Recht): number {
  const frei = r.soliFreigrenze * faktor
  if (steuer <= frei || r.soliSatz === 0) return 0
  return Math.min(r.soliSatz * steuer, 0.119 * (steuer - frei))
}

export function minijobgrenze_m(r: Recht): number {
  return Math.ceil((r.mindestlohn * 130) / 3)
}

interface Beitraege { an: number; ag: number; rvAN: number; kvAN: number; pvAN: number; avAN: number; rvGes: number }

/** Sozialbeiträge auf einen Lohn, mit Minijob und Übergangsbereich. */
export function sozialbeitraege(lohn: number, kinder: number, r: Recht): Beitraege {
  if (lohn <= 0) return { an: 0, ag: 0, rvAN: 0, kvAN: 0, pvAN: 0, avAN: 0, rvGes: 0 }
  const m = lohn / 12
  const G = minijobgrenze_m(r)
  if (m <= G) {
    // Pauschalen des Arbeitgebers: Kranken 13, Rente 15 Prozent
    return { an: 0, ag: 0.28 * lohn, rvAN: 0, kvAN: 0, pvAN: 0, avAN: 0, rvGes: 0.15 * lohn }
  }
  let basisAN = m
  let basisGes = m
  if (m < r.midijobgrenze_m) {
    const F = 0.28 / (r.rv + r.av + r.kv + r.pv)
    const s = r.midijobgrenze_m / (r.midijobgrenze_m - G)
    basisAN = s * (m - G)
    basisGes = F * G + (s - (G / (r.midijobgrenze_m - G)) * F) * (m - G)
  }
  const kvA = Math.min(basisAN, r.bbgKV / 12) * 12
  const kvG = Math.min(basisGes, r.bbgKV / 12) * 12
  const rvA = Math.min(basisAN, r.bbgRV / 12) * 12
  const rvG = Math.min(basisGes, r.bbgRV / 12) * 12
  const zuschlag = kinder === 0 ? r.pvKinderlos : -r.pvAbschlagKind * Math.min(4, Math.max(0, kinder - 1))
  const kvAN = (r.kv / 2) * kvA
  const pvAN = (r.pv / 2) * kvA + zuschlag * (kinder === 0 ? kvG : kvA)
  const rvAN = (r.rv / 2) * rvA
  const avAN = (r.av / 2) * rvA
  const an = kvAN + pvAN + rvAN + avAN
  const ag = (r.kv + r.pv) * kvG - (r.kv + r.pv) / 2 * kvA + (r.rv + r.av) * rvG - ((r.rv + r.av) / 2) * rvA
  return { an, ag, rvAN, kvAN, pvAN, avAN, rvGes: r.rv * rvG }
}

const STUFE = { paar: 506 / 563, k14: 471 / 563, k6: 390 / 563, k0: 357 / 563 }
const WG: Record<number, [number, number, number]> = {
  1: [0.04, 4.797e-4, 4.08e-5], 2: [0.03, 3.571e-4, 3.04e-5], 3: [0.02, 2.917e-4, 2.45e-5],
  4: [0.01, 2.163e-4, 1.76e-5], 5: [0, 1.907e-4, 1.72e-5], 6: [-0.01, 1.722e-4, 1.66e-5],
}
// Höchstbeträge der Kaltmiete (Mietenstufe 3) sowie Heizkosten- und Klimakomponente
const WG_MIETE = [0, 456, 551, 657, 766, 875, 981]
const WG_ZUSCHLAG = [0, 129.6, 167.4, 199.8, 232.2, 264.6, 297]
const WG_MINDEST = [0, 396, 679, 906, 1132, 1358, 1585]

/** Vollständige Abrechnung eines Haushalts. */
export function abrechnen(h: Haushalt, r: Recht): Abrechnung {
  const n = h.erwachsene
  const G = minijobgrenze_m(r)
  const s1 = sozialbeitraege(h.lohn[0], h.kinder, r)
  const s2 = n === 2 ? sozialbeitraege(h.lohn[1], h.kinder, r) : sozialbeitraege(0, 0, r)
  // Rentner: halber Krankenversicherungssatz, voller Pflegesatz
  const renteKV = Math.min(h.rente, r.bbgKV * n)
  const kvRente = (r.kv / 2) * renteKV
  const pvRente = r.pv * renteKV
  // Selbständige: freiwillig versichert, voller Satz bis zur Bemessungsgrenze
  const selbstKV = Math.min(Math.max(0, h.selbst), r.bbgKV) * (r.kv - 0.006 + r.pv)
  const beitragAN = s1.an + s2.an + kvRente + pvRente + selbstKV

  // Einkünfte
  const steuerlohn = (i: 0 | 1) => (h.lohn[i] / 12 <= G ? 0 : Math.max(0, h.lohn[i] - r.werbungskosten))
  const lohnEink = steuerlohn(0) + (n === 2 ? steuerlohn(1) : 0)
  const renteEink = Math.max(0, h.rente * r.rentenAnteilSteuerpflichtig - 102 * n)
  let eink = lohnEink + renteEink + Math.max(0, h.selbst)
  if (n === 1 && h.kinder > 0) eink -= r.entlastungAlleinerziehend + 240 * (h.kinder - 1)
  // Vorsorgeaufwendungen
  const basisKV = 0.96 * (s1.kvAN + s2.kvAN) + s1.pvAN + s2.pvAN + kvRente + pvRente + selbstKV
  const sonstige = Math.min(basisKV + s1.avAN + s2.avAN + 0.04 * (s1.kvAN + s2.kvAN), 1900 * n)
  const vorsorge = s1.rvAN + s2.rvAN + Math.max(basisKV, sonstige)
  const zvE = Math.max(0, eink - vorsorge - 36 * n)

  // Splitting und Günstigerprüfung
  const kiFB = h.kinder * r.kinderfreibetrag * (n === 2 ? 1 : 0.5)
  const ohne = n * tarif(zvE / n, r)
  const mit = kiFB > 0 ? n * tarif(Math.max(0, zvE - kiFB) / n, r) : ohne
  const kindergeld = h.kinder * r.kindergeld_m * 12
  const anteilKG = n === 2 ? kindergeld : kindergeld / 2
  const est = ohne - mit > anteilKG ? mit + anteilKG : ohne
  const einkommensteuer = est + soli(mit, n, r)

  // Kapitalerträge
  const kapitalsteuer = r.abgeltungssatz * (1 + r.soliSatz) * Math.max(0, h.kapital - r.sparerpauschbetrag * n)

  const brutto = h.lohn[0] + (n === 2 ? h.lohn[1] : 0) + h.selbst + h.rente + h.kapital
  const vorTransfer = brutto - einkommensteuer - kapitalsteuer - beitragAN

  // Grundsicherung (Bürgergeld bzw. im Alter) gegen Wohngeld und Kinderzuschlag
  const alter = h.alterKinder ?? 8
  const stufeKind = alter >= 14 ? STUFE.k14 : alter >= 6 ? STUFE.k6 : STUFE.k0
  const regel = r.regelsatz_m * (n === 2 ? 2 * STUFE.paar : 1)
  const regelKind = h.kinder * (r.regelsatz_m * stufeKind + 25)
  const mehrbedarf = n === 1 && h.kinder > 0
    ? r.regelsatz_m * Math.min(0.6, Math.max(0.12 * h.kinder, alter < 7 || h.kinder >= 2 ? 0.36 : 0)) : 0
  const bedarf = regel + regelKind + mehrbedarf + h.warmmiete_m
  let frei = 0
  for (const l of [h.lohn[0] / 12, n === 2 ? h.lohn[1] / 12 : 0]) {
    const decke = h.kinder > 0 ? 1500 : 1200
    frei += Math.min(l, 100) + 0.2 * Math.max(0, Math.min(l, 520) - 100) + 0.3 * Math.max(0, Math.min(l, 1000) - 520) +
      0.1 * Math.max(0, Math.min(l, decke) - 1000)
  }
  const anrechenbar = Math.max(0, (vorTransfer + kapitalsteuer) / 12 - frei)
  const unterhalt = n === 1 ? h.kinder * r.unterhaltsvorschuss_m * 12 : 0
  const luecke = Math.max(0, bedarf - anrechenbar - (kindergeld + unterhalt) / 12)

  const personen = Math.min(6, n + h.kinder)
  const [a, b, c] = WG[personen]
  const M = Math.min(0.84 * h.warmmiete_m, WG_MIETE[personen]) + WG_ZUSCHLAG[personen]
  // Pauschaler Abzug von je 10 Prozent für Steuern, Renten- und Krankenversicherung, je Person
  const steuerAbzug = einkommensteuer >= 1 ? 0.1 : 0
  const person = (i: 0 | 1) => {
    if (i === 1 && n === 1) return 0
    const l = h.lohn[i]
    const mini = l / 12 <= G
    const einnahmen = Math.max(0, l - r.werbungskosten) + (h.selbst + h.kapital) / n + (h.rente > 0 ? renteEink / n : 0)
    return einnahmen * (1 - steuerAbzug - (mini ? 0 : 0.2) - (mini && (h.rente > 0 || h.selbst > 0) ? 0.1 : 0))
  }
  const wgEinkommen = (person(0) + person(1) + unterhalt) / 12
  const Y = Math.max(WG_MINDEST[personen], wgEinkommen - (n === 1 && h.kinder > 0 ? 110 : 0))
  let wohngeld = Math.max(0, 1.15 * (M - (a + b * M + c * Y) * Y))
  if (wohngeld < 10) wohngeld = 0
  let kiz = 0
  if (h.kinder > 0 && (h.lohn[0] + h.lohn[1]) / 12 >= (n === 2 ? 900 : 600)) {
    // Wohnanteil der Eltern nach dem Existenzminimumbericht
    const wohnEltern = n === 2 ? 7848 : 5340
    const bedarfEltern = regel + mehrbedarf + h.warmmiete_m * wohnEltern / (wohnEltern + 1584 * h.kinder)
    kiz = Math.max(0, h.kinder * r.kinderzuschlag_m - 0.45 * unterhalt / 12 - 0.45 * Math.max(0, anrechenbar - bedarfEltern))
  }
  let grundsicherung = 0
  let wohngeldKiz = 0
  if (luecke > 0 && wohngeld + kiz < luecke) grundsicherung = luecke * 12
  else wohngeldKiz = (wohngeld + kiz) * 12

  return {
    brutto, einkommensteuer, kapitalsteuer, beitragAN,
    beitragAG: s1.ag + s2.ag, beitragRV: s1.rvGes + s2.rvGes,
    kindergeld: kindergeld + unterhalt, grundsicherung, wohngeldKiz,
    netto: vorTransfer + kindergeld + unterhalt + grundsicherung + wohngeldKiz,
  }
}
