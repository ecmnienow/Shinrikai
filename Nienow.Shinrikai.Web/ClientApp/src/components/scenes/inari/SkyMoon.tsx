import { noise, num, useDef } from '../../battle/art'
import { DAWN, MOON, NIGHT, SUN } from './layout'

/*
 * Lua minguante de antes da aurora: o limbo aceso aponta para onde o sol vai nascer (SUN), e o resto do disco aparece na
 * luz cinérea. Desenhada em pé (limbo à esquerda) e girada para lá.
 */
const TILT = num((Math.atan2(SUN[1] - MOON[1], SUN[0] - MOON[0]) * 180) / Math.PI - 180)
// O terminador não é um arco limpo: as bordas das crateras entram na sombra.
const TERMINATOR = [[-6, 18], [-9.4, 13.6], [-9.2, 10.8], [-11.8, 7.4], [-11.2, 4.2], [-12.4, 1], [-11.6, -2.8], [-12.2, -5.4], [-10.6, -8.6], [-9.8, -12.4], [-6.8, -16.6]]
const CRESCENT = `M0 -22A22 22 0 0 0 0 22Q-3 20.6 ${TERMINATOR.map((p) => p.join(' ')).join('L')}Q-3.6 -20.4 0 -22Z`
// Mares do lado cinzento e do lado aceso, e as crateras rentes ao terminador, que é onde o relevo faz sombra.
const MARIA = [[3, -9, 9, 6], [12, -1, 6, 8], [1, 5, 9, 5], [9, 10, 6, 4], [-4, -3, 5, 7]]
const STAINS = 'M-18.6 -6C-17 -8.4 -14.6 -8 -14.2 -5.4C-14 -3 -16 -1.4 -18 -2.4C-19.4 -3.2 -19.4 -4.8 -18.6 -6ZM-16.8 7C-15 5.6 -13.4 7 -13.8 9.4C-14.4 11.6 -16.6 11.4 -17.4 9.8C-17.8 8.8 -17.6 7.8 -16.8 7Z'
const CRATERS = Array.from({ length: 8 }, (_, k) => {
  const y = -13.6 + k * 4 + noise(k + 50) * 1.6
  const edge = -Math.sqrt(484 - y * y)
  return [edge * (0.64 + noise(k + 70) * 0.22), y, 0.4 + noise(k + 90) ** 2 * 0.9]
})
const rim = (dir: number) => CRATERS.map(([x, y, r]) => `M${num(x)} ${num(y - r)}A${num(r)} ${num(r)} 0 0 ${dir} ${num(x)} ${num(y + r)}`).join('')

/** A lua, o disco cinéreo e o halo em camadas; de dia fica só o crescente pálido. */
export function SkyMoon({ s }: { s: number }) {
  const def = useDef()
  return (
    <g className="inari-dawn" opacity={1 - DAWN[s] * 0.62}>
      <defs>
        <radialGradient id={def.id('inari-sky-halo')}>
          <stop offset="0" stopColor="#DCE6FF" stopOpacity={0.62} />
          <stop offset=".22" stopColor="#B9C9F6" stopOpacity={0.4} />
          <stop offset=".34" stopColor="#8FA4DE" stopOpacity={0.2} />
          <stop offset=".62" stopColor="#6E86CC" stopOpacity={0.08} />
          <stop offset="1" stopColor="#6E86CC" stopOpacity={0} />
        </radialGradient>
        {/* Coroa: o anel de gotículas em volta do halo, quente por dentro e azul por fora. */}
        <radialGradient id={def.id('inari-sky-corona')}>
          <stop offset=".62" stopColor="#E6D8C8" stopOpacity={0} />
          <stop offset=".78" stopColor="#E6D8C8" stopOpacity={0.06} />
          <stop offset=".86" stopColor="#B9C9F6" stopOpacity={0.07} />
          <stop offset="1" stopColor="#8FA4DE" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('inari-sky-ashen')} cx=".62" cy=".5" r=".62">
          <stop offset="0" stopColor="#3C4B78" />
          <stop offset=".8" stopColor="#33426E" />
          <stop offset="1" stopColor="#54679C" />
        </radialGradient>
        <radialGradient id={def.id('inari-sky-mare')}>
          <stop offset="0" stopColor="#222D54" stopOpacity={0.6} />
          <stop offset="1" stopColor="#222D54" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('inari-sky-crescent')} gradientUnits="userSpaceOnUse" x1="-22" y1="0" x2="-4" y2="0">
          <stop offset="0" stopColor="#FFFFF6" />
          <stop offset=".45" stopColor="#F3F1DE" />
          <stop offset="1" stopColor="#A9B2C8" />
        </linearGradient>
      </defs>
      <g className="inari-dawn" opacity={NIGHT[s]}>
        <circle cx={MOON[0]} cy={MOON[1]} r="110" fill={def.url('inari-sky-halo')} />
        <circle cx={MOON[0]} cy={MOON[1]} r="66" fill={def.url('inari-sky-corona')} />
        <g transform={`translate(${MOON.join(' ')}) rotate(${TILT})`}>
          <circle r="22" fill={def.url('inari-sky-ashen')} />
          {MARIA.map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('inari-sky-mare')} />)}
        </g>
      </g>
      <g transform={`translate(${MOON.join(' ')}) rotate(${TILT})`}>
        <path d={CRESCENT} fill={def.url('inari-sky-crescent')} />
        <path d={STAINS} fill="#9FA6B8" opacity={0.42} />
        <path d={rim(1)} fill="none" stroke="#7C849C" strokeWidth={0.4} opacity={0.6} />
        <path d={rim(0)} fill="none" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.7} />
        <path d="M0 -22A22 22 0 0 0 0 22" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.8} />
      </g>
    </g>
  )
}
