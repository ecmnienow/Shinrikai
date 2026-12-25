import { clamp, lerp, ramp } from '../body/kin'
import type { Ink } from './ink'
import { flex, grip, limb, outline, parse, skinned, type Skin } from './skin'
import type { Bone, Frame } from './skeleton'
import { apply } from './space'
import { TRACE } from './trace'
import { headRelief } from './volume'

/*
 * Juba: cada mecha nasce presa à cabeça ou ao pescoço e só se solta depois da raiz. Dali para a ponta, cada ponto mistura a
 * pose de agora com a de um instante atrás, mais a onda do vento quente que sobe da lava.
 */
/** Raiz de cada mecha, na ordem do desenho (TRACE.hair). */
const ROOTS = ['M353 139', 'M289 177', 'M349 184', 'M379 174', 'M275 188', 'M319 193', 'M339 198']
/** Parte do comprimento que anda rígida com o que está debaixo da raiz. */
const HELD = 0.24
/** root é a pele em que a mecha nasce; own, quanto cada ponto já segue os ossos dele, e free, quanto já se atrasa e ondula. */
type Lock = { skin: Skin; root: Skin; own: Float64Array; free: Float64Array; seed: number; last: Float64Array[] }
let locks: Lock[] | null = null
const build = (): Lock[] => Object.values(TRACE.hair).map((d, i) => {
  const ys = parse(d).xy.map((p) => p[1])
  const bones: Bone[] = Math.max(...ys) - Math.min(...ys) < SHORT && parse(d).xy[0][0] > 340 ? ['neck2'] : ['collar', 'neck1', 'neck2', 'skull']
  // Por cima da pele, e não através dela.
  const skin = skinned(d, bones.map(limb), 3, (x, y, z) => Math.max(z, headRelief(x, y, z) + 3))
  // Os mesmos ossos e pesos da pele da cabeça (rig.ts): a raiz não escorrega sobre ela.
  const root = skinned(ROOTS[i], (['collar', 'neck1', 'neck2', 'skull', 'jaw'] as const).map(limb), 4, headRelief)
  const far = Array.from({ length: skin.rest.length / 3 }, (_, k) => Math.hypot(skin.rest[k * 3] - root.rest[0], skin.rest[k * 3 + 1] - root.rest[1]))
  const top = Math.max(...far)
  const along = (from: number, to: number) => Float64Array.from(far, (v) => ramp(v / top, from, to))
  return { skin, root, own: along(HELD, HELD + 0.4), free: along(HELD, 1.1), seed: i * 1.7, last: [0, 1].map(() => new Float64Array(skin.rest.length)) }
})
const SLACK = 14
/** Mecha curta da nuca pende só do pescoço: presa também à cabeça, ela esticaria em agulha quando esta cai. */
const SHORT = 50
export const LOCKS = Object.keys(TRACE.hair).length

export function drawMane(ink: Ink, t: number, frames: Frame[], ash: number) {
  locks ??= build()
  locks.forEach(({ skin, root, own, free, seed, last }, l) => {
    last.forEach((buffer, k) => buffer.set(flex(skin, frames[k + 1]).p))
    const { p, rest } = flex(skin, frames[0])
    const held = grip(root, frames[0])
    const air = 1 - 0.6 * ash
    for (let i = 0; i < free.length; i++) {
      const u = free[i]
      const [late, later] = [clamp(u * 2), clamp(u * 2 - 1)]
      const flow = u * u * air
      const [dx, dy] = [5.5 * Math.sin(t * 2.1 - u * 3.4 + seed), 4.5 * Math.cos(t * 1.7 - u * 3 + seed * 1.3)]
      const drag = [0, 1, 2].map((c) => lerp(lerp(p[i * 3 + c], last[0][i * 3 + c], late), last[1][i * 3 + c], later) - p[i * 3 + c])
      // Num tranco a mecha estica até o comprimento dela e não mais: sem isso, viraria fio.
      const hold = SLACK / (SLACK + Math.hypot(...drag))
      const fixed = apply(held, [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]])
      for (let c = 0; c < 3; c++) p[i * 3 + c] = lerp(fixed[c], p[i * 3 + c], own[i]) + drag[c] * hold + flow * (c === 0 ? dx : c === 1 ? dy : 0)
    }
    ink.d(`mane.${l}`, outline(skin))
  })
}
