import { clamp, frac, lerp, smooth } from './space'

/*
 * Marcha do dragão da terra, com memória: o pé apoiado anda junto com o chão, então não patina em velocidade nenhuma, nem ao
 * arrancar ou parar. Ao parar, as patas no ar terminam o passo e as que ficaram longe voltam ao lugar uma de cada vez.
 */
export type Limb = 'foreN' | 'foreF' | 'hindN' | 'hindF'
/** N é o lado de cá; F, o de lá. */
export const LIMBS: Limb[] = ['foreN', 'foreF', 'hindN', 'hindF']
/** O que o esqueleto precisa de cada pé: avanço, altura, calcanhar, quanto os dedos querem pender e o peso nele. */
export interface Foot { x: number; y: number; pitch: number; toes: number; load: number; planted: boolean; since: number }

const CYCLE = 3.5
const DUTY = 0.67
const STRIDE = 76
/** Do instante em que a pata sai do chão até pousar, em segundos. */
const SWING = (1 - DUTY) * CYCLE
const LIFT = { fore: 48, hind: 38 }
export const PHASE: Record<Limb, number> = { hindN: 0, foreN: 0.24, hindF: 0.5, foreF: 0.74 }
/** Velocidade do chão no passo cheio. */
const SPEED = (2 * STRIDE) / (DUTY * CYCLE)

export function createGait() {
  // q: quanto da fase aérea já passou, ou null com o pé no chão.
  const legs = LIMBS.map((name) => ({ name, x: 0, q: null as number | null, from: 0, to: 0, last: 1, since: 9, p: 0, load: 1 }))
  type Leg = (typeof legs)[number]
  const lift = (leg: Leg, to: number, last: number) => {
    Object.assign(leg, { q: 0, from: leg.x, to, last })
    gait.lifted.push(leg.name)
  }
  const gait = {
    /** Passos dados, em ciclos; quanto do passo cheio (0 a 1); e quanto o chão corre, por segundo. */
    walk: 0,
    speed: 0,
    flow: 0,
    pace: 0,
    rate: 1,
    /** Patas que pousaram e que saíram do chão neste passo. */
    landed: [] as Limb[],
    lifted: [] as Limb[],
    /** Segundos que a pata que saiu agora leva para pousar. */
    lands: (limb: Limb) => legs.find((l) => l.name === limb)!.last / gait.rate,
    /** Pousa a pata em x de uma vez: o pisão a tirou da marcha. */
    plant: (limb: Limb, x: number) => void Object.assign(legs.find((l) => l.name === limb)!, { x, q: null, since: 0 }),
    /** going: se ele anda; brake: para de uma vez, sem arrumar as patas; rate: o ritmo, mais lento quando ferido. */
    step(time: number, going: boolean, brake = false, rate = 1) {
      const dt = time * rate
      gait.rate = rate
      gait.landed = []
      gait.lifted = []
      gait.pace = clamp(gait.pace + (going ? dt / 2.4 : -dt / (brake ? 0.45 : 1.5)))
      gait.speed = smooth(0, 1, gait.pace)
      gait.flow = SPEED * gait.speed * rate
      const stepping = going || (!brake && gait.pace > 0.3)
      if (stepping) gait.walk += dt / CYCLE
      for (const leg of legs) {
        leg.since += dt
        leg.p = frac(gait.walk + 1 - PHASE[leg.name])
        // O peso entra e sai aos poucos: zerar de uma vez dava um tranco no ombro.
        const weight = leg.q === null ? 1 - gait.speed * smooth(0.8, 1, leg.p / DUTY) : 0
        leg.load += (weight - leg.load) * (1 - Math.exp(-dt / 0.09))
        if (leg.q === null) {
          leg.x -= gait.flow * time
          if (stepping && leg.p >= DUTY) {
            lift(leg, STRIDE * smooth(0, 1, gait.pace + (going ? 0.4 : -0.2)), SWING)
          }
          continue
        }
        leg.q += dt / leg.last
        if (leg.q >= 1) {
          Object.assign(leg, { x: leg.to, q: null, since: 0 })
          gait.landed.push(leg.name)
          continue
        }
        // Sai com a velocidade do chão e volta a ela antes de pousar: recua um pouco e assenta, em vez de derrapar.
        const q = leg.q
        const a = q * q
        const b = a * q
        const m = -SPEED * gait.speed * leg.last
        leg.x = (2 * b - 3 * a + 1) * leg.from + (b - 2 * a + q) * m + (3 * a - 2 * b) * leg.to + (b - a) * m
      }
      if (stepping || brake || legs.some((l) => l.q !== null || l.since < 0.12)) return
      const stray = legs.reduce((far, l) => (Math.abs(l.x) > Math.abs(far.x) ? l : far))
      if (Math.abs(stray.x) > 9) lift(stray, 0, 0.85)
    },
    feet: () => Object.fromEntries(legs.map((leg) => [leg.name, footOf(leg, gait.speed)])) as Record<Limb, Foot>,
  }
  return gait
}
export type Gait = ReturnType<typeof createGait>

function footOf({ name, x, q, from, to, p, load, since }: { name: Limb; x: number; q: number | null; from: number; to: number; p: number; load: number; since: number }, speed: number): Foot {
  if (q === null) return { x, y: 0, pitch: 16 * speed * smooth(0.78, 1, p / DUTY), toes: 90, load, planted: true, since }
  const big = lerp(0.45, 1, clamp(Math.abs(to - from) / 120))
  return {
    x,
    y: -LIFT[name.startsWith('fore') ? 'fore' : 'hind'] * big * Math.sin(Math.PI * q ** 0.85) ** 1.7,
    pitch: q < 0.24 ? lerp(16 * speed, 24 * big, smooth(0, 0.24, q)) : big * (lerp(24, -6, smooth(0.24, 0.8, q)) + 6 * smooth(0.82, 1, q)),
    toes: q < 0.3 ? lerp(11, 22, smooth(0, 0.3, q)) : lerp(22, -10, smooth(0.3, 0.8, q)) + 10 * smooth(0.84, 1, q),
    load,
    planted: false,
    since: 0,
  }
}
