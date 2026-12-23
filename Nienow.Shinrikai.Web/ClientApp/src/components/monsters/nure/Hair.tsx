import { at, frame, noise, num, pt, slice, type Pt } from '../../battle/art'
import { CAP } from '../TamamoNoMae'
import { HAIR, HAIR_GLEAM, HAIR_GROOVE, HAIR_SHEEN } from './look'

/** Uma massa de cabelo solta (a de trás ou uma mecha lateral): as tintas; os fios vêm do rig (drawHair). */
export function HairMass({ id }: { id: 'hair.back' | 'hair.near' | 'hair.far' }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path data-r={`${id}.wisp`} fill="none" stroke={HAIR[1]} strokeWidth={0.55} />
      {HAIR.map((tint, k) => (
        <path key={tint} data-r={`${id}.${k}`} fill={tint} stroke={HAIR_GROOVE} strokeWidth={0.5} />
      ))}
      <path data-r={`${id}.groove`} fill="none" stroke={HAIR_GROOVE} strokeWidth={0.7} opacity={0.75} />
      <path data-r={`${id}.sheen`} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.42} opacity={0.5} />
      <path data-r={`${id}.gleam`} fill="none" stroke={HAIR_GLEAM} strokeWidth={0.62} opacity={0.42} />
      <path data-r={`${id}.drops`} fill="#D8ECF4" opacity={0.85} />
      <path data-r={`${id}.glints`} fill="#FFFFFF" />
    </g>
  )
}

/*
 * Alto da cabeça, no espaço do rosto: não se mexe em relação a ela, então é desenho parado. Repartido de lado, o cabelo
 * molhado assenta no crânio em mechas que saem da risca; o luar quebra em cada uma, no anel que o cabelo liso faz.
 */
type Guide = [Pt, Pt, Pt, Pt]
type Half = { a: Guide; b: Guide; count: number; seed: number; ring: [number, number] }
const NEAR_HALF: Half = { a: [[354.4, 62], [362, 63.6], [369.4, 74], [372.4, 94]], b: [[356.6, 49.4], [373, 47.8], [383.4, 60], [379.4, 101]], count: 13, seed: 41, ring: [0.16, 0.42] }
const FAR_HALF: Half = { a: [[352.8, 62.2], [347, 63], [341, 69], [336, 79.6]], b: [[355.6, 49.4], [344.6, 50.4], [335.8, 62], [335, 79]], count: 9, seed: 83, ring: [0.14, 0.44] }
const between = ({ a, b }: Half, v: number): Guide => a.map((p, i): Pt => [p[0] + (b[i][0] - p[0]) * v, p[1] + (b[i][1] - p[1]) * v]) as Guide
const curve = (c: Pt[]) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`
/** Mecha assentada entre dois fios-guia, com a ponta mais estreita que a raiz. */
const flatLock = (h: Half, v: number, w: number) => {
  const [l, r] = [between(h, v - w), between(h, v + w)]
  return `${curve(l)}L${pt(r[3])}C${pt(r[2])} ${pt(r[1])} ${pt(r[0])}Z`
}
const strands = (h: Half, from: number, to: number, seed: number, keep: number) =>
  Array.from({ length: h.count * 2 }, (_, i) => {
    if (noise(seed + i) > keep) return ''
    const v = (i + 0.5 + 0.7 * (noise(seed + i + 30) - 0.5)) / (h.count * 2)
    const t0 = from + 0.1 * noise(seed + i + 60)
    return curve(slice(between(h, v), Math.max(0.01, t0), to - 0.12 * noise(seed + i + 90)))
  }).join('')

const HALVES = [NEAR_HALF, FAR_HALF]
const LOCKS_DARK = HALVES.map((h) => Array.from({ length: h.count }, (_, i) => (i % 3 === 0 ? flatLock(h, (i + 0.5) / h.count, 0.045) : '')).join('')).join('')
const LOCKS_LIGHT = HALVES.map((h) => Array.from({ length: h.count }, (_, i) => (i % 3 === 1 ? flatLock(h, (i + 0.5) / h.count, 0.032) : '')).join('')).join('')
const GROOVES = HALVES.map((h) => strands(h, 0.02, 0.98, h.seed, 0.8)).join('')
const SHEEN = HALVES.map((h) => strands(h, 0.06, 0.8, h.seed + 200, 0.62)).join('')
const RING = HALVES.map((h) => strands(h, h.ring[0], h.ring[1], h.seed + 400, 0.78)).join('')
const RING_CORE = HALVES.map((h) => strands(h, h.ring[0] + 0.06, h.ring[1] - 0.05, h.seed + 600, 0.4)).join('')
// Couro claro da risca e os fios que tombam sobre ela.
const PART = 'M353.6 62C354 58 354.8 53.8 356 49.6'
const PART_FALL = 'M354 60C355.8 59 357.8 59.6 359.4 61.4M354.6 56.4C356.6 55.4 358.8 55.8 360.6 57.8M354 58.4C352.2 58.8 350.4 60 349 62.2M355 53.6C357.2 52.8 359.4 53 361.4 54.4M354.8 55C352.6 55 350.4 56 348.6 57.6'
// Penugem molhada da linha do cabelo e a sombra dele na testa.
const HAIRLINE: Guide[] = [[[341.6, 72], [344.6, 66.4], [349, 63], [353.4, 62]], [[360, 64.6], [365, 67.6], [370, 75], [372, 92]]]
const DOWN = HAIRLINE.flatMap((c, side) => [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.93].map((t, i) => {
  const [x, y] = at(c, t)
  const { nx, ny, tx, ty } = frame(c, t)
  const len = 1.6 + 2 * noise(side * 20 + i + 7)
  const k = side ? 1 : -1
  return `M${num(x)} ${num(y)}q${num((tx * 0.5 + nx * 0.3 * k) * len)} ${num((ty * 0.5 + ny * 0.3 * k) * len)} ${num((tx * 0.9 + nx * k * 0.8) * len)} ${num((ty * 0.9 + ny * k * 0.8) * len)}`
})).join('')
const BROW_SHADE = 'M342 73C345 66.6 349.4 63.4 353.6 62.6L360 65.4C366 69 370 77 371.6 91L369.4 90C367.8 79 364.6 72 359.4 69L353.2 66.4C349.4 67 346 69.8 343.4 75Z'
// Contas de água presas no cabelo (x, y, raio).
const PEARLS: [number, number, number][] = [[346, 57, 0.7], [351, 52.6, 0.55], [363, 51.4, 0.75], [370, 55.6, 0.6], [376, 63, 0.75], [378.6, 72, 0.6], [340, 66.6, 0.55], [374.6, 84, 0.65], [366.6, 60.4, 0.5]]

export function Crown({ flesh }: { flesh: string }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={BROW_SHADE} fill={flesh} opacity={0.26} />
      <path d={DOWN} fill="none" stroke={HAIR[1]} strokeWidth={0.4} opacity={0.7} />
      <path d={CAP} fill={HAIR[1]} />
      <path d={LOCKS_DARK} fill={HAIR[0]} />
      <path d={LOCKS_LIGHT} fill={HAIR[2]} />
      <path d={GROOVES} fill="none" stroke={HAIR_GROOVE} strokeWidth={0.5} opacity={0.8} />
      <path d={SHEEN} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.42} opacity={0.55} />
      <path d={RING} fill="none" stroke={HAIR_GLEAM} strokeWidth={0.8} opacity={0.42} />
      <path d={RING_CORE} fill="none" stroke="#E4EEF6" strokeWidth={0.6} opacity={0.6} />
      <path d={PART} fill="none" stroke={flesh} strokeWidth={0.7} opacity={0.6} />
      <path d={PART_FALL} fill="none" stroke={HAIR[1]} strokeWidth={0.5} />
      {PEARLS.map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#BCD4E2" opacity={0.45} />
          <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.35} fill="#FFFFFF" opacity={0.9} />
        </g>
      ))}
    </g>
  )
}

/** Franja molhada sobre a testa e, no fim das forças, as mechas coladas no rosto. */
export function Fringe({ spent }: { spent: boolean }) {
  return (
    <g strokeLinecap="round">
      {spent && <path data-r="hair.plastered" fill={HAIR[1]} />}
      {spent && <path data-r="hair.plastered.sheen" fill="none" stroke={HAIR_SHEEN} strokeWidth={0.4} opacity={0.6} />}
      <path data-r="hair.fringe" fill={HAIR[1]} />
      <path data-r="hair.fringe.sheen" fill="none" stroke={HAIR_GLEAM} strokeWidth={0.4} opacity={0.55} />
    </g>
  )
}
