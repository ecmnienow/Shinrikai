import { disc, fill, line, rng, stroke, type Ink } from '../draw'
import { FROST, g3, px, type Season } from '../layout'
import { weeds } from './church'
import { box, shadow, spot, type Tone } from './solid'

/** Acabamento do coreto: a escada de pedra virada para a igrejinha, o lampião do meio, a mão-francesa dos postes e o capim no pé. */
const [X, Z] = [-15.6, 46]
const K = px(Z)
const [center, stair] = [spot(X, Z), spot(X, Z, -0.785)]
const polar = (a: number, k: number, y: number) => center.at(Math.cos(a) * k, y, -Math.sin(a) * k)

export const bandstandDetails = (s: Season): Ink[] => {
  const r = rng(601)
  const stone: Tone = s === 3 ? ['#6E7478', '#D3DADA'] : ['#5F5A58', '#C2B9AC']
  const fronts = [3.53, 4.32, 5.1, 5.89]
  return [
    ...shadow(stair, [[-0.8, 0, 2.6], [0.8, 0, 2.6], [0.8, 0, 3.75], [-0.8, 0, 3.75]], [[0.8, 0.7, 2.6]]),
    ...[0.175, 0.35, 0.525].flatMap((y, i) => box(stair, [-0.75, 0.75, y - 0.175, y, 2.55, 3.65 - i * 0.32], stone, 1.1)),
    ...(s === 3 ? [stroke(line([stair.at(-0.6, 0.18, 3.6), stair.at(0.5, 0.18, 3.6)]), FROST[0], 1.1, 0.8)] : []),
    stroke([-0.78, 0.78].map((u) => line([stair.at(u, 0.05, 3.6), stair.at(u, 0.95, 3.6), stair.at(u, 1.6, 2.5)])).join(''), '#C9C3B4', 1.5),
    stroke([-0.8, 0.76].map((u) => line([stair.at(u, 0.95, 3.6), stair.at(u, 1.6, 2.5)])).join(''), '#FFFAF0', 0.8),
    // Arcos de ripa entre os postes e a sombra do beiral no alto deles.
    stroke(
      fronts.map((a) => line([polar(a - 0.17, 2.52, 3.05), polar(a - 0.05, 2.5, 2.9), polar(a, 2.5, 2.62), polar(a + 0.05, 2.5, 2.9), polar(a + 0.17, 2.52, 3.05)])).join(''),
      '#F4EEDF', 1.1
    ),
    stroke(fronts.map((a) => line([polar(a, 2.5, 2.98), polar(a, 2.5, 3.2)])).join(''), '#6E7072', 3, 0.45),
    stroke(
      fronts.map((a) => line([polar(a - 0.035, 2.5, 0.78), polar(a + 0.035, 2.5, 0.78)]) + line([polar(a - 0.035, 2.5, 1.62), polar(a + 0.035, 2.5, 1.62)])).join(''),
      '#FFFDF4', 1.6
    ),
    stroke(line([center.at(0, 3.25, 0), center.at(0, 2.75, 0)]), '#2B2E30', 0.8), fill(disc(center.at(0, 2.64, 0), K * 0.1), '#F0E9D4'),
    stroke(line([center.at(-0.1, 2.76, 0), center.at(0.1, 2.76, 0)]), '#2B2E30', 1.6),
    ...weeds(r, (t) => g3(X - 2.7 + t * 5.4, Z - 2.55 * Math.sqrt(1 - (t * 2 - 1) ** 2 * 0.9)), 60, K, s),
  ]
}
