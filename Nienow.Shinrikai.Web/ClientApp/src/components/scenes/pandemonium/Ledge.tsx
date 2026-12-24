import { LAVA, type Pt } from './layout'
import { PLANES, SCORCH, veins } from './stone'

// A rocha fria: as frestas fundas, com um resto de vermelho no fundo, que é o que sobra depois da queda.
const [DARK, DULL] = [0, 1, 2].map((round) => veins(round, 2.2, -1, [0, 1.1])).reduce(([a, b], [c, d]) => [a + c, b + d])
// Onde cada garra crava.
const TIPS: Pt[] = [[112, 573], [126, 581], [157, 581], [198, 557], [366, 584], [417, 595], [454, 589], [477, 582]]

/** A rocha de magma em que ele pisa, fria; o que arde nela é pintado por cima, em Veins. */
export function Ledge() {
  return (
    <g>
      <defs>
        <radialGradient id="pand-ledge-weight"><stop offset="0" stopColor="#050304" stopOpacity={0.85} /><stop offset=".5" stopColor="#050304" stopOpacity={0.5} /><stop offset="1" stopColor="#050304" stopOpacity={0} /></radialGradient>
      </defs>
      {PLANES.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}
      <path d={DARK} fillRule="evenodd" fill="#0a0607" />
      <path d={DULL} fillRule="evenodd" fill="#5a1407" />
      <path d={SCORCH[0]} fill={LAVA.dull} opacity={0.12} />
      {[[178, 574, 112, 19], [420, 577, 106, 19], [545, 574, 100, 15]].map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#pand-ledge-weight)" />)}
      {TIPS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={17} ry={4.4} fill="url(#pand-ledge-weight)" />)}
    </g>
  )
}
