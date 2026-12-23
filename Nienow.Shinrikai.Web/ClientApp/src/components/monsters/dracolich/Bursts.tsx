import { useContext, type ReactNode } from 'react'
import { add, blob, Censored, noise, num, polar, pt, STILL, useDef, type Pt } from '../../battle/art'
import { FLAME } from '../Dragon'
import { CLOT, FIBER, MEAT } from './flesh'
import { Loop, MOVES } from './Loop'
import { vars, Wounded } from './wounded'

/*
 * O que voa do corpo uma vez só: a ferida que estoura a cada golpe e o sopro do ataque. As peças são desenhadas em volta
 * da origem e o CSS as leva em arco (--dx, --up, --dy) girando (--spin).
 */
const SHARDS: ReactNode[] = [
  <g key="meat"><path d={blob([0, 0], 5, 3.6, 1700, 0.6)} fill={MEAT} stroke="#1E0A08" strokeWidth={0.6} /><path d="M-3 -1L2.6 0.6M-2.6 1L2 1.8" stroke={FIBER} strokeWidth={0.6} /><path d="M-2.6 -1.8L1 -1.6" stroke="#F2A08A" strokeWidth={0.6} /></g>,
  <path key="splinter" d="M-6 0.6L-2 -1.4L5 -1.8L7 -0.4L2 0.8L-3 1.6Z" fill="#E4DABA" stroke="#4A4232" strokeWidth={0.5} />,
  <path key="clot" d={blob([0, 0], 3.4, 2.8, 1720, 0.5)} fill={CLOT} stroke="#7E1712" strokeWidth={0.5} />,
  <g key="hide"><path d={blob([0, 0.5], 6.4, 3, 1730, 0.7)} fill={MEAT} /><path d={blob([0, -0.4], 6.4, 2.6, 1735, 0.7)} fill="#4C5142" stroke="#14160F" strokeWidth={0.5} /></g>,
  <path key="tooth" d="M-1.6 -3C-1.4 0 -0.6 3 0.6 4.6C1.4 2 1.8 -1 1.7 -3Z" fill="#ECE4CC" stroke="#5A4A36" strokeWidth={0.5} />,
  <g key="finger"><path d="M-5 0L0 -1.4L4.6 0.8" fill="none" stroke="#14120C" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /><path d="M-5 0L0 -1.4L4.6 0.8" fill="none" stroke="#8A8C6C" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" /></g>,
]

const Flung = ({ name, d, dx, up, dy, spin, children }: { name: string; d: number; dx: number; up: number; dy: number; spin: number; children: ReactNode }) => (
  <g className={name} style={vars({ '--d': d, '--dx': `${num(dx)}px`, '--up': `${num(-up)}px`, '--dy': `${num(dy)}px`, '--spin': `${num(spin)}deg` })}>{children}</g>
)

// Fios de sangue lançados de um golpe só, dentro de um leque em volta de aim: cada um é fino onde sai e termina numa gota,
// comprido e delgado ou curto e gordo; entre eles, os pingos miúdos que voam mais longe.
const spatter = (aim: number, reach: number, seed: number, n: number) => {
  const streaks = Array.from({ length: n }, (_, i) => {
    const deg = aim + (noise(seed + i) + noise(seed + i + 40) - 1) * 105
    const len = reach * (0.22 + 0.78 * noise(seed + i + 80) ** 1.7)
    const w = 0.35 + 1.1 * noise(seed + i + 120) * (1.25 - len / reach)
    const [tail, head] = [polar(len * (0.3 + noise(seed + i + 160) * 0.3), deg), polar(len, deg + (noise(seed + i + 200) - 0.5) * 9)]
    const side = (k: number) => add(head, polar(w * k, deg + 90))
    return `M${pt(tail)}Q${pt(add(polar(len * 0.8, deg), polar(w * 0.4, deg + 90)))} ${pt(side(1))}A${num(w)} ${num(w)} 0 1 0 ${pt(side(-1))}Q${pt(add(polar(len * 0.8, deg), polar(-w * 0.4, deg + 90)))} ${pt(tail)}Z`
  })
  const dots = Array.from({ length: n * 2 }, (_, i) => {
    const p = polar(reach * (0.35 + noise(seed + i + 240) * 0.95), aim + (noise(seed + i + 280) - 0.5) * 190)
    const r = 0.3 + noise(seed + i + 320) ** 3 * 1.1
    return `M${num(p[0] - r)} ${num(p[1])}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0Z`
  })
  return streaks.join('') + dots.join('')
}

// Filetes que escorrem da ferida: em ponta onde nascem e com a gota no fim.
const trickles = (seed: number) => [-5, -1.6, 2.2, 5.4].map((x, i) => {
  const [len, w, bend] = [14 + noise(seed + i) * 26, 0.6 + noise(seed + i + 9) * 0.8, (noise(seed + i + 19) - 0.5) * 4]
  return `M${num(x)} 0C${num(x - w * 0.3)} ${num(len * 0.4)} ${num(x + bend - w * 0.4)} ${num(len * 0.7)} ${num(x + bend - w)} ${num(len)}A${num(w)} ${num(w)} 0 1 0 ${num(x + bend + w)} ${num(len)}C${num(x + bend + w * 0.4)} ${num(len * 0.7)} ${num(x + w * 0.3)} ${num(len * 0.4)} ${num(x)} 0Z`
}).join('')

/**
 * Ferida que estoura em at: a névoa fina, o sangue que sai em leque para um lado só, o que escorre da ferida e os pedaços de
 * carne, pele e osso; big é a da derrota e a da decapitação, delay (s) a espera.
 */
export function HitBurst({ at, seed, big, delay = 0 }: { at: Pt; seed: number; big?: boolean; delay?: number }) {
  const def = useDef()
  if (useContext(Censored) || STILL) return null
  const aim = -90 + (noise(seed) - 0.5) * 80
  const late = { animationDelay: `${delay}s` }
  return (
    <g transform={`translate(${num(at[0])} ${num(at[1])}) scale(${big ? 1.8 : 1.25})`}>
      <ellipse className="lich-mist" style={late} cx={num(Math.cos((aim * Math.PI) / 180) * 8)} cy={num(Math.sin((aim * Math.PI) / 180) * 8)} rx={22} ry={17} fill={def.url('lich-mist')} />
      <g className="lich-gout" style={late}><path d={trickles(seed + 7)} fill="#6E120E" /></g>
      <path className="lich-spatter" style={late} d={spatter(aim, 46, seed + 11, 22)} fill="#4A0B0A" />
      <path className="lich-spatter fast" style={late} d={spatter(aim, 34, seed + 71, 20)} fill="#8E1A14" />
      <path className="lich-spatter fast" style={late} d={spatter(aim, 22, seed + 131, 10)} fill="#C23A2A" />
      {Array.from({ length: 14 }, (_, i) => {
        const a = ((aim + (noise(seed + i + 1) - 0.5) * 150) * Math.PI) / 180
        const r = 16 + noise(seed + i + 21) * 34
        const size = 0.5 + noise(seed + i + 101) ** 2 * 1.5
        return (
          <Flung key={i} name="lich-fling" d={delay + noise(seed + i + 41) * 0.08} dx={Math.cos(a) * r} up={10 - Math.sin(a) * 18} dy={30 + noise(seed + i + 81) * 34} spin={0}>
            <ellipse rx={num(size * 0.8)} ry={num(size * 1.25)} fill={i % 5 === 0 ? '#3E8A34' : i % 2 ? '#7E1712' : '#5A0E0C'} />
          </Flung>
        )
      })}
      {Array.from({ length: big ? 8 : 4 }, (_, i) => (
        <Flung key={i} name="lich-fling" d={delay + noise(seed + i + 141) * 0.1} dx={Math.cos((aim * Math.PI) / 180) * 24 + (noise(seed + i + 161) - 0.5) * 60} up={16 + noise(seed + i + 181) * 24} dy={46 + noise(seed + i + 201) * 20} spin={(noise(seed + i + 221) - 0.5) * 900}><g transform="scale(0.75)">{SHARDS[(i + Math.floor(seed)) % 4]}</g></Flung>
      ))}
    </g>
  )
}

// Línguas do sopro, de trás para a frente: giro, comprimento e largura em relação às da baforada, e a força.
const TONGUES: [number, number, number, number][] = [[7, 1.15, 1.7, 0.4], [-8, 1.05, 1.5, 0.4], [0, 1.3, 1.6, 0.95]]
/**
 * Ataque: de boca escancarada, o mesmo fogo verde da baforada, muito maior, com o clarão na boca e as brasas levadas por
 * ele (nas coordenadas da cabeça). As labaredas trocam de forma sem parar; o CSS dá o crescer e o apagar.
 */
export function Blast() {
  const def = useDef()
  if (STILL) return null
  return (
    <g transform="translate(168 121)">
      <ellipse className="lich-flare" cx={-40} cy={2} rx={84} ry={50} fill={def.url('dracolich-glow')} />
      <g className="lich-blast">
        {TONGUES.map(([deg, len, wide, force], k) => (
          <g key={k} transform={`rotate(${deg}) scale(${len} ${wide})`} opacity={force}>
            {FLAME.map((frames, i) => (
              <path key={i} d={frames[k]} fill={def.url(`dragon-fire-${i}`)}>
                <animate attributeName="d" values={[...frames.slice(k), ...frames.slice(0, k), frames[k]].join(';')} dur={`${0.3 + i * 0.05 + k * 0.03}s`} repeatCount="indefinite" />
              </path>
            ))}
          </g>
        ))}
      </g>
      {Array.from({ length: 20 }, (_, i) => (
        <Flung key={i} name="lich-cinder" d={0.12 + noise(i + 1760) * 0.7} dx={-70 - noise(i + 1780) * 90} up={(noise(i + 1800) - 0.4) * 20} dy={(noise(i + 1820) - 0.55) * 90} spin={0}>
          <circle r={num(0.7 + noise(i + 1880) * 1.5)} fill={i % 3 ? '#9CF78A' : '#EAFFD8'} />
        </Flung>
      ))}
    </g>
  )
}

// Bolhas de pus na pele (centro e raio): incham, ficam pálidas, estouram e escorrem.
export function Pustules({ list }: { list: [Pt, number][] }) {
  const { s } = useContext(Wounded)
  if (useContext(Censored)) return null
  return (
    <g>
      {list.map(([[x, y], r], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <circle r={num(r * 1.5)} fill="#5E1412" opacity={0.55} />
          {s < 4 && !STILL && <Loop {...MOVES.ooze} delay={k * 1.9}><path d={`M${num(-r * 0.5)} 0C${num(-r * 0.4)} ${num(r * 1.6)} ${num(-r * 0.4)} ${num(r * 2.4)} 0 ${num(r * 3.4)}C${num(r * 0.5)} ${num(r * 2.4)} ${num(r * 0.4)} ${num(r * 1.6)} ${num(r * 0.5)} 0Z`} fill="#B9B24A" stroke="#4A4412" strokeWidth={0.4} /></Loop>}
          <Loop {...MOVES.pustule} delay={k * 1.9}>
            <circle r={r} fill="#D3C35E" stroke="#6E2A1A" strokeWidth={0.7} />
            <circle cx={num(-r * 0.3)} cy={num(-r * 0.35)} r={num(r * 0.32)} fill="#FBF6C8" />
          </Loop>
        </g>
      ))}
    </g>
  )
}
