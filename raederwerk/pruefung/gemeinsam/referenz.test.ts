import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rechne, VOR } from '../../src/modell/modell.ts'
import { F, TEXTE } from '#land'
import { REFERENZ } from '#pruefung'

const jahr = (r: Float64Array, a: number) => { let s = 0; for (let q = 0; q < 4; q++) s += r[VOR + 4 * (a - 1) + q]; return (100 * s) / 4 }
for (const ref of REFERENZ)
  test(`Referenz ${TEXTE.vorbildKurz}: ${ref.name}`, () => {
    const z = rechne(ref.szenario)
    for (const [id, art, soll] of ref.ziele) {
      const w = [1, 2, 3, 4, 5].map((a) => jahr(z.v[id], a))
      const ist = art === 'min' ? Math.min(...w) : w[art - 1]
      // Toleranz ein Drittel, in Österreich 40 Prozent, weil die Vorbilder dort aus verschiedenen Modellen stammen; bei Werten nahe null zählt die Rundung der Quelle (0,01)
      assert.ok(Math.abs(ist - soll) <= Math.max(Math.abs(soll) * (F.id === 'at' ? 0.4 : 1 / 3), 0.015), `${id} Jahr ${art}: Soll ${soll}, Ist ${ist.toFixed(2)}`)
    }
  })
