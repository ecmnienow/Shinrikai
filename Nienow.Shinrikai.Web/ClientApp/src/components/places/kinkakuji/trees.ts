import { at, blob, frame, noise, num, pt, samples, type Pt } from '../../battle/art'

// Geradores de vegetação compartilhados pelas partes do Kinkaku-ji: devolvem caminhos, e cada parte pinta com a cor da
// estação.

// Galho ou tronco ao longo da cúbica c, afinando do raio r0 (na base) ao r1 (na ponta).
export const limb = (c: Pt[], r0: number, r1: number) => {
  const side = (k: number) => samples(8).map((t): Pt => {
    const [x, y] = at(c, t)
    const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t)))
    const r = (r0 + (r1 - r0) * t) * k
    return [x + nx * r, y + ny * r]
  })
  return `M${[...side(1), ...side(-1).reverse()].map(pt).join('L')}Z`
}

// Copa arredondada: lumps bolotas espalhadas na elipse (rx, ry), que se unem num contorno só ao serem pintadas juntas.
export const cloud = ([cx, cy]: Pt, rx: number, ry: number, seed: number, lumps = 7) =>
  Array.from({ length: lumps }, (_, k) => {
    const a = (k / lumps) * 2 * Math.PI + noise(seed + k) * 0.6
    const d = k === 0 ? 0 : 0.5 + noise(seed + k * 5) * 0.2
    return blob([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d], rx * (0.45 + noise(seed + k * 3) * 0.15), ry * (0.5 + noise(seed + k * 7) * 0.15), seed * 31 + k, 0.35)
  }).join('')

// Almofada de agulhas do pinheiro podado (niwaki): chata embaixo, com bolotas no alto.
export const pad = ([cx, cy]: Pt, rx: number, ry: number, seed: number) =>
  `M${num(cx - rx)} ${num(cy)}Q${num(cx)} ${num(cy + ry * 0.7)} ${num(cx + rx)} ${num(cy)}` +
  Array.from({ length: 5 }, (_, k) => {
    const x = cx + rx * (0.8 - k * 0.4)
    const h = ry * (k === 0 || k === 4 ? 0.7 : 1) * (0.8 + noise(seed + k) * 0.4)
    return `Q${num(x + rx * 0.2)} ${num(cy - h * 1.6)} ${num(x - rx * 0.2)} ${num(cy - h * 0.2)}`
  }).join('') + 'Z'

export type Pad = { from: Pt; at: Pt; rx: number; ry: number; seed: number }

/**
 * Pinheiro-negro (kuromatsu) podado à japonesa: tronco torto que se inclina para lean (-1 a 1), galhos alternados que
 * saem dele e as almofadas de agulhas em camadas, a última no topo. h é a altura, da base ao topo da copa.
 */
export function pine(base: Pt, h: number, lean: number, seed: number, tiers = 5) {
  const [x, y] = base
  const trunk: Pt[] = [
    base,
    [x + lean * h * 0.35 + (noise(seed) - 0.5) * h * 0.2, y - h * 0.35],
    [x + lean * h * 0.5 - (noise(seed + 1) - 0.5) * h * 0.2, y - h * 0.7],
    [x + lean * h * 0.6, y - h * 0.9],
  ]
  const flip = seed % 2 ? 1 : -1
  const pads = Array.from({ length: tiers }, (_, k): Pad => {
    const t = 0.38 + (0.62 * k) / (tiers - 1)
    const from = at(trunk, Math.min(t, 0.98))
    const side = k === tiers - 1 ? 0 : (k % 2 ? 1 : -1) * flip
    const reach = h * (0.42 - 0.28 * t) * (0.8 + noise(seed + k * 3) * 0.4)
    const rx = h * (0.26 - 0.13 * t) * (0.85 + noise(seed + k * 7) * 0.3)
    return { from, at: [from[0] + side * reach, from[1] - h * 0.03 + noise(seed + k) * h * 0.04], rx, ry: rx * 0.36, seed: seed * 17 + k }
  })
  const branches = pads.slice(0, -1).map(({ from, at: end }) => {
    const mid: Pt = [(from[0] + end[0]) / 2, Math.min(from[1], end[1]) - h * 0.03]
    return limb([from, mid, mid, end], h * 0.016, h * 0.006)
  }).join('')
  return { trunk: limb(trunk, h * 0.045, h * 0.016), branches, pads }
}

// Cedro (sugi) ou hinoki de longe: flecha estreita de altura h e largura w na base, com as camadas de ramos serrilhadas.
export const conifer = ([x, y]: Pt, h: number, w: number, seed: number, steps = 9) => {
  const side = (k: number) => Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps
    const out = (w / 2) * t * (0.85 + noise(seed + i * 3 + k) * 0.3)
    return `L${num(x + k * out)} ${num(y - h + h * t)}L${num(x + k * out * 0.72)} ${num(y - h + h * t + h / steps * 0.3)}`
  })
  return `M${num(x)} ${num(y - h)}${side(1).join('')}L${num(x)} ${num(y)}${side(-1).reverse().join('')}Z`
}
