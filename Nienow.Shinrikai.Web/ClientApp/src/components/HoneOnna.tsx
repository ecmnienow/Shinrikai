import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, blob, capsule, Censored, DefsScope, dist, noise, num, polar, pt, scoped, shade, STILL, taper, useDef, useScope, type Pt } from './art'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import { Face, FACES, type Expression, type FacePalette } from './Face'
import { Daybreak, Nezu } from './Nezu'
import { CAP, LURE } from './TamamoNoMae'
import { flow, framesOf, Hair, lock, wave } from './YukiOnna'

// Hone-onna (lenda em lore.ts): a Otsuyu do Botan-dōrō, de pé no jardim de Nezu, em corpo realista de quase sete cabeças,
// virada em três quartos para a esquerda (para o aluno). Tudo aqui está no espaço do cenário (680×330); a cabeça usa o
// rosto das mulheres (Face) encolhido por HEAD, e o crânio é desenhado no espaço do rosto (FACE_SPACE) para casar com os
// olhos, o nariz e a boca dele.

// Pele: na isca, a moça de rosto empoado de oshiroi; fora dela, a de morta, que amarela e acinzenta a cada faixa.
const LURE_SKIN = '#FBEFE8'
const SKIN = ['#E2E5DC', '#DADBCE', '#D0CEBE', '#C6C0AC', '#BCB49E']
// Osso: marfim que encarde a cada faixa, a sombra das cavidades e o fundo escuro das órbitas e das fendas.
const BONE = ['#EEE7D3', '#E7DEC6', '#DFD3B8', '#D5C7A8', '#CCBC9A']
const BONE_SHADE = '#A8987A'
const BONE_DARK = '#3E3428'
const MARROW = '#8A6A4A'
// Carne viva nas bordas rasgadas (sem censura): o vermelho escuro, o rosado da camada de baixo, a gordura e o sangue velho.
const RAW = ['#5E1418', '#A8434A', '#E8C890', '#2E080C']
// Na versão censurada a pele se parte como papel velho: a borda cinza e a curva clara que levanta.
const PAPER = ['#6E6A62', '#F4F0E6']
// Furisode de aki-kusa (as flores do outono) tingido sobre mizu-asagi, que escurece em índigo para a barra; desbota por faixa.
const KIMONO = ['#D2E6E3', '#C8DCD8', '#BCCCC6', '#ACB8B0', '#9CA49C']
const KIMONO_HEM = ['#3E5E7A', '#3C5870', '#3E5266', '#404C5A', '#42464E']
const KIMONO_EDGE = '#2A3A48'
// Nagajuban de crepe escarlate (hi-chirimen), que aparece na gola, nos punhos, no forro da manga e na barra.
const JUBAN = ['#C8283A', '#B42838', '#9E2A36', '#882C34', '#722C32']
const JUBAN_DARK = '#5E0E1A'
// Obi de brocado dourado, o obiage de shibori vermelho e o obijime trançado.
const OBI_SILK = ['#D4A84A', '#C49C48', '#B08E48', '#9A8048', '#86744A']
const OBI_RED = '#9E1E2C'
const HAIR_INK = '#121318'
const HAIR_SHEEN = '#6E7890'
// Terra da cova grudada no kimono e nos ossos (ela sai do túmulo toda noite).
const SOIL = '#5A4632'

// Movimento parado (balanço do corpo, cabelo e mangas) por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.8, 0.6, 0.35, 0]
const CYCLE = [3.4, 3.8, 4.4, 5.2, 5.2]
// A cabeça pende para o ombro de cá a cada faixa.
const HEAD_TILT = [0, -2, -5, -10, 0]
const MOOD: Expression[] = ['smirk', 'fierce', 'fierce', 'weary', 'closed']
// Fogo da lanterna fora da isca: o fogo-fátuo azul-esverdeado (onibi), mais fraco e mais frio a cada faixa.
const ONIBI = ['#86E6F2', '#74D2E4', '#64B8D0', '#5698B0', '#4A7A8A']
const GLOW = [0.85, 0.7, 0.55, 0.35, 0]
// A isca e a lanterna acesa de verdade, com a chama de vela.
const CANDLE = ['#FFF4C8', '#FFC860', '#F08A2A']

// Rosto: a hime, de olhos de pálpebra dupla e boca miúda; viva na isca (beni vermelho nos lábios e no canto dos olhos),
// morta fora dela (íris turvas, lábios roxos).
const HONE_FACE = FACES[7]
const LURE_FACE: FacePalette = { skin: LURE_SKIN, lid: '#D88A90', iris: ['#9A7460', '#2E1C16'], lips: '#C21E34', blush: '#F4A6B2', brow: '#2A1E1A' }
const DEAD_FACE: FacePalette = { skin: SKIN[0], lid: '#7A8C98', iris: ['#D4DCD8', '#7C8C90'], lips: '#5E4C62', blush: '#B4BEC8', brow: '#1E1E24' }

// Cabeça da Tamamo-no-Mae (o espaço de CAP e do rosto) encolhida para o corpo realista, com o queixo em 374, 82.
const HEAD = 'translate(374 82) scale(.62) translate(-350 -104)'
// O FACE_FIT do Face: o espaço de 200×240 do rosto dentro do espaço da cabeça. O crânio se desenha nele.
const FACE_SPACE = 'translate(325.34 46.51) scale(.29)'
// Pivô da inclinação da cabeça: o alto do pescoço.
const NECK_TOP: Pt = [380, 86]

const mixPt = (a: Pt, b: Pt, u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]
const ease = (u: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2
const closedPath = (p: Pt[]) => `M${p.map(pt).join('L')}Z`
const openPath = (p: Pt[]) => `M${p.map(pt).join('L')}`

/**
 * Borda rasgada pelos vértices: cada lado ganha dentes miúdos e desencontrados, como pele que se rompeu. Devolve os pontos
 * (para o contorno, a borda viva e os fios que atravessam o buraco).
 */
const torn = (corners: Pt[], seed: number, tooth: number) => corners.flatMap((a, i) => {
  const b = corners[(i + 1) % corners.length]
  const len = dist(a, b)
  const n = Math.max(2, Math.round(len / (tooth * 2.2)))
  const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
  return Array.from({ length: n }, (_, k): Pt => {
    const f = k / n
    const d = (noise(seed + i * 31 + k) - 0.5) * 2 * tooth * (k % 2 ? 1 : 0.45)
    return [a[0] + (b[0] - a[0]) * f + nx * d, a[1] + (b[1] - a[1]) * f + ny * d]
  })
})
// Fios de tendão e pele que ainda atravessam o buraco: ligam pontos quase opostos da borda, cedendo no meio.
const strands = (edge: Pt[], count: number, seed: number) => Array.from({ length: count }, (_, k) => {
  const i = Math.floor(noise(seed + k) * edge.length)
  const j = (i + Math.floor(edge.length * (0.4 + noise(seed + k + 9) * 0.2))) % edge.length
  const [a, b] = [edge[i], edge[j]]
  const sag = add(mixPt(a, b, 0.5), [0, dist(a, b) * (0.12 + noise(seed + k + 17) * 0.1)])
  return `M${pt(a)}Q${pt(sag)} ${pt(b)}`
}).join('')

// Rasgos do rosto por faixa, no espaço do rosto (FACE_SPACE): a bochecha de cá com os dentes do fundo (≤87,5%), o olho e a
// têmpora (≤75%), a testa e o nariz, sobrando o olho de lá (≤50%), e só um farrapo da bochecha de lá (≤25%).
const FACE_TEAR_CORNERS: Pt[][] = [
  [[118, 150], [148, 141], [156, 148], [149, 170], [137, 184], [116, 188], [106, 176]],
  [[96, 108], [124, 96], [156, 100], [168, 124], [158, 149], [144, 178], [124, 188], [100, 188], [94, 170], [100, 146]],
  [[72, 64], [104, 44], [146, 47], [168, 70], [174, 112], [155, 147], [142, 180], [110, 192], [90, 194], [82, 176], [88, 154], [86, 112], [72, 102], [67, 84]],
  [[72, 64], [102, 44], [146, 47], [169, 72], [174, 118], [157, 148], [142, 180], [110, 192], [86, 195], [78, 184], [77, 164], [68, 150], [66, 100]],
]
const FACE_TEARS = FACE_TEAR_CORNERS.map((c, k) => torn(c, 900 + k * 50, 4.5))

// Rasgos do peito descoberto (o lado de cá, sem censura), no espaço do cenário: as costelas sob o seio (≤87,5%), o seio
// inteiro (≤75%), o esterno e o colo (≤50%) e o pescoço até a nuca (≤25%).
const CHEST_TEAR_CORNERS: Pt[][] = [
  [[384, 121], [396, 118], [401, 124], [399, 130], [388, 131], [382, 127]],
  [[378, 104], [392, 100], [402, 104], [403, 118], [400, 130], [380, 131], [376, 120]],
  [[372, 95], [386, 93], [402, 100], [404, 120], [400, 131], [372, 131], [369, 112]],
  [[370, 83], [388, 83], [392, 92], [404, 100], [405, 122], [400, 131], [368, 131], [365, 104]],
]
const CHEST_TEARS = CHEST_TEAR_CORNERS.map((c, k) => torn(c, 1300 + k * 50, 1.1))

// Ombros, pescoço e tronco nu em três quartos: o ombro de lá (à esquerda) recua, o de cá fica inteiro à vista.
const FRONT_SHOULDER: Pt = [360, 102]
const BACK_SHOULDER: Pt = [399, 103]
// Centro da curva de cada ombro do kimono: a manga nasce dela em arco, cobrindo o ombro do corpo, para o contorno do
// ombro seguir direto pela borda de fora da manga, sem degrau.
const FRONT_DOME: Pt = [358.6, 106.2]
const BACK_DOME: Pt = [398, 106]
const TORSO = 'M372 89C369 94 362 97 357 99C353 101 351.4 106 351.6 111C352 118 353.6 124 356.6 131H399C399.6 124 400.8 117 401.4 110C401.8 105 401.4 101.4 399.4 99.6C394.6 97.2 390.4 95 387.6 89Z'
// Pescoço fino e comprido, de moça de ukiyo-e: estreito sob o queixo (pouco mais da metade da largura do rosto) e abrindo
// só na base, para o trapézio e a fúrcula.
const NECK = 'M374.4 78C375 83 374.6 87.4 371.4 91.6C375.6 94 383 94.4 388.4 91.2C385.6 88 384.4 83 384.8 76Z'
// Esternocleidomastóideo (de trás da orelha até a fúrcula), a sombra do queixo, a cova da garganta e a fúrcula.
const NECK_MUSCLES = 'M383.8 79C382.2 83 380 87.6 377.6 92.6M375.6 80.4C376 84 376.2 88 376.8 92.4'
const NOTCH = 'M375.4 93C376.4 95.4 378.4 95.6 379.6 93.2C378.4 94.2 376.6 94.2 375.4 93Z'
// Clavículas (o osso sob a pele, a luz em cima e a cova embaixo) e o trapézio caindo do pescoço para os ombros.
const CLAVICLES = 'M358 99.4C364 100.6 370 99 375.6 95.6M380 95.4C386 98.6 393 100.2 399.4 99.4'
const CLAVICLE_LIGHT = 'M358.4 98.6C364 99.6 370 98 375 95M380.6 94.8C386.4 97.8 393 99.2 399 98.6'
const CLAVICLE_HOLLOW = 'M360 102.2C365.6 103.2 371 101.8 375.4 98.8M381 98.6C386.6 101.4 392.6 102.8 397.8 102.4'
const TRAPEZIUS = 'M371 90.6C366 94 361.6 96.6 357.6 98.4M388.2 90.6C392 94.4 396 97.2 400 99'
// Colo e esterno: o peitoral subindo para o seio, a linha do esterno até a boca do estômago e as costelas de baixo.
const PECTORAL = 'M381.4 102.6C385 103.6 389 104.4 393.2 106.4'
const STERNUM_LINE = 'M376.6 98C376.4 106 376 114 375.4 122'
const LOW_RIBS = 'M389.6 124.6C392.4 125.4 395 125.6 397.6 125M390.6 127.8C393 128.4 395.4 128.6 397.8 128.2'
// Seio de cá, o único que o kimono deixa à mostra quando escorrega do ombro: em gota, o alto saindo do peito abaixo da
// clavícula e a metade de baixo cheia, apoiada nas costelas. side é o lado de fora (+1, à direita).
const BREAST_C: Pt = [389.4, 115.6]
const BREAST_K = 0.56
const breastAt = (u: number, v: number) => `${num(BREAST_C[0] + u * BREAST_K)} ${num(BREAST_C[1] + v * BREAST_K)}`
const breastPt = (u: number, v: number): Pt => [BREAST_C[0] + u * BREAST_K, BREAST_C[1] + v * BREAST_K]
const BREAST = `M${breastAt(-9, -16)}C${breastAt(2, -19)} ${breastAt(11, -16)} ${breastAt(15, -9)}C${breastAt(19, -2)} ${breastAt(19, 9)} ${breastAt(13, 15)}C${breastAt(7, 20)} ${breastAt(-5, 20)} ${breastAt(-11, 15)}C${breastAt(-16, 10)} ${breastAt(-17, 1)} ${breastAt(-14, -6)}C${breastAt(-12, -11)} ${breastAt(-11, -14)} ${breastAt(-9, -16)}Z`
const BREAST_CREASE = `M${breastAt(18.6, 3)}C${breastAt(18, 10)} ${breastAt(15, 13)} ${breastAt(13, 15)}C${breastAt(7, 20)} ${breastAt(-5, 20)} ${breastAt(-11, 15)}`
const BREAST_VALLEY = `M${breastAt(-15, -3)}C${breastAt(-16.6, 6)} ${breastAt(-14.4, 12.6)} ${breastAt(-9, 16.6)}`
const AREOLA = breastPt(2, 4)
// Glândulas de Montgomery em volta da aréola (graus) e as pregas finas que irradiam do mamilo.
const GLANDS = [16, 62, 110, 160, 204, 250, 296, 338]
const PLEATS = Array.from({ length: 12 }, (_, i) => i * 30 + 7)
// Pintas: uma no colo, acima do seio, e outra na base do pescoço (o detalhe que Shinzaburō conhece de perto).
const MOLES: Pt[] = [[384.2, 104.2], [383, 90.6]]

// Braços: na isca o de lá (à esquerda, o que vem para o aluno) faz os gestos e o de cá segura a vara da lanterna. Cada
// braço é a manga do furisode (o tubo sobre o braço e a cortina comprida que pende dele, com o forro vermelho), o
// antebraço nu que a manga larga deixa à mostra quando sobe, o punho vermelho do juban e a mão.
type ArmPose = { shoulder: Pt; dome: Pt; elbow: Pt; wrist: Pt; flex: number; roll?: number }
const sleeveMouth = (a: ArmPose) => mixPt(a.elbow, a.wrist, 0.42)
// Canto da manga na dobra do cotovelo: a borda de cada lado (side -90 ou 90) cruzada na bissetriz da dobra.
const bend = (at: Pt, a: number, b: number, r: number, side: number) => {
  const half = (((b - a + 540) % 360) - 180) / 2
  return add(at, polar(r / Math.max(0.55, Math.cos((half * Math.PI) / 180)), a + half + side))
}
function armShapes(a: ArmPose, slip = 0) {
  const { shoulder, dome, elbow, wrist } = a
  const m = sleeveMouth(a)
  const pit = add(shoulder, [0, 6])
  // A manga do ombro que o kimono deixa escorregar desce pelo braço (slip), descobrindo o ombro.
  const top = mixPt(dome, elbow, 0.38 * slip)
  const r = 7.2 - slip
  const [du, dv] = [angleOf(top, elbow), angleOf(elbow, m)]
  // A manga é um saco só, do ombro à boca (sodeguchi): as duas bordas, tangentes à curva do ombro, cada uma dobrando no
  // cotovelo. O arco do ombro fica sem contorno: o do corpo, por baixo, aparece na mesma curva.
  const side = (k: number) => {
    const s0 = add(top, polar(r, du + k))
    const e = bend(elbow, du, dv, 7.2, k)
    const m0 = add(m, polar(7.4, dv + k))
    return [s0, mixPt(s0, e, 0.8), e, mixPt(e, m0, 0.25), m0]
  }
  const [l, rt] = [side(-90), side(90)]
  const edge = `M${pt(l[0])}L${pt(l[1])}Q${pt(l[2])} ${pt(l[3])}L${pt(l[4])}L${pt(rt[4])}L${pt(rt[3])}Q${pt(rt[2])} ${pt(rt[1])}L${pt(rt[0])}`
  // O alto da manga só contorna o ombro na silhueta do corpo (de lado até a rampa do pescoço, num leque em volta de
  // outward); fora dele o arco se recolhe para o centro do ombro, senão vira uma bola por cima do punho e do peito quando
  // o braço dobra e a boca da manga sobe para perto do ombro.
  const outward = dome[0] < 380 ? 235 : 305
  const cap = Array.from({ length: 11 }, (_, i) => {
    const a = du + 90 + (i + 1) * 15
    const off = Math.abs(((a - outward + 540) % 360) - 180)
    const flat = 0.85 * Math.min(1, Math.max(0, (off - 65) / 30)) * Math.sin((Math.PI * (i + 1)) / 12)
    return `L${pt(add(top, polar(r * (1 - flat), a)))}`
  }).join('')
  const hang = `C${pt(add(m, [3, 30]))} ${pt(add(m, [3, 66]))} ${pt(add(m, [-3, 78]))}C${pt(add(m, [-8, 84]))} ${pt(add(elbow, [2, 88]))} ${pt(add(elbow, [-4, 86]))}C${pt(add(elbow, [-10, 84]))} ${pt(add(pit, [-4, 72]))} ${pt(add(pit, [-3, 60]))}`
  return {
    // O braço nu só tem largura quando a manga escorrega; parado, some dentro dela (os quadros do SMIL pedem o mesmo traço).
    skin: capsule(shoulder, elbow, 4.4 * Math.min(1, slip * 3), 3.6 * Math.min(1, slip * 3)),
    // O antebraço começa sob o punho do juban: mais para trás ele escaparia pela dobra da manga, agora que passa por cima dela.
    fore: taper(mixPt(elbow, wrist, 0.4), wrist, 3.2, 2.5),
    sleeve: `${edge}${cap}Z`,
    // O trecho da manga do cotovelo à boca, que vai por cima do antebraço e do punho; o resto da manga fica por baixo
    // deles, para o antebraço dobrado passar na frente do ombro.
    lower: `M${pt(l[2])}Q${pt(l[2])} ${pt(l[3])}L${pt(l[4])}L${pt(rt[4])}L${pt(rt[3])}Q${pt(rt[2])} ${pt(rt[2])}Z`,
    edge,
    mouth: `M${pt(l[4])}L${pt(rt[4])}`,
    // Vinco da manga sobre o braço, do ombro à dobra do cotovelo.
    crease: `M${pt(mixPt(top, elbow, 0.2))}Q${pt(add(mixPt(top, elbow, 0.6), polar(2, du + 90)))} ${pt(mixPt(elbow, m, 0.3))}`,
    cuff: capsule(m, mixPt(elbow, wrist, 0.54), 4.6, 4.1),
    // A parte comprida que pende da manga (furi), até perto do joelho.
    curtain: `M${pt(pit)}L${pt(elbow)}L${pt(m)}${hang}Z`,
    hem: `M${pt(m)}${hang}`,
    // Forro vermelho que aparece na boca da manga e na abertura de baixo dela (furi).
    lining: `M${pt(add(m, [-1, 2]))}C${pt(add(m, [2, 30]))} ${pt(add(m, [2, 64]))} ${pt(add(m, [-2.4, 76]))}`,
    // Dobras que a seda faz caindo do braço.
    folds: `M${pt(add(elbow, [-2, 10]))}C${pt(add(elbow, [-3, 34]))} ${pt(add(elbow, [-2, 58]))} ${pt(add(elbow, [-1, 80]))}M${pt(add(mixPt(elbow, m, 0.5), [0, 8]))}C${pt(add(mixPt(elbow, m, 0.5), [1, 30]))} ${pt(add(mixPt(elbow, m, 0.5), [0, 56]))} ${pt(add(mixPt(elbow, m, 0.5), [-1, 78]))}`,
    hand: { at: pt(wrist), turn: num(((angleOf(elbow, wrist) + a.flex + 540) % 360) - 180), roll: num(a.roll ?? 1) },
    elbow,
  }
}
type ArmArt = ReturnType<typeof armShapes>

// Gestos da isca no ciclo de 18 s (o do rosto): mãos juntas na frente do quadril; a mão cruza o peito até a gola do
// ombro de cá e a puxa para baixo pelo braço (o kimono escorrega); leva a manga à boca, envergonhada, e morde o lábio;
// estende a mão ao aluno e chama duas vezes com o pulso (temaneki); volta à gola e a sobe de novo. [tempo, cotovelo,
// pulso, dobra do pulso]
type Key = [number, Pt, Pt, number]
const REST: [Pt, Pt] = [[352.4, 145.3], [388.5, 157]]
const COLLAR: [Pt, Pt] = [[382, 140], [394, 104]]
const PULL: [Pt, Pt] = [[374, 143], [404, 121]]
const LIPS: [Pt, Pt] = [[340, 120], [366, 88]]
const BECKON: [Pt, Pt] = [[334, 128], [316, 104]]
const LURE_KEYS: Key[] = [
  [0, ...REST, 0], [3, ...REST, 0],
  [4.2, ...COLLAR, 30], [5.2, ...PULL, 10], [6.8, ...PULL, 10],
  [7.8, ...LIPS, -40], [9.8, ...LIPS, -40],
  [11, ...BECKON, 0], [11.75, ...BECKON, 44], [12.5, ...BECKON, 0], [13.25, ...BECKON, 44], [14, ...BECKON, 0],
  [15.2, [378, 141], [402, 118], 10], [16.4, ...COLLAR, 30],
  [17.2, ...REST, 0], [18, ...REST, 0],
]
const LURE_FRAMES = 72
// A mão é desenhada pelo dorso (com as unhas) e o polegar do lado de +y, que é a mão esquerda: a de cá. A de lá é a
// direita, então fica virada (roll -1) o ciclo todo, com o polegar por cima na frente do quadril e na gola.
const keyAt = (keys: Key[], t: number): ArmPose => {
  const i = Math.max(0, keys.findIndex(([k]) => k > t) - 1)
  const [t0, e0, w0, f0] = keys[i]
  const [t1, e1, w1, f1] = keys[Math.min(keys.length - 1, i + 1)]
  const u = t1 > t0 ? ease((t - t0) / (t1 - t0)) : 0
  return { shoulder: FRONT_SHOULDER, dome: FRONT_DOME, elbow: mixPt(e0, e1, u), wrist: mixPt(w0, w1, u), flex: f0 + (f1 - f0) * u, roll: -1 }
}
const LURE_POSES = Array.from({ length: LURE_FRAMES + 1 }, (_, i) => keyAt(LURE_KEYS, (18 * i) / LURE_FRAMES))
// Quanto a gola escorregou do ombro de cá: nada até a mão chegar à gola, tudo depois de puxá-la, e de volta no fim.
const slipAt = (t: number) => ease((t - 4.2) / 1) - ease((t - 15.2) / 1.2)
const LURE_SLIP = Array.from({ length: LURE_FRAMES + 1 }, (_, i) => slipAt((18 * i) / LURE_FRAMES))
// Fora da isca: o braço de lá estendido para o aluno, de mão em garra, e o de cá com a lanterna; derrotada, caídos.
const REACH: ArmPose = { shoulder: FRONT_SHOULDER, dome: FRONT_DOME, elbow: [331, 124], wrist: [298, 117], flex: 8 }
const HOLD: ArmPose = { shoulder: BACK_SHOULDER, dome: BACK_DOME, elbow: [401, 146], wrist: [427, 142], flex: -64 }
const LURE_HOLD: ArmPose = { ...HOLD, elbow: [402, 146.4], wrist: [428, 143] }

/**
 * Dedos (indicador ao mínimo) e polegar, no espaço da mão: o pulso em 0, 0 e os dedos para +x, o polegar para +y. spread
 * abre o leque, curl dobra cada falange sobre a anterior. A mão de carne e a de osso saem do mesmo esqueleto, para a
 * carne cair sem a mão mudar de pose.
 */
type Grip = { spread: number; curl: number }
const FINGER_BASES: Pt[] = [[9.4, -2.8], [10, -0.8], [9.8, 1.2], [9, 3]]
const FINGER_LENGTHS = [9.6, 10.6, 10, 7.8]
const fingerJoints = ({ spread, curl }: Grip) => FINGER_BASES.map((base, i) => {
  const lens = [0.45, 0.32, 0.23].map((k) => k * FINGER_LENGTHS[i])
  let dir = (i - 1.5) * 7 * spread
  return lens.reduce<Pt[]>((joints, len, k) => {
    dir += curl * (k === 0 ? 0.6 : 1)
    return [...joints, add(joints[k], polar(len, dir))]
  }, [base])
})
const thumbJoints = ({ spread, curl }: Grip): Pt[] => {
  const base: Pt = [2.8, 3.2]
  const a = 48 + 14 * spread
  const mid = add(base, polar(4.4, a))
  const tip = add(mid, polar(3.8, a - 24 - curl * 0.4))
  return [base, mid, tip]
}
const fingerSkin = (j: Pt[], r: number) => j.slice(1).map((p, k) => capsule(j[k], p, r * (1 - k * 0.1), r * (0.92 - k * 0.1))).join('')
// Mão de carne: a palma em trapézio, os dedos em cápsulas que afinam, o polegar e o vinco entre ele e a palma.
function handShapes(g: Grip) {
  const fingers = fingerJoints(g)
  const thumb = thumbJoints(g)
  return {
    palm: 'M0 -3.4C3 -3.9 6.6 -4 9.6 -3.6C10.6 -3.4 10.8 3.6 9.8 4.2C7 4.8 3.6 4.6 0 3.6Z',
    fingers: fingers.map((j, i) => fingerSkin(j, [1.05, 1.15, 1.1, 0.9][i])).join(''),
    thumb: fingerSkin(thumb, 1.3),
    // Pontas para as unhas (x, y, rumo da última falange).
    tips: [...fingers, thumb].map((j) => ({ at: j[j.length - 1], turn: angleOf(j[j.length - 2], j[j.length - 1]) })),
    knuckles: fingers.map((j) => j[1]),
    joints: fingers.flatMap((j) => j.slice(1, 3)),
  }
}
// Mão de osso: os ossos do carpo, os metacarpos que saem deles em leque, as três falanges de cada dedo com as cabeças
// das juntas e o polegar de duas.
function boneHand(g: Grip) {
  const fingers = fingerJoints(g)
  const thumb = thumbJoints(g)
  const carpals: [Pt, number][] = [[[1.4, -1.6], 1.3], [[2.4, 0.2], 1.4], [[1.6, 1.9], 1.2], [[3.6, -1.2], 1.1], [[3.8, 1.4], 1.15], [[0.4, 0], 1.1], [[3, 3.2], 1]]
  const metacarpals = fingers.map((j, i) => {
    const from: Pt = [3.8, -1.6 + i * 1.1]
    return { d: capsule(from, j[0], 0.62, 0.5), head: j[0] }
  })
  const phalanges = fingers.flatMap((j) => j.slice(1).map((p, k) => capsule(j[k], p, 0.52 - k * 0.08, 0.44 - k * 0.08)))
  const thumbBones = [capsule([2.2, 2.4], thumb[0], 0.7, 0.6), capsule(thumb[0], thumb[1], 0.6, 0.5), capsule(thumb[1], thumb[2], 0.5, 0.36)]
  return { carpals, metacarpals, phalanges, thumbBones, heads: [...fingers.flatMap((j) => j.slice(0, 3)), thumb[0], thumb[1]] }
}
const LURE_GRIP: Grip = { spread: 0.35, curl: 10 }
const REACH_GRIP: Grip = { spread: 1.5, curl: 24 }
const POLE_GRIP: Grip = { spread: 0.1, curl: 64 }
const DEAD_GRIP: Grip = { spread: 0.8, curl: 6 }

// Taka-shimada, o penteado da moça solteira de família de samurai, no espaço da cabeça (o de CAP): o topete da frente
// (maegami), as asas dos lados (bin), o coque em laço no alto (mage) amarrado na base com o tegara de crepe vermelho de
// pontinhos brancos (kanoko) e o volume da nuca (tabo). Na isca está inteiro e lustroso de óleo de camélia; desfaz-se a
// cada faixa.
const MAEGAMI = 'M336 74C332 64 336 54 345 49C351 46 358 46 363 49C357 51 350 55 345.6 61C342 65 339 70 336 74Z'
const MAEGAMI_SHEEN = 'M338.6 66C340 58 345 52 352 49.4M341.6 68C343.6 61 348 56 354 52.6'
const BIN_NEAR = 'M366 70C374 66 384 70 388 80C391 88 389 97 383 100C378 102 373 99 371 94C369 88 368 80 366 70Z'
const BIN_NEAR_SHEEN = 'M370 74C377 72 383 76 385.4 83M372 80C377 79 381.4 82 383 88'
const BIN_FAR = 'M339 70C334 74 332 82 334 90C335 94 337 95 339 93C338 86 338 78 339 70Z'
const TABO = 'M374 98C382 98 390 103 391 110C392 116 387 119 381 118C377 116 375 110 374 98Z'
const TABO_SHEEN = 'M378 102C383 103 387 106 388.4 111'
const MAGE = 'M350 46C352 38 362 33 374 33C386 33 396 38 397 45C398 51 391 55 382 55C374 55 366 52 360 51C356 50 352 49 350 46Z'
const MAGE_FOLD = 'M356 46C364 42 378 41 390 44M358 49.4C368 47.4 380 47.4 392 50'
const MAGE_HOLE = 'M372 44C376 42 382 42 386 44C384 47 378 48 372 47Z'
const TEGARA = 'M370.6 36.4C373 35.8 375.6 35.8 377.4 36.6L378 54.4C375.6 55 373 55 371 54.4Z'
const KANOKO: Pt[] = Array.from({ length: 10 }, (_, i): Pt => [372.4 + (i % 2) * 3 + (Math.floor(i / 2) % 2) * 0.8, 38.6 + Math.floor(i / 2) * 3.4])
// Pente de casco de tartaruga na frente do coque, com os dentes e as manchas do casco; o grampo comprido (kōgai)
// atravessado no coque; o kanzashi de peônia de seda com as tiras de prata (bira) que balançam.
const KUSHI = 'M344 52C346 45 352 41 359 41C362 41 364 42 364.6 44L362 50C356 49.6 350 50.4 344 52Z'
const KUSHI_TEETH = 'M347 50.6l-.6 2.6M350 50l-.4 2.6M353 49.6l-.2 2.6M356 49.4v2.6M359 49.4l.2 2.6'
const KUSHI_SPOTS: [number, number, number][] = [[350, 46, 1.4], [355, 44, 1], [359.6, 44.6, 1.2], [347, 49, 0.8]]
const KOGAI: [Pt, Pt] = [[344, 40], [402, 47]]
const PEONY_PIN: Pt = [388, 58]
const BIRA = Array.from({ length: 7 }, (_, k) => ({ x: PEONY_PIN[0] - 3 + k, len: 10 + 4 * noise(k + 61) }))

// Cabelo solto fora da isca (o coque se desfaz): a cabeleira de trás que desce pelas costas até o quadril, a mecha que cai
// pela frente do ombro de cá e, de 50% para baixo, a franja que tomba sobre o rosto como a de uma yūrei. Espaço da cabeça.
const backLock = (i: number, amp: number) => lock([
  [378, 60],
  [398 + 3 * amp * wave(i, 1, 0.1), 112],
  [404 + 6 * amp * wave(i, 1, 0.35), 172 + 2 * amp * wave(i, 2, 0)],
  [416 + 10 * amp * wave(i, 1, 0.6), 232 + 3 * amp * wave(i, 1, 0.85)],
], 16, 26, 8, 71)
const frontLock = (i: number, amp: number) => lock([
  [372, 74],
  [380 + amp * wave(i, 1, 0.2), 104],
  [378 + 3 * amp * wave(i, 1, 0.45), 142],
  [382 + 5 * amp * wave(i, 1, 0.7), 182],
], 3.4, 5.4, 4, 73)
const faceLock = (i: number, amp: number) => lock([
  [348, 54],
  [340 + amp * wave(i, 1, 0.3), 84],
  [342 + 2 * amp * wave(i, 1, 0.55), 116],
  [346 + 3 * amp * wave(i, 1, 0.8), 150],
], 4.2, 6.4, 5, 77)
const strayLock = (i: number, amp: number) => lock([
  [362, 60],
  [357 + amp * wave(i, 1, 0.15), 72],
  [369 + 2 * amp * wave(i, 1, 0.4), 84],
  [361 + 3 * amp * wave(i, 1, 0.65), 98],
], 0.7, 1.1, 3, 79)
// Falhas do couro cabeludo a 25%, por onde aparece o crânio (no espaço da cabeça).
const BALD = [blob([360, 56], 6, 4, 81, 0.4), blob([374, 62], 5, 3.4, 83, 0.4), blob([350, 64], 3.6, 3, 85, 0.5)].join('')
// Fio solto da têmpora (okure-ge) na isca, o sinal de beleza um pouco desfeita.
const OKURE = 'M368 72C370 78 369 84 371.6 90C373 94 372 98 373.6 101'

function Shimada({ s, lure, censored }: { s: number; lure: boolean; censored: boolean }) {
  const def = useDef()
  // A 75% o coque cai de lado; a 50% o pente e o kōgai já caíram; o kanzashi vai antes, a 87,5%.
  const bun = lure || s < 1
  return (
    <g>
      <path d={TABO} fill={HAIR_INK} />
      {bun && <path d={TABO_SHEEN} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />}
      <path d={BIN_FAR} fill={HAIR_INK} />
      <g mask={s >= 3 && !lure ? def.url('hone-bald') : undefined}>
        <path d={CAP} fill={HAIR_INK} />
        <path d="M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78" fill="none" stroke={HAIR_SHEEN} strokeWidth={0.7} opacity={0.5} />
      </g>
      <path d={BIN_NEAR} fill={HAIR_INK} />
      <path d={BIN_NEAR_SHEEN} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.9} strokeLinecap="round" opacity={lure ? 0.7 : 0.35} />
      {bun ? (
        <g>
          <path d={MAGE} fill={HAIR_INK} />
          <path d={MAGE_FOLD} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.9} strokeLinecap="round" opacity={0.6} />
          <path d={MAGE_HOLE} fill="#05060A" />
          <path d={TEGARA} fill={OBI_RED} stroke={JUBAN_DARK} strokeWidth={0.4} />
          {KANOKO.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.55" fill="#F6E8E0" opacity={0.85} />)}
        </g>
      ) : s < 2 && (
        // O coque desmanchado (a 75%): o laço caído de lado sobre a nuca, o tegara frouxo pendendo dele; depois ele se perde no
        // cabelo solto.
        <g transform="rotate(34 380 54) translate(4 6)">
          <path d={MAGE} fill={HAIR_INK} />
          <path d={MAGE_FOLD} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.7} strokeLinecap="round" opacity={0.3} />
          <path d="M369 38L366 56L370 58L373 40Z" fill={OBI_RED} opacity={0.85} />
        </g>
      )}
      <path d={MAEGAMI} fill={HAIR_INK} />
      <path d={MAEGAMI_SHEEN} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.8} strokeLinecap="round" opacity={lure ? 0.75 : 0.35} />
      {(lure || s < 2) && (
        <g className="hone-kushi">
          <path d={KUSHI} fill="#8A4A1E" stroke="#3A1C08" strokeWidth={0.5} />
          {KUSHI_SPOTS.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#3E1C08" opacity={0.7} />)}
          <path d={KUSHI_TEETH} stroke="#4A2410" strokeWidth={0.6} strokeLinecap="round" />
          <path d="M346 49.4C350 46 355 44 360 43.6" fill="none" stroke="#F0B070" strokeWidth={0.6} opacity={0.6} />
        </g>
      )}
      {(lure || s < 2) && (
        <g>
          <path d={`M${pt(KOGAI[0])}L${pt(KOGAI[1])}`} stroke="#6A3A18" strokeWidth={1.6} strokeLinecap="round" />
          <path d={`M${pt(KOGAI[0])}L${pt(KOGAI[1])}`} stroke="#E0A860" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} transform="translate(0 -.5)" />
          {KOGAI.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="1.8" ry="1.3" fill="#6A3A18" stroke="#3A1C08" strokeWidth={0.3} />)}
        </g>
      )}
      {bun && <Tama />}
      {lure && <Peony at={PEONY_PIN} r={4.2} tint={0} />}
      {lure && (
        <g className="hone-bira">
          {BIRA.map(({ x, len }) => (
            <g key={x}>
              <path d={`M${x} ${PEONY_PIN[1] + 2}V${num(PEONY_PIN[1] + 2 + len)}`} stroke="#C8CCD4" strokeWidth={0.5} />
              <path d={`M${num(x - 0.8)} ${num(PEONY_PIN[1] + 2 + len)}h1.6l-.8 1.6Z`} fill="#E8ECF2" />
            </g>
          ))}
        </g>
      )}
      {lure && <path d={OKURE} fill="none" stroke={HAIR_INK} strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />}
      {/* Terra da cova presa no cabelo desfeito. */}
      {!lure && s >= 1 && <path d={blob([384, 48], 5, 2.4, 87, 0.5)} fill={SOIL} opacity={censored ? 0.25 : 0.45} />}
    </g>
  )
}

/**
 * Peônia (botan) de seda: as pétalas em três voltas, de fora para dentro, franzidas na borda, com o miolo de estames
 * dourados. Enfeita o kanzashi e a lanterna. tint 0 é o carmim vivo, até 1 o murcho escurecido.
 */
const PEONY_COLORS = [['#F7B8C4', '#E07A90', '#B83A58', '#7A1A34'], ['#C8A0A8', '#9A7078', '#6E4450', '#3E2028']]
const peonyRing = (r: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const a = (360 / n) * k + noise(seed + k) * 20
  const [p0, p1] = [polar(r * 0.3, a - 18), polar(r * 0.3, a + 18)]
  const tip = polar(r * (0.9 + noise(seed + k + 5) * 0.2), a)
  const [c0, c1] = [polar(r * 1.05, a - 34), polar(r * 1.05, a + 34)]
  return `M${pt(p0)}C${pt(c0)} ${pt(add(tip, polar(r * 0.3, a - 90)))} ${pt(tip)}C${pt(add(tip, polar(r * 0.3, a + 90)))} ${pt(c1)} ${pt(p1)}Z`
}).join('')
const PEONY_RINGS = [peonyRing(1, 7, 101), peonyRing(0.74, 6, 111), peonyRing(0.48, 5, 121)]
const PEONY_FRILL = Array.from({ length: 14 }, (_, k) => {
  const a = k * 25.7
  return `M${pt(polar(0.72, a))}l${pt(polar(0.14, a + 70))}`
}).join('')
function Peony({ at: [x, y], r, tint }: { at: Pt; r: number; tint: number }) {
  const c = PEONY_COLORS[tint > 0.5 ? 1 : 0]
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <path d={PEONY_RINGS[0]} fill={c[0]} stroke={c[2]} strokeWidth={0.04} />
      <path d={PEONY_RINGS[1]} fill={c[1]} stroke={c[2]} strokeWidth={0.04} transform="rotate(20)" />
      <path d={PEONY_RINGS[2]} fill={c[2]} stroke={c[3]} strokeWidth={0.04} transform="rotate(-14)" />
      <path d={PEONY_FRILL} fill="none" stroke={c[3]} strokeWidth={0.04} opacity={0.6} />
      <circle r="0.2" fill="#F2C650" />
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={num(Math.cos((a * Math.PI) / 180) * 0.16)} cy={num(Math.sin((a * Math.PI) / 180) * 0.16)} r="0.05" fill="#8A5A10" />)}
      <ellipse cx="-0.3" cy="-0.36" rx="0.3" ry="0.12" fill="#FFFFFF" opacity={0.35} />
    </g>
  )
}

// Crânio de mulher em três quartos, montado com medidas de crânio de verdade: cada ponto é anatômico, em centímetros (x
// para o lado de cá, y para baixo, z para a frente, a origem entre os centros das órbitas), e at() o projeta no espaço do
// rosto (FACE_SPACE) com o giro de 25° do Face, para as órbitas caírem nos olhos dele (118 e 67, na altura 128), a abertura
// do nariz sob o nariz e os incisivos na boca (y 178). A mandíbula fica entreaberta, girada no eixo dos côndilos.
type P3 = [number, number, number]
const YAW = (25 * Math.PI) / 180
const at = ([x, y, z]: P3): Pt => [92.5 + 8.5 * (x * Math.cos(YAW) - z * Math.sin(YAW)), 127 + 8.5 * y]
const JAW = 0.03
const jaw = ([x, y, z]: P3): Pt => at([x, 2.3 + (y - 2.3) * Math.cos(JAW) + (z + 7.3) * Math.sin(JAW), -7.3 + (z + 7.3) * Math.cos(JAW) - (y - 2.3) * Math.sin(JAW)])
// Quanto uma face de normal (nx, nz) vira para quem olha: 1 de frente, 0 de lado, negativo de costas.
const facing = (nx: number, nz: number) => nx * Math.sin(YAW) + nz * Math.cos(YAW)
// Curva suave (Catmull-Rom) pelos pontos; um ponto repetido vira quina.
const curve = (p: Pt[], closed = true) => {
  const q = (i: number) => p[closed ? (i + p.length) % p.length : Math.min(p.length - 1, Math.max(0, i))]
  return `M${pt(p[0])}${Array.from({ length: closed ? p.length : p.length - 1 }, (_, i) => {
    const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]
    return `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6])} ${pt(c)}`
  }).join('')}${closed ? 'Z' : ''}`
}
const path3 = (p: P3[], closed = true) => curve(p.map(at), closed)
const jawPath = (p: P3[], closed = true) => curve(p.map(jaw), closed)
const far = (p: P3[]) => p.map(([x, y, z]): P3 => [-x, y, z])

// Sutura serrilhada ao longo de uma linha: os dentes que se encaixam alternam de lado, com amplitude sorteada.
const serrate = (line: Pt[], amp: number, step: number, seed: number) => `M${pt(line[0])}${line.slice(1).map((b, i) => {
  const a = line[i]
  const n = Math.max(2, Math.round(dist(a, b) / step))
  const side = angleOf(a, b) + 90
  return `${Array.from({ length: n }, (_, k) => `L${pt(add(mixPt(a, b, (k + 0.5) / n), polar(amp * (0.5 + noise(seed + i * 17 + k)) * (k % 2 ? 1 : -1), side)))}`).join('')}L${pt(b)}`
}).join('')}`
// Caminho que serpenteia a partir de start, cada passo virando um pouco do rumo anterior (trincas finas, marcas de raiz).
const wander = (start: Pt, dir: number, steps: number, len: number, bend: number, seed: number) => {
  let [p, a] = [start, dir]
  return `M${pt(start)}${Array.from({ length: steps }, (_, k) => {
    a += (noise(seed + k) - 0.5) * bend
    p = add(p, polar(len * (0.6 + noise(seed + k + 50) * 0.8), a))
    return `L${pt(p)}`
  }).join('')}`
}

// O contorno: a calota do lado de cá até o mastoide, a mandíbula (o ramo, o ângulo, o queixo e o corpo do lado de lá) e a
// face do lado de lá (a maçã do rosto, a borda da órbita, a têmpora e a testa) de volta ao alto.
const CRANIUM_EDGE: P3[] = [[0, -11, -6], [2.2, -10.7, -8.2], [4.2, -9.8, -9.2], [5.9, -8.2, -9.4], [6.8, -6.2, -9.2], [6.9, -4, -10], [6.3, -1.5, -11.5], [5.3, 0.6, -12.8], [5, 1.9, -12.2], [5.4, 3, -10.4], [5.2, 4.3, -9.2], [5, 4.75, -8.5], [5.25, 3.9, -7.95]]
const JAW_EDGE: P3[] = [[5, 3.3, -7.1], [4.9, 4.6, -6.8], [4.75, 5.9, -6.3], [4.6, 6.7, -5.8], [4.35, 7.2, -4.9], [3.9, 7.6, -3.3], [3.1, 8, -1.5], [2.1, 8.4, 0.2], [1, 8.7, 1.25], [0, 8.8, 1.55], [-1, 8.7, 1.25], [-2, 8.4, 0.3], [-2.9, 7.95, -0.9], [-3.4, 7.15, -1.4], [-3.5, 6.3, -1], [-3.3, 5.8, -0.5]]
const FACE_EDGE: P3[] = [[-3.1, 5, -0.9], [-3.9, 3.7, -1.3], [-4.9, 3, -2.2], [-6.2, 1.9, -3.4], [-5.55, 0.8, -2.2], [-5.45, -0.6, -1.9], [-5.35, -2.5, -2.7], [-5.6, -3.9, -2.9], [-5.9, -5.6, -3.4], [-5.4, -7.8, -3.8], [-4.2, -9.5, -4.3], [-2.4, -10.6, -5]]
const SKULL = curve([...CRANIUM_EDGE.map(at), ...JAW_EDGE.map(jaw), ...FACE_EDGE.map(at)])

// A calota: as linhas temporais (a de cima e a de baixo, que prende o músculo), a borda de trás e o arco zigomático
// fecham o lado da cabeça, que vira as costas para a luz (ela vem da frente e da esquerda, como a sombra do Face); a
// fossa da têmpora, entre a linha de baixo e o arco, é mais funda.
const TEMPORAL_LINE: P3[] = [[4.6, -1.7, -1], [5, -3.2, -1.8], [5.5, -5.2, -3.2], [6, -6.8, -5.2], [6.4, -7.3, -7.4], [6.6, -6.8, -9.4], [6.5, -5.4, -11]]
const TEMPORAL_LINE_LOW: P3[] = [[4.75, -1.4, -1.2], [5.2, -2.9, -2.1], [5.7, -4.7, -3.6], [6.15, -6.1, -5.6], [6.5, -6.5, -7.6], [6.7, -5.9, -9.4], [6.6, -4.5, -10.8]]
const ARCH_TOP: P3[] = [[5.5, 1.35, -2.8], [5.95, 1.45, -4.6], [6.05, 1.55, -6.4], [6.15, 1.3, -7.5], [6.3, 0.6, -9.2]]
const ZYGOMA_BACK: P3[] = [[5.2, 0.4, -2.1], [5.15, -0.95, -1.7]]
const SIDE_PLANE = path3([...TEMPORAL_LINE, ...CRANIUM_EDGE.slice(5, 10), ...[...ARCH_TOP].reverse(), ...ZYGOMA_BACK])
const TEMPORAL_FOSSA = path3([...TEMPORAL_LINE_LOW, [6.5, -2.6, -10.2], ...[...ARCH_TOP].reverse(), ...ZYGOMA_BACK])
// Suturas: a coronal cruza a calota de uma têmpora à outra (no ptério, do lado de cá, encontra a escamosa e a asa do
// esfenoide) e a frontozigomática fica na borda de fora da órbita. A lambdoide, atrás, não aparece deste ângulo; do lado
// de lá a coronal corre rente ao contorno e só se vê do alto da calota em diante.
const CORONAL: P3[] = [[-5.7, -6.3, -3.2], [-4.6, -8.5, -3.5], [-2.6, -10, -3.6], [0, -10.6, -3.4], [2.6, -10.1, -3.6], [4.6, -8.6, -3.5], [5.6, -6.5, -3.2], [5.9, -4.5, -3], [5.8, -3.4, -3.1]]
const SQUAMOSAL: P3[] = [[5.8, -3.4, -3.1], [6.2, -4.2, -5], [6.6, -4.5, -7], [6.7, -3.8, -9], [6.4, -1.8, -10.6]]
const SPHENOID: P3[] = [[5.2, -2.3, -2.2], [5.8, -3.4, -3.1], [6, -2.4, -4.2], [6.05, -0.2, -4.4], [5.95, 1.4, -4.5]]
const SERRATED = [serrate(curvePoints(CORONAL.slice(2)), 0.7, 2.2, 3001), serrate([at([4.8, -0.9, -1.15]), at([5.15, -0.95, -1.7])], 0.5, 1, 3051)]
const SUTURE_LINES = [path3(CORONAL.slice(2), false), path3(SQUAMOSAL, false)].join('')
// Bossas que pegam a luz: a frontal de cada lado, a glabela e a parietal (no lado em sombra, só um lampejo).
const EMINENCES: [P3, number, number, number][] = [[[0.8, -6.5, 0.2], 22, 15, 0.12], [[2.6, -6.2, 0.2], 8, 6, 0.14], [[-2.6, -6.2, 0.2], 6, 6, 0.2], [[0, -2.6, 1.4], 5, 3, 0.26], [[6.3, -7.8, -7.6], 7, 5, 0.07]]

// Pontos ao longo da curva de uma lista 3D, para o serrilhado seguir a calota e não as cordas entre os pontos.
function curvePoints(p: P3[]) {
  return p.slice(1).flatMap((b, i) => [0, 0.25, 0.5, 0.75].map((u) => at([p[i][0] + (b[0] - p[i][0]) * u, p[i][1] + (b[1] - p[i][1]) * u, p[i][2] + (b[2] - p[i][2]) * u]))).concat([at(p[p.length - 1])])
}

function Cranium() {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {EMINENCES.map(([p, rx, ry, o]) => <ellipse key={rx * ry} cx={num(at(p)[0])} cy={num(at(p)[1])} rx={rx * 1.4} ry={ry * 1.4} fill={def.url('hone-bone-glow')} opacity={o * 2} />)}
      <path d={SIDE_PLANE} fill={def.url('hone-skull-side')} />
      <path d={TEMPORAL_FOSSA} fill="#000000" opacity={0.08} />
      <path d={path3(TEMPORAL_LINE, false)} stroke={BONE_SHADE} strokeWidth={1} opacity={0.55} />
      <path d={path3(TEMPORAL_LINE, false)} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.25} transform="translate(-.7 0)" />
      <path d={path3(TEMPORAL_LINE_LOW, false)} stroke={BONE_SHADE} strokeWidth={0.7} opacity={0.35} />
      {SERRATED.map((d) => (
        <g key={d}>
          <path d={d} stroke={BONE_DARK} strokeWidth={0.45} opacity={0.4} />
          <path d={d} stroke="#FFFFFF" strokeWidth={0.35} opacity={0.18} transform="translate(-.5 -.4)" />
        </g>
      ))}
      <path d={path3(SQUAMOSAL, false)} stroke={BONE_DARK} strokeWidth={0.6} opacity={0.4} />
      <path d={path3(SQUAMOSAL, false)} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.2} transform="translate(0 -.8)" />
      <path d={path3(SPHENOID, false)} stroke={BONE_DARK} strokeWidth={0.5} opacity={0.35} />
      <path d={path3(far([[4.6, -1.7, -1], [5, -3.2, -1.8], [5.5, -5.2, -3.2]]), false)} stroke={BONE_SHADE} strokeWidth={0.8} opacity={0.35} />
      <path d={path3(FACE_EDGE.slice(3, 10), false)} stroke="#FFFFFF" strokeWidth={1.4} opacity={0.22} transform="translate(1.4 0)" />
    </g>
  )
}

// As órbitas: a borda de cada uma (a de lá é a mesma, espelhada e mais encurtada pelo giro), o ápice onde passa o nervo
// e, de cada uma, a parede que vira para quem olha: na de cá a de dentro, com a fossa do saco lacrimal; na de lá a de fora.
const ORBIT: P3[] = [[0.96, 0, 0.35], [1.39, -1.4, 0.6], [2.47, -1.94, 0.45], [3.77, -1.67, -0.2], [4.63, -0.86, -0.9], [4.79, 0.32, -1.25], [4.42, 1.4, -1], [3.34, 1.89, -0.1], [2.04, 1.67, 0.3], [1.23, 0.97, 0.4]]
const APEX = at([1.6, -0.4, -4.2])
const ORBIT_NEAR = path3(ORBIT)
const ORBIT_FAR = path3(far(ORBIT))
// Faixa por dentro da borda (dos pontos rim da órbita), mais larga no meio, que avança até a fração k do caminho ao fundo.
const crescent = (rim: Pt[], deep: Pt, k: number) => curve([...rim, ...rim.map((p, i) => mixPt(p, deep, k * Math.sin((Math.PI * i) / (rim.length - 1)))).reverse()])
const NEAR_WALLS = crescent([6, 7, 8, 9, 0, 1].map((i) => at(ORBIT[i])), APEX, 0.5)
const NEAR_RIM_LIGHT = crescent([7, 8, 9, 0].map((i) => at(ORBIT[i])), APEX, 0.18)
const NEAR_ROOF = crescent([1, 2, 3, 4, 5].map((i) => at(ORBIT[i])), APEX, 0.4)
const FAR_WALL = crescent(far(ORBIT.slice(2, 9)).map(at), at([-3.3, 0.1, -3.7]), 0.62)
const FAR_ROOF = crescent(far(ORBIT.slice(9).concat(ORBIT.slice(0, 3))).map(at), at([-3.3, 0.1, -3.7]), 0.3)
const FAR_C = at([-2.85, 0, -0.2])
const BROW: P3[] = [[1.2, -1.95, 0.95], [2.4, -2.35, 0.8], [3.8, -2.05, 0], [4.6, -1.45, -0.85]]

function Orbits() {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={ORBIT_NEAR} fill={def.url('hone-orbit')} />
      <path d={NEAR_WALLS} fill={BONE_SHADE} opacity={0.45} />
      <path d={NEAR_RIM_LIGHT} fill="#FFFFFF" opacity={0.12} />
      <path d={NEAR_ROOF} fill="#000000" opacity={0.35} />
      <path d={path3([[1.3, 0.3, 0.25], [1.35, 0.9, 0.3], [1.5, 1.25, 0.3]], false)} stroke="#000000" strokeWidth={1.2} opacity={0.35} />
      <ellipse cx={num(at([2.3, -0.9, -3.6])[0])} cy={num(at([2.3, -0.9, -3.6])[1])} rx="2.6" ry="0.7" fill="#000000" opacity={0.5} transform={`rotate(-30 ${pt(at([2.3, -0.9, -3.6]))})`} />
      <circle cx={num(APEX[0])} cy={num(APEX[1])} r="1.1" fill="#000000" opacity={0.7} />
      <path d={ORBIT_NEAR} stroke={BONE_DARK} strokeWidth={1.2} />
      <path d={ORBIT_FAR} fill={def.url('hone-orbit')} />
      <path d={FAR_WALL} fill={BONE_SHADE} opacity={0.5} />
      <path d={FAR_ROOF} fill="#000000" opacity={0.3} />
      <path d={ORBIT_FAR} stroke={BONE_DARK} strokeWidth={1.1} />
      <path d={path3(BROW, false)} stroke="#FFFFFF" strokeWidth={1.8} opacity={0.35} />
      <path d={path3(far(BROW), false)} stroke="#FFFFFF" strokeWidth={1.6} opacity={0.4} />
      <path d={path3(BROW.map(([x, y, z]): P3 => [x, y + 0.42, z]), false)} stroke="#000000" strokeWidth={1.4} opacity={0.18} />
      <path d={path3([[1.85, -1.8, 0.8], [2, -1.6, 0.8], [2.2, -1.8, 0.75]], false)} stroke={BONE_DARK} strokeWidth={0.7} opacity={0.7} />
      <path d={path3(far([[1.85, -1.8, 0.8], [2, -1.6, 0.8], [2.2, -1.8, 0.75]]), false)} stroke={BONE_DARK} strokeWidth={0.6} opacity={0.5} />
      <path d={path3([[3.6, 1.85, -0.1], [2.2, 1.7, 0.35], [1.5, 1.1, 0.45]], false)} stroke="#FFFFFF" strokeWidth={1} opacity={0.3} />
    </g>
  )
}

// O nariz: os ossos nasais (a metade de lá na luz, a de cá na sombra, com a sutura do meio e a frontonasal), a abertura
// em pera com a espinha nasal embaixo, o septo e as conchas de lá, que se veem pela abertura.
const APERTURE: P3[] = [[0, 0.95, 2.05], [0, 0.95, 2.05], [0.5, 1.4, 1.8], [0.95, 2, 1.4], [1.15, 2.7, 1.2], [1, 3.25, 1.3], [0.45, 3.5, 1.6], [0, 3.45, 1.95], [-0.45, 3.5, 1.6], [-1, 3.25, 1.3], [-1.15, 2.7, 1.2], [-0.95, 2, 1.4], [-0.5, 1.4, 1.8]]
const NASAL_LIT: P3[] = [[0, -1.5, 1.15], [-0.45, -1.35, 1.12], [-0.62, 0.85, 1.7], [0, 0.95, 2.05]]
const NASAL_SHADE: P3[] = [[0, -1.5, 1.15], [0.45, -1.35, 1.12], [0.62, 0.85, 1.7], [0, 0.95, 2.05]]

function Nose({ bone }: { bone: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={path3([[1.15, -0.6, 0.5], [0.55, -1.2, 1.1], [0.65, 0.85, 1.7], [1.2, 1.6, 1.2], [1.3, 0.6, 0.45]])} fill="#000000" opacity={0.1} />
      <path d={path3(NASAL_LIT)} fill="#FFFFFF" opacity={0.2} />
      <path d={path3(NASAL_SHADE)} fill="#000000" opacity={0.1} />
      <path d={path3([[0, -1.5, 1.15], [0, 0.95, 2.05]], false)} stroke={BONE_DARK} strokeWidth={0.5} opacity={0.5} />
      <path d={path3([[0.62, 0.85, 1.7], [0.5, -0.4, 1.35], [0.45, -1.35, 1.12]], false)} stroke={BONE_DARK} strokeWidth={0.6} opacity={0.45} />
      <path d={path3([[-0.6, -1.45, 1.1], [0, -1.6, 1.15], [0.6, -1.45, 1.1]], false)} stroke={BONE_DARK} strokeWidth={0.6} opacity={0.5} />
      <ellipse cx={num(at([0, -1.55, 1.1])[0])} cy={num(at([0, -1.55, 1.1])[1])} rx="3" ry="1.6" fill="#000000" opacity={0.12} />
      <path d={path3(APERTURE)} fill="#140E09" stroke={BONE_DARK} strokeWidth={1} />
      <path d={path3([[-0.55, 2.95, 0.9], [-0.9, 2.6, 0.7], [-0.75, 3.15, 0.8]])} fill={BONE_SHADE} opacity={0.55} />
      <path d={path3([[-0.5, 1.9, 0.6], [-0.85, 1.75, 0.5], [-0.7, 2.2, 0.55]])} fill={BONE_SHADE} opacity={0.35} />
      <path d={path3([[0.05, 1.5, 1.05], [-0.05, 2.3, 1.15], [0.05, 3.3, 1.4]], false)} stroke={bone} strokeWidth={0.9} opacity={0.7} />
      <path d={path3([[0.05, 1.5, 1.05], [-0.05, 2.3, 1.15], [0.05, 3.3, 1.4]], false)} stroke="#000000" strokeWidth={0.5} opacity={0.35} transform="translate(.7 0)" />
      <path d={closedPath([at([-0.35, 3.42, 1.85]), at([0, 3.62, 2.5]), at([0.35, 3.42, 1.85])])} fill={bone} stroke={BONE_DARK} strokeWidth={0.4} />
      <path d={path3([[-0.5, 1.4, 1.8], [-0.95, 2, 1.4], [-1.15, 2.7, 1.2], [-1, 3.25, 1.3]], false)} stroke="#FFFFFF" strokeWidth={1.2} opacity={0.35} transform="translate(-.6 0)" />
      <path d={path3([[0.95, 2, 1.4], [1.15, 2.7, 1.2], [1, 3.25, 1.3]], false)} stroke={BONE_SHADE} strokeWidth={1.2} opacity={0.6} transform="translate(.6 0)" />
    </g>
  )
}

// A maçã do rosto e o arco zigomático, que corre para trás até a raiz em frente ao ouvido, por cima do côndilo e da chanfradura
// da mandíbula (por onde se vê o fundo escuro). A luz pega o alto da maçã e a borda de cima do arco; embaixo dele, e atrás
// do maxilar, a sombra funda onde o masseter se prendia.
const ZYGOMA: P3[] = [[3.2, 1.95, 0], [4.4, 1.45, -0.95], [4.88, 0.3, -1.3], [4.9, -0.95, -1.15], [5.2, -1, -1.7], [5.2, 0.4, -2.1], [5.5, 1.35, -2.8], [5.65, 2.55, -3.1], [4.9, 3.15, -1.9], [3.9, 3.45, -0.7], [3.3, 2.9, -0.15]]
const ARCH = curve([at([5.5, 1.35, -2.8]), at([5.95, 1.45, -4.6]), at([6.05, 1.55, -6.4]), at([6.15, 1.3, -7.5]), at([5.75, 2, -7.1]), at([5.3, 2.75, -6.3]), at([5.9, 2.45, -4.8]), at([5.65, 2.55, -3.1])])
const UNDER_CHEEK = curve([at([3.9, 3.45, -0.7]), at([4.9, 3.15, -1.9]), at([5.65, 2.55, -3.1]), jaw([4.75, 2.75, -4.6]), jaw([4.6, 4, -3.9]), jaw([4.5, 4.9, -3.4]), at([3.35, 4.8, -2.3]), at([3.1, 4.2, -1.2])])
const NOTCH_GAP = curve([jaw([4.75, 2.75, -4.6]), jaw([4.85, 3.35, -5.4]), jaw([4.95, 3.3, -6.3]), jaw([5, 2.85, -7]), at([5.3, 2.75, -6.3]), at([5.9, 2.45, -4.8])])

function Cheek({ bone }: { bone: string }) {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={UNDER_CHEEK} fill="#000000" opacity={0.2} />
      <path d={NOTCH_GAP} fill="#140E09" opacity={0.55} />
      <path d={ARCH} fill={bone} />
      <path d={ARCH} fill="#000000" opacity={0.06} />
      <path d={path3([[5.65, 2.55, -3.1], [5.95, 2.45, -4.8], [5.9, 2.4, -6], [5.3, 2.75, -6.3]], false)} stroke={BONE_DARK} strokeWidth={0.9} opacity={0.8} />
      <path d={path3([[5.55, 1.45, -2.9], [5.95, 1.55, -4.6], [6.05, 1.65, -6.4]], false)} stroke="#FFFFFF" strokeWidth={0.9} opacity={0.35} />
      <path d={path3([[5.7, 2.4, -3.3], [5.95, 2.35, -4.8], [5.85, 2.3, -6]], false)} stroke="#000000" strokeWidth={1.2} opacity={0.2} />
      <path d={serrate([at([5.85, 1.5, -4]), at([5.9, 2.45, -4.3])], 0.5, 1, 3111)} stroke={BONE_DARK} strokeWidth={0.45} opacity={0.5} />
      <path d={path3(ZYGOMA)} fill={bone} />
      <path d={path3(ZYGOMA.slice(6, 10), false)} stroke={BONE_DARK} strokeWidth={0.9} opacity={0.8} />
      <path d={path3([[4.75, 0.3, -1.3], [4.8, -0.9, -1.15], [5.15, -0.95, -1.7], [5.2, 0.4, -2.1], [5.5, 1.35, -2.8], [5.3, 1.6, -2.3]])} fill="#000000" opacity={0.12} />
      <ellipse cx={num(at([4, 2.1, -0.7])[0])} cy={num(at([4, 2.1, -0.7])[1])} rx="8" ry="4" fill={def.url('hone-bone-glow')} opacity={0.5} transform={`rotate(-14 ${pt(at([4, 2.1, -0.7]))})`} />
      <path d={path3([[3.3, 1.95, 0], [4.3, 1.5, -0.95], [4.7, 0.5, -1.25]], false)} stroke="#FFFFFF" strokeWidth={0.9} opacity={0.3} />
      <path d={path3([[3.9, 3.45, -0.7], [4.9, 3.15, -1.9], [5.65, 2.55, -3.1]], false)} stroke="#000000" strokeWidth={1.6} opacity={0.15} transform="translate(0 -1)" />
      <path d={serrate([at([3.3, 1.95, 0]), at([3.25, 2.5, -0.1]), at([3.3, 2.9, -0.15])], 0.35, 1, 3101)} stroke={BONE_DARK} strokeWidth={0.4} opacity={0.35} />
      <ellipse cx={num(at([4.25, 1.95, -1])[0])} cy={num(at([4.25, 1.95, -1])[1])} rx="0.8" ry="0.6" fill={BONE_DARK} />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${pt(at([4.1 + k * 0.4, 3.35 - k * 0.1, -0.7 - k * 0.5]))}l.4 1.4`} stroke={BONE_SHADE} strokeWidth={0.6} opacity={0.6} />)}
      <path d={path3(far([[3.3, 2.9, -0.15], [3.9, 3.45, -0.7], [4.9, 3.15, -1.9]]), false)} stroke={BONE_DARK} strokeWidth={0.8} opacity={0.6} />
      <path d={path3(far([[3.3, 2.1, -0.1], [4.2, 1.7, -0.9]]), false)} stroke="#FFFFFF" strokeWidth={1.2} opacity={0.3} />
    </g>
  )
}

// O ouvido e a base: o meato (uma fresta, visto de viés), a placa timpânica embaixo dele e o mastoide, com a sombra do lado e as celas de ar que a erosão abre (≥50%).
const MASTOID: P3[] = [[5.4, 3, -8.4], [5.5, 3.4, -9.8], [5.2, 4.3, -9.2], [5, 4.75, -8.5], [5, 4.75, -8.5], [5.25, 3.9, -7.95]]
const MEATUS = at([5.7, 2.45, -8.35])
const MASTOID_PORES = [[5.3, 3.6, -8.9], [5.35, 3.9, -9.2], [5.2, 4.1, -8.8], [5.4, 3.4, -9.3], [5.15, 4.35, -8.7], [5.3, 3.75, -8.6]].map((p) => at(p as P3))

function Ear({ s, bone }: { s: number; bone: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={path3(MASTOID)} fill={bone} />
      <path d={path3(MASTOID.slice(3), false)} stroke={BONE_DARK} strokeWidth={0.7} opacity={0.6} />
      <path d={path3([[5.45, 3.2, -9.3], [5.3, 4, -9.1], [5.05, 4.6, -8.6]], false)} stroke="#000000" strokeWidth={2} opacity={0.15} />
      <path d={path3([[5.3, 3.2, -8.1], [5.15, 4.2, -8.3]], false)} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.3} />
      {s >= 2 && MASTOID_PORES.slice(0, s * 2).map(([x, y]) => <circle key={x} cx={num(x)} cy={num(y)} r="0.5" fill={BONE_DARK} opacity={0.6} />)}
      <ellipse cx={num(MEATUS[0])} cy={num(MEATUS[1])} rx="1.8" ry="2.8" fill={BONE_SHADE} opacity={0.6} transform={`rotate(-8 ${pt(MEATUS)})`} />
      <ellipse cx={num(MEATUS[0] + 0.3)} cy={num(MEATUS[1] + 0.2)} rx="1.1" ry="2.1" fill="#140E09" transform={`rotate(-8 ${pt(MEATUS)})`} />
      <path d={path3([[5.55, 2.95, -8.0], [5.75, 3.1, -8.6]], false)} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.35} />
      <path d={path3([[6.15, 1.3, -7.5], [6.2, 1.25, -8.3], [6.3, 0.6, -9.2]], false)} stroke={BONE_SHADE} strokeWidth={0.9} opacity={0.6} />
    </g>
  )
}

// A mandíbula: o côndilo encaixado sob a raiz do arco, o ramo e a parte de trás do corpo virados para o lado (em sombra),
// a borda da frente do ramo que desce como linha oblíqua, a rugosidade do masseter no ângulo, o queixo em triângulo com os
// dois tubérculos, o forame mental e a sombra que corre por baixo da borda.
const RAMUS_PLANE = jawPath([[5, 2.85, -7], [5, 3.3, -7.1], [4.9, 4.6, -6.8], [4.75, 5.9, -6.3], [4.6, 6.7, -5.8], [4.35, 7.2, -4.9], [3.9, 7.6, -3.3], [3.1, 8, -1.5], [3, 7.2, -0.6], [3.6, 6.6, -1.6], [4.2, 5.9, -2.6], [4.5, 5.1, -3.4], [4.6, 4, -3.9], [4.75, 2.75, -4.6], [4.85, 3.35, -5.4], [4.95, 3.3, -6.3]])
const OBLIQUE: P3[] = [[4.75, 2.75, -4.6], [4.6, 4, -3.9], [4.5, 5.1, -3.4], [4.2, 5.9, -2.6], [3.6, 6.6, -1.6], [3, 7.2, -0.6]]
const CHIN = closedPath([jaw([0, 7.55, 1.95]), jaw([1.25, 8.5, 1.5]), jaw([-1.25, 8.5, 1.5])])
const CONDYLE = jaw([5, 2.3, -7.3])

function Jaw({ bone }: { bone: string }) {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx={num(CONDYLE[0])} cy={num(CONDYLE[1])} rx="2.4" ry="1.8" fill={bone} />
      <path d={`M${pt(add(CONDYLE, [-2.2, 1]))}Q${pt(add(CONDYLE, [0, 2.6]))} ${pt(add(CONDYLE, [2.2, 1]))}`} stroke={BONE_DARK} strokeWidth={0.6} opacity={0.6} />
      <path d={RAMUS_PLANE} fill="#000000" opacity={0.13} />
      <path d={jawPath(OBLIQUE, false)} stroke={BONE_DARK} strokeWidth={0.8} opacity={0.55} />
      <path d={jawPath(OBLIQUE.slice(2), false)} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.3} transform="translate(-.8 -.6)" />
      <path d={jawPath([[4.95, 3.3, -6.3], [5, 2.85, -7], [5, 2.5, -7.25]], false)} stroke={BONE_DARK} strokeWidth={0.7} opacity={0.6} />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${pt(jaw([4.62 - k * 0.07, 5.9 + k * 0.32, -6 + k * 0.28]))}L${pt(jaw([4.52 - k * 0.07, 6.05 + k * 0.32, -5.4 + k * 0.28]))}`} stroke={BONE_SHADE} strokeWidth={0.6} opacity={0.6} />)}
      <path d={jawPath(JAW_EDGE.slice(3, 14), false)} stroke="#000000" strokeWidth={3.6} opacity={0.12} transform="translate(0 -1.6)" />
      <path d={CHIN} fill="#FFFFFF" opacity={0.12} />
      <ellipse cx={num(jaw([0.4, 8, 1.6])[0])} cy={num(jaw([0.4, 8, 1.6])[1])} rx="9" ry="5" fill={def.url('hone-bone-glow')} opacity={0.35} />
      {[[1.25, 8.5, 1.5], [-1.25, 8.5, 1.5]].map((p) => <circle key={p[0]} cx={num(jaw(p as P3)[0])} cy={num(jaw(p as P3)[1])} r="1" fill="#FFFFFF" opacity={0.35} />)}
      <path d={jawPath([[0, 7, 1.95], [0, 7.55, 1.95]], false)} stroke={BONE_SHADE} strokeWidth={0.6} opacity={0.5} />
      <ellipse cx={num(jaw([2.4, 7.4, 0.55])[0])} cy={num(jaw([2.4, 7.4, 0.55])[1])} rx="1.1" ry="0.8" fill={BONE_DARK} />
      <path d={jawPath([[0.9, 7.25, 1.9], [1.6, 7.4, 1.6], [2.1, 7.25, 1]], false)} stroke="#000000" strokeWidth={1.6} opacity={0.1} />
      <path d={jawPath([[-0.9, 7.25, 1.9], [-1.6, 7.4, 1.6]], false)} stroke="#000000" strokeWidth={1.4} opacity={0.08} />
      <path d={jawPath(JAW_EDGE.slice(7, 12), false)} stroke="#FFFFFF" strokeWidth={0.9} opacity={0.25} transform="translate(0 -1.8)" />
    </g>
  )
}

/**
 * As arcadas: cada dente é posto na curva da sua arcada pela largura de verdade, do meio para trás, e projetado; o que
 * vira as costas para quem olha (os do fundo do lado de lá) some, e quanto mais de lado mais escuro. Por baixo, a boca
 * escura entre as fileiras; acima das coroas, a raiz que a gengiva seca descobriu e a bossa dela no osso.
 */
type Kind = 'incisor' | 'canine' | 'premolar' | 'molar'
type Row = [number, number, number, Kind]
// Face de fora das coroas, em (x, z), do meio para trás.
const UPPER_ARCH: [number, number][] = [[0, 2.2], [0.45, 2.15], [1.15, 1.85], [1.75, 1.3], [2.15, 0.6], [2.4, -0.15], [2.6, -1.05], [2.75, -2], [2.85, -2.9]]
const LOWER_ARCH: [number, number][] = [[0, 1.95], [0.28, 1.93], [0.8, 1.75], [1.32, 1.35], [1.8, 0.75], [2.15, 0.05], [2.4, -0.8], [2.6, -1.85], [2.72, -2.9]]
// Dentes de cada lado, do meio para trás: largura, altura do colo e da borda (cm) e o tipo.
const UPPER_ROW: Row[] = [[0.86, 4.85, 5.9, 'incisor'], [0.66, 4.9, 5.8, 'incisor'], [0.78, 4.75, 5.95, 'canine'], [0.7, 4.95, 5.75, 'premolar'], [0.66, 5, 5.7, 'premolar'], [1, 5, 5.6, 'molar'], [0.92, 4.95, 5.5, 'molar']]
const LOWER_ROW: Row[] = [[0.52, 6.55, 5.7, 'incisor'], [0.58, 6.6, 5.7, 'incisor'], [0.68, 6.7, 5.6, 'canine'], [0.7, 6.5, 5.68, 'premolar'], [0.71, 6.45, 5.65, 'premolar'], [1.1, 6.3, 5.6, 'molar'], [1.03, 6.25, 5.5, 'molar']]
// Perfil da borda de cada tipo: (posição na largura, quanto ela recua da ponta, em cm).
const EDGE: { [k in Kind]: [number, number][] } = {
  incisor: [[0.1, -0.05], [0.5, 0], [0.9, -0.05]],
  canine: [[0.08, -0.22], [0.5, 0], [0.5, 0], [0.92, -0.22]],
  premolar: [[0.1, -0.14], [0.5, 0], [0.9, -0.14]],
  molar: [[0.06, -0.1], [0.3, 0], [0.52, -0.08], [0.76, 0], [0.94, -0.1]],
}
const along = (arch: [number, number][], s: number) => {
  let rest = s
  for (let i = 1; i < arch.length - 1; i++) {
    const len = Math.hypot(arch[i][0] - arch[i - 1][0], arch[i][1] - arch[i - 1][1])
    if (rest <= len) return mixPt(arch[i - 1], arch[i], rest / len)
    rest -= len
  }
  const [a, b] = [arch[arch.length - 2], arch[arch.length - 1]]
  return mixPt(a, b, rest / Math.hypot(b[0] - a[0], b[1] - a[1]))
}
const teethOf = (arch: [number, number][], row: Row[], lower: boolean) => [1, -1].flatMap((side) => {
  const project = lower ? jaw : at
  let s = 0
  return row.map(([w, neck, edge, kind], k) => {
    const [m, d] = [along(arch, s), along(arch, s + w)]
    s += w + 0.03
    const q = (u: number, y: number) => project([side * (m[0] + (d[0] - m[0]) * u), y, m[1] + (d[1] - m[1]) * u])
    const [dir, h] = [Math.sign(edge - neck), edge - neck]
    const crest = neck - dir * 0.28
    return {
      key: `${lower ? 'l' : 'u'}${side > 0 ? 'n' : 'f'}${k}`,
      kind,
      lower,
      light: facing((side * (m[1] - d[1])) / w, (d[0] - m[0]) / w),
      depth: ((side * (m[0] + d[0])) / 2) * Math.sin(YAW) + ((m[1] + d[1]) / 2) * Math.cos(YAW),
      crown: curve([q(0.12, neck - dir * 0.02), q(0.5, neck - dir * 0.07), q(0.88, neck - dir * 0.02), q(1, neck + h * 0.45), ...EDGE[kind].map(([u, back]) => q(u, edge + dir * back)).reverse(), q(0, neck + h * 0.45)]),
      root: curve([q(0.14, neck), q(0.22, crest), q(0.5, crest - dir * 0.06), q(0.78, crest), q(0.86, neck)]),
      glint: `M${pt(q(0.3, neck + h * 0.2))}L${pt(q(0.33, neck + h * 0.72))}`,
      gap: `M${pt(q(1, neck + h * 0.1))}L${pt(q(1, neck + h * 0.9))}`,
      cusps: kind === 'molar' ? `M${pt(q(0.52, edge - dir * 0.08))}L${pt(q(0.5, edge - h * 0.4))}` : '',
      tartar: `M${pt(q(0.2, neck + h * 0.06))}L${pt(q(0.8, neck + h * 0.06))}`,
      jugum: `M${pt(q(0.48, crest - dir * 0.05))}L${pt(q(0.5, crest - dir * (kind === 'canine' ? 1.3 : 0.6)))}`,
      socket: q(0.5, crest + dir * 0.02),
      width: w * 8.5,
    }
  }).filter((t) => t.light > 0.08)
}).sort((a, b) => a.depth - b.depth)
const TEETH = { upper: teethOf(UPPER_ARCH, UPPER_ROW, false), lower: teethOf(LOWER_ARCH, LOWER_ROW, true) }
// A boca escura atrás das fileiras: a arcada de cima um pouco acima das bordas e a de baixo um pouco abaixo, do incisivo
// lateral de lá ao último molar de cá.
const mouthLine = (arch: [number, number][], y: number, project: (p: P3) => Pt) => Array.from({ length: 23 }, (_, k) => {
  const [x, z] = along(arch, Math.abs(k - 6) * 0.32)
  return project([k < 6 ? -x : x, y, z])
})
const MOUTH = curve([...mouthLine(UPPER_ARCH, 5.55, at), ...mouthLine(LOWER_ARCH, 5.9, jaw).reverse()])
// Dentes que ela perdeu: o incisivo lateral de cima a 50%; a 25%, também o central de baixo de lá e o 2º pré-molar de cima.
const MISSING: string[][] = [[], [], ['un1'], ['un1', 'lf0', 'un4'], ['un1', 'lf0', 'un4']]

function Teeth({ gone }: { gone: string[] }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={MOUTH} fill="#140E09" />
      {[...TEETH.lower, ...TEETH.upper].map((t) => {
        const enamel = shade(t.lower ? '#ECE3CA' : '#F4EEDC', 0.62 + t.light * 0.38)
        if (gone.includes(t.key)) {
          return (
            <g key={t.key}>
              <path d={t.root} fill="#2A1E14" />
              <path d={t.crown} fill="#140E09" />
              <ellipse cx={num(t.socket[0])} cy={num(t.socket[1])} rx={num(t.width * 0.3 * t.light)} ry="1" fill="#000000" />
            </g>
          )
        }
        return (
          <g key={t.key}>
            {(!t.lower || t.kind !== 'molar') && <path d={t.jugum} stroke="#FFFFFF" strokeWidth={num(t.width * 0.3 * t.light)} opacity={t.kind === 'canine' ? 0.2 : 0.1} />}
            <path d={t.root} fill={shade('#D6C69E', 0.7 + t.light * 0.3)} stroke={BONE_SHADE} strokeWidth={0.4} />
            <path d={t.crown} fill={enamel} stroke={BONE_DARK} strokeWidth={0.55} />
            {t.kind === 'incisor' && <path d={t.crown} fill="none" stroke="#B8C8CC" strokeWidth={0.5} opacity={0.4} transform="translate(0 -.3)" />}
            <path d={t.glint} stroke="#FFFFFF" strokeWidth={num(Math.max(0.5, t.width * 0.12 * t.light))} opacity={0.5 * t.light} />
            <path d={t.gap} stroke="#3A2E20" strokeWidth={0.5} opacity={0.45} />
            {t.cusps && <path d={t.cusps} stroke={BONE_SHADE} strokeWidth={0.4} opacity={0.6} />}
            {(t.kind === 'molar' || (t.lower && t.kind === 'incisor')) && <path d={t.tartar} stroke="#A88A48" strokeWidth={0.9} opacity={0.45} />}
          </g>
        )
      })}
      {!gone.includes('un0') && <path d={`M${pt(at([0.62, 5.72, 2.12]))}l1.2 1.8l1.4 -1.4Z`} fill="#140E09" />}
      <path d={`M${pt(at([0.25, 4.95, 2.2]))}L${pt(at([0.3, 5.6, 2.2]))}`} stroke={BONE_DARK} strokeWidth={0.35} opacity={0.6} />
    </g>
  )
}

/**
 * O maxilar entre o nariz e os dentes: os forames infraorbitais, a fossa canina em sombra ao lado da bossa do canino, a
 * fossa incisiva sobre os dentes da frente, a sutura entre as duas metades descendo da espinha nasal e a sutura com a
 * maçã do rosto.
 */
function Maxilla() {
  return (
    <g fill="none" strokeLinecap="round">
      <ellipse cx={num(at([2.6, 3.75, 0.55])[0])} cy={num(at([2.6, 3.75, 0.55])[1])} rx="5.4" ry="3.6" fill="#000000" opacity={0.1} />
      <ellipse cx={num(at([0.7, 4.35, 1.95])[0])} cy={num(at([0.7, 4.35, 1.95])[1])} rx="3" ry="2" fill="#000000" opacity={0.08} />
      {[[2.3, 2.6, 0.6], [-2.3, 2.6, 0.6]].map((p, k) => <ellipse key={k} cx={num(at(p as P3)[0])} cy={num(at(p as P3)[1])} rx={1.1 - k * 0.3} ry="0.8" fill={BONE_DARK} />)}
      <path d={path3([[1.75, 3.3, 1.15], [1.82, 4.1, 1.25], [1.85, 4.55, 1.3]], false)} stroke="#FFFFFF" strokeWidth={1.4} opacity={0.22} />
      <path d={path3([[0, 3.65, 2.3], [0, 4.2, 2.25], [0, 4.75, 2.2]], false)} stroke={BONE_DARK} strokeWidth={0.45} opacity={0.5} />
      <path d={path3([[1.15, 2.7, 1.2], [1.6, 3.3, 1.0], [2.3, 3.6, 0.6]], false)} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.2} />
      <path d={path3(far([[1.75, 3.3, 1.15], [1.82, 4.1, 1.25]]), false)} stroke="#FFFFFF" strokeWidth={1.2} opacity={0.25} />
    </g>
  )
}

// Rachaduras da calota que abrem a cada golpe forte (≥50%), cada uma com os galhos que solta para os lados.
const SKULL_CRACKS = ['M126 42L131 54L126 61L134 74L131 82', 'M172 62L163 72L167 82L158 92', 'M78 58L86 68L82 76L90 86']
const CRACK_BRANCHES = ['M131 54l4.4 0.8l2 1.6M126 61l-3.4 1.4', 'M163 72l-4 -2l-1.6 -2.4M167 82l3.6 0.6', 'M82 76l-4.2 0.6l-1.4 1.6M86 68l3.4 -1']
// Manchas de terra e de bolor no osso.
const SKULL_STAINS: [number, number, number, number][] = [[156, 104, 10, 7], [110, 44, 9, 5], [174, 96, 5, 9], [72, 84, 5, 7]]

function Skull({ s, bone, censored, flame }: { s: number; bone: string; censored: boolean; flame?: string }) {
  const def = useDef()
  return (
    <g transform={FACE_SPACE}>
      <path d={SKULL} fill={bone} />
      <path d={SKULL} fill={def.url('hone-skull-shade')} />
      <Cranium />
      {SKULL_STAINS.slice(0, s + 1).map(([x, y, rx, ry]) => (
        <path key={x} d={blob([x, y], rx, ry, x, 0.5)} fill={censored ? BONE_SHADE : SOIL} opacity={censored ? 0.18 : 0.3} />
      ))}
      <Weathering s={s} censored={censored} />
      {s >= 3 && <Mold spots={SKULL_MOLD} size={4} />}
      {s >= 2 && SKULL_CRACKS.slice(0, s - 1).map((d, k) => (
        <g key={d} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={d} stroke={BONE_DARK} strokeWidth={1.4} />
          <path d={CRACK_BRANCHES[k]} stroke={BONE_DARK} strokeWidth={0.6} opacity={0.7} />
          <path d={d} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.4} transform="translate(-0.8 -0.6)" />
        </g>
      ))}
      <Ear s={s} bone={bone} />
      <Jaw bone={bone} />
      <Cheek bone={bone} />
      {s >= 3 && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M157.6 139.6l-1.4 3.2l1 2l-1.2 3" stroke={BONE_DARK} strokeWidth={0.9} />
          <path d="M157.6 139.6l-1.4 3.2l1 2l-1.2 3" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.4} transform="translate(-.6 0)" />
        </g>
      )}
      <Orbits />
      <Nose bone={bone} />
      <Maxilla />
      <TearTrack s={s} censored={censored} />
      <Teeth gone={MISSING[s]} />
      <path d={SKULL} fill="none" stroke="#000000" strokeWidth={4} opacity={0.07} />
      <path d={SKULL} fill="none" stroke={BONE_DARK} strokeWidth={1.5} strokeLinejoin="round" />
      {!censored && s < 4 && <SkullTissue />}
      <SkullLight flame={flame} />
      <SkullLife s={s} censored={censored} />
      {s === 4 && <SkullDawn />}
      {flame && <SkullHit />}
    </g>
  )
}

// Poros e picadas do osso exposto, sorteados na calota; aparecem mais a cada faixa.
const PITS = Array.from({ length: 48 }, (_, k): [Pt, number] => {
  const [dx, dy] = polar(Math.sqrt(noise(k + 3211)), noise(k + 3201) * 360)
  return [[120 + dx * 52, 66 + dy * 26], 0.5 + noise(k + 3221) * 0.8]
})
const CRAZE_STARTS: [Pt, number][] = [[[100, 50], 20], [[140, 44], 160], [[166, 70], 110], [[124, 80], -30], [[84, 70], 60], [[176, 100], 250]]
const CRAZE = CRAZE_STARTS.map(([p, a], k) => wander(p, a, 6, 4.4, 70, 3301 + k * 13))
// As raízes que correram pelo osso deixam sulcos ramificados (o tronco e dois galhos de cada uma).
const ROOT_STARTS: [Pt, number][] = [[[150, 40], 120], [[90, 46], 80], [[176, 110], 200], [[66, 100], 70]]
const ETCH = ROOT_STARTS.flatMap(([p, a], k) => [
  wander(p, a, 9, 3.6, 90, 3401 + k * 17),
  wander(add(p, polar(8, a)), a - 50, 4, 3, 90, 3451 + k * 7),
  wander(add(p, polar(16, a)), a + 50, 4, 3, 90, 3471 + k * 7),
])
const FLAKE: Pt = [164, 84]
const DIPLOE = Array.from({ length: 14 }, (_, k): [Pt, number] => [add(FLAKE, [(noise(k + 3501) - 0.5) * 12, (noise(k + 3511) - 0.5) * 8]), 0.4 + noise(k + 3521) * 0.5])

/**
 * O tempo na cova sobre o osso: a terra entranhada nas suturas, os poros e picadas, a rede de trincas finas (≥50%), o
 * verde que o bronze do kanzashi deixou no alto da calota (≥50%) e, a 25%, os sulcos das raízes e a placa de fora
 * descascada mostrando o osso esponjoso (díploe). Censurada, a terra vira só sombra, como nas manchas.
 */
function Weathering({ s, censored }: { s: number; censored: boolean }) {
  const flake = blob(FLAKE, 8, 5.6, 3621, 0.5)
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {s >= 1 && <path d={SUTURE_LINES} stroke={censored ? BONE_SHADE : SOIL} strokeWidth={2} opacity={0.18} />}
      {PITS.slice(0, 10 + s * 7).map(([[x, y], r], k) => (
        <g key={k}>
          <circle cx={num(x)} cy={num(y)} r={num(r)} fill={BONE_DARK} opacity={0.2} />
          <circle cx={num(x + r * 0.3)} cy={num(y + r * 0.3)} r={num(r * 0.5)} fill="#FFFFFF" opacity={0.18} />
        </g>
      ))}
      {s >= 2 && CRAZE.map((d) => <path key={d} d={d} stroke={BONE_DARK} strokeWidth={0.45} opacity={0.3} />)}
      {s >= 2 && (
        <g>
          <path d={blob([108, 42], 11, 4.4, 3601, 0.5)} fill="#5E9A7E" opacity={0.2} />
          <path d={blob([106, 41], 5, 2.2, 3611, 0.5)} fill="#3E7A60" opacity={0.25} />
        </g>
      )}
      {s >= 3 && ETCH.map((d) => <path key={d} d={d} stroke="#6A5236" strokeWidth={0.6} opacity={0.4} />)}
      {s >= 3 && (
        <g>
          <path d={flake} fill={BONE_SHADE} opacity={0.7} stroke={BONE_DARK} strokeWidth={0.6} />
          {DIPLOE.map(([[x, y], r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill={BONE_DARK} opacity={0.5} />)}
          <path d={flake} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.35} transform="translate(-.8 -.8)" />
        </g>
      )}
    </g>
  )
}

/**
 * Restos que ainda se prendem ao crânio sob a pele rasgada (sem censura): a fita seca do músculo temporal na fossa, com as
 * fibras; o ligamento da articulação da mandíbula; e um farrapo do masseter pendendo da maçã do rosto pela frente do ramo.
 */
function SkullTissue() {
  return (
    <g fill="none" strokeLinecap="round">
      <path d="M140 102C148 104 154 116 156 130C156.4 136 154.6 140 153 138C151 126 146 114 138.6 108Z" fill="#4A2418" opacity={0.45} />
      <path d="M146 101C150.4 110 152.8 122 153.2 133" stroke="#7A3A2E" strokeWidth={0.8} opacity={0.5} />
      {[108, 117, 126].map((y) => <path key={y} d={`M${num(146 + (y - 100) * 0.28)} ${y}l3.4 1.4`} stroke="#2E1410" strokeWidth={0.5} opacity={0.5} />)}
      <path d="M154 149C156.6 150.4 159 152 160.6 154.4" stroke="#6A3A2A" strokeWidth={1.5} opacity={0.6} />
      <path d="M138 155C139.6 161 138.4 166 140.4 171C141.4 173 140 175 139.4 177" stroke="#4A2418" strokeWidth={1.8} opacity={0.6} />
      <path d="M138.6 156C140 161 138.8 166 140.8 171" stroke={RAW[1]} strokeWidth={0.5} opacity={0.4} />
    </g>
  )
}

/**
 * A luz no crânio: o fogo-fátuo da lanterna, do lado de cá, contorna a nuca, o mastoide e o arco num fio que tremula;
 * derrotada (sem chama), é o rosa da manhã que bate no alto da calota. E os pontos de brilho do osso liso: a testa, a
 * glabela, a maçã do rosto e o queixo.
 */
const SKULL_GLINTS = [[104, 60, 1.4], [86, 104, 1], [126, 145, 1], [90, 204, 0.9]]

function SkullLight({ flame }: { flame?: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      {flame ? (
        <g className="hone-skull-rim" stroke={flame}>
          <path d="M166 52C175 62 181 80 182 100C182.6 116 180 130 174 142" strokeWidth={2} opacity={0.4} />
          <path d="M168 157C167 161 165 165 162 167" strokeWidth={1.2} opacity={0.3} />
          <path d="M150 139.4C156 139 161 139.4 165 138.4" strokeWidth={0.9} opacity={0.35} />
        </g>
      ) : (
        <path d="M70 52C82 40 98 34 114 33C132 33 150 38 166 50" stroke="#F8D8C0" strokeWidth={2.2} opacity={0.35} />
      )}
      {SKULL_GLINTS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#FFFFFF" opacity={0.45} />)}
    </g>
  )
}

/**
 * Bichos e terra do crânio. De 50% em diante, torrões da cova no fundo da órbita de lá, no nariz e entre os dentes (censurada,
 * só sombra). A 25%, um dermestídeo (o besouro que limpa os ossos) andando pela borda da órbita de lá e, sem censura, uma
 * lacraia meio para fora do nariz, de cabeça vermelha e patas amarelas, que avança e recua. Derrotada, ao amanhecer, uma
 * teia atravessa a órbita de lá com o orvalho.
 */
const SKULL_CLODS: [number, number, number][] = [[66, 137, 2.6], [70.4, 140, 1.6], [87, 153.4, 2], [100, 177.4, 1.2], [67.4, 156, 1.4]]
// A lacraia sai do nariz (o rabo ainda lá dentro) e se curva por cima do maxilar de lá: nove segmentos ao longo da curva.
const CENTIPEDE = Array.from({ length: 9 }, (_, k): [Pt, number] => {
  const p = quad([88, 150], [76, 154], [70, 166], k / 8)
  return [p, angleOf(p, quad([88, 150], [76, 154], [70, 166], k / 8 + 0.05))]
})
const ORBIT_WEB = Array.from({ length: 8 }, (_, k) => add(FAR_C, [Math.cos((k * Math.PI) / 4) * 9.6, Math.sin((k * Math.PI) / 4) * 13.6]))

function SkullLife({ s, censored }: { s: number; censored: boolean }) {
  const [head, turn] = CENTIPEDE[CENTIPEDE.length - 1]
  return (
    <g strokeLinecap="round">
      {s >= 2 && SKULL_CLODS.map(([x, y, r], k) => (
        <g key={x}>
          <path d={blob([x, y], r, r * 0.7, 3801 + k, 0.5)} fill={censored ? BONE_SHADE : SOIL} opacity={censored ? 0.4 : 0.85} />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.25} fill="#8A7458" opacity={0.6} />
        </g>
      ))}
      {s >= 2 && !censored && <path d="M87.4 155C87.8 158 87 160 87.6 163" fill="none" stroke="#8A7458" strokeWidth={0.4} />}
      {s === 3 && (
        <g className="hone-orbit-beetle">
          <g transform="translate(61.6 116) rotate(90)">
            <path d="M-1.6 -1.2l-1.2 -1M0 -1.4l0 -1.4M1.4 -1.2l1.2 -1M-1.6 1.2l-1.2 1M0 1.4l0 1.4M1.4 1.2l1.2 1M2.6 -0.4l1.6 -1M2.6 0.4l1.6 1" fill="none" stroke="#1A120C" strokeWidth={0.35} />
            <ellipse rx="2.4" ry="1.6" fill="#2A1E14" />
            <ellipse cx="2" rx="0.9" ry="1" fill="#3A2A1C" />
            <path d="M-0.4 -1.5Q-0.2 0 -0.4 1.5" fill="none" stroke="#C8B090" strokeWidth={0.5} />
            <path d="M-2.2 0H1.2" stroke="#120C08" strokeWidth={0.2} />
            <ellipse cx="-1" cy="-0.6" rx="0.8" ry="0.3" fill="#FFFFFF" opacity={0.25} />
          </g>
        </g>
      )}
      {s === 3 && !censored && (
        <g className="hone-centi">
          {CENTIPEDE.map(([[x, y], a], k) => (
            <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(a)})`}>
              <path className="hone-centi-legs" d="M0 -1l-0.8 -2.2M0 1l-0.8 2.2" fill="none" stroke="#E8B030" strokeWidth={0.35} style={{ animationDelay: `${(k % 2) * 0.12}s` } as CSSProperties} />
              <ellipse rx="1.3" ry="1.1" fill="#2A2A1E" stroke="#4A4A2A" strokeWidth={0.2} />
            </g>
          ))}
          <g transform={`translate(${pt(head)}) rotate(${num(turn)})`}>
            <path d="M1.4 -0.6C3 -1.4 4 -2.6 4.6 -3.6M1.4 0.6C3 1.4 4 2.6 4.6 3.6" fill="none" stroke="#8A3A1E" strokeWidth={0.3} />
            <ellipse cx="0.6" rx="1.7" ry="1.3" fill="#B8402A" />
            <path d="M1.8 -0.6l1 0.4l-0.6 0.4M1.8 0.6l1 -0.4" fill="none" stroke="#1A0A06" strokeWidth={0.3} />
          </g>
        </g>
      )}
      {s === 4 && (
        <g fill="none" stroke="#F4F0F0" strokeWidth={0.3} opacity={0.6}>
          {ORBIT_WEB.map((p) => <path key={pt(p)} d={`M${pt(FAR_C)}L${pt(p)}`} />)}
          {[0.35, 0.6, 0.85].map((f) => <path key={f} d={`${ORBIT_WEB.map((p, k) => `${k ? 'L' : 'M'}${pt(mixPt(FAR_C, p, f))}`).join('')}Z`} />)}
          {[1, 3, 6].map((k) => <circle key={k} cx={num(mixPt(FAR_C, ORBIT_WEB[k], 0.6)[0])} cy={num(mixPt(FAR_C, ORBIT_WEB[k], 0.6)[1])} r="0.8" fill="#FFFFFF" stroke="none" />)}
        </g>
      )}
    </g>
  )
}

/**
 * O crânio nos golpes: no de sutra, o bonji de Amida (hrīḥ) queima em ouro na maçã do rosto, à vista em qualquer faixa, e
 * se apaga; em qualquer golpe, lascas de osso saltam dali.
 */
const BONJI_HRIH = 'M0 -8C4 -8 6 -6 5 -3C4 0 0 0 -2 2C-4 4 -2 7 2 7M3 -3C6 0 7 4 5 8M-4 -6C-6 -2 -6 2 -5 5M6 -9l2 -2'
const SKULL_CHIPS = Array.from({ length: 6 }, (_, k) => ({ x: 128 + (noise(k + 3711) - 0.5) * 8, y: 148 + (noise(k + 3721) - 0.5) * 6, to: `${num(-12 - noise(k + 3731) * 26)}px ${num(-24 + noise(k + 3741) * 40)}px`, r: 0.8 + noise(k + 3751) }))

function SkullHit() {
  return (
    <g>
      <g className="hone-skull-bonji" transform="translate(127 147) scale(1.1)">
        <path d={BONJI_HRIH} fill="none" stroke="#F8D890" strokeWidth={3} opacity={0.35} strokeLinecap="round" />
        <path d={BONJI_HRIH} fill="none" stroke="#5A2A10" strokeWidth={1.2} strokeLinecap="round" />
        <circle cx="9" cy="5.6" r="1" fill="#5A2A10" />
        <circle cx="9" cy="9" r="1" fill="#5A2A10" />
      </g>
      {SKULL_CHIPS.map(({ x, y, to, r }, k) => (
        <path key={k} className="hone-skull-chip" d={`M${num(x - r)} ${num(y)}L${num(x)} ${num(y - r)}L${num(x + r)} ${num(y + r * 0.4)}Z`} fill="#EEE7D3" stroke={BONE_DARK} strokeWidth={0.3} style={{ '--to': to } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * O rastro do choro: a hone-onna chora pela órbita vazia, e o que escorreu secou em faixas da borda de baixo da órbita
 * pela bochecha até a gengiva, mais escuras na borda; uma gota ainda pendurada no fim da maior. Censurada, só a mancha
 * cinza da água.
 */
const TEARS = ['M114 144C113 149 115 153.6 113.4 158.4C112.8 161 113.4 163 114 164.5', 'M121 143.6C122 148 120 151.6 121 155.4', 'M108 142.6C106 146.4 107 150 105.4 153.6']

function TearTrack({ s, censored }: { s: number; censored: boolean }) {
  const tint = censored ? BONE_SHADE : '#5A3A2A'
  return (
    <g fill="none" strokeLinecap="round">
      {TEARS.slice(0, s).map((d, k) => (
        <g key={d}>
          <path d={d} stroke={tint} strokeWidth={3 - k * 0.8} opacity={0.18} />
          <path d={d} stroke={tint} strokeWidth={0.6} opacity={0.4} transform="translate(1.1 0)" />
        </g>
      ))}
      {!censored && s >= 1 && (
        <g className="hone-skull-drop">
          <path d="M114 164.5C112.6 167.1 112.6 169.1 114 169.9C115.4 169.1 115.4 167.1 114 164.5Z" fill="#6A4A34" opacity={0.7} />
          <circle cx="113.6" cy="168.1" r="0.5" fill="#FFFFFF" opacity={0.6} />
        </g>
      )}
    </g>
  )
}

/**
 * Derrotada, ao amanhecer: o orvalho na calota, no queixo e num dente, cada gota com a luz rosa de cima e o brilho
 * embaixo; uns fios do cabelo dela ainda grudados no alto da cabeça e caindo pelo lado; musgo na nuca, com as hastes
 * de esporo; e uma fila de formigas que sobe do chão e entra pelo nariz (as da frente somem lá dentro).
 */
const DEW: [number, number, number][] = [[96, 44, 2], [114, 38, 1.6], [136, 42, 1.8], [156, 52, 1.4], [104, 56, 1.2], [126, 56, 1], [168, 66, 1.4], [72, 66, 1.2], [90, 202, 1], [104, 180, 0.9]]
// Cada fio deita sobre a calota e cai pelo lado, ondulando em volta da curva-guia.
const CROWN_HAIR = Array.from({ length: 6 }, (_, k) => {
  const [root, bend, tip]: Pt[] = [[100 + k * 5, 36 - k * 0.2], [170 + k * 3, 40 + k * 4], [192 + k * 5, 120 + k * 16]]
  return `M${pt(root)}${Array.from({ length: 16 }, (_, i) => `L${pt(add(quad(root, bend, tip, (i + 1) / 16), polar(Math.sin(i * 1.1 + k * 2) * (0.6 + i * 0.12), 0)))}`).join('')}`
})
const MOSS: Pt[] = [[176, 84], [178.6, 102], [178, 120], [173, 134], [171, 70]]
const ANTS = Array.from({ length: 7 }, (_, k) => ({ at: quad([96, 216], [94, 190], [88, 156], k / 7), delay: `${num(-k * 0.9)}s` }))

function SkullDawn() {
  return (
    <g strokeLinecap="round">
      {DEW.map(([x, y, r]) => (
        <g key={`${x} ${y}`} className="hone-skull-dew" style={{ animationDelay: `${num(noise(x + y) * 4)}s` } as CSSProperties}>
          <ellipse cx={x} cy={y + r * 0.3} rx={r * 1.1} ry={r * 0.5} fill="#000000" opacity={0.15} />
          <circle cx={x} cy={y} r={r} fill="#E8F0F4" opacity={0.55} stroke="#8AA0A8" strokeWidth={0.3} />
          <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#FFFFFF" />
          <path d={`M${num(x - r * 0.5)} ${num(y + r * 0.6)}Q${x} ${num(y + r * 0.9)} ${num(x + r * 0.5)} ${num(y + r * 0.6)}`} fill="none" stroke="#F8D0C0" strokeWidth={0.4} opacity={0.8} />
        </g>
      ))}
      {CROWN_HAIR.map((d, k) => (
        <g key={d} fill="none">
          <path d={d} stroke="#121318" strokeWidth={k % 2 ? 0.8 : 1.3} strokeLinejoin="round" />
          <path d={d} stroke="#4A5468" strokeWidth={0.3} opacity={0.5} strokeLinejoin="round" transform="translate(-.4 -.3)" />
        </g>
      ))}
      <path d="M96 37C104 32 118 31 130 33C126 37 116 40 106 40C102 40 98 39 96 37Z" fill="#121318" opacity={0.8} />
      <path d="M100 37C108 34 118 34 126 35" fill="none" stroke="#4A5468" strokeWidth={0.4} opacity={0.6} />
      {MOSS.map(([x, y], k) => (
        <g key={x}>
          <path d={blob([x, y], 3.4 - k * 0.3, 2.4, 3901 + k, 0.6)} fill="#4E6A2E" />
          <path d={blob([x - 0.6, y - 0.6], 2, 1.2, 3911 + k, 0.6)} fill="#7A9A44" />
          {[-1, 0.4, 1.6].map((dx) => (
            <g key={dx}>
              <path d={`M${num(x + dx)} ${num(y - 1)}q${num(dx * 0.4)} -2 ${num(dx * 0.3 + 0.4)} -4`} fill="none" stroke="#8A6A2E" strokeWidth={0.3} />
              <ellipse cx={num(x + dx * 1.3 + 0.4)} cy={num(y - 5.2)} rx="0.4" ry="0.6" fill="#A87A3A" />
            </g>
          ))}
        </g>
      ))}
      {ANTS.map(({ at: [x, y], delay }) => (
        <g key={delay} className="hone-skull-ant" style={{ animationDelay: delay } as CSSProperties}>
          <g transform={`translate(${num(x)} ${num(y)}) rotate(-80)`}>
            <path d="M-0.6 -0.8l-0.6 -1.2M0.4 -0.8l0.4 -1.2M1 -0.6l1 -1M-0.6 0.8l-0.6 1.2M0.4 0.8l0.4 1.2M1 0.6l1 1" fill="none" stroke="#1A0E0A" strokeWidth={0.25} />
            <ellipse cx="-1.4" rx="1" ry="0.7" fill="#2A140E" />
            <ellipse rx="0.5" ry="0.4" fill="#2A140E" />
            <ellipse cx="1.1" rx="0.6" ry="0.55" fill="#2A140E" />
            <path d="M1.6 -0.3l1 -0.8M1.6 0.3l1 0.8" fill="none" stroke="#1A0E0A" strokeWidth={0.2} />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * O que sobra na órbita de cá, no espaço do rosto. Sem censura, a 75% o olho ainda está lá, sem pálpebra, turvo e raiado
 * de sangue, preso pelos músculos; de 50% para baixo, e sempre na versão censurada, a órbita está vazia e só brilha nela
 * um ponto de fogo-fátuo, que segue o aluno.
 */
function Socket({ s, censored, flame }: { s: number; censored: boolean; flame: string }) {
  const def = useDef()
  if (s < 1) return null
  const eye = !censored && s === 1
  return (
    <g transform={FACE_SPACE}>
      {eye ? (
        <g>
          <path d="M104 117C110 112 124 112 130 119M104 136C110 141 122 142 129 137" fill="none" stroke={RAW[1]} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
          <circle cx="116.5" cy="127" r="12.4" fill="#E6E2D4" />
          <circle cx="116.5" cy="127" r="12.4" fill={def.url('hone-eyeball')} />
          <path d="M106 123C109 124.6 110.6 121.6 113.6 123.8M127 121C124 124 125.4 127 122.4 128M107.4 134C110.4 131.6 112.6 134 114.2 132.4M126 134C123.6 132.4 123 135.6 119.8 134.8" fill="none" stroke="#B8323A" strokeWidth={0.6} strokeLinecap="round" opacity={0.75} />
          <circle cx="111.4" cy="127.4" r="5.4" fill="#A8B2B4" stroke="#6E7A7C" strokeWidth={0.7} />
          <circle cx="111.4" cy="127.4" r="2.2" fill="#5E6668" opacity={0.8} />
          <ellipse cx="109.4" cy="124.6" rx="2" ry="1.2" fill="#FFFFFF" opacity={0.5} />
        </g>
      ) : (
        <g className="hone-wisp-eye">
          <circle cx="117" cy="127" r="10" fill={def.url('hone-wisp')} />
          <circle cx="117" cy="127" r="2.6" fill={flame} />
          <circle cx="116.2" cy="126.2" r="1" fill="#FFFFFF" />
        </g>
      )}
    </g>
  )
}

/**
 * Borda de um rasgo (pontos de torn). Sem censura: a carne viva em duas camadas, as bolinhas de gordura, os fios de
 * tendão que atravessam o buraco e, com live, as gotas que escorrem dela. Censurada: só a borda seca, como papel que
 * descasca, com a curva clara de onde a pele levanta.
 */
function RawEdge({ edge, width, censored, seed, live = true, open = false }: { edge: Pt[]; width: number; censored: boolean; seed: number; live?: boolean; open?: boolean }) {
  const d = open ? openPath(edge) : closedPath(edge)
  if (censored) {
    return (
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={d} stroke={PAPER[0]} strokeWidth={width * 0.5} />
        <path d={d} stroke={PAPER[1]} strokeWidth={width * 0.24} opacity={0.8} transform={`translate(${num(-width * 0.2)} ${num(-width * 0.2)})`} />
      </g>
    )
  }
  const fat = edge.filter((_, k) => noise(seed + k) > 0.72)
  const drips = edge.filter((_, k) => k % 5 === 2 && noise(seed + k + 40) > 0.4).slice(0, 4)
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={d} fill="none" stroke={RAW[3]} strokeWidth={width * 1.25} opacity={0.75} />
      <path d={d} fill="none" stroke={RAW[0]} strokeWidth={width} />
      <path d={d} fill="none" stroke={RAW[1]} strokeWidth={width * 0.42} />
      {fat.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={num(width * 0.28)} fill={RAW[2]} opacity={0.9} />)}
      <path d={strands(edge, 3, seed)} fill="none" stroke={RAW[1]} strokeWidth={width * 0.22} opacity={0.8} />
      <path d={strands(edge, 2, seed + 7)} fill="none" stroke={RAW[2]} strokeWidth={width * 0.12} opacity={0.7} />
      {live && !STILL && drips.map(([x, y], k) => (
        <circle key={`d${k}`} className="hone-ichor" cx={x} cy={y} r={num(width * 0.32)} fill={RAW[3]} style={{ '--fall': `${num(width * 12)}px`, animationDelay: `${num(k * 0.7 + noise(seed + k) * 0.5)}s` } as CSSProperties} />
      ))}
    </g>
  )
}

// Larvas que se contorcem na borda da carne (sem censura), mais a cada faixa: cápsulas brancas que se dobram no lugar.
function Maggots({ edge, count, size, seed }: { edge: Pt[]; count: number; size: number; seed: number }) {
  return (
    <g>
      {Array.from({ length: count }, (_, k) => {
        const [x, y] = edge[Math.floor(noise(seed + k) * edge.length)]
        const a = noise(seed + k + 3) * 360
        return (
          <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(a)})`}>
            <g className="hone-maggot" style={{ animationDelay: `${num(-noise(seed + k + 5) * 1.4)}s` } as CSSProperties}>
              <path d={`M${num(-size)} 0Q0 ${num(-size * 0.6)} ${num(size)} 0`} fill="none" stroke="#F4EED8" strokeWidth={size * 0.7} strokeLinecap="round" />
              <path d={`M${num(-size * 0.4)} ${num(-size * 0.22)}v${num(size * 0.3)}M0 ${num(-size * 0.3)}v${num(size * 0.3)}M${num(size * 0.4)} ${num(-size * 0.22)}v${num(size * 0.3)}`} stroke="#C8BE9E" strokeWidth={size * 0.1} />
              <circle cx={num(size * 0.95)} cy="0" r={num(size * 0.12)} fill="#3A2A1A" />
            </g>
          </g>
        )
      })}
    </g>
  )
}

// Aréola e mamilo: rosados na moça; na morta, arroxeados e sem sangue.
type Teat = { areola: string[]; nipple: string[]; gleam: string }
const LURE_TEAT: Teat = { areola: ['#C8706E', '#DC928C', '#E8B2AC', '#F4CCC6'], nipple: ['#E2928E', '#B8605E', '#8E4042'], gleam: '#F8D8D4' }
const DEAD_TEAT: Teat = { areola: ['#8A7A92', '#A090A6', '#B8AABC', '#D0C6D2'], nipple: ['#A898AE', '#7C6C84', '#5A4A62'], gleam: '#E2DCE6' }

/**
 * Pele do tronco descoberta pela gola que escorrega: o colo, a fúrcula, as clavículas com a luz e a cova, o trapézio, o
 * esterno, as costelas de baixo e o seio de cá com a prega, a aréola, as glândulas, as pregas e o mamilo. Na moça a pele
 * cora quando a gola desce (rubor que segue o ciclo da isca) e a luz quente da lanterna bate no ombro; na morta, as veias
 * aparecem sob a pele fina e ela fica marmorizada, com as manchas roxas de quem ficou deitada (livor).
 */
function Bosom({ skin, lure, teat }: { skin: string; lure: boolean; teat: Teat }) {
  const def = useDef()
  const tone = shade(skin, 0.66)
  const [ax, ay] = AREOLA
  return (
    <g>
      <path d={TORSO} fill={skin} />
      <path d={TORSO} fill={def.url('hone-torso-shade')} />
      <path d={BREAST} fill={skin} />
      <g fill="none" strokeLinecap="round">
        <path d={TRAPEZIUS} stroke={tone} strokeWidth={0.5} opacity={0.25} />
        <path d={CLAVICLE_HOLLOW} stroke={tone} strokeWidth={1.1} opacity={0.2} />
        <path d={CLAVICLES} stroke={tone} strokeWidth={0.5} opacity={0.5} />
        <path d={CLAVICLE_LIGHT} stroke="#FFFFFF" strokeWidth={0.4} opacity={0.45} />
        <path d={NOTCH} fill={tone} opacity={0.35} />
        <path d={PECTORAL} stroke={tone} strokeWidth={0.8} opacity={0.15} />
        <path d={STERNUM_LINE} stroke={tone} strokeWidth={0.6} opacity={0.22} />
        <path d={LOW_RIBS} stroke={tone} strokeWidth={0.4} opacity={0.3} />
      </g>
      {lure ? (
        <ellipse cx="386" cy="108" rx="14" ry="9" fill={def.url('hone-blush')} className="hone-flush" />
      ) : (
        <g fill="none" strokeLinecap="round" opacity={0.4}>
          <path d="M381 99C383 103 382 107 384 111M393 103C392 107 394 110 393 114M378 112C380 116 379 120 381 124" stroke="#6A7C9C" strokeWidth={0.4} />
          <path d={blob([396, 126], 5, 3, 1401, 0.4)} fill="#7A5A7A" stroke="none" opacity={0.5} />
        </g>
      )}
      <g clipPath={def.url('hone-breast-clip')}>
        <path d={BREAST} fill={def.url('hone-breast-shade')} />
        <ellipse cx={breastPt(-4, -6)[0]} cy={breastPt(-4, -6)[1]} rx="5.4" ry="4.2" fill={def.url('hone-highlight')} opacity={lure ? 0.45 : 0.25} />
        {/* Luz da lanterna, do lado de fora do seio (a lanterna fica à direita dela). */}
        <path d={`M${breastAt(15, -8)}C${breastAt(18.6, -1)} ${breastAt(18.6, 8)} ${breastAt(14, 14)}`} fill="none" stroke={lure ? CANDLE[1] : ONIBI[1]} strokeWidth={1.2} opacity={0.3} />
        <path d={`M${breastAt(-8, 16.6)}C${breastAt(-2, 19.6)} ${breastAt(6, 19.6)} ${breastAt(11, 15.6)}`} fill="none" stroke={tone} strokeWidth={1.6} opacity={0.18} />
      </g>
      {/* Como nas outras mulheres, o seio não tem contorno em volta: em cima ele se funde ao colo, no decote, e só o lado
          do vale e a prega de baixo ganham traço, que a sombra alarga. */}
      <g fill="none" stroke={tone} strokeLinecap="round">
        <path d={BREAST_VALLEY} strokeWidth={2.2} opacity={0.1} />
        <path d={BREAST_VALLEY} strokeWidth={0.5} opacity={0.35} />
      </g>
      <path d={BREAST_CREASE} fill="none" stroke={tone} strokeWidth={0.5} strokeLinecap="round" opacity={0.5} />
      <ellipse cx={breastPt(2, 22)[0]} cy={breastPt(2, 22)[1]} rx="7" ry="1.6" fill={def.url('hone-under')} />
      <g className="sensitive">
        <ellipse cx={ax} cy={ay} rx={lure ? 3.4 : 3} ry={lure ? 3.2 : 2.9} fill={def.url('hone-areola')} />
        <path d={PLEATS.map((a) => `M${pt(add(AREOLA, polar(1.1, a)))}L${pt(add(AREOLA, polar(2.2 + noise(a) * 0.6, a)))}`).join('')} fill="none" stroke={teat.areola[0]} strokeWidth={0.12} opacity={0.3} />
        {GLANDS.map((a) => {
          const [gx, gy] = add(AREOLA, polar(2.2 + 0.8 * noise(a), a))
          return <circle key={a} cx={gx} cy={gy} r={num(0.14 + 0.08 * noise(a + 3))} fill={teat.areola[0]} opacity={0.5} />
        })}
        <circle cx={ax + 0.2} cy={ay + 0.3} r="1.1" fill={teat.nipple[2]} opacity={0.35} />
        <circle cx={ax} cy={ay} r={lure ? 0.95 : 1.05} fill={def.url('hone-nipple')} />
        <circle cx={ax - 0.35} cy={ay - 0.35} r="0.34" fill={teat.gleam} opacity={0.7} />
      </g>
      {MOLES.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.38" fill="#4A3430" opacity={0.75} />)}
      <circle cx={breastPt(-8, -7)[0]} cy={breastPt(-8, -7)[1]} r="0.3" fill="#4A3430" opacity={0.6} />
    </g>
  )
}

// Costelas de cá, do esterno (cartilagem azulada) até a borda do tronco, em arco que sobe e desce para as costas; a última
// flutuante. Os espaços entre elas mostram o oco escuro do peito e, sem censura, o pulmão seco e enegrecido.
const RIB_Y = [98.6, 103, 107.4, 111.8, 116.2, 120.6, 125, 128.6]
const ribPath = (y: number, k: number) => {
  const end: Pt = [404.6 - k * 0.3, y + 6 + k * 0.7]
  const start: Pt = [376.6 + k * 0.5, y]
  const cart = mixPt(start, end, 0.22 + k * 0.03)
  return { cart: `M${pt(start)}Q${pt([cart[0] - 1, cart[1] - 1.4])} ${pt(cart)}`, bone: `M${pt(cart)}C${pt([cart[0] + 8, cart[1] - 3])} ${pt([end[0] - 6, end[1] - 4])} ${pt(end)}` }
}
const RIBS = RIB_Y.map(ribPath)
const STERNUM = 'M374.6 94.6C376.4 93.8 378.8 94 380 95.2C380.6 97.4 379.6 99.6 378.8 101.2C379 108 378.6 115 377.8 121C377.4 123.6 376.4 125.4 375.6 125.4C374.8 125.4 374.4 123.6 374.4 121C374.4 115 374.6 108 375 101.2C374 99.6 373.4 97 374.6 94.6Z'
const MANUBRIUM_JOINT = 'M375 101.2H378.8'
const XIPHOID = 'M375.2 125.4L376 129.2L376.8 125.4'
// Clavícula em S, do esterno ao acrômio, com a cabeça larga na ponta de fora; e o acrômio da escápula por cima do ombro.
const CLAVICLE_BONE = 'M378.6 95.4C384 98.6 390 99.4 395 98.6C397.6 98.2 399.6 98.4 401.2 99.6C401.4 101 400 101.6 398.4 101.2C394 100.8 389 101.2 383.4 99.4C381.4 98.8 379.6 97.8 378.2 96.8Z'
const ACROMION = 'M398 97.6C401 96.4 404.6 97 406 99.4C405 101.4 402 101.8 399.6 101.2Z'
// Vértebras do pescoço (de C2 a C7, do alto para baixo): o corpo, o processo transverso com o furo e a ponta de trás.
const CERVICAL: [number, number][] = [[381.2, 80.4], [381.6, 82.8], [382, 85.2], [382.6, 87.6], [383.2, 90], [384, 92.4]]
const LUNG = 'M380 104C388 101 398 104 402 112C404 120 402 128 396 130C388 132 382 128 380 120C379 114 379 108 380 104Z'

function Ribcage({ bone, censored, s }: { bone: string; censored: boolean; s: number }) {
  const def = useDef()
  return (
    <g>
      <path d="M371 92H404L406 132H368Z" fill="#1E1410" />
      {!censored && <path d={LUNG} fill="#3A1E1E" opacity={0.9} />}
      {!censored && <path d="M384 108C388 112 392 112 396 116M386 118C390 120 394 122 398 124" fill="none" stroke="#5A2A2A" strokeWidth={0.6} opacity={0.6} />}
      {s >= 3 && CERVICAL.map(([x, y], k) => (
        <g key={k}>
          <rect x={x - 2.6} y={y - 1} width="5.2" height="2" rx="0.6" fill={bone} stroke={BONE_DARK} strokeWidth={0.3} />
          <path d={`M${num(x + 2.6)} ${y}l3.4 .8l-.2 1.2l-3.4 -.6Z`} fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />
          <circle cx={x + 3.6} cy={y + 0.6} r="0.4" fill={BONE_DARK} />
        </g>
      ))}
      {RIBS.map(({ cart, bone: d }, k) => (
        <g key={k} fill="none" strokeLinecap="round">
          <path d={d} stroke={BONE_DARK} strokeWidth={2.5 - k * 0.08} />
          <path d={d} stroke={bone} strokeWidth={1.8 - k * 0.08} />
          <path d={d} stroke="#FFFFFF" strokeWidth={0.4} opacity={0.4} transform="translate(0 -.5)" />
          <path d={cart} stroke={BONE_DARK} strokeWidth={1.9} opacity={0.7} />
          <path d={cart} stroke="#D8DCD0" strokeWidth={1.3} />
        </g>
      ))}
      <path d={STERNUM} fill={bone} stroke={BONE_DARK} strokeWidth={0.4} />
      <path d={MANUBRIUM_JOINT} stroke={BONE_SHADE} strokeWidth={0.4} />
      <path d={XIPHOID} fill={bone} stroke={BONE_DARK} strokeWidth={0.3} />
      <path d="M376 104V120" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.4} />
      {s >= 2 && <path d={CLAVICLE_BONE} fill={bone} stroke={BONE_DARK} strokeWidth={0.4} />}
      {s >= 2 && <path d={ACROMION} fill={bone} stroke={BONE_DARK} strokeWidth={0.35} />}
      {/* A 25% a costela de baixo partida, com as lascas. */}
      {s >= 3 && (
        <g>
          <path d="M391 123.4L393.4 124.6L392.6 127L390.2 125.8Z" fill="#1E1410" />
          <path d="M390.6 123.6l.6 -.8l.4 .9M393 124.8l.8 -.4l-.1 .9" fill="none" stroke={bone} strokeWidth={0.4} />
        </g>
      )}
      {s >= 3 && <Mold spots={RIB_MOLD} size={0.3} />}
      {/* Terra e bolor grudados no osso. */}
      <path d={blob([396, 122], 4, 2, 1501, 0.5)} fill={censored ? BONE_SHADE : SOIL} opacity={0.35} />
      <path d="M371 92H404L406 132H368Z" fill={def.url('hone-cavity')} />
    </g>
  )
}

// Kimono de cima, que a moça deixa escorregar do ombro de cá (slip, de 0 a 1). O kimono está cruzado com o lado direito
// por cima, como a mortalha (os vivos cruzam o esquerdo por cima): a aba de cima desce do lado de lá do pescoço até a
// cintura do lado de cá. A aba de baixo, a de cá, aparece à direita dessa borda, entre ela e o braço; ao escorregar, a
// gola dela desce pelo braço e só fica uma tira sob o seio, e a borda da aba de cima recua para o meio do peito.
const NAPE: Pt = [370, 89]
const topEdge = (p: number, shift = 0) => {
  const a: Pt = [393 - 13 * p + shift, 127.4]
  const c: Pt = [378 - 3 * p + shift * 0.5, 104]
  return [NAPE, c, a] as [Pt, Pt, Pt]
}
const panels = (p: number, under: number, shift = 0) => {
  const [n, c, a] = topEdge(p, shift)
  const meet = quad(n, c, a, 0.32 + 0.6 * under)
  const neck: Pt = mixPt([387.6 + shift, 89], [405 + shift, 120], under)
  const shoulder: Pt = mixPt([400 + shift, 99], [405.4 + shift, 123], under)
  const side: Pt = mixPt([404 + shift, 112], [405 + shift, 125.6], under)
  const curl: Pt = add(mixPt(meet, neck, 0.5), [4 * under, -3 + 5 * under])
  return {
    top: `M${pt(n)}Q${pt(c)} ${pt(a)}L355 127.4C352.6 120 351.2 112 351.6 107C352 102 354 99.4 357 98.4C362 96.6 367 93.6 ${pt(n)}Z`,
    under: `M${pt(meet)}Q${pt(curl)} ${pt(neck)}C${pt(add(neck, [4, 1]))} ${pt(add(shoulder, [-2, -2]))} ${pt(shoulder)}L${pt(side)}L401 127.4L${pt(a)}Q${pt(mixPt(c, a, 0.5))} ${pt(meet)}Z`,
    // As golas: a borda de cima de cada aba, para a faixa da gola e o han-eri bordado por dentro dela.
    topCollar: `M${pt(n)}Q${pt(c)} ${pt(a)}`,
    underCollar: `M${pt(meet)}Q${pt(curl)} ${pt(neck)}C${pt(add(neck, [4, 1]))} ${pt(add(shoulder, [-2, -2]))} ${pt(shoulder)}`,
  }
}
type Panels = ReturnType<typeof panels>
// Quadros da isca: o kimono e o juban escorregam juntos. Censurada, o juban só desce do ombro e a aba de cima dele fica no
// lugar, cobrindo o seio com o crepe vermelho.
const LURE_KIMONO = LURE_SLIP.map((p) => panels(p, p))
const LURE_JUBAN = LURE_SLIP.map((p) => panels(p * 0.94, p * 0.9, 2.4))
const LURE_JUBAN_CENSORED = LURE_SLIP.map((p) => panels(0, Math.min(p, 0.26), 2.4))
const CLOSED = { kimono: panels(0, 0), juban: panels(0, 0, 2.4) }
const BARED = { kimono: panels(1, 1), juban: panels(0.94, 0.9, 2.4) }
// Bordado do han-eri (a gola do juban): pontinhos dourados e brancos que seguem a gola.
const HANERI_DASH = '0.6 1.4'

/**
 * Motivos das sete flores do outono (aki no nanakusa) tingidas no furisode, cada um em volta de 0, 0 numa escala de cerca
 * de 10: hagi (trevo-de-arbusto, ramo arqueado de folhas em trio e flores de ervilha magenta), kikyō (campânula de cinco
 * pontas, com o botão em balão), ominaeshi (cachos achatados de florinhas amarelas no alto da haste), susuki (folhas em
 * arco e o penacho prateado), nadeshiko (pétalas rosadas de borda franjada), kuzu (folhas largas em trio e a espiga roxa)
 * e fujibakama (tufos de flores lilás felpudas).
 */
type Motif = 'hagi' | 'kikyo' | 'ominaeshi' | 'susuki' | 'nadeshiko' | 'kuzu' | 'fujibakama'
const leaf = (at: Pt, len: number, a: number, w = 0.42) => {
  const tip = add(at, polar(len, a))
  const [l, r] = [add(mixPt(at, tip, 0.5), polar(len * w, a - 90)), add(mixPt(at, tip, 0.5), polar(len * w, a + 90))]
  return `M${pt(at)}Q${pt(l)} ${pt(tip)}Q${pt(r)} ${pt(at)}Z`
}
const HAGI_STEM = 'M-12 8C-6 -2 2 -8 14 -8'
const HAGI_LEAVES = [[-8, 2, -150], [-4, -2, -40], [2, -5, -150], [6, -6, -30], [10, -7.4, 200]].map(([x, y, a]) => [leaf([x, y], 3.2, a), leaf([x, y], 3.2, a + 60), leaf([x, y], 3.2, a - 60)].join('')).join('')
const HAGI_FLOWERS: Pt[] = [[-10, 4], [-6, 0.4], [-1, -4], [3.4, -6.4], [8, -7.6], [12, -8.4], [-2, -1.6], [5, -4]]
const KIKYO = Array.from({ length: 5 }, (_, k) => {
  const a = k * 72 - 90
  return `M0 0L${pt(polar(2.6, a - 26))}Q${pt(polar(5.4, a - 10))} ${pt(polar(5.8, a))}Q${pt(polar(5.4, a + 10))} ${pt(polar(2.6, a + 26))}Z`
}).join('')
const KIKYO_VEINS = Array.from({ length: 5 }, (_, k) => `M0 0L${pt(polar(4.6, k * 72 - 90))}`).join('')
const OMINAESHI: Pt[] = Array.from({ length: 22 }, (_, k): Pt => [(noise(k + 600) - 0.5) * 10, -10 + (noise(k + 620) - 0.5) * 3 - Math.abs(noise(k + 600) - 0.5) * -2])
const SUSUKI_BLADES = 'M0 10C-2 2 -6 -6 -12 -10M0 10C1 2 4 -4 10 -8M0 10C0 4 -1 -2 -3 -8'
const SUSUKI_PLUME = Array.from({ length: 9 }, (_, k) => `M${num(-3 + k * 0.3)} ${num(-8 - k * 0.9)}q${num(2 + noise(k + 640) * 2)} ${num(-1 - noise(k + 650))} ${num(4 + noise(k + 660) * 2)} ${num(1 + noise(k + 670) * 2)}`).join('')
const NADESHIKO = Array.from({ length: 5 }, (_, k) => {
  const a = k * 72 - 90
  const fringe = Array.from({ length: 4 }, (_, j) => `L${pt(polar(4.6 + (j % 2) * 1, a - 18 + j * 12))}`).join('')
  return `M0 0L${pt(polar(2, a - 20))}${fringe}L${pt(polar(2, a + 20))}Z`
}).join('')
const KUZU_LEAVES = [leaf([0, 0], 7, -120, 0.55), leaf([0, 0], 7.4, -60, 0.55), leaf([0, 0], 6, 10, 0.55)].join('')
const KUZU_SPIKE: Pt[] = Array.from({ length: 8 }, (_, k): Pt => [3 + (k % 2) * 1.4, -2 - k * 1.5])
const FUJIBAKAMA: Pt[] = Array.from({ length: 16 }, (_, k): Pt => [(noise(k + 700) - 0.5) * 8, -6 + (noise(k + 720) - 0.5) * 4])

function AkiKusa({ kind, at: [x, y], size = 1, turn = 0, fade }: { kind: Motif; at: Pt; size?: number; turn?: number; fade: number }) {
  const ink = shade('#4A6A52', 1 - fade * 0.25)
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} opacity={1 - fade * 0.35}>
      {kind === 'hagi' && (
        <g>
          <path d={HAGI_STEM} fill="none" stroke={ink} strokeWidth={0.5} />
          <path d={HAGI_LEAVES} fill="#6E9A6A" opacity={0.9} />
          {HAGI_FLOWERS.map(([fx, fy]) => <ellipse key={fx} cx={fx} cy={fy + 1.4} rx="1" ry="0.7" fill="#B8407A" transform={`rotate(30 ${fx} ${fy + 1.4})`} />)}
        </g>
      )}
      {kind === 'kikyo' && (
        <g>
          <path d="M0 4V12" stroke={ink} strokeWidth={0.5} />
          <path d={KIKYO} fill="#5A5AB0" stroke="#34346E" strokeWidth={0.25} />
          <path d={KIKYO_VEINS} stroke="#C8C8F0" strokeWidth={0.25} opacity={0.8} />
          <circle r="0.8" fill="#F0F0FA" />
          <path d="M6 6C4 3 6 0.4 8 0.6C10 1 10.6 4 8.4 6Z" fill="#7070C0" stroke="#34346E" strokeWidth={0.2} />
        </g>
      )}
      {kind === 'ominaeshi' && (
        <g>
          <path d="M0 10V-9M-4 -9L0 -4L4 -9" fill="none" stroke={ink} strokeWidth={0.45} />
          {OMINAESHI.map(([fx, fy], k) => <circle key={k} cx={fx} cy={fy} r="0.7" fill={k % 3 ? '#E8C83A' : '#C8A020'} />)}
        </g>
      )}
      {kind === 'susuki' && (
        <g fill="none" strokeLinecap="round">
          <path d={SUSUKI_BLADES} stroke="#7A9A80" strokeWidth={0.6} />
          <path d={SUSUKI_PLUME} stroke="#E8E2D2" strokeWidth={0.45} />
          <path d="M-3 -8C-1 -14 2 -18 6 -20" stroke="#C8BEA8" strokeWidth={0.4} />
        </g>
      )}
      {kind === 'nadeshiko' && (
        <g>
          <path d="M0 2V11M0 7L-3 4" fill="none" stroke={ink} strokeWidth={0.45} />
          <path d={NADESHIKO} fill="#F0A0B8" stroke="#C0607A" strokeWidth={0.2} />
          <circle r="1" fill="#C0406A" />
        </g>
      )}
      {kind === 'kuzu' && (
        <g>
          <path d={KUZU_LEAVES} fill="#5E8A5A" stroke={ink} strokeWidth={0.25} />
          <path d="M0 0L3 -1M0 0L-3 -6" stroke={ink} strokeWidth={0.3} />
          {KUZU_SPIKE.map(([fx, fy]) => <ellipse key={fy} cx={fx} cy={fy} rx="1" ry="0.7" fill="#9A3A8A" />)}
        </g>
      )}
      {kind === 'fujibakama' && (
        <g>
          <path d="M0 8V-4M0 2L-4 -2M0 0L4 -3" fill="none" stroke={ink} strokeWidth={0.4} />
          {FUJIBAKAMA.map(([fx, fy], k) => <circle key={k} cx={fx} cy={fy} r={num(0.9 + noise(k + 740) * 0.5)} fill="#C8A8D8" opacity={0.85} />)}
        </g>
      )}
    </g>
  )
}
// Onde cada motivo cai na saia do kimono (o tingimento corre sem quebra pelas costuras, eba-moyō, mais denso para a barra).
const SKIRT_MOTIFS: [Motif, number, number, number, number][] = [
  ['susuki', 362, 270, 1.2, -6], ['kikyo', 372, 262, 0.9, 0], ['hagi', 392, 248, 1.3, -10], ['nadeshiko', 366, 214, 0.8, 0],
  ['ominaeshi', 398, 206, 0.9, 4], ['kuzu', 358, 238, 0.9, -20], ['fujibakama', 388, 282, 0.9, 0], ['kikyo', 396, 274, 0.7, 20],
  ['hagi', 370, 186, 0.9, 10], ['nadeshiko', 384, 228, 0.7, 0], ['susuki', 402, 284, 0.9, 10],
]
const UPPER_MOTIFS: [Motif, number, number, number, number][] = [['hagi', 360, 114, 0.7, 20], ['kikyo', 368, 122, 0.5, 0]]
const SLEEVE_MOTIFS: [Motif, Pt, number, number][] = [['hagi', [-2, 40], 0.9, 70], ['kikyo', [2, 58], 0.8, 0], ['nadeshiko', [-3, 70], 0.7, 0], ['susuki', [3, 26], 0.8, -10]]
// Faixas de névoa dourada (suyari-gasumi) que atravessam a estampa, como no yūzen.
const MIST_BANDS = ['M352 176C362 172 374 174 384 170C392 168 400 170 406 168L406 174C398 176 390 174 382 177C372 180 362 178 352 181Z', 'M352 230C364 226 378 229 390 225C396 223 402 224 406 223L406 229C398 231 390 230 382 233C370 236 360 234 352 236Z']

// Saia do kimono, do obi à barra: o quadril estreito de quem anda de joelhos juntos, o joelho de cá adiantado e a barra
// que se abre de leve sobre o pé. O degradê escurece para o índigo da barra (bokashi).
const SKIRT = 'M355.6 150C353.4 160 352 172 351.6 186C351.2 202 352.4 216 354.4 230C356.2 244 356.4 258 354.4 272C353.4 279 352 284 350.6 289H406.4C405.2 284 404.4 278 404 270C403 256 402.8 242 403.4 226C404 210 404.4 192 403.4 176C402.6 166 401 157 399.6 150Z'
const OKUMI = 'M394 150.6C395 186 396 232 399 289'
const TSUMA = 'M396.6 274C398.6 280 400.6 285 403.4 289L399 289C397.4 284 396.6 279 396.6 274Z'
const FUKI = 'M350.6 289C366 291 390 291 406.4 289'
const SKIRT_FOLDS = 'M362 158C361 190 362 222 360 260M380 160C382 196 382 236 384 280M398 160C398.4 200 398 244 400 282M356 196C358 210 360 220 362 232'
const OHASHORI = 'M355.6 150H399.6L400.4 158.6C386 160.4 368 160.4 354.6 158.6Z'
const OBI = 'M355.4 126.6C370 128.6 386 128.6 400.6 126.4L400 150.4C386 152 370 152 355.6 150.2Z'
const OBIAGE = 'M357 126.9C370 128.9 386 128.9 399.6 126.7L399.8 124.6C386 126.8 370 126.8 357.4 124.8Z'
const OBIJIME = 'M355.4 139.6C370 141.6 386 141.6 400.6 139.4'
const OBI_KIKKO = Array.from({ length: 4 }, (_, r) => Array.from({ length: 9 }, (_, c) => {
  const [x, y] = [358 + c * 5 + (r % 2) * 2.5, 129.6 + r * 5.6]
  return `M${num(x - 2)} ${num(y)}l1 -1.7h2l1 1.7l-1 1.7h-2Z`
}).join('')).join('')
const OBI_ROUNDELS: Pt[] = [[364, 135], [382, 145], [394, 133]]
// Musubi da fukura-suzume (pardal estufado) nas costas: só a asa de cima e a de baixo que passam da silhueta à direita,
// cada uma em três pregas de leque que saem do nó, com o medalhão de peônia na de cima.
const WING_UP = 'M399 124C404 116 414 112 422 114C428 116 430 122 427 128C424 133 416 135 408 134C404 133 401 131 399 130Z'
const WING_DOWN = 'M400 140C406 136 416 136 423 140C429 144 430 152 426 157C421 161 412 160 405 156C402 153 400 149 400 146Z'
const WING_PLEATS = 'M401 129C408 124 416 120 425 119M402 132C410 129 418 127 427 126M402 143C410 142 418 143 427 147M402 148C409 149 417 152 424 156'
const WING_LIGHT = 'M404 120C410 116 416 115 421 116M405 139C411 138 417 139 421 141'
const WING_KNOT = 'M397.6 132C401.6 131 405 133 405 136.6C405 140 402 142 397.6 141.4Z'

function ObiBow({ s, lure }: { s: number; lure: boolean }) {
  const c = OBI_SILK[lure ? 0 : s]
  // Fora da isca o laço afrouxa e as asas caem.
  return (
    <g stroke="#5A4214" strokeWidth={0.45} transform={`rotate(${!lure && s >= 2 ? s * 6 : 0} 400 137) translate(400 137) scale(.62) translate(-400 -137)`}>
      <path d={WING_DOWN} fill={shade(c, 0.84)} />
      <path d={WING_UP} fill={c} />
      <path d={WING_PLEATS} fill="none" strokeWidth={0.35} opacity={0.6} />
      <path d={WING_LIGHT} fill="none" stroke="#FFF2C0" strokeWidth={0.5} strokeLinecap="round" opacity={0.45} />
      <circle cx="416" cy="123" r="3.2" fill={OBI_RED} strokeWidth={0.3} />
      <Peony at={[416, 123]} r={2.1} tint={lure ? 0 : s >= 2 ? 1 : 0} />
      <path d={WING_KNOT} fill={shade(c, 0.72)} />
    </g>
  )
}
// Rasgos da saia por faixa (≥50%): a canela de cá aparece pela barra rasgada; a 25%, o quadril de cá e a canela de lá.
const SKIRT_TEAR_CORNERS: Pt[][] = [
  [[382, 240], [394, 236], [402, 248], [404, 266], [402, 289], [380, 289], [378, 262]],
  [[384, 164], [398, 160], [404, 176], [402, 196], [390, 200], [382, 186]],
  [[354, 256], [366, 252], [370, 270], [368, 289], [352, 289], [355, 272]],
]
const SKIRT_TEARS = SKIRT_TEAR_CORNERS.map((c, k) => torn(c, 1700 + k * 40, 1.6))
// Manchas de terra da cova na barra e na frente (desde que ela se revela) e respingos de lama.
const SKIRT_SOIL: [number, number, number, number][] = [[372, 284, 16, 4], [396, 280, 8, 6], [360, 262, 6, 9], [388, 210, 5, 4], [366, 150, 4, 3]]

// Pernas por baixo da saia, que aparecem pelos rasgos: o fêmur com a cabeça no quadril, a patela, a tíbia e a fíbula.
// Sem censura ainda há tiras de músculo seco grudadas nelas.
const NEAR_LEG = { hip: [394, 172] as Pt, knee: [389, 223] as Pt, ankle: [388, 286] as Pt }
const FAR_LEG = { hip: [368, 174] as Pt, knee: [363, 225] as Pt, ankle: [366, 288] as Pt }
const ILIUM = 'M380 158C388 154 398 154 404 160C406 166 404 172 400 176C396 174 390 174 386 176C382 172 379 166 380 158Z'
function LegBones({ leg, bone, censored }: { leg: typeof NEAR_LEG; bone: string; censored: boolean }) {
  const { hip, knee, ankle } = leg
  const fibula = [add(knee, [4, 3]), add(ankle, [3.4, -3])] as [Pt, Pt]
  return (
    <g>
      <path d={capsule(fibula[0], fibula[1], 1.1, 1)} fill={shade(bone, 0.86)} stroke={BONE_DARK} strokeWidth={0.4} />
      <path d={taper(hip, knee, 3, 2.4)} fill={bone} stroke={BONE_DARK} strokeWidth={0.5} />
      <circle cx={hip[0]} cy={hip[1]} r="3.6" fill={bone} stroke={BONE_DARK} strokeWidth={0.5} />
      <path d={capsule(add(knee, [0, 2]), ankle, 2.6, 1.9)} fill={bone} stroke={BONE_DARK} strokeWidth={0.5} />
      {/* Côndilos do joelho e a patela solta na frente dele; a crista da tíbia com a luz. */}
      <ellipse cx={knee[0]} cy={knee[1] + 0.6} rx="4" ry="2.6" fill={bone} stroke={BONE_DARK} strokeWidth={0.5} />
      <ellipse cx={knee[0] - 3} cy={knee[1] - 1} rx="1.8" ry="2.4" fill={bone} stroke={BONE_DARK} strokeWidth={0.45} />
      <path d={`M${pt(add(knee, [-1.6, 4]))}L${pt(add(ankle, [-1.2, -4]))}`} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.45} />
      <ellipse cx={ankle[0] - 1} cy={ankle[1]} rx="2.4" ry="1.6" fill={bone} stroke={BONE_DARK} strokeWidth={0.4} />
      {!censored && (
        <g fill="none" strokeLinecap="round">
          <path d={`M${pt(add(knee, [2, 6]))}C${pt(add(knee, [4, 20]))} ${pt(add(ankle, [3, -30]))} ${pt(add(ankle, [2, -12]))}`} stroke={RAW[0]} strokeWidth={1.6} opacity={0.8} />
          <path d={`M${pt(add(knee, [2, 6]))}C${pt(add(knee, [4, 20]))} ${pt(add(ankle, [3, -30]))} ${pt(add(ankle, [2, -12]))}`} stroke={RAW[1]} strokeWidth={0.6} opacity={0.8} />
          <path d={`M${pt(add(knee, [-2, 4]))}Q${pt(add(knee, [-5, 10]))} ${pt(add(knee, [-3, 16]))}`} stroke="#8A6A50" strokeWidth={0.5} />
        </g>
      )}
    </g>
  )
}

// Pés nos koma-geta de laca preta e hanao de veludo vermelho: o de cá à frente, o de lá atrás, ambos virados para a
// esquerda. Na isca, de carne (dedos, unhas, o arco e o tornozelo); fora dela, a partir de 75%, os ossos do pé: o
// calcâneo, o tálus, os metatarsos em leque e as falanges, ainda presos no hanao.
type FootSpec = { heel: Pt; toe: Pt; board: Pt[]; teeth: number[] }
const NEAR_FOOT: FootSpec = { heel: [392, 289.6], toe: [368, 291], board: [[366, 291.6], [394, 291.4]], teeth: [370, 389] }
const FAR_FOOT: FootSpec = { heel: [370, 291.4], toe: [347, 293], board: [[345, 293.4], [372, 293.2]], teeth: [349, 367] }
const footSkin = ({ heel, toe }: FootSpec) => `M${pt(add(heel, [0, 1.4]))}C${pt(add(heel, [-6, 2]))} ${pt(add(toe, [6, 1]))} ${pt(add(toe, [0, 0.8]))}C${pt(add(toe, [-2, 0.4]))} ${pt(add(toe, [-2, -2.4]))} ${pt(add(toe, [0.6, -2.8]))}C${pt(add(toe, [6, -3.4]))} ${pt(add(heel, [-8, -6]))} ${pt(add(heel, [-3, -6.4]))}C${pt(add(heel, [0, -6]))} ${pt(add(heel, [1.4, -2]))} ${pt(add(heel, [0, 1.4]))}Z`
const footToes = ({ toe }: FootSpec) => Array.from({ length: 5 }, (_, k) => add(toe, [1.4 + k * 1.7, -2.2 + k * 0.3]))
function Foot({ spec, skin, bony, bone, censored }: { spec: FootSpec; skin: string; bony: boolean; bone: string; censored: boolean }) {
  const { heel, toe, board, teeth } = spec
  const toes = footToes(spec)
  const [b0, b1] = board
  return (
    <g>
      {/* Geta: a tábua com a borda clara de madeira, os dois dentes e o hanao. */}
      {teeth.map((x) => <path key={x} d={`M${x - 1.6} ${num(b0[1] + 2.2)}h3.2l-.3 ${num(298 - b0[1] - 2.2)}h-2.6Z`} fill="#1A1416" stroke="#000000" strokeWidth={0.3} />)}
      <path d={`M${pt(b0)}L${pt(b1)}L${pt(add(b1, [0, 2.4]))}L${pt(add(b0, [0, 2.6]))}Z`} fill="#1E1618" stroke="#000000" strokeWidth={0.3} />
      <path d={`M${pt(add(b0, [0, 2.4]))}L${pt(add(b1, [0, 2.2]))}`} stroke="#C8A070" strokeWidth={0.5} opacity={0.6} />
      <path d={`M${pt(add(b0, [0.6, 0.3]))}L${pt(add(b1, [-0.6, 0.2]))}`} stroke="#5A4A50" strokeWidth={0.3} opacity={0.6} />
      {bony ? (
        <g>
          <path d={blob(add(heel, [-1, -1.6]), 3, 2.2, 1801, 0.2)} fill={bone} stroke={BONE_DARK} strokeWidth={0.4} />
          <path d={blob(add(heel, [-4.6, -4.4]), 2.4, 1.8, 1803, 0.2)} fill={bone} stroke={BONE_DARK} strokeWidth={0.4} />
          {toes.map((t, k) => (
            <g key={k}>
              <path d={capsule(add(heel, [-6 - k * 0.4, -3.4 + k * 0.5]), add(t, [3.4, 0.6]), 0.7, 0.55)} fill={bone} stroke={BONE_DARK} strokeWidth={0.3} />
              <path d={capsule(add(t, [3.4, 0.6]), t, 0.5, 0.36)} fill={bone} stroke={BONE_DARK} strokeWidth={0.3} />
              <circle cx={t[0] + 3.4} cy={t[1] + 0.6} r="0.6" fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />
            </g>
          ))}
          {!censored && <path d={`M${pt(add(heel, [-2, -5]))}C${pt(add(heel, [-8, -4]))} ${pt(add(toe, [8, -3]))} ${pt(add(toe, [4, -2.4]))}`} fill="none" stroke={RAW[0]} strokeWidth={0.8} opacity={0.7} />}
        </g>
      ) : (
        <g>
          <path d={footSkin(spec)} fill={skin} stroke={shade(skin, 0.62)} strokeWidth={0.35} />
          {toes.map(([x, y], k) => (
            <g key={k}>
              <path d={`M${num(x + 0.9)} ${num(y - 0.3)}v${num(1.8 - k * 0.1)}`} stroke={shade(skin, 0.7)} strokeWidth={0.2} opacity={0.6} />
              {k < 3 && <ellipse cx={x - 0.2} cy={y - 0.1} rx={k === 0 ? 0.8 : 0.5} ry="0.4" fill="#F4DCD8" stroke={shade(skin, 0.6)} strokeWidth={0.15} />}
            </g>
          ))}
          <path d={`M${pt(add(heel, [-2, -5.6]))}C${pt(add(heel, [-8, -5]))} ${pt(add(toe, [8, -3.4]))} ${pt(add(toe, [3, -2.8]))}`} fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.4} />
          <ellipse cx={heel[0] - 2} cy={heel[1] - 5.4} rx="1.2" ry="0.8" fill={shade(skin, 0.8)} opacity={0.5} />
        </g>
      )}
      {/* Hanao: a tira presa entre o dedão e o segundo dedo, que abre em V para os lados da tábua. */}
      <path d={`M${pt(add(toe, [2.2, -1.6]))}Q${pt(add(toe, [6, -5]))} ${pt(add(heel, [-9, -4]))}M${pt(add(toe, [2.2, -1.6]))}Q${pt(add(toe, [7, -1]))} ${pt(add(heel, [-8, -0.4]))}`} fill="none" stroke="#9E1E2C" strokeWidth={1.1} strokeLinecap="round" />
      <path d={`M${pt(add(toe, [2.2, -1.6]))}Q${pt(add(toe, [6, -5]))} ${pt(add(heel, [-9, -4]))}`} fill="none" stroke="#E06070" strokeWidth={0.3} opacity={0.6} />
      <circle cx={toe[0] + 2.2} cy={toe[1] - 1.2} r="0.5" fill="#6E0E1C" />
    </g>
  )
}

// Unhas com tsuma-beni (o vermelho que as moças de Edo passavam nas unhas), giradas com a última falange.
function Nails({ tips, tone, rouge }: { tips: { at: Pt; turn: number }[]; tone: string; rouge: boolean }) {
  return (
    <g>
      {tips.map(({ at: [x, y], turn }, k) => (
        <g key={k} transform={`rotate(${num(turn)} ${num(x)} ${num(y)})`}>
          <ellipse cx={x - 0.5} cy={y} rx={k === 4 ? 0.9 : 0.75} ry={k === 4 ? 0.62 : 0.5} fill={rouge ? '#E89098' : '#D8D0D4'} stroke={tone} strokeWidth={0.12} strokeOpacity={0.6} />
          <ellipse cx={x - 0.7} cy={y - 0.15} rx="0.3" ry="0.12" fill="#FFFFFF" opacity={0.7} />
        </g>
      ))}
    </g>
  )
}

/**
 * Mão de carne no espaço da mão (pulso em 0, 0, dedos para +x): o polegar por trás, a palma com o monte do polegar, os
 * dedos com as dobras das juntas, a luz nos nós e as unhas. Na moça, as pontas coradas e o tsuma-beni.
 */
function FleshHand({ grip, skin, lure }: { grip: Grip; skin: string; lure: boolean }) {
  const def = useDef()
  const h = useMemo(() => handShapes(grip), [grip])
  const tone = shade(skin, 0.64)
  return (
    <g>
      <path d={h.thumb} fill={skin} stroke={tone} strokeWidth={0.3} strokeOpacity={0.7} />
      <path d={h.palm} fill={skin} stroke={tone} strokeWidth={0.3} strokeOpacity={0.7} />
      <path d={h.fingers} fill={skin} stroke={tone} strokeWidth={0.3} strokeOpacity={0.7} />
      <path d={h.palm} fill={def.url('hone-limb')} />
      <path d="M1.4 2.6C3.6 3.4 6 3.4 8 2.6" fill="none" stroke={tone} strokeWidth={0.3} opacity={0.5} />
      <path d="M1 -2.4C4 -2.8 7 -2.8 9.4 -2.4" fill="none" stroke="#FFFFFF" strokeWidth={0.35} opacity={0.4} />
      {h.knuckles.map(([x, y]) => <path key={y} d={`M${num(x - 0.3)} ${num(y - 0.7)}q.5 .7 0 1.4`} fill="none" stroke={tone} strokeWidth={0.2} opacity={0.6} />)}
      {h.joints.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.18" fill={tone} opacity={0.45} />)}
      {lure && h.tips.map(({ at: [x, y] }, k) => <circle key={k} cx={x - 0.6} cy={y} r="0.9" fill={def.url('hone-blush')} />)}
      <Nails tips={h.tips} tone={tone} rouge={lure} />
    </g>
  )
}

// Mão de osso no espaço da mão, com o mesmo esqueleto da de carne; sem censura, com farrapos de pele e tendões secos
// presos ao pulso e às juntas.
function BoneHand({ grip, bone, censored }: { grip: Grip; bone: string; censored: boolean }) {
  const h = useMemo(() => boneHand(grip), [grip])
  return (
    <g>
      {h.thumbBones.map((d) => <path key={d} d={d} fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />)}
      {h.carpals.map(([[x, y], r], k) => <ellipse key={k} cx={x} cy={y} rx={r} ry={r * 0.8} fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />)}
      {h.metacarpals.map(({ d }) => <path key={d} d={d} fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />)}
      {h.phalanges.map((d) => <path key={d} d={d} fill={bone} stroke={BONE_DARK} strokeWidth={0.22} />)}
      {h.heads.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.55" fill={bone} stroke={BONE_DARK} strokeWidth={0.2} />)}
      {/* O rádio e a ulna chegando ao pulso. */}
      <path d={capsule([-6, -1], [0.4, -1.2], 0.9, 1.1) + capsule([-6, 1.6], [0.2, 1.4], 0.8, 0.9)} fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />
      {!censored && (
        <g fill="none" strokeLinecap="round">
          <path d="M-3 -2.6C-1 -3.6 1 -2.8 2 -3.6M-3 2.8C-1 3.6 1 2.6 2.4 3.6" stroke={RAW[0]} strokeWidth={0.9} />
          <path d="M-2.4 -2.2C0 -2.8 1.6 -2 2.6 -2.6" stroke={RAW[1]} strokeWidth={0.4} />
          <path d="M3.6 -1.4C6 -1.8 8 -1.6 9.6 -2M3.6 1C6 1.2 8 1.6 9.4 1.6" stroke="#8A6A50" strokeWidth={0.25} opacity={0.8} />
        </g>
      )}
    </g>
  )
}

/**
 * Braço com manga de furisode, em quadros (frames, com SMIL em dur) ou parado (um quadro): a cortina da manga atrás, com
 * o forro vermelho, as dobras e os motivos de outono que andam com o cotovelo; o antebraço nu, o punho do juban, o tubo
 * da manga sobre o braço e a mão (de carne ou de osso). id separa os recortes de cada braço.
 */
function Arm({ frames, dur, skin, kimono, juban, grip, bony, bone, lure, censored, id, fade, children, wrist, wristBack }: {
  frames: ArmArt[]
  dur: string
  skin: string
  kimono: string
  juban: string
  grip: Grip
  bony: boolean
  bone: string
  lure: boolean
  censored: boolean
  id: string
  fade: number
  children?: ReactNode
  wrist?: ReactNode
  // O que fica atrás do pulso (as contas do lado de lá do juzu), desenhado antes do antebraço e da mão.
  wristBack?: ReactNode
}) {
  const def = useDef()
  const part = (key: 'curtain' | 'hem' | 'edge' | 'mouth' | 'crease' | 'lining' | 'folds' | 'fore' | 'cuff' | 'sleeve' | 'lower' | 'skin') => frames.map((f) => f[key])
  const [f0] = frames
  const tone = shade(skin, 0.64)
  return (
    <g>
      <clipPath id={def.id(id)}><path d={f0.curtain}>{flow(part('curtain'), dur)}</path></clipPath>
      {/* O contorno da manga vai por baixo de tudo: a cortina e o próprio pano o cobrem onde se emendam. */}
      <path d={f0.edge} fill="none" stroke={KIMONO_EDGE} strokeWidth={1} strokeLinejoin="round">{flow(part('edge'), dur)}</path>
      <path d={f0.curtain} fill={kimono}>{flow(part('curtain'), dur)}</path>
      <g clipPath={def.url(id)}>
        <Follow at={frames.map((f) => f.elbow)} dur={dur}>
          <rect x="-20" y="50" width="40" height="50" fill={def.url('hone-hem')} />
          {SLEEVE_MOTIFS.map(([kind, at, size, turn]) => <AkiKusa key={kind + at[1]} kind={kind} at={at} size={size} turn={turn} fade={fade} />)}
        </Follow>
      </g>
      <path d={f0.hem} fill="none" stroke={KIMONO_EDGE} strokeWidth={0.5}>{flow(part('hem'), dur)}</path>
      <path d={f0.folds} fill="none" stroke={KIMONO_EDGE} strokeWidth={0.5} strokeLinecap="round" opacity={0.25}>{flow(part('folds'), dur)}</path>
      <path d={f0.lining} fill="none" stroke={juban} strokeWidth={1.4} strokeLinecap="round">{flow(part('lining'), dur)}</path>
      {children}
      {/* O ombro e o braço nus, que só aparecem onde a manga escorregou com a gola. */}
      <path d={f0.skin} fill={skin} stroke={tone} strokeWidth={0.35} strokeOpacity={0.6}>{flow(part('skin'), dur)}</path>
      <path d={f0.skin} fill={def.url('hone-limb')}>{flow(part('skin'), dur)}</path>
      <path d={f0.sleeve} fill={kimono}>{flow(part('sleeve'), dur)}</path>
      <path d={f0.sleeve} fill={def.url('hone-limb')} opacity={0.6}>{flow(part('sleeve'), dur)}</path>
      {/* O antebraço de carne; o de osso vai com a mão, que o leva até o pulso. */}
      {!bony && (
        <g>
          <path d={f0.fore} fill={skin} stroke={tone} strokeWidth={0.35} strokeOpacity={0.7}>{flow(part('fore'), dur)}</path>
          <path d={f0.fore} fill={def.url('hone-limb')}>{flow(part('fore'), dur)}</path>
        </g>
      )}
      <g transform={`translate(${f0.hand.at}) rotate(${f0.hand.turn}) scale(1 ${f0.hand.roll})`}>
        {!STILL && frames.length > 1 && <animateTransform attributeName="transform" type="translate" values={frames.map((f) => f.hand.at).join(';')} dur={dur} repeatCount="indefinite" />}
        {!STILL && frames.length > 1 && <animateTransform attributeName="transform" type="rotate" additive="sum" values={frames.map((f) => f.hand.turn).join(';')} dur={dur} repeatCount="indefinite" />}
        {!STILL && frames.length > 1 && <animateTransform attributeName="transform" type="scale" additive="sum" values={frames.map((f) => `1 ${f.hand.roll}`).join(';')} dur={dur} repeatCount="indefinite" />}
        {wristBack}
        {bony ? (
          <g>
            {/* O antebraço inteiro em osso, do punho até onde a manga o esconde. */}
            <path d={capsule([-18, -1.2], [-5, -1], 1.2, 1) + capsule([-18, 1.4], [-5, 1.6], 1, 0.9)} fill={bone} stroke={BONE_DARK} strokeWidth={0.3} />
            <BoneHand grip={grip} bone={bone} censored={censored} />
          </g>
        ) : (
          <FleshHand grip={grip} skin={skin} lure={lure} />
        )}
        {wrist}
      </g>
      <path d={f0.cuff} fill={juban} stroke={JUBAN_DARK} strokeWidth={0.4}>{flow(part('cuff'), dur)}</path>
      <path d={f0.cuff} fill={def.url('hone-kanoko')}>{flow(part('cuff'), dur)}</path>
      <path d={f0.cuff} fill="none" stroke="#F0C0C8" strokeWidth={0.3} strokeDasharray={HANERI_DASH} opacity={0.6}>{flow(part('cuff'), dur)}</path>
      {/* O trecho do cotovelo à boca, de novo por cima: a mesma manga recortada nele, para o degradê não emendar. */}
      <clipPath id={def.id(`${id}-lower`)}><path d={f0.lower}>{flow(part('lower'), dur)}</path></clipPath>
      <g clipPath={def.url(`${id}-lower`)}>
        <path d={f0.sleeve} fill={kimono}>{flow(part('sleeve'), dur)}</path>
        <path d={f0.sleeve} fill={def.url('hone-limb')} opacity={0.6}>{flow(part('sleeve'), dur)}</path>
      </g>
      <path d={f0.crease} fill="none" stroke={KIMONO_EDGE} strokeWidth={0.45} strokeLinecap="round" opacity={0.3}>{flow(part('crease'), dur)}</path>
      <path d={f0.mouth} fill="none" stroke={shade(kimono, 0.55)} strokeWidth={0.9} strokeLinecap="round">{flow(part('mouth'), dur)}</path>
    </g>
  )
}

// Leva o conteúdo (desenhado em volta de 0, 0) pelos pontos de cada quadro.
function Follow({ at, dur, children }: { at: Pt[]; dur: string; children: ReactNode }) {
  return (
    <g transform={`translate(${pt(at[0])})`}>
      {!STILL && at.length > 1 && <animateTransform attributeName="transform" type="translate" values={at.map(pt).join(';')} dur={dur} repeatCount="indefinite" />}
      {children}
    </g>
  )
}

/**
 * Botan-dōrō, a lanterna de peônia que ela carrega toda noite: uma kiriko-dōrō de Obon (o cubo de papel equilibrado numa
 * ponta, armado em laca preta com cantos dourados), coroada pela tampa com a argola, enfeitada com três peônias de seda e
 * as folhas, com a borla vermelha embaixo e as longas tiras de papel recortado (o rabo da kiriko) que o vento balança. Na
 * isca a vela arde amarela; fora dela queima o fogo-fátuo azul, o papel rasga a cada faixa e as tiras se desfiam.
 * Desenhada com o ponto de onde pende em 0, 0.
 */
const KIRIKO = 'M0 8L10 14L10 26L0 32L-10 26L-10 14Z'
const KIRIKO_FACES = ['M0 8L10 14L0 20L-10 14Z', 'M-10 14L0 20L0 32L-10 26Z', 'M10 14L0 20L0 32L10 26Z']
const KIRIKO_EDGES = 'M-10 14L0 20L10 14M0 20V32'
const KASA = 'M-8 8.4L0 3.6L8 8.4L6.4 9.6H-6.4Z'
// Rasgos no papel por faixa (as faces de lá, a esquerda e a de baixo).
const PAPER_RIPS = [torn([[2, 11], [6, 13], [4, 17], [0, 16]], 1901, 0.6), torn([[-8, 18], [-3, 21], [-4, 28], [-8, 25]], 1903, 0.7), torn([[3, 22], [8, 20], [8, 25], [3, 29]], 1905, 0.7)]
// Tiras do rabo: onde nascem na ponta de baixo, comprimento e largura; e quantas sobram por faixa.
const STREAMERS = Array.from({ length: 7 }, (_, k) => ({ x: -6 + k * 2, len: 40 + 10 * noise(k + 2001) - Math.abs(k - 3) * 4, w: 1.6 }))
const STREAMERS_LEFT = [7, 7, 6, 4, 2]
const streamer = (x: number, len: number, w: number, i: number, amp: number, k: number) => {
  const sway = (f: number) => amp * (2.4 * wave(i, 1, k * 0.09 + f * 0.25) + 1.2 * wave(i, 2, k * 0.13))
  const pts = [0, 0.33, 0.66, 1].map((f): Pt => [x * (1 + f * 0.5) + sway(f) * f, 33 + len * f])
  return `M${pt(add(pts[0], [-w / 2, 0]))}C${pt(add(pts[1], [-w / 2, 0]))} ${pt(add(pts[2], [-w / 2, 0]))} ${pt(add(pts[3], [-w / 2, 0]))}L${pt(add(pts[3], [w / 2, 1.4]))}C${pt(add(pts[2], [w / 2, 0]))} ${pt(add(pts[1], [w / 2, 0]))} ${pt(add(pts[0], [w / 2, 0]))}Z`
}
// Recortes em losango nas tiras (o kirigami do rabo), em frações do comprimento.
const CUTS = [0.18, 0.36, 0.54, 0.72]

function Lantern({ lit, s, lure }: { lit: string; s: number; lure: boolean }) {
  const def = useDef()
  const amp = lure ? 1 : AMPLITUDE[s]
  const left = lure ? 7 : STREAMERS_LEFT[s]
  const tails = useMemo(() => STREAMERS.slice(0, left).map(({ x, len, w }, k) => {
    const cut = lure ? len : len * (1 - (7 - left) * 0.05 - noise(k + 2011) * 0.15 * Math.min(s, 3))
    return framesOf(amp, (i) => streamer(x, cut, w, i, amp, k))
  }), [amp, left, lure, s])
  return (
    <g>
      <circle cx="0" cy="20" r="34" fill={def.url('hone-lantern-glow')} className="hone-lantern-halo" />
      <path d="M0 0V4" stroke="#2A1E14" strokeWidth={0.6} />
      <circle cy="3" r="1.2" fill="none" stroke="#C8A050" strokeWidth={0.5} />
      {tails.map((frames, k) => (
        <g key={k}>
          <path d={frames[0]} fill="#F4EEE0" stroke="#B8AC94" strokeWidth={0.2}>{flow(frames, '3.4s')}</path>
          {CUTS.map((f) => {
            const { x, len } = STREAMERS[k]
            return <path key={f} d={`M${num(x * (1 + f * 0.5))} ${num(33 + len * f - 0.8)}l.5 .8l-.5 .8l-.5 -.8Z`} fill={lit} opacity={0.5} className="hone-streamer-cut" style={{ '--k': k } as CSSProperties} />
          })}
        </g>
      ))}
      {/* Borla de seda vermelha na ponta de baixo, com o nó. */}
      <path d="M-1.6 32.4C-2 36 -2.4 40 -2 44H2C2.4 40 2 36 1.6 32.4Z" fill="#B8202E" />
      <path d="M-1.4 36V43M0 36V43.6M1.4 36V43" stroke="#7A0E18" strokeWidth={0.3} />
      <circle cy="33" r="1.4" fill="#D8A040" />
      <path d={KIRIKO} fill="#F6EEDA" />
      {KIRIKO_FACES.map((d, k) => <path key={d} d={d} fill={def.url('hone-paper')} opacity={0.9 - k * 0.15} />)}
      <LanternPainting s={s} lure={lure} />
      <LanternMon />
      <Candle s={s} lure={lure} />
      {lure && <WaxDrips />}
      {/* A chama dentro, que tremula: o halo, o corpo e o miolo branco. */}
      <g className="hone-flame">
        <ellipse cx="0" cy="22" rx="5" ry="6.4" fill={lit} opacity={0.35} />
        <path d="M0 16C2.4 19 2.6 22 1.6 24.6C1 26 -1 26 -1.6 24.6C-2.6 22 -2.2 19 0 16Z" fill={lit} />
        <ellipse cx="0" cy="23.4" rx="0.8" ry="1.4" fill="#FFFFFF" opacity={0.9} />
        {/* A partir de 50% a alma presa aparece na chama: dois olhos e a boca aberta. */}
        {!lure && s >= 2 && (
          <g fill="#0A2A34" opacity={0.55}>
            <circle cx="-0.7" cy="20.4" r="0.32" />
            <circle cx="0.7" cy="20.4" r="0.32" />
            <ellipse cx="0" cy="22" rx="0.4" ry="0.7" />
          </g>
        )}
      </g>
      {!lure && PAPER_RIPS.slice(0, Math.max(0, s)).map((edge, k) => (
        <g key={k}>
          <path d={closedPath(edge)} fill="#120C0A" />
          <path d={closedPath(edge)} fill="none" stroke="#8A7A5A" strokeWidth={0.4} />
          {/* A ponta de papel que levanta do rasgo. */}
          <path d={`M${pt(edge[0])}l1.4 -1.8l.8 1.4Z`} fill="#E8DCC0" stroke="#8A7A5A" strokeWidth={0.2} />
        </g>
      ))}
      {!lure && <DeadMoths s={s} />}
      <path d={KIRIKO} fill="none" stroke="#14100E" strokeWidth={0.9} strokeLinejoin="round" />
      <path d={KIRIKO_EDGES} fill="none" stroke="#14100E" strokeWidth={0.6} />
      {[[0, 8], [10, 14], [10, 26], [0, 32], [-10, 26], [-10, 14], [0, 20]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.8" fill="#D8A84A" />)}
      <path d={KASA} fill="#1A1416" stroke="#D8A84A" strokeWidth={0.4} />
      <path d="M-6 8.6L0 5L6 8.6" fill="none" stroke="#5A4A50" strokeWidth={0.3} />
      {/* As três peônias de seda: no alto e nos cantos de cima, com as folhas recortadas. */}
      {[[-10.4, 13], [10.4, 13]].map(([x, y]) => (
        <path key={x} d={`${leaf([x, y], 5, x < 0 ? 150 : 30, 0.5)}${leaf([x, y], 4.4, x < 0 ? 210 : -30, 0.5)}`} fill="#3E6A3A" stroke="#1E3A1E" strokeWidth={0.2} />
      ))}
      <Peony at={[-10.4, 13]} r={3.6} tint={lure ? 0 : s >= 2 ? 1 : 0} />
      <Peony at={[10.4, 13]} r={3.6} tint={lure ? 0 : s >= 2 ? 1 : 0} />
      <Peony at={[0, 6.4]} r={3} tint={lure ? 0 : s >= 3 ? 1 : 0} />
      {/* As pétalas de fora chamuscadas pelo fogo-fátuo. */}
      {!lure && s >= 2 && <path d="M-12 16q-1 3 1 5M12 16q1 3 -1 5" fill="none" stroke="#3A2A20" strokeWidth={0.3} opacity={0.7} />}
    </g>
  )
}
// Vara de bambu da lanterna, do punho da mão de cá à ponta de onde ela pende, com os nós e a luz.
const POLE: [Pt, Pt] = [[427.6, 146], [451, 112]]
const POLE_NODES = [0.25, 0.55, 0.85].map((u) => mixPt(POLE[0], POLE[1], u))
const HANG = POLE[1]

// Quadros dos braços, calculados uma vez: o de lá nos gestos da isca e estendido para o aluno; o de cá segurando a vara,
// com a manga que escorrega junto com a gola na isca e, sem censura, fica caída fora dela.
const LURE_FRONT = LURE_POSES.map((p) => armShapes(p))
const LURE_BACK = LURE_SLIP.map((p) => armShapes(LURE_HOLD, p))
const REACH_FRONT = [armShapes(REACH)]
const HOLD_BACK = [armShapes(HOLD, 0)]
const BARED_BACK = [armShapes(HOLD, 1)]

/**
 * Juban e kimono de cima em quadros (k e j, de panels): as abas do juban vermelho por baixo, com o han-eri bordado de
 * dourado na gola, e as do kimono por cima, com a sombra, os motivos e a faixa da gola (eri) de cada aba.
 */
function Collar({ kimono, juban, k, j, dur, fade }: { kimono: string; juban: string; k: Panels[]; j: Panels[]; dur: string; fade: number }) {
  const def = useDef()
  const part = (f: Panels[], key: keyof Panels) => f.map((p) => p[key])
  const band = (f: Panels[], key: 'topCollar' | 'underCollar', stroke: string, width: number, extra: object = {}) => (
    <path d={f[0][key]} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" {...extra}>{flow(part(f, key), dur)}</path>
  )
  return (
    <g>
      <path d={j[0].under} fill={juban} stroke={JUBAN_DARK} strokeWidth={0.4}>{flow(part(j, 'under'), dur)}</path>
      <path d={j[0].top} fill={juban} stroke={JUBAN_DARK} strokeWidth={0.4}>{flow(part(j, 'top'), dur)}</path>
      <path d={j[0].under} fill={def.url('hone-kanoko')}>{flow(part(j, 'under'), dur)}</path>
      <path d={j[0].top} fill={def.url('hone-kanoko')}>{flow(part(j, 'top'), dur)}</path>
      {band(j, 'underCollar', '#E8B8C0', 0.5, { strokeDasharray: HANERI_DASH, opacity: 0.7 })}
      {band(j, 'topCollar', '#E8C060', 0.5, { strokeDasharray: HANERI_DASH, opacity: 0.8 })}
      <path d={k[0].under} fill={kimono} stroke={KIMONO_EDGE} strokeWidth={0.5}>{flow(part(k, 'under'), dur)}</path>
      <path d={k[0].under} fill={def.url('hone-kimono-shade')}>{flow(part(k, 'under'), dur)}</path>
      <path d={k[0].top} fill={kimono} stroke={KIMONO_EDGE} strokeWidth={0.5}>{flow(part(k, 'top'), dur)}</path>
      <path d={k[0].top} fill={def.url('hone-kimono-shade')}>{flow(part(k, 'top'), dur)}</path>
      <g clipPath={def.url('hone-top-clip')}>
        {UPPER_MOTIFS.map(([kind, x, y, size, turn]) => <AkiKusa key={kind} kind={kind} at={[x, y]} size={size} turn={turn} fade={fade} />)}
        <path d="M352 112C356 110 362 111 366 109" fill="none" stroke="#F0E2B0" strokeWidth={1.6} opacity={0.3} />
      </g>
      <clipPath id={def.id('hone-top-clip')}><path d={k[0].top}>{flow(part(k, 'top'), dur)}</path></clipPath>
      {/* A gola dobrada do kimono, mais escura, com a luz no vinco. */}
      {band(k, 'underCollar', shade(kimono, 0.8), 2.2)}
      {band(k, 'underCollar', '#FFFFFF', 0.4, { opacity: 0.4 })}
      {band(k, 'topCollar', shade(kimono, 0.8), 2.4)}
      {band(k, 'topCollar', '#FFFFFF', 0.4, { opacity: 0.45 })}
    </g>
  )
}

/**
 * Saia do kimono com a estampa, a névoa dourada, o degradê da barra, as dobras, a aba que cruza na frente (okumi) com a
 * ponta virada (tsuma) mostrando o forro, o rolo vermelho da barra (fuki), a terra da cova e os rasgos de cada faixa, por
 * onde aparecem o forro, o escuro e os ossos das pernas.
 */
function Skirt({ s, lure, kimono, juban, bone, censored, fade }: { s: number; lure: boolean; kimono: string; juban: string; bone: string; censored: boolean; fade: number }) {
  const def = useDef()
  const tears = lure ? [] : SKIRT_TEARS.slice(0, Math.max(0, s - 1))
  return (
    <g>
      {tears.length > 0 && (
        <g>
          {tears.map((edge, k) => <path key={k} d={closedPath(edge)} fill="#120C10" />)}
          <g clipPath={def.url('hone-tears-clip')}>
            <path d={blob([384, 290], 30, 8, 2101, 0.3)} fill={juban} opacity={0.6} />
            <LegBones leg={NEAR_LEG} bone={bone} censored={censored} />
            {s >= 3 && <LegBones leg={FAR_LEG} bone={shade(bone, 0.85)} censored={censored} />}
            {s >= 3 && <Mold spots={LEG_MOLD} size={0.3} />}
            {s >= 3 && (
              <g>
                <path d={ILIUM} fill={bone} stroke={BONE_DARK} strokeWidth={0.5} />
                <path d="M382 162C388 158 396 158 402 162" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.4} />
                <ellipse cx="392" cy="168" rx="2.6" ry="1.8" fill={BONE_DARK} opacity={0.6} />
              </g>
            )}
          </g>
          <clipPath id={def.id('hone-tears-clip')}>{tears.map((edge, k) => <path key={k} d={closedPath(edge)} />)}</clipPath>
        </g>
      )}
      <g mask={tears.length ? def.url('hone-skirt-mask') : undefined}>
        <path d={SKIRT} fill={kimono} stroke={KIMONO_EDGE} strokeWidth={0.6} />
        <g clipPath={def.url('hone-skirt-clip')}>
          <rect x="348" y="190" width="62" height="102" fill={def.url('hone-hem')} />
          {MIST_BANDS.map((d) => <path key={d} d={d} fill="#F2E2A8" opacity={0.35 - fade * 0.15} />)}
          <Ryusui fade={fade} />
          {SKIRT_MOTIFS.map(([kind, x, y, size, turn], k) => <AkiKusa key={k} kind={kind} at={[x, y]} size={size} turn={turn} fade={fade} />)}
          <path d={SKIRT} fill={def.url('hone-kimono-shade')} />
          <path d={SKIRT_FOLDS} fill="none" stroke={KIMONO_EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.22} />
          <path d={OKUMI} fill="none" stroke={KIMONO_EDGE} strokeWidth={0.7} opacity={0.6} />
          <path d={OKUMI} fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.3} transform="translate(-0.8 0)" />
          {!lure && SKIRT_SOIL.slice(0, s + 1).map(([x, y, rx, ry]) => <path key={x} d={blob([x, y], rx, ry, x + y, 0.5)} fill={SOIL} opacity={0.35} />)}
        </g>
        <path d={TSUMA} fill={juban} stroke={JUBAN_DARK} strokeWidth={0.3} />
        <path d={FUKI} fill="none" stroke={juban} strokeWidth={2.2} strokeLinecap="round" />
        <path d={FUKI} fill="none" stroke="#F0A0A8" strokeWidth={0.4} opacity={0.5} transform="translate(0 -.6)" />
      </g>
      <mask id={def.id('hone-skirt-mask')} maskUnits="userSpaceOnUse" x="340" y="140" width="80" height="160">
        <rect x="340" y="140" width="80" height="160" fill="#FFFFFF" />
        {tears.map((edge, k) => <path key={k} d={closedPath(edge)} fill="#000000" />)}
      </mask>
      {/* Fiapos da seda rasgada na borda de cada rasgo. */}
      {tears.map((edge, k) => (
        <g key={k} fill="none" strokeLinecap="round">
          <path d={closedPath(edge)} stroke={shade(kimono, 0.7)} strokeWidth={0.8} />
          <path d={edge.filter((_, i) => i % 3 === 0).map((p, i) => `M${pt(p)}l${num((noise(i + k * 9) - 0.5) * 3)} ${num(1 + noise(i + k * 9 + 1) * 2.4)}`).join('')} stroke={kimono} strokeWidth={0.4} />
        </g>
      ))}
    </g>
  )
}

// Obi de brocado: a faixa com o casco de tartaruga (kikkō) em dourado escuro e os medalhões de peônia, o obiage de shibori
// vermelho por cima, o obijime trançado de vermelho e ouro com o nó na frente, e o ohashori, a dobra do kimono sob o obi.
function Obi({ s, lure }: { s: number; lure: boolean }) {
  const def = useDef()
  const c = OBI_SILK[lure ? 0 : s]
  return (
    <g>
      <path d={OHASHORI} fill={def.url('hone-ohashori')} stroke={KIMONO_EDGE} strokeWidth={0.4} />
      <path d={OBI} fill={c} stroke="#5A4214" strokeWidth={0.5} />
      <g clipPath={def.url('hone-obi-clip')}>
        <path d={OBI_KIKKO} fill="none" stroke={shade(c, 0.7)} strokeWidth={0.35} />
        {OBI_ROUNDELS.map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="3.4" fill={OBI_RED} stroke={shade(c, 0.6)} strokeWidth={0.4} />
            <Peony at={[x, y]} r={2.2} tint={lure ? 0 : s >= 2 ? 1 : 0} />
          </g>
        ))}
        <path d="M355 132C370 134 386 134 401 132" fill="none" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.25} />
        <path d={OBI} fill={def.url('hone-kimono-shade')} />
      </g>
      <clipPath id={def.id('hone-obi-clip')}><path d={OBI} /></clipPath>
      <path d={OBIAGE} fill={OBI_RED} stroke={JUBAN_DARK} strokeWidth={0.3} />
      <path d="M359 126.2h.1M364 126.8h.1M369 127.2h.1M374 127.4h.1M379 127.4h.1M384 127.2h.1M389 126.8h.1M394 126.4h.1" stroke="#F4E0E0" strokeWidth={0.7} strokeLinecap="round" />
      <path d={OBIJIME} fill="none" stroke={OBI_RED} strokeWidth={1.5} />
      <path d={OBIJIME} fill="none" stroke="#E8C060" strokeWidth={0.5} strokeDasharray="0.8 0.8" />
      <path d="M375 140.6C373 139 373 143 375 142.4C377 142 379 140 381 141.2C383 142.4 381 144 379.6 142.6" fill="none" stroke={OBI_RED} strokeWidth={1.3} strokeLinecap="round" />
      {/* Fora da isca o obi afrouxa: a ponta solta pende da cintura de cá a partir de 50%. */}
      {!lure && s >= 2 && <path className="hone-obi-end" d="M399 150C403 162 402 176 405 190L401.6 192.4L399.6 189.6L397.4 192L395.2 189.4C394.4 176 394.6 163 393 151Z" fill={c} stroke="#5A4214" strokeWidth={0.4} />}
    </g>
  )
}

// Marcas que cada acerto do aluno deixa: os caracteres do nenbutsu e da dhāraṇī queimados na seda e no osso, como o
// mantra no Kasha (x, y, caractere, giro), uma a mais por ponto de vida perdido.
const SUTRA_MARKS: [number, number, string, number][] = [
  [372, 236, '南', -8], [390, 196, '無', 6], [362, 182, '阿', -4], [398, 262, '弥', 10], [366, 268, '陀', -12], [384, 170, '仏', 2],
  [356, 212, '雨', -6], [392, 228, '宝', 8], [378, 278, '陀', -2], [400, 182, '羅', 12], [360, 248, '尼', -10], [386, 252, '経', 4],
]
// Moscas que rodeiam a cabeça e o peito descoberto (sem censura): cada uma numa elipse com o seu ritmo.
const FLIES: [Pt, number, number, number][] = [[[384, 70], 16, 8, 2.2], [[392, 110], 12, 7, 1.7], [[376, 58], 20, 10, 2.9], [[400, 124], 9, 6, 1.3]]
// Lascas de pele e de seda que se soltam e caem devagar (as duas versões).
const FLAKES: [Pt, number][] = [[[384, 70], 0], [[388, 118], 1.3], [[362, 104], 2.6], [[396, 160], 3.4], [[372, 220], 4.1], [[400, 240], 5]]

function Fly({ c, rx, ry, dur }: { c: Pt; rx: number; ry: number; dur: number }) {
  if (STILL) return null
  return (
    <g>
      <animateMotion path={`M${num(c[0] + rx)} ${c[1]}a${rx} ${ry} 0 1 0 ${-2 * rx} 0a${rx} ${ry} 0 1 0 ${2 * rx} 0`} dur={`${dur}s`} repeatCount="indefinite" rotate="auto" />
      <ellipse rx="0.9" ry="0.55" fill="#141016" />
      <ellipse className="hone-fly-wing" cx="-0.2" cy="-0.6" rx="0.8" ry="0.4" fill="#C8D0DC" opacity={0.6} />
    </g>
  )
}

// Golpe do aluno, alternado: os caracteres dourados do sutra que voam do lado dele e batem no corpo dela, ou a luz dourada
// do Kaion Nyorai, a imagem que o monge deu a Shinzaburō, que estoura num halo. Ataque dela, alternado: o abraço, com o
// braço de osso que avança, ou a lanterna que balança e solta uma onda de fogo-fátuo para o lado do aluno.
const SUTRA_FLIGHT = [...'南無阿弥陀仏'].map((ch, k) => ({ ch, y: 100 + k * 18, delay: k * 0.06 }))
const KAION_RAYS = Array.from({ length: 16 }, (_, k) => polar(46 + (k % 2) * 16, k * 22.5))
const ONIBI_WAVE: Pt[] = Array.from({ length: 9 }, (_, k): Pt => [-k * 16, (noise(k + 2201) - 0.5) * 24])

function Effects({ lure, flame, bone, censored }: { lure: boolean; flame: string; bone: string; censored: boolean }) {
  const def = useDef()
  if (lure) return null
  return (
    <g>
      <g className="hone-sutra">
        {SUTRA_FLIGHT.map(({ ch, y, delay }) => (
          <text key={ch + y} x="120" y={y} fontSize="13" fontWeight="bold" fill="#F8D870" stroke="#8A5A10" strokeWidth={0.4} style={{ animationDelay: `${delay}s` } as CSSProperties}>{ch}</text>
        ))}
      </g>
      <g className="hone-kaion">
        <circle cx="378" cy="120" r="60" fill={def.url('hone-gold')} />
        <path d={KAION_RAYS.map((p) => `M378 120L${pt(add([378, 120], p))}`).join('')} stroke="#F8E090" strokeWidth={1.2} opacity={0.7} />
        <g transform="translate(378 120)"><Kaion /></g>
      </g>
      <g className="hone-wave">
        {ONIBI_WAVE.map(([dx, dy], k) => (
          <g key={k} transform={`translate(${num(440 + dx)} ${num(150 + dy)})`}>
            <path className="hone-wave-fire" d="M0 6C-5 2 -4 -6 0 -12C1 -6 5 -4 4 2C3.4 5 2 6.4 0 6Z" fill={flame} opacity={0.8} style={{ animationDelay: `${k * 0.04}s` } as CSSProperties} />
          </g>
        ))}
      </g>
      <Grasp bone={bone} flame={flame} censored={censored} />
      <Flare flame={flame} />
      <Scorch />
    </g>
  )
}

/**
 * Derrotada, o esqueleto desaba num monte aos pés de onde estava: o kimono amarrotado com o juban vermelho escapando, o
 * cabelo esparramado na terra, os ossos (a pélvis, os fêmures, as tíbias, as costelas soltas, as mãos), o crânio por
 * cima, deitado de lado, a lanterna tombada com o fogo apagado e a fumaça, as peônias caídas e o kanzashi; dela sobe o
 * hitodama, a alma que enfim vai embora. Cada peça cai com o seu atraso (--i). Sem censura, a mancha escura que ela deixa
 * na terra.
 */
const HEAP_KIMONO = 'M330 296C334 286 344 280 356 279C364 274 376 273 386 276C398 274 410 278 418 284C426 286 432 292 434 297Z'
const HEAP_FOLDS = 'M340 292C350 286 360 284 370 286M378 282C388 280 398 282 408 288M360 294C366 290 374 290 380 292'
const HEAP_JUBAN = 'M352 294C356 288 364 286 370 288C374 292 372 296 368 297Z'
const HEAP_LONG: [Pt, Pt, number][] = [[[344, 286], [372, 280], 2.4], [[378, 288], [408, 282], 2.2], [[392, 292], [424, 290], 2], [[352, 292], [376, 294], 1.8]]
const HEAP_RIBS = Array.from({ length: 6 }, (_, k) => {
  const [x, y] = [370 + k * 6, 280 + (k % 2) * 3]
  return `M${x} ${y}C${x + 4} ${y - 6} ${x + 10} ${y - 6} ${x + 12} ${y - 1}`
})
const HEAP_HAIR = lock([[352, 282], [330, 288], [312, 292], [292, 296]], 6, 10, 7, 2301)
const SKULL_REST = 'translate(388 276) rotate(-24) scale(.62) translate(-350 -104)'

function Heap({ bone, kimono, juban, censored }: { bone: string; kimono: string; juban: string; censored: boolean }) {
  const def = useDef()
  return (
    <g className="hone-heap">
      {!censored && <path d={blob([382, 297], 46, 3.4, 2311, 0.3)} fill="#1E1210" opacity={0.6} />}
      <path className="hone-piece" d={HEAP_HAIR.outline} fill={HAIR_INK} style={{ '--i': 0 } as CSSProperties} />
      <path className="hone-piece" d={HEAP_HAIR.sheen} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.5} opacity={0.5} style={{ '--i': 0 } as CSSProperties} />
      <g className="hone-piece" style={{ '--i': 1 } as CSSProperties}>
        <path d={HEAP_KIMONO} fill={kimono} stroke={KIMONO_EDGE} strokeWidth={0.5} />
        <path d={HEAP_KIMONO} fill={def.url('hone-hem')} opacity={0.7} />
        <AkiKusa kind="kikyo" at={[350, 290]} size={0.8} fade={1} />
        <AkiKusa kind="hagi" at={[410, 288]} size={0.9} turn={-20} fade={1} />
        <path d={HEAP_FOLDS} fill="none" stroke={KIMONO_EDGE} strokeWidth={0.5} opacity={0.4} />
        <path d={HEAP_JUBAN} fill={juban} stroke={JUBAN_DARK} strokeWidth={0.3} />
        <path d="M396 280C402 278 410 280 414 284L408 286C404 284 400 283 396 284Z" fill={OBI_SILK[4]} stroke="#5A4214" strokeWidth={0.3} />
      </g>
      <g className="hone-piece" style={{ '--i': 2 } as CSSProperties}>
        <path d="M366 274C372 270 382 270 388 274C390 278 386 282 380 282C374 284 368 282 366 278Z" fill={bone} stroke={BONE_DARK} strokeWidth={0.5} />
        <ellipse cx="371" cy="277" rx="2" ry="1.4" fill={BONE_DARK} opacity={0.6} />
        <ellipse cx="383" cy="277" rx="2" ry="1.4" fill={BONE_DARK} opacity={0.6} />
      </g>
      {HEAP_LONG.map(([a, b, r], k) => (
        <g key={k} className="hone-piece" style={{ '--i': 3 + k } as CSSProperties}>
          <path d={capsule(a, b, r, r * 0.8)} fill={bone} stroke={BONE_DARK} strokeWidth={0.45} />
          <circle cx={a[0]} cy={a[1]} r={r * 1.25} fill={bone} stroke={BONE_DARK} strokeWidth={0.4} />
          <ellipse cx={b[0]} cy={b[1]} rx={r * 1.3} ry={r} fill={bone} stroke={BONE_DARK} strokeWidth={0.4} />
          {/* O osso que partiu na queda, com o tutano seco à mostra. */}
          {k === 1 && <ellipse cx={num((a[0] + b[0]) / 2)} cy={num((a[1] + b[1]) / 2)} rx={r * 0.5} ry={r * 0.7} fill={MARROW} />}
        </g>
      ))}
      {HEAP_RIBS.map((d, k) => (
        <path key={d} className="hone-piece" d={d} fill="none" stroke={bone} strokeWidth={1.4} strokeLinecap="round" style={{ '--i': 5 + (k % 3) } as CSSProperties} />
      ))}
      <g className="hone-piece" style={{ '--i': 7 } as CSSProperties} transform="translate(414 286) rotate(150)">
        <BoneHand grip={DEAD_GRIP} bone={bone} censored={censored} />
      </g>
      <g className="hone-piece" style={{ '--i': 8 } as CSSProperties} transform="translate(338 290) rotate(-20)">
        <BoneHand grip={DEAD_GRIP} bone={bone} censored={censored} />
      </g>
      <g className="hone-piece hone-skull-rest" style={{ '--i': 9 } as CSSProperties}>
        <g transform={SKULL_REST}><Skull s={4} bone={bone} censored={censored} /></g>
      </g>
      <g className="hone-piece" style={{ '--i': 10 } as CSSProperties}>
        <g transform="translate(444 284) rotate(-78)">
          <Lantern lit="#3A4A50" s={4} lure={false} />
        </g>
        <path className="hone-smoke" d="M444 278C440 270 448 262 444 254C440 246 448 240 444 232" fill="none" stroke="#9AA4AC" strokeWidth={1.4} strokeLinecap="round" opacity={0.5} />
      </g>
      <g className="hone-piece" style={{ '--i': 11 } as CSSProperties}>
        <Peony at={[328, 296]} r={3.4} tint={1} />
        <path d="M418 296L436 293" stroke="#6A3A18" strokeWidth={1.2} strokeLinecap="round" />
      </g>
      {/* O zudabukuro, o saquinho branco de morta, rasgado na queda, e as seis moedas que se espalham dele. */}
      <g className="hone-piece" style={{ '--i': 12 } as CSSProperties}>
        <path d="M300 300C299 294 302 290 306 289L312 290C315 293 315 298 312 302Z" fill="#E8E4D8" stroke="#8A8474" strokeWidth={0.3} />
        <path d="M306 289C307 287 310 287 312 290M308 294L311 297L309 299" fill="none" stroke="#8A8474" strokeWidth={0.3} />
        <text x="304" y="297" fontSize="3" fill="#3A3A3A" transform="rotate(-8 304 297)">南無</text>
        {MON_FALLEN.map(([[x, y], turn]) => <g key={x} transform={`translate(${x - 2} ${y - 2}) rotate(${turn})`}><Mon r={2} tilt={0.42} /></g>)}
      </g>
      <HeapRest censored={censored} />
      {!censored && <CarrionBeetles />}
    </g>
  )
}

/**
 * O que sobe do monte depois que ela cai, por cima do véu do amanhecer porque brilha: a alma, uma chama clara que se
 * desprende e vai embora, e logo a Otsuyu de novo moça, em paz.
 */
function Spirit() {
  const def = useDef()
  return (
    <g>
      <Release />
      <g className="hone-soul">
        <circle cx="384" cy="262" r="6" fill={def.url('hone-wisp')} />
        <path d="M384 256C388 260 389 266 384 270C379 266 380 260 384 256Z" fill="#E8F6FA" opacity={0.85} />
        <path d="M384 270C382 278 386 284 382 292" fill="none" stroke="#C8E6F0" strokeWidth={1} opacity={0.5} />
      </g>
    </g>
  )
}

/**
 * A morte dela enquanto o corpo desaba: o fogo-fátuo da lanterna estoura num clarão e se apaga, as faíscas azuis
 * espirram para cima e se perdem, e o pó de osso e terra levanta do chão onde ela cai.
 */
const DEATH_SPARKS = Array.from({ length: 12 }, (_, k) => ({
  to: `${num((noise(k + 5101) - 0.5) * 70)}px ${num(-24 - noise(k + 5111) * 80)}px`,
  delay: `${num(0.15 + noise(k + 5121) * 0.5)}s`,
  r: 0.6 + noise(k + 5131) * 0.9,
}))
const DEATH_DUST = Array.from({ length: 8 }, (_, k): [Pt, number] => [[334 + k * 11 + (noise(k + 5141) - 0.5) * 8, 295 + noise(k + 5151) * 4], 6 + noise(k + 5161) * 6])
const LANTERN_CORE = add(HANG, [0, 20])

function DeathThroes({ flame }: { flame: string }) {
  const def = useDef()
  return (
    <g>
      <g className="hone-death-flare">
        <circle cx={LANTERN_CORE[0]} cy={LANTERN_CORE[1]} r="34" fill={def.url('hone-wisp')} />
        <circle cx={LANTERN_CORE[0]} cy={LANTERN_CORE[1]} r="7" fill="#FFFFFF" opacity={0.85} />
      </g>
      {DEATH_SPARKS.map(({ to, delay, r }, k) => (
        <circle key={k} className="hone-death-spark" cx={LANTERN_CORE[0]} cy={LANTERN_CORE[1]} r={num(r)} fill={k % 3 ? flame : '#FFFFFF'} style={{ '--to': to, animationDelay: delay } as CSSProperties} />
      ))}
      {DEATH_DUST.map(([at, r], k) => (
        <path key={k} className="hone-death-dust" d={blob(at, r, r * 0.5, 5171 + k, 0.4)} fill="#3A3C44" style={{ animationDelay: `${num(0.9 + k * 0.09)}s` } as CSSProperties} />
      ))}
    </g>
  )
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

// Degradês, recortes e máscaras da Hone-onna; os que dependem da faixa (a cor do fogo, o rasgo do rosto e do peito) são
// refeitos com ela.
function HoneDefs({ s, lure, skin, flame, kimono, juban, teat }: { s: number; lure: boolean; skin: string; flame: string; kimono: string; juban: string; teat: Teat }) {
  const def = useDef()
  const tone = shade(skin, 0.66)
  const light = lure ? CANDLE[1] : flame
  const torn = !lure && s < 4
  return (
    <>
      <radialGradient id={def.id('hone-skull-shade')} cx="38%" cy="34%" r="74%">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
        <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset="1" stopColor={BONE_DARK} stopOpacity={0.4} />
      </radialGradient>
      <radialGradient id={def.id('hone-bone-glow')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.6} />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>
      {/* O lado da cabeça vira as costas para a luz devagar: a sombra cresce para a nuca. */}
      <linearGradient id={def.id('hone-skull-side')} gradientUnits="userSpaceOnUse" x1="128" y1="0" x2="182" y2="0">
        <stop offset="0" stopColor="#000000" stopOpacity={0} />
        <stop offset=".4" stopColor="#000000" stopOpacity={0.12} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.24} />
      </linearGradient>
      <radialGradient id={def.id('hone-orbit')} cx="52%" cy="46%" r="58%">
        <stop offset="0" stopColor="#000000" stopOpacity={0.95} />
        <stop offset=".7" stopColor="#1E160E" stopOpacity={0.92} />
        <stop offset="1" stopColor={BONE_SHADE} stopOpacity={0.8} />
      </radialGradient>
      <radialGradient id={def.id('hone-eyeball')} cx="40%" cy="34%" r="70%">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
        <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset="1" stopColor="#6A5048" stopOpacity={0.55} />
      </radialGradient>
      <radialGradient id={def.id('hone-wisp')}>
        <stop offset="0" stopColor={flame} stopOpacity={0.9} />
        <stop offset="1" stopColor={flame} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('hone-torso-shade')} gradientUnits="userSpaceOnUse" x1="351" y1="0" x2="402" y2="0">
        <stop offset="0" stopColor={tone} stopOpacity={0.3} />
        <stop offset=".45" stopColor={tone} stopOpacity={0} />
        <stop offset=".85" stopColor={light} stopOpacity={0.12} />
        <stop offset="1" stopColor={tone} stopOpacity={0.28} />
      </linearGradient>
      <linearGradient id={def.id('hone-breast-shade')} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".45" stopColor={tone} stopOpacity={0} />
        <stop offset="1" stopColor={tone} stopOpacity={0.32} />
      </linearGradient>
      <radialGradient id={def.id('hone-highlight')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('hone-blush')}>
        <stop offset="0" stopColor="#F2A0A4" stopOpacity={0.4} />
        <stop offset="1" stopColor="#F2A0A4" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('hone-under')}>
        <stop offset="0" stopColor={tone} stopOpacity={0.35} />
        <stop offset="1" stopColor={tone} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('hone-areola')}>
        <stop offset="0%" stopColor={teat.areola[0]} stopOpacity="0.92" />
        <stop offset="55%" stopColor={teat.areola[1]} stopOpacity="0.82" />
        <stop offset="82%" stopColor={teat.areola[2]} stopOpacity="0.48" />
        <stop offset="100%" stopColor={teat.areola[3]} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={def.id('hone-nipple')} cx="42%" cy="38%" r="55%">
        <stop offset="0%" stopColor={teat.nipple[0]} />
        <stop offset="55%" stopColor={teat.nipple[1]} />
        <stop offset="100%" stopColor={teat.nipple[2]} />
      </radialGradient>
      <linearGradient id={def.id('hone-limb')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.3} />
        <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset="1" stopColor={tone} stopOpacity={0.28} />
      </linearGradient>
      <linearGradient id={def.id('hone-cavity')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#000000" stopOpacity={0.45} />
        <stop offset=".4" stopColor="#000000" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.5} />
      </linearGradient>
      <linearGradient id={def.id('hone-hem')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={KIMONO_HEM[lure ? 0 : s]} stopOpacity={0} />
        <stop offset="1" stopColor={KIMONO_HEM[lure ? 0 : s]} stopOpacity={0.92} />
      </linearGradient>
      {/* O lado de lá na sombra e o de cá aceso pela lanterna, que fica à direita dela. */}
      <linearGradient id={def.id('hone-kimono-shade')} gradientUnits="userSpaceOnUse" x1="348" y1="0" x2="410" y2="0">
        <stop offset="0" stopColor="#0A1420" stopOpacity={0.22} />
        <stop offset=".4" stopColor="#0A1420" stopOpacity={0} />
        <stop offset=".85" stopColor={light} stopOpacity={lure ? 0.16 : 0.12} />
        <stop offset="1" stopColor={light} stopOpacity={lure ? 0.26 : 0.2} />
      </linearGradient>
      <linearGradient id={def.id('hone-ohashori')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={shade(kimono, 0.82)} />
        <stop offset=".4" stopColor={kimono} />
        <stop offset="1" stopColor={shade(kimono, 0.9)} />
      </linearGradient>
      <radialGradient id={def.id('hone-paper')} cx="50%" cy="62%" r="62%">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
        <stop offset=".5" stopColor={light} stopOpacity={0.75} />
        <stop offset="1" stopColor={shade(light, 0.55)} stopOpacity={0.9} />
      </radialGradient>
      <radialGradient id={def.id('hone-lantern-glow')}>
        <stop offset="0" stopColor={light} stopOpacity={lure ? 0.42 : GLOW[s] * 0.5} />
        <stop offset="1" stopColor={light} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('hone-light-pool')}>
        <stop offset="0" stopColor={light} stopOpacity={lure ? 0.4 : GLOW[s] * 0.45} />
        <stop offset="1" stopColor={light} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('hone-gold')}>
        <stop offset="0" stopColor="#FFF4C0" stopOpacity={0.85} />
        <stop offset=".45" stopColor="#F8D870" stopOpacity={0.35} />
        <stop offset="1" stopColor="#F8D870" stopOpacity={0} />
      </radialGradient>
      {/* Kanoko-shibori do juban: os quadradinhos claros do tingimento amarrado, com o ponto da cor no meio, em diagonal. */}
      <pattern id={def.id('hone-kanoko')} patternUnits="userSpaceOnUse" width="2.2" height="2.2" patternTransform="rotate(45)">
        <rect x="0.4" y="0.4" width="1.3" height="1.3" rx="0.35" fill="#F8E4E6" opacity={0.5} />
        <circle cx="1.05" cy="1.05" r="0.26" fill={shade(juban, 0.85)} />
      </pattern>
      <clipPath id={def.id('hone-breast-clip')}><path d={BREAST} /></clipPath>
      <mask id={def.id('hone-breast-front')} maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="330">
        <rect width="680" height="330" fill="#FFFFFF" />
        <path d={BREAST} />
      </mask>
      <clipPath id={def.id('hone-skirt-clip')}><path d={SKIRT} /></clipPath>
      <mask id={def.id('hone-bald')} maskUnits="userSpaceOnUse" x="320" y="20" width="100" height="120">
        <rect x="320" y="20" width="100" height="120" fill="#FFFFFF" />
        <path d={BALD} fill="#000000" />
      </mask>
      {torn && (
        <mask id={def.id('hone-face-mask')} maskUnits="userSpaceOnUse" x="300" y="20" width="120" height="120">
          <rect x="300" y="20" width="120" height="120" fill="#FFFFFF" />
          <g transform={FACE_SPACE}><path d={closedPath(FACE_TEARS[s])} fill="#000000" /></g>
        </mask>
      )}
      {torn && (
        <mask id={def.id('hone-chest-mask')} maskUnits="userSpaceOnUse" x="340" y="70" width="80" height="80">
          <rect x="340" y="70" width="80" height="80" fill="#FFFFFF" />
          <path d={closedPath(CHEST_TEARS[s])} fill="#000000" />
        </mask>
      )}
    </>
  )
}

// Pescoço: a pele, os músculos, a sombra do queixo, a fúrcula; na isca o oshiroi (o pó branco) termina numa borda nítida
// abaixo da gola, como se usava, e a pele dela por baixo é mais quente.
function Neck({ skin, lure }: { skin: string; lure: boolean }) {
  const tone = shade(skin, 0.66)
  return (
    <g>
      <path d={NECK} fill={skin} stroke={tone} strokeWidth={0.35} strokeOpacity={0.6} />
      <path d={NECK_MUSCLES} fill="none" stroke={tone} strokeWidth={0.5} strokeLinecap="round" opacity={0.16} />
      <path d="M375.4 80.4C376 84.6 375.6 88.4 374.2 91.4" fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.3} />
      {lure && <path d="M371 89.6C376 91.6 382 92 388 90.2L388.4 91.6C382 93.4 376 93.2 370.8 91.4Z" fill="#F2D6C8" opacity={0.5} />}
    </g>
  )
}

// Hitodama, as almas-fogo que andam com ela fora da isca, uma a mais por faixa: a cabeça redonda e a cauda que ondula.
const WISPS: [Pt, number][] = [[[318, 150], 0], [[440, 214], 1.1], [[334, 236], 2.3], [[424, 70], 3.2]]

function Wisps({ count, flame }: { count: number; flame: string }) {
  const def = useDef()
  return (
    <g className="hone-wisps">
      {WISPS.slice(0, count).map(([[x, y], delay]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className="hone-hitodama" style={{ animationDelay: `${-delay}s` } as CSSProperties}>
            <circle r="9" fill={def.url('hone-wisp')} />
            <path d="M0 -4C3.4 -4 4.4 -0.4 3.4 2C2 5 0 7 -1 10C-1.6 13 0 16 -2 19C-3 15 -4.4 11 -3.6 7C-4.8 4 -4.2 -4 0 -4Z" fill={flame} opacity={0.75} />
            <path d="M-0.6 -2.4C1.4 -2.2 2 0 1.4 1.6" fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
          </g>
        </g>
      ))}
    </g>
  )
}

// Lascas que se soltam e caem devagar: de pele seca na versão sem censura, de papel claro na censurada.
function Flakes({ count, tint }: { count: number; tint: string }) {
  if (STILL) return null
  return (
    <g>
      {FLAKES.slice(0, count).map(([[x, y], delay]) => (
        <path key={x + y} className="hone-flake" d={`M${x} ${y}l1.4 -.6l.8 1.2l-1.2 .9Z`} fill={tint} style={{ '--fall': `${num(296 - y)}px`, animationDelay: `${delay}s` } as CSSProperties} />
      ))}
    </g>
  )
}

// Os caracteres do sutra que ficaram queimados nela, um por ponto perdido: a borda chamuscada e o miolo em brasa dourada.
function Marks({ count }: { count: number }) {
  return (
    <g fontSize="4.6" fontWeight="bold" textAnchor="middle">
      {SUTRA_MARKS.slice(0, count).map(([x, y, ch, turn]) => (
        <g key={`${x} ${y}`} className="hone-mark" transform={`translate(${x} ${y}) rotate(${turn})`}>
          <text y="1.6" fill="none" stroke="#2A1A10" strokeWidth={1.2} opacity={0.45}>{ch}</text>
          <text y="1.6" fill="#C88A3A" opacity={0.85}>{ch}</text>
        </g>
      ))}
    </g>
  )
}

// O kanzashi no espaço do cenário (PEONY_PIN pelo HEAD).
const PEONY_PIN_SCENE: Pt = [374 + 0.62 * (PEONY_PIN[0] - 350), 82 + 0.62 * (PEONY_PIN[1] - 104)]
// Pétalas de peônia que o vento arranca do kanzashi e da lanterna na revelação (e que voltam quando ela se refaz).
const PETALS = Array.from({ length: 16 }, (_, k) => ({
  from: k % 3 ? HANG : PEONY_PIN_SCENE,
  to: [-60 - noise(k + 2401) * 140, -30 + noise(k + 2411) * 120] as Pt,
  turn: noise(k + 2421) * 540 - 270,
  tint: k % 4,
}))

function Petals() {
  return (
    <g className="hone-petals">
      {PETALS.map(({ from: [x, y], to: [dx, dy], turn, tint }, k) => (
        <path key={k} d={`M${x} ${y}c1.4 -1.6 3.4 -1.2 3.6 .4c.2 1.6 -1.6 2.6 -3.6 2c-.8 -.6 -.8 -1.6 0 -2.4Z`} fill={PEONY_COLORS[0][tint]} style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(k * 0.04)}s` } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * Efeito da troca de faixa. Perdendo: uma ofuda (o amuleto de papel do monge, como os que Shinzaburō colou nas portas)
 * gruda nela e queima de baixo para cima. Curada por um erro do aluno: as hitodama giram em volta dela e o fogo azul a
 * refaz.
 */
function ShiftFx({ dir, flame }: { dir: 'worse' | 'better'; flame: string }) {
  const def = useDef()
  if (dir === 'worse') {
    return (
      <g className="hone-ofuda">
        <g transform="translate(372 108) rotate(-8)">
          <rect x="-7" y="-20" width="14" height="40" fill="#F6EEDC" stroke="#8A6A3A" strokeWidth={0.5} />
          <rect x="-5.4" y="-18.4" width="10.8" height="36.8" fill="none" stroke="#B8282E" strokeWidth={0.5} />
          <circle cy="-13" r="3.4" fill="none" stroke="#B8282E" strokeWidth={0.8} />
          <text y="-11.6" fontSize="4.2" textAnchor="middle" fill="#B8282E">梵</text>
          {[...'海音如来'].map((ch, k) => <text key={ch} y={-3 + k * 5.4} fontSize="5" textAnchor="middle" fill="#1A1410">{ch}</text>)}
          <rect className="hone-ofuda-burn" x="-7" y="-20" width="14" height="40" fill="#2A140A" />
        </g>
      </g>
    )
  }
  return (
    <g className="hone-mend">
      {Array.from({ length: 6 }, (_, k) => (
        <g key={k} className="hone-mend-orbit" style={{ animationDelay: `${num(k * -0.25)}s` } as CSSProperties}>
          <circle cx="420" cy="170" r="7" fill={def.url('hone-wisp')} />
          <circle cx="420" cy="170" r="2.2" fill={flame} />
        </g>
      ))}
    </g>
  )
}

// A vara de bambu da lanterna, com os nós e a ponta curva de onde ela pende, saindo da mão de cá.
function Pole({ s, lure }: { s: number; lure: boolean }) {
  const [a, b] = POLE
  const tip = add(b, [3.4, -1.2])
  return (
    <g strokeLinecap="round">
      <path d={`M${pt(add(a, [-3.2, 6.4]))}L${pt(b)}Q${pt(add(b, [2, -2]))} ${pt(tip)}`} fill="none" stroke="#3A2A14" strokeWidth={2.2} />
      <path d={`M${pt(add(a, [-3.2, 6.4]))}L${pt(b)}Q${pt(add(b, [2, -2]))} ${pt(tip)}`} fill="none" stroke={lure ? '#B89A5A' : '#8A7A5A'} strokeWidth={1.4} />
      <path d={`M${pt(add(a, [-2.6, 5.6]))}L${pt(add(b, [0.4, 0.2]))}`} fill="none" stroke="#FFFFFF" strokeWidth={0.35} opacity={0.3} transform="translate(-.4 -.3)" />
      {POLE_NODES.map(([x, y]) => <path key={x} d={`M${num(x - 1.1)} ${num(y - 0.6)}l2.2 1.2`} stroke="#2A1E0E" strokeWidth={0.7} />)}
      {/* O cordão do qual a lanterna pende. */}
      <path d={`M${pt(tip)}L${pt(HANG)}`} stroke="#2A1E14" strokeWidth={0.5} />
      {!lure && s >= 3 && <path d={`M${pt(mixPt(a, b, 0.4))}l1.4 -1l.6 1.8`} fill="none" stroke="#2A1E0E" strokeWidth={0.5} />}
    </g>
  )
}

// Sombra dela no chão e a poça de luz da lanterna; nada de sombra sob os pés de fantasma quando ela se refaz.
function Ground({ s, lure }: { s: number; lure: boolean }) {
  const def = useDef()
  return (
    <g>
      <ellipse className="hone-pool" cx={HANG[0] - 8} cy="296" rx="72" ry="12" fill={def.url('hone-light-pool')} />
      {s < 4 && <ellipse cx="372" cy="295" rx={lure ? 30 : 26} ry="3.6" fill="#05070C" opacity={lure ? 0.35 : 0.2} />}
    </g>
  )
}

/**
 * Hone-onna (lenda em lore.ts). Na isca (vida acima de LURE) ela é a Otsuyu que vem pelo jardim com a lanterna de peônia:
 * o rosto empoado, o shimada com o pente e o kanzashi, e o ciclo de 18 s em que puxa a gola do ombro de cá, leva a manga
 * aos lábios, chama o aluno com a mão duas vezes e se cobre de novo. Fora da isca é o esqueleto que o Tomozō viu pela
 * fresta: o rosto se rasga por cima do crânio a cada faixa, o peito descoberto se abre sobre as costelas, a mão que
 * avança é de osso desde o começo, a da lanterna vira osso a 50%, os pés a 75%, a saia rasga sobre as pernas, o cabelo
 * se solta, a lanterna arde em fogo-fátuo azul e se desfaz. Cada acerto do aluno deixa um caractere do sutra queimado
 * nela. Derrotada, desaba num monte de ossos e seda. Censurada (censored), a isca fica no juban e o combate de kimono
 * fechado, sem carne viva, larvas, moscas nem olho, e os rasgos têm borda de papel.
 */
export function HoneOnna({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const stage = stageOf(hp, max)
  // Derrotada, o corpo ainda fica de pé por 2,6 s com a cara de 25% (s), desabando enquanto o monte se forma embaixo; o
  // cenário já é o da manhã (stage) e o véu do amanhecer (Daybreak) leva 10 s para sair de cima dele.
  const dying = useTurnOn(stage === 4, 2600)
  const dawning = useTurnOn(stage === 4, 10000)
  const s = dying ? 3 : stage
  const lure = hp > max * LURE
  const reveal = useTurnOn(!lure, 2400)
  const hide = useTurnOn(lure, 2200)
  const shift = useShift(lure ? -1 : stage, 1600)
  const amp = lure ? 1 : AMPLITUDE[s]
  const skin = lure ? LURE_SKIN : SKIN[s]
  const bone = BONE[s]
  const kimono = KIMONO[lure ? 0 : s]
  const juban = JUBAN[lure ? 0 : s]
  const flame = ONIBI[s]
  const fade = lure ? 0 : s / 4
  const torn = !lure && s < 4
  // Sem censura, o peito fica à mostra no combate e se rasga; censurada, o kimono fica fechado por cima de tudo.
  const bared = torn && !censored
  const dur = `${CYCLE[s] * 2}s`
  const hair = useMemo(() => ({
    back: framesOf(amp, (i) => backLock(i, amp)),
    front: framesOf(amp, (i) => frontLock(i, amp)),
    face: framesOf(amp, (i) => faceLock(i, amp)),
    stray: framesOf(amp, (i) => strayLock(i, amp)),
  }), [amp])
  const face = lure ? LURE_FACE : { ...DEAD_FACE, skin }
  const faceMask = torn ? def.url('hone-face-mask') : undefined
  const motion = { '--amp': amp, '--cycle': `${CYCLE[s]}s` } as CSSProperties
  const kind = event ? `${event.kind} ${event.id % 2 === 0 ? (event.kind === 'attack' ? 'embrace' : 'sutra') : event.kind === 'attack' ? 'flare' : 'kaion'}` : undefined
  const classes = ['hone', `s${s}`, lure ? 'lure' : '', stage === 4 ? 'dead' : '', dying ? 'dying' : '', censored ? 'censored' : '', reveal ? 'reveal' : '', hide ? 'hide' : '', shift && !reveal && !hide ? `shift-${shift.dir}` : '']
  const tilt = { rotate: `${lure ? 0 : HEAD_TILT[s]}deg`, transformOrigin: `${NECK_TOP[0]}px ${NECK_TOP[1]}px` } as CSSProperties

  return (
    <Censored.Provider value={censored}>
      <DefsScope.Provider value={scope}>
        <svg className={classes.join(' ')} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Hone-onna com ${hp} de ${max} pontos de vida`}>
          <defs>
            <HoneDefs s={s} lure={lure} skin={skin} flame={flame} kimono={kimono} juban={juban} teat={lure ? LURE_TEAT : DEAD_TEAT} />
          </defs>
          <Nezu s={stage} lure={lure} reveal={reveal} censored={censored} />
          <Ground s={stage} lure={lure} />
          {!lure && stage < 4 && <LongShadow s={s} />}
          <Puddle s={stage} lure={lure} flame={flame} bone={bone} />
          <Floaters />
          {!lure && s >= 1 && stage < 4 && <BoneChips s={s} bone={bone} />}
          {(lure || reveal) && <Frog reveal={reveal} />}
          {!lure && stage < 4 && <HemTrail />}
          {!lure && s >= 2 && stage < 4 && <NailScratches />}
          {stage < 4 && <Footprints lure={lure} />}
          {!lure && stage < 4 && <FootFlames s={s} flame={flame} />}
          {!lure && s >= 1 && stage < 4 && <Frost s={s} />}
          {!lure && s >= 1 && stage < 4 && <FallenPins s={s} />}

          {stage === 4 && (
            <g>
              <Heap bone={BONE[4]} kimono={KIMONO[4]} juban={JUBAN[4]} censored={censored} />
              <HeapJuzu />
              <HeapRemains />
              <HandMirror />
              <Incense />
              <HeapLantern />
              <Asagao />
              <HeapKiku />
              <DawnDew />
              <HeapSnail />
              <HeapCrow />
            </g>
          )}
          {dawning && <Daybreak />}
          {stage === 4 && <Spirit />}

          <g key={event?.id} className={kind}>
            {s < 4 && (
              <g className="hone-body">
                <g className="hone-sway">
                  <g className="hone-lunge">
                    {/* Cabelo solto de trás, atrás do corpo, girando com a cabeça. */}
                    {!lure && s >= 1 && (
                      <g className="hone-head" style={tilt}>
                        <g transform={HEAD}><Hair frames={hair.back} dur={dur} /></g>
                      </g>
                    )}
                    <ObiBow s={s} lure={lure} />
                    <Emon kimono={kimono} juban={juban} />
                    <Foot spec={FAR_FOOT} skin={skin} bony={!lure && s >= 1} bone={shade(bone, 0.9)} censored={censored} />
                    <Foot spec={NEAR_FOOT} skin={skin} bony={!lure && s >= 1} bone={bone} censored={censored} />
                    {lure && <Uchiwa />}
                    {!lure && s >= 2 && <Shroud s={s} />}
                    <Skirt s={s} lure={lure} kimono={kimono} juban={juban} bone={bone} censored={censored} fade={fade} />
                    <Chirimen />
                    {(lure || s < 2) && <EmbroideredButterflies fade={fade} />}
                    <PineShade />
                    <Dew s={s} lure={lure} part="skirt" />
                    {!lure && s >= 1 && <Roots s={s} />}
                    {!lure && s >= 2 && <Rime s={s} />}
                    {!lure && s >= 2 && <SilkMold s={s} />}
                    {!lure && s >= 1 && <MothHoles s={s} />}
                    {!lure && s >= 2 && <WornGeta />}
                    {!lure && s === 3 && <Soaked />}
                    {!lure && s === 3 && <Slug />}
                    {!lure && <GraveSoil s={s} censored={censored} />}
                    {s < 3 && <Momiji lure={lure} />}
                    {!lure && s >= 2 && <LooseThreads s={s} />}
                    {!lure && <Burrs s={s} />}
                    {lure && <SilkSheen />}
                    <LanternLight lure={lure} flame={flame} />
                    {bared && s >= 2 && <Mukade />}

                    {bared && (
                      <g clipPath={def.url('hone-chest-hole')}>
                        <Ribcage bone={bone} censored={censored} s={s} />
                        <HeartFlame s={s} flame={flame} />
                      </g>
                    )}
                    {bared && <clipPath id={def.id('hone-chest-hole')}><path d={closedPath(CHEST_TEARS[s])} /></clipPath>}
                    <g mask={bared ? def.url('hone-chest-mask') : undefined}>
                      <Neck skin={skin} lure={lure} />
                      <Bosom skin={skin} lure={lure} teat={lure ? LURE_TEAT : DEAD_TEAT} />
                      {!lure && s >= 1 && <DeadSkin s={s} />}
                      {torn && s >= 1 && <Crackle s={s} censored={censored} space="neck" />}
                    </g>
                    {bared && <RawEdge edge={CHEST_TEARS[s]} width={1.1} censored={censored} seed={1350 + s} />}
                    {bared && s >= 1 && <Maggots edge={CHEST_TEARS[s]} count={2 + s} size={1.1} seed={1380 + s} />}
                    <Collar
                      kimono={kimono}
                      juban={juban}
                      k={lure ? LURE_KIMONO : bared ? [BARED.kimono] : [CLOSED.kimono]}
                      j={lure ? (censored ? LURE_JUBAN_CENSORED : LURE_JUBAN) : bared ? [BARED.juban] : [CLOSED.juban]}
                      dur="18s"
                      fade={fade}
                    />
                    {bared && s >= 1 && <Seepage s={s} />}
                    <Obi s={s} lure={lure} />
                    <Dew s={s} lure={lure} part="obi" />
                    <Omamori s={s} lure={lure} />
                    {(lure || s < 2) && <ObiageShibori />}
                    <ObijimeEnds s={s} lure={lure} />
                    {!lure && s >= 2 && <StuckOfuda s={s} />}
                    {!lure && s >= 1 && <ClingingHair s={s} />}
                    {(lure || s === 0) && <Kaiken />}
                    {(lure || s === 0) && <Hakoseko />}
                    {lure && <Letter />}
                    {!lure && <Marks count={Math.min(SUTRA_MARKS.length, max - hp)} />}
                    {!lure && <MarkSmoke count={Math.min(SUTRA_MARKS.length, max - hp)} />}

                    <g className="hone-near-arm">
                      {/* Na isca sem censura o seio à mostra fica na frente do braço de cá, mas sob a gola: a máscara tira dele o recorte do seio. */}
                      <g mask={lure && !censored ? def.url('hone-breast-front') : undefined}>
                        <Arm
                          frames={lure ? LURE_BACK : bared ? BARED_BACK : HOLD_BACK}
                          dur="18s"
                          skin={skin}
                          kimono={kimono}
                          juban={juban}
                          grip={POLE_GRIP}
                          bony={!lure && s >= 2}
                          bone={bone}
                          lure={lure}
                          censored={censored}
                          id="hone-near-curtain"
                          fade={fade}
                        >
                          <Pole s={s} lure={lure} />
                          <PoleKnot s={s} lure={lure} />
                          {!lure && s >= 2 && <PoleCocoon s={s} />}
                          <Utsusemi />
                        </Arm>
                      </g>
                      {bared && s >= 2 && <ArmRot s={s} bone={bone} />}
                      <g className="hone-pendulum">
                        <g transform={`translate(${pt(HANG)})`}><Lantern lit={lure ? CANDLE[1] : flame} s={s} lure={lure} /></g>
                        {!lure && s >= 1 && <LanternSmoke s={s} />}
                        {lure && <LanternRays />}
                        {lure && <LureFireflies />}
                      </g>
                    </g>
                    <Moths s={s} lure={lure} />

                    <g className="hone-head" style={tilt}>
                      <g transform={HEAD}>
                        {torn && (
                          <g clipPath={def.url('hone-face-hole')}>
                            <Skull s={s} bone={bone} censored={censored} flame={flame} />
                            <Socket s={s} censored={censored} flame={flame} />
                          </g>
                        )}
                        {torn && <clipPath id={def.id('hone-face-hole')}><path transform={FACE_SPACE} d={closedPath(FACE_TEARS[s])} /></clipPath>}
                        <g mask={faceMask}>
                          <Face shape={HONE_FACE} palette={face} expression={lure ? 'sultry' : MOOD[s]} id="hone-face" />
                          {lure && (
                            <g>
                              <g className="hone-bite-face"><Face shape={HONE_FACE} palette={face} expression="bite" id="hone-bite" /></g>
                              <g className="hone-shy-face"><Face shape={HONE_FACE} palette={face} expression="shy" id="hone-shy" /></g>
                              <g className="hone-wink-face"><Face shape={HONE_FACE} palette={face} expression="wink" id="hone-wink" /></g>
                            </g>
                          )}
                          {torn && (
                            <g>
                              <g className="face-react face-hurt"><Face shape={HONE_FACE} palette={face} expression="pain" id="hone-hurt" /></g>
                              <g className="face-react face-shout"><Face shape={HONE_FACE} palette={face} expression="shout" id="hone-shout" /></g>
                            </g>
                          )}
                          {torn && (
                            <g transform={FACE_SPACE}>
                              <Crackle s={s} censored={censored} space="face" />
                              {s >= 1 && <Tear censored={censored} />}
                            </g>
                          )}
                        </g>
                        {/* A pele da moça que escorrega do crânio na revelação. */}
                        {reveal && <g className="hone-peel"><Face shape={HONE_FACE} palette={LURE_FACE} expression="sultry" id="hone-peel" /></g>}
                        {torn && (
                          <g transform={FACE_SPACE}>
                            <RawEdge edge={FACE_TEARS[s]} width={6} censored={censored} seed={950 + s} />
                            {!censored && s >= 2 && <Maggots edge={FACE_TEARS[s]} count={2 + s} size={7} seed={980 + s} />}
                          </g>
                        )}
                        <Shimada s={s} lure={lure} censored={censored} />
                        {!lure && s >= 1 && <HairDebris s={s} />}
                        {!lure && <Hair frames={hair.stray} dur={dur} />}
                        {!lure && s >= 1 && <Hair frames={hair.front} dur={dur} />}
                        {!lure && s >= 2 && <Hair frames={hair.face} dur={dur} />}
                      </g>
                    </g>

                    {lure && <FaceGlow />}
                    {!lure && s >= 2 && <Echo censored={censored} />}

                    <g className="hone-far-arm">
                      <Arm
                        frames={lure ? LURE_FRONT : REACH_FRONT}
                        dur="18s"
                        skin={skin}
                        kimono={kimono}
                        juban={juban}
                        grip={lure ? LURE_GRIP : REACH_GRIP}
                        bony={!lure}
                        bone={bone}
                        lure={lure}
                        censored={censored}
                        id="hone-far-curtain"
                        fade={fade}
                        wristBack={!lure && s >= 1 ? <Juzu s={s} part="back" /> : undefined}
                        wrist={
                          !lure && s >= 1 ? (
                            <g>
                              <Juzu s={s} part="front" />
                              {s >= 2 && <FingerFire flame={flame} />}
                            </g>
                          ) : undefined
                        }
                      />
                    </g>
                    {!lure && s >= 3 && <Web />}
                    {!lure && s >= 2 && <SoulThread s={s} flame={flame} />}
                    {!lure && s >= 2 && <Spider />}
                    {!lure && s < 3 && <Breath />}
                    {!lure && s >= 1 && <Moan s={s} />}
                  </g>
                </g>
                {!lure && !censored && s >= 1 && FLIES.slice(0, s + 1).map(([c, rx, ry, d]) => <Fly key={d} c={c} rx={rx} ry={ry} dur={d} />)}
                {!lure && <Flakes count={2 + s} tint={censored ? PAPER[1] : shade(skin, 0.9)} />}
                {!lure && <HemMist s={s} />}
                {!lure && s >= 2 && <FallingHair s={s} />}
                {!lure && <Rokumonsen s={s} />}
                {lure && <KaranKoron />}
                {lure && <Whisper />}
                {lure && <PinPetals />}
                {lure && <FloorPetals />}
                {lure && <Tell />}
                {!lure && s >= 2 && <LostStreamer />}
                {!lure && s >= 1 && <OnibiDrips s={s} flame={flame} />}
                <Air s={s} lure={lure} />
              </g>
            )}
            {dying && <DeathThroes flame={flame} />}
            {!lure && s < 4 && <Wisps count={s + 1} flame={flame} />}
            <Effects lure={lure} flame={flame} bone={bone} censored={censored} />
            {s < 4 && <HitDust lure={lure} bone={bone} />}
            {s < 4 && <FlareSparks flame={lure ? CANDLE[1] : flame} />}
            {s < 4 && (
              <g className="hone-ambient">
                <GraveHands bone={bone} />
                <ColdBreath />
                <GoldDust />
                <LanternTrail lit={lure ? CANDLE[1] : flame} />
                <Miasma />
                <SutraScraps />
                <EmberRain />
                <FrostCrawl />
                {!lure && <HairLash />}
                {!lure && s >= 2 && <FallingTooth bone={bone} />}
              </g>
            )}
          </g>

          <Butterflies s={s} lure={lure} />
          {(reveal || hide) && <Petals />}
          {shift && !reveal && !hide && <g key={shift.n}><ShiftFx dir={shift.dir} flame={flame} /></g>}
        </svg>
      </DefsScope.Provider>
    </Censored.Provider>
  )
}

// Mariposas atraídas pela lanterna, cada uma na sua órbita em volta da chama: brancas e de asas pintadas na isca; fora
// dela, chamuscadas, menos a cada faixa. Desenhadas de cabeça para a direita, giradas pelo caminho.
const MOTHS: [number, number, number, number][] = [[16, 9, 3.1, 0], [22, 12, 4.3, 1.2], [12, 7, 2.4, 2.1]]

function Moths({ s, lure }: { s: number; lure: boolean }) {
  if (STILL) return null
  const [c, wing] = lure ? ['#F2ECDA', '#D8CCAE'] : ['#4A443C', '#2A2420']
  return (
    <g>
      {MOTHS.slice(0, lure ? 3 : Math.max(0, 2 - s)).map(([rx, ry, dur, delay]) => (
        <g key={rx}>
          <animateMotion path={`M${HANG[0] + rx} ${HANG[1] + 20}a${rx} ${ry} 0 1 1 ${-2 * rx} 0a${rx} ${ry} 0 1 1 ${2 * rx} 0`} dur={`${dur}s`} begin={`${-delay}s`} repeatCount="indefinite" rotate="auto" />
          <g className="hone-moth-wing">
            <path d="M0 0C-1 -2.4 -3.6 -3.4 -4.6 -2C-5 -0.8 -3 0 0 0Z" fill={c} stroke={wing} strokeWidth={0.15} />
            <path d="M0 0C-1 2.4 -3.6 3.4 -4.6 2C-5 0.8 -3 0 0 0Z" fill={c} stroke={wing} strokeWidth={0.15} />
            <circle cx="-2.8" cy="-1.6" r="0.5" fill={wing} />
            <circle cx="-2.8" cy="1.6" r="0.5" fill={wing} />
            <path d="M-1 -0.6L-3.6 -2.2M-1 0.6L-3.6 2.2" stroke={wing} strokeWidth={0.12} />
          </g>
          <ellipse cx="-0.8" rx="1.4" ry="0.45" fill={wing} />
          <path d="M0.4 -0.2l1.4 -1M0.4 0.2l1.4 1" stroke={wing} strokeWidth={0.12} />
        </g>
      ))}
    </g>
  )
}

/**
 * Rachaduras da pele morta, mais a cada faixa: no rosto (no espaço do rosto) e no pescoço. Sem censura, fendas escuras com
 * a carne por baixo; censurada, o craquelê seco de uma boneca de porcelana, sem nada por dentro.
 */
const FACE_CRACKS = [
  'M60 92L70 100L68 112L78 122L76 130', 'M150 58L142 72L147 84L140 92', 'M96 188L104 178L117 182L124 176',
  'M172 138L162 150L166 164L158 172', 'M78 40L90 52L86 64L94 72', 'M130 206L136 194L132 186', 'M54 150L64 156L62 168',
]
const NECK_CRACKS = ['M375.6 83L377.4 86.4L376 89.6L378 92', 'M383.6 80L382.4 84L384 86.6', 'M380.6 88L382.6 90.6']

function Crackle({ s, censored, space }: { s: number; censored: boolean; space: 'face' | 'neck' }) {
  const cracks = space === 'face' ? FACE_CRACKS.slice(0, 2 + s) : NECK_CRACKS.slice(0, s)
  const [w, under] = space === 'face' ? [1.6, 3] : [0.3, 0.6]
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {!censored && cracks.map((d) => <path key={`u${d}`} d={d} stroke={RAW[0]} strokeWidth={under} opacity={0.5} />)}
      {cracks.map((d) => <path key={d} d={d} stroke={censored ? '#6A6870' : '#2A1214'} strokeWidth={w} opacity={censored ? 0.55 : 0.85} />)}
      {censored && cracks.map((d) => <path key={`l${d}`} d={d} stroke="#FFFFFF" strokeWidth={w * 0.6} opacity={0.4} transform={`translate(${w * 0.5} ${w * 0.5})`} />)}
    </g>
  )
}

// Lágrima que escorre do olho de lá: de sangue escuro sem censura, de tinta (sumi) na censurada. Espaço do rosto.
function Tear({ censored }: { censored: boolean }) {
  const ink = censored ? '#1A1A22' : RAW[0]
  return (
    <g>
      <path d="M68 141C69 156 66 170 70 184C72 192 70 200 72 208" fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" opacity={0.8} />
      <path d="M68.6 143C69.4 156 67 168 70.4 182" fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.35} />
      <circle className="hone-tear-drop" cx="72" cy="208" r="2.4" fill={ink} style={{ '--fall': '30px' } as CSSProperties} />
    </g>
  )
}

/**
 * O braço de cá descoberto apodrecendo (sem censura, a partir de 50%): a pele se rompe sobre o úmero, que aparece com a
 * cabeça redonda no ombro; a 25% o rasgo desce até a manga.
 */
const ARM_TEARS = [
  torn([[397.4, 106], [402.6, 104.6], [404, 112], [399, 114.6]], 2501, 0.7),
  torn([[396.6, 103.4], [403.4, 102.4], [404.8, 112], [403.6, 119], [397.4, 119.6], [396, 110]], 2511, 0.8),
]

function ArmRot({ s, bone }: { s: number; bone: string }) {
  const def = useDef()
  const edge = ARM_TEARS[s - 2]
  return (
    <g>
      <clipPath id={def.id('hone-arm-hole')}><path d={closedPath(edge)} /></clipPath>
      <path d={closedPath(edge)} fill="#1E0E0E" />
      <g clipPath={def.url('hone-arm-hole')}>
        <path d="M396 108C398 104 403 103 405 106C406 110 403 112 401 112L401.4 124H399L399 112C397 112 395.6 110 396 108Z" fill={bone} stroke={BONE_DARK} strokeWidth={0.3} />
        <path d="M397.4 106.6C399 105 401.6 105 403 106.4" fill="none" stroke="#FFFFFF" strokeWidth={0.35} opacity={0.5} />
        <path d="M399.6 113V123" stroke={BONE_SHADE} strokeWidth={0.3} />
      </g>
      <RawEdge edge={edge} width={0.8} censored={false} seed={2521 + s} />
    </g>
  )
}

/**
 * Mukade, a centopeia que sai pelo rasgo da saia e sobe pela seda (sem censura, a partir de 50%): o corpo de segmentos
 * marrons com as patas amarelas, a cabeça vermelha e as antenas. Desenhada de cabeça para a direita, segue o caminho.
 */
const MUKADE = Array.from({ length: 11 }, (_, k) => -k * 1.7)

function Mukade() {
  if (STILL) return null
  return (
    <g>
      <animateMotion path="M392 262C396 250 390 238 394 226C398 214 392 204 396 196" dur="9s" repeatCount="indefinite" rotate="auto" />
      <g className="hone-mukade">
        {MUKADE.map((x, k) => (
          <g key={x}>
            <path d={`M${num(x - 0.4)} -1.4l-.6 -1.6M${num(x - 0.4)} 1.4l-.6 1.6`} stroke="#E0B040" strokeWidth={0.3} strokeLinecap="round" />
            <ellipse cx={x} rx="1.1" ry={num(1.2 - k * 0.04)} fill={k % 2 ? '#3A2418' : '#4A2E1C'} stroke="#1A100A" strokeWidth={0.15} />
          </g>
        ))}
        <ellipse cx="1.2" rx="1.2" ry="1" fill="#A8281E" />
        <path d="M2 -0.4Q3.6 -1.6 4.6 -1M2 0.4Q3.6 1.6 4.6 1" fill="none" stroke="#C89040" strokeWidth={0.2} />
      </g>
    </g>
  )
}

// Teia de aranha entre a boca da manga e o antebraço de osso que avança (a 25%): os raios e a espiral cedendo.
const WEB_SPOKES = (() => {
  const { elbow, wrist } = REACH
  const m = sleeveMouth(REACH)
  const dv = angleOf(elbow, m)
  return [add(m, polar(7, dv - 90)), add(m, polar(7, dv + 90)), mixPt(m, wrist, 0.7)]
})()
const WEB_HUB = WEB_SPOKES.reduce((a, b) => add(a, [b[0] / 3, b[1] / 3]), [0, 0] as Pt)

function Web() {
  const rings = [0.3, 0.55, 0.8].map((u) => WEB_SPOKES.map((p, k) => {
    const q = WEB_SPOKES[(k + 1) % WEB_SPOKES.length]
    const [a, b] = [mixPt(WEB_HUB, p, u), mixPt(WEB_HUB, q, u)]
    return `M${pt(a)}Q${pt(mixPt(WEB_HUB, mixPt(a, b, 0.5), 0.85))} ${pt(b)}`
  }).join('')).join('')
  return (
    <g fill="none" stroke="#E8ECF0" strokeLinecap="round" opacity={0.5}>
      <path d={WEB_SPOKES.map((p) => `M${pt(WEB_HUB)}L${pt(p)}`).join('')} strokeWidth={0.2} />
      <path d={rings} strokeWidth={0.15} />
      <path d={`M${pt(WEB_SPOKES[2])}l-1 4`} strokeWidth={0.15} />
    </g>
  )
}

// Névoa fria de fantasma (reiki) que se arrasta em volta da barra fora da isca, mais densa a cada faixa.
const HEM_MIST = [
  'M330 292C340 286 352 288 362 284C372 281 384 285 394 283C404 281 414 286 424 289',
  'M338 297C350 292 364 295 376 291C388 288 400 292 414 293',
  'M320 288C332 282 344 284 352 280',
  'M402 286C412 282 424 284 436 290',
]

function HemMist({ s }: { s: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      {HEM_MIST.slice(0, 1 + s).map((d, k) => (
        <path key={d} className="hone-mist" d={d} stroke="#C8DCE8" strokeWidth={4 + k} opacity={0.12} style={{ animationDelay: `${-k * 1.3}s` } as CSSProperties} />
      ))}
    </g>
  )
}

// Karan-koron: o som dos geta de Otsuyu chegando pelo jardim, as duas batidas alternadas junto dos pés na isca.
function KaranKoron() {
  return (
    <g fontSize="6" fill="#E8E0C8" stroke="#0A1424" strokeWidth={0.4} paintOrder="stroke">
      <text className="hone-karan" x="318" y="282" transform="rotate(-8 318 282)">カラン</text>
      <text className="hone-koron" x="414" y="296" transform="rotate(6 414 296)">コロン</text>
    </g>
  )
}

// Hálito frio que sai da boca dela no combate (até 50%), para o lado do aluno.
function Breath() {
  return (
    <g className="hone-breath" fill="none" strokeLinecap="round">
      <path d="M370 79C364 78 360 81 354 79C348 77 344 80 338 78" stroke="#D8E8F0" strokeWidth={2.4} opacity={0.25} />
      <path d="M368 80.6C362 81 358 84 352 83" stroke="#D8E8F0" strokeWidth={1.4} opacity={0.2} />
    </g>
  )
}

// A gola de trás (emon) puxada para longe da nuca, como as moças vestiam, mostrando a nuca empoada: atrás do pescoço.
const EMON = 'M378 84C382 88 388 92 394 94L392.6 97.4C386 96 380 92 376.4 87.6Z'
const EMON_JUBAN = 'M379.4 84.6C383 88 388 90.6 393.4 92.2L394 94C388.4 92.4 382.6 89.2 378.6 85.6Z'

function Emon({ kimono, juban }: { kimono: string; juban: string }) {
  return (
    <g>
      <path d={EMON} fill={shade(kimono, 0.8)} stroke={KIMONO_EDGE} strokeWidth={0.4} />
      <path d={EMON_JUBAN} fill={juban} />
      <path d="M380 86.4C384 89.2 388.6 91.4 393 92.8" fill="none" stroke="#E8C060" strokeWidth={0.3} strokeDasharray={HANERI_DASH} />
    </g>
  )
}

/**
 * Imagem do Kaion Nyorai, a estatueta de ouro que o monge deu a Shinzaburō, no meio da luz do golpe: o Buda sentado em
 * lótus, com o halo da cabeça e o do corpo em chama, as mãos no gesto da meditação, as dobras do manto e o pedestal de
 * pétalas. Desenhada em volta do próprio centro.
 */
const LOTUS = Array.from({ length: 9 }, (_, k) => {
  const x = -12 + k * 3
  return `M${x} 14C${x - 1.6} 11 ${x - 0.4} 8.4 ${x + 1.5} 7.6C${x + 3.4} 8.4 ${x + 4.6} 11 ${x + 3} 14Z`
}).join('')

function Kaion() {
  return (
    <g stroke="#7A5208" strokeWidth={0.3}>
      <path d="M0 -28C12 -28 18 -16 17 -4C16 6 12 12 12 14H-12C-12 12 -16 6 -17 -4C-18 -16 -12 -28 0 -28Z" fill="#F0C850" opacity={0.6} />
      <path d="M0 -28C4 -32 2 -36 0 -38C-2 -36 -4 -32 0 -28Z" fill="#F8D870" />
      <circle cy="-15" r="7.4" fill="#F8DC78" />
      <path d="M-4 -14C-4 -20 -2 -23 0 -23C2 -23 4 -20 4 -14C4 -10 2 -8 0 -8C-2 -8 -4 -10 -4 -14Z" fill="#E8B83A" />
      <circle cy="-22.6" r="1.8" fill="#C8962A" />
      <path d="M-2 -15.4h1.2M0.8 -15.4h1.2M-0.6 -12.6h1.2" stroke="#7A5208" strokeWidth={0.35} />
      <path d="M-4 -10C-9 -9 -11 -4 -11 2C-11 6 -8 9 0 9C8 9 11 6 11 2C11 -4 9 -9 4 -10Z" fill="#E8B83A" />
      <path d="M-8 -4C-6 0 -6 4 -4 6M8 -4C6 0 6 4 4 6M-3 -8C-1 -4 1 -4 3 -8" fill="none" />
      <ellipse cy="4" rx="4.2" ry="1.8" fill="#F0C850" />
      <path d="M-11 6C-6 9 6 9 11 6L12 8C6 11 -6 11 -12 8Z" fill="#D8A830" />
      <path d={LOTUS} fill="#F0C850" />
      <path d="M-14 14H14L12 17H-12Z" fill="#C8962A" />
    </g>
  )
}

/**
 * Rokumonsen, as seis moedas de cobre que vão no caixão para pagar a travessia do rio Sanzu: no combate elas escorregam,
 * uma de cada vez, da boca da manga que avança e caem girando no chão, onde ficam (uma a mais por faixa). Cada mon é a
 * moeda redonda de furo quadrado, com as quatro letras em volta e o verdete nas bordas.
 */
const MON_FALLEN: [Pt, number][] = [[[318, 297], -20], [[332, 300], 30], [[306, 303], 70], [[344, 304], -50], [[296, 299], 10], [[324, 306], 45]]

function Mon({ r = 2.2, tilt = 1 }: { r?: number; tilt?: number }) {
  return (
    <g>
      <ellipse rx={r} ry={r * tilt} fill="#7A5A2A" stroke="#3A2A10" strokeWidth={0.25} />
      <ellipse rx={r * 0.82} ry={r * 0.82 * tilt} fill="none" stroke="#A88A4A" strokeWidth={0.2} />
      <rect x={-r * 0.28} y={-r * 0.28 * tilt} width={r * 0.56} height={r * 0.56 * tilt} fill="#140E06" />
      <path d={`M0 ${num(-r * 0.62 * tilt)}v${num(r * 0.16 * tilt)}M0 ${num(r * 0.46 * tilt)}v${num(r * 0.16 * tilt)}M${num(-r * 0.62)} 0h${num(r * 0.16)}M${num(r * 0.46)} 0h${num(r * 0.16)}`} stroke="#3A2A10" strokeWidth={0.3} />
      <path d={`M${num(-r)} 0A${r} ${num(r * tilt)} 0 0 1 ${num(-r * 0.4)} ${num(-r * 0.9 * tilt)}`} fill="none" stroke="#4A8A6A" strokeWidth={0.35} opacity={0.7} />
    </g>
  )
}

function Rokumonsen({ s }: { s: number }) {
  return (
    <g>
      {MON_FALLEN.slice(0, Math.min(6, s + 1)).map(([[x, y], turn]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}><Mon r={2} tilt={0.42} /></g>
      ))}
      <g className="hone-mon-fall">
        <g className="hone-mon-spin"><Mon /></g>
      </g>
    </g>
  )
}

/**
 * Kaiken, a adaga curta que a filha de samurai traz enfiada no obi, no saquinho de brocado roxo fechado com o cordão de
 * borla: só a ponta do cabo de laca e a borla aparecem por cima do obi. Na isca e a 87,5%; depois ele se perde.
 */
function Kaiken() {
  return (
    <g transform="rotate(-14 361 132)">
      <path d="M359 140V121.6C359 120.4 359.8 119.6 361 119.6C362.2 119.6 363 120.4 363 121.6V140Z" fill="#5A2A6A" stroke="#2A0E34" strokeWidth={0.35} />
      <path d="M359.4 124L362.6 126M359.4 128L362.6 130M359.4 132L362.6 134M362.6 124L359.4 126M362.6 128L359.4 130M362.6 132L359.4 134" stroke="#D4A84A" strokeWidth={0.25} opacity={0.8} />
      <path d="M359.2 122.6C360.4 123.4 361.6 123.4 362.8 122.6" fill="none" stroke="#2A0E34" strokeWidth={0.5} />
      {/* O cordão de seda com o nó e as duas borlas que pendem por cima do obi. */}
      <path d="M361 122.8C358 124 357 127 357.4 130.6M361 122.8C363.6 124.6 364.4 127.6 364 131" fill="none" stroke="#C83A6A" strokeWidth={0.5} strokeLinecap="round" />
      <circle cx="361" cy="122.8" r="0.8" fill="#C83A6A" />
      <g className="hone-tassel" style={{ transformOrigin: '357.4px 130.6px' } as CSSProperties}>
        <path d="M356.6 130.6H358.2L358.8 135.6H356Z" fill="#C83A6A" />
        <path d="M356.6 132.4H358.4M356.4 135.4l-.2 .8M357.4 135.6v.8M358.6 135.4l.2 .8" stroke="#8A1A44" strokeWidth={0.25} />
      </g>
      <g className="hone-tassel" style={{ transformOrigin: '364px 131px', animationDelay: '-0.7s' } as CSSProperties}>
        <path d="M363.2 131H364.8L365.4 136H362.6Z" fill="#C83A6A" />
        <path d="M363.2 132.8H365M363 135.8l-.2 .8M364 136v.8M365.2 135.8l.2 .8" stroke="#8A1A44" strokeWidth={0.25} />
      </g>
    </g>
  )
}

/**
 * Hakoseko, a carteirinha de brocado que a moça de família de samurai traz no peito, enfiada na gola do lado de lá: o
 * envelope vermelho com o padrão de losangos dourados, o fecho de prata em flor e a corrente de prata com as contas e os
 * pingentes em folha que balançam para fora da gola. Some junto com o pente.
 */
const HAKOSEKO_CHAIN: Pt[] = Array.from({ length: 7 }, (_, k): Pt => [363 - k * 0.9 + Math.sin(k * 0.8) * 0.6, 109 + k * 2])

function Hakoseko() {
  return (
    <g>
      <path d="M357.4 109.6L358.6 103.4L369.6 104.6L368.8 110.6Z" fill="#B4283A" stroke="#5E0E1A" strokeWidth={0.35} />
      <path d="M358.4 104.6L369.2 105.8" stroke="#5E0E1A" strokeWidth={0.5} />
      <path d={Array.from({ length: 4 }, (_, k) => `M${num(359.6 + k * 2.6)} 106.6l1.3 1.3l-1.3 1.3l-1.3 -1.3Z`).join('')} fill="none" stroke="#D4A84A" strokeWidth={0.25} />
      <circle cx="363.8" cy="104.8" r="1.1" fill="#D8DCE4" stroke="#7A808C" strokeWidth={0.2} />
      <path d="M363.8 103.9v1.8M362.9 104.8h1.8" stroke="#7A808C" strokeWidth={0.2} />
      <g className="hone-chain" style={{ transformOrigin: '363px 109px' } as CSSProperties}>
        <path d={`M${HAKOSEKO_CHAIN.map(pt).join('L')}`} fill="none" stroke="#C8CCD4" strokeWidth={0.3} strokeDasharray="0.5 0.25" />
        {HAKOSEKO_CHAIN.filter((_, k) => k % 2 === 0).map(([x, y]) => <circle key={y} cx={num(x)} cy={y} r="0.45" fill={y > 116 ? '#C8283A' : '#E8ECF2'} />)}
        {[-1.4, 0, 1.4].map((dx) => {
          const [x, y] = HAKOSEKO_CHAIN[6]
          return <path key={dx} d={`M${num(x + dx * 0.4)} ${num(y)}l${dx} 2.6l.5 -1Z`} fill="#E8ECF2" stroke="#9AA0AC" strokeWidth={0.12} />
        })}
      </g>
    </g>
  )
}

/**
 * Tama-kanzashi de coral: o grampo de casco de tartaruga com a conta vermelha na ponta, cravado na frente do coque, ao lado
 * do pente; o coral tem o veio mais claro e o brilho da lanterna.
 */
function Tama() {
  return (
    <g>
      <path d="M353 49.6L344.6 37.4" stroke="#6A3A18" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M352.6 49L345 38" stroke="#E0A860" strokeWidth={0.25} opacity={0.6} />
      <path d="M345.6 38.8l-1.4 .6l.4 -1.4Z" fill="#D4A84A" />
      <circle cx="343.6" cy="36.4" r="2.6" fill="#D8343E" stroke="#7A0E1A" strokeWidth={0.3} />
      <path d="M342 35.4C342.6 34.4 343.8 34 344.8 34.4" fill="none" stroke="#F49A9A" strokeWidth={0.4} />
      <circle cx="342.8" cy="35.4" r="0.6" fill="#FFFFFF" opacity={0.7} />
    </g>
  )
}

/**
 * Pele de morta a partir de 87,5%: as veias que aparecem azuladas pela pele sem sangue no pescoço e no peito, em rede
 * fina (o "marmoreio"), e a 50% as manchas arroxeadas do sangue parado (livor) no lado do pescoço e sob a clavícula.
 */
const VEINS = [
  'M383.4 79C383 82.6 381.8 85.4 381.6 88.6C381.4 90.4 382 92 383 93.4',
  'M381.8 85C380.4 86.6 379.4 88.4 378.6 90.6',
  'M384 95.4C387.6 97.6 391 100.4 393 104.2C394.6 107.4 395.4 111 397.6 114',
  'M389.6 99.4C388.6 102.6 386.4 104.8 384.4 107.4C383.2 109 382.8 111 383 113',
  'M393 104.2C396.6 104.6 399.6 106.4 401.6 109.6',
  'M395.4 110.4C393.4 113.4 392.6 116.6 393.2 120',
  'M361.6 100C364 102.4 365.2 105.4 365 108.8',
  'M373.4 88C374.6 91.4 374.2 94.6 372.6 97.6',
]
const VEIN_TWIGS = VEINS.map((d, k) => {
  const [x, y] = d.slice(1).split(/[C ]/).map(Number)
  return `M${num(x + 1.4)} ${num(y + 3 + k % 3)}l${k % 2 ? 1.6 : -1.6} 1.4l.4 1.2`
})
const LIVOR: [Pt, number, number][] = [[[384.4, 88], 2.6, 1.6], [[388, 102], 3.4, 1.4], [[370.6, 92], 1.8, 1.2]]

function DeadSkin({ s }: { s: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={VEINS.join('')} stroke="#5A7A9A" strokeWidth={0.45} opacity={0.12 + s * 0.08} />
      <path d={VEIN_TWIGS.join('')} stroke="#5A7A9A" strokeWidth={0.25} opacity={0.1 + s * 0.06} />
      {s >= 2 && LIVOR.map(([[x, y], rx, ry], k) => (
        <path key={k} d={blob([x, y], rx, ry, 1701 + k, 0.4)} fill="#6A3A5A" stroke="none" opacity={0.22} />
      ))}
    </g>
  )
}

/**
 * Terra da cova na barra do kimono e nos pés, porque ela vem de lá toda noite: os torrões grudados na seda, a mancha que
 * subiu pelo forro, uma folha de capim e os farelos que se soltam e caem; a 50%, sem censura, a minhoca que saiu da terra
 * com ela e se retorce na barra.
 */
const CLODS: [Pt, number][] = [[[356, 288.6], 2], [[364, 290], 1.4], [[378, 290.4], 2.2], [[389, 289.6], 1.6], [[396, 287.6], 1.2], [[371, 289], 1]]
const CRUMBS: Pt[] = [[358, 289], [376, 290.6], [392, 289.4]]

function GraveSoil({ s, censored }: { s: number; censored: boolean }) {
  return (
    <g>
      <path d="M352 290C360 285 370 287 378 285C386 287 394 284 399 287L400 291C384 293 366 293 351 291Z" fill={SOIL} opacity={0.2 + s * 0.08} />
      {CLODS.slice(0, 3 + s).map(([[x, y], r], k) => (
        <g key={x}>
          <path d={blob([x, y], r, r * 0.6, 1751 + k, 0.5)} fill={SOIL} stroke="#2A1E12" strokeWidth={0.2} />
          <circle cx={num(x - r * 0.3)} cy={num(y - r * 0.2)} r={num(r * 0.18)} fill="#8A7458" opacity={0.6} />
        </g>
      ))}
      <path d="M383 288.6C384.6 284 387 281.4 390.6 279.6C388.6 282.4 386.6 285.4 385 289Z" fill="#4A5A2A" opacity={0.8} />
      {!STILL && CRUMBS.slice(0, 1 + Math.min(2, s)).map(([x, y], k) => (
        <circle key={x} className="hone-crumb" cx={x} cy={y} r="0.5" fill={SOIL} style={{ animationDelay: `${k * 1.1}s` } as CSSProperties} />
      ))}
      {!censored && s >= 2 && (
        <g className="sensitive hone-worm">
          <path d="M366 290.4C366.6 287.4 369 286.4 370.4 288C371.6 289.6 373.6 289.4 374.4 287.6" fill="none" stroke="#B4707A" strokeWidth={1.1} strokeLinecap="round" />
          <path d="M367 288.2l.6 .4M368.6 287.2l.2 .7M371.2 289l.4 -.5M372.8 289.2l.1 -.6" stroke="#7A3A44" strokeWidth={0.25} />
          <path d="M369 287.2C369.6 287.2 370 287.6 370.2 288" fill="none" stroke="#D8949C" strokeWidth={0.4} />
        </g>
      )}
    </g>
  )
}

/**
 * Fios de cabelo que caem dela a partir de 50%, soltos do couro que se desfaz, um a um, girando devagar até a terra.
 * Cada fio é uma curva fina desenhada em volta da origem e levada pela animação.
 */
const FALLING_HAIR: [Pt, number, string][] = [
  [[356, 92], 0, 'M0 -6C2 -3 -2 1 1 6'],
  [[374, 100], 2.6, 'M0 -7C-2 -3 2 0 -1 4C-2 6 0 7 1 8'],
  [[346, 110], 5, 'M0 -5C1.6 -2 -1.4 2 0.6 5'],
]

function FallingHair({ s }: { s: number }) {
  if (STILL) return null
  return (
    <g fill="none" stroke={HAIR_INK} strokeWidth={0.35} strokeLinecap="round">
      {FALLING_HAIR.slice(0, s - 1).map(([[x, y], delay, d]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className="hone-hair-fall" d={d} style={{ animationDelay: `${delay}s` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}

/**
 * Tama no o, o fio da alma: a partir de 50% aparece a linha de fogo-fátuo que prende o peito dela à lanterna, onde a
 * alma está presa; pulsa do peito para a chama e fica mais forte conforme o corpo se desfaz.
 */
function SoulThread({ s, flame }: { s: number; flame: string }) {
  const [x, y] = HANG
  const d = `M386 114C400 120 412 108 424 116S${x - 8} ${y + 26} ${x} ${y + 20}`
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={flame} strokeWidth={1.6} opacity={0.12 + (s - 2) * 0.08} />
      <path className="hone-thread" d={d} stroke="#E8FCFF" strokeWidth={0.4} strokeDasharray="2 6" opacity={0.6} />
    </g>
  )
}

/**
 * O abraço (ataque), mais de perto: o braço de osso se estica muito além do comprimento de um braço, translúcido e frio,
 * o rádio e a ulna alongados, até a mão aberta que se fecha no ar do lado do aluno, com a névoa gelada em volta.
 */
function Grasp({ bone, flame, censored }: { bone: string; flame: string; censored: boolean }) {
  return (
    <g className="hone-grasp">
      <path d="M300 118C280 112 258 114 240 120M300 122C282 126 262 132 248 140" fill="none" stroke={flame} strokeWidth={1.4} strokeLinecap="round" opacity={0.5} />
      <g opacity={0.75}>
        <path d={capsule([298, 116.4], [246, 118.4], 1.1, 0.9) + capsule([298, 119.4], [246, 121], 0.9, 0.8)} fill={bone} stroke={BONE_DARK} strokeWidth={0.3} />
        <path d="M296 117.4L250 119.2" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.4} />
        <g transform="translate(246 119.6) rotate(180) scale(1.5 -1.5)"><BoneHand grip={REACH_GRIP} bone={bone} censored={censored} /></g>
      </g>
      {[[262, 110], [240, 128], [228, 116]].map(([x, y], k) => (
        <path key={x} className="hone-grasp-mist" d={blob([x, y], 8, 4, 1801 + k, 0.5)} fill="#C8E6F0" opacity={0.18} style={{ animationDelay: `${k * 0.1}s` } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * A lanterna que se acende de repente (ataque flare): o clarão redondo em volta dela, o anel que se espalha e as faíscas
 * de fogo-fátuo que espirram para todos os lados.
 */
const SPARKS = Array.from({ length: 10 }, (_, k) => polar(14 + noise(k + 1851) * 12, k * 36 + noise(k + 1861) * 20))

function Flare({ flame }: { flame: string }) {
  const [x, y] = add(HANG, [0, 20])
  return (
    <g className="hone-flare">
      <circle cx={x} cy={y} r="18" fill={flame} opacity={0.35} />
      <circle className="hone-flare-ring" cx={x} cy={y} r="10" fill="none" stroke="#E8FCFF" strokeWidth={0.8} />
      {SPARKS.map(([dx, dy], k) => (
        <path key={k} d={`M${num(x + dx * 0.4)} ${num(y + dy * 0.4)}L${num(x + dx)} ${num(y + dy)}`} stroke={k % 2 ? '#E8FCFF' : flame} strokeWidth={0.6} strokeLinecap="round" />
      ))}
    </g>
  )
}

/**
 * A carne que fumega onde a luz do Kaion Nyorai bate (golpe kaion): fiapos de fumaça que sobem do rosto, do peito e das
 * mãos dela, e somem.
 */
const SCORCH: Pt[] = [[356, 74], [382, 108], [300, 116], [372, 160], [430, 140]]

function Scorch() {
  return (
    <g className="hone-scorch" fill="none" stroke="#C8C4BC" strokeLinecap="round">
      {SCORCH.map(([x, y], k) => (
        <path key={x} d={`M${x} ${y}C${x - 3} ${y - 6} ${x + 3} ${y - 10} ${x} ${y - 16}`} strokeWidth={1.2} opacity={0.5} style={{ animationDelay: `${k * 0.08}s` } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * Ryūsui, a água corrente bordada em fio de ouro na barra do kimono, por baixo das flores de outono: três correntes em
 * onda com os redemoinhos (uzu) entre elas. Desbota com o resto da estampa (fade).
 */
const RYUSUI = Array.from({ length: 3 }, (_, k) => {
  const y = 262 + k * 9
  return `M348 ${y}C356 ${y - 4} 362 ${y + 3} 370 ${y - 1}S384 ${y - 5} 392 ${y}S404 ${y + 2} 410 ${y - 2}`
})
const UZU: Pt[] = [[360, 268], [386, 276], [398, 266], [372, 284]]

function Ryusui({ fade }: { fade: number }) {
  return (
    <g fill="none" strokeLinecap="round" opacity={0.55 - fade * 0.3}>
      {RYUSUI.map((d, k) => (
        <g key={d}>
          <path d={d} stroke="#E8C870" strokeWidth={0.6} />
          <path d={d} stroke="#FFF4D0" strokeWidth={0.2} transform={`translate(0 ${-0.6 - k * 0.1})`} />
        </g>
      ))}
      {UZU.map(([x, y]) => (
        <path key={x} d={`M${x} ${y}a2.4 2.4 0 1 1 -2.4 -2.4a1.6 1.6 0 1 1 1.6 1.6a.8 .8 0 1 1 -.8 -.8`} stroke="#E8C870" strokeWidth={0.4} />
      ))}
    </g>
  )
}

/**
 * Brilho da seda na isca: a faixa de luz que corre devagar na diagonal pela saia, recortada nela, como o reflexo do
 * cetim quando ela anda.
 */
function SilkSheen() {
  const def = useDef()
  return (
    <g clipPath={def.url('hone-skirt-clip')}>
      <path className="hone-sheen" d="M340 150L356 150L326 290L310 290Z" fill="#FFFFFF" opacity={0.14} />
    </g>
  )
}

/**
 * A luz da lanterna em cima dela, do lado de cá: o halo morno (azul fora da isca) que bate na saia e no obi, e o fio de
 * luz no contorno da direita, do ombro à barra.
 */
const RIM = 'M401 100C403 108 402 118 401 127M403.4 152C404.6 170 404.4 196 403.6 218C403 240 403.6 262 405.6 286'

function LanternLight({ lure, flame }: { lure: boolean; flame: string }) {
  const def = useDef()
  const c = lure ? CANDLE[1] : flame
  return (
    <g>
      <radialGradient id={def.id('hone-lantern-cast')} cx={HANG[0]} cy={HANG[1] + 20} r="90" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={c} stopOpacity={0.3} />
        <stop offset="0.6" stopColor={c} stopOpacity={0.08} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </radialGradient>
      <g clipPath={def.url('hone-skirt-clip')}>
        <rect className="nezu-glow" x="348" y="148" width="62" height="144" fill={def.url('hone-lantern-cast')} />
      </g>
      <path className="nezu-glow" d={RIM} fill="none" stroke={c} strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
    </g>
  )
}

/**
 * Pegadas de geta que ela deixa na terra do portão até onde está, de dois dentes cada, alternando os pés; as mais antigas
 * já se apagam. Fora da isca, a geada as cobre de branco.
 */
const STEPS = Array.from({ length: 8 }, (_, k): [Pt, number] => [[400 + k * 18, 296 + (k % 2 ? 2.4 : -0.4) + k * 0.5], 1 - k * 0.11])

function Footprints({ lure }: { lure: boolean }) {
  return (
    <g fill={lure ? '#1A120C' : '#C8DCE8'}>
      {STEPS.map(([[x, y], fade]) => (
        <g key={x} opacity={fade * (lure ? 0.45 : 0.3)}>
          <rect x={x - 3} y={y - 0.5} width="1.2" height="1.4" rx="0.3" />
          <rect x={x + 1.6} y={y - 0.5} width="1.2" height="1.4" rx="0.3" />
          <ellipse cx={x} cy={y + 0.2} rx="4.6" ry="1.2" fill="none" stroke={lure ? '#1A120C' : '#C8DCE8'} strokeWidth={0.15} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

/**
 * Geada (shimo) que o frio da morta deixa em volta dos pés a partir de 87,5%: o círculo de terra branca de geada, os
 * cristais em estrela de seis pontas e as agulhas de gelo (shimobashira) que levantam a terra; cresce a cada faixa.
 */
const CRYSTALS: Pt[] = [[352, 294], [362, 297], [384, 296], [398, 294], [406, 298], [370, 299], [344, 298], [392, 299]]

function Frost({ s }: { s: number }) {
  return (
    <g>
      <ellipse cx="376" cy="295.6" rx={22 + s * 6} ry={3 + s * 0.6} fill="#D8E8F0" opacity={0.12 + s * 0.04} />
      {CRYSTALS.slice(0, 2 + s * 2).map(([x, y], k) => (
        <g key={x} transform={`translate(${x} ${y}) scale(1 .5)`} stroke="#F0F8FC" strokeWidth={0.25} opacity={0.7}>
          <path d="M-1.6 0H1.6M-0.8 -1.4L0.8 1.4M-0.8 1.4L0.8 -1.4" />
          {k % 2 === 0 && <path d="M1 0l.4 -.4M1 0l.4 .4M-1 0l-.4 -.4M-1 0l-.4 .4" strokeWidth={0.15} />}
        </g>
      ))}
      {s >= 2 && (
        <path d={Array.from({ length: 10 }, (_, k) => `M${350 + k * 5.4} 297l${num((noise(k + 1901) - 0.5) * 0.6)} -1.6`).join('')} stroke="#E8F4FA" strokeWidth={0.3} opacity={0.6} />
      )}
    </g>
  )
}

/**
 * Bolor nos ossos a 25%: tufos verde-acinzentados de mofo nas cavidades, com a penugem em volta e os pontinhos dos
 * esporos. spots em qualquer espaço (o do crânio é cinco vezes maior), size escala a penugem.
 */
function Mold({ spots, size = 1 }: { spots: [Pt, number][]; size?: number }) {
  return (
    <g>
      {spots.map(([[x, y], r], k) => (
        <g key={x}>
          <path d={blob([x, y], r, r * 0.7, 1951 + k, 0.6)} fill="#7A8A6A" opacity={0.45} />
          <path d={Array.from({ length: 6 }, (_, i) => `M${pt(add([x, y], polar(r * 0.8, i * 60 + k * 13)))}l${pt(polar(r * 0.4, i * 60 + k * 13))}`).join('')} stroke="#A8B898" strokeWidth={0.2 * size} opacity={0.5} />
          {[0, 1, 2].map((i) => <circle key={i} cx={num(x + (noise(k * 3 + i + 1971) - 0.5) * r)} cy={num(y + (noise(k * 3 + i + 1981) - 0.5) * r * 0.6)} r={0.3 * size} fill="#D8E0C8" opacity={0.7} />)}
        </g>
      ))}
    </g>
  )
}
const SKULL_MOLD: [Pt, number][] = [[[154, 64], 12], [[66, 150], 6], [[134, 190], 6]]
const RIB_MOLD: [Pt, number][] = [[[390, 110], 2.4], [[400, 124], 1.8]]

/**
 * Manchas do que escorre do corpo podre (sem censura, desde 87,5%): o kimono embebido abaixo do peito rasgado, a mancha
 * escura que desce até o obi e passa para a saia, com a borda mais escura onde secou.
 */
const SEEPAGE: [Pt, number, number][] = [[[392, 122], 5, 3], [[388, 160], 4, 6], [[392, 174], 2.6, 5]]

function Seepage({ s }: { s: number }) {
  return (
    <g className="sensitive">
      {SEEPAGE.slice(0, s + 1).map(([[x, y], rx, ry], k) => (
        <g key={k}>
          <path d={blob([x, y], rx, ry, 2001 + k, 0.5)} fill="#4A3020" opacity={0.28} />
          <path d={blob([x, y], rx, ry, 2001 + k, 0.5)} fill="none" stroke="#3A2214" strokeWidth={0.3} opacity={0.4} />
        </g>
      ))}
    </g>
  )
}

/**
 * Na isca, o pólen dourado que flutua em volta dela como se a peônia da lanterna perfumasse o ar; fora dela, o vapor frio
 * que sobe dos ombros e da cabeça, mais grosso a cada faixa.
 */
const MOTES: Pt[] = [[340, 120], [418, 96], [430, 170], [346, 200], [414, 236], [360, 60]]
const COLD: Pt[] = [[362, 98], [398, 100], [372, 40], [352, 70]]

function Air({ s, lure }: { s: number; lure: boolean }) {
  if (lure) {
    return (
      <g fill="#F8E0A0">
        {MOTES.map(([x, y], k) => <circle key={x} className="nezu-firefly" cx={x} cy={y} r="0.5" style={{ animationDelay: `${k * 0.6}s` } as CSSProperties} />)}
      </g>
    )
  }
  return (
    <g fill="none" stroke="#C8E0EC" strokeLinecap="round">
      {COLD.slice(0, 1 + s).map(([x, y], k) => (
        <path key={x} className="hone-cold" d={`M${x} ${y}C${x - 2} ${y - 5} ${x + 2} ${y - 9} ${x - 1} ${y - 14}`} strokeWidth={1.4} opacity={0.3} style={{ animationDelay: `${k * 0.9}s` } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * Aranha que desce do cabelo dela no fio, a partir de 50%: o corpo de abdome listrado, as oito patas e o fio de seda que
 * sobe até o cabelo; desce e sobe devagar.
 */
function Spider() {
  return (
    <g>
      <path d="M342 96V112" stroke="#C8D0D8" strokeWidth={0.12} opacity={0.6} className="hone-spider-silk" />
      <g className="hone-spider">
        <g transform="translate(342 112)">
          <path d="M0 0l-2.4 -1.6l-1 1M0 .4l-2.6 0l-.8 1.2M0 .8l-2.4 1.4l-.4 1.4M0 1.2l-1.8 2l0 1.4M0 0l2.4 -1.6l1 1M0 .4l2.6 0l.8 1.2M0 .8l2.4 1.4l.4 1.4M0 1.2l1.8 2l0 1.4" fill="none" stroke="#1A1410" strokeWidth={0.25} />
          <ellipse cx="0" cy="2.4" rx="1.4" ry="1.8" fill="#2A2018" />
          <path d="M-1 2h2M-1.1 2.8h2.2" stroke="#C8A040" strokeWidth={0.25} />
          <circle cx="0" cy="0" r="0.8" fill="#1A1410" />
        </g>
      </g>
    </g>
  )
}

/**
 * A alma em paz, derrotada: o rosto da Otsuyu, sereno, que sobe do monte transparente e se desfaz no alto, depois do
 * hitodama; é a única vez que o rosto de moça aparece fora da isca.
 */
function Release() {
  return (
    <g className="hone-release">
      <g transform="translate(47 176) scale(.9)" opacity={0.5}>
        <g transform={HEAD}>
          <Face shape={HONE_FACE} palette={{ ...LURE_FACE, skin: '#E8F6FA' }} expression="shy" id="hone-release" />
          <Shimada s={0} lure censored={false} />
        </g>
      </g>
    </g>
  )
}

/**
 * O que mais fica no monte: o obi desenrolado em fita comprida pelo chão, o kōgai caído, os pedaços queimados do papel
 * da lanterna e a ofuda do Shinzaburō, que o vento trouxe e pousou em cima.
 */
function HeapRest({ censored }: { censored: boolean }) {
  return (
    <g>
      <g className="hone-piece" style={{ '--i': 13 } as CSSProperties}>
        <path d="M418 290C430 286 446 292 458 288C470 284 482 290 494 287L495 290C483 293 470 288 458 292C446 296 430 290 419 293Z" fill={OBI_SILK[4]} stroke="#5A4214" strokeWidth={0.3} />
        <path d="M424 290.6C436 288 448 292.4 460 289.6" fill="none" stroke={OBI_RED} strokeWidth={0.5} opacity={0.7} />
        <path d="M494 287l4 -1l-1 3l3 1l-6 0Z" fill={OBI_SILK[4]} />
      </g>
      <g className="hone-piece" style={{ '--i': 14 } as CSSProperties}>
        <path d={`M${pt([352, 304])}L${pt([376, 306])}`} stroke="#6A3A18" strokeWidth={1.4} strokeLinecap="round" />
        <ellipse cx="352" cy="304" rx="1.6" ry="1" fill="#6A3A18" />
        <ellipse cx="376" cy="306" rx="1.6" ry="1" fill="#6A3A18" />
      </g>
      {[[462, 300, 12], [476, 296, -30], [452, 304, 50]].map(([x, y, turn], k) => (
        <g key={x} className="hone-piece" style={{ '--i': 15 + k } as CSSProperties} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <path d={blob([0, 0], 3, 2, 2051 + k, 0.6)} fill="#E8DCC8" />
          <path d={blob([0, 0], 3, 2, 2051 + k, 0.6)} fill="none" stroke="#2A1A10" strokeWidth={0.5} opacity={0.8} />
          {k === 0 && <path d="M-1 -0.4c.6 -.6 1.4 -.4 1.6 .2" fill="none" stroke="#C83A58" strokeWidth={0.4} />}
        </g>
      ))}
      <g className="hone-piece" style={{ '--i': 18 } as CSSProperties} transform="translate(414 284) rotate(-70)">
        <rect x="-2.6" y="-7" width="5.2" height="14" fill="#F4ECD8" stroke="#8A7A5A" strokeWidth={0.25} />
        <path d="M0 -5.6v11" stroke={censored ? '#5A1A1A' : '#9E1E2C'} strokeWidth={0.6} strokeDasharray="1.4 0.5" />
        <circle cx="0" cy="4.6" r="1.1" fill="none" stroke="#C8283A" strokeWidth={0.3} />
      </g>
    </g>
  )
}

/**
 * Obiage de shibori: os pontinhos amarrados do kanoko em fileira no crepe vermelho que sai por cima do obi, cada um com o
 * miolo mais escuro onde o fio apertou.
 */
const SHIBORI = Array.from({ length: 14 }, (_, k): Pt => [358.6 + k * 2.9, 126.2 + Math.sin((k / 13) * Math.PI) * 1.6 + (k % 2) * 0.6])

function ObiageShibori() {
  return (
    <g>
      {SHIBORI.map(([x, y]) => (
        <g key={x}>
          <circle cx={num(x)} cy={num(y)} r="0.55" fill="#F6E8E0" opacity={0.8} />
          <circle cx={num(x)} cy={num(y)} r="0.2" fill={JUBAN_DARK} opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

/**
 * A vela de cera vegetal (warōsoku) dentro da lanterna, que aparece em sombra pelo papel: o corpo que afina para baixo,
 * os escorridos de cera e o pavio grosso; fora da isca a vela já está gasta, mais curta a cada faixa.
 */
function Candle({ s, lure }: { s: number; lure: boolean }) {
  const top = 24.4 + (lure ? 0 : s * 0.8)
  return (
    <g opacity={0.5}>
      <path d={`M-1.6 ${top}H1.6L1.1 31.4H-1.1Z`} fill="#8A6A48" />
      <path d={`M-1.6 ${top}H1.6`} stroke="#5A3A20" strokeWidth={0.3} />
      <path d={`M-1.2 ${top}q-.4 1.4 -.1 2.6M1 ${top}q.4 1 .2 1.8`} fill="none" stroke="#B89A70" strokeWidth={0.35} />
      <path d={`M0 ${top}v-0.8`} stroke="#1A1410" strokeWidth={0.4} />
      <path d="M-2.4 31.4H2.4L2 32.4H-2Z" fill="#3A2A1A" />
    </g>
  )
}

/**
 * Mariposas que morreram na chama e ficaram grudadas no papel da lanterna, em sombra (fora da isca, uma a mais por faixa):
 * as asas abertas e o corpo, com a queimadura em volta.
 */
const DEAD_MOTHS: [Pt, number][] = [[[-4.6, 16], -20], [[5, 27], 30], [[-6, 28], 160]]

function DeadMoths({ s }: { s: number }) {
  return (
    <g fill="#2A1E18" opacity={0.55}>
      {DEAD_MOTHS.slice(0, Math.min(3, s)).map(([[x, y], turn]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <circle r="2" fill="#5A3A20" opacity={0.3} />
          <path d="M0 0C-1.4 -1.6 -2.4 -1.4 -2.2 0C-2.4 1.4 -1.4 1.6 0 0ZM0 0C1.4 -1.6 2.4 -1.4 2.2 0C2.4 1.4 1.4 1.6 0 0Z" />
          <path d="M0 -1v2.2" stroke="#1A1410" strokeWidth={0.4} />
        </g>
      ))}
    </g>
  )
}

/**
 * Gotas de fogo-fátuo que pingam do fundo da lanterna no combate e acendem chaminhas azuis no chão onde caem; mais
 * gotas a cada faixa. Desenhadas no espaço do mundo, sob a lanterna que balança.
 */
const DRIP_LANDINGS: Pt[] = [[448, 297], [438, 300], [458, 299]]

function OnibiDrips({ s, flame }: { s: number; flame: string }) {
  if (STILL) return null
  const [x, y] = add(HANG, [0, 44])
  return (
    <g>
      {DRIP_LANDINGS.slice(0, Math.min(3, s)).map(([lx, ly], k) => (
        <g key={lx}>
          <path className="hone-drip" d={`M${x} ${y}c-.8 1.2 -.8 2 0 2.4c.8 -.4 .8 -1.2 0 -2.4Z`} fill={flame} style={{ '--to': `${num(lx - x)}px ${num(ly - y)}px`, animationDelay: `${k * 1.3}s` } as CSSProperties} />
          <g className="hone-ground-fire" style={{ animationDelay: `${k * 1.3}s` } as CSSProperties}>
            <path d={`M${lx} ${ly}c-1.6 -1 -1.4 -3.4 0 -5c.4 1.6 1.8 2.6 1.2 4c-.2 .6 -.6 1 -1.2 1Z`} fill={flame} opacity={0.8} />
            <ellipse cx={lx} cy={ly} rx="3" ry="0.7" fill={flame} opacity={0.25} />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * Folha de bordo (momiji) vermelha presa na barra do kimono, trazida do caminho do cemitério; balança quando ela anda e,
 * fora da isca, já seca e marrom.
 */
function Momiji({ lure }: { lure: boolean }) {
  const c = lure ? '#C8381E' : '#7A4A2A'
  const lobes = [-90, -45, -135, 0, 180].map((a, k) => add([0, 0], polar(k < 3 ? 3.4 : 2.4, a)))
  return (
    <g className="hone-momiji" transform="translate(358 286) rotate(20)" style={{ transformOrigin: '358px 286px' } as CSSProperties}>
      <path d={lobes.map((p) => `M0 0L${pt(add(p, [-0.6, 0.4]))}L${pt(p)}L${pt(add(p, [0.6, 0.4]))}Z`).join('')} fill={c} stroke={shade(c, 0.6)} strokeWidth={0.15} />
      <path d={lobes.map((p) => `M0 0L${pt(p)}`).join('')} stroke={shade(c, 0.6)} strokeWidth={0.15} />
      <path d="M0 0l.4 2.4" stroke={shade(c, 0.6)} strokeWidth={0.3} />
    </g>
  )
}

/**
 * Mechas do cabelo solto grudadas no kimono a partir de 75%, molhadas do sereno da cova: caem do ombro de cá pelo peito e
 * pelo obi, em curvas finas.
 */
const CLINGING = ['M392 98C394 108 390 118 392 128C393 134 391 140 392 146', 'M396 100C399 110 396 122 398 134', 'M388 100C389 106 386 112 387 118']

function ClingingHair({ s }: { s: number }) {
  return (
    <g fill="none" stroke={HAIR_INK} strokeLinecap="round">
      {CLINGING.slice(0, s).map((d, k) => <path key={d} d={d} strokeWidth={0.7 - k * 0.15} opacity={0.85} />)}
    </g>
  )
}

/**
 * Ofuda que o vento arrancou da casa e grudou no obi dela a partir de 50%: o papel do templo com o selo vermelho e a
 * escrita em tinta, que arde nas bordas e solta fumaça onde toca nela.
 */
function StuckOfuda({ s }: { s: number }) {
  return (
    <g transform="translate(386 132) rotate(14)">
      <rect x="-2.4" y="-6" width="4.8" height="12" fill="#F4ECD8" stroke="#8A7A5A" strokeWidth={0.2} />
      <path d="M0 -4.8v6.4" stroke="#1A1410" strokeWidth={0.55} strokeDasharray="1.2 0.4" />
      <rect x="-1" y="2.6" width="2" height="2" fill="none" stroke="#C8283A" strokeWidth={0.35} />
      <path d="M-2.4 6h4.8M-2.4 -6h4.8" stroke="#E86A2A" strokeWidth={0.4} className="nezu-flicker-soft" />
      {s >= 3 && <path d="M2.4 -2l-1 1.4l1 1" fill="#120C0A" />}
      <path className="hone-ofuda-smoke" d="M0 -6C-1.6 -9 1.6 -11 0 -14" fill="none" stroke="#B8B4AC" strokeWidth={0.6} strokeLinecap="round" opacity={0.4} />
    </g>
  )
}

/**
 * O chamado da isca: o nome dele sussurrado, em letras pálidas que saem da boca dela e se desfazem para o lado do aluno,
 * a cada ciclo do aceno.
 */
function Whisper() {
  return (
    <text className="hone-whisper" x="324" y="70" fontSize="4.6" fill="#F4D8E0" opacity={0} letterSpacing="0.6">しんざぶろうさま…</text>
  )
}

/**
 * Pétalas da peônia do kanzashi que se soltam na isca, uma de cada vez, e descem rodando devagar até o chão.
 */
function PinPetals() {
  if (STILL) return null
  return (
    <g>
      {[0, 1, 2].map((k) => (
        <g key={k} transform={`translate(${386 + k * 3} ${62 + k})`}>
          <path className="hone-pin-petal" d="M0 0C1.4 -1.2 2.6 -0.4 2.2 1C1.6 2 0.4 1.6 0 0Z" fill="#F4A8B8" stroke="#C86A80" strokeWidth={0.15} style={{ animationDelay: `${k * 3.4}s` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}

/**
 * O que cai do cabelo dela fica no chão do jardim, onde caiu: a 87,5% o kanzashi de peônia com os pingentes de prata
 * espalhados; a 50% o pente de casco de tartaruga, de dentes para cima, e o kōgai partido ao meio.
 */
function FallenPins({ s }: { s: number }) {
  return (
    <g>
      {s >= 1 && (
        <g transform="translate(338 303) rotate(-18)">
          <path d="M0 0L10 1.4" stroke="#C8CCD4" strokeWidth={0.4} />
          {[2, 4, 6].map((x) => <path key={x} d={`M${x} 0.4l.6 2.4l1 .4`} fill="none" stroke="#C8CCD4" strokeWidth={0.25} />)}
          <Peony at={[0, 0]} r={2.6} tint={Math.min(1, s / 2)} />
        </g>
      )}
      {s >= 2 && (
        <g transform="translate(414 304) rotate(168)">
          <path d="M-7 0C-6 -3.6 -3 -5 0 -5C3 -5 6 -3.6 7 0Z" fill="#8A4A1E" stroke="#3A1C08" strokeWidth={0.3} />
          <path d={Array.from({ length: 12 }, (_, k) => `M${num(-6 + k * 1.1)} 0v1.6`).join('')} stroke="#4A2410" strokeWidth={0.4} />
          <ellipse cx="-2" cy="-2.6" rx="1" ry="0.6" fill="#3E1C08" opacity={0.7} />
          <ellipse cx="2.4" cy="-3" rx="0.8" ry="0.5" fill="#3E1C08" opacity={0.7} />
        </g>
      )}
      {s >= 2 && (
        <g strokeLinecap="round">
          <path d="M424 300L438 298" stroke="#6A3A18" strokeWidth={1.2} />
          <path d="M441 299.4L452 301" stroke="#6A3A18" strokeWidth={1.2} />
          <ellipse cx="424" cy="300" rx="1.4" ry="1" fill="#6A3A18" />
          <ellipse cx="452" cy="301" rx="1.4" ry="1" fill="#6A3A18" />
          <path d="M438 298l1.4 -.6l.4 1.2M441 299.4l-.6 -1" fill="none" stroke="#E0A860" strokeWidth={0.3} />
        </g>
      )}
    </g>
  )
}

/**
 * Fios de ouro do bordado que se soltam da barra a partir de 50% e pendem, enrolados nas pontas, balançando com ela.
 */
const LOOSE_THREADS: [number, number][] = [[356, 8], [367, 12], [381, 6], [392, 10], [401, 7]]

function LooseThreads({ s }: { s: number }) {
  return (
    <g className="hone-threads" fill="none" stroke="#E8C870" strokeWidth={0.25} strokeLinecap="round" opacity={0.7}>
      {LOOSE_THREADS.slice(0, s + 1).map(([x, len]) => (
        <path key={x} d={`M${x} 289.6c.6 ${num(len * 0.3)} -.8 ${num(len * 0.6)} 0 ${len}c.6 .4 .8 1 .2 1.2`} />
      ))}
    </g>
  )
}

/**
 * Sementes de picão (kuttsuki-mushi) grudadas no kimono de quem atravessou o capinzal do cemitério: os carrapichos
 * escuros de duas pontas espalhados pela saia, mais a cada faixa.
 */
const BURRS: [Pt, number][] = [[[362, 236], 20], [[374, 250], -30], [[388, 228], 60], [[366, 270], -10], [[396, 258], 40], [[380, 274], 80]]

function Burrs({ s }: { s: number }) {
  return (
    <g stroke="#3A2E1A" strokeLinecap="round">
      {BURRS.slice(0, 2 + s).map(([[x, y], turn]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <path d="M0 -1.4V1.4" strokeWidth={0.5} />
          <path d="M0 -1.4l-.5 -.8M0 -1.4l.5 -.8" strokeWidth={0.2} />
        </g>
      ))}
    </g>
  )
}

/**
 * Besouros de carniça (shidemushi) que saem do monte depois da queda, sem censura: o corpo preto achatado com as faixas
 * laranja nos élitros, as antenas de clava, e vão embora pela terra.
 */
function CarrionBeetles() {
  return (
    <g className="sensitive">
      {[[400, 296, 0], [360, 298, 1.6]].map(([x, y, delay]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className="hone-beetle" style={{ animationDelay: `${delay}s` } as CSSProperties}>
            <path d="M-2 0C-2 -1.4 2 -1.4 2.4 0C2 1.4 -2 1.4 -2 0Z" fill="#141010" />
            <path d="M-1 -1v2M0.4 -1.1v2.2" stroke="#D87A2A" strokeWidth={0.5} />
            <path d="M2.4 -0.4l1.2 -.8M2.4 0.4l1.2 .8" stroke="#141010" strokeWidth={0.2} />
            <circle cx="3.7" cy="-1.3" r="0.3" fill="#D87A2A" />
            <circle cx="3.7" cy="1.3" r="0.3" fill="#D87A2A" />
            <path d="M-1 -1l-.6 -1M0 -1.1l0 -1M1 -1l.6 -1M-1 1l-.6 1M0 1.1l0 1M1 1l.6 1" stroke="#141010" strokeWidth={0.2} />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * Tira de papel da lanterna que se solta e desce com o vento a partir de 50%, ondulando até o chão; a lanterna fica com
 * uma tira a menos a cada faixa (STREAMERS_LEFT).
 */
function LostStreamer() {
  if (STILL) return null
  const [x, y] = add(HANG, [0, 40])
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="hone-lost-streamer" d="M0 0C1.6 4 -1.6 8 0 12C1.6 16 -1.6 20 0 24L1.4 24C-0.2 20 3 16 1.4 12C-0.2 8 3 4 1.4 0Z" fill="#F4EEE0" stroke="#B8AC94" strokeWidth={0.2} />
    </g>
  )
}

/**
 * Pétalas da peônia caídas no chão em volta dos pés dela na isca, como se a lanterna as fosse deixando pelo caminho.
 */
const FLOOR_PETALS: [Pt, number][] = [[[344, 300], 20], [[408, 298], -40], [[420, 302], 70], [[336, 304], 120]]

function FloorPetals() {
  return (
    <g fill="#F4A8B8" stroke="#C86A80" strokeWidth={0.15}>
      {FLOOR_PETALS.map(([[x, y], turn]) => (
        <path key={x} d="M0 0C1.4 -1 2.6 -.3 2.2 .8C1.6 1.6 .4 1.3 0 0Z" transform={`translate(${x} ${y}) rotate(${turn}) scale(1 .6)`} />
      ))}
    </g>
  )
}

/**
 * O que o cabelo solto trouxe da cova a partir de 75%, no espaço da cabeça: as folhas secas de bordo e de ginkgo presas
 * nos fios da nuca e um graveto atravessado; a 25% uma teia de aranha velha entre eles.
 */
function HairDebris({ s }: { s: number }) {
  return (
    <g>
      <g transform="translate(386 94) rotate(30)">
        <path d="M0 0L-2.6 -3L-1 -3.2L0 -5L1 -3.2L2.6 -3Z" fill="#8A4A24" stroke="#4A2410" strokeWidth={0.2} />
        <path d="M0 0V-4.4M0 -2l-1.6 -.8M0 -2l1.6 -.8M0 0l.4 1.6" fill="none" stroke="#4A2410" strokeWidth={0.2} />
      </g>
      {s >= 2 && (
        <g transform="translate(372 112) rotate(-20)">
          <path d="M0 0C-3 -1 -4 -4 -2.6 -5.6C-1 -4.6 1 -4.6 2.6 -5.6C4 -4 3 -1 0 0Z" fill="#B89A3A" stroke="#6A5A1A" strokeWidth={0.2} />
          <path d="M0 0v2.4M0 -.4l-1 -4M0 -.4l1 -4" fill="none" stroke="#6A5A1A" strokeWidth={0.15} />
        </g>
      )}
      <path d="M378 100L394 106M384 102l1.6 -2M390 104.6l.6 2" fill="none" stroke="#4A3A28" strokeWidth={0.6} strokeLinecap="round" />
      {s >= 3 && <path d="M380 98L392 98M380 98L390 108M386 98L388 106M383 101H390" fill="none" stroke="#C8D0D8" strokeWidth={0.12} opacity={0.6} />}
    </g>
  )
}

/**
 * As pontas do obijime trançado com as borlas (fusa), enfiadas de lado no cordão na isca; fora dela o nó afrouxa e a 50%
 * o cordão solta de um lado e pende pela saia, com as borlas desfiadas.
 */
function ObijimeEnds({ s, lure }: { s: number; lure: boolean }) {
  const loose = !lure && s >= 2
  return (
    <g strokeLinecap="round">
      {loose ? (
        <g className="hone-dangle-cord" style={{ transformOrigin: '370px 141px' } as CSSProperties}>
          <path d="M370 141C368 150 371 160 368 172" fill="none" stroke={OBI_RED} strokeWidth={1} />
          <path d="M370 141C368 150 371 160 368 172" fill="none" stroke="#D4A84A" strokeWidth={0.3} strokeDasharray="0.8 0.8" />
          <path d="M367 172h2l.6 5h-3.4Z" fill={OBI_RED} />
          <path d="M367 177l-.6 1.6M368 177v2M369.4 177l.6 1.4" stroke={OBI_RED} strokeWidth={0.25} />
        </g>
      ) : (
        <g>
          {[[374, 140.6], [366, 140.4]].map(([x, y], k) => (
            <g key={x}>
              <path d={`M${x} ${y}h${k ? -4 : 4}`} stroke={OBI_RED} strokeWidth={0.9} />
              <path d={`M${x + (k ? -4 : 4)} ${y - 0.6}l${k ? -2.4 : 2.4} .4v.6l${k ? 2.4 : -2.4} .4Z`} fill="#C8283A" />
            </g>
          ))}
        </g>
      )}
    </g>
  )
}

/**
 * O sinal que a denuncia na isca: de tempos em tempos, por um instante, o contorno dela pisca em azul de fogo-fátuo, como
 * se a moça fosse só uma camada por cima de outra coisa.
 */
function Tell() {
  return (
    <g className="hone-tell" fill="none" stroke="#86E6F2" strokeWidth={0.6}>
      <path d={SKIRT} />
      <path d={TORSO} />
    </g>
  )
}

// Bolor nos ossos das pernas a 25%: no joelho de cá, na canela e na de lá, onde a terra da cova encostava.
const LEG_MOLD: [Pt, number][] = [
  [NEAR_LEG.knee, 2],
  [[388, 262], 1.6],
  [[365, 268], 1.4],
]

/**
 * Orvalho (tsuyu, o nome dela): gotas da noite pousadas na seda da saia e no obi. Na isca são contas limpas, cada uma com
 * a sombra embaixo, o ponto de luz da lua em cima e o reflexo curvo do lado de baixo; de tempos em tempos uma escorre pela
 * seda e some. Fora dela é água turva de cova, cada vez menos gotas, e as que secaram deixam um anel de mancha.
 * [ponto, raio, quanto escorre (0 fica parada)]
 */
const DEW_SKIRT: [Pt, number, number][] = [
  [[361.4, 168], 0.9, 0], [[372.4, 186], 0.7, 16], [[388.6, 176.6], 0.8, 0], [[398.2, 194], 0.6, 12],
  [[366.2, 205.4], 1, 0], [[392.4, 221], 0.8, 20], [[358.6, 236.4], 0.7, 0], [[380.4, 240], 0.9, 14],
  [[400.4, 249], 0.6, 0], [[370.2, 257.6], 0.8, 18], [[388, 266], 0.7, 0], [[362.4, 277.6], 0.6, 0],
  [[396.6, 281], 0.8, 0], [[378.6, 213.4], 0.5, 0], [[384, 196.6], 0.6, 10], [[356.6, 190], 0.5, 0],
]
const DEW_OBI: [Pt, number, number][] = [[[366.6, 133], 0.6, 0], [[389.2, 137.4], 0.7, 8], [[376.4, 146.6], 0.5, 0], [[396.6, 143], 0.5, 0]]

function Drop({ at: [x, y], r, lure }: { at: Pt; r: number; lure: boolean }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx={x + r * 0.3} cy={num(y + r * 0.7)} rx={num(r * 0.9)} ry={num(r * 0.35)} fill="#0E1A26" opacity={0.18} />
      <circle cx={x} cy={y} r={r} fill={def.url(lure ? 'hone-dew' : 'hone-dew-dead')} stroke={lure ? '#FFFFFF' : '#6A7466'} strokeWidth={0.1} strokeOpacity={0.6} />
      <path d={`M${num(x - r * 0.7)} ${num(y + r * 0.2)}A${r * 0.75} ${r * 0.75} 0 0 0 ${num(x + r * 0.7)} ${num(y + r * 0.2)}`} fill="none" stroke="#FFFFFF" strokeWidth={num(r * 0.18)} opacity={lure ? 0.45 : 0.15} />
      <circle className={lure ? 'hone-dew-glint' : undefined} cx={num(x - r * 0.35)} cy={num(y - r * 0.38)} r={num(r * 0.26)} fill="#FFFFFF" opacity={lure ? 0.95 : 0.4} />
    </g>
  )
}

function Dew({ s, lure, part }: { s: number; lure: boolean; part: 'skirt' | 'obi' }) {
  const def = useDef()
  const all = part === 'skirt' ? DEW_SKIRT : DEW_OBI
  const drops = lure ? all : all.slice(0, Math.max(2, all.length - s * 4))
  const dried = lure ? [] : all.slice(drops.length)
  return (
    <g>
      {part === 'skirt' && (
        <g>
          <radialGradient id={def.id('hone-dew')} cx=".38" cy=".34" r=".7">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
            <stop offset=".55" stopColor="#D8F0F4" stopOpacity={0.22} />
            <stop offset="1" stopColor="#7AA4B8" stopOpacity={0.55} />
          </radialGradient>
          <radialGradient id={def.id('hone-dew-dead')} cx=".4" cy=".36" r=".7">
            <stop offset="0" stopColor="#C8CCB8" stopOpacity={0.5} />
            <stop offset=".6" stopColor="#7A806A" stopOpacity={0.35} />
            <stop offset="1" stopColor="#3E4434" stopOpacity={0.7} />
          </radialGradient>
        </g>
      )}
      {dried.map(([[x, y], r]) => (
        <g key={`d${x}`} fill="none">
          <circle cx={x} cy={y} r={num(r * 1.6)} stroke="#4A4434" strokeWidth={0.25} opacity={0.35} />
          <circle cx={x} cy={y} r={num(r * 1.1)} fill="#4A4434" opacity={0.12} />
        </g>
      ))}
      {drops.map(([at, r, run], k) => (
        <g key={at[0]} className={run && !STILL ? 'hone-dew-run' : undefined} style={{ '--run': `${run}px`, animationDelay: `${k * 1.7}s` } as CSSProperties}>
          {/* O rastro molhado que a gota deixa na seda enquanto escorre. */}
          {run > 0 && <path d={`M${at[0]} ${at[1]}v${-run * 0.1}`} stroke="#FFFFFF" strokeWidth={num(r * 0.5)} strokeLinecap="round" opacity={0.12} />}
          <Drop at={at} r={r} lure={lure} />
        </g>
      ))}
    </g>
  )
}

/**
 * Borboletas: no Japão a alma dos mortos volta em forma de borboleta, e a peônia e a borboleta (botan ni chō) andam juntas
 * na pintura. Na isca, duas brancas dançam em volta da lanterna e dela; fora dela, ageha pretas de pintas vermelhas, uma a
 * mais por faixa, rodando a cabeça e o peito; derrotada, uma branca de luz sobe do monte e some no céu. Desenhadas vistas de
 * cima com a cabeça para a direita, giradas pelo caminho; as asas batem achatando em torno do corpo.
 */
type Wing = { fill: string; vein: string; edge: string; spot: string; eye: string; dust: string }
const WINGS: Record<'white' | 'black' | 'soul', Wing> = {
  white: { fill: '#F6F2E6', vein: '#B8AE98', edge: '#4A4440', spot: '#2E2A28', eye: '#E8C060', dust: '#FFFFFF' },
  black: { fill: '#1C1A22', vein: '#3E3A46', edge: '#0A0A0E', spot: '#E8E0C8', eye: '#B42838', dust: '#5A7AA8' },
  soul: { fill: '#F0FAFF', vein: '#A8D8E8', edge: '#86C8DC', spot: '#FFFFFF', eye: '#FFF4C8', dust: '#FFFFFF' },
}
const FORE_WING = 'M0.4 -0.5C2 -2.6 3.6 -6 3 -8.8C2.4 -9.8 0 -9.6 -2 -8.4C-3.6 -7.2 -4.4 -5.4 -4 -3.6C-3 -1.8 -1.4 -0.8 0.4 -0.5Z'
const FORE_VEINS = 'M0.2 -0.6L2.6 -8.4M0.2 -0.6L0.6 -9.2M0.2 -0.6L-1.6 -8.6M0.2 -0.6L-3 -6.8M0.2 -0.6L-3.8 -4'
const FORE_CELL = 'M0.2 -0.6C0.4 -2.6 0 -4.4 -0.8 -5.2C-1.4 -4 -1.2 -2.2 0.2 -0.6Z'
const HIND_WING = 'M-0.6 -0.4C-2.6 -1 -4.6 -1.8 -5.8 -3.4C-6.6 -4.6 -6.2 -5.8 -5 -6C-4.2 -6.4 -3 -6.2 -2.2 -5.4C-1.4 -4.4 -0.8 -2.4 -0.6 -0.4Z'
const HIND_TAIL = 'M-5.4 -3.6C-7 -4.2 -8.6 -4.8 -9.8 -4.8L-9.6 -4.1C-8.4 -3.9 -7 -3.3 -5.6 -2.9Z'
const HIND_VEINS = 'M-0.6 -0.4L-5.6 -4.2M-0.6 -0.4L-4.6 -5.8M-0.6 -0.4L-2.6 -5.6'
const FORE_SPOTS = Array.from({ length: 6 }, (_, k) => add([-0.4, -5], polar(4.1, -150 + k * 22)))

function Butterfly({ kind }: { kind: keyof typeof WINGS }) {
  const w = WINGS[kind]
  const half = (flip: number) => (
    <g transform={`scale(1 ${flip})`}>
      <path d={HIND_TAIL} fill={w.fill} stroke={w.edge} strokeWidth={0.12} />
      <path d={HIND_WING} fill={w.fill} stroke={w.edge} strokeWidth={0.14} />
      <path d={HIND_VEINS} fill="none" stroke={w.vein} strokeWidth={0.1} />
      <circle cx="-4.8" cy="-4.6" r="0.75" fill={w.eye} stroke={w.edge} strokeWidth={0.2} />
      <circle cx="-4.9" cy="-4.7" r="0.25" fill={w.edge} />
      <path d="M-2.4 -2.8C-3.4 -3.4 -4.2 -4 -4.6 -5" fill="none" stroke={w.dust} strokeWidth={0.5} opacity={0.4} />
      <path d={FORE_WING} fill={w.fill} stroke={w.edge} strokeWidth={0.14} />
      <path d={FORE_CELL} fill={w.vein} opacity={0.3} />
      <path d={FORE_VEINS} fill="none" stroke={w.vein} strokeWidth={0.1} />
      <path d="M2.8 -8.6C1.4 -9.6 -0.6 -9.6 -2.2 -8.4" fill="none" stroke={w.edge} strokeWidth={0.5} />
      {FORE_SPOTS.map(([x, y]) => <circle key={x} cx={num(x)} cy={num(y)} r="0.22" fill={w.spot} opacity={0.8} />)}
    </g>
  )
  return (
    <g>
      <g className="hone-bfly-wings">
        {half(-1)}
        {half(1)}
      </g>
      <ellipse cx="-2.4" rx="2.3" ry="0.42" fill={w.edge} />
      <path d="M-3.6 -0.3v0.6M-2.6 -0.35v0.7M-1.6 -0.35v0.7" stroke={w.vein} strokeWidth={0.12} />
      <ellipse cx="0.5" rx="1.2" ry="0.6" fill={w.edge} />
      <circle cx="1.9" r="0.5" fill={w.edge} />
      <path d="M2.2 -0.2Q3.6 -1.2 4.8 -2.8M2.2 0.2Q3.6 1.2 4.8 2.8" fill="none" stroke={w.edge} strokeWidth={0.14} />
      <circle cx="4.8" cy="-2.8" r="0.22" fill={w.edge} />
      <circle cx="4.8" cy="2.8" r="0.22" fill={w.edge} />
    </g>
  )
}

// Rotas (laços fechados) e tempo de cada borboleta: as da isca contornam a lanterna e o rosto; as pretas rodam a cabeça,
// o peito e a lanterna apagada.
const BFLY_LURE: [string, number][] = [
  ['M432 118C446 104 466 108 462 124C458 138 438 132 426 140C412 150 398 136 404 124C410 112 424 126 432 118Z', 7.4],
  ['M392 66C404 54 420 62 414 76C408 88 386 86 374 96C362 104 350 92 360 80C370 70 382 76 392 66Z', 9.2],
]
const BFLY_DEAD: [string, number][] = [
  ['M404 60C420 48 436 62 424 74C412 86 394 72 380 82C366 92 352 78 364 66C376 54 390 70 404 60Z', 6.2],
  ['M420 118C436 108 462 112 456 130C450 146 428 136 414 144C400 152 392 136 400 126C406 118 412 124 420 118Z', 5.4],
  ['M356 120C364 104 384 104 380 120C376 136 358 132 352 146C346 158 332 150 336 138C340 126 350 132 356 120Z', 7],
]

function Butterflies({ s, lure }: { s: number; lure: boolean }) {
  if (STILL) return null
  if (s === 4) {
    return (
      <g>
        <animateMotion path="M382 280C372 240 400 210 390 170C380 130 410 100 404 60C400 30 420 10 430 -20" dur="9s" begin="3s" repeatCount="indefinite" rotate="auto" />
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.75;1" dur="9s" begin="3s" repeatCount="indefinite" />
        <circle r="9" fill="#E8F8FF" opacity={0.12} />
        <circle r="5" fill="#FFFFFF" opacity={0.15} />
        <Butterfly kind="soul" />
      </g>
    )
  }
  const routes = lure ? BFLY_LURE : BFLY_DEAD.slice(0, Math.min(3, s))
  return (
    <g className="hone-flutter">
      {routes.map(([path, dur], k) => (
        <g key={path}>
          <animateMotion path={path} dur={`${dur}s`} begin={`${-k * 2.3}s`} repeatCount="indefinite" rotate="auto" />
          <g transform={`scale(${lure ? 0.62 : 0.7})`}><Butterfly kind={lure ? 'white' : 'black'} /></g>
        </g>
      ))}
    </g>
  )
}

/**
 * Poça d'água na terra diante dela, que espelha o céu e o que está em cima: na isca o espelho conta a verdade, e onde
 * deviam estar a barra do kimono e os pés de moça aparecem as canelas de osso nos geta, num tremor que vem e vai (a
 * verdade que só a água mostra, como no espelho do Kaion-ji). Gotas de orvalho caem e abrem anéis. Fora dela a água
 * reflete o fogo-fátuo; derrotada, o rosa do amanhecer.
 */
const PUDDLE = 'M326 305C326 301.4 338 299.6 352 299.8C368 300 380 301.4 380.4 304.6C380.8 308 370 310.6 354 310.6C338 310.6 326 308.6 326 305Z'
const PUDDLE_EDGE = 'M327.4 306.6C332 309 342 310.4 354 310.4C366 310.4 376 309 379.6 306.4'
const RIPPLES: [Pt, number][] = [[[340, 305], 0], [[364, 306.4], 1.6], [[352, 303.4], 3]]

function Puddle({ s, lure, flame, bone }: { s: number; lure: boolean; flame: string; bone: string }) {
  const def = useDef()
  const water = s === 4 ? ['#C8A496', '#8A7A92'] : lure ? ['#22385A', '#0E1C34'] : ['#14243A', '#0A1222']
  return (
    <g>
      <linearGradient id={def.id('hone-puddle')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={water[1]} />
        <stop offset="1" stopColor={water[0]} />
      </linearGradient>
      <clipPath id={def.id('hone-puddle-clip')}><path d={PUDDLE} /></clipPath>
      <path d={blob([353, 305.6], 29, 6.6, 3301, 0.18)} fill="#2A2218" opacity={0.5} />
      <path d={PUDDLE} fill={def.url('hone-puddle')} />
      <g clipPath={def.url('hone-puddle-clip')}>
        <g className="hone-mirror">
          {/* A lua e as estrelas no fundo da água. */}
          {[[334, 308.6], [346, 309.4], [371, 308.8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.25" fill="#FFFFFF" opacity={0.6} />)}
          <ellipse cx="362" cy="308.4" rx="4" ry="0.8" fill={s === 4 ? '#FFE8C8' : '#E8F0F8'} opacity={0.35} />
          {/* A barra do kimono e os dois geta, de cabeça para baixo. */}
          {s < 4 && (
            <g>
              <path d="M350.6 303C356 304.6 370 305 380 304.4V311H350Z" fill={KIMONO_HEM[lure ? 0 : s]} opacity={0.35} />
              <path d="M345 299.6H372.4V301.2H345ZM366 299.4H394V301H366Z" fill="#100C0E" opacity={0.6} />
            </g>
          )}
          {s < 4 && (
            <g className={lure ? 'hone-mirror-truth' : undefined} opacity={lure ? 1 : 0.55}>
              {/* Canelas e tornozelos de osso onde deviam estar os pés. */}
              <path d={capsule([358, 301.4], [356, 312], 1.1, 0.9) + capsule([361.4, 301.6], [360.4, 312], 0.7, 0.6)} fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />
              <path d={capsule([382, 301], [381, 312], 1.1, 0.9) + capsule([385.2, 301.2], [384.6, 312], 0.7, 0.6)} fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />
              <ellipse cx="358.4" cy="301.6" rx="2.4" ry="1" fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />
              <ellipse cx="382.6" cy="301.2" rx="2.4" ry="1" fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />
              <path d="M352 301.6l-1.4 0.3M354 301.8l-1.2 0.6M380 301.2l-1.4 0.4M378 301.4l-1.2 0.7" stroke={bone} strokeWidth={0.5} strokeLinecap="round" />
            </g>
          )}
          {!lure && s < 4 && <ellipse cx="368" cy="309" rx="7" ry="1.4" fill={flame} opacity={0.3} />}
        </g>
        {RIPPLES.map(([[x, y], delay]) => (
          <ellipse key={x} className="hone-ripple" cx={x} cy={y} rx="7" ry="1.3" fill="none" stroke="#FFFFFF" strokeWidth={0.2} style={{ animationDelay: `${delay}s` } as CSSProperties} />
        ))}
      </g>
      <path d={PUDDLE_EDGE} fill="none" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.18} />
      <path d="M328 303.4C336 301 350 300.4 364 300.8" fill="none" stroke="#0A0806" strokeWidth={0.5} opacity={0.35} />
      {/* Folhas e pétalas boiando. */}
      <path d="M334 304.6c1.4 -1 3 -0.8 3.6 0.2c-1.2 0.8 -2.6 0.8 -3.6 -0.2Z" fill="#7A4A2A" opacity={0.8} />
      <ellipse cx="372.4" cy="305.6" rx="1" ry="0.45" fill="#E890A8" opacity={0.8} transform="rotate(-18 372.4 305.6)" />
    </g>
  )
}

/**
 * Juzu, o rosário com que a enterraram, enrolado no pulso de osso do braço que avança (no espaço da mão, com o antebraço
 * para trás): as contas de madeira em volta do pulso, a conta-mãe (oyadama) embaixo com a borla de seda. A 25% o fio se
 * rompeu: metade das contas falta, a ponta solta pende e uma conta cai de vez em quando. As contas de lá (part back)
 * vão antes do antebraço, para ele passar por dentro da volta.
 */
const BEADS = Array.from({ length: 16 }, (_, k) => (k * 360) / 16)

function Juzu({ s, part }: { s: number; part: 'back' | 'front' }) {
  const broken = s >= 3
  const ring = (a: number): Pt => [-4.4 + Math.cos((a * Math.PI) / 180) * 1.1, 0.3 + Math.sin((a * Math.PI) / 180) * 3.3]
  const kept = BEADS.filter((a) => !broken || a < 200 || a > 300)
  const back = kept.filter((a) => Math.cos((a * Math.PI) / 180) < 0)
  const front = kept.filter((a) => Math.cos((a * Math.PI) / 180) >= 0)
  const bead = (a: number, dark: number) => {
    const [x, y] = ring(a)
    return (
      <g key={a}>
        <circle cx={num(x)} cy={num(y)} r="0.62" fill={shade('#5A3420', dark)} stroke="#20120A" strokeWidth={0.12} />
        <circle cx={num(x - 0.2)} cy={num(y - 0.2)} r="0.18" fill="#E8C8A0" opacity={0.5 * dark} />
      </g>
    )
  }
  // A mão do braço que avança aponta para o aluno, com giro perto de 180°: o -y dela é o chão, e a borla pende para lá.
  if (part === 'back') return <g transform="scale(1 -1)">{back.map((a) => bead(a, 0.6))}</g>
  return (
    <g transform="scale(1 -1)">
      <path d="M-5.4 3.4C-5 4.6 -4.6 5.4 -4.4 6" fill="none" stroke="#3A2214" strokeWidth={0.2} />
      <circle cx="-4.4" cy="4" r="0.95" fill="#4A2A18" stroke="#20120A" strokeWidth={0.14} />
      <circle cx="-4.7" cy="3.7" r="0.28" fill="#E8C8A0" opacity={0.45} />
      {/* A borla (fusa) de fios de seda roxa presos à conta-mãe. */}
      <path d="M-4.4 5C-4.8 6.6 -5 8 -4.6 9.6M-4.4 5C-4.2 6.8 -4.2 8.2 -3.8 9.4M-4.4 5C-4.6 7 -4.4 8.6 -4.2 9.8" fill="none" stroke="#5A2A6A" strokeWidth={0.3} strokeLinecap="round" />
      <path d="M-5 5.2H-3.8" stroke="#D4A84A" strokeWidth={0.4} />
      {front.map((a) => bead(a, 1))}
      {broken && (
        <g>
          {/* A ponta rompida do fio, com as últimas contas escorregando para fora. */}
          <path d="M-4.6 -3C-5.6 -4.4 -6.2 -5.2 -6 -6.6" fill="none" stroke="#C8B89A" strokeWidth={0.14} />
          <circle cx="-5.6" cy="-4.6" r="0.55" fill="#4A2A18" />
          <circle cx="-6" cy="-6" r="0.5" fill="#4A2A18" />
          <circle className="hone-bead-fall" cx="-3.8" cy="2.6" r="0.55" fill="#4A2A18" />
        </g>
      )}
    </g>
  )
}

// Contas do juzu espalhadas no monte, com a borla caída e o fio solto.
const HEAP_BEADS: Pt[] = [[338, 293.4], [342.6, 295], [347, 294.2], [425, 291.6], [430.4, 293.8], [433, 291.2], [356, 296.2], [361.6, 295.6]]

function HeapJuzu() {
  return (
    <g className="hone-piece" style={{ '--i': 9 } as CSSProperties}>
      <path d="M336 292.6C340 294.6 346 295.6 350 294.6C354 293.6 358 295.4 362 295.8" fill="none" stroke="#C8B89A" strokeWidth={0.15} />
      {HEAP_BEADS.map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={num(y + 0.5)} rx="0.8" ry="0.25" fill="#000000" opacity={0.3} />
          <circle cx={x} cy={y} r="0.6" fill="#4A2A18" stroke="#20120A" strokeWidth={0.12} />
          <circle cx={num(x - 0.2)} cy={num(y - 0.2)} r="0.18" fill="#E8C8A0" opacity={0.5} />
        </g>
      ))}
      <circle cx="351" cy="294.4" r="0.95" fill="#4A2A18" stroke="#20120A" strokeWidth={0.14} />
      <path d="M351.6 295C354 295.6 356 296 358 296.6M351.6 295C353.6 296.4 355 297 357 297.4M351.6 295C354.4 295 356.4 295.2 358.6 295.6" fill="none" stroke="#5A2A6A" strokeWidth={0.3} strokeLinecap="round" />
    </g>
  )
}

/**
 * A carta de Shinzaburō dobrada em tira e atada num nó (musubi-bumi), guardada no peito do kimono (futokoro), que
 * aparece entre a gola de lá e o hakoseko: o papel fino com a tinta transparecendo e a pétala de peônia que ela guardou
 * junto. Só na isca: depois ela some com o resto da moça; derrotada, os pedaços queimados ficam no monte.
 */
function Letter() {
  return (
    <g transform="rotate(-24 372 111)">
      <path d="M369.4 117.6L370.6 106.4C370.7 105.6 371.4 105.2 372.2 105.3L374.4 105.6C375.2 105.7 375.6 106.4 375.5 107.2L374.6 118.2Z" fill="#F4EEDC" stroke="#8A7E64" strokeWidth={0.2} />
      <path d="M370.2 110.2C371.6 109.4 373.6 109.6 375.2 110.6L375 112.8C373.4 112 371.6 111.8 370 112.6Z" fill="#E8E0C8" stroke="#8A7E64" strokeWidth={0.18} />
      {/* O nó: a ponta passa por dentro da dobra e sai de lado. */}
      <path d="M375 111.2C376.6 110.6 378 111 378.6 112.2C377.6 112.8 376.4 112.8 375 112.4Z" fill="#F4EEDC" stroke="#8A7E64" strokeWidth={0.18} />
      <path d="M370.8 107.6h3.4M370.6 114.6h3.6M370.4 116.4h3.4" stroke="#2A2420" strokeWidth={0.22} strokeDasharray="0.6 0.3 1.2 0.4" opacity={0.3} />
      <path d="M372.6 105.6L372 118" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.6} />
      <ellipse cx="373.6" cy="115.8" rx="0.8" ry="0.5" fill="#E890A8" opacity={0.7} transform="rotate(30 373.6 115.8)" />
    </g>
  )
}

/**
 * Raízes da cova que vêm presas nela toda noite: pendem da barra do kimono até o chão, com as radicelas, os torrões de
 * terra e uma ou outra enroscada na canela de osso; mais a cada faixa. Balançam de leve no vento. [onde nascem na barra,
 * comprimento, curva, giro]
 */
const ROOTS: [Pt, number, number, number][] = [
  [[356, 288.4], 9, 2.4, -6], [[364.6, 288.8], 7, -2, 4], [[374, 289], 10, 3, -2], [[383.6, 288.8], 6, -1.6, 8],
  [[391.6, 288.4], 9.6, 2.2, -10], [[399.4, 288], 7.4, -2.6, 6], [[404.6, 287.4], 5.4, 1.4, 12], [[360, 288.6], 5, -1, -12],
]

function Roots({ s }: { s: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      {ROOTS.slice(0, 2 + s * 2).map(([[x, y], len, bend, turn], k) => (
        <g key={x} className="hone-root" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${-k * 0.7}s` } as CSSProperties} transform={`rotate(${turn} ${x} ${y})`}>
          <path d={`M${x} ${y}q${bend} ${num(len * 0.5)} ${num(bend * 0.4)} ${len}`} stroke="#3A2A1E" strokeWidth={1.3} />
          <path d={`M${x} ${y}q${bend} ${num(len * 0.5)} ${num(bend * 0.4)} ${len}`} stroke="#7A5E44" strokeWidth={0.4} opacity={0.5} transform="translate(-0.3 0)" />
          {/* Radicelas que saem da raiz em ângulo, cada vez mais finas. */}
          {[0.3, 0.55, 0.8].map((u) => (
            <path key={u} d={`M${num(x + bend * u * 0.9)} ${num(y + len * u)}l${num((noise(k * 7 + u * 10) - 0.5) * 4)} ${num(1.4 + noise(k * 3 + u) * 1.6)}`} stroke="#5A4432" strokeWidth={0.3} />
          ))}
          <path d={`M${num(x + bend * 0.5)} ${num(y + len * 0.45)}c-0.6 0.4 -1 1 -0.8 1.6M${num(x + bend * 0.6)} ${num(y + len * 0.6)}c0.6 0.3 1 0.8 1 1.4`} stroke="#6A5440" strokeWidth={0.15} />
          {k % 2 === 0 && <path d={blob([x + bend * 0.7, y + len * 0.7], 1.1, 0.8, 3400 + k, 0.4)} fill={SOIL} stroke="none" />}
        </g>
      ))}
    </g>
  )
}

/**
 * Pó de osso e lascas que o golpe arranca dela: três nuvens de pó no peito, na cintura e na coxa, cada uma com lascas
 * voando para fora. Só aparecem no golpe (hit).
 */
const DUST: [Pt, number][] = [[[378, 168], 0], [[394, 204], 0.08], [[368, 236], 0.16]]
const CHIPS = Array.from({ length: 5 }, (_, k) => polar(7 + noise(k + 3501) * 6, -150 + k * 60 + noise(k + 3511) * 20))

function HitDust({ lure, bone }: { lure: boolean; bone: string }) {
  const c = lure ? '#F4E8E0' : bone
  return (
    <g>
      {DUST.map(([[x, y], delay]) => (
        <g key={x}>
          {[[0, 0, 3.4], [-2, -1.6, 2.4], [2.2, -0.8, 2.6]].map(([dx, dy, r]) => (
            <circle key={dx} className="hone-dust" cx={x + dx} cy={y + dy} r={r} fill={c} opacity={0.5} style={{ '--to': `${dx * 3}px ${dy * 3 - 4}px`, animationDelay: `${delay}s` } as CSSProperties} />
          ))}
          {CHIPS.map(([dx, dy], k) => (
            <path key={k} className="hone-dust" d={`M${x} ${y}l0.8 -0.6l0.6 0.9l-0.9 0.5Z`} fill={c} stroke={BONE_DARK} strokeWidth={0.1} style={{ '--to': `${num(dx)}px ${num(dy)}px`, animationDelay: `${delay + 0.03}s` } as CSSProperties} />
          ))}
        </g>
      ))}
    </g>
  )
}

// Fagulhas de fogo-fátuo que a lanterna solta quando ela a gira (onda de fogo), caindo em arco para o lado do aluno.
const FLARE_SPARKS = Array.from({ length: 12 }, (_, k): Pt => [-20 - noise(k + 3601) * 60, -14 + noise(k + 3611) * 40])

function FlareSparks({ flame }: { flame: string }) {
  return (
    <g>
      {FLARE_SPARKS.map(([dx, dy], k) => (
        <g key={k} className="hone-spark" style={{ '--to': `${num(dx)}px ${num(dy)}px`, '--k': k } as CSSProperties}>
          <circle cx={HANG[0]} cy={HANG[1] + 22} r={num(0.5 + noise(k + 3621) * 0.6)} fill={flame} />
          <circle cx={HANG[0]} cy={HANG[1] + 22} r="0.25" fill="#FFFFFF" />
        </g>
      ))}
    </g>
  )
}

/**
 * Mãos de osso que saem da terra no abraço, do lado do aluno, como se os outros mortos do cemitério de Yanaka viessem
 * com ela: o rádio e a ulna, o punho, os metacarpos e os dedos de três falanges abertos para agarrar, e a terra que se
 * abre em volta. [base no chão, giro, escala]
 */
const GRAVE_HANDS: [Pt, number, number][] = [[[262, 306], -14, 1], [[292, 312], 8, 0.85], [[236, 314], -4, 0.75]]
const FINGERS: [number, number][] = [[-3.4, -18], [-1.2, -6], [1, 2], [3, 10], [4.6, 34]]

function GraveHands({ bone }: { bone: string }) {
  const def = useDef()
  return (
    <g>
      {GRAVE_HANDS.map(([[x, y], turn, k], i) => (
        <g key={x}>
          <clipPath id={def.id(`hone-grave-${i}`)}><rect x={x - 20} y={y - 40} width="40" height="40" /></clipPath>
          <g clipPath={def.url(`hone-grave-${i}`)}>
            <g className="hone-grave-hand" style={{ '--k': i } as CSSProperties}>
              <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
                <path d={capsule([-1.4, 14], [-1.2, -1], 1, 0.9) + capsule([1.4, 14], [1.2, -1], 0.9, 0.8)} fill={bone} stroke={BONE_DARK} strokeWidth={0.35} />
                <path d={blob([0, -3], 3.6, 2.2, 3700 + i, 0.2)} fill={bone} stroke={BONE_DARK} strokeWidth={0.3} />
                <path d="M-2 -3.4h1.2M0.2 -2.4h1.4M-1.4 -1.8h1" stroke={BONE_DARK} strokeWidth={0.2} />
                {FINGERS.map(([fx, lean], f) => {
                  const len = f === 0 ? 7 : f === 2 ? 11 : 9.6
                  const [a, b, c] = [polar(len * 0.42, -90 + lean), polar(len * 0.32, -90 + lean * 1.3 + (f === 0 ? 0 : -10)), polar(len * 0.26, -90 + lean * 1.5 + (f === 0 ? 0 : -24))]
                  const p0: Pt = [fx, -5]
                  const p1 = add(p0, a)
                  const p2 = add(p1, b)
                  const p3 = add(p2, c)
                  return (
                    <g key={fx}>
                      <path d={capsule(p0, p1, 0.6, 0.5) + capsule(p1, p2, 0.5, 0.42) + capsule(p2, p3, 0.42, 0.3)} fill={bone} stroke={BONE_DARK} strokeWidth={0.25} />
                      <circle cx={num(p1[0])} cy={num(p1[1])} r="0.55" fill={bone} stroke={BONE_DARK} strokeWidth={0.2} />
                      <circle cx={num(p2[0])} cy={num(p2[1])} r="0.45" fill={bone} stroke={BONE_DARK} strokeWidth={0.2} />
                    </g>
                  )
                })}
                <path d="M-3 4C-4 6 -3.6 9 -2.4 11" fill="none" stroke={SOIL} strokeWidth={0.8} opacity={0.7} />
              </g>
            </g>
          </g>
          {/* A terra revirada em volta do buraco, na frente da mão. */}
          <path className="hone-grave-soil" d={blob([x, y + 0.6], 9 * k, 2.2 * k, 3720 + i, 0.4)} fill={SOIL} />
          <path className="hone-grave-soil" d={`M${x - 8 * k} ${y}q${8 * k} ${-3 * k} ${16 * k} 0`} fill="none" stroke="#2A1E14" strokeWidth={0.4} />
        </g>
      ))}
    </g>
  )
}

/**
 * O coração que ela não tem: no peito aberto, entre as costelas, uma chama de fogo-fátuo bate no lugar dele, com o halo,
 * a língua de fogo e o miolo branco; a cada faixa bate mais devagar e mais fraco.
 */
function HeartFlame({ s, flame }: { s: number; flame: string }) {
  const def = useDef()
  return (
    <g style={{ animationDuration: `${1.4 + s * 0.4}s` } as CSSProperties} className="hone-heart">
      <radialGradient id={def.id('hone-heart')}>
        <stop offset="0" stopColor={flame} stopOpacity={0.9} />
        <stop offset="1" stopColor={flame} stopOpacity={0} />
      </radialGradient>
      <circle cx="387" cy="117" r={9 - s} fill={def.url('hone-heart')} />
      <path d="M387 121.6C383.6 120.6 383 117 385 114.6C385.4 116 386.4 116.6 386.8 115.6C386.4 113.4 387.4 111.4 389 110.6C388.6 112.4 390.6 114 390.4 116.8C390.2 119.6 389 121.2 387 121.6Z" fill={flame} opacity={0.85 - s * 0.12} />
      <path d="M387.2 120.4C385.8 119.8 385.6 118 386.6 117C387 117.8 387.6 117.6 387.6 116.8C388.6 117.6 389 119 388.6 119.8C388.2 120.2 387.8 120.4 387.2 120.4Z" fill="#FFFFFF" opacity={0.75} />
    </g>
  )
}

/**
 * A pintura do papel da lanterna, a peônia e a borboleta (botan ni chō) em tinta fina sobre as duas faces de lado, no
 * espaço da lanterna: as pétalas em camadas, o miolo, as folhas recortadas e a borboleta pousando. Por dentro do papel,
 * a sombra do que está lá: na isca uma mariposa presa que bate as asas contra a luz; fora dela, os dedos de uma mão de
 * osso apertando o papel por dentro.
 */
const PEONY_PETALS = Array.from({ length: 7 }, (_, k) => k * (360 / 7))

function LanternPainting({ s, lure }: { s: number; lure: boolean }) {
  const def = useDef()
  const ink = lure ? 1 : 0.6 - s * 0.1
  const petal = (cx: number, cy: number, r: number, a: number) => {
    const [x, y] = add([cx, cy], polar(r, a))
    return `M${cx} ${cy}Q${num(x + Math.cos(((a + 60) * Math.PI) / 180) * r * 0.6)} ${num(y + Math.sin(((a + 60) * Math.PI) / 180) * r * 0.6)} ${num(x)} ${num(y)}Q${num(x + Math.cos(((a - 60) * Math.PI) / 180) * r * 0.6)} ${num(y + Math.sin(((a - 60) * Math.PI) / 180) * r * 0.6)} ${cx} ${cy}Z`
  }
  return (
    <g opacity={ink}>
      <clipPath id={def.id('hone-kiriko-left')}><path d={KIRIKO_FACES[1]} /></clipPath>
      <clipPath id={def.id('hone-kiriko-right')}><path d={KIRIKO_FACES[2]} /></clipPath>
      <g clipPath={def.url('hone-kiriko-left')}>
        {/* A peônia grande, de pétalas em duas voltas, com o miolo dourado. */}
        {PEONY_PETALS.map((a) => <path key={a} d={petal(-5, 23, 3.4, a)} fill="#E07A96" stroke="#A8385A" strokeWidth={0.12} opacity={0.55} />)}
        {PEONY_PETALS.map((a) => <path key={`i${a}`} d={petal(-5, 23, 2.1, a + 25)} fill="#F4A8BC" stroke="#A8385A" strokeWidth={0.1} opacity={0.6} />)}
        <circle cx="-5" cy="23" r="0.8" fill="#E8C060" opacity={0.8} />
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={num(-5 + Math.cos((a * Math.PI) / 180) * 0.5)} cy={num(23 + Math.sin((a * Math.PI) / 180) * 0.5)} r="0.15" fill="#8A5A20" />)}
        {/* Folhas recortadas de três pontas, com a nervura. */}
        <path d="M-6 26.4C-7.6 27.6 -9 28 -10 27.6C-9.4 26.6 -8 26 -6 26.4ZM-3.6 26C-2.6 27.8 -1.2 28.6 0 28.4C-0.6 27.2 -2 26.2 -3.6 26Z" fill="#5A8A5A" opacity={0.6} />
        <path d="M-6 26.4L-9.4 27.4M-3.6 26L-0.6 28.2" stroke="#2E5A34" strokeWidth={0.12} opacity={0.7} />
        <path d="M-5 25.6C-5.2 27.6 -5.6 29.6 -6.4 31.4" fill="none" stroke="#4A6A3A" strokeWidth={0.25} opacity={0.6} />
        {/* Um botão fechado no alto. */}
        <path d="M-8 18.6C-8.8 17.4 -8.4 16.2 -7.4 16.2C-6.6 16.6 -6.6 17.8 -8 18.6Z" fill="#C85A7A" opacity={0.6} />
        <path d="M-8 18.6C-7.6 20 -7 21 -6.2 21.6" fill="none" stroke="#4A6A3A" strokeWidth={0.2} opacity={0.6} />
      </g>
      <g clipPath={def.url('hone-kiriko-right')}>
        {/* A borboleta pintada, de asas abertas, voando para a peônia. */}
        <g transform="translate(5 22) rotate(-24) scale(0.42)">
          <path d={FORE_WING} fill="#2A2430" opacity={0.6} />
          <path d={HIND_WING} fill="#2A2430" opacity={0.6} />
          <g transform="scale(1 -1)">
            <path d={FORE_WING} fill="#2A2430" opacity={0.45} />
            <path d={HIND_WING} fill="#2A2430" opacity={0.45} />
          </g>
          <circle cx="-4.8" cy="-4.6" r="0.8" fill="#B42838" opacity={0.7} />
          <ellipse cx="-1" rx="2.6" ry="0.4" fill="#1A1418" opacity={0.7} />
        </g>
        <path d="M2 28.4C3.6 27 5.6 27 7 28.6M3 30.4C4.6 29.6 6.4 29.8 7.6 31" fill="none" stroke="#5A8A5A" strokeWidth={0.4} opacity={0.4} />
        {/* Três linhas de poema em kana que acompanham a pintura, na margem. */}
        <path d="M8.6 16.6v4M7.6 17.4v3.4M6.6 18v3" stroke="#1A1418" strokeWidth={0.18} strokeDasharray="0.5 0.3" opacity={0.5} />
      </g>
      {/* A sombra de dentro do papel. */}
      {lure ? (
        <g className="hone-lantern-moth" opacity={0.3}>
          <path d="M2.6 19.4C4.4 18 6.4 18.4 6.8 19.8C6.4 21 4.6 21.2 2.6 19.4ZM2.6 19.8C4 21.6 5.6 22.8 6.4 22.2C6.6 21 5 19.8 2.6 19.8Z" fill="#2A1E14" />
          <path d="M2.6 19.6L1.4 19.4M2.4 19.2L1.6 18.4" stroke="#2A1E14" strokeWidth={0.12} />
        </g>
      ) : (
        <g opacity={0.18 + s * 0.08} fill="#0E1410">
          {/* Os dedos que apertam o papel por dentro: cinco manchas compridas que se alargam onde o osso encosta. */}
          {[[-6.4, 17.6, -18], [-4.6, 16.8, -6], [-2.8, 17, 4], [-1.2, 17.8, 14], [-7.6, 21.4, -52]].map(([x, y, a]) => (
            <ellipse key={x} cx={x} cy={y} rx="0.55" ry="2.4" transform={`rotate(${a} ${x} ${y})`} />
          ))}
          <ellipse cx="-4.4" cy="21.2" rx="2.6" ry="1.6" />
        </g>
      )}
    </g>
  )
}

// Textura do crepe (chirimen) da seda: ondinhas miúdas e desencontradas que dão o grão do tecido à saia.
function Chirimen() {
  const def = useDef()
  return (
    <g>
      <pattern id={def.id('hone-crepe')} width="3" height="2.2" patternUnits="userSpaceOnUse">
        <path d="M0 0.6q0.4 -0.3 0.8 0t0.8 0M1.6 1.7q0.4 -0.3 0.8 0t0.6 0" fill="none" stroke="#2A3A48" strokeWidth={0.12} />
        <path d="M0.2 1.4q0.3 0.2 0.6 0M2 0.4q0.3 0.2 0.6 0" fill="none" stroke="#FFFFFF" strokeWidth={0.1} />
      </pattern>
      <path d={SKIRT} fill={def.url('hone-crepe')} opacity={0.18} />
    </g>
  )
}

/**
 * Sombra dos galhos do pinheiro do jardim que a lua joga sobre ela: tufos de agulhas em leque espalhados pela saia,
 * balançando com o vento. Some ao amanhecer.
 */
const NEEDLE_TUFTS: [Pt, number][] = [[[362, 170], -20], [[390, 190], 14], [[370, 232], -6], [[398, 256], 26], [[358, 268], -34]]

function PineShade() {
  const def = useDef()
  return (
    <g clipPath={def.url('hone-skirt-clip')}>
      <g className="hone-pine-shade" fill="none" stroke="#0A1424" strokeLinecap="round" opacity={0.22}>
        {NEEDLE_TUFTS.map(([[x, y], turn], k) => (
          <g key={x} transform={`rotate(${turn} ${x} ${y})`}>
            <path d={`M${x - 12} ${y + 4}Q${x - 4} ${y + 1} ${x + 10} ${y + 2}`} strokeWidth={1.2} />
            {Array.from({ length: 9 }, (_, i) => {
              const [bx, by] = [x - 8 + i * 2, y + 2.6 - i * 0.1]
              const a = -60 - i * 7 + noise(k * 13 + i) * 10
              const [dx, dy] = polar(4 + noise(k * 7 + i) * 2.4, a)
              return <path key={i} d={`M${num(bx)} ${num(by)}l${num(dx)} ${num(dy)}M${num(bx)} ${num(by)}l${num(-dx * 0.6)} ${num(dy)}`} strokeWidth={0.45} />
            })}
          </g>
        ))}
      </g>
    </g>
  )
}

/**
 * Geada da noite fria que pega nela a partir de 50%: os cristais em agulha que crescem na barra, nos ombros e nos geta,
 * cada um com os galhos laterais, e o pó branco em volta. [ponto, giro, tamanho]
 */
const RIME: [Pt, number, number][] = [
  [[354, 288.6], -100, 2.4], [[362, 289.2], -80, 1.8], [[371, 289.4], -95, 2.6], [[380, 289.4], -85, 2], [[389, 289], -100, 2.8],
  [[397, 288.6], -75, 2], [[404, 288], -90, 2.4], [[361, 101.6], -120, 2], [[365.6, 100.4], -100, 1.6], [[396, 101.4], -60, 2],
  [[400.4, 103], -40, 1.6], [[352, 158], -160, 1.8], [[350.4, 186], -170, 1.6], [[406.6, 170], -10, 1.8], [[405.6, 212], 0, 1.6],
]

function Rime({ s }: { s: number }) {
  const shown = RIME.slice(0, s >= 3 ? RIME.length : 9)
  return (
    <g stroke="#E8F4FA" strokeLinecap="round" fill="none">
      {shown.map(([[x, y], a, r]) => {
        const tip = add([x, y], polar(r, a))
        const side = (u: number, d: number) => {
          const p = add([x, y], polar(r * u, a))
          return `M${pt(p)}l${num(Math.cos(((a + d) * Math.PI) / 180) * r * 0.4)} ${num(Math.sin(((a + d) * Math.PI) / 180) * r * 0.4)}`
        }
        return (
          <g key={`${x}${y}`}>
            <path d={`M${x} ${y}L${pt(tip)}`} strokeWidth={0.22} opacity={0.85} />
            <path d={side(0.4, 40) + side(0.4, -40) + side(0.7, 35) + side(0.7, -35)} strokeWidth={0.14} opacity={0.7} />
            <circle cx={x} cy={y} r="0.5" fill="#FFFFFF" stroke="none" opacity={0.35} />
          </g>
        )
      })}
      {/* Pó de geada nas tábuas dos geta. */}
      <path d="M368 291.4h24M347 293.2h23" strokeWidth={0.5} strokeDasharray="0.3 0.9" opacity={0.6} />
    </g>
  )
}

/**
 * Os geta gastos de quem anda toda noite do cemitério até a casa: a tábua rachada no veio, um dente lascado (a lasca no
 * chão) e o hanao de veludo puído, com fios soltos. A partir de 50%.
 */
function WornGeta() {
  return (
    <g fill="none" strokeLinecap="round">
      <path d="M375 291.2l1.6 0.6l1.4 -0.5l1.8 0.6M352 293l1.2 0.5l1.6 -0.4" stroke="#0A0606" strokeWidth={0.3} />
      <path d="M383 291.4h5M357 293.2h6" stroke="#5A4A40" strokeWidth={0.2} opacity={0.6} />
      {/* O dente de trás do geta de cá, lascado na quina. */}
      <path d="M388 294.6l1.4 -0.4l0.4 1.4Z" fill="#2A2420" stroke="none" />
      <path d="M392.6 297.8l1.2 -0.6l0.8 0.6l-0.6 0.8Z" fill="#1A1414" stroke="#3A302A" strokeWidth={0.15} />
      {/* Fios do hanao puído soltos sobre o peito do pé. */}
      <path d="M371.6 289.6c-0.6 -0.8 -0.4 -1.6 0.2 -2M372.4 289.8c0.4 -0.6 1 -0.8 1.6 -0.6M350.6 291.8c-0.6 -0.6 -0.6 -1.4 0 -1.8" stroke="#8A1A24" strokeWidth={0.15} />
    </g>
  )
}

/**
 * A moça que ela foi, por um instante, por cima da morta (a partir de 50%): o rosto de Otsuyu viva, empoado e de olhos
 * baixos, deslocado da caveira como um reflexo fora de lugar, com os ombros do kimono em contorno, aparecendo e sumindo.
 */
function Echo({ censored }: { censored: boolean }) {
  return (
    <g className="hone-echo">
      <g transform="translate(-7 -2)">
        <path d="M357 99C364 96 370 92 373 88M388 89C392 94 398 97 402 100" fill="none" stroke={ONIBI[0]} strokeWidth={0.6} opacity={0.6} />
        <path d="M358 100C352 104 350 112 351 122M401 100C403 108 403 116 402 124" fill="none" stroke={ONIBI[0]} strokeWidth={0.5} opacity={0.4} />
        <g transform={HEAD}>
          <Shimada s={0} lure censored={censored} />
          <Face shape={HONE_FACE} palette={LURE_FACE} expression="weary" id="hone-echo" />
        </g>
      </g>
    </g>
  )
}

/**
 * Chuva da faixa de 25% que a encharca: manchas escuras da seda molhada nos ombros e na barra, o brilho da água
 * escorrendo e gotas que pingam da barra e do obi até o chão. [x da gota, de onde pinga, atraso]
 */
const RAIN_DRIPS: [number, number, number][] = [[356, 289, 0], [369, 289.4, 0.7], [383, 289.4, 1.4], [398, 288.6, 2.1], [366, 150.6, 0.4], [392, 150.8, 1.8]]

function Soaked() {
  const def = useDef()
  return (
    <g>
      <g clipPath={def.url('hone-skirt-clip')}>
        <path d="M350 274C362 270 380 276 392 272C398 270 404 272 408 274V292H350Z" fill="#1A2A3A" opacity={0.25} />
        <path d="M356 160C358 190 356 220 360 250M398 158C400 188 396 222 400 260" fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.18} />
      </g>
      <path d="M356 100C362 98 368 96 372 92M388 92C392 96 396 98 400 100" fill="none" stroke="#1A2A3A" strokeWidth={2.4} opacity={0.18} strokeLinecap="round" />
      {RAIN_DRIPS.map(([x, y, delay]) => (
        <g key={`${x}${y}`}>
          <path d={`M${x} ${y}q-0.5 1 0 1.6q0.5 -0.6 0 -1.6Z`} fill="#C8D8E4" opacity={0.7} />
          <path className="hone-rain-drip" d={`M${x} ${y + 1}q-0.6 1.2 0 2q0.6 -0.8 0 -2Z`} fill="#C8D8E4" style={{ '--fall': `${298 - y}px`, animationDelay: `${delay}s` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}

/**
 * Lesma que sobe pela saia molhada na chuva (25%), deixando o rastro de baba que brilha: a concha em espiral, o corpo
 * mole e os dois pares de tentáculos.
 */
function Slug() {
  return (
    <g>
      <path d="M399 262C398.4 252 399.4 244 398.6 236" fill="none" stroke="#E8F0F4" strokeWidth={0.8} opacity={0.25} strokeLinecap="round" />
      <path d="M399 262C398.4 252 399.4 244 398.6 236" fill="none" stroke="#FFFFFF" strokeWidth={0.2} opacity={0.4} strokeDasharray="1 1.4" />
      <g className="hone-slug">
        <path d="M397.6 236C397 232 397.6 229 399 228C400.4 229 400.6 232 400 236C399.4 237.6 398.2 237.6 397.6 236Z" fill="#7A6A5A" stroke="#3A2E24" strokeWidth={0.2} />
        <path d="M398.4 228.4l-0.8 -1.6M399.6 228.4l0.8 -1.6M398.6 229.2l-0.4 -0.8M399.4 229.2l0.4 -0.8" stroke="#3A2E24" strokeWidth={0.18} strokeLinecap="round" />
        <circle cx="397.6" cy="226.8" r="0.2" fill="#1A1410" />
        <circle cx="400.4" cy="226.8" r="0.2" fill="#1A1410" />
        <path d="M399 232.4a2.2 2.2 0 1 0 0.1 0Z" fill="#B89A6A" stroke="#5A4A30" strokeWidth={0.2} />
        <path d="M399 233.2a1.4 1.4 0 1 1 -0.8 1.6a0.8 0.8 0 1 1 1 -0.6" fill="none" stroke="#5A4A30" strokeWidth={0.15} />
        <path d="M398.4 233.4a0.6 0.6 0 0 1 0.8 -0.4" fill="none" stroke="#FFFFFF" strokeWidth={0.2} opacity={0.6} />
      </g>
    </g>
  )
}

/**
 * Fogo-fátuo nas pontas dos dedos de osso do braço que avança (no espaço da mão), a partir de 50%: uma chaminha em cada
 * dedo, tremendo, com o miolo claro. A mão aponta para trás, então a chama sobe para o +y dela.
 */
const FINGER_TIPS: Pt[] = [[10.4, -2.2], [11.6, -0.6], [11.2, 1.2], [9.8, 2.6]]

function FingerFire({ flame }: { flame: string }) {
  return (
    <g>
      {FINGER_TIPS.map(([x, y], k) => (
        <g key={x} className="hone-finger-fire" style={{ animationDelay: `${-k * 0.17}s` } as CSSProperties}>
          <path d={`M${x} ${y}c-0.8 0.6 -0.9 1.6 -0.3 2.4c0.2 -0.6 0.5 -0.6 0.5 -0.2c0.4 -0.6 0.6 -1.4 -0.2 -2.2Z`} fill={flame} opacity={0.85} />
          <circle cx={x} cy={num(y + 0.5)} r="0.3" fill="#FFFFFF" opacity={0.8} />
        </g>
      ))}
    </g>
  )
}

/**
 * O que os golpes deixam a mais: a fumaça fina que sobe das marcas de sutra queimadas na seda e no osso, e, no golpe do
 * Kaion Nyorai, o pó de ouro que chove sobre ela depois do halo.
 */
function MarkSmoke({ count }: { count: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      {SUTRA_MARKS.slice(0, count).map(([x, y], k) => (
        <path key={`${x}${y}`} className="hone-mark-smoke" d={`M${x} ${y - 3}c-1.4 -2 1.2 -3.6 -0.2 -5.6c-1.2 -1.8 0.8 -3 0 -4.6`} stroke="#C8C0B0" strokeWidth={0.5} style={{ animationDelay: `${-k * 0.9}s` } as CSSProperties} />
      ))}
    </g>
  )
}

const GOLD_DUST = Array.from({ length: 18 }, (_, k): [number, number, number] => [350 + noise(k + 3801) * 60, 50 + noise(k + 3811) * 60, noise(k + 3821) * 0.5])

function GoldDust() {
  return (
    <g>
      {GOLD_DUST.map(([x, y, delay], k) => (
        <g key={k} className="hone-gold-dust" style={{ animationDelay: `${num(0.5 + delay)}s` } as CSSProperties}>
          <circle cx={num(x)} cy={num(y)} r={k % 3 === 0 ? 0.7 : 0.4} fill="#F8D870" />
          {k % 3 === 0 && <path d={`M${num(x - 1.2)} ${num(y)}h2.4M${num(x)} ${num(y - 1.2)}v2.4`} stroke="#FFF4C8" strokeWidth={0.15} />}
        </g>
      ))}
    </g>
  )
}

/**
 * O sopro gelado do abraço: o ar que sai da boca dela em direção ao aluno, uma corrente de névoa com cristais de gelo
 * girando dentro.
 */
const ICE: [Pt, number][] = [[[350, 76], 0.9], [[336, 80], 1.2], [[322, 78], 0.8], [[308, 84], 1.1], [[296, 82], 0.7]]

function ColdBreath() {
  return (
    <g className="hone-cold-breath">
      <path d="M366 76C350 72 336 82 320 78C306 75 296 84 282 82" fill="none" stroke="#D8EEF4" strokeWidth={5} strokeLinecap="round" opacity={0.18} />
      <path d="M366 76C352 74 338 80 324 78C312 76 300 82 288 80" fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" opacity={0.3} />
      {ICE.map(([[x, y], r]) => (
        <g key={x} stroke="#FFFFFF" strokeWidth={0.25} strokeLinecap="round" opacity={0.85}>
          <path d={`M${x - r * 2} ${y}h${r * 4}M${num(x - r)} ${num(y - r * 1.7)}l${num(r * 2)} ${num(r * 3.4)}M${num(x + r)} ${num(y - r * 1.7)}l${num(-r * 2)} ${num(r * 3.4)}`} />
        </g>
      ))}
    </g>
  )
}

/**
 * O que mais fica no monte ao amanhecer: o ihai, a tabuinha laqueada do nome póstumo dela caída de lado com o nome em
 * ouro; a carta de Shinzaburō meio queimada, de bordas enroladas e carvão; a peônia de seda da lanterna jogada na terra;
 * e o orvalho que brilha no monte e seca com o sol.
 */
const KAIMYO = [...'露光院妙心信女']
const HEAP_GLINTS: Pt[] = [[352, 284], [366, 288], [388, 282], [404, 286], [420, 290], [374, 293], [396, 294]]

function HeapRemains() {
  return (
    <g>
      <g className="hone-piece" style={{ '--i': 10 } as CSSProperties} transform="translate(440 289) rotate(-78)">
        <path d="M-2.2 -11L2.2 -11L2.6 8H-2.6Z" fill="#1A1210" stroke="#4A3A30" strokeWidth={0.3} />
        <path d="M-3.2 -12.6C-1.6 -14 1.6 -14 3.2 -12.6L2.6 -11H-2.6Z" fill="#2A1E18" stroke="#C8A050" strokeWidth={0.2} />
        <path d="M-3.6 8H3.6V10.2H-3.6Z" fill="#2A1E18" stroke="#C8A050" strokeWidth={0.2} />
        <path d="M-1.6 -10.2V7.2M1.6 -10.2V7.2" stroke="#C8A050" strokeWidth={0.15} opacity={0.6} />
        {KAIMYO.map((ch, k) => <text key={k} x="0" y={-8.6 + k * 2.4} fontSize="2" textAnchor="middle" fill="#D8B060">{ch}</text>)}
      </g>
      <g className="hone-piece" style={{ '--i': 11 } as CSSProperties}>
        <path d="M398 296.6L404.6 294.8L407 297.6L403.4 299.4L400.6 298.8Z" fill="#E8E0C8" stroke="#2A1E14" strokeWidth={0.2} />
        <path d="M403.4 299.4L407 297.6L406.4 299.6Z" fill="#1A1410" />
        <path d="M398 296.6C397.4 297.4 397.8 298.2 398.6 298.4" fill="none" stroke="#1A1410" strokeWidth={0.6} />
        <path d="M399.6 296.8h3.2M400 297.8h2.6" stroke="#2A2420" strokeWidth={0.2} strokeDasharray="0.6 0.3" opacity={0.5} />
        <path d="M404.6 294.8l0.6 -0.8l0.4 0.6" fill="none" stroke="#3A2A1E" strokeWidth={0.2} />
      </g>
      <g className="hone-piece" style={{ '--i': 12 } as CSSProperties}>
        {PEONY_PETALS.map((a) => {
          const [x, y] = add([336, 290], polar(2.2, a))
          return <ellipse key={a} cx={num(x)} cy={num(y)} rx="1.8" ry="1.1" transform={`rotate(${a} ${num(x)} ${num(y)})`} fill="#E8A0B4" stroke="#A8385A" strokeWidth={0.15} opacity={0.85} />
        })}
        <circle cx="336" cy="290" r="1.2" fill="#F4C8D0" stroke="#A8385A" strokeWidth={0.15} />
        <path d="M333 291.6C330 293 327 293.4 324 292.8" fill="none" stroke="#4A6A3A" strokeWidth={0.4} />
        <path d="M328 292.4c-1 -1.4 -0.6 -2.4 0.6 -2.6c0.6 1 0.4 2 -0.6 2.6Z" fill="#5A8A5A" />
      </g>
      {HEAP_GLINTS.map(([x, y], k) => (
        <g key={x} className="hone-heap-glint" style={{ animationDelay: `${k * 0.6}s` } as CSSProperties}>
          <circle cx={x} cy={y} r="0.5" fill="#FFF4E0" />
          <path d={`M${x - 1.4} ${y}h2.8M${x} ${y - 1.4}v2.8`} stroke="#FFF4E0" strokeWidth={0.12} />
        </g>
      ))}
    </g>
  )
}

/**
 * O lamento do yūrei (urameshiya, "que rancor"), em kana que sai da boca dela e se desfaz no ar, a partir de 75%: cada
 * sílaba sobe e se apaga com o seu atraso, cada vez mais trêmula.
 */
const MOAN = [...'うらめしや…']

function Moan({ s }: { s: number }) {
  return (
    <g fontSize="5" fill="#C8E4EC" fontFamily="serif">
      {MOAN.map((ch, k) => (
        <text key={k} className="hone-moan" x={346 - k * 6} y={76 + (k % 2) * 3} style={{ animationDelay: `${k * 0.35}s`, '--shake': `${s * 0.4}px` } as CSSProperties}>{ch}</text>
      ))}
    </g>
  )
}

// Fumaça que sai pelo alto da lanterna fora da isca: o fogo-fátuo não queima, mas o papel chamuscado solta fios cinza.
function LanternSmoke({ s }: { s: number }) {
  return (
    <g fill="none" strokeLinecap="round" stroke="#8A9498">
      {[0, 1, 2].slice(0, s).map((k) => (
        <path key={k} className="hone-lantern-smoke" d={`M${HANG[0] + k - 1} ${HANG[1] + 6}c-2 -3 2 -5 0 -8c-2 -3 1 -5 -1 -8`} strokeWidth={0.6 + k * 0.2} style={{ animationDelay: `${k * 1.3}s` } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * O amarrilho da lanterna na ponta da vara: o cordão enrolado em espiras com o nó de botão (agemaki) e as duas pontas
 * com borlas, e o guizo de latão (suzu) que pende dele e balança, com a fenda e a bolinha dentro. Na isca o latão brilha;
 * fora dela escurece e, a 25%, o guizo cai e só resta o cordão.
 */
function PoleKnot({ s, lure }: { s: number; lure: boolean }) {
  const b = POLE[1]
  const brass = lure ? ['#E8C060', '#A87A20'] : ['#9A8A5A', '#5A4A2A']
  const at = add(b, [-2.6, 3.8])
  return (
    <g strokeLinecap="round">
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${num(b[0] - 1.6 + k * 0.8)} ${num(b[1] + 1.6 - k * 1.2)}l2 1.2`} stroke="#8A1A24" strokeWidth={0.7} />)}
      <path d={`M${num(b[0] - 1)} ${num(b[1] + 1)}c-1.2 0.2 -1.8 1.2 -1.4 2.2c0.6 0.8 1.8 0.6 2.2 -0.2c0.4 -1 -0.2 -1.8 -0.8 -2Z`} fill="#A82230" stroke="#5E0E1A" strokeWidth={0.2} />
      <path d={`M${num(b[0] - 1.8)} ${num(b[1] + 3)}c-0.6 2 -0.4 4 0.2 5.6M${num(b[0] - 0.6)} ${num(b[1] + 3)}c0.4 1.8 0.4 3.4 0 5`} fill="none" stroke="#A82230" strokeWidth={0.4} />
      <path d={`M${num(b[0] - 2.4)} ${num(b[1] + 8.4)}h1.4l-0.2 2.4h-1Z M${num(b[0] - 1.2)} ${num(b[1] + 7.8)}h1.4l-0.2 2.4h-1Z`} fill="#C8283A" />
      {(lure || s < 3) && (
        <g className="hone-suzu" style={{ transformOrigin: `${num(at[0])}px ${num(at[1])}px` } as CSSProperties}>
          <path d={`M${pt(at)}v2.2`} stroke="#5E0E1A" strokeWidth={0.3} />
          <circle cx={num(at[0])} cy={num(at[1] + 3.6)} r="1.6" fill={brass[0]} stroke={brass[1]} strokeWidth={0.25} />
          <path d={`M${num(at[0] - 1.6)} ${num(at[1] + 3.6)}h3.2`} stroke={brass[1]} strokeWidth={0.2} />
          <path d={`M${num(at[0] - 0.9)} ${num(at[1] + 4.4)}h1.8`} stroke="#1A1208" strokeWidth={0.35} />
          <circle cx={num(at[0])} cy={num(at[1] + 4.4)} r="0.3" fill="#1A1208" />
          <circle cx={num(at[0] - 0.6)} cy={num(at[1] + 3)} r="0.4" fill="#FFFFFF" opacity={lure ? 0.7 : 0.25} />
        </g>
      )}
    </g>
  )
}

// Fogo-fátuo nas pegadas fora da isca: uma chaminha azul em cada geta marcada na terra, mais fraca nas mais velhas.
function FootFlames({ s, flame }: { s: number; flame: string }) {
  return (
    <g>
      {STEPS.slice(0, 6 - s).map(([[x, y], age], k) => (
        <g key={x} className="hone-foot-flame" opacity={num(age * 0.8)} style={{ animationDelay: `${-k * 0.31}s` } as CSSProperties}>
          <ellipse cx={x} cy={y} rx="3.4" ry="0.9" fill={flame} opacity={0.25} />
          <path d={`M${x} ${y - 5}c1.4 1.4 1.6 3 0.6 4.4c-0.6 0.6 -1.6 0.6 -2 -0.2c-0.4 -1.2 0.2 -2 0.6 -2.4c0 0.8 0.4 1 0.8 0.6c0.2 -0.8 0.2 -1.6 0 -2.4Z`} fill={flame} opacity={0.8} />
          <ellipse cx={x} cy={y - 1} rx="0.4" ry="0.7" fill="#FFFFFF" opacity={0.7} />
        </g>
      ))}
    </g>
  )
}

/**
 * O rastro da lanterna no ataque de fogo: três cópias dela, cada vez mais fracas, ficando para trás no arco do balanço
 * (só a forma de favo e o brilho, sem detalhe).
 */
const TRAIL = [[-14, 6, -24], [-26, 14, -40], [-36, 24, -54]]

function LanternTrail({ lit }: { lit: string }) {
  return (
    <g>
      {TRAIL.map(([dx, dy, turn], k) => (
        <g key={k} className="hone-lantern-trail" style={{ '--k': k } as CSSProperties} transform={`translate(${HANG[0] + dx} ${HANG[1] + dy}) rotate(${turn})`}>
          <circle cy="20" r="10" fill={lit} opacity={0.15} />
          <path d={KIRIKO} fill="none" stroke={lit} strokeWidth={0.6} />
          <path d={KIRIKO_EDGES} fill="none" stroke={lit} strokeWidth={0.3} />
          <path d="M0 16C2.4 19 2.6 22 1.6 24.6C1 26 -1 26 -1.6 24.6C-2.6 22 -2.2 19 0 16Z" fill={lit} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

/**
 * Sombra comprida dela que a lanterna joga no chão para o lado do aluno (fora da isca): o corpo, o cabelo solto e o braço
 * que avança com os dedos em garra, deitados na terra; ela se estica e se encolhe devagar, mais escura a cada faixa.
 */
function LongShadow({ s }: { s: number }) {
  return (
    <g className="hone-long-shadow" opacity={0.16 + s * 0.05}>
      <path d="M372 296C352 293 330 294 304 292C290 291 276 292 262 294C256 295 254 297 260 298.4C276 300 300 300 322 300C340 300 356 299.4 372 298Z" fill="#05070C" />
      {/* A cabeça e o cabelo esparramado na ponta. */}
      <path d="M262 294C256 290 248 290 244 293C242 296 246 299 252 299C256 299.4 260 298.4 262 297Z" fill="#05070C" />
      <path d="M246 293C240 291 234 292 228 291M246 296C238 296 232 298 224 297M248 298C242 300 236 302 230 302" fill="none" stroke="#05070C" strokeWidth={1.2} strokeLinecap="round" />
      {/* O braço que avança e os dedos de osso. */}
      <path d="M300 292C292 287 284 284 274 283L273 284.6C282 286 290 289 298 294Z" fill="#05070C" />
      {[-4, -2, 0, 2].map((dy, k) => <path key={k} d={`M274 ${283.6 + dy * 0.2}l-${6 - k * 0.6} ${dy}l-1.6 ${dy * 0.4 + 0.8}`} fill="none" stroke="#05070C" strokeWidth={0.6} strokeLinecap="round" />)}
      <path d="M330 297C324 302 318 304 312 304M342 297C340 302 336 305 332 306" fill="none" stroke="#05070C" strokeWidth={0.8} opacity={0.6} />
    </g>
  )
}

/**
 * Borboletas bordadas na saia da isca (a peônia está na lanterna e no obi; a borboleta fecha o par): o contorno em fio
 * de ouro couchado (koma-nui) e o enchimento em seda furta-cor. Desbotam com a estampa.
 */
const EMBROIDERED: [Pt, number, number][] = [[[366, 196], -20, 0.5], [[394, 238], 18, 0.42], [[360, 270], -8, 0.38]]

function EmbroideredButterflies({ fade }: { fade: number }) {
  return (
    <g opacity={1 - fade * 0.8}>
      {EMBROIDERED.map(([[x, y], turn, k]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
          {[-1, 1].map((flip) => (
            <g key={flip} transform={`scale(1 ${flip})`}>
              <path d={HIND_TAIL} fill="#8AA8D8" />
              <path d={HIND_WING} fill="#B8C8E8" />
              <path d={FORE_WING} fill="#E8D0E0" />
              <path d={FORE_WING} fill="none" stroke="#D4A84A" strokeWidth={0.5} />
              <path d={HIND_WING} fill="none" stroke="#D4A84A" strokeWidth={0.5} />
              <path d={FORE_VEINS} fill="none" stroke="#D4A84A" strokeWidth={0.2} opacity={0.7} />
              <circle cx="-4.8" cy="-4.6" r="0.8" fill="#C8283A" />
            </g>
          ))}
          <ellipse cx="-1" rx="3" ry="0.5" fill="#5A4214" />
          <path d="M1.8 0Q3.6 -1.4 4.6 -3.2M1.8 0Q3.6 1.4 4.6 3.2" fill="none" stroke="#D4A84A" strokeWidth={0.3} />
        </g>
      ))}
    </g>
  )
}

/**
 * O kamon da casa Iijima no alto da lanterna, pintado em preto num círculo: três folhas de peônia girando (mitsu-botan),
 * cada uma com a nervura em reserva.
 */
function LanternMon() {
  return (
    <g transform="translate(0 14) scale(1 0.6)">
      <circle r="3.4" fill="none" stroke="#1A1418" strokeWidth={0.4} opacity={0.75} />
      {[0, 120, 240].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M0 -0.4C-1.6 -1 -2.2 -2.4 -1.2 -2.9C-0.4 -3.2 0.4 -2.6 0.6 -1.8C1.2 -2.6 2.2 -2.4 2.2 -1.6C2 -0.8 1 -0.2 0 -0.4Z" fill="#1A1418" opacity={0.75} />
          <path d="M0 -0.4L-0.4 -2.4" stroke="#F6EEDA" strokeWidth={0.15} />
        </g>
      ))}
    </g>
  )
}

/**
 * Espelho de mão de bronze (tekagami), também enterrado com ela, caído no monte ao amanhecer: o disco com a borda, o
 * cabo enrolado em fio, o verso com o relevo de peônia e um pedaço da face polida virado para o céu, que pega o rosa da
 * manhã. Tem uma rachadura.
 */
function HandMirror() {
  const def = useDef()
  return (
    <g className="hone-piece" style={{ '--i': 13 } as CSSProperties} transform="translate(424 294) rotate(-16) scale(1 0.42)">
      <linearGradient id={def.id('hone-mirror-face')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F8E0C8" />
        <stop offset=".5" stopColor="#C8A890" />
        <stop offset="1" stopColor="#8A7A92" />
      </linearGradient>
      <path d="M5 1.2L13 3L13 5.2L5 3.6Z" fill="#5A3A1A" stroke="#2A1A0A" strokeWidth={0.2} />
      {[6.4, 7.8, 9.2, 10.6, 12].map((x) => <path key={x} d={`M${x} ${num(1.5 + (x - 5) * 0.23)}v2.2`} stroke="#C8A050" strokeWidth={0.4} />)}
      <circle r="6" fill="#8A6A3A" stroke="#3A2A14" strokeWidth={0.5} />
      <circle r="5.2" fill={def.url('hone-mirror-face')} />
      <path d="M-3 -3.6C-1 -4.6 1.4 -4.4 3 -3" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.6} />
      <path d="M-1 -5L0.4 -2.4L-0.6 0.4L1 3" fill="none" stroke="#3A2A14" strokeWidth={0.25} />
      <circle r="6" fill="none" stroke="#C8A050" strokeWidth={0.3} opacity={0.6} />
    </g>
  )
}

/**
 * Incenso que alguém acendeu no monte ao amanhecer: o feixe de varetas fincado na terra, a ponta em brasa e a fumaça que
 * sobe em fio e se abre.
 */
function Incense() {
  return (
    <g>
      {[-1, 0, 1].map((k) => (
        <g key={k}>
          <path d={`M${414 + k * 0.8} 298L${414.6 + k * 1.4} 288`} stroke="#4A6A3A" strokeWidth={0.4} />
          <circle cx={414.6 + k * 1.4} cy="288" r="0.35" fill="#F08A2A" className="hone-ember" />
          <path className="hone-incense-smoke" d={`M${414.6 + k * 1.4} 287.6c-1.6 -3 1.6 -5 0 -8c-1.4 -3 1.2 -5 -0.4 -8c-1.4 -2.4 0.6 -4 -0.6 -6`} fill="none" stroke="#D8D0C8" strokeWidth={0.35} strokeLinecap="round" style={{ animationDelay: `${(k + 1) * 0.8}s` } as CSSProperties} />
        </g>
      ))}
      <path d="M411 298C413 297 416 297 418 298" stroke="#2A1E14" strokeWidth={0.6} fill="none" />
      <path d="M412 298.4l-1 1.2M417 298.4l1 1.2" stroke="#8A8278" strokeWidth={0.3} opacity={0.6} />
    </g>
  )
}

/**
 * Corvo que pousa no monte quando o dia já clareou (o último a cair, --i alto) e bica o que sobrou: o bico grosso de corvo-da-selva (hashibuto-garasu), a testa
 * alta, o olho, as penas de reflexo azulado nas asas dobradas, a cauda e os pés em garra; a cabeça abaixa e levanta.
 */
function HeapCrow() {
  return (
    <g className="hone-piece" style={{ '--i': 40, '--from': '60px -60px' } as CSSProperties} transform="translate(402 276)">
      <path d="M-6 6.6l-1.2 2.4M-6 6.6l0.2 2.6M-6 6.6l1.2 2.2M-2.4 6.8l-1 2.4M-2.4 6.8l0.4 2.6M-2.4 6.8l1.4 2" stroke="#1A1A1E" strokeWidth={0.35} strokeLinecap="round" />
      <path d="M-6.2 3.6V6.6M-2.6 3.8V6.8" stroke="#1A1A1E" strokeWidth={0.5} />
      <path d="M-12 -2C-14 -2.4 -16.4 -2 -18 -1C-16.4 -0.2 -14 0.2 -12 0Z" fill="#0E0E12" />
      <path d="M-11 -4C-8 -6.4 -2 -6.6 1 -4.2C3 -2.4 2.6 1.6 0 3.6C-3 5.4 -8 5.2 -11 2.6C-12.6 1 -12.6 -2.4 -11 -4Z" fill="#141418" />
      <path d="M-9.6 -3.6C-6 -5 -2 -4.6 0 -2.6C-2.4 -1 -6.4 -0.8 -9.6 -2Z" fill="#1E2230" />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${-9 + k * 2.2} ${-2.6 + k * 0.2}c0.8 1 1.6 1.4 2.6 1.4`} fill="none" stroke="#3A4A6A" strokeWidth={0.25} opacity={0.7} />)}
      <path d="M-10 -0.6C-7 0.4 -3 0.6 0 -0.6" fill="none" stroke="#3A4A6A" strokeWidth={0.3} opacity={0.6} />
      <g className="hone-crow-peck">
        <path d="M0 -3C1 -6 4 -7.4 6 -6.4C7.4 -5.6 7.6 -3.6 6.4 -2.2C5 -0.8 2 -0.4 0 -1.2Z" fill="#141418" />
        <path d="M5.4 -6C7.2 -6.6 9.4 -6 10.8 -4.6C9.4 -4 7.6 -3.8 6 -3.8Z" fill="#1E1E24" />
        <path d="M6 -3.8C7.6 -3.8 9.4 -4 10.8 -4.6C9.6 -3 7.6 -2.4 6.2 -2.8Z" fill="#0A0A0E" />
        <path d="M5.4 -5.6C7.2 -6 9 -5.6 10.4 -4.6" fill="none" stroke="#5A6A8A" strokeWidth={0.2} opacity={0.6} />
        <circle cx="4.6" cy="-4.6" r="0.55" fill="#2A2A30" />
        <circle cx="4.7" cy="-4.7" r="0.2" fill="#C8D0E0" />
      </g>
    </g>
  )
}

/**
 * Rã (kajika) na beira da poça na isca, com a garganta que pulsa e o olho de pupila horizontal; quando a moça se revela
 * ela pula na água e some.
 */
function Frog({ reveal }: { reveal: boolean }) {
  return (
    <g className={reveal ? 'hone-frog-jump' : undefined} transform="translate(331 301)">
      <path d="M-3.4 0.6C-4.4 1.4 -5.4 1.6 -6 1.2M-3 0.8C-3.6 1.8 -4.4 2.4 -5.2 2.4" fill="none" stroke="#4A5A3A" strokeWidth={0.5} strokeLinecap="round" />
      <path d="M-3.6 0.4C-3.6 -1.6 -1.6 -2.8 0.6 -2.6C2.6 -2.4 3.6 -1.2 3.4 0.4C3 1.6 1 2 -1 1.8C-2.6 1.6 -3.6 1.4 -3.6 0.4Z" fill="#6A7A4A" stroke="#3A4A2A" strokeWidth={0.2} />
      <path d="M-2.4 -1.6C-1 -2.2 0.8 -2.2 2 -1.6" fill="none" stroke="#8A9A5A" strokeWidth={0.3} opacity={0.7} />
      {[[-1.6, -0.4], [0.4, -1], [1.6, 0.2]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.3" fill="#3A4A2A" opacity={0.6} />)}
      <path d="M2.4 1.2C3 1.8 3.8 2 4.4 1.8M2 1.4C2.4 2.2 2.8 2.6 3.4 2.6" fill="none" stroke="#4A5A3A" strokeWidth={0.4} strokeLinecap="round" />
      <ellipse className="hone-frog-throat" cx="3" cy="0.8" rx="0.8" ry="0.5" fill="#C8C89A" />
      <circle cx="2.4" cy="-1.6" r="0.75" fill="#8A9A5A" stroke="#3A4A2A" strokeWidth={0.15} />
      <ellipse cx="2.5" cy="-1.6" rx="0.45" ry="0.2" fill="#1A1A10" />
      <circle cx="2.3" cy="-1.8" r="0.15" fill="#FFFFFF" opacity={0.8} />
    </g>
  )
}

/**
 * No abraço o cabelo solto chicoteia para o lado do aluno: mechas compridas que saem da cabeça e se esticam no ar, cada
 * uma desenhada como um traço que corre (dash) e se recolhe.
 */
const LASH: [string, number][] = [
  ['M388 48C370 40 350 44 330 40C316 38 304 42 292 40', 1.6],
  ['M392 56C374 54 356 60 336 56C322 54 310 58 296 58', 1.2],
  ['M394 64C378 66 360 74 342 72C328 70 316 76 302 78', 1.4],
  ['M386 42C372 32 354 30 338 26C326 24 314 26 304 22', 1],
]

function HairLash() {
  return (
    <g fill="none" strokeLinecap="round" stroke={HAIR_INK}>
      {LASH.map(([d, w], k) => (
        <g key={d}>
          <path className="hone-lash" d={d} strokeWidth={w} pathLength={1} style={{ '--k': k } as CSSProperties} />
          <path className="hone-lash" d={d} strokeWidth={w * 0.3} stroke={HAIR_SHEEN} opacity={0.5} pathLength={1} style={{ '--k': k } as CSSProperties} transform="translate(0 -0.4)" />
        </g>
      ))}
    </g>
  )
}

/**
 * Bolor da cova na seda a partir de 50%: manchas felpudas cinza-esverdeadas na saia, cada uma com o halo mais claro e os
 * fiapos que irradiam, onde a seda ficou úmida na terra.
 */
const SILK_MOLD: [Pt, number][] = [[[360, 226], 3.4], [[396, 214], 2.6], [[372, 262], 4], [[390, 280], 3], [[356, 280], 2.4], [[402, 252], 2]]

function SilkMold({ s }: { s: number }) {
  const def = useDef()
  return (
    <g clipPath={def.url('hone-skirt-clip')}>
      {SILK_MOLD.slice(0, s * 2).map(([[x, y], r], k) => (
        <g key={x}>
          <path d={blob([x, y], r * 1.5, r * 1.2, 3900 + k, 0.4)} fill="#8A9A80" opacity={0.18} />
          <path d={blob([x, y], r, r * 0.8, 3910 + k, 0.5)} fill="#5A6A52" opacity={0.4} />
          {Array.from({ length: 10 }, (_, i) => {
            const [dx, dy] = polar(r * (0.8 + noise(k * 11 + i) * 0.6), i * 36 + noise(k + i) * 20)
            return <path key={i} d={`M${x} ${y}l${num(dx)} ${num(dy)}`} stroke="#C8D4BC" strokeWidth={0.12} opacity={0.5} />
          })}
          <circle cx={x - r * 0.3} cy={y - r * 0.2} r={num(r * 0.3)} fill="#D8E0C8" opacity={0.35} />
        </g>
      ))}
    </g>
  )
}

// O rastro que a barra arrasta na terra do portão até ela, por cima das pegadas: duas faixas de lama alisada.
function HemTrail() {
  return (
    <g fill="none" strokeLinecap="round" opacity={0.3}>
      <path d="M404 297C430 297.6 456 299 480 299.6C500 300 516 301 530 301.4" stroke="#2A2218" strokeWidth={3} />
      <path d="M404 296.4C432 296.8 458 298 486 298.6C506 299 520 300 532 300.4" stroke="#6A5A48" strokeWidth={0.5} />
      <path d="M410 298.6C436 299.4 462 300.6 490 301" stroke="#6A5A48" strokeWidth={0.3} strokeDasharray="4 3" />
    </g>
  )
}

/**
 * A luz quente da lanterna no rosto e no pescoço da moça (só na isca): o lado de cá do rosto, virado para a lanterna,
 * fica dourado, e a sombra da mandíbula desce para o pescoço.
 */
function FaceGlow() {
  const def = useDef()
  return (
    <g>
      <radialGradient id={def.id('hone-face-glow')} cx="388" cy="70" r="14" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={CANDLE[1]} stopOpacity={0.28} />
        <stop offset="1" stopColor={CANDLE[1]} stopOpacity={0} />
      </radialGradient>
      <ellipse className="nezu-glow" cx="388" cy="70" rx="12" ry="16" fill={def.url('hone-face-glow')} />
      <path d="M378 83C381 84.6 384 84.6 386.4 83" fill="none" stroke="#B88A7A" strokeWidth={0.8} opacity={0.2} strokeLinecap="round" />
    </g>
  )
}

// Dente que cai da boca a cada golpe a partir de 50%: um molar com as duas raízes, girando até o chão.
function FallingTooth({ bone }: { bone: string }) {
  return (
    <g className="hone-tooth">
      <path d="M369 78.4C368.6 77.4 369.2 76.6 370.2 76.6C371.2 76.6 371.8 77.4 371.4 78.4L371.2 80L370.6 79L370.2 80.4L369.6 79Z" fill={bone} stroke={BONE_DARK} strokeWidth={0.15} />
      <path d="M369.6 77.4h1.2" stroke={BONE_DARK} strokeWidth={0.1} />
    </g>
  )
}

/**
 * Raios da lanterna na isca: a luz que passa pelas faces do papel abre leques finos para baixo e para os lados, que pulsam
 * com a chama.
 */
const RAYS: [number, number][] = [[200, 9], [222, 7], [246, 10], [292, 8], [318, 6], [340, 9]]

function LanternRays() {
  const def = useDef()
  const c: Pt = [HANG[0], HANG[1] + 22]
  return (
    <g className="hone-rays">
      <radialGradient id={def.id('hone-ray')} cx={c[0]} cy={c[1]} r="60" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={CANDLE[0]} stopOpacity={0.22} />
        <stop offset="1" stopColor={CANDLE[0]} stopOpacity={0} />
      </radialGradient>
      {RAYS.map(([a, w]) => {
        const [p, q] = [add(c, polar(60, a - w / 2)), add(c, polar(60, a + w / 2))]
        return <path key={a} d={`M${pt(c)}L${pt(p)}L${pt(q)}Z`} fill={def.url('hone-ray')} />
      })}
    </g>
  )
}

// Miasma do abraço: anéis de névoa roxa que se abrem do corpo dela para fora.
function Miasma() {
  return (
    <g fill="none">
      {[0, 1, 2].map((k) => (
        <ellipse key={k} className="hone-miasma" cx="378" cy="180" rx="34" ry="90" stroke="#6A5A8A" strokeWidth={3 - k} style={{ '--k': k } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * A armação da lanterna de peônia caída no monte: o favo de bambu de lado com as hastes partidas, o papel rasgado
 * pendurado nas faces, as tiras do rabo espalhadas na terra e a vela apagada que rolou para fora.
 */
function HeapLantern() {
  return (
    <g className="hone-piece" style={{ '--i': 8 } as CSSProperties} transform="translate(452 288) rotate(72) scale(0.8)">
      <path d={KIRIKO} fill="#E8E0CC" opacity={0.5} />
      <path d="M-10 14L0 20L10 14M0 20V27M-10 14V26L-4 29.6M10 14V22" fill="none" stroke="#3A2A1A" strokeWidth={0.7} strokeLinecap="round" />
      <path d="M0 8L10 14M0 8L-10 14" fill="none" stroke="#3A2A1A" strokeWidth={0.7} />
      <path d="M10 22l1.6 1.4M0 27l1 2.4" stroke="#3A2A1A" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M-8 16L-2 19.6L-3 24L-6.6 23.4L-8.4 20Z" fill="#F4EEE0" stroke="#B8AC94" strokeWidth={0.2} />
      <path d="M2 21L8 18L7.6 21L5 23.6L3.4 22.2L2.4 24Z" fill="#F4EEE0" stroke="#B8AC94" strokeWidth={0.2} />
      <path d="M-6.6 23.4l-1 1.4l1.6 0.4" fill="none" stroke="#2A1E14" strokeWidth={0.3} />
      <path d="M-8 8.4L0 3.6L8 8.4L6.4 9.6H-6.4Z" fill="#1A1210" />
      {[[-2, 34, 6], [1, 36, -4], [4, 33, 14]].map(([x, len, turn]) => (
        <path key={x} d={`M${x} 30l${turn * 0.3} ${len * 0.5}l1.4 0.4l${-turn * 0.3} ${-len * 0.5}Z`} fill="#F4EEE0" stroke="#B8AC94" strokeWidth={0.15} />
      ))}
      <path d="M12 12h3.4v6.4H12Z" fill="#F0E8D4" stroke="#8A7E64" strokeWidth={0.2} />
      <path d="M13.7 12v-1.4" stroke="#1A1410" strokeWidth={0.3} />
    </g>
  )
}

/**
 * Ipomeia (asagao) que cresce do chão por cima dos ossos e abre ao amanhecer, a flor do verão de Obon: o caule que se
 * enrola, as folhas em coração com as nervuras, as gavinhas, um botão torcido e duas flores em trombeta azul com a
 * estrela branca na garganta, que se abrem devagar.
 */
const ASAGAO_LEAVES: [Pt, number, number][] = [[[358, 291], -30, 1], [[372, 284.6], 20, 0.8], [[386, 281.4], -10, 0.9], [[398, 285], 40, 0.7]]
const ASAGAO_FLOWERS: [Pt, number][] = [[[378, 279], -20], [[394, 279.6], 12]]

function Asagao() {
  return (
    <g className="hone-piece" style={{ '--i': 15, '--from': '0 6px' } as CSSProperties}>
      <path d="M352 298C354 292 360 290 364 288C370 285 376 286 380 282C384 279 390 280 394 282C398 284 402 282 404 278" fill="none" stroke="#4A7A3A" strokeWidth={0.6} />
      <path d="M364 288c1 -1.6 2.6 -1.8 3 -0.6c0.2 1 -1 1.2 -1.4 0.4M394 282c1.4 -1 2.6 -0.6 2.6 0.4c-0.2 0.8 -1.2 0.8 -1.4 0.2" fill="none" stroke="#5A8A4A" strokeWidth={0.25} />
      {ASAGAO_LEAVES.map(([[x, y], turn, k]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
          <path d="M0 0C-2.4 -1 -4 -3 -3.4 -5C-2.8 -6.4 -1 -6.4 0 -5C1 -6.4 2.8 -6.4 3.4 -5C4 -3 2.4 -1 0 0Z" fill="#5A8A4A" stroke="#2E5A2A" strokeWidth={0.2} />
          <path d="M0 0V-5M0 -2L-2 -3.6M0 -2L2 -3.6M0 -3.6L-1.4 -5M0 -3.6L1.4 -5" fill="none" stroke="#2E5A2A" strokeWidth={0.12} />
        </g>
      ))}
      <path d="M404 278c0.6 -1.4 0.4 -2.6 -0.4 -3.4c0.4 -1.2 1.4 -1.6 2 -1" fill="#7A6AA8" stroke="#4A3A7A" strokeWidth={0.2} />
      {ASAGAO_FLOWERS.map(([[x, y], turn], k) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <g className="hone-bloom" style={{ animationDelay: `${7 + k * 1.4}s` } as CSSProperties}>
            <path d="M-1 3L-3.6 -2.4C-2.6 -3.8 2.6 -3.8 3.6 -2.4L1 3Z" fill="#5A6AC8" />
            <ellipse cy="-2.6" rx="3.8" ry="1.4" fill="#6A7AD8" stroke="#3A3A9A" strokeWidth={0.2} />
            <ellipse cy="-2.6" rx="1.4" ry="0.5" fill="#F0F0FF" />
            {[0, 72, 144, 216, 288].map((a) => <path key={a} d={`M0 -2.6l${num(Math.cos((a * Math.PI) / 180) * 3.6)} ${num(Math.sin((a * Math.PI) / 180) * 1.3)}`} stroke="#F0F0FF" strokeWidth={0.25} opacity={0.8} />)}
            <ellipse cy="-2.4" rx="3.6" ry="1.2" fill="none" stroke="#C8D0FF" strokeWidth={0.15} opacity={0.6} />
          </g>
          <path d="M-0.8 3L0 4.6L0.8 3" fill="#4A7A3A" />
        </g>
      ))}
    </g>
  )
}

/**
 * O amuleto (omamori) que pende do obijime na isca, presente do templo de Shin-banzui-in: o saquinho de brocado vermelho
 * com o cordão em laço, os caracteres em ouro e o padrão de nuvens. Fora da isca ele já não protege ninguém: chamuscado,
 * com o brocado furado e o cordão partido de um lado.
 */
function Omamori({ s, lure }: { s: number; lure: boolean }) {
  const burnt = !lure && s >= 1
  const cloth = burnt ? ['#4A1A1A', '#2A0E0E'] : ['#B82434', '#7A0E1E']
  return (
    <g transform="translate(379 142) rotate(-8)">
      <path d={burnt ? 'M0 0C-0.6 1.6 -1.2 2.4 -2 3' : 'M0 0C-0.6 1.6 -1.2 2.4 -2 3M0 0C0.6 1.6 1.2 2.4 2 3'} fill="none" stroke={burnt ? '#5A4A3A' : '#E8C060'} strokeWidth={0.35} />
      <path d="M-1 0.4c-1 -0.8 -1 -1.8 0 -2c0.6 0 1 0.6 1 1.6c0 -1 0.4 -1.6 1 -1.6c1 0.2 1 1.2 0 2" fill="none" stroke={burnt ? '#5A4A3A' : '#E8C060'} strokeWidth={0.3} />
      <path d="M-2.6 3H2.6L2.8 11.6C1.6 12.4 -1.6 12.4 -2.8 11.6Z" fill={cloth[0]} stroke={cloth[1]} strokeWidth={0.25} />
      <path d="M-2.6 3L-2 4.4H2L2.6 3" fill={cloth[1]} />
      {!burnt && (
        <g>
          {[5.6, 8, 10.2].map((y) => <path key={y} d={`M-1.8 ${y}c0.4 -0.6 1 -0.6 1.2 0c0.2 -0.6 0.8 -0.6 1.2 0c0.2 -0.6 0.8 -0.6 1.2 0`} fill="none" stroke="#E8A040" strokeWidth={0.15} opacity={0.6} />)}
          <path d="M-0.8 5h1.6v6h-1.6Z" fill="#F4E8C8" opacity={0.85} />
          {[5.8, 7.4, 9, 10.4].map((y) => <path key={y} d={`M-0.4 ${y}h0.8`} stroke="#7A0E1E" strokeWidth={0.25} />)}
          <path d="M-2.4 3.4L-2.2 11.2" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.3} />
        </g>
      )}
      {burnt && (
        <g>
          <path d="M0.6 8.4c0.8 -0.4 1.4 0.2 1.2 1c-0.2 0.8 -1.2 1 -1.6 0.4c-0.4 -0.6 -0.2 -1.2 0.4 -1.4Z" fill="#0A0606" />
          <path d="M-1.6 5.4c0.6 -0.2 1 0.2 0.8 0.8c-0.4 0.4 -1 0.2 -1 -0.2Z" fill="#0A0606" />
          <path d="M0.6 8.4c0.8 -0.4 1.4 0.2 1.2 1M-1.6 5.4c0.6 -0.2 1 0.2 0.8 0.8" fill="none" stroke="#F08A2A" strokeWidth={0.2} opacity={0.7} />
          <path d="M-2.8 11.6C-1.6 12.4 1.6 12.4 2.8 11.6L2.4 10.6C1 11.2 -1 11.2 -2.4 10.6Z" fill="#100808" />
          <path d="M2 3c0.6 0.6 1.2 0.8 1.6 0.6" fill="none" stroke="#5A4A3A" strokeWidth={0.3} />
        </g>
      )}
    </g>
  )
}

/**
 * O leque redondo (uchiwa) enfiado atrás do obi, nas costas, que só a isca usa na noite quente de Obon: a folha de papel
 * com a ipomeia pintada, as varetas de bambu em leque que se veem pelo papel e o cabo. Desenhado antes do corpo, só a
 * borda de cima aparece por trás da cintura.
 */
function Uchiwa() {
  return (
    <g transform="translate(404 116) rotate(18)">
      <path d="M0 10L0.4 22" stroke="#8A6A3A" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M-7 2C-7 -4 -3.6 -7.4 0 -7.4C3.6 -7.4 7 -4 7 2C7 6 4 9.4 0 10C-4 9.4 -7 6 -7 2Z" fill="#F4EEE0" stroke="#8A6A3A" strokeWidth={0.4} />
      {[-60, -40, -20, 0, 20, 40, 60].map((a) => {
        const [dx, dy] = polar(7, a - 90)
        return <path key={a} d={`M0 9.6l${num(dx)} ${num(dy + 1.6)}`} stroke="#C8B490" strokeWidth={0.25} opacity={0.6} />
      })}
      <path d="M-2 4C-4 2 -4.4 -1.6 -2.4 -3C-1.2 -3.6 0.2 -2.8 0 -1.4C1.4 -2.6 3.4 -2 3.4 -0.2C3.4 1.8 1.4 3.4 -2 4Z" fill="#5A6AC8" />
      <ellipse cx="-0.4" cy="0" rx="0.9" ry="0.7" fill="#F0F0FF" />
      <path d="M2 4C3 4.8 4.4 4.6 5 3.4M-3 4.4C-4 5.4 -5 5.6 -5.6 5" fill="none" stroke="#4A7A3A" strokeWidth={0.4} />
      <path d="M4 3.6c0.8 -0.8 1.8 -0.6 1.8 0.2c-0.2 1 -1.4 1 -1.8 -0.2Z" fill="#5A8A4A" />
      <path d="M-6.4 -0.6C-6 -4.4 -3.4 -6.6 0 -6.8" fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.5} />
    </g>
  )
}

/**
 * A mortalha branca (kyōkatabira) por baixo do kimono a partir de 50%: a barra aparece sob a seda podre, com os
 * caracteres em sânscrito (bonji) a tinta, e se esfiapa nas pontas.
 */
const BONJI = ['M0 0c1 -1 2 0 1 1l-1 1.4h2', 'M0 0h2M1 0v2.4c0 0.6 -0.8 0.6 -1 0', 'M0 1c0.6 -1.4 2 -1.4 2 0c0 1 -1 1.6 -2 1.4', 'M0 0l1 2.4l1 -2.4M1 2.4v0.6']

function Shroud({ s }: { s: number }) {
  return (
    <g>
      <path d="M353 278C366 279.6 390 279.6 405 278L406 291C392 292.4 368 292.6 352 291.4Z" fill="#E8E4D8" />
      <path d="M352 291.4C356 290.6 358 292.6 362 291.8C366 291 368 293 372 292.2C376 291.4 380 293.2 384 292.4C388 291.6 392 293 396 292.2C400 291.4 403 292.4 406 291" fill="none" stroke="#B8B0A0" strokeWidth={0.4} />
      {BONJI.slice(0, s).map((d, k) => <path key={k} d={d} transform={`translate(${358 + k * 11} ${287.4 + (k % 2) * 0.6})`} fill="none" stroke="#2A2420" strokeWidth={0.35} strokeLinecap="round" />)}
      {[356, 368, 381, 394, 402].map((x, k) => <path key={x} d={`M${x} ${291.6 + (k % 2) * 0.6}l${k % 2 ? 0.6 : -0.4} ${1.6 + k * 0.2}`} stroke="#D8D2C4" strokeWidth={0.2} />)}
    </g>
  )
}

// Lascas de osso que a luta arranca e vão ficando no chão, mais a cada faixa.
const BONE_CHIPS: [Pt, number][] = Array.from({ length: 12 }, (_, k): [Pt, number] => [[346 + noise(k + 3501) * 66, 294 + noise(k + 3521) * 5], noise(k + 3541) * 180])

function BoneChips({ s, bone }: { s: number; bone: string }) {
  return (
    <g>
      {BONE_CHIPS.slice(0, s * 3).map(([[x, y], turn], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(turn)})`}>
          <path d={k % 3 ? 'M-1 0L0.2 -0.5L1.2 0.2L0 0.6Z' : 'M-1.4 -0.2L1.2 -0.5L1.4 0.2L-1.2 0.4Z'} fill={bone} stroke={BONE_DARK} strokeWidth={0.12} />
          <path d="M-0.6 0.4h1.2" stroke="#05070C" strokeWidth={0.3} opacity={0.3} />
        </g>
      ))}
    </g>
  )
}

/**
 * Pedaços do sutra que o golpe de sutra arranca: tiras de papel com caracteres em tinta que voam do peito dela e caem
 * girando, cada uma com o seu destino.
 */
const SCRAPS = Array.from({ length: 8 }, (_, k) => ({ to: `${num((noise(k + 3601) - 0.3) * 60)}px ${num(-20 + noise(k + 3611) * 60)}px`, turn: noise(k + 3621) * 360 }))

function SutraScraps() {
  return (
    <g>
      {SCRAPS.map(({ to, turn }, k) => (
        <g key={k} className="hone-scrap" style={{ '--to': to, '--k': k } as CSSProperties}>
          <g transform={`translate(378 150) rotate(${num(turn)})`}>
            <path d="M-1 -3L1.2 -2.8L1 3L-1.2 2.8Z" fill="#F4ECD8" stroke="#B8A88A" strokeWidth={0.12} />
            {[-1.8, -0.4, 1, 2.2].map((y) => <path key={y} d={`M-0.4 ${y}h0.8`} stroke="#1A1410" strokeWidth={0.3} />)}
          </g>
        </g>
      ))}
    </g>
  )
}

// Folhas e pétalas boiando na poça, que a água leva devagar de um lado para o outro.
const FLOATERS: [Pt, string, number][] = [[[338, 305], '#A83A2A', 20], [[356, 307.6], '#E8A8B8', -30], [[370, 304.6], '#7A8A3A', 60]]

function Floaters() {
  return (
    <g>
      {FLOATERS.map(([[x, y], color, turn], k) => (
        <g key={x} className="hone-floater" style={{ animationDelay: `${-k * 3}s` } as CSSProperties}>
          <ellipse cx={x} cy={y + 0.4} rx="2" ry="0.4" fill="#05070C" opacity={0.3} />
          <path d={k === 1 ? `M${x - 1.4} ${y}C${x - 1} ${y - 0.8} ${x + 1} ${y - 0.8} ${x + 1.4} ${y}C${x + 1} ${y + 0.4} ${x - 1} ${y + 0.4} ${x - 1.4} ${y}Z` : `M${x - 2} ${y}C${x - 1} ${y - 0.9} ${x + 1} ${y - 0.9} ${x + 2} ${y}C${x + 1} ${y + 0.5} ${x - 1} ${y + 0.5} ${x - 2} ${y}Z`} fill={color} transform={`rotate(${turn / 6} ${x} ${y})`} />
          {k !== 1 && <path d={`M${x - 1.8} ${y}H${x + 1.8}`} stroke={shade(color, -0.3)} strokeWidth={0.12} />}
          <ellipse className="hone-ripple" cx={x} cy={y} rx="3" ry="0.6" fill="none" stroke="#C8D8E8" strokeWidth={0.12} opacity={0.4} />
        </g>
      ))}
    </g>
  )
}

/**
 * Crisântemos brancos deixados sobre o monte ao amanhecer, a flor dos mortos: três hastes com as folhas recortadas e as
 * flores de pétalas finas em várias voltas, o miolo amarelo, e uma pétala solta caída ao lado.
 */
function HeapKiku() {
  return (
    <g className="hone-piece" style={{ '--i': 16, '--from': '0 -10px' } as CSSProperties} transform="translate(368 294) rotate(-70)">
      {[-3, 0, 3].map((dx, k) => (
        <g key={dx}>
          <path d={`M${dx * 0.4} 14C${dx * 0.6} 8 ${dx} 4 ${dx} 0`} fill="none" stroke="#4A7A3A" strokeWidth={0.5} />
          <path d={`M${dx * 0.6} 8c-1.6 -0.4 -2.4 0.4 -2.6 1.4c1 0 1.6 -0.4 2.6 -1.4ZM${dx * 0.5} 10c1.6 -0.2 2.4 0.6 2.4 1.6c-1 0 -1.6 -0.6 -2.4 -1.6Z`} fill="#5A8A4A" stroke="#2E5A2A" strokeWidth={0.12} />
          <g transform={`translate(${dx} ${-k * 0.6}) scale(${1 - k * 0.12})`}>
            {Array.from({ length: 16 }, (_, i) => {
              const [x, y] = polar(3.4, i * 22.5)
              return <path key={i} d={`M0 0L${num(x)} ${num(y)}`} stroke="#F4F2EA" strokeWidth={0.7} strokeLinecap="round" />
            })}
            {Array.from({ length: 10 }, (_, i) => {
              const [x, y] = polar(2, i * 36 + 18)
              return <path key={i} d={`M0 0L${num(x)} ${num(y)}`} stroke="#E8E4D4" strokeWidth={0.6} strokeLinecap="round" />
            })}
            <circle r="0.9" fill="#E8C040" />
            <circle r="0.4" fill="#C89A20" />
          </g>
        </g>
      ))}
      <path d="M6 6l1.6 0.4" stroke="#F4F2EA" strokeWidth={0.6} strokeLinecap="round" />
    </g>
  )
}

// Orvalho que brilha nos ossos ao amanhecer, em contas que pegam o rosa do céu.
const DAWN_DEW: Pt[] = [[352, 288], [364, 284.6], [376, 286], [388, 283], [400, 288.4], [358, 292], [394, 291]]

function DawnDew() {
  return (
    <g>
      {DAWN_DEW.map(([x, y], k) => (
        <g key={x}>
          <circle cx={x} cy={y} r="0.6" fill="#F8E8E0" opacity={0.7} />
          <circle className="hone-heap-glint" cx={x - 0.2} cy={y - 0.2} r="0.25" fill="#FFFFFF" style={{ animationDelay: `${k * 0.5}s` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}

/**
 * Brasas que chovem depois do ataque de fogo: pontinhos laranja que caem da lanterna e se apagam no chão, cada um com
 * o seu tempo.
 */
const EMBERS = Array.from({ length: 10 }, (_, k): [Pt, number] => [[HANG[0] - 30 + noise(k + 3701) * 50, HANG[1] + 30 + noise(k + 3711) * 20], noise(k + 3721)])

function EmberRain() {
  return (
    <g>
      {EMBERS.map(([[x, y], d], k) => (
        <circle key={k} className="hone-ember-fall" cx={num(x)} cy={num(y)} r={num(0.4 + d * 0.4)} fill={k % 2 ? CANDLE[2] : CANDLE[1]} style={{ '--k': num(d), '--fall': `${num(294 - y)}px` } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * Furos de traça na seda a partir de 25%: buracos de borda roída na saia, por onde se vê o escuro de dentro, com fiapos
 * soltos na borda; abrem-se mais a cada faixa.
 */
const MOTH_HOLES: [Pt, number][] = [[[364, 206], 1.6], [[390, 230], 1.2], [[376, 250], 2], [[358, 244], 1], [[398, 268], 1.4], [[368, 276], 1.1]]

function MothHoles({ s }: { s: number }) {
  const def = useDef()
  return (
    <g clipPath={def.url('hone-skirt-clip')}>
      {MOTH_HOLES.slice(0, s * 2).map(([[x, y], r], k) => (
        <g key={x}>
          <path d={blob([x, y], r * 1.4, r * 1.1, 3800 + k, 0.5)} fill="#8A7A60" opacity={0.3} />
          <path d={blob([x, y], r * (0.8 + s * 0.15), r * (0.6 + s * 0.12), 3810 + k, 0.6)} fill="#0A080C" />
          {[0, 90, 200, 300].map((a) => {
            const [dx, dy] = polar(r, a + k * 17)
            return <path key={a} d={`M${num(x + dx)} ${num(y + dy)}l${num(dx * 0.4)} ${num(dy * 0.4 + 0.6)}`} stroke="#D8D4C8" strokeWidth={0.12} />
          })}
        </g>
      ))}
    </g>
  )
}

// Cera da vela que escorre pelo fundo da lanterna na isca e pinga, cada gota caindo no seu tempo.
function WaxDrips() {
  return (
    <g>
      <path d="M-1.6 32c0 1.4 -0.4 2 0 2.8c0.4 0.6 0.8 0 0.8 -0.8M1 32c0.2 0.8 0.6 1.2 0.4 1.8" fill="none" stroke="#F4ECD4" strokeWidth={0.6} strokeLinecap="round" />
      {[[-1.2, 0], [1.4, 1.6]].map(([x, d]) => (
        <ellipse key={x} className="hone-wax" cx={x} cy="35" rx="0.35" ry="0.5" fill="#F4ECD4" style={{ animationDelay: `${d}s` } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * Riscos de unha no chão a partir de 50%, de quando a mão de osso se arrastou pela terra atrás do aluno: quatro sulcos
 * paralelos com a terra levantada na borda.
 */
const SCRATCHES: Pt[] = [[318, 297], [296, 299.6]]

function NailScratches() {
  return (
    <g strokeLinecap="round" fill="none">
      {SCRATCHES.map(([x, y]) => (
        <g key={x}>
          {[0, 1, 2, 3].map((k) => (
            <g key={k}>
              <path d={`M${x} ${y + k * 0.9}C${x - 4} ${y + k * 0.9 - 0.2} ${x - 8} ${y + k * 0.9 + 0.3} ${x - 12 + k} ${y + k * 0.9}`} stroke="#1A140E" strokeWidth={0.5} />
              <path d={`M${x} ${y + k * 0.9 - 0.4}C${x - 4} ${y + k * 0.9 - 0.6} ${x - 8} ${y + k * 0.9 - 0.1} ${x - 12 + k} ${y + k * 0.9 - 0.4}`} stroke="#6A5A48" strokeWidth={0.2} />
            </g>
          ))}
          <path d={`M${x + 0.6} ${y - 0.4}c0.6 1 0.6 2.4 0 3.6`} stroke="#4A3A2A" strokeWidth={0.6} />
        </g>
      ))}
    </g>
  )
}

/**
 * Casulo pendurado na vara a partir de 50%, de alguma lagarta que confundiu a vara do morto com um galho: o fio, o
 * casulo de seda enrolada e a mariposa que, a 75%, já saiu e deixou a casca rasgada.
 */
function PoleCocoon({ s }: { s: number }) {
  const at = mixPt(POLE[0], POLE[1], 0.55)
  return (
    <g transform={`translate(${pt(at)})`}>
      <path d="M0 0V3" stroke="#D8D4C8" strokeWidth={0.12} />
      <path d="M-1 3C-1.4 5 -1.2 7.6 0 8.4C1.2 7.6 1.4 5 1 3Z" fill="#C8BCA0" stroke="#8A7E64" strokeWidth={0.15} />
      {[4.2, 5.4, 6.6, 7.6].map((y) => <path key={y} d={`M-1.1 ${y}c0.6 0.4 1.6 0.4 2.2 0`} fill="none" stroke="#8A7E64" strokeWidth={0.1} />)}
      {s >= 3 && <path d="M-1.2 7.2L0 8.4L1.2 7.2L0.4 7.8L0 6.8L-0.4 7.8Z" fill="#2A2218" />}
    </g>
  )
}

/**
 * A geada que corre pelo chão do pé dela até o aluno no abraço: veios brancos que se ramificam e crescem como traço,
 * depois somem.
 */
const FROST_VEINS = ['M356 296C340 295 324 297 304 296C292 295.6 282 297 270 296', 'M340 295.4l-4 -2.4M322 296.6l-3 2.2M304 296l-5 -1.8M286 296.4l-3 2', 'M360 298C344 299 330 298.4 312 300C300 301 290 300 278 301']

function FrostCrawl() {
  return (
    <g fill="none" stroke="#E8F4FA" strokeLinecap="round">
      {FROST_VEINS.map((d, k) => <path key={k} className="hone-frost-crawl" d={d} strokeWidth={0.5 - k * 0.1} pathLength={1} style={{ '--k': k } as CSSProperties} />)}
    </g>
  )
}

/**
 * A casca vazia de cigarra (utsusemi) agarrada na vara, a imagem budista do corpo oco que fica quando a vida vai embora:
 * o dorso rachado por onde o bicho saiu, os olhos salientes, as patas da frente em gancho e os segmentos do ventre, em
 * âmbar translúcido.
 */
function Utsusemi() {
  const at = mixPt(POLE[0], POLE[1], 0.3)
  return (
    <g transform={`translate(${pt(at)}) rotate(-56) scale(0.9)`}>
      <path d="M-1.6 1.6l-1.4 1.4l-0.4 1M1.6 1.6l1.4 1.4l0.4 1M-1.8 -0.6l-1.8 -0.2l-0.6 -1M1.8 -0.6l1.8 -0.2l0.6 -1M-1.4 3.4l-1 1.8M1.4 3.4l1 1.8" fill="none" stroke="#8A5A1E" strokeWidth={0.3} strokeLinecap="round" />
      <path d="M0 -3C2 -3 2.4 -1 2.2 1C2 3.4 1.4 5.6 0 6.6C-1.4 5.6 -2 3.4 -2.2 1C-2.4 -1 -2 -3 0 -3Z" fill="#C88A3A" opacity={0.75} stroke="#7A4A14" strokeWidth={0.2} />
      {[2, 3.2, 4.4, 5.4].map((y) => <path key={y} d={`M${num(-1.9 + y * 0.2)} ${y}h${num(3.8 - y * 0.4)}`} stroke="#7A4A14" strokeWidth={0.15} />)}
      <path d="M0 -2.6V1.4" stroke="#3A2208" strokeWidth={0.5} />
      <path d="M-0.4 -2.4L0 1.2L0.4 -2.4" fill="#F0C88A" opacity={0.5} />
      <circle cx="-1.6" cy="-2.6" r="0.6" fill="#A86A2A" stroke="#5A3A10" strokeWidth={0.15} />
      <circle cx="1.6" cy="-2.6" r="0.6" fill="#A86A2A" stroke="#5A3A10" strokeWidth={0.15} />
      <path d="M-1.4 -1.4C-0.6 -1 0.6 -1 1.4 -1.4" fill="none" stroke="#FFFFFF" strokeWidth={0.2} opacity={0.4} />
    </g>
  )
}

/**
 * Caracol que sobe nos ossos ao amanhecer, deixando o rastro brilhante: a concha em espiral com as faixas, o corpo
 * úmido e os dois pares de tentáculos com os olhos na ponta.
 */
function HeapSnail() {
  return (
    <g className="hone-snail">
      <g transform="translate(356 290)">
        <path d="M6 1.6C10 1.4 14 2 18 1.6" fill="none" stroke="#E8E4F0" strokeWidth={0.6} opacity={0.4} />
        <path d="M-3 1.6C-1 2.2 4 2.2 6 1.6C6.4 0.6 5.6 -0.2 4.4 -0.2L-1.6 0C-2.6 0 -3.4 0.6 -3 1.6Z" fill="#8A7A68" />
        <path d="M-2.4 0L-3.6 -2.2M-1.8 0L-2.4 -2.6M-3 1L-4.2 0.6M-2.8 1.4L-4 1.6" fill="none" stroke="#8A7A68" strokeWidth={0.35} strokeLinecap="round" />
        <circle cx="-3.6" cy="-2.2" r="0.25" fill="#2A2420" />
        <circle cx="-2.4" cy="-2.6" r="0.25" fill="#2A2420" />
        <circle cx="2" cy="-1.4" r="2.6" fill="#B8865A" stroke="#5A3A1E" strokeWidth={0.2} />
        <path d="M2 -1.4m-1.8 0a1.8 1.8 0 1 1 3.6 0a1.2 1.2 0 1 1 -2.4 0a0.6 0.6 0 1 1 1.2 0" fill="none" stroke="#5A3A1E" strokeWidth={0.25} />
        <path d="M0 -3C1 -3.8 2.6 -3.8 3.6 -3" fill="none" stroke="#F4D8B0" strokeWidth={0.3} opacity={0.6} />
        </g>
    </g>
  )
}

/**
 * Vaga-lumes que a lanterna atrai na isca: dois bichinhos de corpo escuro e ventre aceso que rondam a luz, piscando cada
 * um no seu ritmo. Fora da isca o fogo-fátuo os espanta.
 */
const LURE_FIREFLIES: [Pt, number][] = [[[HANG[0] - 16, HANG[1] + 12], 0], [[HANG[0] + 12, HANG[1] + 30], 1.1]]

function LureFireflies() {
  return (
    <g>
      {LURE_FIREFLIES.map(([[x, y], d]) => (
        <g key={x} className="hone-firefly" style={{ animationDelay: `${-d * 2}s` } as CSSProperties}>
          <circle className="hone-firefly-blink" cx={x} cy={y} r="2.4" fill="#D8F070" opacity={0.25} style={{ animationDelay: `${d}s` } as CSSProperties} />
          <ellipse cx={x - 0.4} cy={y} rx="0.8" ry="0.4" fill="#1A1810" />
          <circle className="hone-firefly-blink" cx={x + 0.5} cy={y} r="0.45" fill="#F0FF90" style={{ animationDelay: `${d}s` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}
