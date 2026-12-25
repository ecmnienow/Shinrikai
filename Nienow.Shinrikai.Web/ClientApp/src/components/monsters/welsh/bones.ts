import type { Limb } from '../parts/gait'
import type { V3 } from '../parts/space'

/*
 * O esqueleto do dragão de Gales na pose do desenho, em unidades da cena: x para a frente, y para baixo e z para quem olha.
 */
export type Point = [x: number, y: number]
/** Da nuca à ponta da cauda, pelo meio do corpo. */
export const SPINE: Point[] = [[1652, 312], [1612, 319], [1570, 329], [1530, 346], [1492, 375], [1458, 413], [1430, 462], [1390, 512], [1330, 546], [1250, 560], [1160, 564], [1075, 574], [1012, 592], [947, 621], [887, 650], [822, 678], [757, 702], [689, 721], [619, 731], [548, 733], [479, 729], [409, 724], [339, 726], [270, 732], [201, 721], [141, 683], [88, 635], [55, 598]]

/**
 * root: ombro ou quadril; mid: cotovelo ou joelho; end: punho ou jarrete; ankle, só nas de trás; ball: onde o pé apoia. home:
 * meio da passada, contado da pose do desenho. x: em que altura do corpo a perna se prende.
 */
interface LegBones { root: V3; mid: V3; end: V3; ankle?: V3; ball: V3; home: number; x: number }
export const LEGS: Record<Limb, LegBones> = {
  foreN: { root: [1296, 566, 78], mid: [1243, 656, 88], end: [1298, 754, 98], ball: [1326, 806, 98], home: 26, x: 1330 },
  foreF: { root: [1432, 590, -52], mid: [1410, 684, -56], end: [1506, 758, -50], ball: [1546, 800, -60], home: -72, x: 1330 },
  hindN: { root: [1075, 574, 60], mid: [1034, 668, 58], end: [925, 688, 60], ankle: [905, 756, 66], ball: [914, 802, 78], home: 92, x: 1080 },
  hindF: { root: [1122, 592, -46], mid: [1228, 656, -58], end: [1126, 690, -56], ankle: [1186, 760, -54], ball: [1212, 796, -60], home: -88, x: 1080 },
}

/** N é a asa de cá, F a de lá e M a de trás, que nasce mais abaixo no lombo. */
export type Wing = 'wingN' | 'wingM' | 'wingF'
/**
 * side: 1 para cá, -1 para lá. late: atraso dela no balanço, em voltas. base: pontos que ficam no corpo. arm, fore e fingers: a
 * linha de cada osso, da raiz à ponta; o quarto dedo nasce no cotovelo.
 */
interface WingBones { side: 1 | -1; x: number; late: number; shoulder: V3; elbow: V3; wrist: V3; base: Point[]; arm: Point[]; fore: Point[]; fingers: Point[][] }
export const WINGS: Record<Wing, WingBones> = {
  wingN: {
    side: 1, x: 1330, late: 0, shoulder: [1352, 457, 88], elbow: [1084, 336, 128], wrist: [958, 92, 114],
    base: [[1262, 520], [1300, 545], [1345, 590], [1392, 588], [1372, 530], [1330, 500]],
    arm: [[1392, 508], [1352, 457], [1280, 406], [1200, 370], [1125, 343], [1090, 332]],
    fore: [[1080, 328], [1024, 250], [985, 187], [957, 110], [1000, 60], [1066, 18]],
    fingers: [
      [[960, 57], [880, 51], [750, 36], [600, 23], [450, 15], [300, 13], [130, 17], [57, 31], [8, 61]],
      [[946, 88], [840, 84], [700, 100], [540, 130], [400, 162], [312, 194], [244, 234], [216, 264]],
      [[942, 106], [880, 139], [800, 190], [720, 254], [662, 306], [632, 357]],
      [[1086, 347], [1040, 375], [960, 425], [890, 480], [843, 526], [817, 576]],
    ],
  },
  wingM: {
    side: -1, x: 1250, late: 0.16, shoulder: [1330, 482, -44], elbow: [1232, 424, -62], wrist: [1034, 352, -56],
    base: [[1262, 522], [1330, 490]],
    arm: [[1330, 482], [1285, 452], [1232, 424]],
    fore: [[1232, 424], [1130, 386], [1034, 352], [1064, 317]],
    fingers: [
      [[1034, 351], [880, 316], [750, 308], [600, 313], [450, 330], [330, 352], [246, 378], [186, 410], [147, 455]],
      [[1030, 362], [900, 363], [760, 382], [620, 442], [543, 488], [504, 533], [487, 560]],
      [[1036, 374], [960, 425], [880, 489], [834, 537], [819, 566]],
      [[1232, 424], [1140, 431], [1082, 461], [1046, 505], [1024, 551]],
    ],
  },
  wingF: {
    side: -1, x: 1400, late: 0.07, shoulder: [1418, 414, -96], elbow: [1337, 313, -109], wrist: [1296, 182, -100],
    base: [[1412, 392], [1376, 412], [1346, 420], [1318, 402]],
    arm: [[1418, 414], [1364, 350], [1337, 313]],
    fore: [[1337, 313], [1305, 230], [1299, 198], [1318, 147], [1277, 119]],
    fingers: [
      [[1288, 160], [1200, 141], [1080, 129], [960, 130], [872, 167]],
      [[1286, 180], [1200, 197], [1120, 238], [1059, 296]],
      [[1285, 194], [1240, 283], [1213, 354], [1202, 392]],
    ],
  },
}
export const WING_NAMES = Object.keys(WINGS) as Wing[]

/** Nuca, eixo da mandíbula, olho e a inclinação dele, em graus. */
export const HEAD = { nape: [1630, 314, 0] as V3, hinge: [1656, 322, 0] as V3, eye: [1686, 297.4] as Point, tilt: 36 }
