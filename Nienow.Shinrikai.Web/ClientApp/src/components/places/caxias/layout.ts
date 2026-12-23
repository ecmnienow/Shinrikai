import type { Pt } from '../../battle/art'

/**
 * Medidas e cores da Réplica de Caxias 1885, no parque da Festa da Uva. Uma câmera só, em metros: x para a direita, y para
 * cima e z para o fundo, com o olho a EYE do chão. A igrejinha fica no alto do gramado, o campanário separado à direita
 * dela, e as casas da Rua Grande descem para cá pela direita, com o parreiral na frente.
 */
export { SEASONS, type Season } from '../season'

export const W = 1280
export const H = 720
export const HORIZON = 352
const [CX, F, EYE] = [610, 1100, 3.4]

export type P3 = [number, number, number]
export const p3 = ([x, y, z]: P3): Pt => [CX + (x * F) / z, HORIZON + ((EYE - y) * F) / z]
/** Pixels por metro na distância z. */
export const px = (z: number) => F / z
const ease = (t: number) => {
  const k = Math.max(0, Math.min(1, t))
  return k * k * (3 - 2 * k)
}
export const ground = (x: number, z: number) => 3.5 * ease((z - 9) / 37) * (1 - 0.022 * Math.max(0, x + 2))
/** Ponto do chão em (x, z), up metros acima dele. */
export const g3 = (x: number, z: number, up = 0) => p3([x, ground(x, z) + up, z])

// Inverno em Caxias é de geada: branco fosco na sombra, que o sol da manhã derrete. Neve é raridade e não entra na cena.
export const FROST = ['#F4F8FA', '#DCE7EC', '#B9CCD6']
// A bruma de cada estação, para onde as cores do fundo caminham.
export const HAZE = ['#BFD9DE', '#A9C6D6', '#DCCDB4', '#C6D6E2']

/** Rua Grande: o eixo do calçamento, de perto (t = 0) até a porta da igrejinha (t = 1). */
export const road = (t: number): Pt => [-1.9 + 2.9 * Math.sin(t * 2.5) - t * 6.9, 8.6 + t * 35.6]
export const roadEdge = (t: number, side: number) => {
  const [[x, z], [x2, z2]] = [road(t), road(t + 0.01)]
  const l = Math.hypot(x2 - x, z2 - z)
  return g3(x + ((z2 - z) / l) * side, z - ((x2 - x) / l) * side, 0.02)
}
/** Lampiões da rua, do fundo para cá: x, z de cada pé. */
export const LAMPS: Pt[] = [[-10.4, 41], [-3.1, 38], [0.15, 17]]
export const LAMP_H = 3

export const CHURCH: Pt = [-8, 45]
export const TOWER_X = -1.6
/** Casa: centro, giro do comprimento (a), comprimento, fundura, alturas da parede e da cumeeira, vãos da frente e varanda. */
export type House = {
  at: Pt; a: number; L: number; D: number; wall: number; ridge: number
  open: ['w' | 'd', number, number][]; shutter: string; porch?: boolean; chimney?: number; seed: number
}
export const HOUSES: House[] = [
  { at: [4.1, 53], a: 0.85, L: 6.4, D: 5, wall: 2.5, ridge: 5.6, open: [['w', 0.14, 0.32], ['d', 0.56, 0.74]], shutter: '#3F6B5C', seed: 41 },
  { at: [11.4, 41], a: 0.82, L: 7.6, D: 5.4, wall: 2.6, ridge: 6, open: [['w', 0.12, 0.25], ['d', 0.44, 0.58], ['w', 0.76, 0.89]], shutter: '#7A3B34', chimney: -0.22, seed: 43 },
  { at: [17.4, 31.5], a: 0.8, L: 7.8, D: 5.4, wall: 2.6, ridge: 6, open: [['w', 0.12, 0.25], ['d', 0.42, 0.56], ['w', 0.74, 0.87]], shutter: '#3F6B5C', porch: true, chimney: -0.3, seed: 44 },
]
/** Ponto da casa: u ao longo da cumeeira, v do meio para a frente e y do piso. */
export const housePoint = ({ at: [x, z], a }: House, u: number, v: number, y: number): P3 => {
  const [c, k] = [Math.cos(a), Math.sin(a)]
  return [x + c * u - k * v, ground(x, z) + 0.35 + y, z - k * u - c * v]
}
/** Boca da chaminé, de onde sai a fumaça. */
export const chimneyTop = (h: House) => p3(housePoint(h, (h.chimney ?? 0) * h.L, -0.5, h.ridge + 0.95))
/** Latada: os lados, a beira da frente e a do fundo e a altura do arame. */
export const VINEYARD = { x0: 2.1, x1: 15, z0: 9.7, z1: 21.5, up: 2.05 }
