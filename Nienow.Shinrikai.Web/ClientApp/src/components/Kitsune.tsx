import type { CSSProperties } from 'react'
import { at, curveOf, frame, fringe, furStrokes, noise, num, pathOf, pt, STILL, type Pt, type Shape } from './art'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import { Face, FACES, type FacePalette } from './Face'
import { InariRoad } from './InariRoad'
import { CAP, Hand, LURE, NECK as WOMAN_NECK } from './TamamoNoMae'
import { flow, framesOf, HAND, lock, SLEEVE, SLEEVE_BACK, SLEEVE_FOLDS, wave } from './YukiOnna'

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

// Isca: a nogitsune disfarçada de moça da estrada. Cabelo branco como o pelo dela, olhos de âmbar e as marcas vermelhas
// da raposa no canto dos olhos; kimono branco de chamas azuis (kitsunebi) usado frouxo, com o decote aberto até a faixa
// baixa e a fenda mostrando a perna, a máscara de raposa de Inari presa de lado e a lanterna na mão.
const KIMONO = '#E6E9F0'
const HAIR = '#ECE9F0'
const HAIR_SHEEN = '#A9A2BE'
const VERMILION = '#C8402A'
const WOMAN_SKIN = '#F8E2D4'
const WOMAN_FACE: FacePalette = { skin: WOMAN_SKIN, lid: VERMILION, iris: ['#F6D27A', '#C0801C'], lips: '#C8243A', blush: '#F08A8E', brow: '#B9B2C4' }
const HEAD_FIT = 'translate(350 109) scale(1.14) translate(-350 -104)'
const SKIRT = 'M336 194C326 224 312 258 298 300H474C462 292 448 280 438 264C424 240 408 214 390 192Z'
const SKIRT_FOLDS = 'M394 192C410 220 430 250 456 290M380 196C388 230 396 262 404 298'
// A aba da frente se afasta da perna a partir da fenda; por trás dela aparece o forro vermelho.
const FLAP = 'M336 194C326 224 312 258 298 300H316C326 262 334 230 346 206C342 202 339 198 338 194Z'
const SLIT = 'M346 206C334 230 326 262 316 300H372C366 268 360 236 352 206Z'
const SLIT_EDGE = 'M346 206C334 230 326 262 316 300'
const SLIT_BACK = 'M352 206C358 236 364 268 372 300'
// Perna de cá saindo da fenda, de joelho à frente: coxa cheia, joelho, panturrilha e tornozelo finos, pé no geta.
const LEG = 'M340 210C335 222 332 238 332 252C332 264 336 278 338.6 290C335 293 326 295.6 320 297C317 297.8 317.4 300.4 320.4 300.6H349C351 300.4 351.4 297.6 350.4 294C349.6 288 352 280 352.6 272C353.4 264 349.6 258 350 250C351 238 359 224 362 210Z'
// Tronco no formato da Nure-onna, em três quartos e virado para a esquerda: ombro de cá baixo, cintura fina. O kimono
// veste o corpo direto, sem camadas por baixo. Cada parte é um objeto próprio (BODY, BUST, OPEN, SASH e os componentes
// Torso, Bust, Neckline e Sash), para ajustar à mão.
const BODY = 'M344 117C340 121 336 125 333 131C331 135 331 139 332 143C333 150 334 157 335 164C336 172 338 179 338 186C337.6 190 337 193 336.6 196H388.8C388.4 193 387 190 386 186C386 179 388 172 389 164C390 157 391 150 392 143C393 139 393 135 391 131C386 124 374 119 364 117Z'
const WAIST_SHADE = 'M335 164C336 172 338 179 338 186C337.6 190 337 193 336.6 196H344C341 190 341 184 339 172ZM389 164C388 172 386 179 386 186C386.4 190 388 193 388.8 196H381C383 190 383 184 385 172Z'
const CLAVICLES = 'M336 129C342 131 348 129 353 125M371 125C376 129 382 131 388 129'
// Seios em gota da Nure-onna (centro, lado de fora: −1 o de cá, 1 o de lá): a encosta de cima sai do peito abaixo da
// clavícula e a metade de baixo é cheia e redonda; por dentro os dois se encontram em 362.
const BUST: [Pt, number][] = [[[345, 157], -1], [[379, 157], 1]]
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

// Rajada da isca (index.css, ciclo de 24 s): golas que levantam mostrando o forro, a mão de lá que sobe e segura as duas
// golas no peito (antebraço na manga, de onde a manga pende), riscos de vento e folhas de bordo arrastadas.
// Decote aberto pela rajada: as golas se afastam e mostram mais da encosta de dentro de cada seio, sem chegar à frente
// deles; é o excesso que a mão fecha.
const OPEN_WIDE = 'M346 118C349 130 350 142 349 154C350 170 355 186 357 196H369C371 186 375 170 375 154C375 142 371 130 362 117Z'
const LAPELS_WIDE = 'M346 118C349 130 350 142 349 154C350 170 355 186 357 196M362 117C371 130 375 142 375 154C375 170 371 186 369 196'
const FLAPS: [string, string][] = [
  ['M346 118C349 130 350 142 349 154C343 150 338 140 337 128C339 123 342 120 346 118Z', '347px 136px'],
  ['M362 117C371 130 375 142 375 154C381 148 384 138 383 128C377 122 369 118 362 117Z', '371px 136px'],
]
const CLUTCH_SLEEVE = 'M378 147L414 178C414 186 410 192 404 196C398 204 384 208 376 200C368 190 366 172 370 155Z'
const CLUTCH_HEM = 'M370 155C366 172 368 190 376 200C384 208 398 204 404 196'
const CLUTCH_HAND = 'translate(373 151) rotate(4) translate(-301 -150)'
const STREAKS: [number, number, number][] = [[150, 96, 70], [210, 150, 90], [120, 200, 60], [260, 236, 80], [180, 270, 70], [300, 74, 50], [90, 128, 54]]
const LEAVES: Pt[] = [[170, 132], [230, 210], [140, 250]]
const LEAF = 'M0 -4C2 -2 4 -2 4.6 0C3 1 2 2.6 0 4C-2 2.6 -3 1 -4.6 0C-4 -2 -2 -2 0 -4Z'

function Torso() {
  return (
    <g>
      <path d={BODY} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
      <path d={BODY} fill="url(#nogi-cloth)" />
      <path d={WAIST_SHADE} fill="#5A4E5E" opacity={0.16} />
      <g clipPath="url(#nogi-torso-clip)">
        <path d={MOTIF(MOTIFS[8][0], MOTIFS[8][1])} fill="#6FA8F0" opacity={0.7} />
      </g>
    </g>
  )
}

// Seios cobertos pelo kimono: o tecido segue a forma (sem aro em cima, que se funde ao peito), o volume vem do degradê,
// das dobras de tensão e da prega de baixo, e cada um faz sombra no tronco.
function Bust() {
  return (
    <g>
      {BUST.map(([c, side], k) => (
        <g key={k} className="nogitsune-jiggle" style={{ animationDelay: `${k * 0.08}s` }}>
          <ellipse cx={c[0] + side * 2} cy={c[1] + 21} rx="15" ry="4.5" fill="#5A4E5E" opacity={0.2} />
          <path d={breast(c, side)} fill={KIMONO} />
          <path d={breast(c, side)} fill="url(#nogi-bust-cloth)" />
          <ellipse cx={c[0] - side * 4} cy={c[1] - 6} rx="9" ry="6" fill="url(#nogi-highlight)" opacity={0.6} />
          <path d={pull(c, side)} fill="none" stroke="#5A4E5E" strokeWidth={0.7} strokeLinecap="round" opacity={0.3} />
          <path d={crease(c, side)} fill="none" stroke="#5A4E5E" strokeWidth={0.9} strokeLinecap="round" opacity={0.45} />
        </g>
      ))}
    </g>
  )
}

// Pele à mostra no decote: a encosta de dentro de cada seio com o mesmo volume deles, o vale, as clavículas, a barriga e o
// umbigo; a gola por cima, com o vivo branco.
function Neckline({ wide = false }: { wide?: boolean }) {
  const lapels = wide ? LAPELS_WIDE : LAPELS
  return (
    <g>
      <path d={wide ? OPEN_WIDE : OPEN} fill={WOMAN_SKIN} />
      <g clipPath={`url(#nogi-open${wide ? '-wide' : ''}-clip)`}>
        <rect x="340" y="112" width="40" height="24" fill="url(#nogi-neck)" />
        <path d={CLAVICLES} fill="none" stroke="#A86A5E" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
        {BUST.map(([c, side], k) => (
          <g key={k} className="nogitsune-jiggle" style={{ animationDelay: `${k * 0.08}s` }}>
            <path d={breast(c, side)} fill="url(#nogi-bust)" />
            <path d={crease(c, side)} fill="none" stroke="#A86A5E" strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
          </g>
        ))}
        <rect x="340" y="166" width="40" height="34" fill="url(#nogi-belly)" />
        <path d="M362.4 140C363 148 363 156 362.4 168" fill="none" stroke="#A86A5E" strokeWidth={4} strokeLinecap="round" opacity={0.14} />
        <path d="M362.4 144C362.8 152 362.8 160 362.4 168" fill="none" stroke="#A86A5E" strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
        <ellipse cx="363.4" cy="184" rx="2.4" ry="3" fill="#8A5E62" opacity={0.14} />
        <path d="M363 182.6C362.6 183.6 362.8 184.8 363.4 185.4C364 184.8 364.2 183.6 363.8 182.6Z" fill="#6E4248" opacity={0.5} />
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

function Sash() {
  return (
    <g>
      <path d={KNOT_ENDS} fill="url(#nogi-sash)" stroke="#5E1A10" strokeWidth={0.5} />
      <path d={SASH} fill="url(#nogi-sash)" stroke="#5E1A10" strokeWidth={0.6} />
      <path d={SASH_LINE} fill="none" stroke="#F6C24A" strokeWidth={0.9} opacity={0.8} />
      <path d={KNOT} fill="url(#nogi-sash)" stroke="#5E1A10" strokeWidth={0.6} />
    </g>
  )
}
const FAR_HAND = 'translate(413 233) rotate(-70) translate(-301 -150)'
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
    </g>
  )
}

/**
 * A moça da isca, de frente para o viajante na estrada: segura a lanterna de papel com a chama azul do kitsunebi, a
 * cabeça pende num ciclo de 24 s até o sorriso de canto e a piscadela, e de vez em quando a ponta da cauda escapa da
 * barra; a sombra dela na estrada já é a da raposa. entry 'reveal' (ao sair da isca): ela se assusta, as orelhas e as
 * caudas brotam, a máscara cai e tudo some numa nuvem de onde sai a raposa; 'return' (curada de volta): ela reaparece da
 * nuvem.
 */
function Nogitsune({ entry }: { entry: 'still' | 'reveal' | 'return' }) {
  return (
    <g className={`nogitsune ${entry}`}>
      <defs>
        <linearGradient id="nogi-cloth" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.32} />
        </linearGradient>
        <linearGradient id="nogi-sleeve" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id="nogi-limb" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#A86A5E" stopOpacity={0.3} />
        </linearGradient>
        <radialGradient id="nogi-bust-cloth" cx=".42" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset=".8" stopColor="#5A4E5E" stopOpacity={0.08} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.22} />
        </radialGradient>
        <radialGradient id="nogi-highlight">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="nogi-bust" cy=".2" r=".85">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
          <stop offset=".3" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset=".65" stopColor="#A86A5E" stopOpacity={0} />
          <stop offset="1" stopColor="#A86A5E" stopOpacity={0.32} />
        </radialGradient>
        <linearGradient id="nogi-belly" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A5E62" stopOpacity={0.24} />
          <stop offset=".5" stopColor="#8A5E62" stopOpacity={0} />
          <stop offset="1" stopColor="#8A5E62" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id="nogi-neck" gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="134">
          <stop offset="0" stopColor="#8A5E62" stopOpacity={0.22} />
          <stop offset="1" stopColor="#8A5E62" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="nogi-sash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E86A4E" />
          <stop offset=".5" stopColor={VERMILION} />
          <stop offset="1" stopColor="#7E2216" />
        </linearGradient>
        <radialGradient id="nogi-lantern" cx=".5" cy=".55" r=".6">
          <stop offset="0" stopColor="#E8F6FF" />
          <stop offset=".5" stopColor="#B9DDF6" />
          <stop offset="1" stopColor="#7FA8D0" />
        </radialGradient>
        <radialGradient id="nogi-glow">
          <stop offset="0" stopColor="#8FD0FF" stopOpacity={0.5} />
          <stop offset="1" stopColor="#8FD0FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="nogi-smoke">
          <stop offset="0" stopColor="#F2F8FF" stopOpacity={0.95} />
          <stop offset=".55" stopColor="#9CC4EA" stopOpacity={0.55} />
          <stop offset="1" stopColor="#4A6A9A" stopOpacity={0} />
        </radialGradient>
        <clipPath id="nogi-torso-clip"><path d={BODY} /></clipPath>
        <clipPath id="nogi-open-clip"><path d={OPEN} /></clipPath>
        <clipPath id="nogi-open-wide-clip"><path d={OPEN_WIDE} /></clipPath>
        {/* A coxa só aparece pela fenda: acima dela a saia a cobre; embaixo o recorte desce até o geta. */}
        <clipPath id="nogi-slit-clip"><path d={SLIT} /><rect x="300" y="296" width="80" height="14" /></clipPath>
      </defs>

      <g className="nogitsune-body">
        {/* A sombra na estrada é a da raposa: o corpo dela achatado e espelhado no chão. */}
        <g transform="translate(40 300) scale(1 -.16) translate(0 -300)" fill="#0C0A10" opacity={0.3}>
          <path d={TORSO_PATH} />
          <path d={NECK_PATH} />
          <path d={HEAD} transform={HEAD_OFFSET} />
          <path d={EAR} transform={HEAD_OFFSET} />
          <path d={FRONT_LEG.d} />
          <path d={HIND_LEG.d} />
          <path d={TAIL_SHAPES[0].outline} transform={`translate(${pt(TAIL_ROOT)}) rotate(40)`} />
        </g>

        <g transform="translate(452 296) rotate(64) scale(.42)">
          <g className="nogitsune-peek">
            <path d={TAIL_SHAPES[2].outline} fill={FUR[0]} stroke={EDGE} strokeWidth={1} strokeOpacity={0.4} />
            <path d={TAIL_SHAPES[2].outline} fill="url(#kitsune-tail-tip)" />
          </g>
        </g>
        {entry === 'reveal' && [-30, -10, 10, 30, 50].map((angle, i) => (
          <g key={angle} transform={`translate(404 220) rotate(${angle}) scale(.62)`}>
            <g className="nogitsune-tail" style={{ animationDelay: `${0.5 + i * 0.08}s` }}>
              <path d={TAIL_SHAPES[i % 3].outline} fill={FUR[0]} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.4} />
              <path d={TAIL_SHAPES[i % 3].outline} fill="url(#kitsune-tail-tip)" />
            </g>
          </g>
        ))}

        <g className="nogitsune-hair"><Locks frames={BACK_LOCKS} /></g>

        <g className="nogitsune-far">
          <g className="nogitsune-hip-hand"><g transform={FAR_HAND}><Hand skin={WOMAN_SKIN} /></g></g>
          <path d={SLEEVE_BACK} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
          <path d={SLEEVE_BACK} fill="url(#nogi-sleeve)" />
          <path d="M409 236C400 236 392 230 389 218" fill="none" stroke={VERMILION} strokeWidth={2.4} />
        </g>

        <path d={SKIRT} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
        <path d={SKIRT} fill="url(#nogi-cloth)" />
        <path d={SKIRT_FOLDS} fill="none" stroke="#5A4E5E" strokeWidth={0.8} opacity={0.3} />
        <path d="M298 298H474" stroke={VERMILION} strokeWidth={3.2} />
        <path d={SLIT} fill="#7A2A20" />
        <path d={SLIT} fill="#000000" opacity={0.25} />
        <g clipPath="url(#nogi-slit-clip)">
          <path d={LEG} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
          <path d={LEG} fill="url(#nogi-limb)" />
          <path d="M334 254Q340 257 348 254M339 290Q343 292.6 348 291M352 222Q350 232 348 240" fill="none" stroke="#B08A80" strokeWidth={0.6} opacity={0.6} />
        </g>
        <path d="M316 301H352V303.8H316Z M320 303.8H325V306H320Z M342 303.8H347V306H342Z" fill="#8A6A48" stroke="#4A3826" strokeWidth={0.4} />
        <path d="M324 298.6Q330 294.6 336 297.4" fill="none" stroke={VERMILION} strokeWidth={1.4} strokeLinecap="round" />
        <path d={FLAP} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
        <path d={FLAP} fill="url(#nogi-cloth)" />
        <path d={SLIT_EDGE} fill="none" stroke={VERMILION} strokeWidth={3} />
        <path d={SLIT_BACK} fill="none" stroke={VERMILION} strokeWidth={2} opacity={0.8} />
        <g fill="#6FA8F0" opacity={0.7}>
          {MOTIFS.slice(0, 6).map(([x, y]) => <path key={x} d={MOTIF(x, y)} />)}
        </g>

        {WISPS.map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y}) scale(.3)`}>
            <g className="kitsune-flame" style={{ animationDelay: `${-i * 1.1}s` }}>
              <circle cy="2" r="30" fill="url(#kitsune-flame-glow)" />
              {FLAME_STILL.map((d, j) => <path key={j} d={d} fill={`url(#kitsune-flame-${j})`} transform={FLAME_LAYERS[j].fit} />)}
            </g>
          </g>
        ))}

        <path d={WOMAN_NECK} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.5} />
        <path d="M344 112C350 116 358 117 364 112L364 124H343Z" fill="#8A5E62" opacity={0.2} />
        <Torso />
        <Bust />
        <Neckline />
        <g className="nogitsune-open-wide"><Neckline wide /></g>
        <Sash />
        <g className="nogitsune-clutch">
          {/* Sombra do antebraço no peito, para a manga branca se destacar do kimono. */}
          <path d={CLUTCH_SLEEVE} transform="translate(-3 4)" fill="#2E2638" opacity={0.28} />
          <path d={CLUTCH_SLEEVE} fill="#DCE0EA" stroke="#6E6478" strokeWidth={1} />
          <path d={CLUTCH_SLEEVE} fill="url(#nogi-sleeve)" />
          <path d="M380 152L410 180M386 166C384 180 386 192 392 200M398 176C396 186 398 194 402 198" fill="none" stroke="#5A4E5E" strokeWidth={0.8} opacity={0.45} />
          <path d={CLUTCH_HEM} fill="none" stroke={VERMILION} strokeWidth={2.4} />
          <g transform={CLUTCH_HAND}><Hand skin={WOMAN_SKIN} /></g>
          <path d="M378 147L370 155" stroke={VERMILION} strokeWidth={2.2} strokeLinecap="round" />
        </g>

        <g className="nogitsune-head">
          <g transform={HEAD_FIT}>
            <g className="nogitsune-hair"><Locks frames={FAR_LOCKS} /></g>
            {entry === 'reveal' && (
              <g className="nogitsune-ears">
                <path d={FAR_EAR_W} fill="#DCD6E2" stroke={EDGE} strokeWidth={0.6} />
                <path d={NEAR_EAR} fill={HAIR} stroke={EDGE} strokeWidth={0.6} />
                <path d={NEAR_EAR_INNER} fill="url(#kitsune-ear)" />
              </g>
            )}
            <Face shape={FACES[5]} palette={WOMAN_FACE} expression="calm" id="nogi-face" />
            <g className="face-smirk"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="smirk" id="nogi-smirk" /></g>
            <g className="face-wink"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="wink" id="nogi-wink" /></g>
            <g className="nogitsune-gust-gasp"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="gasp" id="nogi-gust-gasp" /></g>
            <g className="nogitsune-gust-shy"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="shy" id="nogi-gust-shy" /></g>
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

        <g className="nogitsune-arm">
          <path d="M250 147L212 110" stroke="#6A4A2F" strokeWidth={2.2} strokeLinecap="round" />
          <g transform="translate(212 110)">
            <g className="nogitsune-lantern-gust"><g className="nogitsune-lantern">
              <circle cy="26" r="34" fill="url(#nogi-glow)" />
              <path d="M0 0V8" stroke="#2A2018" strokeWidth={0.8} />
              <rect x="-7" y="8" width="14" height="3.4" rx="1" fill="#1E1614" />
              <path d="M-7 11.4C-13 16 -13 34 -7 38.6H7C13 34 13 16 7 11.4Z" fill="url(#nogi-lantern)" stroke="#7FA8D0" strokeWidth={0.5} />
              <path d="M-10.4 16H10.4M-11.6 21H11.6M-11.8 26H11.8M-11.6 31H11.6M-10.4 36H10.4" stroke="#8FB4D8" strokeWidth={0.4} opacity={0.8} />
              <path d={tongue(0, 30, 2.6, 9, 0)} fill="#4A90DD" opacity={0.75} />
              <text y="27.6" fontSize="7" textAnchor="middle" fill={VERMILION} fontFamily="serif">稲荷</text>
              <rect x="-7" y="38.6" width="14" height="3.4" rx="1" fill="#1E1614" />
              <path d="M0 42V47" stroke={VERMILION} strokeWidth={0.8} />
              <path d="M-1.6 47H1.6L1 54H-1Z" fill={VERMILION} />
            </g></g>
          </g>
          <path d={HAND} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
          <path d="M246 140.4L252 141.4M246.4 143.4L252 143.8M247 146.2L252.6 146" fill="none" stroke="#B08A80" strokeWidth={0.5} opacity={0.6} />
          <g className="nogitsune-sleeve">
            <path d={SLEEVE} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
            <path d={SLEEVE} fill="url(#nogi-sleeve)" />
            <path d={SLEEVE_FOLDS} fill="none" stroke="#5A4E5E" strokeWidth={0.7} opacity={0.3} />
            <g fill="#6FA8F0" opacity={0.7}>
              {MOTIFS.slice(6, 8).map(([x, y]) => <path key={x} d={MOTIF(x, y)} />)}
            </g>
            <path d="M261 200C264 216 270 222 278 224C292 225 306 214 318 200" fill="none" stroke={VERMILION} strokeWidth={2.6} />
          </g>
          <path d="M266 137L262 157" stroke={VERMILION} strokeWidth={2.2} strokeLinecap="round" />
        </g>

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
        <circle key={i} className="nogitsune-puff" cx={x} cy={y} r={26 + (i % 3) * 6} fill="url(#nogi-smoke)" style={{ '--i': i } as CSSProperties} />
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
export function Kitsune({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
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
    <svg className={`kitsune ${lure ? 'lure' : ''} ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={lure ? `Moça com uma lanterna na estrada de Inari, com ${hp} de ${max} pontos de vida` : `Kitsune com ${hp} de ${max} pontos de vida`}>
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

      <InariRoad s={s} event={event} />
      {(lure || reveal) && <Nogitsune entry={reveal ? 'reveal' : hide ? 'return' : 'still'} />}

      {(!lure || hide) && <g className={reveal ? 'kitsune-arrive' : hide ? 'kitsune-leave' : undefined}>
        <ellipse cx="418" cy="300" rx="130" ry="6" fill="#161313" opacity={0.3} filter="url(#kitsune-soft-shadow)" />
        <g className="kitsune-fallen-mask" transform="translate(262 303) rotate(-14) scale(.9 .5)"><Mask /></g>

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
                  <g transform={earTilt(FAR_EAR_PIVOT)}>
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

                  <g transform={earTilt(EAR_PIVOT)}>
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

          <g className="kitsune-breath">
            {BREATH.map(([x, k], i) => (
              <g key={x} transform={`translate(${x} 144) rotate(-90) scale(${k})`}>
                <g className="kitsune-breath-flame" style={{ animationDelay: `${i * 0.07}s` }}>
                  <circle cy="2" r="26" fill="url(#kitsune-flame-glow)" />
                  {FLAME_STILL.map((d, j) => <path key={j} d={d} fill={`url(#kitsune-flame-${j})`} transform={FLAME_LAYERS[j].fit} />)}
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
              <circle className="kitsune-glow" cy="2" r="30" fill="url(#kitsune-flame-glow)" style={{ animationDelay: `${-i * 0.3}s` }} />
              {FLAME_LAYERS.map(({ values, fit, pace }, k) => (
                <path key={k} d={FLAME_STILL[k]} fill={`url(#kitsune-flame-${k})`} transform={fit}>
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
        {/* Derrotada, a alma dela sobe num kitsunebi e volta ao santuário de Inari, no alto do morro. */}
        {s === 4 && (
          <g transform="translate(300 250) scale(.6)">
            <g className="kitsune-soul">
              <circle cy="2" r="30" fill="url(#kitsune-flame-glow)" />
              {FLAME_STILL.map((d, j) => <path key={j} d={d} fill={`url(#kitsune-flame-${j})`} transform={FLAME_LAYERS[j].fit} />)}
            </g>
          </g>
        )}
      </g>}
    </svg>
  )
}
