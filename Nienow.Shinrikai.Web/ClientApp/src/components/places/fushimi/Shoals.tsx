import type { CSSProperties } from 'react'
import { noise, num, pt, useDef, type Pt } from '../../battle/art'
import { field, speck, tuft } from './layout'

/**
 * Urokogumo do fim da tarde de outono: cardumes de escamas, cada um com o seu tamanho, rumo e aperto, que ondulam e se
 * desfazem em véu na beirada, com o azul aberto entre eles. O sol está baixo e à esquerda: a cor vem de gradientes
 * centrados nele, e só o que ele alcança tem a barriga acesa.
 */
type Shoal = { at: Pt; rx: number; ry: number; tilt: number; cell: number; seed: number; ripple: number }
const SHOALS: Shoal[] = [
  { at: [690, 26], rx: 235, ry: 50, tilt: -7, cell: 13, seed: 900, ripple: 1.1 },
  { at: [130, 52], rx: 235, ry: 58, tilt: -10, cell: 10, seed: 3100, ripple: 0.9 },
  { at: [246, 152], rx: 165, ry: 25, tilt: -9, cell: 5.6, seed: 5300, ripple: 1.3 },
  { at: [452, 92], rx: 105, ry: 25, tilt: -15, cell: 6.6, seed: 7500, ripple: 1.2 },
  { at: [902, 66], rx: 112, ry: 19, tilt: 7, cell: 6, seed: 9700, ripple: 1.5 },
  { at: [668, 116], rx: 84, ry: 13, tilt: -5, cell: 4.4, seed: 11900, ripple: 1.4 },
  { at: [1100, 60], rx: 130, ry: 40, tilt: 10, cell: 9, seed: 14100, ripple: 1 },
]

type Scale = { c: Pt; r: number; long: number; flat: number; seed: number; firm: number }
/** Escamas de um cardume; firm vai de 0, na beirada que se desfaz, a 1 no miolo. */
const spread = ({ at, rx, ry, tilt, cell, seed, ripple }: Shoal) => {
  const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)]
  const [rows, cols] = [Math.ceil((ry * 1.25) / cell), Math.ceil((rx * 1.2) / (cell * 1.7))]
  return Array.from({ length: (2 * rows + 1) * (2 * cols + 1) }, (_, k): Scale => {
    const [i, j] = [(k % (2 * cols + 1)) - cols, Math.floor(k / (2 * cols + 1)) - rows]
    const own = seed + k * 1.31
    const x = (i + (j % 2) * 0.5) * cell * 1.7 + (noise(own) - 0.5) * cell * 1.1
    // As fileiras sobem e descem juntas, em ondas atravessadas ao vento.
    const y = j * cell * 0.98 + Math.sin(x / (cell * 6.4) + j * 0.55 + seed) * cell * ripple * 0.7 + (noise(own + 1) - 0.5) * cell * 0.5
    const patch = field(x / (cell * 8) + 20, y / (cell * 3.6) + 20, seed)
    const firm = Math.min(1, 1.12 - (x / rx) ** 2 - (y / ry) ** 2 + (patch - 0.5) * 2.3)
    const crest = 0.5 + 0.5 * Math.sin(x / (cell * 6.4) + j * 0.55 + seed + 1.2)
    return { c: [at[0] + x * cos - y * sin, at[1] + x * sin + y * cos], r: cell * (0.3 + 0.5 * Math.max(0, firm) + 0.34 * crest * noise(own + 2)), long: noise(own + 3) < 0.2 ? 1.7 : 1, flat: 0.4 + noise(own + 4) * 0.18, seed: own * 3, firm }
  }).filter((s) => s.firm > 0)
}

const DRAWN = SHOALS.map((shoal) => {
  const all = spread(shoal)
  const firm = all.filter((s) => s.firm > 0.2)
  // O gomo da escama, deslocado na direção da luz e encolhido por k.
  const layer = (list: Scale[], dx: number, dy: number, k: number, jag: number) => list.map(({ c: [x, y], r, long, flat, seed }) =>
    tuft([x + r * dx * long, y + r * dy * flat], r * k * long, r * k * flat, seed, 9, jag)).join('')
  // Na beirada a escama vira fiapo: riscos finos e tortos, esticados pelo vento.
  const fray = all.filter((s) => s.firm < 0.36).map(({ c: [x, y], r, seed }) => [0, 1].map((j) => {
    const [l, h] = [r * (1.8 + noise(seed + j) * 3.4), (noise(seed + j + 5) - 0.5) * r * 1.6]
    return `M${pt([x - l, y + h])}Q${pt([x - l * 0.2, y + h - r * 0.5])} ${pt([x + l, y + h - r * (0.1 + noise(seed + j + 8) * 0.7)])}Q${pt([x, y + h - r * 0.12])} ${pt([x - l, y + h])}Z`
  }).join('')).join('')
  return {
    ...shoal, fray,
    back: layer(firm, 0.14, -0.34, 1.06, 0.6), body: layer(firm, 0, 0, 0.94, 0.65),
    belly: layer(firm.filter((s) => s.firm > 0.3), -0.14, 0.26, 0.7, 0.7), glint: layer(firm.filter((s) => s.firm > 0.45), -0.32, 0.46, 0.36, 0.8),
    // Farelo entre as escamas do miolo.
    crumbs: firm.filter((_, k) => k % 4 === 0).map(({ c: [x, y], r }) => speck([x + r * 1.1, y + r * 0.45])).join(''),
  }
})

/**
 * Faixa de altocúmulo quase no horizonte: um rolo comprido que afina nas pontas, de lombo em gomos e barriga lisa, com
 * os vincos por onde ele começa a se partir.
 */
type Band = { a: Pt; b: Pt; h: number; seed: number; n: number }
const BANDS: Band[] = [
  { a: [-30, 190], b: [352, 171], h: 8.5, seed: 16300, n: 30 },
  { a: [96, 206], b: [372, 196], h: 5, seed: 16700, n: 26 },
  { a: [588, 141], b: [772, 104], h: 4.6, seed: 17100, n: 18 },
]
const rolled = ({ a, b, h, seed, n }: Band) => {
  const axis = (t: number, up: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * 7 + seed) * h * 0.4 - up]
  const thick = (t: number) => h * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.6 * (0.55 + 0.75 * field(t * 7, 3, seed))
  const steps = Array.from({ length: n + 1 }, (_, k) => k / n)
  const back = steps.map((t, k) => {
    if (k === 0) return `M${pt(axis(0, 0))}`
    const r = num(Math.hypot((b[0] - a[0]) / n, thick(t)) * 0.62)
    return `A${r} ${r} 0 0 1 ${pt(axis(t, thick(t)))}`
  }).join('')
  const under = (k: number) => [...steps].reverse().map((t) => `L${pt(axis(t, -thick(t) * k))}`).join('')
  const creases = steps.filter((_, k) => k > 1 && k < n - 1 && noise(seed + k + 50) < 0.62).map((t) => {
    const w = thick(t)
    return `M${pt(axis(t, w * 0.9))}Q${pt(axis(t + 0.3 / n, 0))} ${pt(axis(t - 0.35 / n, -w * 0.42))}`
  }).join('')
  const lit = `M${pt(axis(0.02, 0))}${steps.slice(1).map((t) => `L${pt(axis(t, thick(t) * (0.1 + 0.22 * noise(seed + t * 90))))}`).join('')}${under(0.5)}Z`
  // Fio aceso na barriga e na ponta virada para o sol.
  const rim = `M${steps.map((t) => pt(axis(t, -thick(t) * 0.5))).join('L')}`
  return { body: `${back}${under(0.5)}Z`, lit, creases, rim }
}
const ROLLED = BANDS.map(rolled)
// Barras finas de estrato rente ao monte.
const STREAKS = [[40, 224, 110, 4], [240, 230, 110, 3], [110, 252, 150, 4], [20, 264, 90, 3]]

/** Paradas de cor de cada camada, do sol para longe: [distância, cor, opacidade]. */
const INKS: Record<string, [number, string, number][]> = {
  back: [[0, '#D88E74', 0.5], [0.45, '#A87C94', 0.42], [1, '#6E76A8', 0.36]],
  body: [[0, '#FFD092', 0.9], [0.4, '#EBAE98', 0.76], [0.75, '#BE9EB2', 0.62], [1, '#A29CC0', 0.5]],
  belly: [[0, '#FFEDB4', 1], [0.45, '#FFD29A', 0.88], [0.78, '#F6BC9C', 0.5], [1, '#E0A8A4', 0.06]],
  glint: [[0, '#FFFBE4', 1], [0.38, '#FFF0C4', 0.8], [0.66, '#FFDFB4', 0.16], [0.8, '#FFDFB4', 0]],
  haze: [[0, '#FFE2AC', 0.4], [0.5, '#E6B8A4', 0.22], [1, '#A8A0C4', 0.14]],
}

export function AutumnShoals() {
  const def = useDef()
  const ink = (name: string) => def.url(`fi-shoal-${name}`)
  return (
    <g>
      <defs>
        {Object.entries(INKS).map(([name, stops]) => (
          <radialGradient key={name} id={def.id(`fi-shoal-${name}`)} gradientUnits="userSpaceOnUse" cx="84" cy="226" r="900">
            {stops.map(([at, color, o]) => <stop key={at} offset={at} stopColor={color} stopOpacity={o} />)}
          </radialGradient>
        ))}
        <radialGradient id={def.id('fi-shoal-veil')}>
          <stop offset="0" stopColor="#F2CDB4" stopOpacity="0.34" />
          <stop offset="0.65" stopColor="#E8BCB0" stopOpacity="0.17" />
          <stop offset="1" stopColor="#D8B0B8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[0, 1].map((part) => (
        <g key={part} className="fi-sky-drift" style={{ '--dx': `${part ? 20 : 34}px`, animationDuration: `${part ? 130 : 100}s` } as CSSProperties}>
          {DRAWN.filter((_, k) => k % 2 === part).map((s) => <Swarm key={s.seed} s={s} ink={ink} />)}
        </g>
      ))}
      <g className="fi-sky-drift" style={{ '--dx': '-16px', animationDuration: '150s' } as CSSProperties}>
        <path d={STREAKS.map(([x, y, rx, ry], k) => tuft([x, y], rx, ry, 1900 + k * 13, 13, 0.55)).join('')} fill="#C98A86" opacity="0.42" />
        <path d={STREAKS.map(([x, y, rx, ry], k) => tuft([x - 6, y + ry * 0.5], rx * 0.9, ry * 0.5, 1950 + k * 13, 13, 0.55)).join('')} fill={ink('belly')} />
        {ROLLED.map((r, k) => (
          <g key={k}>
            <path d={r.body} fill={ink('body')} />
            <path d={r.creases} fill="none" stroke={ink('back')} strokeWidth="1.3" strokeLinecap="round" />
            <path d={r.lit} fill={ink('belly')} />
            <path d={r.rim} fill="none" stroke={ink('glint')} strokeWidth="3.4" strokeLinecap="round" opacity="0.3" />
            <path d={r.rim} fill="none" stroke={ink('glint')} strokeWidth="1.1" strokeLinecap="round" />
          </g>
        ))}
      </g>
    </g>
  )
}

/** Um cardume: o véu em que ele se desfaz, as costas na sombra, o corpo e a barriga que o sol alcança. */
function Swarm({ s, ink }: { s: (typeof DRAWN)[number]; ink: (name: string) => string }) {
  const def = useDef()
  return (
    <g>
      <ellipse transform={`translate(${pt(s.at)}) rotate(${s.tilt})`} rx={num(s.rx * 1.2)} ry={num(s.ry * 1.4)} fill={def.url('fi-shoal-veil')} />
      <path d={s.fray} fill={ink('haze')} />
      <path d={s.back} fill={ink('back')} />
      <path d={s.body} fill={ink('body')} />
      <path d={s.crumbs} stroke={ink('body')} strokeWidth={num(s.cell * 0.26)} strokeLinecap="round" />
      <path d={s.belly} fill={ink('belly')} />
      <path d={s.glint} fill={ink('glint')} />
    </g>
  )
}
/** Contorno das escamas para o luar (NightClouds). */
export const SHOAL_BODY = [0, 1].map((part) => DRAWN.filter((_, k) => k % 2 === part).map((s) => s.body).join(''))
