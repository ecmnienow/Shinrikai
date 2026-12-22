import type { CSSProperties } from 'react'
import { noise, num, useDef } from '../../battle/art'

/**
 * Véus da nevada que cai longe, entre o teto e as serras. Cada um é um feixe de panos de gradiente, inclinados pelo vento:
 * saem escuros da base da nuvem, clareiam onde a neve pega luz e somem antes do chão, sem contorno nenhum.
 */
type Veil = { x: number; y: number; w: number; h: number; lean: number; o: number }
const VEILS: Veil[] = [
  { x: 58, y: 118, w: 92, h: 128, lean: -20, o: 0.85 },
  { x: 176, y: 134, w: 60, h: 100, lean: -17, o: 0.6 },
  { x: 318, y: 124, w: 84, h: 104, lean: -22, o: 0.7 },
  { x: 652, y: 58, w: 88, h: 104, lean: -19, o: 0.8 },
  { x: 812, y: 26, w: 110, h: 92, lean: -23, o: 0.6 },
  { x: 1040, y: 30, w: 100, h: 84, lean: -18, o: 0.6 },
]
/** Panos de um véu: largos atrás, estreitos na frente, cada qual com comprimento e lugar próprios. */
const panes = ({ w, h }: Veil, v: number) => Array.from({ length: 6 }, (_, k) => {
  const own = (i: number) => noise(19700 + v * 60 + k * 7 + i)
  const wide = k < 2
  return { cx: num((own(0) - 0.5) * w * (wide ? 0.4 : 1)), cy: num(h * (0.4 + own(1) * 0.22)), rx: num(w * (wide ? 0.5 + own(2) * 0.16 : 0.1 + own(2) * 0.14)), ry: num(h * (0.42 + own(3) * 0.2)), dark: wide }
})
const DRAWN = VEILS.map((veil, v) => ({ ...veil, panes: panes(veil, v) }))

export function SnowVeils() {
  const def = useDef()
  return (
    <g>
      <defs>
        {[['dark', '#75829A', 0.5], ['light', '#F2F5F9', 0.78]].map(([name, ink, o]) => (
          <radialGradient key={name} id={def.id(`fi-veil-${name}`)} cx="0.5" cy={name === 'dark' ? 0.34 : 0.56} fy={name === 'dark' ? 0.24 : 0.64}>
            <stop offset="0" stopColor={String(ink)} stopOpacity={o} />
            <stop offset="0.45" stopColor={String(ink)} stopOpacity={Number(o) * 0.5} />
            <stop offset="0.78" stopColor={String(ink)} stopOpacity={Number(o) * 0.14} />
            <stop offset="1" stopColor={String(ink)} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      {DRAWN.map((v, k) => (
        <g key={k} transform={`translate(${v.x} ${v.y}) skewX(${v.lean})`} opacity={v.o}>
          <g className="fi-sky-mist" style={{ '--dx': `${k % 2 ? 22 : -20}px`, animationDuration: `${21 + k * 4}s`, animationDelay: `${-k * 6}s` } as CSSProperties}>
            {v.panes.map(({ dark, ...e }, i) => <ellipse key={i} {...e} fill={def.url(dark ? 'fi-veil-dark' : 'fi-veil-light')} />)}
          </g>
        </g>
      ))}
    </g>
  )
}
