import type { Pt } from '../../../battle/art'
import { clamp, lerp, mixPt, p2, plateau, ramp, smooth } from '../../body/kin'
import type { Ink } from '../ink'
import { molten } from '../look'
import type { Bone, Frame } from '../skeleton'
import { flex, limb, outline, skinned, type Skin } from '../skin'
import { apply, lift, project } from '../space'
import { TRACE } from '../trace'
import { headRelief } from '../volume'
import { shape } from './pen'

/** O que muda na boca a cada quadro: a hora, o calor da lava, a força do fogo e o quanto ele já apagou. */
type Breath = { t: number; heat: number; fire: number; ash: number }

/** Os ossos que a pele da cabeça segue no rig: o que nasce de uma silhueta do desenho tem de se deformar como ela. */
const HEAD: Bone[] = ['collar', 'neck1', 'neck2', 'skull', 'jaw']
/** Dente: o meio da raiz na gengiva, a ponta, a largura da raiz e quanto ele se curva para dentro da boca. */
type Tooth = [root: Pt, tip: Pt, width: number, hook: number]
/** As três presas da frente, que o desenho já traz em preto: a do focinho e as duas do queixo, com o canino de baixo. */
const FRONT: Tooth[] = [
  [[297.8, 82.2], [296.2, 86.4], 1.8, 0.1],
  [[290.9, 92.3], [290.6, 87.7], 2.4, -0.7],
  [[295, 93.8], [296.6, 90.9], 1.8, -0.2],
]
/** Maxilar, da frente para o fundo: cada ponta sai de um entalhe que o desenho já tem na borda da lava. */
const UPPER: Tooth[] = [
  [[302.8, 80.4], [301.5, 84.4], 1.7, 0.4],
  // Canino.
  [[307.4, 82.2], [303.5, 89.6], 3.5, 1],
  [[311.4, 87], [308.5, 92.4], 2.5, 0.7],
  [[314.8, 91], [311.3, 97], 2.8, 0.7],
  [[317.9, 95.8], [315, 100], 2.2, 0.5],
  [[319.5, 100.4], [317, 103.6], 1.8, 0.4],
]
/** Mandíbula: sobem de trás do lábio, no vão entre os de cima. */
const LOWER: Tooth[] = [
  [[302.7, 98.9], [305, 94.3], 2.3, -0.7],
  [[306.5, 101.9], [308.7, 98.2], 1.9, -0.5],
  [[310.2, 105.2], [312.4, 101.2], 2.1, -0.6],
  [[313.8, 108.4], [315.5, 105.4], 1.6, -0.4],
]
/** Contorno de um dente até face (1 é ele inteiro), a partir da borda que olha para a luz, à esquerda. */
function fang([root, tip, width, hook]: Tooth, face: number) {
  const [dx, dy] = [tip[0] - root[0], tip[1] - root[1]]
  const long = Math.hypot(dx, dy)
  const [nx, ny] = [-dy / long, dx / long]
  const lit = Math.sign(-nx - ny * 0.6)
  const at = (u: number, side: number): Pt => {
    const bend = hook * Math.sin(Math.PI * u) + (width / 2) * (1 - u ** 1.6) * side * lit
    return [root[0] + dx * u + nx * bend, root[1] + dy * u + ny * bend]
  }
  return face < 1 ? shape([at(0, 1), at(0.55, 1), tip, at(0, 1 - 2 * face)], [0, 2, 3]) : shape([at(0, 1), at(0.55, 1), tip, at(0.55, -1), at(0, -1)], [0, 2, 4])
}
const teeth = (face: number) => ([[FRONT, HEAD], [UPPER, ['skull']], [LOWER, ['jaw']]] as [Tooth[], Bone[]][]).map(([row, bones]) => skinned(row.map((tooth) => fang(tooth, face)).join(''), bones.map(limb), 4, headRelief))
/** O osso inteiro, já na sombra, e por cima a face clara. */
const [BONE, ENAMEL] = [teeth(1), teeth(0.5)]
/** Gengiva: um cordão no vão preto entre o lábio e a lava, por cima das raízes. */
const GUM = [skinned([
  shape([[300.2, 78.4], [304.8, 78.6], [309, 81.2], [312.6, 85.8], [316, 90.6], [319.4, 95.4], [321, 101.2], [319.9, 101.4], [318, 96.2], [315, 91.8], [311.6, 87.8], [307.8, 83], [304.2, 80.5], [300.6, 80]]),
  shape([[301, 98.3], [306, 102.5], [310.6, 106.6], [314.8, 110.4], [314.7, 109], [310.8, 105], [306.6, 101.4], [302, 97.9]]),
].join(''), HEAD.map(limb), 4, headRelief)]
/** O vão da boca: da gengiva de cima para baixo. Com ela fechada, o que é da mandíbula some atrás do focinho. */
const GAP = [skinned(shape([[284, 82], [297, 80], [304.2, 79.8], [307.8, 82.2], [311.6, 87], [315, 91.2], [318.2, 95.8], [320.2, 101.4], [321, 114], [300, 122], [278, 104]], [0, 1, 8, 9, 10]), HEAD.map(limb), 4, headRelief)]
/** O interior aceso da boca, como está no desenho: é a primeira lava da cabeça. */
const HOLE = [skinned(TRACE.head.lava.split(/(?=M)/)[0], HEAD.map(limb), 4, headRelief)]
/** Fundo da boca: a sombra do céu dela, logo atrás da gengiva, e a goela acesa, bem mais longe. Recuados, eles deslizam atrás dos dentes. */
const recessed = (d: string, by: number) => [skinned(d, HEAD.map(limb), 4, (x, y, z) => headRelief(x, y, z) - by)]
const PALATE = recessed(shape([[300.6, 80], [304.6, 81.6], [309.2, 85.4], [313.2, 90.6], [316.8, 95.8], [319.4, 102], [317.6, 104], [314.6, 97.8], [310.6, 92], [306, 88], [301, 86.4]], [0, 5, 6, 10]), 7)
const GULLET = [[7.4, 4.4], [4.6, 2.5]].map(([long, wide]) => recessed(shape(Array.from({ length: 10 }, (_, i): Pt => {
  const [c, s] = [Math.cos((i * Math.PI) / 5) * long, Math.sin((i * Math.PI) / 5) * wide]
  return [313.4 + 0.62 * c - 0.78 * s, 101 + 0.78 * c + 0.62 * s]
})), 14))
/** Narina: a fenda sob a asa do focinho, que o desenho deixa em preto. */
const NOSTRIL = [skinned(shape([[309.4, 73.6], [312.4, 72.3], [315, 73], [315.8, 75.2], [313.4, 73.7]], [0, 3]), [limb('skull')], 4, headRelief)]
const posed = (skins: Skin[], f: Frame) => skins.map((skin) => outline(flex(skin, f))).join('')
/** Um ponto preso à pele, para o que é desenhado na hora sair do lugar certo. */
const anchor = (x: number, y: number, ...bones: Bone[]) => skinned(`M${x} ${y}`, bones.map(limb), 4, headRelief)
const seen = (skin: Skin, f: Frame) => {
  const [x, y, z] = flex(skin, f).p
  return project([x, y, z])
}

/** As duas margens de uma fita que segue points; width é a grossura em cada altura u (0 a 1). */
function banks(points: Pt[], width: (u: number) => number) {
  const last = points.length - 1
  return [1, -1].map((sign) => points.map(([x, y], i): Pt => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(last, i + 1)]]
    const half = (width(i / last) * sign) / 2 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)
    return [x - (b[1] - a[1]) * half, y + (b[0] - a[0]) * half]
  }))
}
function ribbon(points: Pt[], width: (u: number) => number) {
  const [left, right] = banks(points, width)
  return `M${p2(left[0])}${smooth([...left, ...right.reverse()])}Z`
}

/** Raiz e ponta do canino de cima e a ponta do dente que sobe atrás dele. */
const BITE = [anchor(307.4, 82.2, 'skull'), anchor(303.7, 89.2, 'skull'), anchor(304.9, 94.6, 'jaw')]
/** Quanto a boca está aberta, em unidades do desenho: negativa quando os dentes se cruzam. */
function gape(f: Frame) {
  const [[rx, ry], [ax, ay], [bx, by]] = BITE.map((skin) => seen(skin, f))
  return ((bx - ax) * (ax - rx) + (by - ay) * (ay - ry)) / (Math.hypot(ax - rx, ay - ry) || 1)
}

/** Profundidade da língua, no meio da boca, entre as duas fileiras de dentes. */
const DEEP = 89
/** Língua deitada no sulco da mandíbula, da garganta para a frente, e a forquilha: ponta de cima, vão e ponta de baixo. */
const TONGUE: Pt[] = [[314.8, 109.8], [314.6, 105.4], [311.4, 101], [307.6, 96.8], [304.8, 92.8], [303.6, 90]]
const FORK: Pt[] = [[304.6, 85.4], [303.4, 88.2], [301.6, 86.8]]
/** Na frente ela ondula e às vezes estala; com o fogo, arqueia para o céu da boca; com a boca fechando, deita no fundo. */
function tongue(f: Frame, { t, fire }: Breath) {
  const flat = 1 - ramp(gape(f), -0.5, 4)
  const flick = plateau(t % 5.3, 2.1, 2.4, 2.7, 3.2) * Math.sin(t * 15)
  const place = ([x, y]: Pt, u: number): Pt => {
    const [dx, dy] = [0.8 * Math.sin(t * 1.5 - u * 2.4) + 0.7 * flick + 1.8 * fire - 0.6 * flat, 0.5 * Math.sin(t * 1.1 - u * 2) - 2.6 * fire + 4.6 * flat]
    return project(apply(f.jaw, lift(x + dx * u * u, y + dy * u, DEEP)))
  }
  const spine = TONGUE.map((p, i) => place(p, i / 6))
  const [upper, gap, lower] = FORK.map((p) => place(p, 1))
  const [back, belly] = banks(spine, (u) => 1.2 + 2.6 * Math.sin(Math.PI * (0.08 + 0.74 * u)) * (1 - 0.25 * u))
  return {
    body: `M${p2(back[0])}${smooth([...back, upper])}${smooth([upper, gap])}${smooth([gap, lower])}${smooth([lower, ...belly.reverse()])}Z`,
    sheen: ribbon(back.slice(1, 6).map((p, i) => mixPt(p, spine[i + 1], 0.3)), (u) => 0.8 * Math.sin(Math.PI * (0.05 + 0.9 * u))),
    groove: ribbon(spine.slice(0, 5), (u) => 0.75 * Math.sin(Math.PI * (0.1 + 0.88 * u))),
  }
}

/** Fios de baba: de um dente de cima a um de baixo, e a barriga que cada um faz com a boca quase fechada. */
const DROOL: [from: Skin, to: Skin, sag: number][] = [
  [anchor(296.3, 86.2, ...HEAD), anchor(296.6, 91.1, ...HEAD), 1.4],
  [BITE[1], BITE[2], 1.6],
  [anchor(311.5, 96.6, 'skull'), anchor(312.3, 101.4, 'jaw'), 1.2],
]
/** A boca abre, o fio estica: perde a barriga, afina e arrebenta. Com os dentes encostados não há fio. */
function drool(f: Frame, t: number) {
  return DROOL.map(([from, to, sag], i) => {
    const [a, b] = [seen(from, f), seen(to, f)]
    const open = Math.hypot(b[0] - a[0], b[1] - a[1])
    const slack = clamp(1.5 - open / 6)
    const points = [0, 0.3, 0.7, 1].map((u): Pt => {
      const [x, y] = mixPt(a, b, u)
      return [x + 0.35 * Math.sin(t * 2.3 + i * 2) * Math.sin(Math.PI * u), y + sag * slack * Math.sin(Math.PI * u)]
    })
    return ribbon(points, (u) => plateau(open, 1.5, 4, 8, 11) * (0.26 + 0.2 * slack + 0.35 * (2 * u - 1) ** 6))
  }).join('')
}

const NOSE = anchor(313.8, 73.4, 'skull')
/** Compasso da respiração do rig (motion.ts): a fumaça sai quando o peito desce, sobe e se desfaz. */
const BREATH = 4.2
function smoke(f: Frame, t: number) {
  const [x, y] = seen(NOSE, f)
  const age = (t % BREATH) / BREATH
  // Um fio só, preso à narina enquanto existe: cresce, ondula mais longe dela e se desfaz pela ponta.
  const reach = 0.15 + 0.75 * ramp(age, 0.12, 0.8)
  const points = Array.from({ length: 8 }, (_, k): Pt => {
    const a = (k / 7) * reach
    return [x + 13 * a + 7 * a * Math.sin(a * 9 - t * 1.5), y - 46 * a + 9 * a * a]
  })
  return ribbon(points, (u) => (0.6 + 3.4 * u) * (1 - u) ** 0.6)
}

type Rgb = [number, number, number]
/** Cor de cada peça fria e acesa pelo fogo; a cinza escurece as duas. */
const PAINT: Record<string, [cold: Rgb, blazing: Rgb]> = {
  tongue: [[118, 34, 16], [168, 52, 14]],
  sheen: [[206, 92, 58], [255, 160, 80]],
  bone: [[122, 104, 96], [196, 112, 54]],
  enamel: [[214, 216, 220], [255, 226, 168]],
  gum: [[74, 24, 17], [138, 42, 16]],
}
export function drawMouth(ink: Ink, f: Frame, breath: Breath) {
  const { t, heat, fire, ash } = breath
  for (const [piece, [cold, blazing]] of Object.entries(PAINT)) ink.tint(`maw.${piece}`, `rgb(${cold.map((c, i) => Math.round(lerp(c, blazing[i], fire) * (1 - 0.4 * ash))).join()})`)
  ink.d('maw.gap', posed(GAP, f))
  ink.d('maw.hole', posed(HOLE, f))
  ink.d('maw.palate', posed(PALATE, f))
  GULLET.forEach((skins, i) => {
    ink.d(`maw.gullet.${i}`, posed(skins, f))
    ink.tint(`maw.gullet.${i}`, molten(heat * (1.2 + 0.25 * i + 0.4 * fire)))
  })
  for (const [piece, d] of Object.entries(tongue(f, breath))) ink.d(piece === 'body' ? 'maw.tongue' : `maw.${piece}`, d)
  ink.tint('maw.groove', molten(heat * (0.95 + 0.5 * fire)))
  ink.d('maw.bone', posed(BONE, f))
  ink.d('maw.enamel', posed(ENAMEL, f))
  ink.d('maw.gum', posed(GUM, f))
  ink.d('maw.drool', drool(f, t))
  ink.tint('maw.drool', molten(heat * (1.35 + 0.3 * fire)))
  ink.fade('maw.drool', 1 - ash * 1.3)
  ink.d('maw.nostril', posed(NOSTRIL, f))
  // Fria, a narina quase some: acesa o tempo todo, viraria um segundo olho.
  ink.tint('maw.nostril', molten(heat * (0.16 + 1.15 * fire)))
  ink.d('maw.smoke', smoke(f, t))
  ink.fade('maw.smoke', 0.34 * (1 - ash) * plateau(t % BREATH, 0.7, 1.4, 2.4, 4.1))
}
