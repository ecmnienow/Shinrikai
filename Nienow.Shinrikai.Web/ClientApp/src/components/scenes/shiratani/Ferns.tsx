import type { CSSProperties } from 'react'
import type { Pt } from '../../battle/art'
import { fern } from './growth'
import { depth, fade, FERN } from './layout'

/*
 * Samambaias: as do chão do meio, atrás dela, e as da moldura (Front). Cada touceira é um grupo shiratani-gust que verga
 * a partir da raiz, para longe dela (lean −1 à esquerda, 1 à direita), quando o golpe levanta a rajada (Shiratani.css).
 */
export type Clump = [root: Pt, len: number, fronds: number, spread: [number, number], seed: number]
const gustOf = ([x, y]: Pt): CSSProperties => ({ transformOrigin: `${x}px ${y}px`, '--lean': x < 360 ? -1 : 1 } as CSSProperties)

/** near é a moldura, mais escura e só contornada pela luz; shade a escurece com o degrau (ela fica fora do véu do cenário). */
export function FernClump({ clump: [root, len, n, spread, seed], rim, near = false, shade = 0 }: { clump: Clump; rim: string; near?: boolean; shade?: number }) {
  const f = fern(root, len, n, spread, seed)
  return (
    <g className="shiratani-gust" style={gustOf(root)}>
      <path d={f.far} fill={FERN.deep} />
      <path d={f.farRib} fill="none" stroke={FERN.deep} strokeWidth={0.6} />
      <path d={f.shade} fill={near ? '#10200C' : FERN.base} />
      <path d={f.lit} fill={near ? FERN.base : FERN.lit} />
      <path d={f.rib} fill="none" stroke={FERN.base} strokeWidth={0.7} />
      <path d={f.lit} fill="none" stroke={rim} strokeWidth={0.4} opacity={0.5} />
      <path d={f.far + f.shade + f.lit} fill="#05080A" style={fade(shade, 3)} />
    </g>
  )
}

// Touceiras do chão do meio: o tamanho cresce com a proximidade.
const GROUND: Clump[] = ([[[92, 242], [-170, -40], 6, 11], [[222, 254], [-160, -50], 6, 23], [[520, 256], [-150, -20], 5, 37], [[648, 266], [-140, -10], 6, 53]] as [Pt, [number, number], number, number][])
  .map(([root, spread, n, seed]) => [root, 14 + depth(root[1]) * 22, n, spread, seed])

export const Ferns = () => GROUND.map((c) => <FernClump key={c[4]} clump={c} rim="#E8D890" />)
