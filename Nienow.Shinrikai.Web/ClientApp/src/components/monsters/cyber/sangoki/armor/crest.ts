import { pt, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { moved } from '../marks'
import { blued, line, path } from './kit'

/*
 * Crista: os espinhos do pescoço e das costas, no mesmo padrão. A vela escura nasce de um soquete, e a lâmina corre pelo fio
 * de cima: de plasma inteira (glow), de plasma com a ponta de aço (tipped) ou só de aço (steel).
 */
export type Thorn = 'glow' | 'tipped' | 'steel'

/** Curva que amacia as quinas de dentro da linha e mantém as pontas. */
const smooth = (ps: Pt[]) => `M${pt(ps[0])}${ps.slice(1, -1).map((p, i) => `Q${pt(p)} ${pt(i === ps.length - 3 ? ps[ps.length - 1] : lerp(p, ps[i + 2], 0.5))}`).join('')}`
/** Contorno dos dois fios; tip arredonda o encontro deles. */
const closed = (upper: Pt[], lower: Pt[], tip = upper[upper.length - 1]) => `${smooth(upper)}Q${pt(tip)} ${smooth(lower).slice(1)}Z`

/** Espinho de comprimento len no sentido deg: u da raiz (0) à ponta (1), v para o fio de cima, em frações dele. */
export const thorn = (kind: Thorn, root: Pt, len: number, deg: number): Mark[] => {
  const on = (list: number[][]): Pt[] => list.map(([u, v]) => go(root, deg, len * u, -len * v))
  const cross = (cuts: number[][]) => cuts.map(([u, v0, u1, v1]) => line(on([[u, v0], [u1, v1]]))).join('')
  const sail: Mark[] = [
    ['ink', closed(on([[-0.14, 0], [-0.08, 0.17], [0.2, 0.2], [0.5, 0.185], [0.8, 0.12], [0.99, 0.055]]), on([[1, -0.025], [0.86, -0.05], [0.66, -0.1], [0.5, -0.18], [0.38, -0.31], [0.16, -0.36], [-0.08, -0.26]]), on([[1.09, 0.02]])[0])],
    ['gun', path(on([[0.16, -0.12], [0.6, -0.075], [0.45, -0.165], [0.33, -0.27], [0.2, -0.29]]))], ['dark', path(on([[0.16, -0.12], [0.6, -0.075], [0.38, -0.14], [0.22, -0.24]]))],
    ['dim', cross([[0.24, -0.27, 0.42, -0.12], [0.36, -0.24, 0.52, -0.1]])], ['bolt', `${pt(on([[0.17, -0.17]])[0])} .6`],
  ]
  if (kind === 'glow') {
    const [upper, lower] = [on([[0.06, 0.145], [0.24, 0.158], [0.44, 0.142], [0.68, 0.095], [0.93, 0.012]]), on([[0.93, -0.022], [0.68, 0.035], [0.44, 0.05], [0.24, 0.045], [0.1, 0.03]])]
    return [
      ...sail, ['navy', closed(on([[0.12, 0.012], [0.3, 0.03], [0.5, 0.03], [0.72, 0]]), on([[0.7, -0.03], [0.5, -0.012], [0.3, -0.025], [0.15, -0.055]]))], ['wire', smooth(on([[0.15, -0.03], [0.4, -0.004], [0.7, -0.012]]))],
      ['azure', closed(upper, lower)], ['ice', path(on([[0.36, 0.095], [0.62, 0.075], [0.86, 0.01], [0.64, 0.052], [0.4, 0.066]]))], ['shade', path(on([[0.1, 0.03], [0.24, 0.045], [0.44, 0.05], [0.44, 0.064], [0.24, 0.066], [0.09, 0.056]]))],
      ['rim', smooth(on([[0.07, 0.142], [0.24, 0.155], [0.44, 0.139], [0.7, 0.088]]))], ['seam', cross([[0.21, 0.155, 0.26, -0.02], [0.42, 0.143, 0.48, 0], [0.64, 0.103, 0.7, -0.008]])], ['hair', cross([[0.12, 0.145, 0.16, 0.04], [0.32, 0.15, 0.37, 0.05], [0.54, 0.125, 0.59, 0.045], [0.78, 0.07, 0.81, 0.02]])],
    ]
  }
  const steel = (u0: number): Mark[] => {
    const top = [[u0, 0.14], [0.62, 0.12], [0.8, 0.08], [0.98, 0.016]].filter(([u]) => u >= u0)
    return [
      ['panel', closed(on(top), on([[0.98, -0.004], [0.78, 0.036], [0.62, 0.058], [u0 + 0.02, 0.05]]))], ['face', path([...on(top), ...on([[0.8, 0.06], [0.62, 0.09], [u0 + 0.01, 0.1]])])],
      ['rim', smooth(on(top))], ['hair', cross([[0.56, 0.125, 0.59, 0.058], [0.68, 0.106, 0.71, 0.046], [0.79, 0.08, 0.82, 0.03]])], ['scar', cross([[0.72, 0.07, 0.86, 0.04]])],
    ]
  }
  if (kind === 'steel') return [...sail, ...steel(0.1), ['seam', cross([[0.28, 0.14, 0.33, 0.05], [0.46, 0.132, 0.5, 0.055]])]]
  return [
    ...sail, ...steel(0.43),
    ['azure', closed(on([[0.07, 0.15], [0.2, 0.17], [0.32, 0.185], [0.42, 0.16], [0.43, 0.13]]), on([[0.42, 0.1], [0.34, 0.052], [0.22, 0.02], [0.1, 0.004]]))], ['ice', path(on([[0.12, 0.05], [0.27, 0.062], [0.39, 0.11], [0.34, 0.056], [0.22, 0.026], [0.11, 0.012]]))],
    ['rim', smooth(on([[0.08, 0.148], [0.2, 0.166], [0.31, 0.18], [0.41, 0.158]]))], ['seam', cross([[0.14, 0.158, 0.19, 0.016], [0.29, 0.176, 0.33, 0.052], [0.435, 0.165, 0.425, 0.06]])], ['hair', cross([[0.22, 0.165, 0.26, 0.04]])],
    ['bolt', `${pt(on([[0.5, -0.02]])[0])} .6`],
  ]
}

const SOCKET: Mark[] = blued([
  ['ink', 'M-6.8 -4.4L.2 -8L7.2 .8L2.2 7.8L-5.2 3.6Z'], ['mid', 'M-5 -3.4L-.2 -5.8L5.2 1L1.6 5.8L-3.8 2.6Z'], ['rim', 'M-4.8 -3.4L-.2 -5.6L5 1'], ['edge', 'M-4.8 -3L-3.6 2.4L1.6 5.4'],
  ['hole', '0 0 1.3'], ['seam', 'M-2.4 -4.4L-1 -1.6M1.4 1.6L2.8 4.6'], ['bolt', '-3 -1.6 .45 2.2 3.2 .45'], ['hair', 'M-3.8 .6L3.6 -2'],
])
/** Soquete em que o espinho encaixa, por cima da raiz dele. */
export const socketAt = (root: Pt) => moved(SOCKET, root)
