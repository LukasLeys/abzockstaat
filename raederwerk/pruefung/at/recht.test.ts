import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { SKALA } from '../../src/modell/modell.ts'
import { abrechnen, monatsnetto, RECHT, sozialbeitraege } from '../../src/land/at/recht.ts'
import type { Haushalt } from '../../src/land/typen.ts'

const ref = JSON.parse(readFileSync(new URL('referenz_wko.json', import.meta.url), 'utf8'))
test(`Lohnabrechnung: ${ref.zeilen.length} Monatslöhne gegen die Tabelle der Wirtschaftskammer`, () => {
  for (const [brutto, netto, nettoAVAB, sv, aufwand] of ref.zeilen) {
    const a = monatsnetto(brutto, RECHT), b = monatsnetto(brutto, RECHT, 1)
    assert.ok(Math.abs(a.netto - netto) < 0.011, `${brutto}: ${a.netto} statt ${netto}`)
    assert.ok(Math.abs(b.netto - nettoAVAB) < 0.011, `${brutto} mit AVAB: ${b.netto} statt ${nettoAVAB}`)
    assert.ok(Math.abs(a.sv - sv) < 0.011, `${brutto} SV: ${a.sv} statt ${sv}`)
    // Laufender Bezug (12 statt 14 Monate, samt Wohnbauförderung) plus Mitarbeitervorsorge, FLAF, Kommunalsteuer
    const ag = Math.min(brutto, RECHT.hbg_m) * (brutto <= RECHT.geringfuegig_m ? RECHT.ag.uv : Object.values(RECHT.ag).reduce((x, y) => x + y, 0))
    const dg = brutto * (1 + 0.0153 + 0.037 + 0.03) + ag
    assert.ok(dg / aufwand > 0.996 && dg / aufwand < 1.001, `${brutto} Aufwand: ${dg} statt ${aufwand}`) // Zuschlag der Wirtschaftskammer ist je Land verschieden
  }
})
const hh = (x: Partial<Haushalt>): Haushalt => ({ erwachsene: 1, kinder: 0, lohn: [0, 0], selbst: 0, rente: 0, kapital: 0, warmmiete_m: 0, ...x })
test('Jahresrechnung: 2.600 Euro brutto ergeben 27.680,90 Euro netto', () => {
  // Einbehalt des Betriebs; die Veranlagung kann zusätzlich etwas zurückbringen
  const m = monatsnetto(2600, RECHT), s = sozialbeitraege(14 * 2600, RECHT), sonder = 5200 - s.anSonder - 0.06 * (5200 - s.anSonder - 620)
  assert.ok(Math.abs(12 * m.netto + sonder - 27680.9) < 0.2, String(12 * m.netto + sonder))
})
test('Familienbonus, Mindestsicherung und Ausgleichszulage nach dem Gesetz', () => {
  const a = abrechnen(hh({ erwachsene: 2, lohn: [60000, 60000] }), RECHT), b = abrechnen(hh({ erwachsene: 2, kinder: 2, lohn: [60000, 60000] }), RECHT)
  assert.ok(Math.abs(a.einkommensteuer - b.einkommensteuer - 2 * 2000.16) < 0.01, 'voller Familienbonus')
  assert.ok(Math.abs(abrechnen(hh({}), RECHT).netto - 12 * 1229.89) < 0.01, 'Sozialhilfe allein')
  assert.equal(abrechnen(hh({ ohneHilfe: true }), RECHT).grundsicherung, 0)
  const p = abrechnen(hh({ rente: 14 * 1000 }), RECHT)
  assert.ok(Math.abs(p.grundsicherung - 14 * 308.39 * 0.94) < 0.01, 'Ausgleichszulage nach Krankenversicherung')
})
test('Netto steigt mit dem Brutto', () => {
  for (const kinder of [0, 2]) for (let l = 24000, vor = 0; l < 250000; l += 500) {
    const n = abrechnen(hh({ kinder, lohn: [l, 0], ohneHilfe: true }), RECHT).netto
    // Kleine Sprünge an den Staffelgrenzen der Arbeitslosenversicherung stehen so im Gesetz
    assert.ok(n > vor - 250, `${l}: ${n} nach ${vor}`); vor = n
  }
})
test('Hochrechnung der Haushaltsschicht liegt vor der Anpassung nahe an der Gesamtrechnung', () => {
  for (const k of ['steuer', 'lohn', 'beitragAN', 'grundsicherung'] as const) assert.ok(Math.abs(SKALA[k] - 1) < 0.1, `${k}: Faktor ${SKALA[k]}`)
  assert.ok(Math.abs(SKALA.beitragAG - 1) < 0.2)
})
