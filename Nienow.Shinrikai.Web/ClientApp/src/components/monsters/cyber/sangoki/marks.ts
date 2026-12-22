import { add, pt, shade, type Pt } from '../../../battle/art'
import { lerp } from '../../parts/Skeleton'
import { inked, type Mark } from '../nigoki/ink'

// Marcas da armadura: o tom de cada lado, o deslocamento e a chapa comum.

/** Tom da peça: a do lado de lá escurece; com ele desligado (off), o azul apaga. */
export type Light = { far?: boolean; off?: boolean }
const HEX = /#[0-9A-Fa-f]{6}\b/g
const isBlue = (hex: string) => parseInt(hex.slice(5), 16) - parseInt(hex.slice(1, 3), 16) > 70
export const lit = (svg: string, { far, off }: Light) => svg
  .replace(HEX, (c) => shade(c, (far ? 0.5 : 1) * (off && isBlue(c) ? 0.3 : 1)))
  .replace(/url\(#nigo-(\w+)\)/g, (_, id) => `url(#sango-${id}${far ? '-far' : off && id === 'azure' ? '-off' : ''})`)

/** Marcas soltas (desenhadas já no lugar) com o tom pedido. */
export const drawn = (marks: Mark[], light: Light) => lit(inked(marks), light)

const POINT = /(-?[\d.]+) (-?[\d.]+)/g
/** As marcas de pontos vão em trincas, com o raio depois do ponto. */
const TRIPLE = /(-?[\d.]+) (-?[\d.]+)( [\d.]+)/g
const DOTTED = new Set(['bolt', 'hole', 'led'])
/** Marcas deslocadas; só para caminhos absolutos e sem arco. */
export const moved = (marks: Mark[], by: Pt) => marks.map(([pen, d]): Mark => DOTTED.has(pen)
  ? [pen, d.replace(TRIPLE, (_, x, y, r) => pt(add([Number(x), Number(y)], by)) + r)]
  : [pen, d.replace(POINT, (_, x, y) => pt(add([Number(x), Number(y)], by)))])

/** Chapa nova no estilo da referência: a tinta em volta, a face clara, o miolo chanfrado, o fio de luz e os parafusos. */
export const plateMarks = (ps: Pt[], { inset = 0.76, tone = 'panel', bolts = true }: { inset?: number; tone?: 'panel' | 'mid' | 'dark'; bolts?: boolean } = {}): Mark[] => {
  const c: Pt = [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]
  const ring = (k: number) => ps.map((p) => lerp(c, p, k))
  const path = (list: Pt[]) => `M${list.map(pt).join('L')}Z`
  // Só as bordas viradas para cima pegam luz.
  const edges = (list: Pt[], up: boolean) => list.map((p, i) => [p, list[(i + 1) % list.length]]).filter(([a, b]) => (lerp(a, b, 0.5)[1] < c[1]) === up).map(([a, b]) => `M${pt(a)}L${pt(b)}`).join('')
  return [
    ['ink', path(ring(1.07))], [tone === 'panel' ? 'face' : 'mid', path(ps)], [tone, path(ring(inset))],
    ['rim', edges(ring(0.97), true)], ['edge', edges(ring(0.97), false)], ['seam', edges(ring(inset), false)],
    ...(bolts ? [['bolt', ring(0.87).map((p) => `${pt(p)} .8`).join(' ')] as Mark] : []),
  ]
}
