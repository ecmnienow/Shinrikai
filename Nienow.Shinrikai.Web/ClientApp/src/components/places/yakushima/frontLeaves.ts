import { add, at, frame, noise, num, polar, pt, samples, type Pt } from '../../battle/art'

/**
 * Folhagem do primeiro plano, folha a folha. Cada planta solta as folhas num maço (Bunch), que as junta por tom, da mais
 * escura à mais acesa, num path só cada; quem desenha empilha os maços de trás para a frente.
 */
export const TONES = 6
export type Bunch = { stems: string[]; leaves: string[]; veins: string[]; blooms: string[] }
export const bunch = (): Bunch => ({ stems: [], leaves: Array(TONES).fill(''), veins: [], blooms: [] })
// Uma casa decimal, sem o zero final: são milhares de folhas.
const short = ([x, y]: Pt) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** Folha de p na direção deg: comprimento, meia largura, curva do dorso (px para o lado) e onde ela é mais larga. */
const blade = (p: Pt, deg: number, len: number, wide: number, bend: number, belly = 0.45) => {
  const [dx, dy] = polar(1, deg)
  const [nx, ny] = [-dy, dx]
  const c = (t: number, side: number): Pt => [dx * len * t + nx * (side * wide + bend * t), dy * len * t + ny * (side * wide + bend * t)]
  const tip: Pt = [dx * len + nx * bend * 0.4, dy * len + ny * bend * 0.4]
  const back = (q: Pt): Pt => [q[0] - tip[0], q[1] - tip[1]]
  // Folha miúda: duas curvas simples bastam; a de perto leva as cúbicas, com a barriga no lugar.
  if (len < 15) return `M${short(p)}q${short(c(belly, 1.7))} ${short(tip)}q${short(back(c(belly, -1.7)))} ${short(back([0, 0]))}`
  return `M${short(p)}c${short(c(belly * 0.4, 1))} ${short(c(belly + 0.3, 1))} ${short(tip)}c${short(back(c(belly + 0.3, -1)))} ${short(back(c(belly * 0.4, -1)))} ${short(back([0, 0]))}`
}
// Luz da folha: as que se voltam para o alto e para a direita acendem; tone sobe com a altura dela na planta.
const toneOf = (deg: number, base: number, n: number) => {
  const [dx, dy] = polar(1, deg)
  return Math.round(clamp((base + (dx * 0.16 - dy * 0.2) + (n - 0.5) * 0.34) * (TONES - 1), 0, TONES - 1))
}
const put = (b: Bunch, tone: number, d: string) => {
  b.leaves[tone] += d
}

/** Folha composta do haze-no-ki: raque caída com pares de folíolos pontudos e um na ponta. */
export function pinnate(b: Bunch, p: Pt, deg: number, len: number, base: number, seed: number) {
  const droop = Math.cos((deg * Math.PI) / 180) >= 0 ? 1 : -1
  const c: Pt[] = [p, add(p, polar(len * 0.36, deg - droop * 8)), add(p, polar(len * 0.74, deg + droop * 6)), add(p, polar(len, deg + droop * (18 + noise(seed) * 16)))]
  b.stems.push(`M${pt(p)}C${c.slice(1).map(pt).join(' ')}`)
  const pairs = 5 + Math.floor(noise(seed + 1) * 3)
  for (let k = 0; k <= pairs; k++) {
    const t = 0.24 + (0.76 * k) / pairs
    const q = at(c, t)
    const [a, z] = [at(c, t - 0.03), at(c, t + 0.03)]
    const axis = (Math.atan2(z[1] - a[1], z[0] - a[0]) * 180) / Math.PI
    const size = len * (0.2 + 0.15 * Math.sin(Math.PI * (0.2 + 0.7 * t))) * (0.88 + noise(seed + k * 7) * 0.24)
    const sides = k === pairs ? [0] : [-1, 1]
    for (const side of sides) {
      const n = noise(seed + k * 13 + side * 3)
      const angle = axis + side * (58 - t * 16 + n * 10)
      // O lado de cima da raque pega a luz; o de baixo cai na sombra do outro.
      const up = side === 0 ? 0 : -side * droop * 0.1
      put(b, toneOf(angle, base + up, n), blade(q, angle, size, size * 0.17, side * size * 0.1, 0.34))
      if (base > 0.5 && n > 0.35) b.veins.push(`M${pt(q)}l${pt(polar(size * 0.8, angle + side * 3))}`)
    }
  }
}
/** Roseta de folhas compostas na ponta de um ramo, vista de cima e de lado. */
export function rosette(b: Bunch, p: Pt, len: number, base: number, seed: number, from = 172, to = 370) {
  const n = 7 + Math.floor(noise(seed) * 3)
  for (const k of [...Array(n).keys()].sort((i, j) => noise(seed + i) - noise(seed + j))) {
    const deg = from + ((to - from) * (k + 0.5 + (noise(seed + k + 30) - 0.5) * 0.7)) / n
    // As que apontam para quem olha ou para longe encurtam.
    pinnate(b, p, deg, len * (0.7 + 0.36 * Math.abs(Math.cos((deg * Math.PI) / 180)) + noise(seed + k + 60) * 0.14), base - 0.1 + noise(seed + k + 90) * 0.18, seed + k * 101)
  }
}
/** Verticilo da himeyuzuriha: folhas compridas e lustrosas em volta da ponta do ramo, com o pecíolo vermelho. */
export function whorl(b: Bunch, p: Pt, len: number, base: number, seed: number) {
  const n = 11 + Math.floor(noise(seed) * 4)
  const order = [...Array(n).keys()].sort((i, j) => Math.sin((i / n) * 6.28) - Math.sin((j / n) * 6.28))
  for (const k of order) {
    const a = (k / n) * 360 + noise(seed + k) * 16
    const [cx, cy] = polar(1, a)
    const deg = (Math.atan2(cy * 0.62 - 0.12, cx) * 180) / Math.PI
    const l = len * (0.62 + 0.4 * Math.abs(cx) + noise(seed + k + 20) * 0.12)
    const foot = add(p, polar(l * 0.16, deg))
    b.stems.push(`M${pt(p)}L${pt(foot)}`)
    put(b, toneOf(deg, base, noise(seed + k + 40)), blade(foot, deg, l * 0.86, l * 0.155, cx * l * 0.12, 0.5))
    b.veins.push(`M${pt(foot)}l${pt(polar(l * 0.78, deg + cx * 4))}`)
  }
}
/** Ponta de ramo com folhas miúdas em volta (azaleia, sudajii visto de cima); flower põe o cacho de flores no meio. */
export function tip(b: Bunch, p: Pt, len: number, base: number, seed: number, n: number, flower: boolean, slim = 0.2) {
  for (let k = 0; k < n; k++) {
    const deg = -90 + ((k + 0.5) / n - 0.5) * 300 + (noise(seed + k) - 0.5) * 34
    const l = len * (0.72 + noise(seed + k + 9) * 0.5)
    put(b, toneOf(deg, base, noise(seed + k + 18)), blade(p, deg, l, l * slim, (noise(seed + k + 27) - 0.5) * l * 0.3))
  }
  if (flower) for (let j = 0; j < 2 + Math.floor(noise(seed + 70) * 2); j++) b.blooms.push(bloom(add(p, polar(len * 0.42, noise(seed + j + 71) * 360)), len * 0.46, seed + j * 5))
}
// Flor de azaleia: funil aberto em cinco pétalas arredondadas.
const bloom = (c: Pt, r: number, seed: number) =>
  Array.from({ length: 5 }, (_, k) => blade(c, k * 72 + noise(seed) * 72, r, r * 0.42, 0, 0.66)).join('')
/** Raminho com folhas alternas nos dois lados e uma na ponta: o galho do sudajii, visto de baixo. */
export function twig(b: Bunch, c: Pt[], leafLen: number, base: number, seed: number, step = 0.12) {
  b.stems.push(`M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`)
  for (let t = 0.16, k = 0; t <= 1.001; t += step, k++) {
    const q = at(c, Math.min(1, t))
    const [a, z] = [at(c, t - 0.04), at(c, t + 0.02)]
    const axis = (Math.atan2(z[1] - a[1], z[0] - a[0]) * 180) / Math.PI
    for (const side of t > 0.96 ? [0, -1, 1] : k % 2 ? [1] : [-1]) {
      const n = noise(seed + k * 11 + side)
      const deg = axis + side * (42 + n * 26) + (90 - axis) * 0.12
      const l = leafLen * (0.78 + n * 0.44)
      put(b, toneOf(deg, base, noise(seed + k * 3 + side + 50)), blade(q, deg, l, l * 0.2, side * l * 0.1, 0.42))
    }
  }
}
/** Contorno irregular e cheio, para a massa escura que fica por trás das folhas. */
export const mass = (top: Pt[], floor: number, seed: number, amp: number) => {
  const p = top.flatMap((q, i): Pt[] => {
    const z = top[i + 1]
    if (!z) return [q]
    const n = Math.max(2, Math.round(Math.abs(z[0] - q[0]) / 9))
    return Array.from({ length: n }, (_, k): Pt => [q[0] + ((z[0] - q[0]) * k) / n, q[1] + ((z[1] - q[1]) * k) / n - noise(seed + i * 31 + k) * amp])
  })
  return `M${num(top[0][0])} ${floor}${p.map((q, i) => (i ? `Q${pt(q)} ${pt([(q[0] + (p[i + 1] ?? q)[0]) / 2, (q[1] + (p[i + 1] ?? q)[1]) / 2])}` : `L${pt(q)}`)).join('')}V${floor}Z`
}

/*
 * Galho do alto: pernadas [início, controle, controle, fim, grossura]; de cada uma saem raminhos folhados, mais densos na
 * ponta. A de baixo é outra árvore, mais próxima da mata.
 */
export const LIMBS: [Pt, Pt, Pt, Pt, number][] = [
  [[1300, 106], [1244, 84], [1190, 82], [1120, 50], 7], [[1210, 80], [1160, 92], [1110, 108], [1052, 98], 3.6], [[1160, 66], [1120, 34], [1080, 26], [1034, 34], 3.4],
  [[1240, 86], [1200, 120], [1160, 140], [1104, 152], 3.6], [[1190, 78], [1180, 40], [1150, 14], [1120, -10], 3], [[1270, 94], [1258, 140], [1230, 158], [1190, 166], 3],
  [[1262, 92], [1266, 50], [1256, 20], [1262, -14], 2.6], [[1300, 196], [1256, 192], [1220, 214], [1172, 246], 4.4], [[1290, 194], [1262, 224], [1240, 248], [1214, 262], 3],
]
// Trecho da pernada principal onde o yakuzaru senta, afinando para a ponta, e a altura dela em x.
const BRANCH = LIMBS[0].slice(0, 4) as Pt[]
const bark = (half: (t: number) => number) => samples(14).map((k): Pt => {
  const t = 0.16 + k * 0.82
  const { nx, ny } = frame(BRANCH, t)
  const [[x, y], w] = [at(BRANCH, t), half(t) * Math.min(1, (1.04 - t) / 0.5)]
  return [x + nx * w, y + ny * w]
})
export const PERCH = `M${[...bark(() => 3.6), ...bark(() => -3.6).reverse()].map(pt).join('L')}Z`
export const PERCH_LIT = `M${bark(() => 2.3).map(pt).join('L')}`
export const limbAt = (x: number) => {
  let [lo, hi] = [0, 1]
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2
    if (at(BRANCH, mid)[0] > x) lo = mid
    else hi = mid
  }
  return at(BRANCH, lo)[1]
}
