import { add, num, polar, pt, samples, type Pt } from '../../../../battle/art'
import type { Mark } from '../../nigoki/ink'
import { blade, line, path } from './kit'

/*
 * O que as vértebras do pescoço e da cauda têm em comum. Cada uma dá o seu On, o ponto dela: u da junta (0) à seguinte (1) e v do
 * dorso (-1) ao ventre (1).
 */
export type On = (u: number, v: number) => Pt
export const ring = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0Z`

/** Concha entre as alturas v0 e v1, da gola (from) até entrar na vértebra seguinte. */
export const shell = (on: On, v0: number, v1: number, light: boolean, from = -0.05, to = 1.07) => {
  const edge = (u: number, tight: number) => samples(7).map((t) => on(u, (v0 + (v1 - v0) * t) * tight))
  return blade(edge(from, 1), edge(to, 0.95), 0.36, light)
}


/** Capa do cubo da junta. */
export const joint = (c: Pt, r: number): Mark[] => [
  ['ink', ring(c, r + 1.3)], ['face', ring(c, r)], ['gun', ring(c, r * 0.74)], ['wire', ring(c, r * 0.56)], ['azure', ring(c, r * 0.36)],
  ['rim', `M${pt(add(c, polar(r * 0.9, 190)))}A${num(r * 0.9)} ${num(r * 0.9)} 0 0 1 ${pt(add(c, polar(r * 0.9, 285)))}`],
  ['seam', [0, 60, 120, 180, 240, 300].map((deg) => line([add(c, polar(r * 0.74, deg + 20)), add(c, polar(r, deg + 20))])).join('')],
]

// O que cada escudo leva, no sistema da vértebra, para nenhuma repetir a vizinha.
const FITTINGS: ((on: On) => Mark[])[] = [
  // Venezianas do radiador
  (on) => [['deep', [0.3, 0.46, 0.62].map((u) => path([on(u, -0.72), on(u + 0.08, -0.72), on(u + 0.13, -0.4), on(u + 0.05, -0.4)])).join('')], ['edge', [0.3, 0.46, 0.62].map((u) => line([on(u + 0.08, -0.72), on(u + 0.13, -0.4)])).join('')]],
  // Visor do sensor de ângulo
  (on) => [['navy', path([on(0.28, -0.6), on(0.4, -0.72), on(0.7, -0.68), on(0.78, -0.54), on(0.66, -0.4), on(0.36, -0.42)])], ['azure', path([on(0.34, -0.59), on(0.43, -0.67), on(0.67, -0.63), on(0.72, -0.54), on(0.63, -0.45), on(0.39, -0.47)])], ['ice', path([on(0.42, -0.64), on(0.64, -0.61), on(0.62, -0.57), on(0.4, -0.59)])], ['aura', line([on(0.36, -0.55), on(0.7, -0.53)])]],
  // Tampa da bomba, com o manômetro
  (on) => [['ink', ring(on(0.54, -0.56), 3.5)], ['mid', ring(on(0.54, -0.56), 2.9)], ['deep', ring(on(0.54, -0.56), 1.9)], ['wire', ring(on(0.54, -0.56), 2.3)], ['neon', line([on(0.54, -0.56), add(on(0.54, -0.56), [1.1, -1])])], ['rim', line([add(on(0.54, -0.56), [-2.2, -1.6]), add(on(0.54, -0.56), [-0.8, -2.6])])]],
  // Nervuras de reforço
  (on) => [0.3, 0.54].flatMap((u): Mark[] => [['mid', path([on(u, -0.76), on(u + 0.11, -0.75), on(u + 0.2, -0.56), on(u + 0.11, -0.37), on(u, -0.37), on(u + 0.09, -0.56)])], ['edge', line([on(u + 0.11, -0.75), on(u + 0.2, -0.56), on(u + 0.11, -0.37)])]]),
  // Marca de perigo do cabo de alta tensão
  (on) => [['hazard', [0.3, 0.45, 0.6].map((u) => path([on(u + 0.05, -0.68), on(u + 0.12, -0.68), on(u + 0.07, -0.44), on(u, -0.44)])).join('')], ['scar', line([on(0.34, -0.78), on(0.6, -0.76)])]],
]
/** Escudo do dorso, com um dos aparelhos. */
export const shield = (on: On, fitting: number): Mark[] => {
  const ps = [on(0.2, -0.8), on(0.74, -0.79), on(0.88, -0.56), on(0.76, -0.31), on(0.2, -0.31), on(0.12, -0.56)]
  return [
    ['seam', path(ps)], ['face', path(ps)], ['rim', line([ps[5], ps[0], ps[1], ps[2]])], ['shade', path([ps[2], ps[3], ps[4], on(0.24, -0.36), on(0.74, -0.36)])],
    ...FITTINGS[fitting](on), ['bolt', `${pt(on(0.22, -0.73))} .7 ${pt(on(0.76, -0.7))} .7`],
  ]
}
