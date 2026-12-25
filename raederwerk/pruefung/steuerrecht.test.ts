import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { abrechnen, RECHT_2026 } from '../src/modell/recht.ts'
import { SKALA } from '../src/modell/modell.ts'

const ref = JSON.parse(readFileSync(new URL('referenz_gettsim.json', import.meta.url), 'utf8'))
test(`Steuerrecht: ${ref.haushalte.length} Musterhaushalte gegen GETTSIM`, () => {
  const fehler: string[] = []
  for (const h of ref.haushalte) {
    const a = abrechnen({ ...h, selbst: 0 }, RECHT_2026), s = h.soll
    const soll = a.brutto - s.est - s.kapst - s.sv + s.kg + s.grundsicherung + s.wohngeldkiz
    const toleranz = s.wohngeldkiz > 0 || a.wohngeldKiz > 0 ? 0.03 : 0.01
    if (Math.abs(a.netto / soll - 1) > toleranz) fehler.push(`${h.erwachsene}+${h.kinder} ${h.lohn} ${a.netto} statt ${soll}`)
  }
  assert.deepEqual(fehler, [])
})
test('Hochrechnung der Haushaltsschicht liegt vor der Anpassung nahe an der Gesamtrechnung', () => {
  for (const k of ['steuer', 'beitragAN', 'beitragAG'] as const) assert.ok(Math.abs(SKALA[k] - 1) < 0.1, `${k}: Faktor ${SKALA[k]}`)
  assert.ok(Math.abs(SKALA.lohn - 1) < 0.2)
})
