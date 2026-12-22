import type { CSSProperties } from 'react'
import { noise, num, useDef, type Pt } from '../../battle/art'
import { H, speck, SNOW, tuft, W } from './layout'

/**
 * Neve sem vento: quatro lençóis de flocos, do pó distante aos nítidos do meio, e poucos flocos grandes e desfocados
 * rentes ao olho (gradiente, sem filtro). Sobre o monte, véus da nevada que cai longe.
 */
const PERIOD_DX = 50
const flakes = (n: number, seed: number, shape: (p: Pt, k: number) => string) => Array.from({ length: n }, (_, k) => {
  const [x, y] = [noise(seed + k * 3) * (W + 160) - 80, noise(seed + k * 3 + 1) * H]
  return shape([x, y], seed + k) + shape([x - PERIOD_DX, y - H], seed + k)
}).join('')
type Sheet = { d: string; w: number; dur: number; sway: number; opacity: number }
const SHEETS: Sheet[] = [
  { d: flakes(620, 8900, speck), w: 1.5, dur: 30, sway: 5, opacity: 0.6 },
  { d: flakes(340, 9600, speck), w: 2.4, dur: 21, sway: 9, opacity: 0.78 },
  { d: flakes(130, 10400, speck), w: 3.6, dur: 14.5, sway: 14, opacity: 0.9 },
]
// Flocos aglomerados (botan-yuki): cristais grudados, de contorno irregular.
const CLUMPS = flakes(26, 11000, ([x, y], k) => [0, 1, 2].map((j) => tuft([x + (noise(k + j * 5) - 0.5) * 5, y + (noise(k + j * 5 + 1) - 0.5) * 5], 1.6 + noise(k + j) * 1.6, 1.4 + noise(k + j + 2) * 1.3, k * 7 + j, 6, 0.7)).join(''))
const BLURRED = Array.from({ length: 13 }, (_, k) => ({ x: -40 + ((k + noise(k + 11500)) / 13) * W, r: 7 + noise(k + 11520) ** 2 * 13, dur: 5.6 + noise(k + 11540) * 3.6, lag: -noise(k + 11560) * 9, o: 0.4 + noise(k + 11580) * 0.35 }))
// Véus por cima da mata alta, sempre à direita do telhado do portão e acima do primeiro portal.
const VEILS = [[770, 150, 150, 64, 17, -4], [960, 176, 190, 60, 23, -11], [660, 214, 90, 54, 19, -15]]

export function Snowfall() {
  const def = useDef()
  const loop = (dur: number, lag = 0) => ({ animationDuration: `${num(dur)}s`, animationDelay: `${num(lag)}s` })
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-flake')}>
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fi-snowveil')}>
          <stop offset="0" stopColor="#EEF2F8" stopOpacity="0.62" />
          <stop offset="0.6" stopColor="#EEF2F8" stopOpacity="0.24" />
          <stop offset="1" stopColor="#EEF2F8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {VEILS.map(([x, y, rx, ry, dur, lag], k) => (
        <g key={k} transform={`translate(${x} ${y}) skewX(-16)`}>
          <ellipse className="fi-air-veil" style={loop(dur, lag)} rx={rx} ry={ry} fill={def.url('fi-snowveil')} />
        </g>
      ))}
      <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
        {SHEETS.map(({ d, w, dur, sway, opacity }, k) => (
          <g key={k} className="fi-air-swing" style={{ '--sw': `${sway}px`, ...loop(4.6 + k * 1.1, -k * 2) } as CSSProperties}>
            <path className="fi-air-sheet" style={{ '--dx': `${PERIOD_DX}px`, ...loop(dur) } as CSSProperties} d={d} strokeWidth={w} opacity={opacity} />
          </g>
        ))}
      </g>
      <g className="fi-air-swing" style={{ '--sw': '20px', ...loop(6.2) } as CSSProperties}>
        <path className="fi-air-sheet" style={{ '--dx': `${PERIOD_DX}px`, ...loop(10.5) } as CSSProperties} d={CLUMPS} fill={SNOW} />
      </g>
      {/* Shizuri: de tempos em tempos o ramo do cedro solta a neve, que cai em pó. */}
      <g transform="translate(1092 178)">
        <g className="fi-air-powder">
          <ellipse rx="26" ry="20" fill={def.url('fi-flake')} />
          <ellipse cx="6" cy="-26" rx="17" ry="28" fill={def.url('fi-flake')} opacity="0.7" />
          <path d={Array.from({ length: 24 }, (_, k) => speck([(noise(k + 11700) - 0.5) * 46, (noise(k + 11730) - 0.6) * 74])).join('')} fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </g>
      {BLURRED.map((b, k) => (
        <g key={k} transform={`translate(${num(b.x)} -30)`} opacity={num(b.o)}>
          <g className="fi-air-fall" style={{ '--dx': `${num(40 + b.r * 3)}px`, ...loop(b.dur, b.lag) } as CSSProperties}>
            <circle className="fi-air-swing" style={{ '--sw': `${num(10 + b.r)}px`, ...loop(b.dur * 0.42, b.lag) } as CSSProperties} r={num(b.r)} fill={def.url('fi-flake')} />
          </g>
        </g>
      ))}
    </g>
  )
}
