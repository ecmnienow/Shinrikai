import { Fragment } from 'react'
import { STILL } from '../../battle/art'
import { outlines } from './contour'
import { HEAT, ISLANDS, LAKE, seams, SPIRES } from './lava'
import { fade, HORIZON, LAVA, num, pick, poly, RAGE, type Pt } from './layout'
import { clamp, fbm, field, ramp } from './planes'
import { Heat } from './Rock'

/*
 * O que se mexe no lago. Cada faixa tem as suas fendas, mais largas e em mais lugares; duas metades delas pulsam em
 * contratempo e o clarão parece andar pela crosta.
 */
const TIDE = field(LAKE, (x, y) => Math.sin(x / 62 + y / 11) * 1.6)
// Meia largura das fendas, calor em que abrem, abertura das poças, largura do fosso em volta da rocha e onde começa o miolo claro.
const HEATS = [[1.05, 0.5, 0, 5.4, 2.6], [1.5, 0.25, 0.55, 6.4, 1.9], [2.1, 0, 0.8, 7.6, 1.5], [2.4, -0.35, 1.05, 9, 1.4]]
// Cada faixa só é calculada quando o dragão chega nela, e daí em diante fica guardada para sair de cena aos poucos.
const LEVELS: string[][][] = []
const levelOf = (k: number) => LEVELS[k] ??= [1, -1].map((side) => {
  const [w, from, pool, moat, core] = HEATS[k]
  const open = (i: number) => w * ramp(HEAT[i], from, from + 0.35) * clamp(0.5 + side * TIDE[i])
  return seams(open, [-0.8, 0, core], side > 0 ? moat : 0, side > 0 ? pool : 0)
})
// Reflexo da cascata e das correntes do monte na crosta distante: riscos deitados, mais ralos para os lados.
const gleam = (cx: number, reach: number, level: number) => outlines(LAKE, field(LAKE, (x, y, i) => {
  const deep = y - HORIZON
  const under = 0.7 * Math.exp(-(((x - cx) / (reach * (0.5 + deep / 70))) ** 2)) - deep / 110
  return under < 0.05 ? -1 : Math.min(-ISLANDS.mask[i], fbm((x - cx) / 26, y / 2.2, 21, 2) + under - level)
}), [0])[0]
const GLEAMS = [gleam(706, 40, 0.5), gleam(-6, 60, 0.6)]

const slab = ([x, y]: Pt, rx: number, seed: number): Pt[] => Array.from({ length: 8 }, (_, k) => {
  const [a, d] = [(k / 8) * Math.PI * 2 + pick(seed + k, -0.25, 0.25), pick(seed + k + 20, 0.8, 1.1)]
  return [x + Math.cos(a) * rx * d, y + Math.sin(a) * rx * 0.17 * d]
})
// Placas soltas, encostadas na margem das poças: centro, raio, percurso e tempo.
const RAFTS: [at: Pt, rx: number, dx: number, dur: number][] = [[[632, 508], 13, 6, 23], [[700, 515], 15, -7, 26], [[66, 526], 9, 5, 19]]
const BUBBLES: [x: number, y: number, r: number, dur: number][] = [[92, 525, 3.6, 5.2], [650, 513, 3.6, 4.3], [676, 509, 4.2, 6.1]]
const drops = (seed: number) => [0, 1, 2, 3, 4].map((k) => {
  const [dx, dy, r] = [pick(seed + k, -11, 11), pick(seed + k + 9, 4, 15), pick(seed + k + 18, 0.6, 1.5)]
  return `M${num(dx - r)} ${num(-dy)}a${num(r)} ${num(r * 1.5)} 0 1 1 ${num(r * 2)} 0a${num(r)} ${num(r * 1.5)} 0 1 1 ${num(-r * 2)} 0Z`
}).join('')

const Pulse = ({ values, dur }: { values: string; dur: number }) => (STILL ? null : <animate attributeName="opacity" values={values} dur={`${dur}s`} repeatCount="indefinite" />)

export function Seams({ s }: { s: number }) {
  return (
    <g>
      <defs>
        <radialGradient id="pand-seam-hearth"><stop offset="0" stopColor={LAVA.body} stopOpacity={0.55} /><stop offset=".4" stopColor={LAVA.deep} stopOpacity={0.25} /><stop offset="1" stopColor={LAVA.deep} stopOpacity={0} /></radialGradient>
        {/* Sob a barriga dele o lago fica em brasa escura, para o corpo saltar em qualquer faixa. */}
        <radialGradient id="pand-seam-belly"><stop offset="0" stopColor="#1c0807" stopOpacity={0.55} /><stop offset=".55" stopColor="#1c0807" stopOpacity={0.4} /><stop offset="1" stopColor="#1c0807" stopOpacity={0} /></radialGradient>
      </defs>
      <g style={fade(RAGE[s])}>
        <ellipse cx={0} cy={HORIZON + 14} rx={190} ry={34} fill="url(#pand-seam-hearth)" />
        <ellipse cx={706} cy={HORIZON + 16} rx={170} ry={42} fill="url(#pand-seam-hearth)" />
        <Heat of={[SPIRES]} dim={0.24} />
      </g>
      {HEATS.map((_, k) => (
        <g key={k} style={fade(k === s ? 1 : 0)}>
          {(k === s || LEVELS[k]) && levelOf(k).map(([halo, body, core], i) => (
            <Fragment key={i}>
              <path d={halo} fillRule="evenodd" fill={LAVA.deep} opacity={0.42} />
              <path d={body} fillRule="evenodd" fill={LAVA.body}><Pulse values={i ? '1;.7;1' : '.7;1;.7'} dur={7 - k} /></path>
              <path d={core} fillRule="evenodd" fill={k > 2 ? LAVA.white : LAVA.hot}><Pulse values={i ? '1;.6;1' : '.6;1;.6'} dur={7 - k} /></path>
            </Fragment>
          ))}
        </g>
      ))}
      <g style={fade([0.5, 0.65, 0.8, 0.9, 0][s])} fill="#ff9c42">
        {GLEAMS.map((d, i) => <path key={i} d={d}><Pulse values=".5;.9;.6;.85;.5" dur={3.4 + i} /></path>)}
      </g>
      <g style={fade([0, 0.8, 1, 1, 0][s])}>
        {RAFTS.map(([at, rx, dx, dur], i) => (
          <g key={i}>
            {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${dx} 0.6;0 0`} dur={`${dur}s`} calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" repeatCount="indefinite" />}
            <path d={poly(slab(at, rx, i * 9))} fill="#1b1114" />
            <path d={poly(slab([at[0], at[1] - 0.9], rx * 0.86, i * 9))} fill="#4c4044" />
          </g>
        ))}
        {BUBBLES.map(([x, y, r, dur], i) => (
          <g key={i} transform={`translate(${x} ${y})`} fill={LAVA.hot}>
            <path d={`M${-r} 0A${r} ${r * 0.8} 0 0 1 ${r} 0Z`} stroke={LAVA.dull} strokeWidth={0.6}>
              {!STILL && <animateTransform data-sound="pand-bubble" attributeName="transform" type="scale" values="0;1;1.15;0;0" keyTimes="0;.4;.5;.53;1" dur={`${dur}s`} begin={`${i * -1.3}s`} repeatCount="indefinite" />}
            </path>
            <path d={drops(i * 30)} opacity={0}>
              {!STILL && <animateTransform attributeName="transform" type="translate" values="0 6;0 6;0 -6;0 8;0 8" keyTimes="0;.5;.62;.78;1" dur={`${dur}s`} begin={`${i * -1.3}s`} repeatCount="indefinite" />}
              {!STILL && <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.51;.52;.68;.78;1" dur={`${dur}s`} begin={`${i * -1.3}s`} repeatCount="indefinite" />}
            </path>
          </g>
        ))}
      </g>
      <ellipse cx={312} cy={508} rx={190} ry={48} fill="url(#pand-seam-belly)" />
    </g>
  )
}
