import { useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, dist, frame, noise, num, polar, pt, samples, STILL, type Pt } from './art'
import { Horn, LOWER_HORNS, Mandible, Skull } from './Dracolich'
import { claw, Dragon, FOLDED, FRONT_LIMB, HEAD_FIT, HIND_LIMB, SHOULDER, TAIL_HALF, TAIL_LEN, TAIL_PITCH, TAIL_REST, wingJoints, type BonePart, type DragonEvent, type DragonLook } from './Dragon'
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

// Ossos da asa recolhida, só para o desmonte (no corpo, a asa é a do Dragon): úmero, rádio e ulna e os quatro dedos em
// três falanges cada.
const wingOf = (slot: string, far: boolean): Piece[] => {
  const { elbow, wrist, tips } = wingJoints(FOLDED)
  const cuts = [0, 0.38, 0.7, 1]
  return [
    ossa(slot, long(SHOULDER, elbow, 8), 4, far),
    ...pair(elbow, wrist, 4.6, 3.6, 2.2).map((art) => ossa(slot, art, 4, far)),
    ...tips.flatMap((tip) => [0, 1, 2].map((j) => ossa(slot, long(lerp(wrist, tip, cuts[j] + 0.01), lerp(wrist, tip, cuts[j + 1] - 0.01), [4.4, 3.4, 2.6][j]), 4, far))),
  ]
}

// Na ordem do desenho, do fundo para a frente.
const PIECES: Piece[] = [
  ...wingOf('farWing', true), ...legOf(FRONT_LIMB, 'farFront'), ...legOf(HIND_LIMB, 'farHind'), ...TAIL, ...TORSO,
  ...wingOf('wing', false), ...NECK_BONES, ...HEAD, ...legOf(HIND_LIMB, 'hind'), ...legOf(FRONT_LIMB, 'front'),
]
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
function Pile({ pieces, s, speed }: { pieces: Piece[]; s: number; speed?: number }) {
  const [spots] = useState(() => pieces.map(placed))
  return (
    <g>
      {pieces.map((p, i) => {
        const { tf, c: [cx, cy], rot, k } = spots[i]
        const a = (((p.axis + rot) % 180) + 180) % 180
        const dy = Math.max(0, GROUND - p.w * k - cy)
        const [dur, delay] = [0.35 + Math.sqrt(dy) / 22, noise(i + 3) * 0.6]
        const style = { transformOrigin: `${num(cx)}px ${num(cy)}px`, '--dx': `${num((noise(i + 1) - 0.5) * 90)}px`, '--dy': `${num(dy)}px`, '--turn': `${num((a <= 90 ? -a : 180 - a) + (noise(i + 7) - 0.5) * 14)}deg`, '--dur': `${num(dur)}s`, '--delay': `${num(delay)}s` } as CSSProperties
        const bone = <g className="bone-fall" style={style}><g transform={tf}>{p.draw(s)}</g></g>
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

// Alma presa na caixa torácica: brilho verde pulsando, mais fraco a cada faixa.
const GLOW = [1, 0.8, 0.6, 0.35]
function Core({ s }: { s: number }) {
  return (
    <circle cx={430} cy={202} r={22} fill="url(#bone-dragon-core)" opacity={GLOW[s]}>
      {!STILL && <animate attributeName="r" values="18;25;18" dur="1.6s" repeatCount="indefinite" />}
    </circle>
  )
}

// Ossos das patas de trás, que caem juntos quando ele para (late) e ficam no chão até o fim.
const HIND_BONES = PIECES.filter((p) => /^(far)?[hH]ind\d$/.test(p.slot) && p.from > 3)

// Fundo: os degradês dos ossos, o cemitério e os ossos que caem nesta faixa (por trás do corpo).
function Scene({ s, speed, late }: { s: number; speed: number; late: number }) {
  return (
    <>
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
        <radialGradient id="bone-dragon-core">
          <stop offset="0" stopColor="#DFFFD0" />
          <stop offset=".35" stopColor="#6BE07A" stopOpacity={0.7} />
          <stop offset="1" stopColor="#1B5E27" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Graveyard speed={speed} />
      {s > 0 && s < 4 && late === 0 && <Pile key={s} pieces={PIECES.filter((p) => p.from === s)} s={s} speed={speed} />}
      {late > 0 && <Pile key="hind" pieces={HIND_BONES} s={s} />}
    </>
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
  return <Dragon {...props} look={LOOK} />
}
