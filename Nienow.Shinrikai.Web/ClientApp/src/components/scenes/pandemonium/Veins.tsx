import { STILL } from '../../battle/art'
import { fade, LAVA, RAGE } from './layout'
import { FALLS, SCORCH, veins } from './stone'

// Meia largura das frestas e o calor em que elas abrem, a cada faixa.
const HEATS = [[1.1, 0.56], [1.3, 0.44], [1.6, 0.34], [2, 0.22]]
// Como no lago, cada faixa é calculada quando o dragão chega nela e fica guardada para sair aos poucos.
const LEVELS: string[][][] = []
const levelOf = (k: number) => LEVELS[k] ??= [0, 1, 2].map((round) => veins(round, HEATS[k][0], HEATS[k][1], [-0.9, 0, 0.35 + HEATS[k][0] * 0.4]))

/** O miolo vivo da rocha: as frestas pulsam e alargam a cada faixa; na queda esfriam dos pés para fora. */
export function Veins({ s }: { s: number }) {
  return (
    <g>
      <g style={fade(RAGE[s])}>
        {SCORCH.map((d, i) => <path key={i} d={d} fill={[LAVA.dull, LAVA.deep, LAVA.body, '#ff9748'][i]} opacity={[0.3, 0.32, 0.4, 0.6][i]} />)}
      </g>
      {HEATS.map((_, k) => (k === s || LEVELS[k]) && levelOf(k).map(([halo, body, core], round) => (
        <g key={`${k}${round}`} style={{ ...fade(k === s ? 1 : 0), transitionDelay: s === 4 ? `${0.3 + round * 0.9}s` : '0s' }} fillRule="evenodd">
          <path d={halo} fill={LAVA.deep} opacity={0.45} />
          <path d={body} fill={LAVA.body} />
          <path d={core} fill={k > 1 ? LAVA.white : LAVA.hot}>
            {!STILL && <animate attributeName="opacity" values="1;.5;1" dur={`${6.4 - k}s`} begin={`${round * 0.8 - 6}s`} repeatCount="indefinite" />}
          </path>
        </g>
      )))}
      <g style={fade([0.6, 0.8, 1, 1, 0][s])} fill={LAVA.white}>
        {FALLS.map(([x, lip, foot], i) => (
          <ellipse key={x} cx={x} cy={lip} rx={1.3} ry={3.4} opacity={0}>
            {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;0 ${foot - lip}`} dur={`${2.6 + i * 0.7}s`} calcMode="spline" keySplines=".5 0 .8 .6" repeatCount="indefinite" />}
            {!STILL && <animate attributeName="opacity" values="0;.9;.8;0" dur={`${2.6 + i * 0.7}s`} repeatCount="indefinite" />}
          </ellipse>
        ))}
      </g>
    </g>
  )
}
