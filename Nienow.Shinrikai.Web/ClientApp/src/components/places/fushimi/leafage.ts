import { noise, num, polar, pt, type Pt } from '../../battle/art'
import { lerp } from '../fluelen/draw'

/**
 * Formas de folhagem da mata, em caminhos que se somam num <path> só. Nenhuma é oval: a borda é sempre de festões, e a
 * parte acesa de cada massa é uma calota de barra rasgada, que deixa a sombra da própria massa aparecer embaixo.
 */
export const oval = ([x, y]: Pt, rx: number, ry: number) =>
  `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0Z`

// Cor da folha por espécie e estação; nas caducas, a do inverno é a dos raminhos nus vistos de longe.
export const LEAF = {
  sugi: ['#35573F', '#24493A', '#38503A', '#46524A'],
  hinoki: ['#46683F', '#33593A', '#4A5E3A', '#4C5E50'],
  pine: ['#5C7C46', '#466F3C', '#5E7440', '#52664E'],
  kashi: ['#6A8E42', '#41702F', '#5C7236', '#566A50'],
  shii: ['#94AE4E', '#56863A', '#7C8840', '#64745C'],
  konara: ['#B2C866', '#5F8F3C', '#C08A3A', '#8E807C'],
  sakura: ['#F3C6D2', '#4F8238', '#C86A38', '#8E8286'],
  maple: ['#AACB58', '#5A9238', '#D0381E', '#8C7E80'],
  gold: ['#C4D870', '#6A9C3E', '#EFA428', '#948A84'],
  bamboo: ['#A9B052', '#76A042', '#8E9E48', '#84946A'],
}
export type Species = keyof typeof LEAF
export const SPECIES = Object.keys(LEAF) as Species[]
export const isBare = (sp: Species, s: number) => s === 3 && ['konara', 'sakura', 'maple', 'gold'].includes(sp)

const TAU = Math.PI * 2
const onArc = ([x, y]: Pt, rx: number, ry: number, a: number, k: number): Pt => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]
// Contorno de curvas [controle, fim] a partir de start, em passos relativos: na mata inteira poupa um terço do texto.
const trace = (start: Pt, curves: Pt[][]) =>
  `M${pt(start)}${curves.map(([c, to], i) => {
    const [x, y] = i === 0 ? start : curves[i - 1][1]
    return `q${num(c[0] - x)} ${num(c[1] - y)} ${num(to[0] - x)} ${num(to[1] - y)}`
  }).join('')}Z`
// Festões de a0 a a1 (radianos): cada um estufa para fora e fecha num vinco, como os tufos na borda de uma copa.
const festoons = (c: Pt, rx: number, ry: number, seed: number, a0: number, a1: number, n: number) => {
  const step = (a1 - a0) / n
  return Array.from({ length: n }, (_, i): Pt[] => {
    const [bulge, dent] = [1.14 + noise(seed + i * 1.3) * 0.26, i === n - 1 ? 1 : 0.86 + noise(seed + i * 2.1) * 0.2]
    return [onArc(c, rx, ry, a0 + step * (i + 0.3 + noise(seed + i) * 0.4), bulge), onArc(c, rx, ry, a0 + step * (i + 1), dent)]
  })
}

/** Massa inteira de folhas, fechada, com n festões. */
export const mass = (c: Pt, rx: number, ry: number, seed: number, n = 9) =>
  trace(onArc(c, rx, ry, 0, 1), festoons(c, rx, ry, seed, 0, TAU, n))

/**
 * Calota acesa de uma massa: dorso em festões virado para o sol (alto, à esquerda) e barra de baixo rasgada. turn
 * (radianos) deita a divisa de luz e sombra na diagonal, para as copas pequenas não virarem riscos horizontais.
 */
export const billow = (c: Pt, rx: number, ry: number, seed: number, n = 6, turn = 0) => {
  const [a0, a1] = [2.72 + noise(seed) * 0.3 - turn, 5.75 + noise(seed + 1) * 0.35 - turn]
  const [left, right] = [onArc(c, rx, ry, a0, 1), onArc(c, rx, ry, a1, 1)]
  const m = Math.max(1, Math.round(n / 2))
  const hem = Array.from({ length: m }, (_, i): Pt[] => {
    const [x, y] = lerp(right, left, (i + 0.5) / m)
    const end = lerp(right, left, (i + 1) / m)
    const drop = i === m - 1 ? 0 : (noise(seed + i * 3) - 0.35) * ry * 0.4
    const sag = 0.5 + noise(seed + i * 5) * 0.4
    return [[x + rx * sag * Math.sin(turn), y + ry * sag * Math.cos(turn)], [end[0], end[1] + drop]]
  })
  return trace(left, [...festoons(c, rx, ry, seed, a0, a1, n), ...hem])
}

/** Camada do bordo: estendida na horizontal, dorso baixo em corcovas e barra em festões que pendem; tilt inclina. */
export const layer = ([cx, cy]: Pt, rx: number, ry: number, seed: number, tilt = 0, n = 5) => {
  const edge = (u: number, k: number): Pt => [cx + (u * 2 - 1) * rx, cy + (u - 0.5) * tilt * rx + k * ry * Math.max(0, Math.sin(u * Math.PI)) ** 0.6]
  const back = Array.from({ length: n }, (_, i) => [edge((i + 0.5) / n, -1.3 - noise(seed + i) * 0.6), edge((i + 1) / n, -0.66 - noise(seed + i * 3) * 0.3)])
  const hem = Array.from({ length: n }, (_, i) => {
    const tip = edge(1 - (i + 0.2 + noise(seed + i) * 0.6) / n, 0.5 + noise(seed + i * 5) * 1.7)
    return [tip, edge(1 - (i + 1) / n, noise(seed + i * 7) * 0.5)]
  })
  return trace(edge(0, 0), [...back, ...hem])
}

/** Ramo de conífera que sai do tronco e pende em franjas; dir é o lado (-1 ou 1). */
export const bough = ([x, y]: Pt, dir: number, reach: number, drop: number, seed: number, teeth = 3) => {
  const tip: Pt = [x + dir * reach, y + drop]
  const under = Array.from({ length: teeth }, (_, i) => {
    const t = 1 - (i + 1) / (teeth + 0.4)
    const px = x + dir * reach * t
    return `Q${num(px + dir * reach * 0.2)} ${num(y + drop * (1.05 + t * 0.4 + noise(seed + i) * 0.5))} ${num(px)} ${num(y + drop * (0.5 + t * 0.35))}`
  }).join('')
  return `M${pt([x, y - drop * 0.1])}Q${num(x + dir * reach * 0.55)} ${num(y + drop * 0.05)} ${pt(tip)}${under}L${num(x)} ${num(y + drop * 0.7)}Z`
}

/** Almofada de agulhas do akamatsu: chata embaixo, de dorso em tufos. */
export const cushion = ([cx, cy]: Pt, rx: number, ry: number, seed: number, n = 5) =>
  trace([cx - rx, cy], [...Array.from({ length: n }, (_, i): Pt[] => {
    const x = cx - rx + ((i + 1) * 2 * rx) / n
    const h = Math.sin(((i + 0.5) / n) * Math.PI)
    return [[x - rx / n, cy - ry * (0.9 + h * (1 + noise(seed + i) * 0.7))], [x, cy - (i === n - 1 ? 0 : ry * h * 0.75)]]
  }), [[cx + rx * 0.3, cy + ry * 0.55], [cx - rx, cy]]])

export type Mark = 'dash' | 'dot' | 'star' | 'needle' | 'blade'
/** Folhas soltas em volta de uma massa, mais densas na borda: a marca muda com a espécie. */
export const marks = (kind: Mark, [x, y]: Pt, rx: number, ry: number, seed: number, count: number, size: number, reach = 1.1) =>
  Array.from({ length: count }, (_, k) => {
    const a = noise(seed + k * 2) * TAU
    const d = noise(seed + k * 2 + 1) ** 0.42 * reach
    const [px, py] = [x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry]
    const turn = noise(seed + k * 3) * 360
    if (kind === 'dot') return `M${num(px)} ${num(py)}h.1`
    if (kind === 'star') return [-150, -90, -30].map((deg) => `M${pt([px, py])}l${pt(polar(size * 1.5, deg + 180 + turn / 8))}`).join('')
    if (kind === 'needle') return [-125, -90, -55].map((deg) => `M${pt([px, py])}l${pt(polar(size * 1.6, deg + turn / 18))}`).join('')
    return `M${pt([px, py])}l${pt(polar(size * (kind === 'blade' ? 2.4 : 1.4), kind === 'blade' ? 35 + turn / 3.3 : turn))}`
  }).join('')

/** Galho: de from a to, com barriga em mid; len e lvl dão a grossura e o que nasce na ponta. */
export type Limb = { from: Pt; mid: Pt; to: Pt; deg: number; len: number; lvl: number; seed: number }
export type Habit = { fork: number[]; spread: number; level: number; ratio: number; wander: number }
/**
 * Ramagem: cada galho se abre em fork[lvl] outros no leque spread (graus). level puxa os galhos para a horizontal (0 a
 * 1), ratio é o comprimento de um nível para o outro e wander, o quanto eles serpenteiam.
 */
export const ramify = (from: Pt, deg: number, len: number, habit: Habit, seed: number, lvl = 0): Limb[] => {
  const step = polar(len, deg)
  const bow = polar(len * (noise(seed + 9) - 0.5) * habit.wander, deg + 90)
  const to: Pt = [from[0] + step[0], from[1] + step[1]]
  const limb: Limb = { from, mid: [from[0] + step[0] * 0.5 + bow[0], from[1] + step[1] * 0.5 + bow[1]], to, deg, len, lvl, seed }
  const n = habit.fork[lvl] ?? 0
  const kids = Array.from({ length: n }, (_, i) => {
    const fan = n === 1 ? noise(seed + 4) - 0.5 : i / (n - 1) - 0.5
    const open = deg + fan * habit.spread * (1 - lvl * 0.08) + (noise(seed + i * 7 + 1) - 0.5) * 22
    const flat = open < -90 ? -172 : -8
    const angle = open + (flat - open) * habit.level
    // O galho do meio continua o tronco; os dos lados saem antes da ponta.
    const root = lerp(limb.mid, to, i === Math.floor(n / 2) ? 1 : 0.55 + noise(seed + i) * 0.45)
    return ramify(root, angle, len * habit.ratio * (0.8 + noise(seed + i * 5 + 2) * 0.4), habit, seed * 1.7 + i * 13 + 3, lvl + 1)
  })
  return [limb, ...kids.flat()]
}
export const twig = ({ from, mid, to }: Limb) => `M${pt(from)}Q${pt(mid)} ${pt(to)}`
/** O mesmo galho cheio, afinando do raio r0 ao r1. */
export const bole = ({ from, mid, to }: Limb, r0: number, r1: number) => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const l = Math.hypot(dx, dy) || 1
  const [nx, ny] = [-dy / l, dx / l]
  const off = ([x, y]: Pt, r: number): Pt => [x + nx * r, y + ny * r]
  const r = (r0 + r1) / 2
  return `M${pt(off(from, r0))}Q${pt(off(mid, r))} ${pt(off(to, r1))}L${pt(off(to, -r1))}Q${pt(off(mid, -r))} ${pt(off(from, -r0))}Z`
}
