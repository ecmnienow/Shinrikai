import { blob, noise, num, pt, STILL, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { Still } from '../Still'
import { oozes, scatter } from './layout'

/*
 * O que vive de carniça na margem: o fungo que sangra (Hydnellum peckii, que existe: chora gotas vermelhas pelos poros), os
 * ratos, as moscas e as larvas. Na versão censurada o fungo chora âmbar e só ficam os ratos.
 */
const INK = '#0B0E09'
/** Fungo: o chapéu ondulado, os dentes por baixo, o pé, e onde as gotas brotam. */
const cap = ([x, y]: Pt, r: number, seed: number) => {
  const w = (k: number) => (noise(seed + k) - 0.5) * r * 0.4
  const top = `M${num(x - r)} ${num(y)}C${num(x - r * 1.05)} ${num(y - r * 0.4 + w(1))} ${num(x - r * 0.55)} ${num(y - r * 0.66 + w(2))} ${num(x + w(5))} ${num(y - r * 0.44 + w(3))}S${num(x + r * 1.05)} ${num(y - r * 0.44 + w(4))} ${num(x + r)} ${num(y)}`
  return {
    top: `${top}C${num(x + r * 0.5)} ${num(y + r * 0.22)} ${num(x - r * 0.5)} ${num(y + r * 0.24)} ${num(x - r)} ${num(y)}Z`,
    rim: top,
    stem: `M${num(x - r * 0.26)} ${num(y)}C${num(x - r * 0.2)} ${num(y + r * 0.5)} ${num(x - r * 0.34)} ${num(y + r * 0.8)} ${num(x - r * 0.4)} ${num(y + r)}H${num(x + r * 0.4)}C${num(x + r * 0.3)} ${num(y + r * 0.8)} ${num(x + r * 0.2)} ${num(y + r * 0.5)} ${num(x + r * 0.26)} ${num(y)}Z`,
    teeth: Array.from({ length: 9 }, (_, k) => { const u = (k / 8 - 0.5) * 1.7; return `M${num(x + u * r - 0.7)} ${num(y + r * 0.08)}l0.7 ${num(r * (0.22 + noise(seed + k + 9) * 0.2))}l0.7 ${num(-r * 0.2)}Z` }).join(''),
    beads: Array.from({ length: 7 }, (_, k): [Pt, number] => [[x + (noise(seed + k + 20) - 0.5) * r * 1.5, y - r * (0.08 + noise(seed + k + 30) * 0.28)], r * pick(seed + k + 40, 0.06, 0.13)]),
  }
}
// Tufos de fungo pela margem: centro, tamanho e quantos.
const CLUSTERS: [number, number, number, number][] = [[212, 288, 9, 3], [556, 289, 10, 4], [668, 288, 8, 3], [946, 289, 10, 4], [1174, 288, 8, 3], [1316, 289, 9, 3], [1500, 290, 9, 3]]
const CAPS = CLUSTERS.flatMap(([x, y, r, n], c) => Array.from({ length: n }, (_, k) => {
  const size = r * (1 - k * 0.2)
  return cap([x + (k % 2 ? 1 : -1) * k * r * 0.72, y - size + k * 1.6 + 2], size, 25500 + c * 60 + k * 11)
}))
const all = (key: 'top' | 'rim' | 'stem' | 'teeth') => CAPS.map((c) => c[key]).join('')
const BEADS = CAPS.flatMap((c) => c.beads)
const bead = (k: number, dx = 0, dy = 0) => BEADS.map(([[x, y], r]) => `M${num(x - r * k + dx * r)} ${num(y + dy * r)}a${num(r * k)} ${num(r * k)} 0 1 0 ${num(r * 2 * k)} 0a${num(r * k)} ${num(r * k)} 0 1 0 ${num(-r * 2 * k)} 0Z`).join('')

export const FUNGUS_DEFS = (
  <linearGradient id="nastrond-fungus" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor="#B58A74" />
    <stop offset=".5" stopColor="#7A4A3E" />
    <stop offset="1" stopColor="#3A1C1A" />
  </linearGradient>
)

/** Os fungos parados na margem (vão na imagem do chão). */
export const Fungi = ({ gore }: { gore: boolean }) => (
  <g strokeLinejoin="round">
    <path d={all('stem')} fill="#6E4C42" stroke={INK} strokeWidth={0.8} />
    <path d={all('teeth')} fill="#5A3A34" stroke={INK} strokeWidth={0.4} />
    <path d={all('top')} fill="url(#nastrond-fungus)" stroke={INK} strokeWidth={0.9} />
    <path d={all('rim')} fill="none" stroke="#E9CDB4" strokeWidth={0.6} opacity={0.6} transform="translate(0.4 0.9)" />
    <path d={bead(1)} fill={gore ? '#A8141A' : '#C07A1E'} stroke={gore ? '#4A0608' : '#5A3208'} strokeWidth={0.4} />
    <path d={bead(0.35, -0.3, -0.3)} fill="#FFE4D8" />
    <path d={oozes(BEADS.filter((_, k) => k % 6 === 0).map(([p]) => p), 9, 0.7, 25900)} fill={gore ? '#A8141A' : '#C07A1E'} />
  </g>
)

// Rato de perfil para a esquerda, com a cauda atrás; o segundo, sentado, roendo.
const RAT = 'M-9 -1.6C-8 -4 -5.6 -5.2 -3.6 -5.4C-3.4 -7.4 -0.8 -7.6 -0.8 -5.4C2 -6.8 7 -6.6 9.4 -3.4C10.4 -2 10.2 -0.6 9.4 0H5.4L4 -1L1.6 0H-2.4L-3 -1C-5 -0.6 -7.4 -0.8 -9 -1.6Z'
const TAIL = 'M9.4 -1C13 0.6 15 -2.4 18.6 -1.4S23 0.6 25 -0.8'
const NIBBLER = 'M-6.4 -7.4C-5 -10 -2.8 -10.8 -1 -10.6C-0.4 -12.8 2 -12.4 1.8 -10C5 -8.4 7.4 -4.6 6.8 0H-1.4C-0.6 -1.4 -1 -2.4 -1.8 -3.4L-4 -4C-3.8 -5 -3.6 -5.4 -3.4 -5.8Z'
const rat = (fill: string, shape: string, tail: string) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    <path d={tail} fill="none" stroke={INK} strokeWidth={1.8} />
    <path d={tail} fill="none" stroke="#A9786C" strokeWidth={0.9} />
    <path d={shape} fill={fill} stroke={INK} strokeWidth={0.7} />
  </g>
)
const SITTING: [Pt, boolean, number][] = [[[366, 291], false, 1.1], [[538, 291], true, 1.05], [[964, 291], false, 1.1], [[1168, 292], true, 1], [[1420, 292], true, 1.1]]
export const Rats = () => (
  <g>
    {SITTING.map(([p, flip, k], i) => (
      <g key={i} transform={`translate(${pt(p)}) scale(${flip ? -k : k} ${k})`}>
        {rat('#2E332C', NIBBLER, 'M6.6 -1C10 0.4 12 -1.6 15 -0.8')}
        <path d="M-0.6 -10.2C2.6 -9 5.4 -6 6 -2" fill="none" stroke="#8FA08A" strokeWidth={0.6} opacity={0.7} />
        <circle cx={-3.4} cy={-8.4} r={0.6} fill="#E24A3A" />
      </g>
    ))}
  </g>
)

// Os que correm: trajetos de ida e volta, com pausas.
const RUNS: [Pt, number, number, number][] = [[[330, 294], 60, 7, 1], [[620, 294], -46, 9, 0.9], [[1010, 295], 70, 8, 1.05], [[1380, 295], -58, 6.5, 0.95]]
const FLIES: [Pt, number, number][] = [[[452, 246], 46, 16], [[734, 276], 30, 9], [[892, 232], 26, 15], [[118, 246], 44, 18], [[606, 236], 20, 14]]
const swarm = (rx: number, ry: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const [a, r] = [noise(seed + k) * Math.PI * 2, Math.sqrt(noise(seed + k + 40))]
  return `M${num(Math.cos(a) * rx * r)} ${num(Math.sin(a) * ry * r)}h.01`
}).join('')

/** O que não para: moscas em nuvem e ratos que atravessam a margem. */
export function Scurry({ gore }: { gore: boolean }) {
  if (STILL) return null
  return (
    <g>
      {RUNS.map(([p, dx, dur, k], i) => (
        <g key={i} transform={`translate(${pt(p)}) scale(${k})`}>
          <g>
            <animateTransform attributeName="transform" type="translate" values={`0 0;0 0;${dx} 0;${dx} 0;0 0`} keyTimes="0;0.3;0.42;0.8;1" dur={`${dur}s`} repeatCount="indefinite" />
            <g>
              {/* Vira de lado quando volta. */}
              <animateTransform attributeName="transform" type="scale" calcMode="discrete" values={dx > 0 ? '-1 1;1 1' : '1 1;-1 1'} keyTimes="0;0.8" dur={`${dur}s`} repeatCount="indefinite" />
              <Still name="nastrond-rat" box={[-11, -9, 38, 11]}>{rat('#262B25', RAT, TAIL)}<circle cx={-6.4} cy={-3.4} r={0.6} fill="#E24A3A" /></Still>
            </g>
          </g>
        </g>
      ))}
      {gore && FLIES.map(([p, rx, ry], k) => (
        <g key={k} transform={`translate(${pt(p)})`}>
          {[0, 1].map((half) => (
            <path key={half} d={swarm(rx, ry, 11, 26000 + k * 90 + half * 45)} stroke="#050605" strokeWidth={1.3} strokeLinecap="round">
              <animateTransform attributeName="transform" type="translate" values={half ? '0 0;4 -3;-3 -5;-5 2;2 3;0 0' : '0 0;-5 2;2 4;5 -2;-2 -4;0 0'} dur={`${1.3 + k * 0.17 + half * 0.4}s`} repeatCount="indefinite" />
            </path>
          ))}
        </g>
      ))}
    </g>
  )
}

/** Larvas miúdas na carne do monte. */
export const MAGGOTS = scatter([392, 278], [512, 282], 40, 26600, 26).map(([x, y], k) => blob([x, y], 1.9, 0.8, 26650 + k * 7, 0.3, noise(26700 + k) * 180)).join('')
