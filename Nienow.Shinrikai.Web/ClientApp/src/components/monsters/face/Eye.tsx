import { shade, type Pt } from '../../battle/art'
import { lerp, line, p2, smooth } from '../body/kin'
import type { FacePalette } from '../parts/Face'
import type { Features } from './features'
import { brush, swell } from './pen'

export type Gaze = { lid: number; pupil: number; gaze: number; slit: boolean }
type Props = Gaze & { inner: Pt; w: number; h: number; dir: 1 | -1; look: Features; palette: FacePalette; shut: false | 'closed' | 'squeeze'; id: string }

const US = Array.from({ length: 15 }, (_, i) => i / 14)

/** Olho amendoado: u corre do canto de dentro (0) ao de fora (1); dir 1 é o olho de cá, -1 o de lá, mais curto e fino. */
export function Eye({ inner, w, h, dir, look, palette: c, shut, lid, pupil, gaze, slit, id }: Props) {
  const near = dir > 0
  const k = near ? 1 : 0.82
  const ink = shade(c.iris[1], 0.26)
  const fold = shade(c.skin, 0.52)
  const at = (u: number, y: number): Pt => [inner[0] + dir * w * u, inner[1] - look.tilt * u * (near ? 1.5 : 1.1) + y]
  const low = (u: number) => 0.35 * h * Math.sin(Math.PI * u ** 1.2) ** 0.85
  const wide = (u: number) => -0.66 * h * Math.sin(Math.PI * u ** (near ? look.arch : 0.8)) ** 0.74
  const rest = (u: number) => (shut === 'squeeze' ? h * (0.36 * (1 - u) - 0.08 * Math.sin(Math.PI * u)) : low(u) * 0.9)
  const up = (u: number) => lerp(wide(u), rest(u), shut ? 1 : lid)
  const top = US.map((u) => at(u, up(u)))
  const bottom = US.map((u) => at(u, low(u)))
  const opening = `${line(top)}L${p2(bottom[14])}${smooth([...bottom].reverse())}Z`

  // Faixa de cílios: fina no canto de dentro, engrossa e termina numa asa.
  const thick = (u: number) => (0.6 + 2.3 * u ** 0.75) * k * look.lash * (shut ? 0.8 : 1)
  const wing = at(1 + (near ? 0.17 : 0.06) * look.wing, (shut ? 1.4 : -2.2 * look.wing) * k - look.tilt * 0.12)
  const lash = `${line(top.map(([x, y]): Pt => [x, y + 0.35]))}Q${p2(at(1.06, 0.7))} ${p2(wing)}Q${p2(at(1.03, up(1) - thick(1) * 0.9))} ${p2(at(0.93, up(0.93) - thick(0.93)))}${smooth(US.slice(0, 14).reverse().map((u) => at(u, up(u) - thick(u))))}Z`
  const hairs = Array.from({ length: near ? look.lashes : Math.min(1, look.lashes) }, (_, i) => {
    const u = 0.97 - i * 0.115
    const [x, y] = at(u, up(u) - thick(u) * 0.5)
    const len = (5.4 - i * 0.9) * k
    const [dx, dy] = [dir * len, shut ? len : -len]
    return `M${p2([x - dir * 0.9, y])}Q${p2([x + dx * 0.5, y + dy * 0.22])} ${p2([x + dx * (0.95 - i * 0.1), y + dy * (0.62 + i * 0.1)])}Q${p2([x + dx * 0.62, y + dy * 0.1])} ${p2([x + dir * 0.8, y + 0.3])}Z`
  }).join('')
  const crease = US.slice(1, 14).map((u) => at(u, lerp(wide(u), up(u), 0.35) - (3.2 + 1.7 * Math.sin(Math.PI * u)) * k * (shut ? 1.4 : 1)))
  // Sombra colada aos cílios, que esfuma até a sobrancelha.
  const outer = at(1.1, -4 * k)
  const veil = `${line(top)}L${p2(outer)}${smooth([outer, ...[0.86, 0.62, 0.36, 0.12].map((u) => at(u, lerp(wide(u), up(u), 0.3) - 10.5 * k * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1)) ** 0.6)), at(-0.02, 0)])}Z`

  const r = h * 0.6 * look.iris * (0.8 + 0.2 * pupil)
  // Olho de morta: a pupila miúda, com o brilho e as fibras quase apagados.
  const hole = (look.hollow ? 0.24 : 0.4) * pupil
  const rx = r * (near ? 0.93 : 0.76)
  const [x, y] = at((near ? 0.47 : 0.5) + gaze * dir, 0.35 * h - r * 0.94)
  const glint: Pt = [x - rx * 0.34, Math.max(y - r * 0.36, at(0.4, up(0.4))[1] + r * 0.34)]
  // Fibras só na metade de baixo da íris, onde a luz chega.
  const fibers = Array.from({ length: 11 }, (_, i) => {
    const a = (Math.PI * (i + 0.5)) / 11
    const [fx, fy, from] = [Math.cos(a) * rx, Math.sin(a) * r, 0.5 + 0.1 * (i % 3)]
    return `M${p2([x + fx * from, y + fy * from])}L${p2([x + fx * 0.86, y + fy * 0.86])}`
  }).join('')
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-veil`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={c.lid} stopOpacity={0.5} />
          <stop offset=".45" stopColor={c.lid} stopOpacity={0.2} />
          <stop offset="1" stopColor={c.lid} stopOpacity={0} />
        </linearGradient>
        {!shut && (
          <>
            <clipPath id={`${id}-clip`}><path d={opening} /></clipPath>
            <linearGradient id={`${id}-iris`} x1="0" y1="0" x2="0" y2="1">
              <stop offset=".1" stopColor={shade(c.iris[1], 0.5)} />
              <stop offset=".46" stopColor={c.iris[1]} />
              <stop offset=".8" stopColor={c.iris[0]} />
              <stop offset="1" stopColor={shade(c.iris[0], 1.22)} />
            </linearGradient>
            <linearGradient id={`${id}-dusk`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={ink} stopOpacity={0.85} />
              <stop offset=".62" stopColor={ink} stopOpacity={0} />
            </linearGradient>
            <linearGradient id={`${id}-white`} x1={near ? 0 : 1} x2={near ? 1 : 0} y1="0" y2="0">
              <stop offset="0" stopColor="#E3CFCF" />
              <stop offset=".28" stopColor="#FBF7F6" />
              <stop offset=".74" stopColor="#F6F1F2" />
              <stop offset="1" stopColor="#CFC2CB" />
            </linearGradient>
          </>
        )}
      </defs>
      <path d={veil} fill={`url(#${id}-veil)`} opacity={shut ? 0.72 : 1} />
      {!shut && (
        <g>
          <path d={opening} fill={`url(#${id}-white)`} />
          <g clipPath={`url(#${id}-clip)`}>
            <ellipse cx={x} cy={y} rx={rx} ry={r} fill={`url(#${id}-iris)`} />
            <path d={fibers} stroke={shade(c.iris[0], 1.45)} strokeWidth={0.55} strokeLinecap="round" opacity={look.hollow ? 0.12 : 0.3} />
            {slit
              ? <path d={`M${p2([x, y - r * 0.86])}Q${p2([x + rx * 0.26, y])} ${p2([x, y + r * 0.84])}Q${p2([x - rx * 0.26, y])} ${p2([x, y - r * 0.86])}Z`} fill={ink} />
              : <ellipse cx={x} cy={y} rx={rx * hole} ry={r * hole} fill={ink} />}
            <ellipse cx={x} cy={y} rx={rx - 0.35} ry={r - 0.35} fill="none" stroke={shade(c.iris[1], 0.38)} strokeWidth={0.9} opacity={0.85} />
            <ellipse cx={x} cy={y} rx={rx} ry={r} fill={`url(#${id}-dusk)`} />
            {/* Sombra que a pálpebra deita no globo. */}
            <path d={`${line(top)}L${p2(at(1, up(1) + 1))}${smooth([...US].reverse().map((u) => at(u, up(u) + h * 0.2 * Math.sin(Math.PI * Math.min(1, u + 0.05)))))}Z`} fill="#3E3350" opacity={0.3} />
          </g>
          {!look.hollow && (
            <g fill="#FFFFFF">
              <ellipse cx={glint[0]} cy={glint[1]} rx={rx * 0.27} ry={r * 0.21} transform={`rotate(-18 ${p2(glint)})`} />
              <ellipse cx={x + rx * 0.42} cy={y + r * 0.44} rx={rx * 0.13} ry={r * 0.09} opacity={0.75} />
            </g>
          )}
          {/* Carúncula, linha d'água e cílios de baixo: o que faz o olho parecer úmido e com espessura. */}
          <path d={`M${p2(at(-0.03, 0.8))}Q${p2(at(0.04, -0.4))} ${p2(at(0.075, up(0.08) * 0.3))}Q${p2(at(0.07, 1))} ${p2(at(0.08, low(0.08)))}Q${p2(at(0.02, 1.5))} ${p2(at(-0.03, 0.8))}Z`} fill={shade(c.blush, 0.9)} opacity={0.42} />
          <path d={line(bottom.slice(2, 13).map(([bx, by]): Pt => [bx, by - 0.35]))} fill="none" stroke="#FFF3EF" strokeWidth={0.7} opacity={0.75} />
          <path d={brush(US.slice(4).map((u) => at(u, low(u) + 0.35)), (t) => 0.25 + 1.05 * k * t)} fill={ink} opacity={0.62} />
          <path d={brush(US.slice(3, 12).map((u) => at(u, low(u) + 2.9 * k)), swell(0.8))} fill={fold} opacity={0.28} />
        </g>
      )}
      {shut === 'squeeze' && near && (
        <path
          d={[
            ...[-3.4, 0, 3.4].map((v, i) => brush([at(1.1, v * 0.5 - 0.4), at(1.24, v - 0.6), at(1.34 - 0.03 * Math.abs(v), v * 1.7)], swell(1 - 0.1 * i))),
            brush([at(0.12, 3.6), at(0.4, 4.6), at(0.68, 3.8)], swell(1)),
            brush([at(-0.1, -3), at(-0.16, -0.4), at(-0.12, 2)], swell(0.9)),
          ].join('')}
          fill={fold}
          opacity={0.5}
        />
      )}
      <path d={brush(crease, swell(1.15 * look.crease * k, 0.62))} fill={fold} opacity={0.62} />
      {look.rim && (
        <path
          d={brush(near ? [at(0.66, low(0.66) + 1.4), at(0.88, low(0.88) + 1.6), at(1.06, -0.4), at(1.24, -4.6)] : [at(0.6, low(0.6) + 1.2), at(0.86, low(0.86) + 1.2), at(1.02, -0.4)], (t) => (near ? 2.6 : 1.7) * Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.12)))}
          fill={look.rim}
          opacity={0.88}
        />
      )}
      <path d={lash} fill={ink} />
      <path d={hairs} fill={ink} />
    </g>
  )
}
