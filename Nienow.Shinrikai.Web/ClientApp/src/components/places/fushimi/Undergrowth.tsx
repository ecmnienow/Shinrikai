import { noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { shida } from './crag'
import { COOL, inks } from './Forest'
import { airy, PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'
import { billow, layer, LEAF, marks, mass } from './leafage'

/**
 * O chão da mata na beira de baixo das duas janelas, entre os troncos do bambuzal, dos sugi e dos momiji: sasa, aoki,
 * samambaias, mudas de bordo, pedras com musgo, a folhada da estação e os fachos de sol que furam as copas.
 */
// Trechos do chão à vista: x de um lado ao outro e a altura da borda.
const EDGE: [number, number, number, number][] = [[952, 270, 1206, 262], [574, 316, 706, 318]]
type Spot = { at: Pt; r: number; seed: number }
const spots = (n: number, from: number, up: number, size: number): Spot[] => EDGE.flatMap(([x0, y0, x1, y1], e) => {
  const count = Math.round((n * (x1 - x0)) / 250)
  return Array.from({ length: count }, (_, k): Spot => {
    const seed = from + e * 97 + k * 11
    const t = (k + noise(seed)) / count
    return { at: [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - up * noise(seed + 1)], r: size * (0.7 + noise(seed + 2) * 0.6), seed }
  })
}).sort((a, b) => a.at[1] - b.at[1])

// Sasa: haste curta com a mão de folhas largas, arqueadas para fora, de borda clara (kumazasa).
const sasaBlade = ([x, y]: Pt, len: number, lean: number) => {
  const [tx, ty] = [x + len * lean, y - len * (1 - Math.abs(lean) * 0.65)]
  const [mx, my] = [x + len * lean * 0.4, y - len * 0.75]
  return `M${pt([x, y])}Q${pt([mx - len * 0.12, my])} ${pt([tx, ty])}Q${pt([mx + len * 0.14, my + len * 0.12])} ${pt([x, y])}Z`
}
const sasa = (list: Spot[], k: number) => list.map(({ at, r, seed }) => Array.from({ length: 7 }, (_, i) =>
  sasaBlade([at[0] + (noise(seed + i) - 0.5) * r * 0.8, at[1]], r * (0.8 + noise(seed + i * 3) * 0.5) * k, ((i - 3) / 3) * 0.95 + (noise(seed + i * 5) - 0.5) * 0.3)).join('')).join('')
const SASA = spots(13, 3000, 5, 9)

const AOKI = spots(9, 3300, 9, 8)
const lumps = (dx: number, dy: number, k: number, draw: typeof mass, n: number) =>
  AOKI.flatMap(({ at: [x, y], r, seed }) => [[-0.55, 0.05, 0.62], [0.5, 0.08, 0.58], [0, -0.32, 0.72]].map(([a, b, size], i) =>
    draw([x + (a + dx) * r, y + (b + dy) * r], r * size * k, r * size * k * 0.8, seed + i * 7, n))).join('')

// Muda de bordo: fuste fino e três ou quatro camadas soltas.
const SAPLINGS = spots(4, 3600, 6, 8)
const sprays = (dy: number, k: number) => SAPLINGS.map(({ at: [x, y], r, seed }) => [0, 1, 2, 3, 4, 5].map((i) => {
  const side = i % 2 ? 1 : -1
  return layer([x + side * r * (0.52 - i * 0.07), y - r * (0.6 + i * 0.27) + dy * r], r * (0.74 - i * 0.09) * k, r * 0.17 * k, seed + i, side * 0.3, 4)
}).join('')).join('')

const STONES = spots(7, 3900, 3, 5)
const FERNS = spots(10, 4200, 7, 8)
const LITTER = spots(120, 4500, 13, 1)
const BERRY = AOKI.map(({ at, r, seed }) => marks('dot', at, r * 0.7, r * 0.5, seed, 5, 1)).join('')

const BUSH = { dark: lumps(0.05, 0.1, 1.1, mass, 8), mid: lumps(-0.04, -0.06, 0.94, billow, 6), lit: lumps(-0.18, -0.22, 0.58, billow, 5), leaf: AOKI.map(({ at, r, seed }) => marks('dash', at, r, r * 0.7, seed + 5, 12, 0.8)).join(''), snow: lumps(-0.08, -0.3, 0.8, billow, 5) }
const SPRAY = { dark: sprays(0.07, 1.06), mid: sprays(0, 1), lit: sprays(-0.06, 0.6), stem: SAPLINGS.map(({ at: [x, y], r }) => `M${pt([x, y])}Q${pt([x + r * 0.12, y - r])} ${pt([x - r * 0.05, y - r * 2])}`).join('') }
const STONE = { body: STONES.map(({ at, r, seed }) => mass(at, r, r * 0.62, seed, 6)).join(''), lit: STONES.map(({ at: [x, y], r, seed }) => billow([x - r * 0.12, y - r * 0.12], r * 0.74, r * 0.44, seed, 3, 0.4)).join(''), moss: STONES.map(({ at: [x, y], r, seed }) => billow([x, y - r * 0.2], r * 0.86, r * 0.34, seed + 2, 6)).join('') }
// Folhada do chão: pétala, folha verde caída, folha de bordo, e no inverno os montes de neve.
const FALLEN = ['#F6D3DD', '#8DB24A', '#E0532A', SNOW]

/** Mato, pedras e folhada; fica por cima do pé dos troncos. */
export function Undergrowth({ s }: { s: Season }) {
  const [bush, reed, young] = [inks(LEAF.kashi[s], s, 0.1), inks(mix(LEAF.bamboo[s], '#4E7A3C', 0.4), s, 0.08), inks(LEAF.maple[s], s, 0.06)]
  const stone = airy(PALETTE.stoneDark[s], s, 0.1)
  const wood = airy(PALETTE.trunk[s], s, 0.1)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={STONE.body} fill={mix(stone, COOL[s], 0.3)} />
      <path d={STONE.lit} fill={shade(stone, 1.3)} />
      <path d={STONE.moss} fill={s === 3 ? SNOW : airy(PALETTE.moss[s], s, 0.08)} opacity="0.9" />
      <path d={FERNS.map(({ at, r, seed }) => shida(at, r, seed)).join('')} stroke={s === 2 ? '#B08A3E' : reed.mid} strokeWidth="0.9" />
      <path d={BUSH.dark} fill={bush.dark} />
      <path d={BUSH.mid} fill={bush.mid} />
      <path d={BUSH.lit} fill={bush.lit} />
      {s === 3 ? <path d={BUSH.snow} fill={SNOW} /> : <path d={BUSH.leaf} stroke={bush.rim} strokeWidth="0.7" />}
      {(s === 0 || s === 3) && <path d={BERRY} stroke="#C8342C" strokeWidth="1.3" />}
      <path d={SPRAY.stem} stroke={wood} strokeWidth="0.9" />
      {s !== 3 && (
        <>
          <path d={SPRAY.dark} fill={young.dark} />
          <path d={SPRAY.mid} fill={young.mid} />
          <path d={SPRAY.lit} fill={young.rim} />
        </>
      )}
      <path d={sasa(SASA, 1.12)} fill={reed.dark} />
      <path d={sasa(SASA, 1)} fill={reed.mid} stroke={s === 3 || s === 0 ? mix(reed.rim, '#F4EFCF', 0.5) : reed.lit} strokeWidth="0.35" />
      <path d={LITTER.map(({ at: [x, y], seed }) => (s === 3 ? mass([x, y + 6], 7, 1.6, seed, 6) : `M${num(x)} ${num(y + 5)}l${num(noise(seed) * 1.8 - 0.9)} ${num(noise(seed + 3) - 0.5)}`)).join('')} fill={s === 3 ? mix(SNOW, SNOW_SHADE, 0.2) : 'none'} stroke={s === 3 ? 'none' : FALLEN[s]} strokeWidth="1.3" />
    </g>
  )
}

// Facho: entra pelo vão entre duas copas, à esquerda, e se abre até bater no chão.
type Shaft = { from: Pt; to: Pt; w0: number; w1: number }
const SHAFTS: Shaft[] = [
  { from: [962, 176], to: [1034, 268], w0: 5, w1: 17 }, { from: [978, 172], to: [1062, 270], w0: 3, w1: 9 }, { from: [1066, 176], to: [1128, 264], w0: 5, w1: 15 },
  { from: [1084, 170], to: [1158, 266], w0: 3, w1: 10 }, { from: [598, 236], to: [652, 316], w0: 4, w1: 14 }, { from: [630, 226], to: [690, 314], w0: 3, w1: 9 }, { from: [888, 162], to: [944, 238], w0: 4, w1: 13 },
]
const BEAMS = SHAFTS.map(({ from: [ax, ay], to: [bx, by], w0, w1 }) => `M${pt([ax - w0, ay])}L${pt([ax + w0, ay])}L${pt([bx + w1, by])}L${pt([bx - w1, by])}Z`).join('')
// Onde o facho bate, manchas de luz coadas pelas folhas (komorebi).
const POOLS = SHAFTS.flatMap(({ to: [x, y], w1 }, k) => Array.from({ length: 7 }, (_, i) => mass([x + (noise(k * 9 + i) - 0.5) * w1 * 2.6, y - 5 + noise(k * 7 + i) * 8], 1.4 + noise(k + i * 3) * 2.8, 0.8 + noise(k + i) * 0.8, k * 11 + i, 5))).join('')
export function Komorebi({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g fill={PALETTE.light[s]}>
      <defs>
        <filter id={def.id('fi-mata-beam')} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.4" /></filter>
        <linearGradient id={def.id('fi-mata-beam-ink')} x1="0" y1="160" x2="0" y2="316" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity="0" />
          <stop offset="0.3" stopColor={PALETTE.light[s]} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <path d={POOLS} opacity={[0.5, 0.55, 0.5, 0.3][s]} />
      <path d={BEAMS} fill={def.url('fi-mata-beam-ink')} opacity={[0.26, 0.3, 0.3, 0.14][s]} filter={def.url('fi-mata-beam')} />
    </g>
  )
}
