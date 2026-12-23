import { noise, num, samples, type Pt } from '../../battle/art'
import { pick, tufts } from '../graveyard/layout'
import { DAWN } from './layout'
import { leaf, MOONLIT, RISING } from './ShrineShapes'
import { lily, tussock, type Lily, type Tussock } from './VergePlants'

/*
 * O que nasce na beira da estrada no fim de setembro: o susuki e a higanbana servem também ao primeiro plano (Front).
 */

/** Um grupo de higanbana; k é o tamanho da flor, para os traços acompanharem. */
export const Lilies = ({ list, k, s, dim = 0 }: { list: Lily[]; k: number; s: number; dim?: number }) => {
  const all = (part: keyof Lily) => list.map((l) => l[part]).join('')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={all('stem')} stroke="#26382E" strokeWidth={1.1 * k} />
      <path d={all('core')} fill="#7A1522" />
      <path d={all('back')} stroke="#6E1220" strokeWidth={1.1 * k} />
      <path d={all('stamens')} stroke="#C24A4A" strokeWidth={0.32 * k + 0.06} />
      <path d={all('petals')} stroke="#B4202B" strokeWidth={0.95 * k} />
      <path d={all('lit')} transform={`translate(${0.2 * k} ${-0.3 * k})`} stroke="#EE6A58" strokeWidth={0.4 * k} opacity={0.9 - dim} />
      <path className="inari-dawn" d={all('lit')} stroke="#FFB08A" strokeWidth={0.45 * k} opacity={DAWN[s] * 0.8} />
    </g>
  )
}

type Ink = { blade: string; rim: string; plume: string; silk: string }
/** A touceira no lugar, vergando ao vento; h dá a espessura dos traços. */
export const Susuki = ({ at: [x, y], h, of, ink, s }: { at: Pt; h: number; of: Tussock; ink: Ink; s: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="inari-gust-grass">
      <g className="inari-susuki" fill="none" strokeLinecap="round" style={{ animationDelay: `${num(-x * 0.03)}s` }}>
        <path d={of.stems} stroke={ink.blade} strokeWidth={h * 0.012} />
        <path d={of.blades} fill={ink.blade} />
        <path className="inari-dawn" d={of.blades} fill="#4C5638" opacity={DAWN[s] * 0.7} />
        <path d={of.ribs} stroke={ink.rim} strokeWidth={h * 0.004 + 0.14} opacity={0.5} />
        <path d={of.plumes} stroke={ink.plume} strokeWidth={h * 0.014} opacity={0.7} />
        <path d={of.plumes} transform={`translate(0 ${num(-h * 0.006)})`} stroke={ink.silk} strokeWidth={h * 0.005} opacity={0.65} />
        <path d={of.silk} stroke={ink.silk} strokeWidth={h * 0.002 + 0.12} opacity={0.6} />
        <path className="inari-dawn" d={of.plumes + of.silk} stroke="#FFD9A8" strokeWidth={h * 0.008} opacity={DAWN[s] * 0.8} />
      </g>
    </g>
  </g>
)

const BACK_INK: Ink = { blade: '#26364F', rim: '#7F96C6', plume: '#6F7A9E', silk: '#D3DBF2' }
const BACK_SUSUKI: { at: Pt; h: number; of: Tussock }[] = ([[34, 291, 62, 5], [70, 290, 44, 17], [226, 290, 34, 29]] as const).map(([x, y, h, seed]) => ({ at: [x, y], h, of: tussock(h, 11, 4, seed) }))
const RED = ([[150, 291, 25], [158, 292, 30], [167, 291, 22], [176, 292, 27], [184, 291, 20], [196, 292, 24], [84, 291, 20], [92, 292, 25]] as const).map(([x, y, h], i) => lily([x, y], h, 0.72, 40 + i * 9))

/** Barranco de trás, entre a estrada e o arrozal: o capim com a ponta no luar, as higanbana e o susuki. */
export const Verge = ({ s }: { s: number }) => (
  <g>
    <path d={tufts(-4, 520, 291, 62, 9, 3)} fill="none" stroke="#141E30" strokeWidth={1.1} strokeLinecap="round" />
    <path d={tufts(0, 516, 291, 44, 7, 111)} fill="none" stroke="#3A4C6E" strokeWidth={0.6} strokeLinecap="round" />
    {BACK_SUSUKI.map((b) => <Susuki key={b.h} {...b} ink={BACK_INK} s={s} />)}
    <Lilies list={RED} k={0.72} s={s} dim={0.1} />
    <path d={tufts(0, 230, 292, 26, 6, 211) + tufts(500, 524, 293, 4, 6, 260)} fill="none" stroke={MOONLIT} strokeWidth={0.4} strokeLinecap="round" opacity={0.4} />
    <path className="inari-dawn" d={tufts(0, 516, 291, 44, 7, 111)} fill="none" stroke={RISING} strokeWidth={0.6} opacity={DAWN[s] * 0.7} />
    <path d={samples(14).map((u, i) => leaf([8 + u * 214, 292], -90 + pick(i + 9, -60, 60), pick(i + 3, 4, 8), 0.9 + noise(i) * 0.5)).join('')} fill="#1C2A40" />
  </g>
)
