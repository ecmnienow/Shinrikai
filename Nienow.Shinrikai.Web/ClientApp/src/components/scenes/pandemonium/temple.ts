import { poly, pt, type Pt } from './layout'

/*
 * O palácio em três dimensões: a corre pela fachada, da esquerda para a direita, b é a altura acima da linha do lago e c entra
 * no morro. Ele olha para o lago, à esquerda de quem vê, e tudo está acima do olho: as linhas descem para o fundo.
 */
const TURN = 0.32
const [COS, SIN] = [Math.cos(TURN), Math.sin(TURN)]
const [EYE_X, EYE_Y, FAR, CORNER] = [341, 414, 1150, 650]
export const at = (a: number, b: number, c = 0): Pt => {
  const k = FAR / (FAR + a * SIN + c * COS)
  return [EYE_X + (CORNER + a * COS - c * SIN - EYE_X) * k, EYE_Y - b * k]
}
export const wall = (a0: number, a1: number, b0: number, b1: number, c = 0) => poly([at(a0, b1, c), at(a1, b1, c), at(a1, b0, c), at(a0, b0, c)])
/** Lado esquerdo de um bloco. */
export const flank = (a: number, b0: number, b1: number, c0: number, c1: number) => poly([at(a, b1, c1), at(a, b1, c0), at(a, b0, c0), at(a, b0, c1)])
/** Face de baixo de um beiral. */
export const soffit = (a0: number, a1: number, b: number, c0: number, c1: number) => poly([at(a0, b, c0), at(a1, b, c0), at(a1, b, c1), at(a0, b, c1)])

/** Fileira de nichos: onde começa e acaba, altura, profundidade e quantos. */
export type Niches = [a0: number, a1: number, b0: number, b1: number, c: number, n: number]
export const NICHES: Niches[] = [[2, 128, 318, 342, 44, 9], [27, 103, 356, 386, 58, 5], [48, 82, 400, 416, 66, 3]]
export const arches = ([a0, a1, , , , n]: Niches) => Array.from({ length: n }, (_, i) => {
  const w = (a1 - a0) / n
  return { l: a0 + w * (i + 0.2), r: a0 + w * (i + 0.8), w }
})
export const arch = (l: number, r: number, b0: number, b1: number, c: number, right = b0) => {
  const spring = b1 - (r - l) / 2
  return `M${pt(at(l, b0, c))}L${pt(at(l, spring, c))}Q${pt(at(l, b1, c))} ${pt(at((l + r) / 2, b1, c))}Q${pt(at(r, b1, c))} ${pt(at(r, spring, c))}L${pt(at(r, right, c))}Z`
}
// Altura, em c, em que a água esquerda do frontão começa a tapar o que está atrás.
const [EAVE, PEAK] = [at(-10, 331, -8), at(65, 361.5, -8)]
const rake = (a: number, c: number) => {
  const [x, y] = at(a, 1, c)
  return (EYE_Y - EAVE[1] - ((PEAK[1] - EAVE[1]) * (x - EAVE[0])) / (PEAK[0] - EAVE[0])) / (EYE_Y - y)
}
/** Os vãos que se acendem, só no pedaço que o frontão deixa ver. */
export const WINDOWS = NICHES.flatMap((row, k) => arches(row).slice(0, k ? 5 : 2).map(({ l, r }, i) => {
  const [, , b0, b1, c] = row
  const low = k ? b0 : b0 + i * 9
  return arch(l, r, Math.max(low, rake(l, c)), b1, c, Math.max(low, rake(r, c)))
})).join('')

/** Porta de bronze, no fundo do pórtico: vão, altura e profundidade. */
export const DOOR = { a0: 53, a1: 77, b0: 254, b1: 300, c: 12 }
