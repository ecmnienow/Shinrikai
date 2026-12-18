import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type SVGProps } from 'react'
import { angleOf, at, curveOf, DefsScope, frame, fringe, furStrokes, ik, noise, num, pathOf, pt, samples, scoped, STILL, taper, taperEdges, useDef, useScope, steadyLoops, type Pt, type Shape } from '../battle/art'
import { useTurnOn } from './BakeDanuki'
import type { ArtProps } from '../battle/creatures'
import { stageOf } from './Dragon'
import { Odoriba } from '../scenes/Odoriba'

// Kijitora (listrada de marrom) velha: pelo mesclado, listras pretas, peito, barriga e patas brancas; desbota a cada
// faixa, e o branco amarela.
const FUR = ['#8C7252', '#866C4E', '#7C654A', '#6E5D48', '#605445']
const FUR_FAR = ['#6A563E', '#65523C', '#5E4E3C', '#544A3E', '#4A4440']
const CREAM = ['#EEE6D2', '#E8E0CC', '#DDD5C2', '#CCC6B6', '#B8B4A8']
const AMPLITUDE = [1, 0.75, 0.5, 0.2, 0]
const CYCLE = [1.3, 1.6, 2.1, 3, 3]
// Ondulação das caudas por faixa: soltas no começo, cansadas depois.
const WAVE = [1, 0.75, 0.5]
const STRIPE = '#2A1E14'
const EDGE = '#3A2C20'
const PAD = '#D89A94'
const PAD_DARK = '#A8645E'
const BLOOD = '#7E1F19'
const INDIGO = ['#2E4A7A', '#2E4876', '#30466E', '#334462', '#354256']

// Tronco de pé, um pouco inclinado para a frente: nuca, peito, barriga, virilha, garupa e dorso, de perfil para a
// esquerda. É de gata magra e velha: peito estreito, a garupa ossuda e a barriga que pende um pouco.
const TORSO: Shape = {
  start: [318, 134],
  segs: [
    [[304, 142], [294, 160], [294, 180]],
    [[294, 202], [300, 222], [312, 238]],
    [[322, 250], [344, 254], [360, 246]],
    [[376, 238], [382, 218], [378, 198]],
    [[372, 176], [360, 154], [348, 142]],
    [[340, 134], [330, 130], [318, 134]],
  ],
}
const torso = (k: number) => curveOf(TORSO, k)
const TORSO_PATH = pathOf(TORSO)
// Peito e barriga brancos, com a borda desfeita em franja para o pelo listrado.
const BIB = 'M318 136C304 144 294 162 294 182C294 204 300 224 314 240C322 230 321 210 321 190C321 170 325 152 318 136Z'
const BIB_FRINGE = fringe([[[318, 136], [325, 152], [321, 170], [321, 190]], [[321, 190], [321, 210], [322, 230], [314, 240]]], 14, 4, 1, 1, 11)
// Volume: o ombro e o quadril acesos pela lua (que vem de cima e de trás), o vão das costelas e a sombra da barriga.
const LIT = 'M332 140C348 138 362 148 368 164C364 176 352 178 340 170C332 162 328 150 332 140Z M360 202C372 198 380 210 378 224C372 232 362 230 358 220C356 212 356 206 360 202Z'
const RIBS = 'M336 178Q348 186 352 200M332 188Q344 196 346 210M330 198Q340 206 342 218'
const SPINE = 'M350 142C364 152 376 176 378 198'
// Listras da nuca que descem do cocuruto e se juntam na espinha.
const SCRUFF = 'M330 146q8 3 14 1M332 150q7 2 12 0'
const NAPE_STRIPES = 'M326 134q6 4 8 12M334 132q6 5 8 12M342 136q4 4 6 10'
// Ombro e quadril ossudos de bicho velho, que marcam a pele por baixo do pelo.
const BONES = 'M340 150Q348 146 356 150M366 206Q372 210 374 218'

// Cabeça de gato em três quartos, olhando para a esquerda: testa, cocuruto, nuca, bochecha, queixo e focinho curto.
const HEAD: Shape = {
  start: [284, 92],
  segs: [
    [[296, 82], [318, 82], [330, 90]],
    [[340, 97], [344, 110], [341, 122]],
    [[338, 134], [326, 142], [310, 144]],
    [[298, 146], [288, 143], [282, 138]],
    [[276, 133], [270, 128], [268, 121]],
    [[266, 114], [268, 107], [272, 102]],
    [[275, 97], [279, 94], [284, 92]],
  ],
}
const HEAD_PATH = pathOf(HEAD)
// A cabeça fica um pouco menor e mais baixa que no desenho, presa no pescoço: inteira, deixava a gata cabeçuda.
const HEAD_SIZE = 'translate(318 140) scale(0.86) translate(-318 -140)'
const MUZZLE = 'M268 118C268 112 273 109 279 110C286 111 290 117 289 124C288 131 281 136 274 135C269 133 267 126 268 118Z'
const CHIN = 'M282 138C286 142 294 144 300 143C296 138 290 136 284 135Z'
const NOSE = 'M266.2 112.4C267 110.4 270.4 109.6 272.4 111C272.8 113.6 270.4 116.4 267.6 116.6C266 116 265.6 114 266.2 112.4Z'
const NOSE_BRIDGE = 'M272 102Q270 106 271 110'
// Boca fechada (o "ω" do gato), o chiado do ataque (shaa) com as presas, a careta de dor e a boca mole do cansaço.
const MOUTH_REST = 'M268.4 116.6V120.4Q270.6 124 276 123.2M268.4 120.4Q266.8 122.6 265 122.2'
const HISS = 'M265 118Q272 115 284 120Q286 128 278 136Q268 136 264 126Z'
// No chiado o gato franze o focinho: as rugas sobre o nariz.
const HISS_WRINKLES = 'M272.6 105.6q3 -1.6 6.2 0M273.4 108.4q3 -1.2 5.8 .4M275.2 103.4q2 -1 4 0'
const HISS_TONGUE ='M267 129Q274 124 281 128Q278 134 270 134Z'
const FANGS = 'M268 118.6l1 6l1.6 -5.6ZM280 119.6l-.4 6l2 -5.4ZM269 133l.8 -4l1.4 3.6Z'
const OUCH = 'M266 119Q273 117 282 121Q274 125 266 122Z'
const PANT = 'M266 119Q273 117 281 121Q279 128 272 129Q267 127 266 119Z'
const PANT_TONGUE = 'M268 124Q273 121 278 124Q277 131 272 132Q268 130 268 124Z'
// Olho de perto (o de cá inteiro, o de lá estreito pelo três quartos): contorno, pálpebra e brilho.
const EYE = 'M284 107.6Q290 101.6 298 105.4Q292 112 284 107.6Z'
const FAR_EYE = 'M271 105Q274 101 278 103.2Q275.6 107.6 271 105Z'
const EYE_RIM = 'M283.6 107.8Q290 101.2 298.4 105.2M271 105.2Q274 100.6 278.4 103'
const SQUINT = 'M284 106.6Q291 108.6 298 104.8M271 104.6Q274.6 105.6 278 103.6'
const HALF_LID = 'M284 107.6Q290 101.6 298 105.4L297 106.6Q290 104.4 284.8 108.2Z M271 105Q274 101 278 103.2L277.4 104.2Q274 103 271.4 105.4Z'
const DEAD_EYES = 'M286 103.6l8 6M294 103.6l-8 6M272 102.4l4.6 4M276.6 102.4l-4.6 4'
// Orelhas: a de cá na nuca e a de lá na frente da testa, com a pele rosada e os tufos de pelo de dentro.
const EAR = 'M314 88C318 76 326 66 338 58C341 70 341 84 336 99Z'
const EAR_NOTCH = 'M314 88C318 76 326 66 330 63L332 69L336 64L338 58C341 70 341 84 336 99Z'
const EAR_INNER = 'M320 87C323 78 330 70 336 65C338 74 337 85 333 94Z'
// A entrada do canal do ouvido, escura no fundo da concha.
const EAR_CANAL = 'M321 92Q327 89 333 93.4Q327 97 321 92Z'
const EAR_HAIRS ='M323 88q2 -6 6 -11M326 90q2 -6 7 -10M329 92q2 -5 6 -8'
const FAR_EAR = 'M276 98C276 84 279 72 285 62C292 68 297 78 300 88Z'
const FAR_EAR_INNER = 'M279 94C279 84 281 75 285 68C290 73 293 80 295 87Z'
const FAR_EAR_HAIRS = 'M283 92q1 -6 3 -10M287 92q1 -5 4 -8'
// Marcas do kijitora: o "M" da testa, as listras da bochecha e do cocuruto; e os fios grisalhos de gata velha no focinho.
const TABBY_M = 'M281 97q2 -6 5 -9M287 95q1 -7 4 -10M293 95q0 -7 3 -10M299 96q-1 -5 1 -9'
const CHEEK_STRIPES = 'M300 118q9 3 18 -1M302 124q9 3 17 0M300 112q8 -2 14 -7'
const CROWN_STRIPES = 'M306 88q6 4 6 12M314 86q6 5 6 13M322 88q5 5 4 12'
const GREY = 'M272 124l-3 2M275 126l-2 3M279 127l-1 3M276 120l-3 -1M280 122l-2 -2'
// Bigodes: os de cá saindo do coxim do focinho para a frente e os de lá, mais curtos; os da sobrancelha para cima.
// Na ordem em que se quebram na briga, um a cada dois pontos de vida: o fio dobra (snap) e a ponta (rest) cai.
const WHISKER_SET: { d: string; snap: string; rest: string; far?: boolean }[] = [
  { d: 'M275 125Q262 130 251 138', snap: 'M275 125Q268 128 262 129L258 137', rest: 'M258 137L251 141' },
  { d: 'M273 119Q256 114 240 116', snap: 'M273 119Q264 116.4 257 116L253 121', rest: 'M257 116Q248 115 240 116' },
  { d: 'M269 120Q259 120 250 123', snap: 'M269 120Q264 120 260 121', rest: 'M260 121Q255 121.6 250 123', far: true },
  { d: 'M276 127Q268 134 262 142', snap: 'M276 127Q272 131 269 134.6', rest: 'M269 134.6Q265 138 262 142' },
  { d: 'M274 122Q258 122 243 127', snap: 'M274 122Q266 121.6 259 123.4', rest: 'M259 123.4Q251 124.6 243 127' },
  { d: 'M269 117Q258 112 248 112', snap: 'M269 117Q263 114.4 258 113.4L255 117', rest: 'M258 113.4Q253 112.4 248 112', far: true },
]
const BROW_WHISKERS = 'M286 100q-5 -8 -8 -15M290 99q-3 -9 -4 -16'
// Coxim dos bigodes (o focinho estufado): as fileiras de raízes dos fios, em pontinhos escuros, e o brilho no alto.
const WHISKER_DOTS: Pt[] = [[273, 117.6], [276.4, 117], [279.8, 117.4], [274, 121], [277.4, 120.8], [280.8, 121.4], [275.6, 124.4], [279, 124.6], [282, 125.4]]
const WHISKER_PAD_LIGHT = 'M271 114.6Q277 111.4 284 114.6'
const NOSTRILS = 'M266.8 114.6q1 1 2.4 .4M270.2 115.4q.6 .8 1.6 .6'
// O tigrado clássico em volta do olho: o contorno claro que o cerca e o risco escuro que sai do canto de fora para a
// bochecha (a "linha de rímel").
const EYE_RING = 'M282.6 108.4Q290 100 299.6 104.8Q292 113.6 282.6 108.4Z'
const MASCARA = 'M298.4 105.6Q306 103.6 313 108.4'
// Terceira pálpebra (membrana nictitante): no gato exausto ou doente ela cobre o canto de dentro do olho (25%).
const NICTITANS = 'M284 107.6Q286.6 104.6 289.6 104.2Q288.6 107.8 284.8 108.2Z'
// Lágrima que mancha o pelo do canto do olho para o focinho (a partir de 50%).
const TEAR_STAIN = 'M284.6 109.2Q283.4 113 280.6 116.4'
// Bolsa de Henry: a dobra de pele na borda de fora da orelha, perto da base; e o luar que contorna a orelha e a nuca.
const HENRY = 'M340.2 84.4Q336.8 85.6 337.4 89.6Q339.4 88.6 340.6 87Z'
const EAR_RIM = 'M338 58C341 70 341 84 336 99'
const HEAD_RIM = 'M330 90C340 97 344 110 341 122'
// Presa de baixo que aparece na boca mole do cansaço.
const PANT_FANG = 'M268.4 125.4l.9 -3.2l1.1 3Z'
const HEAD_FUR = furStrokes(266, 82, 344, 146, 4, (x, y) => (y > 128 ? 80 : (x - 266) * 0.4 - 10), 21)
// Franja das bochechas do gato velho (o "colar" que cresce com a idade) e o pelo da nuca.
const RUFF = fringe([curveOf(HEAD, 1), curveOf(HEAD, 2), curveOf(HEAD, 3)], 18, 6, 1, 1, 31)

// Tenugui do patrão amarrado na cabeça (hokkamuri): cobre o cocuruto e a nuca, desce atrás da bochecha e dá o nó
// debaixo do queixo, com as orelhas furando o pano. Índigo com bolinhas de shibori e a marca da loja (o 水 no círculo).
const CLOTH = 'M279 97C284 86 300 80 316 82C328 84 338 92 342 104C345 116 342 128 334 138C326 142 316 144 308 142C314 134 318 124 316 114C312 104 300 98 288 100C284 100 281 99 279 97Z'
const CLOTH_TORN = 'M279 97C284 86 300 80 316 82C328 84 338 92 342 104L338 110L344 116L338 122L341 128C338 134 330 140 322 142L318 136L312 143L308 142C314 134 318 124 316 114C312 104 300 98 288 100C284 100 281 99 279 97Z'
const CLOTH_FOLDS = 'M286 96Q300 90 316 92M296 92Q312 88 330 96M320 108Q330 112 336 124M314 92Q324 98 330 112'
const CLOTH_DOTS = Array.from({ length: 34 }, (_, k): Pt => [280 + noise(k + 60) * 64, 82 + noise(k + 90) * 62])
const KNOT = 'M300 140C304 137 310 138 311 142C312 147 306 150 301 148C297 146 297 142 300 140Z'
const END_BASES: Pt[][] = [[[302, 146], [298, 154], [293, 160], [287, 166]], [[308, 147], [310, 155], [312, 163], [315, 170]]]
const END_FRAMES = 8
function ribbon(base: Pt[], phase: number) {
  const p = (t: number, side: number): Pt => {
    const [x, y] = at(base, t)
    const { nx, ny } = frame(base, t)
    const d = 3 * t * t * Math.sin(2 * Math.PI * (0.8 * t - phase)) + side * (2.2 - 0.6 * t)
    return [x + nx * d, y + ny * d]
  }
  const ts = samples(10)
  const edge = (list: number[], side: number, move: string) => list.map((t, i) => `${i ? 'L' : move}${pt(p(t, side))}`).join('')
  // A ponta cortada (kirippanashi) solta fios, que vão junto com a onda.
  const fray = [-0.7, 0, 0.7].map((side) => `M${pt(p(1, side))}L${pt(p(1.08, side * 1.3))}`).join('')
  return { body: `${edge(ts, -1, 'M')}${edge([...ts].reverse(), 1, 'L')}Z`, fray }
}
const END_FILMS = END_BASES.map((base, i) => Array.from({ length: END_FRAMES + 1 }, (_, k) => ribbon(base, k / END_FRAMES + i * 0.3)))
const CLOTH_ENDS = ['M302 146C298 152 292 160 286 166C290 166 296 160 300 154C302 151 303 149 302 146Z', 'M308 147C310 154 312 162 316 170C312 170 308 162 306 156C305 152 306 149 308 147Z']
// O tenugui tem as pontas cortadas sem bainha (kirippanashi): os fios soltos que desfiam na ponta de cada aba.
const FRAY = ['M286 166l-2 3M288.4 165l-1.4 3.4M290.6 163.4l-.8 3.6', 'M316 170l1 3.4M313.6 170l.2 3.6M311.4 168.6l-.4 3.4']
// Pano que pendura da nuca quando escorrega da cabeça (a 25%), preso só pelo nó.
const CLOTH_HANGING = 'M300 142C310 140 322 142 334 150C344 158 350 172 348 186C340 184 330 174 322 166C314 160 306 152 300 142Z'

// Perna de trás de pé: quadril (no meio da coxa), joelho para a frente, jarrete e o pé comprido no chão.
const HIP: Pt = [350, 228]
const KNEE: Pt = [328, 262]
const ANKLE: Pt = [348, 290]
const THIGH_LEN = Math.hypot(KNEE[0] - HIP[0], KNEE[1] - HIP[1])
const SHIN_LEN = Math.hypot(ANKLE[0] - KNEE[0], ANKLE[1] - KNEE[1])
// Coxa de gato, não bola: a massa do músculo larga no quadril, que some dentro da garupa, e afinando em gota inclinada
// até o joelho, lá na frente e embaixo. A de lá é mais estreita atrás: fica escondida pelo corpo e pela de cá, e
// só a ponta do joelho aparece; larga, ela sairia atrás da garupa como uma segunda nádega.
const THIGH: Shape = {
  start: [372, 214],
  segs: [
    [[384, 224], [382, 242], [368, 254]],
    [[356, 262], [342, 268], [330, 268]],
    [[320, 268], [316, 258], [322, 250]],
    [[328, 240], [334, 228], [344, 220]],
    [[352, 214], [362, 211], [372, 214]],
  ],
}
const FAR_THIGH: Shape = {
  start: [352, 216],
  segs: [
    [[362, 224], [362, 244], [352, 256]],
    [[346, 262], [338, 268], [330, 268]],
    [[320, 268], [316, 258], [322, 250]],
    [[328, 240], [334, 228], [340, 220]],
    [[344, 216], [348, 215], [352, 216]],
  ],
}
const THIGH_PATH = pathOf(THIGH)
const FAR_THIGH_PATH = pathOf(FAR_THIGH)
// A divisa entre o músculo da frente e o de trás, descendo do quadril para o joelho.
const THIGH_CREASE = 'M360 222Q354 240 338 258'
const SHIN = taper(KNEE, ANKLE, 10, 6.6)
const FOOT = 'M352 285C356 289 357 297 352 300.5H318C311 300.5 309 296 312 292C316 288 328 287 340 286.4C346 286 350 284.6 352 285Z'
const TOES = 'M318 300.5C314.6 299.6 313.4 296 315.6 293M324.4 300.5C321.6 299 321 295.4 323 292.4M330.6 300.5C328.6 299 328.4 296 330 293.6'
// Tufo de pelo no jarrete e a almofada do calcanhar, que só aparece no pé erguido.
const HOCK_TUFT = 'M352 286q5 -2 7 2M353 289q5 0 6 4'
// Sola do pé de trás: os três dedos e a almofada grande, que aparecem rosados quando o pé sai do chão, e os tufos de
// pelo entre os dedos.
const SOLE_PADS: Pt[] = [[316.4, 300.2], [322.6, 300.6], [328.8, 300.6]]
const HEEL_PAD = 'M333 300.4C334 298.8 340 298.6 342.4 299.8C342 301.4 336 301.8 333 300.4Z'
// Barro do campo na sola e entre os dedos, de quem andou a noite toda no orvalho (50%).
const SOLE_MUD = 'M314 300.4Q318 298.8 322 300.6Q326 299 330 300.8Q334 299.4 338 300.6L338 301.6Q326 302.8 314 301.4Z'
// Garras do pé de trás, que saem junto com as da mão no ataque.
const HIND_CLAWS = [315.4, 321.8, 328.2].map((x) => `M${x} 297.6Q${x - 3.6} 298.4 ${x - 4.6} 301.4Q${x - 2.4} 299.8 ${x + 0.4} 299.6Z`).join('')
const TOE_TUFTS ='M319.4 299.6q-1 2.4 -3 3M325.6 299.8q-.6 2.4 -2.4 3.2M331.4 300q0 2 -1.6 3'
const THIGH_FUR = furStrokes(322, 216, 378, 264, 4.5, (x) => 85 + (x - 350) * 0.6, 41)
const THIGH_FRINGE = fringe([curveOf(THIGH, 0), curveOf(THIGH, 1)], 14, 4, 1, 1, 43)
const FAR_THIGH_FRINGE = fringe([curveOf(FAR_THIGH, 0), curveOf(FAR_THIGH, 1)], 10, 3, 1, 1, 44)
const FAR_LEG = 'translate(22 -3)'
// Listras da coxa, que descem do dorso e se deitam ao contornar o músculo para o joelho, e as do pé e da canela,
// em faixas finas.
const THIGH_STRIPES = [0, 1, 2, 3, 4].map((k) => {
  const x = 340 + k * 9
  return `M${x} 212Q${x + 1} 228 ${x - 6 - k * 2} ${250 + k * 3}Q${x + 4} 228 ${x + 4} 212Z`
}).join('')
const SHIN_STRIPES = 'M326 264Q332 262 336 268L330 268ZM330 274Q338 272 341 278L334 278Z'

// Braço (pata da frente) erguido na dança: ombro, cotovelo e pulso; o desenho está com ele pendurado e o CSS gira as
// juntas. A pata mostra a palma: almofada do meio e os quatro "feijõezinhos" (nikukyū), e as garras saem no ataque.
const SHOULDER: Pt = [322, 152]
const ELBOW: Pt = [314, 192]
const WRIST: Pt = [300, 220]
const UPPER_ARM = taper(SHOULDER, ELBOW, 11, 7.6)
const FOREARM = taper(ELBOW, WRIST, 7.6, 5.6)
const PAW_TURN = angleOf(ELBOW, WRIST) - 90
const PALM = 'M-7.4 6C-8 1 -4 -1 0 -1C4 -1 8 1 7.4 6C7.4 12 4.4 18 0 18C-4.4 18 -7.4 12 -7.4 6Z'
const MAIN_PAD = 'M-3.6 8.6C-3.6 5.8 -1.6 5 0 5.6C1.6 5 3.6 5.8 3.6 8.6C3.6 10.6 1.8 11.4 0 10.8C-1.8 11.4 -3.6 10.6 -3.6 8.6Z'
const BEANS: Pt[] = [[-4.6, 13.4], [-1.6, 15.6], [1.6, 15.6], [4.6, 13.4]]
const CLAWS = BEANS.map(([x, y]) => `M${x - 0.6} ${y + 1.4}Q${x - 0.2} ${y + 5} ${x + 1.4} ${y + 6.2}Q${x + 0.2} ${y + 3.6} ${x + 0.8} ${y + 1.4}Z`).join('')
const PAW_FRINGE = fringe([[[-7.4, 6], [-8, 12], [-4.4, 18], [0, 18]], [[0, 18], [4.4, 18], [8, 12], [7.4, 6]]], 8, 2.2, 1, 1, 51)
// Almofada do carpo (acima da palma, no pulso), os bigodes do carpo que saem dela (o gato também sente com o pulso),
// o polegar (ergô) com a garra do lado de dentro e os tufos de pelo entre os feijõezinhos.
const CARPAL_PAD = 'M-2.2 -5.4C-2.2 -7 2.2 -7 2.2 -5.4C2.2 -3.8 -2.2 -3.8 -2.2 -5.4Z'
const CARPAL_WHISKERS = 'M-1.6 -6.6Q-7 -13 -9 -22M0 -7Q-2.6 -15 -2 -24M1.4 -6.8Q3 -13 7 -19'
const DEWCLAW = 'M-7.6 -1.4C-10 -1.2 -10.8 1.6 -9 3C-8 2.4 -7.4 1 -7.6 -1.4Z'
const DEWCLAW_NAIL = 'M-9.6 2.4Q-11.4 4 -10.8 6.4Q-10 4.6 -8.8 3.6Z'
const BEAN_TUFTS = 'M-3.2 15.2l-.6 3M0 17l0 2.8M3.2 15.2l.6 3M-6.2 11.6l-1.6 2.2M6.2 11.6l1.6 2.2'
// A ponta do cotovelo (olécrano) marca o pelo atrás do braço dobrado, num tufo.
const ELBOW_TUFT = 'M318 190q5 1 7 5M317 194q4 2 5 6'
const ARM_FUR = furStrokes(296, 146, 334, 214, 3.5, () => 105, 53)
const ARM_STRIPES = 'M333 162Q323 163 312 168L318 169ZM332 174Q322 175 311 180L317 181ZM329 185Q320 187 310 191L316 192Z'
const FAR_ARM = 'translate(16 -2)'

const TORSO_FUR = furStrokes(292, 132, 384, 254, 5, (x, y) => (y < 160 ? 20 + (x - 330) * 0.3 : 80 + (x - 340) * 0.4), 61)
const BACK_FRINGE = fringe([torso(4), torso(3)], 28, 3.4, 1, 1, 63)
const BELLY_FRINGE = fringe([torso(1), torso(2)], 16, 4, 1, -1, 65)
// Pelo eriçado no dorso: no ataque ele arrepia, e no golpe também, de susto.
const BRISTLE = fringe([torso(4), torso(3)], 26, 10, 1, 1, 67)
// Listras do flanco (o tigrado "cavala"): saem da espinha, de pé ela corre na vertical, e atravessam o flanco para o
// peito, finas e onduladas, afinando até sumir no branco; algumas se partem em manchas no meio.
const FLANK_STRIPES = [0.2, 0.45, 0.7, 0.95].flatMap((t) => [torso(4), torso(3)].map((curve, c) => {
  const p = at(curve, t)
  const { tx, ty, nx, ny } = frame(curve, t)
  const seed = t * 50 + c
  const len = 26 + noise(seed) * 12
  const w = 2.2 + noise(seed + 7) * 1.2
  // Para dentro (contra a normal de fora), caindo um pouco para baixo como o pelo.
  const dir: Pt = [-nx * 0.9, -ny * 0.9 + 0.35]
  const along = (k: number, off: number): Pt => [p[0] + dir[0] * len * k + tx * off, p[1] + dir[1] * len * k + ty * off + Math.sin(k * 6 + seed) * 2]
  return `M${pt(along(0, w))}Q${pt(along(0.33, w * 0.8))} ${pt(along(0.55, w * 0.5))}T${pt(along(1, 0))}Q${pt(along(0.7, -w * 0.4))} ${pt(along(0.5, -w * 0.6))}T${pt(along(0, -w))}Z`
})).join('')
const FLANK_SPOTS = [[334, 196, 2.4], [340, 222, 2], [330, 160, 1.8], [346, 172, 2.2]]
// Colar de pelo do peito, que cai sobre o branco.
const CHEST_RUFF = fringe([torso(0)], 10, 6, 1, 1, 69)
// Bolsa primordial: a dobra de pele solta da barriga, que em gata velha pende à frente das coxas e balança no passo.
const POUCH = 'M300 230C300 246 312 258 328 256C326 250 318 246 312 238Z'
const POUCH_FRINGE = fringe([[[300, 230], [300, 246], [312, 258], [328, 256]]], 12, 3.4, 1, -1, 73)
// Sementes de capim que grudam no pelo de quem rola no campo de susuki (a partir de 50%): onde, giro e em que faixa
// aparecem. Cada uma é o grão com o tufo de fios sedosos.
const SEEDS = [[364, 188, -30, 2], [372, 208, 10, 2], [346, 238, 40, 2], [358, 170, -60, 3], [330, 236, 20, 3], [378, 226, 70, 3]]
const SEED = 'M0 0L3.6 -0.7L0 -1.4Z'
const SEED_HAIRS = 'M3.4 -0.7l4.4 -2.4M3.4 -0.7l4.8 -.2M3.4 -0.7l4.2 1.8'
// Carrapichos de onamomi (Xanthium), a semente de ganchos do campo de outono que gruda no pelo: um a mais a cada ponto
// de vida perdido rolando na briga, no flanco, na coxa e no braço.
const BURRS: Pt[] = [[352, 200], [338, 252], [366, 244], [326, 214], [380, 196], [344, 270], [360, 226], [334, 190], [372, 262], [350, 182]]
const BURR_HOOKS = Array.from({ length: 10 }, (_, k) => {
  const a = (k / 10) * 2 * Math.PI
  return `M${num(Math.cos(a) * 1.8)} ${num(Math.sin(a) * 2.4)}l${num(Math.cos(a) * 1.1)} ${num(Math.sin(a) * 1.1)}`
}).join('')
// Uma folha de momiji caída no campo, presa no pelo molhado do ombro (50%).
const MOMIJI = 'M0 -6L1.4 -2.4L5 -3.6L3 -0.6L6 1.4L2 1.4L1.6 5L0 2L-1.6 5L-2 1.4L-6 1.4L-3 -0.6L-5 -3.6L-1.4 -2.4Z'
const MOMIJI_VEINS = 'M0 2V-5.4M0 0L4.6 -3.2M0 0L5.4 1.2M0 0L-4.6 -3.2M0 0L-5.4 1.2M0 2V7'
// Terra no flanco e na coxa de quem caiu na briga (25%).
const DUST = [[340, 238, 12, 5], [366, 222, 8, 6], [312, 228, 7, 4]]

// Caudas: as duas nascem juntas da garupa (o rabo partido que faz da gata uma nekomata). Cada uma é um tubo que
// afina pouco e termina redondo, ondulando em volta da espinha (base), cada vez mais solta para a ponta.
type Tail = { body: string; rings: string; tip: string; sheen: string; fluff: string; hairs: string; rim: string; under: string; nicks: string[] }
function tail(base: Pt[], wave: number, phase: number, w0: number, w1: number): Tail {
  const half = (t: number) => w0 + (w1 - w0) * t
  const sway = (t: number) => wave * 10 * t * t * Math.sin(2 * Math.PI * (1.1 * t - phase))
  const p = (t: number, side: number): Pt => {
    const [x, y] = at(base, t)
    const { nx, ny } = frame(base, t)
    const d = sway(Math.min(1, t)) + side * half(Math.min(1, t))
    return [x + nx * d, y + ny * d]
  }
  const ts = samples(24)
  const back = [...ts].reverse()
  const line = (list: number[], side: number, move = 'M') => list.map((t, i) => `${i ? 'L' : move}${pt(p(t, side))}`).join('')
  const cap = `L${pt(p(1.02, -0.7))}L${pt(p(1.04, 0))}L${pt(p(1.02, 0.7))}`
  return {
    body: `${line(ts, -1)}${cap}${line(back, 1, 'L')}Z`,
    // Anéis escuros do tigrado, mais juntos para a ponta.
    rings: samples(8).slice(1, -1).map((u) => {
      const t = 0.12 + u * 0.78
      return `M${pt(p(t - 0.02, -1.05))}Q${pt(p(t + 0.012, 0))} ${pt(p(t - 0.02, 1.05))}L${pt(p(t + 0.016, 1.05))}Q${pt(p(t + 0.05, 0))} ${pt(p(t + 0.016, -1.05))}Z`
    }).join(''),
    tip: `${line(samples(6).map((u) => 0.86 + u * 0.14), -1.05)}${cap}${line(samples(6).map((u) => 1 - u * 0.14), 1.05, 'L')}Z`,
    sheen: line(ts.slice(2, -3), -0.5),
    // Tufos que passam da borda, deitados para a ponta.
    fluff: samples(18).slice(1, -1).map((t, i) => {
      const side = i % 2 ? 1 : -1
      return `M${pt(p(t, side * 0.9))}L${pt(p(t + 0.035, side * 1.3))}`
    }).join(''),
    // Pelos de guarda: fios escuros por cima do pelo, deitados para a ponta, alternando os lados da espinha.
    hairs: samples(30).slice(1, -2).map((t, i) => {
      const side = (i % 3) - 1
      return `M${pt(p(t, side * 0.6))}L${pt(p(t + 0.03, side * 0.35))}`
    }).join(''),
    // Luar na borda de cima, que vem de trás.
    rim: line(ts.slice(1, -2), 0.92),
    // A face de baixo da cauda da tigrada é mais clara, quase creme.
    under: line(ts.slice(2, -4), -0.72),
    // Mordidas da briga na borda de baixo: um entalhe no pelo e o risco de sangue (50% e 25%).
    nicks: [0.36, 0.62].map((t) => `M${pt(p(t - 0.02, -1.08))}L${pt(p(t + 0.004, -0.4))}L${pt(p(t + 0.024, -1.08))}`),
  }
}
const TAIL_A_UP: Pt[] = [[372, 224], [408, 214], [432, 160], [410, 118]]
const TAIL_B_UP: Pt[] = [[372, 228], [418, 236], [458, 200], [452, 150]]
// Caídas no chão, a gata exausta (25%), e esticadas na derrota.
const TAIL_A_DROOP: Pt[] = [[372, 224], [400, 238], [414, 272], [448, 296]]
const TAIL_B_DROOP: Pt[] = [[372, 228], [408, 248], [438, 284], [480, 298]]
const TAIL_FRAMES = 16
const TAIL_TIME = 2.4
const TAILS = WAVE.map((wave) => [TAIL_A_UP, TAIL_B_UP].map((base, k) => samples(TAIL_FRAMES).map((u) => tail(base, wave, u + k * 0.45, 6.4, 5))))
const TAILS_DROOP = [tail(TAIL_A_DROOP, 0, 0, 6.4, 5), tail(TAIL_B_DROOP, 0, 0, 6.4, 5)]
// Na derrota o corpo gira deitado de costas: desenhadas descendo da garupa, elas ficam estiradas no chão para trás.
const TAILS_DEAD = [tail([[372, 224], [378, 258], [370, 290], [378, 330]], 0, 0, 6.4, 5), tail([[372, 228], [366, 262], [376, 300], [370, 340]], 0, 0, 6.4, 5)]
// Raiz das caudas: o tufo que esconde a forquilha.
const ROOT_TUFT = fringe([[[364, 214], [374, 212], [382, 220], [380, 232]]], 8, 6, 1, 1, 71)
// Dobra torta na ponta da cauda de lá (a partir de 50%), quebrada na briga.
const KINK = 'M444 156l8 -6l2 6'

// Água que o aprendiz joga com a concha (hishaku) no golpe: o arco que vem da esquerda e as gotas que espirram.
const SPLASH_ARC = 'M150 170C190 140 240 140 290 168'
// A concha do aprendiz (hishaku): o copo de cipreste de aduelas e o cabo de bambu com o nó, virada no arremesso.
const HISHAKU_CUP = 'M140 158H156V171Q148 174 140 171Z'
const HISHAKU_STAVES = 'M144 158.6V172M148 158.6V173M152 158.6V172.4'
const HISHAKU_HANDLE = 'M141 165L100 158'
const HISHAKU_NODE = 'M117 159.4l.6 2.6'
// Tufos de pelo que se soltam do peito com o golpe: deslocamento e giro de cada um.
const TUFTS = [[-22, -18, 140], [-30, 6, -90], [-14, -30, 60], [-36, -8, 200], [-8, 14, -150]]
const TUFT = 'M0 0q2 -3 1 -6M0 0q-1 -3 -3 -5M0 0q3 -1 5 -4'
const DROPS = [[-18, -26, 2], [-6, -34, 1.6], [10, -30, 1.8], [22, -18, 1.4], [-24, -8, 1.2], [16, -4, 1.6], [-10, 8, 1.2], [4, -40, 1]]
// Gotas que ficam no pelo molhado (a partir de 75%) e os tufos grudados pela água.
const WET = [[306, 176], [300, 196], [312, 212], [338, 168], [344, 196], [328, 226]]
// Água que ainda pinga do queixo (75% e 50%) e o orvalho da madrugada que pousa no pelo dela caída (derrota).
const CHIN_DRIP = 'M292 146q1.4 3 0 4.6q-1.4 -1.6 0 -4.6Z'
const DEW = [[300, 170, 1.2], [312, 196, 1], [326, 184, 1.4], [346, 214, 1.1], [336, 236, 1.3], [318, 224, 0.9], [360, 196, 1]]
const CLUMPS ='M300 186l-3 6l4 -2l-1 5M318 210l-2 6l3 -2l0 5M340 176l-1 6l3 -3l1 5'
// Garras no ar no ataque: os três riscos do arranhão (neko-panchi) à frente dela.
const SLASHES = [0, 1, 2].map((k) => `M${236 + k * 7} ${134 + k * 3}Q${224 + k * 7} ${170 + k * 3} ${232 + k * 7} ${204 + k * 3}`)
// Ondas do chiado (shaa) que saem da boca no ataque.
const HISS_WAVES = [0, 1, 2].map((k) => `M${258 - k * 7} ${118 - k * 2}q-4 ${5 + k * 2} 0 ${10 + k * 4}`)
// Arranhões (75%), sangue e pelada (50%), e as marcas do pé na terra.
const NOSE_SCRATCH = 'M270 104l6 6M273 102l6 6'
const THIGH_SCRATCH = 'M340 232l10 10M344 228l10 10M348 226l9 9'
const BALD = 'M362 226C366 222 372 224 372 230C372 235 366 237 363 234C361 232 361 229 362 226Z'
const FLANK_SCRATCH = 'M344 184l-6 14M350 186l-6 14M356 190l-5 12'
// Pegadas de sangue no chão a partir de 50%: x de cada uma.
const PRINTS = [300, 268, 236, 204]
// Hitodama: a alma que sai do corpo na derrota, uma chama azulada com a cauda.
const hitodama = (lean: number) => `M0 0C-6 0 -9 -5 -8 -10C-7 -16 ${num(-2 + lean)} -20 ${num(lean * 2)} -26C${num(2 + lean)} -20 7 -16 8 -10C9 -5 6 0 0 0Z`
const HITODAMA = hitodama(0)
const HITODAMA_FILM = [0, 1.4, 0.4, -1.2, -0.3, 0].map(hitodama)
// Sombra que a lua, alta atrás e à direita, deita para a esquerda e para a frente: o corpo achatado e virado a partir
// do chão (y 300).
const MOON_SHADOW = 'matrix(1 0 0.5 -0.18 -150 354)'
// A gata inteira a 82%, com os pés no chão do campo: do tamanho desenhado ela passava do telhado da loja. O passeio
// entra na mesma escala, senão os pés escorregam.
const SIZE = 'translate(340 300) scale(0.82) translate(-340 -300)'

// Isca (lenda em lore.ts): o shōji da loja aceso pelo andon e, nele, a sombra da gata de pé com as duas caudas,
// lambendo o óleo da lamparina. Desenho da sombra com os pés no chão do cômodo (y 282).
const SHADOW_BODY = 'M118 282L120 262Q114 250 116 238Q118 228 112 222L106 226L100 230L98 226L104 220Q108 214 114 214Q116 208 112 202L114 194L119 201Q124 200 128 202L134 196L134 205Q136 212 132 218Q138 226 138 238Q140 252 134 262L136 282H130L128 266H124L124 282Z'
const SHADOW_TAIL_BASES: Pt[][] = [[[134, 256], [158, 248], [156, 218], [148, 206]], [[135, 260], [168, 260], [170, 230], [164, 220]]]
const SHADOW_TAIL_FILMS = SHADOW_TAIL_BASES.map((base, k) => samples(TAIL_FRAMES).map((u) => tail(base, 0.5, u + k * 0.5, 2.6, 2).body))
const ANDON = 'M84 284V238H108V284M84 248H108M84 270H108M88 238V230H104V238'
// No prato de óleo do andon, o pavio de medula de junco (tōshin) deitado na borda e a chama na ponta dele: é o óleo
// desse prato que ela lambe.
const WICK = 'M90 233.6L98 232.4'
const FLAME = 'M89 232.8Q87.6 229 89.4 225.6Q91 229 90.6 232.6Z'
// O andon do povo queimava óleo de peixe (sardinha), barato e fumacento: é por isso que o gato lambia o óleo, e a
// fumaça escura sobe da chama.
const SMOKE = ['M89.4 224q-2 -4 0 -8q2 -4 0 -8q-2 -4 0 -7', 'M89.8 223q2 -4 0 -8q-2 -4 0 -8']
const SHADOW_TONGUE = 'M99 229q-3 2 -4 5'
// Na sombra, os bigodes contra a luz e a pata que se apoia no caixilho do andon para alcançar o prato de óleo.
const SHADOW_WHISKERS = 'M102 224l-9 -3M102 226l-9 1M103 228l-7 4'
const SHADOW_PAW = 'M116 232Q110 236 108 242'
// Orelha de gato é fina: contra a lamparina a luz atravessa e a sombra fica mais clara (avermelhada) nas duas.
const SHADOW_EAR_GLOW = 'M114.4 197.6L117.6 201.4L115 202.6ZM132.6 199.4L132.8 204L130.4 202.6Z'
// Entre uma lambida e outra ela ergue a cabeça e fica de orelha em pé, escutando a casa: a mesma sombra com a cabeça
// alta, o focinho para a esquerda e as orelhas para a frente (as duas poses se revezam no CSS).
const SHADOW_ALERT = 'M118 282L120 262Q114 250 116 238Q116 226 114 216L108 214L102 214L101 210L106 204Q108 198 114 196Q114 190 114 184L118 190Q124 188 128 190L132 184L132 194Q136 200 132 208Q138 222 138 238Q140 252 134 262L136 282H130L128 266H124L124 282Z'
const SHADOW_ALERT_WHISKERS = 'M104 208l-9 -2M104 210l-9 2M105 212l-7 4'
const SHADOW_ALERT_EARS = 'M114.6 186L117.4 190.2L115.2 191ZM131.2 187L131.4 192.6L129 191Z'
// As patas da frente recolhidas junto ao peito na pose alerta, e a de cá ainda no caixilho na lambida.
const SHADOW_ALERT_PAWS = 'M118 224Q112 228 112 234M124 226Q120 230 120 236'
// O andon de perto: os quatro pés, as costelas de madeira dos painéis de papel e a porta corrediça por onde se põe o
// óleo; e as gotas de óleo que pingam da língua.
const ANDON_FEET = 'M84 284v3M108 284v3M90 284v2M102 284v2'
const ANDON_RIBS = 'M96 248V284M84 259H108'
const ANDON_DOOR = 'M98 250H106V268H98Z'
const OIL_DROPS = [[95, 238], [97, 242]]
// Pedaços de papel do shōji que voam quando ela o atravessa: de onde saem, deslocamento e giro.
const SCRAPS = [[130, 240, -40, -30, 200], [138, 250, 30, -50, -160], [124, 262, -50, 10, 120], [146, 236, 60, -20, -220], [134, 270, 40, 30, 90], [120, 248, -30, -60, 260], [142, 258, 70, 10, -120]]
// As ripas da grade do shōji (kumiko) que ela parte ao atravessar: mais pesadas que o papel, caem mais perto.
const SPLINTERS = [[128, 232, -26, 50, 160], [140, 244, 34, 48, -120], [122, 256, -36, 36, 80], [148, 262, 44, 30, -200], [134, 226, 10, 56, 240]]
// Poeira que sobe do chão onde ela pousa no fim do salto.
const LANDING = [[-30, -6, 7], [-14, -10, 9], [0, -12, 10], [16, -10, 9], [32, -6, 7]]

// Feridas que se somam a cada ponto de vida perdido, além das de cada faixa: a briga deixa marca nova a cada golpe.
// at é a fração da vida perdida em que ela aparece; cada lista fica na parte do corpo em que é desenhada.
type Mark = 'cut' | 'gash' | 'bite' | 'bruise' | 'bald' | 'mud' | 'hole' | 'scab' | 'tear'
type Wound = { at: number; d: string; mark: Mark }
const wound = (k: number, d: string, mark: Mark): Wound => ({ at: (k + 1) / 13, d, mark })
// Mordida desenhada como pontos: traço de comprimento quase zero com ponta redonda.
const HEAD_WOUNDS = [
  wound(0, 'M304 126l8 -4M306 131l8 -4', 'cut'),
  wound(3, 'M276.4 123.6l1.6 3.4M277.6 127.2l-.4 2.6', 'cut'),
  wound(6, 'M268 104C268 98 276 96 281 100C283 105 279 110 272 110C269 109 268 107 268 104Z', 'bruise'),
  wound(9, 'M320 96h.1M326 94h.1M321.4 102h.1M327.4 100h.1', 'bite'),
  wound(0.5, 'M296 128l6 3', 'cut'),
  wound(3.5, 'M276 121.4q1 1 0 2', 'cut'),
  // A pálpebra inchada da pancada.
  wound(6.5, 'M296 102C300 100 304 103 302 107C299 108 296 106 296 102Z', 'bruise'),
  wound(9.5, 'M272 103l2 2', 'scab'),
]
const TORSO_WOUNDS = [
  wound(1, 'M338 150h.1M346 147h.1M340 158h.1M348 155h.1', 'bite'),
  wound(4, 'M300 170l10 8M302 163l10 8M305 157l9 7', 'cut'),
  wound(7, 'M364 174C370 170 378 176 376 184C372 190 364 188 362 182C361 178 362 176 364 174Z', 'bald'),
  wound(10, 'M334 206Q347 216 360 212', 'gash'),
  wound(1.5, 'M352 166l-4 10M357 168l-4 10', 'cut'),
  // A ferida velha da lombar, que reabre.
  wound(4.5, 'M372 206C376 204 380 208 378 212C375 214 371 212 372 206Z', 'scab'),
  wound(7.5, 'M302 236C308 232 316 236 314 242C308 246 300 242 302 236Z', 'mud'),
  wound(10.5, 'M318 190l6 -8M322 194l6 -8', 'cut'),
]
const THIGH_WOUNDS = [
  wound(2, 'M332 238l6 4M331 243l6 3', 'cut'),
  wound(8, 'M330 250C336 244 348 248 350 256C344 262 334 260 330 250Z', 'mud'),
  wound(5.5, 'M356 244h.1M362 240h.1M360 250h.1', 'bite'),
  wound(10, 'M346 222l5 4M344 227l5 4', 'cut'),
]
const ARM_WOUNDS = [
  wound(5, 'M310 200l-5 5M312 205l-5 5', 'cut'),
  wound(2.5, 'M300 214h.1M304 216h.1', 'bite'),
  wound(7.5, 'M304 206C307 204 311 206 310 209C308 211 305 210 304 206Z', 'bruise'),
  wound(9.5, 'M314 194l-4 3', 'scab'),
]
// Onde o pano rasga (o mesmo ponto do 'tear' de CLOTH_WOUNDS), a aba solta bate no vento.
const CLOTH_FLAP = [0, 1, 0, -1, 0].map((w) => `M300 94L${num(296 + w * 1.4)} ${num(101 + w * 0.6)}L${num(304 + w)} ${num(99 - w * 0.4)}Z`)
const CLOTH_FLAP_AT = wound(8.5, '', 'tear').at
// Pontas do tenugui encharcado: as gotas descem pelo pano e pingam.
const CLOTH_DRIPS = [[287, 167, 0], [315, 171, 0.7]]
const CLOTH_WOUNDS = [wound(8.5, 'M290 98l10 -4M312 90l6 4', 'tear'), wound(11, 'M300 92C302 90 305 91 305 94C304 96 301 96 300 92ZM324 106C326 104 329 105 329 108C327 110 324 109 324 106Z', 'hole')]
const MARK: Record<Mark, SVGProps<SVGPathElement>> = {
  cut: { fill: 'none', stroke: BLOOD, strokeWidth: 1, strokeLinecap: 'round' },
  gash: { fill: 'none', stroke: BLOOD, strokeWidth: 2.4, strokeLinecap: 'round' },
  bite: { fill: 'none', stroke: BLOOD, strokeWidth: 1.8, strokeLinecap: 'round' },
  bruise: { fill: '#4A2848', opacity: 0.35 },
  bald: { fill: '#C8A89A', stroke: EDGE, strokeWidth: 0.4 },
  mud: { fill: '#6A5A40', opacity: 0.5 },
  hole: { fill: '#14100C', stroke: '#8AA0C8', strokeWidth: 0.4 },
  scab: { fill: 'none', stroke: '#4A1810', strokeWidth: 1.6, strokeLinecap: 'round' },
  tear: { fill: 'none', stroke: '#0A1428', strokeWidth: 1.2, strokeLinecap: 'round' },
}
function Scars({ list, lost }: { list: Wound[]; lost: number }) {
  return <>{list.filter((w) => lost >= w.at).map((w) => <path key={w.at} d={w.d} {...MARK[w.mark]} />)}</>
}

// Segundo golpe, alternado com a água: o patrão sai com a vassoura de sorgo (hōki) e varre de baixo contra as pernas
// dela. O cabo de bambu com os nós, as amarras de corda e o leque de palha, e os fios que se soltam no golpe.
const BROOM_HANDLE = 'M176 128L262 208'
const BROOM_NODES = 'M197 151l3 -3M219 171l3 -3M241 191l3 -3'
const BROOM_HEAD = 'M258 202L272 210L320 240L322 254L304 260L288 254Z'
const BROOM_TIES = 'M258 204l6.4 -6.8M263 209l6.4 -6.8M268 214l6.4 -6.8'
// A vassoura (hōki) é de sorgo (morokoshi): as pontas guardam os grãos que sobraram da panícula.
const BROOM_SEEDS: Pt[] = samples(10).flatMap((u, i) => [[290 + u * 32 + noise(i + 680) * 2, 256 - u * 12 + noise(i + 700) * 2], [288 + u * 32, 253 - u * 12]])
const BROOM_STRAWS = samples(10).map((u) => `M${num(262 + u * 12)} ${num(214 - u * 8)}L${num(290 + u * 32)} ${num(256 - u * 12)}`).join('')
const STRAWS = [[-20, -30, 120], [10, -40, -80], [30, -16, 200], [-30, -10, -140], [20, 10, 60], [-6, -46, 300]]

// Segundo ataque, alternado com a patada: o bote (tobikakari). Ela se agacha, salta com as duas patas à frente e as
// caudas eriçadas, mia rouco (o "nyāo" de briga, boca escancarada) e, ao cair, as garras riscam a terra à frente.
const YOWL = 'M264 116Q273 112 286 118Q288 130 279 139Q267 140 262 128Z'
const YOWL_TONGUE = 'M266 132Q274 127 282 131Q279 138 270 138Z'
const YOWL_PALATE = 'M268 118.6Q275 116.6 283 120.4'
// A água da concha deixa o peito encharcado: a mancha escura e o pelo em pontas grudadas.
// A vassoura varre de baixo e deixa a terra no pelo da canela e da coxa.
const DUST_SMEAR = 'M318 252C326 246 342 250 346 260C342 268 326 268 318 252Z'
const DUST_SMEAR_GRAINS: Pt[] = [[322, 256], [330, 252], [338, 262], [342, 256], [328, 262]]
const WET_PATCH = 'M286 176C292 166 306 166 312 176C316 186 310 198 298 198C288 196 282 186 286 176Z'
const WET_PATCH_HAIRS = 'M290 196l-1 4M296 198l0 4M302 197l1 4M308 193l2 3'
const CLODS = [[208, 297, 1.4], [252, 296, 1.1], [246, 299, 0.8], [212, 300, 0.9]]
const RAKES = [0, 1, 2, 3].map((k) => `M${214 + k * 6} 297Q${224 + k * 6} ${293 - k} ${236 + k * 6} 296`)
const KICKUP = [[-18, -8, 8], [0, -12, 10], [18, -8, 8]]

// Pelo dos membros: a franja da borda de trás do braço, do antebraço e da canela, e os fios curtos que descem neles.
const [UPPER_BACK] = taperEdges(SHOULDER, ELBOW, 11, 7.6)
const [FOREARM_BACK, FOREARM_FRONT] = taperEdges(ELBOW, WRIST, 7.6, 5.6)
const [SHIN_BACK, SHIN_FRONT] = taperEdges(KNEE, ANKLE, 10, 6.6)
// Só os fios soltos: a faixa da franja, num membro reto, vira uma tábua de pontas quadradas ao lado dele. As duas
// bordas correm de a para b, então a normal de fora de uma é a de dentro da outra.
const limbFringe = (back: Pt[], front: Pt[], count: number, size: number, seed: number) =>
  fringe([back], count, size, 1, 1, seed).wisps + fringe([front], count, size, -1, 1, seed + 1).wisps
const UPPER_FRINGE = fringe([UPPER_BACK], 10, 3, 1, 1, 81).wisps
const FOREARM_FRINGE = limbFringe(FOREARM_BACK, FOREARM_FRONT, 9, 2.4, 83)
const SHIN_FRINGE = limbFringe(SHIN_BACK, SHIN_FRONT, 10, 3, 85)
const FOREARM_FUR = furStrokes(290, 186, 324, 228, 3, () => 115, 87)
const SHIN_FUR = furStrokes(316, 254, 362, 296, 3.5, () => 70, 89)
// Luar na borda de cima da coxa e do braço, que vem de trás.
const THIGH_RIM = 'M362 213C374 215 383 226 382 240'
const ARM_RIM = 'M330 156Q326 174 322 190'

// Olho de perto: as fibras da íris em volta da pupila, o anel escuro da borda (limbo) e a pálpebra que pisca; e a
// névoa azulada do cristalino de gato velho (esclerose nuclear), que não cega mas acinzenta o olhar.
const IRIS_FIBERS = samples(14).slice(0, -1).map((u) => {
  const a = u * Math.PI * 2
  return `M${num(290.6 + Math.cos(a) * 1.6)} ${num(106.6 + Math.sin(a) * 2.2)}L${num(290.6 + Math.cos(a) * 5)} ${num(106.6 + Math.sin(a) * 4)}`
}).join('')
const LENS_HAZE = 'M287 106.6a3.6 2.6 0 1 0 7.2 0a3.6 2.6 0 1 0 -7.2 0Z'
// Dentes da frente miúdos entre as presas, no chiado e no miado, e o sulco no meio da língua.
// Falta um incisivo, caído com a idade: a fileira tem um vão.
const INCISORS = 'M271 118.6l.6 1.2l.6 -1.2l.6 1.2l.6 -1.2M274.6 118.6l.6 1.2l.6 -1.2l.6 1.2l.6 -1.2'
const TONGUE_GROOVE = 'M274 127q.6 3 -.6 6'
// Garra de gata velha: grossa e curvada demais, que já não se recolhe inteira e aparece na ponta dos dedos.
const OLD_CLAWS = BEANS.map(([x, y]) => `M${x - 0.3} ${y + 1.6}q.4 1.4 1.2 1.8`).join('')
// O sabugo (a parte viva, rosada) na raiz de cada garra de fora.
const CLAW_QUICKS = BEANS.map(([x, y]) => `M${x - 0.2} ${y + 1.8}q.2 1.2 .8 1.8`).join('')
// Céu da boca com as cristas (rugas palatinas) e os pré-molares de baixo, no chiado e no miado.
const RUGAE = 'M270 119.4q4 -1 8 .2M271 120.8q3.6 -.8 7 .2M272 122.2q3 -.6 5.6 .2'
const PREMOLARS = 'M274.6 134.6l.8 -1.8l.8 1.8M277.4 134l.8 -1.8l.8 1.8'

// Terceiro ataque: o espectro do bakeneko. Atrás dela se ergue a cabeça enorme e fumacenta do gato-monstro, de frente,
// com os olhos acesos e a boca escancarada, como nas gravuras de Kuniyoshi do gato-bruxa do Tōkaidō (onde os gatos
// dançam de tenugui na cabeça): é a forma verdadeira da gata velha que se mostra por um instante.
const SPECTER = 'M230 140C224 100 236 66 262 50L250 6L296 40C312 36 328 36 344 40L390 6L378 50C404 66 416 100 410 140C404 182 368 212 320 214C272 212 236 182 230 140Z'
const SPECTER_EARS = 'M258 46L254 18L286 40ZM382 46L386 18L354 40Z'
const SPECTER_EYES = 'M262 104Q280 88 300 100Q282 118 262 104ZM378 104Q360 88 340 100Q358 118 378 104Z'
const SPECTER_NOSE = 'M310 128L330 128L320 140Z'
const SPECTER_MOUTH = 'M284 150Q320 142 356 150Q352 196 320 204Q288 196 284 150Z'
const SPECTER_TONGUE = 'M298 180Q320 168 342 180Q336 198 320 200Q304 198 298 180Z'
const SPECTER_FANGS = 'M292 152l4 20l6 -18ZM348 152l-4 20l-6 -18ZM300 196l3 -12l4 11ZM340 196l-3 -12l-4 11Z'
const SPECTER_WHISKERS = 'M300 138Q260 126 214 130M300 144Q258 146 210 158M302 150Q264 164 226 184M340 138Q380 126 426 130M340 144Q382 146 430 158M338 150Q376 164 414 184'
const SPECTER_STRIPES = 'M306 52q2 14 0 26M320 48v30M334 52q-2 14 0 26M246 112q10 4 16 0M394 112q-10 4 -16 0M244 124q10 2 18 -2M396 124q-10 2 -18 -2'
const SPECTER_CHEEKS = 'M232 150l-12 8l14 0M236 166l-10 10l14 -4M408 150l12 8l-14 0M404 166l10 10l-14 -4'
// Fogos-fátuos (onibi) que rondam o espectro.
const ONIBI: Pt[] = [[214, 80], [430, 70], [222, 196], [418, 190]]

// Terceiro golpe: o aprendiz atira o tamanco (geta) nela. De lado: a tábua de madeira, os dois dentes (ha) e a tira
// vermelha (hanao) com o nó da frente; e o galo (tankobu) que fica na cabeça por um instante.
const GETA_BOARD = 'M-15 -3H15Q16 -3 16 -1V2H-16V-1Q-16 -3 -15 -3Z'
const GETA_TEETH = 'M-11 2V10H-6V2ZM6 2V10H11V2Z'
const GETA_GRAIN = 'M-13 -1H12M-12 1H13'
const GETA_HANAO = 'M-11 -3Q0 -13 11 -3'
const GETA_WEAR = 'M-11 9.4L-6 8.2M6 9.4L11 8.2'
const GETA_TSUBO = 'M-1 -10.4h2v2.2h-2Z'
const BUMP = 'M300 84C300 78 308 76 310 82C312 86 306 89 302 88C300 87 300 86 300 84Z'

// O tenugui que voa do varal ao acordar, com as bolinhas do shibori e os fios das pontas.
const FLY_DOTS = Array.from({ length: 12 }, (_, k): Pt => [263 + noise(k + 140) * 16, 229 + noise(k + 160) * 30])
// Faíscas da hitodama.
const SPARKS = [[-6, 6], [5, 10], [-2, 16], [7, 3]]
// Água que escorre pelo peito depois da concha.
const RUNS = [[300, 182, 0, 26], [306, 190, 0, 30], [296, 198, 0, 22], [310, 204, 0, 18]]
// Pelo de muda de outono que se solta do dorso da gata velha e vai com o vento.
const SHED = [[372, 170, 60, -30], [366, 196, 80, -10], [378, 214, 50, -40]]

// Sombra no shōji, o resto da lenda: no cabide de toalhas (tenugui-kake) ao lado do andon pende o tenugui; ela se
// estica na ponta dos pés para puxá-lo, amarra-o na cabeça e dança com a pata erguida, e tudo recomeça.
const TOWEL_RACK = 'M66 282V196M60 196H100M60 282H72'
const RACK_TOWEL = 'M76 197H94V222Q85 224 76 222Z'
const SHADOW_REACH = 'M118 282L120 262Q114 250 116 238Q116 226 114 214L108 212L102 212L101 208L106 202Q108 196 114 194Q114 188 114 182L118 188Q124 186 128 188L132 182L132 192Q136 198 132 206Q138 222 138 238Q140 252 134 262L136 284H130L128 268H124L124 284Z'
const SHADOW_REACH_ARM = 'M118 222Q104 210 96 200'
// Na contraluz o pano só aparece pelo contorno: ele cobre as orelhas, enche o vão entre elas como um capuz e deixa as
// pontas do nó penduradas sob o queixo.
const SHADOW_HOKKAMURI = 'M105 206Q106 194 112 186L115 183Q123 187 132 183L134 186Q138 196 134 210Q126 204 116 204Z'
const SHADOW_KNOT = 'M110 213Q106 221 100 225M112 214Q112 222 109 229'
const SHADOW_DANCE_ARMS = 'M126 226Q134 222 140 212'
const SHADOW_WAVE_ARM = 'M118 226Q102 222 97 208'

// Sinais de gata velha, de dez anos ou mais (a idade em que, no Edo, se dizia que a gata vira nekomata):
// manchas escuras na íris (melanose, comum nas tigradas idosas); o pelo grisalho que gela a sobrancelha e a bochecha;
// tártaro amarelando a base dos caninos e a gengiva avermelhada; cicatrizes velhas, sem pelo, das brigas de rua.
const IRIS_FRECKLES = [[287.6, 105.6, 0.45], [293.8, 104.2, 0.35], [295, 107.4, 0.4], [289.4, 108.6, 0.3]]
const frost = (x0: number, y0: number, w: number, h: number, count: number, seed: number) =>
  Array.from({ length: count }, (_, k) => {
    const [x, y] = [x0 + noise(seed + k) * w, y0 + noise(seed + k + 40) * h]
    return `M${num(x)} ${num(y)}l${num(-1 - noise(seed + k + 80))} ${num(0.6 + noise(seed + k + 90) * 0.6)}`
  }).join('')
const GRIZZLE = frost(282, 95, 18, 5, 16, 300) + frost(284, 112.6, 14, 5, 12, 360) + frost(272, 99, 8, 8, 8, 420)
const OLD_SCARS = 'M273.6 99.6l2.4 4.2M306 110.6l5.4 -1.8M319 118.4l3.4 3'
const TARTAR = 'M268.2 119.2h2.4M280.2 120.2h2.4'
const GUM = 'M267.6 118.4Q274 117.2 283 119.6'
// Couro do nariz em calçamento miúdo, o sulco (filtro) que desce dele até o lábio, os bigodes do queixo e os da
// bochecha (genais), mais curtos, atrás do coxim.
const NOSE_TEXTURE: Pt[] = [[268, 111.2], [269.4, 110.8], [270.8, 111.4], [268.8, 112.4], [270.2, 112.6], [271.4, 112.2]]
const PHILTRUM = 'M269.4 114.8Q269.6 116 269 117'
const CHIN_WHISKERS = 'M286 142q-1 3 -3 5M289 143q0 3 -1 6M292 143q1 3 1 5'
const GENAL = 'M302 128Q312 132 320 140M301 131Q309 137 314 146'
// As dobras de cartilagem no fundo da orelha, perto da entrada do canal.
const EAR_FOLDS = 'M324 90q4 -4 9 -4M326 86q3 -3 7 -3'
// Janela do shōji refletida no olho, ao lado do brilho da lua.
const WINDOW_GLINT = 'M287.2 104.2h1.4v1.2h-1.4ZM288.8 104.2h1.4v1.2h-1.4Z'
// Lambida nos beiços: a ponta da língua sai e se curva para o nariz.
const LIP_LICK = 'M267 119.6Q263.6 118.6 263.4 116.4Q265.6 115.6 267.6 117.6Z'
// Orvalho da madrugada nos bigodes, na derrota ao amanhecer.
const WHISKER_DEW = [[257.6, 116.1, 0.7], [262.4, 129, 0.6], [261, 123, 0.7], [260, 113.8, 0.5]]

// Corpo: os "colares" quebrados da tigrada no peito, os "botões do colete" na barriga, o osso do quadril que aparece na
// gata magra e, na lombar que ela já não alcança para se lamber, os nós de pelo e a caspa.
const NECKLACES = 'M298 152Q306 156 316 152M296 166Q306 172 318 166'
const VEST_BUTTONS = [[304, 204, 1.6], [302, 216, 1.4], [306, 226, 1.2]]
const HIP_BONE = 'M356 214Q362 210 368 214'
const MATS = [[364, 196], [370, 204], [361, 208], [372, 192]].map(([x, y]) => `M${x} ${y}q2 -3 4 0q1 2 -1 3q-2 1 -3 -1Z`).join('')
const DANDRUFF = Array.from({ length: 14 }, (_, k): Pt => [358 + noise(k + 500) * 18, 188 + noise(k + 520) * 24])
// O repartido do pelo onde a cauda se divide em duas.
const SPLIT_SEAM = 'M370 222Q376 225 382 226'
// Almofadas suadas: o gato sua pelas patas quando se cansa ou se assusta.
const PAD_SHEEN = BEANS.map(([x, y]) => `M${x - 0.6} ${y - 0.8}q.6 -.4 1.2 0`).join('') + 'M-2 6.6q2 -1 4 0'

// Isca: o óleo do andon era o de sardinha, barato, e é por isso que os gatos o lambiam (daí a fama do bakeneko). A luz
// também atrai a mariposa, que ronda a chama e joga no papel uma sombra muito maior que ela.
const MOTH = 'M0 0L-3 -2.4L-2.4 .4L-3 2.2ZM0 0L3 -2.4L2.4 .4L3 2.2Z'
const MOTH_BODY = 'M0 -1.4V1.8'

// Quarto golpe: o harae. Um sacerdote agita o ōnusa (o bastão de purificação) diante dela no "esquerda, direita,
// esquerda" do rito: a haste de madeira branca, a faixa de papel que prende o maço, as tiras de shide cortadas em
// zigue-zague e os fios de cânhamo (asa); o miasma do bakeneko sai do corpo em fumaça e se desfaz.
const ONUSA_STICK = 'M228 214L228 140'
const ONUSA_BAND = 'M225 142h6v4h-6Z'
// As shide são tiras dobradas em zigue-zague (2.2 de largura); no golpe cada dobra desvia mais que a de cima.
const shide = (k: number, swing: number) => {
  const x = 218 + k * 2.6
  const step = 6 + noise(k + 600) * 2.4
  const fold = (j: number) => x + swing * j * j * 0.6
  const y = (j: number) => 144 + j * step
  const list: Pt[] = [[x, 144], [x + 2.2, 144], [fold(1) + 2.2, y(1)], [fold(1), y(1)], [fold(2), y(2)], [fold(2) + 2.2, y(2)], [fold(3) + 2.2, y(3)], [fold(3), y(3)], [fold(3.8) - 0.2, y(3.8)]]
  return list.map((p, i) => `${i ? 'L' : 'M'}${pt(p)}`).join('')
}
const SHIDE_FILMS = Array.from({ length: 8 }, (_, k) => [0, 1, 0, -1, 0].map((w) => shide(k, w * (0.8 + noise(k + 640) * 0.6))))
const ASA = 'M228 144q-4 12 -8 26M228 144q-1 14 -3 28M228 144q2 13 3 27M228 144q4 12 8 24'
const PURGE = [[330, 150, 0], [350, 170, 1], [316, 182, 2], [362, 196, 3]]
const PURGE_WISP = 'M0 0q-4 -8 0 -16q4 -8 0 -16'
// O sacerdote lança junto o sal da purificação (kiyome no shio): grãos que voam do ōnusa para ela e quicam no pelo.
const SALT = Array.from({ length: 12 }, (_, k) => ({ x: num(226 + noise(k + 980) * 10), y: num(150 + noise(k + 1000) * 40), dx: num(60 + noise(k + 1020) * 50), dy: num(-10 + noise(k + 1040) * 30) }))
const BLESSING: Pt[] = [[232, 150], [246, 132], [252, 162], [226, 176], [240, 190]]

// Quarto ataque: o golpe de tenugui do odori. Ela chicoteia as pontas do pano como no leque da dança e o rastro do
// índigo fica no ar.
const WHIP_SPRAY = [[-30, -10, 0.8], [-36, 2, 0.6], [-26, 10, 0.7], [-40, -4, 0.5], [-22, -16, 0.6], [-32, 16, 0.5]]
const WHIP_TRAIL = 'M298 150Q274 150 256 138M300 156Q274 162 250 154M302 162Q278 174 254 170'

// A amiga do lado de fora: só os olhos acesos no escuro, rente ao chão, quando ela ergue a cabeça e escuta. Na lenda de
// Totsuka os gatos chamavam a gata da loja, que não podia faltar à dança.
const FRIEND_EYES = 'M158.6 296.4Q160 295.2 161.4 296.4Q160 297.4 158.6 296.4ZM164 296.2Q165.4 295 166.8 296.2Q165.4 297.2 164 296.2Z'
const FRIEND_WHISKERS = 'M158 297l-5 -1.4M158 298l-5 .8M167.4 297l5 -1.4M167.4 298l5 .8'
const FRIEND_TAIL = 'M171 301Q177 296 175 289Q174 286 176 284'
const FRIEND_EARS = 'M157 293L158.4 289.6L160.6 292.6ZM165.4 292.4L167.6 289.4L168.8 292.8Z'

// Na troca de estágio o pano rasga mais um pouco e solta fios.
const CLOTH_THREADS = [[300, 92, -14, -18, 160], [306, 90, 6, -24, -120], [296, 96, -20, -6, 90]]
// Ofegante (estágio 3), a baba escorre da boca aberta; poeira que a vassoura levanta no chão.
const DROOL = 'M270.6 129.4q.4 3.6 -.2 6.6'
const BROOM_DUST = [[300, 296, 6], [316, 292, 8], [332, 296, 5]]
// Contraluz da lua na orelha de perto: a cartilagem fina brilha rosada na borda.
const EAR_GLOW = 'M336.4 64C338.6 74 338.6 86 335.4 95'

const STUCK_STRAWS = 'M318 236l6 3M330 262l5 -2M304 214l7 1M344 224l4 4'
// O ofuda: tira de papel com o selo vermelho e a fórmula dos onmyōji, 急急如律令 ("depressa, cumpra-se a lei"), escrita
// de cima para baixo.
const OFUDA = 'M-5 -14H5V14H-5Z'
const OFUDA_CHARS = ['急', '急', '如', '律', '令']
const OFUDA_GLUE = 'M-4.6 -12.6q-.8 -1 0 -1.6M4.6 10.4q1 1 .2 1.8M-4.4 8.6q-1 .6 -.6 1.6'
const OFUDA_SEAL = 'M-2.6 8.4h5.2v4h-5.2Z'

// Os bigodes finos que nascem de cada ponto das fileiras do coxim: as de cima saem retas, as de baixo caem.
const FINE_WHISKERS = WHISKER_DOTS.map(([x, y], i) => {
  const row = Math.floor(i / 3)
  return `M${x} ${y}Q${num(x - 14)} ${num(y - 2 + row * 2)} ${num(x - 26 - noise(i + 700) * 8)} ${num(y - 2 + row * 5 + noise(i + 720) * 3)}`
}).join('')
// Cílios curtos da pálpebra de cima, que o gato tem (e não na de baixo).
const LASHES = 'M287.8 104.9l-.6 -1.4M290.5 104l0 -1.5M293.4 104l.7 -1.3'
// As dobras do nó do tenugui sob o queixo.
const KNOT_FOLDS = 'M302 142q4 2 8 0M301 145q4 2 8 -1M304 139.4q1 4 0 8'
// Uma garra quebrada na briga (estágio 2 em diante): o toco e a lasca.
const BROKEN_CLAW = 'M1.2 18.8l.6 1.2M2.4 18.6l.8 .4'

// As patas do espectro, enormes, agarradas dos dois lados como na gravura do gato-bruxa.
const SPECTER_PAWS = 'M226 196C214 186 214 170 228 168C238 166 246 176 244 190ZM414 196C426 186 426 170 412 168C402 166 394 176 396 190Z'
const SPECTER_CLAWS = 'M218 176l-8 -6M222 170l-6 -9M230 167l-2 -10M422 176l8 -6M418 170l6 -9M410 167l2 -10'
const SPECTER_TOES = 'M224 178q4 2 6 8M232 172q3 3 3 9M416 178q-4 2 -6 8M408 172q-3 3 -3 9'

// Na isca, no ataque, os olhos dela acendem através do papel, onde estiver a cabeça em cada pose.
const shadowEye = ([x, y]: Pt) => `M${x - 3} ${y}q3 -2 6 0q-3 1.6 -6 0Z`
const SHADOW_EYES = { lick: shadowEye([110, 214]), alert: shadowEye([113, 201]), reach: shadowEye([113, 199]) }
// Quinta pose da sombra: com a cabeça baixa, ela lambe a pata e lava a cara. "Gato lavando a cara, vem chuva", diz o
// provérbio (neko ga kao wo arau to ame).
const SHADOW_WASH_ARM = 'M118 230Q108 228 106 216'
// Afiando as unhas (tsume-togi) no poste do cabide: de pé, inclinada para ele, as duas patas arranhando para baixo, e
// as lascas que caem da madeira.
const SHADOW_CLAW_ARMS = ['M118 222Q98 210 76 202', 'M120 228Q100 220 78 212']
const SHADOW_CLAW_TIPS = 'M76 202l-3 -2M76 202l-3 1M78 212l-3 -2M78 212l-3 1'
const SHADOW_SPLINTERS = [[70, 212], [72, 222], [69, 232]]

// As papilas da língua do gato, espinhos de queratina virados para a garganta, que fazem dela uma escova.
const PAPILLAE: Pt[] = [[270.6, 129.4], [272.8, 128.4], [275, 128], [277.2, 128.4], [272, 130.6], [274.4, 130.2], [276.6, 130.4]]
// As duas caudas do espectro, erguidas atrás da cabeça, com os anéis.
const SPECTER_TAILS = 'M250 200Q206 214 196 168Q190 134 214 112M390 200Q434 214 444 168Q450 134 426 112'
// Sexta pose: visto, ela cai nas quatro patas e sai do papel (na lenda, a gata some depois que o dono a vê dançar).
const FOURS_BODY = 'M96 262Q94 248 108 246Q126 242 140 246Q150 248 150 258Q148 266 136 266H106Q98 266 96 262Z'
const FOURS_HEAD = 'M142 248Q140 238 148 234L150 226L154 232Q158 232 160 234L164 228L164 238Q166 246 158 250Q150 252 142 248Z'
const FOURS_LEGS = 'M104 264L102 284M112 266L114 284M134 266L132 284M142 262L146 284'
const FOURS_TAIL_BASES: Pt[][] = [[[98, 254], [82, 246], [86, 222], [96, 212]], [[98, 258], [78, 254], [74, 232], [80, 222]]]
const FOURS_TAIL_FILMS = FOURS_TAIL_BASES.map((base, k) => samples(TAIL_FRAMES).map((u) => tail(base, 0.6, u + k * 0.5, 2, 1.6).body))

const STEAM = [[330, 262], [356, 256], [384, 262], [408, 270]]
const DRIPS = [[312, 252, 0], [326, 260, 0.5], [300, 236, 1.1]]
const EAR_VEINS = 'M330 90Q331 80 334 70M332 92Q334 84 336 76M333 80l2 -2'
// O tenugui é da loja de shoyu: uma mancha velha do molho que não saiu na lavagem.
const SOY_STAIN = 'M306 100C309 98 313 100 312 103C311 106 307 106 306 103Z'

// O espectro como o gato-bruxa da estação de Okabe nas gravuras de Kuniyoshi: a cabeça enorme de tenugui amarrado e,
// dos lados, dois gatos de pé dançando com o pano na cabeça.
const SPECTER_HOOD = 'M236 96C240 52 282 30 320 30C358 30 400 52 404 96C392 80 360 66 320 66C280 66 248 80 236 96Z'
const SPECTER_HOOD_DOTS: Pt[] = Array.from({ length: 16 }, (_, k) => [252 + noise(k + 800) * 136, 40 + noise(k + 820) * 36])
// O nó do tenugui do espectro, amarrado sob o queixo enorme.
const SPECTER_HOOD_KNOT = 'M306 196Q320 188 334 196L340 214Q330 206 320 210Q310 206 300 214Z'
const SPECTER_DANCERS = [-1, 1].map((side) => {
  const x = 320 + side * 128
  return `M${x - 6} 214L${x - 4} 196Q${x - 8} 186 ${x - 4} 176L${x - 7} 166L${x - 2} 170Q${x} 168 ${x + 2} 170L${x + 7} 166L${x + 4} 176Q${x + 8} 186 ${x + 4} 196L${x + 6} 214Z`
}).join('')
const SPECTER_DANCER_ARMS = [-1, 1].map((side) => {
  const x = 320 + side * 128
  return `M${x - 4} 184Q${x - 12} 178 ${x - 14} 168M${x + 4} 186Q${x + 12} 188 ${x + 14} 194`
}).join('')
const SPECTER_DANCER_WHISKERS = [-1, 1].map((side) => `M${320 + side * 128 - 2} 176l-7 -1M${320 + side * 128 - 2} 177.4l-7 1M${320 + side * 128 + 2} 176l7 -1M${320 + side * 128 + 2} 177.4l7 1`).join('')
const SPECTER_DANCER_CLOTHS = [-1, 1].map((side) => {
  const x = 320 + side * 128
  return `M${x - 7} 172Q${x} 162 ${x + 7} 172Q${x} 168 ${x - 7} 172Z`
}).join('')

// Pelo ralo diante da orelha, entre o olho e a orelha: normal no gato (alopecia pré-auricular), mais visível na velha.
const PREAURICULAR = 'M304 98C308 94 314 96 314 101C312 105 306 104 304 98Z'

// Ao cair de faixa, ela reage uma vez: molhada, sacode a cabeça e espirra água (75%); o tenugui rasga e um retalho cai
// com tufos de pelo (50%); as caudas desabam no chão e levantam poeira (25%).
const SHAKE_DROPS = Array.from({ length: 14 }, (_, k) => {
  const a = (k / 14) * 2 * Math.PI
  const r = 26 + noise(k + 900) * 22
  return { x: num(300 + Math.cos(a) * 18), y: num(112 + Math.sin(a) * 16), dx: num(Math.cos(a) * r), dy: num(Math.sin(a) * r - 6), size: num(0.7 + noise(k + 920) * 0.9) }
})
const SCRAP = 'M332 130L339 131.6L337.4 137.4L331 135.6Z'
const SCRAP_FRAY = 'M337.4 137.4l.6 1.6M335 136.8l0 1.8M332.6 136.2l-.6 1.6'
const FALL_TUFTS = [[320, 160, -14], [346, 176, 10], [310, 196, -6]]
const TAIL_LANDINGS = [[448, 296], [480, 298], [414, 292], [326, 300], [352, 300]]
// Derrotada, ela cai de costas: a poeira sobe ao longo do corpo, das costas à cauda.
// Onde ela para e marca o compasso, o capim fica amassado (os dois pontos de parada do passeio).
const TRAMPLED = [243, 337]
const FALL_DUST = [[310, 300], [350, 302], [392, 302], [436, 300], [470, 300]]

// No chiado ela cospe: gotículas que saem da boca aberta.
const SPIT = [[-14, -4, 0.5], [-18, 2, 0.4], [-11, 6, 0.6], [-20, -8, 0.3], [-16, 9, 0.35]]

type Entry = 'still' | 'wake' | 'sleep'
// A isca também reage à batalha: no golpe a sombra se encolhe e a chama se abaixa; no ataque ela cresce no papel até
// o alto do shōji, como a sombra do bakeneko no teatro, e volta.
function Shadow({ entry, event }: { entry: Entry; event: ArtProps['event'] }) {
  const def = useDef()
  return (
    <g className={`neko-lure ${entry}`}>
      {/* O papel do shōji entre o noren e o peitoril: a sombra fica nele (e não passa por cima do noren, que pende do
          lado de fora). A escala vai num grupo sem classe: o transform-origin do CSS também valeria para o atributo. */}
      <clipPath id={def.id('neko-paper')}><path d="M64 212H172V284H64Z" /></clipPath>
      <g clipPath={def.url('neko-paper')}>
        <g transform="translate(126 284) scale(.7) translate(-126 -284)">
          <g className="neko-shadow" opacity={0.78}>
            <path d={ANDON} fill="none" stroke="#5A3214" strokeWidth={1.6} opacity={0.5} />
            <path d={ANDON_RIBS} fill="none" stroke="#5A3214" strokeWidth={0.6} opacity={0.4} />
            <path d={ANDON_DOOR} fill="none" stroke="#5A3214" strokeWidth={0.8} opacity={0.45} />
            <path d={ANDON_FEET} stroke="#5A3214" strokeWidth={1.6} opacity={0.5} />
            <ellipse cx="96" cy="234" rx="7" ry="2" fill="#5A3214" opacity={0.5} />
            <path d={WICK} stroke="#5A3214" strokeWidth={0.8} opacity={0.6} />
            <path d={TOWEL_RACK} fill="none" stroke="#4A2410" strokeWidth={2} opacity={0.7} />
            <path className="neko-rack-towel" d={RACK_TOWEL} fill="#4A2410" opacity={0.75} />
            <g key={event?.id} ref={steadyLoops} className={event?.kind}>
              <path className="neko-flicker" d={FLAME} fill="#FFF0C0" opacity={0.9} />
              {SMOKE.map((d, i) => (
                <path key={i} className="neko-smoke" d={d} fill="none" stroke="#3A2A1A" strokeWidth={0.8} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />
              ))}
              {/* A mariposa ronda a chama e a sombra dela, ampliada, bate no papel. */}
              <g className="neko-moth" style={{ transformOrigin: '92px 230px' }}>
                <g transform="translate(100 226) scale(.8)">
                  <path d={MOTH} fill="#D8C8A8" />
                  <path d={MOTH_BODY} stroke="#8A7A5A" strokeWidth={0.8} />
                </g>
              </g>
              <g className="neko-moth" style={{ transformOrigin: '92px 200px' }}>
                <g transform="translate(118 190) scale(3.6)" opacity={0.35}>
                  <path d={MOTH} fill="#3A1A08" />
                  <path d={MOTH_BODY} stroke="#3A1A08" strokeWidth={0.8} />
                </g>
              </g>
              <g className="neko-loom">
                <g className="neko-loom-flicker">
                  <g className="neko-shadow-tails">
                    {SHADOW_TAIL_FILMS.map((frames, i) => <Morph key={i} frames={frames} dur={2.2} fill="#3A1A08" />)}
                  </g>
                  <g className="neko-shadow-a">
                    <g className="neko-lick">
                      <path d={SHADOW_BODY} fill="#3A1A08" />
                      <path className="neko-shadow-tongue" d={SHADOW_TONGUE} fill="none" stroke="#3A1A08" strokeWidth={1.6} strokeLinecap="round" />
                      <circle cx="95.4" cy="234.4" r="0.7" fill="#FFE8A0" opacity={0.6} />
                      <path d={SHADOW_WHISKERS} fill="none" stroke="#3A1A08" strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
                      <path d={SHADOW_PAW} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                      <path d={SHADOW_EAR_GLOW} fill="#9A5A28" opacity={0.7} />
                      <path className="neko-shadow-eye" d={SHADOW_EYES.lick} fill="#E8FF80" filter={def.url('neko-glow')} />
                      {OIL_DROPS.map(([x, y], i) => <circle key={i} className="neko-oil" cx={x} cy={y} r="0.9" fill="#3A1A08" style={{ '--i': i } as CSSProperties} />)}
                    </g>
                  </g>
                  <g className="neko-shadow-b">
                    <path d={SHADOW_ALERT} fill="#3A1A08" />
                    <path d={SHADOW_ALERT_WHISKERS} fill="none" stroke="#3A1A08" strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
                    <path d={SHADOW_ALERT_PAWS} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                    <path d={SHADOW_ALERT_EARS} fill="#9A5A28" opacity={0.7} />
                    <path className="neko-shadow-eye" d={SHADOW_EYES.alert} fill="#E8FF80" filter={def.url('neko-glow')} />
                  </g>
                  <g className="neko-shadow-e">
                    <path d={SHADOW_BODY} fill="#3A1A08" />
                    <path className="neko-shadow-wash" d={SHADOW_WASH_ARM} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                    <circle className="neko-shadow-wash" cx="106" cy="215" r="0.8" fill="#FFE8A0" opacity={0.5} />
                    <path d={SHADOW_EAR_GLOW} fill="#9A5A28" opacity={0.7} />
                    <path className="neko-shadow-eye" d={SHADOW_EYES.lick} fill="#E8FF80" filter={def.url('neko-glow')} />
                  </g>
                  <g className="neko-shadow-g">
                    <g transform="translate(-4 0) rotate(-7 120 282)">
                      <path d={SHADOW_REACH} fill="#3A1A08" />
                      {SHADOW_CLAW_ARMS.map((d, i) => (
                        <g key={i} className="neko-shadow-claw" style={{ '--i': i } as CSSProperties}>
                          <path d={d} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                        </g>
                      ))}
                      <path d={SHADOW_CLAW_TIPS} fill="none" stroke="#3A1A08" strokeWidth={0.7} strokeLinecap="round" />
                      <path d={SHADOW_ALERT_WHISKERS} fill="none" stroke="#3A1A08" strokeWidth={0.6} strokeLinecap="round" transform="translate(0 -12)" />
                      <path d={SHADOW_ALERT_EARS} fill="#9A5A28" opacity={0.7} transform="translate(0 -2)" />
                    </g>
                    {SHADOW_SPLINTERS.map(([x, y], i) => (
                      <path key={i} className="neko-shadow-splinter" d={`M${x} ${y}l2 1`} stroke="#3A1A08" strokeWidth={0.8} style={{ '--i': i } as CSSProperties} />
                    ))}
                  </g>
                  <g className="neko-shadow-c">
                    <path d={SHADOW_REACH} fill="#3A1A08" />
                    <path d={SHADOW_REACH_ARM} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                    <path d={SHADOW_ALERT_PAWS.slice(SHADOW_ALERT_PAWS.indexOf('M124'))} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                    <path d={SHADOW_ALERT_EARS} fill="#9A5A28" opacity={0.7} transform="translate(0 -2)" />
                    <path className="neko-shadow-eye" d={SHADOW_EYES.reach} fill="#E8FF80" filter={def.url('neko-glow')} />
                  </g>
                  <g className="neko-shadow-d">
                    <g className="neko-shadow-hop">
                      <path d={SHADOW_ALERT} fill="#3A1A08" />
                      <path d={SHADOW_HOKKAMURI} fill="#3A1A08" />
                      <path d={SHADOW_KNOT} fill="none" stroke="#3A1A08" strokeWidth={2} strokeLinecap="round" />
                      <path d={SHADOW_DANCE_ARMS} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                      <path className="neko-shadow-wave" d={SHADOW_WAVE_ARM} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                      <path className="neko-shadow-eye" d={SHADOW_EYES.alert} fill="#E8FF80" filter={def.url('neko-glow')} />
                    </g>
                  </g>
                  <g className="neko-shadow-f">
                    <g className="neko-shadow-leave">
                      {FOURS_TAIL_FILMS.map((frames, i) => <Morph key={i} frames={frames} dur={1.4} fill="#3A1A08" />)}
                      <path d={FOURS_LEGS} fill="none" stroke="#3A1A08" strokeWidth={4} strokeLinecap="round" />
                      <path d={FOURS_BODY} fill="#3A1A08" />
                      <path d={FOURS_HEAD} fill="#3A1A08" />
                      <path d="M151 228.6L152.4 232.4L150.6 232.6ZM162.8 230L162.9 234L161.6 233.4Z" fill="#9A5A28" opacity={0.5} />
                      <path d="M150 230L151 233.4L149.6 233.6ZM162.4 231L162.6 235L161 234.4Z" fill="#9A5A28" opacity={0.6} />
                    </g>
                  </g>
              </g>
              {/* A chama do andon tremula e a luz no papel tremula junto. */}
              <ellipse className="neko-flicker" cx="96" cy="250" rx="30" ry="36" fill="#FFE8B0" opacity={0.25} transform="translate(126 284) scale(1.25) translate(-126 -284)" />
              </g>
            </g>
          </g>
        </g>
      </g>
      {/* Os olhos da amiga, do lado de fora da loja, rente ao chão. */}
      <g className="neko-friend">
        <path d={FRIEND_EARS} fill="#14100C" />
        <path className="neko-friend-tail" d={FRIEND_TAIL} fill="none" stroke="#14100C" strokeWidth={2.4} strokeLinecap="round" />
        <path d={FRIEND_WHISKERS} fill="none" stroke="#5A4A3A" strokeWidth={0.3} strokeLinecap="round" />
        <path d={FRIEND_EYES} fill="#C8FF80" filter={def.url('neko-glow')} />
        <path className="neko-friend-blink" d={FRIEND_EYES} fill="#D8FF90" />
      </g>
    </g>
  )
}

// Grupo com transformação animada pelo relógio do passeio (SMIL) ou parada no valor dado. O espelhamento troca de lado
// de uma vez (discrete): interpolado, o corpo afinava até virar papel.
function Track({ type, value, values, dur = PERIOD, children }: { type: 'translate' | 'scale' | 'rotate'; value: string; values?: string; dur?: number; children: ReactNode }) {
  return (
    <g transform={`${type}(${value})`}>
      {values && <animateTransform attributeName="transform" type={type} values={values} dur={`${dur}s`} repeatCount="indefinite" calcMode={type === 'scale' ? 'discrete' : undefined} />}
      {children}
    </g>
  )
}

// Caminho que troca de forma pelos quadros do SMIL (a cauda ondulando) ou fica no primeiro.
function Morph({ frames, dur, ...rest }: { frames: string[]; dur?: number; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number; strokeLinecap?: 'round' }) {
  return (
    <path d={frames[0]} {...rest}>
      {dur && <animate attributeName="d" values={frames.join(';')} dur={`${dur}s`} repeatCount="indefinite" />}
    </path>
  )
}

/**
 * Passeio de dança (bon-odori): anda WALK px para a esquerda em passos miúdos, para dançando no lugar, dá meia-volta
 * num pulinho, volta e vira de novo. Na pisada (DUTY do passo) o pé recua na velocidade em que o corpo avança e fica
 * plantado; no ar, o joelho sobe alto, como no passo da dança.
 */
const STEP = 0.6
const WALK_TIME = STEP * 5
const STAND = 3
const TURN = 0.45
const WALK = 100
const HALF = WALK_TIME + STAND + TURN
const PERIOD = HALF * 2
const RAMP = 0.45
const DUTY = 0.6
const FRAMES = 240
const ramp = (w: number) => {
  const r = Math.max(0, Math.min(1, w / RAMP, (WALK_TIME - w) / RAMP))
  return r * r * (3 - 2 * r)
}
const travelled = (w: number) => {
  let sum = 0
  for (let u = 0; u < w; u += 0.01) sum += ramp(u) * 0.01
  return sum
}
const FULL = travelled(WALK_TIME)
const STRIDE = (WALK / FULL) * STEP * DUTY

type Gait = { x: number; down: number; face: number; legs: number[][] }
const STILL_LEGS = [[0, 0, 0], [0, 0, 0]]
// Derrotada, de costas no chão: as pernas dobradas para o alto, como gato que se rende.
const DEAD_LEGS = [[62, 18, 20], [48, 26, 14]]

// Ângulos (quadril, joelho, tornozelo) para o pé avançado forward px, erguido lift px e inclinado toe graus.
function legAngles(forward: number, lift: number, toe: number, down: number) {
  const foot: Pt = [ANKLE[0] - forward, ANKLE[1] - lift - down]
  const knee = ik(HIP, foot, THIGH_LEN, SHIN_LEN, 1)
  const hip = angleOf(HIP, knee) - angleOf(HIP, KNEE)
  const shin = angleOf(knee, foot) - angleOf(KNEE, ANKLE)
  return [hip, shin - hip, toe - shin]
}

function gaitAt(t: number, limp: boolean): Gait {
  const back = t >= HALF
  const w = back ? t - HALF : t
  const face = back ? -1 : 1
  const home = back ? -WALK : 0
  if (w >= WALK_TIME) {
    const u = (w - WALK_TIME) / STAND
    const turning = Math.max(0, (w - WALK_TIME - STAND) / TURN)
    // Parada, marca o compasso no lugar: dobra os joelhos duas vezes por tempo, como no bon-odori.
    const beat = turning > 0 ? 0 : (1 - Math.cos(4 * Math.PI * 2 * Math.min(1, u))) * 1.6
    const bend = legAngles(0, 0, 0, -beat)
    return { x: home - face * WALK, down: beat - 9 * Math.sin(Math.PI * Math.min(1, turning)), face: turning < 0.5 ? face : -face, legs: [bend, bend] }
  }
  const r = ramp(w)
  const phase = (w / STEP + 0.3) % 1
  const legs = [phase, (phase + 0.5) % 1].map((p, k) => {
    // Manca da perna de cá ferida: pisa curto e mal a ergue.
    const lame = limp && k === 0 ? 0.45 : 1
    if (p < DUTY) return legAngles(r * STRIDE * lame * (0.5 - p / DUTY), 0, 0, 0)
    const q = (p - DUTY) / (1 - DUTY)
    return legAngles(r * STRIDE * lame * (-0.5 + (1 - Math.cos(Math.PI * q)) / 2), r * lame * 12 * Math.sin(Math.PI * q), r * -18 * Math.sin(Math.PI * q), 0)
  })
  const down = r * 1.8 * (1 + Math.cos(4 * Math.PI * (phase - 0.05))) / 2
  return { x: home - (face * WALK * travelled(w)) / FULL, down, face, legs }
}

function motionOf(limp: boolean) {
  const gait = Array.from({ length: FRAMES + 1 }, (_, i) => gaitAt((i * PERIOD) / FRAMES, limp))
  const track = (f: (g: Gait) => string) => gait.map(f).join(';')
  return {
    move: track((g) => `${num(g.x)} ${num(g.down)}`),
    ground: track((g) => `0 ${num(-g.down)}`),
    facing: track((g) => `${num(g.face)} 1`),
    legs: [0, 1].map((leg) => LEG_JOINTS.map((at, j) => track((g) => `${num(g.legs[leg][j])} ${pt(at)}`))),
    // Ela anda de 0 (campo escuro) a -WALK (junto da loja acesa): a pupila vai fechando conforme chega à luz.
    pupils: [1.1, 0.7].map((r) => track((g) => num(r * (1 + (0.45 * g.x) / WALK)))),
    // E o lado dela virado para a loja esquenta na luz do shōji e do andon do beiral.
    lamp: track((g) => num(0.4 - (0.6 * g.x) / WALK)),
  }
}
const LEG_JOINTS = [HIP, KNEE, ANKLE]
const MOTION = [motionOf(false), motionOf(true)]

// Pegadas no orvalho do campo: onde cada pé pousa no passeio (no chão, fora do corpo que anda, desfeito o espelho da
// meia-volta) e em que fração do relógio, para aparecerem na pisada e sumirem aos poucos no mesmo relógio SMIL.
type Print = { x: number; at: number }
function dewPrints(limp: boolean): Print[] {
  const list: Print[] = []
  const was = [true, true]
  for (let i = 0; i <= FRAMES; i++) {
    const t = (i * PERIOD) / FRAMES
    const w = t >= HALF ? t - HALF : t
    if (w >= WALK_TIME) continue
    const phase = (w / STEP + 0.3) % 1
    const g = gaitAt(t, limp)
    ;[phase, (phase + 0.5) % 1].forEach((p, k) => {
      const down = p < DUTY
      if (down && !was[k] && ramp(w) > 0.3) {
        const lame = limp && k === 0 ? 0.45 : 1
        const sole = 332 + (k ? 22 : 0) - ramp(w) * STRIDE * lame * 0.5
        list.push({ x: 340 + g.face * (sole - 340) + g.x, at: t / PERIOD })
      }
      was[k] = down
    })
  }
  return list
}
const DEW_PRINTS = [dewPrints(false), dewPrints(true)]
const fade = (at: number) => [0, at, Math.min(at + 0.004, 0.996), Math.min(at + 0.3, 0.998), 1].map((u) => u.toFixed(3)).join(';')

// Na parada ela marca o compasso dobrando os joelhos (gaitAt): a cada volta do joelho os pés batem no chão e levantam
// um pouco de poeira. Os pés ficam onde a ida e a volta param: perto da loja (virada para ela) e no campo.
const STOMPS = [0, 1].flatMap((half) => [0.25, 0.5, 0.75].map((u) => ({
  at: (half * HALF + WALK_TIME + STAND * u) / PERIOD,
  feet: half ? [348, 326] : [232, 254],
})))
// O grilo: corpo, as antenas longas para trás e as pernas de salto.
const CRICKET = 'M0 0Q2 -1.6 5 -0.6Q3 0.6 0 0Z'
const CRICKET_LEGS = 'M0.4 -0.4Q-3 -3 -6 -2.4M0.4 -0.2Q-3 -1.6 -6 0M3.4 -0.8L5.4 -2.4L6.6 0M2 0L1.6 1M3 0.2L3.4 1.2'
const puff = (at: number) => [0, at, at + 0.004, at + 0.04, 1].map((u) => u.toFixed(3)).join(';')

// Brilho do tapete lúcido: ao dar meia-volta junto da loja, o olho pega a luz do shōji e acende verde-dourado.
const TURN_AT = (WALK_TIME + STAND) / PERIOD
const SHINE_TIMES = [0, TURN_AT, TURN_AT + 0.01, TURN_AT + 0.03, 1].map((u) => u.toFixed(3)).join(';')

/**
 * Nekomata da batalha, alternativa ao dragão com o mesmo contrato: a gata velha da loja de shoyu de Totsuka, de pé,
 * dançando o neko-odori com o tenugui do patrão amarrado na cabeça e as duas caudas ondulando (SMIL), no campo do
 * Odoriba (Odoriba.tsx). Passeia em passos de dança de um lado a outro com os pés plantados, deixando pegadas e
 * chutando gotas no orvalho, para marcando o compasso com os joelhos (a poeira sobe a cada batida, o capim fica
 * amassado) e os braços acenam (a pata erguida do maneki, a outra à frente do peito) com as almofadas à mostra (CSS);
 * a pupila fecha e o lado dela esquenta conforme chega à loja acesa, e o olho brilha verde na meia-volta.
 * Golpes e ataques alternam pelo id do evento (variant): água da concha, vassoura do patrão, tamanco do aprendiz e
 * ōnusa do sacerdote; patada com chiado e cuspe, bote com miado, o espectro do bakeneko à Kuniyoshi (cabeça de
 * tenugui e os gatos dançando dos lados) e o chicote do tenugui. Cada ponto de vida (lost) baixa a dança, as orelhas,
 * os bigodes e as pálpebras, quebra um bigode a cada dois, gruda um carrapicho e soma feridas; cada faixa muda o resto:
 * molhada e arranhada (≤75%), o pano e a orelha rasgados, mordidas na cauda, a folha de momiji e o barro na sola
 * (≤50%), o pano na nuca, as caudas no chão, a terceira pálpebra, as pupilas abertas e o ofegar (≤25%); ao cair de
 * faixa durante a luta ela reage uma vez (sacode a água, perde um retalho do pano, as caudas batem no chão). A
 * anatomia é de gata velha de verdade: coxins dos bigodes, bolsa de Henry, almofada e bigodes do carpo, ergô, sola com
 * almofadas, bolsa primordial, papilas da língua, incisivo perdido, tártaro e a lente embaçada. Derrotada, cai de
 * costas levantando poeira, o tenugui voa para o kuyōtō, o corpo fumega no frio e a alma (hitodama) sai, com a
 * mariposa atrás da luz. Acima de LURE da vida é a isca: só a sombra dela no shōji (Shadow), que conta a lenda em
 * sete poses (lambe o óleo do andon, afia as unhas, lava a cara, escuta a amiga lá fora, puxa o tenugui do cabide,
 * dança com ele e sai nas quatro patas); ao sair dela, rasga o papel, salta para o campo e o tenugui voa do varal para
 * a cabeça dela; o passeio só começa depois (o relógio SMIL volta a zero e fica parado até lá).
 */
// O estado dela por faixa, para o rótulo acessível.
const MOOD = ['dançando de tenugui na cabeça', 'molhada e arranhada, com o tenugui torto', 'ferida, com o tenugui rasgado e a orelha cortada', 'ofegante, com as caudas no chão e o pano escorregado', 'derrotada, de costas no chão']
const LURE = 0.875
const REVEAL_MS = 2200
const ARRIVE_MS = 1500
const HIDE_MS = 1100

export function Nekomata({ hp, max, event }: ArtProps) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = max > 0 && hp / max > LURE
  const reveal = useTurnOn(!lure, REVEAL_MS)
  const hide = useTurnOn(lure, HIDE_MS)
  const fur = FUR[s]
  const cream = CREAM[s]
  const lost = max > 0 ? Math.min(1, Math.max(0, 1 - hp / max)) : 1
  // A dança perde fôlego a cada ponto de vida, não só na troca de faixa: a amplitude cai do inteiro (na isca) até a da
  // faixa cansada.
  const amp = s >= 3 ? AMPLITUDE[s] : 0.4 + 0.6 * Math.min(1, (1 - lost) / LURE)
  const motion = { '--amp': num(amp), '--cycle': `${CYCLE[s]}s` } as CSSProperties
  // Golpes (água, vassoura, tamanco, ōnusa) e ataques (patada, bote, espectro, tenugui) se revezam pelo número do evento.
  const variant = (event?.id ?? 0) % 4
  const broken = Math.min(WHISKER_SET.length, Math.floor((lost * 12) / 2))
  // Faixa e bigodes de quando a tela abriu: as reações de perda só tocam no que muda dali em diante.
  const [born] = useState(s)
  const [bornBroken] = useState(broken)
  // Cansada, para onde o relógio do passeio a deixou (e virada para onde estava).
  const svg = useRef<SVGSVGElement>(null)
  const stopped = useRef<Gait | null>(null)
  const walking = s < 3 && !STILL
  if (s < 3) stopped.current = null
  else if (stopped.current === null) {
    const g = gaitAt(STILL ? 0 : (svg.current?.getCurrentTime() ?? 0) % PERIOD, true)
    stopped.current = { ...g, down: 0, face: g.face < 0 ? -1 : 1, legs: STILL_LEGS }
  }
  const still = stopped.current ?? gaitAt(0, false)
  // Onde o tamanco cai: à frente da cabeça dela no instante do golpe, lido no relógio do passeio uma vez por evento.
  const thrown = useRef<{ id?: number; x: number }>({ x: 0 })
  if (thrown.current.id !== event?.id) {
    const g = walking ? gaitAt((svg.current?.getCurrentTime() ?? 0) % PERIOD, s >= 2) : still
    thrown.current = { id: event?.id, x: g.x + 340 - g.face * 104 }
  }
  const m = MOTION[s >= 2 ? 1 : 0]
  const legs = s === 4 ? DEAD_LEGS : still.legs
  const face = (children: ReactNode) => <Track type="scale" value={`${still.face} 1`} values={walking ? m.facing : undefined}>{children}</Track>
  useLayoutEffect(() => {
    const body = svg.current
    if (!reveal || STILL || body === null) return
    body.setCurrentTime(0)
    body.pauseAnimations()
    const timer = setTimeout(() => body.unpauseAnimations(), ARRIVE_MS)
    return () => {
      clearTimeout(timer)
      body.unpauseAnimations()
    }
  }, [reveal])

  const fallen = s === 4 ? TAILS_DEAD : TAILS_DROOP
  const waving = s < 3 && !STILL
  const tailFilm = (k: number, f: (x: Tail) => string) => (s < 3 ? TAILS[s][k].map(f) : [f(fallen[k])])
  const tailOf = (k: number) => {
    const color = k ? FUR_FAR[s] : fur
    const dur = waving ? (TAIL_TIME * CYCLE[s]) / CYCLE[0] : undefined
    return (
      <g className={`neko-tail neko-tail-${k}`}>
        <Morph frames={tailFilm(k, (x) => x.fluff)} dur={dur} fill="none" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
        <Morph frames={tailFilm(k, (x) => x.body)} dur={dur} fill={color} stroke={EDGE} strokeWidth={0.7} opacity={1} />
        <Morph frames={tailFilm(k, (x) => x.under)} dur={dur} fill="none" stroke="#C8B49A" strokeWidth={2.2} strokeLinecap="round" opacity={k ? 0.25 : 0.4} />
        <Morph frames={tailFilm(k, (x) => x.rings)} dur={dur} fill={STRIPE} opacity={k ? 0.6 : 0.8} />
        <Morph frames={tailFilm(k, (x) => x.tip)} dur={dur} fill={STRIPE} opacity={0.9} />
        <Morph frames={tailFilm(k, (x) => x.sheen)} dur={dur} fill="none" stroke="#E8DCC4" strokeWidth={1} strokeLinecap="round" opacity={0.3} />
        <Morph frames={tailFilm(k, (x) => x.hairs)} dur={dur} fill="none" stroke={STRIPE} strokeWidth={0.45} strokeLinecap="round" opacity={0.4} />
        <Morph frames={tailFilm(k, (x) => x.rim)} dur={dur} fill="none" stroke="#E8E4F0" strokeWidth={0.8} strokeLinecap="round" opacity={k ? 0.15 : 0.3} />
        {k === 1 && s >= 2 && s < 3 && <path d={KINK} fill="none" stroke={BLOOD} strokeWidth={1} strokeLinecap="round" />}
        {k === 0 && [0, 1].filter((i) => s >= 2 + i).map((i) => (
          <Morph key={i} frames={tailFilm(k, (x) => x.nicks[i])} dur={dur} fill="#1A1208" stroke={BLOOD} strokeWidth={0.6} opacity={0.85} />
        ))}
      </g>
    )
  }

  const leg = (k: number, color: string, near: boolean) => {
    const joint = (j: number, children: ReactNode) => (
      <Track type="rotate" value={`${num(legs[k][j])} ${pt(LEG_JOINTS[j])}`} values={walking ? m.legs[k][j] : undefined}>{children}</Track>
    )
    return joint(0, (
      <>
        {joint(1, (
          <>
            <path d={SHIN_FRINGE} fill="none" stroke={color} strokeWidth={0.6} strokeLinecap="round" />
            <path d={SHIN} fill={color} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
            <g clipPath={def.url('neko-shin-clip')}>
              <path d={SHIN_FUR.dark} fill="none" stroke={STRIPE} strokeWidth={0.45} opacity={0.3} />
              <path d={SHIN_FUR.light} fill="none" stroke="#F0E4CC" strokeWidth={0.45} opacity={0.25} />
            </g>
            <path d={SHIN_STRIPES} fill={STRIPE} opacity={0.7} />
            <path d={SHIN} fill={def.url('neko-limb')} />
            <path d={HOCK_TUFT} fill="none" stroke={color} strokeWidth={1.2} strokeLinecap="round" />
            {joint(2, (
              <>
                {/* Pé de meia branca: a bota branca até o jarrete, típica do kijitora de patas brancas. */}
                <path d={FOOT} fill={near ? cream : CREAM[4]} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
                <path d={FOOT} fill={def.url('neko-limb')} />
                <path d={TOES} fill="none" stroke="#5A4A3A" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
                <g fill={near ? PAD : PAD_DARK} opacity={0.85}>
                  {SOLE_PADS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2.4" ry="1" />)}
                  <path d={HEEL_PAD} />
                </g>
                <path d={TOE_TUFTS} fill="none" stroke={near ? cream : CREAM[4]} strokeWidth={0.6} strokeLinecap="round" />
                <path className="neko-claws" d={HIND_CLAWS} fill="#F4EEE2" stroke="#8A7E6A" strokeWidth={0.3} />
                {near && s >= 2 && <path d="M320 300.5Q326 302 332 300.5" stroke={BLOOD} strokeWidth={1.2} opacity={0.7} />}
                {s >= 2 && <path d={SOLE_MUD} fill="#4A3A28" opacity={near ? 0.5 : 0.35} />}
              </>
            ))}
          </>
        ))}
        <path d={(near ? THIGH_FRINGE : FAR_THIGH_FRINGE).band} fill={color} />
        <path d={(near ? THIGH_FRINGE : FAR_THIGH_FRINGE).wisps} fill="none" stroke={color} strokeWidth={0.7} strokeLinecap="round" />
        <path d={near ? THIGH_PATH : FAR_THIGH_PATH} fill={color} />
        <g clipPath={def.url(near ? 'neko-thigh-clip' : 'neko-far-thigh-clip')}>
          <path d={THIGH_STRIPES} fill={STRIPE} opacity={near ? 0.75 : 0.5} />
          <path d={THIGH_FUR.dark} fill="none" stroke={STRIPE} strokeWidth={0.5} opacity={0.35} />
          <path d={THIGH_FUR.light} fill="none" stroke="#F0E4CC" strokeWidth={0.5} opacity={0.3} />
          <path d={THIGH_CREASE} fill="none" stroke={STRIPE} strokeWidth={2.4} strokeLinecap="round" opacity={0.18} />
          <rect x="314" y="210" width="72" height="60" fill={def.url('neko-haunch')} />
          {near && s >= 1 && <path d={THIGH_SCRATCH} fill="none" stroke={BLOOD} strokeWidth={1.1} strokeLinecap="round" opacity={0.8} />}
          {near && s >= 2 && (
            <g>
              <path d={BALD} fill="#C8A89A" />
              <path d={BALD} fill="none" stroke={EDGE} strokeWidth={0.4} opacity={0.6} />
              <path d="M364 230l5 3M366 227l4 2" stroke={BLOOD} strokeWidth={0.7} strokeLinecap="round" />
            </g>
          )}
          {near && s >= 3 && DUST.slice(0, 2).map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#9A8A6E" opacity={0.35} />)}
          {near && <Scars list={THIGH_WOUNDS} lost={lost} />}
        </g>
        <path d={THIGH_RIM} fill="none" stroke="#E8E4F0" strokeWidth={0.9} strokeLinecap="round" opacity={near ? 0.3 : 0.12} />
      </>
    ))
  }

  // Braço da dança: o desenho pendurado e as juntas giradas pelo CSS (neko-arm, -elbow, -wrist); o de lá deslocado.
  const arm = (near: boolean) => {
    const color = near ? fur : FUR_FAR[s]
    return (
      <g className={near ? 'neko-strike' : 'neko-far-strike'}>
        <g className={near ? 'neko-arm' : 'neko-far-arm'}>
          <path d={UPPER_FRINGE} fill="none" stroke={color} strokeWidth={0.6} strokeLinecap="round" />
          <path d={UPPER_ARM} fill={color} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
          <g clipPath={def.url('neko-upper-clip')}>
            <path d={ARM_STRIPES} fill={STRIPE} opacity={near ? 0.7 : 0.4} />
            {near && <path d={ARM_FUR.dark} fill="none" stroke={STRIPE} strokeWidth={0.5} opacity={0.3} />}
          </g>
          <path d={UPPER_ARM} fill={def.url('neko-limb')} />
          <path d={ELBOW_TUFT} fill="none" stroke={color} strokeWidth={1} strokeLinecap="round" />
          {near && <path d={ARM_RIM} fill="none" stroke="#E8E4F0" strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />}
          <g className={near ? 'neko-elbow' : 'neko-far-elbow'}>
            <path d={FOREARM_FRINGE} fill="none" stroke={near ? cream : CREAM[4]} strokeWidth={0.5} strokeLinecap="round" />
            <path d={FOREARM} fill={near ? cream : CREAM[4]} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
            {near && (
              <g clipPath={def.url('neko-forearm-clip')}>
                <path d={FOREARM_FUR.dark} fill="none" stroke="#8A7A64" strokeWidth={0.4} opacity={0.35} />
                <Scars list={ARM_WOUNDS} lost={lost} />
              </g>
            )}
            <path d={FOREARM} fill={def.url('neko-limb')} />
            <g className={near ? 'neko-wrist' : 'neko-far-wrist'}>
              <g transform={`translate(${pt(WRIST)}) rotate(${num(PAW_TURN)})`}>
                <path d={DEWCLAW} fill={near ? cream : CREAM[4]} stroke={EDGE} strokeWidth={0.4} strokeOpacity={0.6} />
                <path className="neko-claws" d={DEWCLAW_NAIL} fill="#F4EEE2" stroke="#8A7E6A" strokeWidth={0.3} />
                <path d={PAW_FRINGE.band} fill={near ? cream : CREAM[4]} />
                <path d={PALM} fill={near ? cream : CREAM[4]} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.6} />
                <path d={MAIN_PAD} fill={near ? PAD : PAD_DARK} />
                {BEANS.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="1.7" ry="2" fill={near ? PAD : PAD_DARK} />)}
                <path d={CARPAL_PAD} fill={near ? PAD : PAD_DARK} />
                <path d={BEAN_TUFTS} fill="none" stroke={near ? cream : CREAM[4]} strokeWidth={0.5} strokeLinecap="round" />
                {near && <path d={CARPAL_WHISKERS} fill="none" stroke="#F4F0E6" strokeWidth={0.35} strokeLinecap="round" opacity={0.8} />}
                {near && <path d="M-2.4 7.4q1.6 -1 3.2 0" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.5} />}
                <path d={OLD_CLAWS} fill="none" stroke="#E8E0D0" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
                {near && s >= 2 && <path d={BROKEN_CLAW} fill="none" stroke="#C8B8A0" strokeWidth={0.6} strokeLinecap="round" />}
                <g className="neko-claws">
                  <path d={CLAWS} fill="#F4EEE2" stroke="#8A7E6A" strokeWidth={0.3} />
                  <path d={CLAW_QUICKS} fill="none" stroke="#E8A0A0" strokeWidth={0.6} strokeLinecap="round" />
                </g>
                {near && s >= 2 && <path d={CLAWS} fill={BLOOD} opacity={0.5} className="neko-claws" />}
                {s >= 2 && s < 4 && <path d={PAD_SHEEN} fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />}
              </g>
            </g>
          </g>
        </g>
      </g>
    )
  }

  const cloth = () => {
    if (s === 4) return null
    const fill = INDIGO[s]
    if (s === 3) {
      return (
        <g>
          <path d={CLOTH_HANGING} fill={fill} stroke="#1A2A44" strokeWidth={0.6} />
          <path d="M306 146Q320 152 340 176M312 146Q326 158 344 184" fill="none" stroke="#1A2A44" strokeWidth={0.6} opacity={0.6} />
          <path d={KNOT} fill={fill} stroke="#1A2A44" strokeWidth={0.6} />
          <path d={KNOT_FOLDS} fill="none" stroke="#14203A" strokeWidth={0.5} opacity={0.7} />
        </g>
      )
    }
    const shape = s >= 2 ? CLOTH_TORN : CLOTH
    return (
      <g transform={`rotate(${num(-lost * 12)} 310 112)`}>
        <path d={shape} fill={fill} stroke="#1A2A44" strokeWidth={0.7} />
        <g clipPath={def.url('neko-cloth-clip')}>
          {CLOTH_DOTS.map(([x, y], i) => <circle key={i} cx={num(x)} cy={num(y)} r="0.9" fill="#E8E4D8" opacity={0.7} />)}
          <path d={CLOTH_FOLDS} fill="none" stroke="#14203A" strokeWidth={1} opacity={0.6} />
          <path d={SOY_STAIN} fill="#5A3418" opacity={0.35} />
          <path d="M290 92Q304 86 318 88" fill="none" stroke="#8AA0C8" strokeWidth={0.8} opacity={0.5} />
          <circle cx="328" cy="120" r="5.6" fill="none" stroke="#E8E4D8" strokeWidth={0.9} />
          <text x="328" y="122.6" fontSize="7" textAnchor="middle" fill="#E8E4D8" fontFamily="serif">水</text>
          {/* Molhado pela água da concha, o algodão escurece. */}
          {s >= 1 && <path d={shape} fill="#0A1428" opacity={0.2} />}
          <Scars list={CLOTH_WOUNDS} lost={lost} />
        </g>
        {lost >= CLOTH_FLAP_AT && <Morph frames={CLOTH_FLAP} dur={0.8} fill={fill} stroke="#1A2A44" strokeWidth={0.4} />}
        {(s === 1 || s === 2) && CLOTH_DRIPS.map(([x, y, delay]) => (
          <circle key={x} cx={x} cy={y} r="0.8" fill="#D8ECFA" opacity={0}>
            <animate attributeName="cy" values={`${y};${y};${y + 26}`} keyTimes="0;0.5;1" dur="1.9s" begin={`${delay}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.9;0" keyTimes="0;0.5;1" dur="1.9s" begin={`${delay}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {s >= 2 && <path d="M338 110l4 1M338 122l3 2M318 136l-2 3" stroke="#8AA0C8" strokeWidth={0.5} strokeLinecap="round" />}
        <path d={KNOT} fill={fill} stroke="#1A2A44" strokeWidth={0.6} />
        <path d={KNOT_FOLDS} fill="none" stroke="#14203A" strokeWidth={0.5} opacity={0.7} />
        {CLOTH_ENDS.map((d, i) => (
          <g key={i} className="neko-cloth-end" style={{ '--i': i, transformOrigin: i ? '308px 147px' : '302px 146px' } as CSSProperties}>
            <g className="neko-whip" style={{ transformOrigin: i ? '308px 147px' : '302px 146px' }}>
              {s < 3 ? (
                <>
                  <Morph frames={END_FILMS[i].map((f) => f.body)} dur={1.4} fill={fill} stroke="#1A2A44" strokeWidth={0.5} />
                  <Morph frames={END_FILMS[i].map((f) => f.fray)} dur={1.4} fill="none" stroke={fill} strokeWidth={0.5} strokeLinecap="round" />
                </>
              ) : (
                <>
                  <path d={d} fill={fill} stroke="#1A2A44" strokeWidth={0.5} />
                  <path d={FRAY[i]} fill="none" stroke={fill} strokeWidth={0.5} strokeLinecap="round" />
                </>
              )}
            </g>
          </g>
        ))}
        <path className="neko-whip-trail" d={WHIP_TRAIL} fill="none" stroke="#6A88C0" strokeWidth={3.4} strokeLinecap="round" />
        {/* Molhado (75% e 50%), o pano estalado espirra água das pontas. */}
        {(s === 1 || s === 2) && WHIP_SPRAY.map(([dx, dy, r], i) => (
          <circle key={i} className="neko-whip-spray" cx="300" cy="162" r={r} fill="#D8ECFA" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
        ))}
        {/* Fios soltos quando o pano rasga mais um pouco, a cada troca de estágio. */}
        <g key={`threads${s}`}>
          {s >= 1 && CLOTH_THREADS.map(([x, y, dx, dy, turn], i) => (
            <path key={i} className="neko-thread" d={`M${x} ${y}q2 -2 4 0`} fill="none" stroke={fill} strokeWidth={0.6}
              style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg` } as CSSProperties} />
          ))}
        </g>
      </g>
    )
  }

  const eyes = (
    <>
      {s < 3 && (
        <g className="neko-open">
          <path d={EYE} fill={def.url('neko-iris')} />
          <path d={FAR_EYE} fill={def.url('neko-iris')} />
          <g clipPath={def.url('neko-eye-clip')}>
            <path d={IRIS_FIBERS} fill="none" stroke="#8A6A20" strokeWidth={0.3} opacity={0.7} />
            <path d={EYE} fill="none" stroke="#4A3A10" strokeWidth={1.2} opacity={0.6} />
            <path d={LENS_HAZE} fill="#C8D8E8" opacity={0.12 + s * 0.06} />
            {IRIS_FRECKLES.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#5A3A14" opacity={0.75} />)}
          </g>
          {/* Pupila em fenda que se abre no ataque e o brilho do luar. */}
          {walking && (
            <g fill="#C8F08A">
              {[[290.6, 106.6, 1.8], [274.6, 104.2, 1.3]].map(([cx, cy, rx]) => (
                <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry="3.2" opacity={0}>
                  <animate attributeName="opacity" values="0;0;0.7;0;0" keyTimes={SHINE_TIMES} dur={`${PERIOD}s`} repeatCount="indefinite" />
                </ellipse>
              ))}
            </g>
          )}
          <g className="neko-pupil">
            <ellipse cx="290.6" cy="106.6" rx={s === 3 ? 1.9 : 1.1} ry="3.6" fill="#0D0907">
              {walking && <animate attributeName="rx" values={m.pupils[0]} dur={`${PERIOD}s`} repeatCount="indefinite" />}
            </ellipse>
            <ellipse cx="274.6" cy="104.2" rx={s === 3 ? 1.2 : 0.7} ry="2.4" fill="#0D0907">
              {walking && <animate attributeName="rx" values={m.pupils[1]} dur={`${PERIOD}s`} repeatCount="indefinite" />}
            </ellipse>
          </g>
          {/* A lente da gata velha fica azulada e embaçada no meio (esclerose nuclear), mais visível na pupila aberta. */}
          <ellipse cx="290.6" cy="106.6" rx="1.4" ry="2.4" fill="#A8C0D8" opacity={s === 3 ? 0.3 : 0.16} />
          <ellipse cx="274.6" cy="104.2" rx="0.9" ry="1.6" fill="#A8C0D8" opacity={s === 3 ? 0.3 : 0.16} />
          <circle cx="292.6" cy="104.8" r="0.8" fill="#FFFFFF" />
          <path d={WINDOW_GLINT} fill="#FFF4D8" opacity={0.45} />
          <circle cx="276" cy="103" r="0.5" fill="#FFFFFF" />
          {/* Olhos de gato no escuro: o tapetum devolve a luz num brilho verde. */}
          <path d={EYE} fill="#C8FF80" opacity={0.25} filter={def.url('neko-glow')} />
          <path d={FAR_EYE} fill="#C8FF80" opacity={0.18} filter={def.url('neko-glow')} />
          {/* A pálpebra de cima pesa conforme ela perde vida. */}
          <path d={EYE} fill={fur} transform={`translate(0 101.6) scale(1 ${num(lost * 0.45)}) translate(0 -101.6)`} />
          <path d={FAR_EYE} fill={fur} transform={`translate(0 101) scale(1 ${num(lost * 0.45)}) translate(0 -101)`} />
          {/* Pálpebras que descem de cima numa piscada lenta (o "eu confio" do gato) de tempos em tempos. */}
          <path className="neko-blink" d={EYE} fill={fur} />
          <path className="neko-blink" d={FAR_EYE} fill={fur} />
        </g>
      )}
      {s === 3 && (
        <g>
          <path d={EYE} fill={def.url('neko-iris')} />
          <path d={FAR_EYE} fill={def.url('neko-iris')} />
          <ellipse cx="290.6" cy="107" rx="1" ry="2.6" fill="#0D0907" />
          <path d={NICTITANS} fill="#D8CAC2" opacity={0.85} />
          <path d="M271 105Q272.6 103 274.4 102.6Q274 104.8 271.6 105.4Z" fill="#D8CAC2" opacity={0.85} />
          <path d={HALF_LID} fill={fur} />
        </g>
      )}
      {s === 4 && <path d={DEAD_EYES} stroke="#1A120C" strokeWidth={1.2} strokeLinecap="round" />}
      {s === 4 && (
        <path className="neko-last-breath" d="M264 126q-6 -3 -10 0q-5 3 -9 1q3 5 9 3q6 -1 10 -4Z" fill="#E8ECF4" />
      )}
      {s < 4 && <path d={EYE_RIM} fill="none" stroke="#1A120C" strokeWidth={1} strokeLinecap="round" />}
      {s < 3 && <path d={LASHES} fill="none" stroke="#1A120C" strokeWidth={0.35} strokeLinecap="round" />}
      <path className="neko-squint" d={SQUINT} fill="none" stroke="#1A120C" strokeWidth={1.4} strokeLinecap="round" />
    </>
  )
  const mouth = (
    <>
      {s < 3 && <path className="neko-rest" d={MOUTH_REST} fill="none" stroke="#3A2218" strokeWidth={0.9} strokeLinecap="round" />}
      {s < 3 && <path className="neko-lip-lick" d={LIP_LICK} fill="#D87A80" stroke="#9A4A50" strokeWidth={0.3} />}
      {s >= 3 && (
        <g>
          <path d={PANT} fill="#3A1210" />
          <path d={PANT_FANG} fill="#E8E0D0" />
          <path className={s === 3 ? 'neko-pant' : undefined} d={PANT_TONGUE} fill="#D87A80" stroke="#9A4A50" strokeWidth={0.4} />
          {s === 3 && (
            <g className="neko-drool">
              <path d={DROOL} fill="none" stroke="#E8F0F8" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
              <circle cx="270.4" cy="136.4" r="0.7" fill="#E8F0F8" opacity={0.7} />
            </g>
          )}
        </g>
      )}
      <g className="neko-hiss">
        <path d={HISS} fill="#2A0C0A" />
        <path d={HISS_TONGUE} fill="#C85A62" />
        <path className="neko-hiss-breath" d="M262 128q-8 -4 -14 0q-6 4 -12 1q4 6 12 4q8 -2 14 -5Z" fill="#E8ECF4" />
        {SPIT.map(([dx, dy, r], i) => (
          <circle key={i} className="neko-spit" cx="266" cy="128" r={r} fill="#E8F0F4" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
        ))}
        {PAPILLAE.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.22" fill="#E89AA0" />)}
        <path d={TONGUE_GROOVE} fill="none" stroke="#8A3A40" strokeWidth={0.4} />
        <path d={HISS_WRINKLES} fill="none" stroke="#3A2A1E" strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />
        <path d={RUGAE} fill="none" stroke="#B86A70" strokeWidth={0.4} />
        <path d={PREMOLARS} fill="none" stroke="#F4EEE2" strokeWidth={0.5} />
        <path d={GUM} fill="none" stroke={s === 3 ? '#C8A0A4' : '#C85060'} strokeWidth={0.7} />
        <path d={INCISORS} fill="none" stroke="#F4EEE2" strokeWidth={0.5} />
        <path d={FANGS} fill="#EDE2C8" />
        <path d={TARTAR} stroke="#C8A860" strokeWidth={0.6} />
      </g>
      <g className="neko-yowl">
        <path d={YOWL} fill="#2A0C0A" />
        <path d={YOWL_PALATE} fill="none" stroke="#8A3A40" strokeWidth={0.6} />
        <path d={RUGAE} fill="none" stroke="#B86A70" strokeWidth={0.4} transform="translate(0 -1)" />
        <path d={PREMOLARS} fill="none" stroke="#F4EEE2" strokeWidth={0.5} transform="translate(0 2)" />
        <path d={YOWL_TONGUE} fill="#C85A62" />
        <g transform="translate(0 2.6)">{PAPILLAE.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.22" fill="#E89AA0" />)}</g>
        <path d={HISS_WRINKLES} fill="none" stroke="#3A2A1E" strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />
        <path d={INCISORS} fill="none" stroke="#F4EEE2" strokeWidth={0.5} />
        <path d={GUM} fill="none" stroke={s === 3 ? '#C8A0A4' : '#C85060'} strokeWidth={0.7} transform="translate(0 -1)" />
        <path d={FANGS} fill="#EDE2C8" transform="translate(-0.6 -1)" />
        <path d={TARTAR} stroke="#C8A860" strokeWidth={0.6} transform="translate(-0.6 -1)" />
      </g>
      <g className="neko-ouch">
        <path d={OUCH} fill="#2A0C0A" />
        <path d="M267 120.4H281" stroke="#F4EEE2" strokeWidth={1} />
      </g>
    </>
  )

  const head = (
    <g className="neko-head">
      {/* Depois da água, ela sacode a cabeça como gato molhado (grupo à parte: o da cabeça já dança). */}
      <g className="neko-shake">
        <g transform={HEAD_SIZE}>
          <g className="neko-ear" style={{ rotate: s >= 3 ? '-26deg' : `${num(-lost * 12)}deg`, transformOrigin: '288px 94px' }}>
            <g className="neko-far-twitch">
              <path d={FAR_EAR} fill={FUR_FAR[s]} stroke={EDGE} strokeWidth={0.8} />
              <path d={FAR_EAR_INNER} fill="#C88A84" opacity={0.7} />
              <path d={FAR_EAR_HAIRS} fill="none" stroke="#F0E8DA" strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
              {s >= 3 && <path d="M283 66l3 3l-1 3" fill="none" stroke={BLOOD} strokeWidth={0.8} strokeLinecap="round" />}
            </g>
          </g>
          <path d={RUFF.band} fill={fur} />
          <path className="neko-ruff" d={RUFF.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
          <path d={HEAD_PATH} fill={fur} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
          <g clipPath={def.url('neko-head-clip')}>
            <path d={HEAD_FUR.dark} fill="none" stroke={STRIPE} strokeWidth={0.45} opacity={0.35} />
            <path d={HEAD_FUR.light} fill="none" stroke="#F0E4CC" strokeWidth={0.45} opacity={0.3} />
            <path d={TABBY_M} fill="none" stroke={STRIPE} strokeWidth={1.5} strokeLinecap="round" opacity={0.85} />
            <path d={CROWN_STRIPES} fill="none" stroke={STRIPE} strokeWidth={1.8} strokeLinecap="round" opacity={0.8} />
            <path d={CHEEK_STRIPES} fill="none" stroke={STRIPE} strokeWidth={1.3} strokeLinecap="round" opacity={0.75} />
            <path d={MUZZLE} fill={cream} />
            <path d={CHIN} fill={cream} />
            <path d={GREY} fill="none" stroke="#F8F4EC" strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
            <path d={WHISKER_PAD_LIGHT} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" opacity={0.25} />
            {WHISKER_DOTS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.45" fill="#5A4636" opacity={0.7} />)}
            <path d={EYE_RING} fill="none" stroke={cream} strokeWidth={2} opacity={0.6} />
            <path d={MASCARA} fill="none" stroke={STRIPE} strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            <path d={GRIZZLE} fill="none" stroke="#F4F0E8" strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
            <path d={PREAURICULAR} fill="#C8A890" opacity={0.35} />
            <path d={OLD_SCARS} fill="none" stroke="#D8C8B0" strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />
            <path d={GENAL} fill="none" stroke="#F0E8DA" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
            <rect x="262" y="80" width="84" height="68" fill={def.url('neko-head-form')} />
          </g>
          <path d={NOSE_BRIDGE} fill="none" stroke="#E8D8C0" strokeWidth={0.8} opacity={0.5} />
          <path d={NOSE} fill={s === 3 ? '#C8A8A4' : '#C98A84'} stroke="#6A3A34" strokeWidth={0.4} />
          {NOSE_TEXTURE.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.25" fill="#A86A64" />)}
          <path d={PHILTRUM} fill="none" stroke="#6A3A34" strokeWidth={0.4} strokeLinecap="round" />
          <path d="M267 112.6q1.6 -1 3.4 -.4" fill="none" stroke="#F4D0C8" strokeWidth={0.5} />
          {/* As narinas se abrem quando ela fareja. */}
          <path className="neko-sniff" d={NOSTRILS} fill="none" stroke="#4A2620" strokeWidth={0.6} strokeLinecap="round" />
          <path d={CHIN_WHISKERS} fill="none" stroke="#F4F0E6" strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
          <path d={HEAD_RIM} fill="none" stroke="#E8E4F0" strokeWidth={0.9} strokeLinecap="round" opacity={0.35} />
          {s >= 1 && <path d={NOSE_SCRATCH} fill="none" stroke={BLOOD} strokeWidth={0.8} strokeLinecap="round" />}
          <Scars list={HEAD_WOUNDS} lost={lost} />
          {(s === 1 || s === 2) && <path className="neko-drip" d={CHIN_DRIP} fill="#D8ECFA" opacity={0.9} />}
          {s >= 2 && s < 4 && <path d={TEAR_STAIN} fill="none" stroke="#4A3020" strokeWidth={1.4} strokeLinecap="round" opacity={0.4} />}
          {eyes}
          {mouth}
          {/* Os bigodes mexem sozinhos, para a frente quando ela fareja, e caem conforme ela perde vida. */}
          <g transform={`rotate(${num(-lost * 10)} 274 121)`}>
            <g className="neko-whisk-mood">
            <g className="neko-whiskers">
              <path d={FINE_WHISKERS} fill="none" stroke="#F4F0E6" strokeWidth={0.28} opacity={0.5} />
              {WHISKER_SET.map((w, i) => (
                <path key={i} d={i < broken ? w.snap : w.d} fill="none" stroke={w.far ? '#E8E4D8' : '#F4F0E6'} strokeWidth={w.far ? 0.4 : 0.5} opacity={w.far ? 0.6 : 0.9} />
              ))}
              {/* A ponta do fio que acabou de quebrar cai girando (só quando quebra na luta, não ao abrir a tela). */}
              {broken > bornBroken && (
                <path key={broken} className="neko-whisker-fall" d={WHISKER_SET[broken - 1].rest} fill="none" stroke="#F4F0E6" strokeWidth={0.5} strokeLinecap="round" />
              )}
              {s === 4 && WHISKER_DEW.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#E0F0FF" opacity={0.8} />)}
            </g>
            </g>
          </g>
          <path d={BROW_WHISKERS} fill="none" stroke="#F4F0E6" strokeWidth={0.4} opacity={0.8} />
          {cloth()}
          <g className="neko-ear" style={{ rotate: s >= 3 ? '34deg' : `${num(lost * 16)}deg`, transformOrigin: '326px 94px' }}>
            {/* A orelha estremece de tempos em tempos, por conta própria (grupo à parte: a do evento é a de fora). */}
            <g className="neko-twitch">
              <path d={s >= 2 ? EAR_NOTCH : EAR} fill={fur} stroke={EDGE} strokeWidth={0.8} />
              <path d={EAR_INNER} fill="#C88A84" opacity={0.75} />
              <path d={EAR_CANAL} fill="#4A2A24" opacity={0.55} />
              <path d={EAR_FOLDS} fill="none" stroke="#9A5A54" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
              <path d={HENRY} fill="#4A3828" opacity={0.7} />
              <path d={EAR_RIM} fill="none" stroke="#E8E4F0" strokeWidth={0.8} strokeLinecap="round" opacity={0.35} />
            <path d={EAR_GLOW} fill="none" stroke="#F0B0A8" strokeWidth={1.6} strokeLinecap="round" opacity={0.45} />
            <path d={EAR_VEINS} fill="none" stroke="#B86A70" strokeWidth={0.4} strokeLinecap="round" opacity={0.45} />
              <path d={EAR_HAIRS} fill="none" stroke="#F0E8DA" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
              {/* O pano franzido em volta da orelha, por onde ela fura o tenugui. */}
              {s < 3 && <path d="M314 92Q324 96 334 98" fill="none" stroke={INDIGO[s]} strokeWidth={3} strokeLinecap="round" />}
              {s >= 2 && <path d="M331 66q1 4 -1 7" stroke={BLOOD} strokeWidth={1} strokeLinecap="round" />}
              {s >= 2 && <path className="neko-drip" d="M331 72q1.6 3 0 4.6q-1.6 -1.6 0 -4.6Z" fill={BLOOD} />}
            </g>
          </g>
          {/* O galo do tamanco, que incha no terceiro golpe e estufa o pano. */}
          <path className="neko-bump" d={BUMP} fill={INDIGO[s]} stroke="#1A2A48" strokeWidth={0.6} />
        </g>
      </g>
    </g>
  )

  return (
    <DefsScope.Provider value={scope}>
      <svg ref={svg} className={`neko s${s} ${s === 4 ? 'dead' : ''} ${reveal ? 'reveal' : ''}`} style={motion} viewBox="0 0 680 330" role="img"
        aria-label={lure ? `Sombra de gata lambendo o óleo do andon no shōji, com ${hp} de ${max} pontos de vida` : `Nekomata ${MOOD[s]}, com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('neko-body-form')} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.18} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#140E0A" stopOpacity={0.5} />
          </radialGradient>
          <radialGradient id={def.id('neko-head-form')} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2} />
            <stop offset=".55" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#1A120D" stopOpacity={0.42} />
          </radialGradient>
          <radialGradient id={def.id('neko-haunch')} cx=".55" cy=".3" r=".75">
            <stop offset="0" stopColor="#FFF2D8" stopOpacity={0.2} />
            <stop offset=".55" stopColor="#FFF2D8" stopOpacity={0} />
            <stop offset="1" stopColor="#1A0E06" stopOpacity={0.4} />
          </radialGradient>
          <linearGradient id={def.id('neko-limb')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
          </linearGradient>
          {/* Luz morna do shōji aceso, que vem da esquerda e de baixo: só o lado da frente a pega. */}
          <linearGradient id={def.id('neko-lamplight')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFB050" stopOpacity={0.24} />
            <stop offset=".45" stopColor="#FFB050" stopOpacity={0} />
          </linearGradient>
          <radialGradient id={def.id('neko-iris')} cx=".45" cy=".45" r=".6">
            <stop offset="0" stopColor="#F4E060" />
            <stop offset=".6" stopColor="#D0A030" />
            <stop offset="1" stopColor="#6A5018" />
          </radialGradient>
          <radialGradient id={def.id('neko-specter')} cx=".5" cy=".45" r=".6">
            <stop offset="0" stopColor="#6A4A8A" stopOpacity={0.75} />
            <stop offset=".7" stopColor="#3A2450" stopOpacity={0.55} />
            <stop offset="1" stopColor="#1A1028" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('neko-soul')} cx=".5" cy=".7" r=".6">
            <stop offset="0" stopColor="#F4FCFF" />
            <stop offset=".5" stopColor="#9AD8F0" stopOpacity={0.9} />
            <stop offset="1" stopColor="#4A8AC8" stopOpacity={0} />
          </radialGradient>
          <filter id={def.id('neko-glow')} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
          <filter id={def.id('neko-soft-shadow')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <clipPath id={def.id('neko-torso-clip')}><path d={TORSO_PATH} /></clipPath>
          <clipPath id={def.id('neko-head-clip')}><path d={HEAD_PATH} /></clipPath>
          <clipPath id={def.id('neko-thigh-clip')}><path d={THIGH_PATH} /></clipPath>
          <clipPath id={def.id('neko-far-thigh-clip')}><path d={FAR_THIGH_PATH} /></clipPath>
          <clipPath id={def.id('neko-upper-clip')}><path d={UPPER_ARM} /></clipPath>
          <clipPath id={def.id('neko-cloth-clip')}><path d={s >= 2 ? CLOTH_TORN : CLOTH} /></clipPath>
          <clipPath id={def.id('neko-forearm-clip')}><path d={FOREARM} /></clipPath>
          <clipPath id={def.id('neko-shin-clip')}><path d={SHIN} /></clipPath>
          <clipPath id={def.id('neko-eye-clip')}><path d={EYE} /></clipPath>
        </defs>

        <Odoriba s={s} lure={lure} event={event} />
        {(lure || reveal) && <Shadow entry={reveal ? 'wake' : hide ? 'sleep' : 'still'} event={event} />}
        {reveal && (
          <g>
            {SCRAPS.map(([x, y, dx, dy, turn], i) => (
              <path key={i} className="neko-scrap" d={`M${x} ${y}l6 -2l2 5l-5 3Z`} fill="#F4E4B8" stroke="#A07840" strokeWidth={0.3}
                style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg`, '--i': i } as CSSProperties} />
            ))}
            {SPLINTERS.map(([x, y, dx, dy, turn], i) => (
              <path key={i} className="neko-scrap" d={`M${x} ${y}h9`} stroke="#5A3A1E" strokeWidth={1.4} strokeLinecap="round"
                style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg`, '--i': i } as CSSProperties} />
            ))}
            {/* Ela pousa no lugar da dança (o passeio começa em x 0) e levanta poeira. */}
            <g transform={SIZE}>
              {LANDING.map(([dx, dy, r], i) => (
                <circle key={i} className="neko-landing" cx={342 + dx} cy={298 + dy} r={r} fill="#8A7A62" style={{ '--i': i } as CSSProperties} />
              ))}
            </g>
          </g>
        )}
        {s >= 2 && (
          <g fill={BLOOD} opacity={0.55}>
            {PRINTS.slice(0, s >= 3 ? 4 : 2).map((x) => (
              <g key={x} transform={`translate(${x} 303) scale(1 .4)`}>
                <ellipse rx="3.4" ry="3" />
                {[-4, -1.4, 1.4, 4].map((dx) => <circle key={dx} cx={dx} cy="-4.4" r="1.2" />)}
              </g>
            ))}
          </g>
        )}

        {(!lure || hide) && (
          <g className={reveal ? 'neko-arrive' : hide ? 'neko-leave' : undefined}>
            <g transform={SIZE}>
            {walking && STOMPS.filter((_, i) => i % 3 === 1).map(({ at, feet }) => (
              <g key={at} opacity={0}>
                <animate attributeName="opacity" values="0;1;1;0;0" keyTimes={[0, at - 0.04, at + 0.03, at + 0.05, 1].map((u) => u.toFixed(3)).join(';')} dur={`${PERIOD}s`} repeatCount="indefinite" />
                <g transform={`translate(${Math.min(...feet) - 16} 299)`}>
                  <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 0;-7 -8;-14 0;-14 0" keyTimes={puff(at)} dur={`${PERIOD}s`} repeatCount="indefinite" />
                  <path d={CRICKET} fill="#1A140C" />
                  <path d={CRICKET_LEGS} fill="none" stroke="#1A140C" strokeWidth={0.4} strokeLinecap="round" />
                </g>
              </g>
            ))}
            {walking && STOMPS.map(({ at, feet }) => feet.map((x) => (
              <ellipse key={`${at} ${x}`} cx={x} cy="299" rx="6" ry="1.8" fill="#8A7A62" opacity={0}>
                <animate attributeName="opacity" values="0;0;0.45;0;0" keyTimes={puff(at)} dur={`${PERIOD}s`} repeatCount="indefinite" />
                <animate attributeName="rx" values="3;3;6;9;9" keyTimes={puff(at)} dur={`${PERIOD}s`} repeatCount="indefinite" />
              </ellipse>
            )))}
            {TRAMPLED.map((x) => (
              <g key={x}>
                <ellipse cx={x} cy="300.4" rx="16" ry="2.6" fill="#1E2A1A" opacity={s === 4 ? 0.2 : 0.35} />
                <path d={`M${x - 13} 300l8 -1.4M${x - 5} 301l9 -1M${x + 3} 299.6l8 .8M${x - 9} 301.4l-5 .6`} fill="none" stroke="#5A6A48" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
              </g>
            ))}
            {walking && s < 2 && DEW_PRINTS[0].filter((_, i) => i % 2 === 0).map(({ x, at }, i) => [-1.4, 1.6].map((dx) => (
              <circle key={`${i} ${dx}`} cx={num(x + dx)} cy="298" r="0.6" fill="#D8ECFA" opacity={0}>
                <animate attributeName="opacity" values="0;0;0.8;0;0" keyTimes={puff(Math.min(at + 0.01, 0.95))} dur={`${PERIOD}s`} repeatCount="indefinite" />
                <animate attributeName="cy" values="298;298;298;292;292" keyTimes={puff(Math.min(at + 0.01, 0.95))} dur={`${PERIOD}s`} repeatCount="indefinite" />
              </circle>
            )))}
            {walking && DEW_PRINTS[s >= 2 ? 1 : 0].map(({ x, at }, i) => (
              <ellipse key={i} cx={num(x)} cy="301" rx="3.6" ry="1.1" fill={s >= 2 ? '#7A8A9A' : '#C8D8E8'} opacity={0}>
                <animate attributeName="opacity" values="0;0;0.45;0;0" keyTimes={fade(at)} dur={`${PERIOD}s`} repeatCount="indefinite" />
              </ellipse>
            ))}
            {/* O tamanco que quicou da testa dela fica no chão, onde caiu, à frente de onde ela levou o golpe: fora do corpo,
                que anda e se vira. Os dentes pousam no chão (y 300), com a sombra de contato. */}
            {s < 4 && (
              <g key={`geta${event?.id}`} ref={steadyLoops} className={`${event?.kind ?? ''} v${variant}`}>
                <g className="neko-after-geta" transform={`translate(${num(thrown.current.x)} 290)`}>
                  <ellipse cx="0" cy="10.4" rx="15" ry="1.6" fill="#0A0810" opacity={0.45} />
                  <path d={GETA_TEETH} fill="#7A5A34" stroke="#3A2A18" strokeWidth={0.5} />
                  <path d={GETA_WEAR} stroke="#C8A878" strokeWidth={0.6} />
                  <path d={GETA_BOARD} fill="#B8905C" stroke="#3A2A18" strokeWidth={0.6} />
                  <path d={GETA_HANAO} fill="none" stroke="#B0282A" strokeWidth={1.6} strokeLinecap="round" />
                  <path d={GETA_TSUBO} fill="#7A1416" />
                </g>
              </g>
            )}
            <Track type="translate" value={`${num(still.x)} 0`} values={walking ? m.move : undefined}>
              <g transform="translate(340 0)">
                {face(
                  <g transform="translate(-340 0)">
                    <Track type="translate" value="0 0" values={walking ? m.ground : undefined}>
                      {s < 4 && (
                        <g opacity={0.3} filter={def.url('neko-soft-shadow')}>
                          <g transform={MOON_SHADOW} fill="#0A0810">
                            <path d={TORSO_PATH} />
                            <path d={HEAD_PATH} transform={HEAD_SIZE} />
                            <path d={EAR} transform={HEAD_SIZE} />
                            <path d={FAR_EAR} transform={HEAD_SIZE} />
                            {s < 3 && <path d={CLOTH} transform={`${HEAD_SIZE} rotate(${num(-lost * 12)} 310 112)`} />}
                            {[0, 1].map((k) => <Morph key={k} frames={tailFilm(k, (x) => x.body)} dur={waving ? (TAIL_TIME * CYCLE[s]) / CYCLE[0] : undefined} />)}
                            <path d="M330 300L332 240M354 300L352 236" stroke="#0A0810" strokeWidth={14} />
                            {/* Os braços erguidos da dança também deitam sombra. */}
                            <path d={UPPER_ARM} />
                            <path d={FOREARM} transform="rotate(-60 314 192)" />
                          </g>
                        </g>
                      )}
                      <ellipse cx={s === 4 ? 380 : 342} cy="300" rx={s === 4 ? 90 : 52} ry="5" fill="#0A0810" opacity={0.4} filter={def.url('neko-soft-shadow')} />
                    </Track>

                    {s !== born && (
                      <g key={`stage${s}`} className={`neko-stage neko-stage-${s}`}>
                        {s === 1 && SHAKE_DROPS.map(({ x, y, dx, dy, size }, i) => (
                          <circle key={i} className="neko-shake-drop" cx={x} cy={y} r={size} fill="#D8ECFA" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
                        ))}
                        {s === 2 && (
                          <>
                            <g className="neko-rag">
                              <path d={SCRAP} fill={INDIGO[0]} stroke="#14203A" strokeWidth={0.4} />
                              <circle cx="334.6" cy="133.4" r="0.7" fill="#E8E4D8" />
                              <path d={SCRAP_FRAY} fill="none" stroke={INDIGO[0]} strokeWidth={0.4} />
                            </g>
                            {FALL_TUFTS.map(([x, y, turn], i) => (
                              <path key={i} className="neko-fall-tuft" d={`M${x} ${y}q3 -2 6 0q-2 1 -3 3q-1 -2 -3 -3Z`} fill="#8A6A48" style={{ '--i': i, '--turn': `${turn * 10}deg` } as CSSProperties} />
                            ))}
                          </>
                        )}
                        {s === 4 && FALL_DUST.map(([x, y], i) => (
                          <ellipse key={i} className="neko-tail-dust" cx={x} cy={y} rx="14" ry="3.4" fill="#8A7A62" style={{ '--i': i } as CSSProperties} />
                        ))}
                        {s === 3 && TAIL_LANDINGS.map(([x, y], i) => (
                          <ellipse key={i} className="neko-tail-dust" cx={x} cy={y} rx="10" ry="3" fill="#8A7A62" style={{ '--i': i } as CSSProperties} />
                        ))}
                      </g>
                    )}
                    <g key={event?.id} ref={steadyLoops} className={`${event?.kind ?? ''} v${variant}`}>
                      {/* No golpe, a água da concha vem da esquerda e espirra no peito. */}
                      {s < 4 && (
                        <g className="neko-splash">
                          <g transform="rotate(-50 148 165)">
                            <path d={HISHAKU_HANDLE} stroke="#B89A60" strokeWidth={2.2} strokeLinecap="round" />
                            <path d={HISHAKU_NODE} stroke="#7A6030" strokeWidth={0.8} />
                            <path d={HISHAKU_CUP} fill="#D8B888" stroke="#8A6A40" strokeWidth={0.6} />
                            <path d={HISHAKU_STAVES} stroke="#A88858" strokeWidth={0.4} />
                            <ellipse cx="148" cy="158" rx="8" ry="1.6" fill="#B8D8F0" stroke="#8A6A40" strokeWidth={0.5} />
                          </g>
                          <path d={SPLASH_ARC} fill="none" stroke="#B8D8F0" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
                          <path d={SPLASH_ARC} fill="none" stroke="#F0F8FF" strokeWidth={1.4} strokeLinecap="round" />
                          {DROPS.map(([dx, dy, r], i) => (
                            <circle key={i} className="neko-drop" cx="296" cy="170" r={r} fill="#D8ECFA" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
                          ))}
                          {RUNS.map(([x, y, dx, dy], i) => (
                            <circle key={i} className="neko-run" cx={x} cy={y} r="1.1" fill="#D8ECFA" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} />
                          ))}
                          {TUFTS.map(([dx, dy, turn], i) => (
                            <path key={i} className="neko-tuft" d={TUFT} transform={`translate(${300 + i * 3} ${176 + i * 4})`} fill="none" stroke={i % 2 ? cream : fur} strokeWidth={0.8} strokeLinecap="round"
                              style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg` } as CSSProperties} />
                          ))}
                        </g>
                      )}
                      {/* A vassoura do patrão, que varre de baixo contra as pernas dela, e a palha que se solta. */}
                      {s < 4 && (
                        <g className="neko-broom">
                          <path d={BROOM_HANDLE} stroke="#B8A060" strokeWidth={3} strokeLinecap="round" />
                          <path d={BROOM_HANDLE} stroke="#E8D8A0" strokeWidth={0.8} strokeLinecap="round" transform="translate(-0.8 -0.8)" />
                          <path d={BROOM_NODES} stroke="#7A6430" strokeWidth={1} strokeLinecap="round" />
                          <path d={BROOM_HEAD} fill="#C8A458" stroke="#7A6430" strokeWidth={0.6} />
                          <path d={BROOM_STRAWS} fill="none" stroke="#8A7038" strokeWidth={0.5} strokeLinecap="round" />
                          {BROOM_SEEDS.map(([x, y], i) => <circle key={i} cx={num(x)} cy={num(y)} r="0.7" fill="#6A4A28" />)}
                          <path d={BROOM_TIES} stroke="#5A4020" strokeWidth={1.4} strokeLinecap="round" />
                          {BROOM_DUST.map(([x, y, r], i) => (
                            <circle key={i} className="neko-broom-dust" cx={x} cy={y} r={r} fill="#8A7A62" style={{ '--i': i } as CSSProperties} />
                          ))}
                          {STRAWS.map(([dx, dy, turn], i) => (
                            <path key={i} className="neko-straw" d={`M${300 + i * 4} ${248 - i * 2}l7 2`} stroke="#C8A458" strokeWidth={0.8} strokeLinecap="round"
                              style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg` } as CSSProperties} />
                          ))}
                        </g>
                      )}
                      {/* O espectro do bakeneko atrás dela, com os fogos-fátuos em volta. */}
                      {s < 4 && (
                        <g className="neko-specter">
                          <path d={SPECTER_TAILS} fill="none" stroke="#3A2450" strokeWidth={10} strokeLinecap="round" opacity={0.5} />
                          <path d={SPECTER_TAILS} fill="none" stroke="#1A0E24" strokeWidth={10} strokeDasharray="4 7" opacity={0.4} />
                          <path d={SPECTER} fill={def.url('neko-specter')} filter={def.url('neko-glow')} />
                          <path d={SPECTER_EARS} fill="#3A2048" opacity={0.6} />
                          <path d={SPECTER_HOOD} fill="#2A3A66" opacity={0.7} />
                          {SPECTER_HOOD_DOTS.map(([x, y], i) => <circle key={i} cx={num(x)} cy={num(y)} r="1.6" fill="#C8C8E8" opacity={0.5} />)}
                          <path d={SPECTER_DANCERS} fill="#1A0E24" opacity={0.75} />
                          <path d={SPECTER_DANCER_ARMS} fill="none" stroke="#1A0E24" strokeWidth={3} strokeLinecap="round" opacity={0.75} />
                          <path d={SPECTER_DANCER_WHISKERS} fill="none" stroke="#C8B8E0" strokeWidth={0.4} opacity={0.6} />
                          <path d={SPECTER_DANCER_CLOTHS} fill="#2A3A66" />
                          {[-1, 1].map((side) => <circle key={side} cx={320 + side * 128} cy="168" r="0.8" fill="#C8C8E8" opacity={0.7} />)}
                          <path d={SPECTER_HOOD_KNOT} fill="#2A3A66" opacity={0.7} />
                          <path d={SPECTER_STRIPES} fill="none" stroke="#1A0E24" strokeWidth={3} strokeLinecap="round" opacity={0.5} />
                          <path d={SPECTER_CHEEKS} fill="#2A1838" opacity={0.6} />
                          <path d={SPECTER_EYES} fill="#E8FF80" filter={def.url('neko-glow')} />
                          <path d={SPECTER_EYES} fill="#D8F060" />
                          <ellipse cx="281" cy="103" rx="2.4" ry="9" fill="#14081C" />
                          <ellipse cx="359" cy="103" rx="2.4" ry="9" fill="#14081C" />
                          <path d={SPECTER_NOSE} fill="#4A2A58" />
                          <path d={SPECTER_MOUTH} fill="#1A0610" />
                          <path d={SPECTER_TONGUE} fill="#8A2A48" />
                          <path d={SPECTER_FANGS} fill="#F0E8F4" />
                          <path d={SPECTER_WHISKERS} fill="none" stroke="#E0D0F0" strokeWidth={1} strokeLinecap="round" opacity={0.6} />
                          <path d={SPECTER_PAWS} fill={def.url('neko-specter')} />
                          <path d={SPECTER_TOES} fill="none" stroke="#1A0E24" strokeWidth={1.2} strokeLinecap="round" opacity={0.6} />
                          <path d={SPECTER_CLAWS} fill="none" stroke="#F0E8F4" strokeWidth={1.4} strokeLinecap="round" />
                          {ONIBI.map(([x, y], i) => (
                            <g key={i} className="neko-onibi" transform={`translate(${x} ${y}) scale(.7)`} style={{ '--i': i } as CSSProperties}>
                              <path d={HITODAMA} fill={def.url('neko-soul')} filter={def.url('neko-glow')} />
                              <path d={HITODAMA} fill={def.url('neko-soul')} />
                            </g>
                          ))}
                        </g>
                      )}
                      {/* No bote: as garras riscam a terra onde ela cai, e a poeira que levanta no salto. */}
                      {s < 4 && (
                        <g className="neko-rake">
                          {RAKES.map((d, i) => <path key={i} d={d} fill="none" stroke="#2A2014" strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />)}
                        </g>
                      )}
                      {s < 4 && KICKUP.map(([dx, dy, r], i) => (
                        <circle key={i} className="neko-kickup" cx={342 + dx} cy={298 + dy} r={r} fill="#8A7A62" style={{ '--i': i } as CSSProperties} />
                      ))}
                      {s < 4 && (
                        <g className="neko-slash">
                          {SLASHES.map((d, i) => (
                            <g key={i}>
                              <path d={d} fill="none" stroke="#F0E0FF" strokeWidth={3} strokeLinecap="round" opacity={0.4} filter={def.url('neko-glow')} />
                              <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={1.1} strokeLinecap="round" />
                            </g>
                          ))}
                          <g transform={HEAD_SIZE}>
                            {HISS_WAVES.map((d, i) => <path key={i} d={d} fill="none" stroke="#F4EEE2" strokeWidth={1} strokeLinecap="round" opacity={0.7} />)}
                          </g>
                        </g>
                      )}

                      <g className="neko-pose">
                        <g className="neko-tails">
                          <g className="neko-split">{tailOf(1)}</g>
                          {tailOf(0)}
                          <path d={ROOT_TUFT.band} fill={fur} />
                          <path d={ROOT_TUFT.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                          <path d={SPLIT_SEAM} fill="none" stroke="#C8B49A" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
                          <path className="neko-seam-glow" d={SPLIT_SEAM} fill="none" stroke="#E8FFB0" strokeWidth={2} strokeLinecap="round" filter={def.url('neko-glow')} />
                        </g>

                        <g transform={FAR_LEG}>{leg(1, FUR_FAR[s], false)}</g>
                        <g transform={FAR_ARM}>{arm(false)}</g>

                        <g className="neko-bob">
                          <path d={BACK_FRINGE.band} fill={fur} />
                          <path d={BACK_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                          <path className="neko-bristle" d={BRISTLE.band} fill={fur} />
                          <path className="neko-bristle" d={BRISTLE.wisps} fill="none" stroke={fur} strokeWidth={0.9} strokeLinecap="round" />
                          <path d={BELLY_FRINGE.band} fill={cream} />
                          <path d={BELLY_FRINGE.wisps} fill="none" stroke={cream} strokeWidth={0.6} strokeLinecap="round" />
                          <g className="neko-pouch">
                            <path d={POUCH_FRINGE.band} fill={cream} />
                            <path d={POUCH_FRINGE.wisps} fill="none" stroke={cream} strokeWidth={0.6} strokeLinecap="round" />
                            <path d={POUCH} fill={cream} />
                            <path d="M304 236Q309 248 322 253" fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.35} />
                          </g>
                          <path d={TORSO_PATH} fill={fur} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
                          <g clipPath={def.url('neko-torso-clip')}>
                            <path d={FLANK_STRIPES} fill={STRIPE} opacity={0.8} />
                            {FLANK_SPOTS.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r * 1.6} ry={r} fill={STRIPE} opacity={0.6} />)}
                            <path d={SPINE} fill="none" stroke={STRIPE} strokeWidth={5} strokeLinecap="round" opacity={0.6} />
                            <path d={NAPE_STRIPES} fill="none" stroke={STRIPE} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
                            <path d={SCRUFF} fill="none" stroke="#3A2E22" strokeWidth={0.6} strokeLinecap="round" opacity={0.35} />
                            <path d={TORSO_FUR.dark} fill="none" stroke={STRIPE} strokeWidth={0.55} opacity={0.35} />
                            <path d={TORSO_FUR.light} fill="none" stroke="#F0E4CC" strokeWidth={0.55} opacity={0.3} />
                            <path d={BIB} fill={cream} />
                            <path d={BIB_FRINGE.band} fill={cream} />
                            <path d={BIB_FRINGE.wisps} fill="none" stroke={cream} strokeWidth={0.6} strokeLinecap="round" />
                            <path d={NECKLACES} fill="none" stroke={STRIPE} strokeWidth={2.2} strokeDasharray="4 2.4" strokeLinecap="round" opacity={0.5} />
                            {VEST_BUTTONS.map(([x, y, r]) => <ellipse key={y} cx={x} cy={y} rx={r * 1.3} ry={r} fill={STRIPE} opacity={0.45} />)}
                            <path d={HIP_BONE} fill="none" stroke="#E0D0B8" strokeWidth={1} strokeLinecap="round" opacity={0.3} />
                            <path d={MATS} fill="#5E4A34" stroke={STRIPE} strokeWidth={0.3} opacity={0.8} />
                            {DANDRUFF.map(([x, y], i) => <circle key={i} cx={num(x)} cy={num(y)} r="0.35" fill="#F4F0E8" opacity={0.7} />)}
                            <path d={LIT} fill="#F4E8D0" opacity={0.16} filter={def.url('neko-glow')} />
                            <path d={RIBS} fill="none" stroke={STRIPE} strokeWidth={1.2} strokeLinecap="round" opacity={s >= 2 ? 0.35 : 0.18} />
                            <path d={BONES} fill="none" stroke="#F4E8D0" strokeWidth={1} strokeLinecap="round" opacity={0.3} />
                            <rect x="290" y="128" width="96" height="128" fill={def.url('neko-body-form')} />
                            <rect x="290" y="128" width="96" height="128" fill={def.url('neko-lamplight')}>
                              {walking && <animate attributeName="opacity" values={m.lamp} dur={`${PERIOD}s`} repeatCount="indefinite" />}
                            </rect>
                            {s >= 1 && (
                              <g>
                                {WET.slice(0, Math.ceil(lost * 8)).map(([x, y], i) => (
                                  <g key={i}>
                                    <path d={`M${x - 2} ${y - 5}q1 5 -1 10M${x + 1} ${y - 4}q1.4 4 0 9`} fill="none" stroke="#3A2E22" strokeWidth={1.2} strokeLinecap="round" opacity={0.35} />
                                    <circle cx={x - 0.6} cy={y - 1.4} r="0.9" fill="#E8F4FF" opacity={0.8} />
                                  </g>
                                ))}
                                <path d={CLUMPS} fill="none" stroke={s >= 2 ? '#5A4A38' : '#8A7A66'} strokeWidth={0.9} strokeLinecap="round" />
                              </g>
                            )}
                            {s >= 2 && <path d={FLANK_SCRATCH} fill="none" stroke={BLOOD} strokeWidth={1.2} strokeLinecap="round" />}
                            {s >= 2 && <path className="neko-drip" d="M350 200q1.6 4 0 6q-1.6 -2 0 -6Z" fill={BLOOD} />}
                            {s === 4 && DEW.map(([x, y, r]) => (
                              <g key={x}>
                                <circle cx={x} cy={y} r={r} fill="#DDEEFF" opacity={0.7} />
                                <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#FFFFFF" />
                              </g>
                            ))}
                            <Scars list={TORSO_WOUNDS} lost={lost} />
                            {s >= 3 && <ellipse cx={DUST[2][0]} cy={DUST[2][1]} rx={DUST[2][2]} ry={DUST[2][3]} fill="#9A8A6E" opacity={0.35} />}
                          </g>
                          {SEEDS.filter((seed) => s >= seed[3]).map(([x, y, turn]) => (
                            <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
                              <path d={SEED} fill="#B89A60" />
                              <path d={SEED_HAIRS} fill="none" stroke="#E8DCC0" strokeWidth={0.4} strokeLinecap="round" opacity={0.9} />
                            </g>
                          ))}
                          {BURRS.slice(0, Math.floor(lost * 12)).map(([x, y], i) => (
                            <g key={i} transform={`translate(${x} ${y}) rotate(${num(noise(i + 960) * 180)})`}>
                              <ellipse rx="1.8" ry="2.4" fill="#7A6A3A" />
                              <path d={BURR_HOOKS} fill="none" stroke="#A89A60" strokeWidth={0.35} strokeLinecap="round" />
                            </g>
                          ))}
                          {s >= 2 && s < 4 && (
                            <g transform="translate(318 174) rotate(-24)">
                              <path d={MOMIJI} fill={s === 2 ? '#C8402A' : '#8A3A24'} stroke="#6A2014" strokeWidth={0.3} />
                              <path d={MOMIJI_VEINS} fill="none" stroke="#6A2014" strokeWidth={0.25} opacity={0.7} />
                            </g>
                          )}
                          <path d={CHEST_RUFF.band} fill={cream} />
                          <path d={CHEST_RUFF.wisps} fill="none" stroke={cream} strokeWidth={0.6} strokeLinecap="round" />
                          {/* Molhada (estágios 1 e 2), pinga das pontas do pelo da barriga. */}
                          {(s === 1 || s === 2) && DRIPS.map(([x, y, delay]) => (
                            <circle key={x} cx={x} cy={y} r="0.9" fill="#D8ECFA" opacity={0}>
                              <animate attributeName="cy" values={`${y};${y};${y + 34}`} keyTimes="0;0.4;1" dur="1.7s" begin={`${delay}s`} repeatCount="indefinite" />
                              <animate attributeName="opacity" values="0;0.9;0" keyTimes="0;0.4;1" dur="1.7s" begin={`${delay}s`} repeatCount="indefinite" />
                            </circle>
                          ))}
                          {/* Luar no alto do dorso, que vem de trás. */}
                          <path d={SPINE} fill="none" stroke={s === 4 ? '#FFB868' : '#E8E4F0'} strokeWidth={s === 4 ? 1.6 : 0.8} strokeLinecap="round" opacity={s === 4 ? 0.6 : 0.3} transform="translate(3 -1)" />
                          {/* Pelo de muda que o vento leva do dorso. */}
                          {s < 4 && SHED.map(([x, y, dx, dy], i) => (
                            <path key={i} className="neko-shed" d={`M${x} ${y}q3 -2 6 0q-2 2 -6 0`} fill={fur} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} />
                          ))}
                          {/* O bafo condensa no frio da noite de outono: leve na dança, forte quando ela ofega. */}
                          {s < 4 && (
                            <g className={s === 3 ? 'neko-breath' : 'neko-breath neko-cold'} style={s < 3 ? { animationDuration: `${num(4.2 - lost * 2)}s` } : undefined}>
                              <path d="M262 128q-8 -2 -12 -8M258 132q-9 0 -14 -5" fill="none" stroke="#E8ECF4" strokeWidth={1} strokeLinecap="round" opacity={s === 3 ? 0.5 : 0.22} />
                            </g>
                          )}
                          {head}
                        </g>

                        {leg(0, fur, true)}
                        {arm(true)}
                      </g>
                      {/* O ōnusa do sacerdote, na frente dela, e o miasma do bakeneko saindo do corpo. */}
                      {s < 4 && (
                        <g>
                          <g className="neko-onusa">
                            <path d={ONUSA_STICK} stroke="#E8D4A8" strokeWidth={2.6} strokeLinecap="round" />
                            <path d={ONUSA_STICK} stroke="#FFF6E0" strokeWidth={0.8} strokeLinecap="round" transform="translate(-0.6 0)" />
                            <path d={ASA} fill="none" stroke="#E8D890" strokeWidth={0.5} strokeLinecap="round" />
                            {SHIDE_FILMS.map((frames, i) => <Morph key={i} frames={frames} dur={0.5} fill="none" stroke="#FAF8F0" strokeWidth={1.6} />)}
                            <path d={ONUSA_BAND} fill="#FAF8F0" stroke="#C8C0B0" strokeWidth={0.4} />
                          </g>
                          {BLESSING.map(([x, y], i) => (
                            <circle key={i} className="neko-blessing" cx={x} cy={y} r="1.4" fill="#FFF8E0" filter={def.url('neko-glow')} style={{ '--i': i } as CSSProperties} />
                          ))}
                          {SALT.map(({ x, y, dx, dy }, i) => (
                            <rect key={i} className="neko-salt" x={x} y={y} width="0.9" height="0.9" fill="#FFFFFF" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} />
                          ))}
                          {PURGE.map(([x, y, i]) => (
                            <path key={i} className="neko-purge" d={PURGE_WISP} transform={`translate(${x} ${y})`} fill="none" stroke="#8A6AB0" strokeWidth={2} strokeLinecap="round"
                              style={{ '--i': i } as CSSProperties} />
                          ))}
                        </g>
                      )}
                      {/* O tamanco do aprendiz, por cima dela, que bate na testa e quica longe, e o galo que fica. */}
                      {s < 4 && (
                        <g transform={HEAD_SIZE}>
                          <g transform="translate(296 82)">
                            <g className="neko-geta">
                              <path d={GETA_TEETH} fill="#7A5A34" stroke="#3A2A18" strokeWidth={0.5} />
                            <path d={GETA_WEAR} stroke="#C8A878" strokeWidth={0.6} />
                              <path d={GETA_BOARD} fill="#B8905C" stroke="#3A2A18" strokeWidth={0.6} />
                              <path d={GETA_GRAIN} fill="none" stroke="#8A6A40" strokeWidth={0.3} />
                              <path d={GETA_HANAO} fill="none" stroke="#B0282A" strokeWidth={1.6} strokeLinecap="round" />
                            <path d={GETA_TSUBO} fill="#7A1416" />
                              <circle cx="-9" cy="-4" r="1.4" fill="#B0282A" />
                            </g>
                          </g>
                        </g>
                      )}
                      {/* Depois do golpe: a palha presa no pelo e o ofuda colado no flanco. */}
                      {s < 4 && (
                        <g>
                          <path className="neko-after-straw" d={STUCK_STRAWS} stroke="#C8A458" strokeWidth={0.9} strokeLinecap="round" />
                          <g className="neko-after-dust">
                            <path d={DUST_SMEAR} fill="#9A8E7A" opacity={0.35} />
                            {DUST_SMEAR_GRAINS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.5" fill="#B8AC96" opacity={0.6} />)}
                          </g>
                          <g className="neko-after-shide" transform="translate(330 150) rotate(24)">
                            <path d={shide(0, 0.4)} transform="translate(-218 -144) scale(.8)" fill="none" stroke="#FAF8F0" strokeWidth={1.4} />
                          </g>
                          <g className="neko-after-wet">
                            <path d={WET_PATCH} fill="#1A2430" opacity={0.25} />
                            <path d={WET_PATCH_HAIRS} fill="none" stroke="#3A3A3A" strokeWidth={0.5} strokeLinecap="round" opacity={0.4} />
                          </g>
                          <g className="neko-after-rake">
                            {RAKES.map((d, i) => <path key={i} d={d} fill="none" stroke="#2A2014" strokeWidth={1.4} strokeLinecap="round" opacity={0.5} />)}
                            {RAKES.map((d, i) => <path key={i} d={d} fill="none" stroke="#9A8A6A" strokeWidth={0.4} strokeLinecap="round" opacity={0.5} transform="translate(0.6 -0.8)" />)}
                            {CLODS.map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#4A3A26" />)}
                          </g>
                          <g className="neko-after-ofuda" transform="translate(356 186) rotate(14)">
                            <path d={OFUDA} fill="#F4EEDC" stroke="#B8AE98" strokeWidth={0.4} />
                            <path d={OFUDA_GLUE} fill="#FFFFF4" opacity={0.5} />
                            {OFUDA_CHARS.map((c, i) => (
                              <text key={i} y={-9.6 + i * 4} fontSize="3.6" textAnchor="middle" fill="#1A1410" fontFamily="serif">{c}</text>
                            ))}
                            <path d={OFUDA_SEAL} fill="#C0302A" opacity={0.85} />
                          </g>
                        </g>
                      )}
                    </g>
                  </g>,
                )}
              </g>
            </Track>
            </g>
          </g>
        )}

        {/* Ao sair da isca, o tenugui do patrão voa do varal para a cabeça dela. */}
        {reveal && (
          <g className="neko-cloth-fly">
            <path d="M262 227H280V262Q271 264 262 262Z" fill={INDIGO[0]} />
            {FLY_DOTS.map(([x, y], i) => <circle key={i} cx={num(x)} cy={num(y)} r="0.8" fill="#E8E4D8" opacity={0.7} />)}
            <circle cx="271" cy="246" r="4.4" fill="none" stroke="#E8E4D8" strokeWidth={0.8} />
            <text x="271" y="248.2" fontSize="5.6" textAnchor="middle" fill="#E8E4D8" fontFamily="serif">水</text>
            <path d="M262 262l-1 3M265 262.6l-.4 3M277 262.6l.4 3M280 262l1 3" stroke={INDIGO[0]} strokeWidth={0.5} />
          </g>
        )}
        {s === 4 && (
          <g>
            <g transform={SIZE}>
              {WHISKER_SET.slice(0, broken).map((w, i) => (
                <path key={i} d={w.rest} fill="none" stroke="#F4F0E6" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} transform={`translate(${-4 + i * 9} ${170 - i}) rotate(${-8 + i * 5} 255 120)`} />
              ))}
              <g transform="translate(262 300) rotate(30) scale(.9)">
                <path d={MOMIJI} fill="#7A3020" stroke="#5A1810" strokeWidth={0.3} />
                <path d={MOMIJI_VEINS} fill="none" stroke="#5A1810" strokeWidth={0.25} opacity={0.7} />
                <circle cx="1.6" cy="-1.4" r="0.8" fill="#E0F0FF" opacity={0.8} />
              </g>
            </g>
            {/* O corpo ainda quente solta vapor no ar frio do amanhecer. */}
            {STEAM.map(([x, y], i) => (
              <path key={i} className="neko-steam" d={`M${x} ${y}q-3 -6 0 -12q3 -6 0 -12`} fill="none" stroke="#E8ECF4" strokeWidth={1.2} strokeLinecap="round"
                style={{ '--i': i } as CSSProperties} />
            ))}
            <ellipse className="neko-soul-light" cx="340" cy="270" rx="56" ry="18" fill="#9AD8FF" filter={def.url('neko-soft-shadow')}
              style={{ '--x': `${num(0.82 * (still.x + still.face * 140))}px` } as CSSProperties} />
            <g className="neko-soul" style={{ '--x': `${num(0.82 * (still.x + still.face * 140))}px` } as CSSProperties}>
              <g transform="translate(340 250)">
                <path d={HITODAMA} fill={def.url('neko-soul')} filter={def.url('neko-glow')} />
                <Morph frames={HITODAMA_FILM} dur={0.9} fill={def.url('neko-soul')} />
                <circle cy="-6" r="3" fill="#FFFFFF" opacity={0.8} />
                {/* A mariposa do andon vem atrás da luz da alma e gira em volta dela. */}
                <g>
                  <animateTransform attributeName="transform" type="rotate" values="0 0 -12;-360 0 -12" dur="2.8s" repeatCount="indefinite" />
                  <g transform="translate(16 -12) scale(.7)">
                    <path d={MOTH} fill="#D8C8A8" opacity={0.85} />
                    <path d={MOTH_BODY} stroke="#8A7A5A" strokeWidth={0.6} />
                  </g>
                </g>
                {/* As línguas da chama azulada e as faíscas frias que ficam para trás na subida. */}
                <path className="neko-soul-tongue" d="M-4 -14Q-2 -26 2 -34M3 -12Q6 -22 4 -30" fill="none" stroke="#C8F0FF" strokeWidth={1} strokeLinecap="round" opacity={0.6} />
                {SPARKS.map(([x, y], i) => <circle key={i} className="neko-spark" cx={x} cy={y} r="1" fill="#DDF6FF" style={{ '--i': i } as CSSProperties} />)}
              </g>
            </g>
          </g>
        )}
      </svg>
    </DefsScope.Provider>
  )
}
