import type { CSSProperties } from 'react'
import { blob, noise, num, pt, type Pt } from '../../battle/art'
import { DUSK } from './coat'
import { StillFlame } from './Flames'
import { blade } from './fur'

/*
 * O que a luta deixa na estrada: tufos de pelo arrancados a cada golpe, sulcos das garras onde ela se firmou e, no ataque, as
 * gotas de fogo que caem do sopro e queimam um instante no chão.
 */
const TUFTS: { from: number; at: Pt; turn: number }[] = [
  { from: 3, at: [446, 306], turn: 12 }, { from: 4, at: [398, 311], turn: -20 }, { from: 5, at: [548, 307], turn: 34 }, { from: 6, at: [472, 315], turn: -8 },
  { from: 7, at: [292, 309], turn: 26 }, { from: 8, at: [430, 319], turn: 48 }, { from: 9, at: [524, 316], turn: -30 }, { from: 10, at: [360, 317], turn: 6 },
  { from: 11, at: [586, 312], turn: -14 },
]
const TUFT_ART = TUFTS.map(({ from }) => {
  const grow = (k: number, w: number, y = 0) => {
    const i = 8200 + from * 20 + k
    const root: Pt = [(noise(i) - 0.5) * 7, y + (noise(i + 200) - 0.5) * 1.6]
    return blade(...root, -14 + 40 * (noise(i + 400) - 0.5), 7 + 7 * noise(i + 600), w, 0.2)
  }
  return { hair: Array.from({ length: 9 }, (_, k) => grow(k, 1.1)).join(''), shade: Array.from({ length: 5 }, (_, k) => grow(k, 1.3, 1.1)).join('') }
})

// Quatro sulcos paralelos por pata, com a terra levantada de um lado.
const gouge = ([x, y]: Pt, len: number, seed: number) => Array.from({ length: 4 }, (_, k) => {
  const [px, py] = [x + k * 1.4 + noise(seed + k), y + k * 1.5]
  return blade(px + len, py + 0.6, 182 + 4 * noise(seed + k + 9), len * (0.8 + 0.3 * noise(seed + k + 18)), 1.3, 0.03)
}).join('')
const GOUGES: { from: number; d: string }[] = [
  { from: 5, d: gouge([322, 303.6], 22, 9001) },
  { from: 8, d: gouge([506, 303.6], 26, 9021) },
  { from: 10, d: gouge([348, 304.4], 34, 9041) },
]

export function Traces({ d, fur }: { d: number; fur: string }) {
  return (
    <g>
      {GOUGES.filter((g) => d >= g.from).map((g) => (
        <g key={g.from}>
          <path d={g.d} fill="#C9B8A4" opacity={0.22} transform="translate(0 1)" />
          <path d={g.d} fill="#120E12" opacity={0.6} />
        </g>
      ))}
      {TUFTS.map(({ from, at, turn }, k) => d >= from && (
        <g key={from} transform={`translate(${pt(at)}) rotate(${turn}) scale(1 .6)`}>
          <g className={d === from ? 'kitsune-tuft-land' : undefined}>
            <path d={TUFT_ART[k].shade} fill={DUSK} opacity={0.5} />
            <path d={TUFT_ART[k].hair} fill={fur} opacity={0.9} />
          </g>
        </g>
      ))}
    </g>
  )
}

const CINDERS: { x: number; y: number; k: number }[] = [
  { x: 196, y: 304, k: 0.2 }, { x: 164, y: 311, k: 0.3 }, { x: 128, y: 303, k: 0.22 }, { x: 104, y: 314, k: 0.34 }, { x: 72, y: 306, k: 0.24 }, { x: 146, y: 320, k: 0.26 },
]
const SCORCH = CINDERS.map(({ x, y, k }) => blob([x, y + 1], 26 * k, 5 * k, 9100 + x, 0.4))

/** Fogo que pinga do sopro: cai, acende na estrada e deixa a queimada, que some com ele. */
export const Cinders = () => (
  <g>
    {CINDERS.map(({ x, y, k }, i) => (
      <g key={x} style={{ '--i': i } as CSSProperties}>
        <path className="kitsune-scorch" d={SCORCH[i]} fill="#120E18" />
        <g transform={`translate(${x} ${num(y - 13 * k)}) scale(${k})`}>
          <g className="kitsune-cinder"><StillFlame /></g>
        </g>
      </g>
    ))}
  </g>
)

// Patada: cada garra deixa um rastro em lua crescente no arco que a pata descreve, com centro no ombro dela (SHOULDER).
const SHOULDER: Pt = [332, 212]
const onArc = (r: number, deg: number): Pt => {
  const a = ((deg + 90) * Math.PI) / 180
  return [SHOULDER[0] + r * Math.cos(a), SHOULDER[1] + r * Math.sin(a)]
}
const crescent = (r: number, from: number, to: number, thick: number) => {
  const [a, b] = [onArc(r, from), onArc(r, to)]
  // A volta tem raio maior: as duas curvas se encontram nas pontas e o meio engrossa.
  return `M${pt(a)}A${r} ${r} 0 0 1 ${pt(b)}A${num(r + thick * 4)} ${num(r + thick * 4)} 0 0 0 ${pt(a)}Z`
}
const SWIPE = [0, 1, 2, 3].map((k) => ({ glow: crescent(78 + k * 6.4, 4 + k * 3, 78 - k * 4, 7), core: crescent(79 + k * 6.4, 12 + k * 3, 70 - k * 4, 3) }))

// Torrões que a pata levanta ao raspar a estrada, todos para a frente dela.
const CLODS = Array.from({ length: 12 }, (_, k) => ({
  d: blob([0, 0], 1.2 + 2 * noise(9901 + k), 1 + 1.4 * noise(9921 + k), 9941 + k * 5, 0.5),
  dx: -30 - 90 * noise(9961 + k),
  dy: -18 - 62 * noise(9981 + k),
}))

export const Swipe = () => (
  <g>
    <g transform="translate(300 300)">
      {CLODS.map(({ d, dx, dy }, k) => (
        <path key={k} className="kitsune-clod" d={d} fill={k % 2 ? '#5A4E54' : '#2E2830'} style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
      ))}
    </g>
    {SWIPE.map(({ glow, core }, k) => (
      <g key={k} className="kitsune-swipe" style={{ transformOrigin: `${SHOULDER[0]}px ${SHOULDER[1]}px`, '--i': k } as CSSProperties}>
        <path d={glow} fill="#4A9BF0" opacity={0.5} />
        <path d={core} fill="#EAF8FF" />
      </g>
    ))}
  </g>
)
