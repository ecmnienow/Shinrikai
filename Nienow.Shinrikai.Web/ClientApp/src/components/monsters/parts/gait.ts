import { clamp, frac, smooth } from './space'

/*
 * Marcha dos quadrúpedes em canvas, com memória: o pé apoiado anda junto com o chão, então não patina em velocidade nenhuma, nem
 * ao arrancar ou parar. Ao parar, as patas no ar terminam o passo e as que ficaram longe voltam ao lugar uma de cada vez.
 */
export type Limb = 'foreN' | 'foreF' | 'hindN' | 'hindF'
/** N é o lado de cá; F, o de lá. */
export const LIMBS: Limb[] = ['foreN', 'foreF', 'hindN', 'hindF']
/** Uma pata: q é quanto da fase aérea já passou, ou null com o pé no chão; p, em que ponto do ciclo está; load, o peso nela. */
export interface Leg { name: Limb; x: number; q: number | null; from: number; to: number; last: number; since: number; p: number; load: number }
/** home: o meio da passada, contado da pose do desenho. foot: o que o esqueleto precisa de cada pé. */
interface Style<Foot> { cycle: number; duty: number; stride: number; phase: Record<Limb, number>; home?: Record<Limb, number>; foot(leg: Leg, speed: number): Foot }

export function createWalk<Foot>({ cycle, duty, stride, phase, home, foot }: Style<Foot>) {
  /** Do instante em que a pata sai do chão até pousar, em segundos. */
  const swing = (1 - duty) * cycle
  /** Velocidade do chão no passo cheio. */
  const top = (2 * stride) / (duty * cycle)
  const legs = LIMBS.map((name): Leg => ({ name, x: 0, q: null, from: 0, to: 0, last: 1, since: 9, p: 0, load: 1 }))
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
    /** Pousa a pata em x de uma vez: o ataque a tirou da marcha. */
    plant: (limb: Limb, x: number) => void Object.assign(legs.find((l) => l.name === limb)!, { x, q: null, since: 0 }),
    /** going: se ele anda; brake: para de uma vez, sem arrumar as patas; rate: o ritmo, mais lento quando ferido. */
    step(time: number, going: boolean, brake = false, rate = 1) {
      const dt = time * rate
      gait.rate = rate
      gait.landed = []
      gait.lifted = []
      gait.pace = clamp(gait.pace + (going ? dt / 2.4 : -dt / (brake ? 0.45 : 1.5)))
      gait.speed = smooth(0, 1, gait.pace)
      gait.flow = top * gait.speed * rate
      const stepping = going || (!brake && gait.pace > 0.3)
      if (stepping) gait.walk += dt / cycle
      for (const leg of legs) {
        leg.since += dt
        leg.p = frac(gait.walk + 1 - phase[leg.name])
        // O peso entra e sai aos poucos: zerar de uma vez dava um tranco no ombro.
        const weight = leg.q === null ? 1 - gait.speed * smooth(0.8, 1, leg.p / duty) : 0
        leg.load += (weight - leg.load) * (1 - Math.exp(-dt / 0.09))
        if (leg.q === null) {
          leg.x -= gait.flow * time
          if (stepping && leg.p >= duty) {
            lift(leg, ((home?.[leg.name] ?? 0) + stride) * smooth(0, 1, gait.pace + (going ? 0.4 : -0.2)), swing)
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
        const m = -top * gait.speed * leg.last
        leg.x = (2 * b - 3 * a + 1) * leg.from + (b - 2 * a + q) * m + (3 * a - 2 * b) * leg.to + (b - a) * m
      }
      if (stepping || brake || legs.some((l) => l.q !== null || l.since < 0.12)) return
      const stray = legs.reduce((far, l) => (Math.abs(l.x) > Math.abs(far.x) ? l : far))
      if (Math.abs(stray.x) > 9) lift(stray, 0, 0.85)
    },
    feet: () => Object.fromEntries(legs.map((leg) => [leg.name, foot(leg, gait.speed)])) as Record<Limb, Foot>,
  }
  return gait
}
