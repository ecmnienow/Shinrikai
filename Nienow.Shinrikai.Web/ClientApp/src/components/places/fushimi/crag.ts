import { noise, num, pt, type Pt } from '../../battle/art'
import { lerp, poly } from '../fluelen/draw'
import { billow, mass } from './leafage'
import { field } from './layout'

/**
 * Afloramento de chert na grota: um paredão só, partido por juntas quase verticais e por camadas que mergulham para a
 * direita. A pedra é uma malha de lascas, cada uma com o tom do lado para que olha; o musgo escorre dos degraus.
 */
const [COLS, ROWS] = [15, 9]
export const TONES = [0.52, 0.72, 0.92, 1.14, 1.38]

// Perfil do alto (0 a 1) ao longo da parede: três cabeços desiguais, de topo partido em degraus.
const HEADS = [[0.18, 0.22, 0.6], [0.45, 0.27, 1], [0.78, 0.26, 0.76]]
const skyline = (u: number, seed: number) => {
  const head = Math.max(...HEADS.map(([c, w, h]) => h * Math.max(0, 1 - Math.abs((u - c) / w) ** 3)))
  return Math.max(0.12, head - (noise(seed + Math.floor(u * 11)) * 0.2))
}
export const crag = ([x, y]: Pt, w: number, h: number, seed: number) => {
  // Relevo da pedra: blocos salientes e recuados; a lasca clareia quando olha para a esquerda ou para cima.
  const bulge = (i: number, j: number) => noise(seed + Math.floor(i / 2) * 7 + Math.floor((j + i * 0.3) / 2) * 31) + field(i / 3, j / 2, seed) * 0.6
  const node = (i: number, j: number): Pt => {
    const [u, v] = [i / COLS, j / ROWS]
    const top = skyline(u, seed)
    const loose = j === 0 || j === ROWS ? 0.3 : 1
    return [
      x + (u - 0.5) * w * (1 + v * 0.12) + (noise(seed + i * 13 + j * 5) - 0.5) * (w / COLS) * 0.9,
      y - h * top * (1 - v) + u * h * 0.08 + (noise(seed + i * 3 + j * 17) - 0.5) * (h / ROWS) * loose,
    ]
  }
  const chips = Array.from({ length: COLS * ROWS * 2 }, (_, k) => {
    const [i, j, low] = [(k >> 1) % COLS, Math.floor((k >> 1) / COLS), k % 2]
    const slopeX = bulge(i + 1, j) - bulge(i, j)
    const slopeY = bulge(i, j + 1) - bulge(i, j)
    const tone = 2 + slopeX * 1.9 + slopeY * 1.3 + (low ? -0.7 : 0.4) - (j / ROWS) * 0.9 + (noise(seed + k * 3) - 0.5) * 0.8
    const corners = low ? [node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)] : [node(i, j), node(i + 1, j), node(i, j + 1)]
    return { tone: Math.max(0, Math.min(TONES.length - 1, Math.round(tone))), d: poly(corners) }
  })
  const rim = Array.from({ length: COLS + 1 }, (_, i) => node(i, 0))
  // Juntas: descem da borda pela malha, abrindo em cunha onde a rocha cedeu.
  const seams = [2, 4, 6, 7, 9, 11, 13].map((i, k) => Array.from({ length: 4 + (k % 4) }, (_, j) => node(i + (j > 3 ? 1 : 0), j)))
  const clefts = seams.map((s, k) => {
    const wide = w * 0.012 * (0.6 + noise(seed + k))
    return poly([...s, ...[...s].reverse().map(([px, py], j, all): Pt => [px + wide * Math.sin((j / all.length) * Math.PI), py])])
  }).join('')
  const beds = [2, 4, 6].map((j) => `M${Array.from({ length: COLS - 1 }, (_, i) => pt(node(i + 1, j))).filter((_, i) => noise(seed + i + j * 9) > 0.24).join('L')}`).join('')
  // Degraus onde a terra se junta: a borda de cima e uns ressaltos da face.
  const ledges = [...rim.slice(1, -1).map((p, k) => ({ p, r: w * (0.035 + noise(seed + k) * 0.03) })), ...[[3, 3], [5, 4], [8, 3], [10, 5], [12, 3], [6, 6], [2, 6]].map(([i, j], k) => ({ p: node(i, j), r: w * (0.03 + noise(seed + k * 5) * 0.03) }))]
  const lit = (k: number, up: number, draw: typeof mass) => ledges.map(({ p, r }, i) => draw([p[0] - r * 0.1, p[1] - r * up], r * k * 0.95, r * k * 0.34, seed + i * 7, 7)).join('')
  // Língua de musgo: segue a água que desce do degrau e acaba em ponta.
  const tongue = ({ p: [px, py], r }: { p: Pt; r: number }, k: number) => {
    const long = r * (1.2 + noise(seed + k * 11) * 3.4)
    return `M${pt([px - r * 0.7, py])}Q${pt([px - r * 0.5, py + long * 0.5])} ${pt([px - r * 0.1, py + long])}Q${pt([px + r * 0.1, py + long * 0.45])} ${pt([px + r * 0.3, py + long * 0.6])}Q${pt([px + r * 0.5, py + long * 0.2])} ${pt([px + r * 0.8, py])}Z`
  }
  const foot = Array.from({ length: 14 }, (_, k): Pt => [x + ((k + 0.5) / 14 - 0.5) * w * 1.16, y + h * 0.06 + noise(seed + k * 4) * h * 0.09])
  return {
    tones: TONES.map((_, t) => chips.filter((c) => c.tone === t).map((c) => c.d).join('')),
    clefts, beds,
    rim: rim.slice(0, -1).filter((_, k) => k % 3 !== 1).map((p, k) => `M${pt(p)}L${pt(lerp(p, rim[rim.indexOf(p) + 1], 0.8 + k * 0.01))}`).join(''),
    moss: lit(1, 0, mass) + ledges.map(tongue).join(''),
    mossLit: lit(0.78, 0.12, billow),
    // Rosetas de líquen, só na pedra seca do alto.
    lichen: Array.from({ length: 18 }, (_, k) => {
      const p = node(1 + Math.floor(noise(seed + k * 9) * (COLS - 2)), 1 + Math.floor(noise(seed + k * 6) * 4))
      return mass(p, w * (0.006 + noise(seed + k) * 0.008), w * 0.007, seed + k, 5)
    }).join(''),
    shade: mass([x + w * 0.08, y + h * 0.06], w * 0.62, h * 0.15, seed, 14),
    // Tálus: lascas caídas ao pé, cada uma com o topo claro.
    scree: foot.map((p, k) => mass(p, w * (0.022 + noise(seed + k) * 0.03), h * 0.045, seed + k * 3, 5)).join(''),
    screeLit: foot.map(([px, py], k) => billow([px - 0.4, py - h * 0.012], w * (0.016 + noise(seed + k) * 0.022), h * 0.03, seed + k * 3, 3, 0.4)).join(''),
    ferns: [...ledges.filter((_, k) => k % 3 === 0).map(({ p, r }) => ({ p, len: r * 1.4 })), ...foot.filter((_, k) => k % 3 === 1).map((p) => ({ p, len: w * 0.09 }))].map(({ p, len }, k) => shida(p, len, seed + k * 13)).join(''),
    snow: lit(1.1, 0.35, billow),
  }
}

/** Touceira de samambaia (shida): cinco frondes em arco, com as pinas penduradas dos dois lados da nervura. */
export const shida = ([x, y]: Pt, len: number, seed: number) => [-1, -0.55, 0.1, 0.6, 1].map((side, k) => {
  const reach = len * (0.8 + noise(seed + k) * 0.4)
  const tip: Pt = [x + side * reach, y - reach * (0.5 - Math.abs(side) * 0.3)]
  const bow: Pt = [x + side * reach * 0.45, y - reach * (1 - Math.abs(side) * 0.25)]
  const pinnae = Array.from({ length: 6 }, (_, i) => {
    const t = 0.24 + i * 0.13
    const [px, py] = lerp(lerp([x, y], bow, t), lerp(bow, tip, t), t)
    const leaf = reach * 0.26 * (1.15 - t)
    return `M${num(px - leaf * 0.7)} ${num(py + leaf * 0.7)}L${num(px)} ${num(py)}L${num(px + leaf * 0.7)} ${num(py + leaf * 0.6)}`
  }).join('')
  return `M${pt([x, y])}Q${pt(bow)} ${pt(tip)}${pinnae}`
}).join('')
