import type { CSSProperties } from 'react'
import { useDef } from '../../battle/art'

// Bancos de névoa rentes ao capim: x, y, meia largura e meia altura. Passam atrás do kuyōtō e na frente da roda.
const BANKS = [[300, 263, 96, 6], [392, 259, 84, 5], [468, 276, 92, 7], [560, 284, 104, 7], [646, 262, 80, 6], [600, 254, 90, 5]]

/** Névoa rente ao campo ao luar, mais grossa no amanhecer. */
export function Mist({ dawn }: { dawn: boolean }) {
  const def = useDef()
  const color = dawn ? '#F6D8C4' : '#A9BCE0'
  return (
    <g className="odo-mist" opacity={dawn ? 0.7 : 0.45}>
      <defs>
        <radialGradient id={def.id('mist-bank')}>
          <stop offset="0" stopColor={color} stopOpacity={0.5} />
          <stop offset=".55" stopColor={color} stopOpacity={0.2} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      {BANKS.map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('mist-bank')} style={{ '--i': i } as CSSProperties} />)}
    </g>
  )
}
