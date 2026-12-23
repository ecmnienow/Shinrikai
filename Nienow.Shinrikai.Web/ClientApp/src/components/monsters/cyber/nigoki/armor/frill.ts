import { add, angleOf, polar, pt, samples, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import { back, line, path, swell } from '../../sangoki/armor/kit'
import type { Module } from '../kit'

/*
 * Gola: o leque que abre da junta da mandíbula para a nuca, com nervuras de aço e a mesma membrana costurada da asa. As lâminas claras da
 * bochecha (head.ts) correm por cima dela, no mesmo sentido.
 */
const HINGE: Pt = [352, 74]
/** Ponto da gola no raio r: deg cresce do alto da cabeça para a garganta, e o raio se curva para trás. */
const at = (deg: number, r: number): Pt => add(HINGE, polar(r, -deg - 9 * swell(Math.min(1, r / 62))))
/** Nervuras: o ângulo, o alcance e o degrau em que cada uma cai. Duram até o capuz (under.ts), que sem elas seria uma bola preta. */
const RIBS = [[146, 47, 11], [163, 64, 11], [181, 61, 11], [199, 53, 11], [216, 40, 10]]

const rib = ([deg, reach, from]: number[]): Module => {
  const axis = samples(6).map((u) => at(deg, 12 + (reach - 12) * u))
  const side = (s: number) => axis.map((p, i) => go(p, angleOf(axis[Math.max(0, i - 1)], axis[Math.min(6, i + 1)]), 0, s * 1.9 * (1 - i / 6) ** 0.7))
  return { slot: 'head', from, marks: [
    ['mid', path([...side(-1), ...back(side(1))])], ['face', path([...side(1), ...back(axis)])], ['rim', line(side(1).slice(0, -1))],
    ['seam', [1, 2, 3, 4].map((i) => line([side(-1)[i], side(1)[i]])).join('')], ['bolt', `${pt(axis[1])} .6`],
  ] }
}
/** Membrana entre uma nervura e a seguinte: a beira recua no meio, presa às duas pontas. */
const web = (i: number, from: number): Module => {
  const [[a, ra], [b, rb]] = [RIBS[i], RIBS[i + 1]]
  const on = (u: number, r: number) => at(a + (b - a) * u, (ra + (rb - ra) * u) * r)
  const hem = (r: number) => samples(6).map((u) => on(u, r - 0.15 * swell(u)))
  const inner = samples(3).map((u) => on(1 - u, 0.22))
  return { slot: 'head', from, burns: true, marks: [
    ['violet', path([...hem(0.93), ...inner])], ['shade', path([...samples(4).map((v) => on(0.02, 0.22 + 0.71 * v)), ...back(samples(4).map((v) => on(0.3 - 0.12 * v, 0.22 + 0.66 * v)))])],
    ['vein', [0.36, 0.58, 0.8].map((u) => line(samples(4).map((v) => on(u, 0.3 + (0.6 - 0.12 * swell(u)) * v)))).join('')],
    ['hair', [0.46, 0.62, 0.76].map((r) => line(samples(3).map((u) => on(0.08 + u * 0.86, r - 0.05 * swell(u))))).join('')],
    ['stitch', line(hem(0.87))], ['scar', line([on(0.62, 0.6), on(0.7, 0.68)])], ['bolt', `${pt(lerp(hem(0.87)[1], hem(0.87)[2], 0.4))} .5`],
  ] }
}
export const FRILL: Module[] = [web(0, 11), web(1, 11), web(2, 11), web(3, 10), ...RIBS.map(rib)]
