import { blob, noise, num, pt, shade, type Pt } from '../../battle/art'
import { depth, seg } from './draw'
import { HouseBox, type House } from './Houses'
import { MPX, ROAD, scale, SNOW, track, type Season } from './layout'
import { Crown, Hedge } from './Village'

/**
 * Prado de cá, entre a encosta de onde se olha e a estrada (o chão dele, com os talhões, é de Lawn.tsx): o paiol de
 * feno de madeira (o Gaden de Uri) no fim do caminho da roça, a sebe que separa o feno do pomar, as duas fileiras de
 * macieiras de tronco alto e a cerca de mourões ao longo da estrada. As vacas pastam embaixo, perto do paiol: três no
 * verão, duas na primavera e no outono; no verão o feno seca também nos cavaletes.
 */

// Cerca de mourões e duas réguas ao longo da estrada, com o vão do caminho da roça.
const FENCE_SIDE = ROAD[0] - 3.9
const FENCE: [number, number][] = [[-60, 156], [182, 560]]
const GADEN: House = { p: [250, 626], w: 38, d: 34, h: 22, roof: 13, wall: '#E0D6C4', kind: 'barn', rows: 1, door: false, tone: '#6E5A4E' }
// Pomar: duas fileiras paralelas à estrada, do fundo para cá (q, lado).
const ORCHARD: [number, number][] = [536, 484, 432, 384].flatMap((q): [number, number][] => [[q + 14, -42], [q, -27]])
// Cavaletes do feno (Heinzen), no talhão das leiras.
const RACKS: [number, number][] = [[326, -27], [286, -41], [236, -31]]

/*
 * Vaca: a parda (Braunvieh), cinza-acastanhada de focinho claro, ou a malhada vermelha e branca (Simmental). Desenhada
 * de lado em metros, virada para a direita, com a cabeça no pasto (graze) ou erguida.
 */
type CowSpec = { p: Pt; left?: boolean; graze?: boolean; spotted?: boolean; seed: number }
const COWS: CowSpec[] = [
  { p: [366, 642], graze: true, seed: 1 },
  { p: [438, 654], left: true, seed: 2 },
  { p: [398, 664], graze: true, left: true, spotted: true, seed: 3 },
]

function Cow({ p, left, graze, spotted, seed }: CowSpec) {
  const k = depth(p[1]) * MPX * 1.3
  const hide = spotted ? '#B8643A' : '#9C7656'
  const head = graze ? 'M0.86 -1.18Q1.1 -0.9 1.2 -0.34L1.38 -0.12Q1.46 -0.02 1.36 0.02L1.18 0Q1.0 -0.3 0.78 -0.86Z' : 'M0.86 -1.2Q1.06 -1.36 1.2 -1.5L1.52 -1.2Q1.56 -1.08 1.46 -1.04L1.3 -1.06Q1.1 -1.0 0.9 -0.92Z'
  const muzzle = graze ? '1.3 -0.06' : '1.5 -1.14'
  return (
    <g>
      <path d={blob([p[0] + k * 0.9, p[1] + k * 0.06], k * 1.7, k * 0.3, seed, 0.2)} fill="#10281C" opacity={0.26} />
      <g transform={`translate(${num(p[0])} ${num(p[1])}) scale(${num(left ? -k : k)} ${num(k)})`}>
        {/* Pernas, as do lado de lá mais escuras, e os cascos. */}
        <path d="M-0.82 -0.8v0.8M0.66 -0.8v0.8" stroke={shade(hide, 0.6)} strokeWidth={0.14} />
        <path d="M-1.0 -0.8v0.8M0.5 -0.8v0.8" stroke={shade(hide, 0.88)} strokeWidth={0.15} />
        <path d="M-1.07 -0.06h0.15M0.43 -0.06h0.15M-0.89 -0.06h0.14M0.59 -0.06h0.14" stroke="#2A2420" strokeWidth={0.12} />
        {/* Corpo: o lombo reto ao sol, a anca alta, a barriga funda na sombra. */}
        <path d="M-1.18 -1.4Q-0.2 -1.52 0.74 -1.42Q1 -1.32 0.98 -1L0.9 -0.62Q0.2 -0.42 -0.62 -0.52Q-1.2 -0.62 -1.2 -1.1Z" fill={hide} />
        {spotted && <path d="M-0.7 -1.38Q-0.4 -1.1 -0.5 -0.74L-0.1 -0.7Q-0.2 -1.0 0.1 -1.42ZM0.42 -1.4Q0.5 -1.0 0.86 -0.9L0.94 -1.2Q0.8 -1.36 0.42 -1.4Z" fill="#F2EEE6" />}
        <path d="M-1.1 -1.3Q-0.2 -1.44 0.7 -1.34" stroke={shade(hide, 1.3)} strokeWidth={0.1} fill="none" />
        <path d="M-1.16 -0.8Q-0.4 -0.5 0.86 -0.68" stroke={shade(hide, 0.62)} strokeWidth={0.18} fill="none" />
        <path d="M-0.62 -0.54q0.12 0.22 0.32 0.02" fill="#E8B4A4" />
        <path d={`M-1.16 -1.3Q-1.26 -${num(1 - noise(seed) * 0.2)} -1.2 -0.52`} stroke={shade(hide, 0.75)} strokeWidth={0.06} fill="none" />
        <path d={head} fill={spotted ? '#F2EEE6' : shade(hide, 1.16)} stroke={shade(hide, 0.7)} strokeWidth={0.05} />
        <path d={`M${muzzle}h0.01`} stroke={spotted ? '#E8B4A4' : '#D8CCBC'} strokeWidth={0.2} strokeLinecap="round" />
      </g>
    </g>
  )
}

export function Farm({ s }: { s: Season }) {
  const winter = s === 3
  const posts = (q0: number, q1: number) => Array.from({ length: Math.floor((q1 - q0) / 14) + 1 }, (_, i) => q0 + i * 14)
  const tree = ([q, side]: [number, number], i: number) => {
    const [x, y] = track(q, side)
    const r = (12 + noise(i + 7400) * 4) * scale(q)
    return <Crown key={i} c={[x, y - r * 1.1]} r={r} seed={7401 + i * 13} s={s} blossom trunk={1.3} />
  }
  return (
    <g>
      <Hedge a={track(560, -52)} b={track(560, -30)} h={8} seed={7300} s={s} />
      {ORCHARD.slice(0, 6).map(tree)}
      <Hedge a={track(360, -58)} b={track(360, -19)} h={11} seed={7340} s={s} />
      {ORCHARD.slice(6).map((o, i) => tree(o, i + 6))}

      {/* Cavaletes no verão: a vara com as travessas carregadas de capim seco, o lado da esquerda ao sol. */}
      {s === 1 && RACKS.map(([q, side]) => {
        const [x, y] = track(q, side)
        const k = MPX * scale(q)
        return (
          <g key={q}>
            <path d={blob([x + k * 0.8, y], k * 1.1, k * 0.22, q, 0.2)} fill="#10281C" opacity={0.24} />
            <path d={`M${num(x)} ${num(y - 2.3 * k)}q${num(-0.62 * k)} ${num(0.6 * k)} ${num(-0.66 * k)} ${num(2 * k)}q${num(0.66 * k)} ${num(0.4 * k)} ${num(1.32 * k)} 0q${num(-0.04 * k)} ${num(-1.4 * k)} ${num(-0.66 * k)} ${num(-2 * k)}Z`} fill="#A8985A" />
            <path d={`M${num(x)} ${num(y - 2.3 * k)}q${num(-0.62 * k)} ${num(0.6 * k)} ${num(-0.66 * k)} ${num(2 * k)}q${num(0.3 * k)} ${num(0.2 * k)} ${num(0.5 * k)} ${num(0.24 * k)}q${num(-0.1 * k)} ${num(-1.3 * k)} ${num(0.16 * k)} ${num(-2.24 * k)}Z`} fill="#DCCB8A" />
            <path d={`M${num(x)} ${num(y - 2.3 * k)}v${num(-0.3 * k)}`} stroke="#6A4A2E" strokeWidth={0.6} />
          </g>
        )
      })}

      <HouseBox house={GADEN} s={s} />
      {s !== 3 && COWS.filter((_, i) => s === 1 || i < 2).map((c) => <Cow key={c.seed} {...c} />)}

      {FENCE.map(([q0, q1]) => (
        <g key={q0} fill="none">
          <path d={posts(q0, q1).map((q) => seg(track(q, FENCE_SIDE), track(q, FENCE_SIDE, 1.2))).join('')} stroke="#5E4A36" strokeWidth={1} />
          <path d={[0.5, 1].map((up) => `M${posts(q0, q1).map((q) => pt(track(q, FENCE_SIDE, up))).join('L')}`).join('')} stroke={winter ? '#8A7868' : '#A48A66'} strokeWidth={0.6} />
          {winter && <path d={`M${posts(q0, q1).map((q) => pt(track(q, FENCE_SIDE, 1.12))).join('L')}`} stroke={SNOW} strokeWidth={0.8} />}
        </g>
      ))}
    </g>
  )
}
