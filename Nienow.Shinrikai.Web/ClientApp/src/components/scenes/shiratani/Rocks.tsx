import { blob, noise, num, samples, useDef, type Pt } from '../../battle/art'
import { cushion, leaf } from './growth'
import { AUTUMN, depth, DUSK, GRANITE, MIST, MOSS, pick, poly, SEAT, SEAT_PLANE, SEAT_TOP, smooth, soft, W } from './layout'

/*
 * Granito do vale: o chão do meio, em montículos de musgo cada vez mais lavados para o fundo, os matacões arredondados de
 * base chata, quase todos vestidos de musgo, e a pedra dela (SEAT). O musgo tem a luz de cima (o degradê shiratani-moss) e
 * o granito a da esquerda; a borda da direita pega o frio da névoa. A pedra dela fica na sombra: só o alto acende, e a
 * face de trás, por onde desce o cabelo, clareia com a névoa para o negro dele se recortar.
 */
type Pad = ReturnType<typeof cushion>

/** Almofada de musgo pintada: o volume no degradê de cima para baixo, os fiapos acesos e, se glow, a borda do poente. */
export function MossPad({ pad, glow = 0 }: { pad: Pad; glow?: number }) {
  const def = useDef()
  return (
    <>
      <path d={pad.body} fill={def.url('shiratani-moss')} />
      <path d={pad.lit} fill={MOSS.lit} opacity={0.22} />
      {glow > 0 && <path d={pad.rim} fill="none" stroke={MOSS.glow} strokeWidth={1.1} strokeLinecap="round" opacity={glow} />}
    </>
  )
}

/** Degradês comuns às partes: o musgo e o granito. */
export function RockDefs() {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('shiratani-moss')} x1="0" y1="0" x2=".15" y2="1">
        <stop offset="0" stopColor="#8EA746" />
        <stop offset=".28" stopColor="#5A7A2C" />
        <stop offset=".7" stopColor="#34501C" />
        <stop offset="1" stopColor="#1C2E12" />
      </linearGradient>
      <radialGradient id={def.id('shiratani-rock')} cx=".3" cy=".2" r=".95">
        <stop offset="0" stopColor="#857C68" />
        <stop offset=".35" stopColor="#5E5A50" />
        <stop offset=".75" stopColor="#3E3D37" />
        <stop offset="1" stopColor={GRANITE.deep} />
      </radialGradient>
      <radialGradient id={def.id('shiratani-contact')}>
        <stop offset=".4" stopColor="#0C140A" stopOpacity={0.7} />
        <stop offset="1" stopColor="#0C140A" stopOpacity={0} />
      </radialGradient>
    </defs>
  )
}

/** Matacão: centro da base, meia largura, altura, semente e até onde desce o musgo (0 a 1). */
type Boulder = [x: number, y: number, rx: number, h: number, seed: number, moss: number]
const dome = ([x, y, rx, h, seed]: Boulder): Pt[] => samples(16).map((u, i) => {
  const a = Math.PI * (1 - u)
  const r = 1 + (noise(seed + i) - 0.5) * 0.12
  return [x + Math.cos(a) * rx * r, y - Math.sin(a) ** 0.7 * h * r]
})
const stone = (b: Boulder) => {
  const top = dome(b)
  const [x, y, rx, h, seed, moss] = b
  const n = Math.round(moss * 7)
  return {
    body: soft([...top, [x + rx * 0.92, y + 1.5], [x - rx * 0.92, y + 1.5]]),
    cool: smooth(top.slice(11, 16)),
    lichen: [0, 1].map((k) => blob([x + pick(seed + k * 7, -0.5, 0.3) * rx, y - pick(seed + k * 9, 0.12, 0.3) * h], pick(seed + k, 2, 4), pick(seed + k + 1, 1, 2), seed + k)).join(''),
    shadow: [x + rx * 0.15, y, rx * 1.25, h * 0.22] as const,
    moss: n > 0 ? cushion(top.slice(8 - n, 9 + n), h * 0.16 + 1.5, h * (0.25 + moss * 0.3), seed + 50) : null,
  }
}

// Meio do vale, beira do corguinho (o de x 630 é o do macaco) e os da frente, onde descem as raízes do gigante.
const MID: Boulder[] = [[98, 248, 24, 16, 11, 1], [250, 258, 34, 24, 23, 1], [200, 254, 16, 9, 29, 1], [506, 268, 28, 20, 41, 0.9], [630, 242, 22, 18, 97, 0.7], [610, 272, 30, 22, 47, 1], [688, 282, 44, 34, 59, 0.9]]
const NEAR: Boulder[] = [[150, 302, 50, 30, 71, 1], [224, 308, 34, 18, 83, 0.8], [62, 316, 62, 28, 89, 1]]

const Stones = ({ list, glow = 0 }: { list: Boulder[]; glow?: number }) => {
  const def = useDef()
  return list.map((b) => {
    const s = stone(b)
    const [cx, cy, rx, ry] = s.shadow
    return (
      <g key={b[4]}>
        <ellipse cx={num(cx)} cy={num(cy)} rx={num(rx)} ry={num(ry)} fill={def.url('shiratani-contact')} />
        <path d={s.body} fill={def.url('shiratani-rock')} />
        <path d={s.lichen} fill={GRANITE.lichen} opacity={0.3} />
        <path d={s.cool} fill="none" stroke={MIST} strokeWidth={1.4} strokeLinecap="round" opacity={0.3} />
        {s.moss && <MossPad pad={s.moss} glow={b[0] < 300 ? glow : 0} />}
      </g>
    )
  })
}

// Montículos de musgo no chão (que o fundo pinta): os de perto, maiores e mais escuros, com a sombra embaixo.
const humps = (y0: number, y1: number, n: number, size: number, seed: number) => samples(n).map((u, i) => {
  const y = pick(seed + i, y0, y1)
  const r = size * pick(seed + i + 40, 0.6, 1.3) * (0.4 + depth(y))
  return blob([u * W + pick(seed + i + 80, -16, 16), y], r * 2.2, r * 0.7, seed + i, 0.45)
}).join('')
const HUMPS = [humps(224, 258, 26, 12, 200), humps(258, 292, 18, 14, 300)]
// Folhas caídas da hime-shara e do bordo, a maior parte na luz.
const LEAVES = samples(15).map((_, i) => {
  const x = pick(i + 400, 110, 300) + (i > 10 ? pick(i + 420, 190, 320) : 0)
  const y = pick(i + 440, 240, 284)
  return { d: leaf([x, y], 2.4 + depth(y) * 2.2, pick(i + 460, 0, 360), 0.42), color: AUTUMN[i % 4] }
})

/** O chão e os matacões do meio, atrás dela. */
export function Floor() {
  const def = useDef()
  return (
    <g>
      {HUMPS.map((d, k) => (
        <g key={k}>
          <path d={d} transform="translate(2 3)" fill="#0E160A" opacity={0.35} />
          <path d={d} fill={def.url('shiratani-moss')} opacity={0.55 + k * 0.2} />
        </g>
      ))}
      {LEAVES.map(({ d, color }, i) => <path key={i} d={d} fill={color} opacity={0.85} />)}
      <Stones list={MID} glow={0.5} />
    </g>
  )
}

/*
 * Pedra dela: o alto é um plano de musgo aceso entre a borda de trás e o lábio (SEAT_TOP), e a face, mais escura, desce do
 * lábio à água. O musgo do lábio rola por cima dele e escorre em línguas, mas não atrás dos joelhos (x 330 a 400), onde o
 * granito fica nu e pega o sol.
 */
const UNDER_LIP = poly([...SEAT_TOP, ...SEAT_TOP.map(([x, y]): Pt => [x, y + 10]).reverse()])
const SEAT_MOSS = [cushion(SEAT_TOP.slice(0, 5), 4, 16, 900), cushion(SEAT_TOP.slice(6), 3.5, 11, 903)]
// Tufos que o alto levanta, mais claros contra a borda de trás.
const TUFTS = [[284, 230, 9, 4], [306, 226, 12, 3.6], [420, 226, 12, 3.4], [452, 232, 10, 3.4]].map(([x, y, rx, ry], i) => blob([x, y], rx, ry, 920 + i * 5, 0.5)).join('')
// O musgo que veste a ponta da esquerda, que o sol pega de lado, e o que sobe da água.
const QUINA = cushion([[272, 297], [267.6, 280], [267, 262], [269, 248], [272, 239], [280, 230]], 5, 9, 905)
const FACE_MOSS = [[296, 291, 18, 6], [384, 294, 22, 4.4], [452, 291, 20, 6]].map(([x, y, rx, ry], i) => blob([x, y], rx, ry, 910 + i * 7, 0.7)).join('')
// Os cristais grandes de feldspato do granito de Yakushima, que salpicam a face.
const FELDSPAR = samples(40).map((_, i) => blob([pick(i + 950, 276, 484), pick(i + 990, 258, 292)], pick(i + 1030, 0.8, 2), pick(i + 1070, 0.6, 1.4), 960 + i, 0.5)).join('')

/** Os matacões da frente, sob as raízes, e a pedra dela. */
export function Near() {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('shiratani-seat')} x1="266" x2="500" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#857B66" />
          <stop offset=".1" stopColor="#6A6457" />
          <stop offset=".4" stopColor="#5A564C" />
          <stop offset=".76" stopColor="#4A4842" />
          <stop offset=".9" stopColor="#5A6462" />
          <stop offset="1" stopColor="#8A9A9A" />
        </linearGradient>
        <radialGradient id={def.id('shiratani-seat-bulge')} cx=".4" cy=".35">
          <stop offset="0" stopColor="#B4A88E" stopOpacity={0.3} />
          <stop offset="1" stopColor="#B4A88E" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('shiratani-seat-wet')} x1="0" y1="247" x2="0" y2="298" gradientUnits="userSpaceOnUse">
          <stop offset=".5" stopColor="#10130D" stopOpacity={0} />
          <stop offset="1" stopColor="#10130D" stopOpacity={0.6} />
        </linearGradient>
        <linearGradient id={def.id('shiratani-seat-top')} x1="266" x2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#A4B458" />
          <stop offset=".3" stopColor="#7C9838" />
          <stop offset=".75" stopColor="#5E7A30" />
          <stop offset="1" stopColor="#6E8A68" />
        </linearGradient>
        <linearGradient id={def.id('shiratani-seat-lip')} x1="0" y1="242" x2="0" y2="256" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#151610" stopOpacity={0.5} />
          <stop offset="1" stopColor="#151610" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('shiratani-seat-sun')} x1="270" x2="440" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={DUSK} stopOpacity={0.8} />
          <stop offset="1" stopColor={DUSK} stopOpacity={0.15} />
        </linearGradient>
      </defs>
      <Stones list={NEAR} glow={0.6} />
      <ellipse cx={386} cy={298} rx={130} ry={6} fill={def.url('shiratani-contact')} />
      <path d={SEAT} fill={def.url('shiratani-seat')} />
      <path d={UNDER_LIP} fill={def.url('shiratani-seat-lip')} />
      <path d={SEAT} fill={def.url('shiratani-seat-wet')} />
      <path d={FELDSPAR} fill="#D8CDBC" opacity={0.24} />
      <ellipse cx={304} cy={268} rx={32} ry={17} fill={def.url('shiratani-seat-bulge')} />
      <ellipse cx={444} cy={272} rx={30} ry={15} fill={MIST} opacity={0.08} />
      <path d={FACE_MOSS} fill={def.url('shiratani-moss')} opacity={0.8} />
      <path d={SEAT_PLANE} fill={def.url('shiratani-seat-top')} />
      <path d={TUFTS} fill={MOSS.lit} opacity={0.35} />
      <path d={smooth(SEAT_TOP.slice(3, 8))} fill="none" stroke={def.url('shiratani-seat-sun')} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M270 241C267 252 266.4 266 268 278" fill="none" stroke={DUSK} strokeWidth={1.6} strokeLinecap="round" opacity={0.35} />
      <MossPad pad={QUINA} glow={0.45} />
      {SEAT_MOSS.map((pad, k) => <MossPad key={k} pad={pad} glow={k ? 0.2 : 0.5} />)}
      <path d="M484 250C490 264 494 280 497 295" fill="none" stroke={MIST} strokeWidth={2.4} strokeLinecap="round" opacity={0.35} />
    </g>
  )
}
