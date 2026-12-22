import { add, angleOf, pt, samples, type Pt } from '../../../../battle/art'
import { FRONT_LIMB, HIND_LIMB } from '../../../Dragon'
import { go, type LimbSlot } from '../../../parts/Mech'
import { lerp, oval } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { blade, line, path, swell, type Plating } from './kit'
import { spike } from './skull'

/*
 * Patas, no sistema de repouso de cada uma. Cada osso leva dois músculos de chapa clara com o canal de energia entre eles;
 * as juntas têm cubo e escudo, e o pé, três dedos de duas falanges com garra própria. Num osso, u vai de 0 a 1 ao longo
 * dele e s é a distância do eixo: positiva para a frente da pata, negativa para trás.
 *
 * As patas de lá são as do outro lado do corpo, vistas por dentro: sem as guardas das juntas, com o duto das mangueiras à
 * vista e o pé espelhado, o dedo de dentro, comprido, na frente dos outros.
 */
export type Along = (u: number, s: number) => Pt
type Piece = Plating & { spark?: boolean }

const isFar = (part0: LimbSlot) => part0.startsWith('far')
const isHind = (part0: LimbSlot) => part0.endsWith('ind')
const limbOf = (part0: LimbSlot) => (isHind(part0) ? HIND_LIMB : FRONT_LIMB)
/** O pé dele é mais baixo que o do Dragon, para a palma encostar no chão: o nó dos dedos desce DROP, e o osso de cima alonga. */
const DROP = 6.2
export const lowered = ([x, y]: Pt): Pt => [x, y + DROP]
/** Juntas da pata em repouso, já com o nó dos dedos no lugar. */
export const restOf = (part0: LimbSlot) => limbOf(part0).rest.map((p, i) => (i < 3 ? p : lowered(p)))
/** Medida que varia ao longo da chapa, pelos valores dados em intervalos iguais. */
const profile = (list: number[]) => (v: number) => {
  const i = Math.min(list.length - 2, Math.floor(v * (list.length - 1)))
  return list[i] + (list[i + 1] - list[i]) * (v * (list.length - 1) - i)
}
/** Músculo de chapa: de u0 a u1 do osso, entre os perfis a e b; a borda mais alta e à frente é a que pega luz. */
export const muscle = (f: Along, u0: number, u1: number, a: number[], b: number[], crease = 0.4): Mark[] => {
  const [p, q] = [a, b].map((list) => samples(8).map((v) => f(u0 + (u1 - u0) * v, profile(list)(v))))
  const height = (ps: Pt[]) => ps.reduce((sum, [x, y]) => sum + x + y, 0)
  return height(p) < height(q) ? blade(p, q, crease, true) : blade(q, p, crease, true)
}
/** Lâminas atravessadas, em telha: a de cima cobre a de baixo, com a barra em ponta. */
const lames = (f: Along, starts: number[], len: number, s0: number, s1: number, dip = 0.07): Mark[] => starts.slice().reverse().flatMap((u) => {
  const edge = (at: number, bow: number) => samples(6).map((q) => f(at + bow * swell(q), s0 + (s1 - s0) * q))
  return blade(edge(u, dip * 0.6), edge(u + len, dip), 0.36, true)
})
const channel = (f: Along, u0: number, u1: number, s: number): Mark[] => {
  const d = line([f(u0, s), f((u0 + u1) / 2, s * 0.4), f(u1, 0)])
  return [['navy', path([f(u0, s - 1.5), f(u1, -1.2), f(u1, 1.2), f(u0, s + 1.5)])], ['aura', d], ['neon', d]]
}
const vents = (f: Along, starts: number[], s0: number, s1: number): Mark[] => [
  ['deep', starts.map((u) => path([f(u, s0), f(u + 0.045, s1), f(u + 0.08, s1), f(u + 0.035, s0)])).join('')],
  ['edge', starts.map((u) => line([f(u + 0.045, s0), f(u + 0.09, s1)])).join('')],
]
/** Foice em volta da junta, de a0 a a1 graus: engrossa logo no começo, até width, e afina até a ponta. */
const scythe = (c: Pt, r: number, width: number, a0: number, a1: number, light = true): Mark[] => {
  const ring = (k: number) => samples(12).map((v) => go(c, a0 + (a1 - a0) * v, r + k * width * swell(v ** 0.62)))
  const cut = (v: number) => line([go(c, a0 + (a1 - a0) * v, r + 0.4), go(c, a0 + (a1 - a0) * (v + 0.03), r + width * 0.45), go(c, a0 + (a1 - a0) * v, r + width * 0.8 * swell(v ** 0.62))])
  const slit = line([0.3, 0.38, 0.46].map((v) => go(c, a0 + (a1 - a0) * v, r + width * 0.62)))
  return [...blade(ring(1), ring(0), 0.4, light), ...(width > 9 ? [['aura', slit], ['neon', slit]] as Mark[] : []), ['seam', cut(0.24) + cut(0.5)], ['bolt', `${pt(go(c, a0 + (a1 - a0) * 0.36, r + width * 0.42))} .7`]]
}
/** Cubo da junta: aro claro, anel aceso e o sextavado do eixo. */
const hub = (c: Pt, r: number): Mark[] => [
  ['ink', oval(c, r + 1.6)], ['face', oval(c, r)], ['mid', oval(c, r * 0.76)], ['wire', oval(c, r * 0.58)],
  ['deep', path(samples(5).map((u) => go(c, u * 300, r * 0.4)))], ['bolt', [30, 150, 270].map((a) => `${pt(go(c, a, r * 0.88))} .45`).join(' ')],
]

// ——— Pé ———
/** Pontos do pé a partir do nó (o fim do osso 2), na proporção da pata; o chão fica em y = 7.4. */
export const footOf = (part0: LimbSlot) => {
  const knot = restOf(part0)[3]
  const [kx, ky] = isHind(part0) ? [1.15, 1.06] : [1, 1]
  return (x: number, y: number) => add(knot, [x * kx, y * ky])
}
/** Garra: a unha em gancho, com o dorso claro, o ventre na sombra e os sulcos. */
export const talon = (root: Pt, tip: Pt, w: number): Mark[] => {
  const [dx, dy] = [tip[0] - root[0], tip[1] - root[1]]
  const p = (x: number, y: number) => pt([root[0] + dx * x, root[1] + dy * y])
  const hook = (grow: number) => `M${pt(add(root, [1, -w - grow]))}Q${pt([root[0] + dx * 0.72, root[1] - w - grow])} ${pt(add(tip, [-grow * 0.7, grow * 0.8]))}Q${pt([root[0] + dx * 0.42, root[1] + dy * 0.34 + grow])} ${pt(add(root, [2.4, w * 0.8 + grow]))}Z`
  return [
    ['ink', hook(1.6)], ['mid', hook(0)], ['bone', `M${pt(add(root, [1, -w]))}Q${pt([root[0] + dx * 0.72, root[1] - w])} ${pt(tip)}Q${pt([root[0] + dx * 0.52, root[1] - w * 0.2])} ${pt(add(root, [1.8, w * 0.05]))}Z`],
    ['rim', `M${pt(add(root, [0, -w + 0.4]))}Q${pt([root[0] + dx * 0.68, root[1] - w + 0.3])} ${p(0.93, 0.84)}`], ['hair', `M${p(0.24, -0.3)}L${p(0.2, 0.12)}M${p(0.46, -0.12)}L${p(0.4, 0.24)}`],
  ]
}
/** Nó, junta, raiz da garra e ponta do dedo i nas patas de lá: bem separados, para as três garras aparecerem sob o arco do dedo de dentro. */
const FAR_TOES = [[[-3, 1.6], [-6.4, 0.2], [-10.8, 3], [-19.4, 6.4]], [[-6, 1.8], [-13, -0.6], [-20.6, 3], [-30.4, 7]], [[-8, 2], [-18.6, -1.2], [-29.4, 2.8], [-41.2, 7.4]]]
/** Os mesmos pontos do dedo i de cada pata, já no lugar: o dorso em arco e a garra deitada até o chão. */
export const toeNodes = (part0: LimbSlot, i: number) => {
  const at = footOf(part0)
  const rise = i * 0.6
  const near = [[-2 - i * 3, 2.6 - rise], [-8 - i * 5.4, 0.6 - rise], [-13.6 - i * 7.6, 3.6 - rise], [-23.4 - i * 8.6, 7.6 - rise]]
  return (isFar(part0) ? FAR_TOES[i] : near).map(([x, y]) => at(x, y))
}
/** Almofadas da palma, uma em cada centro x: a carne escura que aparece por baixo das chapas e pisa. */
export const pads = (part0: LimbSlot, xs: number[]): Mark[] => {
  const at = footOf(part0)
  const pad = (x: number, grow: number) => `M${pt(at(x - 3.2 - grow, 3.6))}Q${pt(at(x - 3 - grow, 7.4 + grow))} ${pt(at(x, 7.4 + grow))}Q${pt(at(x + 3 + grow, 7.4 + grow))} ${pt(at(x + 3.2 + grow, 3.6))}Z`
  return [['ink', xs.map((x) => pad(x, 0.9)).join('')], ['gun', xs.map((x) => pad(x, 0)).join('')], ['dim', xs.map((x) => `M${pt(at(x - 1.8, 6.4))}Q${pt(at(x, 7))} ${pt(at(x + 1.8, 6.4))}`).join('')]]
}
/**
 * Dedo i, do de fora, curto (0), ao de dentro, comprido (2): duas falanges em arco, o nó entre elas, a almofada e a garra. O
 * mais longe de quem vê fica mais alto: o de dentro nas patas de cá, o de fora nas de lá.
 */
export const toeOf = (part0: LimbSlot, i: number) => {
  const [knuckle, joint, root, tip] = toeNodes(part0, i)
  const bar = (a: Pt, b: Pt, w0: number, w1: number) => {
    const deg = angleOf(a, b)
    const edge = (side: number) => samples(4).map((u) => go(lerp(a, b, u), deg, 0, side * (w0 + (w1 - w0) * u + 0.3 * swell(u))))
    return blade(edge(1), edge(-1), 0.42, true)
  }
  const k = isHind(part0) ? 1.1 : 1
  const marks: Mark[] = [
    ['dark', path([add(joint, [2, 2.4 * k]), add(root, [2, 1.6 * k]), add(root, [-0.4, 3.6 * k]), add(joint, [-1, 6.6 * k]), add(joint, [2.6, 6.4 * k])])],
    ...talon(root, tip, 2.5 * k), ...bar(joint, root, 2.5 * k, 2.2 * k), ...bar(knuckle, joint, 2.8 * k, 2.5 * k), ['bolt', `${pt(joint)} ${1.2 * k}`],
  ]
  return { c: lerp(knuckle, tip, 0.5), axis: angleOf(knuckle, tip), w: 5, marks }
}
/** Pé por dentro: a chapa comprida do arco, do tornozelo ao nó do dedo da frente, com a janela do tendão, sobre as almofadas. */
const arch = (part0: LimbSlot): Mark[] => {
  const at = footOf(part0)
  const run = (ps: number[][]) => ps.map(([x, y]) => at(x, y))
  return [
    ...pads(part0, [3.6, -2.4, -8.2]), ...blade(run([[7.2, -1.8], [4.6, -5], [0, -5.8], [-5, -3.8], [-10.6, -0.8]]), run([[7, 2.4], [4.4, 5.4], [0, 6], [-4.8, 5.4], [-10, 4.8]]), 0.4, true),
    ['navy', path(run([[3.4, -2.4], [-3.6, -1.6], [-4.4, 0.8], [-3, 2.4], [3.2, 2.2]]))], ['wire', line(run([[2.6, -0.4], [-3.4, 0]]))], ['edge', line(run([[3.2, 2.4], [-3, 2.6], [-4.6, 0.8]]))],
    ['seam', line(run([[-6.4, -2.8], [-6.8, 5]]))], ['bolt', `${pt(at(-8.4, 1.8))} .7 ${pt(at(4.4, 3.6))} .6`],
  ]
}
/** Peito do pé: duas telhas estreitas do tornozelo aos nós e a concha do calcanhar, sobre as almofadas. */
const instep = (part0: LimbSlot): Mark[] => {
  const at = footOf(part0)
  const edge = (x: number, bow: number) => samples(5).map((v) => at(x - bow * swell(v), -5.4 + (3 - x) * 0.42 + (11.2 - (3 - x) * 0.34) * v))
  const tile = (x: number, w: number) => blade(edge(x - w, 1.8), edge(x, 1.2), 0.4, true)
  const slit = line([at(-1.6, -1), at(-2.2, 1.2), at(-1.8, 3.4)])
  return [...pads(part0, [3, -2.4, -7]), ...tile(-2.6, 5.4), ...blade(edge(2.6, 1.2), edge(3.4, -3.4), 0.46, true), ...tile(3.6, 6.4), ['neon', slit], ['aura', slit], ['bolt', `${pt(at(1.4, -2.6))} .55`]]
}

// ——— Osso a osso ———
const fore = (f: Along[], r: Pt[]): Piece[] => [
  // Braço: o tríceps inteiriço atrás e o bíceps em três telhas na frente
  { slot: '0', from: 0, c: f[0](0.6, -8), axis: 84, marks: [
    ...muscle(f[0], 0.22, 1, [-1, -0.5, -0.5, -1, -3], [-8, -16, -17, -13, -7]), ...vents(f[0], [0.44, 0.54, 0.64], -7.6, -13.4),
    ['seam', line([f[0](0.8, -1), f[0](0.77, -7), f[0](0.82, -12)])], ['bolt', `${pt(f[0](0.34, -4))} .7 ${pt(f[0](0.9, -5))} .7`], ['scar', line([f[0](0.4, -3), f[0](0.5, -3.4)])],
  ] },
  { slot: '0', from: 0, c: f[0](0.6, 9), axis: 84, spark: true, marks: [...channel(f[0], 0.3, 0.96, 1.4), ...lames(f[0], [0.26, 0.47, 0.67], 0.27, 15, 2.6)] },
  // Raiz: a escápula em volta do reator
  { slot: '0', from: 0, c: r[0], w: 7, marks: [
    ...spike(0, add(r[0], [2, -13]), add(r[0], [14, -8]), add(r[0], [22, -30]), 2).marks,
    ...scythe(r[0], 9.6, 8.6, 132, -52, false), ...scythe(r[0], 9.6, 9.4, 312, 92),
  ] },
  // Antebraço: a ulna atrás e o rádio na frente, com o canal entre os dois
  { slot: '1', from: 1, c: f[1](0.5, -5), axis: 112, marks: [...muscle(f[1], 0.1, 0.98, [-0.6, -0.4, -0.4, -0.6, -1], [-7, -10.6, -10, -8, -6]), ...vents(f[1], [0.36, 0.5], -4.6, -8.4), ['bolt', `${pt(f[1](0.82, -4))} .6`]] },
  { slot: '1', from: 1, c: f[1](0.5, 5), axis: 112, spark: true, marks: [...channel(f[1], 0.14, 0.94, 0.2), ...muscle(f[1], 0.12, 1, [8, 11, 10.4, 8.4, 7], [1.4, 1.2, 1.2, 1.2, 1.4]), ['seam', `${line([f[1](0.4, 10.6), f[1](0.44, 6), f[1](0.4, 1.4)])}${line([f[1](0.72, 9), f[1](0.76, 5), f[1](0.72, 1.4)])}`], ['bolt', `${pt(f[1](0.26, 6))} .6 ${pt(f[1](0.88, 4.6))} .6`], ['scar', line([f[1](0.5, 7.6), f[1](0.62, 7)])]] },
  { slot: '1', from: 1, c: r[1], marks: [...spike(0, f[1](-0.12, -4), f[1](0.16, -7), f[1](-0.3, -19), 1.5).marks, ...hub(r[1], 5.2), ...scythe(r[1], 5.8, 4.8, 262, 96)] },
  // Punho: duas telhas
  { slot: '2', from: 2, c: f[2](0.5, 0), axis: 145, marks: [...lames(f[2], [0.02, 0.46], 0.56, 7.6, -7, 0.12), ...hub(r[2], 3.5)] },
]
const hind = (f: Along[], r: Pt[]): Piece[] => [
  // Coxa: o posterior atrás, o quadríceps na frente e duas telhas sobre o joelho
  { slot: '0', from: 0, c: f[0](0.5, -14), axis: 117, w: 7, marks: [
    ...muscle(f[0], 0.12, 0.96, [-1, -0.6, -0.6, -1, -2.6], [-14, -24, -23, -16, -8]), ...vents(f[0], [0.4, 0.49, 0.58, 0.67], -9.4, -17),
    ['seam', line([f[0](0.78, -1.4), f[0](0.75, -8), f[0](0.8, -13)])], ['bolt', `${pt(f[0](0.32, -7))} .8 ${pt(f[0](0.86, -6))} .7`], ['scar', line([f[0](0.36, -20), f[0](0.46, -20.6)])],
  ] },
  { slot: '0', from: 0, c: f[0](0.55, 14), axis: 117, w: 7, spark: true, marks: [
    ...channel(f[0], 0.26, 0.96, 1.6), ...muscle(f[0], 0.08, 0.92, [15, 26, 27.4, 22, 14], [3, 3, 3, 2.6, 2.2], 0.46), ...lames(f[0], [0.62, 0.77], 0.2, 18, 2.6),
    ['seam', line([f[0](0.34, 26), f[0](0.38, 16), f[0](0.34, 3.4)])], ['hazard', path([f[0](0.44, 18), f[0](0.44, 15.4), f[0](0.5, 14.4), f[0](0.5, 17)]) + path([f[0](0.44, 13.4), f[0](0.44, 10.8), f[0](0.5, 9.8), f[0](0.5, 12.4)])],
    ['bolt', `${pt(f[0](0.26, 9))} .8 ${pt(f[0](0.42, 22))} .8`], ['scar', line([f[0](0.52, 23), f[0](0.6, 21.6)])],
  ] },
  // Quadril: três crescentes em volta do reator, o de trás terminando em lâmina
  { slot: '0', from: 0, c: r[0], w: 9, marks: [
    ...spike(0, go(r[0], -6, 24), go(r[0], 34, 24), go(r[0], 24, 46), 2).marks,
    ...scythe(r[0], 14.6, 11.4, 96, -76, false), ...scythe(r[0], 14.6, 13.6, 338, 122),
  ] },
  // Canela: a panturrilha em cima e a caneleira embaixo
  { slot: '1', from: 1, c: f[1](0.5, -7), axis: 26, marks: [...muscle(f[1], 0.1, 0.98, [-9, -13.6, -12.6, -9, -7], [-1, -1, -1, -1, -1]), ['seam', `${line([f[1](0.42, -13), f[1](0.45, -7), f[1](0.42, -1.2)])}${line([f[1](0.72, -10), f[1](0.75, -5), f[1](0.72, -1.2)])}`], ['bolt', `${pt(f[1](0.32, -6))} .7 ${pt(f[1](0.88, -4.4))} .6`], ['scar', line([f[1](0.5, -9.4), f[1](0.62, -8.4)])]] },
  { slot: '1', from: 1, c: f[1](0.5, 7), axis: 26, spark: true, marks: [...channel(f[1], 0.16, 0.94, 0), ...muscle(f[1], 0.2, 1, [1.4, 1.2, 1.2, 1.2, 1.4], [9, 12, 11, 9.4, 7.6]), ...vents(f[1], [0.44, 0.55, 0.66], 4.6, 9)] },
  { slot: '1', from: 1, c: r[1], w: 7, marks: [...hub(r[1], 6), ...scythe(r[1], 6.6, 7.6, 318, 84)] },
  // Jarrete com a lâmina do calcâneo, e o metatarso em três telhas
  { slot: '2', from: 2, c: f[2](0.5, 0), axis: 107, spark: true, marks: [...spike(0, f[2](-0.18, -4), f[2](0.24, -7), f[2](-0.34, -24), 2).marks, ...lames(f[2], [0.1, 0.38, 0.66], 0.36, 9, -8, 0.1), ...hub(r[2], 4.6)] },
]

// ——— Por dentro ———
/** Duto aberto no meio do osso: o par de mangueiras, o fio de energia entre elas e as braçadeiras em cada at. */
const duct = (f: Along, u0: number, u1: number, w: number, at: number[]): Mark[] => {
  const run = (s: number) => line([f(u0 + 0.04, s), f((u0 + u1) / 2, s * 0.8), f(u1 - 0.04, s * 0.7)])
  const wall = (k: number) => path([f(u0, -w * k), f(u1, -w * k * 0.8), f(u1, w * k * 0.8), f(u0, w * k)])
  return [
    ['ink', wall(1.2)], ['gun', wall(1)], ...[-0.45, 0.45].flatMap((k): Mark[] => [['hose', run(w * k)], ['edge', run(w * k - 0.4)]]), ['neon', run(0)],
    ...at.flatMap((u): Mark[] => [['mid', path([f(u, -w * 0.8), f(u + 0.05, -w * 0.8), f(u + 0.05, w * 0.8), f(u, w * 0.8)])], ['edge', line([f(u, -w * 0.8), f(u, w * 0.8)])]]),
  ]
}
/** Tampa de dentro da junta: o flange baixo com seis parafusos e a porca do eixo. */
const cap = (c: Pt, r: number): Mark[] => [
  ['ink', oval(c, r + 1.6)], ['mid', oval(c, r)], ['panel', oval(c, r * 0.84)], ['dark', oval(c, r * 0.56)], ['mid', path(samples(6).map((u) => go(c, u * 360 + 12, r * 0.42)))], ['hole', `${pt(c)} ${(r * 0.16).toFixed(2)}`],
  ['rim', line(samples(4).map((u) => go(c, 120 + u * 80, r * 0.92)))], ['bolt', samples(6).slice(1).map((u) => `${pt(go(c, u * 360, r * 0.7))} .5`).join(' ')],
]
const foreInner = (f: Along[], r: Pt[]): Piece[] => [
  // Braço: duas chapas lisas de ponta a ponta, uma de cada lado do duto
  { slot: '0', from: 0, c: f[0](0.6, -8), axis: 84, marks: [...duct(f[0], 0.2, 1, 5, [0.44, 0.72]), ...muscle(f[0], 0.26, 0.98, [-3, -3.4, -3.4, -3], [-9, -14.6, -13.4, -7.4]), ['seam', line([f[0](0.7, -3.4), f[0](0.74, -13)])], ['bolt', `${pt(f[0](0.86, -5.4))} .7`]] },
  { slot: '0', from: 0, c: f[0](0.6, 9), axis: 84, marks: [...muscle(f[0], 0.18, 0.92, [10, 13.6, 12.6, 8], [3, 3.4, 3.4, 3]), ...vents(f[0], [0.5, 0.6, 0.7], 10, 5.6), ['bolt', `${pt(f[0](0.84, 5.4))} .7`]] },
  { slot: '0', from: 0, c: r[0], w: 7, marks: cap(r[0], 10) },
  // Antebraço: a ulna larga atrás, o rádio estreito na frente e a lâmina do cotovelo por trás de tudo
  { slot: '1', from: 1, c: f[1](0.5, -5), axis: 112, marks: [...spike(0, f[1](-0.12, -4), f[1](0.16, -7), f[1](-0.3, -19), 1.5).marks, ...duct(f[1], 0.1, 0.96, 4.4, [0.34, 0.62]), ...muscle(f[1], 0.16, 1, [-2.6, -2.8, -2.6, -2.2], [-9.4, -11.4, -9.6, -6.6]), ['seam', line([f[1](0.56, -2.8), f[1](0.6, -10.6)])], ['bolt', `${pt(f[1](0.26, -6))} .6 ${pt(f[1](0.86, -4.4))} .6`]] },
  { slot: '1', from: 1, c: f[1](0.5, 5), axis: 112, marks: [...muscle(f[1], 0.2, 0.94, [7, 9.4, 8.6, 6.4], [2.6, 2.8, 2.6, 2.2]), ...vents(f[1], [0.42, 0.54, 0.66], 7, 3.8)] },
  { slot: '1', from: 1, c: r[1], marks: cap(r[1], 6.4) },
  // Punho: uma chapa só, com a cinta que prende o tendão
  { slot: '2', from: 2, c: f[2](0.5, 0), axis: 145, marks: [...muscle(f[2], 0.06, 1, [7, 7.6, 7, 6.4], [-6.4, -7, -6.4, -6], 0.5), ['dark', path([f[2](0.56, 7), f[2](0.7, 6.8), f[2](0.7, -6.4), f[2](0.56, -6.6)])], ['edge', line([f[2](0.56, 6.6), f[2](0.56, -6.2)])], ...cap(r[2], 4.4)] },
]
const hindInner = (f: Along[], r: Pt[]): Piece[] => [
  // Coxa: o adutor numa chapa só, do quadril ao joelho, e o duto entre ele e o posterior
  { slot: '0', from: 0, c: f[0](0.5, -14), axis: 117, w: 7, marks: [...duct(f[0], 0.16, 0.98, 7, [0.4, 0.66]), ...muscle(f[0], 0.2, 0.94, [-4.6, -5.4, -5, -3.6], [-13, -21, -18, -8.6]), ['seam', line([f[0](0.66, -5), f[0](0.7, -17)])], ['bolt', `${pt(f[0](0.36, -9))} .8 ${pt(f[0](0.84, -6.4))} .7`]] },
  { slot: '0', from: 0, c: f[0](0.55, 14), axis: 117, w: 7, marks: [...muscle(f[0], 0.08, 1, [16, 24.6, 21, 11], [2.6, 4.6, 4.6, 3], 0.52), ...vents(f[0], [0.52, 0.61, 0.7], 16, 9), ['seam', line([f[0](0.36, 23.6), f[0](0.42, 14), f[0](0.38, 4.6)])], ['bolt', `${pt(f[0](0.26, 12))} .8 ${pt(f[0](0.86, 7))} .7`]] },
  { slot: '0', from: 0, c: r[0], w: 9, marks: cap(r[0], 13) },
  // Canela: a panturrilha com as fendas, a caneleira lisa e o duto no meio
  { slot: '1', from: 1, c: f[1](0.5, -7), axis: 26, marks: [...duct(f[1], 0.1, 0.96, 4.6, [0.36, 0.64]), ...muscle(f[1], 0.14, 0.96, [-9.6, -12.6, -11, -7], [-2.8, -3, -2.8, -2.4]), ...vents(f[1], [0.4, 0.5, 0.6], -9.6, -5)] },
  { slot: '1', from: 1, c: f[1](0.5, 7), axis: 26, marks: [...muscle(f[1], 0.16, 1, [2.8, 3, 2.8, 2.4], [8.6, 10.6, 9.6, 7]), ['seam', line([f[1](0.5, 3), f[1](0.54, 10)])], ['bolt', `${pt(f[1](0.28, 6))} .7 ${pt(f[1](0.86, 4.8))} .6`]] },
  { slot: '1', from: 1, c: r[1], w: 7, marks: cap(r[1], 8) },
  // Jarrete: a lâmina do calcâneo por trás e o metatarso numa chapa só, com a cinta do tendão
  { slot: '2', from: 2, c: f[2](0.5, 0), axis: 107, marks: [...spike(0, f[2](-0.18, -4), f[2](0.24, -7), f[2](-0.34, -24), 2).marks, ...muscle(f[2], 0.06, 1, [8, 8.8, 8, 7.4], [-7, -7.8, -7.4, -7], 0.5), ['dark', path([f[2](0.58, 8.2), f[2](0.7, 8), f[2](0.7, -7.2), f[2](0.58, -7.4)])], ['edge', line([f[2](0.58, 7.8), f[2](0.58, -7)])], ...cap(r[2], 5.6)] },
]

/** Chapas da pata, com o from relativo trocado pelo degrau de cada osso (steps: braço, antebraço, punho e pé). */
export const limbPlates = (part0: LimbSlot, steps: number[]): Piece[] => {
  const far = isFar(part0)
  const r = restOf(part0)
  const f = [0, 1, 2].map((k): Along => (u, s) => go(lerp(r[k], r[k + 1], u), angleOf(r[k], r[k + 1]), 0, s * [1, 0.86, 0.78][k]))
  const foot: Piece = { slot: '3', from: 3, c: r[3], w: 7.4, marks: far ? arch(part0) : instep(part0) }
  const bones = isHind(part0) ? (far ? hindInner : hind) : far ? foreInner : fore
  return [...bones(f, r), foot].map((p) => ({ ...p, slot: part0 + p.slot, from: steps[p.from] }))
}
