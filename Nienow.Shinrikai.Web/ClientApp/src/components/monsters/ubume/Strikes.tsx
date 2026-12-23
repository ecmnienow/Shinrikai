import { useContext, type CSSProperties } from 'react'
import { add, Censored, noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { Fan } from './flesh'
import { BLOOD, FLESH, GUT } from './look'
import { fan, rip } from './shapes'

const WATER_TINT = '#D8ECF6'
type Flying = { d: string; fill: string; dx: number; dy: number; spin: number; delay: number }
/** Pedaços que voam para um lado e caem: --dx e --dy dão o alto do arco e --fall, a queda. */
function Pieces({ list, className }: { list: Flying[]; className: string }) {
  return (
    <g className={className}>
      {list.map(({ d, fill, dx, dy, spin, delay }, i) => (
        <path key={i} d={d} fill={fill} style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--spin': `${num(spin)}deg`, animationDelay: `${num(delay * 1000)}ms` } as CSSProperties} />
      ))}
    </g>
  )
}
const drop = (r: number) => `M0 ${num(-r * 1.9)}Q${num(r * 1.2)} 0 0 ${num(r)}Q${num(-r * 1.2)} 0 0 ${num(-r * 1.9)}Z`
const throwOut = (count: number, from: number, to: number, reach: number, seed: number, wait: number, look: (i: number) => { d: string; fill: string }): Flying[] =>
  Array.from({ length: count }, (_, i) => {
    const [dx, dy] = polar(reach * (0.45 + 0.75 * noise(seed + i)), from + ((to - from) * (i + noise(seed + i + 40))) / count)
    return { ...look(i), dx, dy, spin: 400 * (noise(seed + i + 80) - 0.5), delay: wait + 0.12 * noise(seed + i + 120) }
  })

/** Naco de carne: um caroço irregular de músculo com gordura, ou um pedaço de tripa. */
const chunk = (i: number) => ({ d: rip([0, 0], 1.6 + 2.6 * noise(i * 3.1), 1.2 + 1.8 * noise(i * 5.7), i * 7, 0.5, 10), fill: [FLESH.muscle, GUT.skin, FLESH.fat, BLOOD.deep][i % 4] })
const red = (i: number) => ({ d: drop(0.7 + 2 * noise(i * 2.3) ** 2), fill: i % 3 ? BLOOD.wet : BLOOD.deep })
const clear = (i: number) => ({ d: drop(0.8 + 1.5 * noise(i * 3.3)), fill: WATER_TINT })

/*
 * Golpe do aluno: a concha de água do rito, jogada da margem. A água bate no ventre, arranca o sangue seco e abre mais a
 * ferida: o jato vermelho sai pelo outro lado, com nacos a partir da metade da vida.
 */
const HIT_AT: Pt = [352, 184]
/** A água voa em cordões desiguais que se separam no ar: desvio na saída e na chegada, largura, tamanho do trecho e atraso. */
const STRANDS = [[0, 0, 4.6, 0.3, 0], [-7, -5, 2.6, 0.24, 0.03], [6, 7, 3.2, 0.2, 0.02], [-12, 4, 1.6, 0.34, 0.06], [11, -8, 1.4, 0.16, 0], [3, 13, 1.8, 0.12, 0.09], [-4, -13, 1.2, 0.2, 0.08]].map(([out, land, w, len, wait]) => ({
  d: `M34 ${118 + out}C${104 + out} ${52 + out} ${226 - land} ${74 + (out + land) / 2} ${346 - Math.abs(land)} ${182 + land}`, w, len, wait,
}))
export function Ladle({ n }: { n: number }) {
  const censored = useContext(Censored)
  const gore = !censored && n >= 2
  return (
    <g>
      {/* A concha entra pela borda do quadro e gira no arremesso. */}
      <g transform="translate(20 128)">
        <g className="ubume-ladle" strokeLinejoin="round">
          <path d="M-130 66L6 -2" stroke="#3A2C16" strokeWidth={5} strokeLinecap="round" />
          <path d="M-130 65L6 -3" stroke="#B49A5C" strokeWidth={2.8} strokeLinecap="round" />
          <path d="M2 -16C10 -19 24 -18 30 -13L27 8C20 12 9 11 4 7Z" fill="#A88C50" stroke="#3A2C16" strokeWidth={1.2} />
          <ellipse cx="16" cy="-14.4" rx="14" ry="4.4" fill="#5E4A26" stroke="#3A2C16" strokeWidth={1} />
          <ellipse cx="16" cy="-13.6" rx="11.6" ry="3" fill={WATER_TINT} opacity={0.75} />
          <path d="M8 -9L10 6M16 -8V9M24 -9L22 7" stroke="#6E5628" strokeWidth={0.8} />
        </g>
      </g>
      <g fill="none" strokeLinecap="round">
        {STRANDS.map(({ d, w, len, wait }, i) => (
          <path key={i} className="ubume-pour" d={d} stroke={i % 3 ? WATER_TINT : '#A9CBDD'} strokeWidth={w} pathLength={1} style={{ strokeDasharray: `${len} 0.03 ${num(len * 0.5)} 2`, animationDelay: `${120 + wait * 1000}ms` }} />
        ))}
        <path className="ubume-pour" d={STRANDS[0].d} stroke="#FFFFFF" strokeWidth={1.3} pathLength={1} transform="translate(0 -1.2)" />
      </g>
      <g transform={`translate(${pt(HIT_AT)})`}>
        <Pieces className="ubume-fly" list={throwOut(16, 130, 300, 62, 210, 0.3, clear)} />
        {gore && (
          <g>
            <g transform="translate(14 6)">
              <g className="ubume-jet">
                <Fan at={[0, 0]} count={14 + n * 2} from={-52} to={34} reach={46 + n * 5} seed={240 + n} w={0.9} />
              </g>
            </g>
            <Pieces className="ubume-fly" list={throwOut(14 + n * 3, -80, 30, 60 + n * 5, 260, 0.34, red)} />
            {n >= 5 && <Pieces className="ubume-fly" list={throwOut(n, -90, 20, 74, 330, 0.36, chunk)} />}
          </g>
        )}
      </g>
    </g>
  )
}

/** Hemorragia de quando ela perde uma faixa (ou se revela): o ventre estoura para baixo e para os lados, e o rio salta. */
const POURS = Array.from({ length: 17 }, (_, i) => {
  const [from, to] = [350 + 26 * ((i + noise(i * 3.7)) / 17), 331 + 66 * ((i + noise(i + 6)) / 17)]
  return { d: `M${num(from)} ${num(186 + 10 * noise(i * 2.2))}C${num(from + (to - from) * 0.8)} ${num(204 + 14 * noise(i))} ${num(to + 26 * (noise(i + 20) - 0.5))} ${num(232 + 24 * noise(i + 3))} ${num(to)} 298`, w: 0.7 + 2.2 * noise(i * 5.1) ** 1.6, deep: i % 3 === 0 }
})
export function Rupture({ n }: { n: number }) {
  const sheets = [[-1, 200, 262], [1, -82, -20]] as const
  return (
    <g className="ubume-burst">
      <g fill="none" strokeLinecap="round">
        {POURS.map(({ d, w, deep }, i) => <path key={i} className="ubume-gush" d={d} stroke={deep ? BLOOD.deep : BLOOD.wet} strokeWidth={num(w)} pathLength={1} style={{ animationDelay: `${num(24 * i)}ms` }} />)}
        {POURS.map(({ d }, i) => i % 6 === 1 && <path key={i} className="ubume-gush" d={d} stroke={BLOOD.gleam} strokeWidth={1} pathLength={1} style={{ animationDelay: `${num(24 * i)}ms` }} />)}
      </g>
      {sheets.map(([side, from, to]) => {
        const { threads, drops } = fan(16 + n, from, to, 74 + n * 3, 400 + side * 20)
        return (
          <g key={side} transform={`translate(${363 + side * 4} 190)`}>
            <g className="ubume-jet">
              <path d={threads} fill="none" stroke={BLOOD.wet} strokeWidth={1.2} strokeLinecap="round" />
              <path d={drops} fill={BLOOD.deep} />
            </g>
          </g>
        )
      })}
      <g transform="translate(363 190)">
        <Pieces className="ubume-fly" list={throwOut(26 + n * 2, 190, 350, 92, 440, 0, red)} />
        {/* Naco de carne só com o ventre já aberto. */}
        {n >= 3 && <Pieces className="ubume-fly" list={throwOut(5 + n, 200, 340, 84, 480, 0.04, chunk)} />}
      </g>
      <g transform="translate(363 292)">
        <Pieces className="ubume-fly" list={throwOut(20, 196, 344, 58, 520, 0.4, red)} />
      </g>
    </g>
  )
}

/** Censurada, a troca de faixa é um baque de água: o rio salta em volta dela, sem sangue. */
export function Splash() {
  return (
    <g className="ubume-burst" transform="translate(363 290)">
      <Pieces className="ubume-fly" list={throwOut(30, 196, 344, 96, 560, 0, clear)} />
    </g>
  )
}

/** Cura (o aluno errou): o sangue que ela perdeu volta do rio para a ferida, gota a gota, sem pressa no começo. */
const RETURNS = Array.from({ length: 44 }, (_, i) => {
  const x = 262 + 206 * noise(i * 3.7)
  return { x, y: 292 + 8 * noise(i * 2.1), dx: 363 + 22 * (noise(i + 4) - 0.5) - x, dy: -98 - 14 * noise(i + 9), bow: (x < 363 ? -1 : 1) * (8 + 26 * noise(i * 5.3)), r: 0.7 + 1.9 * noise(i * 1.9) ** 2, wait: 520 * noise(i * 6.1) }
})
export function Mend() {
  const censored = useContext(Censored)
  const tints = censored ? ['#9FB6C8', '#C8DAE4'] : [BLOOD.wet, BLOOD.deep]
  return (
    <g>
      {RETURNS.map(({ x, y, dx, dy, bow, r, wait }, i) => (
        <g key={i} transform={`translate(${num(x)} ${num(y)})`}>
          <path className="ubume-mend" d={drop(r)} fill={tints[i % 3 ? 0 : 1]} style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--bow': `${num(bow)}px`, animationDelay: `${num(wait)}ms` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}

/** Libertação: um clarão morno a envolve enquanto as feridas somem, e pontos de luz sobem dela. */
const MOTES = Array.from({ length: 22 }, (_, i): [Pt, number] => [add([363, 210], [96 * (noise(i * 3.3) - 0.5), 110 * (noise(i * 5.9) - 0.5)]), 0.8 + 1.4 * noise(i * 2.1)])
export function Release() {
  const def = useDef()
  return (
    <g>
      <radialGradient id={def.id('ubume-halo')}>
        <stop offset="0" stopColor="#FFFDF4" />
        <stop offset=".26" stopColor="#FFF8E4" stopOpacity={0.97} />
        <stop offset=".48" stopColor="#FBF3E2" stopOpacity={0.86} />
        <stop offset=".72" stopColor="#DCEAF2" stopOpacity={0.34} />
        <stop offset="1" stopColor="#CFE6F2" stopOpacity={0} />
      </radialGradient>
      <ellipse className="ubume-column" cx="352" cy="186" rx="190" ry="235" fill={def.url('ubume-halo')} />
      {MOTES.map(([[x, y], r], i) => <circle key={i} className="ubume-mote" cx={num(x)} cy={num(y)} r={num(r)} fill="#FFF4D8" style={{ animationDelay: `${num(260 * noise(i + 60) * 10)}ms` }} />)}
    </g>
  )
}
