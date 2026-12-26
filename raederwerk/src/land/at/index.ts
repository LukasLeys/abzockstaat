/** Länderpaket Österreich. Wird mit der Bedingung „at“ geladen: node --conditions=at */
export { default as kal } from './kalibrierung.json' with { type: 'json' }
export { abrechnen, RECHT, type Recht } from './recht.ts'
export { HEBEL, rechtNach, RECHTSHEBEL } from './hebel.ts'
export { F } from './fest.ts'
export { PARAMETER, QUELLEN } from './parameter.ts'
export { BEISPIELE, GLEICHUNGSTEXTE, TEXTE } from './texte.ts'
