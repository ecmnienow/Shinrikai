import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, blob, capsule, dist, ik, noise, num, polar, pt, shade, STILL, type Pt } from './art'
import { stageOf, type DragonEvent } from './Dragon'
import { Face, FACES, type Expression, type FacePalette } from './Face'
import { IwamiShore } from './IwamiShore'
import { CAP, Hand, LURE } from './TamamoNoMae'
import { flow, framesOf, Hair, HAND, lock, wave } from './YukiOnna'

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
// Fúrcula: a cova entre as clavículas.
export const NOTCH = 'M357.4 121.6C358.6 124.6 360.6 124.8 361.8 121.8C360.6 123 358.6 123 357.4 121.6Z'
// Luz na pele: branco puro sobre o bege a acinzenta, por isso um branco quente.
export const GLOW = '#FFF3EA'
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
const CARESS = Array.from({ length: CARESS_FRAMES + 1 }, (_, i) => {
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
  }
})
// Mão aberta vista pelo dorso, do punho (0, 0) para os dedos em +x, polegar em +y.
const OPEN_HAND = 'M-2 -4.2C2 -4.8 7 -5 10 -4.8C12.6 -4.9 15 -4.8 16.6 -4.2C17.6 -3.8 17.6 -2.6 16.8 -2.4C18.4 -2.4 19.4 -1.8 19.4 -1C19.4 -0.2 18.8 0 18.4 0C19.8 0.2 20.4 0.8 20.2 1.6C20 2.4 19.4 2.4 18.8 2.4C19.6 2.8 19.6 3.8 18.8 4.2C16.8 4.8 13 4.8 10 4.6C7 4.6 2 4.8 -2 4.6Z'
const OPEN_FINGERS = 'M11 -2.6Q14.5 -2.4 17 -2.4M11 -0.2Q15 0 18.4 0M11 2.2Q15 2.4 18.8 2.4'
const OPEN_THUMB = 'M1 4.2C3.6 6.2 6.8 7.8 10.2 8.6C11.6 8.9 12.4 7.8 11.4 7C9.6 6 8.4 5.4 7.4 4.6'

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
      pts.push(at(curve, k / STEPS))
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
const fromHead = ([x, y]: Pt) => turn(HEAD_PIVOT, [350 + 1.14 * (x - 350), 109 + 1.14 * (y - 104)], HEAD_TILT[4])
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
const CARESS_LOCK = CARESS.map(({ reach }) => lock(sideSpine(0, 0, [378, 76], [392 + 5 * reach, 172], 5), 4, 6.5, 4, 5))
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

// Golpe do aluno: escamas e água que voam. Ataque dela: a língua comprida que lambe o aluno, saindo da boca.
const SHARDS: Pt[] = [[-26, -18], [-34, 6], [-12, 26], [18, -28], [28, 14], [6, -34]]
const TONGUE = 'M350 99C330 104 300 98 270 110C240 122 206 118 172 128C146 136 124 132 104 142C96 146 94 154 100 158'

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
function useShift(s: number, ms: number) {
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
  const part = (key: keyof Tube) => t.map((f) => f[key])
  const last = t[t.length - 1]
  return (
    <g>
      <path d={last.body} fill={DORSAL[s]}>{play(part('body'))}</path>
      <path d={last.body} fill="url(#nure-scale-gloss)">{play(part('body'))}</path>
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
const sway = (k: number, lure: boolean) => {
  if (!lure || STILL) return null
  const [[x, y]] = BUST[k]
  const [deg, lift] = SWAY[k]
  return (
    <>
      <animateTransform attributeName="transform" type="translate" values={RAISE.map((p) => `0 ${num(-lift * p)}`).join(';')} dur="9s" repeatCount="indefinite" />
      <animateTransform attributeName="transform" type="rotate" additive="sum" values={RAISE.map((p) => `${num(deg * p)} ${x - 362} ${y - 14 - 141}`).join(';')} dur="9s" repeatCount="indefinite" />
      {/* O de lá cede para cima e para dentro sob a mão que o acaricia. */}
      {k === 1 && <animateTransform attributeName="transform" type="translate" additive="sum" values={CARESS.map((c) => `${num(-0.8 * c.press)} ${num(-1.6 * c.press)}`).join(';')} dur="18s" repeatCount="indefinite" />}
    </>
  )
}

// Seios nus: a pele é contínua com o peito (só a forma, sem aro), o volume vem de um degradê que escurece a metade de
// baixo, do brilho no alto e da prega de baixo, e cada um faz sombra no tronco; balançam com a respiração.
function Breasts({ tone, lure, teat }: { tone: string; lure: boolean; teat: Teat }) {
  return (
    <g className="nure-breath">
      {BUST.map(([[x, y], side], k) => (
        <g key={k} className="nure-jiggle">
          {sway(k, lure)}
          <ellipse cx={x + side * 2} cy={y + 21} rx="15" ry="4.5" fill="url(#nure-under)" />
          <path d={breast([x, y], side)} fill="url(#nure-breast-shade)" />
          <g clipPath={`url(#nure-bust-clip-${k})`}>
            <ellipse cx={x - side * 4} cy={y - 6} rx="10" ry="8" fill="url(#nure-highlight)" opacity={0.4} />
          </g>
          <path d={crease([x, y], side)} fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
          <ellipse cx={x + side * 2} cy={y + 4} rx="9" ry="8.6" fill="url(#nure-areola)" />
          <circle cx={x + side * 2 + 0.4} cy={y + 4.5} r="2.6" fill={teat.shadow} opacity={0.3} />
          <circle cx={x + side * 2} cy={y + 4} r="2.4" fill="url(#nure-nipple)" />
          <circle cx={x + side * 2 - 0.8} cy={y + 3.2} r="0.8" fill={teat.gleam} opacity={0.65} />
          {/* Gota que escorre pela curva de baixo. */}
          <ellipse cx={x + side * 6} cy={y + 16} rx="1" ry="1.5" fill="#FFFFFF" opacity={0.55} />
        </g>
      ))}
      <path d="M362 147C362.4 153 362.4 159 362 166" fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
    </g>
  )
}

// Poça da isca: a sombra da serpente sob a água, o reflexo dela, o cabelo boiando, as ondas em volta da cintura e a
// borda de rocha. Vai duas vezes: inteira atrás dela e, na frente, só da linha d'água para baixo.
function TidePool() {
  return (
    <g>
    <g clipPath="url(#nure-pool-clip)">
      <path d={SUNKEN.body} fill="#0C1418" opacity={0.6} />
      <path d={SUNKEN.spots} fill="#0C1418" opacity={0.5} />
    </g>
    <path d={POOL} fill="url(#nure-water)" />
    <g clipPath="url(#nure-pool-clip)" opacity={0.22}>
      <g transform={MIRROR}>
        <path d={BODY} fill={LURE_SKIN} />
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
 * Nure-onna da batalha, alternativa ao dragão com o mesmo contrato: a "mulher molhada" do litoral, de cabeça e tronco
 * de mulher nua e corpo de serpente enorme, com o cabelo negro comprido sempre encharcado, em Tatami-ga-ura, no litoral
 * de Iwami (`IwamiShore`). Acima de 87,5% da vida é a isca: na poça da maré com a água pela cintura, ela lava o cabelo,
 * mergulhando a mão e despejando a água no ombro, e pede com o olhar que o pescador segure o bebê que deixou na rocha;
 * a serpente é só uma sombra sob a água. Ao sair da isca a água estoura, ela sobe sobre as voltas da serpente, os
 * olhos viram fenda e o bebê vira pedra; ao voltar para a isca (o aluno erra), ela afunda de novo na poça.
 *
 * Daí em diante ela se ergue sobre a espiral, estende a mão ao aluno e balança, e a cauda chicoteia à esquerda; no
 * ataque a língua comprida da lenda lambe o aluno. A cada faixa (≤75%, ≤50%, ≤25%) ela soma feridas na serpente, que
 * sangram e empoçam, as escamas sobem pela pele, as cores se apagam; o pente cai e o flanco é arranhado (≤50%), o
 * cabelo gruda no rosto, os olhos se fecham e a cabeça pende (≤25%). Toda troca de faixa anima: perdendo, uma onda
 * quebra sobre ela; curada por um erro, a água do mar sobe em volta e ela se refaz. Derrotada, o tronco tomba de rosto
 * para a rocha, a serpente se estica sem vida e o cabelo molhado se esparrama como alga. Cauda, cabelo e braço da isca
 * são SMIL; o resto fica no index.css.
 */
export function NureOnna({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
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
    arm: framesOf(1, lureArm),
    hand: framesOf(1, lureHand),
  }), [amp, s])
  const motion = { '--amp': amp, '--cycle': `${CYCLE[s]}s` } as CSSProperties
  const play = (frames: string[]) => (s === 4 ? once(frames, '1.2s') : flow(frames, dur))
  const scales = SKIN_SCALES.filter(([x, y]) => y > SCALE_TOP[s] && Math.abs(x - 362) > (y - SCALE_TOP[s] < 14 ? 26 : 14 - (y - SCALE_TOP[s] - 14) * 0.6))
  const fighting = !lure || hide
  const classes = ['nure', `s${s}`, lure ? 'lure' : '', s === 4 ? 'dead' : '', reveal ? 'reveal' : '', hide ? 'hide' : '', shift && !reveal && !hide ? `shift-${shift.dir}` : '']

  return (
    <svg ref={svg} className={classes.join(' ')} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Nure-onna com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="nure-areola" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={teat.areola[0]} stopOpacity="0.92" />
          <stop offset="55%" stopColor={teat.areola[1]} stopOpacity="0.82" />
          <stop offset="82%" stopColor={teat.areola[2]} stopOpacity="0.48" />
          <stop offset="100%" stopColor={teat.areola[3]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="nure-nipple" cx="42%" cy="38%" r="55%">
          <stop offset="0%" stopColor={teat.nipple[0]} />
          <stop offset="55%" stopColor={teat.nipple[1]} />
          <stop offset="100%" stopColor={teat.nipple[2]} />
        </radialGradient>
        <linearGradient id="nure-breast-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".45" stopColor={tone} stopOpacity={0} />
          <stop offset="1" stopColor={tone} stopOpacity={0.3} />
        </linearGradient>
        <radialGradient id="nure-under">
          <stop offset="0" stopColor={tone} stopOpacity={0.3} />
          <stop offset="1" stopColor={tone} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="nure-highlight">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="nure-skin" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone} stopOpacity={0.24} />
          <stop offset=".4" stopColor={tone} stopOpacity={0} />
          <stop offset=".8" stopColor={tone} stopOpacity={0.06} />
          <stop offset="1" stopColor={dark} stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id="nure-neck" gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="132">
          <stop offset="0" stopColor={tone} stopOpacity={0.28} />
          <stop offset="1" stopColor={tone} stopOpacity={0} />
        </linearGradient>
        <linearGradient id="nure-scale-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B8E0D0" stopOpacity={0.22} />
          <stop offset=".5" stopColor="#B8E0D0" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
        </linearGradient>
        <linearGradient id="nure-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3E5E6C" stopOpacity={0.82} />
          <stop offset="1" stopColor="#1A2C34" stopOpacity={0.95} />
        </linearGradient>
        <radialGradient id="nure-swell">
          <stop offset="0" stopColor="#9FD6E4" stopOpacity={0.6} />
          <stop offset=".6" stopColor="#5AA0B8" stopOpacity={0.25} />
          <stop offset="1" stopColor="#5AA0B8" stopOpacity={0} />
        </radialGradient>
        <filter id="nure-soft" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        {BUST.map(([c, side], k) => <clipPath key={side} id={`nure-bust-clip-${k}`}><path d={breast(c, side)} /></clipPath>)}
        <clipPath id="nure-pool-clip"><path d={POOL} /></clipPath>
        <clipPath id="nure-below"><rect x="0" y={WATERLINE - 1} width="680" height="80" /></clipPath>
      </defs>

      <IwamiShore s={s} lure={lure} event={event} />
      <ellipse className="nure-shadow" cx="440" cy="302" rx={lure ? 0 : 170} ry="7" fill="#0E1416" opacity={0.45} filter="url(#nure-soft)" />
      {!lure && s === 4 && <ellipse className="nure-pool" cx="420" cy="302" rx="150" ry="6" fill={BLOOD} opacity={0.75} />}
      {!lure && WOUNDS.slice(0, s).flatMap((w) => w.ends).map(([x], k) => (
        <ellipse key={k} className="nure-pool" cx={x} cy="301" rx={5 + (s - Math.floor(k / 2)) * 3} ry={1.6} fill={BLOOD} opacity={0.8} />
      ))}

      <g key={event?.id} className={event?.kind}>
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
                  <path d={CARESS[0].upper} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6}>{flow(CARESS.map((c) => c.upper), '18s')}</path>
                  <path d={CARESS[0].upper} fill={skin}>{flow(CARESS.map((c) => c.upper), '18s')}</path>
                  <path d={CARESS[0].upper} fill={dark} opacity={0.16}>{flow(CARESS.map((c) => c.upper), '18s')}</path>
                </g>
              ) : (
                <g className="nure-far-arm">
                  <path d={FAR_ARM} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6} />
                  <path d={FAR_ARM} fill={skin} />
                  <path d={FAR_ARM} fill={dark} opacity={0.16} />
                  <g className="nure-far-hand" transform={FAR_HAND}><Hand skin={skin} /></g>
                </g>
              )}
              <g className="nure-head" style={{ rotate: `${lure ? 0 : HEAD_TILT[s]}deg` }}>
                {!lure && <g transform={HEAD}><Hair frames={art.far} dur={s === 4 ? '1.2s' : dur} fall={s === 4} /></g>}
              </g>
              {/* Braço de cá atrás do tronco: o ombro encaixa por trás do seio. */}
              {lure ? (
                <g className="nure-lure-arm">
                  <path d={art.arm[0]} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6}>{flow(art.arm, '9s')}</path>
                  <path d={art.arm[0]} fill={skin}>{flow(art.arm, '9s')}</path>
                  <g transform={`translate(${art.hand[0].at}) rotate(${art.hand[0].turn})`}>
                    {!STILL && <animateTransform attributeName="transform" type="translate" values={art.hand.map((h) => h.at).join(';')} dur="9s" repeatCount="indefinite" />}
                    {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values={art.hand.map((h) => h.turn).join(';')} dur="9s" repeatCount="indefinite" />}
                    <g transform="translate(-301 -150)"><Hand skin={skin} /></g>
                  </g>
                  <ellipse cx="332" cy="137" rx="6" ry="6.4" fill={skin} />
                </g>
              ) : (
                <g className="nure-arm">
                  <path d={NEAR_ARM + HAND} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6} />
                  <path d={NEAR_ARM + HAND} fill={skin} />
                  <ellipse cx="332" cy="137" rx="6" ry="6.4" fill={skin} />
                  <path d="M318 131C322 128 327 128 331 130" fill="none" stroke={tone} strokeWidth={0.6} strokeOpacity={0.5} />
                  <path d="M296 144C300 146 304 146 308 145" fill="none" stroke={tone} strokeWidth={0.6} opacity={0.4} />
                  <path d="M246 140.4L252 141.4M246.4 143.4L252 143.8M247 146.2L252.6 146" fill="none" stroke={tone} strokeWidth={0.5} opacity={0.6} />
                  {s >= 2 && (
                    <g className="nure-scales">
                      <path d={WEBBING} fill={DORSAL[s]} opacity={0.55} />
                      <path d="M232 138.4l-3 -1M231 144l-3.4 0M232.6 149.4l-3 1" stroke="#1E2A26" strokeWidth={1.2} strokeLinecap="round" />
                    </g>
                  )}
                </g>
              )}
              <path d={NECK} fill={skin} stroke={tone} strokeWidth={0.6} strokeOpacity={0.5} />
              {/* Seios saem do contorno das costelas: o traço fica só onde o seio passa da borda do tronco. */}
              {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill={skin} stroke={tone} strokeWidth={0.7} strokeOpacity={0.6}>{sway(k, lure)}</path>)}
              <path d={BODY} fill={skin} stroke={tone} strokeWidth={0.7} strokeOpacity={0.6} />
              {/* Sombra das laterais só no tronco, antes dos seios: por cima deles ela marcava o contorno do tronco como uma
                  faixa transparente. */}
              <path d={BODY} fill="url(#nure-skin)" />
              {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill={skin}>{sway(k, lure)}</path>)}
              {/* Aqui e não nas defs: o recorte balança com os seios, e o balanço vem da classe do evento no grupo acima. */}
              <clipPath id="nure-body-clip"><path d={BODY} />{BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)}>{sway(k, lure)}</path>)}</clipPath>
              <g clipPath="url(#nure-body-clip)">
                <rect x="310" y="112" width="100" height="24" fill="url(#nure-neck)" />
                <path d={WAIST_SHADE} fill={dark} opacity={0.12} />
                <path d={CLAVICLES} fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
                <path d="M356 122Q359 126 362 122" fill="none" stroke={tone} strokeWidth={0.7} opacity={0.45} />
                <path d="M362 168C363 174 364 178 365 181" fill="none" stroke={tone} strokeWidth={0.6} opacity={0.35} />
                {/* Umbigo: covinha suave, fenda curta com sombra em cima e luz na borda de baixo, como o da Jorōgumo. */}
                <ellipse cx="365" cy="184.4" rx="2.8" ry="3.4" fill={tone} opacity={0.12} />
                <path d="M364.5 182.6C364 183.8 364.2 185.2 365 186C365.8 185.2 366 183.8 365.5 182.6C365.2 182.3 364.8 182.3 364.5 182.6Z" fill={dark} opacity={0.5} />
                <path d="M363.8 186.8C364.5 187.4 365.5 187.4 366.2 186.8" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.3} />
                <Breasts tone={tone} lure={lure} teat={teat} />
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
                <g mask="url(#nure-lock-mask)">
                  <mask id="nure-lock-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="330">
                    <rect width="680" height="330" fill="#FFFFFF" />
                    {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill="#000000">{sway(k, lure)}</path>)}
                  </mask>
                  <g className="nure-head"><g transform={HEAD}><Hair frames={CARESS_LOCK} dur="18s" /></g></g>
                </g>
              )}
              {lure && (
                <g>
                  <path d={CARESS[0].fore} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6}>{flow(CARESS.map((c) => c.fore), '18s')}</path>
                  <path d={CARESS[0].fore} fill={skin}>{flow(CARESS.map((c) => c.fore), '18s')}</path>
                  <g transform={`translate(${CARESS[0].at}) rotate(${CARESS[0].turn})`}>
                    {!STILL && <animateTransform attributeName="transform" type="translate" values={CARESS.map((c) => c.at).join(';')} dur="18s" repeatCount="indefinite" />}
                    {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values={CARESS.map((c) => c.turn).join(';')} dur="18s" repeatCount="indefinite" />}
                    <path d={OPEN_THUMB} fill={skin} stroke={tone} strokeWidth={0.5} strokeOpacity={0.6} />
                    <path d={OPEN_HAND} fill={skin} stroke={tone} strokeWidth={0.5} strokeOpacity={0.6} />
                    <path d={OPEN_FINGERS} fill="none" stroke={tone} strokeWidth={0.45} strokeLinecap="round" opacity={0.6} />
                  </g>
                </g>
              )}
              <g className="nure-head" style={{ rotate: `${lure ? 0 : HEAD_TILT[s]}deg` }}>
                <g transform={HEAD}>
                  <Face shape={NURE_FACE} palette={face} expression={lure ? 'plea' : MOOD[s]} slit={!lure} id="nure-face" />
                  {lure && (
                    <g>
                      <g className="nure-wash-face"><Face shape={NURE_FACE} palette={face} expression="closed" id="nure-wash" /></g>
                      <g className="nure-sly-face"><Face shape={NURE_FACE} palette={face} expression="smirk" id="nure-sly" /></g>
                    </g>
                  )}
                  {!lure && s < 4 && (
                    <g>
                      <g className="face-react face-hurt"><Face shape={NURE_FACE} palette={face} expression="pain" slit id="nure-hurt" /></g>
                      <g className="face-react face-shout"><Face shape={NURE_FACE} palette={face} expression="shout" slit id="nure-shout" /></g>
                    </g>
                  )}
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
                  <Hair frames={art.near} dur={s === 4 ? '1.2s' : dur} fall={s === 4} />
                </g>
              </g>

              <g className={lure ? undefined : 'nure-arm'}>
                <path d={STUCK} fill="none" stroke="#14161C" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
              </g>

              {!lure && s < 4 && (
                <path className="nure-tongue" d={TONGUE} fill="none" stroke="#B83048" strokeWidth={5} strokeLinecap="round" pathLength={100} />
              )}
              {!lure && s < 4 && (
                <path className="nure-tongue" d={TONGUE} fill="none" stroke="#E8788A" strokeWidth={1.4} strokeLinecap="round" pathLength={100} />
              )}

              {DRIPS.slice(lure ? 1 : 0, s === 4 ? 0 : DRIPS.length).map(([x, y], k) => (
                <circle key={k} className="nure-drop" cx={x} cy={y} r="1.6" fill="#D8ECF4" style={{ '--fall': `${num(300 - y)}px`, animationDelay: `${num(k * 0.47)}s` } as CSSProperties} />
              ))}
            </g>
          </g>

          <g className="nure-pool-water" clipPath="url(#nure-below)"><TidePool /></g>

          <g className="nure-tufts" transform="translate(470 286)">
            {SHARDS.map(([dx, dy], k) => (
              <circle key={k} r={1.6 + (k % 3) * 0.6} fill={k % 2 ? '#D8ECF4' : DORSAL[s]} style={{ '--dx': `${dx * 1.6}px`, '--dy': `${dy * 1.6}px` } as CSSProperties} />
            ))}
          </g>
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
            <g className="nure-wave" fill="none" strokeLinecap="round">
              <path d="M640 300C600 250 560 210 500 196C460 188 430 198 418 214C436 206 456 208 470 220" stroke="#D8ECF4" strokeWidth={6} opacity={0.8} />
              <path d="M650 300C610 260 570 226 516 212" stroke="#8AB4C4" strokeWidth={10} opacity={0.5} />
            </g>
          ) : (
            <g className="nure-heal">
              <ellipse cx="420" cy="270" rx="170" ry="60" fill="url(#nure-swell)" />
              <ellipse cx="362" cy="200" rx="60" ry="12" fill="none" stroke="#C8ECF4" strokeWidth={1.2} />
              <ellipse cx="362" cy="200" rx="90" ry="18" fill="none" stroke="#C8ECF4" strokeWidth={0.8} />
            </g>
          )}
        </g>
      )}
    </svg>
  )
}
