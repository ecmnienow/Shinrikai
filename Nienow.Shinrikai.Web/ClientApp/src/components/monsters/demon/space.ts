import { cos, cross, dot, minus, sin, size, times, unit, type V3 } from '../body/kin'
import type { Pt } from '../../battle/art'

/*
 * Espaço 3D do dragão demoníaco: x para a direita, y para baixo e z para fora da tela, na escala do viewBox. As matrizes
 * são 3x4, por linhas: [a b c x | d e f y | g h i z].
 */
export type Mat = number[]

export const mul = (m: Mat, n: Mat): Mat => {
  const out: Mat = new Array(12)
  for (let r = 0; r < 12; r += 4) {
    for (let c = 0; c < 4; c++) out[r + c] = m[r] * n[c] + m[r + 1] * n[c + 4] + m[r + 2] * n[c + 8]
    out[r + 3] += m[r + 3]
  }
  return out
}
export const apply = (m: Mat, [x, y, z]: V3): V3 => [
  m[0] * x + m[1] * y + m[2] * z + m[3],
  m[4] * x + m[5] * y + m[6] * z + m[7],
  m[8] * x + m[9] * y + m[10] * z + m[11],
]
/** Só o giro, sem o deslocamento: para direções. */
export const rotate = (m: Mat, [x, y, z]: V3): V3 => [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z]
export const shift = ([x, y, z]: V3): Mat => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]
export const grow = ([x, y, z]: V3): Mat => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]
/** Giro de deg graus em volta de um eixo unitário que passa pela origem. */
export const spin = ([x, y, z]: V3, deg: number): Mat => {
  const [c, s] = [cos(deg), sin(deg)]
  const k = 1 - c
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, 0, y * x * k + z * s, c + y * y * k, y * z * k - x * s, 0, z * x * k - y * s, z * y * k + x * s, c + z * z * k, 0]
}
/** Giros nos eixos da cena: x inclina para a frente ou para trás, y vira para os lados, z tomba no plano da tela. */
export const euler = ([x, y, z]: V3): Mat => mul(mul(spin([0, 0, 1], z), spin([0, 1, 0], y)), spin([1, 0, 0], x))
/** A mesma transformação, mas em volta do ponto p. */
export const about = (m: Mat, p: V3) => mul(mul(shift(p), m), shift(times(p, -1)))

/**
 * Leva o osso de repouso a→b ao osso posado a2→b2 pelo giro mais curto a partir do que o pai (base) já girou, e o estica
 * ao longo dele quando o comprimento muda.
 */
export function aim(base: Mat, a: V3, b: V3, a2: V3, b2: V3): Mat {
  const [rest, posed] = [minus(b, a), minus(b2, a2)]
  const u = unit(rotate(base, rest))
  const v = unit(posed)
  const c = cross(u, v)
  const k = 1 / (1 + Math.max(-0.999, dot(u, v)))
  const [x, y, z] = c
  const arc: Mat = [1 - k * (y * y + z * z), -z + k * x * y, y + k * x * z, 0, z + k * x * y, 1 - k * (x * x + z * z), -x + k * y * z, 0, -y + k * x * z, x + k * y * z, 1 - k * (x * x + y * y), 0]
  const along = unit(rest)
  const s = size(posed) / size(rest) - 1
  const stretch: Mat = [1 + s * along[0] * along[0], s * along[0] * along[1], s * along[0] * along[2], 0, s * along[1] * along[0], 1 + s * along[1] * along[1], s * along[1] * along[2], 0, s * along[2] * along[0], s * along[2] * along[1], 1 + s * along[2] * along[2], 0]
  return mul(shift(a2), mul(arc, mul([...base.slice(0, 3), 0, ...base.slice(4, 7), 0, ...base.slice(8, 11), 0], mul(stretch, shift(times(a, -1))))))
}
/** Junta do meio entre a raiz e a ponta, com ossos de comprimento a e b, dobrando para o lado de pole. */
export function bend(root: V3, tip: V3, a: number, b: number, pole: V3): V3 {
  const reach = minus(tip, root)
  const d = Math.min(size(reach), (a + b) * 0.998)
  const along = unit(reach)
  const side = unit(minus(pole, times(along, dot(pole, along))))
  const x = (a * a + d * d - b * b) / (2 * d)
  const y = Math.sqrt(Math.max(0, a * a - x * x))
  return [root[0] + along[0] * x + side[0] * y, root[1] + along[1] * x + side[1] * y, root[2] + along[2] * x + side[2] * y]
}

/** Câmera à frente do dragão, na altura do peito: o que vem para cá cresce e se afasta deste centro. */
const [EYE_X, EYE_Y, EYE] = [340, 330, 1100]
export const nearness = (z: number) => EYE / (EYE - Math.min(z, EYE * 0.6))
export const project = ([x, y, z]: V3): Pt => {
  const k = nearness(z)
  return [EYE_X + (x - EYE_X) * k, EYE_Y + (y - EYE_Y) * k]
}
/** O ponto do espaço, na profundidade z, que aparece em (x, y) na tela: é assim que o desenho ganha volume sem mudar. */
export const lift = (x: number, y: number, z: number): V3 => [EYE_X + (x - EYE_X) / nearness(z), EYE_Y + (y - EYE_Y) / nearness(z), z]
