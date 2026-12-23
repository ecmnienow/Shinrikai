import { noise, num, pt, samples, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { DAWN } from './layout'
import { Flame, FoxFire, Glow, type Near } from './ShrineKit'
import { MOONLIT, mix, RISING, STONE } from './ShrineShapes'
import { ANDON, isLit, way } from './ToriiPath'

/*
 * Escadaria de pedra por dentro dos torii: cada degrau tem o espelho na sombra, o piso no luar e a quina gasta no meio.
 * Os degraus encolhem com a distância, no mesmo ritmo dos portais. Os andon de madeira, na beira, esquentam a pedra.
 */

const COUNT = 46
// Subida de cada degrau proporcional ao tamanho do portal naquele ponto.
const RISE = samples(COUNT).reduce<number[]>((ts) => {
  const t = ts[ts.length - 1]
  return [...ts, t + way(t).h * 0.00082]
}, [-0.035])
const TOP = RISE[RISE.length - 1]
const STEPS = RISE.map((t) => Math.max(-0.05, (t + 0.035) / (TOP + 0.035) * 1.05 - 0.035))
// Ponto do degrau: v de -1 (beira esquerda) a 1, já com a inclinação do caminho.
const tread = (t: number, v: number, lift = 0): Pt => {
  const { x, y, h, slope } = way(Math.max(0, t))
  const half = h * 0.232
  return [x + v * half - (t < 0 ? t * 90 : 0), y - v * half * slope - lift - (t < 0 ? t * 112 : 0)]
}
const quad = (a: Pt, b: Pt, c: Pt, d: Pt) => `M${pt(a)}L${pt(b)}L${pt(c)}L${pt(d)}Z`
const FACES = STEPS.slice(0, -1).map((t, i) => {
  const next = STEPS[i + 1]
  const face = (tread(t, 0)[1] - tread(next, 0)[1]) * 0.6
  return {
    t,
    riser: quad(tread(t, -1), tread(t, 1), tread(t, 1, face), tread(t, -1, face)),
    top: quad(tread(t, -1, face), tread(t, 1, face), tread(next, 1), tread(next, -1)),
    // Quina: a linha acesa falha no meio, gasta pelos passos.
    nose: [[-0.98, -0.3 + noise(i) * 0.2], [0.1 + noise(i + 30) * 0.3, 0.98]].map(([a, b]) => `M${pt(tread(t, a, face))}L${pt(tread(t, b, face))}`).join(''),
    joint: [pick(i + 60, -0.7, -0.1), pick(i + 90, 0.1, 0.7)].map((v) => `M${pt(tread(t, v))}L${pt(tread(t, v, face))}`).join(''),
  }
})
type Face = (typeof FACES)[number]
const all = (key: Exclude<keyof Face, 't'>, near: (t: number) => boolean = () => true) => FACES.filter(({ t }) => near(t)).map((f) => f[key]).join('')
// Meio-fio de pedra dos dois lados, em blocos.
const CURB = [-1, 1].map((v) => {
  const side = (k: number, lift: number) => samples(24).map((u) => tread(u * 1.02 - 0.03, v * k, lift * way(u).h * 0.016))
  return { body: `M${side(1, 0).map(pt).join('L')}L${side(1.2, 1).reverse().map(pt).join('L')}Z`, lit: `M${side(v > 0 ? 1.02 : 1.2, 1).map(pt).join('L')}` }
})

const andonAt = ({ t, v }: { t: number; v: number }) => ({ at: tread(t, v), k: way(t).h / 62 })

const Andon = ({ t, v, lit }: { t: number; v: number; lit: boolean }) => {
  const { at, k } = andonAt({ t, v })
  return (
    <g transform={`translate(${pt(at)}) scale(${num(k)})`}>
      <path d="M-1 1V-9H1V1Z" fill="#1A1620" />
      <path d="M-3.4 -9H3.4L4 -20H-4Z" fill={lit ? '#FFD08A' : '#3A4058'} />
      {lit && <path d="M-1.8 -10C-2 -14 -1 -16.6 0 -18C1.2 -16.4 2 -14 1.8 -10Z" fill="#FFF4D2" />}
      <path d="M-3.8 -8.6H3.8M-4.2 -20H4.2M-3.4 -9L-4 -20M3.4 -9L4 -20M0 -9V-20M-3.7 -14.4H3.7" stroke="#17131C" strokeWidth={0.9} />
      <path d="M-5.6 -19.6L0 -24L5.6 -19.6Z" fill="#17151F" />
      <path d="M0 -24L5.6 -19.6" stroke={MOONLIT} strokeWidth={0.6} opacity={0.7} />
    </g>
  )
}

const BASE = (
  <g>
    <path d={quad(tread(-0.03, -1.3), tread(-0.03, 1.3), tread(1, 1.4), tread(1, -1.4))} fill="#0C1020" />
    <path d={all('riser')} fill="#232A40" />
    <path d={all('top', (t) => t < 0.4)} fill="#4B5674" />
    <path d={all('top', (t) => t >= 0.4)} fill="#3A4566" />
    <path d={all('joint')} stroke="#12172A" strokeWidth={0.4} />
    {CURB.map(({ body, lit }) => (
      <g key={body}>
        <path d={body} fill={STONE.dark} />
        <path d={lit} fill="none" stroke={STONE.lit} strokeWidth={0.6} strokeDasharray="4.6 0.7" opacity={0.6} />
      </g>
    ))}
  </g>
)

/** Os degraus, com o luar na quina à noite e, ao amanhecer, a luz da esquerda. */
export const Steps = ({ s }: { s: number }) => (
  <g>
    {BASE}
    <path className="inari-dawn" d={all('nose')} stroke={MOONLIT} strokeWidth={0.5} opacity={0.6 * (1 - DAWN[s])} />
    <path className="inari-dawn" d={all('top')} fill={mix(RISING, '#B08A7A', 0.4)} opacity={DAWN[s] * 0.5} />
    {ANDON.filter((a) => isLit(a.until, s)).map((a) => (
      <g key={a.t}>
        {/* A luz morre em três distâncias, só nas faces voltadas para o andon. */}
        {[0.05, 0.1, 0.16].map((d) => <path key={d} d={all('riser', (t) => Math.abs(t - a.t) < d)} fill="#F08A3A" opacity={0.2} />)}
        <path d={all('nose', (t) => Math.abs(t - a.t) < 0.09)} stroke="#FFD9A0" strokeWidth={0.6} opacity={0.8} />
      </g>
    ))}
  </g>
)

/** Andon entre os portais from e from + 1, na ordem de profundidade do túnel. */
export const Lamps = ({ s, event, from }: Near & { from: number }) => (
  <g>
    {ANDON.filter(({ t }) => Math.floor(t * 8) === from).map((a) => {
      const { at: [x, y], k } = andonAt(a)
      return (
        <g key={a.t}>
          <Andon {...a} lit={isLit(a.until, s)} />
          {isLit(a.until, s) && <><Glow at={[x, y - 13 * k]} r={26 * k + 5} /><Flame at={[x, y - 10.6 * k]} k={k * 0.8} /><FoxFire event={event} lights={[[[x, y - 11 * k], k]]} /></>}
        </g>
      )
    })}
  </g>
)
