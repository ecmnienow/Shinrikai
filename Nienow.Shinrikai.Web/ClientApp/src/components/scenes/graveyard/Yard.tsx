import { blob, noise, num, samples } from '../../battle/art'
import { crest, line, pick, poly, ridge, tufts, WIDE, YARD } from './layout'
import { BellGrave, Hearse, Reaper, Wreath } from './Relics'
import { Angel, CelticCross, Mausoleum, TableTomb, Tomb, WoodenGrave, type Stone } from './Tombs'

/*
 * O pátio do cemitério, em duas telas de largura: o chão que o luar risca, o caminho de lajes que passa entre os
 * túmulos, a grade de ferro com o portão, a cova aberta com a pá e o caixão, a poça que reflete a lua e as fileiras de
 * pedras, das de trás para as da frente.
 */

const BACK_STONES: Stone[] = [
  { x: 150, y: 277, h: 22, kind: 'round', lean: -4 },
  { x: 176, y: 279, h: 26, kind: 'cross', lean: 3 },
  { x: 246, y: 276, h: 20, kind: 'gothic', lean: 5 },
  { x: 274, y: 278, h: 24, kind: 'shoulder', lean: -3 },
  { x: 402, y: 277, h: 21, kind: 'broken', lean: 4 },
  { x: 428, y: 278, h: 26, kind: 'gothic', lean: -6 },
  { x: 572, y: 278, h: 23, kind: 'round', lean: 7 },
  { x: 930, y: 276, h: 24, kind: 'cross', lean: -7 },
  { x: 1132, y: 277, h: 25, kind: 'gothic', lean: -2 },
  { x: 1300, y: 278, h: 24, kind: 'broken', lean: -5 },
]
const FRONT_STONES: Stone[] = [
  { x: 34, y: 292, h: 36, kind: 'shoulder', lean: -5, emblem: 'skull' },
  { x: 142, y: 294, h: 33, kind: 'broken', lean: 7 },
  { x: 296, y: 293, h: 40, kind: 'gothic', lean: 3, emblem: 'eye' },
  { x: 346, y: 290, h: 40, kind: 'column', w: 12 },
  { x: 452, y: 291, h: 66, kind: 'obelisk', lean: -2, w: 14, emblem: 'ivy' },
  { x: 548, y: 294, h: 34, kind: 'round', lean: -8, emblem: 'glass' },
  { x: 716, y: 292, h: 38, kind: 'shoulder', lean: 5, emblem: 'glass' },
  { x: 1110, y: 293, h: 36, kind: 'gothic', lean: -4, emblem: 'cross' },
  { x: 1226, y: 293, h: 46, kind: 'cross', lean: -5, w: 13 },
  { x: 1270, y: 294, h: 34, kind: 'round', lean: 6, emblem: 'ivy' },
  { x: 1312, y: 291, h: 34, kind: 'shoulder', lean: -3, emblem: 'eye' },
]

// Lança da grade: a barra e a ponta, algumas tortas, outras arrancadas.
const pickets = (x0: number, x1: number, y: number, h: number, seed: number) =>
  samples(Math.round((x1 - x0) / 6.5)).slice(1, -1).map((u, k) => {
    if (noise(seed + k) < 0.12) return ''
    const x = x0 + u * (x1 - x0)
    const tilt = noise(seed + k + 40) < 0.2 ? pick(seed + k + 80, -5, 5) : 0
    return `M${num(x)} ${y}L${num(x + tilt)} ${num(y - h)}l-1.3 -1.4l1.3 -3.6l1.3 3.6l-1.3 1.4`
  }).join('')
const FENCE: [number, number][] = [[604, 664], [668, 742], [822, 862], [866, 912]]
const POSTS = [602, 666, 742, 822, 864, 914]
const PICKETS = FENCE.map(([a, b], k) => pickets(a, b, 282, 27, 60 + k * 20)).join('')
const RAILS = FENCE.map(([a, b], k) => `M${a} ${276 + (k % 2)}Q${(a + b) / 2} ${278 + k % 3} ${b} 276M${a} ${259 - (k % 2)}Q${(a + b) / 2} ${261 - (k % 2) * 3} ${b} 260`).join('')
const SCROLLS = FENCE.map(([a, b]) => samples(Math.round((b - a) / 13)).slice(1, -1).map((u) => `M${num(a + u * (b - a))} 268a2.6 2.6 0 1 1 .1 0`).join('')).join('')
// Portão entre os pilares: uma folha fechada e a outra caída, com o arco de volutas por cima.
const GATE_LEAF = `${samples(6).slice(1, -1).map((u) => `M${num(750 + u * 32)} 283V${num(250 - Math.sin(u * Math.PI * 0.5) * 9)}`).join('')}M750 283H781V242Q764 244 750 251ZM750 266H781M750 262H781`
const FALLEN_LEAF = `${samples(6).slice(1, -1).map((u) => `M${num(784 + u * 22)} ${num(284 - u * 6)}L${num(796 + u * 22)} ${num(252 - u * 2)}`).join('')}M784 284L806 278L818 250L796 252ZM789 270L811 265`
const GATE_ARCH = 'M746 246C754 226 804 226 818 246M750 246C760 232 798 232 814 246M782 231V220M778 224H786M766 236a3.4 3.4 0 1 1 5 -2.4M798 236a3.4 3.4 0 1 0 -5 -2.4M782 231a3 3 0 1 1 .1 0'

const post = (x: number, big: boolean) => {
  const [w, top] = big ? [5, 240] : [3.4, 251]
  return (
    <g key={x}>
      <path d={`M${x - w} 285V${top}H${x + w}V285Z`} fill="url(#graveyard-column)" />
      <path d={samples(big ? 6 : 5).slice(1, -1).map((u, k) => `M${x - w} ${num(top + u * (285 - top))}h${w * 2}M${x + (k % 2 ? 1 : -1)} ${num(top + u * (285 - top))}v5`).join('')} stroke="#101A14" strokeWidth={0.5} opacity={0.7} />
      <path d={`M${x - w - 1.4} ${top}H${x + w + 1.4}V${top - 3}H${x - w - 1.4}Z`} fill="#4C6353" />
      <circle cx={x} cy={top - 3 - w * 0.8} r={w * 0.86} fill="#4C6353" />
      <path d={`M${x - w - 1.4} ${top - 3}H${x + w}M${num(x - w * 0.8)} ${num(top - 3 - w)}A${w * 0.86} ${w * 0.86} 0 0 1 ${x} ${num(top - 3 - w * 1.66)}M${x - w} ${top}V284`} fill="none" stroke="#B4CDB0" strokeWidth={0.7} opacity={0.8} />
    </g>
  )
}

const FENCE_ART = (
  <g fill="none" strokeLinecap="round">
    <g stroke={YARD.iron} strokeWidth={1.7}>
      <path d={PICKETS} fill={YARD.iron} />
      <path d={RAILS} />
      <path d={SCROLLS + GATE_ARCH} strokeWidth={1.1} />
      <path d={GATE_LEAF} strokeWidth={1.3} />
      <path d={FALLEN_LEAF} strokeWidth={1.3} />
    </g>
    <g stroke="#7E9B82" strokeWidth={0.45} opacity={0.75} transform="translate(-0.7 -0.3)">
      <path d={PICKETS} />
      <path d={RAILS + GATE_ARCH} />
      <path d={GATE_LEAF} />
    </g>
    {POSTS.map((x) => post(x, x === 742 || x === 822))}
  </g>
)

// Lajes do caminho: quadriláteros tortos que serpenteiam entre os túmulos, com o luar na aresta de cima.
const FLAGS = Array.from({ length: 74 }, (_, k): [number, number][] => {
  const x = 14 + k * 18.1
  const y = 298 + Math.sin(k * 0.42) * 2.6 + (noise(k + 20) - 0.5) * 2
  const w = pick(k + 60, 5.4, 8.4)
  return [[x - w, y + 1.4], [x - w * 0.7, y - 1.5], [x + w * 0.8, y - 1.7], [x + w, y + 1.1], [x + w * 0.5, y + 2.2], [x - w * 0.6, y + 2.3]]
}).filter((_, k) => noise(k + 100) > 0.14)
// Ondulações do terreno que pegam o luar.
const SWELLS = Array.from({ length: 30 }, (_, k) => {
  const x = 20 + noise(k + 210) * (WIDE - 130)
  const y = 270 + noise(k + 250) * 34
  const w = pick(k + 290, 30, 84)
  return `M${num(x)} ${num(y)}Q${num(x + w * 0.4)} ${num(y - pick(k + 330, 2, 5))} ${num(x + w)} ${num(y + 0.6)}Q${num(x + w * 0.5)} ${num(y - 0.6)} ${num(x)} ${num(y)}Z`
}).join('')
const LITTER = Array.from({ length: 120 }, (_, k) => `M${num(12 + noise(k + 400) * (WIDE - 24))} ${num(270 + noise(k + 540) * 36)}l${num(pick(k + 660, 1, 2.6))} ${num((noise(k + 780) - 0.5) * 1.6)}`).join('')

/** Poça da chuva: o céu claro refletido, o risco da lua e as folhas que boiam. */
const Puddle = ({ x, y, rx }: { x: number; y: number; rx: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={blob([0, 0], rx + 2, rx * 0.13 + 1.2, x, 0.4)} fill="#060A08" />
    <path d={blob([0, 0], rx, rx * 0.13, x, 0.4)} fill="url(#graveyard-puddle)" />
    <path d={`M${num(-rx * 0.6)} -1h${num(rx * 0.5)}M${num(-rx * 0.4)} 0.6h${num(rx * 0.34)}M${num(rx * 0.1)} -0.4h${num(rx * 0.4)}M${num(-rx * 0.1)} 1.8h${num(rx * 0.5)}`} stroke="#E6F6D8" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
    <path d={`M${num(rx * 0.3)} 1.4l3 -1.4l2.4 1l-2.6 1.2ZM${num(-rx * 0.7)} 1.6l2 -1l2 .8l-2 .9Z`} fill="#1A2119" />
  </g>
)

/** Cova aberta: o buraco com a parede de terra acesa, o monte, a pá cravada e o caixão com a tampa arrombada. */
const OpenGrave = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-34 -3C-24 -20 -10 -25 2 -21C14 -23 24 -12 30 -3Z" transform="translate(-26 -4)" fill="#1C271E" />
    <path d="M-34 -3C-24 -20 -10 -25 2 -21C0 -16 -10 -12 -14 -3Z" transform="translate(-26 -4)" fill="#3C5040" opacity={0.7} />
    <path d={Array.from({ length: 16 }, (_, k) => `M${num(-52 + noise(k + 20) * 48)} ${num(-8 - noise(k + 50) * 11)}h.01`).join('')} stroke="#5E7A60" strokeWidth={1.7} strokeLinecap="round" opacity={0.6} />
    <path d="M-34 -4H30L42 5H-30Z" fill="#020403" />
    <path d="M-34 -4H30L31.4 -2.8H-33.4Z" fill="#37483A" />
    <path d="M30 -4L42 5L40 5L28.6 -3Z" fill="#2A382D" />
    {/* Pá cravada no monte. */}
    <path d="M-44 -12L-52 -44" stroke="#4A4634" strokeWidth={1.7} strokeLinecap="round" />
    <path d="M-44.6 -12L-52.6 -44" stroke="#A8A27E" strokeWidth={0.5} />
    <path d="M-55 -45.4L-49.4 -43.6L-50 -41.8L-55.6 -43.6Z" fill="#4A4634" />
    <path d="M-48 -15L-41.4 -16.6L-39.6 -8L-43 -5L-46 -7.6Z" fill="#4B5C50" stroke="#93AC94" strokeWidth={0.5} />
    {/* Caixão atravessado na borda, com a tampa solta. */}
    <g transform="translate(58 -1)">
      <path d="M-22 4L-26 -4L-14 -10H22L28 -3L20 5Z" fill="#14130D" />
      <path d="M-26 -4L-14 -10H22L28 -3L16 2H-20Z" fill="#050504" />
      <path d="M-22 4L-26 -4L-20 2H16L20 5Z" fill="#2B281B" />
      <path d="M-26 -4L-14 -10H22" fill="none" stroke="#8E8B69" strokeWidth={0.7} />
      <path d="M-20 -13L-10 -21L28 -17L36 -9L26 -5L-14 -8Z" fill="#2F2C1E" />
      <path d="M-20 -13L-10 -21L28 -17L36 -9" fill="none" stroke="#A09C78" strokeWidth={0.8} />
      <path d="M-14 -11.6L30 -8.4M-9 -18L30 -13.6M4 -17.2L0 -9.4M-3 -14.4L9 -13.2" stroke="#12110A" strokeWidth={0.6} />
      {/* Mão de ossos que ficou de fora. */}
      <path d="M-16 -3L-24 -1M-24 -1l-5 -.4M-24 -1l-5.4 1.4M-24 -1l-4.6 3M-24 -1l-2.4 3.6" stroke="#9C9A80" strokeWidth={1.1} strokeLinecap="round" />
    </g>
  </g>
)

const GROUND_ART = (
  <g>
    <path d={ridge(264, 5, 85, 300, WIDE)} fill="url(#graveyard-yard)" />
    <path d={crest(264, 5, 85, 300, WIDE)} fill="none" stroke="#5E7D64" strokeWidth={0.8} opacity={0.7} />
    <path d={tufts(8, WIDE - 8, 266, 120, 7, 130)} fill="none" stroke="#1A2A1D" strokeWidth={0.9} strokeLinecap="round" />
    <path d={SWELLS} fill="#5C7A60" opacity={0.26} />
  </g>
)
const YARD_FRONT = (
  <g>
    <path d={LITTER} stroke="#5A7159" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
    <Puddle x={236} y={289} rx={26} />
    <Puddle x={1050} y={296} rx={38} />
    <path d={FLAGS.map(poly).join('')} fill="#223029" />
    <path d={FLAGS.map((f) => line(f.slice(0, 4))).join('')} fill="none" stroke="#7E9A80" strokeWidth={0.5} opacity={0.6} />
    <OpenGrave x={826} y={294} />
    <Hearse x={1172} y={289} />
    <Reaper x={944} y={291} />
    {FRONT_STONES.map((stone) => <Tomb key={stone.x} {...stone} />)}
    <CelticCross x={204} y={292} lean={-3} />
    <WoodenGrave x={78} y={294} lean={-9} />
    <WoodenGrave x={494} y={293} lean={7} />
    <Angel x={632} y={290} />
    <Wreath x={622} y={286} r={4.2} />
    <Wreath x={1106} y={287} r={3.8} />
    <Wreath x={36} y={286} r={3.6} />
    <path d={tufts(10, WIDE - 14, 303, 96, 8, 170)} fill="none" stroke="#24331F" strokeWidth={0.9} strokeLinecap="round" />
  </g>
)

/** O chão e a grade ficam atrás das árvores; Yard, na frente delas. */
export const YARD_BACK = (
  <g>
    {GROUND_ART}
    {FENCE_ART}
    {BACK_STONES.map((stone) => <Tomb key={stone.x} {...stone} />)}
  </g>
)
export const Yard = ({ s }: { s: number }) => (
  <g>
    <Mausoleum x={1010} y={284} s={s} />
    <TableTomb x={392} y={293} s={s} />
    {YARD_FRONT}
    <BellGrave x={588} y={295} ringing={s > 1} />
  </g>
)

export const YARD_DEFS = (
  <>
    <linearGradient id="graveyard-yard" gradientUnits="userSpaceOnUse" x1="0" y1="258" x2="0" y2="312">
      <stop offset="0" stopColor="#2A3E30" />
      <stop offset=".35" stopColor="#18241C" />
      <stop offset="1" stopColor={YARD.ground} />
    </linearGradient>
    <linearGradient id="graveyard-puddle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#9DBF9A" />
      <stop offset=".5" stopColor="#54745D" />
      <stop offset="1" stopColor="#24382C" />
    </linearGradient>
  </>
)
