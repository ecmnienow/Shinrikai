import { useContext } from 'react'
import { blob, Censored, noise, num, samples, STILL, type Pt } from '../../battle/art'
import { GaitContext } from '../../monsters/Dragon'
import { Wounded } from '../../monsters/dracolich/wounded'
import { Layer } from '../Graveyard'
import { H, pick, W, WIDE } from '../graveyard/layout'
import { Still } from '../Still'
import { Shroud } from './Bank'
import { Dead, figure, pile, POSES } from './Corpse'
import { BLOOD, BONE, bundle, FLESH, longBone, scatter, skulls, sword, VENOM_LIT, WATERLINE, type Spine } from './layout'

/*
 * O rio da frente, em que o dragão vadeia: veneno verde no começo, que vai virando sangue a cada faixa de dano. Boiam nele
 * os que ele largou e os ossos deles. A superfície (Surface) passa por cima dos pés e do que afunda; na beirada do quadro,
 * bem perto de quem olha, mãos e espadas saem da água em silhueta (Foreground).
 */
export const STREAM_DEFS = (
  <>
    <linearGradient id="nastrond-stream" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3E7A52" />
      <stop offset=".2" stopColor="#1C3E2B" />
      <stop offset="1" stopColor="#050B08" />
    </linearGradient>
    <linearGradient id="nastrond-surface" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3E8A50" stopOpacity={0.6} />
      <stop offset=".15" stopColor="#143420" stopOpacity={0.45} />
      <stop offset="1" stopColor="#030604" stopOpacity={0.7} />
    </linearGradient>
    <linearGradient id="nastrond-bloodied" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#B0342A" stopOpacity={0.75} />
      <stop offset=".25" stopColor={BLOOD.body} stopOpacity={0.6} />
      <stop offset="1" stopColor="#1E0405" stopOpacity={0.75} />
    </linearGradient>
    <radialGradient id="nastrond-path-of-light" cx=".5" cy="0" r=".5" gradientTransform="scale(1 1.8)">
      <stop offset="0" stopColor={VENOM_LIT} stopOpacity={0.5} />
      <stop offset="1" stopColor={VENOM_LIT} stopOpacity={0} />
    </radialGradient>
  </>
)

// Veios que se enrolam na superfície, como tinta: o sangue que ainda não se misturou.
const swirl = (x: number, y: number, w: number, seed: number) => {
  const h = pick(seed, 2, 4)
  return `M${num(x)} ${num(y)}C${num(x + w * 0.2)} ${num(y - h)} ${num(x + w * 0.4)} ${num(y + h * 1.4)} ${num(x + w * 0.6)} ${num(y)}S${num(x + w * 0.9)} ${num(y - h * 1.2)} ${num(x + w)} ${num(y + h * 0.4)}C${num(x + w * 0.94)} ${num(y + h * 1.6)} ${num(x + w * 0.8)} ${num(y + h * 1.4)} ${num(x + w * 0.76)} ${num(y + h * 0.5)}`
}
const SWIRLS = [0, 1, 2].map((r) => Array.from({ length: 13 }, (_, k) => swirl(8 + ((k + noise(19500 + r * 40 + k) * 0.7) / 13) * (WIDE - 110), WATERLINE + 5 + r * 8 + noise(19520 + r * 40 + k) * 4, pick(19540 + r * 40 + k, 46, 98), 19560 + r * 40 + k)).join(''))
const RIPPLES = scatter([10, 304], [WIDE - 40, 312], 60, 19700, 20).map(([x, y], k) => `M${num(x)} ${num(Math.max(303, y))}h${num(8 + noise(k + 19800) * 24)}`).join('')

const AFLOAT = pile([
  figure([210, 316], 1.4, POSES.prone, { bare: [0] }, 1901), figure([560, 320], 1.44, POSES.supine, { belly: true, torn: [1] }, 1902),
  figure([876, 316], 1.38, { spine: 4, head: 12, arms: [[-20, 6], [30, 14]], legs: [[184, 176], [170, 182]] }, { chest: true, torn: [3] }, 1903), figure([1196, 320], 1.42, POSES.prone, { headless: true, chest: true }, 1904),
])
// Na versão censurada, boiam nas mortalhas.
const WRAPPED: [Pt, number][] = [[[222, 318], -3], [[566, 322], 4], [[884, 318], -5], [[1204, 321], 3]]
// Meio-corpos que ainda se debatem, com a água pelo peito.
const SINKING = pile([figure([386, 330], 1.4, POSES.plead, { bare: [0] }, 1911, false), figure([1034, 330], 1.36, POSES.grope, { chest: true }, 1912, false)])
const RELICS = {
  long: [[90, 318, 20], [300, 322, -28], [468, 314, 10], [690, 322, 60], [800, 316, -12], [980, 324, 30], [1110, 314, -40], [1290, 320, 14]].map(([x, y, d], k) => longBone([x, y], pick(20000 + k, 16, 24), d, 1.6)).join(''),
  heads: skulls([[[142, 316], 5.4, 14], [[330, 318], 5, -20], [[640, 316], 5.6, 30], [[742, 320], 4.6, -8], [[952, 316], 5.2, 22], [[1130, 320], 5, -30], [[1322, 317], 5.4, 8]]),
  steel: [[262, 326, 30, 34], [612, 326, 32, -26], [1084, 326, 34, 22]].map(([x, y, len, d]) => sword([x, y], len, d, 1.8)),
}
const NACKED = [[176, 312], [420, 320], [700, 312], [842, 324], [1150, 312], [1250, 322]].map(([x, y], k) => blob([x, y], pick(20100 + k, 7, 12), pick(20120 + k, 3, 4.6), 20140 + k * 13, 0.5)).join('')
const FOAM = samples(68).map((t, k) => `M${num(4 + t * (WIDE - 24))} ${num(WATERLINE + 1 + noise(20300 + k) * 1.6)}q3 -1.6 ${num(4 + noise(20400 + k) * 9)} 0`).join('')

const RIVER: [number, number, number, number] = [0, 240, WIDE, 90]
export function Stream({ s, censored }: { s: number; censored: boolean }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={`M0 ${WATERLINE}H${WIDE}V${H}H0Z`} fill="url(#nastrond-stream)" />
      {!censored && <path d={`M0 ${WATERLINE}H${WIDE}V${H}H0Z`} fill="url(#nastrond-bloodied)" opacity={[0.25, 0.45, 0.62, 0.78, 0.92][s]} />}
      <g opacity={censored ? 1 : 0.6 + s * 0.1}>
        <Still name={`nastrond-swirls${censored ? 'c' : ''}`} box={RIVER}>
          {SWIRLS.map((d, k) => <path key={k} d={d} fill="none" stroke={censored ? ['#5EA86A', '#3E7A4A', '#2A5A36'][k] : ['#C43A2C', BLOOD.lit, BLOOD.body][k]} strokeWidth={1.4 + k * 1.1} opacity={censored ? 0.4 : 0.8} />)}
        </Still>
      </g>
      <Still name={`nastrond-relics${censored ? 'c' : ''}`} box={RIVER}>
        <path d={RIPPLES} stroke="#9ED8A0" strokeWidth={0.8} opacity={0.5} />
        <path d={RELICS.steel.map((b) => b.blade).join('')} fill="url(#nastrond-steel)" stroke="#0B130F" strokeWidth={0.7} />
        <path d={RELICS.steel.map((b) => b.hilt).join('')} fill="#3A3222" stroke="#0B130F" strokeWidth={0.7} />
        <path d={RELICS.long} fill={BONE.body} stroke="#0B0E09" strokeWidth={0.8} />
        {!censored && <path d={NACKED} fill="url(#nastrond-meat)" stroke={FLESH.deep} strokeWidth={0.8} />}
        {censored ? WRAPPED.map(([at, turn], k) => <Shroud key={k} at={at} turn={turn} k={1.3} />) : <Dead f={AFLOAT} tone="near" k={1.4} />}
        <path d={RELICS.heads.bone} fill={BONE.lit} stroke="#0B0E09" strokeWidth={0.9} />
        <path d={RELICS.heads.lit} fill={BONE.rim} opacity={0.7} />
        <path d={RELICS.heads.dark} fill="#0B0E09" />
        <path d={FOAM} fill="none" stroke={VENOM_LIT} strokeWidth={1} opacity={0.55} />
      </Still>
      {!censored && (
        <g>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 3;-1 -1.6;0 3" dur="3.8s" repeatCount="indefinite" />}
          <Still name="nastrond-sinking" box={RIVER}><Dead f={SINKING} tone="near" k={1.38} /></Still>
        </g>
      )}
    </g>
  )
}

/**
 * Superfície do rio, na frente de tudo: o veneno translúcido sobre os pés (que vadeiam) e, na isca, sobre o corpo
 * submerso; a cada faixa, mais vermelha. Num svg interno: o CSS da derrota desce todo g filho direto do desenho.
 */
export function Surface() {
  const { s } = useContext(Wounded)
  const censored = useContext(Censored)
  const sheet = `M0 ${WATERLINE}H${W}V${H}H0Z`
  return (
    <svg overflow="visible">
      <path d={sheet} fill="url(#nastrond-surface)" clipPath="url(#nastrond-frame)" />
      {!censored && s > 0 && <path d={sheet} fill="url(#nastrond-bloodied)" clipPath="url(#nastrond-frame)" opacity={0.16 + s * 0.09} />}
      <rect x={60} y={WATERLINE} width={310} height={H - WATERLINE} fill="url(#nastrond-path-of-light)" opacity={0.55} />
      <path d={`M0 ${WATERLINE + 0.5}H${W}`} stroke="#A9EFA6" strokeWidth={0.9} opacity={0.5} />
      <path d={`M0 ${WATERLINE + 0.5}H${W}`} stroke="#EFFFDC" strokeWidth={0.7} strokeDasharray="14 30 6 22" opacity={0.55}>
        {!STILL && <animate attributeName="stroke-dashoffset" from="0" to="-72" dur="6s" repeatCount="indefinite" />}
      </path>
    </svg>
  )
}

/** Mão de morto que rompe a água: palma na origem, dedos crispados, em ossos roliços. */
const hand = (x: number, y: number, k: number, lean: number): Spine[] => {
  const p = (a: number, b: number): Pt => [x + (a + b * lean * -0.12) * k, y + b * k]
  const bone = (list: [number, number, number][]): Spine => list.map(([a, b, w]) => [...p(a, b), w * k] as [number, number, number])
  return [
    bone([[0, 16, 2.6], [0.4, 8, 2.3], [0, 0, 3]]),
    bone([[-2.4, 0, 1.3], [-5, -5, 1.1], [-8, -7, 0.9], [-9.4, -4, 0.3]]),
    bone([[-1.4, -1, 1.2], [-3, -8, 1], [-5, -13, 0.9], [-7.6, -12, 0.3]]),
    bone([[0, -1, 1.2], [0, -9, 1], [-1, -15, 0.9], [-3.4, -15.6, 0.3]]),
    bone([[1.4, -1, 1.2], [3, -8, 1], [3.6, -13, 0.8], [1.6, -14.6, 0.3]]),
    bone([[2.6, 1, 1.2], [6, -3, 1], [8, -7, 0.8], [7, -9.4, 0.3]]),
  ]
}
const HANDS = bundle([...hand(70, 328, 1.3, -1), ...hand(468, 330, 1.1, 1.4), ...hand(806, 328, 1.35, 0.4), ...hand(1210, 330, 1.2, -1.6)], 20500, 0.06)
const SNAGS = [[238, 338, 40, -24], [262, 336, 30, 16], [1000, 338, 42, 28]].map(([x, y, len, deg]) => sword([x, y], len, deg, 2.2))

/** Primeiro plano, mais rápido que o chão e quase sem luz. Só na beirada de baixo, para nunca tapar o dragão. */
export function Foreground() {
  const { pace } = useContext(GaitContext)
  return (
    <svg overflow="hidden" width={W} height={H}>
      <Layer speed={pace} factor={1.35} width={WIDE}>
        <Still name="nastrond-front" box={[0, 290, WIDE, 40]}>
          <path d={SNAGS.map((b) => b.blade + b.hilt).join('')} fill="#0A120E" stroke="#020403" strokeWidth={1} />
          <path d={SNAGS.map((b) => b.edge).join('')} fill="#7FAE86" opacity={0.5} />
          <path d={HANDS.body} fill="#0A120E" stroke="#020403" strokeWidth={1} />
          <path d={HANDS.lit} fill="#7FAE86" opacity={0.6} />
        </Still>
      </Layer>
    </svg>
  )
}
