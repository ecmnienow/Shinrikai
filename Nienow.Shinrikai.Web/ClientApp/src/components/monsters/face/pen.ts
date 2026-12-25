import type { Pt } from '../../battle/art'
import { line, p2, smooth } from '../body/kin'

/** Mistura duas cores: a sombra da pele puxa para o rubor da personagem, quente ou frio, nunca para o cinza. */
export const blend = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`

/** Volta fechada e suave por todos os pontos. */
export const closed = (p: Pt[]) => {
  const q = (i: number) => p[(i + p.length) % p.length]
  return `M${p2(p[0])}${p.map((b, i) => {
    const [a, c, e] = [q(i - 1), q(i + 1), q(i + 2)]
    return `C${p2([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${p2([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${p2(c)}`
  }).join('')}Z`
}

/** Traço de pincel: forma cheia cuja espessura, width(t), varia ao longo da linha. */
export const brush = (p: Pt[], width: (t: number) => number) => {
  const last = p.length - 1
  const side = (k: number) => p.map(([x, y], i): Pt => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(last, i + 1)]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const reach = (width(i / last) * k) / (2 * (Math.hypot(dx, dy) || 1))
    return [x - dy * reach, y + dx * reach]
  })
  const back = side(-1).reverse()
  return `${line(side(1))}L${p2(back[0])}${smooth(back)}Z`
}
/** Espessura que nasce e morre em ponta, com o máximo na altura at da linha. */
export const swell = (peak: number, at = 0.5) => (t: number) => peak * Math.sin(Math.PI * t ** (Math.log(0.5) / Math.log(at))) ** 0.8
