import { noise, num, useDef, type Pt } from '../../battle/art'
import { MOON, NIGHT } from './layout'
import { lerp, pick, W } from './HillsShape'

/*
 * Céu de antes da aurora, olhando para o leste: a Via Láctea desce do zênite para a esquerda, a Ursa Maior (hokuto) sobe
 * em pé a nordeste e as Plêiades (subaru) ficam altas. Só um punhado de estrelas pisca; o resto é traço de ponta redonda
 * num path por cor.
 */

// Eixo da Via Láctea, do alto da cena até a serra da esquerda.
const RIVER: [Pt, Pt] = [[286, -24], [96, 156]]
const along = (u: number, off: number): Pt => [lerp(RIVER[0][0], RIVER[1][0], u) + off * 0.69, lerp(RIVER[0][1], RIVER[1][1], u) + off * 0.73]
const RIVER_TILT = -43.5
// Nuvens de luz [posição no eixo, desvio, rx, ry, opacidade] e a fenda escura que divide o rio.
const GLOWS = [
  [0.1, 2, 62, 38, 0.3], [0.27, -7, 46, 30, 0.34], [0.43, 8, 50, 34, 0.32], [0.6, -3, 44, 28, 0.28], [0.79, 5, 46, 26, 0.22], [0.96, 0, 40, 22, 0.16],
  [0.21, 14, 24, 11, 0.26], [0.33, -15, 24, 10, 0.24], [0.5, 15, 20, 10, 0.24], [0.55, -11, 28, 11, 0.24], [0.7, 12, 22, 9, 0.2],
]
const RIFT = [[0.18, 1, 26, 5, 0.55], [0.31, 4, 24, 7, 0.6], [0.44, -2, 22, 6, 0.55], [0.56, 3, 20, 5, 0.5], [0.68, 0, 24, 4, 0.4], [0.38, 11, 15, 3.4, 0.45]]

type Star = [number, number, number]
// Fora do brilho da lua, raleando para a serra e atrás da criatura.
const seen = ([x, y, k]: Star) =>
  Math.hypot(x - MOON[0], y - MOON[1]) > 46 && noise(k + 1300) > y / 210 && !(x > 226 && x < 540 && y > 58 && noise(k + 1500) < 0.72)
const FIELD = Array.from({ length: 300 }, (_, k): Star => [noise(k + 700) * W, noise(k + 1900) * 168, k]).filter(seen)
const DUST = Array.from({ length: 260 }, (_, k): Star => {
  const spread = (noise(k + 2300) + noise(k + 2700) - 1) * 26
  return [...along(noise(k + 3100), spread), k]
}).filter(([x, y]) => y > 0 && y < 150 && x > 0)
const dots = (stars: Star[]) => stars.map(([x, y]) => `M${num(x)} ${num(y)}h.01`).join('')
const every = (n: number, rest: number) => dots(FIELD.filter((s) => s[2] % n === rest))
// Magnitudes e cores: a maioria fraca e azulada, poucas fortes, algumas alaranjadas.
const TINTS: [string, string, number, number][] = [
  [dots(DUST), '#C6D0F2', 0.45, 0.5],
  [every(5, 0) + every(5, 1), '#AEBCE8', 0.6, 0.6],
  [every(5, 2), '#DDE6FF', 0.85, 0.75],
  [every(10, 3), '#FFE3BC', 0.95, 0.8],
  [every(10, 8), '#F4F6FF', 1.2, 0.9],
  [every(20, 4), '#FFC79A', 1, 0.75],
]

// Hokuto em pé, a concha para cima; Subaru, sete pontos juntos num véu azul.
const DIPPER: Pt[] = [[62, 26], [44, 31], [40, 50], [57, 52], [60, 68], [66, 82], [58, 100]]
const SUBARU: Pt[] = [[418, 24], [421.6, 22.4], [420.4, 26.6], [424, 25.2], [422.6, 28.4], [416.4, 27.2], [425.8, 22.8]]
// As que piscam, espalhadas para nenhuma ficar atrás do rosto da criatura.
const TWINKLES: [number, number, number, string][] = [
  [62, 26, 1.1, '#FFE6C4'], [58, 100, 1, '#DCE6FF'], [40, 50, 0.9, '#F4F6FF'], [22, 84, 0.7, '#DCE6FF'], [104, 14, 0.8, '#FFF1DC'], [212, 40, 0.9, '#DCE6FF'],
  [168, 96, 0.7, '#FFF1DC'], [318, 20, 0.8, '#FFD9B0'], [372, 44, 0.7, '#DCE6FF'], [476, 16, 1, '#F4F6FF'], [640, 24, 0.9, '#DCE6FF'], [664, 92, 0.8, '#FFE6C4'], [628, 126, 0.6, '#DCE6FF'],
]
const GLINTS = TWINKLES.filter(([, , r]) => r >= 0.9).map(([x, y, r]) => `M${num(x - r * 3)} ${y}h${num(r * 6)}M${x} ${num(y - r * 3)}v${num(r * 6)}`).join('')

/** Estrelas, constelações e a Via Láctea; somem no amanhecer. */
export function SkyStars({ s }: { s: number }) {
  const def = useDef()
  const band = (list: number[][], fill: string) => list.map(([u, off, rx, ry, o]) => (
    <ellipse key={u} rx={rx} ry={ry} transform={`translate(${along(u, off).map(num).join(' ')}) rotate(${num(RIVER_TILT + pick(u * 100, -16, 16))})`} fill={def.url(fill)} opacity={o} />
  ))
  return (
    <g className="inari-dawn" opacity={NIGHT[s]}>
      <defs>
        <radialGradient id={def.id('inari-sky-river')}>
          <stop offset="0" stopColor="#A9B6E6" stopOpacity={0.62} />
          <stop offset=".5" stopColor="#7F8FCB" stopOpacity={0.26} />
          <stop offset="1" stopColor="#7F8FCB" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('inari-sky-rift')}>
          <stop offset="0" stopColor="#0C1330" stopOpacity={0.75} />
          <stop offset=".6" stopColor="#0C1330" stopOpacity={0.34} />
          <stop offset="1" stopColor="#0C1330" stopOpacity={0} />
        </radialGradient>
      </defs>
      {band(GLOWS, 'inari-sky-river')}
      {band(RIFT, 'inari-sky-rift')}
      <g fill="none" strokeLinecap="round">
        {TINTS.map(([d, stroke, width, o]) => <path key={stroke} d={d} stroke={stroke} strokeWidth={width} opacity={o} />)}
        <path d={DIPPER.map(([x, y]) => `M${x} ${y}h.01`).join('')} stroke="#EEF3FF" strokeWidth={1.7} opacity={0.9} />
        <path d={SUBARU.map(([x, y]) => `M${x} ${y}h.01`).join('')} stroke="#DDE8FF" strokeWidth={0.9} opacity={0.85} />
        <path d={GLINTS} stroke="#EEF3FF" strokeWidth={0.25} opacity={0.6} />
      </g>
      <ellipse cx="421" cy="25.4" rx="11" ry="8" fill={def.url('inari-sky-river')} opacity={0.4} />
      {[0, 1, 2].map((beat) => (
        <g key={beat} className="inari-star" style={{ animationDelay: `${-beat * 1.13}s` }}>
          {TWINKLES.filter((_, k) => k % 3 === beat).map(([x, y, r, fill]) => <circle key={x} cx={x} cy={y} r={r} fill={fill} />)}
        </g>
      ))}
    </g>
  )
}
