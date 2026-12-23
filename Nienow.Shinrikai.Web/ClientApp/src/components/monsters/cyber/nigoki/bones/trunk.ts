import { add, polar, samples, type Pt } from '../../../../battle/art'
import { oval } from '../../../parts/Skeleton'
import { body, HIP, REACTOR, RING_FALLS, STERNAL_AXES, type Axis } from '../frame'
import type { Mark } from '../ink'
import { bone, type Bone } from './bone'
import { flat, gem, hollow, long, shaded, smooth, stroke, tusk } from './sculpt'

/*
 * Tronco: a caixa das costelas, que saem de cada vértebra do dorso e se fecham na quilha; a cintura do ombro, com a escápula, o
 * coracoide e a clavícula presos à carcaça do reator; e a bacia, em volta do reator do quadril.
 */

// ——— Costelas ———
const COUNT = 8
/** Degrau em que caem as peças do fim da caixa torácica, de trás para a frente; as outras ficam, para o peito não sobrar no ar. */
const losing = (i: number, kept: number, last: number) => (i < kept ? undefined : 19 - Math.floor((i - kept) * (3 / (last - kept + 1))))
/** Quanto cada costela alcança: as duas últimas flutuam. */
const REACH = [1, 1, 1, 1, 1, 1, 0.8, 0.6]
/** Linha da costela i, da vértebra ao esterno: abre para trás no meio e volta para a frente. */
export const ribLine = (i: number, far = false): Pt[] => {
  const u = 0.0625 + i * 0.125 + (far ? 0.0625 : 0)
  return ([[0.004, 0.13], [0.05, 0.27], [0.088, 0.44], [0.092, 0.62], [0.056, 0.78], [-0.012, 0.92]] as Pt[]).map(([du, v]) => body(u + du, 0.12 + (v - 0.12) * REACH[i]))
}
const rib = (i: number, far = false): Bone => {
  const ps = smooth(ribLine(i, far), false, 6)
  const cut = REACH[i] === 1 ? Math.round(ps.length * 0.82) : ps.length
  const marks: Mark[] = [
    // Cartilagem: o trecho escuro e flexível que chega ao esterno
    ...(cut < ps.length ? shaded(shaded(long([ps[cut - 2], ps[Math.round((cut + ps.length) / 2)], ps[ps.length - 1]], [[2.6, 2.6], [2.2, 2.2], [3, 3]], { grain: false }))) : []),
    ...long(ps.slice(0, cut).filter((_, k) => k % 3 === 0 || k === cut - 1), [[4.4, 4], [3, 2.9], [3.5, 3.1], [3.7, 3.2], [3.4, 3], [3, 2.8], [3.3, 3.2]], { ends: ['ball', 'ball'], grain: false }),
    ...(far ? [] : [['hair', stroke(ps.slice(8, 15))], ['scar', stroke(ps.slice(16, 21))]] as Mark[]),
  ]
  return bone('torso', far ? shaded(marks) : marks, { from: losing(i, far ? 4 : 5, COUNT - 1) })
}

// ——— Esterno: nove peças encavaladas, em quilha, da garganta ao ventre ———
const sternebra = (on: Axis, i: number): Bone => {
  const k = 1.12 - Math.abs(i - 3) * 0.055
  const run = (ps: number[][]) => ps.map(([t, d]) => on(t, d * k))
  return bone('torso', [
    ...flat(run([[-0.12, 9], [0.2, 7.4], [0.55, 7], [0.9, 8.4], [1.12, 10.4], [1.2, 4], [1.14, -2], [0.86, -5.6], [0.5, -7], [0.16, -6], [-0.06, -2.6], [-0.16, 3]]), { deep: 0.56 }),
    ['seam', stroke(run([[0, 1.4], [0.5, -0.6], [1.08, 1.4]]))], ...gem(run([[0.3, 2.4], [0.44, 0.6], [0.66, 0.6], [0.8, 2.4], [0.66, 4.2], [0.44, 4.2]])), ['hole', `${on(0.06, 5.4 * k).map((v) => v.toFixed(1)).join(' ')} .7`],
  ], { from: losing(i, 6, 8), opens: RING_FALLS[Math.max(0, i - 3)] })
}

// ——— Ombro ———
const about = (c: Pt) => (r: number, deg: number) => add(c, polar(r, deg))
/** Garra de engaste, que segura o reator de raio r em volta de c, no ângulo deg. */
const prong = (c: Pt, r: number, deg: number, size: number): Mark[] => {
  const at = about(c)
  return flat(([[1.56, -13], [1.4, -15], [1.18, -10], [0.99, -2], [1.02, 4], [1.2, 10], [1.4, 13], [1.58, 11]] as Pt[]).map(([k, a]) => at(r * k, deg + a * size)), { deep: 0.9 })
}
const seat = (c: Pt, r: number): Mark[] => {
  const at = about(c)
  return [
    ['ink', oval(c, r * 1.46)], ['gun', oval(c, r * 1.4)], ['deep', oval(c, r * 1.24)], ['wire', oval(c, r * 1.32)],
    ['seam', samples(24).slice(1).map((u) => `M${at(r * 1.25, u * 360).map((v) => v.toFixed(1)).join(' ')}L${at(r * 1.38, u * 360).map((v) => v.toFixed(1)).join(' ')}`).join('')],
  ]
}
const SCAPULA: Mark[] = [
  ...flat([[303, 199], [294, 203], [285, 198], [277, 187], [268, 176], [258, 167.6], [250, 162], [247.6, 154.6], [254, 149.6], [265, 150.6], [278, 156.6], [290, 166], [300, 178], [308, 189]], { deep: 0.44 }),
  // A espinha da escápula e a janela que a alivia
  ...flat([[300.6, 192], [291, 179], [279, 167], [265, 157.6], [253, 153], [254, 151.6], [266, 155], [281, 164.6], [293.6, 177], [303, 189]], { deep: 1 }),
  ...hollow([[263, 163.6], [271, 169], [277, 177], [271, 174.6]]), ...hollow([[281, 180.6], [287, 185.6], [291, 193], [285.6, 191]]),
  ['hair', stroke([[258, 151.8], [277, 158.8], [291, 169.6]])], ['hole', '253.6 158.6 .9 297.4 198 .9'],
  // Acrômio, em gancho sobre a clavícula
  ...tusk([[298, 184], [307, 180.6], [315.6, 186]], 3.6, { rings: 0, taper: 0.6 }),
]
/** Os ossos do ombro ficam por cima do tronco: só aparecem com ele já aberto. */
const BARED = { opens: 12 }
const GIRDLE: Bone[] = [
  bone('shoulder', SCAPULA, BARED),
  // Clavícula, em S até o manúbrio, e o coracoide, que desce à quilha
  bone('shoulder', [
    ...long([[306, 191], [323, 197], [342, 201], [358, 199.6], [371, 200]], [[4.4, 4.2], [3.4, 3.4], [2.9, 2.9], [3.2, 3.2], [4.4, 4.4]], { ends: ['ball', 'ball'] }),
    ...long([[306, 226], [324, 233], [343, 243], [361, 254]], [[5.6, 5.4], [3.9, 3.9], [3.4, 3.6], [5, 5]], { ends: ['ball', 'ball'] }),
  ], BARED),
  bone('shoulder', [...seat(REACTOR, 19.5), ...[-62, -18, 26, 62, 118, 160, 204, 246].flatMap((deg) => prong(REACTOR, 19.5, deg, 1))]),
]

// ——— Bacia ———
const PELVIS: Bone = bone('haunch', [
  // Ísquio, para trás e para baixo, e o púbis, para a frente
  ...flat([[173, 285], [166, 293], [158, 303], [150, 312], [146.6, 319], [151, 323.6], [158.6, 320], [165, 311], [172.6, 301], [181, 293]]), ...hollow([[166, 297], [171, 294], [167, 302], [161, 309], [158.6, 307]]),
  ...flat([[191, 290], [198, 297], [208, 304], [219, 309], [229, 311], [233, 307.6], [230, 303], [219, 300], [209, 294.6], [200, 286]]),
  // Ílio: o leque que prende a coxa ao sacro
  ...flat([[177, 275], [167, 272], [157, 275], [149, 281], [144.6, 276], [149, 265], [159, 256.6], [172, 251.4], [186, 250], [200, 252.6], [212, 258.6], [221, 267], [225, 275], [217, 277.6], [207, 272], [198, 272], [191, 277]], { deep: 0.46 }),
  ['seam', stroke([[179, 270], [170, 260], [158, 257.6]], [[190, 270], [199, 260], [213, 260]])], ['hair', stroke([[153, 269], [164, 259], [178, 254.6], [192, 254.6], [206, 259.6], [218, 269]])],
  ...hollow([[168, 264], [175, 261.4], [181, 264], [176, 269]]), ...hollow([[193, 261.6], [201, 263.6], [203, 267], [196, 266.4]]), ['hole', '160.6 263 .9 210 263.6 .9'],
  ...seat(HIP, 11.5), ...[-72, -14, 44, 100, 158, 214].flatMap((deg) => prong(HIP, 11.5, deg, 1.5)),
])

/** Do fundo para a frente: as costelas de lá, a coluna e as de cá. */
export const TRUNK = (dorsal: Bone[]): Bone[] => [
  ...samples(COUNT - 1).map((_, i) => rib(i, true)), ...dorsal, ...samples(COUNT - 1).map((_, i) => rib(i)).reverse(), ...STERNAL_AXES.map(sternebra).reverse(), ...GIRDLE, PELVIS,
]
