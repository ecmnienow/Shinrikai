import { noise } from '../../../battle/art'
import type { Pen, Pt } from '../../../scenes/cavern/brush'
import type { Act } from '../motion'
import { clamp, RAD, smooth } from '../space'
import { above, around, BEYOND, FAR_GUM, LOWER, NEAR_GUM, UPPER } from './mouth'
import { spot } from './skull'

/** O que muda a cada quadro nos detalhes: jaw e fury vêm de act; life vai a 0 na queda, e awake a 1 quando ele acorda. */
export interface Mood { t: number; act: Act; life: number; awake: number }

// ---- boca ----
/** O vão da boca, na mandíbula: do lado de lá da gengiva de lá, para a bochecha, e do lado de lá da de cá, para a língua. */
const [CHEEK, FLOOR] = [above(FAR_GUM), above(NEAR_GUM)]
const [PAST, BEHIND] = [around(BEYOND), around(LOWER)]
/** Lábio de cima e o de baixo por dentro, e a articulação da mandíbula (HINGE, em rig.ts). */
const LIP: Pt[] = [[912, 318], [930, 340], [950, 360], [972, 380], [992, 398]]
const HINGE: Pt = [907, 296]
/** Folga da boca em repouso, no meio da respiração. */
const SLACK = 2.4
/** Boca aberta, de 0 a 1. */
const gape = (jaw: number) => smooth(4, 24, jaw)

function stroke(pen: Pen, width: number, color: string, ...curves: Pt[][]) {
  pen.strokeStyle = color
  pen.lineWidth = width
  pen.beginPath()
  for (const [a, b, c] of curves) {
    pen.moveTo(...a)
    pen.quadraticCurveTo(...b, ...c)
  }
  pen.stroke()
}
/** Pregas da bochecha, que se esticam da mandíbula ao crânio quando ele abre a boca, e a goela no fundo. */
function cheek(pen: Pen, jaw: number, open: number) {
  const [cos, sin] = [Math.cos(-(jaw + SLACK) * RAD), Math.sin(-(jaw + SLACK) * RAD)]
  const raised = ([x, y]: Pt): Pt => [HINGE[0] + cos * (x - HINGE[0]) - sin * (y - HINGE[1]), HINGE[1] + sin * (x - HINGE[0]) + cos * (y - HINGE[1])]
  pen.save()
  pen.clip(CHEEK)
  pen.clip(PAST, 'evenodd')
  pen.lineCap = 'round'
  pen.globalAlpha = open
  for (let i = 0; i < 7; i++) {
    const p = spot(LIP, 0.06 + i * 0.155)
    const q = raised(spot(LIP, 0.04 + i * 0.16))
    const pull = 0.3 - 0.03 * i
    const [mx, my] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    const mid: Pt = [mx + (HINGE[0] - mx) * pull, my + (HINGE[1] - my) * pull]
    stroke(pen, 7.4 - i * 0.6, 'rgba(14,2,3,.62)', [p, mid, q])
    stroke(pen, 2.4 - i * 0.2, `rgba(${132 - i * 8},44,38,.55)`, [[p[0] + 4, p[1]], [mid[0] + 4.6, mid[1]], [q[0] + 4, q[1]]])
  }
  pen.restore()
}
/** Língua grossa de réptil, bífida: o eixo sai da goela, arqueia com a boca aberta e a ponta procura o ar. */
function tongue(pen: Pen, t: number, open: number, life: number) {
  const sway = (s: number) => life * open * s * (3.4 * Math.sin(t * 4.6 - s * 3.2) + 1.2 * Math.sin(t * 11 - s * 5))
  const axis = Array.from({ length: 11 }, (_, i): Pt => {
    const s = i / 10
    const along = -10 + (76 + 21 * open) * s
    const lift = -9 + open * (15 * Math.sin(Math.PI * s) + 38 * s ** 1.2) + sway(s)
    return [915 + 0.67 * along + 0.742 * lift, 326 + 0.742 * along - 0.67 * lift]
  })
  /** Borda da língua: k de -1, em cima, a 1. */
  const edge = (i: number, k: number): Pt => {
    const [[ax, ay], [bx, by]] = [axis[Math.max(0, i - 1)], axis[Math.min(10, i + 1)]]
    const half = ((9.8 - 0.5 * i) * k) / Math.hypot(bx - ax, by - ay)
    return [axis[i][0] - (by - ay) * half, axis[i][1] + (bx - ax) * half]
  }
  const body = (from: number, to: number, last: number) => {
    for (let i = 0; i <= last; i++) pen.lineTo(...edge(i, from))
    for (let i = last; i >= 0; i--) pen.lineTo(...edge(i, to))
  }
  const [tip, before] = [axis[10], axis[8]]
  const [dx, dy] = [(tip[0] - before[0]) * 0.95, (tip[1] - before[1]) * 0.95]
  const flick = 2.4 * life * Math.sin(t * 9)
  const prong = (k: 1 | -1): Pt => [tip[0] + dx - k * dy * 0.55 + flick * 0.4, tip[1] + dy + k * dx * 0.55 + flick]
  pen.save()
  pen.clip(FLOOR)
  pen.clip(BEHIND, 'evenodd')
  pen.lineCap = pen.lineJoin = 'round'
  pen.fillStyle = '#35120f'
  pen.beginPath()
  body(-1, 1, 10)
  pen.fill()
  for (const k of [1, -1] as const) {
    pen.fillStyle = k > 0 ? '#4c1e19' : '#57271f'
    const [root, end, fork] = [edge(9, k), prong(k), axis[10]]
    pen.beginPath()
    pen.moveTo(...root)
    pen.quadraticCurveTo(...edge(10, k * 1.1), ...end)
    pen.quadraticCurveTo(...fork, ...axis[8])
    pen.fill()
  }
  // Dorso aceso, sulco do meio, papilas e o molhado.
  pen.fillStyle = '#57271f'
  pen.beginPath()
  body(-1, 0.1, 10)
  pen.fill()
  pen.fillStyle = 'rgba(148,80,64,.5)'
  pen.beginPath()
  body(-0.88, -0.44, 9)
  pen.fill()
  stroke(pen, 1.3, 'rgba(26,4,8,.75)', [edge(1, 0), edge(5, 0.06), edge(9, 0)])
  stroke(pen, 1, 'rgba(150,72,56,.6)', [edge(2, 0.94), edge(6, 0.98), edge(10, 0.9)])
  stroke(pen, 0.9, 'rgba(30,6,10,.4)', ...[2, 4, 6, 8].map((i) => [edge(i, -0.7), edge(i, 0), edge(i, 0.8)]))
  stroke(pen, 1.5, 'rgba(240,196,176,.6)', [edge(3, -0.72), edge(4, -0.76), edge(5, -0.7)], [edge(6, -0.7), edge(7, -0.74), edge(8, -0.62)])
  pen.restore()
}
/** Fios de baba, do dente de cima ao de baixo: [de cima, de baixo, grossura, fase]. */
const DROOL: [number, number, number, number][] = [[1, 3, 1.6, 0.1], [3, 5, 2.2, 0.75], [5, 6, 2.4, 0.3]]
const SPIT = 'rgba(206,210,186,.5)'
const SHINE = 'rgba(255,255,246,.85)'
/** A matriz em que a mandíbula acabou de ser pintada: os fios nascem no crânio e terminam nela. */
let jawAt: DOMMatrix | undefined
function drool(pen: Pen, t: number, open: number) {
  const skull = pen.getTransform()
  const { a, b, c, d, e, f } = skull.inverse().multiply(jawAt)
  // Para baixo na cena, visto do crânio.
  const size = Math.hypot(skull.b, skull.d)
  const [gx, gy] = [skull.b / size, skull.d / size]
  const beads = new Path2D()
  pen.lineCap = 'round'
  for (const [up, low, width, phase] of DROOL) {
    const [x, y] = UPPER[up].axis[3]
    const [u, v] = LOWER[low].axis[3]
    const [z, w] = [a * u + c * v + e, b * u + d * v + f]
    const drop = (z - x) * gx + (w - y) * gy
    const long = Math.hypot(z - x, w - y)
    // Esticado demais, o fio afina até sumir.
    const seen = smooth(0, 9, drop) * Math.min(1, open * 2) * (1 - smooth(54, 72, long))
    if (seen < 0.05) continue
    const thin = width * Math.max(0.6, Math.min(1, 22 / long))
    const slack = 3 + long * 0.16 + 1.6 * Math.sin(t * 5 + phase * 9)
    const mid: Pt = [(x + z) / 2 + gx * slack, (y + w) / 2 + gy * slack]
    const part = (p: Pt, q: Pt, k: number): Pt => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
    const cut = (k: number): [Pt, Pt] => {
      const near = part([x, y], mid, k)
      return [near, part(near, part(mid, [z, w], k), k)]
    }
    pen.globalAlpha = seen
    stroke(pen, thin, SPIT, [[x, y - 1], mid, [z, w + 1]])
    // Junto ao dente de cima ele ainda é grosso; dali a gota desce.
    stroke(pen, thin * 1.6, SPIT, [[x, y - 1], ...cut(0.4)])
    const [, [p, q]] = cut((t * 0.55 + phase) % 1)
    beads.moveTo(p, q)
    beads.ellipse(p, q, thin * 0.75, thin * 1.35, 0, 0, 7)
  }
  pen.globalAlpha = Math.min(1, open * 2)
  pen.fillStyle = SHINE
  pen.fill(beads)
  // Pingos que engrossam na ponta do dente e caem.
  for (const [tooth, phase] of [[7, 0.2], [2, 0.65]]) {
    const [x, y] = UPPER[tooth].axis[3]
    const k = (t * 0.7 + phase) % 1
    const [hang, fall] = [9 * open * smooth(0, 0.7, k), 70 * Math.max(0, k - 0.7) ** 1.4]
    pen.globalAlpha = open * (1 - smooth(0.88, 1, k))
    if (fall === 0) stroke(pen, 1, SPIT, [[x, y - 1], [x + gx * hang * 0.5, y + gy * hang * 0.5], [x + gx * hang, y + gy * hang]])
    pen.fillStyle = SPIT
    pen.beginPath()
    pen.ellipse(x + gx * (hang + fall), y + gy * (hang + fall), 1.5, 2.1 + fall * 0.04, 0, 0, 7)
    pen.fill()
  }
  pen.globalAlpha = 1
}
/** Pintado por quadro logo depois da peça key, na matriz dela: a língua atrás dos dentes de baixo, a baba na frente de todos. */
export function alive(pen: Pen, key: string, { t, act, life }: Mood) {
  const open = gape(act.jaw)
  if (open <= 0) return
  if (key === 'jaw') {
    cheek(pen, act.jaw, open)
    tongue(pen, t, open, life)
    jawAt = pen.getTransform()
  }
  if (key === 'skull' && jawAt && life > 0.5) drool(pen, t, open)
}

// ---- olho ----
/** Íris: raios finos em volta da pupila, na elipse do olho (EYE, em paint.ts). */
/** Olho, no desenho: centro, raios e giro. */
export const EYE = { x: 935.5, y: 316.5, rx: 8.6, ry: 4.9, a: 38 }
const { rx: RX, ry: RY } = EYE
const IRIS = new Path2D()
for (let i = 0; i < 26; i++) {
  const turn = (i / 26) * 2 * Math.PI
  const at = (far: number, off: number): Pt => [RX * far * Math.cos(turn + off), RY * far * Math.sin(turn + off)]
  IRIS.moveTo(...at(0.96, -0.07))
  IRIS.lineTo(...at(0.34 + 0.3 * noise(i + 3), 0.03 * (noise(i) - 0.5)))
  IRIS.lineTo(...at(0.96, 0.07))
}
/** Pálpebra de cima (side -1) ou de baixo: de canto a canto, com a margem em edge. */
function lid(pen: Pen, side: 1 | -1, edge: number, life: number) {
  // Morto, o olho murcha e a pálpebra toma a órbita.
  const [wide, high] = [RX * (1.52 - 0.22 * life), RY * (2.1 - 0.48 * life) * side]
  pen.fillStyle = side < 0 ? '#46301d' : '#2c1c11'
  pen.beginPath()
  pen.moveTo(-wide, 0)
  pen.bezierCurveTo(-wide * 0.62, high * 1.3, wide * 0.62, high * 1.3, wide, 0)
  pen.quadraticCurveTo(0, edge * 2, -wide, 0)
  pen.fill()
  if (life < 1) {
    pen.globalAlpha = 0.6 * (1 - life)
    pen.fillStyle = '#17120c'
    pen.fill()
  }
  pen.globalAlpha = 0.4 + 0.6 * life
  // Rugas do couro, a margem grossa e a brasa que bate nela.
  const fold = (k: number): Pt[] => [[-wide * 0.8, high * 0.2], [0, edge * 2 * (1 - k) + high * 1.9 * k], [wide * 0.8, high * 0.2]]
  stroke(pen, 0.8, 'rgba(14,8,4,.45)', fold(0.3), fold(0.62))
  stroke(pen, 1.5, side < 0 ? '#80623f' : '#5e4026', [[-wide, 0], [0, edge * 2], [wide, 0]])
  pen.globalAlpha = 0.7 * life
  stroke(pen, 0.7, '#ff9a48', [[-wide * 0.7, edge * 0.5 - side * 0.5], [0, edge * 2 - side * 0.6], [wide * 0.7, edge * 0.5 - side * 0.5]])
  pen.globalAlpha = 1
}
/** Por cima do olho aceso, na matriz do crânio: íris, brilho e as pálpebras. */
export function lids(pen: Pen, { t, act, life, awake }: Mood) {
  const fury = clamp(act.fury)
  // Pisca de vez em quando, num tempo que não se repete; acuado, encara.
  const turn = Math.floor(t / 4.4)
  const since = t - turn * 4.4 - 3.6 * noise(turn + 11)
  const blink = fury < 0.4 && since > 0 && since < 0.2 ? Math.sin((Math.PI * since) / 0.2) : 0
  const shut = Math.max(blink, 1 - life, 1 - awake, 0.36 * fury, 0.2 * gape(act.jaw))
  pen.save()
  pen.translate(EYE.x, EYE.y)
  pen.rotate(EYE.a * RAD)
  pen.lineCap = 'round'
  pen.globalAlpha = life
  pen.fillStyle = 'rgba(126,30,4,.62)'
  pen.fill(IRIS)
  pen.strokeStyle = '#2e0b03'
  pen.lineWidth = 1.2
  pen.beginPath()
  pen.ellipse(0, 0, RX - 0.4, RY - 0.4, 0, 0, 7)
  pen.stroke()
  pen.fillStyle = 'rgba(255,250,232,.92)'
  pen.beginPath()
  pen.ellipse(-2.6, -1.7, 1.5, 0.9, -0.3, 0, 7)
  pen.moveTo(4.1, 1.8)
  pen.ellipse(3.4, 1.8, 0.7, 0.45, 0, 0, 7)
  pen.fill()
  pen.globalAlpha = 1
  lid(pen, 1, RY * (0.98 - 0.72 * shut), life)
  lid(pen, -1, RY * (-0.9 + 1.3 * shut), life)
  pen.restore()
}
