import type { Pt } from '../../battle/art'
import { fix, lerp, mixPt, p2, smooth } from '../body/kin'
import type { Ink } from './ink'
import type { Frame } from './skeleton'
import { grip, limb, skinned } from './skin'
import { apply, lift, project } from './space'
import { headRelief } from './volume'

/*
 * Olho: uma amêndoa pequena sob a sobrancelha, à frente da fenda de magma, medida na referência. A íris amarela fica do lado
 * do focinho, a pupila pende da pálpebra e o resto é creme.
 */
/** Pálpebras do canto da frente ao de trás; a de cima desce até a de baixo quando ele pisca. */
const UPPER: Pt[] = [[333.9, 98.8], [334.9, 99.1], [336.2, 100.1], [337.5, 101.3], [338.8, 102.8], [339.7, 104.1], [340.4, 105.3]]
const LOWER: Pt[] = [[333.9, 98.8], [334, 100.2], [334.9, 101.6], [336.1, 102.8], [337.5, 103.9], [339, 104.8], [340.4, 105.3]]
const IRIS: Pt = [335.5, 100.6]
/** Do canto da frente ao de trás. */
const LONG: Pt = [0.72, 0.7]
/** A pele em que ele mora: preso só ao crânio, ele escorregaria sobre as escamas em volta. */
const DEPTH = headRelief(337.2, 102, 0)
const SOCKET = skinned('M337.2 102', (['neck1', 'neck2', 'skull'] as const).map(limb), 4, headRelief)

const oval = ([x, y]: Pt, along: number, across: number): Pt[] => Array.from({ length: 9 }, (_, i) => {
  const [c, s] = [Math.cos((i * Math.PI) / 4) * along, Math.sin((i * Math.PI) / 4) * across]
  return [x + LONG[0] * c - LONG[1] * s, y + LONG[1] * c + LONG[0] * s]
})
/**
 * open vai de 0 (fechado) a 1; look leva a íris para o focinho (negativo) ou para a nuca; a pupila estreita com o clarão do fogo (fire) e com
 * a fúria (rage), que faz o olho arder. */
export function drawEye(ink: Ink, f: Frame, { open, look, fire, rage }: { open: number; look: number; fire: number; rage: number }) {
  const held = grip(SOCKET, f)
  const place = (points: Pt[]) => points.map(([x, y]) => project(apply(held, lift(x, y, DEPTH))))
  const shape = (points: Pt[]) => {
    const seen = place(points)
    return `M${p2(seen[0])}${smooth(seen)}`
  }
  const lid = UPPER.map((p, i) => mixPt(LOWER[i], p, open))
  const almond = `${shape(lid)}${shape([...LOWER].reverse()).replace('M', 'L')}Z`
  const iris: Pt = [IRIS[0] + LONG[0] * look, IRIS[1] + LONG[1] * look]
  ink.d('eye.clip', almond)
  ink.d('eye.white', almond)
  ink.d('eye.iris', shape(oval(iris, 1.7, 1.9)))
  ink.d('eye.pupil', shape(oval([iris[0] + 0.75, iris[1] + 0.35], lerp(0.5, 0.26, Math.max(fire, rage)), 1.25)))
  ink.d('eye.glint', shape(oval([iris[0] - 0.45, iris[1] - 0.62], 0.34, 0.24)))
  ink.d('eye.lid', shape(lid))
  const [[x, y]] = place([iris])
  ink.move('eye.glow', `translate(${fix(x)} ${fix(y)})`)
  ink.fade('eye.glow', 0.85 * rage * open)
}
