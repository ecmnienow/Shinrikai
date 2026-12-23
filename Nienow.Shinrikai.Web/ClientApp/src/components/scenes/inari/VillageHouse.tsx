import { num, pt, useDef, type Pt } from '../../battle/art'
import { lerp, line, pick, poly } from './HillsShape'
import { DAWN, NIGHT } from './layout'

/*
 * Casas da vila em meia-vista: a fachada (na sombra, com as luzes) e a lateral da direita, que recebe o luar. Origem no
 * chão, no meio da fachada. O telhado de colmo é massa grossa: a borda cortada do beiral, as faces e a cumeeira amarrada.
 */
export type House = {
  x: number; y: number; k: number
  w: number; side: number; wall: number; roof: number
  // Vãos da fachada: s shōji, d porta de tábua, c parede de barro, r janela de grade (renji).
  bays: string
  // Empena com a saída de fumaça no alto da lateral (irimoya); sem ela o telhado cai igual para os quatro lados.
  gable?: boolean
  // Faixa de vida em que a casa apaga as luzes.
  off: number
  seed: number
}

const roofOf = ({ w, side, wall, roof }: House) => {
  const y = 1.4 - wall
  const [a, b, c]: Pt[] = [[-w / 2 - 3.4, y], [w / 2 + 1.4, y + 0.6], [w / 2 + side + 3.2, y - 1]]
  const [d, e]: Pt[] = [[-w * 0.2, y - roof], [w * 0.27, y - roof + 0.3]]
  const hip = (from: Pt, to: Pt, puff: number) => `Q${num(lerp(from[0], to[0], 0.5) + puff)} ${num(lerp(from[1], to[1], 0.5) - Math.abs(puff) * 0.5)} ${pt(to)}`
  const sag = (from: Pt, to: Pt, drop: number) => `Q${num(lerp(from[0], to[0], 0.5))} ${num(lerp(from[1], to[1], 0.5) + drop)} ${pt(to)}`
  const under = ([px, py]: Pt, dx: number): Pt => [px + dx, py + 1.9]
  return {
    a, b, c, d, e,
    front: `M${pt(a)}${hip(a, d, -1.2)}L${pt(e)}${hip(e, b, 1)}${sag(b, a, 0.7)}Z`,
    flank: `M${pt(e)}${hip(e, c, 1.6)}L${pt(b)}${hip(b, e, 1)}Z`,
    cut: `M${pt(a)}${sag(a, b, 0.7)}L${pt(under(b, -0.6))}${sag(under(b, -0.6), under(a, 1.1), 0.7)}Z`,
    cutSide: poly([b, c, under(c, -1.2), under(b, -0.6)]),
  }
}
type Roof = ReturnType<typeof roofOf>

// Feixes de colmo penteados da cumeeira para o beiral, abrindo em leque.
const comb = (from: [Pt, Pt], to: [Pt, Pt], n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const u = (k + pick(seed + k, 0.1, 0.9)) / n
  const [t0, t1] = [pick(seed + k + 40, 0.05, 0.6), pick(seed + k + 80, 0.7, 0.98)]
  const top: Pt = [lerp(from[0][0], from[1][0], u), lerp(from[0][1], from[1][1], u)]
  const foot: Pt = [lerp(to[0][0], to[1][0], u), lerp(to[0][1], to[1][1], u)]
  return line([[lerp(top[0], foot[0], t0), lerp(top[1], foot[1], t0)], [lerp(top[0], foot[0], t1), lerp(top[1], foot[1], t1)]])
}).join('')
// Cavaletes de madeira (umanori) que seguram a cumeeira: pares cruzados.
const saddles = ({ d, e }: Roof) => [0.08, 0.36, 0.64, 0.92].map((u) => {
  const [x, y] = [lerp(d[0], e[0], u), lerp(d[1], e[1], u)]
  return `M${num(x - 1.5)} ${num(y + 1)}L${num(x + 0.8)} ${num(y - 2.4)}M${num(x + 1.5)} ${num(y + 1)}L${num(x - 0.8)} ${num(y - 2.4)}`
}).join('')

/** Luz de dentro: o papel aceso, a grade por cima, o halo na parede e a mancha comprida no terreiro. */
function Windows({ house, s }: { house: House; s: number }) {
  const def = useDef()
  const { w, wall, bays, off } = house
  const step = w / bays.length
  const top = 2.6 - wall
  const spans = [...bays].map((kind, k) => ({ kind, x: -w / 2 + k * step }))
  const paper = spans.filter(({ kind }) => kind === 's').map(({ x }) => `M${num(x + 0.35)} ${num(top + 0.4)}h${num(step - 0.7)}V-1.6h${num(0.7 - step)}Z`).join('')
  const grate = spans.filter(({ kind }) => kind === 'r').map(({ x }) => `M${num(x + 1)} ${num(top + 1)}h${num(step - 2)}V-3h${num(2 - step)}Z`).join('')
  const lattice = spans.filter(({ kind }) => kind === 's').map(({ x }) => [0.33, 0.66].map((u) => `M${num(x + step * u)} ${num(top + 0.4)}V-1.6`).join('') + `M${num(x)} ${num(lerp(top, -1.6, 0.36))}h${num(step)}M${num(x)} ${num(lerp(top, -1.6, 0.68))}h${num(step)}`).join('')
  const bars = spans.filter(({ kind }) => kind === 'r').map(({ x }) => [0.3, 0.42, 0.54, 0.66].map((u) => `M${num(x + step * u)} ${num(top + 1)}V-3`).join('')).join('')
  const open = spans.filter(({ kind }) => kind === 's')
  const [x0, x1] = [open[0]?.x ?? -2, (open[open.length - 1]?.x ?? -2) + step]
  return (
    <g>
      <path d={paper} fill="#36426A" />
      <path className="inari-dawn" d={paper} fill="#D9C3B2" opacity={DAWN[s]} />
      <path d={grate} fill="#0B1020" />
      <g className="inari-dawn" opacity={s < off ? 1 : 0}>
        <ellipse cx={num((x0 + x1) / 2)} cy={num(top * 0.5)} rx={num((x1 - x0) * 0.9 + 4)} ry={num(wall * 1.1)} fill={def.url('inari-village-glow')} opacity={0.75} />
        <ellipse cx={num((x0 + x1) / 2 - 1.5)} cy="2" rx={num((x1 - x0) * 0.75 + 3)} ry="5.4" fill={def.url('inari-village-glow')} opacity={0.9} />
        <path d={`M${num(x0)} -0.4H${num(x1)}L${num(x1 + 0.6)} 7L${num(x0 - 5)} 7Z`} fill={def.url('inari-village-spill')} />
        <path d={paper} fill={def.url('inari-village-paper')} />
        <path d={grate} fill="#F0A850" />
      </g>
      <path d={lattice} stroke="#1E1A26" strokeWidth={0.26} opacity={0.8} />
      <path d={bars} stroke="#0B1020" strokeWidth={0.4} />
    </g>
  )
}

/** Casa de colmo (kayabuki): cada uma com o seu tamanho, os seus vãos e a sua cumeeira. */
export function Minka({ house, s }: { house: House; s: number }) {
  const def = useDef()
  const { x, y, k, w, side, wall, bays, gable, seed } = house
  const roof = roofOf(house)
  const step = w / bays.length
  const [half, top] = [w / 2, 2.2 - wall]
  const flankWall = `M${half} 0L${half + side} -1.3V${num(top - 1.2)}H${half}Z`
  const planks = [...bays].map((kind, i) => (kind === 'd' ? [0, 0.25, 0.5, 0.75].map((u) => `M${num(-half + (i + u) * step)} ${num(top)}V-0.6`).join('') : '')).join('')
  const [ex, ey] = roof.e
  const vent: Pt[] = [[ex + 0.4, ey + 0.4], [ex + side * 0.42 + 1.4, ey + 5], [ex - 0.2, ey + 5.6]]
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={`M${num(-half - 7)} 1.6L${num(half - 2)} 0.6L${num(half + side)} -1L${num(half)} 0L${num(-half)} 0Z`} fill="#060A18" opacity={0.6} />
      <path d={`M${-half} 0V${num(top - 2)}H${half}V0Z`} fill="#1C2340" />
      <path className="inari-dawn" d={`M${-half} 0V${num(top - 2)}H${half}V0Z`} fill="#8A7468" opacity={DAWN[s]} />
      <path d={planks} stroke="#0B1022" strokeWidth={0.35} />
      <path d={flankWall} fill={def.url('inari-village-clay')} />
      <path className="inari-dawn" d={flankWall} fill="#D9A684" opacity={DAWN[s]} />
      <Windows house={house} s={s} />
      {/* Esteios, a viga e o rodapé; na lateral, a armação aparente no barro. */}
      <path d={[...bays, ''].map((_, i) => `M${num(-half + i * step)} 0V${num(top)}`).join('')} stroke="#0D1226" strokeWidth={0.7} />
      <path d={`M${num(half + side * 0.5)} -0.6V${num(top)}M${num(half + side)} -1.3V${num(top)}M${half} ${num(top * 0.5)}L${num(half + side)} ${num(top * 0.5 - 1)}`} stroke="#141B36" strokeWidth={0.5} />
      {/* Engawa: o tablado com a beira ao luar, os pés e a pedra de descalçar. */}
      <path d={`M${num(-half + step * 0.9)} -1.6H${half}L${num(half + 0.8)} -0.8H${num(-half + step * 0.9 - 0.8)}Z`} fill={DAWN[s] === 1 ? '#B58C6C' : '#4A567F'} />
      <path d={`M${num(-half + step)} -0.8V0.4M${num(half * 0.2)} -0.8V0.4M${num(half + 0.3)} -0.8V0.2`} stroke="#0B1022" strokeWidth={0.6} />
      <path d={`M${num(-half * 0.1)} 1.2l0.6 -0.9h2.8l0.5 0.9Z`} fill="#5B6994" />

      <path d={roof.cut} fill="#3E4768" />
      <path d={roof.cutSide} fill="#7482B0" />
      <path d={roof.front} fill={def.url('inari-village-thatch')} />
      <path d={roof.flank} fill={def.url('inari-village-thatch-moon')} />
      <g className="inari-dawn" opacity={DAWN[s]}>
        <path d={roof.cut + roof.cutSide} fill="#C99C74" />
        <path d={roof.front} fill="#7A6458" />
        <path d={roof.flank} fill="#D3A27C" />
      </g>
      <g fill="none" strokeLinecap="round">
        <path d={comb([roof.d, roof.e], [roof.a, roof.b], 24, seed)} stroke="#0C1122" strokeWidth={0.4} opacity={0.6} />
        <path d={comb([roof.d, roof.e], [roof.a, roof.b], 20, seed + 200)} stroke="#6E7DAE" strokeWidth={0.3} opacity={0.55} />
        <path d={comb([roof.e, roof.e], [roof.b, roof.c], 12, seed + 300)} stroke="#2A3560" strokeWidth={0.4} opacity={0.7} />
        <path d={comb([roof.e, roof.e], [roof.b, roof.c], 9, seed + 400)} stroke="#C3D0F6" strokeWidth={0.3} opacity={0.5} />
      </g>
      {gable && (
        <g>
          <path d={poly(vent)} fill="#0A0F20" />
          <path d={`M${pt(vent[0])}L${pt(vent[1])}`} stroke="#B9C7F2" strokeWidth={0.7} strokeLinecap="round" />
          <path d={`M${num(ex + 0.4)} ${num(ey + 3.4)}l2.4 -0.4M${num(ex + 0.2)} ${num(ey + 4.4)}l3.4 -0.4`} stroke="#5E6DA0" strokeWidth={0.3} />
        </g>
      )}
      {/* Cumeeira: o rolo de casca, os cavaletes e o fio de luar por cima. */}
      <path d={`M${num(roof.d[0] - 1.2)} ${num(roof.d[1])}L${num(ex + 1.2)} ${num(ey)}`} stroke="#161C34" strokeWidth={2.3} strokeLinecap="round" />
      <path d={saddles(roof)} stroke="#232B4A" strokeWidth={0.65} strokeLinecap="round" />
      <g className="inari-dawn" stroke="#4E3C32" strokeLinecap="round" opacity={DAWN[s]}>
        <path d={`M${num(roof.d[0] - 1.2)} ${num(roof.d[1])}L${num(ex + 1.2)} ${num(ey)}`} strokeWidth={2.3} />
        <path d={saddles(roof)} strokeWidth={0.65} />
      </g>
      <path d={`M${num(roof.d[0] - 1)} ${num(roof.d[1] - 1)}L${num(ex + 1.4)} ${num(ey - 0.9)}`} stroke="#B9C7F2" strokeWidth={0.4} strokeLinecap="round" opacity={0.35 + 0.4 * NIGHT[s]} />
    </g>
  )
}

/** Armazém de reboco branco (kura): telhado de telha em duas águas e a barra de namako. */
export function Kura({ x, y, k, s }: { x: number; y: number; k: number; s: number }) {
  const def = useDef()
  const tiles = Array.from({ length: 11 }, (_, i) => `M${num(-3.4 + i * 0.86)} -16.6L${num(-7.6 + i * 1.62)} -10.2`).join('')
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-12 1.4L4 0.4L10 -1L6 0H-6Z" fill="#060A18" opacity={0.6} />
      <path d="M-6 0V-11H6V0Z" fill="#5A678F" />
      <path d="M6 0V-11L8.6 -15.4L11.4 -11.8V-1.4Z" fill={def.url('inari-village-plaster')} />
      <g className="inari-dawn" opacity={DAWN[s]}>
        <path d="M-6 0V-11H6V0Z" fill="#B7A0A0" />
        <path d="M6 0V-11L8.6 -15.4L11.4 -11.8V-1.4Z" fill="#FFDDBE" />
      </g>
      {/* Namako: a barra de ardósia com o rejunte branco em losango. */}
      <path d="M-6 0V-3.6H6V0Z" fill="#141B34" />
      <path d="M6 0V-3.6L11.4 -4.9V-1.4Z" fill="#1E2848" />
      <path d="M-6 0L-2.4 -3.6M-3 0L0.6 -3.6M0 0L3.6 -3.6M3 0L6 -3M-6 -2.6L-3.4 0M-4 -3.6L-0.4 0M-1 -3.6L2.6 0M2 -3.6L5.6 0" stroke="#7F8DB8" strokeWidth={0.35} />
      <path d="M-1.6 -3.6V-7.6H1.6V-3.6Z" fill="#0F1530" />
      <path d="M-1.6 -7.6H1.6M8 -9.6h1.8v2.2h-1.8Z" fill="#0F1530" stroke="#8E9CC8" strokeWidth={0.35} />
      <path d="M-8.4 -10L-3.6 -16.8H7.6L6.8 -9.8Z" fill="#1E2747" />
      <path d="M7.6 -16.8L12.8 -11.4L11.8 -10.8L8 -15L6.8 -9.8Z" fill="#6B7AAA" />
      <path className="inari-dawn" d="M-8.4 -10L-3.6 -16.8H7.6L6.8 -9.8Z" fill="#6A6474" opacity={DAWN[s]} />
      <path d={tiles} stroke="#46547F" strokeWidth={0.4} />
      <path d="M-3.8 -17H7.8" stroke="#AEBDEA" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M-8.4 -10L6.8 -9.8" stroke="#7785B2" strokeWidth={0.5} />
    </g>
  )
}
