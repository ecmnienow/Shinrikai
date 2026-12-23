import { at, frame, noise, num, pt, type Pt } from '../../battle/art'

// Caimento do pelo: média dos ângulos vizinhos (graus, 0 para trás e 90 para baixo), pesada pela distância.
export type Flow = (x: number, y: number) => number
export const flowOf = (guides: [number, number, number][], reach = 30): Flow => (x, y) => {
  const w = guides.map(([gx, gy]) => Math.exp(-((x - gx) ** 2 + (y - gy) ** 2) / (2 * reach * reach)) + 1e-6)
  return guides.reduce((sum, [, , a], i) => sum + a * w[i], 0) / w.reduce((a, b) => a + b, 0)
}

/** Lâmina de pelo: nasce fina em (x, y), engrossa até w no primeiro terço, segue deg por len e termina em ponta, arqueada por bend. */
export const blade = (x: number, y: number, deg: number, len: number, w: number, bend = 0.14) => {
  const a = (deg * Math.PI) / 180
  const [dx, dy] = [Math.cos(a) * len, Math.sin(a) * len]
  const [nx, ny] = [-Math.sin(a) * w, Math.cos(a) * w]
  const [cx, cy] = [dx * 0.36 + dy * bend, dy * 0.36 - dx * bend]
  return `M${num(x)} ${num(y)}q${num(cx - nx)} ${num(cy - ny)} ${num(dx)} ${num(dy)}q${num(cx - dx + nx)} ${num(cy - dy + ny)} ${num(-dx)} ${num(-dy)}Z`
}

export type Pelt = { deep: string; dark: string; light: string; bright: string }
type Field = (x: number, y: number) => number
type Grow = { step: number; len: Field; width?: number; seed: number; lit?: Field; within?: (x: number, y: number) => boolean }

// Massa do corpo sob o pelo: [cx, cy, rx, ry, giro em graus, força], positiva para o que salta e negativa para o fundo.
export type Mass = [number, number, number, number, number, number]
/** As massas de um membro juntas para litBy: up e down são quanto cada tipo pesa na luz do pelo. */
export const relief = (swells: Mass[], hollows: Mass[], up = 0.45, down = 1): Mass[] => [
  ...swells.map(([x, y, rx, ry, turn, k]): Mass => [x, y, rx, ry, turn, k * up]),
  ...hollows.map(([x, y, rx, ry, turn, k]): Mass => [x, y, rx, ry, turn, -k * down]),
]
/** Luz (0 a 1) em cada ponto do corpo: base mais as massas que saltam ou afundam. O pelo claro e o escuro saem dela. */
export const litBy = (base: Field, masses: Mass[]): Field => (x, y) => {
  const sum = masses.reduce((acc, [cx, cy, rx, ry, turn, k]) => {
    const a = (turn * Math.PI) / 180
    const [dx, dy] = [x - cx, y - cy]
    const [u, v] = [(dx * Math.cos(a) + dy * Math.sin(a)) / rx, (dy * Math.cos(a) - dx * Math.sin(a)) / ry]
    return acc + k * Math.exp(-(u * u + v * v))
  }, base(x, y))
  return Math.min(1, Math.max(0, sum))
}

/**
 * Pelo de um campo inteiro, em quatro tons que se cruzam: o fundo das mechas (deep, largo e escasso), os fios escuros,
 * os claros e os de guarda, longos e brilhantes. Cada tom é um caminho só, para as centenas de fios não pesarem.
 */
export function pelt([x0, y0, x1, y1]: number[], flow: Flow, { step, len, width = 1, seed, lit = () => 0.55, within }: Grow): Pelt {
  const out = { deep: '', dark: '', light: '', bright: '' }
  for (let y = y0; y < y1; y += step * 0.72) {
    for (let x = x0; x < x1; x += step) {
      const i = seed * 977 + x * 7.31 + y * 3.17
      const [px, py] = [x + (noise(i) - 0.5) * step * 1.3, y + (noise(i + 1) - 0.5) * step * 1.3]
      if (within && !within(px, py)) continue
      const a = flow(px, py) + (noise(i + 2) - 0.5) * 24
      const l = len(px, py) * (0.65 + noise(i + 3) * 0.7)
      const tone = noise(i + 4)
      const bend = (noise(i + 5) - 0.35) * 0.4
      const shadow = 1 - lit(px, py)
      if (tone < shadow * 0.34) out.deep += blade(px, py, a, l * 1.15, width * 2.3, bend)
      else if (tone < shadow * 0.9 + 0.06) out.dark += blade(px, py, a, l, width * 0.85, bend)
      else if (tone < 0.88) out.light += blade(px, py, a, l, width * 0.95, bend)
      else out.bright += blade(px, py, a, l * 1.35, width * 0.6, bend)
    }
  }
  return out
}

/**
 * Mechas grossas que nascem ao longo de uma curva e passam por cima do que está abaixo (rufo do pescoço, culote, barriga):
 * fill leva a cor do pelo, shade a sombra que cada mecha deita na seguinte e glint o fio aceso no alto dela; scatter espalha
 * as raízes para os lados, para a fileira não virar uma listra.
 */
export function ruff(curve: Pt[], count: number, deg: (t: number) => number, len: (t: number) => number, seed: number, width = 1, scatter = 0) {
  const out = { fill: '', shade: '', glint: '' }
  for (let k = 0; k < count; k++) {
    const t = (k + noise(seed + k)) / count
    const [x0, y0] = at(curve, t)
    const [x, y] = [x0 + (noise(seed + k + 250) - 0.5) * scatter, y0 + (noise(seed + k + 300) - 0.5) * scatter * 0.4]
    const a = deg(t) + (noise(seed + k + 50) - 0.5) * 26
    const l = len(t) * (0.6 + noise(seed + k + 100) * 0.7)
    const w = width * (2.4 + noise(seed + k + 150) * 2.2)
    const bend = (noise(seed + k + 200) - 0.3) * 0.4
    out.fill += blade(x, y, a, l, w, bend)
    out.shade += blade(x + 0.7, y + 1.1, a + 3, l * 0.98, w * 0.5, bend)
    if (k % 3) out.glint += blade(x - 0.2, y - 0.4, a - 2, l * 0.86, w * 0.26, bend)
  }
  return out
}

/** Pelo da silhueta: lâminas que nascem dentro da borda e passam dela, deitadas no sentido lean ao longo da curva. */
export function edgeFur(curves: Pt[][], count: number, size: number, lean: number, seed: number, width = 1.5) {
  const out = { fill: '', glint: '' }
  curves.forEach((curve, c) => {
    for (let k = 0; k < count; k++) {
      const i = seed + c * 71 + k
      const t = (k + noise(i)) / count
      const { tx, ty, nx, ny } = frame(curve, t)
      const [x, y] = at(curve, t)
      // Para fora da silhueta (o contorno corre no sentido horário) e deitado no sentido do caimento.
      const lift = 0.16 + noise(i + 300) ** 2 * 0.62
      const deg = (Math.atan2(-ny * lift + ty * lean, -nx * lift + tx * lean) * 180) / Math.PI
      const len = size * (0.55 + noise(i + 400) ** 2 * 1.5)
      const curl = (0.1 + noise(i + 450) * 0.2) * lean
      out.fill += blade(x + nx * 2.5, y + ny * 2.5, deg, len + 3, width * (0.6 + noise(i + 500) * 0.8), curl)
      if (k % 3 === 0) out.glint += blade(x + nx, y + ny, deg - 5 * lean, len * 1.2 + 2, 0.45, curl)
    }
  })
  return out
}

/** Fio que atravessa pontos dados, afinando do começo ao fim: bigode, cílio, pingo de sangue. */
export const hair = (a: Pt, c: Pt, b: Pt, w: number) => `M${pt([a[0], a[1] - w / 2])}Q${pt([c[0], c[1] - w / 4])} ${pt(b)}Q${pt([c[0], c[1] + w / 4])} ${pt([a[0], a[1] + w / 2])}Z`

/**
 * Pincelada pintada no pelo: fios longos e finos deitados ao longo da curva, mais altos no meio (rise) e ralos nas pontas,
 * como tinta passada a pincel num animal de verdade.
 */
export const brush = (curve: Pt[], count: number, rise: number, seed: number, width = 0.7) => Array.from({ length: count }, (_, k) => {
  const t = (k + noise(seed + k)) / count
  const { tx, ty, nx, ny } = frame(curve, t)
  const [x, y] = at(curve, t)
  const belly = Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.9))
  const off = (noise(seed + k + 400) - 0.5) * rise * belly
  const deg = (Math.atan2(ty, tx) * 180) / Math.PI + (noise(seed + k + 800) - 0.5) * 22
  return blade(x + nx * off, y + ny * off, deg, rise * (1.1 + noise(seed + k + 1200)) * (0.5 + belly * 0.7), width * (0.8 + noise(seed + k + 1600) * 0.8), 0.06)
}).join('')

export const join = (...ds: string[]) => ds.join('')
