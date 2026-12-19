import { add, blob, noise, num, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { AXIS_N, AXIS_W, ground, HALL, on, P, PALETTE, SNOW, SNOW_SHADE, STAGE, WINGS, type Season } from './layout'

/**
 * Butai, o palco do Kiyomizu-dera, e o que o sustenta. Por baixo, a estrutura kakezukuri (construção suspensa): pilares
 * de keyaki de 80 cm e 16 faces, cada um sobre a sua pedra (soseki), ligados por vigas nuki que os atravessam nas duas
 * direções e são travadas com cunhas (kusabi), sem um prego; cada ponta de nuki que sai do pilar leva em cima uma
 * tabuinha que a protege da chuva. O chão sobe em patamares com muros de arrimo de pedra seca, e as fileiras de dentro
 * são mais curtas e ficam na sombra do piso. Por cima, as vigas de cabeça, os barrotes e o piso de tábuas de hinoki que
 * correm de sul a norte, e os guarda-corpos (kōran) de pilaretes com giboshi de bronze.
 *
 * Tudo sai da projeção P(w, n, h) do layout. Stage é desenhado debaixo das pessoas; StageRail, por cima delas, só com
 * os guarda-corpos das bordas sul e leste. Nada anima: a estação muda só cores e opacidades.
 */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const each = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
const shape = (pts: Pt[]) => `${line(pts)}Z`
// De a até b (inclusive), de step em step.
const span = (a: number, b: number, step: number) => Array.from({ length: Math.floor((b - a) / step + 1e-6) + 1 }, (_, i) => a + i * step)
const dot = (p: Pt) => `M${pt(p)}h.01`

/*
 * Faces planas, cada uma com as suas duas coordenadas: nas viradas para o sul, w e a altura; nas viradas para o leste,
 * n e a altura; nos tampos (o piso, os patamares, o lado de cima das vigas), w e n. Como a projeção é afim, o que se
 * escreve numa face sai projetado sem distorcer.
 */
type Face = (u: number, v: number) => Pt
const south = (n: number): Face => (w, h) => P(w, n, h)
const east = (w: number): Face => (n, h) => P(w, n, h)
const deck = (h = 0): Face => (w, n) => P(w, n, h)
const quad = (f: Face, u0: number, u1: number, v0: number, v1: number) => shape([f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)])
const seg = (f: Face, u0: number, v0: number, u1: number, v1: number) => `M${pt(f(u0, v0))}L${pt(f(u1, v1))}`

// Caminhos acumulados por nome (um por cor), para centenas de peças saírem em poucos elementos.
type Sink = ReturnType<typeof sink>
function sink() {
  const parts: Record<string, string[]> = {}
  return {
    put: (key: string, ...d: string[]) => {
      (parts[key] ??= []).push(...d)
    },
    d: (key: string) => parts[key]?.join('') ?? '',
  }
}
// O que se vê de uma peça em caixa: a face sul (S), a face leste (E, a do lado de w menor) e o tampo (T).
const solid = (to: Sink, key: string, w0: number, w1: number, n0: number, n1: number, h0: number, h1: number) => {
  to.put(`${key}S`, quad(south(n0), w0, w1, h0, h1))
  to.put(`${key}E`, quad(east(w0), n0, n1, h0, h1))
  to.put(`${key}T`, quad(deck(h1), w0, w1, n0, n1))
}

// Folha de bordo caída: estrela de cinco pontas achatada; a pétala de cerejeira é uma gota pequena.
const leaf = ([x, y]: Pt, r: number, rot: number) => shape(Array.from({ length: 10 }, (_, i): Pt => {
  const a = rot + (i * Math.PI) / 5
  const k = i % 2 ? 0.42 : 1
  return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.6]
}))
const petal = (c: Pt, r: number, seed: number) => blob(c, r, r * 0.5, seed, 0.25, noise(seed) * 180)
// Fronde de samambaia: a ráquis em arco a partir de c e as pinas em espinha, cada vez mais curtas.
function frond(c: Pt, len: number, a: number, seed: number) {
  const at = (t: number): Pt => [c[0] + Math.cos(a) * len * t, c[1] - Math.sin(a) * len * t + len * 0.45 * t * t]
  return line(samples(5).map(at)) + each(5, (i) => {
    const [x, y] = at((i + 1) / 6)
    const r = len * 0.3 * (1 - i / 7) * (0.8 + noise(seed + i) * 0.4)
    return `M${num(x - Math.sin(a) * r)} ${num(y - Math.cos(a) * r * 0.7)}L${num(x)} ${num(y)}L${num(x + Math.sin(a) * r)} ${num(y + Math.cos(a) * r * 0.7 + 0.4)}`
  })
}
const fern = (c: Pt, r: number, seed: number) => each(5, (k) => frond(c, r * (0.6 + noise(seed + k) * 0.6), 0.35 + (k / 4) * 2.4 + (noise(seed + k * 3) - 0.5) * 0.3, seed + k * 11))

// Cores da parte, por estação (primavera, verão, outono, inverno).
// Keyaki sem pintura, prateado e castanho de séculos de chuva; a madeira nova dos reparos ainda é clara.
const KEYAKI = ['#77604C', '#6E5844', '#7C5A3E', '#665A52']
const NEW_WOOD = ['#C0A27C', '#BC9E74', '#CC9E66', '#B09C88']
// Hinoki do piso, cinza-prateado, mais quente na luz do outono e mais frio no inverno.
const HINOKI = ['#B3AA9A', '#BDB49E', '#BCA686', '#A6A7A8']
const HINOKI_PALE = ['#D2CABA', '#DED6BE', '#DCC6A2', '#C4C6CA']
const HINOKI_DARK = ['#8A8172', '#8E8672', '#8C785E', '#7E8086']
const STONE = PALETTE.stone
const STONE_DARK = PALETTE.stoneDark
const EARTH = ['#4A4234', '#3E3A2C', '#4C3C2A', '#46443E']
// Sombra e ar debaixo do piso: cada fileira para dentro leva mais um véu desta cor.
const AIR = ['#2A2C40', '#1C2638', '#3A2A26', '#2C3650']
const VEIL = [0.3, 0.36, 0.3, 0.24]
// Força do sol nas arestas acesas e nas sombras projetadas.
const LIT = [0.5, 0.8, 0.65, 0.3]
const MOSS = PALETTE.moss
const MOSS_ALPHA = [0.75, 0.95, 0.7, 0.45]
const FERN = ['#7CB04C', '#4C8A38', '#A8963E', '#74704E']
const FALLEN = ['#B02414', '#E05A1C', '#EAA62C']
const PETAL = '#FADCE4'
// Bronze dos giboshi, com o verde da pátina.
const BRONZE = ['#5A7466', '#527064', '#62725A', '#5C7074']

/*
 * Grade dos pilares. Colunas de 3 em 3 m em w, de uma ponta à outra das alas; fileiras de BAY em BAY m em n, a partir
 * da borda da frente do palco. Debaixo das alas a primeira fileira é a de WING_ROW: o metro da frente do piso delas fica
 * em balanço sobre as pontas das vigas. Ao pé do salão (n = 10) o chão já está a 1 m do piso e não há pilar.
 */
const [EAST, WEST] = WINGS
const BAY = 2.5
const WING_ROW = 5
const COLS = span(EAST.w0, WEST.w1, 3)
const TIERS = [10, 7.5, 5, 2.5, 0]
const ROWS = TIERS.slice(1)
const inStage = (w: number) => w >= STAGE.w0 && w <= STAGE.w1
const rowCols = (n: number) => COLS.filter((w) => inStage(w) || n >= WING_ROW)
const frontRow = (w: number) => (inStage(w) ? 0 : WING_ROW)
// Até onde o piso vai para o norte: um pouco para dentro do salão, que o cobre.
const N1 = HALL.n0 + 0.4

/*
 * Pilar: raio R, do topo HEAD (onde assentam as vigas de cabeça) até a pedra de BASE m. Um círculo deitado sai da
 * projeção como elipse inclinada: rim(r, t) é o ponto do contorno, com t de 0 (o limbo esquerdo) a 1 (o direito) pelo
 * lado de quem olha e de 1 a 2 por trás. As 16 faces dão 8 à vista, cada uma entre dois t seguidos de oitavo em oitavo.
 */
const R = 0.4
const BASE = 0.25
const HEAD = -0.95
const A0 = Math.atan2(-AXIS_N[0], -AXIS_W[0])
const rim = (r: number, t: number): Pt => {
  const a = A0 - Math.PI * t
  return [r * (AXIS_W[0] * Math.cos(a) + AXIS_N[0] * Math.sin(a)), r * (AXIS_W[1] * Math.cos(a) + AXIS_N[1] * Math.sin(a))]
}
const arc = (c: Pt, r: number, t0 = 0, t1 = 1, n = 8) => samples(n).map((t) => add(c, rim(r, lerp(t0, t1, t))))
const disc = (c: Pt, r: number) => shape(arc(c, r, 0, 2, 16))
const drum = (w: number, n: number, h0: number, h1: number, r: number) => shape([...arc(P(w, n, h1), r), ...arc(P(w, n, h0), r).reverse()])
// A pele do pilar como face: t ao redor (0 a 1) e a altura.
const skin = (w: number, n: number): Face => (t, h) => add(P(w, n, h), rim(R, t))
// Tom de cada face à vista, da esquerda (virada para o sol do sul-sudoeste) para a direita (na sombra, com um resto de
// luz rebatida no limbo).
const FACET = [1.2, 1.3, 1.16, 0.98, 0.8, 0.66, 0.56, 0.6]

/*
 * Nuki. As leste-oeste passam nos níveis LEVELS (o eixo, em m abaixo do piso); as norte-sul passam DROP m abaixo de
 * cada uma, porque as duas não cabem na mesma altura dentro do pilar. Cada fileira só tem os níveis que ficam acima do
 * seu chão: seis na da frente, um na última. Meia altura NH, meia espessura NT; CUT é onde a face da nuki some dentro
 * do pilar (do lado leste dele esse ponto fica à vista, por cima da face da direita).
 */
const LEVELS = [-2.2, -4.2, -6.2, -8.2, -10.1, -11.9]
const DROP = 0.5
const NH = 0.2
const NT = 0.11
const CUT = Math.sqrt(R * R - NT * NT)
const TIP = 0.95
const ewLevels = (n: number) => LEVELS.filter((h) => h - NH > ground(n) + 0.45)
const nsLevels = (n: number) => LEVELS.map((h) => h - DROP).filter((h) => h - NH > ground(n) + 0.35)
// Cunha (kusabi) batida por cima da nuki, rente ao pilar: u0 é o lado do pilar, u1 a ponta fina.
const wedge = (f: Face, u0: number, u1: number, h: number) => shape([f(u0, h), f(u1, h), f(u1, h + 0.05), f(u0, h + 0.15)])

/*
 * Muro de arrimo de pedra seca numa face, de h1 (o topo) para baixo até h0: fiadas de altura irregular, pedras de
 * comprimento variado com os cantos tortos, em três tons sobre o escuro das juntas; algumas com a aresta de cima acesa
 * e, mais para o pé, cada vez mais musgo.
 */
function drystone(to: Sink, f: Face, u0: number, u1: number, h0: number, h1: number, seed: number) {
  for (let h = h1, c = 0; h > h0; c++) {
    const ch = 0.26 + noise(seed + c * 13) * 0.18
    for (let u = u0 - noise(seed + c * 7) * 0.5, k = 0; u < u1; k++) {
      const q = seed + c * 173 + k * 7
      const cw = 0.35 + noise(q) * 0.65
      const j = (i: number) => (noise(q + i) - 0.5) * 0.09
      const [a, b] = [Math.max(u0, u + 0.04), Math.min(u1, u + cw - 0.04)]
      if (b > a + 0.12) {
        to.put(`stone${Math.floor(noise(q + 9) * 3)}`, shape([f(a, h - 0.03 + j(1)), f(b, h - 0.03 + j(2)), f(b + j(3) / 2, h - ch + 0.03 + j(4)), f(a + j(5) / 2, h - ch + 0.03 + j(6))]))
        if (noise(q + 10) < 0.3) to.put('stoneLit', seg(f, a + 0.06, h - 0.05, b - 0.06, h - 0.05))
        if (noise(q + 11) < 0.05 + 0.4 * ((h1 - h) / (h1 - h0)) ** 2) to.put('moss', blob(f((a + b) / 2, h - ch * noise(q + 12)), 1 + noise(q + 13) * 2.4, 0.7 + noise(q + 14) * 1.1, q, 0.5))
        // Tufo de samambaia ou de capim saindo de uma junta.
        if (noise(q + 15) < 0.035) to.put('fern', fern(f(a, h - ch), 3 + noise(q + 16) * 3, q))
      }
      u += cw
    }
    h -= ch
  }
}

/*
 * Patamar de cada fileira: o tampo de lajes onde assentam as pedras dos pilares, o muro de arrimo que o sustenta pela
 * frente (com a fiada de capeamento) e o flanco leste. APRON é quanto o patamar passa da estrutura para os lados. Os de
 * trás (das alas para dentro) são mais largos; o muro da fileira das alas, fora da sombra do palco, desce a encosta
 * inteira dos dois lados.
 */
const APRON = 1.6
// Sombra de um ponto a 1 m do chão: quanto ela cai em w (negativo: para leste) e em n.
const SUN: Pt = [-0.35, 0.75]
function tier(r: number, k: number) {
  const to = sink()
  const wide = r >= WING_ROW
  const [wa, wb] = wide ? [EAST.w0 - APRON, WEST.w1 + APRON] : [STAGE.w0 - APRON, STAGE.w1 + APRON]
  const g = ground(r)
  const [n0, n1] = [r ? r - 1 : -APRON, r === 10 ? 10.6 : r + 1.5]
  const drop = r ? 3.1 : 5
  const seed = 5000 + k * 900
  const top = deck(g)
  const walls: [Face, number, number, number][] = [[south(n0), wa, wb, drop], [east(wa), n0, n1, wide ? 8 : drop]]
  if (r === WING_ROW) walls.push([south(n0), wa, STAGE.w0 - APRON, 8], [south(n0), STAGE.w1 + APRON, wb, 8])
  walls.forEach(([f, u0, u1, d], i) => {
    to.put(i === 1 ? 'flank' : 'wall', quad(f, u0, u1, g - d, g))
    drystone(to, f, u0, u1, g - d, g - 0.24, seed + i * 211)
  })
  // Capeamento: pedras compridas e chatas no alto do muro, com as juntas.
  to.put('coping', quad(south(n0), wa, wb, g - 0.24, g), quad(east(wa), n0, n1, g - 0.24, g))
  to.put('copingJoints', span(wa + 0.4, wb, 1).map((w, i) => seg(south(n0), w + noise(seed + i) * 0.5, g - 0.24, w + noise(seed + i) * 0.5, g)).join(''))
  to.put('copingLit', seg(top, wa, n0, wb, n0))
  to.put('top', quad(top, wa, wb, n0, n1))
  // Lajes: duas ou três fiadas ao longo do patamar, com as juntas desencontradas.
  const rows = span(n0, n1, (n1 - n0) / 3)
  rows.slice(1, -1).forEach((n) => to.put('slabs', seg(top, wa, n, wb, n)))
  rows.slice(0, -1).forEach((n, i) => {
    for (let w = wa + noise(seed + i * 5) * 1.2, c = 0; w < wb; c++) {
      to.put('slabs', seg(top, w, n, w, rows[i + 1]))
      if (noise(seed + i * 77 + c) < 0.3) to.put(noise(seed + i * 79 + c) < 0.5 ? 'slabPale' : 'slabDark', quad(top, w + 0.05, Math.min(wb, w + 0.9), n + 0.04, rows[i + 1] - 0.04))
      w += 0.9 + noise(seed + i * 31 + c) * 0.9
    }
  })
  // Ao pé do muro de trás, onde a água fica: musgo, samambaias e o que o vento junta.
  span(wa + 0.3, wb - 0.3, 0.45).forEach((w, i) => {
    const q = seed + 300 + i * 9
    const c = top(w + noise(q) * 0.4, n1 - 0.05 - noise(q + 1) * 0.35)
    if (noise(q + 2) < 0.75) to.put('moss', blob(c, 1.6 + noise(q + 3) * 3, 0.8 + noise(q + 4) * 0.9, q, 0.5))
    if (noise(q + 5) < 0.16) to.put('fern', fern(c, 3.5 + noise(q + 6) * 3.5, q))
  })
  // Musgo nas juntas das lajes.
  each(Math.round((wb - wa) * 2.2), (i) => {
    const q = seed + 500 + i * 5
    to.put('moss', blob(top(lerp(wa, wb, noise(q)), lerp(n0, n1, noise(q + 1))), 0.8 + noise(q + 2) * 1.8, 0.4 + noise(q + 3) * 0.6, q, 0.5))
    return ''
  })
  // Folhas e pétalas caídas: mais onde o patamar fica a céu aberto (a frente do primeiro e as pontas dos de trás).
  each(Math.round((wb - wa) * (r ? 1.2 : 4)), (i) => {
    const q = seed + 700 + i * 7
    const c = top(lerp(wa, wb, noise(q)), lerp(n0, r ? n1 : -0.2, noise(q + 1) ** (r ? 1 : 0.7)))
    to.put(`leaf${i % 3}`, leaf(c, 0.9 + noise(q + 2) * 0.8, noise(q + 3) * 6))
    to.put('petals', petal(add(c, [noise(q + 4) * 6 - 3, noise(q + 5) * 2 - 1]), 0.6 + noise(q + 6) * 0.5, q))
    return ''
  })
  // Neve: só onde o céu a alcança. Na frente do primeiro patamar, em manta; nos outros, um resto soprado nas pontas.
  const open: [number, number, number, number][] = r ? [[wa, wa + 1.3, n0, n1], [wb - 1.3, wb, n0, n1]] : [[wa, wb, n0, -0.45]]
  if (r === WING_ROW) open.push([wa, STAGE.w0 - APRON - 0.2, n0, n0 + 0.8], [STAGE.w1 + APRON + 0.2, wb, n0, n0 + 0.8])
  open.forEach(([w0, w1, a, b], i) => {
    each(Math.ceil((w1 - w0) * 1.6), (j) => {
      const q = seed + 800 + i * 131 + j * 3
      to.put('snow', blob(top(lerp(w0, w1, (j + noise(q)) / ((w1 - w0) * 1.6)), lerp(a, b, 0.2 + noise(q + 1) * 0.6)), 5 + noise(q + 2) * 4, 1.4 + noise(q + 3) * 1.2, q, 0.35, 9))
      return ''
    })
    to.put('snowLip', seg(top, w0, a, w1, a))
  })
  // Sombra que cada pilar da frente deita no primeiro patamar e, dobrando, no muro logo atrás.
  if (!r) {
    rowCols(0).forEach((w) => {
      const [dw, dn] = [SUN[0] * (n1 / SUN[1]), n1]
      to.put('cast', shape([top(w + R, 0), top(w - R, 0), top(w - R + dw, dn), top(w + R + dw, dn)]), quad(south(n1), w - R + dw, w + R + dw, g, g + 3))
    })
  }
  return to
}
const TIER_ART = TIERS.map(tier)

/*
 * Uma fileira de pilares e o que passa por ela. A ordem de pintura segue a profundidade: as pedras e os pilares; as
 * nuki norte-sul que saem deles para trás (até a fileira seguinte ou, as de baixo, até o muro); as nuki leste-oeste, de
 * pilar a pilar; as pontas salientes com as tabuinhas; a viga de cabeça por cima.
 */
function row(n: number) {
  const to = sink()
  const cols = rowCols(n)
  const [wa, wb] = [cols[0], cols[cols.length - 1]]
  const foot = ground(n) + BASE
  const deep = n + BAY <= ROWS[0] ? nsLevels(n + BAY) : []
  const lit = south(n - NT)
  cols.forEach((w, ci) => {
    const q = 900 + w * 37 + n * 113
    const f = skin(w, n)
    to.put('baseSide', drum(w, n, ground(n), foot, 0.64))
    to.put('baseTop', disc(P(w, n, foot), 0.64))
    to.put('baseLit', line(arc(P(w, n, foot), 0.64, 0.05, 0.6)))
    // A pedra é talhada a ponteiro, e algumas racharam com o peso e o gelo.
    to.put('baseChisel', each(6, (i) => dot(add(P(w, n, ground(n) + 0.05 + noise(q + 200 + i) * 0.15), rim(0.64, 0.1 + noise(q + 210 + i) * 0.8)))))
    if (noise(q + 220) < 0.3) to.put('baseCrack', line([add(P(w, n, foot), rim(0.64, 0.4)), add(P(w, n, foot - 0.12), rim(0.64, 0.45)), add(P(w, n, ground(n)), rim(0.64, 0.42))]))
    to.put('baseMoss', blob(add(P(w, n, ground(n) + 0.1), rim(0.64, 0.2 + noise(q) * 0.6)), 1.6 + noise(q + 1) * 2, 0.9, q, 0.5))
    FACET.forEach((_, k) => to.put(`facet${k}`, shape([f(k / 8, HEAD), f((k + 1) / 8, HEAD), f((k + 1) / 8, foot), f(k / 8, foot)])))
    // Arestas entre as faces: as da esquerda pegam luz.
    to.put('arris', each(3, (k) => seg(f, (k + 1) / 8, HEAD, (k + 1) / 8, foot)))
    // Veios: riscos ao comprido, claros e escuros.
    each(12, (i) => {
      const [t, h0] = [0.04 + noise(q + i * 3) * 0.92, lerp(foot, HEAD - 1, noise(q + i * 3 + 1))]
      to.put(i % 3 ? 'grainDark' : 'grainLight', seg(f, t, h0, t + (noise(q + i * 3 + 2) - 0.5) * 0.03, Math.min(HEAD, h0 + 0.6 + noise(q + i * 5) * 2.8)))
      return ''
    })
    // Rachas de secagem (hiware): fendas compridas que serpenteiam um pouco.
    each(2, (i) => {
      const [t, h0, len] = [0.15 + noise(q + 50 + i) * 0.7, lerp(foot + 0.5, HEAD - 3, noise(q + 52 + i)), 1.2 + noise(q + 54 + i) * 2.2]
      to.put('cracks', line(samples(4).map((u, j) => f(t + (noise(q + 56 + i * 9 + j) - 0.5) * 0.05, Math.min(HEAD, h0 + len * u)))))
      return ''
    })
    // Nó: o olho de um galho cortado.
    if (noise(q + 60) < 0.5) to.put('knots', blob(f(0.2 + noise(q + 61) * 0.6, lerp(foot + 1, HEAD - 1, noise(q + 62))), 0.9, 1.3, q, 0.3))
    // Sombra das vigas e do piso no alto do pilar, e a umidade que sobe do chão no pé.
    to.put('headShade', shape([f(0, HEAD), f(1, HEAD), f(1, HEAD - 1.5), f(0.5, HEAD - 1.2), f(0, HEAD - 0.8)]))
    to.put('damp', shape([f(0, foot + 0.7 + noise(q + 70) * 0.7), f(0.5, foot + 0.5 + noise(q + 71) * 0.7), f(1, foot + 0.8 + noise(q + 72) * 0.6), ...samples(4).map((t) => f(1 - t, foot))]))
    to.put('footMoss', each(3, (i) => blob(f(0.1 + noise(q + 80 + i) * 0.8, foot + 0.1 + noise(q + 83 + i) * 0.5), 1 + noise(q + 86 + i) * 1.4, 0.8 + noise(q + 89 + i), q + i, 0.5)))
    /*
     * Reparo (netsugi): o pé apodrecido cortado e trocado por madeira nova, emendado em kanawa-tsugi, a junta em degrau
     * travada por uma cavilha. Só nos pilares altos, um em cada quatro.
     */
    if (noise(q + 90) < 0.27 && HEAD - foot > 4) {
      const hj = foot + 1.4 + noise(q + 91) * 2
      const joint = [f(0, hj + 0.16), f(0.44, hj + 0.16), f(0.56, hj - 0.16), f(1, hj - 0.16)]
      to.put('repair', shape([...joint, ...samples(4).map((t) => f(1 - t, foot))]))
      to.put('repairJoint', line(joint))
      to.put('pegs', dot(f(0.5, hj)), dot(f(0.3, hj + 0.12)))
    }
    // Nuki norte-sul, do pilar para trás.
    nsLevels(n).forEach((h, li) => {
      const far = deep.includes(h) ? n + BAY - CUT : n + 1.5
      to.put('nsE', quad(east(w - NT), n + CUT, far, h - NH, h + NH))
      to.put('nsT', quad(deck(h + NH), w - NT, w + NT, n + CUT, far))
      to.put('kusabi', wedge(east(w - NT), n + CUT, n + CUT + 0.32, h + NH))
      // Escorrido da chuva no pilar, por baixo de onde a nuki entra.
      to.put('stains', each(3, (i) => seg(f, 0.3 + i * 0.05, h - NH, 0.3 + i * 0.05 + (noise(q + li * 7 + i) - 0.5) * 0.03, h - NH - 0.4 - noise(q + li * 9 + i) * 1.1)))
      if (n !== frontRow(w)) return
      /*
       * Na fileira da frente a nuki norte-sul acaba numa ponta saliente (hana) virada para quem olha: o topo cortado, o
       * lado leste, a cunha, e em cima a tabuinha, mais larga que a viga, com o pingadeiro.
       */
      solid(to, 'stub', w - NT, w + NT, n - TIP, n - CUT, h - NH, h + NH)
      solid(to, 'cover', w - 0.3, w + 0.3, n - TIP - 0.1, n - 0.4, h + NH, h + NH + 0.08)
      to.put('kusabi', wedge(east(w - NT), n - CUT, n - CUT - 0.3, h + NH))
      to.put('rings', dot(south(n - TIP)(w, h)))
      to.put('stubDrip', seg(south(n - TIP), w, h - NH, w, h - NH - 0.25))
      to.put('coverSnow', blob(P(w, n - 0.75, h + NH + 0.16), 3.6, 1.5, q + li, 0.3, 8))
      if (noise(q + li * 13) < 0.3) to.put(`leaf${li % 3}`, leaf(P(w + noise(q + li) * 0.3 - 0.15, n - 0.7, h + NH + 0.1), 1.2, noise(q + li * 3) * 6))
      if (noise(q + li * 17) < 0.45) to.put('petals', petal(P(w + noise(q + li) * 0.3 - 0.15, n - 0.7, h + NH + 0.1), 0.8, q + li))
    })
    // Nuki leste-oeste: o trecho até o pilar seguinte (a oeste) e, nos pilares das pontas, a ponta saliente.
    ewLevels(n).forEach((h, li) => {
      const next = cols[ci + 1]
      const [top, bot] = [h + NH, h - NH]
      to.put('stains', each(3, (i) => seg(f, 0.8 + i * 0.05, bot, 0.8 + i * 0.05, bot - 0.5 - noise(q + li * 11 + i) * 1.4)))
      if (next) {
        const [a, b] = [w + CUT, next - CUT]
        to.put('ewS', quad(lit, a, b, bot, top))
        to.put('ewT', quad(deck(top), a, b, n - NT, n + NT))
        to.put('ewUnder', seg(lit, a, bot + 0.03, b, bot + 0.03))
        to.put('kusabi', wedge(lit, a, a + 0.32, top), wedge(lit, b, b - 0.32, top))
        // Veios ao comprido, o escorrido da chuva e a emenda (em algumas) no meio do vão.
        to.put('ewGrain', each(2, (i) => seg(lit, a + noise(q + li * 5 + i) * 0.6, lerp(bot, top, 0.25 + i * 0.4), b - noise(q + li * 7 + i) * 0.8, lerp(bot, top, 0.3 + i * 0.4))))
        to.put('ewStain', each(4, (i) => seg(lit, lerp(a, b, noise(q + li * 19 + i)), top, lerp(a, b, noise(q + li * 19 + i)), lerp(top, bot, 0.4 + noise(q + li * 23 + i) * 0.6))))
        if (noise(q + li * 29) < 0.3) to.put('ewJoint', line([lit((a + b) / 2 - 0.2, top), lit((a + b) / 2 - 0.2, h), lit((a + b) / 2 + 0.2, h), lit((a + b) / 2 + 0.2, bot)]))
        to.put('ewSnow', seg(deck(top), a + 0.1, n, b - 0.1, n))
        each(2, (i) => {
          const c = P(lerp(a, b, noise(q + li * 31 + i)), n, top + 0.03)
          if (noise(q + li * 37 + i) < 0.35) to.put(`leaf${(li + i) % 3}`, leaf(c, 1.1, noise(q + i) * 6))
          if (noise(q + li * 41 + i) < 0.5) to.put('petals', petal(c, 0.7, q + li + i))
          return ''
        })
      }
      if (w === wa) {
        solid(to, 'tip', w - TIP, w - CUT, n - NT, n + NT, bot, top)
        solid(to, 'cover', w - TIP - 0.1, w - 0.4, n - 0.3, n + 0.3, top, top + 0.08)
        to.put('kusabi', wedge(lit, w - CUT, w - CUT - 0.3, top))
        to.put('coverSnow', blob(P(w - 0.75, n, top + 0.16), 3.8, 1.5, q + li + 40, 0.3, 8))
      }
      if (w === wb) {
        to.put('ewS', quad(lit, w + CUT, w + TIP, bot, top))
        to.put('ewT', quad(deck(top), w + CUT, w + TIP, n - NT, n + NT))
        solid(to, 'cover', w + 0.4, w + TIP + 0.1, n - 0.3, n + 0.3, top, top + 0.08)
        to.put('kusabi', wedge(lit, w + CUT, w + CUT + 0.3, top))
        to.put('coverSnow', blob(P(w + 0.75, n, top + 0.16), 3.8, 1.5, q + li + 60, 0.3, 8))
      }
    })
    /*
     * Ponta da viga de cabeça norte-sul (a que carrega os barrotes), saliente na fileira da frente. Nas colunas das
     * alas ela avança o metro inteiro do balanço, até a viga de borda.
     */
    if (n === frontRow(w)) {
      solid(to, 'head', w - 0.16, w + 0.16, inStage(w) ? n - 0.8 : EAST.n0 + 0.37, n - 0.16, -0.9, -0.45)
      if (inStage(w)) solid(to, 'cover', w - 0.33, w + 0.33, n - 0.9, n - 0.3, -0.45, -0.37)
    }
    to.put('baseSnow', line(arc(P(w, n, foot + 0.05), 0.6, 0.05, 0.95)))
  })
  // Viga de cabeça leste-oeste, deitada sobre os pilares da fileira, com as emendas sobre alguns deles.
  solid(to, 'beam', wa - 0.7, wb + 0.7, n - 0.16, n + 0.16, HEAD, -0.4)
  to.put('beamLit', seg(south(n - 0.16), wa - 0.7, -0.42, wb + 0.7, -0.42))
  to.put('beamJoints', cols.filter((_, i) => i % 2).map((w) => seg(south(n - 0.16), w + 0.5, HEAD, w + 0.5, -0.4)).join(''))
  to.put('beamGrain', each(cols.length * 2, (i) => seg(south(n - 0.16), lerp(wa, wb, noise(n * 9 + i)), -0.55 - noise(n * 7 + i) * 0.3, lerp(wa, wb, noise(n * 9 + i)) + 1 + noise(n * 5 + i), -0.55 - noise(n * 7 + i) * 0.3)))
  return to
}
const ROW_ART = ROWS.map(row)

/*
 * Véu de sombra e de ar posto depois de cada fileira, por cima de tudo o que fica dela para dentro: o corte da
 * estrutura no plano da fileira e as faces leste dali para trás. As fileiras do fundo levam um véu por fileira à frente
 * delas e somem no escuro azulado; a da frente não leva nenhum. É um caminho só, e as faces não se sobrepõem: mesmo
 * meio transparente, pinta uma vez. A face leste das alas fica de fora: o flanco dos patamares, que está mais perto
 * de quem olha, já foi pintado e o véu o cobriria.
 */
function veil(r: number) {
  const [e, w0, w1] = [EAST.w0 - R, STAGE.w0, STAGE.w1 + R]
  if (r >= WING_ROW) return quad(south(r), e, WEST.w1 + R, ground(r), 0)
  return quad(south(r), w0, w1, ground(r), 0) + shape([P(w0, r, 0), P(w0, WING_ROW, 0), P(w0, WING_ROW, ground(WING_ROW)), P(w0, r, ground(r))]) +
    quad(south(WING_ROW), e, w0, ground(WING_ROW), 0) + quad(south(WING_ROW), w1, WEST.w1 + R, ground(WING_ROW), 0)
}
const VEILS = ROWS.map(veil)

// Talude de terra por baixo de tudo, para não sobrar fresta entre os patamares; os vizinhos cobrem as bordas.
const BANK = shape([P(WEST.w1 + APRON, 10.6, -1), P(EAST.w0 - APRON, 10.6, -1), P(EAST.w0 - APRON, EAST.n0, -15), P(STAGE.w0 - APRON, -APRON, -18), P(STAGE.w1 + APRON, -APRON, -18), P(WEST.w1 + APRON, WEST.n0, -15)])

function Tier({ k, s }: { k: number; s: Season }) {
  const art = TIER_ART[k]
  const stone = STONE[s]
  return (
    <g>
      <path d={art.d('wall')} fill={shade(STONE_DARK[s], 0.55)} />
      <path d={art.d('flank')} fill={shade(STONE_DARK[s], 0.45)} />
      <path d={art.d('stone0')} fill={shade(stone, 0.72)} />
      <path d={art.d('stone1')} fill={shade(stone, 0.86)} />
      <path d={art.d('stone2')} fill={stone} />
      <path d={art.d('stoneLit')} stroke={PALETTE.light[s]} strokeWidth={0.4} opacity={LIT[s] * 0.6} />
      {/* O flanco leste fica na sombra. */}
      <path d={art.d('flank')} fill={AIR[s]} opacity={0.34} />
      <path d={art.d('coping')} fill={shade(stone, 0.94)} />
      <path d={art.d('copingJoints')} stroke={shade(STONE_DARK[s], 0.7)} strokeWidth={0.4} />
      <path d={art.d('top')} fill={shade(stone, 1.04)} />
      <path d={art.d('slabPale')} fill={shade(stone, 1.14)} />
      <path d={art.d('slabDark')} fill={shade(stone, 0.9)} />
      <path d={art.d('slabs')} stroke={shade(STONE_DARK[s], 0.8)} strokeWidth={0.4} fill="none" />
      <path d={art.d('cast')} fill={AIR[s]} opacity={0.2 + LIT[s] * 0.3} />
      <path d={art.d('copingLit')} stroke={PALETTE.light[s]} strokeWidth={0.6} opacity={LIT[s]} />
      <path d={art.d('moss')} fill={MOSS[s]} opacity={MOSS_ALPHA[s]} />
      <path d={art.d('fern')} stroke={FERN[s]} strokeWidth={0.5} fill="none" strokeLinecap="round" opacity={s === 3 ? 0.6 : 1} />
      <g opacity={on(s, 2)}>
        {FALLEN.map((fill, i) => <path key={i} d={art.d(`leaf${i}`)} fill={fill} />)}
      </g>
      <path d={art.d('petals')} fill={PETAL} opacity={on(s, 0)} />
      <g opacity={on(s, 3)}>
        <path d={art.d('snow')} fill={SNOW} />
        <path d={art.d('snowLip')} stroke={SNOW} strokeWidth={1.6} strokeLinecap="round" />
      </g>
    </g>
  )
}

function Row({ k, s }: { k: number; s: Season }) {
  const art = ROW_ART[k]
  const wood = KEYAKI[s]
  const stone = STONE[s]
  return (
    <g>
      <path d={art.d('baseSide')} fill={shade(stone, 0.7)} />
      <path d={art.d('baseTop')} fill={shade(stone, 1.08)} />
      <path d={art.d('baseLit')} stroke={PALETTE.light[s]} strokeWidth={0.4} fill="none" opacity={LIT[s]} />
      <path d={art.d('baseChisel')} stroke={shade(STONE_DARK[s], 0.8)} strokeWidth={0.45} strokeLinecap="round" opacity={0.6} />
      <path d={art.d('baseCrack')} stroke={shade(STONE_DARK[s], 0.5)} strokeWidth={0.35} fill="none" />
      <path d={art.d('baseMoss')} fill={MOSS[s]} opacity={MOSS_ALPHA[s]} />
      {FACET.map((tone, i) => <path key={i} d={art.d(`facet${i}`)} fill={shade(wood, tone)} />)}
      <path d={art.d('arris')} stroke={PALETTE.light[s]} strokeWidth={0.3} opacity={LIT[s] * 0.5} />
      <path d={art.d('grainDark')} stroke={shade(wood, 0.5)} strokeWidth={0.35} opacity={0.6} />
      <path d={art.d('grainLight')} stroke={shade(wood, 1.7)} strokeWidth={0.35} opacity={0.45} />
      <path d={art.d('knots')} fill={shade(wood, 0.45)} opacity={0.6} />
      <path d={art.d('stains')} stroke={shade(wood, 0.36)} strokeWidth={0.6} opacity={0.55} strokeLinecap="round" />
      <path d={art.d('damp')} fill={shade(wood, 0.4)} opacity={0.4} />
      <path d={art.d('repair')} fill={NEW_WOOD[s]} opacity={0.72} />
      <path d={art.d('repairJoint')} stroke={shade(wood, 0.35)} strokeWidth={0.5} fill="none" />
      <path d={art.d('pegs')} stroke={shade(wood, 0.35)} strokeWidth={1} strokeLinecap="round" />
      <path d={art.d('cracks')} stroke={shade(wood, 0.3)} strokeWidth={0.45} fill="none" opacity={0.8} />
      <path d={art.d('footMoss')} fill={MOSS[s]} opacity={MOSS_ALPHA[s] * 0.8} />
      <path d={art.d('headShade')} fill={AIR[s]} opacity={0.45} />
      {/* No verão o sol vai alto e a sombra do piso desce mais pelos pilares. */}
      <path d={art.d('headShade')} fill={AIR[s]} opacity={on(s, 1) * 0.3} transform="translate(0 9)" />
      <path d={art.d('nsE')} fill={shade(wood, 0.58)} />
      <path d={art.d('nsT')} fill={shade(wood, 1.1)} />
      <path d={art.d('ewS')} fill={shade(wood, 1.12)} />
      <path d={art.d('ewGrain')} stroke={shade(wood, 0.6)} strokeWidth={0.3} opacity={0.6} />
      <path d={art.d('ewStain')} stroke={shade(wood, 0.5)} strokeWidth={0.5} opacity={0.45} />
      <path d={art.d('ewJoint')} stroke={shade(wood, 0.4)} strokeWidth={0.4} fill="none" />
      <path d={art.d('ewUnder')} stroke={shade(wood, 0.5)} strokeWidth={0.7} opacity={0.7} />
      <path d={art.d('ewT')} fill={shade(wood, 1.5)} />
      <path d={art.d('tipS') + art.d('stubS')} fill={shade(wood, 1.36)} />
      <path d={art.d('tipE') + art.d('stubE')} fill={shade(wood, 0.6)} />
      <path d={art.d('tipT') + art.d('stubT')} fill={shade(wood, 1.5)} />
      <path d={art.d('rings')} stroke={shade(wood, 0.7)} strokeWidth={1.1} strokeLinecap="round" />
      <path d={art.d('stubDrip')} stroke={shade(wood, 0.4)} strokeWidth={0.5} opacity={0.5} />
      <path d={art.d('kusabi')} fill={shade(wood, 1.6)} stroke={shade(wood, 0.5)} strokeWidth={0.2} />
      <path d={art.d('beamS')} fill={shade(wood, 1.02)} />
      <path d={art.d('beamE')} fill={shade(wood, 0.55)} />
      <path d={art.d('beamGrain')} stroke={shade(wood, 0.6)} strokeWidth={0.35} opacity={0.6} />
      <path d={art.d('beamJoints')} stroke={shade(wood, 0.4)} strokeWidth={0.4} />
      <path d={art.d('beamLit')} stroke={PALETTE.light[s]} strokeWidth={0.4} opacity={LIT[s] * 0.5} />
      <path d={art.d('headS')} fill={shade(wood, 1.3)} />
      <path d={art.d('headE')} fill={shade(wood, 0.56)} />
      <path d={art.d('headT')} fill={shade(wood, 1.4)} />
      <path d={art.d('coverE')} fill={shade(wood, 0.6)} />
      <path d={art.d('coverS')} fill={shade(wood, 0.8)} />
      <path d={art.d('coverT')} fill={shade(HINOKI[s], 0.96)} />
      <g opacity={on(s, 2)}>
        {FALLEN.map((fill, i) => <path key={i} d={art.d(`leaf${i}`)} fill={fill} />)}
      </g>
      <path d={art.d('petals')} fill={PETAL} opacity={on(s, 0)} />
      <g opacity={on(s, 3)}>
        <path d={art.d('ewSnow')} stroke={SNOW} strokeWidth={1.1} strokeLinecap="round" />
        <path d={art.d('coverSnow')} fill={SNOW} />
        <path d={art.d('baseSnow')} stroke={SNOW} strokeWidth={0.9} fill="none" strokeLinecap="round" />
      </g>
    </g>
  )
}

/*
 * Obras de cantaria de cada patamar, por cima do muro: os cunhais (sangi-zumi, pedras compridas que se alternam, uma
 * deitada na frente e a seguinte no flanco, travando a quina), os barbacãs por onde o muro escoa, a valeta de pedra ao
 * pé do muro de trás, a escada de serviço que sobe para o patamar seguinte pela ponta leste, e o que nasce nas juntas:
 * capim, violetas na primavera, dokudami de flor branca no verão.
 */
const GRASS = ['#8CB856', '#5C9240', '#B8A050', '#9C9478']
// Hera (tsuta) e os ramos dela; o bambu da cerca, verde quando novo e palha depois.
const IVY = ['#7EAA48', '#3C7634', '#C02C1C', '#6A5A4E']
const IVY_VINE = ['#6A5A40', '#5A4A34', '#6A4A30', '#4E4038']
const BAMBOO = ['#B4AC62', '#A8A858', '#C0A85C', '#B0A680']
const ledge = (r: number) => {
  const [wa, wb] = r >= WING_ROW ? [EAST.w0 - APRON, WEST.w1 + APRON] : [STAGE.w0 - APRON, STAGE.w1 + APRON]
  return { wa, wb, g: ground(r), n0: r ? r - 1 : -APRON, n1: r === 10 ? 10.6 : r + 1.5, drop: r ? 3.1 : 5 }
}
const STEPS = 12
function works(r: number, k: number) {
  const to = sink()
  const { wa, wb, g, n0, n1, drop } = ledge(r)
  const seed = 9000 + k * 700
  const [front, side, top] = [south(n0), east(wa), deck(g)]
  // Cunhais: fiadas de meio metro, a pedra comprida ora na frente, ora no flanco.
  for (let h = g - 0.24, i = 0; h > g - drop; i++, h -= 0.5) {
    const [long, short] = [1.1 + noise(seed + i) * 0.4, 0.55 + noise(seed + i + 40) * 0.15]
    to.put('quoinS', quad(front, wa, wa + (i % 2 ? long : short), h - 0.47, h - 0.02))
    to.put('quoinE', quad(side, n0, n0 + (i % 2 ? short : long), h - 0.47, h - 0.02))
    to.put('quoinLit', seg(front, wa, h - 0.03, wa + (i % 2 ? long : short), h - 0.03))
    // Marcas de ponteiro na face da pedra.
    to.put('chisel', each(5, (j) => dot(front(wa + 0.1 + noise(seed + i * 9 + j) * (i % 2 ? long : short) * 0.8, h - 0.1 - noise(seed + i * 11 + j) * 0.3))))
    if (noise(seed + i * 3) < 0.4) to.put('moss', blob(front(wa + 0.3, h - 0.45), 2.4, 1, seed + i, 0.5))
  }
  to.put('arris', seg(front, wa, g, wa, g - drop))
  // Barbacãs (mizunuki): o furo, o escorrido escuro por baixo, o limo que vive dele e, no inverno, o gelo.
  span(wa + 2.2, wb - 1, 3.7).forEach((w, i) => {
    const h = g - drop + 0.7 + noise(seed + i + 60) * 0.5
    to.put('weep', quad(front, w, w + 0.2, h, h + 0.15))
    to.put('weepStain', each(3, (j) => seg(front, w + 0.05 + j * 0.05, h, w + 0.05 + j * 0.05, h - 0.3 - noise(seed + i * 7 + j) * 0.5)))
    to.put('moss', blob(front(w + 0.1, h - 0.25), 1.8, 2.2, seed + i + 80, 0.5))
    to.put('ice', shape([front(w + 0.03, h), front(w + 0.1, h - 0.5 - noise(seed + i + 90) * 0.4), front(w + 0.17, h)]))
  })
  // Valeta (sokkō) de pedra, um palmo antes do muro de trás, com as juntas e o que a água larga nela.
  const [c0, c1] = [n1 - 0.75, n1 - 0.5]
  to.put('gutter', quad(top, wa, wb, c0, c1))
  to.put('gutterEdge', seg(top, wa, c0, wb, c0) + seg(top, wa, c1, wb, c1))
  to.put('gutterJoints', span(wa + 0.6, wb, 1.2).map((w) => seg(top, w, c0 - 0.06, w, c1 + 0.06)).join(''))
  each(Math.round((wb - wa) * 1.5), (i) => {
    const c = top(lerp(wa, wb, noise(seed + i + 100)), lerp(c0, c1, 0.3 + noise(seed + i + 140) * 0.4))
    to.put(`leaf${i % 3}`, leaf(c, 0.9, noise(seed + i) * 6))
    if (i % 2) to.put('petals', petal(c, 0.7, seed + i))
    return ''
  })
  /*
   * Escada de serviço para o patamar de cima, pela ponta leste: STEPS degraus de pedra inteiriça, altos e curtos como
   * os de qualquer encosta de templo, com o espelho aceso, o lado na sombra e o piso gasto no meio.
   */
  if (r < 10) {
    const [rise, run] = [3 / STEPS, 2.4 / STEPS]
    each(STEPS, (i) => {
      const [a, h] = [n1 - 2.4 + i * run, g + (i + 1) * rise]
      solid(to, 'step', wa + 0.05, wa + 1, a, n1, g, h)
      to.put('stepWear', seg(deck(h), wa + 0.35, a + run / 2, wa + 0.7, a + run / 2))
      to.put('stepSnow', quad(deck(h), wa + 0.08, wa + 0.97, a + 0.02, a + run - 0.02))
      if (noise(seed + i + 200) < 0.5) to.put('moss', blob(south(a)(wa + 0.2 + noise(seed + i + 220) * 0.6, h - rise * 0.4), 1.6, 0.8, seed + i + 240, 0.5))
      if (noise(seed + i + 260) < 0.4) to.put(`leaf${i % 3}`, leaf(deck(h)(wa + 0.2 + noise(seed + i + 280) * 0.6, a + run / 2), 0.9, noise(seed + i) * 6))
      return ''
    })
  }
  // Capim nas juntas das lajes e ao pé dos muros; as flores de cada estação entre ele.
  each(Math.round((wb - wa) * 2.6), (i) => {
    const q = seed + 300 + i * 9
    const back = noise(q) < 0.55
    const [x, y] = top(lerp(wa + 0.2, wb - 0.2, noise(q + 1)), back ? n1 - 0.1 - noise(q + 2) * 0.3 : lerp(n0 + 0.1, c0, noise(q + 2)))
    to.put('grass', each(4, (j) => `M${num(x)} ${num(y)}q${num((j - 1.5) * 0.5)} ${num(-1.6 - noise(q + 3 + j) * 1.4)} ${num((j - 1.5) * (1 + noise(q + 7 + j)))} ${num(-2.6 - noise(q + 11 + j) * 2.4)}`))
    if (noise(q + 15) < 0.3) to.put('violets', dot([x + 1, y - 1.2]), dot([x - 0.6, y - 0.6]))
    if (noise(q + 16) < 0.3) to.put('dokudami', dot([x - 1, y - 2.2]), dot([x + 0.8, y - 2.8]))
    return ''
  })
  // Montes do que o vento junta ao pé do muro de trás, e a neve soprada contra ele onde o patamar é aberto.
  to.put('drift', each(Math.round((wb - wa) / 2.5), (i) => blob(top(lerp(wa + 1, wb - 1, (i + noise(seed + i + 400)) / ((wb - wa) / 2.5)), n1 - 0.15), 5 + noise(seed + i + 420) * 5, 1 + noise(seed + i + 440) * 0.8, seed + i + 460, 0.5, 9)))
  to.put('snowBank', each(3, (i) => blob(top(wa + 0.4 + i * 0.5, n1 - 0.2 - i * 0.1), 5 - i, 1.6, seed + i + 480, 0.4, 9)))
  to.put('quoinSnow', seg(top, wa, n0 + 0.02, wa + 1.4, n0 + 0.02))
  return to
}
const WORKS_ART = TIERS.map(works)

/*
 * Marcas de cada fileira, por cima dos pilares: os remendos (umeki, tacos de madeira encaixados onde havia um nó podre
 * ou um encaixe antigo), os liquens do lado da sombra, o brilho da face que pega o sol, a sombra que as nuki da
 * fileira da frente deitam nos pilares desta, as mãos-francesas (hōzue) que escoram o balanço das alas, e o gelo e a
 * neve do inverno nas pontas.
 */
function marks(n: number) {
  const to = sink()
  const foot = ground(n) + BASE
  const ahead = n >= BAY ? ewLevels(n - BAY) : []
  rowCols(n).forEach((w) => {
    const q = 12000 + w * 41 + n * 127
    const f = skin(w, n)
    each(3, (i) => {
      const [t, h, tall] = [0.08 + noise(q + i) * 0.72, lerp(foot + 0.4, HEAD - 0.8, noise(q + i + 10)), 0.25 + noise(q + i + 20) * 0.45]
      if (h + tall < HEAD) to.put(noise(q + i + 30) < 0.5 ? 'patchPale' : 'patchDark', quad(f, t, t + 0.13, h, h + tall))
      return ''
    })
    to.put('lichen', each(5, (i) => blob(f(0.5 + noise(q + 40 + i) * 0.45, lerp(foot + 1, HEAD - 0.5, noise(q + 50 + i))), 0.8 + noise(q + 60 + i) * 1.2, 1 + noise(q + 70 + i) * 1.6, q + i, 0.5)))
    // Brilho do sol na face mais acesa, interrompido onde uma sombra passa.
    to.put('gleam', each(4, (i) => {
      const h = lerp(foot + 0.6, HEAD - 2.4, (i + noise(q + 80 + i) * 0.5) / 4)
      return seg(f, 0.16, h, 0.16, h + 0.8 + noise(q + 90 + i) * 0.8)
    }))
    if (inStage(w) || n - BAY >= WING_ROW) {
      ahead.forEach((level) => {
        const h = level - BAY / SUN[1]
        if (h - NH > foot) to.put('nukiShade', quad(f, 0, 1, h - NH, h + NH))
      })
    }
    if (n !== frontRow(w)) return
    // Rachas em estrela no topo cortado das pontas das vigas de cabeça.
    const [hx, hy] = P(w, inStage(w) ? n - 0.8 : EAST.n0 + 0.37, -0.68)
    to.put('checks', each(3, (i) => `M${num(hx)} ${num(hy)}l${num(Math.cos(i * 2.1 + q) * 1.3)} ${num(Math.sin(i * 2.1 + q) * 2)}`))
    nsLevels(n).forEach((h, li) => {
      const drip = south(n - TIP - 0.1)
      to.put('icicles', each(3, (i) => (noise(q + li * 5 + i) < 0.35 ? '' : shape([drip(w - 0.27 + i * 0.2, h + NH), drip(w - 0.22 + i * 0.2, h + NH - 0.2 - noise(q + li * 7 + i) * 0.45), drip(w - 0.17 + i * 0.2, h + NH)]))))
      // Musgo na tabuinha, que nunca seca de todo.
      if (noise(q + li * 19) < 0.5) to.put('coverMoss', blob(P(w + (noise(q + li * 23) - 0.5) * 0.3, n - 0.7, h + NH + 0.09), 1.4 + noise(q + li * 29), 0.6, q + li, 0.5, 8))
      // Sombra da tabuinha sobre o topo da ponta.
      to.put('coverShade', seg(south(n - TIP), w - NT, h + NH - 0.04, w + NT, h + NH - 0.04))
    })
    if (inStage(w)) {
      to.put('headSnow', blob(P(w, n - 0.6, -0.3), 4, 1.5, q + 100, 0.3, 8))
      return
    }
    /*
     * Mão-francesa do balanço da ala: do pilar da frente, um pouco abaixo da primeira nuki, até a viga de borda. Vê-se
     * o lado leste, na sombra, e o fio de luz na aresta de cima.
     */
    const brace = east(w - 0.1)
    to.put('brace', shape([brace(n - CUT, -3), brace(EAST.n0 + 0.2, HEAD - 0.05), brace(EAST.n0 + 0.5, HEAD - 0.05), brace(n - CUT, -2.55)]))
    to.put('braceLit', seg(brace, n - CUT, -2.55, EAST.n0 + 0.5, HEAD - 0.05))
    to.put('bracePeg', dot(brace(EAST.n0 + 0.4, HEAD - 0.2)), dot(brace(n - CUT - 0.05, -2.8)))
  })
  return to
}
const MARKS_ART = ROWS.map(marks)

function Works({ k, s }: { k: number; s: Season }) {
  const art = WORKS_ART[k]
  const stone = STONE[s]
  return (
    <g>
      <path d={art.d('quoinE')} fill={shade(stone, 0.62)} stroke={shade(STONE_DARK[s], 0.6)} strokeWidth={0.3} />
      <path d={art.d('quoinS')} fill={shade(stone, 1.1)} stroke={shade(STONE_DARK[s], 0.6)} strokeWidth={0.3} />
      <path d={art.d('chisel')} stroke={shade(STONE_DARK[s], 0.9)} strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
      <path d={art.d('quoinLit')} stroke={PALETTE.light[s]} strokeWidth={0.35} opacity={LIT[s] * 0.7} />
      <path d={art.d('arris')} stroke={PALETTE.light[s]} strokeWidth={0.4} opacity={LIT[s] * 0.5} />
      <path d={art.d('weepStain')} stroke={shade(STONE_DARK[s], 0.5)} strokeWidth={0.6} opacity={0.6} strokeLinecap="round" />
      <path d={art.d('weep')} fill="#14120E" />
      <path d={art.d('gutter')} fill={shade(STONE_DARK[s], 0.7)} />
      <path d={art.d('gutterJoints')} stroke={shade(STONE_DARK[s], 0.5)} strokeWidth={0.3} />
      <path d={art.d('gutterEdge')} stroke={shade(stone, 1.2)} strokeWidth={0.35} opacity={0.8} />
      <path d={art.d('stepE')} fill={shade(stone, 0.6)} />
      <path d={art.d('stepS')} fill={shade(stone, 0.96)} stroke={shade(STONE_DARK[s], 0.7)} strokeWidth={0.25} />
      <path d={art.d('stepT')} fill={shade(stone, 1.14)} />
      <path d={art.d('stepWear')} stroke={shade(stone, 1.3)} strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
      <path d={art.d('moss')} fill={MOSS[s]} opacity={MOSS_ALPHA[s]} />
      <path d={art.d('grass')} stroke={GRASS[s]} strokeWidth={0.45} fill="none" strokeLinecap="round" opacity={s === 3 ? 0.7 : 1} />
      <path d={art.d('violets')} stroke="#7A52B8" strokeWidth={1.1} strokeLinecap="round" opacity={on(s, 0)} />
      <path d={art.d('dokudami')} stroke="#F6F6EA" strokeWidth={1.1} strokeLinecap="round" opacity={on(s, 1)} />
      <g opacity={on(s, 2)}>
        <path d={art.d('drift')} fill={shade(FALLEN[1], 0.8)} opacity={0.7} />
        {FALLEN.map((fill, i) => <path key={i} d={art.d(`leaf${i}`)} fill={fill} />)}
      </g>
      <g opacity={on(s, 0)}>
        <path d={art.d('drift')} fill={PETAL} opacity={0.6} />
        <path d={art.d('petals')} fill={PETAL} />
      </g>
      <g opacity={on(s, 3)}>
        <path d={art.d('ice')} fill="#E6EEF6" opacity={0.9} />
        <path d={art.d('gutter')} fill="#DCE6F0" opacity={0.6} />
        <path d={art.d('stepSnow') + art.d('snowBank')} fill={SNOW} />
        <path d={art.d('quoinSnow')} stroke={SNOW} strokeWidth={1.6} strokeLinecap="round" />
      </g>
    </g>
  )
}

function Marks({ k, s }: { k: number; s: Season }) {
  const art = MARKS_ART[k]
  const wood = KEYAKI[s]
  return (
    <g>
      <path d={art.d('patchPale')} fill={shade(wood, 1.45)} stroke={shade(wood, 0.5)} strokeWidth={0.25} opacity={0.75} />
      <path d={art.d('patchDark')} fill={shade(wood, 0.7)} stroke={shade(wood, 0.4)} strokeWidth={0.25} opacity={0.75} />
      <path d={art.d('lichen')} fill="#B4BEA4" opacity={[0.3, 0.34, 0.28, 0.24][s]} />
      <path d={art.d('gleam')} stroke={PALETTE.light[s]} strokeWidth={0.8} strokeLinecap="round" opacity={LIT[s] * 0.45} />
      <path d={art.d('nukiShade')} fill={AIR[s]} opacity={0.15 + LIT[s] * 0.3} />
      <path d={art.d('brace')} fill={shade(wood, 0.62)} />
      <path d={art.d('braceLit')} stroke={shade(wood, 1.5)} strokeWidth={0.4} opacity={0.7} />
      <path d={art.d('bracePeg')} stroke={shade(wood, 0.35)} strokeWidth={0.9} strokeLinecap="round" />
      <path d={art.d('checks')} stroke={shade(wood, 0.5)} strokeWidth={0.3} fill="none" />
      <path d={art.d('coverShade')} stroke={shade(wood, 0.4)} strokeWidth={0.6} opacity={0.7} />
      <path d={art.d('coverMoss')} fill={MOSS[s]} opacity={MOSS_ALPHA[s] * 0.8} />
      <g opacity={on(s, 3)}>
        <path d={art.d('icicles')} fill="#E6EEF6" opacity={0.9} />
        <path d={art.d('headSnow')} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * O que há em volta da estrutura, tudo do lado de cá dela (pintado depois das fileiras): o caminho de lajes que passa ao
 * pé dos pilares da frente, a caminho da cascata, com a cerca baixa de bambu; a lanterna de pedra (kasuga-dōrō) e a
 * estela no patamar da ala leste; a hera (tsuta) nos muros que ficam a céu aberto, vermelha no outono e só ramos no
 * inverno; um bordo novo que nasceu numa junta do muro; a cordoalha de cobre do para-raios, que desce pelo pilar da
 * quina; e os pombos, que moram nas nuki.
 */
function lantern(to: Sink, [x, y]: Pt, seed: number) {
  const p = (dx: number, up: number): Pt => [x + dx, y - up]
  const slab = (half: number, lo: number, hi: number, taper = 0) => shape([p(-half, lo), p(half, lo), p(half - taper, hi), p(-half + taper, hi)])
  // De baixo para cima: a base (kiso), o fuste (sao), a mesa (chūdai), a câmara do fogo (hibukuro), o chapéu (kasa) e
  // a joia (hōju).
  to.put('lantern', slab(3.8, 0, 1.6, 0.5) + slab(1.3, 1.6, 10.5) + slab(3.2, 10.5, 12.2, -0.6) + slab(2.2, 12.2, 16.4) +
    shape([p(-5.6, 17.2), p(-4.6, 16.2), p(4.6, 16.2), p(5.6, 17.2), p(1, 19.6), p(-1, 19.6)]) + shape([p(-1, 19.6), p(-1.4, 20.8), p(0, 22.8), p(1.4, 20.8), p(1, 19.6)]))
  to.put('lanternShade', shape([p(0.3, 1.6), p(1.3, 1.6), p(1.3, 10.5), p(0.3, 10.5)]) + shape([p(0.7, 12.2), p(2.2, 12.2), p(2.2, 16.4), p(0.7, 16.4)]) +
    shape([p(0, 16.2), p(4.6, 16.2), p(5.6, 17.2), p(1, 19.6), p(0, 19.6)]) + shape([p(1, 0), p(3.8, 0), p(3.3, 1.6), p(1, 1.6)]))
  to.put('lanternWindow', shape([p(-1.4, 13), p(0, 13), p(0, 15.6), p(-1.4, 15.6)]))
  // Os anéis do fuste (fushi) e os frisos da mesa e do chapéu.
  to.put('lanternLines', line([p(-1.3, 5.6), p(1.3, 5.6)]) + line([p(-1.3, 6.3), p(1.3, 6.3)]) + line([p(-3.5, 11.4), p(3.5, 11.4)]) + line([p(-4.6, 16.2), p(4.6, 16.2)]))
  to.put('moss', blob(p(-1.5, 0.8), 3, 1, seed, 0.5) + blob(p(-2.4, 17.8), 2.2, 0.8, seed + 1, 0.5) + blob(p(-0.8, 3), 0.8, 1.6, seed + 2, 0.5))
  to.put('snowCaps', shape([p(-5.6, 17.2), p(-3.2, 19.2), p(-1.2, 20.6), p(0, 23.6), p(1.2, 20.6), p(3.2, 19.2), p(5.6, 17.2), p(2, 18.2), p(-2, 18.2)]) + slab(3.6, 12.2, 12.9, 1.2))
}
// Pombo pousado em p, virado para dir (+1 direita, -1 esquerda): o corpo, a asa mais escura, a cabeça, a cauda e o bico.
function pigeon(to: Sink, [x, y]: Pt, dir: number, seed: number) {
  const key = noise(seed) < 0.2 ? 'pigeonWhite' : 'pigeon'
  to.put(key, blob([x, y - 1.5], 2.5, 1.5, seed, 0.15, -dir * 14) + blob([x + dir * 1.9, y - 3], 0.95, 0.95, seed + 1, 0.1) + shape([[x - dir * 1.8, y - 1.9], [x - dir * 4.4, y - 0.7], [x - dir * 1.8, y - 0.6]]))
  to.put('pigeonWing', blob([x - dir * 0.5, y - 1.5], 1.7, 0.95, seed + 2, 0.2, -dir * 18))
  to.put('pigeonBeak', `M${num(x + dir * 2.7)} ${num(y - 3)}l${num(dir * 0.8)} .25`)
  // Onde eles pousam sempre, a viga fica riscada de branco.
  to.put('guano', each(3, (i) => `M${num(x - 2 + i * 1.8)} ${num(y + 0.2)}v${num(1.2 + noise(seed + 5 + i) * 2.6)}`))
  to.put('pigeonNeck', `M${num(x + dir * 1.3)} ${num(y - 2.5)}q${num(dir * 0.5)} .5 ${num(dir * 0.3)} 1`)
}
function extras() {
  const to = sink()
  const { wa, wb, g, n0 } = ledge(0)
  const [top, rails] = [deck(g), south(n0 + 0.1)]
  // Caminho: lajes compridas atravessadas, com a guia de pedra do lado dos pilares.
  to.put('path', quad(top, wa, wb, n0 + 0.2, -0.75))
  to.put('pathJoints', span(wa + 0.3, wb - 0.3, 0.8).map((w, i) => seg(top, w + noise(i + 7000) * 0.3, n0 + 0.2, w + noise(i + 7000) * 0.3, -0.75)).join('') + seg(top, wa, -0.75, wb, -0.75))
  to.put('pathWear', each(14, (i) => blob(top(lerp(wa + 1, wb - 1, (i + noise(i + 7050)) / 14), -1.05), 7, 1.1, 7060 + i, 0.4, 9)))
  /*
   * Cerca baixa (kekkai): mourões de madeira queimada com duas varas de bambu amarradas com corda preta de palmeira;
   * mantém os visitantes no caminho e longe das pedras dos pilares.
   */
  span(wa + 0.3, wb - 0.3, 1.5).forEach((w, i) => {
    solid(to, 'stake', w - 0.05, w + 0.05, n0 + 0.05, n0 + 0.15, g, g + 0.85)
    to.put('knots', dot(rails(w, g + 0.35)), dot(rails(w, g + 0.7)))
    to.put('snowCaps', blob(P(w, n0 + 0.1, g + 0.9), 1.3, 0.7, 7100 + i, 0.3))
  })
  ;[0.35, 0.7].forEach((h) => {
    to.put('bamboo', seg(rails, wa + 0.1, g + h, wb - 0.1, g + h))
    // Nós do bambu, de palmo em palmo.
    to.put('bambooNodes', span(wa + 0.3, wb - 0.3, 0.42).map((w) => seg(rails, w, g + h - 0.035, w, g + h + 0.035)).join(''))
    to.put('bambooSnow', seg(rails, wa + 0.1, g + h + 0.05, wb - 0.1, g + h + 0.05))
  })
  // Lanterna e estela (sekihi, com a inscrição de quem a doou) no patamar da ala leste, à frente dos pilares.
  const terrace = ground(WING_ROW)
  lantern(to, P(7.7, EAST.n0 + 0.35, terrace), 7200)
  const [sx, sy] = P(4.6, EAST.n0 + 0.35, terrace)
  to.put('lantern', shape([[sx - 2.2, sy], [sx + 2.2, sy], [sx + 1.9, sy - 9], [sx + 0.9, sy - 10.6], [sx - 0.9, sy - 10.6], [sx - 1.9, sy - 9]]) + shape([[sx - 3, sy + 0.9], [sx + 3, sy + 0.9], [sx + 2.6, sy - 0.6], [sx - 2.6, sy - 0.6]]))
  to.put('lanternShade', shape([[sx + 0.9, sy], [sx + 2.2, sy], [sx + 1.9, sy - 9], [sx + 0.9, sy - 10.6]]))
  to.put('lanternLines', each(5, (i) => `M${num(sx - 0.6)} ${num(sy - 8.4 + i * 1.5)}h1M${num(sx - 0.1)} ${num(sy - 8.9 + i * 1.5)}v1`))
  to.put('moss', blob([sx - 1, sy - 0.4], 2.4, 0.9, 7210, 0.5) + blob([sx - 1.2, sy - 6], 0.7, 1.8, 7211, 0.5))
  to.put('snowCaps', shape([[sx - 2, sy - 9], [sx - 0.9, sy - 11.4], [sx + 0.9, sy - 11.4], [sx + 2, sy - 9], [sx, sy - 9.8]]))
  /*
   * Hera: ramos que sobem do pé do muro, abrindo-se, com as folhas em três tons, mais cerradas embaixo. Nos trechos
   * do muro da ala leste e do flanco, que nada cobre, e no muro da frente.
   */
  const roots: [Pt, number, number][] = [
    [south(EAST.n0)(6.4, terrace - 6.5), 14, 46], [south(EAST.n0)(3.6, terrace - 6), 16, 54], [east(EAST.w0 - APRON)(5.2, terrace - 5), 12, 40],
    [east(EAST.w0 - APRON)(8.4, ground(7.5) - 3), 10, 30], ...[10.5, 15.2, 20.6, 25.4].map((w, i): [Pt, number, number] => [south(n0)(w, g - 4.4), 18, 30 + i * 4]),
  ]
  roots.forEach(([[x, y], width, height], k) => {
    each(6, (v) => {
      const seed = 7300 + k * 400 + v * 53
      const [lean, reach] = [(noise(seed) - 0.5) * width, height * (0.45 + noise(seed + 1) * 0.55)]
      const pts = samples(10).map((t): Pt => [x + lean * t + Math.sin(t * 7 + v * 2) * 1.5, y - reach * t])
      to.put('vines', line(pts))
      pts.forEach(([px, py], i) => each(Math.round(4 - i * 0.25), (j) => {
        const q = seed + i * 11 + j
        to.put(`ivy${Math.floor(noise(q + 2) * 3)}`, blob([px + (noise(q) - 0.5) * 6, py + (noise(q + 1) - 0.5) * 4], 0.9 + noise(q + 3) * 0.8, 0.7 + noise(q + 4) * 0.5, q, 0.5, noise(q + 5) * 90))
        return ''
      }))
      return ''
    })
  })
  // Bordo novo saído de uma junta, na quina do patamar da ala leste: o tronco torto, três galhos e a copa em tufos.
  const [bx, by] = P(EAST.w0 - APRON + 0.3, EAST.n0 + 0.1, terrace)
  const crown: Pt[] = [[bx + 5, by - 15], [bx + 9, by - 11], [bx + 1, by - 18], [bx + 11, by - 15], [bx + 6, by - 20]]
  to.put('sapling', `M${num(bx)} ${num(by)}q1 -6 4 -9t3 -8` + crown.slice(0, 3).map(([x, y]) => `M${num(bx + 3.4)} ${num(by - 8)}L${num(x)} ${num(y)}`).join(''))
  crown.forEach(([x, y], i) => each(5, (j) => {
    to.put(`foliage${(i + j) % 3}`, blob([x + (noise(i * 9 + j + 7900) - 0.5) * 7, y + (noise(i * 7 + j + 7950) - 0.5) * 5], 2.6 + noise(i + j + 7960) * 1.6, 1.8 + noise(i + j + 7970), 7980 + i * 5 + j, 0.5))
    return ''
  }))
  to.put('snowCaps', crown.map(([x, y], i) => blob([x, y - 1], 2.2, 0.7, 7990 + i, 0.4)).join(''))
  /*
   * Para-raios: a cordoalha de cobre, já verde, desce do piso pelo pilar da quina sudeste presa em braçadeiras, e
   * segue pelo chão até a haste de terra.
   */
  const corner = skin(STAGE.w0, 0)
  const earth = ground(0) + BASE
  to.put('strap', line([corner(0.9, HEAD), corner(0.9, earth), P(STAGE.w0 - 0.7, -0.2, ground(0)), P(STAGE.w0 - 1.2, -0.6, ground(0))]))
  to.put('clamps', span(earth + 0.8, HEAD - 0.4, 1.5).map((h) => line([corner(0.82, h), corner(0.98, h)])).join(''))
  // Pombos nas nuki da frente (a coluna e o nível de cada um), aos pares ou sozinhos, e dois na tabuinha de uma viga.
  const perches: [number, number, number][] = [[13.3, 0, 1], [14, 0, -1], [19.7, 1, -1], [22.4, 0, 1], [22.9, 0, 1], [16.6, 2, -1], [10.7, 1, 1], [25.3, 3, -1], [11.2, 3, 1]]
  perches.forEach(([w, level, dir], i) => pigeon(to, P(w, 0, LEVELS[level] + NH), dir, 8000 + i * 7))
  pigeon(to, P(21, -0.6, -0.37), -1, 8100)
  return to
}
const EXTRAS = extras()

function Extras({ s }: { s: Season }) {
  const art = EXTRAS
  const stone = STONE[s]
  const maple = [PALETTE.maple[s], PALETTE.mapleLight[s], PALETTE.mapleGold[s]]
  return (
    <g>
      <path d={art.d('path')} fill={shade(stone, 1.1)} />
      <path d={art.d('pathWear')} fill={shade(stone, 1.24)} opacity={0.5} />
      <path d={art.d('pathJoints')} stroke={shade(STONE_DARK[s], 0.8)} strokeWidth={0.4} />
      <path d={art.d('vines')} stroke={IVY_VINE[s]} strokeWidth={0.5} fill="none" />
      <g opacity={s === 3 ? 0.12 : 1}>
        {[0.72, 1, 1.3].map((k, i) => <path key={i} d={art.d(`ivy${i}`)} fill={shade(IVY[s], k)} />)}
      </g>
      <path d={art.d('lantern')} fill={shade(stone, 1.06)} stroke={shade(STONE_DARK[s], 0.7)} strokeWidth={0.3} />
      <path d={art.d('lanternShade')} fill={STONE_DARK[s]} opacity={0.55} />
      <path d={art.d('lanternWindow')} fill="#16130F" />
      <path d={art.d('lanternLines')} stroke={shade(STONE_DARK[s], 0.7)} strokeWidth={0.35} fill="none" />
      <path d={art.d('moss')} fill={MOSS[s]} opacity={MOSS_ALPHA[s]} />
      <path d={art.d('sapling')} stroke={PALETTE.bark[s]} strokeWidth={0.9} fill="none" strokeLinecap="round" />
      <g opacity={s === 3 ? 0 : 1}>
        {maple.map((fill, i) => <path key={i} d={art.d(`foliage${i}`)} fill={fill} opacity={0.92} />)}
      </g>
      <path d={art.d('stakeE')} fill="#1E1A16" />
      <path d={art.d('stakeS') + art.d('stakeT')} fill="#3A322A" />
      <path d={art.d('bamboo')} stroke={BAMBOO[s]} strokeWidth={1.1} />
      <path d={art.d('bambooNodes')} stroke={shade(BAMBOO[s], 0.6)} strokeWidth={0.3} />
      <path d={art.d('knots')} stroke="#14120E" strokeWidth={1.3} strokeLinecap="round" />
      <path d={art.d('strap')} stroke={BRONZE[s]} strokeWidth={0.6} fill="none" strokeLinejoin="round" />
      <path d={art.d('clamps')} stroke={shade(BRONZE[s], 0.6)} strokeWidth={0.7} />
      <path d={art.d('guano')} stroke="#E4E2DA" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
      <path d={art.d('pigeon')} fill={['#7E8494', '#78808E', '#84808A', '#7A8090'][s]} />
      <path d={art.d('pigeonWhite')} fill="#E8E6E0" />
      <path d={art.d('pigeonWing')} fill="#4E5462" opacity={0.75} />
      <path d={art.d('pigeonNeck')} stroke="#5E8A7A" strokeWidth={0.6} fill="none" opacity={0.8} />
      <path d={art.d('pigeonBeak')} stroke="#D8B48C" strokeWidth={0.5} strokeLinecap="round" />
      <g opacity={on(s, 3)}>
        <path d={art.d('bambooSnow')} stroke={SNOW} strokeWidth={0.9} strokeLinecap="round" strokeDasharray="7 2 12 3" />
        <path d={art.d('snowCaps')} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Luz de fora sobre a estrutura inteira: o sol que acende a metade de baixo da face sul (a de cima fica na sombra do
 * piso em balanço) e, rente ao chão, a bruma do vale, que amarra o pé dos pilares às copas que os vizinhos põem na
 * frente.
 */
const FACE = quad(south(0), STAGE.w0 - 1, STAGE.w1 + 1, ground(0) - 3, HEAD) + quad(south(WING_ROW), EAST.w0 - 1, STAGE.w0 - 1, ground(WING_ROW) - 6, HEAD) +
  quad(south(WING_ROW), STAGE.w1 + 1, WEST.w1 + 1, ground(WING_ROW) - 6, HEAD)
function Light({ s }: { s: Season }) {
  const def = useDef()
  const [top, foot] = [P(18, 0, HEAD)[1], P(18, 0, ground(0) - 3)[1]]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kz-stage-sun')} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={foot}>
          <stop offset="0" stopColor={AIR[s]} stopOpacity="0.3" />
          <stop offset="0.22" stopColor={AIR[s]} stopOpacity="0" />
          <stop offset="0.5" stopColor={PALETTE.light[s]} stopOpacity={LIT[s] * 0.16} />
          <stop offset="0.8" stopColor={PALETTE.light[s]} stopOpacity={LIT[s] * 0.08} />
          <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={[0.3, 0.16, 0.26, 0.4][s]} />
        </linearGradient>
      </defs>
      <path d={FACE} fill={def.url('kz-stage-sun')} />
    </g>
  )
}

/*
 * Borda do piso, de cima para baixo: o topo das tábuas (a espessura delas à vista), as cabeças dos barrotes (neda) que
 * correm de sul a norte, com o vão escuro entre uma e outra, e a viga de cabeça da fileira. Nas faces leste vê-se de
 * lado a última tábua, o último barrote e a viga da coluna da ponta. As alas não têm fileira de pilares na borda: ali
 * uma viga de borda corre sobre as pontas em balanço das vigas de cabeça.
 */
const PLANK = 0.25
const SOUTH_EDGES: [number, number, number][] = [[WEST.n0, WEST.w0, WEST.w1], [EAST.n0, EAST.w0, EAST.w1], [STAGE.n0, STAGE.w0, STAGE.w1]]
const EAST_EDGES: [number, number, number][] = [[EAST.w0, EAST.n0, N1], [STAGE.w0, STAGE.n0, EAST.n0]]
function frame() {
  const to = sink()
  SOUTH_EDGES.forEach(([n, wa, wb], k) => {
    const f = south(n)
    if (n) {
      solid(to, 'beam', wa - 0.3, wb + 0.3, n + 0.05, n + 0.37, HEAD, -0.4)
      to.put('beamJoints', seg(south(n + 0.05), (wa + wb) / 2 + 0.4, HEAD, (wa + wb) / 2 + 0.4, -0.4))
      to.put('beamLit', seg(south(n + 0.05), wa - 0.3, -0.42, wb + 0.3, -0.42))
    }
    to.put('gap', quad(f, wa, wb, -0.4, -0.1))
    span(wa + 0.3, wb - 0.1, 0.6).forEach((w) => {
      to.put('joistS', quad(f, w - 0.09, w + 0.09, -0.38, -0.1))
      to.put('joistE', shape([f(w - 0.09, -0.38), f(w - 0.09, -0.1), P(w - 0.09, n + 0.3, -0.1), P(w - 0.09, n + 0.3, -0.38)]))
    })
    to.put('endsS', quad(f, wa, wb, -0.1, 0))
    to.put('ticks', span(wa, wb, PLANK).map((w) => seg(f, w, -0.1, w, 0)).join(''))
    to.put('lit', seg(f, wa, 0, wb, 0))
    // Escorridos da água que cai pelas juntas do piso, sobre os barrotes e a viga.
    to.put('drips', each(Math.round((wb - wa) * 2.5), (i) => {
      const w = lerp(wa, wb, noise(k * 97 + i + 3100))
      return seg(f, w, -0.1, w, -0.3 - noise(k * 89 + i + 3200) ** 2 * 0.65)
    }))
    // Pingentes de gelo na borda, e a neve que passa dela.
    to.put('icicles', each(Math.round((wb - wa) * 3), (i) => {
      if (noise(k * 71 + i + 3300) < 0.4) return ''
      const w = lerp(wa, wb, (i + noise(k * 73 + i + 3400)) / ((wb - wa) * 3))
      return shape([f(w - 0.04, -0.1), f(w, -0.25 - noise(k * 79 + i + 3500) * 0.5), f(w + 0.04, -0.1)])
    }))
    to.put('snowLip', each(Math.round((wb - wa) * 1.5), (i) => blob(f(lerp(wa, wb, (i + 0.5) / ((wb - wa) * 1.5)), -0.02), 4.2, 0.9 + noise(k * 61 + i + 3600) * 0.7, k * 53 + i + 3700, 0.3, 9)))
  })
  EAST_EDGES.forEach(([w, na, nb], k) => {
    const f = east(w)
    to.put('sideBeam', quad(east(w - 0.16), na + (k ? -0.16 : 0.37), nb, HEAD, -0.4))
    to.put('sideBeamLit', seg(east(w - 0.16), na + (k ? -0.16 : 0.37), -0.42, nb, -0.42))
    to.put('sideBeamT', quad(deck(-0.4), w - 0.16, w, na, nb))
    to.put('sideJoist', quad(f, na, nb, -0.4, -0.1))
    to.put('sideJoints', span(na + 1.3, nb - 0.4, 2.2).map((n) => line([f(n, -0.4), f(n, -0.25), f(n + 0.3, -0.25), f(n + 0.3, -0.1)])).join(''))
    to.put('sidePlank', quad(f, na, nb, -0.1, 0))
    to.put('sideLit', seg(f, na, 0, nb, 0))
    to.put('sideDrips', each(Math.round((nb - na) * 2), (i) => {
      const n = lerp(na, nb, noise(k * 43 + i + 3800))
      return seg(f, n, -0.1, n, -0.3 - noise(k * 47 + i + 3900) ** 2 * 0.6)
    }))
    to.put('icicles', each(Math.round((nb - na) * 2.5), (i) => {
      if (noise(k * 31 + i + 4000) < 0.5) return ''
      const n = lerp(na, nb, noise(k * 37 + i + 4100))
      return shape([f(n - 0.06, -0.1), f(n, -0.25 - noise(k * 41 + i + 4200) * 0.45), f(n + 0.06, -0.1)])
    }))
  })
  return to
}
const FRAME = frame()

/*
 * Piso: tábuas de hinoki de PLANK m correndo de sul a norte, cada fiada em três ou quatro tábuas emendadas de topo (são
 * mais de quatrocentas no palco e nas alas). Cada tábua tem o seu tom: prateada, escurecida pela chuva, ainda quente ou
 * nova, de uma troca recente. Por cima, os veios, os nós, o lustro de onde todo mundo pisa (junto do guarda-corpo da
 * frente e no caminho do salão), as manchas de água junto das bordas e a linha de pingos do beiral do salão.
 */
const AREAS = [{ w0: STAGE.w0, w1: STAGE.w1, n0: STAGE.n0 }, { w0: EAST.w0, w1: EAST.w1, n0: EAST.n0 }, { w0: WEST.w0, w1: WEST.w1, n0: WEST.n0 }]
const OUTLINE: Pt[] = [[WEST.w1, WEST.n0], [STAGE.w1, WEST.n0], [STAGE.w1, 0], [STAGE.w0, 0], [STAGE.w0, EAST.n0], [EAST.w0, EAST.n0], [EAST.w0, N1], [WEST.w1, N1]]
const FLOOR = shape(OUTLINE.map(([w, n]) => P(w, n)))
// Onde o beiral do salão pinga no piso.
const DRIP_N = 7.2
// Um ponto qualquer do piso: a área sorteada pelo tamanho, e nela o ponto, puxado para a borda da frente por bias.
const spot = (q: number, bias = 1): Pt => {
  const { w0, w1, n0 } = AREAS[noise(q) < 0.72 ? 0 : noise(q) < 0.86 ? 1 : 2]
  return [lerp(w0, w1, noise(q + 1)), lerp(n0, N1 - 0.5, noise(q + 2) ** bias)]
}
/*
 * Trilha pisada na neve, em T: a faixa junto do guarda-corpo da frente, onde todo mundo para para olhar o vale, e o
 * caminho que vem do salão. As bordas são tortas, de pegadas que saem da linha.
 */
const TRAIL: Pt[] = ([[10, 0.75], [26, 0.75], [26, 2], [19.3, 2], [19.3, N1 - 0.3], [16.7, N1 - 0.3], [16.7, 2], [10, 2]] as Pt[]).flatMap(([w, n], i, all) => {
  const [w1, n1] = all[(i + 1) % all.length]
  const steps = Math.ceil(Math.hypot(w1 - w, n1 - n) / 0.6)
  return Array.from({ length: steps }, (_, k): Pt => [lerp(w, w1, k / steps) + (noise(i * 50 + k + 4300) - 0.5) * 0.3, lerp(n, n1, k / steps) + (noise(i * 50 + k + 4400) - 0.5) * 0.3])
})
const inTrail = ([w, n]: Pt) => (n > 0.6 && n < 2.15 && w > 9.8 && w < 26.2) || (n >= 2 && w > 16.5 && w < 19.5)
function floor() {
  const to = sink()
  const f = deck()
  AREAS.forEach(({ w0, w1, n0 }, a) => span(w0, w1 - PLANK, PLANK).forEach((w, i) => {
    to.put('seams', seg(f, w, n0, w, N1))
    for (let n = n0, b = 0; n < N1; b++) {
      const q = 6000 + a * 4000 + i * 37 + b
      const end = Math.min(N1, n + 1.7 + noise(q) * 1.9)
      const tone = noise(q + 1)
      if (tone < 0.48) to.put(tone < 0.17 ? 'pale' : tone < 0.32 ? 'dark' : tone < 0.43 ? 'warm' : 'fresh', quad(f, w + 0.01, w + PLANK - 0.01, n, end))
      if (end < N1) to.put('joints', seg(f, w, end, w + PLANK, end))
      to.put(b % 2 ? 'grainDark' : 'grainPale', each(2, (j) => {
        const [x, y] = [w + PLANK * (0.2 + noise(q + 3 + j) * 0.6), lerp(n, end, noise(q + 5 + j) * 0.6)]
        return seg(f, x, y, x, Math.min(end, y + 0.5 + noise(q + 7 + j) * 1.2))
      }))
      if (noise(q + 9) < 0.14) to.put('knots', dot(f(w + PLANK / 2, lerp(n, end, noise(q + 10)))))
      // Fresta: tábuas que encolheram e deixam ver o escuro debaixo.
      if (noise(q + 11) < 0.06) to.put('gaps', seg(f, w, n + 0.2, w, end - 0.2))
      n = end
    }
  }))
  /*
   * Tarugos (umeki) que tapam as cavilhas com que cada tábua é presa aos barrotes, em linhas de leste a oeste sobre
   * cada viga de cabeça; e, rente ao guarda-corpo da frente, os rasgos por onde a água da chuva sai do piso.
   */
  AREAS.forEach(({ w0, w1, n0 }) => span(Math.ceil(n0 / BAY) * BAY + 0.3, N1 - 0.5, BAY / 2).forEach((n, j) => {
    to.put('plugs', span(w0 + PLANK / 2, w1, PLANK).map((w, i) => (noise(j * 300 + i + 5500) < 0.85 ? dot(f(w, n + (i % 2) * 0.06)) : '')).join(''))
  }))
  to.put('scuppers', span(STAGE.w0 + 1.5, STAGE.w1 - 1, 3).map((w) => quad(f, w - 0.2, w + 0.2, 0.02, 0.14) + seg(f, w, 0.14, w + 0.05, 0.7)).join(''))
  // Lustro dos passos.
  to.put('wear', each(16, (i) => blob(P(lerp(10, 26, (i + noise(i + 4500)) / 16), 0.5 + noise(i + 4510) * 1.3), 12 + noise(i + 4520) * 8, 2 + noise(i + 4530) * 1.6, 4540 + i, 0.4, 9)) +
    each(9, (i) => blob(P(18 + (noise(i + 4550) - 0.5) * 2.4, lerp(2, N1, (i + 0.5) / 9)), 9 + noise(i + 4560) * 5, 4 + noise(i + 4570) * 2, 4580 + i, 0.4, -20)))
  // Manchas de água: junto das bordas, onde a chuva bate mais, e espalhadas.
  to.put('water', each(70, (i) => {
    const edge = noise(i + 4600) < 0.6
    const [w, n] = spot(4610 + i * 3, edge ? 3 : 1)
    return blob(P(w, n), 2 + noise(i + 4620) * 6, 0.8 + noise(i + 4630) * 1.6, 4640 + i, 0.5, edge ? 9 : -20)
  }))
  to.put('dripLine', each(60, (i) => blob(P(lerp(STAGE.w0, STAGE.w1, (i + noise(i + 4700)) / 60), DRIP_N + (noise(i + 4710) - 0.5) * 0.3), 1 + noise(i + 4720) * 1.6, 0.6, 4730 + i, 0.5)))
  // Musgo fino nas juntas da borda da frente, onde a água demora a secar.
  to.put('moss', each(46, (i) => {
    const [w, n] = spot(4800 + i * 3, 5)
    const x = Math.round(w / PLANK) * PLANK
    return seg(f, x, n, x, n + 0.2 + noise(i + 4810) * 0.5)
  }))
  /*
   * Sombras no piso, com o sol do sul-sudoeste: a dos guarda-corpos da frente cai para dentro (as três travessas e os
   * pilaretes), a do guarda-corpo oeste do palco cai para leste; os telhados das alas escurecem o piso delas, e junto
   * do salão o beiral tira a luz do céu.
   */
  const fall = (h: number): Pt => [SUN[0] * h, SUN[1] * h]
  SOUTH_EDGES.forEach(([n, wa, wb]) => {
    const east0 = n ? wa : STAGE.w0
    ;[RAIL_SILL, RAIL_MID, STAGE.rail].forEach((h) => to.put('railShade', seg(f, Math.max(east0, wa + fall(h)[0]), n + fall(h)[1], wb + fall(h)[0], n + fall(h)[1])))
    span(wa + 1, wb, 1).forEach((w) => to.put('railShade', seg(f, w, n, w + fall(STAGE.rail)[0], n + fall(STAGE.rail)[1])))
  })
  ;[RAIL_MID, STAGE.rail].forEach((h) => to.put('railShade', seg(f, STAGE.w1 + fall(h)[0], fall(h)[1], STAGE.w1 + fall(h)[0], WEST.n0)))
  span(1, WEST.n0 - 1, 1).forEach((n) => to.put('railShade', seg(f, STAGE.w1, n, STAGE.w1 + fall(STAGE.rail)[0], n + fall(STAGE.rail)[1])))
  WINGS.forEach(({ w0, w1, n0 }) => to.put('roofShade', quad(f, w0, w1, n0 + 1.4, N1)))
  to.put('eaveShade', quad(f, STAGE.w0, STAGE.w1, HALL.n0 - 1.2, N1))
  // Pétalas e folhas: espalhadas, e juntadas pelo vento ao pé do guarda-corpo da frente.
  each(260, (i) => {
    const [w, n] = i % 4 ? spot(4900 + i * 5, 1.6) : [lerp(STAGE.w0, STAGE.w1, noise(i + 4910)), 0.08 + noise(i + 4920) * 0.3]
    to.put('petals', petal(P(w, n), 0.6 + noise(i + 4930) * 0.5, 4940 + i))
    if (i < 190) to.put(`leaf${i % 3}`, leaf(P(w + 0.2, n + 0.1), 0.9 + noise(i + 4950) * 0.9, noise(i + 4960) * 6))
    return ''
  })
  /*
   * Neve: manta em todo o palco e na frente das alas (para dentro o telhado delas a segura), aberta na trilha pisada. O
   * contorno e a trilha vão no mesmo caminho, preenchido em evenodd: a trilha fica furada e mostra as tábuas molhadas.
   */
  const ragged = (wa: number, wb: number, seed: number) => span(0, 1, 1 / 12).map((t): Pt => [lerp(wa, wb, t), EAST.n0 + 1.5 + noise(seed + t * 40) * 0.8])
  const blanket: Pt[] = [[WEST.w1, WEST.n0], [STAGE.w1, WEST.n0], [STAGE.w1, 0], [STAGE.w0, 0], [STAGE.w0, EAST.n0], [EAST.w0, EAST.n0], ...ragged(EAST.w0, EAST.w1, 5000), [STAGE.w0, N1], [STAGE.w1, N1], ...ragged(WEST.w0, WEST.w1, 5100)]
  to.put('snow', shape(blanket.map(([w, n]) => P(w, n))) + shape(TRAIL.map(([w, n]) => P(w, n))))
  to.put('trail', shape(TRAIL.map(([w, n]) => P(w, n))))
  // Pegadas soltas fora da trilha, e os montinhos que os pés empurram para as bordas dela.
  each(110, (i) => {
    const c = spot(5200 + i * 3)
    if (c[0] > STAGE.w0 + 0.3 && c[0] < STAGE.w1 - 0.3 && !inTrail(c)) to.put('prints', blob(P(c[0], c[1]), 1.3, 0.6, 5210 + i, 0.3, noise(i + 5220) * 60 - 30))
    return ''
  })
  to.put('ridges', TRAIL.map(([w, n], i) => (noise(i + 5300) < 0.6 ? blob(P(w, n), 2.4 + noise(i + 5310) * 2, 0.8, 5320 + i, 0.4, 9) : '')).join(''))
  return to
}

/*
 * Guarda-corpo (kōran) de um trecho da borda, de a até b (em w e n): os pilaretes principais (oyabashira) de 3 em 3 m
 * com o giboshi de bronze, os montantes finos entre eles, e as três travessas: o jifuku rente ao piso, o hirageta no
 * meio e o hokogi em cima, que é onde as mãos pousam. Nas quinas as travessas se cruzam e passam ext m da quina, com a
 * ponteira de bronze. Tudo em caixas, com a face sul acesa, a leste na sombra e o tampo claro.
 */
const RAIL_SILL = 0.12
const RAIL_MID = 0.6
const POST = 1.24
// Giboshi: a luva, o colo, o bulbo de cebola e a ponta, assentado no topo p do pilarete.
const giboshi = ([x, y]: Pt) => {
  const o = (dx: number, dy: number) => `${num(x + dx)} ${num(y - dy)}`
  return `M${o(-1.25, 0)}L${o(-1.25, 0.9)}L${o(-0.7, 1.2)}Q${o(-2.2, 2.5)} ${o(-1, 3.6)}Q${o(-0.2, 4.2)} ${o(0, 5.3)}Q${o(0.2, 4.2)} ${o(1, 3.6)}Q${o(2.2, 2.5)} ${o(0.7, 1.2)}L${o(1.25, 0.9)}L${o(1.25, 0)}Z`
}
function koran(to: Sink, [wa, na]: Pt, [wb, nb]: Pt, [e0, e1]: Pt, seed: number) {
  const len = Math.hypot(wb - wa, nb - na)
  const [uw, un] = [(wb - wa) / len, (nb - na) / len]
  // Caixa ao longo do trecho, de d0 a d1 m a partir de a, com meia largura r e de h0 a h1.
  const piece = (key: string, d0: number, d1: number, r: number, h0: number, h1: number) => {
    const [w0, w1] = [wa + uw * d0, wa + uw * d1].sort((x, y) => x - y)
    const [n0, n1] = [na + un * d0, na + un * d1].sort((x, y) => x - y)
    solid(to, key, w0 - Math.abs(un) * r, w1 + Math.abs(un) * r, n0 - Math.abs(uw) * r, n1 + Math.abs(uw) * r, h0, h1)
  }
  const at = (d: number, h: number) => P(wa + uw * d, na + un * d, h)
  const bays = Math.round(len / 3)
  span(0, len, len / (bays * 3)).forEach((d, i) => {
    if (i % 3) {
      piece('strut', d - 0.035, d + 0.035, 0.035, RAIL_SILL + 0.07, STAGE.rail - 0.1)
      // Dado (to) entre o montante e o hokogi.
      piece('block', d - 0.08, d + 0.08, 0.06, STAGE.rail - 0.2, STAGE.rail - 0.11)
      return
    }
    piece('post', d - 0.08, d + 0.08, 0.08, 0, POST)
    to.put('giboshi', giboshi(at(d, POST)))
    to.put('giboshiLit', `M${num(at(d, POST)[0] - 0.9)} ${num(at(d, POST)[1] - 1.6)}q-.5 .9 .1 1.7`)
    to.put('giboshiSnow', blob(add(at(d, POST), [0, -3.4]), 1.5, 0.9, seed + i, 0.3))
    to.put('sleeve', line([add(at(d, POST - 0.2), [-0.9, 0]), add(at(d, POST - 0.2), [1.3, 0])]))
  })
  piece('sill', -e0, len + e1, 0.07, RAIL_SILL - 0.07, RAIL_SILL + 0.07)
  piece('mid', -e0, len + e1, 0.04, RAIL_MID - 0.04, RAIL_MID + 0.04)
  piece('top', -e0, len + e1, 0.07, STAGE.rail - 0.11, STAGE.rail)
  /*
   * Ferragens (kazari-kanagu): chapas de bronze onde cada travessa encontra um pilarete, dos dois lados dele, e a
   * sapata que protege o pé do pilarete da água.
   */
  span(0, len, len / bays).forEach((d) => {
    ;[RAIL_SILL, RAIL_MID, STAGE.rail - 0.055].forEach((h) => to.put('fittings', line([at(Math.max(0, d - 0.2), h), at(Math.max(0, d - 0.09), h)]) + line([at(Math.min(len, d + 0.09), h), at(Math.min(len, d + 0.2), h)])))
    to.put('shoes', line([add(at(d, 0.05), [-1, 0]), add(at(d, 0.05), [1.4, 0])]))
  })
  // Nas pontas livres o hokogi termina erguido (sori), como a ponta de um beiral.
  if (e0) to.put('sori', line([at(-e0, STAGE.rail - 0.05), at(-e0 - 0.16, STAGE.rail + 0.02), at(-e0 - 0.26, STAGE.rail + 0.12)]))
  if (e1) to.put('sori', line([at(len + e1, STAGE.rail - 0.05), at(len + e1 + 0.16, STAGE.rail + 0.02), at(len + e1 + 0.26, STAGE.rail + 0.12)]))
  // Ponteiras de bronze nas pontas que passam das quinas.
  ;[[e0, -e0, -e0 + 0.12], [e1, len + e1 - 0.12, len + e1]].forEach(([e, d0, d1]) => {
    if (e) [[RAIL_SILL, 0.075], [RAIL_MID, 0.045], [STAGE.rail - 0.055, 0.075]].forEach(([h, r]) => piece('ferrule', d0, d1, r, h - r, h + r))
  })
  // O hokogi gasto e lustroso de mãos, em trechos; e a neve que assenta nele e no jifuku, falhada onde alguém a tirou.
  each(bays * 3, (i) => {
    const d = (len * (i + noise(seed + i * 3))) / (bays * 3)
    to.put('wear', line([at(d, STAGE.rail), at(Math.min(len, d + 0.3 + noise(seed + i * 5) * 0.7), STAGE.rail)]))
    if (noise(seed + i * 7) < 0.8) to.put('snowTop', line([at(d, STAGE.rail + 0.06), at(Math.min(len, d + len / (bays * 3) - 0.08), STAGE.rail + 0.06)]))
    if (noise(seed + i * 11) < 0.7) to.put('snowSill', line([at(d, RAIL_SILL + 0.11), at(Math.min(len, d + len / (bays * 3) - 0.1), RAIL_SILL + 0.11)]))
    if (noise(seed + i * 13) < 0.25) to.put(`leaf${i % 3}`, leaf(at(d, 0.03), 1.1, noise(seed + i) * 6))
    return ''
  })
  // Veios nas travessas de baixo.
  to.put('grain', each(bays * 2, (i) => line([at(len * noise(seed + i * 17), RAIL_SILL), at(Math.min(len, len * noise(seed + i * 17) + 0.8), RAIL_SILL)])))
  return to
}
const END = N1 - 0.4
type Run = [Pt, Pt, Pt]
// Os de trás (oeste), que ficam atrás das pessoas; os da frente (sul e leste), por cima delas, do mais longe ao mais perto.
const BACK_RUNS: Run[] = [[[WEST.w1, WEST.n0], [WEST.w1, END], [0.3, 0]], [[STAGE.w1, 0], [STAGE.w1, WEST.n0], [0.3, 0]]]
const FRONT_RUNS: Run[] = [
  [[WEST.w1, WEST.n0], [WEST.w0, WEST.n0], [0.3, 0]],
  [[EAST.w0, EAST.n0], [EAST.w0, END], [0.3, 0]],
  [[EAST.w1, EAST.n0], [EAST.w0, EAST.n0], [0, 0.3]],
  [[STAGE.w0, 0], [STAGE.w0, EAST.n0], [0.3, 0]],
  [[STAGE.w1, 0], [STAGE.w0, 0], [0.3, 0.3]],
]
const BACK_RAILS = BACK_RUNS.reduce((to, [a, b, ext], i) => koran(to, a, b, ext, 5400 + i * 200), sink())
const FRONT_RAILS = FRONT_RUNS.reduce((to, [a, b, ext], i) => koran(to, a, b, ext, 5800 + i * 200), sink())
const FLOOR_ART = floor()

function Frame({ s }: { s: Season }) {
  const wood = KEYAKI[s]
  return (
    <g>
      <path d={FRAME.d('beamS')} fill={shade(wood, 1.02)} />
      <path d={FRAME.d('beamE')} fill={shade(wood, 0.55)} />
      <path d={FRAME.d('beamT')} fill={shade(wood, 1.3)} />
      <path d={FRAME.d('beamJoints')} stroke={shade(wood, 0.4)} strokeWidth={0.4} />
      <path d={FRAME.d('beamLit')} stroke={PALETTE.light[s]} strokeWidth={0.4} opacity={LIT[s] * 0.5} />
      <path d={FRAME.d('sideBeam')} fill={shade(wood, 0.6)} />
      <path d={FRAME.d('sideBeamT')} fill={shade(wood, 1.1)} />
      <path d={FRAME.d('sideBeamLit')} stroke={shade(wood, 1.3)} strokeWidth={0.4} opacity={0.5} />
      <path d={FRAME.d('gap')} fill={shade(wood, 0.3)} />
      <path d={FRAME.d('joistE')} fill={shade(wood, 0.55)} />
      <path d={FRAME.d('joistS')} fill={shade(wood, 1.25)} />
      <path d={FRAME.d('sideJoist')} fill={shade(wood, 0.7)} />
      <path d={FRAME.d('sideJoints')} stroke={shade(wood, 0.4)} strokeWidth={0.35} fill="none" />
      <path d={FRAME.d('endsS')} fill={shade(HINOKI[s], 0.92)} />
      <path d={FRAME.d('ticks')} stroke={shade(HINOKI_DARK[s], 0.7)} strokeWidth={0.3} />
      <path d={FRAME.d('sidePlank')} fill={shade(HINOKI_DARK[s], 0.86)} />
      <path d={FRAME.d('drips') + FRAME.d('sideDrips')} stroke={shade(wood, 0.3)} strokeWidth={0.5} opacity={0.5} strokeLinecap="round" />
      <path d={FRAME.d('lit') + FRAME.d('sideLit')} stroke={PALETTE.light[s]} strokeWidth={0.5} opacity={LIT[s]} />
      <g opacity={on(s, 3)}>
        <path d={FRAME.d('icicles')} fill="#E6EEF6" opacity={0.9} />
        <path d={FRAME.d('snowLip')} fill={SNOW} />
      </g>
    </g>
  )
}

function Floor({ s }: { s: Season }) {
  const def = useDef()
  const art = FLOOR_ART
  const [front, back] = [P(18, 0), P(18, N1)]
  return (
    <g>
      <defs>
        {/* A luz no piso: cheia na borda da frente, caindo para o salão. */}
        <linearGradient id={def.id('kz-stage-floor')} gradientUnits="userSpaceOnUse" x1={front[0]} y1={front[1]} x2={back[0]} y2={back[1]}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.1 + LIT[s] * 0.2} />
          <stop offset="0.6" stopColor={PALETTE.light[s]} stopOpacity="0" />
          <stop offset="1" stopColor={AIR[s]} stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <path d={FLOOR} fill={HINOKI[s]} />
      <path d={art.d('pale')} fill={HINOKI_PALE[s]} opacity={0.75} />
      <path d={art.d('dark')} fill={HINOKI_DARK[s]} opacity={0.7} />
      <path d={art.d('warm')} fill={shade(KEYAKI[s], 1.5)} opacity={0.35} />
      <path d={art.d('fresh')} fill={NEW_WOOD[s]} opacity={0.5} />
      <path d={art.d('water')} fill={HINOKI_DARK[s]} opacity={0.3} />
      <path d={art.d('dripLine')} fill={shade(HINOKI_DARK[s], 0.8)} opacity={0.4} />
      <path d={art.d('wear')} fill={HINOKI_PALE[s]} opacity={0.3} />
      <path d={art.d('grainDark')} stroke={shade(HINOKI_DARK[s], 0.8)} strokeWidth={0.3} opacity={0.5} />
      <path d={art.d('grainPale')} stroke={HINOKI_PALE[s]} strokeWidth={0.3} opacity={0.6} />
      <path d={art.d('seams')} stroke={shade(HINOKI_DARK[s], 0.62)} strokeWidth={0.35} opacity={0.75} />
      <path d={art.d('joints')} stroke={shade(HINOKI_DARK[s], 0.55)} strokeWidth={0.4} opacity={0.8} />
      <path d={art.d('gaps')} stroke={shade(HINOKI_DARK[s], 0.3)} strokeWidth={0.6} />
      <path d={art.d('knots')} stroke={shade(HINOKI_DARK[s], 0.6)} strokeWidth={0.9} strokeLinecap="round" />
      <path d={art.d('plugs')} stroke={shade(HINOKI_DARK[s], 0.7)} strokeWidth={0.55} strokeLinecap="round" opacity={0.7} />
      <path d={art.d('scuppers')} fill={shade(HINOKI_DARK[s], 0.5)} stroke={shade(HINOKI_DARK[s], 0.6)} strokeWidth={0.4} opacity={0.6} />
      <path d={art.d('moss')} stroke={MOSS[s]} strokeWidth={0.6} opacity={MOSS_ALPHA[s] * 0.7} />
      <path d={FLOOR} fill={def.url('kz-stage-floor')} />
      <path d={art.d('roofShade')} fill={AIR[s]} opacity={0.32} />
      <path d={art.d('eaveShade')} fill={AIR[s]} opacity={0.14} />
      <path d={art.d('railShade')} stroke={AIR[s]} strokeWidth={1} opacity={0.12 + LIT[s] * 0.3} />
      <g opacity={on(s, 2)}>
        {FALLEN.map((fill, i) => <path key={i} d={art.d(`leaf${i}`)} fill={fill} />)}
      </g>
      <path d={art.d('petals')} fill={PETAL} opacity={on(s, 0)} />
      <g opacity={on(s, 3)}>
        <path d={art.d('trail')} fill={AIR[s]} opacity={0.28} />
        <path d={art.d('snow')} fill={SNOW} fillRule="evenodd" />
        <path d={art.d('trail')} fill="none" stroke={SNOW_SHADE} strokeWidth={1.2} strokeLinejoin="round" />
        <path d={art.d('ridges')} fill={SNOW} />
        <path d={art.d('prints')} fill={SNOW_SHADE} />
        <path d={art.d('roofShade')} fill={SNOW_SHADE} opacity={0.25} />
      </g>
    </g>
  )
}

function Koran({ art, s }: { art: Sink; s: Season }) {
  const wood = shade(KEYAKI[s], 1.08)
  const faces = (key: string, k = 1) => (
    <>
      <path d={art.d(`${key}E`)} fill={shade(wood, 0.6 * k)} />
      <path d={art.d(`${key}S`)} fill={shade(wood, 1.2 * k)} />
      <path d={art.d(`${key}T`)} fill={shade(wood, 1.55 * k)} />
    </>
  )
  return (
    <g>
      {faces('strut', 0.92)}
      {faces('block')}
      {faces('sill')}
      {faces('mid')}
      {faces('top', 1.05)}
      <path d={art.d('grain')} stroke={shade(wood, 0.5)} strokeWidth={0.3} opacity={0.5} />
      <path d={art.d('wear')} stroke={HINOKI_PALE[s]} strokeWidth={0.7} opacity={0.75} strokeLinecap="round" />
      {faces('post')}
      <path d={art.d('sori')} stroke={BRONZE[s]} strokeWidth={1.1} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={art.d('ferruleE')} fill={shade(BRONZE[s], 0.6)} />
      <path d={art.d('ferruleS') + art.d('ferruleT')} fill={BRONZE[s]} />
      <path d={art.d('sleeve')} stroke={shade(BRONZE[s], 0.8)} strokeWidth={0.8} />
      <path d={art.d('fittings')} stroke={BRONZE[s]} strokeWidth={1.3} opacity={0.9} />
      <path d={art.d('shoes')} stroke={shade(BRONZE[s], 0.7)} strokeWidth={1} />
      <path d={art.d('giboshi')} fill={BRONZE[s]} stroke={shade(BRONZE[s], 0.5)} strokeWidth={0.3} />
      <path d={art.d('giboshiLit')} stroke={shade(BRONZE[s], 1.8)} strokeWidth={0.4} fill="none" opacity={0.4 + LIT[s] * 0.5} strokeLinecap="round" />
      <g opacity={on(s, 2)}>
        {FALLEN.map((fill, i) => <path key={i} d={art.d(`leaf${i}`)} fill={fill} />)}
      </g>
      <g opacity={on(s, 3)}>
        <path d={art.d('snowSill')} stroke={SNOW} strokeWidth={1} strokeLinecap="round" />
        <path d={art.d('snowTop')} stroke={SNOW} strokeWidth={1.5} strokeLinecap="round" />
        <path d={art.d('giboshiSnow')} fill={SNOW} />
      </g>
    </g>
  )
}

/** O palco, o piso, a estrutura de pilares e o chão debaixo dela. Nada aqui anima. */
export function Stage({ s }: { s: Season }) {
  return (
    <g>
      <path d={BANK} fill={EARTH[s]} />
      {TIERS.map((r, k) => (
        <g key={r}>
          <Tier k={k} s={s} />
          <Works k={k} s={s} />
          {k > 0 && <Row k={k - 1} s={s} />}
          {k > 0 && <Marks k={k - 1} s={s} />}
          {k > 0 && r > 0 && <path d={VEILS[k - 1]} fill={AIR[s]} opacity={VEIL[s]} />}
        </g>
      ))}
      <Extras s={s} />
      <Light s={s} />
      <Frame s={s} />
      <Floor s={s} />
      <Koran art={BACK_RAILS} s={s} />
    </g>
  )
}

/** Os guarda-corpos das bordas sul e leste, por cima das pessoas. */
export const StageRail = ({ s }: { s: Season }) => <Koran art={FRONT_RAILS} s={s} />
