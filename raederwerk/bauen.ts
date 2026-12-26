/** Baut beide Fassungen als je eine eigenständige HTML-Datei nach dist/, jede mit beiden Ländern. Aufruf: node bauen.ts */
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const LAENDER = ['at', 'de'] as const
const pfad = (p: string) => new URL(p, import.meta.url).pathname
const lies = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
const buendel = async (eingang: string, land: string, define: Record<string, string>) =>
  (await build({ entryPoints: [pfad(eingang)], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, define, charset: 'utf8', conditions: [land] })).outputFiles[0].text
const schrift = readFileSync(new URL('../website/schrift/archivo-latin.woff2', import.meta.url)).toString('base64')
// Prüfergebnisse werden beim Bauen frisch gerechnet, damit die Seite nie veraltete Angaben zeigt
const teile = await Promise.all(LAENDER.map(async (land) => ({
  land, arbeiter: await buendel('src/oberflaeche/arbeiter.ts', land, {}),
  bericht: execFileSync(process.execPath, [`--conditions=${land}`, pfad('pruefung/bericht.ts')], { encoding: 'utf8' }),
})))
const stil = lies('src/oberflaeche/stil.css').replace('SCHRIFT', `data:font/woff2;base64,${schrift}`)

for (const privat of [false, true]) {
  const seiten = await Promise.all(teile.map(async (t) => `${t.land}(){${await buendel('src/oberflaeche/seite.ts', t.land, { PRIVAT: String(privat), ARBEITER: JSON.stringify(t.arbeiter), BERICHT: t.bericht })}}`))
  // Land aus dem Link, sonst das zuletzt gewählte, sonst Österreich. Links ohne Landeskennung stammen aus der Zeit, als es nur Deutschland gab.
  const js = `{const L={${seiten.join(',')}};let l=(location.hash.match(/^#(at|de)/)||[])[1]||(location.hash.startsWith('#s-')?'de':'');if(!l)try{l=JSON.parse(localStorage.getItem('raederwerk-land'))}catch{}(L[l]||L.at)()}`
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
