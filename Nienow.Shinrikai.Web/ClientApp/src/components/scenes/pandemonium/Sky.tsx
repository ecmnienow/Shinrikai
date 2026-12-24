import { ASH, H, HORIZON, LEFT, poly, TOP, W } from './layout'
import { BANKS, HOLE, RANGES } from './vault'

// Feixes que descem do rasgo.
const RAYS = [[206, 246, 0.6], [268, 330, 1], [352, 380, 0.8], [408, 462, 0.6]]

export function Sky() {
  return (
    <g>
      <defs>
        {RANGES.map(({ outline }, i) => <clipPath key={i} id={`pand-range-${i}`}><path d={outline} /></clipPath>)}
        <radialGradient id="pand-hole" cx={HOLE[0]} cy={HOLE[1]} r={175} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#eef0f6" stopOpacity={0.95} />
          <stop offset=".4" stopColor="#c9ccd6" stopOpacity={0.6} />
          <stop offset=".7" stopColor="#9a9aa4" stopOpacity={0.2} />
          <stop offset="1" stopColor={ASH.pale} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="pand-ray" x1="0" y1={TOP} x2="0" y2={250} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e9e7ee" stopOpacity={0.16} />
          <stop offset="1" stopColor="#e9e7ee" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="pand-haze" x1="0" y1={270} x2="0" y2={HORIZON} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6b4538" stopOpacity={0} />
          <stop offset=".7" stopColor="#74493a" stopOpacity={0.5} />
          <stop offset="1" stopColor="#8a4b30" stopOpacity={0.85} />
        </linearGradient>
      </defs>
      <rect x={LEFT} y={TOP} width={W} height={H} fill="#3d312f" />
      {BANKS.map(({ tones, belly }, k) => (
        <g key={k}>
          {tones.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}
          {belly.map((d, i) => <path key={i} d={d} fill="#9c3d1c" opacity={0.13} />)}
          {k === 0 && <rect x={LEFT} y={TOP} width={W} height={160} fill="url(#pand-hole)" />}
        </g>
      ))}
      {RAYS.map(([a, b, k]) => <path key={a} d={poly([[HOLE[0] - 6, HOLE[1]], [HOLE[0] + 6, HOLE[1]], [b, 260], [a, 260]])} fill="url(#pand-ray)" opacity={k} />)}
      <rect x={LEFT} y={270} width={W} height={HORIZON - 260} fill="url(#pand-haze)" />
      {RANGES.map(({ tones }, k) => (
        <g key={k}>
          <g clipPath={`url(#pand-range-${k})`}>{tones.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}</g>
          <rect x={LEFT} y={270} width={W} height={HORIZON - 260} fill="url(#pand-haze)" opacity={0.6 - k * 0.2} />
        </g>
      ))}
    </g>
  )
}
