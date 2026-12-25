import type { Pt } from '../../battle/art'
import { clamp, lerp, p2, ramp, smooth, type V3 } from '../body/kin'
import { carve, dense } from './curve'
import { flex, parse, pinned, type Limb, type Skin } from './skin'
import type { Frame } from './skeleton'
import { lift, project } from './space'
import { TRACE } from './trace'

/*
 * Tronco: um corpo só. A frente é o desenho; o flanco e as costas, que ele não mostra, moram na mesma superfície e aparecem
 * quando ela vira. Cada placa some quando passa para o lado de lá.
 */
/** Seções do tronco em pé: altura, meio, meia largura, e até onde ele vai para a frente e para trás. */
const RINGS = [[200, 286, 44, 56, -44], [228, 276, 56, 72, -52], [255, 270, 58, 75, -54], [285, 268, 53, 69, -48], [315, 270, 46, 61, -42], [345, 276, 43, 53, -42], [375, 282, 43, 45, -46], [405, 288, 46, 37, -52], [436, 292, 48, 27, -56]]
export function sectionAt(y: number) {
  const k = clamp(RINGS.findIndex((r) => r[0] > y) - 1, 0, RINGS.length - 2)
  const last = y >= RINGS[RINGS.length - 1][0]
  const [a, b] = last ? [RINGS[RINGS.length - 2], RINGS[RINGS.length - 1]] : [RINGS[k], RINGS[k + 1]]
  const u = clamp((y - a[0]) / (b[0] - a[0]))
  const [middle, wide, front, back] = [1, 2, 3, 4].map((c) => lerp(a[c], b[c], u))
  return { middle, wide, deep: (front - back) / 2, heart: (front + back) / 2 }
}
/** Quanto o peito cresce na tela por estar mais perto de nós do que o plano do desenho. */
const NEAR = 1.068
/** Laços do tronco no desenho; os outros são das pernas. */
const TORSO: Record<string, number[]> = { ink: [0, 1], scale: [0, 1, 2, 3, 4, 5, 6, 13, 15, 17], shine: [], lava: [0, 1], plate: [4, 5, 8, 10, 12, 15, 16, 17, 18] }
/** Lascas em volta de cada ombro: vão com ele, como a ombreira. */
const SHOULDER = { L: [3, 7, 11], R: [0, 1, 2, 6, 9, 13, 14] }
const loopsIn = (d: string) => d.split(/(?=[Mm])/)
const chips = (side: 'L' | 'R') => ({ plate: loopsIn(TRACE.trunk.plate).filter((_, l) => SHOULDER[side].includes(l)).join('') })
export const SHOULDER_ART = { L: chips('L'), R: chips('R') }
const split = (inside: boolean) => Object.fromEntries(Object.entries(TRACE.trunk).map(([layer, d]) => [layer, layer === 'plate' && !inside ? '' : loopsIn(d).filter((_, l) => TORSO[layer].includes(l) === inside).join('')]))
export const TORSO_ART = split(true)
export const LEGS_ART = split(false)
/** A última placa da barriga: de lado ela segue a fileira da cauda, e não o peito, que gira mais. */
export const HEM_ART = { plate: loopsIn(TRACE.trunk.plate)[18] }
/**
 * As placas da frente cortadas no meio do peito: de lado, a metade de lá some inteira em vez de se amontoar na beirada. De frente
 * valem as inteiras, sem emenda.
 */
/** Quanto um ponto do desenho está para cá (positivo) ou para lá do meio do peito. */
const beside = ([x, y]: Pt) => 340 + (x - 340) / NEAR - sectionAt(330 + (y - 330) / NEAR).middle
export const halved = (d: string) => {
  const { xy, on, ends } = parse(d)
  return [-1, 1].flatMap((side) => carve([dense(xy, on, 0, ends[0], 3)], (p) => side * beside(p) + 0.5, ([, y]) => y).filter((l) => l.length > 2).map((l) => `M${l.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`)).join('')
}
/** Um risco que passa de uma metade para a outra. */
export const straddles = (d: string) => {
  const sides = parse(d).xy.map(beside)
  return Math.min(...sides) < 0 && Math.max(...sides) > 0
}
const HALVES = Object.fromEntries((['scale', 'plate'] as const).map((layer) => [layer, loopsIn(TORSO_ART[layer]).map(halved)]))
export const HALVES_ART = Object.fromEntries(Object.entries(HALVES).map(([layer, list]) => [layer, list.join('')]))
/** De que placa do desenho saiu cada pedaço: os da mesma pegam a mesma luz, ou o corte apareceria. */
export const HALVES_OF = Object.fromEntries(Object.entries(HALVES).map(([layer, list]) => [layer, list.flatMap((d, k) => (d ? loopsIn(d).map(() => k) : []))]))
/** O contorno do tronco, folgado: o que cai fora dele é perna. */
const REGION: Pt[] = [[196, 190], [424, 190], [424, 300], [350, 322], [334, 372], [312, 420], [290, 446], [262, 424], [240, 384], [214, 320]]
export function onTorso(d: string) {
  const { xy } = parse(d)
  const [x, y] = xy.reduce(([a, b], p) => [a + p[0] / xy.length, b + p[1] / xy.length], [0, 0])
  let inside = false
  for (let i = 0, j = REGION.length - 1; i < REGION.length; j = i++) {
    const [[ax, ay], [bx, by]] = [REGION[i], REGION[j]]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return inside
}

/** Onde o perfil põe a profundidade zero: x do perfil = PROFILE - z. */
const PROFILE = 276
/** Ponto do flanco de cá, dado como se vê com o tronco de lado: x cresce para as costas. out afasta da pele. */
export function flank(x: number, y: number, out = 0): V3 {
  const { middle, wide, deep, heart } = sectionAt(y)
  const s = clamp((PROFILE - x - heart) / deep, -1, 1)
  return [middle + (wide + out) * Math.sqrt(1 - s * s), y, PROFILE - x]
}
const SPOKES = 14
export const tube = (limbs: Limb[]) => pinned(RINGS.flatMap(([y]) => {
  const { middle, wide, deep, heart } = sectionAt(y)
  return Array.from({ length: SPOKES }, (_, i): V3 => {
    const a = (i / SPOKES) * Math.PI * 2
    return [middle + (wide - 3) * Math.sin(a), y, heart + (deep - 1) * Math.cos(a)]
  })
}), limbs)
/**
 * Silhueta do corpo liso na tela, os dois lados: o que fecha o vão entre a frente, que vira de quina, e as costas. heights é a altura do
 * meio de cada seção: a do ponto mais de fora salta quando ele troca de raio.
 */
export function tubeSides(skin: Skin, f: Frame): { left: Pt[]; right: Pt[]; heights: number[] } {
  const { p } = flex(skin, f)
  const [left, right]: [Pt[], Pt[]] = [[], []]
  const heights: number[] = []
  for (let r = 0; r < RINGS.length; r++) {
    const seen = Array.from({ length: SPOKES }, (_, i): Pt => project([p[(r * SPOKES + i) * 3], p[(r * SPOKES + i) * 3 + 1], p[(r * SPOKES + i) * 3 + 2]]))
    left.push(seen.reduce((a, b) => (b[0] < a[0] ? b : a)))
    right.push(seen.reduce((a, b) => (b[0] > a[0] ? b : a)))
    heights.push(seen.reduce((sum, [, y]) => sum + y / SPOKES, 0))
  }
  return { left, right, heights }
}
export const tubeEdge = (left: Pt[], right: Pt[]) => `M${p2(left[0])}L${p2(left[1])}${smooth(left.slice(1))}L${p2(right[right.length - 1])}${smooth([...right].reverse())}Z`
/** Onde uma linha que desce, ponto a ponto, está na altura y. */
export const lineAt = (line: Pt[], y: number) => {
  if (y >= line[line.length - 1][1]) return line[line.length - 1][0]
  const k = Math.max(0, line.findIndex((p) => p[1] > y) - 1)
  const [[ax, ay], [bx, by]] = [line[k], line[k + 1]]
  return lerp(ax, bx, clamp((y - ay) / (by - ay || 1)))
}

/** Para onde a pele olha em cada laço, no repouso: é o que diz se ele está à vista ou já passou para o lado de lá. */
const outward = new WeakMap<Skin, { n: V3; bone: number }[]>()
/** Quanto cada laço olha para nós, de -1 a 1. */
export function faced(skin: Skin, f: Frame): number[] {
  if (!outward.has(skin)) {
    outward.set(skin, skin.ends.map((end, l) => {
      const start = l ? skin.ends[l - 1] : 0
      const [x, y, z] = [0, 1, 2].map((c) => {
        let sum = 0
        for (let i = start; i < end; i++) sum += homeOf(skin)[i * 3 + c]
        return sum / (end - start)
      })
      const { middle, wide, deep, heart } = sectionAt(y)
      // Espinho das costas: um plano no meio do corpo, visto de lado.
      const spike = Math.abs(z - heart) > deep
      return { n: spike ? [1, 0, 0] : [(x - middle) / (wide * wide), 0, (z - heart) / (deep * deep)], bone: skin.bone[Math.floor((start + end) / 2) * 3] }
    }))
  }
  const mats = skin.rig(f)
  return outward.get(skin)!.map(({ n, bone }) => (mats[bone][8] * n[0] + mats[bone][10] * n[2]) / Math.hypot(n[0], n[2]))
}

/** Laços que já têm algum ponto do lado de lá: um traço fino some inteiro, em vez de sobrar encolhido na beirada. */
export const crossed = new WeakMap<Skin, boolean[]>()
const loopOf = ({ ends }: Skin, i: number) => ends.findIndex((end) => i < end)
/** Onde cada ponto está na volta do tronco: a altura, o ângulo e quanto ele passa da seção (a tinta e as placas do ombro passam). */
const wound = new WeakMap<Skin, { home: Float64Array; angle: Float64Array; reach: Float64Array; front: Float64Array; barrel: Float64Array; own: Float64Array }>()
/** Lugar da cintura e do peito entre os ossos do tronco (TRUNK, em rig.ts). */
const [WAIST, CHEST] = [1, 2]
/**
 * Na virada o peito gira muito mais do que a cintura, e o osso mais perto muda de repente na junta dos dois: a borda da placa que passa ali
 * faria um dente. O giro se reparte pela altura, o quanto turned diz.
 */
function spreadTurn({ bone, weight }: Skin, home: Float64Array, own: Float64Array, turned: number) {
  for (let i = 0; i < bone.length; i += 3) {
    const [waist, chest] = [WAIST, CHEST].map((b) => bone.subarray(i, i + 3).indexOf(b))
    if (waist < 0 || chest < 0) continue
    const both = own[i + waist] + own[i + chest]
    // Nunca zero: flex para no primeiro osso sem peso.
    weight[i + chest] = lerp(own[i + chest], both * lerp(0.999, 0.001, ramp(home[i + 1], 285, 345)), turned)
    weight[i + waist] = both - weight[i + chest]
  }
}
/** O repouso do desenho, que a virada altera em rest. */
export const homeOf = (skin: Skin) => wound.get(skin)?.home ?? skin.rest
/**
 * Leva a pele do tronco à pose. O que já passou para o lado de lá se recolhe na beirada: uma placa do meio do peito, vista de lado,
 * mostraria a metade de lá dobrada por cima da de cá. round põe placas e riscos no corpo liso; a tinta, que é o contorno, fica onde está.
 */
export function turnedSkin(skin: Skin, f: Frame, round: boolean, edge?: (y: number) => number) {
  if (!f.side) {
    // De volta de frente, ela é a do desenho: sem isto, guardaria a deformação do último quadro virado.
    skin.rest.set(homeOf(skin))
    if (wound.has(skin)) skin.weight.set(wound.get(skin)!.own)
    return flex(skin, f)
  }
  if (!wound.has(skin)) {
    const n = skin.rest.length / 3
    const [angle, reach] = [new Float64Array(n), new Float64Array(n)]
    const barrel = skin.rest.slice()
    for (let i = 0; i < n; i++) {
      let [x, y, z] = skin.rest.subarray(i * 3, i * 3 + 3)
      const { middle, wide, deep, heart } = sectionAt(y)
      // As placas vão para o corpo liso: cada uma na profundidade dela, ao girar uma passaria por cima da outra.
      if (round) {
        ;[x, y, z] = lift(...project([x, y, z]), heart + deep * Math.sqrt(Math.max(0, 1 - ((x - middle) / wide) ** 2)))
        barrel.set([x, y, z], i * 3)
      }
      const [a, b] = [(x - middle) / wide, (z - heart) / deep]
      angle[i] = Math.atan2(a, b)
      reach[i] = Math.hypot(a, b)
    }
    // A metade de lá vai inteira para a beirada: dobrada, ela riscaria a de cá.
    const front = Float64Array.from({ length: n }, (_, i) => clamp(1 - (skin.rest[i * 3] - sectionAt(skin.rest[i * 3 + 1]).middle) / 12))
    wound.set(skin, { home: skin.rest.slice(), angle, reach, front, barrel, own: skin.weight.slice() })
  }
  const { home, angle, reach, front, barrel, own } = wound.get(skin)!
  const settled = ramp(f.side, 0, 0.2)
  if (round) spreadTurn(skin, home, own, settled)
  const mats = skin.rig(f)
  const gone = new Float64Array(angle.length)
  crossed.set(skin, skin.ends.map(() => false))
  for (let i = 0; i < angle.length; i++) {
    const { middle, wide, deep, heart } = sectionAt(home[i * 3 + 1])
    const m = mats[skin.bone[i * 3]]
    // A beirada do lado de lá: onde a pele fica de perfil para nós.
    const limit = Math.atan2(-m[10] / deep, m[8] / wide)
    const past = m[8] > 0.05 && angle[i] < limit && angle[i] > limit - Math.PI
    // Aos poucos, ou o ponto saltaria ao cruzar a beirada.
    gone[i] = past ? 1 : m[8] > 0.05 ? ramp(angle[i] - limit, 0.35, 0) : 0
    // O ombro de lá passa da seção do peito: de frente ele alarga o corpo, e de lado sumiria atrás dele.
    const far = lerp(reach[i], Math.min(reach[i], 0.98), f.loose)
    // Rente à beirada, o traço fino já escaparia do corpo.
    if (past || (m[8] > 0.05 && Math.abs(angle[i] - limit) < 0.26)) crossed.get(skin)![loopOf(skin, i)] = true
    for (let c = i * 3; c < i * 3 + 3; c++) skin.rest[c] = lerp(home[c], barrel[c], settled)
    if (!past) continue
    skin.rest[i * 3] = middle + wide * far * Math.sin(limit)
    skin.rest[i * 3 + 2] = heart + deep * far * Math.cos(limit)
  }
  flex(skin, f)
  if (!edge) return skin
  // A metade de lá se estreita até a beirada do corpo e some nela; no fim, o corte da de cá acompanha essa beirada.
  const [hold, near] = [ramp(f.side, 0.04, 0.2), ramp(f.side, 0.72, 0.95)]
  for (let i = 0; i < front.length; i++) {
    const [x, y] = project([skin.p[i * 3], skin.p[i * 3 + 1], skin.p[i * 3 + 2]])
    const last = edge(y) + 3
    const kept = lerp(x, lerp(Math.max(x, last), last, gone[i]), hold)
    skin.p.set(lift(lerp(kept, Math.max(last, lerp(kept, last, front[i])), near), y, skin.p[i * 3 + 2]), i * 3)
  }
  return skin
}
/** Leva uma placa do flanco à pose. Ela cresce do lugar dela enquanto se vira para nós: inteira de uma vez, saltaria para fora das costas. */
export function sprouted(skin: Skin, f: Frame) {
  const [n] = faced(skin, f)
  if (n <= 0.02) return null
  const { p } = flex(skin, f)
  const grown = ramp(n, 0.02, 0.34)
  if (grown < 1) for (let i = p.length - 1; i > 2; i--) p[i] = lerp(p[i % 3], p[i], grown)
  return skin
}
