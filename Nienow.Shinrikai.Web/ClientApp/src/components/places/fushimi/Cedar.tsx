import { add, noise, samples, shade, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { contour, lerp, line, onTrunk, poly, rand, smooth, snowOn, strip, wood, type Limb } from './branching'
import { merge } from './blades'
import { Ivy } from './CedarIvy'
import { Lichen, MossRugs } from './CedarMoss'
import { H, PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'
import { Shimenawa } from './Shimenawa'
import { Trunkwear } from './Trunkwear'

/**
 * O cedro sagrado (shinboku) que fecha a cena à direita: tiras de casca, sulcos, musgo, hera e raízes, com a corda de
 * palha em volta.
 */
const LEVELS = samples(30).map((t) => -10 + t * (H + 30))
const OUTLINE = poly([...LEVELS.map((y) => onTrunk(-90, y)), ...[...LEVELS].reverse().map((y) => onTrunk(90, y))])

// Tiras fibrosas da casca do sugi: compridas, desencontradas, com as pontas desfiadas; tone vai da sombra à luz.
type Strap = { shape: string; lit: string; crack: string; fibers: string; peel: string; peelShade: string; tone: number }
const strap = (deg: number, y0: number, len: number, wide: number, seed: number): Strap => {
  const lean = (t: number) => deg + 2.2 * Math.sin(t * 4 + seed) + rand(-1.5, 1.5, seed + 1) * t
  const at = (t: number, side: number) => onTrunk(lean(t) + side * wide * (0.45 + 0.55 * Math.sin(Math.PI * (0.12 + t * 0.76)) + 0.16 * Math.sin(t * 17 + seed + side)), y0 + len * t)
  const [left, right] = [-1, 1].map((side) => samples(9).map((t) => at(t, side)))
  const tail = [0.6, 0.1, -0.5].map((side, k) => [at(1, side), add(at(1, side - 0.25), [0, rand(4, 15, seed + k + 5)])]).flat()
  const lifted = noise(seed + 9) < 0.2
  const lip: Pt[] = [at(0.8, -0.9), at(0.87, 0.1), at(0.84, 0.9), add(at(0.96, 0.7), [1.4, 2]), add(at(1, 0.1), [2.6, 12]), add(at(0.97, -0.6), [0.4, 1])]
  return {
    shape: poly([...left, ...tail.reverse(), ...right.reverse()]),
    lit: line(left),
    crack: line([...right].map((p) => add(p, [0.5, 0]))),
    fibers: [-0.45, 0.05, 0.5].map((side, k) => {
      const t0 = rand(0.04, 0.4, seed + k + 12)
      return line(samples(4).map((t) => at(lerp(t0, t0 + 0.5, t), side)))
    }).join(''),
    peel: lifted ? poly(lip) : '',
    peelShade: lifted ? poly(lip.map((p) => add(p, [2.6, 4]))) : '',
    tone: Math.round(Math.min(5, Math.max(0, 2.6 + 2.7 * Math.cos(((deg + 48) * Math.PI) / 180) - 1.6 + rand(-0.9, 0.9, seed + 3)))),
  }
}
const STRAPS = Array.from({ length: 19 }, (_, col) => {
  const straps: Strap[] = []
  for (let y = -60 * noise(col + 7400), k = 0; y < H; k++) {
    const seed = 7420 + col * 23 + k * 1.7
    const len = rand(58, 150, seed + 2)
    straps.push(strap(-84 + col * 9.3 + rand(-1.6, 1.6, seed), y, len, rand(3.6, 5.4, seed + 4), seed))
    y += len * 0.93
  }
  return straps
}).flat()
// Placas compridas que a casca solta: presas em cima, o lado direito e a ponta arqueiam para fora e fazem sombra.
const PLATES = [[-52, 24, 150, 6.4], [-8, 96, 190, 7], [-66, 262, 120, 5.4], [-34, 318, 96, 6], [18, 30, 130, 6], [12, 508, 110, 5.6], [-26, 484, 84, 5], [44, 214, 170, 5]].map(([deg, y, len, w], k) => {
  const seed = 12700 + k * 31
  const at = (t: number, v: number, out = 0) => add(onTrunk(deg + 2.4 * Math.sin(t * 3 + k) + v * w * (1 - 0.35 * t) * (1 + 0.12 * Math.sin(t * 19 + v * 3 + k)), y + len * t), [out, out * 0.5])
  const free = (t: number) => 4.4 * Math.max(0, t - 0.25) ** 1.3
  const left = samples(12).map((t) => at(t, -1))
  const right = samples(12).map((t) => at(t, 1, free(t)))
  const torn = [0.8, 0.35, 0, -0.45].map((v, j) => at(1 + rand(0.01, 0.1, seed + j) * (j % 2 ? 0.2 : 1), v, free(1) * (0.6 + v * 0.4)))
  const body = [...left, ...torn.reverse(), ...[...right].reverse()]
  return {
    cast: poly(body.map((p, j) => add(p, [1 + 3.4 * Math.min(1, j / 13), 3.4]))),
    body: poly(body),
    curl: poly([...right, ...[...samples(12)].reverse().map((t) => at(t, 0.62 - 0.12 * t, free(t) * 0.7))]),
    lit: line(left.slice(1)) + line(right.slice(4)),
    grain: [-0.6, -0.25, 0.1, 0.4].map((v, j) => line(samples(7).map((t) => at(lerp(rand(0.02, 0.3, seed + j + 9), rand(0.66, 0.97, seed + j + 14), t), v, free(t) * 0.4)))).join(''),
  }
})
// Luz de recorte na beira do sol, partida pelas pontas das tiras.
const RIM = Array.from({ length: 26 }, (_, k) => {
  const y = k * 28 + rand(-8, 8, 12950 + k)
  return line(samples(4).map((t) => onTrunk(-85 + 3 * noise(12980 + k), y + rand(14, 27, 13010 + k) * t)))
}).join('')
// Sulcos: as fendas fundas entre as cordas do tronco, que abrem e fecham.
const FURROWS = [-58, -27, 6, 39, 66].map((deg, k) => {
  const side = (dir: number) => LEVELS.map((y, j) => onTrunk(deg + 3 * Math.sin(y / 70 + k) + dir * (0.5 + 2.2 * noise(7900 + k * 40 + j) * (Math.sin(y / 47 + k * 2) > -0.3 ? 1 : 0.1)), y))
  return poly([...side(-1), ...side(1).reverse()])
}).join('')

// Raízes que engrossam do pé do tronco e mergulham na terra.
const ROOTS: Limb[] = [
  { c: [[1256, 560], [1276, 676], [1286, 704], [1306, 726]], r: [15, 9], seed: 7611, rise: 0.55 },
  { c: [[1212, 570], [1188, 676], [1180, 700], [1158, 722]], r: [12, 3], seed: 7621, rise: 0.55 },
  { c: [[1238, 580], [1240, 684], [1252, 704], [1262, 736]], r: [16, 9], seed: 7631, rise: 0.55 },
  { c: [[1224, 560], [1208, 684], [1200, 706], [1168, 732]], r: [15, 6], seed: 7641, rise: 0.55 },
]
const rootGrain = (l: Limb) => [-0.62, -0.3, 0.05, 0.35, 0.68].map((f, k) => line(contour(l, f, 9, rand(0, 0.25, l.seed + k), rand(0.7, 0.98, l.seed + k + 5)))).join('')
const each = (draw: (l: Limb) => string) => ROOTS.map(draw)
const ROOT = { shape: each(wood), dim: each((l) => strip(l, 0.2, 1)), lit: each((l) => strip(l, -0.9, -0.4)), grain: each(rootGrain), snow: ROOTS.map((l) => snowOn(l, 5, [[0.58, 0.97]])).join('') }

// Neve que o vento colou na face esquerda, em placas rasgadas que descem pelos sulcos.
const DRIFTS = [[34, 96], [150, 70], [236, 128], [470, 84], [566, 120]].map(([y0, len], k) => {
  const edge = samples(14).map((t, j): Pt => onTrunk(-88 + (10 + 26 * Math.sin(Math.PI * t) ** 0.7) * rand(0.6, 1.2, 8300 + k * 20 + j), y0 + len * t))
  return `${smooth(edge)}L${line(samples(14).map((t) => onTrunk(-90, y0 + len * (1 - t), 2.4 * Math.sin(Math.PI * t)))).slice(1)}Z`
}).join('')

const TONES = [0.4, 0.55, 0.74, 0.95, 1.16, 1.36]
export function Cedar({ s }: { s: Season }) {
  const def = useDef()
  const bark = mix(PALETTE.trunk[s], '#8A4A34', 0.35)
  const light = PALETTE.light[s]
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id={def.id('fi-front-round')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={light} stopOpacity="0.2" />
          <stop offset="0.3" stopColor={light} stopOpacity="0" />
          <stop offset="0.42" stopColor="#120C18" stopOpacity="0" />
          <stop offset="0.72" stopColor="#120C18" stopOpacity="0.42" />
          <stop offset="1" stopColor="#120C18" stopOpacity="0.78" />
        </linearGradient>
        <linearGradient id={def.id('fi-front-crown')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120C18" stopOpacity="0.55" />
          <stop offset="0.26" stopColor="#120C18" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={OUTLINE} fill={shade(bark, 0.36)} />
      {TONES.map((k, tone) => <path key={k} d={merge(STRAPS.filter((b) => b.tone === tone), 'shape')} fill={mix(shade(bark, k), light, tone > 3 ? 0.07 : 0)} />)}
      <path d={merge(STRAPS, 'fibers')} stroke={shade(bark, 0.48)} strokeWidth="0.7" />
      <path d={merge(STRAPS, 'crack')} stroke={shade(bark, 0.26)} strokeWidth="1.1" />
      <path d={merge(STRAPS.filter((b) => b.tone > 1), 'lit')} stroke={mix(bark, light, 0.5)} strokeWidth="0.75" opacity="0.8" />
      <path d={FURROWS} fill={shade(bark, 0.2)} />
      <path d={merge(STRAPS, 'peelShade')} fill="#140C10" opacity="0.5" />
      <path d={merge(STRAPS, 'peel')} fill={mix(bark, light, 0.3)} stroke={shade(bark, 0.5)} strokeWidth="0.5" />
      <path d={merge(PLATES, 'cast')} fill="#120A10" opacity="0.6" />
      <path d={merge(PLATES, 'body')} fill={mix(shade(bark, 0.92), light, 0.06)} />
      <path d={merge(PLATES, 'grain')} stroke={shade(bark, 0.44)} strokeWidth="0.7" />
      <path d={merge(PLATES, 'curl')} fill={shade(bark, 0.6)} />
      <path d={merge(PLATES, 'lit')} stroke={mix(bark, light, 0.55)} strokeWidth="0.8" />
      <path d={RIM} stroke={mix(bark, light, 0.7)} strokeWidth="1" opacity="0.7" />
      <Lichen bark={bark} />
      <Trunkwear s={s} bark={bark} />
      {ROOT.shape.map((d, k) => (
        <g key={k}>
          <path d={d} fill={shade(bark, 0.82)} stroke={shade(bark, 0.3)} strokeWidth="1.2" />
          <path d={ROOT.dim[k]} fill={shade(bark, 0.5)} />
          <path d={ROOT.lit[k]} fill={mix(bark, light, 0.22)} />
          <path d={ROOT.grain[k]} stroke={shade(bark, 0.34)} strokeWidth="0.9" />
        </g>
      ))}
      <MossRugs s={s} />
      <path d={OUTLINE} fill={def.url('fi-front-round')} />
      <path d={OUTLINE} fill={def.url('fi-front-crown')} />
      <Ivy s={s} />
      {s === 3 && (
        <g>
          <path d={DRIFTS} transform="translate(1.6 2)" fill={SNOW_SHADE} />
          <path d={DRIFTS} fill={SNOW} />
          <path d={ROOT.snow} transform="translate(0 2)" fill={SNOW_SHADE} />
          <path d={ROOT.snow} fill={SNOW} />
        </g>
      )}
      <Shimenawa s={s} />
    </g>
  )
}
