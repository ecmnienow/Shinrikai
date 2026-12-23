import { Fragment } from 'react'
import { blob, noise, num, samples, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { colonnade, TONES, type Face } from './basalt'
import { MAPLE_BOUGH } from './Canopy'
import { carpet } from './foliage'
import { join, MOSS, pick, poly, ROCK, WATER, type Joren } from './layout'
import { Stones } from './stones'

/*
 * A queda de Jōren (25 m): sai apertada entre as pedras da boca, dobra por cima das saliências dos dois paredões e abre
 * num véu. Por baixo fica a seda parada, cheia no meio e rala nas bordas, onde se vê a rocha; por cima correm as levas de
 * água, cada gota comprida com a cabeça para baixo. No alto elas vão mais devagar que embaixo, como quem cai.
 */
const [TOP, FOOT] = [30, 262]
const drop = (y: number) => Math.max(0, (y - TOP) / (FOOT - TOP)) ** 0.8
const middle = (y: number) => 109 + drop(y) * 3
const half = (y: number) => 17 + drop(y) * 10
// Ponto do véu: u de -1 (borda esquerda) a 1, com a ondulação de cada fio.
const flow = (u: number, y: number, seed: number): Pt => [middle(y) + u * half(y) + Math.sin(y / 27 + seed) * 0.9, y]

/** Fita de água de y0 a y1, com meia largura w no miolo e as pontas finas. */
const ribbon = (u: number, w: number, y0: number, y1: number, seed: number) => {
  const rows = samples(12).map((t): [Pt, number] => [flow(u, y0 + t * (y1 - y0), seed), w * Math.sin(Math.PI * (0.06 + t * 0.88)) ** 0.6 * pick(seed + t * 12, 0.7, 1.2)])
  return poly([...rows.map(([[x, y], r]): Pt => [x - r, y]), ...rows.reverse().map(([[x, y], r]): Pt => [x + r, y])])
}
const silk = (n: number, seed: number, w: [number, number], spread: number) => Array.from({ length: n }, (_, k) => {
  const y0 = noise(seed + k) < 0.5 ? TOP : pick(seed + k + 40, TOP, 150)
  return ribbon((noise(seed + k + 80) * 2 - 1) * spread, pick(seed + k + 120, ...w), y0, Math.min(FOOT, y0 + pick(seed + k + 160, 80, 240)), seed + k)
}).join('')
const veil = (k: number) => {
  const side = (s: number) => samples(24).map((t, i) => flow(s * k * pick(500 + i + s * 40, 0.94, 1.05), TOP + 4 + t * (FOOT - TOP - 4), s))
  return poly([...side(-1), ...side(1).reverse()])
}
const DARK = silk(13, 1100, [0.8, 2.2], 0.8)
const PALE = silk(16, 1400, [0.8, 2.4], 0.72)
const WHITE = silk(20, 1700, [0.35, 1], 0.86)
// Fios soltos das bordas, com a rocha aparecendo entre eles.
const FRAY = Array.from({ length: 16 }, (_, k) => ribbon((k % 2 ? 1 : -1) * pick(2000 + k, 0.84, 1.16), pick(2020 + k, 0.25, 0.7), pick(2040 + k, TOP + 4, 150), pick(2060 + k, 170, FOOT), 2080 + k)).join('')

/** Gota comprida: a cauda some para cima e a cabeça, mais larga, cai na frente. */
const comet = (x: number, y: number, w: number, len: number) =>
  `M${num(x)} ${num(y)}C${num(x + w * 0.2)} ${num(y + len * 0.45)} ${num(x + w)} ${num(y + len * 0.62)} ${num(x + w * 0.62)} ${num(y + len * 0.86)}Q${num(x + w * 0.3)} ${num(y + len)} ${num(x)} ${num(y + len * 1.06)}Q${num(x - w * 0.3)} ${num(y + len)} ${num(x - w * 0.62)} ${num(y + len * 0.86)}C${num(x - w)} ${num(y + len * 0.62)} ${num(x - w * 0.2)} ${num(y + len * 0.45)} ${num(x)} ${num(y)}Z`
// Levas: a água cai em pulsos, com o meio à frente e as pontas atrasadas. Repete a cada period, para o laço não emendar.
const waves = (y0: number, y1: number, period: number, n: number, w: number, len: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const [u, y] = [pick(seed + k, -0.8, 0.8), ((k + noise(seed + k + 30)) / n) * period]
  return Array.from({ length: 5 }, (_, i) => {
    const lag = (i - 2) * pick(seed + k * 7 + i, 0.08, 0.17)
    const size = pick(seed + k * 7 + i + 200, 0.6, 1.3)
    const from = y - Math.abs(lag) * 90 + noise(seed + k * 7 + i + 400) * 10
    return Array.from({ length: Math.ceil((y1 - y0) / period) + 2 }, (_, copy) => comet(middle(y0) + (u + lag) * half((y0 + y1) / 2), y0 + from + (copy - 1.4) * period, w * size, len * size)).join('')
  }).join('')
}).join('')
type Fall = { d: string; fill: string; o: number; period: number; dur: number; part: 'high' | 'low' }
const RUNS: Fall[] = [
  { d: waves(TOP, 150, 60, 6, 1.5, 34, 3000), fill: WATER.lit, o: 0.4, period: 60, dur: 0.95, part: 'high' },
  { d: waves(TOP, 150, 60, 7, 0.8, 24, 3300), fill: '#FFFFFF', o: 0.75, period: 60, dur: 0.8, part: 'high' },
  { d: waves(80, FOOT, 110, 6, 2.4, 62, 3600), fill: '#9CC2D4', o: 0.34, period: 110, dur: 1.05, part: 'low' },
  { d: waves(80, FOOT, 110, 8, 1.3, 46, 3900), fill: '#FFFFFF', o: 0.6, period: 110, dur: 0.85, part: 'low' },
  { d: waves(80, FOOT, 110, 9, 0.6, 30, 4200), fill: '#FFFFFF', o: 0.85, period: 110, dur: 0.68, part: 'low' },
]

// Colunas dos dois paredões que avançam na frente do véu, em pé até o poço: x inicial e final e a altura da de fora.
const PILLARS: [number, number, number][] = [[64, 87, 132], [138, 160, 172]]
const ROCKS = PILLARS.map(([a, b, y], k) => colonnade({ span: [a, b - 4], width: [9, 12], top: (x) => y + (k ? 154 - x : x - 70) * 1.1 + (noise(Math.round(x * 5) + k) - 0.5) * 5, foot: FOOT, light: (_, face: Face, h) => [k ? 0.2 : 0.05, 0.24, k ? 0.5 : 0.62][face + 1] - 0.16 * Math.max(0, (h - 210) / 50), seed: 4500 + k * 90 }))
const CAPS = join(ROCKS.map(({ tops }, k) => carpet(k ? tops.slice(-1) : tops.slice(0, 1), 7, 4800 + k * 20)))
// Só a coluna de dentro apanha água: ela brilha na quina do topo, salta em gotas e desce pela frente em fios.
const WET = ROCKS.map(({ tops }, k) => (k ? tops[0] : tops[tops.length - 1]))
const FILM = WET.map(({ x, w, y }, k) => samples(11).map((u, i) => comet(x + u * w, y + pick(5160 + k * 12 + i, -2, 40), pick(5100 + k * 12 + i, 0.25, 0.9), pick(5130 + k * 12 + i, 30, 76))).join('')).join('')
const RIM = WET.map(({ x, w, y }) => `M${num(x)} ${num(y)}Q${num(x + w * 0.24)} ${num(y + 1.6)} ${num(x + w * 0.4)} ${num(y + 1.6)}H${num(x + w * 0.7)}L${num(x + w)} ${num(y)}`).join('')

const spray = (n: number, seed: number) => WET.map(({ x, w, y }) => Array.from({ length: n }, (_, k) => `M${num(pick(seed + k + x, x - 3, x + w + 3))} ${num(y - noise(seed + k + w) * 7)}h.01`).join('')).join('')

export const FALLS_DEFS = (
  <>
    {/* A lua vem da direita: o véu é cheio e claro do meio para lá, azul do outro lado e some nas duas bordas. */}
    <linearGradient id="joren-falls-body">
      <stop offset="0" stopColor="#5C8298" stopOpacity={0} />
      <stop offset=".16" stopColor="#6E97AC" stopOpacity={0.7} />
      <stop offset=".42" stopColor="#B4D2DF" stopOpacity={0.94} />
      <stop offset=".66" stopColor="#F2FAFD" stopOpacity={0.98} />
      <stop offset=".86" stopColor="#C2DCE6" stopOpacity={0.8} />
      <stop offset="1" stopColor="#A6C6D4" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="joren-falls-lip" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={WATER.mid} />
      <stop offset=".6" stopColor="#8FBECB" />
      <stop offset="1" stopColor={WATER.foam} />
    </linearGradient>
    {/* As levas de cima se desmancham enquanto as de baixo aparecem, sem emenda no véu. */}
    {([['high', [[0, 0], [0.04, 1], [0.3, 1], [0.48, 0]]], ['low', [[0.24, 0], [0.46, 1], [1, 1]]]] as const).map(([id, stops]) => (
      <Fragment key={id}>
        <linearGradient id={`joren-falls-fade-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1={TOP} x2="0" y2={FOOT}>
          {stops.map(([at, o]) => <stop key={at} offset={at} stopColor="#fff" stopOpacity={o} />)}
        </linearGradient>
        <mask id={`joren-falls-${id}`} maskUnits="userSpaceOnUse" x={76} y={TOP} width={72} height={FOOT - TOP}><path d={veil(1.04)} fill={`url(#joren-falls-fade-${id})`} /></mask>
      </Fragment>
    ))}
  </>
)

const Run = ({ d, fill, o, period, dur }: Fall) => (
  <path d={d} fill={fill} opacity={o}>
    {!STILL && <animateTransform attributeName="transform" type="translate" from="0 0" to={`0 ${period}`} dur={`${dur}s`} repeatCount="indefinite" />}
  </path>
)

export const Falls = ({ dawn }: Joren) => (
  <g>
    <Still name={`joren-falls-${dawn}`} box={[76, 18, 72, 248]}>
      <path d={veil(1.06)} fill="url(#joren-falls-body)" />
      <path d={DARK} fill="#4F7A90" opacity={0.34} />
      <path d={PALE} fill="#E4F2F7" opacity={0.4} />
      <path d={WHITE} fill="#FFFFFF" opacity={0.55} />
      <path d={FRAY} fill={WATER.foam} opacity={0.6} />
    </Still>
    {(['high', 'low'] as const).map((part) => (
      <g key={part} mask={`url(#joren-falls-${part})`}>{RUNS.filter((run) => run.part === part).map((run) => <Run key={run.dur} {...run} />)}</g>
    ))}

    {ROCKS.map(({ faces, cracks, edges, gaps }, k) => (
      <g key={k}>
        <path d={faces.join('')} fill={ROCK.dark} stroke={ROCK.dark} strokeWidth={0.7} />
        {faces.map((d, i) => d && <path key={i} d={d} fill={TONES[i]} />)}
        <path d={gaps} fill="#05070C" />
        <path d={cracks} fill="none" stroke={ROCK.dark} strokeWidth={0.6} />
        <path d={edges} fill="none" stroke={ROCK.rim} strokeWidth={0.6} opacity={0.7} />
      </g>
    ))}
    <path d={CAPS.body} fill="#2B4430" />
    <path d={CAPS.lit} fill={MOSS.lit} opacity={0.7} />
    <path d={FILM} fill={WATER.foam} opacity={0.4} />
    <path d={RIM} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" opacity={0.75} />
    {[0, 1].map((k) => (
      <path key={k} d={spray(9, 5500 + k * 40)} stroke="#FFFFFF" strokeWidth={0.9 - k * 0.3} strokeLinecap="round" opacity={0.6}>
        {!STILL && <animateTransform attributeName="transform" type="translate" values="0 2;-1 -4;1 9" dur={`${0.9 + k * 0.5}s`} repeatCount="indefinite" />}
        {!STILL && <animate attributeName="opacity" values="0;0.9;0" dur={`${0.9 + k * 0.5}s`} repeatCount="indefinite" />}
      </path>
    ))}

    {/* A boca, vista de baixo: só a dobra da água entre as pedras, já virando espuma. */}
    <path d="M91 36.6C91.6 32 96 30.4 101 30.8C106 29.6 116 29.4 122 30.8C125.6 31.6 127.4 33.6 127.8 36.4C124 35.2 120 35.8 116 35.2C111 36.6 105 35.4 100 35.8C96 35.6 93 35.8 91 36.6Z" fill="url(#joren-falls-lip)" />
    <path d={[92, 97, 103, 114, 119.6, 126].map((x, k) => comet(x, 32, 1.3, 14 + noise(5400 + k) * 10)).join('') + blob([109.4, 35.2], 17.4, 1.1, 5420, 0.7)} fill="#FFFFFF" opacity={0.7} />
    <Stones wet={false} list={[[83, 34.4, 6.4, 6, 31], [135, 35, 6.6, 7, 47], [109, 33, 3.6, 3.4, 59, false]]} />
    {MAPLE_BOUGH}
  </g>
)
