import type { Point } from './bones'
import type { Layer } from './layers'

/*
 * O que as garras do dragão branco arrancam do vermelho, degrau a degrau (parts/degrees.ts): três riscos nas escamas, com a brasa
 * de dentro à mostra; membrana rasgada, por onde se vê o céu; e chifre, espinho ou garra partidos, que caem e ficam para trás.
 */
export { degreeOf, FREED, LURE, STEPS } from '../parts/degrees'

interface Spot { degree: number; layer: Layer }
/** rake e rip: três riscos de comprimento size, inclinados turn graus; gold, nas placas do ventre. hole: um pedaço da membrana que se foi. */
interface Slash extends Spot { kind: 'rake' | 'rip' | 'hole'; at: Point; size: number; turn: number; gold?: boolean }
/** A linha da fratura e, com os cantos, a parte de fora dela; center é o meio do pedaço que cai. */
export interface Snap extends Spot { kind: 'snap'; line: Point[]; corners: Point[]; center: Point }
export type Wound = Slash | Snap
const slash = (degree: number, kind: Slash['kind'], layer: Layer, at: Point, size: number, turn: number, gold = false): Slash => ({ degree, kind, layer, at, size, turn, gold })

export const WOUNDS: Wound[] = [
  slash(3, 'rake', 'body', [1446, 532], 124, 74, true),
  slash(4, 'rip', 'wingN', [690, 158], 150, -34),
  { degree: 5, kind: 'snap', layer: 'skull', line: [[1524, 178], [1513, 181], [1516, 190], [1506, 188], [1500, 196]], corners: [[1438, 142], [1404, 92], [1432, 60]], center: [1474, 136] },
  slash(6, 'rake', 'thighN', [1074, 590], 108, 62),
  slash(7, 'rip', 'wingM', [588, 384], 118, -22),
  { degree: 7, kind: 'snap', layer: 'body', line: [[404, 662], [398, 672], [406, 678], [400, 690]], corners: [[345, 692], [345, 655]], center: [382, 675] },
  slash(8, 'rake', 'body', [1152, 516], 128, 16),
  slash(9, 'hole', 'wingN', [928, 262], 60, -28),
  { degree: 10, kind: 'snap', layer: 'skull', line: [[1454, 204], [1443, 210], [1449, 219], [1437, 223], [1441, 236]], corners: [[1396, 218], [1360, 158], [1382, 138]], center: [1412, 196] },
  slash(10, 'rake', 'body', [1440, 384], 96, 48),
  slash(11, 'rake', 'body', [560, 722], 112, 24),
  { degree: 11, kind: 'snap', layer: 'body', line: [[30, 572], [42, 567], [48, 575], [62, 566]], corners: [[84, 530], [20, 530]], center: [52, 556] },
  slash(12, 'rip', 'wingN', [440, 92], 128, -22),
  slash(12, 'rip', 'wingF', [1190, 180], 96, -28),
  slash(13, 'rake', 'shoulderN', [1302, 580], 104, 58),
  slash(14, 'hole', 'wingM', [690, 420], 54, -16),
  slash(14, 'rake', 'skull', [1640, 284], 44, 38),
  slash(15, 'rake', 'body', [1402, 622], 138, 66, true),
  slash(15, 'hole', 'wingN', [612, 170], 46, -20),
  { degree: 15, kind: 'snap', layer: 'wingN', line: [[1006, 20], [1013, 29], [1008, 37], [1015, 47]], corners: [[1075, 34], [1085, 2]], center: [1040, 26] },
]
/** Número de cada ferida em WOUNDS que já existe no degrau. */
export const openAt = (degree: number) => WOUNDS.flatMap((w, i) => (w.degree <= degree ? [i] : []))
/** O ponto da ferida, para o que salta dela. */
export const spotOf = (wound: Wound) => (wound.kind === 'snap' ? wound.line[Math.floor(wound.line.length / 2)] : wound.at)
