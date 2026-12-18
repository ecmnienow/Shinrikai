import { add, angleOf, at, dist, frame, num, polar, pt, samples, type Pt } from '../../battle/art'

// Esqueleto de dragão no sistema do Dragon: os ossos do dragão de ossos e os que o dracolich mostra nas feridas.
const EDGE = '#3A3226'
const FAR_EDGE = '#1E1A13'
const SHADE = '#8A8066'
const LIGHT = '#F7F0DE'

export const lerp = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
export const turn = ([x, y]: Pt, deg: number): Pt => {
  const r = (deg * Math.PI) / 180
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]
}
export const oval = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}A${num(r)} ${num(r)} 0 1 0 ${num(x + r)} ${num(y)}A${num(r)} ${num(r)} 0 1 0 ${num(x - r)} ${num(y)}Z`

/**
 * Desenho de um osso: contorno (d), furos escuros, a sombra de um lado e o brilho do outro; c, axis e w (centro, sentido
 * e meia espessura) dizem como ele cai e deita no chão.
 */
export type Art = { d: string; holes?: string; shade?: string; light?: string; c: Pt; axis: number; w: number }

// Osso longo de a até b com meia largura w nas pontas: diáfise mais fina no meio e as epífises em dois nós em cada ponta.
export const long = (a: Pt, b: Pt, w: number): Art => {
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
export const pair = (a: Pt, b: Pt, w1: number, w2: number, gap: number) => {
  const n = polar(gap, angleOf(a, b) + 90)
  const o = (p: Pt, k: number): Pt => [p[0] + n[0] * k, p[1] + n[1] * k]
  return [long(o(a, -1), o(b, -1), w2), long(o(a, 1), o(b, 1), w1)]
}

// Osso curvo ao longo da cúbica c, afinando da meia largura w0 até w1, com a cabeça redonda na raiz (costelas).
export const tube = (c: Pt[], w0: number, w1: number): Art => {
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
export const vertebra = (c: Pt, deg: number, s: number, h: number, chevron = 0, b = s * 0.55, lean = 0.35): Art => {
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

export function Ossa({ art, far, fill }: { art: Art; far?: boolean; fill?: string }) {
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

// Degradês do Ossa, de cá e de lá.
export function BoneGradients() {
  return (
    <>
      <linearGradient id="bone-dragon-near" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F0E8D2" />
        <stop offset=".5" stopColor="#D3C9AB" />
        <stop offset="1" stopColor="#A2987B" />
      </linearGradient>
      <linearGradient id="bone-dragon-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9C947D" />
        <stop offset="1" stopColor="#5E5848" />
      </linearGradient>
    </>
  )
}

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

export const VERTEBRAE = chain(BACK, 16, (p, deg, s, t) => vertebra(p, deg, s, 26 - 16 * t, 0, s * 0.7))
// Pescoço: corrente de vértebras como a da cauda, mas maiores, grossas e engrossando para a cernelha, com o espinho
// alto inclinado para o corpo e a quilha por baixo.
export const NECK_VERTEBRAE = chain(NECK, 9, (p, deg, s, t) => vertebra(p, deg, s, s * (1.3 + 0.5 * t), s * 0.6, s * (1.1 + 0.4 * t), 0.3))

// Caixa torácica: as costelas saem das vértebras e arqueiam para trás; o peito, sob a escápula, é o mais fundo e daí
// as costelas encurtam e se inclinam para trás, e o ventre sobe até a bacia. As do lado de lá ficam um pouco atrás e
// acima, na sombra.
const RIB_T = Array.from({ length: 11 }, (_, i) => 0.08 + i * 0.058)
// Linha do meio da costela que sai do ponto t da coluna; f vai de 0 (peito, a mais funda) a 1 (a última).
export const ribLine = (t: number, f: number, shift: Pt, k: number): Pt[] => {
  const q = add(at(BACK, t), shift)
  const end: Pt = [q[0] - 12 + f * 24, q[1] + (248 - 46 * f ** 1.6 - q[1]) * k]
  const len = end[1] - q[1]
  return [q, add(q, [12, len * 0.3]), add(q, [8, len * 0.72]), end]
}
export const FAR_RIBS = RIB_T.map((t, i) => tube(ribLine(t, i / 10, [7, -4], 0.94), 3 * 0.94, 1.3))
export const RIBS = RIB_T.map((t, i) => tube(ribLine(t, i / 10, [0, 0], 1), 3, 1.3))
// Esterno em quilha, mais fundo na frente e subindo rente às pontas das costelas, lâmina do ílio com a fenda e a
// crista, o púbis e o ísquio, e a escápula: placa larga deitada nas costelas, com a espinha ao comprido.
export const STERNUM: Art = { d: 'M372 245C392 249 414 241 432 231Q442 228 438 237Q420 253 394 258Q376 258 369 251Q366 245 372 245Z', light: 'M376 248Q404 248 430 234', shade: 'M376 255Q404 254 432 240', c: [404, 246], axis: 0, w: 5 }
export const PELVIS: Art[] = [
  { d: 'M474 174Q484 160 506 158Q530 156 540 168Q542 180 528 184Q514 186 506 194Q500 204 490 202Q480 196 474 174Z', holes: 'M506 170Q518 164 530 170Q520 176 506 170Z', light: 'M480 170Q494 160 514 160Q530 160 538 168', shade: 'M486 196Q500 194 510 186Q522 182 534 180', c: [508, 178], axis: 0, w: 22 },
  long([490, 202], [468, 232], 6),
  long([508, 200], [532, 226], 5),
]
export const SCAPULA: Art = { d: 'M376 144Q396 136 416 144Q410 164 394 182Q382 196 370 194Q362 186 368 172Q372 158 376 144Z', light: 'M380 144Q396 138 412 145', shade: 'M372 188L404 146', c: [390, 168], axis: -63, w: 12 }
// Ventre aberto atrás do peito: as gastrálias penduradas do fim do esterno à ponta do púbis.
const BELLY: Pt[] = [[438, 238], [450, 246], [462, 244], [470, 234]]
export const GASTRALIA = Array.from({ length: 5 }, (_, i) => at(BELLY, 0.1 + i * 0.2)).map((p) => long(p, add(p, [8, -4]), 3))
