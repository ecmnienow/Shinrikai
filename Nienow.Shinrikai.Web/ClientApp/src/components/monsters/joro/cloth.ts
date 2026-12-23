import { add, at, frame, num, polar, pt, samples, type Pt } from '../../battle/art'
import { line, mix, pick, poly, smooth } from './look'

/*
 * Tecido e bordado do kimono: a dobra é uma faixa de sombra com a crista acesa ao lado, nunca um risco, e os motivos são
 * desenhados em volta de 0 0 para serem bordados onde a peça pedir. Duas luzes: a queda, à esquerda, larga e azulada, e a
 * lua, à direita, só na borda.
 */

/** Faixa ao longo da cúbica c, com meia largura w(t) e deslocada shift(t) na normal. */
export const ribbon = (c: Pt[], w: (t: number) => number, shift: (t: number) => number = () => 0, n = 12) => {
  const side = (k: number) => samples(n).map((t): Pt => {
    const { nx, ny } = frame(c, t)
    const d = shift(t) + k * w(t)
    return add(at(c, t), [nx * d, ny * d])
  })
  return poly([...side(1), ...side(-1).reverse()])
}

export type Folds = { dark: string; lit: string; crease: string }
/**
 * Dobra que nasce fechada e abre até o fim da curva (open) ou fecha nas duas pontas: vale na sombra, crista acesa do lado
 * da queda e o vinco entre as duas.
 */
export const fold = (c: Pt[], w: number, open = true): Folds => {
  const grow = open ? (t: number) => w * t ** 0.8 : (t: number) => w * Math.sin(Math.PI * t)
  return {
    dark: ribbon(c, (t) => grow(t) * 0.62, (t) => -grow(t) * 0.55),
    lit: ribbon(c, (t) => grow(t) * 0.3, (t) => grow(t) * 0.62),
    crease: line(samples(12).map((t) => at(c, t))),
  }
}
export const gather = (folds: Folds[]): Folds => ({
  dark: folds.map((f) => f.dark).join(''),
  lit: folds.map((f) => f.lit).join(''),
  crease: folds.map((f) => f.crease).join(''),
})
/** Pregas em leque da linha de cima à de baixo, nas posições us (0 a 1), cada uma com o seu desvio. */
export const drape = (top: (u: number) => Pt, bottom: (u: number) => Pt, us: number[], w: number, seed: number) =>
  gather(us.map((u, k) => {
    const [a, b] = [top(u), bottom(u)]
    const lean = pick(seed + k, -3, 3)
    return fold([a, add(mix(a, b, 0.35), [lean - (b[0] - a[0]) * 0.12, 0]), add(mix(a, b, 0.7), [lean * 0.6, 0]), b], w * pick(seed + k + 30, 0.6, 1.25))
  }))

/** Folha de bordo de sete pontas e raio r, com o cabo. */
export const maple = (r: number) => {
  const lobes = [0.5, 0.78, 0.94, 1, 0.94, 0.78, 0.5]
  return poly(lobes.flatMap((len, k) => {
    const a = -90 + (k - 3) * 42
    return [polar(r * len * 0.55, a - 10), polar(r * len * 0.62, a - 13), polar(r * len, a), polar(r * len * 0.62, a + 13), polar(r * len * 0.55, a + 10), polar(r * 0.24, a + 21)]
  }).slice(0, -1).concat([[r * 0.05, r * 0.2], [r * 0.12, r * 0.62], [0, r * 0.62], [-r * 0.05, r * 0.2]] as Pt[]))
}
/** Nervuras da folha. */
export const veins = (r: number) => [0.42, 0.66, 0.8, 0.86, 0.8, 0.66, 0.42].map((len, k) => `M0 0L${pt(polar(r * len, -90 + (k - 3) * 42))}`).join('')

/** Higanbana de perfil: a umbela de tépalas recurvadas e os estames compridos em arco. */
export const licoris = (r: number, seed: number) => {
  const petals = Array.from({ length: 13 }, (_, k) => {
    const a = -188 + k * 16.4
    const reach = r * pick(seed + k, 0.62, 0.86)
    const out = a > -90 ? 1 : -1
    const c: Pt[] = [[0, 0], polar(reach * 0.62, a), polar(reach * 1.02, a + out * 14), polar(reach * 0.8, a + out * 52)]
    return ribbon(c, (t) => r * 0.06 * Math.sin(Math.PI * Math.min(0.96, t + 0.12)), undefined, 8)
  }).join('')
  const stamens = Array.from({ length: 11 }, (_, k) => {
    const a = -172 + k * 16.4
    const tip = polar(r * pick(seed + k + 20, 1.12, 1.36), a)
    return { d: `M0 0Q${pt(polar(r * 0.95, a + (a > -90 ? 16 : -16)))} ${pt(tip)}`, tip }
  })
  return { petals, stamens: stamens.map((x) => x.d).join(''), anthers: stamens.map(({ tip: [x, y] }) => `M${num(x - r * 0.03)} ${num(y)}h${num(r * 0.06)}`).join('') }
}

/** Teia bordada em leque a partir de c, entre os ângulos a0 e a1. */
export const webFan = (c: Pt, r: number, a0: number, a1: number, spokes: number, rings: number, seed = 1) => {
  const end = (j: number, f: number) => add(c, polar(r * f * pick(seed + j, 0.88, 1.08), a0 + ((a1 - a0) * j) / spokes))
  return samples(spokes).map((_, j) => `M${pt(c)}L${pt(end(j, 1))}`).join('') +
    Array.from({ length: rings }, (_, n) => (n + 1.4) / (rings + 0.6)).map((f) => `M${pt(end(0, f))}${samples(spokes).slice(1).map((_, j) => `Q${pt(mix(c, mix(end(j, f), end(j + 1, f), 0.5), 0.9))} ${pt(end(j + 1, f))}`).join('')}`).join('')
}

/** Aranha bordada, de cabeça para baixo no fio. */
export const spiderlet = (r: number) => ({
  body: `M0 ${num(-r * 0.75)}C${num(r * 0.36)} ${num(-r * 0.7)} ${num(r * 0.36)} ${num(r * 0.05)} 0 ${num(r * 0.12)}C${num(-r * 0.36)} ${num(r * 0.05)} ${num(-r * 0.36)} ${num(-r * 0.7)} 0 ${num(-r * 0.75)}ZM0 ${num(r * 0.1)}C${num(r * 0.2)} ${num(r * 0.12)} ${num(r * 0.2)} ${num(r * 0.42)} 0 ${num(r * 0.46)}C${num(-r * 0.2)} ${num(r * 0.42)} ${num(-r * 0.2)} ${num(r * 0.12)} 0 ${num(r * 0.1)}Z`,
  legs: [-1, 1].flatMap((x) => [[0.62, -0.5, 0.86, -1.1], [0.78, -0.02, 1.08, -0.34], [0.8, 0.42, 1.1, 0.5], [0.6, 0.7, 0.8, 1.25]].map(([kx, ky, fx, fy]) => `M${num(x * r * 0.12)} ${num(r * 0.24)}L${num(x * r * kx)} ${num(r * ky)}L${num(x * r * fx)} ${num(r * fy)}`)).join(''),
})

/** Água corrente (ryūsui): fios paralelos que se apertam nas voltas, ao longo da linha dos pontos. */
export const stream = (pts: Pt[], threads: number, gap: number) =>
  Array.from({ length: threads }, (_, k) => smooth(pts.map(([x, y], i): Pt => [x + (k % 2) * 1.5, y + (k - (threads - 1) / 2) * gap * (i % 2 ? 0.35 : 1)]))).join('')

/** Fios puxados que sobram num rasgo, cada um com a sua volta. */
export const frays = (pts: Pt[], len: number, seed: number) =>
  pts.map((p, k) => `M${pt(p)}q${num(pick(seed + k, -2, 2))} ${num(len * 0.5)} ${num(pick(seed + k + 9, -3, 3))} ${num(len * pick(seed + k + 19, 0.5, 1.2))}`).join('')
