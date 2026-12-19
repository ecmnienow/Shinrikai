import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at as bez, blob, capsule, Censored, DefsScope, dist, ik, noise, num, polar, pt, scoped, shade, STILL, useDef, useScope, steadyLoops, type Pt } from '../battle/art'
import { stageOf, type DragonEvent } from './Dragon'
import { Face, FACES, type Expression, type FacePalette } from './parts/Face'
import { IwamiShore } from '../scenes/IwamiShore'
import { CAP, Hand, LURE } from './TamamoNoMae'
import { Fingers, flow, framesOf, Hair, HAND, lock, wave } from './YukiOnna'

// Pele de afogada, branca e esverdeada, que acinzenta a cada faixa; na isca ela tem a cor de uma moça viva.
const SKIN = ['#EEF0EA', '#E8EBE4', '#DFE3DB', '#D3D9CF', '#C7CEC4']
const LURE_SKIN = '#F6E7DD'
// Aréola (centro para a borda), mamilo (luz, meio, sombra), a sombra sob o mamilo e o brilho: rosados na moça, azulados
// na cobra, como a boca e o rubor de cada uma.
type Teat = { areola: string[]; nipple: string[]; shadow: string; gleam: string }
const LURE_TEAT: Teat = { areola: ['#cf7674', '#e0948e', '#ebb2ac', '#f5ccc7'], nipple: ['#e69793', '#bd6463', '#944345'], shadow: '#873c3f', gleam: '#fad7d4' }
const COLD_TEAT: Teat = { areola: ['#868ea8', '#9ea5bc', '#b9bece', '#d2d6df'], nipple: ['#a9afc4', '#7b829c', '#575d76'], shadow: '#454a60', gleam: '#e0e3ec' }
// Escamas do dorso (verde-negro de serpente-do-mar), as placas do ventre e as manchas: perdem o brilho por faixa.
const DORSAL = ['#2F4F47', '#2D4943', '#2F443F', '#323F3B', '#343A38']
const VENTRAL = ['#D9D09C', '#D3CA9A', '#C9C29A', '#BDB898', '#AEAB94']
const SHEEN = [0.5, 0.42, 0.32, 0.22, 0.12]
const SPOT = '#16221E'
const BLOOD = '#6E0E1C'
// Movimento parado (balanço do tronco, cauda e cabelo): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.8, 0.6, 0.35, 0]
const CYCLE = [3.2, 3.6, 4.2, 5, 5]
const HEAD_TILT = [0, 0, -3, -9, -8]
// Expressão por faixa fora da isca: desdém, raiva, raiva, exaustão e olhos fechados.
const MOOD: Expression[] = ['smirk', 'fierce', 'fierce', 'weary', 'closed']
// Beleza fria, de olhos de serpente (pupila em fenda) fora da isca.
const NURE_FACE = FACES[9]
const COLD_FACE: FacePalette = { skin: SKIN[0], lid: '#3E7A6A', iris: ['#D6DE78', '#5E7E24'], lips: '#7A5A78', blush: '#D0A8B8', brow: '#1E2422' }
const LURE_FACE: FacePalette = { skin: LURE_SKIN, lid: '#B87A7A', iris: ['#C89A78', '#5A3424'], lips: '#C24A5E', blush: '#F09AA6', brow: '#2A1E1A' }
// Escamas subindo pela pele a partir da cintura, a cada faixa mais alto: a serpente tomando a mulher.
const SCALE_TOP = [194, 184, 172, 158, 158]

// Isca (acima de 87,5% da vida, como as outras mulheres): ela está na poça da maré com a água pela cintura, lavando o
// cabelo, e a serpente fica escondida (só a sombra aparece sob a água). Tudo que é dela desce 64 (index.css).
const WATERLINE = 256

// Cabeça da Tamamo-no-Mae ampliada, como na Jorōgumo e na Yuki-onna.
const HEAD = 'translate(350 109) scale(1.14) translate(-350 -104)'
const NECK = 'M347 96C348 106 347 112 344 118H364C360 112 359 106 360.6 95Z'
// Tronco nu em três quartos, virado para a esquerda: ombro de cá baixo, cintura fina e o quadril virando serpente.
const BODY = 'M344 117C340 121 336 125 333 131C331 135 331 139 332 143C333 150 334 157 335 164C336 172 338 179 338 186C337 194 335.5 200 335 206H390.5C389.5 200 387 194 386 186C386 179 388 172 389 164C390 157 391 150 392 143C393 139 393 135 391 131C386 124 374 119 364 117Z'
const CLAVICLES = 'M336 129C342 131 348 129 353 125M371 125C376 129 382 131 388 129'
const WAIST_SHADE = 'M335 164C336 172 338 179 338 186C337 194 335.5 200 335 206H344C341 196 341 186 339 172ZM389 164C388 172 386 179 386 186C387 194 389.5 200 390.5 206H381C383 196 383 186 385 172Z'
// Pescoço: o esternocleidomastóideo, que desce de trás da orelha até a fúrcula (o de cá inteiro, o de lá curto, pelos
// três quartos), a sombra que o queixo deita na garganta e a dobra macia dela.
export const NECK_MUSCLES = 'M348.6 99C350.6 105 353.6 111 357.4 117.6M359.6 98.4C359.2 104 359.8 110 361.8 116.8'
export const NECK_LIGHT = 'M347.8 100C349.6 106 352.4 111.6 356 117.4'
export const THROAT = 'M349.6 97.4C352 101 356 102.6 359.8 101'
export const THROAT_FOLD = 'M352.6 106.4C354.4 107.4 356.6 107.4 358.4 106.6'
// Ombros: o trapézio caindo do pescoço e a ponta da clavícula (acrômio).
const TRAPEZIUS = 'M347.4 115.6C343 119.4 339 123.4 335.4 128M360.6 115.6C367 118.4 377 122.4 386.6 127.4'
const ACROMION = 'M334.6 127.4Q336.4 125.6 338.6 126.6M385.6 126.4Q388 125.4 389.8 127.6'
// Clavículas em volume: o osso, a luz que pega em cima dele e a cova de sombra logo abaixo; a fúrcula entre elas.
export const CLAVICLE_LIGHT = 'M337 127.6C342 129.6 348 127.6 352.6 123.8M371.4 123.8C376 127.6 382 129.6 387.6 127.6'
export const CLAVICLE_HOLLOW = 'M337.4 131.2C342.4 133.2 348.4 131.2 353 127.4M371 127.4C375.6 131.2 381.6 133.2 387.2 131.2'
export const NOTCH = 'M357.4 121.6C358.6 124.6 360.6 124.8 361.8 121.8C360.6 123 358.6 123 357.4 121.6Z'
// Colo: o peitoral subindo das clavículas para a raiz dos seios, de leve, e a sombra do esterno no vale entre eles.
const PECTORALS = 'M339.6 136.6C344 137.4 349 138.4 353.6 140.6M384.4 136.6C380 137.4 375 138.4 370.4 140.6'
// Costelas: só as últimas, de leve, por fora e abaixo de cada seio.
const RIBS = 'M336.8 180.4C338.8 181.4 341 181.8 343.2 181.4M337.6 184.4C339.6 185.2 341.6 185.4 343.6 185M387.2 180.4C385.2 181.4 383 181.8 380.8 181.4M386.4 184.4C384.4 185.2 382.4 185.4 380.4 185'
// Ventre: os oblíquos afinando a cintura, a linha alba, as duas sombras macias do alto da barriga, a luz na curva do
// baixo-ventre e a dobra macia embaixo dela.
const OBLIQUES = 'M339.4 180C341 185 342.6 190 343.6 195M384.6 180C383 185 381.4 190 380.4 195'
const ABS: [number, number][] = [[357.4, 178.6], [368.4, 178.6]]
const BELLY_LIGHT = 'M352.4 189.6C357.6 193.4 368.6 193.4 375.8 189.6'
const BELLY_FOLD = 'M350 197.4C358 201 370 201 378 197.4'
// Quadril: a ponta do osso de cada lado e o V que desce dele para o púbis, sumindo na emenda (na isca, na água).
const HIP_BONES = 'M338.8 190.6Q340.4 189.4 342 190.8M385.4 190.6Q383.8 189.4 382.2 190.8'
const HIP_LINES = 'M341.4 193.6C343.4 197 345.6 200 348.4 202.6M383.2 193.6C381.2 197 379 200 376.2 202.6'
// Borda de cá do tronco, por dentro, onde bate a luz quente da lanterna do barco, que tremula com a chama.
const RIM_LEFT = 'M333 131C331 135 331 139 332 143C333 150 334 157 335 164C336 172 338 179 338 186C337 194 335.5 200 335 206'
// Veias azuladas sob a pele fina de afogada, no colo e na barriga; só fora da isca.
const VEINS = 'M351.6 131.6C350 135.4 349.6 138 350.2 140.4M372.4 131.6C374.2 135.4 375.4 137.6 375 140.4M355.6 172C354.4 176 354.6 180 356 183.4M371.6 186C372.8 189 372.6 192 371.4 194.4'
// Água empoçada na cova acima de cada clavícula (x, y, largura).
const CLAVICLE_POOLS: [number, number, number][] = [[343.6, 129.8, 3.4], [380.4, 129.8, 3.2]]
// Pele arrepiada de frio na cobra: pontos espalhados pelo colo e pela barriga, fora do esterno.
const GOOSEBUMPS: Pt[] = Array.from({ length: 40 }, (_, i): Pt => [336 + 52 * noise(i * 3.1), 126 + 76 * noise(i * 5.7 + 11)]).filter(([x]) => Math.abs(x - 362) > 3)
// Pintas: uma no colo, acima do seio de cá, e outra na clavícula de lá.
const MOLES: Pt[] = [[350.8, 134.4], [381.6, 130.2]]
// Gotas paradas no tronco (x, y, tamanho): ombros, colo, esterno, flancos e barriga, longe dos seios e dos braços.
const BEADS: [number, number, number][] = [
  [340, 127.4, 1],
  [384.6, 128.4, 0.9],
  [362, 133, 0.8],
  [362.8, 175.4, 0.8],
  [357.2, 186, 0.9],
  [379.2, 188.2, 0.8],
  [342.2, 186.6, 0.7],
]
// Na isca, onde a água da poça encosta na cintura: o menisco claro e a sombra fina logo acima.
const MENISCUS = 'M334.6 191.6C348 194.2 376 194.2 389.6 191.6'
// Arrepio da água fria no ombro de cá: surge logo depois do despejo (4,5 s) e some até a mão voltar à poça.
const SHIVER: Pt[] = Array.from({ length: 16 }, (_, i): Pt => [334.6 + 16 * noise(i * 2.3 + 5), 125 + 14 * noise(i * 4.1 + 9)])
// Escamas que chegam ao pescoço da cobra a partir de 25%: uma fileira curta em cada lado do pescoço.
const NECK_SCALES = [[349.6, 106], [349.2, 110], [348.4, 114], [357.4, 106], [357.6, 110], [358.6, 114]]
  .map(([x, y]) => `M${x - 1.4} ${y}q1.4 1.6 2.8 0`)
  .join('')
// Fita de alga grudada no quadril da cobra, que subiu com ela da poça, com duas folhas soltas.
const KELP_HIP = 'M388 204C384 199 378 197 372 196.4C366 196 360 197.4 356 200'
const KELP_HIP_LEAVES = 'M376 196.8q-2 -4 1 -7M362 196.6q2 -4 -1 -6.4'
// Axila do braço de cá, que se abre quando ele sobe na isca.
const ARMPIT: Pt = [335, 141]
// Os dois seios, simétricos ao esterno, com a mesma forma e o mesmo desenho dos da Jorōgumo.
// Seios em gota, em três quartos: a encosta de cima sai do peito abaixo da clavícula e a metade de baixo é cheia e
// redonda. side é o lado de fora (−1 o de cá, à esquerda; 1 o de lá); por dentro os dois se encontram em 362.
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
// Emenda da cintura: a pele termina numa borda serrilhada de escamas que desce para a serpente.
const SEAM = 'M328 202L334 197L340 202L346 197L352 202L358 197L364 202L370 197L376 202L382 197L388 202L396 198V210H328Z'

// Braço de cá estendido para o aluno, a mão aberta da Yuki-onna; o de lá apoiado no quadril.
const SHOULDER: Pt = [332, 136]
const NEAR_ARM = capsule(SHOULDER, [298, 149], 7, 5.4) + capsule([298, 149], [266, 147], 5.4, 4.8)
const FAR_SHOULDER: Pt = [389, 137]
const FAR_ARM = capsule(FAR_SHOULDER, [409, 164], 6.6, 5.2) + capsule([409, 164], [402, 190], 5.2, 4.6)
const FAR_HAND = 'translate(402 192) rotate(-112) translate(-301 -150)'
// Na isca o braço de cá mergulha a mão na água e a ergue cheia até o ombro, despejando-a no cabelo.
const UPPER = 34
const FORE = 30
const DIP: Pt = [296, 192]
const POUR: Pt = [318, 108]
const raise = (i: number) => (1 - Math.cos((2 * Math.PI * i) / 12)) / 2
const lureJoints = (i: number) => {
  const p = raise(i)
  const wrist: Pt = [DIP[0] + (POUR[0] - DIP[0]) * p, DIP[1] + (POUR[1] - DIP[1]) * p]
  return { wrist, elbow: ik(SHOULDER, wrist, UPPER, FORE, -1) }
}
function lureArm(i: number) {
  const { wrist, elbow } = lureJoints(i)
  return capsule(SHOULDER, elbow, 7, 5.4) + capsule(elbow, wrist, 5.4, 4.6)
}
const LURE_ARM = framesOf(1, lureArm)
// Mão da isca: a Hand da mão de lá, levada ao punho de cada quadro e girada com o antebraço (217° é o rumo do antebraço
// que a Hand espera sem giro, o mesmo que FAR_HAND usa). O rumo vai de 124° a 311° no ciclo e cruzaria ±180°: em
// 0–360° ele é contínuo, senão o giro interpolado dá uma volta inteira no punho.
const lureHand = (i: number) => {
  const { wrist, elbow } = lureJoints(i)
  return { at: `${num(wrist[0])} ${num(wrist[1])}`, turn: num(((angleOf(elbow, wrist) + 360) % 360) - 217) }
}

// Carícia da isca: a mão de lá sai do quadril, alisa duas vezes a curva de baixo do seio do mesmo lado e volta, num
// ciclo de 18 s (o do rosto, que sorri maliciosa nesse trecho). O braço fica atrás do tronco; o antebraço e a mão passam
// na frente do seio, com o dorso para fora e os dedos apontando para dentro do peito.
const CARESS_FRAMES = 72
const FAR_ELBOW: Pt = [409, 164]
const FAR_REST: Pt = [402, 190]
const STROKE: [Pt, Pt] = [[402, 170], [398, 161]]
const ease = (u: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2
const mixPt = (a: Pt, b: Pt, u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
const CARESS_ALL = Array.from({ length: CARESS_FRAMES + 1 }, (_, i) => {
  const t = (18 * i) / CARESS_FRAMES
  const reach = ease((t - 11.5) / 1.5) - ease((t - 16) / 1.5)
  const press = t > 13 && t < 16 ? (1 - Math.cos((2 * Math.PI * (t - 13)) / 1.5)) / 2 : 0
  const wrist = mixPt(FAR_REST, mixPt(STROKE[0], STROKE[1], press), reach)
  const elbow = ik(FAR_SHOULDER, wrist, dist(FAR_SHOULDER, FAR_ELBOW), dist(FAR_ELBOW, FAR_REST), -1)
  const fore = (angleOf(elbow, wrist) + 360) % 360
  return {
    upper: capsule(FAR_SHOULDER, elbow, 6.6, 5.2),
    fore: capsule(elbow, wrist, 5.2, 4.6),
    at: `${num(wrist[0])} ${num(wrist[1])}`,
    turn: num(fore + (200 - 16 * press - fore) * reach),
    press,
    reach,
    elbow,
    wrist,
  }
})
// Mão aberta vista pelo dorso, do punho (0, 0) para os dedos em +x, polegar em +y.
const OPEN_HAND = 'M-2 -4.2C2 -4.8 7 -5 10 -4.8C12.6 -4.9 15 -4.8 16.6 -4.2C17.6 -3.8 17.6 -2.6 16.8 -2.4C18.4 -2.4 19.4 -1.8 19.4 -1C19.4 -0.2 18.8 0 18.4 0C19.8 0.2 20.4 0.8 20.2 1.6C20 2.4 19.4 2.4 18.8 2.4C19.6 2.8 19.6 3.8 18.8 4.2C16.8 4.8 13 4.8 10 4.6C7 4.6 2 4.8 -2 4.6Z'
const OPEN_FINGERS = 'M11 -2.6Q14.5 -2.4 17 -2.4M11 -0.2Q15 0 18.4 0M11 2.2Q15 2.4 18.8 2.4'
const OPEN_THUMB = 'M1 4.2C3.6 6.2 6.8 7.8 10.2 8.6C11.6 8.9 12.4 7.8 11.4 7C9.6 6 8.4 5.4 7.4 4.6'
// Detalhes da mão aberta da carícia (no mesmo espaço dela): os tendões do dorso, os nós dos dedos, as unhas nas pontas
// (x, y, tamanho), com a meia-lua clara e o brilho, e a unha do polegar, que aponta para os dedos.
const OPEN_TENDONS = 'M1 -2.6Q5 -2.7 9.6 -2.9M1 -0.6Q5 -0.6 10 -0.4M1 1.4Q5 1.6 10 1.9'
const OPEN_KNUCKLES = 'M10.4 -3.8Q11.1 -3 10.6 -2.2M10.8 -1.4Q11.5 -0.4 11 0.4M10.8 1Q11.5 2 11 2.8M10.4 3.1Q11 3.7 10.6 4.3'
const OPEN_JOINTS = 'M14.2 -3.9Q14.6 -3.3 14.3 -2.7M15.6 -1.6Q16 -0.9 15.7 -0.3M16 0.9Q16.4 1.6 16.1 2.2M15 3.1Q15.4 3.6 15.1 4.1'
const OPEN_NAILS: [number, number, number][] = [[15.6, -3.3, 0.85], [17.8, -1, 0.95], [18.6, 1.4, 1], [17.4, 3.4, 0.85]]
const THUMB_NAIL: Pt = [10.4, 7.7]
// Unhas da Hand na mão da isca, no espaço dela: as da Hand com a ponta do dedo corada pela carícia.
const HAND_NAILS: [number, number, number, number][] = [[284.8, 149, 4, 0.8], [284.6, 152.6, 0, 0.8], [284.9, 156.2, -4, 0.8], [286.5, 159.2, -20, 0.75]]

// Luz e sombra dos braços. Cada osso (cápsula de a a b) ganha uma curva rente à borda iluminada, a de cima (a lanterna
// e o luar vêm do alto), e outra rente à de baixo, na sombra; as duas abaulam no meio, como o músculo. O cotovelo
// ganha a dobra do lado de dentro do ângulo entre braço e antebraço.
const rad = (deg: number) => (deg * Math.PI) / 180
const litSide = (a: Pt, b: Pt) => {
  const n = angleOf(a, b) - 90
  return Math.sin(rad(n)) < 0 ? n : n + 180
}
const limbEdge = (a: Pt, b: Pt, r1: number, r2: number, lit: boolean) => {
  const n = litSide(a, b) + (lit ? 0 : 180)
  const along = (t: number, k: number) => add(mixPt(a, b, t), polar((r1 + (r2 - r1) * t) * k, n))
  return `M${pt(along(0.16, 0.6))}Q${pt(along(0.45, 1))} ${pt(along(0.84, 0.6))}`
}
const elbowFold = (a: Pt, e: Pt, b: Pt) => {
  const [ua, ub] = [polar(1, angleOf(e, a)), polar(1, angleOf(e, b))]
  const inner = angleOf([0, 0], add(ua, ub))
  const c = add(e, polar(2.4, inner))
  return `M${pt(add(c, polar(2.2, inner + 90)))}Q${pt(add(c, polar(1.2, inner)))} ${pt(add(c, polar(2.2, inner - 90)))}`
}
type ArmLight = { upperLit: string; upperShade: string; foreLit: string; foreShade: string; fold: string }
const armLight = (s: Pt, e: Pt, w: Pt, [r1, r2, r3]: number[]): ArmLight => ({
  upperLit: limbEdge(s, e, r1, r2, true),
  upperShade: limbEdge(s, e, r1, r2, false),
  foreLit: limbEdge(e, w, r2, r3, true),
  foreShade: limbEdge(e, w, r2, r3, false),
  fold: elbowFold(s, e, w),
})
const NEAR_LIGHT = [armLight(SHOULDER, [298, 149], [266, 147], [7, 5.4, 4.8])]
const FAR_LIGHT = [armLight(FAR_SHOULDER, FAR_ELBOW, FAR_REST, [6.6, 5.2, 4.6])]
const LURE_LIGHT = framesOf(1, (i) => {
  const { wrist, elbow } = lureJoints(i)
  return armLight(SHOULDER, elbow, wrist, [7, 5.4, 4.6])
})
// Escamas que sobem pela borda de baixo do antebraço a partir da faixa de 50%: duas fileiras de arcos virados para o
// punho, a de fora mais cheia.
const armScales = (a: Pt, b: Pt, r1: number, r2: number) => {
  const dir = angleOf(a, b)
  const n = litSide(a, b) + 180
  return [0.3, 0.44, 0.58, 0.72, 0.86, 0.37, 0.51, 0.65, 0.79]
    .map((t, i) => {
      const c = add(mixPt(a, b, t), polar((r1 + (r2 - r1) * t) * (i < 5 ? 0.6 : 0.2), n))
      return `M${pt(add(c, polar(1.2, dir + 90)))}Q${pt(add(c, polar(1.8, dir)))} ${pt(add(c, polar(1.2, dir - 90)))}`
    })
    .join('')
}
// Veias azuladas na face de baixo do antebraço, como as do peito, fora da isca.
const forearmVein = (e: Pt, w: Pt) => {
  const n = litSide(e, w) + 180
  const q = (t: number, k: number) => pt(add(mixPt(e, w, t), polar(k, n)))
  return `M${q(0.15, 1.2)}C${q(0.35, 2.2)} ${q(0.55, 0.6)} ${q(0.85, 1.6)}M${q(0.45, 1.3)}Q${q(0.6, 2.6)} ${q(0.75, 3)}`
}
const NEAR_VEIN = forearmVein([298, 149], [266, 147])
const FAR_VEIN = forearmVein(FAR_ELBOW, FAR_REST)
const NEAR_SCALES = armScales([298, 149], [266, 147], 5.4, 4.8)
const FAR_SCALES = armScales(FAR_ELBOW, FAR_REST, 5.2, 4.6)
const CARESS_LIGHT = CARESS_ALL.map(({ elbow, wrist }) => armLight(FAR_SHOULDER, elbow, wrist, [6.6, 5.2, 4.6]))
// Luz quente da lanterna do barco, à esquerda (até ela se apagar, a 25%), e o luar frio à direita.
const LANTERN = '#FFD6A8'
const MOON = '#CFE6F2'
// Luz na pele: branco puro sobre o bege a acinzenta, por isso um branco quente.
export const GLOW = '#FFF3EA'

// Serpente: tubo pela espinha (Catmull-Rom), com o ventre de placas de um lado e o dorso de escamas e manchas.
const STEPS = 8
type Tube = { body: string; belly: string; scutes: string; scales: string; spots: string; ridge: string; sides: string }
function tube(spine: Pt[], halves: number[], side: number): Tube {
  const pts: Pt[] = []
  const hs: number[] = []
  spine.slice(0, -1).forEach((b, i) => {
    const a = spine[Math.max(0, i - 1)]
    const c = spine[i + 1]
    const e = spine[Math.min(spine.length - 1, i + 2)]
    const curve: Pt[] = [b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6], c]
    for (let k = 0; k < STEPS; k++) {
      pts.push(bez(curve, k / STEPS))
      hs.push(halves[i] + ((halves[i + 1] - halves[i]) * k) / STEPS)
    }
  })
  pts.push(spine[spine.length - 1])
  hs.push(halves[halves.length - 1])
  const off = (k: number, s: number): Pt => {
    const a = pts[Math.max(0, k - 1)]
    const b = pts[Math.min(pts.length - 1, k + 1)]
    const d = dist(a, b) || 1
    return [pts[k][0] - ((b[1] - a[1]) / d) * hs[k] * s, pts[k][1] + ((b[0] - a[0]) / d) * hs[k] * s]
  }
  const ks = pts.map((_, k) => k)
  const back = [...ks].reverse()
  const line = (s: number, order: number[], join = 'M') => order.map((k, n) => `${n ? 'L' : join}${pt(off(k, s))}`).join('')
  const ring = (k: number, r: number) => {
    const [x, y] = off(k, -side * 0.5)
    return `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * 0.7)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r * 0.7)} 0 1 0 ${num(-r * 2)} 0`
  }
  return {
    body: `${line(1, ks)}${line(-1, back, 'L')}Z`,
    belly: `${line(side * 0.2, ks)}${line(side * 0.97, back, 'L')}Z`,
    scutes: ks.filter((k) => k % 2 === 0 && k > 0).map((k) => `M${pt(off(k, side * 0.2))}L${pt(off(k, side * 0.97))}`).join(''),
    scales: ks.filter((k) => k % 2).map((k) => `M${pt(off(k, -side * 0.15))}L${pt(off(k + 1, -side * 0.5))}L${pt(off(k, -side * 0.85))}`).join(''),
    spots: ks.filter((k) => k % 3 === 1 && hs[k] > 6).map((k) => ring(k, hs[k] * 0.17)).join(''),
    ridge: line(-side * 0.72, ks),
    sides: `${line(1, ks)}${line(-1, ks)}`,
  }
}

// Espinha da serpente em pé: desce da cintura, faz a volta da frente no chão e a de trás, e a cauda sobe à esquerda.
// A volta de trás (BACK) é desenhada antes, atrás do resto.
const FRONT: Pt[] = [[362, 199], [360, 226], [334, 258], [338, 288], [392, 300], [468, 300], [530, 288], [548, 268]]
const FRONT_HALF = [26.5, 30, 28, 26, 25, 23, 21, 19]
const BACK_HALF = [21, 19, 17, 15, 13, 11, 9, 6, 2.5]
const backSpine = (i: number, amp: number): Pt[] => [
  [530, 288], [548, 268], [512, 252], [446, 248], [380, 250], [316, 256],
  [274 + 2 * amp * wave(i, 1, 0.1), 248],
  [254 + 6 * amp * wave(i, 1, 0.25), 228 + 2 * amp * wave(i, 2, 0)],
  [262 + 12 * amp * wave(i, 1, 0.45), 206 + 4 * amp * wave(i, 1, 0.7)],
]
// Derrotada, o tronco gira FALL graus em volta da cintura e desce DROP até o chão (index.css): a serpente se estica
// deitada para a direita a partir da cintura caída, e a volta de trás afrouxa no chão.
const WAIST: Pt = [362, 192]
const FALL = -95
const DROP = 66
// Começa 7 para dentro do quadril tombado, como em pé começa 7 acima dele, com a mesma largura do quadril, e sai
// perpendicular à borda dele (o tronco gira FALL, a borda fica quase em pé) antes de descer ao chão.
const FRONT_DEAD: Pt[] = [[369, 257], [400, 255], [434, 266], [474, 278], [516, 280], [556, 282], [590, 284], [616, 286]]
const BACK_DEAD: Pt[] = [[590, 284], [616, 286], [604, 266], [560, 262], [510, 262], [460, 262], [420, 262], [394, 258], [376, 252]]
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const FALL_FRAMES = 24
// Andamento do tombo em nure-slump (index.css): parado até 15% e depois ease-in, cubic-bezier(.42, 0, 1, 1), resolvido
// por bisseção para os quadros da serpente e do cabelo andarem junto com o tronco.
const slump = (u: number) => {
  if (u <= 0.15) return 0
  const x = (u - 0.15) / 0.85
  let lo = 0
  let hi = 1
  for (let k = 0; k < 24; k++) {
    const t = (lo + hi) / 2
    if (3 * (1 - t) ** 2 * t * 0.42 + 3 * (1 - t) * t * t + t ** 3 < x) lo = t
    else hi = t
  }
  return 3 * (1 - lo) * lo * lo + lo ** 3
}
const falling = (from: Pt[], to: Pt[], halves: number[], side: number) => Array.from({ length: FALL_FRAMES + 1 }, (_, i) => {
  const t = slump(i / FALL_FRAMES)
  return tube(from.map((p, k) => mix(p, to[k], t)), halves, side)
})
const FRONT_TUBE = tube(FRONT, FRONT_HALF, 1)

// Sombra da serpente sob a água da poça, na isca.
const SUNKEN = tube([[362, 262], [372, 280], [420, 290], [480, 290], [520, 280], [500, 268], [440, 266]], [26, 25, 23, 20, 16, 12, 8], 1)

// Cabelo de trás: em pé desce colado pelas costas até a volta de trás da serpente; na isca boia na água à direita.
const hairSpine = (i: number, amp: number): Pt[] => [
  [364, 66],
  [394 + 3 * amp * wave(i, 1, 0.1), 124],
  [404 + 5 * amp * wave(i, 1, 0.35), 196],
  [438 + 9 * amp * wave(i, 1, 0.6), 248 + 3 * amp * wave(i, 1, 0.85)],
]
const lureHairSpine = (i: number, amp: number): Pt[] => [
  [364, 66],
  [394 + 2 * amp * wave(i, 1, 0.1), 124],
  [402 + 3 * amp * wave(i, 1, 0.3), 178],
  [474 + 8 * amp * wave(i, 1, 0.55), 196 + 2 * amp * wave(i, 2, 0.2)],
]
// Ponto do desenho em pé levado ao cenário com o tronco tombado a fração p, e a volta.
const turn = (c: Pt, q: Pt, deg: number) => add(c, polar(dist(c, q), angleOf(c, q) + deg))
const fallen = (p: number, q: Pt) => add(turn(WAIST, q, FALL * p), [0, DROP * p])
const raised = (p: number, [x, y]: Pt) => turn(WAIST, [x, y - DROP * p], -FALL * p)
// Na queda o cabelo não gira com o tronco: pende da raiz na vertical do cenário, vai ficando reto sob ela, e o que
// passa do chão se deita molhado para a direita, rumo ao quadril dela. Recebe a espinha em pé e devolve cada quadro de volta no desenho em
// pé, que é o que o tronco gira.
const GROUND = 297
const hang = (p: number, spine: Pt[]) => {
  const [rx, ry] = fallen(p, spine[0])
  return spine.map(([x, y]): Pt => {
    const dx = (x - spine[0][0]) * (1 - p)
    const over = ry + y - spine[0][1] - GROUND
    return raised(p, over > 0 ? [rx + dx + over, GROUND] : [rx + dx, ry + y - spine[0][1]])
  })
}
// As mechas do rosto ficam dentro de HEAD e da inclinação da cabeça (HEAD_TILT da derrota, em volta de 354 116).
const HEAD_PIVOT: Pt = [354, 116]
const headToBody = ([x, y]: Pt, tilt: number) => turn(HEAD_PIVOT, [350 + 1.14 * (x - 350), 109 + 1.14 * (y - 104)], tilt)
const fromHead = (q: Pt) => headToBody(q, HEAD_TILT[4])
const toHead = (q: Pt): Pt => {
  const [x, y] = turn(HEAD_PIVOT, q, -HEAD_TILT[4])
  return [350 + (x - 350) / 1.14, 104 + (y - 109) / 1.14]
}
const wetLock = (spine: Pt[]) => lock(spine, 20, 30, 7, 11)
const sideSpine = (i: number, amp: number, root: Pt, end: Pt, seed: number): Pt[] => [
  root,
  [root[0] + (end[0] - root[0]) * 0.1, root[1] + 30],
  [end[0] + 2 * amp * wave(i, 1, seed * 0.1), end[1] - 30],
  [end[0] + 3 * amp * wave(i, 1, seed * 0.1 + 0.3), end[1]],
]
// Raiz da mecha de cá com o topo reto inteiro dentro do CAP: na borda dele (341, 72) o topo sobrava abaixo da franja,
// e mais à esquerda o canto saía pela lateral da cabeça.
const NEAR_ROOT: Pt = [342, 64]
const sideLock = (i: number, amp: number, root: Pt, end: Pt, seed: number) => lock(sideSpine(i, amp, root, end, seed), 4, 6.5, 4, seed)
// Na isca a mecha de lá desce pela lateral do tronco, por dentro do cotovelo; a ponta abre um pouco quando o cotovelo
// sai para a carícia.
const CARESS_LOCK = CARESS_ALL.map(({ reach }) => lock(sideSpine(0, 0, [378, 76], [392 + 5 * reach, 172], 5), 4, 6.5, 4, 5))
const fallFrames = <T,>(draw: (p: number) => T) => Array.from({ length: FALL_FRAMES + 1 }, (_, i) => draw(slump(i / FALL_FRAMES)))
const sideFall = (root: Pt, end: Pt, seed: number) => fallFrames((p) => lock(hang(p, sideSpine(0, 0, root, end, seed).map(fromHead)).map(toHead), 4, 6.5, 4, seed))
// Mechas molhadas grudadas na testa e no rosto; de 25% para baixo o cabelo cai sobre ele.
const FRINGE = 'M350 54C346 60 344 66 344.6 72C346 66 348 60 352.4 55ZM358 53C356 60 356 66 358.4 71C359 64 360 59 361 54ZM366 55C369 60 370 66 369 71C368 65 366.4 60 363.6 56Z'
const PLASTERED = 'M353 56C349 70 348 84 351.4 98C350.6 84 352 70 355.6 57ZM362 57C364.4 72 362 86 363 101C365 86 367 72 364.6 57Z'
// Pente de casco de tartaruga no alto da cabeça; cai na rocha a 50%.
const KUSHI = 'M357 50C362 44 372 42 380 46L382 52C374 49 365 50 359 55Z'
const KUSHI_TEETH = 'M361 54l1 3M364 52.6l1 3M367.4 51.6l.8 3M370.8 51l.6 3M374 51l.4 3M377.4 51.4l.2 3'

// Gotas que pingam do cabelo, do queixo e dos dedos; o resto da água escorre em brilhos pela pele.
const DRIPS: Pt[] = [[440, 252], [352, 106], [262, 152], [404, 198], [318, 172]]
const STREAMS = 'M327 156C326 163 328 169 331 176M398 146C399 153 399 161 397 168M372 176C372 182 373 188 372 196'
// Escamas pequenas sobre a pele: grade em meia-lua, só nas laterais e no baixo-ventre.
const SKIN_SCALES = Array.from({ length: 9 }, (_, r) => Array.from({ length: 14 }, (_, c): Pt => [318 + c * 6 + (r % 2) * 3, 202 - r * 5.2])).flat()

// Feridas da serpente, um conjunto a mais por faixa (≤75%, ≤50%, ≤25%): garradas no dorso da volta da frente, um rasgo
// com as escamas soltas e uma mordida na volta de trás. Sangram, escorrem e empoçam.
const WOUNDS = [
  { d: 'M398 284L410 296M406 282L418 294M414 282L426 293', ends: [[410, 296], [426, 293]] as Pt[] },
  { d: 'M470 286C478 290 488 290 496 286M476 290L470 300M490 290L494 300', ends: [[470, 300], [494, 300]] as Pt[] },
  { d: 'M520 252L528 258L524 264M532 250L538 258', ends: [[524, 264]] as Pt[] },
]
// A 50% ela também leva três arranhões no flanco de cá.
const SCRATCH = 'M337 180L343 190M340 177L346 187M344 176L349 184'

// Algas (wakame) que ela traz do fundo do mar: enroscadas no cabelo das costas e largadas sobre a volta da frente.
const KELP_HAIR = 'M406 146C412 158 406 170 411 182C415 192 411 202 415 212C418 220 416 228 419 236'
const KELP_COIL = 'M484 284C490 274 502 274 508 284C514 294 526 294 534 286C538 282 544 282 548 286'
const KELP_LEAVES = 'M409 160q7 -4 9 -12M408 176q-7 2 -10 -6M413 196q7 -2 9 -10M414 216q-6 3 -10 -4M496 278q-2 -8 4 -12M520 292q4 7 12 6'
// Cracas e conchinhas no dorso da volta de trás, que fica parada (a cauda é que se mexe).
const BARNACLES: [number, number, number][] = [[500, 244, 2.6], [507, 250, 2], [472, 242, 2.2], [464, 248, 1.6], [430, 243, 2.4], [438, 249, 1.8]]
// A 50% os dedos da mão estendida ganham membrana e garras escuras, de bicho do mar.
const WEBBING = 'M245 139.8L237 139.6L237.4 142.4L245 141.8ZM245 143.4L236.4 144.4L237 146.8L245.4 145.6ZM246 147L239 150.2L240.4 152L248.6 148.6Z'
// A 25% as placas do ventre da serpente sobem pelo meio da barriga, cobrindo o umbigo.
const PLATES = [196, 191, 186, 181, 176].map((y, k) => `M${350 + k} ${y}H${376 - k}V${y - 4.6}H${350 + k}Z`).join('')
// Mechas molhadas grudadas no ombro e no braço de cá.
const STUCK = 'M335 120C331 127 328 135 326 145M339 119C336 125 334 131 333 139M332 132C325 136 316 140 308 144'
// Reflexo dela na poça (isca): o desenho em pé espelhado na linha d'água, que fica 64 abaixo na isca.
const MIRROR = `matrix(1 0 0 -1 0 ${2 * WATERLINE - 64})`

// Golpe do aluno: a fisga do pescador (yasu de três dentes, de bambu, com a linha amarrada no cabo). Desenhada com a
// ponta na origem, apontando para +x; SPEAR_AT põe a ponta dentro do flanco de cá, e o cabo sai para baixo e para a
// esquerda, por cima do mar entre o braço estendido e a ponta da cauda, sem cruzar o barco.
const SPEAR_AT: Pt = [341, 184]
const SPEAR_TURN = -9
const SHAFT = 'M-160 -2.7L-40 -2.2L-40 2.2L-160 2.7Z'
const SHAFT_NODES = 'M-144 -2.9V2.9M-118 -2.8V2.8M-92 -2.7V2.7M-66 -2.6V2.6'
const LASHING = 'M-50 -2.8L-48 2.8M-47.2 -2.8L-45.2 2.8M-44.4 -2.8L-42.4 2.8'
const COLLAR = 'M-40 -2.8H-33V2.8H-40Z'
const YOKE = 'M-29 -7.6Q-36 0 -29 7.6M-33 0H-29'
const PRONGS = 'M-29 -7.6L-8 -7.1M-29 7.6L-8 7.1M-29 0H-8'
// O pedaço dos dentes que entra na carne: some enquanto a fisga está cravada e volta quando ela é arrancada.
const BITE = 'M-8 -7.1L-1 -7M-8 7.1L-1 7M-8 0H2M-1 -7L-6 -4.8M-1 7L-6 4.8M2 0L-3 -2.2'
// A linha frouxa enquanto a fisga treme cravada; esticada no voo e no puxão.
const LINE_TAUT = 'M-160 0C-260 10 -400 18 -560 30'
const LINE_SLACK = 'M-160 0C-214 46 -330 62 -560 30'
const STREAKS = 'M-180 -8H-300M-190 3H-342M-174 11H-254'
const STAR = `M${Array.from({ length: 16 }, (_, k) => pt(polar(k % 2 ? 3.5 : k % 4 ? 11 : 18, k * 22.5 - 9))).join('L')}Z`
// Espirros para o lado de onde a fisga veio (esquerda, um pouco para cima e para baixo): sangue na entrada e no
// puxão, água da pele molhada; [deslocamento, raio].
const spray = (n: number, seed: number, from: number, to: number, reach: number) =>
  Array.from({ length: n }, (_, k): [Pt, number] => [
    polar(reach * (0.5 + noise(seed + k) * 0.7), from + ((to - from) * (k + noise(seed + k + 40))) / n),
    0.9 + noise(seed + k + 80) * 1.6,
  ])
const BLOOD_IN = spray(10, 300, 130, 250, 46)
const BLOOD_OUT = spray(7, 340, 150, 230, 34)
const WET = spray(9, 380, 100, 290, 60)
// Golpe do aluno na primeira metade da luta (a fisga vem da metade em diante): a pedra da praia atirada em arco, que
// bate no flanco dela, volta e cai na rocha (na isca ela está mais baixa, e a pedra afunda na poça). A origem é o ponto
// do golpe, na borda do flanco, onde a fisga também entra.
const PEBBLE_AT: Pt = [333, 185]
const PEBBLE = blob([-7.5, 0], 7.2, 5.6, 12, 0.18)
const CHIPS = spray(5, 420, 140, 260, 26)
// Ataque dela: a língua comprida que lambe o aluno, saindo da boca.
// A língua começa na boca (MOUTH, no espaço de HEAD), levada ao corpo com a inclinação da cabeça de cada faixa; num
// ponto fixo do corpo ela saía pelo nariz.
const MOUTH: Pt = [351.4, 100.8]
const tongue = (s: number) => `M${pt(headToBody(MOUTH, HEAD_TILT[s]))}${TONGUE}`
const TONGUE = 'C330 104 300 98 270 110C240 122 206 118 172 128C146 136 124 132 104 142C96 146 94 154 100 158'

// Poça da maré na isca, com as rochas da borda e as ondas da água em volta da cintura.
// Poça rasa em perspectiva na plataforma, com a borda de rocha em volta, centrada no corpo dela e com a linha d'água
// perto do meio.
const POOL = blob([364, 264], 142, 24, 21, 0.1)
const FLOATING = 'M392 258C410 262 428 256 446 262C462 266 478 258 496 262M398 262C414 268 432 262 450 268C466 272 480 266 494 268M386 256C404 252 420 258 436 254'

/**
 * Verdadeiro só por ms depois de on virar verdadeiro: marca uma passagem que anima uma vez. A troca é guardada no
 * próprio render, senão o estado novo aparece um quadro antes da animação.
 */
function useTurnOn(on: boolean, ms: number) {
  const [was, setWas] = useState(on)
  const [fresh, setFresh] = useState(false)
  if (was !== on) {
    setWas(on)
    setFresh(on)
  }
  useEffect(() => {
    if (!fresh) return
    const timer = setTimeout(() => setFresh(false), ms)
    return () => clearTimeout(timer)
  }, [fresh, ms])
  return fresh
}

/**
 * Troca de faixa por ms: 'worse' quando ela perde uma faixa e 'better' quando um erro do aluno a cura de volta para a
 * anterior. n muda a cada troca, para a animação recomeçar mesmo com duas trocas seguidas no mesmo sentido.
 */
export function useShift(s: number, ms: number) {
  const [seen, setSeen] = useState(s)
  const [shift, setShift] = useState<{ dir: 'worse' | 'better'; n: number } | null>(null)
  if (seen !== s) {
    setSeen(s)
    setShift({ dir: s > seen ? 'worse' : 'better', n: (shift?.n ?? 0) + 1 })
  }
  useEffect(() => {
    if (!shift) return
    const timer = setTimeout(() => setShift(null), ms)
    return () => clearTimeout(timer)
  }, [shift, ms])
  return shift
}

// Uma vez só, disparada pelo componente ao chegar à derrota: fica no último quadro, o desenho de antes de disparar.
const once = (frames: string[], dur: string) => (STILL ? null : <animate className="nure-once" attributeName="d" values={frames.join(';')} dur={dur} begin="indefinite" fill="freeze" />)

function Serpent({ t, s, play }: { t: Tube[]; s: number; play: (frames: string[]) => ReactNode }) {
  const def = useDef()
  const part = (key: keyof Tube) => t.map((f) => f[key])
  const last = t[t.length - 1]
  return (
    <g>
      <path d={last.body} fill={DORSAL[s]}>{play(part('body'))}</path>
      <path d={last.body} fill={def.url('nure-scale-gloss')}>{play(part('body'))}</path>
      <path d={last.scales} fill="none" stroke={SPOT} strokeWidth={0.7} opacity={0.55}>{play(part('scales'))}</path>
      <path d={last.spots} fill={SPOT} opacity={0.8}>{play(part('spots'))}</path>
      <path d={last.ridge} fill="none" stroke="#C8E0D4" strokeWidth={1.4} strokeLinecap="round" opacity={SHEEN[s]}>{play(part('ridge'))}</path>
      <path d={last.belly} fill={VENTRAL[s]}>{play(part('belly'))}</path>
      <path d={last.scutes} fill="none" stroke="#7A7250" strokeWidth={0.8} opacity={0.8}>{play(part('scutes'))}</path>
      <path d={last.sides} fill="none" stroke="#141E1A" strokeWidth={1}>{play(part('sides'))}</path>
    </g>
  )
}

// Na isca cada seio acompanha o braço que sobe: ergue-se e gira a ponta para o lado dele, em torno da raiz; o de lá quase não
// mexe. Vale para o desenho e para o recorte do tronco, que precisa cobrir o seio onde ele estiver. O pivô é relativo a
// (362, 141), o transform-origin de .nure-jiggle, que o CSS também aplica a este transform.
const RAISE = framesOf(1, raise)
const SWAY: [number, number][] = [[5, 2.4], [1.5, 0.8]]
// Censurada (caress falso), o seio de lá não cede sob a mão, que fica no quadril.
const sway = (k: number, lure: boolean, caress = true) => {
  if (!lure || STILL) return null
  const [[x, y]] = BUST[k]
  const [deg, lift] = SWAY[k]
  return (
    <>
      <animateTransform attributeName="transform" type="translate" values={RAISE.map((p) => `0 ${num(-lift * p)}`).join(';')} dur="9s" repeatCount="indefinite" />
      <animateTransform attributeName="transform" type="rotate" additive="sum" values={RAISE.map((p) => `${num(deg * p)} ${x - 362} ${y - 14 - 141}`).join(';')} dur="9s" repeatCount="indefinite" />
      {/* O de lá cede para cima e para dentro sob a mão que o acaricia. */}
      {k === 1 && caress && <animateTransform attributeName="transform" type="translate" additive="sum" values={CARESS_ALL.map((c) => `${num(-0.8 * c.press)} ${num(-1.6 * c.press)}`).join(';')} dur="18s" repeatCount="indefinite" />}
    </>
  )
}

// Gota d'água parada na pele: a sombra que ela deita para baixo, o corpo translúcido e o ponto de luz em cima.
export function Droplet({ at: [x, y], r = 1 }: { at: Pt; r?: number }) {
  return (
    <g>
      <ellipse cx={x + 0.3 * r} cy={y + 0.6 * r} rx={0.8 * r} ry={1.1 * r} fill="#000000" opacity={0.05} />
      <ellipse cx={x} cy={y} rx={0.75 * r} ry={1 * r} fill="#FFFFFF" opacity={0.18} />
      <ellipse cx={x + 0.2 * r} cy={y + 0.45 * r} rx={0.45 * r} ry={0.35 * r} fill="#FFFFFF" opacity={0.2} />
      <circle cx={x - 0.25 * r} cy={y - 0.4 * r} r={0.26 * r} fill="#FFFFFF" opacity={0.75} />
    </g>
  )
}

// Rosto molhado, no espaço de HEAD (o rosto vem de FACE_FIT, a 0,29 da escala dele): a água da lavagem escorrendo, o
// brilho no lábio de baixo (na moça), gotas nas maçãs e no queixo e, na cobra, o bafo que condensa no frio da noite, em baforadas que saem da boca
// para o lado do aluno.
const LIP_GLOSS: Pt = [351.6, 101.2]
const FACE_BEADS: [number, number, number][] = [[344.4, 94, 0.55], [364.2, 92.4, 0.6], [353.6, 105.6, 0.55]]
const BREATHS = [0, 1.4, 2.8]
// Enquanto lava o cabelo de olhos fechados (até 42% do ciclo de 18 s, como nure-wash), a água desce da franja pelas
// têmporas e pelas faces até o queixo.
const WASH_RUNS = ['M345.4 64C344.6 72 344 80 344.6 88C345 92 346.6 96 348.6 100', 'M366 63C367 71 367.6 79 366.6 87C365.8 93 362 99 357.6 104', 'M356.6 66C357 70 357.2 74 357 77']
function FaceWet({ lure, cold }: { lure: boolean; cold: boolean }) {
  return (
    <g>
      {lure && !STILL && (
        <g fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeLinecap="round" strokeDasharray="3 6" opacity={0}>
          <animate attributeName="opacity" values="0.3;0.3;0;0" keyTimes="0;0.4;0.43;1" dur="18s" repeatCount="indefinite" />
          {WASH_RUNS.map((d) => (
            <path key={d} d={d}>
              <animate attributeName="stroke-dashoffset" values="9;0" dur="0.9s" repeatCount="indefinite" />
            </path>
          ))}
        </g>
      )}
      {lure && <ellipse cx={LIP_GLOSS[0]} cy={LIP_GLOSS[1]} rx="0.8" ry="0.28" fill="#FFFFFF" opacity={0.7} />}
      {FACE_BEADS.map(([x, y, r]) => (
        <Droplet key={x} at={[x, y]} r={r} />
      ))}
      {cold &&
        !STILL &&
        BREATHS.map((delay) => {
          const timing = { dur: '4.2s', begin: `${delay}s`, repeatCount: 'indefinite' }
          return (
            <ellipse key={delay} cx="348.6" cy="100.4" rx="1" ry="0.7" fill="#DCE8EE" opacity={0}>
              <animate attributeName="cx" values="348.6;336" {...timing} />
              <animate attributeName="cy" values="100.4;96" {...timing} />
              <animate attributeName="rx" values="1;5" {...timing} />
              <animate attributeName="ry" values="0.7;3" {...timing} />
              <animate attributeName="opacity" values="0;0.3;0" keyTimes="0;0.2;1" {...timing} />
            </ellipse>
          )
        })}
    </g>
  )
}

// Cintilas: a luz pega numa gota da pele molhada e pisca, uma estrela de quatro pontas que abre e some. Cada uma tem
// o seu atraso no ciclo de 5 s, para não piscarem juntas.
const SPARKLE = 'M0 -1.8L0.28 -0.28L1.8 0L0.28 0.28L0 1.8L-0.28 0.28L-1.8 0L-0.28 -0.28Z'
const TORSO_SPARKLES: [number, number, number][] = [[340, 127.4, 0], [384.6, 128.4, 1.7], [357.2, 186, 3.1], [379.2, 188.2, 4.2]]
export function Sparkle({ at: [x, y], delay }: { at: Pt; delay: number }) {
  if (STILL) return null
  const timing = { keyTimes: '0;0.08;0.16;1', dur: '5s', begin: `${delay}s`, repeatCount: 'indefinite' }
  return (
    <path d={SPARKLE} fill="#FFFFFF" opacity={0} transform={`translate(${x} ${y})`}>
      <animate attributeName="opacity" values="0;0.95;0;0" {...timing} />
      <animateTransform attributeName="transform" type="scale" additive="sum" values="0.2;1;0.2;0.2" {...timing} />
    </path>
  )
}

// Anatomia do tronco por cima da pele, dentro do recorte do corpo: pescoço, ombros, clavículas, colo, esterno,
// costelas, ventre e quadril, com a luz da lanterna na borda, a água empoçada nas clavículas, as pintas, as gotas e as
// cintilas. Na moça o colo cora (mais na carícia), a axila se abre com o braço que sobe, o ombro arrepia e avermelha
// com a água fria e a linha da poça balança na cintura; na cobra a pele fina mostra as veias, arrepia de frio e leva
// uma fita de alga grudada no quadril.
function Anatomy({ tone, flesh, lure, lantern }: { tone: string; flesh: string; lure: boolean; lantern: boolean }) {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={THROAT} stroke={flesh} strokeWidth={2.4} opacity={0.16} />
      <path d={THROAT_FOLD} stroke={flesh} strokeWidth={0.5} opacity={0.3} />
      <path d={NECK_MUSCLES} stroke={flesh} strokeWidth={0.7} opacity={0.35} />
      <path d={NECK_LIGHT} stroke={GLOW} strokeWidth={0.6} opacity={0.2} />
      <path d={TRAPEZIUS} stroke={flesh} strokeWidth={0.7} opacity={0.18} />
      <path d={ACROMION} stroke={flesh} strokeWidth={0.6} opacity={0.4} />
      <path d={CLAVICLE_HOLLOW} stroke={flesh} strokeWidth={1.6} opacity={0.16} />
      <path d={CLAVICLES} stroke={tone} strokeWidth={0.8} opacity={0.45} />
      <path d={CLAVICLE_LIGHT} stroke={GLOW} strokeWidth={0.6} opacity={0.4} />
      <path d={NOTCH} fill={flesh} opacity={0.3} />
      <path d="M356 122Q359 126 362 122" stroke={tone} strokeWidth={0.7} opacity={0.45} />
      {/* Rubor do colo na moça, que sobe com a carícia; na cobra, um frio azulado. */}
      <ellipse cx="362" cy="140" rx="24" ry="11" fill={def.url('nure-blush')} opacity={0.7}>
        {lure && !STILL && !censored && <animate attributeName="opacity" values={CARESS_ALL.map((c) => num(0.7 + 0.3 * c.reach)).join(';')} dur="18s" repeatCount="indefinite" />}
      </ellipse>
      <path d={PECTORALS} stroke={flesh} strokeWidth={1.2} opacity={0.12} />
      <ellipse cx="362" cy="152" rx="3" ry="14" fill={flesh} opacity={0.05} />
      {!lure && <path d={VEINS} stroke="#8494B8" strokeWidth={0.5} opacity={0.32} />}
      <path d={RIBS} stroke={flesh} strokeWidth={0.7} opacity={0.22} />
      <path d={OBLIQUES} stroke={flesh} strokeWidth={1.6} opacity={0.1} />
      {ABS.map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="3.4" ry="5" fill={flesh} opacity={0.04} />
      ))}
      <path d="M362 168C363 174 364 178 365 181" stroke={tone} strokeWidth={0.6} opacity={0.35} />
      {/* Umbigo: covinha suave, fenda curta com sombra em cima e luz na borda de baixo, como o da Jorōgumo. */}
      <ellipse cx="365" cy="184.4" rx="2.8" ry="3.4" fill={flesh} opacity={0.12} />
      <path d="M364.5 182.6C364 183.8 364.2 185.2 365 186C365.8 185.2 366 183.8 365.5 182.6C365.2 182.3 364.8 182.3 364.5 182.6Z" fill={shade(tone, 0.72)} opacity={0.5} />
      <path d="M363.8 186.8C364.5 187.4 365.5 187.4 366.2 186.8" stroke={GLOW} strokeWidth={0.5} opacity={0.3} />
      <circle cx="364.6" cy="185.4" r="0.35" fill="#FFFFFF" opacity={0.6} />
      <path d={BELLY_LIGHT} stroke={GLOW} strokeWidth={1.2} opacity={0.18} />
      <path d={BELLY_FOLD} stroke={flesh} strokeWidth={1.2} opacity={0.16} />
      <path d={HIP_BONES} stroke={flesh} strokeWidth={0.7} opacity={0.35} />
      <path d={HIP_LINES} stroke={flesh} strokeWidth={0.8} opacity={0.28} />
      {lantern && (
        <path d={RIM_LEFT} stroke={LANTERN} strokeWidth={1.6} opacity={0.25}>
          {!STILL && <animate attributeName="opacity" values="0.25;0.17;0.28;0.2;0.25" dur="1.3s" repeatCount="indefinite" />}
        </path>
      )}
      {CLAVICLE_POOLS.map(([x, y, w]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={w} ry="0.7" fill="#E8F4FA" opacity={0.3} />
          <ellipse cx={x - w / 3} cy={y - 0.2} rx={w / 4} ry="0.25" fill="#FFFFFF" opacity={0.7} />
        </g>
      ))}
      {!lure && GOOSEBUMPS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.3" fill={tone} opacity={0.25} />)}
      {lure && !STILL && (
        <g fill={flesh} opacity={0}>
          <animate attributeName="opacity" values="0;0;0.22;0.22;0" keyTimes="0;0.5;0.58;0.85;1" dur="9s" repeatCount="indefinite" />
          {/* A pele avermelha de leve onde a água gelada bateu. */}
          <ellipse cx="341" cy="130" rx="8" ry="5" fill={def.url('nure-flush')} />
          {SHIVER.map(([x, y]) => (
            <circle key={`${x} ${y}`} cx={x} cy={y} r="0.22" />
          ))}
        </g>
      )}
      {MOLES.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="0.7" fill="#5A3A34" opacity={0.75} />
      ))}
      {BEADS.map(([x, y, r]) => (
        <Droplet key={`${x} ${y}`} at={[x, y]} r={r} />
      ))}
      {TORSO_SPARKLES.map(([x, y, delay]) => (
        <Sparkle key={delay} at={[x, y]} delay={delay} />
      ))}
      {lure && (
        <ellipse cx={ARMPIT[0]} cy={ARMPIT[1]} rx="3" ry="6" fill={def.url('nure-under')} opacity={0}>
          {!STILL && <animate attributeName="opacity" values={RAISE.map((p) => num(0.9 * p)).join(';')} dur="9s" repeatCount="indefinite" />}
        </ellipse>
      )}
      {lure && (
        <g>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;0 0.6;0 0" dur="2.6s" repeatCount="indefinite" />}
          <path d={MENISCUS} stroke={flesh} strokeWidth={1.4} opacity={0.18} transform="translate(0 -1.2)" />
          <path d={MENISCUS} stroke="#E8F4FA" strokeWidth={1} opacity={0.55} />
        </g>
      )}
      {!lure && (
        <g>
          <path d={KELP_HIP} stroke="#4E5A24" strokeWidth={2} />
          <path d={KELP_HIP} stroke="#7A8A3A" strokeWidth={0.6} opacity={0.7} />
          <path d={KELP_HIP_LEAVES} stroke="#4E5A24" strokeWidth={1}>
            {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;0.4 -0.3;0 0" dur="2.2s" repeatCount="indefinite" />}
          </path>
        </g>
      )}
    </g>
  )
}

// Água na pele. Na isca, no alto do ciclo de 9 s a mão em concha despeja a água no ombro de cá: um jorro que cai da
// borda da mão, respingos onde ele bate e um filete que desce pelo alto do peito, some atrás do seio e reaparece na
// cintura. Em todo estágio vivo, gotas escorrem pelo esterno (somem no vão entre os seios), pelos flancos e pelos braços.
const POUR_STREAM = 'M327 101C327.6 106 328.6 111 330 116C331.2 120 332.6 123.6 334.4 127'
const POUR_SPLASH: [number, number, number][] = [[331.4, 123.6, 0.7], [336.6, 125, 0.6], [333.2, 121.8, 0.5], [338.4, 128.2, 0.5]]
const POURING = framesOf(1, (i) => Math.max(0, (raise(i) - 0.86) / 0.14))
const TRICKLE = 'M336 128C338 133 340 138 341 144C342 152 340 160 339 168C338 176 340 184 341 192'
const TRICKLE_LENGTH = 66
// Gotas que escorrem (caminho, duração em s, atraso): devagar no começo e depressa no fim, como gota que junta peso.
const ROLLS: [string, number, number][] = [
  ['M359.6 124.4C360.4 130 361.4 136 362 142C362.6 152 362.6 162 363.4 172C363.8 176 364.4 179 364.8 181.6', 7, 0],
  ['M386.8 131C388.6 140 389.4 152 388.4 164C387.6 176 386.4 188 386.6 202', 9, 2.6],
  ['M341.6 136C340.4 150 338.2 166 338.6 180C338.8 190 337.6 198 336.4 205', 8, 5.1],
  ['M371.6 127C372.6 131 373.8 134.4 375.4 137.6', 5, 1.4],
]

const drops = (list: [Pt, number][], fill: (k: number) => string) => list.map(([[dx, dy], r], k) => (
  <circle key={k} r={r} fill={fill(k)} style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
))

// A fisga do golpe do aluno, com os furos que ela deixa e os espirros; tudo apagado até o evento (index.css).
function Spear() {
  return (
    <g transform={`translate(${pt(SPEAR_AT)}) rotate(${SPEAR_TURN})`}>
      <g className="nure-spear-gash">
        {[-7.1, 0, 7.1].map((y) => (
          <g key={y}>
            <circle cx={-8} cy={y} r={1.5} fill="#2A0A10" />
            <path d={`M-8 ${y + 1}c.6 3 -.4 6 .4 9`} fill="none" stroke={BLOOD} strokeWidth={1.2} strokeLinecap="round" />
          </g>
        ))}
      </g>
      <g className="nure-spear" fill="none" strokeLinecap="round">
        <path className="nure-spear-streak" d={STREAKS} stroke="#E4EEF2" strokeWidth={1.2} />
        <path className="nure-line-taut" d={LINE_TAUT} stroke="#C8BC98" strokeWidth={0.8} />
        <path className="nure-line-slack" d={LINE_SLACK} stroke="#C8BC98" strokeWidth={0.8} />
        <path d="M-160 0l-4 -2.6M-160 0l-4 2.8" stroke="#C8BC98" strokeWidth={0.8} />
        <path d={SHAFT} fill="#B09A5E" stroke="#3C3420" strokeWidth={0.7} />
        <path d="M-158 -1.2H-42" stroke="#E4D29C" strokeWidth={0.8} opacity={0.7} />
        <path d={SHAFT_NODES} stroke="#4A4028" strokeWidth={0.9} />
        <path d={LASHING} stroke="#6A5232" strokeWidth={1.1} />
        <path d={COLLAR} fill="#2E3236" stroke="#1A1C1E" strokeWidth={0.5} />
        <g stroke="#2E3236" strokeWidth={2.2}>
          <path d={YOKE} />
          <path d={PRONGS} />
          <path className="nure-spear-bite" d={BITE} />
        </g>
        <path d="M-29 -8.2L-9 -7.8M-29 -0.7H-9M-39 -2.2H-34" stroke="#B8C4CA" strokeWidth={0.6} opacity={0.8} />
      </g>
      <g transform="translate(-8 0)">
        <Impact>
          <path className="nure-spear-jet" d="M0 0Q-14 -16 -32 -12" fill="none" stroke={BLOOD} strokeWidth={2.2} strokeLinecap="round" pathLength={1} />
          <g className="nure-hit-drops">{drops(BLOOD_IN, (k) => (k % 3 ? BLOOD : '#A8202E'))}</g>
          <g className="nure-hit-drops nure-hit-out">{drops(BLOOD_OUT, (k) => (k % 2 ? BLOOD : '#A8202E'))}</g>
        </Impact>
      </g>
    </g>
  )
}

// Clarão, anel e a água da pele que espirra no ponto do golpe (a origem), comuns à pedra e à fisga.
function Impact({ children }: { children: ReactNode }) {
  return (
    <g>
      <circle className="nure-hit-ring" r={9} fill="none" stroke="#E4EEF2" strokeWidth={1} />
      <path className="nure-hit-flash" d={STAR} fill="#FFF6E0" />
      <g className="nure-hit-drops">{drops(WET, () => '#D8ECF4')}</g>
      {children}
    </g>
  )
}

// A pedra do golpe do aluno, com o vergão que ela deixa e as lascas; tudo apagado até o evento (index.css).
function Pebble({ lure }: { lure: boolean }) {
  return (
    <g transform={`translate(${pt(PEBBLE_AT)})`}>
      <ellipse className="nure-bruise" cx={5} rx={4} ry={6} fill="#B85060" />
      <g className="nure-pebble-x" style={{ '--fall': `${lure ? 14 : 108}px` } as CSSProperties}>
        <g className="nure-pebble-y">
          <g className="nure-pebble-spin">
            <path d={PEBBLE} fill="#6E6A62" stroke="#2C2A26" strokeWidth={0.6} />
            <path d="M-12 -3C-10.2 -4.8 -6.4 -5 -4 -3.6" fill="none" stroke="#B4AEA2" strokeWidth={0.9} strokeLinecap="round" />
            <circle cx={-5.6} cy={1.8} r={0.8} fill="#4A4740" />
            <circle cx={-9.8} cy={0.8} r={0.6} fill="#4A4740" />
            <path d="M-13 2.6C-10 5 -5 5.2 -2 3" fill="none" stroke="#3C3934" strokeWidth={0.8} strokeLinecap="round" />
          </g>
        </g>
      </g>
      <Impact>
        <g className="nure-hit-drops">{drops(CHIPS, () => '#8A857A')}</g>
      </Impact>
    </g>
  )
}

// Troca de faixa para pior: uma onda grande vem da direita por cima das voltas da serpente, a crista enrola e quebra no
// peito dela. Desenhada com o pé da frente na origem, a crista enrolando para a esquerda; BREAK_AT põe o pé à direita
// dela, e a escala leva o lábio da crista até o peito.
const BREAK_AT: Pt = [440, 304]
const WAVE = 'M210 0C160 -40 96 -124 30 -134C-10 -140 -46 -124 -52 -98C-54 -88 -44 -82 -36 -86C-20 -94 -6 -80 -6 -60C-6 -36 0 -14 10 0Z'
const WAVE_FACE = 'M-6 -60C-6 -36 0 -14 10 0H64C42 -30 32 -72 30 -112C12 -114 -2 -98 -6 -60Z'
const WAVE_BARREL = 'M-36 -86C-20 -94 -6 -80 -6 -60C-14 -70 -24 -78 -36 -86Z'
const WAVE_CREST = 'M132 -78C100 -114 56 -136 14 -136C-18 -134 -42 -120 -50 -98'
const WAVE_LACE = 'M164 -40C134 -66 108 -92 80 -110M184 -18C152 -40 128 -64 104 -84M120 -22C104 -48 88 -72 66 -94M60 -16C50 -40 42 -64 40 -92'
// Gotas que a crista solta para a frente e para cima ao enrolar, no espaço da onda.
const WAVE_SPRAY = Array.from({ length: 12 }, (_, k): [Pt, number] => [[-50 + noise(k + 500) * 90, -140 + noise(k + 510) * 40], 1.2 + noise(k + 520) * 2])
// O que fica depois da quebra: a espuma que estoura no peito, a que escorre pelo corpo e o lençol que corre na rocha.
const BURST = blob([384, 168], 46, 30, 9, 0.35)
const BURST_LACE = blob([384, 168], 30, 18, 17, 0.4)
const RUNOFF = 'M350 150C352 170 348 188 352 206M366 160C368 178 366 194 370 210M384 150C386 172 384 192 388 212M400 156C402 174 400 190 404 204M414 168C416 182 414 196 418 210'
const SHEET_FOAM = blob([470, 304], 170, 12, 5, 0.25)
const BURST_DROPS = spray(14, 540, 150, 330, 90)

function Breaker() {
  return (
    <g>
      <g transform={`translate(${pt(BREAK_AT)}) scale(1.3)`}>
        <g className="nure-break">
          <path d={WAVE} fill="#2E5462" fillOpacity={0.8} />
          <path d={WAVE_FACE} fill="#5E92A4" fillOpacity={0.6} />
          <path d={WAVE_BARREL} fill="#16303A" fillOpacity={0.8} />
          <g fill="none" strokeLinecap="round">
            <path d={WAVE_LACE} stroke="#D8ECF4" strokeWidth={1.2} opacity={0.55} />
            <path d={WAVE_CREST} stroke="#9CC4D2" strokeWidth={9} opacity={0.6} />
            <path d={WAVE_CREST} stroke="#EEF6F8" strokeWidth={4} />
            <path d="M-50 -98C-52 -90 -46 -84 -38 -86" stroke="#EEF6F8" strokeWidth={3} />
          </g>
          {WAVE_SPRAY.map(([[x, y], r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill="#EEF6F8" />)}
        </g>
      </g>
      <path className="nure-break-foam" d={SHEET_FOAM} fill="#D8ECF4" opacity={0.7} />
      <g className="nure-break-burst">
        <path d={BURST} fill="#E4F0F4" opacity={0.85} />
        <path d={BURST_LACE} fill="none" stroke="#9CC4D2" strokeWidth={1.4} />
      </g>
      <path className="nure-runoff" d={RUNOFF} fill="none" stroke="#D8ECF4" strokeWidth={1.6} strokeLinecap="round" opacity={0.75} />
      <g className="nure-break-drops" transform="translate(384 168)">
        {BURST_DROPS.map(([[dx, dy], r], k) => (
          <circle key={k} r={num(r)} fill="#E4F0F4" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
        ))}
      </g>
    </g>
  )
}

function Pour() {
  if (STILL) return null
  const cycle = { dur: '9s', repeatCount: 'indefinite' }
  const fade = POURING.map((p) => num(p)).join(';')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={POUR_STREAM} stroke="#DDEFF6" strokeWidth={1.6} opacity={0}>
        <animate attributeName="opacity" values={fade} {...cycle} />
      </path>
      <path d={POUR_STREAM} stroke="#FFFFFF" strokeWidth={0.5} strokeDasharray="2 3" opacity={0}>
        <animate attributeName="opacity" values={fade} {...cycle} />
        <animate attributeName="stroke-dashoffset" values="0;-25" dur="0.6s" repeatCount="indefinite" />
      </path>
      {POUR_SPLASH.map(([x, y, r], k) => (
        <circle key={k} cx={x} cy={y} r={r} fill="#E8F4FA" opacity={0}>
          <animate attributeName="opacity" values={fade} {...cycle} />
          <animate attributeName="cy" values={`${y};${num(y - 1.6)};${y}`} dur={`${0.5 + k * 0.12}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  )
}

// Filete do ombro molhado pelo despejo: desce do ombro até a cintura entre 4,5 e 7 s e seca até o fim do ciclo.
function Trickle({ flesh }: { flesh: string }) {
  if (STILL) return null
  const times = { keyTimes: '0;0.5;0.78;1', dur: '9s', repeatCount: 'indefinite' }
  const run = `${TRICKLE_LENGTH};${TRICKLE_LENGTH};0;0`
  return (
    <g fill="none" strokeLinecap="round" strokeDasharray={`${TRICKLE_LENGTH} ${TRICKLE_LENGTH}`}>
      <path d={TRICKLE} stroke={flesh} strokeWidth={1.8} opacity={0.14} transform="translate(0.6 0.4)">
        <animate attributeName="stroke-dashoffset" values={run} {...times} />
      </path>
      <path d={TRICKLE} stroke="#FFFFFF" strokeWidth={0.9} opacity={0.45}>
        <animate attributeName="stroke-dashoffset" values={run} {...times} />
        <animate attributeName="opacity" values="0.45;0.45;0.45;0" {...times} />
      </path>
    </g>
  )
}

function Rolls() {
  if (STILL) return null
  return (
    <g>
      {ROLLS.map(([path, dur, delay]) => {
        const timing = { dur: `${dur}s`, begin: `${delay}s`, repeatCount: 'indefinite' }
        return (
          <g key={path} opacity={0}>
            <animateMotion path={path} keyPoints="0;0;0.25;1;1" keyTimes="0;0.15;0.55;0.8;1" calcMode="linear" {...timing} />
            <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.15;0.75;0.8;1" {...timing} />
            <ellipse cx="0.2" cy="0.5" rx="0.8" ry="1.1" fill="#000000" opacity={0.06} />
            <ellipse rx="0.75" ry="1.05" fill="#FFFFFF" opacity={0.3} />
            <circle cx="-0.25" cy="-0.4" r="0.28" fill="#FFFFFF" opacity={0.85} />
          </g>
        )
      })}
    </g>
  )
}

// Gotas paradas nos braços: em cada osso, a fração do comprimento e o lado (1 na borda de cima, −1 na de baixo, em
// fração do raio); seguem os quadros do braço.
const ARM_BEADS: [boolean, number, number][] = [[true, 0.35, 0.5], [true, 0.7, -0.3], [false, 0.3, 0.45], [false, 0.62, -0.2], [false, 0.85, 0.4]]
const armBeads = (s: Pt, e: Pt, w: Pt, [r1, r2, r3]: number[]) =>
  ARM_BEADS.map(([upper, t, k]) => {
    const [a, b, ra, rb] = upper ? [s, e, r1, r2] : [e, w, r2, r3]
    return add(mixPt(a, b, t), polar((ra + (rb - ra) * t) * k, litSide(a, b)))
  })
const NEAR_BEADS = [armBeads(SHOULDER, [298, 149], [266, 147], [7, 5.4, 4.8])]
const FAR_BEADS = [armBeads(FAR_SHOULDER, FAR_ELBOW, FAR_REST, [6.6, 5.2, 4.6])]
const LURE_BEADS = framesOf(1, (i) => {
  const { wrist, elbow } = lureJoints(i)
  return armBeads(SHOULDER, elbow, wrist, [7, 5.4, 4.6])
})
const CARESS_BEADS = CARESS_ALL.map(({ elbow, wrist }) => armBeads(FAR_SHOULDER, elbow, wrist, [6.6, 5.2, 4.6]))

// Leva o conteúdo (desenhado em volta de 0, 0) pelos pontos de cada quadro do braço.
function Follow({ at, dur, children }: { at: Pt[]; dur: string; children: ReactNode }) {
  return (
    <g transform={`translate(${pt(at[0])})`}>
      {!STILL && at.length > 1 && <animateTransform attributeName="transform" type="translate" values={at.map(pt).join(';')} dur={dur} repeatCount="indefinite" />}
      {children}
    </g>
  )
}

// Cotovelos corados da moça, que seguem o braço que despeja e o que acaricia.
const LURE_ELBOWS = framesOf(1, (i) => lureJoints(i).elbow)
const CARESS_ELBOWS = CARESS_ALL.map((c) => c.elbow)
const ElbowFlush = ({ at, dur }: { at: Pt[]; dur: string }) => (
  <Follow at={at} dur={dur}>
    <ellipse rx="3.2" ry="2.6" fill={useDef().url('nure-flush')} />
  </Follow>
)

// Mão que mergulha na poça no começo de cada ciclo de 9 s: um anel que abre na água em volta do punho e os pingos que
// saltam quando ela sobe.
const DIP_SPLASH: [number, number][] = [[-3, -4], [2, -5.4], [5, -3.4], [-5.4, -2.4]]
function DipRing() {
  if (STILL) return null
  const cycle = { dur: '9s', repeatCount: 'indefinite' }
  return (
    <g transform={`translate(${pt(DIP)})`} fill="none" stroke="#DDEFF6" strokeWidth={0.6}>
      {[0, 0.5].map((delay) => (
        <ellipse key={delay} cy="-2" rx="1" ry="0.3" opacity={0}>
          <animate attributeName="rx" values="2;13;13" keyTimes={`0;${num(0.22 + delay / 9)};1`} {...cycle} />
          <animate attributeName="ry" values="0.6;2.6;2.6" keyTimes={`0;${num(0.22 + delay / 9)};1`} {...cycle} />
          <animate attributeName="opacity" values="0.6;0;0" keyTimes={`0;${num(0.22 + delay / 9)};1`} {...cycle} />
        </ellipse>
      ))}
      {DIP_SPLASH.map(([x, y]) => (
        <circle key={x} cx="0" cy="0" r="0.5" fill="#E8F4FA" stroke="none" opacity={0}>
          <animate attributeName="cx" values={`0;${x};${x}`} keyTimes="0;0.1;1" {...cycle} />
          <animate attributeName="cy" values={`0;${y};${num(y + 5)}`} keyTimes="0;0.06;0.14" calcMode="spline" keySplines="0.2 0.6 0.4 1;0.6 0 0.8 0.4" {...cycle} />
          <animate attributeName="opacity" values="0;0.9;0;0" keyTimes="0;0.04;0.14;1" {...cycle} />
        </circle>
      ))}
    </g>
  )
}

// Água na concha da mão que sobe: cheia ao sair da poça, vazia depois do despejo no alto (4,5 s). A poça na palma fica
// no espaço da Hand; os pingos que escapam entre os dedos caem a prumo do punho de cada quadro.
const LURE_WRISTS = framesOf(1, (i) => lureJoints(i).wrist)
const HOLDING = { values: '0;1;1;0;0', keyTimes: '0;0.06;0.46;0.52;1', dur: '9s', repeatCount: 'indefinite' }
function CuppedWater() {
  if (STILL) return null
  return (
    <g opacity={0}>
      <animate attributeName="opacity" {...HOLDING} />
      <ellipse cx="293" cy="152.4" rx="4.6" ry="3" fill="#CFE6F2" opacity={0.45} />
      <ellipse cx="292" cy="151.4" rx="1.6" ry="0.6" fill="#FFFFFF" opacity={0.7} />
    </g>
  )
}
function HandDrips() {
  if (STILL) return null
  return (
    <Follow at={LURE_WRISTS} dur="9s">
      <g opacity={0}>
        <animate attributeName="opacity" {...HOLDING} />
        {[0, 0.35, 0.7].map((delay, k) => (
          <circle key={delay} cx={k - 1} cy="2" r="0.5" fill="#E8F4FA" opacity={0.85}>
            <animate attributeName="cy" values="2;14" dur="1.05s" begin={`${delay}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.85;0" dur="1.05s" begin={`${delay}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    </Follow>
  )
}

function ArmBeads({ frames, dur, part }: { frames: Pt[][]; dur: string; part?: 'upper' | 'fore' }) {
  return (
    <g>
      {ARM_BEADS.map(
        ([upper], k) =>
          (part === undefined || upper === (part === 'upper')) && (
            <Follow key={k} at={frames.map((f) => f[k])} dur={dur}>
              <circle r="0.75" fill="#FFFFFF" opacity={0.3} />
              <circle cx="-0.25" cy="-0.3" r="0.25" fill="#FFFFFF" opacity={0.85} />
            </Follow>
          ),
      )}
    </g>
  )
}

// Luz da poça refletida na barriga, na isca: faixas onduladas claras logo acima da água, que correm de lado e pulsam.
// Cada onda tem 8 de comprimento, e a faixa anda uma onda por ciclo, sem emenda.
const CAUSTICS: [number, number][] = [[188.6, 0.3], [185.8, 0.2], [183, 0.12]]
const ripple = (y: number) => `M322 ${y}${'q2 -1 4 0t4 0'.repeat(10)}`
function Caustics() {
  return (
    <g fill="none" stroke="#E4F6FC" strokeWidth={0.6} strokeLinecap="round">
      {CAUSTICS.map(([y, o], k) => (
        <path key={y} d={ripple(y)} opacity={o}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values={k % 2 ? '0 0;8 0' : '0 0;-8 0'} dur={`${2.4 + k}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="opacity" values={`${o};${num(o * 0.4)};${o}`} dur={`${1.7 + k * 0.6}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}

// Luz e sombra de um braço (um quadro só ou vários em SMIL): borda de cima clara, de baixo na sombra, e a dobra do
// cotovelo. keys escolhe as partes: o braço da carícia fica atrás do tronco e o antebraço na frente.
function ArmShade({ frames, keys, tone, glow, dur }: { frames: ArmLight[]; keys: (keyof ArmLight)[]; tone: string; glow: string; dur: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      {keys.map((key) => {
        const d = frames.map((f) => f[key])
        const look = key === 'fold' ? { stroke: tone, strokeWidth: 0.6, opacity: 0.5 } : key.endsWith('Lit') ? { stroke: glow, strokeWidth: 1.1, opacity: 0.45 } : { stroke: tone, strokeWidth: 1.8, opacity: 0.16 }
        return (
          <path key={key} d={d[0]} {...look}>
            {flow(d, dur)}
          </path>
        )
      })}
    </g>
  )
}

// Mão aberta da carícia, vista pelo dorso: polegar, palma e dedos, os tendões, os nós, as unhas e as pontas rosadas.
function OpenHand({ skin, tone }: { skin: string; tone: string }) {
  return (
    <g>
      <path d={OPEN_THUMB} fill={skin} stroke={tone} strokeWidth={0.5} strokeOpacity={0.6} />
      <ellipse cx={THUMB_NAIL[0]} cy={THUMB_NAIL[1]} rx="1.2" ry="0.75" fill="#F9DCD8" stroke={tone} strokeWidth={0.3} strokeOpacity={0.5} transform={`rotate(24 ${THUMB_NAIL[0]} ${THUMB_NAIL[1]})`} />
      <path d={OPEN_HAND} fill={skin} stroke={tone} strokeWidth={0.5} strokeOpacity={0.6} />
      <path d={OPEN_TENDONS} fill="none" stroke={tone} strokeWidth={0.4} strokeLinecap="round" opacity={0.25} />
      <path d={OPEN_FINGERS} fill="none" stroke={tone} strokeWidth={0.45} strokeLinecap="round" opacity={0.6} />
      <path d={OPEN_KNUCKLES} fill="none" stroke={tone} strokeWidth={0.45} strokeLinecap="round" opacity={0.45} />
      <path d={OPEN_JOINTS} fill="none" stroke={tone} strokeWidth={0.35} strokeLinecap="round" opacity={0.4} />
      {OPEN_NAILS.map(([x, y, r]) => (
        <g key={y}>
          <ellipse cx={x + 0.6} cy={y} rx={1.4 * r} ry={0.9 * r} fill="#F6B8B4" opacity={0.35} />
          <ellipse cx={x} cy={y} rx={1.4 * r} ry={0.8 * r} fill="#F9DCD8" stroke={tone} strokeWidth={0.3} strokeOpacity={0.5} />
          <path d={`M${num(x - 1.2 * r)} ${num(y - 0.5 * r)}Q${num(x - 0.7 * r)} ${y} ${num(x - 1.2 * r)} ${num(y + 0.5 * r)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.7} />
          <ellipse cx={x + 0.3} cy={y - 0.25 * r} rx={0.6 * r} ry={0.22 * r} fill="#FFFFFF" opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

// Unhas (x, y, giro, tamanho): a placa clara, a borda e o brilho, giradas com cada dedo; na moça, a ponta do dedo cora.
function Nails({ nails, tone, flush = false }: { nails: [number, number, number, number][]; tone: string; flush?: boolean }) {
  const def = useDef()
  return (
    <g>
      {nails.map(([x, y, a, r]) => (
        <g key={y} transform={`rotate(${a} ${x} ${y})`}>
          {flush && <ellipse cx={x + 0.4 * r} cy={y} rx={2 * r} ry={1.2 * r} fill={def.url('nure-flush')} />}
          <ellipse cx={x} cy={y} rx={1.4 * r} ry={0.75 * r} fill="#F2DEDA" stroke={tone} strokeWidth={0.3} strokeOpacity={0.5} />
          <ellipse cx={x - 0.3 * r} cy={y - 0.25 * r} rx={0.6 * r} ry={0.2 * r} fill="#FFFFFF" opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

// Seios: glândulas de Montgomery em volta da aréola (graus), gotas paradas na pele (u, v, tamanho), longe da aréola.
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]
// Pregas finas que irradiam do mamilo pela aréola (graus), mais marcadas no frio, quando ela se contrai.
const PLEATS = Array.from({ length: 14 }, (_, i) => i * 25.7 + 9)
const pleats = ([ax, ay]: Pt) =>
  PLEATS.map((a) => {
    const r = 3.2 + 1.6 * noise(a)
    return `M${pt(add([ax, ay], polar(3, a)))}L${pt(add([ax, ay], polar(r + 1.4, a)))}`
  }).join('')
const BREAST_BEADS: [number, number, number][] = [[-6, -11, 0.9], [14, 4, 0.8], [7, 15, 0.9]]
// Seio de lá sob a carícia: a mão que sobe aperta a curva de baixo, que se dobra numa prega mais funda e numa sombra
// de onde os dedos afundam; as duas seguem quanto a mão alcança e aperta (CARESS_ALL).
function Squeeze({ p, tone }: { p: (u: number, v: number) => string; tone: string }) {
  if (STILL) return null
  const timing = { dur: '18s', repeatCount: 'indefinite' }
  return (
    <g fill="none" strokeLinecap="round">
      <path d={`M${p(14, 13)}C${p(8, 17.4)} ${p(-2, 17.6)} ${p(-8, 14.6)}`} stroke={tone} strokeWidth={1.4} opacity={0}>
        <animate attributeName="opacity" values={CARESS_ALL.map((c) => num(c.reach * (0.25 + 0.3 * c.press))).join(';')} {...timing} />
      </path>
      <path d={`M${p(16, 8)}C${p(12, 12)} ${p(6, 14)} ${p(0, 14.4)}`} stroke={tone} strokeWidth={2.6} opacity={0}>
        <animate attributeName="opacity" values={CARESS_ALL.map((c) => num(0.18 * c.press)).join(';')} {...timing} />
      </path>
    </g>
  )
}

// Gota que se forma na ponta do mamilo, pesa e cai (ciclo de 5 s, desencontrado entre os dois).
function NippleDrip({ at: [x, y], delay }: { at: Pt; delay: number }) {
  if (STILL) return null
  const times = { keyTimes: '0;0.6;0.72;1', dur: '5s', begin: `${delay}s`, repeatCount: 'indefinite' }
  return (
    <circle cx={x} cy={y + 2.4} r="0" fill="#E8F4FA" opacity={0.85}>
      <animate attributeName="r" values="0;0.9;0.9;0.7" {...times} />
      <animate attributeName="cy" values={`${num(y + 2.4)};${num(y + 3.2)};${num(y + 3.4)};${num(y + 24)}`} {...times} />
      <animate attributeName="opacity" values="0.85;0.85;0.85;0" {...times} />
    </circle>
  )
}

// Seios nus: a pele é contínua com o peito (só a forma, sem aro), o volume vem de um degradê que escurece a metade de
// baixo, do brilho no alto, do reflexo da água por baixo e da prega de baixo; cada um faz sombra no tronco. A aréola tem
// textura e glândulas, o mamilo é saliente e pinga, e a pele molhada guarda gotas. Na moça a pele cora; na cobra, fina,
// deixa ver as veias. Balançam com a respiração. Censurados, a aréola dá lugar ao biquíni na moça (Bikini) e a uma
// placa de escamas na cobra (ScaleCup), e a mão não aperta.
function Breasts({ tone, lure, teat, scale }: { tone: string; lure: boolean; teat: Teat; scale: string }) {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g className="nure-breath">
      {BUST.map(([[x, y], side], k) => {
        const p = breastAt([x, y], side)
        const at = (u: number, v: number): Pt => [x + side * u, y + v]
        const [ax, ay] = at(2, 4)
        // No frio da cobra a aréola se contrai e o mamilo fica mais saliente.
        const nip = lure ? 2.4 : 2.7
        return (
          <g key={k} className="nure-jiggle">
            {sway(k, lure, !censored)}
            <ellipse cx={x + side * 2} cy={y + 21} rx="15" ry="4.5" fill={def.url('nure-under')} />
            <path d={breast([x, y], side)} fill={def.url('nure-breast-shade')} />
            <g clipPath={def.url(`nure-bust-clip-${k}`)}>
              {/* O brilho do alto anda com o balanço da lanterna do barco (3 s), na moça. */}
              <ellipse cx={x - side * 4} cy={y - 6} rx="10" ry="8" fill={def.url('nure-highlight')} opacity={0.4}>
                {lure && !STILL && <animate attributeName="cx" values={`${x - side * 4};${x - side * 4 + 1.4};${x - side * 4}`} dur="3s" repeatCount="indefinite" />}
              </ellipse>
              {lure ? (
                <ellipse cx={at(1, -6)[0]} cy={at(1, -6)[1]} rx="11" ry="8" fill="#F2A0A4" opacity={0.12} />
              ) : (
                <path d={`M${p(-3, -15)}C${p(1, -11)} ${p(0, -7)} ${p(4, -4)}M${p(5, -14)}C${p(8, -11)} ${p(11, -9)} ${p(12, -5)}`} fill="none" stroke="#8494B8" strokeWidth={0.45} opacity={0.3} />
              )}
              <path d={`M${p(15, -8)}C${p(18.6, -1)} ${p(18.6, 8)} ${p(14, 14)}`} fill="none" stroke={tone} strokeWidth={3} opacity={0.08} />
              <path d={`M${p(-8, 16.6)}C${p(-2, 19.6)} ${p(6, 19.6)} ${p(11, 15.6)}`} fill="none" stroke="#BFE0EC" strokeWidth={1.2} opacity={0.16} />
              <ellipse cx={at(1, -10)[0]} cy={at(1, -10)[1]} rx="2.2" ry="1" fill="#FFFFFF" opacity={0.5} />
            </g>
            <path d={crease([x, y], side)} fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
            {/* Água que junta na prega de baixo e brilha num fio logo abaixo dela. */}
            <path d={`M${p(10, 17.6)}C${p(5, 21)} ${p(-3, 21)} ${p(-8, 17.8)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.4} />
            {lure && k === 1 && !censored && <Squeeze p={p} tone={tone} />}
            {censored && (lure ? <Bikini p={p} k={k} /> : <ScaleCup p={p} at={at} k={k} scale={scale} />)}
            {!censored && (
              <g>
                <ellipse cx={ax} cy={ay} rx={lure ? 9 : 8.2} ry={lure ? 8.6 : 7.8} fill={def.url('nure-areola')} />
                <ellipse cx={ax} cy={ay} rx="5.6" ry="5.4" fill="none" stroke={teat.areola[0]} strokeWidth={0.4} strokeDasharray="0.4 1.1" opacity={0.22} />
                <path d={pleats([ax, ay])} fill="none" stroke={teat.areola[0]} strokeWidth={0.25} strokeLinecap="round" opacity={lure ? 0.12 : 0.22} />
                {GLANDS.map((a) => {
                  const r = 5.6 + 2.2 * noise(a + k * 7)
                  const [gx, gy] = add([ax, ay], [r * Math.cos(rad(a)), r * 0.96 * Math.sin(rad(a))])
                  return (
                    <g key={a}>
                      <circle cx={gx} cy={gy} r={num(0.28 + 0.16 * noise(a + 3))} fill={teat.areola[0]} opacity={0.45} />
                      <circle cx={gx - 0.12} cy={gy - 0.12} r="0.14" fill="#FFFFFF" opacity={0.4} />
                    </g>
                  )
                })}
                <circle cx={ax + 0.4} cy={ay + 0.5} r={nip + 0.2} fill={teat.shadow} opacity={0.3} />
                <circle cx={ax} cy={ay} r={nip} fill={def.url('nure-nipple')} />
                <path d={`M${num(ax - 1.7)} ${num(ay + 0.8)}Q${ax} ${num(ay + 1.9)} ${num(ax + 1.7)} ${num(ay + 0.8)}`} fill="none" stroke={teat.nipple[2]} strokeWidth={0.35} opacity={0.4} />
                <circle cx={ax + 0.2} cy={ay + 0.2} r="0.35" fill={teat.nipple[2]} opacity={0.5} />
                {/* O brilho do mamilo anda com a lanterna, como o do alto do seio. */}
                <circle cx={ax - 0.8} cy={ay - 0.8} r="0.8" fill={teat.gleam} opacity={0.65}>
                  {lure && !STILL && <animate attributeName="cx" values={`${num(ax - 0.8)};${num(ax - 0.4)};${num(ax - 0.8)}`} dur="3s" repeatCount="indefinite" />}
                </circle>
                <circle cx={ax + 0.9} cy={ay - 1.1} r="0.35" fill="#FFFFFF" opacity={0.8} />
                <NippleDrip at={[ax, ay]} delay={k * 2.3} />
              </g>
            )}
            {/* Pinta de beleza na curva de cima do seio de cá, longe da aréola. */}
            {k === 0 && <circle cx={at(-8, -7)[0]} cy={at(-8, -7)[1]} r="0.55" fill="#5A3A34" opacity={0.7} />}
            <ellipse cx={x + side * 6} cy={y + 16} rx="1" ry="1.5" fill="#FFFFFF" opacity={0.55} />
            <Sparkle at={at(-6, -11)} delay={0.9 + k * 2.4} />
            {BREAST_BEADS.map(([u, v, r]) => (
              <Droplet key={`${u} ${v}`} at={at(u, v)} r={r} />
            ))}
          </g>
        )
      })}
      <path d="M362 147C362.4 153 362.4 159 362 166" fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
      {censored && lure && (
        <g fill="none" stroke={BIKINI[1]} strokeWidth={0.9} strokeLinecap="round">
          <path d="M358 169.4Q362 171.4 366 169.4" />
          <path d="M361 170.4L359 177M363 170.4L365.4 176.6" />
          <circle cx="362" cy="170.4" r="1.4" fill={BIKINI[0]} />
        </g>
      )}
    </g>
  )
}

// Biquíni de triângulo, vermelho como o pente, molhado: a taça cobre do alto do seio à prega, com um brilho e a costura
// na borda; a alça sobe ao pescoço e a de baixo corre para as costas. O laço entre os dois fica em Breasts.
const BIKINI = ['#A8323C', '#6E1A24', '#E8828A']
function Bikini({ p, k }: { p: (u: number, v: number) => string; k: number }) {
  return (
    <g>
      <path d={`M${p(3, -14)}L${p(k ? -12 : -6, -39)}M${p(17, 9)}L${p(24, 8)}`} fill="none" stroke={BIKINI[1]} strokeWidth={0.9} strokeLinecap="round" />
      <path d={`M${p(3, -14)}Q${p(13, -4)} ${p(17.4, 9)}Q${p(3, 19.6)} ${p(-13, 12.4)}Q${p(-9, -3)} ${p(3, -14)}Z`} fill={BIKINI[0]} stroke={BIKINI[1]} strokeWidth={0.7} strokeLinejoin="round" />
      <path d={`M${p(3, -11)}Q${p(11, -3)} ${p(14.8, 8)}`} fill="none" stroke={BIKINI[2]} strokeWidth={0.4} strokeDasharray="0.8 0.8" opacity={0.6} />
      <path d={`M${p(-1, -6)}Q${p(-6, 0)} ${p(-7, 6)}`} fill="none" stroke={BIKINI[2]} strokeWidth={1.6} strokeLinecap="round" opacity={0.35} />
      <path d={`M${p(-11, 12.6)}Q${p(3, 18)} ${p(16, 9.4)}`} fill="none" stroke={BIKINI[1]} strokeWidth={1.4} opacity={0.4} />
    </g>
  )
}

// Placa de escamas sobre o seio da cobra, da mesma cor das do dorso, em fileiras desencontradas que acompanham a curva,
// com a borda de baixo mais clara, como a pele que vira couraça.
function ScaleCup({ p, at, k, scale }: { p: (u: number, v: number) => string; at: (u: number, v: number) => Pt; k: number; scale: string }) {
  const rows = Array.from({ length: 8 }, (_, r) => r)
  return (
    <g>
      <path d={`M${p(-13, -6)}C${p(-3, -14)} ${p(11, -12)} ${p(17, -2)}C${p(19.4, 8)} ${p(14, 16.6)} ${p(4, 18)}C${p(-6, 19)} ${p(-14, 12)} ${p(-14.6, 3)}Z`} fill={scale} stroke={shade(scale, 0.6)} strokeWidth={0.6} />
      <g fill="none" stroke="#8FB4A4" strokeWidth={0.5} strokeLinecap="round" opacity={0.55}>
        {rows.flatMap((r) =>
          Array.from({ length: 7 }, (_, c) => [-12 + c * 4.8 + (r % 2) * 2.4, -9 + r * 3.4] as Pt)
            .filter(([u, v]) => ((u - 2) / 15) ** 2 + ((v - 4) / 13) ** 2 < 0.9)
            .map(([u, v]) => {
              const [x, y] = at(u, v)
              return <path key={`${r} ${u}`} d={`M${num(x - 2.4)} ${num(y)}q2.4 2.8 4.8 0`} />
            }),
        )}
      </g>
      <path d={`M${p(-13, 12)}C${p(-4, 19)} ${p(8, 19)} ${p(15, 13)}`} fill="none" stroke={VENTRAL[k + 1]} strokeWidth={0.9} opacity={0.5} />
      <ellipse cx={at(-3, -4)[0]} cy={at(-3, -4)[1]} rx="5" ry="2.6" fill="#FFFFFF" opacity={0.12} />
    </g>
  )
}

// Poça da isca: a sombra da serpente sob a água, o reflexo dela, o cabelo boiando, as ondas em volta da cintura e a
// borda de rocha. Vai duas vezes: inteira atrás dela e, na frente, só da linha d'água para baixo.
function TidePool() {
  const def = useDef()
  const censored = useContext(Censored)
  const caress = censored ? CARESS_ALL.slice(0, 1) : CARESS_ALL
  return (
    <g>
    <g clipPath={def.url('nure-pool-clip')}>
      <path d={SUNKEN.body} fill="#0C1418" opacity={0.6} />
      <path d={SUNKEN.spots} fill="#0C1418" opacity={0.5} />
    </g>
    <path d={POOL} fill={def.url('nure-water')} />
    <g clipPath={def.url('nure-pool-clip')} opacity={0.22}>
      <g transform={MIRROR}>
        {/* O reflexo ondula: um vaivém leve de lado, somado ao espelho. */}
        {!STILL && <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0.8 0;0 0;-0.8 0;0 0" dur="4s" repeatCount="indefinite" />}
        <path d={BODY} fill={LURE_SKIN} />
        <path d={LURE_ARM[0]} fill={LURE_SKIN}>{flow(LURE_ARM, '9s')}</path>
        <path d={caress[0].upper} fill={LURE_SKIN}>{flow(caress.map((c) => c.upper), '18s')}</path>
        <path d={caress[0].fore} fill={LURE_SKIN}>{flow(caress.map((c) => c.fore), '18s')}</path>
        {BUST.map(([c, side]) => <path key={side} d={breast(c, side)} fill={LURE_SKIN} />)}
        {BUST.map(([[x, y], side]) => <circle key={side} cx={x + side * 2} cy={y + 4} r="4" fill={censored ? BIKINI[0] : LURE_TEAT.areola[1]} opacity={0.6} />)}
        <ellipse cx="354" cy="80" rx="20" ry="24" fill="#14161C" />
        <path d="M386 90C398 120 404 160 410 196H384C380 160 376 124 372 96Z" fill="#14161C" />
      </g>
      <path d="M250 264H500M260 270H490M270 278H480" stroke="#3E5E6C" strokeWidth={1.6} strokeDasharray="14 6" />
    </g>
    <path d={FLOATING} fill="none" stroke="#14161C" strokeWidth={2.4} strokeLinecap="round" opacity={0.85} />
    <path d="M250 262C280 258 320 262 340 258M384 262C420 266 460 260 490 264" fill="none" stroke="#C8DCE4" strokeWidth={0.8} opacity={0.35} />
    {[0, 1, 2].map((k) => (
      <ellipse key={k} className="nure-ripple" cx="362" cy={WATERLINE + 1} rx="40" ry="5" fill="none" stroke="#C8DCE4" strokeWidth={0.8} style={{ animationDelay: `${k}s` }} />
    ))}
    <path d={POOL} fill="none" stroke="#1E1C1A" strokeWidth={7} />
    <path d={POOL} fill="none" stroke="#45413C" strokeWidth={4.4} />
    <path d={POOL} fill="none" stroke="#7A746A" strokeWidth={0.8} opacity={0.5} transform="translate(0 -1.6)" />
    </g>
  )
}
/**
 * Nure-onna da batalha, alternativa ao dragão com o mesmo contrato: cabeça e tronco de mulher nua e corpo de serpente
 * enorme, com o cabelo negro comprido sempre encharcado, em Tatami-ga-ura, no litoral de Iwami (`IwamiShore`). Acima
 * de 87,5% da vida é a isca: na poça da maré com a água pela cintura, ela lava o cabelo, mergulhando a mão e
 * despejando a água no ombro, e pede com o olhar que o pescador segure o bebê que deixou na rocha; a serpente é só uma
 * sombra sob a água. Ao sair da isca a água estoura, ela sobe sobre as voltas da serpente, os
 * olhos viram fenda e o bebê vira pedra; ao voltar para a isca (o aluno erra), ela afunda de novo na poça.
 *
 * Daí em diante ela se ergue sobre a espiral, estende a mão ao aluno e balança, e a cauda chicoteia à esquerda; no
 * ataque a língua comprida lambe o aluno. A cada faixa (≤75%, ≤50%, ≤25%) ela soma feridas na serpente, que
 * sangram e empoçam, as escamas sobem pela pele, as cores se apagam; o pente cai e o flanco é arranhado (≤50%), o
 * cabelo gruda no rosto, os olhos se fecham e a cabeça pende (≤25%). Toda troca de faixa anima: perdendo, uma onda
 * quebra sobre ela; curada por um erro, a água do mar sobe em volta e ela se refaz. Derrotada, o tronco tomba de rosto
 * para a rocha, a serpente se estica sem vida e o cabelo molhado se esparrama como alga. Cauda, cabelo e braço da isca
 * são SMIL; o resto fica no index.css. Censurada (censored), ela usa biquíni na isca e uma placa de escamas no peito
 * na cobra, e a mão de lá fica no quadril em vez de acariciar o seio.
 */
export function NureOnna({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  // Censurada, a carícia fica num quadro só: a mão de lá parada no quadril (reach 0 no quadro 0).
  const caress = censored ? CARESS_ALL.slice(0, 1) : CARESS_ALL
  const n = caress.length
  const reveal = useTurnOn(!lure, 2600)
  const hide = useTurnOn(lure, 2200)
  const shift = useShift(lure ? -1 : s, 1600)
  const svg = useRef<SVGSVGElement>(null)
  // A serpente se estica e o cabelo cai junto com o tombo do tronco (nure-slump, 1,2 s) ao chegar à derrota.
  useLayoutEffect(() => {
    if (s === 4) svg.current?.querySelectorAll<SVGAnimationElement>('.nure-once, .hair-once').forEach((a) => a.beginElement())
  }, [s])
  const amp = AMPLITUDE[s]
  const skin = lure ? LURE_SKIN : SKIN[s]
  const face = lure ? LURE_FACE : { ...COLD_FACE, skin }
  // Sombras e contornos do corpo saem do próprio tom da pele, como os do rosto, e acompanham a faixa.
  const tone = shade(skin, 0.62)
  const dark = shade(skin, 0.45)
  const teat = lure ? LURE_TEAT : COLD_TEAT
  const lantern = lure || s < 3
  // Sombra macia da pele: rosada na moça, para não acinzentar; na cobra, o tom frio de sempre.
  const flesh = lure ? '#C98A80' : tone
  const nearGlow = lantern ? LANTERN : MOON
  const dur = `${CYCLE[s] * 2}s`
  const art = useMemo(() => ({
    back: s === 4 ? falling(backSpine(0, 0), BACK_DEAD, BACK_HALF, -1) : framesOf(amp, (i) => tube(backSpine(i, amp), BACK_HALF, -1)),
    front: s === 4 ? falling(FRONT, FRONT_DEAD, FRONT_HALF, 1) : [FRONT_TUBE],
    hair: s === 4
      ? fallFrames((p) => wetLock(hang(p, hairSpine(0, 0))))
      : framesOf(amp, (i) => wetLock(hairSpine(i, amp))),
    lureHair: framesOf(1, (i) => wetLock(lureHairSpine(i, 1))),
    near: s === 4 ? sideFall(NEAR_ROOT, [317, 170], 3) : framesOf(amp, (i) => sideLock(i, amp, NEAR_ROOT, [317, 170], 3)),
    far: s === 4 ? sideFall([378, 76], [408, 172], 5) : framesOf(amp, (i) => sideLock(i, amp, [378, 76], [408, 172], 5)),
    hand: framesOf(1, lureHand),
  }), [amp, s])
  // O recuo do golpe é a metade com a pedra do que com a fisga.
  const motion = { '--amp': amp, '--cycle': `${CYCLE[s]}s`, '--jolt': s >= 2 ? 1 : 0.5 } as CSSProperties
  const play = (frames: string[]) => (s === 4 ? once(frames, '1.2s') : flow(frames, dur))
  const scales = SKIN_SCALES.filter(([x, y]) => y > SCALE_TOP[s] && Math.abs(x - 362) > (y - SCALE_TOP[s] < 14 ? 26 : 14 - (y - SCALE_TOP[s] - 14) * 0.6))
  const fighting = !lure || hide
  const classes = ['nure', `s${s}`, lure ? 'lure' : '', s === 4 ? 'dead' : '', reveal ? 'reveal' : '', hide ? 'hide' : '', shift && !reveal && !hide ? `shift-${shift.dir}` : '']

  return (
    <Censored.Provider value={censored}>
      <DefsScope.Provider value={scope}>
        <svg ref={svg} className={classes.join(' ')} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Nure-onna com ${hp} de ${max} pontos de vida`}>
          <defs>
            <radialGradient id={def.id('nure-areola')} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={teat.areola[0]} stopOpacity="0.92" />
              <stop offset="55%" stopColor={teat.areola[1]} stopOpacity="0.82" />
              <stop offset="82%" stopColor={teat.areola[2]} stopOpacity="0.48" />
              <stop offset="100%" stopColor={teat.areola[3]} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={def.id('nure-nipple')} cx="42%" cy="38%" r="55%">
              <stop offset="0%" stopColor={teat.nipple[0]} />
              <stop offset="55%" stopColor={teat.nipple[1]} />
              <stop offset="100%" stopColor={teat.nipple[2]} />
            </radialGradient>
            <linearGradient id={def.id('nure-breast-shade')} x1="0" y1="0" x2="0" y2="1">
              <stop offset=".45" stopColor={tone} stopOpacity={0} />
              <stop offset="1" stopColor={tone} stopOpacity={0.3} />
            </linearGradient>
            <radialGradient id={def.id('nure-under')}>
              <stop offset="0" stopColor={tone} stopOpacity={0.3} />
              <stop offset="1" stopColor={tone} stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('nure-flush')}>
              <stop offset="0" stopColor="#F2A0A4" stopOpacity={0.35} />
              <stop offset="1" stopColor="#F2A0A4" stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('nure-blush')}>
              <stop offset="0" stopColor={lure ? '#F2A0A4' : '#8C9CBC'} stopOpacity={lure ? 0.28 : 0.2} />
              <stop offset="1" stopColor={lure ? '#F2A0A4' : '#8C9CBC'} stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('nure-highlight')}>
              <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </radialGradient>
            <linearGradient id={def.id('nure-skin')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={tone} stopOpacity={0.24} />
              <stop offset=".4" stopColor={tone} stopOpacity={0} />
              <stop offset=".8" stopColor={tone} stopOpacity={0.06} />
              <stop offset="1" stopColor={dark} stopOpacity={0.3} />
            </linearGradient>
            <linearGradient id={def.id('nure-neck')} gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="132">
              <stop offset="0" stopColor={tone} stopOpacity={0.28} />
              <stop offset="1" stopColor={tone} stopOpacity={0} />
            </linearGradient>
            <linearGradient id={def.id('nure-scale-gloss')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#B8E0D0" stopOpacity={0.22} />
              <stop offset=".5" stopColor="#B8E0D0" stopOpacity={0} />
              <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
            </linearGradient>
            <linearGradient id={def.id('nure-water')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3E5E6C" stopOpacity={0.82} />
              <stop offset="1" stopColor="#1A2C34" stopOpacity={0.95} />
            </linearGradient>
            <radialGradient id={def.id('nure-swell')}>
              <stop offset="0" stopColor="#9FD6E4" stopOpacity={0.6} />
              <stop offset=".6" stopColor="#5AA0B8" stopOpacity={0.25} />
              <stop offset="1" stopColor="#5AA0B8" stopOpacity={0} />
            </radialGradient>
            <filter id={def.id('nure-soft')} x="-40%" y="-80%" width="180%" height="260%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            {BUST.map(([c, side], k) => <clipPath key={side} id={def.id(`nure-bust-clip-${k}`)}><path d={breast(c, side)} /></clipPath>)}
            <clipPath id={def.id('nure-pool-clip')}><path d={POOL} /></clipPath>
            <clipPath id={def.id('nure-below')}><rect x="0" y={WATERLINE - 1} width="680" height="80" /></clipPath>
          </defs>

          <IwamiShore s={s} lure={lure} event={event} />
          <ellipse className="nure-shadow" cx="440" cy="302" rx={lure ? 0 : 170} ry="7" fill="#0E1416" opacity={0.45} filter={def.url('nure-soft')} />
          {!lure && s === 4 && <ellipse className="nure-pool" cx="420" cy="302" rx="150" ry="6" fill={BLOOD} opacity={0.75} />}
          {!lure && WOUNDS.slice(0, s).flatMap((w) => w.ends).map(([x], k) => (
            <ellipse key={k} className="nure-pool" cx={x} cy="301" rx={5 + (s - Math.floor(k / 2)) * 3} ry={1.6} fill={BLOOD} opacity={0.8} />
          ))}

          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
            <g className="nure-pose">
              {fighting && (
                <g className="nure-coils">
                  <g className="nure-tail"><Serpent t={art.back} s={s} play={play} /></g>
                  {s < 4 && BARNACLES.map(([x, y, r]) => (
                    <g key={x + y}>
                      <circle cx={x} cy={y} r={r} fill="#BDB49A" stroke="#4A463A" strokeWidth={0.5} />
                      <circle cx={x} cy={y - r * 0.15} r={r * 0.4} fill="#3A362C" />
                    </g>
                  ))}
                  <Serpent t={art.front} s={s} play={play} />
                  {s < 4 && (
                    <g fill="none" strokeLinecap="round">
                      <path d={KELP_COIL} stroke="#4E5A24" strokeWidth={3.4} />
                      <path d={KELP_COIL} stroke="#7A8A3A" strokeWidth={1} opacity={0.7} />
                    </g>
                  )}
                  {!lure && WOUNDS.slice(0, s).map((w, k) => (
                    <g key={k} className="nure-wound" fill="none" strokeLinecap="round" strokeLinejoin="round">
                      <path d={w.d} stroke="#2A0A10" strokeWidth={3} />
                      <path d={w.d} stroke="#C8384A" strokeWidth={1.2} />
                      {w.ends.map(([x, y]) => <path key={x} className="nure-ooze" d={`M${x} ${y}c1 4 0 8 1 12`} stroke={BLOOD} strokeWidth={2} />)}
                    </g>
                  ))}
                </g>
              )}

              <g className="nure-pool-water"><TidePool /></g>
              <g className="nure-lift">
                <g className="nure-upper">
                  <Hair frames={lure ? art.lureHair : art.hair} dur={s === 4 ? '1.2s' : dur} fall={!lure && s === 4} />
                  {!lure && s < 4 && (
                    <g className="nure-kelp" fill="none" strokeLinecap="round">
                      <path d={KELP_HAIR} stroke="#4E5A24" strokeWidth={3.4} />
                      <path d={KELP_HAIR} stroke="#7A8A3A" strokeWidth={1} opacity={0.7} />
                      <path d={KELP_LEAVES} stroke="#4E5A24" strokeWidth={2.2} />
                    </g>
                  )}
                  {lure ? (
                    <g>
                      <path d={caress[0].upper} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6}>{flow(caress.map((c) => c.upper), '18s')}</path>
                      <path d={caress[0].upper} fill={skin}>{flow(caress.map((c) => c.upper), '18s')}</path>
                      <path d={caress[0].upper} fill={dark} opacity={0.16}>{flow(caress.map((c) => c.upper), '18s')}</path>
                      <ArmShade frames={CARESS_LIGHT.slice(0, n)} keys={['upperLit', 'upperShade']} tone={flesh} glow={MOON} dur="18s" />
                      <ArmBeads frames={CARESS_BEADS.slice(0, n)} dur="18s" part="upper" />
                      <ElbowFlush at={CARESS_ELBOWS.slice(0, n)} dur="18s" />
                    </g>
                  ) : (
                    <g className="nure-far-arm">
                      <path d={FAR_ARM} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6} />
                      <path d={FAR_ARM} fill={skin} />
                      <path d={FAR_ARM} fill={dark} opacity={0.16} />
                      <ArmShade frames={FAR_LIGHT} keys={['upperLit', 'upperShade', 'foreLit', 'foreShade', 'fold']} tone={flesh} glow={MOON} dur={dur} />
                      <ArmBeads frames={FAR_BEADS} dur={dur} />
                      <path d={FAR_VEIN} fill="none" stroke="#8494B8" strokeWidth={0.5} strokeLinecap="round" opacity={0.35} />
                      {s >= 2 && <path className="nure-scales" d={FAR_SCALES} fill="none" stroke={DORSAL[s]} strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />}
                      <g className="nure-far-hand" transform={FAR_HAND}>
                        <Hand skin={skin} nails={s < 2} />
                      </g>
                    </g>
                  )}
                  <g className="nure-head" style={{ rotate: `${lure ? 0 : HEAD_TILT[s]}deg` }}>
                    {!lure && <g transform={HEAD}><Hair frames={art.far} dur={s === 4 ? '1.2s' : dur} fall={s === 4} /></g>}
                  </g>
                  {/* Braço de cá atrás do tronco: o ombro encaixa por trás do seio. */}
                  {lure ? (
                    <g className="nure-lure-arm">
                      <path d={LURE_ARM[0]} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6}>{flow(LURE_ARM, '9s')}</path>
                      <path d={LURE_ARM[0]} fill={skin}>{flow(LURE_ARM, '9s')}</path>
                      <ArmShade frames={LURE_LIGHT} keys={['upperLit', 'upperShade', 'foreLit', 'foreShade', 'fold']} tone={flesh} glow={nearGlow} dur="9s" />
                      <ArmBeads frames={LURE_BEADS} dur="9s" />
                      <ElbowFlush at={LURE_ELBOWS} dur="9s" />
                      <g transform={`translate(${art.hand[0].at}) rotate(${art.hand[0].turn})`}>
                        {!STILL && <animateTransform attributeName="transform" type="translate" values={art.hand.map((h) => h.at).join(';')} dur="9s" repeatCount="indefinite" />}
                        {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values={art.hand.map((h) => h.turn).join(';')} dur="9s" repeatCount="indefinite" />}
                        <g transform="translate(-301 -150)">
                          <Hand skin={skin} nails={false} />
                          <Nails nails={HAND_NAILS} tone={tone} flush />
                          <CuppedWater />
                        </g>
                      </g>
                      <DipRing />
                      <HandDrips />
                      <ellipse cx="332" cy="137" rx="6" ry="6.4" fill={skin} />
                    </g>
                  ) : (
                    <g className="nure-arm">
                      <path d={NEAR_ARM + HAND} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6} />
                      <path d={NEAR_ARM + HAND} fill={skin} />
                      <ellipse cx="332" cy="137" rx="6" ry="6.4" fill={skin} />
                      <ArmShade frames={NEAR_LIGHT} keys={['upperLit', 'upperShade', 'foreLit', 'foreShade', 'fold']} tone={flesh} glow={nearGlow} dur={dur} />
                      <ArmBeads frames={NEAR_BEADS} dur={dur} />
                      <path d={NEAR_VEIN} fill="none" stroke="#8494B8" strokeWidth={0.5} strokeLinecap="round" opacity={0.35} />
                      <path d="M318 131C322 128 327 128 331 130" fill="none" stroke={tone} strokeWidth={0.6} strokeOpacity={0.5} />
                      {/* As unhas somem nas garras. */}
                      <Fingers tone={tone} nails={s < 2} />
                      {s >= 2 && (
                        <g className="nure-scales">
                          <path d={WEBBING} fill={DORSAL[s]} opacity={0.55} />
                          <path d={NEAR_SCALES} fill="none" stroke={DORSAL[s]} strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />
                          <path d="M232 138.4l-3 -1M231 144l-3.4 0M232.6 149.4l-3 1" stroke="#1E2A26" strokeWidth={1.2} strokeLinecap="round" />
                        </g>
                      )}
                    </g>
                  )}
                  <path d={NECK} fill={skin} stroke={tone} strokeWidth={0.6} strokeOpacity={0.5} />
                  {!lure && s >= 3 && <path className="nure-scales" d={NECK_SCALES} fill="none" stroke={DORSAL[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />}
                  {/* Seios saem do contorno das costelas: o traço fica só onde o seio passa da borda do tronco. */}
                  {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill={skin} stroke={tone} strokeWidth={0.7} strokeOpacity={0.6}>{sway(k, lure, !censored)}</path>)}
                  <path d={BODY} fill={skin} stroke={tone} strokeWidth={0.7} strokeOpacity={0.6} />
                  {/* Sombra das laterais só no tronco, antes dos seios: por cima deles ela marcava o contorno do tronco como uma
                      faixa transparente. */}
                  <path d={BODY} fill={def.url('nure-skin')} />
                  {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill={skin}>{sway(k, lure, !censored)}</path>)}
                  {/* Aqui e não nas defs: o recorte balança com os seios, e o balanço vem da classe do evento no grupo acima. */}
                  <clipPath id={def.id('nure-body-clip')}><path d={BODY} />{BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)}>{sway(k, lure, !censored)}</path>)}</clipPath>
                  <g clipPath={def.url('nure-body-clip')}>
                    <rect x="310" y="112" width="100" height="24" fill={def.url('nure-neck')} />
                    <path d={WAIST_SHADE} fill={dark} opacity={0.12} />
                    <Anatomy tone={tone} flesh={flesh} lure={lure} lantern={lantern} />
                    {lure && <Trickle flesh={flesh} />}
                    {lure && <Caustics />}
                    {s < 4 && <Rolls />}
                    <Breasts tone={tone} lure={lure} teat={teat} scale={DORSAL[s]} />
                    {!lure && (
                      <g className="nure-scales" fill="none" stroke={DORSAL[s]} strokeWidth={0.8} strokeLinecap="round" opacity={0.75}>
                        {scales.map(([x, y]) => <path key={`${x} ${y}`} d={`M${x - 2.8} ${y}q2.8 3.2 5.6 0`} />)}
                      </g>
                    )}
                    {!lure && s >= 3 && (
                      <g className="nure-scales">
                        <path d={PLATES} fill={VENTRAL[s]} stroke="#7A7250" strokeWidth={0.6} />
                      </g>
                    )}
                    <path d={SEAM} fill={DORSAL[s]} opacity={lure ? 0 : 1} />
                    <path d="M328 202L334 197L340 202L346 197L352 202L358 197L364 202L370 197L376 202L382 197L388 202L396 198" fill="none" stroke="#C8E0D4" strokeWidth={0.6} opacity={lure ? 0 : 0.5} />
                    <path className="nure-wet" d={STREAMS} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.2} />
                    {!lure && s >= 2 && (
                      <g className="nure-scratch">
                        <path d={SCRATCH} fill="none" stroke="#7A1A26" strokeWidth={1.4} strokeLinecap="round" />
                        <path d="M343 190c0 4 1 7 0 10M346 187c1 4 0 7 1 10" fill="none" stroke={BLOOD} strokeWidth={1} strokeLinecap="round" opacity={0.8} />
                      </g>
                    )}
                  </g>

                  {/* Mecha de lá na isca: na frente do tronco e do braço, mas atrás do seio (a máscara o recorta onde ele estiver)
                      e do antebraço, que vem depois. */}
                  {lure && (
                    <g mask={def.url('nure-lock-mask')}>
                      <mask id={def.id('nure-lock-mask')} maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="330">
                        <rect width="680" height="330" fill="#FFFFFF" />
                        {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill="#000000">{sway(k, lure, !censored)}</path>)}
                      </mask>
                      <g className="nure-head"><g transform={HEAD}><Hair frames={CARESS_LOCK.slice(0, n)} dur="18s" /></g></g>
                    </g>
                  )}
                  {lure && (
                    <g>
                      <path d={caress[0].fore} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6}>{flow(caress.map((c) => c.fore), '18s')}</path>
                      <path d={caress[0].fore} fill={skin}>{flow(caress.map((c) => c.fore), '18s')}</path>
                      <ArmShade frames={CARESS_LIGHT.slice(0, n)} keys={['foreLit', 'foreShade', 'fold']} tone={flesh} glow={MOON} dur="18s" />
                      <ArmBeads frames={CARESS_BEADS.slice(0, n)} dur="18s" part="fore" />
                      <g transform={`translate(${caress[0].at}) rotate(${caress[0].turn})`}>
                        {!STILL && <animateTransform attributeName="transform" type="translate" values={caress.map((c) => c.at).join(';')} dur="18s" repeatCount="indefinite" />}
                        {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values={caress.map((c) => c.turn).join(';')} dur="18s" repeatCount="indefinite" />}
                        {/* Sombra de contato: a mão assenta na pele e a sombra dela aperta quanto mais a mão empurra. */}
                        <ellipse cx="9" cy="5.2" rx="10" ry="1.8" fill={tone} opacity={0}>
                          {!STILL && <animate attributeName="opacity" values={caress.map((c) => num(c.reach * (0.12 + 0.18 * c.press))).join(';')} dur="18s" repeatCount="indefinite" />}
                        </ellipse>
                        <OpenHand skin={skin} tone={tone} />
                      </g>
                    </g>
                  )}
                  <g className="nure-head" style={{ rotate: `${lure ? 0 : HEAD_TILT[s]}deg` }}>
                    <g transform={HEAD}>
                      <Face shape={NURE_FACE} palette={face} expression={lure ? 'sultry' : MOOD[s]} slit={!lure} id="nure-face" />
                      {lure && (
                        <g>
                          <g className="nure-wash-face"><Face shape={NURE_FACE} palette={face} expression="closed" id="nure-wash" /></g>
                          <g className="nure-sly-face"><Face shape={NURE_FACE} palette={face} expression="bite" id="nure-sly" /></g>
                        </g>
                      )}
                      {!lure && s < 4 && (
                        <g>
                          <g className="face-react face-hurt"><Face shape={NURE_FACE} palette={face} expression="pain" slit id="nure-hurt" /></g>
                          <g className="face-react face-shout"><Face shape={NURE_FACE} palette={face} expression="shout" slit id="nure-shout" /></g>
                        </g>
                      )}
                      <FaceWet lure={lure} cold={!lure && s < 4} />
                      <path d={CAP} fill="#14161C" />
                      <path d="M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78" fill="none" stroke="#8AA0B4" strokeWidth={0.7} opacity={0.55} />
                      <path d="M341 62Q351 53.4 366 54.6Q374 56 378 62" fill="none" stroke="#B4C6D4" strokeWidth={1.8} strokeLinecap="round" opacity={0.45} />
                      <path d={FRINGE} fill="#14161C" />
                      {!lure && s >= 3 && <path d={PLASTERED} fill="#14161C" />}
                      {(lure || s < 2) && (
                        <g transform="rotate(38 372 50) translate(2 4)">
                          <path d={KUSHI} fill="#8A4A1E" stroke="#4A240A" strokeWidth={0.5} />
                          <path d={KUSHI_TEETH} stroke="#6A3412" strokeWidth={0.7} strokeLinecap="round" />
                          <path d="M362 50C368 46 374 46 379 48" fill="none" stroke="#E0A060" strokeWidth={0.6} opacity={0.6} />
                        </g>
                      )}
                      {/* A mecha de cá gira em volta da raiz (NEAR_ROOT, em nure-plumb) o contrário da cabeça, a inclinação da faixa
                          ou a reverência da isca, e cai a prumo como o cabelo de trás; na derrota sideFall já a deita no chão. */}
                      <g className="nure-plumb" style={{ rotate: `${lure || s === 4 ? 0 : -HEAD_TILT[s]}deg` }}>
                        <Hair frames={art.near} dur={s === 4 ? '1.2s' : dur} fall={s === 4} />
                      </g>
                    </g>
                  </g>

                  <g className={lure ? undefined : 'nure-arm'}>
                    <path d={STUCK} fill="none" stroke="#14161C" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
                  </g>
                  {lure && <Pour />}

                  {!lure && s < 4 && (
                    <path className="nure-tongue" d={tongue(s)} fill="none" stroke="#B83048" strokeWidth={5} strokeLinecap="round" pathLength={100} />
                  )}
                  {!lure && s < 4 && (
                    <path className="nure-tongue" d={tongue(s)} fill="none" stroke="#E8788A" strokeWidth={1.4} strokeLinecap="round" pathLength={100} />
                  )}

                  {DRIPS.slice(lure ? 1 : 0, s === 4 ? 0 : DRIPS.length).map(([x, y], k) => (
                    <circle key={k} className="nure-drop" cx={x} cy={y} r="1.6" fill="#D8ECF4" style={{ '--fall': `${num(300 - y)}px`, animationDelay: `${num(k * 0.47)}s` } as CSSProperties} />
                  ))}
                  {/* Aqui dentro a pedra e a fisga acompanham o balanço, o recuo e a subida da poça. */}
                  {s < 4 && (s >= 2 ? <Spear /> : <Pebble lure={lure} />)}
                </g>
              </g>

              <g className="nure-pool-water" clipPath={def.url('nure-below')}><TidePool /></g>
            </g>
          </g>

          {/* O pente que cai na rocha a 50%. */}
          {!lure && s >= 2 && (
            <g className="nure-kushi" style={{ '--from': '-230px -230px', '--turn': '-200deg' } as CSSProperties}>
              <g transform="translate(232 250) rotate(8 370 50)">
                <path d={KUSHI} fill="#6A3A18" stroke="#3A1C08" strokeWidth={0.5} />
                <path d={KUSHI_TEETH} stroke="#4A2410" strokeWidth={0.7} strokeLinecap="round" />
              </g>
            </g>
          )}

          {(reveal || hide) && (
            <g className="nure-splash">
              {Array.from({ length: 14 }, (_, k) => {
                const a = -160 + k * 10 + (noise(k + 30) - 0.5) * 8
                const [dx, dy] = polar(60 + noise(k + 40) * 70, a)
                return <circle key={k} cx="362" cy={WATERLINE} r={2 + noise(k + 50) * 2.4} fill="#D8ECF4" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
              })}
              <path className="nure-column" d="M330 258C334 220 344 180 362 150C380 180 390 220 394 258Z" fill="#C8E2EC" opacity={0.6} />
            </g>
          )}
          {shift && !reveal && !hide && (
            <g key={shift.n}>
              {shift.dir === 'worse' ? (
                <Breaker />
              ) : (
                <g className="nure-heal">
                  <ellipse cx="420" cy="270" rx="170" ry="60" fill={def.url('nure-swell')} />
                  <ellipse cx="362" cy="200" rx="60" ry="12" fill="none" stroke="#C8ECF4" strokeWidth={1.2} />
                  <ellipse cx="362" cy="200" rx="90" ry="18" fill="none" stroke="#C8ECF4" strokeWidth={0.8} />
                </g>
              )}
            </g>
          )}
        </svg>
      </DefsScope.Provider>
    </Censored.Provider>
  )
}
