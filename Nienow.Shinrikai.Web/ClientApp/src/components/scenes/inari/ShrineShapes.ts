import { add, dist, num, polar, pt, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'

/*
 * Cores e massas de mato do perto da estrada de Inari. O luar vem do alto à direita: o que se chama
 * lit fica desse lado, e o dark, à esquerda e embaixo; sun é a beirada da esquerda, que só acende quando amanhece.
 */

export const MOONLIT = '#C9D8FF'
export const RISING = '#FFC38A'
export const STONE = { deep: '#1B2032', dark: '#333A52', mid: '#565F7B', lit: '#AEBCDF', cut: '#8C93A8', moss: '#33472F', mossLit: '#7C9660' }

/** Mistura de duas cores #RRGGBB, com k da segunda. */
export const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`

/** Folha em lança: nasce em p, aponta para deg. */
export const leaf = (p: Pt, deg: number, len: number, w: number) => {
  const m = add(p, polar(len * 0.42, deg))
  return `M${pt(p)}Q${pt(add(m, polar(w, deg + 90)))} ${pt(add(p, polar(len, deg)))}Q${pt(add(m, polar(w, deg - 90)))} ${pt(p)}Z`
}

export type Mass = { dark: string; mid: string; lit: string; sun: string }
// Contorno fechado em lóbulos: cada par de pontos vizinhos vira um arco que estufa para fora.
const lobed = ([cx, cy]: Pt, rx: number, ry: number, n: number, seed: number) => {
  const pts = Array.from({ length: n }, (_, i): Pt => {
    const [x, y] = polar(pick(seed + i, 0.84, 1.12), (i / n) * 360)
    return [cx + x * rx, cy + y * ry]
  })
  return `M${pt(pts[0])}${pts.map((p, i) => {
    const q = pts[(i + 1) % n]
    const r = num(dist(p, q) * pick(seed + i + 50, 0.52, 0.9))
    return `A${r} ${r} 0 0 1 ${pt(q)}`
  }).join('')}Z`
}

/** Copa ou moita: a massa em sombra, tufos em meio-tom que sobem para o luar e as folhas acesas na crista deles. */
export const bush = ([cx, cy]: Pt, rx: number, ry: number, seed: number): Mass => {
  const heads = Array.from({ length: 5 }, (_, i): [Pt, number] => {
    const [x, y] = polar(pick(seed + i + 20, 0.3, 0.72), -165 + i * 40)
    return [[cx + x * rx, cy + y * ry], pick(seed + i + 30, 0.34, 0.5)]
  })
  // Folhas acesas em volta de cada tufo, a partir do ângulo from.
  const crown = (from: number) => heads.flatMap(([[x, y], k], i) => Array.from({ length: 11 }, (_, j) => {
    const [dx, dy] = polar(pick(seed + i * 7 + j, 0.62, 1.12), from + j * 15)
    return leaf([x + dx * rx * k * 1.15, y + dy * ry * k * 0.75], from + 30 + j * 15 + pick(seed + i * 11 + j + 60, -40, 40), pick(seed + i + j + 80, 1.1, 2.4), 0.55)
  })).join('')
  return {
    dark: lobed([cx, cy], rx, ry, 19, seed),
    mid: heads.map(([c, k], i) => lobed(c, rx * k * 1.15, ry * k * 0.75, 12, seed + i * 9)).join(''),
    lit: crown(-140),
    sun: crown(-215),
  }
}

/**
 * Cedro (sugi): cone estreito de ramos caídos. O meio-tom é o mesmo cone, menor e puxado para o lado da lua, e a luz pega
 * só a ponta dos ramos da direita.
 */
export const sugi = (x: number, y: number, h: number, seed: number): Mass => {
  const n = Math.round(h / 3.4)
  const step = h / n
  const spread = (i: number, side: number) => h * (0.02 + 0.15 * ((i + 1) / n) ** 0.8) * pick(seed + i * 2 + side * 40, 0.62, 1.22)
  // Cada lado é uma lista de ponto, controle, ponto...: de trás para a frente ela continua valendo, e o contorno fecha.
  const side = (sign: number, k: number, dx: number): Pt[] => [[x + dx, y - h], ...Array.from({ length: n }, (_, i): Pt[] => {
    const [w, top] = [spread(i, sign) * k * sign, y - h + i * step]
    return [[x + dx + w * 0.7, top + step * 0.5], [x + dx + w, top + step * 1.5], [x + dx + w * 0.8, top + step * 1.2], [x + dx + w * 0.55, top + step * 1.25]]
  }).flat()]
  const quads = (pts: Pt[]) => pts.slice(1).map((p, i) => `${i % 2 ? ' ' : 'Q'}${pt(p)}`).join('')
  const cone = (k: number, dx: number) => {
    const [right, left] = [side(1, k, dx), side(-1, k, dx).reverse()]
    return `M${pt(right[0])}${quads(right)}L${pt(left[0])}${quads(left)}Z`
  }
  const tips = (sign: number, from: number, to: number) => Array.from({ length: n - 2 }, (_, i) => {
      const [w, top] = [spread(i, sign) * sign, y - h + i * step]
      const inner = pick(seed + i + 70, from, to)
      return `M${num(x + w * inner)} ${num(top + step * 0.5)}Q${num(x + w * 0.8)} ${num(top + step * 0.6)} ${num(x + w)} ${num(top + step * 1.5)}Q${num(x + w * 0.74)} ${num(top + step)} ${num(x + w * inner)} ${num(top + step * 0.5)}Z`
  }).join('')
  return { dark: cone(1, 0), mid: cone(0.6, h * 0.024), lit: tips(1, 0.3, 0.6), sun: tips(-1, -0.1, 0.2) }
}
