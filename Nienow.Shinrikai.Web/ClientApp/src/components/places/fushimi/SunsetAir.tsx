import type { CSSProperties } from 'react'
import { noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'

/**
 * O ar do pôr do sol de outono, por trás das escamas: o clarão em véus deitados junto do sol, os raios que ele abre para o
 * alto e, do lado oposto, o rosa e o violeta do anticrepúsculo.
 */
const SUN: Pt = [84, 226]
const fan = (a: number, half: number, reach: number) => {
  const tip = (r: number, b: number): Pt => {
    const [dx, dy] = polar(r, b)
    return [SUN[0] + dx, SUN[1] + dy]
  }
  return `M${pt(SUN)}L${pt(tip(reach, a - half))}L${pt(tip(reach, a + half))}Z`
}
// Abertos para cima, de larguras desiguais; entre um e outro fica o azul: [ângulo, meia abertura, alcance, força].
const RAYS = [[-10, 2.4, 620, 0.9], [-18, 1.5, 560, 0.7], [-26, 3.2, 640, 1], [-37, 2, 520, 0.8], [-47, 3.4, 460, 0.8], [-60, 2.4, 380, 0.7], [-76, 3.6, 330, 0.6], [-98, 3, 280, 0.5]]
// Véus deitados, mais longos e finos quanto mais perto do horizonte: [x, y, rx, ry, força].
const VEILS = [[150, 176, 190, 15, 0.5], [60, 198, 210, 11, 0.8], [220, 206, 190, 9, 0.7], [110, 218, 230, 7, 1], [286, 188, 120, 7, 0.5], [40, 160, 130, 12, 0.4]]
const BLUSH = [[760, 104, 330, 60, '#E08AA4', 0.62], [880, 58, 300, 62, '#B27CB6', 0.55], [1090, 84, 260, 60, '#D48AAC', 0.5], [640, 132, 220, 26, '#F0A08E', 0.55], [560, 34, 260, 44, '#8C78B8', 0.34]] as const
// Fiapos rosados do lado oposto, a última camada alta que ainda pega luz.
const WISPS = Array.from({ length: 34 }, (_, k) => {
  const v = (i: number) => noise(19300 + k * 6 + i)
  const [x, y, l] = [560 + v(0) * 520, 18 + v(1) * 108, 26 + v(2) * 84]
  const h = 0.5 + v(3) * 1.3
  const lift = l * (0.05 + v(4) * 0.12)
  return `M${pt([x - l, y + lift])}Q${pt([x - l * 0.1, y - h * 2])} ${pt([x + l, y - lift])}Q${pt([x, y + h])} ${pt([x - l, y + lift])}Z`
}).join('')

export function SunsetAir() {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-dusk-ray')} gradientUnits="userSpaceOnUse" cx={SUN[0]} cy={SUN[1]} r="640">
          <stop offset="0.03" stopColor="#FFF4C8" stopOpacity="0.5" />
          <stop offset="0.3" stopColor="#FFDC9C" stopOpacity="0.2" />
          <stop offset="1" stopColor="#FFC89C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fi-dusk-veil')}>
          <stop offset="0" stopColor="#FFF6D2" stopOpacity="0.72" />
          <stop offset="0.5" stopColor="#FFDFA0" stopOpacity="0.34" />
          <stop offset="1" stopColor="#FFC98C" stopOpacity="0" />
        </radialGradient>
        {BLUSH.map(([x, , , , ink]) => (
          <radialGradient key={x} id={def.id(`fi-blush-${x}`)}>
            <stop offset="0" stopColor={ink} stopOpacity="0.8" />
            <stop offset="0.55" stopColor={mix(ink, '#C8A0C0', 0.4)} stopOpacity="0.36" />
            <stop offset="1" stopColor={ink} stopOpacity="0" />
          </radialGradient>
        ))}
        <linearGradient id={def.id('fi-blush-wisp')} gradientUnits="userSpaceOnUse" x1="540" y1="0" x2="1080" y2="0">
          <stop offset="0" stopColor="#FFC4AC" stopOpacity="0.5" />
          <stop offset="1" stopColor="#E8A4CC" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      {BLUSH.map(([x, y, rx, ry, , o]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url(`fi-blush-${x}`)} opacity={o} />)}
      <path d={WISPS} fill={def.url('fi-blush-wisp')} opacity="0.55" />
      <g fill={def.url('fi-dusk-ray')}>
        {RAYS.map(([a, half, reach, o]) => (
          <g key={a} opacity={num(o)}>
            <path d={fan(a, half, reach)} opacity="0.5" />
            <path d={fan(a + 0.3, half * 0.6, reach)} opacity="0.6" />
          </g>
        ))}
      </g>
      {VEILS.map(([x, y, rx, ry, o], k) => (
        <g key={k} opacity={o}>
          <ellipse className="fi-sky-mist" style={{ '--dx': `${k % 2 ? -16 : 18}px`, animationDuration: `${26 + k * 4}s`, animationDelay: `${-k * 6}s` } as CSSProperties} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('fi-dusk-veil')} />
        </g>
      ))}
    </g>
  )
}
