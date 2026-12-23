import { memo, type CSSProperties } from 'react'
import { useDef, type Pt } from '../../battle/art'
import { Jay } from './Birds'
import { rng } from './draw'
import { Inks } from './Inks'
import type { Season } from './layout'
import { flowerbed } from './near/bed'
import { Corners } from './near/Corners'
import { aechmea, orchid, usnea, vriesea } from './near/epiphytes'
import { arm, dryGrimpa, pinha, spray, type Arm, type Spray } from './near/grimpa'
import { skin, trunk } from './near/trunk'

/** A moldura do primeiro plano: a araucária da esquerda, com a grimpa e o que vive na casca, o canteiro e o capim dos cantos. */
// Os dois ramos, que balançam em volta de onde saem do tronco: braços (com a grossura), tufos e barbas (ponto, comprimento, fios).
const BOUGHS: { from: Pt; arms: [Arm, number][]; sprays: Spray[]; beards: [Pt, number, number][] }[] = [
  {
    from: [84, 8], arms: [[[[74, 4], [170, 44], [280, 40], [392, 4]], 9], [[[236, 36], [262, 50], [276, 55], [292, 50]], 4]],
    sprays: [{ p: [150, 28], dir: -1.2, n: 6, z: 11, len: 44 }, { p: [292, 50], dir: -0.8, n: 6, z: 11, len: 44, dry: [0] },
      { p: [392, 4], dir: -0.7, n: 8, z: 12.5, len: 76 }],
    beards: [[[206, 38], 40, 16], [[222, 38], 26, 10], [[338, 26], 30, 12]],
  },
  {
    from: [84, 84], arms: [[[[74, 78], [150, 122], [236, 124], [318, 78]], 11], [[[180, 110], [214, 134], [240, 146], [262, 142]], 5]],
    sprays: [{ p: [200, 118], dir: -1.4, n: 6, z: 11.5, len: 50 }, { p: [318, 78], dir: -1, n: 8, z: 12.5, len: 74, dry: [6] },
      { p: [262, 142], dir: -0.9, n: 6, z: 11.5, len: 52, dry: [4] }],
    beards: [[[226, 138], 46, 18]],
  },
]

export const Frame = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  const r = rng(48)
  return (
    <g>
      <defs>
        <linearGradient id={id('cx-near-bark')}>
          <stop offset="0" stopColor="#4A3B34" />
          <stop offset="0.55" stopColor="#3A2D28" />
          <stop offset="1" stopColor="#1C1513" />
        </linearGradient>
        <linearGradient id={id('cx-near-round')}>
          <stop offset="0.12" stopColor="#FFE9C4" stopOpacity="0.14" />
          <stop offset="0.42" stopColor="#FFE9C4" stopOpacity="0" />
          <stop offset="0.62" stopColor="#0E0B10" stopOpacity="0.16" />
          <stop offset="0.92" stopColor="#0E0B10" stopOpacity="0.62" />
          <stop offset="1" stopColor="#1A2418" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <Inks of={flowerbed(s)} />
      {BOUGHS.map(({ from, arms, sprays, beards }, k) => (
        <g key={k} className="cx-sway" style={{ transformOrigin: `${from[0]}px ${from[1]}px`, animationDuration: `${6.4 + k * 1.7}s` } as CSSProperties}>
          <Inks of={[...beards.flatMap(([p, l, n]) => usnea(r, p, l, n, s)), ...arms.flatMap(([p, w]) => arm(r, p, w)), ...sprays.flatMap((p) => spray(r, p, s))]} />
          {k === 1 && <Inks of={[...(s < 3 ? pinha(r, [250, 98], [13, 17, 21][s], [0, 0.25, 1][s]) : []),
            ...dryGrimpa(r, [[180, 114], [183, 128], [177, 146], [184, 164]], 8), ...dryGrimpa(r, [[180, 114], [174, 122], [169, 132], [170, 146]], 7)]} />}
          {k === 1 && s > 1 && <g className="place-day" transform="translate(136 102) scale(0.95)"><Jay nut={s === 2} /></g>}
        </g>
      ))}
      <Inks of={trunk(s, url)} />
      <Inks of={[...usnea(r, skin(0.3, 150), 34, 14, s), ...orchid(r, skin(-0.05, 322), s), ...aechmea(r, skin(0.9, 462), 23, s), ...vriesea(r, skin(1.1, 246), s)]} />
      <Corners s={s} />
    </g>
  )
})
