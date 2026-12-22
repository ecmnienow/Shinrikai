import type { CSSProperties } from 'react'
import { useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { contour, relief } from './contour'
import { field, W } from './layout'
import { SnowVeils } from './SnowVeils'

/**
 * Teto de neve do inverno: um lençol de estrato-cúmulo visto por baixo. O relevo é um campo contínuo em perspectiva (as
 * barrigas largas no alto e apertadas para o horizonte), e o tom sai dele: onde o lençol é fino a luz passa, onde engrossa
 * a base escurece, e a face virada para o clarão acende. Cada tom é uma curva de nível do brilho.
 */
export const GAP: Pt = [262, 88]
const VANISH = 300
// Quatro oitavas; as menores só encrespam a borda das barrigas.
const billow = (u: number, v: number) => [1, 2.1, 4.3, 8.9].reduce((sum, f, k) => sum + field(u * f + 40, v * f + 40, 2100 + k * 37) * [0.5, 0.26, 0.15, 0.09][k], 0)
// Fileiras enviesadas: alinhadas com a tela, as linhas do ruído apareceriam como riscos deitados no céu.
const under = (x: number, y: number): Pt => {
  const u = ((x - 400) / (VANISH - y)) * 2
  return [u, 1500 / (VANISH - y) + u * 0.42]
}
/*
 * Espessura: metade ruído corrido, metade gomos. O ruído dobrado ao meio dá barrigas redondas separadas por vincos, e é
 * nos vincos que o lençol afina.
 */
const thickness = (x: number, y: number) => {
  const [u, v] = under(x, y)
  const belly = Math.min(1, Math.abs(field(u * 1.5 + 60 + field(u * 4, v * 3, 2310) * 0.5, v * 1.15 + 60, 2300) - 0.5) * 3.4)
  return billow(u, v) * 0.62 + belly * 0.3 + field(u * 10, v * 2.6, 2350) * 0.05
}
// Fenda clara entre as barrigas, só perto do clarão; entra no brilho, então nasce sem borda.
const rift = (x: number, y: number) => {
  const [u, v] = under(x, y)
  const seam = Math.abs(field(u * 1.7 + 30, v * 1.1 + 30, 2500) * 0.7 + field(u * 4.4, v * 3, 2540) * 0.3 - 0.5)
  return Math.max(0, 0.42 * glow(x + 30, y) - 0.06 - seam * 1.7)
}
const glow = (x: number, y: number) => Math.exp(-(((x - GAP[0]) / 250) ** 2) - ((y - GAP[1]) / 74) ** 2)
const CEILING = relief(-70, -14, W + 30, 262, 7, (x, y) => {
  const thick = thickness(x, y)
  // Inclinação do lençol para o lado do clarão, medida um passo adiante, mais curto quanto mais longe.
  const reach = (VANISH - y) * 0.05
  const away = Math.hypot(GAP[0] - x, (GAP[1] - y) * 2) || 1
  const slope = thickness(x + ((GAP[0] - x) / away) * reach, y + ((GAP[1] - y) / away) * reach * 0.6) - thick
  return 0.46 + (0.5 - thick) * 1.15 - slope * 1.35 + glow(x, y) * 0.3 + rift(x, y) * 0.8 - Math.max(0, (x - 560) / 6000)
})
// Do fundo da base ao sol que vaza. São tons bastantes para o degrau entre vizinhos ficar abaixo do que o olho separa.
const RAMP = ['#717E95', '#8995A9', '#A0AABB', '#B7BFCB', '#CFD4DB', '#E6E6E6', '#FFFBF0']
const STEPS = 46
const TONES = Array.from({ length: STEPS + 1 }, (_, k): [number, string] => {
  const t = (k / STEPS) * (RAMP.length - 1)
  const i = Math.min(RAMP.length - 2, Math.floor(t))
  return [0.1 + (k / STEPS) * 0.92, mix(RAMP[i], RAMP[i + 1], t - i)]
})
const SHEETS = TONES.map(([level, ink]) => ({ d: contour(CEILING, level, 8), ink }))

// Farrapos escuros (pannus) que correm soltos por baixo da base.
const SCUD = relief(-70, -14, W + 30, 246, 7, (x, y) => {
  const [u, v] = under(x, y)
  return field(u * 1.5 + 9, v * 0.9 + 5, 2700) * 0.5 + field(u * 5 + 9, v * 3 + 5, 2730) * 0.34 + field(u * 12, v * 7, 2760) * 0.16 - glow(x, y) * 0.22
})
const PANNUS = Array.from({ length: 9 }, (_, k) => contour(SCUD, 0.53 + k * 0.024, 7))

export function WinterCeiling() {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-gap')}>
          <stop offset="0" stopColor="#FFFEF8" />
          <stop offset="0.35" stopColor="#FFF9EA" stopOpacity="0.6" />
          <stop offset="1" stopColor="#F2F2F2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="fi-sky-drift" style={{ '--dx': '38px', animationDuration: '120s' } as CSSProperties}>
        <rect x="-70" y="-14" width={W + 100} height="276" fill="#6C798F" />
        {SHEETS.map(({ d, ink }) => <path key={ink} d={d} fill={ink} />)}
      </g>
      <g className="fi-sky-drift" style={{ '--dx': '64px', animationDuration: '90s' } as CSSProperties}>
        {PANNUS.map((d, k) => <path key={k} d={d} fill="#66738A" opacity="0.045" />)}
      </g>
      <ellipse className="fi-sky-breathe" cx={GAP[0]} cy={GAP[1]} rx="210" ry="70" fill={def.url('fi-gap')} />
      <SnowVeils />
    </g>
  )
}
/** Barrigas claras do teto, para o luar (NightClouds). */
export const CEILING_LIT = Array.from({ length: 12 }, (_, k) => contour(CEILING, 0.4 + k * 0.045, 9))
