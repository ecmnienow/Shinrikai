/*
 * Contas em 3D dos bichos pintados em canvas: x para a frente deles, y para baixo e z para quem olha.
 */
export type V3 = [number, number, number]
/** Giro em quatérnio [x, y, z, w]. */
export type Quat = [number, number, number, number]
/** Para onde um osso leva o que estava em torno de rest: a posição at, o giro q e quanto cresce. */
export interface Frame { rest: V3; at: V3; q: Quat; grow?: number }

const { sin, cos, min, max, hypot, floor, PI } = Math
export const TAU = PI * 2
export const RAD = PI / 180
export const clamp = (x: number, a = 0, b = 1) => max(a, min(b, x))
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Sobe de a a b e desce de c a d. */
export const pulse = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t))
/** Baque em 0 que se amortece; os primeiros quadros o armam, para não ser um estalo. */
export const thud = (t: number, fade = 6) => (t < 0 ? 0 : Math.min(1, t / 0.05) * Math.exp(-fade * t))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const frac = (x: number) => x - floor(x)

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]
export const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
export const size = (a: V3) => hypot(a[0], a[1], a[2])
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: V3) => mul(a, 1 / (size(a) || 1))

/** Aplica o segundo giro e depois o primeiro. */
export const qmul = ([a, b, c, d]: Quat, [e, f, g, h]: Quat): Quat => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g]
const qunit = (q: Quat): Quat => {
  const l = hypot(...q) || 1
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]
}
/** Giro pequeno por eixo, em graus: x tomba para os lados, y vira, z inclina no plano da tela (positivo abaixa a frente). */
export const euler = (x: number, y: number, z: number): Quat => {
  const [a, b, c] = [x, y, z].map((v) => (v * RAD) / 2)
  return qmul(qmul([0, 0, sin(c), cos(c)], [0, sin(b), 0, cos(b)]), [sin(a), 0, 0, cos(a)])
}
export const slerp = (a: Quat, b: Quat, t: number): Quat => {
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1
  return qunit([lerp(a[0], b[0] * s, t), lerp(a[1], b[1] * s, t), lerp(a[2], b[2] * s, t), lerp(a[3], b[3] * s, t)])
}
export const turn = ([x, y, z, w]: Quat, v: V3): V3 => {
  const t = mul(cross([x, y, z], v), 2)
  return add(add(v, mul(t, w)), cross([x, y, z], t))
}
/** Menor giro que leva a direção a à direção b. */
export const between = (a: V3, b: V3): Quat => {
  const u = unit(a)
  const v = unit(b)
  return qunit([...cross(u, v), 1 + dot(u, v)])
}
export const apply = ({ rest, at, q, grow = 0 }: Frame, p: V3): V3 => add(at, turn(q, mul(sub(p, rest), 1 + grow)))
/** O mesmo osso, com mais um giro em torno de pivot. */
export const about = (frame: Frame, pivot: V3, q: Quat): Frame => ({ rest: pivot, at: apply(frame, pivot), q: qmul(q, frame.q) })

/** Junta do meio entre raiz e ponta, dobrando para o lado de pole; se não alcança, os dois ossos esticam um nada. */
export function bend(root: V3, tip: V3, a: number, b: number, pole: V3): V3 {
  const reach = sub(tip, root)
  const d = size(reach)
  const k = max(1, d / ((a + b) * 0.996))
  const along = unit(reach)
  const side = unit(sub(pole, mul(along, dot(pole, along))))
  const x = (a * a * k * k + d * d - b * b * k * k) / (2 * d)
  return add(add(root, mul(along, x)), mul(side, Math.sqrt(max(0, a * a * k * k - x * x))))
}
