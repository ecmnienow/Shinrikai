import { useEffect, useState, type CSSProperties } from 'react'
import { add, at, DefsScope, frame, glide, noise, num, polar, pt, scoped, STILL, useDef, useScope, type Pt } from './art'
import { stageOf, type DragonEvent, type StudyCard } from './Dragon'
import { ImperialGarden } from './ImperialGarden'
import { Face, FACES, type Expression, type FacePalette } from './Face'

// Fora da isca ela perde as caudas e as chamas uma a uma, em proporção à vida que resta.
const TAILS = 9
const FLAME_SPOTS: Pt[] = [[176, 62], [606, 118], [212, 232], [138, 166]]
// Movimento parado (caudas, cabeça, leque): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [2.4, 2.8, 3.4, 4.2, 4.2]
const HEAD_TILT = [0, 0, -3, -9, -9]
// Expressão por faixa fora da isca: desdém, desdém, raiva, raiva e olhos fechados.
const MOOD: Expression[] = ['smirk', 'smirk', 'fierce', 'fierce', 'closed']
const TAMAMO_PALETTE: FacePalette = { skin: '#FBEDE4', lid: '#C0405A', iris: ['#C08A6A', '#5A3020'], lips: '#C8243A', blush: '#F07F92', brow: '#3A2626' }
const FOX_IRIS: [string, string] = ['#F6D27A', '#C0801C']
// O disfarce perde a cor aos poucos (glide); a aura dourada dá lugar à sombra da raposa.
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
const RIBBON_FADE = [0.85, 0.5, 0, 0, 0]
// Rachaduras de porcelana que se abrem conforme a vida cai (limite da fração de vida, traço).
const CRACKS: [number, string][] = [[0.7, 'M366 66L362 71L365 75'], [0.6, 'M343 74L346.6 78L345 82'], [0.45, 'M361 87L358 92L360.6 96L358.4 101M358 92L353 94']]

// Ofuda pregados com as palavras acertadas (x, y, giro): na cerca à esquerda e nos pilares e na sudare à direita, longe
// da figura e das caudas.
const SLOTS: [number, number, number][] = [[24, 236, -5], [62, 230, 4], [100, 238, -3], [138, 232, 5], [628, 96, -3], [650, 148, 4], [668, 98, -2], [670, 152, -4]]
// Onde cada ofuda novo se mostra grande, com a leitura e o significado, antes de voar para o seu lugar.
const SHOW: Pt[] = [[150, 84], [226, 70], [112, 156], [200, 150], [76, 96]]
const FLIGHT_GAP = 0.45
// Kitsunebi com as palavras erradas: saem dela um a um e flutuam até o aluno.
const WISPS = 4
const WISP_GAP = 0.8
// Rótulos N5 de cada virada da lenda: a lua da isca, o fogo da revelação, o vento que apaga as luzes, as nuvens sobre a
// lua, o bambu das flechas e a pedra. Ficam no alto à direita, fora de onde os ofuda se mostram (a vida cai num golpe).
const LABELS: (StudyCard & { at: Pt })[] = [
  { text: '月', reading: 'つき', meaning: 'lua', at: [160, 44] },
  { text: '火', reading: 'ひ', meaning: 'fogo', at: [500, 40] },
  { text: '風', reading: 'かぜ', meaning: 'vento', at: [560, 40] },
  { text: '雲', reading: 'くも', meaning: 'nuvem', at: [440, 36] },
  { text: '竹', reading: 'たけ', meaning: 'bambu', at: [540, 40] },
  { text: '石', reading: 'いし', meaning: 'pedra', at: [520, 214] },
]
// Golpes e ataques por faixa: ofuda em branco (sem itens, nos atalhos do professor), flechas, folhas do vento do leque.
const THROWS: Pt[] = [[318, 128], [334, 160], [322, 192]]
const ARROW = 'M-40 0H0M-6 -2.6L0 0L-6 2.6M-36 -3.6L-30 0L-36 3.6M-32 -3.6L-26 0L-32 3.6'
const ARROW_HITS: Pt[] = [[338, 140], [364, 196], [394, 116]]
const GUST = 'M276 118C232 100 176 110 112 96M284 150C230 144 168 158 90 146M276 184C232 194 178 188 112 204'
const GUST_LEAVES = [0, 1, 2, 3, 4, 5].map((k) => ({ at: [262 - noise(k + 300) * 30, 104 + k * 18] as Pt, dx: -170 - noise(k + 310) * 90, dy: (noise(k + 320) - 0.5) * 70 }))
const MIASMA_PUFFS: [number, number, number][] = [[250, 150, 40], [196, 128, 34], [204, 186, 30], [146, 158, 38]]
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
// Fora da isca o mesmo leque fica fechado: cada lâmina é um setor de 7,5° da pintura dele, girado até o feixe (centro em
// -120°); nos ataques as lâminas se espalham até os 90° e voltam. O recorte vai do pivô e passa um pouco das bordas,
// para não abrir frestas entre as lâminas.
const SLATS = Array.from({ length: 12 }, (_, k) => {
  const a = -165 + k * 7.5
  return { d: `M${pt(FAN_PIVOT)}L${pt(add(FAN_PIVOT, polar(50, a - 0.3)))}L${pt(add(FAN_PIVOT, polar(50, a + 7.8)))}Z`, fold: -123.75 - a }
})
// Os cordões acompanham o canto do leque, que fechado vai com a primeira lâmina para a ponta do feixe.
const CORNER_SHUT = add(FAN_PIVOT, polar(46, -165 + SLATS[0].fold))
const CORDS_SHUT = `${num(CORNER_SHUT[0] - FAN_CORNER[0])}px ${num(CORNER_SHUT[1] - FAN_CORNER[1])}px`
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
const MOON = 'M0 -12A12 12 0 1 0 0 12A14 14 0 0 1 0 -12Z'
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
const DECOLLETE = 'M348.2 108C347.6 113 344 117 336 120C330 122 324 123 320 125C314 129 312.6 135 312.6 142L314 164C330 168 346 171 364 169C378 167 390 163 400 160L400 146C401.4 134 396 123 386 120C376 117 366 116 362 113C360 111 359 109 358.8 107Z'
const SHOULDERS = 'M348.2 108C347.6 113 344 117 336 120C330 122 324 123 320 125C314 129 312.6 135 312.6 142L314 150M358.8 107C359 109 360 111 362 113C366 116 376 117 386 120C396 123 401.4 134 400 146'
const NECKLINE = 'M313 150C330 154 346 157 364 155C378 153 390 149 401 146'
// Tudo abaixo da borda do decote: a gola girando não sobe sobre a pele do outro lado.
const BELOW_NECKLINE = `M290 144L${NECKLINE.slice(1)}L420 140V210H290Z`
// O kimono caído desce até o meio do braço: as mangas continuam vestidas e começam na mesma borda do decote, que
// atravessa o braço. A borda de fora da manga é a do braço; a boca fica do lado de dentro, embaixo, e por ela sai a mão
// do leque, espelhada e girada 20° (pivô em 376 194): o antebraço vem do cotovelo, na altura da cintura, quase na
// horizontal, e o leque abre para o lado do corpo, ao lado do colo. Os cordões giram de volta para continuar pendendo.
const LURE_ARM = 'translate(664 42) scale(-1 1) rotate(-20 288 152)'
// A manga do braço do leque é uma peça à parte, pendurada no antebraço: em repouso cai baixa, com a borda de cima na
// altura do pulso e a gola à mostra acima dela. Ao erguer a mão ela gira para cima (pivô no canto de dentro, index.css), cobre a
// gola e fica atravessada no antebraço. A bainha é a borda de fora, a abertura larga do kimono, do pulso até o pé.
const SWING_SLEEVE = 'M300 198C318 193 340 188 358 185C366 205 373 236 371 267C346 260 320 252 296 245C295 230 296 214 300 198Z'
const SWING_MOUTH = 'M358 185C366 205 373 236 371 267'
// Passa das bordas da manga, que recorta as pontas das faixas.
const SLEEVE_TOP = 'M306 148.6C316 150.6 328 153.6 340 156.4C348 158.2 356 159.6 364 160.6'
// Só o kimono caído sobre o braço, até a borda de cima da manga em repouso: quando ela sobe, aparece o vestido.
const SLEEVE_LURE = 'M313 150C322 152 331 154.4 340 156.4C352 164 360 174 364 186C340 192 318 198 298 204C297 192 298 182 301 174C303 166 307 156 313 150Z'
// Mão esquerda puxando a gola: o antebraço sobe vestido na manga e a mão, a mesma do leque girada, pinça a borda.
export const LEFT_HAND = 'translate(91 2) rotate(10 291 152)'
export const LEFT_CUFF = 'M394.6 147.6C402 160 408 174 414 190C410 198 404 204 398 208C395 192 392 178 389.4 163Z'
export const LEFT_CUFF_MOUTH = 'M394.6 147.6L389.4 163'
// Na isca a manga de lá é uma só: sobe com o antebraço até a mão e pende embaixo dele. A bainha desce do pulso pela
// borda da frente, com o mesmo comprimento da manga do leque.
const LEFT_SLEEVE = 'M396 149C408 156 418 170 422 190C425 206 424 220 419 230C412 235 402 235 393.6 230.8C388 207 387 180 391 157Z'
const LEFT_SLEEVE_MOUTH = 'M396 149L391 157C387 180 388 207 393.6 230.8'
// Na sexta puxada ela se esconde atrás do leque: a manga larga escorrega e o antebraço aparece despido, na linha do
// cotovelo ao pulso, até a mão no rosto. A máscara (a manga, que sobe junto) esconde a parte que fica dentro dela. Em repouso é só o pulso, que sai da manga sob a mão. Fica
// por cima das mechas da frente, que senão o cobririam.
const FOREARM = 'M363 188L364 186Q366 184 368 185L368 192Z'
const FOREARM_RAISED = 'M350 199L361 135Q365 132 369 139L362 201Z'
// Guizo dourado com borla, preso por dentro da bainha da manga e pendendo dela.
const Bell = () => (
  <g>
    <path d="M336 248L338 260" stroke="#6B7A2E" strokeWidth={1.2} />
    <path d="M335 270L334 290M337 270L337 292M339 270L340 290M341 269L343 288" fill="none" stroke="#6B7A2E" strokeWidth={0.9} strokeLinecap="round" />
    <circle cx="338" cy="265" r="5.2" fill={useDef().url('tamamo-bell')} stroke="#8A5A1C" strokeWidth={0.5} />
    <path d="M333.6 265.6H342.4M338 265.6V269.4" stroke="#6A4410" strokeWidth={0.7} />
  </g>
)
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

// Anatomia do colo da isca, à maneira da Nure-onna no tronco da Tamamo (esterno em 353,6): os músculos do pescoço que
// descem até a fúrcula, a garganta, o trapézio caindo para os ombros, o acrômio na ponta de cada ombro, o rubor do colo
// e o vale do esterno até os seios; a fogueira do jardim, à esquerda, doura a borda do ombro de cá e tremula com ela.
const NECK_MUSCLES = 'M347.6 100C348.6 107 350.2 113.4 352.4 120.4M359.8 98.6C359 105 357.8 112 355.4 120.2'
const NECK_LIGHT = 'M347.2 102C348 108 349.4 114 351 119.6'
const THROAT = 'M348.6 99.4C351 103 355 104 359.4 102.4'
const TRAPEZIUS = 'M347.8 112C342 117 334 120 324 123.4M359.4 111.6C365 115.6 374 118 386 120.6'
const ACROMION = 'M318.4 127.8Q320.4 125.6 323 126.4M386.6 122.4Q389.4 121.6 391.4 123.6'
const STERNUM = 'M353.6 125C353.2 132 352.6 138 351.4 144.6'
const FIRELIT = 'M336 120C330 122 324 123 320 125C314 129 312.6 135 312.6 142'
function Throat() {
  const def = useDef()
  return (
    <g fill="none" stroke="#C99A8E" strokeLinecap="round">
      <path d={THROAT} strokeWidth={2.4} opacity={0.14} />
      <path d={NECK_MUSCLES} strokeWidth={0.7} opacity={0.4} />
      <path d={NECK_LIGHT} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.35} />
      <path d={TRAPEZIUS} strokeWidth={0.7} opacity={0.3} />
      <path d={ACROMION} strokeWidth={0.6} opacity={0.5} />
      <ellipse cx="353" cy="138" rx="22" ry="11" fill={def.url('tamamo-blush')} stroke="none" />
      <path d={STERNUM} strokeWidth={3} opacity={0.12} />
      <path d={FIRELIT} stroke="#FFC48A" strokeWidth={1.4} opacity={0.3}>
        {!STILL && <animate attributeName="opacity" values="0.3;0.18;0.34;0.22;0.3" dur="1.4s" repeatCount="indefinite" />}
      </path>
    </g>
  )
}

// Clavículas com a luz em cima e a sombra no vão de baixo, a fúrcula funda e uma pinta sob a clavícula de cá.
const CLAVICLE_LIGHT = 'M349.4 121.2Q341 119.2 330.4 123M357.6 121Q367 118.2 379.6 120.2'
const CLAVICLE_HOLLOW = 'M349.2 125.4Q341 123.6 331 127.4M357.6 125.2Q367 122.6 379.4 124.6'
const NOTCH = 'M351.2 121.8C352.2 124.6 354.8 124.8 356 122C354.8 123.2 352.4 123.2 351.2 121.8Z'
const MOLE: Pt = [342.6, 134.6]
function Collarbones() {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={CLAVICLE_HOLLOW} stroke="#C99A8E" strokeWidth={1.6} opacity={0.2} />
      <path d={CLAVICLE_LIGHT} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.55} />
      <path d={NOTCH} fill="#C99A8E" opacity={0.4} />
      <circle cx={MOLE[0]} cy={MOLE[1]} r="0.6" fill="#5A3A34" opacity={0.75} />
    </g>
  )
}

// Detalhe dos seios (círculos de raio 13 em 336,6 e 365): o brilho no alto, a luz refletida na borda de baixo, as
// glândulas de Montgomery em volta da aréola (graus) e as pregas finas que irradiam do mamilo.
const TEATS: Pt[] = [[336.6, 158.1], [365, 158.1]]
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]
const PLEATS = Array.from({ length: 12 }, (_, i) => i * 30 + 9)
function BustDetail() {
  const def = useDef()
  return (
    <g>
      {TEATS.map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x - 3} cy={y - 10} rx="5" ry="2.2" fill={def.url('tamamo-highlight')} opacity={0.45} />
          <path d={`M${num(x - 9)} ${num(y + 6)}Q${x} ${num(y + 11)} ${num(x + 9)} ${num(y + 6)}`} fill="none" stroke="#FFE2CC" strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
          {PLEATS.map((a) => {
            const r = 3 + 1.4 * noise(a + x)
            return <path key={a} d={`M${pt(add([x, y], polar(2.6, a)))}L${pt(add([x, y], polar(r, a)))}`} stroke="#B86A68" strokeWidth={0.25} opacity={0.18} />
          })}
          {GLANDS.map((a) => {
            const [gx, gy] = add([x, y], polar(4.8 + 0.8 * noise(a + x), a))
            return <circle key={a} cx={gx} cy={gy} r="0.32" fill="#C47C78" opacity={0.55} />
          })}
        </g>
      ))}
    </g>
  )
}

// Bordas das camadas do kasane: adiciona uma linha interna escura para dar profundidade entre as dobras.
function Kasane({ d, dx, dy }: { d: string; dx: number; dy: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      {KASANE.map((c, k) => (
        <g key={c} transform={`translate(${num(dx * k)} ${num(dy * k)})`}>
          <path d={d} stroke="#2A121A" strokeWidth={3.1} strokeOpacity={0.28} />
          <path d={d} stroke={c} strokeWidth={2.5} />
        </g>
      ))}
    </g>
  )
}

// Mão fechada com contorno quente na pele para integrar melhor com o sombreado: a fileira dos nós com luz por cima e
// sombra no vão dos dedos, os tendões do dorso até o pulso, a dobra do polegar e as unhas (x, y, giro, tamanho) nas
// pontas dobradas, viradas para a ponta de cada dedo; nail tinge a unha (laca da Jorōgumo) e nails=false as tira.
const HAND_NAILS: [number, number, number, number][] = [[284.8, 149, 4, 0.8], [284.6, 152.6, 0, 0.8], [284.9, 156.2, -4, 0.8], [286.5, 159.2, -20, 0.75]]
const HAND_TENDONS = 'M292.6 148.6C295 148.2 297.6 147.6 300.2 147M293 152.4C295.6 152.2 298 151.8 300.4 151.2M292.8 155.6C295.4 155.8 297.8 155.4 300.2 154.8'
const HAND_KNUCKLES = 'M291.2 147.6Q292.4 149 291.6 150.2M291.6 151.4Q292.8 152.8 292 154M291.8 155Q292.8 156.4 292 157.6'
const HAND_GAPS = 'M286.4 150.8Q288.6 151.6 290.8 151M285.8 154.4Q288.4 155.2 291 154.6M286.4 157.8Q288.8 158.6 291.2 158'
const THUMB_FOLD = 'M287.6 141.4Q289 142.6 288.6 144'
export function Hand({ skin, nail = '#F2DEDA', nails = true }: { skin: string; nail?: string; nails?: boolean }) {
  return (
    <g>
      <path d={HAND} fill={skin} />
      <path d={HAND_GAPS} fill="none" stroke="#9C6B62" strokeWidth={1} strokeLinecap="round" opacity={0.12} />
      <path d={HAND.slice(0, -1)} fill="none" stroke="#9C6B62" strokeWidth={0.5} strokeOpacity={0.55} />
      <path d={HAND_TENDONS} fill="none" stroke="#B8887E" strokeWidth={0.4} strokeLinecap="round" opacity={0.3} />
      <path d={HAND_KNUCKLES} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.45} />
      <path d={HAND_LINES} fill="none" stroke="#B8887E" strokeWidth={0.45} strokeLinecap="round" opacity={0.85} />
      <path d={THUMB} fill={skin} stroke="#9C6B62" strokeWidth={0.5} strokeOpacity={0.55} />
      <path d={THUMB_FOLD} fill="none" stroke="#B8887E" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
      <ellipse cx="284.8" cy="142.4" rx="1.3" ry="0.8" fill={nails ? nail : '#EFC3BC'} transform="rotate(15 284.8 142.4)" />
      {nails &&
        HAND_NAILS.map(([x, y, a, r]) => (
          <g key={y} transform={`rotate(${a} ${x} ${y})`}>
            <ellipse cx={x} cy={y} rx={1.4 * r} ry={0.75 * r} fill={nail} stroke="#9C6B62" strokeWidth={0.3} strokeOpacity={0.5} />
            <ellipse cx={x - 0.3 * r} cy={y - 0.25 * r} rx={0.6 * r} ry={0.2 * r} fill="#FFFFFF" opacity={0.6} />
          </g>
        ))}
    </g>
  )
}

/**
 * Verdadeiro por ms depois que key muda, e na montagem: marca uma passagem que anima uma vez. A troca é guardada no
 * próprio render, senão o estado novo aparece um quadro antes da animação; o prazo recomeça a cada troca.
 */
function useFresh(key: unknown, ms: number) {
  const [seen, setSeen] = useState<unknown>(undefined)
  const [fresh, setFresh] = useState(false)
  if (seen !== key) {
    setSeen(key)
    setFresh(true)
  }
  useEffect(() => {
    const timer = setTimeout(() => setFresh(false), ms)
    return () => clearTimeout(timer)
  }, [seen, ms])
  return fresh
}

/**
 * Ofuda pregados com as palavras acertadas na rodada, numerados para cada novo tomar o lugar seguinte (o mais antigo
 * sai quando os lugares acabam); a rodada nova, com o evento nulo, limpa o palácio.
 */
function useOfuda(event: DragonEvent | null) {
  const [seen, setSeen] = useState(event)
  const [stuck, setStuck] = useState<{ card: StudyCard; n: number }[]>([])
  if (seen !== event) {
    setSeen(event)
    const next = (stuck[stuck.length - 1]?.n ?? -1) + 1
    setStuck(event ? [...stuck, ...(event.right ?? []).map((card, k) => ({ card, n: next + k }))].slice(-SLOTS.length) : [])
  }
  return stuck
}

/** Item de estudo legível sobre o cenário: leitura em cima (furigana), texto e significado embaixo, com contorno escuro. */
function Gloss({ card, size }: { card: StudyCard; size: number }) {
  return (
    <g textAnchor="middle" fill="#FFF4D6" stroke="#1A1020" strokeWidth={num(size * 0.14)} strokeLinejoin="round" paintOrder="stroke">
      {card.reading && <text y={num(-size * 0.68)} fontSize={num(size * 0.42)} lang="ja">{card.reading}</text>}
      <text y={num(size * 0.36)} fontSize={size} lang="ja">{card.text}</text>
      {card.meaning && <text y={num(size * 0.92)} fontSize={num(size * 0.42)} lang="pt-BR">{card.meaning}</text>}
    </g>
  )
}

/**
 * Ofuda de papel com a palavra escrita na vertical (a letra encolhe nas palavras longas) e o selo vermelho embaixo. A
 * leitura ao lado, como furigana vertical, e o significado embaixo só aparecem enquanto ele se mostra grande.
 */
function Ofuda({ card }: { card: StudyCard }) {
  const size = Math.min(9, 36 / card.text.length)
  return (
    <g>
      <rect x="-7" y="-24" width="14" height="48" fill="#F4EFE2" stroke="#B9B0A0" strokeWidth={0.5} />
      <rect x="-5.6" y="-22.6" width="11.2" height="38" fill="none" stroke="#C8243A" strokeWidth={0.35} />
      <text y="-3.4" fontSize={num(size)} fill="#2A2222" writingMode="vertical-rl" textAnchor="middle" fontFamily="serif" lang="ja">{card.text}</text>
      <rect x="-3" y="17" width="6" height="5" fill="#C8243A" />
      <g className="tamamo-gloss" textAnchor="middle" fill="#FFF4D6" stroke="#1A1020" strokeWidth={0.6} strokeLinejoin="round" paintOrder="stroke">
        {card.reading && <text x="10.6" y="-3.4" fontSize="3.6" writingMode="vertical-rl" lang="ja">{card.reading}</text>}
        {card.meaning && <text y="30" fontSize="4.4" lang="pt-BR">{card.meaning}</text>}
      </g>
    </g>
  )
}

// Pintura do hiōgi aberto: papel dourado, nuvens suyari-gasumi, o sol vermelho e as varetas.
function FanArt() {
  const def = useDef()
  return (
    <g>
      <path d={FAN} fill={def.url('tamamo-fan')} stroke="#8A5A2A" strokeWidth={0.7} />
      <g clipPath={def.url('tamamo-fan-clip')}>
        <path d={FAN_CLOUDS} fill="none" stroke="#9FC2E0" strokeWidth={5} opacity={0.55} />
        <path d={FAN_CLOUDS} fill="none" stroke="#F2B8C6" strokeWidth={2} opacity={0.7} transform="translate(0 4)" />
        <circle cx={FAN_PIVOT[0] - 22} cy={FAN_PIVOT[1] - 24} r="6" fill="#C8243A" opacity={0.8} />
      </g>
      <path d={FAN_RIBS} fill="none" stroke="#8A5A2A" strokeWidth={0.4} opacity={0.6} />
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
 * Tamamo-no-Mae da batalha, alternativa ao dragão com o mesmo contrato, no jardim do Seiryōden (`ImperialGarden`): a
 * dama da corte de jūnihitoe (karaginu vermelho com flores douradas sobre kimono lavanda estampado, kasane de ouro,
 * oliva e lavanda nas bordas, guizo dourado com borla na cintura, mo branco arrastando atrás e hakama escarlate), cabelo
 * negro com mechas sobre o ombro e higanbana
 * no cabelo, rosto oval maquiado (contorno, iluminador, sombra, delineado em asa, lábios com brilho), hiōgi com
 * cordões de seda, orelhas e nove caudas douradas de pontas brancas, hagoromo flutuando em volta, céu de lua e
 * estrelas e kitsunebi alaranjado. Acima de 87,5% da vida ela é a isca: humana, sem orelhas, caudas nem chamas, com o
 * kimono caído dos ombros e o colo à mostra: puxa a gola cinco vezes, e os seios balançam; na sexta a gola
 * escorrega e fica caída por um instante, ela se assusta, a segura, cora e se esconde atrás do leque, e se recompõe
 * com uma piscadela. Abaixo disso se cobre. Na isca ela se abana com o leque sempre aberto; depois o segura fechado e o abre só nos ataques.
 * Fora da isca ela perde as caudas e as chamas uma a uma conforme a vida cai, a cor do disfarce, a aura, o céu e o
 * hagoromo se apagam aos poucos (glide), as rachaduras se abrem e, a cada faixa, a raposa aparece: os enfeites caem, o hagoromo esmaece e o rosto racha como porcelana (≤75%), o hagoromo some, olhos
 * dourados de pupila em fenda, marcas vermelhas, manga rasgada e a sombra da raposa ao fundo (≤50%), presas, garras,
 * orelhas para trás e um pedaço do rosto caído mostrando o pelo (≤25%). Derrotada (0), some numa nuvem e vira a
 * Sesshō-seki, a pedra da morte, partida ao meio com a corda sagrada e o miasma em volta, sobre as roupas caídas.
 * Os itens corrigidos (StudyCard, de qualquer modalidade) entram na lenda: cada acerto é um ofuda que se mostra grande
 * com a leitura e o significado e voa para o palácio, onde fica pregado; cada erro sai dela num kitsunebi com a palavra,
 * a leitura e o significado. Ao sair da isca ela se revela (clarão, caudas, orelhas e chamas) e cada virada da lenda
 * mostra um rótulo N5 (月, 火, 風, 雲, 竹, 石). Golpes do aluno: ofuda, as flechas dos caçadores a partir de 25% e a
 * flecha final; ataques dela, que a curam com a aura pulsando: o vento do leque com folhas, a rajada de kitsunebi
 * (≤50%) e o miasma (≤25%). As animações ficam no index.css. Censurada (censored), a isca fica vestida como fora dela,
 * sem colo à mostra nem gola puxada: só cora e pisca no mesmo ciclo.
 */
export function TamamoNoMae({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const f = max > 0 ? hp / max : 0
  const lure = hp > max * LURE
  // lure é o disfarce humano (sem orelhas, caudas nem chamas); bare, o kimono caído e a gola puxada, que a censura tira.
  const bare = lure && !censored
  // Ao sair da isca ela se revela uma vez (index.css): um clarão, as caudas se abrem da lombar, as orelhas saltam e as
  // chamas acendem. Cada virada da lenda mostra o seu rótulo N5.
  const reveal = useFresh(lure, 2600) && !lure
  const phase = lure ? 0 : s + 1
  const announce = useFresh(phase, 3200)
  const stuck = useOfuda(event)
  const fresh = event?.right?.length ?? 0
  const first = (stuck[stuck.length - 1]?.n ?? 0) - fresh + 1
  const sleeve = bare ? SLEEVE_LURE : s < 2 ? SLEEVE : SLEEVE_TORN
  const skin = SKIN[s]
  const fox = s >= 2
  const face: FacePalette = { ...TAMAMO_PALETTE, skin, iris: fox ? FOX_IRIS : TAMAMO_PALETTE.iris }
  const count = lure || s === 4 ? 0 : Math.max(1, Math.ceil((TAILS * f) / LURE))
  const tails = Array.from({ length: count }, (_, i) => (count === 1 ? 30 : -18 + (i * 96) / (count - 1) + (noise(i + 3) - 0.5) * 14))
  const open = bare
  const earTilt = (pivot: Pt) => (s >= 3 ? `rotate(26 ${pt(pivot)})` : undefined)
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties
  const sky = glide(SKY, f)
  const shadow = glide(SHADOW, f)
  const ribbon = glide(RIBBON_FADE, f)

  return (
    <DefsScope.Provider value={scope}>
      <svg className={`tamamo ${s === 4 ? 'dead' : ''} ${reveal ? 'reveal' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Tamamo-no-Mae com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('tamamo-aura')}>
            <stop offset="0" stopColor="#FFD98A" stopOpacity={0.55} />
            <stop offset=".55" stopColor="#F2A93B" stopOpacity={0.16} />
            <stop offset="1" stopColor="#F2A93B" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-malice')}>
            <stop offset="0" stopColor="#7A1F5C" stopOpacity={0.5} />
            <stop offset=".6" stopColor="#4A1240" stopOpacity={0.18} />
            <stop offset="1" stopColor="#4A1240" stopOpacity={0} />
          </radialGradient>
          {/* Gradiente da Aréola: rosa-pêssego suave que desaparece na pele clara */}
          <radialGradient id={def.id('areola-realista')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#cf7674" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#e0948e" stopOpacity="0.82" />
            <stop offset="82%" stopColor="#ebb2ac" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#f5ccc7" stopOpacity="0" />
          </radialGradient>
          {/* Gradiente do Mamilo: volume em tons de rosa queimado e malva */}
          <radialGradient id={def.id('mamilo-realista')} cx="42%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#e69793" />
            <stop offset="55%" stopColor="#bd6463" />
            <stop offset="100%" stopColor="#944345" />
          </radialGradient>
          {/* Cauda: dourado na raiz clareando até a ponta branca, no sentido da espinha (antes da rotação). */}
          <linearGradient id={def.id('tamamo-tail')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#C26A14" />
            <stop offset=".45" stopColor="#E99A2E" />
            <stop offset=".78" stopColor="#F6C766" />
            <stop offset=".91" stopColor="#FFF6E4" />
            <stop offset="1" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient id={def.id('tamamo-tail-side')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5A3208" stopOpacity={0.22} />
            <stop offset=".35" stopColor="#FFFFFF" stopOpacity={0.16} />
            <stop offset="1" stopColor="#5A3208" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-cloth')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
            <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#14060C" stopOpacity={0.38} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-sleeve')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#14060C" stopOpacity={0.35} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-mo')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8C8278" stopOpacity={0.35} />
            <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#8C8278" stopOpacity={0.25} />
          </linearGradient>
          <radialGradient id={def.id('tamamo-contour')}>
            <stop offset="0" stopColor="#A86A5E" stopOpacity={0.32} />
            <stop offset="1" stopColor="#A86A5E" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-bust')} cy="0.3" r="0.6">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
            <stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="0.55" stopColor="#A86A5E" stopOpacity={0} />
            <stop offset="1" stopColor="#A86A5E" stopOpacity={0.36} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-blush')}>
            <stop offset="0" stopColor="#F07F92" stopOpacity={0.3} />
            <stop offset="1" stopColor="#F07F92" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-highlight')}>
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.75} />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-bell')} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFF1B0" />
            <stop offset=".45" stopColor="#E2B040" />
            <stop offset="1" stopColor="#8A5A1C" />
          </radialGradient>
          <radialGradient id={def.id('tamamo-fan')} gradientUnits="userSpaceOnUse" cx={FAN_PIVOT[0]} cy={FAN_PIVOT[1]} r="46">
            <stop offset="0" stopColor="#8A5A2A" />
            <stop offset=".22" stopColor="#E9D6A8" />
            <stop offset=".62" stopColor="#F7EBCB" />
            <stop offset=".86" stopColor="#E6BC55" />
            <stop offset="1" stopColor="#C7902A" />
          </radialGradient>
          <linearGradient id={def.id('tamamo-flame-0')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#E0582A" stopOpacity={0.7} />
            <stop offset=".4" stopColor="#E86A2A" stopOpacity={0.9} />
            <stop offset="1" stopColor="#F7A040" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-flame-1')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#FFC94D" />
            <stop offset=".6" stopColor="#FFD877" stopOpacity={0.75} />
            <stop offset="1" stopColor="#FFE9A8" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-flame-2')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#FFF6D8" stopOpacity={0} />
          </linearGradient>
          <radialGradient id={def.id('tamamo-flame-glow')}>
            <stop offset="0" stopColor="#FF9A2A" stopOpacity={0.45} />
            <stop offset="1" stopColor="#FF9A2A" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('tamamo-blast')} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#FFF1B0" stopOpacity={0.95} />
            <stop offset=".45" stopColor="#FF9A2A" stopOpacity={0.6} />
            <stop offset="1" stopColor="#E0582A" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-rock')} x1="0" y1="0" x2=".6" y2="1">
            <stop offset="0" stopColor="#8A847D" />
            <stop offset=".5" stopColor="#5E5953" />
            <stop offset="1" stopColor="#36322E" />
          </linearGradient>
          <radialGradient id={def.id('tamamo-miasma')}>
            <stop offset="0" stopColor="#8E5AA8" stopOpacity={0.45} />
            <stop offset="1" stopColor="#8E5AA8" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-puff')}>
            <stop offset="0" stopColor="#FFF3D6" stopOpacity={0.95} />
            <stop offset=".6" stopColor="#C9A6D8" stopOpacity={0.5} />
            <stop offset="1" stopColor="#C9A6D8" stopOpacity={0} />
          </radialGradient>
          <filter id={def.id('tamamo-soft-shadow')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <linearGradient id={def.id('tamamo-hair-grad')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0D0B12" />
            <stop offset=".55" stopColor="#1B1624" />
            <stop offset="1" stopColor="#2F233B" />
          </linearGradient>
          <linearGradient id={def.id('tamamo-ear-inner')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#F5C6B8" />
            <stop offset="1" stopColor="#FFF6E5" />
          </linearGradient>
          {/* Brocado shippō: círculos entrelaçados. */}
          <pattern id={def.id('tamamo-brocade')} width="14" height="14" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="#FFE29A" strokeWidth={0.45} opacity={0.16}>
              <circle cx="7" cy="7" r="5.5" />
              <circle r="5.5" />
              <circle cx="14" cy="14" r="5.5" />
            </g>
          </pattern>
          <filter id={def.id('tamamo-layer-shadow')} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="1.2" dy="2.2" stdDeviation="1.8" floodColor="#180710" floodOpacity="0.38" />
          </filter>
          <filter id={def.id('tamamo-glow')} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id={def.id('tamamo-robe-clip')}><path d={ROBE} /></clipPath>
          <clipPath id={def.id('tamamo-body-clip')}><path d={KARAGINU_BODY} /></clipPath>
          <clipPath id={def.id('tamamo-sleeve-clip')}><path d={sleeve} /></clipPath>
          <clipPath id={def.id('tamamo-swing-clip')}><path d={SWING_SLEEVE} /></clipPath>
          {bare && (
            <mask id={def.id('tamamo-arm-mask')} maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="330">
              <rect width="680" height="330" fill="#FFFFFF" />
              <g className="tamamo-sleeve-swing"><path d={SWING_SLEEVE} fill="#000000" /></g>
            </mask>
          )}
          <clipPath id={def.id('tamamo-far-clip')}><path d={FAR_SLEEVE} /></clipPath>
          <clipPath id={def.id('tamamo-face-clip')}><path d={FACE} /></clipPath>
          <clipPath id={def.id('tamamo-neckline-clip')}><path d={BELOW_NECKLINE} /></clipPath>
          <clipPath id={def.id('tamamo-fan-clip')}><path d={FAN} /></clipPath>
          {SLATS.map(({ d }, k) => <clipPath key={d} id={def.id(`tamamo-slat-${k}`)}><path d={d} /></clipPath>)}
          <clipPath id={def.id('tamamo-cuff-clip')}><path d={LEFT_SLEEVE} /></clipPath>
          <clipPath id={def.id('tamamo-pile-clip')}><path d={PILE} /></clipPath>
        </defs>

        <ImperialGarden s={s} f={f} />
        <circle cx="380" cy="150" r="190" fill={def.url('tamamo-aura')} opacity={glide(AURA, f)} />
        <circle cx="320" cy="120" r="180" fill={def.url('tamamo-malice')} opacity={glide(MALICE, f)} />
        {sky > 0 && (
          <g opacity={sky}>
            <path d={MOON} fill="#F3D27A" transform="translate(116 46) rotate(-30)" />
            {STARS.map(([x, y], i) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${num(0.6 + noise(i + 70) * 0.6)})`}>
                <path className="tamamo-star" d={STAR} fill="#E8C66A" style={{ animationDelay: `${num(-noise(i + 80) * 3)}s` }} />
              </g>
            ))}
          </g>
        )}
        {shadow > 0 && (
          <g opacity={shadow}>
            <path d={FOX_SHADOW} fill="#3B1530" />
            <path d={FOX_EYE} fill="#FFB52A" />
          </g>
        )}

        <ellipse cx="400" cy="300" rx="150" ry="6" fill="#161313" opacity={0.28} filter={def.url('tamamo-soft-shadow')} />

        <g key={event?.id} className={event?.kind}>
          <g className="tamamo-figure" style={{ filter: `saturate(${num(glide(SATURATION, f))})` }}>
            <g className="tamamo-breathe">
              {ribbon > 0 && (
                <path className="tamamo-ribbon" d={RIBBON} fill="#7A5274" stroke={GOLD} strokeWidth={0.9} strokeLinejoin="round" opacity={num(ribbon)} />
              )}
              {tails.map((angle, i) => {
                const tail = TAIL_SHAPES[i % TAIL_SHAPES.length]
                // Raízes espalhadas pela lombar, não num ponto só.
                const root = `${num(TAIL_ROOT[0] + (noise(i + 11) - 0.5) * 12)} ${num(TAIL_ROOT[1] + (noise(i + 13) - 0.5) * 10)}`
                // Caudas alternadas mais escuras ficam para trás e dão profundidade ao leque.
                return (
                  <g key={i} transform={`translate(${root}) rotate(${num(angle)}) scale(${num(0.9 + noise(i + 7) * 0.12)})`} style={{ filter: i % 2 ? 'brightness(0.86)' : undefined }}>
                    <g className={reveal ? 'tamamo-unfurl' : undefined} style={{ animationDelay: `${0.35 + i * 0.08}s` }}>
                    <g className="tamamo-tail" style={{ animationDelay: `${-i * 0.22}s` }}>
                      <path d={tail.outline} fill={def.url('tamamo-tail')} stroke="#7A4B14" strokeWidth={0.55} strokeOpacity={0.45} />
                      <path d={tail.outline} fill={def.url('tamamo-tail-side')} />
                      <path d={tail.dark} fill="none" stroke="#8A5212" strokeWidth={0.6} strokeLinecap="round" opacity={0.32} />
                      <path d={tail.light} fill="none" stroke="#FFFFFF" strokeWidth={0.75} strokeLinecap="round" opacity={0.48} />
                    </g>
                    </g>
                  </g>
                )
              })}

              <path d={MO} fill="#F4F1EA" stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.4} />
              <path d={MO} fill={def.url('tamamo-mo')} />
              <path d="M404 212L430 300M410 206L458 300M416 204L488 300M422 206L518 300M430 210L548 300" fill="none" stroke="#B7ADA2" strokeWidth={0.7} opacity={0.6} />
              <path d={WAVES} fill="none" stroke="#7FA3C4" strokeWidth={0.7} opacity={0.6} />
              <path d="M402 200C398 214 400 232 396 250M408 200C410 216 406 236 410 252" fill="none" stroke="#B8322B" strokeWidth={1.4} strokeLinecap="round" />

              {!bare && (
                <g>
                  <path d={FAR_SLEEVE} fill={KARAGINU} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
                  <g clipPath={def.url('tamamo-far-clip')}>
                    <rect x="380" y="130" width="54" height="130" fill={def.url('tamamo-brocade')} />
                    <path d={FAR_SLEEVE} fill={def.url('tamamo-cloth')} />
                    <Kasane d="M388 252C404 256 422 254 432 246" dx={0} dy={-2.6} />
                  </g>
                </g>
              )}

              <path d={HAKAMA} fill="#B52A2A" stroke="#6E1414" strokeWidth={0.6} strokeOpacity={0.6} />
              <path d="M276 296C286 292 296 292 304 294" fill="none" stroke="#6E1414" strokeWidth={0.7} opacity={0.5} />

              <path d={NECK} fill={skin} stroke="#9C6B62" strokeWidth={0.5} strokeOpacity={0.45} />
              <path d="M347.6 101C351 105 356 105 360 100L359.6 106C355 108.4 351 108.4 347.8 106Z" fill="#7A5248" opacity={0.18} />
              <path d={ROBE} fill={UCHIKI} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
              <g clipPath={def.url('tamamo-robe-clip')}>
                <path d="M330 214C322 240 312 270 304 298M358 214C356 244 352 274 350 298M386 212C390 240 396 270 402 298" fill="none" stroke="#5E4E7E" strokeWidth={1} opacity={0.5} />
                {LEAF_SPOTS.map(([x, y], i) => <path key={x} d={LEAF} fill={i % 2 ? '#F5EFE3' : '#6B7A2E'} opacity={0.65}transform={`translate(${x} ${y}) rotate(${num(noise(i + 90) * 360)})`} />)}
                <Kasane d="M350 122C340 150 328 190 316 230C308 256 300 280 292 302" dx={2.6} dy={0} />
                <Kasane d="M272 299.5H436" dx={0} dy={-2.6} />
                <rect x="270" y="110" width="170" height="192" fill={def.url('tamamo-cloth')} />
              </g>

              <g filter={def.url('tamamo-layer-shadow')}>
                <path d={KARAGINU_BODY} fill={KARAGINU} />
                <g clipPath={def.url('tamamo-body-clip')}>
                  <rect x="300" y="110" width="116" height="104" fill={def.url('tamamo-brocade')} />
                  {KARAHANA_SPOTS.map(([x, y], i) => <path key={x} d={KARAHANA} fill={GOLD} opacity={0.82} transform={`translate(${x} ${y}) scale(${num(0.78 + (i % 3) * 0.14)}) rotate(${i * 15})`} />)}
                  <Kasane d="M342 118L352 134" dx={-2.4} dy={0.4} />
                  <Kasane d="M366 118L352 134" dx={2.4} dy={0.4} />
                  <rect x="300" y="110" width="116" height="104" fill={def.url('tamamo-cloth')} />
                </g>
              </g>
              <path d={bare ? 'M304 204C330 212 380 214 413 206' : 'M313 140C309 160 306 182 304 204C330 212 380 214 413 206'} fill="none" stroke={GOLD} strokeWidth={1.4} />
              {bare && (
                <g>
                  {/* Ombros e colo à mostra, com as camadas da gola caídas em faixas logo abaixo. */}
                  <path d={DECOLLETE} fill={skin} />
                  <path d={SHOULDERS} fill="none" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.35} />
                  <Throat />
                  <ellipse cx="322" cy="133" rx="6" ry="3" fill={def.url('tamamo-highlight')} opacity={0.6} />
                  <ellipse cx="390" cy="130" rx="6" ry="3" fill={def.url('tamamo-highlight')} opacity={0.5} />
                  {/* Seios redondos e do mesmo tamanho, um círculo cada: o degradê dá a luz no alto, que se funde ao colo, e a
                      sombra nos lados e embaixo. A gola, desenhada por cima, esconde a metade de baixo até escorregar. */}
                 {/*  <g className="tamamo-jiggle">
                    <circle cx="336.6" cy="155.5" r="13" fill={def.url('tamamo-bust')} />
                    <circle cx="365" cy="155.5" r="13" fill={def.url('tamamo-bust')} />
                    <ellipse cx="350.8" cy="156" rx="2.2" ry="5" fill={def.url('tamamo-contour')} />
                    <path d="M345 145.5A13 13 0 0 1 349.4 153.2M356.6 145.5A13 13 0 0 0 352.2 153.2M350.6 153Q351.2 158 350.2 162.4M349.6 155.5A13 13 0 0 1 323.6 155.5M378 155.5A13 13 0 0 1 352 155.5" fill="none" stroke="#C99A8E" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
                  </g> */}
                  <g className="tamamo-jiggle">
                    <circle cx="336.6" cy="155.5" r="13" fill={def.url('tamamo-bust')} />
                    <circle cx="365" cy="155.5" r="13" fill={def.url('tamamo-bust')} />
                    <ellipse cx="350.8" cy="156" rx="2.2" ry="5" fill={def.url('tamamo-contour')} />
                    <path d="M345 145.5A13 13 0 0 1 349.4 153.2M356.6 145.5A13 13 0 0 0 352.2 153.2M350.6 153Q351.2 158 350.2 162.4M349.6 155.5A13 13 0 0 1 323.6 155.5M378 155.5A13 13 0 0 1 352 155.5" fill="none" stroke="#C99A8E" strokeWidth={0.8} strokeLinecap="round" opacity={0.9} />
                    <BustDetail />
                    {/* Mamilo e Aréola Esquerdos */}
                    <g id="mamilo-esquerdo">
                      <ellipse cx="336.6" cy="158.1" rx="6.2" ry="5.8" fill={def.url('areola-realista')} />
                      {/* Sombra ajustada para um tom malva-rosado */}
                      <circle cx="336.7" cy="158.5" r="2.5" fill="#873c3f" opacity="0.30" />
                      <circle cx="336.6" cy="158.1" r="2.3" fill={def.url('mamilo-realista')} />
                      {/* Reflexo de luz rosado claro */}
                      <circle cx="336.0" cy="157.5" r="0.6" fill="#fad7d4" opacity="0.65" />
                    </g>
                    {/* Mamilo e Aréola Direitos */}
                    <g id="mamilo-direito">
                      <ellipse cx="365" cy="158.1" rx="6.2" ry="5.8" fill={def.url('areola-realista')} />
                      <circle cx="365.1" cy="158.5" r="2.5" fill="#873c3f" opacity="0.30" />
                      <circle cx="365" cy="158.1" r="2.3" fill={def.url('mamilo-realista')} />
                      <circle cx="364.4" cy="157.5" r="0.6" fill="#fad7d4" opacity="0.65" />
                    </g>
                  </g>
                  {/* A gola puxada pela mão esquerda gira e desce; a pele e os seios aparecem por baixo. */}
                  <g clipPath={def.url('tamamo-neckline-clip')}>
                    <g className="tamamo-collar">
                      <Kasane d={NECKLINE} dx={0} dy={2.6} />
                      <path d={NECKLINE} fill="none" stroke={GOLD} strokeWidth={1.2} transform="translate(0 15.6)" />
                    </g>
                  </g>
                  {/* Clavículas logo abaixo da base do pescoço, seguindo a linha dos ombros. */}
                  <path d="M349.6 122.6Q341 120.6 330 124.6M357.4 122.4Q367 119.6 380 121.6" fill="none" stroke="#C99A8E" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
                  <path d="M351 121.6Q353.6 124 356.4 121.6" fill="none" stroke="#C99A8E" strokeWidth={0.6} opacity={0.6} />
                  <Collarbones />
                </g>
              )}

              <path d={BACK_HAIR} fill={def.url('tamamo-hair-grad')} />
              <path d={HAIR_SHEEN} fill="none" stroke="#6E6478" strokeWidth={0.7} opacity={0.45} />
              {/* Takenaga: papel branco amarrando o cabelo nas costas. */}
              <path d="M386 184L409 180L411.5 192L388.5 196.5Z" fill="#F7F3EA" />
              <path d="M387 190L410.5 186" stroke="#B8322B" strokeWidth={0.8} />

              <g className={lure ? 'tamamo-head tamamo-shy' : 'tamamo-head'} style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                {!lure && (
                  <g transform={earTilt([352, 57])} className={reveal ? 'tamamo-pop' : undefined} style={{ transformOrigin: '352px 57px' }}>
                    <path d={FAR_EAR} fill="#B9781F" stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
                    <path d="M350.5 30L353 24L356 30.4Q353 29 350.5 30Z" fill={HAIR} />
                  </g>
                )}

                {/* Rosto moe padrão: na isca o ciclo de 24 s passa por susto, vergonha, sorriso de canto e piscadela; fora
                    dela a expressão segue a faixa, e golpe e ataque mostram dor e grito. A partir de 50% os olhos viram os da
                    raposa, dourados e de pupila em fenda. */}
                <Face shape={FACES[0]} palette={face} expression={lure ? 'sultry' : MOOD[s]} slit={fox} id="tamamo-face" />
                {/* Censurada, sem a gola escorregando, não há susto nem sorriso de canto: só a vergonha e a piscadela. */}
                {lure && (
                  <g>
                    {bare && <g className="face-gasp"><Face shape={FACES[0]} palette={face} expression="gasp" slit={fox} id="tamamo-gasp" /></g>}
                    <g className="face-shy"><Face shape={FACES[0]} palette={face} expression="shy" slit={fox} id="tamamo-shy" /></g>
                    {bare && <g className="face-smirk"><Face shape={FACES[0]} palette={face} expression="smirk" slit={fox} id="tamamo-smirk" /></g>}
                    <g className="face-wink"><Face shape={FACES[0]} palette={face} expression="wink" slit={fox} id="tamamo-wink" /></g>
                  </g>
                )}
                {s < 4 && (
                  <g>
                    <g className="face-react face-hurt"><Face shape={FACES[0]} palette={face} expression="pain" slit={fox} id="tamamo-hurt" /></g>
                    <g className="face-react face-shout"><Face shape={FACES[0]} palette={face} expression="shout" slit={fox} id="tamamo-shout" /></g>
                  </g>
                )}
                <g clipPath={def.url('tamamo-face-clip')}>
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

                {CRACKS.filter(([below]) => !lure && f <= below).map(([, d]) => <Crack key={d} d={d} />)}

                <path d={CAP} fill={def.url('tamamo-hair-grad')} />
                <path d="M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78" fill="none" stroke="#6E6478" strokeWidth={0.7} opacity={0.45} />
                {/* Brilho do cabelo: faixa clara em arco no alto da cabeça. */}
                <path d="M341 62Q351 53.4 366 54.6Q374 56 378 62" fill="none" stroke="#9A92B8" strokeWidth={1.8} strokeLinecap="round" opacity={0.45} />
                <path d={FAR_LOCK} fill={def.url('tamamo-hair-grad')} />
                <path d={SIDE_LOCK} fill={def.url('tamamo-hair-grad')} />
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
                  <g transform={earTilt([370, 58])} className={reveal ? 'tamamo-pop' : undefined} style={{ transformOrigin: '370px 58px' }}>
                    <path d={NEAR_EAR} fill={FUR} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
                    <path d={NEAR_EAR_INNER} fill={def.url('tamamo-ear-inner')} />
                    <path d="M366 52q2-8 5-16M370 53q1-9 3-15M374 54q0-7 1.4-12" fill="none" stroke="#E2C9A0" strokeWidth={0.6} />
                    <path d="M369.4 28L372 22L375 28.6Q372 27 369.4 28Z" fill={HAIR} />
                  </g>
                )}
              </g>

              <path d={sleeve} fill={KARAGINU} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
              <g clipPath={def.url('tamamo-sleeve-clip')}>
                <rect x="292" y="124" width="84" height="134" fill={def.url('tamamo-brocade')} />
                {KARAHANA_SPOTS.slice(3).map(([x, y]) => <path key={x} d={KARAHANA} fill={GOLD} opacity={0.8} transform={`translate(${x} ${y})`} />)}
                <path d="M330 150C328 182 322 214 314 244M350 156C350 188 348 218 346 250" fill="none" stroke="#4A0A14" strokeWidth={0.9} opacity={0.5} />
                {/* Na isca isto é o kimono caído sobre o braço, fixo, atravessado pela gola. */}
                {bare && <Kasane d={SLEEVE_TOP} dx={0} dy={2.6} />}
                {bare && <path d={SLEEVE_TOP} fill="none" stroke={GOLD} strokeWidth={1.2} transform="translate(0 15.6)" />}
                {!bare && <Kasane d={SLEEVE_MOUTH} dx={2.6} dy={0} />}
                <rect x="292" y="124" width="84" height="134" fill={def.url('tamamo-sleeve')} />
              </g>
              {bare && (
                <g className="tamamo-sleeve-swing">
                  <g className="tamamo-dangle"><Bell /></g>
                  <path d={SWING_SLEEVE} fill={KARAGINU} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
                  <g clipPath={def.url('tamamo-swing-clip')}>
                    {KARAHANA_SPOTS.slice(3).map(([x, y]) => <path key={x} d={KARAHANA} fill={GOLD} opacity={0.8} transform={`translate(${x} ${y + 40})`} />)}
                    <Kasane d={SWING_MOUTH} dx={-2.6} dy={0} />
                    <rect x="292" y="176" width="86" height="96" fill={def.url('tamamo-sleeve')} />
                  </g>
                </g>
              )}

              {/* Mecha da frente caindo sobre o ombro. */}
              <g filter={def.url('tamamo-layer-shadow')}>
                <path d={FRONT_LOCKS} fill={def.url('tamamo-hair-grad')} />
                <path d={FRONT_SHEEN} fill="none" stroke="#857A94" strokeWidth={0.65} opacity={0.65} />
                <path d={STRAYS} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" opacity={0.8} />
              </g>
              {bare && <path d={FOREARM} mask={def.url('tamamo-arm-mask')} fill={skin} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.4} className="tamamo-forearm" style={{ '--rest': `path('${FOREARM}')`, '--up': `path('${FOREARM_RAISED}')` } as CSSProperties} />}
              {!bare && <Bell />}
              {bare && (
                <g className="tamamo-collar tamamo-grip">
                  <path d={LEFT_SLEEVE} fill={KARAGINU} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
                  <g clipPath={def.url('tamamo-cuff-clip')}>
                    <Kasane d={LEFT_SLEEVE_MOUTH} dx={2.6} dy={0} />
                    <path d={LEFT_SLEEVE} fill={def.url('tamamo-cloth')} />
                  </g>
                  <g transform={LEFT_HAND}><Hand skin={skin} /></g>
                </g>
              )}
              {s >= 2 && <path d="M368 108C362 124 352 136 348 152C346 162 348 172 344 184M372 110C368 128 362 142 360 158" fill="none" stroke={HAIR} strokeWidth={1.2} strokeLinecap="round" />}

              <g transform={bare ? LURE_ARM : undefined}>
              <g className={bare ? 'tamamo-raise' : undefined}>
              <g className={open ? 'tamamo-fan tamamo-fanning' : 'tamamo-fan'}>
                <g className={open ? undefined : 'tamamo-follow'} style={open ? undefined : ({ '--shut': CORDS_SHUT } as CSSProperties)}>
                <g className={bare ? 'tamamo-hang' : undefined} transform={bare ? 'rotate(20)' : undefined}>
                <g className="tamamo-cords">
                  {CORDS.map((d, k) => <path key={k} d={d} fill="none" stroke={KASANE[k]} strokeWidth={1.1} strokeLinecap="round" />)}
                  <g fill="#F2B8C6" stroke="#B85A72" strokeWidth={0.4}>
                    {[[-3, 2], [2, 4], [-1, -2]].map(([dx, dy]) => <circle key={dx} cx={FAN_CORNER[0] + dx} cy={FAN_CORNER[1] + dy} r="2.2" />)}
                  </g>
                </g>
                </g>
                </g>
                {open ? <FanArt /> : SLATS.map(({ fold }, k) => (
                  <g key={fold} className="tamamo-slat" style={{ '--fold': `${fold}deg` } as CSSProperties}>
                    <g clipPath={def.url(`tamamo-slat-${k}`)}><FanArt /></g>
                  </g>
                ))}
                <Hand skin={skin} />
                {s === 3 && <path d="M284 148q-3.4 -.6 -5 2M283.4 151.6q-3.6 0 -4.6 3M284.4 155q-3 .8 -3.6 3.6" fill="none" stroke="#2A1E1A" strokeWidth={1} strokeLinecap="round" />}
              </g>
              </g>
              </g>
            </g>
          </g>

          {/* Ataques dela, que também a curam: o vento do leque com folhas (até 50%), a rajada de kitsunebi (≤50%) e o
              miasma (≤25%); a aura pulsa em volta dela. */}
          {event?.kind === 'attack' && (
            <g>
              <circle className="tamamo-heal" cx="370" cy="170" r="96" fill={def.url('tamamo-aura')} />
              <circle className="tamamo-heal tamamo-heal-ring" cx="370" cy="170" r="70" fill="none" stroke="#FFD98A" strokeWidth={2.4} />
              {s < 2 && (
                <g className="tamamo-gust">
                  <path d={GUST} fill="none" stroke="#F4EFE2" strokeWidth={2.2} strokeLinecap="round" strokeDasharray="46 26" opacity={0.75} />
                  {GUST_LEAVES.map(({ at: [x, y], dx, dy }, k) => (
                    <g key={k} transform={`translate(${num(x)} ${num(y)})`}>
                      <path className="tamamo-gust-leaf" d={LEAF} fill={k % 2 ? '#C8402A' : '#E28A2A'} transform="scale(1.8)" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, animationDelay: `${k * 0.06}s` } as CSSProperties} />
                    </g>
                  ))}
                </g>
              )}
              {s === 2 && (
                <g className="tamamo-blast">
                  <path d="M250 136L92 92Q64 144 92 196L250 160Z" fill={def.url('tamamo-blast')} />
                  {[[160, 128], [118, 150], [170, 168]].map(([x, y]) => <path key={x} d={FLAME} transform={`translate(${x} ${y}) rotate(-90) scale(.5)`} fill={def.url('tamamo-flame-1')} />)}
                </g>
              )}
              {s === 3 && MIASMA_PUFFS.map(([x, y, r], k) => (
                <ellipse key={x} className="tamamo-miasma-puff" cx={x} cy={y} rx={r} ry={r * 0.7} fill={def.url('tamamo-miasma')} style={{ animationDelay: `${k * 0.12}s` }} />
              ))}
              {(event.wrong ?? []).slice(0, WISPS).map((card, k) => (
                <g key={k} transform={`translate(214 ${96 + k * 44})`}>
                  <g className="tamamo-wisp" style={{ animationDelay: `${k * WISP_GAP}s` }}>
                    <g transform="translate(-30 4) scale(.7)">
                      <circle cy="-4" r="22" fill={def.url('tamamo-flame-glow')} />
                      <path d={FLAME} fill={def.url('tamamo-flame-0')} />
                      <path d={FLAME} fill={def.url('tamamo-flame-1')} transform="translate(0 4) scale(.65)" />
                    </g>
                    <g transform="translate(20 0)"><Gloss card={card} size={16} /></g>
                  </g>
                </g>
              ))}
            </g>
          )}
          {/* Golpes do aluno, conforme a lenda: ofuda (os das palavras voam para o palácio; sem itens, voam em branco) e,
              a partir de 25%, as flechas dos caçadores de Nasu. */}
          {event?.kind === 'hit' && s < 3 && fresh === 0 && THROWS.map(([x, y], k) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <g className="tamamo-throw" style={{ animationDelay: `${k * 0.08}s` }}>
                <rect x="-3.5" y="-12" width="7" height="24" fill="#F4EFE2" stroke="#B9B0A0" strokeWidth={0.4} />
                <rect x="-1.6" y="7" width="3.2" height="3" fill="#C8243A" />
              </g>
            </g>
          ))}
          {event?.kind === 'hit' && s === 3 && ARROW_HITS.map(([x, y], k) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${-8 + k * 6})`}>
              <path className="tamamo-arrow" d={ARROW} fill="none" stroke="#8C6C4C" strokeWidth={1.4} strokeLinecap="round" style={{ animationDelay: `${k * 0.12}s` }} />
            </g>
          ))}
          <g className="tamamo-sparks" transform="translate(356 176)">
            {SPARKS.map(([dx, dy], k) => (
              <path key={k} d="M0 -5Q2 0 0 5Q-2 0 0 -5Z" fill={k % 2 ? '#F3CF7E' : '#FFFFFF'} style={{ '--dx': `${dx * 1.6}px`, '--dy': `${dy * 1.6}px` } as CSSProperties} />
            ))}
          </g>
        </g>

        {s < 4 && stuck.map(({ card, n }) => {
          const [x, y, a] = SLOTS[n % SLOTS.length]
          const [sx, sy] = SHOW[n % SHOW.length]
          const flying = n >= first
          return (
            <g key={n} transform={`translate(${x} ${y})`}>
              <g
                className={flying ? 'tamamo-ofuda tamamo-flying' : 'tamamo-ofuda'}
                style={{ '--fx': `${sx - x}px`, '--fy': `${sy - y}px`, '--delay': `${num((n - first) * FLIGHT_GAP)}s` } as CSSProperties}
              >
                <g transform={`rotate(${a})`}><Ofuda card={card} /></g>
              </g>
            </g>
          )
        })}
        {announce && (
          <g key={`label-${phase}`} transform={`translate(${pt(LABELS[phase].at)})`}>
            <g className="tamamo-label"><Gloss card={LABELS[phase]} size={20} /></g>
          </g>
        )}
        {reveal && <ellipse className="tamamo-flash" cx="370" cy="160" rx="200" ry="150" fill={def.url('tamamo-puff')} />}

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

        {FLAME_SPOTS.slice(0, lure ? 0 : Math.ceil((FLAME_SPOTS.length * f) / LURE)).map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`} filter={def.url('tamamo-glow')} className={reveal ? 'tamamo-ignite' : undefined} style={{ animationDelay: `${num(0.9 + i * 0.15)}s` }}>
            <g className="tamamo-flame" style={{ animationDelay: `${-i * 0.6}s` }}>
              <circle cy="-4" r="26" fill={def.url('tamamo-flame-glow')} />
              <g className="tamamo-flicker" style={{ animationDelay: `${-i * 0.3}s` }}>
                <path d={FLAME} fill={def.url('tamamo-flame-0')} />
                <path d={FLAME} fill={def.url('tamamo-flame-1')} transform="translate(0 4) scale(.65)" />
                <path d={FLAME} fill={def.url('tamamo-flame-2')} transform="translate(0 7) scale(.35)" />
              </g>
            </g>
          </g>
        ))}

        {s === 4 && (
          <g>
            <g className="tamamo-stone">
              <path d={PILE} fill={UCHIKI} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
              <g clipPath={def.url('tamamo-pile-clip')}>
                <Kasane d="M258 299C264 290 280 284 300 280C320 275 340 274 356 276" dx={0.6} dy={2.6} />
                <path d="M470 276C496 280 520 288 548 294L560 300H470Z" fill="#F4F1EA" />
                <path d={WAVES} fill="none" stroke="#7FA3C4" strokeWidth={0.7} opacity={0.6} transform="translate(30 4)" />
              </g>
              <g transform="translate(470 296) rotate(78) scale(.75)">
                <path d={TAIL_SHAPES[2].outline} fill={def.url('tamamo-tail')} stroke="#8A5A1C" strokeWidth={0.5} strokeOpacity={0.4} />
                <path d={TAIL_SHAPES[2].outline} fill={def.url('tamamo-tail-side')} />
                <path d={TAIL_SHAPES[2].light} fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.4} />
              </g>
              {/* O leque fechado, caído com os cordões. */}
              <g transform="translate(236 296) rotate(-6)">
                <path d="M0 0L46 -5L47 -1L1 3Z" fill="#E6BC55" stroke="#8A5A2A" strokeWidth={0.6} />
                <path d="M0 1C-10 2 -18 0 -26 3M0 2C-8 4 -16 4 -22 6" fill="none" stroke="#C8243A" strokeWidth={1} strokeLinecap="round" />
              </g>

              <path d={STONE_LEFT} fill={def.url('tamamo-rock')} stroke="#2A2622" strokeWidth={0.8} />
              <path d={STONE_RIGHT} fill={def.url('tamamo-rock')} stroke="#2A2622" strokeWidth={0.8} />
              {/* Facetas da rocha vulcânica: arestas escuras e quinas claras. */}
              <path d="M326 262L340 256L346 268M338 284L352 278L360 290M352 232L364 228L370 240M412 266L426 258L432 270M430 286L446 280L452 292M410 226L424 224L432 236M446 246L456 252" fill="none" stroke="#2A2622" strokeWidth={0.8} opacity={0.6} />
              <path d="M330 248Q340 232 356 224M346 226Q360 214 376 212M400 210Q416 210 428 220M440 230Q452 238 458 250" fill="none" stroke="#B5AEA6" strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />
              {/* A fenda brilha com o veneno que ainda escapa dela. */}
              <path d="M386 214L382 232L390 248L384 264L392 282L386 300" fill="none" stroke="#B57AD0" strokeWidth={1.4} opacity={0.6} />

              <path d={`M${pt(ROPE[0])}C${pt(ROPE[1])} ${pt(ROPE[2])} ${pt(ROPE[3])}`} fill="none" stroke="#C9B27A" strokeWidth={7} strokeLinecap="round" />
              <path d={ROPE_TWISTS} fill="none" stroke="#8A7440" strokeWidth={1} />
              {SHIDE.map(([x, y]) => <path key={x} d={`M${num(x)} ${num(y + 3)}l4 6l-4 4l4 6l-4 4l4 6`} fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinejoin="bevel" />)}

              <ellipse cx="352" cy="288" rx="46" ry="12" fill={def.url('tamamo-miasma')} />
              <ellipse cx="438" cy="284" rx="52" ry="14" fill={def.url('tamamo-miasma')} />
              <ellipse cx="396" cy="196" rx="30" ry="18" fill={def.url('tamamo-miasma')} />
            </g>
            <ellipse className="tamamo-poof" cx="380" cy="190" rx="110" ry="90" fill={def.url('tamamo-puff')} />
            {/* A flecha final dos caçadores, que a derruba antes de ela virar pedra. */}
            <g transform="translate(392 176) rotate(-12)">
              <path className="tamamo-final-arrow" d={ARROW} fill="none" stroke="#8C6C4C" strokeWidth={2} strokeLinecap="round" transform="scale(1.6)" />
            </g>
          </g>
        )}
      </svg>
    </DefsScope.Provider>
  )
}
