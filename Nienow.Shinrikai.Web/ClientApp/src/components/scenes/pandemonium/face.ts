import { blur, contour, field, lit, type Grid } from './relief'
import { craggy, FACE, noise, poly, pt, soft, type Pt } from './layout'

/*
 * O rosto da boca do inferno, em volume: cada osso é um tubo ou um caroço de rocha em (u, v, z), com a origem entre os olhos,
 * u para a direita, v para baixo e z para quem olha. O rosto está virado para o lago, à esquerda. relief.ts acende tudo.
 */
type Knot = [u: number, v: number, z: number, r: number]
interface Bone { at: Knot[]; dig?: boolean; k?: number; tall?: number; dark?: number }

const YAW = 0.22
const [COS, SIN] = [Math.cos(YAW), Math.sin(YAW)]
// O meio entre os olhos fica acima de FACE: o rosto é comprido, e o beiço de baixo tem de sobrar alto sobre o lago.
const [EYES_X, EYES_Y] = [FACE[0] - 6, FACE[1] - 30]
/** Do rosto para a cena. */
export const onFace = (u: number, v: number, z = 30): Pt => [EYES_X + u * COS - z * SIN, EYES_Y + v]
const pair = (bone: Bone): Bone[] => [-1, 1].map((s) => ({ ...bone, at: bone.at.map(([u, v, z, r]): Knot => [u * s, v, z, r]) }))

const BONES: Bone[] = [
  // Crânio comprido e estreito, de bode, que afina até o queixo.
  { at: [[0, -14, -40, 54], [0, 50, -36, 50], [0, 120, -26, 40]], k: 18 },
  { at: [[-16, -40, -4, 28], [16, -40, -4, 28]], k: 12 },
  ...pair({ at: [[68, 0, -22, 13], [64, 50, -18, 14], [57, 100, -6, 13], [48, 136, 4, 11]], k: 9 }),
  ...pair({ at: [[54, -16, -8, 17], [48, 10, -16, 14]], k: 9 }),
  // Órbitas estreitas e oblíquas.
  ...pair({ at: [[14, 9, 8, 8], [31, 3, 6, 12], [51, -8, 2, 11]], dig: true, k: 3, dark: 0.88 }),
  // Maçãs do rosto altas, que sobem para as orelhas, e a bochecha funda embaixo delas.
  ...pair({ at: [[54, 52, 10, 12]], tall: 1.9, dig: true, k: 7, dark: 0.45 }),
  ...pair({ at: [[17, 27, 32, 5], [38, 22, 42, 9], [60, 7, 28, 11], [75, -12, -2, 9]], k: 4 }),
  // Arcada pesada em V fechado, que vai do nariz à raiz do chifre.
  ...pair({ at: [[3, 3, 52, 7], [17, -13, 58, 12], [41, -31, 48, 14], [66, -47, 16, 11]], k: 4 }),
  ...pair({ at: [[5, -10, 56, 2.5], [9, -32, 46, 4], [5, -58, 34, 2]], dig: true, k: 3 }),
  ...pair({ at: [[13, -40, 42, 5], [30, -56, 26, 6], [44, -62, 8, 4]], k: 4 }),
  // Crista da testa, que sobe em ponta.
  { at: [[0, -14, 50, 4], [0, -46, 40, 7], [0, -66, 22, 6], [0, -76, 8, 1]], k: 4 },
  // Focinho comprido e afilado, com as ventas em fenda.
  ...pair({ at: [[14, 16, 28, 3.5], [20, 36, 30, 5], [16, 54, 36, 3]], dig: true, k: 3 }),
  { at: [[0, -8, 52, 6], [0, 14, 58, 6], [0, 34, 63, 7], [0, 45, 62, 7]], k: 4 },
  ...pair({ at: [[7, 47, 54, 7], [14, 42, 42, 5]], k: 3 }),
  ...pair({ at: [[3, 55, 56, 3], [9, 49, 54, 3.4], [16, 40, 42, 2.4]], dig: true, k: 2, dark: 0.9 }),
  ...[0, 1, 2].flatMap((n) => pair({ at: [[3, 12 + n * 9, 62, 2.2], [11, 5 + n * 10, 46, 3], [20, 4 + n * 13, 30, 2.2]], k: 2 })),
  // Beiço arregaçado, que remata em garra fora do canto da boca.
  ...pair({ at: [[0, 60, 44, 5], [16, 54, 50, 7], [36, 53, 44, 9], [52, 69, 30, 8], [60, 94, 20, 8], [70, 113, 14, 7], [84, 114, 14, 4.5], [94, 101, 14, 1.2]], k: 4 }),
  ...pair({ at: [[25, 38, 38, 4], [44, 40, 32, 6], [62, 60, 16, 6], [69, 84, 8, 4]], k: 4 }),
  // Mandíbula, que acaba em pontas dos dois lados da lava.
  ...pair({ at: [[60, 100, 16, 8], [50, 119, 28, 9], [38, 129, 34, 7], [0, 134, 34, 7]], k: 5 }),
  ...pair({ at: [[46, 134, 26, 10], [51, 156, 20, 6], [55, 178, 16, 1]], k: 4 }),
  ...pair({ at: [[62, 118, 12, 9], [70, 138, 8, 5], [75, 160, 6, 1]], k: 4 }),
  ...pair({ at: [[20, 142, 30, 11], [22, 164, 24, 9], [24, 190, 18, 6]], k: 5 }),
  // Orelhas de bode e espinhos do maxilar, recortados na névoa.
  ...pair({ at: [[62, -4, -8, 10], [80, -14, -8, 8.5], [97, -23, -10, 5], [111, -34, -12, 0.8]], k: 4 }),
  ...pair({ at: [[72, -9, 6, 4], [96, -22, 0, 1.5]], dig: true, k: 3 }),
  ...pair({ at: [[64, 32, -6, 9], [80, 31, -8, 5], [94, 22, -8, 0.8]], k: 4 }),
  ...pair({ at: [[62, 66, -2, 9], [77, 70, -4, 5], [91, 65, -4, 0.8]], k: 4 }),
]

// Chifres: das têmporas para fora e para cima, abertos em lira. O da esquerda perdeu a ponta.
const HORN: Knot[] = [[44, -36, 4, 19], [66, -48, 20, 20], [87, -74, 32, 17], [90, -112, 40, 13.5], [80, -146, 42, 9], [77, -172, 40, 4.5], [83, -192, 38, 0.8]]
const HORNS = [HORN, HORN.map(([u, v, z, r]): Knot => [-u, v * 0.97, z, r])]
// Curva pelos nós.
const bent = (knots: Knot[]): Knot[] => knots.slice(0, -1).flatMap((_, i) => [0, 0.25, 0.5, 0.75].map((u): Knot => {
  const [a, b, c, d] = [-1, 0, 1, 2].map((o) => knots[Math.min(knots.length - 1, Math.max(0, i + o))])
  const [x, y, z, r] = a.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u ** 3))
  return [x, y, z, r]
}))

export const GRID: Grid = { x: 556, y: 42, nx: 125, ny: 191, step: 2 }

// Lascas: cada célula do mosaico inclina a rocha para um lado, como pedra talhada a cunha.
const CHIP = 15
const ACROSS = 20
const chips = Array.from({ length: ACROSS * 28 }, (_, i) => ({ x: ((i % ACROSS) + noise(i)) * CHIP, y: (Math.floor(i / ACROSS) + noise(i + 4000)) * CHIP, a: noise(i + 8000) - 0.5, b: noise(i + 12000) - 0.5 }))
const chipped = (px: number, py: number) => {
  const [c, r] = [Math.floor(px / CHIP), Math.floor(py / CHIP)]
  let [best, z] = [1e9, 0]
  for (let q = Math.max(0, r - 1); q <= r + 1; q++) {
    for (let p = Math.max(0, c - 1); p <= c + 1; p++) {
      const s = chips[q * ACROSS + p]
      const d = (px - s.x) ** 2 + (py - s.y) ** 2
      if (d < best) [best, z] = [d, (px - s.x) * s.a + (py - s.y) * s.b]
    }
  }
  return z
}

// Colunas de basalto nos ombros do rosto: prismas largos, cada um com a sua profundidade e a altura em que quebrou.
const WIDE = 22
const COLUMNS = Array.from({ length: 14 }, (_, n) => ({ deep: noise(n + 3) * 22, tilt: (noise(n * 5 + 2) - 0.5) * 0.6, top: [394, 372, 344, 318, 250, 230, 230, 240, 290, 322, 300, 312, 300, 300][n], cut: [0, 1, 2, 3].map((k) => 150 + k * 70 + noise(n * 9 + k) * 60) }))
const column = (x: number, y: number) => {
  const at = (x - GRID.x + (y - 300) * 0.06) / WIDE
  const n = Math.min(13, Math.max(0, Math.floor(at)))
  return { n, u: Math.abs(at - n - 0.5) * 2, side: at - n - 0.5 }
}

const HEIGHT = field(GRID, (x, y) => {
  const { n, u } = column(x, y)
  const { deep, cut } = COLUMNS[n]
  return -50 + deep + cut.filter((c) => y > c).length * 7 - Math.max(0, u - 0.5) * 20
})
const MASK = field(GRID, (x, y) => {
  const { n, side } = column(x, y)
  return y - COLUMNS[n].top - side * WIDE * COLUMNS[n].tilt
})

// O que é mais escuro que a pedra: o chifre, para se recortar no céu, e o fundo das órbitas, das ventas e da bochecha.
const SHADE = new Float32Array(GRID.nx * GRID.ny)

// Anéis do chifre: engrossam aos poucos e caem de uma vez.
const RING = [0, 0.45, 0.8, 1]
const roof = (q: number) => (q < 1 ? Math.sqrt(1 - q * q) : (1 - q) * 3)
// Os laços são em escalares: com vetor em cada célula, a montagem do rosto levava três vezes mais.
function carve({ at, dig, k = 6, tall = 1, dark = 0 }: Bone, horn?: boolean) {
  const { x: x0, y: y0, nx, ny, step } = GRID
  const knots = at.map(([u, v, z, r]) => [...onFace(u, v, z), z, r])
  const span = (n: 0 | 1, grow: number) => [Math.min(...knots.map((p) => p[n] - p[3] * grow)), Math.max(...knots.map((p) => p[n] + p[3] * grow))]
  const [[left, right], [top, bottom]] = [span(0, 2.5), span(1, 2.5 * tall)]
  const last = Math.max(1, knots.length - 1)
  const tube = Array.from({ length: last }, (_, n) => {
    const [a, b] = [knots[n], knots[n + 1] ?? knots[n]]
    const [dx, dy] = [b[0] - a[0], (b[1] - a[1]) / tall]
    return { x: a[0], y: a[1], z: a[2], r: a[3], dx, dy, dz: b[2] - a[2], dr: b[3] - a[3], long: dx * dx + dy * dy || 1 }
  })
  for (let row = Math.max(0, Math.floor((top - y0) / step)); row < Math.min(ny, (bottom - y0) / step); row++) {
    for (let col = Math.max(0, Math.floor((left - x0) / step)); col < Math.min(nx, (right - x0) / step); col++) {
      const i = row * nx + col
      // O ponto do tubo mais perto, na escala do raio dele.
      let q = 1e9
      let r = 0
      let z = 0
      for (let n = 0; n < last; n++) {
        const s = tube[n]
        const px = x0 + col * step - s.x
        const py = (y0 + row * step - s.y) / tall
        const u = Math.min(1, Math.max(0, (px * s.dx + py * s.dy) / s.long))
        const ring = horn ? 1 + 0.13 * RING[Math.floor((n + u) * 3) % 4] : 1
        const radius = (s.r + s.dr * u) * ring
        const d = Math.sqrt((px - s.dx * u) ** 2 + (py - s.dy * u) ** 2) / radius
        if (d < q) {
          q = d
          r = radius
          z = s.z + s.dz * u
        }
      }
      if (!dig) MASK[i] = Math.max(MASK[i], (1 - q) * r)
      if (q > 2.5) continue
      const face = dig ? z - r * roof(q) * 1.5 : z + r * roof(q)
      if (q < 1.05 && (dig ? dark : face > HEIGHT[i])) SHADE[i] = dig ? Math.max(SHADE[i], dark * Math.min(1, Math.max(0, 1 - q) * 3)) : dark
      const mix = Math.max(k - Math.abs(HEIGHT[i] - face), 0) / k
      HEIGHT[i] = dig ? Math.min(HEIGHT[i], face) - (mix * mix * k) / 4 : Math.max(HEIGHT[i], face) + (mix * mix * k) / 4
    }
  }
}
BONES.forEach((bone) => carve(bone))
HEIGHT.forEach((_, i) => {
  HEIGHT[i] += chipped((i % GRID.nx) * GRID.step + 8, Math.floor(i / GRID.nx) * GRID.step + 8) * 0.5
})
HORNS.forEach((knots) => carve({ at: bent(knots), k: 3, dark: 0.58 }, true))
// O chifre da esquerda quebrou: acima desta linha de lascas não há pedra.
MASK.forEach((_, i) => {
  const x = i % GRID.nx
  if (x < 45 && Math.floor(i / GRID.nx) * GRID.step < 34 - x * 0.3 + noise(Math.floor(x / 3) + 70) * 11) MASK[i] = -9
})

const around = blur(GRID, HEIGHT, 7)
const hollow = (i: number) => Math.min(1, Math.max(0, 1 - (around[i] - HEIGHT[i]) / 16))
const sky = lit(GRID, HEIGHT, [600, -160, 170], 900, 14)
// O lago à esquerda manda; o canto direito dele e a goela só completam.
const lake = lit(GRID, HEIGHT, [590, 480, 130], 175, 5)
const corner = lit(GRID, HEIGHT, [812, 470, 90], 80, 5)
const throat = lit(GRID, HEIGHT, [...onFace(0, 98), 74], 26, 0)
const COOL = field(GRID, (_, __, i) => (sky[i] * 0.95 + 0.16) * (0.3 + 0.7 * hollow(i)) * (1 - SHADE[i]))
const WARM = field(GRID, (_, __, i) => (lake[i] + corner[i] * 0.5 + throat[i]) * (0.35 + 0.65 * hollow(i)) * (1 - SHADE[i]))

const steps = (n: number, from: number, to: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1))
export const OUTLINE = contour(GRID, MASK, 0)
export const COOL_BANDS = steps(10, 0.14, 0.8).map((level) => contour(GRID, COOL, level))
export const WARM_BANDS = steps(9, 0.05, 0.6).map((level) => contour(GRID, WARM, level))

const arc = (pts: [number, number][], z?: number) => pts.map(([u, v]) => onFace(u, v, z))
const sides = (pts: [number, number][]): [number, number][] => [...pts, ...pts.map(([u, v]): [number, number] => [-u, v]).reverse()]
export const MOUTH = soft(craggy(arc(sides([[0, 62], [10, 61], [26, 59], [40, 61], [50, 75], [55, 95], [52, 109], [45, 120], [36, 125], [0, 128]])), 3, 520, 9))

// Fendas do tempo: abrem no meio e somem nas pontas.
const crack = (pts: [number, number][], w: number, seed: number) => {
  const line = craggy(arc(pts, 24), 6, seed, 6)
  const wide = (i: number) => w * Math.sin((i / (line.length - 1)) * Math.PI)
  return poly([...line, ...line.map(([x, y], i): Pt => [x + wide(i), y + wide(i) * 0.35]).reverse()])
}
export const CRACKS = [
  crack([[-20, -78], [-13, -66], [-26, -50], [-20, -34], [-27, -20]], 1.8, 810), crack([[50, -42], [57, -16], [50, 8], [63, 32], [56, 58], [64, 84]], 2.1, 830),
  crack([[-58, -4], [-50, 18], [-60, 40], [-54, 54]], 1.6, 850), crack([[57, -16], [70, -6], [73, 8]], 1.2, 870), crack([[50, 8], [38, 20], [35, 34]], 1.2, 890),
].join('')

/** Presa de pedra da raiz à ponta: o corpo e a face virada para a luz. */
const fang = (u: number, v: number, tu: number, tv: number, w: number, bend = 0, z = 34) => {
  const [a, b, tip, m, c1, c2, c] = arc([[u - w / 2, v], [u + w / 2, v], [tu, tv], [u - w * 0.08, v], [u - w / 2 + bend, v + (tv - v) * 0.55], [u + w / 2 + bend, v + (tv - v) * 0.55], [u + bend * 1.2, v + (tv - v) * 0.5]], z)
  return { body: `M${pt(a)}Q${pt(c1)} ${pt(tip)}Q${pt(c2)} ${pt(b)}Z`, lit: `M${pt(a)}Q${pt(c1)} ${pt(tip)}Q${pt(c)} ${pt(m)}Z` }
}
export const UPPER = [
  fang(-32, 48, -26, 103, 17, -5), fang(33, 48, 28, 100, 17, 5), fang(-49, 56, -47, 86, 11, -2), fang(49, 56, 48, 84, 11, 2),
  fang(-17, 50, -15, 78, 10, -1), fang(-6, 50, -6, 70, 8), fang(6, 50, 5, 75, 9), fang(18, 50, 16, 72, 10),
]
export const LOWER = [fang(-45, 134, -45, 91, 16, -3), fang(46, 134, 46, 88, 16, 3)]
