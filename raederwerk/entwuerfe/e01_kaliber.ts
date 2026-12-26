/** Entwurf 1: Uhrwerk in 3D. Unten kämmen die Räder wirklich, oben zeigt je ein Zifferblatt die Wirkung. */
import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ankunft, einheitVon, esc, GLEICHUNGEN, hebelliste, KENNZAHLEN, KURZ, skala, vz, zeitregler, type Aufraeumer, type Entwurf, type Kern } from './kern.ts'

// Rad, treibendes Rad, Zähne, Winkel. Die Lage ist so gesucht, dass alle Paare kämmen und sonst nichts anstößt.
const RAEDER: [string, string | null, number, number][] = [['y', null, 64, 5.6344], ['c', 'y', 44, 2.4489], ['iu', 'y', 42, 1.2968], ['iw', 'y', 36, 3.3557], ['x', 'y', 42, 0.3915], ['e', 'y', 44, 5.7315], ['saldo', 'y', 38, 4.1954], ['ydReal', 'c', 48, 2.691], ['pC', 'ydReal', 44, 3.6519], ['w', 'e', 40, 5.5963], ['u', 'e', 30, 4.5327], ['zUN', 'iu', 32, 6.77], ['gewinn', 'iu', 32, 2.4974], ['zWohn', 'iw', 34, 3.7618], ['hauspreis', 'iw', 32, 2.4983], ['langzins', 'zWohn', 32, 4.1635], ['leitzins', 'langzins', 42, 2.5476], ['kurs', 'x', 34, -0.5391], ['m', 'x', 34, 0.5247], ['schuldenquote', 'saldo', 34, 3.6826], ['g', 'saldo', 30, -0.5906], ['aktien', 'gewinn', 28, 3.1033], ['kreditWohn', 'hauspreis', 28, 3.6831], ['kreditUN', 'zUN', 28, 0.2289]]
type Rad = { id: string; z: number; r: number; x: number; y: number; vater?: Rad; w: number; unten: T.Object3D; oben: T.Group; bogen: T.Mesh; zeiger: T.Object3D; schild: HTMLElement; hub: number; letzt: number }
const BLAU = 0x1c4fa8, ROT = 0xb3262e

function zahnform(z: number): T.Shape {
  const r = z / 2, s = new T.Shape(), a = (2 * Math.PI) / z
  for (let i = 0; i < z; i++) for (const [w, rr] of [[-0.27, r - 1.15], [-0.2, r - 0.1], [-0.1, r + 0.85], [0.1, r + 0.85], [0.2, r - 0.1], [0.27, r - 1.15]] as const) { const m = (i + w) * a, x = Math.cos(m) * rr, y = Math.sin(m) * rr; if (i || w > -0.27) s.lineTo(x, y); else s.moveTo(x, y) }
  s.closePath()
  // Speichen: fünf Aussparungen
  const ri = r * 0.26, ra = r - 3.4, n = 5
  for (let i = 0; i < n; i++) { const m = (i / n) * 2 * Math.PI, h = Math.PI / n, d1 = 1.25 / ri, d2 = 1.25 / ra, p = new T.Path(); p.absarc(0, 0, ra, m - h + d2, m + h - d2, false); p.absarc(0, 0, ri, m + h - d1, m - h + d1, true); p.closePath(); s.holes.push(p) }
  return s
}
function mount(w: HTMLElement, k: Kern) {
  const weg: Aufraeumer = []
  w.innerHTML = `<aside class="k-hebel"><h1>Kaliber Österreich</h1><p>Stellen Sie einen Hebel. Das Werk läuft an, und jedes Zifferblatt zeigt, wie weit sein Rad ausschlägt.</p></aside>
<section class="k-buehne"><canvas aria-label="Räderwerk der Volkswirtschaft"></canvas><div class="k-schilder"></div><div class="k-karte" hidden></div></section>
<footer class="k-fuss"><div class="k-kz">${KENNZAHLEN.map((z) => `<div data-kz="${z.id}"><span>${z.name}</span><b></b><em></em></div>`).join('')}</div><div class="k-zeit"></div></footer>`
  const $ = <E extends Element>(s: string) => w.querySelector(s) as E
  $('.k-hebel').append(hebelliste(k, weg, ['Geldpolitik', 'Verbrauch'])); $('.k-zeit').append(zeitregler(k, weg))
  const cv = $<HTMLCanvasElement>('canvas'), buehne = $<HTMLElement>('.k-buehne'), schilder = $<HTMLElement>('.k-schilder')
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap
  const sz = new T.Scene(), pm = new T.PMREMGenerator(ren), umg = pm.fromScene(new RoomEnvironment(), 0.03); sz.environment = umg.texture; sz.environmentIntensity = 0.75
  const cam = new T.PerspectiveCamera(26, 1, 10, 2000)
  const sonne = new T.DirectionalLight(0xfff4e2, 2.3); sonne.position.set(-90, 90, 170); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); Object.assign(sonne.shadow.camera, { left: -170, right: 170, top: 130, bottom: -130, near: 10, far: 500 }); sonne.shadow.radius = 5; sonne.shadow.bias = -0.0004; sz.add(sonne, sonne.target)
  const messing = new T.MeshPhysicalMaterial({ color: 0xcfa75a, metalness: 1, roughness: 0.32, clearcoat: 0.25, clearcoatRoughness: 0.4 }), stahl = new T.MeshPhysicalMaterial({ color: 0xc9ced1, metalness: 1, roughness: 0.3 })
  const blatt = new T.MeshPhysicalMaterial({ color: 0xf6f5f0, metalness: 0, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.25 }), blau = new T.MeshPhysicalMaterial({ color: 0x20407c, metalness: 0.9, roughness: 0.25 }), rubin = new T.MeshPhysicalMaterial({ color: 0xc2123c, metalness: 0, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.94 })
  // Grundplatte mit Perlage
  const pc = document.createElement('canvas'); pc.width = pc.height = 256; { const c = pc.getContext('2d')!; c.fillStyle = '#c3c8c6'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const cx = x * 32 + (y % 2) * 16, cy = y * 32, g = c.createConicGradient(x + y, cx, cy); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? '#d4d9d7' : '#b2b8b6'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 19, 0, 7); c.fill() } }
  const pt = new T.CanvasTexture(pc); pt.wrapS = pt.wrapT = T.RepeatWrapping; pt.repeat.set(0.03, 0.03); pt.colorSpace = T.SRGBColorSpace
  const raeder: Rad[] = [], nach: Record<string, Rad> = {}
  for (const [id, v, z, w0] of RAEDER) {
    const r = z / 2, vater = v ? nach[v] : undefined, d = vater ? vater.r + r : 0, x = vater ? vater.x + d * Math.cos(w0) : 0, y = vater ? vater.y + d * Math.sin(w0) : 0
    const g = new T.Group(); g.position.set(x, y, 0)
    const geo = new T.ExtrudeGeometry(zahnform(z), { depth: 3, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.3, bevelSegments: 2, curveSegments: 20 }), unten = new T.Mesh(geo, raeder.length % 3 === 1 ? stahl : messing); unten.castShadow = unten.receiveShadow = true
    const oben = new T.Group(); oben.position.z = 5.2
    const rb = r * 0.77, scheibe = new T.Mesh(new T.CylinderGeometry(rb, rb, 1.1, 72), blatt); scheibe.rotation.x = Math.PI / 2; scheibe.castShadow = scheibe.receiveShadow = true
    const ring = new T.Mesh(new T.TorusGeometry(rb, 0.5, 12, 80), stahl); ring.position.z = 0.6; ring.castShadow = true
    const bogen = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: BLAU, side: T.DoubleSide, toneMapped: false })); bogen.position.z = 0.72
    for (let i = -4; i <= 4; i++) { const m = new T.Mesh(new T.BoxGeometry(i % 4 ? 0.28 : 0.55, i % 4 ? 1.1 : 1.8, 0.1), blau), a = Math.PI / 2 - (i / 4) * 2.2; m.position.set(Math.cos(a) * rb * 0.9, Math.sin(a) * rb * 0.9, 0.62); m.rotation.z = a - Math.PI / 2; oben.add(m) }
    const zeiger = new T.Group(), arm = new T.Mesh(new T.BoxGeometry(0.62, rb * 0.36, 0.42), blau); arm.position.y = rb * 0.72; arm.castShadow = true; zeiger.position.z = 1.25; zeiger.add(arm)
    oben.add(scheibe, ring, bogen, zeiger); g.add(unten, oben); sz.add(g)
    const st = document.createElement('button'); st.className = 'k-schild'; st.type = 'button'; st.innerHTML = `<b></b><span>${esc(KURZ[id])}</span>`; schilder.append(st)
    const rad: Rad = { id, z, r, x, y, vater, w: w0, unten, oben, bogen, zeiger, schild: st, hub: 0, letzt: 99 }; raeder.push(rad); nach[id] = rad
  }
  // Rubinlager auf freien Stellen der Platte
  for (const [x, y] of [[-128, 60], [84, 70], [88, -64], [-128, -70], [20, 80], [-60, -74]]) { const f = new T.Mesh(new T.CylinderGeometry(3.2, 3.2, 1.4, 40), messing), j = new T.Mesh(new T.SphereGeometry(2.2, 32, 16), rubin); f.rotation.x = Math.PI / 2; f.position.set(x, y, -1.6); j.position.set(x, y, -1.4); j.scale.z = 0.55; f.receiveShadow = true; sz.add(f, j) }
  const platte = new T.Mesh(new T.PlaneGeometry(900, 640), new T.MeshPhysicalMaterial({ map: pt, metalness: 0.55, roughness: 0.52 })); platte.position.set(-22, 5, -2.2); platte.receiveShadow = true; sz.add(platte)
  // Verbindungen des gewählten Rades
  const linien = new T.Group(); sz.add(linien)
  const mitte = new T.Vector3(-22, 4, 0); let dreh = 0, kipp = -0.3, zielD = 0, zielK = -0.3, wahl: string | null = null, antrieb = 0, breit = 1, hoch = 1, schmutz = true
  const groesse = () => { const b = buehne.getBoundingClientRect(); breit = b.width; hoch = b.height; ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.setSize(breit, hoch, false); cam.aspect = breit / hoch; cam.updateProjectionMatrix(); schmutz = true; an() }
  const kamera = () => { const passt = Math.max(84, 126 / cam.aspect), d = passt / Math.tan((13 * Math.PI) / 180) + 12; cam.position.set(mitte.x + Math.sin(dreh) * d * Math.cos(kipp), mitte.y + Math.sin(kipp) * d, Math.cos(dreh) * Math.cos(kipp) * d); cam.up.set(0, 1, 0); cam.lookAt(mitte) }
  const farbe = (v: number) => (v >= 0 ? BLAU : ROT)
  const werte = () => { for (const r of raeder) { const v = k.w(r.id), a = Math.max(-1, Math.min(1, v / (2 * skala(r.id)))) * 2.2; if (Math.abs(a - r.letzt) > 0.003) { r.letzt = a; const rb = r.r * 0.77; r.bogen.geometry.dispose(); r.bogen.geometry = new T.RingGeometry(rb * 0.62, rb * 0.83, 48, 1, a >= 0 ? Math.PI / 2 - a : Math.PI / 2, Math.max(0.001, Math.abs(a))); (r.bogen.material as T.MeshBasicMaterial).color.setHex(farbe(v)); r.zeiger.rotation.z = -a; schmutz = true } r.schild.firstElementChild!.textContent = vz(v, Math.abs(v) >= 9.95 ? 0 : 1); r.schild.dataset.r = v > 0.05 ? 'auf' : v < -0.05 ? 'ab' : '' }
    for (const z of KENNZAHLEN) { const e = $<HTMLElement>(`[data-kz=${z.id}]`); e.querySelector('b')!.textContent = z.stand(k); e.querySelector('em')!.textContent = z.id === 'saldo' ? '' : z.aenderung(k) }
    if (wahl) karte(); an() }
  const v3 = new T.Vector3()
  let laeuft = false, vor = 0
  const an = () => { if (!laeuft) { laeuft = true; vor = performance.now(); requestAnimationFrame(bild) } }
  const bild = (t: number) => {
    const dt = Math.min(0.05, (t - vor) / 1000); vor = t; let unruhe = 0
    antrieb += dt * k.bewegung * 1.5; if (k.bewegung > 0.002) unruhe = 1
    for (const [a, z] of [['d', zielD], ['k', zielK]] as const) { const x = a === 'd' ? dreh : kipp, d = z - x; if (Math.abs(d) > 1e-4) { unruhe = 1; if (a === 'd') dreh += d * 0.12; else kipp += d * 0.12 } }
    raeder[0].unten.rotation.z = antrieb
    for (const r of raeder) { if (r.vater) { const p = r.vater, f = p.unten.rotation.z; r.unten.rotation.z = r.w + Math.PI + ((r.w - f) * p.z) / r.z - Math.PI / r.z } const zh = wahl === r.id ? 9 : 0, d = zh - r.hub; if (Math.abs(d) > 0.01) { r.hub += d * 0.16; unruhe = 1 } r.oben.position.z = 5.2 + r.hub }
    if (unruhe || schmutz) { schmutz = false; kamera(); ren.render(sz, cam)
      for (const r of raeder) { v3.set(r.x, r.y - r.r * 0.03, 6.4 + r.hub).project(cam); r.schild.style.transform = `translate(-50%,-50%) translate(${(((v3.x + 1) / 2) * breit).toFixed(1)}px,${(((1 - v3.y) / 2) * hoch).toFixed(1)}px)`; v3.set(r.x + r.r, r.y, 6).project(cam); const px = Math.abs((v3.x + 1) / 2 * breit); void px } }
    if (unruhe || schmutz) requestAnimationFrame(bild); else laeuft = false
  }
  const kt = $<HTMLElement>('.k-karte')
  const karte = () => {
    const g = GLEICHUNGEN.find((x) => x.id === wahl)!, quellen = raeder.filter((r) => r.id !== wahl).map((r) => ({ id: r.id, x: k.durchgriff(r.id, wahl!) })).filter((x) => Math.abs(x.x) > 0.004).sort((a, b) => Math.abs(b.x) - Math.abs(a.x)).slice(0, 5), mx = Math.max(0.01, ...quellen.map((x) => Math.abs(x.x)))
    const an = ankunft(k.r(wahl!))
    const text = `<button type="button" class="k-zu" aria-label="Schließen"><svg viewBox="0 0 14 14"><path d="M2 2l10 10M12 2 2 12"/></svg></button><h2>${esc(g.name)}</h2><p class="k-gross">${vz(k.w(wahl!), 2)} ${einheitVon(wahl!)}</p><p>${esc(g.erklaerung)}</p>${an >= 0 ? `<p>Die halbe Wirkung ist nach ${an + 1} ${an ? 'Quartalen' : 'Quartal'} da.</p>` : ''}<h3>So viel fehlt, wenn dieses Rad stillsteht</h3><ul>${quellen.map((x) => `<li><span>${esc(KURZ[x.id])}</span><i style="--l:${Math.abs(x.x) / mx};background:${x.x > 0 ? '#1c4fa8' : '#b3262e'}"></i><b>${vz(x.x, 2)}</b></li>`).join('') || '<li>Kein anderes Rad wirkt spürbar.</li>'}</ul><h3>Formel</h3><p class="k-formel">${esc(g.formel)}</p>`
    if (kt.dataset.t !== text) { kt.dataset.t = text; kt.innerHTML = text; kt.querySelector('.k-zu')!.addEventListener('click', () => waehle(null)) }
  }
  const waehle = (id: string | null) => {
    wahl = id; kt.hidden = !id; linien.clear(); w.querySelectorAll('.k-schild').forEach((e) => e.classList.toggle('wahl', false)); if (id) { nach[id].schild.classList.add('wahl'); karte()
      const g = GLEICHUNGEN.find((x) => x.id === id)!, a = nach[id]
      for (const b of raeder) { const treibt = g.von.includes(b.id), folgt = GLEICHUNGEN.find((x) => x.id === b.id)!.von.includes(id); if (!treibt && !folgt) continue; const m = new T.QuadraticBezierCurve3(new T.Vector3(a.x, a.y, 14), new T.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, 40), new T.Vector3(b.x, b.y, 7)); const rohr = new T.Mesh(new T.TubeGeometry(m, 40, treibt ? 0.75 : 0.4, 10), treibt ? blau : stahl); rohr.castShadow = true; linien.add(rohr) } }
    schmutz = true; an()
  }
  raeder.forEach((r) => r.schild.addEventListener('click', () => waehle(wahl === r.id ? null : r.id)))
  let zug: [number, number, number, number] | null = null
  buehne.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button,.k-karte')) return; zug = [e.clientX, e.clientY, zielD, zielK]; buehne.setPointerCapture(e.pointerId) })
  buehne.addEventListener('pointermove', (e) => { if (!zug) return; zielD = Math.max(-0.7, Math.min(0.7, zug[2] - (e.clientX - zug[0]) * 0.003)); zielK = Math.max(-1, Math.min(0.25, zug[3] + (e.clientY - zug[1]) * -0.003)); an() })
  const los = () => { zug = null }; buehne.addEventListener('pointerup', los); buehne.addEventListener('pointercancel', los)
  const taste = (e: KeyboardEvent) => { if (e.key === 'Escape') waehle(null) }; document.addEventListener('keydown', taste)
  const ro = new ResizeObserver(groesse); ro.observe(buehne)
  weg.push(k.bild(werte), k.spaeter(() => wahl && karte()))
  return () => { weg.forEach((f) => f()); document.removeEventListener('keydown', taste); ro.disconnect(); umg.dispose(); pm.dispose(); sz.traverse((o) => { (o as T.Mesh).geometry?.dispose() }); ren.dispose(); ren.forceContextLoss() }
}
export const entwurf: Entwurf = { id: 'kaliber', name: 'Kaliber', satz: 'Das Räderwerk als Uhrwerk in 3D. Die Räder kämmen und drehen sich, Zifferblätter zeigen die Wirkung.', stark: 'Das Bild vom Räderwerk, wörtlich gebaut und drehbar.', schwach: 'Braucht einen großen Bildschirm; 24 von 79 Rädern sind zu sehen.', grund: '#c8cdcb', mount, css: `
.d-kaliber{--grund:#eef0ee;--tinte:#17201f;--tinte2:#55605e;--li:#b9c0be;--an:#1c4fa8;--r:20px;font-family:Archivo,sans-serif;font-size:15px;display:grid;grid-template-columns:318px minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;height:calc(100dvh - 52px);min-height:700px}
.k-hebel{padding:22px 22px 30px;overflow:auto;background:#f7f8f6}.k-hebel h1{font-size:25px;font-weight:760;letter-spacing:-.025em;line-height:1.1}.k-hebel>p{color:var(--tinte2);margin:8px 0 16px}
.k-buehne{position:relative;overflow:hidden;background:#bcc2c0;touch-action:none;cursor:grab}.k-buehne:active{cursor:grabbing}.k-buehne canvas{width:100%;height:100%;display:block}
.k-schilder{position:absolute;inset:0;pointer-events:none;overflow:hidden}.k-schild{position:absolute;left:0;top:0;pointer-events:auto;display:grid;justify-items:center;text-align:center;line-height:1.1;padding:6px 4px;border-radius:30px;color:#17201f}.k-schild b{font-size:clamp(13px,1.25vw,20px);font-weight:750}.k-schild span{font-size:clamp(9.5px,.72vw,12px);font-weight:600;max-width:9em}.k-schild[data-r=auf] b{color:#17438f}.k-schild[data-r=ab] b{color:#a01f27}.k-schild.wahl span{text-decoration:underline;text-underline-offset:3px}
.k-karte{position:absolute;right:18px;top:18px;width:320px;max-height:calc(100% - 36px);overflow:auto;background:#fbfbf9;border-radius:14px;padding:20px 22px;box-shadow:0 18px 40px -12px rgb(20 30 30/.45);cursor:auto}.k-karte h2{font-size:19px;font-weight:740;padding-right:28px;line-height:1.2}.k-karte h3{font-size:14px;margin:16px 0 6px;font-weight:700}.k-karte p{margin-top:8px;color:#3d4846}.k-karte .k-gross{font-size:32px;font-weight:760;color:#17201f;letter-spacing:-.02em;margin-top:4px}.k-karte ul{list-style:none;padding:0;display:grid;gap:7px}.k-karte li{display:grid;grid-template-columns:112px 1fr 52px;gap:8px;align-items:center;font-size:14px}.k-karte li i{height:9px;width:calc(var(--l)*100%);border-radius:2px}.k-karte li b{text-align:right}.k-karte .k-formel{font-size:14px;margin-top:0;overflow-wrap:anywhere}.k-zu{position:absolute;right:12px;top:12px;width:34px;height:34px;display:grid;place-items:center;border-radius:50%}.k-zu:hover{background:#e6e9e6}.k-zu svg{width:14px;stroke:currentColor;stroke-width:1.8;fill:none}
.k-fuss{grid-column:1/-1;background:#17201f;color:#eef0ee;padding:14px 26px 18px;--tinte:#eef0ee;--tinte2:#aab5b2;--li:#4b5755;--grund:#17201f;--knf:#eef0ee;--an:#9dbcf2;display:grid;gap:14px}.k-kz{display:grid;grid-template-columns:repeat(8,auto);justify-content:space-between;gap:10px 22px}.k-kz span{display:block;font-size:13px;color:#aab5b2}.k-kz b{font-size:20px;font-weight:700;letter-spacing:-.01em;white-space:nowrap}.k-kz em{font-style:normal;margin-left:7px;color:#d6dedb;font-size:14px;white-space:nowrap}
@media(max-width:1200px){.k-kz{grid-template-columns:repeat(4,auto)}}
@media(max-width:900px){.d-kaliber{display:flex;flex-direction:column;height:auto}.k-buehne{order:-1;height:46vh}.k-kz{grid-template-columns:1fr 1fr}.k-schild span{display:none}.k-karte{left:12px;right:12px;width:auto}.k-hebel{overflow:visible}}
` }
