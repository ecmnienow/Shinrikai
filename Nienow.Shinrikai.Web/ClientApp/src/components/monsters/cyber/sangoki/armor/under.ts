import { add, angleOf, at, curveOf, pt, samples, type Pt } from '../../../../battle/art'
import { FRONT_LIMB, HIND_LIMB, SHOULDER, TORSO } from '../../../Dragon'
import { go, hullAt, type LimbSlot } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { plateMarks } from '../marks'
import { restOf } from './limbs'
import { arcPlate, back, blade, line, path, swell, type Plating } from './kit'

/*
 * Subarmadura: a carapaça de aço-canhão entre as chapas claras e o corpo mecânico. Acompanha a anatomia: costelas em
 * lâmina encavaladas do peito à garupa, escudos no dorso, ventre segmentado e membros em dois lóbulos com o canal de
 * energia no meio. Cai depois do que a cobre.
 */

// ——— Tronco ———
const RIB_V = samples(9)
// Costela: meia largura h no meio, afinando nas pontas, e a linha dela descendo para trás com uma barriga leve.
export const ribAt = (x: number, h: number, v: number, side: number) => {
  const w = 0.12 + v * 0.74
  return hullAt(Math.min(543, x + v * 13 + swell(v) * 5 + side * h * (0.45 + 0.55 * swell(0.1 + v * 0.8))), w)
}
const rib = (x: number, h: number, from: number, k: number): Plating => {
  const [lead, trail] = [-1, 1].map((side) => RIB_V.map((v) => ribAt(x, h, v, side)))
  const on = (v: number, u: number) => lerp(ribAt(x, h, v, -1), ribAt(x, h, v, 1), u)
  // Guelras no vinco, uma delas acesa; a cada duas costelas, o fio de energia no lugar.
  const gill = (v: number) => path([on(v, 0.5), on(v + 0.035, 0.74), on(v + 0.075, 0.74), on(v + 0.04, 0.5)])
  const detail: Mark[] = k % 2
    ? [['navy', path([on(0.34, 0.5), on(0.38, 0.66), on(0.68, 0.66), on(0.72, 0.5)])], ['neon', line([on(0.38, 0.57), on(0.53, 0.58), on(0.68, 0.57)])], ['aura', line([on(0.38, 0.57), on(0.53, 0.58), on(0.68, 0.57)])]]
    : [['deep', [0.36, 0.46, 0.56, 0.66].map(gill).join('')], ['dim', [0.36, 0.46, 0.56, 0.66].map((v) => line([on(v + 0.04, 0.5), on(v + 0.075, 0.74)])).join('')]]
  return { slot: 'torso', from, c: on(0.5, 0.5), w: h, axis: 80, marks: [
    ...blade(lead, trail), ...detail,
    ['seam', [0.24, 0.82].map((v) => line([on(v, 0.02), on(v + 0.03, 0.42), on(v, 0.98)])).join('')],
    ['hair', [line([on(0.3, 0.2), on(0.5, 0.24)]), line([on(0.86, 0.6), on(0.95, 0.66)])].join('')], ['scar', line([on(0.58, 0.12), on(0.7, 0.2)])],
    ['bolt', `${pt(on(0.14, 0.3))} .75 ${pt(on(0.9, 0.3))} .75`],
  ] }
}
/** Escudo do dorso: a cumeeira clara, a aba que desce em ponta e o entalhe. */
const scute = (x0: number, x1: number, from: number): Plating => {
  const mid = (x0 + x1) / 2
  const top = samples(5).map((u) => hullAt(x0 + (x1 + 5 - x0) * u, -0.012))
  const fold = samples(5).map((u) => hullAt(x0 + 1 + (x1 + 7 - x0) * u, 0.095 + 0.02 * swell(u)))
  const skirt = [hullAt(x1 + 10, 0.13), hullAt(x1 + 4, 0.23), hullAt(mid + 6, 0.3), hullAt(mid - 4, 0.24), hullAt(x0 + 2, 0.19)]
  const c = hullAt(mid, 0.12)
  return { slot: 'torso', from, c, w: 5, marks: [
    ['ink', path([...top, ...skirt].map((p) => go(p, angleOf(c, p), 1.8)))], ['gun', path([...fold, ...skirt])], ['mid', path([...top, ...back(fold)])], ['panel', path([...top, ...back(top.map((p): Pt => [p[0], p[1] + 2.2]))])],
    ['rim', line(top)], ['edge', `${line(fold)}${line(skirt.slice(1, 4))}`],
    ['deep', path([hullAt(mid - 3, 0.15), hullAt(mid + 9, 0.16), hullAt(mid + 7, 0.2), hullAt(mid, 0.19)])], ['neon', line([hullAt(mid, 0.172), hullAt(mid + 7, 0.18)])],
    ['seam', line([hullAt(mid + 8, 0.0), hullAt(mid + 10, 0.1)])], ['bolt', `${pt(hullAt(x0 + 6, 0.13))} .7 ${pt(hullAt(x1 + 4, 0.17))} .7`], ['scar', line([hullAt(x0 + 5, 0.05), hullAt(x0 + 12, 0.045)])],
  ] }
}
/** Segmento do ventre: crescente que encavala no de trás, com a ranhura de respiro. */
const segment = (x: number, w: number, from: number): Plating => {
  const lead = samples(4).map((u) => hullAt(x - 5 * swell(u), 0.76 + 0.25 * u))
  const trail = samples(4).map((u) => hullAt(Math.min(540, x + w + 4 - 5 * swell(u)), 0.76 + 0.25 * u))
  const on = (v: number, u: number) => lerp(lead[v], trail[v], u)
  return { slot: 'torso', from, c: on(2, 0.5), w: 5, marks: [
    ...blade(lead, trail, 0.34), ['deep', path([on(1, 0.5), on(1, 0.78), on(3, 0.72), on(3, 0.5)])], ['dim', `${line([on(1, 0.5), on(3, 0.5)])}${line([on(1, 0.64), on(3, 0.61)])}`], ['bolt', `${pt(on(2, 0.22))} .7`],
  ] }
}
/** Lâmina do peito, da quilha para dentro, seguindo a frente do corpo entre as frações t0 e t1 dela. */
const breast = (t0: number, t1: number, reach: number, from: number): Plating => {
  const edge = samples(4).map((u) => at(curveOf(TORSO, 5), t0 + (t1 - t0) * u))
  const inner = samples(4).map((u): Pt => [reach + 6 * swell(u), edge[0][1] - 6 + (edge[4][1] - edge[0][1]) * u])
  const on = (i: number, u: number) => lerp(edge[i], inner[i], u)
  return { slot: 'torso', from, c: on(2, 0.4), w: 5, axis: 80, marks: [...blade(edge, inner, 0.3), ['seam', line([on(0, 0.55), on(2, 0.62), on(4, 0.55)])], ['neon', line([on(1, 0.42), on(3, 0.42)])], ['bolt', `${pt(on(1, 0.18))} .7 ${pt(on(3, 0.74))} .7`]] }
}
const HIP = HIND_LIMB.rest[0]
const skin = samples(24).map((u) => hullAt(341 + 188 * u, 0.03))
const INSIDE: Pt[] = [...samples(6).map((t) => at(curveOf(TORSO, 5), t)), ...skin, ...samples(6).map((t) => at(curveOf(TORSO, 2), t)), ...back(samples(20).map((u) => hullAt(358 + 158 * u, 0.94)))]
/** Forro: fecha o corpo por trás das lâminas até o meio do dano, quando o esqueleto passa a aparecer entre elas. */
export const LINER: Plating = { slot: 'torso', from: 9, c: [440, 196], w: 20, marks: [['ink', path(INSIDE)], ['navy', path([hullAt(384, 0.44), hullAt(520, 0.4), hullAt(520, 0.52), hullAt(384, 0.56)])]] }
export const UNDER_TORSO: Plating[] = [
  // Garupa: a placa do músculo e dois crescentes em volta do quadril
  { slot: 'torso', from: 11, c: [532, 200], w: 7, axis: 90, marks: blade(samples(6).map((u) => hullAt(516 + 5 * swell(u), 0.04 + 0.92 * u)), samples(6).map((t) => at(curveOf(TORSO, 2), t)), 0.5) },
  { slot: 'torso', from: 10, c: [HIP[0] + 38, HIP[1]], w: 5, axis: 90, marks: arcPlate(HIP, 32, 42, -44, 44, 'gun') },
  { slot: 'torso', from: 9, c: [HIP[0] + 28, HIP[1]], w: 4, axis: 90, marks: arcPlate(HIP, 23, 31, -56, 60, 'mid') },
  ...[380, 402, 424, 446, 468, 490, 510].map((x, i) => segment(x, 22, i < 4 ? 10 : 9)),
  ...[372, 393, 414, 435, 456, 477, 498].map((x, i) => rib(x, 13.5, i < 2 ? 11 : i < 5 ? 10 : 9, i)),
  breast(0.02, 0.36, 372, 10), breast(0.3, 0.68, 370, 11), breast(0.62, 1, 366, 11),
  ...[504, 480, 454, 428, 402, 376, 350].map((x, i) => scute(x, i ? x + 26 : 521, i < 3 ? 10 : 11)),
]

// ——— Patas ———
const FALLS: Record<LimbSlot, number[]> = { front: [11, 11, 10], hind: [8, 8, 8], farFront: [7, 5, 5], farHind: [6, 6, 6] }
export const underLimb = (part0: LimbSlot): Plating[] => {
  const hind = part0.endsWith('ind')
  const { half: h } = hind ? HIND_LIMB : FRONT_LIMB
  const r = restOf(part0)
  const falls = FALLS[part0]
  // Nas de lá, vistas por dentro, os lóbulos se cobrem ao contrário, os detalhes trocam de lado e a guarda da junta fica atrás.
  const inner = part0.startsWith('far')
  const m = inner ? -1 : 1
  const shell = [0, 1, 2].map((k): Plating => {
    const deg = angleOf(r[k], r[k + 1])
    const on = (u: number, side: number) => go(lerp(r[k], r[k + 1], u), deg, 0, side * (h[k] + (h[k + 1] - h[k]) * u) * (0.74 + 0.28 * swell(0.12 + u * 0.76)) * [1, 0.86, 0.78][k])
    const run = (u0: number, u1: number, side: (u: number) => number) => samples(6).map((u) => on(u0 + (u1 - u0) * u, side(u)))
    // Dois lóbulos: o da frente nasce na junta de cima, o de trás na de baixo, e os dois afinam para o canal.
    const fore = blade(run(0.02, 0.86, (u) => -1 + 0.6 * Math.max(0, u - 0.6)), run(0.02, 0.86, (u) => -0.12 - 0.18 * u), 0.46)
    const hinder = blade(run(0.14, 0.99, (u) => 1 - 0.5 * Math.max(0, 0.3 - u)), run(0.14, 0.99, (u) => 0.36 - 0.24 * u), 0.46)
    const vent = (u: number) => path([on(u, -0.62 * m), on(u + 0.05, -0.36 * m), on(u + 0.09, -0.36 * m), on(u + 0.04, -0.62 * m)])
    return { slot: `${part0}${k}`, from: falls[k], c: lerp(r[k], r[k + 1], 0.5), w: h[k + 1], axis: deg, marks: [
      ['ink', path([...run(0, 1, () => -0.7), ...back(run(0, 1, () => 0.7))])], ...(inner ? [...fore, ...hinder] : [...hinder, ...fore]),
      ...(['neon', 'aura'] as const).map((pen): Mark => [pen, line([on(0.2, 0.12 * m), on(0.5, 0), on(0.84, -0.08 * m)])]),
      ...(k < 2 ? [['deep', [0.3, 0.42, 0.54].map(vent).join('')] as Mark] : []), ['seam', `${line([on(0.7, 0.94 * m), on(0.66, 0.6 * m), on(0.72, 0.3 * m)])}${line([on(0.2, -0.94 * m), on(0.24, -0.5 * m)])}`],
      ['bolt', `${pt(on(0.12, -0.6 * m))} .7 ${pt(on(0.88, 0.6 * m))} .7`], ['scar', line([on(0.4, 0.8 * m), on(0.54, 0.76 * m)])],
    ] }
  })
  // Joelheira ou cotoveleira em arco e, no quadril, as duas lâminas da raiz.
  const joint: Plating = { slot: `${part0}1`, from: falls[1], c: r[1], w: 5, marks: hind ? arcPlate(r[1], 6.6, 12.6, 110, 250) : arcPlate(r[1], 4.6, 9.4, -70, 70, 'mid') }
  if (inner) return [joint, ...shell]
  if (!hind) return [...shell, joint]
  return [
    { slot: 'hind-1', from: 8, c: [498, 184], w: 5, marks: arcPlate([498, 204], 15, 24, 188, 352, 'mid') },
    { slot: 'hind-1', from: 7, c: [498, 176], w: 4, marks: arcPlate([498, 204], 24.6, 32, 194, 346) },
    ...shell, joint,
  ]
}

// ——— Ombro da asa: a base do pivô e o olhal do atuador, que ficam até o fim ———
export const wingMount = (center: Pt, anchor: Pt): Mark[] => {
  const plate = ([[-11, -6], [-6, -11], [6, -11], [12, -5], [11, 6], [4, 11], [-7, 10], [-12, 2]] as Pt[]).map((p) => add(center, p))
  return [
    ['ink', path([go(center, angleOf(center, anchor), 0, -4), go(anchor, angleOf(center, anchor), 3, -3), go(anchor, angleOf(center, anchor), 3, 3), go(center, angleOf(center, anchor), 0, 4)])],
    ['edge', `M${pt(center)}L${pt(anchor)}`],
    ...plateMarks(plate, { tone: 'mid', inset: 0.72 }),
    ['deep', path(plate.map((p) => lerp(center, p, 0.5)))], ['wire', path(plate.map((p) => lerp(center, p, 0.58)))],
    ['bolt', `${pt(center)} 2 ${pt(anchor)} 1.5`],
  ]
}
export const WING_PIVOT = SHOULDER
