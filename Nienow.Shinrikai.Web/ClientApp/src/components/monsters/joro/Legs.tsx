import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, noise, num, pt, useDef, type Pt } from '../../battle/art'
import { BREAK, BROKEN, curled, dangle, fallen, FEET, FEMUR, FLIP, gait, HIPS, KNEE, LENS, OUT, ROOTS, SHORT, type Angles } from './gait'
import { Drip, Rill } from './Injury'
import { LEG_SPECS } from './legSpecs'
import { CLAWS, litSide, piece, rupture, type LegKind } from './limb'
import { AMPLITUDE, BLOOD, CYCLE, inkOf, pick, YELLOW, type Ink } from './look'
import { Joint, LimbDefs, Membrane, Part } from './Part'

const KINDS: LegKind[] = ['femur', 'patella', 'tibia', 'meta', 'tarsus']
const GIRTH = ROOTS.map((_, k) => (k < 4 ? 1 : 0.8))
// Trocânter: a peça curta que fecha a coxa e onde o fêmur gira, na frente da barra da saia.
// back é quanto ela volta em direção à coxa: nas da esquerda a barra é mais larga, e curta ela deixaria o forro aparecer no meio.
const HIP = HIPS.map((hip, k) => {
  const back = [11.5, 8.6, 6, 6][k]
  const deg = FLIP[k] * angleOf(hip, ROOTS[k])
  return { deg, back, art: piece('trochanter', back + 3.4, 1.08, litSide(FLIP[k], deg), 9000 + k * 40, { rings: [[0.5, 0.72]], spines: [], hairs: 12, hair: [1, 2.2] }) }
})
/** As peças da pata k com os ângulos de repouso rest; cut parte a tíbia e deixa só o que ficou no corpo. */
const limbOf = (k: number, rest: Angles, femur: number, cut: boolean) => {
  let deg = 0
  const lens = [femur, ...LENS[k]]
  return rest.map((turn, j) => {
    deg += turn
    return piece(KINDS[j], lens[j], GIRTH[k], litSide(FLIP[k], deg), k * 1000 + j * 170, LEG_SPECS[k][KINDS[j]], 0, cut && j === 2 ? BREAK : 1)
  })
}

const Claws = ({ x, ink }: { x: number; ink: Ink }) => (
  <g transform={`translate(${num(x)} 0)`}>
    <path d={CLAWS.tuft} fill="none" stroke={ink.hair} strokeWidth={0.3} opacity={0.8} />
    <path d={CLAWS.far} fill={ink.core} />
    <path d={CLAWS.near + CLAWS.middle} fill={ink.spine} stroke={ink.rim} strokeWidth={0.22} />
    <path d={CLAWS.comb} stroke={ink.rim} strokeWidth={0.2} opacity={0.7} />
  </g>
)
// Quanto a garra passa do fim do tarso: o desenho dele encurta isso para a ponta dela ser o pé.
const CLAW = 2.9

/** Boca da pata partida: o avesso da casca, os feixes de músculo e o nervo; vai por baixo da casca lascada. */
function Rupture({ art, ink, w }: { art: ReturnType<typeof rupture>; ink: Ink; w: number }) {
  return (
    <g strokeLinecap="round">
      <path d={art.hollow} fill="#0A1420" stroke="#7D6F48" strokeWidth={0.5} />
      <path d={art.meat} fill={ink.sinew} stroke={ink.core} strokeWidth={0.2} opacity={ink.bandDim + 0.1} />
      <path d={art.grain} fill="none" stroke={BLOOD.base} strokeWidth={0.4} opacity={0.75} />
      <path d={art.nerve} fill="none" stroke={ink.sinew} strokeWidth={0.45 * w} opacity={0.85} />
      <path d={art.nerve} fill="none" stroke={BLOOD.deep} strokeWidth={0.18 * w} opacity={0.7} />
    </g>
  )
}

/**
 * Golpes que as patas levaram sem se partir: lascas de quitina com a hemolinfa por baixo. Pata, peça, lugar (fração do
 * comprimento e altura), giro do risco e faixa em que aparece.
 */
const NICKS: [k: number, j: number, x: number, v: number, turn: number, from: number][] = [
  [3, 0, 0.44, -1.2, 58, 1], [0, 0, 0.8, 0.6, -40, 1], [3, 0, 0.8, 0.8, -62, 2], [1, 0, 0.42, -0.8, 50, 2], [0, 2, 0.62, 0.4, 66, 2],
  [3, 2, 0.6, -0.3, -48, 3], [1, 2, 0.7, 0.2, 54, 3], [0, 3, 0.36, 0, 70, 3],
]
const Nick = ({ x, y, turn, w }: { x: number; y: number; turn: number; w: number }) => (
  <g transform={`translate(${num(x)} ${num(y)}) rotate(${turn}) scale(${w})`}>
    <path d="M-3.6 -0.2L-1.8 -0.9L-0.4 -0.5L1.2 -1.1L3.4 -0.1L1.6 0.5L0.6 0.3L-1.2 0.9Z" fill="#05080E" />
    <path d="M-2.2 0.1L-0.6 0L0.8 0.1L1.8 0L0.6 0.4L-0.8 0.5Z" fill={BLOOD.base} />
    <path d="M-1.8 0.85L-1.2 1L0.6 0.45L1.6 0.6" fill="none" stroke="#B8A477" strokeWidth={0.3} opacity={0.7} />
    <path d="M1.2 -1.1L2 -2.3M-1.2 0.9L-2.2 1.9L-2 2.6" fill="none" stroke="#05080E" strokeWidth={0.35} />
  </g>
)

function Leg({ k, s, dur }: { k: number; s: number; dur: string }) {
  const { frames, art, cut, wound, lens, total, low } = useMemo(() => {
    const [amp, dead, cut] = [AMPLITUDE[s], s === 4, BROKEN[s].includes(k)]
    const frames = dead ? [curled(k)] : cut ? dangle(k, amp) : gait(k, amp)
    const lens = [FEMUR[k] * (dead ? SHORT[k] : 1), ...LENS[k]]
    const drawn = cut ? lens : lens.map((len, j) => (j === 4 ? len - CLAW * GIRTH[k] : len))
    const art = limbOf(k, frames[0], drawn[0], cut)
    const total = frames[0].reduce((sum, d) => sum + d, 0)
    // O lado da fratura que ficou para baixo, de onde a hemolinfa pinga.
    const low = Math.cos((total * Math.PI) / 180) * FLIP[k] > 0 ? 1 : 0
    return { frames, art, cut, lens, total, low, wound: cut ? rupture('tibia', lens[2], GIRTH[k], BREAK, 1, k * 70, low ? 1 : -1) : null }
  }, [k, s])
  const def = useDef()
  const [far, w] = [k > 3, GIRTH[k]]
  const [ink, band] = [inkOf(s, far), YELLOW[s]]
  const part = (j: number): ReactNode => (
    <Joint x={j === 0 ? 0 : lens[j - 1]} deg={frames.map((f) => f[j])} dur={dur}>
      {wound && j === 2 && <Rupture art={wound} ink={ink} w={w} />}
      {j === 4 && <Claws x={lens[4] - CLAW * w} ink={ink} />}
      <Part art={art[j]} ink={ink} band={band} far={far} />
      {!far && NICKS.filter(([leg, at, , , , from]) => leg === k && at === j && s >= from && !(cut && j > 1)).map(([, , x, v, turn]) => <Nick key={x} x={lens[j] * x} y={v * w} turn={turn} w={w} />)}
      {wound && j === 2 && (
        <g transform={`translate(${pt(wound.lips[low])}) rotate(${num(-total)}) scale(1 ${FLIP[k]})`}>
          <Rill len={7.5 * w} w={1.1 * w} seed={k * 7} wet={false} />
          <g transform={`translate(0 ${num(7.5 * w)})`}><Drip w={w} fall={s < 4 ? FEET[k][1] - KNEE[k][1] - LENS[k][1] * 0.9 : 0} dur={3.1 + k * 0.2} /></g>
        </g>
      )}
      {j < art.length - 1 && <g transform={`translate(${num(lens[j])} ${num(0.5 * w)})`}><Membrane r={[3.1, 2.7, 2, 1.4][j] * w} ink={ink} lit={art[j].lit} /></g>}
      {j < art.length - 1 && part(j + 1)}
    </Joint>
  )
  return (
    <g transform={`translate(${pt(ROOTS[k])}) scale(1 ${FLIP[k]})`}>
      {!far && <ellipse cx={0} cy={-1.4 * FLIP[k]} rx={8.5} ry={6.6} fill={def.url('joro-hip-shadow')} />}
      {!far && <g transform={`rotate(${num(HIP[k].deg)}) translate(${-HIP[k].back} 0)`}><Part art={HIP[k].art} ink={ink} band={band} far={false} /></g>}
      {part(0)}
    </g>
  )
}

/** Patas de um lado, na pose parada da faixa s. As do meio ficam por baixo, para a primeira e a última as cruzarem. */
export function Legs({ side, s }: { side: 'near' | 'far'; s: number }) {
  const near = side === 'near'
  return (
    <g className={near ? 'joro-legs' : 'joro-legs joro-far'}>
      <LimbDefs side={side} dead={s === 4} />
      {(near ? [2, 1, 3, 0] : [6, 5, 7, 4]).map((k) => <Leg key={k} k={k} s={s} dur={`${CYCLE[s]}s`} />)}
    </g>
  )
}

// O pedaço que caiu é a mesma tíbia, do outro lado da mesma fratura, com o metatarso e as garras.
function Severed({ k, n, s }: { k: number; n: number; s: number }) {
  const { fall, art, wound, lens } = useMemo(() => {
    const [fall, w] = [fallen(k), GIRTH[k]]
    const lens = LENS[k].slice(1)
    let deg = 0
    return {
      fall, lens,
      art: fall.turns.map((turn, j) => {
        deg += turn
        return piece(KINDS[j + 2], j === 2 ? lens[j] - CLAW * w : lens[j], w, litSide(FLIP[k], deg), k * 1000 + (j + 2) * 170, LEG_SPECS[k][KINDS[j + 2]], j === 0 ? BREAK : 0, 1)
      }),
      wound: rupture('tibia', lens[0], w, BREAK, -1, k * 70 + 35),
    }
  }, [k])
  const [far, w] = [k > 3, GIRTH[k]]
  const ink = inkOf(s, far)
  const style = { transformOrigin: `${num(fall.foot[0])}px ${num(fall.foot[1])}px`, animationDelay: `${n * 0.09}s`, '--tilt': `${num(fall.tilt)}deg` } as CSSProperties
  const part = (j: number): ReactNode => (
    <g transform={`${j > 0 ? `translate(${num(lens[j - 1])} 0) ` : ''}rotate(${num(fall.turns[j])})${j === 0 ? ` translate(${num(-lens[0] * BREAK)} 0)` : ''}`}>
      {j === 0 && <Rupture art={wound} ink={ink} w={w} />}
      {j === 2 && <Claws x={lens[2] - CLAW * w} ink={ink} />}
      <Part art={art[j]} ink={ink} band={YELLOW[s]} far={far} />
      {j < 2 && <g transform={`translate(${num(lens[j])} ${num(0.5 * w)})`}><Membrane r={[2, 1.4][j] * w} ink={ink} lit={art[j].lit} /></g>}
      {j < 2 && part(j + 1)}
    </g>
  )
  return (
    <g>
      <path className="joro-hemo-pool" d={spill(fall.start, OUT[k], w, k)} fill={BLOOD.base} opacity={far ? 0.5 : 0.72} />
      <ellipse cx={num((fall.start[0] + fall.foot[0]) / 2)} cy={num(fall.foot[1] + 1.4)} rx={num(Math.abs(fall.start[0] - fall.foot[0]) * 0.5)} ry={1.5} fill="#05070C" opacity={0.4} />
      <g className="joro-severed" style={style}>
        <g transform={`translate(${pt(fall.start)}) scale(1 ${FLIP[k]})`}>{part(0)}</g>
      </g>
    </g>
  )
}
/** Pocinha que escorreu da boca do pedaço para o lado do corpo, em línguas, com as gotas que respingaram adiante. */
const spill = (start: Pt, dir: number, w: number, seed: number) => {
  const [x, y] = add(start, [0, 1.6])
  const reach = (i: number) => dir * w * pick(seed + i, 5, 13)
  const drops = [0, 1, 2].map((i) => {
    const r = pick(seed + i + 30, 0.4, 1)
    return `M${num(x + dir * (13 + i * 4 + noise(seed + i) * 4) * w)} ${num(y + i * 0.5 - 0.6)}h${num(r * 2)}a${num(r)} ${num(r * 0.4)} 0 1 1 ${num(-r * 2)} 0Z`
  })
  return `M${num(x - dir * 5)} ${num(y - 0.6)}Q${num(x + reach(1) * 0.5)} ${num(y - 1.7)} ${num(x + reach(1))} ${num(y - 0.8)}Q${num(x + reach(2) * 0.7)} ${num(y - 0.2)} ${num(x + reach(3))} ${num(y + 0.3)}Q${num(x + reach(4) * 0.4)} ${num(y + 0.5)} ${num(x + reach(5) * 0.6)} ${num(y + 1.3)}Q${num(x)} ${num(y + 1.6)} ${num(x - dir * 5)} ${num(y + 0.5)}Z${drops.join('')}`
}

/** Pedaços de pata que ficaram no chão até a faixa s e, por baixo de tudo, a sombra dos pés que ainda pisam. */
export const LostLegs = ({ side, s }: { side: 'near' | 'far'; s: number }) => (
  <g>
    {side === 'far' && FEET.map(([x, y], k) => !BROKEN[s].includes(k) && (
      <ellipse key={k} cx={num(x + OUT[k] * 2)} cy={num(y + 0.6)} rx={k < 4 ? 9 : 6.5} ry={k < 4 ? 1.6 : 1.1} fill="#04060A" opacity={0.42} />
    ))}
    {BROKEN[s].filter((k) => (k < 4) === (side === 'near')).map((k, n) => <Severed key={k} k={k} n={n} s={s} />)}
  </g>
)
