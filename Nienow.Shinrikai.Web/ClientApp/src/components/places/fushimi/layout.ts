import { noise, num, pt, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'

/**
 * Medidas, câmera e cores comuns às partes do Fushimi Inari Taisha. A vista condensa o santuário num quadro só: à
 * esquerda, no alto da escadaria, o Rōmon e os corredores (kairō); à direita, a boca do Senbon Torii, que na realidade
 * fica atrás do salão principal; o túnel sobe em S pela mata do monte Inari.
 */
export { on, SEASONS, type Season } from '../season'

export const W = 1280
export const H = 720

/*
 * Câmera única da cena, em metros: X para a direita, Y para cima (0 no pátio), Z para o fundo. O olho fica a EYE do chão
 * e HORIZON é a altura dele na tela.
 */
const FOCAL = 900
const EYE = 2.6
export const HORIZON = 430
export type P3 = [number, number, number]
export const px = (z: number) => FOCAL / z
export const p3 = ([x, y, z]: P3): Pt => [W / 2 + x * px(z), HORIZON - (y - EYE) * px(z)]
export const face = (points: P3[]) => `M${points.map((p) => pt(p3(p))).join('L')}Z`

// Rōmon: eixo, distância e altura do terraço sobre o pátio; a escadaria vai de STAIR.z0 (o pé) a STAIR.z1.
export const GATE = { x: -8.5, z: 46, y: 2.3 }
export const STAIR = { z0: 37, z1: 42.5, half: 4.6 }

// Trilha do Senbon Torii, do pé à curva mais alta.
const TRAIL: P3[] = [
  [3.35, 0, 7.4], [3.4, 0, 8.5], [3.9, 0.15, 12], [4.2, 0.6, 17], [4.2, 1.4, 23], [4.3, 2.9, 30], [5.4, 5.2, 38],
  [8.3, 8.4, 46], [11.6, 12, 54], [13.6, 16, 63], [13.4, 20.5, 73], [11.8, 25, 84], [12.6, 29.6, 96], [15, 33, 106],
]
const LAST = TRAIL.length - 3
/** Ponto da trilha no parâmetro u (0 na boca do túnel, LAST no alto), por Catmull-Rom. */
export const trail = (u: number): P3 => {
  const i = Math.min(LAST - 1, Math.max(0, Math.floor(u)))
  const t = u - i
  return [0, 1, 2].map((k) => {
    const [a, b, c, d] = [0, 1, 2, 3].map((j) => TRAIL[i + j][k])
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  }) as P3
}
export const TRAIL_END = LAST

// Cumeada do monte Inari contra o céu.
const RIDGE: Pt[] = [[-20, 318], [90, 296], [220, 262], [330, 226], [450, 196], [560, 178], [680, 150], [800, 118], [900, 104], [1010, 112], [1120, 134], [1300, 150]]
export const ridge = (x: number) => {
  const k = Math.max(1, RIDGE.findIndex(([rx]) => rx >= x))
  const [[x0, y0], [x1, y1]] = [RIDGE[k - 1], RIDGE[k]]
  const t = (1 - Math.cos(((x - x0) / (x1 - x0)) * Math.PI)) / 2
  return y0 + (y1 - y0) * t
}

// Paleta por estação (primavera, verão, outono, inverno). O sol vem do alto e da esquerda.
export const PALETTE = {
  air: ['#DDE4EC', '#BFD8E8', '#F2D3AC', '#D9E0E8'],
  light: ['#FFF3DE', '#FFFBE2', '#FFD08A', '#EEF3FF'],
  vermilion: ['#E2512B', '#E04A22', '#E8541F', '#CF4A30'],
  vermilionLight: ['#FF8A5A', '#FF8648', '#FF9A4A', '#EE8068'],
  vermilionDark: ['#8E2A1A', '#7E2414', '#8A2A12', '#742A22'],
  black: ['#2E2628', '#241E20', '#32221C', '#2C2A30'],
  plaster: ['#F4EEE2', '#F8F6EC', '#FBE4C2', '#E8ECF2'],
  renji: ['#4E8A6A', '#3E7E5E', '#5A8258', '#507A6C'],
  gold: ['#E8BE5A', '#F0C850', '#F6C24A', '#D8B870'],
  bark: ['#6E5C4C', '#5E4E40', '#6E543E', '#5C5450'],
  barkLight: ['#A28C74', '#927E64', '#B08A60', '#8E8882'],
  barkDark: ['#3E332C', '#332A24', '#3E2C20', '#36322F'],
  stone: ['#B4B0A6', '#A8A69A', '#BCA68A', '#B4BAC4'],
  stoneLight: ['#DAD6CA', '#D2D0C2', '#E8CCA2', '#E6ECF4'],
  stoneDark: ['#6E6A64', '#5E5E56', '#6E5C4A', '#6A707C'],
  gravel: ['#D8D2C4', '#D2CCB8', '#E0C49C', '#E4EAF2'],
  moss: ['#8CAE52', '#5E8E3C', '#94903E', '#74886A'],
  trunk: ['#6A5446', '#5A463A', '#6A4A36', '#584E4A'],
}
export const SNOW = '#F6FAFE'
export const SNOW_SHADE = '#BECCDF'

/** Ruído suave em duas dimensões (0 a 1): manchas de espécie e relevo, sem degrau. */
export const field = (x: number, y: number, seed: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const ease = (t: number) => t * t * (3 - 2 * t)
  const [fx, fy] = [ease(x - i), ease(y - j)]
  const v = (a: number, b: number) => noise(seed + a * 17.3 + b * 91.7)
  return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy
}

/** Tufo de folhagem de contorno irregular, com n lóbulos. */
export const tuft = ([cx, cy]: Pt, rx: number, ry: number, seed: number, n = 8, jag = 0.4) => {
  const p = Array.from({ length: n }, (_, i): Pt => {
    const a = (i / n) * 2 * Math.PI
    const k = 1 - jag / 2 + jag * noise(seed + i * 1.7)
    return [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]
  })
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  return `M${pt(mid(p[n - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % n]))}`).join('')}Z`
}
/** Traço quase nulo: com ponta redonda vira um ponto do tamanho do strokeWidth. */
export const speck = ([x, y]: Pt) => `M${num(x)} ${num(y)}h.1`
/** Perspectiva aérea: a cor puxada para o ar da estação. */
export const airy = (color: string, s: number, k: number) => mix(color, PALETTE.air[s], k)
