import { add, num, polar, pt, STILL, useDef, type Pt } from '../../battle/art'
import { ribbon, spiderlet } from './cloth'
import { CHITIN, pick, RED } from './look'

/*
 * As mãos entregam o disfarce antes do rosto: a cada faixa as unhas esmaltadas crescem e viram garras de quitina e a
 * ponta dos dedos escurece. Da mão que chama descem fios de seda, que pegam a luz só perto dela, e num deles a ajudante
 * sobe e desce: a aranhinha que ela manda na frente.
 */
type Tip = [x: number, y: number, deg: number]
// Ponta de cada dedo e para onde ela aponta, no espaço de cada mão (HAND da Yuki-onna e Hand da Tamamo-no-Mae).
const NEAR_TIPS: Tip[] = [[234.4, 137.6, 187], [230.4, 142.9, 181], [232, 148.5, 171], [237.6, 153.2, 156]]
const FAR_TIPS: Tip[] = [[284.8, 149.2, 196], [284, 152.8, 186], [284.8, 156.4, 178], [286.6, 159.4, 164]]
const LENGTH = [0, 2.6, 4, 5.6, 4.6]

const claw = ([x, y, deg]: Tip, len: number, k: number) => {
  const bend = pick(k + len, 10, 20)
  const c: Pt[] = [add([x, y], polar(-1.2, deg)), add([x, y], polar(len * 0.35, deg - bend * 0.2)), add([x, y], polar(len * 0.75, deg - bend * 0.6)), add([x, y], polar(len, deg - bend * 1.4))]
  return { body: ribbon(c, (t) => 0.95 * (1 - t) ** 0.7 + 0.04, undefined, 7), shine: ribbon(c, (t) => 0.2 * (1 - t), (t) => 0.4 * (1 - t), 7) }
}
/** Garras sobre as unhas; hand escolhe a de cá ou a de lá. */
export function Claws({ hand, s, lure }: { hand: 'near' | 'far'; s: number; lure: boolean }) {
  const def = useDef()
  if (lure || s === 0) return null
  return (
    <g>
      {(hand === 'near' ? NEAR_TIPS : FAR_TIPS).map((tip, k) => {
        const { body, shine } = claw(tip, LENGTH[s] * (1 - k * 0.06), k)
        const [x, y] = add([tip[0], tip[1]], polar(-2.4, tip[2]))
        return (
          <g key={k}>
            <ellipse cx={num(x)} cy={num(y)} rx={num(2.6 + s * 0.7)} ry="1.7" fill={def.url('joro-fingertip')} opacity={0.3 + s * 0.2} transform={`rotate(${tip[2]} ${pt([x, y])})`} />
            <path d={body} fill={s < 2 ? '#5E0A1C' : CHITIN.base} stroke={s < 2 ? '#2A040C' : CHITIN.deep} strokeWidth={0.25} />
            <path d={shine} fill={s < 2 ? '#F0708A' : CHITIN.rim} opacity={0.85} />
          </g>
        )
      })}
    </g>
  )
}

// Fios que saem da ponta de cada dedo e somem na noite.
const STRANDS = NEAR_TIPS.map(([x, y], k): Pt[] => [[x - 0.6, y], [x - 5 - k * 1.4, y + 26], [x - 2 + k * 3.4, y + 58 + k * 6], [x - 9 + k * 5, y + 96 + k * 9]])
const THREADS = STRANDS.map((c) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`)
// Voltas de seda entre os dedos, que ela trança enquanto chama.
const CRADLE = 'M235 138Q238 141.4 231 143.2M231 143.2Q237 146 232.6 148.6M232.6 148.6Q239 150 238.4 153M235 138Q241 146 232.6 148.6M231 143.2Q240 147 238.4 153'
const HELPER = spiderlet(3.6)
const CLIMB = '0;0;34;34;58;58;12;12;0'
const CLIMB_AT = '0;.08;.24;.36;.5;.62;.78;.9;1'

/** Seda na mão que chama. helper liga a aranhinha, que some quando ela já não tem forças para mandar em ninguém. */
export function Spinning({ helper }: { helper: boolean }) {
  const def = useDef()
  return (
    <g strokeLinecap="round" fill="none">
      {THREADS.map((d, k) => <path key={k} d={d} stroke={def.url('joro-strand')} strokeWidth={k === 1 ? 0.6 : 0.4} />)}
      <path d={CRADLE} stroke="#FFE9B0" strokeWidth={0.35} opacity={0.85} />
      {helper && (
        <g transform={`translate(${pt(NEAR_TIPS[1] as unknown as Pt)})`}>
          <path d="M-0.6 0V34" stroke="#FFE9B0" strokeWidth={0.45} opacity={0.8}>
            {!STILL && <animate attributeName="d" values={CLIMB.split(';').map((y) => `M-0.6 0V${Number(y) + 6}`).join(';')} keyTimes={CLIMB_AT} dur="13s" repeatCount="indefinite" />}
          </path>
          <g transform="translate(-0.6 36)">
            {!STILL && <animateTransform attributeName="transform" type="translate" values={CLIMB.split(';').map((y) => `-0.6 ${Number(y) + 8}`).join(';')} keyTimes={CLIMB_AT} dur="13s" repeatCount="indefinite" />}
            <g>
              {!STILL && <animateTransform attributeName="transform" type="rotate" values="-7;7;-7" dur="1.7s" repeatCount="indefinite" />}
              <path d={HELPER.legs} stroke={CHITIN.deep} strokeWidth={0.8} strokeLinejoin="round" />
              <path d={HELPER.legs} stroke="#C9A23A" strokeWidth={0.3} strokeDasharray="0.9 1.3" />
              <path d={HELPER.body} fill={CHITIN.base} stroke={CHITIN.lit} strokeWidth={0.2} />
              <path d="M-1 -2.1Q0 -1.7 1 -2.1M-1.1 -1.2Q0 -0.8 1.1 -1.2M-0.8 -0.4Q0 0 0.8 -0.4" stroke="#F2C531" strokeWidth={0.42} />
              <path d="M0 1.1v.01" stroke={RED} strokeWidth={0.5} />
            </g>
          </g>
        </g>
      )}
    </g>
  )
}
