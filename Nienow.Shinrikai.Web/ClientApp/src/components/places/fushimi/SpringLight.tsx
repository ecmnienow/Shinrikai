import type { CSSProperties } from 'react'
import { num, polar, pt, useDef, type Pt } from '../../battle/art'
import { SUNLIT } from './Clouds'
import { tuft } from './layout'
import { relit } from './relight'

/** A luz da primavera à esquerda: o cúmulo contra o sol e a bruma baixa que ela atravessa sobre as serras. */
const SUN: Pt = [150, 120]
const { body, tones, edge } = relit(SUNLIT, SUN, 8)

/** Cúmulo rente ao sol: miolo azulado, tons que clareiam para a luz e a borda acesa, com o halo que vaza por ela. */
export function SunlitCumulus() {
  const def = useDef()
  return (
    <g className="fi-sky-drift" style={{ '--dx': '12px', animationDuration: '126s' } as CSSProperties}>
      <defs>
        <linearGradient id={def.id('fi-sunlit-body')} gradientUnits="userSpaceOnUse" x1="180" y1="118" x2="300" y2="222">
          <stop offset="0" stopColor="#EDEFF7" />
          <stop offset="0.55" stopColor="#CBD4E6" />
          <stop offset="1" stopColor="#BCC7DE" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id={def.id('fi-sunlit-tone')} gradientUnits="userSpaceOnUse" cx={SUN[0]} cy={SUN[1]} r="230">
          <stop offset="0" stopColor="#FFF6DC" />
          <stop offset="0.5" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F4F2FA" stopOpacity="0.7" />
        </radialGradient>
        <radialGradient id={def.id('fi-sunlit-edge')} gradientUnits="userSpaceOnUse" cx={SUN[0]} cy={SUN[1]} r="170">
          <stop offset="0.2" stopColor="#FFFBEA" />
          <stop offset="0.6" stopColor="#FFFDF4" stopOpacity="0.6" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={[[206, 214, 34, 5], [262, 217, 46, 6], [318, 212, 30, 4]].map(([x, y, rx, ry], k) => tuft([x, y], rx, ry, 18900 + k * 11, 11, 0.7)).join('')} fill="#CBD4E6" opacity="0.6" />
      <path d={body} fill={def.url('fi-sunlit-body')} />
      {tones.map((d, k) => <path key={k} d={d} fill={def.url('fi-sunlit-tone')} opacity="0.26" />)}
      <path d={edge} fill="none" stroke={def.url('fi-sunlit-edge')} strokeWidth="5" strokeLinecap="round" opacity="0.26" />
      <path d={edge} fill="none" stroke={def.url('fi-sunlit-edge')} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
    </g>
  )
}

// Bancos de bruma nas grotas das serras do fundo, do mais alto ao mais baixo: [x, y, rx, ry, força]. Param antes do telhado.
const BANKS = [[70, 216, 120, 11, 0.6], [206, 208, 84, 9, 0.5], [28, 240, 110, 14, 0.8], [150, 238, 92, 12, 0.7], [250, 230, 58, 9, 0.5], [84, 264, 110, 15, 0.8], [180, 256, 54, 9, 0.45]]
const RAYS = [[42, 3.4, 0.7], [57, 4.6, 1], [72, 3, 0.8], [88, 5, 0.9], [106, 3.6, 0.6]]
const shaft = (a: number, half: number) => {
  const tip = (r: number, b: number): Pt => {
    const [dx, dy] = polar(r, b)
    return [SUN[0] + dx, SUN[1] + dy]
  }
  return `M${[tip(40, a - half * 0.6), tip(190, a - half), tip(190, a + half), tip(40, a + half * 0.6)].map(pt).join('L')}Z`
}

/** Por cima da terra (svg do clima): cada banco é uma mancha de gradiente que respira, com o topo dourado pelo sol. */
export function RangeMist() {
  const def = useDef()
  return (
    <g className="place-day">
      <defs>
        <radialGradient id={def.id('fi-range-mist')} cx="0.5" cy="0.4">
          <stop offset="0" stopColor="#FFFBF2" stopOpacity="0.6" />
          <stop offset="0.5" stopColor="#F6F2F2" stopOpacity="0.32" />
          <stop offset="1" stopColor="#EEF0F6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fi-range-ray')} gradientUnits="userSpaceOnUse" cx={SUN[0]} cy={SUN[1]} r="190">
          <stop offset="0.2" stopColor="#FFF6DA" stopOpacity="0" />
          <stop offset="0.5" stopColor="#FFF6DA" stopOpacity="0.2" />
          <stop offset="1" stopColor="#FFF6DA" stopOpacity="0" />
        </radialGradient>
      </defs>
      {BANKS.map(([x, y, rx, ry, o], k) => (
        <g key={k} opacity={o}>
          <ellipse className="fi-sky-mist" style={{ '--dx': `${k % 2 ? -12 : 14}px`, animationDuration: `${19 + k * 3}s`, animationDelay: `${-k * 5}s` } as CSSProperties} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('fi-range-mist')} />
        </g>
      ))}
      {RAYS.map(([a, half, o]) => (
        <g key={a} opacity={num(o)} fill={def.url('fi-range-ray')}>
          <path d={shaft(a, half) + shaft(a + half * 0.9, half * 0.4)} />
        </g>
      ))}
    </g>
  )
}
