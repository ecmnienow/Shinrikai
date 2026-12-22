import { add, blob, noise, num, pt, samples, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { disc, line, poly, rand, smooth } from './branching'
import { mapleFlat, merge } from './blades'
import { clump, fern, type Frond } from './ferns'
import { Flora, herb } from './FrontFlora'
import { Hollows, Mould, Pads } from './FrontMould'
import { PALETTE, SNOW, SNOW_SHADE, speck, tuft, type Season } from './layout'

/** Chão de perto, só nas beiradas de baixo: barranco de musgo, pedras, samambaias, capim e o que cai do alto. */
type Bank = { x0: number; x1: number; top: (t: number) => number; seed: number }
const BANKS: Bank[] = [
  { x0: -12, x1: 318, top: (t) => 702 + 17 * t ** 2.2 + Math.sin(t * 17) * 1.6, seed: 9400 },
  { x0: 1074, x1: 1292, top: (t) => 719 - 21 * t ** 0.7 + Math.sin(t * 13) * 1.8, seed: 9450 },
]
const crest = ({ x0, x1, top, seed }: Bank, lift = 0) => samples(34).map((t, k): Pt => [x0 + (x1 - x0) * t, top(t) - lift * (0.6 + 0.7 * noise(seed + k)) + noise(seed + k + 50) * 2.4])
const heap = (b: Bank, lift = 0) => `${smooth(crest(b, lift))}L${b.x1} 726L${b.x0} 726Z`
const on = (b: Bank, t: number, deep: number): Pt => [b.x0 + (b.x1 - b.x0) * t, b.top(t) + deep]
const strewn = (n: number, seed: number) => BANKS.flatMap((b) => Array.from({ length: n }, (_, k) => on(b, noise(b.seed + seed + k), noise(b.seed + seed + k + 0.5) ** 1.4 * 20)))
const EARTH = {
  bank: BANKS.map((b) => heap(b)).join(''),
  cushions: BANKS.flatMap((b) => Array.from({ length: 13 }, (_, k) => tuft(on(b, (k + 0.5) / 13, 2 + noise(b.seed + k) * 5), rand(9, 16, b.seed + k + 9), rand(3.4, 6, b.seed + k + 19), b.seed + k * 5, 10, 0.35))).join(''),
  crowns: BANKS.flatMap((b) => Array.from({ length: 13 }, (_, k) => tuft(on(b, (k + 0.36) / 13, noise(b.seed + k) * 5), rand(5, 10, b.seed + k + 9), rand(1.6, 2.8, b.seed + k + 19), b.seed + k * 5 + 2, 9, 0.5))).join(''),
  nap: strewn(150, 100).map((p, k) => `M${pt(p)}l${pt([rand(-0.9, 0.9, k), rand(-3.2, -1.8, k + 0.5)])}`).join(''),
  crumbs: strewn(46, 300).map(speck).join(''),
}

// Pedras de rio enterradas: a face de cima pega o sol, a base se perde na sombra; musgo no ombro.
const STONES = [[14, 713, 19, 10], [229, 713, 14, 8], [257, 720, 17, 8], [303, 722, 12, 5.5], [1088, 721, 13, 6], [1122, 721, 17, 8], [1160, 723, 12, 6.5], [1214, 721, 19, 9]].map(([x, y, a, b], k) => {
  const seed = 9500 + k * 23
  return {
    cast: disc([x + a * 0.22, y + b * 0.6], a * 1.12, b / a * 0.7),
    body: blob([x, y], a, b, seed, 0.24),
    shade: blob([x + a * 0.2, y + b * 0.42], a * 0.76, b * 0.52, seed + 1, 0.3),
    lit: blob([x - a * 0.2, y - b * 0.36], a * 0.62, b * 0.42, seed + 2, 0.4),
    edge: blob([x - a * 0.3, y - b * 0.52], a * 0.36, b * 0.18, seed + 3, 0.4),
    crack: smooth([[x + a * 0.16, y - b * 0.8], [x + a * 0.3, y - b * 0.2], [x + a * 0.16, y + b * 0.3], [x + a * 0.36, y + b * 0.7]]),
    grit: Array.from({ length: 14 }, (_, j) => speck([x + rand(-0.75, 0.75, seed + j) * a, y + rand(-0.6, 0.6, seed + j + 20) * b])).join(''),
    // O musgo veste o ombro da sombra e escorre pela rachadura, com a beira em franja.
    moss: blob([x + a * 0.36, y - b * 0.46], a * 0.56, b * 0.46, seed + 4, 0.7) + blob([x - a * 0.62, y + b * 0.3], a * 0.26, b * 0.3, seed + 6, 0.8),
    mossLit: blob([x + a * 0.28, y - b * 0.62], a * 0.36, b * 0.2, seed + 7, 0.7),
    fur: Array.from({ length: 22 }, (_, j) => `M${pt([x + a * (0.36 + rand(-0.54, 0.54, seed + j + 50)), y - b * (0.46 + rand(-0.3, 0.42, seed + j + 80))])}l${pt([rand(-0.8, 0.8, seed + j), -2.1])}`).join(''),
    snow: blob([x - a * 0.04, y - b * 0.56], a * 0.86, b * 0.5, seed + 5, 0.3),
  }
})
function Stones({ s }: { s: Season }) {
  const stone = PALETTE.stone[s]
  return (
    <g>
      <path d={merge(STONES, 'cast')} fill="#17131F" opacity="0.45" />
      <path d={merge(STONES, 'body')} fill={shade(stone, 0.72)} stroke={shade(stone, 0.36)} strokeWidth="0.8" />
      <path d={merge(STONES, 'shade')} fill={shade(stone, 0.52)} />
      <path d={merge(STONES, 'lit')} fill={shade(stone, 0.94)} />
      <path d={merge(STONES, 'edge')} fill={mix(stone, PALETTE.light[s], 0.6)} />
      <path d={merge(STONES, 'crack')} stroke={shade(stone, 0.42)} strokeWidth="0.7" />
      <path d={merge(STONES, 'grit')} stroke={shade(stone, 0.5)} strokeWidth="0.9" />
      <path d={merge(STONES, 'moss')} fill={shade(PALETTE.moss[s], 0.56)} />
      <path d={merge(STONES, 'mossLit')} fill={shade(PALETTE.moss[s], 0.84)} />
      <path d={merge(STONES, 'fur')} stroke={mix(PALETTE.moss[s], PALETTE.light[s], 0.25)} strokeWidth="0.7" />
      {s === 3 && <path d={merge(STONES, 'snow')} transform="translate(0 1.6)" fill={SNOW_SHADE} />}
      {s === 3 && <path d={merge(STONES, 'snow')} fill={SNOW} />}
    </g>
  )
}

const FERNS = [fern([248, 716], 44, 7, 9600), fern([1180, 717], 46, 6, 9640, -178, -40), fern([1236, 719], 60, 8, 9680), fern([1276, 716], 46, 6, 9720)]
const NEAR_FERNS = [fern([6, 718], 58, 7, 9760, -120, 0), fern([212, 720], 32, 6, 9800)]
// Shida verde o ano todo; no outono uma ou outra fronde velha já dourou.
function Fern({ fronds, s, tone }: { fronds: Frond[]; s: Season; tone: number }) {
  const [dark, body, lit] = herb(s)
  return (
    <g>
      {fronds.map((f, k) => {
        const aged = s === 2 && (k + tone) % 3 === 0
        return (
          <g key={k}>
            {/* Uma sombra a cada três frondes basta para descolar as da frente das de trás. */}
            {k % 3 === 1 && <path d={f.left + f.right} transform="translate(2.4 3.4)" fill="#0E1210" opacity="0.42" />}
            <path d={f.left + f.right} stroke={shade(dark, 0.62)} strokeWidth="0.7" />
            <path d={f.right} fill={aged ? '#9A742A' : mix(dark, body, 0.45)} />
            <path d={f.left} fill={aged ? '#C89A38' : k % 2 ? body : mix(body, lit, 0.35)} />
            <path d={f.gleam} stroke={aged ? '#ECCB70' : lit} strokeWidth="0.45" opacity="0.45" />
            <path d={f.rib} stroke={aged ? '#6E4A1E' : mix(dark, '#8A6A3A', 0.5)} strokeWidth="1.1" />
            {s === 3 && k % 3 !== 1 && <path d={f.cap} stroke={SNOW} strokeWidth="3.6" />}
          </g>
        )
      })}
    </g>
  )
}

const GRASS = [clump([284, 723], 46, 24, 13, 9850), clump([1096, 724], 40, 17, 12, 9900), clump([1204, 725], 40, 26, 12, 9950)]
const NEAR_GRASS = [clump([30, 727], 44, 25, 13, 10000), clump([206, 727], 36, 20, 12, 10050)]
// Almofadas de musgo e folhinhas encostadas no pé da pedra.
const FOOT = Array.from({ length: 12 }, (_, k): Pt => [36 + k * 16.4 + rand(-4, 4, 10600 + k), 713 + noise(10620 + k) * 5])
const SKIRT = {
  bed: FOOT.map((p, k) => tuft(p, rand(11, 17, 10640 + k), rand(5, 8, 10660 + k), 10680 + k * 5, 10, 0.4)).join(''),
  crown: FOOT.map((p, k) => tuft(add(p, [-3, -3]), rand(6, 10, 10640 + k), rand(1.8, 3, 10660 + k), 10690 + k * 5, 9, 0.5)).join(''),
  nap: FOOT.flatMap(([x, y], k) => Array.from({ length: 11 }, (_, j) => `M${pt([x + rand(-12, 12, k * 13 + j), y - rand(1, 6, k * 13 + j + 0.5)])}l${pt([rand(-0.8, 0.8, k + j), -2.4])}`)).join(''),
}
function Grass({ clumps, s }: { clumps: string[][]; s: Season }) {
  const inks = s === 3 ? ['#5A5A44', '#8A8260', '#B8AE88'] : s === 2 ? ['#5E6230', '#98904A', '#D0BC68'] : herb(s)
  return <>{inks.map((ink, tone) => <path key={ink} d={clumps.map((c) => c[tone]).join('')} fill={ink} />)}</>
}

// O que caiu do galho: no pátio (à esquerda da moita) e nas beiradas, menor e mais deitado quanto mais longe.
const LITTER = Array.from({ length: 118 }, (_, k): { p: Pt; r: number; turn: number; tone: number } => {
  const near = k % 4 === 0
  const y = near ? rand(704, 719, k + 10100) : 566 + 152 * noise(k + 10100) ** 0.8
  const x = !near ? rand(218, 596, k + 10300) - (y - 566) * 0.2 * noise(k + 10350) : k % 8 ? rand(218, 330, k + 10300) : rand(1080, 1270, k + 10300)
  return { p: [x, y], r: (y - 470) / 34, turn: noise(k + 10400) * 360, tone: Math.floor(noise(k + 10500) * 4) }
})
const petal = ({ p, r, turn }: (typeof LITTER)[number]) => {
  const k = r * 0.52
  const at = (x: number, y: number) => {
    const a = (turn * Math.PI) / 180
    return pt([p[0] + (x * Math.cos(a) - y * Math.sin(a)) * k, p[1] + (x * Math.sin(a) + y * Math.cos(a)) * k * 0.55])
  }
  return `M${at(-1, 0)}Q${at(-0.3, -1)} ${at(0.9, -0.34)}L${at(0.6, 0)}L${at(0.9, 0.34)}Q${at(-0.3, 1)} ${at(-1, 0)}Z`
}
const leaf = ({ p, r, turn }: (typeof LITTER)[number]) => mapleFlat(p, r, turn, 0.5)
const FALLEN: { inks: string[]; shapes: string[]; ribs: string }[] = [
  { inks: ['#F0AFC4', '#F8CBD8', '#FFE2EA', '#FFF2F5'], shapes: [0, 1, 2, 3].map((tone) => LITTER.filter((l) => l.tone === tone).map(petal).join('')), ribs: '' },
  {
    inks: ['#A02A1C', '#D24A22', '#EE8A2E', '#F4BE48'],
    shapes: [0, 1, 2, 3].map((tone) => LITTER.filter((l) => l.tone === tone).map(leaf).join('')),
    ribs: LITTER.filter(({ r }) => r > 5).map(({ p, r, turn }) => [-42, 0, 42, 180].map((a) => {
      const q = ((turn + a) * Math.PI) / 180
      return `M${pt(p)}l${num(Math.cos(q) * r * 0.7)} ${num(Math.sin(q) * r * 0.35)}`
    }).join('')).join(''),
  },
]
const FALLEN_SHAPES = FALLEN.map(({ shapes }) => shapes.join(''))
function Litter({ s }: { s: Season }) {
  if (s !== 0 && s !== 2) return null
  const { inks, shapes, ribs } = FALLEN[s / 2]
  return (
    <g>
      <path d={FALLEN_SHAPES[s / 2]} transform="translate(1.2 1.4)" fill="#2A1C28" opacity="0.28" />
      {shapes.map((d, k) => <path key={k} d={d} fill={inks[k]} />)}
      <path d={ribs} stroke="#7A2416" strokeWidth="0.5" opacity="0.7" />
    </g>
  )
}

// Neve nas beiradas: o lombo alto, a dobra azul por baixo e os sulcos que o vento riscou.
const DRIFT = {
  mound: BANKS.map((b) => heap(b, 6)).join(''),
  lee: BANKS.map((b) => poly([...crest(b, -5), ...crest(b, -11).reverse()])).join(''),
  furrows: BANKS.flatMap((b) => [0, 1, 2].flatMap((row) => [0.03, 0.3, 0.56, 0.8].map((t, k) => smooth(samples(5).map((u): Pt => on(b, t + u * 0.17 + row * 0.03, 1 + row * 5 + Math.sin(u * 5 + k + row) * 1.3)))))).join(''),
  crests: BANKS.map((b) => line(crest(b, 6).map((p) => add(p, [0, 1.3])))).join(''),
  // Lombo de diante, que enterra o pé das samambaias e do capim.
  lap: BANKS.map((b) => heap(b, -9)).join(''),
  lapEdge: BANKS.map((b) => line(crest(b, -9).map((p) => add(p, [0, 1])))).join(''),
  sparks: strewn(26, 700).map(speck).join(''),
}
const Drift = () => (
  <g>
    <path d={DRIFT.mound} fill={mix(SNOW, SNOW_SHADE, 0.24)} />
    <path d={DRIFT.lee} fill={SNOW_SHADE} opacity="0.6" />
    <path d={DRIFT.furrows} transform="translate(0 1.2)" stroke="#FFFFFF" strokeWidth="1.5" />
    <path d={DRIFT.furrows} stroke="#9FB2CC" strokeWidth="0.9" />
    <path d={DRIFT.crests} stroke="#FFFFFF" strokeWidth="1.8" />
    <path d={DRIFT.sparks} stroke="#FFFFFF" strokeWidth="1.3" />
  </g>
)

export function FrontGround({ s }: { s: Season }) {
  const moss = PALETTE.moss[s]
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={EARTH.bank} fill={shade(mix(moss, '#4A3A2C', 0.5), 0.55)} />
      <path d={EARTH.cushions} fill={shade(moss, 0.56)} />
      <path d={EARTH.crowns} fill={shade(moss, 0.8)} />
      <path d={EARTH.nap} stroke={mix(moss, PALETTE.light[s], 0.22)} strokeWidth="0.8" />
      <path d={EARTH.crumbs} stroke="#3A2C22" strokeWidth="1.5" />
      {s === 3 && <Drift />}
      <Stones s={s} />
      {s !== 3 && <Mould s={s} />}
      <Hollows s={s} />
      {FERNS.map((fronds, k) => <Fern key={k} fronds={fronds} s={s} tone={k} />)}
      <Pads s={s} />
      <Litter s={s} />
      <Grass clumps={GRASS} s={s} />
      {s === 3 && <path d={DRIFT.lap} fill={mix(SNOW, SNOW_SHADE, 0.12)} />}
      {s === 3 && <path d={DRIFT.lapEdge} stroke="#FFFFFF" strokeWidth="1.6" />}
      <Flora s={s} />
    </g>
  )
}

/** O que cresce diante do pedestal da raposa: assenta a pedra na terra. */
export const NearGrowth = ({ s }: { s: Season }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={SKIRT.bed} fill={s === 3 ? mix(SNOW_SHADE, PALETTE.moss[s], 0.2) : shade(PALETTE.moss[s], 0.5)} />
    <path d={SKIRT.crown} fill={s === 3 ? SNOW : shade(PALETTE.moss[s], 0.76)} />
    <path d={SKIRT.nap} stroke={mix(PALETTE.moss[s], PALETTE.light[s], 0.2)} strokeWidth="0.8" />
    {NEAR_FERNS.map((fronds, k) => <Fern key={k} fronds={fronds} s={s} tone={k + 1} />)}
    <Pads s={s} near />
    <Grass clumps={NEAR_GRASS} s={s} />
  </g>
)
