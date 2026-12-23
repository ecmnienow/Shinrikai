import { add, at, frame, noise, num, polar, pt, samples, type Pt } from '../../battle/art'
import { MOON, poly } from './layout'

/**
 * Luz e formas do que está perto (bosque, chão, lírios, moldura). O sol da alvorada nasce quase embaixo da lua, então a face
 * acesa é a mesma de noite e de manhã: só a cor troca.
 */
export const light = (dawn: boolean) => (dawn
  ? { rim: '#FFD9A4', lit: '#D98E58', silk: '#FFE9BE', haze: '#F2C4A0' }
  : { rim: '#C3D2EA', lit: '#7F92B4', silk: '#EEDDAE', haze: '#B9C3DC' })
/** De que lado de x fica a luz: 1 à direita, -1 à esquerda. */
export const moonward = (x: number) => (x < MOON[0] ? 1 : -1)

const LOBES: [number, number][] = [[-126, 0.44], [-84, 0.74], [-41, 0.93], [0, 1], [41, 0.93], [84, 0.74], [126, 0.44]]
/** Folha de bordo de cinco ou sete pontas; flat a deita no chão. deg aponta a ponta do meio, e o pecíolo sai do outro lado. */
export const momiji = (c: Pt, r: number, deg: number, seed: number, flat = 1) => {
  const p = (k: number, a: number): Pt => {
    const [x, y] = polar(r * k, a + deg)
    return [c[0] + x, c[1] + y * flat]
  }
  const lobes = (noise(seed) > 0.4 ? LOBES : LOBES.slice(1, -1)).map(([a, k], n): [number, number] => [a + (noise(seed + n + 5) - 0.5) * 10, k * (0.86 + noise(seed + n + 9) * 0.2)])
  const cleft = (n: number) => p(0.3, n === 0 ? lobes[0][0] - 24 : n === lobes.length ? lobes[n - 1][0] + 24 : (lobes[n - 1][0] + lobes[n][0]) / 2)
  return {
    body: `M${pt(p(0.08, 180))}L${pt(cleft(0))}${lobes.map(([a, k], n) => `Q${pt(p(k * 0.62, a - 15))} ${pt(p(k, a))}Q${pt(p(k * 0.62, a + 15))} ${pt(cleft(n + 1))}`).join('')}Z`,
    veins: lobes.map(([a, k]) => `M${pt(c)}L${pt(p(k * 0.78, a))}`).join('') + `M${pt(c)}Q${pt(p(0.5, 172))} ${pt(p(0.85, 190))}`,
  }
}

/** Pedra de base chata: o corpo na sombra, a face de cima e a do lado da luz. */
export const stone = ([x, y]: Pt, w: number, h: number, seed: number) => {
  const p = (k: number, u: number, v: number): Pt => [x + moonward(x) * (u + (noise(seed + k) - 0.5) * 0.22) * w, y - (v + (noise(seed + k + 20) - 0.5) * 0.16) * h]
  const [a, b, c, d, e, f] = [p(0, -0.92, 0.42), p(1, -0.5, 0.9), p(2, 0.08, 1), p(3, 0.6, 0.78), p(4, 0.94, 0.34), p(5, 1, 0)]
  const [g, i, j] = [p(6, -0.3, 0.6), p(7, 0.22, 0.54), p(8, 0.4, 0)]
  return {
    body: `M${pt([x - w, y])}Q${pt([x, y + h * 0.22])} ${pt([x + w, y])}${poly(moonward(x) > 0 ? [f, e, d, c, b, a] : [a, b, c, d, e, f]).replace('M', 'L')}`,
    top: poly([b, c, d, i, g]),
    side: poly([d, e, f, j, i]),
    edge: `M${pt(b)}L${pt(c)}L${pt(d)}L${pt(e)}`,
  }
}

/** Ramo serrilhado de folhinhas ao longo da cúbica c (samambaia): largo no começo, some na ponta. */
export const frond = (c: Pt[], width: number, seed: number, n = 14) => {
  const leaf = (t: number, side: number, k: number) => {
    const { tx, ty, nx, ny } = frame(c, t)
    const len = width * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) ** 0.8 * (0.85 + noise(seed + k) * 0.3)
    const [p, w] = [at(c, t), 0.5 + len * 0.1]
    const tip = add(p, [side * nx * len + tx * len * 0.5, side * ny * len + ty * len * 0.5])
    const m = add(p, [side * nx * len * 0.5 + tx * len * 0.12, side * ny * len * 0.5 + ty * len * 0.12])
    return `M${pt(add(p, [-tx * w * 0.6, -ty * w * 0.6]))}Q${pt(add(m, [-tx * w, -ty * w]))} ${pt(tip)}Q${pt(add(m, [tx * w * 1.6, ty * w * 1.6]))} ${pt(add(p, [tx * w * 0.8, ty * w * 0.8]))}Z`
  }
  // A cúbica corre devagar na ponta: o expoente devolve a distância entre os folíolos.
  const ts = samples(n).slice(1).map((t) => 1 - (1 - t) ** 0.8)
  return {
    spine: `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`,
    up: ts.map((t, k) => leaf(t, c[3][0] > c[0][0] ? -1 : 1, k)).join(''),
    down: ts.map((t, k) => leaf(t, c[3][0] > c[0][0] ? 1 : -1, k + 40)).join(''),
  }
}

/** Fio de seda que cede entre dois pontos. */
export const thread = (a: Pt, b: Pt, sag = 4) => `M${pt(a)}Q${num((a[0] + b[0]) / 2)} ${num((a[1] + b[1]) / 2 + sag)} ${pt(b)}`
