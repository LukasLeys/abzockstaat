/** Szenario als kurzer Linkanhang, nur Buchstaben, Ziffern und Bindestriche. */
import { HEBEL, LEER, type HebelName, type Szenario } from '../modell/szenario.ts'

const zahl = (x: number) => String(+x.toFixed(4)).replace('-', 'm').replace('.', 'p')
const lies = (s: string) => Number(s.replace('m', '-').replace('p', '.'))
export function kodieren(s: Szenario): string {
  const t: string[] = []
  for (const [k, w] of Object.entries(s.hebel)) t.push(`${k}-${zahl(w!)}${s.dauer[k as HebelName] ? `-${s.dauer[k as HebelName]}` : ''}`)
  if (s.finanzierung !== 'schulden') t.push(`fin-${s.finanzierung}`)
  if (s.sozialversicherung === 'beitrag') t.push('sv-beitrag')
  if (s.zinsregel) t.push('zinsregel-1')
  if (s.tarifAufRaedern) t.push('raeder-1')
  return t.length ? 's-' + t.join('--') : ''
}
export function dekodieren(hash: string, extern: boolean): Szenario {
  const s: Szenario = { ...LEER, hebel: {}, dauer: {} }
  if (!hash.startsWith('s-')) return s
  for (const teil of hash.slice(2).split('--')) {
    const [k, w, d] = teil.split('-')
    if (k === 'fin' && ['est', 'mwst', 'kuerzung'].includes(w)) s.finanzierung = w as Szenario['finanzierung']
    else if (k === 'sv' && w === 'beitrag') s.sozialversicherung = 'beitrag'
    else if (k === 'zinsregel') s.zinsregel = true
    else if (k === 'raeder') s.tarifAufRaedern = true
    else if (Object.hasOwn(HEBEL, k)) {
      const h = HEBEL[k as HebelName] as (typeof HEBEL)[HebelName] & { extern?: boolean; dauerWaehlbar?: boolean }, x = lies(w ?? '')
      if (!Number.isFinite(x) || (h.extern && !extern)) continue
      s.hebel[k as HebelName] = Math.min(h.max, Math.max(h.min, x))
      const n = Math.round(Number(d))
      if (h.dauerWaehlbar && n >= 1 && n <= 40) s.dauer[k as HebelName] = n
    }
  }
  return s
}
