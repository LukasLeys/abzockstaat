import kal from '../modell/kalibrierung.json' with { type: 'json' }
import { branchenwerte, kanaele, kaufkraft, reihe, REIHEN, typwerte, zweckwerte, type Band } from '../modell/ausgabe.ts'
import { ANZAHL_GLEICHUNGEN, bilanz, buchung, GLEICHUNGEN, NG, rechne, SEKTOREN, SEKTORNAMEN, SKALA, steuern, VOR, type Ergebnis } from '../modell/modell.ts'
import { PARAMETER, QUELLEN, type Parameter, type ParamName, type Werte } from '../modell/parameter.ts'
import { HEBEL, LEER, type Hebel, type HebelName, type Szenario } from '../modell/szenario.ts'
import { RAEDER, VERBINDUNGEN, VERBINDUNGEN_KLEIN, zahnkranz } from './raeder.ts'
import { dekodieren, kodieren } from './teilen.ts'

declare const PRIVAT: boolean
declare const ARBEITER: string
declare const BERICHT: {
  bundesbank: { name: string; zeilen: { groesse: string; soll: number; ist: number }[] }[]
  empirie: { name: string; ist: number; band: [number, number]; einheit: string; trifft: boolean; anmerkung: string }[]
}

// ---------------------------------------------------------------- Helfer
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const nf = (n: number, min = n) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: n, minimumFractionDigits: min })
/** Zahl mit Vorzeichen; Werte, die auf null runden, stehen ohne Vorzeichen. */
function vz(x: number, stellen?: number): string {
  const n = stellen ?? (Math.abs(x) >= 10 ? 1 : 2), g = Math.abs(x) < 0.5 * 10 ** -n ? 0 : x
  return (g > 0 ? '+' : g < 0 ? '−' : '') + nf(n).format(Math.abs(g))
}
const einheit = (x: number, e: string) => `${vz(x, e === 'Mrd. €' ? 0 : undefined)} ${e}`
const hebelListe = Object.entries(HEBEL) as [HebelName, Hebel][]
const sichtbar = hebelListe.filter(([, h]) => PRIVAT || !h.extern)
const parameter = Object.entries(PARAMETER) as [ParamName, Parameter][]
interface Reihenangabe { id: string; name: string; einheit: '%' | 'Pkt.' | 'Mrd. €'; gruppe: string; werte?: number[] }
const REIHE: Record<string, Reihenangabe> = Object.fromEntries(REIHEN.map((r) => [r.id, r]))
const speicher = {
  lies<T>(k: string, sonst: T): T { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? sonst } catch { return sonst } },
  schreib(k: string, w: unknown) { try { localStorage.setItem(k, JSON.stringify(w)) } catch { /* Speicher gesperrt */ } },
}

// ---------------------------------------------------------------- Zustand
let szenario: Szenario = dekodieren(location.hash.slice(1), PRIVAT)
let eigene: Partial<Werte> = {}
let quartal = 11
let lauf: Ergebnis = rechne()
let band: Band | null = null
let branchenmass: 'produktion' | 'stellen' | 'preis' | 'lohn' = 'produktion'
let zusatz = 'hauspreis'
interface Gespeichert { name: string; szenario: Szenario; parameter: Partial<Werte> }
let vergleich: { name: string; lauf: Ergebnis } | null = null
const leer = () => Object.keys(szenario.hebel).length === 0

const BEISPIELE: [string, Partial<Szenario>][] = [
  ['Leitzins auf 4 %', { hebel: { leitzins: 4 } }],
  ['Mindestlohn 15 €', { hebel: { mindestlohn: 15 } }],
  ['Mehrwertsteuer 16 % für ein halbes Jahr', { hebel: { mwst: 16, mwstErm: 5 }, dauer: { mwst: 2, mwstErm: 2 } }],
  ['Grundfreibetrag 15.000 €', { hebel: { grundfreibetrag: 15000 } }],
  ['Rentenbeitrag 21 %', { hebel: { rente: 21 } }],
  ['1 % des BIP mehr öffentliche Investitionen', { hebel: { staatsinvest: 1 } }],
  ['Spitzensteuersatz 49 %', { hebel: { spitzensatz: 49, reichensatz: 49 } }],
  ...(PRIVAT ? [['Energiepreise verdoppelt', { hebel: { energiepreis: 100 }, dauer: { energiepreis: 8 } }], ['Weltnachfrage −10 %', { hebel: { weltnachfrage: -10 } }]] as [string, Partial<Szenario>][] : []),
]

// ---------------------------------------------------------------- Hebel
const wertText = (h: Hebel, w: number) => {
  const st = h.schritt >= 1 ? 0 : Number.isInteger(+(h.schritt * 10).toFixed(6)) && Number.isInteger(+(h.basis * 10).toFixed(6)) ? 1 : 2
  const t = h.einheit === '€/Std.' ? nf(2).format(w) : nf(st, h.einheit === '%' ? 0 : st).format(w)
  return `${h.basis === 0 && w > 0 ? '+' : ''}${t} ${h.einheit}`.replace('-', '−')
}
const DAUERN = [[0, 'dauerhaft'], [2, 'für ein halbes Jahr'], [4, 'für ein Jahr'], [8, 'für zwei Jahre'], [20, 'für fünf Jahre']] as const
function baueHebel() {
  const offen = new Set(['Geldpolitik', 'Arbeit', 'Verbrauch', ...sichtbar.filter(([k]) => szenario.hebel[k] !== undefined).map(([, h]) => h.bereich)])
  if (matchMedia('(max-width:900px)').matches) { offen.delete('Arbeit'); offen.delete('Verbrauch') }
  const bereiche = [...new Set(sichtbar.map(([, h]) => h.bereich))]
  $('#hebel').innerHTML = `<div class="oben"><button type="button" id="zurueck">Zurücksetzen</button><button type="button" id="teilen">Link kopieren</button></div>` +
    bereiche.map((b) => `<details ${offen.has(b) ? 'open' : ''} data-b="${b}"><summary>${b}<b></b></summary>${sichtbar.filter(([, h]) => h.bereich === b).map(([k, h]) => `
      <div class="regler" data-k="${k}"><div class="z"><label for="h-${k}">${h.name}</label><output for="h-${k}"></output></div>
      <input type="range" id="h-${k}" min="${h.min}" max="${h.max}" step="${h.schritt}" aria-describedby="e-${k}">
      <small id="e-${k}">${h.erklaerung}</small><small class="warn" hidden>Weit weg vom Bekannten. Hier sind die Zahlen nur grob.</small>
      ${h.dauerWaehlbar ? `<select aria-label="Dauer: ${h.name}" data-dauer="${k}" hidden>${DAUERN.map(([q, t]) => `<option value="${q}">${t}</option>`).join('')}</select>` : ''}</div>`).join('')}</details>`).join('') +
    `<fieldset><legend>Wer bezahlt?</legend>${([['schulden', 'Schulden'], ['est', 'Höhere oder niedrigere Einkommensteuer'], ['mwst', 'Höhere oder niedrigere Mehrwertsteuer'], ['kuerzung', 'Weniger oder mehr Staatsausgaben']] as const).map(([w, t]) => `<label><input type="radio" name="fin" id="f-${w}" value="${w}">${t}</label>`).join('')}</fieldset>
    <fieldset><legend>Spielregeln</legend>
      <label><input type="checkbox" id="r-sv">Sozialkassen gleichen über Beiträge aus, nicht über den Bund</label>
      <label><input type="checkbox" id="r-zins">EZB reagiert auf Deutschland</label>
      <label><input type="checkbox" id="r-rad">Steuertarif steigt mit den Preisen</label></fieldset>`
  for (const [k] of sichtbar) $<HTMLInputElement>(`#h-${k}`).addEventListener('input', (e) => {
    const w = +(e.target as HTMLInputElement).value
    if (Math.abs(w - HEBEL[k].basis) < 1e-9 || Math.abs(w - HEBEL[k].basis) < HEBEL[k].schritt * 0.4) { delete szenario.hebel[k]; delete szenario.dauer[k] } else szenario.hebel[k] = w
    aendern()
  })
  document.querySelectorAll<HTMLSelectElement>('[data-dauer]').forEach((s) => s.addEventListener('change', () => { const k = s.dataset.dauer as HebelName; if (+s.value) szenario.dauer[k] = +s.value; else delete szenario.dauer[k]; aendern() }))
  document.querySelectorAll<HTMLInputElement>('[name=fin]').forEach((i) => i.addEventListener('change', () => { szenario.finanzierung = i.value as Szenario['finanzierung']; aendern() }))
  $('#r-sv').addEventListener('change', (e) => { szenario.sozialversicherung = (e.target as HTMLInputElement).checked ? 'beitrag' : 'zuschuss'; aendern() })
  $('#r-zins').addEventListener('change', (e) => { szenario.zinsregel = (e.target as HTMLInputElement).checked; aendern() })
  $('#r-rad').addEventListener('change', (e) => { szenario.tarifAufRaedern = (e.target as HTMLInputElement).checked; aendern() })
  $('#zurueck').addEventListener('click', () => { szenario = { ...LEER, hebel: {}, dauer: {} }; aendern() })
  $('#teilen').addEventListener('click', async (e) => {
    const k = e.target as HTMLElement
    try { await navigator.clipboard.writeText(`${location.href.split('#')[0]}#${kodieren(szenario)}`); k.textContent = 'Kopiert' } catch { k.textContent = 'Siehe Adresszeile' }
    setTimeout(() => (k.textContent = 'Link kopieren'), 2000)
  })
}
function zeigeHebel() {
  for (const [k, h] of sichtbar) {
    const w = szenario.hebel[k] ?? h.basis, r = $(`.regler[data-k="${k}"]`), neu = szenario.hebel[k] !== undefined
    r.classList.toggle('neu', neu)
    const i = $<HTMLInputElement>(`#h-${k}`); if (+i.value !== w) i.value = String(w)
    i.setAttribute('aria-valuetext', wertText(h, w))
    r.querySelector('output')!.textContent = wertText(h, w)
    ;(r.querySelector('.warn') as HTMLElement).hidden = !neu || (w - h.basis) / ((w > h.basis ? h.max : h.min) - h.basis) < 0.6
    const d = r.querySelector('select'); if (d) { d.hidden = !neu; d.value = String(szenario.dauer[k] ?? 0) }
  }
  document.querySelectorAll<HTMLElement>('#hebel details').forEach((d) => { const n = sichtbar.filter(([k, h]) => h.bereich === d.dataset.b && szenario.hebel[k] !== undefined).length; d.querySelector('b')!.textContent = n ? `${n} geändert` : '' })
  $<HTMLInputElement>(`#f-${szenario.finanzierung}`).checked = true
  $<HTMLInputElement>('#r-sv').checked = szenario.sozialversicherung === 'beitrag'
  $<HTMLInputElement>('#r-zins').checked = szenario.zinsregel
  $<HTMLInputElement>('#r-rad').checked = szenario.tarifAufRaedern
}

// ---------------------------------------------------------------- Rechnung
let geplant = 0, arbeiter: Worker | null = null, bandUhr = 0, kanalUhr = 0
function aendern() { zeigeHebel(); if (!geplant) geplant = requestAnimationFrame(() => { geplant = 0; neuRechnen() }) }
function neuRechnen() {
  lauf = rechne(szenario, eigene)
  band = null
  const k = kodieren(szenario)
  try { history.replaceState(null, '', k ? `#${k}` : location.pathname + location.search) } catch { /* eingebettete Ansicht */ }
  allesZeigen()
  arbeiter?.terminate(); arbeiter = null
  clearTimeout(bandUhr); clearTimeout(kanalUhr)
  $('#kanaele').innerHTML = leer() ? '' : '<h3>Über welche Kanäle wirkt es auf das BIP?</h3><p class="klein">Wird gerechnet …</p>'
  if (leer()) { $('#bandstand').textContent = ''; return }
  $('#bandstand').textContent = 'Unsicherheitsband wird gerechnet …'
  bandUhr = window.setTimeout(rechneBand, 450)
  kanalUhr = window.setTimeout(zeigeKanaele, 350)
}
function rechneBand() {
  try { arbeiter = new Worker(URL.createObjectURL(new Blob([ARBEITER], { type: 'text/javascript' }))) } catch { $('#bandstand').textContent = 'Dieser Browser kann das Unsicherheitsband nicht rechnen.'; return }
  arbeiter.onerror = () => { $('#bandstand').textContent = 'Das Unsicherheitsband konnte nicht gerechnet werden.' }
  arbeiter.onmessage = (m) => {
    if (m.data.stand) { $('#bandstand').textContent = `Unsicherheitsband wird gerechnet: ${Math.round(100 * m.data.stand)} %`; return }
    band = m.data.band as Band
    $('#bandstand').textContent = `Das helle Band zeigt, wo 8 von 10 Rechnungen liegen, wenn alle Annahmen zufällig innerhalb ihrer belegten Grenzen schwanken (${band.laeufe} Läufe${band.verworfen ? `, ${band.verworfen} verworfen` : ''}). Fehler im Aufbau des Modells zeigt es nicht.`
    zeigeKurven()
  }
  arbeiter.postMessage({ szenario, parameter: eigene })
}
const wert = (id: string, z = lauf, q = quartal) => reihe(z, id)[q]

// ---------------------------------------------------------------- Räderwerk
const winkel: Record<string, number> = {}
const klein = () => $('#werk').clientWidth < 620
function zeigeRaeder() {
  const kl = klein(), liste = kl ? RAEDER.filter((r) => r.mx) : RAEDER, verb = kl ? VERBINDUNGEN_KLEIN : VERBINDUNGEN
  const ort = Object.fromEntries(liste.map((r) => [r.id, [kl ? r.mx! : r.x, kl ? r.my! : r.y]]))
  const svg = $<SVGSVGElement>('#raeder')
  svg.setAttribute('viewBox', kl ? '0 0 372 590' : '0 0 980 610')
  const groesse: Record<string, number> = {}, w: Record<string, number> = {}
  for (const r of liste) { const a = reihe(lauf, r.id); w[r.id] = a[quartal]; const s = Math.abs(a[quartal]) / r.skala; groesse[r.id] = (kl ? 25 : 29) + (kl ? 16 : 25) * (s / (0.7 + s))
    let d = 0; for (let q = 0; q <= quartal; q++) d += Math.max(-1.5, Math.min(1.5, a[q] / r.skala)); winkel[r.id] = d * 28 }
  svg.innerHTML = `<defs>${['ruhe', 'steigt', 'faellt'].map((f) => `<marker id="p-${f}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--${f})"/></marker>`).join('')}</defs>` +
    verb.map(([a, b]) => {
      const [x1, y1] = ort[a], [x2, y2] = ort[b], l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l
      const s = Math.min(1, Math.abs(w[a]) / RAEDER.find((r) => r.id === a)!.skala), art = Math.abs(w[a]) < 0.005 ? 'ruhe' : w[a] > 0 ? 'steigt' : 'faellt'
      const ende = groesse[b] + (uy < -0.75 ? 26 : 6) // von unten kommend vor der Beschriftung enden
      const p = `M${(x1 + ux * (groesse[a] + 3)).toFixed(1)} ${(y1 + uy * (groesse[a] + 3)).toFixed(1)}L${(x2 - ux * ende).toFixed(1)} ${(y2 - uy * ende).toFixed(1)}`
      const na = liste.find((r) => r.id === a)!.name, nb = liste.find((r) => r.id === b)!.name
      return `<g class="verb" tabindex="0" role="button" data-v="${a}|${b}" aria-label="Verbindung ${na} zu ${nb}"><path d="${p}" stroke="transparent" stroke-width="22"/><path class="strich" d="${p}" stroke="var(--${art})" stroke-width="${(1.5 + 4 * s).toFixed(1)}" marker-end="url(#p-${art})"/></g>`
    }).join('') +
    liste.map((r) => {
      const [x, y] = ort[r.id], g = groesse[r.id], v = w[r.id], s = Math.min(1, Math.abs(v) / r.skala), ruht = Math.abs(v) < 0.005
      const f = ruht ? 'var(--bg)' : `color-mix(in oklab,var(--${v > 0 ? 'steigt' : 'faellt'}) ${Math.round(12 + 38 * s)}%,var(--bg))`
      const e = REIHE[r.id]?.einheit ?? '%'
      return `<g class="rad" tabindex="0" role="button" data-id="${r.id}" transform="translate(${x} ${y})" aria-label="${r.name}: ${einheit(v, e)}"><g transform="rotate(${winkel[r.id].toFixed(1)})"><path class="kern" d="${zahnkranz(g)}" fill="${f}" stroke="var(--${ruht ? 'ruhe' : v > 0 ? 'steigt' : 'faellt'})" stroke-width="2" stroke-linejoin="round"/></g>
      <text class="wert" y="${kl ? 5 : 6}" font-size="${kl ? 14 : 17}">${ruht ? '0' : vz(v, Math.abs(v) >= 10 ? 0 : 1) === '0,0' ? vz(v, 2) : vz(v, Math.abs(v) >= 10 ? 0 : 1)}</text><text y="${g + (kl ? 16 : 18)}" font-size="${kl ? 14 : 16}" style="paint-order:stroke;stroke:var(--bg);stroke-width:5px;font-weight:600">${r.name}</text></g>`
    }).join('')
  $('#zeittext').textContent = zeitText(quartal)
  $<HTMLInputElement>('#zeit').setAttribute('aria-valuetext', zeitText(quartal))
  $('#satz').textContent = satz()
  $('#leiste').innerHTML = ([['BIP', 'y'], ['Preise', 'pC'], ['Arbeitslose', 'u'], ['Kaufkraft', 'ydReal']] as const).map(([n, k]) => `<span>${n}<b>${vz(wert(k), Math.abs(wert(k)) < 0.095 ? 2 : 1)}</b></span>`).join('')
}
const zeitText = (q: number) => { const j = Math.floor((q + 1) / 4), r = (q + 1) % 4; return r === 0 ? `nach ${j} ${j === 1 ? 'Jahr' : 'Jahren'}` : j ? `nach ${j} ${j === 1 ? 'Jahr' : 'Jahren'}, ${3 * r} Monaten` : `nach ${3 * r} Monaten` }
const lage = (x: number, hoch: string, tief: string, stellen = 1) => `${nf(Math.abs(x) < 0.095 ? 2 : stellen).format(Math.abs(x))} % ${x > 0 ? hoch : tief}`
const mrd = (x: number) => x < 0.5 ? '' : `, das ${x < 1.5 ? 'ist 1 Milliarde' : `sind ${nf(0).format(x)} Milliarden`} Euro im Jahr`
function satz(): string {
  if (leer()) return 'Alles steht still: Die Wirtschaft läuft auf ihrem Basispfad. Drehen Sie an einem Hebel oder wählen Sie ein Beispiel.'
  const y = wert('y'), p = wert('pC'), e = lauf.v.e[quartal + VOR] * kal.arbeit.erwerbstaetige * 1000, k = wert('ydReal')
  const teile: string[] = []
  teile.push(Math.abs(y) < 0.005 ? 'bleibt die Wirtschaftsleistung fast unverändert' : `ist die Wirtschaftsleistung ${lage(y, 'höher', 'niedriger')} als ohne die Änderung${mrd(Math.abs(y / 100) * kal.bip.Y)}`)
  const s2 = Math.abs(p) < 0.005 ? 'Die Preise ändern sich kaum' : `Die Preise liegen ${lage(p, 'darüber', 'darunter')}`
  const s3 = Math.abs(k) < 0.005 ? 'die Kaufkraft bleibt gleich' : `die Kaufkraft ${lage(k, 'darüber', 'darunter')}`
  const t = Math.round(Math.abs(e) / 5) * 5
  const s4 = t < 5 ? 'Die Zahl der Beschäftigten bleibt praktisch gleich.' : `${nf(0).format(t)}.000 Menschen ${e > 0 ? 'mehr' : 'weniger'} haben Arbeit.`
  const zt = quartal % 4 === 3 ? `Nach ${['einem Jahr', 'zwei Jahren', 'drei Jahren', 'vier Jahren', 'fünf Jahren', 'sechs Jahren', 'sieben Jahren', 'acht Jahren', 'neun Jahren', 'zehn Jahren'][(quartal - 3) / 4]}` : `Nach ${3 * (quartal + 1)} Monaten`
  return `${zt} ${teile[0]}. ${s2}, ${s3}. ${s4}`
}

// ---------------------------------------------------------------- Kurven
function kurve(id: string, breite: number): string {
  const r = REIHE[id] ?? gleichungsreihe(id), a = r.werte ?? reihe(lauf, id), h = 130, l = 4, re = 44, o = 10, u = 22
  const b = band && band.unten[id] ? band : null, v = vergleich && !r.werte ? reihe(vergleich.lauf, id) : null
  const alle = [0, ...a, ...(b ? [...b.unten[id], ...b.oben[id]] : []), ...(v ?? [])]
  let min = Math.min(...alle), max = Math.max(...alle)
  const spanne = Math.max(max - min, r.einheit === 'Mrd. €' ? 2 : 0.1); if (max - min < spanne) { const m = (max + min) / 2; min = m - spanne / 2; max = m + spanne / 2 }
  const X = (q: number) => l + ((breite - l - re) * q) / 39, Y = (w: number) => o + ((h - o - u) * (max - w)) / (max - min)
  const linie = (w: number[]) => w.map((x, q) => `${q ? 'L' : 'M'}${X(q).toFixed(1)} ${Y(x).toFixed(1)}`).join('')
  const farbe = 'var(--ink)', st = r.einheit === 'Mrd. €' ? 0 : spanne < 1 ? 2 : 1
  const marken = [max, min].filter((m) => Math.abs(Y(m) - Y(0)) > 16)
  return `<div class="kurve" data-kurve="${id}"><div class="z"><h3>${esc(r.name)}</h3><b>${einheit(a[quartal], r.einheit)}</b></div>
  <svg viewBox="0 0 ${breite} ${h}" role="img" aria-label="${esc(r.name)}: nach einem Jahr ${einheit(a[3], r.einheit)}, nach drei Jahren ${einheit(a[11], r.einheit)}, nach zehn Jahren ${einheit(a[39], r.einheit)}">
  <line x1="${l}" x2="${breite - re}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ruhe)"/>
  ${b ? `<path d="${linie(b.oben[id])}${[...b.unten[id]].reverse().map((x, i) => `L${X(39 - i).toFixed(1)} ${Y(x).toFixed(1)}`).join('')}Z" fill="var(--steigt)" opacity=".18"/>` : ''}
  ${v ? `<path d="${linie(v)}" fill="none" stroke="var(--leise)" stroke-width="2" stroke-dasharray="5 4"/>` : ''}
  <path d="${linie(a)}" fill="none" stroke="${farbe}" stroke-width="2"/><line x1="${X(quartal)}" x2="${X(quartal)}" y1="${o}" y2="${h - u}" stroke="var(--linie)"/>
  <circle cx="${X(quartal)}" cy="${Y(a[quartal])}" r="4.5" fill="${farbe}" stroke="var(--bg)" stroke-width="2"/>
  <text x="${breite - re + 6}" y="${Y(0) + 4}">0</text>${marken.map((m) => `<text x="${breite - re + 6}" y="${Y(m) + 4}">${vz(m, st)}</text>`).join('')}
  <text x="${l}" y="${h - 4}">Jahr 1</text><text x="${(breite - re) / 2}" y="${h - 4}" text-anchor="middle">5</text><text x="${breite - re}" y="${h - 4}" text-anchor="end">10</text></svg>
  <small>${b ? `Band jetzt: ${vz(b.unten[id][quartal], st || undefined)} bis ${vz(b.oben[id][quartal], st || undefined)}` : ''}</small></div>`
}
/** Zeitreihe einer Gleichung, die nicht zu den Hauptgrößen gehört; bei mehreren Gruppen das einfache Mittel. */
function gleichungsreihe(id: string): Reihenangabe {
  const g = GLEICHUNGEN.find((x) => x.id === id)!, f = g.einheit === 'mrd' ? 1 : 100
  const r = 'n' in g ? lauf.vek[id] : [lauf.v[id]]
  return { id, name: g.name, einheit: g.einheit === 'prozent' ? '%' : g.einheit === 'mrd' ? 'Mrd. €' : 'Pkt.', gruppe: g.block, werte: Array.from({ length: 40 }, (_, q) => (f * r.reduce((s, x) => s + x[q + VOR], 0)) / (g.einheit === 'mrd' ? 1 : r.length)) }
}
function zeigeKurven() {
  const platz = $('#kurven').clientWidth, spalten = Math.max(1, Math.floor((platz + 28) / 298)) // wie im Raster des Stylesheets
  const breit = Math.floor((platz - 28 * (spalten - 1)) / spalten)
  $('#kurven').innerHTML = ['y', 'pC', 'u', 'nettoReal', 'schuldenquote', zusatz].map((id) => kurve(id, breit)).join('')
}
function zeigeTabelle() {
  if (!$<HTMLDetailsElement>('#tabelle').open) return
  const j = [1, 2, 3, 5, 7, 10]
  $('#wertetafel').innerHTML = `<table><thead><tr><th>Abweichung vom Basispfad</th>${j.map((x) => `<th>Jahr ${x}</th>`).join('')}</tr></thead><tbody>${REIHEN.map((r) => { const a = reihe(lauf, r.id); return `<tr><td>${r.name}, ${r.einheit}</td>${j.map((x) => `<td>${vz(a[4 * x - 1], r.einheit === 'Mrd. €' ? 1 : 2)}</td>`).join('')}</tr>` }).join('')}</tbody></table>`
}
/** Räderwerk als PNG: Farben auflösen, weil ein losgelöstes SVG die Seitenstile nicht kennt. */
async function bildSpeichern() {
  const svg = $<SVGSVGElement>('#raeder'), k = svg.cloneNode(true) as SVGSVGElement, probe = document.createElement('i')
  document.body.append(probe)
  const farbe = (c: string) => { probe.style.color = c; return getComputedStyle(probe).color }
  const alle = k.querySelectorAll<SVGElement>('*'), vorlage = svg.querySelectorAll<SVGElement>('*')
  alle.forEach((e, i) => { const s = getComputedStyle(vorlage[i]); for (const a of ['fill', 'stroke']) if (e.getAttribute(a)?.includes('var(')) e.setAttribute(a, farbe(e.getAttribute(a)!)); if (e.tagName === 'text') e.setAttribute('style', `font-family:sans-serif;text-anchor:middle;font-weight:${s.fontWeight};fill:${s.fill};paint-order:stroke;stroke:${s.stroke};stroke-width:${s.strokeWidth}`) })
  probe.remove()
  const { width: b, height: h } = svg.viewBox.baseVal
  k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', String(b)); k.setAttribute('height', String(h))
  const bild = new Image(); bild.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k)); await bild.decode()
  const rand = 24, kopf = 64, l = document.createElement('canvas'), f = 2; l.width = (b + 2 * rand) * f; l.height = (h + kopf + 44) * f
  const c = l.getContext('2d')!, st = getComputedStyle(document.body); c.scale(f, f); c.fillStyle = st.backgroundColor; c.fillRect(0, 0, l.width, l.height)
  c.fillStyle = st.color; c.font = '700 20px Archivo, sans-serif'
  const t = hebelListe.filter(([x]) => szenario.hebel[x] !== undefined).map(([x, y]) => `${y.name} ${wertText(y, szenario.hebel[x]!)}${szenario.dauer[x] ? ` (${szenario.dauer[x]} Quartale)` : ''}`).join(', ') || 'Basispfad'
  c.fillText(`${t}, ${zeitText(quartal)}`, rand, 38, b)
  c.drawImage(bild, rand, kopf, b, h); c.font = '14px Archivo, sans-serif'
  c.fillText('Räderwerk, Modellrechnung für Deutschland. Abweichung vom Basispfad in % oder Prozentpunkten.', rand, h + kopf + 26, b)
  const a = document.createElement('a'); a.download = 'raederwerk.png'; a.href = l.toDataURL('image/png'); a.click()
}
function zeigehinweis(e: PointerEvent) {
  const k = (e.target as Element).closest?.('.kurve svg')
  document.querySelector('.hinweis')?.remove()
  if (!k) return
  const id = (k.parentElement as HTMLElement).dataset.kurve!, b = k.getBoundingClientRect(), r = REIHE[id] ?? gleichungsreihe(id)
  const q = Math.max(0, Math.min(39, Math.round((e.clientX - b.left - 4) / ((b.width - 48) / 39))))
  const d = document.createElement('div'); d.className = 'hinweis'; d.textContent = `${zeitText(q)}: ${einheit(r.werte?.[q] ?? reihe(lauf, id)[q], r.einheit)}`
  ;(k.closest('dialog') ?? document.body).append(d)
  d.style.left = `${Math.min(innerWidth - d.offsetWidth - 8, Math.max(8, e.clientX - d.offsetWidth / 2))}px`; d.style.top = `${b.top - 6}px`
}

// ---------------------------------------------------------------- Balken
function balken(zeilen: [string, number][], e: string, stellen?: number): string {
  const max = Math.max(0, ...zeilen.map((z) => z[1])), min = Math.min(0, ...zeilen.map((z) => z[1])), sp = Math.max(max - min, 1e-3), n = (-min / sp) * 100
  return zeilen.map(([name, w]) => `<div class="bz"><span>${esc(name)}</span><span class="feld" style="--null:${n}%"><i class="${w < 0 ? 'neg' : ''}" style="left:${w < 0 ? n - (-w / sp) * 100 : n}%;width:${((Math.abs(w) / sp) * 100).toFixed(2)}%"></i></span><span>${vz(w, stellen)} ${e}</span></div>`).join('')
}
const GRUPPENNAMEN = ['Ärmstes Zehntel', '2. Zehntel', '3. Zehntel', '4. Zehntel', '5. Zehntel', '6. Zehntel', '7. Zehntel', '8. Zehntel', '9. Zehntel', 'Obere 10 bis 1 %', 'Oberstes 1 %', 'Oberstes Promille']
const TYPNAMEN = ['Alleinstehende', 'Alleinerziehende', 'Paare ohne Kind', 'Paare mit Kindern', 'Rentnerhaushalte', 'Grundsicherung']
const MASSE = { produktion: ['Produktion', '%', undefined], stellen: ['Stellen', 'Tsd.', 1], preis: ['Preise', '%', undefined], lohn: ['Löhne', '%', undefined] } as const
function zeigeVerteilung() {
  $('#vtitel').textContent = `Wer gewinnt, wer verliert: ${zeitText(quartal)}`
  $('#zehntel').innerHTML = `<h3>Kaufkraft nach Einkommen</h3>${balken(kaufkraft(lauf, quartal).map((w, g) => [GRUPPENNAMEN[g], w]), '%', 2)}<p class="klein">Verfügbares Einkommen nach Steuern und Leistungen, bereinigt um die Preise des jeweiligen Warenkorbs. Der Gini-Koeffizient ändert sich um ${vz(wert('gini'), 2)} Punkte.</p>`
  $('#typen').innerHTML = `<h3>Kaufkraft nach Haushaltstyp</h3>${balken(typwerte(lauf, quartal).map((w, g) => [TYPNAMEN[g], w]), '%', 2)}<p class="klein">Ohne Zinserträge und Kreditzinsen. Jeder Typ fasst arme und reiche Haushalte zusammen.</p>`
}
function zeigeBranchen() {
  const [n, e, st] = MASSE[branchenmass]
  $('#branchenwahl').innerHTML = Object.entries(MASSE).map(([k, m]) => `<button type="button" data-m="${k}" aria-pressed="${k === branchenmass}">${m[0]}</button>`).join('')
  $('#branchenbalken').innerHTML = `<h3>${n} je Branche</h3>${balken(branchenwerte(lauf, quartal).map((b) => [b.name, b[branchenmass]]), e, st)}`
  $('#zweckbalken').innerHTML = `<h3>Was Verbraucher bezahlen</h3>${balken(zweckwerte(lauf, quartal).map((z) => [z.name, z.preis]), '%', 2)}<p class="klein">Verbraucherpreise nach Zweck, einschließlich Mehrwert- und Verbrauchsteuern.</p>`
}
function zeigeStaat() {
  const s = steuern(lauf, quartal + VOR), v = lauf.v, t = quartal + VOR, ein = Object.values(s).reduce((a, b) => a + b, 0)
  $('#steuern').innerHTML = `<h3>Einnahmen und Saldo, Mrd. Euro im Jahr</h3>${balken([['Einkommensteuer', s.est], ['Unternehmensteuern', s.unternehmen], ['Mehrwertsteuer', s.mwst], ['Verbrauchsteuern', s.verbrauch], ['Übrige Steuern', s.sonstige], ['Sozialbeiträge', s.beitraege], ['Ausgaben und Zinsen', ein - v.saldo[t]], ['Saldo', v.saldo[t]]], '', 1)}<p class="klein">Der Saldo ist Einnahmen minus Ausgaben, mit allen Rückwirkungen. Ein Minus heißt: mehr neue Schulden.</p>`
}
function zeigeKanaele() {
  const k = kanaele(szenario, eigene, 'y', quartal)
  $('#kanaele').innerHTML = `<h3>Über welche Kanäle wirkt es auf das BIP?</h3>${balken([...k.teile.map((t) => [t.name, t.beitrag] as [string, number]), ['Direkt und Wechselwirkung', k.rest]], '%', 2)}<p class="klein">Jeder Balken zeigt, wie viel fehlt, wenn dieses Rad stillsteht. Zusammen ergibt das ${vz(k.voll, 2)} %. Alles, was direkt oder nur im Zusammenspiel wirkt, steht in der letzten Zeile.</p>`
}

// ---------------------------------------------------------------- Karten
const karte = $<HTMLDialogElement>('#karte')
const gl = (id: string) => GLEICHUNGEN.find((g) => g.id === id)
const statusText = (p: Parameter) => `<span class="marke ${p.status === 'Annahme' ? 'a' : ''}">${p.status}</span>`
function zeigeKarte(inhalt: string) {
  karte.innerHTML = `<button type="button" class="zu" aria-label="Schließen">×</button>${inhalt}`
  karte.querySelector('.zu')!.addEventListener('click', () => karte.close())
  if (!karte.open) karte.showModal()
  karte.scrollTop = 0
}
const zahl = (x: number) => nf(3, 0).format(x).replace('-', '−')
function radKarte(id: string) {
  const g = gl(id); if (!g) return
  const nach = GLEICHUNGEN.filter((x) => x.von.includes(id))
  const knoepfe = (l: { id: string; name: string }[]) => `<div class="links">${l.map((x) => `<button type="button" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div>`
  zeigeKarte(`<h2 id="kartentitel">${esc(g.name)}</h2><p>${esc(g.erklaerung)}</p>${kurve(id, Math.min(640, innerWidth - 24) - 50)}
    <h3>So wird es gerechnet</h3><p class="formel">${esc(g.formel)}</p>
    ${id === 'w' ? '<p class="klein">Die Kurve zeigt den Durchschnittslohn, also einschließlich der Wirkung des Mindestlohns. Die Formel beschreibt die allgemeine Lohnentwicklung.</p>' : ''}
    ${g.param.length ? `<h3>Stellgrößen</h3><ul>${g.param.map((k) => { const p: Parameter = PARAMETER[k], q = p.quelle ? QUELLEN[p.quelle] : null; return `<li>${esc(p.name)}: <strong>${zahl(eigene[k] ?? p.wert)}</strong> ${esc(p.einheit ?? '')} (Band ${zahl(p.band[0])} bis ${zahl(p.band[1])}) ${statusText(p)}${q ? ` <a href="${q[1]}" target="_blank" rel="noopener">${esc(q[0])}</a>` : ''}</li>` }).join('')}</ul>` : ''}
    ${g.von.length ? `<h3>Wird angetrieben von</h3>${knoepfe(g.von.map((v) => gl(v)!))}` : ''}${nach.length ? `<h3>Treibt an</h3>${knoepfe(nach)}` : ''}`)
}
function verbindungsKarte(a: string, b: string) {
  const na = RAEDER.find((r) => r.id === a)!.name, nb = RAEDER.find((r) => r.id === b)!.name
  const ohne = rechne(szenario, eigene, { ohneBranchen: true, eingefroren: [a], genauigkeit: 1e-7 })
  const x = reihe(lauf, b), y = reihe(ohne, b), d = x.map((w, q) => w - y[q]), e = REIHE[b]?.einheit ?? '%'
  const i = d.reduce((m, w, q) => (Math.abs(w) > Math.abs(d[m]) ? q : m), 0), halb = d.findIndex((w) => Math.abs(w) >= Math.abs(d[i]) / 2)
  const still = leer() || Math.abs(d[i]) < 0.005
  zeigeKarte(`<h2 id="kartentitel">${na} → ${nb}</h2>${still ? `<p>In diesem Szenario überträgt die Verbindung keine messbare Kraft.</p>` : `
    <p>Stünde das Rad „${na}“ still, läge „${nb}“ ${zeitText(quartal)} bei ${einheit(y[quartal], e)} statt ${einheit(x[quartal], e)}.</p>
    <p>Stärkste Wirkung: ${einheit(d[i], e)}, ${zeitText(i)}. Die Hälfte davon ist ${zeitText(halb)} erreicht.</p>
    <p class="klein">Gezählt wird alles, was von „${na}“ ausgeht und „${nb}“ erreicht, auch über Umwege.</p>`}
    <div class="links"><button type="button" data-id="${a}">Mehr zu ${na}</button><button type="button" data-id="${b}">Mehr zu ${nb}</button></div>`)
}

// ---------------------------------------------------------------- Annahmen, Gleichungen, Prüfung
function baueAnnahmen() {
  const gruppen: [string, string[]][] = [['geprüft', []], ['entnommen', []], ['Annahme', []], ['kalibriert', []]]
  const n = (s: string) => parameter.filter(([, p]) => p.status === s).length
  $('#annahmen').innerHTML = `<h2>Annahmen ändern</h2><p class="klein" style="margin-top:10px">${parameter.length} Stellgrößen bestimmen, wie stark und wie schnell die Räder ineinandergreifen. ${n('geprüft')} davon sind gegen die Quelle geprüft, ${n('entnommen')} aus einer Quelle übernommen, ${n('Annahme')} sind übliche Größenordnungen ohne geprüften Beleg. ${n('kalibriert')} sind so eingestellt, dass das Modell die Rechnungen der Bundesbank trifft. ${PRIVAT ? 'In dieser Fassung sind auch Werte außerhalb der Bänder erlaubt.' : 'Sie können jede innerhalb ihres Bandes verschieben.'}</p>
  <div class="szen"><button type="button" id="p-zurueck">Alle Annahmen zurücksetzen</button></div>
  ${gruppen.map(([s]) => `<details><summary>${{ geprüft: 'Geprüft', entnommen: 'Aus einer Quelle entnommen', Annahme: 'Annahmen ohne geprüften Beleg', kalibriert: 'An das Bundesbank-Modell angepasst' }[s]} (${n(s)})</summary><div class="plist">${parameter.filter(([, p]) => p.status === s).map(([k, p]) => {
    const [a, b] = p.band, st = Math.max(0.001, +((b - a) / 50).toPrecision(1))
    return `<div class="regler" data-p="${k}"><div class="z"><label for="p-${k}">${esc(p.name)}</label>${PRIVAT ? `<input type="number" id="p-${k}" step="any" value="${p.wert}" style="width:7.5em">` : `<output for="p-${k}">${zahl(p.wert)}</output>`}</div>${PRIVAT ? '' : `<input type="range" id="p-${k}" min="${a}" max="${b}" step="any" value="${p.wert}">`}<small>Band ${zahl(a)} bis ${zahl(b)}${p.einheit ? `, ${esc(p.einheit)}` : ''}${p.quelle ? `, <a href="${QUELLEN[p.quelle][1]}" target="_blank" rel="noopener">${esc(QUELLEN[p.quelle][0])}</a>` : ''}</small></div>`.replace(`step="any" value="${p.wert}">`, `step="${PRIVAT ? 'any' : st / 10}" value="${p.wert}">`)
  }).join('')}</div></details>`).join('')}`
  $('#annahmen').addEventListener('input', (e) => {
    const i = e.target as HTMLInputElement, k = i.id.slice(2) as ParamName; if (!(k in PARAMETER) || i.value === '' || !Number.isFinite(+i.value)) return
    if (Math.abs(+i.value - PARAMETER[k].wert) < 1e-9) delete eigene[k]; else eigene[k] = +i.value
    zeigeAnnahmen(); aendern()
  })
  $('#p-zurueck').addEventListener('click', () => { eigene = {}; zeigeAnnahmen(true); aendern() })
}
function zeigeAnnahmen(felder = false) {
  for (const [k, p] of parameter) { const d = $(`[data-p="${k}"]`), w = eigene[k] ?? p.wert; d.classList.toggle('neu', k in eigene); const o = d.querySelector('output'); if (o) o.textContent = zahl(w); if (felder) $<HTMLInputElement>(`#p-${k}`).value = String(w) }
}
function baueGleichungen() {
  const bloecke = [...new Set(GLEICHUNGEN.map((g) => g.block))]
  $('#gleichungen').innerHTML = `<h2>Alle Zahnräder</h2><p class="klein" style="margin-top:10px">${GLEICHUNGEN.length} Arten von Gleichungen, ausgeschrieben für alle Branchen, Güter und Einkommensgruppen ${ANZAHL_GLEICHUNGEN}. Jede lässt sich öffnen: Erklärung, Formel, Stellgrößen, Quelle.</p>` +
    bloecke.map((b) => `<details><summary>${b} (${GLEICHUNGEN.filter((g) => g.block === b).length})</summary><div class="glist">${GLEICHUNGEN.filter((g) => g.block === b).map((g) => `<button type="button" data-id="${g.id}">${esc(g.name)}<span>${'n' in g ? `${g.n}-fach` : ''}</span></button>`).join('')}</div></details>`).join('')
}
function bauePruefung() {
  const verfehlt = BERICHT.empirie.filter((g) => !g.trifft).length
  $('#pruefung').innerHTML = `<h2>Wie gut ist das Modell?</h2><p class="klein" style="margin-top:10px">An die Rechnungen der Bundesbank wurde es angepasst; dass es sie trifft, ist also kein unabhängiger Beweis. Die Gegenprobe mit gemessenen Wirkungen besteht es nur zum Teil: ${verfehlt} von ${BERICHT.empirie.length} Werten liegen daneben.</p>
  <details open><summary>Gegenprobe mit gemessenen Wirkungen</summary><div class="scroll"><table><thead><tr><th>Ereignis</th><th>Modell</th><th>Messung</th><th>Ergebnis</th></tr></thead><tbody>${BERICHT.empirie.map((g) => `<tr><td>${g.name}<br><span class="klein">${g.anmerkung}</span></td><td>${vz(g.ist, g.einheit === '%' ? 2 : 0)} ${g.einheit}</td><td>${zahl(g.band[0])} bis ${zahl(g.band[1])}</td><td>${g.trifft ? 'getroffen' : '<strong>verfehlt</strong>'}</td></tr>`).join('')}</tbody></table></div></details>
  <details><summary>Vergleich mit dem Modell der Bundesbank</summary><div class="scroll"><table><thead><tr><th>Änderung und Größe</th><th>Bundesbank</th><th>Räderwerk</th></tr></thead><tbody>${BERICHT.bundesbank.flatMap((r) => r.zeilen.map((z) => `<tr><td>${r.name}: ${z.groesse}</td><td>${vz(z.soll, 2)} %</td><td>${vz(z.ist, 2)} %</td></tr>`)).join('')}</tbody></table></div></details>
  <details><summary>Steuerrecht und Daten</summary><p class="klein">Einkommensteuer, Sozialbeiträge, Kindergeld, Grundsicherung, Wohngeld und Kinderzuschlag stimmen für 220 Musterhaushalte mit dem Forschungsmodell GETTSIM überein (höchstens 1 % Abweichung beim Nettoeinkommen, 3 % bei Wohngeld und Kinderzuschlag). Die 211 nachgebildeten Haushalte ergeben hochgerechnet ${nf(0).format(100 / SKALA.steuer)} % der amtlichen Einkommensteuer und ${nf(0).format(100 / SKALA.lohn)} % der Löhne; ein fester Faktor gleicht das aus. Grundsicherung und Wohngeld zählt die Rechnung mehr als doppelt so hoch wie die Haushaltsansätze, weil viele Berechtigte keinen Antrag stellen.</p></details>`
}

// ---------------------------------------------------------------- Private Fassung
const SPEICHERORT = 'raederwerk-szenarien'
const gespeichert = () => speicher.lies<Gespeichert[]>(SPEICHERORT, [])
function herunterladen(name: string, text: string, art: string, knopf: HTMLElement) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: art })); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  navigator.clipboard?.writeText(text).then(() => { const t = knopf.textContent; knopf.textContent = 'Gespeichert und kopiert'; setTimeout(() => (knopf.textContent = t), 2000) }).catch(() => {})
}
function csv(): string {
  const spalten: [string, number[]][] = REIHEN.map((r) => [`${r.name} (${r.einheit})`, reihe(lauf, r.id)])
  for (let g = 0; g < NG; g++) spalten.push([`Kaufkraft ${GRUPPENNAMEN[g]} (%)`, Array.from({ length: 40 }, (_, q) => kaufkraft(lauf, q)[g])])
  kal.branchen.forEach((b, j) => spalten.push([`Produktion ${b.name} (%)`, Array.from({ length: 40 }, (_, q) => branchenwerte(lauf, q)[j].produktion)]))
  const z = (s: string) => `"${s.replaceAll('"', '""')}"`
  return '\ufeff' + [['Quartal', ...spalten.map((s) => s[0])].map(z).join(';'), ...Array.from({ length: 40 }, (_, q) => [q + 1, ...spalten.map((s) => s[1][q].toFixed(5).replace('.', ','))].join(';'))].join('\r\n')
}
function bauePrivat() {
  const p = $('#privatteil'); p.hidden = false
  p.innerHTML = `<h2>Eigene Szenarien</h2><div class="szen"><input type="text" id="s-name" placeholder="Name" aria-label="Name des Szenarios"><button type="button" id="s-sichern" class="voll">Speichern</button><button type="button" id="s-csv">Zeitreihen als CSV</button><button type="button" id="s-json">Szenarien als Datei</button><button type="button" id="s-laden">Datei einlesen</button><input type="file" id="s-datei" accept=".json,application/json" hidden></div><div id="s-liste"></div>
  <details id="konten"><summary>Buchhaltung: wer zahlt an wen</summary><div class="scroll" id="kontentafel"></div></details>`
  $('#s-sichern').addEventListener('click', () => { const i = $<HTMLInputElement>('#s-name'), name = i.value.trim() || `Szenario ${gespeichert().length + 1}`; speicher.schreib(SPEICHERORT, [...gespeichert().filter((g) => g.name !== name), { name, szenario, parameter: eigene }]); i.value = ''; zeigeListe() })
  $('#s-csv').addEventListener('click', (e) => herunterladen('raederwerk.csv', csv(), 'text/csv', e.currentTarget as HTMLElement))
  $('#s-json').addEventListener('click', (e) => herunterladen('raederwerk-szenarien.json', JSON.stringify([...gespeichert(), { name: 'Zuletzt eingestellt', szenario, parameter: eigene }], null, 1), 'application/json', e.currentTarget as HTMLElement))
  $('#s-laden').addEventListener('click', () => $('#s-datei').click())
  $('#s-datei').addEventListener('change', async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return
    try {
      const d = JSON.parse(await f.text()); if (!Array.isArray(d)) throw 0
      const neu: Gespeichert[] = d.filter((x) => typeof x?.name === 'string' && x.szenario?.hebel).map((x) => ({ name: x.name, szenario: dekodieren(kodieren({ ...LEER, ...x.szenario, dauer: x.szenario.dauer ?? {} }), true), parameter: Object.fromEntries(Object.entries(x.parameter ?? {}).filter(([k, w]) => k in PARAMETER && Number.isFinite(w))) as Partial<Werte> }))
      speicher.schreib(SPEICHERORT, [...gespeichert().filter((g) => !neu.some((x) => x.name === g.name)), ...neu]); zeigeListe()
    } catch { $('#s-liste').insertAdjacentHTML('afterbegin', '<p>Diese Datei enthält keine Szenarien.</p>') }
  })
  $('#s-liste').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return
    const g = gespeichert()[+b.dataset.i!]; if (!g) return
    if (b.dataset.a === 'auf') { szenario = structuredClone(g.szenario); eigene = { ...g.parameter }; zeigeAnnahmen(true); aendern() }
    if (b.dataset.a === 'vgl') { vergleich = vergleich?.name === g.name ? null : { name: g.name, lauf: rechne(g.szenario, g.parameter) }; zeigeListe(); zeigeKurven() }
    if (b.dataset.a === 'weg') { if (vergleich?.name === g.name) vergleich = null; speicher.schreib(SPEICHERORT, gespeichert().filter((x) => x.name !== g.name)); zeigeListe(); zeigeKurven() }
  })
  $('#konten').addEventListener('toggle', zeigeKonten)
  zeigeListe()
}
function zeigeListe() {
  const l = gespeichert()
  $('#s-liste').innerHTML = l.length ? `<div class="scroll" style="margin-top:14px"><table><thead><tr><th>Szenario</th><th>BIP</th><th>Preise</th><th>Arbeitslose</th><th>Kaufkraft</th><th>Schuldenquote</th><th></th></tr></thead><tbody>${l.map((g, i) => { const z = rechne(g.szenario, g.parameter, { ohneBranchen: true }); return `<tr><td>${esc(g.name)}</td>${['y', 'pC', 'u', 'ydReal', 'schuldenquote'].map((k) => `<td>${vz(wert(k, z), 2)}</td>`).join('')}<td><div class="szen" style="margin:0;flex-wrap:nowrap;justify-content:flex-end"><button type="button" data-a="auf" data-i="${i}">Öffnen</button><button type="button" data-a="vgl" data-i="${i}" aria-pressed="${vergleich?.name === g.name}">Vergleichen</button><button type="button" data-a="weg" data-i="${i}" aria-label="${esc(g.name)} löschen">Löschen</button></div></td></tr>` }).join('')}</tbody></table></div><p class="klein" style="margin-top:8px">Werte ${zeitText(quartal)}. „Vergleichen“ legt ein Szenario als gestrichelte Linie in die Verläufe.</p>` : '<p class="klein" style="margin-top:12px">Noch nichts gespeichert. Szenarien bleiben in diesem Browser; als Datei nehmen Sie sie mit.</p>'
}
function zeigeKonten() {
  if (!PRIVAT || !$<HTMLDetailsElement>('#konten').open) return
  const b = buchung(lauf, quartal + VOR), bi = bilanz(lauf)[quartal], kopf = `<thead><tr><th></th>${SEKTOREN.map((s) => `<th>${SEKTORNAMEN[s]}</th>`).join('')}<th>Summe</th></tr></thead>`
  const z = (n: string, w: Record<string, number>, vorz = false) => `<tr><td>${n}</td>${SEKTOREN.map((s) => `<td>${vorz ? vz(w[s], 1) : nf(1).format(w[s]).replace('-', '−')}</td>`).join('')}<td>${nf(1).format(Math.abs(SEKTOREN.reduce((a, s) => a + w[s], 0)))}</td></tr>`
  $('#kontentafel').innerHTML = `<p class="klein">Zahlungsströme ${zeitText(quartal)}, Mrd. Euro im Jahr. Zahler negativ, Empfänger positiv.</p><table>${kopf}<tbody>${b.zeilen.map((x) => z(x.name, x.werte)).join('')}${z('<strong>Finanzierungssaldo</strong>', b.saldo)}</tbody></table>
  <p class="klein" style="margin-top:20px">Bestände, Abweichung vom Basispfad in Mrd. Euro. Forderungen positiv, Schulden negativ.</p><table>${kopf}<tbody>${bi.zeilen.map((x) => z(x.name, x.werte, true)).join('')}</tbody></table>`
}

// ---------------------------------------------------------------- Zusammenspiel
function allesZeigen() { zeigeRaeder(); zeigeKurven(); zeigeTabelle(); zeigeVerteilung(); zeigeBranchen(); zeigeStaat(); if (PRIVAT) { zeigeListe(); zeigeKonten() } }
function setzeZeit(q: number) { quartal = q; $<HTMLInputElement>('#zeit').value = String(q); allesZeigen(); if (!leer()) { clearTimeout(kanalUhr); kanalUhr = window.setTimeout(zeigeKanaele, 350) } }
let film = 0
function abspielen() {
  const k = $('#abspielen')
  if (film) { clearInterval(film); film = 0; k.textContent = 'Abspielen'; return }
  if (quartal >= 39) setzeZeit(0)
  k.textContent = 'Anhalten'
  film = window.setInterval(() => { if (quartal >= 39) { abspielen(); return } quartal++; $<HTMLInputElement>('#zeit').value = String(quartal); zeigeRaeder(); if (quartal % 2) { zeigeKurven(); zeigeVerteilung(); zeigeBranchen() } if (quartal === 39) allesZeigen() }, 160)
}
$('#beispiele').innerHTML = BEISPIELE.map(([n], i) => `<button type="button" data-i="${i}">${n}</button>`).join('')
$('#beispiele').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; szenario = structuredClone({ ...LEER, dauer: {}, ...BEISPIELE[+b.dataset.i!][1] }) as Szenario; const n = Math.max(0, ...Object.values(szenario.dauer)); quartal = n ? n - 1 : 11; $<HTMLInputElement>('#zeit').value = String(quartal); document.querySelectorAll<HTMLDetailsElement>('#hebel details').forEach((d) => { if (sichtbar.some(([k, h]) => h.bereich === d.dataset.b && szenario.hebel[k] !== undefined)) d.open = true }); aendern() })
$('#groesse').innerHTML = [...new Set(REIHEN.map((r) => r.gruppe))].map((g) => `<optgroup label="${g}">${REIHEN.filter((r) => r.gruppe === g).map((r) => `<option value="${r.id}" ${r.id === zusatz ? 'selected' : ''}>${r.name}</option>`).join('')}</optgroup>`).join('')
$('#groesse').addEventListener('change', (e) => { zusatz = (e.target as HTMLSelectElement).value; zeigeKurven() })
$('#zeit').addEventListener('input', (e) => setzeZeit(+(e.target as HTMLInputElement).value))
$('#abspielen').addEventListener('click', abspielen)
$('#tabelle').addEventListener('toggle', zeigeTabelle)
$('#bild').addEventListener('click', () => { bildSpeichern().catch(() => { $('#bild').textContent = 'Bild konnte nicht erzeugt werden' }) })
$('#branchenwahl').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) { branchenmass = b.dataset.m as typeof branchenmass; zeigeBranchen() } })
const oeffne = (e: Event) => { const t = e.target as Element, r = t.closest<HTMLElement>('[data-id]'), v = t.closest<HTMLElement>('[data-v]'); if (r) radKarte(r.dataset.id!); else if (v) { const [a, b] = v.dataset.v!.split('|'); verbindungsKarte(a, b) } }
for (const s of ['#raeder', '#karte', '#gleichungen']) $(s).addEventListener('click', oeffne)
$('#raeder').addEventListener('keydown', (e) => { const k = e as KeyboardEvent; if (k.key === 'Enter' || k.key === ' ') { e.preventDefault(); oeffne(e) } })
karte.addEventListener('click', (e) => { if (e.target === karte) karte.close() })
document.addEventListener('pointermove', zeigehinweis); document.addEventListener('pointerdown', zeigehinweis)
addEventListener('scroll', () => document.querySelector('.hinweis')?.remove(), { passive: true })
addEventListener('hashchange', () => { szenario = dekodieren(location.hash.slice(1), PRIVAT); aendern() })
let breite = 0; new ResizeObserver(() => { const k = $('#werk').clientWidth; if (k !== breite) { breite = k; zeigeRaeder(); zeigeKurven() } }).observe($('#werk'))

if (leer()) szenario = structuredClone({ ...LEER, ...BEISPIELE[0][1], dauer: {} }) as Szenario
baueHebel(); baueAnnahmen(); baueGleichungen(); bauePruefung(); if (PRIVAT) bauePrivat()
zeigeHebel(); neuRechnen()
