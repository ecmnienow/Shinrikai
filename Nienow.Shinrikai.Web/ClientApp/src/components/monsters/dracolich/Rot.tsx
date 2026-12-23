import { useContext } from 'react'
import { add, at, blob, Censored, curveOf, frame, noise, num, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { Crow } from '../../scenes/Nastrond'
import { TORSO } from '../Dragon'
import { BLOOD, CLOT, curtain, torn } from './flesh'
import { Loop, MOVES } from './Loop'
import { Wounded } from './wounded'

/*
 * O que a podridão traz: sanguessugas do rio, cistos com larvas dentro, o vapor que sobe das feridas, o corvo que come
 * das costas dele andando, os espinhos do dorso em carne viva e as costelas que se partem para fora.
 */

const LEECH = 'M-1.3 0C-3 2.6 -3.8 7 -2.6 11C-1.8 13.6 1.6 13.8 2.4 11C3.6 7 2.8 2.6 1.3 0Z'
/** Sanguessugas (de onde pendem, tamanho e giro) grudadas pela ventosa, inchando enquanto sugam. */
export function Leeches({ list, hang }: { list: [Pt, number, number][]; hang: number }) {
  if (useContext(Censored)) return null
  return (
    <g>
      {list.map(([p, k, deg], i) => (
        <g key={i} transform={`translate(${pt(p)}) rotate(${deg + hang}) scale(${k})`}>
          <ellipse rx={3} ry={1.6} fill="#5E0E0C" stroke={CLOT} strokeWidth={0.5} />
          <Loop {...MOVES.suck} delay={i * 0.7}>
            <path d={LEECH} fill="#1A1014" stroke="#060304" strokeWidth={0.5} />
            <path d="M-2.4 4Q0 5 2.4 4M-2.9 6.4Q0 7.6 2.9 6.4M-2.8 8.8Q0 10 2.8 8.8M-2 11Q0 12 2 11" fill="none" stroke="#4A2A30" strokeWidth={0.5} />
            <path d="M-1.6 2.4C-2.6 5 -2.6 8 -1.8 10.4" fill="none" stroke="#C9A8B0" strokeWidth={0.7} strokeLinecap="round" opacity={0.75} />
            <path d="M1.4 2.6C2.2 5 2.2 8 1.6 10.6" fill="none" stroke="#8E3A1E" strokeWidth={0.6} opacity={0.8} />
          </Loop>
          <path d="M-0.4 0.8C-1.6 3 1 5 0.2 8" fill="none" stroke="#A8231A" strokeWidth={0.5} opacity={0.7} transform="translate(4 0)" />
        </g>
      ))}
    </g>
  )
}

/** Cachos de cistos translúcidos, cada um com uma larva enrolada que se vira lá dentro. */
export function Cysts({ at: [x, y], k = 1, delay = 0 }: { at: Pt; k?: number; delay?: number }) {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={blob([0, 1], 9.5, 6.5, x, 0.35)} fill="#3A0D0C" opacity={0.7} />
      {([[-4.4, 0.6, 3.4], [4, 1.4, 3], [0, -2.4, 4.2]] as number[][]).map(([cx, cy, r], i) => (
        <g key={i} transform={`translate(${cx} ${cy})`}>
          <circle r={r} fill={def.url('lich-cyst')} stroke="#5E2A1A" strokeWidth={0.6} />
          <Loop {...MOVES.larva} delay={delay + i * 0.8}>
            <path d={`M${num(r * 0.5)} ${num(-r * 0.1)}A${num(r * 0.5)} ${num(r * 0.5)} 0 1 0 ${num(r * 0.1)} ${num(r * 0.5)}`} fill="none" stroke="#6E4A20" strokeWidth={r * 0.36} strokeLinecap="round" />
            <circle cx={num(r * 0.5)} cy={num(-r * 0.12)} r={0.4} fill="#1A0A04" />
          </Loop>
          <path d={`M${num(-r * 0.9)} 0Q${num(-r * 0.3)} ${num(r * 0.3)} ${num(r * 0.1)} ${num(r * 0.95)}M${num(r * 0.9)} ${num(-r * 0.2)}Q${num(r * 0.4)} ${num(-r * 0.5)} ${num(r * 0.2)} ${num(-r * 0.95)}`} fill="none" stroke="#A8231A" strokeWidth={0.35} opacity={0.8} />
          <ellipse cx={num(-r * 0.35)} cy={num(-r * 0.45)} rx={num(r * 0.28)} ry={num(r * 0.18)} fill="#FFFBE0" opacity={0.85} />
        </g>
      ))}
    </g>
  )
}

/** Vapor frio da carniça saindo dos buracos: sobe torto, abre e some. */
export function Miasma({ list }: { list: Pt[] }) {
  const def = useDef()
  if (useContext(Censored) || STILL) return null
  return (
    <g fill={def.url('lich-miasma')}>
      {list.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <Loop {...MOVES.miasma} delay={k * 1.7}>
            <path d="M-7 4C-13 -2 -6 -9 -9 -16C-11 -23 -3 -27 0 -22C4 -28 12 -22 8 -15C5 -9 13 -3 7 4C3 8 -3 8 -7 4Z" />
          </Loop>
        </g>
      ))}
    </g>
  )
}

const SCRAP = 'M0 0C-2 2 -3 5 -2 9L-0.4 6L0.8 10L1.6 5C2 3 1.4 1 0 0Z'
/** Corvo que viaja nas costas dele e come do buraco do dorso, com um naco no bico; a cada golpe se assusta e volta. */
export function Pecker() {
  const { event } = useContext(Wounded)
  if (useContext(Censored)) return null
  const hit = event?.kind === 'hit' ? event.id : 0
  return (
    <g key={hit} className={hit > 0 ? 'lich-startle' : undefined}>
      <Crow at={[504, 153]} k={1.05} seed={2100} />
      <path d={SCRAP} transform="translate(492 143.4) rotate(8)" fill="#8E1A14" stroke={CLOT} strokeWidth={0.4} />
    </g>
  )
}

// Raiz de cada espinho do dorso (BACK_RIDGE do Dragon), da garupa para a cernelha.
const SPINES = [1, 0].flatMap((k) => Array.from({ length: 5 + k }, (_, i) => at(curveOf(TORSO, k), 1 - (i + 0.5) / (5 + k))))
/** Pele aberta em volta dos espinhos do dorso, mais deles a cada degrau, com o sangue descendo pelas escamas. */
export function SpineSores({ n }: { n: number }) {
  const def = useDef()
  if (useContext(Censored)) return null
  const list = SPINES.slice(0, 2 + n)
  return (
    <g>
      <path d={list.map(([x, y], k) => curtain([x - 3.6, y + 3], [x + 3.6, y + 3], 13, 3, 2120 + k * 7)).join('')} fill={def.url('lich-gore')} opacity={0.8} />
      <path d={list.map((p, k) => torn(add(p, [0, 1.6]), 6, 2.9, 2140 + k * 9, 0, 22)).join('')} fill="#1C0B08" opacity={0.75} />
      <path d={list.map((p, k) => torn(add(p, [0, 1.8]), 5, 2.2, 2140 + k * 9, 0, 22)).join('')} fill="#5E1611" />
      <path d={list.map(([x, y]) => `M${num(x - 3)} ${num(y + 3)}Q${num(x)} ${num(y + 4.2)} ${num(x + 3)} ${num(y + 3)}`).join('')} fill="none" stroke="#C8604A" strokeWidth={0.4} strokeLinecap="round" opacity={0.4} />
    </g>
  )
}

// Costelas partidas para fora do flanco: a curva de cada uma, da raiz na ferida à ponta.
const SNAPPED: Pt[][] = [
  [[421, 206], [414, 214], [404, 220], [398, 234]],
  [[441, 210], [438, 220], [430, 228], [432, 243]],
  [[458, 206], [464, 214], [462, 226], [472, 233]],
]
const ribOf = (spine: Pt[], seed: number) => {
  const side = (k: number) => samples(8).map((t): Pt => {
    const { nx, ny } = frame(spine, Math.min(0.99, Math.max(0.01, t)))
    const [x, y] = at(spine, t)
    const h = (3.1 - t * 1.2) * k
    return [x + nx * h, y + ny * h]
  })
  const [tip, near] = [spine[3], at(spine, 0.86)]
  const { tx, ty, nx, ny } = frame(spine, 0.98)
  const shard = (u: number, len: number): Pt => [tip[0] + nx * u + tx * len, tip[1] + ny * u + ty * len]
  const teeth = [shard(1.9, 1), shard(1.2, 5 + noise(seed) * 3), shard(0.5, 1.4), shard(-0.4, 7 + noise(seed + 1) * 3), shard(-1, 0.6), shard(-1.9, 3.4)]
  return {
    outline: `M${[...side(1), ...teeth, ...side(-1).reverse()].map(pt).join('L')}Z`,
    shine: `M${side(-0.45).slice(2, 8).map(pt).join('L')}`,
    shade: `M${[...side(0.25), ...side(1).reverse()].map(pt).join('L')}Z`,
    marrow: `M${pt(near)}L${pt(shard(0, 2))}`,
  }
}
/** Costelas que os golpes quebraram: atravessam a pele do flanco, lascadas, com o tutano à mostra e o sangue na ponta. */
export function SnappedRibs() {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g className="lich-rip">
      {SNAPPED.map((spine, k) => {
        const { outline, shine, shade, marrow } = ribOf(spine, 2160 + k * 5)
        const [x, y] = spine[3]
        return (
          <g key={k}>
            {/* O furo por onde ela sai: a pele, a carne e o vão escuro de onde o osso nasce. */}
            <path d={torn(at(spine, 0.06), 6.8, 5.2, 2170 + k * 7, 20, 24)} fill={def.url('lich-lip')} />
            <path d={torn(at(spine, 0.05), 5.8, 4.2, 2170 + k * 7, 20, 24)} fill={def.url('lich-raw')} />
            <ellipse cx={spine[0][0]} cy={spine[0][1] + 0.6} rx={4} ry={2.8} fill="#080203" opacity={0.85} />
            <path d={outline} fill={def.url('dracolich-bone')} stroke="#2A1A10" strokeWidth={0.7} strokeLinejoin="round" />
            <path d={shade} fill="#2A1A10" opacity={0.42} />
            <path d={shine} fill="none" stroke="#FFF6DE" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
            <path d={marrow} stroke="#6E120E" strokeWidth={1.7} strokeLinecap="round" />
            <path d={`M${num(x - 0.6)} ${num(y + 5)}q-0.8 5 -0.2 9`} fill="none" stroke={k === 1 ? BLOOD : '#7E1712'} strokeWidth={1.2} strokeLinecap="round" />
          </g>
        )
      })}
    </g>
  )
}
