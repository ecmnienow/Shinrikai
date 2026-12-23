import { num, type Pt } from '../../../battle/art'
import { at, Batch, dab, disc, fill, line, pick, poly, puff, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, p3, px, type P3, type Season } from '../layout'

/** Acabamento das construções: lambrequim, cumeeira, calha, pedra e flor, medidos em metros sobre a linha em que ficam. */
export type Face = (s: number, t: number) => Pt
/** Ponto da linha em t e quantos pixels tem um metro ali. */
export type Run = (t: number) => { p: Pt; k: number }
export const run = (a: P3, b: P3): Run => (t) => {
  const p = a.map((v, i) => v + (b[i] - v) * t) as P3
  return { p: p3(p), k: px(p[2]) }
}

/** Lambrequim: tabuinhas recortadas em ponta, com um furo, penduradas da linha; a sombra só cai entre from e to, onde há parede atrás. */
export const lambrequin = (r: Rng, on: Run, n: number, drop: number, [dark, lit]: [string, string], [from, to] = [0, 1]): Ink[] => {
  const [paint, holes, light] = [new Batch(), new Batch(), new Batch()]
  let shade = ''
  for (let i = 0; i < n; i++) {
    const [{ p: [x0, y0], k }, { p: [x1, y1] }] = [on(i / n), on((i + 0.95) / n)]
    const [mx, my, d] = [(x0 + x1) / 2, (y0 + y1) / 2, drop * k]
    const cut = (dx: number, dy: number) => {
      const p = (x: number, y: number) => at([x + dx, y + dy])
      const point = `Q${p(mx + (x1 - mx) * 0.75, my + d * 0.62)} ${p(mx, my + d)}Q${p(mx + (x0 - mx) * 0.75, my + d * 0.62)} ${p(x0, y0 + d * 0.42)}`
      return `M${p(x0, y0)}L${p(x1, y1)}L${p(x1, y1 + d * 0.42)}${point}Z`
    }
    paint.add(tint(lit, dark, pick(r, [0, 0, 0.12, 0.2, 0.5])), cut(0, 0))
    if (i / n >= from && i / n < to) shade += cut(k * 0.05, k * 0.09)
    holes.add('#3A2B25', disc([mx, my + d * 0.42], Math.max(0.5, Math.abs(x1 - x0) * 0.13)))
    light.add('#FFF9E8', line([[x0 + 0.3, y0 + 0.4], [x0 + 0.3, y0 + d * 0.4]]))
  }
  return [fill(shade, '#1B1312', 0.42), ...paint.fills(), ...holes.fills(0.8), ...light.strokes(0.6, 0.8)]
}

const CAPS = ['#B4694A', '#9C563F', '#C67B56', '#8A4A39', '#BE8A62']
/** Cumeeira de telha: capas de barro meia-cana, uma sobre a outra, com a luz no lombo. */
export const ridgeCaps = (r: Rng, on: Run, n: number, s: Season): Ink[] => {
  const [clay, light, joint] = [new Batch(), new Batch(), new Batch()]
  for (let i = 0; i < n; i++) {
    const [{ p: [x0, y0], k }, { p: [x1, y1] }] = [on(i / n), on((i + 1.12) / n)]
    const h = k * 0.11
    const color = pick(r, CAPS)
    clay.add(
      s === 3 ? tint(color, FROST[1], pick(r, [0.2, 0.45, 0.7])) : color,
      `M${at([x0, y0 + h * 0.7])}L${at([x0, y0 - h * 0.7])}Q${at([(x0 + x1) / 2, (y0 + y1) / 2 - h * 1.25])} ${at([x1, y1 - h])}L${at([x1, y1 + h * 0.7])}Z`
    )
    light.add(s === 3 ? FROST[0] : '#F0B285', line([[x0 + k * 0.03, y0 - h * 0.62], [x1 - k * 0.05, y1 - h * 0.85]]))
    joint.add('#3A1F1C', line([[x1, y1 - h], [x1, y1 + h * 0.7]]) + line([[x0, y0 + h * 0.7], [x1, y1 + h * 0.7]]))
  }
  return [...clay.fills(), ...light.strokes(0.9, 0.85), ...joint.strokes(0.8, 0.6)]
}

/** Calha de zinco meia-cana, com os ganchos e o condutor descendo pela quina. */
export const gutter = (on: Run, hooks: number, spout: Pt[]): Ink[] => {
  const pts = [0, 0.5, 1].map((t) => on(t))
  const lift = (d: number) => line(pts.map(({ p: [x, y], k }): Pt => [x, y + d * k]))
  const k = pts[1].k
  return [
    stroke(line(spout), '#4C565B', k * 0.1), stroke(line(spout.map(([x, y]): Pt => [x - k * 0.02, y])), '#C3CDD0', k * 0.035),
    stroke(lift(0.03), '#3F484D', k * 0.13), stroke(lift(0.02), '#8D999E', k * 0.08), stroke(lift(-0.015), '#E1E8E8', k * 0.03),
    stroke(Array.from({ length: hooks }, (_, i) => on((i + 0.5) / hooks).p).map(([x, y]) => `M${at([x, y - k * 0.05])}v${num(k * 0.12)}`).join(''), '#343B3F', 0.9),
  ]
}

const BASALT = ['#7C7876', '#6B6766', '#8F8A85', '#5D5958', '#A09A93', '#847B74']
/** Alvenaria de basalto: pedras desiguais em fiadas, com a junta escura, a quina de cima acesa e a de baixo na sombra. */
export const masonry = (r: Rng, m: Face, rows: number, cols: number, dim = 0): Ink[] => {
  const [rock, light, dark] = [new Batch(), new Batch(), new Batch()]
  for (let i = 0; i < rows; i++) for (let a = -r(0.6) / cols; a < 1;) {
    const b = a + r(0.65, 1.35) / cols
    const [s0, s1, t0, t1] = [Math.max(0.004, a), Math.min(0.996, b - 0.08 / cols), (i + r(0.02, 0.1)) / rows, (i + r(0.88, 0.98)) / rows]
    const [w, h] = [(s1 - s0) * 0.16, (t1 - t0) * 0.22]
    a = b
    if (s1 - s0 < 0.15 / cols) continue
    rock.add(tint(pick(r, BASALT), '#1E1C22', dim), poly([m(s0, t0 + h), m(s0 + w, t0), m(s1 - w, t0), m(s1, t0 + h), m(s1, t1 - h), m(s1 - w, t1), m(s0 + w, t1), m(s0, t1 - h)]))
    light.add('#D8D0C4', line([m(s0, t1 - h), m(s0 + w, t1), m(s1 - w, t1)]))
    dark.add('#2E2A2B', line([m(s0 + w, t0), m(s1 - w, t0), m(s1, t0 + h)]))
  }
  return [fill(poly([m(0, 0), m(1, 0), m(1, 1), m(0, 1)]), '#3E3A3A'), ...rock.fills(), ...light.strokes(0.7, 0.6 - dim * 0.4), ...dark.strokes(0.8, 0.6)]
}

const GREENS = [['#24522B', '#3F7E38', '#7DB04C'], ['#1F4A28', '#38733A', '#74A548'], ['#33502A', '#5E7A38', '#A09A4C'], ['#4A4A34', '#6E6648', '#C2CCC4']]
const REDS = ['#8E1420', '#C81F2C', '#E8413C', '#FF8A74']
/** Gerânio: folhagem redonda e pencas vermelhas. A geada queima a planta: sobram as folhas pardas e os talos. */
export const geranium = (r: Rng, x: number, y: number, w: number, h: number, s: Season): Ink[] => {
  const [leaf, bloom, stalk] = [new Batch(), new Batch(), new Batch()]
  const z = Math.max(1.1, h * 0.16)
  for (let i = 0; i < 34; i++) {
    const [u, v] = [r(-1, 1), r(-1, 0.75)]
    leaf.add(
      GREENS[s][Math.min(2, Math.floor(r(0.4, 1.6) - v * 1.1 - u * 0.3 + 0.3))] ?? GREENS[s][0],
      s === 3 ? dab(x + u * w, y + v * h * 0.5 + h * 0.3, z * 1.7, z * 0.3, r(0.9, 2.2)) : disc(
        [x + u * w * (1 - Math.max(0, -v) * 0.3), y + v * h * 0.7], z * r(0.8, 1.2), z * r(0.6, 0.9)
      )
    )
  }
  for (let i = 0; i < [11, 13, 7, 0][s]; i++) {
    const [bx, by] = [x + r(-0.95, 0.95) * w, y - h * r(0.1, 1.15)]
    stalk.add('#4E7A3A', line([[bx, by], [bx + r(-1, 1), by + h * 0.5]]))
    bloom.add(REDS[0], disc([bx + z * 0.2, by + z * 0.3], z * 0.95, z * 0.8))
    for (let j = 0; j < 5; j++) bloom.add(REDS[1 + (j % 3)], disc([bx + r(-0.7, 0.6) * z, by + r(-0.7, 0.4) * z], z * 0.42))
  }
  if (s === 3) for (let i = 0; i < 9; i++) stalk.add('#7A6650', `M${at([x + (i / 4 - 1) * w * 0.8, y + h * 0.5])}q${at([r(-2, 2), -h * 0.5])} ${at([r(-3, 3), -h * r(0.7, 1.1)])}`)
  return [fill(puff(r, x, y + h * 0.08, w * 1.02, h * 0.66, 9), GREENS[s][0], s === 3 ? 0.35 : 0.9), ...stalk.strokes(0.7), ...leaf.fills(), ...bloom.fills()]
}

/** Floreira de tábua no peitoril, de on(0) a on(1), com os gerânios transbordando. */
export const planter = (r: Rng, on: Run, s: Season, dim = 0): Ink[] => {
  const [{ p: [x0, y0], k }, { p: [x1, y1] }] = [on(0), on(1)]
  const h = k * 0.2
  const side = (t0: number, t1: number) => poly([[x0, y0 + h * t0], [x1, y1 + h * t0], [x1 - 0.6, y1 + h * t1], [x0 + 0.6, y0 + h * t1]])
  const w = (x1 - x0) / 2
  return [
    fill(poly([[x0 + k * 0.04, y0 + h], [x1 + k * 0.06, y1 + h], [x1 + k * 0.06, y1 + h * 1.7], [x0 + k * 0.08, y0 + h * 1.6]]), '#1B1312', 0.35),
    fill(side(0, 1), tint('#8A5B3E', '#1E1A22', dim)), fill(side(0, 0.35), tint('#C08A5C', '#1E1A22', dim)),
    stroke(line([[x0 + w * 0.6, y0 + h * 0.3], [x0 + w * 0.6, y0 + h]]) + line([[x0 + w * 1.4, y0 + h * 0.3], [x0 + w * 1.4, y0 + h]]), '#3E261C', 0.7, 0.7),
    ...geranium(r, (x0 + x1) / 2, (y0 + y1) / 2 - h * 0.35, w * 0.96, k * 0.24, s),
  ]
}

/** Vaso de barro com a planta da estação, de boca virada para cima. */
export const pot = (r: Rng, [x, y]: Pt, k: number, s: Season): Ink[] => {
  const [w, h] = [k * 0.2, k * 0.36]
  const body = (a: number, b: number) => poly([[x + a * w, y - h], [x + b * w, y - h], [x + b * w * 0.68, y], [x + a * w * 0.68, y]])
  return [
    fill(disc([x + w * 0.7, y], w * 1.4, w * 0.3), '#17261A', 0.45), fill(body(-1, 1), '#A85A3C'), fill(body(-0.85, -0.2), '#DB8E64'), fill(body(0.45, 1), '#6E3428'),
    fill(poly([[x - w * 1.16, y - h * 1.02], [x + w * 1.16, y - h * 1.02], [x + w * 1.08, y - h * 0.78], [x - w * 1.08, y - h * 0.78]]), '#BC6C48'),
    stroke(line([[x - w * 1.05, y - h], [x + w * 0.4, y - h]]), '#F0B08A', 0.8),
    ...geranium(r, x, y - h - k * 0.14, k * 0.27, k * 0.32, s),
  ]
}
