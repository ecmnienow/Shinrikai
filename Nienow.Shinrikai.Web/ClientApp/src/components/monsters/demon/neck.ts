import type { Pt } from '../../battle/art'
import { clamp, lerp, minus, p2, plus, ramp, size, smooth, times, unit, type V3 } from '../body/kin'
import type { Ink } from './ink'
import { HUES, lit } from './look'
import type { Frame } from './skeleton'
import { apply, lift, project, rotate } from './space'
import { lineAt } from './torso'

/*
 * Pescoço: um tubo que sai de entre os ombros e entra no crânio por trás. Com a cabeça erguida ele fica curto e grosso,
 * escondido pela juba; quando ela baixa, ele se arqueia, estica e afina. A nuca é a da referência de costas: escamas
 * sobrepostas como telhas, de ponta curta deitada para o corpo, e um veio de lava farpado ao lado delas.
 */
const ROOT = lift(326, 216, 4)
const SKULL = lift(343, 132, 42)
/** Por onde ele sai dos ombros e como entra na cabeça. */
const RISE: V3 = unit([0.3, -1, 0])
const ENTRY: V3 = unit([-0.6, -0.8, 0])
const N = 20
/** Comprimento em repouso e meia grossura nele, da raiz ao crânio. */
const LENGTH = 100
const GIRTH = [40, 36, 30, 22]

/**
 * Quanto a nuca está aberta: 0 enquanto a cabeça está perto da pose do desenho, que a esconde na juba, e 1 com ela caída. O
 * que há nela não vem do desenho: até a queda, só o preto do tubo aparece.
 */
export const bareNape = (slim: number) => ramp(slim, 0.78, 0.64)
type Ring = { at: V3; along: V3; back: V3; half: number }
function rings(f: Frame): Ring[] {
  const [a, b] = [apply(f.collar, ROOT), apply(f.skull, SKULL)]
  const span = size(minus(b, a))
  const [out, into] = [times(rotate(f.collar, RISE), span * 1.15), times(rotate(f.skull, ENTRY), span * 0.95)]
  const at = (u: number): V3 => {
    const [u2, u3] = [u * u, u * u * u]
    return [0, 1, 2].map((c) => (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * out[c] + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * into[c]) as V3
  }
  const points = Array.from({ length: N + 1 }, (_, k) => at(k / N))
  const long = points.slice(1).reduce((sum, p, k) => sum + size(minus(p, points[k])), 0)
  // Esticado, afina.
  const slim = clamp((LENGTH / long) ** 1.5, 0.5, 1.05)
  return points.map((p, k) => {
    const along = unit(minus(points[Math.min(N, k + 1)], points[Math.max(0, k - 1)]))
    const g = (k / N) * (GIRTH.length - 1)
    const i = Math.min(GIRTH.length - 2, Math.floor(g))
    return { at: p, along, back: unit([-along[1], along[0], 0]), half: slim * lerp(GIRTH[i], GIRTH[i + 1], g - i) }
  })
}

/** Telhas da nuca, da raiz ao crânio: a de cima cobre a raiz da de baixo. */
const TILES = [0.12, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.88]
/** Placas do lado: onde ficam ao longo do pescoço e do meio (0) à nuca (1). */
const LEAVES = [[0.38, 0.06], [0.54, 0.08], [0.7, 0.08], [0.86, 0.06], [0.46, -0.24], [0.62, -0.24], [0.78, -0.22]]
export const NECK_TILES = TILES.length
export const NECK_LEAVES = LEAVES.length
/** Farpas do veio: a altura em que saem e o lado, para a nuca (1) ou para a garganta (-1). */
const BARBS = [[0.86, 1], [0.78, -1], [0.69, 1], [0.61, -1], [0.52, 1], [0.45, -1]]
const VEIN = 0.5

export type Neck = ReturnType<typeof neckOf>
/** O pescoço posado: onde cai cada ponto dele e o quanto afinou (slim, 1 com a cabeça erguida). */
export function neckOf(f: Frame) {
  const tube = rings(f)
  const slim = tube[0].half / GIRTH[0]
  const aside = ramp(f.side, 0.5, 0.95)
  // Até a queda, o lado da nuca fica rente à juba: cheio, ele seria uma corcunda preta atrás dela.
  const nape = lerp(0.5, 1, bareNape(slim))
  /** Ponto do tubo: u da raiz (0) ao crânio (1), v da garganta (-1) à nuca (1), e out para fora dela. */
  const on = (u: number, v: number, out = 0): Pt => {
    const k = clamp(Math.floor(u * N), 0, N - 1)
    const s = u * N - k
    const [a, b] = [tube[k], tube[k + 1]]
    const away = lerp(a.half, b.half, s) * v * (v > 0 ? nape : 1) + out
    return project([0, 1, 2].map((c) => lerp(a.at[c], b.at[c], s) + lerp(a.back[c], b.back[c], s) * away) as V3)
  }
  return { tube, on, slim, aside }
}

/** front é a beirada da garganta de lado, que o tubo não passa. */
export function drawNeck(ink: Ink, { tube, on, slim, aside }: Neck, front: Pt[] | null, { ember, ash, lava }: { ember: number; ash: number; lava: string }) {
  const half = (u: number) => lerp(tube[0].half, tube[N].half, u)
  /** Folha: de root à ponta pelo lado de fora e de volta pelo de dentro. */
  const leaf = (outer: Pt[], tip: Pt, inner: Pt[]) => `M${p2(outer[0])}${smooth([...outer, tip])}${smooth([tip, ...inner, outer[0]])}Z`
  const tone = (u: number, v: number) => lit(HUES.scale(190), unit(plus(times(tube[Math.round(u * N)].back, v), [0, 0, Math.sqrt(1 - v * v)])), ember, ash)

  const steps = Array.from({ length: N + 1 }, (_, k) => k / N)
  // De lado a nuca é mais cheia: sem isso, o fundo apareceria entre a cabeça e as mechas.
  const [nape, throat] = [1, -1].map((v) => steps.map((u) => on(u, v, v > 0 ? 12 * aside : 0)))
  if (front) throat.forEach((p) => (p[0] = Math.max(p[0], lineAt(front, p[1]) + 2)))
  ink.d('neck.ink', `M${p2(nape[0])}${smooth(nape)}L${p2(throat[N])}${smooth(throat.reverse())}Z`)
  const open = bareNape(slim)
  ink.show('neck.nape', open > 0)
  ink.fade('neck.nape', open)
  if (!open) return
  let rim = ''
  TILES.forEach((u, i) => {
    const [b, h] = [0.16, half(u) * 0.34]
    const outer = [on(u + b * 0.6, 0.68), on(u + b * 0.34, 0.98), on(u - b * 0.12, 1, h * 0.36)]
    const tip = on(u - b * 0.86, 1, h)
    ink.d(`neck.tile.${i}`, leaf(outer, tip, [on(u - b * 0.5, 0.98), on(u - b * 0.22, 0.8)]))
    ink.d(`neck.face.${i}`, leaf([on(u + b * 0.38, 0.75), on(u + b * 0.2, 0.92), on(u - b * 0.16, 1, h * 0.1)], on(u - b * 0.64, 1, h * 0.62), [on(u - b * 0.36, 0.96), on(u - b * 0.12, 0.82)]))
    ink.tint(`neck.face.${i}`, tone(u, 0.75))
    rim += `M${p2(outer[1])}${smooth([...outer.slice(1), tip])}${smooth([tip, on(u - b * 0.5, 0.98)])}`
  })
  ink.d('neck.rim', rim)
  LEAVES.forEach(([u, v], i) => {
    const [l, w] = [0.12, 0.17]
    ink.d(`neck.leaf.${i}`, leaf([on(u + l * 0.75, v), on(u + l * 0.3, v + w), on(u - l * 0.4, v + w * 0.8)], on(u - l * 1.2, v + w * 0.3), [on(u - l * 0.35, v - w * 0.7), on(u + l * 0.35, v - w * 0.8)]))
    ink.tint(`neck.leaf.${i}`, tone(u, v))
  })
  // As farpas do veio apontam para o corpo.
  const wide = (u: number) => open * 0.095 * Math.sin(Math.PI * clamp((u - 0.26) / 0.7)) ** 0.7
  const edge = (side: number) => {
    const line = steps.filter((u) => u > 0.27 && u < 0.95).map((u): [number, Pt[]] => [u, [on(u, VEIN + side * wide(u))]])
    const barbs = BARBS.filter(([, s]) => s === side).map(([u]): [number, Pt[]] => [u, [on(u, VEIN + side * wide(u)), on(u - 0.12, VEIN + side * (wide(u) + 0.17 * open)), on(u - 0.055, VEIN + side * wide(u - 0.055))]])
    const inside = (u: number) => barbs.some(([at]) => u < at && u > at - 0.055)
    return [...line.filter(([u]) => !inside(u)), ...barbs].sort((a, b) => b[0] - a[0]).flatMap(([, points]) => points)
  }
  ink.d('neck.vein', `M${[on(0.96, VEIN), ...edge(1), on(0.25, VEIN - 0.03), ...edge(-1).reverse()].map(p2).join('L')}Z`)
  ink.tint('neck.vein', lava)
}
