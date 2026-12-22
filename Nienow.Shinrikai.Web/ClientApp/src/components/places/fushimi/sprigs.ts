import { noise, num, polar, pt, type Pt } from '../../battle/art'
import type { Limb } from './leafage'

/** Folhas em cachos, para as copas de perto: a borda de uma massa é feita de raminhos, e não de pontos espalhados. */
// Folha ovada de ponta fina, presa em c e virada para deg.
const blade = (c: Pt, len: number, deg: number, wide: number) => {
  const [tx, ty] = polar(len, deg)
  const [nx, ny] = polar(len * wide, deg + 90)
  return `M${pt(c)}q${num(tx * 0.34 + nx)} ${num(ty * 0.34 + ny)} ${num(tx)} ${num(ty)}q${num(-tx * 0.5 - nx * 1.1)} ${num(-ty * 0.5 - ny * 1.1)} ${num(-tx)} ${num(-ty)}`
}
/** Raminho: três a cinco folhas que saem do mesmo broto, abertas em leque em volta de deg. */
const sprig = (c: Pt, size: number, deg: number, seed: number) => Array.from({ length: 3 + Math.floor(noise(seed) * 3) }, (_, i) =>
  blade(c, size * (0.7 + noise(seed + i * 3) * 0.6), deg + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 38 + (noise(seed + i * 5) - 0.5) * 26, 0.24 + noise(seed + i) * 0.14)).join('')

type Mass = { at: Pt; rx: number; ry: number; seed: number }
/** Franja de raminhos na borda de uma massa, entre os ângulos a0 e a1 (graus): caem com o peso para fora e para baixo. */
export const fringe = ({ at: [x, y], rx, ry, seed }: Mass, a0: number, a1: number, n: number, size: number, reach = 0.92) =>
  Array.from({ length: n }, (_, k) => {
    const deg = a0 + ((a1 - a0) * (k + noise(seed + k))) / n
    const [dx, dy] = polar(reach * (0.86 + noise(seed + k * 3) * 0.2), deg)
    // O peso puxa a folha para baixo: metade do rumo é o da borda, metade é o chão.
    const hang = Math.atan2(Math.sin((deg * Math.PI) / 180) + 0.7, Math.cos((deg * Math.PI) / 180)) * (180 / Math.PI)
    return sprig([x + dx * rx, y + dy * ry], size, hang, seed + k * 17)
  }).join('')
/** Raminhos no rosto da massa, a (dx, dy) do centro dela. */
export const face = ({ at: [x, y], rx, ry, seed }: Mass, dx: number, dy: number, spread: number, n: number, size: number) =>
  Array.from({ length: n }, (_, k) => {
    const [px, py] = polar(Math.sqrt(noise(seed + k * 7 + 1)) * spread, noise(seed + k * 7) * 360)
    return sprig([x + (dx + px) * rx, y + (dy + py) * ry], size, 40 + noise(seed + k * 7 + 2) * 130, seed + k * 19 + 5)
  }).join('')

/** Folhas que já se soltaram, abaixo da copa: vão rareando para o chão, levadas para a direita. */
export const loose = (masses: Mass[], h: number, size: number) => masses.filter((_, k) => k % 3 === 0).map(({ at: [x, y], ry, seed }) => {
  const fall = noise(seed + 61) ** 1.6 * h * 0.3
  return blade([x + fall * 0.35 + (noise(seed + 63) - 0.5) * 12, y + ry * 1.3 + fall], size, noise(seed + 62) * 360, 0.3)
}).join('')

/** Lenticelas da casca da cerejeira: riscos curtos atravessados no tronco, curvos porque ele é redondo. */
export const lenticels = (limbs: Limb[], width: (lvl: number) => number, seed: number) => limbs.filter((l) => l.lvl < 2).map((l, j) => {
  const n = Math.round(l.len / 6)
  return Array.from({ length: n }, (_, k) => {
    const [t, k0] = [(k + noise(seed + j * 31 + k)) / n, noise(seed + j * 17 + k * 3)]
    const u = 1 - t
    const [x, y] = [0, 1].map((a) => u * u * l.from[a] + 2 * u * t * l.mid[a] + t * t * l.to[a])
    const r = width(l.lvl) * (1 - t * 0.34)
    // Atravessada: perpendicular ao rumo do galho.
    const [dx, dy] = polar(r * (0.4 + k0 * 0.8), l.deg + 90)
    const off = (noise(seed + j + k * 5) - 0.5) * r
    return `M${num(x - dx * 0.5 + off * 0.5)} ${num(y - dy * 0.5)}q${num(dx * 0.5)} ${num(dy * 0.5 + r * 0.16)} ${num(dx)} ${num(dy)}`
  }).join('')
}).join('')
