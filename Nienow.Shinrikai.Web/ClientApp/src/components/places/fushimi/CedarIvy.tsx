import { add, blob, noise, polar, pt, samples, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { merge } from './blades'
import { lerp, local, onTrunk, rand, smooth } from './branching'
import { PALETTE, SNOW, SNOW_SHADE, speck, type Season } from './layout'

/** Hera (kizuta) que sobe o cedro pela sombra: haste agarrada por raízes aéreas, folhas em telha e brotos novos. */
type Leaf = { fill: string; dim: string; sheen: string; veins: string; stalk: string; cap: string; tone: number; layer: number }

// Três a cinco pontas rasas de lado curvo, base em coração; fold inclina a metade de lá, que fica mais estreita.
const leafAt = (c: Pt, r: number, deg: number, fold: number) => {
  const p = (a: number, k: number) => {
    const q = (a * Math.PI) / 180
    return local(c, deg, r * k * Math.cos(q), r * k * Math.sin(q) * (a > 0 ? fold : 1))
  }
  // Contorno de um lado, da ponta do meio à base, em curvas: seio, ponta lateral, ombro.
  const down = (d: number) => `Q${pt(p(d * 14, 0.8))} ${pt(p(d * 25, 0.66))}Q${pt(p(d * 38, 0.76))} ${pt(p(d * 53, 0.96))}Q${pt(p(d * 72, 0.78))} ${pt(p(d * 84, 0.64))}Q${pt(p(d * 98, 0.7))} ${pt(p(d * 112, 0.72))}Q${pt(p(d * 150, 0.62))} ${pt(c)}`
  const tip = pt(p(0, 1.16))
  return {
    fill: `M${tip}${down(-1)}Z` + `M${tip}${down(1)}Z`,
    dim: `M${tip}${down(1)}Z`,
    sheen: `M${pt(p(-12, 0.92))}Q${pt(p(-22, 0.56))} ${pt(p(-50, 0.76))}Q${pt(p(-60, 0.42))} ${pt(p(-30, 0.3))}Q${pt(p(-10, 0.5))} ${pt(p(-12, 0.92))}Z`,
    veins: [-108, -52, 0, 52, 108].map((a) => `M${pt(c)}Q${pt(p(a * 0.8, 0.4))} ${pt(p(a, a ? 0.72 : 1))}`).join('') + [-1, 1].map((d) => `M${pt(p(0, 0.45))}L${pt(p(d * 20, 0.62))}M${pt(p(d * 52, 0.4))}L${pt(p(d * 72, 0.6))}`).join(''),
  }
}
const VINES = [
  { y0: 726, y1: 478, n: 30, r: 10.5, deg: (t: number) => 34 + 20 * Math.sin(t * 5.2) },
  { y0: 650, y1: 508, n: 15, r: 9, deg: (t: number) => 46 + 24 * t },
  { y0: 690, y1: 556, n: 15, r: 8.6, deg: (t: number) => 26 - 44 * t },
  { y0: 596, y1: 520, n: 8, r: 6.6, deg: (t: number) => 20 - 24 * t },
].map(({ y0, y1, n, r, deg }) => ({ n, r, at: (t: number) => onTrunk(deg(t) + 2 * Math.sin(t * 23), lerp(y0, y1, t), 1.5) }))
const LEAVES: Leaf[] = VINES.flatMap(({ n, r, at }, v) => Array.from({ length: n }, (_, k) => {
  const seed = 8100 + v * 60 + k
  const t = (k + rand(0.2, 0.8, seed)) / n
  const side = k % 2 ? 1 : -1
  const from = at(t)
  const size = lerp(r, r * 0.5, t ** 1.4) * rand(0.62, 1.18, seed + 2)
  const c = add(from, polar(rand(3.5, 8.5, seed + 1), side > 0 ? rand(-30, 40, seed + 6) : rand(140, 210, seed + 6)))
  return {
    // A lâmina se vira para a luz: as da esquerda deitam mais, as da direita ficam de lado.
    ...leafAt(c, size, 90 + side * rand(-52, 8, seed + 3) + rand(-14, 14, seed + 7), rand(0.5, 1, seed + 4)),
    stalk: `M${pt(from)}Q${pt([(from[0] + c[0]) / 2, Math.min(from[1], c[1]) - 2])} ${pt(c)}`,
    cap: blob([c[0], c[1] + size * 0.24], size * 0.58, size * 0.32, seed, 0.7),
    tone: Math.floor(noise(seed + 5) * 3),
    layer: k % 3 === 0 ? 0 : 1,
  }
}))
const STEMS = VINES.map(({ at }) => smooth(samples(16).map(at))).join('')
// Raízes aéreas: pente de fios curtos que se agarra à casca dos dois lados da haste.
const RUNGS = VINES.flatMap(({ at }, v) => samples(34).map((t, k) => `M${pt(at(t))}l${pt([(k % 2 ? 1 : -1) * rand(1.6, 4.2, v * 40 + k), rand(-1, 2.4, v * 40 + k + 0.5)])}`)).join('')
// Na ponta de cada haste, o broto: duas folhinhas ainda fechadas e a gema.
const SHOOTS = VINES.map(({ at }, v) => {
  const tip = at(1)
  return { ...leafAt(tip, 5, -64 - v * 14, 0.6), bud: speck(add(tip, [0.6, -3])) }
})
const INK = [
  ['#3A6A34', '#558A3E', '#78A84C'], ['#26562C', '#386E34', '#52883E'],
  ['#66602E', '#9A4228', '#C2622E'], ['#38483A', '#48583F', '#5C4644'],
]
export function Ivy({ s }: { s: Season }) {
  const light = PALETTE.light[s]
  return (
    <g>
      <path d={STEMS} transform="translate(2 1.6)" stroke="#120C14" strokeWidth="2.6" opacity="0.5" />
      <path d={RUNGS} stroke="#5E4634" strokeWidth="0.6" />
      <path d={STEMS} stroke="#46342A" strokeWidth="2" />
      <path d={STEMS} transform="translate(-0.5 -0.3)" stroke="#8A6E54" strokeWidth="0.5" />
      {[0, 1].map((layer) => {
        const plane = LEAVES.filter((l) => l.layer === layer)
        return (
          <g key={layer}>
            <path d={merge(plane, 'fill')} transform={layer ? 'translate(2.6 4)' : 'translate(1.4 2.2)'} fill="#120C14" opacity="0.46" />
            <path d={merge(plane, 'stalk')} stroke={s === 2 ? '#8A3A2A' : '#7A6A42'} strokeWidth="0.8" />
            {INK[s].map((ink, tone) => {
              const own = plane.filter((l) => l.tone === tone)
              const base = shade(ink, layer ? 1 : 0.72)
              return (
                <g key={tone}>
                  <path d={merge(own, 'fill')} fill={base} stroke={shade(base, 0.5)} strokeWidth="0.6" />
                  <path d={merge(own, 'dim')} fill={shade(base, 0.72)} />
                  {layer > 0 && <path d={merge(own, 'sheen')} fill={mix(base, light, 0.3)} opacity="0.7" />}
                  {layer > 0 && <path d={merge(own, 'veins')} stroke={mix(base, '#EEF2CC', 0.46)} strokeWidth="0.45" />}
                </g>
              )
            })}
          </g>
        )
      })}
      {s < 2 && <path d={merge(SHOOTS, 'fill')} fill={s ? '#8CBE54' : '#BCD868'} stroke="#5A7E34" strokeWidth="0.4" />}
      <path d={merge(SHOOTS, 'bud')} stroke={s === 0 ? '#D8E88C' : '#8A6A44'} strokeWidth="1.8" />
      {s === 3 && [SNOW_SHADE, SNOW].map((ink, k) => <path key={ink} d={merge(LEAVES.filter((l, j) => l.layer && j % 5 < 3), 'cap')} transform={`translate(0 ${1.2 - k * 1.2})`} fill={ink} />)}
    </g>
  )
}
