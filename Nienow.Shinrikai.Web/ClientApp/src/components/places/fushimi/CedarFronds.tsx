import type { CSSProperties } from 'react'
import { add, at, blob, noise, polar, pt, samples, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { along, contour, disc, heading, lens, lerp, line, radius, rand, smooth, snowOn, strip, wood, type Limb } from './branching'
import { merge } from './blades'
import { PALETTE, SNOW, SNOW_SHADE, speck, type Season } from './layout'

/**
 * Ramos do cedro (sugi) que entram do alto à direita. Cada fronde é um raminho pendente com brotos em rabo de raposa,
 * cobertos de agulhas curvas que apontam para a ponta; o volume vem das três camadas de cada mecha: o miolo escuro, as
 * agulhas do corpo e, do lado do sol, as acesas.
 */
const LIMBS: Limb[] = [
  { c: [[1300, 22], [1210, -6], [1120, 10], [1026, 30]], r: [8, 1.6], seed: 7801 },
  { c: [[1300, 88], [1226, 62], [1172, 74], [1112, 108]], r: [7, 1.5], seed: 7851 },
  { c: [[1300, -22], [1200, -30], [1100, -26], [1000, -14]], r: [6, 1.5], seed: 7891 },
]
type Shoot = { c: Pt[]; wide: number; seed: number }
const shootTo = (base: Pt, deg: number, len: number, wide: number, seed: number): Shoot => {
  // O broto sai no rumo deg, cede ao peso e levanta de leve a ponta.
  const sag = (90 - deg) * 0.42
  return { c: [base, add(base, polar(len * 0.36, deg)), add(base, polar(len * 0.72, deg + sag * 0.7)), add(base, polar(len, deg + sag * 0.72))], wide, seed }
}
type Tuft = { core: string; low: string; body: string; lit: string; fresh: string; tips: string }
const foxtail = ({ c, wide, seed }: Shoot): Tuft => {
  const limb: Limb = { c, r: [wide * 0.62, wide * 0.24], seed: 0 }
  const n = Math.max(6, Math.round(Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]) / 2.3))
  const needle = (k: number, side: number, spread: number, reach: number) => {
    const t = (k + 0.5 + side * 0.2) / n
    const p = at(c, t)
    const a = heading(limb, t)
    const len = wide * reach * (0.75 + 0.45 * Math.sin(Math.PI * (0.15 + t * 0.7))) * rand(0.8, 1.2, seed + k + side)
    const knee = add(p, polar(len * 0.6, a + side * spread))
    return `M${pt(p)}Q${pt(knee)} ${pt(add(knee, polar(len * 0.55, a + side * spread * 0.35)))}`
  }
  // O crescimento do ano fica na ponta, de outra cor.
  const young = Math.round(n * rand(0.7, 0.86, seed + 90))
  const rows = Array.from({ length: n }, (_, k) => k)
  // O lado do sol é o que olha para a esquerda e para cima.
  const sunny = Math.cos(((heading(limb, 0.5) + 90 - 215) * Math.PI) / 180) > 0 ? 1 : -1
  return {
    core: wood(limb),
    low: rows.map((k) => needle(k, -sunny, 58, 1)).join(''),
    body: rows.map((k) => needle(k, sunny, 56, 0.95) + (k % 2 ? needle(k, -sunny, 26, 0.7) : '')).join(''),
    fresh: rows.slice(young).map((k) => needle(k, sunny, 36, 0.74) + needle(k, -sunny, 28, 0.62)).join(''),
    lit: rows.slice(0, young).filter((k) => noise(seed + k + 60) < 0.72).map((k) => needle(k, sunny, k % 2 ? 40 : 20, 0.72)).join(''),
    tips: lens(at(c, 0.95), wide * 0.9, heading(limb, 0.97), wide * 0.13),
  }
}
type Frond = Tuft & { snow: string; depth: number; stem: string; cones: Pt[]; pollen: Pt[] }
const frondOf = (l: Limb, u: number, k: number): Frond => {
  const seed = l.seed + k * 37
  const depth = Math.floor(noise(seed + 1) * 3)
  const size = lerp(0.85, 1.12, depth / 2) * lerp(1.06, 0.84, u)
  const deg = lerp(80, 112, u) + rand(-20, 20, seed + 2)
  const base = add(along(l, u), [0, radius(l, u) * 0.4])
  const main = shootTo(base, deg, (noise(seed + 8) < 0.28 ? rand(24, 36, seed + 3) : rand(42, 78, seed + 3)) * size, 5.4 * size, seed)
  const sides = Array.from({ length: 7 }, (_, j) => {
    const t = 0.08 + j * 0.115 + rand(-0.03, 0.05, seed + j + 95)
    const turn = (j % 2 ? 1 : -1) * rand(34, 56, seed + j + 10)
    return shootTo(at(main.c, t), deg + turn, rand(13, 34, seed + j + 20) * size * (1 - t * 0.5), 4.3 * size, seed + j * 41)
  })
  const shoots = [...sides, main].map(foxtail)
  const tip = (s: Shoot) => at(s.c, 0.98)
  return {
    depth,
    stem: line(samples(6).map((t) => at(main.c, t * 0.8))),
    core: merge(shoots, 'core'), low: merge(shoots, 'low'), body: merge(shoots, 'body'), lit: merge(shoots, 'lit'), fresh: merge(shoots, 'fresh'), tips: merge(shoots, 'tips'),
    snow: sides.filter((_, j) => noise(seed + j + 90) < 0.62).map((s, j) => snowOn({ c: s.c, r: [s.wide * 0.7, s.wide * 0.35], seed: seed + j }, 2.8, [[0.12, 0.94]])).join(''),
    cones: noise(seed + 5) < 0.3 ? [0, 1].map((j) => add(at(main.c, 0.24 + j * 0.13), [rand(-7, 7, seed + j + 30), rand(2, 7, seed + j + 33)])) : [],
    pollen: sides.filter((_, j) => j % 2 === 0).flatMap((s, j) => Array.from({ length: 4 }, (_, i): Pt => add(tip(s), [rand(-3.4, 3.4, seed + j * 5 + i + 50), rand(-4, 3, seed + j * 5 + i + 70)]))),
  }
}
const SPRAYS = LIMBS.map((l, b) => ({
  limb: l,
  // Uma ou outra fronde falta: o céu aparece entre as mechas.
  fronds: Array.from({ length: [15, 11, 13][b] }, (_, k) => frondOf(l, 0.16 + (0.84 * (k + noise(l.seed + k) * 0.8)) / [14.8, 10.8, 12.8][b], k)).filter((_, k) => k % 6 !== 3),
}))

// Pinha do sugi: bolota de escamas em ponta, do tamanho de uma avelã, com o cabinho.
const cone = ([x, y]: Pt) => ({
  ball: disc([x, y], 2.3, 1.12),
  scales: [[-1.2, -0.9], [0.2, -1.4], [1.3, -0.4], [-0.4, 0.2], [0.8, 1.1], [-1.1, 1.3]].map(([dx, dy]) => speck([x + dx, y + dy])).join(''),
  stalk: smooth([[x, y - 2], [x + 0.5, y - 4], [x - 0.3, y - 6]]),
  shine: speck([x - 0.9, y - 1.1]),
})

const NEEDLE = ['#4E7A46', '#3C6E40', '#5A7242', '#5E6A4C']
// No inverno o sugi avermelha; na primavera a ponta do broto é verde-nova.
const TIP = ['#B4D06A', '#7EAE58', '#A89A4E', '#94704A']
function Spray({ fronds, depth, s }: { fronds: Frond[]; depth: number; s: Season }) {
  const own = fronds.filter((f) => f.depth === depth)
  const green = shade(mix(NEEDLE[s], PALETTE.air[s], depth ? 0 : 0.1), [0.62, 0.82, 1][depth])
  const cones = own.flatMap((f) => f.cones).map(cone)
  return (
    <g>
      <path d={merge(own, 'core')} fill={shade(green, 0.42)} />
      <path d={own.map((f) => f.stem).join('')} stroke="#4A3426" strokeWidth="1.5" />
      <path d={merge(own, 'low')} stroke={shade(green, 0.52)} strokeWidth="1.5" />
      <path d={merge(own, 'body')} stroke={shade(green, 0.86)} strokeWidth="1.15" />
      <path d={merge(own, 'lit')} stroke={mix(green, PALETTE.light[s], depth === 2 ? 0.38 : 0.2)} strokeWidth="0.8" />
      <path d={merge(own, 'fresh')} stroke={mix(TIP[s], green, [0.7, 0.48, 0.26][depth])} strokeWidth="0.8" />
      <path d={merge(own, 'tips')} fill={mix(TIP[s], green, 0.55 - depth * 0.2)} />
      {(s === 0 || s === 3) && <path d={own.flatMap((f) => f.pollen).map(speck).join('')} stroke={s ? '#C09A4C' : '#D8B85A'} strokeWidth="1.9" />}
      <path d={merge(cones, 'stalk')} stroke="#5A4430" strokeWidth="0.8" />
      <path d={merge(cones, 'ball')} fill={s === 1 ? '#6E8A48' : '#7A5636'} />
      <path d={merge(cones, 'scales')} stroke={s === 1 ? '#3E5A2C' : '#3E281A'} strokeWidth="0.8" />
      <path d={merge(cones, 'shine')} stroke={s === 1 ? '#B8CC80' : '#C09468'} strokeWidth="0.8" />
      {s === 3 && depth > 0 && (
        <>
          <path d={merge(own, 'snow')} transform="translate(0 1.4)" fill={SNOW_SHADE} />
          <path d={merge(own, 'snow')} fill={SNOW} />
        </>
      )}
    </g>
  )
}

// Casca do ramo: lascas ao comprido, o líquen do lado de cima e os tocos de raminhos secos.
const flakes = (l: Limb) => Array.from({ length: 26 }, (_, k) => {
  const t = noise(l.seed + k + 200) * 0.88
  return line(contour(l, rand(-0.75, 0.8, l.seed + k + 230), 3, t, t + rand(0.03, 0.09, l.seed + k + 260)))
}).join('')
const crusts = (l: Limb) => Array.from({ length: 13 }, (_, k) => {
  const t = noise(l.seed + k + 300) * 0.8
  const [p] = contour(l, rand(-0.8, 0.1, l.seed + k + 320), 1, t, t)
  return blob(p, rand(1.6, 4, l.seed + k + 340), rand(0.8, 1.7, l.seed + k + 360), l.seed + k, 0.8, heading(l, t))
}).join('')
const stubs = (l: Limb) => [0.22, 0.47, 0.71].map((t, k) => lens(contour(l, -0.7, 1, t, t)[0], rand(5, 10, l.seed + k + 380), heading(l, t) - 58, 0.9)).join('')
function Limbs({ l, s }: { l: Limb; s: Season }) {
  const bark = shade(mix(PALETTE.trunk[s], '#8A4A34', 0.3), 0.72)
  return (
    <g>
      <path d={wood(l) + stubs(l)} fill={bark} />
      <path d={strip(l, 0.15, 1)} fill={shade(bark, 0.5)} />
      <path d={line(contour(l, -0.6))} stroke={mix(bark, PALETTE.light[s], 0.4)} strokeWidth="1" strokeDasharray="16 5 7 9" />
      <path d={line(contour(l, -0.1))} stroke={shade(bark, 0.4)} strokeWidth="0.8" strokeDasharray="12 6" />
      <path d={flakes(l)} stroke={shade(bark, 0.36)} strokeWidth="0.7" />
      <path d={crusts(l)} fill={mix('#A9BC9E', bark, 0.4)} />
      {s === 3 && <path d={snowOn(l, 5)} fill={SNOW} />}
    </g>
  )
}

export const CedarFronds = ({ s }: { s: Season }) => (
  <g fill="none" strokeLinecap="round">
    {[SPRAYS[2], SPRAYS[1], SPRAYS[0]].map(({ limb, fronds }, k) => (
      <g key={k} className="fi-sway" style={{ transformOrigin: '1290px 20px', animationDuration: `${8.6 + k * 1.5}s`, animationDelay: `${-k * 3.1}s` } as CSSProperties}>
        <Spray fronds={fronds} depth={0} s={s} />
        <Limbs l={limb} s={s} />
        <Spray fronds={fronds} depth={1} s={s} />
        <Spray fronds={fronds} depth={2} s={s} />
      </g>
    ))}
  </g>
)
