import { noise, num, pt, samples, type Pt } from '../../battle/art'

/*
 * Relevo e vegetação do fundo. Os montes são funções de altura (Height), para as árvores, o caminho e a névoa assentarem
 * na crista. A lua fica no alto à direita: `body` é a massa (fill) e `lit` são as pinceladas de folha do lado de lá
 * (stroke de ponta redonda). Copa acesa por uma forma cheia só parece pedra; as pinceladas soltas parecem folha.
 */
export const W = 680

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
// Sorteio de a a b pelo ruído da semente.
export const pick = (seed: number, a: number, b: number) => lerp(a, b, noise(seed))
export const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
export const poly = (pts: Pt[]) => `${line(pts)}Z`

const ease = (t: number) => t * t * (3 - 2 * t)
const wave = (x: number, step: number, seed: number) => {
  const i = Math.floor(x / step)
  return lerp(noise(seed + i), noise(seed + i + 1), ease(x / step - i)) - 0.5
}

export type Height = (x: number) => number
/** Crista que passa por keys (de x -20 a 700), quebrada por amp de mata em três tamanhos de copa. */
export const relief = (keys: Pt[], amp: number, seed: number): Height => (x) => {
  const i = Math.max(1, keys.findIndex((p) => p[0] >= x))
  const [a, b] = [keys[i - 1], keys[i]]
  const bush = wave(x, 19, seed) * 2 + wave(x, 6, seed + 300) + wave(x, 2.3, seed + 700) * 0.6
  return lerp(a[1], b[1], ease((x - a[0]) / (b[0] - a[0]))) + amp * bush
}
/** O chão do cortejo: a crista do morro por onde ele passa, lisa no trecho do caminho (x 29 a 243). */
export const trail = (x: number) => {
  const t = (x - 29) / 214
  return 188 - Math.sin(t * Math.PI) * 22 + t * 6
}
const REST = relief([[-20, 197], [29, 188], [243, 194], [330, 203], [410, 198], [486, 192], [560, 187], [700, 184]], 1.6, 4400)
export const HILL: Height = (x) => (x > 29 && x < 243 ? trail(x) : REST(x))

export const crest = (h: Height, x0 = 0, x1 = W, step = 2.5) => samples(Math.round((x1 - x0) / step)).map((u): Pt => [lerp(x0, x1, u), h(lerp(x0, x1, u))])
export const mass = (h: Height, bottom: number) => `${line(crest(h))}V${bottom}H0Z`

/** Massa de folha: a mesma ideia do blob, com metade dos pontos (são centenas delas no fundo). */
export const lump = (x: number, y: number, rx: number, ry: number, seed: number, jag = 0.35) => {
  const pts = samples(7).slice(1).map((u, i): Pt => {
    const k = 1 - jag / 2 + jag * noise(seed + i)
    return [x + rx * k * Math.cos(u * 2 * Math.PI), y + ry * k * Math.sin(u * 2 * Math.PI)]
  })
  const mid = (i: number): Pt => [lerp(pts[i][0], pts[(i + 1) % 7][0], 0.5), lerp(pts[i][1], pts[(i + 1) % 7][1], 0.5)]
  return `M${pt(mid(6))}${pts.map((p, i) => `Q${pt(p)} ${pt(mid(i))}`).join('')}Z`
}

/** Pinceladas de folha no quarto de cima à direita de uma copa de raios rx e ry. */
export const dabs = (x: number, y: number, rx: number, ry: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const a = pick(seed + k * 3, -2.3, 0.35)
  const r = Math.sqrt(pick(seed + k * 3 + 1, 0.15, 0.95))
  const tilt = pick(seed + k * 3 + 2, -0.2, 0.9)
  return `M${num(x + rx * r * Math.cos(a))} ${num(y + ry * r * Math.sin(a))}l${num(0.3 + rx * 0.13)} ${num(rx * 0.12 * tilt)}`
}).join('')

export type Mass = { body: string; lit: string }
// São milhares de folhas: sem os zeros e espaços que o SVG dispensa, os paths do fundo pesam um quarto a menos.
const tidy = (d: string) => d.replace(/\.0(?!\d)/g, '').replace(/(?<![\d.])0\./g, '.').replace(/ -/g, '-')
export const join = (parts: Mass[]): Mass => ({ body: tidy(parts.map((p) => p.body).join('')), lit: tidy(parts.map((p) => p.lit).join('')) })


// Sugi: copa estreita e alta, de ponta redonda e galhos quebrados nas bordas.
export const sugi = (x: number, y: number, h: number, seed: number): Mass => {
  const side = (dir: number) => samples(h < 9 ? 4 : 7).map((u, k): Pt => [x + dir * h * 0.19 * Math.sqrt(1 - u) * pick(seed + k + dir * 9, 0.6, 1.2), y - h * u + (k % 2) * h * 0.03])
  return {
    body: poly([...side(-1), ...side(1).reverse()]),
    // Os galhos caem: as pinceladas saem de perto do eixo e descem para a borda da direita, em número desigual.
    lit: Array.from({ length: Math.ceil(4 + h * 0.7) }, (_, k) => {
      const u = pick(seed + k + 30, 0.05, 0.95)
      const reach = h * 0.17 * Math.sqrt(1 - u)
      const px = x + reach * pick(seed + k + 50, 0.1, 0.7)
      return `M${num(px)} ${num(y - h * u)}l${num(reach * 0.35)} ${num(h * 0.05)}`
    }).join(''),
  }
}

// Akamatsu: tronco torto e copas chatas em patamares, abertas para os lados.
const PADS = [[0, 1, 0.26], [-0.25, 0.8, 0.2], [0.2, 0.74, 0.23], [-0.1, 0.56, 0.15], [0.26, 0.5, 0.12]]
export const pine = (x: number, y: number, h: number, seed: number): Mass & { trunk: string } => {
  const lean = pick(seed, -0.3, 0.3) * h
  const pad = (dx: number, u: number): Pt => [x + lean * u * u + dx * h, y - h * u]
  return {
    body: PADS.map(([dx, u, r], k) => lump(...pad(dx, u), h * r, h * r * 0.42, seed + k * 13, 0.45)).join(''),
    lit: PADS.map(([dx, u, r], k) => dabs(...pad(dx, u), h * r * 0.9, h * r * 0.36, Math.ceil(h * r * 2), seed + k * 17)).join(''),
    trunk: `M${num(x)} ${num(y)}Q${num(x + lean * 0.05)} ${num(y - h * 0.55)} ${pt(pad(0, 0.95))}M${pt(pad(0, 0.6))}L${pt(pad(0.2, 0.74))}M${pt(pad(0, 0.55))}L${pt(pad(-0.24, 0.78))}`,
  }
}

// Folhosa (carvalho, kaki, castanheiro): três massas de folha, cada uma acesa por cima.
const LOBES = [[0, -0.95, 0.9, 0.75], [-0.72, -0.5, 0.68, 0.55], [0.7, -0.52, 0.72, 0.58], [0.05, -0.3, 0.8, 0.4]]
export const crown = (x: number, y: number, r: number, seed: number): Mass => ({
  body: LOBES.map(([dx, dy, a, b], k) => lump(x + dx * r, y + dy * r, a * r, b * r, seed + k * 13, 0.32)).join(''),
  lit: LOBES.slice(0, 3).map(([dx, dy, a, b], k) => dabs(x + dx * r, y + dy * r, a * r * 0.95, b * r * 0.95, Math.ceil(3 + r * 1.6), seed + k * 19)).join(''),
})

/** Mata sobre a crista h entre x0 e x1: capões de sugi e folhosas, com clareiras onde o ruído manda. */
export const grove = (h: Height, x0: number, x1: number, step: number, size: number, seed: number, cedars = 0.5): Mass =>
  join(samples(Math.round((x1 - x0) / step)).flatMap((u, k) => {
    const x = lerp(x0, x1, u) + pick(seed + k, -0.5, 0.5) * step
    const stand = wave(x, 34, seed + 500) + 0.5
    if (stand < 0.3) return []
    const tall = size * lerp(0.6, 1.3, stand) * pick(seed + k + 90, 0.7, 1.15)
    return [noise(seed + Math.floor(x / 26) + 40) < cedars ? sugi(x, h(x) + 1.5, tall, seed + k * 7) : crown(x, h(x) + 1.5, tall * 0.4, seed + k * 7)]
  }))

/**
 * Uma fileira de copas da encosta, drop abaixo da crista: várias, da mais longe à mais perto, fazem a mata em massa. Os
 * talhões (patch, iguais em todas as fileiras) alternam sugi e folhosa e deixam manchas largas de luz e de sombra: com
 * uma luz igual em cada copa a encosta vira calçamento.
 */
export const canopy = (h: Height, x0: number, x1: number, drop: number, r: number, seed: number): Mass =>
  join(samples(Math.round((x1 - x0) / (r * 1.25))).map((u, k) => {
    const x = lerp(x0, x1, u) + pick(seed + k, -0.6, 0.6) * r
    const y = h(x) + drop + pick(seed + k + 60, -0.8, 0.8) * r
    const size = r * pick(seed + k + 120, 0.7, 1.4)
    const patch = wave(x + drop * 1.7, 31, 6000) + wave(x - drop * 2.3, 11, 6100) * 0.4 + 0.5
    if (patch < 0.36) {
      const tree = sugi(x, y + r, size * 2.8, seed + k * 9)
      return patch < 0.2 ? tree : { body: tree.body, lit: '' }
    }
    return { body: lump(x, y, size, size * 0.85, seed + k * 11, 0.5), lit: dabs(x, y, size, size * 0.8, Math.round((patch - 0.36) * 13), seed + k * 13) }
  }))

/** Tufos de capim ao longo de pts: leques de três folhas, tortos pelo ruído, de altura h(ponto). */
export const tufts = (pts: Pt[], tall: (p: Pt) => number, seed: number) => tidy(pts.map((p, k) => [-0.7, 0.1, 0.8].map((lean, j) => {
  const h = tall(p) * pick(seed + k * 5 + j, 0.5, 1.1)
  return `M${num(p[0] + lean * 0.5)} ${num(p[1])}q${num(lean * h * 0.12)} ${num(-h * 0.6)} ${num((lean + pick(seed + k + j, -0.4, 0.4)) * h * 0.6)} ${num(-h)}`
}).join('')).join(''))
