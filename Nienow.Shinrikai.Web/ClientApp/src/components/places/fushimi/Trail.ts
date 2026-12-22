import { noise, pt, type Pt } from '../../battle/art'
import { mix, poly } from '../fluelen/draw'
import { p3, PALETTE, px, trail, TRAIL_END, type P3, type Season } from './layout'

/**
 * Os portais do Senbon Torii: onde cada um está na trilha, o tamanho, a idade da pintura, e as funções que levam medidas
 * em metros de um portal (a para a direita, h para cima, d para o fundo) à tela.
 */
export type Frame = { c: P3; right: Pt; fwd: Pt }
export type Gate = Frame & { u: number; k: number; tall: number; r: number; age: number; gap: number; tilt: Pt }

export const frameAt = (u: number): Frame => {
  const [a, b] = [trail(Math.max(0, u - 0.05)), trail(Math.min(TRAIL_END - 0.001, u + 0.05))]
  const len = Math.hypot(b[0] - a[0], b[2] - a[2])
  const fwd: Pt = [(b[0] - a[0]) / len, (b[2] - a[2]) / len]
  return { c: trail(u), fwd, right: [fwd[1], -fwd[0]] }
}

/** Pontos da trilha a cada step(z, k) metros de chão, de u0 até a distância zMax. */
const walk = (step: (z: number, k: number) => number, zMax = Infinity) => {
  const us = [0]
  let [run, last] = [0, trail(0)]
  for (let u = 0.004; u <= TRAIL_END; u += 0.004) {
    const c = trail(u)
    run += Math.hypot(c[0] - last[0], c[2] - last[2])
    last = c
    if (c[2] > zMax) break
    if (run < step(c[2], us.length)) continue
    us.push(u)
    run = 0
  }
  return us
}

// No pé, portal encostado em portal; no alto do monte, trechos cerrados separados por clareiras onde só há degraus.
const NEAR_Z = 27
const CLEARINGS = [38, 42, 47]
const spacing = (z: number, k: number) => {
  if (z < 17) return 0.66
  // O vão cresce aos poucos até a primeira curva: o olho sai do túnel sem salto e cada kasagi se separa do seguinte.
  if (z < 50) return 0.66 + (z - 17) * 0.062
  return CLEARINGS.includes(k) ? 5.8 : 1.9 + noise(k + 320) * 1.1
}
const swell = (z: number) => Math.max(0, Math.min((z - 21) / 19, (62 - z) / 22, 1))
export const GATES: Gate[] = walk(spacing).map((u, k, all) => {
  const frame = frameAt(u)
  const near = frame.c[2] < NEAR_Z
  const next = trail(all[k + 1] ?? u)
  return {
    ...frame, u, k,
    // Na dobra os portais crescem um pouco a cada passo, e por isso nenhum tapa o topo do seguinte.
    tall: 3.9 + 0.6 * swell(frame.c[2]) + (noise(k + 20) - 0.5) * (near ? 0.1 : 0.1 + 0.5 * Math.min(1, (frame.c[2] - NEAR_Z) / 26)),
    r: near ? 0.146 + noise(k + 25) * 0.022 : 0.17 + noise(k + 25) * 0.04,
    age: k ? Math.min(2, Math.floor(noise(k + 60) * 3)) : 1,
    // Nenhum pilar está bem a prumo; o portal da frente, sim.
    tilt: k && near ? [noise(k + 80) - 0.5, noise(k + 90) - 0.5] : [0, 0],
    gap: Math.hypot(next[0] - frame.c[0], next[2] - frame.c[2]),
  }
})
export const TUNNEL = GATES.filter((g) => g.c[2] < NEAR_Z)
export const CLIMB = GATES.filter((g) => g.c[2] >= NEAR_Z)
/** Bordas dos degraus, no túnel e na subida. */
export const STEPS = walk(() => 0.62, NEAR_Z + 6).map(frameAt)
export const FAR_STEPS = walk((z) => 0.55 + Math.max(0, z - 40) * 0.012).filter((u) => trail(u)[2] > NEAR_Z).map((u) => ({ ...frameAt(u), u }))

export const HALF = 1.45
export const spot = ({ c, right, fwd }: Frame, a: number, h: number, d = 0): P3 => [c[0] + right[0] * a + fwd[0] * d, c[1] + h, c[2] + right[1] * a + fwd[1] * d]
export const at = (g: Frame, a: number, h: number, d = 0) => p3(spot(g, a, h, d))
export const samples = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
export const line = (p: Pt[]) => `M${p.map(pt).join('L')}`

/** Pele de um pilar: t de 0 (limbo esquerdo) a 1 (direito) pelo lado de quem olha, e a altura. Os pilares fecham para o alto. */
export type Skin = (t: number, h: number) => Pt
export const lean = (g: Gate, side: number, h: number) => side * (HALF - (0.09 * h) / g.tall) + (g.tilt[side < 0 ? 0 : 1] * 0.09 * h) / g.tall
export const skin = (g: Gate, side: number, r = g.r): Skin => (t, h) =>
  at(g, lean(g, side, h) - Math.cos(Math.PI * t) * r, h, -Math.sin(Math.PI * t) * r)
export const drum = (f: Skin, h0: number, h1: number, t0 = 0, t1 = 1, n = 8) =>
  poly([...samples(n, t0, t1).map((t) => f(t, h1)), ...samples(n, t1, t0).map((t) => f(t, h0))])

/** Sori: quanto as travessas de cima levantam nas pontas. */
export const bow = (a: number) => 0.2 * (Math.abs(a) / 2.05) ** 2.2
export type Beam = { half: number; h0: number; h1: number; d: number; curve: number }
export const beams = (g: Gate): Record<'nuki' | 'shimaki' | 'kasagi' | 'roof', Beam> => ({
  nuki: { half: 1.74, h0: g.tall - 0.86, h1: g.tall - 0.64, d: 0.065, curve: 0 },
  shimaki: { half: 1.98, h0: g.tall - 0.3, h1: g.tall - 0.12, d: 0.14, curve: 1 },
  kasagi: { half: 2.06, h0: g.tall - 0.13, h1: g.tall + 0.04, d: 0.19, curve: 1 },
  // De longe a capa afina, senão o preto come o vermelho do kasagi de trás.
  roof: { half: 2.11, h0: g.tall + 0.03, h1: g.tall + (g.c[2] > 19 ? 0.085 : 0.12), d: 0.23, curve: 1 },
})
/** Face da frente de uma travessa, de a0 a a1 (no padrão, inteira) e entre as frações v0 e v1 da altura. */
export const front = (g: Gate, b: Beam, a0 = -b.half, a1 = b.half, v0 = 0, v1 = 1) => {
  const edge = (v: number) => samples(b.curve ? 12 : 2, a0, a1).map((a) => at(g, a * (1 + 0.02 * v * b.curve), b.h0 + (b.h1 - b.h0) * v + bow(a) * b.curve, -b.d))
  return poly([...edge(v0), ...edge(v1).reverse()])
}
/** Face de baixo, à vista porque o olho fica mais baixo que ela, e o topo cortado da ponta esquerda. */
export const under = (g: Gate, b: Beam) => {
  const edge = (d: number) => samples(b.curve ? 12 : 2, -b.half, b.half).map((a) => at(g, a, b.h0 + bow(a) * b.curve, d))
  return poly([...edge(-b.d), ...edge(b.d).reverse()])
}
export const cut = (g: Gate, b: Beam) => {
  const p = (v: number, d: number) => at(g, -b.half * (1 + 0.02 * v * b.curve), b.h0 + (b.h1 - b.h0) * v + bow(b.half) * b.curve, d)
  return poly([p(0, -b.d), p(0, b.d), p(1, b.d), p(1, -b.d)])
}
/** O t da pele onde o portal seguinte mais próximo começa a encobrir este pilar: 1 se nada o cobre. */
export const shown = (g: Gate, side: number, r = g.r) => {
  const near = GATES[g.k - 1]
  const f = skin(g, side, r)
  return (h: number) => {
    const [[x0, y], [x1]] = [f(0, h), f(1, h)]
    const cover = skin(near, side, near.r + r - g.r)(0, (at(near, side * HALF, 0)[1] - y) / px(near.c[2]))[0]
    return Math.acos(Math.max(-1, Math.min(1, 1 - (2 * (cover - x0)) / (x1 - x0)))) / Math.PI
  }
}
/** Manta de neve sobre uma travessa: base na aresta de cima e lombo irregular, mais fino nas pontas. */
export const snowOn = (g: Gate, b: Beam, thick: number, seed: number, a0 = -b.half, a1 = b.half) => {
  const n = b.curve ? 16 : 10
  const top = (a: number, up: number) => at(g, a * (1 + 0.02 * b.curve), b.h1 + bow(a) * b.curve + up, -b.d)
  const as = samples(n, a0, a1)
  return poly([...as.map((a) => top(a, -0.012 - noise(seed + a * 9) * 0.03)), ...as.map((a, i) => top(a, thick * Math.sin(Math.PI * Math.min(0.5, 0.12 + Math.min(i, n - i) * 0.2)) * (0.8 + noise(seed + i * 3) * 0.35))).reverse()])
}

// Vermelhão por idade: recém-pintado, de alguns anos, e desbotado pelo sol até um salmão poeirento.
export const paint = (g: Gate, s: Season) => mix(PALETTE.vermilion[s], ['#F0401C', '#D8663C', '#C67A58'][g.age], [0.25, 0.24, 0.42][g.age])

/** Caminhos acumulados por nome (um por cor), para centenas de peças saírem em poucos elementos. */
export function sink() {
  const parts: Record<string, string[]> = {}
  return {
    put: (key: string, ...d: string[]) => {
      (parts[key] ??= []).push(...d)
    },
    d: (key: string) => parts[key]?.join('') ?? '',
  }
}
export type Sink = ReturnType<typeof sink>
export const times = (n: number, fn: (i: number) => void) => Array.from({ length: n }, (_, i) => fn(i))
