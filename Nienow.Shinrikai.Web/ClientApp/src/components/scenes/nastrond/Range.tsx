import { noise, num, STILL, type Pt } from '../../battle/art'
import { line, pick, poly, W } from '../graveyard/layout'
import { Still } from '../Still'
import { curve, FAR, scatter } from './layout'

/*
 * Niðafjöll, os montes escuros de onde voa Níðhöggr (Völuspá 66), e o Slíðr, que cai deles "pelos vales de veneno" (36): um
 * rio de sangue na versão inteira, de veneno na censurada. Cada monte tem a face da luz, à esquerda, a da sombra e as
 * arestas que descem do pico.
 */
export const RANGE_DEFS = (
  <>
    <linearGradient id="nastrond-peak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={FAR.peak} />
      <stop offset="1" stopColor="#7DA683" />
    </linearGradient>
    <linearGradient id="nastrond-peak-lit" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#C4E3BC" />
      <stop offset="1" stopColor="#97C091" stopOpacity={0.2} />
    </linearGradient>
    <linearGradient id="nastrond-near" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={FAR.near} />
      <stop offset="1" stopColor="#527A5F" />
    </linearGradient>
    <linearGradient id="nastrond-blood-fall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5E1A17" />
      <stop offset=".5" stopColor="#86241D" />
      <stop offset="1" stopColor="#A8503F" />
    </linearGradient>
    <linearGradient id="nastrond-venom-fall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5E9A66" />
      <stop offset="1" stopColor="#B4F0A2" />
    </linearGradient>
  </>
)

const BASE = 272
/** Linha quebrada como rocha entre a e b: o meio de cada trecho se desloca, cada vez menos. */
const craggy = (a: Pt, b: Pt, seed: number, rough: number, levels = 5): Pt[] => {
  if (levels === 0) return [a, b]
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const m: Pt = [(a[0] + b[0]) / 2 + (noise(seed) - 0.5) * len * rough, (a[1] + b[1]) / 2 + (noise(seed + 1) - 0.5) * len * rough * 0.8]
  return [...craggy(a, m, seed * 2 + 3, rough, levels - 1).slice(0, -1), ...craggy(m, b, seed * 2 + 8, rough, levels - 1)]
}
/** Monte com o pico em (x, y) e meia largura w: contorno de rocha, a face da luz, à esquerda, e os sulcos das encostas. */
const mountain = ([x, y]: Pt, w: number, seed: number) => {
  const h = BASE - y
  const shoulder = (side: number): Pt => [x + side * w * pick(seed + side, 0.3, 0.44), y + h * pick(seed + side + 3, 0.34, 0.5)]
  const slope = (side: number) => [...craggy([x, y], shoulder(side), seed + 11 + side, 0.36, 4).slice(0, -1), ...craggy(shoulder(side), [x + side * w, BASE], seed + 17 + side, 0.3, 4)]
  const [left, right] = [slope(-1), slope(1)]
  // Aresta que separa a luz da sombra, do pico ao pé.
  const ridge = craggy([x, y], [x + w * 0.2, BASE], seed + 23, 0.3, 5)
  // Sulcos: cunhas que nascem na encosta e abrem para baixo.
  const gullies = (side: number, n: number) => Array.from({ length: n }, (_, k) => {
    const edge = side < 0 ? left : right
    const from = edge[Math.floor(edge.length * (0.08 + (k / n) * 0.62))]
    const to: Pt = [x + side * w * (0.06 + (k / n) * 0.72) + side * w * 0.12, BASE]
    const line = craggy([from[0] - side * 1.5, from[1] + 2], to, seed + 40 + k * 7 + side, 0.24, 3)
    const open = pick(seed + 60 + k, 0.05, 0.12) * w
    return poly([...line, ...line.slice(1).reverse().map(([a, b], i): Pt => [a - side * open * (1 - i / line.length), b])])
  }).join('')
  return {
    body: poly([...left.slice().reverse(), ...right.slice(1)]),
    lit: poly([...left.slice().reverse(), ...ridge.slice(1)]),
    dark: gullies(-1, 7),
    light: gullies(1, 5),
    edge: line(left) + line(right.slice(0, 9)),
    // Neve velha, em línguas, só na face da luz.
    snow: Array.from({ length: 5 }, (_, k) => {
      const [a, b] = left[Math.floor(1 + k * 2.6)]
      return `M${num(a)} ${num(b)}L${num(a + w * 0.05)} ${num(b + h * 0.03)}L${num(a + w * pick(seed + 80 + k, -0.02, 0.05))} ${num(b + h * pick(seed + 90 + k, 0.12, 0.3))}Z`
    }).join(''),
  }
}
const group = (peaks: [Pt, number][], seed: number) => peaks.map(([p, w], k) => mountain(p, w, seed + k * 200))

const HIGH = group([[[76, 170], 74], [[262, 158], 78], [[452, 152], 80], [[612, 162], 66], [[158, 124], 90], [[352, 108], 104], [[546, 118], 94]], 8100)
const LOW = group([[[50, 216], 48], [[590, 194], 72], [[316, 200], 70], [[112, 200], 70], [[410, 212], 66], [[506, 204], 66], [[640, 222], 38], [[232, 214], 58]], 9600)

// O Slíðr: despenca de uma garganta entre dois montes, em três quedas, e vira o rio do vale.
const GORGE = 'M192 166C186 186 190 194 186 208C182 226 178 244 166 268L226 268C218 246 214 232 214 214C212 198 212 184 210 164Z'
const FALL = 'M196.4 163C195 182 199 191 196 203C193 213 188 217 190 229C192 241 184 249 176 264L216 264C213 251 206 243 207 231C208 219 204 213 205 203C206 191 205 184 206 163Z'
// A boca da gruta de onde ela brota, com o beiço de pedra por cima.
const MOUTH = 'M189 179C188 167 194 161 201 161C209 161 215 167 213 179C208 174 194 174 189 179Z'
const LIP = 'M184 172C186 160 193 154 202 155C211 154 218 161 219 172C215 166 211 163 208 165C204 162 198 162 194 165C190 164 187 167 184 172Z'
const FALL_DARK = 'M203 176C202 190 203 200 202 212C202 226 204 238 209 264L216 264C213 251 206 243 207 231C208 219 204 213 205 203C206 191 205 184 205 172ZM196 206C192 214 192 224 194 232C192 244 188 252 184 264L190 264C192 252 198 244 197 232C196 222 197 214 199 206Z'
const FALL_THREADS = ['M199 176C197 189 202 194 199 206C196 217 193 224 195 236C196 247 189 253 184 263', 'M202 180C201 192 204 198 202 208C200 220 199 228 201 240C202 249 200 255 198 263', 'M197 214C194 224 192 232 193 242C193 250 186 256 181 264M205 224C205 238 208 248 211 263'].join('')
const VALLEY = `${curve([[0, 268], [90, 262], [180, 260], [240, 262], [330, 266], [440, 263], [560, 267], [W, 268]])}V276H0Z`

const Peaks = ({ list, fill, dark, o }: { list: ReturnType<typeof group>; fill: string; dark: string; o: number }) => (
  <>
    {list.map((m, k) => (
      <g key={k}>
        <path d={m.body} fill={fill} />
        <path d={m.lit} fill="url(#nastrond-peak-lit)" opacity={o} />
        <path d={m.dark} fill={dark} opacity={0.34} />
        <path d={m.light} fill="url(#nastrond-peak-lit)" opacity={o * 0.5} />
        <path d={m.snow} fill="#E4F5D8" opacity={o} />
        <path d={m.edge} fill="none" stroke="#D6F0C8" strokeWidth={0.6} opacity={o} />
      </g>
    ))}
  </>
)

export const HIGH_LAYER = <Peaks list={HIGH} fill="url(#nastrond-peak)" dark={FAR.peakDark} o={0.3} />

// Névoa que sobe dos vales entre as duas serras e, no pé da queda, o borrifo.
const VALES: [Pt, number, number][] = [[[190, 240], 70, 20], [[330, 236], 60, 16], [[470, 238], 64, 18], [[60, 244], 56, 16], [[606, 240], 60, 18]]

export function LowRange({ censored }: { censored: boolean }) {
  return (
    <g>
      <Still name={`nastrond-low${censored ? 'c' : ''}`} box={[0, 150, W, 130]}>
        <g fill="url(#nastrond-fog)">{VALES.map(([[x, y], rx, ry], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} opacity={0.9} />)}</g>
        <Peaks list={LOW} fill="url(#nastrond-near)" dark={FAR.nearDark} o={0.36} />
        <path d={GORGE} fill={FAR.nearDark} opacity={0.75} />
        <path d={MOUTH} fill="#0B1511" />
        <path d={FALL} fill={`url(#nastrond-${censored ? 'venom' : 'blood'}-fall)`} />
        <path d={FALL_DARK} fill={censored ? '#2E6A3E' : '#3E0A0C'} opacity={0.5} />
        <path d={LIP} fill={FAR.near} stroke="#B9DDB0" strokeWidth={0.6} />
        <path d={VALLEY} fill={censored ? '#7DB87C' : '#6E2A24'} opacity={0.75} />
        <path d={scatter([20, 266], [660, 268], 30, 10900, 5).map(([x, y], k) => `M${num(x)} ${num(y)}h${num(pick(10950 + k, 6, 22))}`).join('')} stroke={censored ? '#D8FFC8' : '#D9705A'} strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
        <ellipse cx={197} cy={260} rx={44} ry={16} fill="url(#nastrond-fog)" />
      </Still>
      <path d={FALL_THREADS} fill="none" stroke={censored ? '#EFFFE4' : '#F0A088'} strokeWidth={0.7} strokeDasharray="13 5 6 8" opacity={0.6}>
        {!STILL && <animate attributeName="stroke-dashoffset" from="32" to="0" dur="1.3s" repeatCount="indefinite" />}
      </path>
    </g>
  )
}
