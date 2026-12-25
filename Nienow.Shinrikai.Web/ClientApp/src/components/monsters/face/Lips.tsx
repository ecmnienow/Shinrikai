import { shade, type Pt } from '../../battle/art'
import { line, p2, smooth } from '../body/kin'
import type { FacePalette } from '../parts/Face'
import type { Features } from './features'
import { brush, swell } from './pen'

export type Mouth = 'smile' | 'flat' | 'smirk' | 'part' | 'open' | 'grit' | 'clench' | 'shout' | 'bite'
/** Boca: largura (stretch), quanto os cantos caem (corner), quanto o de cá sobe (skew) e a abertura (gap). */
const MOUTHS: Record<Mouth, { stretch: number; corner: number; skew: number; gap: number }> = {
  smile: { stretch: 1, corner: -2, skew: 0, gap: 0 },
  flat: { stretch: 1, corner: 0.2, skew: 0, gap: 0 },
  smirk: { stretch: 1, corner: 0.2, skew: -2.9, gap: 0 },
  part: { stretch: 0.96, corner: -0.7, skew: 0, gap: 1.7 },
  open: { stretch: 0.8, corner: 1.6, skew: 0, gap: 5.6 },
  grit: { stretch: 1.04, corner: 0.4, skew: -1.4, gap: 4 },
  clench: { stretch: 1.12, corner: 5, skew: 0, gap: 5 },
  shout: { stretch: 1.02, corner: 4, skew: 0, gap: 16 },
  bite: { stretch: 1, corner: -0.7, skew: 0, gap: 0.6 },
}

export function Lips({ center, look: { lipW: w, lipH: h, lipTone, smile, teeth: enamel }, mouth, fangs, palette: c, id }: { center: Pt; look: Features; mouth: Mouth; fangs: boolean; palette: FacePalette; id: string }) {
  const { stretch, corner, skew, gap } = MOUTHS[mouth]
  const at = (x: number, y: number): Pt => [center[0] + x * (x < 0 ? 7.6 : 14.2) * w * stretch, center[1] + y * h]
  const far = corner - smile
  const near = far + skew
  const [L, R] = [at(-1, far), at(1, near)]
  const upper: Pt[] = [L, at(-0.6, -0.1 + far * 0.3 - gap * 0.1), at(-0.14, 0.1 - gap * 0.2), at(0.06, 0.45 - gap * 0.2), at(0.27, 0.05 - gap * 0.2), at(0.62, -0.15 + near * 0.3 - gap * 0.12), R]
  const lower: Pt[] = [L, at(-0.62, 0.1 + far * 0.3 + gap * 0.6), at(0.05, 0.5 + gap * 0.85), at(0.66, near * 0.3 + gap * 0.6), R]
  const bow: Pt[] = [R, at(0.62, -2 - gap * 0.12), at(0.24, -4.1 - gap * 0.2), at(0.03, -3.3 - gap * 0.2), at(-0.2, -4.1 - gap * 0.2), at(-0.6, -1.9 - gap * 0.12), L]
  const plump = (mouth === 'bite' ? 4.4 : 5.7) + gap * 0.85
  const base: Pt[] = [R, at(0.68, 3.5 + gap * 0.62), at(0.28, plump - 0.1), at(0, plump + 0.2), at(-0.32, plump - 0.4), at(-0.7, 3.2 + gap * 0.62), L]
  const inside = `${line(upper)}${smooth([...lower].reverse())}Z`
  const teeth = mouth === 'grit' || mouth === 'clench'
  // Presas: nascem sob o lábio de cima, que cobre a raiz, e a de cá é a maior.
  const root = far * 0.3 - gap * 0.2 - 0.6
  const fang = (x: number, len: number) => `M${p2(at(x - 0.1, root))}L${p2(at(x, root + len))}L${p2(at(x + 0.1, root))}Z`
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-upper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(c.lips, 0.98)} stopOpacity={0.42} />
          <stop offset="1" stopColor={shade(c.lips, 0.72)} stopOpacity={0.88} />
        </linearGradient>
        <linearGradient id={`${id}-lower`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(c.lips, 0.84)} stopOpacity={0.8} />
          <stop offset=".5" stopColor={shade(c.lips, 1.12)} stopOpacity={0.62} />
          <stop offset="1" stopColor={c.lips} stopOpacity={0.26} />
        </linearGradient>
        {gap > 5 && <clipPath id={`${id}-clip`}><path d={inside} /></clipPath>}
      </defs>
      {gap > 1 && <path d={inside} fill={teeth ? enamel : shade(c.lips, 0.24)} />}
      {gap > 5 && (
        <g clipPath={`url(#${id}-clip)`}>
          <ellipse cx={center[0] + 1.6} cy={center[1] + gap * 0.98 * h} rx={7.6 * w * stretch} ry={gap * 0.3} fill={shade(c.blush, 0.62)} />
          <path d={`${line(upper)}L${p2(at(0.8, 0.8))}${smooth([at(0.8, 0.8), at(0.05, 0.9 + gap * 0.03), at(-0.8, 0.8)])}Z`} fill="#EFE6E2" />
        </g>
      )}
      {teeth && <path d={`${line([L, at(0, 0.4 + gap * 0.34), R])}${[-0.4, -0.05, 0.22, 0.5].map((x) => `M${p2(at(x, 0.4))}V${at(x, gap * 0.6)[1]}`).join('')}`} fill="none" stroke={shade(c.lips, 0.5)} strokeWidth={0.3} opacity={0.1} />}
      <path d={`${line(lower)}${smooth(base)}Z`} fill={`url(#${id}-lower)`} opacity={lipTone} />
      {fangs && <path d={fang(-0.5, 5) + fang(0.42, 7)} fill="#FFFFFF" stroke="#4A3A3A" strokeWidth={0.4} strokeLinejoin="round" />}
      <path d={`${line(upper)}${smooth(bow)}Z`} fill={`url(#${id}-upper)`} opacity={lipTone} />
      <path d={brush([at(-0.4, 2.6 + gap * 0.85), at(-0.12, 3.2 + gap * 0.88), at(0.16, 3.1 + gap * 0.88)], swell(0.9))} fill="#FFFFFF" opacity={0.6} />
      <path d={brush([at(0.3, 2.8 + gap * 0.86), at(0.42, 2.5 + gap * 0.82)], swell(0.8))} fill="#FFFFFF" opacity={0.4} />
      <path d={brush(upper, (t) => 0.4 + 0.55 * Math.sin(Math.PI * t))} fill={shade(c.lips, 0.36)} opacity={0.9} />
      {mouth === 'bite' && (
        <g>
          <ellipse cx={at(0.12, 0)[0]} cy={center[1] + 3.4 * h} rx={5.6 * w} ry="1.3" fill={shade(c.lips, 0.5)} opacity={0.5} />
          <path d={`M${p2(at(-0.3, 0.1))}L${p2(at(0.46, 0))}Q${p2(at(0.42, 1.5))} ${p2(at(0.1, 1.7))}Q${p2(at(-0.24, 1.6))} ${p2(at(-0.3, 0.1))}Z`} fill="#F7EFEA" />
        </g>
      )}
    </g>
  )
}
