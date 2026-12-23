import { add, at, frame, num, pt, samples, type Pt } from '../../battle/art'
import { poly } from '../graveyard/layout'
import { MOONLIT } from './ShrineShapes'

/*
 * Shimenawa do portal grande, nas medidas do desenho comum do torii: corda torcida de palha, grossa no meio, com os shide
 * de papel e as franjas. Na terceira faixa de vida ela arrebenta e pende só do pilar direito.
 */

type Cord = { body: string; twist: string; lit: string }
const cord = (c: Pt[], w0: number, w1: number, turns: number): Cord => {
  const half = (t: number) => (w0 + (w1 - w0) * Math.sin(Math.PI * t)) / 2
  const side = (k: number) => samples(16).map((t): Pt => { const { nx, ny } = frame(c, t); return add(at(c, t), [nx * half(t) * k, ny * half(t) * k]) })
  const across = (t: number, from: number, to: number) => {
    const { nx, ny, tx, ty } = frame(c, t)
    const [x, y] = at(c, t)
    const [w, skew] = [half(t), half(t) * 0.8]
    return `M${pt([x + nx * w * from - tx * skew, y + ny * w * from - ty * skew])}Q${pt([x, y])} ${pt([x + nx * w * to + tx * skew, y + ny * w * to + ty * skew])}`
  }
  const steps = samples(turns).slice(1, turns)
  return { body: poly([...side(1), ...side(-1).reverse()]), twist: steps.map((t) => across(t, 1, -1)).join(''), lit: steps.map((t) => across(t + 0.4 / turns, 0.2, -0.8)).join('') }
}
const WHOLE = cord([[-15.6, -37.2], [-8, -32.4], [8, -32.4], [15.6, -37.2]], 1.5, 3.3, 17)
const HANGING = cord([[15.4, -37.2], [10.6, -34], [12.6, -26], [9.6, -15.6]], 1.5, 2.6, 15)
const STUB = cord([[-15.4, -37.2], [-12.4, -36], [-12.8, -33.4], [-13.6, -31.2]], 1.5, 1.7, 5)

const Cordage = ({ of: { body, twist, lit } }: { of: Cord }) => (
  <g fill="none" strokeLinecap="round">
    <path d={body} transform="translate(-0.7 0.9)" fill="#120A18" opacity={0.5} />
    <path d={body} fill="#A8956C" />
    <path d={twist} stroke="#584A34" strokeWidth={0.45} />
    <path d={lit} stroke="#EADDB4" strokeWidth={0.4} opacity={0.8} />
  </g>
)

// Shide: a tira de papel cortada e dobrada em quatro; cada dobra alterna luz e sombra.
const FOLDS = [0, 1, 2, 3].map((i) => `M${i % 2 ? -0.2 : -1.5} ${i * 2.2}l2.4 ${i % 2 ? 0.5 : -0.5}l0.2 2.7l-2.4 0.5Z`)
const Shide = ({ at: [x, y], tilt = 0, still = false }: { at: Pt; tilt?: number; still?: boolean }) => (
  <g transform={`translate(${num(x)} ${num(y)}) rotate(${tilt})`}>
    <g className={still ? undefined : 'inari-shide'} style={{ animationDelay: `${num(-Math.abs(x) * 0.21)}s` }}>
      <path d={FOLDS[0] + FOLDS[2]} fill="#E9EDF8" />
      <path d={FOLDS[1] + FOLDS[3]} fill="#A9B3CE" />
    </g>
  </g>
)
const fringe = (x: number, y: number) => samples(5).map((u) => `M${num(x - 0.7 + u * 1.4)} ${y}q${num((u - 0.5) * 0.8)} 2 ${num((u - 0.5) * 2.2)} 4.4`).join('')
const FRAY = samples(5).map((u) => `M${num(9 + u * 1.4)} -15.8q${num((u - 0.6) * 3)} 1.6 ${num((u - 0.5) * 4)} ${num(3 + u * 1.4)}`).join('')

export const Shimenawa = ({ snapped }: { snapped: boolean }) => snapped ? (
  <g>
    <Cordage of={STUB} />
    <g className="inari-rope">
      <Cordage of={HANGING} />
      <path d={FRAY} fill="none" stroke="#C9B684" strokeWidth={0.4} strokeLinecap="round" />
    </g>
    <Shide at={[11.8, -29]} tilt={6} />
  </g>
) : (
  <g>
    <path d={fringe(-4.8, -32.4) + fringe(4.8, -32.4)} fill="none" stroke="#C9B684" strokeWidth={0.4} strokeLinecap="round" />
    {[-9.4, 0, 9.4].map((x) => <Shide key={x} at={[x, x ? -33 : -32]} />)}
    <Cordage of={WHOLE} />
  </g>
)

/** Pedaço da corda e um shide que ficaram na laje, à frente do portal. */
const PIECE = cord([[605.4, 300.8], [609, 298.6], [615, 302.4], [622, 299.8]], 1.4, 2.2, 11)
export const FallenRope = () => (
  <g className="inari-fallen">
    <Cordage of={PIECE} />
    <path d="M609 307.6l3.6 -0.8l1 1.4l3.4 -0.6l0.8 1.6l-4 0.9l-1 -1.3l-3.2 0.5Z" fill="#DDE3F2" />
    <path d="M609 307.6l3.6 -0.8l1 1.4" fill="none" stroke={MOONLIT} strokeWidth={0.4} />
  </g>
)
