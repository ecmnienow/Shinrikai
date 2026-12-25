import { noise, num, type Pt } from '../../battle/art'
import { bands, grit, once } from './gorgeRelief'
import { behindSill, besideSill, BLOCKS } from './gorgeRocks'
import { FACE, GORGE, lineAt, type Season } from './layout'

/*
 * A água parada por baixo da que se mexe: o pano da queda, o degrau, a espuma e o rio, cada um um campo de brilho cortado
 * em faixas. A vazão da estação decide largura, vãos e véus: tsuyu cheio no verão, dois ou três fios no inverno.
 */
export const FLOW = [0.8, 1.15, 0.6, 0.36]
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const flip = (line: Pt[]) => line.map(([x, y]): Pt => [y, x])
const [LEFT, RIGHT, BANK] = [flip(GORGE.left), flip(GORGE.right), flip(FACE.slice(6))]
// Eixo do rio, encostado na laje: [x, y, meia largura].
const RIVER: [number, number, number][] = [
  [936, 619, 16], [951, 634, 11], [953, 647, 9], [947, 660, 9], [939, 672, 11], [931, 686, 12], [915, 698, 13], [897, 710, 17], [880, 724, 22],
]
/** Ponto da queda na fração u da largura (0 esquerda, 1 direita), na altura y. */
const across = (u: number, y: number) => lineAt(LEFT, y) + u * (lineAt(RIGHT, y) - lineAt(LEFT, y))

// Cordas da queda: [u, meia largura, vazão em que nasce, força].
const ROPES: [number, number, number, number][] = [
  [0.45, 0.12, 0.12, 1], [0.64, 0.12, 0.28, 1.05], [0.83, 0.1, 0.42, 0.92], [0.06, 0.045, 0.2, 0.75], [0.16, 0.03, 0.62, 0.62],
  [-0.02, 0.025, 0.7, 0.55], [0.26, 0.05, 0.4, 0.5], [0.97, 0.04, 0.6, 0.6],
]
/** Quanta água passa em u: 0 = rocha à vista. */
const density = (u: number, s: Season) => ROPES.reduce((sum, [at, half, need, power]) => {
  const open = clamp((FLOW[s] - need) / 0.22)
  const wide = half * (0.5 + 0.55 * Math.min(1, FLOW[s]))
  return sum + power * open * Math.exp(-((Math.max(0, Math.abs(u - at) - wide * 0.55) / (wide * 0.6)) ** 2))
}, 0)

// Véus que escapam da soleira quando o rio sobe: [x, y] do alto e do pé, meia largura e vazão em que nascem.
const VEILS: [Pt, Pt, number, number][] = [
  [[909, 477], [905, 560], 0.9, 0.95], [[904, 480], [902, 532], 0.5, 1.05], [[988, 500], [983, 592], 0.9, 0.95],
  [[992, 501], [989, 560], 0.5, 1.05], [[969, 570], [971, 606], 0.7, 0.5],
]
const veil = (x: number, y: number, s: Season) => VEILS.reduce((sum, [a, b, half, need]) => {
  const t = (y - a[1]) / (b[1] - a[1])
  if (t < 0 || t > 1 || FLOW[s] < need || Math.abs(x - a[0]) > 14) return sum
  const mid = a[0] + (b[0] - a[0]) * t + grit(y / 22, need * 9, 5, 2) * 1.6
  const body = Math.exp(-(((x - mid) / (half * (0.8 + t * 1.6))) ** 2))
  return sum + (0.42 + 0.3 * grit(y / 9, need * 5, 7, 2)) * body * clamp(t * 7) * clamp((1 - t) * 2)
}, 0)

const grid = ([x0, y0, x1, y1]: number[], step: number) => ({
  x0, y0, step, w: Math.round((x1 - x0) / step) + 1, h: Math.round((y1 - y0) / step) + 1,
})
type Grid = ReturnType<typeof grid>
const sample = (g: Grid, f: (x: number, y: number, q: number) => number) => {
  const out = new Float32Array(g.w * g.h)
  for (let j = 0, q = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, q++) out[q] = f(g.x0 + i * g.step, g.y0 + j * g.step, q)
  return out
}
const bySeason = <T,>(make: (s: Season) => T) => {
  const made: Partial<Record<Season, T>> = {}
  return (s: Season) => (made[s] ??= make(s))
}
const OPEN = 9
// x em que a água encosta na laje da esquerda, junto do pé da queda.
const shoreAt = (y: number) => (y > 591 ? lineAt(BANK, y) + 0.5 - grit(y / 5, 2, 99, 2) : -OPEN)

const SHEET_LEVELS = [0.08, 0.16, 0.25, 0.35, 0.46, 0.58, 0.7, 0.83, 0.97]
const SHEET = grid([898, 468, 1010, 616], 0.7)
// O que o pano tem de comum às estações: em que fração da largura cada ponto cai e o brilho das cordas ali.
const fabric = once(() => {
  const rows = Array.from({ length: SHEET.h }, (_, j) => [across(0, SHEET.y0 + j * SHEET.step), across(1, SHEET.y0 + j * SHEET.step)])
  const u = new Float32Array(SHEET.w * SHEET.h)
  const glow = sample(SHEET, (x, y, q) => {
    const [left, right] = rows[Math.floor(q / SHEET.w)]
    const at = (x - left) / (right - left)
    if (at < -0.12 || at > 1.12) return 0
    u[q] = at + grit(y / 30, at * 5, 41, 2) * 0.015
    // Acima da quebra a água ainda é a lâmina da soleira (sill): o pano ganha corpo em poucos px, mais alto à direita.
    const brink = clamp((y - 480 + (at - 0.5) * 4 - grit(at * 7, 3, 3, 2) * 4) / 9)
    const wander = grit(y / 38, at * 3, 11, 2) * 0.35
    const rope = grit(at * 10 + wander, y / 90, 21)
    const lit = grit((at + 0.025) * 10 + wander, y / 90, 21) - rope
    const thread = grit(at * 34 + wander * 2, y / 48, 31, 2)
    const fray = clamp((y - 500) / 90)
    return brink * (0.62 - 0.1 * fray + 0.42 * rope + 1.1 * lit + (0.2 + 0.18 * fray) * thread) * clamp((614 - y) / 9) * clamp((x - shoreAt(y)) / 3)
  })
  return { u, glow }
})
const sheet = bySeason((s) => {
  const { u, glow } = fabric()
  const flow = Array.from({ length: 300 }, (_, k) => density(k / 200 - 0.2, s))
  const f = sample(SHEET, (x, y, q) => veil(x, y, s) + (glow[q] && flow[Math.round((u[q] + 0.2) * 200)] * glow[q]))
  return bands(SHEET, f, SHEET_LEVELS, f.map(() => OPEN), 0.9, 0.16)
})

const STREAM_LEVELS = [0.02, 0.12, 0.22, 0.32, 0.43, 0.55, 0.68, 0.82, 0.96]
const STREAM = grid([876, 588, 1016, 724], 1)
// O rio e o braço que vem por trás dos blocos da direita: [x, y, meia largura].
const ARMS = [RIVER, [[1012, 662, 1.2], [990, 657.5, 3.4], [968, 652, 4], [952, 652, 5]] as [number, number, number][]]
// Degraus do rio, em px percorridos desde o poço.
const DROPS = [26, 44, 60, 76, 95, 118]
const REACHES = ARMS.flatMap((line, arm) => {
  let run = 0
  return line.slice(1).map(([bx, by, bw], i) => {
    const [ax, ay, aw] = line[i]
    const [dx, dy] = [bx - ax, by - ay]
    const near = Math.max(aw, bw) + 8
    const reach = { arm, ax, ay, aw, dx, dy, dw: bw - aw, long: Math.hypot(dx, dy), run, top: Math.min(ay, by) - near, foot: Math.max(ay, by) + near }
    run += reach.long
    return reach
  })
})
/** Os pontos perto da água em relação ao curso: desvio do eixo, px percorridos, meia largura do leito, brilho dos fios, degraus e blocos. */
const course = once(() => {
  const spots: ReturnType<typeof spot>[] = []
  for (let j = 0, q = 0; j < STREAM.h; j++) {
    const y = STREAM.y0 + j
    const near = REACHES.filter((r) => y >= r.top && y <= r.foot)
    const land = shoreAt(y)
    for (let i = 0; i < STREAM.w; i++, q++) {
      const x = STREAM.x0 + i
      if (x > land - 2 && (y < 640 || near.length)) {
        const p = spot(x, y, q, near, x - land)
        if (!p.far || y < 640) spots.push(p)
      }
    }
  }
  return spots
})
function spot(x: number, y: number, q: number, near: typeof REACHES, shore: number) {
  let [inside, off, run, half, arm] = [-8, 0, 0, 0, -1]
  for (const r of near) {
    const t = clamp(((x - r.ax) * r.dx + (y - r.ay) * r.dy) / (r.long * r.long))
    const u = x - r.ax - r.dx * t
    const v = y - r.ay - r.dy * t
    const away = Math.sqrt(u * u + v * v)
    const wide = r.aw + r.dw * t
    if (wide - away <= inside) continue
    inside = wide - away
    off = (x - r.ax) * r.dy > (y - r.ay) * r.dx ? away : -away
    run = r.run + t * r.long
    half = wide
    arm = r.arm
  }
  const far = arm < 0
  let drop = 0
  let rim = 0
  if (arm === 0) {
    for (const d of DROPS) if (Math.abs(run - d) < 16) drop += Math.exp(-(((run - d + off * 0.12 + grit(off / 3, d, 81, 2) * 3) / 4.2) ** 2))
  }
  for (const [cx, cy, rx, ry] of far ? [] : BLOCKS) {
    if (Math.abs(x - cx) > rx * 1.6 || Math.abs(y - cy) > ry * 1.6) continue
    rim += (y < cy ? 0.5 : 0.36) * Math.exp(-(((Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) - 1.14) / 0.16) ** 2))
  }
  return {
    q, x, y, off, run, half, arm, far, drop, rim, shore, rough: far ? 0 : grit(x / 6, y / 4, 61, 2) * 2.4,
    grain: far ? 0 : grit(off / 1.6, run / 12, 71 + arm * 5, 2), ripple: y < 640 ? grit(x / 7, y / 4, 91, 2) : 0,
  }
}
// Quanto do leito a água ocupa: transborda no tsuyu e, no inverno, sobra um fio que serpenteia entre as pedras.
const SPREAD = [0.88, 1.4, 0.58, 0.19]
const stream = bySeason((s) => {
  const [mask, f] = [sample(STREAM, () => -3), sample(STREAM, () => 0)]
  const [flow, spread, basin] = [FLOW[s], SPREAD[s], 0.62 + 0.36 * FLOW[s]]
  course().forEach(({ q, x, y, off, run, half, arm, far, rough, grain, drop, rim, shore, ripple }) => {
    let [inside, light] = [-3, 0]
    if (!far && !(arm && flow < 0.5)) {
      const drift = off - half * Math.max(0, 0.9 - spread) * (0.15 + 0.7 * grit(run / 13, 3, 141, 2))
      inside = half * spread - Math.abs(drift) + rough * Math.min(1, 0.35 + spread * 0.65)
      // Seca: poças nos degraus e um segundo fio, que se separa e volta.
      if (flow < 0.5) inside = Math.max(inside + drop * 1.7, 0.9 + grain - Math.abs(drift - half * 0.62 * grit(run / 17, 9, 143, 2) * 1.6))
      light = 0.16 + 0.5 * grain + 0.16 * arm + 0.72 * drop + Math.max(0, spread - 0.9) * 0.36 + Math.max(0, 0.5 - spread) * 0.5
    }
    // Poço e espuma do pé: um leque claro que se apaga para a borda de baixo.
    const [px, py] = [(x - 938) / 29 / basin, (y - 616) / 12.5 / basin]
    const pool = (1 - Math.sqrt(px * px + py * py) + ripple * 0.22) * 11
    if (pool > inside) {
      inside = pool
      light = 0.1 + 0.1 * grit(x / 8, y / 1.8, 95, 2)
    }
    light += 0.5 * Math.exp(-(((x - 938) / (20 + 8 * flow)) ** 2 + ((y - 616) / (7 + 4 * flow)) ** 2))
    mask[q] = Math.min(inside, shore)
    f[q] = light + rim
  })
  return bands(STREAM, f, STREAM_LEVELS, mask, 1.6, 0.24)
})

const BOIL_LEVELS = [0.1, 0.2, 0.32, 0.46, 0.6, 0.76, 0.92]
// Espuma do pé, na frente do pano: esconde onde as levas acabam e se abre em leque sobre o poço.
const boil = bySeason((s) => {
  const g = grid([896, 578, 984, 636], 0.8)
  const [wide, high] = [15 + 8 * FLOW[s], 8 + 5 * FLOW[s]]
  const f = sample(g, (x, y) => {
    const [dx, dy] = [(x - 937 - (y - 606) * 0.35) / (wide * (1 + Math.max(0, y - 604) / 34)), (y - 609) / (y < 609 ? high : high * 0.92)]
    const far = dx * dx + dy * dy
    if (far > 3) return 0
    const spray = grit(Math.atan2(dy + 1.6, dx) * 7, Math.sqrt(far) * 1.6, 121)
    return 1.2 * Math.exp(-far * 1.15) * (1 + 0.5 * spray + 0.42 * grit(x / 4.4, y / 3, 123)) - 0.06
  })
  return bands(g, f, BOIL_LEVELS, sample(g, (x, y) => x - shoreAt(y)), 0.9, 0.16)
})

/** Espuma que encosta no pé dos blocos e os assenta na água; some nos que ficam longe da corrente. */
export const lap = bySeason((s) => {
  const g = grid([876, 604, 990, 724], 0.8)
  const axis = RIVER.map(([x, y]): Pt => [y, x])
  const f = sample(g, (x, y) => {
    const wet = clamp((8 + 13 * Math.min(1, SPREAD[s]) - Math.abs(x - lineAt(axis, y))) / 8)
    return wet && wet * BLOCKS.reduce((best, [cx, cy, rx, ry], k) => {
      if (y < cy || y > cy + ry * 1.5 || Math.abs(x - cx) > rx * 1.4) return best
      const e = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
      const rim = Math.exp(-((((e - 1.02) * ry) / 1.1) ** 2) * (e < 1 ? 1.6 : 1))
      return Math.max(best, (0.62 + 0.75 * grit(x / 3.4, y / 2, 132 + k, 2)) * rim * (0.7 + 0.3 * FLOW[s]))
    }, 0)
  })
  return bands(g, f, [0.36, 0.52, 0.68], f.map(() => OPEN), 0.7, 0.14)
})

/*
 * Degrau de cima: o rio chega pela fresta da mata, abre-se numa lâmina rasa sobre a laje, cai em fios desiguais que se
 * juntam e escorre, estreitando, para a fresta das pedras escuras (behindSill), que o entrega à soleira.
 */
const LEDGE = grid([898, 424, 966, 476], 0.6)
const reach = once(() => sample(LEDGE, (x, y) => -behindSill(x, y)))
// Fios da queda: [x na quina, x no pé, meia largura, y em que se solta, y em que chega, vazão em que nasce, força].
const LOCKS: [number, number, number, number, number, number, number][] = [
  [905.4, 908.6, 0.55, 443.6, 449.6, 0.9, 0.7], [908.8, 910, 1.5, 442.8, 451.6, 0.5, 0.9], [912.6, 911.2, 0.5, 444.4, 450.4, 0.3, 0.6],
  [917, 916.4, 2.9, 443.4, 452.6, 0.2, 1.05], [921.4, 918.8, 0.75, 443, 450, 0.3, 0.75],
  [925.4, 923, 1.8, 443.8, 451, 0.3, 0.95], [929, 925.2, 0.5, 444.6, 449.8, 0.7, 0.7],
  [939.4, 941, 0.6, 444, 449.4, 0.7, 0.7], [942.6, 942, 1.7, 443.4, 451.4, 0.55, 0.95], [946.4, 943.6, 0.45, 444.2, 448.8, 1, 0.65],
]
// Depois do pé: [y, x do meio, meia largura] do escoamento até a fresta.
const RUNOFF: [number, number, number][] = [[449, 917.5, 12], [453, 923, 11], [457, 932, 9], [461, 940.5, 6.5], [466, 945.5, 4.6], [474, 949, 5]]
const [RUN_MID, RUN_HALF] = [RUNOFF.map(([y, x]): Pt => [y, x]), RUNOFF.map(([y, , half]): Pt => [y, half])]
const ledge = bySeason((s) => {
  const flow = FLOW[s]
  const size = 0.5 + 0.5 * flow
  const f = sample(LEDGE, (x, y) => {
    // Ao longe o rio é só brilho deitado, cada vez mais curto; na laje, lâmina rasa que se abre até a quina.
    const brink = 443.6 + grit(x / 7, 5, 111, 2) * 1.6 + (x - 924) * 0.02
    let light = 0
    if (y < brink + 1) {
      const wide = y < 436.5 ? (y - 429) * 1.15 : 8.6 + (y - 436.5) * 2.3
      const pan = clamp((wide * size - Math.abs(x - 933.5 + Math.max(0, y - 433) * 0.95) + grit(x / 4, y / 1.3, 117, 2) * 5) / 3.5)
      light = pan * (0.34 + 0.62 * grit(x / 9, y / 0.9, 121, 2) + 0.3 * clamp((436 - y) / 3))
    }
    const sway = grit(x / 5, y / 6, 123, 2) * 0.9
    for (const [top, low, half, from, to, need, power] of LOCKS) {
      if (flow < need || y < from - 1 || y > to + 2 || Math.abs(x - top) > 9) continue
      const t = clamp((y - from) / (to - from))
      const off = Math.abs(x + sway - top - (low - top) * t * t) / (half * (0.75 + 0.6 * t))
      const ends = clamp((y - from + 1) / 1.4) * clamp((to + 2 - y) / 2.4)
      light = Math.max(light, power * Math.exp(-off * off) * ends * (0.86 + 0.5 * grit(x / 1.1, y / 7, 125, 2)))
      // Película entre os fios e a espuma onde cada um bate, em tufos de tamanho desigual.
      const near = (x - low) / (half + 2.2)
      light = Math.max(light, 0.26 * power * Math.exp(-(((x - top) / (half + 2)) ** 2)) * clamp(y - from) * clamp((to - y) / 2))
      light = Math.max(light, power * Math.exp(-near * near - ((y - to) / (0.9 + half * 0.35)) ** 2) * (0.78 + 0.7 * grit(x / 1.9, y / 1.5, 127, 2)))
    }
    if (y > 449) {
      const half = lineAt(RUN_HALF, y) * (0.42 + 0.58 * Math.min(1.1, flow))
      const v = (x - lineAt(RUN_MID, y)) / half
      const side = flow < 0.5 ? 9 : (x - 942.5 - (y - 449) * 0.22) / (2.4 * size)
      const main = clamp((1 - Math.abs(v)) * half * 0.55 + grit(x / 3, y / 3, 129, 2) * 0.8)
      const branch = y < 463 ? 0.85 * clamp((1 - Math.abs(side)) * 1.6 + grit(x / 2, y / 3, 131, 2) * 0.7) : 0
      const wet = Math.max(main, branch)
      const bend = grit(y / 6, v, 133, 2) * 0.5
      const strand = 0.46 + 0.5 * grit(v * 1.5 + bend, y / 15, 135, 2) + 0.3 * grit(v * 4.2 + bend * 2, y / 8, 137, 2)
      light = Math.max(light, wet * clamp((y - 449.5) / 2.5) * (strand + 0.22 * clamp((y - 459) / 5)))
    }
    return light * (0.8 + 0.2 * flow)
  })
  return bands(LEDGE, f, SHEET_LEVELS, reach(), 0.9, 0.16)
})

/*
 * Soleira: da fresta a água se espalha num remanso ao pé das pedras escuras, desliza rasa pela laje, espelhando o céu, e
 * entra nas cordas do pano. No inverno só os sulcos correm.
 */
const SILL = grid([920, 468, 1010, 498], 0.6)
const SILL_LEVELS = [0.07, 0.15, 0.24, 0.34, 0.45, 0.57, 0.7, 0.84]
const BREAK = 486
// x, no remanso, de quem vai para a borda esquerda, para o fio do inverno e para a borda direita do pano.
const FEED: [number, number][] = [[0, 937], [0.45, 951], [1, 1001]]
const open = once(() => sample(SILL, (x, y) => -besideSill(x, y)))
const sill = bySeason((s) => {
  const flow = FLOW[s]
  const full = clamp((flow - 0.4) / 0.35)
  const right = 957 + 45 * full
  const f = sample(SILL, (x, y) => {
    const t = clamp((y - 473) / (BREAK - 473))
    const slip = t * t * (3 - 2 * t)
    const [left, mid, end] = FEED.map(([u, from]) => from + (across(u, Math.max(y, BREAK)) - from) * slip)
    const u = x < mid ? (0.45 * (x - left)) / (mid - left) : 0.45 + (0.55 * (x - mid)) / (end - mid)
    const pool = clamp((x - 935) / 3) * clamp((right - x) / 5) * Math.exp(-(((y - 473.4 - grit(x / 9, 3, 151, 2)) / 1.5) ** 2))
    const still = pool * (0.5 + 0.55 * grit(x / 6, y / 0.9, 153, 2))
    if (u < -0.08 || u > 1.08) return still
    const wander = grit(y / 9, u * 4, 155, 2) * 0.4
    const strand = grit(u * 8 + wander, y / 26, 157, 2)
    const edge = clamp((y - 471.5) / 2) * clamp((488 + strand * 7 - y) / 5) * clamp((u + 0.06) * 12) * clamp((1.06 - u) * 12)
    const film = full * edge * (0.22 + 0.24 * strand + 0.24 * grit(x / 8, y / 1.1, 159, 2) * (1 - t))
    // Na seca o fio corre apertado no sulco e só se abre ao cair.
    const pinch = u > 0.25 ? 1 + 1.6 * (1 - full) * (1 - slip) : 1
    const rope = Math.min(1.1, density(0.45 + (u - 0.45) * pinch, s)) * clamp((y - 472) / 3) * (0.2 + 0.62 * slip) * (0.8 + 0.8 * strand)
    return Math.max(still, film + rope) * clamp((497 - y) / 7)
  })
  return bands(SILL, f, SILL_LEVELS, open(), 0.9, 0.16)
})
export const still = (s: Season) => ({ sheet: sheet(s), stream: stream(s), ledge: ledge(s), sill: sill(s), boil: boil(s) })

/** Gota comprida, de cauda fina e ponta gorda, na direção deg (90 = para baixo). */
const drip = (x: number, y: number, deg: number, long: number, wide: number) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  const p = (t: number, n: number) => `${num(x + c * long * t - s * n * wide)} ${num(y + s * long * t + c * n * wide)}`
  return `M${p(0, 0)}Q${p(0.5, 0.4)} ${p(0.72, 0.5)}Q${p(0.94, 0.4)} ${p(1, 0)}Q${p(0.94, -0.4)} ${p(0.72, -0.5)}Q${p(0.5, -0.4)} ${p(0, 0)}z`
}
// Inclinação da queda abaixo da quebra: todos os fios descem paralelos, então cada leva só precisa de um translate (o do
// Yakushima.css, FALL px para baixo).
const LEAN = -0.105
const FALL = 92
// Até onde a ponta de um fio pode descer: a espuma do poço ou, à esquerda, a laje grande.
const floorAt = (x: number) => Math.min(618, lineAt(FACE.slice(7, 10), x) - 3)
/**
 * Leva de água que se solta da soleira e cai inteira: count fios sorteados onde a estação tem água, entre y 484 e
 * 484 + spread, cada um com comprimento long e largura wide (vezes 0,5 a 1,5).
 */
export const wave = (s: Season, seed: number, count: number, spread: number, long: number, wide: number) => {
  const rnd = (k: number) => noise(seed * 97.3 + k * 3.7)
  return Array.from({ length: count }, (_, k) => {
    const u = rnd(k) * 1.1 - 0.05
    if (rnd(k + 400) * 0.9 > density(u, s)) return ''
    const room = floorAt(across(u, 505) - 11) - FALL - 484
    const length = Math.min(room, long * (0.5 + rnd(k + 600)))
    const y = 484 + rnd(k + 200) * Math.min(spread, room - length)
    return drip(across(u, 505) + (y - 505) * LEAN, y, 96, length, wide * (0.5 + rnd(k + 800)))
  }).join('')
}
/** Respingo que salta do pé: gotas em leque, viradas para cima. */
export const burst = (s: Season, seed: number) => Array.from({ length: Math.round(26 * FLOW[s]) + 8 }, (_, k) => {
  const rnd = (n: number) => noise(seed * 41.9 + k * 5.3 + n)
  const u = rnd(0) * 2 - 1
  const y = 609 - rnd(1) * 5 + Math.abs(u) * 4
  return drip(Math.max(shoreAt(y) + 3, 938 + u * (17 + 6 * FLOW[s])), y, -90 + u * 52 + (rnd(2) - 0.5) * 24,
    3 + rnd(3) * 8 * (1.1 - Math.abs(u) * 0.5), 0.7 + rnd(4) * 1.3)
}).join('')
/** Trechos com corrente própria, os quatro do rio, o degrau de cima e a soleira: [x, y] do começo, direção em graus, comprimento e largura. */
export const RUNS: [number, number, number, number, number][] = [
  [946, 624, 52, 18, 13], [956, 640, 104, 24, 8], [943, 664, 118, 26, 9], [929, 690, 146, 44, 13], [916, 444, 88, 5, 17], [954, 474, 96, 5, 12],
]
/** Riscos de espuma que descem um trecho do rio. */
export const foam = (s: Season, run: number, seed: number) => {
  const [x, y, deg, long, wide] = RUNS[run]
  const [c, n] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return Array.from({ length: Math.round(9 + 7 * FLOW[s]) }, (_, k) => {
    const rnd = (i: number) => noise(seed * 29.7 + run * 13.1 + k * 7.9 + i)
    const [a, b] = [rnd(0) * long, (rnd(1) - 0.5) * wide * (0.15 + 0.76 * Math.min(1.1, SPREAD[s]))]
    return drip(x + c * a - n * b, y + n * a + c * b, deg + (rnd(2) - 0.5) * Math.min(34, long * 2), (3 + rnd(3) * 6) * Math.min(1, long / 14),
      0.35 + rnd(4) * Math.min(1, long * 0.05))
  }).join('')
}
