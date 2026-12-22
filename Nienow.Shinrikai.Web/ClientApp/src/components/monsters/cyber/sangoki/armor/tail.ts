import { add, polar, samples, type Pt } from '../../../../battle/art'
import { TAIL_LEN } from '../../../Dragon'
import { lerp } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { blued, blade, line, path } from './kit'
import { joint, shell, shield, type On } from './vertebra'

/*
 * Cauda: cada vértebra é uma peça fechada, que gira no próprio eixo. A gola da frente é curva e veste o colo da anterior; o
 * dorso e o ventre são duas conchas, com o cabo de energia de cubo a cubo entre elas.
 */

// Meia altura em cada junta: a raiz do Dragon, afinando por igual até o ferrão, que é a última e passa do fim dela.
const HALF = [31, 28.6, 26, 23.2, 20.2, 17.4, 14.8, 12.4, 10.4, 8.6, 0.4]
const STING = 18
/** Cada vértebra é desenhada com a altura de SIZE e reduzida no conjunto, para o traço afinar com ela. */
const SIZE = 20
export type Vertebra = { k: number; len: number; h0: number; h1: number; scale: number }
export const VERTEBRAE: Vertebra[] = TAIL_LEN.map((bone, k) => {
  const len = bone + (k === TAIL_LEN.length - 1 ? STING : 0)
  const scale = Math.max(0.36, Math.min(1.1, HALF[k] / SIZE))
  return { k, len: len / scale, h0: HALF[k] / scale, h1: HALF[k + 1] / scale, scale }
})

/** Ponto da vértebra: u ao longo dela (0 na junta, 1 na seguinte) e v do dorso (-1) ao ventre (1), com as bordas em arco. */
export const arched = ({ len, h0, h1 }: Vertebra) => {
  const bow = Math.min(len * 0.34, h0 * 0.4)
  return (u: number, v: number): Pt => [len * u - bow * (1 - v * v), (h0 + (h1 - h0) * u) * v]
}

/** Colo: a carcaça fosca com o fole que dobra dentro da gola seguinte. */
export const neckOf = (v: Vertebra): Mark[] => {
  const on = arched(v)
  const across = (u: number) => line(samples(6).map((t) => on(u, -0.84 + 1.68 * t)))
  return [
    ['ink', path([...samples(6).map((t) => on(0, -0.93 + 1.86 * t)), ...samples(6).map((t) => on(1.22, 0.9 - 1.8 * t))])],
    ...shell(on, -0.9, -0.1, false, 0, 1.12), ...shell(on, 0.1, 0.9, false, 0, 1.12),
    ['seam', [0.86, 0.96, 1.06, 1.16].map(across).join('')], ['dim', [0.91, 1.01, 1.11].map(across).join('')],
    ['wire', line([on(0.1, 0), on(1.1, 0)])],
  ]
}

const FITTED = [2, 0, 1, 3, 4, 0, 1, 3, 0]

/** Barbatana do dorso, inclinada para trás em lean graus, com a sapata que a prende. */
const fin = (on: On, h0: number, lean: number): Mark[] => {
  const [a, b] = [on(0.14, -0.94), on(0.72, -0.94)]
  const tip = add(b, polar(5 + h0 * 0.86, lean))
  const curve = (p: Pt, bend: Pt) => samples(6).map((u) => lerp(lerp(p, bend, u), lerp(bend, tip, u), u))
  const [lead, trail] = [curve(a, add(lerp(a, tip, 0.5), [-2, -h0 * 0.24])), curve(b, add(lerp(b, tip, 0.42), [-0.6, 1.2]))]
  const core = [0.14, 0.6].map((u) => lerp(lerp(a, b, 0.52), tip, u))
  return [
    ...blade(lead, trail, 0.46, true), ['navy', path([add(core[0], [-1.2, -0.7]), core[1], add(core[0], [1.2, 0.9])])], ['neon', line(core)], ['seam', line([lerp(lead[2], trail[2], 0.04), lerp(lead[2], trail[2], 0.4)])],
    ['ink', path([on(0, -0.84), on(0.06, -1.06), on(0.8, -1.08), on(0.9, -0.84)])], ['mid', path([on(0.07, -0.87), on(0.11, -1), on(0.76, -1.02), on(0.83, -0.87)])], ['rim', line([on(0.11, -0.99), on(0.76, -1.01)])],
  ]
}

// Raio do cubo, em meias alturas da vértebra.
const HUB = 0.23
/** Canal entre as conchas, com o cabo de energia que sai do cubo. */
const cable = (on: On, h0: number, len: number): Mark[] => {
  const r = h0 * HUB
  return [
    ['ink', path([on(-0.05, -0.2), on(1, -0.2), on(1, 0.24), on(-0.05, 0.24)])], ['dark', path([on(0, -0.15), on(1, -0.15), on(1, 0.19), on(0, 0.19)])],
    ['navy', path([[r, -h0 * 0.06], on(1, -0.05), on(1, 0.09), [r, h0 * 0.08]])], ['aura', line([[r, 0], [len * 0.74, 0]])], ['neon', line([[r, 0], [len * 0.74, 0]])],
  ]
}

/** Vértebra blindada inteira. */
export const vertebra = (v: Vertebra, lean: number): Mark[] => {
  const on = arched(v)
  return [
    ...fin(on, v.h0, lean), ...cable(on, v.h0, v.len), ...blued([...shell(on, -0.99, -0.16, true), ...shield(on, FITTED[v.k])]), ...shell(on, 0.2, 0.99, true),
    // Célula do ventre, na curva da concha, e a sola em gomos
    ['ink', path([on(0.12, 0.5), on(0.3, 0.33), on(0.84, 0.35), on(0.94, 0.5), on(0.8, 0.7), on(0.24, 0.7)])], ['navy', path([on(0.16, 0.5), on(0.32, 0.37), on(0.82, 0.39), on(0.9, 0.5), on(0.78, 0.66), on(0.26, 0.66)])],
    ['azure', path([on(0.23, 0.5), on(0.35, 0.41), on(0.8, 0.43), on(0.84, 0.5), on(0.75, 0.62), on(0.31, 0.62)])], ['ice', path([on(0.36, 0.44), on(0.77, 0.46), on(0.74, 0.51), on(0.34, 0.5)])], ['aura', line([on(0.26, 0.52), on(0.82, 0.52)])],
    ['seam', [0.36, 0.64].map((u) => line([on(u, 0.76), on(u + 0.02, 0.98)])).join('')], ['hair', line([on(0.1, 0.78), on(0.92, 0.77)])],
    // O cubo por cima das conchas, no recorte delas
    ...joint([0, 0], v.h0 * HUB),
  ]
}

/** Cristal que o pulso acende: a célula do ventre ou, no ferrão, o canal. */
export const gemOf = (v: Vertebra): Pt[] => {
  const on = arched(v)
  return v.k === VERTEBRAE.length - 1
    ? [[v.len * 0.24, -v.h0 * 0.2], [v.len * 0.74, 0], [v.len * 0.24, v.h0 * 0.24]]
    : [on(0.23, 0.5), on(0.35, 0.41), on(0.8, 0.43), on(0.84, 0.5), on(0.75, 0.62), on(0.31, 0.62)]
}

/** Ferrão: a última vértebra, com a gola, as duas aletas e a lâmina de fio duplo. */
export const sting = ({ len, h0 }: Vertebra): Mark[] => {
  const side = (s: number) => {
    const barb = [[0.1, 0.8], [0.3, 1.5], [0.42, 1.9], [0.44, 1.2], [0.42, 0.7]].map(([u, y]): Pt => [len * u, h0 * y * s])
    return blade(barb.slice(0, 3), [[len * 0.16, h0 * 0.3 * s], barb[4], barb[3]], 0.46, true)
  }
  const edge = (s: number): Pt[] => [[-2, 0.86], [len * 0.2, 1.02], [len * 0.42, 0.92], [len * 0.68, 0.56], [len, 0.02]].map(([x, y]) => [x, h0 * y * s])
  return [
    ...side(-1), ...side(1), ...blade(edge(-1), edge(1), 0.48, true),
    ['navy', path([[len * 0.24, -h0 * 0.2], [len * 0.74, 0], [len * 0.24, h0 * 0.24]])], ['aura', line([[len * 0.24, 0], [len * 0.68, 0]])], ['neon', line([[len * 0.24, 0], [len * 0.68, 0]])],
    ['seam', line([[len * 0.52, -h0 * 0.76], [len * 0.56, -h0 * 0.2]])],
    ...joint([0, 0], h0 * 0.26),
  ]
}

/** Ferrão de aço, que continua o osso da última vértebra quando a blindagem cai. */
export const barbBone = ({ len, h0 }: Vertebra): Mark[] => {
  const [root, r] = [len * 0.52, h0 * 0.24]
  return [
    ['ink', path([[root - 1.4, -r - 1.4], [root + 8, -r * 1.5 - 1.4], [len + 2, 0], [root + 8, r * 1.5 + 1.4], [root - 1.4, r + 1.4]])], ['bone', path([[root, -r], [root + 8, -r * 1.5], [len, 0], [root, 0]])], ['mid', path([[root, 0], [len, 0], [root + 8, r * 1.5], [root, r]])],
    ['navy', path([[root + 5, -r * 0.4], [len * 0.86, 0], [root + 5, r * 0.4]])], ['seam', line([[root + 3, -r * 1.1], [root + 3, r * 1.1]])],
  ]
}
