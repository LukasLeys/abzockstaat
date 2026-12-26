/** Entwurf 3: Liniennetz. Wirkungskanäle sind Linien, Größen sind Stationen, der Impuls fährt mit. */
import { ankunft, einheitVon, esc, GLEICHUNGEN, hebelliste, KENNZAHLEN, KURZ, N, pfad, skala, vz, zeitregler, type Aufraeumer, type Entwurf, type Kern } from './kern.ts'
type P = [number, number]
// Stationen auf einem Raster von 60 Punkten; o: Lage der Beschriftung
const ST: Record<string, [number, number, string]> = {
  leitzins: [0, 1, 'o'], langzins: [2, 1, 'o'], zWohn: [4, 1, 'o'], hauspreis: [6, 1, 'o'], iw: [8, 1, 'o'], yd: [12, 1, 'o'], ydReal: [14, 1, 'o'],
  zUN: [2, 3, 'l'], ig: [4, 3, 'o'], g: [6, 3, 'o'], c: [10, 3, 'r'], netto: [14, 3, 'l'],
  nutzungskosten: [4, 5, 'u'], iu: [6, 5, 'u'], y: [8, 5, 'gr'], e: [10, 5, 'o'], u: [12, 5, 'o'], w: [14, 5, 'r'],
  kurs: [0, 8, 'or'], x: [2.6, 8, 'u'], m: [5, 8, 'u'], steuereinnahmen: [8, 7, 'r'], lohnkosten: [12, 7, 'l'],
  pM: [1.5, 9.5, 'u'], pB: [9.5, 9.5, 'u'], pC: [14, 9.5, 'l2'], saldo: [8, 11.5, 'r'], schuldenquote: [5, 11.5, 'l'],
}
const KN: Record<string, string> = { ...KURZ, yd: 'Einkommen', ig: 'Öff. Investitionen', pB: 'Erzeugerpreise', netto: 'Nettolohn' }
type Linie = { id: string; name: string; f: string; hell?: boolean; weg: (string | P)[] }
const LINIEN: Linie[] = [
  { id: 'Z', name: 'Zinslinie', f: '#d3202c', weg: ['leitzins', 'langzins', 'zWohn', 'hauspreis', 'iw', 'y'] },
  { id: 'K', name: 'Kapitallinie', f: '#7a3aa0', weg: ['leitzins', 'zUN', 'nutzungskosten', 'iu', 'y'] },
  { id: 'A', name: 'Außenlinie', f: '#e87722', weg: ['leitzins', 'kurs', 'x', 'm', 'y'] },
  { id: 'L', name: 'Lohnlinie', f: '#00843d', weg: ['y', 'e', 'u', 'w', 'netto', 'ydReal', 'yd', 'c', 'y'] },
  { id: 'P', name: 'Preislinie', f: '#0072bc', weg: ['kurs', 'pM', 'pB', 'pC', 'w', 'lohnkosten', 'pB'] },
  { id: 'B', name: 'Budgetlinie', f: '#7b5a35', weg: ['ig', 'g', 'y', 'steuereinnahmen', 'saldo', 'schuldenquote'] },
]
const G = 70, X = (x: number) => 72 + x * G, Y = (y: number) => 6 + y * G
const punkt = (s: string | P): P => (typeof s === 'string' ? [ST[s][0], ST[s][1]] : s)
/** Verlauf nur in 45-Grad-Schritten, mit runden Ecken. */
function strecke(a: P, b: P): P[] { const dx = b[0] - a[0], dy = b[1] - a[1], s = Math.min(Math.abs(dx), Math.abs(dy)); if (!s || Math.abs(dx) === Math.abs(dy)) return [b]; const lang = Math.abs(dx) > Math.abs(dy); return [lang ? [b[0] - Math.sign(dx) * s, a[1]] : [a[0], b[1] - Math.sign(dy) * s], b] }
const alsPfad = (p: P[]) => { let d = `M${X(p[0][0])} ${Y(p[0][1])}`; for (let i = 1; i < p.length - 1; i++) { const [a, m, b] = [p[i - 1], p[i], p[i + 1]].map(([x, y]) => [X(x), Y(y)]), r = (u: number[]) => { const l = Math.hypot(u[0] - m[0], u[1] - m[1]) || 1, t = Math.min(16, l / 2) / l; return [m[0] + (u[0] - m[0]) * t, m[1] + (u[1] - m[1]) * t] }, q = r(a), z = r(b); d += `L${q[0]} ${q[1]}Q${m[0]} ${m[1]} ${z[0]} ${z[1]}` } const e = p[p.length - 1]; return `${d}L${X(e[0])} ${Y(e[1])}` }

function mount(w: HTMLElement, k: Kern) {
  const weg: Aufraeumer = []
  const verlauf = LINIEN.map((l) => { const p: P[] = [punkt(l.weg[0])]; for (let i = 1; i < l.weg.length; i++) p.push(...strecke(p[p.length - 1], punkt(l.weg[i]))); return p })
  const TEXT: Record<string, [number, number, string]> = { o: [0, -47, 'middle'], u: [0, 44, 'middle'], l: [-32, -4, 'end'], r: [32, -4, 'start'], gr: [26, 44, 'start'], or: [16, -44, 'start'], l2: [-20, 42, 'end'] }
  w.innerHTML = `<header class="l-kopf"><h1>Netzplan der Wirtschaft</h1><ul>${LINIEN.map((l) => `<li><button type="button" data-linie="${l.id}" aria-pressed="false"><i style="background:${l.f}">${l.id}</i>${l.name}</button></li>`).join('')}</ul></header>
<aside class="l-hebel"></aside><section class="l-plan"><svg viewBox="0 0 1150 900" role="img" aria-label="Netzplan mit ${Object.keys(ST).length} Stationen">
<g class="linien">${LINIEN.map((l, i) => `<path class="ln" data-l="${l.id}" d="${alsPfad(verlauf[i])}" stroke="${l.f}"/>`).join('')}</g><g class="zuege">${LINIEN.map((l) => [0, 1].map((j) => `<g class="zug" data-z="${l.id}${j}"><rect x="-15" y="-7" width="30" height="14" rx="4" fill="#fff" stroke="${l.f}" stroke-width="3"/></g>`).join('')).join('')}</g>
${Object.entries(ST).map(([id, [x, y, o]]) => { const [tx, ty, a] = TEXT[o], gross = id === 'y'; return `<g class="st" data-st="${id}" tabindex="0" role="button" aria-label="${esc(KN[id] ?? id)}" transform="translate(${X(x)} ${Y(y)})"><circle class="treffer" r="34"/><circle class="halt" r="${gross ? 22 : 13}"/><circle class="wert" r="0"/><g text-anchor="${a}"><text class="sn" x="${tx}" y="${ty}">${esc(KN[id] ?? id)}</text><text class="sw" x="${tx}" y="${ty + 20}"></text></g></g>` }).join('')}<g class="leg" transform="translate(330 868)"><circle r="9"/><text x="17" y="6">steigt</text><circle class="ab" cx="100" r="9"/><text x="117" y="6">fällt</text><text x="190" y="6">Je größer der Kreis und je dicker die Linie, desto stärker.</text></g></svg></section>
<aside class="l-tafel"><div class="l-kz">${KENNZAHLEN.slice(0, 6).map((z) => `<div data-kz="${z.id}"><span>${z.name}</span><b></b><em></em></div>`).join('')}</div><div class="l-detail"></div></aside><footer class="l-zeit"></footer>`
  const $ = <E extends Element>(s: string) => w.querySelector(s) as E
  $('.l-hebel').append(hebelliste(k, weg, ['Geldpolitik', 'Arbeit'])); $('.l-zeit').append(zeitregler(k, weg))
  let wahl: string | null = null, linie: string | null = null
  const st = new Map(Object.keys(ST).map((id) => [id, { e: $<SVGGElement>(`[data-st=${id}]`), w: $<SVGCircleElement>(`[data-st=${id}] .wert`), t: $<SVGTextElement>(`[data-st=${id}] .sw`) }]))
  const ln = LINIEN.map((l) => { const e = $<SVGPathElement>(`.ln[data-l=${l.id}]`); return { l, e, lang: e.getTotalLength(), z: [0, 1].map((j) => $<SVGGElement>(`[data-z=${l.id}${j}]`)), o: 0, kraft: 0, halte: l.weg.filter((s): s is string => typeof s === 'string') } })
  const det = $<HTMLElement>('.l-detail')
  const verbunden = () => { if (!wahl) return null; const g = GLEICHUNGEN.find((x) => x.id === wahl), s = new Set([wahl, ...(g?.von ?? [])]); for (const x of GLEICHUNGEN) if (x.von.includes(wahl)) s.add(x.id); return s }
  const auswahl = () => { const v = verbunden(), l = LINIEN.find((x) => x.id === linie); for (const [id, x] of st) x.e.classList.toggle('blass', v ? !v.has(id) : l ? !l.weg.includes(id) : false), x.e.classList.toggle('wahl', id === wahl); for (const x of ln) x.e.classList.toggle('blass', !!(l && x.l !== l) || !!(v && !x.halte.includes(wahl!))); w.querySelectorAll<HTMLElement>('[data-linie]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.linie === linie))); detail() }
  const detail = () => {
    let h: string
    if (wahl) { const g = GLEICHUNGEN.find((x) => x.id === wahl)!, r = k.r(wahl), m = Math.max(0.05, ...r.map(Math.abs)) * 1.1
      const q = Object.keys(ST).filter((i) => i !== wahl).map((i) => [i, k.durchgriff(i, wahl!)] as const).filter((x) => Math.abs(x[1]) > 0.004).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5)
      h = `<button type="button" class="l-zurueck">Zur Abfahrtstafel</button><h2>${esc(g.name)}</h2><p class="l-gross">${vz(k.w(wahl), 2)} ${einheitVon(wahl)}</p><svg viewBox="0 0 280 90" class="l-kurve"><path class="n" d="M0 45H280"/><path d="${pfad(r, (i) => (i * 280) / (N - 1), (v) => 45 - (v / m) * 42)}"/><path class="jetzt" d="M${(k.q * 280) / (N - 1)} 2V88"/></svg><p>${esc(g.erklaerung)}</p><h3>Steigt hier zu</h3><table>${q.map(([i, x]) => `<tr><td>${esc(KN[i])}</td><td>${vz(x, 2)}</td></tr>`).join('') || '<tr><td>Direkt vom Hebel</td><td></td></tr>'}</table>`
    } else { const f = Object.keys(ST).map((i) => [i, ankunft(k.r(i)), k.w(i)] as const).filter((x) => x[1] >= 0 && Math.max(...k.r(x[0]).map(Math.abs)) > 0.02 * skala(x[0])).sort((a, b) => a[1] - b[1] || skala(b[0]) - skala(a[0])).slice(0, 13)
      h = `<h2>Ankunft der Wirkung</h2><p class="l-leise">Quartal, in dem die Hälfte des größten Ausschlags erreicht ist.</p><table class="l-fahrplan"><thead><tr><th>Quartal</th><th>Station</th><th>Jetzt</th></tr></thead>${f.map(([i, a, v]) => `<tr class="${a <= k.q ? 'da' : ''}" data-geh="${i}"><td>${a + 1}</td><td>${esc(KN[i])}</td><td>${vz(v, 2)}</td></tr>`).join('')}</table>${f.length ? '' : '<p>Noch kein Hebel gestellt. Links beginnt die Fahrt.</p>'}` }
    if (det.dataset.h !== h) { det.dataset.h = h; det.innerHTML = h; det.querySelector('.l-zurueck')?.addEventListener('click', () => { wahl = null; auswahl() }); det.querySelectorAll<HTMLElement>('[data-geh]').forEach((t) => t.addEventListener('click', () => { wahl = t.dataset.geh!; linie = null; auswahl() })) }
  }
  for (const [id, x] of st) { const f = () => { wahl = wahl === id ? null : id; linie = null; auswahl() }; x.e.addEventListener('click', f); x.e.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f() } }) }
  w.querySelectorAll<HTMLElement>('[data-linie]').forEach((b) => b.addEventListener('click', () => { linie = linie === b.dataset.linie ? null : b.dataset.linie!; wahl = null; auswahl() }))
  weg.push(k.bild(() => {
    for (const [id, x] of st) { const v = k.w(id), a = Math.min(1, Math.abs(v) / (2 * skala(id))); x.w.setAttribute('r', String(Math.abs(v) < 0.01 ? 0 : 5 + 21 * Math.sqrt(a) * (id === 'y' ? 1.35 : 1))); x.e.dataset.r = v > 0 ? 'auf' : 'ab'; x.t.textContent = Math.abs(v) < 0.005 ? '' : vz(v, Math.abs(v) >= 9.95 ? 1 : 2) }
    for (const l of ln) { l.kraft = l.halte.reduce((s, i) => s + Math.min(1.2, Math.abs(k.w(i)) / (2 * skala(i))), 0) / l.halte.length; l.e.style.strokeWidth = String(4 + 13 * Math.sqrt(l.kraft)) }
    for (const z of KENNZAHLEN.slice(0, 6)) { const e = $<HTMLElement>(`[data-kz=${z.id}]`); e.querySelector('b')!.textContent = z.stand(k); e.querySelector('em')!.textContent = z.aenderung(k) }
    detail()
  }), k.spaeter(detail))
  let raf = 0, vor = performance.now(); const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const fahre = (t: number) => { const dt = Math.min(0.05, (t - vor) / 1000); vor = t; for (const l of ln) { l.o = (l.o + dt * (l.kraft < 0.01 ? 0 : 50 + 130 * l.kraft)) % l.lang; l.z.forEach((z, j) => { const s = (l.o + (j * l.lang) / 2) % l.lang, p = l.e.getPointAtLength(s), q = l.e.getPointAtLength(Math.min(l.lang, s + 2)); z.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI})`); z.style.display = l.kraft < 0.01 || (linie && linie !== l.l.id) ? 'none' : '' }) } if (!still) raf = requestAnimationFrame(fahre) }
  raf = requestAnimationFrame(fahre)
  return () => { weg.forEach((f) => f()); cancelAnimationFrame(raf) }
}
export const entwurf: Entwurf = { id: 'linien', name: 'Liniennetz', satz: 'Jeder Wirkungskanal ist eine Linie, jede Größe eine Station. Die Tafel zeigt, wann die Wirkung wo ankommt.', stark: 'Zeigt am klarsten, auf welchem Weg und wie schnell etwas wirkt.', schwach: 'Nebenwege außerhalb der sechs Linien sieht man erst beim Anklicken.', grund: '#ffffff', mount, css: `
.d-linien{--grund:#fff;--tinte:#111418;--tinte2:#59616b;--li:#c9ced4;--an:#0b3d91;--r:4px;--knr:4px;font-family:Overpass,sans-serif;font-size:15.5px;display:grid;grid-template-columns:292px minmax(0,1fr) 304px;grid-template-rows:auto minmax(0,1fr) auto;height:calc(100dvh - 52px);min-height:760px}
.l-kopf{grid-column:1/-1;background:#0b3d91;color:#fff;display:flex;align-items:center;gap:34px;padding:12px 26px}.l-kopf h1{font-size:23px;font-weight:750;white-space:nowrap;letter-spacing:-.01em}.l-kopf ul{list-style:none;padding:0;display:flex;gap:6px;flex-wrap:wrap}.l-kopf button{display:flex;gap:8px;align-items:center;padding:5px 12px 5px 5px;border-radius:4px;font-weight:600}.l-kopf button:hover,.l-kopf button[aria-pressed=true]{background:#fff;color:#0b3d91}.l-kopf :focus-visible{outline-color:#fff}.l-kopf i{font-style:normal;width:28px;height:28px;border-radius:4px;color:#fff;display:grid;place-items:center;font-weight:800;box-shadow:inset 0 0 0 2px #fff}
.l-hebel{overflow:auto;padding:12px 22px;background:#f1f3f6}.l-plan{min-width:0;min-height:0;padding:6px}.l-plan svg{width:100%;height:100%;display:block}
.ln{fill:none;stroke-linejoin:round;stroke-linecap:round;transition:opacity .2s}.d-linien .blass{opacity:.13}
.st{cursor:pointer;outline:none;transition:opacity .2s}.st .treffer{fill:transparent}.st .halt{fill:#fff;stroke:#111418;stroke-width:4}.st .wert{stroke:#fff;stroke-width:2;fill:#111418}.st[data-r=ab] .wert{fill:#fff;stroke:#111418;stroke-width:4}.st:hover .halt,.st.wahl .halt,.st:focus-visible .halt{stroke-width:7}.st text{fill:#111418;paint-order:stroke;stroke:#fff;stroke-width:5px;stroke-linejoin:round}.sn{font-size:17.5px;font-weight:650}.sw{font-size:18px;font-weight:800}
.leg text{font-size:16.5px;fill:#59616b}.leg circle{fill:#111418;stroke:#111418;stroke-width:4}.leg .ab{fill:#fff}
.l-tafel{overflow:auto;background:#111418;color:#fff;--tinte:#fff;--tinte2:#aeb6c0;--li:#3a424c;--an:#ffd23f;padding:16px 22px}.l-kz{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;padding-bottom:16px;border-bottom:1px solid #3a424c}.l-kz span{display:block;font-size:13px;color:#aeb6c0}.l-kz b{font-size:18px;font-weight:750;display:block;white-space:nowrap}.l-kz em{font-style:normal;color:#ffd23f;font-size:14px}
.l-detail h2{font-size:18px;margin:16px 0 2px;font-weight:750}.l-detail h3{font-size:14.5px;margin:14px 0 2px}.l-detail p{font-size:14.5px;color:#d6dbe1}.l-detail .l-leise{color:#aeb6c0;font-size:13.5px;margin-bottom:8px}.l-detail .l-gross{font-size:30px;font-weight:800;color:#ffd23f}.l-detail table{width:100%;border-collapse:collapse;font-size:15px}.l-detail th{text-align:left;font-weight:500;font-size:13px;color:#aeb6c0}.l-detail td,.l-detail th{padding:5px 0}.l-detail td:last-child,.l-detail th:last-child{text-align:right;font-weight:700}.l-fahrplan td:first-child{width:62px;color:#ffd23f;font-weight:800}.l-fahrplan tr{border-bottom:1px solid #2a3038;opacity:.62;cursor:pointer}.l-fahrplan thead tr{cursor:auto;opacity:1}.l-fahrplan tr.da{opacity:1}.l-fahrplan tr[data-geh]:hover td{text-decoration:underline}
.l-kurve{width:100%;margin:8px 0}.l-kurve path{fill:none;stroke:#ffd23f;stroke-width:3}.l-kurve .n,.l-kurve .jetzt{stroke:#6d7681;stroke-width:1}.l-zurueck{margin-top:14px;text-decoration:underline;text-underline-offset:4px;font-size:14px}
.l-zeit{grid-column:1/-1;padding:12px 26px 16px;border-top:1px solid #111418}
@media(max-width:1100px){.d-linien{grid-template-columns:260px minmax(0,1fr)}.l-tafel{grid-column:1/-1}.d-linien{height:auto}.l-plan{min-height:560px}}
@media(max-width:760px){.d-linien{display:block}.l-kopf{flex-wrap:wrap;gap:10px;padding:14px 16px}.l-plan{overflow-x:auto;min-height:0}.l-plan svg{width:1080px;height:auto}}
` }
