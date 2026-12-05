import type { CSSProperties } from 'react'
import { add, at, frame, noise, num, polar, pt, type Pt } from './art'
import { stageOf, type DragonEvent } from './Dragon'
import { Face, FACES, type Expression, type FacePalette } from './Face'

const TAILS = [9, 7, 5, 3, 1]
const FLAMES = [4, 3, 2, 1, 0]
const FLAME_SPOTS: Pt[] = [[176, 62], [606, 118], [212, 232], [138, 166]]
// Movimento parado (caudas, cabeça, leque): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [2.4, 2.8, 3.4, 4.2, 4.2]
const HEAD_TILT = [0, 0, -3, -9, -9]
// Expressão por faixa fora da isca: desdém, desdém, raiva, raiva e olhos fechados.
const MOOD: Expression[] = ['smirk', 'smirk', 'fierce', 'fierce', 'closed']
const TAMAMO_PALETTE: FacePalette = { skin: '#FBEDE4', lid: '#C0405A', iris: ['#C08A6A', '#5A3020'], lips: '#C8243A', blush: '#F07F92', brow: '#3A2626' }
const FOX_IRIS: [string, string] = ['#F6D27A', '#C0801C']
// O disfarce perde a cor a cada faixa; a aura dourada dá lugar à sombra da raposa.
const SATURATION = [1, 0.9, 0.78, 0.62, 0.62]
const AURA = [0.55, 0.42, 0.26, 0.12, 0]
const MALICE = [0, 0, 0.22, 0.4, 0]
const SHADOW = [0, 0, 0.1, 0.2, 0]
const SKIN = ['#FCEEE6', '#F6E8DF', '#EEDFD4', '#E5D6C8', '#E5D6C8']
const HAIR = '#141117'
const EDGE = '#5E4A52'
const GOLD = '#D9AE4E'
const FUR = '#D9952F'
// Jūnihitoe em kasane de ouro, oliva, lavanda e carmim, de fora para dentro: as bordas das camadas aparecem em faixas na gola, nas mangas e
// na barra.
const KASANE = ['#D4A53A', '#6B7A2E', '#E9E2F2', '#C7B8DE', '#8E1B2A', '#F5EFE3']
const UCHIKI = '#A797C6'
const KARAGINU = '#9C1C2C'
const SKY = [1, 0.6, 0.25, 0, 0]

/**
 * Cauda de raposa: espinha curva (raiz na origem, ponta para cima arqueando para trás) com meia largura por ponto,
 * estreita na raiz e cheia até perto da ponta, que fecha arredondada como um pincel. O contorno é feito de lóbulos
 * inclinados para a ponta; por dentro, fios curtos que convergem para ela.
 */
function makeTail(length: number, bend: number, width: number, seed: number) {
  const spine: Pt[] = [[0, 0], [-6, -length * 0.35], [bend * 0.25, -length * 0.7], [bend, -length]]
  const half = (t: number) => (t >= 1 ? 0 : width * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.5) + 4 * (1 - t))
  const p = (t: number, s: number): Pt => {
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    return [x + nx * half(t) * s, y + ny * half(t) * s]
  }
  const count = 12
  const d = 1 / count
  // Cada mecha é um lóbulo com o bojo puxado para a ponta, como o pelo nas pinturas japonesas.
  const bulge = (k: number, side: number) => pt(p((k + 0.8) * d, side * (1.14 + noise(seed + k * 2 + side) * 0.12)))
  const left = Array.from({ length: count }, (_, k) => `Q${bulge(k, -1)} ${pt(p((k + 1) * d, -0.96))}`).join('')
  const right = Array.from({ length: count }, (_, k) => count - 1 - k).map((k) => `Q${bulge(k, 1)} ${pt(p(k * d, 0.96))}`).join('')
  const strands = (lanes: number[], offset: number) => [0.06, 0.22, 0.38, 0.54, 0.7].flatMap((from, row) =>
    lanes.map((s, i) => {
      const a = from + noise(seed + offset + row * 10 + i) * 0.1
      const b = Math.min(1.02, a + 0.15)
      return `M${pt(p(a, s))}Q${pt(p((a + b) / 2, s * 0.92))} ${pt(p(b, s * 0.75))}`
    })).join('')
  return {
    outline: `M${pt(p(0, -0.96))}${left}${right}Z`,
    light: strands([-0.7, -0.4, -0.1, 0.2, 0.5], 100),
    dark: strands([-0.55, -0.25, 0.05, 0.35, 0.65], 200),
  }
}
// Três formatos (comprimento, arco, largura) alternados, para as caudas não parecerem cópias em leque.
const TAIL_SHAPES = [makeTail(140, 30, 27, 11), makeTail(130, 12, 25, 37), makeTail(148, 40, 28, 59)]
const TAIL_ROOT: Pt = [406, 218]

// Hiōgi (leque de cipreste) aberto em 90° a partir da mão, com o contorno passando pela ponta de cada vareta.
const FAN_PIVOT: Pt = [288, 152]
const FAN_CORNER = add(FAN_PIVOT, polar(46, -165))
const FAN_TIPS = Array.from({ length: 25 }, (_, k) => add(FAN_PIVOT, polar(46, -165 + k * 3.75)))
const FAN = `M${pt(add(FAN_PIVOT, polar(6, -165)))}L${FAN_TIPS.map(pt).join('L')}L${pt(add(FAN_PIVOT, polar(6, -75)))}Z`
const FAN_RIBS = FAN_TIPS.filter((_, k) => k % 2 === 0).map((tip) => `M${pt(FAN_PIVOT)}L${pt(tip)}`).join('')
// Fechado, as varetas viram um feixe que alarga até a ponta, de onde passam a pender os cordões.
const SHUT_TIP = add(FAN_PIVOT, polar(46, -124))
const FAN_SHUT = `M${pt(add(FAN_PIVOT, polar(1.6, -30)))}L${pt(add(FAN_PIVOT, polar(46, -116)))}L${pt(SHUT_TIP)}L${pt(add(FAN_PIVOT, polar(1.6, 150)))}Z`
const FAN_SHUT_RIBS = [-121.4, -118.6].map((a) => `M${pt(FAN_PIVOT)}L${pt(add(FAN_PIVOT, polar(46, a)))}`).join('')
const SHUT_SHIFT = `translate(${num(SHUT_TIP[0] - FAN_CORNER[0])} ${num(SHUT_TIP[1] - FAN_CORNER[1])})`
// Nuvens pintadas (suyari-gasumi) atravessando o leque, recortadas pelo contorno dele.
const FAN_CLOUDS = [26, 36].map((r) => `M${pt(add(FAN_PIVOT, polar(r, -160)))}A${r} ${r} 0 0 1 ${pt(add(FAN_PIVOT, polar(r, -80)))}`).join('')
// Cordões de seda que pendem do canto do leque, nas cores do kasane.
const CORDS = KASANE.map((_, k) => {
  const [x, y] = FAN_CORNER
  return `M${pt(FAN_CORNER)}C${num(x - 3 + k)} ${num(y + 30)} ${num(x + 4 + k * 1.6)} ${num(y + 60)} ${num(x - 2 + k * 2.2)} ${num(y + 82 + k * 3)}`
})

// Karahana (flor de oito pétalas), o motivo dourado do brocado vermelho.
const KARAHANA = Array.from({ length: 8 }, (_, k) => `M0 0Q${pt(polar(4, k * 45 - 22))} ${pt(polar(7, k * 45))}Q${pt(polar(4, k * 45 + 22))} 0 0Z`).join('')
const KARAHANA_SPOTS: Pt[] = [[384, 150], [398, 182], [374, 198], [318, 168], [340, 198], [312, 226], [350, 234], [332, 146]]
// Folhinhas estampadas no kimono lavanda.
const LEAF = 'M0 0Q3 -4 7 -2Q4 2 0 0Z'
const LEAF_SPOTS: Pt[] = [[318, 228], [342, 246], [370, 232], [396, 248], [332, 272], [360, 266], [388, 282], [410, 226], [312, 288], [406, 266]]
/**
 * Higanbana (lírio-aranha vermelho): seis pétalas finas recurvadas e estames longos que passam delas, curvados para
 * o mesmo lado.
 */
const spiderLily = (r: number) => ({
  petals: Array.from({ length: 6 }, (_, k) => {
    const a = k * 60 + 10
    return `M0 0Q${pt(polar(r * 0.55, a - 16))} ${pt(polar(r, a))}Q${pt(polar(r * 0.8, a + 30))} ${pt(polar(r * 0.7, a + 20))}Q${pt(polar(r * 0.5, a + 12))} 0 0Z`
  }).join(''),
  stamens: Array.from({ length: 6 }, (_, k) => `M0 0Q${pt(polar(r * 1.1, k * 60 + 22))} ${pt(polar(r * 1.65, k * 60 + 40))}`).join(''),
})
const LILY = spiderLily(9)
/**
 * Hagoromo: a faixa de seda que flutua em volta dela, passando por cima da cabeça. A largura segue o cosseno ao longo
 * do caminho, então a fita parece torcer e mostrar o lado estreito; nas pontas ela afina.
 */
const RIBBON_PATH: Pt[][] = [
  [[404, 140], [440, 110], [474, 62], [446, 34]],
  [[446, 34], [416, 8], [334, 18], [282, 38]],
  [[282, 38], [232, 58], [208, 98], [224, 128]],
  [[224, 128], [236, 150], [220, 176], [192, 188]],
]
const RIBBON = (() => {
  const steps = 30
  const band = (side: number) => RIBBON_PATH.flatMap((c, k) => Array.from({ length: steps }, (_, i) => {
    const t = i / steps
    const u = (k + t) / RIBBON_PATH.length
    const [x, y] = at(c, t)
    const { nx, ny } = frame(c, t)
    const w = (1.2 + 5.5 * Math.abs(Math.cos(u * Math.PI * 3))) * Math.pow(Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, u))), 0.35)
    return pt([x + nx * w * side, y + ny * w * side])
  }))
  return `M${band(1).join('L')}L${band(-1).reverse().join('L')}Z`
})()
// Céu noturno: lua crescente e estrelas de quatro pontas que somem com o disfarce.
const MOON = 'M0 -12A12 12 0 1 0 0 12A9 9 0 1 1 0 -12Z'
const STAR = 'M0 -5Q.6 -.6 5 0Q.6 .6 0 5Q-.6 .6 -5 0Q-.6 -.6 0 -5Z'
const STARS: Pt[] = [[82, 92], [152, 24], [252, 16], [528, 28], [602, 58], [644, 184], [96, 236], [480, 14]]
// Seigaiha (ondas) na barra branca do mo.
const WAVES = [[452, 288], [478, 292], [504, 295], [530, 297], [466, 278], [492, 284], [440, 278]]
  .map(([x, y]) => `M${x - 7} ${y}a7 7 0 0 1 14 0m-3 0a4 4 0 0 0 -8 0`).join('')

// Rosto oval em três quartos: a maçã de lá marca o contorno na altura dos olhos, as duas linhas do maxilar descem
// em curva e se encontram num queixo pequeno e arredondado, sob a boca.
export const FACE = 'M353 60C363 60 370 67 370.6 77C371.2 84 370 89 367.4 93C363.6 98.6 356.4 103 350.4 104.6C348.6 105.1 347 105 346 104.2C344.4 103 343 100.6 342 97.6C341 94.6 339.8 91.6 339 89C338.6 87.4 338 85.8 337.6 84C337 79 338 72 340.8 67C343.6 62.4 348 60 353 60Z'
// Desce até o fundo do decote em V da gola, que a cobre dos lados.
export const NECK = 'M347 98C348.4 108 347.8 114 344 120L352 134L364 120C359 114 358 108 360.6 96Z'
// Cabelo repartido ao meio, com a testa à mostra.
export const CAP = 'M335 80C334 63 343 50 356 49C370 48 381 58 382 74C383 88 380 100 376 110L372 92C371 80 368 70 360 64.6L353.4 62C349 63 344.6 66.4 341.6 72C339.4 75.6 337 78 335 80Z'
// Cortinas que emolduram o rosto dos dois lados, ondulam de leve e se abrem em pontas finas sobre o ombro.
const SIDE_LOCK = 'M371 68C375 82 373 98 368 110C365 120 364.6 130 367 140C364.6 137.6 363 135 362.4 132C362 136 362.6 140 364 144C360.6 140.6 359 136 359 130C359 120 361 112 364 104C367 95 368 84 366 72Z'
const FAR_LOCK = 'M343 62C336.6 70 333.6 82 333.8 96C334 106 334.6 116 332.4 126C331 132 328.6 137 326 141C330 139.6 333 136.6 335 133C334.8 137 333.4 141 331.6 144C335.6 141 338.4 136 339.4 130C339.8 120 338.8 108 338.8 98C338.8 86 340 74 345 64Z'
// Mechas da frente: descem por trás do rosto e caem sobre o ombro de cá, por fora do colo, em duas pontas desiguais.
const FRONT_LOCKS = 'M368 100C374 114 382 124 388 138C392 150 392 166 390 182C389 192 386 200 382 208C384 198 385 190 384 180C383.6 168 382 156 378 146C374 136 368 126 364 114Z M372 104C380 118 390 128 395 142C398 154 398 168 396 182C395 172 393 162 390 152C386 140 378 126 372 116Z'
const FRONT_SHEEN = 'M370 110C377 122 383 134 386 148C388 162 387 176 385 192M376 114C384 126 390 138 393 152'
// Fios soltos que escapam das mechas e da cortina de lá.
const STRAYS = 'M384 180C386 192 388 200 392 206M336 130C334 136 330 142 324 146M364 132C362.6 138 363 144 366 150'
// Taregami: o cabelo desce solto pelas costas até o chão.
const BACK_HAIR = 'M352 50C370 46 386 56 390 74C394 94 396 120 402 152C408 186 414 220 424 254C430 274 438 290 446 300H414C408 278 400 252 392 224C386 198 380 168 376 140C372 124 368 114 362 108Z'
const HAIR_SHEEN = 'M384 80C388 110 392 140 398 170C404 200 412 232 422 262M378 96C380 124 386 156 392 186C398 214 404 244 414 276M390 120C396 150 402 182 410 214'
const NEAR_EAR = 'M360 56C362 44 366 32 372 22C378 34 382 46 382 60C375 57 367 56 360 56Z'
const NEAR_EAR_INNER = 'M364.5 55C366.5 46 369 37 372 30C375 38 377.6 47 378 55.6C373.6 54.8 369 54.6 364.5 55Z'
const FAR_EAR = 'M344 58C345 45 348 34 353 24C358 35 361 46 361 58Z'
const ROBE = 'M342 118C330 121 319 128 313 140C306 168 300 206 293 244C289 266 283 286 276 300H432C426 276 420 248 415 218C410 186 404 156 398 136C392 125 380 119 366 118L352 134Z'
const KARAGINU_BODY = 'M342 118C330 121 319 128 313 140C309 160 306 182 304 204C330 212 380 214 413 206C409 180 404 154 398 136C392 125 380 119 366 118L352 134Z'
const MO = 'M396 196C420 214 452 238 492 260C524 278 552 290 578 298L580 301H410L404 250Z'
const HAKAMA = 'M282 288C300 284 340 284 372 286L436 288C448 292 452 297 450 301H264C264 295 272 290 282 288Z'
const FAR_SLEEVE = 'M392 132C406 140 414 160 418 184C422 208 426 228 430 246C422 254 404 256 390 252C386 230 384 200 386 170Z'
const SLEEVE = 'M336 126C322 130 310 137 302 146C298 152 296 160 296 170C294 196 294 222 298 246C320 256 348 256 370 246C374 218 372 182 364 154C358 138 348 129 336 126Z'
const SLEEVE_TORN = 'M336 126C322 130 310 137 302 146C298 152 296 160 296 170C294 196 294 222 298 246L310 238L317 252L329 243L341 255C352 253 362 250 370 246C374 218 372 182 364 154C358 138 348 129 336 126Z'
const SLEEVE_MOUTH = 'M302 146C298 152 296 160 296 170C294 196 294 222 298 246'
// Mão fechada no cabo do leque: dorso, quatro dedos dobrados em volta das varetas e o polegar por cima, ao longo delas.
const HAND = 'M300.8 144.2C297 143.4 293.4 144.4 290.6 146.2C288.4 145.6 285.6 145.8 284.2 147.4C283.2 148.8 284 150.4 285.6 150.8C283.6 151.4 283.2 153.6 284.8 154.4C283.4 155.2 283.8 157.4 285.6 157.8C285 158.8 285.8 160.4 287.6 160.2C291.4 160 296 158.6 300.2 157Z'
const HAND_LINES = 'M291 150.8Q288.4 150.6 285.6 150.8M291.2 154.2Q288.4 154 284.8 154.4M291.4 157.4Q289 157.4 285.6 157.8M290.6 146.4Q289.6 153 291.8 159.6'
const THUMB = 'M300.8 144.4C296.4 142.6 290.6 140.8 285.4 140.6C283 140.6 282.6 142.8 284.2 143.8C287.2 145.2 289.8 146.6 291.6 148.4'
// Isca: com a vida quase cheia ela se mostra humana para atrair as vítimas, sem orelhas, caudas nem chamas, com o
// kimono caído dos ombros. No primeiro golpe que a tira dessa faixa, ela se cobre.
export const LURE = 0.875
// A pele desce 14 abaixo da borda do kimono, escondida pela gola, para aparecer quando ela escorrega.
const DECOLLETE = 'M345 112C340 118 328 121 320 125C314 129 312.6 135 312.6 142L314 164C330 168 346 171 364 169C378 167 390 163 400 160L400 146C401.4 134 396 123 386 120C376 117 366 115 362 110Z'
const SHOULDERS = 'M345 112C340 118 328 121 320 125C314 129 312.6 135 312.6 142L314 150M362 110C366 115 376 117 386 120C396 123 401.4 134 400 146'
const NECKLINE = 'M313 150C330 154 346 157 364 155C378 153 390 149 401 146'
// Tudo abaixo da borda do decote: a gola girando não sobe sobre a pele do outro lado.
const BELOW_NECKLINE = `M290 144L${NECKLINE.slice(1)}L420 140V210H290Z`
// O kimono caído desce até o meio do braço: as mangas continuam vestidas e começam na mesma borda do decote, que
// atravessa o braço. A mão do leque desce junto e sai da boca da manga, abaixo do colo.
const LURE_DROP = 28
// Passa das bordas da manga, que recorta as pontas das faixas.
const SLEEVE_TOP = 'M306 148.6C316 150.6 328 153.6 340 156.4C348 158.2 356 159.6 364 160.6'
const SLEEVE_LURE = 'M313 150C322 152 331 154.4 340 156.4C352 164 362 176 367 192C372 210 374 228 370 246C348 256 320 256 298 246C294 230 294 214 296 198C296 188 298 180 301 174C303 166 307 156 313 150Z'
const FAR_SLEEVE_TOP = 'M388 150C393 148.6 398 147.4 404 146'
// Mão esquerda puxando a gola: o antebraço sobe vestido na manga e a mão, a mesma do leque girada, pinça a borda.
export const LEFT_HAND = 'translate(91 2) rotate(10 291 152)'
export const LEFT_CUFF = 'M394.6 147.6C402 160 408 174 414 190C410 198 404 204 398 208C395 192 392 178 389.4 163Z'
export const LEFT_CUFF_MOUTH = 'M394.6 147.6L389.4 163'
// Na sexta puxada ela se esconde atrás do leque: o antebraço sai da manga e sobe até o rosto.
const FOREARM_RAISED = 'M296 186L317.6 127.6Q322.7 126 327.8 131.8L310 192Z'
const FAR_SLEEVE_LURE = 'M388 150C393 148.6 398 147.4 404 146C410 154 414 168 418 184C422 208 426 228 430 246C422 254 404 256 390 252C386 230 384 200 386 172C386 164 387 156 388 150Z'
// Silhueta da raposa projetada atrás dela quando o disfarce começa a cair.
const FOX_SHADOW = 'M200 128C222 120 248 112 270 104C284 98 296 92 304 86L318 22L338 78C342 77 346 77 350 78L366 26L376 90C392 104 400 126 402 150C404 168 404 182 404 196C380 190 356 182 334 174C314 166 296 158 280 152C262 146 246 142 232 140C218 138 206 136 200 132Z'
const FOX_EYE = 'M292 106Q300 100 311 103Q301 108 292 106Z'
const FLAME = 'M0 -30C3 -18 9 -10 9 0C9 7 4.5 11 0 11C-4.5 11 -9 7 -9 0C-9 -10 -3 -18 0 -30Z'
const SPARKS: Pt[] = [[-28, -20], [-36, 4], [-14, 28], [16, -30], [30, 12], [4, -38]]
// Sesshō-seki, a pedra da morte em que ela se transforma, partida ao meio.
const STONE_LEFT = 'M316 300C310 286 312 268 322 256C326 242 334 232 346 226C354 216 366 210 378 210L384 214L380 232L388 248L382 264L390 282L384 300Z'
const STONE_RIGHT = 'M391 300L397 282L389 264L395 248L387 232L391 214L394 208C408 206 420 212 430 220C444 224 456 236 462 252C470 266 474 284 470 300Z'
const ROPE: Pt[] = [[320, 252], [352, 238], [424, 238], [466, 256]]
const ROPE_TWISTS = Array.from({ length: 15 }, (_, k) => {
  const [x, y] = at(ROPE, (k + 0.5) / 15)
  return `M${num(x - 2)} ${num(y - 3.4)}L${num(x + 2)} ${num(y + 3.4)}`
}).join('')
const SHIDE = [0.3, 0.55, 0.8].map((t) => at(ROPE, t))
// Roupas caídas em volta da pedra.
const PILE = 'M256 300C260 292 274 286 294 282C312 276 332 274 350 276L470 276C496 280 520 288 548 294L560 300Z'

// Bordas das camadas do kasane: a mesma linha repetida, deslocada (dx, dy) a cada camada para dentro da peça.
function Kasane({ d, dx, dy }: { d: string; dx: number; dy: number }) {
  return (
    <g fill="none" strokeWidth={2.6} strokeLinecap="round">
      {KASANE.map((c, k) => <path key={c} d={d} stroke={c} transform={`translate(${num(dx * k)} ${num(dy * k)})`} />)}
    </g>
  )
}

// Mão fechada; sem contorno no punho, que emenda no braço ou some na manga, e o polegar emenda no dorso.
export function Hand({ skin }: { skin: string }) {
  return (
    <g>
      <path d={HAND} fill={skin} />
      <path d={HAND.slice(0, -1)} fill="none" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.5} />
      <path d={HAND_LINES} fill="none" stroke="#B89488" strokeWidth={0.45} strokeLinecap="round" opacity={0.8} />
      <path d={THUMB} fill={skin} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.5} />
      <ellipse cx="284.8" cy="142.4" rx="1.3" ry="0.8" fill="#EFC3BC" transform="rotate(15 284.8 142.4)" />
    </g>
  )
}

// Rachaduras de porcelana no rosto: brilho claro por baixo, fio escuro por cima.
function Crack({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#FFFFFF" strokeWidth={1.8} opacity={0.7} />
      <path d={d} stroke="#4A3A3A" strokeWidth={0.7} />
    </g>
  )
}

/**
 * Tamamo-no-Mae da batalha, alternativa ao dragão com o mesmo contrato: a dama da corte de jūnihitoe (karaginu vermelho
 * com flores douradas sobre kimono lavanda estampado, kasane de ouro, oliva e lavanda nas bordas, guizo dourado com
 * borla na cintura, mo branco arrastando atrás e hakama escarlate), cabelo negro com mechas sobre o ombro e higanbana
 * no cabelo, rosto oval maquiado (contorno, iluminador, sombra, delineado em asa, lábios com brilho), hiōgi com
 * cordões de seda, orelhas e nove caudas douradas de pontas brancas, hagoromo flutuando em volta, céu de lua e
 * estrelas e kitsunebi alaranjado. Acima de 87,5% da vida ela é a isca: humana, sem orelhas, caudas nem chamas, com o
 * kimono caído dos ombros e o colo à mostra: puxa a gola cinco vezes, e os seios balançam; na sexta a gola
 * escorrega e fica caída por um instante, ela se assusta, a segura, cora e se esconde atrás do leque, e se recompõe
 * com uma piscadela. Abaixo disso se cobre. Acima de 75% ela se abana com o leque aberto; abaixo, o segura fechado.
 * A cada faixa de vida ela perde caudas (9, 7, 5, 3, 1) e chamas, a cor do disfarce e o céu se apagam e a raposa
 * aparece: os enfeites caem, o hagoromo esmaece e o rosto racha como porcelana (≤75%), o hagoromo some, olhos
 * dourados de pupila em fenda, marcas vermelhas, manga rasgada e a sombra da raposa ao fundo (≤50%), presas, garras,
 * orelhas para trás e um pedaço do rosto caído mostrando o pelo (≤25%). Derrotada (0), some numa nuvem e vira a
 * Sesshō-seki, a pedra da morte, partida ao meio com a corda sagrada e o miasma em volta, sobre as roupas caídas.
 * As animações ficam no index.css.
 */
export function TamamoNoMae({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  const sleeve = lure ? SLEEVE_LURE : s < 2 ? SLEEVE : SLEEVE_TORN
  const farSleeve = lure ? FAR_SLEEVE_LURE : FAR_SLEEVE
  const skin = SKIN[s]
  const fox = s >= 2
  const face: FacePalette = { ...TAMAMO_PALETTE, skin, iris: fox ? FOX_IRIS : TAMAMO_PALETTE.iris }
  const count = lure ? 0 : TAILS[s]
  const tails = Array.from({ length: count }, (_, i) => (count === 1 ? 30 : -18 + (i * 96) / (count - 1) + (noise(i + 3) - 0.5) * 14))
  const open = s === 0
  const earTilt = (pivot: Pt) => (s >= 3 ? `rotate(26 ${pt(pivot)})` : undefined)
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties

  return (
    <svg className={`tamamo ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Tamamo-no-Mae com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="tamamo-aura">
          <stop offset="0" stopColor="#FFD98A" stopOpacity={0.55} />
          <stop offset=".55" stopColor="#F2A93B" stopOpacity={0.16} />
          <stop offset="1" stopColor="#F2A93B" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tamamo-malice">
          <stop offset="0" stopColor="#7A1F5C" stopOpacity={0.5} />
          <stop offset=".6" stopColor="#4A1240" stopOpacity={0.18} />
          <stop offset="1" stopColor="#4A1240" stopOpacity={0} />
        </radialGradient>
        {/* Cauda: dourado na raiz clareando até a ponta branca, no sentido da espinha (antes da rotação). */}
        <linearGradient id="tamamo-tail" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#C26A14" />
          <stop offset=".45" stopColor="#E99A2E" />
          <stop offset=".78" stopColor="#F6C766" />
          <stop offset=".91" stopColor="#FFF6E4" />
          <stop offset="1" stopColor="#FFFFFF" />
        </linearGradient>
        <linearGradient id="tamamo-tail-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5A3208" stopOpacity={0.22} />
          <stop offset=".35" stopColor="#FFFFFF" stopOpacity={0.16} />
          <stop offset="1" stopColor="#5A3208" stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id="tamamo-cloth" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#14060C" stopOpacity={0.38} />
        </linearGradient>
        <linearGradient id="tamamo-sleeve" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#14060C" stopOpacity={0.35} />
        </linearGradient>
        <linearGradient id="tamamo-mo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8C8278" stopOpacity={0.35} />
          <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#8C8278" stopOpacity={0.25} />
        </linearGradient>
        <radialGradient id="tamamo-contour">
          <stop offset="0" stopColor="#A86A5E" stopOpacity={0.32} />
          <stop offset="1" stopColor="#A86A5E" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tamamo-bust" cy="0.3" r="0.6">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
          <stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="0.55" stopColor="#A86A5E" stopOpacity={0} />
          <stop offset="1" stopColor="#A86A5E" stopOpacity={0.36} />
        </radialGradient>
        <radialGradient id="tamamo-highlight">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.75} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tamamo-bell" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFF1B0" />
          <stop offset=".45" stopColor="#E2B040" />
          <stop offset="1" stopColor="#8A5A1C" />
        </radialGradient>
        <radialGradient id="tamamo-fan" gradientUnits="userSpaceOnUse" cx={FAN_PIVOT[0]} cy={FAN_PIVOT[1]} r="46">
          <stop offset="0" stopColor="#8A5A2A" />
          <stop offset=".22" stopColor="#E9D6A8" />
          <stop offset=".62" stopColor="#F7EBCB" />
          <stop offset=".86" stopColor="#E6BC55" />
          <stop offset="1" stopColor="#C7902A" />
        </radialGradient>
        <linearGradient id="tamamo-flame-0" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#E0582A" stopOpacity={0.7} />
          <stop offset=".4" stopColor="#E86A2A" stopOpacity={0.9} />
          <stop offset="1" stopColor="#F7A040" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="tamamo-flame-1" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFC94D" />
          <stop offset=".6" stopColor="#FFD877" stopOpacity={0.75} />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="tamamo-flame-2" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFF6D8" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="tamamo-flame-glow">
          <stop offset="0" stopColor="#FF9A2A" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FF9A2A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="tamamo-blast" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#FFF1B0" stopOpacity={0.95} />
          <stop offset=".45" stopColor="#FF9A2A" stopOpacity={0.6} />
          <stop offset="1" stopColor="#E0582A" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="tamamo-rock" x1="0" y1="0" x2=".6" y2="1">
          <stop offset="0" stopColor="#8A847D" />
          <stop offset=".5" stopColor="#5E5953" />
          <stop offset="1" stopColor="#36322E" />
        </linearGradient>
        <radialGradient id="tamamo-miasma">
          <stop offset="0" stopColor="#8E5AA8" stopOpacity={0.45} />
          <stop offset="1" stopColor="#8E5AA8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tamamo-puff">
          <stop offset="0" stopColor="#FFF3D6" stopOpacity={0.95} />
          <stop offset=".6" stopColor="#C9A6D8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#C9A6D8" stopOpacity={0} />
        </radialGradient>
        <filter id="tamamo-soft-shadow" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id="tamamo-robe-clip"><path d={ROBE} /></clipPath>
        <clipPath id="tamamo-body-clip"><path d={KARAGINU_BODY} /></clipPath>
        <clipPath id="tamamo-sleeve-clip"><path d={sleeve} /></clipPath>
        <clipPath id="tamamo-far-clip"><path d={farSleeve} /></clipPath>
        <clipPath id="tamamo-face-clip"><path d={FACE} /></clipPath>
        <clipPath id="tamamo-neckline-clip"><path d={BELOW_NECKLINE} /></clipPath>
        <clipPath id="tamamo-fan-clip"><path d={FAN} /></clipPath>
        <clipPath id="tamamo-cuff-clip"><path d={LEFT_CUFF} /></clipPath>
        <clipPath id="tamamo-pile-clip"><path d={PILE} /></clipPath>
      </defs>

      <circle cx="380" cy="150" r="190" fill="url(#tamamo-aura)" opacity={AURA[s]} />
      <circle cx="320" cy="120" r="180" fill="url(#tamamo-malice)" opacity={MALICE[s]} />
      {SKY[s] > 0 && (
        <g opacity={SKY[s]}>
          <path d={MOON} fill="#F3D27A" transform="translate(116 46) rotate(-30)" />
          {STARS.map(([x, y], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${num(0.6 + noise(i + 70) * 0.6)})`}>
              <path className="tamamo-star" d={STAR} fill="#E8C66A" style={{ animationDelay: `${num(-noise(i + 80) * 3)}s` }} />
            </g>
          ))}
        </g>
      )}
      {SHADOW[s] > 0 && (
        <g opacity={SHADOW[s]}>
          <path d={FOX_SHADOW} fill="#3B1530" />
          <path d={FOX_EYE} fill="#FFB52A" />
        </g>
      )}

      <ellipse cx="400" cy="300" rx="150" ry="6" fill="#161313" opacity={0.28} filter="url(#tamamo-soft-shadow)" />
      <path d="M54 300 H646" stroke="currentColor" strokeWidth={1} opacity={0.16} />

      <g key={event?.id} className={event?.kind}>
        <g className="tamamo-figure" style={{ filter: `saturate(${SATURATION[s]})` }}>
          <g className="tamamo-breathe">
            {s < 2 && (
              <path className="tamamo-ribbon" d={RIBBON} fill="#7A5274" stroke={GOLD} strokeWidth={0.9} strokeLinejoin="round" opacity={s === 0 ? 0.85 : 0.5} />
            )}
            {tails.map((angle, i) => {
              const tail = TAIL_SHAPES[i % TAIL_SHAPES.length]
              // Raízes espalhadas pela lombar, não num ponto só.
              const root = `${num(TAIL_ROOT[0] + (noise(i + 11) - 0.5) * 12)} ${num(TAIL_ROOT[1] + (noise(i + 13) - 0.5) * 10)}`
              return (
                <g key={i} transform={`translate(${root}) rotate(${num(angle)}) scale(${num(0.9 + noise(i + 7) * 0.12)})`}>
                  <g className="tamamo-tail" style={{ animationDelay: `${-i * 0.22}s` }}>
                    <path d={tail.outline} fill="url(#tamamo-tail)" stroke="#8A5A1C" strokeWidth={0.5} strokeOpacity={0.4} />
                    <path d={tail.outline} fill="url(#tamamo-tail-side)" />
                    <path d={tail.dark} fill="none" stroke="#8A5212" strokeWidth={0.6} strokeLinecap="round" opacity={0.3} />
                    <path d={tail.light} fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
                  </g>
                </g>
              )
            })}

            <path d={MO} fill="#F4F1EA" stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.4} />
            <path d={MO} fill="url(#tamamo-mo)" />
            <path d="M404 212L430 300M410 206L458 300M416 204L488 300M422 206L518 300M430 210L548 300" fill="none" stroke="#B7ADA2" strokeWidth={0.7} opacity={0.6} />
            <path d={WAVES} fill="none" stroke="#7FA3C4" strokeWidth={0.7} opacity={0.6} />
            <path d="M402 200C398 214 400 232 396 250M408 200C410 216 406 236 410 252" fill="none" stroke="#B8322B" strokeWidth={1.4} strokeLinecap="round" />

            <g>
              <path d={farSleeve} fill={KARAGINU} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
              <g clipPath="url(#tamamo-far-clip)">
                <path d={farSleeve} fill="url(#tamamo-cloth)" />
                {lure && <Kasane d={FAR_SLEEVE_TOP} dx={0} dy={2.6} />}
                <Kasane d="M388 252C404 256 422 254 432 246" dx={0} dy={-2.6} />
              </g>
            </g>

            <path d={HAKAMA} fill="#B52A2A" stroke="#6E1414" strokeWidth={0.6} strokeOpacity={0.6} />
            <path d="M276 296C286 292 296 292 304 294" fill="none" stroke="#6E1414" strokeWidth={0.7} opacity={0.5} />

            <path d={NECK} fill={skin} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.4} />
            <path d="M347.6 101C351 105 356 105 360 100L359.6 106C355 108.4 351 108.4 347.8 106Z" fill="#8A6A60" opacity={0.12} />
            <path d={ROBE} fill={UCHIKI} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
            <g clipPath="url(#tamamo-robe-clip)">
              <path d="M330 214C322 240 312 270 304 298M358 214C356 244 352 274 350 298M386 212C390 240 396 270 402 298" fill="none" stroke="#5E4E7E" strokeWidth={1} opacity={0.5} />
              {LEAF_SPOTS.map(([x, y], i) => <path key={x} d={LEAF} fill={i % 2 ? '#F5EFE3' : '#6B7A2E'} opacity={0.6} transform={`translate(${x} ${y}) rotate(${num(noise(i + 90) * 360)})`} />)}
              <Kasane d="M350 122C340 150 328 190 316 230C308 256 300 280 292 302" dx={2.6} dy={0} />
              <Kasane d="M272 299.5H436" dx={0} dy={-2.6} />
              <rect x="270" y="110" width="170" height="192" fill="url(#tamamo-cloth)" />
            </g>

            <path d={KARAGINU_BODY} fill={KARAGINU} />
            <g clipPath="url(#tamamo-body-clip)">
              <path d={KARAHANA} fill={GOLD} opacity={0.8} transform="translate(384 150)" />
              <path d={KARAHANA} fill={GOLD} opacity={0.8} transform="translate(398 182)" />
              <path d={KARAHANA} fill={GOLD} opacity={0.8} transform="translate(374 198)" />
              <Kasane d="M342 118L352 134" dx={-2.4} dy={0.4} />
              <Kasane d="M366 118L352 134" dx={2.4} dy={0.4} />
              <rect x="300" y="110" width="116" height="104" fill="url(#tamamo-cloth)" />
            </g>
            <path d={lure ? 'M304 204C330 212 380 214 413 206' : 'M313 140C309 160 306 182 304 204C330 212 380 214 413 206'} fill="none" stroke={GOLD} strokeWidth={1.4} />
            {lure && (
              <g>
                {/* Ombros e colo à mostra, com as camadas da gola caídas em faixas logo abaixo. */}
                <path d={DECOLLETE} fill={skin} />
                <path d={SHOULDERS} fill="none" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.35} />
                <ellipse cx="322" cy="133" rx="6" ry="3" fill="url(#tamamo-highlight)" opacity={0.6} />
                <ellipse cx="390" cy="130" rx="6" ry="3" fill="url(#tamamo-highlight)" opacity={0.5} />
                {/* Seios redondos e do mesmo tamanho, um círculo cada: o degradê dá a luz no alto, que se funde ao colo, e a
                    sombra nos lados e embaixo. A gola, desenhada por cima, esconde a metade de baixo até escorregar. */}
               {/*  <g className="tamamo-jiggle">
                  <circle cx="336.6" cy="155.5" r="13" fill="url(#tamamo-bust)" />
                  <circle cx="365" cy="155.5" r="13" fill="url(#tamamo-bust)" />
                  <ellipse cx="350.8" cy="156" rx="2.2" ry="5" fill="url(#tamamo-contour)" />
                  <path d="M345 145.5A13 13 0 0 1 349.4 153.2M356.6 145.5A13 13 0 0 0 352.2 153.2M350.6 153Q351.2 158 350.2 162.4M349.6 155.5A13 13 0 0 1 323.6 155.5M378 155.5A13 13 0 0 1 352 155.5" fill="none" stroke="#C99A8E" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
                </g> */}
                <g className="tamamo-jiggle">
                  <circle cx="336.6" cy="155.5" r="13" fill="url(#tamamo-bust)" />
                  <circle cx="365" cy="155.5" r="13" fill="url(#tamamo-bust)" />
                  <ellipse cx="350.8" cy="156" rx="2.2" ry="5" fill="url(#tamamo-contour)" />
                  <path d="M345 145.5A13 13 0 0 1 349.4 153.2M356.6 145.5A13 13 0 0 0 352.2 153.2M350.6 153Q351.2 158 350.2 162.4M349.6 155.5A13 13 0 0 1 323.6 155.5M378 155.5A13 13 0 0 1 352 155.5" fill="none" stroke="#C99A8E" strokeWidth={0.8} strokeLinecap="round" opacity={0.9} />
                    <g id="mamilo-esquerdo">
                      <circle cx="336.6" cy="158.1" r="6" fill="#d99b82" />
                      <circle cx="336.6" cy="158.1" r="2.5" fill="#b56e54" />
                    </g>
                    <g id="mamilo-direito">
                      <circle cx="365" cy="158.1" r="6" fill="#d99b82" />
                      <circle cx="365" cy="158.1" r="2.5" fill="#b56e54" />
                    </g>
                </g>
                {/* A gola puxada pela mão esquerda gira e desce; a pele e os seios aparecem por baixo. */}
                <g clipPath="url(#tamamo-neckline-clip)">
                  <g className="tamamo-collar">
                    <Kasane d={NECKLINE} dx={0} dy={2.6} />
                    <path d={NECKLINE} fill="none" stroke={GOLD} strokeWidth={1.2} transform="translate(0 15.6)" />
                  </g>
                </g>
                {/* Clavículas logo abaixo da base do pescoço, seguindo a linha dos ombros. */}
                <path d="M349.6 122.6Q341 120.6 330 124.6M357.4 122.4Q367 119.6 380 121.6" fill="none" stroke="#C99A8E" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
                <path d="M351 121.6Q353.6 124 356.4 121.6" fill="none" stroke="#C99A8E" strokeWidth={0.6} opacity={0.6} />
              </g>
            )}

            <path d={BACK_HAIR} fill={HAIR} />
            <path d={HAIR_SHEEN} fill="none" stroke="#6E6478" strokeWidth={0.7} opacity={0.45} />
            {/* Takenaga: papel branco amarrando o cabelo nas costas. */}
            <path d="M386 184L409 180L411.5 192L388.5 196.5Z" fill="#F7F3EA" />
            <path d="M387 190L410.5 186" stroke="#B8322B" strokeWidth={0.8} />

            <g className={lure ? 'tamamo-head tamamo-shy' : 'tamamo-head'} style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
              {!lure && (
                <g transform={earTilt([352, 57])}>
                  <path d={FAR_EAR} fill="#B9781F" stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
                  <path d="M350.5 30L353 24L356 30.4Q353 29 350.5 30Z" fill={HAIR} />
                </g>
              )}

              {/* Rosto moe padrão: na isca o ciclo de 24 s passa por susto, vergonha, sorriso de canto e piscadela; fora
                  dela a expressão segue a faixa, e golpe e ataque mostram dor e grito. A partir de 50% os olhos viram os da
                  raposa, dourados e de pupila em fenda. */}
              <Face shape={FACES[0]} palette={face} expression={lure ? 'calm' : MOOD[s]} slit={fox} id="tamamo-face" />
              {lure && (
                <g>
                  <g className="face-gasp"><Face shape={FACES[0]} palette={face} expression="gasp" slit={fox} id="tamamo-gasp" /></g>
                  <g className="face-shy"><Face shape={FACES[0]} palette={face} expression="shy" slit={fox} id="tamamo-shy" /></g>
                  <g className="face-smirk"><Face shape={FACES[0]} palette={face} expression="smirk" slit={fox} id="tamamo-smirk" /></g>
                  <g className="face-wink"><Face shape={FACES[0]} palette={face} expression="wink" slit={fox} id="tamamo-wink" /></g>
                </g>
              )}
              {s < 4 && (
                <g>
                  <g className="face-react face-hurt"><Face shape={FACES[0]} palette={face} expression="pain" slit={fox} id="tamamo-hurt" /></g>
                  <g className="face-react face-shout"><Face shape={FACES[0]} palette={face} expression="shout" slit={fox} id="tamamo-shout" /></g>
                </g>
              )}
              <g clipPath="url(#tamamo-face-clip)">
                {s >= 2 && (
                  <path d="M352 66Q353.6 68.6 352 71.4Q350.4 68.6 352 66Z M354 88.6Q360 86.4 366 88Q360 88.8 355 90.4Z M355 92.4Q359.6 91.2 364 92Q360 92.8 356 94Z" fill="#C8243A" opacity={s === 3 ? 0.95 : 0.7} />
                )}
                {s === 3 && (
                  <g>
                    {/* Um caco do rosto caiu e mostra o pelo dourado por baixo; no canto da boca aparece a presa. */}
                    <path d="M362 85L369 86.6L367.6 95L361.6 98L358.6 92Z" fill={FUR} />
                    <path d="M361 90l4 2M360.6 94l5 1.4M362 98l5 .6M366 89.4l3 2.6" fill="none" stroke="#8A5212" strokeWidth={0.5} />
                    <path d="M362 85L369 86.6L367.6 95L361.6 98L358.6 92Z" fill="none" stroke="#4A3A3A" strokeWidth={0.7} />
                    <path d="M349.6 99.2l.8 2.8l1 -2.6Z" fill="#FFFFFF" stroke="#4A3A3A" strokeWidth={0.3} />
                  </g>
                )}
              </g>

              {s >= 1 && <Crack d="M366 66L362 71L365 75" />}
              {s >= 2 && <Crack d="M361 87L358 92L360.6 96L358.4 101M358 92L353 94" />}

              <path d={CAP} fill={HAIR} />
              <path d="M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78" fill="none" stroke="#6E6478" strokeWidth={0.7} opacity={0.45} />
              {/* Brilho do cabelo: faixa clara em arco no alto da cabeça. */}
              <path d="M341 62Q351 53.4 366 54.6Q374 56 378 62" fill="none" stroke="#9A92B8" strokeWidth={1.8} strokeLinecap="round" opacity={0.45} />
              <path d={FAR_LOCK} fill={HAIR} />
              <path d={SIDE_LOCK} fill={HAIR} />
              <path d="M342 68C337.6 80 336.6 96 337 112M370 74C372 88 369 104 364 118" fill="none" stroke="#6E6478" strokeWidth={0.6} opacity={0.5} />
              {s === 3 && <path d="M358 52C350 66 356 82 350 96C347 104 348 112 345 120" fill="none" stroke={HAIR} strokeWidth={1.2} strokeLinecap="round" />}
              {s === 0 && (
                <g>
                  {/* Saishi dourado no alto da cabeça e higanbana atrás da orelha; caem no primeiro golpe que a faz perder caudas. */}
                  <path d="M341 63Q350 52.6 364 52" fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinecap="round" />
                  <circle cx="347" cy="57.6" r="1.6" fill="#F3D27A" />
                  <circle cx="355" cy="53.6" r="1.8" fill="#C8243A" />
                  <circle cx="362" cy="52.4" r="1.4" fill="#F3D27A" />
                  <g transform="translate(380 70)">
                    <path d={LILY.stamens} fill="none" stroke="#C8243A" strokeWidth={0.5} strokeLinecap="round" />
                    <path d={LILY.petals} fill="#C8243A" stroke="#7E0E1E" strokeWidth={0.3} />
                    <circle r="1.4" fill="#7E0E1E" />
                  </g>
                </g>
              )}
              {!lure && (
                <g transform={earTilt([370, 58])}>
                  <path d={NEAR_EAR} fill={FUR} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
                  <path d={NEAR_EAR_INNER} fill="#FFF4DC" />
                  <path d="M366 52q2-8 5-16M370 53q1-9 3-15M374 54q0-7 1.4-12" fill="none" stroke="#E2C9A0" strokeWidth={0.6} />
                  <path d="M369.4 28L372 22L375 28.6Q372 27 369.4 28Z" fill={HAIR} />
                </g>
              )}
            </g>

            {lure && <path className="tamamo-forearm" d={FOREARM_RAISED} fill={skin} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.4} />}
            <path d={sleeve} fill={KARAGINU} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
            <g clipPath="url(#tamamo-sleeve-clip)">
              {KARAHANA_SPOTS.slice(3).map(([x, y]) => <path key={x} d={KARAHANA} fill={GOLD} opacity={0.8} transform={`translate(${x} ${y})`} />)}
              <path d="M330 150C328 182 322 214 314 244M350 156C350 188 348 218 346 250" fill="none" stroke="#4A0A14" strokeWidth={0.9} opacity={0.5} />
              <Kasane d={SLEEVE_MOUTH} dx={2.6} dy={0} />
              {lure && <Kasane d={SLEEVE_TOP} dx={0} dy={2.6} />}
              <rect x="292" y="124" width="84" height="134" fill="url(#tamamo-sleeve)" />
              {lure && <path d={SLEEVE_TOP} fill="none" stroke={GOLD} strokeWidth={1.2} transform="translate(0 15.6)" />}
            </g>

            {/* Mecha da frente caindo sobre o ombro, e o guizo dourado com borla preso à cintura. */}
            <path d={FRONT_LOCKS} fill={HAIR} />
            <path d={FRONT_SHEEN} fill="none" stroke="#6E6478" strokeWidth={0.6} opacity={0.6} />
            <path d={STRAYS} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" opacity={0.8} />
            <path d="M336 248L338 260" stroke="#6B7A2E" strokeWidth={1.2} />
            <path d="M335 270L334 290M337 270L337 292M339 270L340 290M341 269L343 288" fill="none" stroke="#6B7A2E" strokeWidth={0.9} strokeLinecap="round" />
            <circle cx="338" cy="265" r="5.2" fill="url(#tamamo-bell)" stroke="#8A5A1C" strokeWidth={0.5} />
            <path d="M333.6 265.6H342.4M338 265.6V269.4" stroke="#6A4410" strokeWidth={0.7} />
            {lure && (
              <g className="tamamo-collar tamamo-grip">
                <path d={LEFT_CUFF} fill={KARAGINU} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
                <g clipPath="url(#tamamo-cuff-clip)">
                  <Kasane d={LEFT_CUFF_MOUTH} dx={1.3} dy={2.2} />
                  <path d={LEFT_CUFF} fill="url(#tamamo-cloth)" />
                </g>
                <g transform={LEFT_HAND}><Hand skin={skin} /></g>
              </g>
            )}
            {s >= 2 && <path d="M368 108C362 124 352 136 348 152C346 162 348 172 344 184M372 110C368 128 362 142 360 158" fill="none" stroke={HAIR} strokeWidth={1.2} strokeLinecap="round" />}

            <g transform={lure ? `translate(0 ${LURE_DROP})` : undefined}>
            <g className={lure ? 'tamamo-raise' : undefined}>
            <g className={open ? 'tamamo-fan tamamo-fanning' : 'tamamo-fan'}>
              <g className={lure ? 'tamamo-hang' : undefined} transform={open ? undefined : SHUT_SHIFT}>
              <g className="tamamo-cords">
                {CORDS.map((d, k) => <path key={k} d={d} fill="none" stroke={KASANE[k]} strokeWidth={1.1} strokeLinecap="round" />)}
                <g fill="#F2B8C6" stroke="#B85A72" strokeWidth={0.4}>
                  {[[-3, 2], [2, 4], [-1, -2]].map(([dx, dy]) => <circle key={dx} cx={FAN_CORNER[0] + dx} cy={FAN_CORNER[1] + dy} r="2.2" />)}
                </g>
              </g>
              </g>
              {open ? (
                <g>
                  <path d={FAN} fill="url(#tamamo-fan)" stroke="#8A5A2A" strokeWidth={0.7} />
                  <g clipPath="url(#tamamo-fan-clip)">
                    <path d={FAN_CLOUDS} fill="none" stroke="#9FC2E0" strokeWidth={5} opacity={0.55} />
                    <path d={FAN_CLOUDS} fill="none" stroke="#F2B8C6" strokeWidth={2} opacity={0.7} transform="translate(0 4)" />
                    <circle cx={FAN_PIVOT[0] - 22} cy={FAN_PIVOT[1] - 24} r="6" fill="#C8243A" opacity={0.8} />
                  </g>
                  <path d={FAN_RIBS} fill="none" stroke="#8A5A2A" strokeWidth={0.4} opacity={0.6} />
                </g>
              ) : (
                <g>
                  <path d={FAN_SHUT} fill="#E6BC55" stroke="#8A5A2A" strokeWidth={0.7} />
                  <path d={FAN_SHUT_RIBS} fill="none" stroke="#8A5A2A" strokeWidth={0.4} opacity={0.6} />
                </g>
              )}
              <Hand skin={skin} />
              {s === 3 && <path d="M284 148q-3.4 -.6 -5 2M283.4 151.6q-3.6 0 -4.6 3M284.4 155q-3 .8 -3.6 3.6" fill="none" stroke="#2A1E1A" strokeWidth={1} strokeLinecap="round" />}
            </g>
            </g>
            </g>
          </g>
        </g>

        <g className="tamamo-blast">
          <path d="M250 136L92 92Q64 144 92 196L250 160Z" fill="url(#tamamo-blast)" />
          {[[160, 128], [118, 150], [170, 168]].map(([x, y]) => <path key={x} d={FLAME} transform={`translate(${x} ${y}) rotate(-90) scale(.5)`} fill="url(#tamamo-flame-1)" />)}
        </g>
        <g className="tamamo-sparks" transform="translate(356 176)">
          {SPARKS.map(([dx, dy], k) => (
            <path key={k} d="M0 -5Q2 0 0 5Q-2 0 0 -5Z" fill={k % 2 ? '#F3CF7E' : '#FFFFFF'} style={{ '--dx': `${dx * 1.6}px`, '--dy': `${dy * 1.6}px` } as CSSProperties} />
          ))}
        </g>
      </g>

      {s >= 1 && (
        <g transform="translate(236 297) rotate(-8)">
          <path d="M-10 0Q0 -6 14 -4" fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinecap="round" />
          <circle cx="2" cy="-4.6" r="1.6" fill="#C8243A" />
          <g transform="translate(26 -3) rotate(70) scale(.8)">
            <path d={LILY.stamens} fill="none" stroke="#C8243A" strokeWidth={0.5} strokeLinecap="round" />
            <path d={LILY.petals} fill="#C8243A" />
          </g>
        </g>
      )}

      {FLAME_SPOTS.slice(0, lure ? 0 : FLAMES[s]).map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className="tamamo-flame" style={{ animationDelay: `${-i * 0.6}s` }}>
            <circle cy="-4" r="26" fill="url(#tamamo-flame-glow)" />
            <g className="tamamo-flicker" style={{ animationDelay: `${-i * 0.3}s` }}>
              <path d={FLAME} fill="url(#tamamo-flame-0)" />
              <path d={FLAME} fill="url(#tamamo-flame-1)" transform="translate(0 4) scale(.65)" />
              <path d={FLAME} fill="url(#tamamo-flame-2)" transform="translate(0 7) scale(.35)" />
            </g>
          </g>
        </g>
      ))}

      {s === 4 && (
        <g>
          <g className="tamamo-stone">
            <path d={PILE} fill={UCHIKI} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
            <g clipPath="url(#tamamo-pile-clip)">
              <Kasane d="M258 299C264 290 280 284 300 280C320 275 340 274 356 276" dx={0.6} dy={2.6} />
              <path d="M470 276C496 280 520 288 548 294L560 300H470Z" fill="#F4F1EA" />
              <path d={WAVES} fill="none" stroke="#7FA3C4" strokeWidth={0.7} opacity={0.6} transform="translate(30 4)" />
            </g>
            <g transform="translate(470 296) rotate(78) scale(.75)">
              <path d={TAIL_SHAPES[2].outline} fill="url(#tamamo-tail)" stroke="#8A5A1C" strokeWidth={0.5} strokeOpacity={0.4} />
              <path d={TAIL_SHAPES[2].outline} fill="url(#tamamo-tail-side)" />
              <path d={TAIL_SHAPES[2].light} fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.4} />
            </g>
            {/* O leque fechado, caído com os cordões. */}
            <g transform="translate(236 296) rotate(-6)">
              <path d="M0 0L46 -5L47 -1L1 3Z" fill="#E6BC55" stroke="#8A5A2A" strokeWidth={0.6} />
              <path d="M0 1C-10 2 -18 0 -26 3M0 2C-8 4 -16 4 -22 6" fill="none" stroke="#C8243A" strokeWidth={1} strokeLinecap="round" />
            </g>

            <path d={STONE_LEFT} fill="url(#tamamo-rock)" stroke="#2A2622" strokeWidth={0.8} />
            <path d={STONE_RIGHT} fill="url(#tamamo-rock)" stroke="#2A2622" strokeWidth={0.8} />
            {/* Facetas da rocha vulcânica: arestas escuras e quinas claras. */}
            <path d="M326 262L340 256L346 268M338 284L352 278L360 290M352 232L364 228L370 240M412 266L426 258L432 270M430 286L446 280L452 292M410 226L424 224L432 236M446 246L456 252" fill="none" stroke="#2A2622" strokeWidth={0.8} opacity={0.6} />
            <path d="M330 248Q340 232 356 224M346 226Q360 214 376 212M400 210Q416 210 428 220M440 230Q452 238 458 250" fill="none" stroke="#B5AEA6" strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />
            {/* A fenda brilha com o veneno que ainda escapa dela. */}
            <path d="M386 214L382 232L390 248L384 264L392 282L386 300" fill="none" stroke="#B57AD0" strokeWidth={1.4} opacity={0.6} />

            <path d={`M${pt(ROPE[0])}C${pt(ROPE[1])} ${pt(ROPE[2])} ${pt(ROPE[3])}`} fill="none" stroke="#C9B27A" strokeWidth={7} strokeLinecap="round" />
            <path d={ROPE_TWISTS} fill="none" stroke="#8A7440" strokeWidth={1} />
            {SHIDE.map(([x, y]) => <path key={x} d={`M${num(x)} ${num(y + 3)}l4 6l-4 4l4 6l-4 4l4 6`} fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinejoin="bevel" />)}

            <ellipse cx="352" cy="288" rx="46" ry="12" fill="url(#tamamo-miasma)" />
            <ellipse cx="438" cy="284" rx="52" ry="14" fill="url(#tamamo-miasma)" />
            <ellipse cx="396" cy="196" rx="30" ry="18" fill="url(#tamamo-miasma)" />
          </g>
          <ellipse className="tamamo-poof" cx="380" cy="190" rx="110" ry="90" fill="url(#tamamo-puff)" />
        </g>
      )}
    </svg>
  )
}
