import type { CSSProperties, ReactNode } from 'react'
import { num } from '../../battle/art'
import { p3, px, type P3 } from './layout'

/** Figura posta no chão da cena, em unidades de 100 por 1,65 m, com os pés em (0, 0). */
export const Figure = ({ at, children, className, style, cast, shadow = 24, tall = 46 }: { at: P3; children: ReactNode; cast?: string; shadow?: number; tall?: number; className?: string; style?: CSSProperties }) => {
  const [x, y] = p3(at)
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${num(px(at[2]) * 1.65)}) scale(0.01)`}>
      {/* Sombra: a de contato, escura, e a projetada para longe do sol. Nas pessoas é o próprio contorno, deitado no chão. */}
      {cast && <path d={cast} transform="matrix(1 0.03 -0.72 0.13 0 0)" fill="#1E1A28" opacity="0.26" />}
      {!cast && <path d={`M${-shadow * 0.6} 0C${tall * 0.3} ${-shadow * 0.34} ${tall} ${-shadow * 0.3} ${tall * 1.3} ${-shadow * 0.08}C${tall} ${shadow * 0.18} ${tall * 0.3} ${shadow * 0.2} ${-shadow * 0.6} 0Z`} fill="#1E1A28" opacity="0.2" />}
      <ellipse cx="2" cy="1" rx={shadow * 0.7} ry={shadow * 0.14} fill="#1E1A28" opacity="0.32" />
      <g className={className} style={style}>{children}</g>
    </g>
  )
}

/** Caminhada de um ponto a outro do chão: anda e diminui (ou cresce) com a distância; aparece e some nas pontas. */
export function Walk({ from, to, dur, delay = 0, children }: { from: P3; to: P3; dur: number; delay?: number; children: ReactNode }) {
  const [[x0, y0], [x1, y1]] = [p3(from), p3(to)]
  const style = { '--dx': `${num(x1 - x0)}px`, '--dy': `${num(y1 - y0)}px`, '--k': num(from[2] / to[2]), transformOrigin: `${num(x0)}px ${num(y0)}px`, animationDuration: `${dur}s`, animationDelay: `${-delay}s` } as CSSProperties
  return <g className="fi-walk" style={style}>{children}</g>
}
