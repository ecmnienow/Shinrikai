import { noise } from '../../battle/art'
import type { Scrap } from '../../scenes/emrys/scraps'
import type { Limb } from '../parts/gait'
import { apply, clamp, frac, lerp, pulse, smooth, TAU } from '../parts/space'
import type { Fate, News } from '../parts/useStage'
import { LEGS, type Point } from './bones'
import { openAt, spotOf, STEPS, WOUNDS, type Wound } from './damage'
import { createGait } from './gait'
import { carry, project } from './mesh'
import { ATTACKS, BURST, claw, corner, cry, DIVE, FALL, fall, fire, FLAME, flap, FLAP, gale, hurt, recoil, rest, rise, RISE, ROAR, SUMS, SWIPE, SWOOP, type Act } from './motion'
import { pose, type Beats, type Pose } from './rig'

/*
 * O que acontece no palco do dragão de Gales, em passos fixos no relógio do svg: a marcha, os ataques dele e os mergulhos do dragão
 * branco, que é o aluno. Tudo sai do histórico de notícias (tell): se o relógio volta, o mundo recomeça e o refaz igual.
 */
const NEVER = -1e6
const STEP = 1 / 60
/** Depois de muito tempo escondida, a aba refaz só o fim. */
const LONGEST = 40
/** Quanto ele desce para caber inteiro debaixo da lagoa, e quanto afunda ao adormecer. */
const DEPTH = 860
const BED = 78
/** Linha em que a pata pisa e a da água da lagoa. */
export const GROUND = 812
export const WATERLINE = 836
/** De onde sai o fogo e para onde a boca aponta, no desenho. */
const MOUTH = [1684, 352, 0] as const
const AIM = [1784, 372, 0] as const
/** Onde a torre recebe o golpe, na isca. */
const TOWER_HIT: Point = [1235, 470]
/** E ele, quando o golpe não abre ferida. */
const CHEST_HIT: Point = [1360, 470]
/** Fração da torre que a terra já engoliu: dormindo, acordado e quando ele sai. */
const SUNK = [0.012, 0.04, 1.15]
/** Perdidos estes degraus ele recua, e volta mais bravo: os três empurrões da Historia Brittonum. */
const RECOILS = [4, 8, 12]
const GRAVITY = 900

/** Um pedaço que voa, bate e fica no chão: pedra, escama, trapo ou, com shard, o que a ferida de mesmo número partiu. */
interface Chunk { scrap?: Scrap; shard?: number; x: number; y: number; vx: number; vy: number; angle: number; spin: number; size: number; ground: number; light: boolean; rest: boolean; bounced: boolean }
interface Mote { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number }
/** steam: vapor claro; senão, poeira. */
interface Puff extends Mote { steam: boolean }
/** pull: gravidade; negativa, a brasa sobe. drop: respingo de água em vez de brasa. */
interface Ember extends Mote { pull: number; drop: boolean }
/** alone: falso se o branco já vinha descendo de outro golpe; deste só se vê o risco. */
export interface Dive { at: number; to: Point; turn: number; from: Point; alone: boolean }
interface Blow { at: number; move: (typeof ATTACKS)[number] }

const state = () => ({
  t: 0,
  told: 0,
  gait: createGait(),
  air: 0,
  dist: 0,
  /** Onde fica a lagoa, na conta do que ele já andou. */
  site: 0,
  seed: 1,
  fate: null as Fate | null,
  attack: null as Blow | null,
  /** Ataque interrompido por outro, e quando: ele se desfaz aos poucos. */
  cut: null as (Blow & { off: number }) | null,
  hit: NEVER,
  rose: NEVER,
  /** Atrasados de propósito: o primeiro rugido e a primeira batida vêm segundos depois, não ao montar. */
  roared: -10,
  recoiled: NEVER,
  flapped: -4,
  dead: null as number | null,
  /** Quando a cura o levantou, e de que instante da queda. */
  raised: { at: NEVER, from: 0 },
  /** De 0 a 1, sempre aos poucos: quanto está debaixo da lagoa, a dor, o acuado, a fervura, a água que sobe na queda e a noite que acaba. */
  under: 0,
  woke: 0,
  pain: 0,
  fury: 0,
  /** De 0 a 1, o peso das feridas: a asa cai e ele manca. */
  worn: 0,
  boil: 0,
  flood: 0,
  /** A lagoa que transborda quando ele sai ou volta. */
  spill: 0,
  dawn: 0,
  /** Fração da torre debaixo da terra. */
  sunk: 0,
  /** De 0 a 1, quanto ela tomba: ele a empurra por baixo. */
  lean: 0,
  trembled: 0,
  /** Feridas abertas e desde quando. */
  wounds: new Map<number, number>(),
  chunks: [] as Chunk[],
  puffs: [] as Puff[],
  embers: [] as Ember[],
  flames: [] as Mote[],
  /** Riscos de vento e sulcos abertos no chão, que correm com ele. */
  gusts: [] as Mote[],
  furrows: [] as { x: number; at: number }[],
  vents: [] as { x: number; at: number }[],
  dives: [] as Dive[],
  /** Quando o último mergulho acabou. */
  swooped: NEVER,
  shocks: [] as { at: number; size: number }[],
  later: [] as { at: number; run: () => void }[],
})
const wornOf = ({ degree }: Fate) => smooth(5, 14, degree)
interface View { act: Act; beats: Beats; pose: Pose; sink: number }
/** Instantes que a partitura toca. */
export type Mark = Limb | 'breath' | 'cry' | 'flap' | 'tremor' | 'vent' | 'white'

export function createWorld(announce: (mark: Mark, at: number) => void) {
  let s = state()
  const news: News[] = []
  const rand = () => noise(s.seed++ * 1.618)
  const between = (a: number, b: number) => lerp(a, b, rand())
  const after = (wait: number, run: () => void) => s.later.push({ at: s.t + wait, run })
  const times = (n: number, run: (i: number) => void) => {
    for (let i = 0; i < n; i++) run(i)
  }

  // ---- pose ----
  const MOVES = { fire, gale, claw }
  /** Soma um ato à pose, com o peso que ele ainda tem. */
  function blend(own: Act, weight: number, act: Act) {
    act.chest[0] += own.chest[0] * weight
    act.chest[1] += own.chest[1] * weight
    for (const key of SUMS) act[key] += own[key] * weight
    act.lungs += (own.lungs - 1) * weight
    for (const [limb, paw] of Object.entries(own.paws) as [Limb, NonNullable<Act['paws'][Limb]>][]) {
      // Dois ataques na mesma pata: cada um puxa pelo que pesa, sem salto quando um passa o outro.
      const k = paw.k * weight
      const was = act.paws[limb] ?? { ...paw, k: 0 }
      const share = k / (k + was.k || 1)
      act.paws[limb] = { k: Math.max(k, was.k), x: lerp(was.x, paw.x, share), y: lerp(was.y, paw.y, share), heel: lerp(was.heel, paw.heel, share), toes: lerp(was.toes, paw.toes, share) }
    }
  }
  function blow({ at, move }: Blow, now: number, weight: number, act: Act) {
    const own = rest()
    MOVES[move.name](now - at, own)
    blend(own, weight, act)
  }
  const striking = () => s.attack !== null && s.t - s.attack.at < s.attack.move.lasts
  /** Encerra o ataque em curso, que se desfaz aos poucos. */
  function halt() {
    if (striking()) s.cut = { ...s.attack!, off: s.t }
    s.attack = null
  }
  /** Curado da queda, levanta-se por ela ao contrário: em que instante dela ainda está. */
  const lying = () => s.raised.from * (1 - smooth(0, 1.8, s.t - s.raised.at))
  function actOf(late = 0): Act {
    const act = rest()
    const { t } = s
    if (s.cut) blow(s.cut, s.cut.off, 1 - smooth(0, 0.45, t - s.cut.off), act)
    if (s.dead === null && lying() > 0) fall(lying(), act)
    corner(smooth(0, 1, s.fury), t, act)
    hurt(s.pain, t, act)
    act.limp = s.worn
    act.lift -= 3.2 * s.worn * (1 - s.fury)
    act.fold += 0.12 * s.worn
    // Morto no meio de um rugido ou da saída, o gesto se desfaz por baixo da queda.
    const own = rest()
    rise(t - s.rose, own)
    cry(t - s.roared, own)
    recoil(t - s.recoiled, own)
    flap(t - s.flapped - late, own)
    blend(own, s.dead === null ? 1 : 1 - smooth(0, 0.45, t - s.dead), act)
    if (s.dead !== null) fall(Math.max(0, t - s.dead), act)
    if (striking()) blow(s.attack!, t - late * 0.4, 1, act)
    return act
  }
  function look(): View {
    const act = actOf()
    // As asas de lá repetem a batida um instante depois.
    const beats: Beats = { wingN: act, wingM: actOf(0.22), wingF: actOf(0.1) }
    return { act, beats, pose: pose(s.t, s.gait, s.air, act, beats), sink: DEPTH * smooth(0, 1, s.under) + BED * smooth(0.45, 1, s.flood) }
  }

  // ---- poeira, brasas e pedaços ----
  const dust = (x: number, y: number, r: number, vx = 0, vy = -16, steam = false) =>
    s.puffs.push({ x, y, vx: vx + between(-26, 26), vy: vy + between(-12, 6), r: r * between(0.6, 1.3), age: 0, life: between(1.1, 2) * (steam ? 1.5 : 1), steam })
  const ember = (x: number, y: number, power: number, over: Partial<Ember> = {}) =>
    s.embers.push({ x, y, vx: between(-0.6, 0.6) * power, vy: -between(0.5, 1.3) * power, r: between(1.1, 3.4), age: 0, life: between(0.7, 1.5), pull: 520, drop: false, ...over })
  function shock(size: number) {
    s.shocks.push({ at: s.t, size })
  }
  const throwChunk = (x: number, y: number, over: Partial<Chunk>) =>
    s.chunks.push({ x, y, vx: between(-60, 60), vy: between(-190, -80), angle: between(-3, 3), spin: between(-5, 5), size: 1, ground: between(806, 848), light: false, rest: false, bounced: false, ...over })
  const stone = (x: number, y: number, size: number, over: Partial<Chunk> = {}) => throwChunk(x, y, { scrap: `stone-${1 + Math.floor(rand() * 5)}` as Scrap, size, ...over })
  /** A água salta: respingos e vapor. */
  function splash(x: number, wide: number, power: number, count: number) {
    times(count, () => ember(x + between(-wide, wide), WATERLINE - 4, power, { drop: true, r: between(1.4, 4.4) }))
    times(count / 3, () => dust(x + between(-wide, wide), WATERLINE - 8, 40, 0, -power * 0.16, true))
  }

  // ---- golpes do dragão branco ----
  function dive(to: Point, turn: number) {
    // O mergulho é pintado no chão, que a câmera acompanha; a ronda, no céu, que não.
    const [x, y] = whiteAt()
    s.dives.push({ at: s.t, to, turn, from: [x + actOf().camera, y], alone: s.dives.length === 0 })
    announce('white', s.t)
  }
  /** Onde o branco ronda, no céu. */
  function whiteAt(): Point {
    const { t } = s
    const dodge = pulse(t - (s.attack?.at ?? NEVER), 0.1, 0.9, 2.6, 4)
    // Na luta ele paira diante do vermelho, longe dos chifres; na isca e no fim, dá a volta no céu.
    const free = Math.max(smooth(0, 1, s.under), smooth(0.2, 1, s.flood))
    // Depois do mergulho ele entra de novo voando, pela direita.
    const away = 1 - smooth(0, 1.5, t - s.swooped)
    return [560 * away + lerp(1652 + 46 * Math.sin(t * 0.6), 1180 + 470 * Math.sin(t * 0.19 + 1.1), free) + 150 * dodge, lerp(92 + 26 * Math.sin(t * 0.83), 118 + 44 * Math.sin(t * 0.31), free) - 210 * dodge - 130 * away]
  }
  /** A garra acerta: abre as feridas novas, com o que salta de cada uma. */
  function wounded(fresh: number[]) {
    const { pose: now } = look()
    fresh.forEach((n) => {
      const w = WOUNDS[n]
      const [x, y] = carry(now, w.layer, spotOf(w))
      if (w.kind === 'snap') {
        const [cx, cy] = carry(now, w.layer, w.center)
        throwChunk(cx, cy, { shard: n, angle: 0, spin: between(-4, 4), vy: between(-230, -130) })
        times(5, () => throwChunk(x, y, { scrap: 'scale', size: between(0.4, 0.7) }))
      } else if (w.kind === 'rake') {
        times(5, () => throwChunk(x + between(-24, 24), y + between(-20, 20), { scrap: w.gold ? 'plate' : 'scale', size: between(0.6, 1.15), vx: between(-150, 90) }))
      } else times(w.kind === 'hole' ? 6 : 3, () => throwChunk(x + between(-40, 40), y + between(-20, 20), { scrap: 'cloth', size: between(0.6, 1.1), light: true, vx: between(-90, 20), vy: between(-60, 20) }))
      // O sangue dele é brasa.
      times(18, () => ember(x + between(-16, 16), y + between(-12, 12), 210, { r: between(1.2, 3.6) }))
    })
  }

  // ---- notícias ----
  function enter(fate: Fate) {
    const n = fate.dead ? 1 : 0
    Object.assign(s, { fate, under: fate.lure ? 1 : 0, woke: fate.degree > 0 ? 1 : 0, boil: fate.lure ? 0.3 * fate.degree : 0, fury: fate.cornered ? 1 : 0, worn: wornOf(fate), flood: n, dawn: n, dead: fate.dead ? NEVER : null, sunk: SUNK[fate.lure ? fate.degree : 2], lean: fate.degree > 0 ? 1 : 0, site: fate.lure ? 0 : -4000 })
    openAt(fate.degree).forEach((i) => s.wounds.set(i, NEVER))
  }
  function hear({ fate, event, strike: turn }: News) {
    const was = s.fate!
    const { t } = s
    s.fate = fate
    const fresh = openAt(fate.degree).filter((i) => !s.wounds.has(i))
    openAt(was.degree).filter((i) => WOUNDS[i].degree > fate.degree).forEach((i) => s.wounds.delete(i))
    // Quem acerta é o branco: o dano só vale quando a garra chega. A página com acertos e um erro vem como ataque, e ele desce também.
    const struck = event === 'hit' || fate.degree > was.degree
    const lands = struck ? DIVE : 0
    // Da lagoa ele sai inteiro, e só de pé perde o que um golpe maior arrancou.
    const opens = lands + (was.lure ? RISE : 0)
    fresh.forEach((i) => s.wounds.set(i, t + opens))
    if (struck) {
      const w: Wound | undefined = WOUNDS[fresh[0]]
      const turn = w && w.kind !== 'snap' ? w.turn : 58
      if (was.lure) dive(TOWER_HIT, turn)
      else dive(w ? carry(look().pose, w.layer, spotOf(w)) : CHEST_HIT, turn)
      s.hit = t + DIVE
      after(DIVE, () => shock(was.lure ? 6 : 3.5))
    }
    if (fresh.length) after(opens, () => wounded(fresh.filter((i) => s.wounds.get(i) === t + opens)))
    if (event === 'attack' && !fate.dead) begin(ATTACKS[turn % ATTACKS.length])
    if (was.lure && fate.degree > was.degree) after(lands, crumble)
    if (was.lure && !fate.lure) {
      s.rose = t + lands
      after(lands + BURST, burst)
    }
    if (!was.lure && fate.lure) {
      halt()
      s.site = s.dist
      splash(1010, 420, 220, 40)
    }
    if (RECOILS.some((r) => was.degree < r && fate.degree >= r) && !fate.dead && !was.lure) after(lands + 0.55, () => {
      if (s.t - s.roared < ROAR) return
      s.recoiled = s.t
      roarNow()
    })
    if (struck && fate.degree >= 3 && !fate.dead) after(lands + 0.2, vent)
    if (fate.dead && !was.dead) {
      halt()
      // Se ainda se levantava, volta a cair dali.
      s.dead = t + lands + (was.lure ? RISE : 0) - lying()
      collapse(s.dead)
    }
    if (!fate.dead && was.dead) Object.assign(s, { raised: { at: t, from: Math.min(6, Math.max(0, t - s.dead!)) }, dead: null })
  }
  function roarNow() {
    s.roared = s.t
    announce('cry', s.t)
  }
  /** A torre leva o golpe e cede: pedras rolam, a lagoa começa a ferver. */
  function crumble() {
    times(12, (i) => after(0.03 * i, () => stone(TOWER_HIT[0] + between(-130, 130), between(300, 640), between(0.35, 0.75), { vx: between(-110, 110), vy: between(-120, 20) })))
    times(22, () => dust(TOWER_HIT[0] + between(-150, 150), between(420, 800), 46, 0, 10))
    splash(1010, 320, 150, 24)
  }
  /** A terra engole a torre e ele rompe a água. */
  function burst() {
    shock(9)
    splash(1060, 440, 620, 170)
    times(3, (i) => after(0.12 + 0.14 * i, () => splash(700 + 340 * i, 150, 700, 60)))
    times(16, (i) => after(0.05 * i, () => stone(1230 + between(-190, 190), between(360, 780), between(0.4, 1), { vx: between(-260, 260), vy: -between(120, 420) })))
    times(34, () => dust(1220 + between(-260, 260), between(600, 810), 62, between(-90, 90), -40))
    times(40, () => ember(1060 + between(-380, 380), 820, 420, { r: between(1.4, 4) }))
  }
  function begin(move: (typeof ATTACKS)[number]) {
    halt()
    if (s.fate!.lure) {
      // Dormindo, ele só se vira: a água salta e a torre range.
      shock(6)
      s.boil = 1
      splash(1010, 380, 330, 60)
      times(6, () => stone(TOWER_HIT[0] + between(-140, 140), between(320, 600), between(0.3, 0.6)))
      return
    }
    const attack = (s.attack = { at: s.t, move })
    const land = {
      fire: () => shock(4),
      gale: () => {
        shock(10)
        s.gait.plant('foreN', 26)
        s.gait.plant('foreF', -40)
        times(110, (i) => after(0.006 * i, () => dust(between(600, 1750), between(700, 856), 84, between(800, 2300), between(-190, -10), i % 3 > 0)))
        times(60, () => s.gusts.push({ x: between(300, 1500), y: between(300, 830), vx: between(1500, 2500), vy: between(-90, 50), r: between(70, 230), age: -between(0, 0.6), life: between(0.28, 0.5) }))
        times(12, () => stone(between(1250, 1650), 806, between(0.3, 0.7), { vx: between(380, 820), vy: -between(130, 380) }))
        times(40, () => ember(between(1100, 1700), 812, 300, { vx: between(300, 800) }))
      },
      claw: () => {
        shock(7)
        const x = LEGS.foreN.ball[0] + SWIPE[0]
        s.furrows.push({ x: x + s.dist, at: s.t })
        after(0.3, () => s.attack === attack && s.gait.plant('foreN', SWIPE[1]))
        times(26, (i) => after(0.01 * i, () => ember(x + 9 * i, 816, 330, { vx: between(60, 420), r: between(1.4, 4) })))
        times(12, () => dust(x + between(0, 200), 816, 40, between(60, 240), -50))
        times(5, () => stone(x + between(20, 200), 812, between(0.25, 0.5), { vx: between(120, 380), vy: -between(180, 380) }))
      },
    }[move.name]
    after(move.strikes, () => s.attack === attack && land())
  }
  /** Uma fenda do chão cospe fogo: a cada ferida dele a terra responde. */
  function vent() {
    s.vents.push({ x: between(260, 1560) + s.dist, at: s.t })
    announce('vent', s.t)
  }
  function collapse(dead: number) {
    const drop = (wait: number, size: number, from: number, to: number) => after(dead + wait - s.t, () => {
      if (s.dead !== dead) return
      shock(size)
      times(18, () => dust(between(from, to), 812, 46, between(-80, 80), -26))
    })
    drop(FALL.knees, 8, 1180, 1560)
    drop(FALL.rump, 6, 860, 1180)
    drop(FALL.head, 5, 1500, 1720)
  }

  // ---- passo ----
  function footfall(limb: Limb) {
    const { ball } = LEGS[limb]
    const x = ball[0] + s.gait.feet()[limb].x
    const size = (limb.startsWith('fore') ? 1 : 0.8) * s.gait.speed
    times(9, () => dust(x + between(-60, 70), ball[1] + 14, 28 * size, between(-36, 54), -14))
    times(5, () => ember(x + between(-50, 60), ball[1] + 12, 120, { r: between(0.9, 2.6) }))
    s.shocks.push({ at: s.t, size: 0.6 * size })
  }
  function step() {
    s.t += STEP
    while (s.told < news.length && news[s.told].at <= s.t) hear(news[s.told++])
    const due = s.later.filter((l) => l.at <= s.t)
    if (due.length) {
      s.later = s.later.filter((l) => l.at > s.t)
      due.forEach((l) => l.run())
    }
    const { t, gait } = s
    const { degree, lure, cornered } = s.fate!
    const fallen = s.dead !== null && t >= s.dead
    const busy = striking()
    const up = !lure && s.dead === null && s.under === 0 && t - s.rose > RISE + 0.5 && t - s.raised.at > 1.8
    gait.step(STEP, up && !busy && (t < s.hit || t - s.hit > 0.35) && t - s.recoiled > 1.6, busy || fallen, 1 - 0.2 * (degree / STEPS))
    s.dist += gait.flow * STEP
    // Ele só volta a afundar quando a água já se abriu.
    if (lure ? s.spill > 0.6 || s.under > 0 : t - s.rose > BURST - 0.1) s.under = clamp(s.under + (lure ? STEP / 1.4 : -STEP / 1.3))
    const aching = t >= s.hit && t - s.hit < 0.16
    s.pain += ((aching ? 1 : 0) - s.pain) * (1 - Math.exp(-STEP / (aching ? 0.075 : 0.22)))
    if (t >= s.hit) s.woke = clamp(s.woke + (degree > 0 ? STEP : -STEP) / 0.7)
    s.worn += (wornOf(s.fate!) - s.worn) * (1 - Math.exp(-STEP / 0.5))
    s.fury = clamp(s.fury + (cornered ? STEP : -STEP) / 0.8)
    const hot = lure ? 0.42 * smooth(0, 1, s.woke) + 0.1 : 1 - smooth(RISE, RISE + 2, t - s.rose)
    s.boil += (hot - s.boil) * (1 - Math.exp(-STEP / 0.7))
    s.flood = clamp(s.flood + (fallen && t - s.dead! > FALL.rump ? STEP : -STEP * 2) / (FALL.water - FALL.rump))
    const crossing = lure ? s.under < 1 : s.under > 0 && t - s.rose > BURST - 0.35
    s.spill = clamp(s.spill + (crossing ? STEP / 0.35 : -STEP / 2.6))
    s.dawn = clamp(s.dawn + (fallen && t - s.dead! > 3 ? STEP : -STEP * 2) / 5)
    sinkTower()
    const inhaled = Math.floor(s.air / TAU - 0.25)
    s.air += (STEP * TAU) / (lure || fallen ? 5.8 : lerp(4.8, 3.6, gait.speed) - 1.2 * (degree / STEPS))
    if (Math.floor(s.air / TAU - 0.25) > inhaled) announce('breath', t)
    if (!busy) gait.lifted.forEach((limb) => announce(limb, t + gait.lands(limb)))
    if (gait.speed > 0.25) gait.landed.forEach(footfall)
    const calm = up && !busy && !cornered && t - s.roared > ROAR && t - s.flapped > FLAP * 2
    if (calm && t - s.roared > 19 && t - s.rose > 14) roarNow()
    else if (calm && t - s.flapped > 17 && t - s.rose > 9) {
      s.flapped = t
      announce('flap', t)
    }
    if (up && !busy && rand() < 0.16 * (degree / STEPS) * STEP) vent()
    ambient()
    move()
  }
  function sinkTower() {
    const { degree, lure } = s.fate!
    const { t } = s
    const goal = t >= s.hit || !lure ? SUNK[lure ? degree : 2] : s.sunk
    const speed = !lure ? (t - s.rose > 0.1 ? 0.95 : 0) : s.sunk > goal ? 0.7 : 0.4
    s.sunk += clamp(goal - s.sunk, -speed * STEP, speed * STEP)
    s.lean += (smooth(0, 1, s.woke) - s.lean) * (1 - Math.exp(-STEP / 0.35))
    if (!lure || t - s.trembled < 8.5) return
    s.trembled = t
    if (t < 1) return
    shock(2.6)
    announce('tremor', t)
    times(3, () => stone(TOWER_HIT[0] + between(-140, 140), between(300, 560), between(0.2, 0.42), { vx: between(-50, 50), vy: 0 }))
    times(8, () => dust(TOWER_HIT[0] + between(-160, 160), between(500, 800), 30, 0, 14))
  }
  function ambient() {
    const { t } = s
    const { degree, lure } = s.fate!
    if (lure && rand() < (0.8 + 5 * s.boil) * STEP) dust(1010 + between(-380, 380), WATERLINE - 14, 34, 0, -22, true)
    if (lure && rand() < 7 * s.boil * STEP) ember(1010 + between(-360, 360), WATERLINE - 10, 90, { drop: true })
    // Na subida a água escorre do corpo inteiro.
    if (!lure && t - s.rose > BURST && t - s.rose < 2.6) times(4, () => ember(between(560, 1620), between(300, 780), 40, { drop: true, r: between(1.2, 3.2) }))
    for (const v of s.vents) {
      const k = pulse(t - v.at, 0, 0.12, 0.5, 1)
      if (rand() < k * 0.9) ember(v.x - s.dist + between(-16, 16), 826, 460, { vx: between(-70, 70), r: between(1.4, 4), life: between(0.8, 1.5) })
    }
    if (s.flood > 0.05 && s.flood < 0.95 && rand() < 0.4) dust(between(200, 1600), 836, 54, 0, -46, true)
    const since = t - (s.attack?.at ?? NEVER)
    if (s.attack?.move.name === 'fire' && since > ATTACKS[0].strikes && since < ATTACKS[0].strikes + FLAME) spit(look())
    const wingsAir = pulse(t - s.flapped, 0.3 * FLAP, 0.42 * FLAP, 0.5 * FLAP, 0.8 * FLAP)
    if (wingsAir > 0.4 && rand() < 0.5) dust(between(700, 1600), 820, 34, between(-260, 260))
    // Das feridas pinga brasa, mais quanto mais houver.
    if (!lure && s.dead === null && rand() < 0.5 * degree * STEP) bleed()
  }
  function bleed() {
    const open = [...s.wounds].filter(([i, at]) => at <= s.t && WOUNDS[i].kind === 'rake').map(([i]) => WOUNDS[i])
    if (open.length === 0) return
    const w = open[Math.floor(rand() * open.length)]
    const [x, y] = carry(look().pose, w.layer, spotOf(w))
    ember(x + between(-14, 14), y + 8, 14, { r: between(1.4, 2.8), life: 1.3 })
  }
  /** O jato: sai quente e estreito da boca, abre, bate no chão e corre por ele. */
  function spit({ pose: now, sink }: View) {
    const [x, high] = project(apply(now.skull, [...MOUTH]), 0)
    const [ax, ay] = project(apply(now.skull, [...AIM]), 0)
    const way = Math.atan2(ay - high, ax - x) + 0.1
    const y = high + sink
    times(4, () => {
      const [turn, speed] = [way + between(-0.15, 0.15), between(700, 1240)]
      s.flames.push({ x: x + between(-5, 5), y: y + between(-5, 5), vx: Math.cos(turn) * speed, vy: Math.sin(turn) * speed, r: between(11, 18), age: -rand() * STEP, life: between(0.4, 0.72) })
    })
    if (rand() < 0.6) ember(x, y, 60, { vx: Math.cos(way) * between(500, 900), vy: Math.sin(way) * 500 + between(-160, 160), pull: -40 })
  }
  function move() {
    const { flow } = s.gait
    const live = <T extends Mote>(list: T[]) => list.filter((m) => (m.age += STEP) < m.life)
    s.puffs = live(s.puffs)
    s.embers = live(s.embers)
    s.flames = live(s.flames)
    s.gusts = live(s.gusts)
    for (const p of s.puffs) {
      p.x += (p.vx * Math.exp(-2.2 * p.age) - flow) * STEP
      p.y += p.vy * Math.exp(-1.6 * p.age) * STEP
    }
    for (const p of s.embers) {
      p.x += (p.vx - flow) * STEP
      p.y += p.vy * STEP
      p.vy += p.pull * STEP
    }
    for (const p of s.flames) {
      p.x += p.vx * STEP
      p.y += p.vy * STEP
      p.vx *= 0.985
      p.vy = p.vy * 0.985 - 150 * STEP
      if (p.y < 800) continue
      p.y = 800
      p.vy = -Math.abs(p.vy) * 0.22
    }
    for (const p of s.gusts) if (p.age > 0) {
      p.x += p.vx * STEP
      p.y += p.vy * STEP
    }
    for (const c of s.chunks) fly(c, flow)
    s.chunks = s.chunks.filter((c) => c.x > -200 && c.x < 2400).slice(-90)
    s.furrows = s.furrows.filter((f) => s.t - f.at < 7)
    s.vents = s.vents.filter((v) => s.t - v.at < 1.6)
    if (s.dives.some((d) => s.t - d.at >= SWOOP)) s.swooped = s.t
    s.dives = s.dives.filter((d) => s.t - d.at < SWOOP)
    s.shocks = s.shocks.filter((q) => s.t - q.at < 1.6)
  }
  function fly(c: Chunk, flow: number) {
    if (c.rest) {
      c.x -= flow * STEP
      // Deita no giro mais próximo em que fica estável.
      c.angle += (Math.round(c.angle / Math.PI) * Math.PI - c.angle) * (1 - Math.exp(-STEP / 0.07))
      return
    }
    // Trapo cai de folha: devagar e balançando.
    c.vy += (c.light ? 190 : GRAVITY) * STEP
    if (c.light) {
      c.vy *= 0.975
      c.x += 46 * Math.sin(s.t * 3.1 + c.size * 40) * STEP
    }
    c.x += (c.vx - flow * 0.5) * STEP
    c.y += c.vy * STEP
    c.angle += c.spin * STEP
    if (c.y < c.ground || c.vy < 0) return
    c.y = c.ground
    if (c.light || c.bounced) {
      c.rest = true
      return
    }
    dust(c.x, c.ground, 18 * c.size)
    Object.assign(c, { bounced: true, vy: c.vy * -0.24, vx: c.vx * 0.4, spin: c.spin * 0.35 })
  }

  function reset() {
    s = state()
    enter(news[0].fate)
    s.told = 1
  }
  return {
    get state() { return s },
    look,
    whiteAt,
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
    shake(): Point {
      return s.shocks.reduce<Point>(([x, y], { at, size }) => {
        const age = s.t - at
        const k = size * Math.exp(-4.2 * age)
        return [x + k * 0.8 * Math.sin(55 * age), y + k * 1.2 * Math.sin(64 * age + 1)]
      }, [0, 0])
    },
    /** Pisca de vez em quando: 1 com o olho fechado. */
    blink: () => Math.sin(Math.PI * clamp((frac(s.t / 4.3) * 4.3 - 3.9) / 0.22)),
  }
}
export type World = ReturnType<typeof createWorld>
