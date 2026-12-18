import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, curveOf, DefsScope, dist, frame, fringe, furStrokes, ik, noise, num, pathOf, polar, pt, samples, scoped, shade, slice, STILL, taper, taperEdges, useDef, useScope, steadyLoops, type Pt, type Shape } from '../battle/art'
import { stageOf, type DragonEvent } from './Dragon'
import { Nobeokuri } from '../scenes/Nobeokuri'
import { LURE } from './TamamoNoMae'

// Gato preto velho: o pelo, lustroso no começo, vai ficando cinza de cinza e chamuscado a cada faixa; as chamas (FIRE,
// escala de cada língua de fogo) encolhem até virar fumaça na derrota.
const FUR = ['#26211F', '#2A2421', '#302926', '#38312D', '#403935']
const FIRE = [1, 0.78, 0.55, 0.3, 0]
// Cor do fogo por faixa (base, meio, ponta): amarelo vivo no começo, um vermelho escuro de brasa no fim.
const FLAME_TONES = [
  ['#FFC04A', '#F06A1E', '#A81E10'],
  ['#FFB040', '#E85E1C', '#9A1C10'],
  ['#F49A3A', '#D04E1A', '#8A1A10'],
  ['#D8702E', '#A83A16', '#6A160E'],
  ['#D8702E', '#A83A16', '#6A160E'],
]
const EYE = ['#F6C82E', '#EEBE36', '#DCAE40', '#BC984A', '#8A7A5A']
const EAR_SKIN = ['#5C3E3C', '#5A3E3C', '#563E3C', '#503E3C', '#4A3E3C']
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.1, 1.4, 1.9, 2.8, 2.8]
const EDGE = '#050404'
const PAD = '#1E1515'
const BLOOD = '#6E1A14'
const SKIN = '#6A5250'
// Luz fria da lua (do alto, à esquerda) e morna das próprias chamas, que pegam o pelo preto pelas bordas.
const MOON = '#A4B0D4'
const GLOW = '#FF9A48'
// Contas do juzu do monge: as marcas que elas deixam queimadas no pelo brilham como ouro velho.
const BEAD = '#E8C060'

// Corpo de gato, de perfil para a esquerda: peito fundo, dorso reto, garupa alta, cintura recolhida e a bolsa de pele
// solta (bolsa primordial) pendurada à frente das coxas.
const TORSO: Shape = {
  start: [268, 150],
  segs: [
    [[296, 140], [330, 136], [362, 140]],
    [[396, 144], [432, 144], [454, 158]],
    [[472, 170], [478, 198], [466, 218]],
    [[456, 232], [436, 236], [414, 232]],
    [[394, 228], [350, 250], [302, 242]],
    [[278, 232], [260, 212], [258, 190]],
    [[256, 172], [258, 158], [268, 150]],
  ],
}
const torso = (k: number) => curveOf(TORSO, k)
const TORSO_PATH = pathOf(TORSO)
const POUCH = 'M404 230C414 238 428 246 446 244C454 242 458 236 460 228C450 236 436 238 422 236C414 234 408 232 404 230Z'
// Volume do corpo: espádua e anca acesas pelo fogo do dorso, o vão do flanco, as costelas sob o pelo e a sombra da
// barriga.
const LIT = 'M282 160C298 146 324 146 340 156C344 170 336 184 320 188C302 190 286 180 282 160Z M404 156C424 148 450 152 462 168C466 184 456 196 440 196C420 194 404 178 404 156Z'
const HOLLOW = 'M390 170C398 186 402 204 398 224C392 228 384 222 382 210C380 194 382 180 390 170Z'
const RIBS = 'M334 176Q348 194 346 222M350 174Q364 192 362 220M366 172Q378 190 376 216M382 172Q392 188 390 212'
const UNDER = 'M272 214C300 232 360 240 412 232C440 228 456 222 468 210'
// Espinha saltada sob o pelo do gato velho, nó por nó do cernelha à garupa.
const SPINE = Array.from({ length: 12 }, (_, i) => {
  const [x, y] = at(i < 6 ? torso(0) : torso(1), ((i % 6) + 0.5) / 6)
  return `M${num(x - 3)} ${num(y + 4)}q3 -2 6 0`
}).join('')

// Direção do pelo no tronco: para trás no dorso, virando para baixo pelo flanco.
const TORSO_FLOW = (x: number, y: number) => (y < 186 ? 6 + (x - 360) * 0.05 : 30 + (y - 186) * 0.8)
const TORSO_FUR = furStrokes(254, 134, 480, 256, 5.5, TORSO_FLOW, 1132)
const BACK_FRINGE = fringe([torso(0), torso(1)], 34, 5, -1, 1, 1140)
const RUMP_FRINGE = fringe([slice(torso(2), 0, 0.55)], 6, 6, -1, 1, 1141)
const BELLY_FRINGE = fringe([torso(3), torso(4)], 28, 7, -1, -1, 1142)
const CHEST_FRINGE = fringe([slice(torso(5), 0.4, 1)], 7, 7, -1, -1, 1143)
const POUCH_FRINGE = fringe([[[404, 232], [418, 244], [440, 250], [458, 232]]], 12, 6, 1, -1, 1144)
// Pelos-guarda compridos e ásperos do gato velho, que passam da pelagem no dorso e se arrepiam no ataque.
const GUARD = fringe([torso(0), torso(1)], 20, 10, -1, 1, 1145)
// Luar na linha das costas e no alto da cabeça.
const rim = (curves: Pt[][]) => `M${pt(curves[0][0])}${curves.map((c) => `C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`).join('')}`
const RIM_BACK = rim([torso(0), torso(1), torso(2)])
const RIM_CHEST = rim([slice(torso(5), 0, 0.8)])

/**
 * Mechas grossas do pelo, por cima dos fios: pontas curvas na direção do pelo (angle), em fileiras desencontradas,
 * cada uma com a sombra que faz embaixo e a luz na crista.
 */
function locks(x0: number, y0: number, x1: number, y1: number, step: number, angle: (x: number, y: number) => number, seed: number) {
  const shape: string[] = []
  const shadow: string[] = []
  const crest: string[] = []
  for (let y = y0, row = 0; y < y1; y += step * 0.7, row++) {
    for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) {
      const i = seed * 1000 + x * 5.1 + y * 2.3
      const root: Pt = [x + (noise(i) - 0.5) * step * 0.8, y + (noise(i + 1) - 0.5) * step * 0.5]
      const a = angle(root[0], root[1]) + (noise(i + 2) - 0.5) * 18
      const len = step * (1.1 + noise(i + 3) * 0.7)
      const [tip, mid] = [add(root, polar(len, a)), add(root, polar(len * 0.45, a))]
      const w = step * (0.2 + noise(i + 4) * 0.1)
      const [up, down] = [polar(w, a - 90), polar(w, a + 90)]
      shape.push(`M${pt(add(root, up))}Q${pt(add(mid, up))} ${pt(tip)}Q${pt(add(mid, down))} ${pt(add(root, down))}Z`)
      shadow.push(`M${pt(add(mid, down))}Q${pt(add(add(mid, polar(len * 0.3, a)), down))} ${pt(add(tip, polar(1, a + 90)))}`)
      crest.push(`M${pt(add(root, polar(len * 0.1, a)))}Q${pt(add(mid, polar(w * 0.6, a - 90)))} ${pt(add(root, polar(len * 0.75, a)))}`)
    }
  }
  return { shape: shape.join(''), shadow: shadow.join(''), crest: crest.join('') }
}
const TORSO_LOCKS = locks(262, 140, 476, 236, 10, TORSO_FLOW, 1134)

/**
 * Listras fantasmas: o gato preto mostra sob a luz forte as listras do tigrado que ele seria. Cunhas que entram
 * alternadas pelos dois lados de um segmento de membro (de a até b, raio r1 a r2) e afinam, recortadas pela silhueta.
 */
function stripes(a: Pt, b: Pt, r1: number, r2: number, count: number, seed: number) {
  const d = angleOf(a, b)
  const len = dist(a, b)
  return Array.from({ length: count }, (_, k) => {
    const side = k % 2 ? 1 : -1
    const f = (k + 0.5 + (noise(seed + k) - 0.5) * 0.4) / count
    const r = r1 + (r2 - r1) * f
    const base = add(a, polar(len * f, d))
    const w = 1.8 + noise(seed + k + 20) * 1.6
    const reach = r * (0.9 + noise(seed + k + 40) * 0.9)
    const edge = (along: number) => add(add(base, polar(along, d)), polar(side * (r + 2), d + 90))
    const tip = add(add(base, polar(w * 1.8, d)), polar(side * (r + 2 - reach), d + 90))
    const bow = add(add(base, polar(w * 0.6, d)), polar(side * (r + 2 - reach * 0.55), d + 90))
    return `M${pt(edge(-w))}Q${pt(add(bow, polar(-w, d)))} ${pt(tip)}Q${pt(add(bow, polar(w * 0.4, d)))} ${pt(edge(w))}Z`
  }).join('')
}

// Listras fantasmas numa elipse (coxa ou espádua): faixas que descem da borda de cima, afinando e curvando para trás.
function bands(cx: number, cy: number, rx: number, ry: number, count: number, seed: number) {
  return Array.from({ length: count }, (_, k) => {
    const x = cx - rx + ((k + 0.5) * 2 * rx) / count + (noise(seed + k) - 0.5) * 4
    const w = 2.4 + noise(seed + k + 10) * 1.8
    const end = cy + ry * (0.1 + noise(seed + k + 30) * 0.7)
    const top = cy - ry - 4
    return `M${num(x - w)} ${num(top)}Q${num(x - w * 0.4)} ${num((top + end) / 2)} ${num(x + 4)} ${num(end)}Q${num(x + w * 0.9)} ${num((top + end) / 2)} ${num(x + w)} ${num(top)}Z`
  }).join('')
}

/**
 * Dedo de gato visto de lado: um lobo redondo, que estreita até a junta (knuckle, escondida dentro da luva) e pisa
 * com a almofada; os dedos de uma pata dobram juntos, os do meio um pouco mais que os de fora (bend). Por baixo, a
 * lasca escura da almofada; na frente, o brilho do contorno e a garra recolhida, que sai no ataque girando pela base
 * (hook). crease: o vinco que separa o lobo do dedo da frente; tuft: o tufo de pelo que brota entre os dois.
 */
type Toe = { knuckle: Pt; hook: Pt; bend: number; lobe: string; pad: string; shine: string; crease: string; tuft: string; claw: string; stub: string }
function toeOf(tip: Pt, r: number, bend: number): Toe {
  const knuckle = add(tip, polar(r, -75))
  const hook = add(tip, [-r * 0.85, r * 0.25])
  const [hx, hy] = hook
  const [tx, ty] = tip
  return {
    knuckle,
    hook,
    bend,
    lobe: taper(knuckle, tip, r * 0.8, r * 1.2),
    pad: `M${num(tx - r * 0.75)} ${num(ty + r * 0.62)}Q${num(tx)} ${num(ty + r * 1.18)} ${num(tx + r * 0.8)} ${num(ty + r * 0.58)}Q${num(tx)} ${num(ty + r * 0.86)} ${num(tx - r * 0.75)} ${num(ty + r * 0.62)}Z`,
    shine: `M${pt(add(knuckle, polar(r * 0.6, 200)))}Q${pt(add(tip, polar(r, 195)))} ${pt(add(tip, polar(r * 0.8, 135)))}`,
    crease: `M${pt(add(tip, polar(r * 1.1, 235)))}A${num(r * 1.15)} ${num(r * 1.15)} 0 0 0 ${pt(add(tip, polar(r * 1.1, 150)))}`,
    tuft: [[-1, -1.2, -2.2, -1.6, 1.2, 1], [-1.4, -0.2, -2.6, 0, 1.4, -0.6], [-1.2, 0.6, -2.2, 1.4, 1.2, -1]]
      .map(([qx, qy, ex, ey, bx, by]) => `M${pt(add(tip, polar(r * 1.05, 205)))}q${num(qx)} ${num(qy)} ${num(ex)} ${num(ey)}q${num(bx)} ${num(by)} ${num(-ex)} ${num(-ey)}Z`).join(''),
    // A garra do kasha é mais comprida e curva que a de um gato: o gancho com que ele arranca o caixão.
    claw: `M${num(hx)} ${num(hy - 1.4)}Q${num(hx - 5)} ${num(hy - 1)} ${num(hx - 6)} ${num(hy + 3.8)}Q${num(hx - 3)} ${num(hy + 0.8)} ${num(hx)} ${num(hy + 1.2)}Z`,
    stub: `M${num(hx)} ${num(hy - 1.2)}L${num(hx - 1.8)} ${num(hy - 0.6)}L${num(hx - 1.2)} ${num(hy + 0.6)}L${num(hx)} ${num(hy + 1)}Z`,
  }
}

/**
 * Pata de gato no fim da canela (pulso c, canela descendo na direção u com raio r): luva baixa, bem mais comprida que
 * o pulso é largo, com o calcanhar redondo saindo para trás dele (size é a distância do pulso até lá) e a sola reta
 * no chão. A frente são os quatro dedos, lobos gordos sobrepostos; a luva só cobre as juntas deles. A da frente tem
 * ainda o esporão atrás do pulso. heel: onde nasce o fogo que o kasha deixa a cada passo.
 */
function paw(c: Pt, u: Pt, r: number, size: number, dew: boolean) {
  const [x, y] = c
  const on = (along: number, side: number): Pt => [x + u[0] * along + u[1] * side, y + u[1] * along - u[0] * side]
  const p = (dx: number, dy: number) => `${num(x + dx)} ${num(y + dy)}`
  const front = on(-6, -r)
  const heel = `M${pt(on(-6, r))}C${pt(on(-1, r + 0.3))} ${p(size + 0.9, 0)} ${p(size + 0.7, 4)}C${p(size + 0.4, 8)} ${p(6, 10)} ${p(2, 10)}`
  const instep = `M${p(-14.6, 1)}C${p(-12, -4.4)} ${pt(on(-3, -r - 1.4))} ${pt(front)}`
  return {
    palm: `${heel}L${p(-3, 10)}C${p(-6, 7)} ${p(-10, 4)} ${instep.slice(1)}Z`,
    edge: `${heel}${instep}`,
    sole: `M${p(size + 0.2, 7)}C${p(6, 10.3)} ${p(0, 10.3)} ${p(-4, 10)}`,
    cuff: fringe([[on(-2, -r * 0.75), on(-6, -r * 0.3), on(-6, r * 0.3), on(-2, r * 0.75)]], 6, 4, 1, 1, x),
    toes: [2.8, 3, 3.2, 3.4].map((t, i) => toeOf([x - 17.5 + 4.2 * i, y + 10 - t], t, 1 - Math.abs(i - 1.5) * 0.12)),
    tufts: [0, 1, 2].map((i) => `M${p(-15.6 + 4.2 * i, 6)}l-.8 -2.6M${p(-15 + 4.2 * i, 6.2)}l.5 -2.8`).join(''),
    dew: dew ? toeOf(on(-3, r + 1.2), 1.6, 0) : null,
    carpal: dew ? `M${pt(on(0.5, r + 0.2))}q3 -1.6 4.4 1q-1 2.6 -4.4 1.2q-1.2 -1 0 -2.2Z` : null,
    // Bigodes do carpo: os pelos táteis que o gato tem atrás do pulso da pata da frente.
    feelers: dew ? [0, 1, 2].map((i) => `M${pt(on(1 + i, r + 1.6))}L${pt(on(-6 + i * 2.4, r + 9 + i * 1.4))}`).join('') : null,
    heel: [x + size * 0.55, y + 4] as Pt,
  }
}

type Fur = { band: string; wisps: string }

/**
 * Coxa ou espádua: a massa no alto da perna, que é o próprio segmento de cima dela. Em vez de girar inteira, ela
 * inclina e estica presa ao corpo pela linha hinge, levando o ponto knot (onde a junta fica escondida sob a barra) até
 * o cotovelo ou jarrete. skirt: a linha, de frente para trás, onde o pelo do corpo cai por cima; segs: o contorno a
 * partir do fim dela, com a barra (hem) no segundo trecho; edges: os trechos à mostra, que levam traço; box: cx, cy,
 * rx, ry das listras fantasmas.
 */
type Mass = { path: string; hinge: number; knot: Pt; cut: string; skirt: Fur; hem: Fur; crease: string; stripes: string }
const massOf = (skirt: Pt[], segs: Pt[][], edges: number[], box: number[], knot: Pt, lean: number, seed: number): Mass => {
  // O alto sobe 10 px por baixo do corpo: girando com a perna, ele continua passando da linha do pelo.
  const top = [add(skirt[1], [0, -10]), add(skirt[2], [0, -10]), skirt[3]]
  const ends = [skirt[3], ...segs.map((seg) => seg[2])]
  const [cx, cy, rx, ry] = box
  return {
    path: pathOf({ start: skirt[3], segs: [...segs, top] }),
    hinge: Math.min(skirt[0][1], skirt[3][1]),
    knot,
    // Recorte parado (fora do giro): só o que fica abaixo da linha do pelo, prolongada reta para os dois lados.
    cut: `M-200 ${num(skirt[0][1])}H${num(skirt[0][0])}C${skirt.slice(1).map(pt).join(' ')}H900V600H-200Z`,
    skirt: fringe([skirt], 12, 14, 1, lean, seed),
    hem: fringe([[segs[1][2], segs[1][1], segs[1][0], ends[1]]], 7, 5, 1, lean, seed + 10),
    crease: edges.map((k) => `M${pt(ends[k])}C${segs[k].map(pt).join(' ')}`).join(''),
    stripes: bands(cx, cy, rx, ry, 6, seed + 20),
  }
}
const THIGH = massOf(
  [[400, 216], [420, 200], [446, 192], at(torso(2), 0.55)],
  [slice(torso(2), 0.55, 1).slice(1), [[462.4, 224], [459, 238], [455, 248]], [[450, 253], [441, 256], [435, 253]], [[426, 247], [406, 234], [400, 216]]],
  [0, 1, 3], [436, 222, 34, 32], [446, 250], 1, 1620,
)
const SHOULDER = massOf(
  [at(torso(5), 0.7), [284, 202], [306, 200], [328, 207]],
  [[[325, 226], [316, 238], [312, 245]], [[306, 250], [296, 250], [291, 247]], [[289.6, 242], [288.6, 238], at(torso(5), 0.2)], slice(torso(5), 0.2, 0.7).slice(1)],
  [0, 2, 3], [296, 225, 32, 25], [301, 246], -1, 1600,
)
// O corpo fica LIFT px acima de onde foi desenhado e as pernas crescem até o chão; o felino anda agachado, de juntas
// sempre dobradas.
const LIFT = 20
// O kasha inteiro a 76%, com os pés no chão do caminho; passeio, fogo e pegadas entram na mesma escala.
const SIZE = 'translate(340 300) scale(0.76) translate(-340 -300)'
const RAISED = `translate(0 -${LIFT})`
// Cabeça de gato, desenhada grande e reduzida para caber no pescoço, um pouco abaixo da linha das costas.
const HEAD_SIZE = 'translate(266 154) scale(0.8) translate(-272 -142)'
// Do lado de lá, as pernas só aparecem abaixo do corpo; derrotado, com as patas esticadas, ficam sem esse recorte.
const FLANK_BAND = `M0 330V${240 - LIFT}H380V${226 - LIFT}H452V${174 - LIFT}H474C482 ${190 - LIFT} 494 ${212 - LIFT} 504 ${250 - LIFT}V330Z`

/**
 * Perna articulada (espádua ou quadril, cotovelo ou jarrete, pulso), cujo segmento de cima é a coxa ou a espádua
 * (mass). As duas juntas do meio dobram para trás (bend), como no gato; cada segmento afina em curva e o pulso fica
 * bem mais fino que a pata (r: raios no cotovelo ou jarrete e no pulso, e o calcanhar da pata).
 */
type Leg = { joints: Pt[]; bend: number; mass: Mass; lower: string; paw: ReturnType<typeof paw>; lowerStripes: string; lowerFeather: Fur; lowerFur: { light: string; dark: string }; tendon: string; elbow: string }
const legOf = (joints: Pt[], bend: number, mass: Mass, r: number[], dew: boolean, seed: number): Leg => {
  const [, b, c] = joints
  const d = angleOf(b, c)
  const len = dist(b, c)
  return {
    joints,
    bend,
    mass,
    lower: taper(b, c, r[0], r[1]),
    paw: paw(c, [(c[0] - b[0]) / len, (c[1] - b[1]) / len], r[1], r[2], dew),
    lowerStripes: stripes(b, c, r[0], r[1], 4, seed + 90),
    // Tufo de pelo comprido atrás do cotovelo (ou do jarrete), saindo da borda de trás para fora.
    elbow: (() => {
      const root = taperEdges(b, c, r[0] - 1, r[1] - 1)[0][0]
      const out = angleOf(b, root)
      return [-1, 0, 1].map((k) => `M${pt(root)}q${pt(polar(3, out + k * 18))} ${pt(polar(5 + k, out + k * 26 - 20))}`).join('')
    })(),
    tendon: rim([slice(taperEdges(b, c, r[0] - 2, r[1] - 1.4)[0], 0.15, 0.85)]),
    lowerFeather: fringe([slice(taperEdges(b, c, r[0] - 1, r[1] - 1)[0], 0, 0.65)], 6, 3.5, -1, 1, seed + 130),
    lowerFur: furStrokes(Math.min(b[0], c[0]) - r[0], Math.min(b[1], c[1]), Math.max(b[0], c[0]) + r[0], Math.max(b[1], c[1]), 3.2, () => d, seed + 170),
  }
}
const FRONT = legOf([[296, 214 - LIFT], [310, 236], [294, 290]], -1, SHOULDER, [9.5, 5.5, 8.5], true, 1400)
const HIND = legOf([[428, 218 - LIFT], [466, 244], [440, 290]], -1, THIGH, [7, 5, 7.5], false, 1500)

// Inclinação (skewX) e esticão vertical da coxa ou espádua, presas na linha hinge, para a raiz girada angle graus.
function stretchOf(leg: Leg, angle: number) {
  const [root, mid] = leg.joints
  const y0 = leg.mass.hinge - LIFT
  const [kx, ky] = add(leg.mass.knot, [0, -LIFT])
  const [x, y] = add(root, polar(dist(root, mid), angleOf(root, mid) + angle))
  return { skew: (Math.atan2(x - kx, y - y0) * 180) / Math.PI, scale: (y - y0) / (ky - y0) }
}
const LEGS = [FRONT, HIND, FRONT, HIND]
const FAR_LEG = 'translate(22 -6)'
const boneLengths = (leg: Leg) => [0, 1].map((j) => dist(leg.joints[j], leg.joints[j + 1]))

// Cabeça de gato de perfil, olhando para a esquerda (desenhada grande; HEAD_SIZE a reduz): focinho curto, testa que
// desce até o nariz, bochechas largas de gato velho e a nuca.
const HEAD: Shape = {
  start: [192, 122],
  segs: [
    [[191, 128], [193, 134], [197, 138]],
    [[200, 145], [205, 150], [212, 152]],
    [[224, 158], [242, 162], [258, 158]],
    [[274, 154], [284, 140], [284, 122]],
    [[284, 102], [272, 86], [254, 82]],
    [[236, 80], [220, 88], [210, 100]],
    [[204, 106], [196, 112], [192, 122]],
  ],
}
const HEAD_PATH = pathOf(HEAD)
// Pescoço grosso que liga a nuca ao cernelha, por baixo da juba de fogo.
const NECK = 'M262 124C278 116 298 118 312 128C318 144 312 162 298 170C282 176 262 170 252 160C248 146 252 132 262 124Z'
// Pelo do pescoço descendo da nuca para o peito.
const NECK_FUR = furStrokes(246, 114, 320, 178, 4.5, (x, y) => 40 + (y - 120) * 0.6 - (x - 280) * 0.2, 1133)
const EAR = 'M244 88C243 74 248 60 258 47C267 60 274 74 277 93C266 88 254 86 244 88Z'
const EAR_INNER = 'M250 86C251 74 254 64 258 56C264 66 268 78 270 89C262 86 256 85 250 86Z'
// Entalhes de briga na borda da orelha de gato velho, e a orelha rasgada a partir de 50%.
const EAR_NICKS = 'M266 70l3 -1l-1 3Z M271 80l3 .4l-2 2Z'
const EAR_TORN = 'M244 88C243 74 248 60 258 47C262 53 266 59 268 64L262 68L270 72C272 78 275 85 277 93C266 88 254 86 244 88Z'
const EAR_FURNISH = 'M252 84q2 -8 5 -14M256 85q2 -7 6 -12M261 86q1 -6 5 -10M248 82q1 -6 3 -10'
// Pincel de pelo na ponta da orelha.
const EAR_TUFT = 'M258 48q-3 -8 -1 -14M258 48q1 -9 5 -13M258 48q-5 -6 -6 -11'
const FAR_EAR = 'M222 92C220 79 223 66 230 55C238 65 243 77 245 89C237 87 229 88 222 92Z'
const FAR_EAR_INNER = 'M227 89C227 79 229 70 231 63C236 71 239 79 240 87C235 86 231 87 227 89Z'
const EYE_SHAPE = 'M211 109C214 103 223 100 231 104C232 109 228 114 222 115C216 115 213 113 211 109Z'
const BROW = 'M206 101C213 93 226 91 236 96C228 96 218 98 210 105Z'
const LID = 'M210.6 108.6C214 102 223 99.6 231.6 104L231.6 103C223 98.6 214 101 210.6 107.6Z'
const NOSE = 'M189.6 118.6C191.6 116.6 196 116.8 197 119.4C197 122.6 194 124.8 191.8 124.6C189.8 123.6 189.2 120.8 189.6 118.6Z'
const NOSTRIL = 'M190.6 121.4q1.6 .2 2.6 1.8'
const BRIDGE = 'M196 116Q203 106 214 98'
const MUZZLE = 'M194 126C199 123 208 124 213 129C215 135 210 141 203 141C197 141 194 135 194 126Z'
// Fileiras de pontos das raízes dos bigodes no focinho.
const FOLLICLES = [[199, 128], [203, 127.4], [207, 128.6], [200, 131.6], [204.2, 131.2], [208.4, 132.4], [201.2, 135.2], [205.4, 135], [209.6, 136]]
const WHISKERS = ['M202 131C186 124 170 122 154 124', 'M203 133C186 132 168 134 152 140', 'M204 135C190 140 176 148 162 158', 'M206 130C194 120 182 114 168 112', 'M208 134C220 140 234 142 248 140']
// Os bigodes que o fogo do próprio kasha e as faíscas do golpe vão queimando, um a um até 50% (depois, todos
// chamuscados): o toco com a ponta enrolada.
const WHISKER_STUBS = [
  'M202 131C196 128 190 127 185 127q-2 .4 -1.4 2',
  'M203 133C196 132.6 189 133.4 183 135q-1.6 1 -.4 2.2',
  'M204 135C198 137 193 140 188 143.4q-1 1.6 .6 2',
  'M206 130C201 126 196 123.4 191 121.6q-2 -.2 -1.4 1.8',
  'M208 134C213 136.6 218 138 223 138.4q1.6 .6 .8 2',
]
const BROW_WHISKERS = 'M214 100C210 90 206 82 198 74M218 98C216 88 214 80 210 72'
const CHEEK_WHISKERS = 'M244 132C250 128 258 128 266 130M246 136C252 134 260 136 266 138'
const MOUTH_REST = 'M197 138Q203 142 211 141Q220 140 230 144'
const FANG_REST = 'M203.4 140.2L205 147.2L206.8 140.6Z'
// Bocarra do rugido: a mandíbula baixa, os caninos de cima compridos, os de baixo, a língua áspera e os fios de baba.
const ROAR = 'M196 137Q206 135 222 140Q230 151 224 166Q211 171 201 161Q195 151 196 137Z'
const ROAR_JAW = 'M199 160Q209 174 226 168Q236 162 240 150L232 147Q228 160 216 164Q206 165 199 160Z'
const ROAR_TONGUE = 'M201 156Q210 151 221 156Q217 165 208 166Q202 163 201 156Z'
const ROAR_FANGS = 'M201.6 138.6L203.8 151L206.6 139.2Z M214 140.2L215.6 148L217.6 140.8Z M205.4 163L207.2 155L209.2 163.6Z M216 163.6L217.4 157.6L219 164Z'
const ROAR_TEETH = 'M207 139.4l.8 2.4l.8 -2.2M209.4 139.6l.8 2.2l.8 -2M211.8 139.8l.7 2l.8 -1.8'
const SALIVA = 'M204 150q1 6 3 11M214 147q0 7 -1 13'
// Chiado do golpe: lábios repuxados, dentes cerrados e o focinho franzido.
const HISS = 'M196 137Q206 136 222 140Q220 147 208 148Q199 147 196 137Z'
const HISS_TEETH = 'M198 138.6Q208 138 220 140.6M201 138.4v3M204.6 138.2v3.6M208.6 138.4v3.6M212.6 138.8v3.4M216.4 139.4v3'
const SNARL = 'M196 112q5 -2 10 1M195 116q5 -2 9 1M199 108q4 -2 8 0'
const OUCH_EYE = 'M210 108Q220 113 232 104'
// Gato velho: os pelos brancos que salpicam o focinho e o queixo do gato preto.
const GRIZZLE = 'M197 127l-2.4 -.6M199.6 129.4l-2.2 .4M196.6 132l-2 1M201 136l-1.6 1.6M205 139l-.4 2.2M209 140l.6 2M199 124.6l-1.6 -1.4M212 143l1.4 1.6'
// Textura em pedrinhas do couro do nariz.
const NOSE_GRAIN = 'M191.4 119.6h.1M193 119h.1M194.6 119.6h.1M192.2 121h.1M193.8 120.8h.1M195.2 121.2h.1M193 122.4h.1'
// Bolso de Henry: a dobra de pele na borda de fora da base da orelha do gato.
const HENRY = 'M271.4 82.6C274 83 276 85.6 276.2 88.6C273.6 88 272 85.6 271.4 82.6Z'
// Cicatriz antiga atravessando o focinho, de briga de gatos.
const OLD_SCAR = 'M202 104L214 124'
const HEAD_FUR = furStrokes(186, 78, 288, 166, 4, (x, y) => (y > 140 ? 70 : angleOf([200, 124], [x, y]) * 0.6), 1131)
const HEAD_LOCKS = locks(226, 92, 284, 156, 7, (x, y) => angleOf([210, 120], [x, y]), 1135)
// Bochechas peludas que se abrem para trás e a juba curta da nuca.
const CHEEK = fringe([curveOf(HEAD, 2), curveOf(HEAD, 3)], 16, 9, 1, 1, 1136)
const NAPE = fringe([curveOf(HEAD, 4)], 8, 7, 1, -1, 1137)
const CHIN_TUFT = 'M206 151q-2 5 1 9M210 152q0 5 3 8M214 153q2 4 5 6'
const RIM_HEAD = rim([curveOf(HEAD, 4), curveOf(HEAD, 5)])
// O sulco do nariz ao lábio (filtro), a almofada dos bigodes estufada, a borda escura do lábio de baixo e a do queixo.
const PHILTRUM = 'M193.4 124.4q.2 2.4 1.6 4.4'
const WHISKER_PAD = 'M196 127C199 124.6 206 124.6 210 128'
const LOWER_LIP = 'M199 140.6Q205 143.6 212 142.6'
const JAW_LINE = 'M200 146C208 152 222 152 234 146'
// A borda escura da pálpebra em volta do olho e a dobra do canal lacrimal no canto da frente.
const EYE_RIM = 'M210.6 109.2C213.6 115 222 116.4 228.6 113.4'
const TEAR_DUCT = 'M211 109l-1.6 1.4l1.4 .4'
// Dentro da orelha: a sombra do canal e as dobras da cartilagem na base; na orelha de trás, os pelos que a forram.
const EAR_CANAL = 'M262 88C259 82 260 77 263 74C265 78 266 84 266 89Z'
const EAR_FOLDS = 'M255 87q3 -4 7 -5M258 88q2 -3 6 -3'
const FAR_FURNISH = 'M229 87q1 -7 3 -12M233 87q1 -6 4 -10M237 87q0 -5 2 -8'
// Calças: o pelo comprido atrás da coxa do gato velho, caindo em mechas.
const BRITCHES = fringe([[[466, 214], [465, 228], [461, 240], [453, 252]]], 8, 9, 1, 1, 1192)
// Onde as línguas de fogo do dorso de trás se apagam, uma a cada tanto de vida, sobe um fio de fumaça.
const DOUSE_FROM = 7

// Língua de fogo de base na origem, subindo e virando a ponta; o miolo mais quente por dentro.
const FLAME = 'M0 0C-7 -1 -10 -8 -8 -16C-6 -22 -2 -24 -1 -30C0 -26 2 -24 4 -28C5 -32 3 -36 1 -40C7 -34 11 -24 9 -15C8 -7 6 -1 0 0Z'
const FLAME_MID = 'M0 -1C-5 -2 -7 -7 -5 -13C-4 -17 -1 -19 0 -24C3 -20 6 -15 6 -10C6 -5 4 -1 0 -1Z'
const FLAME_CORE = 'M0 -1.4C-2.6 -2 -3.6 -5 -2.6 -8.6C-2 -10.6 0 -12 0 -14.6C1.6 -12 3 -9.6 2.6 -6.6C2.4 -3.8 1.6 -1.6 0 -1.4Z'
// Juba de fogo: línguas plantadas na linha do cernelha e do dorso (as maiores nos ombros), deitadas para trás; e as
// da nuca, atrás da cabeça.
type Spot = { at: Pt; size: number; lean: number }
const MANE: Spot[] = [
  ...[0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map((t, i) => ({ at: at(torso(0), t), size: [1.15, 1.4, 1.5, 1.35, 1.15, 0.95, 0.85][i], lean: 22 + noise(1200 + i) * 16 })),
  ...[0.15, 0.35, 0.55, 0.75].map((t, i) => ({ at: at(torso(1), t), size: [0.75, 0.62, 0.55, 0.7][i], lean: 28 + noise(1210 + i) * 14 })),
  { at: [268, 136], size: 1, lean: 14 },
  { at: [282, 132], size: 1.25, lean: 18 },
]
// Fogo da raiz da cauda e o da garupa, que sobe com ela.
const RUMP_FIRE: Spot[] = [{ at: [452, 158], size: 0.8, lean: 36 }, { at: [462, 166], size: 0.6, lean: 44 }]

/**
 * Cauda: espinha cúbica (base, da garupa até a ponta) que ondula em volta dela, presa na raiz e cada vez mais solta
 * para a ponta, grossa e de pelo eriçado em tufos dos dois lados. Devolve o contorno, os tufos, a luz do dorso dela e
 * a posição da ponta, onde arde a tocha.
 */
type Tail = { body: string; tufts: string; sheen: string; tip: Pt; scorch: Pt }
function tailOf(base: Pt[], wave: number, phase: number): Tail {
  const half = (t: number) => 8 - 2.6 * t + 1.6 * Math.sin(Math.PI * t)
  const sway = (t: number) => wave * 12 * t * Math.sin(2 * Math.PI * (1.1 * t - phase))
  const p = (t: number, side: number): Pt => {
    const [x, y] = at(base, t)
    const { nx, ny } = frame(base, t)
    const d = sway(t) + side * half(t)
    return [x + nx * d, y + ny * d]
  }
  const ts = samples(28)
  const line = (list: number[], side: number, move = 'M') => list.map((t, i) => `${i ? 'L' : move}${pt(p(t, side))}`).join('')
  // A ponta fecha num arco redondo.
  const tipArc = `A${num(half(1))} ${num(half(1))} 0 0 1 `
  const tufts = samples(22).slice(1, -1).flatMap((t, i) => [-1, 1].map((side) => {
    const root = p(t, side * 0.8)
    const out = p(t + 0.03, side * (1.5 + noise(1300 + i * 2 + side) * 0.5))
    const back = p(t - 0.012, side * 0.8)
    return `M${pt(back)}Q${pt(p(t, side * 1.3))} ${pt(out)}Q${pt(p(t + 0.01, side))} ${pt(root)}Z`
  })).join('')
  return {
    body: `${line(ts, -1)}${tipArc}${pt(p(1, 1))}${line([...ts].reverse().slice(1), 1, 'L')}Z`,
    tufts,
    sheen: line(ts.slice(1, -2), -0.5),
    tip: p(1, 0),
    scorch: p(0.62, 0),
  }
}
// Erguida em gancho sobre a garupa, chicoteando; caída (exausto, a 25%); estirada no chão (derrota).
const TAIL_UP: Pt[] = [[458, 168], [520, 156], [548, 78], [500, 58]]
const TAIL_DROOP: Pt[] = [[458, 168], [500, 186], [522, 240], [506, 278]]
const TAIL_DEAD: Pt[] = [[458, 168], [504, 214], [556, 246], [618, 248]]
const TAIL_TIME = 2.2
const LASH = AMPLITUDE.slice(0, 3).map((wave) => samples(16).map((u) => tailOf(TAIL_UP, wave, u)))
const DROOP = tailOf(TAIL_DROOP, 0, 0)
const LIMP = tailOf(TAIL_DEAD, 0, 0)

// Marcas das contas do juzu, que o monge açoita no golpe, queimadas no pelo em fileiras: no flanco (a partir de 75%),
// na espádua (50%) e na anca (25%).
const BEAD_ROWS = [
  [[338, 184], [348, 194], [356, 205], [362, 217], [366, 229]],
  [[288, 166], [298, 172], [308, 179], [318, 187]],
  [[420, 170], [428, 182], [434, 195], [438, 208]],
]
// Pelo chamuscado até a pele, sem pelo (a partir de 50%), e os talhos com sangue (25%).
const SINGED = 'M316 196C324 190 338 192 340 202C342 212 330 216 322 212C314 208 312 202 316 196Z M430 210C436 204 446 206 448 214C448 222 438 224 432 220C428 218 428 214 430 210Z'
const GASHES = 'M370 186l-10 22M376 190l-9 20M382 194l-7 16'
const DRIP_FROM: Pt[] = [[360, 208], [367, 210], [375, 210]]
// Ossos que saltam sob a pele do gato magro (a partir de 50%): a crista da omoplata e a ponta do quadril.
const SCAPULA = 'M292 206Q298 216 300 232'
const HIP = 'M422 206Q430 198 442 200'
// Pelo embolado em nós na anca do gato velho.
const MATS = 'M440 226q4 4 2 9q-3 -3 -2 -9Z M452 214q4 3 3 8q-3 -2 -3 -8Z M430 238q4 2 4 7q-3 -2 -4 -7Z'
// Costela marcada a cada respiração do gato velho exausto (25%).
const HEAVE = 'M330 200C344 194 364 196 374 204C362 208 344 208 330 200Z'

// Sombra do gato dentro da nuvem da isca, reduzida e erguida até ela.
const OMEN = 'matrix(0.45 0 0 0.45 394 -29)'
// Sombra da lua (alta, à esquerda) deitada para a frente e a direita no chão; as pernas em traços grossos.
const MOON_SHADOW = 'matrix(1 0 -0.6 -0.16 180 348)'
const SHADOW_LEGS = 'M300 200L300 298M316 200L312 298M432 200L446 298M450 200L456 298'
// Faíscas que o golpe arranca do fogo: deslocamento final e raio.
const SPARKS = [[-34, -30, 1.6], [-14, -46, 1.2], [20, -40, 1.4], [38, -18, 1], [-40, -6, 1.2], [6, -58, 1], [28, -52, 0.8], [-24, -50, 0.9]]
// Brasas que sobem das chamas enquanto ele anda (x, y de onde saem).
const EMBERS = [[300, 136], [324, 130], [350, 132], [380, 138], [410, 140], [440, 150], [276, 126], [290, 120]]
// Tufos de pelo queimado que voam no golpe: deslocamento final e giro.
const TUFTS = [[-40, -36, 120], [-12, -54, -80], [26, -44, 160], [44, -20, -140], [-30, -8, 60], [8, -64, 200]]
// Fogo da patada: três riscos em arco, com a brasa que cada garra solta.
const SLASH = ['M214 226Q236 252 236 286', 'M226 222Q248 248 248 282', 'M238 220Q258 244 260 276']
// Fumaça que sobe de onde ardia o fogo, na derrota.
const SMOLDER = [[300, 140, 14], [330, 134, 16], [360, 138, 14], [392, 142, 12], [424, 148, 12], [276, 128, 12], [500, 90, 12]]
// Kesa: o manto de retalhos que o monge joga sobre o kasha caído, o shichijō-e de sete colunas (jō). Cada coluna tem
// dois retalhos longos e um curto, alternando o lado do curto como os canteiros de um arrozal; em volta, a barra (en);
// nos cantos, os quadrados dos quatro reis guardiões (shitennō); e o anel (kan) com o cordão que o prende no ombro.
// Jogado sobre ele, é pano mole: apoia no ombro e no quadril, cede entre os dois e despenca dos lados; as pontas caem mais
// que o meio e as dobras saem dos apoios, entortando as costuras. (u, v) vai da ponta de cima à esquerda (lado da
// cabeça) à de baixo à direita.
const bump = (u: number, at: number, width: number) => Math.exp(-(((u - at) / width) ** 2))
function kesaAt(u: number, v: number): Pt {
  const side = Math.abs(2 * u - 1)
  const top = 130 - 15 * bump(u, 0.3, 0.16) - 9 * bump(u, 0.72, 0.14) + 14 * side * side
  const hem = 197 + 11 * side ** 3 + 3 * Math.sin(u * Math.PI * 7 + 1) + 1.6 * Math.sin(u * Math.PI * 13)
  const sway = 3 * Math.sin(u * Math.PI * 7 + 1) + 1.8 * Math.sin(u * Math.PI * 13 + 0.5)
  const fall = v ** 1.5
  // Em cima ele deita no dorso e aparece em escorço (v cresce devagar); depois do vinco, cai pelo lado.
  return [240 + u * 136 + 26 * (u - 0.5) * fall + sway * fall, top + v ** 1.4 * (hem - top)]
}
// Um retalho do pano, com as bordas acompanhando o caimento.
function kesaPiece(u0: number, u1: number, v0: number, v1: number) {
  const run = (f: (t: number) => Pt) => samples(5).slice(1).map((t) => `L${pt(f(t))}`).join('')
  const sides = [
    run((t) => kesaAt(u0 + (u1 - u0) * t, v0)),
    run((t) => kesaAt(u1, v0 + (v1 - v0) * t)),
    run((t) => kesaAt(u1 - (u1 - u0) * t, v1)),
    run((t) => kesaAt(u0, v1 - (v1 - v0) * t)),
  ]
  return `M${pt(kesaAt(u0, v0))}${sides.join('')}Z`
}
const KESA = kesaPiece(0, 1, 0, 1)
const KESA_COL = 0.9 / 7
const KESA_PATCHES = Array.from({ length: 7 }, (_, c) => {
  const u0 = 0.05 + c * KESA_COL + 0.008
  const cuts = c % 2 ? [0.1, 0.26, 0.58, 0.9] : [0.1, 0.42, 0.74, 0.9]
  return cuts.slice(1).map((v1, k) => ({ d: kesaPiece(u0, u0 + KESA_COL - 0.016, cuts[k] + 0.01, v1 - 0.01), tone: Math.floor(noise(c * 3 + k + 1100) * 4) }))
}).flat()
const KESA_TONES = ['#8A5C24', '#74491C', '#9A6C30', '#80562A']
const KESA_STITCH = kesaPiece(0.025, 0.975, 0.05, 0.95)
const KESA_CORNERS = [[0.018, 0.068], [0.932, 0.982]].flatMap(([u0, u1]) => [[0.03, 0.13], [0.87, 0.97]].map(([v0, v1]) => kesaPiece(u0, u1, v0, v1))).join('')
// As dobras: cunhas de sombra que nascem estreitas no apoio e se abrem até a barra, e a luz nas cristas entre elas.
const kesaWedge = (u: number, v0: number, width: number) => {
  const down = (sign: number) => samples(5).map((t) => kesaAt(u + sign * width * t, v0 + (1 - v0) * t))
  return `M${[...down(-1), ...down(1).reverse()].map(pt).join('L')}Z`
}
const KESA_FOLDS = [[0.13, 0.25], [0.24, 0.12], [0.42, 0.2], [0.55, 0.3], [0.66, 0.14], [0.85, 0.22]].map(([u, v0]) => kesaWedge(u, v0, 0.03)).join('')
const KESA_CRESTS = [[0.19, 0.2], [0.33, 0.08], [0.49, 0.25], [0.77, 0.12], [0.92, 0.3]].map(([u, v0]) => kesaWedge(u, v0, 0.012)).join('')
// O vinco onde o pano dobra na quina do dorso: luz em cima dele e sombra logo abaixo.
const kesaLine = (v: number) => samples(20).map((u, i) => `${i ? 'L' : 'M'}${pt(kesaAt(u, v))}`).join('')
const KESA_CREASE = [kesaLine(0.2), kesaLine(0.235)]
const KESA_LIGHT = kesaLine(0.015)
// Nas pontas que tocam o chão, a barra vira e mostra o forro liso do avesso.
const KESA_LINING = [0.03, 0.96].map((u) => {
  const [x, y] = kesaAt(u, 1)
  return `M${num(x - 5)} ${num(y - 1)}Q${num(x)} ${num(y + 4)} ${num(x + 5)} ${num(y - 1)}Q${num(x)} ${num(y + 1.4)} ${num(x - 5)} ${num(y - 1)}Z`
}).join('')
const KESA_RING_AT = kesaAt(0.16, 0.16)

// A chuva chia no fogo do dorso: o vapor sobe de onde as gotas batem nas chamas.
const STEAM = [[292, 118], [318, 112], [346, 116], [372, 122], [402, 128], [430, 136], [276, 120]]
// Fumaça escura que o fogo solta, deitada para trás pelo vento da tempestade.
const FUME = [
  'M296 112C306 98 326 94 336 82C346 72 368 74 380 64',
  'M352 118C366 106 384 104 396 94C406 86 424 88 436 80',
  'M414 132C426 122 442 122 452 112C460 104 474 104 482 96',
]
// Pelo encharcado em pontas grudadas no dorso, onde o fogo fraco já não seca (a partir de 50%), com o brilho da água.
const WET_SPIKES = Array.from({ length: 18 }, (_, i) => {
  const [x, y] = at(i < 10 ? torso(0) : torso(1), ((i % 10) + 0.5) / (i < 10 ? 10 : 8))
  const tip = 5 + noise(1400 + i) * 4
  return `M${num(x - 3)} ${num(y + 2)}L${num(x + 2)} ${num(y - tip)}L${num(x + 3.4)} ${num(y + 2)}Z`
}).join('')
const WET_SHEEN = 'M286 158C300 150 318 148 334 152M352 152C372 150 394 152 412 158M300 196C312 190 326 190 338 194'
// Gotas da chuva pingando do pelo da barriga e do peito: mais gotas quanto mais fraco o fogo.
const WET = [[318, 246], [388, 244], [288, 238], [446, 238], [352, 250], [420, 240], [276, 224], [334, 248]]
// Cinza que se solta do pelo queimado e cai (a partir de 50%).
const ASH = [[300, 170], [330, 186], [360, 176], [392, 190], [424, 182], [316, 206], [372, 212], [440, 204]]
// Bigodes queimados pelo próprio fogo: curtos e encaracolados na ponta (a partir de 50%).
const SINGED_WHISKERS = 'M202 131C192 127 184 126 178 127q-3 1 -2 3q2 1 3 -1M203 133C192 133 182 135 174 138q-2 2 0 3q2 0 2 -2M204 135C196 139 188 144 182 150q-1 3 1 3q2 -1 1 -3M206 130C198 123 190 119 182 117q-3 0 -2 2q2 1 3 -1M208 134C218 138 228 140 238 139q2 1 1 3q-2 0 -1 -2'
// Pontas de pelo que pegaram fogo e ficaram em brasa ao longo do dorso e do flanco (a partir de 75%).
const CINDERS = [[294, 150], [312, 146], [336, 144], [366, 146], [394, 150], [420, 154], [446, 164], [306, 172], [404, 176]]
// Respingos da chuva batendo no dorso: a coroa de cada gota.
const SPLASH = [[300, 142], [338, 137], [376, 141], [414, 148], [446, 162]]
// Reflexo do fogo da juba no chão molhado, esticado para baixo em faixas.
const REFLECT = [[300, 4, 12], [324, 5, 16], [350, 5, 18], [378, 4, 14], [406, 4, 12], [432, 3, 10]]
// Terceira pálpebra (membrana nictitante) que cobre o canto do olho do gato doente ou exausto (a partir de 25%).
const HAW = 'M229.6 104.6C226 106 225 110 227.6 113.4C230 112 232 108 231.4 104.8Z'
// Boca entreaberta do gato ofegante e a língua dele.
// Flehmen: a careta de gato que fareja de boca entreaberta e lábio de cima arreganhado, puxando o cheiro do morto
// para o céu da boca; o focinho franze e os incisivos aparecem.
const FLEHMEN = 'M197 138Q205 140.6 212 140.6L211 143.4Q204 144.6 198 141Z'
const FLEHMEN_LIP = 'M196.6 137.4Q204 135.6 212.4 139'
const FLEHMEN_TEETH = 'M199.4 138.2l.5 1.6M201.4 138.2l.5 1.7M203.4 138.4l.5 1.7M205.4 138.6l.5 1.6'
const FLEHMEN_WRINKLES = 'M197 128q4 -2 8 0M198 131q3 -1.6 6 0'
// O clarão do raio do rugido (que cai no caixão, atrás e acima dele) estende a sombra do kasha no chão para a frente.
const BOLT_SHADOW = 'matrix(1 0 1 0.25 -300 225)'
const PANT = 'M197 138Q204 144 212 143Q206 148 199 145Z'
const PANT_TONGUE = 'M199 143Q203 147 208 146Q204 150 200 148Z'
// Ponta da língua que lambe o focinho de vez em quando.
const LICK = 'M199 139.4C197 140 195 142 196 144C198 145 201 143 202 140.6Z'
// Brasas que o rugido arranca da juba de uma vez: deslocamento final de cada uma.
const ROAR_EMBERS = [[-30, -40], [-10, -56], [14, -50], [36, -38], [52, -20], [-44, -20], [24, -62], [-24, -60]]
// Gotas de chuva presas na ponta dos bigodes.
const WHISKER_DROPS = [[154, 124], [152, 140], [162, 158], [168, 112]]
// Perdigotos do chiado.
const SPIT = [[192, 140], [188, 136], [190, 144]]
// Pelo queimado em carvão ao longo do dorso, onde ardia a juba (derrota).
const CHAR = rim([torso(0), slice(torso(1), 0, 0.8)])
// Chão queimado sob as patas quando ele para, cansado (25%): as manchas de onde o fogo das patas encostou.
const SCORCH = [[300, 300, 16], [328, 302, 12], [444, 300, 16], [466, 302, 12]]
// Fumaça que o golpe tira do fogo, onde as contas batem.
const PUFFS = [[344, 190, 8], [360, 184, 10], [352, 206, 7]]
// O kasha vem com o vento da tempestade: no rugido, um redemoinho de fogo sobe do dorso para a nuvem, onde está o
// caixão; voltas da espiral (centro, raio, altura) de baixo para cima, abrindo e indo para a direita.
const WHIRL = Array.from({ length: 6 }, (_, i) => {
  const x = 350 + i * 22
  const y = 120 - i * 22
  const r = 14 + i * 5
  return `M${x - r} ${y}C${x - r} ${y - 9} ${x + r} ${y - 9} ${x + r} ${y}C${x + r} ${y + 6} ${x - r * 0.4} ${y + 7} ${x - r * 0.7} ${y + 2}`
})
// Rajadas do vento que ele traz, passando pela frente do corpo enquanto está forte.
const GUSTS = ['M180 180C230 172 280 176 330 168C350 165 362 158 360 150', 'M200 236C250 230 300 234 350 228', 'M420 200C460 194 500 198 540 190C556 187 566 180 562 172']
// Riscos que as garras abrem na terra molhada no bote, com a brasa que fica no fundo de cada um.
const SCRAPE = 'M-4 0l-16 5M2 1l-17 6M8 2l-16 6'

/**
 * Passeio de quadrúpede: anda WALK px para a esquerda, para, vira, volta e vira de novo. Passada de gato (trás,
 * frente, trás, frente do outro lado); cada pé fica no chão DUTY do passo e recua na mesma velocidade em que o corpo
 * avança, por isso fica plantado.
 */
const STEP = 1.05
const WALK_TIME = STEP * 3
const STAND = 2.6
const TURN = 0.45
const WALK = 100
const HALF = WALK_TIME + STAND + TURN
const PERIOD = HALF * 2
const RAMP = 0.5
const DUTY = 0.65
const FRAMES = 260
const LEG_PHASE = [0.25, 0, 0.75, 0.5]
const ramp = (w: number) => {
  const r = Math.max(0, Math.min(1, w / RAMP, (WALK_TIME - w) / RAMP))
  return r * r * (3 - 2 * r)
}
const travelled = (w: number) => {
  let sum = 0
  for (let u = 0; u < w; u += 0.01) sum += ramp(u) * 0.01
  return sum
}
const FULL = travelled(WALK_TIME)
const STRIDE = (WALK / FULL) * STEP * DUTY

type Gait = { x: number; down: number; face: number; legs: number[][]; toes: number[]; dust: number[]; feet: number[] }
// Parado e exausto (25%), segura no ar a pata da frente queimada, sem apoiar.
const SORE_LEGS = [[-4, -38, -46], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
const RESTING = LEGS.map(() => 0)
// Derrotado, deitado de lado: patas da frente esticadas para a frente, as de trás para trás, dedos meio fechados.
const DEAD_LEGS = [[84, -22, 14], [-74, 12, -12], [74, -18, 12], [-66, 10, -10]]
const DEAD_CURL = 0.5
const TOE_BEND = -24
// A pata descola pelo calcanhar e pousa pela ponta (PEEL e LAND graus, girando sobre a base dos dedos, BALL).
const BALL: Pt = [-12, 10]
const PEEL = 34
const LAND = 18
const onToes = (tilt: number) => add(BALL, polar(Math.hypot(BALL[0], BALL[1]), angleOf(BALL, [0, 0]) - tilt))

function legAngles(leg: Leg, forward: number, lift: number, toe: number, down: number) {
  const [root, mid, end] = leg.joints
  const [a, b] = boneLengths(leg)
  const foot: Pt = [end[0] - forward, end[1] - lift - down]
  const knee = ik(root, foot, a, b, leg.bend)
  const hip = angleOf(root, knee) - angleOf(root, mid)
  const shin = angleOf(knee, foot) - angleOf(mid, end)
  return [hip, shin - hip, toe - shin]
}

/**
 * Quadro do passeio no instante t. Parado, ele se agacha e balança a garupa, como o gato antes do bote. limp (a
 * partir de 50%): a pata de trás deste lado, a das contas na anca, mal sai do chão e o corpo se ergue quando ela pisa.
 */
function gaitAt(t: number, limp: boolean): Gait {
  const back = t >= HALF
  const w = back ? t - HALF : t
  const face = back ? -1 : 1
  const home = back ? -WALK : 0
  if (w >= WALK_TIME) {
    const u = Math.min(1, (w - WALK_TIME) / STAND)
    const crouch = Math.sin(Math.PI * Math.max(0, Math.min(1, (u - 0.1) / 0.7)))
    const turning = Math.max(0, (w - WALK_TIME - STAND) / TURN)
    const hop = Math.sin(Math.PI * Math.min(1, turning))
    return {
      x: home - face * WALK,
      // No agachado as pernas dobram (o corpo desce) e a garupa rebola de um lado para o outro.
      down: 6 * crouch - 10 * hop,
      face: turning < 0.5 ? face : -face,
      legs: LEGS.map((leg) => legAngles(leg, 0, 0, 0, 6 * crouch + (leg === HIND ? 2 * crouch * Math.sin(u * 6 * Math.PI) : 0))),
      toes: LEGS.map((_, k) => hop * 0.6 + (limp && k === 1 ? 0.5 : 0)),
      dust: RESTING,
      feet: RESTING,
    }
  }
  const r = ramp(w)
  const phase = (w / STEP) % 1
  const hurt = (phase + LEG_PHASE[1]) % 1
  const down = (r * 1.6 * (1 + Math.cos(4 * Math.PI * phase))) / 2 - (limp && hurt < DUTY ? 2.6 * r * Math.sin((Math.PI * hurt) / DUTY) : 0)
  const steps = LEGS.map((leg, k) => {
    const p = (phase + LEG_PHASE[k]) % 1
    const lame = limp && k === 1
    const roll = (lame ? 0.3 : 1) * r
    if (p < DUTY) {
      const forward = r * STRIDE * (0.5 - p / DUTY)
      const settle = Math.max(0, 1 - p / 0.15)
      const push = Math.max(0, (p - DUTY + 0.3) / 0.3)
      const tilt = roll * (LAND * settle * settle + PEEL * push * push)
      const [dx, dy] = onToes(tilt)
      return { angles: legAngles(leg, forward - dx, -dy, -tilt, down), curl: lame ? 0.5 : tilt / TOE_BEND, dust: r * settle * (lame ? 0.4 : 1), foot: forward }
    }
    const q = (p - DUTY) / (1 - DUTY)
    const swing = Math.sin(Math.PI * q)
    const lift = (lame ? 0.45 : 1) * r * swing
    const ease = (1 - Math.cos(Math.PI * q)) / 2
    const tilt = roll * (PEEL + (LAND - PEEL) * ease)
    const [dx, dy] = onToes(tilt)
    return {
      angles: legAngles(leg, r * STRIDE * (-0.5 + ease) - dx, (k % 2 ? 10 : 14) * lift - dy, (k % 2 ? -16 : -34) * lift - tilt, down),
      curl: lame ? 0.5 + 0.5 * swing : (tilt / TOE_BEND) * (1 - swing) + r * swing,
      dust: 0,
      foot: 0,
    }
  })
  return {
    x: home - (face * WALK * travelled(w)) / FULL,
    down,
    face,
    legs: steps.map((x) => x.angles),
    toes: steps.map((x) => x.curl),
    dust: steps.map((x) => x.dust),
    feet: steps.map((x) => x.foot),
  }
}

// Trilhas do SMIL para o passeio normal e para o manco.
function motionOf(limp: boolean) {
  const gait = Array.from({ length: FRAMES + 1 }, (_, i) => gaitAt((i * PERIOD) / FRAMES, limp))
  const track = (f: (g: Gait) => string) => gait.map(f).join(';')
  return {
    move: track((g) => `${num(g.x)} ${num(g.down)}`),
    ground: track((g) => `0 ${num(-g.down)}`),
    shrink: track((g) => num(Math.min(1, 1 + g.down / 25))),
    facing: track((g) => `${num(g.face)} 1`),
    legs: LEGS.map((leg, k) => leg.joints.map((joint, j) => track((g) => `${num(g.legs[k][j])} ${pt(joint)}`))),
    masses: LEGS.map((leg, k) => ({
      skew: track((g) => num(stretchOf(leg, g.legs[k][0]).skew)),
      scale: track((g) => `1 ${num(stretchOf(leg, g.legs[k][0]).scale)}`),
    })),
    toes: LEGS.map((leg, k) => leg.paw.toes.map((toe) => track((g) => `${num(g.toes[k] * TOE_BEND * toe.bend)} ${pt(toe.knuckle)}`))),
    dust: LEGS.map((_, k) => ({ move: track((g) => `${num(-g.feet[k])} 0`), fade: track((g) => num(g.dust[k])) })),
  }
}
const MOTION = [motionOf(false), motionOf(true)]

// Marcas que se acumulam no corpo a cada ponto de vida perdido, na ordem em que aparecem (as primeiras no flanco, que
// o monge alcança primeiro): o anel de uma conta do juzu queimada no pelo, a mancha chamuscada até a pele, o tufo
// arrancado com o pelo de baixo à mostra, a letra do mantra da luz queimada no couro, o vergão do cajado de argolas do
// monge, a brasa que ficou presa no pelo e ainda arde, a fenda no couro por onde vaza o fogo do inferno de dentro
// dele em vez de sangue e, já fraco, o corte que sangra de verdade.
type MarkKind = 'bead' | 'singe' | 'plucked' | 'letter' | 'staff' | 'ember' | 'rift' | 'cut'
const MARKS: { kind: MarkKind; at: Pt; turn: number }[] = [
  { kind: 'bead', at: [330, 176], turn: 0 },
  { kind: 'staff', at: [384, 160], turn: 24 },
  { kind: 'rift', at: [344, 214], turn: -20 },
  { kind: 'singe', at: [300, 214], turn: -10 },
  { kind: 'letter', at: [410, 196], turn: 8 },
  { kind: 'plucked', at: [356, 154], turn: 30 },
  { kind: 'bead', at: [446, 186], turn: 0 },
  { kind: 'ember', at: [282, 182], turn: 0 },
  { kind: 'staff', at: [326, 228], turn: -30 },
  { kind: 'singe', at: [398, 222], turn: 20 },
  { kind: 'letter', at: [296, 160], turn: -12 },
  { kind: 'plucked', at: [430, 160], turn: -20 },
  { kind: 'ember', at: [372, 236], turn: 0 },
  { kind: 'bead', at: [272, 200], turn: 0 },
  { kind: 'singe', at: [458, 204], turn: 40 },
  { kind: 'cut', at: [312, 194], turn: 30 },
  { kind: 'rift', at: [420, 176], turn: 40 },
  { kind: 'cut', at: [386, 230], turn: -10 },
  { kind: 'plucked', at: [292, 226], turn: -40 },
  { kind: 'rift', at: [452, 222], turn: 10 },
  { kind: 'bead', at: [402, 150], turn: 0 },
  { kind: 'cut', at: [360, 188], turn: 50 },
  { kind: 'ember', at: [440, 200], turn: 0 },
  { kind: 'staff', at: [300, 176], turn: -50 },
  { kind: 'cut', at: [418, 214], turn: -20 },
  { kind: 'singe', at: [354, 238], turn: 0 },
]
// O mantra da luz (Kōmyō shingon) que o monge recita no segundo tipo de golpe: as sílabas chegam voando e se queimam
// no flanco.
const SUTRA = [...'唵阿謨伽']
const SUTRA_AT: Pt[] = [[340, 188], [356, 180], [348, 204], [364, 198]]
// O carro de fogo (火車) do inferno que dá nome ao kasha, o que leva os pecadores ao Jigoku: no rugido a roda em chamas
// aparece girando atrás dele. Centro e raio, os doze raios e as línguas de fogo que saem do aro.
const WHEEL: Pt = [380, 92]
const WHEEL_R = 62
const SPOKES = Array.from({ length: 12 }, (_, k) => {
  const [x, y] = add(WHEEL, polar(WHEEL_R - 4, k * 30))
  const [hx, hy] = add(WHEEL, polar(12, k * 30))
  return `M${num(hx)} ${num(hy)}L${num(x)} ${num(y)}`
})
// A roda se desfaz com o kasha: o aro racha (a partir de 75%) e dois raios caem, com menos fogo no aro (50%).
const RIM_CRACK = `M${pt(add(WHEEL, polar(WHEEL_R - 6, 200)))}L${pt(add(WHEEL, polar(WHEEL_R + 3, 206)))}L${pt(add(WHEEL, polar(WHEEL_R - 2, 211)))}L${pt(add(WHEEL, polar(WHEEL_R + 4, 216)))}`
const LOST_SPOKES = [3, 8]
const RIM_FIRE: Spot[] = Array.from({ length: 16 }, (_, k) => ({ at: add(WHEEL, polar(WHEEL_R + 2, k * 22.5)), size: 0.7 + noise(k + 5100) * 0.4, lean: k * 22.5 + 90 }))
// Pregos de ferro do aro e as cunhas do cubo.
const RIM_NAILS = Array.from({ length: 24 }, (_, k) => add(WHEEL, polar(WHEEL_R - 1.6, k * 15 + 7.5)))
// Rastros do bote: o corpo deixa cópias em fogo para trás.
const TRAIL = [[24, 0.35], [46, 0.2], [66, 0.1]]
// Raízes azuis do fogo do inferno na base da juba, por baixo das línguas amarelas.
const ROOTS: Pt[] = [[292, 142], [316, 136], [342, 136], [368, 140], [394, 142], [420, 146], [444, 156]]
// Pelos brancos de gato velho espalhados no peito e na papada.
const FROST = furStrokes(256, 160, 300, 236, 7, () => 100, 1190)
// O rugido por dentro: as cristas do céu da boca, as papilas da língua viradas para trás, os incisivos de baixo e a
// gengiva acima dos caninos.
const PALATE = 'M204 141q6 1 12 3M203 144q7 1 13 4M203 147q6 2 11 5'
const PAPILLAE = Array.from({ length: 14 }, (_, k) => [203 + (k % 7) * 2.4, 157 + Math.floor(k / 7) * 3 + (k % 2) * 0.8])
const LOWER_INCISORS = 'M208.6 162.6l.6 -1.8l.6 1.8M210.4 162.8l.6 -1.8l.6 1.8M212.2 163l.6 -1.8l.6 1.8'
const GUM = 'M200.6 138.4Q204 140.4 207.4 139.4M213.4 140Q216 141.4 218.6 141'
// Canino de cima quebrado na luta (a partir de 25%): a ponta some e fica o toco lascado.
const FANG_BROKEN = 'M201.6 138.6L202.8 145L204.4 144L206.6 139.2Z'
// O tufo da cauda eriçada no susto (o rabo de escovão do gato), contornando a cauda por fora.
const PUFF_WIDTH = 9
// As mesmas marcas na cara, menores, que vão chegando junto com as do corpo: a conta queimada na testa, o risco do
// cajado na bochecha, a sobrancelha chamuscada, a brasa presa na papada e a letra do mantra no queixo.
const FACE_MARKS: { kind: MarkKind; at: Pt; turn: number }[] = [
  { kind: 'bead', at: [246, 102], turn: 0 },
  { kind: 'staff', at: [250, 124], turn: 32 },
  { kind: 'singe', at: [238, 94], turn: 10 },
  { kind: 'ember', at: [262, 138], turn: 0 },
  { kind: 'letter', at: [270, 120], turn: -8 },
  { kind: 'rift', at: [228, 128], turn: 20 },
  { kind: 'cut', at: [256, 112], turn: -30 },
]
// Gola de pelo comprido do gato velho caindo da garganta.
const RUFF = fringe([[[300, 168], [284, 176], [266, 174], [252, 162]]], 9, 8, -1, 0, 1191)
// Ar tremido de calor subindo da juba, em fios ondulados.
const HAZE = [300, 334, 368, 402, 436].map((x, i) => `M${x} ${128 - i * 2}c-4 -6 4 -10 0 -16c-4 -6 4 -10 0 -16`)
// Coroas d'água que o bote levanta ao bater as patas no chão encharcado.
const LANDING = [[-14, -10], [-8, -16], [-2, -18], [4, -16], [10, -12], [16, -6], [-18, -4]]
// Ao sair da isca, o pelo preto do gato velho queimando e voando em flocos enquanto o kasha cresce.
const SHED = [[-60, -40, 120], [-30, -70, -80], [10, -80, 200], [44, -60, -140], [70, -30, 90], [-80, -10, -60], [30, -20, 160], [-20, -30, 40]]
// Derrotado, a roda do carro de fogo jaz quebrada no chão, deitada: o aro partido em perspectiva, os raios lascados
// e o cubo tombado, fumegando.
const BROKEN_RIM = 'M156 296A46 9 0 0 1 238 290M246 296A46 9 0 0 1 220 304'
const BROKEN_SPOKES = 'M200 296L170 292M200 296L186 288M200 296L214 288M200 296L232 293M200 296L178 301M200 296L222 302'
const SPLINTERED = 'M170 292l-3 -2l1 3M232 293l3 -1l-1 3M186 288l-1 -3l2 1'
// As almas de fogo (onibi) que deixam o kasha vencido e somem no alto.
const DEPART = [[300, 150], [360, 140], [420, 160]]
// Mordidas novas na borda da orelha boa, uma a cada tanto de vida perdida.
const EAR_BITES = ['M249 72l3 1l-3 2Z', 'M274 84l-3 .6l2.4 2Z', 'M252 62l3 .6l-2.6 1.8Z', 'M246 80l3 .4l-2.8 2Z']
// Marcas nas pernas de perto, ao longo da canela (fração entre o joelho e o pé): chamuscado, conta e tufo arrancado.
const LEG_MARKS: { kind: MarkKind; t: number; turn: number }[] = [
  { kind: 'singe', t: 0.35, turn: 70 },
  { kind: 'rift', t: 0.5, turn: 80 },
  { kind: 'bead', t: 0.62, turn: 0 },
  { kind: 'plucked', t: 0.18, turn: 80 },
  { kind: 'cut', t: 0.78, turn: 60 },
]
// Onde o golpe pega, trocando a cada ponto de vida: o flanco, a espádua, a anca e o dorso.
const HIT_SPOTS: Pt[] = [[0, 0], [-50, -22], [70, 8], [28, -28]]
// Gotas de chuva varridas para longe da boca pelo rugido.
const ROAR_SPRAY = [[-40, -20], [-48, 0], [-42, 18], [-30, 30], [-24, -34], [-56, -10], [-52, 12], [-36, 40]]
// O fio do juzu arrebenta no golpe do kasha ferido (a partir de 50%) e as contas se espalham caindo.
const SCATTER = [[-30, 60], [-12, 74], [6, 70], [22, 64], [38, 52], [-44, 46], [14, 80]]
// O sangue que pinga dele forma uma poça embaixo, maior a cada ponto perdido.
const POOL: Pt = [352, 302]
// O carro de fogo que aparece na nuvem da isca, no clarão dos relâmpagos, como nos rolos do inferno: a caixa de
// madeira com o telhado de beiral curvo (karahafu) do carro de boi da corte, a cortina de bambu (sudare) da frente, os
// dois varais (nagae) apontando para o caixão lá embaixo e a roda grande, tudo em chamas. Posição e escala na cena.
const CART_AT = 'translate(530 30) scale(.8)'
const CART_BOX = 'M8 14H52V44H8Z'
const CART_ROOF = 'M2 14Q4 6 14 4Q30 -4 46 4Q56 6 58 14Q50 10 46 12Q30 4 14 12Q10 10 2 14Z'
const CART_BLIND = Array.from({ length: 9 }, (_, k) => `M10 ${18 + k * 2.8}H26`).join('')
const CART_SHAFTS = 'M8 40L-36 54M8 44L-34 58'
const CART_RIM = Array.from({ length: 8 }, (_, k) => `M${pt(add([40, 44], polar(3, k * 45)))}L${pt(add([40, 44], polar(15, k * 45)))}`).join('')
const CART_FIRE: Spot[] = [[4, 14], [16, 4], [30, 0], [44, 4], [56, 14], [52, 30], [8, 30], [40, 60], [26, 46]].map(([x, y], i) => ({ at: [x, y], size: 0.5 + noise(5200 + i) * 0.3, lean: (x - 30) * 0.8 }))
// Ao sair da isca, o vulto do gato velho cresce em contorno de fogo até o tamanho do kasha.
const GHOSTS = [0.3, 0.55, 0.8]
// Derrotado, a cinza do fogo apagado espalhada no chão em volta do corpo.
const ASH_RING = Array.from({ length: 18 }, (_, k) => [num(260 + noise(k + 5300) * 240), num(296 + noise(k + 5320) * 10)])
// O bote empurra as patas de trás contra o chão encharcado e espirra lama para trás.
const KICK = [[16, -10], [26, -16], [34, -8], [22, -20], [40, -14]]
// O fogo do aro deixa rastros em arco enquanto a roda gira.
const WHEEL_TRAILS = [0, 90, 180, 270].map((a) => `M${pt(add(WHEEL, polar(WHEEL_R + 6, a)))}A${WHEEL_R + 6} ${WHEEL_R + 6} 0 0 0 ${pt(add(WHEEL, polar(WHEEL_R + 6, a - 50)))}`).join('')
// Tufo de pelo comprido no cotovelo da pata da frente e no jarrete da de trás, caindo para trás.
const ELBOW_TUFT = 'M312 232q6 2 9 7M311 236q5 3 7 8M313 229q5 0 9 3'
const HOCK_TUFT = 'M468 242q5 3 6 9M466 246q4 3 5 8M469 238q4 1 7 5'
// No chão encharcado em volta das patas, o calor dele levanta vapor.
const GROUND_STEAM = [[300, 296], [340, 300], [420, 298], [452, 300]]
// A bochecha molhada, de pelo grudado em pontas (a partir de 75%).
const WET_CHEEK = 'M262 152l-2 6l4 -4l1 7l3 -6l2 6l2 -7l3 4l-1 -7'
// Ao chegar, o fogo dele risca um anel no chão em volta das patas.
const ARRIVAL_RING = Array.from({ length: 12 }, (_, k) => [num(370 + Math.cos((k / 12) * 2 * Math.PI) * 120), num(298 + Math.sin((k / 12) * 2 * Math.PI) * 14)])
// Da nuvem da isca caem fagulhas sobre o cortejo, antes de o kasha descer.
const OMEN_SPARKS = [[480, 70], [512, 84], [546, 66], [580, 90], [612, 74], [640, 96]]
// O fundo da garganta no rugido, com a úvula, e a língua enrolada no chiado.
const THROAT = 'M214 146C219 147 222 152 220 157C216 158 212 154 212 150Z'
const UVULA = 'M216.6 147.6q.8 2.4 -.2 3.6q-1 -1.4 .2 -3.6Z'
const HISS_TONGUE = 'M202 142Q208 140 214 143Q209 145.6 203 144.6Z'
// Rugas da testa franzida de raiva entre os olhos (com força) e a sombra da cabeça sobre o pescoço.
const FURROW = 'M218 96q3 -3 2 -7M223 95q2 -3 1 -6'
const CHIN_SHADOW = 'M214 150C226 158 246 162 262 160'
// O kasha ainda forte tem o pelo encharcado mais escuro e brilhante no alto, onde a chuva bate.
const SOAK = 'M262 152C276 140 330 132 380 138C420 142 452 152 466 170'
// Ao passar para a faixa seguinte o fogo dá um último clarão e se encolhe, soltando fumaça em volta do dorso.
const FALTER = [[290, 130], [330, 124], [370, 128], [410, 134], [446, 150], [270, 140]]
// O pelo de baixo cinza que aparece em volta da pele chamuscada.
const UNDERCOAT = 'M313 195C322 187 340 189 343 201C345 214 331 219 320 215C311 211 309 202 313 195Z M427 209C434 201 448 203 451 213C451 224 438 227 430 222C425 219 425 213 427 209Z'

// Grupo com transformação animada por SMIL (passeio ou cauda) ou parada no valor dado; o espelhamento troca de lado de
// uma vez (discrete), sem afinar o corpo até virar papel.
function Track({ type, value, values, dur = PERIOD, discrete, children }: { type: 'translate' | 'scale' | 'rotate' | 'skewX'; value: string; values?: string; dur?: number; discrete?: boolean; children: ReactNode }) {
  return (
    <g transform={`${type}(${value})`}>
      {values && <animateTransform attributeName="transform" type={type} values={values} dur={`${dur}s`} repeatCount="indefinite" calcMode={discrete ? 'discrete' : undefined} />}
      {children}
    </g>
  )
}

// Caminho que troca de forma pelos quadros do SMIL (a cauda chicoteando) ou fica no primeiro.
function Morph({ d, frames, dur, ...rest }: { d: string; frames?: string; dur: number; fill?: string; stroke?: string; strokeWidth?: number; strokeDasharray?: string; opacity?: number; strokeLinecap?: 'round' }) {
  return (
    <path d={d} {...rest}>
      {frames && <animate attributeName="d" values={frames} dur={`${dur}s`} repeatCount="indefinite" />}
    </path>
  )
}

/**
 * Uma língua de fogo plantada em at, deitada lean graus e do tamanho size; o tremular (kasha-flame) e o encolher de
 * cada faixa (--fire, kasha-fire) são CSS, por escala e giro, para não repintar no meio do corpo articulado.
 */
function Flame({ spot: { at: [x, y], size, lean }, i }: { spot: Spot; i: number }) {
  const def = useDef()
  return (
    <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(lean)}) scale(${num(size)})`}>
      <g className="kasha-fire">
        <g className="kasha-flame" style={{ '--i': i } as CSSProperties}>
          <ellipse cy="-3" rx="4.4" ry="3" fill="#3A7AF0" opacity={0.35} />
          <path d={FLAME} fill={def.url('kasha-flame')} />
          <path d={FLAME_MID} fill={def.url('kasha-flame-mid')} />
          <path d={FLAME_CORE} fill="#FFF4CC" opacity={0.9} />
          <circle className="kasha-tip-spark" cy="-44" r="0.9" fill="#FFE0A0" />
        </g>
      </g>
    </g>
  )
}

// true por ms milissegundos quando on liga, para a transformação tocar uma vez.
function useTurnOn(on: boolean, ms: number) {
  const [was, setWas] = useState(on)
  const [fresh, setFresh] = useState(false)
  if (was !== on) {
    setWas(on)
    setFresh(on)
  }
  useEffect(() => {
    if (!fresh) return
    const timer = setTimeout(() => setFresh(false), ms)
    return () => clearTimeout(timer)
  }, [fresh, ms])
  return fresh
}

// Pegada que arde no chão e esfria, achatada pela perspectiva: almofada e quatro dedos.
function Print({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 299) scale(1 .3)`}>
      <ellipse cx="0" cy="0" rx="4.6" ry="4" />
      {[-5.4, -2, 2, 5.4].map((dx, i) => <ellipse key={i} cx={dx} cy={i === 0 || i === 3 ? -5 : -7} rx="1.6" ry="2" />)}
    </g>
  )
}

// Desenho de cada marca em volta da origem (posta no lugar e girada por MARKS).
const MARK_ART: Record<MarkKind, ReactNode> = {
  bead: (
    <g>
      <circle r="3.6" fill="#140C06" opacity={0.75} />
      <circle r="3.6" fill="none" stroke={BEAD} strokeWidth={0.9} opacity={0.6} />
      <circle r="1" fill={SKIN} opacity={0.8} />
      <path d="M-3.6 0h-4M3.6 0h4" stroke="#1A1008" strokeWidth={0.6} opacity={0.6} />
    </g>
  ),
  singe: (
    <g>
      <path d="M-7 0C-6 -5 2 -7 7 -3C9 1 5 6 -1 6C-5 6 -8 3 -7 0Z" fill="#5A5A60" opacity={0.7} />
      <path d="M-5 0C-4 -3 2 -5 5 -2C6 1 3 4 -1 4C-4 4 -6 2 -5 0Z" fill={SKIN} opacity={0.85} />
      <path d="M-7 0C-6 -5 2 -7 7 -3C9 1 5 6 -1 6C-5 6 -8 3 -7 0Z" fill="none" stroke="#0E0A08" strokeWidth={1.2} strokeDasharray="1 1.2" />
      <path d="M-2 -1q2 -1 4 1" fill="none" stroke="#C88A7A" strokeWidth={0.4} />
    </g>
  ),
  plucked: (
    <g>
      <ellipse rx="6" ry="3.4" fill="#4E4A4C" opacity={0.8} />
      <path d="M-4 -1l.6 -1M-2 1l.4 -1.2M0 -1.6l.6 -1M2 .6l.6 -1.2M4 -.6l.4 -1M-1 2l.4 -1" stroke="#6A6466" strokeWidth={0.5} strokeLinecap="round" />
      <path d="M6 -2c3 -2 6 -1 8 -3M6 0c3 0 6 2 9 1" fill="none" stroke="#2A2421" strokeWidth={0.7} strokeLinecap="round" />
    </g>
  ),
  letter: (
    <g>
      <text y="4" fontSize="11" textAnchor="middle" fontFamily="serif" fill="#1A0C06" stroke="#2A1408" strokeWidth={1.4} opacity={0.75}>唵</text>
      <text className="kasha-coal" y="4" fontSize="11" textAnchor="middle" fontFamily="serif" fill="none" stroke={GLOW} strokeWidth={0.4}>唵</text>
    </g>
  ),
  staff: (
    <g fill="none" strokeLinecap="round">
      <path d="M-11 -1.6Q0 -3 11 1.6" stroke="#140C08" strokeWidth={3.4} opacity={0.55} />
      <path d="M-10 -2.6Q0 -4 10 0.4" stroke="#A86A5A" strokeWidth={0.7} opacity={0.7} />
      <path d="M-8 0l-1 2.4M-4 -.6l-.8 2.6M0 -.6l-.4 2.6M4 0l0 2.6M8 1l.6 2.4" stroke="#140C08" strokeWidth={0.5} opacity={0.7} />
    </g>
  ),
  rift: (
    <g>
      <path d="M-8 1L-4 -1L-1 1L2 -2L5 0L8 -1" fill="none" stroke="#140804" strokeWidth={2.4} strokeLinejoin="round" />
      <path className="kasha-coal" d="M-8 1L-4 -1L-1 1L2 -2L5 0L8 -1" fill="none" stroke={GLOW} strokeWidth={0.9} strokeLinejoin="round" />
      <path d="M-1 1l-1 3M5 0l1 2.6" fill="none" stroke={GLOW} strokeWidth={0.4} opacity={0.6} />
      <path className="kasha-drip" d="M2 -1q1.2 2.6 0 3.8q-1.2 -1.2 0 -3.8Z" fill="#FFB040" />
    </g>
  ),
  cut: (
    <g>
      <path d="M-7 -1Q0 -3 7 1" fill="none" stroke="#3A0A08" strokeWidth={2} strokeLinecap="round" />
      <path d="M-6 -1.4Q0 -3.2 6 0.4" fill="none" stroke="#C25A48" strokeWidth={0.5} strokeLinecap="round" />
      <path className="kasha-drip" d="M1 -1q1.2 2.6 0 3.8q-1.2 -1.2 0 -3.8Z" fill={BLOOD} />
    </g>
  ),
  ember: (
    <g>
      <circle r="2.6" fill="#0A0606" />
      <circle className="kasha-coal" r="1.4" fill={GLOW} />
      <path d="M-2 -3q1 -3 -1 -6M1 -3q2 -3 1 -7" fill="none" stroke="#8A8690" strokeWidth={0.5} opacity={0.5} />
    </g>
  ),
}

/**
 * A roda do carro de fogo, de madeira e ferro, que aparece girando atrás do kasha quando ele ruge: o aro duplo cravado
 * de pregos, os doze raios, o cubo com as cunhas e as línguas de fogo que saem do aro para fora.
 */
function Wheel({ s }: { s: number }) {
  const def = useDef()
  const [cx, cy] = WHEEL
  const spokes = SPOKES.filter((_, k) => s < 2 || !LOST_SPOKES.includes(k)).join('')
  return (
    <g className="kasha-wheel">
      <circle cx={cx} cy={cy} r={WHEEL_R + 14} fill={def.url('kasha-ground-glow')} />
      <path d={WHEEL_TRAILS} fill="none" stroke="#FFB050" strokeWidth={2} strokeLinecap="round" opacity={0.5} filter={def.url('kasha-glow')} />
      <g className="kasha-spin">
        {RIM_FIRE.filter((_, i) => i % 4 < 4 - s).map((spot, i) => <Flame key={i} spot={spot} i={i + 40} />)}
        <circle cx={cx} cy={cy} r={WHEEL_R} fill="none" stroke="#2A1408" strokeWidth={8} />
        <circle cx={cx} cy={cy} r={WHEEL_R} fill="none" stroke="#FF8A30" strokeWidth={2} strokeDasharray="10 6" opacity={0.7} />
        <circle cx={cx} cy={cy} r={WHEEL_R - 5} fill="none" stroke="#1A0C06" strokeWidth={1.6} />
        {RIM_NAILS.map(([x, y], i) => <circle key={i} cx={num(x)} cy={num(y)} r="1" fill="#5A4A3A" />)}
        <path d={spokes} stroke="#2A1408" strokeWidth={3.4} strokeLinecap="round" />
        <path d={spokes} stroke="#FFB050" strokeWidth={0.6} opacity={0.6} />
        {s >= 2 && LOST_SPOKES.map((k) => {
          const [x, y] = add(WHEEL, polar(14, k * 30))
          return <path key={k} d={`M${num(x)} ${num(y)}l${num(polar(6, k * 30)[0])} ${num(polar(6, k * 30)[1])}`} stroke="#2A1408" strokeWidth={3.4} strokeLinecap="round" />
        })}
        {s >= 1 && <path d={RIM_CRACK} fill="none" stroke="#FFD890" strokeWidth={1.2} strokeLinejoin="round" />}
        <circle cx={cx} cy={cy} r="12" fill="#2A1408" stroke="#FF8A30" strokeWidth={1} />
        <circle cx={cx} cy={cy} r="5" fill="#140804" stroke="#5A4A3A" strokeWidth={1.2} />
        {[0, 90, 180, 270].map((a) => {
          const [x, y] = add(WHEEL, polar(8.6, a + 45))
          return <rect key={a} x={num(x - 1.4)} y={num(y - 1.4)} width="2.8" height="2.8" fill="#5A4A3A" transform={`rotate(${a + 45} ${num(x)} ${num(y)})`} />
        })}
      </g>
    </g>
  )
}

/**
 * Kasha (火車) da batalha, alternativa ao dragão com o mesmo contrato, no cortejo fúnebre do templo (Nobeokuri): o gato
 * preto velho que virou o demônio que rouba o morto do caixão (lenda em lore.ts). Quatro pernas compridas,
 * articuladas como as de gato, coxa e espádua que inclinam e esticam presas ao corpo, patas em luva com quatro dedos em
 * lobos e garras em gancho, num passeio de gato com os pés plantados (SMIL, calculado aqui): cada pisada deixa uma
 * pegada em brasa. Uma juba de fogo sai do cernelha e do dorso, a cauda chicoteia com a tocha na ponta e as patas
 * soltam chamas a cada passo; os olhos amarelos de pupila em fenda piscam, as orelhas de briga estremecem e as brasas
 * sobem do dorso. No golpe, o "katsu!" do monge chega numa onda, as contas do juzu estalam no flanco, o fogo se
 * deita, voam faíscas e pelo queimado, e o gato chia de orelhas baixas. No ataque, alternado: o rugido que inflama a
 * juba e arranca o caixão para o alto, ou o bote com a patada de garras de fogo. A cada faixa o fogo encolhe e o pelo
 * desbota: marcas das contas no flanco e orelha rasgada (≤75%), pelo chamuscado até a pele, garra quebrada e a pata
 * de trás mancando (≤50%), talhos sangrando, costelas arfando, olho pesado, cauda caída e para onde estava (≤25%);
 * derrotado, o fogo vira fumaça, ele tomba de lado com as patas esticadas e o kesa do monge desce sobre ele. Acima de
 * LURE da vida é a isca: só o gato velho sobre o caixão (no cenário); ao sair dela ele salta em chamas e vira o
 * kasha. censored: o caixão aberto no ar não mostra o braço do morto.
 */
export function Kasha({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  const reveal = useTurnOn(!lure, 2600)
  // Os golpes e os ataques se alternam pelo id: o katsu ou o mantra, o rugido ou o bote.
  const kind = event ? `${event.kind} ${event.id % 2 === 0 ? (event.kind === 'attack' ? 'pounce' : 'sutra') : ''}` : undefined
  const hurt = lure ? 0 : (max - hp) / max
  const scars = Math.round(hurt * MARKS.length)
  const faceScars = Math.round(hurt * FACE_MARKS.length)
  const legScars = Math.round(hurt * LEG_MARKS.length)
  const doused = Math.round(hurt * 4)
  const burnt = Math.round(hurt * 2 * WHISKERS.length)
  const strike = HIT_SPOTS[hp % HIT_SPOTS.length]
  const fur = FUR[s]
  const far = shade(fur, 0.62)
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s`, '--fire': FIRE[s] } as CSSProperties
  // Cansado, para onde o relógio do passeio o deixou (e virado para onde estava).
  const svg = useRef<SVGSVGElement>(null)
  const stopped = useRef<Gait | null>(null)
  const walking = s < 3 && !STILL
  if (s < 3) stopped.current = null
  else if (stopped.current === null) {
    const g = gaitAt(STILL ? 0 : (svg.current?.getCurrentTime() ?? 0) % PERIOD, true)
    stopped.current = { ...g, down: 0, face: g.face < 0 ? -1 : 1, legs: SORE_LEGS, toes: RESTING }
  }
  const still = stopped.current ?? gaitAt(0, false)
  const m = MOTION[s >= 2 ? 1 : 0]
  const legs = s === 4 ? DEAD_LEGS : still.legs
  const curl = s === 4 ? DEAD_CURL : 0
  const face = (children: ReactNode) => <Track type="scale" value={`${still.face} 1`} values={walking ? m.facing : undefined} discrete>{children}</Track>

  // Cauda: chicoteia enquanto há fôlego (mais devagar a cada faixa); caída ou estirada, uma pose parada.
  const lash = s < 3 && !STILL ? LASH[s] : null
  const tail = s < 3 ? LASH[s][0] : s === 3 ? DROOP : LIMP
  const tailDur = (TAIL_TIME * CYCLE[s]) / CYCLE[0]
  const film = (f: (x: Tail) => string) => lash?.map(f).join(';')

  const leg = (spec: Leg, k: number, isFar: boolean) => {
    const coat = isFar ? far : fur
    const id = def.id(`kasha-${spec === FRONT ? 'front' : 'hind'}`)
    const joint = (j: number, children: ReactNode) => (
      <Track type="rotate" value={`${num(legs[k][j])} ${pt(spec.joints[j])}`} values={walking ? m.legs[k][j] : undefined}>{children}</Track>
    )
    const toePaths = (toe: Toe, i: number) => (
      <>
        <path d={toe.lobe} fill={coat} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.55} />
        <path d={toe.lobe} fill={def.url('kasha-limb')} />
        <path d={toe.shine} fill="none" stroke={MOON} strokeWidth={0.6} strokeLinecap="round" opacity={isFar ? 0.12 : 0.3} />
        <path d={toe.pad} fill={PAD} />
        {i > 0 && i < 4 && (
          <>
            <path d={toe.crease} fill="none" stroke={EDGE} strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
            <path d={toe.tuft} fill={coat} stroke={EDGE} strokeWidth={0.3} strokeOpacity={0.5} />
          </>
        )}
        <g className="kasha-claw" style={{ '--i': i, transformOrigin: `${toe.hook[0]}px ${toe.hook[1]}px` } as CSSProperties}>
          <path d={s >= 2 && !isFar && k === 0 && i === 1 ? toe.stub : toe.claw} fill="#E8DCC4" stroke="#6E604C" strokeWidth={0.4} />
          {/* A garra enegrecida de fuligem na raiz e, no kasha ferido, o sangue de quem ela rasgou. */}
          <path d={toe.stub} fill="#2A2018" opacity={0.6} />
          {s >= 2 && !isFar && <path d={toe.claw} fill={BLOOD} opacity={0.4} />}
        </g>
      </>
    )
    const digit = (toe: Toe, i: number) => (
      <Track key={i} type="rotate" value={`${num(curl * TOE_BEND * toe.bend)} ${pt(toe.knuckle)}`} values={walking ? m.toes[k][i] : undefined}>
        {toePaths(toe, i)}
      </Track>
    )
    // Na patada, a espádua estica até onde o giro dela (rotate do kasha-swipe) leva o cotovelo, somado à pose atual.
    const base = stretchOf(spec, legs[k][0])
    const swing = (turn: number) => {
      const { skew, scale } = stretchOf(spec, legs[k][0] + turn)
      const f = scale / base.scale
      const k1 = (Math.tan((skew * Math.PI) / 180) * scale - Math.tan((base.skew * Math.PI) / 180) * base.scale) / base.scale
      return { skew: `${num((Math.atan(k1 / f) * 180) / Math.PI)}deg`, scale: num(f) }
    }
    const reach = swing(40)
    const recoil = swing(-12)
    const y0 = spec.mass.hinge
    return (
      <g clipPath={`url(#${id}-cut)`}>
        <g className={k === 0 ? 'kasha-swipe' : undefined}>
          {joint(0, joint(1, (
            <>
              <path d={spec.lowerFeather.band} fill={coat} />
              <path d={spec.lowerFeather.wisps} fill="none" stroke={coat} strokeWidth={0.7} strokeLinecap="round" />
              <path d={spec.lower} fill={coat} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
              <g clipPath={`url(#${id}-lower)`}>
                <path d={spec.lowerFur.dark} fill="none" stroke={EDGE} strokeWidth={0.4} opacity={0.4} />
                <path d={spec.lowerFur.light} fill="none" stroke={MOON} strokeWidth={0.4} opacity={isFar ? 0.08 : 0.18} />
                <path d={spec.lowerStripes} fill={EDGE} opacity={isFar ? 0.25 : 0.35} />
                {!isFar && LEG_MARKS.slice(0, legScars).map(({ kind: mark, t: u, turn }, i) => {
                  const [x, y] = at([spec.joints[1], spec.joints[1], spec.joints[2], spec.joints[2]], u)
                  return <g key={i} transform={`translate(${num(x)} ${num(y)}) rotate(${turn}) scale(.55)`}>{MARK_ART[mark]}</g>
                })}
              </g>
              <path d={spec.lower} fill={def.url('kasha-limb')} />
              {!isFar && <path d={spec.lower} fill={def.url('kasha-underglow')} />}
              <path d={spec.tendon} fill="none" stroke={isFar ? EDGE : MOON} strokeWidth={0.6} strokeLinecap="round" opacity={0.35} />
              <path d={spec.elbow} fill="none" stroke={coat} strokeWidth={1} strokeLinecap="round" />
              <path d={spec === FRONT ? ELBOW_TUFT : HOCK_TUFT} fill="none" stroke={coat} strokeWidth={0.9} strokeLinecap="round" />
              {!isFar && <path d={spec === FRONT ? ELBOW_TUFT : HOCK_TUFT} fill="none" stroke={MOON} strokeWidth={0.3} strokeLinecap="round" opacity={0.25} transform="translate(-0.4 -0.4)" />}
              {joint(2, (
                <>
                  {/* Fogo que sai do calcanhar a cada passo, deitado para trás. */}
                  {s < 4 && <Flame spot={{ at: spec.paw.heel, size: isFar ? 0.42 : 0.5, lean: 52 }} i={k + 20} />}
                  {/* Apagado, o calcanhar só fumega. */}
                  {s === 4 && <path className="kasha-smolder" d={`M${pt(spec.paw.heel)}q-3 -5 1 -9q3 -4 -1 -8`} fill="none" stroke="#6A6670" strokeWidth={1.2} strokeLinecap="round" style={{ '--i': k } as CSSProperties} />}
                  {spec.paw.toes.map(digit)}
                  <path d={spec.paw.palm} fill={coat} />
                  <path d={spec.paw.palm} fill={def.url('kasha-limb')} />
                  <path d={spec.paw.edge} fill="none" stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
                  <path d={spec.paw.sole} fill="none" stroke={PAD} strokeWidth={0.9} strokeLinecap="round" opacity={0.9} />
                  {/* De tanto pisar em brasa, a almofada racha e enegrece (a partir de 50%). */}
                  {s >= 2 && <path d={spec.paw.sole} fill="none" stroke="#0A0606" strokeWidth={0.5} strokeDasharray="1.2 1.6" />}
                  {spec.paw.dew && toePaths(spec.paw.dew, 4)}
                  {spec.paw.carpal && <path d={spec.paw.carpal} fill={PAD} stroke={EDGE} strokeWidth={0.4} />}
                  {spec.paw.feelers && <path d={spec.paw.feelers} fill="none" stroke="#C8C2BC" strokeWidth={0.3} strokeLinecap="round" opacity={isFar ? 0.25 : 0.6} />}
                  <path d={spec.paw.tufts} fill="none" stroke={MOON} strokeWidth={0.5} strokeLinecap="round" opacity={0.25} />
                  <path d={spec.paw.cuff.band} fill={coat} />
                  <path d={spec.paw.cuff.wisps} fill="none" stroke={coat} strokeWidth={0.6} strokeLinecap="round" />
                  {/* Brasa da última pisada ainda grudada na sola. */}
                  {!isFar && s < 4 && <path className="kasha-coal" d={spec.paw.sole} fill="none" stroke={GLOW} strokeWidth={0.8} strokeLinecap="round" />}
                </>
              ))}
            </>
          )))}
        </g>
        {/* Coxa ou espádua por cima do cotovelo ou jarrete, com a barra de pelo sobre a junta. */}
        <g transform={RAISED}>
          <g className={k === 0 ? 'kasha-swipe-mass' : undefined} style={{ '--hinge': `${num(y0)}px`, '--reach-skew': reach.skew, '--reach-scale': reach.scale, '--recoil-skew': recoil.skew, '--recoil-scale': recoil.scale } as CSSProperties}>
            <g transform={`translate(0 ${num(y0)})`}>
              <Track type="skewX" value={num(base.skew)} values={walking ? m.masses[k].skew : undefined}>
                <Track type="scale" value={`1 ${num(base.scale)}`} values={walking ? m.masses[k].scale : undefined}>
                  <g transform={`translate(0 ${num(-y0)})`}>
                    <path d={spec.mass.path} fill={coat} />
                    <g clipPath={`url(#${id}-mass)`}>
                      <path d={spec.mass.stripes} fill={EDGE} opacity={isFar ? 0.25 : 0.3} />
                      <path d={spec.mass.path} fill={def.url('kasha-limb')} />
                      <path d={spec.mass.path} fill={def.url('kasha-mass')} />
                      <path d={spec.mass.path} fill={def.url('kasha-muscle')} />
                      {!isFar && <path d={spec.mass.path} fill={def.url('kasha-underglow')} />}
                      {!isFar && s >= 2 && (
                        <g fill="none" strokeLinecap="round">
                          <path d={spec === FRONT ? SCAPULA : HIP} stroke={EDGE} strokeWidth={2.4} opacity={0.4} transform="translate(1 1)" />
                          <path d={spec === FRONT ? SCAPULA : HIP} stroke={MOON} strokeWidth={0.9} opacity={0.3} />
                        </g>
                      )}
                      {!isFar && spec === HIND && <path d={MATS} fill={coat} stroke={EDGE} strokeWidth={0.4} />}
                      {/* Contas queimadas na anca (a partir de 25%). */}
                      {!isFar && spec === HIND && s >= 3 && BEAD_ROWS[2].map(([x, y], i) => <circle key={i} cx={x} cy={y + 30} r="3" fill="none" stroke={BEAD} strokeWidth={1} opacity={0.5} />)}
                    </g>
                    <path d={spec.mass.crease} fill="none" stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.6} />
                    <path d={spec.mass.hem.band} fill={coat} />
                    <path d={spec.mass.hem.wisps} fill="none" stroke={coat} strokeWidth={0.6} strokeLinecap="round" />
                  </g>
                </Track>
              </Track>
            </g>
          </g>
        </g>
      </g>
    )
  }

  // Olho de gato de perfil: a córnea saltada sobre a íris amarela, a pupila em fenda (que se abre no escuro do golpe),
  // as fibras e o brilho da lua; pesado a 25%, fechado num risco na derrota.
  const eye = (
    <>
      <path d={EYE_SHAPE} fill={s === 4 ? fur : '#140C08'} />
      {s < 4 && (
        <>
          <path d={EYE_SHAPE} fill={def.url('kasha-iris')} transform="translate(0.4 0.2) scale(.97)" style={{ transformOrigin: '221px 108px' }} />
          <path d="M215 108.4l4 .4M216 111.4l3.6 -1M227 106l-3.4 1.6M228 110l-3.4 -.6M221.6 103.2l.6 3.2M221.6 114.2l.4 -3" fill="none" stroke="#8A5A10" strokeWidth={0.35} opacity={0.6} />
          <path d={EYE_SHAPE} fill="none" stroke="#5A3208" strokeWidth={0.6} opacity={0.5} transform="translate(0.4 0.2) scale(.95)" style={{ transformOrigin: '221px 108px' }} />
          <ellipse className="kasha-pupil" cx="221.8" cy="108.6" rx="1.2" ry="4.6" fill="#050302" />
          <path d="M212.8 107.6C216 103.6 223 102 229.6 104.6" fill="none" stroke="#FFF4C8" strokeWidth={0.6} opacity={0.5} />
          <circle cx="225.6" cy="105.6" r="1" fill="#FFFFFF" opacity={0.9} />
          <ellipse cx="221.8" cy="108.6" rx="9" ry="6" fill={EYE[s]} opacity={0.18} filter={def.url('kasha-glow')} />
          {s >= 2 && <path d="M211.6 110l2.6 -.4M230.4 107l-2 .8" stroke="#B02A1A" strokeWidth={0.4} />}
          {/* O olho velho embaça de branco-azulado quando ele se apaga. */}
          {s === 3 && <path d={EYE_SHAPE} fill="#A8B8C8" opacity={0.3} />}
          {/* No ataque o fundo do olho reflete o fogo, como o olho de gato no escuro. */}
          <path className="kasha-shine" d={EYE_SHAPE} fill="#FFE070" filter={def.url('kasha-glow')} />
          {/* O relâmpago acende um ponto branco no olho. */}
          <circle className="kasha-lightning" cx="226.4" cy="105.2" r="1.6" fill="#F4F2FF" />
        </>
      )}
      {s < 3 && <path className="kasha-lid" d={LID} fill={fur} />}
      {s >= 3 && <path d="M230.6 112.6q2.4 4 1.4 9.4" fill="none" stroke="#3A2418" strokeWidth={1.2} strokeLinecap="round" opacity={0.6} />}
      {s >= 3 && s < 4 && <path d={HAW} fill="#D8C8C0" stroke="#8A6A60" strokeWidth={0.3} opacity={0.85} />}
      {s === 3 && <path d="M210.6 108.8C214 104.6 223 102.6 231.6 106L231.6 103C223 98.6 214 101 210.6 107.6Z" fill={fur} />}
      {s === 3 && <path d="M210.8 108.8C215 105 223 103.4 231.4 106" fill="none" stroke={EDGE} strokeWidth={1} strokeLinecap="round" />}
      {s === 4 && <path d="M210.6 110Q221 113 231.6 106" fill="none" stroke={EDGE} strokeWidth={1.4} strokeLinecap="round" />}
      <path d={EYE_SHAPE} fill="none" stroke={EDGE} strokeWidth={0.8} />
      <path d={EYE_RIM} fill="none" stroke="#0A0606" strokeWidth={0.6} strokeLinecap="round" />
      <path d={TEAR_DUCT} fill="#3A1A1A" />
    </>
  )
  const mouth = (
    <>
      {s < 4 && (
        <g className="kasha-rest">
          <path d={MOUTH_REST} fill="none" stroke={EDGE} strokeWidth={1.1} strokeLinecap="round" />
          <path d={FANG_REST} fill="#EDE4D2" stroke="#8A7E6A" strokeWidth={0.3} />
          {s >= 3 && <path d="M211 141.4q1 4 -.6 8" fill="none" stroke="#E8E4D8" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />}
          {/* Exausto, ofega de boca entreaberta com a ponta da língua de fora. */}
          {s === 3 && (
            <>
              <path d={PANT} fill="#2A0A08" />
              <path d={PANT_TONGUE} fill="#B4505A" stroke="#7A2A30" strokeWidth={0.3} />
            </>
          )}
        </g>
      )}
      {s < 2 && (
        <g className="kasha-flehmen">
          <path d={FLEHMEN} fill="#2A0A08" />
          <path d={FLEHMEN_TEETH} fill="none" stroke="#EDE4D2" strokeWidth={0.6} />
          <path d={FLEHMEN_LIP} fill="none" stroke={EDGE} strokeWidth={1} strokeLinecap="round" />
          <path d={FLEHMEN_WRINKLES} fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" />
        </g>
      )}
      {s < 3 && <path className="kasha-lick" d={LICK} fill="#B4505A" stroke="#7A2A30" strokeWidth={0.3} />}
      {s === 4 && <path d="M197 138Q205 144 214 142" fill="none" stroke={EDGE} strokeWidth={1.1} />}
      {s === 4 && <path d="M200 141Q198 150 204 152Q209 149 206 142Z" fill="#B86A70" stroke="#7A3A40" strokeWidth={0.5} />}
      <g className="kasha-hiss">
        <path d={HISS} fill="#2A0A08" />
        <path d={HISS_TONGUE} fill="#B4505A" opacity={0.8} />
        <path d={HISS_TEETH} fill="none" stroke="#EDE4D2" strokeWidth={1.4} />
        <path d={HISS_TEETH} fill="none" stroke="#8A7E6A" strokeWidth={0.3} />
        <path d={SNARL} fill="none" stroke={EDGE} strokeWidth={0.7} strokeLinecap="round" />
        {SPIT.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.7 - i * 0.15} fill="#E8E4D8" opacity={0.8} />)}
      </g>
      <g className="kasha-roar">
        <path d={ROAR_JAW} fill={fur} stroke={EDGE} strokeWidth={0.6} />
        <path d={ROAR} fill="#2A0806" />
        <path d={ROAR} fill={def.url('kasha-maw')} />
        <path d={THROAT} fill="#140402" />
        <path d={UVULA} fill="#A0404A" />
        <path d={PALATE} fill="none" stroke="#8A3A3A" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
        <path d={ROAR_TONGUE} fill="#B4505A" />
        <path d="M210 153v10" stroke="#7A2A30" strokeWidth={0.5} />
        {PAPILLAE.map(([x, y], i) => <path key={i} d={`M${num(x)} ${num(y)}l.6 .5`} stroke="#E8A0A8" strokeWidth={0.4} strokeLinecap="round" />)}
        <path d={GUM} fill="none" stroke="#C86A70" strokeWidth={1.2} strokeLinecap="round" />
        <path d={ROAR_FANGS} fill="#F2EADA" stroke="#9A8E78" strokeWidth={0.3} />
        <path d={LOWER_INCISORS} fill="none" stroke="#F2EADA" strokeWidth={0.5} />
        {s >= 3 && (
          <>
            <path d="M202.8 145L203.8 151L204.6 144.6Z" fill="#2A0806" />
            <path d={FANG_BROKEN} fill="none" stroke="#9A8E78" strokeWidth={0.3} />
          </>
        )}
        <path d={ROAR_TEETH} fill="none" stroke="#F2EADA" strokeWidth={0.6} />
        <path d={SALIVA} fill="none" stroke="#E8E4D8" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
        <path d={SNARL} fill="none" stroke={EDGE} strokeWidth={0.8} strokeLinecap="round" />
      </g>
    </>
  )

  // Silhueta deitada no chão pela matriz (a sombra da lua), desfocada.
  const cast = (matrix: string, opacity: number) => (
    <g opacity={opacity} filter={def.url('kasha-soft')}>
      <g transform={matrix} fill="#06050A">
        <g transform={RAISED}>
          <path d={TORSO_PATH} />
          <path d={HEAD_PATH} transform={HEAD_SIZE} />
          <path d={`M${pt(TAIL_UP[0])}C${TAIL_UP.slice(1).map(pt).join(' ')}`} fill="none" stroke="#06050A" strokeWidth={12} strokeLinecap="round" />
        </g>
        <path d={SHADOW_LEGS} stroke="#06050A" strokeWidth={12} strokeLinecap="round" />
      </g>
    </g>
  )

  const head = (
    <g transform={HEAD_SIZE}>
      <g style={{ transform: s === 3 ? 'rotate(-9deg)' : undefined, transformOrigin: '272px 142px' }}>
        <g className="kasha-head">
          <g transform={s >= 3 ? 'rotate(-26 236 90)' : undefined}>
            <g className="kasha-ear kasha-ear-far">
              <path d={FAR_EAR} fill={far} stroke={EDGE} strokeWidth={0.8} />
              <path d={FAR_EAR_INNER} fill={EAR_SKIN[s]} opacity={0.6} />
              <path d={FAR_EAR_INNER} fill={def.url('kasha-ear-glow')} opacity={0.7} />
              {s >= 2 && <path d="M231.4 63l3 1.4l-2.6 1.4Z" fill={EAR_SKIN[s]} stroke={BLOOD} strokeWidth={0.3} />}
              <path d={FAR_FURNISH} fill="none" stroke="#7A7270" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
            </g>
          </g>
          <path d={NAPE.band} fill={fur} />
          <path d={NAPE.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
          <path d={CHEEK.band} fill={fur} />
          <path d={CHEEK.wisps} fill="none" stroke={fur} strokeWidth={0.8} strokeLinecap="round" />
          <path d={HEAD_PATH} fill={fur} stroke={EDGE} strokeWidth={0.8} />
          <g clipPath={def.url('kasha-head-clip')}>
            <path d={HEAD_FUR.dark} fill="none" stroke={EDGE} strokeWidth={0.5} opacity={0.5} />
            <path d={HEAD_FUR.light} fill="none" stroke={MOON} strokeWidth={0.45} opacity={0.2} />
            <path d={HEAD_LOCKS.shape} fill={fur} />
            <path d={HEAD_LOCKS.shadow} fill="none" stroke={EDGE} strokeWidth={0.7} strokeLinecap="round" opacity={0.5} />
            <path d={HEAD_LOCKS.crest} fill="none" stroke={MOON} strokeWidth={0.5} strokeLinecap="round" opacity={0.22} />
            {/* O fogo da juba pega o alto da cabeça e a bochecha por trás. */}
            <rect className="kasha-glow" x="186" y="78" width="104" height="90" fill={def.url('kasha-head-fire')} />
            <rect x="186" y="78" width="104" height="90" fill={def.url('kasha-head-form')} />
            <path d={BRIDGE} fill="none" stroke={MOON} strokeWidth={1.2} strokeLinecap="round" opacity={0.3} />
            <path d={OLD_SCAR} fill="none" stroke="#5A4A48" strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
            <path d={OLD_SCAR} fill="none" stroke={EDGE} strokeWidth={0.4} strokeLinecap="round" />
            {FACE_MARKS.slice(0, faceScars).map(({ kind: mark, at: [x, y], turn }, i) => (
              <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(.6)`}>{MARK_ART[mark]}</g>
            ))}
            <path className="kasha-snarl" d={SNARL} fill="none" stroke={EDGE} strokeWidth={0.7} strokeLinecap="round" />
          </g>
          <path d={CHEEK.band} fill={def.url('kasha-head-form')} opacity={0.6} />
          <path d={CHIN_SHADOW} fill="none" stroke="#06050A" strokeWidth={3} strokeLinecap="round" opacity={0.3} filter={def.url('kasha-blur')} />
          <path d={RIM_HEAD} fill="none" stroke={MOON} strokeWidth={1.4} strokeLinecap="round" opacity={0.35} />
          {s < 4 && <path className="kasha-lightning" d={RIM_HEAD} fill="none" stroke="#E8E4FF" strokeWidth={1.8} strokeLinecap="round" />}
          <path d={CHIN_TUFT} fill="none" stroke={fur} strokeWidth={0.9} strokeLinecap="round" />

          {/* A queda da orelha fica num grupo sem CSS: com transform-origin, o rotate do SVG sairia deslocado. */}
          <g transform={s >= 3 ? 'rotate(30 258 90)' : undefined}>
            <g className="kasha-ear">
              <path d={s >= 1 ? EAR_TORN : EAR} fill={fur} stroke={EDGE} strokeWidth={0.9} />
              <path d={EAR_INNER} fill={EAR_SKIN[s]} />
              <path d={EAR_INNER} fill={def.url('kasha-ear-glow')} />
              <path d={EAR_CANAL} fill="#2A1414" opacity={0.6} />
              <path d={EAR_FOLDS} fill="none" stroke="#5A3030" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
              <path d={EAR_FURNISH} fill="none" stroke="#9A8E88" strokeWidth={0.4} strokeLinecap="round" opacity={0.7} />
              <path d={EAR_NICKS} fill={EAR_SKIN[s]} />
              {EAR_BITES.slice(0, Math.round(hurt * EAR_BITES.length)).map((d) => <path key={d} d={d} fill={EAR_SKIN[s]} stroke={BLOOD} strokeWidth={0.3} />)}
              <path d={HENRY} fill={EAR_SKIN[s]} stroke={EDGE} strokeWidth={0.4} />
              <path d={EAR_TUFT} fill="none" stroke={fur} strokeWidth={1} strokeLinecap="round" />
              {s < 4 && <path d={EAR_FURNISH} fill="none" stroke={GLOW} strokeWidth={0.3} strokeLinecap="round" opacity={0.35 * FIRE[s]} />}
              <path d="M245 86C245 72 250 60 258 49" fill="none" stroke={MOON} strokeWidth={0.8} strokeLinecap="round" opacity={0.35} />
              {s >= 1 && <path d="M262 68l6 4l-4 3" fill="none" stroke={BLOOD} strokeWidth={0.9} />}
              {/* O sangue secou em casca preta na borda rasgada. */}
              {s >= 3 && <path d="M262 68l6 4l-4 3" fill="none" stroke="#2A0806" strokeWidth={1.4} strokeDasharray="1 1.4" />}
              {s >= 2 && <path className="kasha-drip" d="M264 74q1.6 3.4 0 5q-1.6 -1.6 0 -5Z" fill={BLOOD} />}
            </g>
          </g>

          <path d={BROW} fill={EDGE} opacity={0.75} />
          {s < 2 && <path d={FURROW} fill="none" stroke={EDGE} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />}
          <path className="kasha-brow" d={s < 2 ? 'M207 100C215 95 226 94 235 99' : 'M207 98C215 97 226 97 235 102'} fill="none" stroke={EDGE} strokeWidth={1.6} strokeLinecap="round" />
          {eye}
          <g className="kasha-ouch">
            <path d={EYE_SHAPE} fill={fur} />
            <path d={OUCH_EYE} fill="none" stroke={EDGE} strokeWidth={1.6} strokeLinecap="round" />
            <path d="M232 104l4 -3M232 106l5 0" fill="none" stroke={EDGE} strokeWidth={0.7} strokeLinecap="round" />
          </g>
          <path d={MUZZLE} fill={fur} stroke={EDGE} strokeWidth={0.6} />
          <path d={MUZZLE} fill={def.url('kasha-head-form')} />
          <path d={WHISKER_PAD} fill="none" stroke={MOON} strokeWidth={0.6} strokeLinecap="round" opacity={0.25} />
          <path d={PHILTRUM} fill="none" stroke={EDGE} strokeWidth={0.5} strokeLinecap="round" />
          <path d={LOWER_LIP} fill="none" stroke="#0A0606" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
          <path d={JAW_LINE} fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.4} />
          {FOLLICLES.map(([x, y]) => <circle key={x * y} cx={x} cy={y} r="0.6" fill={EDGE} />)}
          <g className="kasha-sniff">
            <path d={NOSE} fill="#120C0C" stroke={EDGE} strokeWidth={0.5} />
            <path d={NOSTRIL} fill="none" stroke="#2E2222" strokeWidth={0.6} strokeLinecap="round" />
            <path d={NOSE_GRAIN} fill="none" stroke="#2E2424" strokeWidth={0.5} strokeLinecap="round" />
            {/* O nariz úmido brilha na chuva; seco e rachado no kasha queimado. */}
            {s < 2 && <path className="kasha-drip" d="M191 124.8q1.2 2.4 0 3.4q-1.2 -1 0 -3.4Z" fill="#B8C4DC" style={{ animationDelay: '1.4s' }} />}
            {s < 2 ? <path d="M191 119.4q1.6 -1.4 3.6 -.6" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.5} /> : <path d="M192 121.6l1.4 1.2M195 120.6l-.8 1.6" stroke="#5A3A30" strokeWidth={0.3} />}
          </g>
          <path d={GRIZZLE} fill="none" stroke="#A8A2A0" strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
          <path d="M191 118.6q2.4 -1.2 4.6 .2" fill="none" stroke={MOON} strokeWidth={0.5} opacity={0.5} />
          {mouth}
          {/* Cansado, os bigodes caem; enquanto ele tem força, tremem farejando o morto. */}
          <g transform={s >= 3 ? 'rotate(12 204 132)' : undefined}>
            <g className="kasha-twitch">
              <g className="kasha-whiskers">
                <path d={s >= 2 ? SINGED_WHISKERS : WHISKERS.map((d, i) => (i < burnt ? WHISKER_STUBS[i] : d)).join('')} fill="none" stroke="#D8D2CC" strokeWidth={0.45} strokeLinecap="round" opacity={s === 4 ? 0.4 : 0.75} />
                {s >= 2 && <path d={SINGED_WHISKERS} fill="none" stroke="#3A2A20" strokeWidth={0.5} strokeDasharray="0 18 6 40" strokeLinecap="round" opacity={0.8} />}
                {s === 0 && <path d="M174 124.4h.1M166 136.6h.1" stroke={GLOW} strokeWidth={1.4} strokeLinecap="round" className="kasha-coal" />}
            {s < 2 && WHISKER_DROPS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.9" fill="#B8C4DC" stroke="#FFFFFF" strokeWidth={0.2} opacity={0.8} />)}
              </g>
            </g>
          </g>
          <path d={BROW_WHISKERS} fill="none" stroke="#D8D2CC" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
          <path d={CHEEK_WHISKERS} fill="none" stroke="#C8C2BC" strokeWidth={0.35} strokeLinecap="round" opacity={0.5} />
          {s >= 1 && <path d="M236 126 l9 10 M240 124 l8 9" stroke="#3A1410" strokeWidth={1.2} strokeLinecap="round" />}
          {s >= 2 && <path d="M245 136 Q247 142 244 146 Q242 141 245 136Z" fill={BLOOD} />}
          {s >= 3 && <path className="kasha-drip" d="M222 116q1.4 3 0 4.4q-1.4 -1.4 0 -4.4Z" fill={BLOOD} />}
          {/* O sangue escorre do canto da boca e do nariz do kasha vencido. */}
          {s >= 3 && <path className="kasha-drip" d="M212 142q1.4 3 0 4.4q-1.4 -1.4 0 -4.4Z" fill={BLOOD} style={{ animationDelay: '0.8s' }} />}
          {s === 4 && <path d="M191 124.6q-1 2.6 .4 4.4" fill="none" stroke={BLOOD} strokeWidth={0.8} strokeLinecap="round" />}
          {s >= 1 && <path d={WET_CHEEK} fill="none" stroke={fur} strokeWidth={1} strokeLinejoin="round" />}
          {/* Bafo que condensa no ar frio e úmido da chuva. */}
          {s < 4 && (
            <g className="kasha-vapor">
              {[0, 1, 2].map((i) => <circle key={i} cx="190" cy="140" r={3 + i} fill="#E8E4F0" style={{ '--i': i } as CSSProperties} />)}
            </g>
          )}
          {/* Fraco, o rugido sai rouco, numa tosse de fumaça e cinza. */}
          {s >= 2 && s < 4 && (
            <g className="kasha-cough">
              {[0, 1, 2, 3].map((i) => <circle key={i} cx={186 - i * 8} cy={150 + i * 2} r={4 + i * 2} fill={def.url('kasha-smoke')} style={{ '--i': i } as CSSProperties} />)}
            </g>
          )}
          {s < 3 && (
            <g className="kasha-spray" fill="#B8C4DC">
              {ROAR_SPRAY.map(([dx, dy], i) => <circle key={i} cx="190" cy="146" r={0.9 - (i % 3) * 0.2} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} />)}
            </g>
          )}
          {s < 3 && (
            <g className="kasha-cry" fill="none" stroke="#FFCF8A" strokeWidth={1.6} strokeLinecap="round">
              <path d="M184 136 Q176 148 184 160" />
              <path d="M174 128 Q162 148 174 168" />
              <path d="M164 120 Q148 148 164 176" />
            </g>
          )}
        </g>
      </g>
    </g>
  )

  return (
    <DefsScope.Provider value={scope}>
      <svg ref={svg} className={`kasha s${s} ${s === 4 ? 'dead' : ''} ${reveal ? 'reveal' : ''}`} style={motion} viewBox="0 0 680 330" role="img"
        aria-label={lure ? `Gato preto velho sobre o caixão do cortejo, com ${hp} de ${max} pontos de vida` : `Kasha com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('kasha-body-form')} cx=".4" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.12} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.55} />
          </radialGradient>
          <radialGradient id={def.id('kasha-head-form')} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
            <stop offset=".55" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.5} />
          </radialGradient>
          {/* Fogo da juba visto de trás da cabeça: acende a nuca e a borda de trás da bochecha. */}
          <radialGradient id={def.id('kasha-head-fire')} cx=".95" cy=".2" r=".7">
            <stop offset="0" stopColor={GLOW} stopOpacity={0.55} />
            <stop offset="1" stopColor={GLOW} stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('kasha-ear-glow')} cx=".5" cy=".8" r=".7">
            <stop offset="0" stopColor="#FF8A50" stopOpacity={0.5} />
            <stop offset="1" stopColor="#FF8A50" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('kasha-iris')} cx=".45" cy=".4" r=".65">
            <stop offset="0" stopColor="#FFF2A0" />
            <stop offset=".45" stopColor={EYE[s]} />
            <stop offset="1" stopColor="#7A4A08" />
          </radialGradient>
          <radialGradient id={def.id('kasha-maw')} cx=".4" cy=".3" r=".7">
            <stop offset="0" stopColor="#FF7A30" stopOpacity={0.5} />
            <stop offset="1" stopColor="#FF7A30" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('kasha-limb')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.1} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
          </linearGradient>
          <linearGradient id={def.id('kasha-mass')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000000" stopOpacity={0.45} />
            <stop offset=".35" stopColor="#000000" stopOpacity={0} />
          </linearGradient>
          <radialGradient id={def.id('kasha-muscle')} cx=".42" cy=".5" r=".62">
            <stop offset="0" stopColor="#FFE8D0" stopOpacity={0.12} />
            <stop offset=".5" stopColor="#FFE8D0" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.4} />
          </radialGradient>
          {/* O fogo das patas e o chão em brasa acendem a metade de baixo das pernas. */}
          <linearGradient id={def.id('kasha-underglow')} x1="0" y1="0" x2="0" y2="1">
            <stop offset=".55" stopColor={GLOW} stopOpacity={0} />
            <stop offset="1" stopColor={GLOW} stopOpacity={0.3} />
          </linearGradient>
          {/* Fogo do dorso aceso de cima: o alto do corpo pega a luz, a barriga não. */}
          <linearGradient id={def.id('kasha-backfire')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={GLOW} stopOpacity={0.4} />
            <stop offset=".3" stopColor={GLOW} stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('kasha-flame')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={FLAME_TONES[s][0]} />
            <stop offset=".45" stopColor={FLAME_TONES[s][1]} />
            <stop offset="1" stopColor={FLAME_TONES[s][2]} stopOpacity={0.5} />
          </linearGradient>
          <linearGradient id={def.id('kasha-flame-mid')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#FFE890" />
            <stop offset="1" stopColor="#FF9A30" stopOpacity={0.6} />
          </linearGradient>
          {/* A raiz do fogo do inferno, azul e fria, antes de virar amarelo. */}
          <radialGradient id={def.id('kasha-hellfire')}>
            <stop offset="0" stopColor="#C8F0FF" stopOpacity={0.9} />
            <stop offset=".5" stopColor="#3A7AF0" stopOpacity={0.6} />
            <stop offset="1" stopColor="#1A3AA0" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('kasha-ground-glow')}>
            <stop offset="0" stopColor="#FF8A30" stopOpacity={0.45} />
            <stop offset="1" stopColor="#FF8A30" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('kasha-steam')}>
            <stop offset="0" stopColor="#D8DCE8" stopOpacity={0.45} />
            <stop offset="1" stopColor="#D8DCE8" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('kasha-smoke')}>
            <stop offset="0" stopColor="#3A3640" stopOpacity={0.8} />
            <stop offset=".7" stopColor="#4A4652" stopOpacity={0.4} />
            <stop offset="1" stopColor="#4A4652" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('kasha-burst')}>
            <stop offset="0" stopColor="#FFF0B0" />
            <stop offset=".4" stopColor="#FF8A2A" stopOpacity={0.9} />
            <stop offset="1" stopColor="#C02A10" stopOpacity={0} />
          </radialGradient>
          {/* Luz do luar no alto do kesa, que escurece onde ele cai dos lados. */}
          <linearGradient id={def.id('kasha-kesa')} x1="0" y1="112" x2="0" y2="202" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFE0A0" stopOpacity={0.16} />
            <stop offset=".35" stopColor="#000000" stopOpacity={0} />
            <stop offset="1" stopColor="#0A0400" stopOpacity={0.55} />
          </linearGradient>
          <filter id={def.id('kasha-soft')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id={def.id('kasha-blur')} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <filter id={def.id('kasha-glow')} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
          <clipPath id={def.id('kasha-torso-clip')}><path d={TORSO_PATH} /></clipPath>
          <clipPath id={def.id('kasha-head-clip')}><path d={HEAD_PATH} /></clipPath>
          <clipPath id={def.id('kasha-neck-clip')}><path d={NECK} /></clipPath>
          <clipPath id={def.id('kasha-flank')}><path d={FLANK_BAND} /></clipPath>
          {[FRONT, HIND].map((spec) => {
            const id = def.id(`kasha-${spec === FRONT ? 'front' : 'hind'}`)
            return (
              <g key={id}>
                <clipPath id={`${id}-mass`}><path d={spec.mass.path} /></clipPath>
                <clipPath id={`${id}-cut`} transform={RAISED}><path d={spec.mass.cut} /></clipPath>
                <clipPath id={`${id}-lower`}><path d={spec.lower} /></clipPath>
              </g>
            )
          })}
        </defs>

        <Nobeokuri s={s} lure={lure} reveal={reveal} event={event} kind={kind} censored={censored} />

        {/* Na isca o kasha ainda é a nuvem negra sobre o cortejo: no clarão dos relâmpagos aparece nela a sombra de um gato
            enorme, e dois olhos amarelos acendem e apagam no escuro. */}
        {lure && (
          <g>
            {cast(OMEN, 0.85)}
            {/* No clarão aparece também o carro de fogo que vem buscar o morto. */}
            <g className="nobe-flicker" style={{ '--i': 1 } as CSSProperties}>
              <g transform={CART_AT}>
                <path d={CART_SHAFTS} stroke="#FF9A48" strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
                <path d={CART_BOX} fill="#1A0A06" stroke="#FF9A48" strokeWidth={1.2} opacity={0.85} />
                <path d={CART_BLIND} stroke="#FFB868" strokeWidth={0.6} opacity={0.6} />
                <path d="M30 14V44M30 26H52" stroke="#FF9A48" strokeWidth={0.6} opacity={0.6} />
                <path d={CART_ROOF} fill="#1A0A06" stroke="#FF9A48" strokeWidth={1} />
                <circle cx="40" cy="44" r="15" fill="none" stroke="#FF9A48" strokeWidth={2} opacity={0.8} />
                <path d={CART_RIM} stroke="#FF9A48" strokeWidth={1} opacity={0.6} />
                {CART_FIRE.map((spot, i) => <Flame key={i} spot={spot} i={i + 60} />)}
              </g>
            </g>
            <g fill="#FFB040">
              {OMEN_SPARKS.map(([x, y], i) => <circle key={x} className="kasha-omen-spark" cx={x} cy={y} r="0.9" style={{ '--i': i } as CSSProperties} />)}
            </g>
            <g className="kasha-omen-eyes">
              {[0, 9].map((dx) => (
                <g key={dx} transform={`translate(${495 + dx} 19)`}>
                  <circle r="6" fill={def.url('kasha-ground-glow')} />
                  <ellipse rx="2" ry="1.3" fill={EYE[0]} />
                  <ellipse rx="0.4" ry="1.2" fill="#050302" />
                </g>
              ))}
            </g>
          </g>
        )}

        {/* Ao sair da isca: o gato salta do caixão e explode em fogo, de onde o kasha sai. */}
        {reveal && (
          <g>
            {[[340, 210, 70], [280, 232, 50], [410, 226, 56], [350, 150, 44], [470, 250, 36], [220, 262, 34]].map(([x, y, r], i) => (
              <circle key={i} className="kasha-burst" cx={x} cy={y} r={r} fill={def.url('kasha-burst')} style={{ '--i': i } as CSSProperties} />
            ))}
            <g transform={SIZE}>
              <g transform={RAISED}>
                {GHOSTS.map((k, i) => (
                  <g key={k} transform={`translate(${num(360 * (1 - k))} ${num(300 * (1 - k))}) scale(${k})`}>
                    <g className="kasha-ghost" style={{ '--i': i } as CSSProperties}>
                      <path d={TORSO_PATH} fill="none" stroke={GLOW} strokeWidth={2 / k} />
                      <path d={HEAD_PATH} transform={HEAD_SIZE} fill="none" stroke={GLOW} strokeWidth={2 / k} />
                    </g>
                  </g>
                ))}
              </g>
            </g>
            <circle className="kasha-shock" cx="440" cy="200" r="40" fill="none" stroke="#FFE0A0" strokeWidth={2} />
            {SHED.map(([dx, dy, turn], i) => (
              <path key={i} className="kasha-shed" d="M440 196l3 -2l2 3l-3 2Z" fill="#161212" stroke={GLOW} strokeWidth={0.4}
                style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg`, '--i': i } as CSSProperties} />
            ))}
          </g>
        )}

        <g transform={SIZE}>
          {!lure && (
            <g className="kasha-arrive">
          <Track type="translate" value={`${num(still.x)} 0`} values={walking ? m.move : undefined}>
            <g transform="translate(340 0)">
              {face(
                <g transform="translate(-340 0)">
                  <Track type="translate" value="0 0" values={walking ? m.ground : undefined}>
                    {s < 4 && cast(MOON_SHADOW, 0.32)}
                    <g transform={`translate(${s === 4 ? 392 : 362} 300)`}>
                      <Track type="scale" value="1" values={walking ? m.shrink : undefined}>
                        <ellipse rx={s === 4 ? 180 : 130} ry="7" fill="#06050A" opacity={0.5} filter={def.url('kasha-soft')} />
                      </Track>
                    </g>
                    {/* O fogo dele acende o chão molhado em volta. */}
                    {s >= 2 && (
                      <g fill={BLOOD}>
                        <ellipse cx={POOL[0]} cy={POOL[1]} rx={num(10 + hurt * 30)} ry={num(1.6 + hurt * 3)} opacity={0.55} />
                        <ellipse cx={POOL[0] - 6} cy={POOL[1] - 0.6} rx={num(3 + hurt * 8)} ry="0.6" fill="#E8A0A0" opacity={0.3} />
                      </g>
                    )}
                    {s < 3 && GROUND_STEAM.map(([x, y], i) => <ellipse key={x} className="kasha-smolder" cx={x} cy={y} rx="12" ry="5" fill={def.url('kasha-steam')} style={{ '--i': i } as CSSProperties} />)}
                    {reveal && (
                      <g className="kasha-ring" fill="#FFB040">
                        {ARRIVAL_RING.map(([x, y], i) => <path key={i} d={`M${x} ${y}c-3 -1 -4 -5 -2 -9c1 3 3 3 3 1c2 2 3 5 -1 8Z`} style={{ '--i': i } as CSSProperties} />)}
                      </g>
                    )}
                    {s < 4 && <ellipse className="kasha-glow" cx="370" cy="300" rx="170" ry="26" fill={def.url('kasha-ground-glow')} opacity={FIRE[s]} />}
                    {s === 3 && SCORCH.map(([x, y, r], i) => (
                      <g key={i}>
                        <ellipse cx={x} cy={y} rx={r} ry={r * 0.22} fill="#0A0806" opacity={0.6} />
                        <ellipse className="kasha-coal" cx={x} cy={y} rx={r * 0.5} ry={r * 0.1} fill="none" stroke={GLOW} strokeWidth={0.5} />
                      </g>
                    ))}
                    {s < 4 && (
                      <g className="kasha-reflect" opacity={0.35 * FIRE[s]} filter={def.url('kasha-blur')}>
                        {REFLECT.map(([x, w, h], i) => <path key={i} d={`M${x - w} 302h${w * 2}l-${w * 0.6} ${h}h-${w * 0.8}Z`} fill={GLOW} style={{ '--i': i } as CSSProperties} />)}
                      </g>
                    )}
                  </Track>
                  {/* Pegada em brasa em cada pisada, presa ao lugar onde o pé pousou e esfriando enquanto o corpo segue. */}
                  {walking && LEGS.map((spec, k) => (
                    <g key={k} transform={k > 1 ? FAR_LEG : undefined}>
                      <Track type="translate" value="0 0" values={m.dust[k].move}>
                        {/* A 50% a sola rachada sangra e a pegada sai vermelha. */}
                        <g opacity={0} fill={s === 2 ? BLOOD : GLOW}>
                          <animate attributeName="opacity" values={m.dust[k].fade} dur={`${PERIOD}s`} repeatCount="indefinite" />
                          <Print x={spec.joints[2][0] - 10} />
                          <path d={`M${spec.joints[2][0] - 12} 294q-3 -6 1 -11q3 -4 0 -9`} fill="none" stroke="#C8CCD8" strokeWidth={1.4} strokeLinecap="round" opacity={0.35} />
                          {[-8, 2].map((dx, i) => <path key={i} d={`M${spec.joints[2][0] - 10 + dx} 298q-2 -5 1 -9q1 4 3 5q0 -4 2 -6q2 6 -1 10Z`} fill="#FFB04A" opacity={0.8} />)}
                        </g>
                      </Track>
                    </g>
                  ))}

                  <g key={event?.id} ref={steadyLoops} className={kind}>
                    {s < 3 && <g className="kasha-bolt-shadow">{cast(BOLT_SHADOW, 0.8)}</g>}
                    <g className="kasha-pose">
                      <g clipPath={s < 4 ? def.url('kasha-flank') : undefined}>
                        <g transform={FAR_LEG}>
                          {leg(FRONT, 2, true)}
                          {leg(HIND, 3, true)}
                        </g>
                      </g>

                      {s < 3 && (
                        <g className="kasha-trail" transform={RAISED}>
                          {TRAIL.map(([dx, o]) => <path key={dx} d={TORSO_PATH} transform={`translate(${dx} 4)`} fill={GLOW} opacity={o} filter={def.url('kasha-blur')} />)}
                        </g>
                      )}
                      <g transform={RAISED}>
                        {/* Com toda a força, a sombra da roda do carro gira devagar atrás dele, quase invisível. */}
                        {s === 0 && (
                          <g className="kasha-wheel-idle" fill="none" stroke="#FF9A48" opacity={0.12}>
                            <circle cx={WHEEL[0]} cy={WHEEL[1]} r={WHEEL_R} strokeWidth={3} />
                            <path d={SPOKES.join('')} strokeWidth={1.6} />
                          </g>
                        )}
                        {s < 3 && <Wheel s={s} />}
                        {/* Cauda com a tocha na ponta: chicoteia por SMIL; o fogo dela sobe sempre para cima. */}
                        <g className="kasha-tail">
                          {s < 3 && (
                            <g className="kasha-puff">
                              <Morph d={tail.body} frames={film((x) => x.body)} dur={tailDur} fill={fur} stroke={fur} strokeWidth={PUFF_WIDTH + 3} strokeDasharray="0.8 1.6" />
                              <Morph d={tail.body} frames={film((x) => x.body)} dur={tailDur} fill={fur} stroke={fur} strokeWidth={PUFF_WIDTH} />
                            </g>
                          )}
                          <Morph d={tail.tufts} frames={film((x) => x.tufts)} dur={tailDur} fill={fur} stroke={s >= 1 ? '#3A2418' : EDGE} strokeWidth={s >= 1 ? 0.6 : 0.3} />
                          <Morph d={tail.body} frames={film((x) => x.body)} dur={tailDur} fill={fur} stroke={EDGE} strokeWidth={0.7} />
                          <Morph d={tail.sheen} frames={film((x) => x.sheen)} dur={tailDur} fill="none" stroke={MOON} strokeWidth={1} strokeLinecap="round" opacity={0.25} />
                          {s < 4 && (
                            <Track type="translate" value={pt(tail.tip)} values={film((x) => pt(x.tip))} dur={tailDur}>
                              <circle r="12" fill={def.url('kasha-ground-glow')} className="kasha-glow" />
                              <Flame spot={{ at: [0, 4], size: 1.3, lean: 10 }} i={30} />
                              <Flame spot={{ at: [3, 5], size: 0.8, lean: 40 }} i={31} />
                              {/* A tocha pinga gotas de fogo e solta um fio de fumaça preta para trás. */}
                              <path className="kasha-drip" d="M0 6q1.4 3 0 4.4q-1.4 -1.4 0 -4.4Z" fill="#FFB040" />
                              <path className="kasha-drip" d="M-3 5q1.2 2.6 0 3.8q-1.2 -1.2 0 -3.8Z" fill="#FF8A30" style={{ animationDelay: '0.7s' }} />
                              <path d="M2 -30q8 -6 4 -14q-4 -8 6 -14" fill="none" stroke="#14121A" strokeWidth={3} strokeLinecap="round" opacity={0.3} filter={def.url('kasha-blur')} />
                            </Track>
                          )}
                          {/* O anel de pelo queimado no meio da cauda, de onde a tocha escorreu (a partir de 75%). */}
                          {s >= 1 && (
                            <Track type="translate" value={pt(tail.scorch)} values={film((x) => pt(x.scorch))} dur={tailDur}>
                              <circle r="6" fill="#0E0A08" opacity={0.5} />
                              <circle r="6" fill="none" stroke={GLOW} strokeWidth={0.5} strokeDasharray="1 2" opacity={s < 4 ? 0.6 : 0} />
                            </Track>
                          )}
                          {s >= 2 && (
                            <Track type="translate" value={pt(tail.tip)} values={film((x) => pt(x.tip))} dur={tailDur}>
                              <circle r="4.6" fill={SKIN} opacity={0.75} />
                              <circle r="4.6" fill="none" stroke="#1A1010" strokeWidth={1.2} strokeDasharray="1.2 1.4" />
                            </Track>
                          )}
                          {s === 4 && <circle className="kasha-smolder" cx={LIMP.tip[0]} cy={LIMP.tip[1]} r="8" fill={def.url('kasha-smoke')} style={{ '--i': 7 } as CSSProperties} />}
                        </g>

                        {/* A juba de fogo nasce de trás do dorso: a base de cada língua fica sob o pelo. */}
                        {s < 4 && (
                          <g className="kasha-mane">
                            {s < 3 && ROOTS.map(([x, y], i) => <ellipse key={i} className="kasha-root" cx={x} cy={y} rx="9" ry="4" fill={def.url('kasha-hellfire')} style={{ '--i': i } as CSSProperties} />)}
                            {MANE.map((spot, i) => i >= DOUSE_FROM && i < DOUSE_FROM + doused ? (
                              <path key={i} className="kasha-smolder" d={`M${pt(spot.at)}q-3 -6 1 -11q3 -5 -1 -10`} fill="none" stroke="#6A6670" strokeWidth={1.4} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />
                            ) : <Flame key={i} spot={spot} i={i} />)}
                            {RUMP_FIRE.map((spot, i) => <Flame key={i} spot={spot} i={i + 13} />)}
                          </g>
                        )}
                        {s < 3 && (
                          <g className="kasha-whirl" fill="none" strokeLinecap="round">
                            {WHIRL.map((d, i) => (
                              <g key={i} style={{ '--i': i } as CSSProperties}>
                                <path d={d} stroke="#FF8A30" strokeWidth={4 - i * 0.4} opacity={0.4} filter={def.url('kasha-glow')} />
                                <path d={d} stroke="#FFE0A0" strokeWidth={1.2 - i * 0.12} />
                              </g>
                            ))}
                          </g>
                        )}
                        {s < 3 && (
                          <g className="kasha-haze" fill="none" stroke="#FFD8A0" strokeWidth={0.6} strokeLinecap="round" opacity={0.18 * FIRE[s]}>
                            {HAZE.map((d, i) => <path key={i} d={d} style={{ '--i': i } as CSSProperties} />)}
                          </g>
                        )}
                        {s < 2 && (
                          <g className="kasha-gusts" fill="none" stroke="#C8D0E8" strokeWidth={0.8} strokeLinecap="round" opacity={0.3}>
                            {GUSTS.map((d, i) => <path key={i} d={d} strokeDasharray="40 260" style={{ '--i': i } as CSSProperties} />)}
                          </g>
                        )}
                        {s < 3 && (
                          <g className="kasha-roar-embers">
                            {ROAR_EMBERS.map(([dx, dy], i) => (
                              <circle key={i} cx="330" cy="120" r={1.4 - (i % 3) * 0.3} fill="#FFD070" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} />
                            ))}
                          </g>
                        )}
                        {s < 4 && (
                          <g opacity={FIRE[s]}>
                            <g className="kasha-fume" fill="none" stroke="#14121A" strokeWidth={7} strokeLinecap="round" opacity={0.35} filter={def.url('kasha-blur')}>
                              {FUME.map((d, i) => <path key={i} d={d} style={{ '--i': i } as CSSProperties} />)}
                            </g>
                            <g className="kasha-steam">
                              {STEAM.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill={def.url('kasha-steam')} style={{ '--i': i } as CSSProperties} />)}
                            </g>
                          </g>
                        )}

                        <g className="kasha-breath">
                          <path d={NECK} fill={fur} stroke={EDGE} strokeWidth={0.8} />
                          <g clipPath={def.url('kasha-neck-clip')}>
                            <path d={NECK_FUR.dark} fill="none" stroke={EDGE} strokeWidth={0.6} opacity={0.5} />
                            <path d={NECK_FUR.light} fill="none" stroke={MOON} strokeWidth={0.5} opacity={0.16} />
                            <rect x="246" y="114" width="74" height="64" fill={def.url('kasha-body-form')} />
                          </g>
                          <path d={RUFF.band} fill={fur} />
                          <path d={RUFF.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                          <path d={RUFF.wisps} fill="none" stroke="#9A9496" strokeWidth={0.3} strokeLinecap="round" opacity={0.5} transform="translate(-0.6 0.4)" />
                          <path d={TORSO_PATH} fill={fur} stroke={EDGE} strokeWidth={0.8} />
                          <g clipPath={def.url('kasha-torso-clip')}>
                            <path d={NECK} fill={fur} />
                            <path d={TORSO_FUR.dark} fill="none" stroke={EDGE} strokeWidth={0.6} opacity={0.5} />
                            <path d={TORSO_FUR.light} fill="none" stroke={MOON} strokeWidth={0.5} opacity={0.16} />
                            <path d={TORSO_LOCKS.shape} fill={fur} />
                            <path d={TORSO_LOCKS.shadow} fill="none" stroke={EDGE} strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />
                            <path d={TORSO_LOCKS.crest} fill="none" stroke={MOON} strokeWidth={0.5} strokeLinecap="round" opacity={0.2} />
                            <path d={FROST.light} fill="none" stroke="#B8B2B0" strokeWidth={0.4} strokeLinecap="round" opacity={0.3} />
                            <path d={SPINE} fill="none" stroke={MOON} strokeWidth={0.6} strokeLinecap="round" opacity={0.18} />
                            {/* No gato magro (a partir de 50%) a luz pega na aresta de cada costela. */}
                            {s >= 2 && <path d={RIBS} fill="none" stroke="#9A929A" strokeWidth={0.6} strokeLinecap="round" opacity={0.25} transform="translate(-1.6 -0.6)" />}
                            {s >= 2 && (
                              <g>
                                <path d={UNDERCOAT} fill="#5A5658" opacity={0.7} />
                                <path d={SINGED} fill={SKIN} opacity={0.85} />
                                <path d={SINGED} fill="none" stroke="#1A1010" strokeWidth={1.4} strokeDasharray="1.4 1.6" opacity={0.8} />
                                <path d="M320 200q8 -2 14 4M434 212q6 -2 10 3" fill="none" stroke="#8A3020" strokeWidth={0.6} opacity={0.7} />
                              </g>
                            )}
                            {s >= 3 && (
                              <g fill="none" strokeLinecap="round">
                                <path d={GASHES} stroke="#5A1410" strokeWidth={2.2} />
                                <path d={GASHES} stroke="#C25A48" strokeWidth={0.6} transform="translate(0.6 -0.4)" />
                              </g>
                            )}
                            <rect className="kasha-glow" x="250" y="130" width="232" height="128" fill={def.url('kasha-backfire')} opacity={FIRE[s]} />
                            <g filter={def.url('kasha-blur')}>
                              <path d={LIT} fill="#E8D8D0" opacity={0.08} />
                              <path d={HOLLOW} fill={EDGE} opacity={0.4} />
                              <path d={RIBS} fill="none" stroke={EDGE} strokeWidth={3} opacity={0.3} />
                              <path d={UNDER} fill="none" stroke={EDGE} strokeWidth={8} opacity={0.4} />
                            </g>
                            <rect x="250" y="130" width="232" height="128" fill={def.url('kasha-body-form')} />
                            <path d={SOAK} fill="none" stroke="#8A94B8" strokeWidth={6} strokeLinecap="round" opacity={0.08 + (s < 4 ? 0.04 * s : 0)} filter={def.url('kasha-blur')} />
                            <rect x="250" y="130" width="232" height="128" fill={def.url('kasha-underglow')} />
                            {/* Contas do juzu queimadas no pelo: cada uma com o anel em brasa e o miolo chamuscado. */}
                            {BEAD_ROWS.slice(0, Math.min(s, 2)).map((row, r) => row.map(([x, y], i) => (
                              <g key={`${r}-${i}`}>
                                <circle cx={x} cy={y} r="3.4" fill="#1A1008" opacity={0.7} />
                                <circle cx={x} cy={y} r="3.4" fill="none" stroke={BEAD} strokeWidth={0.9} opacity={0.55} />
                              </g>
                            )))}
                            {MARKS.slice(0, scars).map(({ kind: mark, at: [x, y], turn }, i) => (
                              <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>{MARK_ART[mark]}</g>
                            ))}
                            {s === 3 && <path className="kasha-heave" d={HEAVE} fill={EDGE} opacity={0.3} filter={def.url('kasha-blur')} />}
                          </g>
                          <g className="kasha-hackles">
                            <path d={BACK_FRINGE.band} fill={fur} />
                            <path d={BACK_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                            <path d={GUARD.wisps} fill="none" stroke="#5A524E" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
                          </g>
                          <path d={BRITCHES.band} fill={fur} />
                          <path d={BRITCHES.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                          <path d={RUMP_FRINGE.band} fill={fur} />
                          <path d={RUMP_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                          <path d={BELLY_FRINGE.band} fill={fur} />
                          <path d={BELLY_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.6} strokeLinecap="round" />
                          <path className="kasha-pouch" d={POUCH} fill={fur} />
                          <path d={POUCH_FRINGE.band} fill={fur} />
                          <path d={POUCH_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.6} strokeLinecap="round" />
                          <path d={CHEST_FRINGE.band} fill={fur} />
                          <path d={CHEST_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.6} strokeLinecap="round" />
                          <path d={RIM_BACK} fill="none" stroke={MOON} strokeWidth={1.6} strokeLinecap="round" opacity={0.28} />
                          <path d={RIM_CHEST} fill="none" stroke={MOON} strokeWidth={1.2} strokeLinecap="round" opacity={0.2} />
                          {s < 4 && <path className="kasha-lightning" d={RIM_BACK} fill="none" stroke="#E8E4FF" strokeWidth={2.4} strokeLinecap="round" />}
                          {/* Derrotado, o dorso onde ardia a juba fica em carvão, com a última brasa apagando. */}
                          {s === 4 && (
                            <g fill="none" strokeLinecap="round">
                              <path d={CHAR} stroke="#0A0808" strokeWidth={4} strokeDasharray="5 2 3 2" opacity={0.7} />
                              <path className="kasha-coal" d={CHAR} stroke={GLOW} strokeWidth={0.6} strokeDasharray="0 22 2 30" />
                            </g>
                          )}
                          <path className="kasha-glow" d={RIM_BACK} fill="none" stroke={GLOW} strokeWidth={2.2} strokeLinecap="round" opacity={0.5 * FIRE[s]} />
                          {s >= 1 && s < 4 && (
                            <g fill={GLOW}>
                              {CINDERS.slice(0, 3 + s * 2).map(([x, y], i) => <circle key={i} className="kasha-coal" cx={x} cy={y} r="0.9" style={{ animationDelay: `${i * -0.23}s` }} />)}
                            </g>
                          )}
                          <g className="kasha-splash" fill="none" stroke="#B8C4DC" strokeWidth={0.4} strokeLinecap="round">
                            {SPLASH.map(([x, y], i) => <path key={i} d={`M${x - 3} ${y}l-1.6 -2.4M${x} ${y - 0.6}v-3M${x + 3} ${y}l1.6 -2.4`} style={{ '--i': i } as CSSProperties} />)}
                          </g>
                          {s >= 2 && (
                            <g>
                              <path d={WET_SPIKES} fill={fur} stroke={EDGE} strokeWidth={0.4} strokeLinejoin="round" />
                              <path d={WET_SPIKES} fill="none" stroke={MOON} strokeWidth={0.4} opacity={0.35} transform="translate(-0.6 -0.4)" />
                              <path d={WET_SHEEN} fill="none" stroke={MOON} strokeWidth={1.4} strokeLinecap="round" opacity={0.18} />
                            </g>
                          )}
                          {/* Frio, o corpo já não seca a chuva: as gotas ficam paradas em contas sobre o pelo. */}
                          {s === 4 && WET.map(([x, y], i) => (
                            <g key={i}>
                              <circle cx={x} cy={y - 90} r="1.1" fill="#9AA8C8" opacity={0.7} />
                              <circle cx={x - 0.4} cy={y - 90.4} r="0.4" fill="#FFFFFF" opacity={0.8} />
                            </g>
                          ))}
                          {s >= 1 && s < 4 && (
                            <g className="kasha-wet">
                              {WET.slice(0, 2 + s * 2).map(([x, y], i) => (
                                <path key={i} d={`M${x} ${y}q1.2 2.6 0 3.8q-1.2 -1.2 0 -3.8Z`} fill="#9AA8C8" opacity={0.8} style={{ '--i': i } as CSSProperties} />
                              ))}
                            </g>
                          )}
                          {s >= 2 && s < 4 && (
                            <g className="kasha-ash">
                              {ASH.map(([x, y], i) => <path key={i} d={`M${x} ${y}l2 -1l1 2l-2 1Z`} fill="#8A8690" style={{ '--i': i } as CSSProperties} />)}
                            </g>
                          )}

                          {s >= 3 && DRIP_FROM.map(([x, y], i) => (
                            <path key={x} className="kasha-drip" d={`M${x} ${y}q1.6 3.4 0 5q-1.6 -1.6 0 -5Z`} fill={BLOOD} style={{ animationDelay: `${i * 0.5}s` }} />
                          ))}
                          {/* Faíscas e brasas subindo do dorso enquanto ele arde; cansado, é fumaça. */}
                          {s < 4 && (
                            <g className="kasha-embers">
                              {EMBERS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={s < 2 ? 1.1 : 0.8} fill={s < 3 ? '#FFC060' : '#8A8490'} style={{ '--i': i } as CSSProperties} />)}
                            </g>
                          )}
                        </g>
                      </g>

                      <g className={s === 3 ? 'kasha-shiver' : undefined}>
                        {leg(HIND, 1, false)}
                        {leg(FRONT, 0, false)}
                      </g>
                      {s < 3 && (
                        <g className="kasha-kick" transform={`translate(${HIND.joints[2][0]} 296)`} fill="#2A2418">
                          {KICK.map(([dx, dy], i) => <circle key={i} r={1.4 - i * 0.15} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} />)}
                        </g>
                      )}
                      {s < 4 && (
                        <g className="kasha-slash" fill="none" strokeLinecap="round">
                          {SLASH.map((d, i) => (
                            <g key={i}>
                              <path d={d} stroke="#FF7A2A" strokeWidth={5 - i} opacity={0.5} filter={def.url('kasha-glow')} />
                              <path d={d} stroke="#FFF0C0" strokeWidth={2 - i * 0.4} />
                            </g>
                          ))}
                        </g>
                      )}

                      <g transform={RAISED}>
                        {/* Pelo do corpo que cai por cima da coxa e da espádua. */}
                        {[FRONT, HIND].map((spec, k) => (
                          <g key={k}>
                            <path d={spec.mass.skirt.band} fill={fur} />
                            <path d={spec.mass.skirt.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                          </g>
                        ))}
                        {head}
                        {/* O kesa do monge desce sobre a cabeça e os ombros do kasha caído e apaga o resto do fogo. */}
                        {s === 4 && (
                          <g className="kasha-kesa">
                            {/* A barra e as costuras entre os retalhos são o pano escuro de baixo que aparece. */}
                            <path d={KESA} fill="#4A2C12" stroke="#2A1808" strokeWidth={0.8} />
                            {KESA_PATCHES.map(({ d, tone }, i) => <path key={i} d={d} fill={KESA_TONES[tone]} />)}
                            <path d={KESA} fill={def.url('kasha-kesa')} />
                            <path d={KESA_STITCH} fill="none" stroke="#E0BC78" strokeWidth={0.35} strokeDasharray="1.4 1.2" opacity={0.4} />
                            <path d={KESA_CORNERS} fill="#7A3A1A" stroke="#2A1808" strokeWidth={0.4} />
                            <path d={KESA_FOLDS} fill="#1A0C02" opacity={0.4} />
                            <path d={KESA_CRESTS} fill="#F0D090" opacity={0.16} />
                            <path d={KESA_CREASE[0]} fill="none" stroke="#F0D090" strokeWidth={0.9} strokeLinecap="round" opacity={0.35} />
                            <path d={KESA_CREASE[1]} fill="none" stroke="#1A0C02" strokeWidth={1.6} strokeLinecap="round" opacity={0.4} />
                            <path d={KESA_LINING} fill="#C8A468" stroke="#2A1808" strokeWidth={0.4} />
                            <path d={KESA_LIGHT} fill="none" stroke="#F0D8A0" strokeWidth={1} strokeLinecap="round" opacity={0.45} />
                            {/* O anel (kan) de marfim com o cordão que passava pelo ombro do monge, agora frouxo. */}
                            <path d={`M${pt(KESA_RING_AT)}q-6 8 -2 16q4 6 10 4`} fill="none" stroke="#D8C090" strokeWidth={0.9} strokeLinecap="round" />
                            <circle cx={KESA_RING_AT[0]} cy={KESA_RING_AT[1]} r="3.4" fill="none" stroke="#2A1808" strokeWidth={2.4} />
                            <circle cx={KESA_RING_AT[0]} cy={KESA_RING_AT[1]} r="3.4" fill="none" stroke="#F0E6CC" strokeWidth={1.4} />
                          </g>
                        )}
                      </g>
                    </g>

                    {s < 4 && (
                      <g className="kasha-landing" transform={`translate(${FRONT.joints[2][0] - 14} 298)`} fill="#B8C4DC">
                        {LANDING.map(([dx, dy], i) => <circle key={i} r={0.9 - (i % 3) * 0.2} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} />)}
                        <ellipse rx="16" ry="2.6" fill="none" stroke="#B8C4DC" strokeWidth={0.6} />
                      </g>
                    )}
                    {s < 4 && (
                      <g className="kasha-scrape" transform={`translate(${FRONT.joints[2][0] - 22} 300)`} fill="none" strokeLinecap="round">
                        <path d={SCRAPE} stroke="#0A0806" strokeWidth={2} />
                        <path d={SCRAPE} stroke={GLOW} strokeWidth={0.6} />
                      </g>
                    )}
                    {/* Golpe: o "katsu!" do monge chega numa onda, as contas estalam no flanco e o fogo cospe faíscas. */}
                    {s < 4 && (
                      <g transform={`${RAISED} translate(${pt(strike)})`}>
                        <path className="kasha-spark" d="M352 186L355 197L366 200L355 203L352 214L349 203L338 200L349 197Z" fill="#FFF4D0" />
                        {PUFFS.map(([x, y, r], i) => <circle key={i} className="kasha-ripple" cx={x} cy={y} r={r} fill={def.url('kasha-smoke')} style={{ '--i': i + 1 } as CSSProperties} />)}
                        {/* No outro golpe, as sílabas do mantra chegam do monge e se queimam no flanco antes de sumir. */}
                        <g className="kasha-sutra">
                          {SUTRA_AT.map(([x, y], i) => <circle key={i} cx={x} cy={y - 6} r="6" fill={def.url('kasha-smoke')} style={{ '--i': i } as CSSProperties} />)}
                          {SUTRA.map((c, i) => (
                            <text key={i} x={SUTRA_AT[i][0]} y={SUTRA_AT[i][1]} fontSize="12" textAnchor="middle" fontFamily="serif" fill="#FFF4D0" stroke="#FF8A30" strokeWidth={0.6} style={{ '--i': i } as CSSProperties}>{c}</text>
                          ))}
                        </g>
                        {s >= 2 && (
                          <g className="kasha-scatter">
                            {SCATTER.map(([dx, dy], i) => <circle key={i} cx="348" cy="200" r="2.6" fill="#5A3A22" stroke={BEAD} strokeWidth={0.5} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} />)}
                          </g>
                        )}
                        <g className="kasha-beads">
                          <path d="M300 160Q340 180 360 230" fill="none" stroke="#3A2A1A" strokeWidth={0.6} />
                          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                            const [x, y] = at([[300, 160], [326, 170], [348, 196], [360, 230]], i / 7)
                            return <circle key={i} cx={x} cy={y} r="3" fill="#5A3A22" stroke={BEAD} strokeWidth={0.6} />
                          })}
                        </g>
                        <g fill="none" stroke="#FFD890" strokeLinecap="round">
                          {[0, 1, 2].map((i) => (
                            <ellipse key={i} className="kasha-ripple" cx="352" cy="200" rx={10 + i * 9} ry={7 + i * 7} strokeWidth={1.2 - i * 0.3} style={{ '--i': i } as CSSProperties} />
                          ))}
                        </g>
                        {SPARKS.map(([dx, dy, r], i) => (
                          <circle key={i} className="kasha-tuft" cx="352" cy="200" r={r} fill="#FFC860" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': '0deg' } as CSSProperties} />
                        ))}
                        {TUFTS.map(([dx, dy, turn], i) => (
                          <path key={i} className="kasha-tuft" d={`M350 ${196 + i * 2}q4 -3 9 -1q-3 2 -9 1Z M352 ${196 + i * 2}q3 -6 8 -6`} fill={fur} stroke="#8A6A50" strokeWidth={0.4}
                            style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg` } as CSSProperties} />
                        ))}
                      </g>
                    )}
                  </g>

                  {/* Remonta a cada faixa (key) para tocar uma vez o clarão da perda; a chave tem prefixo para não coincidir com a do evento ao lado. */}
                  {!lure && s > 0 && (
                    <g key={`falter${s}`} transform={RAISED} className="kasha-falter">
                      {FALTER.map(([x, y], i) => (
                        <g key={i} style={{ '--i': i } as CSSProperties}>
                          <circle cx={x} cy={y} r="14" fill={def.url('kasha-burst')} />
                          <circle cx={x} cy={y - 10} r="10" fill={def.url('kasha-smoke')} />
                          <circle cx={x + 4} cy={y - 22} r="1.2" fill="#FFD070" />
                        </g>
                      ))}
                    </g>
                  )}

                  {s === 4 && (
                    <g transform={RAISED}>
                      <g transform={`translate(0 ${LIFT})`}>
                        <ellipse cx="200" cy="297" rx="52" ry="9" fill="#06050A" opacity={0.4} filter={def.url('kasha-soft')} />
                        <path d={BROKEN_SPOKES} stroke="#1A0C06" strokeWidth={3} strokeLinecap="round" />
                        <path d={BROKEN_SPOKES} stroke="#5A3A20" strokeWidth={0.6} opacity={0.6} />
                        <path d={SPLINTERED} fill="none" stroke="#8A6A48" strokeWidth={0.5} />
                        <path d={BROKEN_RIM} fill="none" stroke="#1A0C06" strokeWidth={6} strokeLinecap="round" />
                        <path d={BROKEN_RIM} fill="none" stroke="#3A2A1A" strokeWidth={1.4} strokeDasharray="1 6" />
                        <ellipse cx="200" cy="295" rx="8" ry="4" fill="#2A1408" stroke="#140804" strokeWidth={0.8} />
                        <path className="kasha-coal" d="M156 296A46 9 0 0 1 176 288" fill="none" stroke={GLOW} strokeWidth={0.8} strokeDasharray="2 5" />
                        <circle className="kasha-smolder" cx="200" cy="288" r="10" fill={def.url('kasha-smoke')} style={{ '--i': 9 } as CSSProperties} />
                      </g>
                      <g fill="#6A6670" transform={`translate(0 ${LIFT})`}>
                        {ASH_RING.map(([x, y], i) => <path key={i} d={`M${x} ${y}l1.6 -.6l.8 1l-1.6 .6Z`} opacity={0.7} />)}
                      </g>
                      {DEPART.map(([x, y], i) => (
                        <g key={i} className="kasha-depart" style={{ '--i': i } as CSSProperties}>
                          <circle cx={x} cy={y} r="7" fill={def.url('kasha-hellfire')} />
                          <path d={`M${x} ${y + 3}C${x - 4} ${y} ${x - 2} ${y - 5} ${x} ${y - 10}C${x + 2} ${y - 5} ${x + 4} ${y} ${x} ${y + 3}Z`} fill="#C8F0FF" opacity={0.7} />
                        </g>
                      ))}
                      {/* O fogo apagado sobe em fumaça de onde ardia, e o chão molhado ainda chia. */}
                      {SMOLDER.map(([x, y, r], i) => (
                        <circle key={i} className="kasha-smolder" cx={x} cy={y + 60} r={r} fill={def.url('kasha-smoke')} style={{ '--i': i } as CSSProperties} />
                      ))}
                    </g>
                  )}
                </g>,
              )}
            </g>
          </Track>
            </g>
          )}
        </g>
      </svg>
    </DefsScope.Provider>
  )
}
