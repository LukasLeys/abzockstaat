/** Baut die zehn Entwürfe als eine eigenständige Datei nach dist/raederwerk-entwuerfe.html. Aufruf: npm run entwuerfe */
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
const hier = (p: string) => new URL(p, import.meta.url).pathname
const lauf = (p: string) => execFileSync(process.execPath, ['--conditions=at', hier(p)], { encoding: 'utf8', maxBuffer: 1e8 })
const buendel = async (p: string, define: Record<string, string>) => (await build({ entryPoints: [hier(p)], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, define, charset: 'utf8', conditions: ['at'] })).outputFiles[0].text
const SCHRIFTEN: [string, string, string][] = [['Archivo', 'archivo', 'wght'], ['Sofia Sans Semi Condensed', 'sofia-sans-semi-condensed', 'wght'], ['Overpass', 'overpass', 'wght'], ['Commissioner', 'commissioner', 'wght'], ['Schibsted Grotesk', 'schibsted-grotesk', 'wght'], ['Jost', 'jost', 'wght'], ['Familjen Grotesk', 'familjen-grotesk', 'wght'], ['Literata', 'literata', 'wght'], ['Hanken Grotesk', 'hanken-grotesk', 'wght'], ['Afacad', 'afacad', 'wght']]
const schriften = SCHRIFTEN.map(([n, p, a]) => `@font-face{font-family:"${n}";font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${readFileSync(hier(`../node_modules/@fontsource-variable/${p}/files/${p}-latin-${a}-normal.woff2`)).toString('base64')}) format("woff2")}`).join('')
const [arbeiter, sensi, null_] = await Promise.all([buendel('arbeiter.ts', {}), lauf('sensi.ts'), lauf('null.ts')])
const bilder = existsSync(hier('bilder')) ? Object.fromEntries(readdirSync(hier('bilder')).map((f) => [f.split('.')[0], `data:image/jpeg;base64,${readFileSync(hier(`bilder/${f}`)).toString('base64')}`])) : {}
const js = await buendel('seite.ts', { ARBEITER: JSON.stringify(arbeiter), SENSI: sensi.trim(), NULLLAUF: null_.trim(), BILDER: JSON.stringify(bilder) })
mkdirSync(hier('../dist'), { recursive: true })
const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Räderwerk: zehn Entwürfe</title><style>${schriften}${readFileSync(hier('basis.css'), 'utf8')}</style></head><body><nav id="wahl" aria-label="Entwürfe"></nav><main id="haupt"></main><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`
writeFileSync(hier('../dist/raederwerk-entwuerfe.html'), html); console.log(Math.round(html.length / 1024), 'KB')
