import { num, pt, type Pt } from '../../battle/art'
import { LAKE, MPX, track } from './layout'

/**
 * Geometria de tela comum à vila e ao primeiro plano: as casas, cercas e muros são caixas alinhadas à linha do trem
 * (DIR, a direção dela na tela, para o fundo) e à horizontal.
 */
export const DIR: Pt = (() => {
  const [a, b] = [track(0), track(100)]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
})()
export const add = (a: Pt, b: Pt, k = 1): Pt => [a[0] + b[0] * k, a[1] + b[1] * k]
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const poly = (p: Pt[]) => `M${p.map(pt).join('L')}Z`
export const seg = (a: Pt, b: Pt) => `M${pt(a)}L${pt(b)}`
export const dot = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0Z`
// Ponto numa face: u ao longo do eixo dela (horizontal na frente, DIR no lado) e v de altura, a partir do canto o.
export const on = (o: Pt, axis: Pt, u: number, v: number): Pt => [o[0] + axis[0] * u, o[1] + axis[1] * u - v]
export const quad = (o: Pt, axis: Pt, u0: number, u1: number, v0: number, v1: number) => poly([on(o, axis, u0, v0), on(o, axis, u1, v0), on(o, axis, u1, v1), on(o, axis, u0, v1)])
export const H: Pt = [1, 0]
// Vão em arco numa face: o retângulo e o meio arco aproximado por dois segmentos.
export const arch = (o: Pt, axis: Pt, u: number, w: number, v0: number, v1: number) =>
  poly([on(o, axis, u - w / 2, v0), on(o, axis, u + w / 2, v0), on(o, axis, u + w / 2, v1), on(o, axis, u + w * 0.3, v1 + w * 0.4), on(o, axis, u, v1 + w * 0.5), on(o, axis, u - w * 0.3, v1 + w * 0.4), on(o, axis, u - w / 2, v1)])
// Escala de um ponto do chão pela altura na tela: o que fica na mesma linha da tela está à mesma distância da linha do trem.
export const depth = (y: number) => (y + 75) / 768
// Mistura de duas cores #RRGGBB: t = 0 dá a, t = 1 dá b.
export const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
// Faixa do chão entre duas distâncias e dois lados da linha: em perspectiva sai um quadrilátero de lados retos.
export const band = (q: number[], side: number[], up = 0) => poly([track(q[0], side[0], up), track(q[1], side[0], up), track(q[1], side[1], up), track(q[0], side[1], up)])
// Margem de cá do lago, do porto ao pé do quadro, e o ponto dela na altura y da tela, recuado m metros (na horizontal)
// para dentro da terra.
export const SHORE = LAKE.slice(7).reverse()
export const shore = (y: number, m = 0): Pt => {
  const i = Math.max(3, SHORE.findIndex((p, j) => j > 2 && p[1] >= y))
  const [a, b] = [SHORE[i - 1], SHORE[i]]
  return [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) - m * MPX * depth(y), y]
}
// Largo do porto (o estacionamento), entre a linha e o calçadão: q e lado.
export const LOT = { q: [720, 900], side: [26, 50] }
