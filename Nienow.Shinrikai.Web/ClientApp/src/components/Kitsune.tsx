import type { CSSProperties } from 'react'
import { stageOf, type DragonEvent } from './Dragon'

type Pt = [number, number]
// Contorno fechado: ponto inicial e trechos cúbicos [controle, controle, fim].
type Shape = { start: Pt; segs: Pt[][] }
type LegPart = { d: string; origin: Pt; toes: string; strands: string }

const FUR = ['#F6F1E8', '#EEE8DD', '#E0D9CD', '#CAC3B7', '#A59E93']
// Lado de lá (patas e orelha distantes) e parte de baixo, na sombra do próprio corpo.
const SHADE = ['#D2C9BC', '#CAC1B4', '#BCB3A7', '#A69F94', '#89837B']
const TAILS = [9, 7, 5, 3, 1]
const FLAMES = [4, 3, 2, 1, 0]
const FLAME_SPOTS: Pt[] = [[176, 64], [396, 52], [638, 262], [136, 204]]
const HEAD_TILT = [0, 0, -4, -11, -38]
// Movimento parado (cabeça, corpo, caudas): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.4, 1.8, 2.4, 3.2, 3.2]
// Contorno discreto: quase some no tema escuro, mas segura a silhueta branca sobre o cartão branco do tema claro.
const EDGE = '#8A7D70'
const BLOOD = '#7E1F19'
const MARK = '#B8432A'
const TAIL_ROOT: Pt = [502, 170]

// Ruído determinístico (0 a 1): fios e tufos saem sempre iguais, sem sortear a cada renderização.
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
const num = (n: number) => n.toFixed(1)
const pt = ([x, y]: Pt) => `${num(x)} ${num(y)}`

// Ponto da curva de Bézier cúbica c no parâmetro t (fora de 0..1, prolonga a curva).
const at = (c: Pt[], t: number): Pt => {
  const u = 1 - t
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [w.reduce((sum, k, i) => sum + k * c[i][0], 0), w.reduce((sum, k, i) => sum + k * c[i][1], 0)]
}

// Direção da curva (tangente) e sua perpendicular (normal) em t, ambas unitárias.
const frame = (c: Pt[], t: number) => {
  const [x1, y1] = at(c, t - 0.01)
  const [x2, y2] = at(c, t + 0.01)
  const len = Math.hypot(x2 - x1, y2 - y1)
  const tx = (x2 - x1) / len
  const ty = (y2 - y1) / len
  return { tx, ty, nx: -ty, ny: tx }
}

const pathOf = ({ start, segs }: Shape) => `M${pt(start)}${segs.map(([a, b, c]) => `C${pt(a)} ${pt(b)} ${pt(c)}`).join('')}Z`
// Trecho k do contorno como curva cúbica completa, para as franjas nascerem exatamente na borda.
const curveOf = ({ start, segs }: Shape, k: number): Pt[] => [k === 0 ? start : segs[k - 1][2], ...segs[k]]

/**
 * Franja de pelo ao longo de trechos da borda. band: faixa contínua que começa 1,5 px para dentro (cobre o contorno,
 * sem fresta entre o corpo e o pelo) e termina em mechas baixas e arredondadas, deitadas no sentido lean (+1 ou -1
 * ao longo da curva). wisps: fios finos que passam das mechas e deixam a borda macia em vez de serrilhada. side
 * (+1 ou -1) escolhe o lado de fora na normal da curva.
 */
function fringe(curves: Pt[][], count: number, size: number, side: number, lean: number, seed: number) {
  const wisps: string[] = []
  const band = curves.map((curve, c) => {
    const off = (t: number, d: number): Pt => {
      const [x, y] = at(curve, t)
      const { nx, ny } = frame(curve, t)
      return [x + side * nx * d, y + side * ny * d]
    }
    const locks = Array.from({ length: count }, (_, k) => {
      const t0 = k / count
      const t1 = (k + 1) / count
      const tip = t0 + (0.5 + lean * 0.7) / count
      const len = size * (0.4 + noise(seed + c * 50 + k) * 0.7)
      const from = t0 + noise(seed + c * 50 + k + 20) / count
      wisps.push(`M${pt(off(from, -1))}Q${pt(off(from + (lean * 0.8) / count, len))} ${pt(off(from + (lean * 1.6) / count, len * 1.35))}`)
      return `Q${pt(off((t0 + tip) / 2, len * 0.85))} ${pt(off(tip, len))}Q${pt(off((tip + t1) / 2, len * 0.7))} ${pt(off(t1, len * 0.35))}`
    }).join('')
    const inner = Array.from({ length: 9 }, (_, k) => `L${pt(off(1 - k / 8, -1.5))}`).join('')
    return `M${pt(off(0, 0))}${locks}${inner}Z`
  }).join('')
  return { band, wisps: wisps.join('') }
}

/**
 * Fios curtos espalhados numa área (depois recortada pela silhueta), no sentido do caimento do pelo: angle(x, y)
 * dá o ângulo em graus, 0 para trás (direita) e 90 para baixo. Parte clareia, parte escurece.
 */
function furStrokes(x0: number, y0: number, x1: number, y1: number, step: number, angle: (x: number, y: number) => number, seed: number) {
  const light: string[] = []
  const dark: string[] = []
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = seed * 1000 + x * 7.3 + y * 3.1
      const px = x + (noise(i) - 0.5) * step
      const py = y + (noise(i + 1) - 0.5) * step
      const a = ((angle(px, py) + (noise(i + 2) - 0.5) * 14) * Math.PI) / 180
      const len = step * (0.7 + noise(i + 3) * 0.5)
      const dx = Math.cos(a) * len
      const dy = Math.sin(a) * len
      const stroke = `M${num(px)} ${num(py)}q${num(dx / 2 - dy * 0.12)} ${num(dy / 2 + dx * 0.12)} ${num(dx)} ${num(dy)}`
      if (noise(i + 4) < 0.45) light.push(stroke)
      else dark.push(stroke)
    }
  }
  return { light: light.join(''), dark: dark.join('') }
}

/**
 * Cauda de raposa: espinha curva (raiz na origem, ponta para cima arqueando para trás) com meia largura por ponto,
 * estreita na raiz, cheia no meio e afinando num pincel. O contorno é feito de mechas miúdas que passam um pouco da
 * base seguinte, inclinadas para a ponta; por dentro, fios que convergem para a ponta.
 */
function makeTail(length: number, bend: number, width: number, seed: number) {
  const spine: Pt[] = [[0, 0], [-8, -length * 0.35], [bend * 0.2, -length * 0.72], [bend, -length]]
  const half = (t: number) => (t >= 1 ? 0 : width * Math.pow(Math.sin(Math.PI * t), 0.6) + 6 * (1 - t))
  const p = (t: number, s: number): Pt => {
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    return [x + nx * half(t) * s, y + ny * half(t) * s]
  }
  const count = 24
  // Mecha: base, controle, ponta, controle e base seguinte.
  const locks = (side: number) => Array.from({ length: count }, (_, k) => {
    const t0 = k / count
    const d = 1 / count
    const reach = 1.02 + noise(seed + k * 2 + side) * 0.1
    return [p(t0, side * 0.97), p(t0 + d * 0.5, side * 1.02), p(Math.min(1.03, t0 + d * 1.3), side * reach), p(t0 + d * 1.1, side), p(t0 + d, side * 0.97)]
  })
  const left = locks(-1).map(([, c1, tip, c2, end]) => `Q${pt(c1)} ${pt(tip)}Q${pt(c2)} ${pt(end)}`).join('')
  const right = locks(1).reverse().map(([start, c1, tip, c2]) => `Q${pt(c2)} ${pt(tip)}Q${pt(c1)} ${pt(start)}`).join('')
  const strands = (lanes: number[], offset: number) => [0.02, 0.2, 0.38, 0.56, 0.74].flatMap((from, row) =>
    lanes.map((s, i) => {
      const a = from + noise(seed + offset + row * 10 + i) * 0.1
      const b = Math.min(1.02, a + 0.22)
      return `M${pt(p(a, s))}Q${pt(p((a + b) / 2, s * 0.92))} ${pt(p(b, s * 0.75))}`
    })).join('')
  // Fios soltos que nascem perto da borda e passam dela, deixando o contorno fofo em vez de recortado.
  const wisps = Array.from({ length: 40 }, (_, k) => {
    const side = k % 2 ? 1 : -1
    const a = 0.06 + (k / 40) * 0.88 + noise(seed + 300 + k) * 0.03
    const b = Math.min(1.02, a + 0.07 + noise(seed + 400 + k) * 0.04)
    return `M${pt(p(a, side * 0.82))}Q${pt(p((a + b) / 2, side * 1.06))} ${pt(p(b, side * 1.14))}`
  }).join('')
  return {
    outline: `M${pt(p(0, -0.97))}${left}${right}Z`,
    light: strands([-0.8, -0.55, -0.3, -0.05, 0.2, 0.45, 0.7], 100),
    dark: strands([-0.68, -0.42, -0.18, 0.08, 0.32, 0.58, 0.85], 200),
    wisps,
  }
}

// Língua de fogo em gota: base redonda de raio r centrada em (x, y) e ponta h acima, desviada lean para o lado.
const tongue = (x: number, y: number, r: number, h: number, lean: number) => {
  const tip: Pt = [x + lean, y - h]
  return `M${pt(tip)}C${pt([x + lean * 0.4 + r * 0.3, y - h * 0.5])} ${pt([x + r, y - r * 1.3])} ${pt([x + r, y])}` +
    `C${pt([x + r, y + r * 1.3])} ${pt([x - r, y + r * 1.3])} ${pt([x - r, y])}` +
    `C${pt([x - r, y - r * 1.3])} ${pt([x + lean * 0.4 - r * 0.3, y - h * 0.5])} ${pt(tip)}Z`
}

/**
 * Quadros (separados por ";", para o SMIL) de uma camada do kitsunebi: língua central e duas laterais, cada uma
 * balançando e esticando no seu ritmo. As ondas usam múltiplos inteiros do ciclo, então o último quadro é igual ao
 * primeiro e a volta não dá salto.
 */
const blaze = (phase: number) => Array.from({ length: 13 }, (_, i) => {
  const wave = (n: number, shift: number) => Math.sin(2 * Math.PI * (n * (i / 12) + phase + shift))
  return tongue(0, 10, 9, 42 + 6 * wave(1, 0) + 3 * wave(2, 0.3), 6 * wave(1, 0.15) + 2 * wave(3, 0.6)) +
    tongue(-3, 2, 5, 22 + 5 * wave(2, 0.5), -3 + 3 * wave(1, 0.7)) +
    tongue(3, 0, 4.5, 24 + 6 * wave(2, 0.9), 3 + 3 * wave(1, 0.35))
}).join(';')

// Camadas da chama, de fora para dentro: azul, azul-claro e o miolo quase branco, cada vez menor e rentes à base.
const FLAME_LAYERS = [
  { values: blaze(0), fit: undefined, pace: 1.3 },
  { values: blaze(0.37), fit: 'translate(0 3) scale(.8)', pace: 1 },
  { values: blaze(0.71), fit: 'translate(0 8.5) scale(.45)', pace: 0.8 },
]
const LICK = tongue(0, -18, 1.8, 9, 0)
// O SMIL das chamas não obedece ao CSS de movimento reduzido; nesse caso elas ficam paradas no primeiro quadro.
const STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Corpo de perfil, voltado para a esquerda: peito fundo, cintura recolhida e coxa cheia.
const TORSO: Shape = {
  start: [304, 194],
  segs: [
    [[303, 174], [318, 162], [338, 157]],
    [[358, 151], [380, 156], [404, 162]],
    [[428, 167], [452, 165], [474, 160]],
    [[494, 155], [512, 159], [522, 174]],
    [[530, 190], [530, 210], [521, 223]],
    [[512, 233], [498, 236], [486, 231]],
    [[474, 224], [462, 214], [446, 213]],
    [[422, 214], [398, 232], [372, 240]],
    [[352, 247], [330, 246], [318, 236]],
    [[308, 226], [304, 212], [304, 194]],
  ],
}
// Pescoço curto e grosso; a parte de baixo fica escondida sob o peito.
const NECK: Shape = {
  start: [300, 116],
  segs: [
    [[318, 122], [332, 138], [342, 158]],
    [[346, 172], [342, 186], [336, 196]],
    [[328, 206], [318, 210], [312, 208]],
    [[302, 196], [290, 180], [276, 168]],
    [[280, 150], [288, 130], [300, 116]],
  ],
}
const torso = (k: number) => curveOf(TORSO, k)
const neck = (k: number) => curveOf(NECK, k)

const TORSO_PATH = pathOf(TORSO)
const NECK_PATH = pathOf(NECK)
const HEAD = 'M224 128 C226 124 231 122 238 121 C247 119 255 115 262 110 C269 104 278 101 287 102 C296 103 303 109 305 118 C307 129 301 140 290 147 C280 152 266 152 255 149 C246 147 238 144 232 142 C227 141 223 138 222 134 C221 131 222 129 224 128Z'
const EAR = 'M275 105 C277.5 89 284 71 292 58 C298 72 302.5 91 302 112 C294 108 284 105 275 105Z'
const EAR_TORN = 'M275 105 C277.5 89 284 71 292 58 C294.5 64 296.5 70 298 76 L293.5 79.5 L299.5 84 C301.5 93 302.4 102 302 112 C294 108 284 105 275 105Z'
const EAR_INNER = 'M279.5 103.5 C282 90 286.5 77 291.5 67 C295.5 80 298 94 297.5 107.5 C292 105.5 285.5 104 279.5 103.5Z'
const FAR_EAR = 'M264.5 106 C266 91 268.5 76 272.5 63 C279 75 283.5 89 284 104Z'
const FAR_EAR_INNER = 'M267.8 104 C269.2 92 271 81 273 72 C277.5 82 280.4 93 280.6 103Z'
// A cabeça é desenhada no lugar acima e deslocada para baixo e para trás, rente ao pescoço curto.
const HEAD_OFFSET = 'translate(8 14)'

const TORSO_FUR = furStrokes(300, 150, 530, 245, 7, (x, y) => (x < 330 ? 95 : 8 + Math.min(1, Math.max(0, (y - 160) / 70)) * 70), 1)
const NECK_FUR = furStrokes(274, 112, 350, 212, 6, (_, y) => 40 + (y - 112) * 0.4, 2)
const HEAD_FUR = furStrokes(220, 98, 308, 154, 4.5, (x, y) => (y > 134 ? 28 : -4 + (x - 222) * 0.1), 3)

const joinFur = (...parts: { band: string; wisps: string }[]) => ({ band: parts.map((p) => p.band).join(''), wisps: parts.map((p) => p.wisps).join('') })
// Dorso, culote, barriga e peito; pescoço (nuca e garganta). Levam o mesmo degradê do corpo por cima. A dobra da
// virilha fica sem franja, e a base da coxa só com pelo curto, para não cair por cima da pata de trás.
const BODY_FRINGE = joinFur(
  fringe([torso(1), torso(2), torso(3)], 20, 4, -1, 1, 40),
  fringe([torso(4)], 9, 6, -1, 1, 30),
  fringe([torso(5)], 8, 3, -1, -1, 35),
  fringe([torso(7), torso(8)], 11, 5, -1, -1, 20),
  fringe([torso(9)], 14, 7, -1, -1, 10),
)
const NECK_FRINGE = joinFur(fringe([neck(0)], 10, 4, -1, 1, 60), fringe([neck(3)], 14, 7, -1, -1, 50))
const CHEEK = fringe([[[303, 120], [303, 128], [301, 138], [296, 146]]], 6, 6, -1, 1, 70)
const JAW = fringe([[[234, 144], [250, 150], [268, 153], [292, 148]]], 8, 3, 1, 1, 80)

// Pata da frente: antebraço fino e reto, punho com a almofada do carpo saliente atrás, metacarpo inclinado para a
// frente e pé compacto, com os dedos marcados por cima (não na sola).
const FRONT_LEG: LegPart = {
  d: 'M322 210 C318 226 319 244 322 258 C323 264 324 269 324 273 C324 279 322 284 319 288 C317 290.5 314 291.5 312.5 293.5 C310.5 296 311 300 313.5 300.5 L328 300.5 C331 300.5 331.5 297.5 330.5 295 C329.5 292 329 288 329.5 285 C330 281 333 279 334 276.5 C334.5 273.5 332.5 271 331.5 268.5 C330.5 260 331.5 250 336 244 C340 238 346 234 349 226 C352 216 348 206 340 202Z',
  origin: [332, 212],
  toes: 'M316 294 q.6 3 .2 6.3 M320 292.2 q.8 3.8 .4 8.1 M313.5 300.4 H328',
  strands: 'M325 216 Q322 236 324.5 254 M333 226 Q335 238 333 250 M326 276 Q325 283 322 288',
}
// Pata de trás: coxa e perna largas em cima, joelho à frente, jarrete (calcanhar) em ponta para trás e metatarso
// longo e fino descendo até o pé.
const HIND_LEG: LegPart = {
  d: 'M478 204 C474 216 474 228 479 237 C482 242 487 245 492 249 C498 254 503 259 505 265 C505.5 273 504 282 502 288 C500 290.5 496.5 291.5 494.5 293.5 C492.5 296 493 300 495.5 300.5 L510 300.5 C513 300.5 513.5 297.5 512.5 295 C511.5 289 512 278 513 270 C513.5 266 515 263 516.5 259 C518 252 519 242 521 232 C524 220 525 206 520 196 C514 188 500 188 490 192Z',
  origin: [496, 214],
  toes: 'M498 294 q.6 3 .2 6.3 M502 292.2 q.8 3.8 .4 8.1 M495.5 300.4 H510',
  strands: 'M484 230 Q492 242 502 254 M512 236 Q515 246 514 256 M508 270 Q508 280 506 288',
}

// Três formatos (comprimento, arco, largura) alternados, para as caudas não parecerem cópias em leque.
const TAIL_SHAPES = [makeTail(150, 30, 25, 11), makeTail(142, 12, 22, 37), makeTail(156, 40, 24, 59)]

// Franja na cor da parte e, se houver, com o degradê de volume dela por cima (faixa e fios).
function Fur({ part, fill, form }: { part: { band: string; wisps: string }; fill: string; form?: string }) {
  return (
    <>
      <path d={part.band} fill={fill} />
      <path d={part.wisps} fill="none" stroke={fill} strokeWidth={0.7} strokeLinecap="round" />
      {form && <path d={part.band} fill={form} />}
      {form && <path d={part.wisps} fill="none" stroke={form} strokeWidth={0.7} strokeLinecap="round" />}
    </>
  )
}

// As patas do lado de lá são as mesmas, deslocadas (dx, dy) e na cor da sombra.
function Leg({ kind, part, fill, dx = 0, dy = 0 }: { kind: 'front' | 'hind'; part: LegPart; fill: string; dx?: number; dy?: number }) {
  return (
    <g className={`kitsune-leg ${kind}`} style={{ transformOrigin: `${part.origin[0] + dx}px ${part.origin[1] + dy}px` }}>
      <g transform={dx || dy ? `translate(${dx} ${dy})` : undefined}>
        <path d={part.d} fill={fill} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
        <path d={part.d} fill="url(#kitsune-limb)" />
        <path d={part.d} fill="url(#kitsune-stocking)" />
        <path d={part.strands} fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.4} />
        <path d={part.toes} fill="none" stroke="#5E5047" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
      </g>
    </g>
  )
}

/**
 * Kitsune da batalha, alternativa ao dragão com o mesmo contrato. Desenho naturalista de raposa branca: cabeça
 * pequena para o corpo, pescoço curto, pernas finas com jarrete, pelagem em fios e tufos gerados uma vez (ruído
 * fixo) e volume só por degradês. A cada faixa de vida ela perde caudas (9, 7, 5, 3, 1) e kitsunebi, e a pelagem
 * se apaga; arranhões (≤75%), orelha rasgada e sangue (≤50%), olho fechando e orelhas para trás (≤25%), derrota
 * deitada com a cabeça sobre as patas (0). As animações ficam no index.css, menos a forma das chamas (SMIL); o
 * único desfoque é o da sombra no chão, que não se mexe.
 */
export function Kitsune({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const fur = FUR[s]
  const shade = SHADE[s]
  const count = TAILS[s]
  const tails = s === 4 ? [100] : Array.from({ length: count }, (_, i) => (count === 1 ? 50 : -6 + (i * 90) / (count - 1) + (noise(i + 3) - 0.5) * 6))
  const earTilt = s >= 3 ? 'rotate(24 288 108)' : undefined
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties

  return (
    <svg className={`kitsune ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Kitsune com ${hp} de ${max} pontos de vida`}>
      <defs>
        {/* Mesmo degradê, em coordenadas absolutas, no corpo e no pescoço: a emenda entre os dois não aparece. */}
        <linearGradient id="kitsune-body-form" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="245">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
          <stop offset=".3" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset=".68" stopColor="#3B302A" stopOpacity={0.06} />
          <stop offset="1" stopColor="#3B302A" stopOpacity={0.4} />
        </linearGradient>
        <linearGradient id="kitsune-head-form" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#3B302A" stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id="kitsune-limb" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.3} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#3B302A" stopOpacity={0.32} />
        </linearGradient>
        {/* Pernas: sombra da barriga no alto (mesma altura em todas, para emendar com o corpo) e meia escura no pé. */}
        <linearGradient id="kitsune-stocking" gradientUnits="userSpaceOnUse" x1="0" y1="222" x2="0" y2="301">
          <stop offset="0" stopColor="#3B302A" stopOpacity={0.42} />
          <stop offset=".45" stopColor="#3B302A" stopOpacity={0} />
          <stop offset=".75" stopColor="#6B5D52" stopOpacity={0} />
          <stop offset="1" stopColor="#6B5D52" stopOpacity={0.35} />
        </linearGradient>
        <radialGradient id="kitsune-muscle">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="kitsune-occlusion">
          <stop offset="0" stopColor="#2E2520" stopOpacity={0.4} />
          <stop offset="1" stopColor="#2E2520" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="kitsune-tail-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3B302A" stopOpacity={0.16} />
          <stop offset=".35" stopColor="#FFFFFF" stopOpacity={0.14} />
          <stop offset="1" stopColor="#3B302A" stopOpacity={0.26} />
        </linearGradient>
        <linearGradient id="kitsune-tail-tip" x1="0" y1="1" x2="0" y2="0">
          <stop offset=".55" stopColor="#E2A078" stopOpacity={0} />
          <stop offset=".85" stopColor="#D86B3B" stopOpacity={0.35} />
          <stop offset="1" stopColor="#9D3E22" stopOpacity={0.72} />
        </linearGradient>
        <radialGradient id="kitsune-ear" cx=".5" cy=".75" r=".7">
          <stop offset="0" stopColor="#E7B7A6" />
          <stop offset=".6" stopColor="#B9654E" />
          <stop offset="1" stopColor="#6E3428" />
        </radialGradient>
        <radialGradient id="kitsune-iris" cx=".45" cy=".4" r=".65">
          <stop offset="0" stopColor="#FFE7A0" />
          <stop offset=".35" stopColor="#F2B33D" />
          <stop offset=".75" stopColor="#C96A16" />
          <stop offset="1" stopColor="#6A320E" />
        </radialGradient>
        <radialGradient id="kitsune-nose" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#5A4A44" />
          <stop offset=".35" stopColor="#2A201D" />
          <stop offset="1" stopColor="#120D0B" />
        </radialGradient>
        {/* Chama: cada camada se apaga em direção às pontas, e o brilho em volta é só um degradê, sem desfoque. */}
        <linearGradient id="kitsune-flame-0" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#4A90DD" stopOpacity={0.6} />
          <stop offset=".35" stopColor="#2F74CF" stopOpacity={0.9} />
          <stop offset="1" stopColor="#6FA8F0" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="kitsune-flame-1" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#8FD0FF" stopOpacity={0.95} />
          <stop offset=".6" stopColor="#B4E2FF" stopOpacity={0.7} />
          <stop offset="1" stopColor="#D8F1FF" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="kitsune-flame-2" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".5" stopColor="#EAF8FF" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="kitsune-flame-glow">
          <stop offset="0" stopColor="#4A9BF0" stopOpacity={0.45} />
          <stop offset=".5" stopColor="#3C83D0" stopOpacity={0.16} />
          <stop offset="1" stopColor="#3C83D0" stopOpacity={0} />
        </radialGradient>
        <filter id="kitsune-soft-shadow" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id="kitsune-torso-clip"><path d={TORSO_PATH} /></clipPath>
        <clipPath id="kitsune-neck-clip"><path d={NECK_PATH} /></clipPath>
        <clipPath id="kitsune-head-clip"><path d={HEAD} /></clipPath>
      </defs>

      <ellipse cx="418" cy="300" rx="130" ry="6" fill="#161313" opacity={0.3} filter="url(#kitsune-soft-shadow)" />
      <path d="M54 300 H646" stroke="currentColor" strokeWidth={1} opacity={0.16} />

      <g key={event?.id} className={event?.kind}>
        <g className="kitsune-pose">
          <Leg kind="front" part={FRONT_LEG} fill={shade} dx={22} dy={-3} />
          <Leg kind="hind" part={HIND_LEG} fill={shade} dx={-22} dy={-3} />

          {tails.map((angle, i) => {
            const shape = TAIL_SHAPES[i % TAIL_SHAPES.length]
            // Raízes espalhadas pela garupa, não num ponto só.
            const root = `${num(TAIL_ROOT[0] + (noise(i + 11) - 0.5) * 12)} ${num(TAIL_ROOT[1] + (noise(i + 13) - 0.5) * 8)}`
            return (
              <g key={i} transform={`translate(${root}) rotate(${num(angle)}) scale(${num(0.9 + noise(i + 7) * 0.12)})`}>
                <g className="kitsune-tail" style={{ animationDelay: `${-i * 0.18}s` }}>
                  <path d={shape.outline} fill={fur} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.25} />
                  <path d={shape.outline} fill="url(#kitsune-tail-side)" />
                  <path d={shape.wisps} fill="none" stroke={fur} strokeWidth={1.1} strokeLinecap="round" />
                  <path d={shape.outline} fill="url(#kitsune-tail-tip)" />
                  <path d={shape.dark} fill="none" stroke="#8A7B6E" strokeWidth={0.6} strokeLinecap="round" opacity={0.22} />
                  <path d={shape.light} fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.32} />
                </g>
              </g>
            )
          })}

          <Leg kind="front" part={FRONT_LEG} fill={fur} />
          <Leg kind="hind" part={HIND_LEG} fill={fur} />

          <g className="kitsune-bob">
            <path d={TORSO_PATH} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
            <g clipPath="url(#kitsune-torso-clip)">
              <ellipse cx="356" cy="196" rx="30" ry="30" fill="url(#kitsune-muscle)" />
              <ellipse cx="404" cy="194" rx="40" ry="28" fill="url(#kitsune-muscle)" />
              <ellipse cx="496" cy="192" rx="34" ry="32" fill="url(#kitsune-muscle)" />
              <path d={TORSO_FUR.dark} fill="none" stroke="#85776A" strokeWidth={0.5} opacity={0.28} />
              <path d={TORSO_FUR.light} fill="none" stroke="#FFFFFF" strokeWidth={0.55} opacity={0.35} />
              <rect x="300" y="150" width="232" height="100" fill="url(#kitsune-body-form)" />
              <ellipse cx="452" cy="222" rx="26" ry="10" fill="url(#kitsune-occlusion)" opacity={0.7} />
              <ellipse cx="340" cy="248" rx="22" ry="9" fill="url(#kitsune-occlusion)" />
              <ellipse cx="476" cy="232" rx="22" ry="8" fill="url(#kitsune-occlusion)" />
            </g>
            <Fur part={BODY_FRINGE} fill={fur} form="url(#kitsune-body-form)" />
            <path d="M342 161 C364 155 388 159 410 164 C432 168 454 166 476 162 C494 159 510 164 518 175" fill="none" stroke="#FFFFFF" strokeWidth={1.3} strokeLinecap="round" opacity={0.45} />
            <path d="M362 180 Q374 171 388 176 Q377 175 368 184Z M478 175 Q492 167 507 176 Q494 174 486 181Z" fill={MARK} opacity={0.5} />

            {s >= 1 && (
              <g fill="none" strokeLinecap="round">
                <path d="M402 174 Q410 184 418 196 M412 172 Q420 182 428 193 M422 172 Q429 181 436 190" stroke="#B5584C" strokeWidth={3} opacity={0.45} />
                <path d="M402 174 Q410 184 418 196 M412 172 Q420 182 428 193 M422 172 Q429 181 436 190" stroke="#6E1A15" strokeWidth={1.3} />
              </g>
            )}
            {s >= 2 && (
              <g>
                <path d="M486 194 Q494 202 500 214" fill="none" stroke="#B5584C" strokeWidth={4} strokeLinecap="round" opacity={0.45} />
                <path d="M486 194 Q494 202 500 214" fill="none" stroke={BLOOD} strokeWidth={1.8} strokeLinecap="round" />
                <path d="M499 213 Q501 222 498 230 Q496 223 499 213Z M418 196 Q420 204 417 209 Q415 203 418 196Z" fill={BLOOD} opacity={0.9} />
              </g>
            )}

            <g className="kitsune-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
              <path d={NECK_PATH} fill={fur} />
              <g clipPath="url(#kitsune-neck-clip)">
                <path d={NECK_FUR.dark} fill="none" stroke="#85776A" strokeWidth={0.5} opacity={0.3} />
                <path d={NECK_FUR.light} fill="none" stroke="#FFFFFF" strokeWidth={0.55} opacity={0.4} />
                <rect x="270" y="110" width="85" height="105" fill="url(#kitsune-body-form)" />
              </g>
              <Fur part={NECK_FRINGE} fill={fur} form="url(#kitsune-body-form)" />

              <g transform={HEAD_OFFSET}>
                <g transform={earTilt}>
                  <path d={FAR_EAR} fill={shade} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
                  <path d={FAR_EAR_INNER} fill="#7A3D30" opacity={0.6} />
                </g>

                <path d={HEAD} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                <g clipPath="url(#kitsune-head-clip)">
                  <path d={HEAD_FUR.dark} fill="none" stroke="#85776A" strokeWidth={0.45} opacity={0.3} />
                  <path d={HEAD_FUR.light} fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.45} />
                  <ellipse cx="290" cy="134" rx="22" ry="18" fill="url(#kitsune-occlusion)" opacity={0.5} />
                  <rect x="220" y="98" width="90" height="58" fill="url(#kitsune-head-form)" />
                </g>
                <Fur part={CHEEK} fill={fur} />
                <Fur part={JAW} fill={shade} />
                <path d="M232 121.5 C246 118 256 112 264 106 C272 101 282 100 292 103" fill="none" stroke="#FFFFFF" strokeWidth={1.1} strokeLinecap="round" opacity={0.5} />
                <path d="M257 113.8 Q265 109.6 274 111.4" fill="none" stroke="#6D5E53" strokeWidth={0.9} opacity={0.35} />

                <g transform={earTilt}>
                  <path d={s < 2 ? EAR : EAR_TORN} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                  <path d={EAR_INNER} fill="url(#kitsune-ear)" />
                  <path d="M281 103 q1.5 -9 5 -17 M285 104 q1 -10 4 -20 M289 105 q.5 -9 3 -17 M293 106 q0 -8 1.5 -15" fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.75} />
                  <path d="M289.5 63 L292 58 Q294.5 62.5 295.6 67 Q292.4 65.4 289.5 63Z" fill="#8E8073" opacity={0.6} />
                  {s >= 2 && <path d="M294 80 Q296.5 84 295.5 88 Q293.6 85 294 80Z" fill={BLOOD} />}
                </g>

                <path d="M259 114.5 Q267 108.5 284 108 Q270 111 262 116.5Z M282 101.5 Q284.5 94 287.5 101 Q285 103.5 282 101.5Z M268 133 Q280 129.5 294 130 Q281 132 270 135Z M272 139 Q282 137 292 138 Q282 139 273 141Z" fill={MARK} opacity={0.8} />
                <path d="M258 122 Q253 130 249 139" fill="none" stroke="#6A5A4F" strokeWidth={1.1} strokeLinecap="round" opacity={0.45} />

                {s < 4 && (
                  <g>
                    <path d="M257 121.5 Q261.5 114.5 271 114.5 Q267.5 121.5 257 121.5Z" fill="#2A1E1A" />
                    <path d="M258.4 120.8 Q262.5 115.6 269.8 115.2 Q266.6 120.6 258.4 120.8Z" fill="url(#kitsune-iris)" />
                    <ellipse cx="264.2" cy="118" rx="0.9" ry="2.6" fill="#120D0B" />
                    <circle cx="262.9" cy="116.9" r="0.7" fill="#FFFFFF" />
                    {s === 3 && <path d="M257 121.5 Q261.5 114.5 271 114.5 Q266 118.6 257 121.5Z" fill={shade} />}
                    <path d={s === 3 ? 'M256.8 121.6 Q264 117 271.4 114.8' : 'M256.6 121.6 Q261.5 113.8 271.6 114.4'} fill="none" stroke="#2A1E1A" strokeWidth={1.2} strokeLinecap="round" />
                  </g>
                )}
                {s === 4 && <path d="M257 121 Q264 120.4 271 115.6 M262 120.6 l-.6 1.6 M266 119.2 l-.4 1.6" fill="none" stroke="#2A1E1A" strokeWidth={1.2} strokeLinecap="round" />}

                <path d="M222.2 126.8 Q224.8 123.4 229.2 124.8 Q230.8 128 228.4 130.9 Q224.4 132.6 221.9 130.3 Q221 128.4 222.2 126.8Z" fill="url(#kitsune-nose)" />
                <path d="M222.6 129.8 Q224.4 128.6 226 130" fill="none" stroke="#000000" strokeWidth={0.8} />
                <path d="M226 132.6 Q226.4 135 225.4 136.8 Q233 141.2 244 141.6 Q250 141.6 254.4 139" fill="none" stroke="#3A2A24" strokeWidth={1.1} strokeLinecap="round" />
                <path d="M230 142.4 Q240 147 252 147.4" fill="none" stroke="#FFFFFF" strokeWidth={0.9} opacity={0.4} />
                <g fill="#6B5A4F">
                  <circle cx="234" cy="131.5" r="0.55" />
                  <circle cx="238" cy="133" r="0.55" />
                  <circle cx="235" cy="135" r="0.55" />
                </g>
                <path d="M236 131 Q219 126 202 125 M237.5 133.4 Q220 134.5 201 138 M238.5 135.4 Q225 141 210 147 M235 129 Q222 121 211 116" fill="none" stroke="#E2DAD0" strokeWidth={0.45} opacity={0.85} />

                {s >= 2 && (
                  <g>
                    <path d="M292 112 Q296 118 293 126 Q290 119 292 112Z" fill={BLOOD} />
                    <path d="M293 124 Q295 132 292 140" fill="none" stroke={BLOOD} strokeWidth={0.9} opacity={0.7} />
                  </g>
                )}
                {s === 4 && <path d="M229 139.5 Q226.5 147 231 149.5 Q234.5 146.5 233.4 140Z" fill="#C9828C" stroke="#8F5960" strokeWidth={0.5} />}
              </g>
            </g>
          </g>
        </g>
      </g>

      {FLAME_SPOTS.slice(0, FLAMES[s]).map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className="kitsune-flame" style={{ animationDelay: `${-i * 0.55}s` }}>
            <circle className="kitsune-glow" cy="2" r="30" fill="url(#kitsune-flame-glow)" style={{ animationDelay: `${-i * 0.3}s` }} />
            {FLAME_LAYERS.map(({ values, fit, pace }, k) => (
              <path key={k} d={values.slice(0, values.indexOf(';'))} fill={`url(#kitsune-flame-${k})`} transform={fit}>
                {!STILL && <animate attributeName="d" values={values} dur={`${pace + i * 0.07}s`} repeatCount="indefinite" />}
              </path>
            ))}
            {[-1, 1].map((side, k) => (
              <g key={side} style={{ '--dx': `${side * 4}px`, '--delay': `${-k * 0.6 - i * 0.2}s` } as CSSProperties}>
                <path className="kitsune-lick" d={LICK} fill="url(#kitsune-flame-1)" />
                <circle className="kitsune-ember" cx={side * 5} cy="-8" r="1.1" fill="#CDEBFF" />
              </g>
            ))}
          </g>
        </g>
      ))}
    </svg>
  )
}
