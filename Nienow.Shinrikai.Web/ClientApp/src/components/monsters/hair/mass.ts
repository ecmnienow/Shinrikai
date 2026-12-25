import { noise, type Pt } from '../../battle/art'
import { clamp, lerp, mixPt, ramp } from '../body/kin'
import { BREEZE, cycle, speedAt } from './wind'

/*
 * Massa de cabelo com volume, no espaço de 200×240 do rosto. Duas guias descrevem as bordas, no sentido do caimento, e o que há
 * dentro é interpolado entre elas: fundo escuro, mechas de três tons e pontas desiguais, sulcos, fios, um anel de luz e a sombra da
 * borda que vira. A luz vem do alto, à esquerda.
 * Cada mecha é uma linha de trechos: o vento, a inclinação da cabeça e a queda só giram os trechos, que nunca mudam de comprimento, e
 * tudo o que está pintado na mecha tem lugar fixo nela e a acompanha.
 */
export type Tones = { deep: string; dark: string; body: string; light: string; strand: string; lit: string; core: string }
export type Mass = {
  /** Bordas a (de onde vem a luz) e b, da raiz à ponta, com quantos pontos precisar. */
  a: Pt[]
  b: Pt[]
  /** Quantas mechas na largura e a semente do acaso. */
  n: number
  seed: number
  /** Quanto as pontas variam de comprimento e que fração final afila. */
  ragged?: number
  taper?: number
  /** Anéis de luz: altura, espessura e força. */
  rings?: [number, number, number][]
  /** Borda que vira para a sombra e quanto; ondulação lateral das pontas; opacidade dos fios. */
  turn?: 'a' | 'b' | 'both' | 'none'
  shade?: number
  sway?: number
  fine?: number
}
export type Blow = {
  /** Quanto a rajada leva a mecha para a horizontal e quanto ela ondula por cima disso, em radianos, na ponta. */
  lift: number
  ripple: number
  /** Altura em que ela se solta do corpo, ondas ao longo dela e desencontro entre vizinhas. */
  from: number
  waves: number
  spread: number
}
/** wind é a força do vento; lean, o giro da cabeça em radianos, que o cabelo desconta para continuar a prumo; fallen, quanto ele já deitou no chão. */
export type Motion = { time: number; wind: number; lean: number; fallen: number }

/** Curva suave pelos pontos, percorrida por comprimento, para o anel de luz cair na mesma altura em todos os fios. */
export function curve(p: Pt[]) {
  const pts = p.slice(1).flatMap((c, i) => {
    const [a, b, d] = [p[i - 1] ?? p[i], p[i], p[i + 2] ?? c]
    return Array.from({ length: 14 }, (_, k): Pt => {
      const t = k / 14
      const on = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)
      return [on(0), on(1)]
    })
  }).concat([p[p.length - 1]])
  const long = [0]
  pts.slice(1).forEach(([x, y], i) => long.push(long[i] + Math.hypot(x - pts[i][0], y - pts[i][1])))
  return (t: number): Pt => {
    const want = clamp(t) * long[long.length - 1]
    const i = Math.max(1, long.findIndex((l) => l >= want))
    return mixPt(pts[i - 1], pts[i], (want - long[i - 1]) / (long[i] - long[i - 1] || 1))
  }
}

const KNOTS = 18
/** Atraso da ponta em segundos: a rajada chega primeiro à raiz. */
const LAG = 0.55
/** O vento sopra na horizontal: a mecha chega perto dela e não passa, para a ponta não virar gancho. */
const [LEVEL, SOFT] = [0.06, 0.09]
/** Direção do cabelo de quem caiu, na altura s: sai da cabeça, desce por trás do ombro e pousa no chão. */
const lyingAt = (s: number) => 0.06 + 0.27 * Math.sin(Math.PI * s ** 0.85)

type Lock = Record<'x' | 'y' | 'seg' | 'ang' | 'cx' | 'cy' | 'cos' | 'sin', Float32Array> & { mid: number; end: number; phase: number }
/** Ponto preso a uma mecha: trecho, fração dele e distância da linha do meio, em repouso. */
type Pin = [lock: number, knot: number, part: number, dx: number, dy: number]
type Layer = { lines: Pin[][]; color: string; opacity?: number; width?: number }

/** Mechas de uma massa: pose as põe num instante (sem movimento, no desenho parado) e draw as pinta. Sem blow, a massa não se solta. */
export function strandsOf({ a, b, n, seed, ragged = 0.22, taper = 0.36, rings = [], turn = 'b', shade = 0.5, sway = 0.5, fine = 1 }: Mass, c: Tones, blow?: Blow) {
  const [A, B] = [curve(a), curve(b)]
  const r = (i: number) => noise(seed * 13.7 + i)
  /** Ponto da massa: t da raiz à ponta e u de uma borda à outra. */
  const P = (t: number, u: number) => mixPt(A(t), B(t), u)
  // Mechas de largura desigual, para a massa não parecer pente.
  const cuts = [0]
  for (let i = 0; i < n; i++) cuts.push(cuts[i] + 0.6 + 0.8 * r(i + 200))
  const lanes = cuts.map((v) => v / cuts[n])
  const drift = (i: number) => (((r(i + 60) - 0.5) * sway) / n) * 2
  const locks = Array.from({ length: n }, (_, i): Lock => {
    const [mid, end] = [(lanes[i] + lanes[i + 1]) / 2, 1 - ragged * r(i + 1)]
    const p = Array.from({ length: KNOTS }, (_, k) => P((end * k) / (KNOTS - 1), mid + drift(i) * (k / (KNOTS - 1)) ** 2))
    const step = p.map(([x, y], k): Pt => { const [qx, qy] = p[k + 1] ?? p[k]; return [qx - x, qy - y] })
    const [x, y] = [Float32Array.from(p, (q) => q[0]), Float32Array.from(p, (q) => q[1])]
    return {
      mid, end, phase: (blow?.spread ?? 0) * (mid * 2.2 + 0.9 * (r(i + 900) - 0.5)), x, y,
      seg: Float32Array.from(step, ([dx, dy]) => Math.hypot(dx, dy)), ang: Float32Array.from(step, ([dx, dy]) => Math.atan2(dy, dx)),
      cx: x.slice(), cy: y.slice(), cos: new Float32Array(KNOTS).fill(1), sin: new Float32Array(KNOTS),
    }
  })
  /** Direção do meio da massa na altura de cada nó: sem vento, as mechas se juntam a ela em vez de abrir em varetas. */
  const axis = locks.map(({ end }) => Float32Array.from({ length: KNOTS }, (_, k) => {
    const t = (end * k) / (KNOTS - 1)
    const [[x0, y0], [x1, y1]] = [P(t - 0.02, 0.5), P(t + 0.02, 0.5)]
    return Math.atan2(y1 - y0, x1 - x0)
  }))

  const pin = (i: number, t: number, u: number): Pin => {
    const { x, y, end } = locks[i]
    const at = clamp((t / end) * (KNOTS - 1), 0, KNOTS - 1.001)
    const [k, part] = [Math.floor(at), at % 1]
    const [px, py] = P(Math.min(t, end), u + drift(i) * (t / end) ** 2)
    return [i, k, part, px - lerp(x[k], x[k + 1], part), py - lerp(y[k], y[k + 1], part)]
  }
  /** Quanto resta da largura da mecha na altura t. */
  const slim = (i: number, t: number) => clamp((locks[i].end - t) / (locks[i].end * taper)) ** 0.75
  const thread = (u: number, t0: number, t1: number, k: number) => {
    const i = clamp(lanes.findIndex((v) => u < v) - 1, 0, n - 1)
    const { mid, end } = locks[i]
    return Array.from({ length: k }, (_, j) => {
      const t = Math.min(end * 0.985, lerp(t0, t1, j / (k - 1)))
      return pin(i, t, mid + (u - mid) * slim(i, t))
    })
  }
  const outline = locks.map(({ mid, end }, i) => {
    const half = ((lanes[i + 1] - lanes[i]) / 2) * 1.22
    const edge = (side: number) => Array.from({ length: 11 }, (_, k) => pin(i, (end * k) / 10, mid + side * half * slim(i, (end * k) / 10)))
    return [...edge(-1), ...edge(1).reverse()]
  })
  // O fundo acaba em bico sob cada mecha, antes de elas se separarem.
  const solid = 1 - ragged - taper * 0.62
  const side = (i: number, u: number) => Array.from({ length: 10 }, (_, k) => pin(i, (solid * 0.86 * k) / 9, u))
  const under = [...side(0, 0), ...locks.flatMap(({ mid }, i) => {
    const beak = pin(i, solid * (1.02 + 0.1 * r(i + 340)), mid)
    return [pin(i, solid * (0.8 + 0.12 * r(i + 330)), lanes[i] + 0.004), beak, beak]
  }), ...side(n - 1, 1).reverse()]
  const hairs = (count: number, k: number, lo: number, hi: number) => Array.from({ length: count }, (_, i) => {
    const t0 = lo + (hi - lo) * 0.6 * r(i + k + 50)
    return thread((i + 0.2 + 0.6 * r(i + k)) / count, t0, Math.min(hi, t0 + (hi - lo) * (0.25 + 0.5 * r(i + k + 90))), 5)
  })
  // O anel acompanha a volta da cabeça e serrilha de fio em fio.
  const ring = (dense: number, scale: number, k: number) => rings.flatMap(([at, h, force], q) => Array.from({ length: Math.round(n * dense) }, (_, i) => i + k + q * 400)
    .filter((s) => r(s + 7) <= 0.35 + 0.65 * force)
    .map((s) => {
      const u = (s - k - q * 400 + 0.15 + 0.7 * r(s)) / Math.round(n * dense)
      const center = at + h * (0.5 * Math.sin(Math.PI * u) - 0.25 + (r(s + 21) - 0.5) * 0.9)
      const half = (h * scale * (0.4 + 0.9 * r(s + 33))) / 2
      return thread(u, Math.max(0.005, center - half), Math.max(0.01, center + half), 3)
    }))
  const rim = (w: number) => outline.filter((_, i) => ((turn === 'a' || turn === 'both') && locks[i].mid < w) || ((turn === 'b' || turn === 'both') && locks[i].mid > 1 - w))
  const layers: Layer[] = [
    { lines: [under], color: c.deep },
    ...[c.dark, c.body, c.light].map((color, k) => ({ lines: outline.filter((_, i) => Math.min(2, Math.floor(r(i + 120) * 3)) === k), color })),
    { lines: locks.slice(1).map(({ end }, i) => Array.from({ length: 7 }, (_, k) => pin(i + 1, 0.01 + (end * (0.72 + 0.2 * r(i + 310)) * k) / 6, lanes[i + 1]))), color: c.deep, width: 1, opacity: 0.8 },
    { lines: hairs(n * 3, 700, 0.01, 0.92), color: c.strand, width: 0.55, opacity: 0.42 * fine },
    { lines: hairs(n * 2, 900, 0.02, 0.86), color: c.lit, width: 0.42, opacity: 0.2 * fine },
    { lines: ring(6, 1.7, 1100), color: c.lit, width: 0.75, opacity: 0.42 },
    { lines: ring(5, 1, 1500), color: c.core, width: 0.42, opacity: 0.72 },
    ...[0.32, 0.2, 0.1].map((w) => ({ lines: rim(w), color: c.deep, opacity: shade * 0.36 })),
  ]

  /** Direção de um trecho, no espaço da cabeça: s é a altura na massa, e não na mecha, para as curtas e as longas dobrarem no mesmo lugar. */
  const bend = ({ lift, ripple, from, waves }: Blow, { time, wind, lean, fallen }: Motion, i: number, k: number) => {
    const { ang, end, phase } = locks[i]
    const s = (end * k) / (KNOTS - 1)
    const loose = ramp(s, from, 1) ** 1.25
    const speed = speedAt(time - LAG * s, wind)
    const apart = phase * (0.25 + 0.75 * ramp(s, 0.45, 1))
    const w = (turns: number, travel: number, p: number) => cycle(time, turns, apart * p - Math.PI * 2 * travel * s)
    // No desenho já sopra a brisa: menos que ela a mecha pende, mais que ela sobe, até um limite.
    const blown = loose * (ripple * (0.35 + 0.5 * speed) * (0.6 * w(4, waves, 1) + 0.3 * w(7, waves * 1.7, 1.6) + 0.14 * loose * w(13, waves * 2.6, 2.4)) - lift * Math.tanh(1.25 * (speed - BREEZE)))
    const gather = 1.15 * ramp(s, 0.08, 0.42) * (1 - ramp(speed, 0.35, 0.95))
    const free = lerp(ang[k], axis[i][k], gather) + blown
    const standing = loose ? LEVEL + SOFT * Math.log1p(Math.exp((free - LEVEL) / SOFT)) : free
    // Na queda a ponta, que toca o chão antes, deita primeiro.
    return lerp(standing, lyingAt(s), fallen ** (1 / (1 + 0.9 * s))) - lean * ramp(s, 0, 0.14)
  }
  return {
    pose(motion: Motion) {
      if (!blow) return
      locks.forEach((l, i) => {
        // Deitada a cabeça, o volume da nuca murcha.
        let [x, y] = mixPt([l.x[0], l.y[0]], [locks[0].x[0], locks[0].y[0]], 0.45 * motion.fallen)
        for (let k = 0; k < KNOTS; k++) {
          const angle = bend(blow, motion, i, k)
          ;[l.cos[k], l.sin[k], l.cx[k], l.cy[k]] = [Math.cos(angle - l.ang[k]), Math.sin(angle - l.ang[k]), x, y]
          x += l.seg[k] * Math.cos(angle)
          y += l.seg[k] * Math.sin(angle)
        }
      })
    },
    draw(ctx: CanvasRenderingContext2D) {
      for (const { lines, color, opacity = 1, width } of layers) {
        ctx.beginPath()
        for (const pins of lines) {
          let [qx, qy] = [0, 0]
          pins.forEach(([i, k, part, dx, dy], j) => {
            const { cos, sin, cx, cy } = locks[i]
            const [cs, sn] = [lerp(cos[k], cos[k + 1], part), lerp(sin[k], sin[k + 1], part)]
            const [x, y] = [lerp(cx[k], cx[k + 1], part) + dx * cs - dy * sn, lerp(cy[k], cy[k + 1], part) + dx * sn + dy * cs]
            // Curva pelos meios: cada ponto é controle, e a linha aberta termina nele.
            if (j === 0) ctx.moveTo(x, y)
            else if (j > 1) ctx.quadraticCurveTo(qx, qy, ...(width && j === pins.length - 1 ? [x, y] : [(qx + x) / 2, (qy + y) / 2]) as Pt)
            ;[qx, qy] = [x, y]
          })
          if (!width) {
            // Canto vivo na raiz: arredondado, ele abriria a risca entre duas massas.
            ctx.lineTo(qx, qy)
            ctx.closePath()
          }
        }
        ctx.globalAlpha = opacity
        ctx.fillStyle = ctx.strokeStyle = color
        ctx.lineWidth = width ?? 1
        if (width) ctx.stroke()
        else ctx.fill()
      }
    },
  }
}
