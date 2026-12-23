import { add, at, frame, noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { BARK, join, MAPLE, pick, strip } from './layout'
import { light, momiji } from './near'

/*
 * O galho de bordo da moldura: entra pelo alto à esquerda, bem mais perto que o da boca da queda, e pende na frente da cena. As
 * folhas vão em massas: as de trás quase pretas, as do meio vermelho-escuras e, na beirada que a lua pega, as acesas.
 */
const LIMB: Pt[] = [[-14, -8], [34, 14], [92, 2], [166, 17]]
const BRANCHES: Pt[][] = [
  [[8, 1], [16, 18], [18, 34], [30, 52]], [[-10, 4], [-2, 26], [2, 44], [4, 70]], [[36, 5], [48, 16], [58, 24], [74, 27]], [[66, 6], [78, 10], [88, 10], [98, 14]],
  [[110, 7], [126, 6], [142, 2], [160, -3]], [[128, 10], [140, 16], [150, 22], [160, 32]], [[22, 26], [32, 32], [42, 34], [52, 42]],
]
const WOOD = join([strip(LIMB, 7, 1.2, 18), ...BRANCHES.map((b, k) => strip(b, 2.8 - (k % 3) * 0.5, 0.5))])

type Leaf = { body: string; veins: string; tone: number }
// Folhas ao longo do galho: pendem do pecíolo, com a ponta para baixo e para fora.
const along = (c: Pt[], n: number, size: number, seed: number): Leaf[] => Array.from({ length: n }, (_, k) => {
  const t = 0.16 + 0.88 * noise(seed + k)
  const { nx, ny } = frame(c, t)
  const off = pick(seed + k + 40, -1, 1)
  const p = add(at(c, t), [nx * off * size * 0.9, ny * off * size * 0.9 + size * 0.5])
  const tone = off * (nx - ny) > 0.1 ? 2 : k % 3 === 0 ? 0 : 1
  return { ...momiji(p, size * pick(seed + k + 80, 0.7, 1.15), 90 + (noise(seed + k + 120) - 0.5) * 130 - off * 18, seed + k * 17, 0.72 + noise(seed + k + 160) * 0.28), tone }
})
const MASS = [...along(LIMB, 34, 7.6, 100), ...BRANCHES.flatMap((b, k) => along(b, k < 2 ? 15 : 9, k < 2 ? 8.4 : 6.6, 300 + k * 90))]
const tone = (list: Leaf[], n: number) => ({ body: list.filter((l) => l.tone === n).map((l) => l.body).join(''), veins: list.filter((l) => l.tone === n).map((l) => l.veins).join('') })
const TONES = [0, 1, 2].map((n) => tone(MASS, n))

/** Raminhos soltos, que balançam por conta própria: [raiz, folhas]. */
const TWIGS = ([[[52, 30], [58, 40], [62, 48], [64, 58]], [[108, 17], [114, 26], [118, 31], [118, 40]], [[4, 64], [8, 76], [10, 84], [16, 94]]] satisfies Pt[][]).map((c, k) => {
  const leaves = along(c, 7, 5.6 + (k % 2), 1200 + k * 70)
  return { root: c[0], wood: `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`, tones: [0, 1, 2].map((n) => tone(leaves, n)) }
})
// Uma aqui e outra ali já amarelou.
const GOLD = samples(8).map((t, k) => momiji(add(at(BRANCHES[k % 7], 0.3 + t * 0.6), [pick(k + 1500, -4, 4), 4]), 5.4, 90 + (noise(k + 1520) - 0.5) * 120, 1540 + k, 0.85))

const Foliage = ({ tones, dawn, rim }: { tones: { body: string; veins: string }[]; dawn: boolean; rim: string }) => (
  <>
    <path d={tones[0].body} fill={dawn ? '#4E1418' : '#240811'} />
    <path d={tones[1].body} fill={dawn ? '#9C2420' : '#641020'} />
    <path d={tones[1].veins} fill="none" stroke="#2A0710" strokeWidth={0.4} />
    {/* A mesma folha um passo para o lado da lua, por baixo: só a beirada de lá fica acesa. */}
    <path d={tones[2].body} transform="translate(0.5 -0.45)" fill={rim} opacity={dawn ? 0.95 : 0.7} />
    <path d={tones[2].body} fill={dawn ? '#E8542C' : '#A61E26'} />
    <path d={tones[2].veins} fill="none" stroke={dawn ? '#8E2418' : '#5C0D18'} strokeWidth={0.4} />
  </>
)
const sway = (deg: number, dur: number, [x, y]: Pt) => !STILL && (
  <animateTransform attributeName="transform" type="rotate" values={[-deg, deg, -deg * 0.4, deg * 0.7, -deg].map((d) => `${num(d)} ${x} ${y}`).join(';')} keyTimes="0;0.3;0.52;0.74;1" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1;.4 0 .6 1;.4 0 .6 1" dur={`${dur}s`} repeatCount="indefinite" />
)

export const Maple = ({ dawn }: { dawn: boolean }) => {
  const { rim } = light(dawn)
  return (
    <g>
      {sway(0.8, 9, [-14, -8])}
      {TWIGS.map(({ root, wood, tones }, k) => (
        <g key={k}>
          {sway(4 + k, 5.2 + k * 1.3, root)}
          <path d={wood} fill="none" stroke={BARK.dark} strokeWidth={0.9} />
          <Foliage tones={tones} dawn={dawn} rim={rim} />
        </g>
      ))}
      <Still name={`joren-maple-${dawn}`} box={[-18, -18, 206, 112]}>
        <path d={WOOD.body} fill="#0C080B" />
        <path d={WOOD.lit} fill={rim} opacity={0.4} />
        <Foliage tones={TONES} dawn={dawn} rim={rim} />
        <path d={GOLD.map((l) => l.body).join('')} fill={dawn ? MAPLE.gold : '#A8552A'} />
        <path d={GOLD.map((l) => l.veins).join('')} fill="none" stroke="#5A1E14" strokeWidth={0.35} />
      </Still>
    </g>
  )
}
