import { add, angleOf, at, blob, frame, noise, num, polar, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { limb } from '../kinkakuji/trees'
import { PALETTE, SNOW, SNOW_SHADE, on, type Season } from './layout'

/**
 * Margem de onde se olha e moldura do Sagano Torokko, o que fica mais perto de quem olha, por cima do trem e dos barcos.
 * No canto de baixo à esquerda, a laje de chert cinza-clara onde quem olha está: blocos em degraus, com os estratos finos
 * na face e as faces de baixo comidas pelo rio, fendas com musgo, liquens, poças de chuva que espelham o céu, cascalho e
 * as raízes de uma árvore de fora do quadro; atrás dela, a yamabuki, a hortênsia-da-montanha (yama-ajisai) e a susuki,
 * e samambaias e capim nas fendas. No canto de baixo à direita, o matacão rolado pelo rio com a espuma batendo no pé, o
 * daimonji-sō numa fenda e a alvéola em cima. Emolduram a vista um galho de bordo que entra pelo canto de cima à direita
 * e um de cerejeira silvestre (yamazakura) pelo da esquerda, só nos cantos: a faixa do trem, a treliça da ponte e o canal
 * dos barcos (que saem por baixo, entre x 420 e 520) ficam livres.
 *
 * Primavera: a yamazakura em flor com as folhas novas cor de bronze e o mejiro nas flores, a yamabuki amarela, violetas,
 * brotos de samambaia enrolados, pétalas nas poças e o lagarto de cauda azul ao sol. Verão: verde fundo, a hortênsia
 * azul, a perereca e os amenbo na poça. Outono: bordos vermelhos, laranja e amarelos, folhas caídas na pedra e nas poças,
 * a susuki em pluma com a libélula vermelha pousada, o daimonji-sō florido e o caranguejo de rio. Inverno: galhos nus
 * com neve, neve na laje e no matacão, poças congeladas, pingentes de gelo na beira e o tordo (tsugumi) na neve.
 * O sol vem do alto, atrás e à direita de quem olha: os tampos e as faces viradas para cá pegam a luz, os lados da
 * esquerda ficam na sombra.
 */

// Cores próprias por estação (primavera, verão, outono, inverno).
const ROCK_TOP = PALETTE.rockLight
const ROCK_FACE = PALETTE.rock
const ROCK_DARK = PALETTE.rockDark
const ROCK_WET = PALETTE.rockDark.map((c) => shade(c, 0.62))
const LICHEN = ['#C8CEB0', '#BCC6A2', '#CCC6A6', '#D6DAD6']
const LICHEN_GOLD = ['#D8A03C', '#D09232', '#E0A23A', '#C89A4A']
const MOSS_DARK = PALETTE.moss.map((c) => shade(c, 0.6))
const MOSS_LIGHT = ['#B8DA6C', '#8CBA4E', '#A8B05A', '#8EA27A']
const BARK_DARK = PALETTE.bark.map((c) => shade(c, 0.6))
const BARK_LIGHT = PALETTE.bark.map((c) => shade(c, 1.45))
const GRASS_DARK = PALETTE.grass.map((c) => shade(c, 0.62))
const FERN = ['#86BA50', '#4E8A3A', '#B49A48', '#7C7050']
const FERN_DARK = FERN.map((c) => shade(c, 0.62))
const WATER_SHADE = ['#183A34', '#10342E', '#1C362E', '#263A3C']
const ICE = '#DCE8F0'
// Folhas de bordo caídas no outono: carmim, laranja e amarelo.
const FALLEN = ['#B42616', '#DE561C', '#E8A42E']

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
// Folha em lente da base c até c + polar(len, deg), com largura w.
const lens = (c: Pt, len: number, deg: number, w: number, belly = 0.45) => {
  const m = add(c, polar(len * belly, deg))
  return `M${pt(c)}Q${pt(add(m, polar(w, deg - 90)))} ${pt(add(c, polar(len, deg)))}Q${pt(add(m, polar(w, deg + 90)))} ${pt(c)}Z`
}
// Tufinho de musgo: três traços abrindo para cima.
const tuft = ([x, y]: Pt, k: number) =>
  `M${num(x)} ${num(y)}l${num(-k)} ${num(-1.5 * k)}M${num(x)} ${num(y)}v${num(-2 * k)}M${num(x)} ${num(y)}l${num(k)} ${num(-1.5 * k)}`
// Mistura de duas cores #RRGGBB: as folhas do fundo do galho somem um pouco na névoa.
const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('')}`

// Linha quebrada pelos pontos ps: cada trecho partido em pedaços de ~step px desviados até amp px para os lados, a borda
// lascada do chert.
const rough = (ps: Pt[], seed: number, amp: number, step = 10): Pt[] => [
  ...ps.slice(0, -1).flatMap((a, i) => {
    const b = ps[i + 1]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(len / step))
    return Array.from({ length: n }, (_, k): Pt => {
      const j = k === 0 ? 0 : (noise(seed + i * 37 + k) - 0.5) * 2 * amp
      const [x, y] = towards(a, b, k / n)
      return [x - ((b[1] - a[1]) / len) * j, y + ((b[0] - a[0]) / len) * j]
    })
  }),
  ps[ps.length - 1],
]
// Ponto sorteado dentro de um contorno quase convexo: do centro c rumo a um ponto da borda.
const within = (rim: Pt[], c: Pt, seed: number, pull = 0.88): Pt =>
  towards(c, rim[Math.floor(noise(seed) * rim.length)], Math.sqrt(noise(seed + 1)) * pull)

// Sete lobos da folha do bordo-japonês (ângulo a partir do eixo e comprimento relativo): estreitos, fundos, os de baixo
// curtos.
const LOBES: Pt[] = [[-118, 0.42], [-78, 0.72], [-38, 0.92], [0, 1], [38, 0.92], [78, 0.72], [118, 0.42]]
// Folha com a base no pecíolo c, apontando para deg, de raio r; flat achata na vertical as deitadas na pedra ou na água.
const mapleLeaf = (c: Pt, r: number, deg: number, flat = 1) => {
  const p = (a: number, k: number) => {
    const [dx, dy] = polar(r * k, deg + a)
    return pt([c[0] + dx, c[1] + dy * flat])
  }
  return `M${pt(c)}${LOBES.map(([a, k], i) => `Q${p(a - 10, k * 0.55)} ${p(a, k)}Q${p(a + 10, k * 0.55)} ${i < 6 ? p((a + LOBES[i + 1][0]) / 2, 0.34) : pt(c)}`).join('')}Z`
}
const leafVeins = (c: Pt, r: number, deg: number) => LOBES.slice(1, 6).map(([a, k]) => `M${pt(c)}L${pt(add(c, polar(r * k * 0.8, deg + a)))}`).join('')
// Folhas espalhadas nas três cores do outono; cada lugar leva o tamanho.
const leafPile = (spots: [Pt, number][], seed: number, flat = 0.5) => [0, 1, 2].map((tone) =>
  spots.filter((_, k) => Math.floor(noise(seed + k) * 3) === tone).map(([c, r], k) => mapleLeaf(c, r, noise(seed + k * 7 + tone) * 360, flat)).join(''))

function FallenLeaves({ pile, s }: { pile: string[]; s: Season }) {
  return (
    <g opacity={on(s, 2)}>
      {pile.map((d, i) => <path key={i} d={d} fill={FALLEN[i]} />)}
    </g>
  )
}

/*
 * Laje da margem. Cada bloco de chert é um tampo (contorno em sentido horário a partir do canto de cima à esquerda) e a
 * face que desce drop px da borda que dá para quem olha (os pontos de i a j do tampo); slant recua o pé da face, onde o
 * rio come a pedra por baixo. A face leva os estratos finos (o chert do grupo Tanba se parte em camadas de poucos
 * centímetros) e as juntas em pé; o tampo, os degraus das camadas, as fendas, os furinhos, os liquens e o musgo que se
 * junta no fundo, rente ao bloco de trás.
 */
type Slab = ReturnType<typeof slab>
const slab = (top: Pt[], [i, j]: [number, number], drop: number, seed: number, slant = 0) => {
  const edge = rough(top.slice(i, j + 1), seed, 1.3, 8)
  const back = rough([...top.slice(j), ...top.slice(0, i + 1)], seed + 9, 1.6)
  const rim = [...edge, ...back.slice(1, -1)]
  const c = rim.reduce<Pt>((a, p) => add(a, [p[0] / rim.length, p[1] / rim.length]), [0, 0])
  const foot = edge.map(([x, y], k): Pt => [x - drop * slant * (0.6 + noise(seed + k + 20) * 0.5), y + drop * (0.82 + noise(seed + k + 21) * 0.36)])
  const across = (f: number, s0: number) => edge.map((p, k) => towards(p, foot[k], Math.min(0.98, Math.max(0.02, f + (noise(s0 + k) - 0.5) * 0.05))))
  const inner = (k: number, pull = 0.88) => within(rim, c, seed + 300 + k * 2, pull)
  const beds = samples(Math.max(3, Math.round(drop / 3.6))).slice(1, -1).map((f, b) => across(f, seed + 100 + b * 17))
  // Ponto da borda de trás do lado oposto à fração u da borda da frente: as fendas do tampo atravessam o bloco.
  const opposite = (u: number) => back[Math.round((1 - u) * (back.length - 1))]
  const cracks = Math.ceil(edge.length / 7)
  return {
    edge,
    foot,
    rim,
    c,
    top: poly(rim),
    face: poly([...edge, ...foot.slice().reverse()]),
    beds: beds.map(line).join(''),
    // A neve que fica nos degraus das camadas da face.
    bedSnow: beds.map((b, n) => b.slice(0, -1).map((p, k) => (noise(seed + n * 13 + k + 400) < 0.5 ? `M${pt(p)}L${pt(b[k + 1])}` : '')).join('')).join(''),
    joints: Array.from({ length: Math.ceil(edge.length / 5) }, (_, m) => {
      const k = Math.min(edge.length - 1, m * 5 + Math.floor(noise(seed + m + 40) * 4))
      const bend = add(towards(edge[k], foot[k], 0.45), [(noise(seed + m + 41) - 0.5) * 4, 0])
      return `M${pt(edge[k])}L${pt(bend)}L${pt(add(towards(edge[k], foot[k], 0.7 + noise(seed + m + 42) * 0.3), [(noise(seed + m + 43) - 0.5) * 4, 0]))}`
    }).join(''),
    // Lascas que saltaram da face: um triângulo de sombra embaixo da borda.
    spalls: edge.filter((_, k) => noise(seed + k + 50) < 0.18).map(([x, y], k) => {
      const w = 3 + noise(seed + k + 51) * 6
      return `M${num(x - w)} ${num(y + 0.6)}L${num(x + w)} ${num(y + 0.6)}L${num(x + w * 0.3)} ${num(y + 2 + noise(seed + k + 52) * drop * 0.35)}Z`
    }).join(''),
    wet: poly([...across(0.56, seed + 60), ...foot.slice().reverse()]),
    glints: across(0.78, seed + 70).filter((_, k) => k % 3 === 1).map((p, k) => `M${pt(p)}h${num(2 + noise(seed + k + 71) * 5)}`).join(''),
    lip: line(edge),
    crevice: line(back),
    ledges: [0.32, 0.62].map((f, b) => line(edge.map((p, k) => towards(p, add(c, [(noise(seed + b * 7 + 80) - 0.5) * 24, -4]), f + (noise(seed + b * 31 + k + 81) - 0.5) * 0.05)))).join(''),
    cracks: Array.from({ length: cracks }, (_, m) => {
      const u = (m + 0.3 + noise(seed + m + 120) * 0.4) / cracks
      const a = edge[Math.round(u * (edge.length - 1))]
      const end = towards(a, opposite(u), 0.3 + noise(seed + m + 121) * 0.5)
      return line([a, ...samples(5).slice(1).map((t, k) => add(towards(a, end, t), [(noise(seed + m * 9 + k + 122) - 0.5) * 7, (noise(seed + m * 9 + k + 130) - 0.5) * 2]))])
    }).join(''),
    // Manchas da pedra: a ferrugem do ferro do chert, o cinza mais escuro por onde a chuva escorre e as placas claras
    // onde a camada de cima saltou.
    rust: Array.from({ length: Math.round(rim.length / 7) }, (_, k) =>
      blob(inner(k + 1000, 0.75), 6 + noise(seed + k + 1010) * 12, 1.6 + noise(seed + k + 1011) * 2.4, seed + k * 3 + 1012, 0.6, (noise(seed + k + 1013) - 0.5) * 16)).join(''),
    stains: Array.from({ length: Math.round(rim.length / 4) }, (_, k) =>
      blob(inner(k + 1100, 0.8), 8 + noise(seed + k + 1110) * 16, 2 + noise(seed + k + 1111) * 3, seed + k * 3 + 1112, 0.5, (noise(seed + k + 1113) - 0.5) * 20)).join(''),
    pale: Array.from({ length: Math.round(rim.length / 6) }, (_, k) =>
      blob(inner(k + 1200, 0.75), 5 + noise(seed + k + 1210) * 10, 1.4 + noise(seed + k + 1211) * 2, seed + k * 3 + 1212, 0.4)).join(''),
    pits: Array.from({ length: Math.round(rim.length * 2.5) }, (_, k) => fleck(inner(k))).join(''),
    lichen: Array.from({ length: Math.round(rim.length * 0.6) }, (_, k) => {
      const r = 1.2 + noise(seed + k + 520) * 2.8
      return blob(inner(k + 500, 0.8), r * 1.5, r * 0.6, seed + k * 5 + 530, 0.7)
    }).join(''),
    lichenGold: Array.from({ length: Math.round(rim.length * 0.25) }, (_, k) => blob(inner(k + 800, 0.8), 1.4 + noise(seed + k + 810) * 1.8, 0.7, seed + k * 3 + 820, 0.6)).join(''),
    lichenDark: Array.from({ length: Math.round(rim.length * 0.5) }, (_, k) => fleck(inner(k + 900, 0.9))).join(''),
    moss: back.filter((_, k) => k % 2 === 0).map((p, k) => blob(towards(p, c, 0.04 + noise(seed + k + 200) * 0.1), 4 + noise(seed + k + 201) * 6, 1.4 + noise(seed + k + 202) * 1.6, seed + k * 3 + 203, 0.5)).join(''),
    mossTufts: back.flatMap((p, k) => [0, 1, 2].map((m) => tuft(towards(p, c, 0.03 + noise(seed + k * 3 + m + 250) * 0.1), 0.7 + noise(seed + k * 3 + m + 251) * 0.5))).join(''),
    snowLip: poly([...edge.map((p) => add(p, [0, -0.6])), ...edge.map((p, k) => add(p, [0, 1.6 + noise(seed + k + 90) * 2.6])).reverse()]),
    snowShade: poly([...across(0.02, seed + 91), ...across(0.18, seed + 92).reverse()]),
    thaw: Array.from({ length: Math.round(rim.length / 6) }, (_, k) => blob(inner(k + 700, 0.7), 3 + noise(seed + k + 710) * 6, 1 + noise(seed + k + 711) * 1.4, seed + k * 3 + 712, 0.6)).join(''),
    icicles: edge.filter((_, k) => noise(seed + k + 600) < 0.45).map(([x, y], k) => {
      const len = 3 + noise(seed + k + 610) * 10
      return `M${num(x - 1.3)} ${num(y + 1)}L${num(x + 0.1)} ${num(y + 1 + len)}L${num(x + 1.1)} ${num(y + 1)}Z`
    }).join(''),
  }
}

// Bloco pintado em camadas; wet é a faixa escura e brilhante do pé que fica na água.
function SlabArt({ b, s, wet = 0 }: { b: Slab; s: Season; wet?: number }) {
  const def = useDef()
  return (
    <g>
      <path d={b.face} fill={ROCK_FACE[s]} />
      <path d={b.face} fill={def.url('sg-shore-face')} />
      <path d={b.beds} fill="none" stroke={ROCK_DARK[s]} strokeWidth={0.9} opacity={0.5} />
      <path d={b.beds} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.6} opacity={0.3} transform="translate(0 1)" />
      <path d={b.joints} fill="none" stroke={ROCK_DARK[s]} strokeWidth={1.1} strokeLinejoin="round" opacity={0.7} />
      <path d={b.spalls} fill={ROCK_DARK[s]} opacity={0.45} />
      <path d={b.wet} fill={ROCK_WET[s]} opacity={wet * 0.7} />
      <path d={b.glints} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.7} strokeLinecap="round" opacity={wet * 0.55} />
      <path d={b.snowShade} fill={SNOW_SHADE} opacity={on(s, 3) * 0.6} />
      <path d={b.bedSnow} fill="none" stroke={SNOW} strokeWidth={1.2} strokeLinecap="round" opacity={on(s, 3)} />
      <path d={b.top} fill={ROCK_TOP[s]} />
      <path d={b.stains} fill={ROCK_DARK[s]} opacity={0.12} />
      <path d={b.pale} fill={PALETTE.light[s]} opacity={0.22} />
      <path d={b.rust} fill="#9A6A42" opacity={0.2} />
      <path d={b.top} fill={def.url('sg-shore-top')} />
      <path d={b.ledges} fill="none" stroke={ROCK_DARK[s]} strokeWidth={1.2} strokeLinejoin="round" opacity={0.35} transform="translate(-0.4 1)" />
      <path d={b.ledges} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.7} strokeLinejoin="round" opacity={0.45} />
      <path d={b.cracks} fill="none" stroke={ROCK_DARK[s]} strokeWidth={1} strokeLinejoin="round" opacity={0.75} />
      <path d={b.cracks} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.5} opacity={0.4} transform="translate(0.9 0.5)" />
      <path d={b.pits} fill="none" stroke={ROCK_DARK[s]} strokeWidth={1} strokeLinecap="round" opacity={0.3} />
      <path d={b.lichen} fill={LICHEN[s]} opacity={0.6} />
      <path d={b.lichenGold} fill={LICHEN_GOLD[s]} opacity={0.55} />
      <path d={b.lichenDark} fill="none" stroke="#2A2C28" strokeWidth={1.4} strokeLinecap="round" opacity={0.28} />
      <path d={b.crevice} fill="none" stroke="#121410" strokeWidth={2.6} strokeLinejoin="round" opacity={0.5} />
      <path d={b.moss} fill={MOSS_DARK[s]} opacity={0.7} transform="translate(-0.6 1)" />
      <path d={b.moss} fill={PALETTE.moss[s]} opacity={0.85} />
      <path d={b.mossTufts} fill="none" stroke={MOSS_LIGHT[s]} strokeWidth={0.55} strokeLinecap="round" />
      <path d={b.lip} fill="none" stroke={PALETTE.light[s]} strokeWidth={1.1} strokeLinejoin="round" opacity={0.55} />
      <g opacity={on(s, 3)}>
        <path d={b.top} fill={SNOW} />
        <path d={b.top} fill={def.url('sg-shore-snow')} />
        <path d={b.thaw} fill={ROCK_FACE[3]} opacity={0.8} />
        <path d={b.snowLip} fill={SNOW} />
        <path d={b.icicles} fill={ICE} opacity={wet} />
      </g>
    </g>
  )
}

/*
 * Os blocos da laje, de trás para a frente. A borda que dá para a água desce em diagonal, rente ao canal dos barcos
 * (BOAT_PATH ± BOAT_HALF·depth): x 386 em y 618, 338 em 646, 274 em 684, 227 em 720.
 */
const LEDGE = {
  far: slab([[-14, 506], [22, 498], [62, 503], [96, 518], [106, 531], [70, 538], [24, 541], [-14, 544]], [4, 7], 12, 3000),
  back: slab([[-14, 548], [30, 539], [92, 542], [146, 552], [192, 566], [212, 579], [168, 586], [98, 584], [38, 588], [-14, 590]], [5, 9], 14, 3100),
  mid: slab([[-14, 596], [56, 589], [138, 587], [222, 593], [292, 603], [338, 614], [318, 628], [262, 640], [190, 647], [110, 650], [40, 648], [-14, 652]], [5, 11], 20, 3200, 0.3),
  front: slab([[-14, 664], [52, 656], [134, 657], [196, 663], [238, 673], [258, 683], [240, 697], [194, 710], [130, 720], [60, 727], [-14, 730]], [5, 10], 34, 3300, 0.5),
}

// Borda de cima de um galho ou raiz (a cúbica c, raio r0 a r1), onde a neve assenta.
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
  return `M${[...side(a), ...side(b).reverse()].map(pt).join('L')}Z`
}
// Neve num galho: faixa sobre a borda de cima, grossa d no meio e afinando nas pontas.
const branchSnow = (c: Pt[], r0: number, r1: number, d: number) => {
  const edge = topEdge(c, r0, r1)
  const lid = edge.map(([x, y], k): Pt => [x, y - d * (0.35 + 0.65 * Math.sin((Math.PI * k) / 10))]).reverse()
  return `${smooth(edge)}L${pt(lid[0])}${through(lid)}Z`
}
// Marcas de través ao longo de um galho: as fendas da casca do bordo, as lenticelas compridas da cerejeira.
const barkMarks = (c: Pt[], r0: number, r1: number, n: number, seed: number, len = 0.45) => Array.from({ length: n }, (_, k) => {
  const t = (k + noise(seed + k)) / n
  const [x, y] = at(c, t)
  const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t)))
  const r = lerp(r0, r1, t) * 0.8
  const u = noise(seed + k + 50) * 1.2 - 0.7
  return `M${num(x + nx * r * u)} ${num(y + ny * r * u)}l${num(nx * r * len * 2)} ${num(ny * r * len * 2 + (noise(seed + k + 9) - 0.5) * 1.6)}`
}).join('')

/*
 * Poças de chuva nas concavidades da laje: o lado de lá espelha a encosta escura da garganta, o de cá o céu; a borda de
 * pedra molhada em volta. No outono boiam folhas de bordo, na primavera pétalas da yamazakura, no inverno congelam.
 */
// Contorno torto de poça, crescido grow px para fora (a borda molhada acompanha a água).
const pool = ([x, y]: Pt, rx: number, ry: number, seed: number, grow = 0) => {
  const ps = Array.from({ length: 14 }, (_, i): Pt => {
    const a = (i / 14) * 2 * Math.PI
    const k = 0.78 + noise(seed + i) * 0.34
    return [x + Math.cos(a) * (rx * k + grow), y + Math.sin(a) * (ry * k + grow * 0.5)]
  })
  return `M${pt(mid(ps[13], ps[0]))}${ps.map((p, i) => `Q${pt(p)} ${pt(mid(p, ps[(i + 1) % 14]))}`).join('')}Z`
}
const puddle = (c: Pt, rx: number, ry: number, seed: number) => ({
  rim: pool(c, rx, ry, seed, 2.6),
  water: pool(c, rx, ry, seed),
  shine: `M${num(c[0] - rx * 0.55)} ${num(c[1] + ry * 0.3)}q${num(rx * 0.35)} ${num(ry * 0.2)} ${num(rx * 0.8)} ${num(ry * 0.05)}`,
  // O galho da moldura espelhado, uma risca escura atravessando o céu da poça.
  twig: `M${num(c[0] - rx * 0.2)} ${num(c[1] + ry * 0.7)}q${num(rx * 0.25)} ${num(-ry * 0.6)} ${num(rx * 0.6)} ${num(-ry * 1.2)}`,
  cracks: Array.from({ length: 6 }, (_, k) => {
    const a = add(c, [(noise(seed + k * 4) - 0.5) * rx * 1.3, (noise(seed + k * 4 + 1) - 0.5) * ry])
    return `M${pt(a)}l${num((noise(seed + k * 4 + 2) - 0.5) * rx * 0.8)} ${num((noise(seed + k * 4 + 3) - 0.5) * ry * 0.9)}`
  }).join(''),
  frost: blob(add(c, [rx * 0.1, ry * 0.1]), rx * 0.7, ry * 0.6, seed + 21, 0.6),
  petals: Array.from({ length: Math.round(rx / 2.4) }, (_, k) => lens(add(c, [(noise(seed + k * 3 + 30) - 0.5) * rx * 1.5, (noise(seed + k * 3 + 31) - 0.5) * ry * 1.2]), 2.2, noise(seed + k * 3 + 32) * 360, 0.8)).join(''),
  leaves: leafPile(Array.from({ length: Math.round(rx / 7) }, (_, k): [Pt, number] => [add(c, [(noise(seed + k * 3 + 40) - 0.5) * rx * 1.4, (noise(seed + k * 3 + 41) - 0.5) * ry * 0.9]), 3 + noise(seed + k * 3 + 42) * 1.6]), seed + 50, 0.4),
})
type Puddle = ReturnType<typeof puddle>
const PUDDLES = [puddle([126, 620], 28, 6, 3500), puddle([90, 694], 34, 8, 3530), puddle([186, 689], 12, 3.6, 3560)]

function Puddles({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      {PUDDLES.map((p: Puddle, i) => (
        <g key={i}>
          <path d={p.rim} fill={ROCK_WET[s]} opacity={on(s, 0, 1, 2) * 0.3} />
          <path d={p.water} fill={def.url('sg-shore-puddle')} opacity={on(s, 0, 1, 2)} />
          <path d={p.twig} fill="none" stroke={BARK_DARK[s]} strokeWidth={0.8} opacity={on(s, 0, 1, 2) * 0.5} />
          <path d={p.shine} fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={on(s, 0, 1, 2) * 0.7} />
          <path d={p.petals} fill="#F8E4EA" opacity={on(s, 0)} />
          <FallenLeaves pile={p.leaves} s={s} />
          <g opacity={on(s, 3)}>
            <path d={p.water} fill={ICE} />
            <path d={p.frost} fill={SNOW} opacity={0.7} />
            <path d={p.cracks} fill="none" stroke="#9EB4C8" strokeWidth={0.5} strokeLinecap="round" />
            <path d={p.shine} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" />
          </g>
        </g>
      ))}
    </g>
  )
}

// Cascalho cinza-claro juntado pelas cheias nas bolsas da laje: cada seixo com o alto aceso e a sombra embaixo.
const GRAVEL = ([[[216, 691], 22, 5], [[150, 706], 18, 4], [[276, 617], 14, 3.4], [[24, 708], 16, 4]] as [Pt, number, number][]).flatMap(([c, rx, ry], g) =>
  Array.from({ length: Math.round(rx * 1.8) }, (_, k) => {
    const a = noise(g * 100 + k + 3600) * 2 * Math.PI
    const d = Math.sqrt(noise(g * 100 + k + 3700))
    return { at: [c[0] + Math.cos(a) * rx * d, c[1] + Math.sin(a) * ry * d] as Pt, r: 0.8 + noise(g * 100 + k + 3800) * 1.9 }
  }))
const PEBBLES = {
  body: GRAVEL.map(({ at: p, r }, k) => blob(p, r * 1.3, r * 0.75, 3900 + k, 0.3)).join(''),
  lit: GRAVEL.map(({ at: [x, y], r }) => dot([x + r * 0.3, y - r * 0.3], r * 0.45)).join(''),
  shadow: GRAVEL.map(({ at: [x, y], r }) => `M${num(x - r * 1.2)} ${num(y + r * 0.4)}q${num(r * 1.3)} ${num(r * 0.8)} ${num(r * 2.6)} 0`).join(''),
  // Alguns seixos rajados de quartzo branco e outros mais escuros, de ardósia.
  dark: GRAVEL.filter((_, k) => k % 5 === 0).map(({ at: p, r }, k) => blob(p, r * 1.2, r * 0.7, 3950 + k, 0.3)).join(''),
  veins: GRAVEL.filter((_, k) => k % 7 === 3).map(({ at: [x, y], r }) => `M${num(x - r)} ${num(y + r * 0.2)}l${num(r * 2)} ${num(-r * 0.5)}`).join(''),
}

function Gravel({ s }: { s: Season }) {
  return (
    <g>
      <path d={PEBBLES.shadow} fill="none" stroke="#141812" strokeWidth={0.9} opacity={0.4} />
      <path d={PEBBLES.body} fill={shade(ROCK_TOP[s], 0.92)} />
      <path d={PEBBLES.dark} fill={ROCK_DARK[s]} opacity={0.8} />
      <path d={PEBBLES.lit} fill={PALETTE.light[s]} opacity={0.5} />
      <path d={PEBBLES.veins} fill="none" stroke="#F4F2EC" strokeWidth={0.5} opacity={0.7} />
      <path d={PEBBLES.body} fill={SNOW} opacity={on(s, 3) * 0.85} />
    </g>
  )
}

// Raízes de um bordo de fora do quadro que atravessam o bloco de trás e mergulham na fenda, com musgo no lombo.
const ROOTS: { c: Pt[]; r: Pt }[] = [
  { c: [[-14, 551], [18, 552], [48, 566], [66, 591]], r: [5, 1.6] },
  { c: [[-14, 572], [8, 576], [24, 590], [34, 603]], r: [3.6, 1.2] },
  { c: [[16, 553], [40, 547], [70, 549], [98, 557]], r: [2.4, 0.8] },
  { c: [[46, 565], [60, 572], [88, 574], [112, 586]], r: [1.8, 0.6] },
]
const ROOT = {
  wood: ROOTS.map(({ c, r }) => limb(c, r[0], r[1])).join(''),
  shadow: ROOTS.map(({ c, r }) => limbBand(c, r[0], r[1], 0.1, 1)).join(''),
  gleam: ROOTS.map(({ c, r }) => limbBand(c, r[0], r[1], -0.85, -0.4)).join(''),
  marks: ROOTS.map(({ c, r }, k) => barkMarks(c, r[0], r[1], 10, 4000 + k * 17)).join(''),
  // A sombra que a raiz deita na pedra, para baixo e à esquerda, longe do sol.
  cast: ROOTS.map(({ c, r }) => limb(c.map((p) => add(p, [-1.5, 2.4])), r[0] * 1.1, r[1])).join(''),
  moss: ROOTS.slice(0, 2).flatMap(({ c, r }, j) => [0.2, 0.42, 0.6].map((t, k) => blob(add(at(c, t), [0, -r[0] * 0.6]), 3 + noise(j * 9 + k + 4050) * 3, 1.3, 4060 + j * 9 + k, 0.5))).join(''),
  snow: ROOTS.slice(0, 3).map(({ c, r }) => branchSnow(c, r[0], r[1], 2)).join(''),
}

function Roots({ s }: { s: Season }) {
  return (
    <g>
      <path d={ROOT.cast} fill="#141810" opacity={0.25} />
      <path d={ROOT.wood} fill={PALETTE.bark[s]} />
      <path d={ROOT.shadow} fill={BARK_DARK[s]} opacity={0.55} />
      <path d={ROOT.gleam} fill={BARK_LIGHT[s]} opacity={0.4} />
      <path d={ROOT.marks} fill="none" stroke={BARK_DARK[s]} strokeWidth={0.6} strokeLinecap="round" />
      <path d={ROOT.moss} fill={PALETTE.moss[s]} />
      <path d={ROOT.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Pedra rolada pelo rio, de base w na linha d'água y e altura h: o perfil de cima vai do pé esquerdo ao direito em nove
 * pontos; round baixo deixa o alto chato e os lados a pique.
 */
const ridge = ([x, y]: Pt, w: number, h: number, seed: number, round: number, jag = 0.2) => samples(8).map((u, i): Pt => {
  if (i === 0 || i === 8) return [x - w / 2 + w * u, y]
  return [x - w / 2 + w * u + (noise(seed + i * 3) - 0.5) * w * 0.05, y - h * Math.sin(Math.PI * u) ** round * (1 - jag / 2 + noise(seed + i) * jag)]
})
// Ponto do perfil na fração u da largura.
const topAt = (ps: Pt[], u: number) => {
  const f = Math.min(7.999, Math.max(0, u * 8))
  const i = Math.floor(f)
  return towards(ps[i], ps[i + 1], f - i)
}
// Faixa que acompanha o perfil do ponto i ao j (neve, musgo): grossa d no meio, afinando nas pontas, erguida lift px.
const cap = (ps: Pt[], i: number, j: number, d: number, lift = 0) => {
  const top = ps.slice(i, j + 1).map(([x, y]): Pt => [x, y - lift])
  const low = top.map(([x, y], k): Pt => [x, y + lift + d * Math.sin((Math.PI * k) / (top.length - 1)) ** 0.6]).reverse()
  return `${smooth(top)}L${pt(low[0])}${through(low)}Z`
}

type Boulder = ReturnType<typeof boulder>
// O lado da direita pega o sol; o da esquerda e o pé ficam na sombra. As faixas claras e escuras do chert dão a volta na
// pedra, e a água a poliu: brilhos compridos no alto do lado do sol.
const boulder = (c: Pt, w: number, h: number, seed: number, round = 0.6) => {
  const ps = ridge(c, w, h, seed, round, 0.26)
  const [x, y] = c
  const inside = (u: number, f: number): Pt => {
    const [px, top] = topAt(ps, u)
    return [px, lerp(top, y, f)]
  }
  const band = (f: number, tilt: number) => samples(12).map((u) => inside(0.03 + u * 0.94, Math.min(0.97, f + (u - 0.5) * tilt)))
  return {
    ps,
    base: y,
    body: `${smooth(ps)}L${pt(ps[0])}Z`,
    lit: `${smooth(ps.slice(4))}Q${num(ps[6][0] - w * 0.02)} ${num(lerp(ps[6][1], y, 0.7))} ${num(x + w * 0.1)} ${num(lerp(ps[4][1], y, 0.55))}Q${num(ps[4][0] + w * 0.02)} ${num(lerp(ps[4][1], y, 0.2))} ${pt(ps[4])}Z`,
    dim: `${smooth(ps.slice(0, 4).reverse())}L${num(x - w * 0.1)} ${num(y)}Q${num(ps[2][0] + w * 0.08)} ${num(lerp(ps[2][1], y, 0.5))} ${pt(ps[3])}Z`,
    bands: [0.22, 0.34, 0.47, 0.6, 0.74].map((f, k) => smooth(band(f + (noise(seed + k + 10) - 0.5) * 0.05, 0.18 + noise(seed + k + 11) * 0.08))).join(''),
    cracks: [0.28, 0.58, 0.8].map((u, k) => {
      const a = inside(u + (noise(seed + k + 20) - 0.5) * 0.08, 0.02)
      const len = (y - a[1]) * (0.3 + noise(seed + k + 21) * 0.4)
      return `M${pt(a)}l${num((noise(seed + k + 22) - 0.5) * w * 0.06)} ${num(len * 0.5)}l${num((noise(seed + k + 23) - 0.5) * w * 0.08)} ${num(len * 0.5)}`
    }).join(''),
    sheen: [0.6, 0.72].map((u, k) => smooth([inside(u - 0.08, 0.12 + k * 0.08), inside(u, 0.08 + k * 0.08), inside(u + 0.1, 0.16 + k * 0.1)])).join(''),
    pits: Array.from({ length: Math.ceil(w / 5) }, (_, k) => fleck(inside(0.1 + noise(seed + k * 3 + 30) * 0.8, 0.1 + noise(seed + k * 3 + 31) * 0.6))).join(''),
    lichen: Array.from({ length: Math.ceil(w / 9) }, (_, k) => {
      const r = 0.8 + noise(seed + k * 4 + 40) * w * 0.012
      return blob(inside(0.15 + noise(seed + k * 4 + 41) * 0.7, 0.1 + noise(seed + k * 4 + 42) * 0.45), r * 1.4, r, seed + k * 4 + 43, 0.7)
    }).join(''),
    moss: cap(ps, 2, 5, h * 0.12),
    mossTufts: Array.from({ length: Math.ceil(w / 2.5) }, (_, k) => tuft(inside(0.27 + noise(seed + k * 3 + 60) * 0.3, 0.01 + noise(seed + k * 3 + 61) * 0.08), 0.5 + w * 0.003)).join(''),
    wet: `M${pt(ps[0])}${through(samples(8).map((u) => inside(u, 0.84 + noise(seed + u * 20 + 70) * 0.06)))}L${pt(ps[8])}Z`,
    // O reflexo curto e escuro na água logo abaixo do pé, quebrado em faixas pela correnteza.
    mirror: samples(5).slice(0, -1).map((v, k) => {
      const yy = y + 2 + v * h * 0.34
      const half = (w / 2) * (0.92 - v * 0.5) * (0.85 + noise(seed + k + 80) * 0.2)
      return `M${num(x - half)} ${num(yy)}h${num(half * 2)}v${num(1.6 + (1 - v) * 2.4)}h${num(-half * 2)}Z`
    }).join(''),
    snow: cap(ps, 1, 7, h * 0.08, 1.2),
    snowShade: cap(ps, 1, 7, h * 0.13, 0.4),
  }
}

// Volume da pedra rolada: luz no alto à direita, sombra embaixo à esquerda.
function BoulderArt({ b, s, moss = 1 }: { b: Boulder; s: Season; moss?: number }) {
  const def = useDef()
  return (
    <g>
      <path d={b.mirror} fill={WATER_SHADE[s]} opacity={[0.45, 0.5, 0.45, 0.35][s]} />
      <path d={b.body} fill={ROCK_FACE[s]} />
      <path d={b.body} fill={def.url('sg-shore-volume')} />
      <path d={b.bands} fill="none" stroke={ROCK_DARK[s]} strokeWidth={2.2} opacity={0.18} />
      <path d={b.bands} fill="none" stroke={ROCK_TOP[s]} strokeWidth={1} opacity={0.35} transform="translate(0 -1.6)" />
      <path d={b.dim} fill={ROCK_DARK[s]} opacity={0.45} />
      <path d={b.lit} fill={PALETTE.light[s]} opacity={0.28} />
      <path d={b.sheen} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.35} />
      <path d={b.wet} fill={ROCK_WET[s]} opacity={0.5} />
      <path d={b.cracks} fill="none" stroke={ROCK_DARK[s]} strokeWidth={0.9} strokeLinecap="round" opacity={0.75} />
      <path d={b.pits} fill="none" stroke={ROCK_DARK[s]} strokeWidth={1} strokeLinecap="round" opacity={0.3} />
      <path d={b.lichen} fill={LICHEN[s]} opacity={0.45} />
      <g opacity={moss}>
        <path d={b.moss} fill={PALETTE.moss[s]} />
        <path d={b.mossTufts} fill="none" stroke={MOSS_LIGHT[s]} strokeWidth={0.5} strokeLinecap="round" />
      </g>
      <path d={b.snowShade} fill={SNOW_SHADE} opacity={on(s, 3)} />
      <path d={b.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Pedras na água rasa logo além da laje, fora do canal dos barcos.
const WATER_STONES = [boulder([300, 653], 34, 12, 4100, 0.5), boulder([338, 634], 24, 9, 4120, 0.5), boulder([288, 668], 20, 7, 4140, 0.6)]

/*
 * Espuma onde a água bate no pé da laje e das pedras: duas fileiras de traços curtos e quebrados, que se alternam (a
 * animação só mexe na opacidade e num deslocamento de 1 px). Some no inverno, quando a água mansa da beira congela.
 */
const foamRow = (ps: Pt[], seed: number, drop: number) => ps.slice(0, -1).map((p, k) => {
  if (noise(seed + k) < 0.35) return ''
  const q = ps[k + 1]
  return `M${pt(add(p, [0, drop]))}Q${pt(add(mid(p, q), [0, drop + 1.4]))} ${pt(add(q, [0, drop]))}`
}).join('')
const shoreFoot = (b: Slab, x0: number) => b.foot.filter(([x, y]) => x > x0 && y < 726)
const FOAM_LINES = [shoreFoot(LEDGE.mid, 236), shoreFoot(LEDGE.front, 150), ...WATER_STONES.map((w) => w.ps.map(([x], k): Pt => [x, w.base + Math.sin((Math.PI * k) / 8) * 1.4]))]
const FOAM = [0, 1].map((row) => FOAM_LINES.map((ps, k) => foamRow(ps, 4200 + row * 50 + k * 11, 0.8 + row * 2.2)).join(''))
// Bolhas e flocos parados na água mansa junto do pé.
const FOAM_FLECKS = FOAM_LINES.flatMap((ps, j) => ps.filter((_, k) => noise(j * 30 + k + 4300) < 0.5).map((p, k) => fleck(add(p, [(noise(j * 30 + k + 4310) - 0.5) * 6, 3 + noise(j * 30 + k + 4320) * 7])))).join('')
// Gelo fino da beira no inverno.
const SHORE_ICE = FOAM_LINES.slice(0, 2).map((ps) => poly([...ps, ...ps.slice().reverse().map((p, k) => add(p, [0, 3 + noise(k + 4400) * 5]))])).join('')

function Foam({ s }: { s: Season }) {
  return (
    <g>
      <path d={SHORE_ICE} fill={ICE} opacity={on(s, 3) * 0.7} />
      <g opacity={on(s, 0, 1, 2)}>
        <path d={FOAM_FLECKS} fill="none" stroke={PALETTE.foam[s]} strokeWidth={1.1} strokeLinecap="round" opacity={0.6} />
        <g className="sg-shore-foam" fill="none" stroke={PALETTE.foam[s]} strokeLinecap="round">
          <path d={FOAM[0]} strokeWidth={1.4} />
          <path d={FOAM[1]} strokeWidth={1} />
        </g>
      </g>
    </g>
  )
}

/*
 * Plantas da margem, geradas por touceira em c com escala k; cada uma devolve os caminhos de cada estilo já juntos, para
 * a touceira inteira sair em poucos paths.
 */

// Yamabuki (kerria): varas em arco, verdes o ano todo (no inverno ficam nuas, ainda verdes), folhas serrilhadas
// alternadas e as flores amarelo-gema de abril, de cinco pétalas; as folhas amarelam no outono.
const kerria = (c: Pt, k: number, seed: number, n = 10) => {
  const canes = Array.from({ length: n }, (_, j): Pt[] => {
    const lean = (j / (n - 1) - 0.5) * 2 + (noise(seed + j) - 0.5) * 0.3
    const len = (56 + noise(seed + j + 1) * 30) * k
    const b = add(c, [(noise(seed + j + 2) - 0.5) * 14 * k, 0])
    return [b, add(b, [lean * len * 0.1, -len * 0.8]), add(b, [lean * len * 0.62, -len * 1.02]), add(b, [lean * len + Math.sign(lean) * 8 * k, -len * 0.52])]
  })
  const nodes = canes.flatMap((cane, j) => samples(11).slice(3, -1).map((t, m) => {
    const { tx, ty } = frame(cane, t)
    const id = seed + j * 13 + m
    return { p: at(cane, t), a: angleOf([0, 0], [tx, ty]) + (m % 2 ? 58 : -58) + (noise(id) - 0.5) * 26, id }
  }))
  const blooms = nodes.filter(({ id }) => noise(id + 50) < 0.5).map(({ p, a, id }) => ({ p: add(p, polar(3.2 * k, a + 180)), turn: noise(id + 60) * 72 }))
  return {
    canes: canes.map((cn) => `M${pt(cn[0])}C${cn.slice(1).map(pt).join(' ')}`).join(''),
    dark: nodes.filter((_, i) => i % 3 === 0).map(({ p, a, id }) => lens(p, (6.5 + noise(id + 70) * 4) * k, a, (2 + noise(id + 71)) * k)).join(''),
    light: nodes.filter((_, i) => i % 3 !== 0).map(({ p, a, id }) => lens(p, (6.5 + noise(id + 70) * 4) * k, a, (2 + noise(id + 71)) * k)).join(''),
    ribs: nodes.map(({ p, a }) => `M${pt(p)}L${pt(add(p, polar(7.4 * k, a)))}`).join(''),
    petals: blooms.flatMap(({ p, turn }) => [0, 72, 144, 216, 288].map((d) => dot(add(p, polar(2.1 * k, d + turn)), 1.6 * k))).join(''),
    hearts: blooms.map(({ p }) => dot(p, 0.9 * k)).join(''),
    buds: blooms.filter((_, i) => i % 3 === 0).map(({ p }) => dot(add(p, [2.4 * k, -2 * k]), 1.1 * k)).join(''),
    snow: canes.flatMap((cn, j) => [0.35, 0.55, 0.75].map((t, m) => blob(add(at(cn, t), [0, -0.8 * k]), 2.6 * k, 0.9 * k, seed + j * 5 + m + 90, 0.4))).join(''),
  }
}
type Kerria = ReturnType<typeof kerria>

function KerriaArt({ f, s }: { f: Kerria; s: Season }) {
  return (
    <g>
      <path d={f.canes} fill="none" stroke={['#5A9A3A', '#4A8434', '#6A8A3A', '#4E8A3A'][s]} strokeWidth={1.1} />
      <g opacity={[1, 1, 1, 0][s]}>
        <path d={f.dark} fill={['#5E9A3A', '#3A6E2C', '#C89A2A', '#000000'][s]} />
        <path d={f.light} fill={['#8CC458', '#548E3C', '#E0BC3E', '#000000'][s]} />
        <path d={f.ribs} fill="none" stroke={['#4A8030', '#2E5A24', '#A88020', '#000000'][s]} strokeWidth={0.4} opacity={0.7} />
      </g>
      <g opacity={on(s, 0)}>
        <path d={f.petals} fill="#F4B41A" />
        <path d={f.buds} fill="#E8A010" />
        <path d={f.hearts} fill="#C87A06" />
      </g>
      <path d={f.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Yama-ajisai (hortênsia-da-montanha), de flor em prato: o miolo de florzinhas férteis miúdas e, em volta, as estéreis
// grandes de quatro sépalas. Azul no começo do verão; no outono o prato desbota em rosa-velho e verde, no inverno seca
// marrom na haste nua.
const hydrangea = (c: Pt, k: number, seed: number, n = 6) => {
  const stems = Array.from({ length: n }, (_, j): [Pt, Pt] => {
    const u = j / (n - 1) - 0.5
    const b = add(c, [u * 30 * k, 0])
    return [b, add(b, [u * 26 * k + (noise(seed + j) - 0.5) * 8 * k, -(34 + noise(seed + j + 1) * 22) * k])]
  })
  // Folhas opostas em pares, cada par girado em relação ao de baixo, umas de frente e outras de lado (mais estreitas).
  const leaves = stems.flatMap(([b, top], j) => [0.3, 0.55, 0.8].flatMap((t, m) => [-1, 1].map((side) => {
    const id = seed + j * 17 + m * 3 + side
    const p = towards(b, top, t + (noise(id + 40) - 0.5) * 0.08)
    const a = -90 + side * (40 + noise(id) * 58) + (m % 2 ? 14 : -14)
    const len = (10 + noise(id + 20) * 6) * k * (1.1 - t * 0.35)
    return { d: lens(p, len, a, len * (0.24 + noise(id + 30) * 0.18), 0.42), rib: `M${pt(p)}L${pt(add(p, polar(len * 0.85, a)))}`, lit: noise(id + 50) < 0.45 }
  })))
  const heads = stems.map(([, top]) => add(top, [0, -2 * k]))
  return {
    stems: stems.map(([b, top]) => `M${pt(b)}Q${pt(add(mid(b, top), [1.6 * k, 0]))} ${pt(top)}`).join(''),
    leaves: leaves.filter((l) => !l.lit).map((l) => l.d).join(''),
    litLeaves: leaves.filter((l) => l.lit).map((l) => l.d).join(''),
    ribs: leaves.map((l) => l.rib).join(''),
    fertile: heads.flatMap((h, j) => Array.from({ length: 30 }, (_, m) => {
      const a = noise(seed + j * 40 + m) * 2 * Math.PI
      const d = Math.sqrt(noise(seed + j * 40 + m + 300))
      return fleck([h[0] + Math.cos(a) * d * 6.5 * k, h[1] + Math.sin(a) * d * 3 * k])
    })).join(''),
    sterile: heads.flatMap((h, j) => Array.from({ length: 7 }, (_, m) => {
      const a = ((m + noise(seed + j * 9 + m + 500) * 0.4) / 7) * 2 * Math.PI
      const o: Pt = [h[0] + Math.cos(a) * 8.5 * k, h[1] + Math.sin(a) * 3.6 * k]
      return [45, 135, 225, 315].map((d) => lens(o, 2.8 * k, d + noise(seed + j * 9 + m) * 30, 1.3 * k)).join('')
    })).join(''),
    buds: heads.map((h) => blob(h, 5 * k, 2.4 * k, seed + 700, 0.5)).join(''),
    snow: heads.map((h, j) => blob(add(h, [0, -1.2 * k]), 4.6 * k, 1.4 * k, seed + j * 3 + 800, 0.4)).join(''),
  }
}
type Hydrangea = ReturnType<typeof hydrangea>

function HydrangeaArt({ f, s }: { f: Hydrangea; s: Season }) {
  return (
    <g>
      <path d={f.stems} fill="none" stroke={['#6A8A3C', '#4E7A34', '#7A6A3A', '#6A5A48'][s]} strokeWidth={1.2} />
      <g opacity={[1, 1, 1, 0][s]}>
        <path d={f.leaves} fill={['#5E9238', '#2E5E28', '#8A6A2E', '#000000'][s]} />
        <path d={f.litLeaves} fill={['#86B850', '#447A34', '#B4862E', '#000000'][s]} />
        <path d={f.ribs} fill="none" stroke={['#4A7A2E', '#24481E', '#6A4E20', '#000000'][s]} strokeWidth={0.5} opacity={0.7} />
      </g>
      <path d={f.buds} fill="#A8C470" opacity={on(s, 0)} />
      <g opacity={on(s, 1, 2, 3)}>
        <path d={f.fertile} fill="none" stroke={['#000000', '#3A50B4', '#7A6A5A', '#5A4A3A'][s]} strokeWidth={1.3} strokeLinecap="round" />
        <path d={f.sterile} fill={['#000000', '#8EA8EC', '#C29A9A', '#9A8268'][s]} />
      </g>
      <path d={f.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Susuki: touceira de folhas compridas em arco, com a nervura branca no meio; as hastes com as plumas que abrem cor de
// vinho no começo do outono, ficam prateadas e secam desgrenhadas, cor de palha, no inverno.
const susuki = (c: Pt, k: number, seed: number) => {
  const leaves = Array.from({ length: 20 }, (_, j) => {
    const dx = (j / 19 - 0.5) * 2.2 + (noise(seed + j) - 0.5) * 0.3
    const len = (40 + noise(seed + j + 20) * 28) * k
    const ctl = add(c, [dx * len * 0.22, -len * 0.95])
    const tip = add(c, [dx * len * 0.85, -len * (0.85 - Math.abs(dx) * 0.42)])
    return { d: `M${pt(add(c, [-1.3 * k, 0]))}Q${pt(ctl)} ${pt(tip)}Q${pt(add(ctl, [1.8 * k, 1 * k]))} ${pt(add(c, [1.3 * k, 0]))}Z`, rib: `M${pt(c)}Q${pt(add(ctl, [0.6 * k, 0.6 * k]))} ${pt(towards(tip, ctl, 0.2))}`, back: j % 3 === 0 }
  })
  const stems = [-0.55, -0.25, 0, 0.2, 0.42, 0.7].map((dx, j): Pt[] => {
    const h = (66 + noise(seed + j + 40) * 18) * k
    return [c, add(c, [dx * 8 * k, -h * 0.5]), add(c, [dx * 20 * k, -h])]
  })
  const plumes = stems.flatMap((st, j) => Array.from({ length: 9 }, (_, m) => {
    const from = towards(st[2], st[1], m * 0.035)
    const len = (9 + noise(seed + j * 9 + m + 60) * 6) * k
    const a = 74 + m * 3 + noise(seed + j * 9 + m + 70) * 22
    return `M${pt(from)}q${pt(polar(len * 0.4, a - 50))} ${pt(polar(len, a))}`
  }))
  return {
    stem: stems[2][2],
    leaves: leaves.filter((l) => !l.back).map((l) => l.d).join(''),
    backLeaves: leaves.filter((l) => l.back).map((l) => l.d).join(''),
    ribs: leaves.map((l) => l.rib).join(''),
    stems: stems.map((st) => smooth(st)).join(''),
    plumes: plumes.join(''),
    // Os pelos sedosos da pluma: um véu de traços finos por cima dos ramos.
    silk: stems.flatMap((st, j) => Array.from({ length: 14 }, (_, m) => {
      const from = add(towards(st[2], st[1], m * 0.022), [(noise(seed + j * 14 + m + 90) * 6 + 1) * k, (noise(seed + j * 14 + m + 91) * 8) * k])
      return `M${pt(from)}l${pt(polar(4 * k, 70 + noise(seed + j * 14 + m + 92) * 40))}`
    })).join(''),
    snow: blob(add(c, [0, -16 * k]), 14 * k, 3 * k, seed + 99, 0.4) + stems.map((st, j) => blob(add(st[2], [3 * k, 3 * k]), 3.6 * k, 1.4 * k, seed + j + 120, 0.4)).join(''),
  }
}
type Susuki = ReturnType<typeof susuki>
const SUSUKI_LEAF = ['#7EAE50', '#4E8A3C', '#BCA25E', '#B4A688']

function SusukiArt({ f, s }: { f: Susuki; s: Season }) {
  return (
    <g>
      <path d={f.backLeaves} fill={shade(SUSUKI_LEAF[s], 0.72)} />
      <g opacity={on(s, 2, 3)} fill="none" strokeLinecap="round">
        <path d={f.stems} stroke={['#000000', '#000000', '#A88E5A', '#B4A27E'][s]} strokeWidth={0.9} />
        <path d={f.plumes} stroke={['#000000', '#000000', '#C4A8A0', '#C8B898'][s]} strokeWidth={1.4} />
        <path d={f.silk} stroke={['#000000', '#000000', '#F0E6E2', '#DCD0B8'][s]} strokeWidth={0.6} opacity={0.85} />
      </g>
      <path d={f.leaves} fill={SUSUKI_LEAF[s]} />
      <path d={f.ribs} fill="none" stroke="#F4F2E6" strokeWidth={0.4} opacity={[0.7, 0.7, 0.45, 0.2][s]} />
      <path d={f.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Samambaia: frondes em arco com os folíolos alternados que encurtam até a ponta; na primavera, os brotos enrolados.
const fern = ([x, y]: Pt, k: number, seed: number, n = 7) => {
  const fronds = Array.from({ length: n }, (_, j): Pt[] => {
    const a = -164 + ((j + 0.5) * 148) / n + (noise(seed + j) - 0.5) * 12
    const droop = a < -90 ? -28 : 28
    const len = (24 + noise(seed + j + 10) * 14) * k
    return [[x, y], add([x, y], polar(len * 0.42, a)), add([x, y], polar(len * 0.8, a + droop * 0.6)), add([x, y], polar(len, a + droop * 1.5))]
  })
  const pinnae = fronds.flatMap((c, j) => samples(13).slice(1, -1).flatMap((t) => {
    const { tx, ty } = frame(c, t)
    const dir = angleOf([0, 0], [tx, ty])
    const len = (3 + 9 * (1 - t) ** 0.8) * k * (0.85 + noise(seed + j * 20 + t * 40) * 0.3)
    return [1, -1].map((side) => ({ d: lens(at(c, t), len, dir + side * 64, len * 0.34), up: Math.sin(((dir + side * 64) * Math.PI) / 180) < 0 }))
  }))
  return {
    rachis: fronds.map((c) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`).join(''),
    upper: pinnae.filter((p) => p.up).map((p) => p.d).join(''),
    lower: pinnae.filter((p) => !p.up).map((p) => p.d).join(''),
    curls: [-6, 2, 8].map((dx, j) => {
      const b: Pt = [x + dx * k, y]
      const h = (9 + noise(seed + j + 30) * 6) * k
      return `M${pt(b)}q${num(-1 * k)} ${num(-h * 0.7)} ${num(1.6 * k)} ${num(-h)}a${num(1.8 * k)} ${num(1.8 * k)} 0 1 1 ${num(-0.6 * k)} ${num(3 * k)}`
    }).join(''),
    snow: fronds.map((c, j) => blob(add(at(c, 0.5), [0, -1.4 * k]), 3.4 * k, 1.5 * k, seed + j * 3, 0.4)).join(''),
  }
}
type Fern = ReturnType<typeof fern>

function FernArt({ f, s }: { f: Fern; s: Season }) {
  return (
    <g>
      <path d={f.lower} fill={FERN_DARK[s]} />
      <path d={f.rachis} fill="none" stroke={FERN_DARK[s]} strokeWidth={0.8} />
      <path d={f.upper} fill={FERN[s]} />
      <path d={f.curls} fill="none" stroke="#9AB85A" strokeWidth={1.3} strokeLinecap="round" opacity={on(s, 0)} />
      <path d={f.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Capim das fendas: tufos de lâminas finas em leque, as de trás mais escuras; espigas do fim do verão ao inverno.
const grass = (spots: [Pt, number][], seed: number) => {
  const blades = spots.flatMap(([[x, y], k], j) => Array.from({ length: 11 }, (_, m) => {
    const id = seed + j * 23 + m
    const h = (10 + noise(id) * 16) * k
    const lean = ((m / 10 - 0.5) * 1.2 + (noise(id + 1) - 0.5) * 0.5) * h
    const w = (0.8 + noise(id + 2) * 0.6) * k
    const b = x + (m / 10 - 0.5) * 6 * k
    return { d: `M${num(b - w)} ${num(y)}Q${num(b + lean * 0.25)} ${num(y - h * 0.65)} ${num(b + lean)} ${num(y - h)}Q${num(b + lean * 0.3 + w)} ${num(y - h * 0.6)} ${num(b + w)} ${num(y)}Z`, back: m % 3 === 0, spike: noise(id + 3) < 0.12 ? `M${num(b + lean * 0.4)} ${num(y - h * 0.5)}q${num(lean * 0.2)} ${num(-h * 0.5)} ${num(lean * 0.5 + 1.5 * k)} ${num(-h * 0.8)}` : '' }
  }))
  return {
    back: blades.filter((b) => b.back).map((b) => b.d).join(''),
    front: blades.filter((b) => !b.back).map((b) => b.d).join(''),
    spikes: blades.map((b) => b.spike).join(''),
    snow: spots.map(([[x, y], k], j) => blob([x, y - 6 * k], 7 * k, 2 * k, seed + j * 7 + 400, 0.4)).join(''),
  }
}
type Grass = ReturnType<typeof grass>

function GrassArt({ f, s }: { f: Grass; s: Season }) {
  return (
    <g>
      <path d={f.back} fill={GRASS_DARK[s]} />
      <path d={f.front} fill={PALETTE.grass[s]} />
      <path d={f.spikes} fill="none" stroke={['#000000', '#8A9A5A', '#B49A5A', '#9A9282'][s]} strokeWidth={0.9} strokeLinecap="round" opacity={on(s, 1, 2, 3)} />
      <path d={f.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Sumire (violetas) nas fendas da primavera: folhas em coração e as flores roxas de cinco pétalas, com o miolo branco.
const violets = (spots: Pt[], seed: number) => ({
  leaves: spots.flatMap((c, k) => [-130, -90, -50, -160, -20].map((a, m) => lens(c, 5.6, a + (noise(seed + k * 5 + m) - 0.5) * 20, 2.6, 0.35))).join(''),
  petals: spots.flatMap((c, k) => {
    const h = add(c, [(noise(seed + k + 40) - 0.5) * 6, -7 - noise(seed + k + 41) * 3])
    return [[-120, 2.6], [-60, 2.6], [-160, 2.4], [-20, 2.4], [90, 3]].map(([a, l]) => lens(h, l, a, 1.3))
  }).join(''),
  hearts: spots.map((c, k) => fleck(add(c, [(noise(seed + k + 40) - 0.5) * 6, -7 - noise(seed + k + 41) * 3]))).join(''),
  stalks: spots.map((c, k) => `M${pt(c)}Q${pt(add(c, [1, -4]))} ${pt(add(c, [(noise(seed + k + 40) - 0.5) * 6, -7 - noise(seed + k + 41) * 3]))}`).join(''),
})

// Daimonji-sō: roseta de folhas redondas e lobadas na fenda molhada do matacão, com as florzinhas brancas do outono em
// forma do kanji 大 (três pétalas curtas em cima e duas compridas embaixo).
const daimonji = (c: Pt, k: number, seed: number) => {
  const heads = [-8, -2, 4, 9].map((dx, j): Pt => add(c, [dx * k, -(14 + noise(seed + j) * 8) * k]))
  return {
    leaves: [-150, -110, -70, -30, -10, -170].map((a, j) => blob(add(c, polar(5 * k, a)), 4.2 * k, 3 * k, seed + j * 5 + 10, 0.5)).join(''),
    veins: [-150, -110, -70, -30].map((a) => `M${pt(c)}L${pt(add(c, polar(7.5 * k, a)))}`).join(''),
    stalks: heads.map((h) => `M${pt(add(c, [0, -2 * k]))}Q${pt([h[0], c[1] - 6 * k])} ${pt(h)}`).join(''),
    petals: heads.flatMap((h) => [[-90, 2], [-140, 2], [-40, 2], [115, 5.4], [65, 5.4]].map(([a, l]) => lens(h, l * k, a, 0.8 * k))).join(''),
    eyes: heads.map((h) => fleck(h)).join(''),
  }
}

// Kawara-nadeshiko, o cravo das praias de cascalho dos rios: hastes finas com folhas estreitas aos pares e as flores
// rosadas de cinco pétalas franjadas, do verão ao começo do outono.
const nadeshiko = (c: Pt, k: number, seed: number) => {
  const stems = [-0.6, -0.2, 0.2, 0.6].map((dx, j): [Pt, Pt] => [c, add(c, [dx * 10 * k + (noise(seed + j) - 0.5) * 4 * k, -(16 + noise(seed + j + 1) * 10) * k])])
  const tips = stems.flatMap(([, t], j) => [0, 72, 144, 216, 288].map((d) => {
    const a = d + noise(seed + j * 5) * 72
    return { t, a, tip: add(t, polar(3.4 * k, a)) }
  }))
  return {
    stems: stems.map(([b, t]) => `M${pt(b)}Q${pt(add(mid(b, t), [1.5 * k, 0]))} ${pt(t)}`).join(''),
    leaves: stems.flatMap(([b, t]) => [0.3, 0.6].flatMap((u) => [-1, 1].map((side) => `M${pt(towards(b, t, u))}l${pt(polar(5 * k, -90 + side * 50))}`))).join(''),
    petals: tips.map(({ t, tip }) => `M${pt(t)}L${pt(tip)}`).join(''),
    fringe: tips.map(({ tip, a }) => [-30, -10, 10, 30].map((f) => `M${pt(tip)}l${pt(polar(1.4 * k, a + f))}`).join('')).join(''),
    hearts: stems.map(([, t]) => fleck(t)).join(''),
  }
}
// Tsukushi: os brotos férteis da cavalinha, que furam as fendas no começo da primavera, pardos, de anéis e cabeça em
// espiga.
const TSUKUSHI = ([[70, 662], [76, 664], [140, 662], [208, 675], [32, 600], [120, 594]] as Pt[]).map((c, k): [Pt, number] => [c, 9 + noise(k + 7000) * 7])
const SHOOTS = {
  stems: TSUKUSHI.map(([[x, y], h]) => `M${num(x)} ${num(y)}v${num(-h)}`).join(''),
  rings: TSUKUSHI.flatMap(([[x, y], h]) => [0.3, 0.6].map((f) => `M${num(x - 1.2)} ${num(y - h * f)}h2.4`)).join(''),
  heads: TSUKUSHI.map(([[x, y], h]) => lens([x, y - h + 0.5], 5, -90, 1.5)).join(''),
}
// Teia da jorō-gumo entre a susuki e o bloco de trás, com o orvalho da manhã de outono nos fios e a aranha no meio.
const WEB_AT: Pt = [228, 566]
const WEB_ANGLES = Array.from({ length: 11 }, (_, k) => k * 32.7 + (noise(k + 7100) - 0.5) * 12)
const WEB = {
  spokes: WEB_ANGLES.map((a) => `M${pt(WEB_AT)}L${pt(add(WEB_AT, polar(13, a)))}`).join(''),
  rings: [0.25, 0.4, 0.55, 0.7, 0.85, 1].map((f) => `M${WEB_ANGLES.map((a) => pt(add(WEB_AT, polar(13 * f, a)))).join('L')}Z`).join(''),
  dew: WEB_ANGLES.flatMap((a, k) => [0.4, 0.7, 1].filter((_, m) => (k + m) % 2 === 0).map((f) => fleck(add(WEB_AT, polar(13 * f, a))))).join(''),
  anchors: `M${pt(add(WEB_AT, polar(13, WEB_ANGLES[5])))}L212 579M${pt(add(WEB_AT, polar(13, WEB_ANGLES[1])))}L246 548`,
}

/*
 * Plantas da laje. As de trás nascem atrás do bloco de trás; as das fendas, rente à borda de trás do bloco seguinte, que
 * tapa o pé delas.
 */
const KERRIA = kerria([46, 552], 1, 5000)
const HYDRANGEA = hydrangea([152, 558], 0.95, 5100)
const SUSUKI = susuki([240, 600], 1, 5200)
const FERN_BACK = fern([100, 593], 0.85, 5300)
const FERNS_FRONT = [fern([36, 661], 1, 5320), fern([182, 668], 0.9, 5340, 6)]
const GRASS_BACK = grass([[[14, 594], 0.9], [[70, 592], 1], [[166, 593], 0.8], [[206, 597], 0.9], [[272, 608], 0.7], [[310, 614], 0.6]], 5400)
const GRASS_FRONT = grass([[[8, 663], 1.1], [[86, 661], 1.2], [[132, 661], 1], [[224, 676], 1], [[248, 684], 0.8]], 5500)
const NADESHIKO = [nadeshiko([226, 676], 1, 7200), nadeshiko([292, 607], 0.8, 7220), nadeshiko([12, 664], 1.1, 7240)]
const VIOLETS = violets([[62, 664], [114, 664], [154, 666], [204, 675], [28, 600], [58, 596]], 5600)
// Musgo que forra as fendas entre os blocos, mais verde e cheio que o dos tampos.
const CREVICE_MOSS = [LEDGE.mid, LEDGE.front].flatMap((b) => b.rim.slice(b.edge.length).filter((_, k) => k % 2 === 0)
  .map((p, k) => blob(add(p, [0, 2]), 5 + noise(k + 5700) * 7, 2 + noise(k + 5701) * 1.6, 5702 + k * 3, 0.5))).join('')
// Folhas de bordo caídas no tampo dos blocos e pétalas da yamazakura na primavera.
const SLAB_LEAVES = leafPile([LEDGE.back, LEDGE.mid, LEDGE.front].flatMap((b, j) => Array.from({ length: 16 + j * 8 }, (_, k): [Pt, number] =>
  [within(b.rim, b.c, 5800 + j * 300 + k * 2, 0.85), 3 + j * 0.8 + noise(5900 + j * 50 + k) * 1.6])), 5950)
const SLAB_PETALS = [LEDGE.mid, LEDGE.front].flatMap((b, j) => Array.from({ length: 40 }, (_, k) =>
  lens(within(b.rim, b.c, 6100 + j * 200 + k * 2, 0.85), 2 + noise(6300 + j * 50 + k), noise(6350 + j * 50 + k) * 360, 0.8))).join('')

// Canto de baixo à direita: o matacão grande e duas pedras menores com o pé na água, fora do canal dos barcos.
const CORNER = {
  far: boulder([1292, 680], 64, 42, 6400, 0.5),
  left: boulder([1090, 708], 60, 24, 6420, 0.5),
  main: boulder([1200, 702], 196, 92, 6440, 0.75),
}
const MAIN = CORNER.main.ps
const crackAt = (u: number, f: number): Pt => {
  const [x, top] = topAt(MAIN, u)
  return [x, lerp(top, CORNER.main.base, f)]
}
const DAIMONJI = daimonji(crackAt(0.26, 0.42), 1, 6500)
// A espuma abraça o pé das pedras e a esteira sai para baixo, rumo a quem olha, de cada lado do matacão.
const CORNER_FOAM_LINES = Object.values(CORNER).map((b) => b.ps.map(([x], k): Pt => [x, b.base + Math.sin((Math.PI * k) / 8) * 2]))
const CORNER_FOAM = [0, 1].map((row) => CORNER_FOAM_LINES.map((ps, k) => foamRow(ps, 6600 + row * 40 + k * 9, 1 + row * 2.6)).join(''))
const WAKE = [[MAIN[0], -1], [MAIN[8], 1]].flatMap(([p, side]) => [0, 1, 2].map((k) => {
  const [x, y] = p as Pt
  const dx = (side as number) * (6 + k * 7)
  return `M${num(x - (side as number) * 4)} ${num(y + 2 + k * 2)}q${num(dx * 0.6)} ${num(4 + k * 2)} ${num(dx)} ${num(10 + k * 5)}`
})).join('')
const CORNER_LEAVES = leafPile([0.36, 0.48, 0.58, 0.66, 0.42, 0.52].map((u, k): [Pt, number] => [add(topAt(MAIN, u), [0, 2 + noise(k + 6700) * 5]), 4]), 6710)

/*
 * Bichos pousados. Cada um é desenhado em coordenadas próprias, com o pé (ou o ventre) em 0 0, e posto no lugar com um
 * translate e uma escala.
 */
// Seguro-sekirei (alvéola-japonesa), que vive o ano todo nas pedras do Hozu: preta de testa e sobrancelha brancas, a
// barriga branca, a mancha branca na asa e a cauda comprida de bordas brancas, abanando sem parar.
const WAGTAIL_AT = add(topAt(MAIN, 0.62), [0, 1.4])

function Wagtail() {
  return (
    <g transform={`translate(${pt(WAGTAIL_AT)}) scale(1.35)`}>
      <path d="M-1 0l-0.6 -3.6M1.4 0l0.2 -3.6" fill="none" stroke="#2A2620" strokeWidth={0.6} />
      <g className="sg-shore-bob">
        <path d="M3.6 -6.6L15.2 -9.4L15.6 -8L4.2 -4.8Z" fill="#141416" />
        <path d="M5 -5.2L15.4 -8" fill="none" stroke="#F4F4F0" strokeWidth={0.5} />
      </g>
      <path d="M-6 -6.4C-6 -9 -3.4 -10.6 -0.6 -10.2C2.4 -9.8 4.4 -8 5.4 -6.4L4.4 -4.2C1.4 -3 -3 -3 -5 -4C-5.6 -4.6 -6 -5.4 -6 -6.4Z" fill="#1C1C20" />
      <path d="M-5 -4.6C-3 -3.2 1 -3.2 4.2 -4.6C1.6 -5.6 -2.6 -5.8 -5 -4.6Z" fill="#F4F4F0" />
      <path d="M-1.4 -8.8C0.8 -8.6 2.8 -7.6 4.2 -6.2C2.6 -6.4 0.6 -7 -1.4 -8.8Z" fill="#E8E8E4" />
      <circle cx="-6.6" cy="-9.6" r="2.8" fill="#18181A" />
      <path d="M-9.4 -10.2C-8.4 -12 -6 -12.4 -4.2 -11.2" fill="none" stroke="#F4F4F0" strokeWidth={0.9} strokeLinecap="round" />
      <circle cx="-7.4" cy="-9.8" r="0.35" fill="#D8D8D8" />
      <path d="M-9.2 -9.4L-11.8 -9L-9.2 -8.5Z" fill="#101010" />
    </g>
  )
}

// Amagaeru (perereca-japonesa) verde-viva na laje do verão, perto da poça, com a faixa escura pelo olho e a garganta
// que pulsa.
function Frog({ s }: { s: Season }) {
  return (
    <g transform="translate(150 684) scale(1.5)" opacity={on(s, 1)}>
      <path d="M-4 0.4C-5.4 0.4 -6.8 0.9 -7.2 1.5M5 0.4C6.2 0.6 7.4 1 7.8 1.6" fill="none" stroke="#5A9A30" strokeWidth={1.1} strokeLinecap="round" />
      <path d="M-5 0C-5 -3 -2 -5 1 -5C4 -5 6 -3 6 -1C6 0 5 0.6 4 0.6H-4C-4.6 0.6 -5 0.4 -5 0Z" fill="#6CB03A" />
      <path d="M-1 -4.6C1.6 -5 4 -4 5.2 -2.4" fill="none" stroke="#A4D874" strokeWidth={0.6} opacity={0.8} />
      <path d="M2.6 -1.6C3.6 -0.6 4.6 -0.2 5.4 -0.4" fill="none" stroke="#4E8A2A" strokeWidth={0.6} />
      <path d="M-4.4 -3.4L-0.6 -3" fill="none" stroke="#2E3A22" strokeWidth={0.9} />
      <circle cx="-2.4" cy="-4.4" r="1.1" fill="#5A9A30" />
      <circle cx="-2.5" cy="-4.5" r="0.62" fill="#1A1A10" />
      <circle cx="-2.7" cy="-4.7" r="0.2" fill="#FFFFFF" />
      <circle className="sg-shore-throat" cx="-3.4" cy="-1" r="1.3" fill="#E8EEC8" />
    </g>
  )
}

// Nihon-tokage jovem, ao sol na laje da primavera: o corpo escuro com cinco listras creme e a cauda azul-metálica.
function Lizard({ s }: { s: Season }) {
  return (
    <g transform="translate(214 612) rotate(-6) scale(1.15)" opacity={on(s, 0)}>
      <path d="M-6 -1l-2 -3l-1.8 -0.2M-6 0.6l-2.4 2.6l-1.6 0.4M3 -1.8l2 -3l1.8 0.2M3 0.6l2.4 2.6l1.8 0.2" fill="none" stroke="#2A2420" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M5 -2.2C12 -2.6 20 -1 30 2.6C20 0.8 12 0.6 5 0.6Z" fill="#2E66D0" />
      <path d="M6 -1.6C13 -1.8 20 -0.6 27 1.8" fill="none" stroke="#8ABCF8" strokeWidth={0.5} opacity={0.8} />
      <path d="M-9 -1.6C-6 -3.2 0 -3.4 6 -2.2L6 0.6C0 1.4 -6 1.2 -9 0.2Z" fill="#2A2420" />
      <path d="M-9 -0.8L6 -1.2M-8.4 -2.2L5.4 -2.4M-8.4 0.2L5.4 0" fill="none" stroke="#E4D4A0" strokeWidth={0.4} />
      <g className="sg-shore-look">
        <path d="M-9 -1.6C-11 -2 -13.6 -1.4 -14.6 -0.4C-13.6 0.6 -11 0.8 -9 0.2Z" fill="#2A2420" />
        <path d="M-14 -0.6L-9 -1M-13.4 -1.4L-9 -2" fill="none" stroke="#E4D4A0" strokeWidth={0.35} />
        <circle cx="-12" cy="-1" r="0.45" fill="#D8C890" />
      </g>
    </g>
  )
}

// Sawagani, o caranguejo de água doce dos riachos de Quioto, vermelho-alaranjado, na beira da laje no outono, acenando
// com a pinça grande.
function Crab({ s }: { s: Season }) {
  return (
    <g transform="translate(236 690) scale(1.3)" opacity={on(s, 2)}>
      <path d="M-4.6 -0.6l-2.6 -1.4l-1.4 1.8M-4.8 0.2l-3 0.2l-1 2.2M-4.2 0.8l-2.4 1.6l-0.2 2M4.6 -0.6l2.6 -1.4l1.4 1.8M4.8 0.2l3 0.2l1 2.2M4.2 0.8l2.4 1.6l0.2 2" fill="none" stroke="#B4401E" strokeWidth={0.8} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-5 0C-5.4 -3 -3 -4.6 0 -4.6C3 -4.6 5.4 -3 5 0C3 1.2 -3 1.2 -5 0Z" fill="#D2502A" />
      <path d="M-3 -3.6C-1 -4.2 1.4 -4.2 3 -3.4" fill="none" stroke="#F08A5A" strokeWidth={0.6} />
      <path d="M-1.4 -4.4v-1.2M1.4 -4.4v-1.2" fill="none" stroke="#8A2E16" strokeWidth={0.5} />
      <circle cx="-1.4" cy="-5.8" r="0.55" fill="#141010" />
      <circle cx="1.4" cy="-5.8" r="0.55" fill="#141010" />
      <path d="M-3.6 -2.2L-5.8 -3.6C-7 -4.2 -7.8 -3.4 -7.4 -2.4C-7 -1.6 -6 -1.6 -5.2 -2Z" fill="#C84A26" />
      <g className="sg-shore-claw">
        <path d="M3.6 -2.4L6.4 -4.6C8 -5.6 9.6 -5 9.6 -3.6C9.6 -2.4 8.2 -2 7 -2.6L5 -1.4Z" fill="#D85A2E" />
        <path d="M7.4 -3.6L9.4 -3.4" fill="none" stroke="#7A2812" strokeWidth={0.5} />
      </g>
    </g>
  )
}

// Tsugumi (tordo-escuro), que chega da Sibéria para o inverno: dorso pardo, asas ferrugem, o peito branco salpicado de
// preto e a sobrancelha creme; bica a neve atrás de sementes, com as pegadas atrás dele.
const THRUSH_TRACKS = Array.from({ length: 6 }, (_, k): Pt => [150 + k * 7.4, 628 - k * 1.6 + (k % 2 ? 1.4 : -1.4)])
  .map(([x, y]) => `M${num(x)} ${num(y)}l-1.4 -1M${num(x)} ${num(y)}l0.2 -1.6M${num(x)} ${num(y)}l1.4 -0.8M${num(x)} ${num(y)}l-0.4 0.9`).join('')

function Thrush({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 3)}>
      <path d={THRUSH_TRACKS} fill="none" stroke="#8A9AB0" strokeWidth={0.6} strokeLinecap="round" />
      <g transform="translate(200 620) scale(1.35)">
        <path d="M-0.6 0l-0.4 -4M1.4 0l0.4 -4" fill="none" stroke="#7A6A5A" strokeWidth={0.7} />
        <path d="M3.6 -7L11 -5.4L10.6 -4L3.4 -5Z" fill="#4A3A2E" />
        <path d="M-5 -9C-5.4 -12 -3 -13.6 0 -13.4C3.4 -13 5.4 -10.4 5 -7.4C4.6 -5 2 -3.6 -1 -3.8C-3.6 -4 -5 -6 -5 -9Z" fill="#ECE6DC" />
        <path d="M-2.6 -12.8C1 -13.4 4.6 -11.6 5.4 -8C5 -6.4 3.4 -5.6 1.6 -6C0.4 -8.6 -1 -10.8 -2.6 -12.8Z" fill="#9A5A32" />
        <path d="M0.6 -11C2 -10 3.2 -8.6 3.8 -7M-0.4 -9.4C0.8 -8.6 1.8 -7.4 2.4 -6.4" fill="none" stroke="#5A3420" strokeWidth={0.5} />
        <path d="M-4.2 -8.4h1.4M-2.4 -9h1.4M-3.6 -6.8h1.6M-1.6 -7.4h1.4M-2.6 -5.6h1.4M-0.4 -6h1.2M-4.4 -10h1.2" fill="none" stroke="#2A2220" strokeWidth={0.9} strokeLinecap="round" />
        <g className="sg-shore-peck">
          <circle cx="-3.4" cy="-14.4" r="3" fill="#4A3A30" />
          <path d="M-6.2 -15.2C-5 -16.6 -2.8 -16.8 -1.2 -15.8" fill="none" stroke="#F0E4C4" strokeWidth={0.9} strokeLinecap="round" />
          <path d="M-5.8 -12.8C-4.8 -11.6 -3 -11.4 -1.8 -12.2" fill="none" stroke="#F4F0E8" strokeWidth={0.9} strokeLinecap="round" />
          <circle cx="-4.4" cy="-14.4" r="0.55" fill="#100C0A" />
          <path d="M-6.2 -14.2L-8.8 -13.6L-6.2 -13Z" fill="#2A2018" />
          <path d="M-6.2 -13.4L-7.4 -13.3" fill="none" stroke="#D8B040" strokeWidth={0.5} />
        </g>
      </g>
    </g>
  )
}

// Amenbo (percevejos-d'água) patinando na poça do verão, com as covinhas que as patas fazem na película da água.
const STRIDERS: Pt[] = [[72, 693], [100, 696], [114, 691]]

function Striders({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 1)}>
      {STRIDERS.map(([x, y], i) => (
        <g key={i} className="sg-shore-skate" style={{ animationDelay: `${-i * 1.4}s`, animationDuration: `${3.4 + i * 0.7}s` }}>
          <g transform={`translate(${x} ${y}) rotate(${i * 50 - 30}) scale(0.6)`}>
            <path d="M-6 -2.2a1.2 0.5 0 1 0 0.1 0M-6 1.6a1.2 0.5 0 1 0 0.1 0M7 -1.4a1.2 0.5 0 1 0 0.1 0M7 1.6a1.2 0.5 0 1 0 0.1 0" fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.8} />
            <path d="M0 0L-3 -1.6L-6 -2.2M0 0L-3 1.2L-6 1.6M0.8 0L4 -1.4L7 -1.4M0.8 0L4 1L7 1.6M-1.4 0l-1.4 -0.8M-1.4 0l-1.4 0.8" fill="none" stroke="#2A2620" strokeWidth={0.35} />
            <path d="M-2 0L2.4 0" fill="none" stroke="#2A2620" strokeWidth={1} strokeLinecap="round" />
          </g>
        </g>
      ))}
    </g>
  )
}

// Akiakane (libélula-vermelha) pousada na ponta de uma haste da susuki no outono, as quatro asas abertas e baixas.
function Dragonfly({ s }: { s: Season }) {
  return (
    <g transform={`translate(${pt(SUSUKI.stem)}) rotate(-18) scale(1.2)`} opacity={on(s, 2)}>
      <path d={[-112, -80, 112, 80].map((a) => lens([-0.4, 0], 8.5, a, 2)).join('')} transform="scale(1 0.45)" fill="#F4F0E8" opacity={0.5} stroke="#6A5A4A" strokeWidth={0.3} />
      <path d="M0 0L12 1.2" fill="none" stroke="#C8281C" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M3 0.4l0.1 1M6 0.7l0.1 1M9 0.9l0.1 1" fill="none" stroke="#6A1410" strokeWidth={0.4} />
      <path d={blob([-0.6, 0], 1.8, 1.4, 6800, 0.2)} fill="#8A3A1E" />
      <circle cx="-2.8" cy="-0.2" r="1.3" fill="#7A2A1A" />
      <path d="M-0.6 0.8l-1 2.2M0.4 0.8l0.2 2.4" fill="none" stroke="#2A1A14" strokeWidth={0.4} />
    </g>
  )
}

/*
 * Moldura. Cada galho entra pela borda e solta ramos que pendem em arco; em cada nó do ramo, put pendura as folhas (e
 * as flores), e sobram os raminhos que ficam nus no inverno, com os botões na ponta. size dá a profundidade: os galhos
 * do fundo têm folhas menores e esmaecidas na névoa (haze), o da frente, colado no canto, folhas grandes.
 */
type Bough = { c: Pt[]; r: Pt; sprays: number; seed: number; size: number; haze: number; reach: Pt }
const bough = ({ c, r, sprays, seed, size, reach }: Bough, put: (p: Pt, dir: number, id: number, node: number) => void) => {
  // O galho afina até virar o último ramo, que segue a direção dele e pende um pouco.
  const tip = r[1] * 0.45
  const wood = [limb(c, r[0], tip)]
  const bare: string[] = []
  const buds: string[] = []
  const snow = [branchSnow(c, r[0], tip, 2.2 * size)]
  for (let j = 0; j < sprays; j++) {
    const last = j === sprays - 1
    const from = last ? c[3] : at(c, 0.18 + (0.72 * (j + noise(seed + j) * 0.8)) / sprays)
    const ang = last ? angleOf(c[2], c[3]) + 22 : lerp(reach[0], reach[1], noise(seed + j + 20))
    const len = (30 + noise(seed + j + 30) * 26) * size
    const twig: Pt[] = [from, add(from, polar(len * 0.35, ang - 40)), add(from, polar(len * 0.7, ang - 12)), add(from, polar(len, ang))]
    wood.push(limb(twig, 1.3 * size, 0.45))
    snow.push(branchSnow(twig, 1.3 * size, 0.45, 1.1))
    for (const [node, u] of [0.28, 0.46, 0.64, 0.82, 1].entries()) {
      const p = at(twig, u)
      const { tx, ty } = frame(twig, Math.min(u, 0.99))
      const dir = angleOf([0, 0], [tx, ty])
      const id = seed * 10 + j * 97 + node * 13
      put(p, dir, id, node)
      for (const d of [-35, 35]) {
        const spur = add(p, polar((5 + noise(id + 40 + d) * 6) * size, dir + d))
        const tip = add(spur, polar((3 + noise(id + 44 + d) * 3) * size, dir + d * 1.8))
        bare.push(`M${pt(p)}L${pt(spur)}L${pt(tip)}`)
        buds.push(fleck(tip))
      }
    }
    buds.push(fleck(twig[3]))
  }
  // Raminhos que sobem do galho e se bifurcam: a renda que fica contra o céu no inverno.
  for (const [k, t] of samples(12).slice(1, -1).entries()) {
    const p = at(c, t)
    const a = -90 + (noise(seed + k + 60) - 0.5) * 80
    const end = add(p, polar((10 + noise(seed + k + 61) * 10) * size, a))
    const fork = add(mid(p, end), polar((5 + noise(seed + k + 62) * 4) * size, a + (k % 2 ? 40 : -40)))
    bare.push(`M${pt(p)}L${pt(end)}M${pt(mid(p, end))}L${pt(fork)}`)
    buds.push(fleck(end) + fleck(fork))
  }
  return {
    origin: c[0],
    wood: wood.join(''),
    bare: bare.join(''),
    buds: buds.join(''),
    snow: snow.join(''),
    shadow: limbBand(c, r[0], tip, 0.1, 1),
    gleam: limbBand(c, r[0], tip, -0.85, -0.5),
  }
}
const swayStyle = (origin: Pt, i: number) => ({ transformOrigin: `${origin[0]}px ${origin[1]}px`, animationDuration: `${8 + i * 1.7}s`, animationDelay: `${-i * 2.3}s` })

/*
 * Bordo-japonês (iroha-momiji) do canto de cima à direita, um dos que fazem o túnel de bordos ao longo da linha: folhas
 * de sete lobos aos pares, opostas, viradas para baixo como num ramo que pende, as sâmaras em par e os cachinhos de
 * flores vinho de abril. Verde-novo na primavera, verde fundo no verão, vermelho, laranja e amarelo no outono.
 */
const MAPLE_DARK = ['#6EA03A', '#36682A', '#A02414', '#5A4440']
const MAPLE_GOLD = ['#C0E070', '#5E9A3C', '#F4A83A', '#7A6458']
const MAPLE_TONES = [MAPLE_DARK, PALETTE.maple, PALETTE.mapleLight, MAPLE_GOLD]
const MAPLE_STEM = ['#B04A3A', '#6A8A3A', '#B03A22', '#6A5048']
const SAMARA = ['#C8402E', '#B06A40', '#8A6A40', '#8A6A40']
const MAPLE_BOUGHS: Bough[] = [
  { c: [[1296, -8], [1250, 12], [1200, -6], [1146, 14]], r: [4, 1.4], sprays: 5, seed: 280, size: 0.7, haze: 0.38, reach: [96, 140] },
  { c: [[1296, 98], [1256, 78], [1206, 114], [1148, 130]], r: [5, 1.6], sprays: 5, seed: 300, size: 0.72, haze: 0.38, reach: [96, 140] },
  { c: [[1300, -10], [1226, 34], [1128, -8], [1008, 32]], r: [9, 2.4], sprays: 10, seed: 340, size: 1, haze: 0.06, reach: [96, 150] },
  { c: [[1300, 40], [1246, 74], [1196, 38], [1110, 98]], r: [7, 2], sprays: 7, seed: 380, size: 0.95, haze: 0.12, reach: [100, 146] },
  { c: [[1162, 12], [1132, 42], [1094, 34], [1052, 66]], r: [3.6, 1.2], sprays: 5, seed: 400, size: 0.9, haze: 0.1, reach: [96, 140] },
  { c: [[1300, 0], [1268, 26], [1238, 8], [1198, 58]], r: [10, 3], sprays: 4, seed: 420, size: 1.5, haze: 0, reach: [86, 130] },
]
const FRAME_MAPLE = MAPLE_BOUGHS.map((b) => {
  const tones: string[][] = [[], [], [], []]
  const veins: string[] = []
  const stems: string[] = []
  const samaras: string[] = []
  const flowers: string[] = []
  // Folha presa no ponto p do ramo, apontando para a0 puxado para baixo, porque o ramo pende.
  const leaf = (p: Pt, a0: number, i: number) => {
    const a = a0 + (90 - a0) * 0.35 + (noise(i) - 0.5) * 22
    const rr = (6.5 + noise(i + 1) * 3.5) * b.size
    const base = add(p, polar(rr * 0.5, a))
    tones[Math.floor(noise(i + 2) * 4)].push(mapleLeaf(base, rr, a))
    veins.push(leafVeins(base, rr, a))
    stems.push(`M${pt(p)}L${pt(base)}`)
  }
  const sk = bough(b, (p, dir, id, node) => {
    const angles = node === 4 ? [dir - 30, dir, dir + 30] : [dir - 62, dir + 62]
    angles.forEach((a, m) => leaf(p, a, id + m * 5))
    if (node !== 2) return
    if (noise(id + 90) < 0.5) samaras.push(lens(p, 7 * b.size, 70, 1.8 * b.size) + lens(p, 7 * b.size, 122, 1.8 * b.size))
    else flowers.push([[0, 2], [-1.6, 4], [1.4, 4.6], [-0.4, 6.4], [1, 8]].map((d) => fleck(add(p, [d[0] * b.size, d[1] * b.size]))).join(''))
  })
  return { ...sk, haze: b.haze, size: b.size, tones: tones.map((t) => t.join('')), veins: veins.join(''), stems: stems.join(''), samaras: samaras.join(''), flowers: flowers.join('') }
})

// Kawasemi (martim-pescador) pousado no galho do meio do bordo no verão, de olho no rio: dorso azul-cobalto com a faixa
// turquesa, peito laranja, a mancha branca do pescoço, o bico preto comprido e os pés vermelhos; baixa a cabeça de vez em
// quando, como quem mira um peixe.
const KINGFISHER_AT = add(at(MAPLE_BOUGHS[4].c, 0.5), [0, -1.4])

function Kingfisher() {
  return (
    <g transform={`translate(${pt(KINGFISHER_AT)}) scale(1.2)`}>
      <path d="M-1 0l-0.4 -2.4M1.2 0l0.2 -2.4" fill="none" stroke="#D8402A" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M3.6 -4.6L8.6 -2.6L8.2 -1.6L3.2 -3.2Z" fill="#1E5A9A" />
      <path d="M-4.4 -6C-4.6 -8.6 -2.4 -10 0.4 -9.8C3 -9.6 4.6 -7.6 4.4 -5C4.2 -3 2.4 -2 0 -2.2C-2.6 -2.4 -4.2 -3.8 -4.4 -6Z" fill="#E0782A" />
      <path d="M-2.6 -9.2C0.4 -10.2 3.6 -9 4.6 -6.2C4.2 -4.6 3 -3.6 1.6 -3.6C1 -6 -0.6 -8 -2.6 -9.2Z" fill="#1E6AAE" />
      <path d="M-1 -8.4C1 -8.6 2.8 -7.6 3.8 -5.8" fill="none" stroke="#4ACAD8" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M0.2 -7.2l0.6 0.2M1.4 -6.4l0.6 0.2M2.2 -5.4l0.6 0.2" fill="none" stroke="#6ADAE8" strokeWidth={0.5} strokeLinecap="round" />
      <g className="sg-shore-peck">
        <circle cx="-3.6" cy="-10.4" r="3" fill="#1E6AAE" />
        <path d="M-5.6 -12.2C-4.4 -13.2 -2.4 -13.2 -1 -12.2" fill="none" stroke="#4ACAD8" strokeWidth={0.6} />
        <path d="M-5.2 -9.4C-4.4 -8.4 -2.8 -8.2 -1.6 -8.8" fill="none" stroke="#E0782A" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M-2 -8.8C-1.2 -8.2 -0.4 -8.2 0 -8.8" fill="none" stroke="#F4F4EC" strokeWidth={1} strokeLinecap="round" />
        <circle cx="-4.4" cy="-10.6" r="0.6" fill="#0E0E10" />
        <path d="M-6.2 -10.6L-12.4 -9.8L-6.2 -9.4Z" fill="#18181A" />
      </g>
    </g>
  )
}

function FrameMaple({ s }: { s: Season }) {
  return (
    <g>
      {FRAME_MAPLE.map((m, i) => {
        const fog = (c: string) => mix(c, PALETTE.haze[s], m.haze)
        return (
          <g key={i} className="sg-shore-sway" style={swayStyle(m.origin, i)}>
            <path d={m.wood} fill={fog(PALETTE.bark[s])} />
            <path d={m.shadow} fill={BARK_DARK[s]} opacity={0.5 * (1 - m.haze)} />
            <path d={m.gleam} fill={BARK_LIGHT[s]} opacity={0.4} />
            <path d={m.bare} fill="none" stroke={fog(PALETTE.bark[s])} strokeWidth={0.7 * m.size} strokeLinecap="round" opacity={[0.5, 0.5, 0.5, 1][s]} />
            <path d={m.buds} fill="none" stroke="#8A3A2C" strokeWidth={1.4 * m.size} strokeLinecap="round" opacity={on(s, 3)} />
            <path d={m.snow} fill={SNOW} opacity={on(s, 3)} />
            <g opacity={[1, 1, 1, 0][s]}>
              <path d={m.stems} fill="none" stroke={fog(MAPLE_STEM[s])} strokeWidth={0.6 * m.size} />
              {m.tones.map((d, k) => <path key={k} d={d} fill={fog(MAPLE_TONES[k][s])} />)}
              <path d={m.veins} fill="none" stroke={MAPLE_DARK[s]} strokeWidth={0.35 * m.size} opacity={0.5 * (1 - m.haze)} />
            </g>
            <path d={m.samaras} fill={fog(SAMARA[s])} opacity={[0.5, 0.9, 0, 0][s]} />
            <path d={m.flowers} fill="none" stroke="#9A2438" strokeWidth={1.5 * m.size} strokeLinecap="round" opacity={on(s, 0)} />
            {i === 4 && <g opacity={on(s, 1)}><Kingfisher /></g>}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Yamazakura (cerejeira silvestre) do canto de cima à esquerda: casca lisa vinho-escura com as lenticelas compridas de
 * través, folhas alternadas, ovais e pontudas. Diferente da someiyoshino dos parques, ela abre as flores junto com as
 * folhas novas cor de bronze; os cachinhos de duas a quatro flores brancas, rosadas no miolo, pendem de cabinhos
 * compridos. No começo do verão, as cerejinhas pretas; no outono as folhas ficam laranja e vermelhas cedo.
 */
const CHERRY_BARK = ['#4E3434', '#4A3232', '#4E3434', '#4A3838']
const CHERRY_LEAF = [['#8A4A2E', '#2E5A26', '#C0402A', '#000000'], ['#A8603A', '#3E6E2C', '#D8742C', '#000000'], ['#C07A48', '#4E8034', '#E0A640', '#000000']]
const CHERRY_BOUGHS: Bough[] = [
  { c: [[-14, 118], [24, 102], [70, 134], [140, 110]], r: [5, 1.6], sprays: 5, seed: 500, size: 0.72, haze: 0.38, reach: [20, 76] },
  { c: [[-14, -6], [40, 12], [92, -8], [152, 6]], r: [4, 1.4], sprays: 4, seed: 520, size: 0.7, haze: 0.38, reach: [20, 80] },
  { c: [[-14, 70], [50, 38], [120, 86], [214, 44]], r: [9, 2.4], sprays: 9, seed: 540, size: 1, haze: 0.06, reach: [16, 80] },
  { c: [[-14, 10], [80, -16], [170, 30], [286, 0]], r: [7, 2], sprays: 8, seed: 580, size: 1, haze: 0.12, reach: [24, 86] },
  { c: [[94, 70], [128, 96], [162, 84], [194, 110]], r: [3.6, 1.2], sprays: 4, seed: 600, size: 0.9, haze: 0.1, reach: [20, 76] },
  { c: [[-14, 30], [22, 16], [46, 48], [92, 44]], r: [10, 3], sprays: 3, seed: 620, size: 1.5, haze: 0, reach: [36, 90] },
]
// Pétala de sakura: larga, com o entalhe na ponta.
const petal = (c: Pt, len: number, deg: number) => {
  const w = len * 0.44
  const tip = add(c, polar(len, deg))
  const shoulder = add(c, polar(len * 0.72, deg))
  return `M${pt(c)}Q${pt(add(shoulder, polar(w, deg - 90)))} ${pt(add(tip, polar(w * 0.55, deg - 90)))}L${pt(add(c, polar(len * 0.84, deg)))}L${pt(add(tip, polar(w * 0.55, deg + 90)))}Q${pt(add(shoulder, polar(w, deg + 90)))} ${pt(c)}Z`
}
const FRAME_CHERRY = CHERRY_BOUGHS.map((b) => {
  const full: string[][] = [[], [], []]
  const young: string[][] = [[], [], []]
  const ribs: string[] = []
  const pedicels: string[] = []
  const petals: string[] = []
  const hearts: string[] = []
  const cherries: string[] = []
  const sk = bough(b, (p, dir, id, node) => {
    const a = node === 4 ? dir + 20 : dir + (node % 2 ? 52 : -52) + (90 - dir) * 0.3
    const len = (10 + noise(id) * 4) * b.size
    const base = add(p, polar(1.6 * b.size, a))
    const tone = Math.floor(noise(id + 1) * 3)
    full[tone].push(lens(base, len, a, len * 0.27, 0.38))
    young[tone].push(lens(base, len * 0.55, a - 10, len * 0.15, 0.38))
    ribs.push(`M${pt(base)}L${pt(add(base, polar(len * 0.85, a)))}`)
    if (node > 2 || noise(id + 2) > 0.75) return
    const count = 2 + Math.floor(noise(id + 3) * 3)
    for (let f = 0; f < count; f++) {
      const end = add(p, polar((6 + noise(id + f + 4) * 5) * b.size, 50 + f * 28 + noise(id + f + 8) * 20))
      pedicels.push(`M${pt(p)}Q${pt(add(mid(p, end), [0, -1.4]))} ${pt(end)}`)
      const turn = noise(id + f + 12) * 72
      petals.push([0, 72, 144, 216, 288].map((d) => petal(end, 3.4 * b.size, d + turn)).join(''))
      hearts.push(fleck(end))
      if (f < 2 && noise(id + f + 16) < 0.5) cherries.push(dot(end, 1.5 * b.size))
    }
  })
  return { ...sk, haze: b.haze, size: b.size, full: full.map((t) => t.join('')), young: young.map((t) => t.join('')), ribs: ribs.join(''), pedicels: pedicels.join(''), petals: petals.join(''), hearts: hearts.join(''), cherries: cherries.join(''),
    lenticels: barkMarks(b.c, b.r[0], b.r[1], Math.round(b.r[0] * 5), b.seed + 7, 0.28) }
})
// Mejiro pousado no galho do meio da cerejeira na primavera, bebendo o néctar das flores: verde-oliva, garganta amarela
// e o anel branco no olho.
const MEJIRO_AT = add(at(CHERRY_BOUGHS[2].c, 0.62), [0, -2])

function Mejiro() {
  return (
    <g transform={`translate(${pt(MEJIRO_AT)}) scale(1.15)`}>
      <path d="M-1 0L-2 -3M2 0L1.4 -3" fill="none" stroke="#5A4A3A" strokeWidth={0.6} />
      <path d="M-6 -5C-6 -8 -3 -10 0 -10C3 -10 6 -8 7 -6L12 -7L11 -5L7 -4C5 -2 1 -1 -2 -2C-4 -2.6 -6 -3.4 -6 -5Z" fill="#8A9A3A" />
      <path d="M-4 -4C-2 -2 2 -2 4 -3C2 -4.6 -1 -4.6 -4 -4Z" fill="#E4E0CC" />
      <path d="M0 -8C3 -9 6 -7.6 8 -6C5 -5 2 -5.4 0 -8Z" fill="#6A7A30" />
      <g className="sg-shore-dip">
        <circle cx="-5" cy="-9" r="3.2" fill="#9AAA40" />
        <path d="M-8 -9.4L-10.6 -8.8L-8 -8.2Z" fill="#3A3428" />
        <path d="M-7.6 -7.8C-6.6 -6 -4.4 -5.6 -3 -6.6C-4.4 -7.6 -6 -8 -7.6 -7.8Z" fill="#E8D040" />
        <circle cx="-5.8" cy="-9.6" r="1.15" fill="#FFFFFF" />
        <circle cx="-5.9" cy="-9.6" r="0.55" fill="#1A1A14" />
      </g>
    </g>
  )
}

function FrameCherry({ s }: { s: Season }) {
  return (
    <g>
      {FRAME_CHERRY.map((m, i) => {
        const fog = (c: string) => mix(c, PALETTE.haze[s], m.haze)
        return (
          <g key={i} className="sg-shore-sway" style={swayStyle(m.origin, i + 1)}>
            <path d={m.wood} fill={fog(CHERRY_BARK[s])} />
            <path d={m.shadow} fill="#1E1414" opacity={0.45 * (1 - m.haze)} />
            <path d={m.gleam} fill="#8A6A66" opacity={0.45} />
            <path d={m.lenticels} fill="none" stroke={fog('#A8968A')} strokeWidth={0.5 * m.size} strokeLinecap="round" opacity={0.45} />
            <path d={m.bare} fill="none" stroke={fog(CHERRY_BARK[s])} strokeWidth={0.7 * m.size} strokeLinecap="round" opacity={[0.5, 0.5, 0.5, 1][s]} />
            <path d={m.buds} fill="none" stroke="#7A4A3A" strokeWidth={1.5 * m.size} strokeLinecap="round" opacity={on(s, 3)} />
            <path d={m.snow} fill={SNOW} opacity={on(s, 3)} />
            <path d={m.pedicels} fill="none" stroke={fog('#8A6A4A')} strokeWidth={0.45 * m.size} opacity={on(s, 0, 1)} />
            <g opacity={on(s, 0)}>
              {m.young.map((d, k) => <path key={k} d={d} fill={fog(CHERRY_LEAF[k][0])} />)}
              <path d={m.petals} fill={fog('#FBEFF2')} />
              <path d={m.petals} fill="none" stroke={fog('#EEC2CC')} strokeWidth={0.3} />
              <path d={m.hearts} fill="none" stroke="#C8465A" strokeWidth={1.6 * m.size} strokeLinecap="round" />
            </g>
            <g opacity={on(s, 1, 2)}>
              {m.full.map((d, k) => <path key={k} d={d} fill={fog(CHERRY_LEAF[k][s])} />)}
              <path d={m.ribs} fill="none" stroke={fog(shade(CHERRY_LEAF[0][s], 0.75))} strokeWidth={0.35 * m.size} opacity={0.6} />
            </g>
            <path d={m.cherries} fill="#3A1418" opacity={on(s, 1)} />
            {i === 2 && <g opacity={on(s, 0)}><Mejiro /></g>}
          </g>
        )
      })}
    </g>
  )
}

// Laje do canto de baixo à esquerda, de trás para a frente.
function Ledge({ s }: { s: Season }) {
  return (
    <g>
      <SlabArt b={LEDGE.far} s={s} />
      <g className="sg-shore-nod" style={{ transformOrigin: '46px 552px', animationDuration: '7s' }}>
        <KerriaArt f={KERRIA} s={s} />
      </g>
      <g className="sg-shore-nod" style={{ transformOrigin: '152px 558px', animationDuration: '6s', animationDelay: '-2s' }}>
        <HydrangeaArt f={HYDRANGEA} s={s} />
      </g>
      <SlabArt b={LEDGE.back} s={s} />
      <Roots s={s} />
      <GrassArt f={GRASS_BACK} s={s} />
      <FernArt f={FERN_BACK} s={s} />
      <g className="sg-shore-nod" style={{ transformOrigin: '240px 600px', animationDelay: '-1s' }}>
        <SusukiArt f={SUSUKI} s={s} />
        <Dragonfly s={s} />
      </g>
      <g fill="none" strokeLinecap="round" opacity={on(s, 2)}>
        <path d={WEB.spokes + WEB.rings + WEB.anchors} stroke="#EEF2F4" strokeWidth={0.25} opacity={0.7} />
        <path d={WEB.dew} stroke="#FFFFFF" strokeWidth={0.9} />
        <path d={fleck(WEB_AT)} stroke="#2A2418" strokeWidth={2.2} />
        <path d={`M${pt(add(WEB_AT, [-2.4, -1.6]))}l4.8 3.2M${pt(add(WEB_AT, [2.4, -1.6]))}l-4.8 3.2`} stroke="#2A2418" strokeWidth={0.35} />
        <path d={fleck(add(WEB_AT, [0.4, 0.8]))} stroke="#E8C030" strokeWidth={1.1} />
      </g>
      <SlabArt b={LEDGE.mid} s={s} wet={0.8} />
      <GrassArt f={GRASS_FRONT} s={s} />
      {FERNS_FRONT.map((f, i) => <FernArt key={i} f={f} s={s} />)}
      <SlabArt b={LEDGE.front} s={s} wet={1} />
      <path d={CREVICE_MOSS} fill={PALETTE.moss[s]} opacity={[0.9, 0.9, 0.8, 0.3][s]} />
      <g strokeLinecap="round" opacity={[1, 0.9, 0.5, 0][s]}>
        <path d={VIOLETS.stalks} fill="none" stroke="#4E7A34" strokeWidth={0.5} opacity={on(s, 0)} />
        <path d={VIOLETS.leaves} fill="#3E6A2E" />
        <path d={VIOLETS.petals} fill="#7448B0" opacity={on(s, 0)} />
        <path d={VIOLETS.hearts} fill="none" stroke="#F4ECFF" strokeWidth={1.2} opacity={on(s, 0)} />
      </g>
      <g fill="none" strokeLinecap="round" opacity={on(s, 0)}>
        <path d={SHOOTS.stems} stroke="#C8B08A" strokeWidth={1.6} />
        <path d={SHOOTS.rings} stroke="#6A5038" strokeWidth={0.7} />
        <path d={SHOOTS.heads} fill="#9A7A54" stroke="none" />
      </g>
      {NADESHIKO.map((f, i) => (
        <g key={i} fill="none" strokeLinecap="round" opacity={[0, 1, 0.7, 0][s]}>
          <path d={f.stems + f.leaves} stroke="#6A9A5A" strokeWidth={0.6} />
          <path d={f.petals} stroke="#E890B4" strokeWidth={1.6} />
          <path d={f.fringe} stroke="#F4B6CE" strokeWidth={0.4} />
          <path d={f.hearts} stroke="#C04A7A" strokeWidth={1} />
        </g>
      ))}
      <Puddles s={s} />
      <Gravel s={s} />
      {WATER_STONES.map((b, i) => <BoulderArt key={i} b={b} s={s} moss={0.3} />)}
      <Foam s={s} />
      <FallenLeaves pile={SLAB_LEAVES} s={s} />
      <path d={SLAB_PETALS} fill="#F6E2E8" opacity={on(s, 0)} />
      <Lizard s={s} />
      <Frog s={s} />
      <Striders s={s} />
      <Crab s={s} />
      <Thrush s={s} />
    </g>
  )
}

// O matacão do canto de baixo à direita, com as duas pedras menores, o daimonji-sō, a espuma e a alvéola.
function Corner({ s }: { s: Season }) {
  return (
    <g>
      <BoulderArt b={CORNER.far} s={s} moss={0.5} />
      <BoulderArt b={CORNER.left} s={s} moss={0.4} />
      <BoulderArt b={CORNER.main} s={s} />
      <g opacity={[1, 1, 1, 0][s]}>
        <path d={DAIMONJI.leaves} fill={['#5E9A40', '#3E7A34', '#6A7A34', '#000000'][s]} />
        <path d={DAIMONJI.veins} fill="none" stroke="#2E5A24" strokeWidth={0.5} />
      </g>
      <g opacity={on(s, 2)}>
        <path d={DAIMONJI.stalks} fill="none" stroke="#9A5A4A" strokeWidth={0.6} />
        <path d={DAIMONJI.petals} fill="#FBFAF4" />
        <path d={DAIMONJI.eyes} fill="none" stroke="#E8C848" strokeWidth={1.2} strokeLinecap="round" />
      </g>
      <FallenLeaves pile={CORNER_LEAVES} s={s} />
      <path d={WAKE} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.9} strokeLinecap="round" opacity={0.5} />
      <g className="sg-shore-foam" fill="none" stroke={PALETTE.foam[s]} strokeLinecap="round">
        <path d={CORNER_FOAM[0]} strokeWidth={1.6} />
        <path d={CORNER_FOAM[1]} strokeWidth={1.1} />
      </g>
      <Wagtail />
    </g>
  )
}

export function Shore({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        {/* Face dos blocos: a quina de cima pega luz, o pé escurece rente à água. */}
        <linearGradient id={def.id('sg-shore-face')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.14} />
          <stop offset="0.45" stopColor="#000000" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.38} />
        </linearGradient>
        {/* Tampo: mais claro no alto à direita, de onde vem o sol, fechando no escuro embaixo à esquerda. */}
        <radialGradient id={def.id('sg-shore-top')} cx="0.72" cy="0.2" r="0.95">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.24} />
          <stop offset="0.5" stopColor={PALETTE.light[s]} stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.2} />
        </radialGradient>
        <radialGradient id={def.id('sg-shore-volume')} cx="0.68" cy="0.2" r="0.95">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.24} />
          <stop offset="0.45" stopColor={PALETTE.light[s]} stopOpacity={0} />
          <stop offset="0.75" stopColor="#000000" stopOpacity={0.1} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.36} />
        </radialGradient>
        {/* A neve azulada no fundo do tampo, rente ao bloco de trás. */}
        <linearGradient id={def.id('sg-shore-snow')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SNOW_SHADE} stopOpacity={0.7} />
          <stop offset="0.45" stopColor={SNOW_SHADE} stopOpacity={0} />
        </linearGradient>
        {/* Poça: o lado de lá espelha a encosta escura, o meio o céu baixo e o de cá o céu alto. */}
        <linearGradient id={def.id('sg-shore-puddle')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(PALETTE.cedar[s], 1.3)} />
          <stop offset="0.42" stopColor={PALETTE.skyLow[s]} />
          <stop offset="1" stopColor={PALETTE.skyTop[s]} />
        </linearGradient>
        <radialGradient id={def.id('sg-shore-vignette')} gradientUnits="userSpaceOnUse" cx="640" cy="300" r="900" gradientTransform="matrix(1 0 0 0.62 0 114)">
          <stop offset="0.62" stopColor="#0A1006" stopOpacity={0} />
          <stop offset="0.86" stopColor="#0A1006" stopOpacity={[0.2, 0.24, 0.2, 0.12][s]} />
          <stop offset="1" stopColor="#0A1006" stopOpacity={[0.34, 0.4, 0.34, 0.22][s]} />
        </radialGradient>
      </defs>
      <Ledge s={s} />
      <Corner s={s} />
      {/* O primeiro plano mais escuro nos cantos, como numa foto: o olho vai para a ponte e o trem. */}
      <rect width={1280} height={720} fill={def.url('sg-shore-vignette')} pointerEvents="none" />
      <FrameCherry s={s} />
      <FrameMaple s={s} />
    </g>
  )
}
