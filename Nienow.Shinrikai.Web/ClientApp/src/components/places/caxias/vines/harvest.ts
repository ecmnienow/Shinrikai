import type { Pt } from '../../../battle/art'
import { at, Batch, dab, disc, fill, line, poly, rng, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, g3, px } from '../layout'
import { heap } from './grapes'
import { leaf, type Blade } from './leaf'

/** O serviço de cada estação: o cesto, as caixas e a escada da vindima; os feixes de sarmento e a tesoura da poda. */
type Url = (n: string) => string
/** Referencial de um objeto no chão: a ao comprido, b para o fundo e c para cima, em metros, girado em yaw. */
const frame = (x: number, z: number, yaw: number) => ([a, b, c]: [number, number, number]): Pt => g3(x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw), c)

/** Caixa de ripas: a frente e o lado do sol, com as frestas, o veio, os pregos e o que ela leva dentro. */
const crate = (r: Rng, x: number, z: number, yaw: number, c0: number, inside: 'grape' | 'none', url: Url): Ink[] => {
  const [f, k, L, D, T] = [frame(x, z, yaw), px(z), 0.31, 0.21, 0.27]
  const face = (p: (u: number) => [number, number]) => (u: number, v: number) => { const [a, b] = p(u); return f([a, b, c0 + v * T]) }
  const [front, side] = [face((u) => [-L + u * 2 * L, -D]), face((u) => [-L, D - u * 2 * D])]
  const quad = (on: typeof front, u0: number, u1: number, v0: number, v1: number) => poly([on(u0, v0), on(u1, v0), on(u1, v1), on(u0, v1)])
  const slats = (on: typeof front, light: string, dark: string): Ink[] => {
    const [grain, nails] = [new Batch(), [] as string[]]
    const boards = [[0.02, 0.31], [0.36, 0.64], [0.69, 0.99]].flatMap(([v0, v1], i) => {
      for (let j = 0; j < 7; j++) {
        const [u, v] = [r(0.04, 0.7), r(v0 + 0.03, v1 - 0.03)]
        grain.add(j % 3 ? dark : tint(light, '#FFF2D2', 0.5), line([on(u, v), on(u + r(0.1, 0.28), v + r(-0.015, 0.015))]))
      }
      nails.push(...[0.045, 0.955].map((u) => disc(on(u, (v0 + v1) / 2), k * 0.006)))
      return [
        fill(quad(on, 0, 1, v0, v1), tint(light, dark, 0.12 + i * 0.06 + r(-0.06, 0.12))),
        stroke(line([on(0, v1), on(1, v1)]), tint(light, '#FFF2D2', 0.6), k * 0.008, 0.8), stroke(line([on(0, v0), on(1, v0)]), '#2C1C10', k * 0.009, 0.7),
      ]
    })
    return [
      fill(quad(on, 0, 1, 0, 1), '#1E140C'), ...boards, ...grain.strokes(0.7, 0.6), fill(quad(on, 0, 0.09, 0, 1) + quad(on, 0.91, 1, 0, 1), tint(light, dark, 0.3), 0.65),
      fill(nails.join(''), '#3A3634'),
    ]
  }
  const lip = poly([f([-L, D, c0 + T]), f([L, D, c0 + T]), f([L, -D, c0 + T]), f([-L, -D, c0 + T])])
  const mound = heap(r, 70, k * 0.037, (u, v) => {
    const [a, b] = [u * 2 - 1, v * 2 - 1]
    return { p: f([a * L * 0.93, b * D * 0.99, c0 + T + 0.1 * (1 - a * a) * (1 - b * b) - 0.005]), lit: 0.46 - a * 0.3 - b * 0.14 }
  }, url)
  return [
    ...(c0 ? [] : [fill(smooth([
      f([-L - 0.02, -D - 0.02, 0]), f([L, -D - 0.02, 0]), f([L + 0.3, D, 0]), f([L + 0.2, D + 0.3, 0]), f([-L, D, 0]),
    ], true), '#0E2014', 0.42)]),
    fill(lip, '#2A1C12'), stroke(lip, '#B98F5C', k * 0.022), ...(inside === 'grape' ? mound : []), ...slats(side, '#DDB67E', '#A07646'),
    ...slats(front, '#B98C58', '#74502E'),
  ]
}
/** Escada baixa de abrir, de quatro degraus, que alcança o arame. */
const ladder = (x: number, z: number, yaw: number): Ink[] => {
  const [f, k, H] = [frame(x, z, yaw), px(z), 1.18]
  const rail = (a0: number, b0: number, a1: number, dark: string, light: string) => {
    const d = line([f([a0, b0, 0]), f([a1, 0, H])])
    return [stroke(d, dark, k * 0.055), stroke(line([f([a0 - 0.012, b0, 0.01]), f([a1 - 0.012, 0, H])]), light, k * 0.022)]
  }
  const step = (t: number, tone: number): Ink[] => {
    const [a, b, c] = [0.27 - t * 0.07, -0.3 * (1 - t), t * H]
    const board = (c0: number, b0: number) => [f([-a, b0, c0]), f([a, b0, c0])]
    const [[p, q], [m, n]] = [board(c, b - 0.05), board(c, b + 0.07)]
    return [
      fill(poly([p, q, [q[0], q[1] + k * 0.035], [p[0], p[1] + k * 0.035]]), '#6E4F32'), fill(poly([p, q, n, m]), tint('#D8B988', '#8A6A48', tone)),
      stroke(line([p, q]), '#F0DDB4', 0.7, 0.8),
    ]
  }
  return [
    fill(poly([f([-0.27, -0.3, 0]), f([0.27, -0.3, 0]), f([0.95, 0.6, 0]), f([0.3, 0.62, 0])]), '#0E2014', 0.32), ...rail(-0.25, 0.36, -0.17, '#2E2016', '#5E4630'),
    ...rail(0.25, 0.36, 0.17, '#2E2016', '#5E4630'),
    stroke(line([f([-0.24, 0.17, 0.5]), f([-0.24, -0.17, 0.5])]) + line([f([0.24, 0.17, 0.5]), f([0.24, -0.17, 0.5])]), '#8E8A80', k * 0.012),
    ...rail(-0.28, -0.32, -0.19, '#4E3722', '#D9B985'), ...rail(0.28, -0.32, 0.19, '#3E2B1B', '#A98558'),
    ...[0.2, 0.42, 0.64, 0.86, 1].flatMap((t, i) => step(t, 0.1 + i * 0.05)),
  ]
}
/** A vindima parada para o mate: as caixas cheias, uma vazia de boca para cima e a escada. */
export const vintage = (r: Rng, url: Url): Ink[] => [
  ...ladder(4.5, 12.6, 0.4), ...crate(r, 3.62, 11.9, 0.34, 0, 'grape', url), ...crate(r, 4.12, 11.2, 0.16, 0, 'none', url),
  ...crate(r, 4.1, 11.22, 0.3, 0.275, 'grape', url),
]

/** Feixe de sarmentos: varas de topo cortado, apertadas por dois amarrios de vime. */
const bundle = (r: Rng, [x0, z0]: Pt, [x1, z1]: Pt, R: number): Ink[] => {
  const [k, len] = [px((z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0)]
  const [nx, nz] = [(z1 - z0) / len, -(x1 - x0) / len]
  const sticks = Array.from({ length: 46 }, () => ({ g: r(6.28), d: r() ** 0.5, s: r(-0.1, 0.05), e: r(-0.14, 0.12), bow: r(-0.03, 0.03) })).sort((a, b) => Math.sin(a.g) * a.d - Math.sin(b.g) * b.d)
  const on = ({ g, d, s, e, bow }: (typeof sticks)[0], t: number): Pt => {
    const q = s + (1 + e - s) * t
    const m = R * d * (0.74 + 0.7 * (t - 0.5) ** 2)
    return g3(x0 + (x1 - x0) * q + nx * (Math.cos(g) * m + bow), z0 + (z1 - z0) * q + nz * (Math.cos(g) * m + bow), R * 0.8 + Math.sin(g) * m)
  }
  // Em quatro camadas, cada uma com o contorno escuro das varas por baixo, para o feixe não virar uma tábua.
  const [layers, gaps, cuts, rime] = [[0, 1, 2, 3].map(() => new Batch()), ['', '', '', ''], new Batch(), [] as string[]]
  const ties = [0.27, 0.7].map((t) => {
    const ring = [-1, -0.7, 0, 0.7, 1].map((g) => on({ g: g * 1.75 + 1.57, d: 1.14, s: 0, e: 0, bow: 0 }, t))
    return { ring, knot: ring[2] }
  })
  sticks.forEach((v, i) => {
    const lit = Math.sin(v.g) * v.d * 0.5 + 0.5 + r(-0.2, 0.2)
    const [rod, n] = [smooth([0, 0.3, 0.65, 1].map((t) => on(v, t))), Math.floor((i / sticks.length) * 4)]
    gaps[n] += rod
    layers[n].add(lit > 0.78 ? '#CF9A6A' : lit > 0.55 ? '#A36E47' : lit > 0.3 ? '#7C5238' : '#543626', rod)
    cuts.add('#5A3A26', disc(on(v, 0), k * 0.017))
    cuts.add('#E9D2A4', disc(on(v, 0), k * 0.011))
    if (Math.sin(v.g) * v.d > 0.5) for (let t = r(0.34, 0.5); t < 0.64; t += r(0.02, 0.05)) rime.push(`M${at(on(v, t))}h.1`)
  })
  return [
    fill(smooth([g3(x0 - 0.12, z0), g3(x0 + 0.08, z0 - 0.2), g3((x0 + x1) / 2 + 0.3, (z0 + z1) / 2 - 0.12), g3(x1 + 0.36, z1 - 0.02), g3(x1 + 0.2, z1 + 0.24)], true), '#26321F', 0.5),
    fill(poly([...[0, 0.5, 1].map((t) => on({ g: 1.57, d: 0.6, s: 0, e: 0, bow: 0 }, t * 0.9 + 0.05)),
      ...[0.95, 0.5, 0.05].map((t) => on({ g: -1.57, d: 0.8, s: 0, e: 0, bow: 0 }, t))]), '#2C1B13'),
    ...layers.flatMap((rods, n) => [stroke(gaps[n], '#2A1810', k * 0.03), ...rods.strokes(k * 0.017)]), ...cuts.fills(), stroke(rime.join(''), FROST[0], k * 0.013, 0.85),
    ...ties.flatMap(({ ring, knot: [a, b] }) => [
      ...[-1, 0, 1].flatMap((n) => [stroke(smooth(ring.map(([p, q]) => [p + n * k * 0.022, q])), '#5E3C16', k * 0.028), stroke(smooth(ring.map(([p, q]) => [p + n * k * 0.022 - 0.4, q - 0.4])), '#CFA046', k * 0.013)]),
      stroke(`M${at([a, b])}q${at([k * 0.05, -k * 0.09])} ${at([k * 0.12, -k * 0.05])}M${at([a, b])}q${at([-k * 0.06, -k * 0.08])} ${at([-k * 0.1, -k * 0.02])}`, '#B98836', k * 0.013),
      fill(disc([a, b], k * 0.018), '#8A5A22'),
    ]),
  ]
}
/** Tesoura de poda aberta: a lâmina curva, o gancho, a mola e os cabos. */
const shears = ([x, y]: Pt, z: number): Ink[] => [
  fill(disc([x + z * 0.1, y + z * 0.1], z, z * 0.22), '#1E1610', 0.4),
  stroke(`M${at([x, y])}C${at([x + z * 0.4, y - z * 0.1])} ${at([x + z * 0.8, y - z * 0.02])} ${at([x + z * 1.15, y + z * 0.22])}`, '#5A1E18', z * 0.2),
  stroke(`M${at([x, y])}C${at([x + z * 0.4, y - z * 0.26])} ${at([x + z * 0.9, y - z * 0.34])} ${at([x + z * 1.2, y - z * 0.2])}`, '#8E2C22', z * 0.2),
  stroke(`M${at([x + z * 0.1, y - z * 0.12])}C${at([x + z * 0.5, y - z * 0.33])} ${at([x + z * 0.9, y - z * 0.38])} ${at([x + z * 1.16, y - z * 0.26])}`, '#E08A72', z * 0.05),
  stroke(`M${at([x + z * 0.36, y - z * 0.14])}l${[0, 1, 2, 3].map((i) => at([z * 0.05, i % 2 ? z * 0.12 : -z * 0.02])).join(' ')}`, '#8E9294', z * 0.05),
  fill(`M${at([x, y - z * 0.08])}Q${at([x - z * 0.5, y - z * 0.42])} ${at([x - z * 0.86, y - z * 0.16])}Q${at([x - z * 0.4, y - z * 0.1])} ${at([x + z * 0.04, y + z * 0.1])}Z`, '#C9D1D4'),
  stroke(`M${at([x, y + z * 0.04])}Q${at([x - z * 0.44, y + z * 0.26])} ${at([x - z * 0.74, y + z * 0.04])}`, '#7C8588', z * 0.11),
  fill(disc([x, y], z * 0.12), '#4A4E50'), fill(disc([x - z * 0.03, y - z * 0.03], z * 0.05), '#DDE3E5'),
]
/** A poda: os feixes no chão e a tesoura com o molho de vime em cima de uma caixa virada. */
export const pruning = (r: Rng, url: Url): Ink[] => {
  const [k, board] = [px(11.4), frame(4.05, 11.4, 0.24)]
  const [x, y] = board([0.02, 0, 0.27])
  const osier = Array.from({ length: 12 }, (_, i) => `M${at([x - k * 0.26, y - 5 + i * 0.7])}q${at([k * 0.14, r(-3, 2)])} ${at([k * 0.34, r(-5, 5)])}`)
  return [
    ...bundle(r, [5.35, 12.4], [6.6, 13.1], 0.17), ...bundle(r, [2.75, 11.6], [3.75, 12.7], 0.16), ...crate(r, 4.05, 11.4, 0.24, 0, 'none', url),
    fill(poly([board([-0.32, 0.22, 0.275]), board([0.32, 0.22, 0.275]), board([0.32, -0.22, 0.275]), board([-0.32, -0.22, 0.275])]), '#C49A66'),
    stroke([-0.07, 0.08].map((b) => line([board([-0.32, b, 0.275]), board([0.32, b, 0.275])])).join(''), '#4E3520', 1.4),
    stroke(osier.join(''), '#7A5320', 1.8), stroke(osier.slice(0, 9).join(''), '#D9A648', 0.9), ...shears([x + k * 0.08, y - 1], k * 0.15),
  ]
}

/** Cesto de vime ao pé do parreiral: uva no verão, pinhão no outono. */
export const basket = ([x, y]: Pt, z: number, s: 1 | 2, url: Url): Ink[] => {
  const r = rng(62)
  const bow = (d: number) => `M${at([x - z * (0.86 + d), y - z * 0.95])}C${at([x - z * (0.7 + d), y - z * (2.3 + d)])} ${at([x + z * (0.7 + d), y - z * (2.3 + d)])} ${at([x + z * (0.86 + d), y - z * 0.95])}`
  const [weave, wrap] = [new Batch(), new Batch()]
  for (let i = 0; i < 10; i++) for (let j = 0; j < 18; j++) {
    const [t, u] = [i / 10, (j + (i % 2) * 0.5) / 18 - 0.5]
    const lit = 0.72 - u * 1.1 - t * 0.2 + r(-0.16, 0.16)
    weave.add(lit > 0.85 ? '#EBC68C' : lit > 0.6 ? '#CB9A5C' : lit > 0.35 ? '#93653A' : '#5E3C22',
      dab(x + u * 2 * z * (1 - 0.34 * t), y - z * (0.9 - t * 0.9) + (0.25 - u * u) * z * 0.34, z * 0.135, z * 0.056, u * 0.3))
  }
  // Trança da boca e o vime que enrola na alça.
  for (let j = 0; j < 26; j++) {
    const u = j / 25 - 0.5
    weave.add(j % 2 ? '#F0CF98' : '#7A5230', dab(x + u * 2.06 * z, y - z * 0.97 + (0.25 - u * u) * z * 0.36, z * 0.13, z * 0.07, 0.6 + u * 0.4))
  }
  for (let j = 0; j < 30; j++) {
    const g = (j / 29) * 3.14
    wrap.add(j % 2 ? '#E8C48A' : '#6E4826', `M${at([x - Math.cos(g) * z * 0.82 - z * 0.05, y - z * 0.98 - Math.sin(g) * z * 1.02])}l${at([z * 0.1, z * 0.07])}`)
  }
  const ribs = Array.from({ length: 11 }, (_, j) => { const u = j / 10 - 0.5; return line([
    [x + u * 1.94 * z, y - z * 0.86 + (0.25 - u * u) * z * 0.34], [x + u * 1.34 * z, y + (0.25 - u * u) * z * 0.3],
  ]) }).join('')
  const spot = (u: number, v: number): { p: Pt; lit: number } => {
    const [a, d] = [u * 6.28, v ** 0.5]
    return { p: [x + Math.cos(a) * d * z * 0.92, y - z * 1.02 + Math.sin(a) * d * z * 0.2 - (1 - d * d) * z * 0.3], lit: 0.6 - Math.cos(a) * d * 0.4 }
  }
  const nuts = Array.from({ length: 110 }, () => ({ ...spot(r(), r()), a: r(-1.2, 1.2) })).sort((a, b) => a.p[1] - b.p[1])
  const trim: [number, number, number, number][] = [[-0.6, -1.18, 0.3, -0.5], [0.5, -1.2, 0.26, 0.7], [0.1, -1.36, 0.22, 0.1]]
  return [
    fill(disc([x + z * 0.5, y], z * 1.4, z * 0.18), '#16301A', 0.4), fill(disc([x + z * 0.1, y + z * 0.04], z * 0.8, z * 0.13), '#0E2014', 0.45),
    stroke(bow(0), '#5E3D22', z * 0.16), stroke(bow(-0.02), '#C99A5C', z * 0.08), ...wrap.strokes(z * 0.05),
    fill(`M${at([x - z, y - z])}Q${at([x - z * 0.86, y - z * 0.1])} ${at([x - z * 0.66, y])}Q${at([x, y + z * 0.16])} ${at([x + z * 0.66, y])}Q${at([x + z * 0.86, y - z * 0.1])} ${at([x + z, y - z])}Z`, url('cx-vines-wicker')),
    stroke(ribs, '#4A2E1A', z * 0.05, 0.6),
    ...(s === 1 ? heap(r, 84, z * 0.1, spot, url) : nuts.flatMap(({ p: [u, v], lit, a }) => [
      fill(dab(u + 0.6, v + 0.7, z * 0.3, z * 0.12, a), '#2E120A'), fill(dab(u, v, z * 0.28, z * 0.1, a), tint('#5A2414', '#C8743A', lit)),
      fill(dab(u - z * 0.02, v - z * 0.025, z * 0.15, z * 0.03, a), '#F2C08A', lit * 0.8)])),
    ...weave.fills(), ...(s === 1 ? trim.flatMap(([u, v, q, a]) => leaf(r, { x: x + u * z, y: y + v * z, z: q * z, a, l: 0.8 } as Blade, 0.7, 1)) : []),
  ]
}
