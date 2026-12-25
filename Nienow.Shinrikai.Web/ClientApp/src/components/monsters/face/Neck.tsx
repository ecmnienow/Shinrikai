import { shade, useDef, type Pt } from '../../battle/art'
import type { FacePalette } from '../parts/Face'
import { FACE_FIT, tonesOf, type Features } from './features'
import { blend, brush, swell } from './pen'

// Desce até o fundo do decote: a gola cobre o que passa dos lados.
const NECK = 'M103 178C103.6 190 105.6 199 105 209C103.6 226 93 243 62 254L92 302L186 262L180 217C175 206 174 192 175 176L184 126L182 102L150 100L108 160Z'
const EDGES = 'M103.6 186C104.6 193 105.6 200 105 209C103.6 226 93 243 62 254M179 150C175.4 172 173.6 202 180 217C188 234 208 246 230 251'
/** Esternocleidomastóideo, da orelha à fúrcula: a luz corre por ele, com a sombra na frente e a nuca escura atrás. */
const MUSCLE: Pt[] = [[173, 146], [164, 176], [143, 212], [103, 254]]
const HOLLOW: Pt[] = [[158, 178], [137, 210], [99, 250]]
const NAPE: Pt[] = [[180, 146], [175, 186], [183, 218], [216, 246]]

/** Sombra que a mandíbula deita no pescoço, no espaço de 200×240: cheia sob o queixo, some antes da orelha. */
export function JawShade({ look: { jaw, chin }, color, id }: { look: Features; color: string; id: string }) {
  const [x, y] = [124 + jaw * 0.4, 184 + chin * 0.5]
  return (
    <g>
      <radialGradient id={id}>
        <stop offset="0" stopColor={shade(color, 0.84)} stopOpacity={0.95} />
        <stop offset=".45" stopColor={shade(color, 0.9)} stopOpacity={0.66} />
        <stop offset=".75" stopColor={color} stopOpacity={0.24} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
      <ellipse cx={x} cy={y} rx="58" ry="33" fill={`url(#${id})`} transform={`rotate(-29 ${x} ${y})`} />
    </g>
  )
}

/** Pescoço do rosto novo, da nuca à base, onde se funde com a pele do colo. Vai atrás da cabeça e das golas. */
export function Neck({ look, palette, id: name }: { look: Features; palette: FacePalette; id: string }) {
  const id = useDef().id(name)
  const { shadow, deep } = tonesOf(palette)
  return (
    <g transform={FACE_FIT}>
      <defs>
        <clipPath id={`${id}-clip`}><path d={NECK} /></clipPath>
        <linearGradient id={`${id}-fade`} gradientUnits="userSpaceOnUse" x1="0" y1="222" x2="0" y2="262">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="260" height="270"><rect width="260" height="270" fill={`url(#${id}-fade)`} /></mask>
      </defs>
      <path d={NECK} fill={palette.skin} />
      <g mask={`url(#${id}-mask)`}>
        <path d={NECK} fill={blend(palette.skin, shadow, 0.24)} />
        <g clipPath={`url(#${id}-clip)`}>
          <JawShade look={look} color={shadow} id={`${id}-cast`} />
          {[18, 15, 12, 9, 6, 3].map((w) => <path key={w} d={brush(MUSCLE, swell(w))} fill={palette.skin} opacity={0.15} />)}
          {[9, 6, 3].map((w) => <path key={w} d={brush(HOLLOW, swell(w))} fill={shadow} opacity={0.09} />)}
          {[20, 16, 12, 8, 4].map((w) => <path key={w} d={brush(NAPE, (t) => w * Math.min(1, t * 5) * (1 - 0.4 * t))} fill={shadow} opacity={0.09} />)}
        </g>
        <path d={EDGES} fill="none" stroke={deep} strokeWidth={1.1} opacity={0.6} />
      </g>
    </g>
  )
}
