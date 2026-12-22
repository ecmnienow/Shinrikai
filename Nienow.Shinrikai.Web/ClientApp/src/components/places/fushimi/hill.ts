import { noise, num, type Pt } from '../../battle/art'
import type { Species } from './leafage'
import { field, HORIZON, ridge, W } from './layout'

/**
 * O monte Inari sem as árvores: relevo, talhões e a malha onde cada copa é plantada. Os espigões descem em leque do
 * cume, à direita do portão; o flanco que olha para a esquerda pega o sol e as grotas ficam na sombra.
 */
export const FOOT = HORIZON + 34
const PEAK: Pt = [905, -40]
const spurPhase = (x: number, y: number) => Math.atan2(x - PEAK[0], y - PEAK[1]) * 12.5 + field(x / 130, y / 90, 61) * 2.6 - 0.9
/** 1 no fio do espigão, -1 no fundo da grota. */
export const crest = (x: number, y: number) => Math.cos(spurPhase(x, y))
/** Quanto o chão olha para o sol (-1 a 1). */
export const exposure = (x: number, y: number) => -Math.sin(spurPhase(x, y)) * 0.8 + crest(x, y) * 0.28

// Talhões plantados: centro, meios eixos e espécie. O sugi e o hinoki são de corte; o bambuzal fica junto do recinto.
type Stand = { sp: Species; at: Pt; r: Pt }
const STANDS: Stand[] = [
  { sp: 'sugi', at: [690, 262], r: [46, 58] },
  { sp: 'sugi', at: [1056, 226], r: [66, 40] },
  { sp: 'hinoki', at: [960, 168], r: [50, 28] },
  { sp: 'sugi', at: [276, 268], r: [36, 28] },
  { sp: 'hinoki', at: [640, 196], r: [34, 22] },
]
const pick = (list: Species[], n: number) => list[Math.min(list.length - 1, Math.floor(n * list.length))]
const speciesAt = (x: number, y: number, t: number, seed: number): Species => {
  const stand = STANDS.find(({ at, r }) => Math.hypot((x - at[0]) / r[0], (y - at[1]) / r[1]) + (field(x / 26, y / 20, 88) - 0.5) * 0.7 < 1)
  const n = noise(seed + 5)
  if (stand && n < 0.9) return stand.sp
  // Akamatsu no fio seco da cumeada e dos espigões; caducas nas grotas úmidas; sempre-verdes no resto.
  if (t < 0.07 && n < 0.12) return 'pine'
  if (crest(x, y) > 0.72 && n < 0.12) return 'pine'
  const patch = field(x / 62, y / 40, 40)
  if (patch > 0.57) return pick(['maple', 'gold', 'sakura', 'maple', 'konara', 'sakura'], noise(seed + 6))
  if (patch > 0.44) return pick(['konara', 'shii', 'sakura', 'gold', 'shii', 'kashi'], noise(seed + 7))
  return pick(['kashi', 'shii', 'kashi', 'shii', 'hinoki', 'konara', 'kashi', 'maple'], noise(seed + 8))
}

// O que os telhados, a travessa e a boca do túnel cobrem com certeza. A árvore de contorno todo coberto não é gerada.
const COVERED = [
  [372, 145, 586, 480], [332, 222, 630, 242], [204, 262, 372, 480], [172, 319, 700, 480], [650, 346, 790, 480],
  [770, 288, 1196, 480], [-90, 418, 1390, 560], [-90, 0, -2, 480], [1214, 0, 1390, 480],
]
const hidden = (x: number, y: number) => COVERED.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)
const covered = ({ foot: [x, y], r, sp }: Site) => {
  const tall = r * (sp === 'sugi' || sp === 'pine' ? 3.4 : 2.2)
  return [0, 0.35, 0.7, 1].every((v) => [-1.1, 0, 1.1].every((side) => hidden(x + side * r, y - tall * v)))
}

export type Site = { foot: Pt; r: number; sp: Species; sun: number; seed: number }
export type Row = { t: number; r: number; lod: number; sites: Site[] }
/** Fileiras da cumeada (t = 0) ao pé (1): cada uma maior que a de trás e pintada por cima dela. */
export const ROWS: Row[] = (() => {
  const rows: Row[] = []
  for (let t = 0, j = 0; t < 1; j++) {
    const r = 9.4 + t ** 1.1 * 24
    const step = r * 1.42
    const sites = Array.from({ length: Math.ceil((W + 80) / step) }, (_, k): Site => {
      const seed = 1000 + j * 300 + k
      const x = -40 + (k + (j % 2) / 2 + noise(seed + 0.7) * 0.7) * step
      const y = ridge(x) + r * 0.7 + t * (FOOT - ridge(x)) + (noise(seed + 0.9) - 0.5) * r * 0.7
      return {
        foot: [x, y - crest(x, y) * 13 * Math.min(1, 0.3 + t * 3)],
        r: r * (0.78 + noise(seed + 3) * 0.44),
        sp: speciesAt(x, y, t, seed),
        sun: exposure(x, y) + (noise(seed + 4) - 0.5) * 0.4,
        seed,
      }
    }).filter((site) => !covered(site)).sort((a, b) => a.foot[1] - b.foot[1])
    rows.push({ t, r, lod: r < 14 ? 0 : r < 21 ? 1 : r < 29 ? 2 : 3, sites })
    t += (r * 0.7) / 330
  }
  return rows
})()

// Manchas largas de luz e de sombra do relevo, para lerem o monte por baixo da textura das copas.
const relief = (test: (sun: number) => boolean) => Array.from({ length: 62 * 18 }, (_, i): Pt => {
  const x = -20 + (i % 62) * 21.6
  return [x, ridge(x) + 6 + Math.floor(i / 62) * 17]
}).filter(([x, y]) => y < FOOT && test(exposure(x, y))).map(([x, y]) => `M${num(x - 13)} ${num(y - 11)}l26 -4l2 21l-27 5Z`).join('')
export const SHADED = relief((sun) => sun < -0.3)
export const SUNLIT = relief((sun) => sun > 0.42)

/** Chão da mata, da cumeada ao pé, que aparece entre os troncos. */
export const GROUND = `M-20 ${FOOT + 40}${Array.from({ length: 67 }, (_, k) => `L${num(-20 + k * 20)} ${num(ridge(-20 + k * 20) + 5)}`).join('')}V${FOOT + 40}Z`
