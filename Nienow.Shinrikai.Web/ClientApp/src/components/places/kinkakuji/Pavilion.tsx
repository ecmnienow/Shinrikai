import type { CSSProperties, ReactNode } from 'react'
import { add, blob, capsule, dist, noise, num, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { on, PALETTE, PAVILION, SNOW, SNOW_SHADE, type Season } from './layout'

/**
 * Shariden, o Pavilhão Dourado do Rokuon-ji, de frente para o sul com a face leste fugindo para a direita. Três
 * andares em três estilos: o térreo Hōsui-in (shinden, de palácio), em madeira sem pintura e reboco branco, com as
 * venezianas de treliça (shitomido) erguidas e as persianas de bambu; o segundo andar Chōon-dō (buke, de casa de
 * guerreiro), folheado a ouro, com a varanda de guarda-corpo em balanço e o cômodo recuado a oeste; o terceiro
 * Kukkyō-chō (zen), ouro por dentro e por fora, com as janelas em sino (katōmado). São só dois telhados, de kokera, tábuas finas de cipreste em camadas, com as pontas
 * erguidas; no alto do telhado piramidal, a fênix de bronze dourado. A oeste, sobre a água, o Sōsei, o pavilhão de
 * pesca.
 *
 * Fica dentro do grupo que o lago espelha: nada anima. A estação muda só cores e opacidades (o tom da luz e do ouro, o
 * musgo das telhas, as folhas caídas, a neve nos telhados e nos guarda-corpos).
 */

const { left: L, right: R, floor1, top1, top2, eave2, eave2Tip, floor3, top3, eave3, eave3Tip, phoenixTop } = PAVILION
// Quanto a varanda do segundo andar e a plataforma do terceiro avançam da parede, e o balanço dos dois beirais: nas fotos
// os beirais passam bem da varanda, mais de um vão para fora.
const OUT2 = 22
const EAVE2 = 50
const OUT3 = 16
const EAVE3 = 42
// Terceiro andar: quadrado, três vãos por três, na largura e em profundidade.
const X3: Pt = [PAVILION.left3, PAVILION.right3]
const D3: Pt = [27, 125]

/*
 * Projeção oblíqua: x ao longo da fachada sul, d em profundidade (0 na fachada, DEEP no fundo, em px do mundo) e y na
 * altura. A profundidade inteira do térreo (4 vãos, como os 5 da frente têm 38 px) encurta para depth px na tela e sobe
 * rise px.
 */
const DEEP = 152
const DX = PAVILION.depth / DEEP
const DY = PAVILION.rise / DEEP
const P = (x: number, d: number, y: number): Pt => [x + d * DX, y - d * DY]

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const mix = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const each = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
const shape = (pts: Pt[]) => `${line(pts)}Z`
const up = (pts: Pt[], dy: number) => pts.map(([x, y]): Pt => [x, y - dy])
// Faixa entre a polilinha pts erguida a px e erguida b px.
const band = (pts: Pt[], a: number, b: number) => shape([...up(pts, a), ...up(pts, b).reverse()])
const length = (pts: Pt[]) => pts.slice(1).reduce((sum, p, i) => sum + dist(pts[i], p), 0)
// Ponto na fração a (0 a 1) ao longo da polilinha.
const along = (pts: Pt[], a: number): Pt => {
  const f = clamp(a) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  return mix(pts[i], pts[i + 1], f - i)
}

/*
 * Faces planas das paredes: u corre ao longo da face (x na fachada sul, d na face leste) e y é a altura. Tudo o que se
 * desenha numa face (vigas, treliças, portas, janelas) é escrito nessas coordenadas e sai projetado; como a projeção é
 * afim, as curvas de Bézier também passam inteiras.
 */
type Face = (u: number, y: number) => Pt
const south = (d: number): Face => (u, y) => P(u, d, y)
const east = (x: number): Face => (u, y) => P(x, u, y)
const nudge = (f: Face, du: number, dy: number): Face => (u, y) => f(u + du, y + dy)
const draw = (f: Face, cmds: (string | Pt)[]) => cmds.map((c) => (typeof c === 'string' ? c : pt(f(c[0], c[1])))).join(' ')
const quad = (f: Face, u0: number, u1: number, y0: number, y1: number) => draw(f, ['M', [u0, y0], 'L', [u1, y0], 'L', [u1, y1], 'L', [u0, y1], 'Z'])
const seg = (f: Face, u0: number, y0: number, u1: number, y1: number) => draw(f, ['M', [u0, y0], 'L', [u1, y1]])
const hline = (f: Face, u0: number, u1: number, y: number) => seg(f, u0, y, u1, y)
const vline = (f: Face, u: number, y0: number, y1: number) => seg(f, u, y0, u, y1)
// Cabeça de prego coberta (kugikakushi) ou ferragem redonda: octógono achatado.
const rosette = (f: Face, u: number, y: number, r: number) =>
  shape(Array.from({ length: 8 }, (_, i): Pt => f(u + r * Math.cos((i * Math.PI) / 4), y + r * 0.8 * Math.sin((i * Math.PI) / 4))))
// Ripas a cada ~step px dentro do retângulo, nas duas direções.
const lattice = (f: Face, u0: number, u1: number, y0: number, y1: number, step: number) => {
  const cols = Math.max(1, Math.round((u1 - u0) / step))
  const rows = Math.max(1, Math.round((y1 - y0) / step))
  return each(cols - 1, (i) => vline(f, lerp(u0, u1, (i + 1) / cols), y0, y1)) + each(rows - 1, (i) => hline(f, u0, u1, lerp(y0, y1, (i + 1) / rows)))
}
// Vãos entre pilares de largura w: o trecho livre de cada um.
const inner = (bays: number[], w: number) => bays.slice(1).map((b, i): Pt => [bays[i] + w / 2, b - w / 2])
// Fios ondulados de luz que o lago joga nas paredes e sob os beirais, mais densos embaixo.
const caustics = (f: Face, u0: number, u1: number, y0: number, y1: number, n: number, seed: number) => each(n, (i) => {
  const w = 2.5 + noise(seed + i * 5) * 6
  const u = lerp(u0, u1 - w, noise(seed + i))
  const y = lerp(y1, y0, noise(seed + i * 3 + 1) ** 1.6)
  const k = 0.4 + noise(seed + i * 7) * 0.5
  return draw(f, ['M', [u, y], 'Q', [u + w / 4, y - k], [u + w / 2, y], 'Q', [u + (3 * w) / 4, y + k], [u + w, y]])
})

/*
 * Beirais. eave() dá a borda de baixo de um beiral retangular em planta (x0..x1 por d0..d1): y é a altura na tela no
 * meio da frente, e as pontas sobem lift px (o sori, concentrado perto dos cantos). front vai de oeste a leste, east da
 * frente para o fundo.
 */
type Eave = { front: Pt[]; east: Pt[] }
function eave(x0: number, x1: number, d0: number, d1: number, y: number, lift: number): Eave {
  const h = y + d0 * DY
  const rise = (t: number) => lift * Math.abs(2 * t - 1) ** 3.5
  /*
   * O lado leste, encurtado pela perspectiva, não pode repetir a curva da frente: a descida e a subida num trecho tão
   * curto viram um dente logo depois do canto. Ele parte da mesma ponta erguida e desce suave para o fundo, com só um
   * resto de sori no canto de trás.
   */
  const fall = (t: number) => lift * ((1 - t) ** 2.4 + 0.25 * t ** 6)
  return {
    front: samples(40).map((t) => P(lerp(x0, x1, t), d0, h - rise(t))),
    east: samples(24).map((t) => P(x1, lerp(d0, d1, t), h - fall(t))),
  }
}

/*
 * Espessura do beiral, de baixo para cima: as pontas dos caibros em duas fiadas (jidaruki embaixo, hiendaruki em cima,
 * desencontradas), a testeira (kayaoi) e o corte do kokera, com as camadas finas de tábuas umas sobre as outras.
 * layers = [topo dos caibros, topo da testeira, topo do kokera].
 */
function edge(pts: Pt[], [r, f, t]: number[], step: number, seed: number) {
  const n = Math.max(2, Math.round(length(pts) / step))
  const ends = (lo: number, hi: number, shift: number) => each(n, (i) => {
    const [x, y] = along(pts, (i + shift) / n)
    return shape([[x - 0.4, y - lo], [x + 0.4, y - lo], [x + 0.4, y - hi], [x - 0.4, y - hi]])
  })
  return {
    shadow: band(pts, 0, r),
    ends: ends(0.2, r / 2 - 0.1, 0.5) + ends(r / 2 + 0.15, r - 0.15, 0),
    fascia: band(pts, r, f),
    fasciaLine: line(up(pts, r + 0.3)),
    copper: line(up(pts, f + 0.25)),
    kokera: band(pts, f, t),
    layers: each(Math.floor((t - f) / 0.7), (k) => line(up(pts, f + 0.45 + k * 0.7).map(([x, y], i): Pt => [x, y + (noise(seed + k * 50 + i) - 0.5) * 0.3]))),
    lip: line(up(pts, t - 0.2)),
  }
}
type Edge = ReturnType<typeof edge>

/*
 * Águas do telhado. A superfície vai da borda de cima do beiral (low) até a linha high (outra borda ou o ápice): o ponto
 * (a, t) sobe côncavo, raso junto do beiral e íngreme no alto, como o kokera de verdade.
 */
type Surface = (a: number, t: number) => Pt
const slope = (low: Pt[], high: (a: number) => Pt, bow: number): Surface => (a, t) => {
  const [x0, y0] = along(low, a)
  const [x1, y1] = high(a)
  return [lerp(x0, x1, t), lerp(y0, y1, t ** bow)]
}
const outline = (S: Surface) => shape([
  ...samples(40).map((a) => S(a, 0)),
  ...samples(12).map((t) => S(1, t)),
  ...samples(40).map((a) => S(1 - a, 1)),
  ...samples(12).map((t) => S(0, 1 - t)),
])
const course = (S: Surface, t: number) => line(samples(32).map((a) => S(a, t)))
const hip = (S: Surface, a: number) => line(samples(16).map((t) => S(a, t)))
// Fiadas de kokera: a sombra de cada fiada, a ponta clara das tábuas logo abaixo e as juntas desencontradas (que somem
// perto do ápice, onde as fiadas se apertam).
function shingles(S: Surface, rows: number, cols: number, seed: number, top = 1) {
  const ts = Array.from({ length: rows }, (_, k) => (k + 0.7) / rows)
  return {
    dark: ts.map((t) => course(S, t)).join(''),
    light: ts.map((t) => course(S, t - 0.22 / rows)).join(''),
    seams: ts.filter((t) => t < top).map((t, k) => each(cols, (j) => {
      const a = (j + (k % 2) * 0.5 + (noise(seed + k * 97 + j) - 0.5) * 0.4) / cols
      return a > 0.01 && a < 0.99 ? line([S(a, t), S(a, Math.min(1, t + 0.8 / rows))]) : ''
    })).join(''),
  }
}
type Shingles = ReturnType<typeof shingles>

/*
 * Neve. snowCap cobre uma água inteira e passa da borda num beiço macio e ondulado que pende sobre o corte do kokera;
 * nas espigas ela arredonda para fora. snowBand é a neve sobre uma borda estreita (beiral fino, corrimão, piso).
 */
const snowCap = (S: Surface, lip: number, seed: number) => shape([
  ...samples(56).map((a, i): Pt => add(S(a, 0), [0, lip * (0.5 + 0.3 * Math.sin(a * 29 + seed) + 0.3 * noise(seed + i))])),
  ...samples(12).map((t) => add(S(1, t), [0.7 * (1 - t), -0.9])),
  ...samples(40).map((a) => add(S(1 - a, 1), [0, -1.3])),
  ...samples(12).map((t) => add(S(0, 1 - t), [-0.7 * t, -0.9])),
])
const snowBand = (pts: Pt[], lip: number, h: number, seed: number) => shape([
  ...pts.map(([x, y], i): Pt => [x, y + lip * (0.4 + 0.6 * noise(seed + i))]),
  ...pts.map(([x, y], i): Pt => [x, y - h * (0.7 + 0.5 * noise(seed + i + 40))]).reverse(),
])
// Pingentes de gelo sob a borda, só em parte dela.
const icicles = (pts: Pt[], n: number, len: number, seed: number) => each(n, (i) => {
  if (noise(seed + i) < 0.5) return ''
  const [x, y] = along(pts, (i + noise(seed + i * 3)) / n)
  const h = len * (0.3 + noise(seed + i * 7) * 0.7)
  return `M${num(x - 0.45)} ${num(y)}L${num(x + 0.1)} ${num(y + h)}L${num(x + 0.45)} ${num(y)}Z`
})
// Tufos de musgo nas telhas, mais perto dos cantos e da borda, onde a água demora a secar.
const mossTufts = (S: Surface, n: number, seed: number) => each(n, (i) => {
  const side = noise(seed + i) < 0.5 ? noise(seed + i * 3) * 0.22 : 1 - noise(seed + i * 3) * 0.22
  const a = noise(seed + i * 11) < 0.3 ? noise(seed + i * 5) : side
  return blob(S(a, noise(seed + i * 7) ** 2 * 0.45), 0.9 + noise(seed + i * 9) * 1.6, 0.35 + noise(seed + i * 13) * 0.45, seed + i, 0.5)
})
// Folhinha de bordo caída: estrela de cinco pontas, girada.
const leaf = ([x, y]: Pt, r: number, rot: number) =>
  shape(Array.from({ length: 10 }, (_, i): Pt => {
    const a = rot + (i * Math.PI) / 5
    const k = i % 2 ? 0.42 : 1
    return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.6]
  }))
const fallen = (S: Surface, n: number, seed: number) => each(n, (i) => leaf(S(noise(seed + i), noise(seed + i * 3) * 0.85), 0.7 + noise(seed + i * 5) * 0.4, noise(seed + i * 7) * 6))

// Cores próprias da parte, por estação.
const WOOD = PALETTE.wood
// Reboco branco do térreo, tingido pela luz de cada estação.
const PLASTER = ['#EEEAE2', '#F6F4EC', '#F4E4CC', '#E8ECF2']
// Vão escuro debaixo do assoalho e dentro dos cômodos.
const DARK = ['#2A2118', '#221A12', '#2A1A10', '#24211F']
// Papel dos shōji atrás das treliças.
const SHOJI = ['#E8DEC8', '#F0E8D2', '#EED8B4', '#DEE0E4']
// Tom das faces na sombra (a leste e sob os beirais): azulado no inverno, quente no outono.
const SHADE_TINT = ['#2C2638', '#1E2236', '#3A2216', '#283048']
const EAST_DIM = [0.48, 0.52, 0.46, 0.42]
// Força dos reflexos no ouro, a sombra comprida do beiral (sol alto no verão) e a luz do lago nas paredes.
const GLINT = [0.3, 0.55, 0.4, 0.42]
const HIGH_SUN = [0.22, 0.45, 0.1, 0]
const CAUSTIC = [0.22, 0.38, 0.24, 0.1]
// Musgo nas telhas: verde vivo na primavera e no verão, seco no outono, sumido sob a neve.
const MOSS = ['#86A848', '#5E8E36', '#808238', '#6A7A50']
const MOSSY = [0.42, 0.36, 0.16, 0]
const MAPLE_LEAF = ['#C8321C', '#E0581E', '#F28A2A', '#A62818']
// Jardim do outro lado, visto através do Hōsui-in e do Sōsei.
const BEYOND = ['#9CB48A', '#6E9C5C', '#C89A58', '#D8DCE0']

// Ouro aceso no meio das paredes: no inverno mais saturado, para não sumir contra a neve; a luz do sol por cima, mais
// fraca no inverno pelo mesmo motivo, e o quanto o ouro devolve do ambiente.
const GOLD_LIT = ['#FFE89C', '#FFF0A0', '#FFD47C', '#F8D272']
const SUN_A = [0.3, 0.35, 0.3, 0.08]
const ENV_A = [1, 1, 1, 0.45]

// Reflexos verticais do ouro: faixas claras e escuras alternadas ao longo da face.
const SHEEN = Array.from({ length: 28 }, (_, i): Pt => [i / 27, noise(i * 3.3 + 8) ** 2.6 * (i % 3 === 0 ? 1 : 0.55)])

function Defs({ s }: { s: Season }) {
  const def = useDef()
  const gold = PALETTE.gold[s]
  const light = PALETTE.goldLight[s]
  const dim = PALETTE.goldShade[s]
  const sun = PALETTE.light[s]
  const roof = PALETTE.roof[s]
  const wood = WOOD[s]
  const vertical = (id: string, stops: [number, string, number?][]) => (
    <linearGradient id={def.id(id)} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}
    </linearGradient>
  )
  const sheen = (id: string, x0: number, x1: number) => (
    <linearGradient id={def.id(id)} gradientUnits="userSpaceOnUse" x1={x0} y1="0" x2={x1} y2="0">
      {SHEEN.map(([o, a]) => <stop key={o} offset={o} stopColor={light} stopOpacity={a * GLINT[s] * 0.7} />)}
    </linearGradient>
  )
  return (
    <defs>
      {vertical('kk-pav-gold', [[0, dim], [0.14, shade(gold, 0.9)], [0.45, gold], [0.8, GOLD_LIT[s]], [1, gold]])}
      {vertical('kk-pav-gold-top', [[0, dim], [0.2, gold], [0.6, GOLD_LIT[s]], [1, shade(gold, 0.95)]])}
      {vertical('kk-pav-gold-rail', [[0, light], [0.5, gold], [1, dim]])}
      {vertical('kk-pav-gold-in', [[0, shade(dim, 0.45)], [0.6, shade(dim, 0.75)], [1, shade(gold, 0.7)]])}
      {vertical('kk-pav-plaster', [[0, shade(PLASTER[s], 0.86)], [0.5, PLASTER[s]], [1, shade(PLASTER[s], 0.95)]])}
      {vertical('kk-pav-dark', [[0, shade(DARK[s], 0.7)], [0.7, DARK[s]], [1, shade(DARK[s], 1.5)]])}
      {vertical('kk-pav-under', [[0, shade(DARK[s], 0.6)], [1, shade(DARK[s], 1.2)]])}
      {vertical('kk-pav-soffit', [[0, shade(gold, 0.86)], [0.45, shade(dim, 0.95)], [1, shade(dim, 0.42)]])}
      {/* Sombra funda de cômodo dourado: âmbar, porque ali o ouro só devolve o ouro vizinho. */}
      {vertical('kk-pav-deep', [[0, '#3E1C04', 0.88], [0.4, '#5A2C06', 0.5], [1, '#5A2C06', 0.14]])}
      {vertical('kk-pav-soffit-wood', [[0, shade(wood, 0.35)], [1, shade(wood, 0.6)]])}
      {vertical('kk-pav-roof', [[0, shade(roof, 0.68)], [0.5, shade(roof, 1.15)], [1, shade(roof, 1.55)]])}
      {vertical('kk-pav-roof-east', [[0, shade(roof, 0.46)], [1, shade(roof, 0.78)]])}
      {vertical('kk-pav-kokera', [[0, shade(roof, 1.7)], [1, shade(roof, 1.15)]])}
      {vertical('kk-pav-shadow', [[0, SHADE_TINT[s], 0.9], [1, SHADE_TINT[s], 0]])}
      {vertical('kk-pav-snow', [[0, SNOW], [0.7, SNOW], [1, SNOW_SHADE]])}
      {vertical('kk-pav-sun', [[0, sun, 0], [1, sun, SUN_A[s]]])}
      {/* No ouro o sol volta dourado: luz branca por cima desbota a folha em amarelo-claro. */}
      {vertical('kk-pav-sun-gold', [[0, light, 0], [1, light, SUN_A[s]]])}
      {vertical('kk-pav-sky', [[0, PALETTE.skyTop[s], 0.22], [0.5, PALETTE.skyTop[s], 0.06], [1, PALETTE.skyTop[s], 0]])}
      {vertical('kk-pav-env', [[0, ENV(s), 0.9 * ENV_A[s]], [0.55, ENV(s), 0.35 * ENV_A[s]], [1, ENV(s), 0]])}
      {vertical('kk-pav-beyond', [[0, BEYOND[s], 0], [1, BEYOND[s], 0.7]])}
      {vertical('kk-pav-water-wet', [[0, '#1A1812', 0], [1, '#1A1812', 0.7]])}
      <linearGradient id={def.id('kk-pav-post')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={shade(wood, 0.85)} />
        <stop offset=".3" stopColor={shade(wood, 1.22)} />
        <stop offset=".7" stopColor={wood} />
        <stop offset="1" stopColor={shade(wood, 0.62)} />
      </linearGradient>
      <linearGradient id={def.id('kk-pav-phoenix')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset=".45" stopColor={gold} />
        <stop offset="1" stopColor={dim} />
      </linearGradient>
      {sheen('kk-pav-sheen2', L, R)}
      {sheen('kk-pav-sheen3', X3[0] + 7, X3[1] + 8)}
      <clipPath id={def.id('kk-pav-r2-soffit')}><path d={E2_SOFFIT} /></clipPath>
      <clipPath id={def.id('kk-pav-r3-soffit')}><path d={E3_SOFFIT} /></clipPath>
      {R2.map((S, k) => <clipPath key={k} id={def.id(`kk-pav-r2-${k}`)}><path d={outline(S)} /></clipPath>)}
      {R3.map((S, k) => <clipPath key={k} id={def.id(`kk-pav-r3-${k}`)}><path d={outline(S)} /></clipPath>)}
      <clipPath id={def.id('kk-pav-sosei-roof')}><path d={outline(SOSEI_ROOF)} /></clipPath>
    </defs>
  )
}

/*
 * Sōsei, o pavilhão de pesca a oeste: um alpendre aberto sobre a água, os pés-direitos fincados no lago com as travessas,
 * o piso, o guarda-corpo baixo, a persiana de bambu enrolada sob a viga e o telhadinho de kokera que encosta no térreo.
 * Pelo vão aberto se vê o fundo escuro, o guarda-corpo do outro lado e a claridade do jardim além. A parte do leste fica
 * atrás do pavilhão.
 */
const SS = south(40)
const SS_BACK = south(92)
const SOSEI_FLOOR = 426.6
const SOSEI_BEAM = 401.6
const SOSEI_PILLARS = [579, 603, 627]
const SOSEI_PILES = [579, 595, 611, 627]
const ES = eave(571, 646, 32, 100, 398.6, 3)
const SOSEI_ROOF = slope(up(ES.front, 3.6), (a) => P(lerp(590, 646, a), 66, 387.6), 1.2)
const SOSEI_EDGE = edge(ES.front, [1.1, 2, 3.6], 2.2, 70)
const SOSEI_SHINGLES = shingles(SOSEI_ROOF, 5, 26, 71)
const SOSEI_SOFFIT = shape([...ES.front, P(646, 40, SOSEI_BEAM - 1.8), P(576, 40, SOSEI_BEAM - 1.8)])
const SOSEI_RAFTERS = samples(30).map((a) => line([along(ES.front, a), P(lerp(571, 646, a), 40, SOSEI_BEAM - 1.8)])).join('')
const SOSEI_RAIL = railing(south(39), 579, 627, [417.6, 420.8, 422.8], 8)
const SOSEI_FAR_RAIL = railing(SS_BACK, 579, 640, [417.6, 420.8, 422.8], 10)

function Sosei({ s }: { s: Season }) {
  const def = useDef()
  const wood = WOOD[s]
  const roof = PALETTE.roof[s]
  return (
    <g>
      {/* Vão por baixo do piso, os pés do fundo e a claridade do outro lado do alpendre. */}
      <path d={quad(SS, 575, 646, SOSEI_FLOOR, 433.6)} fill={def.url('kk-pav-under')} />
      <path d={SOSEI_PILES.map((u) => vline(SS_BACK, u, SOSEI_FLOOR, 433.6)).join('')} stroke={shade(wood, 0.4)} strokeWidth={1.4} />
      <path d={quad(SS, 577, 646, SOSEI_BEAM, SOSEI_FLOOR - 2.4)} fill={def.url('kk-pav-dark')} />
      <path d={quad(SS_BACK, 577, 646, 404, SOSEI_FLOOR - 3)} fill={def.url('kk-pav-beyond')} />
      <path d={quad(SS_BACK, 577, 646, 410, 418)} fill={PALETTE.waterLow[s]} opacity={0.35} />
      <Railing r={SOSEI_FAR_RAIL} s={s} tone="wood" dim={0.45} />
      <Boat s={s} />
      <path d={SOSEI_PILLARS.map((u) => quad(SS_BACK, u - 1.2, u + 1.2, SOSEI_BEAM, SOSEI_FLOOR)).join('')} fill={shade(wood, 0.42)} />
      {/* Forro escuro sob o telhado, com os caibros, e a viga de cabeça sobre os pilares. */}
      <path d={SOSEI_SOFFIT} fill={def.url('kk-pav-soffit-wood')} />
      <path d={SOSEI_RAFTERS} stroke={shade(wood, 0.62)} strokeWidth={0.45} />
      <path d={caustics(SS, 578, 640, SOSEI_BEAM - 3, SOSEI_BEAM - 1.8, 8, 73)} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.3} opacity={CAUSTIC[s]} />
      {/* Pés-direitos fincados na água, as travessas (nuki) e a linha molhada. */}
      <path d={SOSEI_PILES.map((u) => quad(south(39), u - 1, u + 1, SOSEI_FLOOR, 433.6)).join('')} fill={def.url('kk-pav-post')} />
      <path d={quad(south(39), 577, 646, 428.8, 429.7) + quad(south(39), 577, 646, 431, 431.6)} fill={shade(wood, 0.7)} />
      <path d={quad(south(39), 577, 646, 431.6, 433.6)} fill={def.url('kk-pav-water-wet')} />
      <path d={SOSEI_PILES.map((u) => hline(south(39), u - 1, u + 1, 431.8)).join('')} stroke={MOSS[s]} strokeWidth={0.5} opacity={0.7} />
      {/* Piso, com a testa das tábuas, e os pilares de canto e do meio. */}
      <path d={quad(south(38), 574, 646, SOSEI_FLOOR - 2.4, SOSEI_FLOOR + 0.3)} fill={shade(wood, 1.05)} />
      <path d={hline(south(38), 574, 646, SOSEI_FLOOR - 2.1)} stroke={shade(wood, 1.4)} strokeWidth={0.4} />
      <path d={each(30, (i) => vline(south(38), 575 + i * 2.4, SOSEI_FLOOR - 2.2, SOSEI_FLOOR + 0.2))} stroke={shade(wood, 0.6)} strokeWidth={0.25} />
      <path d={SOSEI_PILLARS.map((u) => quad(SS, u - 1.3, u + 1.3, SOSEI_BEAM, SOSEI_FLOOR - 2.4)).join('')} fill={def.url('kk-pav-post')} />
      <path d={SOSEI_PILLARS.map((u) => vline(SS, u + 1, SOSEI_BEAM, SOSEI_FLOOR - 2.4)).join('')} stroke={shade(wood, 0.5)} strokeWidth={0.35} />
      <path d={quad(SS, 575, 646, SOSEI_BEAM - 2.6, SOSEI_BEAM)} fill={shade(wood, 0.95)} />
      <path d={hline(SS, 575, 646, SOSEI_BEAM + 0.3)} stroke={shade(wood, 0.45)} strokeWidth={0.5} />
      <path d={SOSEI_PILLARS.map((u) => quad(SS, u - 2.2, u + 2.2, SOSEI_BEAM - 3.6, SOSEI_BEAM - 2.6)).join('')} fill={shade(wood, 0.8)} />
      {/* Persiana de bambu enrolada sob a viga, presa por dois cordões. */}
      <path d={quad(SS, 581, 625, SOSEI_BEAM + 0.6, SOSEI_BEAM + 2.3)} fill="#B8A070" />
      <path d={hline(SS, 581, 625, SOSEI_BEAM + 1.2) + hline(SS, 581, 625, SOSEI_BEAM + 1.8)} stroke="#8A7448" strokeWidth={0.25} />
      <path d={[590, 616].map((u) => draw(SS, ['M', [u, SOSEI_BEAM + 0.4], 'L', [u, SOSEI_BEAM + 3.6], 'M', [u - 0.7, SOSEI_BEAM + 3], 'Q', [u, SOSEI_BEAM + 4.8], [u + 0.7, SOSEI_BEAM + 3]])).join('')} fill="none" stroke="#7A2E2A" strokeWidth={0.35} />
      <Railing r={SOSEI_RAIL} s={s} tone="wood" dim={1} />
      <SoseiScreens s={s} />
      {/* Telhado: a borda em camadas e a água com as fiadas, a espiga do oeste e a cumeeira que entra no térreo. */}
      <EaveEdge e={SOSEI_EDGE} s={s} dim={1} />
      <path d={outline(SOSEI_ROOF)} fill={def.url('kk-pav-roof')} />
      <ShingleLines g={SOSEI_SHINGLES} s={s} dim={1} />
      <path d={mossTufts(SOSEI_ROOF, 10, 77)} fill={MOSS[s]} opacity={MOSSY[s]} clipPath={def.url('kk-pav-sosei-roof')} />
      <path d={hip(SOSEI_ROOF, 0)} fill="none" stroke={shade(roof, 0.6)} strokeWidth={1.3} strokeLinecap="round" />
      <path d={hip(SOSEI_ROOF, 0)} fill="none" stroke={shade(roof, 1.6)} strokeWidth={0.35} transform="translate(0.3 -0.5)" />
      <path d={line(samples(8).map((a) => SOSEI_ROOF(a, 1)))} fill="none" stroke={shade(roof, 0.55)} strokeWidth={1.6} />
      <path d={fallen(SOSEI_ROOF, 7, 79)} fill={MAPLE_LEAF[s]} opacity={on(s, 2)} />
      {/* Neve no telhadinho, no corrimão e na testa do piso. */}
      <g opacity={on(s, 3)}>
        <path d={snowCap(SOSEI_ROOF, 1.6, 81)} fill={def.url('kk-pav-snow')} />
        <path d={line(samples(30).map((a) => add(SOSEI_ROOF(a, 0), [0, 1.3])))} fill="none" stroke={SNOW_SHADE} strokeWidth={0.5} />
        <path d={icicles(up(ES.front, 2), 16, 2.6, 83)} fill={SNOW} opacity={0.85} />
        <path d={snowBand(samples(14).map((t) => south(38)(lerp(574, 640, t), SOSEI_FLOOR - 2.4)), 0.5, 1, 85)} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Base: o vão escuro e fundo debaixo do assoalho, os pilares do térreo descendo até as pedras, os pilaretes (tsuka) da
 * varanda sobre as pedras de fundação (soseki) com a travessa, e na frente a plataforma de pedra talhada que toca a
 * água, com musgo no topo, a faixa molhada e os liquens.
 */
const UNDER_S = south(-12)
const UNDER_E = east(R + 12)
const SKIRT_S = south(-17)
const SKIRT_E = east(R + 17)
const DECK_TOP = floor1 - 0.8
const VOID_TOP = 424.6
const VOID_LOW = 428.6
const TSUKA = [L - 10, ...samples(10).map((t) => lerp(L, R, t)), R + 10]
const TSUKA_E = samples(8).map((t) => lerp(-6, DEEP + 10, t))
type Block = [number, number, number]
const blocks = (u0: number, u1: number, w: number, seed: number) => {
  const out: Block[] = []
  for (let u = u0, i = 0; u < u1 - 0.5; i++) {
    const b = Math.min(u1, u + w * (0.65 + noise(seed + i) * 0.7))
    out.push([u, b, 427.6 + noise(seed + i * 3) * 1.1])
    u = b
  }
  return out
}
const BLOCKS: [Face, Block[]][] = [[SKIRT_E, blocks(-17, DEEP + 17, 22, 31)], [SKIRT_S, blocks(L - 14, R + 17, 13, 37)]]
const stones = (f: Face, bs: Block[]) => bs.map(([a, b, y]) => draw(f, ['M', [a + 0.5, y], 'L', [b - 0.6, y + 0.15], 'L', [b, y + 0.9], 'L', [b, 432], 'L', [a, 432], 'L', [a, y + 0.8], 'Z'])).join('')
const stoneTops = (f: Face, bs: Block[]) => bs.map(([a, b, y]) => hline(f, a + 0.6, b - 0.6, y + 0.35)).join('')
const stoneJoints = (f: Face, bs: Block[]) => bs.map(([a, , y]) => vline(f, a, y + 0.6, 432)).join('')
// Faixa de musgo (ou de neve) no topo de parte das pedras.
const stoneMoss = (f: Face, bs: Block[], seed: number) => bs.map(([a, b, y], i) => {
  if (noise(seed + i) >= 0.55) return ''
  return hline(f, lerp(a, b, noise(seed + i * 3) * 0.4), lerp(a, b, 0.6 + noise(seed + i * 5) * 0.4), y + 0.6)
}).join('')
// Poros e manchas de líquen espalhados na face das pedras.
const stonePits = (f: Face, bs: Block[], seed: number) => bs.map(([a, b, y], i) => each(3, (k) => {
  const u = lerp(a + 1, b - 1, noise(seed + i * 7 + k))
  return rosette(f, u, lerp(y + 1.5, 431, noise(seed + i * 11 + k)), 0.25 + noise(seed + i + k) * 0.3)
})).join('')

function Footing({ s }: { s: Season }) {
  const def = useDef()
  const wood = WOOD[s]
  const rock = PALETTE.rock[s]
  return (
    <g>
      <path d={quad(UNDER_E, -12, DEEP + 12, DECK_TOP, 432) + quad(UNDER_S, L - 30, R + 12, DECK_TOP, 432)} fill={def.url('kk-pav-under')} />
      {/* Pilares do próprio térreo, recuados no escuro, e a luz do lago que mal chega lá dentro. */}
      <path d={TSUKA.slice(1, -1).map((u) => vline(south(0), u, VOID_TOP, VOID_LOW)).join('')} stroke={shade(wood, 0.32)} strokeWidth={2} />
      <path d={caustics(UNDER_S, L - 8, R + 8, VOID_TOP + 0.3, VOID_TOP + 1.6, 22, 41)} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.3} opacity={CAUSTIC[s] * 0.6} />
      {/* Pilaretes da varanda e a travessa, na face leste e na frente. */}
      <path d={TSUKA_E.map((d) => quad(UNDER_E, d - 1.2, d + 1.2, VOID_TOP, VOID_LOW)).join('')} fill={shade(wood, 0.5)} />
      <path d={quad(UNDER_E, -12, DEEP + 12, 426, 426.8)} fill={shade(wood, 0.45)} />
      <path d={quad(UNDER_S, L - 30, R + 12, 426, 426.8)} fill={shade(wood, 0.62)} />
      {/* Pés da varanda oeste, fincados na água fora da plataforma, com a travessa de baixo. */}
      <path d={WEST_PILES.map((u) => quad(UNDER_S, u - 0.9, u + 0.9, VOID_LOW, 432)).join('') + quad(UNDER_S, L - 30, L - 14, 429.4, 430.1)} fill={shade(wood, 0.55)} />
      <path d={quad(UNDER_S, L - 30, L - 14, 430.6, 432)} fill={def.url('kk-pav-water-wet')} />
      <path d={hline(UNDER_S, L - 30, R + 12, 426.05)} stroke={shade(wood, 0.95)} strokeWidth={0.3} />
      <path d={TSUKA.map((u) => quad(UNDER_S, u - 0.95, u + 0.95, VOID_TOP, VOID_LOW)).join('')} fill={def.url('kk-pav-post')} />
      <path d={TSUKA.map((u) => vline(UNDER_S, u + 0.7, VOID_TOP, VOID_LOW)).join('')} stroke={shade(wood, 0.45)} strokeWidth={0.3} />
      <path d={[...TSUKA.map((u, i) => blob(UNDER_S(u, VOID_LOW + 0.2), 2.3, 0.9, 43 + i, 0.3)), ...TSUKA_E.map((d, i) => blob(UNDER_E(d, VOID_LOW + 0.2), 1.6, 0.8, 47 + i, 0.3))].join('')} fill={shade(rock, 0.85)} />
      <path d={TSUKA.map((u) => hline(UNDER_S, u - 1.6, u + 1.4, VOID_LOW - 0.3)).join('')} stroke={shade(rock, 1.25)} strokeWidth={0.35} />
      {/* Plataforma de pedra talhada. */}
      {BLOCKS.map(([f, bs], k) => (
        <g key={k}>
          <path d={stones(f, bs)} fill={shade(rock, k ? 1 : 0.68)} />
          <path d={stonePits(f, bs, 51 + k)} fill={shade(rock, 0.6)} opacity={0.5} />
          <path d={stonePits(f, bs, 57 + k)} fill="#C4CCA8" opacity={0.35} />
          <path d={stoneTops(f, bs)} stroke={shade(rock, k ? 1.35 : 0.95)} strokeWidth={0.5} />
          <path d={stoneJoints(f, bs)} stroke={shade(rock, 0.4)} strokeWidth={0.45} />
          <path d={stoneMoss(f, bs, 53 + k)} stroke={MOSS[s]} strokeWidth={0.9} strokeLinecap="round" opacity={0.4 + MOSSY[s] * 0.6} />
          <path d={stoneMoss(f, bs, 59 + k)} stroke={SNOW} strokeWidth={1.1} strokeLinecap="round" opacity={on(s, 3)} />
          <path d={quad(f, bs[0][0], bs[bs.length - 1][1], 430, 432)} fill={def.url('kk-pav-water-wet')} />
        </g>
      ))}
      <path d={hline(SKIRT_S, L - 14, R + 17, 431.7) + hline(SKIRT_E, -17, DEEP + 17, 431.7)} stroke="#4A5A30" strokeWidth={0.6} opacity={0.55} />
      {/* Pedra de canto (sumi-ishi), maior, amarrando as duas faces da plataforma. */}
      <path d={CORNER_STONE.east} fill={shade(rock, 0.72)} />
      <path d={CORNER_STONE.south} fill={shade(rock, 1.08)} />
      <path d={CORNER_STONE.edge} fill="none" stroke={shade(rock, 1.4)} strokeWidth={0.5} />
      <path d={CORNER_STONE.edge} fill="none" stroke={SNOW} strokeWidth={1.2} strokeLinecap="round" opacity={on(s, 3)} />
      {/* A água bate na pedra e nos pés: linhas curtas de luz na beira. */}
      <path d={LAPPING} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.4} strokeLinecap="round" opacity={CAUSTIC[s] * 0.9} />
    </g>
  )
}

/*
 * Térreo (Hōsui-in), numa face: pilares redondos de madeira natural com o veio, a viga de cima (kashiranuki), o reboco
 * branco (kokabe) com as manchas de chuva, a viga do meio (nageshi) com as cabeças de prego cobertas, e em cada vão a
 * shitomido: painel de treliça sobre tábuas, em duas metades. Nos vãos do meio da frente a metade de cima está
 * erguida e presa nos ganchos, e pelo vão se vê a persiana de bambu (misu) meio baixada com a barra de brocado e as
 * borlas, a penumbra de dentro, um pilar interno e a claridade do jardim do outro lado.
 */
const POST = 3.6
const SILL = 418.5
const shitomido = (f: Face, [a, b]: Pt, y0: number, y1: number) => ({
  frame: quad(f, a + 0.6, b - 0.6, y0 + 0.6, y1 - 0.6),
  lattice: lattice(f, a + 1.2, b - 1.2, y0 + 1.2, y1 - 1.2, 2.5),
  shade: lattice(nudge(f, 0.4, 0.4), a + 1.2, b - 1.2, y0 + 1.2, y1 - 1.2, 2.5),
})
/*
 * Cada vão do térreo: shitomido com a metade de cima sempre erguida (o), erguida só no verão e no outono, quando o
 * pavilhão é aberto para ventilar (s), fechada (c), as portas de tábua de duas folhas (itado) da entrada leste (d), ou a
 * parede de reboco branco de alto a baixo do fundo da face leste (w).
 */
type Bay = 'o' | 's' | 'c' | 'd' | 'w'
// Metade erguida da shitomido vista por baixo: o painel inclinado com a treliça e os ganchos de ferro que o seguram.
const flapsOf = (f: Face, bays: Pt[]) => ({
  flaps: bays.map(([a, b]) => draw(f, ['M', [a - 0.4, 384], 'L', [b + 0.4, 384], 'L', [b + 1.8, 376.6], 'L', [a - 1.8, 376.6], 'Z'])).join(''),
  lattice: bays.map(([a, b]) => each(11, (i) => seg(f, lerp(a, b, (i + 1) / 12), 384, lerp(a - 1.4, b + 1.4, (i + 1) / 12), 376.6)) + [381.6, 379.2].map((y) => {
    const k = (384 - y) / 7.4
    return hline(f, a - 0.4 - 1.4 * k, b + 0.4 + 1.4 * k, y)
  }).join('')).join(''),
  hooks: bays.map(([a, b]) => [a + 2.6, b - 2.6].map((u) => draw(f, ['M', [u, 375.2], 'L', [u, 377.2], 'Q', [u + 0.8, 377.8], [u, 378.2]])).join('')).join(''),
})
type Flaps = ReturnType<typeof flapsOf>
const DOOR_BATTENS = [387, 400.4, 413.6]
function groundFace(f: Face, bays: number[], kinds: Bay[], seed: number, name: string) {
  const first = bays[0]
  const last = bays[bays.length - 1]
  const bayIn = inner(bays, POST)
  const pick = (...ks: Bay[]) => bayIn.filter((_, k) => ks.includes(kinds[k]))
  const open = pick('o', 's')
  const wide = pick('o')
  const panels = [...pick('s', 'c').map((bay) => shitomido(f, bay, 402, SILL)), ...pick('c').map((bay) => shitomido(f, bay, 384, 401.2))]
  const summer = pick('s').map((bay) => shitomido(f, bay, 384, 401.2))
  const leaves = pick('d').flatMap(([a, b]): Pt[] => [[a, (a + b) / 2], [(a + b) / 2, b]])
  // Nos vãos abertos de alto a baixo a persiana fica enrolada no alto; nos outros, meio baixada.
  const drops = open.map((bay, k) => (wide.includes(bay) ? 2 + noise(seed + k * 13) * 1.2 : 6 + noise(seed + k * 13) * 4))
  return {
    backing: quad(f, first, last, top1, DECK_TOP),
    plaster: bayIn.map(([a, b]) => quad(f, a, b, 375, 381)).join('') + pick('w').map(([a, b]) => quad(f, a, b, 384, SILL)).join(''),
    stains: bayIn.map(([a, b], k) => each(3, (i) => {
      const u = lerp(a + 2, b - 2, noise(seed + k * 9 + i))
      return seg(f, u, 375.4, u + (noise(seed + k * 9 + i + 3) - 0.5) * 0.8, 377 + noise(seed + k * 9 + i + 5) * 3.6)
    })).join(''),
    beams: [quad(f, first - 2.6, last + 2.6, top1, 375), quad(f, first - 0.8, last + 0.8, 381, 384), ...pick('s', 'c', 'd').map(([a, b]) => quad(f, a - POST / 2, b + POST / 2, 401.2, 402)), quad(f, first, last, SILL, DECK_TOP)].join(''),
    beamLight: [hline(f, first - 0.8, last + 0.8, 381.35), hline(f, first, last, SILL + 0.35), hline(f, first, last, top1 + 0.4)].join(''),
    beamShade: [hline(f, first, last, 375.35), hline(f, first - 0.8, last + 0.8, 384.4), ...pick('s', 'c', 'd').map(([a, b]) => hline(f, a, b, 402.35))].join(''),
    beamGrain: each(10, (i) => {
      const u = lerp(first, last - 12, noise(seed + i * 3))
      const y = [373.2, 382.5, 419.6][i % 3] + (noise(seed + i) - 0.5) * 0.8
      return hline(f, u, u + 6 + noise(seed + i * 5) * 12, y)
    }),
    posts: bays.map((u) => quad(f, u - POST / 2, u + POST / 2, top1, DECK_TOP)).join(''),
    postShade: bays.map((u) => vline(f, u + POST / 2 - 0.5, top1 + 0.5, DECK_TOP)).join(''),
    postGrain: bays.map((u, k) => each(3, (i) => vline(f, u - 1.1 + i * 0.9 + noise(seed + k * 7 + i) * 0.3, 385 + noise(seed + k * 7 + i + 1) * 10, 401 + noise(seed + k * 7 + i + 2) * 18))).join(''),
    knots: bays.map((u, k) => (noise(seed + k * 17) < 0.5 ? rosette(f, u - 0.3, 390 + noise(seed + k * 19) * 24, 0.45) : '')).join(''),
    nails: bays.map((u) => rosette(f, u, 382.5, 1.1)).join(''),
    nailDots: bays.map((u) => rosette(f, u, 382.5, 0.35)).join(''),
    frames: panels.map((p) => p.frame).join(''),
    lattice: panels.map((p) => p.lattice).join(''),
    latticeShade: panels.map((p) => p.shade).join(''),
    openings: open.map((bay) => quad(f, bay[0], bay[1], 384, wide.includes(bay) ? SILL : 401.2)).join(''),
    beyond: pick('s').map(([a, b]) => quad(f, a + 3, b - 3, 391, 400.6)).join(''),
    beyondFrame: pick('s').map(([a, b]) => vline(f, (a + b) / 2, 391, 400.6) + hline(f, a + 3, b - 3, 395.5)).join(''),
    pillar: pick('s').map(([a, b], k) => quad(f, lerp(a, b, 0.25 + noise(seed + k) * 0.5) - 1, lerp(a, b, 0.25 + noise(seed + k) * 0.5) + 1, 384, 401.2)).join(''),
    blinds: open.map(([a, b], k) => quad(f, a + 0.5, b - 0.5, 384, 385.6 + drops[k])).join(''),
    bamboo: open.map(([a, b], k) => each(Math.floor(drops[k] / 0.7), (i) => hline(f, a + 0.6, b - 0.6, 386.1 + i * 0.7))).join(''),
    heri: open.map(([a, b], k) => quad(f, a + 0.3, b - 0.3, 384, 385.7) + vline(f, a + 0.9, 385.6, 385.6 + drops[k]) + vline(f, b - 0.9, 385.6, 385.6 + drops[k])).join(''),
    heriDots: open.map(([a, b]) => each(7, (i) => rosette(f, lerp(a + 2, b - 2, i / 6), 384.85, 0.3))).join(''),
    blindHem: open.map(([a, b], k) => hline(f, a + 0.5, b - 0.5, 385.6 + drops[k])).join(''),
    tassels: open.map(([a, b], k) => [0.3, 0.7].map((t) => {
      const u = lerp(a, b, t)
      const y = 385.6 + drops[k]
      // O cordão, o laço (agemaki) e a franja de três fios.
      return draw(f, [
        'M', [u, 385.7], 'L', [u, y + 1.6],
        'M', [u - 0.7, y + 1.4], 'Q', [u, y + 0.4], [u + 0.7, y + 1.4], 'Q', [u, y + 2.4], [u - 0.7, y + 1.4],
        'M', [u - 0.4, y + 2], 'L', [u - 0.5, y + 4], 'M', [u, y + 2.1], 'L', [u, y + 4.4], 'M', [u + 0.4, y + 2], 'L', [u + 0.5, y + 4],
      ])
    }).join('')).join(''),
    always: flapsOf(f, pick('o')),
    seasonal: flapsOf(f, pick('s')),
    summerFrames: summer.map((p) => p.frame).join(''),
    summerLattice: summer.map((p) => p.lattice).join(''),
    summerShade: summer.map((p) => p.shade).join(''),
    // Portas de tábua: as folhas, as juntas das tábuas, as travessas, as dobradiças de ferro com os cravos e as argolas.
    doors: leaves.map(([a, b]) => quad(f, a + 0.2, b - 0.2, 384.2, SILL)).join(''),
    boards: leaves.map(([a, b]) => each(3, (i) => vline(f, lerp(a, b, (i + 1) / 4), 384.4, SILL - 0.2))).join(''),
    battens: leaves.map(([a, b]) => DOOR_BATTENS.map((y) => quad(f, a + 0.6, b - 0.6, y, y + 1.2)).join('')).join(''),
    straps: leaves.map(([a, b], i) => {
      const [u0, u1] = i % 2 ? [lerp(a, b, 0.55), b - 0.2] : [a + 0.2, lerp(a, b, 0.45)]
      return [DOOR_BATTENS[0], DOOR_BATTENS[2]].map((y) => quad(f, u0, u1, y + 0.25, y + 0.95)).join('')
    }).join(''),
    studs: leaves.map(([a, b]) => DOOR_BATTENS.map((y) => [0.25, 0.75].map((k) => rosette(f, lerp(a, b, k), y + 0.6, 0.25)).join('')).join('')).join(''),
    rings: leaves.map(([a, b], i) => draw(f, ['M', [i % 2 ? a + 1.2 : b - 1.2, 405.4], 'Q', [i % 2 ? a + 0.2 : b - 2.2, 407.6], [i % 2 ? a + 1.2 : b - 1.2, 408.6], 'Q', [i % 2 ? a + 2.2 : b - 0.2, 407.6], [i % 2 ? a + 1.2 : b - 1.2, 405.4]])).join(''),
    gap: leaves.filter((_, i) => i % 2).map(([a]) => vline(f, a, 384.2, SILL)).join(''),
    name,
    recess: [
      { d: [...pick('s', 'c').map(([a, b]) => quad(f, a, b, 384, 401.2)), ...wide.map(([a, b]) => quad(f, a, b, 384, SILL))].join(''), depth: 1.5 },
      { d: pick('d').map(([a, b]) => quad(f, a, b, 384.2, SILL)).join(''), depth: 1.2 },
      { d: pick('s', 'c').map(([a, b]) => quad(f, a, b, 402, SILL)).join(''), depth: 0.7 },
    ],
  }
}
const S0 = south(0)
const E0 = east(R)
const BAYS = samples(5).map((t) => lerp(L, R, t))
const BAYS_E = samples(4).map((t) => t * DEEP)
const GROUND = [groundFace(E0, BAYS_E, ['s', 'd', 'w', 'w'], 11, 'ground-e'), groundFace(S0, BAYS, ['s', 'o', 'o', 'o', 's'], 3, 'ground-s')]
type Ground = ReturnType<typeof groundFace>

/*
 * Vãos recuados na espessura da parede. O sol vem do alto à esquerda, atrás de quem olha: a verga e a ombreira da
 * esquerda fazem sombra para dentro, a ombreira da direita e o peitoril pegam luz, e o fundo do vão fica um pouco mais
 * escuro que a face da parede. O truque: o contorno do próprio vão, deslocado e recortado por ele, vira a faixa de sombra
 * no alto e à esquerda (deslocado para baixo e para a direita) e a de luz embaixo e à direita (deslocado ao contrário).
 */
type Recess = { d: string; depth: number }
// Sol forte no verão e no outono; a luz difusa do inverno ainda deixa a sombra de canto, mais mansa. O térreo fica à sombra
// do beiral: lá a ombreira acesa pede menos luz (lit).
const RECESS_SHADE = [0.42, 0.58, 0.52, 0.34]
const RECESS_LIGHT = [0.4, 0.6, 0.5, 0.25]

function Recesses({ items, s, name, tint, lit = 1 }: { items: Recess[]; s: Season; name: string; tint: string; lit?: number }) {
  const def = useDef()
  return (
    <g>
      {items.map(({ d, depth }, k) => (
        <g key={k} clipPath={def.url(`kk-pav-recess-${name}-${k}`)}>
          <clipPath id={def.id(`kk-pav-recess-${name}-${k}`)}><path d={d} /></clipPath>
          <path d={d} fill={tint} opacity={0.14} />
          <path d={d} transform={`translate(${depth * 1.8} ${depth * 1.8})`} fill="none" stroke={tint} strokeWidth={depth * 3.6} strokeLinejoin="round" opacity={RECESS_SHADE[s] * 0.45} />
          <path d={d} transform={`translate(${depth} ${depth})`} fill="none" stroke={tint} strokeWidth={depth * 2} strokeLinejoin="round" opacity={RECESS_SHADE[s]} />
          <path d={d} transform={`translate(${-depth * 0.3} ${-depth * 0.3})`} fill="none" stroke={PALETTE.light[s]} strokeWidth={depth * 0.6} opacity={RECESS_LIGHT[s] * lit} />
        </g>
      ))}
    </g>
  )
}

function GroundWall({ g, s, children }: { g: Ground; s: Season; children?: ReactNode }) {
  const def = useDef()
  const wood = WOOD[s]
  return (
    <g>
      <path d={g.backing} fill={shade(wood, 0.55)} />
      <path d={g.plaster} fill={def.url('kk-pav-plaster')} />
      <path d={g.stains} stroke={shade(PLASTER[s], 0.78)} strokeWidth={0.5} strokeLinecap="round" opacity={0.45} />
      <path d={g.openings} fill={def.url('kk-pav-dark')} />
      <path d={g.beyond} fill={def.url('kk-pav-beyond')} />
      <path d={g.beyondFrame} stroke={shade(DARK[s], 1.2)} strokeWidth={0.6} opacity={0.7} />
      {children}
      <path d={g.pillar} fill={shade(wood, 0.35)} />
      <path d={g.blinds} fill="#C4AC78" opacity={0.92} />
      <path d={g.bamboo} stroke="#8E7646" strokeWidth={0.22} />
      <path d={g.heri} fill="#2E3A2C" stroke="#2E3A2C" strokeWidth={0.6} />
      <path d={g.heriDots} fill="#C8A848" />
      <path d={g.blindHem} stroke="#6A5432" strokeWidth={0.5} />
      <path d={g.tassels} fill="none" stroke="#8A2E2C" strokeWidth={0.35} strokeLinecap="round" />
      <path d={g.frames} fill={shade(wood, 0.72)} stroke={shade(wood, 1.05)} strokeWidth={1.2} />
      <path d={g.latticeShade} stroke={shade(wood, 0.4)} strokeWidth={0.45} />
      <path d={g.lattice} stroke={shade(wood, 1.12)} strokeWidth={0.5} />
      <path d={g.beams} fill={shade(wood, 1.02)} />
      <path d={g.beamGrain} stroke={shade(wood, 0.78)} strokeWidth={0.25} />
      <path d={g.beamLight} stroke={shade(wood, 1.4)} strokeWidth={0.45} />
      <path d={g.beamShade} stroke={shade(wood, 0.45)} strokeWidth={0.6} />
      <path d={g.posts} fill={def.url('kk-pav-post')} />
      <path d={g.postGrain} stroke={shade(wood, 0.78)} strokeWidth={0.22} />
      <path d={g.knots} fill={shade(wood, 0.6)} />
      <path d={g.postShade} stroke={shade(wood, 0.5)} strokeWidth={0.4} />
      <path d={g.nails} fill={shade(PALETTE.goldShade[s], 0.95)} />
      <path d={g.nailDots} fill={PALETTE.goldLight[s]} opacity={0.8} />
      <path d={g.doors} fill={shade(wood, 0.92)} />
      <path d={g.boards + g.gap} stroke={shade(wood, 0.5)} strokeWidth={0.35} />
      <path d={g.battens} fill={shade(wood, 1.12)} />
      <path d={g.straps} fill="#2A2622" />
      <path d={g.studs} fill="#5A544C" />
      <path d={g.rings} fill="none" stroke="#2A2622" strokeWidth={0.35} />
      {/* Metade de cima das shitomido sazonais, fechada fora do verão e do outono. */}
      <g opacity={1 - on(s, 1, 2)}>
        <path d={g.summerFrames} fill={shade(wood, 0.72)} stroke={shade(wood, 1.05)} strokeWidth={1.2} />
        <path d={g.summerShade} stroke={shade(wood, 0.4)} strokeWidth={0.45} />
        <path d={g.summerLattice} stroke={shade(wood, 1.12)} strokeWidth={0.5} />
      </g>
      <Recesses items={g.recess} s={s} name={g.name} tint="#140C06" lit={0.4} />
      <Flap f={g.always} s={s} />
      <g opacity={on(s, 1, 2)}>
        <Flap f={g.seasonal} s={s} />
      </g>
    </g>
  )
}

// A metade erguida da shitomido e os ganchos de ferro.
function Flap({ f, s }: { f: Flaps; s: Season }) {
  return (
    <g>
      <path d={f.flaps} fill={shade(WOOD[s], 0.6)} />
      <path d={f.lattice} stroke={shade(WOOD[s], 0.95)} strokeWidth={0.4} />
      <path d={f.hooks} fill="none" stroke="#2A2622" strokeWidth={0.35} />
    </g>
  )
}

function GroundFloor({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <GroundWall g={GROUND[0]} s={s} />
      <path d={quad(E0, 0, DEEP, top1, DECK_TOP)} fill={SHADE_TINT[s]} opacity={EAST_DIM[s]} />
      <GroundWall g={GROUND[1]} s={s}>
        <Hall s={s} clip={GROUND[1].openings} />
      </GroundWall>
      {/* Sombra do beiral fino no alto da parede, a luz do sol na fachada e a do lago embaixo. */}
      <path d={quad(S0, L, R, top1, 386)} fill={def.url('kk-pav-shadow')} opacity={0.8} />
      <path d={quad(S0, L, R, top1, 398)} fill={def.url('kk-pav-shadow')} opacity={HIGH_SUN[s] + 0.08} />
      <path d={quad(S0, L, R, 384, DECK_TOP)} fill={def.url('kk-pav-sun')} />
      <path d={caustics(S0, L + 2, R - 2, 404, SILL + 2, 22, 61)} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.35} opacity={CAUSTIC[s]} />
      <path d={caustics(E0, 2, DEEP - 2, 404, SILL + 2, 16, 63)} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.3} opacity={CAUSTIC[s] * 0.5} />
    </g>
  )
}

/*
 * Varanda (sunoko-en): a viga de borda (en-gamachi) na frente e na face leste, com o veio e as emendas; a oeste a
 * varanda se alarga até o Sōsei, e ali as tábuas correm para a água e mostram as pontas com as frestas.
 */
const DECK_S = south(-12)
const DECK_E = east(R + 12)
const DECK_W = L - 30

function Veranda({ s }: { s: Season }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={quad(DECK_E, -12, DEEP + 12, DECK_TOP, VOID_TOP)} fill={shade(wood, 0.62)} />
      <path d={hline(DECK_E, -12, DEEP + 12, DECK_TOP + 0.3)} stroke={shade(wood, 0.95)} strokeWidth={0.35} />
      <path d={quad(DECK_S, DECK_W, R + 12, DECK_TOP, VOID_TOP)} fill={shade(wood, 1.08)} />
      <path d={hline(DECK_S, DECK_W, R + 12, DECK_TOP + 0.3)} stroke={shade(PALETTE.light[s], 0.98)} strokeWidth={0.5} opacity={0.8} />
      <path d={hline(DECK_S, DECK_W, R + 12, VOID_TOP - 0.2)} stroke={shade(wood, 0.5)} strokeWidth={0.45} />
      <path d={each(14, (i) => {
        const u = lerp(L - 6, R - 20, noise(i * 2.7 + 90))
        return hline(DECK_S, u, u + 8 + noise(i + 91) * 22, 422.2 + noise(i * 5 + 92) * 1.8)
      })} stroke={shade(wood, 0.78)} strokeWidth={0.22} />
      <path d={[L + 58, L + 132].map((u) => vline(DECK_S, u, DECK_TOP, VOID_TOP)).join('')} stroke={shade(wood, 0.5)} strokeWidth={0.35} />
      <path d={each(13, (i) => vline(DECK_S, DECK_W + 1.2 + i * 2.2, DECK_TOP + 0.2, VOID_TOP - 0.2))} stroke={shade(wood, 0.4)} strokeWidth={0.35} />
      <path d={quad(DECK_S, R + 10.4, R + 12, DECK_TOP, VOID_TOP)} fill={shade(wood, 0.8)} />
      {/* Pontas das vigas do assoalho (neda) sob a borda, e a sombra de cada uma. */}
      <path d={JOIST_ENDS.map((u) => quad(UNDER_S, u - 0.8, u + 0.8, VOID_TOP, VOID_TOP + 1.3)).join('')} fill={shade(wood, 0.9)} />
      <path d={JOIST_ENDS.map((u) => hline(UNDER_S, u - 0.8, u + 0.8, VOID_TOP + 1.5)).join('')} stroke={shade(wood, 0.3)} strokeWidth={0.4} />
      {/* Folhas que o vento deixou na borda, no outono; neve fina que entra sob o beiral, no inverno. */}
      <path d={each(9, (i) => leaf(DECK_S(lerp(DECK_W, R + 10, noise(i + 95)), DECK_TOP + 0.2), 0.8, noise(i + 96) * 6))} fill={MAPLE_LEAF[s]} opacity={on(s, 2)} />
      <path d={snowBand(samples(24).map((t) => DECK_S(lerp(DECK_W, L - 8, t), DECK_TOP)), 0.4, 1.2, 97)} fill={SNOW} opacity={on(s, 3)} />
      <path d={snowBand(samples(30).map((t) => DECK_S(lerp(L - 8, R + 12, t), DECK_TOP)), 0.2, 0.5, 98)} fill={SNOW} opacity={on(s, 3) * 0.85} />
      <path d={snowBand(samples(20).map((t) => DECK_E(lerp(-12, DEEP + 12, t), DECK_TOP)), 0.3, 0.9, 99)} fill={SNOW_SHADE} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Entre o térreo e o segundo andar não há telhado: a varanda de cima avança em balanço sobre mãos-francesas de madeira
 * escura em dois degraus (sashi-hijiki), com a ponta pintada de branco, que saem de cada pilar e do meio de cada vão.
 * Atrás delas os pilares sobem até o piso da varanda, com o reboco branco entre eles.
 */
const LOW_DECK = 363.6
// Os pilares e o meio de cada vão.
const mids = (bays: number[]) => bays.flatMap((u, i) => (i ? [(bays[i - 1] + u) / 2, u] : [u]))
// Degraus de cada braço: [quanto avança, topo, base].
const CORBEL_STEPS = [[10, 367, 369.6], [OUT2 - 3, 364.4, 367]]
const CORBEL_E = mids(BAYS_E)
const CORBEL_S = mids(BAYS)
const CORBELS = {
  plaster: [quad(E0, 0, DEEP, LOW_DECK, top1), quad(S0, L, R, LOW_DECK, top1)],
  posts: [BAYS_E.map((d) => quad(E0, d - POST / 2, d + POST / 2, LOW_DECK, top1)).join(''), BAYS.map((u) => quad(S0, u - POST / 2, u + POST / 2, LOW_DECK, top1)).join('')],
  // Na face leste os braços aparecem de perfil, com a barriga em barco; os do fundo ficam atrás dos da frente.
  sideArms: CORBEL_E.map((d) => CORBEL_STEPS.map(([len, y0, y1]) => draw(south(d), ['M', [R, y0], 'L', [R + len, y0], 'L', [R + len, lerp(y0, y1, 0.55)], 'Q', [R + len * 0.55, y1], [R, y1], 'Z'])).join('')).reverse().join(''),
  sideTips: CORBEL_E.map((d) => CORBEL_STEPS.map(([len, y0, y1]) => quad(south(d), R + len - 0.9, R + len, y0, lerp(y0, y1, 0.55))).join('')).reverse().join(''),
  // Na frente eles vêm na direção de quem olha: a ponta branca e, à direita, a lateral escura.
  frontSides: CORBEL_S.map((u) => CORBEL_STEPS.map(([len, y0, y1]) => shape([P(u + 1, -len, y0), P(u + 1, 0, y0), P(u + 1, 0, y1), P(u + 1, -len, y1)])).join('')).join(''),
  frontTips: CORBEL_S.map((u) => CORBEL_STEPS.map(([len, y0, y1]) => quad(south(-len), u - 1, u + 1, y0, y1)).join('')).join(''),
}

function Corbels({ s }: { s: Season }) {
  const def = useDef()
  const wood = WOOD[s]
  return (
    <g>
      <path d={CORBELS.plaster[0]} fill={def.url('kk-pav-plaster')} />
      <path d={CORBELS.posts[0]} fill={shade(wood, 0.8)} />
      <path d={CORBELS.plaster[0]} fill={SHADE_TINT[s]} opacity={EAST_DIM[s] + 0.2} />
      <path d={CORBELS.sideArms} fill={shade(wood, 0.5)} stroke={shade(wood, 0.3)} strokeWidth={0.2} />
      <path d={CORBELS.sideTips} fill={shade(PLASTER[s], 0.85)} />
      <path d={CORBELS.plaster[1]} fill={def.url('kk-pav-plaster')} />
      <path d={CORBELS.posts[1]} fill={def.url('kk-pav-post')} />
      {/* A varanda cobre a faixa toda: sombra funda logo abaixo do piso, que afrouxa até a viga. */}
      <path d={CORBELS.plaster[1]} fill={SHADE_TINT[s]} opacity={0.3} />
      <path d={CORBELS.plaster[1]} fill={def.url('kk-pav-shadow')} opacity={0.7} />
      <path d={CORBELS.frontSides} fill={shade(wood, 0.36)} />
      <path d={CORBELS.frontTips} fill={shade(PLASTER[s], 0.94)} stroke={shade(wood, 0.4)} strokeWidth={0.25} />
      <path d={caustics(S0, L + 2, R - 2, LOW_DECK + 1, top1 - 1, 12, 101)} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.3} opacity={CAUSTIC[s] * 0.7} />
    </g>
  )
}

// No inverno a neve do chão e do lago joga luz para cima e clareia o forro dos beirais.
const SnowGlow = ({ d, s }: { d: string; s: Season }) => <path d={d} fill={SNOW_SHADE} opacity={on(s, 3) * 0.3} />

// Espessura de um beiral (de edge), pintada; dim < 1 escurece as faces voltadas para leste. Nos beirais dos andares
// dourados (gilt) os caibros e a testeira são de ouro, e entre ela e o kokera corre o filete de cobre.
function EaveEdge({ e, s, dim, gilt = false }: { e: Edge; s: Season; dim: number; gilt?: boolean }) {
  const def = useDef()
  const base = gilt ? PALETTE.gold[s] : WOOD[s]
  const roof = PALETTE.roof[s]
  return (
    <g>
      <path d={e.shadow} fill={shade(gilt ? PALETTE.goldShade[s] : base, (gilt ? 0.5 : 0.3) * dim)} />
      <path d={e.ends} fill={shade(base, (gilt ? 1 : 1.15) * dim)} />
      <path d={e.fascia} fill={shade(base, (gilt ? 0.9 : 0.8) * dim)} />
      <path d={e.fasciaLine} fill="none" stroke={shade(gilt ? PALETTE.goldLight[s] : base, (gilt ? 1 : 1.3) * dim)} strokeWidth={0.3} />
      <path d={e.kokera} fill={dim < 1 ? shade(roof, 1.2 * dim) : def.url('kk-pav-kokera')} />
      <path d={e.layers} fill="none" stroke={shade(roof, 0.75 * dim)} strokeWidth={0.22} />
      {gilt && <path d={e.copper} fill="none" stroke={shade('#B8562C', dim)} strokeWidth={0.55} />}
      <path d={e.lip} fill="none" stroke={shade(roof, 1.9 * dim)} strokeWidth={0.3} />
    </g>
  )
}

// Fiadas de telha de uma água (de shingles).
function ShingleLines({ g, s, dim }: { g: Shingles; s: Season; dim: number }) {
  const roof = PALETTE.roof[s]
  return (
    <g fill="none">
      <path d={g.seams} stroke={shade(roof, 0.65 * dim)} strokeWidth={0.2} opacity={0.6} />
      <path d={g.light} stroke={shade(roof, 1.75 * dim)} strokeWidth={0.25} opacity={0.5} />
      <path d={g.dark} stroke={shade(roof, 0.55 * dim)} strokeWidth={0.35} opacity={0.75} />
    </g>
  )
}

/*
 * Guarda-corpo (kōran) numa face, de u0 a u1: postes a cada ~step, o corrimão (hoko) um pouco mais largo, a travessa do
 * meio, a de baixo (jifuku) e os pilaretes curtos entre as duas, nas frações struts de cada tramo; rails = [corrimão,
 * meio, baixo].
 */
function railing(f: Face, u0: number, u1: number, [top, mid, low]: number[], step: number, struts = [0.33, 0.67]) {
  const n = Math.max(1, Math.round((u1 - u0) / step))
  const posts = samples(n).map((t) => lerp(u0, u1, t))
  return {
    posts: posts.map((u) => quad(f, u - 0.7, u + 0.7, top, low + 1)).join(''),
    rails: [quad(f, u0 - 1, u1 + 1, top - 0.8, top + 0.7), quad(f, u0, u1, mid, mid + 0.8), quad(f, u0, u1, low, low + 1)].join(''),
    struts: posts.slice(1).map((u, i) => struts.map((k) => vline(f, lerp(posts[i], u, k), mid + 0.8, low)).join('')).join(''),
    light: [hline(f, u0 - 1, u1 + 1, top - 0.55), hline(f, u0, u1, mid + 0.15), ...posts.map((u) => vline(f, u - 0.4, top + 0.7, low))].join(''),
    shade: [hline(f, u0 - 1, u1 + 1, top + 0.9), hline(f, u0, u1, mid + 1), hline(f, u0, u1, low + 1.15)].join(''),
    snow: snowBand(samples(Math.max(8, n * 3)).map((t) => f(lerp(u0 - 1.2, u1 + 1.2, t), top - 0.8)), 0.3, 1.3, Math.round(u0 + top)),
  }
}
type Rail = ReturnType<typeof railing>

function Railing({ r, s, tone, dim }: { r: Rail; s: Season; tone: 'gold' | 'wood'; dim: number }) {
  const def = useDef()
  const [base, light, dark] = tone === 'gold' ? [PALETTE.gold[s], PALETTE.goldLight[s], PALETTE.goldShade[s]] : [WOOD[s], shade(WOOD[s], 1.4), shade(WOOD[s], 0.5)]
  return (
    <g>
      <path d={r.struts} stroke={shade(base, 0.85 * dim)} strokeWidth={0.55} />
      <path d={r.posts} fill={shade(base, dim)} />
      <path d={r.rails} fill={tone === 'gold' && dim === 1 ? def.url('kk-pav-gold-rail') : shade(base, dim)} />
      <path d={r.light} stroke={shade(light, dim)} strokeWidth={0.3} opacity={0.8} />
      <path d={r.shade} stroke={shade(dark, dim)} strokeWidth={0.35} />
      <path d={r.snow} fill={dim < 1 ? SNOW_SHADE : SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Segundo andar (Chōon-dō), numa face: tudo folheado a ouro. Pilares quadrados com os chanfros, a viga de cima, o
 * kokabe e a nageshi com as ferragens. Cada vão é de tábuas lisas (p), como a face leste inteira; de folhas de ripas
 * finas horizontais, duas por vão (s), como os dois vãos do leste da frente; ou aberto (o): os três do oeste da frente
 * não têm parede nem pilar no meio, é a varanda funda de Hiroen.
 */
const POST2 = 3.4
type Bay2 = 'p' | 's' | 'o'
function upperFace(f: Face, bays: number[], kinds: Bay2[], seed: number, name: string) {
  const first = bays[0]
  const last = bays[bays.length - 1]
  const bayIn = inner(bays, POST2)
  const pick = (kind: Bay2) => bayIn.filter((_, i) => kinds[i] === kind)
  const closed = bayIn.filter((_, i) => kinds[i] !== 'o')
  // Pilar que encosta em parede; os dos cantos ficam mesmo entre vãos abertos.
  const walled = bays.filter((_, i) => [kinds[i - 1], kinds[i]].some((kind) => kind === 'p' || kind === 's'))
  const posts = bays.filter((u, i) => walled.includes(u) || i === 0 || i === bays.length - 1)
  const nageshi = closed.map(([a, b]): Pt => [a - POST2 / 2 - 0.8, b + POST2 / 2 + 0.8])
  const leaves = pick('s').flatMap(([a, b]): Pt[] => [[a, (a + b) / 2], [(a + b) / 2, b]])
  const slats = (g: Face) => leaves.map(([a, b]) => each(18, (i) => hline(g, a + 1.2, b - 1.2, 330 + i * 1.6))).join('')
  return {
    // Só o que é parede: nos vãos abertos sobra a viga de cima.
    wall: kinds.map((kind, i) => quad(f, bays[i], bays[i + 1], top2, kind === 'o' ? 321 : 361)).join(''),
    kokabe: closed.map(([a, b]) => quad(f, a + 0.5, b - 0.5, 321.5, 325)).join(''),
    beams: [quad(f, first - 2.4, last + 2.4, top2, 321), ...nageshi.map(([a, b]) => quad(f, a, b, 325.3, 328)), quad(f, first, last, 358.6, 361)].join(''),
    kibana: [first - 2.4, last + 2.4].map((u, k) => {
      const s = k ? -1 : 1
      return draw(f, ['M', [u + s * 0.2, 320.2], 'Q', [u + s * 1.2, 321.8], [u + s * 2.2, 320.6], 'Q', [u + s * 1.4, 319.8], [u + s * 1, 320.8]])
    }).join(''),
    beamLight: [...nageshi.map(([a, b]) => hline(f, a, b, 325.6)), hline(f, first, last, 358.9), hline(f, first, last, top2 + 0.4)].join(''),
    beamShade: [hline(f, first, last, 321.3), ...nageshi.map(([a, b]) => hline(f, a, b, 328.35))].join(''),
    // Sombra que a viga de cima e a nageshi, salientes, deixam logo abaixo.
    drop: [quad(f, first, last, 321, 322.6), ...nageshi.map(([a, b]) => quad(f, a, b, 328, 329.3))].join(''),
    posts: posts.map((u) => quad(f, u - POST2 / 2, u + POST2 / 2, top2, 361)).join(''),
    chamferLight: posts.map((u) => vline(f, u - POST2 / 2 + 0.5, top2 + 0.5, 361)).join(''),
    chamferShade: posts.map((u) => vline(f, u + POST2 / 2 - 0.45, top2 + 0.5, 361)).join(''),
    nails: walled.map((u) => rosette(f, u, 326.6, 1)).join(''),
    leafFrames: leaves.map(([a, b]) => quad(f, a + 0.55, b - 0.55, 328.6, 358.4)).join(''),
    slats: slats(f),
    slatShade: slats(nudge(f, 0, 0.5)),
    meet: leaves.map(([a, b], i) => vline(f, i % 2 ? a + 0.3 : b - 0.3, 328.6, 358.4)).join(''),
    pulls: leaves.map(([a, b], i) => rosette(f, i % 2 ? a + 1.8 : b - 1.8, 344, 0.55)).join(''),
    // Tábuas lisas, com as juntas a prumo.
    boards: pick('p').map(([a, b]) => quad(f, a + 0.7, b - 0.7, 329, 358)).join(''),
    boardJoints: pick('p').map(([a, b]) => [0.25, 0.5, 0.75].map((t) => vline(f, lerp(a, b, t), 329, 358)).join('')).join(''),
    name,
    recess: [
      { d: pick('s').map(([a, b]) => quad(f, a + 0.2, b - 0.2, 328.4, 358.6)).join(''), depth: 2.2 },
      { d: pick('p').map(([a, b]) => quad(f, a + 0.7, b - 0.7, 329, 358)).join(''), depth: 1.1 },
    ],
    wear: each(14, (i) => {
      const u = lerp(first + 2, last - 6, noise(seed + i))
      const y = lerp(321, 358, noise(seed + i * 3))
      return seg(f, u, y, u + 1 + noise(seed + i * 5) * 3, y + (noise(seed + i * 7) - 0.5) * 0.6)
    }),
  }
}
const UPPER = [upperFace(E0, BAYS_E, ['p', 'p', 'p', 'p'], 21, 'upper-e'), upperFace(S0, BAYS, ['o', 'o', 'o', 's', 's'], 5, 'upper-s')]
type Upper = ReturnType<typeof upperFace>
// Pilares que a frente do segundo andar tem de fato: os dos cantos e os dos dois vãos fechados.
const POSTS2 = BAYS.filter((_, i) => i === 0 || i > 2)

function UpperWall({ g, s }: { g: Upper; s: Season }) {
  const gold = PALETTE.gold[s]
  const light = PALETTE.goldLight[s]
  const dim = PALETTE.goldShade[s]
  return (
    <g>
      <path d={g.kokabe} fill="none" stroke={dim} strokeWidth={0.35} />
      <path d={g.boards} fill="none" stroke={dim} strokeWidth={0.3} opacity={0.7} />
      <path d={g.boardJoints} stroke={dim} strokeWidth={0.2} opacity={0.45} />
      <path d={g.leafFrames} fill="none" stroke={shade(gold, 0.82)} strokeWidth={1.1} />
      <path d={g.slatShade} stroke={dim} strokeWidth={0.3} />
      <path d={g.slats} stroke={light} strokeWidth={0.32} />
      <path d={g.meet} stroke={dim} strokeWidth={0.5} />
      <path d={g.pulls} fill={shade(dim, 0.6)} />
      <path d={g.beams} fill={gold} />
      <path d={g.beamLight} stroke={light} strokeWidth={0.4} />
      <path d={g.beamShade} stroke={dim} strokeWidth={0.5} />
      <path d={g.kibana} fill="none" stroke={dim} strokeWidth={0.35} />
      <path d={g.posts} fill={gold} />
      <path d={g.chamferLight} stroke={light} strokeWidth={0.6} />
      <path d={g.chamferShade} stroke={shade(dim, 0.72)} strokeWidth={0.9} />
      <path d={g.nails} fill={shade(dim, 0.85)} />
      <path d={g.wear} stroke={dim} strokeWidth={0.25} opacity={0.35} />
      <path d={g.drop} fill="#3E1C04" opacity={0.42} />
      <Recesses items={g.recess} s={s} name={g.name} tint="#3A2006" />
    </g>
  )
}

/*
 * Varanda funda (hiroen) do Chōon-dō: nos três vãos do oeste da frente o cômodo recua um vão. Ao fundo, na sombra do
 * beiral, a parede dourada com uma janela de grade (kōshi-mado) sobre almofada em cada ponta e quatro portas de correr
 * lisas no meio; à esquerda, a parede do oeste vista por dentro.
 */
const HIROEN_DEPTH = 38
const HIROEN_END = BAYS[3]
const HB = south(HIROEN_DEPTH)
const HIROEN_WINDOWS: Pt[] = [[L + 2, L + 19], [HIROEN_END - 19, HIROEN_END - 2]]
const HIROEN_DOORS = samples(4).map((t) => lerp(L + 21, HIROEN_END - 21, t))
const HIROEN = {
  opening: quad(S0, L + POST2 / 2, HIROEN_END - POST2 / 2, 321, 358.6),
  side: quad(east(L), 0, HIROEN_DEPTH, 321, 361),
  back: quad(HB, L, HIROEN_END, 321, 361),
  beams: quad(HB, L, HIROEN_END, 321, 323) + quad(HB, L, HIROEN_END, 326.4, 328.4) + [L + 20, HIROEN_END - 20].map((u) => quad(HB, u - 1, u + 1, 328.4, 361)).join(''),
  beamShade: hline(HB, L, HIROEN_END, 323.2) + hline(HB, L, HIROEN_END, 328.6),
  windows: HIROEN_WINDOWS.map(([a, b]) => quad(HB, a, b, 330, 348)).join(''),
  lattice: HIROEN_WINDOWS.map(([a, b]) => lattice(HB, a, b, 330, 348, 1.9)).join(''),
  panels: HIROEN_WINDOWS.map(([a, b]) => quad(HB, a, b, 349.6, 357.4)).join(''),
  doors: HIROEN_DOORS.slice(1).map((b, i) => quad(HB, HIROEN_DOORS[i] + 0.5, b - 0.5, 329.4, 357.6)).join(''),
  pulls: HIROEN_DOORS.slice(1).map((b, i) => rosette(HB, i % 2 ? HIROEN_DOORS[i] + 2.2 : b - 2.2, 344, 0.5)).join(''),
  // O sol vem da esquerda: a parede do oeste e o pilar de canto deixam um trecho do fundo sem luz direta.
  cast: draw(HB, ['M', [L, 321], 'L', [L + 30, 321], 'L', [L + 12, 361], 'L', [L, 361], 'Z']),
  corner: quad(HB, L, L + 2.4, 321, 361) + quad(HB, HIROEN_END - 4, HIROEN_END, 321, 361),
}

function Hiroen({ s }: { s: Season }) {
  const def = useDef()
  const gold = PALETTE.gold[s]
  const dim = PALETTE.goldShade[s]
  return (
    <g clipPath={def.url('kk-pav-hiroen')}>
      <clipPath id={def.id('kk-pav-hiroen')}><path d={HIROEN.opening} /></clipPath>
      <path d={HIROEN.back} fill={def.url('kk-pav-gold')} />
      <path d={HIROEN.windows} fill={shade(dim, 0.62)} />
      <path d={HIROEN.lattice} stroke={gold} strokeWidth={0.4} />
      <path d={HIROEN.windows + HIROEN.panels + HIROEN.doors} fill="none" stroke={shade(dim, 0.6)} strokeWidth={0.55} />
      <path d={HIROEN.pulls} fill={shade(dim, 0.6)} />
      <path d={HIROEN.beams} fill={gold} />
      <path d={HIROEN.beamShade} stroke={dim} strokeWidth={0.4} />
      <path d={HIROEN.side} fill={shade(gold, 0.82)} />
      <path d={HIROEN.side} fill="#3E1C04" opacity={0.5} />
      {/* O cômodo recuado fica à sombra do beiral, mais funda no alto e nos cantos. */}
      <path d={HIROEN.cast} fill="#3E1C04" opacity={0.3 + WALL_SHADE[s] * 0.3} />
      <path d={HIROEN.corner} fill="#3E1C04" opacity={0.4} />
      <path d={HIROEN.opening} fill="#5A2C06" opacity={0.66} />
      <path d={HIROEN.opening} fill={def.url('kk-pav-deep')} />
    </g>
  )
}

function UpperFloor({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={UPPER.map((g) => g.wall).join('')} fill={def.url('kk-pav-gold')} />
      <GoldSurface s={s} k={0} />
      <GoldMirror s={s} k={0} />
      <Hiroen s={s} />
      {/* A estrutura vem por cima do espelho: senão pilares, vigas e folhas se apagam no reflexo. */}
      <UpperWall g={UPPER[0]} s={s} />
      <path d={quad(E0, 0, DEEP, top2, 361)} fill={SHADE_TINT[s]} opacity={EAST_DIM[s]} />
      <UpperWall g={UPPER[1]} s={s} />
      {/* Os reflexos verticais do ouro, a luz do sol, a sombra do telhado grande (mais comprida no verão) e o lago. */}
      <path d={quad(S0, HIROEN_END, R, top2, 361)} fill={def.url('kk-pav-sheen2')} />
      <path d={quad(S0, HIROEN_END, R, 330, 361)} fill={def.url('kk-pav-sun-gold')} />
      <path d={quad(S0, L, R, top2, 331)} fill={def.url('kk-pav-deep')} opacity={0.85} />
      <path d={quad(S0, L, R, top2, 344)} fill={def.url('kk-pav-shadow')} opacity={HIGH_SUN[s]} />
      <path d={quad(E0, 0, DEEP, top2, 336)} fill={def.url('kk-pav-deep')} opacity={0.75} />
      <path d={caustics(S0, L + 2, R - 2, 338, 358, 24, 111)} fill="none" stroke={PALETTE.goldLight[s]} strokeWidth={0.4} opacity={CAUSTIC[s]} />
      <path d={caustics(E0, 2, DEEP - 2, 340, 358, 14, 113)} fill="none" stroke={PALETTE.goldLight[s]} strokeWidth={0.3} opacity={CAUSTIC[s] * 0.6} />
    </g>
  )
}

/*
 * Varanda do segundo andar, em balanço: a testa dourada do piso, as pontas das vigas que o sustentam e o guarda-corpo
 * dourado na face leste e na frente, com um pilarete curto no meio de cada tramo.
 */
const DECK2_S = south(-OUT2)
const DECK2_E = east(R + OUT2)
const RAIL2 = [346.4, 352.8, 359.2]
const RAIL2_S = south(1 - OUT2)
const RAILS2 = [railing(east(R + OUT2 - 1), 1 - OUT2, DEEP + OUT2 - 1, RAIL2, 19, [0.5]), railing(RAIL2_S, L - OUT2 + 1, R + OUT2 - 1, RAIL2, 19, [0.5])]
const JOISTS = [...samples(24).map((t) => DECK2_S(lerp(L - OUT2 + 2, R + OUT2 - 2, t), 0)), ...samples(8).map((t) => DECK2_E(lerp(0, DEEP + OUT2 - 2, t), 0))]

function Balcony({ s }: { s: Season }) {
  const gold = PALETTE.gold[s]
  const dim = PALETTE.goldShade[s]
  return (
    <g>
      <path d={JOISTS.map(([x, y]) => `M${num(x - 0.4)} ${num(y + 365.2)}l1.4 0l1.2 1.6l-1.6 0Z`).join('')} fill={SHADE_TINT[s]} opacity={0.35} />
      <path d={JOISTS.map(([x, y]) => `M${num(x - 0.7)} ${num(y + 363.6)}h1.4v1.6h-1.4Z`).join('')} fill={shade(dim, 0.8)} />
      <Railing r={RAILS2[0]} s={s} tone="gold" dim={0.66} />
      <path d={quad(DECK2_E, -OUT2, DEEP + OUT2, 360, LOW_DECK)} fill={shade(dim, 0.85)} />
      <Railing r={RAILS2[1]} s={s} tone="gold" dim={1} />
      <path d={quad(DECK2_S, L - OUT2, R + OUT2, 360, LOW_DECK)} fill={gold} />
      <path d={hline(DECK2_S, L - OUT2, R + OUT2, 360.3)} stroke={PALETTE.goldLight[s]} strokeWidth={0.45} />
      <path d={hline(DECK2_S, L - OUT2, R + OUT2, LOW_DECK - 0.2)} stroke={dim} strokeWidth={0.4} />
      <path d={hline(DECK2_S, L - OUT2, R + OUT2, LOW_DECK + 0.4) + hline(DECK2_E, -OUT2, DEEP + OUT2, LOW_DECK + 0.4)} stroke="#1A0E04" strokeWidth={0.8} opacity={0.55} />
      <path d={caustics(DECK2_S, L - OUT2 + 2, R + OUT2 - 2, 361, 363, 14, 115)} fill="none" stroke={PALETTE.goldLight[s]} strokeWidth={0.3} opacity={CAUSTIC[s]} />
      <g opacity={on(s, 3)}>
        <path d={snowBand(samples(20).map((t) => DECK2_E(lerp(-OUT2, DEEP + OUT2, t), 360)), 0.3, 0.9, 117)} fill={SNOW_SHADE} />
        <path d={snowBand(samples(40).map((t) => DECK2_S(lerp(L - OUT2, R + OUT2, t), 360)), 0.4, 1, 119)} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Telhado grande, por baixo: o forro escuro que se acende de ouro junto das paredes, os caibros (taruki) em duas
 * fiadas com a peça que as separa, as mãos-francesas (funa-hijiki) no alto de cada pilar com a terça, e as vigas de
 * canto (sumigi) que sobem até as pontas, com as capas de metal.
 */
const E2 = eave(L - EAVE2, R + EAVE2, -EAVE2, DEEP + EAVE2, eave2, eave2 - eave2Tip)
const E2_LAYERS = [2.8, 4.2, 8.2]
const E2_TOP = { front: up(E2.front, 8.2), east: up(E2.east, 8.2) }
const E2_SOFFIT = shape([...E2.front, ...E2.east.slice(1), P(R, DEEP, top2), P(R, 0, top2), P(L, 0, top2)])
// Na frente os caibros vêm quase na direção de quem olha: o pé de cada um fica só um pouco para o lado da ponta.
const rafterFoot = (a: number) => P(lerp(L - EAVE2, R + EAVE2, a) - EAVE2 * DX * 0.6, 0, top2)
const E2_RAFTERS = samples(150).map((a) => line([along(E2.front, a), rafterFoot(a)])).join('') +
  samples(60).map((a) => line([along(E2.east, a), P(R, lerp(-EAVE2, DEEP + EAVE2, a), top2)])).join('')
const E2_KIOI = line(samples(40).map((a) => mix(along(E2.front, a), rafterFoot(a), 0.42))) +
  line(samples(24).map((a) => mix(along(E2.east, a), P(R, lerp(-EAVE2, DEEP + EAVE2, a), top2), 0.42)))
const E2_CORNERS = [[P(L, 0, top2), E2.front[0]], [P(R, 0, top2), E2.front[40]], [P(R, DEEP, top2), E2.east[24]]]
// Mão-francesa de cada pilar: o bloco sobre o pilar, o braço em forma de barco e os blocos pequenos nas pontas.
const bracket = (f: Face, u: number, y: number) => ({
  block: quad(f, u - 2, u + 2, y - 2, y),
  arm: draw(f, ['M', [u - 6.5, y - 3.6], 'L', [u + 6.5, y - 3.6], 'L', [u + 6.5, y - 2.8], 'C', [u + 5, y - 1.7], [u + 3.2, y - 1.5], [u + 2, y - 1.5], 'L', [u - 2, y - 1.5], 'C', [u - 3.2, y - 1.5], [u - 5, y - 1.7], [u - 6.5, y - 2.8], 'Z']),
  caps: [-5.4, 0, 5.4].map((k) => quad(f, u + k - 1, u + k + 1, y - 4.8, y - 3.6)).join(''),
})
// As da frente saem BRACKET_OUT px da parede: a face de trás, rente à parede, aparece como a espessura escura à direita.
const BRACKET_OUT = 2.6
const BRACKETS = [...BAYS_E.map((d) => bracket(E0, d, top2)), ...POSTS2.map((u) => bracket(south(-BRACKET_OUT), u, top2))]
const BRACKET_BACKS = POSTS2.map((u) => bracket(S0, u, top2))
const solid = (b: ReturnType<typeof bracket>) => b.arm + b.block + b.caps
const PURLIN = quad(E0, -6, DEEP + 6, top2 - 6, top2 - 4.8) + quad(S0, L - 6, R + 6, top2 - 6, top2 - 4.8)
const E2_EDGES = [edge(E2.east, E2_LAYERS, 1.8, 121), edge(E2.front, E2_LAYERS, 2.4, 123)]

function GreatEaves({ s }: { s: Season }) {
  const def = useDef()
  const wood = WOOD[s]
  const gold = PALETTE.gold[s]
  const dim = PALETTE.goldShade[s]
  return (
    <g>
      <path d={E2_SOFFIT} fill={def.url('kk-pav-soffit')} />
      <SnowGlow d={E2_SOFFIT} s={s} />
      <g clipPath={def.url('kk-pav-r2-soffit')}>
        <path d={E2_RAFTERS} stroke={shade(gold, 0.74)} strokeWidth={0.55} />
        <path d={E2_RAFTERS} stroke={shade(dim, 0.4)} strokeWidth={0.25} transform="translate(0.45 0)" />
        <path d={E2_KIOI} fill="none" stroke={shade(dim, 0.6)} strokeWidth={0.9} />
        <path d={caustics(S0, L - EAVE2 + 2, R + EAVE2 - 2, top2 - 10, top2 - 1, 30, 125)} fill="none" stroke={PALETTE.goldLight[s]} strokeWidth={0.3} opacity={CAUSTIC[s] * 0.8} />
      </g>
      <path d={E2_CORNERS.map(([a, b]) => capsule(a, b, 1.3, 0.8)).join('')} fill={shade(wood, 0.55)} />
      <path d={E2_CORNERS.map(([a, b]) => capsule(mix(a, b, 0.9), b, 0.8, 0.75)).join('')} fill={gold} />
      <path d={E2_CORNERS.map(([a, b]) => line([mix(a, b, 0.88), b])).join('')} stroke={PALETTE.goldLight[s]} strokeWidth={0.35} />
      <CornerPlates tips={E2_CORNERS.map(([, b]) => b)} k={1.2} s={s} />
      <path d={PURLIN} fill={shade(dim, 0.7)} />
      {/* A sombra de cada mão-francesa na terça e no alto da parede, e a espessura dela. */}
      <path d={POSTS2.map((u) => solid(bracket(onWall(S0, BRACKET_OUT, s), u, top2))).join('')} fill={SHADE_TINT[s]} opacity={WALL_SHADE[s] * 0.8} />
      <path d={BRACKET_BACKS.map(solid).join('')} fill={shade(dim, 0.55)} />
      <path d={BRACKETS.map((b) => b.arm).join('')} fill={shade(gold, 0.72)} />
      <path d={BRACKETS.map((b) => b.block + b.caps).join('')} fill={shade(gold, 0.82)} />
      <path d={BRACKETS.map((b) => b.arm).join('')} fill="none" stroke={shade(dim, 0.55)} strokeWidth={0.25} />
      <path d={quad(E0, -6, DEEP + 6, top2 - 6, top2)} fill={SHADE_TINT[s]} opacity={EAST_DIM[s]} />
    </g>
  )
}

/*
 * Telhado grande, por cima: a espessura do beiral em camadas, as duas águas visíveis (frente acesa, leste na sombra)
 * subindo côncavas até o pé do terceiro andar, as fiadas de kokera, as espigas cobertas, o musgo nos cantos, as folhas
 * de bordo no outono e, no inverno, o manto de neve com o beiço macio sobre a borda e os pingentes.
 */
const BASE3 = floor3 + 5
// Plataforma do terceiro andar, onde as águas terminam: em x e em profundidade.
const PX: Pt = [X3[0] - OUT3, X3[1] + OUT3]
const PD: Pt = [D3[0] - OUT3, D3[1] + OUT3]
const R2 = [
  slope(E2_TOP.east, (a) => P(PX[1], lerp(PD[0], PD[1], a), BASE3), 1.25),
  slope(E2_TOP.front, (a) => P(lerp(PX[0], PX[1], a), PD[0], BASE3), 1.25),
]
const R2_SHINGLES = [shingles(R2[0], 10, 36, 131), shingles(R2[1], 11, 110, 133)]

function GreatRoof({ s }: { s: Season }) {
  const def = useDef()
  const roof = PALETTE.roof[s]
  return (
    <g>
      <EaveEdge e={E2_EDGES[0]} s={s} dim={0.62} gilt />
      <EaveEdge e={E2_EDGES[1]} s={s} dim={1} gilt />
      <path d={outline(R2[0])} fill={def.url('kk-pav-roof-east')} />
      <ShingleLines g={R2_SHINGLES[0]} s={s} dim={0.7} />
      <path d={outline(R2[1])} fill={def.url('kk-pav-roof')} />
      <ShingleLines g={R2_SHINGLES[1]} s={s} dim={1} />
      {R2.map((S, k) => (
        <g key={k} clipPath={def.url(`kk-pav-r2-${k}`)}>
          <path d={mossTufts(S, 26, 135 + k * 40)} fill={MOSS[s]} opacity={MOSSY[s] * (k ? 1 : 0.7)} />
          <path d={mossTufts(S, 14, 137 + k * 40)} fill={shade(MOSS[s], 1.3)} opacity={MOSSY[s] * 0.6} />
          <path d={fallen(S, 10 - k * 5, 139 + k * 40)} fill={MAPLE_LEAF[s]} opacity={on(s, 2)} />
        </g>
      ))}
      <Weathering s={s} k={0} />
      <Patches d={R2_PATCHES} s={s} />
      {/* Espigas: a cobertura escura com a aresta clara. */}
      <path d={hip(R2[1], 0) + hip(R2[1], 1) + hip(R2[0], 1)} fill="none" stroke={shade(roof, 0.5)} strokeWidth={1.8} strokeLinecap="round" />
      <path d={hip(R2[1], 0) + hip(R2[1], 1) + hip(R2[0], 1)} fill="none" stroke={shade(roof, 1.7)} strokeWidth={0.4} transform="translate(0.2 -0.6)" />
      <path d={R2_RIDGE_JOINTS} fill="none" stroke={shade(roof, 0.35)} strokeWidth={0.7} />
      <HipEnds ends={R2_HIP_ENDS} k={1.2} s={s} />
      {/* O terceiro andar faz sombra no telhado grande, para o lado oposto ao sol da tarde. */}
      <path d={R2_TOP_SHADOW} fill={SHADE_TINT[s]} opacity={CAST[s] * 1.4} />
      <path d={R2_TOP_SHADOW_SOFT} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.7} />
      <path d={line([P(PX[0], PD[0], BASE3), P(PX[1], PD[0], BASE3), P(PX[1], PD[1], BASE3)])} fill="none" stroke={shade(roof, 0.45)} strokeWidth={1.2} />
      {/* O céu refletido no alto das águas e o brilho nas tábuas de baixo, que estão mais deitadas. */}
      <path d={outline(R2[1])} fill={def.url('kk-pav-sky')} />
      <path d={line(samples(40).map((a) => R2[1](a, 0.1)))} fill="none" stroke={PALETTE.light[s]} strokeWidth={1.2} opacity={GLINT[s] * 0.25} />
      <g opacity={on(s, 3)}>
        <path d={snowCap(R2[0], 2.2, 141)} fill={SNOW_SHADE} />
        <path d={snowCap(R2[1], 2.8, 143)} fill={def.url('kk-pav-snow')} />
        <path d={[0.35, 0.65].map((t) => course(R2[1], t)).join('')} fill="none" stroke={SNOW_SHADE} strokeWidth={0.5} opacity={0.5} />
        <path d={line(samples(40).map((a) => add(R2[1](a, 0), [0, 2.4])))} fill="none" stroke={SNOW_SHADE} strokeWidth={0.7} />
        <path d={hip(R2[1], 0) + hip(R2[1], 1) + hip(R2[0], 1)} fill="none" stroke={SNOW} strokeWidth={1.6} strokeLinecap="round" transform="translate(0 -0.8)" />
        <path d={icicles(up(E2.front, 4.2), 60, 4.5, 145) + icicles(up(E2.east, 4.2), 20, 3, 147)} fill={SNOW} opacity={0.85} />
      </g>
    </g>
  )
}

/*
 * Terceiro andar (Kukkyō-chō), numa face: ouro por dentro e por fora, de parede lisa. Em cima a viga com as pontas
 * entalhadas (kibana) que passam dos cantos e, logo abaixo, a nageshi. No vão do meio a porta de almofadas (sankarado)
 * que toma o vão inteiro: duas folhas, cada uma com um montante no meio, a treliça fina sobre papel no alto e almofadas
 * lisas embaixo, presa nos quatro blocos de gonzo (waraza). Nos vãos das pontas as janelas em sino (katōmado), estreitas
 * e baixas, de arco redondo que fecha em ponta, com a grade dourada sobre o papel branco.
 */
const POST3 = 2.8
const NAGESHI3 = top3 + 5.8
const SILL3 = floor3 - 2.2
const WINDOW3 = { w: 12.6, h: 19 }
// Katōmado do Kinkaku: ombreiras quase a prumo, um pouco abertas embaixo, e o arco redondo que fecha em ponta.
const katomado = (c: number, yb: number, w: number, h: number): (string | Pt)[] => {
  const x = w / 2
  return [
    'M', [c - x * 1.07, yb], 'L', [c - x, yb - h * 0.5],
    'C', [c - x, yb - h * 0.86], [c - x * 0.42, yb - h * 0.9], [c, yb - h],
    'C', [c + x * 0.42, yb - h * 0.9], [c + x, yb - h * 0.86], [c + x, yb - h * 0.5],
    'L', [c + x * 1.07, yb], 'Z',
  ]
}
// Almofadas de cada folha da porta, do alto para baixo, em px abaixo do topo dela: a primeira é a treliça.
const DOOR_ROWS: Pt[] = [[0.7, 8.2], [9, 10.8], [11.6, 18.6], [19.4, 21.2], [22, 25.3]]
function topFace(f: Face, bays: number[], seed: number, name: string) {
  const first = bays[0]
  const last = bays[3]
  const [w0, door, w1] = inner(bays, POST3)
  const c = (door[0] + door[1]) / 2
  const hw = (door[1] - door[0]) / 2 - 1.3
  const y0 = NAGESHI3 + 1.6
  const leaves: Pt[] = [[c - hw, c], [c, c + hw]]
  const panes = leaves.flatMap(([a, b]) => DOOR_ROWS.flatMap(([r0, r1], row) =>
    [[a + 0.8, (a + b) / 2 - 0.35], [(a + b) / 2 + 0.35, b - 0.8]].map(([u0, u1]) => ({ u0, u1, y0: y0 + r0, y1: y0 + r1, row }))))
  const plain = panes.filter((p) => p.row > 0)
  const grilles = panes.filter((p) => p.row === 0)
  const centers = [w0, w1].map(([a, b]) => (a + b) / 2)
  const { w, h } = WINDOW3
  // O contorno da janela encolhido dw por dh, com a base dy acima do peitoril.
  const arch = (dw: number, dh: number, dy = 0) => centers.map((u) => draw(f, katomado(u, SILL3 - dy, w - dw, h - dh))).join('')
  const half = (w - 3) / 2
  return {
    wall: quad(f, first, last, top3, floor3),
    beams: [quad(f, first - 3, last + 3, top3, top3 + 2.4), quad(f, first, last, NAGESHI3, NAGESHI3 + 1.5), quad(f, first, last, SILL3, floor3)].join(''),
    beamLight: [hline(f, first - 3, last + 3, top3 + 0.4), hline(f, first, last, NAGESHI3 + 0.3), hline(f, first, last, SILL3 + 0.3)].join(''),
    beamShade: [hline(f, first - 3, last + 3, top3 + 2.6), hline(f, first, last, NAGESHI3 + 1.7)].join(''),
    drop: quad(f, first, last, top3 + 2.4, top3 + 3.8) + quad(f, first, last, NAGESHI3 + 1.5, NAGESHI3 + 2.6),
    kibana: [first - 3, last + 3].map((u, k) => {
      const s = k ? -1 : 1
      return draw(f, ['M', [u + s * 0.2, top3 + 1.6], 'Q', [u + s * 1.4, top3 + 3.4], [u + s * 2.6, top3 + 2.2], 'Q', [u + s * 1.6, top3 + 1.4], [u + s * 1.2, top3 + 2.4]])
    }).join(''),
    posts: bays.map((u) => quad(f, u - POST3 / 2, u + POST3 / 2, top3, floor3)).join(''),
    postLight: bays.map((u) => vline(f, u - POST3 / 2 + 0.45, top3 + 2.6, floor3)).join(''),
    postShade: bays.map((u) => vline(f, u + POST3 / 2 - 0.4, top3 + 2.6, floor3)).join(''),
    windowOuter: arch(0, 0),
    windowFrame: arch(1.4, 0.8),
    window: arch(3, 1.7, 0.5),
    windowSill: centers.map((u) => quad(f, u - w / 2 - 1.2, u + w / 2 + 1.2, SILL3 - 0.6, SILL3 + 0.3)).join(''),
    // Grade: os montantes sobem até o arco e as travessas ficam abaixo de onde ele nasce.
    windowBars: centers.map((u) => [-0.6, -0.2, 0.2, 0.6].map((t) => vline(f, u + t * half, SILL3 - 0.5, SILL3 - 0.5 - (h - 1.7) * (0.5 + 0.44 * Math.sqrt(1 - t * t)))).join('') +
      [0.18, 0.36, 0.54].map((k) => hline(f, u - half, u + half, SILL3 - 0.5 - (h - 1.7) * k)).join('')).join(''),
    doorFrame: quad(f, c - hw - 0.7, c + hw + 0.7, y0 - 0.5, SILL3),
    waraza: [c - hw - 0.9, c + hw + 0.9].flatMap((u) => [y0 + 0.4, SILL3 - 1.2].map((y) => quad(f, u - 0.9, u + 0.9, y - 0.8, y + 0.8))).join(''),
    leaves: leaves.map(([a, b]) => quad(f, a + 0.25, b - 0.25, y0, SILL3)).join(''),
    grilles: grilles.map((p) => quad(f, p.u0, p.u1, p.y0, p.y1)).join(''),
    grilleBars: grilles.map((p) => lattice(f, p.u0, p.u1, p.y0, p.y1, 1.15)).join(''),
    paneLight: plain.map((p) => draw(f, ['M', [p.u0, p.y1], 'L', [p.u0, p.y0], 'L', [p.u1, p.y0]])).join(''),
    paneShade: plain.map((p) => draw(f, ['M', [p.u1, p.y0], 'L', [p.u1, p.y1], 'L', [p.u0, p.y1]])).join(''),
    meet: vline(f, c, y0, SILL3),
    pulls: rosette(f, c - 1.2, y0 + 15, 0.5) + rosette(f, c + 1.2, y0 + 15, 0.5),
    name,
    recess: [
      { d: arch(3, 1.7, 0.5), depth: 1.9 },
      { d: quad(f, c - hw, c + hw, y0, SILL3), depth: 1.7 },
    ],
    wear: each(8, (i) => {
      const u = lerp(first + 2, last - 4, noise(seed + i))
      const y = lerp(NAGESHI3 + 3, SILL3 - 6, noise(seed + i * 3))
      return vline(f, u, y, y + 2 + noise(seed + i * 5) * 4)
    }),
  }
}
const F3 = south(D3[0])
const F3E = east(X3[1])
const BAYS3 = samples(3).map((t) => lerp(X3[0], X3[1], t))
const BAYS3_E = samples(3).map((t) => lerp(D3[0], D3[1], t))
const TOP = [topFace(F3E, BAYS3_E, 151, 'top-e'), topFace(F3, BAYS3, 153, 'top-s')]
type Top = ReturnType<typeof topFace>
/*
 * Plataforma do terceiro andar, bem mais larga que o corpo: a tábua do piso, a testa com os conjuntos de blocos
 * (koshigumi) e o guarda-corpo de estilo zen, alto, sem pilaretes, com os pilares de canto que passam do corrimão e
 * terminam no lótus invertido (gyakuren).
 */
const PLAT_S = south(PD[0])
const PLAT_E = east(PX[1])
const PLATFORM3 = [quad(PLAT_E, PD[0], PD[1], floor3, BASE3), quad(PLAT_S, PX[0], PX[1], floor3, BASE3)]
const koshigumi = (f: Face, u: number) => quad(f, u - 2.2, u + 2.2, floor3 + 2, floor3 + 2.8) + quad(f, u - 0.8, u + 0.8, floor3 + 2.8, floor3 + 4) +
  [-1.7, 0, 1.7].map((k) => quad(f, u + k - 0.5, u + k + 0.5, floor3 + 1.2, floor3 + 2)).join('')
const KOSHIGUMI = [samples(6).map((t) => koshigumi(PLAT_E, lerp(PD[0] + 8, PD[1] - 8, t))).join(''), samples(8).map((t) => koshigumi(PLAT_S, lerp(PX[0] + 6, PX[1] - 6, t))).join('')]
const RAIL3 = [floor3 - 11.4, floor3 - 6, floor3 - 1.2]
const RAIL3_S = south(PD[0] + 1)
const RAIL3_E = east(PX[1] - 1)
const RAILS3 = [railing(RAIL3_E, PD[0] + 1, PD[1] - 1, RAIL3, 12, []), railing(RAIL3_S, PX[0] + 1, PX[1] - 1, RAIL3, 12, [])]
const NEWEL_TOP = RAIL3[0] - 5.4
const newel = (f: Face, u: number) => draw(f, ['M', [u - 1, floor3], 'L', [u - 1, NEWEL_TOP + 2.4], 'L', [u - 1.4, NEWEL_TOP + 2], 'L', [u, NEWEL_TOP], 'L', [u + 1.4, NEWEL_TOP + 2], 'L', [u + 1, NEWEL_TOP + 2.4], 'L', [u + 1, floor3], 'Z'])
const NEWELS3 = [newel(RAIL3_E, PD[1] - 1), newel(RAIL3_S, PX[0] + 1) + newel(RAIL3_S, PX[1] - 1)]

function TopWall({ g, s }: { g: Top; s: Season }) {
  const gold = PALETTE.gold[s]
  const light = PALETTE.goldLight[s]
  const dim = PALETTE.goldShade[s]
  return (
    <g>
      <path d={g.windowOuter} fill={shade(gold, 1.04)} stroke={light} strokeWidth={0.3} />
      <path d={g.windowFrame} fill={shade(dim, 0.72)} />
      <path d={g.window} fill={SHOJI[s]} />
      <path d={g.windowBars} stroke={shade(dim, 0.7)} strokeWidth={0.45} transform="translate(0.3 0.2)" opacity={0.5} />
      <path d={g.windowBars} stroke={gold} strokeWidth={0.45} />
      <path d={g.windowSill} fill={gold} stroke={dim} strokeWidth={0.2} />
      <path d={g.doorFrame} fill={shade(gold, 0.78)} stroke={shade(dim, 0.7)} strokeWidth={0.35} />
      <path d={g.leaves} fill={shade(gold, 0.9)} />
      <path d={g.grilles} fill={SHOJI[s]} />
      <path d={g.grilleBars} stroke={shade(gold, 0.9)} strokeWidth={0.3} />
      <path d={g.grilles} fill="none" stroke={dim} strokeWidth={0.25} />
      <path d={g.paneLight} fill="none" stroke={shade(dim, 0.7)} strokeWidth={0.4} />
      <path d={g.paneShade} fill="none" stroke={light} strokeWidth={0.3} />
      <path d={g.meet} stroke={shade(dim, 0.6)} strokeWidth={0.4} />
      <path d={g.pulls} fill={shade(dim, 0.7)} />
      <path d={g.waraza} fill={gold} stroke={dim} strokeWidth={0.25} />
      <path d={g.beams} fill={gold} />
      <path d={g.beamLight} stroke={light} strokeWidth={0.35} />
      <path d={g.beamShade} stroke={dim} strokeWidth={0.45} />
      <path d={g.kibana} fill="none" stroke={dim} strokeWidth={0.35} />
      <path d={g.posts} fill={gold} />
      <path d={g.postLight} stroke={light} strokeWidth={0.5} />
      <path d={g.postShade} stroke={shade(dim, 0.72)} strokeWidth={0.8} />
      <path d={g.wear} stroke={dim} strokeWidth={0.22} opacity={0.35} />
      <path d={g.drop} fill="#3E1C04" opacity={0.42} />
      <Recesses items={g.recess} s={s} name={g.name} tint="#3A2006" />
    </g>
  )
}

// Terceiro andar inteiro: a plataforma sobre o telhado grande, as duas faces, o guarda-corpo e a luz.
function TopFloor({ s }: { s: Season }) {
  const def = useDef()
  const gold = PALETTE.gold[s]
  const light = PALETTE.goldLight[s]
  const dim = PALETTE.goldShade[s]
  const [x0, x1] = X3
  return (
    <g>
      <path d={PLATFORM3[0]} fill={shade(dim, 0.8)} />
      <path d={KOSHIGUMI[0]} fill={shade(dim, 0.55)} />
      <path d={PLATFORM3[1]} fill={gold} />
      <path d={KOSHIGUMI[1]} fill={shade(gold, 0.8)} stroke={dim} strokeWidth={0.15} />
      <path d={quad(PLAT_S, PX[0] - 0.6, PX[1] + 0.6, floor3, floor3 + 1.1)} fill={light} />
      <path d={hline(PLAT_S, PX[0], PX[1], floor3 + 1.2) + hline(PLAT_S, PX[0], PX[1], BASE3 - 0.3)} stroke={dim} strokeWidth={0.3} />
      <path d={quad(PLAT_S, PX[0], PX[1], floor3 + 1.1, floor3 + 2.6)} fill="#3E1C04" opacity={0.28} />
      <path d={TOP.map((g) => g.wall).join('')} fill={def.url('kk-pav-gold-top')} />
      <GoldSurface s={s} k={1} />
      <GoldMirror s={s} k={1} />
      <TopWall g={TOP[0]} s={s} />
      <path d={quad(F3E, D3[0], D3[1], top3, floor3)} fill={SHADE_TINT[s]} opacity={EAST_DIM[s]} />
      <TopWall g={TOP[1]} s={s} />
      <path d={quad(F3, x0, x1, top3, floor3)} fill={def.url('kk-pav-sheen3')} />
      <path d={quad(F3, x0, x1, top3 + 12, floor3)} fill={def.url('kk-pav-sun-gold')} />
      <path d={quad(F3, x0, x1, top3, top3 + 12)} fill={def.url('kk-pav-deep')} opacity={0.85} />
      <path d={quad(F3E, D3[0], D3[1], top3, top3 + 14)} fill={def.url('kk-pav-deep')} opacity={0.7} />
      <path d={quad(F3, x0, x1, top3, top3 + 18)} fill={def.url('kk-pav-shadow')} opacity={HIGH_SUN[s]} />
      <WallShadows s={s} k={1} />
      <Railing r={RAILS3[0]} s={s} tone="gold" dim={0.66} />
      <path d={NEWELS3[0]} fill={shade(gold, 0.66)} />
      <Railing r={RAILS3[1]} s={s} tone="gold" dim={1} />
      <path d={NEWELS3[1]} fill={gold} stroke={dim} strokeWidth={0.2} />
      <path d={snowBand(samples(16).map((t) => PLAT_S(lerp(PX[0], PX[1], t), floor3)), 0.3, 0.8, 155)} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Telhado piramidal (hōgyō), por baixo: no estilo zen os caibros se abrem em leque (ōgi-daruki) junto dos cantos; os
 * conjuntos de blocos e braços em dois degraus (tsumegumi) ficam sobre cada pilar e também no meio de cada vão; as vigas
 * de canto com as capas de metal. Sobre a porta do sul pende a tabuleta "Kukkyō-chō", preta de letras douradas,
 * inclinada para a frente.
 */
const E3 = eave(X3[0] - EAVE3, X3[1] + EAVE3, D3[0] - EAVE3, D3[1] + EAVE3, eave3, eave3 - eave3Tip)
const E3_LAYERS = [2.2, 3.4, 6.4]
const E3_TOP = { front: up(E3.front, 6.4), east: up(E3.east, 6.4) }
const E3_SOFFIT = shape([...E3.front, ...E3.east.slice(1), P(X3[1], D3[1], top3), P(X3[1], D3[0], top3), P(X3[0], D3[0], top3)])
const fan = (a: number) => clamp((a - 0.2) / 0.6)
const E3_RAFTERS = samples(80).map((a) => line([along(E3.front, a), P(lerp(X3[0], X3[1], fan(a)), D3[0], top3)])).join('') +
  samples(56).map((a) => line([along(E3.east, a), P(X3[1], lerp(D3[0], D3[1], fan(a)), top3)])).join('')
const E3_CORNERS = [[P(X3[0], D3[0], top3), E3.front[0]], [P(X3[1], D3[0], top3), E3.front[40]], [P(X3[1], D3[1], top3), E3.east[24]]]
const kumimono = (f: Face, u: number) => ({
  arms: quad(f, u - 3.2, u + 3.2, top3 - 2.5, top3 - 1.3) + quad(f, u - 4.7, u + 4.7, top3 - 4.7, top3 - 3.5),
  blocks: quad(f, u - 1.1, u + 1.1, top3 - 1.3, top3) + [-2.4, 0, 2.4].map((k) => quad(f, u + k - 0.75, u + k + 0.75, top3 - 3.5, top3 - 2.5)).join('') +
    [-3.9, 0, 3.9].map((k) => quad(f, u + k - 0.75, u + k + 0.75, top3 - 5.7, top3 - 4.7)).join(''),
  shade: hline(f, u - 3.2, u + 3.2, top3 - 1.25) + hline(f, u - 4.7, u + 4.7, top3 - 3.45),
})
const KUMIMONO = [...mids(BAYS3_E).map((d) => kumimono(F3E, d)), ...mids(BAYS3).map((u) => kumimono(F3, u))]
const E3_EDGES = [edge(E3.east, E3_LAYERS, 1.5, 161), edge(E3.front, E3_LAYERS, 2, 163)]
const PLAQUE_X = (X3[0] + X3[1]) / 2
const PLAQUE = {
  board: draw(F3, ['M', [PLAQUE_X - 2.9, top3 - 1.6], 'L', [PLAQUE_X + 2.9, top3 - 1.6], 'L', [PLAQUE_X + 2.5, top3 + 4.2], 'L', [PLAQUE_X - 2.5, top3 + 4.2], 'Z']),
  letters: [-1.45, 0, 1.45].map((k) => quad(F3, PLAQUE_X + k - 0.4, PLAQUE_X + k + 0.4, top3 - 0.2, top3 + 2.8)).join(''),
  // A tabuleta pende para a frente e faz sombra na parede, para a direita e para baixo.
  shadow: quad(F3, PLAQUE_X - 1.6, PLAQUE_X + 4.2, top3 + 1, top3 + 6),
}

function CrownEaves({ s }: { s: Season }) {
  const def = useDef()
  const wood = WOOD[s]
  const gold = PALETTE.gold[s]
  const dim = PALETTE.goldShade[s]
  return (
    <g>
      <path d={E3_SOFFIT} fill={def.url('kk-pav-soffit')} />
      <SnowGlow d={E3_SOFFIT} s={s} />
      <path d={E3_RAFTERS} stroke={shade(gold, 0.72)} strokeWidth={0.45} clipPath={def.url('kk-pav-r3-soffit')} />
      <path d={E3_RAFTERS} stroke={shade(dim, 0.4)} strokeWidth={0.2} transform="translate(0.35 0)" clipPath={def.url('kk-pav-r3-soffit')} />
      <path d={E3_CORNERS.map(([a, b]) => capsule(a, b, 1, 0.65)).join('')} fill={shade(wood, 0.55)} />
      <path d={E3_CORNERS.map(([a, b]) => capsule(mix(a, b, 0.88), b, 0.65, 0.6)).join('')} fill={gold} />
      <CornerPlates tips={E3_CORNERS.map(([, b]) => b)} k={0.9} s={s} />
      <path d={mids(BAYS3).map((u) => kumimono(onWall(F3, 2.4, s), u)).map((k) => k.arms + k.blocks).join('')} fill={SHADE_TINT[s]} opacity={WALL_SHADE[s]} />
      <path d={KUMIMONO.map((k) => k.arms).join('')} fill={shade(gold, 0.74)} />
      <path d={KUMIMONO.map((k) => k.blocks).join('')} fill={shade(gold, 0.92)} />
      <path d={KUMIMONO.map((k) => k.shade).join('')} stroke={shade(dim, 0.5)} strokeWidth={0.25} />
      <path d={quad(F3E, D3[0] - 5, D3[1] + 5, top3 - 6, top3)} fill={SHADE_TINT[s]} opacity={EAST_DIM[s]} />
      <path d={PLAQUE.shadow} fill="#3E1C04" opacity={0.35} />
      <path d={PLAQUE.board} fill="#1C1612" stroke={gold} strokeWidth={0.45} strokeLinejoin="round" />
      <path d={PLAQUE.letters} fill={gold} />
    </g>
  )
}

/*
 * Telhado piramidal por cima: as duas águas visíveis, côncavas, com as fiadas que se apertam e as juntas que convergem
 * para o ápice, as espigas, o musgo e a neve que cobre tudo no inverno.
 */
const APEX = P((X3[0] + X3[1]) / 2, (D3[0] + D3[1]) / 2, 206)
const R3 = [slope(E3_TOP.east, () => APEX, 1.5), slope(E3_TOP.front, () => APEX, 1.5)]
const R3_SHINGLES = [shingles(R3[0], 15, 28, 171, 0.8), shingles(R3[1], 16, 84, 173, 0.8)]

function Crown({ s }: { s: Season }) {
  const def = useDef()
  const roof = PALETTE.roof[s]
  return (
    <g>
      <EaveEdge e={E3_EDGES[0]} s={s} dim={0.62} gilt />
      <EaveEdge e={E3_EDGES[1]} s={s} dim={1} gilt />
      <path d={outline(R3[0])} fill={def.url('kk-pav-roof-east')} />
      <ShingleLines g={R3_SHINGLES[0]} s={s} dim={0.7} />
      <path d={outline(R3[1])} fill={def.url('kk-pav-roof')} />
      <ShingleLines g={R3_SHINGLES[1]} s={s} dim={1} />
      {R3.map((S, k) => (
        <g key={k} clipPath={def.url(`kk-pav-r3-${k}`)}>
          <path d={mossTufts(S, 14, 175 + k * 30)} fill={MOSS[s]} opacity={MOSSY[s] * (k ? 0.9 : 0.6)} />
          <path d={fallen(S, 6 - k * 3, 177 + k * 30)} fill={MAPLE_LEAF[s]} opacity={on(s, 2)} />
        </g>
      ))}
      <Weathering s={s} k={1} />
      <Patches d={R3_PATCHES} s={s} />
      <path d={hip(R3[1], 0) + hip(R3[1], 1) + hip(R3[0], 1)} fill="none" stroke={shade(roof, 0.5)} strokeWidth={1.5} strokeLinecap="round" />
      <path d={hip(R3[1], 0) + hip(R3[1], 1) + hip(R3[0], 1)} fill="none" stroke={shade(roof, 1.7)} strokeWidth={0.35} transform="translate(0.2 -0.5)" />
      <path d={R3_RIDGE_JOINTS} fill="none" stroke={shade(roof, 0.35)} strokeWidth={0.6} />
      <path d={outline(R3[1])} fill={def.url('kk-pav-sky')} />
      <path d={line(samples(30).map((a) => R3[1](a, 0.08)))} fill="none" stroke={PALETTE.light[s]} strokeWidth={1} opacity={GLINT[s] * 0.25} />
      <HipEnds ends={R3_HIP_ENDS} k={0.9} s={s} />
      <g opacity={on(s, 3)}>
        <path d={snowCap(R3[0], 1.8, 181)} fill={SNOW_SHADE} />
        <path d={snowCap(R3[1], 2.4, 183)} fill={def.url('kk-pav-snow')} />
        <path d={[0.3, 0.55].map((t) => course(R3[1], t)).join('')} fill="none" stroke={SNOW_SHADE} strokeWidth={0.45} opacity={0.5} />
        <path d={line(samples(30).map((a) => add(R3[1](a, 0), [0, 2])))} fill="none" stroke={SNOW_SHADE} strokeWidth={0.6} />
        <path d={hip(R3[1], 0) + hip(R3[1], 1) + hip(R3[0], 1)} fill="none" stroke={SNOW} strokeWidth={1.3} strokeLinecap="round" transform="translate(0 -0.7)" />
        <path d={icicles(up(E3.front, 3.4), 30, 3, 185)} fill={SNOW} opacity={0.85} />
      </g>
    </g>
  )
}

/*
 * Remate do ápice e a fênix (hōō) de bronze dourado: a caixa (roban), a tigela virada (fukubachi) e o lótus, e sobre
 * ele a ave de perfil virada para oeste, com as asas erguidas e abertas, a crista, a barbela e a cauda longa de plumas
 * que se enrolam nas pontas.
 */
const [AX, AY] = APEX
const FOOT: Pt = [AX + 0.4, AY - 7.2]
const PHOENIX_K = (FOOT[1] - phoenixTop) / 22.8
const ROBAN = {
  front: `M${num(AX - 3.4)} ${num(AY + 0.6)}H${num(AX + 2.6)}V${num(AY - 2.6)}H${num(AX - 3.4)}Z`,
  side: `M${num(AX + 2.6)} ${num(AY + 0.6)}L${num(AX + 4.2)} ${num(AY - 0.2)}V${num(AY - 3.4)}L${num(AX + 2.6)} ${num(AY - 2.6)}Z`,
  top: `M${num(AX - 3.4)} ${num(AY - 2.6)}H${num(AX + 2.6)}L${num(AX + 4.2)} ${num(AY - 3.4)}H${num(AX - 1.8)}Z`,
  bowl: `M${num(AX - 2.4)} ${num(AY - 3.2)}Q${num(AX - 2.4)} ${num(AY - 5.8)} ${num(AX + 0.4)} ${num(AY - 5.8)}Q${num(AX + 3.2)} ${num(AY - 5.8)} ${num(AX + 3.2)} ${num(AY - 3.2)}Z`,
  lotus: each(5, (i) => {
    const x = AX - 1.6 + i * 1
    return `M${num(x)} ${num(AY - 5.6)}Q${num(x - 0.5)} ${num(AY - 7)} ${num(x + 0.4)} ${num(AY - 7.4)}Q${num(x + 1)} ${num(AY - 6.6)} ${num(x + 0.8)} ${num(AY - 5.6)}Z`
  }),
}
const PHOENIX = {
  farWing: 'M-1 -9.8C-2.2 -12.4 -3.4 -15.6 -4.2 -18.8C-4.6 -20.4 -4.4 -21.8 -3.8 -22.6L-3.2 -20.8L-2.6 -22.4L-2 -20.2L-1.2 -21.4L-1 -19L0 -19.8L0 -17.2L1 -17.6C0.8 -15 1.2 -12.4 2 -10.6Z',
  farFeathers: 'M-1.6 -11.6L-3.6 -21.4M-0.8 -11.2L-2 -20.4M0 -11L-0.6 -19.2M0.8 -10.8L0.4 -17.6',
  tail: [
    'M5.2 -7.4C8.4 -8 11 -10 12.6 -13.2C13.6 -15.2 15.6 -16 16.8 -15C17.6 -14.2 17.2 -12.8 16.2 -13',
    'M5.4 -6.6C9 -6.4 12.4 -7.6 14.6 -10C15.8 -11.2 17.6 -11.2 18.2 -10C18.6 -9 17.8 -8.2 17 -8.6',
    'M5 -6C8.6 -4.6 12.2 -4.8 14.8 -6.4C16.2 -7.2 17.8 -6.6 17.8 -5.4C17.8 -4.4 16.8 -4 16.2 -4.6',
  ],
  tailFine: 'M5.6 -7C8 -7.6 10 -9 11.4 -11M5.6 -6.2C8.4 -6 10.8 -6.8 12.6 -8.2M5.4 -5.6C8 -4.8 10.4 -4.8 12.4 -5.6',
  // Plumas finas entre as grandes, que se abrem em leque atrás.
  plumes: 'M5.2 -6.8C8.6 -7.4 11.8 -9 13.8 -11.8C14.4 -12.6 15.2 -12.8 15.6 -12.2M5.2 -6.2C8.8 -5.6 12.2 -6.2 14.6 -8C15.4 -8.6 16.2 -8.4 16.2 -7.6M5 -5.8C8 -3.6 11 -3 13.4 -3.6',
  scales: 'M-2 -10.6q.6 .4 1.2 0M-1.4 -9.2q.6 .4 1.2 0M0.4 -10.4q.6 .4 1.2 0M0.8 -8.8q.6 .4 1.2 0M2.2 -9.6q.6 .4 1.2 0M3.2 -8.2q.6 .4 1.2 0',
  secondaries: 'M1 -10.4C2.6 -12.8 4.6 -15.4 7 -17.6L8.8 -14.2C6.8 -12.8 5.2 -11 4.2 -9Z',
  thighs: 'M-0.8 -6.4Q-0.4 -5.4 -0.6 -4.6M1.2 -6.2Q1.6 -5.2 1.4 -4.4',
  eyeRing: 'M-5.3 -16.4A0.45 0.45 0 1 1 -4.5 -16.4',
  eyes: [[16.4, -14], [17.6, -9.6], [17, -5.2]] as Pt[],
  body: 'M-3.2 -9.6C-3 -11.8 -1 -12.6 1 -12C3.4 -11.2 5.4 -9.2 6 -7.2C4.8 -6.2 2.4 -5.6 0.2 -5.9C-1.8 -6.2 -3.2 -7.6 -3.2 -9.6Z',
  breast: 'M-2.6 -9.8C-2.4 -8.4 -1.4 -7.2 0 -6.8M-1.6 -11C-1.2 -10 -0.4 -9.2 0.6 -8.8',
  legs: 'M-0.4 -6.1L-0.8 -0.2M1.6 -6L2 -0.2M-2 0H0.4M1 0H3.2',
  neck: 'M-1.8 -11.2C-2.8 -12.6 -3.2 -14.2 -4 -15.6',
  beak: 'M-5.5 -16.6L-7.7 -16.1L-5.5 -15.6Z',
  crest: 'M-4.6 -17.2C-4.4 -19 -3.2 -19.8 -2 -19.4M-4.1 -17.1C-3 -18.1 -1.6 -18.3 -0.6 -17.6M-3.8 -16.6C-2.6 -17 -1.4 -16.8 -0.8 -16',
  wattle: 'M-5.2 -15.4C-5.6 -14.6 -5.3 -13.8 -4.7 -13.6',
  nearWing: 'M0.6 -9.6C2 -12.6 4.2 -16.4 7.2 -19.8C8.6 -21.4 10 -22.4 11 -22.6L10.2 -21.2L11.8 -21.6L10.8 -19.8L12.4 -19.8L11 -18.2L12.6 -17.8L10.8 -16.6L12 -15.8L9.8 -15.2L10.6 -14L8.4 -13.8C6.4 -12.6 4.6 -10.8 3.6 -8.6Z',
  nearFeathers: 'M2.4 -10.4L10.4 -20.6M3.2 -9.8L11 -18.4M4 -9.2L10.8 -16M4.4 -8.8L9.4 -14.4',
  coverts: 'M1.6 -11.4Q3 -11.8 3.8 -10.4M2.6 -13Q4 -13.4 4.8 -12M3.8 -14.6Q5.2 -15 6 -13.6',
  snow: 'M7.2 -19.8C8.6 -21.4 10 -22.4 11 -22.6C10.6 -21.4 9 -20.6 7.8 -19.2ZM-1 -12C1 -12.8 3.4 -11.6 5 -9.6C3 -10.6 1 -11.4 -1 -11.4ZM-4.2 -18.8C-4.6 -20.4 -4.4 -21.8 -3.8 -22.6C-3.4 -21.6 -3.4 -20.2 -3.6 -18.8Z',
}

function Phoenix({ s }: { s: Season }) {
  const def = useDef()
  const gold = PALETTE.gold[s]
  const light = PALETTE.goldLight[s]
  const dim = PALETTE.goldShade[s]
  return (
    <g>
      <path d={ROBAN.side} fill={shade(dim, 0.8)} />
      <path d={ROBAN.front} fill={gold} />
      <path d={ROBAN.top} fill={light} />
      <path d={`M${num(AX - 3.4)} ${num(AY - 1)}H${num(AX + 2.6)}`} stroke={dim} strokeWidth={0.3} />
      <path d={ROBAN.bowl} fill={def.url('kk-pav-phoenix')} />
      <path d={ROBAN.lotus} fill={gold} stroke={dim} strokeWidth={0.15} />
      <path d={`M${num(AX - 3.4)} ${num(AY - 3.2)}H${num(AX + 4)}`} stroke={SNOW} strokeWidth={1} strokeLinecap="round" opacity={on(s, 3)} />
      <g transform={`translate(${num(FOOT[0])} ${num(FOOT[1])}) scale(${num(PHOENIX_K)})`}>
        <path d={PHOENIX.farWing} fill={shade(gold, 0.72)} />
        <path d={PHOENIX.farFeathers} fill="none" stroke={shade(dim, 0.7)} strokeWidth={0.25} />
        {PHOENIX.tail.map((d, k) => <path key={k} d={d} fill="none" stroke={k === 1 ? gold : shade(gold, 0.82)} strokeWidth={1.3 - k * 0.2} strokeLinecap="round" />)}
        <path d={PHOENIX.plumes} fill="none" stroke={shade(gold, 0.9)} strokeWidth={0.5} strokeLinecap="round" />
        <path d={PHOENIX.tailFine} fill="none" stroke={light} strokeWidth={0.25} />
        <path d={PHOENIX.eyes.map(([x, y]) => blob([x, y], 0.55, 0.55, x * 10, 0.1)).join('')} fill={dim} />
        <path d={PHOENIX.legs} fill="none" stroke={dim} strokeWidth={0.45} strokeLinecap="round" />
        <path d={PHOENIX.body} fill={def.url('kk-pav-phoenix')} />
        <path d={PHOENIX.breast} fill="none" stroke={dim} strokeWidth={0.25} />
        <path d={PHOENIX.scales} fill="none" stroke={dim} strokeWidth={0.2} />
        <path d={PHOENIX.thighs} fill="none" stroke={dim} strokeWidth={0.5} strokeLinecap="round" />
        <path d={PHOENIX.neck} fill="none" stroke={gold} strokeWidth={1.7} strokeLinecap="round" />
        <path d={blob([-4.6, -16.2], 1.15, 1.05, 3, 0.1)} fill={gold} />
        <path d={PHOENIX.beak} fill={light} />
        <path d={PHOENIX.crest} fill="none" stroke={light} strokeWidth={0.4} strokeLinecap="round" />
        <path d={PHOENIX.wattle} fill="none" stroke={shade(gold, 0.85)} strokeWidth={0.5} strokeLinecap="round" />
        <path d={blob([-4.9, -16.4], 0.3, 0.3, 5, 0.1)} fill={shade(dim, 0.4)} />
        <path d={PHOENIX.nearWing} fill={def.url('kk-pav-phoenix')} />
        <path d={PHOENIX.secondaries} fill={light} opacity={0.45} />
        <path d={PHOENIX.nearFeathers} fill="none" stroke={dim} strokeWidth={0.28} />
        <path d={PHOENIX.eyeRing} fill="none" stroke={dim} strokeWidth={0.15} />
        <path d={PHOENIX.coverts} fill="none" stroke={light} strokeWidth={0.3} />
        <path d={PHOENIX.snow} fill={SNOW} opacity={on(s, 3)} />
      </g>
    </g>
  )
}

/*
 * Luz de cada estação por cima de tudo: as cintilações do ouro (fortes no sol a pino do verão e no ar limpo do inverno),
 * a luz rasante e quente da tarde de outono nas arestas do oeste e a claridade da neve (no forro de cada beiral, em
 * SnowGlow).
 */
const SPARKLE = [0.35, 1, 0.55, 0.8]
const sparkle = ([x, y]: Pt, r: number) =>
  `M${num(x - r)} ${num(y)}Q${num(x)} ${num(y)} ${num(x)} ${num(y - r)}Q${num(x)} ${num(y)} ${num(x + r)} ${num(y)}Q${num(x)} ${num(y)} ${num(x)} ${num(y + r)}Q${num(x)} ${num(y)} ${num(x - r)} ${num(y)}Z`
const SPARKLES: [Pt, number][] = [
  [add(FOOT, [10 * PHOENIX_K, -22.4 * PHOENIX_K]), 2.4],
  [add(FOOT, [-4 * PHOENIX_K, -22.4 * PHOENIX_K]), 1.4],
  [[AX + 0.4, AY - 5.6], 1.6],
  [E2_CORNERS[0][1], 2.2],
  [E2_CORNERS[1][1], 2.6],
  [E3_CORNERS[0][1], 1.8],
  [E3_CORNERS[1][1], 2.2],
  [RAIL2_S(L - OUT2, RAIL2[0] - 0.6), 1.8],
  [RAIL2_S(R + OUT2, RAIL2[0] - 0.6), 2.4],
  [RAIL3_S(PX[0] + 1, NEWEL_TOP), 1.6],
  [RAIL3_S(PX[1] - 1, NEWEL_TOP), 2],
  [DECK2_S(L + 64, 360.2), 1.4],
  [DECK2_S(R - 40, 360.2), 1.6],
  [S0(L + 0.4, 330), 1.2],
  [S0(R, 340), 1.5],
  [F3(BAYS3[1], top3 + 12), 1.2],
]
const RIM = [
  ...POSTS2.map((u) => vline(S0, u - POST2 / 2 + 0.2, top2 + 1, RAIL2[0])),
  ...BAYS3.map((u) => vline(F3, u - POST3 / 2 + 0.15, top3 + 3, RAIL3[0])),
  ...BAYS.map((u) => vline(S0, u - POST / 2 + 0.25, top1 + 1, SILL)),
  vline(RAIL2_S, L - OUT2 + 0.3, RAIL2[0], 360),
  vline(RAIL3_S, PX[0] + 0.3, NEWEL_TOP + 2, floor3),
].join('')
const RIM_ROOF = hip(R2[1], 0) + hip(R3[1], 0) + line(up(E2.front.slice(0, 14), 8.2)) + line(E3_TOP.front.slice(0, 14))

function SeasonLight({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={RIM} stroke="#FFD08A" strokeWidth={0.5} opacity={on(s, 2) * 0.75} />
      <path d={RIM_ROOF} fill="none" stroke="#F4B070" strokeWidth={0.5} opacity={on(s, 2) * 0.6} transform="translate(-0.3 -0.4)" />
      <path d={SPARKLES.map(([p, r]) => sparkle(p, r * 0.7)).join('')} fill={PALETTE.light[s]} opacity={SPARKLE[s]} />
      <path d={SPARKLES.map(([p, r]) => blob(p, r * 0.35, r * 0.35, p[0], 0.1)).join('')} fill="#FFFFFF" opacity={SPARKLE[s]} />
      <path d={quad(S0, L, R, top2, 361) + quad(F3, X3[0], X3[1], top3, floor3)} fill={def.url('kk-pav-sun-gold')} opacity={on(s, 1) * 0.5} />
    </g>
  )
}

/*
 * A folha de ouro, por andar (0 o segundo, 1 o terceiro). Aplicada em quadrados de uns dez centímetros, deixa uma grade
 * levíssima que só se vê de perto. E o ouro é um espelho fosco: cada painel devolve um pouco do que tem na frente (a
 * mata escura, o bordo vermelho no outono, a neve no inverno), uns mais, outros menos, conforme a folha assentou.
 */
// Quadrados de folha que assentaram diferente e pegam mais ou menos luz que os vizinhos, alinhados à grade.
const leafPatches = (f: Face, u0: number, u1: number, y0: number, y1: number, n: number, seed: number) => each(n, (i) => {
  const u = u0 + Math.floor(noise(seed + i) * ((u1 - u0) / 3.1 - 1)) * 3.1
  const y = y0 + Math.floor(noise(seed + i * 3) * ((y1 - y0) / 3.1 - 1)) * 3.1
  return quad(f, u, u + 3.1 * (1 + Math.floor(noise(seed + i * 5) * 2)), y, y + 3.1)
})
const goldFloor = (f: Face, g: Face, [u0, u1]: Pt, [e0, e1]: Pt, [y0, y1]: Pt, bays: Pt[], eastBays: Pt[], seed: number) => ({
  grid: lattice(f, u0, u1, y0, y1, 3.1),
  gridEast: lattice(g, e0, e1, y0, y1, 3.1),
  panels: [...bays.map(([a, b]) => quad(f, a, b, y0, y1)), ...eastBays.map(([a, b]) => quad(g, a, b, y0, y1))].map((d, i) => ({ d, a: 0.06 + noise(seed + i * 7) * 0.22 })),
  bright: leafPatches(f, u0, u1, y0, y1, 46, seed + 1),
  dull: leafPatches(f, u0, u1, y0, y1, 38, seed + 2) + leafPatches(g, e0, e1, y0, y1, 14, seed + 3),
})
const GOLD_FLOORS = [
  goldFloor(S0, E0, [L, R], [0, DEEP], [top2, 361], inner(BAYS, POST2), inner(BAYS_E, POST2), 400),
  goldFloor(F3, F3E, X3, D3, [top3, floor3], inner(BAYS3, POST3), inner(BAYS3_E, POST3), 440),
]
// O que o ouro reflete em cada estação.
const ENV = (s: Season) => [PALETTE.pine[s], PALETTE.pine[s], PALETTE.maple[s], SNOW][s]

/*
 * A folha de ouro como espelho. Quem olha da margem sul vê a parede de baixo: no alto dela o reflexo do céu, mais claro
 * junto do horizonte, e embaixo a mata da margem sul, com as copas de pé (o espelho é vertical), tingida de ouro. Cada
 * vão é um plano um pouco torto, então a linha das copas pula de um vão para o outro. Papel e vãos escuros não refletem.
 * Sob os beirais o ouro na sombra fica âmbar, e não cinza: devolve o ouro da parede vizinha.
 */
const multiply = (a: string, b: string) => `#${[1, 3, 5].map((i) => Math.round((parseInt(a.substr(i, 2), 16) * parseInt(b.substr(i, 2), 16)) / 255).toString(16).padStart(2, '0')).join('')}`
// Copas da margem sul de ponta a ponta da fachada: [centro, meia largura, altura, folhosa?]. As folhosas (bordos,
// cerejeiras) mudam de cor; o resto é pinheiro.
const CROWNS = Array.from({ length: 46 }, (_, i): [number, number, number, boolean] => [600 + i * 5.6 + noise(i + 700) * 4, 3 + noise(i + 701) * 4, 1.6 + noise(i + 702) * 3.4, noise(i + 703) > 0.62])
const canopy = (u: number, broad: boolean) => Math.max(0, ...CROWNS.filter((c) => c[3] === broad).map(([c, w, h]) => (Math.abs(u - c) < w ? h * Math.sqrt(1 - ((u - c) / w) ** 2) : 0)))
// Silhueta das copas num vão [a, b]: x na fachada (para a mata continuar de um vão ao outro), a linha de base y, até o pé.
const treeline = (f: Face, [a, b]: Pt, x: number, y: number, foot: number, broad: boolean) =>
  draw(f, ['M', [a, foot], ...samples(Math.ceil((b - a) / 0.8)).map((t): Pt => [lerp(a, b, t), y - canopy(x + lerp(a, b, t) - a, broad)]).flatMap((p) => ['L', p]), 'L', [b, foot], 'Z'])
type MirrorFace = { f: Face; bays: Pt[]; x0: number; y: number; foot: number }
const mirror = (faces: MirrorFace[], seed: number) => [false, true].map((broad) => faces.map(({ f, bays, x0, y, foot }, k) =>
  bays.map((bay, i) => treeline(f, bay, x0 + bay[0] + noise(seed + k * 10 + i) * 3, y + (noise(seed + k * 10 + i + 5) - 0.5) * 2.4, foot, broad)).join('')).join(''))
const MIRRORS = [
  { y0: top2, y1: 361, sky: 343, clip: UPPER.map((g) => g.wall).join(''),
    trees: mirror([{ f: S0, bays: inner(BAYS, POST2), x0: 0, y: 343, foot: 361 }, { f: E0, bays: inner(BAYS_E, POST2), x0: 200, y: 344, foot: 361 }], 720),
    amber: [quad(S0, L, R, top2, 336), quad(E0, 0, DEEP, top2, 361)].join(''),
    glare: POSTS2.map((u) => vline(S0, u - POST2 / 2 + 0.5, 334, 358)).join('') + hline(S0, L, R, 358.9) },
  { y0: top3, y1: floor3, sky: floor3 - 12, clip: TOP.map((g) => g.wall + g.window).join(''),
    trees: mirror([{ f: F3, bays: inner(BAYS3, POST3), x0: 40, y: floor3 - 12, foot: floor3 }, { f: F3E, bays: inner(BAYS3_E, POST3), x0: 160, y: floor3 - 11, foot: floor3 }], 760),
    amber: [quad(F3, X3[0], X3[1], top3, top3 + 16), quad(F3E, D3[0], D3[1], top3, floor3)].join(''),
    glare: BAYS3.map((u) => vline(F3, u - POST3 / 2 + 0.45, top3 + 14, floor3 - 2)).join('') + hline(F3, X3[0], X3[1], SILL3 + 0.3) },
]
// Quanto o ouro espelha: a névoa da primavera abafa, o inverno devolve a neve e o céu branco. O ouro fundo satura a
// folha, que de longe é laranja-dourada, não amarelo-claro; o claro fica só para o céu e os brilhos.
const MIRROR_A = [0.42, 0.56, 0.52, 0.46]
const DEEP_GOLD = ['#D8960E', '#E09A0A', '#D88410', '#C89020']
const CANOPY = (s: Season) => [PALETTE.pineLight[s], PALETTE.pine[s], PALETTE.pine[s], PALETTE.pine[s]][s]
const BROAD = (s: Season) => ['#E8A8B8', PALETTE.maple[s], PALETTE.maple[s], SNOW][s]

function GoldMirror({ s, k }: { s: Season; k: number }) {
  const def = useDef()
  const { y0, y1, sky, clip, trees, amber, glare } = MIRRORS[k]
  const gold = PALETTE.gold[s]
  const fade = (id: string, color: string) => (
    <linearGradient id={def.id(id)} gradientUnits="userSpaceOnUse" x1="0" y1={sky - 6} x2="0" y2={y1}>
      <stop offset="0" stopColor={color} stopOpacity={MIRROR_A[s]} />
      <stop offset="1" stopColor={color} stopOpacity={MIRROR_A[s] * 0.35} />
    </linearGradient>
  )
  return (
    <g clipPath={def.url(`kk-pav-mirror-${k}`)}>
      <defs>
        <clipPath id={def.id(`kk-pav-mirror-${k}`)}><path d={clip} clipRule="evenodd" /></clipPath>
        {/* A folha é espelho fosco: a mata chega borrada. */}
        <filter id={def.id(`kk-pav-matte-${k}`)} x="-0.05" y="-0.2" width="1.1" height="1.4"><feGaussianBlur stdDeviation="0.7" /></filter>
        <linearGradient id={def.id(`kk-pav-sky-gold-${k}`)} gradientUnits="userSpaceOnUse" x1="0" y1={y0} x2="0" y2={sky}>
          <stop offset="0" stopColor={PALETTE.goldLight[s]} stopOpacity={0} />
          <stop offset="1" stopColor={multiply(PALETTE.skyLow[s], PALETTE.goldLight[s])} stopOpacity={0.4} />
        </linearGradient>
        <linearGradient id={def.id(`kk-pav-amber-${k}`)} gradientUnits="userSpaceOnUse" x1="0" y1={y0} x2="0" y2={lerp(y0, y1, 0.5)}>
          <stop offset="0" stopColor="#7A3E08" stopOpacity={0.4} />
          <stop offset="1" stopColor="#7A3E08" stopOpacity={0} />
        </linearGradient>
        {fade(`kk-pav-pines-${k}`, multiply(shade(CANOPY(s), 0.8), gold))}
        {fade(`kk-pav-broad-${k}`, multiply(shade(BROAD(s), 0.9), gold))}
      </defs>
      <rect x={600} y={y0} width={260} height={y1 - y0} fill={DEEP_GOLD[s]} opacity={0.42} />
      <rect x={600} y={y0} width={260} height={sky - y0} fill={def.url(`kk-pav-sky-gold-${k}`)} />
      <g filter={def.url(`kk-pav-matte-${k}`)}>
        <path d={trees[0]} fill={def.url(`kk-pav-pines-${k}`)} />
        <path d={trees[1]} fill={def.url(`kk-pav-broad-${k}`)} />
      </g>
      <path d={amber} fill={def.url(`kk-pav-amber-${k}`)} />
      <path d={glare} stroke="#FFFDF2" strokeWidth={0.3} opacity={GLINT[s] * 1.4} />
    </g>
  )
}

function GoldSurface({ s, k }: { s: Season; k: number }) {
  const def = useDef()
  const g = GOLD_FLOORS[k]
  return (
    <g>
      {g.panels.map(({ d, a }, i) => <path key={i} d={d} fill={def.url('kk-pav-env')} opacity={a} />)}
      <path d={g.bright} fill={PALETTE.goldLight[s]} opacity={0.13} />
      <path d={g.dull} fill={PALETTE.goldShade[s]} opacity={0.1} />
      <path d={g.grid} fill="none" stroke={PALETTE.goldShade[s]} strokeWidth={0.18} opacity={0.22} />
      <path d={g.grid} fill="none" stroke={PALETTE.goldLight[s]} strokeWidth={0.18} opacity={0.18} transform="translate(0.3 0.3)" />
      <path d={g.gridEast} fill="none" stroke={PALETTE.goldShade[s]} strokeWidth={0.15} opacity={0.18} />
    </g>
  )
}

/*
 * Dentro do Hōsui-in, pelos três vãos do meio da frente, abertos de alto a baixo como nas fotos: as metades de baixo das
 * shitomido tiradas e a persiana enrolada no alto. Lá dentro, na penumbra, o assoalho encerado que devolve a claridade, a
 * fileira de colunas logo atrás da fachada e a do fundo, a parede do fundo com as portas de correr e, à esquerda, uma
 * aberta para o jardim do norte. No vão do meio o Shaka coroado (Hōkan Shaka Nyorai) sentado no lótus sobre o pedestal
 * de degraus, com a auréola em barco (funagata kōhai) e o disco da cabeça; no da direita a estátua de Ashikaga
 * Yoshimitsu de monge, sentado no estrado, com a estola e o cetro (shaku). O ouro do Shaka só pega a luz que entra.
 * As posições vão em x de tela: a profundidade só sobe o que está mais ao fundo (room).
 */
const room = (d: number): Face => (u, y) => P(u - d * DX, d, y)
const floorAt = (d: number) => SILL - d * DY
const BACK = room(DEEP)
const HALL_X: Pt = [BAYS[1], BAYS[4]]
const GARDEN_DOOR: Pt = [BAYS[1] + 10, BAYS[2] - 8]
const HALL = {
  wall: quad(BACK, HALL_X[0], HALL_X[1], 376, floorAt(DEEP)),
  fusuma: [...each(12, (i) => vline(BACK, lerp(HALL_X[0], HALL_X[1], i / 12), 386, floorAt(DEEP))), hline(BACK, HALL_X[0], HALL_X[1], 386), hline(BACK, HALL_X[0], HALL_X[1], 388.4)].join(''),
  pulls: each(6, (i) => rosette(BACK, lerp(HALL_X[0], HALL_X[1], (i * 2 + 1) / 12) + 2.2, 400, 0.5)),
  garden: quad(BACK, GARDEN_DOOR[0], GARDEN_DOOR[1], 388.4, floorAt(DEEP)),
  gardenTrunks: [0.25, 0.6, 0.85].map((t) => vline(BACK, lerp(GARDEN_DOOR[0], GARDEN_DOOR[1], t), 392, floorAt(DEEP) - 1)).join(''),
  gardenCrowns: blob(BACK(lerp(GARDEN_DOOR[0], GARDEN_DOOR[1], 0.45), 391), 9, 3.4, 211, 0.4) + blob(BACK(GARDEN_DOOR[1] - 4, 394), 5, 2.6, 213, 0.4),
  gardenMoss: quad(BACK, GARDEN_DOOR[0], GARDEN_DOOR[1], floorAt(DEEP) - 3, floorAt(DEEP)),
  floor: draw(S0, ['M', [HALL_X[0], SILL], 'L', [HALL_X[1], SILL], 'L', [HALL_X[1], floorAt(DEEP)], 'L', [HALL_X[0], floorAt(DEEP)], 'Z']),
  boards: each(7, (i) => hline(S0, HALL_X[0], HALL_X[1], lerp(floorAt(DEEP), SILL, ((i + 1) / 8) ** 1.4))),
  // A claridade da porta do jardim e o ouro do Shaka escorrem pelo assoalho encerado em direção a quem olha.
  floorGlow: quad(S0, GARDEN_DOOR[0] + 6, GARDEN_DOOR[1] + 2, floorAt(DEEP), SILL),
  floorGold: quad(S0, 734, 746, floorAt(90), SILL),
  columns: [38, 114].map((d) => BAYS.map((u) => quad(south(d), u - 1.6, u + 1.6, 380, floorAt(d) + d * DY)).join('')),
  columnLight: [38, 114].map((d) => BAYS.map((u) => vline(south(d), u - 1.1, 380, floorAt(d) + d * DY)).join('')),
  beams: [38, 114].map((d) => quad(south(d), L, R, 380, 386)),
}
// Shaka no vão do meio (x 740, um pouco atrás do meio do salão).
const SK = 740
const SHAKA = {
  mandorla: `M${SK} 384.5C${SK + 6} 388 ${SK + 8.8} 393 ${SK + 8.5} 398C${SK + 8.3} 403 ${SK + 6.5} 406 ${SK + 6} 407.5H${SK - 6}C${SK - 6.5} 406 ${SK - 8.3} 403 ${SK - 8.5} 398C${SK - 8.8} 393 ${SK - 6} 388 ${SK} 384.5Z`,
  mandorlaRim: `M${SK} 386.4C${SK + 5} 389.4 ${SK + 7.2} 393.6 ${SK + 7} 398C${SK + 6.8} 402.4 ${SK + 5.4} 405 ${SK + 5} 406.4M${SK} 386.4C${SK - 5} 389.4 ${SK - 7.2} 393.6 ${SK - 7} 398C${SK - 6.8} 402.4 ${SK - 5.4} 405 ${SK - 5} 406.4`,
  flames: each(9, (i) => {
    const t = (i + 0.5) / 9
    const y = lerp(388, 404, t)
    const w = 7.6 * Math.sin(Math.PI * (0.18 + t * 0.64))
    return `M${num(SK - w)} ${num(y)}q-0.8 -1.2 0.2 -2.2M${num(SK + w)} ${num(y)}q0.8 -1.2 -0.2 -2.2`
  }),
  disc: `M${SK - 3.6} 391.6a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z`,
  discRays: each(12, (i) => {
    const a = (i / 12) * Math.PI * 2
    return `M${num(SK + Math.cos(a) * 2.6)} ${num(391.6 + Math.sin(a) * 2.6)}L${num(SK + Math.cos(a) * 3.4)} ${num(391.6 + Math.sin(a) * 3.4)}`
  }),
  body: `M${SK - 1.3} 393.6C${SK - 1.3} 394.4 ${SK - 1.6} 394.9 ${SK - 2.6} 395.2C${SK - 4} 395.5 ${SK - 4.4} 396.4 ${SK - 4.4} 398C${SK - 4.4} 399.6 ${SK - 4.8} 400.8 ${SK - 5.6} 401.6C${SK - 6.6} 402.4 ${SK - 6.8} 403.8 ${SK - 6.4} 404.6H${SK + 6.4}C${SK + 6.8} 403.8 ${SK + 6.6} 402.4 ${SK + 5.6} 401.6C${SK + 4.8} 400.8 ${SK + 4.4} 399.6 ${SK + 4.4} 398C${SK + 4.4} 396.4 ${SK + 4} 395.5 ${SK + 2.6} 395.2C${SK + 1.6} 394.9 ${SK + 1.3} 394.4 ${SK + 1.3} 393.6Z`,
  head: `M${SK} 389.6C${SK + 1.4} 389.6 ${SK + 1.8} 390.8 ${SK + 1.7} 392C${SK + 1.6} 393.2 ${SK + 1} 394 ${SK} 394C${SK - 1} 394 ${SK - 1.6} 393.2 ${SK - 1.7} 392C${SK - 1.8} 390.8 ${SK - 1.4} 389.6 ${SK} 389.6Z`,
  crown: `M${SK - 1.9} 390.4L${SK - 1.6} 388.6L${SK - 0.9} 389.6L${SK} 387.8L${SK + 0.9} 389.6L${SK + 1.6} 388.6L${SK + 1.9} 390.4Z`,
  folds: `M${SK - 2.6} 395.4Q${SK - 0.6} 398 ${SK + 2.8} 396M${SK - 3.4} 397.4Q${SK} 400.4 ${SK + 3.6} 398.2M${SK - 5.6} 402.2Q${SK - 2} 403.6 ${SK} 402.6M${SK + 5.6} 402.2Q${SK + 2} 403.6 ${SK} 402.6M${SK - 4.2} 398.6Q${SK - 4.6} 400.4 ${SK - 5.4} 401.4M${SK + 4.2} 398.6Q${SK + 4.6} 400.4 ${SK + 5.4} 401.4`,
  hands: `M${SK - 2} 402.2C${SK - 2} 401.2 ${SK + 2} 401.2 ${SK + 2} 402.2C${SK + 2} 403 ${SK - 2} 403 ${SK - 2} 402.2Z`,
  lotus: each(7, (i) => {
    const x = SK - 6.6 + i * 2.2
    return `M${num(x - 1.4)} 407.6Q${num(x - 1.2)} 405 ${num(x)} 404.4Q${num(x + 1.2)} 405 ${num(x + 1.4)} 407.6Z`
  }),
  pedestal: [[407.6, 409, 6], [409, 410.6, 7.4], [410.6, 412.6, 5.2], [412.6, floorAt(90), 8]].map(([y0, y1, w]) => `M${SK - w} ${y0}H${SK + w}V${num(y1)}H${SK - w}Z`).join(''),
  pedestalLight: [[409, 7.4], [412.6, 8]].map(([y, w]) => `M${SK - w} ${y + 0.3}H${SK + w}`).join(''),
}
// Yoshimitsu no vão da direita, mais perto da frente.
const YX = 778
const YOSHIMITSU = {
  dais: `M${YX - 7.6} 411.6H${YX + 7.6}V${num(floorAt(60))}H${YX - 7.6}Z`,
  daisTop: `M${YX - 7.6} 411.8H${YX + 7.6}`,
  robe: `M${YX - 1} 403C${YX - 2.4} 403 ${YX - 3.8} 403.6 ${YX - 4} 405C${YX - 4.2} 406.6 ${YX - 5} 408.4 ${YX - 6.2} 409.6C${YX - 6.8} 410.4 ${YX - 6.4} 411.6 ${YX - 5.6} 411.6H${YX + 5.6}C${YX + 6.4} 411.6 ${YX + 6.8} 410.4 ${YX + 6.2} 409.6C${YX + 5} 408.4 ${YX + 4.2} 406.6 ${YX + 4} 405C${YX + 3.8} 403.6 ${YX + 2.4} 403 ${YX + 1} 403Z`,
  kesa: `M${YX - 3.4} 403.8L${YX - 2.2} 403.4L${YX + 3.8} 409.6L${YX + 2.6} 410.4Z`,
  head: `M${YX} 399.6C${YX + 1.4} 399.6 ${YX + 1.6} 400.8 ${YX + 1.5} 401.8C${YX + 1.4} 402.8 ${YX + 0.8} 403.4 ${YX} 403.4C${YX - 0.8} 403.4 ${YX - 1.4} 402.8 ${YX - 1.5} 401.8C${YX - 1.6} 400.8 ${YX - 1.4} 399.6 ${YX} 399.6Z`,
  shaku: `M${YX + 0.6} 404.6L${YX + 0.3} 408.6`,
  hands: `M${YX - 1.4} 407.8C${YX - 1.4} 407 ${YX + 1.6} 407 ${YX + 1.6} 407.8C${YX + 1.6} 408.6 ${YX - 1.4} 408.6 ${YX - 1.4} 407.8Z`,
  folds: `M${YX - 3.6} 406Q${YX - 4.4} 408.6 ${YX - 5.6} 410.6M${YX + 3.6} 406Q${YX + 4.6} 408.6 ${YX + 5.8} 410.4M${YX - 4} 410.2Q${YX} 409.2 ${YX + 4} 410.2`,
}
// A luz que entra pela frente: mais forte com o sol do verão e do outono, fraca no inverno nublado.
const HALL_LIGHT = [0.1, 0.14, 0.15, 0.05]

function Hall({ s, clip }: { s: Season; clip: string }) {
  const def = useDef()
  const wood = WOOD[s]
  const gold = PALETTE.gold[s]
  const dim = PALETTE.goldShade[s]
  return (
    <g clipPath={def.url('kk-pav-hall')}>
      <defs>
        <clipPath id={def.id('kk-pav-hall')}><path d={clip} /></clipPath>
        <linearGradient id={def.id('kk-pav-hall-floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(wood, 0.22)} />
          <stop offset="1" stopColor={shade(wood, 0.5)} />
        </linearGradient>
        <linearGradient id={def.id('kk-pav-hall-ray')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={HALL_LIGHT[s]} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('kk-pav-shaka')} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor={gold} />
          <stop offset=".55" stopColor={dim} />
          <stop offset="1" stopColor={shade(dim, 0.5)} />
        </radialGradient>
      </defs>
      {/* O fundo: a parede com as portas de correr e a que está aberta para o jardim. */}
      <path d={HALL.wall} fill={shade(wood, 0.28)} />
      <path d={HALL.fusuma} stroke={shade(wood, 0.16)} strokeWidth={0.5} />
      <path d={HALL.pulls} fill={shade(dim, 0.6)} />
      <path d={HALL.garden} fill={BEYOND[s]} />
      <path d={HALL.gardenCrowns} fill={[PALETTE.pine[s], PALETTE.pine[s], PALETTE.maple[s], SNOW_SHADE][s]} opacity={0.8} />
      <path d={HALL.gardenTrunks} stroke={PALETTE.bark[s]} strokeWidth={0.8} />
      <path d={HALL.gardenMoss} fill={[PALETTE.moss[s], PALETTE.moss[s], PALETTE.moss[s], SNOW][s]} opacity={0.8} />
      <path d={HALL.garden} fill={shade(wood, 0.3)} opacity={0.4} />
      <path d={HALL.beams[1]} fill={shade(wood, 0.2)} />
      <path d={HALL.columns[1]} fill={shade(wood, 0.22)} />
      {/* O assoalho encerado. */}
      <path d={HALL.floor} fill={def.url('kk-pav-hall-floor')} />
      <path d={HALL.boards} stroke={shade(wood, 0.18)} strokeWidth={0.3} />
      <path d={HALL.floorGlow} fill={BEYOND[s]} opacity={0.22} />
      <path d={HALL.floorGold} fill={gold} opacity={0.14} />
      {/* O Shaka, a auréola atrás e o pedestal de degraus. */}
      <path d={SHAKA.mandorla} fill={shade(dim, 0.62)} />
      <path d={SHAKA.flames} fill="none" stroke={shade(dim, 0.9)} strokeWidth={0.35} strokeLinecap="round" />
      <path d={SHAKA.mandorlaRim} fill="none" stroke={shade(gold, 0.8)} strokeWidth={0.35} />
      <path d={SHAKA.disc} fill={shade(dim, 0.8)} stroke={shade(gold, 0.9)} strokeWidth={0.3} />
      <path d={SHAKA.discRays} stroke={shade(gold, 0.8)} strokeWidth={0.2} />
      <path d={SHAKA.pedestal} fill={shade(dim, 0.55)} stroke={shade(dim, 0.35)} strokeWidth={0.25} />
      <path d={SHAKA.pedestalLight} stroke={shade(gold, 0.75)} strokeWidth={0.3} />
      <path d={SHAKA.lotus} fill={shade(dim, 0.85)} stroke={shade(gold, 0.85)} strokeWidth={0.2} />
      <path d={SHAKA.body} fill={def.url('kk-pav-shaka')} />
      <path d={SHAKA.folds} fill="none" stroke={shade(dim, 0.55)} strokeWidth={0.25} />
      <path d={SHAKA.hands} fill={shade(gold, 0.9)} />
      <path d={SHAKA.head} fill={def.url('kk-pav-shaka')} />
      <path d={SHAKA.crown} fill={gold} stroke={dim} strokeWidth={0.15} />
      {/* Yoshimitsu de monge, no estrado de laca. */}
      <path d={YOSHIMITSU.dais} fill="#1A1614" />
      <path d={YOSHIMITSU.daisTop} stroke="#4A4038" strokeWidth={0.3} />
      <path d={YOSHIMITSU.robe} fill="#2C2826" />
      <path d={YOSHIMITSU.folds} fill="none" stroke="#423C38" strokeWidth={0.3} />
      <path d={YOSHIMITSU.kesa} fill="#6E5230" />
      <path d={YOSHIMITSU.hands} fill="#7A6250" />
      <path d={YOSHIMITSU.shaku} stroke="#2A221C" strokeWidth={0.6} strokeLinecap="round" />
      <path d={YOSHIMITSU.head} fill="#7A6250" />
      {/* As colunas logo atrás da fachada, a viga delas e a luz que entra de viés pela frente. */}
      <path d={HALL.beams[0]} fill={shade(wood, 0.3)} />
      <path d={HALL.columns[0]} fill={shade(wood, 0.36)} />
      <path d={HALL.columnLight[0]} stroke={shade(wood, 0.6)} strokeWidth={0.4} />
      <path d={`M${HALL_X[0]} 384H${HALL_X[1]}L${HALL_X[1] + 20} ${SILL}H${HALL_X[0] + 20}Z`} fill={def.url('kk-pav-hall-ray')} />
    </g>
  )
}

/*
 * Bicho que pousa no pavilhão, um por estação: a alvéola (hakusekirei) na plataforma de pedra na primavera; a libélula
 * no corrimão do Sōsei, azul-acinzentada no verão (shiokara-tonbo) e vermelha no outono (aka-tonbo); e no inverno o
 * casal de pardais estufados de frio (fukura-suzume) no mesmo corrimão. No outono ainda uma teia com orvalho no canto
 * sob a varanda de cima.
 */
const WAGTAIL: Pt = SKIRT_S(L + 22, 427.7)
const DRAGONFLY: Pt = south(39)(619, 416.6)
const SPARROWS: Pt[] = [south(39)(588, 416.6), south(39)(593.4, 416.6)]
const DRAGONFLY_BODY = ['#6A8CB0', '#5A86B8', '#C8301E', '#5A86B8']
// Cigarra (aburazemi) agarrada a um pilar do térreo, no verão.
const CICADA: Pt = S0(BAYS[4] - 0.2, 409)
const WEB_C: Pt = S0(R - 6, 376.4)
const WEB = {
  spokes: each(9, (i) => {
    const a = -Math.PI * 0.05 + (i / 8) * Math.PI * 0.62
    return `M${pt(WEB_C)}l${num(Math.cos(a) * 6)} ${num(Math.sin(a) * 6)}`
  }),
  spiral: each(5, (k) => line(samples(8).map((t): Pt => {
    const a = -Math.PI * 0.05 + t * Math.PI * 0.62
    const r = 1.2 + k * 1 + t * 0.3
    return [WEB_C[0] + Math.cos(a) * r, WEB_C[1] + Math.sin(a) * r]
  }))),
  dew: each(10, (i) => {
    const a = -Math.PI * 0.05 + noise(i + 210) * Math.PI * 0.62
    const r = 1.4 + noise(i + 211) * 4.4
    return blob([WEB_C[0] + Math.cos(a) * r, WEB_C[1] + Math.sin(a) * r], 0.2, 0.2, i, 0.1)
  }),
}

function Life({ s }: { s: Season }) {
  const [wx, wy] = WAGTAIL
  const [dx, dy] = DRAGONFLY
  return (
    <g>
      <g opacity={on(s, 0)} transform={`translate(${num(wx)} ${num(wy)})`}>
        <path d="M-2.2 -1.4C-1.6 -2.4 0 -2.6 1 -2C1.8 -1.6 2.2 -1 2.4 -0.6L4.6 -1.8L4.8 -1.4L2.6 -0.1C1.6 0.4 -0.6 0.4 -1.6 -0.2Z" fill="#3A3A3E" />
        <path d="M-1.6 -0.2C-0.6 0.4 1.6 0.4 2.6 -0.1C1.6 -0.6 0 -0.8 -1.2 -0.8Z" fill="#F2F2F0" />
        <path d="M-2.2 -1.4C-2.3 -2.2 -1.8 -2.9 -1.1 -2.9C-0.5 -2.9 -0.2 -2.5 -0.3 -2.1C-0.9 -2 -1.6 -1.6 -2.2 -1.4Z" fill="#F2F2F0" />
        <path d="M-1.6 -2.6L-0.8 -2.9M-2.2 -2.1L-2.9 -2" fill="none" stroke="#1E1E22" strokeWidth={0.3} />
        <path d="M-0.4 0.2L-0.6 1.2M0.6 0.3L0.6 1.2" stroke="#2A2A2A" strokeWidth={0.2} />
      </g>
      <g opacity={on(s, 1, 2)} transform={`translate(${num(dx)} ${num(dy)})`}>
        <path d="M-0.6 -0.4L-3.2 -1.6L-3.6 -1L-0.8 0ZM-0.2 -0.4L2.6 -1.8L3 -1.2L0 0ZM-0.5 0L-3.4 0.6L-3.4 1.1L-0.6 0.4ZM-0.1 0L2.8 0.4L2.8 0.9L0 0.4Z" fill="#E8EEF4" opacity={0.6} stroke="#8A96A0" strokeWidth={0.1} />
        <path d="M-0.4 -0.6L-0.3 4.4" stroke={DRAGONFLY_BODY[s]} strokeWidth={0.55} strokeLinecap="round" />
        <path d="M-0.35 -0.4L-0.3 0.6" stroke={shade(DRAGONFLY_BODY[s], 0.6)} strokeWidth={0.8} strokeLinecap="round" />
        <path d={blob([-0.4, -0.9], 0.5, 0.4, 3, 0.1)} fill={shade(DRAGONFLY_BODY[s], 0.7)} />
      </g>
      <g opacity={on(s, 3)}>
        {SPARROWS.map(([x, y], k) => (
          <g key={k} transform={`translate(${num(x)} ${num(y)}) scale(${k ? -1 : 1} 1)`}>
            <path d="M-1.8 -1.2C-1.8 -2.6 -0.6 -3.2 0.6 -3C1.8 -2.8 2.4 -1.8 2.2 -0.8C2 0 1 0.4 0 0.4C-1 0.4 -1.8 -0.2 -1.8 -1.2Z" fill="#8A6A4A" />
            <path d="M2 -1.2L3.4 -0.6L2 -0.4Z" fill="#5A4430" />
            <path d="M-1.6 -1.4C-1.4 -0.4 -0.4 0.3 0.6 0.2C0 -0.6 -0.6 -1.2 -1.6 -1.4Z" fill="#E4DCD0" />
            <path d="M-1.6 -2.2C-1.6 -3 -0.9 -3.5 -0.2 -3.4C0.4 -3.3 0.6 -2.8 0.5 -2.3C-0.2 -2.4 -0.9 -2.4 -1.6 -2.2Z" fill="#7A4A2C" />
            <path d="M-1.7 -2.2C-1.6 -1.6 -1.1 -1.3 -0.5 -1.4C-0.6 -1.9 -1.1 -2.2 -1.7 -2.2Z" fill="#F4F0E8" />
            <path d={blob([-1.05, -1.75], 0.22, 0.2, 7, 0.1) + blob([-1.5, -2.6], 0.14, 0.14, 9, 0.1)} fill="#1A1614" />
            <path d="M-1.9 -2.5L-2.4 -2.3L-1.9 -2.1Z" fill="#2A2420" />
            <path d="M0.6 -2.6C1.2 -2.4 1.6 -1.8 1.6 -1.2M1 -2.8C1.6 -2.4 2 -1.8 2 -1.2" fill="none" stroke="#3A2818" strokeWidth={0.2} />
          </g>
        ))}
      </g>
      <g opacity={on(s, 1)} transform={`translate(${num(CICADA[0])} ${num(CICADA[1])})`}>
        <path d="M-0.9 -1.2C-1.3 0.4 -0.8 2.4 0 3.4C0.8 2.4 1.3 0.4 0.9 -1.2Z" fill="#5A4630" opacity={0.9} />
        <path d="M0 -1V3.2M-0.5 0Q-0.6 1.4 -0.3 2.6M0.5 0Q0.6 1.4 0.3 2.6" fill="none" stroke="#2E2418" strokeWidth={0.12} />
        <path d="M-0.8 -1.6C-0.8 -2.3 0.8 -2.3 0.8 -1.6L0.6 -1C0.2 -0.8 -0.2 -0.8 -0.6 -1Z" fill="#2A2420" />
        <path d={blob([-0.75, -1.8], 0.22, 0.22, 1, 0.1) + blob([0.75, -1.8], 0.22, 0.22, 2, 0.1)} fill="#6A5A48" />
      </g>
      <g opacity={on(s, 2) * 0.7} fill="none">
        <path d={WEB.spokes + WEB.spiral} stroke="#F4F0E8" strokeWidth={0.12} />
        <path d={WEB.dew} fill="#FFFFFF" />
      </g>
    </g>
  )
}

/*
 * O que cai nos telhados e na varanda: pétalas de cerejeira na primavera, agulhas secas de pinheiro o ano todo (somem
 * sob a neve) e, no outono, os leques amarelos do ginkgo além das folhas de bordo.
 */
// Superfícies com o alcance ao longo de a: do Sōsei só a parte que fica fora do pavilhão.
const LITTER_SURFACES: [Surface, number][] = [[R2[1], 1], [R2[0], 1], [R3[1], 1], [SOSEI_ROOF, 0.55]]
const petals = ([S, reach]: [Surface, number], n: number, seed: number) => each(n, (i) => blob(S(noise(seed + i) * reach, noise(seed + i * 3) * 0.8), 0.55, 0.32, seed + i, 0.2, noise(seed + i * 5) * 180))
const needles = ([S, reach]: [Surface, number], n: number, seed: number) => each(n, (i) => {
  const [x, y] = S(noise(seed + i) * reach, noise(seed + i * 3) * 0.9)
  const a = noise(seed + i * 5) * Math.PI
  return `M${num(x)} ${num(y)}l${num(Math.cos(a) * 2.2)} ${num(Math.sin(a) * 0.8)}l${num(Math.cos(a + 0.5) * 1.6)} ${num(Math.sin(a + 0.5) * 0.6)}`
})
const fans = ([S, reach]: [Surface, number], n: number, seed: number) => each(n, (i) => {
  const [x, y] = S(noise(seed + i) * reach, noise(seed + i * 3) * 0.8)
  const r = 0.9 + noise(seed + i * 5) * 0.4
  return `M${num(x)} ${num(y + r * 0.3)}L${num(x - r)} ${num(y - r * 0.3)}Q${num(x)} ${num(y - r * 0.8)} ${num(x + r)} ${num(y - r * 0.3)}Z`
})
const DECK_PETALS = each(16, (i) => blob(DECK_S(lerp(DECK_W, R + 10, noise(i + 220)), DECK_TOP + 0.3), 0.5, 0.25, i + 221, 0.2))

function Litter({ s }: { s: Season }) {
  return (
    <g>
      <path d={LITTER_SURFACES.map((S, k) => petals(S, [30, 8, 10, 6][k], 230 + k * 50)).join('') + DECK_PETALS} fill="#F8D8E0" opacity={on(s, 0) * 0.9} />
      <path d={LITTER_SURFACES.map((S, k) => needles(S, [26, 8, 10, 6][k], 240 + k * 50)).join('')} fill="none" stroke="#8A6A3A" strokeWidth={0.22} opacity={[0.5, 0.45, 0.6, 0][s]} />
      <path d={LITTER_SURFACES.map((S, k) => fans(S, [8, 3, 4, 2][k], 250 + k * 50)).join('')} fill="#F0C030" opacity={on(s, 2)} />
    </g>
  )
}

/*
 * Envelhecimento das telhas: riscos mais escuros por onde a chuva escorre, do alto até o beiral, e o cinza-prata que o
 * sol deixa nas tábuas mais expostas.
 */
const streaks = (S: Surface, n: number, seed: number) => each(n, (i) => {
  const a = noise(seed + i)
  const t0 = noise(seed + i * 3) * 0.5
  return line(samples(6).map((k) => S(a + (noise(seed + i * 7) - 0.5) * 0.01 * k, lerp(1 - t0, 0.02, k / 6))))
})
// Por telhado (o grande e o piramidal): os riscos de cada água, [leste, frente], e o prateado da frente.
const WEATHER = [
  { id: 'r2', dark: [streaks(R2[0], 10, 270), streaks(R2[1], 34, 260)], silver: streaks(R2[1], 20, 300) },
  { id: 'r3', dark: [streaks(R3[0], 8, 290), streaks(R3[1], 22, 280)], silver: streaks(R3[1], 12, 310) },
]
const SILVER = [0.07, 0.13, 0.09, 0]

function Weathering({ s, k }: { s: Season; k: number }) {
  const def = useDef()
  const roof = PALETTE.roof[s]
  const w = WEATHER[k]
  return (
    <g fill="none">
      <path d={w.dark[0]} stroke={shade(roof, 0.45)} strokeWidth={0.7} opacity={0.3} clipPath={def.url(`kk-pav-${w.id}-0`)} />
      <g clipPath={def.url(`kk-pav-${w.id}-1`)}>
        <path d={w.dark[1]} stroke={shade(roof, 0.55)} strokeWidth={0.9 - k * 0.2} opacity={0.3} />
        <path d={w.silver} stroke="#B8B0A4" strokeWidth={0.6 - k * 0.1} opacity={SILVER[s]} />
      </g>
    </g>
  )
}

/*
 * Neve com volume, por cima do manto dos telhados: os torrões que se juntam no beiço, a sombra azulada que o beiço joga
 * no corte do kokera, a neve presa na junta do telhado grande com a plataforma do terceiro andar, nos peitoris das
 * janelas em sino e nas pedras da plataforma, e o monte encostado na base.
 */
const lumps = (S: Surface, n: number, size: number, seed: number, reach = 1) => each(n, (i) => {
  const [x, y] = S(noise(seed + i) * reach, 0)
  return blob([x, y + size * 0.15], size * (1 + noise(seed + i * 3) * 1.2), size * 0.38, seed + i, 0.3)
})
const SNOW_LUMPS = [lumps(R2[1], 18, 2.4, 320), lumps(R2[0], 6, 1.8, 330), lumps(R3[1], 10, 2, 340), lumps(R3[0], 4, 1.5, 350), lumps(SOSEI_ROOF, 4, 1.4, 360, 0.55)]
const SNOW_UNDER = [E2_TOP.front, E3_TOP.front, up(ES.front.slice(0, 22), 3.6)].map((pts) => band(pts, 0.4, -1.4)).join('')
const SNOW_JOINT = snowBand(samples(16).map((t) => P(lerp(PX[0], PX[1], t), PD[0], BASE3)), 0.6, 2.2, 370) + snowBand(samples(10).map((t) => P(PX[1], lerp(PD[0], PD[1], t), BASE3)), 0.4, 1.6, 371)
const SNOW_SILLS = ([[F3E, BAYS3_E], [F3, BAYS3]] as [Face, number[]][]).map(([f, bays], k) => [0, 2].map((w) => {
  const c = (bays[w] + bays[w + 1]) / 2
  const half = WINDOW3.w / 2 + 1
  return snowBand(samples(6).map((t) => f(lerp(c - half, c + half, t), SILL3 - 0.6)), 0.2, 0.7, k * 10 + w + 380)
}).join('')).join('')
const SNOW_DRIFT = shape([...samples(30).map((t, i): Pt => SKIRT_S(lerp(L - 14, R + 17, t), 427.4 - noise(i + 390) * 1.4)), SKIRT_S(R + 17, 428.6), SKIRT_S(L - 14, 428.6)])

function SnowDepth({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 3)}>
      <path d={SNOW_UNDER} fill="#8C9CB4" opacity={0.45} />
      <path d={SNOW_LUMPS.join('')} fill={SNOW_SHADE} transform="translate(0.2 0.7)" />
      <path d={SNOW_LUMPS.join('')} fill={SNOW} />
      <path d={SNOW_JOINT} fill={SNOW} />
      <path d={SNOW_SILLS} fill={SNOW} />
      <path d={SNOW_DRIFT} fill={SNOW} opacity={0.9} />
    </g>
  )
}

/*
 * Barquinho de pesca amarrado debaixo do Sōsei, na sombra entre os pés-direitos: o casco de tábuas, a borda mais clara,
 * o remo deitado e o cabo até o pé mais próximo.
 */
const BOAT = south(64)
const BOAT_SHAPE = {
  hull: draw(BOAT, ['M', [568, 430.2], 'C', [574, 431.6], [592, 431.8], [602, 431], 'L', [605, 429.4], 'C', [592, 430], [580, 430], [566, 428.6], 'Z']),
  rim: draw(BOAT, ['M', [566, 428.6], 'C', [580, 430], [592, 430], [605, 429.4]]),
  ribs: [573, 580, 587, 594].map((u) => draw(BOAT, ['M', [u, 429.8], 'L', [u + 0.3, 431.2]])).join(''),
  oar: draw(BOAT, ['M', [571, 429.4], 'L', [600, 428.6]]),
  rope: draw(BOAT, ['M', [602, 429.6], 'Q', [606, 432], [610, 427]]),
}

function Boat({ s }: { s: Season }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={BOAT_SHAPE.hull} fill={shade(wood, 0.42)} />
      <path d={BOAT_SHAPE.ribs} stroke={shade(wood, 0.3)} strokeWidth={0.35} />
      <path d={BOAT_SHAPE.rim} fill="none" stroke={shade(wood, 0.75)} strokeWidth={0.5} />
      <path d={BOAT_SHAPE.oar} stroke={shade(wood, 0.6)} strokeWidth={0.45} strokeLinecap="round" />
      <path d={BOAT_SHAPE.rope} fill="none" stroke="#6A5A40" strokeWidth={0.25} />
    </g>
  )
}

const WEST_PILES = [L - 28, L - 21]
// Pedra de canto da plataforma, mais alta que as vizinhas, e a água batendo na beira das pedras e dos pés.
const CORNER_STONE = {
  south: quad(SKIRT_S, R + 6, R + 17, 426.9, 432),
  east: quad(SKIRT_E, -17, -7, 426.9, 432),
  edge: line([SKIRT_S(R + 6, 427.2), SKIRT_S(R + 17, 427.2), SKIRT_E(-7, 427.2)]) + vline(SKIRT_S, R + 17, 427.2, 431.6),
}
const LAPPING = each(26, (i) => {
  const u = lerp(L - 30, R + 16, noise(i + 610))
  return hline(SKIRT_S, u, u + 2 + noise(i + 611) * 5, 432.4 + noise(i + 612) * 0.6)
}) + each(10, (i) => {
  const d = lerp(-16, DEEP + 16, noise(i + 613))
  return hline(SKIRT_E, d, d + 2 + noise(i + 614) * 4, 432.4 + noise(i + 615) * 0.6)
})
/*
 * Sombras que o corpo de cima joga nos telhados de baixo, desenhadas sobre a própria superfície (a, t) de cada água:
 * a faixa logo abaixo da base do terceiro andar e a cunha do lado leste, longe do sol.
 */
const onSurface = (S: Surface, a0: number, a1: number, t0: number, t1: number, skew = 0) => shape([
  ...samples(16).map((a) => S(lerp(a0, a1, a), t1)),
  ...samples(16).map((a) => S(lerp(a1, a0, a) + skew, t0)),
])
const R2_TOP_SHADOW = onSurface(R2[1], 0.5, 0.92, 0.82, 1, 0.04) + onSurface(R2[0], 0, 0.85, 0.6, 1, 0.05)
const R2_TOP_SHADOW_SOFT = onSurface(R2[1], 0.52, 0.96, 0.7, 1, 0.08) + onSurface(R2[0], 0, 1, 0.4, 1, 0.1)
/*
 * Remendos de kokera: trechos de tábuas trocadas há pouco, mais claras e ainda sem musgo, que seguem as fiadas. Cada
 * um é um retalho da superfície com as próprias juntas.
 */
const patch = (S: Surface, a0: number, t0: number, w: number, h: number) => onSurface(S, a0, a0 + w, t0, t0 + h) +
  each(5, (i) => line([S(a0 + (i + 0.5) * w / 5, t0), S(a0 + (i + 0.5) * w / 5, t0 + h * 0.5)]))
const R2_PATCHES = patch(R2[1], 0.16, 0.3, 0.07, 0.08) + patch(R2[1], 0.62, 0.12, 0.05, 0.06) + patch(R2[0], 0.3, 0.4, 0.12, 0.07)
const R3_PATCHES = patch(R3[1], 0.3, 0.22, 0.06, 0.08) + patch(R3[0], 0.55, 0.3, 0.12, 0.08)
const Patches = ({ d, s }: { d: string; s: Season }) => <path d={d} fill={shade(PALETTE.roof[s], 1.35)} stroke={shade(PALETTE.roof[s], 0.8)} strokeWidth={0.3} opacity={1 - on(s, 3)} />

// Juntas da capa de cada espiga: tiras curtas atravessadas, mais apertadas perto do topo.
const ridgeJoints = (S: Surface, a: number, n: number) => each(n, (i) => {
  const [x, y] = S(a, ((i + 1) / (n + 1)) ** 0.8)
  return line([[x - 1, y + 0.2], [x + 1, y - 0.2]])
})
const R2_RIDGE_JOINTS = ridgeJoints(R2[1], 0, 9) + ridgeJoints(R2[1], 1, 9) + ridgeJoints(R2[0], 1, 6)
const R3_RIDGE_JOINTS = ridgeJoints(R3[1], 0, 7) + ridgeJoints(R3[1], 1, 7) + ridgeJoints(R3[0], 1, 5)
const JOIST_ENDS = samples(22).map((t) => lerp(L - 28, R + 10, t))

/*
 * Pé das espigas: a peça de madeira que arremata cada espiga junto do beiral, enrolada para fora como um chifre, com a
 * aresta dourada. side diz para que lado ela abre.
 */
// [pé, lado, tamanho]: a do canto do fundo, mais longe e de perfil, sai menor.
type HipEnd = [Pt, number, number]
const R2_HIP_ENDS: HipEnd[] = [[R2[1](0, 0), -1, 1], [R2[1](1, 0), 1, 1], [R2[0](1, 0), 1, 0.6]]
const R3_HIP_ENDS: HipEnd[] = [[R3[1](0, 0), -1, 1], [R3[1](1, 0), 1, 1], [R3[0](1, 0), 1, 0.6]]
const HIP_END = 'M-1.6 0.4C-1.4 -1.2 -0.2 -2.4 1.6 -2.8C1.2 -2 1 -1.2 1.4 -0.4C0.6 -0.2 -0.6 0.2 -1.6 0.4Z'
const HIP_END_EDGE = 'M-1.4 -0.6C-1 -1.6 0 -2.3 1.4 -2.6'

function HipEnds({ ends, k, s }: { ends: HipEnd[]; k: number; s: Season }) {
  return (
    <g>
      {ends.map(([[x, y], side, size], i) => (
        <g key={i} transform={`translate(${num(x)} ${num(y)}) scale(${num(side * k * size)} ${num(k * size)})`}>
          <path d={HIP_END} fill={shade(PALETTE.roof[s], 0.5)} />
          <path d={HIP_END_EDGE} fill="none" stroke={PALETTE.gold[s]} strokeWidth={0.35} />
          <path d={HIP_END} fill={SNOW} opacity={on(s, 3) * 0.85} transform="translate(0 -0.4) scale(0.9 0.5)" />
        </g>
      ))}
    </g>
  )
}

// Chapa dourada na ponta de cada viga de canto (sumigi-kanagu), em escudo, com a roseta no meio.
function CornerPlates({ tips, k, s }: { tips: Pt[]; k: number; s: Season }) {
  return (
    <g>
      {tips.map(([x, y], i) => (
        <g key={i} transform={`translate(${num(x)} ${num(y + 0.6 * k)}) scale(${num(k)})`}>
          <path d="M-1.2 -0.9H1.2V0.7L0 1.9L-1.2 0.7Z" fill={PALETTE.gold[s]} stroke={PALETTE.goldShade[s]} strokeWidth={0.2} />
          <path d="M-0.9 -0.6H0.9" stroke={PALETTE.goldLight[s]} strokeWidth={0.3} />
          <path d={blob([0, 0.3], 0.45, 0.45, i, 0.1)} fill={PALETTE.goldShade[s]} />
        </g>
      ))}
    </g>
  )
}

// Sōsei: no vão da direita, a persiana de bambu baixada até o meio no verão, contra o sol da tarde.
const SOSEI_MISU: Pt = [604.4, 625.6]
const SOSEI_DROP = 410.5

function SoseiScreens({ s }: { s: Season }) {
  const [a, b] = SOSEI_MISU
  return (
    <g opacity={on(s, 1)}>
      <path d={quad(SS, a, b, SOSEI_BEAM + 0.4, SOSEI_DROP)} fill="#C4AC78" opacity={0.9} />
      <path d={each(12, (i) => hline(SS, a + 0.4, b - 0.4, SOSEI_BEAM + 2 + i * 0.7))} stroke="#8E7646" strokeWidth={0.22} />
      <path d={quad(SS, a, b, SOSEI_BEAM + 0.4, SOSEI_BEAM + 1.8) + vline(SS, a + 0.5, SOSEI_BEAM + 1.8, SOSEI_DROP) + vline(SS, b - 0.5, SOSEI_BEAM + 1.8, SOSEI_DROP)} fill="#2E3A2C" stroke="#2E3A2C" strokeWidth={0.5} />
      <path d={hline(SS, a, b, SOSEI_DROP)} stroke="#6A5432" strokeWidth={0.5} />
      <path d={[0.3, 0.7].map((t) => draw(SS, ['M', [lerp(a, b, t), SOSEI_BEAM + 1.8], 'L', [lerp(a, b, t), SOSEI_DROP + 3.2]])).join('')} stroke="#8A2E2C" strokeWidth={0.35} />
    </g>
  )
}

/*
 * Sombras que dão volume à fachada sul. O sol da tarde vem de sudoeste, atrás e à esquerda de quem olha: o que fica à
 * frente de uma parede projeta nela uma sombra deslocada para a direita e para baixo, tanto mais quanto mais à frente
 * estiver. SUN_DROP é quanto a sombra desce por px de distância (o sol alto do verão derruba mais) e SUN_SLIDE quanto
 * ela anda para a direita. No inverno nublado sobra só o escuro do canto junto ao piso.
 */
const SUN_DROP = [0.5, 0.75, 0.36, 0.5]
const SUN_SLIDE = 0.55
const WALL_SHADE = [0.4, 0.55, 0.5, 0.08]
// A face onde cai a sombra do que está gap px à frente da parede f.
const onWall = (f: Face, gap: number, s: Season): Face => (u, y) => f(u + gap * SUN_SLIDE, y + gap * SUN_DROP[s])
// Faixa de sombra à direita de cada pilar, que sai depth px da parede.
const postShadows = (f: Face, bays: number[], w: number, depth: number, y0: number, y1: number, s: Season) =>
  bays.map((u) => quad(f, u + w / 2, u + w / 2 + depth * SUN_SLIDE * 1.6, y0 + depth * SUN_DROP[s], y1)).join('')
const FLOORS = [
  { wall: quad(S0, L, R, top2, 361), rail: { at: 1 - OUT2, f: S0, from: L - OUT2 + 1, to: R + OUT2 - 1, ys: RAIL2, step: 19, struts: [0.5] }, bays: POSTS2, post: POST2, top: top2, base: 361 },
  { wall: quad(F3, X3[0], X3[1], top3, floor3), rail: { at: 1 - OUT3, f: F3, from: PX[0] + 1, to: PX[1] - 1, ys: RAIL3, step: 12, struts: [] }, bays: BAYS3, post: POST3, top: top3, base: floor3 },
]

function WallShadows({ s, k }: { s: Season; k: 0 | 1 }) {
  const def = useDef()
  const { wall, rail, bays, post, top, base } = FLOORS[k]
  const r = railing(onWall(rail.f, -rail.at, s), rail.from, rail.to, rail.ys, rail.step, rail.struts)
  const tint = SHADE_TINT[s]
  return (
    <g clipPath={def.url(`kk-pav-wall-shadow-${k}`)}>
      <defs>
        <clipPath id={def.id(`kk-pav-wall-shadow-${k}`)}><path d={wall} /></clipPath>
        <linearGradient id={def.id(`kk-pav-wall-ao-${k}`)} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tint} stopOpacity={0} />
          <stop offset="1" stopColor={tint} stopOpacity={0.9} />
        </linearGradient>
      </defs>
      {/* O guarda-corpo da varanda e os pilares que saem da parede; embaixo, o escuro do canto onde a parede encontra o piso. */}
      <g opacity={WALL_SHADE[s]}>
        <path d={r.posts + r.rails} fill={tint} />
        <path d={r.struts} stroke={tint} strokeWidth={0.55} />
        <path d={postShadows(rail.f, bays, post, 2.2, top, base, s)} fill={tint} />
      </g>
      <path d={quad(rail.f, bays[0], bays[bays.length - 1], base - 5, base)} fill={def.url(`kk-pav-wall-ao-${k}`)} opacity={0.5} />
    </g>
  )
}

/*
 * Sombras do pavilhão fora dele: a faixa escura na água ao pé da plataforma e do Sōsei, onde a luz não entra por baixo
 * do assoalho, e a sombra do corpo e dos beirais caindo para nordeste com o sol da tarde, na margem e na água à
 * direita, em duas camadas (o miolo e a penumbra). No inverno nublado quase some.
 */
const CAST = [0.3, 0.42, 0.36, 0.1]
const CONTACT = `M584 432H${num(R + 16)}L${num(R + 16)} 436.4Q${num((584 + R) / 2)} 437.6 584 435.6Z`
const CAST_CORE = blob([892, 428.6], 40, 4.6, 520, 0.12, -9)
const CAST_SOFT = blob([898, 428], 56, 7.6, 530, 0.15, -9)

function Shadows({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={CAST_SOFT} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.4} />
      <path d={CAST_CORE} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.7} />
      <path d={CONTACT} fill={def.url('kk-pav-shadow')} opacity={0.4 + CAST[s]} />
    </g>
  )
}

export function Pavilion({ s }: { s: Season }) {
  return (
    <g>
      <Defs s={s} />
      <Shadows s={s} />
      <Sosei s={s} />
      <Footing s={s} />
      <GroundFloor s={s} />
      <Veranda s={s} />
      <Corbels s={s} />
      <UpperFloor s={s} />
      <WallShadows s={s} k={0} />
      <Balcony s={s} />
      <GreatEaves s={s} />
      <GreatRoof s={s} />
      <TopFloor s={s} />
      <CrownEaves s={s} />
      <Crown s={s} />
      <Phoenix s={s} />
      <Litter s={s} />
      <SnowDepth s={s} />
      <SeasonLight s={s} />
      <Life s={s} />
    </g>
  )
}

/*
 * O lampejo na folha: de tempos em tempos uma faixa de sol escorrega pela fachada dourada, como quando a luz passa entre
 * as nuvens, e as quinas mais acesas cintilam. Fica fora do pavilhão espelhado: o reflexo na água tem filtro e não anima.
 */
const GLEAM = [0.3, 0.55, 0.45, 0.22]
const GLEAM_CLIP = MIRRORS.map((m) => m.clip).join('')

/*
 * O sol no ouro. Onde a luz volta direto para quem olha, a folha estoura numa estrela; e o ouro aceso transborda num halo
 * sobre o céu e a mata em volta. No verão o sol alto acende a fênix e as quinas de cima; na tarde baixa do outono, o
 * guarda-corpo e a quina do segundo andar; a bruma da primavera abranda tudo; no inverno nublado quase nada.
 */
const SUN_GLINTS: { at: Pt; r: number; shown: number[] }[] = [
  { at: add(FOOT, [10 * PHOENIX_K, -22.4 * PHOENIX_K]), r: 8, shown: [0.45, 1, 0.45, 0.12] },
  { at: E3_CORNERS[0][1], r: 6, shown: [0.35, 0.85, 0.3, 0.08] },
  { at: RAIL3_S(PX[0] + 1, NEWEL_TOP), r: 7, shown: [0.35, 0.75, 0.7, 0.08] },
  { at: RAIL2_S(L - OUT2, RAIL2[0] - 0.6), r: 10, shown: [0.45, 0.55, 1, 0.12] },
  { at: S0(L + 0.4, 330), r: 5, shown: [0.25, 0.45, 0.85, 0.06] },
  { at: DECK2_S(L + 64, 360.2), r: 4, shown: [0.2, 0.4, 0.75, 0.05] },
]
const BLOOM = [0.22, 0.34, 0.36, 0.08]
// Estrela: as pontas compridas na horizontal e na vertical, as curtas nas diagonais, finas como de um brilho na lente.
const ray = (len: number, w: number, a: number) => {
  const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
  const p = (u: number, v: number) => `${num(u * c - v * s)} ${num(u * s + v * c)}`
  return `M${p(-len, 0)}Q${p(0, -w)} ${p(len, 0)}Q${p(0, w)} ${p(-len, 0)}Z`
}
const star = (r: number) => ray(r * 3.2, r * 0.16, 0) + ray(r * 2.2, r * 0.14, 90) + ray(r * 1.2, r * 0.1, 45) + ray(r * 1.2, r * 0.1, -45)

export function PavilionGleam({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g className="place-day" pointerEvents="none">
      <defs>
        <clipPath id={def.id('kk-pav-gleam-clip')}><path d={GLEAM_CLIP} clipRule="evenodd" /></clipPath>
        <linearGradient id={def.id('kk-pav-gleam')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={PALETTE.goldLight[s]} stopOpacity={0} />
          <stop offset=".5" stopColor="#FFFDF0" stopOpacity={1} />
          <stop offset="1" stopColor={PALETTE.goldLight[s]} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('kk-pav-bloom')}>
          <stop offset="0" stopColor={PALETTE.goldLight[s]} stopOpacity={0.9} />
          <stop offset=".6" stopColor={PALETTE.goldLight[s]} stopOpacity={0.3} />
          <stop offset="1" stopColor={PALETTE.goldLight[s]} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kk-pav-halo')}>
          <stop offset="0" stopColor="#FFFDF0" stopOpacity={0.85} />
          <stop offset=".35" stopColor={PALETTE.goldLight[s]} stopOpacity={0.35} />
          <stop offset="1" stopColor={PALETTE.goldLight[s]} stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* O halo do ouro aceso, um por andar dourado. */}
      <g opacity={BLOOM[s]}>
        <ellipse cx={736} cy={340} rx={128} ry={34} fill={def.url('kk-pav-bloom')} />
        <ellipse cx={734} cy={268} rx={66} ry={26} fill={def.url('kk-pav-bloom')} />
      </g>
      <g clipPath={def.url('kk-pav-gleam-clip')} opacity={GLEAM[s]}>
        {/* Uma faixa larga e mansa e, logo atrás, uma fina e viva. */}
        <path className="kk-pav-gleam" d="M590 236H624L590 372H556Z" fill={def.url('kk-pav-gleam')} />
        <path className="kk-pav-gleam" d="M574 236H581L547 372H540Z" fill={def.url('kk-pav-gleam')} />
      </g>
      {SUN_GLINTS.map(({ at: [x, y], r, shown }, k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)})`} opacity={shown[s]}>
          <circle r={r * 1.7} fill={def.url('kk-pav-halo')} />
          <g className="kk-pav-star" style={{ animationDelay: `${num(noise(k + 1950) * -6)}s`, animationDuration: `${num(4 + noise(k + 1951) * 3)}s` }}>
            <path d={star(r)} fill="#FFFDF4" />
            <circle r={r * 0.2} fill="#FFFFFF" />
          </g>
        </g>
      ))}
      <g opacity={SPARKLE[s]}>
        {SPARKLES.map(([p, r], k) => (
          <path key={k} className="kk-gold-spark" d={sparkle(p, r * 1.8)} fill="#FFFDF2" style={{ animationDelay: `${num(noise(k + 1900) * -7)}s`, '--spark': `${num(5 + noise(k + 1901) * 4)}s` } as CSSProperties} />
        ))}
      </g>
    </g>
  )
}
