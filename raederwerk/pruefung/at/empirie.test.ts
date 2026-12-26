import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HEBEL } from '#land'
import { rechne, VOR } from '../../src/modell/modell.ts'
import type { HebelName } from '../../src/modell/szenario.ts'
import { gegenproben } from './gegenproben.ts'

test('Gegenproben (Verfehlen wird ausgewiesen, nicht verboten)', (t) => {
  for (const g of gegenproben()) t.diagnostic(`${g.trifft ? 'getroffen' : 'VERFEHLT'}: ${g.name}: ${g.ist.toFixed(2)} ${g.einheit}, Band ${g.band.join(' bis ')}`)
})
test('Steueraufkommen je Hebel liegt in der bekannten Größenordnung', () => {
  const ein = (hebel: Partial<Record<HebelName, number>>) => rechne({ hebel }).v.steuereinnahmen[VOR]
  const pruefe = (name: string, x: number, unten: number, oben: number) => assert.ok(x > unten && x < oben, `${name}: ${x.toFixed(2)} Mrd., erwartet ${unten} bis ${oben}`)
  pruefe('ein Punkt Umsatzsteuer', ein({ mwst: 21 }), 1.2, 2) // 39 Mrd. bei gemischten Sätzen
  pruefe('ein Punkt Körperschaftsteuer', ein({ koerperschaft: 24 }), 0.4, 0.8) // 11,9 bis 15,4 Mrd. bei 23 Prozent
  pruefe('ein Punkt FLAF', ein({ flaf: 4.7 }), 1.2, 2.1) // 7,2 Mrd. bei 3,7 Prozent
  pruefe('ein Punkt Kommunalsteuer', ein({ kommunal: 4 }), 1.1, 2)
  pruefe('ein Punkt Pensionsbeitrag', ein({ rente: 23.8 }), 1, 2.3)
  pruefe('Familienbonus gestrichen', ein({ familienbonus: 0 }), 1.7, 3)
})
test('Vorzeichen: jeder Hebel wirkt in die erwartete Richtung', () => {
  // Erwartete Richtung von Kaufkraft (k), Preisen (p) oder BIP (y) nach drei Jahren, wenn der Hebel steigt
  const soll: Partial<Record<HebelName, [string, 1 | -1]>> = {
    leitzins: ['y', -1], mindestlohn: ['pC', 1], kvlohn: ['ydReal', 1], grundfreibetrag: ['ydReal', 1], eingangssatz: ['ydReal', -1], satz30: ['ydReal', -1], satz40: ['ydReal', -1], satz48: ['ydReal', -1], spitzensatz: ['ydReal', -1], reichensatz: ['ydReal', -1],
    sechstel: ['ydReal', -1], kest: ['ydReal', -1], familienbonus: ['ydReal', 1], rente: ['y', -1], kranken: ['y', -1], arbeitslosen: ['y', -1], bemessung: ['ydReal', -1], flaf: ['y', -1], kommunal: ['y', -1], mwst: ['pC', 1], mwstErm: ['pC', 1], mwstLm: ['pC', 1], energiesteuer: ['pC', 1],
    koerperschaft: ['y', -1], regelsatz: ['ydReal', 1], kindergeld: ['ydReal', 1], rentenniveau: ['ydReal', 1], staatskonsum: ['y', 1], staatsinvest: ['y', 1], weltnachfrage: ['y', 1], energiepreis: ['pC', 1], wechselkurs: ['pC', -1], laufzeit: ['y', -1], produktivitaet: ['y', 1],
  }
  for (const [k, h] of Object.entries(HEBEL) as [HebelName, (typeof HEBEL)[keyof typeof HEBEL]][]) {
    const [r, s] = soll[k]!, x = rechne({ hebel: { [k]: h.basis + (h.max - h.basis) / 4 } }).v[r][VOR + 11]
    assert.ok(x * s > 0, `${k} auf ${r}: ${x}`)
  }
})
test('Extreme Stellungen aller Hebel bleiben lösbar', () => {
  for (const seite of ['min', 'max'] as const) for (const [k, h] of Object.entries(HEBEL)) assert.ok(rechne({ hebel: { [k]: h[seite] } }).konvergiert, `${k} ${seite}`)
})
test('Finanzierung: der Schuldenstand kehrt in rund fünf Jahren zurück', () => {
  for (const finanzierung of ['est', 'mwst', 'kuerzung'] as const) {
    const hebel = finanzierung === 'kuerzung' ? { grundfreibetrag: 15000 } : { staatsinvest: 1 }
    const frei = rechne({ hebel }).v.schulden[VOR + 23], gebunden = rechne({ hebel, finanzierung }).v.schulden[VOR + 23]
    assert.ok(Math.abs(gebunden) < 0.35 * Math.abs(frei), `${finanzierung}: ${gebunden.toFixed(2)} statt frei ${frei.toFixed(2)}`)
  }
})
