import type { ReactNode } from 'react'
import { STILL } from '../../battle/art'
import { Still } from '../Still'
import { APEX, HOT, SMOKE, ZOOM } from './column'
import { CX, CY, LIP_BOX, MOUTH, RIVERS } from './cone'
import { craggy, fade, H, LAVA, LEFT, pick, poly, pt, soft, TOP, W, type Pt } from './layout'
import { BOMBS, fall, FOOT, GUSHES } from './fountain'
import { GLARE, SHUT } from './vault'
import { Lip } from './Volcano'

/** Repete para sempre; begin negativo deixa cada cópia numa fase. */
const Loop = ({ of, dur, begin = 0, values, splines, sound }: { of: 'opacity' | 'translate' | 'scale' | 'rotate'; dur: number; begin?: number; values: string; splines?: string; sound?: string }) => {
  if (STILL) return null
  const time = { dur: `${dur}s`, begin: `${begin}s`, values, repeatCount: 'indefinite', 'data-sound': sound, ...(splines && { calcMode: 'spline', keyTimes: '0;1', keySplines: splines }) }
  return of === 'opacity' ? <animate attributeName="opacity" {...time} /> : <animateTransform attributeName="transform" type={of} additive="sum" {...time} />
}

// O clarão e a tampa de fumaça só mudam de opacidade: entram como imagem.
const GLARE_BOX: [number, number, number, number] = [LEFT, -40, 262, 280]
const SHUT_BOX: [number, number, number, number] = [-60, TOP, 780, 200]

const COLUMN_BOX: [number, number, number, number] = [-125, -345, 325, 330]

const RISE = 15
const steps = (f: (u: number) => number) => Array.from({ length: 13 }, (_, i) => f(i / 12).toFixed(3)).join(';')

/** A coluna: a imagem amplia e perde nitidez, e por isso o segundo desenho, meio ciclo à frente, cobre o primeiro enquanto ele recomeça. */
function Column({ s }: { s: number }) {
  return (
    <g style={fade(s === 4 ? 0 : 1, 3)} transform={`translate(${CX} ${CY + APEX})`}>
      {SMOKE.map((tones, k) => (
        <g key={k}>
          <Loop of="scale" dur={RISE} begin={(-RISE * k) / 2} values={steps((u) => ZOOM ** u)} />
          <Loop of="opacity" dur={RISE} begin={(-RISE * k) / 2} values={['0;1;1;1;1;1;1;1;1;1;0', '0;0;1;1;0;0'][k]} />
          <Still name={`pandemonium-column-${k}`} box={COLUMN_BOX}><g filter="url(#pand-billow)">{tones.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}</g></Still>
        </g>
      ))}
      <g>
        <Loop of="scale" dur={RISE} values={steps((u) => ZOOM ** u)} />
        {HOT.map((d, i) => <path key={i} d={d} fill="url(#pand-under)" style={fade([0.1, 0.16, 0.3, 0.34, 0][s])} />)}
      </g>
    </g>
  )
}

const LAVAS = [LAVA.deep, LAVA.body, LAVA.hot]
const GUSH = 2.7

/** O jorro: o pé que ferve na boca e as golfadas, uma depois da outra, que se apagam antes de cair na frente da encosta. */
const Fountain = () => (
  <>
    {GUSHES.map((lumps, k) => (
      <g key={k} transform="translate(2 -4)">
        <Loop of="translate" dur={GUSH} begin={(-GUSH * k) / 3} values={`0 0;0 ${fall(GUSH)}`} splines=".333 0 .667 .333" />
        <g>
          <Loop of="scale" dur={GUSH} begin={(-GUSH * k) / 3} values={`0.02;${GUSH}`} />
          {lumps.map((d, i) => (
            <path key={i} d={d} fill={LAVAS[i]}>
              <Loop of="opacity" dur={GUSH} begin={(-GUSH * k) / 3} values={['1;1;.9;.5;0;0', '1;1;1;.4;0;0', '1;1;.7;.1;0;0'][i]} />
            </path>
          ))}
        </g>
      </g>
    ))}
    <g>
      <Loop of="scale" dur={1.7} values="1 1;.96 1.1;1.05 .93;.98 1.06;1.03 .97;1 1" />
      {FOOT.map((d, i) => <path key={i} d={d} fill={LAVAS[i]} />)}
    </g>
  </>
)

const bolt = (pts: Pt[], seed: number) => `M${craggy(pts, 9, seed, 11).map(pt).join('L')}`
const BOLTS = [bolt([[-26, 130], [-48, 70], [-34, 20], [-70, -40]], 3) + bolt([[-43, 84], [-78, 52]], 8), bolt([[-14, 118], [18, 66], [6, 24], [44, -22]], 14) + bolt([[13, 60], [48, 48]], 19)]

// Cinza da queda, em três profundidades; o desenho se repete a cada altura do quadro, para o laço não ter emenda.
const FLAKES = [0, 1, 2].map((k) => Array.from({ length: 30 }, (_, i) => {
  const [x, y, r] = [pick(i + k * 70 + 2000, LEFT - 20, LEFT + W + 20), pick(i + k * 70 + 2300, 0, H), (1 + k * 0.55) * pick(i + 2600, 0.7, 1.5)]
  return [y, y - H].map((v) => poly([[x - r, v], [x - r * 0.2, v - r * 0.8], [x + r * 1.1, v - r * 0.2], [x + r * 0.3, v + r * 0.7]])).join('')
}).join(''))

// Fio que se torce: a fita estreita onde vira de lado.
const wisp = (side: number, twist: number) => {
  const edge = (k: number) => Array.from({ length: 24 }, (_, i): Pt => {
    const h = i * 10
    return [side * Math.sin(h / 34) * h * 0.075 + k * (1.2 + h * 0.035) * (0.25 + Math.abs(Math.sin(h / 41 + twist))), 6 - h]
  })
  return soft([...edge(-1), ...edge(1).reverse()])
}
const WISPS = [wisp(1, 0.4), wisp(-0.8, 1.7), wisp(0.5, 2.6)]

const Glow = ({ children, k, dur = 1.6 }: { children: ReactNode; k: number; dur?: number }) => <g style={fade(k, dur)}>{children}</g>

/** O que se mexe no vulcão: a coluna, o jorro, as bombas de lava, os raios e o clarão nas nuvens; na queda, o fio de fumaça e a cinza. */
export function Eruption({ s }: { s: number }) {
  return (
    <g>
      <defs>
        {/* O degradê encolhe o que os rolos crescem, e por isso a cor fica parada enquanto eles passam por ela. */}
        <linearGradient id="pand-under" x1="0" y1="0" x2="0" y2="-300" gradientUnits="userSpaceOnUse">
          {!STILL && <animateTransform attributeName="gradientTransform" type="scale" dur={`${RISE}s`} values={steps((u) => ZOOM ** -u)} repeatCount="indefinite" />}
          <stop offset=".2" stopColor="#e8702a" stopOpacity={0.9} />
          <stop offset=".38" stopColor="#a8401c" stopOpacity={0.8} />
          <stop offset=".62" stopColor="#5c2418" stopOpacity={0} />
        </linearGradient>
        <filter id="pand-billow"><feGaussianBlur stdDeviation={1.1} /></filter>
        <filter id="pand-soft" x={LEFT} y={TOP} width={290} height={310} filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation={3} /></filter>
        <radialGradient id="pand-glare" cx={CX} cy={CY} r={165} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d0602a" stopOpacity={0.3} />
          <stop offset=".35" stopColor="#8f3c20" stopOpacity={0.2} />
          <stop offset="1" stopColor="#5c2a20" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="pand-lume">
          <stop offset="0" stopColor={LAVA.hot} stopOpacity={0.85} />
          <stop offset=".35" stopColor={LAVA.body} stopOpacity={0.45} />
          <stop offset="1" stopColor={LAVA.deep} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="pand-bomb">
          <stop offset="0" stopColor={LAVA.dull} stopOpacity={0} />
          <stop offset=".5" stopColor={LAVA.deep} />
          <stop offset=".72" stopColor={LAVA.hot} />
          <stop offset="1" stopColor={LAVA.dull} />
        </linearGradient>
        <linearGradient id="pand-wisp" x1="0" y1="0" x2="0" y2="-230" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8d868c" stopOpacity={0.75} />
          <stop offset="1" stopColor="#a39da4" stopOpacity={0} />
        </linearGradient>
      </defs>
      <Glow k={[0, 0.4, 0.8, 1, 0][s]}>
        <Still name="pandemonium-glare" box={GLARE_BOX}><g filter="url(#pand-soft)">{GLARE.map((d, i) => <path key={i} d={d} fill="url(#pand-glare)" />)}</g></Still>
      </Glow>
      <Column s={s} />
      <Glow k={s === 4 ? 0.9 : 0} dur={5}><Still name="pandemonium-shut" box={SHUT_BOX}>{SHUT.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}</Still></Glow>
      <Glow k={[0, 0, 0, 1, 0][s]} dur={0.6}>
        {BOLTS.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#d8d2e6" strokeWidth={1} strokeLinejoin="bevel" opacity={0}>
            <Loop of="opacity" sound="pand-bolt" dur={7.3 + i * 2.6} begin={-3.1 * i} values="0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;.75;.1;.65;0;0;0" />
          </path>
        ))}
      </Glow>
      <g transform={`translate(${CX} ${CY + 10})`}>
        <ellipse rx={MOUTH * 1.9} ry={MOUTH * 1.15} fill="url(#pand-lume)" style={fade([0.3, 0.7, 1, 1, 0.12][s])} />
        <Glow k={[0, 0, 0, 1, 0][s]}>
          {BOMBS.map(({ d, time, begin, spots, turns }, i) => (
            <path key={i} d={d} fill="url(#pand-bomb)">
              <Loop of="translate" dur={time} begin={begin} values={spots} />
              <Loop of="rotate" dur={time} begin={begin} values={turns} />
            </path>
          ))}
        </Glow>
        <Glow k={[0, 0, 1, 1, 0][s]}>
          <Fountain />
        </Glow>
        <Glow k={[0, 0, 0, 0, 1][s]} dur={4}>
          {WISPS.map((d, k) => (
            <path key={k} d={d} fill="url(#pand-wisp)">
              <Loop of="scale" dur={15} begin={-5 * k} values="0.85 0.7;1.15 1.25" />
              <Loop of="opacity" dur={15} begin={-5 * k} values="0;1;0" />
            </path>
          ))}
        </Glow>
      </g>
      <Still name="pandemonium-lip" box={LIP_BOX}><Lip /></Still>
      {LAVAS.map((fill, i) => <path key={fill} d={RIVERS[i]} fill={fill} style={fade([0, 0.4, 0.85, 1, 0][s])} />)}
      <g style={fade(s === 4 ? 1 : 0, 5)}>
        {FLAKES.map((d, k) => (
          <path key={k} d={d} fill={['#8f8a92', '#a9a4ac', '#c4c0c8'][k]} transform={`translate(0 ${TOP})`}>
            <Loop of="translate" dur={46 - k * 11} values={`0 0;0 ${H}`} />
          </path>
        ))}
      </g>
    </g>
  )
}
