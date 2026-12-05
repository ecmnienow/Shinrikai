import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, dist, frame, noise, num, polar, pt, samples, STILL, type Pt } from './art'
import { Horn, LOWER_HORNS, Mandible, Skull } from './Dracolich'
import { claw, Dragon, fingerAt, FOLDED, wingThumb, FRONT_LIMB, HEAD_FIT, HIND_LIMB, SHOULDER, TAIL_HALF, TAIL_LEN, TAIL_PITCH, TAIL_REST, wingJoints, OPEN, type BonePart, type DragonEvent, type DragonLook, type WingPose } from './Dragon'
import { Graveyard } from './Graveyard'

const EDGE = '#3A3226'
const FAR_EDGE = '#1E1A13'
const SHADE = '#8A8066'
const LIGHT = '#F7F0DE'

const lerp = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const turn = ([x, y]: Pt, deg: number): Pt => {
  const r = (deg * Math.PI) / 180
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]
}
const oval = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}A${num(r)} ${num(r)} 0 1 0 ${num(x + r)} ${num(y)}A${num(r)} ${num(r)} 0 1 0 ${num(x - r)} ${num(y)}Z`

/**
 * Desenho de um osso: contorno (d), furos escuros, a sombra de um lado e o brilho do outro; c, axis e w (centro, sentido
 * e meia espessura) dizem como ele cai e deita no chão.
 */
type Art = { d: string; holes?: string; shade?: string; light?: string; c: Pt; axis: number; w: number }

// Osso longo de a até b com meia largura w nas pontas: diáfise mais fina no meio e as epífises em dois nós em cada ponta.
const long = (a: Pt, b: Pt, w: number): Art => {
  const deg = angleOf(a, b)
  const m = lerp(a, b, 0.5)
  const [nx, ny] = polar(1, deg + 90)
  const lit = nx + ny < 0 ? 1 : -1
  const off = (p: Pt, k: number, along = 0) => add(add(p, polar(k * w, deg + 90)), polar(along * w, deg))
  const P = (p: Pt, k: number, along = 0) => pt(off(p, k, along))
  const knobs = [a, b].flatMap((p, i) => [0.28, -0.28].map((k) => oval(off(p, k, i ? -0.12 : 0.12), w * 0.42))).join('')
  return {
    d: `M${P(a, 0.45, 0.3)}Q${P(m, 0.3)} ${P(b, 0.45, -0.3)}L${P(b, -0.45, -0.3)}Q${P(m, -0.3)} ${P(a, -0.45, 0.3)}Z${knobs}`,
    light: `M${P(a, 0.24 * lit, 0.8)}Q${P(m, 0.13 * lit)} ${P(b, 0.24 * lit, -0.8)}`,
    shade: `M${P(a, -0.22 * lit, 0.8)}Q${P(m, -0.12 * lit)} ${P(b, -0.22 * lit, -0.8)}`,
    c: m,
    axis: deg,
    w: w * 0.6,
  }
}

// Dois ossos lado a lado (rádio e ulna, tíbia e fíbula), afastados gap da linha entre as juntas.
const pair = (a: Pt, b: Pt, w1: number, w2: number, gap: number) => {
  const n = polar(gap, angleOf(a, b) + 90)
  const o = (p: Pt, k: number): Pt => [p[0] + n[0] * k, p[1] + n[1] * k]
  return [long(o(a, -1), o(b, -1), w2), long(o(a, 1), o(b, 1), w1)]
}

// Osso curvo ao longo da cúbica c, afinando da meia largura w0 até w1, com a cabeça redonda na raiz (costelas).
const tube = (c: Pt[], w0: number, w1: number): Art => {
  const side = (k: number) => samples(14).map((t) => {
    const [x, y] = at(c, t)
    const { nx, ny } = frame(c, t)
    const h = (w0 + (w1 - w0) * t) * k
    return pt([x + nx * h, y + ny * h])
  })
  return { d: `M${[...side(1), ...side(-1).reverse()].join('L')}Z${oval(c[0], w0 * 1.1)}`, light: `M${side(0.45).join('L')}`, shade: `M${side(-0.5).join('L')}`, c: at(c, 0.5), axis: angleOf(c[0], c[3]), w: Math.max(w0, 7) }
}

/**
 * Vértebra em c, no sentido deg: corpo de meio comprimento s e meia altura b, espinho neural de altura h para o lado
 * de -y, inclinado lean para +x, as articulações (zigapófises) avançando sobre as vizinhas, para a coluna ficar uma
 * corrente encaixada, e por baixo o arco hemal (chevron) ou a quilha do pescoço.
 */
const vertebra = (c: Pt, deg: number, s: number, h: number, chevron = 0, b = s * 0.55, lean = 0.35): Art => {
  const P = (x: number, y: number) => pt(add(c, turn([x, y], deg)))
  const spine = `M${P(-s * 0.55, -b * 0.5)}L${P(-s * 0.15 + h * lean, -b - h)}L${P(s * 0.15 + h * lean, -b - h * 0.92)}L${P(s * 0.6, -b * 0.5)}Z`
  const joints = `M${P(-s * 0.7, -b * 0.7)}L${P(-s * 1.45, -b * 1.25)}L${P(-s * 0.3, -b * 1.2)}ZM${P(s * 0.3, -b * 1.2)}L${P(s * 1.4, -b * 1.3)}L${P(s * 0.7, -b * 0.7)}Z`
  const arch = chevron ? `M${P(-s * 0.35, b * 0.5)}L${P(chevron * lean, b + chevron)}L${P(s * 0.45, b * 0.5)}Z` : ''
  return {
    d: `M${P(-s, -b)}L${P(s, -b)}Q${P(s * 1.35, 0)} ${P(s, b)}L${P(-s, b)}Q${P(-s * 1.35, 0)} ${P(-s, -b)}Z${spine}${joints}${arch}`,
    shade: `M${P(-s * 0.85, b * 0.4)}L${P(s * 0.85, b * 0.4)}`,
    light: `M${P(-s * 0.8, -b * 0.4)}L${P(s * 0.8, -b * 0.4)}M${P(-s * 0.1, -b * 0.8)}L${P(h * lean * 0.85, -b - h * 0.85)}`,
    c,
    axis: deg,
    w: b + chevron * 0.8 + 1,
  }
}

function Ossa({ art, far, fill }: { art: Art; far?: boolean; fill?: string }) {
  const edge = far ? FAR_EDGE : EDGE
  return (
    <g>
      <path d={art.d} fill={edge} stroke={edge} strokeWidth={1.8} strokeLinejoin="round" />
      <path d={art.d} fill={fill ?? `url(#bone-dragon-${far ? 'far' : 'near'})`} />
      {art.holes && <path d={art.holes} fill="#120D08" />}
      {art.shade && <path d={art.shade} fill="none" stroke={far ? '#4E473A' : SHADE} strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />}
      {art.light && !far && <path d={art.light} fill="none" stroke={LIGHT} strokeWidth={0.7} strokeLinecap="round" opacity={0.75} />}
    </g>
  )
}

/**
 * Osso solto: slot diz em que parte do Dragon ele vai (e, com isso, em que sistema está desenhado) e from, a faixa em
 * que ele cai (4: só na derrota).
 */
type Piece = { slot: string; draw: (s: number) => ReactNode; c: Pt; axis: number; w: number; from: number }
const ossa = (slot: string, art: Art, from = 4, far = false, fill?: string): Piece => ({ slot, draw: () => <Ossa art={art} far={far} fill={fill} />, c: art.c, axis: art.axis, w: art.w, from })
// Os três últimos de uma fileira de n caem um por faixa, do último (a 75%) ao antepenúltimo (a 25%); late atrasa uma faixa.
const fall = (i: number, n: number, late = 0) => Math.min(4, n - i + late)

// Coluna do dorso, da cernelha ao sacro, e do pescoço, da nuca à cernelha: as duas correm da cabeça para a cauda, porque
// a vértebra põe o espinho neural à esquerda do sentido da curva, e só nesse sentido a esquerda é o dorso.
const BACK: Pt[] = [[366, 170], [410, 146], [480, 144], [516, 190]]
const NECK: Pt[] = [[276, 96], [290, 128], [326, 156], [366, 172]]
const along = (c: Pt[], t: number): [Pt, number] => {
  const { tx, ty } = frame(c, t)
  return [at(c, t), (Math.atan2(ty, tx) * 180) / Math.PI]
}

// n vértebras encaixadas ao longo da cúbica c: o meio comprimento sai do espaço entre elas, para não sobrar vão.
const chain = (c: Pt[], n: number, make: (p: Pt, deg: number, s: number, t: number) => Art) => {
  const s = samples(20).slice(1).reduce((sum, t, i) => sum + dist(at(c, i / 20), at(c, t)), 0) / n / 2.3
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n
    const [p, deg] = along(c, t)
    return make(p, deg, s, t)
  })
}

// Caixa torácica: as costelas saem das vértebras e arqueiam para trás; o peito, sob a escápula, é o mais fundo e daí
// as costelas encurtam e se inclinam para trás, e o ventre sobe até a bacia. As do lado de lá ficam um pouco atrás e
// acima, na sombra.
const RIB_T = Array.from({ length: 11 }, (_, i) => 0.08 + i * 0.058)
const ribEnd = (i: number, q: Pt, k: number): Pt => [q[0] - 12 + i * 2.4, q[1] + (248 - 46 * (i / 10) ** 1.6 - q[1]) * k]
const rib = (i: number, shift: Pt, k: number) => {
  const q = add(at(BACK, RIB_T[i]), shift)
  const end = ribEnd(i, q, k)
  const len = end[1] - q[1]
  return tube([q, add(q, [12, len * 0.3]), add(q, [8, len * 0.72]), end], 3 * k, 1.3)
}
// Esterno em quilha, mais fundo na frente e subindo rente às pontas das costelas, lâmina do ílio com a fenda e a
// crista, e a escápula: placa larga deitada nas costelas, com a espinha ao comprido.
const STERNUM: Art = { d: 'M372 245C392 249 414 241 432 231Q442 228 438 237Q420 253 394 258Q376 258 369 251Q366 245 372 245Z', light: 'M376 248Q404 248 430 234', shade: 'M376 255Q404 254 432 240', c: [404, 246], axis: 0, w: 5 }
// Ventre aberto atrás do peito: as gastrálias penduradas do fim do esterno à ponta do púbis.
const BELLY: Pt[] = [[438, 238], [450, 246], [462, 244], [470, 234]]
const ILIUM: Art = { d: 'M474 174Q484 160 506 158Q530 156 540 168Q542 180 528 184Q514 186 506 194Q500 204 490 202Q480 196 474 174Z', holes: 'M506 170Q518 164 530 170Q520 176 506 170Z', light: 'M480 170Q494 160 514 160Q530 160 538 168', shade: 'M486 196Q500 194 510 186Q522 182 534 180', c: [508, 178], axis: 0, w: 22 }
const SCAPULA: Art = { d: 'M376 144Q396 136 416 144Q410 164 394 182Q382 196 370 194Q362 186 368 172Q372 158 376 144Z', light: 'M380 144Q396 138 412 145', shade: 'M372 188L404 146', c: [390, 168], axis: -63, w: 12 }

const TORSO: Piece[] = [
  ...RIB_T.map((_, i) => ossa('back', rib(i, [7, -4], 0.94), fall(i, 11), true)),
  ...chain(BACK, 16, (p, deg, s, t) => vertebra(p, deg, s, 26 - 16 * t, 0, s * 0.7)).map((art) => ossa('torso', art)),
  ossa('torso', ILIUM),
  ossa('torso', long([490, 202], [468, 232], 6)),
  ossa('torso', long([508, 200], [532, 226], 5)),
  ...RIB_T.map((_, i) => ossa('torso', rib(i, [0, 0], 1), fall(i, 11, 1))),
  ossa('torso', STERNUM),
  ...Array.from({ length: 5 }, (_, i) => at(BELLY, 0.1 + i * 0.2)).map((p, i) => ossa('torso', long(p, add(p, [8, -4]), 3), fall(i, 5))),
]

// Pescoço: corrente de vértebras como a da cauda, mas maiores, grossas e engrossando para a cernelha, com o espinho
// alto inclinado para o corpo e a quilha por baixo.
const NECK_BONES: Piece[] = chain(NECK, 9, (p, deg, s, t) => vertebra(p, deg, s, s * (1.3 + 0.5 * t), s * 0.6, s * (1.1 + 0.4 * t), 0.3)).map((art) => ossa('neck', art))

// Cabeça, no sistema dela (antes do HEAD_FIT): os chifres de cima são os do dragão, que caem a 50% (o de cá) e a 25%.
const UP_FAR: Pt[] = [[262, 80], [282, 60], [302, 48], [318, 24]]
const UP_NEAR: Pt[] = [[274, 84], [300, 64], [330, 54], [354, 30]]
const HEAD: Piece[] = [
  { slot: 'head', draw: () => <Horn spine={UP_FAR} width={6.5} shade />, c: [296, 50], axis: -55, w: 4, from: 3 },
  { slot: 'head', draw: (s) => <Skull s={s} />, c: [216, 100], axis: 0, w: 18, from: 4 },
  { slot: 'head', draw: () => <Horn spine={LOWER_HORNS[1][0]} width={LOWER_HORNS[1][1]} />, c: [312, 108], axis: 20, w: 4, from: 3 },
  { slot: 'head', draw: () => <Horn spine={UP_NEAR} width={8} />, c: [316, 56], axis: -50, w: 5, from: 2 },
  { slot: 'jaw', draw: () => <Mandible />, c: [222, 128], axis: 0, w: 8, from: 4 },
]

// Cauda: três vértebras encaixadas por vértebra do Dragon (no sistema dela, +x para a ponta), afinando até a ponta, e
// a lâmina de osso; cai da ponta para a base, um trecho por faixa.
const SPADE: Art = { d: 'M-3 -2.5C5 -6 10 -12 14 -16C15 -8 20 -3 30 0C20 3 15 8 14 16C10 12 5 6 -3 2.5Z', holes: 'M8 -3.5Q12 -7 15 -2.5Q11 -1.5 8 -3.5ZM8 3.5Q12 7 15 2.5Q11 1.5 8 3.5Z', shade: 'M2 1L26 0.5', c: [12, 0], axis: 0, w: 5 }
const TAIL: Piece[] = TAIL_LEN.flatMap((len, k) => {
  const h = TAIL_HALF[k]
  const s = len / 6 / 1.15
  const bones = [1, 3, 5].map((x) => ossa(`tail${k}`, vertebra([(len * x) / 6, 0], 0, s, h * 0.35 + 1.5, h * 0.25 + 1, s * (0.3 + (0.3 * h) / TAIL_HALF[0])), fall(k, 10)))
  if (k < TAIL_LEN.length - 1) return bones
  return [...bones, { slot: `tail${k}`, draw: () => <g transform={`translate(${num(len)} 0)`}><Ossa art={SPADE} /></g>, c: [len + 12, 0], axis: 0, w: 5, from: 1 }]
})

/**
 * Pata, cada osso no grupo do osso do Dragon que o leva: 0, úmero ou fêmur; 1, rádio e ulna ou tíbia e fíbula (com a
 * patela no joelho); 2, os metapodiais; 3, as falanges e as garras. A mão de lá perde os dedos a 25%.
 */
// Pata: no punho (ou jarrete) o bloco do carpo (ou tarso) e, atrás, o calcanhar; o metatarso em feixe; os dedos de
// falanges com nós, a primeira descendo do nó erguido e as duas da ponta deitadas no chão até as garras; e a espora na
// ponta do calcanhar.
const legOf = ({ rest: r, digits, claws, spur }: typeof FRONT_LIMB, part: BonePart): Piece[] => {
  const far = part.startsWith('far')
  const hind = part.endsWith('ind')
  const toes = part === 'farFront' ? 3 : 4
  const n = polar(1, angleOf(r[2], r[3]) + 90)
  const o = (p: Pt, k: number): Pt => [p[0] + n[0] * k, p[1] + n[1] * k]
  const patella: Art = { d: oval(add(r[1], [-5, -2]), 3.6), c: add(r[1], [-5, -2]), axis: 0, w: 3.6 }
  const block = (c: Pt, size: number): Art => ({ d: oval(c, size), c, axis: 0, w: size })
  const ankle = lerp(r[2], r[3], 0.1)
  const nailOf = ([x, y, size]: number[], dir = 1): Art => ({ d: claw([x, y, size], dir), c: [x - size * 0.7 * dir, y + size * 0.2], axis: 0, w: size * 0.4 })
  return [
    // Cintura da frente (só a pata de cá): a escápula sobre as costelas e o pescoço, e o coracoide descendo ao peito.
    ...(part === 'front' ? [ossa('front-1', SCAPULA), ossa('front-1', long([366, 190], [356, 214], 5))] : []),
    ossa(`${part}0`, long(r[0], r[1], hind ? 12 : 9.5), 4, far),
    ...pair(r[1], r[2], hind ? 6.5 : 5.5, 4, hind ? 3 : 2.6).map((art) => ossa(`${part}1`, art, 4, far)),
    ...(hind ? [ossa(`${part}1`, patella, 4, far)] : []),
    ossa(`${part}2`, long(o(ankle, -3), [spur[0], spur[1]], hind ? 4.5 : 3), 4, far),
    ossa(`${part}2`, nailOf(spur, -1), 4, far, 'url(#dragon-claw)'),
    ...[-2.8, 0, 2.8].map((k) => ossa(`${part}2`, long(o(lerp(r[2], r[3], 0.18), k), o(r[3], k * 0.6), 3.6), 4, far)),
    ...[-2.6, 2.6].map((k) => ossa(`${part}2`, block(o(ankle, k), hind ? 3.6 : 3.2), 4, far)),
    ...digits.flatMap(([base, tip], i) => {
      const a: Pt = [lerp(base, tip, 0.38)[0], tip[1] - 0.8]
      const b = lerp(a, tip, 0.5)
      return [
        ossa(`${part}3`, long(base, a, 4), toes, far),
        ossa(`${part}3`, long(a, b, 3.5), toes, far),
        ossa(`${part}3`, long(b, tip, 3), toes, far),
        ossa(`${part}3`, nailOf(claws[i]), toes, far, 'url(#dragon-claw)'),
      ]
    }),
  ]
}

// Ossos da asa, só para o desmonte e a montagem (no corpo, a asa é a do Dragon): úmero, antebraço, os quatro dedos em
// três falanges cada e a garra do polegar, nas curvas e espessuras do Dragon (a meia largura dele mais o contorno largo
// que ele dá à asa de ossos, que aqui o Ossa não dá), com o nó de cada junta na raiz. Recolhida, como fica na penúltima
// faixa, de onde ele desmonta.
const RIM = 0.8
const wingOf = (slot: string, far: boolean, pose: WingPose = FOLDED): Piece[] => {
  const { elbow, wrist, tips } = wingJoints(pose)
  const cuts = [0, 0.38, 0.7, 1]
  const straight = (a: Pt, b: Pt) => [a, lerp(a, b, 1 / 3), lerp(a, b, 2 / 3), b]
  const phalanx = (tip: Pt, u0: number, u1: number) => [0, 1, 2, 3].map((k) => fingerAt(wrist, tip, u0 + ((u1 - u0) * k) / 3))
  const thumb: Art = { d: wingThumb(wrist), c: add(wrist, [-10, -5]), axis: 0, w: 3 }
  return [
    ossa(slot, tube(straight(SHOULDER, elbow), 4.6 + RIM, 3.4 + RIM), 4, far),
    ossa(slot, tube(straight(elbow, wrist), 3.6 + RIM, 2.8 + RIM), 4, far),
    ...tips.flatMap((tip) => [0, 1, 2].map((j) => ossa(slot, tube(phalanx(tip, cuts[j], cuts[j + 1]), 2.6 - 2 * cuts[j] + RIM, 2.6 - 2 * cuts[j + 1] + RIM), 4, far))),
    ossa(slot, thumb, 4, far, 'url(#dragon-claw)'),
  ]
}

// Na ordem do desenho, do fundo para a frente.
const PIECES: Piece[] = [
  ...wingOf('farWing', true), ...legOf(FRONT_LIMB, 'farFront'), ...legOf(HIND_LIMB, 'farHind'), ...TAIL, ...TORSO,
  ...wingOf('wing', false), ...NECK_BONES, ...HEAD, ...legOf(HIND_LIMB, 'hind'), ...legOf(FRONT_LIMB, 'front'),
]
// Na subida da isca as asas se montam abertas, como no primeiro quadro do Dragon.
const WINGS = PIECES.filter((p) => /[wW]ing$/.test(p.slot))
const WINGS_OPEN = [...wingOf('farWing', true, OPEN), ...wingOf('wing', false, OPEN)]
const RISING = PIECES.map((p) => WINGS_OPEN[WINGS.indexOf(p)] ?? p)
// Ossos no corpo agora, para os que caem partirem de onde estão (ver placed). upTo: até que faixa ainda vão no corpo.
const LIVE = new Map<Piece, SVGGElement>()
const draw = (slot: string, s: number, upTo = s) => PIECES.filter((p) => p.slot === slot && p.from > upTo).map((p, i) => (
  <g key={i} ref={(el) => (el ? LIVE.set(p, el) : LIVE.delete(p))}>{p.draw(s)}</g>
))

// Onde fica, no desenho todo, o sistema de cada parte: cabeça (o mesmo HEAD_FIT do Dragon), vértebras da cauda em pé e
// as partes do lado de lá, deslocadas como no Dragon.
const OFFSET: Record<string, Pt> = { farFront: [24, -3], farHind: [32, -4], farWing: [18, -6] }
const placeOf = (slot: string) => {
  if (slot === 'head' || slot === 'jaw') return { tf: HEAD_FIT, map: ([x, y]: Pt): Pt => [(x - 284) * 0.72 + 272, (y - 104) * 0.72 + 92], rot: 0, k: 0.72 }
  const tail = /^tail(\d)$/.exec(slot)
  if (tail) {
    const k = Number(tail[1])
    return { tf: `translate(${pt(TAIL_REST[k])}) rotate(${num(TAIL_PITCH[k])})`, map: (p: Pt) => add(TAIL_REST[k], turn(p, TAIL_PITCH[k])), rot: TAIL_PITCH[k], k: 1 }
  }
  const o = OFFSET[slot.replace(/-?\d$/, '')] ?? [0, 0]
  return { tf: `translate(${pt(o)})`, map: (p: Pt) => add(p, o), rot: 0, k: 1 }
}

const GROUND = 306

/**
 * Onde o osso está ao cair: a matriz dele no desenho, lida ainda no corpo (o DOM é o da faixa anterior quando a pilha
 * monta), com a pose, a inclinação e o passo daquele instante; sem ela, a pose em pé (placeOf).
 */
const placed = (p: Piece) => {
  // As asas o Dragon desenha sozinho: o osso vai no sistema da asa que ele marca.
  const el = LIVE.get(p) ?? (LIVE.values().next().value?.closest('svg.dragon')?.querySelector<SVGGElement>(`[data-wing="${p.slot}"]`) ?? undefined)
  const root = el?.closest<SVGSVGElement>('svg.dragon')?.getScreenCTM()
  const own = el?.getScreenCTM()
  if (root && own) {
    const m = root.inverse().multiply(own)
    return { tf: `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(3)).join(' ')})`, c: [m.a * p.c[0] + m.c * p.c[1] + m.e, m.b * p.c[0] + m.d * p.c[1] + m.f] as Pt, rot: (Math.atan2(m.b, m.a) * 180) / Math.PI, k: Math.hypot(m.a, m.b) }
  }
  const { tf, map, rot, k } = placeOf(p.slot)
  return { tf: `translate(-24 0) ${tf}`, c: add(map(p.c), [-24, 0]), rot, k }
}

/**
 * Ossos caindo de onde estão em pé até o chão, girando até deitar e quicando (o index.css anima). Soltos em vida
 * (speed), correm para trás com o chão e somem; na derrota ficam no chão.
 */
// Como a pilha entra: parada já no chão, caindo, ou do chão até o esqueleto (a queda ao contrário).
type Entry = 'still' | 'fall' | 'rise'

function Pile({ pieces, s, speed, mode = 'fall' }: { pieces: Piece[]; s: number; speed?: number; mode?: Entry }) {
  const [spots] = useState(() => pieces.map(placed))
  return (
    <g>
      {pieces.map((p, i) => {
        const { tf, c: [cx, cy], rot, k } = spots[i]
        const a = (((p.axis + rot) % 180) + 180) % 180
        const dy = Math.max(0, GROUND - p.w * k - cy)
        const [dur, delay] = mode === 'still' ? [0, 0] : [0.35 + Math.sqrt(dy) / 22, noise(i + 3) * 0.6 + (mode === 'rise' ? DIVE : 0)]
        const style = { transformOrigin: `${num(cx)}px ${num(cy)}px`, '--dx': `${num((noise(i + 1) - 0.5) * 90)}px`, '--dy': `${num(dy)}px`, '--turn': `${num((a <= 90 ? -a : 180 - a) + (noise(i + 7) - 0.5) * 14)}deg`, '--dur': `${num(dur)}s`, '--delay': `${num(delay)}s` } as CSSProperties
        const bone = <g className={mode === 'rise' ? 'bone-fall bone-rise' : 'bone-fall'} style={style}><g transform={tf}>{p.draw(s)}</g></g>
        if (speed === undefined) return <g key={i}>{bone}</g>
        return <g key={i} className="bone-slide" style={{ '--slide': `${num(speed * 1.6)}px`, '--start': `${num(delay + dur + 0.2)}s` } as CSSProperties}>{bone}</g>
      })}
    </g>
  )
}

// Derrota: desmontam os ossos que ainda estavam no corpo, de onde estavam; a cabeça e as patas que já tinham caído nas
// faixas finais (late) ficam onde estão.
function Collapse({ late }: { late: number }) {
  const [pieces] = useState(() => PIECES.filter((p) => p.from === 4 && !(late > 0 && HIND_BONES.includes(p)) && !(late === 2 && (p.slot === 'head' || p.slot === 'jaw'))))
  return <Pile pieces={pieces} s={4} />
}

/**
 * Espírito que anima os ossos, em volta de (0, 0): chama fantasma em gota, com a ponta torcendo para trás (os três
 * quadros têm os mesmos comandos, para o SMIL deformar) sobre um brilho difuso dela, uma chama mais clara dentro, o
 * núcleo branco embaixo, dois olhos fundos que dizem que ele está vivo, fiapos girando em volta e faíscas subindo.
 */
const WISP = [
  'M0 14C-12 14 -17 4 -15 -6C-13 -16 -6 -22 -2 -32C1 -40 6 -46 14 -52C10 -42 12 -34 14 -26C17 -16 16 -4 12 4C9 10 5 14 0 14Z',
  'M0 14C-12 14 -18 5 -16 -5C-14 -15 -8 -22 -5 -33C-3 -41 0 -48 6 -56C6 -45 10 -36 13 -27C16 -17 16 -4 12 4C9 10 5 14 0 14Z',
  'M0 14C-12 14 -16 3 -14 -7C-12 -17 -4 -23 0 -31C4 -39 10 -44 19 -48C13 -40 13 -32 15 -24C17 -14 16 -3 12 4C9 10 5 14 0 14Z',
]
const SPARKS: [number, number, number][] = [[-8, 1.6, 0], [5, 1.2, 0.7], [10, 1.8, 1.3], [-2, 1, 1.9], [-12, 1.3, 2.4]]
function Flame({ fill, tf, dur, glow }: { fill: string; tf?: string; dur: string; glow?: boolean }) {
  return (
    <path d={WISP[0]} fill={fill} transform={tf} filter={glow ? 'url(#bone-dragon-blur)' : undefined} opacity={glow ? 0.7 : 1}>
      {!STILL && <animate attributeName="d" values={[...WISP, WISP[0]].join(';')} dur={dur} repeatCount="indefinite" />}
    </path>
  )
}
function Spirit() {
  return (
    <g>
      <circle r={34} fill="url(#bone-dragon-core)" opacity={0.55}>
        {!STILL && <animate attributeName="r" values="30;38;30" dur="2.2s" repeatCount="indefinite" />}
      </circle>
      <g fill="none" stroke="#9CF78A" strokeLinecap="round" opacity={0.5}>
        <path d="M-20 6C-26 -8 -18 -26 -4 -34" strokeWidth={1.2} strokeDasharray="10 30">
          {!STILL && <animate attributeName="stroke-dashoffset" values="0;-40" dur="1.8s" repeatCount="indefinite" />}
        </path>
        <path d="M18 10C26 -2 22 -22 10 -30" strokeWidth={0.9} strokeDasharray="8 26">
          {!STILL && <animate attributeName="stroke-dashoffset" values="0;-34" dur="2.4s" repeatCount="indefinite" />}
        </path>
      </g>
      <Flame fill="#5EDC6A" tf="scale(1.18)" dur="1.4s" glow />
      <Flame fill="url(#bone-dragon-wisp)" dur="1.4s" />
      <Flame fill="#B8FFA8" tf="translate(0 6) scale(.62)" dur="1.1s" />
      <ellipse cy={7} rx={4.6} ry={5.4} fill="#F2FFEC" filter="url(#bone-dragon-blur-soft)">
        {!STILL && <animate attributeName="ry" values="5.4;4.4;5.4" dur="0.9s" repeatCount="indefinite" />}
      </ellipse>
      <path d="M-7.5 -9C-6 -10 -3.5 -9 -2.4 -6.6C-4.2 -5.6 -6.6 -6.2 -7.5 -9ZM7.5 -9C6 -10 3.5 -9 2.4 -6.6C4.2 -5.6 6.6 -6.2 7.5 -9Z" fill="#0B3A18" opacity={0.8} />
      {SPARKS.map(([x, r, delay], k) => (
        <circle key={k} cx={x} cy={0} r={r} fill="#DFFFD0" opacity={STILL ? 0.6 : 0}>
          {!STILL && <animate attributeName="cy" values="4;-58" dur="2.6s" begin={`${-delay}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="opacity" values="0;0.9;0" dur="2.6s" begin={`${-delay}s`} repeatCount="indefinite" />}
        </circle>
      ))}
    </g>
  )
}

/**
 * O mesmo espírito solto, na isca: serpente de fumaça enrolada em S sobre a ossada, com a cauda sumindo nos ossos. O
 * contorno sai da espinha (SOUL), afinando até a cauda e com a crina em dentes no dorso; cada quadro ondula a espinha
 * com uma onda que corre da cabeça para a cauda (parada na cabeça), sempre com os mesmos comandos para o SMIL deformar.
 */
const SOUL: Pt[][] = [
  [[318, 128], [362, 104], [440, 88], [452, 150]],
  [[452, 150], [462, 206], [372, 206], [392, 250]],
  [[392, 250], [396, 276], [416, 292], [436, 302]],
]
const soulAt = (t: number) => {
  const k = Math.min(2, Math.floor(t * 3))
  return { p: at(SOUL[k], t * 3 - k), ...frame(SOUL[k], t * 3 - k) }
}
const WAVES = 6
// Fina na nuca, para a cabeça cobrir a emenda, e afinando até a cauda.
const girth = (t: number) => (13 * (1 - t) ** 0.7 + 1) * Math.min(1, 0.6 + t * 5)
// Labaredas da crina até o meio do corpo, com a face íngreme para a cauda.
const mane = (t: number) => t < 0.6 ? 14 * (1 - t / 0.6) * ((t / 0.06) % 1) ** 3 : 0
const soulPt = (t: number, off: number, f: number): Pt => {
  const { p, nx, ny } = soulAt(t)
  const d = off + 8 * t * Math.sin(2 * Math.PI * (2.2 * t - f / WAVES))
  return [p[0] + nx * d, p[1] + ny * d]
}
const line = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
const waves = (draw: (f: number) => string) => Array.from({ length: WAVES + 1 }, (_, f) => draw(f % WAVES))
const SPINE = samples(160)
const SOUL_BODY = waves((f) => `${line([...SPINE.map((t) => soulPt(t, -girth(t) - mane(t), f)), ...[...SPINE].reverse().map((t) => soulPt(t, girth(t), f))])}Z`)
const SOUL_STRANDS = [-0.7, -0.3, 0.1, 0.45, 0.75].map((k) => waves((f) => line(SPINE.filter((_, i) => i % 4 === 0).map((t) => soulPt(t, k * girth(t), f)))))
// Fiapos de fumaça que saem pelos lados e se enrolam para a cauda (lado -1 é o dorso).
const SOUL_CURLS = [[0.16, 1], [0.3, -1], [0.38, 1], [0.52, -1], [0.62, 1], [0.74, -1], [0.84, 1]].map(([t, side]) =>
  waves((f) => {
    const [a, b, c, d] = [0, 0.03, 0.06, 0.08].map((dt, k) => soulPt(t + dt, side * (girth(t) + [0, 14, 18, 8][k]), f))
    return `M${pt(a)}C${pt(b)} ${pt(c)} ${pt(d)}`
  }))
const SOUL_NECK = soulAt(0)
const SOUL_TAIL = SOUL[2][3]
const Wave = ({ d }: { d: string[] }) => !STILL && <animate attributeName="d" values={d.join(';')} dur="2.4s" repeatCount="indefinite" />

// Cabeça virada para a esquerda, de boca entreaberta, com a nuca em (0, 0) no começo da espinha.
const SOUL_SKULL = 'M6 -9C-2 -14 -14 -15 -24 -11C-32 -8 -42 -8 -52 -6C-56 -5 -58 -2 -56 0C-48 1 -36 0 -26 2C-16 3 -6 5 4 8C12 4 12 -5 6 -9Z'
const SOUL_JAW = 'M-6 5C-18 8 -32 10 -48 14C-44 18 -30 18 -18 15C-10 13 -4 11 2 9Z'
function SoulHead() {
  return (
    <g strokeLinejoin="round">
      {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values="0;-5;0" dur="3.2s" repeatCount="indefinite" />}
      <path d={`${SOUL_SKULL}${SOUL_JAW}`} fill="#5EDC6A" opacity={0.7} filter="url(#bone-dragon-haze)" />
      <g fill="none" stroke="#9CF78A" strokeLinecap="round" opacity={0.5}>
        <path d="M2 -6C14 -14 26 -12 40 -20M4 0C18 -4 30 2 44 -4M0 6C12 8 22 14 34 12" strokeWidth={1.4} strokeDasharray="14 10">
          {!STILL && <animate attributeName="stroke-dashoffset" values="0;-24" dur="1.2s" repeatCount="indefinite" />}
        </path>
      </g>
      <path d="M-18 -12C-12 -26 0 -36 24 -40C8 -32 -2 -24 -8 -10ZM-10 -10C-2 -20 12 -24 34 -22C18 -18 6 -14 0 -7ZM-4 6C4 12 14 14 24 12C14 10 6 6 2 2Z" fill="#B8FFA8" fillOpacity={0.55} stroke="#DFFFD0" strokeWidth={0.7} strokeOpacity={0.7} />
      <path d={SOUL_JAW} fill="#35C25E" fillOpacity={0.7} stroke="#CFFFC0" strokeWidth={0.6} strokeOpacity={0.6} />
      <path d="M-46 3C-34 6 -22 8 -10 8" stroke="#F2FFEC" strokeWidth={2.4} strokeLinecap="round" opacity={0.8} filter="url(#bone-dragon-blur-soft)" />
      <path d={SOUL_SKULL} fill="#7CF07E" fillOpacity={0.55} stroke="#DFFFD0" strokeWidth={0.8} strokeOpacity={0.75} />
      <path d="M-50 0l2 4l2 -4M-44 0.5l2 4l2 -4M-38 1l2 4l2 -4M-46 13l2 -4l2 4M-40 12l2 -4l2 4" fill="#F2FFEC" opacity={0.8} />
      <path d="M-34 -10C-30 -18 -22 -20 -14 -19C-20 -16 -24 -13 -26 -10Z" fill="#B8FFA8" fillOpacity={0.75} />
      <ellipse cx={-25} cy={-7} rx={9} ry={4.5} fill="#DFFFD0" filter="url(#bone-dragon-blur)" />
      <path d="M-32 -7C-28 -11 -21 -11 -17 -9C-22 -6 -27 -5 -32 -7Z" fill="#FFFFFF" />
      <circle cx={-53} cy={-3} r={1.2} fill="#0B3A18" opacity={0.6} />
      <g fill="none" stroke="#CFFFC0" strokeLinecap="round" opacity={0.65}>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="0 -54 0;6 -54 0;0 -54 0" dur="2.6s" repeatCount="indefinite" />}
        <path d="M-54 -1C-50 14 -34 26 -6 30C10 32 22 28 30 22M-52 -5C-44 -20 -26 -28 -4 -26" strokeWidth={1} />
        <path d="M-34 17C-32 26 -26 32 -16 34M-26 16C-24 22 -20 26 -12 27" strokeWidth={0.7} />
      </g>
    </g>
  )
}
// Baforadas de fumaça soltas pelos lados do corpo, que sobem, incham e se desfazem; uma em cada duas solta um fiapo enrolado.
const SMOKE = Array.from({ length: 22 }, (_, k) => {
  const t = (k + noise(k)) / 22
  return { p: soulPt(t, (k % 2 ? 1 : -1) * (girth(t) + 4 + noise(k + 40) * 10), 0), r: 6 + noise(k + 80) * 8, dur: `${num(3 + noise(k + 120) * 2)}s`, begin: `${num(-noise(k + 160) * 4)}s` }
})
const MIST = [[0, 50, 10], [-30, 80, 14], [26, 110, 18]]
// Encolhido em volta da ponta da cauda, que segue nos ossos.
const SOUL_FIT = `translate(${pt(SOUL_TAIL)}) scale(.8) translate(${-SOUL_TAIL[0]} ${-SOUL_TAIL[1]})`
function Soul() {
  return (
    <g transform={SOUL_FIT}>
      {MIST.map(([dx, rx, ry], k) => (
        <ellipse key={k} cx={SOUL_TAIL[0] + dx} cy={SOUL_TAIL[1] - 4} rx={rx} ry={ry} fill="#3DC862" opacity={0.25} filter="url(#bone-dragon-haze)">
          {!STILL && <animate attributeName="opacity" values="0.25;0.5;0.25" dur={`${3 + k}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="rx" values={`${rx};${rx * 1.2};${rx}`} dur={`${4 + k}s`} repeatCount="indefinite" />}
        </ellipse>
      ))}
      <g fill="#4FD86A" filter="url(#bone-dragon-haze)">
        {SMOKE.map(({ p, r, dur, begin }, k) => (
          <circle key={k} cx={p[0]} cy={p[1]} r={r} opacity={STILL ? 0.25 : 0}>
            {!STILL && <animate attributeName="cy" values={`${num(p[1])};${num(p[1] - 30)}`} dur={dur} begin={begin} repeatCount="indefinite" />}
            {!STILL && <animate attributeName="r" values={`${num(r)};${num(r * 2.4)}`} dur={dur} begin={begin} repeatCount="indefinite" />}
            {!STILL && <animate attributeName="opacity" values="0;0.6;0" dur={dur} begin={begin} repeatCount="indefinite" />}
          </circle>
        ))}
      </g>
      <path d={SOUL_BODY[0]} fill="#3DC862" opacity={0.5} filter="url(#bone-dragon-haze)"><Wave d={SOUL_BODY} /></path>
      <path d={SOUL_BODY[0]} fill="url(#bone-dragon-smoke)" filter="url(#bone-dragon-blur-soft)"><Wave d={SOUL_BODY} /></path>
      <g fill="none" stroke="#DFFFD0" strokeLinecap="round">
        {SOUL_STRANDS.map((d, k) => <path key={k} d={d[0]} strokeWidth={0.6 + (k % 2) * 0.5} opacity={0.2 + (k % 3) * 0.12}><Wave d={d} /></path>)}
      </g>
      <g fill="none" stroke="#9CF78A" strokeLinecap="round" strokeWidth={2} opacity={0.6} filter="url(#bone-dragon-blur-soft)">
        {SOUL_CURLS.map((d, k) => (
          <path key={k} d={d[0]} strokeDasharray="18 30">
            <Wave d={d} />
            {!STILL && <animate attributeName="stroke-dashoffset" values="0;-48" dur={`${1.6 + (k % 3) * 0.4}s`} repeatCount="indefinite" />}
          </path>
        ))}
      </g>
      {[0.12, 0.28, 0.44, 0.6, 0.76].map((t, k) => {
        const [x, y] = soulPt(t, 0, 0)
        return (
          <circle key={k} cx={x} cy={y} r={1.5} fill="#DFFFD0" opacity={STILL ? 0.6 : 0}>
            {!STILL && <animate attributeName="cy" values={`${num(y)};${num(y - 44)}`} dur="2.6s" begin={`${-k * 0.5}s`} repeatCount="indefinite" />}
            {!STILL && <animate attributeName="opacity" values="0;0.9;0" dur="2.6s" begin={`${-k * 0.5}s`} repeatCount="indefinite" />}
          </circle>
        )
      })}
      <g fill="none" stroke="#B8FFA8" strokeWidth={1.2} strokeLinecap="round">
        {SMOKE.filter((_, k) => k % 2 === 0).map(({ p, dur, begin }, k) => (
          <path key={k} d={`M${pt(p)}c5 -7 14 -6 15 1s-8 9 -11 3`} opacity={STILL ? 0.3 : 0}>
            {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;6 -28" dur={dur} begin={begin} repeatCount="indefinite" />}
            {!STILL && <animate attributeName="opacity" values="0;0.55;0" dur={dur} begin={begin} repeatCount="indefinite" />}
          </path>
        ))}
      </g>
      <g transform={`translate(${pt(SOUL_NECK.p)}) rotate(${num(angleOf([0, 0], [SOUL_NECK.tx, SOUL_NECK.ty]))}) scale(1.5)`}><SoulHead /></g>
    </g>
  )
}

// O espírito preso na caixa torácica, mais fraco a cada faixa.
const GLOW = [1, 0.8, 0.6, 0.35]
const Core = ({ s }: { s: number }) => <g transform="translate(430 204) scale(.72)" opacity={GLOW[s]}><Spirit /></g>

// Ossos das patas de trás, que caem juntos quando ele para (late) e ficam no chão até o fim.
const HIND_BONES = PIECES.filter((p) => /^(far)?[hH]ind\d$/.test(p.slot) && p.from > 3)

// Fundo: os degradês dos ossos, o cemitério e os ossos que caem nesta faixa (por trás do corpo).
function Defs() {
  return (
    <defs>
      <linearGradient id="bone-dragon-near" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F0E8D2" />
        <stop offset=".5" stopColor="#D3C9AB" />
        <stop offset="1" stopColor="#A2987B" />
      </linearGradient>
      <linearGradient id="bone-dragon-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9C947D" />
        <stop offset="1" stopColor="#5E5848" />
      </linearGradient>
      <filter id="bone-dragon-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
      <filter id="bone-dragon-haze" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
      <filter id="bone-dragon-blur-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1" /></filter>
      <linearGradient id="bone-dragon-wisp" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#7CF07E" stopOpacity={0.95} />
        <stop offset=".6" stopColor="#35C25E" stopOpacity={0.75} />
        <stop offset="1" stopColor="#1B7A3A" stopOpacity={0} />
      </linearGradient>
      <linearGradient id="bone-dragon-smoke" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="306">
        <stop offset="0" stopColor="#A6FF9A" stopOpacity={0.6} />
        <stop offset=".6" stopColor="#3DC862" stopOpacity={0.35} />
        <stop offset="1" stopColor="#1B7A3A" stopOpacity={0} />
      </linearGradient>
      <radialGradient id="bone-dragon-core">
        <stop offset="0" stopColor="#DFFFD0" />
        <stop offset=".35" stopColor="#6BE07A" stopOpacity={0.7} />
        <stop offset="1" stopColor="#1B5E27" stopOpacity={0} />
      </radialGradient>
    </defs>
  )
}

function Scene({ s, speed, late }: { s: number; speed: number; late: number }) {
  return (
    <>
      <Defs />
      <Graveyard speed={speed} />
      {s > 0 && s < 4 && late === 0 && <Pile key={s} pieces={PIECES.filter((p) => p.from === s)} s={s} speed={speed} />}
      {late > 0 && <Pile key="hind" pieces={HIND_BONES} s={s} />}
    </>
  )
}

/**
 * Isca: com a vida quase cheia (acima de 87,5%, como a da Tamamo-no-Mae, da Jorōgumo e da Yuki-onna) ele é só uma
 * ossada espalhada no cemitério, parada e de olho apagado, com o espírito verde pairando sobre ela, para o aluno ver que
 * ainda há o que derrotar. Ao sair da isca o espírito mergulha nos ossos, que sobem do chão e se encaixam no esqueleto
 * (rise, em RISE_MS), e só então ele anda, com o espírito no peito; curado de volta à isca, desmonta de onde estava e o
 * espírito sai e paira de novo. Na subida o Dragon já está montado, escondido sob a isca e com o relógio parado no
 * primeiro quadro, e cada osso sobe até onde está nele; no fim ele aparece e o relógio segue dali, sem salto.
 */
const LURE = 0.875
// O espírito leva DIVE s para entrar nos ossos; só então eles sobem.
const DIVE = 0.7
const RISE_MS = 1800 + DIVE * 1000
function Lair({ hp, max, entry }: { hp: number; max: number; entry: Entry }) {
  return (
    <svg className="dragon" viewBox="0 0 680 330" role="img" aria-label={`Dragão de ossos com ${hp} de ${max} pontos de vida`}>
      <Defs />
      {/* As garras e a espora, que no corpo o Dragon pinta com o degradê dele. */}
      <defs>
        <linearGradient id="dragon-claw" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7EBD8" />
          <stop offset=".55" stopColor="#BFAE96" />
          <stop offset="1" stopColor="#4A3E35" />
        </linearGradient>
      </defs>
      <Graveyard speed={0} />
      <path d="M50 310 L650 310" stroke="currentColor" strokeWidth={1.2} opacity={0.2} />
      <Pile key={entry} pieces={entry === 'rise' ? RISING : PIECES} s={entry === 'rise' ? 0 : 4} mode={entry} />
      {/* Pairando sobre a ossada; ao sair da isca mergulha nela (CSS), e um clarão marca a entrada. */}
      <g key={`spirit-${entry}`} className={entry === 'rise' ? 'spirit-dive' : undefined}>
        <g>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;0 -7;0 0" dur="3.2s" repeatCount="indefinite" />}
          <Soul />
        </g>
      </g>
      {entry === 'rise' && <circle className="spirit-flash" cx={SOUL_TAIL[0]} cy={GROUND - 8} r={40} fill="url(#bone-dragon-core)" />}
    </svg>
  )
}

const SKIN = ['#D8CEB0', '#D2C8AA', '#C8BEA1', '#BBB296', '#ABA289']
const FAR = ['#8F876F', '#8A826B', '#827B66', '#79735F', '#6E6856']

const LOOK: DragonLook = {
  name: 'Dragão de ossos',
  skin: SKIN,
  far: FAR,
  belly: SKIN,
  membrane: SKIN,
  farMembrane: FAR,
  eye: ['#EAFFD8', '#74E86A', '#1B5E27'],
  fire: [['#9CF78A', '#35C25E', '#0B4F2A'], ['#DDFFD0', '#72E46C', '#35C25E'], ['#FFFFFF', '#E0FFD2', '#9CF78A']],
  ember: ['#D8FFC2', '#5EDC6A', '#1E8A3A'],
  tornFrom: 0,
  bare: true,
  pinned: 0.17,
  slump: 0.085,
  scene: (s, speed, late) => <Scene s={s} speed={speed} late={late} />,
  torso: (s) => <>{draw('back', s)}<Core s={s} />{draw('torso', s)}</>,
  neck: (s) => draw('neck', s),
  // A cabeça caída no chão (slump) segue inteira na derrota, sem desmontar com o resto.
  head: (s) => draw('head', s, Math.min(s, 3)),
  jaw: (s) => draw('jaw', s, Math.min(s, 3)),
  bone: (part, k, s) => draw(`${part}${k}`, s),
  // Num svg interno, não num g: o CSS da derrota desce todo g filho direto do desenho.
  ground: (s, _, late) => s === 4 && <svg overflow="visible"><Collapse late={late} /></svg>,
}

/**
 * Dragão de ossos: o esqueleto do dragão, nos mesmos movimentos (Dragon só de ossos), com cada osso solto dos outros e
 * preso só à parte do Dragon que o leva: crânio e mandíbula do dracolich, chifres, vértebras do pescoço, do dorso e da
 * cauda (com o arco hemal e a lâmina na ponta), costelas dos dois lados, esterno, gastrálias, escápula, bacia, patas
 * com cada osso articulado e asas só de osso. Uma alma verde pulsa entre as costelas e o olho arde na órbita. A cada
 * faixa caem ossos (a ponta da cauda, as últimas costelas e gastrálias, os chifres, os dedos da mão de lá), que correm
 * para trás com o chão e somem; a 17% caem as patas de trás e ele fica parado sobre as da frente, a 8,5% a cabeça cai e
 * o peito deita sobre os braços; derrotado, desmonta inteiro, cada osso caindo e deitando no chão.
 */
export function BoneDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const lure = props.max > 0 && props.hp / props.max > LURE
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<Entry>('still')
  // Se o Dragon escondido já está montado e parado, para a pilha ler a posição dos ossos nele.
  const [ready, setReady] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'fall' : 'rise')
  }
  const rising = entry === 'rise'
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (!rising || !body) return
    body.pauseAnimations()
    setReady(true)
    const t = setTimeout(() => setEntry('still'), RISE_MS)
    return () => {
      clearTimeout(t)
      body.unpauseAnimations()
      setReady(false)
    }
  }, [rising])
  return (
    <div ref={box} className={rising ? 'bone-lair bone-rising' : 'bone-lair'}>
      {!lure && <Dragon {...props} look={LOOK} />}
      {(lure || rising) && <Lair hp={props.hp} max={props.max} entry={rising && !ready ? 'still' : entry} />}
    </div>
  )
}
