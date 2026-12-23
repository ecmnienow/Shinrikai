import { useContext, type ReactNode } from 'react'
import { at, blob, Censored, frame, noise, num, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { BLOOD, BLOOD_DARK, CLOT, curtain, FIBER, MEAT } from './flesh'
import { Loop, MOVES } from './Loop'
import { vars, Wounded } from './wounded'

/*
 * O que voa do corpo uma vez só: a ferida que estoura a cada golpe e o vômito do ataque. As peças são desenhadas em volta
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

// Mancha de respingo em volta da origem: braços compridos e curtos que terminam em gota.
const splat = (r: number, seed: number, n = 15) => {
  const P = (a: number, k: number) => `${num(r * k * Math.cos(a))} ${num(r * k * 0.8 * Math.sin(a))}`
  const arms = Array.from({ length: n }, (_, i) => {
    const [a, half] = [(i / n) * 2 * Math.PI, Math.PI / n]
    const k = 0.55 + noise(seed + i) ** 2 * 0.75
    return `Q${P(a - half * 0.2, 0.4)} ${P(a - half * 0.22, k)}A${num(r * 0.07)} ${num(r * 0.07)} 0 1 1 ${P(a + half * 0.22, k)}Q${P(a + half * 0.2, 0.4)} ${P(a + half, 0.36)}`
  })
  return `M${P(-Math.PI / n, 0.36)}${arms.join('')}Z`
}

/** Ferida que estoura em at: o respingo, a golfada que desce dele, o talho, o leque de sangue e os pedaços de carne, pele e osso; big é a da derrota, delay (s) a espera. */
export function HitBurst({ at, seed, big, delay = 0 }: { at: Pt; seed: number; big?: boolean; delay?: number }) {
  const def = useDef()
  if (useContext(Censored) || STILL) return null
  const k = big ? 2.1 : 1.4
  const deg = -60 + noise(seed) * 120
  const late = { animationDelay: `${delay}s` }
  return (
    <g transform={`translate(${num(at[0])} ${num(at[1])}) scale(${k})`}>
      <ellipse className="lich-mist" style={late} rx={26} ry={19} fill={def.url('lich-mist')} />
      <g className="lich-gout" style={late}><path d={curtain([-13, 0], [13, 1], 44, 6, seed + 7)} fill="#6E120E" stroke="#2A0505" strokeWidth={0.5} /></g>
      <path className="lich-splat" style={late} d={splat(24, seed)} fill="#8E1A14" stroke="#2A0505" strokeWidth={0.6} />
      <path className="lich-splat" style={late} d={splat(13, seed + 31)} fill="#D23A2A" />
      {!big && <g transform={`rotate(${num(deg)})`}><path className="lich-slash" style={late} d="M-20 0C-8 -3 8 -3 20 0C8 2.4 -8 2.4 -20 0Z" fill="#1E0405" stroke="#B8321F" strokeWidth={0.8} /></g>}
      {Array.from({ length: 16 }, (_, i) => {
        const a = noise(seed + i + 1) * Math.PI * 2
        const r = 18 + noise(seed + i + 21) * 30
        return (
          <Flung key={i} name="lich-fling" d={delay + noise(seed + i + 41) * 0.08} dx={Math.cos(a) * r} up={14 + noise(seed + i + 61) * 22} dy={26 + noise(seed + i + 81) * 34} spin={0}>
            <ellipse rx={num(1 + noise(seed + i + 101) * 2.2)} ry={num(0.8 + noise(seed + i + 121) * 1.4)} fill={i % 3 === 0 ? BLOOD : '#8E1A14'} stroke={i % 3 === 0 ? BLOOD_DARK : '#2A0505'} strokeWidth={0.4} />
          </Flung>
        )
      })}
      {Array.from({ length: big ? 9 : 5 }, (_, i) => (
        <Flung key={i} name="lich-fling" d={delay + noise(seed + i + 141) * 0.1} dx={(noise(seed + i + 161) - 0.5) * 84} up={18 + noise(seed + i + 181) * 26} dy={46 + noise(seed + i + 201) * 20} spin={(noise(seed + i + 221) - 0.5) * 900}>{SHARDS[(i + Math.floor(seed)) % 4]}</Flung>
      ))}
    </g>
  )
}

// Fio da golfada, da boca (0, y) até (dx, dy) em queda livre: ondula, engrossa e termina numa gota.
const gushOf = (y: number, dx: number, dy: number, w: number, seed: number) => {
  const spine: Pt[] = [[2, y], [dx * 0.45, y - 14 + noise(seed) * 6], [dx * 0.86, dy * 0.2], [dx, dy]]
  const side = (k: number) => samples(14).map((t, i): Pt => {
    const { nx, ny } = frame(spine, Math.min(0.99, Math.max(0.01, t)))
    const h = w * (0.55 + 0.5 * Math.sin(Math.PI * t)) * (0.7 + 0.6 * noise(seed + i + (k + 1) * 20)) * k
    const [x, y1] = at(spine, t)
    return [x + nx * h, y1 + ny * h]
  })
  const r = w * 0.9
  return `M${[...side(1), ...side(-1).reverse()].map(pt).join('L')}ZM${num(dx - r)} ${num(dy)}a${num(r)} ${num(r * 1.25)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r * 1.25)} 0 1 0 ${num(-r * 2)} 0Z`
}
// Os fios de trás para a frente: altura na boca, onde caem, grossura e cor.
const GUSH: [number, number, number, number, string][] = [
  [-3, -112, 78, 3.4, '#4A0B0A'], [3, -62, 96, 3.6, '#4A0B0A'], [1, -88, 104, 4.6, '#6E120E'], [-1, -100, 58, 3, '#7E1712'],
  [2, -72, 74, 4, '#4E7A2A'], [-2, -90, 88, 2.8, '#6E9A34'], [0, -54, 62, 2.6, '#8E1A14'], [-1, -80, 46, 2, '#A9C24E'],
]
/** Ataque: ele vomita bile, sangue e o que estava comendo (nas coordenadas da cabeça, a partir da boca). */
export function Vomit() {
  if (useContext(Censored) || STILL) return null
  return (
    <g transform="translate(173 121)">
      <g className="lich-gush">
        {GUSH.map(([y, dx, dy, w, fill], k) => <path key={k} d={gushOf(y, dx, dy, w, 1860 + k * 13)} fill={fill} opacity={0.94} />)}
        <path d="M0 -2C-20 -10 -44 -8 -62 6C-72 14 -80 26 -84 38M-6 2C-24 2 -40 8 -52 24" fill="none" stroke="#F0F7C6" strokeWidth={1} strokeLinecap="round" strokeDasharray="7 9 2 11" opacity={0.7} />
        {([[-30, -5, 3], [-52, 6, 3.6], [-70, 24, 3.2], [-84, 50, 3.8], [-56, 40, 2.8]] as number[][]).map(([x, y, r], k) => <path key={x} d={blob([x, y], r * 1.4, r, 1870 + k * 7, 0.6)} fill={k % 2 ? '#8E281C' : CLOT} stroke="#1E0606" strokeWidth={0.4} />)}
      </g>
      {Array.from({ length: 26 }, (_, i) => (
        <Flung key={i} name="lich-spew" d={noise(i + 1760) * 0.55} dx={-50 - noise(i + 1780) * 90} up={2 + noise(i + 1800) * 20} dy={90 + noise(i + 1820) * 120} spin={(noise(i + 1840) - 0.5) * 1000}>
          {i % 2 ? <g transform={`scale(${num(0.9 + noise(i + 1860) * 0.7)})`}>{SHARDS[(i >> 1) % 6]}</g> : <circle r={num(1.4 + noise(i + 1880) * 2.8)} fill={i % 4 ? '#7E1712' : '#6E9A34'} />}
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
