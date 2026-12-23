import { useContext, useEffect, useRef, type ReactNode } from 'react'
import { add, angleOf, at, dist, noise, num, polar, pt, samples, STILL, type Pt } from '../../../battle/art'
import { LASER_LOOP, MOUTH_SHOTS as SHOTS, timeline, type Shot } from '../../../scenes/Keihin'
import { ClockContext, NAPE, NECK_ROOT, SETTLE, type Agenda, type Poise as PoiseProps } from '../../Dragon'
import type { Piece } from '../../parts/Mech'
import { collar, LINKS, MIDDLES, NECK_LINE } from './armor/neck'
import { FIT, THROAT } from './armor/volume'
import { OVERHEAD } from './turn'
import { TWIST, useTurning } from './turning'

/*
 * Laser da boca do dragão cibernético III. O pescoço é uma corrente de seis elos, um por vértebra, com a cabeça na ponta:
 * em cada tiro de Keihin (MOUTH_SHOTS) ele se volta para o alvo, abre a boca, carrega, dispara e volta. A curva do pescoço
 * é SMIL, no laço dos alvos (LASER_LOOP, desde 0 no relógio do documento), para a boca, o raio e a explosão baterem no mesmo
 * quadro; o giro da cabeça para os lados (yawKeys) segue o mesmo relógio, em turning.ts.
 */

// ——— Linhas do tempo ———

/** Instante no laço, valor e, se não for a suave, a curva até ele (cubic-bezier). */
type Key = [number, number, number[]?]
const SMOOTH = [0.4, 0, 0.2, 1]
const SNAP = [0, 0.7, 0.3, 1]
const EASE = [0.42, 0, 0.58, 1]
const TURN = [0.42, 0.05, 0.5, 0.98]
const looped = (keys: Key[]): Key[] => [[0, 0], ...keys.slice().sort((a, b) => a[0] - b[0]), [LASER_LOOP, 0]]
const smil = (keys: Key[], write: (v: number) => string) => ({
  values: keys.map(([, v]) => write(v)).join(';'),
  keyTimes: keys.map(([t]) => (t / LASER_LOOP).toFixed(6)).join(';'),
  keySplines: keys.slice(1).map(([, , ease = SMOOTH]) => ease.join(' ')).join(';'),
  calcMode: 'spline',
  dur: `${LASER_LOOP}s`,
  begin: '0s',
  repeatCount: 'indefinite',
})
const bezier = (u: number, a: number, b: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3
/** Valor da linha do tempo no instante t do documento. */
const valueAt = (keys: Key[], t: number) => {
  const now = t % LASER_LOOP
  const i = Math.max(1, keys.findIndex(([k]) => k >= now))
  const [[t0, v0], [t1, v1, [x1, y1, x2, y2] = SMOOTH]] = [keys[i - 1], keys[i]]
  const x = t1 > t0 ? (now - t0) / (t1 - t0) : 1
  let [lo, hi] = [0, 1]
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2
    if (bezier(mid, x1, x2) < x) lo = mid
    else hi = mid
  }
  return v0 + (v1 - v0) * bezier(lo, y1, y2)
}

/** Gira os filhos em volta de pivot pela linha do tempo; quando ela muda (faixa nova, desarmado), vai até a nova sem saltar. */
function Turn({ keys, pivot, children }: { keys: Key[]; pivot: Pt; children?: ReactNode }) {
  const { now } = useContext(ClockContext)
  const turn = (deg: number) => `${deg.toFixed(2)} ${pt(pivot)}`
  const loop = smil(keys, turn)
  const last = useRef<{ keys: Key[]; values: string; move?: { from: string; to: string; at: number } }>(undefined)
  const was = last.current
  const move = was && was.values !== loop.values && !STILL ? { from: turn(valueAt(was.keys, now)), to: turn(valueAt(keys, now + SETTLE)), at: now } : was?.move
  useEffect(() => {
    last.current = { keys, values: loop.values, move }
  })
  return (
    <g transform={`rotate(${turn(0)})`}>
      {!STILL && keys.length > 2 && <animateTransform key={loop.values} attributeName="transform" type="rotate" {...loop} />}
      {move && move.from !== move.to && <animateTransform key={move.at} attributeName="transform" type="rotate" values={`${move.from};${move.to}`} begin={`${move.at.toFixed(3)}s`} dur={`${SETTLE}s`} calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />}
      {children}
    </g>
  )
}

// ——— Mira ———

/**
 * Para onde ele se volta: o giro da cabeça (0 de perfil, 90 para nós, -90 para o fundo), a curva do pescoço e a parte de cada
 * elo nela, da nuca (0) à cernelha. O navio e os helicópteros estão ao fundo: o que paira atrás dele, ele alcança pelo lado de lá,
 * de costas para nós (back). O drone está entre nós e ele, que passa de frente (near). Para cima e para baixo, o pescoço dobra
 * perto da cabeça; nas voltas, ergue-se inteiro. wide: a grossura do raio no alvo, em partes da que ele tem na boca.
 */
type Stance = { yaw: number; bend: number; share: number[]; wide: number }
const [NEAR_HEAD, WHOLE] = [[0.25, 0.23, 0.2, 0.16, 0.11, 0.05], [0.08, 0.14, 0.2, 0.22, 0.2, 0.16]]
const STANCES: Record<'up' | 'down' | 'back' | 'near', Stance> = {
  up: { yaw: -24, bend: 21, share: NEAR_HEAD, wide: 0.7 },
  down: { yaw: -26, bend: -27, share: NEAR_HEAD, wide: 0.8 },
  back: { yaw: -138, bend: 40, share: WHOLE, wide: 0.42 },
  near: { yaw: 146, bend: 44, share: WHOLE, wide: 1.8 },
}
const stanceOf = ({ to: [x, y], near }: Shot) => STANCES[near ? 'near' : x > NECK_ROOT[0] ? 'back' : y < 110 ? 'up' : 'down']
const JOINTS = LINKS.map((t) => at(NECK_LINE, t))
/** Inclinação do raio na cabeça, para sair pelo meio da boca aberta. */
const TILT = 8
const GAPE = -23

const spin = (p: Pt, deg: number, c: Pt): Pt => add(c, polar(dist(c, p), angleOf(c, p) + deg))
type Aim = Shot & Stance & { head: number }
/** Giros que põem o raio no alvo, com o pescoço já inclinado tilt graus pela faixa e o corpo no meio do balanço (bob). */
const aimAt = (shot: Shot, tilt: number, bob: number): Aim => {
  const stance = stanceOf(shot)
  const { nape, scale, from } = FIT
  const placed = (p: Pt) => add(spin(JOINTS.reduce((q, joint, i) => spin(q, stance.bend * stance.share[i], joint), p), tilt, NECK_ROOT), [-24, bob])
  const muzzle = (head: number) => placed(spin(add(nape, [(THROAT[0] - from[0]) * scale, (THROAT[1] - from[1]) * scale]), head, nape))
  // O alvo como se veria de perfil: o giro em volta da nuca o traz de volta ao lugar, e a câmera, um pouco de cima, à altura.
  const [axis] = placed(nape)
  const yaw = (stance.yaw * Math.PI) / 180
  const ahead = (axis - shot.to[0]) / Math.cos(yaw)
  const flat: Pt = [axis - ahead, shot.to[1] - ahead * Math.sin(yaw) * OVERHEAD]
  let head = 0
  for (let k = 0; k < 20; k++) head = angleOf(flat, muzzle(head)) + TILT - stance.bend - tilt
  return { ...shot, ...stance, head }
}

/**
 * Em segundos em torno do tiro: quando sai do passo, chega ao alvo, começa a volta e está de novo no passo. A baforada e o
 * balanço da cabeça calam nesse trecho.
 */
const pace = (shot: Shot) => (Math.abs(stanceOf(shot).yaw) > 90 ? { leave: -5.8, reach: -3.2, back: 1.8, home: 4.4 } : { leave: -3.5, reach: -1.9, back: 1.5, home: 3 })
const WATCHES = SHOTS.map((shot): [number, number] => [shot.at + pace(shot).leave, shot.at + pace(shot).home])
const busy = (from: number, to: number) => WATCHES.some(([a, b]) => from < b && to > a)
/** O raio fica aceso de 0 a BURN s. */
const BURN = 0.8

// O pescoço vem um pouco atrás da cabeça, passa do ponto e assenta; recua antes do tiro e leva o tranco depois dele.
const neckKeys = (aims: Aim[], link: number): Key[] => looped(aims.flatMap((aim): Key[] => {
  const { at: t, share } = aim
  const { leave, reach, back, home } = pace(aim)
  const bend = aim.bend * share[link]
  return [[t + leave + 0.3, 0], [t + reach, bend * 1.08], [t + reach + 0.4, bend], [t - 0.9, bend], [t - 0.3, bend + 3 * share[link]], [t - 0.06, bend, EASE], [t + BURN, bend], [t + 1.05, bend + 5 * share[link], SNAP], [t + back, bend * 0.94], [t + home, 0]]
}))
const headKeys = (aims: Aim[]): Key[] => aims.flatMap((aim): Key[] => {
  const { at: t, head } = aim
  const { leave, reach, back, home } = pace(aim)
  return [[t + leave, 0], [t + reach, head * 1.05], [t + reach + 0.4, head], [t - 0.9, head], [t - 0.3, head - 2], [t - 0.06, head, EASE], [t + BURN, head], [t + 1.02, head + 7, SNAP], [t + back, head * 0.92], [t + home, 0]]
})
/** Giro da cabeça para os lados: a tomada de impulso no sentido contrário, o giro, que passa do ponto e assenta, e a volta. */
const yawKeys = (aims: Aim[]): Key[] => looped(aims.flatMap((aim): Key[] => {
  const { at: t, yaw } = aim
  const { leave, reach, back, home } = pace(aim)
  const far = Math.abs(yaw) > 90
  return [[t + leave, 0], ...(far ? [[t + leave + 0.35, -7 * Math.sign(yaw)]] as Key[] : []), [t + reach - 0.1, yaw + Math.sign(yaw) * (far ? 7 : 2), TURN], [t + reach + 0.45, yaw], [t + back, yaw], [t + home - 0.4, far ? -5 * Math.sign(yaw) : 0, TURN], [t + home, 0]]
}))
/** A investida da cabeça (dragon-lunge, no shared.css), que aqui pula os tiros. */
const lungeKeys = (amp: number, cycle: number): Key[] => {
  const period = cycle * 2
  return Array.from({ length: amp > 0 ? Math.floor(LASER_LOOP / period) : 0 }, (_, k) => k * period).filter((t) => t > 0 && !busy(t, t + period * 0.55))
    .flatMap((t): Key[] => [[t, 0], [t + period * 0.2, amp * 9, EASE], [t + period * 0.32, amp * -11, EASE], [t + period * 0.42, amp * -4, EASE], [t + period * 0.55, 0, EASE]])
}

// ——— Pescoço ———

type NeckProps = PoiseProps & { stage: number; armed: boolean; armored: boolean; chin: boolean; spent: (link: number) => boolean; layers: ((p: Piece) => boolean)[]; bare: (link: number) => boolean; draw: (pick: (p: Piece, mark?: boolean) => boolean) => ReactNode }
/**
 * Pescoço e cabeça. Cada camada (crina, mecânica, chapas, soquetes) é uma corrente própria, com os mesmos giros, para uma
 * vértebra não passar por cima do espinho da vizinha; a cabeça vai na ponta de mais uma.
 */
export function Neck({ stage, head, amp, cycle, tilt, armed, armored, chin, layers, bare, spent, draw }: NeckProps) {
  const root = useRef<SVGGElement>(null)
  const aims = armed ? SHOTS.map((shot) => aimAt(shot, tilt, amp)) : []
  const turns = JOINTS.map((_, i) => neckKeys(aims, i))
  const yaws = yawKeys(aims)
  useTurning(root, { yaw: (t) => valueAt(yaws, t), tilt, armored, chin, bare, look: `${stage} ${armed}` })
  const chain = (link: (i: number) => ReactNode, tip?: ReactNode, i = JOINTS.length - 1): ReactNode => (
    <Turn keys={turns[i]} pivot={JOINTS[i]}>
      {link(i)}
      {i > 0 ? chain(link, tip, i - 1) : tip}
    </Turn>
  )
  return (
    <g ref={root}>
      {layers.map((layer, k) => <g key={k}>{chain((i) => (
        <g data-link={i} data-layer={k} data-rest={i < TWIST.length ? `${TWIST[i]} ${pt(at(NECK_LINE, MIDDLES[i]))}` : undefined}>
          {draw((p) => layer(p) && p.link === i)}
          {armed && spent(i) && k === (bare(i) ? 1 : layers.length - 1) && <Vein link={i} bare={bare(i)} />}
        </g>
      ))}</g>)}
      <g data-slot="low" />
      {draw((p) => p.link === undefined)}
      {chain(() => null, <Turn keys={looped([...headKeys(aims), ...lungeKeys(amp, cycle)])} pivot={NAPE}><g data-rest={`1 ${pt(NAPE)}`}>{head}</g></Turn>)}
      <g data-slot="high" />
    </g>
  )
}

/** Sem a escama, a carga corre por dentro: escapa pelas golas da carcaça e, caída também ela (bare), acende a mecânica. */
function Vein({ link, bare }: { link: number; bare: boolean }) {
  const d = bare ? `M${samples(4).map((u) => pt(at(NECK_LINE, LINKS[link] - 0.166 + 0.17 * u))).join('L')}` : collar(link)
  return (
    <g fill="none" strokeLinecap="round" opacity={0}>
      <Fade {...chargeAt(link)} />
      {([[9, '#1F7DFF', 0.3], [4.4, '#2F9CFF', 0.6], [1.6, '#DDF7FF', 1]] as const).map(([w, color, opacity]) => <path key={w} d={d} stroke={color} strokeWidth={w} opacity={opacity} />)}
    </g>
  )
}

/** Boca: a baforada cala enquanto ele mira, e a mandíbula abre para o tiro. */
export const AGENDA: Agenda = {
  loop: LASER_LOOP,
  lulls: WATCHES,
  // Do lado da cauda, o raio passa por onde as asas estariam: elas baixam antes da volta e só se abrem depois do tiro.
  wings: SHOTS.filter((shot) => Math.abs(stanceOf(shot).yaw) > 90).map(({ at: t }) => [t - 6.1, t + 3.6]),
  jaw: SHOTS.flatMap(({ at: t }) => [[t - 1.6, 0], [t - 1.1, GAPE * 0.8], [t - 0.1, GAPE * 0.8], [t + 0.05, GAPE], [t + BURN, GAPE], [t + 1.15, GAPE * 0.35], [t + 1.3, GAPE * 0.45], [t + 1.9, 0]]),
}

// ——— Raio ———

const flash = (keys: (t: number) => [number, number][], shots: Shot[] = SHOTS) => timeline(LASER_LOOP, '0', shots.flatMap((shot) => keys(shot.at).map(([t, v]): [number, string] => [t, num(v)])))
const Fade = (props: ReturnType<typeof flash>) => <animate attributeName="opacity" {...props} />
/** Instantes em que a carga acende, da couraça (turn 6) à nuca (0), até o tiro. */
export const chargeAt = (turn: number) => flash((t) => [[t - 0.55 - turn * 0.16, 0], [t - 0.43 - turn * 0.16, 1], [t - 0.1 - turn * 0.1, 0.5], [t, 1], [t + BURN, 0.7], [t + BURN + 0.3, 0]])

/** Camadas do raio, do clarão ao miolo: meia grossura na boca, cor e opacidade. */
const SHEATHS: [number, string, number][] = [[30, '#1F7DFF', 0.04], [25, '#1F7DFF', 0.05], [20.6, '#1F7DFF', 0.07], [16.6, '#1F7DFF', 0.1], [13, '#2F9CFF', 0.16], [9.8, '#2F9CFF', 0.3], [7.2, '#5FBDFF', 0.6], [5.2, '#A5E6FF', 1], [3.1, '#F6FEFF', 1]]
const cone = (r: number, wide: number) => `M-3 0L0 ${num(-r)}L100 ${num(-r * wide)}V${num(r * wide)}L0 ${num(r)}Z`
const RIPPLES = [[-4.4, 0.16], [4, 0.2], [0.6, 0.12]]
/**
 * A garganta acesa e os raios, um por alvo, atrás da mandíbula e das presas. Cada raio mede 100 e afina para o fundo ou engrossa
 * para nós (wide); quem o estende da boca ao alvo (data-ray) é o giro (turning.ts), porque a cabeça nunca atira de perfil.
 */
export function Beam() {
  if (STILL) return null
  return (
    <g data-solid="maw" strokeLinecap="round">
      <g data-at={pt(THROAT)} transform={`translate(${pt(THROAT)}) rotate(${-TILT})`}>
        <ellipse cx={-62} rx={74} ry={28} fill="url(#sango-flare)" opacity={0}><Fade {...flash((t) => [[t - 1.2, 0], [t - 0.1, 0.9], [t, 1], [t + BURN, 1], [t + 1.4, 0]])} /></ellipse>
      </g>
      {[...new Set(SHOTS.map(({ to }) => pt(to)))].map((to) => {
        const shots = SHOTS.filter((shot) => pt(shot.to) === to)
        const { wide } = stanceOf(shots[0])
        return (
          <g key={to} data-ray={to} opacity={0}>
            <Fade {...flash((t) => [[t - 0.02, 0], [t, 1], [t + BURN - 0.1, 1], [t + BURN + 0.08, 0]], shots)} />
            {SHEATHS.map(([r, color, opacity], k) => (
              <path key={r} d={cone(r, wide)} fill={color} opacity={opacity}>{k > 5 && <animateTransform attributeName="transform" type="scale" values={k % 2 ? '1 1;1 1.3;1 .9;1 1.15;1 1' : '1 1;1 .92;1 1.22;1 1;1 1'} dur={`${(0.05 + k * 0.012).toFixed(3)}s`} repeatCount="indefinite" />}</path>
            ))}
            {RIPPLES.map(([y, dur]) => (
              <path key={y} d={`M5 ${y}L98 ${num(y * wide)}`} fill="none" stroke="#E8FAFF" strokeWidth={num(1.7 * Math.sqrt(wide))} strokeDasharray="4 7" opacity={0.85}><animate attributeName="stroke-dashoffset" values="11;0" dur={`${dur}s`} repeatCount="indefinite" /></path>
            ))}
          </g>
        )
      })}
    </g>
  )
}

/** Boca da arma, entre as presas, no eixo do raio. */
const MUZZLE = 104
const RAYS = samples(9).slice(1).map((u, k) => ({ deg: u * 360 + noise(k + 60) * 24, len: 34 + noise(k + 70) * 26 }))
const STEAM = [[-4, 0, 5], [6, 0.14, 7], [-12, 0.26, 6], [14, 0.4, 5]]
/** Por cima da cabeça: o olho que acende, a carga que cresce entre as presas, o clarão do tiro e o vapor depois dele. */
export function Glare({ eye, red }: { eye: Pt; red: boolean }) {
  if (STILL) return null
  const grow = (keys: (t: number) => [number, number][]) => <animateTransform attributeName="transform" type="scale" {...flash(keys)} />
  return (
    <>
      <g data-solid="glare" data-deep data-at={pt(eye)} transform={`translate(${pt(eye)})`} opacity={0}>
        <Fade {...flash((t) => [[t - 3.3, 0], [t - 3.1, 1], [t - 2.7, 0.45], [t - 1.2, 0.45], [t, 1], [t + BURN, 0.8], [t + 1.6, 0]])} />
        <circle r={34} fill={`url(#sango-${red ? 'rage' : 'halo'})`} />{!red && <circle r={13} fill="url(#sango-flare)" />}
      </g>
      <g data-solid="glare" data-at={pt(add(THROAT, polar(MUZZLE, 180 - TILT)))} transform={`translate(${pt(THROAT)}) rotate(${-TILT}) translate(${-MUZZLE} 0)`}>
        {/* Riscos puxados para dentro da carga */}
        <g stroke="#A5E6FF" strokeWidth={1.6} strokeLinecap="round" opacity={0}>
          <Fade {...flash((t) => [[t - 1.15, 0], [t - 0.9, 0.9], [t - 0.12, 0.9], [t - 0.04, 0]])} />
          {RAYS.map(({ deg, len }, k) => (
            <path key={k} d={`M${pt(polar(len, deg))}L${pt(polar(9, deg))}`} strokeDasharray="7 40"><animate attributeName="stroke-dashoffset" values="0;-47" dur="0.42s" begin={`${num(-noise(k + 80) * 0.4)}s`} repeatCount="indefinite" /></path>
          ))}
        </g>
        <g transform="scale(0)">
          {grow((t) => [[t - 1.2, 0], [t - 0.9, 0.35], [t - 0.12, 1], [t - 0.03, 0.6], [t + 0.05, 2], [t + 0.2, 1.4], [t + BURN, 1.2], [t + BURN + 0.25, 0]])}
          {/* O halo cede ao raio: por cima dele, apagaria o miolo na saída */}
          <circle r={30} fill="url(#sango-flare)"><Fade {...flash((t) => [[t - 1.2, 1], [t + 0.05, 1], [t + 0.18, 0.3], [t + BURN + 0.3, 0.3]])} /></circle>
          {/* O miolo da carga, que o tiro gasta */}
          <g><Fade {...flash((t) => [[t - 1.2, 0], [t - 1.1, 1], [t, 1], [t + 0.1, 0]])} /><circle r={14} fill="url(#sango-spark)" /><circle r={7} fill="url(#sango-spark)"><animate attributeName="r" values="7;8.2;6.4;7.6;7" dur="0.13s" repeatCount="indefinite" /></circle></g>
        </g>
        {/* Clarão: a estrela do disparo */}
        <g opacity={0}>
          <Fade {...flash((t) => [[t - 0.01, 0], [t + 0.02, 1], [t + 0.12, 0.7], [t + 0.3, 0]])} />
          <path d="M-58 0L-10 -5L-13 -34L2 -8L22 -20L9 -2L24 3L9 5L8 34L-4 8L-22 20L-10 5Z" fill="#DDF7FF" />
        </g>
        {STEAM.map(([x, late, r], k) => (
          <g key={k} opacity={0}>
            <Fade {...flash((t) => [[t + BURN + late, 0], [t + BURN + late + 0.15, 0.55], [t + BURN + late + 1.3, 0]])} />
            <g transform={`translate(${x} 0)`}>{grow((t) => [[t + BURN + late, 0.4], [t + BURN + late + 1.3, 3.4]])}<circle cy={-r} r={r * 1.3} fill="url(#sango-steam)" /></g>
          </g>
        ))}
      </g>
    </>
  )
}
