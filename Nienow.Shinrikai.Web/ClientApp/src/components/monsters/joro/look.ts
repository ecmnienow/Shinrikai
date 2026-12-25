import { add, noise, num, polar, pt, type Pt } from '../../battle/art'
import { features } from '../face/features'

/** Diamante: maçãs marcadas, têmpora estreita, mandíbula de ângulo nítido e nariz de dorso alto e arqueado. */
export const JORO_FACE = features({
  eyeH: 0.8, eyeW: 1.08, tilt: 3.6, lid: 0.16, lash: 1.2, wing: 1.3, lashes: 4, crease: 1.5, lipH: 1.3, lipW: 1.06, brow: 0.8, browArch: 2, browLift: 1.4,
  cheek: 1.4, temple: 0.4, jaw: -1, angle: -2.6, chin: 1.4, chinW: -2.2, blush: 0.8, mole: true,
  nose: { len: 1.5, root: 1.4, bridge: 1.6, hump: 3.2, out: 0.5, hook: 0.7, ball: -0.1, wing: -1.2, wingH: 0.8 },
})

/**
 * Cores, medidas e ritmo compartilhados pelas partes da Jorōgumo (Jorogumo.tsx). O corpo é o da aranha-jorō de verdade
 * (Trichonephila clavata, fêmea de outono): carapaça de pelo prateado, patas negras com anéis amarelos e abdome alongado
 * de faixas amarelas e verde-azuladas, com a mancha vermelha junto às fieiras. O luar vem do alto à direita, frio; o ouro
 * da teia e dos bordados aquece as bordas. s é a faixa de dano (0 a 4, 4 derrotada).
 */
export const KIMONO = ['#24173F', '#231A3A', '#241F35', '#27242F', '#29282C']
export const SKIN = ['#FCEFE7', '#F8EBE4', '#EFE3DE', '#E3D9D6', '#D6CFCF']
export const YELLOW = ['#F2C531', '#E6BD38', '#D0AE48', '#B39B58', '#968A64']
// Quanto o ouro (teia, bordados, obi) ainda brilha em cada faixa.
export const GOLD = [1, 0.85, 0.65, 0.45, 0.3]
export const RED = '#B0122C'
export const EDGE = '#4A3D63'
export const HAIR = '#14121A'
export const MOONLIGHT = '#B9CCEE'
export const CHITIN = { deep: '#07090F', base: '#141824', face: '#262E42', lit: '#5E6C8C', rim: '#A9BBDA' }
// Hemolinfa: tem hemocianina (cobre) e fica azul-clara em contato com o ar.
export const HEMOLYMPH = { deep: '#12405E', base: '#4FA3CF', lit: '#C4EAF8' }

// Movimento parado (patas, tronco e abdome): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
export const AMPLITUDE = [1, 0.75, 0.5, 0.25, 0]
export const CYCLE = [2.6, 3, 3.6, 4.4, 4.4]

// O chão onde ela pisa.
export const GROUND = 300
// Abdome no próprio sistema: centro, giro e raios.
export const ABDOMEN = { x: 492, y: 206, tilt: -14, rx: 84, ry: 56 }

export const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const pick = (seed: number, a: number, b: number) => a + noise(seed) * (b - a)
export const poly = (pts: Pt[]) => `M${pts.map(pt).join('L')}Z`
export const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
/** Curva suave (Catmull-Rom em cúbicas) pelos pontos, a partir do primeiro. */
export const smooth = (p: Pt[], closed = false) => {
  const n = p.length
  const at = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))])
  return `M${pt(p[0])}${Array.from({ length: closed ? n : n - 1 }, (_, i) => {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    return `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
  }).join('')}${closed ? 'Z' : ''}`
}
/** Cerdas: n fios curtos a partir de root(u), na direção deg(u), de comprimento a a b. */
export const setae = (n: number, seed: number, root: (u: number) => Pt, deg: (u: number) => number, a: number, b: number) =>
  Array.from({ length: n }, (_, k) => {
    const u = (k + noise(seed + k)) / n
    const p = root(u)
    const d = deg(u) + (noise(seed + k + 50) - 0.5) * 26
    const len = pick(seed + k + 90, a, b)
    return `M${pt(p)}Q${pt(add(p, polar(len * 0.6, d)))} ${pt(add(p, polar(len, d + 14)))}`
  }).join('')
export const px = (n: number) => `${num(n)}px`

// Feridas da aranha: o escuro da fenda, a espessura da casca e a hemolinfa, que na derrota já secou (Jorogumo.css).
export const CRUST = '#070A12'
export const WALL = '#8F7740'
export const BLOOD = { deep: `var(--hemo-deep, ${HEMOLYMPH.deep})`, base: `var(--hemo, ${HEMOLYMPH.base})`, lit: `var(--hemo-lit, ${HEMOLYMPH.lit})` }

// Tintas da quitina: do lado de cá e do lado de lá, que a bruma da cachoeira azula e apaga.
export const INK = [
  { base: '#171C2A', rim: '#C6D6F2', glow: '#6A7DA4', core: '#04060B', bounce: '#8A7440', hair: '#8FA0C2', spine: '#0B0E17', membrane: '#A8946A', bandDim: 1, sinew: '#D9CDB0' },
  { base: '#1D2740', rim: '#7E95C0', glow: '#3C4E76', core: '#0C1220', bounce: '#3E5378', hair: '#5D719A', spine: '#141B2C', membrane: '#6E7488', bandDim: 0.62, sinew: '#A39C90' },
]
export type Ink = (typeof INK)[number]
// Derrotada, amanhece: a crista pega o sol e o pelo escurece (frio, contra a luz quente, ele virava um contorno azul).
const DEAD_INK: Ink[] = [
  { base: '#15161D', rim: '#C2A99A', glow: '#464854', core: '#040407', bounce: '#6B4F34', hair: '#45434C', spine: '#0E0C10', membrane: '#7E7058', bandDim: 1, sinew: '#8E8068' },
  { base: '#24252F', rim: '#8E7F7C', glow: '#41424E', core: '#101117', bounce: '#4E4344', hair: '#4A474F', spine: '#1A191E', membrane: '#6A645E', bandDim: 0.62, sinew: '#726B60' },
]
export const inkOf = (s: number, far: boolean) => (s === 4 ? DEAD_INK : INK)[far ? 1 : 0]
