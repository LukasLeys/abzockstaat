/** Gemeinsamer Kern aller Entwürfe: Zustand, weich nachgeführte Werte, Formatierung, Regler. */
import { BEISPIELE, HEBEL, kal } from '#land'
import { ANZAHL_GLEICHUNGEN, GLEICHUNGEN, NG } from '../src/modell/modell.ts'
import { REIHEN } from '../src/modell/ausgabe.ts'
import type { Hebel } from '../src/land/typen.ts'
import { LEER, type HebelName, type Szenario } from '../src/modell/szenario.ts'
import type { Ergebnis, Einfluss } from './arbeiter.ts'
import { SCHRITT } from './schritte.ts'

declare const ARBEITER: string
declare const SENSI: Record<string, Record<string, number[]>>
declare const NULLLAUF: Ergebnis
/** Derselbe Kern ohne jede Änderung, für Vergleiche mit dem Ausgangsstand. */
export const ruhe = (k: Kern): Kern => Object.create(k, { jetzt: { value: NULLLAUF }, q: { value: 0 } })
export { kal, SCHRITT, ANZAHL_GLEICHUNGEN, GLEICHUNGEN, NG }
export const sensi = SENSI
export const N = 40
export const hebel = HEBEL as Record<string, Hebel>
export const hebelIds = Object.keys(HEBEL)
export const hebelGruppen = [...new Set(Object.values(hebel).map((h) => h.bereich))]
export const beispiele = BEISPIELE
export const EINWOHNER = 9.17792 // Millionen, Eurostat, Jahresdurchschnitt 2024
export const BIP = kal.bip.Y, BIP_KOPF = (BIP * 1000) / EINWOHNER
export const NAMEN: Record<string, string> = { ...Object.fromEntries(GLEICHUNGEN.map((g) => [g.id, g.name])), ...Object.fromEntries(REIHEN.map((r) => [r.id, r.name])) }
export const KURZ: Record<string, string> = { ...NAMEN, y: 'BIP', c: 'Konsum', iu: 'Investitionen', iw: 'Wohnungsbau', w: 'Löhne', ydReal: 'Kaufkraft', e: 'Beschäftigung', u: 'Arbeitslosigkeit', pC: 'Preise', zUN: 'Kreditzins', langzins: 'Langer Zins', kurs: 'Euro-Kurs', saldo: 'Budgetsaldo', kreditUN: 'Firmenkredite', gewinn: 'Gewinne', nettoReal: 'Nettolohn', gini: 'Ungleichheit', luecke: 'Auslastung', steuereinnahmen: 'Abgaben', lohnkosten: 'Arbeitskosten', nutzungskosten: 'Kapitalkosten', ig: 'Öff. Investitionen', kreditKonsum: 'Konsumkredite', anspannung: 'Arbeitsmarkt', agKosten: 'AG-Beiträge', potenzial: 'Potenzial' }
const EINHEIT: Record<string, string> = { ...Object.fromEntries(GLEICHUNGEN.map((g) => [g.id, g.einheit === 'prozent' ? '%' : g.einheit === 'mrd' ? 'Mrd. €' : 'Punkte'])), ...Object.fromEntries(REIHEN.map((r) => [r.id, r.einheit === 'Pkt.' ? 'Punkte' : r.einheit])) }
export const einheitVon = (id: string) => EINHEIT[id] ?? '%'
/** Wirkung, bei der eine Größe halb ausschlägt; macht Zinsen, Prozente und Milliarden vergleichbar. */
export const SKALA: Record<string, number> = { leitzins: 1, langzins: 1, zUN: 1, zWohn: 1, kurs: 4, hauspreis: 3, iw: 4, iu: 3, x: 1.2, m: 1.2, y: 1, c: 1, g: 3, ig: 10, e: 0.7, u: 0.6, ydReal: 1, w: 1, nettoReal: 1, pC: 1, schuldenquote: 3, saldo: 5, kreditWohn: 3, kreditUN: 3, kreditKonsum: 2, gewinn: 4, aktien: 6, steuereinnahmen: 4, gini: 0.3, luecke: 1, inflation: 0.6, lohnkosten: 1, nutzungskosten: 6, potenzial: 0.6, anspannung: 0.6, agKosten: 1, stunden: 0.4, angebot: 0.4, k: 1, pM: 3, pBau: 1, pI: 1, pX: 1, dividende: 4, rentenanpassung: 1, erwartung: 0.4 }
export const skala = (id: string) => SKALA[id] ?? 1

const nf = new Map<number, Intl.NumberFormat>()
export const zahl = (x: number, n = 1) => { if (!nf.has(n)) nf.set(n, new Intl.NumberFormat('de-AT', { minimumFractionDigits: n, maximumFractionDigits: n, useGrouping: true })); return nf.get(n)!.format(x).replace(/\u00a0/g, '.') }
export const vz = (x: number, n = 1) => { const g = Math.abs(x) < 0.5 * 10 ** -n ? 0 : x; return (g > 0 ? '+' : g < 0 ? '−' : '±') + zahl(Math.abs(g), n) }
export const mitEinheit = (x: number, id: string, n?: number) => `${vz(x, n ?? (Math.abs(x) >= 9.95 ? 1 : 2))} ${einheitVon(id)}`
export const hebelText = (id: string, w: number) => { const h = hebel[id], st = Math.max(0, Math.min(3, -Math.floor(Math.log10(h.schritt) + 1e-9))), t = h.einheit === '€/Monat' || h.einheit === '€' || h.einheit === '€/Jahr' ? zahl(w, 0) : zahl(w, h.schritt === 0.25 || h.schritt === 0.05 ? 2 : st); return `${h.min < 0 && w > 0 ? '+' : ''}${t.replace('-', '−')} ${h.einheit}` }
export const schrittText = (id: string) => { const s = SCHRITT[id], h = hebel[id]; return `${id === 'mindestlohn' ? '2.000 €/Monat' : `+${zahl(s, 0)} ${h.einheit === '%' ? (h.basis === 0 || h.basis === 100 ? '%' : 'Punkt') : h.einheit}`}`.replace('% des BIP', '% des BIP') }
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
export const jahrText = (q: number) => { const j = Math.floor(Math.round(q) / 4) + 1; return `Jahr ${j}, ${(Math.round(q) % 4) + 1}. Quartal` }

export type Kennzahl = { id: string; name: string; stand: (k: Kern) => string; aenderung: (k: Kern) => string; wert: (k: Kern) => number; gut: 1 | -1 | 0 }
/** Die wichtigsten Ergebnisse mit Stand und Änderung. Alles in Preisen und Einwohnern von 2024. */
export const KENNZAHLEN: Kennzahl[] = [
  { id: 'kopf', name: 'BIP pro Kopf', gut: 1, wert: (k) => k.w('y'), stand: (k) => `${zahl(BIP_KOPF * (1 + k.w('y') / 100), 0)} €`, aenderung: (k) => `${vz((BIP_KOPF * k.w('y')) / 100, 0)} €` },
  { id: 'y', name: 'BIP', gut: 1, wert: (k) => k.w('y'), stand: (k) => `${zahl(BIP * (1 + k.w('y') / 100), 1)} Mrd. €`, aenderung: (k) => `${vz(k.w('y'), 2)} %` },
  { id: 'pC', name: 'Preisniveau', gut: -1, wert: (k) => k.w('pC'), stand: (k) => zahl(100 + k.w('pC'), 1), aenderung: (k) => `${vz(k.w('pC'), 2)} %` },
  { id: 'ydReal', name: 'Kaufkraft', gut: 1, wert: (k) => k.w('ydReal'), stand: (k) => zahl(100 + k.w('ydReal'), 1), aenderung: (k) => `${vz(k.w('ydReal'), 2)} %` },
  { id: 'e', name: 'Beschäftigte', gut: 1, wert: (k) => k.w('e'), stand: (k) => `${zahl(kal.arbeit.erwerbstaetige * (1 + k.w('e') / 100), 2)} Mio.`, aenderung: (k) => vz(Math.round((kal.arbeit.erwerbstaetige * 1e4 * k.w('e')) / 1000) * 1000, 0) },
  { id: 'u', name: 'Arbeitslosenquote', gut: -1, wert: (k) => k.w('u'), stand: (k) => `${zahl(kal.arbeit.quote + k.w('u'), 1)} %`, aenderung: (k) => `${vz(k.w('u'), 2)} Pkt.` },
  { id: 'w', name: 'Löhne', gut: 1, wert: (k) => k.w('w'), stand: (k) => zahl(100 + k.w('w'), 1), aenderung: (k) => `${vz(k.w('w'), 2)} %` },
  { id: 'saldo', name: 'Budgetsaldo', gut: 1, wert: (k) => k.w('saldo'), stand: (k) => `${vz(k.w('saldo'), 1)} Mrd. €`, aenderung: (k) => `${vz(k.w('saldo'), 1)} Mrd. €` },
]
export const kz = (id: string) => KENNZAHLEN.find((x) => x.id === id)!

export class Kern {
  s: Szenario = { ...structuredClone(LEER), hebel: { leitzins: 4 } }
  q = 11; qZiel = 11; spielt = false
  ziel?: Ergebnis; jetzt?: Ergebnis; einfluss?: Einfluss; band?: { unten: Record<string, number[]>; oben: Record<string, number[]> }
  bewegung = 0 // wie heftig sich gerade etwas ändert, 0 bis 1
  private bilder = new Set<() => void>(); private meldungen = new Set<() => void>(); private nachlauf = new Set<() => void>()
  private a: Worker; private b: Worker; private nr = 0; private laeuft = false; private offen = false; private uhr = 0; private laufZeit = 0
  private ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches
  bandGewuenscht = false
  private stand = 0; private eStand = -1; private bStand = -1
  /** Gehören Einflüsse und Band zu den Hebeln, wie sie jetzt stehen? */
  get frisch() { return this.eStand === this.stand }
  get bandFrisch() { return this.bStand === this.stand }
  constructor() {
    const url = URL.createObjectURL(new Blob([ARBEITER], { type: 'text/javascript' })), neu = () => { const w = new Worker(url); w.onmessage = (m) => this.antwort(m.data); return w }
    this.a = neu(); this.b = neu(); this.rechne()
  }
  private rechne() {
    if (this.laeuft) { this.offen = true; return }
    this.laeuft = true; this.offen = false; this.a.postMessage({ art: 'lauf', nr: ++this.nr, s: this.s })
    clearTimeout(this.uhr); this.uhr = window.setTimeout(() => this.tief(), 180)
  }
  private tief() { this.b.postMessage({ art: 'einfluss', nr: this.stand, s: this.s }); if (this.bandGewuenscht) this.fordereBand() }
  fordereBand() { this.bandGewuenscht = true; window.setTimeout(() => this.b.postMessage({ art: 'band', nr: this.stand, s: this.s }), 0) }
  private antwort(m: { art: string; nr: number; d: never }) {
    if (m.art === 'lauf') { this.laeuft = false; this.ziel = m.d; if (!this.jetzt) this.jetzt = structuredClone(this.ziel); this.starte(); if (this.offen) this.rechne() }
    if (m.art === 'einfluss') { this.einfluss = m.d; this.eStand = m.nr; this.nachlauf.forEach((f) => f()) }
    if (m.art === 'band') { this.band = m.d; this.bStand = m.nr; this.nachlauf.forEach((f) => f()) }
  }
  private an = false; private vorher = 0
  private starte() { if (!this.an) { this.an = true; this.vorher = performance.now(); requestAnimationFrame(this.schritt) } }
  private schritt = (t: number) => {
    const dt = Math.min(0.05, (t - this.vorher) / 1000); this.vorher = t
    if (this.spielt) { this.qZiel = Math.min(N - 1, this.qZiel + dt * 5); if (this.qZiel >= N - 1) { this.spielt = false; this.melde() } }
    const f = this.ruhig ? 1 : 1 - Math.exp(-dt * 11); let rest = 0
    const zieh = (a: number[], b: number[]) => { for (let i = 0; i < a.length; i++) { const d = b[i] - a[i]; a[i] = Math.abs(d) < 1e-5 ? b[i] : a[i] + d * f; rest = Math.max(rest, Math.abs(d)) } }
    const tief = (a: unknown, b: unknown) => { if (Array.isArray(a) && typeof a[0] === 'number') zieh(a as number[], b as number[]); else if (a && typeof a === 'object') for (const k of Object.keys(a)) tief((a as never)[k], (b as never)[k]) }
    if (this.jetzt && this.ziel) tief(this.jetzt, this.ziel)
    const dq = this.qZiel - this.q; this.q = Math.abs(dq) < 0.004 ? this.qZiel : this.q + dq * (this.spielt ? 1 : f); rest = Math.max(rest, Math.abs(dq))
    this.bewegung += (Math.min(1, rest * 1.5 + (this.spielt ? 0.5 : 0)) - this.bewegung) * 0.2
    this.bilder.forEach((g) => g())
    if (rest > 0.002 || this.spielt || this.bewegung > 0.01) requestAnimationFrame(this.schritt); else { this.an = false; this.bewegung = 0 }
  }
  /** Wert einer Reihe im gewählten Quartal, zwischen Quartalen gemittelt. */
  bei(r: number[] | undefined, q = this.q) { if (!r) return 0; const i = Math.max(0, Math.min(N - 1, Math.floor(q))), j = Math.min(N - 1, i + 1); return r[i] + (r[j] - r[i]) * (q - i) }
  w(id: string, q = this.q) { return this.bei(this.jetzt?.reihen[id], q) }
  r(id: string): number[] { return this.jetzt?.reihen[id] ?? new Array(N).fill(0) }
  /** Beitrag des Rades von zu nach im gewählten Quartal. */
  durchgriff(von: string, nach: string) { return this.bei(this.einfluss?.einfluss[von]?.[nach]) }
  wert(id: string) { return (this.s.hebel as Record<string, number>)[id] ?? hebel[id].basis }
  setze(id: string, w: number) {
    const h = hebel[id]; w = Math.max(h.min, Math.min(h.max, w)); const alt = this.s.hebel as Record<string, number>
    if (Math.abs(w - h.basis) < h.schritt * 0.4) { delete alt[id]; delete (this.s.dauer as Record<string, number>)[id] } else alt[id] = +w.toFixed(4)
    this.stand++; this.melde(); this.rechne()
  }
  dauer(id: string, d?: number) { const x = this.s.dauer as Record<string, number>; if (d) x[id] = d; else delete x[id]; this.stand++; this.melde(); this.rechne() }
  lade(x: Partial<Szenario>) { this.s = { ...structuredClone(LEER), ...structuredClone(x) }; this.stand++; this.melde(); this.rechne() }
  zeit(q: number) { this.spielt = false; this.qZiel = Math.max(0, Math.min(N - 1, q)); this.melde(); this.starte() }
  spiele() { this.spielt = !this.spielt; if (this.spielt && this.qZiel >= N - 1) this.q = this.qZiel = 0; this.melde(); this.starte() }
  aktiv() { return Object.keys(this.s.hebel) }
  /** f läuft bei jedem Bild, solange sich Werte bewegen. */
  bild(f: () => void) { this.bilder.add(f); if (this.jetzt) f(); return () => { this.bilder.delete(f) } }
  /** f läuft, wenn Hebel oder Zeit gestellt werden. */
  melder(f: () => void) { this.meldungen.add(f); f(); return () => { this.meldungen.delete(f) } }
  /** f läuft, wenn Einflüsse oder Bänder fertig gerechnet sind. */
  spaeter(f: () => void) { this.nachlauf.add(f); if (this.einfluss) f(); return () => { this.nachlauf.delete(f) } }
  private melde() { this.meldungen.forEach((f) => f()) }
  neuZeichnen() { this.starte() }
}

// ------------------------------------------------------------ Bausteine
export function el<T extends HTMLElement = HTMLElement>(html: string): T { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T }
export const svgEl = (html: string) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = html; return g.firstElementChild as SVGElement }
export type Aufraeumer = (() => void)[]
const DAUERN: [string, number][] = [['dauerhaft', 0], ['1 Jahr', 4], ['2 Jahre', 8], ['3 Jahre', 12], ['5 Jahre', 20]]
/** Ein vollständiger Regler: Name, Wert, Schiene mit Marke des geltenden Rechts, Dauer. */
export function regler(k: Kern, id: string, weg: Aufraeumer, hilfe = false): HTMLElement {
  const h = hebel[id], b = (h.basis - h.min) / (h.max - h.min)
  const e = el(`<div class="rg" data-hebel="${id}"><div class="rg-kopf"><label for="r-${id}">${esc(h.name)}</label><output></output></div>
<div class="rg-bahn" style="--b:${b}"><i></i><input id="r-${id}" type="range" min="${h.min}" max="${h.max}" step="any" aria-label="${esc(h.name)}"></div>
${hilfe ? `<p class="rg-hilfe">${esc(h.erklaerung)}</p>` : ''}<div class="rg-fuss" hidden>${h.dauerWaehlbar ? `<select aria-label="Dauer">${DAUERN.map(([n, d]) => `<option value="${d}">${n}</option>`).join('')}</select>` : ''}<button type="button" class="rg-weg">zurück auf ${esc(hebelText(id, h.basis))}</button></div></div>`)
  const inp = e.querySelector('input')!, o = e.querySelector('output')!, f = e.querySelector<HTMLElement>('.rg-fuss')!, bahn = e.querySelector<HTMLElement>('.rg-bahn')!, sel = e.querySelector('select')
  const runde = (x: number) => { const s = h.min + Math.round((x - h.min) / h.schritt) * h.schritt; return Math.abs(x - h.basis) < h.schritt * 0.75 ? h.basis : s }
  inp.addEventListener('input', () => k.setze(id, runde(+inp.value)))
  inp.addEventListener('keydown', (ev) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[ev.key]; if (d) { ev.preventDefault(); const v = k.wert(id), z = v + d * h.schritt; k.setze(id, (v - h.basis) * (z - h.basis) < 0 ? h.basis : z) } })
  sel?.addEventListener('change', () => k.dauer(id, +sel.value))
  e.querySelector('.rg-weg')!.addEventListener('click', () => { k.setze(id, h.basis); inp.focus() })
  weg.push(k.melder(() => {
    const v = k.wert(id), an = id in k.s.hebel, p = (v - h.min) / (h.max - h.min)
    if (Math.abs(+inp.value - v) > 1e-9) inp.value = String(v)
    inp.setAttribute('aria-valuetext', hebelText(id, v)); o.textContent = hebelText(id, v); f.hidden = !an; e.classList.toggle('an', an); bahn.style.setProperty('--p', String(p)); bahn.style.setProperty('--von', String(Math.min(b, p))); bahn.style.setProperty('--bis', String(Math.max(b, p)))
    if (sel) sel.value = String((k.s.dauer as Record<string, number>)[id] ?? 0)
  }))
  return e
}
/** Alle Hebel nach Gruppen, aufklappbar. Geänderte Gruppen zeigen ihre Zahl. */
export function hebelliste(k: Kern, weg: Aufraeumer, offen = ['Geldpolitik'], hilfe = false): HTMLElement {
  const w = el('<div class="hl"></div>')
  for (const g of hebelGruppen) {
    const ids = hebelIds.filter((i) => hebel[i].bereich === g), d = el<HTMLDetailsElement>(`<details class="hg"${offen.includes(g) ? ' open' : ''}><summary><span>${g}</span><b></b><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></summary></details>`)
    for (const i of ids) d.append(regler(k, i, weg, hilfe)); w.append(d)
    const b = d.querySelector('b')!; weg.push(k.melder(() => { const n = ids.filter((i) => i in k.s.hebel).length; b.textContent = n ? `${n} gestellt` : ''; if (n && !d.dataset.schon) { d.open = true; d.dataset.schon = '1' } }))
  }
  return w
}
/** Zeitachse über zehn Jahre mit Abspielknopf. */
export function zeitregler(k: Kern, weg: Aufraeumer): HTMLElement {
  const e = el(`<div class="zr"><button type="button" class="zr-spiel" aria-label="Zehn Jahre abspielen"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg></button><div class="zr-bahn"><input type="range" min="0" max="39" step="1" aria-label="Zeitpunkt"><div class="zr-jahre" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div></div><output></output></div>`)
  const i = e.querySelector('input')!, o = e.querySelector('output')!, p = e.querySelector('path')!, b = e.querySelector('button')!
  i.addEventListener('input', () => k.zeit(+i.value)); b.addEventListener('click', () => k.spiele())
  const m = () => { i.value = String(Math.round(k.q)); o.textContent = jahrText(k.q); i.setAttribute('aria-valuetext', jahrText(k.q)); e.style.setProperty('--t', String(k.q / 39)) }
  weg.push(k.bild(m), k.melder(() => { p.setAttribute('d', k.spielt ? 'M4 2.5h3v11H4zM9.5 2.5h3v11h-3z' : 'M4 2.5v11l9-5.5z'); b.setAttribute('aria-label', k.spielt ? 'Anhalten' : 'Zehn Jahre abspielen') }))
  return e
}
/** Pfad einer Zeitreihe in einem Rechteck; 0 liegt auf y0. */
export const pfad = (r: number[], x: (q: number) => number, y: (v: number) => number) => r.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
export const grenze = (...r: number[][]) => Math.max(1e-6, ...r.flat().map(Math.abs))
export interface Entwurf { id: string; name: string; satz: string; stark: string; schwach: string; grund: string; mount(w: HTMLElement, k: Kern): () => void; css: string }
/** Erstes Quartal, in dem die Hälfte des größten Ausschlags erreicht ist. */
export const ankunft = (r: number[]) => { const m = Math.max(...r.map(Math.abs)); return m < 1e-3 ? -1 : r.findIndex((x) => Math.abs(x) >= m / 2) }
export const mische = (a: string, b: string, t: number) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); t = Math.max(0, Math.min(1, t)); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}` }
