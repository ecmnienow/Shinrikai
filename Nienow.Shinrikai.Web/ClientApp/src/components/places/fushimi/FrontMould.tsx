import { add, noise, polar, pt, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { merge, roundLeaf } from './blades'
import { acorn, twig } from './CedarMoss'
import { herb } from './FrontFlora'
import { disc, lens, line, rand, smooth } from './branching'
import { PALETTE, speck, type Season } from './layout'

/** Serrapilheira das duas beiradas: raminhos secos de sugi, folhas de kashi em decomposição, gravetos e bolotas. */
const STRIPS = [{ x0: 214, x1: 312, y: 712 }, { x0: 1084, x1: 1278, y: 713 }]
const strewn = (n: number, seed: number) => STRIPS.flatMap(({ x0, x1, y }, b) => Array.from({ length: Math.ceil((n * (x1 - x0)) / 190) }, (_, k): Pt =>
  [rand(x0, x1, seed + b * 50 + k), y + noise(seed + b * 50 + k + 0.5) * 9]))

// Raminho de sugi caído: pardo, arqueado, com as agulhas ainda presas.
const spray = ([x, y]: Pt, k: number) => {
  const turn = (noise(9000.5 + k) < 0.5 ? 0 : 180) + rand(-24, 24, 13200 + k)
  const at = (t: number) => add([x, y], [Math.cos((turn * Math.PI) / 180) * t * 17, Math.sin((turn * Math.PI) / 180) * t * 8 + t * t * 2.4])
  return smooth([at(0), at(0.5), at(1)]) + Array.from({ length: 9 }, (_, j) => {
    const p = at((j + 1) / 10)
    return [-1, 1].map((d) => `M${pt(p)}l${pt(polar(3.4, turn + d * 42))}`).join('')
  }).join('')
}
const SPRAYS = strewn(26, 13100).map(spray)
// Folha de kashi: lança coriácea, umas de cara, outras de costas, com a nervura do meio.
const DEAD = strewn(44, 13300).map((p, k) => {
  const [a, len] = [rand(-40, 220, 13400 + k), rand(8, 13, 13450 + k)]
  const tip: Pt = [p[0] + Math.cos((a * Math.PI) / 180) * len, p[1] + Math.sin((a * Math.PI) / 180) * len * 0.45]
  const deg = (Math.atan2(tip[1] - p[1], tip[0] - p[0]) * 180) / Math.PI
  const reach = Math.hypot(tip[0] - p[0], tip[1] - p[1])
  return { leaf: lens(p, reach, deg, 1.5), rib: line([p, tip]), tone: k % 3 }
})
const TWIGS = strewn(12, 13500).map((p, k) => twig(p, rand(12, 24, 13550 + k), 13560 + k)).join('')
// Rolaram para a beira da pedra, fora das touceiras, onde se veem.
const ACORNS = ([[318, 709], [331, 716], [341, 711], [322, 717], [1072, 716], [1083, 711], [1064, 712]] as Pt[]).map((p, k) => acorn(p, rand(0.85, 1.1, 13650 + k), rand(-40, 220, 13670 + k)))
export function Mould({ s }: { s: Season }) {
  const inks = s === 2 ? ['#6E4424', '#96622E', '#B8863E'] : ['#4E3828', '#6A4C32', '#86683F']
  return (
    <g>
      <path d={merge(DEAD, 'leaf')} transform="translate(0.8 1.4)" fill="#140E12" opacity="0.45" />
      {inks.map((ink, tone) => <path key={ink} d={merge(DEAD.filter((l) => l.tone === tone), 'leaf')} fill={ink} />)}
      <path d={merge(DEAD, 'rib')} stroke={mix(inks[2], PALETTE.light[s], 0.3)} strokeWidth="0.45" />
      <path d={SPRAYS.join('')} transform="translate(0.6 1)" stroke="#1E1410" strokeWidth="1" opacity="0.5" />
      <path d={SPRAYS.join('')} stroke={s === 2 ? '#A4622E' : '#84563A'} strokeWidth="0.8" />
      <path d={TWIGS} stroke="#3A2A22" strokeWidth="1.8" />
      <path d={TWIGS} transform="translate(-0.2 -0.5)" stroke="#8A705A" strokeWidth="0.5" />
      {s === 2 && (
        <>
          <path d={merge(ACORNS, 'cast')} fill="#140E12" opacity="0.45" />
          <path d={merge(ACORNS, 'nut')} fill="#A4692E" stroke="#5E3818" strokeWidth="0.4" />
          <path d={merge(ACORNS, 'cup')} fill="#7A6444" stroke="#42321F" strokeWidth="0.4" />
          <path d={merge(ACORNS, 'rings')} stroke="#4A3824" strokeWidth="0.5" />
          <path d={merge(ACORNS, 'shine')} stroke="#FFDDA0" strokeWidth="0.8" />
        </>
      )}
    </g>
  )
}

// Tsuwabuki: sempre-verde, ali o ano todo; a folha em rim guarda o brilho do céu e a nervura funda. Atrás, as na sombra.
const PLANTS: { at: Pt; k: number }[] = [{ at: [284, 716], k: 1 }, { at: [1146, 719], k: 0.86 }, { at: [1108, 722], k: 0.74 }, { at: [66, 717], k: 0.72 }]
const PADS = PLANTS.map(({ at: [x, y], k }, i) => {
  const seed = 13800 + i * 40
  return Array.from({ length: 7 }, (_, j) => {
    const back = j < 3
    const u = back ? (j - 1) * 1.3 : (j - 4.5) * 1.1
    const c: Pt = [x + u * 11 * k + rand(-2, 2, seed + j), y - (back ? rand(15, 21, seed + j) : rand(4, 10, seed + j)) * k]
    const r = rand(8.5, 12, seed + j + 9) * k
    const flat = back ? 0.56 : 0.74
    return {
      ...roundLeaf(c, r, 90 - u * 16, flat, 8),
      stalk: smooth([[x + u * 2, y + 3], [x + u * 6 * k, (y + c[1]) / 2], c]),
      gloss: lens([c[0] - r * 0.62, c[1] + r * flat * 0.1], r * 0.72, -34, r * 0.1) + lens([c[0] + r * 0.12, c[1] + r * flat * 0.62], r * 0.5, -14, r * 0.07),
      rim: smooth([[c[0] - r * 0.92, c[1] + r * flat * 0.2], [c[0] - r * 0.66, c[1] - r * flat * 0.64], [c[0] - r * 0.24, c[1] - r * flat * 0.84]]),
      cup: disc([c[0], c[1] + r * flat * 0.06], r * 0.26, flat),
      back,
    }
  })
})
// near: só a touceira que cresce diante do pedestal da raposa; sem ele, as outras.
export function Pads({ s, near = false }: { s: Season; near?: boolean }) {
  const plants = near ? PADS.slice(3) : PADS.slice(0, 3)
  const ink = mix(['#4A8238', '#3A7434', '#456E36', '#40604A'][s], PALETTE.light[s], 0.04)
  return (
    <g>
      <path d={plants.flat().map((l) => l.stalk).join('')} stroke="#7C6644" strokeWidth="1.3" />
      {plants.flatMap((plant, i) => [true, false].map((back) => {
        const own = plant.filter((l) => l.back === back)
        const base = shade(ink, back ? 0.76 : 1.14)
        return (
          <g key={`${i}-${back}`}>
            <path d={merge(own, 'fill')} fill={base} stroke={shade(base, 0.5)} strokeWidth="0.6" />
            <path d={merge(own, 'dim')} fill={shade(base, 0.76)} />
            <path d={merge(own, 'cup') + merge(own, 'veins')} stroke={shade(base, 0.6)} strokeWidth="0.5" />
            {!back && <path d={merge(own, 'gloss')} fill={mix(base, PALETTE.light[s], 0.62)} opacity="0.8" />}
            {!back && <path d={merge(own, 'rim')} stroke={mix(base, PALETTE.light[s], 0.5)} strokeWidth="0.8" />}
          </g>
        )
      }))}
    </g>
  )
}

/** Vão entre as frondes: a touceira de samambaia guarda um miolo escuro, com os báculos novos na primavera. */
const HEARTS = [[248, 717, 24], [1180, 718, 24], [1238, 720, 34], [1274, 718, 24]]
const fiddle = ([x, y]: Pt, h: number, d: number) =>
  `M${pt([x, y])}Q${pt([x - d * 2, y - h * 0.6])} ${pt([x, y - h])}c${pt([d * 1.4, -3])} ${pt([d * 5.4, -2.6])} ${pt([d * 5, 0.8])}c${pt([d * -0.4, 2.4])} ${pt([d * -3.6, 2])} ${pt([d * -2.8, -0.2])}`
const FIDDLES = HEARTS.flatMap(([x, y, w], k) => [-0.5, 0.1, 0.46].map((u, j) => fiddle([x + u * w * 0.6, y], rand(20, 33, 14100 + k * 5 + j), j % 2 ? 1 : -1))).join('')
export const Hollows = ({ s }: { s: Season }) => (
  <g>
    <path d={HEARTS.map(([x, y, w]) => disc([x, y - w * 0.2], w, 0.42)).join('')} fill={shade(herb(s)[0], 0.34)} opacity="0.8" />
    <path d={HEARTS.flatMap(([x, y, w], k) => Array.from({ length: 16 }, (_, j) => speck([x + rand(-w, w, 14200 + k * 20 + j), y - rand(-2, w * 0.4, 14300 + k * 20 + j)]))).join('')} stroke="#6E5034" strokeWidth="1.6" />
    {s === 0 && <path d={FIDDLES} stroke="#5E4A2A" strokeWidth="2.6" />}
    {s === 0 && <path d={FIDDLES} transform="translate(-0.4 -0.3)" stroke="#B4C45C" strokeWidth="1.3" />}
  </g>
)
