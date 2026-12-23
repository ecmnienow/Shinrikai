import { add, angleOf, polar, pt, samples, type Pt } from '../../../battle/art'
import { go } from '../../parts/Mech'
import { lerp } from '../../parts/Skeleton'
import { arcPlate, back, blade, line, path, soft, swell } from '../sangoki/armor/kit'
import { shell } from '../sangoki/armor/vertebra'
import { body, CLAW_FALLS, FOOT_SHOWS, GIRTH, HIP, LIMBS, NECK_ON, RING_FALLS, TAIL_ON, toFar, TOES, WING, type LimbName } from './frame'
import type { Mark } from './ink'
import { dusk, type Module } from './kit'

/*
 * Subarmadura: a carapaça de aço-canhão entre as chapas claras e a máquina. Acompanha a anatomia, com costelas em lâmina,
 * conchas em volta de cada vértebra e dois lóbulos por osso, e dita a silhueta escura do corpo inteiro. Depois que
 * cai o que a cobre, desfaz-se em brasas: escura e larga, no chão ela enterraria as chapas.
 */
/** Degraus que a subarmadura dura depois das chapas de fora: soma-se ao que cada lâmina recebe em from. */
const LATER = 2
const under = (slot: string, from: number, marks: Mark[], more?: Partial<Module>): Module => ({ slot, from: from + LATER, burns: true, marks: dusk(marks), ...more })
/** Forro: a sombra que fecha o corpo por trás das lâminas. Some antes delas, para a máquina aparecer nas frestas. */
const liner = (slot: string, from: number, ps: Pt[]): Module => ({ slot, from: from + LATER, burns: true, marks: [['ink', soft(ps, 5)]] })
/** Guelras no vinco de uma lâmina: at dá o ponto pela altura (v) e pela largura (u). */
const gills = (at: (v: number, u: number) => Pt, vs: number[], u0 = 0.5, u1 = 0.74): Mark[] => [
  ['deep', vs.map((v) => path([at(v, u0), at(v + 0.03, u1), at(v + 0.06, u1), at(v + 0.03, u0)])).join('')], ['dim', vs.map((v) => line([at(v + 0.03, u0), at(v + 0.06, u1)])).join('')],
]
const filament = (ps: Pt[]): Mark[] => [['aura', line(ps)], ['glow', line(ps)]]

// ——— Tronco ———
const RIBS = [0, 0.13, 0.26, 0.39, 0.52, 0.65, 0.78, 0.9]
const RINGS = RING_FALLS.map((from) => from - LATER)
/** Costela em lâmina, do dorso ao ventre, encavalada na de trás. */
const rib = (u0: number, i: number): Module => {
  // Meia largura no meio, afinando nas pontas.
  const [lead, trail] = [-1, 1].map((side) => samples(9).map((v) => body(Math.min(1.02, u0 + 0.085 + side * 0.092 * (0.4 + 0.6 * swell(0.1 + v * 0.8))), 0.05 + v * 0.86)))
  const at = (v: number, u: number) => lerp(body(u0, v), body(u0 + 0.13, v), u)
  return under('torso', RINGS[i], [...blade(lead, trail, 0.4), ...(i % 2 ? [['navy', path([at(0.3, 0.46), at(0.33, 0.62), at(0.62, 0.62), at(0.65, 0.46)])], ...filament([at(0.34, 0.54), at(0.61, 0.54)])] as Mark[] : gills(at, [0.3, 0.4, 0.5, 0.6])), ['bolt', `${pt(at(0.16, 0.3))} .7 ${pt(at(0.82, 0.3))} .7`]])
}
/** Escudo do dorso, em telha, com a barra em ponta. */
const scute = (u0: number, i: number): Module => {
  const [lead, trail] = [u0 - 0.02, u0 + 0.13].map((u, k) => [-0.02, 0.05, 0.12, 0.19].map((v, q) => body(Math.min(1.02, u + k * 0.02 * q), v)))
  return under('torso', RINGS[i], [...blade(lead, trail, 0.36), ['bolt', `${pt(lerp(lead[1], trail[1], 0.6))} .6`]])
}
/** Segmento do ventre, com a ranhura de respiro. */
const segment = (u0: number, i: number): Module => {
  const [lead, trail] = [u0, u0 + 0.14].map((u) => [0.8, 0.88, 0.95, 1.02].map((v) => body(Math.min(1.02, u - 0.02 * swell((v - 0.8) / 0.22)), v)))
  const at = (q: number, u: number) => lerp(lead[q], trail[q], u)
  return under('torso', RINGS[i], [...blade(lead, trail, 0.34), ['deep', path([at(1, 0.5), at(1, 0.76), at(2, 0.74), at(2, 0.5)])], ['dim', line([at(1, 0.5), at(2, 0.5)])]])
}
/** Lâminas da quilha, da base da garganta ao ventre, por trás do V de cristal. */
const KEEL: Pt[] = [[362, 158], [370, 172], [378, 190], [386, 207], [391, 222], [387, 238], [378, 252]]
const breast = (i: number): Module => {
  const [a, b] = [KEEL[i], KEEL[i + 1]]
  const inner = (p: Pt) => lerp(p, [338, 214], 0.62)
  return under('torso', RINGS[0], [...blade(samples(4).map((u) => lerp(a, inner(a), u)), samples(4).map((u) => lerp(go(b, angleOf(a, b), 2), inner(b), u)), 0.4)])
}
const UNDER_TORSO: Module[] = [
  liner('torso', 8, [...samples(8).map((u) => body(u, 0.02)), [168, 300], ...back(samples(8)).map((u) => body(u, 0.98)), [384, 212], [374, 184], [362, 160], [336, 160]]),
  ...KEEL.slice(0, -1).map((_, i) => breast(i)), ...RIBS.map(segment), ...RIBS.map(rib).reverse(), ...RIBS.map(scute).reverse(),
]

// ——— Pescoço e cauda: três conchas por vértebra, com o cabo de energia entre elas ———
const vertebral = (slot: string, on: (typeof NECK_ON)[number], from: number, throat: number): Module[] => [
  under(slot, from, [
    ['ink', path([...samples(6).map((s) => on(-0.1, -0.44 + 0.92 * s)), ...samples(6).map((s) => on(1.12, 0.48 - 0.92 * s))])],
    ...shell(on, -0.36, 0.4, false, -0.08, 1.1), ['navy', path([on(0.1, 0.32), on(1, 0.32), on(1, 0.42), on(0.1, 0.42)])], ...filament([on(0.14, 0.37), on(0.96, 0.37)]),
  ]),
  under(slot, from, [...shell(on, -0.99, -0.34, false, -0.06, 1.08), ['deep', [0.3, 0.5, 0.7].map((u) => path([on(u, -0.8), on(u + 0.1, -0.8), on(u + 0.12, -0.5), on(u + 0.02, -0.5)])).join('')], ['dim', [0.3, 0.5, 0.7].map((u) => line([on(u + 0.1, -0.8), on(u + 0.12, -0.5)])).join('')]]),
  under(slot, from, [...shell(on, 0.42, 0.42 + throat, false, -0.06, 1.08), ['seam', line([on(0.5, 0.46), on(0.54, 0.38 + throat)])], ['bolt', `${pt(on(0.24, 0.52))} .6`]]),
]
/** Papo: o fole entre o pescoço e a mandíbula. */
const CROP = under('neck4', 9, [...blade([[328, 90], [337, 86], [345, 85]], [[327, 107], [337, 107], [346, 97]], 0.4), ['seam', 'M334 88L334.6 106M341 86.4L343 103']])
/** Abre da nuca para baixo, e a base vai inteira com o peito. */
const NECK_FALLS = [10, 10, 10, 9, 9]
const UNDER_NECK = [CROP, ...NECK_ON.flatMap((on, i) => vertebral(`neck${i}`, on, NECK_FALLS[i], 0.57))]
const LAST = TAIL_ON.length - 1
/** Degrau em que a carcaça de cada vértebra da cauda cai, da ponta para a raiz. */
const tailFall = (k: number) => 5 + Math.floor((LAST - k) / 2)
const UNDER_TAIL = TAIL_ON.flatMap((on, k) => (k === LAST
  ? [under('tail9', 5, blade(samples(5).map((u) => on(u * 0.98, -0.92)), samples(5).map((u) => on(u * 0.98, 0.92)), 0.44))]
  : vertebral(`tail${k}`, on, tailFall(k), 0.55)))

// ——— Patas: dois lóbulos por osso, com o canal de energia no meio, e o arco sobre a junta ———
const SLOTS: Record<LimbName, [string, string, string]> = { near: ['torso', 'near', 'near'], far: ['torso', 'far', 'far'], haunch: ['haunch', 'haunch', 'shank'], farHind: ['farHind', 'farHind', 'farHind'] }
/** Cada pata abre inteira, do ombro à luva, junto com as garras blindadas dela: senão sai osso de manga fechada. */
const FALLS: Record<LimbName, number> = { near: CLAW_FALLS.clawN0 - LATER, far: CLAW_FALLS.clawF1 - LATER, haunch: CLAW_FALLS.shank - LATER, farHind: CLAW_FALLS.clawH - LATER }
const limb = (name: LimbName, bones: number[]): Module[] => {
  const [r, g] = [LIMBS[name], GIRTH[name]]
  return bones.flatMap((k) => {
    const deg = angleOf(r[k], r[k + 1])
    // s de -1 (atrás) a 1 (à frente).
    const on = (u: number, s: number) => {
      const w = g[k][s < 0 ? 0 : 1] + (g[k + 1][s < 0 ? 0 : 1] - g[k][s < 0 ? 0 : 1]) * u
      return go(lerp(r[k], r[k + 1], u), deg, 0, -s * w * (0.74 + 0.26 * swell(0.06 + u * 0.88)))
    }
    const run = (u0: number, u1: number, s: (u: number) => number) => samples(6).map((u) => on(u0 + (u1 - u0) * u, s(u)))
    const fore = blade(run(-0.04, 0.92, () => 0.98), run(-0.04, 0.92, (u) => 0.16 + 0.1 * u), 0.46)
    const hind = blade(run(0.06, 1.04, () => -0.98), run(0.06, 1.04, (u) => -0.3 + 0.14 * u), 0.46)
    return [
      under(SLOTS[name][k], FALLS[name], [
        ['ink', path([...run(-0.06, 1.06, () => 0.9), ...back(run(-0.06, 1.06, () => -0.9))])], ...hind, ...fore, ...filament([on(0.16, 0.02), on(0.52, -0.08), on(0.9, 0)]),
        ['deep', [0.3, 0.42, 0.54].map((u) => path([on(u, -0.72), on(u + 0.05, -0.46), on(u + 0.09, -0.46), on(u + 0.04, -0.72)])).join('')], ['bolt', `${pt(on(0.14, 0.6))} .7 ${pt(on(0.86, -0.6))} .7`],
      ]),
      ...(k > 0 ? [under(SLOTS[name][k], FALLS[name] - 1, arcPlate(r[k], g[k][0] * 0.34, g[k][0] * 0.62, deg - 40, deg + 190, 'mid'))] : []),
    ]
  })
}
/** Pé: a sombra da palma e, sobre ela, a luva de cada dedo em gomos, com a almofada que pisa. */
const paw = (slot: string, from: number, top: Pt[], bottom: Pt[], pads: Pt[], toes: Pt[][], w: number): Module[] => [
  liner(slot, from - 2, [...top, ...back(bottom)]),
  under(slot, from, [
    ['ink', pads.map(([x, y]) => `M${pt([x - 6, y - 4])}Q${pt([x - 5, y + 3])} ${pt([x, y + 3])}Q${pt([x + 5, y + 3])} ${pt([x + 6, y - 4])}Z`).join('')],
    ...toes.flatMap((ps) => ps.slice(0, -1).flatMap((p, i) => {
      const deg = angleOf(p, ps[i + 1])
      const edge = (side: number) => samples(4).map((u) => go(lerp(p, ps[i + 1], u * 1.06), deg, 0, side * w * (1 - 0.16 * i) * (0.86 + 0.2 * swell(u))))
      return [...blade(edge(-1), edge(1), 0.44), ['seam', line([go(p, deg, w * 0.8, -w * 0.8), go(p, deg, w * 0.8, w * 0.8)])]] as Mark[]
    })),
  ]),
]
/** Palma das mãos: o alto, a sola e as almofadas. */
const PALM: [Pt[], Pt[], Pt[]] = [
  [[270, 402], [284, 393], [292, 380], [318, 380], [331, 389], [346, 393], [357, 400]],
  [[274, 408], [285, 409], [300, 412], [318, 410], [334, 409], [346, 409], [354, 409]], [[292, 409], [312, 409]],
]
const PAWS = [
  ...paw('near', FALLS.near, ...PALM, TOES.near, 4), ...paw('far', FALLS.far, ...(PALM.map((ps) => ps.map(toFar())) as typeof PALM), TOES.far, 3.6),
  ...paw('farHind', FALLS.farHind, [[200, 374], [208, 366], [220, 368], [236, 376], [248, 380]], [[202, 390], [212, 391], [224, 395], [240, 395], [252, 391]], [[214, 389]], TOES.farHind, 3.8),
  ...paw('shank', FALLS.haunch, [[138, 372], [148, 378], [160, 383], [173, 385]], [[124, 386], [130, 397], [140, 404], [153, 403], [165, 399], [174, 393]], [[136, 399]], TOES.shank, 4).map((m) => ({ ...m, opens: FOOT_SHOWS })),
]
// Coxa de cá: a massa atrás das caixas, em volta do reator, e as ripas que correm entre elas.
const thigh = (u: number, v: number) => add(lerp(lerp([163, 258], [212, 262], u), lerp([149, 334], [184, 348], u), v), polar(7 * swell(v) * (u - 0.4), 16))
const slat = (i: number, side: number) => samples(7).map((v) => thigh((i + 0.55 + side * 0.6 * (0.3 + 0.7 * swell(0.08 + v * 0.8))) / 4, 0.1 + v * 0.88 + 0.03 * (i % 2)))
const HAUNCH: Module[] = [
  liner('shank', 5, [[166, 344], [186, 342], [197, 364], [204, 381], [182, 364], [162, 372], [148, 384], [140, 378]]),
  liner('haunch', 9, [[166, 256], [184, 250], [204, 254], [219, 268], [222, 296], [219, 312], [206, 312], [186, 348], [170, 344], [150, 338], [145, 318], [150, 284]]),
  ...[0, 1, 2, 3].map((i) => under('haunch', FALLS.haunch, [...blade(slat(i, -1), slat(i, 1), 0.42), ...(i % 2 ? filament([thigh((i + 0.6) / 4, 0.42), thigh((i + 0.6) / 4, 0.86)]) : gills((v, u) => thigh((i + u) / 4, v), [0.46, 0.56, 0.66, 0.76])), ['bolt', `${pt(thigh((i + 0.4) / 4, 0.94))} .7`]])),
  under('haunch', 10, arcPlate(HIP, 13, 21, -70, 60, 'mid')), under('haunch', 10, arcPlate(HIP, 13, 21, 100, 250, 'mid')),
]
// Garupa: as cintas que ligam o tronco à cauda.
const LOIN: [Pt, Pt][] = [[[168, 260], [176, 330]], [[146, 279], [152, 338]], [[124, 291], [132, 347]], [[102, 306], [113, 356]]]
/** Cinta de a até b, abaulada para a cauda. */
const bowed = (a: Pt, b: Pt, v: number) => add(lerp(a, b, v), [-9 * swell(v), 2 * swell(v)])
const RUMP: Module[] = [
  liner('rump', 7, [[166, 260], [142, 278], [112, 296], [94, 312], [98, 336], [112, 356], [134, 347], [158, 335], [176, 320]]),
  ...LOIN.slice(0, -1).map(([a, b], i) => under('rump', 9, [...blade(samples(6).map((v) => bowed(a, b, v)), samples(6).map((v) => bowed(...LOIN[i + 1], v)), 0.4), ...gills((v, u) => lerp(bowed(a, b, v), bowed(...LOIN[i + 1], v), u), [0.34, 0.44, 0.54, 0.64]), ['bolt', [0.18, 0.84].map((v) => `${pt(lerp(bowed(a, b, v), bowed(...LOIN[i + 1], v), 0.3))} .7`).join(' ')]])),
]
// Coxa de lá, por trás do ventre.
const FAR_THIGH = liner('farHind', FALLS.farHind, [[188, 262], [256, 268], [262, 318], [250, 346], [226, 350], [212, 362], [204, 380], [196, 366], [186, 344]])

// ——— Asa ———
const [shoulder, elbow, wrist] = [WING.shoulder, WING.elbow, WING.wrist]
const sleeve = (from: number, a: Pt, b: Pt, w0: number, w1: number): Module => {
  const on = (u: number, s: number) => go(lerp(a, b, u), angleOf(a, b), 0, s * (w0 + (w1 - w0) * u))
  const run = (s0: number, s1: number) => samples(6).map((u) => on(-0.03 + 1.06 * u, s0 + (s1 - s0) * u))
  return under('arm', from, [['ink', path([...run(-0.9, -0.9), ...back(run(0.9, 0.9))])], ...blade(run(1, 1), run(0.16, 0.2), 0.44), ...blade(run(-1, -1), run(-0.2, -0.16), 0.44), ...filament([on(0.1, 0), on(0.9, 0)]), ...gills((v, u) => on(v, -1 + u * 0.8), [0.3, 0.42, 0.54])])
}
/**
 * Tela preta da membrana, entre dois dedos: as lâminas violeta são costuradas nela. A do braço e as dos dedos passam por baixo da vizinha,
 * com sobra para o quanto o dedo abre: rentes a ele, deixariam uma fresta.
 */
const web = (slot: string, from: number, ps: Pt[]): Module => ({ slot, from, burns: true, marks: [['ink', path(ps)]] })
const [, second, third, fourth] = WING.fingers
export const WEBS: Module[] = [
  web('arm', 6, [wrist, [165, 62], [160, 92], [165, 116], [173, 136], [210, 156], [244, 178], [240, 200], [218, 224], [204, 212], [186, 214], [168, 222], [157, 231], [163, 213], [160, 205], [146, 204], [141, 201], [133, 209], [119, 216], [110, 236], [91, 208], [106, 161], [132, 111]]),
  web('fin', 6, [[64, 42], [78, 32], [102, 27], [132, 25.4], [164, 28], [168, 44], [142, 46], [112, 51], [88, 50], [80, 44], [72, 41]]),
  web('web1', 7, [...second, [37, 127], [46, 124], [54, 128], [51, 146], [40, 178], [31.6, 214], [27, 246], [28, 280], third[5], [47, 247], [67, 204], [94, 153], [132, 97], third[0]]),
  web('web2', 8, [...third, [37, 276], [44, 254], [55, 238], [67, 227], [71, 217], [82, 219], [93, 218], [98, 223], [106, 229], fourth[4], fourth[3], fourth[2], fourth[1], fourth[0]]),
  web('web3', 8, [fourth[1], fourth[2], fourth[3], [109, 238], [99, 230], [101, 212], [117, 165], [138, 113]]),
]
const UNDER_WING = [sleeve(12, shoulder, elbow, 14, 12), sleeve(12, elbow, add(wrist, [-2, 8]), 8, 3), under('arm', 12, arcPlate(elbow, 6, 12, 60, 330, 'mid'))]

// ——— Cabeça: o capuz entre os chifres e o pescoço ———
const HOOD: Pt[] = [[306, 58], [312, 50], [330, 40], [352, 44], [356, 60], [348, 76], [350, 90], [337, 96], [322, 91], [309, 85], [303, 72]]
const UNDER_HEAD: Module[] = [
  liner('head', 9, HOOD),
  ...[116, 134, 152, 170, 188].map((deg, i) => {
    // Raios que saem da junta e se curvam para trás, cada um por cima do seguinte.
    const ray = (a: number, reach: number) => samples(5).map((u) => add([352, 74], polar(9 + (reach - 9) * u, -a - 9 * swell(u))))
    const reach = [34, 44, 50, 50, 38]
    const [lead, trail] = [ray(deg, reach[i]), ray(deg + 20, reach[Math.min(4, i + 1)])]
    return under('head', 9, [...blade(lead, trail, 0.4), ...gills((v, u) => lerp(lerp(lead[0], lead[5], v), lerp(trail[0], trail[5], v), u), [0.5, 0.62, 0.74])])
  }).reverse(),
]

export const UNDER: Module[] = [
  ...UNDER_HEAD, ...UNDER_NECK, ...UNDER_TORSO, FAR_THIGH, ...limb('farHind', [0, 1, 2]), ...limb('haunch', [2]), ...HAUNCH, ...limb('far', [0, 1, 2]), ...limb('near', [0, 1, 2]), ...PAWS, ...RUMP, ...UNDER_TAIL, ...UNDER_WING,
]
