import { createWalk, type Leg, type Limb } from '../parts/gait'
import { clamp, lerp, smooth } from '../parts/space'
import { LEGS } from './bones'

/** O que o esqueleto precisa de cada pé: avanço, altura, calcanhar erguido, quanto os dedos pendem no ar e o peso nele. */
export interface Foot { x: number; y: number; heel: number; toes: number; load: number; planted: boolean; since: number; q: number }

const DUTY = 0.68
/** A de trás de cá sai primeiro, porque na pose do desenho ela já está no fim do apoio; depois, a da frente do mesmo lado. */
export const PHASE: Record<Limb, number> = { hindN: 0.32, foreN: 0.57, hindF: 0.82, foreF: 0.07 }
const home = Object.fromEntries(Object.entries(LEGS).map(([limb, { home }]) => [limb, home])) as Record<Limb, number>

/** A marcha do dragão de Gales. */
export const createGait = () => createWalk({ cycle: 3.1, duty: DUTY, stride: 78, phase: PHASE, home, foot: footOf })
export type Gait = ReturnType<typeof createGait>

function footOf({ name, x, q, from, to, p, load, since }: Leg, speed: number): Foot {
  if (q === null) return { x, y: 0, heel: 22 * speed * smooth(0.72, 1, p / DUTY), toes: 0, load, planted: true, since, q: 0 }
  const big = lerp(0.4, 1, clamp(Math.abs(to - from) / 120))
  return {
    x,
    y: -(name.startsWith('fore') ? 58 : 46) * big * Math.sin(Math.PI * q ** 0.82) ** 1.5,
    heel: q < 0.26 ? lerp(22 * speed, 34 * big, smooth(0, 0.26, q)) : big * (lerp(34, -10, smooth(0.26, 0.8, q)) + 10 * smooth(0.82, 1, q)),
    toes: big * (30 * smooth(0, 0.3, q) - 44 * smooth(0.35, 0.8, q) + 14 * smooth(0.84, 1, q)),
    load,
    planted: false,
    since: 0,
    q,
  }
}
