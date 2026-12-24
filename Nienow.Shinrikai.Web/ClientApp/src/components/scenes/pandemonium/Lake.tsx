import { bands, slopes, swell } from './contour'
import { CRUST, ISLES, LAKE, seams, SPIRES } from './lava'
import { BOTTOM, HORIZON, LEFT, pick, SHORE, soft, W, type Pt } from './layout'
import { clamp, field, ramp } from './planes'
import { Rock } from './Rock'
import type { Knot } from './sculpt'

/*
 * O lago com a crosta fechada, como fica depois da queda: placas escuras, costuras de um vermelho apagado. O que arde é
 * pintado por cima, em Seams.
 */
// Altura da pele: borda soerguida, miolo afundado, e em parte das placas as dobras em corda que a corrente franziu.
const [ROPED, FLOW, LEVEL, SHADE] = [1, 2, 3, 4].map(CRUST.dice)
const [BUMPS, BEND] = [swell(LAKE, 26, 7, 4), swell(LAKE, 40, 11, 9)]
const SKIN = field(LAKE, (_x, _y, i) => {
  const id = CRUST.id[i]
  const edge = CRUST.edge[i]
  const row = CRUST.row[i]
  let rope = 0
  if (row > 0.32 && ROPED[id] > 0.45) {
    const turn = (FLOW[id] - 0.5) * 1.8 + (FLOW[id] * 10 % 1 > 0.5 ? Math.PI : 0)
    const u = CRUST.a[i] * Math.cos(turn) + CRUST.b[i] * Math.sin(turn)
    const v = CRUST.b[i] * Math.cos(turn) - CRUST.a[i] * Math.sin(turn)
    rope = Math.sin((v + u * u * 1.5 + BEND[i] * 0.09) * 34) * 0.1 * ramp(edge, 0.08, 0.2)
  }
  return (2 + 11 * row) * (ramp(CRUST.gap[i], 0, 2.4) * 0.5 - ramp(edge, 0.06, 0.36) * 0.22 + rope + BUMPS[i] * 0.16 + LEVEL[id] * 0.35)
})
const PLANES = bands(LAKE, slopes(LAKE, SKIN, (nx, ny, nz, i) => {
  const row = CRUST.row[i]
  // Entre as pernas do dragão fica escuro, para a lava do corpo dele saltar.
  const dim = 1 - 0.55 * Math.exp(-(((LAKE.x + (i % LAKE.nx) * LAKE.step - 390) / 230) ** 2)) * ramp(row, 0.16, 0.44)
  return clamp((0.08 + clamp(-ny * 0.85 + nx * 0.2 + nz * 0.2) * 0.85 + SHADE[CRUST.id[i]] * 0.13 + 0.2 * (1 - row)) * dim * (1 - 0.3 * ramp(row, 0.4, 0.6)), 0.004, 0.999)
}), ['#0d090b', '#191215', '#2a2023', '#40343a', '#645860', '#958b95'], 9)
const [GAP] = seams(() => 1, [0], 1.8)

const foot = ([x, y, , r]: Knot, i: number): Pt[] => Array.from({ length: 16 }, (_, k) => {
  const a = (k / 16) * Math.PI * 2
  const d = r * pick(i * 20 + k, 0.98, 1.2)
  return [x + Math.cos(a) * d, y + 1.6 + Math.sin(a) * d * 0.17]
})

export function Lake() {
  return (
    <g>
      <defs>
        <linearGradient id="pand-lake" x1="0" y1={HORIZON} x2="0" y2={SHORE} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#5c3a33" /><stop offset=".3" stopColor="#2c1c1d" /><stop offset="1" stopColor="#120c0e" /></linearGradient>
        <linearGradient id="pand-lake-gap" x1="0" y1={HORIZON} x2="0" y2={SHORE} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#8c4a30" /><stop offset="1" stopColor="#7a1d08" /></linearGradient>
        <linearGradient id="pand-lake-haze" x1="0" y1={HORIZON - 6} x2="0" y2={HORIZON + 52} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#93705f" stopOpacity={0} /><stop offset=".12" stopColor="#8b6a5c" stopOpacity={0.9} /><stop offset=".4" stopColor="#6b4a43" stopOpacity={0.45} /><stop offset="1" stopColor="#5a3a36" stopOpacity={0} /></linearGradient>
      </defs>
      <rect x={LEFT} y={HORIZON} width={W} height={BOTTOM - HORIZON} fill="url(#pand-lake)" />
      {PLANES.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}
      <path d={GAP} fill="url(#pand-lake-gap)" fillRule="evenodd" />
      <rect x={LEFT} y={HORIZON - 6} width={W} height={58} fill="url(#pand-lake-haze)" />
      <path d={ISLES.map((s, i) => soft(foot(s, i))).join('')} fill="#691a08" />
      <Rock of={SPIRES} />
    </g>
  )
}
