/** Baut beide Fassungen als je eine eigenständige HTML-Datei nach dist/. Aufruf: node bauen.ts */
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gegenproben } from './pruefung/empirie.ts'
import { REFERENZ } from './pruefung/referenz_bundesbank.ts'
import { rechne, VOR } from './src/modell/modell.ts'

const lies = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
const buendel = async (eingang: string, define: Record<string, string>) =>
  (await build({ entryPoints: [new URL(eingang, import.meta.url).pathname], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, define, charset: 'utf8' })).outputFiles[0].text

// Prüfergebnisse werden beim Bauen frisch gerechnet, damit die Seite nie veraltete Angaben zeigt
const jahr = (r: Float64Array, a: number) => { let s = 0; for (let q = 0; q < 4; q++) s += r[VOR + 4 * (a - 1) + q]; return (100 * s) / 4 }
const NAMEN: Record<string, string> = { y: 'BIP', pC: 'Verbraucherpreise', iu: 'Unternehmensinvestitionen', iw: 'Wohnungsbau' }
const bericht = {
  bundesbank: REFERENZ.map((r) => { const z = rechne(r.szenario); return { name: r.name, zeilen: r.ziele.map(([id, art, soll]) => {
    const w = [1, 2, 3, 4, 5].map((a) => jahr(z.v[id], a))
    return { groesse: `${NAMEN[id]}, ${art === 'min' ? 'Tiefpunkt' : `Jahr ${art}`}`, soll, ist: +(art === 'min' ? Math.min(...w) : w[art - 1]).toFixed(2) } }) } }),
  empirie: gegenproben(),
}
const schrift = readFileSync(new URL('../website/schrift/archivo-latin.woff2', import.meta.url)).toString('base64')
const arbeiter = await buendel('src/oberflaeche/arbeiter.ts', {})
const stil = lies('src/oberflaeche/stil.css').replace('SCHRIFT', `data:font/woff2;base64,${schrift}`)

for (const privat of [false, true]) {
  const js = await buendel('src/oberflaeche/seite.ts', { PRIVAT: String(privat), ARBEITER: JSON.stringify(arbeiter), BERICHT: JSON.stringify(bericht) })
  const html = lies('src/oberflaeche/seite.html')
    .replaceAll('TITEL', privat ? 'Räderwerk, private Fassung' : 'Räderwerk')
    .replace('/*STIL*/', () => stil).replace('/*SKRIPT*/', () => js.replaceAll('</script', '<\\/script'))
    .replace('<body>', privat ? '<body class="privat">\n<!-- nicht öffentlich ausliefern -->' : '<body>')
    .replace('<!--ROBOTS-->', privat ? '<meta name="robots" content="noindex,nofollow">' : '')
  const ordner = new URL(`dist/${privat ? 'privat' : 'oeffentlich'}/`, import.meta.url)
  mkdirSync(ordner, { recursive: true })
  writeFileSync(new URL('index.html', ordner), html)
  console.log(privat ? 'privat' : 'öffentlich', Math.round(html.length / 1024), 'KB')
}
