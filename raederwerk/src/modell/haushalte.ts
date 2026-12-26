/**
 * Haushaltsschicht: rechnet das Steuer- und Transferrecht für alle synthetischen Haushalte und
 * verdichtet das Ergebnis auf zwölf Einkommensgruppen und sechs Haushaltstypen. Für die Simulation
 * liegen Steuern und Leistungen als Tabelle über dem Lohnfaktor vor; dazwischen wird interpoliert.
 */
import { abrechnen, kal, RECHT, type Recht } from '#land'
import type { Haushalt } from '../land/typen.ts'

export const NG = kal.gruppen.length
export const NT = 6
export const GITTER = [0.7, 0.8, 0.9, 0.95, 1, 1.05, 1.1, 1.2, 1.35, 1.6]
const NW = GITTER.length

interface Zelle { typ: number; gruppe: number; gewicht: number; h: Haushalt }
export const ZELLEN: Zelle[] = (kal.haushalte as number[][]).map((z) => ({
  typ: z[0], gruppe: z[1], gewicht: z[2] / 1000, // Mio. Haushalte mal Euro ergibt Mrd. Euro
  h: { erwachsene: z[3] as 1 | 2, kinder: z[4], lohn: [z[5], z[6]], selbst: z[7], rente: z[8], kapital: z[9], warmmiete_m: z[10], ...(z[11] ? { ohneHilfe: true } : {}) },
}))

const POSTEN = ['steuer', 'beitragAN', 'beitragAG', 'grundsicherung', 'kindergeld'] as const
export type Posten = (typeof POSTEN)[number]
/** Tabelle je Posten: [Gruppe oder Typ][Lohnfaktor], in Mrd. Euro je Jahr */
export type Tabelle = Record<Posten, Float64Array[]> & { rente: Float64Array }
export interface Tabellen { gruppe: Tabelle; typ: Tabelle }

function leer(n: number): Tabelle {
  const t = { rente: new Float64Array(n) } as Tabelle
  for (const p of POSTEN) t[p] = Array.from({ length: n }, () => new Float64Array(NW))
  return t
}

export function tabellieren(r: Recht, rentenfaktor = 1): Tabellen {
  const gruppe = leer(NG), typ = leer(NT)
  for (const z of ZELLEN) {
    const rente = z.h.rente * rentenfaktor
    gruppe.rente[z.gruppe] += rente * z.gewicht
    typ.rente[z.typ] += rente * z.gewicht
    const fest = z.h.lohn[0] + z.h.lohn[1] === 0
    let a = null as ReturnType<typeof abrechnen> | null
    for (let k = 0; k < NW; k++) {
      if (!a || !fest) a = abrechnen({ ...z.h, rente, lohn: [z.h.lohn[0] * GITTER[k], z.h.lohn[1] * GITTER[k]] }, r)
      for (const [t, i] of [[gruppe, z.gruppe], [typ, z.typ]] as const) {
        t.steuer[i][k] += (a.einkommensteuer + a.kapitalsteuer) * z.gewicht
        t.beitragAN[i][k] += a.beitragAN * z.gewicht
        t.beitragAG[i][k] += a.beitragAG * z.gewicht
        t.grundsicherung[i][k] += (a.grundsicherung + a.wohngeldKiz) * z.gewicht
        t.kindergeld[i][k] += a.kindergeld * z.gewicht
      }
    }
  }
  return { gruppe, typ }
}

export function lies(zeile: Float64Array, w: number): number {
  let k = 1
  while (k < NW - 1 && GITTER[k] < w) k++
  const u = (w - GITTER[k - 1]) / (GITTER[k] - GITTER[k - 1])
  return zeile[k - 1] + u * (zeile[k] - zeile[k - 1])
}
export const EINS = GITTER.indexOf(1)

const summeNach = (f: (z: Zelle) => number, n: number, i: (z: Zelle) => number) => {
  const a = new Float64Array(n)
  for (const z of ZELLEN) a[i(z)] += f(z) * z.gewicht
  return a
}
const jeGruppe = (f: (h: Haushalt) => number) => summeNach((z) => f(z.h), NG, (z) => z.gruppe)
const jeTyp = (f: (h: Haushalt) => number) => summeNach((z) => f(z.h), NT, (z) => z.typ)
const bau = (je: typeof jeGruppe) => ({
  lohn: je((h) => h.lohn[0] + h.lohn[1]), selbst: je((h) => h.selbst), rente: je((h) => h.rente), kapital: je((h) => h.kapital),
  verdiener: je((h) => (h.lohn[0] + h.selbst > 0 ? 1 : 0) + (h.lohn[1] > 0 ? 1 : 0)),
  paare: je((h) => (h.erwachsene === 2 ? (h.lohn[0] > 0 ? 1 : 0) + (h.lohn[1] > 0 ? 1 : 0) : 0)),
})
export const MASSE = { gruppe: bau(jeGruppe), typ: bau(jeTyp) }
export const BASIS_TABELLEN = tabellieren(RECHT)
