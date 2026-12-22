import { Fragment } from 'react'
import { num, useDef, type Pt } from '../../battle/art'
import { Birds } from './Birds'
import { GAP, WinterCeiling } from './Ceiling'
import { Cirrus, CloudDefs, SpringClouds, SummerClouds } from './Clouds'
import { H, W, type Season } from './layout'
import { AutumnShoals } from './Shoals'
import { SunlitCumulus } from './SpringLight'
import { SunsetAir } from './SunsetAir'

/**
 * Céu do Fushimi Inari: o azul leitoso da primavera, o cúmulo-nimbo do verão, as nuvens em escama (urokogumo) do fim da
 * tarde de outono e o teto de neve do inverno. A mata cobre da cumeeira para baixo, então tudo vive no alto e à esquerda.
 */
// Degradê do zênite ao horizonte, que fica escondido pela mata: [altura, cor].
const AIR: [number, string][][] = [
  [[0, '#74A4D6'], [90, '#9FC3E4'], [180, '#CFE0EC'], [270, '#EFE8E6'], [330, '#F8E8E0']],
  [[0, '#1F62BA'], [90, '#4289D2'], [180, '#7FB6E4'], [270, '#C2DEF0'], [330, '#DDEEF4']],
  [[0, '#35589C'], [62, '#6A7AAC'], [124, '#B9969E'], [180, '#EDB384'], [240, '#FFD08A'], [320, '#FFE2AA']],
  [[0, '#8693A8'], [90, '#A5B0C0'], [180, '#C2CAD4'], [300, '#DEE2E7']],
]
export const SUN: Pt[] = [[150, 120], [250, 40], [84, 226], GAP]
const SUN_R = [300, 260, 460, 240]
const SUN_INK = ['#FFF8E8', '#FFFFF4', '#FFE6A8', '#FBF8F0']
const HAZE = ['#F4ECEC', '#D8EAF4', '#FFDDA2', '#E2E6EA']

/** Halo do sol da estação: o brilho largo, o miolo e, no outono, o disco baixo entre a névoa. */
function Sun({ s }: { s: Season }) {
  const def = useDef()
  const [x, y] = SUN[s]
  return (
    <g>
      <circle cx={x} cy={y} r={SUN_R[s]} fill={def.url('fi-sun')} opacity={[0.9, 1, 1, 0.4][s]} />
      {s === 2 && (
        <g>
          <circle cx={x} cy={y} r="58" fill={def.url('fi-sun')} />
          <circle cx={x} cy={y} r="19" fill="#FFF9DE" />
        </g>
      )}
    </g>
  )
}

export function Sky({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fi-sky')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={H}>
          {AIR[s].map(([y, ink]) => <stop key={y} offset={`${num((y / H) * 100)}%`} stopColor={ink} />)}
        </linearGradient>
        <radialGradient id={def.id('fi-sun')}>
          <stop offset="0" stopColor={SUN_INK[s]} />
          <stop offset="0.12" stopColor={SUN_INK[s]} stopOpacity="0.72" />
          <stop offset="0.45" stopColor={SUN_INK[s]} stopOpacity="0.22" />
          <stop offset="1" stopColor={SUN_INK[s]} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={def.id('fi-haze')} gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="330">
          <stop offset="0" stopColor={HAZE[s]} stopOpacity="0" />
          <stop offset="0.55" stopColor={HAZE[s]} stopOpacity="0.4" />
          <stop offset="1" stopColor={HAZE[s]} stopOpacity="0.9" />
        </linearGradient>
        <CloudDefs s={s} />
      </defs>
      <rect width={W} height={H} fill={def.url('fi-sky')} />
      <Fragment key={s}>
        <Cirrus s={s} />
        {s === 1 && <Sun s={s} />}
        {s === 0 && <SunlitCumulus />}
        {s === 0 && <SpringClouds />}
        {s === 1 && <SummerClouds />}
        {s === 2 && <SunsetAir />}
        {s === 2 && <AutumnShoals />}
        {s === 3 && <WinterCeiling />}
        {s !== 1 && <Sun s={s} />}
      </Fragment>
      {/* O ar grosso perto do monte lava o pé das nuvens. */}
      <rect y="130" width={W} height="210" fill={def.url('fi-haze')} opacity={[0.8, 0.55, 0.6, 0.7][s]} />
      <Birds key={`birds-${s}`} s={s} />
    </g>
  )
}
