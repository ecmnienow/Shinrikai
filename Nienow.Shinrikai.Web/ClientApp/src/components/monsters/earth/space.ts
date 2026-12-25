import { apply, mul, RAD, turn, type Frame, type V3 } from '../parts/space'

export * from '../parts/space'

/*
 * A câmera do dragão da terra, na escala do viewBox: o corpo está virado YAW graus para quem olha, e ela fica a EYE dele, na
 * altura do peito.
 */
/** Matriz 2D do canvas: [a, b, c, d, e, f]. */
export type Affine = [number, number, number, number, number, number]
const YAW = 17 * RAD
const [C, S] = [Math.cos(YAW), Math.sin(YAW)]
const PIVOT: V3 = [560, 640, 0]
const EYE: V3 = [600, 380, 2600]
/** Direção na tela de um passo de x para o lado: por onde o chão corre. */
export const ACROSS: V3 = [C, 0, -S]

/** Ponto na tela e quanto a perspectiva o aumenta. */
export function project([x, y, z]: V3): [x: number, y: number, k: number] {
  const dx = x - PIVOT[0]
  const dz = z - PIVOT[2]
  const k = EYE[2] / (EYE[2] - (S * dx + C * dz))
  return [EYE[0] + (C * dx - S * dz + PIVOT[0] - EYE[0]) * k, EYE[1] + (y - EYE[1]) * k, k]
}
/** Uma peça é um plano no espaço: at é o ponto dela na tela, c o mesmo ponto no corpo, ex e ey os lados. */
export interface Plane { at: [number, number]; c: V3; ex: V3; ey: V3 }
/** Matriz que leva o desenho de repouso da peça ao lugar dela no osso: gira em 3D e só então é projetada. */
export function matrixOf({ at, c, ex, ey }: Plane, frame: Frame): Affine {
  const [x, y, k] = project(apply(frame, c))
  const grow = 1 + (frame.grow ?? 0)
  const side = (v: V3) => {
    const [a, b, d] = mul(turn(frame.q, v), grow)
    const dz = S * a + C * d
    return [k * (C * a - S * d) + ((x - EYE[0]) * k * dz) / EYE[2], k * b + ((y - EYE[1]) * k * dz) / EYE[2]]
  }
  const [a, b] = side(ex)
  const [e, f] = side(ey)
  return [a, b, e, f, x - a * at[0] - e * at[1], y - b * at[0] - f * at[1]]
}
export const through = ([a, b, c, d, e, f]: Affine, [x, y]: [number, number]): [number, number] => [a * x + c * y + e, b * x + d * y + f]
