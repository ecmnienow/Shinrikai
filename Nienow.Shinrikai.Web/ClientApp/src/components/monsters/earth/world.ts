import { noise } from '../../battle/art'
import { overhead } from '../../scenes/cavern/breach'
import { SCARE } from '../../scenes/cavern/detail/drift'
import type { Layer } from '../../scenes/cavern/layers'
import { brokenAt, DOOMED, DROPPING, FIRST_SPIKE, FRACTURES, GRAVITY, loosening, ROOT, SPIKES, STEPS } from './damage'
import { createGait, type Limb } from './gait'
import type { Drawn } from './load'
import { ATTACKS, BURST, CAVE_IN, corner, FALL, fall, gore, hurt, REST, rise, RISE, roar, stomp, TREAD, type Act } from './motion'
import { pose, type Pose } from './rig'
import { clamp, lerp, smooth, TAU, through, type Affine } from './space'

/*
 * O que acontece no palco do dragão da terra, em passos fixos no relógio do svg: a marcha, os ataques, as placas que se soltam, a
 * poeira e as pedras. Tudo sai do histórico de notícias (tell): se o relógio volta, o mundo recomeça e o refaz igual.
 */
const NEVER = -1e6
const STEP = 1 / 60
/** Depois de muito tempo escondida, a aba refaz só o fim. */
const LONGEST = 40
/** Quanto ele desce para ficar enterrado, só com o dorso, os chifres e os ganchos de fora. */
export const DEPTH = 395
/** Quanto dessa fundura ele vence ao acordar, com o primeiro golpe: a cabeça sai do monte. */
const STIR = 0.2
/** Boca e queixo, no desenho. */
const MOUTH: [number, number] = [985, 392]
const CHIN: [number, number] = [985, 420]

export interface Fate { degree: number; lure: boolean; cornered: boolean; dead: boolean }
export interface News { at: number; fate: Fate; event?: 'hit' | 'attack'; strike: number }

/** Uma figura que voa: cada parte é uma peça do dragão (inteira ou o caco de uma fratura) ou uma pedra da caverna. */
interface Part { piece?: number; shard?: string; layer?: Layer; matrix: Affine }
export interface Chunk {
  parts: Part[]
  /** Em torno de que ponto ela gira, e onde ele está agora. */
  cx: number
  cy: number
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  spin: number
  /** Linha do chão em que para, o giro em que deita e quanto achata ao deitar. */
  ground: number
  lie: number
  flat: number
  rest: number | null
  bounced: boolean
  far: boolean
}
interface Puff { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; thick: number }
interface Pebble { x: number; y: number; vx: number; vy: number; r: number; age: number; blood: boolean }

interface Blow { at: number; move: (typeof ATTACKS)[number] }
const state = () => ({
  t: 0,
  told: 0,
  gait: createGait(),
  air: 0,
  dist: 0,
  seed: 1,
  fate: null as Fate | null,
  attack: null as Blow | null,
  /** Ataque interrompido por outro, e quando: ele se desfaz aos poucos. */
  cut: null as (Blow & { off: number }) | null,
  hit: NEVER,
  rose: NEVER,
  dead: null as number | null,
  /** Quando a cura o levantou, e de que instante da queda. */
  raised: { at: NEVER, from: 0 },
  /** Atrasado de propósito: o primeiro rosnado vem aos seis segundos, não ao montar. */
  growl: -9,
  /** De 0 a 1, sempre aos poucos: quanto está enterrado e acordado, a dor, o acuado e a brecha
      (scenes/cavern/breach.ts). */
  under: 0,
  woke: 0,
  pain: 0,
  fury: 0,
  open: 0,
  /** Peças que faltam e desde quando; as que voltaram com a cura e desde quando. */
  broken: new Map<string, number>(),
  mended: new Map<string, number>(),
  /** Quando cada estalactite caiu, ou vai cair. */
  spikes: SPIKES.map(() => null as number | null),
  /** Onde o teto desabou nas quedas, contando o que ele já andou, e desde quando. */
  gaps: [] as { x: number; at: number }[],
  chunks: [] as Chunk[],
  puffs: [] as Puff[],
  pebbles: [] as Pebble[],
  shocks: [] as { at: number; size: number }[],
  /** O último abalo forte, que espanta os morcegos. */
  startled: NEVER,
  later: [] as { at: number; run: () => void }[],
})
interface View { act: Act; pose: Pose; bury: number; mound: number }

/** O teto começa a ceder no quarto golpe. */
const openOf = ({ degree }: Fate) => clamp((degree - 3) / (STEPS - 3))
/** Instantes que a partitura toca: o pouso de cada pata, a expiração, o rosnado e a revoada dos morcegos. */
export type Mark = Limb | 'breath' | 'growl' | 'bats'

export function createWorld(pieces: Drawn[], announce: (mark: Mark, at: number) => void) {
  let s = state()
  const news: News[] = []
  const indexOf = new Map(pieces.map((p, i) => [p.key, i]))
  const rand = () => noise(s.seed++ * 1.618)
  const between = (a: number, b: number) => lerp(a, b, rand())
  const after = (wait: number, run: () => void) => s.later.push({ at: s.t + wait, run })

  const bury = () => DEPTH * smooth(0, 1, s.under) * (1 - STIR * smooth(0, 1, s.woke))
  /** Soma um ataque à pose, com o peso que ele ainda tem. */
  function blow({ at, move }: Blow, now: number, weight: number, act: Act) {
    const own: Act = { ...REST, chest: [0, 0] }
    ;({ stomp, roar, gore })[move.name](now - at, own)
    act.chest[0] += own.chest[0] * weight
    act.chest[1] += own.chest[1] * weight
    for (const key of ['pitch', 'neck', 'droop', 'head', 'jaw', 'tail', 'wing', 'knock'] as const) act[key] += own[key] * weight
    if (own.hoof && own.hoof.k * weight > (act.hoof?.k ?? 0)) act.hoof = { ...own.hoof, k: own.hoof.k * weight }
  }
  const striking = () => s.attack !== null && s.t - s.attack.at < s.attack.move.lasts
  /** Encerra o ataque em curso, que se desfaz aos poucos. */
  function halt() {
    if (striking()) s.cut = { ...s.attack!, off: s.t }
    s.attack = null
  }
  /** Curado da queda, levanta-se por ela ao contrário: em que instante dela ainda está. */
  const lying = () => s.raised.from * (1 - smooth(0, 1.6, s.t - s.raised.at))
  function actOf(): Act {
    const act: Act = { ...REST, chest: [0, 0] }
    const { t, fate } = s
    if (s.cut) blow(s.cut, s.cut.off, 1 - smooth(0, 0.3, t - s.cut.off), act)
    if (s.dead === null && lying() > 0) fall(lying(), act)
    corner(smooth(0, 1, s.fury), t, act)
    // Enterrado, ele só respira fundo; acordado, ergue a cabeça do monte e encara.
    const { under } = s
    act.fury = Math.max(act.fury, under)
    act.lungs += 0.7 * under
    act.alive -= 0.75 * under
    act.chest[1] -= 5 * under * Math.sin(s.air)
    act.neck -= 12 * under * smooth(0, 1, s.woke)
    hurt(s.pain, t, act)
    act.limp = smooth(6, 13, fate!.degree)
    if (s.dead !== null) {
      fall(t - s.dead, act)
      return act
    }
    rise(t - s.rose, act)
    const growl = smooth(0, 0.5, t - s.growl) * (1 - smooth(1.7, 2.7, t - s.growl))
    act.jaw += 17 * growl
    act.neck -= 7 * growl
    act.head -= 5 * growl
    if (striking()) blow(s.attack!, t, 1, act)
    return act
  }
  const poseNow = () => pose(pieces, s.t, s.gait, s.air, actOf())

  // ---- poeira, pedrisco e pedaços ----
  const dust = (x: number, y: number, size: number, vx = 0, vy = -15, thick = 1) =>
    s.puffs.push({ x, y, vx: vx + between(-25, 25), vy: vy + between(-12, 6), r: size * between(0.6, 1.3), age: 0, life: between(1.1, 2), thick })
  const pebble = (x: number, y: number, power: number, blood = false, vx = 0) =>
    s.pebbles.push({ x, y, vx: vx + between(-0.6, 0.6) * power, vy: -between(0.6, 1.3) * power, r: between(1.2, 3.4), age: 0, blood })
  function shock(size: number) {
    s.shocks.push({ at: s.t, size })
    // Já no ar, os morcegos não recomeçam o voo do pouso.
    if (size < 5 || s.t - s.startled < SCARE) return
    s.startled = s.t
    announce('bats', s.t)
  }
  const launch = (parts: Part[], [x, y]: [number, number], over: Partial<Chunk>) =>
    s.chunks.push({ parts, cx: x, cy: y, x, y, vx: between(-40, 40), vy: between(-150, -60), angle: 0, spin: between(-3, 3), ground: between(662, 684), lie: 0, flat: 0.6, rest: null, bounced: false, far: false, ...over })
  const slab = (n: number, x: number, y: number, size: number, over: Partial<Chunk>) =>
    launch([{ layer: `slab-${n}` as Layer, matrix: [size, 0, 0, size, x, y] }], [x, y], { flat: 0.85, ...over })

  /** Solta do corpo o que quebrou: placas uma a uma, o gancho da asa inteiro de uma vez. */
  function shed(keys: string[]) {
    const { matrices } = poseNow()
    const down = bury()
    const part = (key: string, shard?: string): Part => {
      const [a, b, c, d, e, f] = matrices[indexOf.get(key)!]
      return { piece: indexOf.get(key), shard, matrix: [a, b, c, d, e, f + down] }
    }
    const hook = keys.filter((k) => k.startsWith('hook'))
    for (const group of [...keys.filter((k) => !hook.includes(k)).map((k) => [k]), ...(hook.length ? [hook] : [])]) {
      const cut = group.find((k) => k in FRACTURES)
      const parts = group.filter((k) => indexOf.has(k)).map((k) => part(k))
      if (cut) parts.push(part(FRACTURES[cut].piece, cut))
      const { matrix, piece } = parts[parts.length - 1]
      const { box: [bx, by, w, h], bare } = pieces[piece!]
      const [x, y] = through(matrix, cut ? FRACTURES[cut].center : [bx + w / 2, by + h / 2])
      launch(parts, [x, y], { lie: (w >= h ? 0 : Math.PI / 2) + between(-0.15, 0.15), vy: between(-210, -110), spin: between(-4, 4) })
      dust(x, y, 26, 0, -20, 0.8)
      for (let i = 0; i < 5; i++) pebble(x + between(-20, 20), y, 110)
      if (bare) for (let i = 0; i < 7; i++) pebble(x + between(-14, 14), y + between(-10, 14), 70, true)
    }
  }
  function dropSpike(i: number) {
    const { kind, size, flip, ground } = SPIKES[i]
    const x = overhead(SPIKES[i].x, s.dist)
    // Cai com a caverna, que corre.
    const vx = -s.gait.flow
    dust(x, 20, 26, vx, 30)
    const length = 90 * size
    const spike: Part = { layer: `spike-${kind}`, matrix: [size * flip, 0, 0, size, x, -ROOT * size] }
    launch([spike], [x, length / 2], { vx, vy: (ground - length) / DROPPING - (GRAVITY * DROPPING) / 2, spin: 0, ground: ground - length / 2 + 14, far: ground < 620, flat: 1 })
    // Ao bater ela se parte: a figura some na poeira e ficam os cacos.
    after(DROPPING, () => {
      const x = s.chunks.find((c) => c.parts[0] === spike)?.x ?? NEVER
      s.chunks = s.chunks.filter((c) => c.parts[0] !== spike)
      shock(2.5)
      for (let k = 0; k < 4; k++) slab(4 + ((i + k) % 4), x + between(-24, 24), ground - between(6, 40), size * between(0.4, 0.75), { vx: between(-110, 110), vy: between(-190, -70), ground: ground + between(-3, 6), far: ground < 620, lie: between(-0.4, 0.4) })
      for (let k = 0; k < 8; k++) dust(x + between(-40, 40), ground, 30 * size)
      for (let k = 0; k < 8; k++) pebble(x, ground, 150)
    })
  }
  /** Laje que salta do chão e cai de volta: a onda do pisão. */
  function wave(x: number, k: number) {
    slab(1 + (k % 5), x, 676, between(0.8, 1.15), { vx: between(10, 50), vy: -between(330, 470), spin: between(-3, 3), ground: between(664, 690), lie: between(-0.3, 0.3) })
    slab(6 + (k % 2), x + 30, 672, between(0.7, 1), { vx: between(30, 90), vy: -between(200, 330), spin: between(-5, 5), ground: between(668, 694) })
    for (let i = 0; i < 6; i++) dust(x + between(-36, 36), 672, 42, 20, -70, 1.4)
    for (let i = 0; i < 9; i++) pebble(x, 668, 260)
  }
  /** O monte estoura: as sete lajes voam e a poeira cobre a troca. */
  function burst() {
    shock(9)
    ;[[440, 1], [560, 3], [690, 2], [820, 4], [330, 5], [905, 6], [620, 7]].forEach(([x, n]) => slab(n, x, 640, 1, { vx: (x - 610) * between(0.5, 0.9), vy: -between(260, 470), spin: between(-2.4, 2.4), ground: between(664, 696), lie: between(-0.2, 0.2) }))
    for (let i = 0; i < 44; i++) dust(between(300, 960), between(620, 668), 52, between(-60, 60), -60, 1.3)
    for (let i = 0; i < 40; i++) pebble(between(330, 940), 640, 260)
  }
  function strike(name: Limb, [x, y]: readonly number[]) {
    const size = (name.startsWith('fore') ? 1 : 0.7) * s.gait.speed
    for (let i = 0; i < 9; i++) {
      const k = rand()
      s.puffs.push({ x: x - 30 + 110 * k, y: y + 4, vx: (k - 0.4) * 70, vy: -8 - 22 * rand(), r: between(12, 32) * size, age: 0, life: between(1.1, 2), thick: 1 })
    }
    for (let i = 0; i < 4; i++) pebble(x - 40 + 130 * rand(), y + 6, 100)
  }

  // ---- notícias ----
  function enter(fate: Fate) {
    Object.assign(s, { fate, under: fate.lure ? 1 : 0, woke: fate.degree > 0 ? 1 : 0, fury: fate.cornered ? 1 : 0, open: openOf(fate), dead: fate.dead ? NEVER : null, dist: fate.lure ? 0 : 170 })
    brokenAt(fate.degree).forEach((k) => s.broken.set(k, NEVER))
    s.spikes = SPIKES.map((_, i) => (i + FIRST_SPIKE <= fate.degree ? NEVER : null))
    if (fate.dead) pierce()
  }
  /** O teto se abre sobre a cabeça caída. */
  const pierce = () => s.gaps.push({ x: 930 + s.dist, at: s.t })
  /** Solta ou devolve estalactites até faltarem tantas quantas o degrau pede: primeiro as que ele vê, e as das brechas antes. */
  function thin(degree: number) {
    const score = (i: number) => {
      const x = overhead(SPIKES[i].x, s.dist)
      return Math.abs(x - 640) + (x > 60 && x < 1140 ? 0 : 5000) + (i < DOOMED ? 0 : 1000)
    }
    const all = SPIKES.map((_, i) => i)
    const gone = all.filter((i) => s.spikes[i] !== null)
    const wanted = clamp(degree + 1 - FIRST_SPIKE, 0, SPIKES.length)
    all.filter((i) => s.spikes[i] === null).sort((a, b) => score(a) - score(b)).slice(0, Math.max(0, wanted - gone.length)).forEach((i, n) => {
      const loose = s.t + loosening(n)
      s.spikes[i] = loose
      after(loosening(n), () => s.spikes[i] === loose && dropSpike(i))
    })
    gone.slice(wanted).forEach((i) => (s.spikes[i] = null))
  }
  function apply({ fate, event, strike: turn }: News) {
    const was = s.fate!
    const { t } = s
    s.fate = fate
    if (event === 'hit') {
      s.hit = t
      shock(fate.lure ? 4 : 2.5)
      if (fate.lure) for (let i = 0; i < 12; i++) dust(between(340, 940), between(616, 640), 28, 0, -30)
    }
    if (event === 'attack' && !fate.dead) begin(ATTACKS[turn % ATTACKS.length])
    if (was.lure && !fate.lure) {
      s.rose = t
      after(BURST, burst)
    }
    if (!was.lure && fate.lure) {
      halt()
      for (let i = 0; i < 30; i++) dust(between(300, 960), between(630, 668), 46, 0, -40, 1.2)
    }
    if (fate.lure && fate.degree > was.degree) stir()
    if (fate.dead && !was.dead) {
      halt()
      // Se ainda se levantava, volta a cair dali.
      s.dead = t - lying()
      collapse(s.dead)
    }
    if (!fate.dead && was.dead) {
      Object.assign(s, { raised: { at: t, from: Math.min(3.2, t - s.dead!) }, dead: null })
    }
    const [before, now] = [brokenAt(was.degree), brokenAt(fate.degree)]
    // Da terra ele sai inteiro, e só de pé perde o que um golpe maior arrancou; na queda, quando bate no chão.
    const at = t + (fate.dead ? FALL.knees : was.lure ? RISE : 0)
    const lost = now.filter((k) => !before.includes(k))
    lost.forEach((k) => {
      s.mended.delete(k)
      s.broken.set(k, at)
    })
    if (lost.length) after(at - t, () => shed(lost.filter((k) => s.broken.get(k) === at)))
    before.filter((k) => !now.includes(k)).forEach((k) => {
      if (s.broken.get(k)! <= t) s.mended.set(k, t)
      s.broken.delete(k)
    })
    thin(fate.degree)
  }
  /** Ele acorda: a cabeça rompe a ponta do monte, e a terra escorre do dorso. */
  function stir() {
    for (let k = 0; k < 6; k++) after(0.05 * k, () => slab(1 + k, between(790, 990), 622, between(0.55, 0.9), { vx: between(-70, 130), vy: -between(170, 330), spin: between(-4, 4), ground: between(666, 692), lie: between(-0.3, 0.3) }))
    for (let i = 0; i < 26; i++) after(0.02 * i, () => dust(between(780, 1010), between(610, 640), 34, between(-30, 60), -40, 1.2))
    for (let i = 0; i < 34; i++) pebble(between(480, 990), between(560, 620), 130)
  }
  function begin(move: (typeof ATTACKS)[number]) {
    halt()
    if (s.fate!.lure) {
      s.hit = s.t
      shock(6)
      ;[420, 560, 700, 960].forEach((x, k) => after(0.12 * k, () => wave(x, k)))
      return
    }
    const attack = (s.attack = { at: s.t, move })
    const land = {
      stomp: () => {
        shock(9)
        s.gait.plant('foreN', TREAD)
        for (let i = 0; i < 16; i++) dust(between(500, 800), 662, 44, between(-90, 120), -34, 1.2)
        for (let k = 0; k < 6; k++) after(0.06 + 0.075 * k, () => wave(760 + 74 * k, k))
      },
      roar: () => shock(5),
      gore: () => {
        shock(6)
        const [x] = through(poseNow().jaw, CHIN)
        for (let i = 0; i < 16; i++) dust(x + between(-60, 120), 655, 38, 130, -90, 1.3)
        for (let i = 0; i < 18; i++) pebble(x + between(-30, 60), 658, 300, false, 90)
        ;[[2, 20, 210, -470], [5, 60, 280, -560], [6, -10, 120, -380], [3, 90, 170, -300]].forEach(([n, dx, vx, vy]) => slab(n, x + dx, 652, 0.85, { vx, vy, spin: between(-6, 6), ground: between(668, 692) }))
      },
    }[move.name]
    after(move.strikes, () => s.attack === attack && land())
  }
  function collapse(dead: number) {
    const drop = (wait: number, size: number, from: number, to: number) => after(dead + wait - s.t, () => {
      if (s.dead !== dead) return
      shock(size)
      for (let i = 0; i < 18; i++) dust(between(from, to), 660, 46, between(-80, 80), -26, 1.2)
    })
    drop(FALL.knees, 7, 460, 760)
    drop(FALL.rump, 6, 180, 480)
    drop(FALL.head, 5, 820, 1100)
    drop(FALL.vault, 9, 700, 1080)
    // O tombo derruba um pedaço da abóbada em volta dele, e o dia entra por ali.
    after(dead + FALL.vault - CAVE_IN - s.t, () => {
      if (s.dead !== dead) return
      shock(4)
      pierce()
      const x = s.gaps[s.gaps.length - 1].x - s.dist
      for (let k = 0; k < 10; k++) slab(1 + (k % 7), x + between(-130, 130), 10, between(0.6, 1.15), { vx: between(-120, 120), vy: between(60, 220), spin: between(-4, 4), ground: between(666, 700), lie: between(-0.3, 0.3) })
      for (let i = 0; i < 24; i++) dust(x + between(-130, 130), between(0, 60), 36, 0, 110)
    })
  }

  // ---- passo ----
  function step() {
    s.t += STEP
    while (s.told < news.length && news[s.told].at <= s.t) apply(news[s.told++])
    const due = s.later.filter((l) => l.at <= s.t)
    if (due.length) {
      s.later = s.later.filter((l) => l.at > s.t)
      due.forEach((l) => l.run())
    }
    const { t, gait } = s
    const { degree, lure, cornered, dead } = s.fate!
    const busy = striking()
    const up = !lure && !dead && s.under === 0 && t - s.rose > RISE + 0.3 && t - s.raised.at > 1.6
    gait.step(STEP, up && !busy && t - s.hit > 0.3, busy || dead, 1 - 0.22 * (degree / STEPS))
    s.dist += gait.flow * STEP
    if (lure || t - s.rose > BURST - 0.1) s.under = clamp(s.under + (lure ? STEP / 1.5 : -STEP / 1.25))
    const aching = t - s.hit < 0.16
    s.pain += ((aching ? 1 : 0) - s.pain) * (1 - Math.exp(-STEP / (aching ? 0.06 : 0.2)))
    s.woke = clamp(s.woke + (degree > 0 ? STEP : -STEP) / 0.7)
    s.fury = clamp(s.fury + (cornered ? STEP : -STEP) / 0.8)
    s.open += (openOf(s.fate!) - s.open) * (1 - Math.exp(-STEP / 0.5))
    const inhaled = Math.floor(s.air / TAU - 0.25)
    s.air += (STEP * TAU) / (lure ? 6 : dead ? 5.6 : 4.6 - 1.7 * (degree / STEPS))
    if (Math.floor(s.air / TAU - 0.25) > inhaled) announce('breath', t)
    gait.lifted.forEach((limb) => announce(limb, t + gait.lands(limb)))
    if (gait.landed.length && gait.speed > 0.25) {
      const { feet } = poseNow()
      gait.landed.forEach((limb) => strike(limb, feet[limb].at))
    }
    if (up && !busy && !cornered && t - s.growl > 15 && t - s.rose > 9) {
      s.growl = t
      announce('growl', t)
    }
    ambient()
    move()
  }
  /** Teto que esfarela, mais a cada ferida; o monte que respira; o rugido, que varre o chão e sacode o teto. */
  function ambient() {
    const { degree, lure } = s.fate!
    const crumble = (x: number) => {
      for (let i = 0; i < 4; i++) dust(x + between(-14, 14), between(10, 60), 15, 0, 90, 0.7)
    }
    if (rand() < (0.15 + 1.6 * (degree / STEPS)) * STEP) crumble(between(150, 1050))
    if (lure && rand() < 1.4 * STEP) dust(between(340, 930), 634, 20, 0, -22, 0.8)
    const since = s.t - (s.attack?.at ?? NEVER)
    if (lure || s.attack?.move.name !== 'roar' || since < 0.72 || since > 2) return
    const [x, y] = through(poseNow().jaw, MOUTH)
    if (rand() < 0.3) s.puffs.push({ x, y, vx: between(260, 420), vy: between(-40, 60), r: between(7, 13), age: 0, life: between(0.4, 0.8), thick: 0.6 })
    if (rand() < 0.2) crumble(between(200, 1050))
    for (let i = 0; i < 2; i++) s.puffs.push({ x: between(820, 1160), y: between(640, 690), vx: between(320, 640), vy: between(-46, -6), r: between(20, 42), age: 0, life: between(0.6, 1.3), thick: 1.1 })
    pebble(between(860, 1160), 664, 150, false, 260)
  }
  function move() {
    const { flow } = s.gait
    s.puffs = s.puffs.filter((p) => (p.age += STEP) < p.life)
    s.pebbles = s.pebbles.filter((p) => (p.age += STEP) < 2.2)
    for (const p of s.puffs) {
      p.x += (p.vx * Math.exp(-2.2 * p.age) - flow) * STEP
      p.y += p.vy * Math.exp(-1.6 * p.age) * STEP
    }
    for (const p of s.pebbles) {
      p.vy += 520 * STEP
      p.y += p.vy * STEP
      const floor = 668 + (p.r * 7) % 14
      if (p.y < floor) p.x += p.vx * STEP
      else {
        p.y = floor
        p.vy *= p.blood ? 0 : -0.3
        p.vx *= 0.5
        p.x -= flow * STEP
      }
    }
    for (const c of s.chunks) {
      if (c.rest !== null) {
        c.x -= flow * STEP
        continue
      }
      c.vy += GRAVITY * STEP
      c.x += c.vx * STEP
      c.y += c.vy * STEP
      c.angle += c.spin * STEP
      if (c.y < c.ground || c.vy < 0) continue
      c.y = c.ground
      dust(c.x, c.ground, 22, 0, -14)
      pebble(c.x, c.ground, 90)
      if (c.bounced) {
        // Deita no giro mais próximo daquele em que fica estável.
        c.rest = s.t
        c.lie += Math.round((c.angle - c.lie) / Math.PI) * Math.PI
        continue
      }
      c.bounced = true
      c.vy *= -0.24
      c.vx *= 0.4
      c.spin *= 0.35
    }
    s.chunks = s.chunks.filter((c) => c.x > -160)
    s.gaps = s.gaps.filter((g) => g.x - s.dist > -200)
    s.shocks = s.shocks.filter((q) => s.t - q.at < 1.6)
  }

  function reset() {
    s = state()
    enter(news[0].fate)
    s.told = 1
  }
  return {
    get state() { return s },
    tell(item: News) {
      // O que estava por vir num relógio que voltou já não vale.
      while (news.length && news[news.length - 1].at > item.at) news.pop()
      news.push(item)
      if (news.length === 1) reset()
    },
    /** Leva o mundo até o instante t. */
    run(t: number) {
      if (t < s.t - STEP) reset()
      if (t - s.t > LONGEST) s.t = t - LONGEST
      while (s.t + STEP <= t) step()
    },
    look(): View {
      const act = actOf()
      return { act, pose: pose(pieces, s.t, s.gait, s.air, act), bury: bury(), mound: smooth(0.1, 0.5, s.under) }
    },
    shake(): [number, number] {
      return s.shocks.reduce<[number, number]>(([x, y], { at, size }) => {
        const age = s.t - at
        const k = size * Math.exp(-4.2 * age)
        return [x + k * 0.7 * Math.sin(55 * age), y + k * Math.sin(64 * age + 1)]
      }, [0, 0])
    },
    /** Quanto o teto vibra, de 0 a 1: abalos e o rugido. */
    rumble() {
      const since = s.t - (s.attack?.at ?? NEVER)
      const roaring = !s.fate!.lure && s.attack?.move.name === 'roar' ? smooth(0.6, 0.85, since) * (1 - smooth(1.9, 2.5, since)) : 0
      return clamp(roaring + s.shocks.reduce((sum, { at, size }) => sum + (size / 9) * Math.exp(-2.5 * (s.t - at)), 0))
    },
  }
}
export type World = ReturnType<typeof createWorld>
