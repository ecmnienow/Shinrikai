import type { CSSProperties } from 'react'
import { add, blob, noise, num, polar, pt, shade } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { along, BOUGHS, contour, heading, lens, line, local, radius, rand, snowOn, strip, wood, type Limb } from './branching'
import { Foliage, Samaras } from './Leaves'
import { PALETTE, SNOW, speck, type Season } from './layout'

/** O galho do alto à esquerda: a madeira, igual o ano todo, e o que cada estação põe nela. */
const sum = (limbs: Limb[], draw: (l: Limb) => string) => limbs.map(draw).join('')
const spots = (l: Limb, n: number, seed: number) => Array.from({ length: n }, (_, k) => ({ t: (k + noise(l.seed + seed + k)) / n, v: rand(-0.75, 0.75, l.seed + seed + k + 40), q: l.seed + seed + k * 3 }))
const thick = (l: Limb) => Math.round(l.r[0] * 4)
// Ponto da casca: t ao longo, v de través (-1 em cima, 1 embaixo).
const onBark = (l: Limb, t: number, v: number) => contour(l, v, 1, t, t)[0]

// Lenticelas: riscos de través, mais claros que a casca, que são a marca da cerejeira.
const lenticels = (l: Limb) => spots(l, thick(l), 60).map(({ t, v, q }) => {
  const w = radius(l, t) * rand(0.2, 0.5, q)
  return `M${pt(onBark(l, t, v - w / radius(l, t)))}Q${pt(add(onBark(l, t, v), polar(1.2, heading(l, t))))} ${pt(onBark(l, t, v + w / radius(l, t)))}`
}).join('')
const cracks = (l: Limb) => spots(l, thick(l), 160).map(({ t, v, q }) => line([0, 0.012, 0.03].map((d, k) => onBark(l, Math.min(1, t + d * rand(0.6, 1.5, q)), v + (k === 1 ? 0.12 : 0))))).join('')
const KNOTS = BOUGHS.map(({ limbs }) => limbs.filter((l) => l.r[0] > 4.5).flatMap((l) => [0.2, 0.47, 0.78].map((t, k) => {
  const r = radius(l, t)
  return { p: onBark(l, t, rand(-0.1, 0.35, l.seed + k)), r: r * 0.4, seed: l.seed + k, a: heading(l, t) }
})))
const mossOf = (l: Limb) => l.r[0] < 4 ? '' : spots(l, 9, 260).filter(({ t }) => t < 0.62).map(({ t, q }) => blob(onBark(l, t, -0.82), rand(5, 12, q), rand(1.6, 3, q + 1), q, 0.5, heading(l, t))).join('')
const mossNap = (l: Limb) => l.r[0] < 4 ? '' : spots(l, 46, 310).filter(({ t }) => t < 0.6).map(({ t, q }) => `M${pt(onBark(l, t, -0.9))}l${pt([rand(-1.2, 1.2, q), rand(-3.4, -1.6, q + 1)])}`).join('')
const lichenOf = (l: Limb) => l.r[0] < 4 ? '' : spots(l, 9, 410).map(({ t, v, q }) => blob(onBark(l, t, v * 0.7), rand(1.4, 3.4, q), rand(1, 2, q + 1), q, 0.6, heading(l, t))).join('')
const BARE = BOUGHS.map(({ limbs, twigs }) => ({
  wood: sum(limbs, wood),
  twigs: sum(twigs, wood),
  under: sum(limbs, (l) => strip(l, 0.25, 1)),
  deep: sum(limbs, (l) => strip(l, 0.68, 1)),
  top: sum(limbs, (l) => strip(l, -1, -0.38)),
  gleam: sum(limbs, (l) => line(contour(l, -0.74))),
  twigGleam: sum(twigs, (t) => line(contour(t, -0.5, 6))),
  lenticels: sum(limbs, lenticels),
  cracks: sum(limbs, cracks),
  moss: sum(limbs, mossOf),
  nap: sum(limbs, mossNap),
  lichen: sum(limbs, lichenOf),
}))

// Inverno: esporões e gemas à mostra, a neve com espessura e a face azulada embaixo dela, poucos pingentes.
const WINTER = BOUGHS.map(({ limbs, twigs }) => {
  const spurs = twigs.flatMap((t) => [0.36, 0.66].map((u, k) => {
    const [base, a] = [along(t, u), heading(t, u) + (k ? -44 : 40)]
    return { base, tip: add(base, polar(rand(5, 18, t.seed + k), a)), a }
  }))
  const ends = [...spurs.map(({ tip, a }) => ({ tip, a })), ...twigs.map((t) => ({ tip: along(t, 1), a: heading(t, 1) }))]
  const ice = limbs.flatMap((l) => l.r[0] < 4 ? [] : [0.31, 0.36, 0.63].map((t, k) => ({ p: onBark(l, t, 0.8), len: rand(7, 17, l.seed + k + 70) })))
  return {
    spurs: spurs.map(({ base, tip }) => `M${pt(base)}L${pt(tip)}`).join(''),
    buds: ends.map(({ tip, a }) => lens(local(tip, a, -1, 0), 5.4, a, 0.95)).join(''),
    snow: sum(limbs, (l) => snowOn(l, 2.6 + l.r[0] * 0.42)),
    twigSnow: sum(twigs, (t) => snowOn(t, 1.9, noise(t.seed + 6) < 0.6 ? [[0.02, 0.48], [0.56, 0.97]] : [[0.08, 0.6]])),
    spurSnow: spurs.filter(({ a }, k) => k % 3 && Math.abs(Math.sin((a * Math.PI) / 180)) < 0.75).map(({ base, tip }) => `M${pt([base[0], base[1] - 1.2])}L${pt([tip[0], tip[1] - 1.2])}`).join(''),
    ice: ice.map(({ p: [x, y], len }) => `M${num(x - 1.5)} ${num(y)}Q${num(x - 0.5)} ${num(y + len * 0.5)} ${num(x)} ${num(y + len)}Q${num(x + 0.6)} ${num(y + len * 0.5)} ${num(x + 1.5)} ${num(y)}Z`).join(''),
    glint: ice.map(({ p: [x, y], len }) => `M${num(x - 0.5)} ${num(y + 1)}L${num(x - 0.1)} ${num(y + len * 0.7)}`).join(''),
  }
})

function Timber({ s, k }: { s: Season; k: number }) {
  const bark = shade(mix(PALETTE.trunk[s], '#5A4048', 0.3), k ? 0.8 : 0.72)
  const b = BARE[k]
  return (
    <g fill="none" strokeLinecap="round">
      <path d={b.twigs} fill={shade(bark, 0.82)} />
      <path d={b.twigGleam} stroke={mix(bark, PALETTE.light[s], 0.34)} strokeWidth="0.6" />
      <path d={b.wood} fill={bark} />
      <path d={b.under} fill={shade(bark, 0.7)} />
      <path d={b.deep} fill={shade(bark, 0.46)} />
      <path d={b.top} fill={mix(bark, PALETTE.light[s], 0.2)} />
      <path d={b.gleam} stroke={mix(bark, PALETTE.light[s], 0.5)} strokeWidth="1" strokeDasharray="22 7 9 13" />
      <path d={b.cracks} stroke={shade(bark, 0.4)} strokeWidth="0.8" />
      <path d={b.lenticels} stroke={mix(bark, '#D8B090', 0.42)} strokeWidth="1.1" />
      {KNOTS[k].map(({ p, r, seed, a }) => (
        <g key={seed}>
          <path d={blob(p, r * 1.7, r * 1.15, seed, 0.3, a)} fill={mix(bark, PALETTE.light[s], 0.16)} />
          <path d={blob(p, r * 1.15, r * 0.8, seed + 3, 0.3, a)} fill={shade(bark, 0.58)} />
          <path d={blob(add(p, [0.3, 0.4]), r * 0.62, r * 0.42, seed + 5, 0.4, a)} fill={shade(bark, 0.28)} />
        </g>
      ))}
      <path d={b.lichen} fill={mix('#BCC8A8', bark, 0.3)} opacity="0.75" />
      <path d={b.moss} fill={shade(PALETTE.moss[s], 0.62)} />
      <path d={b.nap} stroke={shade(PALETTE.moss[s], 1.1)} strokeWidth="1" />
    </g>
  )
}

const Frost = ({ k }: { k: number }) => {
  const w = WINTER[k]
  return (
    <g fill="none" strokeLinecap="round">
      <path d={w.spurs} stroke="#4A3E40" strokeWidth="1.2" />
      <path d={w.buds} fill="#8A5048" />
      <path d={w.ice} fill="#C4DAEA" opacity="0.9" />
      <path d={w.glint} stroke="#FFFFFF" strokeWidth="0.7" />
      <path d={w.twigSnow + w.snow} transform="translate(0 1.9)" fill="#9DB3D2" />
      <path d={w.twigSnow + w.snow} fill={SNOW} />
      <path d={w.spurSnow} stroke={SNOW} strokeWidth="1.5" />
    </g>
  )
}

// Cigarra (minminzemi) quieta na sombra, agarrada ao galho grosso: verde-negra, asas de vidro com nervuras.
function Cicada() {
  const [l] = BOUGHS[2].limbs
  const [x, y] = onBark(l, 0.125, 0.1)
  const wing = (d: number) => `M${d * 1.6} -4C${d * 6} -2 ${d * 6.4} 8 ${d * 3} 14C${d * 1} 9 ${d * 0.6} 2 ${d * 1.6} -4Z`
  return (
    <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(heading(l, 0.125) - 104)}) scale(.92)`} fill="none" strokeLinecap="round">
      <path d="M-2 -5l-4 -3M2 -5l4 -3M-3 -1l-4 1M3 -1l4 1" stroke="#1E2A20" strokeWidth="0.9" />
      <path d="M-3 -4Q-3.4 6 0 11Q3.4 6 3 -4Z" fill="#24352A" />
      <path d="M-2.6 3h5.2M-2.2 5.4h4.4M-1.6 7.8h3.2" stroke="#7E9A72" strokeWidth="0.6" />
      <path d="M-3.8 -7.4Q0 -9.8 3.8 -7.4L3.3 -3Q0 -1.6 -3.3 -3Z" fill="#33503A" />
      <path d="M-2 -6.4l1.2 2M2 -6.4l-1.2 2M0 -7v3" stroke="#9CC08A" strokeWidth="0.7" />
      <path d={speck([-3.6, -7.6]) + speck([3.6, -7.6])} stroke="#4A2A1C" strokeWidth="2" />
      <path d={wing(-1) + wing(1)} fill="#DCE8D4" opacity="0.5" stroke="#4E6044" strokeWidth="0.6" />
      <path d="M-2 -2Q-5 4 -3.2 12M-2 0Q-3 5 -2.6 9M2 -2Q5 4 3.2 12M2 0Q3 5 2.6 9M-4.8 4l2 1M4.8 4l-2 1" stroke="#4E6044" strokeWidth="0.45" />
    </g>
  )
}

export const Bough = ({ s }: { s: Season }) => (
  <g>
    {BOUGHS.map(({ pivot }, k) => (
      <g key={k} className="fi-sway" style={{ transformOrigin: `${pivot[0]}px ${pivot[1]}px`, animationDuration: `${11 - k * 1.7}s`, animationDelay: `${-k * 2.9}s` } as CSSProperties}>
        <Foliage s={s} bough={k} depth={0} />
        <Timber s={s} k={k} />
        {s === 3 && <Frost k={k} />}
        <Foliage s={s} bough={k} depth={1} />
        {s === 2 && <Samaras bough={k} />}
        <Foliage s={s} bough={k} depth={2} />
        {s === 1 && k === 2 && <Cicada />}
      </g>
    ))}
  </g>
)
