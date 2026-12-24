import { at, frame, noise, num, useDef, type Pt } from '../../battle/art'
import { pick } from '../inari/HillsShape'
import { MOON, W } from './stage'

// Eixo da Via Láctea (amanogawa): passa entre Deneb e Altair e desce até o cume do Fuji, no sudoeste.
const RIVER: Pt[] = [[214, -40], [276, 20], [336, 88], [438, 158]]
// Nuvens de luz ao longo do eixo: posição (0 a 1), desvio, meia largura, meia altura e força. O miolo da galáxia fica
// perto do horizonte, mais largo e mais quente; em cima a faixa afina e esfria.
const COLD = [
  [0.12, -6, 40, 17, 0.34], [0.22, 7, 34, 12, 0.36], [0.31, -9, 30, 12, 0.4], [0.38, 9, 38, 13, 0.36], [0.47, -5, 36, 15, 0.4],
  [0.55, 13, 27, 9, 0.34], [0.62, -13, 32, 11, 0.32], [0.27, 18, 20, 7, 0.24], [0.44, -20, 24, 7, 0.22],
]
const WARM = [[0.52, 3, 40, 16, 0.26], [0.64, 5, 38, 17, 0.34], [0.74, -4, 40, 18, 0.34], [0.84, 7, 36, 16, 0.26], [0.7, 15, 19, 8, 0.24]]
// Nódulos claros e a fenda de poeira escura (a Grande Fenda) que parte a faixa ao meio e abre em ramos.
const KNOTS = [[0.2, 2, 9, 4.4, 0.6], [0.34, -6, 7, 4, 0.55], [0.43, 7, 10, 4.6, 0.55], [0.57, -4, 9, 5, 0.5], [0.66, 8, 11, 5.6, 0.6], [0.75, -8, 8, 4, 0.5]]
const RIFT = [
  [0.28, 1, 19, 3.6, 0.55], [0.38, 1, 23, 4.8, 0.7], [0.49, 3, 24, 5.4, 0.75], [0.6, 1, 25, 6, 0.75], [0.71, 3, 24, 6, 0.65], [0.82, 0, 22, 5, 0.5],
  [0.53, 9, 15, 2.8, 0.55], [0.63, -7, 15, 3, 0.55], [0.43, -5, 13, 2.6, 0.5], [0.69, 12, 12, 2.6, 0.45],
]
const along = (u: number, off: number): Pt => {
  const [x, y] = at(RIVER, u)
  const { nx, ny } = frame(RIVER, u)
  return [x + nx * off, y + ny * off]
}
const tilt = (u: number, seed: number) => {
  const { tx, ty } = frame(RIVER, u)
  return num((Math.atan2(ty, tx) * 180) / Math.PI + pick(seed, -13, 13))
}

// As estrelas miúdas são traços de ponta redonda num path por cor; somem perto da lua, que as afoga, e no horizonte.
type Star = [number, number, number]
const dots = (stars: Star[]) => stars.map(([x, y]) => `M${num(x)} ${num(y)}h.01`).join('')
const seen = ([x, y, k]: Star) => y > 0 && Math.hypot(x - MOON[0], y - MOON[1]) > 42 + noise(k + 1300) * 60 && noise(k + 1500) > y / 190
const FIELD = Array.from({ length: 250 }, (_, k): Star => [noise(k + 3) * W, noise(k + 1053) * 165, k]).filter(seen)
const DUST = Array.from({ length: 320 }, (_, k): Star => [...along(0.08 + noise(k + 600) * 0.8, (noise(k + 660) + noise(k + 960) + noise(k + 1260) - 1.5) * 25), k]).filter(seen)
const every = (n: number, rest: number) => dots(FIELD.filter((s) => s[2] % n === rest))
const TINTS: [string, string, number, number][] = [
  [dots(DUST.filter((s) => s[2] % 4)), '#C4CEEE', 0.4, 0.5],
  [dots(DUST.filter((s) => s[2] % 4 === 0)), '#FBEFDC', 0.6, 0.65],
]
const FAINT: [string, string, number, number][] = [
  [every(5, 0) + every(5, 1), '#A9B8E4', 0.55, 0.6],
  [every(5, 2), '#DDE6FF', 0.8, 0.75],
  [every(10, 3), '#FFE3BC', 0.9, 0.75],
  [every(10, 8), '#F4F6FF', 1.15, 0.85],
]

const TRIANGLE_LINES = 'M208 18L330 70L262 6Z'

/** O céu parado: o fundo de estrelas e a Via Láctea, que as nuvens apagam. */
export function Stars({ s }: { s: number }) {
  const def = useDef()
  const band = (list: number[][], fill: string) => list.map(([u, off, rx, ry, o]) => (
    <ellipse key={`${u} ${off}`} rx={rx} ry={ry} transform={`translate(${along(u, off).map(num).join(' ')}) rotate(${tilt(u, u * 90 + off)})`} fill={def.url(fill)} opacity={o} />
  ))
  const ink = (list: [string, string, number, number][]) => list.map(([d, stroke, width, o]) => <path key={stroke} d={d} stroke={stroke} strokeWidth={width} opacity={o} />)
  return (
    <g>
      <defs>
        {[['cold', '#9FB0E6', '#7084C6'], ['warm', '#E6CFC6', '#9C8CC0'], ['knot', '#FFF6EA', '#C8CCF0'], ['rift', '#0A1030', '#101942']].map(([id, core, edge]) => (
          <radialGradient key={id} id={def.id(`stars-${id}`)}>
            <stop offset="0" stopColor={core} stopOpacity={0.8} />
            <stop offset=".45" stopColor={edge} stopOpacity={0.34} />
            <stop offset="1" stopColor={edge} stopOpacity={0} />
          </radialGradient>
        ))}
      </defs>
      {s < 2 && (
        <g opacity={s ? 0.55 : 1}>
          {band(COLD, 'stars-cold')}
          {band(WARM, 'stars-warm')}
          {band(RIFT, 'stars-rift')}
          {band(KNOTS, 'stars-knot')}
          <g strokeLinecap="round">{ink(TINTS)}</g>
          <path d={TRIANGLE_LINES} fill="none" stroke="#C8D0F0" strokeWidth={0.3} opacity={0.14} strokeDasharray="1 3" />
        </g>
      )}
      <g strokeLinecap="round" opacity={[1, 0.85, 0.6, 0.4][s]}>{ink(FAINT)}</g>
    </g>
  )
}

/** Clarão frio do horizonte e os estratos baixos que o cortam atrás das serras. */
const STRATA = [[250, 171, 96, 2.6], [330, 180, 120, 3], [560, 160, 110, 2.8], [640, 172, 90, 3.4], [500, 184, 130, 3]]
export function Horizon({ dawn }: { dawn: boolean }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('stars-strata')}>
          <stop offset="0" stopColor={dawn ? '#FFD0B0' : '#8494C8'} stopOpacity={dawn ? 0.5 : 0.26} />
          <stop offset="1" stopColor={dawn ? '#FFD0B0' : '#8494C8'} stopOpacity={0} />
        </radialGradient>
      </defs>
      {STRATA.map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('stars-strata')} />)}
    </g>
  )
}
