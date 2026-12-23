import { memo, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { STILL, steadyLoops, type Pt } from '../battle/art'
import { useMuted } from '../sound'
import { Hangar, HangarHaze, TARGET } from '../scenes/Hangar'
import { Arc, Beam, Burning, Burst, Charge, Collapse, Eye, Fallen, Gale, Impact, Leak, Maw, Overload, Pulse, Reactor, restOf, Scrape, Shockwave, Steam, Tongue } from './cyber/nigoki/Effects'
import { HIP, NECK_ON, REACTOR, TAIL_ON } from './cyber/nigoki/frame'
import type { Piece } from './cyber/nigoki/kit'
import { MODULES } from './cyber/nigoki/modules'
import { Claws, Fold, Joint, Scars, Slot, Step, STEPS } from './cyber/nigoki/Rig'
import * as sound from './cyber/sounds'
import { stageOf, type DragonEvent } from './Dragon'

/** Do degrau RED em diante o olho troca o azul pelo vermelho; no FAILING a energia pisca. */
const RED = 15
const FAILING = 17
/** Peças que um golpe derruba de uma vez para a postura ceder inteira. */
const HEAVY = 24
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.floor(((max - hp) * STEPS) / max + 1e-9)) : STEPS)

/** Os três ataques se revezam: a baforada de plasma, o golpe de chão com as patas e o vendaval das asas. */
const ATTACKS = ['plasma', 'slam', 'gale'] as const
type Attack = (typeof ATTACKS)[number]
const attackOf = (event: DragonEvent | null): Attack | null => (event?.kind === 'attack' ? ATTACKS[event.id % ATTACKS.length] : null)

// A figura fica na escala da referência (466 x 444) e entra no hangar com os pés na plataforma.
const SCALE = 0.735
const OFFSET: Pt = [118, -3]
const place = `translate(${OFFSET.join(' ')}) scale(${SCALE})`
const panOf = (x: number) => sound.panOf(OFFSET[0] + x * SCALE)

/** Brasas do golpe que levou do degrau lo ao n e, enquanto está de pé, as falhas nas seis últimas peças que caíram. */
const scarsOf = (lo: number, n: number) => {
  // O espinho quebrado não vaza: o centro dele ficou no ar.
  const leaking = n === STEPS ? [] : piled(n).filter((p) => !p.hinge).slice(-6)
  return new Map<Piece, ReactNode>([
    ...leaking.map((p, i) => [p, <Leak piece={p} i={i} n={n} />] as const), ...lostBetween(lo, n).filter((p) => p.burns).map((p) => [p, <Burning piece={p} />] as const),
  ])
}

const Body = memo(function Body({ n, lo }: { n: number; lo: number }) {
  const live = n < STEPS
  return (
    <Step.Provider value={n}><Scars.Provider value={scarsOf(lo, n)}>
      <g className="nigo-body"><Fold of={['hip']}>
        <Slot name="farHind" />
        <Fold of={['farThigh', 'farShin', 'farFoot']}><Claws of={['clawH', 'middleH', 'innerH']} /></Fold>
        <Fold of={['haunch', 'shank']}><Slot name="shank" /></Fold>
        <Joint name="torso">
          <Fold of={['farArm']}>
            <Joint name="far">
              <Slot name="far" />
              <Fold of={['farPaw']}><Claws of={['clawF1', 'clawF2', 'clawF3', 'clawF0']} /></Fold>
            </Joint>
          </Fold>
          <Slot name="torso" layer="inner" />
          <Slot name="girdle" />
          <Neck layer="inner" />
          <Neck layer="outer"><Head n={n} /></Neck>
          <Slot name="torso" layer="outer" />
          <Pulse c={[340, 214]} r={24} k={1} />
          <Pulse c={[366, 200]} r={26} k={2} />
        </Joint>
        <Slot name="rump" />
        <Tail layer="inner" />
        <Tail layer="outer"><Scrape c={[250, 400]} className="nigo-lash" /></Tail>
        <Slot name="haunch" />
        <Reactor c={HIP} r={11.5} />
        <Joint name="torso">
          <Wing />
          <Slot name="shoulder" />
          <Reactor c={REACTOR} r={19.5} />
          <Pulse c={REACTOR} r={44} k={0} />
          <Slot name="block" />
          <Fold of={['nearArm']}>
            <Joint name="near">
              <Slot name="near" />
              <Fold of={['nearPaw']}><Claws of={['clawN0', 'clawN1', 'clawN2', 'clawN3']} /></Fold>
              <Scrape c={[366, 428]} className="nigo-tap" />
            </Joint>
          </Fold>
          <Slot name="elbow" />
        </Joint>
        {!live && <Overload />}
      </Fold></g>
    </Scars.Provider></Step.Provider>
  )
})

type Chain = { layer: 'inner' | 'outer'; i?: number; children?: ReactNode }
/** Pescoço: cada vértebra dobra sobre a de baixo e leva a de cima, até a cabeça. As camadas são duas cadeias iguais, para a
 * carcaça de uma vértebra nunca tampar a chapa da vizinha. */
function Neck({ layer, i = 0, children }: Chain) {
  if (i === NECK_ON.length) return children
  return (
    <Joint name={`neck${i}`}>
      <Slot name={`neck${i}`} layer={layer} />
      {layer === 'outer' && <Pulse c={NECK_ON[i](0.7, 0.62)} r={24 - i * 1.4} k={3 + i * 0.8} />}
      <Neck layer={layer} i={i + 1}>{children}</Neck>
    </Joint>
  )
}

function Head({ n }: { n: number }) {
  const live = n < STEPS
  return (
    <Joint name="head">
      <Slot name="palate" />
      <Joint name="gullet"><Maw /></Joint>
      <Beam />
      <Joint name="jaw"><Slot name="floor" /><Tongue /><Slot name="jaw" /></Joint>
      <Slot name="head" />
      <Eye red={n >= RED} />
      <Slot name="brow" />
      <Pulse c={[362, 74]} r={22} k={7.5} />
      {live && (
        <>
          <Steam c={[282, 100]} deg={205} className="nigo-vent" />
          <Arc a={[232, 55]} b={[276, 31]} k={0} />
          <Arc a={[270, 38]} b={[340, 27]} k={3} />
          <Steam c={[413, 45]} deg={-24} className="nigo-snort" />
        </>
      )}
      <Charge />
    </Joint>
  )
}

/** Cauda: cada vértebra leva a seguinte e a cobre com a gola. */
function Tail({ layer, i = 0, children }: Chain) {
  if (i === TAIL_ON.length) return children
  return <Joint name={`tail${i}`}><Tail layer={layer} i={i + 1}>{children}</Tail><Slot name={`tail${i}`} layer={layer} /></Joint>
}

/** Asa: os dedos de fora (1) e de dentro (3) abrem em leque; o mestre, no meio, fica por cima das emendas. */
function Wing() {
  return (
    <Joint name="wing">
      <Slot name="arm" />
      <Joint name="fan">
        <Joint name="finger1"><Slot name="web1" /></Joint>
        <Slot name="web2" />
        <Joint name="finger3"><Slot name="web3" /></Joint>
        <Joint name="finger1"><Slot name="finger1" /></Joint>
        <Fold of={['finger2']}><Slot name="finger2" /></Fold>
        <Joint name="finger3"><Slot name="finger3" /></Joint>
        <Joint name="fin"><Slot name="fin" /></Joint>
        <Fold of={['finger2']}><Slot name="cap" /></Fold>
      </Joint>
    </Joint>
  )
}

const lostBetween = (lo: number, hi: number) => MODULES.filter(({ from = Infinity }) => from > lo && from <= hi)
/** Só fica na frente do corpo a peça que parou longe das garras da frente. */
const aside = (piece: Piece) => Math.abs(piece.c[0] + restOf(piece).dx - 310) > 80
const piled = (n: number) => lostBetween(0, n).filter((p) => !p.burns).sort((a, b) => a.from! - b.from!)
/** Peças já no chão, as últimas por cima; redesenhadas só quando cai mais uma. */
const Pile = memo(function Pile({ n, front }: { n: number; front: boolean }) {
  return <g className="nigo-pile">{piled(n).filter((p) => aside(p) === front).map((p) => <Fallen key={p.id} piece={p} />)}</g>
})

/**
 * Dragão cibernético II (弐号機): sentado sobre as patas de trás, de peito erguido, rugindo com a asa armada. O corpo é
 * todo em módulos (cyber/nigoki/modules.ts), em quatro camadas: a armadura, a subarmadura, os sistemas e os ossos. Cada
 * um pende da sua junta (Rig) e cai sozinho; com menos pontos de vida que degraus, um golpe pula degraus e os módulos
 * deles caem juntos.
 */
export function CyberDragonII({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const n = stepOf(hp, max)
  const s = stageOf(hp, max)
  // Degrau antes do último golpe: as peças entre ele e o atual são as que caem agora.
  const [drop, setDrop] = useState({ n, lo: n })
  if (drop.n !== n) setDrop({ n, lo: Math.min(drop.n, n) })
  const root = useRef<SVGSVGElement>(null)
  const attack = attackOf(event)
  useSound(root, n, s, event)

  const fresh = lostBetween(drop.lo, n)
  const falling = fresh.filter((p) => !p.burns)
  // Na derrota, soltam-se antes de os joelhos cederem: depois ficariam no ar, onde o corpo já não está.
  const late = (piece: Piece) => (n === STEPS ? 0.3 : 0) + (fresh.indexOf(piece) % 4) * 0.07
  // Golpe que arranca muita coisa derruba a postura; os leves alternam entre a cabeça que chicoteia e o corpo que se encolhe.
  const hurt = event?.kind === 'hit' && (fresh.length > HEAVY ? 'heavy' : event.id % 2 ? 'snap' : 'duck')
  const classes = ['nigo', `s${s}`, event?.kind, attack, hurt, event === null && n === 0 && 'intro', n === STEPS && 'dead', n >= FAILING && 'failing'].filter(Boolean).join(' ')
  return (
    <svg ref={root} className={classes} viewBox="0 0 680 330" role="img" aria-label={`Dragão cibernético II com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="nigo-halo"><stop offset="0" stopColor="#5CC4FF" stopOpacity=".7" /><stop offset=".45" stopColor="#1F7DFF" stopOpacity=".28" /><stop offset="1" stopColor="#1F7DFF" stopOpacity="0" /></radialGradient>
        <radialGradient id="nigo-red"><stop offset="0" stopColor="#FF7A4A" stopOpacity=".8" /><stop offset=".45" stopColor="#FF2A1A" stopOpacity=".32" /><stop offset="1" stopColor="#FF2A1A" stopOpacity="0" /></radialGradient>
        <linearGradient id="nigo-gun" x2=".35" y2="1"><stop offset="0" stopColor="#4F4B57" /><stop offset=".55" stopColor="#34313B" /><stop offset="1" stopColor="#211F26" /></linearGradient>
        <linearGradient id="nigo-slab" x2=".35" y2="1"><stop offset="0" stopColor="#645F6B" /><stop offset="1" stopColor="#3B3842" /></linearGradient>
        <radialGradient id="nigo-core"><stop offset="0" stopColor="#6FD3FF" /><stop offset=".5" stopColor="#1C86F2" /><stop offset="1" stopColor="#0F49B4" /></radialGradient>
        <radialGradient id="nigo-soot"><stop offset="0" stopColor="#23272E" stopOpacity=".75" /><stop offset="1" stopColor="#23272E" stopOpacity="0" /></radialGradient>
        <radialGradient id="nigo-dustfill"><stop offset="0" stopColor="#C6D0D8" stopOpacity=".8" /><stop offset="1" stopColor="#C6D0D8" stopOpacity="0" /></radialGradient>
        {/* Chapas (cyber/nigoki/ink.ts): do alto aceso para a base na sombra. */}
        <linearGradient id="nigo-face" x2=".35" y2="1"><stop offset="0" stopColor="#DDD8E1" /><stop offset=".5" stopColor="#AAA3AE" /><stop offset="1" stopColor="#857E8A" /></linearGradient>
        <linearGradient id="nigo-panel" x2=".35" y2="1"><stop offset="0" stopColor="#BDB6C1" /><stop offset="1" stopColor="#8D8692" /></linearGradient>
        <linearGradient id="nigo-mid" x2=".35" y2="1"><stop offset="0" stopColor="#7C7682" /><stop offset="1" stopColor="#4B4752" /></linearGradient>
        <linearGradient id="nigo-bone" x2=".35" y2="1"><stop offset="0" stopColor="#F2EFF5" /><stop offset="1" stopColor="#918B97" /></linearGradient>
        <linearGradient id="nigo-azure" x2=".35" y2="1"><stop offset="0" stopColor="#A5E6FF" /><stop offset=".5" stopColor="#4FB2FF" /><stop offset="1" stopColor="#2573E4" /></linearGradient>
      </defs>
      <Hangar s={s} />
      <g key={`${n}-${event?.id}`} ref={steadyLoops} className="nigo-stage">
        <ellipse className="nigo-shadow" cx="300" cy="311" rx="190" ry="15" fill="#0B0F15" opacity=".5" />
        {attack === 'slam' && !STILL && <Shockwave />}
        <g transform={place}>
          <Pile n={drop.lo} front={false} />
          <Body n={n} lo={drop.lo} />
          <Pile n={drop.lo} front />
          {falling.map((p) => <Fallen key={p.id} piece={p} late={late(p)} n={n} />)}
          {fresh.filter((_, i) => i % 3 === 0).map((p) => <Burst key={p.id} piece={p} late={late(p)} n={n} />)}
        </g>
        {attack === 'plasma' && !STILL && <Impact />}
        {attack === 'gale' && !STILL && <Gale />}
        {n === STEPS && !STILL && <Collapse />}
      </g>
      <HangarHaze s={s} />
    </svg>
  )
}

// ——— Sonoplastia ———
// Instantes de cada ataque, em segundos, iguais aos do CSS: o disparo sai em 42% dos 3,2 s, as patas batem em 44% dos 2,8 s
// e a asa bate três vezes em 3,2 s. A cabeça fica à direita do quadro.
const FIRE = 1.35
const LAND = 1.23
const BEATS = [0.45, 1.2, 1.95]
const HEAD = 0.35
const TAIL = -0.5
const FEET = 0.05

const ATTACK_SOUNDS: Record<Attack, () => void> = {
  plasma() {
    sound.roar(0, HEAD)
    sound.jawShut(0.2, HEAD)
    sound.charge(FIRE - 1.3)
    sound.jaw(FIRE - 0.25, HEAD)
    sound.laser(FIRE)
    sound.explosion(FIRE + 0.12, 0.9, sound.panOf(TARGET[0]))
    sound.cool(FIRE + 1.2)
  },
  slam() {
    sound.servo(0, 0.6, true, FEET)
    sound.roar(0.25, HEAD)
    sound.servo(LAND - 0.25, 0.25, false, FEET)
    sound.stomp(LAND, 1.6, FEET)
    sound.stomp(LAND + 0.06, 1.3, 0.2)
    sound.explosion(LAND, 0.7, FEET, 0.2)
  },
  gale() {
    sound.roar(0, HEAD)
    BEATS.forEach((t) => sound.wing(t, 1, -0.2))
    sound.jawShut(2.7, HEAD)
  },
}

// Sons dos gestos, em segundos do ciclo de 18 s (nigo-gest, no CSS): bufar, esticar e sacudir a asa, eriçar os espinhos,
// chicotear a cauda, abrir e fechar a boca, tamborilar as garras e o rosnado com a energia subindo pela garganta.
const CYCLE = 18
const GESTURES: [number, () => void][] = [
  // Boca: fecha, reabre, morde o ar duas vezes, fecha de novo e abre no rosnado.
  [0.4, () => sound.jawShut(0, HEAD)], [3.3, () => sound.jaw(0, HEAD)], [8.2, () => sound.jawShut(0, HEAD)], [8.65, () => sound.jawShut(0, HEAD)], [9.05, () => sound.jaw(0, HEAD)], [11.55, () => sound.jawShut(0, HEAD)], [14.8, () => sound.jaw(0, HEAD)],
  [0.7, () => sound.servo(0, 0.7, true, HEAD)], [2.75, () => sound.snort(0, HEAD)],
  [3.7, () => sound.servo(0, 0.9, true, -0.3)], [5.2, () => sound.wing(0, 0.35, -0.3)], [5.6, () => sound.wing(0, 0.3, -0.3)],
  ...Array.from({ length: 8 }, (_, i): [number, () => void] => [6.6 + i * 0.2, () => sound.tick(0, HEAD - i * 0.11)]),
  [9.2, () => sound.servo(0, 0.5, true, TAIL)], [10.3, () => { sound.wing(0, 0.3, TAIL); sound.land(0.12, TAIL, 0.7) }],
  ...[0, 1, 2, 3, 7, 8, 9, 10].map((k): [number, () => void] => [12.25 + k * 0.13, () => sound.tick(0, FEET + 0.1)]),
  [15.3, () => sound.growl(0, HEAD)],
]

/** Sons do golpe, dos ataques, das falhas e dos gestos, dos curtos que se repetem (nigo-spark) e, por baixo, a turbina e a sirene. */
function useSound(root: RefObject<SVGSVGElement | null>, n: number, s: number, event: DragonEvent | null) {
  const muted = useMuted()
  const heard = useRef({ n, event: event?.id })
  const busyUntil = useRef(0)
  useEffect(() => {
    const was = heard.current
    heard.current = { n, event: event?.id }
    const attack = attackOf(event)
    if (event != null && event.id !== was.event) {
      busyUntil.current = performance.now() + (attack ? 3400 : 900)
      if (attack === null) sound.clang()
      else if (n < STEPS) ATTACK_SOUNDS[attack]()
    }
    if (n <= was.n) return
    if (n >= FAILING && was.n < FAILING) sound.short()
    if (n === STEPS) {
      sound.short()
      sound.shutdown(0.3)
      sound.groan(0.5, HEAD)
      sound.crash(1.2)
      sound.wing(1, 0.7, -0.3)
      sound.stomp(1.95, 1, HEAD)
    }
    root.current?.querySelectorAll<SVGGElement>('.nigo-drop.fresh').forEach((piece, i) => {
      // Um golpe solta muitas peças: soam só as primeiras, para não virar chiado.
      if (i >= 8) return
      const [dur, delay] = ['--dur', '--delay'].map((v) => parseFloat(piece.style.getPropertyValue(v)))
      const pan = panOf(Number(piece.dataset.x))
      if (i < 2) sound.blast(delay, pan)
      sound.land(delay + dur * 0.92, pan, Math.min(2.5, Number(piece.dataset.w) / 7), false, dur * 0.4)
    })
  }, [root, n, event])

  useEffect(() => {
    const el = root.current
    if (el == null) return
    const zap = (e: AnimationEvent) => e.animationName === 'nigo-spark' && sound.zap(0, panOf(Number((e.target as SVGGElement).dataset.x)))
    el.addEventListener('animationiteration', zap)
    return () => el.removeEventListener('animationiteration', zap)
  }, [root])

  const running = n < STEPS
  // Os gestos andam presos ao início da linha do tempo (steadyLoops): o instante do ciclo sai dela.
  useEffect(() => {
    if (muted || !running || STILL) return
    let last = NaN
    const id = setInterval(() => {
      const now = (Number(document.timeline.currentTime) / 1000) % CYCLE
      if (!document.hidden && performance.now() > busyUntil.current && now > last && now - last < 1) GESTURES.forEach(([t, play]) => t > last && t <= now && play())
      last = now
    }, 60)
    return () => clearInterval(id)
  }, [muted, running])

  const turbine = useRef<ReturnType<typeof sound.turbine>>(null)
  useEffect(() => {
    if (muted || !running) return
    sound.warmUp()
    const layer = sound.turbine()
    turbine.current = layer
    return () => layer?.stop(2.5)
  }, [muted, running])
  useEffect(() => turbine.current?.set(n, running), [muted, running, n])

  const alarm = s > 0 && s < 4
  const siren = useRef<ReturnType<typeof sound.siren>>(null)
  useEffect(() => {
    if (muted || !alarm) return
    const layer = sound.siren()
    siren.current = layer
    return () => layer?.stop(1.5)
  }, [muted, alarm])
  useEffect(() => siren.current?.set([0, 0.015, 0.03, 0.045][s] ?? 0), [muted, alarm, s])
}
