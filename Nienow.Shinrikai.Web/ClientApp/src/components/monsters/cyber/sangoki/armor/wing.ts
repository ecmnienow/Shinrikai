import { angleOf, noise, pt, samples, type Pt } from '../../../../battle/art'
import { fingerAt, FOLDED, OPEN, SHOULDER, WING_ROOT, wingJoints, type WingPose } from '../../../Dragon'
import { centroid, go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { back, line, path, swell } from './kit'
import { ring } from './vertebra'

/*
 * Asa na estética do dragão cibernético II, desenhada em cada pose da batida do Dragon: braço blindado, garra em bico no
 * punho, dedos finos de aço com um deles inteiro de plasma, e a membrana escura com as lâminas violeta costuradas. Toda
 * pose dá o mesmo número de pontos, para o SMIL passar de uma a outra.
 */

/** Ponto de um osso: u da raiz (0) à ponta (1), v a distância do eixo, negativa para o lado de cima dos dedos. */
type Bone = (u: number, v: number) => Pt
/** Ponto do painel entre dois dedos: s do de cima (0) ao de baixo (1), r do punho (0) à ponta (1). */
type Web = (s: number, r: number) => Pt

const straight = (a: Pt, b: Pt): Bone => (u, v) => go(lerp(a, b, u), angleOf(a, b), 0, v)
const rig = (pose: WingPose) => {
  const { elbow, wrist, tips } = wingJoints(pose)
  const fingers = tips.map((tip): Bone => (u, v) => go(fingerAt(wrist, tip, u), angleOf(fingerAt(wrist, tip, u - 0.02), fingerAt(wrist, tip, u + 0.02)), 0, v))
  // O último painel vai do dedo de baixo ao dorso, passando rente ao cotovelo.
  const bend: Pt = [2 * elbow[0] - (wrist[0] + WING_ROOT[0]) / 2, 2 * elbow[1] - (wrist[1] + WING_ROOT[1]) / 2]
  const lanes = [...fingers.map((f) => (r: number) => f(r, 0)), (r: number) => lerp(lerp(wrist, bend, r), lerp(bend, WING_ROOT, r), r)]
  const webs = fingers.map((_, i): Web => (s, r) => lerp(lanes[i](r), lanes[i + 1](r), s))
  const spur = webs[3](SPUR, 1.04)
  return { elbow, wrist, fingers, webs, humerus: straight(SHOULDER, elbow), radius: straight(elbow, wrist), spur: straight(elbow, spur), beak: straight(wrist, go(wrist, angleOf(tips[1], wrist), 1)) }
}

// Onde a escora curta divide o último painel.
const SPUR = 0.58
/** Recortes da borda de fuga de cada painel: de s a s, e a fundura. */
const SCALLOPS = [[[0, 1, 0.3]], [[0, 1, 0.23]], [[0, 1, 0.21]], [[0, SPUR, 0.17], [SPUR, 1, 0.13]]]
const reach = (i: number, s: number) => {
  const [a, b, deep] = SCALLOPS[i].find(([, end]) => s <= end) ?? SCALLOPS[i][0]
  return 0.955 - deep * swell((s - a) / (b - a)) ** 1.25
}
/** Lâminas violeta: painel, de s a s, e onde nasce o bico. */
const BLADES = [[0, 0.14, 0.84, 0.3], [1, 0.09, 0.52, 0.2], [1, 0.58, 0.92, 0.42], [2, 0.09, 0.42, 0.24], [2, 0.47, 0.72, 0.4], [2, 0.77, 0.94, 0.3], [3, 0.06, 0.29, 0.26], [3, 0.33, 0.55, 0.42], [3, 0.62, 0.92, 0.55]]
const bladeOf = (webs: Web[], [i, s0, s1, r0]: number[]) => {
  const mid = (s0 + s1) / 2
  const at = (s: number, k: number) => webs[i](mid + (s - mid) * Math.min(1, k * 1.5), r0 + (reach(i, s) - 0.03 - r0) * k)
  const [apex, left, right] = [webs[i](mid, r0), ...[s0, s1].map((s) => [0.22, 0.6, 1].map((k) => at(s, k)))] as [Pt, Pt[], Pt[]]
  const rim = [0.3, 0.55, 0.8].map((u) => at(s0 + (s1 - s0) * u, 1))
  return { whole: [apex, ...left, ...rim, ...back(right)], lit: [apex, ...left, rim[0], webs[i](mid - (s1 - s0) * 0.08, r0 + (reach(i, mid) - r0) * 0.55)] }
}

/** Dedos: meia largura e os trechos de aço e de plasma. */
const FINGERS = [
  { w: 2, steel: [[0.1, 1.05]], plasma: [], cuts: [0.24, 0.42, 0.6, 0.78] },
  { w: 2.3, steel: [[0.05, 0.1], [0.36, 1.04]], plasma: [[0.1, 0.36]], cuts: [0.19, 0.28, 0.46, 0.57, 0.68, 0.79, 0.9] },
  { w: 3, steel: [[0.035, 0.2], [0.94, 1.04]], plasma: [[0.2, 0.94]], cuts: [0.1, 0.28, 0.37, 0.46, 0.55, 0.64, 0.73, 0.82] },
  { w: 2.4, steel: [[0.03, 0.54], [0.86, 1.03]], plasma: [[0.54, 0.86]], cuts: [0.12, 0.21, 0.3, 0.39, 0.47, 0.62, 0.7, 0.78] },
]
const girth = (w: number, u: number) => w * (u < 0.6 ? 0.86 + 0.14 * swell(u / 0.6) : 0.86 * Math.max(0.03, (1.06 - u) / 0.46) ** 0.55)
/** Faixa do osso de u0 a u1, entre as frações a e b da meia largura. */
const strip = (f: Bone, w: (u: number) => number, [u0, u1]: number[], a = -1, b = 1) => {
  const side = (k: number) => samples(6).map((q) => u0 + (u1 - u0) * q).map((u) => f(u, k * w(u)))
  return path([...side(a), ...back(side(b))])
}
const shape = (f: Bone, ps: number[][]) => path(ps.map(([u, v]) => f(u, v)))
const stroke = (f: Bone, ...lines: number[][][]) => lines.map((ps) => line(ps.map(([u, v]) => f(u, v)))).join('')

// Blindagem do braço, do rádio e a garra do punho, no sistema de cada osso; na garra, u é em unidades, para a frente.
const ARM = {
  gun: [[-0.04, -5], [0.06, -7.4], [0.94, -5.6], [1.02, 0], [0.94, 5.4], [0.1, 8.2], [-0.04, 5]],
  plates: [[[0.05, -7], [0.12, -8.6], [0.52, -7.8], [0.6, -4.4], [0.54, -0.8], [0.1, -0.4], [0.04, -3]], [[0.66, -7], [0.9, -6], [0.97, -1], [0.9, 4.6], [0.72, 5.8], [0.62, 1]], [[0.12, 1], [0.54, 0.6], [0.6, 4], [0.54, 7.4], [0.14, 8.6], [0.08, 5]]],
  pane: [[0.19, 2.4], [0.49, 2.1], [0.52, 4], [0.48, 5.9], [0.2, 6.9], [0.16, 4.8]],
}
const FORE = {
  gun: [[0.04, -4], [0.14, -5.4], [0.9, -4.2], [0.98, 0], [0.9, 4.4], [0.12, 5.6], [0.04, 3]],
  plates: [[[0.12, -4.6], [0.18, -6.2], [0.86, -5], [0.94, -2.6], [0.86, -1.4], [0.18, -1.8]], [[0.2, 2.2], [0.8, 1.6], [0.88, 3], [0.78, 5], [0.22, 6.2], [0.14, 4.4]]],
}
const BEAK = {
  top: [[-9, 0], [-7.5, 5.4], [-1, 9.6], [8, 8.4], [16, 2.6], [23, -7.6], [14.6, -2.6], [8, 0.2], [2, -0.8], [-3, -3.4]],
  dark: [[23, -7.6], [14.6, -2.6], [8, 0.2], [2, -0.8], [0.4, -6], [3, -11.4], [9, -9.2], [16, -8.4]],
  heel: [[-9.4, -2], [-3.4, -4.6], [-0.8, -6.4], [1.4, -11], [-4, -11.6], [-8.6, -7.6]],
}

export const wingArt = (pose: WingPose) => {
  const { elbow, fingers, webs, humerus, radius, spur, beak } = rig(pose)
  const width = (i: number) => (u: number) => girth(FINGERS[i].w, u)
  const spurW = (u: number) => 1.9 * (1.04 - u) ** 0.5
  const each = (get: (f: Bone, i: number) => string) => fingers.map(get).join('')
  const bands = (key: 'steel' | 'plasma', a?: number, b?: number) => each((f, i) => FINGERS[i][key].map((span) => strip(f, width(i), span, a, b)).join(''))
  const blades = BLADES.map((b) => bladeOf(webs, b))
  const hem = webs.flatMap((web, i) => samples(16).slice(i ? 1 : 0).map((s, k) => web(s, reach(i, s) - (k % 4 === 2 ? 0.01 + noise(i * 13 + k) * 0.022 : 0))))
  return {
    web: path([...samples(5).slice(0, -1).map((u) => fingers[0](u * 0.94, 0)), ...hem, WING_ROOT, SHOULDER, elbow]),
    pane: blades.map(({ whole }) => path(whole)).join(''),
    lit: blades.map(({ lit }) => path(lit)).join(''),
    // Malha em tijolo: as fiadas atravessam o painel e as juntas se alternam entre elas
    mesh: webs.map((web, i) => [0.3, 0.42, 0.54, 0.66, 0.78].map((r, k) => {
      const at = (s: number, d = 0) => web(s, Math.min(r + d, reach(i, s) - 0.02))
      return line([0.05, 0.35, 0.65, 0.95].map((s) => at(s))) + [0.2, 0.5, 0.8].map((s) => line([at(s + (k % 2) * 0.13), at(s + (k % 2) * 0.13, 0.12)])).join('')
    }).join('')).join('') + [0.2, 0.5, 0.8].map((u) => line([humerus(u, 7), lerp(humerus(u, 7), WING_ROOT, 0.8)])).join('') + [0.35, 0.6].map((k) => line([0.2, 0.5, 0.8].map((u) => lerp(humerus(u, 7), WING_ROOT, k)))).join(''),
    stitch: webs.map((web, i) => line([0.24, 0.5, 0.76].map((r) => web(0.05, r * reach(i, 0.05)))) + SCALLOPS[i].map(([a, b]) => line(samples(8).map((q) => a + (b - a) * (0.08 + q * 0.84)).map((s) => web(s, reach(i, s) - 0.024)))).join('')).join(''),
    gun: shape(humerus, ARM.gun) + shape(radius, FORE.gun) + shape(beak, BEAK.dark) + ring(elbow, 7.4) + ring(SHOULDER, 7),
    steel: bands('steel') + strip(spur, spurW, [0, 1]) + [...ARM.plates.map((p) => shape(humerus, p)), ...FORE.plates.map((p) => shape(radius, p)), shape(beak, BEAK.top), shape(beak, BEAK.heel)].join('') + ring(elbow, 5.4) + ring(SHOULDER, 5),
    // A metade de baixo de cada peça, na sombra
    shade: bands('steel', 0.1, 1) + strip(spur, spurW, [0, 1], 0.1, 1) + shape(humerus, [[0.06, -3.6], [0.56, -4], [0.54, -0.8], [0.1, -0.4]]) + shape(humerus, [[0.64, 1], [0.95, 0.6], [0.9, 4.6], [0.72, 5.8]]) + shape(humerus, [[0.1, 6.8], [0.57, 5.6], [0.54, 7.4], [0.14, 8.6]])
      + shape(radius, [[0.14, -3], [0.93, -2.8], [0.86, -1.4], [0.18, -1.8]]) + shape(radius, [[0.16, 4.6], [0.84, 3.6], [0.78, 5], [0.22, 6.2]]) + shape(beak, [[-9, 0], [-3, 1.6], [6, 3], [14, 0.4], [23, -7.6], [14.6, -2.6], [8, 0.2], [2, -0.8], [-3, -3.4]]) + ring(elbow, 3.6) + ring(SHOULDER, 3.4),
    rim: each((f, i) => FINGERS[i].steel.map(([a, b]) => line(samples(6).map((q) => a + (Math.min(b, 0.99) - a) * q).map((u) => f(u, -width(i)(u) + 0.35)))).join('')) + line(samples(3).map((u) => spur(0.06 + u * 0.88, -spurW(0.06 + u * 0.88) + 0.4)))
      + stroke(humerus, [[0.05, -6.6], [0.12, -8.2], [0.52, -7.4], [0.59, -4.6]], [[0.67, -6.6], [0.9, -5.6], [0.96, -1.2]], [[0.09, 4.8], [0.13, 1.4], [0.54, 1]]) + stroke(radius, [[0.13, -4.8], [0.18, -5.8], [0.86, -4.6], [0.93, -2.8]], [[0.15, 4.2], [0.2, 2.6], [0.8, 2]]) + stroke(beak, [[-8.6, 0.4], [-7.2, 5.2], [-0.9, 9.2], [7.8, 8], [15.7, 2.3], [22, -6.4]], [[-9, -2.4], [-3.2, -5]]),
    seam: each((f, i) => FINGERS[i].cuts.map((u) => line([f(u, -width(i)(u)), f(u + 0.9 / (60 + i * 60), width(i)(u))])).join('')) + stroke(humerus, [[0.24, -8.2], [0.26, -0.6]], [[0.42, -7.8], [0.4, -4.4], [0.58, -4.2]], [[0.8, -6.4], [0.78, 5.4]], [[0.3, 2.2], [0.31, 6.4]], [[0.4, 2.2], [0.41, 6.2]])
      + stroke(radius, [[0.36, -5.8], [0.37, -1.8]], [[0.6, -5.4], [0.61, -1.6]], [[0.44, 1.9], [0.45, 5.8]], [[0.66, 1.8], [0.67, 5.3]]) + stroke(beak, [[-2, 9.2], [0.6, 3.4], [2, -0.8]], [[0.6, 3.4], [-8.4, 2.6]], [[9, 7.8], [8, 0.2]], [[-5, -4], [-3.6, -11.4]]),
    plasma: bands('plasma') + shape(humerus, ARM.pane) + strip(radius, () => 0.9, [0.16, 0.86]) + ring(elbow, 1.9) + shape(beak, [[2.6, 6.4], [6.6, 5.8], [5.6, 3.6], [2.4, 4.2]]),
    ice: bands('plasma', -0.62, -0.08) + shape(humerus, [[0.2, 3], [0.48, 2.7], [0.49, 3.7], [0.2, 4.2]]) + ring(elbow, 0.8),
    bolt: [...fingers.flatMap((f) => [0.16, 0.5, 0.74].map((u) => f(u, 0))), humerus(0.15, -5.4), humerus(0.48, -5.2), humerus(0.86, 2.4), radius(0.24, -4), radius(0.8, -3.4), radius(0.72, 3.4), beak(-4.6, 4.6), beak(5, 1.8), beak(12.4, 3), beak(-5, -8)].map((p) => `M${pt(p)}h0`).join(''),
  }
}
export type WingArt = ReturnType<typeof wingArt>

/** Retalho da membrana ou pedaço do esqueleto que cai, com o centro e o eixo. */
export type Scrap = { c: Pt; axis: number; w: number; marks: Mark[] }
const scrapOf = (ps: Pt[], w: number, marks: Mark[]): Scrap => ({ c: centroid(ps), axis: angleOf(ps[0], ps[Math.floor(ps.length / 2)]), w, marks })
/** As lâminas da membrana, soltas da asa aberta. */
export const RAGS = BLADES.map((b) => {
  const { whole, lit } = bladeOf(rig(OPEN).webs, b)
  return scrapOf(whole, 1.5, [['ink', path(whole)], ['violet', path(whole)], ['violet', path(lit)], ['stitch', line(whole.slice(1, 7))]])
})
/** O esqueleto, dobrado, em falanges, braço, rádio e garra. */
export const BONES: Scrap[] = (() => {
  const { fingers, humerus, radius, beak } = rig(FOLDED)
  const solid = (f: Bone, ps: number[][], pen: Mark[0]): Scrap => scrapOf(ps.map(([u, v]) => f(u, v)), 4, [['ink', shape(f, ps.map(([u, v]) => [u, v * 1.24]))], [pen, shape(f, ps)], ['rim', stroke(f, ps.slice(0, 4))]])
  return [
    ...fingers.flatMap((f, i) => [[0, 0.34], [0.34, 0.68], [0.68, 1.04]].map(([a, b]): Scrap => {
      const w = (u: number) => girth(FINGERS[i].w, u)
      return { c: f((a + b) / 2, 0), axis: angleOf(f(a, 0), f(b, 0)), w: 2, marks: [['ink', strip(f, (u) => w(u) + 1.2, [a, b])], [i === 2 && b < 1 ? 'azure' : 'panel', strip(f, w, [a, b])], ['shade', strip(f, w, [a, b], 0.1, 1)], ['rim', line([a, (a + b) / 2, b - 0.03].map((u) => f(u, -w(u) + 0.35)))], ['seam', line([f((a + b) / 2, -w(b)), f((a + b) / 2, w(b))])]] }
    })),
    solid(humerus, ARM.gun, 'gun'), ...ARM.plates.map((p) => solid(humerus, p, 'panel')), solid(radius, FORE.gun, 'gun'), ...FORE.plates.map((p) => solid(radius, p, 'panel')), solid(beak, BEAK.top, 'panel'), solid(beak, BEAK.dark, 'gun'),
  ]
})()
