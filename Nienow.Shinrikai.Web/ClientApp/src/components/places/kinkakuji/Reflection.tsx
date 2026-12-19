import type { CSSProperties } from 'react'
import { noise, num, useDef } from '../../battle/art'
import { PALETTE, type Season } from './layout'

/**
 * O ouro do pavilhão na água. Folha de ouro reflete quase como espelho: o reflexo dele fica mais vivo que o da mata,
 * espalha uma luz quente na água em volta, e as ondas o quebram em faixas: o cavado escuro corta o ouro, a crista
 * acende em riscos, os pontos mais claros se esticam para baixo e uns poucos cintilam com o sol.
 *
 * O reflexo espelha em torno de y = 864 - y (a margem em 432): as faixas abaixo são o 2º andar (318–362), o 3º
 * (247–283) e a fênix (175–203) espelhados, com a face leste à direita.
 */
type Band = { x0: number; x1: number; y0: number; y1: number }
const BANDS: Band[] = [
  { x0: 642, x1: 868, y0: 503, y1: 546 },
  { x0: 694, x1: 812, y0: 581, y1: 617 },
  { x0: 746, x1: 772, y0: 661, y1: 689 },
]
// Linhas dos guarda-corpos e das testeiras douradas espelhadas: onde a crista da onda acende mais.
const RAILS: Band[] = [
  { x0: 612, x1: 905, y0: 503, y1: 518 },
  { x0: 674, x1: 828, y0: 581, y1: 592 },
  { x0: 576, x1: 936, y0: 548, y1: 553 },
  { x0: 633, x1: 862, y0: 621, y1: 626 },
]

// Força de cada efeito por estação: a névoa da primavera abafa, o sol do verão e a luz rasante do outono acendem, e a
// neve do inverno devolve uma luz fria e clara que deixa o ouro nítido.
const GLOW = [0.2, 0.3, 0.34, 0.22]
const CRESTS = [0.55, 0.85, 0.8, 0.7]
const SPARKS = [0.4, 1, 0.85, 0.75]
const TROUGH = ['#2E4A40', '#1E4038', '#33402E', '#3E4A50']

// Cavados: riscos escuros e horizontais que atravessam o ouro em fileiras, mais juntos ao longe (perto da margem).
const troughs = ({ x0, x1, y0, y1 }: Band, seed: number) => {
  let d = ''
  for (let y = y0 + 1.5, k = 0; y < y1; y += 2.4 + (y - 432) * 0.02 + noise(seed + k) * 1.2, k++) {
    for (let x = x0 + noise(seed + k * 3) * 30; x < x1; x += 22 + noise(seed + k * 7 + x) * 46) {
      const len = Math.min(x1 - x, 4 + noise(seed + k * 11 + x) * 16)
      d += `M${num(x)} ${num(y)}h${num(len)}`
    }
  }
  return d
}

// Cristas: riscos curtos de luz, sorteados dentro das faixas, em três grupos que cintilam fora de passo.
const crests = (bands: Band[], count: number, seed: number) => Array.from({ length: 3 }, (_, g) => bands.map(({ x0, x1, y0, y1 }, b) =>
  Array.from({ length: Math.round((count * (x1 - x0)) / 240) }, (_, k) => {
    const i = seed + g * 1000 + b * 100 + k
    return `M${num(x0 + noise(i) * (x1 - x0))} ${num(y0 + noise(i + 0.5) * (y1 - y0))}h${num(2 + noise(i + 0.7) * 9)}`
  }).join('')).join(''))

// Arrastos: a luz dos pontos mais claros esticada para baixo pelas ondas, numa coluna de risquinhos horizontais que
// encurtam até sumir.
const SMEARS = Array.from({ length: 34 }, (_, k) => {
  const { x0, x1 } = RAILS[k % 3 === 0 ? 1 : 0]
  const x = x0 + noise(k + 300) * (x1 - x0)
  const y = (k % 3 === 0 ? 586 : 513) + noise(k + 301) * 24
  const reach = 7 + noise(k + 302) * 7
  return Array.from({ length: 5 }, (_, j) => `M${num(x - (reach * (5 - j)) / 10)} ${num(y + j * 2.6)}h${num((reach * (5 - j)) / 5)}`).join('')
}).join('')

// Cintilas: o sol batendo no ouro e voltando da crista de uma onda, com a cruz de luz.
const SPARK_AT: [number, number, number][] = [
  [672, 506, 1], [718, 509, 0.8], [786, 507, 1.1], [838, 510, 0.7], [700, 540, 0.6],
  [742, 581, 0.9], [778, 583, 0.7], [753, 664, 1.2], [626, 552, 0.6], [880, 553, 0.7],
]
const spark = (r: number) => `M${-r * 6} 0Q0 ${-r * 0.5} ${r * 6} 0Q0 ${r * 0.5} ${-r * 6} 0ZM0 ${-r * 3}Q${r * 0.4} 0 0 ${r * 3}Q${-r * 0.4} 0 0 ${-r * 3}Z`

/** Luz do ouro espalhada na água, por baixo do pavilhão e da mata (vem logo depois do reflexo). */
export function GoldGlow({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('kk-gold-glow')} cx=".5" cy=".3" r=".6">
          <stop offset="0" stopColor={PALETTE.goldLight[s]} stopOpacity={GLOW[s]} />
          <stop offset=".45" stopColor={PALETTE.gold[s]} stopOpacity={GLOW[s] * 0.5} />
          <stop offset="1" stopColor={PALETTE.gold[s]} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kk-gold-column')} cx=".5" cy=".15" r=".85">
          <stop offset="0" stopColor={PALETTE.goldLight[s]} stopOpacity={GLOW[s] * 0.9} />
          <stop offset=".5" stopColor={PALETTE.gold[s]} stopOpacity={GLOW[s] * 0.45} />
          <stop offset="1" stopColor={PALETTE.gold[s]} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx="756" cy="540" rx="230" ry="110" fill={def.url('kk-gold-glow')} />
      {/* Coluna de luz sob os andares dourados, mais acesa junto da margem e esgarçada para baixo. */}
      <ellipse cx="756" cy="580" rx="150" ry="130" fill={def.url('kk-gold-column')} />
    </g>
  )
}

/** As ondas sobre o ouro refletido: cavados, cristas acesas, arrastos e cintilas (por cima do lago). */
export function GoldRipples({ s }: { s: Season }) {
  return (
    <g pointerEvents="none">
      <path d={BANDS.map((b, k) => troughs(b, 40 + k * 50)).join('')} stroke={TROUGH[s]} strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
      <path d={SMEARS} stroke={PALETTE.goldLight[s]} strokeWidth={0.8} strokeLinecap="round" opacity={CRESTS[s] * 0.5} />
      {crests(BANDS, 18, 500).map((d, g) => (
        <path key={g} className="kk-gold-glint" d={d} stroke={PALETTE.goldLight[s]} strokeWidth={0.9} strokeLinecap="round" opacity={CRESTS[s] * 0.8} style={{ animationDelay: `${g * -1.2}s` }} />
      ))}
      {crests(RAILS, 40, 900).map((d, g) => (
        <path key={g} className="kk-gold-glint" d={d} stroke="#FFFBEA" strokeWidth={0.7} strokeLinecap="round" opacity={CRESTS[s]} style={{ animationDelay: `${g * -1.2 - 0.6}s` }} />
      ))}
      {SPARK_AT.map(([x, y, r], k) => (
        <g key={k} transform={`translate(${x} ${y})`} opacity={SPARKS[s]}>
          <path className="kk-gold-spark" d={spark(r)} fill="#FFFDF2" style={{ animationDelay: `${num(noise(k + 320) * -5)}s`, '--spark': `${num(4 + noise(k + 321) * 3)}s` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}
