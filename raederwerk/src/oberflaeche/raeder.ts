/** Zeichnung des Räderwerks: Lage der Räder, Verbindungen, Zahnkränze. */
export interface Rad { id: string; name: string; skala: number; x: number; y: number; mx?: number; my?: number }
// skala: Wirkung in Anzeigeeinheiten, bei der das Rad halb ausschlägt. x, y breite Ansicht; mx, my Telefon.
export const RAEDER: Rad[] = [
  { id: 'leitzins', name: 'Leitzins', skala: 1, x: 80, y: 90, mx: 56, my: 62 },
  { id: 'langzins', name: 'Langer Zins', skala: 1, x: 80, y: 270 },
  { id: 'zWohn', name: 'Bauzins', skala: 1, x: 235, y: 330, mx: 186, my: 62 },
  { id: 'zUN', name: 'Kreditzins', skala: 1, x: 235, y: 165 },
  { id: 'kurs', name: 'Euro-Kurs', skala: 4, x: 250, y: 50 },
  { id: 'hauspreis', name: 'Hauspreise', skala: 4, x: 235, y: 490 },
  { id: 'iw', name: 'Wohnungsbau', skala: 3, x: 395, y: 410, mx: 316, my: 62 },
  { id: 'iu', name: 'Investitionen', skala: 3, x: 395, y: 245, mx: 56, my: 212 },
  { id: 'x', name: 'Exporte', skala: 1.5, x: 420, y: 75, mx: 316, my: 212 },
  { id: 'm', name: 'Importe', skala: 1.5, x: 585, y: 60 },
  { id: 'y', name: 'BIP', skala: 1, x: 565, y: 220, mx: 186, my: 212 },
  { id: 'c', name: 'Konsum', skala: 1.2, x: 565, y: 390, mx: 56, my: 362 },
  { id: 'g', name: 'Staatskonsum', skala: 3, x: 740, y: 75 },
  { id: 'e', name: 'Beschäftigung', skala: 0.8, x: 735, y: 235, mx: 316, my: 362 },
  { id: 'ydReal', name: 'Kaufkraft', skala: 1.2, x: 725, y: 480, mx: 186, my: 362 },
  { id: 'w', name: 'Löhne', skala: 0.8, x: 890, y: 330, mx: 316, my: 512 },
  { id: 'pC', name: 'Preise', skala: 1, x: 890, y: 480, mx: 186, my: 512 },
  { id: 'schuldenquote', name: 'Schuldenquote', skala: 3, x: 900, y: 150, mx: 56, my: 512 },
  { id: 'kreditWohn', name: 'Baukredite', skala: 2, x: 410, y: 530 },
]
export const VERBINDUNGEN: [string, string][] = [
  ['leitzins', 'langzins'], ['leitzins', 'zUN'], ['leitzins', 'kurs'], ['langzins', 'zWohn'], ['langzins', 'zUN'], ['zUN', 'iu'], ['zWohn', 'iw'],
  ['zWohn', 'hauspreis'], ['hauspreis', 'iw'], ['iw', 'kreditWohn'], ['hauspreis', 'kreditWohn'], ['kurs', 'x'], ['iu', 'y'], ['iw', 'y'], ['x', 'y'], ['m', 'y'],
  ['g', 'y'], ['c', 'y'], ['y', 'e'], ['e', 'w'], ['e', 'ydReal'], ['w', 'ydReal'], ['w', 'pC'], ['pC', 'ydReal'], ['ydReal', 'c'], ['y', 'schuldenquote'],
]
export const VERBINDUNGEN_KLEIN: [string, string][] = [
  ['leitzins', 'zWohn'], ['zWohn', 'iw'], ['leitzins', 'iu'], ['iw', 'y'], ['iu', 'y'], ['x', 'y'], ['c', 'y'], ['y', 'e'], ['e', 'ydReal'], ['ydReal', 'c'], ['e', 'w'], ['w', 'pC'], ['pC', 'ydReal'], ['y', 'schuldenquote'],
]
/** Umriss eines Zahnrads mit Radius r um den Ursprung. */
export function zahnkranz(r: number): string {
  const n = Math.max(10, Math.round(r / 2.7)), tiefe = 5.5, p: string[] = []
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI) / n, m = i * a
    for (const [w, rr] of [[-0.3, r - tiefe], [-0.17, r], [0.17, r], [0.3, r - tiefe]]) p.push(`${(Math.cos(m + w * a) * rr).toFixed(1)},${(Math.sin(m + w * a) * rr).toFixed(1)}`)
  }
  return `M${p.join('L')}Z`
}
