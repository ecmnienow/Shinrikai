import type { Pt } from '../../../battle/art'
import type { Part } from '../rig'
import type { Side } from '../skeleton'
import { line, stroke, type Detail } from './pen'

/*
 * Mãos e garras. No desenho a mão é quase uma mancha preta: aqui a luz do alto acha os tendões, os nós dos dedos, a dobra de
 * pele de onde sai cada garra e a crista dela, sempre dentro do contorno.
 */
/** Um dedo com a garra dele, da mão para a ponta. */
type Finger = {
  /** Tendão do dorso, do pulso ao nó. */
  tendon: Pt[]
  /** Cutícula: arco de pele que abraça a raiz da garra. */
  cuticle: Pt[]
  /** Crista da garra, onde a luz corre. */
  crest: Pt[]
  /** Estrias do corno, ao lado da crista. */
  grain: Pt[][]
  /** Rugas do nó. */
  folds: Pt[][]
  /** Luz do espinho que se ergue do nó. */
  spur?: Pt[]
  /** Almofada: a carne da palma que faz a volta no vão entre este dedo e o vizinho. */
  pad?: Pt[]
}
const LEFT: Finger[] = [
  // Polegar: o gancho de baixo
  {
    tendon: [[168, 350.6], [163.4, 352.4], [160.4, 357]],
    cuticle: [[154, 369], [156, 364.6], [160.4, 361.6], [165.4, 363.2]],
    crest: [[156.8, 369], [159.6, 373], [164.4, 374.4], [169.6, 372.2], [173.6, 368.4]],
    grain: [[[156, 373], [160.6, 376.4], [166.4, 376]]],
    folds: [[[156.4, 361.4], [160, 358.8], [164.4, 359.6]]],
    pad: [[164.8, 362.2], [167.4, 359.2], [171.8, 355.4]],
  },
  // Dedo do meio: a garra maior
  {
    tendon: [[163, 346.4], [151, 349.4], [141.4, 357.6]],
    cuticle: [[130.8, 367.4], [134.4, 363.2], [140.6, 364], [143.4, 372]],
    crest: [[131.4, 371], [131.4, 378.6], [136, 387], [143.4, 391.8], [151.4, 393.7]],
    grain: [[[141, 371], [140.6, 378.6], [143.8, 386], [149, 391.6]], [[136.8, 369], [136.4, 376.6], [139, 384]]],
    folds: [[[133, 361.6], [137, 359.4], [141.4, 361.4]], [[135.4, 358.4], [139, 356.4], [143.4, 358.6]]],
    pad: [[144, 370], [146.4, 366.2], [151.6, 363.4]],
  },
  // Dedo de fora, atrás do da espora
  {
    tendon: [[163, 342.8], [152, 343.4], [142, 343]],
    cuticle: [[118, 351.6], [118, 348.2], [116.2, 345.4], [112.6, 344.8]],
    crest: [[112, 347.4], [110.9, 352.6], [111.2, 359.4], [113, 366]],
    grain: [[[116.6, 352.6], [115, 358.4], [114.8, 364.8], [116.2, 371.8]]],
    folds: [[[119.6, 344.4], [118, 341.8], [114.6, 340.6]]],
  },
]
const RIGHT: Finger[] = [
  // Polegar
  {
    tendon: [[419.6, 351.4], [424, 354.4], [427, 359]],
    cuticle: [[419.8, 357.4], [423.4, 360], [426.2, 364.6], [427.2, 369.6]],
    crest: [[399.4, 365], [402.4, 370.6], [408, 374.8], [414.6, 375.8], [420.6, 373.2]],
    grain: [[[404, 374], [411, 378], [418.4, 377.6]]],
    folds: [[[424.4, 356.6], [428, 359.4], [430.4, 364]]],
    pad: [[408.4, 353.6], [412.2, 358.4], [413.8, 362.4]],
  },
  // Dedo do meio
  {
    tendon: [[424, 351.6], [437.6, 354.2], [446.6, 361]],
    cuticle: [[437.8, 371], [442.4, 366.8], [450.6, 367], [456.6, 372]],
    crest: [[453.6, 373], [451.8, 380], [446.4, 387], [439, 392.4], [431, 396]],
    grain: [[[439.4, 374], [440.4, 380.4], [438.2, 387], [432.4, 393]], [[447.6, 372], [446.6, 379], [442.6, 385.6]]],
    folds: [[[440, 364.6], [446, 361.4], [453.4, 363]], [[443.4, 359.4], [448.6, 357.4], [453.6, 359.4]]],
    pad: [[429.4, 367.6], [432.2, 365], [436.8, 367.6]],
  },
  // Dedo de fora
  {
    tendon: [[424, 349], [438, 349], [450, 347.6]],
    cuticle: [[468.4, 352.6], [468.8, 349], [471.4, 346.2], [476, 345.6]],
    crest: [[476.6, 348.4], [478, 353.4], [477.6, 360.2], [475, 367]],
    grain: [[[470.8, 353.4], [472.4, 359], [472.2, 365.6], [470.6, 372.6]]],
    folds: [[[469, 345.8], [470.4, 343], [474, 341.6]]],
  },
]
/** O dedo da espora, na frente dos outros: o espinho sobe do nó e a garra desce dele. */
const SPURRED: Record<Side, Finger> = {
  L: {
    tendon: [[162, 339.6], [152, 338.4], [142.6, 334.4]],
    cuticle: [[139.4, 336], [139.6, 331.6], [136.6, 327.6], [131, 327]],
    crest: [[127.8, 332.8], [125.8, 339], [125.6, 345.6], [127, 352]],
    grain: [[[133.6, 333.4], [130.6, 340], [129.4, 347.2]]],
    folds: [[[144, 331.4], [142.4, 327.8], [139.6, 325.6]]],
    spur: [[151.6, 312.6], [146.6, 314.8], [142, 317.6], [136.4, 322]],
  },
  R: {
    tendon: [[426, 346.4], [440, 343.4], [451.6, 336.4]],
    cuticle: [[455, 337.4], [454.8, 333.4], [458, 330.2], [463.8, 330.6]],
    crest: [[464.4, 334], [465.8, 339.4], [465, 346], [462.6, 352.6]],
    grain: [[[459.4, 335], [461.6, 341.4], [462.4, 348.6]]],
    folds: [[[451.6, 333.4], [453, 329.8], [456, 327.8]]],
    spur: [[443.8, 314.4], [448.4, 317], [453, 319.8], [457.4, 323.4]],
  },
}
const hand = (part: Part, fingers: Finger[]) => fingers.flatMap(({ tendon, cuticle, crest, grain, folds, spur, pad }): Detail[] => [
  { part, tone: 'soft', d: stroke(tendon, 2.6) },
  // O gume do tendão fica do lado da luz.
  { part, tone: 'edge', d: stroke(tendon.map(([x, y]): Pt => [x - 0.2, y - 0.9]), 0.7) },
  { part, tone: 'edge', d: stroke(cuticle, 1.1) },
  { part, tone: 'bone', d: stroke(crest, 1.1) },
  ...grain.map((g): Detail => ({ part, tone: 'soft', d: stroke(g, 1) })),
  ...folds.map((f): Detail => ({ part, tone: 'edge', d: stroke(f, 0.7) })),
  ...(spur ? [{ part, tone: 'bone', d: stroke(spur, 1.1) } satisfies Detail] : []),
  ...(pad ? [{ part, tone: 'soft', d: stroke(pad, 1.7) } satisfies Detail] : []),
])

/** Pés: o brilho das garras já está no desenho; faltavam as estrias do corno, que correm da raiz à ponta. */
const HORNY: Pt[][] = [
  // Pé esquerdo, de fora para dentro
  [[125, 546], [119.6, 553], [116, 561]],
  [[147, 544.4], [136, 554.4], [129.4, 569.6]],
  [[177, 546.4], [166.6, 554.6], [160, 568.6]],
  [[230.4, 543], [235, 547.4], [238.4, 552.6]],
  // Pé direito
  [[380, 551.6], [370.6, 562.4], [364.8, 578.6]],
  [[409.4, 556], [412.6, 567], [416, 580], [417.6, 591]],
  [[440.6, 555.6], [449.6, 567.6], [454.4, 583.6]],
  [[461, 553.4], [467, 561], [472, 570.6]],
]
const feet = HORNY.map((g): Detail => ({ part: 'trunk', tone: 'groove', line: 0.55, d: line(g) }))

export const CLAWS: Detail[] = [...hand('foreL', LEFT), ...hand('foreR', RIGHT), ...hand('spurL', [SPURRED.L]), ...hand('spurR', [SPURRED.R]), ...feet]
