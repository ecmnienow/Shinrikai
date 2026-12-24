import { clamp, dot, minus, unit, type V3 } from '../nure/kin'
import { lift, nearness, project, type Mat } from './space'
import type { Relief } from './volume'
import { BONES, DIGITS, DIGIT_R, type Bone, type Frame, type Side } from './skeleton'

/*
 * Pele: cada ponto do contorno ganha profundidade e o peso dos ossos mais próximos; ao posar, vai para onde eles o levam e
 * é projetado na tela.
 */
/** Contornos no espaço: p tem x, y e z de cada ponto; on, se é quina; ends, onde cada contorno termina. */
export type Outline = { p: Float64Array; on: Uint8Array; ends: number[] }
export const parse = (d: string) => {
  const marks = [...d.matchAll(/([MmLQ])(-?[\d.]+) (-?[\d.]+)/g)]
  return {
    xy: marks.map((m): [number, number] => [Number(m[2]), Number(m[3])]),
    on: Uint8Array.from(marks, (m) => (m[1] === 'M' || m[1] === 'L' ? 1 : 0)),
    ends: marks.flatMap((m, i) => (i > 0 && m[1].toLowerCase() === 'm' ? [i] : [])).concat(marks.length),
  }
}

/**
 * Os contornos são escritos em vinte avos de unidade, inteiros, dentro de um grupo com scale(1/GRAIN): a cada quadro são
 * milhares de pontos, e número com casas decimais custa caro para escrever e para o navegador ler.
 */
export const GRAIN = 20
const grain = (n: number) => Math.round(n * GRAIN)
/** O caminho do contorno projetado: L nas quinas e curva pelos meios no resto. */
export function outline({ p, on, ends }: Outline, from = 0, to = ends.length) {
  let d = ''
  for (let l = from; l < to; l++) {
    const [a, b] = [l ? ends[l - 1] : 0, ends[l]]
    const n = b - a
    const xs = new Array<number>(n)
    const ys = new Array<number>(n)
    for (let i = 0; i < n; i++) {
      const k = nearness(p[(a + i) * 3 + 2])
      xs[i] = 340 + (p[(a + i) * 3] - 340) * k
      ys[i] = 330 + (p[(a + i) * 3 + 1] - 330) * k
    }
    d += on[a] ? `M${grain(xs[0])} ${grain(ys[0])}` : `M${grain((xs[n - 1] + xs[0]) / 2)} ${grain((ys[n - 1] + ys[0]) / 2)}`
    for (let i = on[a] ? 1 : 0; i < n; i++) {
      const j = (i + 1) % n
      if (on[a + i]) d += `L${grain(xs[i])} ${grain(ys[i])}`
      else if (on[a + j]) d += `Q${grain(xs[i])} ${grain(ys[i])} ${grain(xs[j])} ${grain(ys[j])}`
      else d += `Q${grain(xs[i])} ${grain(ys[i])} ${grain((xs[i] + xs[j]) / 2)} ${grain((ys[i] + ys[j]) / 2)}`
    }
    d += 'Z'
  }
  return d
}
/** Só a beirada, em linha aberta, nos pontos marcados em keep: sem ela, o fio de luz riscaria o corte entre duas partes. */
export function rim({ p, ends }: Outline, keep: Uint8Array) {
  let d = ''
  ends.forEach((end, l) => {
    const start = l ? ends[l - 1] : 0
    const n = end - start
    for (let k = 0; k <= n; k++) {
      const i = start + (k % n)
      if (!keep[i]) continue
      const joined = k > 0 && keep[start + k - 1]
      const [x, y] = project([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]])
      d += `${joined ? 'L' : 'M'}${grain(x)} ${grain(y)}`
    }
  })
  return d
}
/** Linhas abertas: cada uma começa e termina em quina. */
export function strands({ p, on, ends }: Outline, from = 0, to = ends.length) {
  let d = ''
  for (let l = from; l < to; l++) {
    const at = (i: number) => project([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]])
    const [start, end] = [l ? ends[l - 1] : 0, ends[l]]
    const [x, y] = at(start)
    d += `M${grain(x)} ${grain(y)}`
    for (let i = start + 1; i < end; i++) {
      const [nx, ny] = at(i)
      if (on[i]) d += `L${grain(nx)} ${grain(ny)}`
      else {
        const [ex, ey] = at(i + 1)
        d += on[i + 1] ? `Q${grain(nx)} ${grain(ny)} ${grain(ex)} ${grain(ey)}` : `Q${grain(nx)} ${grain(ny)} ${grain((nx + ex) / 2)} ${grain((ny + ey) / 2)}`
        if (on[i + 1]) i++
      }
    }
  }
  return d
}
/** Para onde um contorno está virado: a soma das áreas, com o sentido do desenho dando o lado de fora. */
export function facing({ p, ends }: Outline, l: number): V3 {
  const [a, b] = [l ? ends[l - 1] : 0, ends[l]]
  let [x, y, z] = [0, 0, 0]
  for (let i = a, j = b - 1; i < b; j = i++) {
    const [ax, ay, az, bx, by, bz] = [p[j * 3], p[j * 3 + 1], p[j * 3 + 2], p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]
    x += ay * bz - az * by
    y += az * bx - ax * bz
    z += ax * by - ay * bx
  }
  return unit([x, y, z])
}

/** Quantos ossos seguram cada ponto. */
export const KEPT = 3
export type Skin = Outline & { rest: Float64Array; bone: Uint16Array; weight: Float64Array; rig: (f: Frame) => Mat[] }
export type Limb = { from: V3; to: V3; r: number; depth: number; of: (f: Frame) => Mat }
export const limb = (b: Bone): Limb => ({ ...BONES[b], of: (f) => f[b] })
/** As duas falanges de cada dedo de uma mão. */
export const digits = (s: Side): Limb[] => DIGITS[s].flatMap(({ base, knot, tip }, i) => [
  { from: base, to: knot, r: DIGIT_R, depth: 7, of: (f: Frame) => f.digits[s][i][0] },
  { from: knot, to: tip, r: DIGIT_R - 2, depth: 5, of: (f: Frame) => f.digits[s][i][1] },
])

/** Prende um desenho aos ossos; sharp alto deixa a dobra na junta mais seca, e relief dá a profundidade no lugar da dos ossos. */
export function skinned(d: string, limbs: Limb[], sharp = 4, relief: Relief = (_x, _y, z) => z): Skin {
  const { xy, on, ends } = parse(d)
  const rest = new Float64Array(xy.length * 3)
  const bone = new Uint16Array(xy.length * KEPT)
  const weight = new Float64Array(xy.length * KEPT)
  xy.forEach(([x, y], i) => {
    const near = limbs.map((l, b) => {
      const p = lift(x, y, (l.from[2] + l.to[2]) / 2)
      const axis = minus(l.to, l.from)
      const flat: V3 = [axis[0], axis[1], 0]
      const t = clamp(dot([p[0] - l.from[0], p[1] - l.from[1], 0], flat) / (dot(flat, flat) || 1))
      const away = Math.hypot(p[0] - l.from[0] - axis[0] * t, p[1] - l.from[1] - axis[1] * t)
      return { b, w: 1 / (away + 2) ** sharp, z: l.from[2] + axis[2] * t + l.depth * Math.sqrt(1 - Math.min(1, away / l.r) ** 2) }
    }).sort((a, b) => b.w - a.w).slice(0, KEPT)
    const sum = near.reduce((s, n) => s + n.w, 0)
    rest.set(lift(x, y, relief(x, y, near.reduce((s, n) => s + (n.w / sum) * n.z, 0))), i * 3)
    near.forEach((n, k) => {
      bone[i * KEPT + k] = n.b
      weight[i * KEPT + k] = n.w / sum
    })
  })
  return { p: rest.slice(), on, ends, rest, bone, weight, rig: (f) => limbs.map((l) => l.of(f)) }
}
/** Matriz que leva o primeiro ponto de uma pele à pose: para prender nela, sem folga, o que nasce ali. */
export function grip({ bone, weight, rig }: Skin, f: Frame): Mat {
  const mats = rig(f)
  return mats[0].map((_, c) => [0, 1, 2].reduce((sum, k) => sum + weight[k] * mats[bone[k]][c], 0))
}
/** Leva a pele à pose. */
export function flex(s: Skin, f: Frame) {
  const mats = s.rig(f)
  const { p, rest, bone, weight } = s
  for (let i = 0; i < rest.length; i += 3) {
    let [x, y, z] = [0, 0, 0]
    const [rx, ry, rz] = [rest[i], rest[i + 1], rest[i + 2]]
    for (let k = i; k < i + KEPT; k++) {
      const w = weight[k]
      if (!w) break
      const m = mats[bone[k]]
      x += w * (m[0] * rx + m[1] * ry + m[2] * rz + m[3])
      y += w * (m[4] * rx + m[5] * ry + m[6] * rz + m[7])
      z += w * (m[8] * rx + m[9] * ry + m[10] * rz + m[11])
    }
    p[i] = x
    p[i + 1] = y
    p[i + 2] = z
  }
  return s
}
