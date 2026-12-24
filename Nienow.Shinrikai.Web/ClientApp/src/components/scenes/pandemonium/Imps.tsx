import { STILL } from '../../battle/art'
import { fade, num, type Pt } from './layout'

/*
 * "Sem conta, pairando sob a abóbada do Inferno" ("Paradise Lost", I, 344): os caídos, em silhueta. De pertinho há poucos,
 * cada um com a sua batida; ao longe voam em bando, e o bando inteiro são cinco quadros que se revezam, com cada um numa fase.
 */
const BODY = 'M-3 1C-2.4 -1.6 -.6 -3.4 1.6 -4.4C1.4 -5.8 1.8 -7 2.8 -7.8C1.4 -9.6 -1 -10.6 -4.4 -10.8C-1 -12.4 2.6 -11.6 4.8 -9C5.4 -9.2 6 -9.2 6.6 -9C6.4 -11.4 5 -13.4 2.6 -14.8C6.4 -14.6 9 -12.2 9 -8.4C10.4 -7.6 11.6 -6 12.6 -4.6C11 -4 9.6 -3.8 8 -4C7.6 -3 7.4 -2.2 7.4 -1.2C9.4 .8 12 1.4 14.6 .2C15.6 -.4 16.4 -1.6 17.8 -2.4L17.2 -.6L19.6 -1L17.6 .8L19.6 1.6L16.8 2C13.8 3.8 10 3.8 6.8 2.2C8.2 4.8 10.6 6.4 13 6.6L15.4 5.8L14.6 7.4L16.4 8.2L13.6 8.8C10 8.8 6.6 7 4.8 4.2C3.6 6 1.4 7.6 -1 8.6C.4 9.8 1 11.6 .2 13.6C-.8 15.4 -3 16.4 -4.4 18.2L-3.6 21L-5.6 19.8L-7.8 21.4L-6.8 18.2C-5.8 15.8 -4 14.4 -3.6 12.6C-5.4 13.8 -8.4 13.6 -10.8 14.6L-12.4 17.2L-13 14.8L-15.4 15.2L-13 12.8C-10.4 11.2 -8.2 11.4 -6.4 9.4C-9.4 9.8 -13 8.6 -15.4 5.6C-17.4 3 -20.4 2.8 -23.2 4.6L-26.4 4.4L-24 2.8L-24.6 .6L-22.4 2.6C-19.6 1 -16.4 1.6 -14.2 4.2C-11.8 6.8 -8.4 7.4 -5.8 6C-5 4.4 -4 2.6 -3 1Z'
// Asa direita, com o ombro na origem: braço, polegar, três dedos e a pele recortada entre eles.
const WING: Pt[][] = [[[0, 1]], [[4, -4], [8, -10], [14, -13]], [[15, -14], [15.4, -16], [15.2, -18]], [[16.6, -16.6], [17.2, -14.6], [17.4, -13]], [[23, -13.6], [29, -10.6], [32, -4]], [[28.4, -5], [26, -3], [25.8, 1.4]], [[22, -1.4], [18.6, 0], [17.8, 5]], [[14.4, 2], [10.4, 3], [8.6, 7.8]], [[6.6, 5], [3, 4.6], [0, 6]]]
const wing = (k: number, side: number, [x, y]: Pt = [0, 0], size = 1) =>
  `${WING.map((c, i) => `${i ? 'C' : 'M'}${c.map(([u, v]) => `${num(x + (1 + side * u * (side < 0 ? 1.02 : 1.12)) * Math.abs(size))} ${num(y + (v * k * 1.12 - 1) * Math.abs(size))}`).join(' ')}`).join('')}Z`
const pair = (k: number, at?: Pt, size?: number) => wing(k, 1, at, size) + wing(k, -1, at, size)
// Tamanho negativo vira para a esquerda.
const placed = (d: string, [x, y]: Pt, size: number) => {
  let across = false
  return d.replace(/-?\d*\.?\d+/g, (n) => {
    across = !across
    return num(across ? x + Number(n) * size : y + Number(n) * Math.abs(size))
  })
}

const FLAP = [1, 0.45, -0.3, -0.6, 0.25]
type Imp = { at: Pt; size: number; roam: Pt; dur: number; beat: number; from: number; fill: string }
const IMPS: Imp[] = [
  { at: [690, 14], size: -0.62, roam: [58, 16], dur: 23, beat: 1.1, from: 0, fill: '#3a3034' },
  { at: [30, 66], size: 0.7, roam: [34, 26], dur: 19, beat: 1, from: 0, fill: '#2f2529' },
  { at: [742, 92], size: -0.86, roam: [26, 34], dur: 17, beat: 0.9, from: 1, fill: '#251c20' },
  { at: [-78, 118], size: 0.92, roam: [26, 20], dur: 15, beat: 0.86, from: 2, fill: '#1f171a' },
  { at: [630, 60], size: -1, roam: [40, 34], dur: 9, beat: 0.62, from: 3, fill: '#1c1417' },
  { at: [22, 6], size: 1.1, roam: [52, 24], dur: 8, beat: 0.58, from: 3, fill: '#1c1417' },
]
// Bandos ao longe: lugar e tamanho de cada um dentro do bando.
const FLOCKS = [
  { from: 0, dur: 34, at: [330, -12], roam: [70, 8], fill: '#5a5056', pack: [[-66, 14, 0.34], [-30, -14, 0.46], [-14, 20, 0.3], [32, 6, 0.4], [70, -10, 0.32]] },
  { from: 2, dur: 21, at: [716, -14], roam: [36, 12], fill: '#463c41', pack: [[-52, 26, -0.42], [-24, -8, -0.54], [2, 30, -0.36], [34, -16, -0.46], [58, 22, -0.44]] },
  { from: 3, dur: 17, at: [-40, 40], roam: [30, 14], fill: '#382e32', pack: [[-62, 34, 0.5], [-48, -34, 0.44], [-8, -52, 0.5], [44, -30, 0.46], [66, 44, 0.52]] },
].map((f) => ({ ...f, frames: FLAP.map((_, k) => f.pack.map(([x, y, size], i) => placed(BODY, [x, y], size) + pair(FLAP[(k + i * 2) % 5], [x, y], size)).join('')) }))

const lap = ([rx, ry]: Pt, turn: number) => Array.from({ length: 25 }, (_, i) => {
  const a = (i / 24) * 2 * Math.PI * turn
  return `${num(Math.sin(a) * rx)} ${num(Math.sin(a * 2) * ry * 0.5 + Math.cos(a) * ry * 0.5)}`
}).join(';')
const Roam = ({ roam, dur, seed }: { roam: Pt; dur: number; seed: number }) =>
  STILL ? null : <animateTransform attributeName="transform" type="translate" additive="sum" dur={`${dur}s`} begin={`${-seed * 3.7}s`} values={lap(roam, seed % 2 ? -1 : 1)} repeatCount="indefinite" />

// Pousado como gárgula: agachado, a cabeça baixa e as asas fechadas em pico atrás dos ombros.
const PERCHED = 'M1 -12C-.4 -16 -1.8 -20 -1.6 -25C-3 -23.6 -4 -21.6 -4.4 -19.4C-8.6 -15 -11.4 -8 -12.6 2.4C-10.6 -.8 -9 -2.2 -7.4 -2.6C-7 -.4 -6.6 .6 -5.8 2C-5.2 -.6 -4.2 -2.6 -2.6 -4ZM2 -12C2.4 -16 2 -19.6 3.4 -23.6C1.2 -22 -.8 -19 -1.6 -16ZM-3 -3C-4.4 -8 -2.4 -13 2.4 -14.4C3.6 -15.4 4.8 -15.8 5.8 -15.8C4.6 -17.8 2.6 -19 .4 -19.4C3.6 -20 6.4 -18.6 7.6 -15.8C9.6 -15.4 11 -13.8 12.2 -12C10.8 -11 9.4 -10.6 7.8 -10.8C7 -9.4 5.6 -8.4 4.6 -7.6C7 -6.4 8.4 -4.4 7.6 -2.4L9.4 .4L6.2 .2L3.4 .8C4 -1 4.4 -2.6 3.6 -3.6C2.6 -1.6 1.6 -.4 .4 .6L-2.4 .8ZM5 -9.6C7.4 -7.4 9 -4 9.4 -.4L11.4 .8L8.2 .8C7.4 -2.6 6.2 -5 3.8 -6.8ZM-2.6 -2C-6 .4 -7 3.6 -6 7C-5.4 9 -6.6 10.4 -8.6 10.6C-6.2 12 -3.8 10.2 -4.2 7C-4.6 4.4 -3.4 2 -1 .4Z'
const ROOST = ([[-55, 157, 0.74], [-6, 157, -0.66], [-84, 222, 0.9], [24, 226, -0.84]] as [number, number, number][]).map(([x, y, size]) => placed(PERCHED, [x, y], size)).join('')

/** Os demônios menores: poucos e calmos com ele inteiro, todos no ar no fim; na queda, pousam no monte. */
export function Imps({ s }: { s: number }) {
  const on = (from: number) => fade(s < 4 && s >= from ? 1 : 0, 2.4)
  return (
    <g>
      {FLOCKS.map(({ from, dur, at, roam, fill, frames }, i) => (
        <g key={i} style={on(from)} transform={`translate(${at.join(' ')})`} fill={fill}>
          <Roam roam={roam as Pt} dur={dur} seed={i} />
          {frames.map((d, k) => (
            <path key={k} d={d} opacity={k ? 0 : 1}>
              {!STILL && <animate attributeName="opacity" calcMode="discrete" dur={`${0.75 - i * 0.1}s`} values={FLAP.map((_, j) => (j === k ? 1 : 0)).join(';')} repeatCount="indefinite" />}
            </path>
          ))}
        </g>
      ))}
      {IMPS.map(({ at, size, roam, dur, beat, from, fill }, i) => (
        <g key={i} style={on(from)} transform={`translate(${at.join(' ')})`} fill={fill}>
          <Roam roam={roam} dur={dur} seed={i} />
          <path d={placed(BODY, [0, 0], size)} />
          <path d={pair(1, [0, 0], size)}>
            {!STILL && <animateTransform attributeName="transform" type="scale" dur={`${beat}s`} begin={`${-i * 0.37}s`} values="1 1;1.04 .3;.96 -.6;1.02 -.1;1 1" calcMode="spline" keyTimes="0;.22;.45;.7;1" keySplines=".4 0 .7 1;.3 0 .6 1;.4 0 .7 1;.3 0 .6 1" repeatCount="indefinite" />}
          </path>
        </g>
      ))}
      <path d={ROOST} fill="#171012" style={fade(s === 4 ? 1 : 0, 3)} />
    </g>
  )
}
