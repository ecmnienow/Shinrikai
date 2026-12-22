import type { CSSProperties, ReactNode } from 'react'
import { noise, num, polar, pt, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { H, speck, W } from './layout'

/**
 * O que o vento solta das árvores: pétalas na primavera, folhas verdes de canforeira no verão, bordo e ginkgo no outono.
 * Longe, lençóis de pontos que descem em conjunto; no meio, folhas simples que giram; perto, poucas e grandes, com frente
 * e verso. Nas rajadas, um punhado delas atravessa o quadro de lado.
 */
type Leaf = { x: number; dx: number; dur: number; lag: number; size: number; spin: number; turn: number; k: number }
const scatter = (n: number, seed: number, size: Pt, dur: Pt, drift: number): Leaf[] => Array.from({ length: n }, (_, k) => {
  const v = (i: number) => noise(seed + k * 11 + i)
  const time = dur[0] + v(3) * (dur[1] - dur[0])
  return { x: -drift + ((k + v(0)) / n) * (W + drift), dx: drift * (0.6 + v(2) * 0.8), dur: time, lag: -v(4) * time, size: size[0] + v(5) * (size[1] - size[0]), spin: 3.4 + v(6) * 4, turn: v(7) * 360, k }
})
/** Rosto de uma folha ou pétala, em unidades de 10: frente e verso. */
type Face = (k: number) => ReactNode
type Kind = { front: Face; back: Face; plain: Face }

const time = (dur: number, lag = 0): CSSProperties => ({ animationDuration: `${num(dur)}s`, animationDelay: `${num(lag)}s` })
function Drop({ leaf, children }: { leaf: Leaf; children: ReactNode }) {
  return (
    <g transform={`translate(${num(leaf.x)} -24)`}>
      <g className="fi-air-fall" style={{ '--dx': `${num(leaf.dx)}px`, ...time(leaf.dur, leaf.lag) } as CSSProperties}>
        <g className="fi-air-swing" style={{ '--sw': `${num(8 + leaf.size * 1.6)}px`, ...time(leaf.spin * 0.62, leaf.lag) } as CSSProperties}>
          <g transform={`rotate(${num(leaf.turn)}) scale(${num(leaf.size)}) scale(0.1)`}>{children}</g>
        </g>
      </g>
    </g>
  )
}
/** Virada de verdade: a largura fecha e reabre com o outro lado à mostra, que troca no instante em que está de perfil. */
const Flip = ({ leaf, kind }: { leaf: Leaf; kind: Kind }) => (
  <g className="fi-air-flip" style={time(leaf.spin, leaf.lag)}>
    {kind.back(leaf.k)}
    <g className="fi-air-front" style={time(leaf.spin, leaf.lag)}>{kind.front(leaf.k)}</g>
  </g>
)

// Lençóis distantes: o mesmo desenho uma tela acima, para descer um período inteiro e recomeçar sem emenda.
const sheet = (n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const [x, y] = [noise(seed + k * 3) * (W + 200) - 140, noise(seed + k * 3 + 1) * H]
  return speck([x, y]) + speck([x - 90, y - H])
}).join('')
type Far = { d: string; w: number; dur: number }
const Sheets = ({ far, inks, opacity }: { far: Far[]; inks: string[]; opacity: number }) => (
  <g fill="none" strokeLinecap="round" opacity={opacity}>
    {far.map(({ d, w, dur }, k) => (
      <g key={k} className="fi-air-swing" style={{ '--sw': '16px', ...time(5 + k * 1.3) } as CSSProperties}>
        <path className="fi-air-sheet" style={{ '--dx': '90px', ...time(dur) } as CSSProperties} d={d} stroke={inks[k % inks.length]} strokeWidth={w} />
      </g>
    ))}
  </g>
)

/** Rajada: nasce fora do quadro, à esquerda, atravessa em curva e espera do outro lado o resto do ciclo. */
type Puff = { y: number; dur: number; lag: number; seed: number; n: number; size: Pt }
const GUSTS: Puff[] = [{ y: 330, dur: 23, lag: -2, seed: 7100, n: 9, size: [3.5, 6] }, { y: 590, dur: 31, lag: -17, seed: 7300, n: 8, size: [4, 6.5] }]
const Gusts = ({ kind }: { kind: Kind }) => (
  <>
    {GUSTS.map((g) => (
      <g key={g.seed} transform={`translate(-260 ${g.y})`}>
        <g className="fi-air-gust" style={time(g.dur, g.lag)}>
          {Array.from({ length: g.n }, (_, k) => {
            const v = (i: number) => noise(g.seed + k * 7 + i)
            return (
              <g key={k} transform={`translate(${num(v(0) * 210)} ${num((v(1) - 0.5) * 130)}) scale(${num(g.size[0] + v(2) * (g.size[1] - g.size[0]))}) scale(0.1)`}>
                <g className="fi-air-reel" style={time(1.1 + v(3) * 1.3, -v(4) * 2)}>{kind.plain(k)}</g>
              </g>
            )
          })}
        </g>
      </g>
    ))}
  </>
)

/*
 * Pétala de somei-yoshino: larga, com o chanfro na ponta, quase branca e corada na base; o verso é mais cheio de cor. A
 * dobra ao longo do meio dá a concha.
 */
const PETAL = 'M0 10C-3 8 -9 3 -9 -3C-9 -8 -6 -11 -3 -11.4L0 -8L3 -11.4C6 -11 9 -8 9 -3C9 3 3 8 0 10Z'
const PETAL_TIP = 'M-9 -3C-9 -8 -6 -11 -3 -11.4L0 -8L3 -11.4C6 -11 9 -8 9 -3C5 -7 -5 -7 -9 -3Z'
const PINK = ['#FFF1F5', '#FDDDE7', '#FFE9F0']
const petal: Kind = {
  front: (k) => (
    <>
      <path d={PETAL} fill={PINK[k % 3]} />
      <path d="M0 10C-3 8 -7 4 -7.6 0C-3 1 3 1 7.6 0C7 4 3 8 0 10Z" fill="#F3A6BE" opacity="0.6" />
      <path d="M0 -8L3 -11.4C6 -11 9 -8 9 -3C9 3 3 8 0 10C4 3 4 -3 0 -8Z" fill="#E9A8C0" opacity="0.42" />
      <path d="M0 8V-6M-1.4 7C-4 3 -5 -2 -4.6 -7M1.4 7C4 3 5 -2 4.6 -7" fill="none" stroke="#EE9AB6" strokeWidth="0.5" opacity="0.6" />
      <path d={PETAL_TIP} fill="#FFFFFF" opacity="0.55" />
    </>
  ),
  back: (k) => (
    <>
      <path d={PETAL} fill={shade(PINK[k % 3], 0.93)} />
      <path d="M0 10C-3 8 -9 3 -9 -3C-9 -8 -6 -11 -3 -11.4L0 -8C-4 -2 -3 5 0 10Z" fill="#E59AB4" opacity="0.6" />
      <path d="M0 9C1 3 1 -2 0 -7" fill="none" stroke="#D987A4" strokeWidth="0.8" />
    </>
  ),
  plain: (k) => <><path d={PETAL} fill={['#FFE6EE', '#F8CBD8', '#FFF4F7'][k % 3]} /><path d="M0 -8L3 -11.4C6 -11 9 -8 9 -3C9 3 3 8 0 10C3 3 3 -3 0 -8Z" fill="#E08FAC" opacity="0.35" /></>,
}

/*
 * Bordo (iroha-momiji): sete lobos estreitos e serrilhados que saem do pecíolo, cada um com a sua nervura; metade de cada
 * lobo fica na sombra da dobra.
 */
const LOBES: [number, number][] = [[-90, 11.4], [-50, 10.4], [-130, 10.4], [-10, 8.4], [-170, 8.4], [30, 4.8], [150, 4.8]]
const lobe = (a: number, l: number, sides: number[]) => {
  const edge = (side: number) => [[0.34, 13], [0.54, 15], [0.6, 11], [0.78, 9]].map(([t, w]): Pt => polar(l * t, a + (side * w) / (0.55 + t * 0.5)))
  const [left, right] = [sides.includes(-1) ? edge(-1) : [], sides.includes(1) ? edge(1).reverse() : []]
  return `M0 2L${[...left, polar(l, a), ...right].map(pt).join('L')}Z`
}
const MAPLE = LOBES.map(([a, l]) => lobe(a, l, [-1, 1])).join('')
const MAPLE_SHADE = LOBES.map(([a, l]) => lobe(a, l, [1])).join('')
const MAPLE_VEINS = LOBES.map(([a, l]) => `M0 2L${pt(polar(l * 0.86, a))}`).join('')
const STALK = 'M0 1.6C0.6 6 -0.6 9 1.6 13'
const RED = ['#D8381C', '#F07A2A', '#C4281E', '#F2A034']
const maple: Kind = {
  front: (k) => {
    const ink = RED[k % 4]
    return (
      <>
        <path d={STALK} fill="none" stroke={shade(ink, 0.62)} strokeWidth="0.9" strokeLinecap="round" />
        <path d={MAPLE} fill={ink} />
        <path d={MAPLE_SHADE} fill={shade(ink, 0.7)} opacity="0.5" />
        <path d={MAPLE_VEINS} fill="none" stroke={mix(ink, '#FFE0A0', 0.6)} strokeWidth="0.45" />
      </>
    )
  },
  back: (k) => {
    const ink = mix(RED[k % 4], '#F2C8A0', 0.36)
    return (
      <>
        <path d={STALK} fill="none" stroke={shade(ink, 0.7)} strokeWidth="1" strokeLinecap="round" />
        <path d={MAPLE} fill={ink} />
        <path d={MAPLE_VEINS} fill="none" stroke={shade(ink, 0.68)} strokeWidth="0.7" />
      </>
    )
  },
  plain: (k) => <><path d={STALK} fill="none" stroke="#8A2A16" strokeWidth="1" /><path d={MAPLE} fill={RED[k % 4]} /><path d={MAPLE_SHADE} fill={shade(RED[k % 4], 0.72)} opacity="0.45" /></>,
}

/** Ginkgo: leque dourado de beirada ondulada, fendido no meio, com as nervuras em raio e a beira ainda esverdeada. */
const FAN = 'M0 5C-4 2 -8 -1 -11 -3C-10 -6 -8.6 -8 -6.6 -9.2C-5 -9.4 -4 -10.4 -2.6 -10.2L-0.3 -5.4L2.2 -10.4C4 -10.2 5 -9.6 6.4 -9C8.8 -7.8 10.2 -5.8 11 -3C8 -1 4 2 0 5Z'
const RIBS = [-68, -52, -38, -24, -12, 12, 25, 39, 53, 68].map((a) => `M0 4L${pt(polar(11.4 - Math.abs(a) / 34, a - 90))}`).join('')
const ginkgo: Kind = {
  front: () => (
    <>
      <path d="M0 5C0.4 8 -0.6 11 1.4 14" fill="none" stroke="#B89230" strokeWidth="1" strokeLinecap="round" />
      <path d={FAN} fill="#F6C22E" />
      <path d="M0 5L-0.3 -5.4L2.2 -10.4C4 -10.2 5 -9.6 6.4 -9C8.8 -7.8 10.2 -5.8 11 -3C8 -1 4 2 0 5Z" fill="#DE9A1E" opacity="0.5" />
      <path d={RIBS} stroke="#FFE88A" strokeWidth="0.4" fill="none" />
      <path d="M-11 -3C-10 -6 -8.6 -8 -6.6 -9.2C-7.6 -7 -8.6 -5 -9 -2ZM11 -3C10.2 -5.8 8.8 -7.8 6.4 -9C7.6 -7 8.6 -5 9 -2Z" fill="#C8C24A" opacity="0.7" />
    </>
  ),
  back: () => (
    <>
      <path d="M0 5C0.4 8 -0.6 11 1.4 14" fill="none" stroke="#B89230" strokeWidth="1" strokeLinecap="round" />
      <path d={FAN} fill="#F8DA7C" />
      <path d={RIBS} stroke="#D2A640" strokeWidth="0.5" fill="none" />
    </>
  ),
  plain: () => <><path d="M0 5V13" stroke="#B89230" strokeWidth="1" /><path d={FAN} fill="#F4BC34" /><path d="M0 5L-0.3 -5.4L2.2 -10.4C6 -10 10 -7 11 -3Z" fill="#D8941E" opacity="0.4" /></>,
}
const autumn: Kind = {
  front: (k) => (k % 4 === 2 ? ginkgo : maple).front(k),
  back: (k) => (k % 4 === 2 ? ginkgo : maple).back(k),
  plain: (k) => (k % 4 === 2 ? ginkgo : maple).plain(k),
}

/** Folha de canforeira: lisa, de ponta fina, com as três nervuras que saem de perto da base. */
const CAMPHOR = 'M0 10C-5 7 -6 0 -4 -5C-3 -8 -1 -11 0 -13C1 -11 3 -8 4 -5C6 0 5 7 0 10Z'
const camphor: Kind = {
  front: () => (
    <>
      <path d="M0 9V15" stroke="#7E8A3A" strokeWidth="0.9" />
      <path d={CAMPHOR} fill="#6FA23C" />
      <path d="M0 10V-13C1 -11 3 -8 4 -5C6 0 5 7 0 10Z" fill="#41752A" opacity="0.6" />
      <path d="M0 10V-11M0 6C-3 3 -4 -1 -3.4 -4M0 6C3 3 4 -1 3.4 -4" fill="none" stroke="#CBE08A" strokeWidth="0.6" />
    </>
  ),
  back: () => <><path d={CAMPHOR} fill="#A9C48A" /><path d="M0 14V-11M0 6C-3 3 -4 -1 -3.4 -4M0 6C3 3 4 -1 3.4 -4" fill="none" stroke="#6E8A4A" strokeWidth="0.7" /></>,
  plain: () => <path d={CAMPHOR} fill="#6FA23C" />,
}

const Leaves = ({ kind, mid, near }: { kind: Kind; mid: Leaf[]; near: Leaf[] }) => (
  <>
    {mid.map((leaf) => <Drop key={leaf.k} leaf={leaf}><g className="fi-air-reel" style={time(leaf.spin, leaf.lag)}>{kind.plain(leaf.k)}</g></Drop>)}
    {near.map((leaf) => <Drop key={leaf.k} leaf={leaf}><Flip leaf={leaf} kind={kind} /></Drop>)}
  </>
)

const PETALS = { far: [{ d: sheet(60, 8200), w: 1.7, dur: 27 }, { d: sheet(38, 8500), w: 2.7, dur: 21 }], mid: scatter(17, 8200, [4, 6.4], [13, 19], 190), near: scatter(8, 8450, [5, 7], [9, 13], 230) }
const REDS = { far: [{ d: sheet(34, 8600), w: 1.9, dur: 28 }, { d: sheet(22, 8800), w: 2.9, dur: 22 }], mid: scatter(14, 8630, [5, 8], [12, 18], 160), near: scatter(8, 8850, [6, 9], [9, 13], 200) }
const GREENS = scatter(4, 9050, [5, 7], [13, 19], 130)

export const Petals = () => (
  <g>
    <Sheets far={PETALS.far} inks={['#FBD3DF', '#FFE6EE']} opacity={0.75} />
    <Gusts kind={petal} />
    <Leaves kind={petal} mid={PETALS.mid} near={PETALS.near} />
  </g>
)
export const GreenLeaves = () => <Leaves kind={camphor} mid={[]} near={GREENS} />

/** Redemoinho no pátio: as folhas correm num círculo deitado no chão, e uma rotação só leva todas. */
const Whirl = () => (
  <g transform="translate(330 610) scale(1 0.26)">
    <g className="fi-air-whirl">
      <g className="fi-air-spin">
        {Array.from({ length: 11 }, (_, k) => {
          const [x, y] = polar(16 + noise(k + 7600) * 40, k * 33 + noise(k + 7610) * 20)
          return <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${k * 67}) scale(${num(0.36 + noise(k + 7620) * 0.3)})`}>{autumn.plain(k)}</g>
        })}
      </g>
    </g>
  </g>
)
export const AutumnLeaves = () => (
  <g>
    <Whirl />
    <Sheets far={REDS.far} inks={['#D86A34', '#E8A040']} opacity={0.7} />
    <Gusts kind={autumn} />
    <Leaves kind={autumn} mid={REDS.mid} near={REDS.near} />
  </g>
)
