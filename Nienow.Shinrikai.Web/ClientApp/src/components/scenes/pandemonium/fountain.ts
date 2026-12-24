import { noise, type Pt } from './layout'
import { contours, fbm, field, gridOf } from './planes'

/*
 * Jorro de lava: coágulos que se fundem onde se encostam, esticados na direção em que voam. A soma deles, rasgada por ruído, é um
 * campo; três níveis dele dão a borda vermelha, o corpo laranja e o miolo amarelo, sempre um dentro do outro.
 */
type Clot = [x: number, y: number, r: number]
const TONES = [0.3, 0.72, 1.75]
const GRID = gridOf(-48, -128, 126, 142, 1.6)

function melt(clots: Clot[], stretch: number) {
  const heat = field(GRID, () => 0)
  const { x: left, y: top, nx, ny, step } = GRID
  for (const [x, y, r] of clots) {
    const reach = r * 1.9 * stretch
    const away = Math.hypot(x, y - 20)
    const [ux, uy] = [x / away, (y - 20) / away]
    for (let j = Math.max(0, Math.ceil((y - reach - top) / step)); j < ny && top + j * step < y + reach; j++) {
      for (let i = Math.max(0, Math.ceil((x - reach - left) / step)); i < nx && left + i * step < x + reach; i++) {
        const [dx, dy] = [left + i * step - x, top + j * step - y]
        const along = (dx * ux + dy * uy) / stretch
        const across = dx * uy - dy * ux
        const far = (along * along + across * across) / (3.6 * r * r)
        if (far < 1) heat[j * nx + i] += 1.45 * (1 - far) ** 2
      }
    }
  }
  return contours(GRID, field(GRID, (x, y, i) => (heat[i] > 0 ? heat[i] * (1 + 1.7 * fbm(x / 6, y / 10, 23, 3)) : 0)), TONES, { min: 4 })
}

/*
 * Corda de lava: cheia no pé, vai se abrindo e, no último terço, parte-se em pelotas, uma ou outra bem maior. lean é a direção (0
 * para cima) e tall a altura da ponta; o vento a entorta para a direita.
 */
const rope = (lean: number, tall: number, thick: number, seed: number, from = 0) => {
  const n = Math.round((tall * (1 - from)) / (thick * 0.8))
  return Array.from({ length: n }, (_, i): Clot => {
    const toss = (k: number) => noise(seed + i * 3.7 + k * 0.9)
    const u = from + ((1 - from) * (i + toss(0) * 0.6)) / n
    const loose = Math.max(0, (u - 0.62) / 0.38)
    const side = (toss(1) - 0.5) * thick * (1 + 3.4 * loose)
    const r = thick * (1 - 0.5 * u) * (0.55 + 0.6 * toss(2)) * (loose > 0 && toss(3) > 0.72 ? 1.7 : 1 - 0.35 * loose)
    return [Math.sin(lean) * tall * u + 13 * u * u + side, 6 - Math.cos(lean) * tall * u + side * Math.sin(lean), r]
  })
}

/** O pé: massa irregular que ferve na boca, com cordas de alturas desiguais. */
export const FOOT = melt([
  [-13, 7, 6], [-6, 4, 8], [2, 3, 9], [10, 5, 8], [17, 8, 6], [-2, -5, 6], [6, -8, 6.5],
  ...rope(0.03, 74, 6, 11), ...rope(0.2, 52, 4.6, 71), ...rope(-0.27, 38, 4.6, 131), ...rope(-0.62, 21, 3.6, 171), ...rope(0.55, 33, 3.6, 211),
], 1.5)

/*
 * Golfadas, medidas em velocidade: a distância à origem é quanto cada coágulo anda por segundo. Crescer com o tempo é o voo reto e
 * descer com o quadrado dele é a queda; as cordas se esticam sozinhas. Uma alta, uma larga, uma torta.
 */
export const GUSHES = [
  [...rope(0.02, 116, 1.9, 71, 0.5), ...rope(0.3, 84, 1.5, 91, 0.6), ...rope(-0.24, 66, 1.5, 111, 0.55)],
  [...rope(0.12, 98, 1.9, 131, 0.5), ...rope(-0.42, 74, 1.5, 151, 0.6), ...rope(0.55, 62, 1.5, 171, 0.6)],
  [...rope(-0.1, 104, 1.8, 191, 0.5), ...rope(0.36, 92, 1.5, 211, 0.65), ...rope(-0.66, 52, 1.4, 231, 0.6)],
].map((ropes, k) => melt([...ropes, ...Array.from({ length: 16 }, (_, i): Clot => {
  const [lean, v] = [(noise(300 + k * 40 + i) - 0.42) * 1.5, 40 + 78 * noise(500 + k * 40 + i)]
  return [Math.sin(lean) * v + 6, -Math.cos(lean) * v, 0.75 + 0.9 * noise(700 + k * 40 + i) ** 2]
})], 1.9))

const GRAVITY = 62
export const fall = (time: number) => (GRAVITY * time * time) / 2
// Bombas: velocidade de saída, tamanho e tempo de voo.
const THROWS: [vx: number, vy: number, size: number, time: number][] = [[-19, -88, 3.2, 4.7], [23, -104, 2.2, 5.2], [38, -76, 3.9, 4.4], [-31, -62, 2, 3.9], [56, -92, 2.8, 5.6]]
const STEPS = Array.from({ length: 15 }, (_, i) => i / 14)
/** Voo de cada bomba, já em listas para o SMIL: onde está e para onde aponta a cada passo. */
export const BOMBS = THROWS.map(([vx, vy, size, time], k) => {
  const spots = STEPS.map((u): Pt => [vx * u * time, vy * u * time + fall(u * time)])
  const turns = STEPS.map((u) => (Math.atan2(vy + GRAVITY * u * time, vx) * 180) / Math.PI)
  const long = size * (2.8 + 2.4 * noise(k + 3))
  // Cabeça de pedra em brasa na frente, rastro curto que afina.
  const d = `M${size} ${-size * 0.1}C${size * 0.8} ${-size * 0.8} ${-size * 0.2} ${-size * 0.95} ${-size * 0.8} ${-size * 0.6}C${-long * 0.6} ${-size * 0.5} ${-long * 0.7} ${-size * 0.1} ${-long} ${size * 0.15}C${-long * 0.6} ${size * 0.3} ${-long * 0.5} ${size * 0.7} ${-size * 0.6} ${size * 0.75}C${size * 0.2} ${size} ${size * 1.05} ${size * 0.5} ${size} ${-size * 0.1}Z`
  return { d, time, begin: -k * 1.3, spots: spots.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(';'), turns: turns.map((a) => a.toFixed(0)).join(';') }
})
