import { noise, num, samples, type Pt } from '../../battle/art'
import { pick, W } from '../graveyard/layout'
import { bundle, curve, danglers, FAR, scatter, skull, skulls, tube, type Spine } from './layout'

/*
 * Nágrind, a grade dos cadáveres (Skírnismál 35), o portão do reino dos mortos: fica tão longe que é quase só
 * névoa, e mesmo assim passa dos montes. Duas torres de crânios de gigante, o arco de costelas entre elas, as folhas de
 * lanças entreabertas, com a luz vazando pela fresta, e a muralha que corre dos dois lados até sumir.
 */
const HAZE = { body: '#4A6E59', dark: '#2F4E3F', deep: '#223B30', lit: '#8FBB94', rim: '#C9EBBB' }
export const GATE_DEFS = (
  <>
    <linearGradient id="nastrond-tower" x1="0" y1="0" x2="1" y2=".2">
      <stop offset="0" stopColor="#86B08A" />
      <stop offset=".4" stopColor={HAZE.body} />
      <stop offset="1" stopColor={HAZE.deep} />
    </linearGradient>
    <linearGradient id="nastrond-gate-haze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#6E9A74" stopOpacity={0} />
      <stop offset="1" stopColor="#8FBF8E" stopOpacity={0.95} />
    </linearGradient>
    <linearGradient id="nastrond-gap" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#F4FFE0" stopOpacity={0.2} />
      <stop offset=".5" stopColor="#F4FFE0" />
      <stop offset="1" stopColor="#D2F5B0" />
    </linearGradient>
    <radialGradient id="nastrond-gap-glow">
      <stop offset="0" stopColor="#F4FFE0" stopOpacity={0.7} />
      <stop offset="1" stopColor="#D2F5B0" stopOpacity={0} />
    </radialGradient>
  </>
)

const [X, TOP, BASE] = [446, 96, 272]
const TOWERS = [-1, 1].map((s) => X + s * 52)
// Torre: três crânios de gigante empilhados, cada um maior que o de cima, com presas viradas para fora.
const STACK = TOWERS.flatMap((x, t) => [[0, TOP + 16, 15], [0, TOP + 50, 19], [0, TOP + 93, 23], [0, TOP + 142, 27]].map(([dx, y, r], k) => skull([x + dx + (noise(23000 + t * 9 + k) - 0.5) * 3, y], r, (t ? 1 : -1) * 3 + (noise(23020 + t * 9 + k) - 0.5) * 8)))
const join = (key: 'bone' | 'lit' | 'dark') => STACK.map((s) => s[key]).join('')
const SHAFT = TOWERS.map((x) => `M${x - 15} ${TOP + 8}L${x - 27} ${BASE}H${x + 27}L${x + 15} ${TOP + 8}Z`).join('')
const HORNS: Spine[] = TOWERS.flatMap((x, t) => [[TOP + 12, 26, 3.4], [TOP + 48, 34, 4], [TOP + 92, 40, 4.6]].map(([y, len, w]): Spine => {
  const s = t ? 1 : -1
  return [[x + s * 10, y + 6, w], [x + s * (14 + len * 0.4), y, w * 0.8], [x + s * (14 + len * 0.8), y - len * 0.3, w * 0.5], [x + s * (12 + len), y - len * 0.8, 0.4]]
}))
const TINES = bundle(HORNS, 23100, 0.08, [0])

// O arco: costelas que saem das torres e se cruzam em cima da passagem.
const RIBS = bundle(samples(6).flatMap((u, k): Spine[] => [-1, 1].map((s): Spine => {
  const y = TOP + 30 + u * 74
  return [[X + s * 46, y + 14, 3], [X + s * 34, y - 10 - k, 2.6], [X + s * 16, y - 20 - k * 1.4, 2], [X - s * 3, y - 19 - k * 1.4, 0.6]]
})), 23200, 0.08)
const LEAVES = [-1, 1].map((s) => {
  // Folhas entreabertas, em perspectiva: mais baixas junto da fresta.
  const [hinge, edge] = [X + s * 34, X + s * 7]
  return { panel: `M${hinge} ${TOP + 82}L${edge} ${TOP + 74}V${BASE - 4}L${hinge} ${BASE}Z`, bars: samples(6).map((u) => { const x = hinge + (edge - hinge) * u; return `M${num(x)} ${BASE}V${num(TOP + 78 - u * 8)}l${num(-1.8)} 0l1.8 -9l1.8 9Z` }).join(''), rails: [0.16, 0.5, 0.84].map((v) => `M${hinge} ${num(TOP + 82 + v * 88)}L${edge} ${num(TOP + 74 + v * 92)}`).join('') }
})
const CHAINS = [`M${X - 40} ${TOP + 70}Q${X} ${TOP + 116} ${X + 40} ${TOP + 70}`, `M${X - 42} ${TOP + 96}Q${X - 6} ${TOP + 132} ${X + 42} ${TOP + 92}`].join('')

// A muralha, que baixa com a distância, com ameias de dente e cabeças em estacas.
const wall = (x: number) => 236 - 22 * Math.exp(-(((x - X) / 130) ** 2)) + Math.sin(x / 34) * 2
const TEETH = Array.from({ length: 62 }, (_, k): [number, number] => [5 + k * 11, noise(23300 + k)]).filter(([x]) => x < W - 4 && Math.abs(x - X) > 26)
const WALL = `M0 ${num(wall(0))}${samples(40).map((u) => `L${num(u * W)} ${num(wall(u * W))}`).join('')}V${BASE}H0Z`
const MERLONS = TEETH.map(([x, r]) => `M${num(x - 4.4)} ${num(wall(x) + 1)}Q${num(x - 3.4)} ${num(wall(x) - 5 - r * 3)} ${num(x + (r - 0.5) * 3)} ${num(wall(x) - 9 - r * 5)}Q${num(x + 3.4)} ${num(wall(x) - 5 - r * 3)} ${num(x + 4.4)} ${num(wall(x) + 1)}Z`).join('')
const COURSES = [8, 17, 26].map((d) => curve(samples(20).map((u): Pt => [u * W, wall(u * W) + d]))).join('')
const JOINTS = Array.from({ length: 90 }, (_, k) => { const x = 4 + noise(23400 + k) * (W - 8); const d = Math.floor(noise(23500 + k) * 3) * 9; return `M${num(x)} ${num(wall(x) + d)}v8` }).join('')
const PIKES = scatter([30, 0], [650, 0], 15, 23600, 26).filter(([x]) => Math.abs(x - X) > 100).map(([x]): Pt => [x, wall(x) - pick(Math.round(x), 16, 28)])
const HEADS = skulls(PIKES.map((p, k): [Pt, number, number] => [p, 2.8, (noise(23650 + k) - 0.5) * 40]))
// A trilha dos mortos até a passagem, em fila.
const ROAD = tube([[X - 4, 272, 3], [X + 26, 266, 4], [X + 6, 258, 3], [X, 252, 2]], 23700)
const PILGRIMS = Array.from({ length: 26 }, (_, k) => {
  const u = k / 25
  const [x, y] = [X + Math.sin(u * 5) * 26 * (1 - u) + (noise(23750 + k) - 0.5) * 6, 273 - u * 18]
  const h = 7 - u * 3.4
  return `M${num(x - h * 0.2)} ${num(y)}L${num(x - h * 0.16)} ${num(y - h * 0.7)}a${num(h * 0.17)} ${num(h * 0.19)} 0 1 1 ${num(h * 0.32)} 0L${num(x + h * 0.2)} ${num(y)}Z`
}).join('')

export const GATE_LAYER = (
  <g strokeLinejoin="round">
    <path d={WALL} fill={HAZE.dark} />
    <path d={COURSES + JOINTS} fill="none" stroke={HAZE.deep} strokeWidth={0.8} opacity={0.6} />
    <path d={MERLONS} fill={HAZE.body} stroke={HAZE.deep} strokeWidth={0.6} />
    <path d={TEETH.map(([x, r]) => `M${num(x - 3.4)} ${num(wall(x))}Q${num(x - 2.6)} ${num(wall(x) - 5 - r * 3)} ${num(x + (r - 0.5) * 3)} ${num(wall(x) - 8 - r * 5)}`).join('')} fill="none" stroke={HAZE.rim} strokeWidth={0.8} opacity={0.6} />
    <path d={PIKES.map(([x, y]) => `M${num(x)} ${num(y)}V${num(wall(x))}`).join('')} stroke={HAZE.deep} strokeWidth={1.1} />
    <path d={HEADS.bone} fill={HAZE.lit} stroke={HAZE.deep} strokeWidth={0.5} />
    <path d={HEADS.dark} fill={HAZE.deep} />
    <ellipse cx={X} cy={228} rx={64} ry={72} fill="url(#nastrond-gap-glow)" />
    <path d={`M${X - 34} ${TOP + 84}Q${X} ${TOP + 58} ${X + 34} ${TOP + 84}V${BASE}H${X - 34}Z`} fill="url(#nastrond-gap)" opacity={0.9} />
    {LEAVES.map(({ panel, bars, rails }, k) => (
      <g key={k}>
        <path d={panel} fill={HAZE.deep} opacity={0.72} />
        <path d={bars} fill={HAZE.dark} stroke={HAZE.deep} strokeWidth={1.8} />
        <path d={rails} stroke={HAZE.body} strokeWidth={2} />
      </g>
    ))}
    <path d={TINES.body} fill={HAZE.body} stroke={HAZE.deep} strokeWidth={0.8} />
    <path d={TINES.lit} fill={HAZE.rim} opacity={0.6} />
    <path d={SHAFT} fill={HAZE.deep} />
    <path d={join('bone')} fill="url(#nastrond-tower)" stroke={HAZE.deep} strokeWidth={1.1} />
    <path d={join('lit')} fill={HAZE.rim} opacity={0.4} />
    <path d={join('dark')} fill={FAR.nearDark} opacity={0.9} />
    <path d={RIBS.body} fill={HAZE.body} stroke={HAZE.deep} strokeWidth={0.7} />
    <path d={RIBS.lit} fill={HAZE.rim} opacity={0.55} />
    <path d={CHAINS} fill="none" stroke={HAZE.deep} strokeWidth={2.4} strokeDasharray="3 1.4" />
    <path d={danglers(scatter([X - 40, TOP + 62], [X + 40, TOP + 62], 10, 23800, 10), 22, 23810, 4)} fill="none" stroke={HAZE.deep} strokeWidth={0.8} />
    <path d={ROAD.body} fill="#D2F5B0" opacity={0.35} />
    <path d={PILGRIMS} fill={HAZE.deep} />
    <path d={`M${X - 70} 170H${X + 70}V${BASE + 4}H${X - 70}Z`} fill="url(#nastrond-gate-haze)" opacity={0.75} />
    <path d={`M0 214H${W}V${BASE + 4}H0Z`} fill="url(#nastrond-gate-haze)" opacity={0.6} />
  </g>
)
