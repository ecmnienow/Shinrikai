import type { Pt } from '../../../battle/art'
import { fix } from '../../body/kin'
import { dense } from '../curve'
import type { Part } from '../rig'
import { parse } from '../skin'
import { TRACE } from '../trace'

/*
 * Ferramentas para detalhar o desenho original sem sair dele. Tudo em coordenadas do viewBox, na pose do desenho: o rig
 * prende cada ponto ao osso da parte e o leva junto.
 */
/**
 * Tinta de um detalhe: edge é a aresta que pega luz; soft, meia-luz larga; groove, sulco escuro; bone, garra e dente; hot, o
 * miolo da lava; crack, lava fina que esfria antes; flesh, carne da boca e das feridas.
 */
export type Tone = 'edge' | 'soft' | 'groove' | 'bone' | 'hot' | 'crack' | 'flesh'
/** Com line, d são linhas abertas daquela grossura; sem ela, formas cheias. */
export type Detail = { part: Part; tone: Tone; d: string; line?: number }

/** Forma fechada: os pontos são curva, menos os de corners (índices), que são quina. */
export const shape = (points: Pt[], corners: number[] = []) => points.map(([x, y], i) => `${i ? (corners.includes(i) ? 'L' : 'Q') : corners.includes(0) ? 'M' : 'm'}${fix(x)} ${fix(y)}`).join('')
/** Linha aberta e macia por todos os pontos. */
export const line = (points: Pt[]) => shape(points, [0, points.length - 1])
/** Contorno de um traço que nasce fino, engrossa e afina: width é a grossura máxima, ou a de cada altura u (0 a 1). */
export function spindle(points: Pt[], width: number | ((u: number) => number)): Pt[] {
  const wide = typeof width === 'number' ? (u: number) => width * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1)) : width
  const last = points.length - 1
  const side = (sign: number) => points.map(([x, y], i): Pt => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(last, i + 1)]]
    const half = (wide(i / last) * sign) / 2 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)
    return [x - (b[1] - a[1]) * half, y + (b[0] - a[0]) * half]
  })
  const [left, right] = [side(1), side(-1).reverse()]
  return [points[0], ...left.slice(1, -1), points[last], ...right.slice(1, -1)]
}
export const stroke = (points: Pt[], width: number | ((u: number) => number)) => shape(spindle(points, width), [0, points.length - 1])
/** Os contornos do desenho original de uma parte e camada, em pontos a cada step unidades, para o detalhe nascer deles. */
export function loopsOf(part: Part, layer: string, step = 3): Pt[][] {
  const { xy, on, ends } = parse((TRACE as Partial<Record<Part, Record<string, string>>>)[part]?.[layer] ?? '')
  return ends.map((end, l) => dense(xy, on, l ? ends[l - 1] : 0, end, step))
}
