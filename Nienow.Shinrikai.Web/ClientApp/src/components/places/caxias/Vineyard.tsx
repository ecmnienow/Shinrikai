import { memo } from 'react'
import { useDef, type Pt } from '../../battle/art'
import { rng, type Ink, type Rng } from './draw'
import { Inks } from './Inks'
import { g3, px, type Season } from './layout'
import { canopy, curtain, ROWS, shoot, top, VINES, X0, Z0, type Leafy } from './vines/canopy'
import { floor, piles } from './vines/floor'
import { BERRIES, bunch } from './vines/grapes'
import { basket, pruning, vintage } from './vines/harvest'
import { leaf } from './vines/leaf'
import { roseBush } from './vines/rose'
import { fade, stays, stonePost, wires, woodPost } from './vines/trellis'
import { arms, trunk } from './vines/trunks'

/**
 * O parreiral em latada, como o que fica na frente das casas da Réplica: postes de pedra e de madeira, arame, os troncos
 * das videiras e o tapete de folhas. Broto e flor na primavera, cachos e caixas na vindima do verão, folha de ouro a vinho
 * no outono e, no inverno, só as varas podadas, com a geada na sombra. A barra que balança está em VineyardLife.
 */
type Url = (n: string) => string
/** Uma peça e a profundidade dela. */
type Standing = [number, () => Ink[]]
// Cachos da beira da esquerda: z, altura e tamanho.
const FLANK = [
  [20.4, -0.16, 0.11], [18.9, -0.1, 0.12], [17.6, -0.22, 0.14], [15.9, -0.12, 0.1], [14.7, -0.2, 0.14], [13.2, -0.1, 0.11], [12.1, -0.24, 0.145], [10.9, -0.12, 0.12],
]
// Um sorteio por peça: tronco, poste e braço são os mesmos nas quatro estações.
const own = (k: number) => rng((k * 104729) % 2147483647)
/** O que fica de pé debaixo da latada, do fundo para cá, sumindo na sombra. */
const under = (r: Rng, s: Season, url: Url): Ink[] => {
  const dim = ['#4F7A40', '#1C3A24', '#5A4526', '#A3AFA8'][s]
  const service: Standing[] = [[], [[11, () => vintage(r, url)]] as Standing[], piles(r), [[11, () => pruning(r, url)]] as Standing[]][s]
  const standing: Standing[] = [
    ...service,
    // Com folha, a latada esconde as fileiras do fundo.
    ...ROWS.flatMap((z, i): Standing[] => {
      if (i < [2, 3, 2, 0][s]) return []
      const [far, inFrame] = [1 - i / 6, (x: number) => x * px(z) < 690]
      const post = (x: number, j: number) => ((i + j) % 2 ? woodPost : stonePost)(own(i * 4 + j + 70), x, z - 0.5, s, url)
      return [
        [z, () => VINES.filter(inFrame).flatMap((x, j) => fade(trunk(own(i * 9 + j + 3), x, z, s, i > 3), dim, [0.06, 0.2, 0.08, 0][s] + far * (s === 3 ? 0.62 : 0.76)))],
        [z - 0.5, () => [5.4, 8.6, 11.8, 15].filter(inFrame).flatMap((x, j) => fade(post(x, j), dim, 0.12 + far * (s === 3 ? 0.5 : 0.7)))],
      ]
    }),
  ]
  return standing.sort((a, b) => b[0] - a[0]).flatMap(([, draw]) => draw())
}
/** A beira da esquerda, ao sol: rabichos, postes e a roseira de duas das fileiras. */
const edge = (r: Rng, s: Season, url: Url): Ink[] => [
  ...stonePost(own(110), X0, 21, s, url), ...roseBush(r, X0 - 0.42, 19, 0.85, s), ...stays(r), ...woodPost(own(111), X0, 18.2, s, url),
  ...stonePost(own(112), X0, 15.4, s, url),
  ...roseBush(r, X0 - 0.46, 14.5, 0.95, s), ...woodPost(own(113), X0, 12.6, s, url), ...stonePost(own(114), X0, 9.9, s, url),
]
/** As duas folhas de que o cacho da beira sai. */
const cap = (r: Rng, [x, y]: Pt, z: number) => [-0.5, 0.45].flatMap((d) =>
  leaf(r, { x: x + d * z, y: y - z * r(0.5, 0.8), z: z * r(0.72, 0.95), a: -d * 0.9, l: 0.9, r: 0.7 }, 0.62 - d * 0.3, 1))
const leafy = (r: Rng, s: Leafy, url: Url): Ink[] => [
  ...(s === 1 ? [] : [...wires(s), ...arms(own(120), s)]), ...canopy(r, s, url),
  ...(s === 1 ? FLANK.flatMap(([z, y, k]) => [...bunch(r, top(X0 - 0.06, z, y), px(z) * k * 0.85, url), ...cap(r, top(X0 - 0.06, z, y), px(z) * k * 0.85)]) : []),
  // Cachos de dentro, no escuro.
  ...(s === 1 ? [2.98, 3.92, 4.94, 5.66].flatMap((x, i) => bunch(r, top(x, 10.5 - (i % 2) * 0.2, -0.4), px(10.4) * 0.115, url, { shade: 0.42 })) : []),
  ...curtain(r, s),
  ...[2.12, 2.94, 3.98, 4.86, 5.7].flatMap((x) => shoot(r, s, top(x, Z0, r(-0.04, 0.2)),
    { len: px(Z0) * r(0.24, 0.5), a: r(0.9, 2.2), curl: r(-0.5, 0.5), n: 4, z: r(11, 17), lit: r(0.55, 0.85) })),
]

export const Vineyard = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  const r = rng(515)
  return (
    <g>
      <defs>
        {Object.entries(BERRIES).map(([k, [hot, bloom, skin, rim]]) => (
          <radialGradient key={k} id={id(`cx-vines-${k}`)} r="0.52" fx="0.32" fy="0.28">
            <stop offset="0" stopColor={bloom} />
            <stop offset="0.3" stopColor={hot} />
            <stop offset="0.78" stopColor={skin} />
            <stop offset="1" stopColor={rim} />
          </radialGradient>
        ))}
        <linearGradient id={id('cx-vines-under')} gradientUnits="userSpaceOnUse" x1="980" y1="500" x2="900" y2="720">
          <stop offset="0" stopColor={['#274A24', '#07150D', '#24160B', '#000'][s]} />
          <stop offset="0.5" stopColor={['#2F6230', '#0F2718', '#3A2A14', '#000'][s]} stopOpacity="0.9" />
          <stop offset="1" stopColor={['#3C7434', '#1C3F24', '#544422', '#000'][s]} stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={id('cx-vines-foot')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stopColor={['#1E4420', '#081C10', '#2A110C', '#000'][s]} stopOpacity="0" />
          <stop offset="1" stopColor={['#1E4420', '#081C10', '#2A110C', '#000'][s]} stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={id('cx-vines-gloom')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.2" stopColor="#14261A" stopOpacity="0.55" />
          <stop offset="1" stopColor="#14261A" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('cx-vines-wicker')} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor="#C9995C" />
          <stop offset="0.45" stopColor="#8C5F34" />
          <stop offset="1" stopColor="#40281A" />
        </linearGradient>
      </defs>
      <Inks of={[...floor(r, s, url), ...under(r, s, url), ...edge(r, s, url), ...(s === 3 ? [...wires(s), ...arms(own(120), s)] : leafy(r, s, url))]} />
      {(s === 1 || s === 2) && <Inks of={basket(g3(1.35, 10.9), 31, s, url)} />}
    </g>
  )
})
