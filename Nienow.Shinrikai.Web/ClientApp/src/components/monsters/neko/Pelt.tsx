import { useDef } from '../../battle/art'
import type { Pelt } from '../kitsune/fur'
import { MOONLIGHT, type Tones } from './coat'

/** Um campo de pelo nos quatro tons dele. */
export const Fur = ({ of, tones, glint = 0.8 }: { of: Pelt; tones: Tones; glint?: number }) => (
  <>
    <path d={of.deep} fill={tones.deep} />
    <path d={of.dark} fill={tones.dark} />
    <path d={of.light} fill={tones.light} />
    <path d={of.bright} fill={tones.bright} opacity={glint} />
  </>
)

/** Pelo que passa da silhueta, com os fios acesos pelo luar quando a borda está virada para ele. */
export const Fringe = ({ of, color, moon = 0, glow = MOONLIGHT }: { of: { fill: string; glint: string }; color: string; moon?: number; glow?: string }) => (
  <>
    <path d={of.fill} fill={color} />
    {moon > 0 && <path d={of.glint} fill={glow} opacity={moon} />}
  </>
)

/** Sombra ou luz macia sem filtro: uma elipse de degradê, barata de repintar com o corpo andando. */
export const Soft = ({ at: [x, y], r: [rx, ry], turn = 0, light = false, opacity = 1 }: { at: [number, number]; r: [number, number]; turn?: number; light?: boolean; opacity?: number }) => (
  <ellipse rx={rx} ry={ry} transform={`translate(${x} ${y}) rotate(${turn})`} fill={useDef().url(light ? 'neko-sheen' : 'neko-hollow')} opacity={opacity} />
)

/** Degradês que as partes do corpo dividem. */
export function CoatDefs() {
  const def = useDef()
  return (
    <>
      <radialGradient id={def.id('neko-hollow')}>
        <stop offset="0" stopColor="#120A06" stopOpacity={0.75} />
        <stop offset=".5" stopColor="#120A06" stopOpacity={0.34} />
        <stop offset="1" stopColor="#120A06" stopOpacity={0} />
      </radialGradient>
      {/* Poeira do campo: densa no miolo e desfeita na borda. */}
      <radialGradient id={def.id('neko-dust')}>
        <stop offset="0" stopColor="#A89878" stopOpacity={0.9} />
        <stop offset=".55" stopColor="#8A7A62" stopOpacity={0.5} />
        <stop offset="1" stopColor="#8A7A62" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('neko-sheen')}>
        <stop offset="0" stopColor="#F2F0F4" stopOpacity={0.6} />
        <stop offset=".5" stopColor="#F2F0F4" stopOpacity={0.24} />
        <stop offset="1" stopColor="#F2F0F4" stopOpacity={0} />
      </radialGradient>
    </>
  )
}
