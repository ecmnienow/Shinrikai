import { noise, type Pt } from '../../battle/art'
import { clamp, fix, lerp, line, mixPt, p2, ramp, smooth } from '../body/kin'
import { brush, swell } from '../face/pen'
import { Hairline } from '../hair/Hairline'
import { sheetOf, type Box, type Hair } from '../hair/brushes'
import { Locks } from '../hair/Locks'
import { curve, type Motion } from '../hair/mass'
import { cycle } from '../hair/wind'

/*
 * Cabelo negro recém-saído do mar, no espaço do rosto. A água junta os fios em cordas: cheias na raiz, com vãos do meio para baixo,
 * cada uma com volume próprio (luz do luar no alto à esquerda, reflexo do mar na borda oposta) e brilho estreito e quebrado. Pesado, ele
 * só balança: pinta-se uma vez, e a cada quadro as faixas da pintura andam de lado, mais embaixo do que na raiz.
 */
export const WET = { deep: '#010307', dark: '#04090F', body: '#07111A', light: '#0C1D28', strand: '#2F6674', lit: '#6DBFC8', core: '#D2EEF0', sheen: '#1A4452' }
const SKIN_SHADE = '#6F8488'
const LIGHT: Pt = [-0.55, -0.83]

type Soaked = {
  /** Bordas a e b, da raiz à ponta, quantas cordas e a semente do acaso. */
  a: Pt[]
  b: Pt[]
  n: number
  seed: number
  /** Altura em que as cordas se separam, quanto sobra da largura delas, quanto variam de comprimento e que fração afila. */
  split: number
  keep?: number
  ragged?: number
  taper?: number
  /** Faixas de brilho: altura, espessura e força. */
  rings: [number, number, number][]
  /** Ondulação comum a todas, véu escuro sobre o que está atrás e as cordas que pingam. */
  wave?: number
  dim?: number
  drips?: number[]
}
type Rope = { at: (t: number) => Pt; w: (t: number) => number; tone: number; k: number }
type Paint = { d: string; color: string; opacity?: number }

/** Quanto a corda já se soltou das vizinhas na altura t. */
const looseAt = (split: number, t: number) => ramp(t, split * 0.6, 1)
/** Trecho de uma corda em pincel; off desloca para o lado da luz (+) ou da sombra (-) e side, para um lado fixo, em larguras dela. */
const along = (rope: Rope, t0: number, t1: number, width: (t: number, full: number) => number, off = 0, side = 0, k = 5) => brush(Array.from({ length: k }, (_, i): Pt => {
  const t = lerp(t0, t1, i / (k - 1))
  const [[x, y], u, v] = [rope.at(t), rope.at(Math.max(0, t - 0.02)), rope.at(Math.min(1, t + 0.02))]
  const long = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
  const [nx, ny] = [-(v[1] - u[1]) / long, (v[0] - u[0]) / long]
  const shift = rope.w(t) * (off * (nx * LIGHT[0] + ny * LIGHT[1]) + side)
  return [x + nx * shift, y + ny * shift]
}), (f) => width(f, rope.w(lerp(t0, t1, f))))

/** Uma massa molhada, das camadas do fundo às gotas. */
function soak({ a, b, n, seed, split, keep = 0.68, ragged = 0.3, taper = 0.34, rings, wave = 0, dim, drips = [] }: Soaked): Paint[] {
  const [A, B] = [curve(a), curve(b)]
  const r = (i: number) => noise(seed * 17.3 + i)
  const P = (t: number, u: number) => mixPt(A(t), B(t), u)
  const cuts = [0]
  for (let i = 0; i < n; i++) cuts.push(cuts[i] + 0.45 + 1.1 * r(i + 200))
  // Vizinhas se colam em grupos de uma a três, e o grupo acaba quase num bico só.
  const mids = cuts.slice(1).map((c, i) => (c + cuts[i]) / 2 / cuts[n])
  let last = 0
  const group = mids.map((_, i) => (i && r(i + 400) > 0.52 ? ++last : last))
  const ropes = mids.map((mid, i): Rope => {
    const mates = mids.filter((_, j) => group[j] === group[i])
    const pull = (mates.reduce((sum, u) => sum + u, 0) / mates.length - mid) * 0.8
    const [end, sway, phase] = [1 - ragged * r(i + 1), (0.2 + 0.45 * r(i + 60)) / n, 6.3 * r(i + 70)]
    return {
      tone: r(i + 120), k: i,
      at: (t) => {
        const loose = looseAt(split, t)
        const [x, y] = P(t * end, mid + pull * loose + sway * loose * Math.sin(phase + t * 5))
        return [x + wave * loose * Math.sin(1.2 + t * 7.5 + group[i] * 0.9), y]
      },
      w: (t) => {
        const [p, q] = [P(t * end, cuts[i] / cuts[n]), P(t * end, cuts[i + 1] / cuts[n])]
        const clump = 1.1 - (1.1 - keep) * ramp(t * end, split * 0.75, split * 1.35)
        return Math.hypot(p[0] - q[0], p[1] - q[1]) * clump * (1 + 0.13 * Math.sin(phase + t * 11)) * Math.min(1, (1 - t) / taper) ** 0.72
      },
    }
  })
  const each = (draw: (rope: Rope) => string) => ropes.map(draw).join('')
  // Fundo entre as cordas: fecha em bico antes de elas se separarem.
  const rim = (u: number) => Array.from({ length: 14 }, (_, k) => P((split * 0.92 * k) / 13, u + (0.5 - u) * ramp(k / 13, 0.66, 1)))
  const back = rim(1).reverse()
  const webs = Array.from({ length: n }, (_, i) => {
    const [u, t0] = [r(i + 600), split * (0.45 + 0.5 * r(i + 620))]
    const t1 = t0 + 0.08 + 0.16 * r(i + 640)
    return brush(Array.from({ length: 7 }, (_, k): Pt => { const t = lerp(t0, t1, k / 6); const [x, y] = P(Math.min(1, t), u); return [x + (wave + 1) * Math.sin(i + t * 9) * (k / 6), y] }), (f) => 0.8 * (1 - f) + 0.15)
  }).join('')
  const fine = (per: number, salt: number, w: number) => each((rope) => Array.from({ length: per }, (_, i) => {
    const s = rope.k * 31 + i + salt
    const t0 = 0.02 + 0.5 * r(s)
    return along(rope, t0, Math.min(0.97, t0 + 0.2 + 0.45 * r(s + 9)), (f) => w * (0.5 + r(s + 5)) * Math.sin(Math.PI * f) ** 0.7, 0, 0.84 * ((i + 0.2 + 0.6 * r(s + 3)) / per - 0.5))
  }).join(''))
  // Na crista de cada corda, um feixe de filamentos; a espessura cai com o comprimento, senão os curtos viram contas.
  const glint = (long: number, wide: number) => each((rope) => rings.map(([c, h, force], q) => [1, 0.8, 0.55, 0.4].map((size, i) => {
    const s = rope.k * 47 + q * 13 + i + 900
    if (r(s) > force) return ''
    const at = c + (r(rope.k + 40 * q + 800) - 0.5) * h * 0.7 + (r(s + 2) - 0.5) * h * 1.1 * (1.2 - size)
    const half = (h * long * size * (0.8 + 0.5 * r(s + 4))) / 2
    return along(rope, Math.max(0.01, at - half), Math.min(0.96, at + half), (f, w) => clamp(w, 3, 8) * wide * size * Math.sin(Math.PI * f), 0.44 - 0.16 * i - 0.1 * r(s + 8))
  }).join('')).join(''))
  const beads = drips.map((k) => ropes[k].at(1))
  return [
    { d: `${line(rim(0))}L${p2(back[0])}${smooth(back)}Z`, color: WET.deep },
    { d: webs, color: WET.light },
    { d: each((rope) => along(rope, 0, 1, (_, w) => w + 1.1 * Math.min(1, w), 0, 0, 11)), color: WET.deep },
    ...[WET.dark, WET.body, WET.light].map((color, k) => ({ d: ropes.filter(({ tone }) => Math.min(2, Math.floor(tone * 3)) === k).map((rope) => along(rope, 0, 1, (_, w) => w * 0.94, 0, 0, 11)).join(''), color })),
    { d: each((rope) => along(rope, 0.02, 0.96, (_, w) => w * 0.32, 0.3, 0, 8)), color: WET.sheen, opacity: 0.7 },
    { d: each((rope) => along(rope, 0, 0.98, (_, w) => w * 0.4, -0.32, 0, 8)), color: WET.deep, opacity: 0.6 },
    { d: fine(3, 300, 0.7), color: WET.strand, opacity: 0.45 },
    { d: fine(2, 500, 0.9), color: WET.deep, opacity: 0.7 },
    { d: each((rope) => along(rope, 0.12, 0.94, (f, w) => Math.min(0.8, w * 0.12) * Math.sin(Math.PI * f) ** 0.5, -0.46, 0, 8)), color: WET.strand, opacity: 0.7 },
    ...(dim ? [{ d: each((rope) => along(rope, 0, 1, (_, w) => w + 1, 0, 0, 13)), color: WET.deep, opacity: dim }] : []),
    { d: glint(1.7, 0.36), color: WET.lit, opacity: 0.45 },
    { d: glint(1.25, 0.15), color: WET.core, opacity: 0.8 },
    { d: beads.map(([x, y]) => `M${fix(x)} ${fix(y - 2.4)}q.5 2.4 2 5.5a2 2 0 0 1 -4 0q1.5 -3.1 2 -5.5Z`).join(''), color: '#8FD0DA', opacity: 0.85 },
    { d: beads.map(([x, y]) => `M${fix(x - 1.2)} ${fix(y + 2.1)}a.6 .6 0 1 0 1.2 0a.6 .6 0 1 0 -1.2 0Z`).join(''), color: WET.core },
  ]
}

const ROW = 2
/** Cabelo pintado uma vez, no tamanho da tela; from é a altura em que ele se solta da cabeça e swing, quanto a ponta balança. */
function wet(box: Box, masses: Soaked[], from: number, swing: number): Hair {
  const layers = masses.flatMap(soak).map(({ d, ...paint }) => ({ ...paint, shape: new Path2D(d) }))
  const paint = (ctx: CanvasRenderingContext2D) => layers.forEach(({ shape, color, opacity = 1 }) => {
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.fill(shape)
  })
  const copy = sheetOf(paint)
  let motion: Motion
  const [, top, , tall] = box
  return {
    box,
    still: swing === 0,
    pose: (now) => { motion = now },
    draw(ctx) {
      if (swing === 0) return paint(ctx)
      const { width, height } = ctx.canvas
      const { a: scale } = ctx.getTransform()
      const sheet = copy(ctx)
      ctx.globalAlpha = 1
      const { time, wind, lean } = motion
      for (let row = 0; row < height; row += ROW) {
        const hang = Math.max(0, row / scale + top - from)
        const s = hang / (top + tall - from)
        // Quando a cabeça pende, o cabelo continua a prumo.
        const dx = hang * Math.tan(lean) + swing * wind * s ** 1.6 * (0.7 * cycle(time, 3, -1.8 * s) + 0.3 * cycle(time, 7, -3 * s))
        ctx.drawImage(sheet, 0, row, width, ROW, dx * scale, row, width, ROW)
      }
    },
  }
}

const TOP: Pt = [114, 17]
const ROOT: Pt = [98, 59]
const FAR_CAP: Soaked = {
  a: [ROOT, [84, 61], [71, 70], [62, 83], [57, 99], [54, 122], [52, 148], [50, 180], [47, 214]],
  b: [TOP, [93, 18], [71, 28], [55, 46], [46, 70], [41, 98], [35, 130], [29, 168], [22, 206]],
  n: 6, seed: 5, split: 0.7, wave: 1.5, rings: [[0.37, 0.1, 1], [0.62, 0.07, 0.6]],
}
/** Tudo o que vem do alto se junta na raiz da barbatana, passa por cima dela e desce pela frente do ombro. */
const NEAR_CAP: Soaked = {
  a: [ROOT, [116, 57], [133, 64], [146, 79], [155, 97], [160, 121], [160, 148], [160, 184], [164, 222]],
  b: [TOP, [142, 13], [166, 17], [187, 29], [202, 50], [207, 76], [202, 102], [190, 128], [186, 160], [190, 196], [196, 230]],
  n: 9, seed: 3, split: 0.8, ragged: 0.24, wave: 1.5, rings: [[0.35, 0.09, 1], [0.68, 0.06, 0.6]],
}
/** Desce da têmpora e cai por cima do ombro, onde o braço emenda. */
const FAR_LOCK: Soaked = {
  a: [[57, 110], [54, 160], [57, 212], [59, 262], [56, 312], [54, 368], [54, 430], [54, 476]],
  b: [[43, 104], [37, 160], [36, 212], [33, 262], [28, 312], [24, 366], [24, 420], [28, 462]],
  n: 5, seed: 14, split: 0.42, keep: 0.85, ragged: 0.36, wave: 5, rings: [[0.36, 0.1, 0.8], [0.62, 0.1, 0.7]], drips: [0, 2],
}
const NEAR_LOCK: Soaked = {
  a: [[165, 140], [166, 184], [168, 226], [175, 272], [187, 318], [193, 366], [190, 420], [184, 452]],
  b: [[184, 136], [188, 184], [193, 226], [204, 272], [216, 318], [221, 364], [216, 408], [206, 440]],
  n: 5, seed: 19, split: 0.4, keep: 0.85, ragged: 0.4, wave: 5, rings: [[0.36, 0.1, 0.8], [0.64, 0.1, 0.7]], drips: [1],
}
/** Atrás do corpo: a massa pesada das costas e a do lado de lá, por trás do braço. */
const BACK: Soaked = {
  a: [[112, 40], [112, 120], [108, 190], [118, 270], [150, 350], [176, 440], [190, 540]],
  b: [[198, 44], [209, 82], [215, 140], [230, 205], [254, 280], [284, 360], [312, 440], [334, 530]],
  n: 14, seed: 27, split: 0.46, keep: 0.84, ragged: 0.22, taper: 0.26, wave: 8, rings: [[0.23, 0.05, 0.6], [0.44, 0.08, 0.8], [0.72, 0.09, 0.75]], dim: 0.34,
}
const BACK_FAR: Soaked = {
  a: [[84, 60], [86, 140], [84, 200], [72, 270], [54, 350], [40, 440], [28, 540]],
  b: [[46, 66], [33, 130], [18, 200], [-2, 270], [-22, 345], [-38, 425], [-46, 515]],
  n: 9, seed: 35, split: 0.42, keep: 0.84, ragged: 0.24, taper: 0.28, wave: 8, rings: [[0.36, 0.07, 0.6], [0.7, 0.08, 0.6]], dim: 0.42, drips: [4],
}
export const NINGYO_HAIR = {
  back: wet([-150, 30, 580, 540], [BACK, BACK_FAR], 120, 9),
  far: wet([-90, 100, 230, 400], [FAR_LOCK], 130, 8),
  near: wet([90, 130, 230, 340], [NEAR_LOCK], 160, 7),
  cap: wet([10, 5, 210, 240], [FAR_CAP, NEAR_CAP], 0, 0),
} satisfies Record<string, Hair>

/** Sombra das mechas da frente no ombro e no colo. */
const shadowOf = ({ a, b }: Soaked) => { const back = [...b].reverse(); return `${line(a)}L${p2(back[0])}${smooth(back)}Z` }
export const HairShadow = ({ combing }: { combing: boolean }) => <path d={shadowOf(NEAR_LOCK) + (combing ? '' : shadowOf(FAR_LOCK))} />

/** Fios colados na pele molhada: a sombra fina do lado de cá, o fio e a lasca de brilho. */
const STUCK: [Pt[], number][] = [
  [[[106, 53], [99.6, 63], [94, 70], [91.4, 78]], 1.8], [[[110, 50], [103.6, 62], [98.6, 72], [97.4, 80], [98.8, 87]], 3.6],
  [[[125, 55], [125.6, 66], [122.4, 74], [122.8, 80]], 1.7], [[[140, 66], [148.6, 84], [151.6, 102], [148.4, 120], [143, 136], [143.4, 150], [147, 159]], 3.2],
]
/** De 25% para baixo o cabelo cai sobre o rosto. */
const PLASTERED: [Pt[], number][] = [
  [[[96, 54], [88, 74], [85, 96], [88, 120], [94, 144], [93, 166]], 4.2], [[[118, 54], [127, 76], [129, 100], [124, 126], [126, 150], [131, 172]], 3.8],
]
const Stuck = ({ p, w }: { p: Pt[]; w: number }) => (
  <g>
    <path d={brush(p.map(([x, y]): Pt => [x + 0.9, y + 0.6]), (t) => (w + 0.7) * (1 - 0.8 * t))} fill={SKIN_SHADE} opacity={0.5} />
    <path d={brush(p, (t) => w * (1 - t) ** 0.6 + 0.25)} fill={WET.body} />
    <path d={brush(p.slice(1, -1).map(([x, y]): Pt => [x - w * 0.12, y]), swell(w * 0.26, 0.4))} fill={WET.lit} opacity={0.75} />
  </g>
)

const EDGE: Pt[] = [[56, 104], [61, 85], [71, 71], [84, 62], [98, 60], [116, 58], [133, 65], [146, 80], [155, 98], [160, 122]]
const ROOTS = brush([[97, 60], [104, 45], [109, 32], [115, 17]], (t) => 6 - 3 * t)
const SCALP = brush([[98.4, 58.6], [102, 51], [105, 43], [107.6, 37]], swell(1.1, 0.25))
export const BackHair = () => <Locks id="back" hair={NINGYO_HAIR.back} />
/** Por cima do rosto. combing: na isca a mecha de lá está no pente (CombedLock); plastered: o cabelo cai sobre o rosto. */
export const FrontHair = ({ combing, plastered }: { combing: boolean; plastered: boolean }) => (
  <g>
    <Hairline p={EDGE} hair={WET.body} skin={SKIN_SHADE} seed={8} />
    {[...STUCK, ...(plastered ? PLASTERED : [])].map(([p, w]) => <Stuck key={p[0][0]} p={p} w={w} />)}
    {!combing && <Locks id="far" hair={NINGYO_HAIR.far} />}
    <Locks id="near" hair={NINGYO_HAIR.near} />
    <Locks id="cap" hair={NINGYO_HAIR.cap} />
    <path d={ROOTS} fill={WET.deep} opacity={0.5} />
    <path d={SCALP} fill="#9FB2B4" opacity={0.4} />
  </g>
)

/** Sombra de contato no pé dos chifres e as mechas que sobem por cima deles e do grampo, para nascerem de dentro do cabelo. */
const SOCKETS: Pt[] = [[89.5, 36], [142.5, 31]]
export const HornSockets = () => SOCKETS.flatMap(([x, y]) => [9, 6, 3].map((w) => <path key={`${x} ${w}`} d={brush([[x - 14, y - 8], [x - 10, y + 0.6], [x, y + 3], [x + 10, y + 0.6], [x + 14, y - 8]], swell(w))} fill={WET.deep} opacity={0.4} />))
const TUFTS: [Pt[], number][] = [
  [[[72, 40], [80, 37.6], [89, 38.6], [99, 36]], 3.4], [[[74, 43], [84, 41], [94, 41.4], [103, 38]], 2.6], [[[125, 33], [134, 32], [143, 34.4], [153, 34]], 3.4],
  [[[128, 36.4], [138, 35.6], [148, 38], [157, 39]], 2.6], [[[167, 20], [175, 23], [184, 29.6], [192, 39]], 4.4],
]
export const Tufts = ({ horned }: { horned: boolean }) => TUFTS.slice(horned ? 0 : 4).map(([p, w]) => (
  <g key={p[0][0]}>
    <path d={brush(p, swell(w, 0.45))} fill={WET.dark} />
    <path d={brush(p.map(([x, y]): Pt => [x - 0.5, y - 0.6]), swell(w * 0.4, 0.4))} fill={WET.sheen} />
  </g>
))
