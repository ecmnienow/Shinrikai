import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, dist, ik, noise, num, polar, pt, samples, STILL, wrap, type Pt } from './art'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import { SomaPalace } from './SomaPalace'

const BONE = ['#D8D3C6', '#D0CABC', '#C1BAAA', '#ABA597', '#928D84']
// Ossos do lado de lá, na sombra do próprio corpo.
const FAR = ['#8F8B84', '#89857E', '#7E7A73', '#706D68', '#625F5B']
const EDGE = '#26232A'
const HOLE = '#141218'
const LIGHT = '#FFF9EC'
const CARTILAGE = '#B8A274'
// Líquen e terra grudados nos ossos velhos da cova.
const LICHEN = ['#5E6E3A', '#7A8A4E', '#A0A868']
const DIRT = '#4E4034'
// Brilho nos olhos e fogos-fátuos (onibi) em volta, apagando conforme apanha.
const GLOW = [1, 0.85, 0.6, 0.35, 0]
const ONIBI = [3, 2, 1, 0, 0]
const ONIBI_SPOTS: Pt[] = [[150, 64], [566, 74], [616, 196]]
const HEAD_TILT = [0, -3, -7, -14, 0]
// Movimento parado: amplitude e duração do ciclo por faixa; derrotado, desaba e não se mexe.
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [2.4, 2.8, 3.4, 4.2, 4.2]
// Bater de dentes (o "gasha-gasha" do nome): intervalo das rajadas e abertura da mandíbula por faixa.
const CHATTER = [2.2, 2.8, 3.8, 5.5, 0]
const JAW_OPEN = [16, 14, 10, 6, 0]
const GROUND = 310
// Escala do crânio: do tamanho de um crânio humano diante do tórax e dos braços, não de cabeçudo.
const SKULL = 0.64
const FRAMES = 24

/**
 * Coluna da bacia (enterrada no chão) ao crânio: comprimento, ângulo em pé e espessura de cada vértebra, das lombares
 * às cervicais. Derrotado, a coluna quebra acima das lombares (BREAK): o toco fica em pé no buraco e o resto cai
 * estendido no chão, em FALLEN (DEAD_SPINE, ângulos absolutos).
 */
const SEG_LEN = [20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 16, 16, 16]
const SEG_REST = [-92, -96, -102, -110, -116, -122, -128, -134, -140, -146, -152, -157, -150, -140, -130]
const SEG_SIZE = [1.3, 1.3, 1.25, 1.2, 1.05, 1.05, 1, 1, 1, 1, 0.95, 0.95, 0.8, 0.75, 0.7]
const DEAD_SPINE = [-92, -96, -102, -110, -180, -182, -178, -181, -179, -183, -180, -178, -170, -162, -156]
const BREAK = 4
const FALLEN: Pt = [428, 293]
const LAST = SEG_LEN.length - 1
// Vértebra que leva as escápulas e os braços.
const SHOULDER = 10
// Comprimento das costelas de cada vértebra (só as torácicas têm), num tórax largo, maior no meio; da STERNAL até a
// última torácica (TOP) elas se fecham no esterno.
const RIBS = [0, 0, 0, 0, 40, 54, 64, 72, 76, 74, 66, 52, 0, 0, 0]
const STERNAL = 7
const TOP = 11
// Zona da vértebra: lombar, torácica ou cervical.
const zoneOf = (k: number) => (k < 4 ? 0 : k <= TOP ? 1 : 2)

const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]]
const fk = (angles: number[]) => angles.reduce<Pt[]>((j, deg, k) => [...j, add(j[k], polar(SEG_LEN[k], deg))], [[482, GROUND]])
const SPINE = fk(SEG_REST)
const NECK = SPINE[LAST + 1]
const FALL = sub(FALLEN, SPINE[BREAK])
const spin = ([x, y]: Pt, deg: number): Pt => {
  const [c, s] = polar(1, deg)
  return [x * c - y * s, x * s + y * c]
}
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
// Ponto do osso que vai de a na direção deg: s ao longo dele e h para o lado (na vértebra, h positivo é para as costas).
const along = (a: Pt, deg: number) => (s: number, h: number): Pt => add(a, add(polar(s, deg), polar(h, deg + 90)))
const onSeg = (k: number) => along(SPINE[k], SEG_REST[k])
// Ponta lascada do toco de lombares que fica no buraco depois da quebra.
const STUB = `M${[[18.5, 3.6], [23, 1.5], [20, -0.5], [24.5, -3], [20.5, -4.5], [18.5, -6]].map(([s, h]) => pt(onSeg(BREAK - 1)(s, h))).join('L')}Z`

/**
 * Vértebra k: corpo com as bordas (anéis epifisários) nas pontas, processo espinhoso para as costas, inclinado para a
 * bacia, o forame entre ela e a de cima e o disco seco que as separa (a última não tem: em cima dela fica o crânio).
 */
const VERTEBRAE = SEG_LEN.map((len, k) => {
  const p = (s: number, h: number) => pt(onSeg(k)(s, h * SEG_SIZE[k]))
  return {
    body: `M${p(1.5, 3)}L${p(len - 1.5, 3)}Q${p(len + 0.8, -1)} ${p(len - 1.5, -5)}L${p(1.5, -5)}Q${p(-0.8, -1)} ${p(1.5, 3)}Z`,
    rims: `M${p(3, 3)}L${p(3, -5)}M${p(len - 3, 3)}L${p(len - 3, -5)}`,
    waist: `M${p(4, -4.6)}Q${p(len * 0.5, -3.2)} ${p(len - 4, -4.6)}`,
    spike: `M${p(len * 0.3, 2)}L${p(len * 0.75, 2)}L${p(len * 0.15, 13)}Q${p(-len * 0.05, 14)} ${p(0, 11)}Z`,
    foramen: onSeg(k)(len - 0.4, 4.2 * SEG_SIZE[k]),
    disc: k < LAST ? `M${p(len - 1.6, 2.6)}L${p(len + 1.6, 2.6)}L${p(len + 1.6, -4.6)}L${p(len - 1.6, -4.6)}Z` : '',
  }
})

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const ribTip = (k: number) => onSeg(k)(SEG_LEN[k] * 0.5 - RIBS[k] * 0.55, -RIBS[k])
// Esterno, da ponta da costela de cima (TOP) à da primeira que se fecha nele (STERNAL).
const STERNUM = [ribTip(TOP), ribTip(STERNAL)]

// Fumaça saindo das costas e subindo: baforadas e fios que se desfazem no ar, menos a cada faixa; derrotado, nada.
// Sai de pontos ao longo do dorso, da última lombar ao pescoço.
const PUFFS = [36, 28, 18, 9, 0]
const WISPS = [12, 9, 6, 3, 0]
const BACK = SEG_LEN.slice(3).map((len, i) => onSeg(i + 3)(len * 0.5, 14 * SEG_SIZE[i + 3]))
const PUFF_ART = Array.from({ length: PUFFS[0] }, (_, i) => ({
  at: BACK[(i * 5) % BACK.length], r: 11 + noise(i) * 14, dx: 10 + noise(i + 40) * 50, delay: -noise(i + 80) * 6, dur: 4.5 + noise(i + 120) * 2.5,
}))
// Fio de fumaça subindo de base, ondulando de lado e deitando para trás; seed muda o traçado (o SMIL alterna dois).
const wisp = ([x, y]: Pt, seed: number) => {
  const pts = samples(6).map((t, i): Pt => [x + t * 46 + Math.sin(t * 4 + seed) * 11 * t + (noise(seed * 7 + i) - 0.5) * 6, y - t * 140])
  return `M${pt(pts[0])}Q${pt([pts[0][0] - 10, (pts[0][1] + pts[1][1]) / 2])} ${pt(pts[1])}${pts.slice(2).map((p) => `T${pt(p)}`).join('')}`
}
const WISP_ART = Array.from({ length: WISPS[0] }, (_, i) => {
  const base = BACK[(i * 4 + 1) % BACK.length]
  return { frames: [wisp(base, i), wisp(base, i + 2.5), wisp(base, i)].join(';'), delay: -noise(i + 200) * 6, dur: 5 + noise(i + 240) * 3 }
})

const ribBase = (k: number, far: boolean) => [SEG_LEN[k] * 0.5 + (far ? 4 : 0), far ? 2 : -2]
// Quanto cada costela gira na raiz para deitar ao longo da coluna, no chão: as torácicas desabam, cada uma um pouco
// diferente.
const RIB_FOLD = RIBS.map((_, k) => -52 - noise(k + 300) * 14)

// Costela da vértebra k: nasce no corpo dela e desce, curvando, para o peito e para a bacia; a do lado de lá nasce um
// pouco mais para as costas.
const ribCurve = (k: number, far: boolean): Pt[] => {
  const p = onSeg(k)
  const len = RIBS[k] * (far ? 0.94 : 1)
  const [s0, h0] = ribBase(k, far)
  const end = k >= STERNAL && !far ? lerp(STERNUM[1], STERNUM[0], (k - STERNAL) / (TOP - STERNAL)) : p(s0 - len * 0.55, -len)
  return [p(s0, h0), p(s0 + 9, h0 - len * 0.4), p(s0 - len * 0.2, -len * 0.9), end]
}
const ribOf = (k: number, far: boolean) => {
  const [a, b, c, d] = ribCurve(k, far).map(pt)
  return `M${a}C${b} ${c} ${d}`
}
// Ponto t da curva de Bézier cúbica e a direção dela ali, para a ponta lascada da costela quebrada.
const cubicAt = ([a, b, c, d]: Pt[], t: number): Pt => {
  const u = 1 - t
  return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]) as Pt
}
const splinterOf = (k: number, far: boolean) => {
  const curve = ribCurve(k, far)
  const p = along(cubicAt(curve, 0.47), angleOf(cubicAt(curve, 0.44), cubicAt(curve, 0.5)))
  return `M${[[-1.5, 2.2], [2.2, 1.2], [0.4, 0.2], [3, -0.8], [-0.5, -2.2]].map(([s, h]) => pt(p(s, h))).join('L')}Z`
}

/**
 * Esterno visto de lado, uma tira fina ao longo de STERNUM: o manúbrio no alto, mais grosso e quebrado em ângulo onde
 * encontra o corpo; o corpo com as linhas das esternébras fundidas e um entalhe para cada costela; o xifoide, curto.
 * De lado ele não tem largura: desenhado como placa larga com ponta, vira outra coisa.
 */
const STERNUM_LEN = dist(STERNUM[0], STERNUM[1])
const st = (s: number, h: number) => pt(along(STERNUM[0], angleOf(STERNUM[0], STERNUM[1]))(STERNUM_LEN * s, h))
const MANUBRIUM = `M${st(0, 3.4)}L${st(0.24, 4.4)}L${st(0.26, 3.4)}L${st(0.26, -3.4)}L${st(0.24, -4.4)}L${st(0, -3.4)}Z`
const STERNUM_BODY = `M${st(0.27, 3.4)}L${st(0.86, 3.8)}L${st(0.9, 3)}L${st(0.9, -3)}L${st(0.86, -3.8)}L${st(0.27, -3.4)}Z`
const XIPHOID = `M${st(0.91, 2)}L${st(0.98, 1)}L${st(0.98, -1)}L${st(0.91, -2)}Z`
const STERNEBRAE = [0.45, 0.6, 0.75].map((s) => `M${st(s, 3.6)}L${st(s, -3.6)}`).join('')
const NOTCHES = samples(4).map((t) => `M${st(0.3 + t * 0.56, -3.6)}l${pt(polar(1.6, angleOf(STERNUM[0], STERNUM[1]) + 120))}`).join('')

// Crista do ílio: a borda de cima da bacia aparecendo atrás da boca do buraco, presa às lombares.
const b0 = (s: number, h: number) => pt(onSeg(0)(s, h))
const ILIUM = `M${b0(0, 5)}C${b0(10, 14)} ${b0(22, 26)} ${b0(25, 40)}C${b0(27, 50)} ${b0(16, 54)} ${b0(8, 50)}C${b0(2, 44)} ${b0(-2, 30)} ${b0(-4, 14)}Z`
const ILIAC_CREST = `M${b0(25, 40)}C${b0(27, 50)} ${b0(16, 54)} ${b0(8, 50)}`
const ILIAC_FOSSA = `M${b0(4, 14)}C${b0(12, 24)} ${b0(18, 36)} ${b0(16, 46)}`

/**
 * Terra da cova: raízes finas pendendo das pontas soltas das costelas de baixo (balançam; nas que chegam ao esterno elas pareceriam sair dele) e torrões que se soltam de baixo do tórax e caem
 * de tempos em tempos. Cada raiz: vértebra da costela, comprimento e semente do traçado.
 */
const ROOTS = [[4, 26, 500], [5, 38, 510], [6, 30, 520]]
const rootOf = (k: number, len: number, seed: number) => {
  const [x, y] = ribTip(k)
  const [first, ...rest] = samples(5).slice(1).map((t, i): Pt => [x + (noise(seed + i) - 0.5) * 9, y + len * t])
  return `M${num(x)} ${num(y)}Q${num(x + 4)} ${num((y + first[1]) / 2)} ${pt(first)}${rest.map((p) => `T${pt(p)}`).join('')}`
}
const CRUMBS = Array.from({ length: 9 }, (_, i) => ({ at: lerp(ribTip(5 + (i % 6)), onSeg(5 + (i % 6))(0, 0), noise(i + 560) * 0.4), r: 1.2 + noise(i + 570) * 1.6, delay: noise(i + 580) * 7 }))

// Lascas que voam do peito no golpe do aluno: deslocamento e giro de cada uma.
const CHIPS = [[-30, -34, 160], [-44, -10, -120], [-20, 18, 90], [-52, -40, 220], [-10, -48, -60], [-36, 26, 140]]

/**
 * Almas dos mortos de fome que formam o gashadokuro: rostos pálidos de boca aberta que surgem na fumaça das costas e
 * se desfazem subindo, menos a cada faixa. Cada uma: vértebra de onde sai, tamanho e atraso.
 */
const SOULS = [[5, 1, 0], [7, 0.8, 2.2], [3, 0.9, 4.1], [6, 0.7, 5.6]]
const SOUL_COUNT = [4, 3, 2, 1, 0]
const SOUL = 'M0 -16C9 -16 13 -8 12 0C11 8 6 14 4 22C2 18 0 16 -2 20C-4 15 -6 12 -9 14C-12 8 -13 0 -12 -6C-10 -13 -6 -16 0 -16Z'
const SOUL_FACE = 'M-6 -5C-6 -8 -2 -8 -2 -5C-2 -3 -6 -3 -6 -5ZM2 -5C2 -8 6 -8 6 -5C6 -3 2 -3 2 -5ZM-3 3C-3 0 3 0 3 3C3 8 -3 8 -3 3Z'

// Clavícula em S, do manúbrio ao acrômio, com a ponta do esterno mais grossa.
const cl = (s: number, h: number) => pt(along(onSeg(SHOULDER)(4, -12), angleOf(onSeg(SHOULDER)(4, -12), onSeg(SHOULDER)(-6, -42)))(s, h))
const CLAVICLE_LEN = dist(onSeg(SHOULDER)(4, -12), onSeg(SHOULDER)(-6, -42))
const CLAVICLE = `M${cl(0, 3.6)}C${cl(CLAVICLE_LEN * 0.3, 5)} ${cl(CLAVICLE_LEN * 0.6, -1)} ${cl(CLAVICLE_LEN, 2.6)}C${cl(CLAVICLE_LEN + 3, 0)} ${cl(CLAVICLE_LEN + 2, -3)} ${cl(CLAVICLE_LEN, -2.6)}C${cl(CLAVICLE_LEN * 0.6, -5.4)} ${cl(CLAVICLE_LEN * 0.3, -1)} ${cl(0, -3.6)}C${cl(-4, -3)} ${cl(-4, 3)} ${cl(0, 3.6)}Z`
// Poros e pequenas cavidades do osso antigo no alto do crânio.
const PITS = Array.from({ length: 14 }, (_, i): Pt => [-80 + noise(i + 660) * 96, -78 + noise(i + 670) * 50])

// Escápula sobre as costelas, com a cavidade do ombro na ponta de baixo, e a crista dela.
const sh = (s: number, h: number) => pt(onSeg(SHOULDER)(s, h))
const SCAPULA = `M${sh(6, -12)}C${sh(14, -4)} ${sh(22, 6)} ${sh(24, 11)}C${sh(8, 14)} ${sh(-14, 13)} ${sh(-30, 8)}C${sh(-18, -2)} ${sh(-4, -9)} ${sh(6, -12)}Z`
const SCAPULA_SPINE = `M${sh(4, -9)}L${sh(16, 10)}`
// Acrômio na ponta da crista, sobre o ombro; a fossa abaixo dela, mais funda; a borda medial, grossa.
const ACROMION = `M${sh(14, 7)}C${sh(20, 9)} ${sh(22, 14)} ${sh(18, 16)}C${sh(15, 15)} ${sh(13, 11)} ${sh(14, 7)}Z`
const SCAPULA_FOSSA = `M${sh(-24, 7)}C${sh(-12, 1)} ${sh(0, -5)} ${sh(9, -8)}C${sh(2, 0)} ${sh(-12, 8)} ${sh(-24, 7)}Z`
const SCAPULA_BORDER = `M${sh(-29, 8)}C${sh(-16, 13)} ${sh(8, 14)} ${sh(22, 11)}`

/**
 * Osso longo de a até b: cabeças arredondadas de raio ra e rb e diáfise mais fina no meio; pointed afina a ponta em
 * garra (última falange). shine é o brilho ao longo de um dos lados.
 */
const boneOf = (a: Pt, b: Pt, ra: number, rb: number, pointed = false) => {
  const len = dist(a, b)
  const p = (s: number, h: number) => pt(along(a, angleOf(a, b))(s, h))
  const w = Math.min(ra, rb) * 0.7
  const [na, nb] = [Math.min(ra * 1.8, len * 0.35), Math.min(rb * 1.8, len * 0.35)]
  const tip = pointed
    ? `C${p(len - nb * 0.3, w)} ${p(len, w * 0.5)} ${p(len + rb * 1.5, 0)}C${p(len, -w * 0.5)} ${p(len - nb * 0.3, -w)} ${p(len - nb, -w)}`
    : `C${p(len - nb * 0.7, w)} ${p(len - rb * 0.8, rb)} ${p(len, rb)}C${p(len + rb * 1.33, rb)} ${p(len + rb * 1.33, -rb)} ${p(len, -rb)}C${p(len - rb * 0.8, -rb)} ${p(len - nb * 0.7, -w)} ${p(len - nb, -w)}`
  return {
    d: `M${p(0, ra)}C${p(ra * 0.8, ra)} ${p(na * 0.7, w)} ${p(na, w)}L${p(len - nb, w)}${tip}L${p(na, -w)}C${p(na * 0.7, -w)} ${p(ra * 0.8, -ra)} ${p(0, -ra)}C${p(-ra * 1.33, -ra)} ${p(-ra * 1.33, ra)} ${p(0, ra)}Z`,
    shine: `M${p(na, -w * 0.4)}L${p(len - nb, -w * 0.4)}`,
    shade: `M${p(na, w * 0.45)}L${p(len - nb, w * 0.45)}`,
  }
}

// Rachadura em zigue-zague no meio do osso de a até b.
const crackOn = (a: Pt, b: Pt) => {
  const p = (s: number, h: number) => pt(along(a, angleOf(a, b))(dist(a, b) * s, h))
  return `M${p(0.42, -5)}L${p(0.46, -2)}L${p(0.43, 0)}L${p(0.48, 3)}L${p(0.45, 5)}`
}

/**
 * Dedos com a mão apoiada, apontando para a frente (HAND): abertura em relação à mão, metacarpo, falanges e quanto
 * cada falange dobra sobre a anterior (negativo fecha para baixo, em garra no chão). O primeiro é o polegar.
 */
type Finger = { spread: number; meta: number; bones: number[]; curl: number[] }
const HAND = 172
const FINGERS: Finger[] = [
  { spread: -48, meta: 13, bones: [13, 10], curl: [-6, -28] },
  { spread: -14, meta: 26, bones: [15, 11, 8], curl: [-8, -34, -36] },
  { spread: -4, meta: 28, bones: [18, 12, 9], curl: [-8, -34, -36] },
  { spread: 6, meta: 27, bones: [16, 12, 9], curl: [-8, -34, -36] },
  { spread: 16, meta: 22, bones: [12, 9, 7], curl: [-8, -34, -36] },
]
// Quanto cada falange abre, sobre a anterior, com a mão no alto do arco.
const OPEN = [16, 24, 28]
// Juntas do dedo com o punho em w: base no carpo, nó do dedo e a ponta de cada falange.
const fingerJoints = (w: Pt, { spread, meta, bones, curl }: Finger) => {
  const base = add(w, polar(9, HAND + spread * 0.5))
  return curl.reduce<Pt[]>((j, _, i) => [...j, add(j[i + 1], polar(bones[i], HAND + spread + sum(curl.slice(0, i + 1))))], [base, add(base, polar(meta, HAND + spread))])
}
// Altura do punho para as garras tocarem o chão.
const DROP = Math.max(...FINGERS.flatMap((f) => fingerJoints([0, 0], f).map(([, y]) => y)))

/**
 * Braço em pé: ombro (na vértebra SHOULDER), cotovelo para cima, punho com a mão apoiada no chão, juntas dos dedos,
 * fase do passo e onde fica o punho na derrota.
 */
const UPPER = 124
const FORE = 118
// Carpo: os oito ossinhos do punho em duas fileiras (s ao longo da mão, h para o lado) e o tamanho de cada um.
const CARPALS = [[3.5, -6.6, 2.6], [3.5, -2.2, 2.4], [3.5, 2.2, 2.4], [3.5, 6.4, 2], [9, -7.6, 2.8], [9.6, -2.8, 3], [9.6, 2.2, 2.8], [9, 6.8, 2.6]]
const armOf = (shoulder: Pt, x: number, phase: number, deadX: number) => {
  const wrist: Pt = [x, GROUND - DROP]
  const carpus = CARPALS.map(([s, h, r]) => ({ at: along(wrist, HAND)(s, h), r }))
  return { shoulder, wrist, elbow: ik(shoulder, wrist, UPPER, FORE, 1), phase, dead: [deadX, GROUND - DROP] as Pt, carpus, fingers: FINGERS.map((f) => fingerJoints(wrist, f)) }
}
const ARMS = [armOf(onSeg(SHOULDER)(8, -8), 198, 0, 48), armOf(onSeg(SHOULDER)(16, -2), 236, 0.5, 60)]
type Arm = (typeof ARMS)[number]

// Golpes: cada mão passa SWING do ciclo no ar e o resto cravada no chão, no mesmo lugar (ele sai de um buraco fixo, não
// anda); no alto do arco ela estica REACH para a frente e sobe LIFT.
const SWING = 0.4
const REACH = 26
const LIFT = 52

// Punho no instante q: cravado, aperta os dedos no chão; no ar, sobe devagar esticando para a frente e desce de uma vez,
// batendo no mesmo lugar. open: abertura dos dedos (negativa aperta a garra).
const reach = (rest: Pt, q: number, a: number) => {
  const swing = q >= 1 - SWING
  const u = swing ? (q - 1 + SWING) / SWING : q / (1 - SWING)
  const lift = swing ? Math.sin(Math.PI * u * u) * a : 0
  return { wrist: [rest[0] - REACH * lift, rest[1] - LIFT * lift] as Pt, lift, open: swing ? lift : -0.35 * Math.sin(Math.PI * u) * a }
}

/**
 * Ossos que se soltam a cada faixa: caem reto de onde estavam e param no chão um pouco de lado (drift) e
 * girados (turn). part: costela de cá inteira
 * (rib:k), quebrada ao meio (halfRib:k) ou de lá (farRib:k), dente de cima ou de baixo (upper:i, lower:i), última
 * falange do dedo i do braço side (finger:side:i, uma por entrada), processo espinhoso da vértebra k (spike:k) e
 * clavícula. Quando a faixa chega, o osso some do esqueleto e cai de onde estava até o chão.
 */
const LOSSES: { stage: number; part: string; drift: number; turn: number }[] = [
  { stage: 1, part: 'upper:6', drift: 4, turn: 20 },
  { stage: 1, part: 'farRib:4', drift: -6, turn: -8 },
  { stage: 2, part: 'upper:4', drift: 8, turn: 140 },
  { stage: 2, part: 'lower:3', drift: -4, turn: -30 },
  { stage: 2, part: 'halfRib:9', drift: 6, turn: 12 },
  { stage: 2, part: 'rib:4', drift: -8, turn: -14 },
  { stage: 2, part: 'farRib:5', drift: 3, turn: 6 },
  { stage: 2, part: 'finger:0:4', drift: -5, turn: 30 },
  { stage: 2, part: 'spike:12', drift: 7, turn: 60 },
  { stage: 3, part: 'halfRib:6', drift: -3, turn: -20 },
  { stage: 3, part: 'rib:5', drift: 5, turn: 172 },
  { stage: 3, part: 'farRib:7', drift: -7, turn: -4 },
  { stage: 3, part: 'upper:1', drift: 9, turn: 75 },
  { stage: 3, part: 'lower:1', drift: -9, turn: 200 },
  { stage: 3, part: 'finger:1:1', drift: -12, turn: 50 },
  { stage: 3, part: 'finger:1:1', drift: 10, turn: -60 },
  { stage: 3, part: 'finger:0:3', drift: 4, turn: 10 },
  { stage: 3, part: 'clavicle', drift: -6, turn: 8 },
  { stage: 3, part: 'spike:8', drift: 6, turn: -40 },
  { stage: 3, part: 'spike:10', drift: -4, turn: 100 },
]
const lostCount = (part: string, s: number) => LOSSES.filter((l) => l.part === part && l.stage <= s).length
const lost = (part: string, s: number) => lostCount(part, s) > 0

/**
 * Giro de cada junta num instante, relativo ao osso de cima, como os grupos aninhados pedem: vértebras, cabeça e,
 * em cada braço, úmero, antebraço, mão e abertura dos dedos (0 a 1); drop desloca o tronco solto na quebra e fold
 * deita as costelas (0 a 1, um pouco na respiração; inteiro, achatadas no chão); loose desloca o crânio solto do
 * pescoço, no sistema da última vértebra.
 */
type Frame = { spine: number[]; head: number; loose: Pt; drop: Pt; fold: number; arms: { upper: number; fore: number; hand: number; open: number }[] }
// Braço que leva a mão ao punho wrist, com a mão no ângulo hand, estando a coluna girada por spine e o pedaço de cima
// da quebra deslocado por drop.
const armAngles = (arm: Arm, spine: number[], drop: Pt, wrist: Pt, hand: number, open: number) => {
  const lean = sum(spine.slice(0, SHOULDER + 1))
  const joints = fk(SEG_REST.map((r, k) => r + sum(spine.slice(0, k + 1)))).map((j, k) => (k >= BREAK ? add(j, drop) : j))
  const shoulder = add(joints[SHOULDER], spin(sub(arm.shoulder, SPINE[SHOULDER]), lean))
  const elbow = ik(shoulder, wrist, UPPER, FORE, 1)
  const up = angleOf(shoulder, elbow) - angleOf(arm.shoulder, arm.elbow)
  const fore = angleOf(elbow, wrist) - angleOf(arm.elbow, arm.wrist)
  return { upper: wrap(up - lean), fore: wrap(fore - up), hand: wrap(hand - HAND - fore), open }
}
// Por zona (lombar, torácica, cervical): o corpo sobe a cada mão que bate no chão e ondula da bacia ao pescoço.
const HEAVE = [0.8, 0.25, -0.6]
const SWAY = [0.5, 0.25, 1.2]
const frameAt = (p: number, s: number): Frame => {
  const a = AMPLITUDE[s]
  const spine = SEG_LEN.map((_, k) => a * (HEAVE[zoneOf(k)] * Math.sin(4 * Math.PI * p) + SWAY[zoneOf(k)] * Math.sin(2 * Math.PI * p - k * 0.3)))
  const arms = ARMS.map((arm) => {
    const { wrist, lift, open } = reach(arm.wrist, (p + arm.phase) % 1, a)
    return armAngles(arm, spine, [0, 0], wrist, HAND + 28 * lift, open)
  })
  // A cabeça desfaz parte do balanço da coluna, para o olhar ficar no aluno.
  return { spine, head: HEAD_TILT[s] - sum(spine) * 0.6 + a * 6 * Math.sin(2 * Math.PI * p + 2), loose: [0, 0] as Pt, drop: [0, 0] as Pt, fold: a * 0.05 * Math.sin(4 * Math.PI * p), arms }
}
const REST = frameAt(0, 4)
const DEAD_TURNS = DEAD_SPINE.map((deg, k) => deg - SEG_REST[k] - (k > 0 ? DEAD_SPINE[k - 1] - SEG_REST[k - 1] : 0))
const DEAD_TILT = DEAD_SPINE[LAST] - SEG_REST[LAST]
const DEAD_NECK = add(fk(DEAD_SPINE)[LAST + 1], FALL)
// Quadros da faixa: o ciclo (o último repete o primeiro); sem movimento, só o primeiro; derrotado, a queda.
const framesOf = (s: number) => {
  if (s === 4) return DYING
  return STILL ? [frameAt(0, s)] : samples(FRAMES).map((p) => frameAt(p, s))
}

/** Crânio de perfil, olhando para a esquerda, com a origem no côndilo onde ele assenta no pescoço. */
const CRANIUM = 'M8 -2C26 -18 32 -52 8 -70C-14 -86 -54 -88 -78 -74C-94 -64 -100 -50 -103 -40C-106 -34 -110 -32 -112 -26C-112 -20 -110 -16 -114 -10C-118 -6 -120 -2 -119 2C-118 8 -116 14 -114 21L-72 24C-58 20 -46 12 -34 10C-26 9 -20 13 -13 9C-6 6 2 9 8 -2Z'
const JAW = 'M-14 2C-9 8 -9 26 -13 38C-17 45 -28 47 -42 45C-66 43 -92 47 -106 43C-114 40 -117 32 -113 26L-72 27C-56 26 -44 16 -38 2C-33 8 -26 12 -22 8C-20 4 -18 1 -14 2Z'
const HINGE: Pt = [-16, 4]
const SOCKET = 'M-102 -28C-96 -36 -76 -36 -66 -26C-60 -18 -66 -4 -78 -3C-92 -2 -104 -14 -102 -28Z'
const NOSE = 'M-106 -6C-102 -4 -100 4 -102 12C-104 14 -108 14 -110 12C-111 4 -110 -2 -106 -6Z'
const FOSSA = 'M-66 -26C-52 -32 -30 -28 -20 -14C-18 -8 -22 -2 -32 -2C-48 -1 -60 -8 -66 -26Z'
const ARCH = 'M-74 -1C-62 3 -46 2 -34 -1C-26 -3 -20 0 -15 3'
// Dentes (x, comprimento) presos na borda do maxilar e da mandíbula; o terceiro de cima e o segundo de baixo são presas.
const UPPER_TEETH = [[-110, 8], [-104.5, 8], [-98, 15], [-91.5, 7], [-85.5, 7], [-79.5, 6], [-74, 5.5]]
const LOWER_TEETH = [[-108, 6], [-101.5, 13], [-95, 6], [-89, 6], [-83, 5.5], [-77, 5]]
const tooth = ([x, h]: number[], y: number, dir: number) =>
  `M${num(x - 2.6)} ${num(y)}Q${num(x - 2.4)} ${num(y + h * dir)} ${num(x)} ${num(y + (h + 1) * dir)}Q${num(x + 2.4)} ${num(y + h * dir)} ${num(x + 2.6)} ${num(y)}Z`
// Sutura do crânio: zigue-zague miúdo de a até b.
const suture = (a: Pt, b: Pt, seed: number) =>
  `M${pt(a)}${samples(Math.round(dist(a, b) / 3)).slice(1).map((t, i) => `L${pt(along(a, angleOf(a, b))(dist(a, b) * t, (noise(seed + i) - 0.5) * 3.2))}`).join('')}`
const SUTURES = [suture([-48, -86], [-62, -30], 3), suture([4, -72], [22, -30], 9), suture([-56, -26], [-6, -20], 17)].join('')
// Danos no crânio por faixa: rachadura no alto (≤75%), um pedaço arrancado (≤50%), sobrancelha e mandíbula rachadas (≤25%).
const CRACK = 'M-24 -86L-28 -74L-22 -66L-29 -56L-25 -48M-28 -74L-36 -70'
const BREACH = 'M-66 -76L-57 -82L-49 -78L-47 -68L-55 -62L-64 -66Z'
const BREACH_CRACK = 'M-47 -68L-40 -60L-42 -50'
const LATE_CRACKS = 'M-106 -40L-98 -44L-94 -38L-86 -42M-70 44L-66 36L-70 30'
/**
 * Relevo do crânio: arco da sobrancelha (supraorbital) saltado sobre a órbita, linha temporal onde o músculo da
 * mastigação se prendia, processo mastoide atrás do ouvido, protuberância da nuca, osso nasal na raiz do nariz, a
 * maçã do rosto (zigomático) e a sombra do maxilar sob ela, a borda funda da órbita e a margem dos alvéolos, de onde
 * saem as raízes dos dentes.
 */
const BROW = 'M-110 -32C-102 -42 -82 -44 -64 -32'
const TEMPORAL_LINE = 'M-90 -60C-72 -76 -36 -80 -8 -66C4 -58 10 -46 8 -32'
const MASTOID = 'M-6 4C-2 10 -4 17 -9 19C-12 15 -13 9 -11 4Z'
const OCCIPUT = 'M22 -40C26 -32 24 -22 17 -16'
const NASAL = 'M-104 -26C-108 -20 -110 -13 -107 -6'
const CHEEK = 'M-66 -24C-58 -14 -60 -4 -70 0'
const MAXILLA = 'M-100 -2C-92 4 -82 8 -72 8L-72 22C-84 22 -100 21 -113 20C-112 12 -106 4 -100 -2Z'
const SOCKET_RIM = 'M-101 -29C-95 -35 -78 -35 -67 -27'
const SOCKET_DEPTH = 'M-96 -26C-90 -31 -78 -30 -72 -24C-70 -16 -76 -9 -84 -9C-92 -9 -98 -16 -96 -26Z'
const ALVEOLI_UP = 'M-114 20C-100 21.4 -86 22 -72 23'
const ALVEOLI_LOW = 'M-112 27.4C-100 28.6 -88 28.6 -75 28'
// Mandíbula: borda de trás do ramo, processo coronoide sob o arco do zigomático, ângulo e a linha oblíqua.
const RAMUS = 'M-20 6C-26 14 -28 26 -26 36C-24 40 -20 42 -16 40'
const CORONOID = 'M-40 4C-37 -4 -32 -8 -28 -4C-28 0 -32 4 -36 6Z'
const OBLIQUE = 'M-36 10C-46 22 -60 30 -76 32'
// Manchas de líquen no alto do crânio (centro, raio e semente).
const SKULL_LICHEN: [Pt, number, number][] = [[[-36, -74], 7, 600], [[-12, -64], 5, 610], [[4, -46], 6, 620], [[-60, -66], 4, 630], [[-24, -80], 3, 640]]

// Mancha irregular em volta de c, de raio r.
const blob = (c: Pt, r: number, seed: number) => `M${samples(9).slice(0, -1).map((t, i) => pt(add(c, polar(r * (0.55 + noise(seed + i) * 0.55), t * 360)))).join('L')}Z`

// Líquen: mancha escura, uma mais clara por cima e pontos miúdos, que se espalham conforme o osso é mais velho.
function Lichen({ spots, scale = 1 }: { spots: [Pt, number, number][]; scale?: number }) {
  return (
    <g opacity={0.75}>
      {spots.map(([c, r, seed]) => (
        <g key={seed}>
          <path d={blob(c, r * scale, seed)} fill={LICHEN[0]} opacity={0.7} />
          <path d={blob(add(c, [-r * 0.2 * scale, -r * 0.2 * scale]), r * 0.55 * scale, seed + 50)} fill={LICHEN[1]} opacity={0.8} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={num(c[0] + (noise(seed + 70 + i) - 0.5) * r * 2.4 * scale)} cy={num(c[1] + (noise(seed + 80 + i) - 0.5) * r * 2.4 * scale)} r={num(0.6 * scale + noise(seed + 90 + i) * 0.6 * scale)} fill={LICHEN[2]} />
          ))}
        </g>
      ))}
    </g>
  )
}

// Derrotado, o crânio cai preso ao pescoço, acompanhando o corpo; ao bater no chão, solta-se e rola para a esquerda
// até parar de topo, com a mandíbula para cima. Rola sem escorregar: a cada passo gira em torno do ponto do contorno
// (pontos dos caminhos, já na escala) que toca o chão. Os ângulos são o giro total do crânio na tela.
const OUTLINE: Pt[] = [CRANIUM, JAW].flatMap((d) => (d.match(/-?[\d.]+ -?[\d.]+/g) ?? []).map((p) => p.split(' ').map((n) => Number(n) * SKULL) as Pt))
const lowest = (turn: number) => OUTLINE.map((p) => spin(p, turn)).reduce((a, b) => (b[1] > a[1] ? b : a))
const LANDED = DEAD_TILT + REST.head
const STOPPED = -180
const ROLL_STEPS = 8
const rollPath = (n: number) => {
  const path: Pt[] = [[DEAD_NECK[0], GROUND - lowest(LANDED)[1]]]
  for (let i = 1; i <= n; i++) {
    const [a, b] = [LANDED + ((STOPPED - LANDED) * (i - 1)) / n, LANDED + ((STOPPED - LANDED) * i) / n]
    const touch = add(path[i - 1], lowest(a))
    path.push([add(touch, spin(sub(path[i - 1], touch), b - a))[0], GROUND - lowest(b)[1]])
  }
  return path
}
// Crânio com o côndilo em at e giro total turn, no sistema da última vértebra caída.
const skullAt = (at: Pt, turn: number) => ({ head: turn - DEAD_TILT, loose: spin(sub(at, DEAD_NECK), -DEAD_TILT) })
const ROLL = rollPath(ROLL_STEPS * 8).filter((_, i) => i % 8 === 0)
const DEAD: Frame = { spine: DEAD_TURNS, ...skullAt(ROLL[0], LANDED), drop: FALL, fold: 1, arms: ARMS.map((arm) => armAngles(arm, DEAD_TURNS, FALL, arm.dead, HAND - 4, 0.5)) }
// A queda: o corpo desaba até 55% do tempo; no resto, só o crânio rola.
const DYING = [REST, ...ROLL.map((at, i) => ({ ...DEAD, ...skullAt(at, LANDED + ((STOPPED - LANDED) * i) / ROLL_STEPS) }))]
const DYING_TIMES = [0, ...samples(ROLL_STEPS).map((t) => num(0.55 + 0.45 * t))].join(';')

// Borda da terra junto ao buraco, na frente da bacia.
const HOLE_LIP = 'M452 312C458 297 470 291 482 291C496 291 506 298 512 312Z'

/** Instante a instante, o giro de cada junta; once: a queda da derrota, uma vez só, disparada no efeito. */
type Rig = { frames: Frame[]; dur: string; once: boolean }

// Grupo que passa pelos valores (de giro ou deslocamento) dos quadros: em ciclo ou, na queda, uma vez só e fica.
function Motion({ rig, type, value, children }: { rig: Rig; type: 'rotate' | 'translate'; value: (f: Frame) => string; children: ReactNode }) {
  const values = rig.frames.map(value)
  const still = STILL || values.length === 1
  return (
    <g transform={`${type}(${values[still ? values.length - 1 : 0]})`}>
      {!still && (
        <animateTransform key={rig.dur} className={rig.once ? 'gasha-fall' : undefined} attributeName="transform" type={type} values={values.join(';')} dur={rig.dur}
          keyTimes={rig.once ? DYING_TIMES : undefined} begin={rig.once ? 'indefinite' : undefined} fill={rig.once ? 'freeze' : undefined} repeatCount={rig.once ? undefined : 'indefinite'} />
      )}
      {children}
    </g>
  )
}

// Junta: gira o grupo (e o que vem depois na cadeia) em torno de at, no desenho em pé, pelos ângulos dos quadros.
function Joint({ rig, angle, at, children }: { rig: Rig; angle: (f: Frame) => number; at: Pt; children: ReactNode }) {
  return <Motion rig={rig} type="rotate" value={(f) => `${num(angle(f))} ${pt(at)}`}>{children}</Motion>
}

// Coluna da vértebra k até upto, aninhada: cada uma gira na sua junta e leva as de cima. Cada camada refaz os mesmos
// giros, para o lado de lá ficar todo atrás e o de cá todo na frente; draw diz o que a camada põe em cada vértebra.
// Na quebra, o pedaço de cima também se desloca.
function Spine({ rig, upto, draw, k = 0 }: { rig: Rig; upto: number; draw: (k: number) => ReactNode; k?: number }) {
  const joint = (
    <Joint rig={rig} angle={(f) => f.spine[k]} at={SPINE[k]}>
      {draw(k)}
      {k < upto && <Spine rig={rig} upto={upto} draw={draw} k={k + 1} />}
    </Joint>
  )
  return k === BREAK ? <Motion rig={rig} type="translate" value={(f) => pt(f.drop)}>{joint}</Motion> : joint
}

function Bone({ a, b, ra, rb, fill, pointed }: { a: Pt; b: Pt; ra: number; rb: number; fill: string; pointed?: boolean }) {
  const { d, shine, shade } = boneOf(a, b, ra, rb, pointed)
  return (
    <g>
      <path d={d} fill={fill} stroke={EDGE} strokeWidth={0.9} strokeLinejoin="round" />
      <path d={shade} fill="none" stroke={EDGE} strokeWidth={Math.min(ra, rb) * 0.5} strokeLinecap="round" opacity={0.3} />
      <path d={shine} fill="none" stroke={LIGHT} strokeWidth={0.9} strokeLinecap="round" opacity={0.45} />
    </g>
  )
}

function Rib({ rig, k, far, fill, broken }: { rig: Rig; k: number; far: boolean; fill: string; broken: boolean }) {
  const d = ribOf(k, far)
  const [s0, h0] = ribBase(k, far)
  // Quebrada, a costela acaba no meio.
  const cut = broken ? { pathLength: 1, strokeDasharray: '0.5 1' } : {}
  const head = onSeg(k)(s0, h0)
  // As que chegam ao esterno terminam em cartilagem costal, amarelada e sem o brilho do osso.
  const cartilage = !far && !broken && k >= STERNAL
  return (
    <Joint rig={rig} angle={(f) => f.fold * RIB_FOLD[k]} at={head}>
      <g fill="none" strokeLinecap="round">
        <path d={d} stroke={EDGE} strokeWidth={5.6} {...cut} />
        <path d={d} stroke={fill} strokeWidth={3.8} {...cut} />
        {cartilage && <path d={d} stroke={CARTILAGE} strokeWidth={3.6} pathLength={1} strokeDasharray="0 0.8 0.2" strokeLinecap="butt" />}
        <path d={d} stroke={EDGE} strokeWidth={0.8} opacity={0.3} transform="translate(0.7 1.1)" {...cut} />
        {!far && <path d={d} stroke={LIGHT} strokeWidth={1} opacity={0.4} pathLength={1} strokeDasharray={broken ? '0.5 1' : cartilage ? '0.78 1' : undefined} />}
      </g>
      {!far && <circle cx={num(head[0])} cy={num(head[1])} r={3} fill={fill} stroke={EDGE} strokeWidth={0.7} />}
      {broken && <path d={splinterOf(k, far)} fill={fill} stroke={EDGE} strokeWidth={0.6} />}
    </Joint>
  )
}

// Falange i do dedo (juntas j) em diante, aninhadas: abre com a mão no ar e fecha em garra no chão; missing tira as
// últimas (dedo quebrado, sem a garra).
function Digit({ rig, side, j, fill, missing = 0, i = 0 }: { rig: Rig; side: number; j: Pt[]; fill: string; missing?: number; i?: number }) {
  if (i >= j.length - 2 - missing) return null
  const tip = i === j.length - 3
  return (
    <Joint rig={rig} angle={(f) => f.arms[side].open * OPEN[i]} at={j[i + 1]}>
      <Bone a={j[i + 1]} b={j[i + 2]} ra={3 - i * 0.35} rb={2.6 - i * 0.35} fill={fill} pointed={tip} />
      {/* Nó da junta entre as falanges, saltado em cima. */}
      {i > 0 && <ellipse cx={num(j[i + 1][0])} cy={num(j[i + 1][1])} rx={2.9 - i * 0.3} ry={2.4 - i * 0.3} fill={fill} stroke={EDGE} strokeWidth={0.5} />}
      <Digit rig={rig} side={side} j={j} fill={fill} missing={missing} i={i + 1} />
    </Joint>
  )
}

// Braço do lado side (0 de cá, 1 de lá): úmero, ulna e rádio, carpo, metacarpos e dedos, cada osso na sua junta.
function ArmBones({ rig, side, s, fill }: { rig: Rig; side: number; s: number; fill: string }) {
  const arm = ARMS[side]
  const fore = along(arm.elbow, angleOf(arm.elbow, arm.wrist))
  const upper = along(arm.elbow, angleOf(arm.elbow, arm.shoulder))
  const len = dist(arm.elbow, arm.wrist)
  // Cotovelo: os epicôndilos do úmero dos dois lados e o olécrano, a ponta da ulna, saltado para trás.
  const olecranon = `M${pt(fore(-3, 5))}C${pt(fore(-12, 8))} ${pt(fore(-15, 1))} ${pt(fore(-9, -2))}Z`
  const spots: [Pt, number, number][] = [[lerp(arm.shoulder, arm.elbow, 0.3), 4.5, 700 + side * 20], [lerp(arm.shoulder, arm.elbow, 0.62), 3, 710 + side * 20]]
  return (
    <Joint rig={rig} angle={(f) => f.arms[side].upper} at={arm.shoulder}>
      <Bone a={arm.shoulder} b={arm.elbow} ra={11} rb={9} fill={fill} />
      <path d={`M${pt(upper(30, -3))}Q${pt(upper(dist(arm.elbow, arm.shoulder) * 0.5, -5))} ${pt(upper(dist(arm.elbow, arm.shoulder) - 26, -2))}`} fill="none" stroke={EDGE} strokeWidth={0.8} opacity={0.3} />
      {[8, -8].map((h) => <circle key={h} cx={num(upper(3, h)[0])} cy={num(upper(3, h)[1])} r={3.4} fill={fill} stroke={EDGE} strokeWidth={0.7} />)}
      <Lichen spots={spots} scale={0.8 + s * 0.12} />
      {side === 0 && s >= 1 && <path d={crackOn(arm.shoulder, arm.elbow)} fill="none" stroke={EDGE} strokeWidth={1.1} />}
      <Joint rig={rig} angle={(f) => f.arms[side].fore} at={arm.elbow}>
        <path d={olecranon} fill={fill} stroke={EDGE} strokeWidth={0.8} />
        <Bone a={fore(-7, 1)} b={fore(len, 2.4)} ra={7} rb={4} fill={fill} />
        <Bone a={fore(2, -3.5)} b={fore(len, -2.8)} ra={4.6} rb={6} fill={fill} />
        {/* Membrana entre ulna e rádio, ressecada, e os processos estiloides no punho. */}
        <path d={`M${pt(fore(14, -0.6))}L${pt(fore(len - 14, -0.2))}`} stroke={DIRT} strokeWidth={1.2} opacity={0.45} />
        {[[len + 1.5, 4.4], [len + 2.5, -5]].map(([a, h]) => <circle key={h} cx={num(fore(a, h)[0])} cy={num(fore(a, h)[1])} r={2.2} fill={fill} stroke={EDGE} strokeWidth={0.6} />)}
        {side === 1 && s >= 2 && <path d={crackOn(fore(2, -3.5), fore(len, -2.8))} fill="none" stroke={EDGE} strokeWidth={1.1} />}
        <Joint rig={rig} angle={(f) => f.arms[side].hand} at={arm.wrist}>
          {arm.carpus.map(({ at, r }, i) => (
            <ellipse key={i} cx={num(at[0])} cy={num(at[1])} rx={num(r * 1.2)} ry={r} transform={`rotate(${HAND + noise(i + 720) * 40} ${pt(at)})`} fill={fill} stroke={EDGE} strokeWidth={0.7} />
          ))}
          <path d={blob(arm.carpus[5].at, 5, 730 + side)} fill={DIRT} opacity={0.35} />
          {arm.fingers.map((j, i) => (
            <g key={i}>
              <Bone a={j[0]} b={j[1]} ra={2.8} rb={3.1} fill={fill} />
              <circle cx={num(j[1][0])} cy={num(j[1][1])} r={3.3} fill={fill} stroke={EDGE} strokeWidth={0.6} />
              <circle cx={num(j[1][0] - 0.8)} cy={num(j[1][1] - 1)} r={0.9} fill={LIGHT} opacity={0.6} />
              <Digit rig={rig} side={side} j={j} fill={fill} missing={lostCount(`finger:${side}:${i}`, s)} />
            </g>
          ))}
        </Joint>
      </Joint>
    </Joint>
  )
}

// Crânio no alto do pescoço, com a mandíbula batendo os dentes num relógio próprio (rajadas), mais fraca a cada faixa.
function Skull({ rig, s, fill }: { rig: Rig; s: number; fill: string }) {
  const chatter = [0, -1, -0.12, -0.8, 0, -0.9, 0, 0].map((k) => `${num(k * JAW_OPEN[s])} ${pt(HINGE)}`)
  const glow = GLOW[s]
  return (
    <Motion rig={rig} type="translate" value={(f) => pt(f.loose)}>
      <Joint rig={rig} angle={(f) => f.head} at={NECK}>
        <g transform={`translate(${pt(NECK)}) scale(${SKULL})`}>
          {/* No ataque a mandíbula escancara de vez, além do bater de dentes. */}
          <g className="gasha-roar" style={{ transformOrigin: `${HINGE[0]}px ${HINGE[1]}px` }}>
            <g transform={`rotate(${s === 4 ? `-8 ${pt(HINGE)}` : chatter[0]})`}>
              {!STILL && s < 4 && <animateTransform key={s} attributeName="transform" type="rotate" values={chatter.join(';')} keyTimes="0;.05;.1;.15;.2;.25;.3;1" dur={`${CHATTER[s]}s`} repeatCount="indefinite" />}
              {LOWER_TEETH.map((t, i) => !lost(`lower:${i}`, s) && <path key={i} d={tooth(t, 27, -1)} fill={fill} stroke={EDGE} strokeWidth={0.6} />)}
              <path d={JAW} fill={fill} stroke={EDGE} strokeWidth={1} strokeLinejoin="round" />
              <path d={JAW} fill="url(#gasha-skull-form)" />
              <path d={RAMUS} fill="none" stroke={EDGE} strokeWidth={1.4} opacity={0.35} />
              <path d={OBLIQUE} fill="none" stroke={LIGHT} strokeWidth={1.2} strokeLinecap="round" opacity={0.4} />
              <path d={ALVEOLI_LOW} fill="none" stroke={EDGE} strokeWidth={0.8} opacity={0.4} />
              {LOWER_TEETH.map(([x], i) => !lost(`lower:${i}`, s) && <path key={i} d={`M${x - 0.8} 26.4v-3`} stroke={LIGHT} strokeWidth={0.7} opacity={0.6} />)}
              <circle cx={-92} cy={36} r={1.6} fill={HOLE} />
              {s >= 3 && <path d={LATE_CRACKS} fill="none" stroke={EDGE} strokeWidth={1.1} />}
            </g>
          </g>
          <path d={CRANIUM} fill={fill} stroke={EDGE} strokeWidth={1.1} strokeLinejoin="round" />
          <path d={CRANIUM} fill="url(#gasha-skull-form)" />
          <path d={MAXILLA} fill={EDGE} opacity={0.12} />
          <path d={FOSSA} fill={HOLE} opacity={0.42} />
          <path d="M-76 2C-66 8 -52 13 -38 11C-48 17 -62 20 -72 22Z" fill={HOLE} opacity={0.25} />
          <path d={CORONOID} fill={fill} stroke={EDGE} strokeWidth={0.7} opacity={0.85} />
          <path d={ARCH} fill="none" stroke={EDGE} strokeWidth={6} strokeLinecap="round" />
          <path d={ARCH} fill="none" stroke={fill} strokeWidth={4.2} strokeLinecap="round" />
          <path d={ARCH} fill="none" stroke={LIGHT} strokeWidth={1} strokeLinecap="round" opacity={0.5} transform="translate(0 -1)" />
          <path d={CHEEK} fill="none" stroke={EDGE} strokeWidth={1} opacity={0.35} />
          <path d={MASTOID} fill={fill} stroke={EDGE} strokeWidth={0.8} />
          <path d={MASTOID} fill="url(#gasha-skull-form)" />
          <ellipse cx={-13} cy={0} rx={2.6} ry={3.2} fill={HOLE} />
          <path d={OCCIPUT} fill="none" stroke={EDGE} strokeWidth={1.2} opacity={0.3} />
          <path d={TEMPORAL_LINE} fill="none" stroke={EDGE} strokeWidth={0.8} opacity={0.25} />
          <path d={TEMPORAL_LINE} fill="none" stroke={LIGHT} strokeWidth={0.8} opacity={0.3} transform="translate(0 1.4)" />
          <path d={SUTURES} fill="none" stroke={EDGE} strokeWidth={0.7} opacity={0.55} />
          {PITS.map(([x, y], i) => <circle key={i} cx={num(x)} cy={num(y)} r={num(0.6 + noise(i + 680) * 0.9)} fill={EDGE} opacity={0.3} />)}
          <g clipPath="url(#gasha-cranium-clip)">
            <Lichen spots={SKULL_LICHEN} scale={1 + s * 0.15} />
          </g>
          <path d={BROW} fill="none" stroke={EDGE} strokeWidth={3} strokeLinecap="round" opacity={0.18} transform="translate(0 2)" />
          <path d="M-110 -34C-100 -42 -82 -43 -68 -32" fill="none" stroke={LIGHT} strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
          <path d={NASAL} fill="none" stroke={EDGE} strokeWidth={0.9} opacity={0.4} />
          <path d={SOCKET} fill={HOLE} />
          <path d={SOCKET_DEPTH} fill="url(#gasha-socket)" />
          <path d={SOCKET_RIM} fill="none" stroke={LIGHT} strokeWidth={1.1} strokeLinecap="round" opacity={0.3} transform="translate(0 2)" />
          <path d={ALVEOLI_UP} fill="none" stroke={EDGE} strokeWidth={0.8} opacity={0.4} />
          {glow > 0 && (
            <g opacity={glow}>
              <circle cx={-86} cy={-17} r={16} fill="url(#gasha-halo)" />
              <ellipse className={`gasha-glow ${s === 3 ? 'dying' : ''}`} cx={-86} cy={-17} rx={4.2} ry={3.6} fill="url(#gasha-eye)" />
              <circle cx={-86.5} cy={-17.5} r={1.2} fill="#F4FFFF" />
            </g>
          )}
          <path d={NOSE} fill={HOLE} />
          {UPPER_TEETH.map((t, i) => !lost(`upper:${i}`, s) && (
            <g key={i}>
              <path d={tooth(t, 22 + (t[0] + 112) * 0.05, 1)} fill={fill} stroke={EDGE} strokeWidth={0.6} />
              <path d={`M${t[0] - 0.8} ${num(23.4 + (t[0] + 112) * 0.05)}v${num(t[1] * 0.5)}`} stroke={LIGHT} strokeWidth={0.7} opacity={0.6} />
            </g>
          ))}
          {/* Miasma: no ataque, o bafo da cova sai da boca em direção ao aluno. */}
          {s < 4 && [0, 1, 2, 3, 4].map((i) => (
            <circle key={i} className="gasha-breath" cx={-112} cy={26} r={10 + i * 3} fill="url(#gasha-miasma)" style={{ '--i': i } as CSSProperties} />
          ))}
          {s >= 1 && <path d={CRACK} fill="none" stroke={EDGE} strokeWidth={1.2} strokeLinejoin="round" />}
          {s >= 2 && (
            <g>
              <path d={BREACH} fill={HOLE} stroke={LIGHT} strokeWidth={0.8} strokeOpacity={0.4} />
              <path d={BREACH_CRACK} fill="none" stroke={EDGE} strokeWidth={1.1} />
            </g>
          )}
        </g>
      </Joint>
    </Motion>
  )
}

// Onde o osso solto estava no desenho em pé, para a queda começar dali.
const sourceOf = (part: string): Pt => {
  const [kind, a, b] = part.split(':')
  const k = Number(a)
  if (kind === 'upper' || kind === 'lower') return add(NECK, [(kind === 'upper' ? UPPER_TEETH : LOWER_TEETH)[k][0] * SKULL, 24 * SKULL])
  if (kind === 'finger') return ARMS[k].fingers[Number(b)].slice(-1)[0]
  if (kind === 'spike') return onSeg(k)(SEG_LEN[k] * 0.2, 12)
  if (kind === 'clavicle') return onSeg(SHOULDER)(0, -26)
  return lerp(onSeg(k)(...(ribBase(k, kind === 'farRib') as Pt)), ribTip(k), 0.6)
}

// Osso solto deitado no chão, a partir da ponta esquerda.
function Piece({ part, fill }: { part: string; fill: string }) {
  const [kind, a] = part.split(':')
  if (kind === 'upper' || kind === 'lower') return <path d={tooth([0, 7], 0, 1)} fill={fill} stroke={EDGE} strokeWidth={0.6} />
  if (kind === 'finger') return <Bone a={[0, 0]} b={[11, 0]} ra={2.4} rb={2} fill={fill} pointed />
  if (kind === 'spike') return <path d="M0 0L10 0L3 -9Z" fill={fill} stroke={EDGE} strokeWidth={0.8} strokeLinejoin="round" />
  if (kind === 'clavicle') return <Bone a={[0, 0]} b={[32, -2]} ra={3.2} rb={3} fill={fill} />
  const len = RIBS[Number(a)] * (kind === 'halfRib' ? 0.5 : 0.9)
  const d = `M0 0C${num(len * 0.25)} ${num(-len * 0.18)} ${num(len * 0.7)} ${num(-len * 0.2)} ${num(len)} ${num(-len * 0.05)}`
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={EDGE} strokeWidth={5.6} />
      <path d={d} stroke={fill} strokeWidth={3.8} />
    </g>
  )
}

// Isca: ossos de gente sem enterro (nozarashi) espalhados no mato em volta do buraco, do tamanho de um homem, sem
// sinal do gigante. Cada um diz onde está, o giro e o que é: crânio (com a mandíbula solta ao lado), osso longo,
// costela ou vértebra. Num dos crânios cresce susuki pela órbita, a imagem clássica do crânio no campo.
type LureBone = { at: Pt; turn: number; kind: 'skull' | 'long' | 'rib' | 'vertebra'; size: number }
const LURE_BONES: LureBone[] = [
  { at: [360, 314], turn: 0, kind: 'skull', size: 0.16 },
  { at: [540, 314], turn: 180, kind: 'skull', size: 0.14 },
  { at: [418, 316], turn: -12, kind: 'skull', size: 0.15 },
  { at: [384, 318], turn: 8, kind: 'long', size: 44 },
  { at: [520, 312], turn: -18, kind: 'long', size: 38 },
  { at: [574, 320], turn: 4, kind: 'long', size: 46 },
  { at: [300, 320], turn: -6, kind: 'long', size: 34 },
  { at: [452, 320], turn: -6, kind: 'rib', size: 30 },
  { at: [470, 314], turn: 14, kind: 'rib', size: 26 },
  { at: [330, 322], turn: 170, kind: 'rib', size: 28 },
  { at: [500, 322], turn: 0, kind: 'vertebra', size: 1 },
  { at: [508, 320], turn: 0, kind: 'vertebra', size: 0.9 },
  { at: [404, 322], turn: 0, kind: 'vertebra', size: 1 },
]
const LURE_SUSUKI = [[-6, -38, 10], [2, -46, 4], [10, -34, -6], [-12, -30, 14]]
// Para onde os ossos voam ao serem chamados: a boca do buraco.
const MOUTH: Pt = [482, 300]
// Torrões que espirram do buraco quando o esqueleto rompe a terra: deslocamento e raio.
const CLODS = [[-64, -70, 4], [-30, -100, 3], [18, -112, 3.4], [56, -84, 4], [84, -46, 3], [-86, -38, 3.6], [2, -128, 2.6], [40, -60, 2.4]]

function LureBone({ bone, fill }: { bone: LureBone; fill: string }) {
  const { at, turn, kind, size } = bone
  if (kind === 'skull') {
    return (
      <g transform={`translate(${pt(at)}) rotate(${turn}) scale(${size})`}>
        <g transform="translate(-30 8) rotate(30)">
          <path d={JAW} fill={fill} stroke={EDGE} strokeWidth={4} strokeLinejoin="round" />
        </g>
        <path d={CRANIUM} fill={fill} stroke={EDGE} strokeWidth={4.5} strokeLinejoin="round" />
        <path d={CRANIUM} fill="url(#gasha-skull-form)" />
        <path d={FOSSA} fill={HOLE} opacity={0.42} />
        <path d={SOCKET} fill={HOLE} />
        <path d={NOSE} fill={HOLE} />
        <path d={SUTURES} fill="none" stroke={EDGE} strokeWidth={2.4} opacity={0.55} />
        {UPPER_TEETH.slice(0, 4).map((t, i) => <path key={i} d={tooth(t, 22, 1)} fill={fill} stroke={EDGE} strokeWidth={2} />)}
      </g>
    )
  }
  if (kind === 'vertebra') return <g transform={`translate(${pt(at)}) scale(${size})`}><path d="M-5 0C-6 -5 -3 -7 0 -7C3 -7 6 -5 5 0ZM-1 -7L1 -13L3 -7" fill={fill} stroke={EDGE} strokeWidth={0.8} /></g>
  if (kind === 'rib') {
    const d = `M0 0C${num(size * 0.25)} ${num(-size * 0.2)} ${num(size * 0.7)} ${num(-size * 0.22)} ${num(size)} ${num(-size * 0.06)}`
    return (
      <g transform={`translate(${pt(at)}) rotate(${turn})`} fill="none" strokeLinecap="round">
        <path d={d} stroke={EDGE} strokeWidth={3.8} />
        <path d={d} stroke={fill} strokeWidth={2.4} />
      </g>
    )
  }
  return <g transform={`translate(${pt(at)}) rotate(${turn})`}><Bone a={[0, 0]} b={[size, 0]} ra={3.4} rb={3} fill={fill} /></g>
}

// Ossos da isca. Ao sair dela (gather) voam para o buraco e somem; curado de volta (scatter), saem dele e se espalham.
function LureBones({ entry }: { entry: 'still' | 'gather' | 'scatter' }) {
  const [skull] = LURE_BONES
  return (
    <g>
      {LURE_BONES.map((bone, i) => {
        const [fx, fy] = sub(MOUTH, bone.at)
        return (
          <g key={i} className={entry === 'still' ? undefined : `gasha-${entry}`}
            style={{ '--fx': `${num(fx)}px`, '--fy': `${num(fy)}px`, '--delay': `${num(i * 0.06)}s` } as CSSProperties}>
            <ellipse cx={bone.at[0] + 4} cy={bone.at[1] + 2} rx={bone.kind === 'skull' ? 16 : 10} ry="2" fill="#000" opacity={0.3} />
            <LureBone bone={bone} fill={BONE[1]} />
          </g>
        )
      })}
      {entry === 'still' && LURE_SUSUKI.map(([dx, dy, lean], k) => (
        <g key={k} className="gasha-reed" style={{ '--i': k } as CSSProperties}>
          <path d={`M${num(skull.at[0] - 17)} ${num(skull.at[1] - 3)}Q${num(skull.at[0] - 17 + dx * 0.4)} ${num(skull.at[1] + dy * 0.5)} ${num(skull.at[0] - 17 + dx)} ${num(skull.at[1] + dy)}`}
            fill="none" stroke="#5A6440" strokeWidth={1} />
          <path d={`M${num(skull.at[0] - 17 + dx)} ${num(skull.at[1] + dy)}q${lean * 0.4} 5 ${lean * 0.6} 13`} fill="none" stroke="#D8D2BE" strokeWidth={2} strokeLinecap="round" opacity={0.75} />
        </g>
      ))}
    </g>
  )
}

/**
 * Gashadokuro da batalha: esqueleto gigante saindo da terra, procedural como o dragão. Cada osso é um grupo aninhado
 * que gira na sua junta (vértebra por vértebra, úmero, antebraço, mão e cada falange), tudo no mesmo relógio (SMIL):
 * o tronco ondula e sobe a cada mão que bate no chão, as mãos, alternadas, sobem e batem no mesmo lugar (ele sai de
 * um buraco fixo, não anda), abrindo os dedos no ar e apertando a garra no chão, e a mandíbula bate os dentes em
 * rajadas. Proporções humanas: crânio do tamanho real diante do tórax largo e das mãos grandes. Nos olhos brilha uma
 * luz amarela, das costas sobe fumaça e fogos-fátuos flutuam em volta. O desenho se degrada por faixa de vida:
 * rachaduras (≤75%), crânio furado (≤50%), ossos escurecidos, mais quebras, cabeça pendendo, olhos piscando para
 * apagar e menos fumaça (≤25%); a cada faixa mais costelas, dentes, falanges e processos caem e ficam espalhados no
 * chão (LOSSES); derrotado, a coluna quebra: o toco fica no buraco e o resto cai estendido no chão, com as costelas
 * achatadas; o crânio cai preso ao pescoço e, ao bater no chão, solta-se e rola até parar de topo.
 *
 * O cenário é o palácio em ruínas de Sōma (SomaPalace), onde a princesa Takiyasha lê o encantamento. Acima de LURE da
 * vida é a isca: só ossos de gente espalhados no mato em volta do buraco (LureBones). Ao sair dela os ossos voam para
 * o buraco, a terra espirra e o esqueleto sobe dele; curado de volta, afunda e os ossos se espalham de novo.
 */
const LURE = 0.875
const RISE_MS = 2600
const SINK_MS = 1600

export function Gashadokuro({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const lure = max > 0 && hp / max > LURE
  const rise = useTurnOn(!lure, RISE_MS)
  const sink = useTurnOn(lure, SINK_MS)
  const svg = useRef<SVGSVGElement>(null)
  const rig: Rig = { frames: framesOf(s), dur: s === 4 ? '2.2s' : `${CYCLE[s]}s`, once: s === 4 }
  const [bone, far] = [BONE[s], FAR[s]]

  // A queda começa quando a última faixa aparece (o SMIL inserido depois do início do documento não roda sozinho).
  useEffect(() => {
    if (s === 4) svg.current?.querySelectorAll<SVGAnimationElement>('.gasha-fall').forEach((a) => a.beginElement())
  }, [s])

  return (
    <svg ref={svg} className={`gasha ${s === 4 ? 'dead' : ''}`} viewBox="0 0 680 330" role="img"
      aria-label={lure ? `Ossos espalhados no mato do palácio em ruínas de Sōma, com ${hp} de ${max} pontos de vida` : `Gashadokuro com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="gasha-skull-form" cx=".4" cy=".25" r=".85">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#1A120B" stopOpacity={0.5} />
        </radialGradient>
        <radialGradient id="gasha-eye">
          <stop offset="0" stopColor="#FFFDE8" />
          <stop offset=".35" stopColor="#FFE58A" />
          <stop offset=".75" stopColor="#E0A630" stopOpacity={0.6} />
          <stop offset="1" stopColor="#E0A630" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="gasha-halo">
          <stop offset="0" stopColor="#FFE27A" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FFE27A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="gasha-smoke">
          <stop offset="0" stopColor="#E4EED8" stopOpacity={0.7} />
          <stop offset=".55" stopColor="#CFDDBE" stopOpacity={0.3} />
          <stop offset="1" stopColor="#CFDDBE" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="gasha-aura">
          <stop offset="0" stopColor="#D8E8C2" stopOpacity={0.35} />
          <stop offset="1" stopColor="#D8E8C2" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="gasha-onibi" cy=".6">
          <stop offset="0" stopColor="#ECFFFF" />
          <stop offset=".45" stopColor="#6FD8F2" stopOpacity={0.85} />
          <stop offset="1" stopColor="#2A8FD0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="gasha-mist">
          <stop offset="0" stopColor="#D6E2E6" stopOpacity={0.4} />
          <stop offset="1" stopColor="#D6E2E6" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="gasha-socket" cx=".55" cy=".45" r=".6">
          <stop offset="0" stopColor="#000000" />
          <stop offset="1" stopColor={HOLE} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="gasha-miasma">
          <stop offset="0" stopColor="#B8C8A0" stopOpacity={0.55} />
          <stop offset=".6" stopColor="#7E9070" stopOpacity={0.25} />
          <stop offset="1" stopColor="#7E9070" stopOpacity={0} />
        </radialGradient>
        <clipPath id="gasha-cranium-clip"><path d={CRANIUM} /></clipPath>
        <linearGradient id="gasha-earth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A3D32" />
          <stop offset="1" stopColor="#211A14" />
        </linearGradient>
        <filter id="gasha-soft-shadow" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        {/* Acima da boca do buraco: o que estiver abaixo, na subida, ainda está enterrado. */}
        <clipPath id="gasha-above"><rect x="0" y="-400" width="680" height="712" /></clipPath>
      </defs>

      <SomaPalace s={s} lure={lure} event={event} />
      {!lure && <ellipse cx="400" cy="310" rx="200" ry="7" fill="#000" opacity={0.35} filter="url(#gasha-soft-shadow)" />}
      {!lure && ONIBI_SPOTS.slice(0, ONIBI[s]).map(([x, y], k) => (
        <g key={k} className="gasha-onibi" style={{ '--delay': `${-k * 1.1}s` } as CSSProperties}>
          <path d={`M${x} ${y - 16}C${x + 7} ${y - 6} ${x + 8} ${y + 4} ${x} ${y + 7}C${x - 8} ${y + 4} ${x - 7} ${y - 6} ${x} ${y - 16}Z`} fill="url(#gasha-onibi)" />
          <circle cx={x} cy={y + 1} r={3} fill="#F4FFFF" opacity={0.8} />
        </g>
      ))}

      {/* Terra revolvida em volta do buraco, atrás do esqueleto: caído, ele fica por cima dela. */}
      <path d="M380 312C400 292 440 276 482 276C526 276 562 292 592 312Z" fill="url(#gasha-earth)" stroke={EDGE} strokeWidth={0.8} />
      {[[420, 292, 5, 3], [470, 284, 4, 2.5], [528, 290, 6, 3.5], [560, 302, 4, 2.4]].map(([x, y, rx, ry], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} fill="#5E5043" opacity={0.8} />)}
      <ellipse cx="482" cy="294" rx="30" ry="7" fill={HOLE} />
      {(!lure || sink) && (
        <g clipPath="url(#gasha-above)">
          <g className={rise ? 'gasha-rise' : sink ? 'gasha-sink' : undefined}>
            {PUFFS[s] > 0 && (
              <g>
                <ellipse className="gasha-aura" cx="420" cy="150" rx="130" ry="90" fill="url(#gasha-aura)" />
                {PUFF_ART.slice(0, PUFFS[s]).map(({ at, r, dx, delay, dur }, i) => (
                  <circle key={i} className="gasha-puff" cx={num(at[0])} cy={num(at[1])} r={num(r)} fill="url(#gasha-smoke)" style={{ '--dx': `${num(dx)}px`, '--delay': `${num(delay)}s`, '--dur': `${num(dur)}s` } as CSSProperties} />
                ))}
              </g>
            )}
            {SOULS.slice(0, SOUL_COUNT[s]).map(([k, size, delay]) => (
              <g key={k} transform={`translate(${pt(onSeg(k)(SEG_LEN[k] * 0.5, 22))}) scale(${size})`}>
                <g className="gasha-soul" style={{ '--delay': `${-delay}s` } as CSSProperties}>
                  <path d={SOUL} fill="#DCE8D0" opacity={0.35} />
                  <path d={SOUL_FACE} fill="#26302A" opacity={0.55} />
                </g>
              </g>
            ))}

            <g key={event?.id} className={event?.kind}>
              {/* Do fundo para a frente: braço de lá, costelas de lá, coluna, costelas de cá, crânio, escápula e braço de cá. */}
              <Spine rig={rig} upto={SHOULDER} draw={(k) => k === SHOULDER && <ArmBones rig={rig} side={1} s={s} fill={far} />} />
              <Spine rig={rig} upto={TOP} draw={(k) => RIBS[k] > 0 && !lost(`farRib:${k}`, s) && <Rib rig={rig} k={k} far fill={far} broken={false} />} />
              <Spine rig={rig} upto={LAST} draw={(k) => (
                <g>
                  {k === 0 && (
                    <g>
                      <path d={ILIUM} fill={far} stroke={EDGE} strokeWidth={0.9} />
                      <path d={ILIAC_FOSSA} fill="none" stroke={EDGE} strokeWidth={1.2} opacity={0.3} />
                      <path d={ILIAC_CREST} fill="none" stroke={LIGHT} strokeWidth={1.4} strokeLinecap="round" opacity={0.35} />
                      <path d={blob(onSeg(0)(6, 30), 6, 740)} fill={DIRT} opacity={0.5} />
                    </g>
                  )}
                  {!lost(`spike:${k}`, s) && <path d={VERTEBRAE[k].spike} fill={far} stroke={EDGE} strokeWidth={0.8} strokeLinejoin="round" />}
                  {VERTEBRAE[k].disc && <path d={VERTEBRAE[k].disc} fill={DIRT} stroke={EDGE} strokeWidth={0.5} />}
                  <path d={VERTEBRAE[k].body} fill={bone} stroke={EDGE} strokeWidth={0.9} />
                  <path d={VERTEBRAE[k].rims} stroke={EDGE} strokeWidth={0.6} opacity={0.4} />
                  <path d={VERTEBRAE[k].waist} fill="none" stroke={LIGHT} strokeWidth={0.8} opacity={0.4} />
                  <circle cx={num(VERTEBRAE[k].foramen[0])} cy={num(VERTEBRAE[k].foramen[1])} r={1.5 * SEG_SIZE[k]} fill={HOLE} />
                  {/* As lombares saem da cova sujas de terra. */}
                  {k < 4 && <path d={blob(onSeg(k)(SEG_LEN[k] * 0.5, -1), 4 + (3 - k), 770 + k)} fill={DIRT} opacity={0.45 - k * 0.08} />}
                  {k === BREAK - 1 && s === 4 && <path d={STUB} fill={bone} stroke={EDGE} strokeWidth={0.9} strokeLinejoin="round" />}
                </g>
              )} />
              <Spine rig={rig} upto={TOP} draw={(k) => (
                <g>
                  {RIBS[k] > 0 && !lost(`rib:${k}`, s) && <Rib rig={rig} k={k} far={false} fill={bone} broken={lost(`halfRib:${k}`, s)} />}
                  {k === TOP && s < 4 && (
                    <g>
                      <path d={MANUBRIUM} fill={bone} stroke={EDGE} strokeWidth={0.9} />
                      <path d={STERNUM_BODY} fill={bone} stroke={EDGE} strokeWidth={0.9} />
                      <path d={XIPHOID} fill={bone} stroke={EDGE} strokeWidth={0.7} />
                      <path d={STERNEBRAE} stroke={EDGE} strokeWidth={0.6} opacity={0.45} />
                      <path d={NOTCHES} stroke={EDGE} strokeWidth={0.8} opacity={0.5} />
                      <path d={`M${st(0.02, -2)}L${st(0.86, -2)}`} stroke={LIGHT} strokeWidth={0.9} opacity={0.4} />
                    </g>
                  )}
                  {k === TOP && s < 4 && ROOTS.map(([rk, len, seed], i) => !lost(`rib:${rk}`, s) && (
                    <path key={i} className="gasha-root" d={rootOf(rk, len, seed)} fill="none" stroke="#8A7258" strokeWidth={1.2 - i * 0.1} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />
                  ))}
                  {k === TOP && s < 4 && CRUMBS.map(({ at, r, delay }, i) => (
                    <circle key={i} className="gasha-crumb" cx={num(at[0])} cy={num(at[1])} r={num(r)} fill={DIRT} style={{ '--delay': `${num(-delay)}s` } as CSSProperties} />
                  ))}
                  {k === 8 && CHIPS.map(([dx, dy, turn], i) => (
                    <path key={i} className="gasha-chip" d={`M${pt(onSeg(8)(6, -40))}l6 -3l3 5l-7 2Z`} fill={bone} stroke={EDGE} strokeWidth={0.4}
                      style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--spin': `${turn}deg` } as CSSProperties} />
                  ))}
                </g>
              )} />
              <Spine rig={rig} upto={LAST} draw={(k) => k === LAST && <Skull rig={rig} s={s} fill={bone} />} />
              <Spine rig={rig} upto={SHOULDER} draw={(k) => k === SHOULDER && (
                <g>
                  <path d={SCAPULA} fill={bone} stroke={EDGE} strokeWidth={0.9} strokeLinejoin="round" />
                  <path d={SCAPULA_FOSSA} fill={EDGE} opacity={0.14} />
                  <path d={SCAPULA_BORDER} fill="none" stroke={EDGE} strokeWidth={1.4} opacity={0.25} />
                  <path d={SCAPULA_SPINE} stroke={EDGE} strokeWidth={3} strokeLinecap="round" opacity={0.3} transform="translate(0.8 1.4)" />
                  <path d={SCAPULA_SPINE} stroke={LIGHT} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
                  <path d={ACROMION} fill={bone} stroke={EDGE} strokeWidth={0.7} />
                  <Lichen spots={[[onSeg(SHOULDER)(-14, 2), 5, 750], [onSeg(SHOULDER)(-4, -4), 3, 760]]} scale={0.8 + s * 0.12} />
                  {!lost('clavicle', s) && (
                    <g>
                      <path d={CLAVICLE} fill={bone} stroke={EDGE} strokeWidth={0.8} />
                      <path d={`M${cl(4, -1)}C${cl(CLAVICLE_LEN * 0.35, 0.4)} ${cl(CLAVICLE_LEN * 0.6, -3)} ${cl(CLAVICLE_LEN - 2, -0.6)}`} fill="none" stroke={LIGHT} strokeWidth={0.8} opacity={0.5} />
                    </g>
                  )}
                  <ArmBones rig={rig} side={0} s={s} fill={bone} />
                </g>
              )} />
            </g>

            {WISP_ART.slice(0, WISPS[s]).map(({ frames, delay, dur }, i) => (
              <g key={i} className="gasha-wisp" fill="none" strokeLinecap="round" style={{ '--delay': `${num(delay)}s` } as CSSProperties}>
                {[[12, 0.07], [4, 0.14], [1.2, 0.3]].map(([width, alpha]) => (
                  <path key={width} d={frames.split(';')[0]} stroke="#E4EED8" strokeWidth={width} opacity={alpha}>
                    {!STILL && <animate attributeName="d" values={frames} dur={`${num(dur)}s`} repeatCount="indefinite" />}
                  </path>
                ))}
              </g>
            ))}
          </g>
        </g>
      )}

      {/* Borda do buraco de onde ele sai (cobre a bacia), névoa rente ao chão e ossos que caíram dele. */}
      <path d={HOLE_LIP} fill="url(#gasha-earth)" stroke={EDGE} strokeWidth={0.8} />
      {(lure || rise) && <LureBones entry={rise ? 'gather' : sink ? 'scatter' : 'still'} />}
      {rise && CLODS.map(([dx, dy, r], i) => (
        <circle key={i} className="gasha-clod" cx="482" cy="296" r={r} fill="#4A3D32" stroke={EDGE} strokeWidth={0.5}
          style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--delay': `${num(0.9 + i * 0.03)}s` } as CSSProperties} />
      ))}
      {[[440, 302, 110, 16], [560, 306, 80, 12], [250, 308, 90, 10]].map(([x, y, rx, ry], k) => (
        <ellipse key={k} className="gasha-mist" cx={x} cy={y} rx={rx} ry={ry} fill="url(#gasha-mist)" style={{ '--delay': `${-k * 2.3}s` } as CSSProperties} />
      ))}
      {LOSSES.filter((l) => l.stage <= s).map(({ part, drift, turn }, i) => {
        const from = sourceOf(part)
        const to: Pt = [from[0] + drift, GROUND - (part.includes('ib') ? 7 : 2)]
        const [fx, fy] = sub(from, to)
        return (
          <g key={i} className="gasha-drop" style={{ '--fx': `${num(fx)}px`, '--fy': `${num(fy)}px`, '--spin': `${-turn}deg` } as CSSProperties}>
            <g transform={`translate(${pt(to)}) rotate(${turn})`}>
              <Piece part={part} fill={part.startsWith('farRib') || part.startsWith('spike') ? far : bone} />
            </g>
          </g>
        )
      })}
    </svg>
  )
}
