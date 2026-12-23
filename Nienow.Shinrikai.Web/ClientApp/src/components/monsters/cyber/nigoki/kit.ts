import { pt, type Pt } from '../../../battle/art'
import { inked, type Mark } from './ink'

/** Dobra própria de um espinho ou de uma garra: o pivô, o quanto levanta (graus) e a vez dele na onda. */
export type Hinge = { at: Pt; lift: number; k: number }
/** Módulo do Nigōki, desenhado já no lugar, na escala da figura (466 x 444). */
export type Module = {
  /** A junta que o leva. */
  slot: string
  /** Degrau em que cai; sem ele, fica até o fim. */
  from?: number
  /** Degrau em que o que o cobre começa a abrir; antes dele, nem é desenhado. */
  opens?: number
  marks: Mark[]
  /** O que muda com o degrau, por cima das marcas. */
  live?: (n: number) => string
  hinge?: Hinge
  /** Juntas que só este osso ganha na derrota (Rig), de fora para dentro: de pé, o membro é uma peça só; caído, dobra osso por osso. */
  folds?: string[]
  /** A vez do cristal na onda de energia e o clarão dele (centro e raio). */
  surge?: number
  halo?: [Pt, number]
  /** Some em brasas em vez de cair. */
  burns?: boolean
  /** Sem a tinta em volta, ou com ela fina. */
  bare?: boolean
  thin?: boolean
  /** Centro, eixo maior e meia espessura; sem eles, saem das chapas (measure). */
  c?: Pt
  axis?: number
  w?: number
}

const INK = '#0F1013'
/** Penas que são chapa, e por isso têm tinta em volta; as outras de preenchimento são detalhe dentro delas. */
const PLATES = new Set<Mark[0]>(['face', 'mid', 'panel', 'slab', 'gun', 'dark', 'bone', 'violet', 'navy', 'azure', 'rust', 'ink'])
const LINES = new Set<Mark[0]>(['rim', 'edge'])
/** No espinho, a linha apagada é o fio de baixo, solto da chapa. */
const THORN_LINES = new Set<Mark[0]>(['rim', 'edge', 'dim'])
/** O violeta é translúcido: leva um fundo da própria cor, para não escurecer na tinta. */
const VIOLET = new Set<Mark[0]>(['violet'])
const joined = (marks: Mark[], pens: Set<Mark[0]>) => marks.filter(([pen]) => pens.has(pen)).map(([, d]) => d).join('')
/** Tinta só em volta das chapas da própria peça: qualquer fundo a mais sobra como mancha quando a vizinha cai. */
const outline = (marks: Mark[], lines = LINES, w = 4.4) => `<path d="${joined(marks, PLATES)}" fill="${INK}" fill-rule="nonzero" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/><path d="${joined(marks, lines)}" fill="none" stroke="${INK}" stroke-width="${w * 0.9}" stroke-linecap="round" stroke-linejoin="round"/><path d="${joined(marks, VIOLET)}" fill="#4F5380"/>`

const PAIR = /(-?[\d.]+) (-?[\d.]+)/g
/** Pontos do caminho; do arco, só a chegada. */
const pointsOf = (d: string) => [...d.replace(/A[\d.]+ [\d.]+ \d \d \d /g, 'L').replace(/a[^A-Za-z]*/g, '').matchAll(PAIR)].map(([, x, y]): Pt => [Number(x), Number(y)])
/** Centro, eixo maior em graus e meia espessura do módulo, para ele cair deitado. */
const measure = ({ marks, c, axis, w }: Module) => {
  if (c != null && axis != null && w != null) return { c, axis, w }
  const ps = pointsOf(joined(marks, PLATES) || marks.map(([, d]) => d).join(''))
  const mean = (get: (p: Pt) => number) => ps.reduce((sum, p) => sum + get(p), 0) / ps.length
  const [x, y] = [mean((p) => p[0]), mean((p) => p[1])]
  const [xx, yy, xy] = [mean((p) => (p[0] - x) ** 2), mean((p) => (p[1] - y) ** 2), mean((p) => (p[0] - x) * (p[1] - y))]
  const deg = axis ?? (Math.atan2(2 * xy, xx - yy) * 90) / Math.PI
  const [sin, cos] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)]
  const across = ps.map((p) => (p[1] - y) * cos - (p[0] - x) * sin)
  return { c: c ?? ([x, y] as Pt), axis: deg, w: w ?? (Math.max(...across) - Math.min(...across)) / 2 }
}

export type Piece = Omit<Module, 'c' | 'axis' | 'w' | 'marks'> & { id: number; c: Pt; axis: number; w: number; html: (n: number) => string }
let count = 0
export const pieceOf = (module: Module): Piece => {
  const { marks, live, surge, halo, bare, thin, hinge } = module
  // O cristal que acende na sua vez, quando a energia sobe do reator à boca ou desce à ponta da cauda.
  const flash = surge == null ? '' : `<path class="nigo-pulse" style="--k:${surge}" d="${joined(marks, new Set(['azure', 'navy']))}" fill="#DDF7FF" stroke="#8FDCFF" stroke-width="1.6" stroke-linejoin="round"/>`
  const glare = halo == null ? '' : `<circle class="nigo-hum" cx="${halo[0][0]}" cy="${halo[0][1]}" r="${halo[1]}" fill="url(#nigo-halo)"/>`
  const still = (bare ? '' : outline(marks, hinge && THORN_LINES, thin ? 1.8 : undefined)) + inked(marks) + glare + flash
  const cache: string[] = []
  return { ...module, ...measure(module), id: count++, html: live ? (n) => (cache[n] ??= still + live(n)) : () => still }
}

const DOTTED = new Set<Mark[0]>(['bolt', 'hole', 'led'])
const TRIPLE = /(-?[\d.]+) (-?[\d.]+) ([\d.]+)/g
/** Marcas levadas a outro lugar por f, com os pontos na escala k; só para caminhos absolutos e sem arco. */
export const mapped = (marks: Mark[], f: (p: Pt) => Pt, k = 1) => marks.map(([pen, d]): Mark => DOTTED.has(pen)
  ? [pen, d.replace(TRIPLE, (_, x, y, r) => `${pt(f([Number(x), Number(y)]))} ${(Number(r) * k).toFixed(2)}`)]
  : [pen, d.replace(PAIR, (_, x, y) => pt(f([Number(x), Number(y)])))])

const DUSK: Partial<Record<Mark[0], Mark[0]>> = { bone: 'panel', face: 'mid', panel: 'mid', mid: 'slab', rim: 'dim', edge: 'dim', neon: 'glow' }
/** Os tons da subarmadura: aço-canhão, sem o fio claro, para a chapa de fora continuar mandando no contraste. */
export const dusk = (marks: Mark[]) => marks.map(([pen, d]): Mark => [DUSK[pen] ?? pen, d])
