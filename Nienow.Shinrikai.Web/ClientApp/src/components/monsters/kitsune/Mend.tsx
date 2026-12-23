import type { CSSProperties } from 'react'
import { noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { woundSpots } from './gashes'
import { useBefore } from './useBefore'

/*
 * Cura: a joia devolve o que guardou. De cada ferida que se fecha sai um fio de luz até ela, a pele acende e as faíscas
 * sobem. Só aparece quando d diminui, uma vez.
 */
const JEWEL: Pt = [282, 260]
const SPARKS = Array.from({ length: 9 }, (_, k) => ({ at: polar(4 + 9 * noise(8101 + k), k * 40 + 30 * noise(8121 + k)), r: 0.6 + 0.8 * noise(8141 + k) }))
const STAR = 'M0 -5C0.4 -1.2 1.2 -0.4 5 0C1.2 0.4 0.4 1.2 0 5C-0.4 1.2 -1.2 0.4 -5 0C-1.2 -0.4 -0.4 -1.2 0 -5Z'

// O fio sobe da joia em arco e pousa na ferida.
const threadTo = ([x, y]: Pt) => {
  const lift = Math.min(JEWEL[1], y) - 26
  return `M${pt(JEWEL)}C${num(JEWEL[0] + 10)} ${num(lift)} ${num(x - 30)} ${num(lift - 14)} ${pt([x, y])}`
}

export function Mend({ d }: { d: number }) {
  const def = useDef()
  const before = useBefore(d)
  if (before <= d) return null
  return (
    <g key={d}>
      <circle className="kitsune-mend-burst" cx={JEWEL[0]} cy={JEWEL[1]} r="12" fill="none" stroke="#E8F6FF" strokeWidth={2} />
      {woundSpots(d, before).map((spot, i) => {
        const lag = { '--i': i } as CSSProperties
        return (
          <g key={pt(spot)} style={lag}>
            <path className="kitsune-mend-thread" d={threadTo(spot)} pathLength={100} fill="none" stroke="#7FC4FF" strokeWidth={3} strokeLinecap="round" opacity={0.4} />
            <path className="kitsune-mend-thread" d={threadTo(spot)} pathLength={100} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" />
            <g transform={`translate(${pt(spot)})`}>
              <circle className="kitsune-mend-glow" r="17" fill={def.url('kitsune-pearl-core')} />
              <path className="kitsune-mend-glow" d={STAR} fill="#FFFFFF" />
              {SPARKS.map(({ at, r }) => (
                <circle key={pt(at)} className="kitsune-mend-spark" cx={num(at[0])} cy={num(at[1])} r={num(r)} fill="#DFF3FF" />
              ))}
            </g>
          </g>
        )
      })}
    </g>
  )
}
