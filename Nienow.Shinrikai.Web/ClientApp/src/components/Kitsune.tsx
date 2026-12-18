import { useContext, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { at, Censored, curveOf, DefsScope, frame, fringe, furStrokes, noise, num, pathOf, pt, scoped, STILL, useDef, useScope, steadyLoops, type Pt, type Shape } from './art'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import { Face, FACES, type FacePalette } from './Face'
import { InariRoad } from './InariRoad'
import { lerpTable, mapPath, reshape } from './proportions'
import { GLOW, NECK_LIGHT, NECK_MUSCLES, NOTCH, THROAT, THROAT_FOLD } from './NureOnna'
import { CAP, Hand, LURE } from './TamamoNoMae'
import { Fingers, flow, framesOf, HAND, lock, SLEEVE_FOLDS, wave } from './YukiOnna'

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
// Primeiro quadro de cada camada, para as chamas paradas: o sopro do ataque e a alma que sobe na derrota.
const FLAME_STILL = FLAME_LAYERS.map(({ values }) => values.slice(0, values.indexOf(';')))
// Sopro de kitsunebi: três chamas deitadas saindo da boca para a frente (posição x e escala), em sequência.
const BREATH: [number, number][] = [[204, 0.75], [172, 1], [134, 1.25]]
// Tufos de pelo arrancados no golpe, voando do lombo para o céu (deslocamento final).
const TUFTS: Pt[] = [[-40, -34], [-16, -52], [8, -60], [30, -48], [50, -30], [-56, -12], [62, -10], [0, -30]]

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
// A base da orelha de trás desce até dentro da cabeça, que a cobre: deitada, ela não abre fresta.
const FAR_EAR = 'M262 113 C264.5 96 268.5 76 272.5 63 C279 75 283.5 89 284.5 110Z'
const FAR_EAR_INNER = 'M267.8 104 C269.2 92 271 81 273 72 C277.5 82 280.4 93 280.6 103Z'
// Com dor as orelhas deitam para trás girando pelo canto da frente da base, que fica dentro da cabeça; girando pelo
// meio, a frente da base subia acima da cabeça e a orelha descolava.
const EAR_PIVOT: Pt = [275, 105]
const FAR_EAR_PIVOT: Pt = [263, 109]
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
  const def = useDef()
  return (
    <g className={`kitsune-leg ${kind}`} style={{ transformOrigin: `${part.origin[0] + dx}px ${part.origin[1] + dy}px` }}>
      <g transform={dx || dy ? `translate(${dx} ${dy})` : undefined}>
        <path d={part.d} fill={fill} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
        <path d={part.d} fill={def.url('kitsune-limb')} />
        <path d={part.d} fill={def.url('kitsune-stocking')} />
        <path d={part.strands} fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.4} />
        <path d={part.toes} fill="none" stroke="#5E5047" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
      </g>
    </g>
  )
}

// Isca: a moça da estrada. Cabelo branco como o pelo da raposa, olhos de âmbar e as marcas vermelhas da raposa no canto
// dos olhos; kimono branco de chamas azuis (kitsunebi) usado frouxo, com o decote aberto até a faixa baixa e a fenda
// mostrando a perna, a máscara de raposa de Inari presa de lado e a lanterna na mão.
const KIMONO = '#E6E9F0'
const HAIR = '#ECE9F0'
const HAIR_SHEEN = '#A9A2BE'
const VERMILION = '#C8402A'
const WOMAN_SKIN = '#F8E2D4'
const WOMAN_FACE: FacePalette = { skin: WOMAN_SKIN, lid: VERMILION, iris: ['#F6D27A', '#C0801C'], lips: '#D6102C', blush: '#F08A8E', brow: '#B9B2C4' }
const HEAD_FIT = 'translate(350 109) scale(1.14) translate(-350 -104)'
// Corpo realista, de 6,5 cabeças (o SD tem umas 4,5): para onde vai a altura de cada marco do corpo SD (queixo, clavícula,
// mamilo, cintura, quadril, gancho, joelho, tornozelo e sola) e a largura, em relação ao centro (x 362), em cada altura.
// A cabeça encolhe para 0,723 da SD presa ao queixo (HEAD_FIT_REAL); o busto sobe inteiro, sem mudar nada nele (.bust no
// index.css), para o mamilo ficar a uma cabeça abaixo do queixo.
const HEAD_FIT_REAL = 'translate(350 88.15) scale(.824) translate(-350 -104)'
// Em cabeças a partir do alto (y 52, cabeça de 38,4): mamilo em 2, umbigo (y 184) em 2,9, gancho em 3,35, quase na metade
// da altura, e joelho em 4,8; o tronco não passa da coxa.
const REAL_Y: Pt[] = [[107, 86.8], [121, 102.6], [160, 130.3], [186, 163.4], [203, 174.6], [207, 181], [243, 237], [287, 288.2], [300, 300]]
// Braço de lá, pendente: do ombro (y 121) ao punho ele encolhe junto com o tronco, e não com as pernas, para a mão parar
// na altura do gancho e não do joelho. Até o fim do ombro (y 136) ele desce como o tronco, para a manga não descolar dele.
const REAL_ARM: Pt[] = [[107, 86.8], [121, 102.6], [136, 113.25], [233, 190]]
// Larguras em cabeças (38,4 no corpo realista): ombros com 1,55, tórax no mamilo com 1,25, cintura com 1,1 logo acima
// do umbigo e quadril com 1,6, abrindo em curva a partir do umbigo. O tronco do SD é quase reto (56 no peito, 48 na
// cintura), então o fator muda a cada altura.
const REAL_WIDTH: Pt[] = [[112, 1], [121, 1.1], [130, 1.05], [143, 0.95], [157, 0.88], [164, 0.86], [176, 0.84], [180, 0.86], [186, 0.95], [190, 1], [195, 0.99], [203, 1], [207, 1.04]]
// Pernas em cabeças: coxa com 0,75 logo abaixo do gancho e 0,55 acima do joelho, joelho com 0,45, panturrilha com 0,5 e
// tornozelo com 0,22. O mapa de altura estica a perna 1,55 vezes e sem isto ela afinava num palito, com um vão largo
// entre as coxas. Cada perna engrossa em volta do próprio eixo (LEG_AXIS, o x do meio dela no SD; a de lá é o espelho em
// x 362), do gancho até o tornozelo; o pé fica como está.
const LEG_AXIS: Pt[] = [[205, 346.4], [214, 345.2], [222, 344.3], [230, 343.7], [241, 343.5], [249, 341.3], [256, 338.5], [263, 335.5], [269, 332.6], [276, 330], [282, 327.3], [287.5, 325.8]]
const LEG_WIDTH: Pt[] = [[205, 1], [214, 1.09], [222, 1.19], [230, 1.33], [236, 1.45], [241, 1.5], [249, 1.38], [256, 1.36], [263, 1.3], [269, 1.35], [276, 1.3], [286, 1.3], [292, 1]]
const toLeg = ([x, y]: Pt): number => {
  const axis = 362 - lerpTable(LEG_AXIS, y, false)
  const d = axis + (Math.abs(x - 362) - axis) * lerpTable(LEG_WIDTH, y, false)
  return x < 362 ? 362 - d : 362 + d
}
// Pés com uma cabeça de comprimento: do tornozelo (y 284 a 288) para baixo, cada pé alonga para o lado a partir do meio do
// tornozelo dele (o de lá é o de cá espelhado em x 362).
const FOOT_LONG = 1.3
const toFoot = ([x, y]: Pt): number => {
  const ankle = x < 362 ? 325.8 : 398.2
  return ankle + (x - ankle) * (1 + (FOOT_LONG - 1) * Math.min(1, Math.max(0, (y - 284) / 4)))
}
const realHead = ([x, y]: Pt): Pt => [350 + 0.723 * (x - 350), 88.15 + 0.723 * (y - 109)]
// Braço da lanterna e o lado de lá só descem (a largura deles não acompanha a da cintura); o pescoço passa da escala da
// cabeça para a do corpo em 14 de altura e o cabelo das costas, que cai até a cintura, em 90.
// A manga da lanterna fica como o braço, menos a borda de dentro, que acompanha a cintura (x de 318 a 332 passa aos poucos
// para o mapa do corpo) para continuar encostada nela.
type Reach = 'body' | 'leg' | 'arm' | 'far' | 'sleeve' | 'hair'
const toReal = ([x, y]: Pt, reach: Reach): Pt => {
  const ry = lerpTable(REAL_Y, y, true)
  if (reach === 'sleeve') {
    const pull = Math.min(1, Math.max(0, (x - 318) / 14))
    return [x + (toReal([x, y], 'body')[0] - x) * pull, ry]
  }
  if (reach === 'arm' || reach === 'far') return [x, reach === 'far' ? lerpTable(REAL_ARM, y, true) : ry]
  if (y < 107) return realHead([x, y])
  const a = Math.min(1, (y - 107) / (reach === 'hair' ? 90 : 14))
  const fx = reach === 'body' || reach === 'leg' ? toFoot([reach === 'leg' ? toLeg([x, y]) : x, y]) : x
  return [realHead([x, y])[0] * (1 - a) + (362 + (fx - 362) * lerpTable(REAL_WIDTH, y, false)) * a, ry]
}
const reachOf = (el: Element): Reach => (el.closest('.nogitsune-far') ? 'far' : el.closest('.nogitsune-sleeve') ? 'sleeve' : el.closest('.nogitsune-arm') ? 'arm' : el.closest('.nogitsune-hair') ? 'hair' : el.closest('.nogitsune-woman-leg') ? 'leg' : 'body')
// Fora do mapa: a cabeça (tem o próprio HEAD_FIT_REAL), o busto (sobe inteiro), o vento e o que é da raposa.
const NOT_RESHAPED = '.kept, .bust, .nogitsune-head, .nogitsune-streak, .nogitsune-leaf, .nogitsune-puff'
// O kimono marca o quadril logo abaixo da faixa (a curva sai da cintura fina e volta para cair até a barra) e desce
// solto até o chão.
const SKIRT = 'M336 194C330 204 324 214 323.4 228C322.6 250 312 276 298 300H474C462 292 448 280 438 264C426 246 414 236 410 224C405 210 397 200 390 192Z'
const HIP_LIGHT = 'M333.6 200C329 208 326.4 216 325.8 226M394 199C400 206 405 214 407.4 223'
const SKIRT_FOLDS = 'M394 192C410 220 430 250 456 290M380 196C388 230 396 262 404 298'
// A aba da frente se afasta da perna a partir da fenda; por trás dela aparece o forro vermelho.
const FLAP = 'M336 194C330 204 324 214 323.4 228C322.6 250 312 276 298 300H316C326 262 334 230 346 206C342 202 339 198 338 194Z'
const SLIT = 'M346 206C334 230 326 262 316 300H372C366 268 360 236 352 206Z'
const SLIT_EDGE = 'M346 206C334 230 326 262 316 300'
const SLIT_BACK = 'M352 206C358 236 364 268 372 300'
// Pernas em proporção humana para esta figura (do ombro, y 131, ao chão, y 300, ela tem uns 206 de altura): gancho perto
// de y 205, joelho em 242, tornozelo em 288; coxa com uns 20 de largura no meio, joelho e panturrilha com 13 e tornozelo
// com 6, pé com uns 28 de comprimento. Vista de três quartos virada para a esquerda: a frente (coxa, joelho e canela) fica
// à esquerda e a panturrilha atrás, à direita.
// Perna feminina de frente, em A (centro do corpo em x 362), num contorno liso por pontos: coxa longa e cheia, quase
// vertical, que estreita até um joelho alto e fino com a rótula marcada; dali a canela abre até os pés afastados, com a
// panturrilha alta por fora e mais baixa por dentro, afinando até o tornozelo.
// Perna de cá, a que sai pela fenda: o joelho um pouco à frente passa por cima da aba (KNEE_CLIP).
const LEG = 'M333 198C332.9 199.3 332.3 203.3 332.2 206C332.1 208.7 332.2 211.3 332.4 214C332.6 216.7 333 219.3 333.4 222C333.8 224.7 334.4 227.7 335 230C335.6 232.3 336.3 234.2 336.8 236C337.3 237.8 337.9 239.5 338 241C338.1 242.5 338 243.6 337.6 245C337.2 246.4 336.4 247.9 335.6 249.4C334.8 250.9 333.6 252.3 332.6 254C331.6 255.7 330.5 257.4 329.6 259.4C328.7 261.4 327.7 263.6 327 266C326.3 268.4 325.9 271.3 325.4 274C324.9 276.7 324.2 279.7 323.8 282C323.4 284.3 323 286.7 322.8 287.6C319.8 290.6 312 293.4 305.6 295.4C301.8 296.6 301.6 300 304.8 300.4H329.8C331.8 300 332 297 330.6 294.4C329.6 292.2 328.8 290 328.8 287.4C329.1 286.5 329.9 283.9 330.8 282C331.7 280.1 333 278.1 334.2 276C335.4 273.9 336.8 271.6 338.2 269.4C339.6 267.2 341.3 265.2 342.4 263C343.5 260.8 344.3 258.5 345 256.4C345.7 254.3 346.1 252.4 346.6 250.6C347.1 248.8 347.8 247 348.2 245.4C348.6 243.8 348.6 242.5 349 241C349.4 239.5 349.8 238.3 350.4 236.6C351 234.9 351.6 232.9 352.4 230.6C353.2 228.3 354.3 225.5 355.2 222.6C356.1 219.7 357.1 215.9 358 213C358.9 210.1 360.2 206.3 360.6 205L360 198Z'
const LEG_EDGE = LEG.slice(0, LEG.lastIndexOf('L'))
// A sombra da perna começa no lado da bacia (o de PELVIS), para não enfraquecer na emenda com ela.
const LEG_SHADE = `M338 181C338.2 188 335 193.6 ${LEG_EDGE.slice(1)}`
// Joelho, dobra de trás do joelho, panturrilha, osso do tornozelo e os dedos.
const LEG_LINES = 'M340 246Q343 248 346 245.8M327.6 285.6Q329 286.8 328 288.6M307.4 295.8Q308.4 297.8 307.6 300M311.4 294.6Q312.4 296.8 311.6 300'
// Do joelho para baixo a perna fica na frente da aba; o corte diagonal acompanha a borda da fenda.
const KNEE_CLIP = 'M333 232L296 266V310H358V232Z'
// Perna de lá: a de cá espelhada no centro do corpo (x 362), virada para fora inteira, do quadril ao pé, como numa
// pessoa de pé com as pernas abertas e os pés apontando cada um para o seu lado. Fica atrás da saia.
const FAR_LEG_FIT = 'matrix(-1 0 0 1 724 0)'
// Corpo inteiro sob o kimono, para as partes que aparecem pelas aberturas serem coerentes: a bacia sai da cintura do
// tronco (BODY), alarga no quadril por igual dos dois lados e entrega cada coxa à sua perna (LEG na frente e a mesma
// espelhada atrás); embaixo desce em V até o gancho, deixando o vão entre as coxas. Fica toda coberta pela saia; só se
// vê pela fenda. O caminho fica aberto: o contorno não passa no topo, que é a emenda com o tronco.
// Os lados saem da cintura em curva longa e descem pelo mesmo contorno do topo de cada coxa (LEG), para o quadril não
// fazer degrau onde a perna começa.
const PELVIS = 'M338 181C338.2 188 335 193.6 333 198C332.9 199.3 332.4 201.6 332.3 203C341 204 350 205 357 207.4Q362 211 367 207.4C374 205 383 204 391.7 203C391.6 201.6 391.1 199.3 391 198C389 193.6 385.8 188 386 181'
// Por baixo do kimono não há calcinha, que no Japão só chegou no século XX: nua, o púbis fica à mostra; censurada, ela
// veste o susoyoke.
// Sombra da pele nua: uma só, macia (nogi-soft), por dentro do contorno do tronco e da bacia (BODY_EDGE) e de cada perna
// (LEG_EDGE). Com o degradê de cada peça na caixa dela, a luz saltava onde as larguras mudam e as emendas viravam faixas.
const BODY_EDGE = 'M347 117C342.6 119 338 121.6 335.4 125.6C333.4 129 333.2 136 334.2 143C334.6 150 334.8 157 335 164C336 172 338 179 338 181C338.2 188 335 193.6 333 198C332.9 199.3 332.4 201.6 332.3 203M372 117C380 119 386 121.6 388.6 125.6C390.6 129 390.8 136 389.8 143C389.4 150 389.2 157 389 164C388 172 386 179 386 181C385.8 188 389 193.6 391 198C391.1 199.3 391.6 201.6 391.7 203'
// Virilha: só uma sombra macia que sai do osso do quadril e some antes do púbis (uma linha até o gancho recortava o quadril
// em triângulos).
const GROIN = 'M340.4 193C343.6 196.4 347 199.2 350.6 201.4M383.6 193C380.4 196.4 377 199.2 373.4 201.4'
const PUBIC = 'M358.4 199.6Q360.6 199 362 198.8Q363.4 199 365.6 199.6Q364 201.6 362 203Q360 201.6 358.4 199.6Z'
const PUBIC_STRANDS = 'M358.6 199.8q.8 .9 .4 1.8M359.8 199.4q.9 1 .5 2.2M361 199q.8 1.2 .3 2.6M362.2 198.9q.6 1.3 0 2.9M363.4 199.1q.4 1.2 -.3 2.6M364.6 199.4q.2 1.1 -.5 2.1M365.4 199.8q0 .8 -.6 1.5'
const CLEFT = 'M362 203.6C361.6 205.4 361.6 207.4 362 209.6'
const LABIA_MINORA = 'M362 204.2C360.2 205.6 359.9 208.2 361.2 210C361.7 210.5 362.3 210.5 362.8 210C364.1 208.2 363.8 205.6 362 204.2Z'
const LABIA_SIDES = 'M359.4 204C358.2 205.8 358.4 208.2 360.2 209.6M364.6 204C365.8 205.8 365.6 208.2 363.8 209.6'
// Censurada, ela veste o susoyoke, o pano enrolado no quadril que as mulheres usavam sob o kimono: branco, com a ponta
// de cima cruzando na frente e a barra vermelha no meio das coxas.
const SUSOYOKE = 'M335 186C333 193 331.6 200 331 206C330.2 214 329.8 221 329.8 228C340 230.6 352 231.2 362 230.8C372 231.2 384 230.6 394.2 228C394.2 221 393.8 214 393 206C392.4 200 391 193 389 186Z'
const SUSOYOKE_OVERLAP = 'M357 186C356 200 354.6 215 353.6 230.8'
const SUSOYOKE_FOLDS = 'M341 200C340 210 339.4 220 339.6 229.6M347.6 204C347 214 346.6 222 346.8 230.4M372 204C372.6 214 373 222 372.8 230.6M383 200C384 210 384.6 220 384.4 229.4'
const SUSOYOKE_HEM = 'M329.8 228C340 230.6 352 231.2 362 230.8C372 231.2 384 230.6 394.2 228'
// Fenda aberta pela rajada: a aba da frente voa para fora mostrando o forro e a fenda sobe até o lado do quadril; o lado
// de dentro (SLIT_BACK) não se mexe.
// O topo fica abaixo da faixa e ao lado do quadril, longe do púbis.
// A aba voa a 0,6 do caminho (nogitsune-skirt-flutter no CSS, presa em x 337): a borda de fora da fenda é a dela nessa
// escala, para a fenda não mostrar mais do que a aba descobre. A borda de dentro é a que o vento abre bem para a
// direita (SLIT_BACK_WIDE): desce rente ao gancho, abaixo do púbis, e se afasta até a barra, dobrando o forro para fora.
const SLIT_BACK_WIDE = 'M352.4 207.4C357 222 370 244 386 262C398 276 410 290 424 300'
const SLIT_WIDE = 'M338.6 199.6C332.8 224 328 262 322 300H424C410 290 398 276 386 262C370 244 357 222 352.4 207.4C348 204.6 344 202 339.6 199.6Z'
const BACK_LINING = 'M352.4 207.4C357 222 370 244 386 262C398 276 410 290 424 300H432C416 290 404 274 392 260C376 242 362 222 354 208Z'
const SLIT_EDGE_WIDE = 'M339.6 199.6C330 224 322 262 312 300'
const FLAP_WIDE = 'M334 194C324 208 314 226 306 246C298 264 288 280 278 294C286 296 300 299 312 300C322 262 330 224 339.6 199.6Z'
const FLAP_LINING = 'M339.6 199.6C330 224 322 262 312 300H304C316 264 326 228 336.6 200Z'
const FLAP_FOLDS = 'M332 206C322 228 310 256 294 284M336 214C328 236 318 262 304 290'

// Perna de lá: a de cá espelhada, com a mesma pele e brilho, só sem a tornozeleira.
function FarLeg({ barefoot = false }: { barefoot?: boolean }) {
  return (
    <g transform={FAR_LEG_FIT}>
      <WomanLeg bare barefoot={barefoot} />
    </g>
  )
}

// Aréola e mamilo nos tons rosados da moça da Nure-onna (aréola do centro para a borda; mamilo em luz, meio e sombra) e
// as glândulas de Montgomery em volta da aréola (graus).
const AREOLA = ['#cf7674', '#e0948e', '#ebb2ac', '#f5ccc7']
const TEAT = ['#e69793', '#bd6463', '#944345']
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]

// Tronco sob o kimono (HIDDEN_TORSO, com os seios de BUST), para o corpo ficar inteiro e coerente com o que aparece
// no decote: cintura com sombra, clavículas, seios com volume, prega de baixo, aréola e mamilo no ponto NIPPLE (o
// mesmo que marca o kimono), o vale entre eles e o umbigo.
function Teat({ at: [x, y], k }: { at: Pt; k: number }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx={x} cy={y} rx="7.4" ry="7" fill={def.url('nogi-areola')} />
      <ellipse cx={x} cy={y} rx="4.8" ry="4.6" fill="none" stroke={AREOLA[0]} strokeWidth={0.4} strokeDasharray="0.4 1.1" opacity={0.22} />
      {GLANDS.map((a) => {
        const r = 4.8 + 1.8 * noise(a + k * 7)
        const gx = x + r * Math.cos((a * Math.PI) / 180)
        const gy = y + r * 0.96 * Math.sin((a * Math.PI) / 180)
        return <circle key={a} cx={num(gx)} cy={num(gy)} r={num(0.26 + 0.14 * noise(a + 3))} fill={AREOLA[0]} opacity={0.45} />
      })}
      <circle cx={x + 0.4} cy={y + 0.5} r="2.2" fill="#873c3f" opacity={0.3} />
      <circle cx={x} cy={y} r="2" fill={def.url('nogi-nipple')} />
      <path d={`M${num(x - 1.5)} ${num(y + 0.7)}Q${x} ${num(y + 1.7)} ${num(x + 1.5)} ${num(y + 0.7)}`} fill="none" stroke={TEAT[2]} strokeWidth={0.35} opacity={0.4} />
      <circle cx={x - 0.7} cy={y - 0.7} r="0.7" fill="#fad7d4" opacity={0.65} />
      <circle cx={x + 0.8} cy={y - 1} r="0.3" fill="#FFFFFF" opacity={0.8} />
    </g>
  )
}

// Seios nus como os da Nure-onna: o contorno só aparece onde o seio passa da borda do tronco (desenhado antes dele) e,
// por cima do tronco, a pele é contínua com o peito; o volume vem do mesmo degradê do decote (nogi-bust), da luz no alto,
// da prega e da sombra macia embaixo.
function BareBreast({ c, side, k, under = true }: { c: Pt; side: number; k: number; under?: boolean }) {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g>
      <Mound c={c} side={side}>
        {under && <ellipse cx={c[0] + side * 2} cy={c[1] + 21} rx="15" ry="4.5" fill={def.url('nogi-under')} />}
        {/* O alto do seio some no peito (nogi-breast-top), como no decote: só a metade de baixo tem volume e contorno. */}
        <g mask={def.url('nogi-breast-top')}>
          <path d={breast(c, side)} fill={WOMAN_SKIN} />
          <path d={breast(c, side)} fill={def.url('nogi-bust')} />
        </g>
        <ellipse cx={c[0] - side * 4} cy={c[1] - 2} rx="7" ry="5" fill={def.url('nogi-highlight')} opacity={0.3} />
        <ellipse cx={c[0] + side * -9} cy={c[1] - 5} rx="1.4" ry="5" fill={GLOW} opacity={0.28} transform={`rotate(${side * 14} ${c[0] + side * -9} ${c[1] - 5})`} />
        <path d={crease(c, side)} fill="none" stroke="#A86A5E" strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
        {k === 0 && <circle cx={MOLE[0]} cy={MOLE[1]} r="0.6" fill="#5A3A34" opacity={0.75} />}
        {!censored && <Areola c={c} side={side}><Teat at={NIPPLE(c, side)} k={k} /></Areola>}
      </Mound>
    </g>
  )
}

// Braço de lá, pendente na manga, com a mão no quadril: fica na frente do tronco (a manga sai do ombro) e atrás do seio,
// cujo contorno é redesenhado por cima dela onde os dois se cruzam.
function FarArm() {
  const def = useDef()
  const [c, side] = BUST[1]
  return (
    <>
      <g className="nogitsune-far">
        <g className="nogitsune-hip-hand"><g className="rigid" transform={FAR_HAND}><g className="nogitsune-palm"><Hand skin={WOMAN_SKIN} /></g></g></g>
        {/* A manga inteira só com a mão no quadril; com o antebraço erguido (nogitsune-tuck, nogitsune-clutch) a manga dele
            sobe junto e aqui fica só a do braço. */}
        <g className="nogitsune-hip-hand">
          <path d={SLEEVE_BACK} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
          <path d={SLEEVE_BACK} fill={def.url('nogi-sleeve')} />
          <path d="M409 236C400 236 392 230 389 218" fill="none" stroke={VERMILION} strokeWidth={2.4} />
        </g>
        {['tuck', 'clutch'].map((gesture) => (
          <g key={gesture} className={`nogitsune-${gesture}-arm`} clipPath={def.url(`nogi-${gesture}-upper-clip`)}>
            <path d={SLEEVE_BACK} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
            <path d={SLEEVE_BACK} fill={def.url('nogi-sleeve')} />
          </g>
        ))}
      </g>
      <g clipPath={def.url('nogi-sleeve-back-clip')}>
        <g className="bust"><BreastEdge c={c} side={side} /></g>
      </g>
    </>
  )
}

// No corpo realista o seio encolhe (CSS) em volta da raiz dele no peito, levando o mamilo junto; a aréola (Areola)
// volta ao tamanho dela em volta do mamilo.
function Mound({ c, side, children }: { c: Pt; side: number; children: ReactNode }) {
  return <g className="nogitsune-mound" style={{ transformOrigin: `${c[0] + side * 2}px ${c[1] - 17}px` }}>{children}</g>
}

function Areola({ c, side, children }: { c: Pt; side: number; children: ReactNode }) {
  const [x, y] = NIPPLE(c, side)
  return <g className="nogitsune-areola" style={{ transformOrigin: `${x}px ${y}px` }}>{children}</g>
}

const BreastEdge = ({ c, side }: { c: Pt; side: number }) => <Mound c={c} side={side}><path d={breast(c, side)} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} /></Mound>

function HiddenTorso({ farArm }: { farArm: boolean }) {
  const def = useDef()
  return (
    <g>
      <g className="bust">
        {BUST.map(([c, side], k) => <BreastEdge key={k} c={c} side={side} />)}
      </g>
      <path d={HIDDEN_TORSO} fill={WOMAN_SKIN} />
      <path d={TORSO_SIDES} fill="none" stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
      {/* A mesma sombra entra de novo na bacia (nogi-pelvis-clip), que fica por cima: as duas casam na emenda. A luz
          quente da lanterna bate do lado de cá e a do luar no alto dos ombros. */}
      <g clipPath={def.url('nogi-bare-torso-clip')}>
        <SkinShade d={BODY_EDGE} />
        <rect x="330" y="112" width="34" height="96" fill={def.url('nogi-warm')} />
        <ellipse cx="341" cy="123" rx="4" ry="1.6" fill={GLOW} opacity={0.3} />
        <ellipse cx="383" cy="123" rx="4" ry="1.6" fill={GLOW} opacity={0.3} />
      </g>
      {farArm && <FarArm />}
      <g className="bust">
        {BUST.map(([c, side], k) => <BareBreast key={k} c={c} side={side} k={k} />)}
      </g>
      <Chest />
    </g>
  )
}

// Corpo inteiro sob o kimono: o tronco, a bacia embaixo das coxas (a borda dela some sob elas), as duas pernas e, por
// cima, o púbis nu ou, censurada, o susoyoke.
function HiddenBody({ atlas = false }: { atlas?: boolean }) {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g className="nogitsune-hidden-body">
      <HiddenTorso farArm={!atlas} />
      <path d={PELVIS} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
      <g clipPath={def.url('nogi-pelvis-clip')}><SkinShade d={BODY_EDGE} /></g>
      {/* Depois da bacia, que começa logo acima do umbigo e o cobria. */}
      <Belly bare />
      <FarLeg barefoot={atlas} />
      <WomanLeg bare={atlas} barefoot={atlas} />
      {censored ? (
        <g>
          <path d={SUSOYOKE} fill="#F7F4F8" stroke="#BDB6CC" strokeWidth={0.5} />
          <path d={SUSOYOKE} fill={def.url('nogi-limb')} opacity={0.35} />
          <path d={SUSOYOKE_FOLDS} fill="none" stroke="#BDB6CC" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
          <path d={SUSOYOKE_OVERLAP} fill="none" stroke="#A9A2BE" strokeWidth={0.6} />
          <path d={SUSOYOKE_HEM} fill="none" stroke={VERMILION} strokeWidth={2} />
        </g>
      ) : (
        <g>
          <ellipse cx="362" cy="199" rx="9" ry="4.6" fill={def.url('nogi-highlight')} opacity={0.35} />
          <path d={GROIN} fill="none" stroke="#A86A5E" strokeWidth={1.6} strokeLinecap="round" opacity={0.12} />
          <path d={LABIA_SIDES} fill="none" stroke="#A86A5E" strokeWidth={0.9} strokeLinecap="round" opacity={0.22} />
          <ellipse cx="360.2" cy="206.4" rx="0.9" ry="2.2" fill={GLOW} opacity={0.45} />
          <ellipse cx="363.8" cy="206.4" rx="0.9" ry="2.2" fill={GLOW} opacity={0.3} />
          <path d={CLEFT} fill="none" stroke="#A86A5E" strokeWidth={1.4} strokeLinecap="round" opacity={0.18} />
          <path d={LABIA_MINORA} fill="#C98480" />
          <path d={LABIA_MINORA} fill="none" stroke="#9A5654" strokeWidth={0.35} opacity={0.4} />
          <ellipse cx="361.2" cy="206.8" rx="0.4" ry="1.4" fill="#FFFFFF" opacity={0.35} />
          <path d={CLEFT} fill="none" stroke="#8E5A52" strokeWidth={0.45} strokeLinecap="round" opacity={0.75} />
          <ellipse cx="362" cy="210.2" rx="2" ry="0.8" fill="#8E5A52" opacity={0.15} />
          <path d={PUBIC} fill={HAIR_SHEEN} opacity={0.12} />
          <path d={PUBIC_STRANDS} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.3} strokeLinecap="round" opacity={0.5} />
        </g>
      )}
    </g>
  )
}

// Perna com volume: degradê, brilho na coxa e na canela, sombra do lado de dentro, as linhas do joelho ao pé, unhas
// vermelhas, a tira do geta e uma tornozeleira de cordão com o guizo de Inari.
// barefoot (atlas): sem a tira do geta e sem esmalte.
const SkinShade = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#A86A5E" strokeWidth={7} opacity={0.3} filter={useDef().url('nogi-soft')} />

function WomanLeg({ bare = false, barefoot = false }: { bare?: boolean; barefoot?: boolean }) {
  const def = useDef()
  return (
    <g className="nogitsune-woman-leg">
      {/* Contorno aberto no topo da coxa, a emenda com a bacia: o de dentro começa no gancho. */}
      <path d={LEG} fill={WOMAN_SKIN} />
      <path d={LEG_EDGE} fill="none" stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
      <g clipPath={def.url('nogi-leg-clip')}>
        <SkinShade d={LEG_SHADE} />
        <ellipse cx="341" cy="220" rx="4.4" ry="15" fill={def.url('nogi-highlight')} opacity={0.5} transform="rotate(4 341 220)" />
        <ellipse cx="343" cy="242" rx="2.4" ry="2.8" fill={def.url('nogi-highlight')} opacity={0.55} />
        <ellipse cx="337.6" cy="263" rx="1.8" ry="13" fill={def.url('nogi-highlight')} opacity={0.5} transform="rotate(24 337.6 263)" />
        <path d="M359 211C357.6 220 355 229 351.4 237" fill="none" stroke="#A86A5E" strokeWidth={4} strokeLinecap="round" opacity={0.14} />
        {/* Quadril e coxa: a sombra do lado de fora, onde o glúteo e o trocânter arredondam o contorno, a luz no músculo da
            frente acima do joelho e a covinha de dentro, logo acima dele. */}
        <path d="M333.6 199C332.6 207 332.8 216 334.2 225" fill="none" stroke="#A86A5E" strokeWidth={3.4} strokeLinecap="round" opacity={0.12} />
        <ellipse cx="339" cy="233.4" rx="2" ry="5" fill={def.url('nogi-highlight')} opacity={0.35} transform="rotate(-8 339 233.4)" />
        <ellipse cx="347.4" cy="236.6" rx="1.8" ry="3" fill="#A86A5E" opacity={0.05} transform="rotate(20 347.4 236.6)" />
      </g>
      <path d={LEG_LINES} fill="none" stroke="#B08A80" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
      <path d="M302.6 297.6Q303.4 297 304.2 297.8Q303.4 299 302.6 297.6Z" fill={barefoot ? '#E8B4AC' : '#C8243A'} opacity={0.8} />
      {!bare && (
        <>
          <path d="M322.6 284.2Q326 286.6 329.4 283.6" fill="none" stroke={VERMILION} strokeWidth={0.9} strokeLinecap="round" />
          <circle cx="325.4" cy="287.4" r="1.2" fill="#E3B54A" stroke="#9C6F1E" strokeWidth={0.3} />
        </>
      )}
      {!barefoot && <path d="M306 298.6Q312 294.6 318 297.4" fill="none" stroke={VERMILION} strokeWidth={1.4} strokeLinecap="round" />}
    </g>
  )
}
// Tronco no formato da Nure-onna, em três quartos e virado para a esquerda: ombro de cá baixo, cintura fina. O kimono
// veste o corpo direto, sem camadas por baixo. Cada parte é um objeto próprio (BODY, BUST, OPEN, SASH e os componentes
// Torso, Bust, Neckline e Sash), para ajustar à mão. Os ombros do kimono passam um pouco acima dos do corpo (HIDDEN_TORSO),
// para a pele não aparecer por cima; o topo desce no meio para dentro do decote, sem traço atravessando o pescoço.
const BODY = 'M344 115.4C339 118.2 335 122.4 333 129C331.4 133 331 139 332 143C333 150 334 157 335 164C336 172 338 179 338 186C337.6 190 337 193 336.6 196H388.8C388.4 193 387 190 386 186C386 179 388 172 389 164C390 157 391 150 392 143C393 139 393 135 391 131C392.4 125.6 386 116 364 115C358 120.6 350 120.8 344 115.4Z'
// Tronco nu sob o kimono: a cintura e o quadril de BODY, mas com ombros de corpo (o kimono alarga e arredonda os dele):
// do pescoço desce o trapézio até o ombro e o deltoide cai reto até a axila.
const HIDDEN_TORSO = 'M347 117C342.6 119 338 121.6 335.4 125.6C333.4 129 333.2 136 334.2 143C334.6 150 334.8 157 335 164C336 172 338 179 338 186C337.6 190 337 193 336.6 196H388.8C388.4 193 387 190 386 186C386 179 388 172 389 164C389.2 157 389.4 150 389.8 143C390.8 136 390.6 129 388.6 125.6C386 121.6 380 119 372 117Z'
// Contorno do tronco só nos lados: embaixo a pele segue na bacia e em cima no pescoço, sem linha cortando o corpo.
const [TORSO_LEFT, TORSO_RIGHT] = HIDDEN_TORSO.slice(0, -1).split('H388.8')
const TORSO_SIDES = `${TORSO_LEFT}M388.8 196${TORSO_RIGHT}`
// Pescoço com os lados do da Tamamo-no-Mae, mas a base desce reta e some aos poucos (nogi-neck-skin) sobre o peito, em vez
// de terminar no V que o kimono escondia: sem kimono ele se funde aos ombros. Contorno só nos lados. O degradê já traz a
// sombra do queixo, nos mesmos tons e alturas da do decote (nogi-neck), para os dois emendarem sem degrau.
const NOGI_NECK = 'M347 98C348.4 108 347.8 114 344 120L344 126H364V120C359 114 358 108 360.6 96Z'
const NOGI_NECK_SIDES = 'M347 98C348.4 108 347.8 114 344 120M364 120C359 114 358 108 360.6 96'
const WAIST_SHADE = 'M335 164C336 172 338 179 338 186C337.6 190 337 193 336.6 196H344C341 190 341 184 339 172ZM389 164C388 172 386 179 386 186C386.4 190 388 193 388.8 196H381C383 190 383 184 385 172Z'
const CLAVICLES = 'M336 129C342 131 348 129 353 125M371 125C376 129 382 131 388 129'
// Seios em gota da Nure-onna (centro, lado de fora: −1 o de cá, 1 o de lá): a encosta de cima sai do peito abaixo da
// clavícula e a metade de baixo é cheia e redonda; por dentro os dois se encontram em 362.
const BUST: [Pt, number][] = [[[345, 157], -1], [[379, 157], 1]]
// Ponto do mamilo em cada seio (no mesmo lugar da Nure-onna): o kimono marca o tecido ali; fica nomeado como referência
// de anatomia para as outras criaturas.
const NIPPLE = ([x, y]: Pt, side: number): Pt => [x + side * 2, y + 3]
const breastAt = ([x, y]: Pt, side: number) => (u: number, v: number) => `${num(x + side * u)} ${num(y + v)}`
const breast = (c: Pt, side: number) => {
  const p = breastAt(c, side)
  return `M${p(-9, -16)}C${p(2, -19)} ${p(11, -16)} ${p(15, -9)}C${p(19, -2)} ${p(19, 9)} ${p(13, 15)}C${p(7, 20)} ${p(-5, 20)} ${p(-11, 15)}C${p(-16, 10)} ${p(-17, 1)} ${p(-14, -6)}C${p(-12, -11)} ${p(-11, -14)} ${p(-9, -16)}Z`
}
// Prega de baixo: do lado de fora até o fundo, onde o seio pesa sobre as costelas.
const crease = (c: Pt, side: number) => {
  const p = breastAt(c, side)
  return `M${p(18.6, 3)}C${p(18, 10)} ${p(15, 13)} ${p(13, 15)}C${p(7, 20)} ${p(-5, 20)} ${p(-11, 15)}`
}
// Dobras de tensão do kimono esticado sobre o seio: saem da frente dele para a axila e para o ombro.
const pull = (c: Pt, side: number) => {
  const p = breastAt(c, side)
  return `M${p(6, -1)}C${p(10, -8)} ${p(13, -15)} ${p(14, -24)}M${p(8, 4)}C${p(13, 1)} ${p(17, -4)} ${p(21, -12)}M${p(2, 10)}C${p(8, 12)} ${p(14, 10)} ${p(19, 6)}`
}
// Decote em V que desce aberto até a faixa: mostra a encosta de dentro de cada seio, o vale entre eles e a barriga; a
// gola cobre a frente e o lado de fora dos seios.
const OPEN = 'M346 118C350 130 353 142 354 154C355 170 357 186 358 196H368C369 186 370 170 371 154C372 142 369 130 362 117Z'
const LAPELS = 'M346 118C350 130 353 142 354 154C355 170 357 186 358 196M362 117C369 130 372 142 371 154C370 170 369 186 368 196'
// Faixa baixa na cintura fina, com o laço do lado de lá e as pontas pendendo.
const SASH = 'M334 182C348 188 376 188 390 180L391 194C376 200 349 200 335 196Z'
const SASH_LINE = 'M335 189C350 194 376 194 390 187'
const KNOT = 'M386 184C394 176 404 174 406 180C407 186 398 188 390 188C398 190 406 196 402 202C396 204 390 196 387 190Z'
const KNOT_ENDS = 'M390 190C392 204 394 218 392 232L397 232C399 218 397 202 393 190Z'
// Gola fechada da versão censurada: as golas se cruzam logo abaixo da fúrcula, a de cá por cima, e descem até a faixa
// do lado de lá; da pele só fica o V curto do pescoço.
const MODEST_OPEN = 'M346 118C349 123 352.6 128 356 132C359 127 361 122 362 117Z'
const MODEST_LAPELS = 'M346 118C352 128 360 140 370 156C376 166 381 174 384 182M362 117C361 123 358.6 128 356 132'

// Rajada da isca (index.css, ciclo de 24 s): golas que levantam mostrando o forro, a mão de lá que sobe e segura as duas
// golas no peito (antebraço na manga, de onde a manga pende), riscos de vento e folhas de bordo arrastadas.
// Decote aberto pela rajada: as golas se afastam e mostram mais da encosta de dentro de cada seio, sem chegar à frente
// deles; é o excesso que a mão fecha. Cada gola se afasta por igual de cima a baixo.
const OPEN_WIDE = 'M342.4 118C345.4 130 346.4 142 345.4 154C346.4 170 351.4 186 353.4 196H372.6C374.6 186 378.6 170 378.6 154C378.6 142 374.6 130 365.6 117Z'
const LAPELS_WIDE = 'M342.4 118C345.4 130 346.4 142 345.4 154C346.4 170 351.4 186 353.4 196M365.6 117C374.6 130 378.6 142 378.6 154C378.6 170 374.6 186 372.6 196'
const FLAPS: [string, string][] = [
  ['M342.4 118C345.4 130 346.4 142 345.4 154C340.6 150 335.6 140 334.6 128C336.2 123 338.6 120 342.4 118Z', '347px 136px'],
  ['M365.6 117C374.6 130 378.6 142 378.6 154C383.4 148 386.4 138 385.4 128C380.4 122 372.6 118 365.6 117Z', '371px 136px'],
]
// Mangas da Yuki-onna com o alto puxado até o ombro, para o tecido sair dele e não abaixo, deixando o ombro nu como um
// calombo: a de cá (braço da lanterna) parte do deltoide e a de lá, que pende, cobre a curva do ombro.
const SLEEVE = 'M337 121.4C314 123.4 290 131 266 137L262 157C259 172 258 190 261 206C263 216 268 223 278 224C292 225 306 214 318 200C324 192 329 182 331 170Z'
// Com o antebraço de lá erguido, fica só a manga do braço, cortada por baixo da manga do antebraço de cada gesto: na
// mão no cabelo, a do antebraço sobe do cotovelo (TUCK_SLEEVE); na mão no peito, sai da borda de cima de CLUTCH_SLEEVE.
// O corte passa pelo mapa do corpo, como a manga do antebraço, para casar com ela também no corpo realista; as bordas de
// fora vão longe para nenhuma cair dentro da manga.
const TUCK_UPPER = 'M300 0H600V150L418 160C412 170 400 176 388 172L300 160Z'
const CLUTCH_UPPER = 'M300 0H600V186L414 182L378 147H300Z'
const SLEEVE_BACK = 'M378 118.6C392 120 405 140 411 162C415 180 421 200 425 218C427 230 420 238 409 238C397 238 390 229 388 214L384 170Z'
const CLUTCH_SLEEVE = 'M378 147L414 178C414 186 410 192 404 196C398 204 384 208 376 200C368 190 366 172 370 155Z'
const CLUTCH_HEM = 'M370 155C366 172 368 190 376 200C384 208 398 204 404 196'
const CLUTCH_HAND = 'translate(373 151) rotate(4) translate(-301 -150)'
const STREAKS: [number, number, number][] = [[150, 96, 70], [210, 150, 90], [120, 200, 60], [260, 236, 80], [180, 270, 70], [300, 74, 50], [90, 128, 54]]
const LEAVES: Pt[] = [[170, 132], [230, 210], [140, 250]]
const LEAF = 'M0 -4C2 -2 4 -2 4.6 0C3 1 2 2.6 0 4C-2 2.6 -3 1 -4.6 0C-4 -2 -2 -2 0 -4Z'

// Anatomia da pele à mostra, a mesma da Nure-onna (o tronco é o dela): pescoço e fúrcula, o rubor do colo, a luz no
// alto das encostas, a pinta na do seio de cá, as últimas costelas sob os seios e, na rajada, o arrepio da pele exposta
// ao vento frio. A luz e a sombra das clavículas ficam de fora: no V estreito só as pontas apareciam, como arranhões.
const MOLE: Pt = [356.8, 149.6]
const RIB_HINTS = 'M355.4 168.6C357.4 170 359.6 170.6 361.4 170.4M369.4 168.6C367.4 170 365.4 170.6 363.6 170.4'
const GOOSEBUMPS: Pt[] = Array.from({ length: 34 }, (_, i): Pt => [348 + 28 * noise(i * 3.7 + 2), 124 + 56 * noise(i * 6.1 + 13)])

// Peito e barriga, iguais no decote e nua: clavículas, fúrcula, a covinha do esterno e o rubor do colo; o vale entre os
// seios, a luz na barriga, as últimas costelas e o umbigo.
function Chest() {
  const def = useDef()
  return (
    <g fill="none" stroke="#A86A5E" strokeLinecap="round">
      <path d={CLAVICLES} strokeWidth={0.7} opacity={0.4} />
      <path d={NOTCH} fill="#A86A5E" stroke="none" opacity={0.3} />
      <path d="M356 122Q359 126 362 122" strokeWidth={0.7} opacity={0.4} />
      <ellipse cx="362" cy="141" rx="16" ry="10" fill={def.url('nogi-blush')} stroke="none" />
    </g>
  )
}

// Nua (bare), sem a gola apertando um seio contra o outro, o vale entre eles é só uma sombra rasa.
function Belly({ bare = false }: { bare?: boolean }) {
  return (
    <g fill="none" stroke="#A86A5E" strokeLinecap="round">
      <path d="M362.4 140C363 148 363 156 362.4 168" strokeWidth={4} opacity={bare ? 0.07 : 0.14} />
      <path d="M362.4 144C362.8 152 362.8 160 362.4 168" strokeWidth={bare ? 0.5 : 0.8} opacity={bare ? 0.15 : 0.45} />
      <ellipse cx="363.6" cy="175" rx="3.4" ry="6" fill={GLOW} stroke="none" opacity={0.18} />
      <path d={RIB_HINTS} strokeWidth={0.6} opacity={0.2} />
      <ellipse cx="363.4" cy="184" rx="2.4" ry="3" fill="#8A5E62" stroke="none" opacity={0.14} />
      <path d="M363 182.6C362.6 183.6 362.8 184.8 363.4 185.4C364 184.8 364.2 183.6 363.8 182.6Z" fill="#6E4248" stroke="none" opacity={0.5} />
    </g>
  )
}

export function Throat() {
  return (
    <g fill="none" stroke="#A86A5E" strokeLinecap="round">
      <path d={THROAT} strokeWidth={2.4} opacity={0.12} />
      <path d={THROAT_FOLD} strokeWidth={0.5} opacity={0.3} />
      <path d={NECK_MUSCLES} strokeWidth={0.7} opacity={0.3} />
      <path d={NECK_LIGHT} stroke={GLOW} strokeWidth={0.6} opacity={0.35} />
    </g>
  )
}

function Torso() {
  const def = useDef()
  return (
    <g>
      <path d={BODY} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
      <path d={BODY} fill={def.url('nogi-cloth')} />
      <path d={WAIST_SHADE} fill="#5A4E5E" opacity={0.16} />
      <g clipPath={def.url('nogi-torso-clip')}>
        <path d={MOTIF(MOTIFS[8][0], MOTIFS[8][1])} fill="#6FA8F0" opacity={0.7} />
      </g>
    </g>
  )
}

// Seios cobertos pelo kimono: o tecido segue a forma (sem aro em cima, que se funde ao peito), o volume vem do degradê,
// das dobras de tensão e da prega de baixo, e cada um faz sombra no tronco.
function CoveredBreast({ c, side, k, under = true }: { c: Pt; side: number; k: number; under?: boolean }) {
  const def = useDef()
  const n = NIPPLE(c, side)
  const censored = useContext(Censored)
  return (
    <g className={censored ? undefined : 'nogitsune-jiggle'} style={{ animationDelay: `${k * 0.08}s` }}>
      <Mound c={c} side={side}>
      {under && <ellipse cx={c[0] + side * 2} cy={c[1] + 21} rx="15" ry="4.5" fill="#5A4E5E" opacity={0.2} />}
      <path d={breast(c, side)} fill={KIMONO} />
      <path d={breast(c, side)} fill={def.url('nogi-bust-cloth')} />
      <ellipse cx={c[0] - side * 4} cy={c[1] - 6} rx="9" ry="6" fill={def.url('nogi-highlight')} opacity={0.6} />
      <path d={pull(c, side)} fill="none" stroke="#5A4E5E" strokeWidth={0.7} strokeLinecap="round" opacity={0.3} />
      <path d={crease(c, side)} fill="none" stroke="#5A4E5E" strokeWidth={0.9} strokeLinecap="round" opacity={0.45} />
      {/* O mamilo marca o tecido fino (no ponto dele na Nure-onna): luz em cima, sombra embaixo e duas pregas curtas. */}
      {!censored && (
        <>
      <ellipse cx={n[0] + side * 0.6} cy={n[1] + 2.6} rx="1.8" ry="1" fill="#5A4E5E" opacity={0.16} />
      <ellipse cx={n[0]} cy={n[1]} rx="2.2" ry="1.4" fill={def.url('nogi-highlight')} opacity={0.7} />
      <path d={`M${num(n[0] + side * 1.4)} ${num(n[1] + 1.6)}q${side * 2.4} 1 ${side * 4} 3.4M${num(n[0] - side * 1.4)} ${num(n[1] + 2)}q${side * -1.2} 1.6 ${side * -1.6} 3.6`} fill="none" stroke="#5A4E5E" strokeWidth={0.5} strokeLinecap="round" opacity={0.22} />
        </>
      )}
      </Mound>
    </g>
  )
}

function Bust() {
  return <g className="bust">{BUST.map(([c, side], k) => <CoveredBreast key={k} c={c} side={side} k={k} />)}</g>
}

// O seio de cá fica na frente da manga da lanterna, que pende ao lado dele: por cima da manga ele é desenhado de novo,
// recortado pela forma dela (nogi-sleeve-clip, que balança junto), nu e, se ela estiver vestida, coberto pelo kimono. A
// sombra de baixo fica de fora: na manga ela virava mancha.
// Manga 0,8 para a direita: somada à própria manga, o recorte cobre também o traço da borda de dentro, que passa para fora
// da forma (a manga balança com transform no CSS, então o deslocamento não pode ser um atributo transform).
const SLEEVE_REACH = mapPath(SLEEVE, ([x, y]) => [x + 0.8, y])

function FrontBreast() {
  const def = useDef()
  const [c, side] = BUST[0]
  return (
    <g clipPath={def.url('nogi-sleeve-clip')}>
      <g className="bust">
        <BreastEdge c={c} side={side} />
        <BareBreast c={c} side={side} k={0} under={false} />
        <g className="garment"><CoveredBreast c={c} side={side} k={0} under={false} /></g>
      </g>
    </g>
  )
}

// Pele à mostra no decote: a encosta de dentro de cada seio com o mesmo volume deles, o vale, as clavículas, a barriga e o
// umbigo; a gola por cima, com o vivo branco.
function Neckline({ wide = false }: { wide?: boolean }) {
  const def = useDef()
  const lapels = wide ? LAPELS_WIDE : LAPELS
  return (
    <g>
      <path d={wide ? OPEN_WIDE : OPEN} fill={WOMAN_SKIN} />
      <g clipPath={def.url(`nogi-open${wide ? '-wide' : ''}-clip`)}>
        <rect x="340" y="112" width="40" height="24" fill={def.url('nogi-neck')} />
        <Chest />
        <g className="bust">
          {BUST.map(([c, side], k) => (
            <g key={k} className="nogitsune-jiggle" style={{ animationDelay: `${k * 0.08}s` }}>
              <Mound c={c} side={side}>
                <path d={breast(c, side)} fill={def.url('nogi-bust')} />
                <path d={crease(c, side)} fill="none" stroke="#A86A5E" strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
                {/* Luz no alto da encosta de dentro, onde o seio vira para cima. */}
                <ellipse cx={c[0] + side * -9} cy={c[1] - 5} rx="1.4" ry="5" fill={GLOW} opacity={0.28} transform={`rotate(${side * 14} ${c[0] + side * -9} ${c[1] - 5})`} />
                {k === 0 && <circle cx={MOLE[0]} cy={MOLE[1]} r="0.6" fill="#5A3A34" opacity={0.75} />}
              </Mound>
            </g>
          ))}
        </g>
        <rect x="340" y="166" width="40" height="34" fill={def.url('nogi-belly')} />
        <Belly />
        {/* Sombra das golas na pele: cai para dentro do decote, rente ao vivo. */}
        <path d={wide ? LAPELS_WIDE : LAPELS} fill="none" stroke="#8A5E62" strokeWidth={4} opacity={0.14} />
        {/* Na rajada, a pele exposta ao vento frio da noite arrepia. */}
        {wide && GOOSEBUMPS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.25" fill="#A86A5E" opacity={0.35} />)}
      </g>
      {/* Golas levantadas pelo vento, com o forro à mostra. */}
      {wide && FLAPS.map(([d, origin]) => (
        <path key={origin} className="nogitsune-flap" d={d} fill="#9E3426" stroke="#FFFFFF" strokeWidth={0.6} style={{ transformOrigin: origin }} />
      ))}
      <path d={lapels} fill="none" stroke="#FFFFFF" strokeWidth={1.2} transform="translate(-2.4 0)" />
      <path d={lapels} fill="none" stroke={VERMILION} strokeWidth={2.4} />
    </g>
  )
}

function ModestNeckline() {
  const def = useDef()
  return (
    <g>
      <path d={MODEST_OPEN} fill={WOMAN_SKIN} />
      <path d={MODEST_OPEN} fill={def.url('nogi-neck')} />
      <path d={MODEST_LAPELS} fill="none" stroke="#8A5E62" strokeWidth={4} opacity={0.14} />
      <path d={MODEST_LAPELS} fill="none" stroke="#FFFFFF" strokeWidth={1.2} transform="translate(-2.4 0)" />
      <path d={MODEST_LAPELS} fill="none" stroke={VERMILION} strokeWidth={2.4} />
    </g>
  )
}

function Sash() {
  const def = useDef()
  return (
    <g>
      <path d={KNOT_ENDS} fill={def.url('nogi-sash')} stroke="#5E1A10" strokeWidth={0.5} />
      <path d={SASH} fill={def.url('nogi-sash')} stroke="#5E1A10" strokeWidth={0.6} />
      <path d={SASH_LINE} fill="none" stroke="#F6C24A" strokeWidth={0.9} opacity={0.8} />
      <path d={KNOT} fill={def.url('nogi-sash')} stroke="#5E1A10" strokeWidth={0.6} />
    </g>
  )
}
const FAR_HAND = 'translate(413 233) rotate(-70) translate(-301 -150)'
// Mão de lá ajeitando o cabelo atrás da orelha (nogitsune-tuck): o antebraço sobe do cotovelo, com a manga pendendo dele,
// e a mão chega ao lado da cabeça puxando uma mecha.
const TUCK_SLEEVE = 'M380 98C386 92 394 94 396 100C402 118 410 140 414 160C418 178 416 196 406 204C396 210 386 204 384 192C382 176 386 160 390 146C388 130 384 112 380 98Z'
const TUCK_HEM = 'M414 160C418 178 416 196 406 204C396 210 386 204 384 192'
const TUCK_HAND = 'translate(388 96) rotate(18) translate(-301 -150)'
const TUCK_LOCK = 'M371 72C377 75 382 82 384 92'
// Gola escorregando do ombro de lá (nogitsune-slip, só sem censura): a abertura do kimono vai de fechada ao ombro nu e
// depois se abre contornando o lado do seio de lá e passando por baixo dele até a lapela, na faixa, e volta. Cada parada
// é a borda aberta (do ombro à lapela, três curvas) e a volta pela lapela, no espaço do corpo SD; as keyframes de
// nogitsune-open transformam uma na outra, por isso todas têm os mesmos comandos.
// Aberta, a metade de lá do kimono caiu inteira: a volta (lapel) e o alto (top) passam à esquerda da lapela de lá
// (LAPELS), para a pele cobrir o vivo dela do pescoço até a faixa.
type Open = { edge: Pt[]; lapel: Pt[]; top?: Pt }
const OPENS: Open[] = [
  { edge: [[390.6, 126], [390.4, 125.8], [390.2, 125.6], [390, 125.4], [384, 121.5], [376, 118], [370, 117.2], [368, 116.6], [367, 116], [366.1, 115.7]], lapel: [[366.06, 115.66], [366.03, 115.63]] },
  { edge: [[393.2, 142], [393, 141.6], [392.8, 141.4], [392.6, 141.2], [386, 135.4], [378, 128], [372, 124], [371, 123.4], [370.4, 122.8], [370, 122.4]], lapel: [[369, 120], [367.4, 117.6]] },
  { edge: [[391.6, 128], [397.6, 140], [400.4, 160], [397, 176], [392, 182.6], [382, 182.6], [375.4, 182.4], [372, 182.4], [369, 182.4], [366, 182.4]], lapel: [[366.4, 160], [366, 134]], top: [359, 116.8] },
]
// No corpo realista o busto sobe inteiro (.bust no CSS) e fica mais longe da faixa: a abertura contorna o seio onde ele
// está, logo abaixo dele.
const OPEN_REAL: Open = { edge: [[391.6, 128], [397.6, 134], [400.4, 150], [399, 178], [394, 188], [382, 190], [375.4, 190], [372, 190], [369, 190], [366.2, 190]], lapel: [[366.4, 164], [366, 132]], top: [359, 116.8] }
const SHOULDER_TOP: Pt[] = [[366, 115.6], [376, 116], [386, 119], [390.6, 126]]
// Caminhos da abertura (pele) e da borda já no corpo posto (pose e, no realista, toReal), como variáveis do CSS.
function slipOpen(real: boolean): CSSProperties {
  const at = (p: Pt) => (real ? toReal(pose(p), 'body') : pose(p))
  const xy = (ps: Pt[]) => ps.map((p) => at(p).map((v) => v.toFixed(2)).join(' '))
  const vars = (real ? [OPENS[0], OPENS[1], OPEN_REAL] : OPENS).map(({ edge, lapel, top: start }, i) => {
    const [s, ...c] = xy(edge)
    const curves = `C${c.slice(0, 3).join(' ')}C${c.slice(3, 6).join(' ')}C${c.slice(6, 9).join(' ')}`
    const [top, ...shoulder] = xy([start ?? SHOULDER_TOP[0], ...SHOULDER_TOP.slice(1)])
    return [
      [`--open${i}`, `path("M${top}C${shoulder.join(' ')}L${s}${curves}C${xy(lapel).join(' ')} ${top}Z")`],
      [`--open-edge${i}`, `path("M${s}${curves}")`],
    ]
  })
  return Object.fromEntries(vars.flat()) as CSSProperties
}
// Mechas que a rajada cola no corpo, contornando a cintura e o quadril.
const CLING = 'M394 140C398 158 394 172 384 182C378 188 372 194 368 202M398 146C402 166 398 180 390 190C386 196 382 204 380 212M390 136C392 152 388 166 380 176'
// Antebraço da lanterna sob a manga, que aparece quando a rajada empurra a manga braço acima.
const FOREARM = 'M256 141C262 139 270 137 278 136L278 152C270 153 262 154 257 154Z'
// Pegadas de geta na estrada, de onde ela veio.
const PRINTS: Pt[] = [[432, 305], [452, 309], [474, 304.6], [496, 308.6], [520, 305]]
const NEAR_EAR = 'M360 56C362 44 366 32 372 22C378 34 382 46 382 60C375 57 367 56 360 56Z'
const NEAR_EAR_INNER = 'M364.5 55C366.5 46 369 37 372 30C375 38 377.6 47 378 55.6C373.6 54.8 369 54.6 364.5 55Z'
const FAR_EAR_W = 'M344 58C345 45 348 34 353 24C358 35 361 46 361 58Z'
// Kitsune-men de Inari: rosto branco de orelhas pontudas, olhos em fenda e traços vermelhos, centrado em (0, 0).
const MASK = 'M0 -12C5 -12 8.6 -9.6 10 -5L12.6 -15L15 -2C15.6 3 13 8.6 8 12C5 14 2.4 15.4 0 15.4C-2.4 15.4 -5 14 -8 12C-13 8.6 -15.6 3 -15 -2L-12.6 -15L-10 -5C-8.6 -9.6 -5 -12 0 -12Z'
const MASK_MARKS = 'M-10 -2Q-6 -5 -3 -1M10 -2Q6 -5 3 -1M-2 8Q0 10 2 8M-11 -12L-10 -6M11 -12L10 -6M-6 -9Q0 -14 6 -9'
// Kitsunebi estampados no kimono.
const MOTIFS: Pt[] = [[318, 268], [324, 236], [420, 262], [384, 280], [452, 286], [404, 222], [286, 180], [300, 210], [404, 146]]
const MOTIF = (x: number, y: number) => tongue(x, y, 2.2, 7, 1.4)
// Kitsunebi miúdos rondando a barra da moça: a única pista, além da sombra, do que ela é.
const WISPS: Pt[] = [[288, 262], [484, 254]]
const PUFFS: Pt[] = [[318, 260], [344, 220], [372, 180], [398, 140], [356, 110], [404, 236], [430, 276], [366, 290], [300, 140], [240, 150]]
const HAIR_DUR = '4.8s'
const BACK_LOCKS = framesOf(1, (i) => lock([[364, 54], [396, 100], [404 + 2 * wave(i, 1, 0.1), 180], [416 + 6 * wave(i, 1, 0.3), 262]], 18, 26, 6, 21))
const NEAR_LOCKS = framesOf(1, (i) => lock([[374, 80], [377, 104], [372 + 2 * wave(i, 1, 0.5), 128], [370 + 4 * wave(i, 1, 0.7), 146]], 3.5, 5.5, 4, 3))
const FAR_LOCKS = framesOf(1, (i) => lock([[340, 74], [343, 98], [336 + 2 * wave(i, 1, 0.6), 118], [334 + 3 * wave(i, 1, 0.8), 136]], 3.5, 5.5, 4, 5))

function Locks({ frames }: { frames: ReturnType<typeof lock>[] }) {
  return (
    <g>
      <path d={frames[0].outline} fill={HAIR} stroke="#BDB6CC" strokeWidth={0.5}>{flow(frames.map((f) => f.outline), HAIR_DUR)}</path>
      <path d={frames[0].sheen} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.7} strokeLinecap="round" opacity={0.6}>{flow(frames.map((f) => f.sheen), HAIR_DUR)}</path>
    </g>
  )
}

function Mask() {
  return (
    <g>
      <path d={MASK} fill="#FBF8F2" stroke="#8A7D70" strokeWidth={0.6} />
      <path d={MASK_MARKS} fill="none" stroke={VERMILION} strokeWidth={1.1} strokeLinecap="round" />
      <path d="M-8 2Q-5 0 -3 2M8 2Q5 0 3 2" fill="none" stroke="#1E1614" strokeWidth={1} strokeLinecap="round" />
      <circle cy="5" r="1.2" fill="#1E1614" />
      {/* A marca do batom dela no focinho da máscara. */}
      <path d="M-3 9.6Q-1.6 8.4 0 9.4Q1.6 8.4 3 9.6Q1.6 11.8 0 11.4Q-1.6 11.8 -3 9.6Z" fill={WOMAN_FACE.lips} opacity={0.7} />
      <path d="M-2.6 9.9Q0 10.5 2.6 9.9" fill="none" stroke="#8A1020" strokeWidth={0.3} opacity={0.6} />
    </g>
  )
}

// Contrapposto da isca, no espaço do corpo SD (antes do corpo realista): o peso vai para a perna de cá, então o quadril
// desliza para ela (POSE_DX) e sobe desse lado, com os ombros inclinados ao contrário (POSE_TILT, por unidade de x a
// partir do meio, até 32 para cada lado, para o braço da lanterna só acompanhar o ombro). Do quadril aos pés o
// deslocamento cai em linha reta, para as pernas continuarem retas, e os pés ficam onde estão. A cabeça e o busto ficam fora do mapa e andam com POSE_HEAD e POSE_BUST.
const POSE_DX: Pt[] = [[107, -2], [121, -2.4], [160, -3.6], [203, -7], [300, 0]]
const POSE_TILT: Pt[] = [[121, -0.05], [170, 0], [203, 0.08], [243, 0], [300, 0]]
export const POSE_HEAD = -2
const pose = ([x, y]: Pt): Pt => [
  x + lerpTable(POSE_DX, y, false),
  y + lerpTable(POSE_TILT, y, false) * Math.max(-32, Math.min(32, x - 362)),
]

// Grava o corpo realista (e a pose, se posed) a cada render, só nas peças que ainda não passaram pelo mapa (cada uma
// fica marcada): o que monta depois, como a gola ao ligar ou desligar a censura, entra já mapeado.
function useRealBody(real: boolean, posed = false) {
  const root = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    const g = root.current
    if ((!real && !posed) || !g) return
    reshape(g, NOT_RESHAPED, (el) => {
      const reach = reachOf(el)
      const placed = posed ? pose : (p: Pt) => p
      return (p) => (real ? toReal(placed(p), reach) : placed(p))
    })
  })
  return root
}

// Faixa de peito (sarashi) da figura do atlas censurada: fica no busto (.bust), que sobe sem passar pelo mapa.
const SARASHI = 'M334.6 141C344 139 352 138.4 362 139.6C372 138.4 380 139 389.4 141C390 151 390 161 389.6 171C380 173.4 370 173.8 362 172.8C354 173.8 344 173.4 334.4 171C334 161 334 151 334.6 141Z'
const SARASHI_FOLDS = 'M334.4 151C346 149.4 354 149.6 362 150.6C370 149.6 378 149.4 389.6 151M334.2 161C346 159.6 354 159.8 362 160.8C370 159.8 378 159.6 389.6 161'
// Cabelo preto (cor, contorno e brilho), preso num coque.
const ATLAS_HAIR = ['#2A211D', '#140E0C', '#6E5E56']
const ATLAS_FACE: FacePalette = { skin: WOMAN_SKIN, lid: '#A9877C', iris: ['#8A6A4E', '#3E2C20'], lips: '#C98078', blush: '#F0A8A0', brow: '#3A2C26' }

/**
 * A moça nua no corpo realista, sem kimono, raposa nem enfeites, para o atlas do corpo humano (Anatomy): cabelo preso,
 * rosto sereno e sem braços, que o atlas desenha na posição anatômica. Censurada, veste o susoyoke e o sarashi.
 */
export function AtlasWoman() {
  const def = useDef()
  const root = useRealBody(true)
  const censored = useContext(Censored)
  return (
    <g ref={root} className="nogitsune real">
      <defs><WomanDefs real /></defs>
      <HiddenBody atlas />
      {censored && (
        <g className="bust">
          <path d={SARASHI} fill="#F7F4F8" stroke="#BDB6CC" strokeWidth={0.5} />
          <path d={SARASHI} fill={def.url('nogi-limb')} opacity={0.35} />
          <path d={SARASHI_FOLDS} fill="none" stroke="#BDB6CC" strokeWidth={0.5} opacity={0.7} />
        </g>
      )}
      <path d={NOGI_NECK} fill={def.url('nogi-neck-skin')} />
      <path d={NOGI_NECK_SIDES} fill="none" stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.5} />
      <Throat />
      <g className="kept" transform={HEAD_FIT_REAL}>
        <ellipse cx="368" cy="46" rx="11" ry="8" fill={ATLAS_HAIR[0]} stroke={ATLAS_HAIR[1]} strokeWidth={0.5} />
        <path d="M360 44Q368 40 376 45M361 49Q369 45 377 50" fill="none" stroke={ATLAS_HAIR[2]} strokeWidth={0.7} opacity={0.6} />
        <Face shape={FACES[5]} palette={ATLAS_FACE} id="atlas-face" />
        <path d={CAP} fill={ATLAS_HAIR[0]} stroke={ATLAS_HAIR[1]} strokeWidth={0.5} />
        <path d="M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78" fill="none" stroke={ATLAS_HAIR[2]} strokeWidth={0.7} opacity={0.6} />
      </g>
    </g>
  )
}

// Degradês e recortes do corpo nu (HiddenBody), também usados pela figura do atlas (AtlasWoman).
function WomanDefs({ real }: { real: boolean }) {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('nogi-limb')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
        <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset="1" stopColor="#A86A5E" stopOpacity={0.3} />
      </linearGradient>
      <radialGradient id={def.id('nogi-areola')} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={AREOLA[0]} stopOpacity="0.92" />
        <stop offset="55%" stopColor={AREOLA[1]} stopOpacity="0.82" />
        <stop offset="82%" stopColor={AREOLA[2]} stopOpacity="0.48" />
        <stop offset="100%" stopColor={AREOLA[3]} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={def.id('nogi-nipple')} cx="42%" cy="38%" r="55%">
        <stop offset="0%" stopColor={TEAT[0]} />
        <stop offset="55%" stopColor={TEAT[1]} />
        <stop offset="100%" stopColor={TEAT[2]} />
      </radialGradient>
      <radialGradient id={def.id('nogi-highlight')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('nogi-bust')} cy=".2" r=".85">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
        <stop offset=".3" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset=".65" stopColor="#A86A5E" stopOpacity={0} />
        <stop offset="1" stopColor="#A86A5E" stopOpacity={0.32} />
      </radialGradient>
      <linearGradient id={def.id('nogi-fade-in')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000000" />
        <stop offset=".42" stopColor="#FFFFFF" />
      </linearGradient>
      {/* Em unidades da caixa de quem usa a máscara: kept, para o mapa do corpo realista não mexer nela. */}
      <mask id={def.id('nogi-breast-top')} maskContentUnits="objectBoundingBox"><rect className="kept" width="1" height="1" fill={def.url('nogi-fade-in')} /></mask>
      <linearGradient id={def.id('nogi-warm')} gradientUnits="userSpaceOnUse" x1="330" y1="0" x2="356" y2="0">
        <stop offset="0" stopColor="#FFB070" stopOpacity={0.22} />
        <stop offset="1" stopColor="#FFB070" stopOpacity={0} />
      </linearGradient>
      <filter id={def.id('nogi-soft')} x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="1.8" /></filter>
      <radialGradient id={def.id('nogi-under')}>
        <stop offset="0" stopColor="#A86A5E" stopOpacity={0.3} />
        <stop offset="1" stopColor="#A86A5E" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('nogi-blush')}>
        <stop offset="0" stopColor="#F08A8E" stopOpacity={0.3} />
        <stop offset="1" stopColor="#F08A8E" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('nogi-belly')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8A5E62" stopOpacity={0.24} />
        <stop offset=".5" stopColor="#8A5E62" stopOpacity={0} />
        <stop offset="1" stopColor="#8A5E62" stopOpacity={0.2} />
      </linearGradient>
      <linearGradient id={def.id('nogi-neck')} gradientUnits="userSpaceOnUse" x1="0" y1={real ? 92.4 : 112} x2="0" y2={real ? 111.8 : 134}>
        <stop offset="0" stopColor="#8A5E62" stopOpacity={0.22} />
        <stop offset="1" stopColor="#8A5E62" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('nogi-neck-skin')} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".53" stopColor="#E0C5BB" />
        <stop offset=".73" stopColor="#E6CDC2" />
        <stop offset="1" stopColor={WOMAN_SKIN} stopOpacity={0} />
      </linearGradient>
      <clipPath id={def.id('nogi-leg-clip')} className="nogitsune-woman-leg"><path d={LEG} /></clipPath>
      <clipPath id={def.id('nogi-bare-torso-clip')}><path d={HIDDEN_TORSO} /></clipPath>
      <clipPath id={def.id('nogi-pelvis-clip')}><path d={PELVIS} /></clipPath>
    </>
  )
}

/**
 * A moça da isca, de frente para o viajante na estrada: segura a lanterna de papel com a chama azul do kitsunebi, a
 * cabeça pende num ciclo de 24 s até o sorriso de canto e a piscadela, e de vez em quando a ponta da cauda escapa da
 * barra; a sombra dela na estrada já é a da raposa. entry 'reveal' (ao sair da isca): ela se assusta, as orelhas e as
 * caudas brotam, a máscara cai e tudo some numa nuvem de onde sai a raposa; 'return' (curada de volta): ela reaparece da
 * nuvem.
 */
function Nogitsune({ entry, real, hit }: { entry: 'still' | 'reveal' | 'return'; real: boolean; hit?: number }) {
  const def = useDef()
  const root = useRealBody(real, true)
  // Censurada, o kimono fica fechado: gola cruzada no pescoço, sem fenda e sem a rajada que abre decote e fenda.
  const censored = useContext(Censored)
  return (
    <g ref={root} className={`nogitsune bodies ${entry} ${real ? 'real' : ''}`}>
      <defs>
        <WomanDefs real={real} />
        <linearGradient id={def.id('nogi-cloth')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.32} />
        </linearGradient>
        <linearGradient id={def.id('nogi-sleeve')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.3} />
        </linearGradient>
        <radialGradient id={def.id('nogi-bust-cloth')} cx=".42" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset=".8" stopColor="#5A4E5E" stopOpacity={0.08} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.22} />
        </radialGradient>
        <linearGradient id={def.id('nogi-sash')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E86A4E" />
          <stop offset=".5" stopColor={VERMILION} />
          <stop offset="1" stopColor="#7E2216" />
        </linearGradient>
        <radialGradient id={def.id('nogi-lantern')} cx=".5" cy=".55" r=".6">
          <stop offset="0" stopColor="#E8F6FF" />
          <stop offset=".5" stopColor="#B9DDF6" />
          <stop offset="1" stopColor="#7FA8D0" />
        </radialGradient>
        <radialGradient id={def.id('nogi-glow')}>
          <stop offset="0" stopColor="#8FD0FF" stopOpacity={0.5} />
          <stop offset="1" stopColor="#8FD0FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nogi-smoke')}>
          <stop offset="0" stopColor="#F2F8FF" stopOpacity={0.95} />
          <stop offset=".55" stopColor="#9CC4EA" stopOpacity={0.55} />
          <stop offset="1" stopColor="#4A6A9A" stopOpacity={0} />
        </radialGradient>
        <clipPath id={def.id('nogi-torso-clip')}><path d={BODY} /></clipPath>
        <clipPath id={def.id('nogi-open-clip')}><path d={OPEN} /></clipPath>
        <clipPath id={def.id('nogi-open-wide-clip')}><path d={OPEN_WIDE} /></clipPath>
        {/* A coxa só aparece pela fenda: acima dela a saia a cobre; embaixo o recorte desce até o geta. */}
        <clipPath id={def.id('nogi-slit-clip')}><path d={SLIT} /><rect x="300" y="296" width="80" height="14" /></clipPath>
        <clipPath id={def.id('nogi-slit-wide-clip')}><path d={SLIT_WIDE} /><rect x="300" y="296" width="136" height="14" /></clipPath>
        <clipPath id={def.id('nogi-knee-clip')}><path d={KNEE_CLIP} /></clipPath>
        <clipPath id={def.id('nogi-tuck-upper-clip')}><path d={TUCK_UPPER} /></clipPath>
        <clipPath id={def.id('nogi-clutch-upper-clip')}><path d={CLUTCH_UPPER} /></clipPath>
        <clipPath id={def.id('nogi-sleeve-back-clip')}><path className="nogitsune-far" d={SLEEVE_BACK} /></clipPath>
        <clipPath id={def.id('nogi-sleeve-clip')}><path className="nogitsune-sleeve" d={SLEEVE} /><path className="nogitsune-sleeve" d={SLEEVE_REACH} /></clipPath>
      </defs>

      <g className="nogitsune-body">
        {/* A sombra na estrada é a da raposa: o corpo dela achatado e espelhado no chão. */}
        <g className="kept" transform="translate(40 300) scale(1 -.16) translate(0 -300)" fill="#0C0A10" opacity={0.3}>
          <path d={TORSO_PATH} />
          <path d={NECK_PATH} />
          <path d={HEAD} transform={HEAD_OFFSET} />
          <path d={EAR} transform={HEAD_OFFSET} />
          <path d={FRONT_LEG.d} />
          <path d={HIND_LEG.d} />
          <path d={TAIL_SHAPES[0].outline} transform={`translate(${pt(TAIL_ROOT)}) rotate(40)`} />
        </g>

        <g className="kept" fill="#2A2018" opacity={0.22}>
          {PRINTS.map(([x, y]) => <path key={x} d={`M${x - 3} ${y - 1.6}h6v1.2h-6ZM${x - 3} ${y + 0.6}h6v1.2h-6Z`} />)}
        </g>
        <g className="kept" transform="translate(452 296) rotate(64) scale(.42)">
          <g className="nogitsune-peek">
            <path d={TAIL_SHAPES[2].outline} fill={FUR[0]} stroke={EDGE} strokeWidth={1} strokeOpacity={0.4} />
            <path d={TAIL_SHAPES[2].outline} fill={def.url('kitsune-tail-tip')} />
          </g>
        </g>
        {entry === 'reveal' && [-30, -10, 10, 30, 50].map((angle, i) => (
          <g key={angle} className="kept" transform={`translate(404 220) rotate(${angle}) scale(.62)`}>
            <g className="nogitsune-tail" style={{ animationDelay: `${0.5 + i * 0.08}s` }}>
              <path d={TAIL_SHAPES[i % 3].outline} fill={FUR[0]} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.4} />
              <path d={TAIL_SHAPES[i % 3].outline} fill={def.url('kitsune-tail-tip')} />
            </g>
          </g>
        ))}

        <g className="nogitsune-hair"><Locks frames={BACK_LOCKS} /></g>


        {!censored && <ellipse className="nogitsune-backlight" cx="362" cy="214" rx="56" ry="92" fill={def.url('nogi-glow')} />}
        <HiddenBody />
        {/* garment: camadas do kimono, que a página de criaturas esconde para mostrar o corpo (HiddenBody). */}
        <g className="garment">
          {/* Sem censura, a seda fica fina contra a luz de vez em quando e mostra a silhueta das pernas (nogitsune-sheer). */}
          <path className={censored ? undefined : 'nogitsune-sheer'} d={SKIRT} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
          <path d={SKIRT} fill={def.url('nogi-cloth')} />
          <path d={SKIRT_FOLDS} fill="none" stroke="#5A4E5E" strokeWidth={0.8} opacity={0.3} />
          {/* O tecido esticado no quadril pega luz na curva de cada lado, logo abaixo da faixa. */}
          <path d={HIP_LIGHT} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
          <path d="M298 298H474" stroke={VERMILION} strokeWidth={3.2} />
          {!censored && (
            <>
              <path d={SLIT} fill="#7A2A20" />
              <path d={SLIT} fill="#000000" opacity={0.25} />
              <g clipPath={def.url('nogi-slit-clip')}><WomanLeg /></g>
            </>
          )}
        </g>
        <path d="M390 300.6H424V303.4H390Z" fill="#6E5236" stroke="#4A3826" strokeWidth={0.4} />
        <path d="M300 301H334V303.8H300Z M304 303.8H309V306H304Z M326 303.8H331V306H326Z" fill="#8A6A48" stroke="#4A3826" strokeWidth={0.4} />
        <g className="garment">
          <path className={censored ? undefined : 'nogitsune-sheer'} d={FLAP} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
          <path d={FLAP} fill={def.url('nogi-cloth')} />
          {!censored && (
            <>
              <path d={SLIT_EDGE} fill="none" stroke={VERMILION} strokeWidth={3} />
              <path d={SLIT_BACK} fill="none" stroke={VERMILION} strokeWidth={2} opacity={0.8} />
              <g clipPath={def.url('nogi-knee-clip')}><WomanLeg /></g>
            </>
          )}
          <g fill="#6FA8F0" opacity={0.7}>
            {MOTIFS.slice(0, 6).map(([x, y]) => <path key={x} d={MOTIF(x, y)} />)}
          </g>
        </g>
        {!censored && <g className="nogitsune-slit-wide garment">
          <path d={SLIT_WIDE} fill="#7A2A20" />
          <path d={SLIT_WIDE} fill="#000000" opacity={0.25} />
          <g clipPath={def.url('nogi-slit-wide-clip')}>
            <FarLeg />
          </g>
          <path d={BACK_LINING} fill="#9E3426" />
          <path d={SLIT_BACK_WIDE} fill="none" stroke={VERMILION} strokeWidth={2} />
          {/* A aba tremula no ar enquanto a fenda está aberta. */}
          <g className="nogitsune-skirt-flutter">
            <path d={FLAP_WIDE} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
            <path d={FLAP_WIDE} fill={def.url('nogi-cloth')} />
            <path d={FLAP_FOLDS} fill="none" stroke="#5A4E5E" strokeWidth={0.8} opacity={0.35} />
            <path d={FLAP_LINING} fill="#9E3426" />
            <path d={SLIT_EDGE_WIDE} fill="none" stroke={VERMILION} strokeWidth={3} />
            <path d="M278 294C286 296 300 299 312 300" fill="none" stroke={VERMILION} strokeWidth={3.2} />
          </g>
          <g clipPath={def.url('nogi-slit-wide-clip')}><WomanLeg /></g>
          <g clipPath={def.url('nogi-knee-clip')}><WomanLeg /></g>
        </g>}

        {WISPS.map(([x, y], i) => (
          <g key={x} className="kept" transform={`translate(${x} ${y}) scale(.3)`}>
            <g className="kitsune-flame" style={{ animationDelay: `${-i * 1.1}s` }}>
              <circle cy="2" r="30" fill={def.url('kitsune-flame-glow')} />
              {FLAME_STILL.map((d, j) => <path key={j} d={d} fill={def.url(`kitsune-flame-${j}`)} transform={FLAME_LAYERS[j].fit} />)}
            </g>
          </g>
        ))}

        <path d={NOGI_NECK} fill={def.url('nogi-neck-skin')} />
        <path d={NOGI_NECK_SIDES} fill="none" stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.5} />
        <Throat />
        <g className="garment">
          <Torso />
          <Bust />
          {censored ? <ModestNeckline /> : <Neckline />}
          {!censored && <g className="nogitsune-open-wide"><Neckline wide /></g>}
        </g>
        {!censored && (
          <g className="nogitsune-slip garment" style={slipOpen(real)}>
            {/* A pele e o seio só aparecem dentro da abertura; a borda vermelha é desenhada por cima, no contorno dela. */}
            <clipPath id={def.id('nogi-slip-open')}><path className="kept nogitsune-open" /></clipPath>
            <path className="kept nogitsune-open" fill={WOMAN_SKIN} />
            <g clipPath={def.url('nogi-slip-open')}>
              <path d={CLAVICLES} fill="none" stroke="#A86A5E" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
              <ellipse cx="385" cy="123.6" rx="4" ry="1.6" fill={GLOW} opacity={0.35} />
              <g className="bust"><BareBreast c={BUST[1][0]} side={BUST[1][1]} k={1} /></g>
            </g>
            <g className="nogitsune-slip-band" fill="none" strokeLinecap="round">
              <path className="kept nogitsune-open-edge" stroke="#5A3A3E" strokeWidth={4} opacity={0.15} />
              <path className="kept nogitsune-open-edge" stroke={VERMILION} strokeWidth={2.6} />
              <path className="kept nogitsune-open-edge" stroke="#FFFFFF" strokeWidth={0.7} />
            </g>
          </g>
        )}
        {/* O obi vem depois da gola caída, para a abertura e a pele passarem por baixo dele. */}
        <g className="garment"><Sash /></g>
        <g className="nogitsune-cling" fill="none" strokeLinecap="round">
          <path d={CLING} stroke={HAIR} strokeWidth={1.6} />
          <path d={CLING} stroke={HAIR_SHEEN} strokeWidth={0.5} opacity={0.6} />
        </g>
        <g className="nogitsune-clutch garment">
          {/* Sombra do antebraço no peito, para a manga branca se destacar do kimono. */}
          <path d={CLUTCH_SLEEVE} transform="translate(-3 4)" fill="#2E2638" opacity={0.28} />
          <path d={CLUTCH_SLEEVE} fill="#DCE0EA" stroke="#6E6478" strokeWidth={1} />
          <path d={CLUTCH_SLEEVE} fill={def.url('nogi-sleeve')} />
          <path d="M380 152L410 180M386 166C384 180 386 192 392 200M398 176C396 186 398 194 402 198" fill="none" stroke="#5A4E5E" strokeWidth={0.8} opacity={0.45} />
          <path d={CLUTCH_HEM} fill="none" stroke={VERMILION} strokeWidth={2.4} />
          <g className="rigid" transform={CLUTCH_HAND}><g className="nogitsune-palm"><Hand skin={WOMAN_SKIN} /></g></g>
          <path d="M378 147L370 155" stroke={VERMILION} strokeWidth={2.2} strokeLinecap="round" />
        </g>

        <g className="nogitsune-head">
          <g transform={`translate(${POSE_HEAD} 0) ${real ? HEAD_FIT_REAL : HEAD_FIT}`}>
            <g className="nogitsune-hair"><Locks frames={FAR_LOCKS} /></g>
            {entry === 'reveal' && (
              <g className="nogitsune-ears">
                <path d={FAR_EAR_W} fill="#DCD6E2" stroke={EDGE} strokeWidth={0.6} />
                <path d={NEAR_EAR} fill={HAIR} stroke={EDGE} strokeWidth={0.6} />
                <path d={NEAR_EAR_INNER} fill={def.url('kitsune-ear')} />
              </g>
            )}
            <Face shape={FACES[5]} palette={WOMAN_FACE} expression="sultry" id="nogi-face" />
            {/* Brilho úmido no lábio de baixo do rosto de sempre (as outras expressões cobrem por cima). */}
            <ellipse cx="351.8" cy="100.4" rx="0.8" ry="0.28" fill="#FFFFFF" opacity={0.75} />
            <g className="nogitsune-bite"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="bite" id="nogi-bite" /></g>
            <g className="face-smirk"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="smirk" id="nogi-smirk" /></g>
            <g className="face-wink"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="wink" id="nogi-wink" /></g>
            <g className="nogitsune-gust-gasp"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="gasp" id="nogi-gust-gasp" /></g>
            <g className="nogitsune-gust-shy"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="shy" id="nogi-gust-shy" /></g>
            {/* Golpe recebido: as bochechas coram e o rubor some devagar (key remonta a cada golpe). */}
            {hit !== undefined && (
              <g key={hit} className="nogitsune-flush">
                <ellipse cx="360.7" cy="91" rx="7.4" ry="3.4" fill={def.url('nogi-blush')} />
                <ellipse cx="344" cy="91" rx="4" ry="2.6" fill={def.url('nogi-blush')} />
              </g>
            )}
            {entry === 'reveal' && <g className="nogitsune-gasp"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="gasp" slit id="nogi-gasp" /></g>}
            <path d="M341.4 81.6Q339.6 83 338.8 85.4M367.4 80.6Q369.6 81.6 370.6 83.6" fill="none" stroke={VERMILION} strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
            <path d={CAP} fill={HAIR} stroke="#BDB6CC" strokeWidth={0.5} />
            <path d="M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78" fill="none" stroke={HAIR_SHEEN} strokeWidth={0.7} opacity={0.6} />
            <g className="nogitsune-hair"><Locks frames={NEAR_LOCKS} /></g>
            {/* Kanzashi de tsumami (flor de seda vermelha e branca) com o guizo de Inari pendurado no cordão. */}
            <g transform="translate(339 60)">
              {[0, 1, 2, 3, 4].map((k) => (
                <ellipse key={k} cy="-3.4" rx="2" ry="3.4" fill={k % 2 ? '#FFFFFF' : VERMILION} stroke="#8A2A1C" strokeWidth={0.3} transform={`rotate(${k * 72})`} />
              ))}
              <circle r="1.4" fill="#F6C24A" />
              <g className="nogitsune-bell-gust"><g className="nogitsune-bell">
                <path d="M0 2V12" stroke={VERMILION} strokeWidth={0.7} />
                <circle cy="14.4" r="2.6" fill="#E3B54A" stroke="#9C6F1E" strokeWidth={0.4} />
                <path d="M-2 14.6H2M0 15.4V17" stroke="#7A5416" strokeWidth={0.5} />
              </g></g>
            </g>
            <g transform="translate(382 60) rotate(24) scale(.8)">
              <g className="nogitsune-mask">
                <Mask />
              </g>
            </g>
          </g>
        </g>

        <g className="nogitsune-tuck">
          <path d={TUCK_SLEEVE} fill="#DCE0EA" stroke="#6E6478" strokeWidth={1} />
          <path d={TUCK_SLEEVE} fill={def.url('nogi-sleeve')} />
          <path d={TUCK_HEM} fill="none" stroke={VERMILION} strokeWidth={2.4} />
          <path d={TUCK_LOCK} fill="none" stroke={HAIR} strokeWidth={1.8} strokeLinecap="round" />
          <path d={TUCK_LOCK} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
          <g className="rigid" transform={TUCK_HAND}><g className="nogitsune-palm"><Hand skin={WOMAN_SKIN} /></g></g>
          <path d="M380 98C386 92 394 94 396 100" fill="none" stroke={VERMILION} strokeWidth={2.2} strokeLinecap="round" />
        </g>

        <g className="nogitsune-arm">
          <path d={FOREARM} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
          <path d="M250 147L212 110" stroke="#6A4A2F" strokeWidth={2.2} strokeLinecap="round" />
          <g className="rigid" transform="translate(212 110)">
            <g className="nogitsune-lantern-gust"><g className="nogitsune-lantern">
              <circle cy="26" r="34" fill={def.url('nogi-glow')} />
              <path d="M0 0V8" stroke="#2A2018" strokeWidth={0.8} />
              <rect x="-7" y="8" width="14" height="3.4" rx="1" fill="#1E1614" />
              <path d="M-7 11.4C-13 16 -13 34 -7 38.6H7C13 34 13 16 7 11.4Z" fill={def.url('nogi-lantern')} stroke="#7FA8D0" strokeWidth={0.5} />
              <path d="M-10.4 16H10.4M-11.6 21H11.6M-11.8 26H11.8M-11.6 31H11.6M-10.4 36H10.4" stroke="#8FB4D8" strokeWidth={0.4} opacity={0.8} />
              <path d={tongue(0, 30, 2.6, 9, 0)} fill="#4A90DD" opacity={0.75} />
              <text y="27.6" fontSize="7" textAnchor="middle" fill={VERMILION} fontFamily="serif">稲荷</text>
              <rect x="-7" y="38.6" width="14" height="3.4" rx="1" fill="#1E1614" />
              <path d="M0 42V47" stroke={VERMILION} strokeWidth={0.8} />
              <path d="M-1.6 47H1.6L1 54H-1Z" fill={VERMILION} />
            </g></g>
          </g>
          <g className="rigid"><g className="nogitsune-palm near">
            <path d={HAND} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
            <Fingers tone="#B08A80" />
          </g></g>
          <g className="nogitsune-sleeve-slide">
          <g className="nogitsune-sleeve">
            <path d={SLEEVE} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
            <path d={SLEEVE} fill={def.url('nogi-sleeve')} />
            <path d={SLEEVE_FOLDS} fill="none" stroke="#5A4E5E" strokeWidth={0.7} opacity={0.3} />
            <g fill="#6FA8F0" opacity={0.7}>
              {MOTIFS.slice(6, 8).map(([x, y]) => <path key={x} d={MOTIF(x, y)} />)}
            </g>
            <path d="M261 200C264 216 270 222 278 224C292 225 306 214 318 200" fill="none" stroke={VERMILION} strokeWidth={2.6} />
          </g>
          <path d="M266 137L262 157" stroke={VERMILION} strokeWidth={2.2} strokeLinecap="round" />
          </g>
        </g>
        <FrontBreast />

        <g fill="none" stroke="#DCE6F4" strokeWidth={1} strokeLinecap="round">
          {STREAKS.map(([x, y, w], i) => (
            <path key={i} className="nogitsune-streak" d={`M${x} ${y}c${w * 0.3} -3 ${w * 0.7} 3 ${w} 0`} style={{ '--i': i } as CSSProperties} />
          ))}
        </g>
        {LEAVES.map(([x, y], i) => (
          <path key={x} className="nogitsune-leaf" d={LEAF} transform={`translate(${x} ${y})`} fill={i % 2 ? '#D86A2A' : '#B8321E'} style={{ '--i': i } as CSSProperties} />
        ))}
      </g>

      {entry !== 'still' && PUFFS.map(([x, y], i) => (
        <circle key={i} className="nogitsune-puff" cx={x} cy={y} r={26 + (i % 3) * 6} fill={def.url('nogi-smoke')} style={{ '--i': i } as CSSProperties} />
      ))}
    </g>
  )
}

const REVEAL_MS = 2600
const HIDE_MS = 1400

/**
 * Kitsune da batalha, alternativa ao dragão com o mesmo contrato. Desenho naturalista de raposa branca: cabeça
 * pequena para o corpo, pescoço curto, pernas finas com jarrete, pelagem em fios e tufos gerados uma vez (ruído
 * fixo) e volume só por degradês. A cada faixa de vida ela perde caudas (9, 7, 5, 3, 1) e kitsunebi, e a pelagem
 * se apaga; arranhões (≤75%), orelha rasgada e sangue (≤50%), olho fechando e orelhas para trás (≤25%), derrota
 * deitada com a cabeça sobre as patas (0). As animações ficam no index.css, menos a forma das chamas (SMIL); o
 * único desfoque é o da sombra no chão, que não se mexe. É a nogitsune da estrada de Inari (InariRoad): acima de LURE da
 * vida ela é a isca, a moça da lanterna (Nogitsune); ao sair dela a moça se assusta, brotam orelhas e caudas, a máscara
 * cai na estrada e a raposa surge da nuvem.
 */
export function Kitsune({ hp, max, event, real = false, censored = false }: { hp: number; max: number; event: DragonEvent | null; real?: boolean; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  const reveal = useTurnOn(!lure, REVEAL_MS)
  const hide = useTurnOn(lure, HIDE_MS)
  const fur = FUR[s]
  const shade = SHADE[s]
  const count = TAILS[s]
  const tails = s === 4 ? [100] : Array.from({ length: count }, (_, i) => (count === 1 ? 50 : -6 + (i * 90) / (count - 1) + (noise(i + 3) - 0.5) * 6))
  const earTilt = (pivot: Pt) => (s >= 3 ? `rotate(22 ${pt(pivot)})` : undefined)
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties

  return (
    <Censored.Provider value={censored}>
    <DefsScope.Provider value={scope}>
      <svg className={`kitsune ${lure ? 'lure' : ''} ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={lure ? `Moça com uma lanterna na estrada de Inari, com ${hp} de ${max} pontos de vida` : `Kitsune com ${hp} de ${max} pontos de vida`}>
        <defs>
          {/* Mesmo degradê, em coordenadas absolutas, no corpo e no pescoço: a emenda entre os dois não aparece. */}
          <linearGradient id={def.id('kitsune-body-form')} gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="245">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
            <stop offset=".3" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset=".68" stopColor="#3B302A" stopOpacity={0.06} />
            <stop offset="1" stopColor="#3B302A" stopOpacity={0.4} />
          </linearGradient>
          <linearGradient id={def.id('kitsune-head-form')} x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
            <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#3B302A" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id={def.id('kitsune-limb')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.3} />
            <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#3B302A" stopOpacity={0.32} />
          </linearGradient>
          {/* Pernas: sombra da barriga no alto (mesma altura em todas, para emendar com o corpo) e meia escura no pé. */}
          <linearGradient id={def.id('kitsune-stocking')} gradientUnits="userSpaceOnUse" x1="0" y1="222" x2="0" y2="301">
            <stop offset="0" stopColor="#3B302A" stopOpacity={0.42} />
            <stop offset=".45" stopColor="#3B302A" stopOpacity={0} />
            <stop offset=".75" stopColor="#6B5D52" stopOpacity={0} />
            <stop offset="1" stopColor="#6B5D52" stopOpacity={0.35} />
          </linearGradient>
          <radialGradient id={def.id('kitsune-muscle')}>
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('kitsune-occlusion')}>
            <stop offset="0" stopColor="#2E2520" stopOpacity={0.4} />
            <stop offset="1" stopColor="#2E2520" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('kitsune-tail-side')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#3B302A" stopOpacity={0.16} />
            <stop offset=".35" stopColor="#FFFFFF" stopOpacity={0.14} />
            <stop offset="1" stopColor="#3B302A" stopOpacity={0.26} />
          </linearGradient>
          <linearGradient id={def.id('kitsune-tail-tip')} x1="0" y1="1" x2="0" y2="0">
            <stop offset=".55" stopColor="#E2A078" stopOpacity={0} />
            <stop offset=".85" stopColor="#D86B3B" stopOpacity={0.35} />
            <stop offset="1" stopColor="#9D3E22" stopOpacity={0.72} />
          </linearGradient>
          <radialGradient id={def.id('kitsune-ear')} cx=".5" cy=".75" r=".7">
            <stop offset="0" stopColor="#E7B7A6" />
            <stop offset=".6" stopColor="#B9654E" />
            <stop offset="1" stopColor="#6E3428" />
          </radialGradient>
          <radialGradient id={def.id('kitsune-iris')} cx=".45" cy=".4" r=".65">
            <stop offset="0" stopColor="#FFE7A0" />
            <stop offset=".35" stopColor="#F2B33D" />
            <stop offset=".75" stopColor="#C96A16" />
            <stop offset="1" stopColor="#6A320E" />
          </radialGradient>
          <radialGradient id={def.id('kitsune-nose')} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#5A4A44" />
            <stop offset=".35" stopColor="#2A201D" />
            <stop offset="1" stopColor="#120D0B" />
          </radialGradient>
          {/* Chama: cada camada se apaga em direção às pontas, e o brilho em volta é só um degradê, sem desfoque. */}
          <linearGradient id={def.id('kitsune-flame-0')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#4A90DD" stopOpacity={0.6} />
            <stop offset=".35" stopColor="#2F74CF" stopOpacity={0.9} />
            <stop offset="1" stopColor="#6FA8F0" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('kitsune-flame-1')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#8FD0FF" stopOpacity={0.95} />
            <stop offset=".6" stopColor="#B4E2FF" stopOpacity={0.7} />
            <stop offset="1" stopColor="#D8F1FF" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('kitsune-flame-2')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset=".5" stopColor="#EAF8FF" stopOpacity={0.9} />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </linearGradient>
          <radialGradient id={def.id('kitsune-flame-glow')}>
            <stop offset="0" stopColor="#4A9BF0" stopOpacity={0.45} />
            <stop offset=".5" stopColor="#3C83D0" stopOpacity={0.16} />
            <stop offset="1" stopColor="#3C83D0" stopOpacity={0} />
          </radialGradient>
          <filter id={def.id('kitsune-soft-shadow')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <clipPath id={def.id('kitsune-torso-clip')}><path d={TORSO_PATH} /></clipPath>
          <clipPath id={def.id('kitsune-neck-clip')}><path d={NECK_PATH} /></clipPath>
          <clipPath id={def.id('kitsune-head-clip')}><path d={HEAD} /></clipPath>
        </defs>

        <InariRoad s={s} event={event} />
        {(lure || reveal) && <Nogitsune key={real ? 'real' : 'sd'} real={real} hit={event?.id} entry={reveal ? 'reveal' : hide ? 'return' : 'still'} />}

        {(!lure || hide) && <g className={reveal ? 'kitsune-arrive' : hide ? 'kitsune-leave' : undefined}>
          <ellipse cx="418" cy="300" rx="130" ry="6" fill="#161313" opacity={0.3} filter={def.url('kitsune-soft-shadow')} />
          <g className="kitsune-fallen-mask" transform="translate(262 303) rotate(-14) scale(.9 .5)"><Mask /></g>

          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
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
                      <path d={shape.outline} fill={def.url('kitsune-tail-side')} />
                      <path d={shape.wisps} fill="none" stroke={fur} strokeWidth={1.1} strokeLinecap="round" />
                      <path d={shape.outline} fill={def.url('kitsune-tail-tip')} />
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
                <g clipPath={def.url('kitsune-torso-clip')}>
                  <ellipse cx="356" cy="196" rx="30" ry="30" fill={def.url('kitsune-muscle')} />
                  <ellipse cx="404" cy="194" rx="40" ry="28" fill={def.url('kitsune-muscle')} />
                  <ellipse cx="496" cy="192" rx="34" ry="32" fill={def.url('kitsune-muscle')} />
                  <path d={TORSO_FUR.dark} fill="none" stroke="#85776A" strokeWidth={0.5} opacity={0.28} />
                  <path d={TORSO_FUR.light} fill="none" stroke="#FFFFFF" strokeWidth={0.55} opacity={0.35} />
                  <rect x="300" y="150" width="232" height="100" fill={def.url('kitsune-body-form')} />
                  <ellipse cx="452" cy="222" rx="26" ry="10" fill={def.url('kitsune-occlusion')} opacity={0.7} />
                  <ellipse cx="340" cy="248" rx="22" ry="9" fill={def.url('kitsune-occlusion')} />
                  <ellipse cx="476" cy="232" rx="22" ry="8" fill={def.url('kitsune-occlusion')} />
                </g>
                <Fur part={BODY_FRINGE} fill={fur} form={def.url('kitsune-body-form')} />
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
                  <g clipPath={def.url('kitsune-neck-clip')}>
                    <path d={NECK_FUR.dark} fill="none" stroke="#85776A" strokeWidth={0.5} opacity={0.3} />
                    <path d={NECK_FUR.light} fill="none" stroke="#FFFFFF" strokeWidth={0.55} opacity={0.4} />
                    <rect x="270" y="110" width="85" height="105" fill={def.url('kitsune-body-form')} />
                  </g>
                  <Fur part={NECK_FRINGE} fill={fur} form={def.url('kitsune-body-form')} />

                  <g transform={HEAD_OFFSET}>
                    <g transform={earTilt(FAR_EAR_PIVOT)}>
                      <path d={FAR_EAR} fill={shade} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
                      <path d={FAR_EAR_INNER} fill="#7A3D30" opacity={0.6} />
                    </g>

                    <path d={HEAD} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                    <g clipPath={def.url('kitsune-head-clip')}>
                      <path d={HEAD_FUR.dark} fill="none" stroke="#85776A" strokeWidth={0.45} opacity={0.3} />
                      <path d={HEAD_FUR.light} fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.45} />
                      <ellipse cx="290" cy="134" rx="22" ry="18" fill={def.url('kitsune-occlusion')} opacity={0.5} />
                      <rect x="220" y="98" width="90" height="58" fill={def.url('kitsune-head-form')} />
                    </g>
                    <Fur part={CHEEK} fill={fur} />
                    <Fur part={JAW} fill={shade} />
                    <path d="M232 121.5 C246 118 256 112 264 106 C272 101 282 100 292 103" fill="none" stroke="#FFFFFF" strokeWidth={1.1} strokeLinecap="round" opacity={0.5} />
                    <path d="M257 113.8 Q265 109.6 274 111.4" fill="none" stroke="#6D5E53" strokeWidth={0.9} opacity={0.35} />

                    <g transform={earTilt(EAR_PIVOT)}>
                      <path d={s < 2 ? EAR : EAR_TORN} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                      <path d={EAR_INNER} fill={def.url('kitsune-ear')} />
                      <path d="M281 103 q1.5 -9 5 -17 M285 104 q1 -10 4 -20 M289 105 q.5 -9 3 -17 M293 106 q0 -8 1.5 -15" fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.75} />
                      <path d="M289.5 63 L292 58 Q294.5 62.5 295.6 67 Q292.4 65.4 289.5 63Z" fill="#8E8073" opacity={0.6} />
                      {s >= 2 && <path d="M294 80 Q296.5 84 295.5 88 Q293.6 85 294 80Z" fill={BLOOD} />}
                    </g>

                    <path d="M259 114.5 Q267 108.5 284 108 Q270 111 262 116.5Z M282 101.5 Q284.5 94 287.5 101 Q285 103.5 282 101.5Z M268 133 Q280 129.5 294 130 Q281 132 270 135Z M272 139 Q282 137 292 138 Q282 139 273 141Z" fill={MARK} opacity={0.8} />
                    <path d="M258 122 Q253 130 249 139" fill="none" stroke="#6A5A4F" strokeWidth={1.1} strokeLinecap="round" opacity={0.45} />

                    {s < 4 && (
                      <g>
                        <path d="M257 121.5 Q261.5 114.5 271 114.5 Q267.5 121.5 257 121.5Z" fill="#2A1E1A" />
                        <path d="M258.4 120.8 Q262.5 115.6 269.8 115.2 Q266.6 120.6 258.4 120.8Z" fill={def.url('kitsune-iris')} />
                        <ellipse cx="264.2" cy="118" rx="0.9" ry="2.6" fill="#120D0B" />
                        <circle cx="262.9" cy="116.9" r="0.7" fill="#FFFFFF" />
                        {s === 3 && <path d="M257 121.5 Q261.5 114.5 271 114.5 Q266 118.6 257 121.5Z" fill={shade} />}
                        <path d={s === 3 ? 'M256.8 121.6 Q264 117 271.4 114.8' : 'M256.6 121.6 Q261.5 113.8 271.6 114.4'} fill="none" stroke="#2A1E1A" strokeWidth={1.2} strokeLinecap="round" />
                      </g>
                    )}
                    {s === 4 && <path d="M257 121 Q264 120.4 271 115.6 M262 120.6 l-.6 1.6 M266 119.2 l-.4 1.6" fill="none" stroke="#2A1E1A" strokeWidth={1.2} strokeLinecap="round" />}

                    <path d="M222.2 126.8 Q224.8 123.4 229.2 124.8 Q230.8 128 228.4 130.9 Q224.4 132.6 221.9 130.3 Q221 128.4 222.2 126.8Z" fill={def.url('kitsune-nose')} />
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

            <g className="kitsune-breath">
              {BREATH.map(([x, k], i) => (
                <g key={x} transform={`translate(${x} 144) rotate(-90) scale(${k})`}>
                  <g className="kitsune-breath-flame" style={{ animationDelay: `${i * 0.07}s` }}>
                    <circle cy="2" r="26" fill={def.url('kitsune-flame-glow')} />
                    {FLAME_STILL.map((d, j) => <path key={j} d={d} fill={def.url(`kitsune-flame-${j}`)} transform={FLAME_LAYERS[j].fit} />)}
                  </g>
                </g>
              ))}
            </g>
            <g className="kitsune-tufts" transform="translate(430 158)" fill="none" stroke={fur} strokeWidth={1.8} strokeLinecap="round">
              {TUFTS.map(([dx, dy], k) => (
                <path key={k} d={k % 2 ? 'M-3 0Q0 -2.4 3 0M-2 1.6Q0 0 2 1.6' : 'M-3 -1Q0 1.4 3 -1'} style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
              ))}
            </g>
          </g>

          {FLAME_SPOTS.slice(0, FLAMES[s]).map(([x, y], i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <g className="kitsune-flame" style={{ animationDelay: `${-i * 0.55}s` }}>
                <circle className="kitsune-glow" cy="2" r="30" fill={def.url('kitsune-flame-glow')} style={{ animationDelay: `${-i * 0.3}s` }} />
                {FLAME_LAYERS.map(({ values, fit, pace }, k) => (
                  <path key={k} d={FLAME_STILL[k]} fill={def.url(`kitsune-flame-${k}`)} transform={fit}>
                    {!STILL && <animate attributeName="d" values={values} dur={`${pace + i * 0.07}s`} repeatCount="indefinite" />}
                  </path>
                ))}
                {[-1, 1].map((side, k) => (
                  <g key={side} style={{ '--dx': `${side * 4}px`, '--delay': `${-k * 0.6 - i * 0.2}s` } as CSSProperties}>
                    <path className="kitsune-lick" d={LICK} fill={def.url('kitsune-flame-1')} />
                    <circle className="kitsune-ember" cx={side * 5} cy="-8" r="1.1" fill="#CDEBFF" />
                  </g>
                ))}
              </g>
            </g>
          ))}
          {/* Derrotada, um kitsunebi sobe do corpo em direção ao santuário, no alto do morro. */}
          {s === 4 && (
            <g transform="translate(300 250) scale(.6)">
              <g className="kitsune-soul">
                <circle cy="2" r="30" fill={def.url('kitsune-flame-glow')} />
                {FLAME_STILL.map((d, j) => <path key={j} d={d} fill={def.url(`kitsune-flame-${j}`)} transform={FLAME_LAYERS[j].fit} />)}
              </g>
            </g>
          )}
        </g>}
      </svg>
    </DefsScope.Provider>
    </Censored.Provider>
  )
}
