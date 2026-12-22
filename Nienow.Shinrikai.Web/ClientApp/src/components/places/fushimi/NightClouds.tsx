import type { CSSProperties, ReactNode } from 'react'
import { useDef, type Pt } from '../../battle/art'
import { CEILING_LIT } from './Ceiling'
import { NIGHT_CLOUDS } from './Clouds'
import type { Season } from './layout'
import { relit } from './relight'
import { SHOAL_BODY } from './Shoals'

/**
 * As nuvens do dia acesas pela lua. Vão no svg do véu da noite, entre o céu e a terra: o monte, o telhado e os ramos as
 * cobrem, e a tinta azul que multiplica a cena dá a cor do luar ao branco daqui. Cada uma deriva no passo da nuvem do dia.
 */
export const MOONS: Pt[] = [[560, 74], [466, 48], [560, 74], [560, 74]]

const Drift = ({ dx, dur, children }: { dx: number; dur: number; children: ReactNode }) => (
  <g className="fi-sky-drift" style={{ '--dx': `${dx}px`, animationDuration: `${dur}s` } as CSSProperties}>{children}</g>
)
const PACE = { spring: [[26, 132], [12, 126]], summer: [[9, 130], [14, 100]] }
const LIT = {
  spring: NIGHT_CLOUDS.spring.map((c) => relit(c, MOONS[0], 6)),
  summer: NIGHT_CLOUDS.summer.map((c) => relit(c, MOONS[1], 10)),
}

export function NightClouds({ s }: { s: Season }) {
  const def = useDef()
  const [x, y] = MOONS[s]
  // Alcance do luar: longo no ar enevoado da primavera e debaixo do teto do inverno, curto no céu limpo.
  const reach = [470, 430, 440, 560][s]
  const wash = def.url('fi-moon-wash')
  return (
    <g key={s}>
      <defs>
        <radialGradient id={def.id('fi-moon-wash')} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={reach}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.7" />
          <stop offset="0.22" stopColor="#EEF2FF" stopOpacity="0.44" />
          <stop offset="0.6" stopColor="#C8D2F4" stopOpacity="0.2" />
          <stop offset="1" stopColor="#A8B4E4" stopOpacity="0.07" />
        </radialGradient>
        <radialGradient id={def.id('fi-moon-rim')} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={reach}>
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.3" stopColor="#F4F6FF" stopOpacity="0.85" />
          <stop offset="0.7" stopColor="#D8E0FF" stopOpacity="0.42" />
          <stop offset="1" stopColor="#C0CCF8" stopOpacity="0.14" />
        </radialGradient>
        <radialGradient id={def.id('fi-moon-air')} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={reach * 0.7}>
          <stop offset="0" stopColor="#E8EEFF" stopOpacity="0.4" />
          <stop offset="0.4" stopColor="#A8B8EC" stopOpacity="0.16" />
          <stop offset="1" stopColor="#8898DC" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={reach * 0.7} fill={def.url('fi-moon-air')} />
      {(s === 0 || s === 1) && LIT[s === 0 ? 'spring' : 'summer'].map(({ body, tones, edge }, k) => {
        const [dx, dur] = PACE[s === 0 ? 'spring' : 'summer'][k]
        return (
          <Drift key={k} dx={dx} dur={dur}>
            <path d={body} fill={wash} opacity="0.55" />
            {tones.map((d, i) => <path key={i} d={d} fill={wash} opacity="0.2" />)}
            <g fill="none" stroke={def.url('fi-moon-rim')} strokeLinecap="round" strokeLinejoin="round">
              <path d={edge} strokeWidth="6" opacity="0.14" />
              <path d={edge} strokeWidth="3" opacity="0.26" />
              <path d={edge} strokeWidth="1.1" opacity="0.8" />
            </g>
          </Drift>
        )
      })}
      {s === 2 && SHOAL_BODY.map((d, k) => <Drift key={k} dx={k ? 20 : 34} dur={k ? 130 : 100}><path d={d} fill={def.url('fi-moon-rim')} opacity="0.75" /></Drift>)}
      {s === 3 && <Drift dx={38} dur={120}>{CEILING_LIT.map((d, k) => <path key={k} d={d} fill={wash} opacity="0.17" />)}</Drift>}
    </g>
  )
}
