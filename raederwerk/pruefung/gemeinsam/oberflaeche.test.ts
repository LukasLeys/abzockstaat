import assert from 'node:assert/strict'
import { test } from 'node:test'
import { REIHEN } from '../../src/modell/ausgabe.ts'
import { GLEICHUNGEN } from '../../src/modell/modell.ts'
import { HEBEL, LEER, type HebelName, type Szenario } from '../../src/modell/szenario.ts'
import { RAEDER, VERBINDUNGEN, VERBINDUNGEN_KLEIN } from '../../src/oberflaeche/raeder.ts'
import { dekodieren, kodieren } from '../../src/oberflaeche/teilen.ts'

test('Teilen-Link gibt jedes Szenario unverändert zurück', () => {
  for (const seite of ['min', 'max'] as const) {
    const s: Szenario = { ...LEER, hebel: {}, dauer: {}, finanzierung: 'mwst', sozialversicherung: 'beitrag', zinsregel: true, tarifAufRaedern: true }
    for (const k of Object.keys(HEBEL) as HebelName[]) if (HEBEL[k]![seite] !== HEBEL[k]!.basis) s.hebel[k] = HEBEL[k]![seite]
    s.dauer.leitzins = 4
    const text = kodieren(s)
    assert.match(text, /^[a-zA-Z0-9-]+$/)
    assert.deepEqual(dekodieren(text, true), s)
  }
})
test('Kaputte Links und äußere Schocks in der öffentlichen Fassung werden ignoriert', () => {
  assert.deepEqual(dekodieren('s-leitzins-abc--constructor-1--energiepreis-100', false).hebel, {})
  assert.equal(dekodieren('s-mindestlohn-9999', false).hebel.mindestlohn, HEBEL.mindestlohn!.max)
})
test('Räder und Verbindungen gibt es als Reihe und Gleichung', () => {
  const g = new Map(GLEICHUNGEN.map((x) => [x.id, x]))
  for (const r of RAEDER) { assert.ok(REIHEN.some((x) => x.id === r.id), `Reihe ${r.id}`); assert.ok(g.has(r.id), `Gleichung ${r.id}`) }
  // Jede gezeichnete Verbindung muss im Gleichungssystem in höchstens fünf Schritten bestehen
  for (const [a, b] of [...VERBINDUNGEN, ...VERBINDUNGEN_KLEIN]) {
    let m = new Set([b]); let ok = false
    for (let i = 0; i < 5 && !ok; i++) { m = new Set([...m].flatMap((x) => g.get(x)?.von ?? [])); ok = m.has(a) }
    assert.ok(ok, `${a} → ${b}`)
  }
})
