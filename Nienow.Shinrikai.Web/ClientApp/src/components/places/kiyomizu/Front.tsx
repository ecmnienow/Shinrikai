import type { CSSProperties } from 'react'
import { add, angleOf, at, blob, frame, noise, num, polar, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { limb } from '../kinkakuji/trees'
import { PALETTE, SNOW, SNOW_SHADE, on, type Season } from './layout'

/**
 * Primeiro plano do Kiyomizu-dera: o que está colado em quem olha, de pé no palco do Okunoin, e emoldura o Hondō. No
 * alto à direita, a ponta do beiral de casca de hinoki do próprio Okunoin, com os caibros por baixo e a lanterna de
 * bronze pendurada, e os galhos de bordo (iroha-momiji) que entram por trás dele e descem pela borda direita, com as
 * folhas de sete lobos serrilhados desenhadas uma a uma, em duas camadas, umas contra a luz. No alto à esquerda, mais
 * ralo, um galho de cerejeira (somei-yoshino). No canto de baixo à direita, a quina do guarda-corpo (kōran) do palco do
 * Okunoin, com o pilar de giboshi de bronze, e as tábuas do piso; no de baixo à esquerda, a lanterna de pedra musgosa
 * (Kasuga-dōrō) com a nanten atrás, a moita de azaleia, a touceira de hagi e a beira do terraço.
 * O salão e o palco (x 380 a 1060, y 90 a 600), a cascata Otowa (x 680 a 900, y 582 a 704) e o pagode (x 150 a 310,
 * y 130 a 345) ficam livres: free() corta o que entraria na frente deles.
 *
 * Primavera: a cerejeira em flor com o mejiro bebendo o néctar, o bordo brotando verde-novo com as pontas avermelhadas
 * e os cachinhos de flores vinho, a azaleia florida, pétalas no chão. Verão: ao-momiji verde luminoso com as sâmaras
 * rosadas, a cerejeira de folhas serrilhadas, a cigarra no galho e a libélula pousada no giboshi, a nanten em flor.
 * Outono: carmim, laranja e ouro, o hagi florido, folhas no piso e o yamagara no galho. Inverno: galhos nus com neve em
 * cima de cada ramo, pingentes e gotas, as gemas, as bagas vermelhas da nanten e os pardais arrepiados no guarda-corpo.
 * O sol vem do alto, de trás e da esquerda de quem olha: as faces viradas para cá e para a esquerda pegam a luz.
 */

// Cores próprias por estação (primavera, verão, outono, inverno): mais escuras e saturadas que as do fundo.
const BARK = PALETTE.bark.map((c) => shade(c, 0.74))
const BARK_DARK = PALETTE.bark.map((c) => shade(c, 0.4))
const BARK_LIGHT = PALETTE.bark.map((c) => shade(c, 1.5))
const MOSS = PALETTE.moss.map((c) => shade(c, 0.86))
const MOSS_DARK = PALETTE.moss.map((c) => shade(c, 0.52))
const MOSS_LIGHT = ['#B8DA6C', '#8CBA4E', '#A8B05A', '#8EA27A']
const LICHEN = ['#C4CCAC', '#B8C4A0', '#C8C4A4', '#D2D8D4']
const WOOD = PALETTE.wood.map((c) => shade(c, 0.86))
const WOOD_LIGHT = PALETTE.woodLight.map((c) => shade(c, 0.92))
const WOOD_DARK = PALETTE.woodDark.map((c) => shade(c, 0.8))
const STONE = PALETTE.stone.map((c) => shade(c, 0.8))
const STONE_DARK = PALETTE.stoneDark.map((c) => shade(c, 0.72))
// Bronze velho do giboshi e da lanterna, com o azinhavre (rokushō) nas reentrâncias.
const BRONZE = ['#5E5238', '#564A32', '#62502E', '#525048']
const BRONZE_LIGHT = ['#A89462', '#A08C58', '#B49456', '#9C9684']
const PATINA = ['#5E9484', '#528A7A', '#5C8A74', '#6C968E']
const ICE = '#DCE8F0'
// Folhas de bordo caídas no outono: carmim, laranja e ouro.
const FALLEN = ['#A82014', '#DC521A', '#E8A42C']

const rad = (deg: number) => (deg * Math.PI) / 180
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const towards = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const mid = (a: Pt, b: Pt) => towards(a, b, 0.5)
// Trecho suave pelos pontos (eles viram controles e a curva passa pelos meios), sem o M; ps tem 3 ou mais pontos.
const through = (ps: Pt[]) =>
  ps.slice(1, -1).map((p, i) => `Q${pt(p)} ${pt(i === ps.length - 3 ? ps[ps.length - 1] : mid(p, ps[i + 2]))}`).join('')
const smooth = (ps: Pt[]) => `M${pt(ps[0])}${through(ps)}`
const line = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
const poly = (ps: Pt[]) => `${line(ps)}Z`
// Traço de comprimento zero: com strokeLinecap round vira um ponto redondo, e centenas cabem num path só.
const fleck = ([x, y]: Pt) => `M${num(x)} ${num(y)}h.01`
const dot = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`
// Ponto no sistema da folha: x ao longo do eixo que aponta para deg, y de través.
const local = (c: Pt, deg: number, x: number, y: number): Pt => add(c, add(polar(x, deg), polar(y, deg + 90)))
// Ponto em coordenadas polares (ângulo a, raio r·k) no sistema da folha ou da flor, achatado de través por tilt: a
// folha virada de lado para quem olha fica estreita.
const fan = (c: Pt, r: number, deg: number, tilt: number) => (a: number, k: number) => pt(local(c, deg, r * k * Math.cos(rad(a)), r * k * Math.sin(rad(a)) * tilt))
// Folha em lente da base c até a ponta em deg, com meia largura w.
const lens = (c: Pt, len: number, deg: number, w: number, belly = 0.45) =>
  `M${pt(c)}Q${pt(local(c, deg, len * belly, -w))} ${pt(local(c, deg, len, 0))}Q${pt(local(c, deg, len * belly, w))} ${pt(c)}Z`
// Mistura de duas cores #RRGGBB: os galhos de trás somem um pouco na névoa.
const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('')}`
// Ponto sorteado dentro de uma elipse.
const inside = ([x, y]: Pt, rx: number, ry: number, seed: number): Pt => {
  const d = Math.sqrt(noise(seed + 1))
  return [x + Math.cos(noise(seed) * 2 * Math.PI) * rx * d, y + Math.sin(noise(seed) * 2 * Math.PI) * ry * d]
}

// Onde a moldura não entra (x0, y0, x1, y1, com uma folga): o salão com o palco, a cascata Otowa e o pagode.
const KEEP_OUT = [[372, 86, 1064, 606], [674, 576, 906, 710], [144, 124, 316, 350]]
const free = ([x, y]: Pt, pad = 0) => !KEEP_OUT.some(([x0, y0, x1, y1]) => x > x0 - pad && x < x1 + pad && y > y0 - pad && y < y1 + pad)

/*
 * Folha do iroha-momiji: sete lobos compridos e fundos (ângulo a partir do eixo e comprimento relativo), os dois de
 * baixo curtos e virados para trás, cada um com a borda de serrilha dupla. TEETH é o perfil de meia borda de um lobo, do
 * seio até perto da ponta: [fração da meia largura angular, fração do comprimento]; cada par é um dente e o entalhe.
 */
const LOBES: Pt[] = [[-128, 0.4], [-86, 0.7], [-43, 0.93], [0, 1], [43, 0.93], [86, 0.7], [128, 0.4]]
const TEETH: Pt[] = [[1, 0.4], [1.14, 0.57], [0.74, 0.6], [0.82, 0.77], [0.4, 0.82]]
const mapleLeaf = (c: Pt, r: number, deg: number, tilt = 1) => {
  const p = fan(c, r, deg, tilt)
  return `M${pt(c)}${LOBES.map(([a, k], i) => {
    const w = 9 + 5 * k
    const side = (sign: number) => TEETH.map(([o, f]) => p(a + sign * w * o, k * f))
    return `L${[...side(-1), p(a, k), ...side(1).reverse()].join('L')}${i < 6 ? `L${p((a + LOBES[i + 1][0]) / 2, 0.24)}` : ''}`
  }).join('')}Z`
}
// A mesma folha sem a serrilha, para os galhos de trás (menores, na névoa) e as folhas secas e caídas.
const mapleSimple = (c: Pt, r: number, deg: number, tilt = 1) => {
  const p = fan(c, r, deg, tilt)
  return `M${pt(c)}${LOBES.map(([a, k], i) => `Q${p(a - 11, k * 0.55)} ${p(a, k)}Q${p(a + 11, k * 0.55)} ${i < 6 ? p((a + LOBES[i + 1][0]) / 2, 0.3) : pt(c)}`).join('')}Z`
}
// Nervuras: uma por lobo, todas saindo do pecíolo.
const leafVeins = (c: Pt, r: number, deg: number, tilt = 1) => LOBES.map(([a, k]) => `M${pt(c)}L${fan(c, r, deg, tilt)(a, k * 0.84)}`).join('')
// Sâmara do bordo: as duas sementes coladas no cabinho e as asas abertas em V, com a nervura grossa na borda de fora.
const samara = (p: Pt, k: number, deg: number) => [-1, 1].map((side) => {
  const nut = add(p, polar(1.9 * k, deg + side * 55))
  return { nut: dot(nut, 1.3 * k), wing: lens(nut, 9.5 * k, deg + side * 60, 2.7 * k, 0.66), rib: `M${pt(nut)}Q${pt(add(nut, polar(5 * k, deg + side * 76)))} ${pt(add(nut, polar(9 * k, deg + side * 62)))}` }
})
// Folhas espalhadas nas três cores do outono (deitadas no piso, na pedra ou na terra); cada lugar leva o tamanho.
const leafPile = (spots: [Pt, number][], seed: number, tilt = 0.5) => [0, 1, 2].map((tone) =>
  spots.filter((_, k) => Math.floor(noise(seed + k) * 3) === tone).map(([c, r], k) => mapleSimple(c, r, noise(seed + k * 7 + tone) * 360, tilt)).join(''))

function FallenLeaves({ pile, s }: { pile: string[]; s: Season }) {
  return (
    <g opacity={on(s, 2)}>
      {pile.map((d, i) => <path key={i} d={d} fill={FALLEN[i]} />)}
    </g>
  )
}

/*
 * Folha da cerejeira: oval de base redonda e ponta comprida (acuminada), mais larga antes do meio, com a serrilha fina
 * na borda; a nervura do meio e as laterais em espinha.
 */
const cherryLeaf = (c: Pt, len: number, deg: number, tilt = 1) => {
  const half = (side: number) => samples(12).map((t, k) => local(c, deg, len * t, side * tilt * len * 0.3 * Math.sin(Math.PI * t ** 0.7) * (k % 2 ? 1.12 : 0.94)))
  return poly([...half(-1), ...half(1).reverse()])
}
const cherryRibs = (c: Pt, len: number, deg: number, tilt = 1) =>
  `M${pt(c)}L${pt(local(c, deg, len * 0.94, 0))}${[0.14, 0.26, 0.38, 0.5, 0.62, 0.74].flatMap((t) => [-1, 1].map((side) =>
    `M${pt(local(c, deg, len * t, 0))}L${pt(local(c, deg, len * (t + 0.13), side * tilt * len * 0.24 * Math.sin(Math.PI * (t + 0.13) ** 0.7)))}`)).join('')}`
// Flor da somei-yoshino vista de frente (face gira a flor, tilt a deita): cinco pétalas largas com o entalhe na ponta.
const blossom = (c: Pt, r: number, face: number, tilt: number) => {
  const p = fan(c, r, face, tilt)
  return [0, 72, 144, 216, 288].map((d) => `M${pt(c)}Q${p(d - 36, 0.72)} ${p(d - 13, 1)}L${p(d, 0.84)}L${p(d + 13, 1)}Q${p(d + 36, 0.72)} ${pt(c)}Z`).join('')
}
// Estames: os filetes abertos em leque a partir do miolo e as anteras amarelas na ponta de cada um.
const stamens = (c: Pt, r: number, face: number, tilt: number, seed: number) => {
  const p = fan(c, r, face, tilt)
  const tips = Array.from({ length: 11 }, (_, k) => p(k * 33 + noise(seed + k) * 20, 0.2 + noise(seed + k + 20) * 0.16))
  return { threads: tips.map((tip) => `M${pt(c)}L${tip}`).join(''), anthers: tips.map((tip) => `M${tip}h.01`).join('') }
}

// Borda de cima de um galho (a cúbica c, raio r0 a r1), onde a neve e o musgo assentam.
const topEdge = (c: Pt[], r0: number, r1: number) => samples(10).map((t): Pt => {
  const [x, y] = at(c, t)
  const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t)))
  const r = lerp(r0, r1, t) * (ny > 0 ? -0.85 : 0.85)
  return [x + nx * r, y + ny * r]
})
// Faixa ao longo de um galho entre as frações a e b do raio, contadas para baixo (negativas sobem): a sombra de baixo e o
// brilho de cima que dão volume de cilindro.
const limbBand = (c: Pt[], r0: number, r1: number, a: number, b: number) => {
  const side = (f: number) => samples(10).map((t): Pt => {
    const [x, y] = at(c, t)
    const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t)))
    const r = lerp(r0, r1, t) * f * (ny > 0 ? 1 : -1)
    return [x + nx * r, y + ny * r]
  })
  return poly([...side(a), ...side(b).reverse()])
}
// Neve pousada num galho: faixa sobre a borda de cima, grossa d no meio e afinando nas pontas, com o lombo irregular.
const branchSnow = (c: Pt[], r0: number, r1: number, d: number, seed = 0) => {
  const edge = topEdge(c, r0, r1)
  const lid = edge.map(([x, y], k): Pt => [x, y - d * (0.3 + 0.7 * Math.sin((Math.PI * k) / 10)) * (0.75 + noise(seed + k) * 0.5)]).reverse()
  return `${smooth(edge)}L${pt(lid[0])}${through(lid)}Z`
}
// Marcas de través ao longo de um galho: as lenticelas compridas da cerejeira, os anéis das cicatrizes do bordo.
const barkMarks = (c: Pt[], r0: number, r1: number, n: number, seed: number, len = 0.45) => Array.from({ length: n }, (_, k) => {
  const t = (k + noise(seed + k)) / n
  const [x, y] = at(c, t)
  const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t)))
  const r = lerp(r0, r1, t) * 0.8
  const u = noise(seed + k + 50) * 1.2 - 0.7
  return `M${num(x + nx * r * u)} ${num(y + ny * r * u)}l${num(nx * r * len * 2)} ${num(ny * r * len * 2 + (noise(seed + k + 9) - 0.5) * 1.6)}`
}).join('')
// Riscas ao comprido: as estrias verde-acinzentadas da casca lisa do bordo novo.
const barkGrain = (c: Pt[], r0: number, r1: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const t = noise(seed + k) * 0.86
  const u = (noise(seed + k + 30) - 0.5) * 1.5
  const p = (dt: number): Pt => {
    const [x, y] = at(c, t + dt)
    const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t + dt)))
    return [x + nx * lerp(r0, r1, t + dt) * u, y + ny * lerp(r0, r1, t + dt) * u]
  }
  return `M${pt(p(0))}Q${pt(p(0.04))} ${pt(p(0.06 + noise(seed + k + 60) * 0.06))}`
}).join('')

/*
 * Moldura. Cada galho (bough) entra pela borda do quadro e se bifurca em galhos menores (forks: a fração do galho onde
 * nascem, o rumo em graus e o comprimento); de todos saem os ramos finos que pendem em arco para reach, e em cada nó do
 * ramo put pendura as folhas (e as flores). Sobram os raminhos e esporões que ficam nus no inverno, com a gema na ponta,
 * a neve em cima de cada um, os pingentes embaixo e as gotas nas pontas. size dá a profundidade: os galhos de trás têm
 * folhas menores e esmaecidas na névoa (haze); o da frente, colado no canto, folhas grandes. twig é o comprimento base
 * do ramo: comprido e pendente no bordo, curto e nodoso na cerejeira.
 */
type Limb = { c: Pt[]; r: Pt; sprays: number; seed: number }
type Hang = (p: Pt, dir: number, id: number, node: number) => void
type Bough = { c: Pt[]; r: Pt; forks: [number, number, number][]; sprays: number; seed: number; size: number; haze: number; reach: Pt; twig: number }
const skeleton = ({ c, r, sprays, seed }: Limb, { size, reach, twig: span }: Bough, put: Hang) => {
  // O galho afina até virar o último ramo, que segue a direção dele.
  const tip = r[1] * 0.45
  const wood = [limb(c, r[0], tip)]
  const bare: string[] = []
  const buds: string[] = []
  const drops: string[] = []
  const snow = [branchSnow(c, r[0], tip, 2.8 * size, seed)]
  for (let j = 0; j < sprays; j++) {
    const last = j === sprays - 1
    const from = last ? c[3] : at(c, 0.14 + (0.8 * (j + noise(seed + j) * 0.8)) / sprays)
    const ang = last ? lerp(angleOf(c[2], c[3]), (reach[0] + reach[1]) / 2, 0.35) : lerp(reach[0], reach[1], noise(seed + j + 20))
    const full = span * (1 + noise(seed + j + 30) * 0.8) * size
    // O ramo que entraria na frente do salão ou do pagode fica mais curto, ou nem nasce.
    const len = [1, 0.6, 0.35].map((k) => full * k).find((l) => free(add(from, polar(l, ang)), 5))
    if (len === undefined) continue
    const twig: Pt[] = [from, add(from, polar(len * 0.35, ang - 40)), add(from, polar(len * 0.7, ang - 12)), add(from, polar(len, ang))]
    wood.push(limb(twig, 1.4 * size, 0.45))
    snow.push(branchSnow(twig, 1.4 * size, 0.45, 1.3 * size, seed + j * 11))
    for (const [node, u] of [0.3, 0.48, 0.66, 0.84, 1].entries()) {
      const p = at(twig, u)
      const { tx, ty } = frame(twig, Math.min(u, 0.99))
      const dir = angleOf([0, 0], [tx, ty])
      const id = seed * 10 + j * 97 + node * 13
      if (free(p, 13 * size)) put(p, dir, id, node)
      for (const d of [-35, 35]) {
        const spur = add(p, polar((5 + noise(id + 40 + d) * 6) * size, dir + d))
        const end = add(spur, polar((3 + noise(id + 44 + d) * 3) * size, dir + d * 1.8))
        if (!free(end, 2)) continue
        bare.push(`M${pt(p)}L${pt(spur)}L${pt(end)}`)
        buds.push(fleck(end))
      }
    }
    buds.push(fleck(twig[3]))
    if (noise(seed + j + 70) < 0.45) drops.push(dot(add(twig[3], [0, 2 * size]), 0.95 * size))
  }
  // Raminhos que sobem do galho e se bifurcam: a renda que fica contra o céu no inverno.
  for (const [k, t] of samples(12).slice(1, -1).entries()) {
    const p = at(c, t)
    const a = -90 + (noise(seed + k + 60) - 0.5) * 80
    const end = add(p, polar((10 + noise(seed + k + 61) * 12) * size, a))
    const fork = add(mid(p, end), polar((5 + noise(seed + k + 62) * 5) * size, a + (k % 2 ? 40 : -40)))
    if (!free(end, 2) || !free(fork, 2)) continue
    bare.push(`M${pt(p)}L${pt(end)}M${pt(mid(p, end))}L${pt(fork)}`)
    buds.push(fleck(end) + fleck(fork))
  }
  const knots = [0.22, 0.5, 0.74].map((t, k) => ({ at: at(c, t + (noise(seed + k + 75) - 0.5) * 0.1), r: lerp(r[0], tip, t) }))
  return {
    origin: c[0],
    // Os nós engrossam o galho onde um ramo velho caiu; a cicatriz fica como um anel no meio.
    wood: wood.join('') + knots.map((k, i) => blob(k.at, k.r * 1.25, k.r * 1.08, seed + i * 5 + 76, 0.2)).join(''),
    scars: knots.map((k) => dot(k.at, k.r * 0.42)).join(''),
    bare: bare.join(''),
    buds: buds.join(''),
    drops: drops.join(''),
    snow: snow.join(''),
    shadow: limbBand(c, r[0], tip, 0.15, 1),
    gleam: limbBand(c, r[0], tip, -0.9, -0.45),
    grain: barkGrain(c, r[0], tip, Math.round(r[0] * 5), seed + 95),
    marks: barkMarks(c, r[0], tip, Math.round(r[0] * 6), seed + 97, 0.3),
    moss: r[0] < 5 ? '' : topEdge(c, r[0], tip).slice(0, 7).filter((_, k) => noise(seed + k + 85) < 0.7).map((p, k) => blob(add(p, [0, 0.8]), 4 + noise(seed + k + 86) * 5, 1.2 + noise(seed + k + 87), seed + k * 3 + 88, 0.5)).join(''),
    icicles: samples(8).slice(1, -1).filter((_, k) => noise(seed + k + 80) < 0.4).map((t, k) => {
      const [x, y] = add(at(c, t), [0, lerp(r[0], tip, t) * 0.8])
      const len = (4 + noise(seed + k + 81) * 10) * size
      return `M${num(x - 1.2 * size)} ${num(y)}L${num(x)} ${num(y + len)}L${num(x + 1.2 * size)} ${num(y)}Z`
    }).join(''),
  }
}
// Os galhos de um bough: o principal e os das bifurcações, cada um com o esqueleto e o que dress pendurou nele.
const grow = <T,>(b: Bough, dress: (b: Bough) => { put: Hang; done: () => T }) =>
  [{ c: b.c, r: b.r, sprays: b.sprays, seed: b.seed }, ...b.forks.map(([t, ang, len], k): Limb => {
    const from = at(b.c, t)
    const bend = (noise(b.seed + k + 900) - 0.5) * 50
    const r0 = lerp(b.r[0], b.r[1], t) * 0.66
    return {
      c: [from, add(from, polar(len * 0.35, ang - bend)), add(from, polar(len * 0.7, ang - bend * 0.2)), add(from, polar(len, ang + bend * 0.6))],
      r: [r0, r0 * 0.5],
      sprays: Math.max(2, Math.round(len / (b.twig * b.size * 1.1))),
      seed: b.seed + 500 + k * 71,
    }
  })].map((l) => {
    const kit = dress(b)
    return { ...skeleton(l, b, kit.put), ...kit.done() }
  })
// O galho inteiro balança de leve em volta de onde entra no quadro; cada bifurcação, um pouco mais, em volta da própria base.
const swayStyle = ([x, y]: Pt, i: number): CSSProperties => ({ transformOrigin: `${num(x)}px ${num(y)}px`, animationDuration: `${7 + (i % 5) * 1.7}s`, animationDelay: `${-i * 2.3}s` })

/*
 * Bordo-japonês (iroha-momiji) do canto de cima à direita. As folhas nascem aos pares, opostas, viradas para baixo como
 * num ramo que pende, três na ponta; ficam em duas camadas: a de trás, na sombra da copa, nos tons fundos, e a da frente
 * nos tons acesos, com a sombra dela caindo na de trás; as do último tom são as que o sol atravessa, mais claras e meio
 * transparentes. Verde-novo de pontas avermelhadas e cachinhos de flores vinho na primavera, verde luminoso com as
 * sâmaras rosadas no verão, carmim, laranja e ouro no outono; no inverno ficam umas poucas folhas secas, enroladas.
 */
const MAPLE_TONES = [
  ['#6E922C', '#1C5220', '#7A1410', '#4A3A36'],
  ['#88AE34', '#2A6C26', '#A41A12', '#4A3A36'],
  ['#A6C840', '#3E8E2E', '#CC2C16', '#4A3A36'],
  ['#C2DA54', '#5CAA38', '#E6541A', '#4A3A36'],
  ['#D69C4E', '#86C644', '#F09C22', '#4A3A36'],
  ['#E4EC84', '#B6E666', '#F8C446', '#4A3A36'],
]
const MAPLE_STEM = ['#B8463A', '#7A8A36', '#A8301E', '#6A5048']
const MAPLE_VEIN = ['#5E7E26', '#1A4A1C', '#6E100C', '#3A2E2A']
const SAMARA = ['#C8402E', '#D8707A', '#9A6A40', '#8A6A40']
const MAPLE_BOUGHS: Bough[] = [
  { c: [[1296, 168], [1236, 140], [1180, 166], [1104, 128]], r: [5, 1.6], forks: [[0.45, 200, 60], [0.7, 120, 44]], sprays: 7, seed: 280, size: 0.7, haze: 0.34, reach: [96, 140], twig: 32 },
  { c: [[1206, -12], [1166, 26], [1112, 20], [1040, 58]], r: [4.4, 1.4], forks: [[0.5, 150, 50], [0.25, 110, 46]], sprays: 7, seed: 300, size: 0.72, haze: 0.3, reach: [96, 140], twig: 32 },
  { c: [[1300, 236], [1236, 178], [1160, 152], [1074, 74]], r: [10, 2.6], forks: [[0.3, 248, 92], [0.42, 120, 60], [0.55, 158, 72], [0.76, 214, 78]], sprays: 12, seed: 340, size: 1, haze: 0, reach: [92, 150], twig: 34 },
  { c: [[1300, 288], [1262, 318], [1236, 392], [1246, 488]], r: [8, 2.2], forks: [[0.2, 200, 70], [0.35, 164, 86], [0.55, 130, 56], [0.7, 150, 62]], sprays: 10, seed: 380, size: 1.05, haze: 0, reach: [110, 186], twig: 34 },
  { c: [[1152, -16], [1120, 14], [1078, 18], [1016, 48]], r: [8, 2.4], forks: [[0.5, 120, 52], [0.2, 100, 44]], sprays: 7, seed: 420, size: 1.45, haze: 0, reach: [80, 130], twig: 26 },
  { c: [[1300, 124], [1252, 102], [1198, 130], [1128, 106]], r: [6, 1.8], forks: [[0.4, 150, 56], [0.72, 200, 48]], sprays: 8, seed: 460, size: 0.92, haze: 0, reach: [92, 146], twig: 32 },
  { c: [[1300, 372], [1268, 398], [1250, 446], [1264, 528]], r: [5, 1.6], forks: [[0.4, 170, 60]], sprays: 7, seed: 480, size: 0.74, haze: 0.3, reach: [120, 190], twig: 32 },
]
const mapleDress = ({ size }: Bough) => {
  const layers = [0, 1].map(() => MAPLE_TONES.map((): string[] => []))
  const veins: string[][] = [[], []]
  const out = { stems: [] as string[], wings: [] as string[], nuts: [] as string[], ribs: [] as string[], flowers: [] as string[], stalks: [] as string[], dry: [] as string[] }
  // Folha presa no ponto p do ramo, apontando para a0 puxado para baixo, porque o ramo pende.
  const leaf = (p: Pt, a0: number, i: number) => {
    const a = a0 + (90 - a0) * 0.3 + (noise(i) - 0.5) * 34
    const r = (10 + noise(i + 1) * 6) * size
    const base = add(p, polar(r * 0.5, a))
    const tilt = 0.45 + noise(i + 3) * 0.55
    const layer = noise(i + 4) < 0.42 ? 0 : 1
    layers[layer][layer ? 2 + Math.floor(noise(i + 2) * 4) : Math.floor(noise(i + 2) * 3)].push((size >= 1 ? mapleLeaf : mapleSimple)(base, r, a, tilt))
    veins[layer].push(leafVeins(base, r, a, tilt))
    out.stems.push(`M${pt(p)}L${pt(base)}`)
    if (noise(i + 6) < 0.05) out.dry.push(mapleSimple(add(p, [0, r * 0.2]), r * 0.62, 90 + (noise(i + 7) - 0.5) * 40, 0.36))
  }
  const put: Hang = (p, dir, id, node) => {
    const angles = node === 4 ? [dir - 34, dir, dir + 34] : [dir - 64, dir + 64]
    angles.forEach((a, m) => leaf(p, a, id + m * 5))
    if (node !== 2) return
    if (noise(id + 90) < 0.6) {
      for (const half of samara(add(p, [0, 2.5 * size]), size, 90 + (noise(id + 91) - 0.5) * 30)) {
        out.wings.push(half.wing)
        out.nuts.push(half.nut)
        out.ribs.push(half.rib)
      }
      out.stalks.push(`M${pt(p)}l0 ${num(2.5 * size)}`)
      return
    }
    // Cachinho de flores miúdas cor de vinho que pende do nó em abril, antes de a folha abrir de todo.
    const cluster = ([[0, 3], [-2, 5.4], [1.8, 6], [-0.6, 8], [1.4, 10], [-2.6, 9]] as Pt[]).map(([x, y]) => add(p, [x * size, y * size]))
    out.flowers.push(cluster.map(fleck).join(''))
    out.stalks.push(cluster.map((f) => `M${pt(p)}L${pt(f)}`).join(''))
  }
  const join = (list: string[]) => list.join('')
  return {
    put,
    done: () => ({
      layers: layers.map((tones) => tones.map(join)),
      // A sombra que a camada da frente deita na de trás.
      cast: layers[1].map(join).join(''),
      veins: veins.map(join),
      stems: join(out.stems), wings: join(out.wings), nuts: join(out.nuts), ribs: join(out.ribs), flowers: join(out.flowers), stalks: join(out.stalks), dry: join(out.dry),
    }),
  }
}
const FRAME_MAPLE = MAPLE_BOUGHS.map((b) => grow(b, mapleDress))
type MapleLimb = (typeof FRAME_MAPLE)[number][number]

function MapleArt({ m, s, b }: { m: MapleLimb; s: Season; b: Bough }) {
  const fog = (c: string) => mix(c, PALETTE.haze[s], b.haze)
  const clear = 1 - b.haze
  return (
    <>
      <path d={m.wood} fill={fog(BARK[s])} />
      <path d={m.shadow} fill={BARK_DARK[s]} opacity={0.55 * clear} />
      <path d={m.gleam} fill={BARK_LIGHT[s]} opacity={0.42} />
      <path d={m.grain} fill="none" stroke={fog(['#7A8A66', '#6E8260', '#7E8062', '#8A8A80'][s])} strokeWidth={0.5 * b.size} strokeLinecap="round" opacity={0.55} />
      <path d={m.scars} fill="none" stroke={BARK_DARK[s]} strokeWidth={0.8 * b.size} opacity={0.6 * clear} />
      <path d={m.moss} fill={fog(MOSS[s])} opacity={[0.8, 0.85, 0.7, 0][s]} />
      <path d={m.bare} fill="none" stroke={fog(BARK[s])} strokeWidth={0.8 * b.size} strokeLinecap="round" strokeLinejoin="round" opacity={[0.6, 0.6, 0.6, 1][s]} />
      <path d={m.buds} fill="none" stroke="#8A3428" strokeWidth={1.2 * b.size} strokeLinecap="round" opacity={on(s, 3)} />
      <g opacity={[1, 1, 1, 0][s]}>
        <path d={m.stems} fill="none" stroke={fog(MAPLE_STEM[s])} strokeWidth={0.7 * b.size} />
        {m.layers[0].slice(0, 3).map((d, k) => <path key={k} d={d} fill={fog(shade(MAPLE_TONES[k][s], 0.86))} />)}
        <path d={m.veins[0]} fill="none" stroke={MAPLE_VEIN[s]} strokeWidth={0.4 * b.size} opacity={0.4 * clear} />
        <path d={m.cast} fill={MAPLE_VEIN[s]} opacity={0.3 * clear} transform={`translate(${num(-1.4 * b.size)} ${num(2.2 * b.size)})`} />
        {m.layers[1].slice(2, 5).map((d, k) => <path key={k} d={d} fill={fog(MAPLE_TONES[k + 2][s])} />)}
        <path d={m.layers[1][5]} fill={fog(MAPLE_TONES[5][s])} opacity={0.86} />
        <path d={m.veins[1]} fill="none" stroke={MAPLE_VEIN[s]} strokeWidth={0.4 * b.size} opacity={0.5 * clear} />
      </g>
      <g opacity={[0.55, 0.95, 0, 0][s]}>
        <path d={m.wings} fill={fog(SAMARA[s])} />
        <path d={m.ribs} fill="none" stroke={fog(shade(SAMARA[s], 0.7))} strokeWidth={0.6 * b.size} strokeLinecap="round" />
        <path d={m.nuts} fill={fog(['#8A9A3A', '#7A9A3E', '#000000', '#000000'][s])} />
      </g>
      <g fill="none" opacity={on(s, 0)}>
        <path d={m.stalks} stroke="#B8463A" strokeWidth={0.35 * b.size} />
        <path d={m.flowers} stroke="#9A2438" strokeWidth={1.9 * b.size} strokeLinecap="round" />
      </g>
      <g opacity={on(s, 3)}>
        <path d={m.dry} fill={fog('#8A5A3A')} />
        <path d={m.snow} fill={SNOW} />
        <path d={m.snow} fill={SNOW_SHADE} opacity={0.35} transform="translate(0 1.2)" />
        <path d={m.snow} fill={SNOW} transform="translate(0 -0.4)" />
        <path d={m.icicles} fill={ICE} opacity={0.9} />
        <path d={m.drops} fill="#FFFFFF" opacity={0.85} />
      </g>
    </>
  )
}

// Yamagara pousado no galho grande do bordo no outono, com uma semente no bico: cabeça preta de testa e bochecha creme,
// o babador preto, o peito e a barriga castanho-ferrugem, o dorso e as asas cinza-azulados; vira a cabeça de vez em quando.
const YAMAGARA_AT = add(at(MAPLE_BOUGHS[2].c, 0.4), [0, -6.5])

function Yamagara() {
  return (
    <g transform={`translate(${pt(YAMAGARA_AT)}) scale(2.3)`}>
      <path d="M-1 0.4l-0.5 -3M1.6 0.4l0.1 -3" fill="none" stroke="#5A6068" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M-2.4 0.6l1.4 -0.4l1.2 0.6M0.4 0.7l1.2 -0.5l1.4 0.5" fill="none" stroke="#5A6068" strokeWidth={0.45} strokeLinecap="round" />
      <path d="M4 -6.4L13 -5.6L12.8 -3.9L4 -4.2Z" fill="#4E5A66" />
      <path d="M5 -5.4L12.6 -4.8" fill="none" stroke="#8A96A2" strokeWidth={0.35} />
      <path d="M-5.4 -5.6C-5.6 -8.8 -3 -10.4 0.4 -10.2C3.6 -10 5.8 -8 5.6 -5.4C5.4 -3 3 -1.8 0 -2C-3 -2.2 -5.2 -3.4 -5.4 -5.6Z" fill="#B45C28" />
      <path d="M-4.8 -4.6C-3 -2.6 1 -2.4 4 -3.6" fill="none" stroke="#D88A4A" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
      <path d="M-1.6 -9.6C1.6 -10.4 5 -9 6.4 -6.2C5.6 -4.6 4 -4 2.4 -4.2C1.6 -6.4 0.2 -8.2 -1.6 -9.6Z" fill="#66727E" />
      <path d="M0.6 -8.6C2.2 -7.6 3.4 -6.2 4 -4.8M2.4 -9C3.8 -8 4.8 -6.8 5.4 -5.4M-0.4 -7.4C0.8 -6.6 1.8 -5.4 2.4 -4.4" fill="none" stroke="#3E4852" strokeWidth={0.35} />
      <path d="M-1.6 -9.6C-0.2 -9.8 1.2 -9.6 2.4 -9" fill="none" stroke="#D8A070" strokeWidth={0.7} strokeLinecap="round" />
      <g className="kz-front-peck">
        <circle cx="-4.4" cy="-10.6" r="3.1" fill="#16161A" />
        <path d="M-7 -11.6C-6.4 -9.4 -4.6 -8.6 -2.8 -9.2C-2.6 -10.6 -3.4 -11.8 -4.8 -12C-5.8 -12.2 -6.6 -12 -7 -11.6Z" fill="#F0E2C0" />
        <path d="M-6.8 -12.6C-6 -13.6 -4.6 -13.8 -3.6 -13.2" fill="none" stroke="#F0E2C0" strokeWidth={0.9} strokeLinecap="round" />
        <path d="M-6.4 -8.6C-5.4 -7.4 -3.8 -7.2 -2.6 -8C-3.8 -8.8 -5.2 -9 -6.4 -8.6Z" fill="#16161A" />
        <circle cx="-5.3" cy="-11" r="0.62" fill="#0A0A0C" />
        <circle cx="-5.5" cy="-11.2" r="0.18" fill="#FFFFFF" />
        <path d="M-7.2 -10.6L-9.6 -10L-7.2 -9.5Z" fill="#2A2A30" />
        <circle cx="-10.3" cy="-9.9" r="1" fill="#6A4A2A" />
        <path d="M-10.8 -10.4l0.9 0.2" fill="none" stroke="#B48A56" strokeWidth={0.3} />
      </g>
    </g>
  )
}

// Minminzemi agarrada ao galho que desce pela borda, de cabeça para cima, no verão: corpo preto com as manchas
// verde-claras, as asas transparentes fechadas em telhado, com as nervuras; o abdômen pulsa quando canta.
const CICADA_AT = at(MAPLE_BOUGHS[3].c, 0.3)

function Cicada() {
  return (
    <g transform={`translate(${pt(CICADA_AT)}) rotate(${num(angleOf(at(MAPLE_BOUGHS[3].c, 0.4), at(MAPLE_BOUGHS[3].c, 0.2)) + 90)}) scale(1.5)`}>
      <path d="M-2.4 -3l-2.8 -1.4M-2.6 -0.6l-3 0.4M-2.2 1.8l-2.6 1.8M2.4 -3l2.8 -1.4M2.6 -0.6l3 0.4M2.2 1.8l2.6 1.8" fill="none" stroke="#1A1A14" strokeWidth={0.5} strokeLinecap="round" />
      <path className="kz-front-pulse" d="M-2.4 0C-2.6 4 -1.4 8 0 9.4C1.4 8 2.6 4 2.4 0Z" fill="#1E221A" />
      <path d="M-2 2.4h4M-1.8 4.4h3.6M-1.4 6.4h2.8" fill="none" stroke="#5A8A4A" strokeWidth={0.4} />
      <path d="M-3 -4.2C-3.2 -1.6 -2.6 0.6 0 1C2.6 0.6 3.2 -1.6 3 -4.2C1.6 -5.4 -1.6 -5.4 -3 -4.2Z" fill="#20241C" />
      <path d="M-1.8 -3.4C-1.2 -2 -1.2 -0.8 -1.6 0M1.8 -3.4C1.2 -2 1.2 -0.8 1.6 0M0 -4v3.6" fill="none" stroke="#7AB25A" strokeWidth={0.55} strokeLinecap="round" />
      <path d="M-3.2 -5.2C-2 -6.6 2 -6.6 3.2 -5.2C2 -4.4 -2 -4.4 -3.2 -5.2Z" fill="#2A2E22" />
      <circle cx="-3" cy="-5.4" r="0.8" fill="#3A2A1A" />
      <circle cx="3" cy="-5.4" r="0.8" fill="#3A2A1A" />
      <path d="M-1.2 -4C-5.4 0 -5.6 8 -3.4 13.4C-1.4 10 -0.4 4 -0.6 -3Z" fill="#E8F2E0" opacity={0.42} stroke="#3A4A30" strokeWidth={0.3} />
      <path d="M1.2 -4C5.4 0 5.6 8 3.4 13.4C1.4 10 0.4 4 0.6 -3Z" fill="#E8F2E0" opacity={0.42} stroke="#3A4A30" strokeWidth={0.3} />
      <path d="M-1.6 -1C-3.6 3 -4 8 -3.2 12M-2.8 4.6l1.8 1M-3.4 8l2 1.2M1.6 -1C3.6 3 4 8 3.2 12M2.8 4.6l-1.8 1M3.4 8l-2 1.2" fill="none" stroke="#3A4A30" strokeWidth={0.25} />
    </g>
  )
}

function FrameMaple({ s, far }: { s: Season; far: boolean }) {
  return (
    <g>
      {FRAME_MAPLE.map((limbs, i) => MAPLE_BOUGHS[i].haze > 0 === far && (
        <g key={i} className="kz-front-sway" style={swayStyle(limbs[0].origin, i)}>
          <MapleArt m={limbs[0]} s={s} b={MAPLE_BOUGHS[i]} />
          {limbs.slice(1).map((m, j) => (
            <g key={j} className="kz-front-twig" style={swayStyle(m.origin, i * 3 + j + 1)}>
              <MapleArt m={m} s={s} b={MAPLE_BOUGHS[i]} />
            </g>
          ))}
          {i === 2 && <g className="place-day"><g opacity={on(s, 2)}><Yamagara /></g></g>}
          {i === 3 && <g className="place-day"><g opacity={on(s, 1)}><Cicada /></g></g>}
        </g>
      ))}
    </g>
  )
}

/*
 * Somei-yoshino do canto de cima à esquerda: casca cinza-vinho lustrosa com as lenticelas compridas de través, ramos
 * curtos e nodosos. Abre as flores antes das folhas: umbelas de três a cinco flores de pétalas quase brancas, rosadas no
 * miolo, com o cálice vermelho e os estames de anteras amarelas, penduradas em cabinhos compridos, e os botões rosa-fortes
 * ainda fechados entre elas. No verão, as folhas alternadas, ovais, de ponta comprida e borda serrilhada; no outono ficam
 * laranja, vermelhas e amarelas e metade já caiu; no inverno, as gemas pontudas de escamas castanhas.
 */
const CHERRY_BARK = ['#4A3232', '#463030', '#4A3232', '#463636']
const CHERRY_LEAF = [['#000000', '#2A5624', '#B8381E', '#000000'], ['#000000', '#3A6C2A', '#D86C22', '#000000'], ['#000000', '#4C8032', '#E2A236', '#000000']]
const CHERRY_BOUGHS: Bough[] = [
  { c: [[40, -12], [110, 14], [190, -4], [268, 20]], r: [4.5, 1.4], forks: [[0.5, 60, 40]], sprays: 7, seed: 500, size: 0.72, haze: 0.3, reach: [30, 100], twig: 20 },
  { c: [[-14, 52], [66, 26], [150, 74], [296, 48]], r: [9, 2.4], forks: [[0.25, -30, 70], [0.5, 50, 46], [0.72, -25, 56]], sprays: 11, seed: 540, size: 1, haze: 0, reach: [20, 110], twig: 22 },
  { c: [[-14, 104], [26, 92], [64, 120], [122, 112]], r: [5.4, 1.6], forks: [[0.5, 70, 40]], sprays: 5, seed: 600, size: 1.1, haze: 0, reach: [40, 120], twig: 22 },
]
const cherryDress = ({ size }: Bough) => {
  // kept são as folhas que ainda estão no galho no outono; shed, as que só existem no verão.
  const [kept, shed] = [0, 1].map(() => ({ blades: [[], [], []] as string[][], ribs: [] as string[] }))
  const out = { stalks: [] as string[], young: [] as string[], gems: [] as string[], pedicels: [] as string[], calyx: [] as string[], closed: [] as string[], petals: [] as string[], blush: [] as string[], threads: [] as string[], anthers: [] as string[] }
  const put: Hang = (p, dir, id, node) => {
    const a = dir + (node % 2 ? 58 : -58) + (90 - dir) * 0.25 + (noise(id) - 0.5) * 24
    const len = (15 + noise(id + 1) * 7) * size
    const base = add(p, polar(3 * size, a))
    const tilt = 0.5 + noise(id + 3) * 0.5
    const set = noise(id + 4) < 0.5 ? kept : shed
    set.blades[Math.floor(noise(id + 2) * 3)].push(cherryLeaf(base, len, a, tilt))
    set.ribs.push(cherryRibs(base, len, a, tilt))
    out.stalks.push(`M${pt(p)}L${pt(base)}`)
    // As folhinhas cor de bronze que mal apontam na floração, e a gema de inverno no mesmo lugar.
    out.young.push(lens(p, 5 * size, a, 1.3 * size))
    out.gems.push(lens(p, 4.4 * size, dir + (node % 2 ? 28 : -28), 1.3 * size, 0.4))
    if (node === 0 || noise(id + 5) > 0.86) return
    const count = 3 + Math.floor(noise(id + 6) * 3)
    for (let f = 0; f < count; f++) {
      const end = add(p, polar((8 + noise(id + f + 7) * 7) * size, 24 + (f + noise(id + f + 11)) * (132 / count)))
      if (!free(end, 8 * size)) continue
      const neck = towards(p, end, 0.7)
      out.pedicels.push(`M${pt(p)}Q${pt(add(mid(p, end), [0, -1.6]))} ${pt(neck)}`)
      out.calyx.push(lens(neck, Math.hypot(end[0] - neck[0], end[1] - neck[1]) + 0.6, angleOf(neck, end), 1.3 * size, 0.6))
      if (noise(id + f + 15) < 0.24) {
        out.closed.push(lens(towards(p, end, 0.8), 4.6 * size, angleOf(p, end), 1.9 * size, 0.5))
        continue
      }
      const [r, face, lie] = [(5.4 + noise(id + f + 17) * 1.6) * size, noise(id + f + 19) * 360, 0.5 + noise(id + f + 21) * 0.5]
      const st = stamens(end, r, face, lie, id + f * 3)
      out.petals.push(blossom(end, r, face, lie))
      out.blush.push(blossom(end, r * 0.46, face + 36, lie))
      out.threads.push(st.threads)
      out.anthers.push(st.anthers)
    }
  }
  const join = (list: string[]) => list.join('')
  return {
    put,
    done: () => ({
      kept: { blades: kept.blades.map(join), ribs: join(kept.ribs) },
      shed: { blades: shed.blades.map(join), ribs: join(shed.ribs) },
      stalks: join(out.stalks), young: join(out.young), gems: join(out.gems), pedicels: join(out.pedicels), calyx: join(out.calyx), closed: join(out.closed),
      petals: join(out.petals), blush: join(out.blush), threads: join(out.threads), anthers: join(out.anthers),
    }),
  }
}
const FRAME_CHERRY = CHERRY_BOUGHS.map((b) => grow(b, cherryDress))
type CherryLimb = (typeof FRAME_CHERRY)[number][number]

function CherryArt({ m, s, b }: { m: CherryLimb; s: Season; b: Bough }) {
  const fog = (c: string) => mix(c, PALETTE.haze[s], b.haze)
  const clear = 1 - b.haze
  return (
    <>
      <path d={m.wood} fill={fog(CHERRY_BARK[s])} />
      <path d={m.shadow} fill="#1C1212" opacity={0.5 * clear} />
      <path d={m.gleam} fill="#9A7A76" opacity={0.45} />
      <path d={m.marks} fill="none" stroke={fog('#B4A294')} strokeWidth={0.6 * b.size} strokeLinecap="round" opacity={0.5} />
      <path d={m.scars} fill="none" stroke="#1C1212" strokeWidth={0.8 * b.size} opacity={0.5 * clear} />
      <path d={m.moss} fill={fog(LICHEN[s])} opacity={0.5} />
      <path d={m.bare} fill="none" stroke={fog(CHERRY_BARK[s])} strokeWidth={0.9 * b.size} strokeLinecap="round" strokeLinejoin="round" opacity={[0.8, 0.6, 0.7, 1][s]} />
      <g opacity={on(s, 3)}>
        <path d={m.gems} fill={fog('#6A4032')} />
        <path d={m.gems} fill="none" stroke="#A8785A" strokeWidth={0.3} opacity={0.6} />
        <path d={m.snow} fill={SNOW} />
        <path d={m.snow} fill={SNOW_SHADE} opacity={0.35} transform="translate(0 1.2)" />
        <path d={m.snow} fill={SNOW} transform="translate(0 -0.4)" />
        <path d={m.icicles} fill={ICE} opacity={0.9} />
        <path d={m.drops} fill="#FFFFFF" opacity={0.85} />
      </g>
      <g opacity={on(s, 0)}>
        <path d={m.young} fill={fog('#A8603A')} />
        <path d={m.pedicels} fill="none" stroke={fog('#8E9A4A')} strokeWidth={0.55 * b.size} />
        <path d={m.calyx} fill={fog('#B43A4A')} />
        <path d={m.closed} fill={fog('#EE8AA6')} />
        <path d={m.petals} fill="#C890A0" opacity={0.3 * clear} transform="translate(-0.8 1.4)" />
        <path d={m.petals} fill={fog('#FCEEF2')} />
        <path d={m.petals} fill="none" stroke={fog('#EEBECA')} strokeWidth={0.35} />
        <path d={m.blush} fill={fog('#F6B4C6')} opacity={0.55} />
        <path d={m.threads} fill="none" stroke={fog('#D8566E')} strokeWidth={0.3 * b.size} />
        <path d={m.anthers} fill="none" stroke={fog('#F2C83A')} strokeWidth={0.6 * b.size} strokeLinecap="round" />
      </g>
      <g opacity={on(s, 1, 2)}>
        <path d={m.stalks} fill="none" stroke={fog(['#000000', '#6A8A3A', '#B45A2A', '#000000'][s])} strokeWidth={0.6 * b.size} />
        {m.kept.blades.map((d, k) => <path key={k} d={d} fill={fog(CHERRY_LEAF[k][s])} />)}
        <path d={m.kept.ribs} fill="none" stroke={fog(shade(CHERRY_LEAF[0][s], 0.66))} strokeWidth={0.35 * b.size} opacity={0.7} />
      </g>
      <g opacity={on(s, 1)}>
        {m.shed.blades.map((d, k) => <path key={k} d={d} fill={fog(CHERRY_LEAF[k][1])} />)}
        <path d={m.shed.ribs} fill="none" stroke={fog(shade(CHERRY_LEAF[0][1], 0.66))} strokeWidth={0.35 * b.size} opacity={0.7} />
      </g>
    </>
  )
}

// Mejiro pousado no galho grande da cerejeira na primavera, bebendo o néctar das flores: verde-oliva, a garganta
// amarela, o flanco pardo e o anel branco em volta do olho; mergulha o bico e volta.
const MEJIRO_AT = add(at(CHERRY_BOUGHS[1].c, 0.56), [0, -3.6])

function Mejiro() {
  return (
    <g transform={`translate(${pt(MEJIRO_AT)}) scale(-1.9 1.9)`}>
      <path d="M-1 0.2L-1.8 -3M2 0.2L1.5 -3" fill="none" stroke="#5A5248" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M-2.6 0.5l1.6 -0.4l1.2 0.5M0.6 0.6l1.4 -0.5l1.4 0.5" fill="none" stroke="#5A5248" strokeWidth={0.45} strokeLinecap="round" />
      <path d="M6 -6.4L13 -7.4L12.6 -5.2L6.4 -4.4Z" fill="#5E6E2A" />
      <path d="M-6 -5C-6 -8 -3 -10 0 -10C3 -10 6 -8 7 -6C6 -3.6 3 -1.6 -1 -2C-4 -2.4 -6 -3.4 -6 -5Z" fill="#8A9A3A" />
      <path d="M-4.6 -4C-2.4 -2 2 -2 4.6 -3.4C2.2 -4.8 -1.6 -4.8 -4.6 -4Z" fill="#E8E2D0" />
      <path d="M1 -2.6C2.6 -2.6 4.2 -3.2 5.2 -4.2" fill="none" stroke="#B49A72" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
      <path d="M0 -8.4C3 -9.4 6.2 -7.8 8 -6C5.2 -4.8 2 -5.4 0 -8.4Z" fill="#66762E" />
      <path d="M1.8 -7.6C3.6 -7.2 5.4 -6.6 6.8 -5.8M1 -6.8C2.6 -6.2 4.2 -5.8 5.6 -5.4" fill="none" stroke="#3E4A1C" strokeWidth={0.35} />
      <g className="kz-front-dip">
        <circle cx="-5" cy="-9" r="3.2" fill="#9AAA40" />
        <path d="M-7.6 -7.8C-6.6 -6 -4.4 -5.6 -3 -6.6C-4.4 -7.6 -6 -8 -7.6 -7.8Z" fill="#E8D040" />
        <path d="M-8 -9.5L-11 -8.7L-8 -8.2Z" fill="#2E2A22" />
        <circle cx="-5.8" cy="-9.6" r="1.2" fill="#FFFFFF" />
        <circle cx="-5.9" cy="-9.6" r="0.58" fill="#14140E" />
        <circle cx="-6.1" cy="-9.8" r="0.16" fill="#FFFFFF" />
      </g>
    </g>
  )
}

function FrameCherry({ s }: { s: Season }) {
  return (
    <g>
      {FRAME_CHERRY.map((limbs, i) => (
        <g key={i} className="kz-front-sway" style={swayStyle(limbs[0].origin, i + 2)}>
          <CherryArt m={limbs[0]} s={s} b={CHERRY_BOUGHS[i]} />
          {limbs.slice(1).map((m, j) => (
            <g key={j} className="kz-front-twig" style={swayStyle(m.origin, i * 3 + j + 2)}>
              <CherryArt m={m} s={s} b={CHERRY_BOUGHS[i]} />
            </g>
          ))}
          {i === 1 && <g className="place-day"><g opacity={on(s, 0)}><Mejiro /></g></g>}
        </g>
      ))}
    </g>
  )
}

/*
 * Ponta do beiral do Okunoin, visto de baixo, no canto de cima à direita. EAVE é a quina de baixo da beirada, que sobe
 * um pouco para o canto (o sori). Dela para dentro (para cima e para a direita): a face cortada do hiwadabuki, um palmo
 * de casca de hinoki em lâminas finas sobrepostas, com o musgo que pega na borda; o kayaoi, a régua que segura a
 * primeira fiada; as pontas dos caibros de fora (hien-daruki), de topo pintado de branco (gofun), com o forro escuro
 * entre eles; a viga kioi; e os caibros de dentro (ji-daruki), desencontrados dos de fora. No inverno a neve sobra da
 * beirada e os pingentes de gelo descem dela.
 */
const EAVE: Pt[] = [[1084, -10], [1150, 8], [1216, 32], [1288, 64]]
// Ponto da beirada em t, recuado d px para dentro e deslocado along px ao longo dela.
const eaveAt = (t: number, d: number, along = 0): Pt => {
  const { tx, ty, nx, ny } = frame(EAVE, Math.min(0.99, Math.max(0.01, t)))
  return add(at(EAVE, t), [tx * along - nx * d, ty * along - ny * d])
}
const eaveBand = (d0: number, d1: number) => poly([...samples(14).map((t) => eaveAt(t, d0)), ...samples(14).reverse().map((t) => eaveAt(t, d1))])
const eaveLine = (d: number, t0 = 0, t1 = 1) => line(samples(14).map((t) => eaveAt(lerp(t0, t1, t), d)))
const RAFTER_T = samples(21).slice(1, -1)
const ROOF = {
  soffit: poly([...samples(14).map((t) => eaveAt(t, 14)), [1300, -30], [1070, -30]]),
  bark: eaveBand(-0.5, 13),
  // As lâminas de casca na face cortada: riscas finas, cada uma indo só um trecho.
  plies: Array.from({ length: 9 }, (_, k) => eaveLine(1.4 + k * 1.3, noise(k + 1500) * 0.2, 0.8 + noise(k + 1510) * 0.2)).join(''),
  // Rachas curtas de través, onde as lâminas acabam.
  ends: Array.from({ length: 44 }, (_, k) => {
    const [t, d] = [noise(k + 1520), 1 + noise(k + 1570) * 9]
    return `M${pt(eaveAt(t, d))}L${pt(eaveAt(t, d + 2.4))}`
  }).join(''),
  lip: eaveLine(0),
  moss: Array.from({ length: 16 }, (_, k) => blob(eaveAt(noise(k + 1600), 1 + noise(k + 1620) * 5), 4 + noise(k + 1640) * 7, 1.4 + noise(k + 1660) * 1.6, 1680 + k * 3, 0.5, 20)).join(''),
  mossTufts: Array.from({ length: 60 }, (_, k) => fleck(eaveAt(noise(k + 1700), noise(k + 1760) * 6))).join(''),
  kayaoi: eaveBand(13, 17.5),
  kayaoiShade: eaveBand(16, 17.5),
  rafters: RAFTER_T.map((t) => poly([eaveAt(t, 19, -2.6), eaveAt(t, 19, 2.6), eaveAt(t, 52, 2.6), eaveAt(t, 52, -2.6)])).join(''),
  rafterSides: RAFTER_T.map((t) => poly([eaveAt(t, 19, 2.6), eaveAt(t, 19, 4.4), eaveAt(t, 52, 4.4), eaveAt(t, 52, 2.6)])).join(''),
  rafterEnds: RAFTER_T.map((t) => poly([eaveAt(t, 18, -2.6), eaveAt(t, 18, 2.6), eaveAt(t, 22.5, 2.6), eaveAt(t, 22.5, -2.6)])).join(''),
  kioi: eaveBand(52, 60),
  kioiShade: eaveBand(57, 60),
  inner: RAFTER_T.map((t) => poly([eaveAt(t + 0.023, 60, -2.4), eaveAt(t + 0.023, 60, 2.4), eaveAt(t + 0.023, 120, 2.4), eaveAt(t + 0.023, 120, -2.4)])).join(''),
  // Veios ao comprido da régua e da viga.
  grain: [14.6, 54, 56].map((d, k) => eaveLine(d, noise(k + 1800) * 0.3, 0.7 + noise(k + 1810) * 0.3)).join(''),
  snow: `${smooth(samples(12).map((t, k) => eaveAt(t, -1 - noise(k + 1900) * 1.4)))}L${pt(eaveAt(1, 4))}${through(samples(12).reverse().map((t, k) => eaveAt(t, 4 + noise(k + 1920) * 3)))}Z`,
  icicles: Array.from({ length: 22 }, (_, k) => {
    const [x, y] = eaveAt((k + noise(k + 1950)) / 22, -1)
    const [len, w] = [5 + noise(k + 1970) ** 2 * 30, 1.2 + noise(k + 1990) * 1.2]
    return `M${num(x - w)} ${num(y - 1)}L${num(x)} ${num(y + len)}L${num(x + w)} ${num(y - 1)}Z`
  }).join(''),
  icicleGleam: Array.from({ length: 22 }, (_, k) => {
    const [x, y] = eaveAt((k + noise(k + 1950)) / 22, -1)
    return `M${num(x - 0.3)} ${num(y)}v${num((5 + noise(k + 1970) ** 2 * 30) * 0.6)}`
  }).join(''),
}

// Lanterna de bronze pendurada (tsuri-dōrō) na beirada, sextavada: a argola e a corrente, o chapéu de abas reviradas com
// o botão em cima, a câmara de painéis vazados com a luz fraca lá dentro, a base e o pingente. Balança de leve na corrente.
const HOOK = eaveAt(0.5, 7)

function HangingLantern({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g className="kz-front-swing" style={{ transformOrigin: `${num(HOOK[0])}px ${num(HOOK[1])}px` }}>
      <g transform={`translate(${pt(HOOK)})`}>
        <path d="M0 0v3M0 5.4v3M0 10.8v3M0 16.2v2.4" fill="none" stroke={BRONZE[s]} strokeWidth={1.3} strokeLinecap="round" />
        <path d="M0 3.4a1.2 1.2 0 1 0 0.01 0M0 8.8a1.2 1.2 0 1 0 0.01 0M0 14.2a1.2 1.2 0 1 0 0.01 0" fill="none" stroke={BRONZE_LIGHT[s]} strokeWidth={0.6} />
        <path d="M-1.6 21.5C-1.8 19.6 1.8 19.6 1.6 21.5L2.4 23.6H-2.4Z" fill={BRONZE[s]} />
        <path d="M-2.4 23.6C-6 25 -11 28.4 -15.6 29.4C-16.4 28 -15.8 26.4 -14.6 25.6C-15.4 28 -13.4 29.4 -11.6 31.4H11.6C13.4 29.4 15.4 28 14.6 25.6C15.8 26.4 16.4 28 15.6 29.4C11 28.4 6 25 2.4 23.6Z" fill={BRONZE[s]} />
        <path d="M-2.4 23.6C-4.6 26 -6.6 28.8 -7.6 31.4M2.4 23.6C4.6 26 6.6 28.8 7.6 31.4" fill="none" stroke={shade(BRONZE[s], 0.6)} strokeWidth={0.5} />
        <path d="M-2 24.4C-5 26 -9 28.6 -13 29.6" fill="none" stroke={BRONZE_LIGHT[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
        <path d="M-11.6 31.4H11.6L10.4 33.4H-10.4Z" fill={shade(BRONZE[s], 0.62)} />
        <path d="M-9.6 33.4H9.6V52.6H-9.6Z" fill={shade(BRONZE[s], 0.8)} />
        <path d="M-4.6 34.6H4.6V51.4H-4.6Z" fill={def.url('kz-front-ember')} />
        <path d="M-8.8 34.6H-5.8V51.4H-8.8ZM5.8 34.6H8.8V51.4H5.8Z" fill="#14100A" opacity={0.8} />
        <path d="M-4.6 38.8H4.6M-4.6 43H4.6M-4.6 47.2H4.6M-1.6 34.6V51.4M1.6 34.6V51.4M-7.3 34.6V51.4M7.3 34.6V51.4M-8.8 43H-5.8M5.8 43H8.8" fill="none" stroke={BRONZE[s]} strokeWidth={0.7} />
        <path d="M-9.6 33.4V52.6M-5.2 33.4V52.6M5.2 33.4V52.6M9.6 33.4V52.6" fill="none" stroke={BRONZE_LIGHT[s]} strokeWidth={0.5} opacity={0.6} />
        <path d="M-11.4 52.6H11.4L9.6 55.4H-9.6Z" fill={BRONZE[s]} />
        <path d="M-6 55.4H6L3 58.4H-3Z" fill={shade(BRONZE[s], 0.7)} />
        <path d="M0 58.4v2.2M-1.4 61.8a1.4 1.6 0 1 0 2.8 0a1.4 1.6 0 1 0 -2.8 0" fill={BRONZE[s]} stroke={BRONZE[s]} strokeWidth={0.8} />
        <path d="M-14 28.6C-12 29.4 -10.6 30.4 -9.8 31.2M9 32.6l1 0.4M-8.6 53.8l3 0.2M3.6 26.4l1.6 1.4M-9 36v6" fill="none" stroke={PATINA[s]} strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />
        <path d="M-2.4 23.6C-6 24.2 -11 26.6 -14.8 26.6C-12 25 -6 22.4 -1.6 21.4C-1 19.4 1 19.4 1.6 21.4C6 22.4 12 25 14.8 26.6C11 26.6 6 24.2 2.4 23.6Z" fill={SNOW} opacity={on(s, 3)} />
      </g>
    </g>
  )
}

function Eave({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={ROOF.soffit} fill={shade(WOOD_DARK[s], 0.7)} />
      <path d={ROOF.inner} fill={shade(WOOD[s], 0.62)} />
      <path d={ROOF.kioi} fill={shade(WOOD[s], 0.86)} />
      <path d={ROOF.kioiShade} fill="#0C0806" opacity={0.45} />
      <path d={ROOF.rafterSides} fill="#0C0806" opacity={0.6} />
      <path d={ROOF.rafters} fill={WOOD[s]} />
      <path d={ROOF.rafterEnds} fill={shade(PALETTE.plaster[s], 0.86)} />
      <path d={ROOF.soffit} fill={def.url('kz-front-eave')} />
      <path d={ROOF.kayaoi} fill={WOOD_LIGHT[s]} />
      <path d={ROOF.kayaoiShade} fill="#0C0806" opacity={0.4} />
      <path d={ROOF.grain} fill="none" stroke={WOOD_DARK[s]} strokeWidth={0.45} opacity={0.6} />
      <path d={ROOF.bark} fill={shade(PALETTE.roof[s], 0.78)} />
      <path d={ROOF.plies} fill="none" stroke={shade(PALETTE.roof[s], 0.45)} strokeWidth={0.5} opacity={0.8} />
      <path d={ROOF.plies} fill="none" stroke={PALETTE.roofLight[s]} strokeWidth={0.35} opacity={0.5} transform="translate(0 0.6)" />
      <path d={ROOF.ends} fill="none" stroke={shade(PALETTE.roof[s], 0.4)} strokeWidth={0.5} opacity={0.6} />
      <path d={ROOF.moss} fill={MOSS_DARK[s]} opacity={[0.8, 0.85, 0.7, 0.4][s]} transform="translate(0.4 0.8)" />
      <path d={ROOF.moss} fill={MOSS[s]} opacity={[0.9, 0.95, 0.8, 0.5][s]} />
      <path d={ROOF.mossTufts} fill="none" stroke={MOSS_LIGHT[s]} strokeWidth={1.1} strokeLinecap="round" opacity={[0.8, 0.8, 0.6, 0.2][s]} />
      <path d={ROOF.lip} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.9} opacity={0.4} />
      <HangingLantern s={s} />
      <g opacity={on(s, 3)}>
        <path d={ROOF.icicles} fill={ICE} opacity={0.92} />
        <path d={ROOF.icicleGleam} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
        <path d={ROOF.snow} fill={SNOW_SHADE} transform="translate(0.6 1.4)" />
        <path d={ROOF.snow} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Quina do guarda-corpo (kōran) do palco do Okunoin, no canto de baixo à direita, vista por dentro. Do pilar do canto
 * (oyabashira, com o giboshi de bronze) saem dois lanços: um vem na direção de quem olha e sai por baixo do quadro,
 * crescendo; o outro foge para a direita. Cada lanço tem o jifuku (a soleira, no piso), o hirageta (a travessa chata do
 * meio) e o hokogi (o corrimão roliço, lustroso de tanta mão), sobre os pilaretes (tsuka) de cabeça alargada (tokyō),
 * com os pilaretes curtos (komazuka) entre a soleira e a travessa. Um Run leva a fração t do lanço e a altura h (em px
 * junto do pilar) ao ponto da tela; a altura cresce ou encolhe com a distância.
 */
const POST: Pt = [1150, 652]
type Run = (t: number, h: number) => Pt
const run = (to: Pt, grow: number): Run => (t, h) => {
  const [x, y] = towards(POST, to, t)
  return [x, y - h * lerp(1, grow, t)]
}
const band = (f: Run, h0: number, h1: number, t0 = 0, t1 = 1.12) => poly([f(t0, h0), f(t1, h0), f(t1, h1), f(t0, h1)])
// Veios da madeira: riscas compridas e levemente onduladas entre duas alturas da peça.
const grain = (f: Run, h0: number, h1: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const h = lerp(h0, h1, (k + 0.5) / n)
  const [t0, t1] = [noise(seed + k) * 0.5, 0.5 + noise(seed + k + 1) * 0.5]
  return smooth(samples(5).map((u, j) => f(lerp(t0, t1, u), h + (noise(seed + k * 7 + j) - 0.5) * 1.3)))
}).join('')
const RAIL = ([[[992, 859], 1.875, 6, 0.0154], [[1300, 632], 0.88, 3, 0.026]] as [Pt, number, number, number][]).map(([to, grow, studs, w], i) => {
  const f = run(to, grow)
  const ts = samples(studs).slice(1)
  const seed = 2000 + i * 300
  return {
    f,
    sill: band(f, -1, 9),
    sillTop: band(f, 9, 11.5),
    mid: band(f, 33, 39),
    midTop: band(f, 39, 41),
    midShade: band(f, 33, 34.6),
    top: band(f, 62, 74),
    topShade: band(f, 62, 65.6),
    topGleam: band(f, 70.4, 72.6),
    studs: ts.map((t) => band(f, 11, 62, t - w, t + w)).join(''),
    studShade: ts.map((t) => band(f, 11, 62, t + w * 0.35, t + w)).join(''),
    blocks: ts.map((t) => poly([f(t - w, 53), f(t + w, 53), f(t + w * 2.1, 62), f(t - w * 2.1, 62)])).join(''),
    komas: ts.map((t) => band(f, 11, 33, t - 0.5 / studs - w * 0.7, t - 0.5 / studs + w * 0.7)).join(''),
    grain: grain(f, 0.5, 8, 4, seed) + grain(f, 34, 38.4, 3, seed + 20) + grain(f, 63.5, 72.5, 5, seed + 40),
    // Rachas de secagem ao comprido e os cravos de ferro de cabeça quadrada em cada encaixe.
    cracks: Array.from({ length: 9 }, (_, k) => {
      const [t, h] = [noise(seed + k + 60) * 0.9, [3, 6, 35, 37, 66, 69][k % 6]]
      return `M${pt(f(t, h))}L${pt(f(t + 0.04 + noise(seed + k + 70) * 0.06, h + (noise(seed + k + 80) - 0.5)))}`
    }).join(''),
    nails: ts.flatMap((t) => [f(t, 36), f(t, 5), f(t - 0.5 / studs, 36)]).map(fleck).join(''),
    // Trechos do corrimão onde a mão gastou o cinza do tempo e a madeira aparece clara.
    wear: ts.map((t, k) => `M${pt(f(t - 0.11 - noise(seed + k + 90) * 0.04, 72.4))}L${pt(f(t - 0.02, 72.4))}`).join(''),
    lichen: Array.from({ length: 14 }, (_, k) => blob(f(noise(seed + k + 100), [4, 7, 36, 10][k % 4]), 1.6 + noise(seed + k + 110) * 3, 0.9 + noise(seed + k + 120), seed + k * 3 + 130, 0.6)).join(''),
    moss: Array.from({ length: 8 }, (_, k) => blob(f(noise(seed + k + 150), 10.4), 3 + noise(seed + k + 160) * 5, 1.3, seed + k * 3 + 170, 0.5)).join(''),
    snow: [[74, 5], [41, 2.4], [11.5, 3]].map(([h, d], j) => {
      const xs = samples(12).map((t) => t * 1.12)
      return `${line(xs.map((t) => f(t, h - 0.6)))}L${pt(f(1.12, h + d))}${through(xs.slice().reverse().map((t, k) => f(t, h + d * (0.6 + noise(seed + j * 20 + k + 200) * 0.7))))}Z`
    }).join(''),
    snowShade: band(f, 73.4, 75),
  }
})
// Tábuas do piso, paralelas ao lanço da direita: as juntas saem do pé do lanço que vem para cá e fogem para a direita.
const PLANK_DIR: Pt = [300, -40]
const PLANK_T = samples(11).map((u) => 0.66 * u ** 1.25)
const seamAt = (k: number, u: number): Pt => add(RAIL[0].f(PLANK_T[k], 0), [PLANK_DIR[0] * u, PLANK_DIR[1] * u])
const onFloor = (seed: number): Pt => {
  const k = Math.floor(noise(seed) * 10)
  return towards(seamAt(k, 0.06 + noise(seed + 1) * 0.6), seamAt(k + 1, 0.06 + noise(seed + 1) * 0.6), noise(seed + 2))
}
const FLOOR = {
  boards: poly([add(POST, [0, -1]), [992, 859], [1300, 859], [1300, 630]]),
  seams: PLANK_T.slice(1).map((_, k) => `M${pt(seamAt(k + 1, 0))}L${pt(seamAt(k + 1, 1))}`).join(''),
  // Emendas de topo das tábuas, desencontradas de uma fiada para a outra, com os dois cravos de cada lado.
  butts: PLANK_T.slice(0, -1).map((_, k) => `M${pt(seamAt(k, 0.14 + noise(k + 2500) * 0.5))}L${pt(seamAt(k + 1, 0.14 + noise(k + 2500) * 0.5))}`).join(''),
  nails: PLANK_T.slice(0, -1).flatMap((_, k) => [-0.012, 0.012].flatMap((d) => [0.25, 0.75].map((v) => fleck(towards(seamAt(k, 0.14 + noise(k + 2500) * 0.5 + d), seamAt(k + 1, 0.14 + noise(k + 2500) * 0.5 + d), v))))).join(''),
  grain: Array.from({ length: 90 }, (_, k) => {
    const p = onFloor(k * 3 + 2600)
    return `M${pt(p)}q${num(8 + noise(k + 2900) * 14)} ${num(-1.4 - noise(k + 2950) * 2.4)} ${num(20 + noise(k + 3000) * 30)} ${num(-2.6 - noise(k + 3050) * 4)}`
  }).join(''),
  // Tábuas mais novas, trocadas no último restauro, e as mais gastas no caminho de quem passa.
  pale: [1, 4, 6, 8].map((k) => poly([seamAt(k, 0), seamAt(k, 1), seamAt(k + 1, 1), seamAt(k + 1, 0)])).join(''),
  knots: Array.from({ length: 9 }, (_, k) => blob(onFloor(k * 3 + 3100), 2.2 + noise(k + 3150) * 2, 1 + noise(k + 3170), 3200 + k * 3, 0.3, -8)).join(''),
  foot: poly([POST, RAIL[0].f(0.7, 0), add(RAIL[0].f(0.7, 0), [22, 0]), add(POST, [10, 8]), add(RAIL[1].f(1, 0), [0, 12]), RAIL[1].f(1, 0)]),
  leaves: leafPile(Array.from({ length: 30 }, (_, k): [Pt, number] => [onFloor(k * 3 + 3300), 6 + noise(k + 3400) * 5]), 3450, 0.45),
  petals: Array.from({ length: 70 }, (_, k) => lens(onFloor(k * 3 + 3500), 3.4, noise(k + 3700) * 360, 1.3)).join(''),
  snow: `${smooth(samples(9).map((u, k) => add(RAIL[0].f(0.7 * (1 - u), 0), [14 + u * 30 + noise(k + 3800) * 16, 6 + noise(k + 3820) * 6])))}${through(samples(6).map((u, k) => add(RAIL[1].f(u, 0), [0, 16 + noise(k + 3840) * 10])))}L1300 632L${pt(POST)}L${pt(RAIL[0].f(0.7, 0))}Z`,
  tracks: Array.from({ length: 7 }, (_, k): Pt => [1168 + k * 8, 676 - k * 1.4 + (k % 2 ? 2 : -2)])
    .map(([x, y]) => `M${num(x)} ${num(y)}l-2.4 -1.6M${num(x)} ${num(y)}l0.4 -2.8M${num(x)} ${num(y)}l2.6 -1.2M${num(x)} ${num(y)}l-0.6 1.6`).join(''),
}

// Pardais arrepiados de frio (fukura-suzume) no corrimão nevado: bolotas de pena parda, o boné castanho, a bochecha
// branca com a pinta preta e o babador preto; um deles se sacode de vez em quando.
const SPARROWS: [Pt, number, number][] = [[RAIL[0].f(0.2, 78), 1.9, 1], [RAIL[0].f(0.33, 78), 2.2, -1], [RAIL[1].f(0.5, 78), 1.7, 1]]

function Sparrows() {
  return (
    <>
      {SPARROWS.map(([p, k, flip], i) => (
        <g key={i} transform={`translate(${pt(p)}) scale(${num(k * flip)} ${num(k)})`}>
          <path d="M-1.4 0.2v-2M1.6 0.2v-2" fill="none" stroke="#B4907A" strokeWidth={0.6} strokeLinecap="round" />
          <path d="M4.4 -5.4L9.6 -3.4L9 -2.2L4 -3.4Z" fill="#5A4030" />
          <g className={i === 1 ? 'kz-front-fluff' : undefined}>
            <path d="M-6 -6C-6.2 -10 -3.4 -12.4 0.2 -12.4C3.8 -12.4 6.4 -9.8 6.2 -6C6 -2.8 3.4 -0.8 0 -0.8C-3.4 -0.8 -5.8 -2.8 -6 -6Z" fill="#CDB9A0" />
            <path d="M-4.6 -3.2C-2.6 -1.6 2.6 -1.6 4.8 -3.4" fill="none" stroke="#E8DCCC" strokeWidth={1} strokeLinecap="round" />
            <path d="M-0.6 -11.6C3 -12.2 6 -9.6 6.2 -6C5.6 -4 4.2 -3.2 2.6 -3.4C2.2 -6.4 1 -9.4 -0.6 -11.6Z" fill="#8E5E36" />
            <path d="M1.4 -10C2.6 -8.4 3.4 -6.6 3.6 -4.6M3 -10.4C4.2 -9 5 -7.2 5.2 -5.4" fill="none" stroke="#3A2618" strokeWidth={0.7} />
            <path d="M1.8 -7.4l1.6 -0.6M2.6 -5.4l1.6 -0.6" fill="none" stroke="#F0E6D6" strokeWidth={0.6} strokeLinecap="round" />
          </g>
          <g className={i === 0 ? 'kz-front-peck' : undefined}>
            <circle cx="-3.6" cy="-11" r="3.4" fill="#D8C8B0" />
            <path d="M-6.8 -12C-6 -14.6 -2.6 -15.2 -0.6 -13.2C-0.2 -12.4 -0.4 -11.4 -0.8 -10.8C-2.8 -12.4 -5 -12.6 -6.8 -12Z" fill="#7E4424" />
            <path d="M-6.4 -9.4C-5.6 -7.8 -4 -7.6 -3 -8.4C-3.8 -9.4 -5.2 -9.8 -6.4 -9.4Z" fill="#1A1614" />
            <circle cx="-2.6" cy="-10.2" r="0.9" fill="#1A1614" />
            <path d="M-6.4 -11.4h2" fill="none" stroke="#1A1614" strokeWidth={0.6} />
            <circle cx="-5" cy="-11.5" r="0.5" fill="#0C0A0A" />
            <path d="M-6.9 -11.2L-9 -10.5L-6.9 -9.9Z" fill="#2A2420" />
          </g>
        </g>
      ))}
    </>
  )
}

// Shiokara-tombo macho pousado na ponta do giboshi no verão: o tórax cinza-azulado, o abdômen azul-pálido empoado de
// ponta preta, os olhos verde-azulados e as quatro asas transparentes, que ele baixa e ergue devagar.
function Dragonfly({ s }: { s: Season }) {
  return (
    <g transform={`translate(${pt(add(POST, [0, -125]))}) rotate(-14) scale(1.7)`} opacity={on(s, 1)}>
      <path d="M-1.6 0.6l-1.4 2.6M-0.4 0.8l0.2 2.6M0.8 0.6l1.4 2.4" fill="none" stroke="#1E1C18" strokeWidth={0.35} />
      <g className="kz-front-wings">
        <path d={[-104, -76, 104, 76].map((a) => lens([-0.4, -0.6], 10.5, a, 2.3, 0.6)).join('')} transform="scale(1 0.5)" fill="#F2F6F4" opacity={0.5} stroke="#5A6470" strokeWidth={0.3} />
        <path d="M-2.6 -5.2l-0.8 -0.2M1.6 -5.4l0.8 -0.2M-2.8 4l-0.8 0.2M1.8 4.2l0.8 0.2" fill="none" stroke="#3A3028" strokeWidth={0.8} strokeLinecap="round" />
      </g>
      <path d="M0.6 -0.4L12.4 0.6" fill="none" stroke="#A8C4DC" strokeWidth={1.5} strokeLinecap="round" />
      <path d="M10.4 0.4L13.6 0.7" fill="none" stroke="#1C2028" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M3 -0.9v1.5M5.4 -0.7v1.5M7.8 -0.5v1.5" fill="none" stroke="#5E7A94" strokeWidth={0.35} />
      <path d={blob([-0.8, -0.4], 2.1, 1.5, 3900, 0.2)} fill="#6E8498" />
      <circle cx="-3.2" cy="-0.8" r="1.25" fill="#3E8A86" />
      <circle cx="-3.5" cy="-1.1" r="0.35" fill="#BEEAE2" />
    </g>
  )
}

function Railing({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={FLOOR.boards} fill={shade(WOOD[s], 0.95)} />
      <path d={FLOOR.pale} fill={WOOD_LIGHT[s]} opacity={0.22} />
      <path d={FLOOR.grain} fill="none" stroke={WOOD_DARK[s]} strokeWidth={0.6} opacity={0.4} />
      <path d={FLOOR.knots} fill={WOOD_DARK[s]} opacity={0.5} />
      <path d={FLOOR.seams} fill="none" stroke="#120C08" strokeWidth={1.4} opacity={0.75} />
      <path d={FLOOR.seams} fill="none" stroke={WOOD_LIGHT[s]} strokeWidth={0.6} opacity={0.5} transform="translate(0 1.3)" />
      <path d={FLOOR.butts} fill="none" stroke="#120C08" strokeWidth={1.1} opacity={0.7} />
      <path d={FLOOR.nails} fill="none" stroke="#1A1410" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
      <path d={FLOOR.boards} fill={def.url('kz-front-floor')} />
      <path d={FLOOR.foot} fill="#0C0806" opacity={0.3} />
      <path d={FLOOR.petals} fill="#F8E2E8" opacity={on(s, 0) * 0.9} />
      <FallenLeaves pile={FLOOR.leaves} s={s} />
      <g opacity={on(s, 3)}>
        <path d={FLOOR.snow} fill={SNOW} />
        <path d={FLOOR.snow} fill={def.url('kz-front-drift')} />
        <path d={FLOOR.tracks} fill="none" stroke="#8A9AB4" strokeWidth={0.8} strokeLinecap="round" />
      </g>
      {RAIL.slice().reverse().map((r, i) => (
        <g key={i}>
          <path d={r.sill} fill={WOOD[s]} />
          <path d={r.sillTop} fill={WOOD_LIGHT[s]} />
          <path d={r.komas + r.studs} fill={shade(WOOD[s], 1.08)} />
          <path d={r.studShade} fill="#120C08" opacity={0.4} />
          <path d={r.mid} fill={WOOD[s]} />
          <path d={r.midShade} fill="#120C08" opacity={0.35} />
          <path d={r.midTop} fill={WOOD_LIGHT[s]} />
          <path d={r.blocks} fill={shade(WOOD[s], 0.9)} />
          <path d={r.top} fill={shade(WOOD[s], 1.05)} />
          <path d={r.topShade} fill="#120C08" opacity={0.45} />
          <path d={r.topGleam} fill={WOOD_LIGHT[s]} opacity={0.75} />
          <path d={r.grain} fill="none" stroke={WOOD_DARK[s]} strokeWidth={0.5} opacity={0.55} />
          <path d={r.cracks} fill="none" stroke="#120C08" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
          <path d={r.wear} fill="none" stroke={PALETTE.light[s]} strokeWidth={1.2} strokeLinecap="round" opacity={0.4} />
          <path d={r.nails} fill="none" stroke="#1A1410" strokeWidth={2.2} strokeLinecap="square" opacity={0.8} />
          <path d={r.lichen} fill={LICHEN[s]} opacity={0.5} />
          <path d={r.moss} fill={MOSS[s]} opacity={[0.8, 0.85, 0.7, 0][s]} />
          <g opacity={on(s, 3)}>
            <path d={r.snow} fill={SNOW} />
            <path d={r.snowShade} fill={SNOW_SHADE} opacity={0.7} />
          </g>
        </g>
      ))}
      {/* Pilar do canto: a face de cá clara, a da direita na sombra, a cinta de bronze e o giboshi (colarinho, pescoço, anéis e a cebola de ponta fina). */}
      <g transform={`translate(${pt(POST)})`}>
        <path d="M-9 5H9V-84H-9Z" fill={shade(WOOD[s], 1.1)} />
        <path d="M4 5H9V-84H4Z" fill="#120C08" opacity={0.42} />
        <path d="M-9 5V-84h2.2V5Z" fill={WOOD_LIGHT[s]} opacity={0.55} />
        <path d="M-5 -6C-5.6 -30 -4.4 -52 -5.2 -72M-1.6 2C-1 -20 -2.2 -40 -1.4 -66M1.8 -4C2.4 -26 1.4 -50 2 -70M-3.4 -40C-3 -46 -3.6 -52 -3.2 -58" fill="none" stroke={WOOD_DARK[s]} strokeWidth={0.5} opacity={0.6} />
        <path d="M0.4 -30C0 -38 0.8 -44 0.4 -50" fill="none" stroke="#120C08" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
        <path d="M-9.6 -76H9.6V-84H-9.6ZM-9.6 -2H9.6V5H-9.6Z" fill={BRONZE[s]} />
        <path d="M-9.6 -77.4H9.6M-9.6 -82.6H9.6M-9.6 -0.6H9.6" fill="none" stroke={BRONZE_LIGHT[s]} strokeWidth={0.5} opacity={0.7} />
        <path d="M-6.4 -80h.01M-2 -80h.01M2.4 -80h.01M6.6 -80h.01M-6 1.6h.01M0 1.6h.01M6 1.6h.01" fill="none" stroke={shade(BRONZE[s], 0.5)} strokeWidth={1.5} strokeLinecap="round" />
        <path d="M-8.6 -84H8.6L7.4 -88H-7.4Z" fill={shade(BRONZE[s], 0.8)} />
        <path d="M-5.4 -88H5.4V-93.4H-5.4Z" fill={BRONZE[s]} />
        <path d="M-8 -93.4H8L8.6 -95.2L8 -97H-8L-8.6 -95.2Z" fill={BRONZE[s]} />
        <path d="M-8 -97C-13.6 -104 -9.6 -113 -2.6 -118.4C-1.2 -119.6 -0.6 -121.6 0 -124.6C0.6 -121.6 1.2 -119.6 2.6 -118.4C9.6 -113 13.6 -104 8 -97Z" fill={BRONZE[s]} />
        <path d="M-8 -97C-13.6 -104 -9.6 -113 -2.6 -118.4C-1.2 -119.6 -0.6 -121.6 0 -124.6C0.6 -121.6 1.2 -119.6 2.6 -118.4C9.6 -113 13.6 -104 8 -97ZM-5.4 -88H5.4V-93.4H-5.4Z" fill={def.url('kz-front-bronze')} />
        <path d="M-7 -100C-9.6 -105 -7 -111.6 -2.6 -115.4" fill="none" stroke={BRONZE_LIGHT[s]} strokeWidth={1.3} strokeLinecap="round" opacity={0.75} />
        <path d="M-8.4 -95.2H8.4M-5.4 -90.6H5.4" fill="none" stroke={BRONZE_LIGHT[s]} strokeWidth={0.5} opacity={0.7} />
        <path d="M3.6 -99C6 -102.6 6.4 -107 4.6 -110.6M6 -98.6l1.4 -2.4M-3.6 -89.4v3M2.4 -92.6v3.4M-7.6 -94.4l2.4 0.2" fill="none" stroke={PATINA[s]} strokeWidth={1.2} strokeLinecap="round" opacity={0.75} />
        <path d="M-3.4 -104.4v6M-1.2 -105v6.6M1 -105v6.6M3.2 -104.4v6" fill="none" stroke={shade(BRONZE[s], 0.55)} strokeWidth={0.45} opacity={0.8} />
        <g opacity={on(s, 3)}>
          <path d="M-8.8 -106.4C-8.6 -112 -5 -116 -2.2 -118.8C-1.2 -120 -0.6 -122.4 0 -125.6C0.6 -122.4 1.2 -120 2.2 -118.8C5 -116 8.6 -112 8.8 -106.4C6 -108.4 3.6 -106.6 1.6 -108.2C-0.6 -106.4 -3 -108.6 -5 -107C-6.4 -106.2 -7.8 -105.6 -8.8 -106.4Z" fill={SNOW} />
          <path d="M-8.4 -95.6C-6 -98 6 -98 8.4 -95.6C6 -94.6 -6 -94.6 -8.4 -95.6ZM-9.6 -84.4C-6 -86.4 6 -86.4 9.6 -84.4C6 -83.6 -6 -83.6 -9.6 -84.4Z" fill={SNOW} />
          <path d="M-7.6 -108C-7 -112 -4.4 -115.4 -2 -117.6" fill="none" stroke={SNOW_SHADE} strokeWidth={0.8} strokeLinecap="round" />
        </g>
      </g>
      <g className="place-day">
        <Dragonfly s={s} />
        <g opacity={on(s, 3)}><Sparrows /></g>
      </g>
    </g>
  )
}

/*
 * Canto de baixo à esquerda: a beira do terraço do Okunoin. A terra escura com musgo e a fiada de pedras da borda; a
 * lanterna de pedra (Kasuga-dōrō) cortada pelo quadro, com a joia (hōju) sobre o colarinho de lótus, o chapéu (kasa)
 * sextavado de pontas reviradas (warabite), a câmara do fogo (hibukuro) de janela quadrada com a lua e o sol entalhados
 * nas faces do lado, a mesa (chūdai) de pétalas de lótus e o fuste (sao) com o anel; musgo no chapéu, liquens, escorridos.
 */
const GROUND_TOP = samples(18).map((u, k): Pt => [-10 + u * 700, 698 + (noise(k + 8000) - 0.5) * 8 + u * u * 18])
const groundAt = (seed: number): Pt => add(GROUND_TOP[Math.floor(noise(seed) * 17)], [noise(seed + 1) * 38, 3 + noise(seed + 2) * 14])
const BORDER = Array.from({ length: 9 }, (_, k): [Pt, number, number] => [[262 + k * 48 + noise(k + 8100) * 14, 713 + k * 1.2], 17 + noise(k + 8110) * 9, 8 + noise(k + 8120) * 4])
const EARTH = {
  soil: `${smooth(GROUND_TOP)}L690 730L-10 730Z`,
  moss: Array.from({ length: 40 }, (_, k) => blob(groundAt(k * 3 + 8200), 7 + noise(k + 8300) * 12, 2 + noise(k + 8320) * 2.4, 8340 + k * 3, 0.5)).join(''),
  tufts: Array.from({ length: 150 }, (_, k) => {
    const [x, y] = groundAt(k * 3 + 8500)
    return `M${num(x)} ${num(y)}l${num(-1.2)} ${num(-2.6)}M${num(x)} ${num(y)}v-3.4M${num(x)} ${num(y)}l1.2 -2.6`
  }).join(''),
  // Capim de beira de mato, em tufos de lâminas que arqueiam para os lados.
  blades: Array.from({ length: 130 }, (_, k) => {
    const [x, y] = add(GROUND_TOP[1 + Math.floor(noise(k + 8900) * 16)], [noise(k + 8950) * 38, 3])
    const [h, lean] = [7 + noise(k + 9000) * 11, (noise(k + 9050) - 0.5) * 16]
    return `M${num(x)} ${num(y)}q${num(lean * 0.2)} ${num(-h * 0.7)} ${num(lean)} ${num(-h)}`
  }).join(''),
  stones: BORDER.map(([c, rx, ry], k) => blob(c, rx, ry, 9100 + k * 3, 0.24)).join(''),
  stoneShade: BORDER.map(([c, rx, ry], k) => blob(add(c, [rx * 0.2, ry * 0.5]), rx * 0.8, ry * 0.5, 9130 + k * 3, 0.3)).join(''),
  stoneLit: BORDER.map(([c, rx, ry], k) => blob(add(c, [-rx * 0.25, -ry * 0.45]), rx * 0.5, ry * 0.3, 9160 + k * 3, 0.4)).join(''),
  stoneMoss: BORDER.map(([c, rx, ry], k) => blob(add(c, [0, -ry * 0.7]), rx * 0.7, ry * 0.36, 9190 + k * 3, 0.5)).join(''),
  stoneSnow: BORDER.map(([c, rx, ry], k) => blob(add(c, [0, -ry * 0.62]), rx * 0.86, ry * 0.5, 9220 + k * 3, 0.3)).join(''),
  leaves: leafPile(Array.from({ length: 34 }, (_, k): [Pt, number] => [groundAt(k * 3 + 9300), 4.5 + noise(k + 9400) * 4]), 9450, 0.5),
  petals: Array.from({ length: 90 }, (_, k) => lens(groundAt(k * 3 + 9500), 3, noise(k + 9800) * 360, 1.2)).join(''),
  snow: `${smooth(GROUND_TOP.map(([x, y], k): Pt => [x, y - 3 - noise(k + 9900) * 3]))}L690 730L-10 730Z`,
  thaw: Array.from({ length: 16 }, (_, k) => blob(groundAt(k * 3 + 9950), 5 + noise(k + 9980) * 9, 1.2 + noise(k + 9990) * 1.4, 10000 + k * 3, 0.6)).join(''),
}
const TORO_X = 86
// Pontos de pedra sorteados nas faces da lanterna (liquens, furinhos): [x relativo, y].
const toroSpot = (seed: number): Pt => [[(noise(seed) - 0.5) * 108, 594 + noise(seed + 1) * 12], [(noise(seed) - 0.5) * 50, 616 + noise(seed + 1) * 46], [(noise(seed) - 0.5) * 70, 668 + noise(seed + 1) * 20], [(noise(seed) - 0.5) * 26, 694 + noise(seed + 1) * 26]][Math.floor(noise(seed + 2) * 4)] as Pt
const TORO = {
  lichen: Array.from({ length: 46 }, (_, k) => blob(toroSpot(k * 3 + 10100), 1.4 + noise(k + 10300) * 3.4, 0.9 + noise(k + 10320) * 1.6, 10340 + k * 3, 0.6)).join(''),
  pits: Array.from({ length: 150 }, (_, k) => fleck(toroSpot(k * 3 + 10500))).join(''),
  moss: [...Array.from({ length: 12 }, (_, k): Pt => [-56 + k * 10 + noise(k + 11000) * 6, 601 - Math.abs(k - 5.5) * 0.4 - (1 - Math.abs(k - 5.5) / 6) * 16]), [-4, 556], [5, 560], [-36, 672], [30, 671], [-10, 670]]
    .map((c, k) => blob(c as Pt, 5 + noise(k + 11020) * 6, 1.8 + noise(k + 11040) * 1.6, 11060 + k * 3, 0.5, (k - 5.5) * (k < 12 ? 2.6 : 0))).join(''),
  mossTufts: Array.from({ length: 70 }, (_, k) => fleck([(noise(k + 11200) - 0.5) * 104, 603 - (1 - Math.abs(noise(k + 11200) - 0.5) * 2) * 17 + noise(k + 11300) * 3])).join(''),
  // Escorridos escuros da chuva debaixo do chapéu e da mesa.
  drips: Array.from({ length: 14 }, (_, k) => {
    const [x, y] = k < 9 ? [(noise(k + 11400) - 0.5) * 50, 613] : [(noise(k + 11400) - 0.5) * 28, 692]
    return `M${num(x)} ${num(y)}v${num(5 + noise(k + 11420) * 16)}`
  }).join(''),
}

function StoneLantern({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g transform={`translate(${TORO_X} 0)`}>
      <path d="M-15 692H15V732H-15Z" fill={STONE[s]} />
      <path d="M5 692H15V732H5Z" fill="#0E0E0C" opacity={0.3} />
      <path d="M-17 700H17V707H-17Z" fill={shade(STONE[s], 1.1)} />
      <path d="M-17 707H17V709H-17Z" fill="#0E0E0C" opacity={0.35} />
      <path d="M-40 664H40L42 668L40 674H-40L-42 668Z" fill={shade(STONE[s], 1.12)} />
      <path d="M-40 674H40C36 684 28 690 22 692H-22C-28 690 -36 684 -40 674Z" fill={STONE[s]} />
      <path d="M-38 675C-32 676 -28 684 -24 691M-24 675C-20 677 -16 684 -14 691M-8 675C-6 678 -4 685 -4 691M8 675C6 678 4 685 4 691M24 675C20 677 16 684 14 691M38 675C32 676 28 684 24 691M-31 675C-30 680 -30 684 -32 687M-16 675C-14 680 -14 685 -15 689M0 675v14M16 675C14 680 14 685 15 689M31 675C30 680 30 684 32 687" fill="none" stroke={STONE_DARK[s]} strokeWidth={0.8} opacity={0.8} />
      <path d="M12 674H40C36 684 28 690 22 692H10Z" fill="#0E0E0C" opacity={0.25} />
      <path d="M-27 611H27V664H-27Z" fill={shade(STONE[s], 0.96)} />
      <path d="M-27 611H-13V664H-27Z" fill={PALETTE.light[s]} opacity={0.12} />
      <path d="M13 611H27V664H13Z" fill="#0E0E0C" opacity={0.36} />
      <path d="M-13 611V664M13 611V664M-27 616H27M-27 659H27" fill="none" stroke={STONE_DARK[s]} strokeWidth={0.9} opacity={0.8} />
      <path d="M-9 622H9V652H-9Z" fill="#0E0C0A" />
      <path d="M-9 622H9V652H-9Z" fill={def.url('kz-front-ember')} opacity={0.5} />
      <path d="M-9 632H9M-9 642H9M-3 622V652M3 622V652" fill="none" stroke={STONE[s]} strokeWidth={1.2} opacity={0.9} />
      <path d="M-22.5 630a5.5 7 0 1 0 0 14a4 5.4 0 1 1 0 -14Z" fill="#0E0C0A" opacity={0.8} />
      <circle cx="20" cy="637" r="4.6" fill="#0E0C0A" opacity={0.85} />
      <path d="M-50 606H50L46 611H-46Z" fill={STONE_DARK[s]} />
      <path d="M-9 572C-22 584 -44 594 -66 591C-69 595 -67 602 -62 606L62 606C67 602 69 595 66 591C44 594 22 584 9 572Z" fill={STONE[s]} />
      <path d="M-9 572C-22 584 -44 594 -66 591C-69 595 -67 602 -62 606L-22 606C-18 594 -10 580 -3 572Z" fill={PALETTE.light[s]} opacity={0.16} />
      <path d="M3 572C10 580 18 594 22 606L62 606C67 602 69 595 66 591C44 594 22 584 9 572Z" fill="#0E0E0C" opacity={0.3} />
      <path d="M-3 572C-10 580 -18 594 -22 606M3 572C10 580 18 594 22 606" fill="none" stroke={STONE_DARK[s]} strokeWidth={1} opacity={0.8} />
      <path d="M-62 600H62L62 606H-62Z" fill="#0E0E0C" opacity={0.2} />
      <path d="M-66 591C-70 588 -70 583 -66 581C-64 584 -62 588 -58 591M66 591C70 588 70 583 66 581C64 584 62 588 58 591" fill={STONE[s]} stroke={STONE_DARK[s]} strokeWidth={0.8} />
      <path d="M-11 566H11L8 573H-8Z" fill={shade(STONE[s], 0.9)} />
      <path d="M-11 566C-8 569 -5 570 -3 573M-4 566C-3 569 -2 571 -1 573M4 566C3 569 2 571 1 573M11 566C8 569 5 570 3 573" fill="none" stroke={STONE_DARK[s]} strokeWidth={0.6} />
      <path d="M-7 566C-11.6 558 -6 550 0 543C6 550 11.6 558 7 566Z" fill={STONE[s]} />
      <path d="M-5.6 564C-8.6 558 -5 552 -1 546.4" fill="none" stroke={PALETTE.light[s]} strokeWidth={1.2} strokeLinecap="round" opacity={0.4} />
      <path d="M1 545C5 550 9.6 558 6 566H2C5 558 4 551 1 545Z" fill="#0E0E0C" opacity={0.28} />
      <path d={TORO.drips} fill="none" stroke="#0E0E0C" strokeWidth={1.6} strokeLinecap="round" opacity={0.22} />
      <path d={TORO.pits} fill="none" stroke={STONE_DARK[s]} strokeWidth={1.1} strokeLinecap="round" opacity={0.4} />
      <path d={TORO.lichen} fill={LICHEN[s]} opacity={0.55} />
      <path d="M-20 618C-18 626 -21 634 -19 644M17 660C19 664 18 668 20 672" fill="none" stroke="#0E0E0C" strokeWidth={0.7} opacity={0.6} />
      <path d={TORO.moss} fill={MOSS_DARK[s]} opacity={[0.9, 0.9, 0.8, 0.5][s]} transform="translate(0.6 1.2)" />
      <path d={TORO.moss} fill={MOSS[s]} opacity={[0.95, 0.95, 0.85, 0.5][s]} />
      <path d={TORO.mossTufts} fill="none" stroke={MOSS_LIGHT[s]} strokeWidth={1.2} strokeLinecap="round" opacity={[0.8, 0.8, 0.6, 0.2][s]} />
      <g opacity={on(s, 3)}>
        <path d="M-9 571C-22 582 -44 591 -67 588C-71 585 -70 580 -66 578C-62 583 -52 585 -44 582C-34 580 -22 572 -12 566C-9 563 -9 559 -6.4 554C-5 550 -2 546 0 541C2 546 5 550 6.4 554C9 559 9 563 12 566C22 572 34 580 44 582C52 585 62 583 66 578C70 580 71 585 67 588C44 591 22 582 9 571C6 574 -6 574 -9 571Z" fill={SNOW} />
        <path d="M9 571C22 582 44 591 67 588C60 589.6 50 589 42 586.6C30 583 18 576 9 571Z" fill={SNOW_SHADE} opacity={0.8} />
        <path d="M-40 665C-30 661 30 661 40 665C30 667 -30 667 -40 665ZM-17 700.6C-10 698 10 698 17 700.6C10 702 -10 702 -17 700.6Z" fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Nanten (bambu-celeste) atrás da lanterna: hastes finas e retas, sem galho, com as folhas compostas só no alto, de
 * folíolos em lança aos pares; o cacho em pirâmide no topo, de florzinhas brancas em junho e de bagas que avermelham no
 * outono e ficam vermelho-vivas no inverno, quando a folhagem também tira para o bronze.
 */
const nanten = (base: Pt, h: number, lean: number, seed: number) => {
  const top = add(base, [lean, -h])
  const leaflets: string[][] = [[], []]
  const rachis: string[] = []
  for (let k = 0; k < 7; k++) {
    const a = -172 + k * 27 + (noise(seed + k) - 0.5) * 16
    const from = add(top, [0, 4 + (k % 3) * 7])
    const len = h * (0.3 + noise(seed + k + 10) * 0.16)
    const c: Pt[] = [from, add(from, polar(len * 0.4, a - 14)), add(from, polar(len * 0.8, a)), add(add(from, polar(len, a)), [0, len * 0.22])]
    rachis.push(`M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`)
    for (const [j, t] of [0.3, 0.46, 0.62, 0.78, 0.94].entries()) {
      const p = at(c, t)
      const dir = angleOf(at(c, t - 0.05), at(c, Math.min(1, t + 0.05)))
      const sides = j === 4 ? [0] : [-52, 52]
      sides.forEach((d, m) => leaflets[(k + j + m) % 2].push(lens(p, 9 + noise(seed + k * 9 + j + m + 30) * 5, dir + d + (90 - dir - d) * 0.2, 2.1, 0.4)))
    }
  }
  // O cacho pende para o lado da haste; as bagas enchem um cone torto.
  const tip = add(top, [lean * 0.8 + 12, 26])
  const berries = Array.from({ length: 46 }, (_, k) => inside(towards(top, tip, 0.25 + noise(seed + k + 100) * 0.75), 9 * (1.1 - noise(seed + k + 100) * 0.6), 5, seed + k * 3 + 200))
  return {
    stem: limb([base, add(base, [lean * 0.1, -h * 0.4]), add(base, [lean * 0.6, -h * 0.75]), top], 2.2, 1.2),
    rings: [0.22, 0.44, 0.63, 0.8].map((t) => `M${pt(add(towards(base, top, t), [-2, 0]))}h4`).join(''),
    rachis: rachis.join(''),
    leaflets: leaflets.map((l) => l.join('')),
    stalks: berries.filter((_, k) => k % 3 === 0).map((b) => `M${pt(top)}L${pt(b)}`).join(''),
    berries: berries.map((b) => dot(b, 1.9)).join(''),
    glints: berries.map((b) => fleck(add(b, [-0.6, -0.7]))).join(''),
  }
}
const NANTEN = [nanten([184, 724], 118, -16, 12000), nanten([212, 724], 92, 10, 12300), nanten([160, 724], 76, -8, 12600), nanten([238, 724], 64, 14, 12900)]
const NANTEN_LEAF = [['#7A8A3A', '#2E5E2C', '#4E6A2E', '#8A3E2A'], ['#B4603A', '#3E7434', '#8A6A30', '#A84A2E']]

/*
 * Azaleia (tsutsuji) podada em almofada: as folhinhas ovais miúdas e, na primavera, coberta de flores magenta em funil
 * de cinco lobos, com as pintas escuras no lobo de cima e os estames compridos saltando para fora.
 */
const MOUND: [Pt, number, number][] = [[[306, 702], 58, 24], [[364, 696], 54, 28], [[414, 706], 40, 20]]
const moundSpot = (seed: number, pull = 1): Pt => {
  const [c, rx, ry] = MOUND[Math.floor(noise(seed) * 3)]
  return inside(c, rx * pull, ry * pull, seed + 1)
}
const AZALEA_FLOWERS = Array.from({ length: 46 }, (_, k) => ({ c: add(moundSpot(k * 5 + 13500, 0.92), [0, -7]), r: 5 + noise(k + 13800) * 2, face: noise(k + 13900) * 360, tilt: 0.6 + noise(k + 13950) * 0.4 }))
const AZALEA = {
  body: MOUND.map(([c, rx, ry], k) => blob(c, rx, ry, 13000 + k * 3, 0.16)).join(''),
  shade: MOUND.map(([c, rx, ry], k) => blob(add(c, [rx * 0.14, ry * 0.4]), rx * 0.86, ry * 0.62, 13020 + k * 3, 0.2)).join(''),
  leaves: [0, 1, 2].map((tone) => Array.from({ length: 150 }, (_, k) => lens(moundSpot(tone * 1000 + k * 3 + 13100), 4.4 + noise(k + 13300) * 2.4, noise(tone * 500 + k + 13400) * 360, 1.5)).join('')),
  petals: AZALEA_FLOWERS.map(({ c, r, face, tilt }) => [0, 72, 144, 216, 288].map((d) => lens(c, r, face + d, r * 0.42 * tilt, 0.55)).join('')).join(''),
  throats: AZALEA_FLOWERS.map(({ c, r }) => dot(c, r * 0.24)).join(''),
  spots: AZALEA_FLOWERS.flatMap(({ c, r, face }) => [-8, 0, 8].map((d) => fleck(add(c, polar(r * 0.5, face + d))))).join(''),
  stamens: AZALEA_FLOWERS.flatMap(({ c, r, face }) => [150, 180, 210].map((d) => `M${pt(c)}Q${pt(add(c, polar(r * 0.6, face + d)))} ${pt(add(c, polar(r * 1.05, face + d + 14)))}`)).join(''),
  anthers: AZALEA_FLOWERS.flatMap(({ c, r, face }) => [150, 180, 210].map((d) => fleck(add(c, polar(r * 1.05, face + d + 14))))).join(''),
  buds: Array.from({ length: 30 }, (_, k) => lens(add(moundSpot(k * 5 + 14000, 0.95), [0, -6]), 4.6, -90 + (noise(k + 14200) - 0.5) * 70, 1.4, 0.5)).join(''),
  snow: MOUND.map(([c, rx, ry], k) => blob(add(c, [0, -ry * 0.5]), rx * 0.84, ry * 0.5, 14300 + k * 3, 0.3)).join(''),
  snowGaps: Array.from({ length: 26 }, (_, k) => blob(add(moundSpot(k * 5 + 14400, 0.8), [0, -8]), 2.4 + noise(k + 14500) * 3, 1.2, 14600 + k * 3, 0.6)).join(''),
}

/*
 * Hagi (trevo-de-arbusto), uma das sete ervas do outono: hastes finas que sobem e arqueiam até quase o chão, com as
 * folhas de três folíolos redondos alternadas e, em setembro, as florzinhas de ervilha magenta e púrpura aos pares perto
 * das pontas. No inverno ficam só as hastes secas, cor de palha, com a neve presa nos arcos.
 */
const hagi = (base: Pt, seed: number, n = 11) => {
  const stems = Array.from({ length: n }, (_, k) => {
    const [dx, h] = [lerp(-128, 124, (k + noise(seed + k) * 0.6) / n), 62 + noise(seed + k + 20) * 30]
    return [base, add(base, [dx * 0.2, -h]), add(base, [dx * 0.75, -h * 1.05]), add(base, [dx, -h * 0.42])] as Pt[]
  })
  const nodes = stems.flatMap((c, k) => samples(12).slice(3).map((t, j) => ({ p: at(c, t), dir: angleOf(at(c, t - 0.04), at(c, Math.min(1, t + 0.04))), id: seed + k * 40 + j, t, j })))
  const trefoil = ({ p, dir, id, j }: (typeof nodes)[number]) => {
    const a = dir + (j % 2 ? 80 : -80)
    const c = add(p, polar(3.4, a))
    return { stalk: `M${pt(p)}L${pt(c)}`, leaf: [-58, 0, 58].map((d) => lens(c, 4.8 + noise(id + 60) * 1.8, a + d, 2.2, 0.55)).join('') }
  }
  const blooms = nodes.filter(({ t, id }) => t > 0.5 && noise(id + 70) < 0.75).flatMap(({ p, dir, id, j }) => [0, 1].map((m) => ({ c: add(p, polar(3 + m * 3.4, dir + (j % 2 ? -76 : 76))), a: dir + (j % 2 ? -110 : 110) + (noise(id + m + 80) - 0.5) * 40 })))
  return {
    stems: stems.map((c) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`).join(''),
    stalks: nodes.map((n0) => trefoil(n0).stalk).join(''),
    leaves: [0, 1].map((tone) => nodes.filter((_, k) => k % 2 === tone).map((n0) => trefoil(n0).leaf).join('')),
    // Estandarte (a pétala de cima, magenta) e a quilha com as asas (púrpura) de cada flor.
    banners: blooms.map(({ c, a }) => lens(c, 3.6, a, 1.9, 0.6)).join(''),
    keels: blooms.map(({ c, a }) => lens(c, 2.6, a + 150, 1.1, 0.5)).join(''),
    pods: nodes.filter(({ t, id }) => t > 0.6 && noise(id + 90) < 0.3).map(({ p, dir }) => lens(p, 4, dir + 70, 1.4)).join(''),
    snow: stems.map((c) => samples(8).slice(2, 7).map((t) => blob(add(at(c, t), [0, -1.4]), 3.4, 1.3, seed + t * 100, 0.4)).join('')).join(''),
  }
}
const HAGI = hagi([536, 726], 15000)
const HAGI_LEAF = [['#9CC25A', '#4E8A3A', '#8A9A3E', '#000000'], ['#B8D872', '#68A446', '#C0A848', '#000000']]

function Garden({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <g className="kz-front-nod" style={{ transformOrigin: '200px 724px', animationDuration: '8s' }}>
        {NANTEN.map((n, i) => (
          <g key={i}>
            <path d={n.stem} fill={['#7A6A44', '#6E6A3E', '#7A6240', '#6A5A46'][s]} />
            <path d={n.rings} fill="none" stroke="#3A2E1E" strokeWidth={0.7} opacity={0.7} />
            <path d={n.rachis} fill="none" stroke={['#A8563A', '#5E7A3A', '#8A6A3A', '#8A4630'][s]} strokeWidth={0.8} />
            {n.leaflets.map((d, k) => <path key={k} d={d} fill={NANTEN_LEAF[k][s]} />)}
            <path d={n.stalks} fill="none" stroke={['#8A9A4A', '#9AAA5A', '#A8563A', '#A8402E'][s]} strokeWidth={0.4} opacity={[0, 0.8, 0.9, 0.9][s]} />
            <path d={n.berries} fill={['#000000', '#F4F2E4', '#D8562A', '#D21E1A'][s]} opacity={[0, 0.9, 1, 1][s]} />
            <path d={n.glints} fill="none" stroke="#FFD8C8" strokeWidth={0.8} strokeLinecap="round" opacity={on(s, 2, 3) * 0.8} />
          </g>
        ))}
      </g>
      <path d={EARTH.soil} fill={['#2E2A1E', '#26281A', '#30281A', '#34322C'][s]} />
      <path d={EARTH.soil} fill={def.url('kz-front-soil')} />
      <path d={EARTH.moss} fill={MOSS_DARK[s]} opacity={0.9} />
      <path d={EARTH.tufts} fill="none" stroke={MOSS[s]} strokeWidth={0.7} strokeLinecap="round" opacity={0.9} />
      <path d={EARTH.blades} fill="none" stroke={PALETTE.grass[s]} strokeWidth={0.9} strokeLinecap="round" opacity={[0.9, 0.9, 0.8, 0.5][s]} />
      <StoneLantern s={s} />
      <path d={AZALEA.shade} fill="#0A1408" opacity={0.5} transform="translate(4 6)" />
      <path d={AZALEA.body} fill={['#2E5A2A', '#234E24', '#34502A', '#2E4630'][s]} />
      <path d={AZALEA.shade} fill="#0A1408" opacity={0.4} />
      {AZALEA.leaves.map((d, k) => <path key={k} d={d} fill={[['#3E7030', '#2E6028', '#4A5E2C', '#38523A'], ['#5E9240', '#3E7A30', '#7A6A30', '#4A6444'], ['#8ABA54', '#5A9A3C', '#A8582C', '#5E7450']][k][s]} opacity={0.9} />)}
      <g opacity={on(s, 0)}>
        <path d={AZALEA.buds} fill="#C83A7A" />
        <path d={AZALEA.petals} fill="#8A1E52" opacity={0.4} transform="translate(-0.6 1.2)" />
        <path d={AZALEA.petals} fill="#E8509A" />
        <path d={AZALEA.petals} fill="none" stroke="#F8A6CC" strokeWidth={0.35} />
        <path d={AZALEA.throats} fill="#B42868" />
        <path d={AZALEA.spots} fill="none" stroke="#7A1440" strokeWidth={0.8} strokeLinecap="round" />
        <path d={AZALEA.stamens} fill="none" stroke="#FBE2EE" strokeWidth={0.4} />
        <path d={AZALEA.anthers} fill="none" stroke="#5A2A3A" strokeWidth={0.9} strokeLinecap="round" />
      </g>
      <g opacity={on(s, 3)}>
        <path d={AZALEA.snow} fill={SNOW} />
        <path d={AZALEA.snowGaps} fill="#38523A" opacity={0.85} />
      </g>
      <path d={EARTH.stones} fill={STONE[s]} />
      <path d={EARTH.stoneShade} fill="#0E0E0C" opacity={0.35} />
      <path d={EARTH.stoneLit} fill={PALETTE.light[s]} opacity={0.22} />
      <path d={EARTH.stoneMoss} fill={MOSS[s]} opacity={[0.9, 0.9, 0.8, 0][s]} />
      <g className="kz-front-nod" style={{ transformOrigin: '536px 726px', animationDelay: '-3s' }}>
        <path d={HAGI.stems} fill="none" stroke={['#7A8A4A', '#5E7A3E', '#8A6A44', '#B49A6E'][s]} strokeWidth={1} strokeLinecap="round" />
        <g opacity={[1, 1, 1, 0][s]}>
          <path d={HAGI.stalks} fill="none" stroke={HAGI_LEAF[0][s]} strokeWidth={0.4} />
          {HAGI.leaves.map((d, k) => <path key={k} d={d} fill={HAGI_LEAF[k][s]} />)}
        </g>
        <g opacity={on(s, 2)}>
          <path d={HAGI.banners} fill="#D8489A" />
          <path d={HAGI.keels} fill="#8A2E8A" />
        </g>
        <g opacity={on(s, 3)}>
          <path d={HAGI.pods} fill="#8A6A44" />
          <path d={HAGI.snow} fill={SNOW} />
        </g>
      </g>
      <path d={EARTH.petals} fill="#F8E2E8" opacity={on(s, 0) * 0.9} />
      <FallenLeaves pile={EARTH.leaves} s={s} />
      <g opacity={on(s, 3)}>
        <path d={EARTH.snow} fill={SNOW} />
        <path d={EARTH.snow} fill={def.url('kz-front-drift')} />
        <path d={EARTH.thaw} fill="#3A382E" opacity={0.7} />
        <path d={EARTH.stoneSnow} fill={SNOW} />
        <path d={EARTH.blades} fill="none" stroke="#B4A47A" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
      </g>
    </g>
  )
}

/*
 * O que se solta de vez em quando: pétalas da cerejeira na primavera (caem para fora do quadro pela esquerda, longe do
 * pagode), folhas do bordo no outono (descem rente à borda direita) e a gota que pinga do pingente do beiral no inverno.
 * Cada uma cai (translate no grupo de fora) enquanto adeja e gira (no de dentro): [x, y, dx, dy, segundos, atraso].
 */
const PETAL_FALLS = [[96, 70, -70, 330, 11, 0], [58, 96, -90, 280, 13, -5], [128, 58, -110, 380, 15, -9]]
const LEAF_FALLS = [[1196, 190, -46, 380, 12, 0], [1238, 300, -30, 300, 14, -6], [1126, 120, 60, 420, 16, -10]]
const fallStyle = ([, , dx, dy, seconds, delay]: number[]) => ({ '--kz-front-dx': `${dx}px`, '--kz-front-dy': `${dy}px`, animationDuration: `${seconds}s`, animationDelay: `${delay}s` }) as CSSProperties
const DRIP_AT = eaveAt(0.36, -1)

function Falling({ s }: { s: Season }) {
  return (
    <>
      <g opacity={on(s, 0)}>
        {PETAL_FALLS.map((f, i) => (
          <g key={i} className="kz-front-fall" style={fallStyle(f)}>
            <path className="kz-front-flutter" d={lens([f[0], f[1]], 5, 30 + i * 50, 2.2, 0.6)} fill="#FCEEF2" stroke="#EEBECA" strokeWidth={0.3} style={{ animationDelay: `${-i * 0.9}s` }} />
          </g>
        ))}
      </g>
      <g opacity={on(s, 2)}>
        {LEAF_FALLS.map((f, i) => (
          <g key={i} className="kz-front-fall" style={fallStyle(f)}>
            <path className="kz-front-flutter" d={mapleLeaf([f[0], f[1]], 10, 60 + i * 70, 0.7)} fill={FALLEN[i]} style={{ animationDelay: `${-i * 1.3}s` }} />
          </g>
        ))}
      </g>
      <path className="kz-front-drip" d={dot(add(DRIP_AT, [0, 14]), 1.2)} fill="#FFFFFF" opacity={on(s, 3)} />
    </>
  )
}

export function Front({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        {/* Forro do beiral: o fundo, longe da beirada, fica no escuro. */}
        <linearGradient id={def.id('kz-front-eave')} gradientUnits="userSpaceOnUse" x1="1150" y1="60" x2="1230" y2="-20">
          <stop offset="0" stopColor="#000000" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.6} />
        </linearGradient>
        {/* A luz fraca da vela atrás dos painéis das lanternas. */}
        <linearGradient id={def.id('kz-front-ember')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A2410" />
          <stop offset="0.6" stopColor={['#C88A3A', '#B47A30', '#E09A3A', '#E8A848'][s]} />
          <stop offset="1" stopColor="#6A3A14" />
        </linearGradient>
        {/* Piso: lavado de luz perto da beira, escuro para o canto de baixo, debaixo do beiral. */}
        <linearGradient id={def.id('kz-front-floor')} gradientUnits="userSpaceOnUse" x1="1160" y1="640" x2="1250" y2="740">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.2} />
          <stop offset="0.4" stopColor="#000000" stopOpacity={0.05} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.5} />
        </linearGradient>
        {/* Volume da cebola do giboshi: a luz vem da esquerda. */}
        <linearGradient id={def.id('kz-front-bronze')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={BRONZE_LIGHT[s]} stopOpacity={0.4} />
          <stop offset="0.45" stopColor="#000000" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.55} />
        </linearGradient>
        <linearGradient id={def.id('kz-front-soil')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={MOSS[s]} stopOpacity={0.5} />
          <stop offset="0.5" stopColor="#000000" stopOpacity={0.1} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.5} />
        </linearGradient>
        {/* A neve azulada onde afunda, longe da luz. */}
        <linearGradient id={def.id('kz-front-drift')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SNOW_SHADE} stopOpacity={0} />
          <stop offset="1" stopColor={SNOW_SHADE} stopOpacity={0.9} />
        </linearGradient>
        {/* O primeiro plano fecha no escuro nos cantos, como numa foto: o olho vai para o salão. */}
        <radialGradient id={def.id('kz-front-vignette')} gradientUnits="userSpaceOnUse" cx="640" cy="330" r="900" gradientTransform="matrix(1 0 0 0.62 0 125)">
          <stop offset="0.66" stopColor="#0A0C06" stopOpacity={0} />
          <stop offset="0.88" stopColor="#0A0C06" stopOpacity={[0.14, 0.18, 0.16, 0.08][s]} />
          <stop offset="1" stopColor="#0A0C06" stopOpacity={[0.28, 0.34, 0.3, 0.16][s]} />
        </radialGradient>
      </defs>
      <rect width={1280} height={720} fill={def.url('kz-front-vignette')} pointerEvents="none" />
      <Garden s={s} />
      <Railing s={s} />
      <FrameMaple s={s} far />
      <Eave s={s} />
      <FrameCherry s={s} />
      <FrameMaple s={s} far={false} />
      <Falling s={s} />
    </g>
  )
}
