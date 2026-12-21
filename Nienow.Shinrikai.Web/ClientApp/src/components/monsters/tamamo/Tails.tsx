import { add, at, blob, frame, noise, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'

/*
 * Cauda de raposa pintada como nas gravuras: dourada e espessa, com o subpelo escuro na raiz, mechas longas e sedosas
 * que convergem para a ponta e o pincel branco no fim, de onde escapam fios soltos.
 *
 * Tudo é medido ao longo da espinha (t: 0 na raiz, 1 na ponta) e através dela (s: -1 na borda da esquerda, +1 na da
 * direita, antes do giro). As caudas se abrem de -18° a 78°, então o lado s < 0 fica sempre voltado para cima e para a
 * esquerda, para o luar, e o lado s > 0 cai na sombra e recebe o reflexo laranja dos kitsunebi em volta dela.
 *
 * O degradê dourado e o volume lateral vêm das defs da Tamamo (tamamo-tail, tamamo-tail-side); aqui não há degradê
 * nem filtro novo: a passagem de tom é feita por faixas empilhadas de opacidade baixa (cada uma mais estreita), e
 * cada camada de detalhe é um path só por cauda, para as nove caudas não pesarem.
 */

// Tons do pelo: subpelo e sulcos (sombra quente), o corpo das mechas, o brilho delas e o pincel da ponta.
const UNDERFUR = '#7A3E0A'
const GROOVE = '#8A4C10'
const CLUMP_DARK = '#B0661A'
const CLUMP_LIGHT = '#FAD58C'
const SHEEN = '#FFF4D8'
const BRUSH = '#FFFBF2'
const EMBER = '#FF8A2A'
const SHADE = '#5A2E08'
// Subpelo claro e fofo, que aparece onde o pelo de cima se abre na curva.
const UNDERCOAT = '#FBE4B8'

// Faixas que imitam degradê: [início, fim] em s, empilhadas da mais larga para a mais estreita.
const LIT_STEPS: [number, number][] = [[-0.97, -0.18], [-0.97, -0.46], [-0.97, -0.7]]
const SHADE_STEPS: [number, number][] = [[0.12, 0.97], [0.42, 0.97], [0.68, 0.97]]
// O subpelo escurece a raiz em três degraus que sobem cada vez menos.
const ROOT_STEPS = [0.14, 0.22, 0.32]

/**
 * Cauda de raposa: espinha curva (raiz na origem, ponta para cima arqueando para trás) com meia largura por ponto,
 * estreita na raiz e cheia até perto da ponta, que fecha arredondada como um pincel. O contorno é feito de lóbulos
 * inclinados para a ponta; por dentro, fios curtos que convergem para ela.
 */
function makeTail(length: number, bend: number, width: number, seed: number) {
  const spine: Pt[] = [[0, 0], [-6, -length * 0.35], [bend * 0.25, -length * 0.7], [bend, -length]]
  const half = (t: number) => (t >= 1 ? 0 : width * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.5) + 4 * (1 - t))
  const p = (t: number, s: number): Pt => {
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    return [x + nx * half(t) * s, y + ny * half(t) * s]
  }
  const count = 12
  const d = 1 / count
  // Cada mecha é um lóbulo com o bojo puxado para a ponta, como o pelo nas pinturas japonesas.
  const bulge = (k: number, side: number) => pt(p((k + 0.8) * d, side * (1.14 + noise(seed + k * 2 + side) * 0.12)))
  const left = Array.from({ length: count }, (_, k) => `Q${bulge(k, -1)} ${pt(p((k + 1) * d, -0.96))}`).join('')
  const right = Array.from({ length: count }, (_, k) => count - 1 - k).map((k) => `Q${bulge(k, 1)} ${pt(p(k * d, 0.96))}`).join('')
  const strands = (lanes: number[], offset: number) => [0.06, 0.22, 0.38, 0.54, 0.7].flatMap((from, row) =>
    lanes.map((s, i) => {
      const a = from + noise(seed + offset + row * 10 + i) * 0.1
      const b = Math.min(1.02, a + 0.15)
      return `M${pt(p(a, s))}Q${pt(p((a + b) / 2, s * 0.92))} ${pt(p(b, s * 0.75))}`
    })).join('')

  // Linha ao longo da cauda entre t0 e t1, a uma fração s da meia largura (s pode variar com t).
  const lane = (t0: number, t1: number, s: (t: number) => number, steps = 14) =>
    samples(steps).map((u) => {
      const t = t0 + (t1 - t0) * u
      return p(t, s(t))
    })
  const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
  // Faixa fechada entre duas linhas, para as passagens de luz e sombra.
  const band = (t0: number, t1: number, a: (t: number) => number, b: (t: number) => number) =>
    `${line(lane(t0, t1, a))}L${lane(t0, t1, b).reverse().map(pt).join('L')}Z`
  // As faixas afinam nas duas pontas, para não marcar degrau na raiz nem no pincel.
  const ease = (t0: number, t1: number) => (t: number) => Math.sin((Math.PI * (t - t0)) / (t1 - t0))
  const taper = (t0: number, t1: number, edge: number, inner: number) => {
    const e = ease(t0, t1)
    return (t: number) => edge + (inner - edge) * e(t)
  }

  // Luz do luar no lado de cima e núcleo de sombra no de baixo, em degraus.
  const lit = LIT_STEPS.map(([edge, inner]) => band(0.08, 0.9, () => edge, taper(0.08, 0.9, edge, inner))).join('')
  const shade = SHADE_STEPS.map(([inner, edge]) => band(0.06, 0.92, taper(0.06, 0.92, edge, inner), () => edge)).join('')
  // Subpelo: a raiz mais escura e mais densa, subindo em três degraus de bordas franjadas.
  const root = ROOT_STEPS.map((top, k) => {
    const fringe = samples(8).map((u, i): Pt => p(top * (0.82 + (i % 2 ? 0.18 : 0) + noise(seed + k * 9 + i) * 0.1), -0.96 + u * 1.92))
    return `${line(lane(0, top * 0.8, () => -0.96, 6))}L${fringe.map(pt).join('L')}L${lane(0, top * 0.8, () => 0.96, 6).reverse().map(pt).join('L')}Z`
  }).join('')

  // Brilho sedoso: a lente estreita onde o pelo liso reflete o luar, um pouco para dentro da borda de cima.
  const sheen = band(0.18, 0.74, taper(0.18, 0.74, -0.5, -0.62), taper(0.18, 0.74, -0.5, -0.34))
  const sheenCore = band(0.28, 0.62, taper(0.28, 0.62, -0.5, -0.56), taper(0.28, 0.62, -0.5, -0.44))

  /*
   * Mechas: tufos afilados que nascem numa fileira e se fecham mais adiante, puxados para o eixo como o pelo que
   * converge para a ponta. Ficam em três tons conforme o lado (luz, meio, sombra), cada tom num path só.
   */
  const lock = (t: number, s: number, len: number, w: number) => {
    const end = Math.min(0.97, t + len)
    const drift = (u: number) => s * (1 - 0.22 * u)
    const [b0, b1] = [p(t, s - w), p(t, s + w)]
    const [m0, m1] = [p(t + (end - t) * 0.5, drift(0.5) - w * 0.7), p(t + (end - t) * 0.5, drift(0.5) + w * 0.7)]
    const tip = p(end, drift(1))
    const base = p(t - 0.012, s)
    return { d: `M${pt(b0)}Q${pt(m0)} ${pt(tip)}Q${pt(m1)} ${pt(b1)}Q${pt(base)} ${pt(b0)}Z`, crest: `M${pt(b0)}Q${pt(m0)} ${pt(tip)}` }
  }
  const LOCK_ROWS = samples(10).slice(0, -1).map((u) => 0.08 + u * 0.72)
  const LOCK_LANES = [-0.8, -0.54, -0.28, -0.02, 0.24, 0.5, 0.76]
  const locks = LOCK_ROWS.flatMap((row, r) => LOCK_LANES.map((lane0, l) => {
    const k = seed * 31 + r * 7 + l
    const t = row + (noise(k + 400) - 0.5) * 0.05
    // As fileiras alternam de meia faixa, como escamas, para as mechas não alinharem em grade.
    const s = lane0 + (r % 2 ? 0.13 : 0) + (noise(k + 410) - 0.5) * 0.08
    return { s, ...lock(t, Math.max(-0.88, Math.min(0.88, s)), 0.12 + noise(k + 420) * 0.08, 0.07 + noise(k + 430) * 0.04) }
  }))
  // Crista das mechas do lado da luz: a borda de cima de cada tufo, onde o pelo dobra e pega o luar.
  const crests = locks.filter(({ s }) => s < -0.1).map(({ crest }) => crest).join('')
  const lockTone = (from: number, to: number) => locks.filter(({ s }) => s >= from && s < to).map(({ d }) => d).join('')

  // Sulcos escuros entre as mechas, mais fundos no lado da sombra.
  const grooves = LOCK_ROWS.flatMap((row, r) => LOCK_LANES.slice(1).map((lane0, l) => {
    const s = lane0 - 0.13 + (r % 2 ? 0.13 : 0)
    const t = row + 0.02 + noise(seed * 17 + r * 7 + l + 500) * 0.04
    return line(lane(t, Math.min(0.95, t + 0.1), (u) => s * (1 - 0.22 * ((u - t) / 0.1)), 3))
  })).join('')

  // Fios soltos que escapam dos lóbulos do contorno, levantados para fora e para a ponta.
  const flyaway = (side: number) => Array.from({ length: count - 1 }, (_, k) => {
    const t = (k + 0.85) * d
    const lift = 1.15 + noise(seed + k * 3 + side + 600) * 0.08
    const end = p(Math.min(1, t + d * (0.5 + noise(seed + k + side + 610) * 0.4)), side * (lift + 0.03))
    const strand = `M${pt(p(t - d * 0.2, side * 1.06))}Q${pt(p(t, side * lift))} ${pt(end)}`
    // Um fio a mais nos lóbulos alternados, mais curto.
    return k % 2 ? strand : `${strand}M${pt(p(t - d * 0.45, side * 1.02))}Q${pt(p(t - d * 0.2, side * (lift - 0.04)))} ${pt(p(t + d * 0.05, side * lift))}`
  }).join('')

  // Pincel da ponta: a franja branca descendo em dedos sobre o dourado, os fios que convergem e os que passam da ponta.
  const FINGERS = 9
  const fringe = samples(FINGERS * 2).map((u, i): Pt => {
    const s = -0.94 + u * 1.88
    const reach = i % 2 ? 0.85 + noise(seed + i + 700) * 0.03 : 0.91 + noise(seed + i + 710) * 0.02
    return p(reach, s)
  })
  const brush = `M${pt(fringe[0])}L${lane(0.9, 0.995, () => -0.94, 6).map(pt).join('L')}L${lane(0.9, 0.995, () => 0.94, 6).reverse().map(pt).join('L')}L${fringe.slice().reverse().map(pt).join('L')}Z`
  const brushCore = band(0.95, 0.995, () => -0.6, () => 0.6)
  const tipHairs = samples(10).map((u, i) => {
    const s = -0.8 + u * 1.6
    const from = p(0.87 + noise(seed + i + 720) * 0.04, s)
    const mid = p(0.96, s * 0.55)
    const out = p(1, 0)
    return `M${pt(from)}Q${pt(mid)} ${pt(out)}`
  }).join('')
  // Fios que passam da ponta: a espinha prolongada além de t = 1, abrindo num leque fino.
  const beyond = [-1, 0, 1].map((fan, i) => {
    const [x, y] = at(spine, 0.985)
    const [ex, ey] = at(spine, 1.012 + noise(seed + i + 750) * 0.01)
    const { nx, ny } = frame(spine, 1)
    return `M${num(x + nx * fan * 2)} ${num(y + ny * fan * 2)}Q${num(ex + nx * fan * 3)} ${num(ey + ny * fan * 3)} ${num(ex + nx * fan * 4)} ${num(ey + ny * fan * 4 + 1)}`
  }).join('')

  // Tufo da raiz: pelo curto e espesso que se abre em volta da base e some sob o mo.
  const tuft = Array.from({ length: 7 }, (_, k) => {
    const s = -1.1 + k * 0.37
    const base = p(0.02, s * 0.9)
    const tip = p(0.1 + noise(seed + k + 800) * 0.05, s * 1.25)
    const side = p(0.07, s * 1.1 + 0.15)
    return `M${pt(base)}Q${pt(side)} ${pt(tip)}Q${pt(p(0.06, s * 1.02 - 0.1))} ${pt(p(0.02, s * 0.9 - 0.18))}Z`
  }).join('')

  /*
   * Raiz: as mechas longas que nascem da lombar e cobrem a emenda com o corpo, abertas em leque, e a sombra de contato
   * onde as nove caudas se apertam ao nascer (mais funda junto do corpo, em dois degraus) e onde a de cima pesa sobre
   * a borda de sombra desta.
   */
  const rootLocks = [-0.72, -0.42, -0.12, 0.18, 0.48, 0.76].map((s, k) => ({ s, d: lock(0.015, s, 0.13 + noise(seed + k + 920) * 0.06, 0.1 + noise(seed + k + 930) * 0.03).d }))
  const contact = [0.07, 0.15].map((top) => band(0, top, () => -0.98, () => 0.98)).join('')
  const press = band(0.04, 0.42, taper(0.04, 0.42, 0.98, 0.68), () => 0.98)

  /*
   * Onde a cauda faz a curva, o pelo de cima se abre e mostra o subpelo claro e fofo por baixo: fendas em lente ao longo
   * do meio, com o fundo claro e o lábio de baixo na sombra da mecha que se levanta.
   */
  const openings = [0.3, 0.43, 0.56, 0.69].map((t0, k) => {
    const t = t0 + (noise(seed + k + 900) - 0.5) * 0.05
    const s = -0.3 - noise(seed + k + 910) * 0.32
    const t1 = t + 0.07 + noise(seed + k + 940) * 0.03
    return { open: band(t, t1, taper(t, t1, s, s - 0.09), taper(t, t1, s, s + 0.09)), lip: line(lane(t, t1, taper(t, t1, s, s + 0.11), 6)) }
  })

  // Reflexo quente dos kitsunebi no lado de dentro, a faixa de sombra voltada para as chamas, com o miolo mais vivo.
  const bounce = band(0.24, 0.82, taper(0.24, 0.82, 0.88, 0.48), taper(0.24, 0.82, 0.88, 0.8))
  const bounceCore = band(0.36, 0.7, taper(0.36, 0.7, 0.8, 0.6), taper(0.36, 0.7, 0.8, 0.76))

  /*
   * Volume: o pelo assenta em camadas que se sobrepõem ao longo da cauda, cada uma com a meia-lua de sombra que a de cima
   * lança sobre ela e a crista clara da borda, arqueadas para a ponta.
   */
  const TIERS = [0.2, 0.33, 0.46, 0.59, 0.72]
  const tiers = TIERS.map((t) => `M${pt(p(t, -0.9))}Q${pt(p(t + 0.06, 0))} ${pt(p(t, 0.9))}Q${pt(p(t + 0.035, 0))} ${pt(p(t, -0.9))}Z`).join('')
  const tierCrests = TIERS.map((t) => `M${pt(p(t - 0.012, -0.86))}Q${pt(p(t + 0.045, -0.15))} ${pt(p(t - 0.004, 0.35))}`).join('')

  // Entre os lóbulos do contorno o subpelo claro escapa em tufos curtos e fofos, voltados para a ponta.
  const downy = (side: number) => Array.from({ length: count - 2 }, (_, k) => {
    const t = (k + 1) * d
    const tip = p(t + d * 0.4, side * (1.1 + noise(seed + k + side + 950) * 0.07))
    return `M${pt(p(t - d * 0.15, side * 0.9))}Q${pt(p(t + d * 0.1, side * 1.08))} ${pt(tip)}Q${pt(p(t + d * 0.22, side * 0.98))} ${pt(p(t + d * 0.15, side * 0.86))}Z`
  }).join('')

  /*
   * Pelos de guarda: os fios longos e mais escuros que passam por cima do pelo macio, um pouco tortos, e mais visíveis
   * no lado da luz, onde se destacam do dourado claro.
   */
  const guards = Array.from({ length: 8 }, (_, k) => {
    const t = 0.14 + k * 0.085 + noise(seed + k + 960) * 0.03
    const s = -0.75 + noise(seed + k + 970) * 0.9
    const end = Math.min(0.92, t + 0.16 + noise(seed + k + 980) * 0.06)
    return `M${pt(p(t, s))}Q${pt(p((t + end) / 2, s * 0.9 + (noise(seed + k + 990) - 0.5) * 0.2))} ${pt(p(end, s * 0.78))}`
  }).join('')

  // Bordas: o fio de luar na borda de cima e o reflexo laranja dos kitsunebi na de baixo.
  const rim = line(lane(0.1, 0.84, () => -0.93, 18))
  const ember = line(lane(0.16, 0.74, () => 0.93, 14))
  // Sombra que a cauda lança sobre a de trás: o contorno deslocado para o lado da sombra.
  const cast = `M${pt(p(0.1, 1.02))}${lane(0.1, 0.86, () => 1.02, 16).map((q) => `L${pt([q[0] + 2.4, q[1] + 1.6])}`).join('')}L${pt(p(0.86, 1.02))}Z`

  return {
    outline: `M${pt(p(0, -0.96))}${left}${right}Z`,
    light: strands([-0.7, -0.4, -0.1, 0.2, 0.5], 100),
    dark: strands([-0.55, -0.25, 0.05, 0.35, 0.65], 200),
    lit,
    shade,
    root,
    sheen,
    sheenCore,
    locks: { light: lockTone(-1, -0.3), mid: lockTone(-0.3, 0.35), dark: lockTone(0.35, 1) },
    crests,
    rootLocks: { lit: rootLocks.filter(({ s }) => s < 0).map(({ d }) => d).join(''), shade: rootLocks.filter(({ s }) => s >= 0).map(({ d }) => d).join('') },
    contact,
    press,
    openings: openings.map(({ open }) => open).join(''),
    openingLips: openings.map(({ lip }) => lip).join(''),
    bounce,
    downy: { lit: downy(-1), shade: downy(1) },
    guards,
    bounceCore,
    tiers,
    tierCrests,
    grooves,
    flyaways: { lit: flyaway(-1), shade: flyaway(1) },
    brush,
    brushCore,
    tipHairs,
    beyond,
    tuft,
    rim,
    ember,
    cast,
    // Ponto, linha ao longo e espinha da cauda, para o desgaste de cada uma, calculado fora daqui.
    p,
    lane,
    line,
    spine,
  }
}
export type Tail = ReturnType<typeof makeTail>
// Três formatos (comprimento, arco, largura) alternados, para as caudas não parecerem cópias em leque.
export const TAIL_SHAPES = [makeTail(140, 30, 27, 11), makeTail(130, 12, 25, 37), makeTail(148, 40, 28, 59)]
export const TAIL_ROOT: Pt = [406, 218]

/*
 * Cada uma das nove caudas tem o seu desgaste, calculado uma vez (WEAR[i]) sobre o formato que ela usa: o remoinho e
 * as mechas fora do lugar, que a deixam diferente das irmãs do mesmo formato, e o dano que a lenda vai deixando por
 * faixa. Com a vida caindo, o pelo se eriça (s ≥ 2), as pontas chamuscam no fogo dos próprios kitsunebi e o pincel
 * acinzenta; no fim (s 3) faltam mechas arrancadas, com a pele à mostra, e as flechas dos caçadores de Nasu passaram
 * de raspão, partindo o pelo em sulco. Cada camada é um path só por cauda.
 */
const SKIN = '#D8ABA0'
const CHAR = '#2A160A'
const SCORCH = '#5A3214'
const ASH = '#8C8478'
// Brilho do pelo por faixa: o dourado perde o lustro conforme o disfarce cai.
const GLOSS = [1, 0.82, 0.58, 0.38]
// O pincel branco acinzenta com a fuligem e o cansaço.
const GRAY_TIP = [0, 0.06, 0.18, 0.34]

// Tufo afilado de a até b, com o bojo w para um lado e um pouco para o outro: a unidade das mechas soltas e eriçadas.
const wisp = (a: Pt, b: Pt, w: number) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy) || 1
  const [nx, ny] = [-dy / len, dx / len]
  const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  return `M${pt([a[0] + nx * w * 0.5, a[1] + ny * w * 0.5])}Q${pt([m[0] + nx * w, m[1] + ny * w])} ${pt(b)}Q${pt([m[0] - nx * w * 0.4, m[1] - ny * w * 0.4])} ${pt([a[0] - nx * w * 0.5, a[1] - ny * w * 0.5])}Z`
}
const seg = (a: Pt, b: Pt) => `M${pt(a)}L${pt(b)}`
const dot = ([x, y]: Pt) => `M${num(x)} ${num(y)}h.01`

function wearOf(tail: Tail, i: number) {
  const { p, lane, line } = tail
  const n = (k: number) => noise(i * 97 + k)

  // Remoinho: o pelo gira em volta de um ponto (redemoinho do lado da luz ou da sombra, conforme a cauda).
  const swirlAt = p(0.3 + n(1) * 0.3, (n(2) - 0.5) * 0.9)
  const turn = n(3) > 0.5 ? 1 : -1
  const swirl = (offset: number) => Array.from({ length: 7 }, (_, k) => {
    const a = k * (360 / 7) + n(4) * 50 + offset
    const from = add(swirlAt, polar(1.2 + n(k + 5) * 0.8, a))
    const mid = add(swirlAt, polar(3.4, a + turn * 40))
    const to = add(swirlAt, polar(5.6 + n(k + 12) * 2, a + turn * 85))
    return `M${pt(from)}Q${pt(mid)} ${pt(to)}`
  }).join('')

  // Mechas fora do lugar: deitadas contra o fio, voltadas para a raiz e para o lado. São duas na cauda intacta e mais
  // duas a cada faixa, conforme ela se desgrenha.
  const strayList = Array.from({ length: 8 }, (_, k) => {
    const t = 0.18 + n(k + 20) * 0.6
    const s = (n(k + 24) - 0.5) * 1.4
    const back = p(t - 0.05 - n(k + 28) * 0.04, s + (n(k + 32) > 0.5 ? 0.32 : -0.32))
    return { lit: s < 0, d: wisp(p(t, s), back, 1.1 + n(k + 36) * 0.6) }
  })

  // Eriçado (s ≥ 2): tufos curtos que saltam das duas bordas, em grupos de três abertos, e fios cruzados por dentro.
  const bristles = Array.from({ length: 24 }, (_, k) => {
    const side = k % 2 ? 1 : -1
    const t = 0.08 + Math.floor(k / 2) * 0.068 + n(k + 40) * 0.03
    const base = p(t, side * 0.94)
    return [-0.12, 0, 0.14].map((spread, j) => wisp(base, p(t + spread * 0.12 + 0.012, side * (1.22 + n(k * 3 + j + 50) * 0.22)), 0.7)).join('')
  }).join('')
  const ruffle = Array.from({ length: 26 }, (_, k) => {
    const t = 0.12 + n(k + 120) * 0.74
    const s = (n(k + 130) - 0.5) * 1.6
    const tilt = (n(k + 140) - 0.5) * 0.7
    return `M${pt(p(t, s))}Q${pt(p(t + 0.02, s + tilt * 0.6))} ${pt(p(t + 0.035, s + tilt))}`
  }).join('')

  // Chamuscado (s ≥ 2): manchas de queimado no pincel e nas bordas, perto de onde os kitsunebi pairam, com a auréola
  // tostada em volta, o miolo carbonizado, os fios encaracolados pelo calor, as brasas presas e a cinza solta. Três na
  // faixa 2 e seis na última; as primeiras ficam na ponta, a que passa mais perto das chamas.
  const burns = Array.from({ length: 6 }, (_, k) => {
    const side = n(k + 200) > 0.5 ? 1 : -1
    const t = k < 2 ? 0.9 + n(k + 204) * 0.07 : 0.42 + n(k + 208) * 0.42
    return { at: p(t, side * (0.7 + n(k + 212) * 0.25)), r: (k < 3 ? 2.4 : 1.6) + n(k + 216) * 2, k }
  })
  const scorched = (count: number) => {
    const set = burns.slice(0, count)
    return {
      halo: set.map(({ at: c, r, k }) => blob(c, r * 2.4, r * 1.7, i * 50 + k + 17, 0.3, n(k + 224) * 180)).join(''),
      singe: set.map(({ at: c, r, k }) => blob(c, r * 1.5, r, i * 50 + k, 0.4, n(k + 220) * 180)).join(''),
      char: set.map(({ at: c, r, k }) => blob(c, r * 0.7, r * 0.45, i * 50 + k + 9, 0.5)).join(''),
      curls: set.flatMap(({ at: c, r, k }) => [0, 1, 2].map((j) => {
        const [x, y] = add(c, polar(r * 1.1, n(k * 3 + j + 230) * 360))
        return `M${num(x)} ${num(y)}a.6 .6 0 1 1 .8 .4a.35 .35 0 1 1 -.4 -.2`
      })).join(''),
      embers: set.flatMap(({ at: c, r, k }) => [0, 1].map((j) => dot(add(c, polar(r * (0.6 + n(k * 2 + j + 260) * 0.8), n(k * 2 + j + 270) * 360))))).join(''),
      ash: Array.from({ length: count * 4 }, (_, k) => dot(add(set[k % count].at, polar(2 + n(k + 240) * 6, n(k + 250) * 360)))).join(''),
    }
  }

  // Fios soltos caindo da cauda (s ≥ 2): pelos inteiros que se desprendem e descem soltos para fora da borda de baixo.
  const falling = Array.from({ length: 7 }, (_, k) => {
    const t = 0.2 + n(k + 280) * 0.6
    const [x, y] = p(t, 1.15 + n(k + 284) * 0.5)
    const len = 4 + n(k + 288) * 4
    const bend = (n(k + 292) - 0.5) * 3
    return `M${num(x)} ${num(y)}q${num(bend)} ${num(len * 0.5)} ${num(bend * 0.4)} ${num(len)}`
  }).join('')

  // Arrancado (s 3): mechas que faltam, com a pele cinza-rosada, os cotos do pelo e a borda de fios partidos.
  const patches = [0, 1].map((k) => ({ at: p(0.3 + n(k + 300) * 0.38, (n(k + 304) - 0.5) * 0.8), rx: 3.4 + n(k + 308) * 2.2, ry: 2.2 + n(k + 312) * 1.2, k }))
  const bald = patches.map(({ at: c, rx, ry, k }) => blob(c, rx, ry, i * 40 + k + 300, 0.35, n(k + 316) * 180)).join('')
  const stubble = patches.flatMap(({ at: c, rx, ry, k }) => Array.from({ length: 9 }, (_, j) => {
    const q = add(c, [(n(k * 9 + j + 320) - 0.5) * rx * 1.4, (n(k * 9 + j + 330) - 0.5) * ry * 1.4])
    return seg(q, add(q, polar(0.8, 250 + n(j + 340) * 40)))
  })).join('')
  const torn = patches.flatMap(({ at: c, rx, ry }) => Array.from({ length: 12 }, (_, j) => {
    const a = j * 30
    const edge = add(c, [Math.cos((a * Math.PI) / 180) * rx, Math.sin((a * Math.PI) / 180) * ry])
    return seg(edge, add(edge, polar(1.4 + n(j + 350) * 1.6, a + (n(j + 360) - 0.5) * 40)))
  })).join('')

  // Gotas de sangue miúdas na pele exposta e no fundo do arranhão.
  const blood = patches.flatMap(({ at: c, rx, k }) => [0, 1, 2].map((j) => {
    const q = add(c, [(n(k * 3 + j + 370) - 0.5) * rx, (n(k * 3 + j + 380) - 0.2) * 2])
    return `M${num(q[0] - 0.4)} ${num(q[1])}a.4 .55 0 1 0 .8 0a.4 .55 0 1 0 -.8 0Z`
  })).join('')

  // Flechada de raspão (s 3, em cinco das nove): o pelo partido num sulco reto, com a luz nas duas bordas, as pontas
  // cortadas dos dois lados e o arranhão vermelho no fundo.
  const tg = 0.42 + n(400) * 0.3
  const [g0, g1] = [p(tg, -1.08), p(tg + 0.07, 1.08)]
  const grazed = i % 2 === 0
  const across = (k: number) => {
    const u = (k + 0.5) / 10
    return [g0[0] + (g1[0] - g0[0]) * u, g0[1] + (g1[1] - g0[1]) * u] as Pt
  }
  const [gx, gy] = [g1[0] - g0[0], g1[1] - g0[1]]
  const glen = Math.hypot(gx, gy) || 1
  const [nx, ny] = [-gy / glen, gx / glen]
  const grazeEnds = Array.from({ length: 10 }, (_, k) => {
    const c = across(k)
    const side = k % 2 ? 1 : -1
    const from: Pt = [c[0] + nx * side * 1.2, c[1] + ny * side * 1.2]
    return seg(from, [from[0] + nx * side * (1.6 + n(k + 410)), from[1] + ny * side * (1.6 + n(k + 410)) - 0.6])
  }).join('')

  // Cintilas do luar (s < 2): pontinhos onde o pelo liso pega a luz, ao longo do lado de cima.
  const glints = Array.from({ length: 9 }, (_, k) => dot(p(0.2 + k * 0.07 + n(k + 450) * 0.03, -0.62 - n(k + 460) * 0.25))).join('')
  // Raiz: o pelo curto e denso que nasce torcido da lombar, em vírgulas que giram para a ponta.
  const rootCurls = Array.from({ length: 10 }, (_, k) => {
    const s = -0.85 + k * 0.19
    const a = p(0.03 + n(k + 470) * 0.04, s)
    const b = p(0.09 + n(k + 480) * 0.05, s * 0.8 + (n(k + 490) - 0.5) * 0.3)
    return `M${pt(a)}Q${pt(p(0.07, s * 1.05))} ${pt(b)}`
  }).join('')

  // Faixa escura antes do pincel, como na raposa de verdade (os pelos de ponta preta antes do branco): mais forte numas
  // caudas que noutras, com a borda de cima franjada em dentes que entram no branco.
  const collarSide = (s: number) => samples(6).map((u) => p(0.74 + u * 0.12, s))
  const collarTeeth = samples(14).map((u, k): Pt => p(0.86 + (k % 2 ? 0.035 : 0) + n(k + 500) * 0.015, 0.96 - u * 1.92))
  const collar = `M${collarSide(-0.96).map(pt).join('L')}L${collarTeeth.slice().reverse().map(pt).join('L')}L${collarSide(0.96).reverse().map(pt).join('L')}Z`
  // Ponta partida em duas, numa a cada três caudas: o pincel se abre num V com as duas metades acesas pela borda.
  const forked = i % 3 === 2
  const fork = `M${pt(p(1, 0.02))}Q${pt(p(0.95, 0.12))} ${pt(p(0.9, 0.04))}`
  const forkLit = `M${pt(p(0.995, -0.1))}Q${pt(p(0.95, -0.02))} ${pt(p(0.91, -0.04))}M${pt(p(0.995, 0.16))}Q${pt(p(0.95, 0.24))} ${pt(p(0.91, 0.14))}`
  // Pincel desfiado (s 3): os dedos brancos se separam, com vãos escuros entre eles e pontas viradas.
  const splay = [-0.62, -0.22, 0.2, 0.6].map((s, k) => `M${pt(p(0.86 + n(k + 520) * 0.03, s))}Q${pt(p(0.94, s * 0.85))} ${pt(p(0.985, s * 0.55 + (n(k + 530) - 0.5) * 0.2))}`).join('')
  // Frisado: fios ondulados que perdem o caimento, três a cada faixa.
  const frizzOf = (k: number) => {
    const t0 = 0.15 + n(k + 540) * 0.65
    const s0 = (n(k + 550) - 0.5) * 1.5
    const at = (u: number, wave: number) => p(t0 + u * 0.12, s0 + wave + u * 0.14)
    return `M${pt(at(0, 0))}Q${pt(at(0.17, 0.05))} ${pt(at(0.33, 0))}T${pt(at(0.66, 0))}T${pt(at(1, 0))}`
  }
  const frizz = [0, 1, 2, 3].map((s) => Array.from({ length: s * 3 }, (_, k) => frizzOf(k)).join(''))

  // Repartidos: onde o pelo se abre sozinho ao longo da cauda (duas linhas por cauda, em lugares próprios), com o fundo
  // escuro e a borda de cima pegando a luz.
  const partings = [0, 1].map((k) => {
    const s0 = (n(k + 600) - 0.5) * 1.1
    const t0 = 0.2 + n(k + 604) * 0.25
    const bend = (n(k + 608) - 0.5) * 0.3
    return lane(t0, t0 + 0.3 + n(k + 612) * 0.15, (t) => s0 + bend * Math.sin((t - t0) * 6))
  })
  const parting = partings.map(line).join('')
  const partingLit = partings.map((pts) => line(pts.map(([x, y]): Pt => [x - 0.5, y - 0.6]))).join('')
  // Ponta virando fumaça (s 3): o veneno que fará dela pedra já escapa do pincel em fiapos roxos que sobem e se abrem.
  const smoke = [-0.5, 0, 0.45].map((s, k) => {
    const from = p(0.96, s)
    const [ex, ey] = at(tail.spine, 1.04 + n(k + 620) * 0.04)
    const sway = (n(k + 630) - 0.5) * 10
    return `M${pt(from)}C${num(from[0] + sway)} ${num(from[1] - 6)} ${num(ex - sway)} ${num(ey + 4)} ${num(ex + sway * 0.5)} ${num(ey - 3)}`
  }).join('')

  return {
    cowlick: swirl(0),
    cowlickLit: swirl(12),
    strays: [0, 1, 2, 3].map((s) => strayList.slice(0, 2 + s * 2).filter(({ lit }) => !lit).map(({ d }) => d).join('')),
    straysLit: [0, 1, 2, 3].map((s) => strayList.slice(0, 2 + s * 2).filter(({ lit }) => lit).map(({ d }) => d).join('')),
    bristles,
    ruffle,
    scorched: [scorched(0), scorched(0), scorched(3), scorched(6)],
    falling,
    blood,
    glints,
    rootCurls,
    collar,
    fork: forked ? fork : '',
    forkLit: forked ? forkLit : '',
    splay,
    parting,
    partingLit,
    smoke,
    frizz,
    bald,
    stubble,
    torn,
    graze: grazed ? seg(g0, g1) : '',
    grazeLit: grazed ? `${seg([g0[0] - nx * 1.3, g0[1] - ny * 1.3], [g1[0] - nx * 1.3, g1[1] - ny * 1.3])}${seg([g0[0] + nx * 1.3, g0[1] + ny * 1.3], [g1[0] + nx * 1.3, g1[1] + ny * 1.3])}` : '',
    grazeEnds: grazed ? grazeEnds : '',
    scratch: grazed ? seg(across(3), across(7)) : '',
  }
}
const WEAR = Array.from({ length: 9 }, (_, i) => wearOf(TAIL_SHAPES[i % TAIL_SHAPES.length], i))
// As caudas de trás (desenhadas antes) ficam mais na sombra; e cada uma puxa um pouco para o cobre ou para o palha.
const depth = (i: number) => num(0.14 * (1 - i / 8))
const TINT = ['#FF9A30', '#FFF0C8', '#E8862A', '#FFE2A0', '#F7A848', '#FFF6DE', '#E07A20', '#FFD890', '#F29A3A']

/**
 * Pintura da cauda i na faixa s, na origem da raiz e antes do giro, de baixo para cima: a sombra lançada na cauda de
 * trás, o corpo dourado com o volume lateral e o tom dela, o subpelo da raiz, as passagens de luz e sombra, as mechas
 * em três tons com os sulcos, o remoinho e as mechas fora do lugar, o brilho sedoso (que perde o lustro com a vida), o
 * pincel branco da ponta, os fios soltos e, por fim, o fio de luar e o reflexo das chamas. Por cima vem o dano da faixa:
 * o pelo eriçado e o chamuscado (s ≥ 2), as falhas arrancadas e o raspão da flecha (s 3).
 */
export function TailArt({ tail, i, s }: { tail: Tail; i: number; s: number }) {
  const def = useDef()
  const wear = WEAR[i % WEAR.length]
  const st = Math.min(s, 3)
  const gloss = GLOSS[st]
  const burnt = wear.scorched[st]
  return (
    <g>
      <path d={tail.cast} fill={SHADE} opacity={0.16} />
      <path d={tail.outline} fill={def.url('tamamo-tail')} stroke="#7A4B14" strokeWidth={0.55} strokeOpacity={0.45} />
      <path d={tail.outline} fill={def.url('tamamo-tail-side')} />
      <path d={tail.outline} fill={TINT[i % TINT.length]} opacity={0.08} />
      {/* O subpelo que escapa entre os lóbulos do contorno, mais pálido do lado da luz. */}
      <path d={tail.downy.lit} fill={UNDERCOAT} opacity={num(0.5 * gloss)} />
      <path d={tail.downy.shade} fill={CLUMP_DARK} opacity={0.3} />
      <path d={tail.outline} fill={SHADE} opacity={depth(i)} />
      <path d={tail.root} fill={UNDERFUR} opacity={0.13} />
      <path d={tail.shade} fill={SHADE} opacity={0.08} />
      <path d={tail.lit} fill={SHEEN} opacity={num(0.1 * gloss)} />
      {/* Camadas do pelo: a meia-lua de sombra sob cada uma e a crista acesa; intacta, o volume é mais marcado. */}
      <path d={tail.tiers} fill={SHADE} opacity={s === 0 ? 0.1 : 0.06} />
      <path d={tail.tierCrests} fill="none" stroke={SHEEN} strokeWidth={0.6} strokeLinecap="round" opacity={num((s === 0 ? 0.35 : 0.2) * gloss)} />
      {/* O reflexo dos kitsunebi no lado de dentro, mais forte nas caudas que passam perto das chamas. */}
      <path d={tail.bounce} fill={EMBER} opacity={num((0.07 + noise(i + 570) * 0.06) * gloss)} />
      <path d={tail.bounceCore} fill="#FFC070" opacity={num((0.1 + noise(i + 580) * 0.08) * gloss)} />

      <path d={tail.locks.dark} fill={CLUMP_DARK} opacity={0.3} />
      <path d={tail.locks.mid} fill={CLUMP_LIGHT} opacity={num(0.22 * gloss)} />
      <path d={tail.locks.light} fill={CLUMP_LIGHT} opacity={num(0.42 * gloss)} />
      <path d={tail.crests} fill="none" stroke={SHEEN} strokeWidth={0.4} strokeLinecap="round" opacity={num((s === 0 ? 0.5 : 0.3) * gloss)} />
      {/* O subpelo claro onde o pelo se abre na curva, com o lábio da mecha que se levanta. */}
      <path d={tail.openings} fill={UNDERCOAT} opacity={s >= 2 ? 0.4 : 0.6} />
      <path d={tail.openingLips} fill="none" stroke={GROOVE} strokeWidth={0.5} strokeLinecap="round" opacity={0.45} />
      <path d={tail.grooves} fill="none" stroke={GROOVE} strokeWidth={0.5} strokeLinecap="round" opacity={0.3} />
      <path d={tail.dark} fill="none" stroke="#8A5212" strokeWidth={0.6} strokeLinecap="round" opacity={0.32} />
      <path d={tail.guards} fill="none" stroke="#6A3A0C" strokeWidth={0.4} strokeLinecap="round" opacity={0.35} />
      <path d={tail.guards} fill="none" stroke={SHEEN} strokeWidth={0.25} strokeLinecap="round" opacity={num(0.4 * gloss)} transform="translate(-0.4 -0.3)" />
      <path d={tail.light} fill="none" stroke="#FFFFFF" strokeWidth={0.75} strokeLinecap="round" opacity={num(0.48 * gloss)} />
      {/* Remoinho e mechas deitadas contra o fio: o que distingue esta cauda das irmãs do mesmo formato. */}
      <path d={wear.parting} fill="none" stroke={GROOVE} strokeWidth={0.6} strokeLinecap="round" opacity={0.35} />
      <path d={wear.partingLit} fill="none" stroke={SHEEN} strokeWidth={0.35} strokeLinecap="round" opacity={num(0.45 * gloss)} />
      <path d={wear.cowlick} fill="none" stroke={GROOVE} strokeWidth={0.55} strokeLinecap="round" opacity={0.4} />
      <path d={wear.cowlickLit} fill="none" stroke={SHEEN} strokeWidth={0.4} strokeLinecap="round" opacity={num(0.5 * gloss)} />
      <path d={wear.strays[st]} fill={CLUMP_DARK} opacity={0.4} />
      <path d={wear.straysLit[st]} fill={CLUMP_LIGHT} opacity={num(0.6 * gloss)} />
      <path d={tail.sheen} fill={SHEEN} opacity={num(0.2 * gloss)} />
      <path d={tail.sheenCore} fill="#FFFFFF" opacity={num(0.28 * gloss)} />

      <path d={wear.collar} fill={GROOVE} opacity={num(0.1 + noise(i + 560) * 0.14)} />
      <path d={tail.brush} fill={BRUSH} opacity={0.78} />
      <path d={tail.brushCore} fill="#FFFFFF" opacity={0.6} />
      {s > 0 && <path d={tail.brush} fill={ASH} opacity={GRAY_TIP[Math.min(s, 3)]} />}
      <path d={tail.tipHairs} fill="none" stroke="#FFFFFF" strokeWidth={0.45} strokeLinecap="round" opacity={0.85} />
      <path d={tail.tipHairs} fill="none" stroke="#C9A878" strokeWidth={0.3} strokeLinecap="round" opacity={0.3} transform="translate(0.6 0.5)" />
      <path d={tail.beyond} fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeLinecap="round" opacity={0.75} />
      <path d={wear.fork} fill="none" stroke="#8C7A64" strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />
      <path d={wear.forkLit} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
      {s === 3 && <path d={wear.splay} fill="none" stroke="#6A5A48" strokeWidth={0.7} strokeLinecap="round" opacity={0.5} />}

      {/* Raiz: a sombra de contato onde as caudas nascem apertadas, o peso da de cima e as mechas que cobrem a emenda. */}
      <path d={tail.contact} fill={SHADE} opacity={0.16} />
      <path d={tail.press} fill={SHADE} opacity={0.14} />
      <path d={tail.rootLocks.shade} fill={CLUMP_DARK} opacity={0.45} />
      <path d={tail.rootLocks.lit} fill={CLUMP_LIGHT} opacity={num(0.4 * gloss)} />
      <path d={tail.tuft} fill={UNDERFUR} opacity={0.5} />
      <path d={wear.rootCurls} fill="none" stroke={UNDERFUR} strokeWidth={0.5} strokeLinecap="round" opacity={0.45} />
      <path d={tail.flyaways.lit} fill="none" stroke="#FCE3AE" strokeWidth={0.4} strokeLinecap="round" opacity={0.7} />
      <path d={tail.flyaways.shade} fill="none" stroke="#9A5A16" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
      {/* Intacta, as caudas irradiam: um fio dourado em volta do contorno. */}
      {s === 0 && <path d={tail.outline} fill="none" stroke="#FFD98A" strokeWidth={2.4} opacity={0.12} />}
      {/* O fio de luar se parte em trechos quando o pelo se desgrenha. */}
      <path d={tail.rim} fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" strokeDasharray={s >= 2 ? '6 3 2 4' : undefined} opacity={num(0.4 * gloss)} />
      {s > 0 && <path d={wear.frizz[st]} fill="none" stroke={CLUMP_DARK} strokeWidth={0.32} strokeLinecap="round" opacity={0.45} />}
      <path d={tail.ember} fill="none" stroke={EMBER} strokeWidth={1.3} strokeLinecap="round" opacity={num(0.28 * gloss)} />
      {s < 2 && <path d={wear.glints} fill="none" stroke="#FFFFFF" strokeWidth={1.1} strokeLinecap="round" opacity={s === 0 ? 0.8 : 0.5} />}

      {s >= 2 && (
        <g>
          {/* Pelo eriçado: os tufos que saltam das bordas e os fios cruzados por dentro. */}
          <path d={wear.bristles} fill={CLUMP_DARK} opacity={s === 3 ? 0.55 : 0.4} />
          <path d={wear.ruffle} fill="none" stroke={GROOVE} strokeWidth={0.45} strokeLinecap="round" opacity={s === 3 ? 0.5 : 0.35} />
          <path d={wear.ruffle} fill="none" stroke={SHEEN} strokeWidth={0.3} strokeLinecap="round" opacity={0.3} transform="translate(-0.5 -0.4)" />
          {/* Chamuscado pelos kitsunebi: a mancha queimada, o miolo carbonizado, os fios encaracolados e a cinza. */}
          <path d={burnt.halo} fill={SCORCH} opacity={s === 3 ? 0.18 : 0.12} />
          <path d={burnt.singe} fill={SCORCH} opacity={s === 3 ? 0.42 : 0.28} />
          <path d={burnt.char} fill={CHAR} opacity={s === 3 ? 0.7 : 0.45} />
          <path d={burnt.curls} fill="none" stroke={CHAR} strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
          <path d={burnt.ash} fill="none" stroke={ASH} strokeWidth={0.9} strokeLinecap="round" opacity={0.55} />
          <path d={burnt.embers} fill="none" stroke="#FFB040" strokeWidth={1} strokeLinecap="round" opacity={0.9} />
          <path d={wear.falling} fill="none" stroke={CLUMP_DARK} strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
        </g>
      )}
      {s === 3 && (
        <g>
          {/* Mechas arrancadas: a pele cinza-rosada, os cotos e a borda de fios partidos. */}
          <path d={wear.bald} fill={SKIN} stroke={UNDERFUR} strokeWidth={0.4} strokeOpacity={0.5} />
          <path d={wear.bald} fill={SHADE} opacity={0.15} transform="translate(0.6 0.6)" />
          <path d={wear.stubble} fill="none" stroke={UNDERFUR} strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
          <path d={wear.torn} fill="none" stroke={CLUMP_DARK} strokeWidth={0.45} strokeLinecap="round" opacity={0.8} />
          <path d={wear.blood} fill="#8E1A22" opacity={0.7} />
          {/* A ponta já se desfaz no miasma que a fará pedra. */}
          <path d={wear.smoke} fill="none" stroke="#8E5AA8" strokeWidth={1.4} strokeLinecap="round" opacity={0.35} />
          <path d={wear.smoke} fill="none" stroke="#D8B8E8" strokeWidth={0.5} strokeLinecap="round" opacity={0.45} />
          {/* Raspão da flecha: o sulco no pelo, a luz nas bordas, as pontas cortadas e o arranhão. */}
          <path d={wear.graze} fill="none" stroke={SHADE} strokeWidth={1.6} strokeLinecap="round" opacity={0.55} />
          <path d={wear.grazeLit} fill="none" stroke={SHEEN} strokeWidth={0.4} strokeLinecap="round" opacity={0.55} />
          <path d={wear.grazeEnds} fill="none" stroke={CLUMP_DARK} strokeWidth={0.4} strokeLinecap="round" opacity={0.75} />
          <path d={wear.scratch} fill="none" stroke="#A8202A" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
        </g>
      )}
    </g>
  )
}
