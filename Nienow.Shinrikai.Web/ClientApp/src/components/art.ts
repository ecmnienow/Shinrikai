// Geometria compartilhada pelos desenhos procedurais das criaturas da batalha.

export type Pt = [number, number]
// Contorno fechado: ponto inicial e trechos cúbicos [controle, controle, fim].
export type Shape = { start: Pt; segs: Pt[][] }

// Ruído determinístico (0 a 1): texturas saem sempre iguais, sem sortear a cada renderização.
export const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
// O SMIL (chamas, passos) não obedece ao CSS de movimento reduzido; nesse caso o desenho fica no primeiro quadro.
export const STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const num = (n: number) => n.toFixed(1)
export const pt = ([x, y]: Pt) => `${num(x)} ${num(y)}`

// Ponto da curva de Bézier cúbica c no parâmetro t (fora de 0..1, prolonga a curva).
export const at = (c: Pt[], t: number): Pt => {
  const u = 1 - t
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [w.reduce((sum, k, i) => sum + k * c[i][0], 0), w.reduce((sum, k, i) => sum + k * c[i][1], 0)]
}

// Direção da curva (tangente) e sua perpendicular (normal) em t, ambas unitárias.
export const frame = (c: Pt[], t: number) => {
  const [x1, y1] = at(c, t - 0.01)
  const [x2, y2] = at(c, t + 0.01)
  const len = Math.hypot(x2 - x1, y2 - y1)
  const tx = (x2 - x1) / len
  const ty = (y2 - y1) / len
  return { tx, ty, nx: -ty, ny: tx }
}

export const pathOf = ({ start, segs }: Shape) => `M${pt(start)}${segs.map(([a, b, c]) => `C${pt(a)} ${pt(b)} ${pt(c)}`).join('')}Z`
// Trecho k do contorno como curva cúbica completa, para os detalhes nascerem exatamente na borda.
export const curveOf = ({ start, segs }: Shape, k: number): Pt[] => [k === 0 ? start : segs[k - 1][2], ...segs[k]]

export const samples = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)
export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]]
export const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1])
// Ângulos em graus, no sentido do SVG (0 para a direita, 90 para baixo).
export const polar = (r: number, deg: number): Pt => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)]
export const angleOf = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
export const wrap = (deg: number) => ((deg + 540) % 360) - 180

// Cotovelo (ou joelho) entre a raiz e a ponta, com ossos de comprimento a e b, dobrando para o lado bend (±1).
export const ik = (root: Pt, end: Pt, a: number, b: number, bend: number): Pt => {
  const d = Math.min(dist(root, end), a + b - 0.01)
  const turn = (Math.acos((a * a + d * d - b * b) / (2 * a * d)) * 180) / Math.PI
  return add(root, polar(a, angleOf(root, end) + bend * turn))
}
