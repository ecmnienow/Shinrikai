import { useDef } from '../../battle/art'
import { W } from './HillsShape'
import { DAWN, MOON } from './layout'
import { SkyClouds } from './SkyClouds'
import { SkyMoon } from './SkyMoon'
import { SkyStars } from './SkyStars'
import { SkySunrise } from './SkySunrise'

/** Céu: o fundo da noite e o do amanhecer, as estrelas, a lua e as nuvens que a cobrem; derrotada, o sol nasce. */
export function Sky({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('inari-sky-night')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="210">
          <stop offset="0" stopColor="#060A1C" />
          <stop offset=".34" stopColor="#0E1736" />
          <stop offset=".66" stopColor="#1B2852" />
          <stop offset=".88" stopColor="#2C3B6A" />
          <stop offset="1" stopColor="#3A4A78" />
        </linearGradient>
        <radialGradient id={def.id('inari-sky-wash')} gradientUnits="userSpaceOnUse" cx={MOON[0]} cy={MOON[1]} r="300">
          <stop offset="0" stopColor="#7189CE" stopOpacity={0.5} />
          <stop offset=".3" stopColor="#4C61A4" stopOpacity={0.3} />
          <stop offset="1" stopColor="#3A4C8C" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('inari-sky-dawn')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="200">
          <stop offset="0" stopColor="#4A5688" />
          <stop offset=".3" stopColor="#7C6E9C" />
          <stop offset=".58" stopColor="#C6879A" />
          <stop offset=".8" stopColor="#F0A98C" />
          <stop offset="1" stopColor="#FFD49A" />
        </linearGradient>
      </defs>
      <rect width={W} height="300" fill={def.url('inari-sky-night')} />
      <rect width={W} height="300" fill={def.url('inari-sky-wash')} />
      <SkyStars s={s} />
      <rect className="inari-dawn" width={W} height="300" fill={def.url('inari-sky-dawn')} opacity={DAWN[s]} />
      {s === 4 && <SkySunrise />}
      <SkyMoon s={s} />
      <SkyClouds s={s} />
    </g>
  )
}
