/** Lauf ohne jede Änderung, für Vergleiche. */
import { lauf } from './arbeiter.ts'
import { LEER } from '../src/modell/szenario.ts'
console.log(JSON.stringify(lauf(LEER), (_, x) => (typeof x === 'number' ? +x.toPrecision(6) : x)))
