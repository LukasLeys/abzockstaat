/** Entwurf 6: Bildstatistik nach Otto Neurath und Gerd Arntz (Wien, 1925). Mengen werden gezählt, nie vergrößert. */
import { BIP_KOPF, EINWOHNER, esc, hebelliste, KENNZAHLEN, kal, vz, zahl, zeitregler, type Aufraeumer, type Entwurf, type Kern } from './kern.ts'
import { EINKOMMEN0 } from '../src/modell/modell.ts'
// Eigene Zeichen, alle auf 24 × 24
const Z: Record<string, string> = {
  mensch: '<circle cx="12" cy="4" r="3.2"/><path d="M6.5 8.5h11v8h-2V24h-3v-6h-1v6h-3v-7.500h-2z"/>', muenze: '<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm3.800 6.300-1.300 1.700c-2.300-1.800-4.700-.9-5.300 1.100h4.100v1.500H9v1h4.100v1.500H9.200c.7 2.100 3.200 2.800 5.300 1l1.300 1.700c-3.300 2.800-8 1.500-9-2.700H5.500v-1.500h1.100v-1H5.500V10h1.300c1-4.100 5.700-5.500 9-2.700z"/>',
  nahrung: '<path d="M2 11C2 6 7 4 12 4s10 2 10 7c0 2-1.500 3-2.500 3V21h-15v-7C3.500 14 2 13 2 11z"/>', alkohol: '<path d="M9.500 1h5v6c2 1.500 3 3 3 5v11h-11V12c0-2 1-3.500 3-5z"/>', kleidung: '<path d="M8 2 1.500 6 4 11.500 7 10v12h10V10l3 1.500L22.500 6 16 2c-1 2-7 2-8 0z"/>', wohnen: '<path fill-rule="evenodd" d="M12 1.500 1 11.500h3V22h16V11.500h3zM10 22v-7h4v7z"/>', energie: '<path d="M14 1 4 14h6L8.500 23 20 9h-7z"/>', moebel: '<path d="M4 2h12v10h4v11h-3v-5H7v5H4z"/>', gesundheit: '<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>', verkehr: '<path fill-rule="evenodd" d="M5 5h14l2.500 7V20H19v2h-3v-2H8v2H5v-2H2.500v-8zM6.500 7 5 11.500h14L17.500 7zM6 14a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm12 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z"/>', telefon: '<path fill-rule="evenodd" d="M6 1h12v22H6zm2 3v14h8V4z"/>', freizeit: '<path d="M1 4c4-1.500 8-1 10.500 1v16C9 19.500 5 19 1 20zM23 4c-4-1.500-8-1-10.500 1v16c2.500-1.500 6.500-2 10.500-1z"/>', gaststaette: '<path fill-rule="evenodd" d="M3 6h14v2h2.500a3.500 3.500 0 0 1 0 7H17c-.5 3-2 5-3 5H6c-1.500 0-3-3-3-7zm14 4v3h2.500a1.500 1.500 0 0 0 0-3zM2 21h16v2H2z"/>', sonstiges: '<path d="M12 1 2.500 4.500V12c0 5.500 4 9 9.500 11 5.500-2 9.500-5.500 9.500-11V4.500z"/>',
  fabrik: '<path d="M1 23V11l6 4v-4l6 4V2h4l1 13h5v8z"/>', akte: '<path d="M2 23V10L12 3l10 7v13h-4V12h-3v11h-1.500V12h-3v11H9V12H6v11z"/>' }
const ZWECKE = ['nahrung', 'alkohol', 'kleidung', 'wohnen', 'energie', 'moebel', 'gesundheit', 'verkehr', 'telefon', 'freizeit', 'gaststaette', 'sonstiges']
const GRUPPEN = [...Array.from({ length: 9 }, (_, i) => `${i + 1}. Zehntel`), '91 bis 95 %', '96 bis 99 %', 'Oberstes 1 %']
const RAUF = '#0f5b3e', RUNTER = '#c4291c'
const kopfNetto = EINKOMMEN0.map((e, g) => (e.netto * 1000) / (EINWOHNER * (kal.gruppen[g].anteil as number)) / 12) // € je Kopf und Monat
/** Runde Einheit, sodass höchstens max Zeichen entstehen. */
const einheit = (x: number, max: number, stufen: number[]) => stufen.find((s) => x / s <= max) ?? stufen[stufen.length - 1]
/** Reihe gezählter Zeichen; das letzte ist angeschnitten. */
function reihe(name: string, n: number, farbe: string, g: number, links = false): string { const voll = Math.floor(n), rest = n - voll; let s = ''; for (let i = 0; i < voll + (rest > 0.04 ? 1 : 0); i++) { const t = i < voll ? 1 : rest, x = links ? `inset(0 0 0 ${(1 - t) * 100}%)` : `inset(0 ${(1 - t) * 100}% 0 0)`; s += `<svg viewBox="0 0 24 24" width="${g}" height="${g}" fill="${farbe}"${t < 1 ? ` style="clip-path:${x}"` : ''}>${Z[name]}</svg>` } return `<span class="b-r${links ? ' li' : ''}">${s}</span>` }
function mount(w: HTMLElement, k: Kern) {
  const weg: Aufraeumer = []
  w.innerHTML = `<header class="b-kopf"><h1>Was bedeutet das für die Menschen?</h1><div class="b-zeit"></div></header><aside class="b-hebel"></aside><main class="b-tafeln">
<section class="b-kz"><div class="b-haupt"><h2>BIP pro Kopf und Jahr</h2><strong></strong><p></p><div></div></div>${['pC', 'ydReal', 'u'].map((i) => { const z = KENNZAHLEN.find((x) => x.id === i)!; return `<div data-kz="${i}"><h2>${z.name}</h2><b></b><em></em></div>` }).join('')}</section>
<section class="b-arbeit"><h2>Arbeitsplätze</h2><p class="b-e"></p><div class="b-wer"></div></section>
<section class="b-korb"><h2>Der Einkauf für 100 €</h2><p class="b-e"></p><div class="b-zw"></div></section>
<section class="b-geld"><h2>Kaufkraft je Kopf und Monat</h2><p class="b-e"></p><div class="b-gr"></div></section>
<section class="b-staat"><h2>Budget des Staates</h2><p class="b-e"></p><div></div></section></main>`
  const $ = <E extends Element>(s: string) => w.querySelector(s) as E
  $('.b-hebel').append(hebelliste(k, weg, ['Geldpolitik', 'Arbeit', 'Verbrauch'])); $('.b-zeit').append(zeitregler(k, weg))
  const setz = (s: string, h: string) => { const e = $<HTMLElement>(s); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h } }
  const legende = (n: string, t: string) => `<svg viewBox="0 0 24 24" width="20" height="20">${Z[n]}</svg> = ${t}`
  let letzte = 0
  const male = () => {
    const t = performance.now(); if (t - letzte < 50 && k.bewegung > 0.02) return; letzte = t
    const kopf = (BIP_KOPF * k.w('y')) / 100, ek = einheit(Math.abs(kopf), 12, [10, 20, 50, 100, 200, 500, 1000])
    $('.b-haupt strong').textContent = KENNZAHLEN[0].stand(k); setz('.b-haupt p', `${vz(kopf, 0)} € gegenüber dem Ausgangspfad.${Math.abs(kopf) >= 1 ? ` ${legende('muenze', `${ek} €`)}` : ''}`); setz('.b-haupt div', reihe('muenze', Math.abs(kopf) / ek, kopf > 0 ? RAUF : RUNTER, 34))
    for (const i of ['pC', 'ydReal', 'u']) { const z = KENNZAHLEN.find((x) => x.id === i)!; $(`[data-kz=${i}] b`).textContent = i === 'u' ? z.stand(k) : z.aenderung(k); $(`[data-kz=${i}] em`).textContent = i === 'u' ? z.aenderung(k) : i === 'pC' ? 'gegenüber dem Ausgangspfad' : 'real, alle Haushalte' }
    // Arbeitsplätze nach Branche, links verloren, rechts gewonnen
    const st = (k.jetzt?.branchen.stellen ?? []).map((r, j) => ({ n: kal.branchen[j].name as string, v: k.bei(r) * 1000 })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 8), eA = einheit(Math.max(...st.map((x) => Math.abs(x.v)), 1), 8, [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000])
    const sum = Math.round((kal.arbeit.erwerbstaetige * 1e4 * k.w('e')) / 1000) * 1000
    setz('.b-arbeit .b-e', `${sum === 0 ? 'Kaum eine Änderung.' : `Zusammen ${vz(sum, 0)} Stellen.`} ${legende('mensch', `${zahl(eA, 0)} Stellen`)}`)
    setz('.b-wer', st.map((x) => `<div><span class="b-l">${x.v < 0 ? reihe('mensch', -x.v / eA, RUNTER, 26, true) : ''}</span><span class="b-n">${esc(x.n)}</span><span>${x.v > 0 ? reihe('mensch', x.v / eA, RAUF, 26) : ''}</span></div>`).join(''))
    const eu = (k.jetzt?.gruppen ?? []).map((r, g) => (k.bei(r) / 100) * kopfNetto[g]), eG = einheit([...eu.map(Math.abs)].sort((a, b) => b - a)[2] ?? 1, 9, [0.5, 1, 2, 5, 10, 20, 50, 100])
    setz('.b-geld .b-e', `Verfügbares Einkommen nach Preisen, vom ärmsten zum reichsten Teil. ${legende('muenze', `${zahl(eG, eG < 1 ? 1 : 0)} €`)}`)
    setz('.b-gr', eu.map((x, g) => { const n = Math.abs(x) / eG, m = Math.min(n, 9); return `<div><span class="b-o">${x > 0 ? (n > 9 ? '<i>…</i>' : '') + reihe('muenze', m, RAUF, 25) : ''}</span><b>${vz(x, Math.abs(x) < 9.95 ? 1 : 0)} €</b><span class="b-u">${x < 0 ? reihe('muenze', m, RUNTER, 25) + (n > 9 ? '<i>…</i>' : '') : ''}</span><small>${GRUPPEN[g]}</small></div>` }).join(''))
    const pr = (k.jetzt?.zwecke.preis ?? []).map((r) => k.bei(r))
    setz('.b-korb .b-e', 'Was heute 100 € kostet, kostet dann so viel. Dunkel: teurer. Rot: billiger.')
    setz('.b-zw', pr.map((p, z) => `<div class="${p > 0.05 ? 'teurer' : p < -0.05 ? 'billiger' : ''}"><svg viewBox="0 0 24 24">${Z[ZWECKE[z]]}</svg><b>${zahl(100 + p, 2)} €</b><small>${esc(kal.zwecke[z].name)}</small></div>`).join(''))
    const s = k.w('saldo'), eS = einheit(Math.abs(s), 16, [0.1, 0.2, 0.5, 1, 2]); setz('.b-staat .b-e', `${vz(s, 1)} Mrd. € im Jahr, Schuldenquote ${vz(k.w('schuldenquote'), 1)} Punkte. ${legende('akte', `${zahl(eS, eS < 1 ? 1 : 0)} Mrd. €`)}`); setz('.b-staat div', reihe('akte', Math.abs(s) / eS, s > 0 ? RAUF : RUNTER, 34))
  }
  weg.push(k.bild(male)); const u = window.setInterval(() => { if (k.bewegung < 0.02 && k.jetzt) male() }, 400)
  return () => { weg.forEach((f) => f()); clearInterval(u) }
}
export const entwurf: Entwurf = { id: 'bild', name: 'Bildstatistik', satz: 'Folgen für Menschen, gezählt in Figuren und Münzen, nach der Wiener Bildstatistik von Neurath und Arntz.', stark: 'Versteht jeder ohne Vorwissen; passt am besten zum Buch.', schwach: 'Zeigt Folgen, kaum Mechanik.', grund: '#e9eee4', mount, css: `
.d-bild{--grund:#f4f5f0;--tinte:#161616;--tinte2:#54564f;--li:#bfc2b8;--an:#c4291c;--kn:18px;font-family:Jost,sans-serif;font-size:16.5px;display:grid;grid-template-columns:300px minmax(0,1fr)}
.b-kopf{grid-column:1/-1;background:#c4291c;color:#fff;--tinte:#fff;--tinte2:#ffdcd8;--li:#ef8a80;--knf:#fff;--grund:#c4291c;padding:20px 32px;display:grid;grid-template-columns:auto minmax(300px,640px);justify-content:space-between;gap:36px;align-items:center}.b-kopf h1{font-size:34px;font-weight:600;letter-spacing:-.02em;line-height:1.1;text-wrap:balance}.b-kopf :focus-visible{outline-color:#fff}
.b-hebel{padding:18px 22px 40px 32px;background:#fff}
.b-tafeln{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));align-content:start}.b-tafeln section{padding:22px 28px 26px;border-bottom:3px solid #161616}.b-tafeln h2{font-size:21px;font-weight:600;letter-spacing:-.01em;line-height:1.2}.b-e{color:var(--tinte2);margin:2px 0 14px}.b-e svg,.b-haupt p svg{vertical-align:-4px;margin-left:8px}
.b-kz{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,2.2fr) repeat(3,minmax(0,1fr));gap:28px}.b-haupt strong{font-size:58px;font-weight:600;letter-spacing:-.035em;line-height:1.1}.b-haupt div{min-height:38px;margin-top:8px}.b-kz>[data-kz]{border-left:1px solid #161616;padding-left:20px}.b-kz h2{font-size:18px}.b-kz>[data-kz] b{font-size:34px;font-weight:600;letter-spacing:-.02em;display:block;margin-top:4px}.b-kz em{font-style:normal;color:var(--tinte2)}
.b-r{display:inline-flex;flex-wrap:wrap;gap:3px}.b-r svg{flex:none}
.b-arbeit{grid-column:1/8;border-right:3px solid #161616}.b-wer>div{display:grid;grid-template-columns:minmax(0,1fr) 176px minmax(0,1fr);align-items:center;min-height:36px;border-top:1px solid var(--li)}.b-l{text-align:right}.b-l .b-r{justify-content:flex-end}.b-n{text-align:center;font-size:15px;line-height:1.15;padding:4px 8px}.b-arbeit .b-r{flex-wrap:nowrap;gap:1px}
.b-korb{grid-column:8/-1}.b-zw{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px 8px}.b-zw div{text-align:center}.b-zw svg{width:42px;height:42px;fill:#8d9086}.b-zw .teurer svg{fill:#161616}.b-zw .billiger svg{fill:#c4291c}.b-zw b{display:block;font-weight:600;font-size:17px}.b-zw small{font-size:13.5px;line-height:1.15;display:block;color:var(--tinte2)}
.b-geld{grid-column:1/-1;border-bottom:3px solid #161616}.b-gr{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:minmax(30px,auto) auto minmax(20px,auto) auto;gap:0 6px}.b-gr>div{display:grid;grid-row:span 4;grid-template-rows:subgrid;text-align:center;justify-items:center}.b-o{display:flex;flex-direction:column;justify-content:flex-end;align-items:center}.b-u{display:flex;flex-direction:column;align-items:center}.b-gr .b-r{flex-direction:column;gap:1px;align-items:center}.b-o .b-r{flex-direction:column-reverse}.b-gr b{border-block:2px solid #161616;width:100%;font-weight:600;padding:3px 0;margin:5px 0;font-size:16px;white-space:nowrap}.b-gr small{font-size:13.5px;line-height:1.15}.b-gr i{font-style:normal;line-height:.6;height:12px}
.b-staat{grid-column:1/-1}.b-staat>div{min-height:38px}
@media(max-width:1100px){.b-kz{grid-template-columns:repeat(3,minmax(0,1fr))}.b-haupt{grid-column:1/-1}.b-arbeit,.b-korb{grid-column:1/-1;border-right:0}}
@media(max-width:760px){.d-bild{display:block}.b-kopf{display:block;padding:18px 16px}.b-zeit{margin-top:12px}.b-hebel{padding:12px 16px}.b-tafeln{display:block}.b-tafeln section{padding:18px 16px}.b-kz{grid-template-columns:1fr 1fr 1fr;gap:14px}.b-kz>[data-kz]{padding-left:10px}.b-kz>[data-kz] b{font-size:22px}.b-kz h2{font-size:15px}.b-kz em{font-size:13px}.b-haupt strong{font-size:44px}.b-gr{grid-template-columns:repeat(12,72px);overflow-x:auto}.b-wer>div{grid-template-columns:minmax(0,1fr) 116px minmax(0,1fr)}.b-arbeit .b-r{flex-wrap:wrap}}
` }
