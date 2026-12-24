import type { Pt } from './layout'
import { billow, clamp, contours, fbm, field, gridOf, loose, type Field } from './planes'

/*
 * Coluna de fumaça da cratera: um cone com o vértice na origem, medido em rumo e logaritmo da distância. Nessa medida os rolos nascem
 * pequenos na boca, engordam ao subir e se repetem a cada ZOOM vezes a distância; crescer ZOOM vezes a partir do vértice devolve o
 * mesmo desenho, e a subida não tem emenda.
 */
export const ZOOM = 2
/** Do vértice, no fundo da garganta, ao lábio. */
export const APEX = 78
const ROLLS = 4
const F = ROLLS / Math.log(ZOOM)
const LEAN = -Math.PI / 2 + 0.17
// Um período tem de dar um número inteiro de células: se não, o contorno da cópia cai noutros pontos e o laço salta.
const STEP = Math.log(ZOOM) / 26
// Crescida ZOOM vezes, a base ainda tem de ficar atrás do lábio.
const BASE = (APEX * 0.7) / ZOOM
const GRID = gridOf(-25 * STEP, Math.log(BASE), 50 * STEP, Math.log(340 / BASE), STEP)
const map = ([a, v]: Pt): Pt => [Math.cos(a + LEAN) * Math.exp(v), Math.sin(a + LEAN) * Math.exp(v)]

const rolls = field(GRID, (a, v) => billow(a * F + fbm(a * F, v * F, 3, 2, ROLLS) * 0.1, v * F + fbm(a * F, v * F, 8, 2, ROLLS) * 0.1, 12, 3, ROLLS))
const { nx } = GRID

function body(puff: Field) {
  const mass = field(GRID, (a, _, i) => 1 - Math.abs(a) / 0.31 + (puff[i] - 0.95) * 0.9)
  const swell = mass.map((h, i) => Math.tanh(h * 1.4) * 0.16 + puff[i] * 0.06)
  const lit = (shade: (x: number, y: number, z: number, i: number) => number) => field(GRID, (a, _, i) => {
    const side = (swell[i + 1] - swell[i - 1]) / (2 * STEP)
    const out = swell[i] + ((swell[i + nx] ?? swell[i]) - (swell[i - nx] ?? swell[i])) / (2 * STEP)
    const [c, s] = [Math.cos(a + LEAN), Math.sin(a + LEAN)]
    const [dx, dy] = [out * c - side * s, out * s + side * c]
    const len = Math.hypot(dx, dy, 1)
    return shade(-dx / len, -dy / len, 1 / len, i)
  })
  return { puff, mass, lit }
}
const [front, back] = [rolls, rolls.map((_, i) => rolls[i - (i % nx) + nx - 1 - (i % nx)])].map(body)

const UMBER = ['#2a2222', '#372d2c', '#4a3e3b', '#6a5c57', '#988982']
/** Dois desenhos da mesma coluna, um com os rolos espelhados: o segundo cobre o primeiro quando ele recomeça. */
export const SMOKE = [front, back].map(({ puff, mass, lit }) =>
  loose(GRID, mass, lit((x, y, z, i) => clamp(x * 0.36 - y * 0.36 + z * 0.55 + (puff[i] - 0.97) * 0.9)), UMBER, [0.44, 0.39, 0.34, 0.29, 0.23, 0.16, 0.49, 0.54, 0.6, 0.67, 0.75], { map }))
/** Barriga dos rolos que o fogo da boca acende. */
export const HOT = contours(GRID, front.lit((x, y, z, i) => (front.mass[i] < 0 ? -1 : clamp(y * 0.8 - x * 0.35 + z * 0.2))), [0.18, 0.3, 0.42], { map })
