import type { CSSProperties } from 'react'
import { add, at, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { Shatter } from './Guests'
import { licoris, maple, ribbon, spiderlet } from './cloth'
import { HEMOLYMPH, line, pick, px } from './look'

/*
 * Ataques e golpes, que se revezam pelo id do evento. Ataques: a rede de seda que se abre no ar, a ninhada que salta da
 * manga cuspindo fogo (as aranhas de Toriyama Sekien) e o laço que corre pelo chão, como o que ela passou no pé do
 * lenhador. Golpes: o bordado que se solta em folhas e pétalas, a hemolinfa que esguicha do abdome para um lado, a teia
 * que arrebenta e chicoteia e o rosto de porcelana que solta cacos. Cada um toca uma vez (Jorogumo.css) e termina invisível; quem os remonta é a key do evento.
 */
// Ponta dos dedos da mão de cá quando ela atira a rede (CASTING, em gestures.ts), e quando isso acontece.
const HAND: Pt = [226, 144]
const CAST = 0.28

// ---- Rede de seda ----------------------------------------------------------------------------------------------------
const NET: Pt = [92, 142]
const NET_RIM = Array.from({ length: 14 }, (_, k) => add([0, 0], polar(pick(k + 3, 40, 52), k * (360 / 14) + pick(k + 20, -5, 5))))
const NET_RAYS = NET_RIM.map((p) => `M0 0L${pt(p)}`).join('')
const NET_RINGS = [0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.9, 1].map((f) => `${NET_RIM.map((p, k) => {
  const b = NET_RIM[(k + 1) % 14]
  return `${k ? 'L' : 'M'}${num(p[0] * f)} ${num(p[1] * f)}Q${num((p[0] + b[0]) * 0.46 * f)} ${num((p[1] + b[1]) * 0.46 * f)} ${num(b[0] * f)} ${num(b[1] * f)}`
}).join('')}`).join('')
// Pesos de seda nas pontas da rede, que a abrem no giro.
const NET_KNOTS = NET_RIM.map((p) => `M${pt(p)}h.01`).join('')
const LINES = [-34, -20, -7, 6, 20, 33].map((dy, k): Pt[] => [HAND, add(HAND, [-36, dy * 0.3 + pick(k, -5, 5)]), add(NET, [38, dy * 0.8]), add(NET, [6, dy])])

function SilkNet() {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round">
      <g className="joro-net-lines">
        {LINES.map((c, k) => <path key={k} d={`M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`} stroke={def.url('joro-silk')} strokeWidth={1.1 - (k % 3) * 0.25} />)}
      </g>
      <g transform={`translate(${pt(NET)})`}>
        <g className="joro-net" style={{ '--dx': px(HAND[0] - NET[0]), '--dy': px(HAND[1] - NET[1]) } as CSSProperties}>
          <path d={NET_RAYS + NET_RINGS} stroke="#F5C95A" strokeWidth={2.4} opacity={0.22} />
          <path d={NET_RINGS} stroke="#FFF4D0" strokeWidth={0.6} />
          <path d={NET_RAYS} stroke="#FFFBEA" strokeWidth={0.9} />
          <path d={NET_KNOTS} stroke="#FFFFFF" strokeWidth={3} />
        </g>
      </g>
    </g>
  )
}

// ---- Ninhada de fogo -------------------------------------------------------------------------------------------------
const CUB = spiderlet(6)
// Onde cada filhote pousa no salto, a altura do arco e o tamanho.
const LEAPS: { to: Pt; arc: number; size: number; delay: number }[] = [
  { to: [-92, 18], arc: -46, size: 1.15, delay: 0 },
  { to: [-124, -22], arc: -62, size: 0.95, delay: 0.07 },
  { to: [-66, 58], arc: -26, size: 1.3, delay: 0.13 },
  { to: [-142, 40], arc: -58, size: 0.85, delay: 0.18 },
  { to: [-108, 74], arc: -40, size: 1.05, delay: 0.24 },
]
// Labareda para a esquerda: a língua de fora, vermelha e de pontas rasgadas, e dentro dela a laranja e o miolo branco.
const FLAME = [
  { d: 'M0 -1.4C-6 -8 -13 -7 -18 -11C-18 -8 -22 -6.6 -32 -9.4C-28.6 -5.6 -33 -3 -43 -1.4C-34 0.4 -31 2.4 -37 7.6C-28 5 -23.6 6 -24 10.6C-17 6.6 -8 8.4 0 1.4Z', fill: '#C8401E', opacity: 0.75 },
  { d: 'M0 -1C-6 -5.4 -11 -4.4 -15 -7C-15.4 -4.6 -19 -4.2 -26 -5C-23 -2.4 -27 -1 -34 -0.4C-27 0.8 -24 2 -28 5C-21 3.4 -18 4 -18 6.4C-12 4.4 -6 5 0 1Z', fill: '#FF9A3C', opacity: 0.95 },
  { d: 'M0 -0.7C-5 -3 -8 -2.4 -12 -3.6C-13 -2 -16 -1.4 -21 -0.6C-16 0.4 -15 1.4 -16 2.8C-10 2 -5 2.6 0 0.7Z', fill: '#FFF3C0', opacity: 1 },
]
const SPARKS = Array.from({ length: 9 }, (_, k) => `M${num(pick(k, -40, -12))} ${num(pick(k + 12, -11, 11))}h.01`).join('')

const FireBrood = () => (
  <g transform={`translate(${pt(add(HAND, [22, 24]))})`}>
    {LEAPS.map(({ to, arc, size, delay }) => (
      <g key={delay} className="joro-leap" style={{ '--dx': px(to[0]), '--dy': px(to[1]), '--arc': px(arc), animationDelay: `${CAST + delay}s` } as CSSProperties}>
        <g transform={`scale(${size})`}>
          <g className="joro-spit" style={{ animationDelay: `${CAST + delay + 0.34}s` }}>
            {FLAME.map((f) => <path key={f.fill} d={f.d} fill={f.fill} opacity={f.opacity} transform="translate(-4 2)" />)}
            <path d={SPARKS} stroke="#FFD27A" strokeWidth={1.1} strokeLinecap="round" />
          </g>
          <g transform="rotate(68)">
            <path d={CUB.legs} fill="none" stroke="#0B0D14" strokeWidth={1.1} strokeLinejoin="round" strokeLinecap="round" />
            <path d={CUB.legs} fill="none" stroke="#C9A23A" strokeWidth={0.4} strokeDasharray="1.4 2.2" />
            <path d={CUB.body} fill="#141824" stroke="#7A89AB" strokeWidth={0.3} />
            <path d="M-1.6 -3.4Q0 -2.7 1.6 -3.4M-1.9 -1.9Q0 -1.2 1.9 -1.9M-1.5 -0.5Q0 0.1 1.5 -0.5" fill="none" stroke="#F2C531" strokeWidth={0.7} />
            <path d="M-0.7 2.2h.01M0.7 2.2h.01" stroke="#FF5A3C" strokeWidth={0.8} strokeLinecap="round" />
          </g>
        </g>
      </g>
    ))}
  </g>
)

// ---- Laço no chão ----------------------------------------------------------------------------------------------------
// Dois fios saem das patas da frente rentes ao chão, abrem uma laçada larga em volta de um pé que não se vê, o de quem está
// jogando, e ela se fecha.
const CREEP = 'M172 297C152 292 134 299 112 295M244 298C206 303 168 291 112 296'
const NOOSE = 'M112 295.6C100 287 60 284 40 290C26 295 40 303 66 303C88 303 104 300 112 295.6'
const Snare = () => (
  <g fill="none" strokeLinecap="round">
    <g className="joro-creep">
      <path d={CREEP} stroke="#FFF1C4" strokeWidth={0.8} pathLength={1} />
    </g>
    <g className="joro-noose">
      <path d={NOOSE} stroke="#F5C95A" strokeWidth={4} opacity={0.22} />
      <path d={NOOSE} stroke="#FFF1C4" strokeWidth={1.3} />
      <path d="M112 291.4Q107.6 295.6 112 300M109.4 291.8Q105 295.8 109.4 299.6" stroke="#FFFBEA" strokeWidth={1.1} />
    </g>
    {/* Fechada, o que sobrou do fio dá a volta no tornozelo e sobe. */}
    {[0, 1, 2].map((k) => (
      <g key={k} transform={`translate(${90 - k} ${num(291 - k * 8)}) rotate(${[-9, 7, -12][k]})`}>
        <path className="joro-coil" d={`M${-9 + k} 0A${9 - k} 2.8 0 1 0 ${9 - k} 0A${9 - k} 2.8 0 1 0 ${-9 + k} 0`} stroke="#FFF1C4" strokeWidth={1.2} style={{ animationDelay: `${0.42 + k * 0.07}s` }} />
      </g>
    ))}
  </g>
)

// ---- Golpes ----------------------------------------------------------------------------------------------------------
const FLYING = Array.from({ length: 11 }, (_, k) => ({ d: maple(pick(k, 2.6, 5)), tone: ['#C22A3A', '#E06A34', '#D9A03A'][k % 3], to: polar(pick(k + 20, 34, 84), -190 + k * 19 + pick(k + 40, -8, 8)), turn: pick(k + 60, -300, 300) }))
const BLOOM = licoris(9, 83)
const TORN_THREADS = Array.from({ length: 9 }, (_, k) => { const [x, y] = polar(pick(k + 5, 16, 34), k * 40); return `M0 0Q${num(x * 0.6 + pick(k, -6, 6))} ${num(y * 0.6 - 5)} ${num(x)} ${num(y)}` }).join('')
/** O bordado arrebenta no peito: folhas e pétalas de seda voam e os fios de ouro se abrem. */
const Unstitched = () => (
  <g transform="translate(346 152)">
    <path className="joro-burst" d={TORN_THREADS} fill="none" stroke="#F0C75A" strokeWidth={0.7} strokeLinecap="round" />
    {FLYING.map(({ d, tone, to, turn }, k) => (
      <path key={k} className="joro-fly" d={d} fill={tone} stroke="#F3CF7C" strokeWidth={0.3} style={{ '--dx': px(to[0]), '--dy': px(to[1] * 0.7 - 8), '--turn': `${num(turn)}deg`, animationDelay: `${(k % 4) * 0.03}s` } as CSSProperties} />
    ))}
    <g className="joro-fly" style={{ '--dx': '-46px', '--dy': '-34px', '--turn': '-120deg' } as CSSProperties}>
      <path d={BLOOM.petals} fill="#D3263F" />
      <path d={BLOOM.stamens} fill="none" stroke="#F0C75A" strokeWidth={0.4} />
    </g>
  </g>
)

// Do furo da casca saem dois jatos de verdade; o resto é respingo curto, e as gotas seguem na linha de cada jato.
const jet = (deg: number, len: number, w: number): { c: Pt[]; w: number } => ({ c: [[0, 0], polar(len * 0.34, deg), polar(len * 0.72, deg + 7), add(polar(len, deg + 13), [0, len * 0.12])], w })
const JETS = [jet(-52, 62, 2.1), jet(-24, 46, 1.5), jet(-74, 24, 0.9), jet(-39, 28, 0.8), jet(-8, 20, 0.9), jet(12, 13, 0.7)]
const DROPS = JETS.slice(0, 5).flatMap(({ c, w }, k) => {
  const [a, b] = [at(c, 0.86), at(c, 1)]
  const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  return [5, 12, 21].slice(0, k < 2 ? 3 : 1).map((d, n) => ({ p: add(b, polar(d + pick(k * 3 + n, 0, 4), deg + n * 5)), r: w * pick(k * 3 + n + 9, 0.5, 0.95), deg }))
})
/** Hemolinfa que esguicha do furo no flanco, azul, só para fora do corpo. */
const Spray = () => (
  <g transform="translate(541 193)">
    <g className="joro-spray">
      <path d={JETS.map(({ c, w }) => ribbon(c, (t) => w * (1 - 0.86 * t) * (0.8 + 0.2 * Math.min(1, t * 6)))).join('')} fill={HEMOLYMPH.base} />
      <path d={JETS.slice(0, 2).map(({ c }) => line(samples(6).map((t) => add(at(c, 0.06 + t * 0.6), [0.3, -0.5])))).join('')} fill="none" stroke={HEMOLYMPH.lit} strokeWidth={0.5} strokeLinecap="round" />
      {DROPS.map(({ p: [x, y], r, deg }, k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(r * 1.5)} ry={num(r)} fill={k % 3 ? HEMOLYMPH.base : HEMOLYMPH.lit} transform={`rotate(${num(deg)} ${num(x)} ${num(y)})`} />)}
    </g>
  </g>
)

// Fios que recuam do ponto em que a teia arrebentou, enrolando.
const LASHES: { d: string; at: Pt; turn: number }[] = [
  { at: [300, 60], turn: -52, d: 'M0 0C-16 -6 -34 4 -46 -10C-54 -20 -44 -30 -36 -24C-30 -18 -38 -12 -42 -16' },
  { at: [304, 64], turn: 40, d: 'M0 0C10 14 6 30 18 40C28 48 38 40 32 32C28 26 20 30 24 36' },
  { at: [512, 62], turn: 56, d: 'M0 0C18 -4 32 -16 46 -8C56 -2 52 12 42 10C34 8 38 -2 44 0' },
  { at: [508, 66], turn: -44, d: 'M0 0C-4 16 -18 24 -16 38C-14 50 -2 50 -2 42C-2 36 -10 36 -10 42' },
]
/** A teia arrebenta dos dois lados e o fio chicoteia. */
const Snapped = () => (
  <g fill="none" strokeLinecap="round">
    {LASHES.map(({ at: [x, y], turn, d }) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <g className="joro-lash" style={{ '--turn': `${turn}deg` } as CSSProperties}>
          <path d={d} stroke="#F5C95A" strokeWidth={2.4} opacity={0.3} />
          <path d={d} stroke="#FFF4D0" strokeWidth={0.9} />
        </g>
      </g>
    ))}
    {[[302, 62], [510, 64]].map(([x, y]) => <path key={x} className="joro-burst" d={Array.from({ length: 8 }, (_, k) => `M${pt(polar(4, k * 45))}L${pt(polar(pick(k, 9, 17), k * 45))}`).join('')} stroke="#FFFBEA" strokeWidth={0.8} transform={`translate(${x} ${y})`} />)}
  </g>
)

const ATTACKS = [SilkNet, FireBrood, Snare]
const HITS = [Unstitched, Spray, Snapped, Shatter]
const movesOf = (event: DragonEvent) => (event.kind === 'attack' ? ATTACKS : HITS)
/** Qual dos golpes o evento toca. Na isca (human) não há abdome nem teia para ferir: o golpe solta sempre o bordado e o ataque é a rede. */
export const moveOf = (event: DragonEvent | null, human: boolean) => (event == null || human ? 0 : event.id % movesOf(event).length)
export function Strike({ event, human }: { event: DragonEvent | null; human: boolean }) {
  if (event == null) return null
  const Move = movesOf(event)[moveOf(event, human)]
  return <Move />
}
