import { createWalk, type Leg, type Limb } from '../parts/gait'
import { clamp, lerp, smooth } from './space'

export { LIMBS, type Limb } from '../parts/gait'

/** O que o esqueleto precisa de cada pé: avanço, altura, calcanhar, quanto os dedos querem pender e o peso nele. */
export interface Foot { x: number; y: number; pitch: number; toes: number; load: number; planted: boolean; since: number }

const DUTY = 0.67
const LIFT = { fore: 48, hind: 38 }
export const PHASE: Record<Limb, number> = { hindN: 0, foreN: 0.24, hindF: 0.5, foreF: 0.74 }

/** A marcha do dragão da terra. */
export const createGait = () => createWalk({ cycle: 3.5, duty: DUTY, stride: 76, phase: PHASE, foot: footOf })
export type Gait = ReturnType<typeof createGait>

function footOf({ name, x, q, from, to, p, load, since }: Leg, speed: number): Foot {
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
