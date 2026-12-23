import { memo, type CSSProperties, type ReactNode } from 'react'
import { num, useDef, type Pt } from '../../battle/art'
import { at, dab, rng, tint, type Rng } from './draw'
import { g3, H, W, type Season } from './layout'

/**
 * A luz e o ar de cada estação: o sol que entra pela esquerda; as flores do ipê na primavera; o pólen no verão; folha de
 * plátano e de parreira no outono; e, no inverno, a cerração rente ao chão e a geada que faísca antes de derreter.
 */
const secs = (duration: number, delay = 0) => ({ animationDuration: `${num(duration)}s`, animationDelay: `${num(delay)}s` })
type Drop = { x: number; dx: number; dur: number; lag: number; size: number; spin: number; k: number }
const drops = (r: Rng, n: number, [a, b]: Pt, drift: number, size: Pt, dur: Pt): Drop[] =>
  Array.from({ length: n }, (_, k) => ({ x: a + ((k + r()) / n) * (b - a), dx: drift * r(0.6, 1.4), dur: r(...dur), lag: -r(30), size: r(...size), spin: r(3, 6.5), k }))
const PETALS = drops(rng(811), 16, [250, 700], 90, [3.4, 6], [13, 20])
const FALLEN = drops(rng(823), 26, [-160, 1240], 170, [6, 12], [11, 19])
const FALL_INKS = ['#D9762A', '#EDB23C', '#B4442A', '#F2CE5A', '#8E3A26']
const IPE_INKS = ['#F8D63C', '#FFE77A', '#EDBE22']
// Folhas do outono em unidades de 10, com o pecíolo embaixo: plátano, de lobos fundos, e parreira, larga. half é a metade
// que fica na sombra da dobra.
const PLANE = {
  blade: 'M0 7C-2 6 -4 7 -6 6.4C-5.6 5 -6.6 4.2 -8 4C-6.8 2.6 -7.4 1.4 -10 0C-8.4 -0.6 -8.6 -2 -9.4 -3.6C-7 -3.2 -6 -3.6 -5 -2.6C-5.4 -4.6 -4.8 -5.6 -5.2 -8C-3.6 -7 -2.8 -7.2 -1.8 -6C-1.6 -8 -0.8 -9 0 -11C0.8 -9 1.6 -8 1.8 -6C2.8 -7.2 3.6 -7 5.2 -8C4.8 -5.6 5.4 -4.6 5 -2.6C6 -3.6 7 -3.2 9.4 -3.6C8.6 -2 8.4 -0.6 10 0C7.4 1.4 6.8 2.6 8 4C6.6 4.2 5.6 5 6 6.4C4 7 2 6 0 7Z',
  half: 'M0 7V-11C0.8 -9 1.6 -8 1.8 -6C2.8 -7.2 3.6 -7 5.2 -8C4.8 -5.6 5.4 -4.6 5 -2.6C6 -3.6 7 -3.2 9.4 -3.6C8.6 -2 8.4 -0.6 10 0C7.4 1.4 6.8 2.6 8 4C6.6 4.2 5.6 5 6 6.4C4 7 2 6 0 7Z',
  veins: 'M0 12V-8.5M0 6.5L-6.5 -1.5M0 6.5L6.5 -1.5M0 5L-4 -5.5M0 5L4 -5.5',
}
const VINE = {
  blade: 'M0 5C-2 8 -5 8.6 -7 6.5C-7.4 5 -8.6 4.6 -9 2.5C-10 1 -9.4 -0.5 -8.8 -2C-8.6 -4.2 -7 -4.4 -5.6 -4.6C-5.4 -6.6 -4 -7.4 -2.4 -7.4C-1.6 -8.8 -0.8 -9 0 -10C0.8 -9 1.6 -8.8 2.4 -7.4C4 -7.4 5.4 -6.6 5.6 -4.6C7 -4.4 8.6 -4.2 8.8 -2C9.4 -0.5 10 1 9 2.5C8.6 4.6 7.4 5 7 6.5C5 8.6 2 8 0 5Z',
  half: 'M0 5V-10C0.8 -9 1.6 -8.8 2.4 -7.4C4 -7.4 5.4 -6.6 5.6 -4.6C7 -4.4 8.6 -4.2 8.8 -2C9.4 -0.5 10 1 9 2.5C8.6 4.6 7.4 5 7 6.5C5 8.6 2 8 0 5Z',
  veins: 'M0 11V-7.5M0 5L-7 0M0 5L7 0M0 4.5L-4 -5M0 4.5L4 -5',
}
const POLLEN = Array.from({ length: 22 }, (_, k) => {
  const r = rng(900 + k * 3)
  return { p: [r(120, 1200), r(180, 640)] as Pt, dur: r(9, 17), lag: -r(16), size: r(0.9, 2) }
})
// Faíscas da geada no gramado, em três grupos que piscam fora de passo.
const SPARKS = [0, 1, 2].map((g) => {
  const r = rng(950 + g)
  return Array.from({ length: 46 }, () => {
    const z = 9.5 + r() ** 1.4 * 26
    const [x, y] = g3(r(-0.52, -0.17) * z, z)
    // Só no capim: nada na frente de quem toma chimarrão.
    if (x > 160 && x < 410 && y > 480) return ''
    return `M${at([x, y])}h.1`
  }).join('')
})
// Bancos de cerração: centro, raios, deriva e duração.
const BANKS = [[220, 372, 330, 26, 60, 44], [760, 366, 300, 20, -70, 52], [430, 426, 360, 22, 80, 60], [1060, 420, 320, 24, -60, 48]]

function Falling({ list, leaf }: { list: Drop[]; leaf: (d: Drop) => ReactNode }) {
  return (
    <g>
      {list.map((d) => (
        <g key={d.k} transform={`translate(${num(d.x)} -24)`}>
          <g className="cx-fall" style={{ '--dx': `${num(d.dx)}px`, ...secs(d.dur, d.lag) } as CSSProperties}>
            <g className="cx-swing" style={secs(d.spin * 0.6, d.lag)}><g className="cx-reel" style={secs(d.spin, d.lag)}>{leaf(d)}</g></g>
          </g>
        </g>
      ))}
    </g>
  )
}
const autumnLeaf = ({ k, size }: Drop) => {
  const { blade, half, veins } = k % 3 ? PLANE : VINE
  const ink = FALL_INKS[k % 5]
  return (
    <g transform={`scale(${num(size)}) scale(0.1)`}>
      <path d={blade} fill={ink} />
      <path d={half} fill="#4A1A10" opacity="0.28" />
      <path d={veins} fill="none" stroke={tint(ink, '#FFF0C0', 0.55)} strokeWidth="0.7" strokeLinecap="round" />
    </g>
  )
}

/** O ar da estação s. */
const Air = memo(({ s }: { s: Season }) => {
  const { url } = useDef()
  if (s === 0) return <Falling list={PETALS} leaf={(d) => <path d={dab(0, 0, d.size * 1.7, d.size * 0.8, 0.4)} fill={IPE_INKS[d.k % 3]} />} />
  if (s === 1) return <g fill="#FFF6C8">{POLLEN.map(({ p, dur, lag, size }, k) => <g key={k} transform={`translate(${at(p)})`}><circle className="cx-mote" style={secs(dur, lag)} r={num(size)} /></g>)}</g>
  const mist = (
    <g opacity={s === 3 ? 1 : 0.45}>
      {BANKS.slice(0, s === 3 ? 4 : 3).map(([x, y, rx, ry, dx, dur], k) => <ellipse key={k} className="cx-mist" style={{ '--dx': `${dx}px`, ...secs(dur, -k * 9) } as CSSProperties} cx={x} cy={y} rx={rx} ry={ry} fill={url('cx-bank')} />)}
    </g>
  )
  if (s === 2) return <>{mist}<Falling list={FALLEN} leaf={autumnLeaf} /></>
  return <>{mist}<g fill="none" stroke="#FFFFFF" strokeLinecap="round">{SPARKS.map((d, k) => <path key={k} className="cx-spark" style={secs(3.1 + k * 0.9, -k * 1.7)} d={d} strokeWidth={1.3} />)}</g></>
})

// Calor do sol, frio da sombra oposta e força dos raios, por estação.
const SUN = [['#FFF0B8', 0.2], ['#FFD98A', 0.22], ['#FFB85A', 0.36], ['#FFE6C8', 0.3]] as const
const COLD = [0.1, 0.16, 0.16, 0.24]
const RAYS = [0.6, 0.8, 1, 0.75]
// Cada raio é um feixe de polígonos encaixados, para a borda sair macia sem filtro.
const RAY_D = [[80, 26, 520, 200], [180, 40, 760, 150], [300, 30, 1010, 170]].map(([x, w, end, spread]) =>
  Array.from({ length: 6 }, (_, k) => {
    const t = k / 12
    return `M${num(x + w * t)} -10L${num(x + w * (1 - t))} -10L${num(end - 60 + (spread + 60) * (1 - t))} 730L${num(end - 60 + (spread + 60) * t)} 730Z`
  }))
const Light = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={id(`cx-warm-${s}`)} cx="0.16" cy="0.06" r="0.95">
          <stop offset="0" stopColor={SUN[s][0]} stopOpacity={SUN[s][1]} />
          <stop offset="0.7" stopColor={SUN[s][0]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id(`cx-cold-${s}`)} cx="0.2" cy="0.1" r="1.15">
          <stop offset="0.55" stopColor="#12305C" stopOpacity="0" />
          <stop offset="1" stopColor="#12305C" stopOpacity={COLD[s]} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={url(`cx-cold-${s}`)} />
      <g className="place-day">
        <rect width={W} height={H} fill={url(`cx-warm-${s}`)} />
        <g className="cx-breathe" fill={url('cx-ray')}>{RAY_D.flat().map((d, k) => <path key={k} d={d} opacity={RAYS[s] / 6} />)}</g>
      </g>
    </g>
  )
})

export function Weather({ s, prev }: { s: Season; prev: Season | null }) {
  const { id, url } = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={id('cx-ray')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF0C2" stopOpacity="0.4" />
          <stop offset="0.8" stopColor="#FFF0C2" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id('cx-bank')}>
          <stop offset="0" stopColor="#F2F5F6" stopOpacity="0.62" />
          <stop offset="0.6" stopColor="#F2F5F6" stopOpacity="0.26" />
          <stop offset="1" stopColor="#F2F5F6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('cx-vignette')} cx="0.5" cy="0.46" r="0.78">
          <stop offset="0.62" stopColor="#0A1A1C" stopOpacity="0" />
          <stop offset="1" stopColor="#0A1A1C" stopOpacity="0.44" />
        </radialGradient>
      </defs>
      {([prev, s].filter((k) => k != null) as Season[]).map((k) => <g key={k} className={k === s ? 'cx-enter' : 'cx-leave'}><Light s={k} /><Air s={k} /></g>)}
      <rect width={W} height={H} fill={url('cx-vignette')} />
    </g>
  )
}
