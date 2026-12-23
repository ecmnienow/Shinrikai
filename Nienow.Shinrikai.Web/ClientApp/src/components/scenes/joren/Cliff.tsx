import { noise, samples, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { colonnade, DAY_TONES, prism, TONES, type Drum, type Face } from './basalt'
import { CANOPY } from './Canopy'
import { carpet, frond } from './foliage'
import { FIRE, join, pick, ROCK, soft, WATER, type Joren } from './layout'
import { Logs } from './stones'

/*
 * Os dois paredões de basalto colunar, um de cada lado da queda, em lances que avançam conforme descem: entre um lance e
 * o seguinte sobram os topos de seis lados, com musgo e samambaia. O da direita recebe a lua de frente; o da esquerda
 * fica na sombra dele, e os dois acendem no lado da água, que clareia a noite.
 */
const LEFT_END = 98
const RIGHT_START = 128

// Alto em degraus: grupos de duas ou três colunas na mesma altura e um desencontro dentro do grupo.
const steps = (seed: number, y: number, amp: number, fall: (x: number) => number = () => 0) => (x: number) =>
  y + (noise(Math.floor(x / 27) + seed) - 0.5) * 2 * amp + (noise(Math.round(x * 3) + seed) - 0.5) * amp * 0.7 + fall(x)

// Luz de cada face: o grupo que recua escurece, e no pé do lance ela some, porque o da frente faz sombra ali.
const relief = (x: number, seed: number) => (noise(Math.floor(x / 24) + seed) - 0.5) * 0.13
const shaded = (foot: number, y: number) => 0.22 * Math.max(0, 1 - (foot - y) / 40)
const left = (foot: number, seed: number) => (x: number, face: Face, y: number) =>
  [0.04, 0.2, 0.4][face + 1] + relief(x, seed) + Math.max(0, x / LEFT_END) ** 4 * [0, 0.16, 0.36][face + 1] - shaded(foot, y) - 0.1 * (1 - x / LEFT_END)
const right = (foot: number, seed: number) => (x: number, face: Face, y: number) => {
  const u = (x - RIGHT_START) / 100
  return [0.05, 0.24, 0.52][face + 1] + relief(x, seed) + Math.max(0, 1 - u) ** 5 * [0.38, 0.14, 0][face + 1] + u * [0.04, 0.16, 0.32][face + 1] - shaded(foot, y)
}

const WIDE: Pt = [10, 17]
const TIERS = [
  // Fundo da garganta, atrás da água.
  { span: [80, 144], width: [8, 13], top: () => 34, foot: 264, light: (_: number, face: Face) => [0, 0.1, 0.2][face + 1], seed: 900 },
  { span: [-9, 94], top: steps(11, 30, 6), foot: 142, light: left(142, 1), seed: 1000 },
  { span: [130, 204], top: steps(17, 31, 6, (x) => Math.max(0, x - 192) * 1.4), foot: 148, light: right(148, 2), seed: 2030 },
  { span: [-9, 84], top: steps(23, 104, 17), foot: 216, light: left(216, 3), seed: 3000 },
  { span: [138, 214], top: steps(29, 108, 17, (x) => Math.max(0, x - 196) * 2), foot: 222, light: right(222, 4), seed: 4000 },
  { span: [-9, 78], top: steps(31, 180, 15, (x) => Math.max(0, x - 58) * 0.9), foot: 266, light: left(292, 5), seed: 5000 },
  { span: [142, 230], top: steps(37, 184, 14, (x) => Math.max(0, x - 204) * 1.5 + Math.max(0, 156 - x) * 1.6), foot: 266, light: right(292, 6), seed: 6000 },
  { span: [-9, 42], top: steps(41, 234, 9, (x) => Math.max(0, x - 20) * 0.6), foot: 268, light: left(300, 7), seed: 7000 },
  { span: [184, 243], top: steps(43, 238, 9, (x) => Math.max(0, x - 216) * 0.5), foot: 268, light: right(300, 8), seed: 7400 },
].map((t) => colonnade({ width: WIDE, ...t } as Parameters<typeof colonnade>[0]))
const FIRST_FRONT = 5

// Musgo e samambaias nos topos dos lances, em tufos: o ruído deixa pedra nua entre eles.
const greens = (tops: Drum[], drip: number, seed: number) => {
  const wet = tops.filter((_, k) => noise(seed + k) < 0.58)
  const runs = wet.reduce<Drum[][]>((list, t) => {
    const last = list[list.length - 1]?.slice(-1)[0]
    if (last && Math.abs(last.x + last.w - t.x) < 0.5 && Math.abs(last.y - t.y) < 9) list[list.length - 1].push(t)
    else list.push([t])
    return list
  }, [])
  return {
    moss: join(runs.map((run, k) => carpet(run, drip * pick(seed + k + 30, 0.6, 1.3), seed + k * 17))),
    ferns: wet.flatMap((t, k) => samples(1 + Math.round(noise(seed + k + 60) * 1.6)).map((u, i) => frond([t.x + t.w * (0.15 + u * 0.7), t.y], noise(seed + k * 3 + i + 90) < 0.5 ? -1 : 1, pick(seed + k * 3 + i + 120, 12, 26), seed + k * 5 + i))),
  }
}
const GREENS = TIERS.map(({ tops }, k) => (k < 3 ? null : greens(tops, 8, 8000 + k * 300)))
// Samambaias menores que brotam das rachaduras no meio da parede.
const CREVICE = samples(23).map((u, k) => {
  const x = k % 2 ? 4 + u * 74 : 146 + u * 60
  return frond([x, pick(8900 + k, 58, 236)], noise(8930 + k) < 0.4 ? -1 : 1, pick(8960 + k, 7, 15), 8990 + k)
})

// Umidade nas gretas por onde a água escorre, e o brilho de cada fio.
const SEEPS: Pt[][] = [[[17, 108], [18.4, 130], [16, 160], [17.6, 196]], [[63, 112], [61.6, 136], [64, 168], [62, 208], [63.4, 256]], [[163, 104], [164.6, 138], [162, 170], [164, 216], [163, 254]], [[193, 112], [192, 140], [194.4, 176], [193, 208]]]
const WET = SEEPS.map(soft).join('')
const LOGS = [prism([221, 257], 6, 30, 190, 71), prism([238, 260], 4.4, 16, 172, 83)]
const GREEN = { shade: '#0B130F', base: '#2B4430', mid: '#3A5838', lit: '#5E7F52', rim: '#93B07A', young: '#7C4636' }

const Tier = ({ k, dawn }: { k: number; dawn: boolean }) => {
  const { faces, cracks, edges, chips, gaps } = TIERS[k]
  const green = GREENS[k]
  return (
    <g>
      <path d={faces.join('')} fill={ROCK.dark} stroke={ROCK.dark} strokeWidth={0.7} />
      {faces.map((d, i) => d && <path key={i} d={d} fill={(dawn ? DAY_TONES : TONES)[i]} />)}
      <path d={gaps} fill="#05070C" opacity={0.85} />
      <path d={cracks} fill="none" stroke={ROCK.dark} strokeWidth={0.7} strokeLinejoin="round" opacity={0.75} />
      <path d={chips} fill={ROCK.dark} opacity={0.7} />
      <path d={chips} fill={ROCK.lit} opacity={0.4} transform="translate(0.7 1.6)" />
      <path d={chips} fill={(dawn ? DAY_TONES : TONES)[2]} />
      <path d={edges} fill="none" stroke={dawn ? FIRE.core : ROCK.rim} strokeWidth={0.55} strokeLinecap="round" opacity={0.6} />
      {green && (
        <g>
          <path d={green.moss.body} fill={GREEN.shade} transform="translate(-1 1.6)" opacity={0.8} />
          <path d={green.moss.body} fill={GREEN.base} />
          <path d={green.moss.lit} fill={GREEN.lit} />
          <path d={green.ferns.map((f) => f.pinnae).join('')} fill={GREEN.shade} transform="translate(-1.4 1.4)" opacity={0.7} />
          <path d={green.ferns.map((f) => f.pinnae).join('')} fill={GREEN.mid} />
          <path d={green.ferns.filter((_, i) => i % 2 === 0).map((f) => f.pinnae).join('')} fill={GREEN.lit} />
          {/* As frondes novas da haikomochi-shida nascem cor de cobre. */}
          <path d={green.ferns.filter((_, i) => i % 7 === 3).map((f) => f.pinnae).join('')} fill={GREEN.young} />
          <path d={green.ferns.map((f) => f.rib).join('')} fill="none" stroke={GREEN.rim} strokeWidth={0.35} opacity={0.6} />
        </g>
      )}
    </g>
  )
}

export const CLIFF_DEFS = (
  <>
    <radialGradient id="joren-cliff-glow" gradientUnits="userSpaceOnUse" cx="113" cy="180" r="120" gradientTransform="translate(113 180) scale(0.62 1.3) translate(-113 -180)">
      <stop offset="0" stopColor={WATER.lit} stopOpacity={0.42} />
      <stop offset=".5" stopColor={WATER.lit} stopOpacity={0.14} />
      <stop offset="1" stopColor={WATER.lit} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="joren-cliff-haze">
      <stop offset="0" stopColor="#A9C0D4" stopOpacity={0.42} />
      <stop offset=".5" stopColor="#A9C0D4" stopOpacity={0.18} />
      <stop offset="1" stopColor="#A9C0D4" stopOpacity={0} />
    </radialGradient>
  </>
)

const Walls = ({ dawn }: { dawn: boolean }) => (
  <Still name={`joren-cliff-${dawn}`} box={[0, 0, 262, 270]}>
    {TIERS.slice(0, FIRST_FRONT).map((_, k) => <Tier key={k} k={k} dawn={dawn} />)}
    {CANOPY}
    {TIERS.slice(FIRST_FRONT).map((_, k) => <Tier key={k} k={k + FIRST_FRONT} dawn={dawn} />)}
    <path d={CREVICE.map((f) => f.pinnae).join('')} fill={GREEN.base} />
    <path d={CREVICE.filter((_, k) => k % 2 === 0).map((f) => f.pinnae).join('')} fill={GREEN.lit} opacity={0.8} />
    <path d={WET} fill="none" stroke="#070A12" strokeWidth={4} strokeLinecap="round" opacity={0.4} />
    <path d={WET} fill="none" stroke={WATER.foam} strokeWidth={0.5} strokeLinecap="round" strokeDasharray="30 5 12 3 46 9" opacity={0.42} />
    <Logs list={LOGS} />
    <rect width={262} height={270} fill="url(#joren-cliff-glow)" />
    <ellipse cx={104} cy={262} rx={146} ry={58} fill="url(#joren-cliff-haze)" />
  </Still>
)

export const Cliff = ({ dawn }: Joren) => (
  <g>
    <Walls dawn={false} />
    {dawn && <g className="joren-dawn"><Walls dawn /></g>}
  </g>
)
