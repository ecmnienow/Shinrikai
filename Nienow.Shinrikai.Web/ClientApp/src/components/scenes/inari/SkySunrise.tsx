import { num, useDef } from '../../battle/art'
import { SUN } from './layout'

// Feixes que passam entre os picos [ângulo, alcance, largura, opacidade]: poucos, desiguais, rasantes e sem borda. Um
// leque inteiro e regular viraria a bandeira do sol nascente.
const RAYS = [[-171, 150, 5, 0.6], [-158, 118, 8, 0.5], [-141, 96, 4, 0.36], [-37, 104, 6, 0.36], [-24, 132, 9, 0.5], [-9, 150, 5, 0.6]]

/** O sol nascendo no vale entre as serras: clarão largo, feixes rasantes e o disco, que os montes cortam. */
export function SkySunrise() {
  const def = useDef()
  return (
    <g transform={`translate(${SUN.map(num).join(' ')})`}>
      <defs>
        <radialGradient id={def.id('inari-sky-sunglow')}>
          <stop offset="0" stopColor="#FFF3CC" stopOpacity={0.95} />
          <stop offset=".12" stopColor="#FFDDA0" stopOpacity={0.75} />
          <stop offset=".36" stopColor="#FFB47C" stopOpacity={0.34} />
          <stop offset="1" stopColor="#F09A80" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('inari-sky-ray')}>
          <stop offset="0" stopColor="#FFF0C4" stopOpacity={0.6} />
          <stop offset=".5" stopColor="#FFE0A8" stopOpacity={0.24} />
          <stop offset="1" stopColor="#FFD79A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('inari-sky-sun')}>
          <stop offset="0" stopColor="#FFFDEE" />
          <stop offset=".7" stopColor="#FFEFB8" />
          <stop offset="1" stopColor="#FFCB7E" />
        </radialGradient>
      </defs>
      <ellipse className="inari-morning" rx="230" ry="120" fill={def.url('inari-sky-sunglow')} />
      <g className="inari-morning">
        <g className="inari-rays">
          {RAYS.map(([deg, reach, w, o]) => <ellipse key={deg} cx={reach} rx={reach} ry={w} transform={`rotate(${deg})`} fill={def.url('inari-sky-ray')} opacity={o} />)}
        </g>
      </g>
      <circle className="inari-sunrise" r="19" fill={def.url('inari-sky-sun')} />
    </g>
  )
}
