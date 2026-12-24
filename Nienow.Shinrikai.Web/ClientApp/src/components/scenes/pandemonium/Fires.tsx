import { STILL } from '../../battle/art'
import { fade, LAVA, num, pick, type Pt } from './layout'
import { HOLLOWS, RELICS } from './relics'
import { Heat } from './Rock'

// Línguas de fogo de altura 1, com a base em 0: a alta, a que se divide e a que lambe a pedra.
const TONGUES = [
  [[-0.16, 0], [-0.32, -0.2, -0.02, -0.34, -0.12, -0.55], [-0.18, -0.72, 0, -0.84, 0.12, -1], [0.07, -0.82, 0.17, -0.72, 0.12, -0.52], [0.09, -0.36, 0.3, -0.24, 0.16, 0]],
  [[-0.3, 0], [-0.44, -0.2, -0.26, -0.34, -0.36, -0.6], [-0.2, -0.5, -0.12, -0.36, -0.12, -0.2], [-0.05, -0.42, -0.1, -0.66, 0.08, -1], [0.1, -0.68, 0.25, -0.5, 0.2, -0.22], [0.27, -0.32, 0.31, -0.42, 0.29, -0.54], [0.43, -0.36, 0.42, -0.14, 0.3, 0]],
  [[-0.7, 0], [-0.5, -0.2, -0.24, -0.2, -0.06, -0.42], [0.08, -0.6, 0.14, -0.78, 0.4, -1], [0.3, -0.7, 0.42, -0.52, 0.36, -0.3], [0.5, -0.36, 0.58, -0.46, 0.7, -0.56], [0.74, -0.24, 0.66, -0.1, 0.5, 0]],
]
const tongue = (shape: number, h: number, w: number) => TONGUES[shape].map((c, i) => `${i ? 'C' : 'M'}${c.map((v, k) => num(v * (k % 2 ? h : w))).join(' ')}`).join('')
// O fogo de cada canto, ao longo das fendas da pedra: língua, lugar, altura e largura (negativa espelha).
const LICKS: [shape: number, x: number, y: number, h: number, w: number][] = [
  [2, -34, 641, 9, 16], [1, -14, 645, 23, 26], [0, -2, 645, 15, -30], [2, 6, 645, 9, 20],
  [2, 741, 647, 7, 16], [2, 757, 644, 13, 20], [0, 766, 643, 23, 34], [1, 778, 641, 34, -28], [2, 792, 638, 15, -22],
]
const GLOWS: Pt[] = [[-10, 638], [774, 636]]
const WISPS: [x: number, y: number, rx: number, ry: number, dx: number, dur: number][] = [[-40, 622, 90, 8, 60, 19], [60, 606, 70, 5, 70, 23], [690, 618, 90, 7, -70, 21]]

const Flicker = ({ k }: { k: number }) => (STILL ? null : (
  <animateTransform attributeName="transform" type="scale" dur={`${num(pick(k + 5, 0.7, 1.5))}s`} repeatCount="indefinite"
    values={`1 1;${num(pick(k, 0.7, 0.9))} ${num(pick(k + 1, 1.1, 1.4))};1.1 ${num(pick(k + 2, 0.5, 0.7))};${num(pick(k + 3, 0.8, 1))} ${num(pick(k + 4, 1, 1.3))};1 1`} />
))

/** O fogo do primeiro plano: a brasa dentro da caveira, o fogo baixo que lambe as fendas e a fumaça rente ao chão. */
export function Fires({ s }: { s: number }) {
  return (
    <g>
      <defs>
        <radialGradient id="pand-fire-socket" cy=".95" fy=".95" r=".95"><stop offset="0" stopColor={LAVA.hot} /><stop offset=".3" stopColor={LAVA.body} /><stop offset=".65" stopColor={LAVA.dull} stopOpacity={0.8} /><stop offset="1" stopColor={LAVA.dull} stopOpacity={0} /></radialGradient>
        <linearGradient id="pand-fire-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={LAVA.deep} stopOpacity={0} /><stop offset=".3" stopColor={LAVA.body} stopOpacity={0.75} /><stop offset=".65" stopColor={LAVA.deep} stopOpacity={0.7} /><stop offset="1" stopColor={LAVA.dull} stopOpacity={0.1} /></linearGradient>
        <linearGradient id="pand-fire-heart" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={LAVA.body} stopOpacity={0} /><stop offset=".4" stopColor={LAVA.hot} stopOpacity={0.9} /><stop offset="1" stopColor={LAVA.body} stopOpacity={0.4} /></linearGradient>
        <radialGradient id="pand-fire-glow"><stop offset="0" stopColor={LAVA.body} stopOpacity={0.4} /><stop offset="1" stopColor={LAVA.deep} stopOpacity={0} /></radialGradient>
        <radialGradient id="pand-fire-haze"><stop offset="0" stopColor="#8f858a" stopOpacity={0.34} /><stop offset="1" stopColor="#8f858a" stopOpacity={0} /></radialGradient>
      </defs>
      <g style={fade([0.7, 0.85, 1, 1, 0][s])}>
        <Heat of={RELICS} />
        {HOLLOWS.map((d) => (
          <path key={d} d={d} fill="url(#pand-fire-socket)">
            {!STILL && <animate attributeName="opacity" values=".6;1;.75;.95;.6" dur="3.1s" repeatCount="indefinite" />}
          </path>
        ))}
        {GLOWS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={82} ry={30} fill="url(#pand-fire-glow)" />)}
        {LICKS.map(([shape, x, y, h, w], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d={tongue(shape, h, w)} fill="url(#pand-fire-flame)"><Flicker k={i * 7} /></path>
            <path d={tongue(shape, h * 0.6, w * 0.6)} fill="url(#pand-fire-heart)"><Flicker k={i * 7 + 3} /></path>
          </g>
        ))}
      </g>
      {WISPS.map(([x, y, rx, ry, dx, dur], i) => (
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="url(#pand-fire-haze)">
          {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${dx} -6`} dur={`${dur}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="opacity" values="0;1;.7;0" dur={`${dur}s`} repeatCount="indefinite" />}
        </ellipse>
      ))}
    </g>
  )
}
