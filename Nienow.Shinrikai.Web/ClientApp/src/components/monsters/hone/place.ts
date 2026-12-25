import type { Pt } from '../../battle/art'
import { GRIPS, handAxes, handPose, type Grip, type GripName, type HandPose } from '../body/hand'
import { cos, cross, plus, sin, times, unit, type V3 } from '../body/kin'

/** Mão parada fora do rig, dita pelo pulso e pelos giros na tela. */
export type HandPlace = {
  /** Pulso, e o rumo na tela do antebraço que chega nele, em graus (0 para a direita, 90 para baixo). */
  at: Pt
  dir: number
  /** Giro na tela: 0 com a palma para o aluno, 180 com o dorso, e 90 com ela para baixo num antebraço que aponta à esquerda. */
  roll: number
  /** Dobra do pulso para o lado da palma e inclinação para o lado do polegar. */
  flex?: number
  tilt?: number
  /** Quanto o antebraço avança para o aluno, em graus. */
  lean?: number
  /** Mão direita dela, a que fica à esquerda da tela. */
  right: boolean
  grip: GripName | Grip
}

export function placeHand({ at: [x, y], dir, roll, flex = 0, tilt = 0, lean = 0, right, grip }: HandPlace): HandPose {
  const fore: V3 = [cos(dir) * cos(lean), sin(dir) * cos(lean), sin(lean)]
  const facing = unit(plus([0, 0, 1], times(fore, -fore[2])))
  const palm = plus(times(facing, cos(roll)), times(cross(fore, facing), sin(roll)))
  return handPose([x, y, 0], fore, handAxes(fore, palm, flex, tilt, right ? 1 : -1), typeof grip === 'string' ? GRIPS[grip] : grip)
}
