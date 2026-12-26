import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ANZAHL_GLEICHUNGEN, bilanz, buchung, GLEICHUNGEN, rechne, SEKTOREN, VOR } from '../../src/modell/modell.ts'
import { F, kal, PARAMETER } from '#land'
import type { Szenario } from '../../src/modell/szenario.ts'

const FAELLE: [string, Partial<Szenario>][] = F.id === 'at' ? [
  ['ohne Hebel', {}],
  ['Leitzins dauerhaft +1', { hebel: { leitzins: 3.75 } }],
  ['Mindestlohn 2.000 und Lohnrunde', { hebel: { mindestlohn: 2000, kvlohn: 1 } }],
  ['Umsatzsteuer 22, Lebensmittel 0', { hebel: { mwst: 22, mwstLm: 0 } }],
  ['Tarif, 13. und 14. Gehalt, Familienbonus', { hebel: { satz40: 45, grundfreibetrag: 15000, sechstel: 0, familienbonus: 1000, kest: 30 } }],
  ['Pensionsbeitrag 25', { hebel: { rente: 25 } }],
  ['Pensionen, Ausgleich über Beiträge', { hebel: { rentenniveau: 105 }, sozialversicherung: 'beitrag' }],
  ['Lohnabgaben gestrichen', { hebel: { flaf: 0, kommunal: 0 } }],
  ['Lohnabgaben gesenkt, Umsatzsteuer', { hebel: { flaf: 2 }, finanzierung: 'mwst' }],
  ['Staatskonsum, Steuer', { hebel: { staatskonsum: 1 }, finanzierung: 'est' }],
  ['Steuersenkung, Kürzung', { hebel: { grundfreibetrag: 15000 }, finanzierung: 'kuerzung' }],
  ['Energiepreis und Weltnachfrage', { hebel: { energiepreis: 100, weltnachfrage: -10 } }],
  ['Körperschaftsteuer', { hebel: { koerperschaft: 27 }, zinsregel: true, tarifAufRaedern: true }],
] : [
  ['ohne Hebel', {}],
  ['Leitzins dauerhaft +1', { hebel: { leitzins: 3.75 } }],
  ['Mindestlohn 16', { hebel: { mindestlohn: 16 } }],
  ['Mehrwertsteuer 22', { hebel: { mwst: 22 } }],
  ['Spitzensatz und Grundfreibetrag', { hebel: { spitzensatz: 49, grundfreibetrag: 15000 } }],
  ['Rentenbeitrag 21', { hebel: { rente: 21 } }],
  ['Rentenbeitrag 21, Ausgleich über Beiträge', { hebel: { rentenniveau: 105 }, sozialversicherung: 'beitrag' }],
  ['Staatskonsum, Steuer', { hebel: { staatskonsum: 1 }, finanzierung: 'est' }],
  ['Staatskonsum, Mehrwertsteuer', { hebel: { staatsinvest: 1 }, finanzierung: 'mwst' }],
  ['Steuersenkung, Kürzung', { hebel: { grundfreibetrag: 15000 }, finanzierung: 'kuerzung' }],
  ['Energiepreis und Weltnachfrage', { hebel: { energiepreis: 100, weltnachfrage: -10 } }],
  ['Unternehmensteuern', { hebel: { koerperschaft: 25, gewerbe: 500 }, zinsregel: true, tarifAufRaedern: true }],
]
for (const [name, s] of FAELLE) {
  test(`Buchhaltung geht auf: ${name}`, () => {
    const z = rechne(s)
    assert.ok(z.konvergiert, 'Lösung gefunden')
    const b = bilanz(z)
    for (let t = VOR; t < VOR + 40; t++) {
      const m = buchung(z, t)
      for (const zeile of m.zeilen) {
        const summe = SEKTOREN.reduce((a, k) => a + zeile.werte[k], 0)
        assert.ok(Math.abs(summe) < 1e-6, `${zeile.name} in Quartal ${t - VOR}: ${summe}`)
      }
      // Staatssaldo der Simulation gleich Saldo aus der Transaktionsmatrix
      const staat = m.saldo.GK + m.saldo.SV - kal.konten.b9.GK - kal.konten.b9.SV
      assert.ok(Math.abs(staat - z.v.saldo[t]) < 0.5, `Staatssaldo Quartal ${t - VOR}: ${staat} gegen ${z.v.saldo[t]}`)
      // Die nicht eigens gerechnete letzte Bilanzzeile (Zentralbank) geht von selbst auf
      assert.ok(Math.abs(b[t - VOR].probe) < 1e-5, `Zentralbank ${b[t - VOR].probe}`)
      for (const zeile of b[t - VOR].zeilen) assert.ok(Math.abs(SEKTOREN.reduce((a, k) => a + zeile.werte[k], 0)) < 1e-5, zeile.name)
    }
  })
}
test('Ohne Hebel bewegt sich nichts', () => {
  const z = rechne()
  for (const g of GLEICHUNGEN) for (const r of 'n' in g ? z.vek[g.id] : [z.v[g.id]]) for (const x of r) assert.ok(Math.abs(x) < 1e-7, `${g.id}: ${x}`)
})
test('Jede Gleichung nennt nur vorhandene Größen und Parameter', () => {
  const ids = new Set(GLEICHUNGEN.map((g) => g.id))
  assert.equal(ids.size, GLEICHUNGEN.length, 'Kennungen sind eindeutig')
  assert.ok(ANZAHL_GLEICHUNGEN >= 150)
  const benutzt = new Set<string>()
  for (const g of GLEICHUNGEN) {
    for (const v of g.von) assert.ok(ids.has(v), `${g.id} verweist auf ${v}`)
    for (const p of g.param) { assert.ok(p in PARAMETER, `${g.id} verweist auf ${p}`); benutzt.add(p) }
  }
  for (const p of Object.keys(PARAMETER)) assert.ok(benutzt.has(p), `Parameter ${p} gehört zu keiner Gleichung`)
})
