import { curveOf, pathOf, pt, type Pt, type Shape } from '../../battle/art'

/*
 * Pelagem, silhuetas e luz da raposa. A lua fica no alto à direita (scenes/inari/layout.ts), então o alto do dorso, a
 * nuca e o lado direito de cada volume recebem o luar frio; os kitsunebi acendem de azul o peito, o focinho e a barriga.
 */

export const FUR = ['#F6F1E8', '#EEE8DD', '#E0D9CD', '#CAC3B7', '#B4ABA2']
// Lado de lá (patas e orelha distantes) e parte de baixo, na sombra do próprio corpo.
export const SHADE = ['#D2C9BC', '#CAC1B4', '#BCB3A7', '#A69F94', '#89837B']
export const MOONLIGHT = '#F4F8FF'
// Sombra do pelo branco de noite: fria e arroxeada em cima, mais quente no fundo das mechas.
export const DUSK = '#5B5878'
export const UNDERCOAT = '#8C7F78'
export const FOXFIRE = '#5AA6F2'
// Contorno discreto: quase some no tema escuro, mas segura a silhueta branca sobre o cartão branco do tema claro.
export const EDGE = '#8A7D70'
export const BLOOD = '#7E1F19'
export const MARK = '#B8432A'
export const INK = '#2A1E1A'

// Quanto a raposa ainda acende em volta de si, por faixa: some junto com os kitsunebi.
export const GLOW = [1, 0.75, 0.5, 0.25, 0]

// Pontos de vida já perdidos, em doze avos: os ferimentos abrem um a um por eles, e não só na troca de faixa.
export const damageOf = (hp: number, max: number) => (max > 0 ? Math.round((1 - hp / max) * 12) : 12)

// Língua de fogo em gota: base redonda de raio r centrada em (x, y) e ponta h acima, desviada lean para o lado.
export const tongue = (x: number, y: number, r: number, h: number, lean: number) => {
  const tip: Pt = [x + lean, y - h]
  return `M${pt(tip)}C${pt([x + lean * 0.4 + r * 0.3, y - h * 0.5])} ${pt([x + r, y - r * 1.3])} ${pt([x + r, y])}` +
    `C${pt([x + r, y + r * 1.3])} ${pt([x - r, y + r * 1.3])} ${pt([x - r, y])}` +
    `C${pt([x - r, y - r * 1.3])} ${pt([x + lean * 0.4 - r * 0.3, y - h * 0.5])} ${pt(tip)}Z`
}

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
export const torso = (k: number) => curveOf(TORSO, k)
export const neck = (k: number) => curveOf(NECK, k)
export const TORSO_PATH = pathOf(TORSO)
export const NECK_PATH = pathOf(NECK)

// A cabeça é desenhada no lugar da silhueta e deslocada para baixo e para trás, rente ao pescoço curto.
export const HEAD_OFFSET = 'translate(8 14)'
export const HEAD = 'M224 128 C226 124 231 122 238 121 C247 119 255 115 262 110 C269 104 278 101 287 102 C296 103 303 109 305 118 C307 129 301 140 290 147 C280 152 266 152 255 149 C246 147 238 144 232 142 C227 141 223 138 222 134 C221 131 222 129 224 128Z'
export const EAR = 'M275 105 C277.5 89 284 71 292 58 C298 72 302.5 91 302 112 C294 108 284 105 275 105Z'
export const TAIL_ROOT: Pt = [502, 170]
export const TAILS = [9, 7, 5, 3, 1]

export type LegPart = { d: string; origin: Pt }

// Pata da frente: antebraço fino e reto, punho com a almofada do carpo saliente atrás, metacarpo inclinado para a
// frente e pé compacto.
export const FRONT_LEG: LegPart = {
  d: 'M322 210 C318 226 319 244 322 258 C323 264 324 269 324 273 C324 279 322 284 319 288 C317 290.5 314 291.5 312.5 293.5 C310.5 296 311 300 313.5 300.5 L328 300.5 C331 300.5 331.5 297.5 330.5 295 C329.5 292 329 288 329.5 285 C330 281 333 279 334 276.5 C334.5 273.5 332.5 271 331.5 268.5 C330.5 260 331.5 250 336 244 C340 238 346 234 349 226 C352 216 348 206 340 202Z',
  origin: [332, 212],
}
// Pata de trás: coxa e perna largas em cima, joelho à frente, jarrete (calcanhar) em ponta para trás e metatarso
// longo e fino descendo até o pé.
export const HIND_LEG: LegPart = {
  d: 'M478 204 C474 216 474 228 479 237 C482 242 487 245 492 249 C498 254 503 259 505 265 C505.5 273 504 282 502 288 C500 290.5 496.5 291.5 494.5 293.5 C492.5 296 493 300 495.5 300.5 L510 300.5 C513 300.5 513.5 297.5 512.5 295 C511.5 289 512 278 513 270 C513.5 266 515 263 516.5 259 C518 252 519 242 521 232 C524 220 525 206 520 196 C514 188 500 188 490 192Z',
  origin: [496, 214],
}
