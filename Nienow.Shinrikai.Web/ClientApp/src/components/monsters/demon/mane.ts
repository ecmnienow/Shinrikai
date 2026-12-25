import type { Pt } from '../../battle/art'
import { clamp, cos, lerp, ramp, sin, type V3 } from '../body/kin'
import type { Ink } from './ink'
import { flex, grip, nape, outline, parse, skinned, type Skin } from './skin'
import type { Bone, Frame } from './skeleton'
import { apply, lift, project, rotate } from './space'
import { behind } from './throat'
import { lineAt } from './torso'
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
type Lock = { skin: Skin; root: Skin; home: Float64Array; own: Float64Array; free: Float64Array; seed: number; last: Float64Array[] }
let locks: Lock[] | null = null
const build = (): Lock[] => Object.values(TRACE.hair).map((d, i) => {
  const ys = parse(d).xy.map((p) => p[1])
  const bones: Bone[] = Math.max(...ys) - Math.min(...ys) < SHORT && parse(d).xy[0][0] > 340 ? ['neck2'] : ['collar', 'neck1', 'neck2', 'skull']
  // Por cima da pele, e não através dela.
  const skin = skinned(d, bones.map(nape), 3, (x, y, z) => Math.max(z, headRelief(x, y, z) + 3))
  // Os mesmos ossos e pesos da pele da cabeça (rig.ts): a raiz não escorrega sobre ela.
  const root = skinned(ROOTS[i], (['collar', 'neck1', 'neck2', 'skull', 'jaw'] as const).map(nape), 4, headRelief)
  const far = Array.from({ length: skin.rest.length / 3 }, (_, k) => Math.hypot(skin.rest[k * 3] - root.rest[0], skin.rest[k * 3 + 1] - root.rest[1]))
  const top = Math.max(...far)
  const along = (from: number, to: number) => Float64Array.from(far, (v) => ramp(v / top, from, to))
  return { skin, root, home: skin.rest.slice(), own: along(HELD, HELD + 0.4), free: along(HELD, 1.1), seed: i * 1.7, last: [0, 1].map(() => new Float64Array(skin.rest.length)) }
})
const SLACK = 14
/** Mecha curta da nuca pende só do pescoço: presa também à cabeça, ela esticaria em agulha quando esta cai. */
const SHORT = 50
/** De lado, as mechas do ombro de lá dão a volta por trás do pescoço; o gancho solto da papada some, e a mecha que desce pelo peito encurta. */
export const FAR = [1, 4]
const TUCKED: Record<number, number> = { 2: 1, 6: 0.35 }
export const LOCKS = Object.keys(TRACE.hair).length

/**
 * De lado, o que era a sombra atrás das mechas fica à vista, e só preto não lê como cabelo: cópias das mechas do desenho a preenchem. Cada
 * uma sai de baixo da original (of) e anda para trás e para cima, em unidades da cabeça, girando em volta da raiz; near é o quanto está perto.
 */
type Strand = { of: number; back: number; up: number; turn: number; size: number; near: number }
/** Da mais funda à mais próxima. */
const STRANDS: Strand[] = [
  { of: 0, back: 28, up: 1, turn: -11, size: 1.04, near: 0.5 },
  { of: 3, back: 8, up: -6, turn: -16, size: 1.3, near: 0.62 },
  { of: 0, back: 16, up: 1, turn: -5, size: 1.02, near: 0.68 },
  { of: 0, back: 1, up: -11, turn: -30, size: 0.62, near: 0.56 },
]
export const STRAND_COUNT = STRANDS.length
/** Do focinho para a nuca e da garganta para a testa, com a cabeça em repouso. */
const [BACK, CROWN]: V3[] = [[0.41, 0.91, 0], [0.91, -0.41, 0]]
function drawStrands(ink: Ink, frame: Frame) {
  const out = ramp(frame.side, 0.3, 0.8)
  ink.show('strands', out > 0)
  if (!out) return
  const [back, up] = [BACK, CROWN].map((axis) => rotate(frame.skull, axis))
  STRANDS.forEach((strand, k) => {
    const { skin, root } = locks![strand.of]
    const [x0, y0, z0] = apply(grip(root, frame), [root.rest[0], root.rest[1], root.rest[2]])
    const size = lerp(1, strand.size, out)
    const [c, s] = [cos(strand.turn * out) * size, sin(strand.turn * out) * size]
    const [dx, dy] = [0, 1].map((axis) => out * (strand.back * back[axis] + strand.up * up[axis]))
    const p = skin.p.slice()
    for (let i = 0; i < p.length; i += 3) {
      const [x, y] = [p[i] - x0, p[i + 1] - y0]
      p.set([x0 + c * x - s * y + dx, y0 + s * x + c * y + dy, z0], i)
    }
    const d = outline({ ...skin, p })
    for (const key of [`strand.${k}.back`, `strand.${k}`]) ink.d(key, d)
    ink.fade(`strand.${k}`, strand.near)
  })
}

/** edge é a beirada da garganta: as mechas do ombro de lá não passam dela, ou apareceriam nas frestas das escamas. */
export function drawMane(ink: Ink, t: number, frames: Frame[], ash: number, edge: Pt[]) {
  locks ??= build()
  const { side } = frames[0]
  locks.forEach(({ skin, root, home, own, free, seed, last }, l) => {
    if (FAR.includes(l)) for (let i = 0; i < home.length; i += 3) skin.rest[i] = behind([home[i], home[i + 1]], side)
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
    if (side && FAR.includes(l)) for (let i = 0; i < p.length; i += 3) {
      const [x, y] = project([p[i], p[i + 1], p[i + 2]])
      const [last, foot, left] = [lineAt(edge, y), edge[edge.length - 1][1], ramp(side, 0.26, 0.08)]
      p.set(lift(last - Math.max(0, last - x) * left, y - Math.max(0, y - foot + 14) * (1 - left), p[i + 2]), i)
    }
    const tucked = TUCKED[l] ? TUCKED[l] * ramp(side, 0.2, 0.55) : 0
    if (tucked) {
      const at = apply(held, [root.rest[0], root.rest[1], root.rest[2]])
      for (let i = 0; i < p.length; i++) p[i] = lerp(p[i], at[i % 3], tucked)
    }
    ink.d(`mane.${l}`, tucked > 0.75 || (FAR.includes(l) && side > 0.24) ? '' : outline(skin))
  })
  drawStrands(ink, frames[0])
}
