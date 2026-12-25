/** Rechnet das Unsicherheitsband im Hintergrund. */
import { bandLaeufe } from '../modell/ausgabe.ts'
self.onmessage = (m: MessageEvent) => {
  const { szenario, parameter } = m.data
  const g = bandLaeufe(szenario, parameter)
  let r = g.next(), n = 0
  while (!r.done) { if (++n % 20 === 0) self.postMessage({ stand: r.value }); r = g.next() }
  self.postMessage({ band: r.value })
}
