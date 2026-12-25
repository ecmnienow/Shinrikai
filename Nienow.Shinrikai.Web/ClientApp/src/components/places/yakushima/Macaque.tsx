import type { CSSProperties } from 'react'
import { noise, num, pt, type Pt } from '../../battle/art'
import { inside, type Season } from './layout'

/**
 * Yakuzaru (Macaca fuscata yakui), a subespécie da ilha: menor e atarracado, de pelo comprido, áspero e pardo-escuro, com
 * a cara nua avermelhada, as mãos e os pés pretos e o toco de cauda. Senta no galho de perfil, olhando o vale. Unidades: 60 de
 * altura sentado, com o galho em y = 0; a face para a esquerda.
 */
// Contorno liso (Catmull-Rom fechada) amostrado em n pontos por trecho.
const smooth = (p: Pt[], n = 7): Pt[] => p.flatMap((b, i) => {
  const [a, c, d] = [p[(i + p.length - 1) % p.length], p[(i + 1) % p.length], p[(i + 2) % p.length]]
  return Array.from({ length: n }, (_, k): Pt => {
    const t = k / n
    return [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as Pt
  })
})
/** Pelo de uma parte: a silhueta em mechas deitadas para baixo e os fios de dentro, claros e escuros, no sentido lie (graus). */
const coat = (shape: Pt[], seed: number, lie: (p: Pt) => number, long: number, count: number) => {
  const line = smooth(shape)
  const n = line.length
  const area = line.reduce((sum, [x, y], i) => sum + x * line[(i + 1) % n][1] - line[(i + 1) % n][0] * y, 0)
  const edge = line.map((p, i) => {
    const [a, b] = [line[(i + n - 1) % n], line[(i + 1) % n]]
    const l = (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * Math.sign(area)
    const a0 = (lie(p) * Math.PI) / 180
    const out = i % 2 ? long * (0.5 + noise(seed + i) * 0.8) : 0
    return pt([p[0] + ((b[1] - a[1]) / l) * out * 0.7 + Math.cos(a0) * out * 0.7, p[1] - ((b[0] - a[0]) / l) * out * 0.7 + Math.sin(a0) * out * 0.7])
  })
  const [xs, ys] = [line.map((p) => p[0]), line.map((p) => p[1])]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const hair: [string, string, string] = ['', '', '']
  for (let k = 0; k < count; k++) {
    const p: Pt = [x0 + noise(seed + k * 3 + 500) * (x1 - x0), y0 + noise(seed + k * 3 + 501) * (y1 - y0)]
    if (!inside(line, p)) continue
    const a = ((lie(p) + (noise(seed + k * 3 + 502) - 0.5) * 30) * Math.PI) / 180
    const l = long * (0.9 + noise(seed + k) * 1.1)
    // Alto e direita pegam a luz do céu; a barriga e a esquerda ficam escuras.
    const lit = (p[0] - x0) / (x1 - x0) - (p[1] - y0) / (y1 - y0) + (noise(seed + k + 9) - 0.5) * 0.7
    hair[lit > 0.22 ? 2 : lit > -0.25 ? 1 : 0] += `M${pt(p)}q${num(Math.cos(a) * l * 0.5 - 0.3)} ${num(Math.sin(a) * l * 0.5)} ${num(Math.cos(a) * l)} ${num(Math.sin(a) * l)}`
  }
  return { d: `M${edge.join('L')}Z`, hair }
}
const BACK = coat([[-6, -46], [4, -46], [15, -36], [20, -20], [20, -6], [14, 1], [0, 2], [-8, -2], [-11, -18], [-13, -32]], 100, ([x]) => 78 - x * 1.6, 3.4, 620)
const THIGH = coat([[12, -14], [4, -19], [-8, -20], [-16, -17], [-18, -12], [-13, -8], [-10, -2], [2, 1], [13, 0], [16, -7]], 900, ([x, y]) => 150 - (x + y) * 0.8, 2.6, 260)
const ARM = coat([[-2, -38], [4, -32], [3, -24], [-3, -17], [-12, -15], [-19, -17], [-19, -20], [-12, -21], [-8, -26], [-8, -34]], 1500, ([, y]) => (y < -22 ? 104 : 160), 2.6, 260)
const HEAD = coat([[-8, -58], [0, -56], [5, -49], [3, -41], [-3, -37], [-10, -37], [-14, -41], [-14, -50], [-14, -56]], 2100, ([x, y]) => (y < -50 ? 20 + x * 2 : 80), 2.6, 260)
const CHEEK = coat([[-13, -44], [-9, -46], [-5, -42], [-6, -37], [-11, -35], [-15, -38]], 2700, () => 100, 2.4, 60)

const FUR: [string, string, string, string][] = [
  ['#4A4038', '#2C2520', '#64564A', '#8E7E6A'], ['#463A32', '#2A211C', '#605042', '#947A60'], ['#4C4032', '#2E251C', '#685840', '#A08860'], ['#433E3B', '#292524', '#5C5651', '#837C74'],
]
const SKIN = ['#C4887A', '#BE7E70', '#C6866E', '#B9756B']
const HAND = '#2C2624'

const Fur = ({ part, ink: [base, dark, mid, light] }: { part: typeof BACK; ink: [string, string, string, string] }) => (
  <g>
    <path d={part.d} fill={base} />
    <g fill="none" strokeLinecap="round" strokeWidth="0.7">
      {part.hair.map((d, k) => <path key={k} d={d} stroke={[dark, mid, light][k]} opacity={k === 2 ? 0.75 : 0.9} />)}
    </g>
  </g>
)

/** at é onde ele senta; flip = -1 o vira para a direita; lag tira os gestos de passo. */
export function Macaque({ s, at: [x, y], size, flip = 1, lag = 0 }: { s: Season; at: Pt; size: number; flip?: number; lag?: number }) {
  const ink = FUR[s]
  const delay = (d: number): CSSProperties => ({ animationDelay: `${num(-d - lag)}s` })
  return (
    <g transform={`translate(${x} ${y}) scale(${size * flip} ${size})`} strokeLinejoin="round">
      <path d="M17 -4C22 -5 25 -2 24 2C22 4 18 3 16 0Z" fill={ink[1]} />
      <g className="yakushima-breath" style={delay(0)}><Fur part={BACK} ink={ink} /></g>
      {/* Pé de lá e o de cá, agarrados ao galho. */}
      <path d="M-6 -3C-10 -2 -15 -2.4 -18 -0.6C-19 0.6 -18 2 -16 1.8L-6 2Z" fill="#1E1A18" />
      <Fur part={THIGH} ink={ink} />
      <path d="M-9 -3.4C-13 -3 -19 -3.4 -22 -1.2C-23 0.4 -22 2.6 -20.4 3.2L-19.4 1.4L-18.6 3.6L-17 1.6L-15.8 3.6L-14 1.4C-11 1.8 -7 1.6 -5 0.6Z" fill={HAND} />
      <g className="yakushima-gaze" style={delay(0)}>
        <Fur part={HEAD} ink={ink} />
        <path d="M-14.6 -53.6C-12 -54.6 -9 -53 -8.6 -49.6C-8.2 -46.4 -8.6 -42.6 -10.6 -40.2C-13 -38 -17 -37.4 -19.4 -38.8C-21.6 -40 -22.4 -42.4 -21.8 -44.2C-20.8 -46 -18.4 -46.6 -17.4 -48C-17 -50 -16.6 -52.6 -14.6 -53.6Z" fill={SKIN[s]} />
        <path d="M-10.6 -40.2C-13 -38 -17 -37.4 -19.4 -38.8C-20.4 -39.4 -21.2 -40.2 -21.6 -41.2C-18 -40 -13.6 -41 -10.4 -44.8C-9.8 -43 -9.8 -41.4 -10.6 -40.2Z" fill="#8E4C44" opacity="0.5" />
        {/* Arcada, olho, narina, boca. */}
        <path d="M-17.6 -49.6C-16 -51 -13 -51 -11 -49.2L-11.4 -48C-13.4 -49.4 -15.6 -49.4 -17.4 -48.4Z" fill="#7A463E" />
        <path d="M-16.4 -47.6C-15.4 -48.6 -13.8 -48.4 -13 -47.2C-14 -46.4 -15.6 -46.4 -16.4 -47.6Z" fill="#2A1712" />
        <circle cx="-15" cy="-47.6" r="0.75" fill="#B87838" />
        <circle cx="-15.1" cy="-47.6" r="0.42" fill="#0E0A08" />
        <circle cx="-14.9" cy="-47.9" r="0.18" fill="#FFFFFF" />
        <path d="M-21.4 -43.8L-20 -43.2M-20.9 -40.6C-18.6 -39.8 -15.6 -40.2 -13.4 -41.8" fill="none" stroke="#5A2C28" strokeWidth="0.6" strokeLinecap="round" />
        <Fur part={CHEEK} ink={ink} />
        <path d="M-5.4 -48.6C-3.4 -50.2 -1.2 -49 -1.4 -46.4C-1.6 -44.4 -3.4 -43.4 -4.8 -44.4Z" fill="#A8685C" />
        <path d="M-4.6 -47.6C-3.4 -48.4 -2.4 -47.6 -2.6 -46.2" fill="none" stroke="#5E342E" strokeWidth="0.6" />
      </g>
      <g className="yakushima-arm" style={delay(4)}>
        <Fur part={ARM} ink={ink} />
        <path d="M-17 -20.6C-20 -21 -23.4 -20 -25 -17.6C-25.4 -16 -24.6 -14.6 -23.6 -14L-22.8 -15.6L-22.2 -13.4L-20.8 -15L-20 -13.2L-18.4 -15.4L-16.6 -15.6Z" fill={HAND} />
      </g>
    </g>
  )
}
