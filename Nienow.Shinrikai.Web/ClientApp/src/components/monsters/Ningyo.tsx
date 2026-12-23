import { useContext, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at as bez, capsule, Censored, DefsScope, dist, ik, noise, num, polar, pt, scoped, shade, STILL, steadyLoops, useDef, useScope, type Pt } from '../battle/art'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import { Droplet, GLOW, Sparkle, useShift } from './NureOnna'
import { Face, FACES, type Expression, type FacePalette } from './parts/Face'
import { Wakasa } from '../scenes/Wakasa'
import { CAP, LURE } from './TamamoNoMae'
import { flow, framesOf, Hair, lock, wave } from './YukiOnna'

/*
 * Ningyo (lenda em lore.ts): a sereia do mar de Wakasa, sentada numa laje de rocha que a maré deixa de fora, com o
 * tronco de mulher nu, o cabelo negro encharcado e, da cintura para baixo, a cauda de peixe de escamas furta-cor. O
 * corpo parte do mesmo tronco das outras mulheres (o da Nure-onna: três quartos virada para a esquerda, seios em gota
 * simétricos ao esterno em 362), com a cabeça da Tamamo-no-Mae ampliada e o rosto de parts/Face.
 */

// Pele: na isca, a de moça viva, morna; fora dela, branca de peixe, esverdeada, que acinzenta a cada faixa.
const SKIN = ['#E9F1EE', '#E2EBE8', '#D8E2DF', '#CDD7D5', '#C2CBCA']
const LURE_SKIN = '#F6E6DA'
// Aréola (centro para a borda), mamilo (luz, meio, sombra), a sombra sob ele e o brilho: rosados na moça, frios no peixe.
type Teat = { areola: string[]; nipple: string[]; shadow: string; gleam: string }
const LURE_TEAT: Teat = { areola: ['#cc7272', '#de928c', '#eab0aa', '#f4cbc6'], nipple: ['#e49692', '#bb6462', '#924446'], shadow: '#853d40', gleam: '#fad6d2' }
const COLD_TEAT: Teat = { areola: ['#7f96a2', '#98adb6', '#b4c4ca', '#cfdadd'], nipple: ['#a6bac2', '#768e9a', '#526a76'], shadow: '#405660', gleam: '#e0eaee' }
// Cauda: o dorso furta-cor (azul-petróleo que puxa para o violeta no brilho), o ventre claro e as nadadeiras translúcidas.
const TAIL = ['#1C6A78', '#1D5F6C', '#215462', '#274A55', '#2C424A']
const LURE_TAIL = '#2A8F9C'
const BELLY = ['#D6ECE4', '#CDE2DA', '#C3D6CF', '#B7C9C3', '#AABAB5']
const LURE_BELLY = '#E6F4EC'
const FIN = ['#5FB4BE', '#58A6B0', '#5296A0', '#4C8790', '#467880']
const LURE_FIN = '#8FE0E4'
// Borda das nadadeiras: dourada na isca, vermelho de guelra quando ela se revela.
const FIN_EDGE = '#B8384A'
const LURE_FIN_EDGE = '#E8C878'
const SHEEN = [0.55, 0.45, 0.32, 0.2, 0.1]
// Pintas que brilham na linha lateral (como as dos peixes do fundo), mais fracas a cada faixa.
const LUMINE = [0.9, 0.7, 0.45, 0.2, 0]
const BLOOD = '#7A1020'
// Movimento parado (balanço do tronco, cauda e cabelo): amplitude e ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.8, 0.6, 0.35, 0]
const CYCLE = [3.4, 3.8, 4.4, 5.2, 5.2]
const HEAD_TILT = [0, 0, -3, -9, -8]
// Expressão por faixa fora da isca: desdém, raiva, raiva, exaustão e olhos fechados.
const MOOD: Expression[] = ['smirk', 'fierce', 'fierce', 'weary', 'closed']
// A princesa do mar: olhos verde-água na moça; no peixe, dourados de predador, com a pupila em fenda.
const NINGYO_FACE = FACES[7]
const LURE_FACE: FacePalette = { skin: LURE_SKIN, lid: '#B07C84', iris: ['#7FD4D8', '#1E5A66'], lips: '#C8506A', blush: '#F2A0AE', brow: '#22201E' }
const COLD_FACE: FacePalette = { skin: SKIN[0], lid: '#3C7C84', iris: ['#F0D870', '#9A5A10'], lips: '#5E6E8A', blush: '#A8C4CC', brow: '#1C2224' }
// Escamas subindo pela pele a partir da cintura, a cada faixa mais alto: o peixe tomando a mulher.
const SCALE_TOP = [196, 184, 170, 154, 154]
// Luz quente das lanternas dos barcos de pesca à esquerda (até se apagarem, a 25%) e o luar frio à direita.
const LANTERN = '#FFD6A8'
const MOON = '#D6E8F4'

// Cabeça da Tamamo-no-Mae ampliada, como na Nure-onna, mas 6 à direita da dela (HEAD_X): o tronco da Ningyo é simétrico
// em 362 (esterno, clavículas, seios) e a cabeça na posição da Nure-onna deixava o pescoço torto entre as clavículas.
// O pescoço alarga na base e assenta entre as pontas das clavículas, em 352 a 372; a fúrcula fica em 362.
const HEAD_X = 356
const HEAD = `translate(${HEAD_X} 109) scale(1.14) translate(-350 -104)`
const HEAD_PIVOT: Pt = [360, 116]
const NECK = 'M353 96C354 106 354.4 112 352 118H372C367 112 365 106 366.6 95Z'
const THROAT = 'M355.6 97.4C358 101 362 102.6 365.8 101'
const THROAT_FOLD = 'M358.6 106.4C360.4 107.4 362.6 107.4 364.4 106.6'
const NECK_MUSCLES = 'M354.6 99C356.6 105 358.4 111 359.6 117.6M365.6 98.4C365.4 104 365.2 110 364.6 116.8'
const NECK_LIGHT = 'M353.8 100C355.4 106 357.4 111.6 359.6 117.4'
const NOTCH = 'M359.8 121.6C361 124.6 363 124.8 364.2 121.8C363 123 361 123 359.8 121.6Z'
const turn = (c: Pt, q: Pt, deg: number) => add(c, polar(dist(c, q), angleOf(c, q) + deg))
const headToBody = ([x, y]: Pt, tilt: number) => turn(HEAD_PIVOT, [HEAD_X + 1.14 * (x - 350), 109 + 1.14 * (y - 104)], tilt)

// Tronco nu em três quartos, como o da Nure-onna, mas com o quadril que abre e assenta na laje: a pele termina em 210,
// onde a cauda já começou por baixo dela.
const BODY = 'M352 117C344 119 337 124 333 131C331 135 331 139 332 143C333 150 334 157 335 164C336 172 338.4 179 338.6 186C338.4 194 335.6 202 333 210H392C389.4 202 386.6 194 386.4 186C386.6 179 388 172 389 164C390 157 391 150 392 143C393 139 393 135 391 131C387 125 380 119 372 117Z'
const CLAVICLES = 'M336 129C342 131 348 129 353 125M371 125C376 129 382 131 388 129'
const CLAVICLE_LIGHT = 'M337 127.6C342 129.6 348 127.6 352.6 123.8M371.4 123.8C376 127.6 382 129.6 387.6 127.6'
const CLAVICLE_HOLLOW = 'M337.4 131.2C342.4 133.2 348.4 131.2 353 127.4M371 127.4C375.6 131.2 381.6 133.2 387.2 131.2'
const WAIST_SHADE = 'M335 164C336 172 338.4 179 338.6 186C338.4 194 335.6 202 333 210H343C341 198 341 186 339.6 172ZM389 164C388 172 386.6 179 386.4 186C386.6 194 389.4 202 392 210H382C384 198 384 186 385.4 172Z'
const TRAPEZIUS = 'M347.4 115.6C343 119.4 339 123.4 335.4 128M360.6 115.6C367 118.4 377 122.4 386.6 127.4'
const ACROMION = 'M334.6 127.4Q336.4 125.6 338.6 126.6M385.6 126.4Q388 125.4 389.8 127.6'
// Colo: o peitoral subindo para a raiz dos seios e a sombra macia do esterno no vale entre eles.
const PECTORALS = 'M339.6 136.6C344 137.4 349 138.4 353.6 140.6M384.4 136.6C380 137.4 375 138.4 370.4 140.6'
const STERNUM = 'M362 147C362.4 153 362.4 159 362 166'
// Costelas de baixo, por fora e abaixo de cada seio, e o serrátil que sobe para a axila no lado de cá.
const RIBS = 'M336.8 180.4C338.8 181.4 341 181.8 343.2 181.4M337.6 184.4C339.6 185.2 341.6 185.4 343.6 185M387.2 180.4C385.2 181.4 383 181.8 380.8 181.4M386.4 184.4C384.4 185.2 382.4 185.4 380.4 185'
const RIBS_GAUNT = 'M338.6 188.6C340.4 189.2 342.2 189.4 344 189M385.4 188.6C383.6 189.2 381.8 189.4 380 189M337.8 176.4C339.8 177.2 341.8 177.4 343.8 177M386.2 176.4C384.2 177.2 382.2 177.4 380.2 177'
const SERRATUS = 'M334.6 150C336.4 151.4 338.4 152 340.2 151.8M335.2 155.6C337 157 339 157.6 340.8 157.4M335.8 161.2C337.6 162.4 339.4 163 341 162.8'
// Ventre: os oblíquos afinando a cintura, a linha alba, as sombras do alto da barriga e a luz no baixo-ventre.
const OBLIQUES = 'M339.4 180C341 185 342.6 190 343.6 195M384.6 180C383 185 381.4 190 380.4 195'
const ABS: Pt[] = [[357.4, 177.6], [368.4, 177.6], [358, 188], [368, 188]]
const LINEA = 'M362 168C363 174 364 178 365 181'
const BELLY_LIGHT = 'M352.4 189.6C357.6 193.4 368.6 193.4 375.8 189.6'
// Ponta do osso do quadril de cada lado, logo acima de onde as escamas começam.
const HIP_BONES = 'M339.4 193.6Q341 192.4 342.6 193.8M384.8 193.6Q383.2 192.4 381.6 193.8'
// Umbigo: covinha suave, fenda curta com sombra em cima e luz na borda de baixo.
const NAVEL: Pt = [365, 184.4]
const NAVEL_SLIT = 'M364.5 182.6C364 183.8 364.2 185.2 365 186C365.8 185.2 366 183.8 365.5 182.6C365.2 182.3 364.8 182.3 364.5 182.6Z'
// Borda de cá do tronco, por dentro, onde bate a luz quente das lanternas dos barcos, que tremula com a chama.
const RIM_LEFT = 'M333 131C331 135 331 139 332 143C333 150 334 157 335 164C336 172 338.4 179 338.6 186C338.4 194 335.6 202 333 210'
// Borda de lá, onde pega o luar.
const RIM_RIGHT = 'M391 131C393 135 393 139 392 143C391 150 390 157 389 164C388 172 386.6 179 386.4 186C386.6 194 389.4 202 392 210'
// Veias de peixe sob a pele fina, no colo e na barriga; só fora da isca.
const VEINS = 'M351.6 131.6C350 135.4 349.6 138 350.2 140.4M372.4 131.6C374.2 135.4 375.4 137.6 375 140.4M355.6 172C354.4 176 354.6 180 356 183.4M371.6 186C372.8 189 372.6 192 371.4 194.4'
// Pintas: uma no colo, acima do seio de cá, e outra no flanco de lá.
const MOLES: Pt[] = [[351, 134.6], [384.6, 176.4]]
// Água empoçada na cova acima de cada clavícula (x, y, largura) e gotas paradas no tronco (x, y, tamanho).
const CLAVICLE_POOLS: [number, number, number][] = [[343.6, 129.8, 3.4], [380.4, 129.8, 3.2]]
const BEADS: [number, number, number][] = [[340, 127.4, 1], [384.6, 128.4, 0.9], [362, 133, 0.8], [362.8, 175.4, 0.8], [357.2, 186, 0.9], [379.2, 188.2, 0.8], [342.2, 186.6, 0.7]]
const TORSO_SPARKLES: [number, number, number][] = [[340, 127.4, 0.4], [384.6, 128.4, 2.1], [357.2, 186, 3.3], [379.2, 188.2, 4.4]]
// Pele arrepiada pelo frio da noite no peixe: pontos espalhados pelo colo e pela barriga, fora do esterno.
const GOOSEBUMPS: Pt[] = Array.from({ length: 44 }, (_, i): Pt => [336 + 52 * noise(i * 3.3 + 2), 126 + 70 * noise(i * 5.9 + 13)]).filter(([x]) => Math.abs(x - 362) > 3)
// Escamas miúdas e furta-cor que salpicam o quadril mesmo na moça, onde a pele vira peixe.
const HIP_FLECKS: Pt[] = Array.from({ length: 30 }, (_, i): Pt => [334 + 58 * noise(i * 2.7 + 40), 190 + 12 * noise(i * 4.3 + 41)])
// Escamas sobre a pele: grade em meia-lua, nas laterais e no baixo-ventre, a partir de SCALE_TOP.
const SKIN_SCALES = Array.from({ length: 11 }, (_, r) => Array.from({ length: 14 }, (_, c): Pt => [318 + c * 6 + (r % 2) * 3, 206 - r * 5.2])).flat()
// Emenda da cintura: a pele termina numa borda de escamas grandes em leque, que desce para a cauda.
const SEAM = 'M330 204Q333.5 197 337 204Q340.5 197 344 204Q347.5 197 351 204Q354.5 197 358 204Q361.5 197 365 204Q368.5 197 372 204Q375.5 197 379 204Q382.5 197 386 204Q389.5 197 393 204L395 214H329Z'
const SEAM_RIM = 'M330 204Q333.5 197 337 204Q340.5 197 344 204Q347.5 197 351 204Q354.5 197 358 204Q361.5 197 365 204Q368.5 197 372 204Q375.5 197 379 204Q382.5 197 386 204Q389.5 197 393 204'
// Guelras no pescoço do peixe: três fendas em arco no lado de cá, que abrem e fecham.
const GILLS = 'M353.4 102.6Q356 104.4 358.4 103.8M353 106.8Q355.6 108.6 358.2 108M353.2 111Q355.8 112.8 358.4 112.2'
const GILL_FLESH = 'M353.8 103.4Q356 104.8 358 104.4Q356 105.6 353.8 103.4ZM353.4 107.6Q355.6 109 357.8 108.6Q355.6 109.8 353.4 107.6ZM353.6 111.8Q355.8 113.2 358 112.8Q355.8 114 353.6 111.8Z'
// Nadadeiras de dentro do quadril (as pélvicas), uma de cada lado onde a cauda começa, caídas sobre a laje.
const PELVIC = [
  { d: 'M336 206C330 210 324 216 320 224C326 224 332 222 336 218C337 214 337 210 336 206Z', rays: 'M335 208L322 222M335.4 211L325.6 223M335.8 214L329.6 222.6', root: [336, 212] as Pt },
  { d: 'M388 206C394 210 400 216 404 224C398 224 392 222 388 218C387 214 387 210 388 206Z', rays: 'M389 208L402 222M388.6 211L398.4 223M388.2 214L394.4 222.6', root: [388, 212] as Pt },
]

// Os dois seios, simétricos ao esterno, com a mesma forma dos da Nure-onna: em gota, a encosta de cima saindo do peito
// abaixo da clavícula e a metade de baixo cheia e redonda. side é o lado de fora (−1 o de cá; 1 o de lá).
const BUST: [Pt, number][] = [[[345, 157], -1], [[379, 157], 1]]
/*
 * Forma do seio em movimento, além do giro e do deslocamento do grupo: lift ergue a encosta de fora (o braço puxando a
 * pele para a axila), lean a leva para fora, sag estica (+) ou encolhe (−) a metade de baixo, como o peso que desce e
 * sobe no quique, e spread alarga essa metade quando ela assenta. A raiz, no alto e junto ao esterno, não se mexe.
 */
type Form = { lift: number; lean: number; sag: number; spread: number }
const REST: Form = { lift: 0, lean: 0, sag: 0, spread: 0 }
const warp = (u: number, v: number, f: Form): Pt => {
  const below = Math.max(0, v) / 20
  const outer = Math.max(0, u) / 19
  const top = 0.4 + 0.6 * Math.min(1, Math.max(0, (4 - v) / 12))
  return [u * (1 + f.spread * below) + f.lean * outer * top, v * (1 + f.sag * below) - f.lift * outer * top]
}
const breastAt = ([x, y]: Pt, side: number, f = REST) => (u: number, v: number) => {
  const [a, b] = warp(u, v, f)
  return `${num(x + side * a)} ${num(y + b)}`
}
const breast = (c: Pt, side: number, f = REST) => {
  const p = breastAt(c, side, f)
  return `M${p(-9, -16)}C${p(2, -19)} ${p(11, -16)} ${p(15, -9)}C${p(19, -2)} ${p(19, 9)} ${p(13, 15)}C${p(7, 20)} ${p(-5, 20)} ${p(-11, 15)}C${p(-16, 10)} ${p(-17, 1)} ${p(-14, -6)}C${p(-12, -11)} ${p(-11, -14)} ${p(-9, -16)}Z`
}
const crease = (c: Pt, side: number, f = REST) => {
  const p = breastAt(c, side, f)
  return `M${p(18.6, 3)}C${p(18, 10)} ${p(15, 13)} ${p(13, 15)}C${p(7, 20)} ${p(-5, 20)} ${p(-11, 15)}`
}
// Vale entre os seios, por dentro de cada um, onde a pele se dobra para o esterno.
const valley = (c: Pt, side: number, f = REST) => {
  const p = breastAt(c, side, f)
  return `M${p(-15, -3)}C${p(-16.6, 6)} ${p(-14.4, 12.6)} ${p(-9, 16.6)}`
}
// Lado de fora do seio, onde ele encontra o braço e o flanco: a curva que a luz contorna e a sombra que o braço faz.
const flank = (c: Pt, side: number, f = REST) => {
  const p = breastAt(c, side, f)
  return `M${p(14, -11)}C${p(18.4, -5)} ${p(19.4, 3)} ${p(17.4, 9)}`
}
// Linha do peito ao seio: a pele que desce do peitoral e vira a encosta de cima, mais marcada com o braço erguido.
const slope = (c: Pt, side: number, f = REST) => {
  const p = breastAt(c, side, f)
  return `M${p(-6, -15.6)}C${p(1, -17.4)} ${p(8, -15.4)} ${p(12.4, -11)}`
}
// Glândulas de Montgomery em volta da aréola (graus) e as pregas finas que irradiam do mamilo.
const GLANDS = [14, 58, 104, 152, 198, 242, 288, 330]
const PLEATS = Array.from({ length: 14 }, (_, i) => i * 25.7 + 6)
const rad = (deg: number) => (deg * Math.PI) / 180
const pleats = (c: Pt) =>
  PLEATS.map((a) => {
    const r = 3.2 + 1.6 * noise(a + 1)
    return `M${pt(add(c, polar(3, a)))}L${pt(add(c, polar(r + 1.4, a)))}`
  }).join('')
const BREAST_BEADS: [number, number, number][] = [[-6, -11, 0.9], [14, 4, 0.8], [7, 15, 0.9], [-12, 6, 0.6]]

// Colar de pérolas que ela traz do fundo do mar: um fio pelo colo, caindo em curva entre as clavículas, com a pérola
// em gota no meio. Arrebenta a 50% e as pérolas rolam pela laje.
const STRAND: Pt[] = [[342, 118.6], [362, 147], [381, 118.6]]
const PEARLS = Array.from({ length: 19 }, (_, i) => {
  const t = 0.06 + (i / 18) * 0.88
  const [a, b, c] = STRAND
  const p: Pt = [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]]
  return { at: p, r: 1.05 + 0.35 * Math.sin(Math.PI * t) }
})
const PENDANT: Pt = [362, 137.4]
// Para onde rola cada pérola do fio arrebentado, sobre a laje (deslocamento a partir do lugar no colar).
const SCATTER = PEARLS.map(({ at: [, y] }, i): Pt => [(noise(i + 70) - 0.5) * 120, 214 + noise(i + 71) * 22 - y])

// Cauda de peixe: tubo pela espinha (Catmull-Rom), com o ventre claro de um lado, as escamas em fileiras
// desencontradas com a borda solta para a ponta, a linha lateral pontilhada, as pintas luminosas, a nadadeira do dorso
// e a da cauda, em dois lobos com os raios.
const STEPS = 8
type TailArt = {
  body: string
  belly: string
  scales: string
  rims: string
  line: string
  pores: string
  ridge: string
  sides: string
  dorsal: string
  dorsalRays: string
  fin: string
  finRays: string
  finEdge: string
  tears: string
  lumens: Pt[]
  glints: Pt[]
  platesA: string
  platesB: string
  finVeins: string
  myomeres: string
  folds: string
  gaps: string
  finBones: string
  dorsalBones: string
  scutes: string
  anal: string
  analRays: string
  tips: Pt[]
}
type TailLook = { side: number; fin: number; spread: number; spikes: boolean; dorsal: number }
function tail(spine: Pt[], halves: number[], look: TailLook): TailArt {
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
  const last = pts.length - 1
  const dirAt = (k: number) => angleOf(pts[Math.max(0, k - 1)], pts[Math.min(last, k + 1)])
  const off = (k: number, s: number): Pt => add(pts[k], polar(hs[k] * s, dirAt(k) + 90))
  const ks = pts.map((_, k) => k)
  const back = [...ks].reverse()
  const line = (s: number, order: number[], join = 'M') => order.map((k, n) => `${n ? 'L' : join}${pt(off(k, s))}`).join('')
  const { side } = look
  // Quanto a espinha vira em k (graus em quatro passos); o sinal diz o lado de dentro da curva (+1 o de dirAt + 90).
  const bendAt = (k: number) => ((dirAt(Math.min(last, k + 2)) - dirAt(Math.max(0, k - 2)) + 540) % 360) - 180
  // Ao longo do corpo, de dois em dois passos, sem a raiz nem o pedúnculo (onde a curva já é a da nadadeira).
  const bends = ks.filter((k) => k % 2 === 1 && k > 2 && k < last - 3)
  // Escama: arco com a borda solta virada para a ponta da cauda, do tamanho da fileira.
  const scale = (k: number, s: number, grow: number) => {
    const c = off(k, s)
    const d = dirAt(k)
    const r = Math.max(1.2, hs[k] * 0.17) * grow
    return `M${pt(add(c, polar(r, d - 90)))}Q${pt(add(c, polar(r * 1.5, d)))} ${pt(add(c, polar(r, d + 90)))}`
  }
  // Placa de cada escama: a meia-lua cheia por baixo do arco, para as fileiras alternarem o tom.
  const plate = (k: number, s: number) => {
    const c = off(k, s)
    const d = dirAt(k)
    const r = Math.max(1.2, hs[k] * 0.17)
    return `M${pt(add(c, polar(r, d - 90)))}Q${pt(add(c, polar(r * 1.5, d)))} ${pt(add(c, polar(r, d + 90)))}Q${pt(add(c, polar(r * 0.5, d)))} ${pt(add(c, polar(r, d - 90)))}Z`
  }
  const rows = [-0.82, -0.58, -0.34, -0.1, 0.14]
  const grid = ks.slice(1, -2).flatMap((k) => rows.filter((_, r) => (k + r) % 2 === 0).map((s) => [k, -side * s] as [number, number]))
  // Nadadeira do dorso: do primeiro quarto até pouco depois do meio, alta no meio; espinhosa quando ela se revela.
  const [k0, k1] = [Math.round(last * 0.3), Math.round(last * 0.64)]
  const dorsalBase = ks.slice(k0, k1 + 1)
  const dorsalTip = (k: number) => {
    const f = (k - k0) / (k1 - k0)
    const h = look.dorsal * Math.sin(Math.PI * f) * (look.spikes && k % 2 ? 0.45 : 1)
    return add(off(k, -side), polar(h, dirAt(k) - side * 90 + side * (look.spikes ? 28 : 18)))
  }
  const [a0, a1] = [Math.round(last * 0.58), Math.round(last * 0.74)]
  const analBase = ks.slice(a0, a1 + 1)
  const analTip = (k: number) => add(off(k, side), polar(look.dorsal * 0.5 * Math.sin((Math.PI * (k - a0)) / (a1 - a0)), dirAt(k) + side * 90 - side * 30))
  // Nadadeira da cauda: dois lobos abertos spread graus para cada lado do rumo da ponta, com o entalhe no meio.
  const e = pts[last]
  const d = dirAt(last)
  const h = hs[last]
  const L = look.fin
  const sp = look.spread
  const lobe = (sgn: number) => add(e, polar(L, d + sgn * sp))
  const fin =
    `M${pt(add(e, polar(h, d - 90)))}Q${pt(add(e, polar(L * 0.62, d - sp - 14)))} ${pt(lobe(-1))}` +
    `Q${pt(add(e, polar(L * 0.72, d - sp * 0.35)))} ${pt(add(e, polar(L * 0.44, d)))}` +
    `Q${pt(add(e, polar(L * 0.72, d + sp * 0.35)))} ${pt(lobe(1))}` +
    `Q${pt(add(e, polar(L * 0.62, d + sp + 14)))} ${pt(add(e, polar(h, d + 90)))}Z`
  const finEdge = `M${pt(lobe(-1))}Q${pt(add(e, polar(L * 0.72, d - sp * 0.35)))} ${pt(add(e, polar(L * 0.44, d)))}Q${pt(add(e, polar(L * 0.72, d + sp * 0.35)))} ${pt(lobe(1))}`
  const finRays = Array.from({ length: 11 }, (_, j) => {
    const a = d - sp + (j * 2 * sp) / 10
    const r = L * (0.47 + 0.5 * Math.abs(j - 5) / 5)
    return `M${pt(add(e, polar(h * 0.5, a)))}Q${pt(add(e, polar(r * 0.55, a + (j - 5) * 1.2)))} ${pt(add(e, polar(r * 0.94, a)))}`
  }).join('')
  return {
    body: `${line(1, ks)}${line(-1, back, 'L')}Z`,
    belly: `${line(side * 0.32, ks)}${line(side * 0.97, back, 'L')}Z`,
    scales: grid.map(([k, s]) => scale(k, s, 1)).join(''),
    rims: grid.filter(([k]) => k % 3 !== 1).map(([k, s]) => scale(k, s, 0.62)).join(''),
    line: line(-side * 0.22, ks.slice(1, -1)),
    pores: ks.filter((k) => k % 2 === 0 && k > 1 && k < last - 1).map((k) => `M${pt(off(k, -side * 0.22))}h0.01`).join(''),
    ridge: line(-side * 0.7, ks),
    sides: `${line(1, ks)}${line(-1, ks)}`,
    dorsal: `M${pt(off(k0, -side))}${dorsalBase.map((k) => `L${pt(dorsalTip(k))}`).join('')}L${pt(off(k1, -side))}${[...dorsalBase].reverse().map((k) => `L${pt(off(k, -side * 0.86))}`).join('')}Z`,
    dorsalRays: dorsalBase.slice(1, -1).map((k) => `M${pt(off(k, -side * 0.9))}L${pt(dorsalTip(k))}`).join(''),
    fin,
    finRays,
    finEdge,
    // Rasgos da nadadeira (a partir de 50%): cortes da borda para dentro, entre os raios.
    tears: [1.5, 3.5, 7.5].map((j) => {
      const a = d - sp + (j * 2 * sp) / 10
      const r = L * (0.47 + 0.5 * Math.abs(j - 5) / 5)
      return `M${pt(add(e, polar(r * 0.98, a)))}L${pt(add(e, polar(r * 0.62, a + 3)))}`
    }).join(''),
    lumens: ks.filter((k) => k % 4 === 2 && k < last - 3).map((k) => off(k, -side * 0.4)),
    glints: ks.filter((k) => k % 4 === 1 && k > 2 && k < last - 2).map((k) => off(k, -side * 0.62)),
    platesA: grid.filter(([k]) => k % 2 === 0).map(([k, s]) => plate(k, s)).join(''),
    platesB: grid.filter(([k]) => k % 2 === 1).map(([k, s]) => plate(k, s)).join(''),
    // Raios finos entre os grossos, só na metade de fora da nadadeira, onde a membrana é mais fina.
    finVeins: Array.from({ length: 10 }, (_, j) => {
      const a = d - sp + ((j + 0.5) * 2 * sp) / 10
      const r = L * (0.47 + 0.5 * Math.abs(j + 0.5 - 5) / 5)
      return `M${pt(add(e, polar(r * 0.6, a)))}L${pt(add(e, polar(r * 0.9, a)))}`
    }).join(''),
    // Miômeros: os feixes de músculo em W sob a pele, com as pontas para a cabeça, um a cada três passos.
    myomeres: ks.filter((k) => k % 3 === 2 && k > 2 && k < last - 3).map((k) => `M${pt(off(k, -0.86))}L${pt(off(k - 1, -0.42))}L${pt(off(k, 0))}L${pt(off(k - 1, 0.42))}L${pt(off(k, 0.86))}`).join(''),
    // Do lado de dentro da curva a pele junta em dobras, mais fundas quanto mais a cauda verga; do lado de fora as
    // escamas se afastam e mostram a pele clara entre elas. A estrutura é a mesma em todo quadro (só o lado e o tamanho
    // mudam), para o SMIL interpolar.
    folds: bends.map((k) => {
      const b = bendAt(k)
      const s = b > 0 ? 1 : -1
      const depth = Math.min(0.32, Math.abs(b) / 70)
      return `M${pt(off(k, s))}Q${pt(add(off(k, s * (1 - depth / 2)), polar(1.2, dirAt(k))))} ${pt(off(k, s * (1 - depth)))}`
    }).join(''),
    gaps: bends.map((k) => {
      const b = bendAt(k)
      const s = b > 0 ? -1 : 1
      const open = Math.min(1, Math.abs(b) / 40)
      return `M${pt(off(k, s * 0.92))}L${pt(add(off(k, s * 0.92), polar(open * 2.6, dirAt(k))))}`
    }).join(''),
    // Juntas dos raios da nadadeira do dorso, como as da cauda, a meia altura e perto da ponta de cada raio.
    dorsalBones: dorsalBase.slice(1, -1).flatMap((k) => [0.4, 0.75].map((f) => {
      const c = mix(off(k, -side * 0.9), dorsalTip(k), f)
      const a = angleOf(off(k, -side * 0.9), dorsalTip(k))
      return `M${pt(add(c, polar(0.6, a - 90)))}L${pt(add(c, polar(0.6, a + 90)))}`
    })).join(''),
    // Escudos do ventre: as placas largas de través na faixa clara de baixo, de dois em dois passos.
    scutes: ks.filter((k) => k % 2 === 0 && k > 1 && k < last - 2).map((k) => `M${pt(off(k, side * 0.4))}Q${pt(add(off(k, side * 0.68), polar(1.4, dirAt(k))))} ${pt(off(k, side * 0.94))}`).join(''),
    // Nadadeira anal: pequena, do lado do ventre, entre 58% e 74% do comprimento, com os raios inclinados para a ponta.
    anal: `M${pt(off(a0, side))}${analBase.map((k) => `L${pt(analTip(k))}`).join('')}L${pt(off(a1, side))}Z`,
    analRays: analBase.slice(1, -1).map((k) => `M${pt(off(k, side * 0.95))}L${pt(analTip(k))}`).join(''),
    // Pontas dos dois lobos da nadadeira, de onde a água pinga com a cauda erguida.
    tips: [lobe(-1), lobe(1)],
    // Segmentos dos raios da nadadeira (as juntas dos lepidotríquios), em tracinhos de través ao longo de cada raio.
    finBones: Array.from({ length: 11 }, (_, j) => {
      const a = d - sp + (j * 2 * sp) / 10
      const r = L * (0.47 + 0.5 * Math.abs(j - 5) / 5)
      return [0.4, 0.55, 0.7, 0.84].map((f) => {
        const c = add(e, polar(r * f, a))
        return `M${pt(add(c, polar(0.7, a - 90)))}L${pt(add(c, polar(0.7, a + 90)))}`
      }).join('')
    }).join(''),
  }
}

// Espinhas da cauda (a primeira é a raiz, sob o quadril). Na isca ela está sentada na laje: a cauda corre pelo alto da
// pedra para a esquerda e desce pela borda até a água, com a nadadeira batendo meio fora dela. Revelada, a cauda
// passa pelo alto da laje para a direita e se ergue em arco, com a nadadeira no alto. Derrotada, escorrega mole pela
// borda da direita para dentro do mar.
const ROOT: Pt = [362, 200]
// Meia largura da cauda: afina como as coxas e as pernas que ela substitui, sem virar fio antes da nadadeira.
const LURE_HALF = [29, 27, 23.5, 19, 15, 11.5, 8.5, 6.5]
const FIGHT_HALF = [29, 27.5, 24.5, 20.5, 16, 12, 9, 7]
const lureSpine = (i: number): Pt[] => [
  ROOT, [346, 218], [314, 224], [280, 228],
  [252 + 0.6 * wave(i, 1, 0), 240 + 0.8 * wave(i, 1, 0.05)],
  [232 + wave(i, 1, 0.05), 258 + 1.4 * wave(i, 1, 0.15)],
  [212 + 1.5 * wave(i, 1, 0.1), 272 + 2 * wave(i, 1, 0.3)],
  [194 + 3 * wave(i, 1, 0.25), 268 + 6 * wave(i, 1, 0.45)],
]
const fightSpine = (i: number, amp: number): Pt[] => [
  ROOT, [372, 222], [402, 230], [440, 228], [476, 216],
  [502 + 3 * amp * wave(i, 1, 0.1), 196 + 2 * amp * wave(i, 1, 0.35)],
  [516 + 7 * amp * wave(i, 1, 0.25), 170 + 3 * amp * wave(i, 2, 0.1)],
  [520 + 13 * amp * wave(i, 1, 0.4), 144 + 5 * amp * wave(i, 1, 0.7)],
]
const DEAD_SPINE: Pt[] = [ROOT, [376, 220], [408, 226], [442, 228], [468, 234], [486, 250], [498, 266], [506, 282]]
// A nadadeira abre pelo menos a largura do quadril (59), como nas sereias: com 26 de comprimento ela sumia ao lado do tronco.
const LURE_LOOK: TailLook = { side: -1, fin: 44, spread: 42, spikes: false, dorsal: 9 }
const fightLook = (s: number): TailLook => ({ side: 1, fin: 54 - s * 2, spread: 44 - s * 3, spikes: true, dorsal: 17 - s * 2 })
// A nadadeira da cauda abre e fecha no ritmo da batida, e a do dorso tremula duas vezes por ciclo; parada, fica como é.
const beating = (look: TailLook, i: number, amp: number): TailLook => ({ ...look, spread: look.spread * (1 + 0.12 * amp * wave(i, 1, 0.55)), dorsal: look.dorsal * (1 + 0.15 * amp * wave(i, 2, 0.2)) })
// Derrota: a cauda vai do arco em pé até a borda da laje no tempo do tombo do tronco (ningyo-slump, 1,2 s).
const FALL_FRAMES = 18
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const falling = (look: TailLook) => Array.from({ length: FALL_FRAMES + 1 }, (_, i) => {
  const t = Math.max(0, (i / FALL_FRAMES - 0.15) / 0.85) ** 1.6
  return tail(fightSpine(0, 0).map((p, k) => mix(p, DEAD_SPINE[k], t)), FIGHT_HALF, { ...look, spread: look.spread * (1 - 0.5 * t), dorsal: look.dorsal * (1 - 0.6 * t) })
})
// Feridas da cauda, um conjunto a mais por faixa (≤75%, ≤50%, ≤25%): o rasgo das garras, as escamas arrancadas e a
// mordida. Sangram, escorrem pela laje e tingem a água.
const WOUNDS = [
  { d: 'M404 222L414 236M410 220L420 234M416 220L425 232', ends: [[414, 236], [425, 232]] as Pt[] },
  { d: 'M446 222C452 226 460 226 466 220M450 226L446 236M462 224L466 234', ends: [[446, 236], [466, 234]] as Pt[] },
  { d: 'M488 206L496 212L492 218M498 200L504 208', ends: [[492, 218]] as Pt[] },
]
// Lugares sem escamas, que o golpe arrancou, a partir de 50%: manchas de carne viva com a borda das escamas soltas.
const RAW: [Pt, number][] = [[[428, 230], 4], [[470, 214], 3.2], [[454, 232], 2.6]]

// Laje de rocha que a maré deixa de fora, larga e de alto quase plano (ela tomba sobre ele na derrota), com a face
// da frente escura e a base batida pelas ondas.
const ROCK = 'M222 274C226 258 234 246 246 236C258 226 274 216 296 213C326 209 362 208 398 209C424 210 446 214 460 224C472 232 480 248 486 272C462 280 420 282 360 282C300 282 250 280 222 274Z'
const ROCK_TOP = 'M246 236C258 226 274 216 296 213C326 209 362 208 398 209C424 210 446 214 460 224C440 228 410 226 380 227C340 228 300 230 272 236C262 238 254 240 246 236Z'
const ROCK_EDGE = 'M246 236C254 240 262 238 272 236C300 230 340 228 380 227C410 226 440 228 460 224'
// Estratos da pedra na face da frente, descendo inclinados, e as fendas.
const STRATA = 'M236 252C270 246 320 244 370 244C412 244 448 246 474 250M230 262C270 258 320 256 372 256C416 256 452 258 480 262M228 270C268 268 320 268 370 268C414 268 452 268 484 270'
const CRACKS = 'M292 238L296 250L292 258L296 268M342 232L340 244L344 252M410 230L414 242L410 250L414 262M448 236L452 246L450 256'
// Faixa escura e lisa até onde a maré alta chega, com a linha de sal em cima.
const TIDE_BAND = 'M226 264C270 258 330 256 370 256C420 256 460 258 484 262L486 272C462 280 420 282 360 282C300 282 250 280 222 274Z'
const SALT = 'M226 264C270 258 330 256 370 256C420 256 460 258 484 262'
// Cracas, lapas e mexilhões na face da pedra (x, y, raio), e as anêmonas fechadas nas fendas.
const BARNACLES: [number, number, number][] = [[258, 262, 2.6], [266, 266, 2], [274, 261, 1.8], [438, 262, 2.4], [446, 266, 1.8], [430, 267, 2], [316, 266, 1.6], [398, 268, 1.8]]
const LIMPETS: [number, number, number][] = [[300, 252, 3], [384, 250, 3.4], [458, 252, 2.6], [330, 262, 2.4]]
const MUSSELS: Pt[] = [[244, 268], [250, 271], [470, 268], [476, 271], [464, 272]]
const ANEMONES: Pt[] = [[296, 268], [414, 266], [352, 270]]
// Estrela-do-mar grudada na face da pedra e as algas largadas pela maré no alto dela.
const STARFISH: Pt = [466, 246]
const star = ([x, y]: Pt, r: number) => Array.from({ length: 10 }, (_, k) => {
  const p = add([x, y], polar(k % 2 ? r * 0.42 : r, k * 36 - 90 + 12))
  return `${k ? 'L' : 'M'}${pt(p)}`
}).join('') + 'Z'
const WRACK = 'M262 232c6 -3 12 2 18 -1c5 -2 9 1 14 0M424 222c5 -2 10 2 16 0c6 -3 10 1 16 -1'
const WRACK_LEAVES = 'M272 231q2 -5 7 -6M286 231q-1 5 4 7M434 221q2 -5 7 -5M448 222q-1 5 3 7'
// Poças rasas no alto da laje, que refletem o luar.
const PUDDLES: [number, number, number, number][] = [[300, 222, 12, 2.2], [418, 218, 9, 1.8], [270, 232, 6, 1.4]]
// Linha d'água em volta da base da laje e a espuma que vai e vem.
const WATERLINE = 268
const FOAM = 'M214 274C226 270 236 276 250 274C266 272 278 278 296 277C316 276 330 281 350 280C372 279 390 282 410 280C430 278 446 282 464 278C476 276 486 280 496 276'
const FOAM_LACE = Array.from({ length: 26 }, (_, k) => `M${num(214 + k * 11 + noise(k + 90) * 6)} ${num(278 + noise(k + 91) * 5)}q3 -2 6 0`).join('')

// Braço de cá revelado, estendido para o aluno (a mão de ossos, fishHand); o de lá desce com a mão apoiada na laje (os
// dois medidos no corpo dela: caído, o cotovelo chega à cintura e o pulso à altura do quadril). Na isca o de cá penteia a mecha puxada por cima do ombro.
const SHOULDER: Pt = [332, 136]
const NEAR_ELBOW: Pt = [289, 152.4]
const NEAR_WRIST: Pt = [250.6, 150]
const FAR_SHOULDER: Pt = [389, 137]
const FAR_ELBOW: Pt = [423, 168]
const FAR_WRIST: Pt = [416, 206]
const FAR_ARM = capsule(FAR_SHOULDER, FAR_ELBOW, 6.6, 5.2) + capsule(FAR_ELBOW, FAR_WRIST, 5.2, 4.6)
// Pente: a mão desce pela mecha devagar (70% do ciclo de 6 s) e volta depressa ao alto. O punho corre numa curva do
// queixo até o quadril, e o cotovelo, pela cinemática do braço, desce junto ao flanco sem nunca virar para dentro.
const COMB_FRAMES = 24
const COMB_PATH: Pt[] = [[316, 94], [288, 116], [284, 170]]
const ease = (u: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2
const stroke = (u: number) => (u < 0.7 ? ease(u / 0.7) : 1 - ease((u - 0.7) / 0.3))
const strokeAt = (i: number) => stroke(i / COMB_FRAMES)
const quad = ([a, b, c]: Pt[], t: number): Pt => [0, 1].map((n) => (1 - t) ** 2 * a[n] + 2 * (1 - t) * t * b[n] + t * t * c[n]) as Pt
const COMB_ALL = Array.from({ length: COMB_FRAMES + 1 }, (_, i) => {
  const t = strokeAt(i)
  const wrist = quad(COMB_PATH, t)
  const elbow = ik(SHOULDER, wrist, dist(SHOULDER, NEAR_ELBOW), dist(NEAR_ELBOW, NEAR_WRIST), -1)
  // Rumo do antebraço desenrolado abaixo de zero, para o giro interpolado não dar a volta pelo outro lado em ±180°.
  const a = angleOf(elbow, wrist)
  return { t, wrist, elbow, arm: capsule(SHOULDER, elbow, 7, 5.4) + capsule(elbow, wrist, 5.4, 4.6), turn: a > 0 ? a - 360 : a }
})

// Luz e sombra dos braços: cada osso ganha uma curva rente à borda de cima (o luar e as lanternas vêm do alto) e outra
// rente à de baixo, abaulando no meio como o músculo; o cotovelo ganha a dobra do lado de dentro.
const litSide = (a: Pt, b: Pt) => {
  const n = angleOf(a, b) - 90
  return Math.sin(rad(n)) < 0 ? n : n + 180
}
const limbEdge = (a: Pt, b: Pt, r1: number, r2: number, lit: boolean) => {
  const n = litSide(a, b) + (lit ? 0 : 180)
  const along = (t: number, k: number) => add(mix(a, b, t), polar((r1 + (r2 - r1) * t) * k, n))
  return `M${pt(along(0.16, 0.6))}Q${pt(along(0.45, 1))} ${pt(along(0.84, 0.6))}`
}
const elbowFold = (a: Pt, e: Pt, b: Pt) => {
  const inner = angleOf([0, 0], add(polar(1, angleOf(e, a)), polar(1, angleOf(e, b))))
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
const ARM_KEYS: (keyof ArmLight)[] = ['upperLit', 'upperShade', 'foreLit', 'foreShade', 'fold']
const FAR_LIGHT = [armLight(FAR_SHOULDER, FAR_ELBOW, FAR_WRIST, [6.6, 5.2, 4.6])]
const COMB_LIGHT = COMB_ALL.map(({ elbow, wrist }) => armLight(SHOULDER, elbow, wrist, [7, 5.4, 4.6]))
// Escamas que sobem pela borda de baixo do antebraço a partir de 50%, em duas fileiras de arcos virados para o punho.
const armScales = (a: Pt, b: Pt, r1: number, r2: number) => {
  const dir = angleOf(a, b)
  const n = litSide(a, b) + 180
  return [0.3, 0.44, 0.58, 0.72, 0.86, 0.37, 0.51, 0.65, 0.79]
    .map((t, i) => {
      const c = add(mix(a, b, t), polar((r1 + (r2 - r1) * t) * (i < 5 ? 0.6 : 0.2), n))
      return `M${pt(add(c, polar(1.2, dir + 90)))}Q${pt(add(c, polar(1.8, dir)))} ${pt(add(c, polar(1.2, dir - 90)))}`
    })
    .join('')
}
// Nadadeira do antebraço do peixe: uma membrana de espinhos pela borda de cima, do cotovelo ao punho, com os raios.
const forearmFin = (e: Pt, w: Pt, r: number, h: number) => {
  const dir = angleOf(e, w)
  const n = litSide(e, w)
  const base = (t: number) => add(mix(e, w, t), polar(r * 0.8, n))
  const tip = (t: number, k: number) => add(base(t), polar(h * (k % 2 ? 0.5 : 1) * Math.sin(Math.PI * (0.15 + t * 0.8)), n - 35 * Math.sign(Math.cos(rad(dir)))))
  const ts = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
  return {
    d: `M${pt(base(0.05))}${ts.map((t, k) => `L${pt(tip(t, k))}`).join('')}L${pt(base(0.95))}Z`,
    rays: ts.filter((_, k) => k % 2 === 0).map((t) => `M${pt(base(t))}L${pt(tip(t, 0))}`).join(''),
  }
}
const FAR_FIN = forearmFin(FAR_ELBOW, FAR_WRIST, 4.8, 7)
const FAR_SCALES = armScales(FAR_ELBOW, FAR_WRIST, 5.2, 4.6)
// Veias frias na face de baixo do antebraço do peixe.
const forearmVein = (e: Pt, w: Pt) => {
  const n = litSide(e, w) + 180
  const q = (t: number, k: number) => pt(add(mix(e, w, t), polar(k, n)))
  return `M${q(0.15, 1.2)}C${q(0.35, 2.2)} ${q(0.55, 0.6)} ${q(0.85, 1.6)}M${q(0.45, 1.3)}Q${q(0.6, 2.6)} ${q(0.75, 3)}`
}
const FAR_VEIN = forearmVein(FAR_ELBOW, FAR_WRIST)
// Gotas paradas nos braços: em cada osso, a fração do comprimento e o lado (1 na borda de cima, −1 na de baixo).
const ARM_BEADS: [boolean, number, number][] = [[true, 0.35, 0.5], [true, 0.7, -0.3], [false, 0.3, 0.45], [false, 0.62, -0.2], [false, 0.85, 0.4]]
const armBeads = (s: Pt, e: Pt, w: Pt, [r1, r2, r3]: number[]) =>
  ARM_BEADS.map(([upper, t, k]) => {
    const [a, b, ra, rb] = upper ? [s, e, r1, r2] : [e, w, r2, r3]
    return add(mix(a, b, t), polar((ra + (rb - ra) * t) * k, litSide(a, b)))
  })
const FAR_BEADS = [armBeads(FAR_SHOULDER, FAR_ELBOW, FAR_WRIST, [6.6, 5.2, 4.6])]
const COMB_BEADS = COMB_ALL.map(({ elbow, wrist }) => armBeads(SHOULDER, elbow, wrist, [7, 5.4, 4.6]))

// Mão que segura o pente, no espaço do punho (0, 0) com o antebraço em +x: a palma vista de lado, os quatro dedos
// dobrados em volta da costa do pente e o polegar por cima, apertando.
const GRIP_PALM = 'M-1 -4.4C2.4 -5 6 -5.2 9 -4.6C11 -4.2 12.4 -3 12.8 -1.4L13 2.2C12.6 3.6 11.4 4.6 9.6 4.8C6 5.2 2.4 5 -1 4.4Z'
const GRIP_FINGERS = 'M12.6 -3.6C14.6 -3.8 15.8 -2.8 15.6 -1.6C15.4 -0.8 14.4 -0.6 13.4 -0.8M12.8 -0.8C15 -1 16.2 0 16 1.2C15.8 2 14.8 2.2 13.8 2M12.6 2C14.6 2 15.6 3 15.4 4C15.2 4.8 14.2 4.9 13.2 4.6M11.6 4.4C13 4.8 13.6 5.6 13.2 6.4C12.8 7 12 7 11.2 6.6'
const GRIP_THUMB = 'M4 -4.6C6.6 -6.6 9.6 -7.4 12.4 -7C13.6 -6.8 13.8 -5.6 12.8 -5C11 -4.4 9 -4.2 7.4 -3.8'
const GRIP_KNUCKLES = 'M10.6 -4Q11.4 -3.2 10.9 -2.4M11 -0.8Q11.8 0 11.2 0.8M11 2.2Q11.6 3 11.1 3.8'
const GRIP_NAILS: [number, number][] = [[15.2, -2.2], [15.6, 0.6], [15, 3.4], [12.8, 6]]
// Aperto da mão ao descer pela mecha: os dedos se fecham sobre a costa do pente e o polegar desce sobre ela; na
// volta ao alto a mão solta. Os caminhos apertados saem dos soltos, ponto a ponto.
const squeeze = (d: string, f: (x: number, y: number) => Pt) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => pt(f(+x, +y)))
const GRIP_TIGHT = squeeze(GRIP_FINGERS, (x, y) => [x > 12 ? x - 0.2 * (x - 12) : x, y * 0.93])
const THUMB_TIGHT = squeeze(GRIP_THUMB, (x, y) => [x, x > 6 ? y + 0.7 : y])
const KNUCKLES_TIGHT = squeeze(GRIP_KNUCKLES, (x, y) => [x + 0.3, y * 0.95])
const grip = (u: number) => (u < 0.7 ? Math.sin((Math.PI * u) / 0.7) : 0)
const gripFlow = (loose: string, tight: string) => flow(BOUNCE.map((u) => blend(loose, tight, grip(u))), '6s')
// Pente de laca vermelha (kushi) em meia-lua, com a costa larga, o embutido de madrepérola em ondas (seigaiha) e os
// dentes que entram no cabelo.
const COMB_BODY = 'M12 -9C16.6 -9.6 20 -6 20.4 -1.2C20.6 3.6 17.6 8.4 12.4 9.2L13.6 5.4C16 4.6 17.4 2.4 17.2 -0.6C17 -3.4 15.4 -5.6 13 -5.8Z'
const COMB_TEETH = Array.from({ length: 9 }, (_, k) => {
  const a = -60 + k * 15
  const [o, i] = [add([12.6, 0], polar(7.4, a)), add([12.6, 0], polar(11.6, a))]
  return `M${pt(o)}L${pt(i)}`
}).join('')
const COMB_INLAY = 'M14.6 -7.4q1.2 -0.8 2.4 0.2M16.8 -5.4q1.2 -0.6 2 0.6M18 -2.8q1 -0.4 1.6 0.8M18.2 0.2q0.8 0 1.2 1.2M17.4 3.2q0.6 0.4 0.6 1.6'
const COMB_GOLD = 'M13.4 -8.2C17.4 -8.2 19.4 -4.6 19.6 -1C19.8 2.8 17.6 6.6 13.4 8.2'

// Cabelo de trás: desce colado pelas costas, encharcado, e se espalha na laje atrás dela; a ponta escorre pela borda.
const hairSpine = (i: number, amp: number): Pt[] => [
  [370, 66],
  [394 + 3 * amp * wave(i, 1, 0.1), 124],
  [406 + 5 * amp * wave(i, 1, 0.35), 192],
  [446 + 9 * amp * wave(i, 1, 0.6), 226 + 3 * amp * wave(i, 1, 0.85)],
]
const wetLock = (spine: Pt[]) => lock(spine, 20, 30, 8, 13)
// Derrotada, o tronco tomba de bruços (−78°, no CSS): o cabelo desce pelas costas no desenho em pé e, girado, fica
// deitado sobre elas, em vez de apontar para o céu.
const DEAD_HAIR: Pt[] = [[370, 66], [398, 118], [408, 178], [414, 232]]
// Mechas do lado: a de cá cai pelo ombro, a de lá pelo flanco; ficam dentro de HEAD, com a inclinação da cabeça.
const sideSpine = (i: number, amp: number, root: Pt, end: Pt, seed: number): Pt[] => [
  root,
  [root[0] + (end[0] - root[0]) * 0.1, root[1] + 30],
  [end[0] + 2 * amp * wave(i, 1, seed * 0.1), end[1] - 30],
  [end[0] + 3 * amp * wave(i, 1, seed * 0.1 + 0.3), end[1]],
]
const sideLock = (i: number, amp: number, root: Pt, end: Pt, seed: number) => lock(sideSpine(i, amp, root, end, seed), 4, 6.5, 4, seed)
const NEAR_ROOT: Pt = [342, 64]
const FAR_ROOT: Pt = [378, 76]
// Na isca a mecha de cá é a que ela penteia, puxada por cima do ombro para fora (no espaço de HEAD, os pontos do
// caminho do punho levados de volta pela escala dela): o pente desliza por ela e a ponta balança com a passada.
const toHead = ([x, y]: Pt): Pt => [350 + (x - HEAD_X) / 1.14, 104 + (y - 109) / 1.14]
const COMBED = COMB_ALL.map(({ t }) => lock([NEAR_ROOT, toHead([312, 92]), toHead([284 + 2 * t, 142]), toHead([280 + 4 * t, 194 - 3 * t])], 4, 7.5, 5, 3))
/*
 * Censurada, ela usa biquíni (Bikini) e uma mecha desce do ombro de cá por cima dele. A raiz e o primeiro ponto vão com
 * a cabeça (para o espaço de HEAD); o meio e a ponta caem pelo peso, levados para dentro de HEAD desfazendo a inclinação
 * dela, senão a mecha varreria o peito quando a cabeça pende.
 */
const bodyToHead = (p: Pt, tilt: number) => toHead(turn(HEAD_PIVOT, p, -tilt))
const curtain = (i: number, amp: number, tilt: number) =>
  lock([toHead([342, 86]), toHead([337, 114]), bodyToHead([331 + 1.2 * amp * wave(i, 1, 2.1), 150], tilt), bodyToHead([336 + 2 * amp * wave(i, 1, 2.4), 186], tilt)], 3, 10, 4, 21)
// Mechas molhadas grudadas na testa; de 25% para baixo o cabelo cai sobre o rosto.
const FRINGE = 'M350 54C346 60 344 66 344.6 72C346 66 348 60 352.4 55ZM358 53C356 60 356 66 358.4 71C359 64 360 59 361 54ZM366 55C369 60 370 66 369 71C368 65 366.4 60 363.6 56Z'
const PLASTERED = 'M353 56C349 70 348 84 351.4 98C350.6 84 352 70 355.6 57ZM362 57C364.4 72 362 86 363 101C365 86 367 72 364.6 57Z'
const HAIR_GLOSS = 'M341 62Q351 53.4 366 54.6Q374 56 378 62'
const HAIR_STRANDS = 'M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78M352 52Q346 60 342.4 70'
// Mechas grudadas no ombro e no braço de cá do peixe.
const STUCK = 'M335 120C331 127 328 135 326 145M339 119C336 125 334 131 333 139M332 132C325 136 316 140 308 144'

// Chifres dourados do ningyo da baía de Toyama (1805), que brotam na revelação: cones curvos que nascem na linha do
// cabelo e se dobram para trás, com os anéis de crescimento. No espaço de HEAD.
const horn = ([x, y]: Pt, k: number) => `M${num(x - 2.6 * k)} ${y}C${num(x - 3.2 * k)} ${num(y - 8 * k)} ${num(x + 1.6 * k)} ${num(y - 14 * k)} ${num(x + 8.4 * k)} ${num(y - 17 * k)}C${num(x + 4 * k)} ${num(y - 12 * k)} ${num(x + 2 * k)} ${num(y - 6.4 * k)} ${num(x + 2.6 * k)} ${y}Z`
const hornRings = ([x, y]: Pt, k: number) => [0.2, 0.36, 0.52, 0.68].map((f) => {
  const [cx, cy] = [x - 1 * k + f * 6.6 * k, y - f * 13.4 * k]
  const w = 2.6 * k * (1 - f * 0.8)
  return `M${num(cx - w)} ${num(cy + w * 0.3)}Q${num(cx)} ${num(cy + w * 0.9)} ${num(cx + w)} ${num(cy - w * 0.3)}`
}).join('')
const HORNS: [Pt, number][] = [[[351, 55], 1], [[366, 53], 0.86]]
// Nadadeira no lugar da orelha: um leque de raios que abre para trás, saindo de baixo do cabelo. No espaço de HEAD.
const EAR_FIN = 'M372 80C376 76 382 70 390 66C390 72 392 78 396 82C390 84 388 88 392 94C384 94 378 92 372 90C373 86 373 84 372 80Z'
const EAR_RAYS = 'M373 82L389 68M373.4 84.4L393 80M373 87L390 92.6M373.2 85.6L394 86.8'
const EAR_EDGE = 'M390 66C390 72 392 78 396 82C390 84 388 88 392 94'
// Grampo de coral vermelho (kanzashi) no alto do cabelo, com as pérolas pendentes; cai na laje a 50%.
const CORAL = 'M376 50C378 44 382 40 386 36M380 44C383 43 386 44 388 46M383 40C384 36 386 34 389 33M378 47C375 44 374 40 375 36M381.4 42.4C380 39 380.4 36 382 33.6'
const CORAL_TIPS: Pt[] = [[386, 36], [388, 46], [389, 33], [375, 36], [382, 33.6]]
const DANGLES: Pt[] = [[377, 54], [380, 52.6], [383, 51.4]]

// Concha de vieira aberta na laje, à direita dela, com a pérola grande que brilha; na isca é a promessa da vida longa.
const SHELL_AT: Pt = [432, 214]
const SHELL = 'M-11 0C-11 -6 -6 -11 0 -11C6 -11 11 -6 11 0C7 2 3 3 0 3C-3 3 -7 2 -11 0Z'
const SHELL_RIBS = Array.from({ length: 9 }, (_, k) => `M0 2L${pt(polar(10.4, -170 + k * 20))}`).join('')
const SHELL_HINGE = 'M-4 3L-6 6H6L4 3Z'
const SHELL_LOWER = 'M-11 1C-8 5 -4 7 0 7C4 7 8 5 11 1C7 3 3 4 0 4C-3 4 -7 3 -11 1Z'

// Canto da isca: notas que saem da boca e sobem para o lado do aluno, apagando (no espaço do corpo).
const NOTE = 'M0 0C-1.6 0 -2.8 -0.8 -2.8 -1.8C-2.8 -2.8 -1.6 -3.4 -0.4 -3.2C0.2 -3.1 0.6 -2.9 0.8 -2.6V-11C2.6 -10 4.4 -9 4.6 -6.8C3.8 -8 2.6 -8.4 1.6 -8.4V-1.4C1.4 -0.4 0.8 0 0 0Z'
const NOTES: [number, number, number][] = [[0, -6, 1], [2.2, 4, 0.8], [4.4, -2, 0.9], [6.6, 6, 0.7]]
// Grito do peixe no ataque: anéis de som que saem da boca e se abrem para a esquerda.
const SHRIEK = [0, 0.12, 0.24].map((delay, k) => ({ delay, d: `M${-12 - k * 14} ${-14 - k * 6}Q${-20 - k * 18} 0 ${-12 - k * 14} ${14 + k * 6}` }))
// Golpe do aluno: escamas e água que voam.
const SHARDS: Pt[] = [[-26, -18], [-34, 6], [-12, 26], [18, -28], [28, 14], [6, -34], [-20, -30], [32, -6]]
// Gotas que pingam do cabelo, do queixo e dos dedos; derrotada, para de pingar.
const DRIPS: Pt[] = [[448, 230], [352, 106], [244, 156], [418, 216], [318, 172]]
const STREAMS = 'M327 156C326 163 328 169 331 176M398 146C399 153 399 161 397 168M372 176C372 182 373 188 372 196'

// Leva o conteúdo (desenhado em volta de 0, 0) pelos pontos de cada quadro.
function Follow({ at, dur, children }: { at: Pt[]; dur: string; children: ReactNode }) {
  return (
    <g transform={`translate(${pt(at[0])})`}>
      {!STILL && at.length > 1 && <animateTransform attributeName="transform" type="translate" values={at.map(pt).join(';')} dur={dur} repeatCount="indefinite" />}
      {children}
    </g>
  )
}

// Luz e sombra de um braço (um quadro só ou vários em SMIL): a borda de cima clara, a de baixo na sombra, a dobra do
// cotovelo.
function ArmShade({ frames, tone, glow, dur }: { frames: ArmLight[]; tone: string; glow: string; dur: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      {ARM_KEYS.map((key) => {
        const d = frames.map((f) => f[key])
        const look = key === 'fold' ? { stroke: tone, strokeWidth: 0.6, opacity: 0.5 } : key.endsWith('Lit') ? { stroke: glow, strokeWidth: 1.1, opacity: 0.45 } : { stroke: tone, strokeWidth: 1.8, opacity: 0.16 }
        return <path key={key} d={d[0]} {...look}>{flow(d, dur)}</path>
      })}
    </g>
  )
}

function ArmBeads({ frames, dur }: { frames: Pt[][]; dur: string }) {
  return (
    <g>
      {ARM_BEADS.map((_, k) => (
        <Follow key={k} at={frames.map((f) => f[k])} dur={dur}>
          <circle r="0.75" fill="#FFFFFF" opacity={0.3} />
          <circle cx="-0.25" cy="-0.3" r="0.25" fill="#FFFFFF" opacity={0.85} />
        </Follow>
      ))}
    </g>
  )
}

// Mão da isca, no espaço do punho, com o pente de laca: a palma, o polegar que aperta a costa do pente, os dedos
// dobrados por baixo dela, os nós, as unhas e as pontas coradas; o pente tem a costa vermelha, o fio de ouro, o
// embutido de madrepérola e os dentes, por onde escorrem fios de água da mecha.
function CombHand({ skin, tone }: { skin: string; tone: string }) {
  const def = useDef()
  return (
    <g>
      <path d={COMB_BODY} fill={def.url('ningyo-lacquer')} stroke="#3A0A10" strokeWidth={0.4} />
      <path d={COMB_TEETH} fill="none" stroke="#5A1018" strokeWidth={0.7} strokeLinecap="round" />
      <path d={COMB_GOLD} fill="none" stroke="#E8C060" strokeWidth={0.35} opacity={0.85} />
      <path d={COMB_INLAY} fill="none" stroke="#E8F0F4" strokeWidth={0.45} strokeLinecap="round" opacity={0.75} />
      <path d={COMB_TEETH} fill="none" stroke="#DDEFF6" strokeWidth={0.25} strokeDasharray="0.6 1.4" opacity={0.6} />
      <path d={GRIP_PALM} fill={skin} stroke={tone} strokeWidth={0.5} strokeOpacity={0.6} />
      <path d="M1 -2.6Q5 -2.8 9.6 -2.9M1 0Q5 0 10 0.2M1 2.2Q5 2.4 9.6 2.8" fill="none" stroke={tone} strokeWidth={0.35} strokeLinecap="round" opacity={0.25} />
      <path d={GRIP_FINGERS} fill={skin} stroke={tone} strokeWidth={0.45} strokeOpacity={0.6}>{gripFlow(GRIP_FINGERS, GRIP_TIGHT)}</path>
      <path d={GRIP_KNUCKLES} fill="none" stroke={tone} strokeWidth={0.4} strokeLinecap="round" opacity={0.45}>{gripFlow(GRIP_KNUCKLES, KNUCKLES_TIGHT)}</path>
      {GRIP_NAILS.map(([x, y]) => (
        <g key={y}>
          <ellipse cx={x + 0.3} cy={y} rx="1.4" ry="1" fill={def.url('ningyo-flush')} />
          <ellipse cx={x} cy={y} rx="0.8" ry="0.6" fill="#F6D8D4" stroke={tone} strokeWidth={0.25} strokeOpacity={0.5} />
          <circle cx={x - 0.2} cy={y - 0.2} r="0.18" fill="#FFFFFF" opacity={0.7} />
        </g>
      ))}
      <path d={GRIP_THUMB} fill={skin} stroke={tone} strokeWidth={0.5} strokeOpacity={0.6}>{gripFlow(GRIP_THUMB, THUMB_TIGHT)}</path>
      {/* Tendões do dorso que saltam com o aperto. */}
      <path d="M0.6 -3.2Q5 -3.6 10.4 -3.6M0.6 -1Q5 -1.2 10.8 -1.2" fill="none" stroke={tone} strokeWidth={0.3} strokeLinecap="round" opacity={0}>
        {!STILL && <animate attributeName="opacity" values={BOUNCE.map((u) => num(0.35 * grip(u))).join(';')} dur="6s" repeatCount="indefinite" />}
      </path>
      <ellipse cx="12" cy="-6.2" rx="1" ry="0.6" fill="#F6D8D4" stroke={tone} strokeWidth={0.25} strokeOpacity={0.5} transform="rotate(-8 12 -6.2)" />
      <path d="M6 -4.4Q8 -5 10 -5.2" fill="none" stroke={GLOW} strokeWidth={0.5} opacity={0.5} />
    </g>
  )
}

// Rosto molhado, no espaço de HEAD: água escorrendo das têmporas, o brilho no lábio (na moça), gotas nas maçãs e no
// queixo e, no peixe, as escamas miúdas que nascem na têmpora e a cada faixa descem pela face.
const FACE_BEADS: [number, number, number][] = [[344.4, 94, 0.55], [364.2, 92.4, 0.6], [353.6, 105.6, 0.55]]
const TEMPLE_SCALES: Pt[] = [[340.6, 74], [339.4, 78], [340.4, 82], [338.6, 86], [339.6, 90], [341, 94], [366, 72], [368, 76.4]]
const RUNS = ['M345.4 64C344.6 72 344 80 344.6 88C345 92 346.6 96 348.6 100', 'M366 63C367 71 367.6 79 366.6 87C365.8 93 362 99 357.6 104']
function FaceWet({ lure, s, scale }: { lure: boolean; s: number; scale: string }) {
  return (
    <g>
      <g fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeLinecap="round" strokeDasharray="3 6" opacity={0.22}>
        {RUNS.map((d) => (
          <path key={d} d={d}>{!STILL && <animate attributeName="stroke-dashoffset" values="9;0" dur="1.6s" repeatCount="indefinite" />}</path>
        ))}
      </g>
      {lure && <ellipse cx="351.6" cy="101.2" rx="0.8" ry="0.28" fill="#FFFFFF" opacity={0.7} />}
      {FACE_BEADS.map(([x, y, r]) => <Droplet key={x} at={[x, y]} r={r} />)}
      {!lure && (
        <g className="ningyo-scales" fill="none" stroke={scale} strokeWidth={0.45} strokeLinecap="round" opacity={0.7}>
          {TEMPLE_SCALES.slice(0, 2 + s * 2).map(([x, y]) => <path key={`${x} ${y}`} d={`M${x - 1.2} ${y}q1.2 1.4 2.4 0`} />)}
        </g>
      )}
    </g>
  )
}

// Anatomia do tronco por cima da pele, dentro do recorte do corpo: pescoço, ombros, clavículas, colo, esterno,
// costelas, serrátil, ventre, umbigo e quadril, com as luzes das bordas, a água nas clavículas, as pintas, as gotas e as
// cintilas. Na moça o colo cora com o canto; no peixe a pele fina mostra as veias e arrepia de frio.
function Anatomy({ tone, flesh, lure, lantern, s }: { tone: string; flesh: string; lure: boolean; lantern: boolean; s: number }) {
  const def = useDef()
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
      <path d="M359 122Q362 126 365 122" stroke={tone} strokeWidth={0.7} opacity={0.45} />
      {/* Rubor do colo na moça, que sobe enquanto ela canta de olhos fechados; no peixe, um frio azulado. */}
      <ellipse cx="362" cy="140" rx="24" ry="11" fill={def.url('ningyo-blush')} opacity={0.7}>
        {lure && !STILL && <animate attributeName="opacity" values="0.95;0.95;0.6;0.6;0.95" keyTimes="0;0.4;0.5;0.92;1" dur="18s" repeatCount="indefinite" />}
      </ellipse>
      <path d={PECTORALS} stroke={flesh} strokeWidth={1.2} opacity={0.12} />
      <ellipse cx="362" cy="152" rx="3" ry="14" fill={flesh} opacity={0.05} />
      {!lure && <path d={VEINS} stroke="#7C98B0" strokeWidth={0.5} opacity={0.32} />}
      <path d={SERRATUS} stroke={flesh} strokeWidth={0.6} opacity={0.2} />
      <path d={RIBS} stroke={flesh} strokeWidth={0.7} opacity={lure ? 0.22 : 0.22 + s * 0.07} />
      {/* Ferida e sem fôlego (a partir de 25%), as costelas de baixo aparecem por inteiro. */}
      {!lure && s >= 3 && <path d={RIBS_GAUNT} stroke={flesh} strokeWidth={0.6} opacity={0.3} />}
      <path d={OBLIQUES} stroke={flesh} strokeWidth={1.6} opacity={0.1} />
      {ABS.map(([x, y]) => <ellipse key={`${x} ${y}`} cx={x} cy={y} rx="3.4" ry="4.6" fill={flesh} opacity={0.04} />)}
      <path d={LINEA} stroke={tone} strokeWidth={0.6} opacity={0.35} />
      <ellipse cx={NAVEL[0]} cy={NAVEL[1]} rx="2.8" ry="3.4" fill={flesh} opacity={0.12} />
      <path d={NAVEL_SLIT} fill={shade(tone, 0.72)} opacity={0.5} />
      <path d="M363.8 186.8C364.5 187.4 365.5 187.4 366.2 186.8" stroke={GLOW} strokeWidth={0.5} opacity={0.3} />
      <circle cx="364.6" cy="185.4" r="0.35" fill="#FFFFFF" opacity={0.6} />
      <path d={BELLY_LIGHT} stroke={GLOW} strokeWidth={1.2} opacity={0.18} />
      <path d={HIP_BONES} stroke={flesh} strokeWidth={0.7} opacity={0.35} />
      <g mask={def.url('ningyo-no-bust')}>
        {lantern && (
          <path d={RIM_LEFT} stroke={LANTERN} strokeWidth={1.6} opacity={0.22}>
            {!STILL && <animate attributeName="opacity" values="0.22;0.15;0.26;0.18;0.22" dur="1.5s" repeatCount="indefinite" />}
          </path>
        )}
        <path d={RIM_RIGHT} stroke={MOON} strokeWidth={1.4} opacity={0.3} />
      </g>
      {CLAVICLE_POOLS.map(([x, y, w]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={w} ry="0.7" fill="#E8F4FA" opacity={0.3} />
          <ellipse cx={x - w / 3} cy={y - 0.2} rx={w / 4} ry="0.25" fill="#FFFFFF" opacity={0.7} />
        </g>
      ))}
      {!lure && GOOSEBUMPS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.3" fill={tone} opacity={0.22} />)}
      {MOLES.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.7" fill="#5A3A34" opacity={0.75} />)}
      {BEADS.map(([x, y, r]) => <Droplet key={`${x} ${y}`} at={[x, y]} r={r} />)}
      {s < 4 && TORSO_SPARKLES.map(([x, y, delay]) => <Sparkle key={delay} at={[x, y]} delay={delay} />)}
    </g>
  )
}

// Luar refletido no mar e batendo na barriga dela, na isca: faixas onduladas claras que correm de lado e pulsam.
// Cada onda tem 8 de comprimento, e a faixa anda uma onda por ciclo, sem emenda.
const CAUSTICS: [number, number][] = [[198, 0.22], [194.6, 0.14], [191, 0.08]]
const ripple = (y: number) => `M322 ${y}${'q2 -1 4 0t4 0'.repeat(10)}`
function Caustics() {
  return (
    <g fill="none" stroke="#E4F6FC" strokeWidth={0.6} strokeLinecap="round">
      {CAUSTICS.map(([y, o], k) => (
        <path key={y} d={ripple(y)} opacity={o}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values={k % 2 ? '0 0;8 0' : '0 0;-8 0'} dur={`${2.6 + k}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="opacity" values={`${o};${num(o * 0.4)};${o}`} dur={`${1.9 + k * 0.6}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}

// Gotas que escorrem (caminho, duração em s, atraso): devagar no começo e depressa no fim, como gota que junta peso.
const ROLLS: [string, number, number][] = [
  ['M359.6 124.4C360.4 130 361.4 136 362 142C362.6 152 362.6 162 363.4 172C363.8 176 364.4 179 364.8 181.6', 7, 0],
  ['M386.8 131C388.6 140 389.4 152 388.4 164C387.6 176 386.4 188 386.6 202', 9, 2.6],
  ['M341.6 136C340.4 150 338.2 166 338.6 180C338.8 190 337.6 198 336.4 205', 8, 5.1],
  ['M371.6 127C372.6 131 373.8 134.4 375.4 137.6', 5, 1.4],
]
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

// Gotas que descem pela curva de cada seio (no espaço do seio: u para fora, v para baixo), da encosta de cima até a
// prega de baixo, onde param, pesam e caem; vão junto com o balanço porque ficam dentro do grupo dele.
const BREAST_ROLLS: [[number, number][], number, number][] = [
  [[[-5, -14], [-2, -8], [1, -1], [3, 7], [4, 13], [3, 18.6]], 6.4, 0.8],
  [[[8, -13], [12, -6], [14, 2], [12, 10], [9, 16], [7, 19.2]], 7.8, 3.9],
]
const rollPath = (c: Pt, side: number, pts: [number, number][]) => {
  const p = breastAt(c, side)
  return `M${p(...pts[0])}${pts.slice(1).map(([u, v]) => `L${p(u, v)}`).join('')}`
}
// Veias finas sob a pele clara da encosta de cima, que o frio da água deixa ver (na moça, quase nada).
const breastVeins = (p: (u: number, v: number) => string) => `M${p(-3, -15)}C${p(1, -11)} ${p(0, -7)} ${p(4, -4)}M${p(5, -14)}C${p(8, -11)} ${p(11, -9)} ${p(12, -5)}M${p(1, -10)}Q${p(5, -9)} ${p(8, -11)}`
// Textura da pele do seio: pontos claros e escuros miúdos, sorteados uma vez no espaço do seio.
const BREAST_GRAIN: [number, number][] = Array.from({ length: 26 }, (_, i): [number, number] => [-13 + 30 * noise(i * 2.3 + 500), -15 + 33 * noise(i * 3.1 + 501)]).filter(([u, v]) => Math.hypot(u - 2, v - 4) > 9.6)

/*
 * Arrepio do frio, no espaço do seio: quando a rajada do mar bate (ningyo-shiver no CSS, a cada 7 s), a pele da encosta
 * de cima e do colo se arrepia em pontinhos que pegam a luz, e a aréola se contrai junto (ningyo-pucker, o mesmo
 * ciclo), com as rugas finas em anel. Na isca, aquecida pelas lanternas, o arrepio é leve.
 */
const GOOSE: [number, number][] = Array.from({ length: 40 }, (_, i): [number, number] => [-13 + 30 * noise(i * 1.9 + 600), -16 + 22 * noise(i * 2.7 + 601)]).filter(([u, v]) => Math.hypot(u - 2, v - 4) > 10)
function Gooseflesh({ at, tone }: { at: (u: number, v: number) => Pt; tone: string }) {
  return (
    <g className="ningyo-goose">
      {GOOSE.map(([u, v], n) => {
        const [x, y] = at(u, v)
        return (
          <g key={n}>
            <circle cx={num(x + 0.15)} cy={num(y + 0.2)} r="0.34" fill={tone} opacity={0.22} />
            <circle cx={num(x)} cy={num(y)} r="0.24" fill="#FFFFFF" opacity={0.55} />
          </g>
        )
      })}
    </g>
  )
}
// Rugas da aréola contraída: anéis ondulados finos entre o mamilo e a borda.
const puckerRing = ([x, y]: Pt, r: number, seed: number) =>
  Array.from({ length: 19 }, (_, j) => {
    const a = (j / 18) * 360
    const rr = r + 0.35 * Math.sin(j * 2.6 + seed)
    return `${j ? 'L' : 'M'}${num(x + rr * Math.cos(rad(a)))} ${num(y + rr * 0.96 * Math.sin(rad(a)))}`
  }).join('')

/*
 * O golpe do aluno atravessa a carne: do lado de fora de cada seio parte uma onda em anel que corre pela pele e some
 * (ningyo-ripple, só com a classe hit), com o brilho que ela leva.
 */
function HitRipple({ at }: { at: (u: number, v: number) => Pt }) {
  const [x, y] = at(13, 2)
  return (
    <g className="ningyo-ripple" fill="none">
      <ellipse cx={x} cy={y} rx="4" ry="3.4" stroke="#FFFFFF" strokeWidth={0.7} />
      <ellipse cx={x} cy={y} rx="6.4" ry="5.6" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.6} />
    </g>
  )
}

/*
 * Veias luminosas (a partir de 50%): o mesmo desenho das veias da encosta de cima, agora com a luz verde-água das pintas
 * do peixe correndo por dentro, em pulsos que descem para a aréola.
 */
function GlowVeins({ p }: { p: (u: number, v: number) => string }) {
  const d = breastVeins(p)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#9AFFE8" strokeWidth={1.4} opacity={0.12} />
      <path className="ningyo-vein-pulse" d={d} stroke="#C8FFF4" strokeWidth={0.5} strokeDasharray="1.6 6" />
    </g>
  )
}

/*
 * Na isca, quando o braço que penteia desce para o quadril, o braço encosta no lado de fora do seio de cá e achata a
 * curva: a sombra do braço na pele e a borda apertada aparecem com o braço descido e somem quando ele sobe.
 */
function ArmPress({ p }: { p: (u: number, v: number) => string }) {
  if (STILL) return null
  const timing = { dur: '6s', repeatCount: 'indefinite' }
  return (
    <g fill="none" strokeLinecap="round">
      <path d={`M${p(13, -6)}C${p(16.4, -1)} ${p(17, 6)} ${p(14.6, 11)}`} stroke="#5A3A3A" strokeWidth={3.4} opacity={0}>
        <animate attributeName="opacity" values={BOUNCE.map((u) => num(0.1 * (1 - lift(u)) ** 2)).join(';')} {...timing} />
      </path>
      <path d={`M${p(14.4, -4)}C${p(15.6, 0)} ${p(15.8, 5)} ${p(14.6, 9)}`} stroke="#FFFFFF" strokeWidth={0.4} opacity={0}>
        <animate attributeName="opacity" values={BOUNCE.map((u) => num(0.4 * (1 - lift(u)) ** 2)).join(';')} {...timing} />
      </path>
    </g>
  )
}

/*
 * Sombra que cada seio faz no tronco, embaixo dele: fica na pele do tronco (fora do grupo do seio), anda só uma parte do
 * que o seio anda e cresce quando o peso desce (sag) e encolhe quando o braço o puxa para cima.
 */
function BustShadows({ motion, dur, tone }: { motion: Motion[] | null; dur: string; tone: string }) {
  const def = useDef()
  return (
    <g>
      {BUST.map(([[x, y], side], k) => {
        const m = motion?.[k]
        return (
          <ellipse key={k} cx={x + side * 3} cy={y + 20.4} rx="13" ry="3.2" fill={def.url('ningyo-under')} opacity={0.9}>
            {m && !STILL && <animateTransform attributeName="transform" type="translate" values={m.ty.map((v) => `0 ${num(0.6 * v)}`).join(';')} dur={dur} repeatCount="indefinite" />}
            {m && !STILL && <animate attributeName="ry" values={m.form.map((f) => num(3.2 + 9 * Math.max(0, f.sag) - 0.4 * f.lift)).join(';')} dur={dur} repeatCount="indefinite" />}
          </ellipse>
        )
      })}
      <path d="M358 172C360 174 364 174 366 172" fill="none" stroke={tone} strokeWidth={1.6} opacity={0.08} />
    </g>
  )
}

/*
 * O vale entre os seios: a água que escorre do colar desce pelo esterno num fio que brilha, junta embaixo, onde a pele
 * dos dois seios se encontra, e transborda para a barriga; a dobra onde eles se tocam marca mais quando o de lá
 * balança para dentro.
 */
const CLEAVAGE_RUN = 'M362 139C362.2 145 362.4 152 362.4 158C362.4 163 362.6 167 363 171'
function Cleavage({ motion, dur, dead }: { motion: Motion[] | null; dur: string; dead: boolean }) {
  const far = motion?.[1]
  return (
    <g fill="none" strokeLinecap="round">
      <path d="M359.6 160C361 164 363 164 364.4 160" stroke="#000000" strokeWidth={1.2} opacity={0.08}>
        {far && !STILL && <animate attributeName="opacity" values={far.rot.map((r) => num(0.06 + Math.max(0, -r) * 0.04)).join(';')} dur={dur} repeatCount="indefinite" />}
      </path>
      {!dead && (
        <g>
          <path className="ningyo-run" d={CLEAVAGE_RUN} stroke="#FFFFFF" strokeWidth={0.5} strokeDasharray="2 7" opacity={0.5} />
          <ellipse cx="362.6" cy="161" rx="1.2" ry="0.7" fill="#FFFFFF" opacity={0.3} className="ningyo-pool" />
          {!STILL && (
            <g opacity={0}>
              <animateMotion path={CLEAVAGE_RUN} keyPoints="0;0;1;1" keyTimes="0;0.3;0.8;1" calcMode="linear" dur="6.6s" begin="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.3;0.78;1" dur="6.6s" begin="2s" repeatCount="indefinite" />
              <ellipse rx="0.6" ry="0.9" fill="#FFFFFF" opacity={0.35} />
              <circle cx="-0.2" cy="-0.3" r="0.22" fill="#FFFFFF" opacity={0.9} />
            </g>
          )}
        </g>
      )}
    </g>
  )
}

/**
 * Seios nus: a pele é contínua com o peito (só a forma, sem aro), o volume vem do degradê que escurece a metade de
 * baixo, do brilho no alto, do reflexo do mar por baixo, do vale por dentro e da prega embaixo; cada um faz sombra no
 * tronco. A aréola tem textura, glândulas e pregas, o mamilo é saliente e pinga, e a pele molhada guarda gotas. Na moça
 * a pele cora; no peixe, fina, deixa ver as veias, e as escamas sobem pela encosta de baixo a partir de 25%. Balançam
 * com a respiração e se movem (motion): o grupo desloca e gira, e a forma, as linhas e a aréola acompanham quadro a
 * quadro; o brilho do luar fica mais parado que o seio, porque a luz não se mexe com ele. Censurada, a aréola e o
 * mamilo nem são desenhados (camada sensitive), e o biquíni (Bikini) cobre o meio de cada um.
 */
function Bust({ tone, shadow, lure, teat, s, scale, motion, dur }: { tone: string; shadow: string; lure: boolean; teat: Teat; s: number; scale: string; motion: Motion[] | null; dur: string }) {
  const def = useDef()
  const censored = useContext(Censored)
  const timing = { dur, repeatCount: 'indefinite' }
  return (
    <g className="ningyo-breath">
      {BUST.map(([[x, y], side], k) => {
        const p = breastAt([x, y], side)
        const at = (u: number, v: number): Pt => [x + side * u, y + v]
        const [ax, ay] = at(2, 4)
        const m = motion?.[k]
        // A aréola vai com a forma: o ponto (2, 4) do seio deformado, quadro a quadro.
        const nipple = m?.form.map((f) => {
          const [u, v] = warp(2, 4, f)
          return `${num(side * (u - 2))} ${num(v - 4)}`
        })
        // Quanto o seio de cá está puxado pelo braço na isca, quadro a quadro (0 a 1).
        const pulled = lure && k === 0 ? BOUNCE.map(lift) : null
        // No frio do peixe a aréola se contrai e o mamilo fica mais saliente.
        const nip = lure ? 2.4 : 2.7
        return (
          <g key={k} className="ningyo-jiggle">
            {m && <Sway k={k} m={m} dur={dur} />}
            <ellipse cx={x + side * 2} cy={y + 21} rx="15" ry="4.5" fill={def.url('ningyo-under')}>
              {pulled && !STILL && <animate attributeName="ry" values={pulled.map((l) => num(4.5 - 1.6 * l)).join(';')} {...timing} />}
            </ellipse>
            <path d={breast([x, y], side)} fill={def.url('ningyo-breast-shade')}>{morph(k, m, breast, dur)}</path>
            <g clipPath={def.url(`ningyo-bust-clip-${k}`)}>
              {/* O luar vem da direita: o brilho do alto pende para o lado de lá em cada seio e anda menos que ele. */}
              <g>
                {m && !STILL && <animateTransform attributeName="transform" type="translate" values={m.ty.map((v) => `0 ${num(-0.55 * v)}`).join(';')} {...timing} />}
                <ellipse cx={x + 3} cy={y - 6} rx="10" ry="8" fill={def.url('ningyo-highlight')} opacity={s === 4 ? 0.18 : 0.42} />
                <ellipse cx={at(1, -10)[0]} cy={at(1, -10)[1]} rx="2.2" ry="1" fill="#FFFFFF" opacity={0.5} />
              </g>
              {lure ? (
                <ellipse cx={at(1, -6)[0]} cy={at(1, -6)[1]} rx="11" ry="8" fill="#F2A0A4" opacity={0.12} />
              ) : (
                <path d={breastVeins(p)} fill="none" stroke="#7C98B0" strokeWidth={0.45} opacity={0.3} />
              )}
              {lure && <path d={breastVeins(p)} fill="none" stroke="#9AB0D0" strokeWidth={0.35} opacity={0.07} />}
              {BREAST_GRAIN.map(([u, v], n) => <circle key={n} cx={at(u, v)[0]} cy={at(u, v)[1]} r={n % 3 ? 0.2 : 0.28} fill={n % 3 ? '#FFFFFF' : tone} opacity={n % 3 ? 0.22 : 0.1} />)}
              {s < 4 && <Gooseflesh at={at} tone={tone} />}
              {k === 0 && (lure || s < 3) && <LanternRim p={p} />}
              {!lure && s >= 3 && <ColdMarble p={p} />}
              {!lure && s >= 2 && s < 4 && <GlowVeins p={p} />}
              <HitRipple at={at} />
              <path d={`M${p(15, -8)}C${p(18.6, -1)} ${p(18.6, 8)} ${p(14, 14)}`} fill="none" stroke={k ? MOON : tone} strokeWidth={k ? 1.4 : 3} opacity={k ? 0.35 : 0.08} />
              {/* Reflexo frio do mar por baixo e o escuro da metade de baixo, que crescem quando o peso desce. */}
              <path d={`M${p(-8, 16.6)}C${p(-2, 19.6)} ${p(6, 19.6)} ${p(11, 15.6)}`} fill="none" stroke="#BFE0EC" strokeWidth={1.2} opacity={0.18} />
              <ellipse cx={at(2, 14)[0]} cy={at(2, 14)[1]} rx="12" ry="5" fill={shadow} opacity={0.06}>
                {m && !STILL && <animate attributeName="opacity" values={m.form.map((f) => num(0.06 + Math.max(0, f.sag) * 0.8)).join(';')} {...timing} />}
              </ellipse>
              {!lure && s >= 3 && (
                <g className="ningyo-scales" fill="none" stroke={scale} strokeWidth={0.6} strokeLinecap="round" opacity={0.7}>
                  {[-8, -3, 2, 7, 12].map((u, c) => <path key={u} d={`M${p(u - 2, 13 + (c % 2) * 2)}q${num(side * 2)} 2.4 ${num(side * 4)} 0`} />)}
                </g>
              )}
            </g>
            {lure && k === 0 && <ArmPress p={p} />}
            <path d={valley([x, y], side)} fill="none" stroke={tone} strokeWidth={2.2} strokeLinecap="round" opacity={0.08}>{morph(k, m, valley, dur)}</path>
            <path d={valley([x, y], side)} fill="none" stroke={tone} strokeWidth={0.5} strokeLinecap="round" opacity={0.3}>{morph(k, m, valley, dur)}</path>
            {/* A prega de baixo se aprofunda com o braço descido e quase some quando ele puxa o seio para cima. */}
            <path d={crease([x, y], side)} fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.45}>
              {morph(k, m, crease, dur)}
              {pulled && !STILL && <animate attributeName="opacity" values={pulled.map((l) => num(0.5 - 0.3 * l)).join(';')} {...timing} />}
            </path>
            <path d={crease([x, y], side)} fill="none" stroke={tone} strokeWidth={2.4} strokeLinecap="round" opacity={0.06}>{morph(k, m, crease, dur)}</path>
            {/* Lado de fora: no de cá, a sombra do braço e a luz das lanternas; no de lá, o luar contornando a curva. */}
            <path d={flank([x, y], side)} fill="none" stroke={k ? MOON : tone} strokeWidth={k ? 0.8 : 1.6} strokeLinecap="round" opacity={k ? 0.3 : 0.14}>{morph(k, m, flank, dur)}</path>
            <path d={slope([x, y], side)} fill="none" stroke={tone} strokeWidth={0.6} strokeLinecap="round" opacity={0.16}>
              {morph(k, m, slope, dur)}
              {pulled && !STILL && <animate attributeName="opacity" values={pulled.map((l) => num(0.1 + 0.25 * l)).join(';')} {...timing} />}
            </path>
            <path d={slope([x, y], side)} fill="none" stroke={GLOW} strokeWidth={0.5} strokeLinecap="round" opacity={0.25} transform="translate(0 -0.8)">{morph(k, m, slope, dur)}</path>
            {/* Água que junta na prega de baixo e brilha num fio logo abaixo dela. */}
            <path d={`M${p(10, 17.6)}C${p(5, 21)} ${p(-3, 21)} ${p(-8, 17.8)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.4} />
            {!censored && (
              <g className="sensitive">
                {nipple && !STILL && <animateTransform attributeName="transform" type="translate" values={nipple.join(';')} {...timing} />}
                <ellipse className="ningyo-pucker" cx={ax} cy={ay} rx={lure ? 9 : 8.2} ry={lure ? 8.6 : 7.8} fill={def.url('ningyo-areola')} />
                <path className="ningyo-pucker-lines" d={puckerRing([ax, ay], 4.4, k) + puckerRing([ax, ay], 6.2, k + 2)} fill="none" stroke={teat.areola[0]} strokeWidth={0.3} strokeOpacity={0.4} />
                <ellipse cx={ax} cy={ay} rx="5.6" ry="5.4" fill="none" stroke={teat.areola[0]} strokeWidth={0.4} strokeDasharray="0.4 1.1" opacity={0.22} />
                <path d={pleats([ax, ay])} fill="none" stroke={teat.areola[0]} strokeWidth={0.25} strokeLinecap="round" opacity={lure ? 0.12 : 0.22} />
                {GLANDS.map((a) => {
                  const r = 5.6 + 2.2 * noise(a + k * 7 + 3)
                  const [gx, gy] = add([ax, ay], [r * Math.cos(rad(a)), r * 0.96 * Math.sin(rad(a))])
                  return (
                    <g key={a}>
                      <circle cx={gx} cy={gy} r={num(0.28 + 0.16 * noise(a + 5))} fill={teat.areola[0]} opacity={0.45} />
                      <circle cx={gx - 0.12} cy={gy - 0.12} r="0.14" fill="#FFFFFF" opacity={0.4} />
                    </g>
                  )
                })}
                {/* Borda da aréola pega um fio de água, e o luar faz um brilho fino na meia-lua de cima. */}
                <path d={`M${num(ax - 6.4)} ${num(ay - 3.4)}Q${ax} ${num(ay - 9.2)} ${num(ax + 6.4)} ${num(ay - 3.4)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.35} strokeLinecap="round" opacity={0.25} />
                <circle cx={ax + 0.4} cy={ay + 0.5} r={nip + 0.2} fill={teat.shadow} opacity={0.3} />
                <circle cx={ax} cy={ay} r={nip} fill={def.url('ningyo-nipple')} />
                <path d={`M${num(ax - 1.7)} ${num(ay + 0.8)}Q${ax} ${num(ay + 1.9)} ${num(ax + 1.7)} ${num(ay + 0.8)}`} fill="none" stroke={teat.nipple[2]} strokeWidth={0.35} opacity={0.4} />
                <circle cx={ax + 0.2} cy={ay + 0.2} r="0.35" fill={teat.nipple[2]} opacity={0.5} />
                <circle cx={ax + 0.8} cy={ay - 0.8} r="0.8" fill={teat.gleam} opacity={0.65} />
                <circle cx={ax - 0.9} cy={ay - 1.1} r="0.35" fill="#FFFFFF" opacity={0.8} />
                {s < 4 && <NippleDrip at={[ax, ay]} delay={k * 2.3} />}
              </g>
            )}
            {k === 0 && <circle cx={at(-8, -7)[0]} cy={at(-8, -7)[1]} r="0.55" fill="#5A3A34" opacity={0.7} />}
            <ellipse cx={x + side * 6} cy={y + 16} rx="1" ry="1.5" fill="#FFFFFF" opacity={0.55} />
            {s < 4 && <Sparkle at={at(-6, -11)} delay={1.1 + k * 2.4} />}
            {BREAST_BEADS.map(([u, v, r]) => <Droplet key={`${u} ${v}`} at={at(u, v)} r={r} />)}
            {s < 4 && <BreastSheet p={p} k={k} />}
            {s < 4 && <FoldWater p={p} k={k} />}
            {!lure && s >= 2 && <BreastScales p={p} s={s} color={scale} />}
            {!lure && s >= 2 && s < 4 && <Frost at={breastFrost(p)} seed={2200 + k * 10} />}
            {s < 4 && !STILL && BREAST_ROLLS.map(([pts, d, delay], n) => {
              const roll = { dur: `${d}s`, begin: `${num(delay + k * 1.7)}s`, repeatCount: 'indefinite' }
              return (
                <g key={n} opacity={0}>
                  <animateMotion path={rollPath([x, y], side, pts)} keyPoints="0;0;0.3;1;1" keyTimes="0;0.2;0.6;0.85;1" calcMode="linear" {...roll} />
                  <animate attributeName="opacity" values="0;0.9;0.9;0;0" keyTimes="0;0.2;0.84;0.88;1" {...roll} />
                  <ellipse cx="0.2" cy="0.5" rx="0.8" ry="1" fill="#000000" opacity={0.06} />
                  <ellipse rx="0.7" ry="0.95" fill="#FFFFFF" opacity={0.32} />
                  <circle cx="-0.22" cy="-0.36" r="0.26" fill="#FFFFFF" opacity={0.85} />
                </g>
              )
            })}
          </g>
        )
      })}
      <path d={STERNUM} fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
    </g>
  )
}

/*
 * Biquíni de triângulo da censurada, coral como o grampo do cabelo e molhado: a taça (a da Nure-onna) cobre do alto do
 * seio à prega e acompanha a forma dele quadro a quadro, com a costura na borda, um brilho e o escuro de baixo; a alça
 * sobe ao pescoço, a de baixo corre para as costas e a de dentro vai ao laço no vale. É uma camada à parte, por cima
 * das escamas que sobem pela pele, com o mesmo balanço dos seios (as classes e o Sway de Bust).
 */
const BIKINI = ['#C4474A', '#7A2228', '#F2A08E']
const onBreast = (draw: (p: ReturnType<typeof breastAt>, side: number) => string) => (c: Pt, side: number, f = REST) => draw(breastAt(c, side, f), side)
const CUP = onBreast((p) => `M${p(3, -14)}Q${p(13, -4)} ${p(17.4, 9)}Q${p(3, 19.6)} ${p(-13, 12.4)}Q${p(-9, -3)} ${p(3, -14)}Z`)
const STRAPS = onBreast((p, side) => `M${p(3, -14)}L${p(side < 0 ? -6 : -12, -39)}M${p(17, 9)}L${p(24, 8)}M${p(-13, 12.4)}Q${p(-15.4, 13.8)} ${p(-17, 13.4)}`)
const CUP_SEAM = onBreast((p) => `M${p(3, -11)}Q${p(11, -3)} ${p(14.8, 8)}`)
const CUP_GLOSS = onBreast((p) => `M${p(-1, -6)}Q${p(-6, 0)} ${p(-7, 6)}`)
const CUP_SHADE = onBreast((p) => `M${p(-11, 12.6)}Q${p(3, 18)} ${p(16, 9.4)}`)
function Bikini({ motion, dur }: { motion: Motion[] | null; dur: string }) {
  return (
    <g className="ningyo-breath">
      {BUST.map((c, k) => {
        const part = (draw: typeof CUP, props: Record<string, unknown>) => <path d={draw(...c)} {...props}>{morph(k, motion?.[k], draw, dur)}</path>
        return (
          <g key={k} className="ningyo-jiggle">
            {motion && <Sway k={k} m={motion[k]} dur={dur} />}
            {part(STRAPS, { fill: 'none', stroke: BIKINI[1], strokeWidth: 0.9, strokeLinecap: 'round' })}
            {part(CUP, { fill: BIKINI[0], stroke: BIKINI[1], strokeWidth: 0.7, strokeLinejoin: 'round' })}
            {part(CUP_SEAM, { fill: 'none', stroke: BIKINI[2], strokeWidth: 0.4, strokeDasharray: '0.8 0.8', opacity: 0.6 })}
            {part(CUP_GLOSS, { fill: 'none', stroke: BIKINI[2], strokeWidth: 1.6, strokeLinecap: 'round', opacity: 0.35 })}
            {part(CUP_SHADE, { fill: 'none', stroke: BIKINI[1], strokeWidth: 1.4, opacity: 0.4 })}
          </g>
        )
      })}
      <g fill="none" stroke={BIKINI[1]} strokeWidth={0.9} strokeLinecap="round">
        <path d="M361 170.4Q360.4 174 359.4 177.4M363 170.4Q363.8 174 365 177" />
        <circle cx="362" cy="170.4" r="1.4" fill={BIKINI[0]} />
      </g>
    </g>
  )
}

// Colar de pérolas no colo: o fio de seda, cada pérola com a sombra na pele, o corpo nacarado e o brilho, e a pérola
// em gota pendurada no meio. Arrebentado (a partir de 50%), sobra só o fio solto.
// A pérola em gota balança presa ao fio, para o lado contrário do tronco e um pouco depois dele.
function Necklace({ broken, amp, dur }: { broken: boolean; amp: number; dur: string }) {
  const def = useDef()
  const [a, b, c] = STRAND
  return (
    <g>
      <path d={broken ? `M${pt(a)}Q${pt(mix(a, b, 0.6))} ${pt(mix(a, b, 0.75))}` : `M${pt(a)}Q${pt(b)} ${pt(c)}`} fill="none" stroke="#C8B8A8" strokeWidth={0.35} opacity={0.6} />
      {!broken && PEARLS.map(({ at: [x, y], r }, i) => (
        <g key={i}>
          <ellipse cx={x + 0.3} cy={y + 0.6} rx={r} ry={r * 0.6} fill="#000000" opacity={0.12} />
          <circle cx={x} cy={y} r={r} fill={def.url('ningyo-pearl')} />
          <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#FFFFFF" opacity={0.85} />
        </g>
      ))}
      {!broken && (
        <g>
          {!STILL && amp > 0 && <animateTransform attributeName="transform" type="rotate" values={[0, 5, 0, -4, 0].map((a) => `${num(a * amp)} ${pt(PENDANT)}`).join(';')} keyTimes="0;0.32;0.55;0.82;1" dur={dur} repeatCount="indefinite" />}
          <path d={`M${pt(PENDANT)}v3`} stroke="#C8B8A8" strokeWidth={0.35} />
          <ellipse cx={PENDANT[0] + 0.4} cy={PENDANT[1] + 6.4} rx="2" ry="1" fill="#000000" opacity={0.12} />
          <path d={`M${PENDANT[0]} ${PENDANT[1] + 2.4}C${PENDANT[0] + 2.4} ${PENDANT[1] + 4} ${PENDANT[0] + 2.6} ${PENDANT[1] + 7.6} ${PENDANT[0]} ${PENDANT[1] + 8}C${PENDANT[0] - 2.6} ${PENDANT[1] + 7.6} ${PENDANT[0] - 2.4} ${PENDANT[1] + 4} ${PENDANT[0]} ${PENDANT[1] + 2.4}Z`} fill={def.url('ningyo-pearl')} />
          <circle cx={PENDANT[0] - 0.8} cy={PENDANT[1] + 4.6} r="0.6" fill="#FFFFFF" opacity={0.85} />
          <circle cx={PENDANT[0] + 0.9} cy={PENDANT[1] + 6.8} r="0.3" fill="#F8D8F0" opacity={0.6} />
        </g>
      )}
    </g>
  )
}

// Pérolas do colar arrebentado, rolando pela laje (a partir de 50%): saem do colo e caem quicando até parar.
function Scattered() {
  const def = useDef()
  return (
    <g>
      {PEARLS.filter((_, i) => i % 2 === 0).map(({ at: [x, y], r }, i) => (
        <g key={i} className="ningyo-pearl-roll" style={{ '--dx': `${num(SCATTER[i * 2][0])}px`, '--dy': `${num(SCATTER[i * 2][1])}px`, animationDelay: `${num(i * 0.05)}s` } as CSSProperties}>
          <circle cx={x} cy={y} r={r} fill={def.url('ningyo-pearl')} />
          <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#FFFFFF" opacity={0.85} />
        </g>
      ))}
    </g>
  )
}

// Guelras do peixe: as fendas, a carne vermelha que aparece quando abrem e a borda clara; abrem com a respiração.
function Gills({ tone }: { tone: string }) {
  return (
    <g className="ningyo-scales" fill="none" strokeLinecap="round">
      <path d={GILL_FLESH} fill="#B03848" stroke="none" opacity={0.75}>
        {!STILL && <animate attributeName="opacity" values="0.2;0.85;0.2" dur="2.2s" repeatCount="indefinite" />}
      </path>
      <path d={GILLS} stroke={shade(tone, 0.7)} strokeWidth={0.7} />
      <path d={GILLS} stroke={GLOW} strokeWidth={0.3} opacity={0.5} transform="translate(0.3 0.6)" />
    </g>
  )
}

// Chifres dourados, no espaço de HEAD: o cone com o degradê, os anéis, o brilho na curva de fora e a sombra na raiz.
function Horns() {
  const def = useDef()
  return (
    <g className="ningyo-horns">
      {HORNS.map(([at, k]) => (
        <g key={at[0]}>
          <ellipse cx={at[0]} cy={at[1] + 0.6} rx={3.4 * k} ry={1.2 * k} fill="#14161C" opacity={0.5} />
          <path d={horn(at, k)} fill={def.url('ningyo-horn')} stroke="#6A4A14" strokeWidth={0.5} strokeLinejoin="round" />
          <path d={hornRings(at, k)} fill="none" stroke="#7A5818" strokeWidth={0.45} opacity={0.7} />
          <path d={`M${num(at[0] - 2 * k)} ${num(at[1] - 2 * k)}C${num(at[0] - 2.2 * k)} ${num(at[1] - 8 * k)} ${num(at[0] + 2 * k)} ${num(at[1] - 13 * k)} ${num(at[0] + 7 * k)} ${num(at[1] - 16 * k)}`} fill="none" stroke="#FFF2C0" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

// Nadadeira da orelha, no espaço de HEAD: o leque translúcido, os raios, a borda e o tremor de quem escuta o mar.
function EarFin({ fin }: { fin: string }) {
  return (
    <g className="ningyo-ear">
      <path d={EAR_FIN} fill={fin} opacity={0.55} />
      <path d={EAR_RAYS} fill="none" stroke={shade(fin, 0.55)} strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
      <path d={EAR_EDGE} fill="none" stroke={FIN_EDGE} strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
      <path d="M373 81C376 78 380 75 384 73" fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.4} />
    </g>
  )
}

// Grampo de coral com as pérolas que balançam, no espaço de HEAD.
function Kanzashi() {
  const def = useDef()
  return (
    <g transform="translate(376 52) scale(.55) translate(-376 -52)">
      <path d={CORAL} fill="none" stroke="#7A1A22" strokeWidth={2.2} strokeLinecap="round" />
      <path d={CORAL} fill="none" stroke="#D8505A" strokeWidth={1.3} strokeLinecap="round" />
      <path d={CORAL} fill="none" stroke="#F4A0A0" strokeWidth={0.4} strokeLinecap="round" opacity={0.7} transform="translate(-0.3 -0.3)" />
      {CORAL_TIPS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="1" fill="#E86068" />)}
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="-6 378 50;6 378 50;-6 378 50" dur="3.4s" repeatCount="indefinite" />}
        {DANGLES.map(([x, y], k) => (
          <g key={x}>
            <path d={`M${x} ${y}v${4 + k * 1.6}`} stroke="#D8C8A0" strokeWidth={0.3} />
            <circle cx={x} cy={y + 5 + k * 1.6} r="1.1" fill={def.url('ningyo-pearl')} />
            <circle cx={x - 0.35} cy={y + 4.6 + k * 1.6} r="0.3" fill="#FFFFFF" opacity={0.85} />
          </g>
        ))}
      </g>
    </g>
  )
}

// Concha de vieira aberta na laje com a pérola: a valva de cima com as costelas, a de baixo, a dobradiça e a pérola que
// pulsa com a luz da lua (na isca, a promessa; revelada, ela fecha).
function Shell({ open }: { open: boolean }) {
  const def = useDef()
  return (
    <g transform={`translate(${pt(SHELL_AT)})`}>
      <ellipse cx="0" cy="7.6" rx="13" ry="2.4" fill="#0A0E12" opacity={0.35} />
      <path d={SHELL_LOWER} fill="#D8B8A8" stroke="#6A4A40" strokeWidth={0.5} />
      <path d={SHELL_LOWER} fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.4} transform="translate(0 -0.6)" />
      <g className="ningyo-valve" style={{ rotate: open ? '0deg' : '58deg' }}>
        <path d={SHELL} fill={def.url('ningyo-shell')} stroke="#6A4A40" strokeWidth={0.5} />
        <path d={SHELL_RIBS} fill="none" stroke="#8A6050" strokeWidth={0.45} opacity={0.6} />
        <path d="M-9 -3C-6 -8 -2 -10 2 -10" fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.5} />
      </g>
      <path d={SHELL_HINGE} fill="#B89080" stroke="#6A4A40" strokeWidth={0.4} />
      {open && (
        <g>
          <circle cx="0" cy="1.4" r="9" fill={def.url('ningyo-pearl-glow')}>
            {!STILL && <animate attributeName="r" values="7;10;7" dur="3s" repeatCount="indefinite" />}
          </circle>
          <circle cx="0" cy="1.6" r="2.6" fill={def.url('ningyo-pearl')} />
          <circle cx="-0.8" cy="0.8" r="0.8" fill="#FFFFFF" opacity={0.9} />
        </g>
      )}
    </g>
  )
}

// Canto da isca: as notas que saem da boca enquanto ela canta de olhos fechados (até 45% do ciclo de 18 s), sobem e
// derivam para o lado do aluno, apagando; um halo claro pulsa na frente dos lábios.
function Song({ mouth }: { mouth: Pt }) {
  if (STILL) return null
  return (
    <g className="ningyo-song" transform={`translate(${pt(mouth)})`}>
      <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.44;0.47;0.98;1" dur="18s" repeatCount="indefinite" />
      <circle r="3" fill="none" stroke="#F4E8C8" strokeWidth={0.4} opacity={0}>
        <animate attributeName="r" values="2;9" dur="1.6s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.5;0" dur="1.6s" repeatCount="indefinite" />
      </circle>
      {NOTES.map(([delay, dy, k]) => (
        <path key={delay} d={NOTE} fill="#F4E8C8" opacity={0}>
          <animateTransform attributeName="transform" type="translate" values={`-4 ${dy};-40 ${dy - 34}`} dur="4.4s" begin={`${delay}s`} repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="scale" additive="sum" values={`${k * 0.6};${k}`} dur="4.4s" begin={`${delay}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.85;0" dur="4.4s" begin={`${delay}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  )
}

// Pintas luminosas da linha lateral, que pulsam em onda da raiz para a ponta da cauda (só revelada).
function Lumens({ points, strength }: { points: Pt[]; strength: number }) {
  const def = useDef()
  if (strength === 0) return null
  return (
    <g>
      {points.map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r="3.2" fill={def.url('ningyo-lumen')} opacity={strength}>
            {!STILL && <animate attributeName="opacity" values={`${num(strength * 0.3)};${strength};${num(strength * 0.3)}`} dur="2.4s" begin={`${num(k * 0.22)}s`} repeatCount="indefinite" />}
          </circle>
          <circle cx={x} cy={y} r="0.8" fill="#E8FFF8" opacity={strength} />
        </g>
      ))}
    </g>
  )
}

// Uma vez só, disparada pelo componente ao chegar à derrota: fica no último quadro, o desenho de antes de disparar.
const once = (frames: string[], dur: string) => (STILL ? null : <animate className="ningyo-once" attributeName="d" values={frames.join(';')} dur={dur} begin="indefinite" fill="freeze" />)

type TailColors = { body: string; belly: string; fin: string; edge: string; sheen: number }

/*
 * Luz que atravessa a membrana da nadadeira: faixas claras que correm da raiz para a borda, recortadas pela própria
 * nadadeira (que anda com os quadros), como o luar visto através de pano molhado.
 */
function FinLight({ fin, play }: { fin: string[]; play: (frames: string[]) => ReactNode }) {
  const def = useDef()
  return (
    <g>
      <clipPath id={def.id('ningyo-fin-clip')}>
        <path d={fin[fin.length - 1]}>{play(fin)}</path>
      </clipPath>
      <g clipPath={def.url('ningyo-fin-clip')}>
        {[0, 1, 2].map((k) => (
          <rect key={k} className="ningyo-fin-light" x="180" y="40" width="16" height="280" fill="#E8FFFA" opacity={0.14} transform="rotate(-24 360 180)" style={{ animationDelay: `${num(k * 1.3)}s` }} />
        ))}
      </g>
    </g>
  )
}
/**
 * Cauda desenhada pelos quadros: a nadadeira da cauda e a do dorso atrás do corpo, translúcidas, com os raios e a
 * borda; o corpo com o furta-cor, as escamas, as bordas claras de cada uma, o ventre, a linha lateral e o brilho do
 * dorso. play anima cada camada (em ciclo, ou uma vez na derrota).
 */
function TailBody({ t, c, play, torn, glow }: { t: TailArt[]; c: TailColors; play: (frames: string[]) => ReactNode; torn: boolean; glow: boolean }) {
  const def = useDef()
  const part = (key: Exclude<keyof TailArt, 'lumens' | 'glints' | 'tips'>) => t.map((f) => f[key])
  const last = t[t.length - 1]
  return (
    <g>
      <g className="ningyo-fin">
        <path d={last.fin} fill={c.fin} opacity={0.62}>{play(part('fin'))}</path>
        <path d={last.fin} fill={def.url('ningyo-fin-gloss')}>{play(part('fin'))}</path>
        <path d={last.finRays} fill="none" stroke={shade(c.fin, 0.5)} strokeWidth={0.7} strokeLinecap="round" opacity={0.8}>{play(part('finRays'))}</path>
        <path d={last.finRays} fill="none" stroke="#FFFFFF" strokeWidth={0.3} strokeLinecap="round" opacity={0.3} transform="translate(0.5 -0.4)">{play(part('finRays'))}</path>
        <path d={last.finVeins} fill="none" stroke={shade(c.fin, 0.6)} strokeWidth={0.35} strokeLinecap="round" opacity={0.5}>{play(part('finVeins'))}</path>
        <path d={last.finBones} fill="none" stroke={shade(c.fin, 0.45)} strokeWidth={0.35} strokeLinecap="round" opacity={0.55}>{play(part('finBones'))}</path>
        <FinLight fin={part('fin')} play={play} />
        <path d={last.finEdge} fill="none" stroke={c.edge} strokeWidth={1.1} strokeLinecap="round" opacity={0.75}>{play(part('finEdge'))}</path>
        {torn && <path className="ningyo-scales" d={last.tears} fill="none" stroke="#0E1418" strokeWidth={1.6} strokeLinecap="round">{play(part('tears'))}</path>}
      </g>
      <path d={last.dorsal} fill={c.fin} opacity={0.58}>{play(part('dorsal'))}</path>
      <path d={last.dorsalRays} fill="none" stroke={shade(c.fin, 0.5)} strokeWidth={0.6} strokeLinecap="round" opacity={0.75}>{play(part('dorsalRays'))}</path>
      <path d={last.dorsalBones} fill="none" stroke={shade(c.fin, 0.45)} strokeWidth={0.3} strokeLinecap="round" opacity={0.5}>{play(part('dorsalBones'))}</path>
      <path d={last.anal} fill={c.fin} opacity={0.55}>{play(part('anal'))}</path>
      <path d={last.analRays} fill="none" stroke={shade(c.fin, 0.5)} strokeWidth={0.5} strokeLinecap="round" opacity={0.7}>{play(part('analRays'))}</path>
      <path d={last.anal} fill="none" stroke={c.edge} strokeWidth={0.4} opacity={0.5}>{play(part('anal'))}</path>
      <path d={last.body} fill={c.body}>{play(part('body'))}</path>
      <path d={last.body} fill={def.url('ningyo-iridescence')} opacity={c.sheen}>{play(part('body'))}</path>
      <path d={last.platesA} fill={shade(c.body, 1.25)} opacity={0.35}>{play(part('platesA'))}</path>
      <path d={last.platesB} fill={shade(c.body, 0.8)} opacity={0.35}>{play(part('platesB'))}</path>
      <path d={last.belly} fill={c.belly}>{play(part('belly'))}</path>
      <path d={last.belly} fill={def.url('ningyo-belly-shade')}>{play(part('belly'))}</path>
      <path d={last.scutes} fill="none" stroke={shade(c.belly, 0.72)} strokeWidth={0.5} strokeLinecap="round" opacity={0.55}>{play(part('scutes'))}</path>
      <path d={last.scutes} fill="none" stroke="#FFFFFF" strokeWidth={0.3} strokeLinecap="round" opacity={0.3} transform="translate(-0.6 -0.3)">{play(part('scutes'))}</path>
      <path d={last.myomeres} fill="none" stroke={shade(c.body, 0.7)} strokeWidth={1.6} strokeLinejoin="round" opacity={0.18}>{play(part('myomeres'))}</path>
      <path d={last.myomeres} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinejoin="round" opacity={0.08} transform="translate(0.6 -0.6)">{play(part('myomeres'))}</path>
      <path d={last.gaps} fill="none" stroke={shade(c.belly, 1.1)} strokeWidth={1.2} strokeLinecap="round" opacity={0.55}>{play(part('gaps'))}</path>
      <path d={last.scales} fill="none" stroke={shade(c.body, 0.55)} strokeWidth={0.8} strokeLinecap="round" opacity={0.85}>{play(part('scales'))}</path>
      <path d={last.rims} fill="none" stroke="#C8F4EE" strokeWidth={0.45} strokeLinecap="round" opacity={c.sheen}>{play(part('rims'))}</path>
      <path d={last.line} fill="none" stroke={shade(c.body, 0.4)} strokeWidth={0.6} opacity={0.6}>{play(part('line'))}</path>
      <path d={last.pores} fill="none" stroke="#E8FFF8" strokeWidth={1} strokeLinecap="round" opacity={0.5}>{play(part('pores'))}</path>
      {/* Pulso de luz que corre pela linha lateral, da raiz para a ponta, quando ela se revela. */}
      {glow && <path className="ningyo-lateral" d={last.line} fill="none" stroke="#B8FFF0" strokeWidth={1.2} strokeLinecap="round" strokeDasharray="6 60" opacity={0.7}>{play(part('line'))}</path>}
      <path d={last.ridge} fill="none" stroke="#D8FFF6" strokeWidth={1.4} strokeLinecap="round" opacity={c.sheen * 0.7}>{play(part('ridge'))}</path>
      <path d={last.folds} fill="none" stroke="#0C1A1E" strokeWidth={0.7} strokeLinecap="round" opacity={0.55}>{play(part('folds'))}</path>
      <path d={last.folds} fill="none" stroke="#D8FFF6" strokeWidth={0.35} strokeLinecap="round" opacity={0.35} transform="translate(0.7 -0.5)">{play(part('folds'))}</path>
      <path d={last.sides} fill="none" stroke="#0C1A1E" strokeWidth={0.9}>{play(part('sides'))}</path>
    </g>
  )
}

/**
 * Laje de rocha: a pedra com a face escura e o alto iluminado pelo luar, os estratos, as fendas, a faixa lisa da maré
 * com a linha de sal, as cracas, as lapas, os mexilhões, as anêmonas, a estrela-do-mar, as algas e as poças que
 * refletem a lua. Na isca a concha está aberta ao lado dela.
 */
function Rock({ s, lure }: { s: number; lure: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d={ROCK} fill={def.url('ningyo-rock')} />
      <path d={TIDE_BAND} fill="#0E1418" opacity={0.45} />
      <path d={SALT} fill="none" stroke="#C8D4D0" strokeWidth={0.8} strokeDasharray="2 3 1 4" opacity={0.35} />
      <path d={STRATA} fill="none" stroke="#141A1E" strokeWidth={0.9} opacity={0.45} />
      <path d={STRATA} fill="none" stroke="#6A7478" strokeWidth={0.4} opacity={0.35} transform="translate(0 -1)" />
      <path d={CRACKS} fill="none" stroke="#0A0E10" strokeWidth={1.1} strokeLinejoin="round" opacity={0.7} />
      <path d={ROCK_TOP} fill={def.url('ningyo-rock-top')} />
      <path d={ROCK_EDGE} fill="none" stroke="#B4C4CC" strokeWidth={1} opacity={0.45} />
      {PUDDLES.map(([x, y, rx, ry]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#1A2830" opacity={0.8} />
          <ellipse cx={x + rx * 0.2} cy={y - ry * 0.2} rx={rx * 0.5} ry={ry * 0.35} fill="#D6E8F4" opacity={0.45}>
            {!STILL && <animate attributeName="opacity" values="0.45;0.25;0.45" dur={`${2 + x / 200}s`} repeatCount="indefinite" />}
          </ellipse>
        </g>
      ))}
      <g fill="none" strokeLinecap="round">
        <path d={WRACK} stroke="#3E4A1E" strokeWidth={2.2} />
        <path d={WRACK} stroke="#6E7E34" strokeWidth={0.6} opacity={0.7} />
        <path d={WRACK_LEAVES} stroke="#3E4A1E" strokeWidth={1.2} />
      </g>
      {BARNACLES.map(([x, y, r]) => (
        <g key={`${x} ${y}`}>
          <circle cx={x} cy={y} r={r} fill="#A8A08A" stroke="#3E3A30" strokeWidth={0.5} />
          <circle cx={x} cy={y - r * 0.15} r={r * 0.4} fill="#2E2A22" />
          <path d={`M${num(x - r * 0.7)} ${num(y - r * 0.4)}q${num(r * 0.3)} ${num(-r * 0.5)} ${num(r * 0.8)} ${num(-r * 0.6)}`} fill="none" stroke="#E0DACA" strokeWidth={0.3} opacity={0.6} />
        </g>
      ))}
      {LIMPETS.map(([x, y, r]) => (
        <g key={`${x} ${y}`}>
          <path d={`M${x - r} ${y}Q${x - r * 0.3} ${num(y - r * 1.3)} ${x + r} ${y}Z`} fill="#7A7060" stroke="#2E2A22" strokeWidth={0.4} />
          <path d={`M${x} ${num(y - r * 0.6)}L${num(x - r * 0.7)} ${y}M${x} ${num(y - r * 0.6)}L${x} ${y}M${x} ${num(y - r * 0.6)}L${num(x + r * 0.7)} ${y}`} fill="none" stroke="#C8BCA4" strokeWidth={0.3} opacity={0.6} />
        </g>
      ))}
      {MUSSELS.map(([x, y]) => (
        <g key={`${x} ${y}`} transform={`rotate(${num(-30 + noise(x) * 60)} ${x} ${y})`}>
          <ellipse cx={x} cy={y} rx="3.2" ry="1.5" fill="#1E2430" />
          <path d={`M${x - 2.6} ${y - 0.4}Q${x} ${y - 1.6} ${x + 2.6} ${y - 0.2}`} fill="none" stroke="#6A7A9A" strokeWidth={0.4} opacity={0.7} />
        </g>
      ))}
      {ANEMONES.map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx="3" ry="2.2" fill="#8A2A38" />
          <ellipse cx={x - 0.6} cy={y - 0.8} rx="1.2" ry="0.6" fill="#D86070" opacity={0.6} />
        </g>
      ))}
      <g transform={`rotate(14 ${pt(STARFISH)})`}>
        <path d={star(STARFISH, 6)} fill="#C8603A" stroke="#6A2A14" strokeWidth={0.5} strokeLinejoin="round" />
        {Array.from({ length: 5 }, (_, k) => <circle key={k} cx={add(STARFISH, polar(3.2, k * 72 - 78))[0]} cy={add(STARFISH, polar(3.2, k * 72 - 78))[1]} r="0.45" fill="#F0B070" />)}
      </g>
      {/* O pente largado na laje quando ela se revela; as pérolas do colar rolam até aqui a partir de 50%. */}
      {!lure && s < 4 && (
        <g transform="translate(286 220) rotate(-24)">
          <path d={COMB_BODY} fill={def.url('ningyo-lacquer')} stroke="#3A0A10" strokeWidth={0.4} />
          <path d={COMB_TEETH} fill="none" stroke="#5A1018" strokeWidth={0.7} strokeLinecap="round" />
          <path d={COMB_INLAY} fill="none" stroke="#E8F0F4" strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
        </g>
      )}
      <Shell open={lure} />
    </g>
  )
}

/**
 * Mar na frente da laje: a água que cobre o pedaço da cauda que está nela (na isca, a ponta com a nadadeira; na
 * derrota, a que escorregou), translúcida e com o reflexo do luar; a espuma e a renda de espuma que vão e vêm na base
 * da pedra, e os anéis que a nadadeira abre ao bater.
 */
function Surf({ under, dur, lure, s }: { under: string[]; dur: string; lure: boolean; s: number }) {
  const def = useDef()
  return (
    <g>
      <g clipPath={def.url('ningyo-below')}>
        <path d={under[under.length - 1]} fill={def.url('ningyo-sea')}>{flow(under, dur)}</path>
        <path d={`M150 ${WATERLINE + 6}H560M160 ${WATERLINE + 14}H550`} stroke="#9CC4D4" strokeWidth={0.8} strokeDasharray="10 7" opacity={0.25} />
      </g>
      <g className="ningyo-foam">
        <path d={FOAM} fill="none" stroke="#DCEEF4" strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />
        <path d={FOAM_LACE} fill="none" stroke="#E8F6FA" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
      </g>
      {lure && !STILL && [0, 1.1, 2.2].map((delay) => (
        <ellipse key={delay} cx="198" cy={WATERLINE + 4} rx="4" ry="1.2" fill="none" stroke="#DCEEF4" strokeWidth={0.7} opacity={0}>
          <animate attributeName="rx" values="4;22" dur="3.3s" begin={`${delay}s`} repeatCount="indefinite" />
          <animate attributeName="ry" values="1.2;4.4" dur="3.3s" begin={`${delay}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0" dur="3.3s" begin={`${delay}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
      {lure && !STILL && <Slap />}
      {!lure && s > 0 && <ellipse className="ningyo-pool" cx="500" cy={WATERLINE + 8} rx={20 + s * 14} ry={2 + s} fill={BLOOD} opacity={0.4} />}
    </g>
  )
}

// Feridas da cauda (≤75%, ≤50%, ≤25%): o rasgo, a carne viva onde as escamas saíram, o sangue que escorre e pinga.
function Wounds({ s }: { s: number }) {
  return (
    <g>
      {s >= 2 && RAW.map(([[x, y], r]) => (
        <g key={x} className="ningyo-wound">
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.7} fill="#9A2A36" />
          <ellipse cx={x - r * 0.2} cy={y - r * 0.2} rx={r * 0.5} ry={r * 0.3} fill="#D86070" opacity={0.6} />
          <path d={`M${num(x - r)} ${y}q${num(r * 0.3)} ${num(-r)} ${num(r)} ${num(-r * 0.8)}M${num(x + r * 0.2)} ${num(y + r * 0.6)}q${num(r * 0.6)} -1 ${num(r)} ${num(-r * 0.4)}`} fill="none" stroke="#B8F0E4" strokeWidth={0.4} opacity={0.6} />
        </g>
      ))}
      {WOUNDS.slice(0, s).map((w, k) => (
        <g key={k} className="ningyo-wound" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={w.d} stroke="#2A0A10" strokeWidth={3} />
          <path d={w.d} stroke="#C8384A" strokeWidth={1.2} />
          <path d={w.d} stroke="#F09098" strokeWidth={0.3} opacity={0.7} transform="translate(-0.4 -0.4)" />
          {w.ends.map(([x, y]) => <path key={x} className="ningyo-ooze" d={`M${x} ${y}c1 4 0 8 1 14`} stroke={BLOOD} strokeWidth={2} />)}
          {w.ends.map(([x, y], n) => (
            <circle key={`d${x}`} className="ningyo-drop" cx={x} cy={y + 14} r="1.2" fill={BLOOD} style={{ '--fall': `${num(WATERLINE - y - 10)}px`, animationDelay: `${num(n * 0.7 + k * 0.4)}s` } as CSSProperties} />
          ))}
        </g>
      ))}
    </g>
  )
}

// Golpe do aluno: escamas furta-cor e gotas que voam do lugar atingido.
function Shards({ s, color }: { s: number; color: string }) {
  return (
    <g className="ningyo-shards" transform="translate(440 224)">
      {SHARDS.map(([dx, dy], k) => (
        <g key={k} style={{ '--dx': `${dx * 1.6}px`, '--dy': `${dy * 1.6}px` } as CSSProperties}>
          {k % 2 ? <circle r={1.4 + (k % 3) * 0.5} fill="#D8ECF4" /> : <path d="M-2 -1.6Q2.4 -1.6 2.4 0Q2.4 1.6 -2 1.6Q-0.4 0 -2 -1.6Z" fill={color} stroke="#C8F4EE" strokeWidth={0.3} opacity={1 - s * 0.15} />}
        </g>
      ))}
    </g>
  )
}

// Ataque: o grito do peixe sai da boca em anéis que se abrem para o lado do aluno, e a cauda chicoteia jogando água.
function Shriek({ mouth }: { mouth: Pt }) {
  return (
    <g className="ningyo-shriek" transform={`translate(${pt(mouth)})`}>
      {SHRIEK.map(({ delay, d }) => (
        <g key={delay} style={{ animationDelay: `${delay}s` }}>
          <path d={d} fill="none" stroke="#C8ECF4" strokeWidth={2.4} strokeLinecap="round" opacity={0.6} />
          <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}
const LASH_SPRAY = Array.from({ length: 12 }, (_, k): Pt => polar(40 + noise(k + 120) * 50, -150 + k * 10 + (noise(k + 121) - 0.5) * 10))

/*
 * Corpo em movimento. O braço que penteia (6 s) puxa o seio de cá: ele sobe e gira a ponta para o lado do braço
 * quanto mais o braço se ergue, e a pele se estica do seio para a axila; quando a mão volta depressa ao alto (70% do
 * ciclo), os dois seios quicam e assentam, o de lá menos e um pouco depois. Os quadros são mais finos que os do braço
 * (o quique dura meio segundo). O pivô de cada seio é a raiz, no alto dele, relativo a (362, 141), o transform-origin
 * de .ningyo-jiggle, que o CSS aplica também a este transform.
 */
const BOUNCE_FRAMES = 64
// Elevação do braço (1 com a mão no queixo, 0 no quadril) e o quique depois da volta rápida, amortecido.
const lift = (u: number) => 1 - stroke(u)
const settle = (u: number, lag: number) => {
  const v = (u - 0.84 - lag + 1) % 1
  return v < 0.3 ? Math.sin((v / 0.3) * 3 * Math.PI) * (1 - v / 0.3) ** 1.6 : 0
}
const BOUNCE = Array.from({ length: BOUNCE_FRAMES + 1 }, (_, i) => i / BOUNCE_FRAMES)
// Por seio: quanto sobe e gira com o braço, e quanto quica (o de lá menos, um pouco depois).
const PULL: [number, number, number, number][] = [[2.6, 6, 1.4, 0], [0.6, 1.2, 0.9, 0.03]]

/*
 * Movimento de cada seio num ciclo, nos quadros de BOUNCE: o deslocamento vertical, o giro em volta da raiz, a escala
 * vertical e a forma (Form). Na isca vem do braço que penteia; revelada, do balanço do tronco; derrotada, não há.
 */
type Motion = { ty: number[]; rot: number[]; sy: number[]; form: Form[] }
// Na isca o seio de cá é o puxado: a encosta de fora sobe para a axila e a metade de baixo encurta; no quique, ela
// desce e alarga, sobe e afina, e assenta. O de lá só acompanha de leve.
const lureForm = (k: number, u: number): Form => {
  const l = lift(u) * (k ? 0.22 : 1)
  const b = settle(u, PULL[k][3]) * PULL[k][2]
  return { lift: 3.2 * l, lean: 1.6 * l, sag: -0.08 * l + 0.09 * b, spread: 0.05 * b - 0.03 * l }
}
const lureMotion = (k: number): Motion => {
  const [up, deg, bob, lag] = PULL[k]
  return {
    ty: BOUNCE.map((u) => -up * lift(u) + bob * settle(u, lag)),
    rot: BOUNCE.map((u) => deg * lift(u) - 1.2 * settle(u, lag)),
    sy: BOUNCE.map((u) => 1 + 0.03 * lift(u) * (k ? 0.3 : 1) - 0.015 * settle(u, lag)),
    form: BOUNCE.map((u) => lureForm(k, u)),
  }
}
// Balanço do tronco revelado, como em ningyo-sway no CSS (0 → −2,4° a 25% → 1,8° a 75% → 0, com ease-in-out).
const SWAY_KEYS: [number, number][] = [[0, 0], [0.25, -2.4], [0.75, 1.8], [1, 0]]
const swayAt = (u: number) => {
  const j = Math.max(1, SWAY_KEYS.findIndex(([t]) => t >= u))
  const [[t0, a0], [t1, a1]] = [SWAY_KEYS[j - 1], SWAY_KEYS[j]]
  return a0 + (a1 - a0) * ease((u - t0) / (t1 - t0))
}
/*
 * Resposta do seio ao balanço: massa presa numa mola amortecida (três oscilações por ciclo, amortecimento de 0,3),
 * empurrada pela aceleração do giro do tronco. Integra quatro ciclos para sair do repouso, guarda o último e normaliza
 * para o maior desvio valer 1. Onde o balanço vira (a cada chave), a aceleração salta e o seio dá o quique de volta.
 */
const SPRING = (() => {
  const n = 480
  const omega = 2 * Math.PI * 3
  const acc = (j: number) => (swayAt(((j + 1) % n) / n) - 2 * swayAt(j / n) + swayAt(((j - 1 + n) % n) / n)) * n * n
  const out: number[] = []
  let [x, v] = [0, 0]
  for (let c = 0; c < 4; c++) {
    for (let j = 0; j < n; j++) {
      v += (-omega * omega * x - 2 * 0.3 * omega * v - acc(j)) / n
      x += v / n
      if (c === 3) out.push(x)
    }
  }
  const peak = Math.max(...out.map(Math.abs))
  return out.map((x) => x / peak)
})()
const springAt = (u: number) => SPRING[Math.round(((u + 1) % 1) * (SPRING.length - 1))]
// Revelada: o seio gira menos que o tronco (o peso fica para baixo) e balança atrás dele; o de lá um pouco depois.
const swingMotion = (k: number, amp: number): Motion => {
  const lag = k * 0.04
  const x = BOUNCE.map((u) => springAt(u - lag) * amp)
  return {
    ty: x.map((d) => 1.1 * d),
    rot: BOUNCE.map((u, i) => -0.45 * swayAt(u) * amp + 1.4 * x[i]),
    sy: x.map((d) => 1 - 0.02 * d),
    // O de cá ainda é puxado pelo braço que chama: sobe quando o punho sobe (o mesmo ciclo de reachAt).
    form: x.map((d, i) => ({ lift: k ? 0 : -1.2 * amp * Math.sin(2 * Math.PI * (BOUNCE[i] + 0.4)), lean: 0.4 * d, sag: 0.07 * d, spread: 0.03 * d })),
  }
}
const bustMotion = (lure: boolean, amp: number) => (lure ? BUST.map((_, k) => lureMotion(k)) : amp > 0 ? BUST.map((_, k) => swingMotion(k, amp)) : null)

// Leva o seio pelo movimento: o deslocamento, o giro em volta da raiz (relativo a (362, 141), o transform-origin de
// .ningyo-jiggle, que o CSS aplica também a este transform) e a escala vertical.
function Sway({ k, m, dur }: { k: number; m: Motion; dur: string }) {
  if (STILL) return null
  const [[x, y]] = BUST[k]
  const timing = { dur, repeatCount: 'indefinite' }
  return (
    <>
      <animateTransform attributeName="transform" type="translate" values={m.ty.map((v) => `0 ${num(v)}`).join(';')} {...timing} />
      <animateTransform attributeName="transform" type="rotate" additive="sum" values={m.rot.map((r) => `${num(r)} ${x - 362} ${y - 14 - 141}`).join(';')} {...timing} />
      <animateTransform attributeName="transform" type="scale" additive="sum" values={m.sy.map((v) => `1 ${v.toFixed(3)}`).join(';')} {...timing} />
    </>
  )
}
// A forma do seio (ou de uma linha dele) quadro a quadro, para o desenho, o recorte e o contorno andarem juntos.
const morph = (k: number, m: Motion | undefined, draw: (c: Pt, side: number, f: Form) => string, dur: string) => (m ? flow(m.form.map((f) => draw(...BUST[k], f)), dur) : null)

// Pele que o braço erguido estica: a axila que se abre, a borda do peitoral que sobe do seio para o braço e a dobra
// macia sob a axila quando o braço desce.
const ARMPIT: Pt = [334.6, 140]
const PEC_STRETCH = 'M333.4 140.6C336 144 338.6 147 341.6 149'
const LAT_EDGE = 'M333 146C333.6 152 334.4 158 335 163'
function Stretch({ flesh, tone }: { flesh: string; tone: string }) {
  const def = useDef()
  if (STILL) return null
  const timing = { dur: '6s', repeatCount: 'indefinite' }
  const raised = BOUNCE.map((u) => num(lift(u))).join(';')
  return (
    <g fill="none" strokeLinecap="round">
      <ellipse cx={ARMPIT[0]} cy={ARMPIT[1]} rx="3.2" ry="6" fill={def.url('ningyo-under')} opacity={0}>
        <animate attributeName="opacity" values={BOUNCE.map((u) => num(0.85 * lift(u))).join(';')} {...timing} />
      </ellipse>
      <path d={PEC_STRETCH} stroke={flesh} strokeWidth={1.4} opacity={0}>
        <animate attributeName="opacity" values={BOUNCE.map((u) => num(0.22 * lift(u))).join(';')} {...timing} />
      </path>
      <path d={PEC_STRETCH} stroke={GLOW} strokeWidth={0.5} opacity={0} transform="translate(-0.6 -0.8)">
        <animate attributeName="opacity" values={raised} {...timing} />
      </path>
      <path d={LAT_EDGE} stroke={tone} strokeWidth={0.7} opacity={0}>
        <animate attributeName="opacity" values={BOUNCE.map((u) => num(0.3 * lift(u))).join(';')} {...timing} />
      </path>
      <path d="M333.6 138.4Q336 140.6 338.8 140" stroke={tone} strokeWidth={0.6} opacity={0.4}>
        <animate attributeName="opacity" values={BOUNCE.map((u) => num(0.4 * (1 - lift(u)))).join(';')} {...timing} />
      </path>
    </g>
  )
}

// Respiração vista na pele: as costelas de baixo se abrem e marcam mais no fim da inspiração, a barriga recua e o
// umbigo sobe de leve; corre no ciclo de .ningyo-breath (CSS), pela variável --cycle.
function Breathing({ tone, flesh }: { tone: string; flesh: string }) {
  return (
    <g className="ningyo-ribs" fill="none" strokeLinecap="round">
      <path d="M338 176C340 177.4 342.6 178 345 177.6M386 176C384 177.4 381.4 178 379 177.6" stroke={flesh} strokeWidth={0.6} opacity={0.2} />
      <path d="M352 166C356 168 368 168 372 166" stroke={tone} strokeWidth={1.6} opacity={0.06} />
      <path d="M346 170C350 173 354 174 358 174M378 170C374 173 370 174 366 174" stroke={flesh} strokeWidth={0.5} opacity={0.18} />
    </g>
  )
}

// Poros e o veludo fino da pele molhada, espalhados pelo tronco (fora do esterno), que pegam a luz em pontos.
const PORES: Pt[] = Array.from({ length: 70 }, (_, i): Pt => [334 + 56 * noise(i * 1.7 + 300), 122 + 82 * noise(i * 2.9 + 301)]).filter(([x, y]) => Math.abs(x - 362) > 2 && y < 202)
// Brilho do luar que escorrega pela pele molhada do flanco de lá e do ombro, com o balanço do tronco.
const MOON_STREAKS = ['M386 134C388.4 142 389 152 388 162', 'M384 170C385.6 178 385.4 186 386.4 194', 'M372 121C377 123 382 125 386 128']
function WetSkin({ lure }: { lure: boolean }) {
  return (
    <g fill="none" strokeLinecap="round">
      {PORES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k % 3 ? 0.18 : 0.28} fill={k % 3 ? '#FFFFFF' : '#8A6A60'} opacity={k % 3 ? 0.25 : 0.08} />)}
      {MOON_STREAKS.map((d, k) => (
        <path key={d} d={d} stroke="#FFFFFF" strokeWidth={0.7} opacity={0.12} strokeDasharray="6 14">
          {!STILL && <animate attributeName="stroke-dashoffset" values="0;-20" dur={`${lure ? 3.4 + k : 5 + k}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}

/*
 * Músculos e ossos dos braços, desenhados para cada quadro (o braço que penteia anima junto com eles): o deltoide que
 * cobre o ombro e desce em ponta até um terço do braço, o bíceps na frente e o tríceps atrás, o cotovelo com a ponta
 * do olécrano, o volume do antebraço perto do cotovelo afinando em tendões até o punho, o osso do punho e a dobra
 * dele. side escolhe o lado da luz (o de cima); tudo em traço macio, como as outras sombras da pele.
 */
type ArmMuscles = { deltoid: string; biceps: string; triceps: string; olecranon: string; brachio: string; tendons: string; wrist: string; styloid: Pt }
const along = (a: Pt, b: Pt, r1: number, r2: number, side: number) => (t: number, k: number) => add(mix(a, b, t), polar((r1 + (r2 - r1) * t) * k, side))
const armMuscles = (s: Pt, e: Pt, w: Pt, [r1, r2, r3]: number[]): ArmMuscles => {
  const [lu, lf] = [litSide(s, e), litSide(e, w)]
  const U = along(s, e, r1, r2, lu)
  const F = along(e, w, r2, r3, lf)
  const outer = add(e, polar(r2 * 0.9, angleOf([0, 0], add(polar(1, angleOf(e, s)), polar(1, angleOf(e, w)))) + 180))
  return {
    deltoid: `M${pt(U(0.02, 0.95))}Q${pt(U(0.22, 0.7))} ${pt(U(0.38, -0.1))}Q${pt(U(0.26, -0.7))} ${pt(U(0.08, -0.9))}`,
    biceps: `M${pt(U(0.42, 0.55))}Q${pt(U(0.62, 0.82))} ${pt(U(0.86, 0.45))}`,
    triceps: `M${pt(U(0.36, -0.5))}Q${pt(U(0.6, -0.78))} ${pt(U(0.84, -0.4))}`,
    olecranon: `M${pt(add(outer, polar(1.6, angleOf(e, outer) + 90)))}Q${pt(add(outer, polar(1.2, angleOf(e, outer))))} ${pt(add(outer, polar(1.6, angleOf(e, outer) - 90)))}`,
    brachio: `M${pt(F(0.04, 0.9))}Q${pt(F(0.24, 1.05))} ${pt(F(0.5, 0.6))}`,
    tendons: `M${pt(F(0.55, 0.25))}L${pt(F(0.92, 0.2))}M${pt(F(0.6, -0.2))}L${pt(F(0.92, -0.15))}`,
    wrist: `M${pt(F(0.97, 0.8))}Q${pt(F(1.01, 0))} ${pt(F(0.97, -0.8))}`,
    styloid: F(0.95, -0.85),
  }
}
const MUSCLE_KEYS: Exclude<keyof ArmMuscles, 'styloid'>[] = ['deltoid', 'biceps', 'triceps', 'olecranon', 'brachio', 'tendons', 'wrist']
const FAR_MUSCLES = [armMuscles(FAR_SHOULDER, FAR_ELBOW, FAR_WRIST, [6.6, 5.2, 4.6])]
const COMB_MUSCLES = COMB_ALL.map(({ elbow, wrist }) => armMuscles(SHOULDER, elbow, wrist, [7, 5.4, 4.6]))
function Muscles({ frames, tone, glow, dur }: { frames: ArmMuscles[]; tone: string; glow: string; dur: string }) {
  const look: Record<(typeof MUSCLE_KEYS)[number], { stroke: string; strokeWidth: number; opacity: number }> = {
    deltoid: { stroke: tone, strokeWidth: 0.6, opacity: 0.3 },
    biceps: { stroke: glow, strokeWidth: 0.9, opacity: 0.3 },
    triceps: { stroke: tone, strokeWidth: 1.2, opacity: 0.14 },
    olecranon: { stroke: tone, strokeWidth: 0.6, opacity: 0.45 },
    brachio: { stroke: glow, strokeWidth: 0.8, opacity: 0.32 },
    tendons: { stroke: tone, strokeWidth: 0.35, opacity: 0.22 },
    wrist: { stroke: tone, strokeWidth: 0.45, opacity: 0.4 },
  }
  return (
    <g fill="none" strokeLinecap="round">
      {MUSCLE_KEYS.map((key) => <path key={key} d={frames[0][key]} {...look[key]}>{flow(frames.map((f) => f[key]), dur)}</path>)}
      <Follow at={frames.map((f) => f.styloid)} dur={dur}>
        <circle r="0.7" fill={glow} opacity={0.35} />
      </Follow>
    </g>
  )
}

// Ombro de cá em volume: a curva do deltoide por cima da junta, onde a luz das lanternas bate, e a cova que se forma
// na frente do ombro quando o braço sobe (na isca, com o pente). Com o braço erguido o deltoide se junta e sobe para
// o pescoço, a ponta do acrômio afunda numa covinha e o trapézio encurta.
const SHOULDER_CAP = 'M326.4 134C327.6 129.6 330.6 127 334.6 126.6C338 126.4 340.6 128 341.6 130.4'
const SHOULDER_BUNCH = 'M327.6 131.6C329 127.8 332 126 335.4 126C338.2 126.2 340.2 127.6 341 129.6'
const TRAPEZIUS_RAISED = 'M347.4 115.6C344.4 118.8 341.6 121.6 338.4 124.8'
// Mistura dois caminhos de mesma estrutura, número a número (t = 0 é o primeiro, 1 o segundo).
const blend = (a: string, b: string, t: number) => {
  const to = b.match(/-?[\d.]+/g) ?? []
  let i = 0
  return a.replace(/-?[\d.]+/g, (n) => num(+n + (+to[i++] - +n) * t))
}
function ShoulderCap({ flesh, lure }: { flesh: string; lure: boolean }) {
  const timing = { dur: '6s', repeatCount: 'indefinite' }
  const raised = (a: number, b: number) => BOUNCE.map((u) => num(a + (b - a) * lift(u))).join(';')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={SHOULDER_CAP} stroke={GLOW} strokeWidth={1.1} opacity={0.35}>
        {lure && !STILL && <animate attributeName="d" values={BOUNCE.map((u) => blend(SHOULDER_CAP, SHOULDER_BUNCH, lift(u))).join(';')} {...timing} />}
      </path>
      <path d="M335.4 131.4Q337.6 134 337.8 137.4" stroke={flesh} strokeWidth={0.9} opacity={0.18}>
        {lure && !STILL && <animate attributeName="opacity" values={raised(0.08, 0.38)} {...timing} />}
      </path>
      {lure && (
        <g>
          <circle cx="336.4" cy="130.2" r="0.9" fill={flesh} stroke="none" opacity={0}>
            {!STILL && <animate attributeName="opacity" values={raised(0, 0.3)} {...timing} />}
          </circle>
          <path d={TRAPEZIUS_RAISED} stroke={flesh} strokeWidth={0.8} opacity={0}>
            {!STILL && <animate attributeName="opacity" values={raised(0, 0.26)} {...timing} />}
          </path>
        </g>
      )}
    </g>
  )
}

/*
 * Cintura que torce: do lado para onde o tronco pende a pele junta numa dobra acima do quadril e o oblíquo marca; do
 * outro lado ela se estica e pega luz. Revelada, segue o balanço do tronco (ningyo-sway); na isca, o braço que penteia
 * estica o flanco de cá quando sobe.
 */
const WAIST_FOLDS = ['M336.6 170C339 172.2 341.6 173 344.2 172.6M337.6 176C339.8 177.6 342 178 344.2 177.6', 'M387.4 170C385 172.2 382.4 173 379.8 172.6M386.4 176C384.2 177.6 382 178 379.8 177.6']
const WAIST_STRETCH = ['M335.6 160C337 168 338.6 176 338.8 184', 'M388.4 160C387 168 385.4 176 385.2 184']
function Twist({ lure, amp, dur, flesh }: { lure: boolean; amp: number; dur: string; flesh: string }) {
  if (STILL || (!lure && amp === 0)) return null
  const timing = { dur: lure ? '6s' : dur, repeatCount: 'indefinite' }
  // Quanto cada lado dobra (0 a 1) em cada quadro: o de cá quando o tronco pende para a esquerda, o de lá para a direita.
  const bend = (k: number) => BOUNCE.map((u) => (lure ? (k ? 0.5 * lift(u) : 0) : Math.max(0, k ? swayAt(u) / 1.8 : -swayAt(u) / 2.4) * amp))
  const stretch = (k: number) => BOUNCE.map((u) => (lure ? (k ? 0 : lift(u)) : Math.max(0, k ? -swayAt(u) / 2.4 : swayAt(u) / 1.8) * amp))
  return (
    <g fill="none" strokeLinecap="round">
      {WAIST_FOLDS.map((d, k) => (
        <path key={d} d={d} stroke={flesh} strokeWidth={0.7} opacity={0}>
          <animate attributeName="opacity" values={bend(k).map((b) => num(0.4 * b)).join(';')} {...timing} />
        </path>
      ))}
      {WAIST_STRETCH.map((d, k) => (
        <path key={d} d={d} stroke={GLOW} strokeWidth={0.8} opacity={0}>
          <animate attributeName="opacity" values={stretch(k).map((b) => num(0.3 * b)).join(';')} {...timing} />
        </path>
      ))}
    </g>
  )
}

/*
 * Garganta que canta (isca): enquanto ela canta de olhos fechados (até 45% do ciclo de 18 s do rosto), a laringe sobe
 * e desce com as notas, os músculos do pescoço marcam mais e a cova do colo pulsa com o fôlego; depois ela para.
 */
const LARYNX = 'M359.4 108.6C360.6 110.4 362.8 110.8 364.2 109.4'
const SCM_SINGING = 'M348.8 100.6C351 106 354.2 111.6 357.6 117.4M360.4 99.6C360.2 105 360.8 110.4 362.6 116.6'
function Croon({ flesh }: { flesh: string }) {
  if (STILL) return null
  const song = { dur: '18s', repeatCount: 'indefinite', keyTimes: '0;0.44;0.47;0.98;1' }
  return (
    <g fill="none" strokeLinecap="round" opacity={0}>
      <animate attributeName="opacity" values="1;1;0;0;1" {...song} />
      <path d={LARYNX} stroke={flesh} strokeWidth={0.7} opacity={0.35}>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -0.9;0 0.2;0 -0.5;0 0" dur="1.1s" repeatCount="indefinite" />
      </path>
      <path d={LARYNX} stroke={GLOW} strokeWidth={0.5} opacity={0.4} transform="translate(0 -0.6)">
        <animateTransform attributeName="transform" type="translate" values="0 -0.6;0 -1.5;0 -0.4;0 -1.1;0 -0.6" dur="1.1s" repeatCount="indefinite" />
      </path>
      <path d={SCM_SINGING} stroke={flesh} strokeWidth={0.6} opacity={0.22}>
        <animate attributeName="opacity" values="0.12;0.3;0.12" dur="2.2s" repeatCount="indefinite" />
      </path>
      <path d={NOTCH} fill={flesh} stroke="none" opacity={0.2}>
        <animate attributeName="opacity" values="0.1;0.32;0.1" dur="2.2s" repeatCount="indefinite" />
      </path>
    </g>
  )
}

/*
 * Leque de escamas da cintura, uma a uma: cada escama com o brilho furta-cor na parte de cima, a sombra que ela faz
 * na de baixo e a borda clara; o brilho corre pela fileira como a luz andando no peixe que respira.
 */
const SEAM_CENTERS = Array.from({ length: 9 }, (_, k) => 333.5 + k * 7)
function SeamScales({ sheen, body }: { sheen: number; body: string }) {
  return (
    <g strokeLinecap="round">
      {SEAM_CENTERS.map((x, k) => (
        <g key={x}>
          <path d={`M${x - 3.5} 204Q${x} 197 ${x + 3.5} 204Q${x} 201.6 ${x - 3.5} 204Z`} fill="#FFFFFF" opacity={0.12} />
          <path d={`M${x - 3.2} 206.6Q${x} 204.4 ${x + 3.2} 206.6`} fill="none" stroke={shade(body, 0.55)} strokeWidth={0.6} opacity={0.6} />
          <ellipse cx={x - 0.8} cy="200.6" rx="1.4" ry="0.6" fill={k % 2 ? '#D8A8F0' : '#9AF0E8'} opacity={sheen * 0.5}>
            {!STILL && <animate attributeName="opacity" values={`${num(sheen * 0.2)};${num(sheen * 0.9)};${num(sheen * 0.2)}`} dur="3.2s" begin={`${num(k * 0.18)}s`} repeatCount="indefinite" />}
          </ellipse>
        </g>
      ))}
      <path d={`M329 209.6${SEAM_CENTERS.map((x) => `Q${x} 206.6 ${x + 3.5} 209.6`).join('')}`} fill="none" stroke="#C8F4EE" strokeWidth={0.4} opacity={0.35} />
    </g>
  )
}

// Virilha: as linhas que descem do osso do quadril para dentro, até onde a pele vira escama, e a luz entre elas.
const GROIN = 'M341.6 194.6C344.4 197.6 347.6 200.4 351.4 203M382.4 194.6C379.6 197.6 376.4 200.4 372.6 203'
const GROIN_LIGHT = 'M355 197.6C359.4 199.4 364.6 199.4 369 197.6'
function HipLines({ flesh }: { flesh: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={GROIN} stroke={flesh} strokeWidth={1.2} opacity={0.12} />
      <path d={GROIN} stroke={flesh} strokeWidth={0.45} opacity={0.3} />
      <path d={GROIN_LIGHT} stroke={GLOW} strokeWidth={1.4} opacity={0.12} />
    </g>
  )
}

/*
 * Água correndo pela pele: os fios que descem do ombro, do flanco e da barriga em traço que anda, e um véu de água
 * que desce pelo colo de tempos em tempos (a onda que bateu na laje), mais forte e mais frequente a cada faixa.
 */
const FILM = 'M340 124C350 128 374 128 386 124L388 150C374 154 350 154 336 150Z'
function WaterFilm({ s, dead }: { s: number; dead: boolean }) {
  const def = useDef()
  if (STILL || dead) return null
  const every = `${num(14 - s * 2.5)}s`
  return (
    <g fill="none" strokeLinecap="round">
      <path d={STREAMS} stroke="#FFFFFF" strokeWidth={0.6} strokeDasharray="5 9" opacity={0.3}>
        <animate attributeName="stroke-dashoffset" values="14;0" dur="1.8s" repeatCount="indefinite" />
      </path>
      <path d={FILM} fill={def.url('ningyo-film')} stroke="none" opacity={0}>
        <animate attributeName="opacity" values="0;0.8;0.5;0" keyTimes="0;0.06;0.2;1" dur={every} repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="translate" values="0 -6;0 2;0 30" keyTimes="0;0.2;1" dur={every} repeatCount="indefinite" />
      </path>
    </g>
  )
}

// Onda do golpe: a água que bate no corpo dela escorre pelo colo, pelos seios e pela barriga em fios largos, uma vez.
const WASH = ['M340 128C341 140 340 152 342 166C343 176 342 186 344 198', 'M352 126C352 134 350 142 350 150C350 158 353 166 354 176', 'M372 126C373 136 376 144 376 152C376 160 372 170 371 182', 'M384 128C386 140 388 150 387 164C386 176 386 188 388 200']
function Wash() {
  return (
    <g className="ningyo-wash" fill="none" stroke="#E8F6FC" strokeLinecap="round">
      {WASH.map((d, k) => <path key={d} d={d} strokeWidth={1.6 - (k % 2) * 0.5} style={{ animationDelay: `${num(k * 0.07)}s` }} />)}
    </g>
  )
}

/*
 * Brilho que corre pelas escamas da cauda: pontos ao longo do dorso que acendem um depois do outro, da raiz para a
 * ponta, como a luz da lua escorrendo pelo peixe que se mexe; cada ponto segue a cauda quadro a quadro.
 */
function TailGlints({ frames, sheen, dur }: { frames: TailArt[]; sheen: number; dur: string }) {
  if (STILL || sheen < 0.15) return null
  return (
    <g>
      {frames[0].glints.map((_, n) => (
        <Follow key={n} at={frames.map((f) => f.glints[n])} dur={dur}>
          <g opacity={0}>
            <animate attributeName="opacity" values={`0;${num(sheen * 1.4)};0;0`} keyTimes="0;0.08;0.2;1" dur="3.6s" begin={`${num(n * 0.16)}s`} repeatCount="indefinite" />
            <path d="M-2.2 0H2.2M0 -1.4V1.4" stroke="#F4FFFC" strokeWidth={0.45} strokeLinecap="round" />
            <circle r="0.7" fill="#FFFFFF" />
          </g>
        </Follow>
      ))}
    </g>
  )
}

/*
 * Revelação: o calor da moça escorre do corpo de cima para baixo, uma faixa de luz furta-cor sobe da cintura até o
 * colo e, atrás dela, uma onda de escamas sobe pela pele e recua. Ao voltar à isca (hide), o contrário: o frio do peixe
 * escorre para cima e some, e as escamas descem de volta para a cintura.
 */
const META_ROWS = Array.from({ length: 12 }, (_, r) => 206 - r * 7)
function Metamorphosis({ hide }: { hide: boolean }) {
  const def = useDef()
  return (
    <g className={`ningyo-meta${hide ? ' hide' : ''}`}>
      <rect className="ningyo-drain" x="310" y="110" width="100" height="110" fill={hide ? SKIN[0] : LURE_SKIN} />
      {META_ROWS.map((y, r) => (
        <g key={y} className="ningyo-meta-row" style={{ animationDelay: `${num((hide ? 11 - r : r) * 0.07 + 0.3)}s` }} fill="none" stroke="#9AF0E8" strokeWidth={0.7} strokeLinecap="round">
          {Array.from({ length: 10 }, (_, c) => <path key={c} d={`M${316 + c * 9 + (r % 2) * 4.5} ${y}q3 3.4 6 0`} />)}
        </g>
      ))}
      <rect className="ningyo-meta-band" x="310" y="196" width="100" height="14" fill={def.url('ningyo-band')} />
    </g>
  )
}

// Bafo frio do peixe na noite de inverno: a cada expiração (a segunda metade do fôlego) uma nuvem fina sai da boca,
// cresce e deriva para o lado do aluno, apagando.
function ColdBreath({ mouth, cycle }: { mouth: Pt; cycle: number }) {
  if (STILL) return null
  return (
    <g transform={`translate(${pt(mouth)})`} fill="#E8F2F8">
      {[0, 0.12, 0.24].map((delay, k) => {
        const timing = { keyTimes: '0;0.5;0.62;1', dur: `${cycle}s`, begin: `${num(delay * cycle)}s`, repeatCount: 'indefinite' }
        return (
          <ellipse key={k} rx="1" ry="0.6" opacity={0}>
            <animate attributeName="opacity" values={`0;0;${num(0.24 - k * 0.05)};0`} {...timing} />
            <animate attributeName="cx" values={`0;0;${-4 - k * 3};${-18 - k * 6}`} {...timing} />
            <animate attributeName="cy" values={`0;0;-1;${-6 - k * 2}`} {...timing} />
            <animate attributeName="rx" values="1;1;3;8" {...timing} />
            <animate attributeName="ry" values="0.6;0.6;1.6;4" {...timing} />
          </ellipse>
        )
      })}
    </g>
  )
}

// Luz quente das lanternas dos barcos batendo no lado de cá do corpo (no flanco, no ombro e no seio de cá), que
// tremula com a chama; enquanto os fogos ainda ardem (na isca e até 50%).
function LanternWarmth() {
  const def = useDef()
  return (
    <ellipse cx="332" cy="152" rx="20" ry="44" fill={def.url('ningyo-lantern')} opacity={0.8}>
      {!STILL && <animate attributeName="opacity" values="0.8;0.55;0.9;0.62;0.8" dur="1.5s" repeatCount="indefinite" />}
    </ellipse>
  )
}

/*
 * Pedra molhada onde ela está: a mancha escura da água que escorre do corpo e da cauda, o brilho do luar na borda
 * dela, os fios que descem pela face da laje até o mar e as gotas que pingam da borda. Na isca a água corre pela
 * esquerda, por onde a cauda desce; revelada, pela direita, embaixo do arco; derrotada, junta sangue.
 */
const WET_LURE = { patch: 'M250 238C262 228 290 220 330 216C362 213 390 214 404 218C390 224 360 226 330 228C300 230 270 236 250 238Z', runs: 'M256 238C254 246 256 254 254 262M268 234C268 242 266 250 268 258M392 226C394 236 392 246 394 256', ends: [[254, 262], [268, 258], [394, 256]] as Pt[] }
const WET_FIGHT = { patch: 'M320 216C350 212 400 212 440 216C456 218 464 222 466 228C440 226 400 224 360 224C340 224 326 222 320 216Z', runs: 'M448 226C452 236 450 246 454 256M462 228C466 238 470 248 470 260M340 228C340 238 342 248 340 258', ends: [[454, 256], [470, 260], [340, 258]] as Pt[] }
function WetRock({ lure, dead }: { lure: boolean; dead: boolean }) {
  const { patch, runs, ends } = lure ? WET_LURE : WET_FIGHT
  return (
    <g>
      <path d={patch} fill="#0A1216" opacity={0.45} />
      <path d={patch} fill="none" stroke={MOON} strokeWidth={0.5} opacity={0.18} />
      {dead && <path d={patch} fill={BLOOD} opacity={0.25} />}
      <path d={runs} fill="none" stroke="#0A1216" strokeWidth={2.4} strokeLinecap="round" opacity={0.35} />
      <path d={runs} fill="none" stroke="#C8DCE8" strokeWidth={0.5} strokeLinecap="round" strokeDasharray="3 6" opacity={0.45}>
        {!STILL && <animate attributeName="stroke-dashoffset" values="9;0" dur="1.2s" repeatCount="indefinite" />}
      </path>
      {ends.map(([x, y], k) => (
        <circle key={x} className="ningyo-drip" cx={x} cy={y} r="1.1" fill="#C8DCE8" style={{ '--fall': `${num(WATERLINE + 6 - y)}px`, animationDelay: `${num(0.5 + k * 0.6)}s` } as CSSProperties} />
      ))}
    </g>
  )
}

// Água espremida da mecha pelo pente: em três pontos da descida uma gota se solta dos dentes e cai.
const COMB_DROPS = [0.22, 0.4, 0.58].map((u) => {
  const c = COMB_ALL[Math.round(u * COMB_FRAMES)]
  return { at: add(c.wrist, polar(15, c.turn)), u }
})
function CombDrips() {
  if (STILL) return null
  return (
    <g fill="#E0F0F8">
      {COMB_DROPS.map(({ at: [x, y], u }) => {
        const timing = { keyTimes: `0;${num(u - 0.01)};${num(u)};${num(u + 0.1)};1`, dur: '6s', repeatCount: 'indefinite' }
        return (
          <circle key={u} cx={x} cy={y} r="0.9" opacity={0}>
            <animate attributeName="cy" values={`${num(y)};${num(y)};${num(y)};${num(y + 44)};${num(y + 44)}`} {...timing} />
            <animate attributeName="opacity" values="0;0;0.9;0;0" {...timing} />
          </circle>
        )
      })}
    </g>
  )
}

// Escamas que se soltam das feridas da cauda (a partir de 50%) e caem girando até a água.
const SHED: Pt[] = [[420, 226], [452, 222], [480, 212], [500, 196], [436, 232]]
function Shed({ color }: { color: string }) {
  return (
    <g>
      {SHED.map(([x, y], k) => (
        <path key={x} className="ningyo-shed" d={`M${x - 2} ${y - 1.6}Q${x + 2.4} ${y - 1.6} ${x + 2.4} ${y}Q${x + 2.4} ${y + 1.6} ${x - 2} ${y + 1.6}Q${x - 0.4} ${y} ${x - 2} ${y - 1.6}Z`} fill={color} stroke="#C8F4EE" strokeWidth={0.3} style={{ '--fall': `${num(WATERLINE + 4 - y)}px`, animationDelay: `${num(k * 0.9)}s` } as CSSProperties} />
      ))}
    </g>
  )
}

// Nadadeira da isca batendo na água: um punhado de gotas sobe e cai a cada batida, junto com os anéis.
const SLAP = Array.from({ length: 7 }, (_, k): Pt => polar(10 + noise(k + 140) * 14, -150 + k * 18))
function Slap() {
  return (
    <g className="ningyo-slap" transform={`translate(198 ${WATERLINE + 2})`}>
      {SLAP.map(([dx, dy], k) => <circle key={k} r={0.8 + noise(k + 141) * 0.8} fill="#DCEEF4" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />)}
    </g>
  )
}

/*
 * Braço de cá revelado em movimento: o punho desenha uma volta lenta na frente dela, a mão que chama o aluno, e o
 * cotovelo acompanha pela cinemática do braço (dobrando para baixo, como no desenho parado); os dedos fecham e abrem
 * no mesmo ciclo. Tudo que é do braço (a forma, a luz, os músculos, as gotas, a nadadeira, as escamas, as veias e a
 * mão) sai de cada quadro, para andar junto.
 */
const UPPER_ARM = dist(SHOULDER, NEAR_ELBOW)
const FOREARM = dist(NEAR_ELBOW, NEAR_WRIST)
const NEAR_R = [7, 5.4, 4.8]
type Reach = { wrist: Pt; elbow: Pt; curl: number }
const reachAt = (i: number, amp: number): Reach => {
  const wrist = add(NEAR_WRIST, [2.4 * amp * wave(i, 1, 0.15), 3.2 * amp * wave(i, 1, 0.4)])
  return { wrist, elbow: ik(SHOULDER, wrist, UPPER_ARM, FOREARM, -1), curl: 0.16 + 0.24 * amp * (0.5 + 0.5 * wave(i, 1, 0.65)) }
}

/*
 * Mão do peixe, desenhada por ossos para poder fechar: a palma do punho até os nós, quatro dedos de três falanges
 * abertos em leque e o polegar de duas, com a membrana entre eles. No espaço da mão, x corre do punho para os dedos e
 * y para o lado do mindinho (o polegar fica do lado de cima, na tela); curl dobra cada junta para a palma, de 0
 * (aberta) a 1 (garra), e encurta as falanges, que viram para quem olha.
 */
type Digit = { root: Pt; len: number; splay: number }
const THUMB: Digit = { root: [4, -4.4], len: 10.6, splay: -42 }
const DIGITS: Digit[] = [
  { root: [14.2, -5], len: 11, splay: -10 },
  { root: [15.2, -1.6], len: 12.4, splay: -3 },
  { root: [14.8, 1.8], len: 11.6, splay: 4 },
  { root: [13.4, 5], len: 9, splay: 11 },
]
const PHALANGES = [0.46, 0.3, 0.24]
const THUMB_PHALANGES = [0.56, 0.44]
// Dobra de cada junta com a mão fechada (graus), da raiz para a ponta, e a espessura de cada falange.
const BEND = [30, 46, 38]
const BONE_W = [2.5, 2.2, 1.9]
const PALM: Pt[] = [[0, -4.4], [5, -5.4], [14.2, -5.6], [15.8, -1.6], [15.4, 2], [13.8, 5.6], [7, 5.8], [0, 4.4]]
const joints = ({ root, len, splay }: Digit, curl: number, parts: number[]) => {
  let a = splay
  return parts.reduce<Pt[]>((ps, f, j) => {
    a += curl * (parts.length === 2 ? 24 : BEND[j])
    return [...ps, add(ps[ps.length - 1], polar(len * f * (1 - 0.22 * curl), a))]
  }, [root])
}
// Contorno fechado e macio por uma lista de pontos: cada ponto vira controle de uma curva entre os meios dos lados.
const loop = (ps: Pt[]) => `M${pt(mix(ps[0], ps[1], 0.5))}${ps.map((_, i) => `Q${pt(ps[(i + 1) % ps.length])} ${pt(mix(ps[(i + 1) % ps.length], ps[(i + 2) % ps.length], 0.5))}`).join('')}Z`
type HandArt = { palm: string; web: string; webVeins: string; scales: string; bones: string[]; knuckles: string; creases: string; tendons: string; nails: string; claws: string; light: string }
const fishHand = (wrist: Pt, dir: number, curl: number): HandArt => {
  const L = ([x, y]: Pt): Pt => add(wrist, add(polar(x, dir), polar(y, dir - 90)))
  const thumb = joints(THUMB, curl, THUMB_PHALANGES)
  const fingers = DIGITS.map((d) => joints(d, curl, PHALANGES))
  const digits = [thumb, ...fingers]
  const across = (p: Pt, a: Pt, b: Pt, r: number, bulge: number) => {
    const d = angleOf(a, b)
    return `M${pt(L(add(p, polar(r, d - 90))))}Q${pt(L(add(p, polar(bulge, d))))} ${pt(L(add(p, polar(r, d + 90))))}`
  }
  // Ponta: unha (folha sobre a última falange) ou garra (curva que passa da ponta e se dobra para a palma).
  const tip = (ps: Pt[], claw: boolean) => {
    const [a, b] = ps.slice(-2)
    const d = angleOf(a, b)
    if (claw) return `M${pt(L(add(b, polar(0.7, d - 90))))}Q${pt(L(add(b, polar(2, d - 8))))} ${pt(L(add(b, polar(3.2, d + 24))))}Q${pt(L(add(b, polar(1.4, d + 30))))} ${pt(L(add(b, polar(0.7, d + 90))))}Z`
    const base = mix(a, b, 0.45)
    const mid = mix(base, b, 0.5)
    return `M${pt(L(base))}Q${pt(L(add(mid, polar(0.8, d - 90))))} ${pt(L(b))}Q${pt(L(add(mid, polar(0.8, d + 90))))} ${pt(L(base))}Z`
  }
  return {
    palm: loop(PALM.map(L)),
    // Membrana entre cada par vizinho, presa até 80% da primeira falange e com a borda funda no meio.
    web: digits.slice(0, -1).map((a, n) => {
      const b = digits[n + 1]
      const [ea, eb] = [mix(a[0], a[1], 0.8), mix(b[0], b[1], 0.8)]
      return `M${pt(L(a[0]))}L${pt(L(ea))}Q${pt(L(mix(mix(ea, eb, 0.5), mix(a[0], b[0], 0.5), 0.45)))} ${pt(L(eb))}L${pt(L(b[0]))}Z`
    }).join(''),
    // Veia de cada membrana, da forquilha dos dedos para a borda funda.
    webVeins: digits.slice(0, -1).map((a, n) => {
      const b = digits[n + 1]
      const root = mix(a[0], b[0], 0.5)
      return `M${pt(L(root))}L${pt(L(mix(root, mix(mix(a[0], a[1], 0.8), mix(b[0], b[1], 0.8), 0.5), 0.75)))}`
    }).join(''),
    // Escamas no dorso da mão (a partir de 50%), em duas fileiras com a borda solta para os dedos.
    scales: ([[3.4, -2.2], [6.6, -2.8], [9.8, -2.2], [5, 0.8], [8.2, 0.6], [11.2, 1.4]] as Pt[]).map((c) => `M${pt(L(add(c, [-0.9, -1])))}Q${pt(L(add(c, [0.6, 0])))} ${pt(L(add(c, [-0.9, 1])))}`).join(''),
    bones: BONE_W.map((_, j) => digits.filter((ps) => ps[j + 1]).map((ps) => `M${pt(L(ps[j]))}L${pt(L(ps[j + 1]))}`).join('')),
    knuckles: fingers.map((ps) => across(ps[0], ps[0], ps[1], 1.1, -0.7)).join(''),
    creases: fingers.flatMap((ps) => [1, 2].map((j) => across(ps[j], ps[j - 1], ps[j + 1], 0.8, 0.3))).join(''),
    tendons: fingers.map((ps) => `M${pt(L([1.6, ps[0][1] * 0.42]))}Q${pt(L([8, ps[0][1] * 0.8]))} ${pt(L(add(ps[0], [-1.2, 0])))}`).join(''),
    nails: fingers.map((ps) => tip(ps, false)).join('') + tip(thumb, false),
    claws: fingers.map((ps) => tip(ps, true)).join('') + tip(thumb, true),
    // Luz no dorso da mão: o arco da palma do lado do polegar e o nó de cada dedo.
    light: `M${pt(L([1.4, -3.8]))}Q${pt(L([8, -5.6]))} ${pt(L([13.6, -5.2]))}` + fingers.map((ps) => `M${pt(L(add(ps[0], [0.2, -0.7])))}l0.01 0`).join(''),
  }
}
// Veia do lado de dentro do cotovelo, que desce para o antebraço (no peixe, azulada sob a pele fina).
const innerVein = (s: Pt, e: Pt, w: Pt) => {
  const [U, F] = [along(s, e, 7, 5.4, litSide(s, e) + 180), along(e, w, 5.4, 4.8, litSide(e, w) + 180)]
  return `M${pt(U(0.7, 0.35))}Q${pt(U(0.98, 0.5))} ${pt(F(0.18, 0.3))}T${pt(F(0.6, 0.45))}`
}

/*
 * Mão de lá, apoiada na laje ao lado do quadril: a mesma mão de ossos, com os dedos meio fechados sobre a pedra. Na
 * isca eles tamborilam devagar; revelada, apertam e soltam a pedra com o balanço; derrotada, abrem moles.
 */
const FAR_DIR = angleOf(FAR_ELBOW, FAR_WRIST)
const farHands = (lure: boolean, amp: number, dead: boolean) => {
  if (dead) return [fishHand(FAR_WRIST, FAR_DIR, 0.08)]
  if (lure) return framesOf(1, (i) => fishHand(FAR_WRIST, FAR_DIR, 0.3 + 0.1 * Math.max(0, wave(i, 2, 0.1))))
  return framesOf(amp, (i) => fishHand(FAR_WRIST, FAR_DIR, 0.36 + 0.12 * amp * wave(i, 1, 0.3)))
}

/*
 * Lágrimas de pérola (a partir de 50%, no espaço de HEAD): como as do povo do mar, que choram pérolas, cada lágrima
 * nasce no canto do olho de cá, desce pela face com o brilho nacarado, junta no queixo e cai.
 */
const TEAR_PATHS = ['M358.4 88.4C358 92 357 95.4 355.6 98.6C354.6 100.8 353.6 102.4 352.6 103.6', 'M345.6 88.8C345.2 92 345.6 95 346.8 98']
function PearlTears({ s }: { s: number }) {
  const def = useDef()
  if (STILL) return null
  return (
    <g>
      {TEAR_PATHS.slice(0, s >= 3 ? 2 : 1).map((path, k) => {
        const timing = { dur: `${4.2 + k * 1.3}s`, begin: `${k * 1.9}s`, repeatCount: 'indefinite' }
        return (
          <g key={path} opacity={0}>
            <animateMotion path={path} keyPoints="0;0;1;1" keyTimes="0;0.15;0.7;1" calcMode="linear" {...timing} />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.92;1" {...timing} />
            <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 0;0 0;0 14" keyTimes="0;0.15;0.7;1" {...timing} />
            <circle r="0.9" fill={def.url('ningyo-pearl')} />
            <circle cx="-0.3" cy="-0.3" r="0.3" fill="#FFFFFF" opacity={0.9} />
          </g>
        )
      })}
      {/* O rastro molhado que a lágrima deixa na face. */}
      <path d={TEAR_PATHS[0]} fill="none" stroke="#F4F0FF" strokeWidth={0.4} strokeLinecap="round" opacity={0.3} />
    </g>
  )
}

/*
 * Pintas luminosas do peixe também no corpo (revelada, a partir de 75%): pelos flancos, sob os seios e acima do
 * quadril, como as da linha lateral da cauda, que pulsam em onda; e a linha lateral que sobe da cauda pelo flanco de
 * cá, pontilhada, a partir de 50%.
 */
const PHOTOPHORES: Pt[] = [[336.6, 150], [336.2, 160], [338, 170], [339.6, 180], [387.4, 150], [387.8, 160], [386.4, 170], [384.6, 180], [350, 182], [374, 182], [345.4, 196], [378.6, 196]]
const FLANK_LINE = 'M333.6 146C334.6 160 337.2 174 338.6 186C338.8 194 337.4 202 336 210'
function BodyLights({ s, strength }: { s: number; strength: number }) {
  const def = useDef()
  if (strength === 0) return null
  return (
    <g>
      {PHOTOPHORES.slice(0, 4 + s * 3).map(([x, y]) => (
        <g key={`${x} ${y}`}>
          <circle cx={x} cy={y} r="2.4" fill={def.url('ningyo-lumen')} opacity={strength * 0.6}>
            {!STILL && <animate attributeName="opacity" values={`${num(strength * 0.15)};${num(strength * 0.7)};${num(strength * 0.15)}`} dur="2.4s" begin={`${num((210 - y) * 0.03)}s`} repeatCount="indefinite" />}
          </circle>
          <circle cx={x} cy={y} r="0.45" fill="#E8FFF8" opacity={strength} />
        </g>
      ))}
      {s >= 2 && <path d={FLANK_LINE} fill="none" stroke="#B8FFF0" strokeWidth={0.9} strokeLinecap="round" strokeDasharray="0.1 2.6" opacity={0.55} />}
    </g>
  )
}

/*
 * Espinhos da nadadeira das costas, que sobem da cintura pela borda de lá do tronco até a omoplata quando ela se
 * revela (atrás do corpo, só a ponta aparece), translúcidos e com a borda vermelha; tremulam como a nadadeira do dorso.
 */
const BACK_BASE: Pt[] = [[391.4, 206], [389.4, 196], [387.6, 186], [388, 176], [389.4, 166], [390.6, 156], [391.6, 146], [391.4, 138]]
const backFin = (h: number) => {
  const tips = BACK_BASE.map(([x, y], k) => [x + h * (0.6 + 0.4 * Math.sin((Math.PI * k) / 7)) * (k % 2 ? 0.55 : 1), y - 3] as Pt)
  return `M${pt(BACK_BASE[0])}${tips.map((t, k) => `L${pt(t)}L${pt(BACK_BASE[Math.min(k + 1, BACK_BASE.length - 1)])}`).join('')}Z`
}
function BackFin({ fin, edge, amp, dur }: { fin: string; edge: string; amp: number; dur: string }) {
  const frames = framesOf(amp, (i) => backFin(7 + 1.6 * amp * wave(i, 2, 0.3)))
  return (
    <g className="ningyo-scales">
      <path d={frames[0]} fill={fin} opacity={0.5}>{flow(frames, dur)}</path>
      <path d={frames[0]} fill="none" stroke={edge} strokeWidth={0.5} strokeLinejoin="round" opacity={0.6}>{flow(frames, dur)}</path>
    </g>
  )
}

// Pele da moça contra a luz: pelas bordas do corpo a luz atravessa a pele fina e a borda fica quente, rosada.
function Subsurface() {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round" stroke="#F09080">
      <g mask={def.url('ningyo-no-bust')}>
        <path d={RIM_LEFT} strokeWidth={3.2} opacity={0.1} />
        <path d={RIM_RIGHT} strokeWidth={2.4} opacity={0.07} />
      </g>
      <path d="M352 117C344 119 337 124 333 131M372 117C380 119 387 125 391 131" strokeWidth={2} opacity={0.1} />
    </g>
  )
}

// Sardas finas do sol nos ombros e no alto do colo, mais nos ombros, que o sol pega quando ela sobe às pedras.
const FRECKLES: Pt[] = Array.from({ length: 28 }, (_, i): Pt => {
  const near = i % 2 === 0
  return [(near ? 334 : 378) + 12 * noise(i * 3.7 + 800), 124 + 12 * noise(i * 2.3 + 801)]
})
function Freckles() {
  return <g fill="#B07A62">{FRECKLES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k % 3 ? 0.2 : 0.3} opacity={0.25 + noise(k + 810) * 0.2} />)}</g>
}

// Escamas grandes, como placas, que cobrem os ombros a 25%: o peixe toma o corpo de baixo para cima e de fora para dentro.
const SHOULDER_SCALES: Pt[] = [[336, 128], [341, 127], [333, 133], [338, 133], [343, 132], [335, 138], [386, 128], [381, 127], [389, 133], [384, 133], [379, 132], [387, 138]]
function ShoulderScales({ color }: { color: string }) {
  return (
    <g className="ningyo-scales" strokeLinecap="round">
      {SHOULDER_SCALES.map(([x, y]) => (
        <g key={`${x} ${y}`}>
          <path d={`M${x - 2.6} ${y}Q${x} ${y + 3.4} ${x + 2.6} ${y}Q${x} ${y + 1.2} ${x - 2.6} ${y}Z`} fill={color} opacity={0.35} />
          <path d={`M${x - 2.6} ${y}Q${x} ${y + 3.4} ${x + 2.6} ${y}`} fill="none" stroke={color} strokeWidth={0.7} opacity={0.85} />
          <path d={`M${x - 1.4} ${y + 1}Q${x} ${y + 2.2} ${x + 1.2} ${y + 1.2}`} fill="none" stroke="#C8F4EE" strokeWidth={0.3} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

// Arranhões do golpe no ombro e no flanco de cá, abaixo do seio (a partir de 50%): rasgos finos e rasos, com a borda clara da pele.
const SCRATCHES = ['M332.6 128L338.4 135M335.2 126.4L340.6 133', 'M336.8 182L340.8 188.4']
function Scratches({ s }: { s: number }) {
  return (
    <g className="ningyo-wound" fill="none" strokeLinecap="round">
      {SCRATCHES.slice(0, s - 1).map((d) => (
        <g key={d}>
          <path d={d} stroke="#6A1420" strokeWidth={1} opacity={0.7} />
          <path d={d} stroke="#D86070" strokeWidth={0.35} opacity={0.8} transform="translate(-0.3 -0.3)" />
        </g>
      ))}
    </g>
  )
}

/*
 * Mão de ossos (fishHand) quadro a quadro, em duas camadas com a mesma classe, para o CSS trocar a mão aberta pela
 * garra de uma vez: lines, a membrana (a partir de 25%) e os contornos da palma e dos dedos, e inside, o recheio e os
 * detalhes (tendões, nós, dobras, a luz e as unhas da moça, até 50%, ou as garras). Quem desenha a mão põe o braço entre
 * as duas, para o punho e a raiz dos dedos não mostrarem emenda.
 */
type HandLook = { skin: string; tone: string; glow: string; fin: string; s: number; dur: string }
function HandLayer({ art, layer, className, look }: { art: HandArt[]; layer: 'lines' | 'inside'; className?: string; look: HandLook }) {
  const { skin, tone, glow, fin, s, dur } = look
  const anim = (list: string[]) => ({ d: list[0], children: flow(list, dur) })
  const part = (key: Exclude<keyof HandArt, 'bones'>) => anim(art.map((h) => h[key]))
  const bone = (j: number) => anim(art.map((h) => h.bones[j]))
  if (layer === 'lines') {
    return (
      <g className={className}>
        {s >= 1 && (
          <g className="ningyo-scales">
            <path {...part('web')} fill={fin} opacity={0.6} />
            <path {...part('web')} fill="none" stroke={shade(fin, 0.5)} strokeWidth={0.3} opacity={0.7} />
            <path {...part('webVeins')} fill="none" stroke={shade(fin, 0.45)} strokeWidth={0.25} strokeLinecap="round" opacity={0.6} />
          </g>
        )}
        <path {...part('palm')} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6} />
        {BONE_W.map((w, j) => <path key={j} {...bone(j)} fill="none" stroke={tone} strokeOpacity={0.6} strokeWidth={w + 1.1} strokeLinecap="round" />)}
      </g>
    )
  }
  return (
    <g className={className}>
      <path {...part('palm')} fill={skin} />
      {BONE_W.map((w, j) => <path key={j} {...bone(j)} fill="none" stroke={skin} strokeWidth={w} strokeLinecap="round" />)}
      <g fill="none" strokeLinecap="round">
        <path {...part('tendons')} stroke={tone} strokeWidth={0.35} opacity={0.25} />
        <path {...part('knuckles')} stroke={tone} strokeWidth={0.45} opacity={0.45} />
        <path {...part('creases')} stroke={tone} strokeWidth={0.35} opacity={0.4} />
        <path {...part('light')} stroke={glow} strokeWidth={0.6} opacity={0.45} />
      </g>
      {s >= 2 && <path className="ningyo-scales" {...part('scales')} fill="none" stroke={shade(fin, 0.6)} strokeWidth={0.4} strokeLinecap="round" opacity={0.75} />}
      {/* A 75% as unhas da moça já perdem a cor e escurecem na ponta, antes de virar garra. */}
      {s < 2 ? (
        <path {...part('nails')} fill={s === 1 ? '#C8D2D6' : '#F2DEDA'} stroke={tone} strokeWidth={0.25} strokeOpacity={0.5} />
      ) : (
        <g className="ningyo-scales">
          <path {...part('claws')} fill="#1E2A2E" stroke="#0A1014" strokeWidth={0.3} />
          <path {...part('claws')} fill="none" stroke="#8AA4AE" strokeWidth={0.25} opacity={0.5} transform="translate(-0.2 -0.3)" />
        </g>
      )}
    </g>
  )
}

/*
 * Braço de cá revelado, quadro a quadro: os contornos da mão, o braço, o recheio da mão e, por cima, a nadadeira do
 * antebraço, a luz, os músculos, as gotas, as veias e as escamas. A mão fechada em garra fica pronta por baixo da
 * aberta e o CSS troca as duas no bote.
 */
function ReachArm({ frames, skin, tone, flesh, glow, colors, s, scale, dur }: { frames: Reach[]; skin: string; tone: string; flesh: string; glow: string; colors: TailColors; s: number; scale: string; dur: string }) {
  const arm = frames.map(({ elbow, wrist }) => capsule(SHOULDER, elbow, NEAR_R[0], NEAR_R[1]) + capsule(elbow, wrist, NEAR_R[1], NEAR_R[2]))
  const fins = frames.map(({ elbow, wrist }) => forearmFin(elbow, wrist, 5, 9))
  const hands = (curl: number | null) => frames.map(({ elbow, wrist, curl: c }) => fishHand(wrist, angleOf(elbow, wrist), curl ?? c))
  const anim = (list: string[]) => ({ d: list[0], children: flow(list, dur) })
  const [open, claw] = [hands(null), hands(0.92)]
  const look = { skin, tone, glow, fin: colors.fin, s, dur }
  return (
    <g>
      <HandLayer art={open} layer="lines" className="ningyo-palm" look={look} />
      <HandLayer art={claw} layer="lines" className="ningyo-claw" look={look} />
      <path {...anim(arm)} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6} />
      <path {...anim(arm)} fill={skin} />
      <HandLayer art={open} layer="inside" className="ningyo-palm" look={look} />
      <HandLayer art={claw} layer="inside" className="ningyo-claw" look={look} />
      <ellipse cx="332" cy="137" rx="6" ry="6.4" fill={skin} />
      <path className="ningyo-arm-fin" {...anim(fins.map((f) => f.d))} fill={colors.fin} opacity={0.6} />
      <path className="ningyo-arm-fin" {...anim(fins.map((f) => f.rays))} fill="none" stroke={shade(colors.fin, 0.5)} strokeWidth={0.5} strokeLinecap="round" />
      <path className="ningyo-arm-fin" {...anim(fins.map((f) => rayBones(f.rays)))} fill="none" stroke={shade(colors.fin, 0.45)} strokeWidth={0.3} strokeLinecap="round" />
      <path className="ningyo-arm-fin" {...anim(fins.map((f) => f.d))} fill="none" stroke={colors.edge} strokeWidth={0.4} opacity={0.5} />
      {s >= 3 && <path className="ningyo-scales" {...anim(frames.map(({ elbow }) => armScales(SHOULDER, elbow, NEAR_R[0], NEAR_R[1])))} fill="none" stroke={scale} strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />}
      <ArmShade frames={frames.map(({ elbow, wrist }) => armLight(SHOULDER, elbow, wrist, NEAR_R))} tone={flesh} glow={glow} dur={dur} />
      <Muscles frames={frames.map(({ elbow, wrist }) => armMuscles(SHOULDER, elbow, wrist, NEAR_R))} tone={flesh} glow={glow} dur={dur} />
      <ArmBeads frames={frames.map(({ elbow, wrist }) => armBeads(SHOULDER, elbow, wrist, NEAR_R))} dur={dur} />
      <g fill="none" strokeLinecap="round">
        <path {...anim(frames.map(({ elbow, wrist }) => forearmVein(elbow, wrist)))} stroke="#7C98B0" strokeWidth={0.5} opacity={0.35} />
        <path {...anim(frames.map(({ elbow, wrist }) => innerVein(SHOULDER, elbow, wrist)))} stroke="#7C98B0" strokeWidth={0.45} opacity={0.28} />
      </g>
      {s >= 2 && <path className="ningyo-scales" {...anim(frames.map(({ elbow, wrist }) => armScales(elbow, wrist, NEAR_R[1], NEAR_R[2])))} fill="none" stroke={scale} strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />}
      <JointSkin limbs={frames.map(({ elbow, wrist }) => ({ shoulder: SHOULDER, elbow, wrist }))} r={NEAR_R[1]} tone={flesh} glow={glow} dur={dur} />
      {s < 4 && <FingerDrips frames={frames} dur={dur} />}
      {s >= 2 && s < 4 && <ArmLumens frames={frames.map(({ elbow, wrist }) => armLumens(elbow, wrist, NEAR_R[1]))} dur={dur} strength={LUMINE[s]} />}
    </g>
  )
}

/*
 * Pele das articulações, quadro a quadro (para o braço do pente, o estendido e o de lá): no cotovelo, a ponta do osso
 * (olécrano) que aparece por fora quando o braço dobra e as rugas da pele frouxa que surgem quando ele estica; no
 * punho, as duas pregas do lado de dentro, mais fundas com a mão dobrada, e o calombo do osso por fora. A estrutura
 * dos caminhos é a mesma em todo quadro (só o tamanho muda), para o SMIL interpolar.
 */
type Limb = { shoulder: Pt; elbow: Pt; wrist: Pt }
const bendOf = ({ shoulder, elbow, wrist }: Limb) => {
  const a = Math.abs(((angleOf(elbow, shoulder) - angleOf(elbow, wrist) + 540) % 360) - 180)
  return Math.min(1, Math.max(0, (180 - a) / 110))
}
const jointSkin = (limb: Limb, r: number) => {
  const { shoulder, elbow, wrist } = limb
  const bent = bendOf(limb)
  const inner = angleOf([0, 0], add(polar(1, angleOf(elbow, shoulder)), polar(1, angleOf(elbow, wrist))))
  const outer = inner + 180
  const axis = angleOf(shoulder, wrist)
  const tip = add(elbow, polar(r * 0.92, outer))
  const knob = `M${pt(add(tip, polar(1.4 + bent * 1.6, axis - 180)))}Q${pt(add(tip, polar(0.6 + bent * 1.2, outer)))} ${pt(add(tip, polar(1.4 + bent * 1.6, axis)))}`
  const loose = 1 - bent
  const wrinkles = [-1.6, 0, 1.6].map((o) => {
    const c = add(add(elbow, polar(r * 0.7, outer)), polar(o, axis))
    return `M${pt(add(c, polar(0.4 + loose * 1.6, outer + 90)))}Q${pt(add(c, polar(0.5 * loose, axis)))} ${pt(add(c, polar(0.4 + loose * 1.6, outer - 90)))}`
  }).join('')
  const fore = angleOf(elbow, wrist)
  const creases = [1.4, 2.8].map((o) => {
    const c = add(wrist, polar(-o, fore))
    return `M${pt(add(c, polar(r * 0.55, fore + 90)))}Q${pt(add(c, polar(0.6, fore)))} ${pt(add(c, polar(r * 0.1, fore + 90)))}`
  }).join('')
  const ulna = add(wrist, add(polar(-2.2, fore), polar(r * 0.8, fore - 90)))
  return { knob, wrinkles, creases, ulna: `M${pt(add(ulna, polar(0.9, fore - 180)))}Q${pt(add(ulna, polar(0.8, fore - 90)))} ${pt(add(ulna, polar(0.9, fore)))}` }
}
function JointSkin({ limbs, r, tone, glow, dur }: { limbs: Limb[]; r: number; tone: string; glow: string; dur: string }) {
  const art = limbs.map((l) => jointSkin(l, r))
  const anim = (key: keyof ReturnType<typeof jointSkin>) => ({ d: art[0][key], children: flow(art.map((a) => a[key]), dur) })
  return (
    <g fill="none" strokeLinecap="round">
      <path {...anim('knob')} stroke={glow} strokeWidth={0.6} opacity={0.5} />
      <path {...anim('knob')} stroke={tone} strokeWidth={0.4} opacity={0.35} transform="translate(0.5 0.6)" />
      <path {...anim('wrinkles')} stroke={tone} strokeWidth={0.35} opacity={0.4} />
      <path {...anim('creases')} stroke={tone} strokeWidth={0.4} opacity={0.45} />
      <path {...anim('ulna')} stroke={glow} strokeWidth={0.5} opacity={0.45} />
    </g>
  )
}
const COMB_LIMBS: Limb[] = COMB_ALL.map(({ elbow, wrist }) => ({ shoulder: SHOULDER, elbow, wrist }))
const FAR_LIMB: Limb[] = [{ shoulder: FAR_SHOULDER, elbow: FAR_ELBOW, wrist: FAR_WRIST }]

/*
 * Gotas nas pontas dos dedos do braço estendido: a água escorre pelos dedos, junta na ponta do indicador e do anelar
 * (ou na garra), pesa e cai, enquanto a mão chama.
 */
const fingertips = ({ wrist, elbow, curl }: Reach): Pt[] => {
  const dir = angleOf(elbow, wrist)
  return [DIGITS[0], DIGITS[2]].map((d) => {
    const [x, y] = joints(d, curl, PHALANGES).slice(-1)[0]
    return add(wrist, add(polar(x, dir), polar(y, dir - 90)))
  })
}
function FingerDrips({ frames, dur }: { frames: Reach[]; dur: string }) {
  if (STILL) return null
  const tips = frames.map(fingertips)
  return (
    <g>
      {[0, 1].map((j) => (
        <Follow key={j} at={tips.map((t) => t[j])} dur={dur}>
          <circle r="0.8" fill="#E8F4FA" opacity={0.8} />
          <circle className="ningyo-drip" r="0.9" fill="#D8ECF4" style={{ '--fall': `${num(WATERLINE - tips[0][j][1])}px`, animationDelay: `${num(0.7 + j * 0.9)}s` } as CSSProperties} />
        </Follow>
      ))}
    </g>
  )
}

/*
 * O braço de lá sustenta o tronco: com o corpo pendendo para ele (no balanço revelado) o tríceps marca, os tendões do
 * antebraço saltam e as pontas dos dedos empalidecem contra a pedra; na isca o peso é leve e constante. Embaixo da mão,
 * a marca molhada na laje, a água espremida entre os dedos em gotinhas e os anéis que ela abre na poça rasa.
 */
const TRICEPS = `M${pt(add(mix(FAR_SHOULDER, FAR_ELBOW, 0.2), polar(5.6, angleOf(FAR_SHOULDER, FAR_ELBOW) + 90)))}Q${pt(add(mix(FAR_SHOULDER, FAR_ELBOW, 0.55), polar(7.2, angleOf(FAR_SHOULDER, FAR_ELBOW) + 90)))} ${pt(add(mix(FAR_SHOULDER, FAR_ELBOW, 0.88), polar(4.6, angleOf(FAR_SHOULDER, FAR_ELBOW) + 90)))}`
const FOREARM_TENDONS = [-1.4, 0, 1.4].map((o) => `M${pt(add(mix(FAR_ELBOW, FAR_WRIST, 0.5), polar(o, angleOf(FAR_ELBOW, FAR_WRIST) + 90)))}L${pt(add(mix(FAR_ELBOW, FAR_WRIST, 0.94), polar(o * 0.8, angleOf(FAR_ELBOW, FAR_WRIST) + 90)))}`).join('')
const PRINT: Pt = [413, 229]
const SQUEEZED: Pt[] = [[406.4, 228.4], [409.8, 229.6], [418.6, 229.2], [421, 228]]
function FarLoad({ lure, dead, tone, glow, dur }: { lure: boolean; dead: boolean; tone: string; glow: string; dur: string }) {
  const load = lure ? null : BOUNCE.map((u) => 0.25 + (0.6 * Math.max(0, swayAt(u))) / 1.8)
  const timing = { dur, repeatCount: 'indefinite' }
  const pulse = (base: number) => (load && !STILL && !dead ? <animate attributeName="opacity" values={load.map((l) => num(l * base)).join(';')} {...timing} /> : null)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={TRICEPS} stroke={tone} strokeWidth={1.4} opacity={dead ? 0.05 : 0.15}>{pulse(0.3)}</path>
      <path d={TRICEPS} stroke={glow} strokeWidth={0.5} opacity={dead ? 0.1 : 0.3} transform="translate(-0.6 -0.4)">{pulse(0.6)}</path>
      <path d={FOREARM_TENDONS} stroke={tone} strokeWidth={0.4} opacity={dead ? 0.05 : 0.25}>{pulse(0.5)}</path>
      <path d={FOREARM_TENDONS} stroke={glow} strokeWidth={0.25} opacity={dead ? 0.05 : 0.2} transform="translate(-0.4 -0.3)">{pulse(0.4)}</path>
    </g>
  )
}
function HandPrint({ dead }: { dead: boolean }) {
  return (
    <g>
      <ellipse cx={PRINT[0]} cy={PRINT[1]} rx="9" ry="2" fill="#0A1014" opacity={0.35} />
      <ellipse cx={PRINT[0] - 1} cy={PRINT[1] - 0.4} rx="5" ry="0.8" fill="#C8DCF0" opacity={0.18} />
      {SQUEEZED.map(([x, y], k) => (
        <g key={x}>
          <circle cx={x} cy={y} r="0.6" fill="#E8F4FA" opacity={0.7} />
          <circle cx={x - 0.15} cy={y - 0.2} r="0.2" fill="#FFFFFF" />
          {!dead && <ellipse className="ningyo-print-ring" cx={x} cy={y + 0.4} rx="1.6" ry="0.4" fill="none" stroke="#C8DCF0" strokeWidth={0.3} style={{ animationDelay: `${num(k * 0.8)}s` }} />}
        </g>
      ))}
    </g>
  )
}

/*
 * Clavícula de cá que sobe com o braço do pente: a ponta de fora gira para cima quando o braço se ergue e a cova acima
 * dela aprofunda; volta a deitar quando a mão desce ao quadril.
 */
const NEAR_CLAVICLE = 'M336 129C342 131 348 129 353 125'
const NEAR_CLAVICLE_RAISED = 'M335.2 125.6C341.4 129 348 128.4 353 125'
const NEAR_HOLLOW = 'M337.4 131.2C342.4 133.2 348.4 131.2 353 127.4'
const NEAR_HOLLOW_RAISED = 'M336.6 128.2C342 131.6 348.2 130.6 353 127.4'
function ClavicleLift({ tone, glow }: { tone: string; glow: string }) {
  if (STILL) return null
  const lifted = (a: string, b: string) => flow(BOUNCE.map((u) => blend(a, b, lift(u))), '6s')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={NEAR_HOLLOW} stroke={tone} strokeWidth={1.6} opacity={0.12}>{lifted(NEAR_HOLLOW, NEAR_HOLLOW_RAISED)}</path>
      <path d={NEAR_CLAVICLE} stroke={glow} strokeWidth={0.7} opacity={0.35}>{lifted(NEAR_CLAVICLE, NEAR_CLAVICLE_RAISED)}</path>
    </g>
  )
}

/*
 * Pulso na carótida, do lado de cá do pescoço: a pele sobe e desce no ritmo do coração, devagar na moça que canta e
 * cada vez mais depressa na luta (no esgotamento de 25% o coração já falha e desacelera); para na derrota.
 */
const CAROTID = 'M355.6 103.6C356 107.4 355.8 111 355 114.6'
const HEARTBEAT = [0.75, 0.62, 0.52, 0.95]
function Pulse({ lure, s, tone }: { lure: boolean; s: number; tone: string }) {
  if (s === 4 && !lure) return null
  return (
    <g className="ningyo-pulse" fill="none" strokeLinecap="round" style={{ animationDuration: `${lure ? 1.1 : HEARTBEAT[s]}s` }}>
      <path d={CAROTID} stroke={tone} strokeWidth={1.2} opacity={0.18} />
      <path d={CAROTID} stroke={GLOW} strokeWidth={0.4} opacity={0.4} transform="translate(-0.6 0)" />
    </g>
  )
}

/*
 * Água nas covas do colo: na fúrcula, acima do esterno, e nas duas covas acima das clavículas a água do cabelo junta em
 * poças rasas que tremem com a respiração e brilham; na derrota secam e perdem o brilho.
 */
const HOLLOWS: [Pt, number][] = [[[362, 123.4], 2.2], [[344.6, 126.8], 2.6], [[379.4, 126.8], 2.6]]
function Hollows({ dead }: { dead: boolean }) {
  return (
    <g>
      {HOLLOWS.map(([[x, y], r], k) => (
        <g key={x} className="ningyo-breath">
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.42} fill="#000000" opacity={0.07} />
          {!dead && <ellipse cx={x} cy={y - 0.2} rx={r * 0.8} ry={r * 0.3} fill="#DFF2FA" opacity={0.35} className="ningyo-pool" style={{ animationDelay: `${k * 0.7}s` }} />}
          {!dead && <circle cx={x - r * 0.3} cy={y - 0.4} r="0.3" fill="#FFFFFF" opacity={0.9} />}
        </g>
      ))}
    </g>
  )
}

/*
 * Umbigo cheio d'água: a poça na concha do umbigo com o brilho, e a gota que transborda de tempos em tempos e desce
 * pela barriga até a emenda das escamas.
 */
const NAVEL_RUN = 'M365 186.6C365.2 190 365 193.6 365.4 197.4C365.6 199 365.6 200.4 365.4 202'
function NavelPool({ dead }: { dead: boolean }) {
  return (
    <g>
      <ellipse cx="364.8" cy="184.6" rx="0.9" ry="1.3" fill="#DFF2FA" opacity={dead ? 0.1 : 0.35} />
      {!dead && <circle cx="364.5" cy="184" r="0.25" fill="#FFFFFF" opacity={0.9} />}
      {!dead && !STILL && (
        <g opacity={0}>
          <animateMotion path={NAVEL_RUN} keyPoints="0;0;1;1" keyTimes="0;0.4;0.85;1" calcMode="linear" dur="8.4s" begin="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.4;0.84;1" dur="8.4s" begin="3s" repeatCount="indefinite" />
          <ellipse rx="0.55" ry="0.8" fill="#FFFFFF" opacity={0.35} />
          <circle cx="-0.15" cy="-0.25" r="0.2" fill="#FFFFFF" opacity={0.9} />
        </g>
      )}
    </g>
  )
}

/*
 * Hematomas dos golpes (a partir de 25%): manchas que florescem roxas no meio e amarelo-esverdeadas na borda, nas
 * costelas de cá, no flanco de lá e no quadril; a cada faixa mais uma, e as antigas mais escuras.
 */
const BRUISES: [Pt, number, number][] = [[[340.6, 175], 5, -20], [[385.4, 166], 4.4, 15], [[350, 195], 3.8, 0]]
function Bruises({ s }: { s: number }) {
  const def = useDef()
  return (
    <g className="ningyo-bruise">
      <radialGradient id={def.id('ningyo-bruise')}>
        <stop offset="0" stopColor="#5A2A5A" stopOpacity={0.45} />
        <stop offset=".55" stopColor="#6A4A7A" stopOpacity={0.25} />
        <stop offset=".85" stopColor="#8A9A5A" stopOpacity={0.12} />
        <stop offset="1" stopColor="#8A9A5A" stopOpacity={0} />
      </radialGradient>
      {BRUISES.slice(0, s - 2).map(([[x, y], r, rot], k) => (
        <g key={x} transform={`rotate(${rot} ${x} ${y})`}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.7} fill={def.url('ningyo-bruise')} opacity={k === 0 && s === 4 ? 1 : 0.8} />
          <ellipse cx={x + 0.6} cy={y - 0.4} rx={r * 0.35} ry={r * 0.22} fill="#3A1A3A" opacity={0.12} />
        </g>
      ))}
    </g>
  )
}

/*
 * O golpe no corpo: no flanco de cá, onde o golpe entra, a pele avermelha num instante e desbota, e duas ondas correm
 * pela barriga para o outro lado (ningyo-flinch, só com a classe hit).
 */
function Flinch() {
  const def = useDef()
  return (
    <g className="ningyo-flinch">
      <ellipse cx="338" cy="166" rx="9" ry="12" fill={def.url('ningyo-flush')} />
      <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
        <path className="ningyo-flinch-wave" d="M338 152C344 160 344 172 338 180" strokeWidth={0.6} opacity={0.5} />
        <path className="ningyo-flinch-wave" d="M338 152C344 160 344 172 338 180" strokeWidth={0.4} opacity={0.35} style={{ animationDelay: '0.12s' }} />
      </g>
    </g>
  )
}

/*
 * O bote: no ataque o abdômen contrai, e o reto marca em gomos com as interseções de través, os oblíquos e o serrátil
 * saltam e o umbigo afunda; tudo some quando ela relaxa (ningyo-tense, só com a classe attack).
 */
const ABS_BANDS = 'M354.4 160C358 161 366 161 369.6 160M354.8 168.6C358.4 169.6 365.6 169.6 369.2 168.6M355.6 177C359 178 365 178 368.4 177'
const ABS_SIDES = 'M354.4 152C353.6 162 354 172 356 184M369.6 152C370.4 162 370 172 368 184'
const ABS_SERRATUS = 'M338.4 150.6C341 152 343 152.4 345 152M339 156C341.6 157.4 343.6 157.8 345.6 157.4M339.8 161.4C342.2 162.8 344.2 163.2 346.2 162.8'
function Tense({ tone, glow }: { tone: string; glow: string }) {
  return (
    <g className="ningyo-tense" fill="none" strokeLinecap="round">
      <path d={ABS_BANDS} stroke={tone} strokeWidth={0.8} opacity={0.4} />
      <path d={ABS_BANDS} stroke={glow} strokeWidth={0.4} opacity={0.5} transform="translate(0 -1)" />
      <path d={ABS_SIDES} stroke={tone} strokeWidth={0.7} opacity={0.3} />
      <path d="M362 158V184" stroke={tone} strokeWidth={0.9} opacity={0.3} />
      <path d={ABS_SERRATUS} stroke={tone} strokeWidth={0.6} opacity={0.4} />
      <ellipse cx="364.8" cy="184.4" rx="1.4" ry="2" fill={tone} opacity={0.2} />
    </g>
  )
}

/*
 * Rubor do colo na moça que canta: o rosado sobe do vale dos seios para o colo e o pescoço no ponto alto do canto e
 * desce depois, no ciclo do canto (18 s, como o da garganta em Croon).
 */
function SingingFlush() {
  const def = useDef()
  return (
    <g>
      <ellipse cx="362" cy="134" rx="22" ry="9" fill={def.url('ningyo-flush')} opacity={0.3}>
        {!STILL && <animate attributeName="opacity" values="0.3;0.3;0.85;0.85;0.3" keyTimes="0;0.4;0.48;0.9;1" dur="18s" repeatCount="indefinite" />}
      </ellipse>
      <ellipse cx="354" cy="114" rx="6" ry="4" fill={def.url('ningyo-flush')} opacity={0.2}>
        {!STILL && <animate attributeName="opacity" values="0.2;0.2;0.6;0.6;0.2" keyTimes="0;0.42;0.5;0.9;1" dur="18s" repeatCount="indefinite" />}
      </ellipse>
    </g>
  )
}

/*
 * Palidez da derrota: um véu azul-acinzentado que toma o tronco devagar de baixo para cima, apagando o calor da pele, e
 * a pele que perde o brilho de água.
 */
function Pallor() {
  const def = useDef()
  return (
    <g className="ningyo-pallor">
      <linearGradient id={def.id('ningyo-pallor')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#7A94AA" stopOpacity={0.3} />
        <stop offset="1" stopColor="#7A94AA" stopOpacity={0.12} />
      </linearGradient>
      <rect x="320" y="90" width="90" height="120" fill={def.url('ningyo-pallor')} />
    </g>
  )
}

/*
 * Axila do braço estendido (revelada): quanto mais o punho sobe acima do ombro, mais a axila se abre em sombra e a
 * borda do peitoral se estica para o braço; com o braço baixo ela fecha numa dobra.
 */
function ArmpitOpen({ frames, dur, tone }: { frames: Reach[]; dur: string; tone: string }) {
  const def = useDef()
  const open = frames.map(({ wrist }) => Math.min(1, Math.max(0.15, (SHOULDER[1] - wrist[1]) / 30 + 0.55)))
  const timing = { dur, repeatCount: 'indefinite' }
  return (
    <g fill="none" strokeLinecap="round">
      <ellipse cx={ARMPIT[0]} cy={ARMPIT[1]} rx="3" ry={num(3 + 3 * open[0])} fill={def.url('ningyo-under')} opacity={open[0]}>
        {!STILL && <animate attributeName="opacity" values={open.map(num).join(';')} {...timing} />}
        {!STILL && <animate attributeName="ry" values={open.map((o) => num(3 + 3 * o)).join(';')} {...timing} />}
      </ellipse>
      <path d={PEC_STRETCH} stroke={tone} strokeWidth={1.2} opacity={0.2 * open[0]}>
        {!STILL && <animate attributeName="opacity" values={open.map((o) => num(0.22 * o)).join(';')} {...timing} />}
      </path>
      <path d="M333.6 138.4Q336 140.6 338.8 140" stroke={tone} strokeWidth={0.6} opacity={0.4 * (1 - open[0])}>
        {!STILL && <animate attributeName="opacity" values={open.map((o) => num(0.45 * (1 - o))).join(';')} {...timing} />}
      </path>
    </g>
  )
}

/*
 * Mechas finas que o mar grudou nos ombros e no colo (revelada): fios que saem da nuca, cruzam o trapézio e escorrem
 * pela borda do ombro, cada um com o brilho da água; balançam pouco porque estão presos à pele molhada.
 */
const SHOULDER_STRANDS = ['M350 115C344 118.6 338.6 123 334 129', 'M352 116.4C347 120.4 342 125 338.6 131', 'M372 115C378 118.6 384 122.6 389.4 128.6', 'M370.4 116.6C375.4 120.4 380 125.6 383.4 131.4']
function ShoulderStrands() {
  return (
    <g className="ningyo-strands" fill="none" strokeLinecap="round">
      {SHOULDER_STRANDS.map((d, k) => (
        <g key={d}>
          <path d={d} stroke="#14161C" strokeWidth={k % 2 ? 0.5 : 0.8} opacity={0.85} />
          <path d={d} stroke="#9AB0C4" strokeWidth={0.25} opacity={0.5} strokeDasharray="3 5" transform="translate(-0.2 -0.3)" />
        </g>
      ))}
    </g>
  )
}

/*
 * Pintas do peixe na pele (a partir de 50%): manchas escuras miúdas, como as da truta, que aparecem pelos flancos e
 * descem para o quadril, mais densas perto das escamas.
 */
const MOTTLE: Pt[] = Array.from({ length: 46 }, (_, i): Pt => {
  const near = i % 2 === 0
  const y = 150 + 50 * noise(i * 1.3 + 900) ** 0.7
  return [near ? 334 + 9 * noise(i * 2.1 + 901) : 381 + 9 * noise(i * 2.1 + 901), y]
})
function Mottle({ s, tone }: { s: number; tone: string }) {
  return (
    <g className="ningyo-scales" fill={shade(tone, 0.7)}>
      {MOTTLE.slice(0, s === 2 ? 20 : 46).map(([x, y], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={0.5 + noise(k + 910) * 0.6} ry={0.4 + noise(k + 911) * 0.4} opacity={0.18 + (y - 150) / 300} />)}
    </g>
  )
}

/*
 * Guelras que respiram: as fendas do pescoço abrem e fecham as abas no ritmo do bafo frio (as abas encostam quando ela
 * expira o vapor), com a carne vermelha aparecendo por dentro; aqui só as abas, que Gills desenha as fendas.
 */
const GILL_FLAPS = 'M353.4 102.6Q356 104.4 358.4 103.8Q356 103.2 353.4 102.6ZM353 106.8Q355.6 108.6 358 108Q355.6 107.4 353 106.8Z'
const GILL_FLAPS_OPEN = 'M353.4 102.6Q356.4 105.8 358.4 103.8Q356 103.8 353.4 102.6ZM353 106.8Q356 110 358 108Q355.6 108 353 106.8Z'
function GillFlaps({ tone, cycle }: { tone: string; cycle: number }) {
  return (
    <path d={GILL_FLAPS} fill={shade(tone, 0.9)} stroke={shade(tone, 0.7)} strokeWidth={0.3} opacity={0.8}>
      {!STILL && <animate attributeName="d" values={`${GILL_FLAPS};${GILL_FLAPS_OPEN};${GILL_FLAPS}`} dur={`${cycle}s`} repeatCount="indefinite" />}
    </path>
  )
}

/*
 * Gotas que caem das pontas do cabelo nos ombros: cada uma bate na pele e espirra em coroa miúda, deixando a marca
 * molhada que brilha um instante.
 */
const SHOULDER_HITS: [Pt, number][] = [[[336, 128], 0], [[388, 129], 1.6], [[342, 124], 3.1]]
function ShoulderSplash() {
  if (STILL) return null
  return (
    <g>
      {SHOULDER_HITS.map(([[x, y], delay]) => (
        <g key={x} className="ningyo-splat" style={{ animationDelay: `${delay}s` }}>
          <circle cx={x} cy={y} r="0.7" fill="#E8F4FA" />
          {[-60, -100, -140].map((a) => {
            const [dx, dy] = polar(2.2, a)
            return <circle key={a} cx={num(x + dx)} cy={num(y + dy)} r="0.3" fill="#E8F4FA" />
          })}
          <ellipse cx={x} cy={y + 0.4} rx="1.6" ry="0.6" fill="#FFFFFF" opacity={0.25} />
        </g>
      ))}
    </g>
  )
}

/*
 * Sombra da cauda na laje: o mesmo corpo da cauda, quadro a quadro, caído para baixo e para a direita (o luar vem do
 * alto à esquerda), escuro e macio, só onde há pedra embaixo.
 */
function TailShadow({ t, play }: { t: TailArt[]; play: (frames: string[]) => ReactNode }) {
  const def = useDef()
  const body = t.map((f) => f.body)
  return (
    <g clipPath={def.url('ningyo-rock-clip')}>
      <path d={body[body.length - 1]} fill="#05080A" opacity={0.35} transform="translate(4 7)" filter={def.url('ningyo-blur')}>{play(body)}</path>
    </g>
  )
}

/*
 * Sombra do braço de cá no peito: o braço que penteia (isca) ou o que chama (revelada), quadro a quadro, deslocado para
 * baixo e para a direita sobre o tronco e os seios, recortado pelo corpo (fica dentro de ningyo-body-clip).
 */
// Na cor das sombras do corpo e bem difusa: em preto com borda curta ela acinzentava o seio e desenhava um anel de vidro.
function ArmShadow({ frames, dur, color }: { frames: string[]; dur: string; color: string }) {
  const def = useDef()
  return (
    <path d={frames[0]} fill={color} opacity={0.3} transform="translate(3.4 4.6)" filter={def.url('ningyo-soft')}>
      {flow(frames, dur)}
    </path>
  )
}

/*
 * Cauda erguida (revelada): a água escorre pelo dorso da cauda em fios que descem para a raiz e pinga das pontas dos
 * dois lobos da nadadeira, que balançam com ela.
 */
function TailWater({ t, dur }: { t: TailArt[]; dur: string }) {
  if (STILL) return null
  return (
    <g>
      <path className="ningyo-sheet" d={t[0].ridge} fill="none" stroke="#E8F6FC" strokeWidth={0.7} strokeLinecap="round" strokeDasharray="1.2 10" opacity={0.6}>
        {flow(t.map((f) => f.ridge), dur)}
      </path>
      <path className="ningyo-sheet" d={t[0].line} fill="none" stroke="#E8F6FC" strokeWidth={0.5} strokeLinecap="round" strokeDasharray="1 10.2" opacity={0.45} style={{ animationDelay: '0.6s' }}>
        {flow(t.map((f) => f.line), dur)}
      </path>
      {[0, 1].map((j) => (
        <Follow key={j} at={t.map((f) => f.tips[j])} dur={dur}>
          <circle r="0.9" fill="#E8F4FA" opacity={0.75} />
          <circle className="ningyo-drip" r="1.1" fill="#D8ECF4" style={{ '--fall': `${num(WATERLINE - t[0].tips[j][1])}px`, animationDelay: `${num(0.4 + j * 0.8)}s` } as CSSProperties} />
        </Follow>
      ))}
    </g>
  )
}

/*
 * Luz das lanternas no seio de cá (com a lanterna acesa), no espaço do seio: uma borda quente na curva de fora, que
 * tremula com a chama, e o reflexo quente pequeno no alto; o seio de lá fica no luar frio.
 */
function LanternRim({ p }: { p: (u: number, v: number) => string }) {
  return (
    <g className="ningyo-flame" fill="none" strokeLinecap="round">
      <path d={`M${p(12, -12)}C${p(17, -6)} ${p(19, 2)} ${p(17, 9)}`} stroke={LANTERN} strokeWidth={1.4} opacity={0.35} />
      <path d={`M${p(10, -12)}Q${p(13, -11)} ${p(14.6, -8.6)}`} stroke="#FFF2D8" strokeWidth={0.6} opacity={0.6} />
    </g>
  )
}

/*
 * Lençol d'água que desce pelos seios: uma faixa de brilho fino que nasce na encosta de cima e escorre até a prega de
 * baixo, devagar, uma em cada seio e desencontradas; vai com o seio porque fica no grupo dele (desenhado por Bust).
 */
const SHEET_V = [-12, -6, 0, 6, 12, 17]
const sheetLine = (p: (u: number, v: number) => string, v: number) => `M${p(-8, v)}Q${p(3, v + 2)} ${p(12, v - 1)}`
function BreastSheet({ p, k }: { p: (u: number, v: number) => string; k: number }) {
  if (STILL) return null
  const lines = SHEET_V.map((v) => sheetLine(p, v))
  return (
    <path d={lines[0]} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0}>
      <animate attributeName="d" values={lines.join(';')} dur="5.4s" begin={`${k * 2.1}s`} repeatCount="indefinite" />
      <animate attributeName="opacity" values="0;0.3;0.3;0.2;0.1;0" dur="5.4s" begin={`${k * 2.1}s`} repeatCount="indefinite" />
    </path>
  )
}

/*
 * Cor da aréola e do mamilo ao longo da transformação: a 100% ainda guarda um resto do rosado da moça e, a cada faixa,
 * esfria para o azul-acinzentado do peixe (COLD_TEAT a 25%), como a pele que perde o sangue para a água fria.
 */
const tint = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
const teatAt = (t: number): Teat => ({
  areola: LURE_TEAT.areola.map((c, i) => tint(c, COLD_TEAT.areola[i], t)),
  nipple: LURE_TEAT.nipple.map((c, i) => tint(c, COLD_TEAT.nipple[i], t)),
  shadow: tint(LURE_TEAT.shadow, COLD_TEAT.shadow, t),
  gleam: tint(LURE_TEAT.gleam, COLD_TEAT.gleam, t),
})
const TEATS = [0.45, 0.7, 0.88, 1, 1].map(teatAt)

/*
 * Marmorizado do frio (a partir de 25%): na metade de baixo dos seios e no ventre, a rede azulada fina que a pele faz
 * quando o sangue foge do frio, em malhas irregulares.
 */
const marble = (p: (u: number, v: number) => string) =>
  [[-10, 6], [-4, 10], [3, 12], [9, 9], [-7, 14], [6, 15]].map(([u, v], k) => {
    const r = 2.2 + noise(k + 700) * 1.6
    return `M${p(u - r, v)}Q${p(u, v - r)} ${p(u + r, v)}Q${p(u, v + r)} ${p(u - r * 0.6, v + 0.4)}`
  }).join('')
function ColdMarble({ p }: { p: (u: number, v: number) => string }) {
  return <path d={marble(p)} fill="none" stroke="#7A90B4" strokeWidth={0.35} strokeLinecap="round" opacity={0.3} />
}

/*
 * Pescoço no grito do bote: os músculos do pescoço saltam em cordas, a fúrcula afunda e a pele estica até o queixo
 * (ningyo-tense, só com a classe attack, como o abdômen).
 */
const NECK_CORDS = 'M354.6 100C356.4 106 358.2 111.6 359.6 117.4M366.4 99.4C365.8 106 365.2 111.6 364.6 117.4'
function NeckStrain({ tone, glow }: { tone: string; glow: string }) {
  return (
    <g className="ningyo-tense" fill="none" strokeLinecap="round">
      <path d={NECK_CORDS} stroke={tone} strokeWidth={1.2} opacity={0.3} />
      <path d={NECK_CORDS} stroke={glow} strokeWidth={0.4} opacity={0.5} transform="translate(-0.6 0)" />
      <path d="M358.4 119.6Q362 122.4 365.6 119.6" stroke={tone} strokeWidth={1} opacity={0.35} />
    </g>
  )
}

/*
 * Nadadeiras pélvicas, por cima do desenho delas: a borda vermelha da membrana, as juntas dos raios e a luz que passa
 * pela membrana fina, tremulando com elas.
 */
const pelvicBones = (rays: string) => rays.split('M').filter(Boolean).map((seg) => {
  const [a, b] = seg.split('L').map((s) => s.split(' ').map(Number) as Pt)
  return [0.35, 0.6, 0.82].map((f) => {
    const c = mix(a, b, f)
    const n = angleOf(a, b) + 90
    return `M${pt(add(c, polar(0.6, n)))}L${pt(add(c, polar(-0.6, n)))}`
  }).join('')
}).join('')
function PelvicDetail({ d, rays, edge, fin }: { d: string; rays: string; edge: string; fin: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke={edge} strokeWidth={0.5} opacity={0.5} />
      <path d={pelvicBones(rays)} fill="none" stroke={shade(fin, 0.45)} strokeWidth={0.3} strokeLinecap="round" opacity={0.6} />
      <path d={d} fill="#E8FFFA" opacity={0.08} className="ningyo-pool" />
    </g>
  )
}

/*
 * Na isca a nadadeira bate meio fora d'água: a cada batida ela atira gotinhas para o alto, que caem em arco de volta
 * no mar (nas pontas dos dois lobos, seguindo os quadros da cauda).
 */
const FLICK: Pt[] = [[-6, -10], [-2, -14], [3, -11], [7, -7]]
function FinFlick({ t, dur }: { t: TailArt[]; dur: string }) {
  if (STILL) return null
  return (
    <g>
      {[0, 1].map((j) => (
        <Follow key={j} at={t.map((f) => f.tips[j])} dur={dur}>
          {FLICK.map(([dx, dy], k) => (
            <circle key={k} className="ningyo-flick" r={0.5 + (k % 2) * 0.3} fill="#E8F4FA" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${num(j * 0.5 + k * 0.08)}s` } as CSSProperties} />
          ))}
        </Follow>
      ))}
    </g>
  )
}

/*
 * Rastro das garras no bote: quatro talhos curvos que riscam o ar na frente da mão de cá quando ela ataca e somem
 * (ningyo-slash, só com a classe attack), com o brilho frio do corte e as gotas que voam da mão.
 */
const SLASHES = [0, 1, 2, 3].map((k) => `M${-10 + k * 1.6} ${-14 + k * 4}C${-2 + k} ${-12 + k * 4} ${6 + k} ${-4 + k * 4} ${10 + k * 0.8} ${8 + k * 3.4}`)
function ClawSlash({ at }: { at: Pt }) {
  return (
    <g className="ningyo-slash" transform={`translate(${pt(add(at, [-16, 0]))})`} fill="none" strokeLinecap="round">
      {SLASHES.map((d, k) => (
        <g key={d}>
          <path d={d} stroke="#C8F4FF" strokeWidth={2.2} opacity={0.25} />
          <path d={d} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.9} style={{ animationDelay: `${k * 0.03}s` }} />
        </g>
      ))}
      {[[-12, 6], [-6, 12], [2, 14]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.8" fill="#E8F4FA" />)}
    </g>
  )
}

/*
 * A piscadela do canto (a 80% do ciclo de 18 s, junto de ningyo-wink no CSS): ela se inclina um pouco para a frente e
 * os seios se juntam, o vale aprofunda e a luz desenha a borda de dentro de cada um; volta quando ela abre o olho.
 */
function WinkLean({ tone }: { tone: string }) {
  return (
    <g className="ningyo-wink-lean" fill="none" strokeLinecap="round">
      <path d="M359 146C358 152 358.6 158 360.4 163M365 146C366 152 365.4 158 363.6 163" stroke={tone} strokeWidth={1.8} opacity={0.18} />
      <path d="M357.6 146.6C356.8 152 357.2 157.4 358.8 162M366.4 146.6C367.2 152 366.8 157.4 365.2 162" stroke={GLOW} strokeWidth={0.5} opacity={0.4} />
    </g>
  )
}

/*
 * Chuva na pele (a partir de 75%, quando a chuva começa no cenário): gotas que batem nos ombros, no colo e no alto
 * dos seios e espirram miúdo, mais a cada faixa; na derrota a chuva já parou.
 */
const RAIN_HITS: Pt[] = [[334, 130], [388, 131], [350, 126], [372, 125], [344, 142], [380, 141], [356, 136], [368, 137], [339, 150], [386, 152], [362, 128], [348, 160]]
function RainOnSkin({ s }: { s: number }) {
  if (STILL) return null
  return (
    <g>
      {RAIN_HITS.slice(0, s * 3).map(([x, y], k) => (
        <g key={k} className="ningyo-splat" style={{ animationDelay: `${num(noise(k + 1800) * 4.6)}s`, animationDuration: `${num(4.6 - s * 0.8)}s` }}>
          <circle cx={x} cy={y} r="0.5" fill="#E8F4FA" />
          <path d={`M${x - 1.6} ${y - 0.6}l-0.6 -0.8M${x + 1.6} ${y - 0.6}l0.6 -0.8M${x} ${y - 1.2}v-0.9`} stroke="#E8F4FA" strokeWidth={0.25} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

/*
 * O clarão do raio do ataque (que cai no mar à direita dela): por um instante a borda de lá do corpo, dos seios e da
 * cauda fica branca e fria, e apaga (ningyo-bolt-rim, só com a classe attack).
 */
function BoltRim() {
  const def = useDef()
  return (
    <g className="ningyo-bolt-rim" fill="none" stroke="#F0F6FF" strokeLinecap="round">
      <path d={RIM_RIGHT} strokeWidth={1.6} opacity={0.8} mask={def.url('ningyo-no-bust')} />
      {BUST.slice(1).map(([c, side]) => {
        const p = breastAt(c, side)
        return <path key={side} d={`M${p(13, -12)}C${p(18, -5)} ${p(19.4, 3)} ${p(16, 12)}`} strokeWidth={1.2} opacity={0.7} />
      })}
      <path d="M383 118C388 121 392 126 393 131" strokeWidth={1} opacity={0.6} />
    </g>
  )
}

/*
 * Gotas que pingam do cotovelo do braço que penteia: a água do cabelo escorre pelo antebraço erguido, junta na ponta
 * do cotovelo e cai quando o braço está no alto.
 */
function ElbowDrips() {
  if (STILL) return null
  const tip = COMB_LIMBS.map((l) => {
    const inner = angleOf([0, 0], add(polar(1, angleOf(l.elbow, l.shoulder)), polar(1, angleOf(l.elbow, l.wrist))))
    return add(l.elbow, polar(5, inner + 180))
  })
  return (
    <Follow at={tip} dur="6s">
      <circle r="0.7" fill="#E8F4FA" opacity={0.7} />
      <circle className="ningyo-drip" r="0.9" fill="#D8ECF4" style={{ '--fall': `${num(WATERLINE - tip[0][1])}px`, animationDelay: '1.1s' } as CSSProperties} />
    </Follow>
  )
}

/*
 * Juntas dos raios das nadadeiras do antebraço: tracinhos de través em cada raio, como os da cauda; e a borda vermelha
 * da membrana.
 */
const rayBones = (rays: string) => rays.split('M').filter(Boolean).map((seg) => {
  const [a, b] = seg.split('L').map((s) => s.split(' ').map(Number) as Pt)
  const n = angleOf(a, b) + 90
  return [0.4, 0.7].map((f) => `M${pt(add(mix(a, b, f), polar(0.5, n)))}L${pt(add(mix(a, b, f), polar(-0.5, n)))}`).join('')
}).join('')

/*
 * Respiração da barriga: quando o peito sobe, o ventre recua, e a sombra do alto da barriga e a luz do baixo-ventre
 * trocam de força (o mesmo ciclo de .ningyo-breath, pelo CSS ningyo-belly).
 */
function BellyBreath({ tone }: { tone: string }) {
  return (
    <g className="ningyo-belly" fill="none" strokeLinecap="round">
      <path d="M350 178C356 181 368 181 374 178" stroke={tone} strokeWidth={2.4} opacity={0.08} />
      <path d={BELLY_LIGHT} stroke={GLOW} strokeWidth={0.8} opacity={0.3} transform="translate(0 1.4)" />
    </g>
  )
}

/*
 * Reflexo da cauda erguida no mar (revelada): o corpo e a nadadeira espelhados na linha d'água, de cabeça para baixo,
 * fracos e cortados em faixas pela ondulação, que correm de lado; só abaixo da água.
 */
const REFLECT_BANDS = Array.from({ length: 9 }, (_, k) => WATERLINE + 3 + k * 6.4)
function TailReflection({ t, play, color }: { t: TailArt[]; play: (frames: string[]) => ReactNode; color: string }) {
  const def = useDef()
  const last = t[t.length - 1]
  return (
    <g clipPath={def.url('ningyo-below')} opacity={0.2}>
      <g transform={`translate(0 ${WATERLINE * 2}) scale(1 -1)`}>
        <path d={last.body} fill={color}>{play(t.map((f) => f.body))}</path>
        <path d={last.fin} fill={color} opacity={0.7}>{play(t.map((f) => f.fin))}</path>
      </g>
      <g className="ningyo-reflect" stroke="#0E1C26" strokeWidth={2.4}>
        {REFLECT_BANDS.map((y) => <path key={y} d={`M300 ${y}H640`} strokeDasharray={`${num(14 + (y % 7) * 3)} 5`} />)}
      </g>
    </g>
  )
}

/*
 * Ela engole entre uma frase e outra do canto: a laringe sobe depressa e desce, a pele da garganta acompanha (aos 92%
 * do ciclo de 18 s, quando o canto descansa).
 */
function Swallow({ flesh }: { flesh: string }) {
  if (STILL) return null
  const timing = { dur: '18s', repeatCount: 'indefinite', keyTimes: '0;0.91;0.925;0.95;1' }
  return (
    <g fill="none" strokeLinecap="round">
      <path d={LARYNX} stroke={flesh} strokeWidth={0.6} opacity={0}>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -2.2;0 0;0 0" {...timing} />
        <animate attributeName="opacity" values="0;0;0.5;0;0" {...timing} />
      </path>
      <path d="M358.6 112C360.6 113.4 363 113.4 364.8 112" stroke={GLOW} strokeWidth={0.4} opacity={0}>
        <animate attributeName="opacity" values="0;0;0.5;0;0" {...timing} />
      </path>
    </g>
  )
}

// Gotas paradas no ventre, nos flancos e nos ombros, que a pele molhada segura (com a mesma gota da Nure-onna).
const BODY_BEADS: [number, number, number][] = [[341, 186, 0.8], [383, 184, 0.7], [352, 178, 0.6], [372, 176, 0.7], [358, 192, 0.6], [338, 128, 0.7], [386, 127, 0.6], [344, 196, 0.5], [380, 198, 0.6]]
function BodyBeads({ dead }: { dead: boolean }) {
  return <g opacity={dead ? 0.5 : 1}>{BODY_BEADS.map(([x, y, r]) => <Droplet key={`${x} ${y}`} at={[x, y]} r={r} />)}</g>
}

/*
 * Pintas luminosas nos braços (a partir de 50%): uma fileira de pontos ao longo do antebraço, rente à nadadeira, que
 * pulsam em onda do cotovelo para o punho, como as da linha lateral da cauda; seguem os quadros do braço.
 */
const ARM_LUMENS = [0.25, 0.4, 0.55, 0.7, 0.85]
const armLumens = (e: Pt, w: Pt, r: number) => ARM_LUMENS.map((t) => add(mix(e, w, t), polar(r * 0.55, litSide(e, w))))
function ArmLumens({ frames, dur, strength }: { frames: Pt[][]; dur: string; strength: number }) {
  const def = useDef()
  return (
    <g>
      {ARM_LUMENS.map((t, j) => (
        <Follow key={t} at={frames.map((f) => f[j])} dur={dur}>
          <circle r="1.8" fill={def.url('ningyo-lumen')} opacity={strength * 0.6}>
            {!STILL && <animate attributeName="opacity" values={`${num(strength * 0.1)};${num(strength * 0.7)};${num(strength * 0.1)}`} dur="2s" begin={`${num(j * 0.25)}s`} repeatCount="indefinite" />}
          </circle>
          <circle r="0.35" fill="#E8FFF8" opacity={strength} />
        </Follow>
      ))}
    </g>
  )
}

/*
 * Costelas que respiram (a partir de 50%, quando ela já emagreceu): no fôlego as costelas de baixo se abrem para fora
 * e sobem um pouco, e a luz entra nos vãos entre elas; voltam ao soltar o ar.
 */
const RIB_OPEN = 'M336 179.6C338.2 180.4 340.6 180.8 343.2 180.4M336.8 183.4C339 184.2 341.4 184.4 343.6 184M388 179.6C385.8 180.4 383.4 180.8 380.8 180.4M387.2 183.4C385 184.2 382.6 184.4 380.4 184'
const RIB_GAPS = 'M337.6 182.6C339.6 183.4 341.6 183.6 343.4 183.2M386.4 182.6C384.4 183.4 382.4 183.6 380.6 183.2'
function RibBreath({ flesh, cycle }: { flesh: string; cycle: string }) {
  const play = (values: string) => !STILL && <animate attributeName="d" values={values} dur={cycle} repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" />
  return (
    <g fill="none" strokeLinecap="round">
      <path d={RIBS} stroke={flesh} strokeWidth={0.5} opacity={0.25}>{play(`${RIBS};${RIB_OPEN};${RIBS}`)}</path>
      <path d={RIB_GAPS} stroke={GLOW} strokeWidth={0.6} opacity={0}>
        {!STILL && <animate attributeName="opacity" values="0;0.45;0" dur={cycle} repeatCount="indefinite" />}
      </path>
    </g>
  )
}

/*
 * Escamas da emenda que se eriçam no bote: a fileira de cima da emenda levanta a borda solta como pelo arrepiado, cada
 * uma girando na sua base, e baixa de novo (ningyo-bristle, só com a classe attack).
 */
function SeamBristle({ body, edge }: { body: string; edge: string }) {
  return (
    <g strokeLinecap="round">
      {SEAM_CENTERS.map((x, k) => (
        <g key={x} className="ningyo-bristle" style={{ transformOrigin: `${x}px 204px`, animationDelay: `${num(Math.abs(k - 4) * 0.03)}s` }}>
          <path d={`M${x - 3.2} 204Q${x} 198.4 ${x + 3.2} 204`} fill="none" stroke={edge} strokeWidth={0.6} opacity={0.8} />
          <path d={`M${x - 2.4} 203.4Q${x} 199.6 ${x + 2.4} 203.4`} fill="none" stroke={shade(body, 1.3)} strokeWidth={0.35} opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

/*
 * Mão do pente, de perto: as lúnulas claras na base de cada unha, as dobras de pele sobre os nós dos dedos fechados e
 * a prega do punho, mais a água que fica no vão entre os dedos e o pente.
 */
function CombHandDetail({ tone }: { tone: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      {GRIP_NAILS.map(([x, y]) => (
        <path key={y} d={`M${x + 0.5} ${y - 0.42}Q${x + 0.1} ${y} ${x + 0.5} ${y + 0.42}`} stroke="#FFF4F0" strokeWidth={0.3} opacity={0.75} />
      ))}
      {GRIP_NAILS.slice(0, 3).map(([x, y]) => (
        <path key={y} d={`M${x - 4.4} ${y - 0.8}q0.4 0.8 0 1.6M${x - 3.8} ${y - 0.6}q0.3 0.6 0 1.2`} stroke={tone} strokeWidth={0.22} opacity={0.4} />
      ))}
      <path d="M0.4 -4.2Q-0.4 -1 0.2 3.4M1.2 -4Q0.6 -1 1 3" stroke={tone} strokeWidth={0.25} opacity={0.35} />
      <path d="M11 -1.6Q12.4 -0.4 11.6 1.2" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.5} />
    </g>
  )
}

/*
 * Veias do lado de dentro do antebraço que penteia: duas linhas azuladas que correm do punho para a dobra do cotovelo
 * na face de sombra, seguindo os quadros do braço erguido.
 */
const innerVeins = ({ elbow, wrist }: Limb) => {
  const F = along(elbow, wrist, NEAR_R[1], NEAR_R[2], litSide(elbow, wrist) + 180)
  return `M${pt(F(0.12, 0.25))}Q${pt(F(0.45, 0.5))} ${pt(F(0.88, 0.3))}M${pt(F(0.3, 0.1))}Q${pt(F(0.55, 0.05))} ${pt(F(0.7, 0.35))}`
}
function InnerVeins({ limbs, dur }: { limbs: Limb[]; dur: string }) {
  const frames = limbs.map(innerVeins)
  return (
    <path d={frames[0]} fill="none" stroke="#8AA0C8" strokeWidth={0.4} strokeLinecap="round" opacity={0.35}>
      {flow(frames, dur)}
    </path>
  )
}

/*
 * Água na prega de baixo de cada seio: um fio de brilho ao longo da prega e uma gota que junta no ponto mais baixo e
 * cai para a barriga, uma em cada seio e desencontradas; vai com o seio (fica no grupo dele).
 */
function FoldWater({ p, k }: { p: (u: number, v: number) => string; k: number }) {
  const [x, y] = p(2, 18.6).split(' ').map(Number)
  return (
    <g>
      <path d={`M${p(-10, 15.4)}Q${p(2, 20.4)} ${p(12, 14.4)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.35} strokeLinecap="round" opacity={0.35} />
      {!STILL && <circle className="ningyo-drip" cx={x} cy={y} r="0.7" fill="#E0F0F8" style={{ '--fall': '14px', animationDelay: `${1.6 + k * 2.3}s` } as CSSProperties} />}
    </g>
  )
}

/*
 * Os últimos fôlegos na derrota: um brilho que sobe e desce no peito três vezes, cada vez mais fraco, e para
 * (ningyo-last-gleam).
 */
function LastBreaths() {
  return <path className="ningyo-last-gleam" d="M346 150C354 146 370 146 378 150" fill="none" stroke={GLOW} strokeWidth={1.6} strokeLinecap="round" opacity={0} />
}

/*
 * A escama sobe pela barriga conforme a vida cai: a cada faixa mais fileiras nascem acima da emenda, primeiro nos
 * flancos e depois fechando para o meio, cada escama com a borda de baixo solta e o brilho do flanco; as mais novas,
 * no alto, são menores e mais apagadas.
 */
const CREEP_ROWS = [0, 1, 2, 3].map((r) => {
  const y = 196 - r * 4.6
  const half = 30 - r * 6
  return Array.from({ length: Math.round(half / 3.4) }, (_, k): Pt => [332 + k * 3.4 + (r % 2) * 1.7, y]).filter(([x]) => x < 332 + half || x > 392 - half)
})
function ScaleCreep({ s, color }: { s: number; color: string }) {
  return (
    <g strokeLinecap="round">
      {CREEP_ROWS.slice(0, s).map((row, r) => row.map(([x, y]) => {
        const w = 1.7 - r * 0.2
        return (
          <g key={`${x} ${y}`} opacity={1 - r * 0.2}>
            <path d={`M${x - w} ${y}Q${x} ${y + w * 1.3} ${x + w} ${y}Q${x} ${y + w * 0.4} ${x - w} ${y}Z`} fill={color} opacity={0.3} />
            <path d={`M${x - w} ${y}Q${x} ${y + w * 1.3} ${x + w} ${y}`} fill="none" stroke={color} strokeWidth={0.5} opacity={0.8} />
          </g>
        )
      }))}
    </g>
  )
}

/*
 * Escamas na curva de fora de cada seio (a partir de 50%): poucas, pequenas, na encosta que dá para o braço, onde a
 * pele do lado já virou peixe; vão com o seio (ficam no grupo dele).
 */
const BREAST_SCALES: Pt[] = [[15, -2], [16.4, 2.6], [15.6, 7], [13.4, 10.6], [17, -6.4]]
function BreastScales({ p, s, color }: { p: (u: number, v: number) => string; s: number; color: string }) {
  return (
    <g strokeLinecap="round" fill="none">
      {BREAST_SCALES.slice(0, s + 1).map(([u, v]) => (
        <g key={`${u} ${v}`}>
          <path d={`M${p(u - 1.6, v - 1)}Q${p(u + 0.6, v)} ${p(u - 1.6, v + 1.2)}`} stroke={color} strokeWidth={0.5} opacity={0.75} />
          <path d={`M${p(u - 1, v - 0.4)}Q${p(u, v)} ${p(u - 1, v + 0.5)}`} stroke="#C8F4EE" strokeWidth={0.25} opacity={0.45} />
        </g>
      ))}
    </g>
  )
}

/*
 * Braço que chama, por cima: o deltoide separado do bíceps por uma linha que corre do ombro para baixo, o bíceps que
 * incha no bote (ningyo-tense, com a classe attack) e o brilho comprido do luar na crista do braço; segue os quadros.
 */
const reachFlex = ({ elbow }: { elbow: Pt }) => {
  const U = along(SHOULDER, elbow, NEAR_R[0], NEAR_R[1], litSide(SHOULDER, elbow))
  return {
    delt: `M${pt(U(0.05, 0.9))}Q${pt(U(0.2, 0.4))} ${pt(U(0.34, -0.2))}`,
    bicep: `M${pt(U(0.35, 1.02))}Q${pt(U(0.6, 1.25))} ${pt(U(0.88, 0.95))}`,
    crest: `M${pt(U(0.12, 0.75))}Q${pt(U(0.5, 0.88))} ${pt(U(0.85, 0.7))}`,
  }
}
function ReachFlex({ frames, tone, glow, dur }: { frames: { elbow: Pt }[]; tone: string; glow: string; dur: string }) {
  const f = frames.map(reachFlex)
  const anim = (key: 'delt' | 'bicep' | 'crest') => ({ d: f[0][key], children: flow(f.map((x) => x[key]), dur) })
  return (
    <g fill="none" strokeLinecap="round">
      <path {...anim('delt')} stroke={tone} strokeWidth={0.45} opacity={0.35} />
      <path {...anim('crest')} stroke={glow} strokeWidth={0.7} opacity={0.35} />
      <path className="ningyo-tense" {...anim('bicep')} stroke={glow} strokeWidth={1.1} opacity={0.5} />
    </g>
  )
}

/*
 * Rubor do golpe no peito: onde o golpe bate a pele fria avermelha por um instante, em mancha macia, e volta ao pálido
 * (ningyo-hit-flush, só com a classe hit).
 */
function HitFlush() {
  const def = useDef()
  return (
    <g className="ningyo-hit-flush">
      <ellipse cx="362" cy="150" rx="22" ry="14" fill={def.url('ningyo-flush')} />
      <ellipse cx="352" cy="128" rx="10" ry="6" fill={def.url('ningyo-flush')} />
    </g>
  )
}

/*
 * Escamas que soltam da cauda ferida (a partir de 50%): de pontos da cauda caem flocos brilhantes que giram, faíscam no
 * luar e somem na água.
 */
function ShedScales({ t, dur, s }: { t: TailArt[]; dur: string; s: number }) {
  if (STILL) return null
  return (
    <g>
      {t[0].glints.slice(0, s * 2).map((_, j) => (
        <Follow key={j} at={t.map((f) => f.glints[j])} dur={dur}>
          <path className="ningyo-shed" d="M-1 0Q0 1.4 1 0Q0 0.4 -1 0Z" fill="#C8F4EE" style={{ '--fall': `${num(WATERLINE - t[0].glints[j][1])}px`, animationDelay: `${num(j * 0.9 + noise(j + 2100))}s` } as CSSProperties} />
        </Follow>
      ))}
    </g>
  )
}

/*
 * O coração que brilha (revelada): por trás do esterno, entre os seios, uma luz do mesmo verde das fotóforas bate
 * através da pele fina, duas batidas e uma pausa, e bate mais depressa conforme a vida cai (--beat por faixa).
 */
const BEAT = [1.4, 1.1, 0.85, 0.65]
function HeartGlow({ s }: { s: number }) {
  const def = useDef()
  return (
    <g className="ningyo-heart" style={{ '--beat': `${BEAT[s - 1]}s` } as CSSProperties}>
      <ellipse cx="358" cy="160" rx="7" ry="9" fill={def.url('ningyo-lumen')} opacity={0.5} />
      <ellipse cx="358.4" cy="160.6" rx="2.6" ry="3.4" fill="#C8FFF0" opacity={0.25} />
    </g>
  )
}

/*
 * Gota que corre pela clavícula: nasce no ombro, escorre pelo osso até a covinha do pescoço e some ali, uma de cada
 * lado e desencontradas (animateMotion sobre o próprio traço da clavícula).
 */
const CLAVICLE_RUNS = ['M336 128.4C342 130.4 348 128.4 353 124.4', 'M388 128.4C382 130.4 376 128.4 371 124.4']
function ClavicleDrops() {
  if (STILL) return null
  return (
    <g>
      {CLAVICLE_RUNS.map((path, k) => (
        <g key={k}>
          <circle r="0.75" fill="#E8F4FA" opacity={0}>
            <animateMotion path={path} dur="4.8s" begin={`${k * 2.6}s`} keyPoints="0;0.2;1;1" keyTimes="0;0.3;0.7;1" calcMode="linear" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.85;0.85;0" keyTimes="0;0.1;0.7;0.75" dur="4.8s" begin={`${k * 2.6}s`} repeatCount="indefinite" />
          </circle>
          <circle r="0.3" fill="#FFFFFF" opacity={0}>
            <animateMotion path={path} dur="4.8s" begin={`${k * 2.6}s`} keyPoints="0;0.2;1;1" keyTimes="0;0.3;0.7;1" calcMode="linear" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.7;0.75" dur="4.8s" begin={`${k * 2.6}s`} repeatCount="indefinite" />
          </circle>
        </g>
      ))}
    </g>
  )
}

/*
 * Nós dos punhos e pontas dos cotovelos: a ponta do osso que salta no punho fino (do lado do mindinho) e no cotovelo,
 * com a luz em cima; no braço de cá segue os quadros (o que penteia na isca, o que chama revelada) e no de lá fica
 * parado na laje. t é onde o nó fica no segmento (0.92 no antebraço para o punho, 0.97 no braço para o cotovelo).
 */
const knob = (e: Pt, w: Pt, r: number, t: number) => {
  const c = add(mix(e, w, t), polar(r * 0.9, litSide(e, w)))
  const a = angleOf(e, w)
  return `M${pt(add(c, polar(1.2, a - 180)))}Q${pt(add(c, polar(1, a + 90 * Math.sign(Math.cos(rad(a))))))} ${pt(add(c, polar(1.2, a)))}`
}
function Knob({ frames, dur, tone }: { frames: string[]; dur: string; tone: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={frames[0]} stroke={tone} strokeWidth={0.45} opacity={0.4}>{flow(frames, dur)}</path>
      <path d={frames[0]} stroke={GLOW} strokeWidth={0.35} opacity={0.55} transform="translate(-0.3 -0.4)">{flow(frames, dur)}</path>
    </g>
  )
}
const limbKnobs = ({ shoulder, elbow, wrist }: Limb) => knob(elbow, wrist, NEAR_R[2], 0.92) + knob(shoulder, elbow, NEAR_R[1], 0.97)
const COMB_KNOBS = COMB_LIMBS.map(limbKnobs)
const FAR_KNOB = [knob(FAR_ELBOW, FAR_WRIST, 4.6, 0.92) + knob(FAR_SHOULDER, FAR_ELBOW, 5.2, 0.97)]

/*
 * Covinhas do alto dos ombros: o ponto onde a clavícula encontra o ombro faz uma depressão pequena, com sombra embaixo
 * e o brilho do luar na borda de cima; mais fundas a partir de 50%, com o corpo mais magro.
 */
const SHOULDER_DIMPLES: Pt[] = [[333.6, 127.4], [390.4, 127.4]]
function ShoulderDimples({ tone, deep }: { tone: string; deep: boolean }) {
  return (
    <g fill="none" strokeLinecap="round">
      {SHOULDER_DIMPLES.map(([x, y]) => (
        <g key={x}>
          <path d={`M${x - 1.6} ${y + 0.6}Q${x} ${y + 2} ${x + 1.6} ${y + 0.6}`} stroke={tone} strokeWidth={deep ? 0.7 : 0.45} opacity={deep ? 0.45 : 0.3} />
          <path d={`M${x - 1.4} ${y - 0.4}Q${x} ${y - 1.2} ${x + 1.4} ${y - 0.4}`} stroke={GLOW} strokeWidth={0.4} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

/*
 * Geada na pele (a partir de 50%, com o frio do mar de tempestade): cristais miúdos de seis pontas no alto dos seios
 * e nos ombros, que piscam desencontrados ao luar; nos seios ficam no grupo de cada um e vão com ele.
 */
const FROST_BREAST: Pt[] = [[-6, -11], [2, -13], [9, -10], [-2, -8], [12, -5]]
const FROST_SHOULDERS: Pt[] = [[331, 124], [336, 120.6], [389, 123], [393.6, 120]]
const crystal = (c: Pt, r: number) => [0, 60, 120].map((a) => `M${pt(add(c, polar(r, a)))}L${pt(add(c, polar(r, a + 180)))}`).join('')
function Frost({ at, seed }: { at: Pt[]; seed: number }) {
  return (
    <g stroke="#F0FAFF" strokeWidth={0.22} strokeLinecap="round">
      {at.map((c, k) => (
        <path key={k} d={crystal(c, 0.9 + noise(seed + k) * 0.5)} opacity={0.4}>
          {!STILL && <animate attributeName="opacity" values="0.15;0.85;0.15" dur={`${num(2.4 + noise(seed + k + 9) * 2)}s`} begin={`${num(noise(seed + k + 3) * 2)}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}
const breastFrost = (p: (u: number, v: number) => string) => FROST_BREAST.map(([u, v]) => p(u, v).split(' ').map(Number) as Pt)

/*
 * O peito que se enche com o canto (isca): enquanto ela canta (os primeiros 44% do ciclo de 18 s, como ningyo-sing),
 * o alto do peito sobe em fôlegos longos de frase, e a luz do colo cresce e cai com cada um; quando o canto para, o
 * peito volta ao fôlego calmo.
 */
function SongSwell() {
  return (
    <g className="ningyo-song-swell" fill="none" strokeLinecap="round">
      <path d="M342 136C350 133 374 133 382 136" stroke={GLOW} strokeWidth={1.6} opacity={0.3} />
      <path d="M346 140C354 138 370 138 378 140" stroke={GLOW} strokeWidth={0.8} opacity={0.25} />
    </g>
  )
}

/*
 * Sombra de nuvem: de tempos em tempos uma nuvem cobre a lua e a sombra dela atravessa o quadro inteiro, da esquerda
 * para a direita, apagando o luar de tudo ao mesmo tempo (mar, laje, cauda, braços e corpo) e não só da pele, que é o
 * que a deixava falsa. É um véu azulado e fraco, de bordas com centenas de unidades, que nunca chega ao preto; revelada,
 * com o céu de tempestade, passa mais vezes e um pouco mais forte.
 */
function CloudShade({ storm }: { storm: boolean }) {
  const def = useDef()
  if (STILL) return null
  const stop = (offset: number, on: boolean) => <stop offset={offset} stopColor="#0A1426" stopOpacity={on ? (storm ? 0.22 : 0.14) : 0} />
  return (
    <g pointerEvents="none">
      <linearGradient id={def.id('ningyo-cloud')}>
        {stop(0, false)}
        {stop(0.35, true)}
        {stop(0.65, true)}
        {stop(1, false)}
      </linearGradient>
      <rect className="ningyo-cloud" x="-1400" y="0" width="1400" height="330" fill={def.url('ningyo-cloud')} style={{ animationDuration: storm ? '18s' : '30s' }} />
    </g>
  )
}

/*
 * Arrepio dos braços na chuva (a partir de 75%): pontinhos na face de cima do braço, do ombro até o cotovelo, que
 * aparecem quando a chuva aperta; no braço que chama seguem os quadros, no de lá ficam parados.
 */
const ARM_GOOSE: [number, number][] = [[0.15, 0.5], [0.24, 0.75], [0.33, 0.4], [0.42, 0.65], [0.5, 0.85], [0.58, 0.45], [0.67, 0.7], [0.76, 0.55], [0.85, 0.8]]
const armGoose = (s: Pt, e: Pt, r1: number, r2: number) => {
  const U = along(s, e, r1, r2, litSide(s, e))
  return ARM_GOOSE.map(([t, k]) => `M${pt(U(t, k))}h0.01`).join('')
}
function ArmGoose({ frames, dur, tone }: { frames: string[]; dur: string; tone: string }) {
  return (
    <path className="ningyo-goose" d={frames[0]} fill="none" stroke={tone} strokeWidth={0.55} strokeLinecap="round" opacity={0.4}>
      {frames.length > 1 && flow(frames, dur)}
    </path>
  )
}

/*
 * Pontas dos dedos enrugadas pela água: as dobrinhas finas de través nas polpas dos dedos que apertam o pente, de quem
 * passou a noite no mar.
 */
function PrunedTips({ tone }: { tone: string }) {
  return (
    <path d={GRIP_NAILS.map(([x, y]) => `M${x - 1.6} ${y - 0.7}q0.3 0.35 0 0.7q-0.3 0.35 0 0.7M${x - 2.4} ${y - 0.6}q0.25 0.3 0 0.6q-0.25 0.3 0 0.6`).join('')}
      fill="none" stroke={tone} strokeWidth={0.18} strokeLinecap="round" opacity={0.45} />
  )
}

/*
 * O pente na derrota: o pente de laca da isca caiu da mão e boia no mar à direita da laje, partido em dois, as metades
 * deitadas na água (achatadas na altura) e afastando-se devagar uma da outra no balanço, cada uma com o reflexo
 * vermelho embaixo e um fio de cabelo preso nos dentes que se estende na água.
 */
function DroppedComb() {
  const def = useDef()
  const half = (clip: string) => (
    <g clipPath={def.url(clip)}>
      <path d={COMB_BODY} fill={def.url('ningyo-lacquer')} stroke="#3A0A10" strokeWidth={0.4} />
      <path d={COMB_TEETH} fill="none" stroke="#5A1018" strokeWidth={0.7} strokeLinecap="round" />
      <path d={COMB_GOLD} fill="none" stroke="#E8C060" strokeWidth={0.35} opacity={0.6} />
      <path d={COMB_INLAY} fill="none" stroke="#E8F0F4" strokeWidth={0.45} strokeLinecap="round" opacity={0.5} />
    </g>
  )
  const bob = (values: string, dur: string) => !STILL && <animateTransform attributeName="transform" type="translate" values={values} dur={dur} repeatCount="indefinite" />
  return (
    <g>
      <ellipse cx="551" cy={WATERLINE + 1.4} rx="9" ry="1.2" fill="#7A1820" opacity={0.3} />
      <path d={`M556 ${WATERLINE - 0.4}C562 ${WATERLINE + 0.6} 568 ${WATERLINE - 0.2} 576 ${WATERLINE + 0.8}`} fill="none" stroke="#12161E" strokeWidth={0.5} strokeLinecap="round" />
      <g>
        {bob('0 0;0 0.6;0 0', '3.4s')}
        <g transform={`translate(530 ${WATERLINE - 1}) rotate(-6) scale(1 0.5)`}>
          <clipPath id={def.id('ningyo-comb-top')}><rect x="0" y="-14" width="30" height="13.6" /></clipPath>
          <clipPath id={def.id('ningyo-comb-bottom')}><rect x="0" y="0.4" width="30" height="14" /></clipPath>
          {half('ningyo-comb-top')}
        </g>
      </g>
      <g>
        {bob('0 0;3 0.4;0 0', '5.2s')}
        <g transform={`translate(534 ${WATERLINE + 0.4}) rotate(8) scale(1 0.5)`}>{half('ningyo-comb-bottom')}</g>
      </g>
    </g>
  )
}

/*
 * Pérolas espalhadas na laje (com o colar partido, a partir de 50%): as contas que caíram do fio rolaram pela encosta
 * de cá da pedra, longe da cauda; umas param nas fendas, cada uma com a sombra e o brilho do luar, que pisca quando a luz bate.
 */
const LOOSE_PEARLS: [number, number, number][] = [[292, 214.6, 1.3], [287, 217, 1.1], [298.6, 213.4, 1.2], [282.4, 220.6, 1], [306, 212.6, 1.1], [270, 222, 1.2], [262.4, 229, 1], [276.6, 220.4, 0.9]]
function LoosePearls() {
  const def = useDef()
  return (
    <g>
      {LOOSE_PEARLS.map(([x, y, r], k) => (
        <g key={k}>
          <ellipse cx={x + 0.5} cy={y + r * 0.8} rx={r * 1.2} ry={r * 0.4} fill="#05080A" opacity={0.35} />
          <circle cx={x} cy={y} r={r} fill={def.url('ningyo-pearl')} />
          <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#FFFFFF" opacity={0.85}>
            {!STILL && <animate attributeName="opacity" values="0.5;1;0.5" dur={`${num(2.6 + noise(k + 2400) * 2)}s`} repeatCount="indefinite" />}
          </circle>
        </g>
      ))}
    </g>
  )
}

// Boca no espaço de HEAD, levada ao corpo com a inclinação da cabeça de cada faixa (o canto e o grito saem dela).
const MOUTH: Pt = [351.4, 100.8]

/**
 * Ningyo da batalha, alternativa ao dragão com o mesmo contrato: tronco de mulher nua e cauda de peixe, na laje de
 * rocha da costa de Obama, no mar de Wakasa (`Wakasa`). Acima de 87,5% da vida é a isca: sentada na laje com a cauda
 * descendo até a água, ela penteia o cabelo encharcado com o pente de laca e canta de olhos fechados, com a concha
 * aberta e a pérola ao lado; o braço que penteia puxa o seio de cá e os dois quicam quando a mão volta ao alto. Ao se
 * revelar o mar estoura, a cauda se ergue em arco sobre a laje com a nadadeira espinhosa, brotam os chifres dourados, as
 * guelras e as nadadeiras das orelhas e dos braços, e os olhos viram fenda; ao voltar para a isca (o aluno erra), ela
 * afunda de novo e volta a pentear.
 *
 * Daí em diante ela estende a mão de membrana ao aluno e balança, e no ataque grita (anéis de som) e chicoteia a cauda.
 * A cada faixa (≤75%, ≤50%, ≤25%) a cauda soma feridas que sangram na laje e tingem a água, as escamas sobem pela pele
 * e pelo rosto, as cores e as pintas luminosas se apagam; o colar arrebenta e o grampo de coral cai (≤50%); o cabelo
 * gruda no rosto, os olhos se fecham e a cabeça pende (≤25%). Derrotada, o tronco tomba de bruços sobre a laje e a
 * cauda escorrega mole para o mar. Censurada (censored), ela usa biquíni e uma mecha desce por cima dele; a aréola e o
 * mamilo nem são desenhados.
 */
export function Ningyo({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  const reveal = useTurnOn(!lure, 2600)
  const hide = useTurnOn(lure, 2200)
  const shift = useShift(lure ? -1 : s, 1600)
  const svg = useRef<SVGSVGElement>(null)
  // A cauda escorrega junto com o tombo do tronco (ningyo-slump, 1,2 s) ao chegar à derrota.
  useLayoutEffect(() => {
    if (s === 4) svg.current?.querySelectorAll<SVGAnimationElement>('.ningyo-once').forEach((a) => a.beginElement())
  }, [s])
  const amp = AMPLITUDE[s]
  const dead = !lure && s === 4
  const skin = lure ? LURE_SKIN : SKIN[s]
  const face = lure ? LURE_FACE : { ...COLD_FACE, skin }
  // Sombras e contornos do corpo saem do próprio tom da pele, como os do rosto; na moça, uma sombra rosada.
  const tone = shade(skin, 0.62)
  // Sombra de volume com matiz, da família do blush do rosto (rosada na moça, azul-fria no peixe): o cinza de tone deixava
  // tronco, seios e braços com cara de suja ao lado do rosto limpo. tone fica para contornos e traços.
  const shadow = tint(shade(skin, 0.7), lure ? '#C98A80' : '#7A94AC', 0.45)
  // Traços de músculo e dobra na mesma sombra do volume: o salmão forte deixava braços e tronco corados ao lado do rosto.
  const flesh = lure ? shadow : tone
  const teat = lure ? LURE_TEAT : TEATS[s]
  const lantern = lure || s < 3
  // A luz da lanterna na pele vem mais clara que a da chama, senão o braço amarela e destoa do rosto.
  const nearGlow = lantern ? tint(LANTERN, '#FFFFFF', 0.45) : MOON
  const dur = `${CYCLE[s] * 2}s`
  const tailDur = lure ? '4s' : dur
  const colors: TailColors = lure
    ? { body: LURE_TAIL, belly: LURE_BELLY, fin: LURE_FIN, edge: LURE_FIN_EDGE, sheen: 0.7 }
    : { body: TAIL[s], belly: BELLY[s], fin: FIN[s], edge: FIN_EDGE, sheen: SHEEN[s] }
  const scale = colors.body
  const sway = lure ? 0.6 : amp
  const art = useMemo(() => ({
    tail: lure ? framesOf(1, (i) => tail(lureSpine(i), LURE_HALF, beating(LURE_LOOK, i, 1))) : s === 4 ? falling(fightLook(4)) : framesOf(amp, (i) => tail(fightSpine(i, amp), FIGHT_HALF, beating(fightLook(s), i, amp))),
    hair: dead ? [wetLock(DEAD_HAIR)] : framesOf(sway, (i) => wetLock(hairSpine(i, sway))),
    near: framesOf(amp, (i) => sideLock(i, amp, NEAR_ROOT, [317, 170], 3)),
    far: framesOf(sway, (i) => sideLock(i, sway, FAR_ROOT, [408, 172], 5)),
    curtain: framesOf(sway, (i) => curtain(i, sway, lure ? 0 : HEAD_TILT[s])),
    reach: framesOf(amp, (i) => reachAt(i, amp)),
    farHand: farHands(lure, amp, dead),
  }), [amp, s, lure, sway, dead])
  // A mão de lá fica no luar e, como o braço de lá, ganha nadadeira só revelada.
  const farLook = { skin, tone, glow: MOON, fin: colors.fin, s: lure ? 0 : s, dur: lure ? `${CYCLE[0] * 2}s` : dur }
  const play = (frames: string[]) => (dead ? once(frames, '1.2s') : flow(frames, tailDur))
  const skinScales = SKIN_SCALES.filter(([x, y]) => y > SCALE_TOP[s] && Math.abs(x - 362) > (y - SCALE_TOP[s] < 14 ? 26 : 14 - (y - SCALE_TOP[s] - 14) * 0.6))
  const mouth = headToBody(MOUTH, lure ? 0 : HEAD_TILT[s])
  const comb = { at: COMB_ALL.map((c) => pt(c.wrist)), turn: COMB_ALL.map((c) => num(c.turn)) }
  const classes = ['ningyo', `s${s}`, lure ? 'lure' : '', dead ? 'dead' : '', reveal ? 'reveal' : '', hide ? 'hide' : '', shift && !reveal && !hide ? `shift-${shift.dir}` : '']
  // Seio com o balanço do braço (isca) e a classe que leva o tranco do CSS: o desenho, o recorte e o contorno usam o mesmo.
  const motion = useMemo(() => bustMotion(lure, amp), [lure, amp])
  const motionDur = lure ? '6s' : dur
  const bust = (k: number, props: Record<string, unknown>) => (
    <path key={k} className="ningyo-jiggle" d={breast(...BUST[k])} {...props}>
      {motion && <Sway k={k} m={motion[k]} dur={motionDur} />}
      {morph(k, motion?.[k], breast, motionDur)}
    </path>
  )

  return (
    <Censored.Provider value={censored}>
      <DefsScope.Provider value={scope}>
        <svg ref={svg} className={classes.join(' ')} style={{ '--amp': amp, '--cycle': `${CYCLE[s]}s` } as CSSProperties} viewBox="0 0 680 330" role="img" aria-label={`Ningyo com ${hp} de ${max} pontos de vida`}>
          <defs>
            <radialGradient id={def.id('ningyo-areola')} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={teat.areola[0]} stopOpacity="0.92" />
              <stop offset="55%" stopColor={teat.areola[1]} stopOpacity="0.82" />
              <stop offset="82%" stopColor={teat.areola[2]} stopOpacity="0.48" />
              <stop offset="100%" stopColor={teat.areola[3]} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={def.id('ningyo-nipple')} cx="58%" cy="38%" r="55%">
              <stop offset="0%" stopColor={teat.nipple[0]} />
              <stop offset="55%" stopColor={teat.nipple[1]} />
              <stop offset="100%" stopColor={teat.nipple[2]} />
            </radialGradient>
            <linearGradient id={def.id('ningyo-breast-shade')} x1="0" y1="0" x2="0" y2="1">
              <stop offset=".55" stopColor={shadow} stopOpacity={0} />
              <stop offset="1" stopColor={shadow} stopOpacity={0.12} />
            </linearGradient>
            {/* A sombra que o seio projeta logo abaixo da prega tem de ser mais escura que a base dele, senão ele parece uma bolha
                translúcida pousada na pele. */}
            <radialGradient id={def.id('ningyo-under')}>
              <stop offset="0" stopColor={shadow} stopOpacity={0.5} />
              <stop offset="1" stopColor={shadow} stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('ningyo-flush')}>
              <stop offset="0" stopColor="#F2A0A4" stopOpacity={0.35} />
              <stop offset="1" stopColor="#F2A0A4" stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('ningyo-blush')}>
              <stop offset="0" stopColor={lure ? '#F2A0A4' : '#8CA8BC'} stopOpacity={lure ? 0.26 : 0.2} />
              <stop offset="1" stopColor={lure ? '#F2A0A4' : '#8CA8BC'} stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('ningyo-highlight')}>
              <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </radialGradient>
            <linearGradient id={def.id('ningyo-skin')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={shadow} stopOpacity={0.24} />
              <stop offset=".4" stopColor={shadow} stopOpacity={0} />
              <stop offset=".8" stopColor={shadow} stopOpacity={0.06} />
              <stop offset="1" stopColor={shade(shadow, 0.8)} stopOpacity={0.3} />
            </linearGradient>
            <linearGradient id={def.id('ningyo-neck')} gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="132">
              <stop offset="0" stopColor={shadow} stopOpacity={0.28} />
              <stop offset="1" stopColor={shadow} stopOpacity={0} />
            </linearGradient>
            <linearGradient id={def.id('ningyo-lacquer')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#D8404A" />
              <stop offset=".6" stopColor="#9A1A24" />
              <stop offset="1" stopColor="#4A0A10" />
            </linearGradient>
            <radialGradient id={def.id('ningyo-pearl')} cx=".38" cy=".34" r=".7">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset=".45" stopColor="#F2ECE4" />
              <stop offset=".8" stopColor="#D8D0D8" />
              <stop offset="1" stopColor="#B8B0C0" />
            </radialGradient>
            <radialGradient id={def.id('ningyo-pearl-glow')}>
              <stop offset="0" stopColor="#F4F0FF" stopOpacity={0.7} />
              <stop offset="1" stopColor="#C8D8FF" stopOpacity={0} />
            </radialGradient>
            <linearGradient id={def.id('ningyo-shell')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F4D8C8" />
              <stop offset=".6" stopColor="#D89A88" />
              <stop offset="1" stopColor="#A86A5A" />
            </linearGradient>
            <linearGradient id={def.id('ningyo-horn')} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#8A6420" />
              <stop offset=".45" stopColor="#E8C060" />
              <stop offset="1" stopColor="#FFF2C0" />
            </linearGradient>
            <radialGradient id={def.id('ningyo-lumen')}>
              <stop offset="0" stopColor="#B8FFF0" stopOpacity={0.9} />
              <stop offset="1" stopColor="#40E0C8" stopOpacity={0} />
            </radialGradient>
            {/* Furta-cor da cauda: o azul vira verde-água e violeta conforme a escama vira para a luz. */}
            <linearGradient id={def.id('ningyo-iridescence')} gradientUnits="userSpaceOnUse" x1="200" y1="150" x2="540" y2="280">
              <stop offset="0" stopColor="#9AF0E8" stopOpacity={0.5} />
              <stop offset=".3" stopColor="#7AB8F0" stopOpacity={0.1} />
              <stop offset=".5" stopColor="#D8A8F0" stopOpacity={0.45} />
              <stop offset=".7" stopColor="#7AB8F0" stopOpacity={0.05} />
              <stop offset="1" stopColor="#9AF0E8" stopOpacity={0.4} />
              {!STILL && <animate attributeName="x1" values="200;260;200" dur="7s" repeatCount="indefinite" />}
            </linearGradient>
            <linearGradient id={def.id('ningyo-belly-shade')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.25} />
              <stop offset="1" stopColor="#0C1A1E" stopOpacity={0.25} />
            </linearGradient>
            <linearGradient id={def.id('ningyo-fin-gloss')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
              <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
              <stop offset="1" stopColor={colors.edge} stopOpacity={0.3} />
            </linearGradient>
            <linearGradient id={def.id('ningyo-rock')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4A5258" />
              <stop offset=".35" stopColor="#30373C" />
              <stop offset="1" stopColor="#171C20" />
            </linearGradient>
            <linearGradient id={def.id('ningyo-rock-top')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#5A646A" />
              <stop offset=".6" stopColor="#6E7A82" />
              <stop offset="1" stopColor="#8A98A2" />
            </linearGradient>
            <linearGradient id={def.id('ningyo-sea')} gradientUnits="userSpaceOnUse" x1="0" y1={WATERLINE} x2="0" y2="330">
              <stop offset="0" stopColor="#2A4A5C" stopOpacity={0.75} />
              <stop offset="1" stopColor="#0E1C26" stopOpacity={0.95} />
            </linearGradient>
            <radialGradient id={def.id('ningyo-swell')}>
              <stop offset="0" stopColor="#9FD6E4" stopOpacity={0.6} />
              <stop offset=".6" stopColor="#5AA0B8" stopOpacity={0.25} />
              <stop offset="1" stopColor="#5AA0B8" stopOpacity={0} />
            </radialGradient>
            <linearGradient id={def.id('ningyo-film')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
              <stop offset=".5" stopColor="#E8F6FC" stopOpacity={0.18} />
              <stop offset=".85" stopColor="#FFFFFF" stopOpacity={0.26} />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </linearGradient>
            <linearGradient id={def.id('ningyo-band')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#C8FFF4" stopOpacity={0} />
              <stop offset=".5" stopColor="#C8FFF4" stopOpacity={0.65} />
              <stop offset=".7" stopColor="#E8C8FF" stopOpacity={0.4} />
              <stop offset="1" stopColor="#E8C8FF" stopOpacity={0} />
            </linearGradient>
            <radialGradient id={def.id('ningyo-lantern')} cx=".2" cy=".45" r=".8">
              <stop offset="0" stopColor={LANTERN} stopOpacity={0.32} />
              <stop offset="1" stopColor={LANTERN} stopOpacity={0} />
            </radialGradient>
            <filter id={def.id('ningyo-soft')} x="-40%" y="-80%" width="180%" height="260%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            {BUST.map(([c, side], k) => <clipPath key={side} id={def.id(`ningyo-bust-clip-${k}`)}><path d={breast(c, side)}>{morph(k, motion?.[k], breast, motionDur)}</path></clipPath>)}
            <clipPath id={def.id('ningyo-below')}><rect x="0" y={WATERLINE} width="680" height="62" /></clipPath>
            <clipPath id={def.id('ningyo-rock-clip')}><path d={ROCK} /></clipPath>
            <filter id={def.id('ningyo-blur')} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1.6" />
            </filter>
          </defs>

          <Wakasa s={s} lure={lure} event={event} />
          <ellipse cx="356" cy="282" rx="150" ry="8" fill="#060A0E" opacity={0.5} filter={def.url('ningyo-soft')} />

          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
            <g className="ningyo-pose">
              <Rock s={s} lure={lure} />
              <WetRock lure={lure} dead={dead} />
              <HandPrint dead={dead} />
              {dead && <DroppedComb />}
              {!lure && s >= 2 && <LoosePearls />}
              {!lure && s >= 2 && <Scattered />}

              <g className="ningyo-upper">
                <g className="ningyo-hair"><Hair frames={art.hair} dur={dur} /></g>
              </g>

              <TailShadow t={art.tail} play={play} />
              {!lure && !dead && <TailReflection t={art.tail} play={play} color={colors.body} />}
              <g className="ningyo-tail">
                <TailBody t={art.tail} c={colors} play={play} torn={!lure && s >= 2} glow={!lure && !dead} />
                {lure && <FinFlick t={art.tail} dur={tailDur} />}
                {!lure && <Lumens points={art.tail[0].lumens} strength={LUMINE[s]} />}
                {!dead && <TailGlints frames={art.tail} sheen={colors.sheen} dur={tailDur} />}
                {!lure && <Wounds s={s} />}
                {!lure && !dead && <TailWater t={art.tail} dur={tailDur} />}
                {!lure && !dead && s >= 2 && <ShedScales t={art.tail} dur={tailDur} s={s} />}
                {!lure && !dead && s >= 2 && <Shed color={scale} />}
                {!lure && !dead && (
                  <g className="ningyo-lash" transform="translate(522 150)">
                    {LASH_SPRAY.map(([dx, dy], k) => <circle key={k} r={1.2 + noise(k + 130) * 1.6} fill="#D8ECF4" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />)}
                  </g>
                )}
              </g>

              <g className="ningyo-upper">
                {/* Braço de lá, atrás do tronco, com a mão apoiada na laje. */}
                <g className="ningyo-far-arm">
                  <HandLayer art={art.farHand} layer="lines" look={farLook} />
                  <path d={FAR_ARM} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6} />
                  <path d={FAR_ARM} fill={skin} />
                  <path d={FAR_ARM} fill={shadow} opacity={0.16} />
                  <HandLayer art={art.farHand} layer="inside" look={farLook} />
                  <ArmShade frames={FAR_LIGHT} tone={flesh} glow={MOON} dur={dur} />
                  <Muscles frames={FAR_MUSCLES} tone={flesh} glow={MOON} dur={dur} />
                  <ArmBeads frames={FAR_BEADS} dur={dur} />
                  <JointSkin limbs={FAR_LIMB} r={5.2} tone={flesh} glow={MOON} dur={dur} />
                  <FarLoad lure={lure} dead={dead} tone={flesh} glow={MOON} dur={dur} />
                  {!lure && (
                    <g className="ningyo-scales">
                      <path className="ningyo-arm-fin" d={FAR_FIN.d} fill={colors.fin} opacity={0.55} />
                      <path className="ningyo-arm-fin" d={FAR_FIN.rays} fill="none" stroke={shade(colors.fin, 0.5)} strokeWidth={0.5} />
                      <path className="ningyo-arm-fin" d={rayBones(FAR_FIN.rays)} fill="none" stroke={shade(colors.fin, 0.45)} strokeWidth={0.3} />
                      <path className="ningyo-arm-fin" d={FAR_FIN.d} fill="none" stroke={colors.edge} strokeWidth={0.4} opacity={0.5} />
                      {s >= 2 && <ArmLumens frames={[armLumens(FAR_ELBOW, FAR_WRIST, 5.2)]} dur={dur} strength={LUMINE[s]} />}
                      <Knob frames={FAR_KNOB} dur={dur} tone={flesh} />
                      {!lure && s >= 1 && s < 4 && <ArmGoose frames={[armGoose(FAR_SHOULDER, FAR_ELBOW, 6.6, 5.2)]} dur={dur} tone={flesh} />}
                      {s >= 3 && <path d={armScales(FAR_SHOULDER, FAR_ELBOW, 6.6, 5.2)} fill="none" stroke={scale} strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />}
                      <path d={FAR_VEIN} fill="none" stroke="#7C98B0" strokeWidth={0.5} strokeLinecap="round" opacity={0.35} />
                      {s >= 2 && <path d={FAR_SCALES} fill="none" stroke={scale} strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />}
                    </g>
                  )}
                </g>
                <g className="ningyo-head" style={{ rotate: `${lure ? 0 : HEAD_TILT[s]}deg` }}>
                  <g transform={HEAD}><Hair frames={art.far} dur={dur} /></g>
                </g>

                {/* Braço de cá: na isca o que penteia (os quadros do pente), revelado o estendido; o ombro encaixa por trás do tronco. */}
                {lure ? (
                  <g>
                    <path d={COMB_ALL[0].arm} fill="none" stroke={tone} strokeWidth={1.2} strokeOpacity={0.6}>{flow(COMB_ALL.map((c) => c.arm), '6s')}</path>
                    <path d={COMB_ALL[0].arm} fill={skin}>{flow(COMB_ALL.map((c) => c.arm), '6s')}</path>
                    <ArmShade frames={COMB_LIGHT} tone={flesh} glow={nearGlow} dur="6s" />
                    <Muscles frames={COMB_MUSCLES} tone={flesh} glow={nearGlow} dur="6s" />
                    <ArmBeads frames={COMB_BEADS} dur="6s" />
                    <JointSkin limbs={COMB_LIMBS} r={5.4} tone={flesh} glow={nearGlow} dur="6s" />
                    <ElbowDrips />
                    <Knob frames={COMB_KNOBS} dur="6s" tone={flesh} />
                    <InnerVeins limbs={COMB_LIMBS} dur="6s" />
                    <ellipse cx="332" cy="137" rx="6" ry="6.4" fill={skin} />
                  </g>
                ) : (
                  <g className="ningyo-arm">
                    <ReachArm frames={art.reach} skin={skin} tone={tone} flesh={flesh} glow={nearGlow} colors={colors} s={s} scale={scale} dur={dur} />
                    <ReachFlex frames={art.reach} tone={flesh} glow={nearGlow} dur={dur} />
                    <Knob frames={art.reach.map(({ elbow, wrist }) => limbKnobs({ shoulder: SHOULDER, elbow, wrist }))} dur={dur} tone={flesh} />
                    {s >= 1 && s < 4 && <ArmGoose frames={art.reach.map(({ elbow }) => armGoose(SHOULDER, elbow, NEAR_R[0], NEAR_R[1]))} dur={dur} tone={flesh} />}
                    {!dead && <ClawSlash at={art.reach[0].wrist} />}
                  </g>
                )}

                <path d={NECK} fill={skin} stroke={tone} strokeWidth={0.6} strokeOpacity={0.5} />
                <Pulse lure={lure} s={s} tone={tone} />
                {s < 4 && <ClavicleDrops />}
                <ShoulderDimples tone={flesh} deep={!lure && s >= 2} />
                {!lure && s >= 2 && s < 4 && <Frost at={FROST_SHOULDERS} seed={2300} />}
                {!lure && !dead && <NeckStrain tone={tone} glow={nearGlow} />}
                {!lure && <Gills tone={tone} />}
                {!lure && !dead && <GillFlaps tone={tone} cycle={s === 3 ? CYCLE[s] * 0.45 : CYCLE[s]} />}
                {!lure && <BackFin fin={colors.fin} edge={colors.edge} amp={amp} dur={dur} />}
                {/* Os seios saem do contorno das costelas: o traço fica só onde o seio passa da borda do tronco. */}
                {BUST.map((_, k) => bust(k, { fill: skin, stroke: tone, strokeWidth: 0.7, strokeOpacity: 0.6 }))}
                {/* Contorno sem o segmento que fecha o topo, que riscava uma reta na base do pescoço. */}
                <path d={BODY} fill={skin} />
                <path d={BODY.slice(0, -1)} fill="none" stroke={tone} strokeWidth={0.7} strokeOpacity={0.6} />
                <path d={BODY} fill={def.url('ningyo-skin')} />
                {BUST.map((_, k) => bust(k, { fill: skin }))}
                {/* Aqui e não nas defs: o recorte balança com os seios, e o tranco vem da classe do evento no grupo acima. */}
                <clipPath id={def.id('ningyo-body-clip')}><path d={BODY} />{BUST.map((_, k) => bust(k, {}))}</clipPath>
                {/* As luzes que correm pela borda do tronco passam por trás dos seios: sem esta máscara elas atravessavam o seio
                    e o deixavam com cara de bolha translúcida. */}
                <mask id={def.id('ningyo-no-bust')} maskUnits="userSpaceOnUse" x="300" y="90" width="130" height="140">
                  <rect x="300" y="90" width="130" height="140" fill="#FFFFFF" />
                  {BUST.map((_, k) => bust(k, { fill: '#000000' }))}
                </mask>
                <g clipPath={def.url('ningyo-body-clip')}>
                  <rect x="310" y="112" width="100" height="24" fill={def.url('ningyo-neck')} />
                  <path d={WAIST_SHADE} fill={shadow} opacity={0.18} />
                  <Anatomy tone={tone} flesh={flesh} lure={lure} lantern={lantern} s={s} />
                  <Breathing tone={tone} flesh={flesh} />
                  {!dead && <BellyBreath tone={tone} />}
                  {!lure && !dead && s >= 2 && <RibBreath flesh={flesh} cycle={`${CYCLE[s]}s`} />}
                  {dead && <LastBreaths />}
                  <Twist lure={lure} amp={amp} dur={dur} flesh={flesh} />
                  <HipLines flesh={flesh} />
                  <NavelPool dead={dead} />
                  <Hollows dead={dead} />
                  {!lure && s >= 2 && <Mottle s={s} tone={tone} />}
                  {!lure && s >= 3 && <Bruises s={s} />}
                  {!lure && <Tense tone={tone} glow={nearGlow} />}
                  {!lure && <ArmpitOpen frames={art.reach} dur={dur} tone={flesh} />}
                  {lure && <SingingFlush />}
                  <WetSkin lure={lure} />
                  <BodyBeads dead={dead} />
                  {lantern && <LanternWarmth />}
                  {lure && <Subsurface />}
                  <Freckles />
                  {!lure && <BodyLights s={s} strength={LUMINE[s]} />}
                  {!lure && s >= 2 && <Scratches s={s} />}
                  <Flinch />
                  {!lure && !dead && <ShoulderStrands />}
                  {s < 4 && <ShoulderSplash />}
                  {!lure && s >= 1 && s < 4 && <RainOnSkin s={s} />}
                  {!lure && !dead && <BoltRim />}
                  {!dead && <HitFlush />}
                  {!lure && !dead && s >= 1 && <HeartGlow s={s} />}
                  {/* Sombra das mechas no ombro e no colo, com o mesmo vento e a mesma inclinação da cabeça. */}
                  <g className="ningyo-head" style={{ rotate: `${lure ? 0 : HEAD_TILT[s]}deg` }}>
                    <g transform={HEAD}>
                      <g className="ningyo-hair-shadow" transform="translate(1.6 2.4)">
                        {lure ? <Hair frames={COMBED} dur="6s" /> : <Hair frames={art.near} dur={dur} />}
                        <Hair frames={art.far} dur={dur} />
                        {censored && <Hair frames={art.curtain} dur={dur} />}
                      </g>
                    </g>
                  </g>
                  <ShoulderCap flesh={flesh} lure={lure} />
                  {lure && <Stretch flesh={flesh} tone={tone} />}
                  {lure && <ClavicleLift tone={flesh} glow={nearGlow} />}
                  {!dead && <Caustics />}
                  {s < 4 && <Rolls />}
                  <BustShadows motion={motion} dur={motionDur} tone={tone} />
                  <Bust tone={tone} shadow={shadow} lure={lure} teat={teat} s={s} scale={scale} motion={motion} dur={motionDur} />
                  <Cleavage motion={motion} dur={motionDur} dead={dead} />
                  {lure && <WinkLean tone={tone} />}
                  {lure && <SongSwell />}
                  <ArmShadow frames={lure ? COMB_ALL.map((c) => c.arm) : art.reach.map(({ elbow, wrist }) => capsule(SHOULDER, elbow, NEAR_R[0], NEAR_R[1]) + capsule(elbow, wrist, NEAR_R[1], NEAR_R[2]))} dur={lure ? '6s' : dur} color={shadow} />
                  {!lure && (
                    <g className="ningyo-scales" fill="none" stroke={scale} strokeWidth={0.8} strokeLinecap="round" opacity={0.75}>
                      {skinScales.map(([x, y]) => <path key={`${x} ${y}`} className="ningyo-shimmer" style={{ animationDelay: `${num((210 - y) * 0.06 + (x % 7) * 0.1)}s` }} d={`M${x - 2.8} ${y}q2.8 3.2 5.6 0`} />)}
                    </g>
                  )}
                  {!lure && s >= 3 && <ShoulderScales color={scale} />}
                  {!lure && s >= 1 && <ScaleCreep s={s} color={scale} />}
                  {censored && <Bikini motion={motion} dur={motionDur} />}
                  {HIP_FLECKS.map(([x, y], k) => <path key={k} d={`M${num(x - 1.2)} ${num(y)}q1.2 1.4 2.4 0`} fill="none" stroke={k % 3 ? '#9AF0E8' : '#D8A8F0'} strokeWidth={0.5} opacity={0.5 * (1 - (198 - y) / 14)} />)}
                  <path d={SEAM} fill={colors.body} />
                  <path d={SEAM} fill={def.url('ningyo-iridescence')} opacity={colors.sheen} />
                  <SeamScales sheen={colors.sheen} body={colors.body} />
                  {!lure && !dead && <SeamBristle body={colors.body} edge={colors.edge} />}
                  <path d={SEAM_RIM} fill="none" stroke="#C8F4EE" strokeWidth={0.6} opacity={0.6} />
                  <WaterFilm s={s} dead={dead} />
                  {dead && <Pallor />}
                  {(reveal || hide) && <Metamorphosis hide={hide} />}
                  {event?.kind === 'hit' && <Wash />}
                </g>
                {PELVIC.map(({ d, rays, root }, k) => (
                  <g key={d}>
                    {!STILL && !dead && <animateTransform attributeName="transform" type="rotate" values={`0 ${pt(root)};${(k ? 1 : -1) * 7 * Math.max(amp, 0.5)} ${pt(root)};0 ${pt(root)}`} dur={`${2.2 + k * 0.5}s`} repeatCount="indefinite" />}
                    <path d={d} fill={colors.fin} opacity={0.6} />
                    <path d={rays} fill="none" stroke={shade(colors.fin, 0.5)} strokeWidth={0.5} strokeLinecap="round" />
                    <PelvicDetail d={d} rays={rays} edge={colors.edge} fin={colors.fin} />
                  </g>
                ))}
                {lure && <Croon flesh={flesh} />}
                {lure && <Swallow flesh={flesh} />}
                <Necklace broken={!lure && s >= 2} amp={amp} dur={dur} />
                {censored && (
                  <g className="ningyo-head" style={{ rotate: `${lure ? 0 : HEAD_TILT[s]}deg` }}>
                    <g transform={HEAD}><Hair frames={art.curtain} dur={dur} /></g>
                  </g>
                )}

                <g className="ningyo-head" style={{ rotate: `${lure ? 0 : HEAD_TILT[s]}deg` }}>
                  <g transform={HEAD}>
                    <Face shape={NINGYO_FACE} palette={face} expression={lure ? 'calm' : MOOD[s]} slit={!lure} id="ningyo-face" />
                    {lure && (
                      <g>
                        <g className="ningyo-sing-face"><Face shape={NINGYO_FACE} palette={face} expression="closed" id="ningyo-sing" /></g>
                        <g className="ningyo-wink-face"><Face shape={NINGYO_FACE} palette={face} expression="wink" id="ningyo-wink" /></g>
                      </g>
                    )}
                    {!lure && s < 4 && (
                      <g>
                        <g className="face-react face-hurt"><Face shape={NINGYO_FACE} palette={face} expression="pain" slit id="ningyo-hurt" /></g>
                        <g className="face-react face-shout"><Face shape={NINGYO_FACE} palette={face} expression="shout" slit id="ningyo-shout" /></g>
                      </g>
                    )}
                    <FaceWet lure={lure} s={s} scale={scale} />
                    {!lure && !dead && s >= 2 && <PearlTears s={s} />}
                    {!lure && <EarFin fin={colors.fin} />}
                    <path d={CAP} fill="#14161C" />
                    <path d={HAIR_STRANDS} fill="none" stroke="#8AA0B4" strokeWidth={0.7} opacity={0.55} />
                    <path d={HAIR_GLOSS} fill="none" stroke="#B4C6D4" strokeWidth={1.8} strokeLinecap="round" opacity={0.45} />
                    <path d={FRINGE} fill="#14161C" />
                    {!lure && s >= 3 && <path d={PLASTERED} fill="#14161C" />}
                    {!lure && <Horns />}
                    {(lure || s < 2) && <Kanzashi />}
                    {lure ? <Hair frames={COMBED} dur="6s" /> : <Hair frames={art.near} dur={dur} />}
                  </g>
                </g>
                {lure && (
                  <g transform={`translate(${comb.at[0]}) rotate(${comb.turn[0]})`}>
                    {!STILL && <animateTransform attributeName="transform" type="translate" values={comb.at.join(';')} dur="6s" repeatCount="indefinite" />}
                    {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values={comb.turn.join(';')} dur="6s" repeatCount="indefinite" />}
                    <CombHand skin={skin} tone={tone} />
                    <CombHandDetail tone={tone} />
                    <PrunedTips tone={tone} />
                  </g>
                )}
                {lure && <CombDrips />}
                {!lure && (
                  <g className="ningyo-arm">
                    <path d={STUCK} fill="none" stroke="#14161C" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
                  </g>
                )}
                {lure && <Song mouth={mouth} />}
                {!lure && !dead && <Shriek mouth={mouth} />}
                {!lure && !dead && <ColdBreath mouth={mouth} cycle={s === 3 ? CYCLE[s] * 0.45 : CYCLE[s]} />}
                {DRIPS.slice(lure ? 1 : 0, dead ? 0 : DRIPS.length).map(([x, y], k) => (
                  <circle key={k} className="ningyo-drip" cx={x} cy={y} r="1.6" fill="#D8ECF4" style={{ '--fall': `${num(WATERLINE - y)}px`, animationDelay: `${num(k * 0.47)}s` } as CSSProperties} />
                ))}
              </g>

              <Surf under={art.tail.map((f) => f.body + f.fin)} dur={tailDur} lure={lure} s={s} />
              <Shards s={s} color={scale} />
            </g>
          </g>

          {/* O grampo de coral que cai na laje a 50%. */}
          {!lure && s >= 2 && (
            <g className="ningyo-fall-piece" style={{ '--from': '-90px -170px', '--turn': '-160deg' } as CSSProperties}>
              <g transform="translate(-40 176) rotate(20 380 44)"><Kanzashi /></g>
            </g>
          )}
          {(reveal || hide) && (
            <g className="ningyo-splash">
              {Array.from({ length: 16 }, (_, k) => {
                const a = -165 + k * 10 + (noise(k + 30) - 0.5) * 8
                const [dx, dy] = polar(60 + noise(k + 40) * 80, a)
                return <circle key={k} cx="362" cy={WATERLINE} r={2 + noise(k + 50) * 2.4} fill="#D8ECF4" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
              })}
              <path className="ningyo-column" d="M300 272C310 230 330 190 360 150C392 190 412 230 424 272Z" fill="#C8E2EC" opacity={0.6} />
            </g>
          )}
          {!dead && <CloudShade storm={!lure} />}
          {shift && !reveal && !hide && (
            <g key={shift.n}>
              {shift.dir === 'worse' ? (
                <g className="ningyo-wave" fill="none" strokeLinecap="round">
                  <path d="M640 300C600 250 560 210 500 196C460 188 430 198 418 214C436 206 456 208 470 220" stroke="#D8ECF4" strokeWidth={6} opacity={0.8} />
                  <path d="M650 300C610 260 570 226 516 212" stroke="#8AB4C4" strokeWidth={10} opacity={0.5} />
                </g>
              ) : (
                <g className="ningyo-heal">
                  <ellipse cx="380" cy="270" rx="170" ry="60" fill={def.url('ningyo-swell')} />
                  <ellipse cx="362" cy="210" rx="60" ry="12" fill="none" stroke="#C8ECF4" strokeWidth={1.2} />
                  <ellipse cx="362" cy="210" rx="90" ry="18" fill="none" stroke="#C8ECF4" strokeWidth={0.8} />
                </g>
              )}
            </g>
          )}
        </svg>
      </DefsScope.Provider>
    </Censored.Provider>
  )
}
