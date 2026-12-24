import { dist, noise } from '../../../battle/art'
import type { Pen, Pt } from '../../../scenes/cavern/brush'
import { carve, draw, flake, pit, spot, type Tones } from './skull'

/**
 * Segmento do chifre, da aba de cima (rim) até a do segmento seguinte. Dentro dele, u vai da borda de trás, na sombra, à da frente,
 * na luz, e v, de aba a aba.
 */
interface Ring {
  rim: Pt[]
  fibres: number
  /** Rachas na fibra: [u, v, u, v, largura]. */
  cracks?: number[][]
  /** Mordidas na aba: [u, tamanho]. */
  nicks?: number[][]
  /** Arranhões atravessados: [u, v, u, v, largura]. */
  scratches?: number[][]
  /** Pó de pedra: [u, v, comprimento]. */
  dust?: number[][]
  /** Bicho de chifre velho: furos [u, v, raio]. */
  pits?: number[][]
}
const NEAR: Ring[] = [
  { rim: [[719, 71.5], [719, 71.3], [719, 71]], fibres: 3 },
  { rim: [[724.5, 74.6], [724.6, 72.5], [724.8, 70]], fibres: 5, cracks: [[0.6, 0.1, 0.5, 0.9, 0.7]] },
  { rim: [[732.5, 78], [734.6, 73.5], [733, 68.5]], fibres: 7, nicks: [[0.4, 0.9]], cracks: [[0.7, 0, 0.62, 0.8, 0.9]], scratches: [[0.3, 0.6, 0.8, 0.45, 0.6]] },
  { rim: [[742, 84], [747, 79.5], [747.4, 74], [746.5, 68.5]], fibres: 10, nicks: [[0.62, 1.2]], cracks: [[0.45, 0, 0.4, 0.7, 1.2], [0.72, 0.4, 0.7, 1, 0.8]], dust: [[0.8, 0.08, 3]] },
  { rim: [[755, 96.5], [761, 96.8], [765.5, 91], [766, 84], [765.5, 77]], fibres: 13, nicks: [[0.3, 1.4], [0.8, 1.1]], cracks: [[0.62, 0.45, 0.58, 1, 1.4], [0.3, 0, 0.36, 0.6, 1]], scratches: [[0.55, 0.3, 0.9, 0.5, 0.8], [0.58, 0.38, 0.88, 0.6, 0.6]], dust: [[0.7, 0.07, 4]] },
  { rim: [[767, 116], [775, 119.8], [782, 114.5], [785.5, 104], [786, 94.6]], fibres: 16, nicks: [[0.52, 1.7]], cracks: [[0.7, 0, 0.76, 0.55, 1.6], [0.76, 0.55, 0.72, 0.8, 0.8], [0.42, 0.35, 0.44, 1, 1.4]], scratches: [[0.6, 0.62, 0.95, 0.42, 0.9]], dust: [[0.62, 0.06, 5], [0.85, 0.1, 4]], pits: [[0.88, 0.7, 0.7], [0.83, 0.76, 0.5]] },
  { rim: [[774, 144.5], [781, 156], [789, 160.5], [799, 152], [803, 138], [809, 131.5]], fibres: 20, nicks: [[0.36, 1.5], [0.7, 2]], cracks: [[0.56, 0, 0.5, 0.62, 2], [0.8, 0.3, 0.84, 0.95, 1.4], [0.5, 0.62, 0.55, 0.85, 1]], scratches: [[0.62, 0.5, 0.96, 0.66, 1.1], [0.66, 0.58, 0.98, 0.76, 0.9], [0.7, 0.7, 0.94, 0.82, 0.7]], dust: [[0.6, 0.06, 6], [0.8, 0.12, 5]] },
  { rim: [[778, 186], [783, 201], [795, 210.5], [807, 200], [816, 186], [823, 177]], fibres: 24, nicks: [[0.46, 1.8], [0.62, 1.3]], cracks: [[0.62, 0.28, 0.6, 1, 2.2], [0.86, 0, 0.8, 0.5, 1.6], [0.8, 0.5, 0.84, 0.72, 0.9], [0.4, 0.1, 0.42, 0.7, 1.6]], dust: [[0.7, 0.08, 7], [0.52, 0.05, 5]], pits: [[0.74, 0.55, 0.9], [0.72, 0.63, 0.6], [0.78, 0.68, 0.7]] },
  { rim: [[793, 251], [801, 261], [811, 263.8], [823, 257], [828.5, 241], [830.5, 229], [836.5, 221.8]], fibres: 26, nicks: [[0.28, 1.6], [0.56, 2.1]], cracks: [[0.7, 0, 0.72, 0.72, 2.4], [0.5, 0.4, 0.52, 1, 1.8], [0.72, 0.72, 0.68, 0.96, 1.2]], scratches: [[0.62, 0.2, 0.9, 0.42, 1.2], [0.6, 0.32, 0.92, 0.55, 1.4]], dust: [[0.64, 0.06, 7], [0.84, 0.16, 6]] },
  { rim: [[814, 293], [827, 302.5], [840, 307], [847.5, 296], [852, 282], [851, 270], [853, 262]], fibres: 26, nicks: [[0.42, 1.9], [0.72, 1.5]], cracks: [[0.56, 0, 0.6, 0.5, 2.2], [0.6, 0.5, 0.56, 0.86, 1.4], [0.82, 0.24, 0.86, 1, 1.8], [0.6, 0.5, 0.66, 0.7, 0.8]], scratches: [[0.68, 0.7, 0.98, 0.58, 1]], dust: [[0.55, 0.08, 6], [0.76, 0.08, 7]], pits: [[0.94, 0.34, 0.8], [0.9, 0.42, 0.6]] },
  { rim: [[849, 333], [861, 339], [871, 338.8], [877, 329], [879.4, 316], [878.6, 305.5]], fibres: 22, nicks: [[0.34, 1.4], [0.66, 1.9]], cracks: [[0.66, 0.1, 0.62, 0.9, 2], [0.44, 0, 0.5, 0.5, 1.5], [0.86, 0.5, 0.88, 1, 1.2]], scratches: [[0.56, 0.4, 0.92, 0.26, 1], [0.58, 0.5, 0.9, 0.38, 0.8]], dust: [[0.68, 0.08, 6]] },
  { rim: [[875, 362], [886, 368.4], [895, 362], [898.4, 352], [901.5, 348]], fibres: 16, nicks: [[0.5, 1.5]], cracks: [[0.6, 0, 0.56, 0.7, 1.6], [0.8, 0.4, 0.76, 1, 1]], scratches: [[0.6, 0.6, 0.94, 0.74, 0.8]], dust: [[0.66, 0.08, 5]] },
  { rim: [[890, 384], [897, 391.4], [903, 386], [908.4, 377.6]], fibres: 11, nicks: [[0.68, 1.2]], cracks: [[0.62, 0.1, 0.56, 1, 1.2]], dust: [[0.7, 0.1, 3]] },
  { rim: [[900, 401], [904, 404.6], [907, 401.4], [909.6, 398]], fibres: 6, nicks: [[0.4, 0.8]], cracks: [[0.6, 0, 0.55, 0.6, 0.8]] },
  { rim: [[906.4, 413.6], [907, 413.8], [907.6, 413.4]], fibres: 0 },
]
/** O de lá, na penumbra: só o que se vê acima da nuca. */
const FAR: Ring[] = [
  { rim: [[803, 67], [803, 66.8], [803, 66.5]], fibres: 3 },
  { rim: [[810.5, 69.4], [811.4, 67], [810.4, 64.6]], fibres: 4 },
  { rim: [[822, 72.4], [826, 68], [821.6, 63.2]], fibres: 6, nicks: [[0.5, 0.9]] },
  { rim: [[836, 78.6], [842.4, 74], [841, 68], [838, 63]], fibres: 8, cracks: [[0.6, 0, 0.55, 0.7, 1.2]] },
  { rim: [[850, 90.4], [858, 91], [861, 84], [860.4, 76], [859.4, 70.6]], fibres: 10, nicks: [[0.6, 1.2]], cracks: [[0.7, 0.3, 0.68, 1, 1.4]], dust: [[0.7, 0.08, 4]] },
  { rim: [[866, 108.4], [876, 111.6], [883, 106], [885, 97], [883, 87]], fibres: 13, nicks: [[0.36, 1.5]], cracks: [[0.62, 0, 0.66, 0.8, 1.8]], scratches: [[0.6, 0.5, 0.94, 0.36, 1]], dust: [[0.64, 0.07, 5]] },
  { rim: [[874, 134], [881, 145], [887, 148.6], [898, 137], [904, 123.6], [907.4, 121.4]], fibres: 15, nicks: [[0.64, 1.7]], cracks: [[0.7, 0.1, 0.66, 0.9, 1.8], [0.84, 0, 0.86, 0.5, 1.2]], dust: [[0.66, 0.08, 6]] },
  { rim: [[876, 170], [880, 187], [888, 192.4], [900, 181], [912, 167.4], [919.6, 166]], fibres: 15, nicks: [[0.5, 1.5]], cracks: [[0.6, 0, 0.62, 0.8, 1.6]] },
  { rim: [[873, 219], [880, 231], [889, 240], [900, 229], [911, 215], [918, 209.4]], fibres: 0 },
]
const DEEP: Tones = ['rgba(30,8,5,.84)', 'rgba(206,112,74,.42)']
const CUT: Tones = ['rgba(70,20,12,.7)', 'rgba(242,176,130,.5)']
const BROKEN: Tones = ['#260b06', 'rgba(206,136,92,.55)']

/** clear, de 0 a 1, é quanto o chifre aparece na luz. */
function ring(pen: Pen, { rim, fibres, cracks = [], nicks = [], scratches = [], dust = [], pits = [] }: Ring, next: Pt[], seed: number, clear: number) {
  const skin = (u: number, v: number): Pt => {
    const [[x, y], [z, w]] = [spot(rim, u), spot(next, u)]
    return [x + (z - x) * v, y + (w - y) * v]
  }
  const run = ([u, v, z, w]: number[]) => [0, 0.35, 0.7, 1].map((k) => skin(u + (z - u) * k + (k % 1 ? 0.03 * (noise(seed + k * 9 + u * 50) - 0.5) : 0), v + (w - v) * k))
  const wide = dist(rim[0], rim[rim.length - 1])
  /** Quanto a luz pega em u: a face de trás continua na sombra. */
  const lit = (u: number) => clear * (0.1 + 0.9 * Math.min(1, Math.max(0, (u - 0.3) / 0.45)))
  const tint = (color: string, alpha: number) => `rgba(${color},${alpha.toFixed(3)})`
  // Feixes largos, que dão corpo à fibra de longe, e por cima deles a fibra miúda.
  const bundles = Math.ceil(fibres / 4)
  for (let i = 0; i < bundles; i++) {
    const u = (i + 0.3 + 0.5 * noise(seed + i)) / bundles
    carve(pen, run([u, 0.02, u + 0.04 * (noise(seed + i + 5) - 0.5), 0.62 + 0.36 * noise(seed + i + 9)]), wide * (0.05 + 0.05 * noise(seed + i + 3)), [tint('44,11,7', 0.34 * clear), tint('232,140,96', 0.26 * lit(u))], 0.15)
  }
  for (let i = 0; i < fibres * 1.5; i++) {
    const [u, from] = [(i + noise(seed + i * 5)) / (fibres * 1.5), 0.7 * noise(seed + i * 5 + 1)]
    const tone = i % 5 < 3 ? tint('38,9,6', (u > 0.5 ? 0.24 : 0.34) * clear) : tint('232,146,102', 0.4 * lit(u))
    draw(pen, run([u, from, u, Math.min(0.97, from + 0.22 + 0.5 * noise(seed + i * 5 + 2))]), 0.6 + 0.8 * noise(seed + i * 5 + 3), tone, 0.3)
  }
  // Linhas de crescimento, rentes à aba de baixo.
  for (const v of fibres > 9 ? [0.78, 0.86, 0.92] : []) {
    draw(pen, [0.08, 0.3, 0.55, 0.8, 0.96].map((u) => skin(u, v + 0.03 * noise(seed + v * 70 + u * 9))), 0.9, tint('48,13,8', 0.32 * clear), 0.6)
  }
  for (const [u, v, long] of dust) {
    for (let i = 0; i < long * 3; i++) {
      const [at, down] = [u + 0.3 * (noise(seed + i) - 0.5), v + 0.16 * noise(seed + i + 30) ** 2]
      draw(pen, run([at, down, at + 0.05, down + 0.015]), 0.8 + noise(seed + i + 50), tint('206,186,146', 0.24 * lit(at)), 0.3)
    }
  }
  cracks.forEach((c) => carve(pen, run(c), c[4] * 0.85, DEEP, 0.2))
  pits.forEach(([u, v, size]) => pit(pen, skin(u, v), size, DEEP))
  scratches.forEach((c) => carve(pen, run(c), c[4], CUT, 0.4))
  // O friso da frente lustra a quina que olha para a luz; atrás, o reflexo dos cristais.
  draw(pen, run([0.9, 0.06, 0.9, 0.9]), wide * 0.035 + 0.5, tint('255,196,152', 0.42 * clear), 0.4)
  draw(pen, run([0.72, 0.12, 0.74, 0.6]), wide * 0.03 + 0.4, tint('250,176,130', 0.32 * clear), 0.4)
  draw(pen, run([0.09, 0.08, 0.1, 0.94]), wide * 0.1, tint('52,104,106', 0.26 * clear), 0.5)
  // Aba: sulcos curtos atravessados, o fio aceso e as mordidas.
  for (let i = 0; i < fibres * 1.4; i++) {
    const u = (i + noise(seed + i + 60)) / (fibres * 1.4)
    const [[x, y], [z, w]] = [spot(rim, u), skin(u, 0.05)]
    const long = 1.3 / (Math.hypot(z - x, w - y) || 1)
    draw(pen, [[x - (z - x) * long, y - (w - y) * long], [x + (z - x) * long, y + (w - y) * long]], 0.5 + 0.5 * noise(seed + i + 70), i % 3 ? tint('92,36,18', 0.55 * clear) : tint('255,226,186', 0.6 * lit(u)), 0.3)
  }
  nicks.forEach(([u, size]) => {
    const [[x, y], [z, w]] = [spot(rim, u - 0.03), spot(rim, u + 0.03)]
    flake(pen, skin(u, 0.05), size * 1.5, (Math.atan2(w - y, z - x) * 180) / Math.PI + 180, BROKEN)
  })
}
const horn = (rings: Ring[], seed: number, clear: number) => (pen: Pen) => {
  rings.slice(0, -1).forEach((r, i) => ring(pen, r, rings[i + 1].rim, seed + i * 211, clear))
}
export const nearHorn = (pen: Pen) => {
  horn(NEAR, 0, 1)(pen)
  // Pontas polidas de tanto raspar na pedra.
  draw(pen, [[721, 71], [727, 70.6], [733, 69.6]], 1.4, 'rgba(255,206,166,.7)', 0.4)
  draw(pen, [[908, 400], [908, 406], [907.2, 412]], 1.2, 'rgba(255,196,152,.6)', 0.4)
}
export const farHorn = horn(FAR, 4000, 0.62)
