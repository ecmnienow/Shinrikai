import { angleOf, pt, samples, type Pt } from '../../../../battle/art'
import { beside } from '../../../parts/Mech'
import type { Mark } from '../../nigoki/ink'
import { socketAt } from './crest'
import { blued, line, path, TURNS, type Plating } from './kit'
import { joint, shell, shield, type On } from './vertebra'

/*
 * Pescoço em módulos, no sistema do Dragon: seis vértebras da nuca (0) à cernelha, cada uma com a carcaça fosca, a chapa da
 * coluna, a escama acesa da garganta e o soquete do espinho da crina. Cada peça cai sozinha.
 */
export const NECK_LINE: Pt[] = [[276, 96], [290, 128], [326, 156], [366, 172]]
const COUNT = 6
const SPAN = 0.166
/** Meia largura em t, para a nuca (up) e para a garganta (down). */
const up = (t: number) => 9 + 9 * t
const down = (t: number) => 17 + 15 * t
export const girth = (t: number) => ({ up: up(t), down: down(t) })
/** Onde cada vértebra se articula com a de trás, na linha do pescoço. */
export const LINKS = Array.from({ length: COUNT }, (_, i) => 0.17 + SPAN * i)
/** Meio de cada vértebra. */
export const MIDDLES = LINKS.map((t) => t - SPAN / 2)
export const RINGS = LINKS.map((root, i) => {
  // A gola, do lado da cernelha, em arco; a de cada uma cobre o colo da de trás.
  const on: On = (u, v) => {
    const t = root - SPAN * u + 0.045 * (1 - v * v)
    return beside(NECK_LINE, t, v < 0 ? v * up(t) : v * down(t))
  }
  return { i, on }
})
/** Beira da gola da vértebra i, de um lado ao outro. */
export const collar = (i: number) => line(samples(8).map((s) => RINGS[i].on(0, -0.94 + 1.88 * s)))
const plating = (from: number[], w: number, at: [number, number], marks: (on: On, i: number) => Mark[]) => RINGS.map(({ on, i }): Plating => ({ slot: 'neck', from: from[i], c: on(...at), w, axis: angleOf(on(0, at[1]), on(1, at[1])), marks: marks(on, i), link: i }))
const GEM = [[0.86, 0.6], [0.44, 0.56], [-0.06, 0.61], [-0.42, 0.77], [-0.06, 0.87], [0.44, 0.93], [0.88, 0.88]]
// Da cernelha para a nuca, na ordem do desenho.
const stacked = (list: Plating[][]) => RINGS.map((_, k) => COUNT - 1 - k).flatMap((i) => list.map((part) => part[i]))

const CARCASS = plating([12, 12, 11, 11, 10, 10], 6, [0.5, 0.2], (on) => {
  const across = (u: number) => line(samples(6).map((s) => on(u, -0.9 + 1.8 * s)))
  return [
    ['ink', path([...samples(6).map((s) => on(-0.06, -1.04 + 2.08 * s)), ...samples(6).map((s) => on(1.3, 1.02 - 2.04 * s))])],
    ...shell(on, -0.99, 0.34, false, -0.02, 1.2), ...shell(on, 0.42, 0.98, false, -0.02, 1.2), ['seam', [1, 1.1, 1.2].map(across).join('')],
    ['deep', path([on(0.3, -0.9), on(0.7, -0.88), on(0.76, -0.7), on(0.36, -0.7)])], ['neon', line([on(0.38, -0.79), on(0.68, -0.78)])], ['wire', line([on(0, 0.38), on(1.2, 0.38)])],
  ]
})
// O escudo da cauda, trazido do dorso para o meio do flanco.
const COLUMN = plating([9, 8, 8, 7, 7, 6], 4, [0.5, -0.12], (on, i) => blued([
  ...shell(on, -0.64, 0.33, true, -0.05, 1.05), ...shield((u, v) => on(u, -0.5 + ((v + 0.8) / 0.49) * 0.68), [1, 0, 3, 2, 4, 0][i]), ['scar', line([on(0.3, 0.27), on(0.6, 0.26)])],
]))
const SCALE = plating([8, 7, 7, 6, 6, 5], 3.4, [0.3, 0.72], (on) => {
  // A lâmina de cristal corre para trás, por cima da vizinha, com o engaste de aço em volta.
  const rim = [on(1.02, 0.5), on(0.5, 0.46), on(-0.1, 0.52), on(-0.62, 0.78), on(-0.12, 0.96), on(0.5, 1.04), on(1.04, 0.98)]
  const gem = GEM.map(([u, v]) => on(u, v))
  return [
    ['ink', path([on(1.14, 0.42), on(0.5, 0.38), on(-0.14, 0.44), on(-0.8, 0.78), on(-0.16, 1.05), on(0.5, 1.12), on(1.14, 1.06)])], ['panel', path(rim)], ['rim', line(rim.slice(0, 4))], ['shade', path([rim[3], rim[4], rim[5], rim[6], gem[6], gem[5], gem[4], gem[3]])],
    ['navy', path(gem)], ['azure', path([gem[0], gem[1], gem[2], gem[3], on(0.1, 0.76), on(0.84, 0.74)])], ['ice', path([on(0.78, 0.64), on(0.4, 0.61), on(0, 0.65), on(0.1, 0.69), on(0.74, 0.69)])],
    ['hair', line([on(0.84, 0.74), on(0.1, 0.76), gem[3]])], ['aura', line([on(0.7, 0.72), on(-0.2, 0.75)])], ['bolt', `${pt(on(0.95, 0.56))} .5 ${pt(on(0.96, 0.93))} .5`],
  ]
}).map((p, i) => ({ ...p, surge: { turn: TURNS.neck + i, gem: GEM.map(([u, v]) => RINGS[i].on(u, v)), r: 15 + i * 1.6 } }))
const HUBS = plating([10, 10, 10, 9, 9, 8], 2, [0, 0.38], (on) => joint(on(-0.02, 0.38), 2.9))
export const NECK = stacked([CARCASS, SCALE, COLUMN, HUBS])

/** Raiz de cada espinho da crina, no dorso da vértebra. */
export const MANE_ROOTS = RINGS.map(({ on }) => on(0.42, -0.94))
export const SOCKETS = plating([9, 9, 8, 7, 6, 5], 3, [0.42, -0.94], (_, i) => socketAt(MANE_ROOTS[i]))
