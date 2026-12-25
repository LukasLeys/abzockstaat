import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rechne, VOR } from '../src/modell/modell.ts'
import { gegenproben } from './empirie.ts'
import { LOEHNE } from '../src/modell/mindestlohn.ts'
import kal from '../src/modell/kalibrierung.json' with { type: 'json' }

test('Empirische Bänder (Verfehlen wird ausgewiesen, nicht verboten)', (t) => {
  for (const g of gegenproben()) t.diagnostic(`${g.trifft ? 'getroffen' : 'VERFEHLT'}: ${g.name}: ${g.ist.toFixed(2)} ${g.einheit}, Band ${g.band.join(' bis ')}`)
})
test('Mindestlohn: Anteil betroffener Stellen wie beim IAB', () => {
  const anteil = (m: number) => kal.branchen.reduce((s, b, i) => s + (b.personen * LOEHNE[i].filter((x) => x < m).length) / LOEHNE[i].length, 0) / kal.branchen.reduce((s, b) => s + b.personen, 0)
  assert.ok(Math.abs(anteil(13.9) - 0.101) < 0.01, `unter 13,90: ${anteil(13.9)}`)
  assert.ok(Math.abs(anteil(14.6) - 0.121) < 0.01, `unter 14,60: ${anteil(14.6)}`)
})
const saldo = (s: Parameters<typeof rechne>[0], q = 1) => rechne(s).v.saldo[VOR + q]
test('Steueraufkommen je Hebel liegt in der bekannten Größenordnung', () => {
  const v = rechne({ hebel: { mwst: 20 } }).v.saldo[VOR + 1]
  assert.ok(v > 8 && v < 18, `ein Punkt Regelsatz: ${v}`) // amtlich rund 15 bis 16 Mrd. vor Rückwirkungen
  const ks = saldo({ hebel: { koerperschaft: 16 } })
  assert.ok(ks > 2 && ks < 6, `ein Punkt Körperschaftsteuer: ${ks}`)
  const rv = saldo({ hebel: { rente: 19.6 } })
  assert.ok(rv > 10 && rv < 22, `ein Punkt Rentenbeitrag: ${rv}`) // amtlich rund 19 bis 20 Mrd. vor Rückwirkungen
})
test('Vorzeichen: jeder Hebel wirkt in die erwartete Richtung', () => {
  const y = (s: Parameters<typeof rechne>[0], g = 'y', q = 11) => rechne(s).v[g][VOR + q]
  assert.ok(y({ hebel: { grundfreibetrag: 15000 } }, 'ydReal') > 0)
  assert.ok(y({ hebel: { spitzensatz: 50 } }, 'ydReal') < 0)
  assert.ok(y({ hebel: { rente: 22 } }) < 0)
  assert.ok(y({ hebel: { mwst: 22 } }, 'pC') > 0)
  assert.ok(y({ hebel: { weltnachfrage: -10 } }) < 0)
  assert.ok(y({ hebel: { energiepreis: 100 } }, 'pC') > 0)
  assert.ok(y({ hebel: { regelsatz: 700 } }, 'c') > 0)
  assert.ok(y({ hebel: { produktivitaet: 1 } }, 'potenzial') > 0)
  assert.ok(y({ hebel: { mindestlohn: 16 } }, 'pC') > 0)
})
test('Finanzierung: die Schuldenquote kehrt in rund fünf Jahren zurück', () => {
  for (const finanzierung of ['est', 'mwst', 'kuerzung'] as const) {
    const hebel = finanzierung === 'kuerzung' ? { grundfreibetrag: 15000 } : { staatsinvest: 1 }
    const frei = rechne({ hebel }).v.schuldenquote[VOR + 23], gebunden = rechne({ hebel, finanzierung }).v.schuldenquote
    assert.ok(Math.abs(gebunden[VOR + 23]) < 0.35 * Math.abs(frei), `${finanzierung}: ${(100 * gebunden[VOR + 23]).toFixed(2)} statt frei ${(100 * frei).toFixed(2)}`)
  }
})
