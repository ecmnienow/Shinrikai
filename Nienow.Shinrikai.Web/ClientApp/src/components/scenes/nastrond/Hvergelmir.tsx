import { blob, noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { Still } from '../Still'
import { Crow } from './Birds'
import { Dead, figure, pile, POSES } from './Corpse'
import { BARK, BLOOD, BONE, bundle, curve, FLESH, oozes, scatter, skulls, tube, VENOM, VENOM_LIT, type Spine } from './layout'

/*
 * Hvergelmir, "o caldeirão que ferve", sob a raiz que Níðhöggr rói: dele nascem os rios do mundo, e "é ali o pior, onde
 * Níðhöggr tortura os corpos dos mortos" (Gylfaginning 4, 15 e 52). Um poço de pedra e crânios, cheio de sangue em ebulição
 * (de veneno na versão censurada), com quem tenta sair agarrado à borda; por cima, uma verga de osso com ganchos, que desce os
 * próximos; e os rios que transbordam pelas bicas. A ponta da raiz mergulha nele.
 */
const [CX, CY, RX, RY, BASE] = [842, 226, 128, 21, 275]
export const HVERGELMIR_WIDTH = 1020
export const WELL_DEFS = (
  <>
    <radialGradient id="nastrond-boil" cx=".42" cy=".4" r=".7">
      <stop offset="0" stopColor="#F08A62" />
      <stop offset=".35" stopColor="#B3261E" />
      <stop offset="1" stopColor="#3A0608" />
    </radialGradient>
    <radialGradient id="nastrond-boil-venom" cx=".42" cy=".4" r=".7">
      <stop offset="0" stopColor="#E8FFD0" />
      <stop offset=".35" stopColor="#6FD86A" />
      <stop offset="1" stopColor="#0E3A20" />
    </radialGradient>
    <radialGradient id="nastrond-boil-glow" cx=".5" cy="1" r="1">
      <stop offset="0" stopColor="#E8583E" stopOpacity={0.6} />
      <stop offset=".5" stopColor="#B3261E" stopOpacity={0.22} />
      <stop offset="1" stopColor="#8E1B18" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="nastrond-well" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#8FA58A" />
      <stop offset=".35" stopColor="#4B6353" />
      <stop offset="1" stopColor="#16231C" />
    </linearGradient>
    <linearGradient id="nastrond-well-foot" gradientUnits="userSpaceOnUse" x1="0" y1={CY} x2="0" y2={BASE + 4}>
      <stop offset="0" stopColor="#030605" stopOpacity={0.5} />
      <stop offset=".35" stopColor="#030605" stopOpacity={0} />
      <stop offset="1" stopColor="#7FB08A" stopOpacity={0.45} />
    </linearGradient>
  </>
)

// Altura da borda da frente e do pé em x: o poço é redondo, e as fileiras de pedra acompanham a curva.
const drop = (x: number) => Math.sqrt(Math.max(0, 1 - ((x - CX) / RX) ** 2))
const front = (x: number, v: number) => CY + RY * drop(x) + (BASE - CY - RY * 0.4) * v
const wide = (v: number) => RX * (1 - v * 0.08)
const COURSES = 5
const STONES = Array.from({ length: COURSES }, (_, row) => {
  const n = 17 + (row % 2)
  return Array.from({ length: n }, (_, k) => {
    // Pelo ângulo, e não pelo x: as pedras se estreitam nos lados, como numa parede redonda.
    const a = (u: number) => CX - Math.cos(Math.PI * u) * wide((row + 0.5) / COURSES)
    const [x0, x1] = [a(k / n), a((k + 1) / n)]
    const [v0, v1] = [row / COURSES, (row + 1) / COURSES]
    const j = (i: number) => (noise(21000 + row * 90 + k * 5 + i) - 0.5) * 1.8
    return [[x0 + 0.5, front(x0, v0) + 0.6 + j(0)], [x1 - 0.5, front(x1, v0) + 0.6 + j(1)], [x1 - 0.5, front(x1, v1) - 0.6 + j(2)], [x0 + 0.5, front(x0, v1) - 0.6 + j(3)]] as Pt[]
  })
}).flat()
const stone = ([a, b, c, d]: Pt[]) => {
  const m = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  return `M${pt(m(a, b))}Q${pt(b)} ${pt(m(b, c))}Q${pt(c)} ${pt(m(c, d))}Q${pt(d)} ${pt(m(d, a))}Q${pt(a)} ${pt(m(a, b))}Z`
}
const WALL = `M${CX - RX} ${CY}${samples(20).map((u) => { const x = CX - RX + u * RX * 2; return `L${num(x)} ${num(front(x, 0))}` }).join('')}${samples(20).map((u) => { const x = CX + wide(1) - u * wide(1) * 2; return `L${num(x)} ${num(front(x, 1))}` }).join('')}Z`
const MOSS = STONES.filter((_, k) => noise(21500 + k) > 0.8).map(([a, b]) => `M${pt(a)}Q${num((a[0] + b[0]) / 2)} ${num(a[1] + 5)} ${pt(b)}Q${num((a[0] + b[0]) / 2)} ${num(a[1] - 1)} ${pt(a)}Z`).join('')
// Crânios assentados entre as pedras, e o colar deles na borda.
const SET = skulls(Array.from({ length: 9 }, (_, k): [Pt, number, number] => {
  const x = CX - RX * 0.86 + (k / 8) * RX * 1.72
  return [[x, front(x, 0.34 + (k % 3) * 0.2)], 4.2, (noise(21600 + k) - 0.5) * 30]
}))
const COLLAR = skulls(Array.from({ length: 23 }, (_, k): [Pt, number, number] => {
  const a = Math.PI * (0.03 + (k / 22) * 0.94)
  return [[CX - Math.cos(a) * (RX + 1), CY + Math.sin(a) * (RY + 1)], 4.4 + noise(21650 + k) * 0.8, (k / 22 - 0.5) * -34 + (noise(21700 + k) - 0.5) * 24]
}))
const RIM_BACK = `M${CX - RX - 3} ${CY}A${RX + 3} ${RY + 3} 0 0 1 ${CX + RX + 3} ${CY}L${CX + RX - 6} ${CY}A${RX - 6} ${RY - 4} 0 0 0 ${CX - RX + 6} ${CY}Z`

// Quem está lá dentro: os que afundam, no meio, e os que se agarram à borda.
const BOILED = pile([
  figure([CX - 62, CY + 12], 1.05, POSES.plead, { chest: true }, 2101, false), figure([CX - 24, CY + 6], 0.95, POSES.grope, { bare: [0] }, 2102, false),
  figure([CX + 20, CY + 14], 1.1, POSES.plead, { bare: [0, 1] }, 2103, false), figure([CX + 58, CY + 8], 1, POSES.wade, { chest: true }, 2104, false),
])
const CLIMBERS = pile([
  figure([CX - 96, CY + 26], 1.08, { spine: -76, head: -60, arms: [[-128, -96], [-40, -80]], legs: [[100, 84], [78, 96]] }, { bare: [2, 3] }, 2111),
  figure([CX + 38, front(CX + 38, 0) + 14], 1.12, { spine: 112, head: 96, arms: [[118, 86], [74, 98]], legs: [[-70, -50], [-96, -80]] }, { belly: true, chest: true }, 2112),
  figure([CX + 104, CY + 24], 1.04, { spine: -104, head: -118, arms: [[-60, -86], [-130, -100]], legs: [[96, 80], [84, 100]] }, { torn: [2], belly: true }, 2113),
])
const SURFACE = `M${CX - RX + 5} ${CY}A${RX - 5} ${RY - 3} 0 0 1 ${CX + RX - 5} ${CY}A${RX - 5} ${RY - 3} 0 0 1 ${CX - RX + 5} ${CY}Z`
const FROTH = Array.from({ length: 44 }, (_, k) => {
  const [a, r] = [noise(21800 + k) * Math.PI * 2, 0.35 + noise(21850 + k) * 0.6]
  const [x, y, w] = [CX + Math.cos(a) * (RX - 12) * r, CY + Math.sin(a) * (RY - 6) * r, pick(21900 + k, 1, 3.6)]
  return `M${num(x - w)} ${num(y)}a${num(w)} ${num(w * 0.55)} 0 1 0 ${num(w * 2)} 0a${num(w)} ${num(w * 0.55)} 0 1 0 ${num(-w * 2)} 0Z`
}).join('')
const EDDIES = [0.86, 0.62, 0.36].map((r, k) => `M${num(CX - (RX - 8) * r)} ${num(CY + k)}A${num((RX - 8) * r)} ${num((RY - 5) * r)} 0 0 0 ${num(CX + (RX - 8) * r * 0.7)} ${num(CY + (RY - 5) * r * 0.66)}`).join('')

// A verga: dois esteios de presa e um fêmur atravessado, com correntes e ganchos.
const POSTS: Spine[] = [
  [[CX - RX - 14, 278, 6], [CX - RX - 20, 232, 5.4], [CX - RX - 10, 184, 4.6], [CX - RX + 12, 146, 3.4], [CX - RX + 30, 132, 1]],
  [[CX + RX + 14, 278, 6], [CX + RX + 20, 232, 5.4], [CX + RX + 10, 184, 4.6], [CX + RX - 12, 146, 3.4], [CX + RX - 30, 132, 1]],
]
const TUSKS = bundle(POSTS, 22000, 0.08, [-0.4, 0, 0.4])
const BEAM = tube([[CX - 118, 152, 4.6], [CX - 104, 149, 3.4], [CX, 144, 3], [CX + 104, 149, 3.4], [CX + 118, 152, 4.6]], 22050, 0.12)
const HOOKS: [x: number, chain: number, pose: keyof typeof POSES, k: number][] = [[CX - 64, 14, 'heels', 1.06], [CX + 2, 6, 'ankle', 1.02], [CX + 66, 20, 'wrist', 1.04]]
const chain = (x: number, y: number, len: number) => Array.from({ length: Math.ceil(len / 3.4) }, (_, k) => (k % 2 ? `M${num(x)} ${num(y + k * 3.4)}v3.6` : `M${num(x - 1.1)} ${num(y + k * 3.4 + 1.8)}a1.1 2 0 1 0 2.2 0a1.1 2 0 1 0 -2.2 0`)).join('')
const HUNG = pile(HOOKS.map(([x, len, pose, k], i) => figure([x, 150 + len + (pose === 'wrist' ? 29.2 : 20.4) * k], k, POSES[pose], [{ belly: true, headless: true }, { chest: true, torn: [0] }, { torn: [2, 3], belly: true }][i], 2120 + i)))
const CHAINS = HOOKS.map(([x, len]) => chain(x, 147, len + 4)).join('')

// As bicas por onde os rios saem, e a água até o vale.
const SPOUTS: Pt[] = [[CX - 84, 252], [CX - 6, 262], [CX + 78, 254]]
const FALLS = SPOUTS.map(([x, y], k) => `M${x - 5} ${y}C${x - 6} ${y + 9} ${x - 9} ${y + 14} ${x - 16 - k * 3} 290H${x + 16 + k * 3}C${x + 9} ${y + 14} ${x + 6} ${y + 9} ${x + 5} ${y}Z`).join('')
const THREADS = SPOUTS.map(([x, y], k) => `M${x - 2} ${y + 1}C${x - 3} ${y + 12} ${x - 5} ${y + 18} ${x - 8 - k * 2} 288M${x + 2} ${y + 1}C${x + 3} ${y + 12} ${x + 4} ${y + 18} ${x + 8 + k * 2} 288`).join('')

// A ponta da raiz que mergulha no poço, fendida, com as radicelas.
const TAPROOT = bundle([
  [[CX - 20, -14, 24], [CX - 34, 40, 18], [CX - 30, 92, 13], [CX - 44, 132, 11], [CX - 34, 166, 8], [CX - 42, 198, 6], [CX - 34, 228, 3]],
  [[CX - 38, 128, 0.6], [CX - 28, 152, 6], [CX - 14, 176, 4.6], [CX - 18, 204, 3], [CX - 8, 226, 1.4]],
  [[CX - 44, 112, 0.6], [CX - 54, 142, 6], [CX - 70, 168, 4.4], [CX - 66, 198, 2.8], [CX - 78, 224, 1.2]],
], 22100, 0.26, [-0.7, -0.4, -0.1, 0.2, 0.5])

const BONES_AT_FOOT = skulls(scatter([CX - RX - 20, 278], [CX + RX + 20, 278], 17, 22200, 8).map((p, k): [Pt, number, number] => [p, pick(22230 + k, 3, 4.4), (noise(22260 + k) - 0.5) * 90]))
const BUBBLES: [number, number, number, number][] = [[-78, 3, 4.4, 2.2], [-40, -5, 3.4, 1.7], [-8, 6, 5, 2.6], [30, -4, 3.8, 1.9], [64, 4, 4.6, 2.4], [92, -2, 3, 2]]

export function Hvergelmir({ censored }: { censored: boolean }) {
  const tag = censored ? 'c' : ''
  const liquid = censored ? { fill: 'url(#nastrond-boil-venom)', lit: VENOM_LIT, dark: '#1E5A2C', body: VENOM } : { fill: 'url(#nastrond-boil)', lit: FLESH.rim, dark: BLOOD.dark, body: '#8E1B18' }
  const inkBone = { stroke: '#0A130F', strokeWidth: 0.7 }
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Still name={`nastrond-well-${tag}`} box={[CX - 180, 0, 340, 286]}>
        <path d={TAPROOT.body} fill="#2E4237" stroke={BARK.deep} strokeWidth={1} />
        <path d={TAPROOT.lit} fill={BARK.rim} opacity={0.5} />
        <path d={TAPROOT.grain} fill="none" stroke={BARK.deep} strokeWidth={0.8} opacity={0.6} />
        <path d={TUSKS.body} fill="url(#nastrond-ivory)" stroke="#0A130F" strokeWidth={1.1} />
        <path d={TUSKS.grain} fill="none" stroke={BONE.dark} strokeWidth={0.6} opacity={0.6} />
        <path d={BEAM.body} fill="url(#nastrond-ivory)" stroke="#0A130F" strokeWidth={1} />
        <path d={BEAM.band(0.4, 0.9)} fill={BONE.rim} opacity={0.6} />
        <path d={CHAINS} fill="none" stroke="#0A130F" strokeWidth={1.9} />
        <path d={CHAINS} fill="none" stroke="#8C9A84" strokeWidth={0.8} />
        {!censored && <Dead f={HUNG} tone="bank" k={1.05} />}
        <path d={RIM_BACK} fill="#22332A" stroke="#0A130F" strokeWidth={0.9} />
        <path d={SURFACE} fill={liquid.fill} />
        <path d={EDDIES} fill="none" stroke={liquid.lit} strokeWidth={1.1} opacity={0.6} />
        <path d={FROTH} fill="none" stroke={liquid.lit} strokeWidth={0.7} opacity={0.8} />
        {!censored && <Dead f={BOILED} tone="bank" k={1.02} />}
        {/* O caldo cobre da cintura para baixo de quem está dentro. */}
        <path d={`M${CX - RX + 6} ${CY + 3}Q${CX - 60} ${CY + 7} ${CX} ${CY + 5}T${CX + RX - 6} ${CY + 3}A${RX - 6} ${RY - 3} 0 0 1 ${CX - RX + 6} ${CY + 3}Z`} fill={liquid.fill} opacity={0.94} />
        <path d={WALL} fill="#0C1712" />
        <path d={STONES.map(stone).join('')} fill="url(#nastrond-well)" stroke="#0A130F" strokeWidth={0.7} />
        <path d={STONES.map(([a, b]) => `M${num(a[0] + 2)} ${num(a[1] + 1.2)}L${num(b[0] - 2)} ${num(b[1] + 1.2)}`).join('')} stroke="#CFE3BE" strokeWidth={0.7} opacity={0.4} />
        <path d={MOSS} fill="#5E7F4E" opacity={0.7} />
        <path d={WALL} fill="url(#nastrond-well-foot)" />
        <path d={oozes(scatter([CX - RX * 0.8, CY + RY * 0.7], [CX + RX * 0.8, CY + RY * 0.7], 13, 22300, 10).map(([x]): Pt => [x, front(x, 0.02)]), 30, 1.8, 22310)} fill={liquid.body} />
        <path d={FALLS} fill={liquid.body} opacity={0.9} />
        <path d={SET.bone + COLLAR.bone + BONES_AT_FOOT.bone} fill="#A9AF90" {...inkBone} />
        <path d={SET.lit + COLLAR.lit + BONES_AT_FOOT.lit} fill={BONE.rim} opacity={0.6} />
        <path d={SET.dark + COLLAR.dark + BONES_AT_FOOT.dark} fill="#0A130F" />
        {SPOUTS.map(([x, y], k) => <path key={k} d={`M${x - 8} ${y + 2}Q${x} ${y - 9} ${x + 8} ${y + 2}Q${x} ${y + 5} ${x - 8} ${y + 2}Z`} fill="#0A130F" stroke="#A9AF90" strokeWidth={1.4} />)}
        {!censored && <Dead f={CLIMBERS} tone="bank" k={1.08} />}
      </Still>
      {/* O calor que sobe e tinge o que está em cima. */}
      <ellipse cx={CX} cy={CY - 30} rx={RX + 20} ry={58} fill={censored ? 'url(#nastrond-door-glow)' : 'url(#nastrond-boil-glow)'} opacity={0.75}>
        {!STILL && <animate attributeName="opacity" values="0.6;0.95;0.7;0.6" dur="3.6s" repeatCount="indefinite" />}
      </ellipse>
      <path d={THREADS} fill="none" stroke={liquid.lit} strokeWidth={1.1} strokeDasharray="6 5" opacity={0.7}>
        {!STILL && <animate attributeName="stroke-dashoffset" from="11" to="0" dur="0.8s" repeatCount="indefinite" />}
      </path>
      {!STILL && BUBBLES.map(([dx, dy, r, dur], k) => (
        <g key={k} transform={`translate(${CX + dx} ${CY + dy})`}>
          <circle r={r} fill={censored ? 'url(#nastrond-bubble)' : liquid.body} stroke={liquid.lit} strokeWidth={0.8} opacity={0}>
            <animateTransform attributeName="transform" type="scale" values="0.1;1;1.5;1.5" keyTimes="0;0.7;0.8;1" dur={`${dur}s`} begin={`${-k * 0.5}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.7;0.8;1" dur={`${dur}s`} begin={`${-k * 0.5}s`} repeatCount="indefinite" />
          </circle>
        </g>
      ))}
      {!STILL && [-60, 0, 56].map((dx, k) => (
        <ellipse key={k} cx={CX + dx} cy={CY - 8} rx={30} ry={15} fill="url(#nastrond-fog)" opacity={0}>
          <animateTransform attributeName="transform" type="translate" values={`0 0;${-14 + k * 6} -76`} dur={`${6 + k}s`} begin={`${-k * 2.2}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0" keyTimes="0;0.3;1" dur={`${6 + k}s`} begin={`${-k * 2.2}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
      <Crow at={[CX + 82, 146]} k={0.75} seed={22400} calm />
      <Crow at={[CX - 92, 148]} flip k={0.7} seed={22410} calm />
    </g>
  )
}

/** Chão do plano do meio, que as construções compartilham: some na névoa. */
export const PLAIN = (
  <g>
    <path d={`${curve(samples(12).map((u, k): Pt => [u * HVERGELMIR_WIDTH, k % 12 === 0 ? 272 : 272 + (noise(22500 + k) - 0.5) * 5]))}V300H0Z`} fill="#2C4437" />
    <path d={Array.from({ length: 16 }, (_, k) => blob([30 + k * 62, 276 + noise(22550 + k) * 4], pick(22570 + k, 10, 26), 3, 22600 + k * 13, 0.5)).join('')} fill="#1C3026" opacity={0.7} />
  </g>
)
