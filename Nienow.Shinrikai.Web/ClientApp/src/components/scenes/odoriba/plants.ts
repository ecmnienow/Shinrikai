import { noise, num, pt, samples, type Pt } from '../../battle/art'
import { lerp, pick, type Height } from '../inari/HillsShape'

// O capim do Odoriba. Folha solta em chão liso parece risco; aqui ele é sempre massa: uma silhueta de pontas com a raiz
// escura, e só parte das pontas acesa pela lua.

/** Altura do capim em x: moitas de uns 25 px separadas por clareiras, de lo a hi. */
export const patchy = (lo: number, hi: number, seed: number) => (x: number) => {
  const i = Math.floor(x / 23)
  const t = x / 23 - i
  const soft = t * t * (3 - 2 * t)
  return lerp(lo, hi, lerp(noise(seed + i), noise(seed + i + 1), soft) ** 1.4)
}

/** Uma fileira de capim de x0 a x1 sobre a linha h, fechada deep abaixo dela. */
export const turf = (h: Height, tall: (x: number) => number, x0: number, x1: number, step: number, deep: number, seed: number) => {
  const n = Math.round((x1 - x0) / step)
  const blades = samples(n).slice(0, -1).map((u, k) => {
    const x = lerp(x0, x1, u)
    const t = tall(x) * pick(seed + k, 0.45, 1.15)
    const lean = pick(seed + k + 500, -0.55, 0.75) * t
    const y = h(x)
    return `Q${num(x + lean * 0.25)} ${num(y - t * 0.65)} ${num(x + lean)} ${num(y - t)}Q${num(x + step * 0.7 + lean * 0.35)} ${num(y - t * 0.5)} ${num(x + step)} ${num(h(x + step))}`
  }).join('')
  return `M${num(x0)} ${num(h(x0))}${blades}${samples(12).map((u) => lerp(x1, x0, u)).map((x) => `L${num(x)} ${num(h(x) + deep)}`).join('')}Z`
}

/** Folhas soltas da mesma fileira, para acender: some onde keep diz. */
export const glints = (h: Height, tall: (x: number) => number, x0: number, x1: number, n: number, seed: number, keep = 0.5) => samples(n).map((u, k) => {
  const x = lerp(x0, x1, u) + pick(seed + k, -2, 2)
  const t = tall(x) * pick(seed + k + 40, 0.6, 1.1)
  if (noise(seed + k + 80) > keep || t < 1.2) return ''
  const lean = pick(seed + k + 120, -0.5, 0.8) * t
  return `M${num(x + lean * 0.2)} ${num(h(x) - t * 0.35)}Q${num(x + lean * 0.35)} ${num(h(x) - t * 0.75)} ${num(x + lean)} ${num(h(x) - t)}`
}).join('')

/** Folha larga e comprida, de p, na direção deg, vergando sag para baixo na ponta. */
export const frond = ([x, y]: Pt, deg: number, len: number, w: number, sag: number) => {
  const a = (deg * Math.PI) / 180
  const tip: Pt = [x + Math.cos(a) * len, y + Math.sin(a) * len + sag]
  const mid: Pt = [x + Math.cos(a) * len * 0.55, y + Math.sin(a) * len * 0.62]
  return `M${num(x - w * 0.5)} ${num(y)}Q${num(mid[0] - w)} ${num(mid[1])} ${pt(tip)}Q${num(mid[0] + w)} ${num(mid[1] + w * 0.5)} ${num(x + w * 0.5)} ${num(y)}Z`
}
