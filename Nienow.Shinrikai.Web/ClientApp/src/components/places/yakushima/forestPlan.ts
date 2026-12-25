import { noise, type Pt } from '../../battle/art'
import { type Crown, type Habit } from './grove'
import {
  BACK_LINE, BACK_SLABS, crownAt, FACE, FAR_LINE, fbm, GORGE, LEFT, LEFT_LINE, lineAt, RIGHT_LINE, RIGHT_SLABS, SLABS, THICKETS, W,
} from './layout'

/** Onde nasce cada copa: o relevo das encostas (esporões e grotas), as clareiras e o plantio de cada plano. */

/** Valor caro, montado só no primeiro uso. */
export const lazy = <T>(make: () => T) => {
  let made: T | undefined
  return () => (made ??= make())
}
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

/*
 * Relevo sob a luz, de -1 a 1. deg é a direção em que a encosta desce: os esporões, de uns wide px, correm nesse rumo,
 * serpenteiam, somem e se juntam (o rumo e a força deles vêm do ruído), e acende o lado voltado para o alto e a direita.
 * Por cima vão as manchas largas de luz e de sombra e, em cada uma, grupos de árvores mais altos ou mais baixos.
 */
const slope = (deg: number, wide: number, seed: number) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  const [px, py] = c > 0 ? [s, -c] : [-s, c]
  return ([x, y]: Pt) => {
    const [along, across] = [x * c + y * s, x * px + y * py]
    const turn = across / wide + (fbm(along / (wide * 2.2), across / (wide * 1.7), seed, 3) - 0.5) * 2.6
    const spur = Math.sin(turn * 2 * Math.PI) * (0.35 + 1.1 * fbm(along / 190, across / 130, seed + 9, 2))
    return clamp(spur * 0.75 + (fbm(x / 170, y / 120, seed + 31, 2) - 0.5) * 2 + (fbm(x / 52, y / 38, seed + 53, 1) - 0.5) * 1.1, -1, 1)
  }
}
const LEFT_TONE = slope(50, 128, 11)
const RIGHT_TONE = slope(150, 100, 47)
const BACK_TONE = slope(118, 76, 83)

// Clareiras de broto e bambu baixo: centro e raios.
type Glade = [number, number, number, number]
const GLADES: Glade[] = [
  [168, 556, 44, 26], [16, 388, 26, 24], [262, 160, 26, 9], [408, 214, 30, 10], [622, 432, 12, 8], [300, 170, 16, 7], [676, 330, 14, 9],
]
const RIGHT_GLADES: Glade[] = [[1180, 372, 46, 14], [1040, 404, 34, 12], [950, 430, 14, 8], [1228, 330, 40, 12]]
const inGlade = (list: Glade[], [x, y]: Pt) => list.some(([cx, cy, a, b]) => {
  const u = (x - cx) / a
  const v = (y - cy) / b
  const far = u * u + v * v
  return far < 1.25 && far < 0.75 + noise(x * 0.7 + y * 1.3) * 0.5
})

// Os poucos grupos de yamazakura (na primavera) e de folha que vira (outono e inverno) de cada encosta: centro e raios.
type Groups = { cherry: Glade[]; turning: Glade[] }
const LEFT_GROUPS: Groups = {
  cherry: [[498, 432, 30, 14], [232, 352, 34, 18], [458, 206, 20, 14]],
  turning: [[318, 330, 26, 15], [150, 470, 30, 18], [700, 330, 20, 10]],
}
const RIGHT_GROUPS: Groups = { cherry: [[948, 372, 34, 12], [1150, 432, 26, 14]], turning: [[1226, 588, 26, 15], [1192, 392, 26, 10]] }
const BACK_GROUPS: Groups = { cherry: [[838, 242, 16, 6], [1130, 176, 18, 7]], turning: [[930, 232, 14, 5]] }

type Plot = {
  box: Glade; cell: number; seed: number; glades?: Glade[]; groups?: Groups
  size: (p: Pt) => number; ok: (p: Pt, r: number) => number; tone: (p: Pt) => number
}

/*
 * Sorteia pontos e fica com os que não encostam demais nas copas já postas, sempre com o raio do lugar. ok devolve a
 * fração do raio que cabe ali (0 = não nasce nada). Devolve do fundo para a frente.
 */
const plant = ({ box: [x0, y0, x1, y1], cell, size, ok, tone, glades = [], groups, seed }: Plot): Crown[] => {
  // Casas de cell px e a vizinhança de cada uma, da mais próxima para fora: as nove do meio bastam às copas pequenas.
  const wide = Math.ceil((x1 - x0) / cell) + 5
  const ring = [0, -1, 1, -2, 2]
  const around = ring.flatMap((j) => ring.map((i) => [i, j])).sort((p, q) => Math.max(...p.map(Math.abs)) - Math.max(...q.map(Math.abs)))
  const steps = around.map(([i, j]) => j * wide + i)
  const grid = Array.from({ length: wide * (Math.ceil((y1 - y0) / cell) + 5) }, (): Crown[] => [])
  const out: Crown[] = []
  const tries = Math.round(((x1 - x0) * (y1 - y0)) / 11)
  for (let n = 0; n < tries; n++) {
    const p: Pt = [x0 + noise(seed + n * 1.37) * (x1 - x0), y0 + noise(seed + n * 2.11 + 0.5) * (y1 - y0)]
    const lit = inGlade(glades, p)
    const big = noise(seed + n * 0.77)
    const room = size(p)
    // Primeiro as árvores dominantes; no fim, o sub-bosque miúdo que fecha os vãos. O porte também muda por manchas.
    const chief = n < tries / 1100
    const under = n > tries * 0.72
    const least = room * (lit ? 0.42 : chief ? 1.5 + big * 0.4 : 0.62 * (under ? 0.5 : 0.62 + big * big * 0.62))
    const home = (Math.floor((p[1] - y0) / cell) + 2) * wide + Math.floor((p[0] - x0) / cell) + 2
    const reach = room * 2.2 < cell ? 9 : 25
    const crowded = (r: number) => {
      for (let k = 0; k < reach; k++) {
        for (const c of grid[home + steps[k]]) {
          const dx = c.x - p[0]
          const dy = (c.y - p[1]) * 1.4
          const gap = (c.r + r) * (lit ? 0.5 : 0.66)
          if (dx * dx + dy * dy < gap * gap) return true
        }
      }
      return false
    }
    // A conta barata primeiro, com o menor porte possível: quase todo ponto cai em cima de uma copa, e dispensa o ruído da mancha
    // e a medida das rochas.
    if (crowded(least * 0.5)) continue
    const full = lit || chief ? least : least * (1 + fbm(p[0] / 80, p[1] / 56, seed + 17, 2))
    if (crowded(full * 0.5)) continue
    const r = full * ok(p, full)
    if (!r || crowded(r)) continue
    // Matizes em manchas (vizinhas de mesma espécie) e uma ou outra avulsa.
    const stand = fbm(p[0] / 60, p[1] / 44, seed + 7, 2) * 0.72 + noise(seed + n * 3.3) * 0.28
    const odd = noise(seed + n * 4.7)
    const group = (['cherry', 'turning'] as const).find((name) => odd > 0.42 && groups && inGlade(groups[name], p))
    const tint = lit ? 'glade' : group ?? (odd > 0.965 ? 'shoot' : stand > 0.6 ? 'olive' : stand < 0.4 && !chief ? 'blue' : undefined)
    const kind = noise(seed + n * 5.9)
    const habit: Habit = lit ? 'shrub' : chief || group ? 'dome' : kind > 0.8 ? 'flat' : kind > 0.62 ? 'tall' : kind > 0.52 ? 'shrub' : 'dome'
    const own = clamp((group ? Math.max(0.05, tone(p)) : tone(p)) + (lit ? 0.7 : 0) + (noise(seed + n * 6.1) - 0.5) * 0.25, -0.85, 1.1)
    // Grupos de umas dez copas que se fundem numa massa só.
    const bond = chief ? 0 : group ? 0.7 : clamp((fbm(p[0] / 42, p[1] / 30, seed + 61, 1) - 0.35) * 2.6)
    const crown: Crown = { x: p[0], y: p[1], r, tone: own, tint, habit, bond }
    out.push(crown)
    grid[home].push(crown)
  }
  return out.sort((a, b) => a.y - b.y)
}

// O inside de layout para vários polígonos, com a caixa de cada um na frente e em contas soltas: são centenas de milhares de consultas.
const within = (polys: Pt[][]) => {
  const boxed = polys.map((p) => {
    const [xs, ys] = [p.map(([x]) => x), p.map(([, y]) => y)]
    return { xs, ys, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
  })
  return ([x, y]: Pt) => {
    for (const { xs, ys, x0, x1, y0, y1 } of boxed) {
      if (x <= x0 || x >= x1 || y <= y0 || y >= y1) continue
      let hit = false
      for (let i = 0, j = xs.length - 1; i < xs.length; j = i++) {
        if (ys[i] > y !== ys[j] > y && x < ((xs[j] - xs[i]) * (y - ys[i])) / (ys[j] - ys[i]) + xs[i]) hit = !hit
      }
      if (hit) return true
    }
    return false
  }
}
const onSlab = within(Object.values(SLABS))
// Trechos estreitos de rocha: a rampa, a tira e o braço da laje de cima.
const onThin = within([SLABS.ramp, SLABS.strips, [[318, 234], [350, 238], [404, 284], [412, 320], [386, 306], [340, 264]]])
const onStrip = within([SLABS.strips])
const onUpper = within([SLABS.shoulder, SLABS.upper, SLABS.strips])
// As lajes do alto a mata vai tomando: por trechos, a copa passa da borda de cima e da direita; na tira estreita, cobre tudo.
const overgrown = ([x, y]: Pt) => {
  if (!onUpper([x, y])) return false
  const hold = fbm(x / 26, y / 26, 77, 2)
  return (hold > 0.54 && !onUpper([x + 6, y - 6])) || (hold > 0.68 && onStrip([x, y]))
}
const onLeft = within([LEFT])
const onThicket = within(THICKETS)
const onRight = within(RIGHT_SLABS)
const onBack = within(BACK_SLABS)
const onFall = within([GORGE.wall, GORGE.step])
const nearRiver = ([x, y]: Pt, gap: number) => GORGE.river.some(([rx, ry, w]) => Math.hypot(x - rx, y - ry) < w + gap)
// O que os arbustos do primeiro plano tapam por inteiro não precisa de copa.
const hidden = within([
  [[-20, 585], [110, 585], [170, 640], [205, 690], [215, 740], [-20, 740]],
  [[1050, 740], [1080, 680], [1290, 672], [1290, 740]],
  [[410, 740], [420, 690], [540, 650], [640, 670], [690, 740]],
])
// Quanto da copa cabe junto de uma rocha: reach é a fração do raio que tem de ficar fora dela, maior nas tiras estreitas, que
// senão se fechariam sob as copas dos dois lados.
const PROBES: Pt[] = [[-1, 0], [1, 0], [0, -1], [0.7, -0.7], [-0.7, -0.7], [0, 0.8]]
const clear = (rock: (p: Pt) => boolean, [x, y]: Pt, r: number, reach = 0.4) =>
  rock([x, y]) ? 0 : ([1, 0.75, 0.55].find((k) => !PROBES.some(([i, j]) => rock([x + i * r * k * reach, y + j * r * k * reach]))) ?? 0)

// O trecho de FACE acima da garganta, da esquerda para a direita.
const LIP = FACE.slice(0, 5).reverse()

// A encosta esquerda é a mais escura do quadro; à beira da rocha e na crista, onde o mato pega céu, as copas acendem um pouco.
const leftTone = (p: Pt) => {
  if (onThicket(p)) return 0.1 + LEFT_TONE(p) * 0.4
  const rim = PROBES.some(([i, j]) => onSlab([p[0] + i * 13, p[1] + j * 13])) || p[1] < lineAt(LEFT_LINE, p[0]) + 11 ? 0.3 : 0
  return Math.max(-0.7, LEFT_TONE(p) * 1.15 - 0.2) + rim
}

export const LEFT_CROWNS = lazy(() => plant({
  box: [-10, -20, 905, 735], cell: 22, size: crownAt.left, tone: leftTone, glades: GLADES, groups: LEFT_GROUPS, seed: 100,
  ok: (p, r) => {
    if (p[0] < 0 || p[1] < lineAt(LEFT_LINE, p[0]) + r * 0.4 || hidden(p)) return 0
    // Só daqui para a direita o pé da encosta (FACE) limita a mata.
    if (p[0] > 780 && (!onLeft(p) || (!onThicket(p) && p[1] > lineAt(LIP, p[0]) - 2))) return 0
    if (onThicket(p)) return 0.62
    if (overgrown(p)) return 0.55
    return Math.min(clear(onSlab, p, r, 0.3), clear((q) => onThin(q) && onSlab(q), p, r, 0.7))
  },
}))
export const RIGHT_CROWNS = lazy(() => plant({
  box: [796, 170, W + 10, 735], cell: 18, size: crownAt.right, tone: (p) => RIGHT_TONE(p) * 1.1 + 0.32, glades: RIGHT_GLADES, groups: RIGHT_GROUPS, seed: 5200,
  ok: (p, r) => {
    if (p[1] < lineAt(RIGHT_LINE, p[0]) + r * 0.62 || (p[0] < 900 && p[1] > lineAt(LEFT_LINE, p[0]) + 12)) return 0
    if (p[1] > 470 && p[0] < 960) return 0
    if (hidden(p) || nearRiver(p, 16) || onFall(p)) return 0
    return clear(onRight, p, r)
  },
}))
/** As copas que encostam nas lajes da esquerda: são elas que deitam sombra na rocha. */
export const SHADING_CROWNS = lazy(() => LEFT_CROWNS().filter(({ x, y, r }) => PROBES.some(([i, j]) => onSlab([x + i * r * 1.7, y + j * r * 1.7]))))
/** As copas da encosta direita que sobem por cima da borda de baixo das lajes de lá: pintadas de novo, na frente da rocha. */
export const RIM_CROWNS = lazy(() =>
  RIGHT_CROWNS().filter(({ x, y, r }) => [[0, -1.3], [-0.6, -0.9], [0.6, -0.9]].some(([i, j]) => onRight([x + i * r, y + j * r]))),
)
// Atrás do galho do primeiro plano o morro fica na sombra: ali uma copa acesa pareceria solta entre as folhas.
const backTone = (p: Pt) => BACK_TONE(p) - 1.1 * clamp((p[0] - 1140) / 50)
export const BACK_CROWNS = lazy(() => plant({
  box: [700, 55, W + 6, 360], cell: 10, size: crownAt.back, tone: backTone, groups: BACK_GROUPS, seed: 9100,
  ok: (p, r) => {
    const foot = p[0] < 800 ? lineAt(LEFT_LINE, p[0]) : lineAt(RIGHT_LINE, p[0])
    return p[1] < lineAt(BACK_LINE, p[0]) + r * 0.6 || p[1] > foot + 6 ? 0 : clear(onBack, p, r)
  },
}))
export const FAR_CROWNS = lazy(() => plant({
  box: [636, 226, 812, 300], cell: 6, size: () => 2.6, tone: slope(110, 40, 21), seed: 12000,
  ok: (p) => (p[1] < lineAt(FAR_LINE, p[0]) + 1.4 || p[1] > lineAt(LEFT_LINE, p[0]) + 5 || (p[0] > 706 && p[1] > lineAt(BACK_LINE, p[0]) + 6) ? 0 : 1),
}))
