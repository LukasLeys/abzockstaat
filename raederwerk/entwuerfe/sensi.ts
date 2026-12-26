/** Rechnet beim Bauen die Empfindlichkeit aller Kennzahlen auf jeden Hebel, je Standardschritt. */
import { HEBEL } from '#land'
import { rechne } from '../src/modell/modell.ts'
import { alleReihen } from './arbeiter.ts'
import { SCHRITT } from './schritte.ts'
const ids = ['y', 'pC', 'w', 'ydReal', 'nettoReal', 'e', 'u', 'c', 'iu', 'iw', 'x', 'm', 'gewinn', 'hauspreis', 'aktien', 'kurs', 'langzins', 'zUN', 'zWohn', 'kreditUN', 'kreditWohn', 'saldo', 'schuldenquote', 'steuereinnahmen', 'gini', 'luecke', 'inflation', 'g', 'leitzins', 'kreditKonsum']
const aus: Record<string, Record<string, number[]>> = {}
for (const [k, h] of Object.entries(HEBEL)) {
  const r = alleReihen(rechne({ hebel: { [k]: h.basis + SCHRITT[k] } }))
  aus[k] = Object.fromEntries(ids.map((i) => [i, r[i].map((x) => +x.toPrecision(4))]))
}
console.log(JSON.stringify(aus))
