import type { Pt } from '../../../battle/art'
import { TRACE } from '../trace'
import { line, stroke, type Detail } from './pen'

/*
 * Mãos e garras, decalcadas da imagem original. O cinza das falanges e das garras está em trace.ts; aqui, o tom mais claro das
 * garras, o mais escuro das peças do fundo e o fio branco das beiradas.
 */
type Hand = {
  /** Fios brancos, da raiz à ponta: a grossura no meio e o caminho. */
  crests: [wide: number, ...path: Pt[]][]
  /** As garras, as peças mais claras da mão: o número do laço em scale. */
  pale: number[]
  /** Peças na sombra: meia-luz direto sobre o preto, mais escura do que uma escama. */
  dim?: string
}
const HANDS: Record<'foreL' | 'foreR' | 'spurL' | 'spurR', Hand> = {
  foreL: {
    crests: [
      // Dedo de fora: a garra e o alto da falange
      [2.7, [114, 344.2], [112.1, 350], [111.9, 356.5], [113.1, 363.5], [116.4, 373]],
      [2, [113.6, 343.8], [117.6, 339.7], [123.4, 337.2]],
      // Dedo do meio: a garra e as duas falanges
      [3.7, [133.4, 364.4], [131.5, 371], [132.2, 377.6], [136, 385], [141, 389.8], [147.6, 392.8]],
      [2, [132.8, 362.4], [135.4, 359.6], [139, 357.6]],
      [2.1, [137.4, 356.8], [139.6, 353.4], [142.4, 349.8], [147, 347.3]],
      // Polegar: a ponta e a volta de fora
      [1.6, [167.4, 369.1], [170.6, 370.2], [174, 368]],
      [1.7, [154.2, 367.8], [154.4, 372.6], [157.8, 376.4]],
    ],
    pale: [10, 11, 12],
  },
  foreR: {
    crests: [
      // Dedo de fora
      [2.8, [475.6, 345], [477.9, 351], [477.9, 358], [475.8, 365], [470.6, 373.2]],
      [1.8, [469.8, 339.1], [473.4, 341.4], [476.4, 345.2]],
      // Dedo do meio
      [3.5, [452.4, 370.2], [453.2, 376], [451.2, 382.2], [446.6, 388.6], [440.4, 393], [431.6, 396.2]],
      [1.7, [449.8, 355.2], [452.7, 359.7], [455.1, 364.6], [455.8, 371.4]],
      // Polegar: na original o branco corre por dentro do gancho
      [2.5, [399.2, 364.2], [402.6, 368.9], [407.4, 370.8], [412, 370.2], [415.4, 368], [417.8, 365], [419.4, 361.2]],
      // Dorso
      [1.9, [430.2, 339.8], [433.6, 338.2], [437.6, 337.7], [441.6, 337.4]],
    ],
    pale: [7, 9, 10, 12],
    dim: 'M427.4 344.4Q434.6 343.6Q438.6 341L442 343.4L440.6 347.6Q434.6 348.6L429.6 350.6Q427 347.6M433 356.4Q436.4 352.6Q442 352.2L447.2 354.8Q442 355.6L436.6 358.8M408.4 373.6Q417 373.4L421 368.6Q422.4 371.6L421.8 374.4Q416.6 377.4',
  },
  spurL: {
    crests: [
      [2.7, [131.8, 327], [136, 321.6], [141.9, 317.4], [151.8, 312]],
      [2.7, [132.6, 327], [128.6, 333], [126.3, 339.6], [125.8, 346], [127.3, 353.6]],
      // Nó e dorso
      [1.9, [147, 321.4], [149, 325.8], [150.8, 330.2]],
      [2.2, [153.4, 332], [158.4, 333.9], [162.6, 336.4]],
    ],
    pale: [0, 1, 2],
    dim: 'M146.4 323.4L149.6 329.4Q149.4 333.6Q145.6 334.4L141.6 332.6Q145.2 329.6M147.4 338.6L152 335.8Q155.4 339.2L160.2 339L162.6 338.2Q162.6 342Q159.6 344.8Q154.2 344.8',
  },
  spurR: {
    crests: [
      [2.6, [443.8, 314.6], [449.6, 317.8], [454.9, 322.1], [460.8, 328.6]],
      [2.7, [463, 331.6], [465.2, 336.6], [465.9, 341.6], [465, 347], [462.4, 354]],
      [1.7, [449.6, 326.4], [448.1, 328.4], [445.9, 332.2], [444, 336.6]],
    ],
    pale: [0, 1],
    dim: 'M443 339L445.6 335.4Q447.4 339.4Q449.8 341L452.8 341L446 343.8Q443.8 342',
  },
}
const hands = (Object.keys(HANDS) as (keyof typeof HANDS)[]).flatMap((part): Detail[] => {
  const { crests, pale, dim = '' } = HANDS[part]
  const loops = TRACE[part].scale.split(/(?=M)/)
  return [
    { part, tone: 'soft', d: pale.map((l) => loops[l]).join('') + dim },
    ...crests.map(([wide, ...path]): Detail => ({ part, tone: 'bone', d: stroke(path, wide) })),
  ]
})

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

export const CLAWS: Detail[] = [...hands, ...feet]
