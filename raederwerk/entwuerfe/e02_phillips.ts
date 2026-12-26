/** Entwurf 2: Der Geldkreislauf als Wassermaschine, nach dem Hydraulikrechner von Bill Phillips (LSE, 1949). */
import { BIP, einheitVon, hebel, hebelIds, KENNZAHLEN, kal, regler, ruhe, vz, zahl, zeitregler, type Aufraeumer, type Entwurf, type Kern } from './kern.ts'

type Becken = { id: string; reihe: string; name: string; x: number; y: number; b: number; h: number; spanne: number; stand: (k: Kern) => string }
const BECKEN: Becken[] = [
  { id: 'y', reihe: 'y', name: 'Einkommen aller, BIP', x: 420, y: 40, b: 300, h: 128, spanne: 3, stand: (k) => `${zahl(BIP * (1 + k.w('y') / 100), 1)} Mrd. €` },
  { id: 'hh', reihe: 'ydReal', name: 'Haushalte', x: 400, y: 300, b: 200, h: 130, spanne: 3, stand: () => 'Kaufkraft' },
  { id: 'st', reihe: 'saldo', name: 'Staat', x: 108, y: 300, b: 170, h: 130, spanne: 12, stand: () => 'Budgetsaldo' },
  { id: 'bk', reihe: 'kreditUN', name: 'Banken', x: 710, y: 300, b: 170, h: 130, spanne: 8, stand: () => 'Firmenkredite' },
  { id: 'un', reihe: 'iu', name: 'Betriebe', x: 710, y: 540, b: 170, h: 120, spanne: 8, stand: () => 'Investitionen' },
  { id: 'au', reihe: 'x', name: 'Ausland', x: 990, y: 300, b: 150, h: 130, spanne: 4, stand: () => 'Exporte' },
]
// Leitungen: Mrd. € im Jahr aus der Buchhaltung des Modells; d ist der Weg, l die Stelle der Beschriftung
type Rohr = { id: string; name: string; d: string; l: [number, number]; fluss: (k: Kern) => number; ventil?: [string, number, number]; anker?: string; ab?: number }
const zeile = (k: Kern, name: string, s: 'HH' | 'UN' | 'FI' | 'GK' | 'SV' | 'AU') => k.bei(k.jetzt?.buchung.find((z) => z.name.startsWith(name))?.[s])
/** Einnahmen im Ausgangsjahr aus der Buchhaltung, dazu die Änderung je Steuerart. */
const abgaben = (k: Kern) => kal.bip.guetersteuern + ['Sozialbeiträge|SV', 'Einkommensteuer|GK', 'Unternehmensteuern|GK', 'Lohnabgaben|GK'].reduce((a, x) => a + zeile(ruhe(k), x.split('|')[0], x.split('|')[1] as 'SV'), 0) + (k.jetzt?.steuern ?? []).reduce((a, s) => a + k.bei(s.werte), 0)
const teil = (basis: number, r: string, p: string) => (k: Kern) => basis * (1 + k.w(r) / 100) * (1 + k.w(p) / 100)
const ROHRE: Rohr[] = [
  { id: 'lohn', name: 'Löhne, Gewinne', d: 'M500 168V300', l: [514, 236], ab: 22, fluss: (k) => zeile(k, 'Löhne', 'HH') + zeile(k, 'Ausschüttungen', 'HH'), ventil: ['kvlohn', 500, 206] },
  { id: 'steuer', name: 'Steuern und Beiträge', d: 'M440 168V214Q440 226 428 226H205Q193 226 193 238V300', l: [212, 211], ab: 42, fluss: abgaben, ventil: ['mwst', 396, 226] },
  { id: 'transfer', name: 'Transfers', d: 'M278 340H400', l: [288, 316], ab: 58, fluss: (k) => zeile(k, 'Pensionen', 'HH') + zeile(k, 'Sozialhilfe', 'HH'), ventil: ['rentenniveau', 340, 340] },
  { id: 'sparen', name: 'Kreditzinsen', d: 'M600 340H710', l: [608, 316], ab: 58, fluss: (k) => zeile(k, 'Zinsen auf Haushaltskredite', 'FI') + zeile(k, 'Zinsen auf Unternehmenskredite', 'FI'), ventil: ['leitzins', 655, 340] },
  { id: 'kredit', name: 'Investitionen', d: 'M795 430V540', l: [819, 470], ab: 22, fluss: teil(kal.bip.IU + kal.bip.IW, 'iu', 'pI'), ventil: ['koerperschaft', 795, 494] },
  { id: 'g', name: 'Staatsausgaben', d: 'M193 430V690Q193 702 181 702H40Q28 702 28 690V80Q28 68 40 68H420', l: [50, 96], ab: 22, fluss: teil(kal.bip.G + kal.bip.IG, 'g', 'pG_'), ventil: ['staatskonsum', 193, 520] },
  { id: 'c', name: 'Konsum', d: 'M500 430V726Q500 738 488 738H22Q10 738 10 726V56Q10 44 22 44H420', l: [514, 560], ab: 22, fluss: teil(kal.bip.C, 'c', 'pC'), ventil: ['mwstLm', 500, 500] },
  { id: 'i', name: 'Aufträge der Betriebe', d: 'M795 660V726Q795 738 807 738H1172Q1184 738 1184 726V64Q1184 52 1172 52H720', l: [811, 692], ab: 22, fluss: teil(kal.bip.IU + kal.bip.IW, 'iu', 'pI') },
  { id: 'x', name: 'Exporte', d: 'M1090 300V116Q1090 104 1078 104H720', l: [1076, 88], ab: 41, anker: 'end', fluss: teil(kal.bip.X, 'x', 'pX'), ventil: ['weltnachfrage', 1090, 206] },
  { id: 'm', name: 'Importe', d: 'M720 144H1028Q1040 144 1040 156V300', l: [780, 128], ab: 40, fluss: teil(kal.bip.M, 'm', 'pM'), ventil: ['wechselkurs', 900, 144] },
]
function mount(w: HTMLElement, k: Kern) {
  const weg: Aufraeumer = []
  w.innerHTML = `<div class="p-kopf"><h1>Der Geldkreislauf</h1><p>Rotes Wasser ist Geld. Jedes Ventil ist ein Hebel: anklicken und stellen. Die Pegel zeigen die Änderung, die Zahlen an den Rohren Milliarden Euro im Jahr.</p></div>
<div class="p-werk"><svg viewBox="0 0 1200 760" role="img" aria-label="Kreislauf zwischen Haushalten, Betrieben, Banken, Staat und Ausland">
<defs>${BECKEN.map((b) => `<clipPath id="pc-${b.id}"><rect x="${b.x + 3}" y="${b.y + 3}" width="${b.b - 6}" height="${b.h - 6}" rx="5"/></clipPath>`).join('')}</defs>
<g class="rohre">${ROHRE.map((r) => `<path class="glas" d="${r.d}"/><path class="wasser" data-r="${r.id}" d="${r.d}"/><path class="stroemung" data-s="${r.id}" d="${r.d}"/>`).join('')}</g>
<g class="becken">${BECKEN.map((b) => `<g data-b="${b.id}"><rect class="wanne" x="${b.x}" y="${b.y}" width="${b.b}" height="${b.h}" rx="8"/><g clip-path="url(#pc-${b.id})"><path class="fuell"/></g><path class="null" d="M${b.x} ${b.y + b.h * 0.55}h${b.b}"/>
<text class="bn" x="${b.x + 14}" y="${b.y + 26}">${b.name}</text><text class="bw" x="${b.x + 14}" y="${b.y + 58}"></text><text class="bs" x="${b.x + 14}" y="${b.y + b.h - 13}"></text>
<g class="skala">${[-1, -0.5, 0.5, 1].map((v) => `<path d="M${b.x + b.b - 9} ${b.y + b.h * 0.55 - v * b.h * 0.42}h9"/>`).join('')}<text x="${b.x + b.b - 13}" y="${b.y + b.h * 0.55 - b.h * 0.42 + 9}">+${b.spanne}</text><text x="${b.x + b.b - 13}" y="${b.y + b.h * 0.55 + b.h * 0.42}">−${b.spanne}</text></g></g>`).join('')}</g>
<g class="schilder">${ROHRE.map((r) => `<g data-l="${r.id}" text-anchor="${r.anker ?? 'start'}"><text class="rn" x="${r.l[0]}" y="${r.l[1]}">${r.name}</text><text class="rw" x="${r.l[0]}" y="${r.l[1] + (r.ab ?? 34)}"></text></g>`).join('')}</g>
<g class="ventile">${ROHRE.filter((r) => r.ventil).map((r) => { const [h, x, y] = r.ventil!; return `<g class="ventil" data-v="${h}" tabindex="0" role="button" aria-label="Ventil ${hebel[h].name}" transform="translate(${x} ${y})"><circle r="24" fill="transparent"/><circle class="gh" r="16"/><g class="rad"><circle r="12"/><path d="M-12 0H12M0-12V12"/></g></g>` }).join('')}</g>
</svg><div class="p-ventil" hidden></div></div>
<aside class="p-seite"><h2>Ergebnis</h2><div class="p-kz">${KENNZAHLEN.map((z) => `<div data-kz="${z.id}"><span>${z.name}</span><b></b><em></em></div>`).join('')}</div>
<h2>Alle Ventile</h2><label class="sr" for="p-suche">Hebel wählen</label><select id="p-suche">${[...new Set(hebelIds.map((i) => hebel[i].bereich))].map((g) => `<optgroup label="${g}">${hebelIds.filter((i) => hebel[i].bereich === g).map((i) => `<option value="${i}">${hebel[i].name}</option>`).join('')}</optgroup>`).join('')}</select><div class="p-stell"></div></aside><div class="p-zeit"></div>`
  const $ = <T extends Element>(s: string) => w.querySelector(s) as T
  $('.p-zeit').append(zeitregler(k, weg))
  // Seitenleiste: gestellte Hebel plus der gewählte
  const stell = $<HTMLElement>('.p-stell'), sel = $<HTMLSelectElement>('#p-suche'); let gezeigt = ''
  let gewaehlt = 'leitzins'
  let wegR: Aufraeumer = []
  const liste = () => { const ids = [...new Set([gewaehlt, ...k.aktiv()])], s = ids.join(); if (s === gezeigt) return; gezeigt = s; wegR.forEach((f) => f()); wegR = []; stell.replaceChildren(...ids.map((i) => regler(k, i, wegR, i === gewaehlt))) }
  weg.push(k.melder(() => { sel.value = gewaehlt; liste() }), () => wegR.forEach((f) => f()))
  // Das Ventil öffnet seinen Regler am Ort
  const pop = $<HTMLElement>('.p-ventil'); let wegP: Aufraeumer = []
  const oeffne = (id: string, v?: Element) => {
    gewaehlt = id; sel.value = id; liste(); wegP.forEach((f) => f()); wegP = []
    if (!v || matchMedia('(max-width:900px)').matches) { pop.hidden = true; return }
    pop.replaceChildren(regler(k, id, wegP, true)); pop.hidden = false
    const a = v.getBoundingClientRect(), b = $('.p-werk').getBoundingClientRect(); pop.style.left = `${Math.max(8, Math.min(b.width - 292, a.left - b.left + a.width / 2 - 140))}px`
    const unten = a.bottom - b.top + 8; pop.style.top = `${unten + 170 > b.height ? a.top - b.top - pop.offsetHeight - 8 : unten}px`; pop.querySelector('input')!.focus()
  }
  sel.addEventListener('change', () => oeffne(sel.value))
  const zu = (e: Event) => { const t = e.composedPath(); if (!t.includes(pop) && !t.some((x) => (x as Element).classList?.contains('ventil'))) pop.hidden = true }
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') pop.hidden = true }
  document.addEventListener('pointerdown', zu); document.addEventListener('keydown', esc); weg.push(() => { document.removeEventListener('pointerdown', zu); document.removeEventListener('keydown', esc); wegP.forEach((f) => f()) })
  w.querySelectorAll<SVGGElement>('.ventil').forEach((v) => { const id = v.dataset.v!; v.addEventListener('click', () => oeffne(id, v)); v.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffne(id, v) } })
    const rad = v.querySelector<SVGGElement>('.rad')!; weg.push(k.melder(() => { const h = hebel[id]; rad.style.transform = `rotate(${((k.wert(id) - h.basis) / (h.max - h.min)) * 540}deg)`; v.classList.toggle('an', id in k.s.hebel) })) })
  const k0 = ruhe(k), basis = Object.fromEntries(ROHRE.map((r) => [r.id, Math.abs(r.fluss(k0))])); let tNull = 0
  const pfade = new Map(ROHRE.map((r) => [r.id, { w: $<SVGPathElement>(`[data-r=${r.id}]`), s: $<SVGPathElement>(`[data-s=${r.id}]`), t: $<SVGTextElement>(`[data-l=${r.id}] .rw`), v: 1, o: 0 }]))
  const becken = new Map(BECKEN.map((b) => [b.id, { f: $<SVGPathElement>(`[data-b=${b.id}] .fuell`), w: $<SVGTextElement>(`[data-b=${b.id}] .bw`), s: $<SVGTextElement>(`[data-b=${b.id}] .bs`), p: 0 }]))
  weg.push(k.bild(() => {
    for (const r of ROHRE) { const p = pfade.get(r.id)!, f = Math.abs(r.fluss(k)), d = f - basis[r.id]; p.w.style.strokeWidth = String(Math.min(17, 3.5 + Math.sqrt(f) * 0.72)); p.v = 26 * (1 + Math.max(-0.95, Math.min(3, (d / basis[r.id]) * 14))); p.t.innerHTML = `${zahl(f, 1)} <tspan class="${d > 0.049 ? 'rauf' : d < -0.049 ? 'runter' : ''}">${vz(d, 1)}</tspan>` }
    for (const b of BECKEN) { const x = becken.get(b.id)!, v = k.w(b.reihe); x.p = Math.max(-1.25, Math.min(1.05, v / b.spanne)); x.w.textContent = `${vz(v, 2)} ${einheitVon(b.reihe)}`; x.s.textContent = b.stand(k) }
    for (const z of KENNZAHLEN) { const e = $<HTMLElement>(`[data-kz=${z.id}]`); e.querySelector('b')!.textContent = z.stand(k); e.querySelector('em')!.textContent = z.id === 'saldo' ? '' : z.aenderung(k) }
  }))
  let raf = 0, vor = performance.now(); const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lauf = (t: number) => { const dt = Math.min(0.05, (t - vor) / 1000); vor = t; tNull += dt
    for (const p of pfade.values()) { p.o -= p.v * dt; p.s.style.strokeDashoffset = String(p.o) }
    for (const b of BECKEN) { const x = becken.get(b.id)!, y = b.y + b.h * 0.55 - x.p * b.h * 0.42, a = 1.4 + k.bewegung * 7; let d = `M${b.x} ${b.y + b.h}V${y}`; for (let i = 0; i <= 12; i++) { const xx = b.x + (b.b * i) / 12; d += `L${xx.toFixed(1)} ${(y + Math.sin(i * 1.1 + tNull * 2.6) * a + Math.sin(i * 0.5 - tNull * 1.7) * a * 0.6).toFixed(1)}` } x.f.setAttribute('d', `${d}V${b.y + b.h}Z`) }
    if (!still) raf = requestAnimationFrame(lauf) }
  raf = requestAnimationFrame(lauf); weg.push(() => cancelAnimationFrame(raf)); if (still) weg.push(k.bild(() => lauf(performance.now())))
  return () => weg.forEach((f) => f())
}
export const entwurf: Entwurf = { id: 'phillips', name: 'Geldkreislauf', satz: 'Die Volkswirtschaft als Wassermaschine, nach dem Rechner von Bill Phillips. Ventile sitzen dort, wo der Hebel eingreift.', stark: 'Macht den Kreislauf und echte Milliardenbeträge sichtbar.', schwach: 'Zinsen, Preise und Löhne haben keinen eigenen Ort.', grund: '#dcebe7', mount, css: `
.d-phillips{--grund:#dcebe7;--tinte:#12302b;--tinte2:#41605a;--li:#9dbab3;--an:#b3123c;--r:4px;font-family:"Sofia Sans Semi Condensed",sans-serif;font-size:17px;display:grid;grid-template-columns:minmax(0,1fr) 348px;grid-template-rows:auto minmax(0,1fr) auto;height:calc(100dvh - 52px);min-height:760px}
.d-phillips h1{font-size:34px;font-weight:800;letter-spacing:-.02em;line-height:1.05}.d-phillips h2{font-size:18px;font-weight:750;margin-bottom:6px}
.p-kopf{padding:18px 28px 4px;display:flex;gap:28px;align-items:end}.p-kopf h1{white-space:nowrap}.p-kopf p{max-width:74ch;color:var(--tinte2)}
.p-werk{position:relative;min-height:0;padding:4px 20px}.p-werk>svg{width:100%;height:100%;display:block}
.d-phillips .glas{fill:none;stroke:#fff;stroke-width:21;stroke-linejoin:round}.d-phillips .wasser{fill:none;stroke:#e0486c;stroke-linejoin:round}.d-phillips .stroemung{fill:none;stroke:#ffc4d1;stroke-width:2.4;stroke-dasharray:3 15;stroke-linecap:round}
.d-phillips .wanne{fill:#fff;stroke:#12302b;stroke-width:2.5}.d-phillips .fuell{fill:#f0859d}.d-phillips .null{stroke:#12302b;stroke-width:1.2;stroke-dasharray:3 4;fill:none}.d-phillips .skala path{stroke:#12302b;stroke-width:1.5}.d-phillips .skala text{font-size:13px;text-anchor:end;fill:#12302b}
.d-phillips svg text{fill:#12302b;font-size:17px}.d-phillips .bn{font-weight:700;font-size:18px}.d-phillips .bw{font-weight:800;font-size:25px}.d-phillips .rn{font-weight:650;paint-order:stroke;stroke:#dcebe7;stroke-width:5px}.d-phillips .rw{paint-order:stroke;stroke:#dcebe7;stroke-width:5px;font-size:16px}.d-phillips .rauf{font-weight:800;fill:#0b5e4e}.d-phillips .runter{font-weight:800;fill:#a30f35}
.ventil{cursor:pointer;outline:none}.ventil .gh{fill:#12302b;transition:fill .2s}.ventil .rad{transition:transform .25s cubic-bezier(.2,.8,.2,1)}.ventil .rad circle{fill:none;stroke:#fff;stroke-width:2.6}.ventil .rad path{stroke:#fff;stroke-width:2.6}.ventil:hover .gh,.ventil:focus-visible .gh,.ventil.an .gh{fill:#b3123c}.ventil:focus-visible .gh{stroke:#12302b;stroke-width:3}
.p-ventil{position:absolute;width:284px;background:#fff;border:2px solid #12302b;border-radius:8px;padding:8px 14px 12px;z-index:5}
.p-seite{grid-column:2;grid-row:1/4;background:#fff;border-left:2px solid #12302b;padding:20px 22px;overflow:auto}.p-kz{margin-bottom:22px}.p-kz div{display:grid;grid-template-columns:1fr auto 74px;gap:10px;white-space:nowrap;padding:6px 0;border-bottom:1px solid #d3e0dd;align-items:baseline}.p-kz b{font-weight:750}.p-kz em{font-style:normal;text-align:right;color:var(--tinte2);font-weight:650}.p-kz [data-kz=kopf] b{font-size:24px}
.p-seite select{width:100%;border:2px solid #12302b;border-radius:6px;padding:9px 10px;background:#fff}.p-seite .rg-fuss select{width:auto;border-width:1px;padding:2px 6px}.p-stell{margin-top:8px}
.p-zeit{padding:6px 28px 18px}
@media(max-width:900px){.d-phillips{display:block;height:auto}.p-kopf{display:block;padding:16px}.p-werk{overflow-x:auto;padding:0}.p-werk>svg{width:1000px;height:auto}.p-seite{border:0;border-top:2px solid #12302b}.p-zeit{padding:12px 16px 24px}}
` }
