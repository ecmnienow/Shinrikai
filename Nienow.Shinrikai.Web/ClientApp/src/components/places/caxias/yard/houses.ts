import { num, type Pt } from '../../../battle/art'
import { endOf, frontOf, roofPoint } from '../built'
import { at, Batch, dab, disc, fill, lerp, line, pick, poly, puff, rng, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { chimneyTop, FROST, housePoint, HOUSES, p3, px, type House, type P3, type Season } from '../layout'
import { gutter, lambrequin, planter, ridgeCaps, run } from './trim'

/** Acabamento das casas da Rua Grande. Só o que aparece por cima da sebe e do parreiral ganha detalhe. */
const [PAINT, SHADED]: [string, string][] = [['#A8977C', '#EFE4CB'], ['#77706C', '#C6C1B8']]

/** Grimpas e folhas que o vento deixou no telhado, mais juntas perto do beiral. */
const litter = (r: Rng, h: House, s: Season): Ink[] => {
  const [needles, leaves] = [new Batch(), new Batch()]
  for (let i = 0; i < [16, 12, 30, 10][s]; i++) {
    const [x, y] = p3(roofPoint(h, r(0.03, 0.95), 0.93 - r() ** 1.6 * 0.75))
    const a = r(-0.5, 0.9)
    needles.add(pick(r, ['#7A4A2A', '#9A6A3A', '#5E3A26']), `M${at([x, y])}l${at([Math.cos(a) * 6, Math.sin(a) * 6])}m${at([-4, -1])}l1.6 2.4m1-1.400l1.4 2`)
  }
  if (s === 2) for (let i = 0; i < 70; i++) leaves.add(
    pick(r, ['#D8742A', '#EDB23C', '#A8442A', '#C98A34']), dab(...p3(roofPoint(h, r(0.02, 0.98), 1 - r() ** 2 * 0.7)), 3, 1.1, r(-0.6, 0.8))
  )
  return [...needles.strokes(0.8, 0.75), ...leaves.fills(0.95)]
}

/** Sombra da araucária do pátio: a faixa do tronco sobe a parede e o telhado, e a copa mancha o alto do pano. */
const pineShade = (r: Rng, h: House): Ink[] => {
  const front = frontOf(h)
  const band = [0.06, 0.09].map((u) => [front(u - 0.01, 0), front(u, 0.9), p3(roofPoint(h, u + 0.03, 1)), p3(roofPoint(h, u + 0.07, 0.66)), p3(roofPoint(h, u + 0.17, 0.26))])
  const spots = Array.from({ length: 46 }, () => {
    const [u, t] = [r(0.1, 0.64), 0.07 + r() ** 1.5 * 0.42]
    return puff(r, ...p3(roofPoint(h, u, t)), px(h.at[1]) * r(0.16, 0.5), px(h.at[1]) * r(0.07, 0.2), 7, 0.45)
  }).join('')
  return [fill(poly([...band[0], ...band[1].reverse()]), '#23161C', 0.34), fill(spots, '#2A141C', 0.26)]
}

/** Coroa da chaminé: a fiada saliente, a sombra dela no tijolo e a fuligem que escorreu. */
const chimneyCap = (h: House): Ink[] => {
  const [[x, y], k] = [chimneyTop(h), px(h.at[1])]
  const w = k * 0.36
  const soot = [-0.8, -0.35, 0.1, 0.55].map((u, i) => poly([[x + u * w, y + 1], [x + (u + 0.3) * w, y + 1], [x + (u + 0.16) * w, y + k * (0.34 + (i % 2) * 0.22)]])).join('')
  return [
    fill(poly([[x - w * 1.16, y - 7.4], [x + w * 1.16, y - 7.4], [x + w * 1.16, y - 4], [x - w * 1.16, y - 4]]), '#8C4F3D'),
    fill(poly([[x + w * 0.4, y - 7.4], [x + w * 1.16, y - 7.4], [x + w * 1.16, y - 4], [x + w * 0.4, y - 4]]), '#5A322B'),
    stroke(line([[x - w * 1.3, y - 4], [x + w * 1.3, y - 4]]) + line([[x - w * 1.1, y - 7.4], [x + w * 0.4, y - 7.4]]), '#E6D6C2', 0.9), fill(soot, '#1B1416', 0.5),
    stroke(line([[x - w, y + 1.6], [x + w, y + 1.6]]), '#1B1312', 1.4, 0.5),
  ]
}

/** Empena: a tabeira na altura do forro, a cantoneira e a floreira da janela do sótão. */
const gableEnd = (r: Rng, h: House, s: Season): Ink[] => {
  const [end, belt] = [endOf(h), h.wall / h.ridge]
  const sill = (v: number): P3 => housePoint(h, h.L / 2 + 0.16, h.D * (0.5 - v), h.ridge * 0.45)
  return [
    fill(poly([end(0, belt - 0.05), end(1, belt - 0.05), end(1, belt - 0.02), end(0, belt - 0.02)]), '#1B1312', 0.35),
    fill(poly([end(0, belt - 0.02), end(1, belt - 0.02), end(1, belt + 0.012), end(0, belt + 0.012)]), '#7C6E66'),
    stroke(line([end(0, belt + 0.012), end(1, belt + 0.012)]), '#B5A596', 0.8),
    stroke(line([end(0, 0), end(0, belt - 0.07)]), '#453834', 3),
    stroke(line([p3(housePoint(h, h.L / 2 - 0.05, h.D / 2, 0)), p3(housePoint(h, h.L / 2 - 0.05, h.D / 2, h.wall - 0.42))]), '#D8C29C', 1.2),
    ...planter(r, run(sill(0.385), sill(0.615)), s, 0.34),
  ]
}

/** Varanda da casa da frente: mão-francesa recortada, réstias, samambaia, lampião e o que mais se pendura na viga. */
const [PORCH, BEAM] = [HOUSES[2], 2.12]
const porchAt = (u: number, y: number, v = 4.2) => p3(housePoint(PORCH, u, v, y))
const braces = (): Ink[] => {
  const posts = [0, 1, 2, 3, 4].map((i) => -PORCH.L / 2 + (i * PORCH.L) / 4)
  const on = (u: number, y: number) => at(porchAt(u, BEAM - y))
  const arms = posts.flatMap((u) => [-1, 1].map((k) => `M${on(u + k * 0.04, 0.52)}Q${on(u + k * 0.06, 0.13)} ${on(u + k * 0.48, 0.04)}`)).join('')
  return [
    stroke(line([porchAt(-3.95, BEAM), porchAt(3.95, BEAM)]), '#4E3D33', 5), stroke(line([porchAt(-3.95, BEAM + 0.03), porchAt(3.95, BEAM + 0.03)]), '#A88C6A', 1.6),
    stroke(arms, '#5E4A3C', 3.6), stroke(arms, '#D9C6A0', 2.2),
    fill(posts.flatMap((u) => [-1, 1].map((k) => disc(porchAt(u + k * 0.15, BEAM - 0.13), 1.7))).join(''), '#D9C6A0'),
    stroke(
      posts.map((u) => line([porchAt(u - 0.09, 1.5), porchAt(u + 0.09, 1.5)]) + line([porchAt(u - 0.09, BEAM - 0.54), porchAt(u + 0.09, BEAM - 0.54)])).join(''),
      '#F0DFBC', 1.5
    ),
  ]
}
/** Réstia de alho: cabeças brancas aos pares numa trança de palha. */
const garlic = (r: Rng, u: number, n: number): Ink[] => {
  const [[x, y], k] = [porchAt(u, BEAM - 0.06), px(28.6)]
  const [head, light, root] = [new Batch(), new Batch(), new Batch()]
  for (let i = 0; i < n; i++) {
    const [hx, hy, z] = [x + (i % 2 ? 1 : -1) * k * 0.055, y + k * (0.16 + i * 0.058), k * r(0.045, 0.056)]
    const p = (a: number, b: number) => at([hx + z * a, hy + z * b])
    head.add(pick(r, ['#D9CDBD', '#C9B8B4', '#E6DCCB']), `M${p(0, -1.5)}Q${p(0.3, -0.7)} ${p(1, 0)}Q${p(0.8, 1)} ${p(0, 1)}Q${p(-0.8, 1)} ${p(-1, 0)}Q${p(-0.3, -0.7)} ${p(0, -1.5)}Z`)
    light.add('#FFFBF0', line([[hx - z * 0.45, hy + z * 0.3], [hx - z * 0.3, hy - z * 0.5]]))
    root.add('#8E7468', line([[hx + z * 0.3, hy + z * 0.7], [hx + z * 0.3, hy - z * 0.5]]) + disc([hx, hy + z], 0.6))
  }
  return [
    stroke(line([[x, y - 2], [x, y + k * 0.1 + n * k * 0.056]]), '#B59C66', 2.4),
    stroke(`M${at([x - 1.5, y + 1])}l3 2.500M${at([x + 1.5, y + 1])}l-3 2.500M${at([x, y - 2])}q-4 1-5 5M${at([x, y - 2])}q4 1 5 6`, '#D9C48C', 0.8), ...head.fills(),
    ...root.strokes(0.5, 0.7), ...light.strokes(0.9),
  ]
}
/** Espigas de milho amarradas pela palha, uma roda sobre a outra. */
const corn = (r: Rng, u: number): Ink[] => {
  const [[x, y], k] = [porchAt(u, BEAM - 0.06), px(28.6)]
  return [stroke(line([[x, y - 2], [x, y + k * 0.2]]), '#8A6A3C', 1.4), ...[0.3, 0.1].flatMap((lift) => [0, 1, 2, 3].flatMap((i): Ink[] => {
    const [a, l, w] = [1.57 + (i - 1.5) * 0.36 + r(-0.08, 0.08), k * 0.3, k * 0.055]
    const on = (d: number, side: number): Pt => [x + Math.cos(a) * d - Math.sin(a) * side, y + k * (0.42 - lift) + Math.sin(a) * d + Math.cos(a) * side]
    const grain = [0.24, 0.38, 0.52, 0.66, 0.8].map((t) => line([on(l * t, -w * 0.75), on(l * t, w * 0.75)])).join('')
    return [
      fill(smooth([on(0, 0), on(l * 0.25, w), on(l * 0.75, w * 0.85), on(l, 0), on(l * 0.75, -w * 0.85), on(l * 0.25, -w)], true), ['#D98A1E', '#E8A62C', '#C9741C', '#E0982A'][i]),
      stroke(line([on(l * 0.2, w * 0.45), on(l * 0.8, w * 0.35)]), '#FFD970', 1.1), stroke(grain, '#8A4A14', 0.5, 0.6),
      fill(poly([on(-k * 0.16, -w * 0.4), on(l * 0.3, -w * 1.2), on(l * 0.12, 0), on(l * 0.3, w * 1.2), on(-k * 0.16, w * 0.4)]), '#E6D3A0'),
      stroke(line([on(-k * 0.14, 0), on(l * 0.18, w * 0.5)]) + line([on(-k * 0.14, 0), on(l * 0.16, -w * 0.6)]), '#A98F5A', 0.5),
    ]
  }))]
}
/** Samambaia de xaxim: frondes que caem em arco, com os folíolos dos dois lados. */
const fern = (r: Rng, u: number, s: Season): Ink[] => {
  const [[x, y], k] = [porchAt(u, BEAM - 0.62), px(29)]
  const [rib, leaf] = [new Batch(), new Batch()]
  const inks = [['#2A5A2E', '#4C8A3C', '#93C458'], ['#25522C', '#458238', '#86B850'], ['#3E5A2C', '#6E8038', '#B5AC50'], ['#4A5636', '#747A4C', '#B4AE7C']][s]
  for (let i = 0; i < 19; i++) {
    const [dir, l] = [-1 + (i / 18) * 2 + r(-0.1, 0.1), k * r(0.34, 0.56)]
    const tip: Pt = [x + dir * l, y + l * r(0.35, 0.8) * (1.15 - Math.abs(dir) * 0.6)]
    const mid: Pt = [x + dir * l * 0.62, y - l * 0.32]
    const color = inks[dir < -0.2 ? (i % 2 ? 2 : 1) : i % 3 ? 1 : 0]
    rib.add(color, `M${at([x, y])}Q${at(mid)} ${at(tip)}`)
    for (let j = 2; j < 9; j++) {
      const [a, b] = [lerp([x, y], mid, j / 9), lerp(mid, tip, j / 9)]
      const p = lerp(a, b, j / 9)
      const z = k * 0.055 * (1.25 - j / 9)
      leaf.add(color, dab(p[0], p[1] + z * 0.5, z * 2.2, z * 0.5, 1.2 + dir * 0.5) + dab(p[0], p[1] - z * 0.4, z * 1.8, z * 0.45, -0.9 + dir * 0.4))
    }
  }
  return [
    stroke(line([porchAt(u, BEAM), [x - k * 0.12, y]]) + line([porchAt(u, BEAM), [x + k * 0.12, y]]), '#2E2A28', 0.7),
    fill(poly([[x - k * 0.15, y - k * 0.03], [x + k * 0.15, y - k * 0.03], [x + k * 0.1, y + k * 0.2], [x - k * 0.1, y + k * 0.2]]), '#4A3226'),
    stroke(`M${at([x - k * 0.11, y + 1])}v${num(k * 0.15)}M${at([x - k * 0.05, y + 1])}v${num(k * 0.17)}`, '#8A6448', 0.8),
    ...rib.strokes(0.7), ...leaf.fills(),
  ]
}
/** Lampião de querosene pendurado: armação de lata, manga de vidro e o chapeuzinho. */
const lantern = (u: number): Ink[] => {
  const [[x, y], k] = [porchAt(u, BEAM), px(28)]
  const w = k * 0.085
  return [
    stroke(`M${at([x, y])}v${num(k * 0.1)}M${at([x - w, y + k * 0.44])}V${num(y + k * 0.2)}q${num(w)} ${num(-k * 0.14)} ${num(2 * w)} 0V${num(y + k * 0.44)}`, '#2B2E30', 1.2),
    fill(
      smooth(
        [
          [x - w * 0.5, y + k * 0.2], [x - w * 0.8, y + k * 0.31], [x - w * 0.45, y + k * 0.42], [x + w * 0.45, y + k * 0.42], [x + w * 0.8, y + k * 0.31],
          [x + w * 0.5, y + k * 0.2],
        ],
        true
      ),
      '#E9D9A8', 0.9
    ),
    fill(disc([x - w * 0.35, y + k * 0.29], 0.8, 1.7), '#FFFFFF'),
    fill(poly([[x - w * 0.9, y + k * 0.21], [x - w * 0.3, y + k * 0.14], [x + w * 0.3, y + k * 0.14], [x + w * 0.9, y + k * 0.21]]), '#8A3A30'),
    fill(poly([[x - w * 1.1, y + k * 0.42], [x + w * 1.1, y + k * 0.42], [x + w * 1.2, y + k * 0.54], [x - w * 1.2, y + k * 0.54]]), '#8A3A30'),
    stroke(line([[x - w, y + k * 0.44], [x - w * 1.05, y + k * 0.52]]), '#E08A6E', 1),
  ]
}
/** Chapéu de palha, foice e peneira na parede do fundo, na sombra da varanda. */
const wallThings = (): Ink[] => {
  const front = frontOf(PORCH)
  const [[hx, hy], [px0, py0], [sx, sy]] = [front(0.355, 0.74), front(0.62, 0.68), front(0.68, 0.8)]
  const mesh = Array.from({ length: 6 }, (_, i) => -6 + i * 2.4).map((d) => {
    const w = Math.sqrt(46 - d * d)
    return line([[px0 + d, py0 - w], [px0 + d, py0 + w]]) + line([[px0 - w, py0 + d], [px0 + w, py0 + d]])
  }).join('')
  return [
    fill(disc([hx + 1, hy + 1.4], 7.4, 6.4), '#0E0A0A', 0.4), fill(disc([hx, hy], 7.4, 6.4), '#B79556'), fill(disc([hx - 0.4, hy - 0.4], 3.7, 3.2), '#D6B672'),
    stroke(disc([hx, hy], 5.6, 4.8), '#8C6C38', 0.6), stroke(disc([hx, hy], 3.9, 3.3), '#5A2F28', 1.2),
    fill(disc([px0 + 1, py0 + 1.4], 8.4), '#0E0A0A', 0.4), fill(disc([px0, py0], 8.2), '#6E5636'), fill(disc([px0, py0], 6.8), '#A98E60'),
    stroke(mesh, '#5E4A2E', 0.6),
    stroke(disc([px0, py0], 7.6), '#C9AC76', 1),
    stroke(`M${at([sx, sy + 13])}V${num(sy + 4)}`, '#7A5A3C', 2),
    stroke(`M${at([sx, sy + 4])}C${at([sx, sy - 6])} ${at([sx + 11, sy - 5])} ${at([sx + 11, sy + 4])}`, '#9BA3A6', 1.4),
  ]
}

/** Escada de mão deitada nos ganchos da empena da primeira casa, com a sombra dela na parede. */
const ladder = (h: House): Ink[] => {
  const on = (s: number, y: number) => p3(housePoint(h, h.L / 2 + 0.1, h.D * (0.5 - s), y))
  const rails = (off = 0) => [1.5, 1.85].map((y) => line([on(0.12 + off, y - off * 6), on(0.9 + off, y - off * 6)])).join('')
  const rungs = (off = 0) => Array.from({ length: 9 }, (_, i) => 0.16 + i * 0.0875 + off).map((s) => line([on(s, 1.5 - off * 6), on(s, 1.85 - off * 6)])).join('')
  return [
    stroke(rails(0.014) + rungs(0.014), '#120E10', 2, 0.35), stroke(rungs(), '#8E7A68', 1.2), stroke(rails(), '#5E4E46', 2.4), stroke(rails(), '#B5A08A', 1),
    stroke([0.25, 0.75].map((s) => line([on(s, 2), on(s, 1.82)])).join(''), '#1D1A1B', 1.5),
  ]
}

export const houseDetails = (s: Season, k: number): Ink[] => {
  const h = HOUSES[k]
  const r = rng(300 + k)
  const roof = (u: number, t: number, drop = 0, side = 1): P3 => {
    const [x, y, z] = roofPoint(h, u, t, side)
    return [x, y - drop, z]
  }
  const windows = h.open.filter(([kind]) => kind === 'w')
  const sill = (t: number, off: number) => housePoint(h, (t - 0.5) * h.L + off, h.D / 2 + 0.2, h.wall * 0.355)
  const m = px(h.at[1])
  const corner = p3(housePoint(h, -h.L / 2 - 0.06, h.D / 2 + 0.06, 0))
  return [
    ...(k === 0 ? ladder(h) : []), ...(k === 1 ? pineShade(r, h) : []), ...litter(r, h, s), ...(h.chimney == null ? [] : chimneyCap(h)),
    ...ridgeCaps(r, run(roof(0, 0), roof(1, 0)), Math.round(h.L * 2.6), s), ...gableEnd(r, h, s),
    ...lambrequin(r, run(roof(1, 0, 0.16, -1), roof(1, 0.66, 0.16, -1)), 13, 0.3, SHADED, [1, 0]),
    ...lambrequin(r, run(roof(1, 0.66, 0.12), roof(1, 0, 0.16)), 13, 0.3, SHADED), ...lambrequin(r, run(roof(1, 1, 0.1), roof(1, 0.66, 0.12)), 7, 0.3, SHADED),
    ...(k === 2 ? [] : windows.flatMap(([, a, b]) => planter(r, run(sill(a, -0.06), sill(b, 0.06)), s))),
    ...(k === 1
      ? gutter(run(roof(0, 1, 0.02), roof(1, 1, 0.02)), 9, [p3(roof(0.05, 1, 0.05)), [corner[0], corner[1] - m * 2.15], [corner[0], corner[1]]])
      : lambrequin(r, run(roof(0, 1, 0.05), roof(1, 1, 0.05)), Math.round(h.L / 0.2), k ? 0.25 : 0.27, PAINT, [0.07, 0.92])),
    ...(k === 2 ? [
      ...wallThings(), ...braces(), ...fern(r, -1, s), ...garlic(r, -0.32, s === 3 ? 5 : 9), ...(s > 1 ? [...corn(r, -1.62), ...corn(r, 2.35)] : []), ...lantern(-2.36),
      stroke(line([porchAt(0.08, 1.98), porchAt(1, 1.93), porchAt(1.92, 1.98)]), '#E8E0CC', 0.9),
    ] : []),
    ...(s === 3 ? [stroke(line([0.05, 0.3, 0.55].map((u) => p3(roof(u, 0.99)))), FROST[0], 1.4, 0.55)] : []),
    ...(k === 0 ? [
      stroke(line([p3(housePoint(h, -h.L / 2, h.D / 2, 0)), p3(housePoint(h, -h.L / 2, h.D / 2, h.wall - 0.42))]), tint('#D8C29C', '#6A5648', 0.3), 1.6),
    ] : []),
  ]
}
