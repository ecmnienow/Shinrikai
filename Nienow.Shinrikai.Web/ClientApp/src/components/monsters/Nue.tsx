import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, capsule, curveOf, dist, frame, slice, fringe, furStrokes, ik, noise, num, pathOf, polar, pt, samples, shade, STILL, taper, taperEdges, wrap, steadyLoops, type Pt, type Shape } from '../battle/art'
import { stageOf, type DragonEvent } from './Dragon'
import { Seiryoden } from '../scenes/Seiryoden'
import { LURE } from './TamamoNoMae'

// Corpo de tanuki (mesclado, barriga clara, sela escura nos ombros), cabeça de macaco-japonês (rosto vermelho num
// colar de pelo cinza), patas de tigre e cauda de serpente (mamushi); tudo desbota a cada faixa.
const FUR = ['#7A6450', '#745F4D', '#6B5A4B', '#5F5449', '#544D46']
const BELLY = ['#C9B391', '#C1AC8D', '#B4A38A', '#A69A87', '#968E82']
const RUFF = ['#9A8C7C', '#948778', '#8A8074', '#7D776F', '#6E6A66']
const RING = ['#D8D0C4', '#D0C9BE', '#C2BDB4', '#B0ACA6', '#9A9894']
const FACE = ['#D9534F', '#CF5A54', '#BD655F', '#A66E69', '#8C736F']
const TIGER = ['#D98A2B', '#D08530', '#BF8040', '#A67B50', '#8C7560']
const TIGER_FAR = ['#A9661C', '#A26422', '#946230', '#80603F', '#6C5C4C']
const CREAM = ['#F0E4CC', '#E8DDC7', '#DAD1BF', '#C6C0B4', '#ACA9A2']
const SNAKE = ['#5E6B34', '#5E6838', '#5E6340', '#5B5C48', '#56554D']
const SNAKE_BELLY = ['#D9CF8C', '#D1C88C', '#C2BC8E', '#AFAC90', '#9A998E']
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.2, 1.5, 2, 2.8, 2.8]
const DARK = '#2A211B'
const STRIPE = '#1C130D'
const EDGE = '#3A2E25'
const BLOOD = '#7E1F19'

// Corpo de quadrúpede, de perfil para a esquerda: peito, sela dos ombros, dorso, garupa e a pança caída do tanuki.
const TORSO: Shape = {
  start: [268, 150],
  segs: [
    [[296, 140], [330, 136], [362, 140]],
    [[396, 144], [432, 144], [454, 158]],
    [[472, 170], [478, 198], [466, 218]],
    [[456, 234], [432, 240], [406, 240]],
    [[372, 248], [332, 254], [302, 242]],
    [[278, 232], [260, 212], [258, 190]],
    [[256, 172], [258, 158], [268, 150]],
  ],
}
const torso = (k: number) => curveOf(TORSO, k)
const TORSO_PATH = pathOf(TORSO)
const BELLY_PATH = 'M300 226 C326 240 368 242 404 232 C428 228 446 226 460 220 C452 236 430 242 406 241 C372 248 332 255 300 242 C282 234 270 222 264 206 C276 216 288 222 300 226Z'
// Sela escura dos ombros, a marca do tanuki, que desce até o alto das patas de tigre.
const SADDLE = 'M276 156 C300 146 330 144 352 150 C362 162 362 178 354 192 C338 184 312 182 292 188 C282 180 276 168 276 156Z'
const SPINE_STREAK = 'M300 146 C340 140 400 142 446 158 C420 152 380 150 340 150 C324 150 310 150 300 146Z'
const BARE = 'M326 206 C334 200 346 202 348 210 C350 218 340 222 332 219 C326 216 323 211 326 206Z'

// Cabeça de macaco em três quartos, olhando para a esquerda: colar de pelo, rosto vermelho, focinho saliente.
const HEAD: Shape = {
  start: [236, 84],
  segs: [
    [[258, 82], [280, 98], [282, 122]],
    [[284, 146], [268, 166], [244, 170]],
    [[222, 174], [200, 164], [194, 146]],
    [[188, 128], [204, 86], [236, 84]],
  ],
}
const HEAD_PATH = pathOf(HEAD)
const FACE_SHAPE: Shape = {
  start: [192, 128],
  segs: [
    [[194, 112], [206, 104], [220, 104]],
    [[232, 104], [240, 112], [242, 124]],
    [[244, 138], [240, 152], [232, 160]],
    [[224, 168], [210, 170], [200, 164]],
    [[190, 158], [186, 142], [192, 128]],
  ],
}
const FACE_PATH = pathOf(FACE_SHAPE)
const MUZZLE = 'M184 140 C186 132 196 130 206 132 C214 134 218 142 216 150 C214 160 204 166 194 164 C186 162 182 150 184 140Z'
const BROW_RIDGE = 'M192 122 C198 112 214 108 230 112 C236 114 240 118 240 122 C230 118 214 117 200 122 C196 124 193 125 192 122Z'
const WRINKLES = 'M202 111 Q214 107 228 109 M205 107 Q215 104 225 105 M234 132 Q238 140 236 148 M230 152 Q226 158 220 161'
const BRIDGE = 'M212 122 Q209 130 203 134'
const NOSTRILS = 'M188.5 141 q1.2 -2 3 -.6 q-.6 2 -3 .6Z M195 142 q1.4 -2 3.2 -.5 q-.7 2 -3.2 .5Z'
const EAR = 'M258 108 C264 102 274 106 274 116 C274 126 266 130 260 126 C256 122 255 113 258 108Z'
const EAR_INNER = 'M261 112 C265 108 270 111 270 117 C270 123 265 125 262 122 C260 119 259 115 261 112Z'
const EAR_TORN = 'M258 108 C262 104 266 104 268 106 L266 111 L271 110 C273 112 274 114 274 116 C274 126 266 130 260 126 C256 122 255 113 258 108Z'
// Orelha do lado de lá: só a ponta aparece, atrás do colar, à esquerda do alto da cabeça.
const FAR_EAR = 'M210 100 C207 93 210 87 216 88 C219 90 219 95 217 100Z'
const FAR_EAR_INNER = 'M211.6 97.6 C210 93.6 211.8 90.6 214.8 91.2 C216.2 92.8 216.2 95.4 215 97.6Z'

// Expressões da boca: em repouso, a careta de dentes à mostra (o macaco ameaça arreganhando os lábios), o grito do
// ataque e o ranger de dor do golpe.
const MOUTH_REST = 'M186 154 Q196 158 210 155'
const GRIN = 'M184 150 Q198 145 214 151 Q201 163 186 158Z'
const GRIN_TEETH = 'M186 151.5 Q198 148 212 151.6 L211 154 Q198 151.5 187 154.6Z M190 152 l1 4 l1.4 -4.4 M207 151.4 l.8 4.2 l1.2 -4.4'
const SCREAM = 'M183 147 Q196 141 213 147 Q215 161 201 170 Q186 169 183 147Z'
const SCREAM_TEETH = 'M186 147.6 l1.6 5 l1.8 -5.6 M208 146.8 l-.4 5.6 l2.6 -5 M192 166.6 l1.5 -3.5 l1.5 3.8'
const SCREAM_TONGUE = 'M188 164 Q197 158 207 163 Q201 169 190 167Z'
const OUCH = 'M185 151 Q198 148 213 152 Q199 158 186 155Z'
const OUCH_TEETH = 'M186 152.4 Q198 149.8 212 152.5 M189 151.6 V154.5 M193 151 V154.6 M197 150.7 V154.7 M201 150.8 V154.7 M205 151.2 V154.5 M209 151.8 V154'
const SLACK = 'M188 155 Q197 160 210 157'

const RUFF_FRINGE = join(fringe([curveOf(HEAD, 0), curveOf(HEAD, 3)], 13, 6, -1, -1, 300), fringe([curveOf(HEAD, 1), curveOf(HEAD, 2)], 16, 9, -1, 1, 310))
const FACE_RING = fringe([curveOf(FACE_SHAPE, 0), curveOf(FACE_SHAPE, 1), curveOf(FACE_SHAPE, 2), curveOf(FACE_SHAPE, 3)], 11, 5, -1, 1, 320)
const HEAD_FUR = furStrokes(186, 80, 286, 176, 4.5, (x, y) => angleOf([214, 136], [x, y]), 31)
// Direção do pelo no tronco: para trás no dorso, virando para baixo pelo flanco.
const TORSO_FLOW = (x: number, y: number) => (y < 186 ? 6 + (x - 360) * 0.05 : 30 + (y - 186) * 0.8)
const TORSO_FUR = furStrokes(254, 134, 480, 256, 6, TORSO_FLOW, 32)
// Pelo curto do tigre na espádua e na coxa, descendo pela perna.
const TIGER_FUR = [furStrokes(262, 170, 340, 262, 4.5, () => 84, 41), furStrokes(396, 160, 490, 262, 4.5, () => 96, 42)]
const TORSO_LOCKS = locks(262, 140, 476, 238, 11, TORSO_FLOW, 34)
// Volume do tronco sob o luar: espádua e anca acesas, o vazio do flanco entre as costelas e a coxa, as costelas sob o
// pelo e a sombra que a barriga faz no próprio corpo. Tudo desfocado dentro do contorno.
const LIT = 'M282 166C296 152 322 150 338 160C344 172 336 186 320 190C302 192 286 182 282 166Z M404 160C424 150 450 154 462 170C466 186 456 198 440 198C420 196 404 180 404 160Z'
const HOLLOW = 'M392 172C400 186 404 204 400 226C394 230 386 224 384 212C382 196 384 182 392 172Z'
const RIBS = 'M338 178Q352 196 350 222M354 176Q368 194 366 220M370 174Q382 192 380 218'
const UNDER = 'M272 214C300 230 360 236 420 230C440 228 456 222 468 210'
const BACK_FRINGE = fringe([torso(0), torso(1)], 30, 5, -1, 1, 330)
// Garupa e peito só levam franja acima da coxa e da espádua: abaixo, a silhueta já é do tigre.
const RUMP_FRINGE = fringe([slice(torso(2), 0, 0.55)], 6, 6, -1, 1, 340)
const BELLY_FRINGE = fringe([torso(3), torso(4)], 24, 6, -1, -1, 350)
const CHEST_FRINGE = fringe([slice(torso(5), 0.7, 1)], 4, 6, -1, -1, 360)
// Pelos-guarda do tanuki: fios compridos de ponta preta que passam da pelagem no dorso (e se eriçam no ataque).
const GUARD = fringe([torso(0), torso(1)], 18, 9, -1, 1, 370)
// Barba clara do macaco-japonês, mais comprida que o colar, sob o queixo.
const BEARD = fringe([curveOf(HEAD, 1), curveOf(HEAD, 2)], 10, 13, -1, 1, 380)
// Crista de pelo escuro no alto da testa do macaco.
const CREST = 'M226 86 C232 90 236 98 236 108 C232 100 226 94 218 92 C221 89 223 87 226 86Z'
// Pelo da nuca, que desce do colar do macaco e se mistura ao do tanuki nos ombros.
const NAPE = fringe([[[262, 100], [280, 118], [290, 138], [302, 150]]], 10, 9, -1, 1, 390)
// Escamas soltas da serpente no golpe: origem, deslocamento final e giro.
const SCALE_BITS = [[500, 120, 30, -30, 140], [508, 140, 44, -6, -90], [496, 104, 16, -44, 200], [512, 160, 36, 18, -160]]
// Relâmpagos na fumaça atrás do dorso, cada um com o clarão que a acende em volta.
const STRIKES = [
  { glow: [240, 124, 60, 26], bolt: 'M210 116l14 7l9 -4l15 9l12 -3l12 8M233 119l4 10l-5 4M261 125l3 9' },
  { glow: [380, 128, 56, 24], bolt: 'M392 112l-10 9l7 3l-11 11l5 2l-8 9M389 124l10 5' },
  { glow: [470, 102, 64, 24], bolt: 'M440 96l16 7l-4 6l18 5l10 -4l12 6M470 109l-6 9M486 108l8 7l-3 6' },
]
// Raio do ataque, que cai à frente do Nue; começa acima da cena porque fica dentro da escala SIZE.
const BOLT = 'M194 -130L182 -50L196 -46L176 58L160 112L176 114L148 176L164 178L128 250L142 252L104 300'
// Estocadas de espada no flanco, na derrota.
const STABS = [[300, 200], [316, 214], [332, 196], [348, 222], [364, 206], [380, 226], [396, 212], [412, 230], [428, 216]]
// Luar no dorso e no alto da cabeça: a lua fica acima e atrás, no cenário.
const rim = (curves: Pt[][]) => `M${pt(curves[0][0])}${curves.map((c) => `C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`).join('')}`
const RIM_BACK = rim([torso(0), torso(1), torso(2)])
const RIM_HEAD = rim([curveOf(HEAD, 3), curveOf(HEAD, 0)])
const RUFF_BALD = 'M268 140 C274 136 279 140 278 147 C276 153 270 154 267 150 C265 147 265 143 268 140Z'

// Fumaça negra rente ao chão, o miasma que acompanha o Nue: atrás das patas e, mais rala, na frente delas.
// Rosto do macaco-japonês de perto: o vinco da pálpebra de cima e a borda úmida da de baixo, o canto de dentro rosado
// de cada olho, o brilho morno das fogueiras no olho (x, y, r), o sulco do lábio sob o focinho e a crista do lábio de
// cima, os poros da pele nua (mais densos no focinho), as pregas de dentro da orelha com os pelos da entrada e o luar no
// alto da testa e no dorso do nariz.
const LID_CREASE = 'M218.4 119.2Q224 116.4 229.8 119.6M200.8 119Q205.4 116.8 209.8 119.4'
const LID_WET = 'M219.8 128.8Q224 130.2 228.2 128.6M202.2 127.8Q205.4 129 208.6 127.6'
const CARUNCLE = 'M219.6 124.6q1 -.6 1.4 .4q-.6 1 -1.4 -.4Z M208.6 124q-.9 -.6 -1.3 .4q.5 .9 1.3 -.4Z'
const FIRE_GLINT = [[225.6, 126.4, 0.6], [206.4, 125.6, 0.45]]
const PHILTRUM = 'M196.6 144.6Q196.2 148 197.4 151.6'
const LIP_RIDGE = 'M186.4 152.8Q196 150.2 210.6 153.2'
const PORES = Array.from({ length: 60 }, (_, k) => {
  // Metade espalhada pelo rosto e metade no focinho.
  const [x0, y0, w, h] = k % 2 ? [190, 106, 50, 58] : [186, 132, 30, 30]
  return `M${num(x0 + noise(k + 1300) * w)} ${num(y0 + noise(k + 1340) * h)}h.1`
}).join('')
const EAR_FOLDS = 'M262.4 111Q267 108.6 269.4 113Q271 119 267 123.4M263.6 115.6Q266.4 116.4 266 120.4'
const EAR_HAIRS = 'M261.6 119.4l-2.2 1.8M263.4 121l-1.6 2.4M265.6 121.4l-.8 2.8'
const MOON_BROW = 'M200 113Q214 106 232 110'
const MOON_NOSE = 'M211 124Q208 130 204 133'
// Cabelo do alto da cabeça, mais comprido que o pelo do colar, penteado para trás e prateado pelo luar; e a camada de
// baixo do colar, mais escura, que dá volume a ele.
const CROWN_HAIR = fringe([curveOf(HEAD, 3), curveOf(HEAD, 0)], 12, 8, -1, 1, 1350)
const RUFF_UNDER = fringe([curveOf(HEAD, 1), curveOf(HEAD, 2)], 12, 13, -1, -1, 1360)
// Espuma no canto da boca e o fio de baba do Nue exausto (a partir de 25%).
const FOAM = [[210.6, 157.4, 1.2], [212.4, 158.8, 0.8], [210.2, 159.6, 0.7], [208.8, 158.6, 0.6], [211.8, 156.4, 0.5]]
const DROOL = 'M211 159.4q.8 4 -.4 7.4'
// O canto do Nue (o do tora-tsugumi, lore.ts), que sai da boca em ondas finas de tempos em tempos enquanto ele tem fôlego.
const CALL = [0, 1, 2].map((k) => `M${180 - k * 6} ${148 - k}q-3 ${3 + k} 0 ${6 + k * 2}`)

// Cabeça da mamushi de perto: a faixa escura que sai do olho para trás, debruada de claro embaixo, a fosseta térmica
// entre o olho e a narina, as placas do alto da cabeça e as do queixo.
const POSTOCULAR = 'M17 -2.4Q10 0 2.6 3.2'
const POSTOCULAR_EDGE = 'M17.4 -0.8Q10.4 1.6 3.2 4.6'
const CROWN_PLATES = 'M9 -9.2L13 -6.2L17 -9.8M13 -6.2L14.4 -2.6'
const CHIN_SHIELDS = 'M6 6.6l2 2M11 5.8l2 2.6M16 4.8l2 2.8M21 3.6l1.6 2.6'

// Pontas pretas do pelo do tanuki no dorso (agouti), que escurecem a linha das costas, e o pelo claro e mais comprido
// da pança.
const BACK_TIPS = locks(272, 138, 468, 164, 7, TORSO_FLOW, 36)
const BELLY_FUR = furStrokes(262, 222, 470, 256, 4, (x) => 80 + (x - 360) * 0.1, 38)
// Pelo empapado de sangue em volta das garras no flanco (a partir de 50%) e o talho da segunda flecha no ombro (a
// partir de 25%), com a carne à mostra e o sangue escorrendo.
const MATTED = locks(354, 186, 404, 232, 6, TORSO_FLOW, 37)
const GASH = 'M298 162C304 159 313 162 318 168C311 169 303 167 298 162Z'
const GASH_RUN = 'M312 168q1 6 -1 12M305 166q.6 4 -.6 8M316 169q.4 3 -.4 5'
// Eletricidade da nuvem de trovão correndo pelo pelo no ataque do raio: pelo dorso e pela raiz da cauda, e pelo colar.
const STATIC = 'M292 144l5 -5l3 4l6 -7l4 5l5 -4M346 138l4 -6l4 4l5 -6l3 3M404 142l5 -5l2 5l6 -6l4 3M452 156l4 -6l3 4l5 -7'
const STATIC_RUFF = 'M240 86l3 -6l3 3l4 -6M268 96l5 -3l1 4l5 -2M196 104l-4 -4l3 -2l-4 -5'
// Gotas de sangue que espirram da flecha no golpe: deslocamento final e raio.
const SPRAY = [[-30, -20, 1.4], [-18, -34, 1], [-40, -6, 1.2], [-8, -26, 0.8], [-24, 4, 1], [-46, -18, 0.7]]
// Areia que as patas levantam no bote da patada: de onde sai, deslocamento final e raio.
const KICK = [[300, 296, -18, -14, 1.6], [306, 297, -30, -8, 1.2], [296, 298, -10, -20, 1], [446, 296, 20, -12, 1.4], [452, 297, 30, -6, 1], [440, 298, 12, -18, 1.2]]
// Fumaça subindo do chão queimado onde o raio caiu.
const SCORCH_SMOKE = [[104, 296, 4], [100, 290, 5], [108, 284, 6]]
// Rachaduras e vidro de areia (fulgurito) no ponto do raio.
const SCORCH = 'M104 300l-14 2l-6 -1M104 300l12 1.6l8 2M104 300l-4 3.6l-8 1M104 300l6 3l2 3'
// Sombra que a lua, alta atrás do salão, deita do corpo para a frente e para a esquerda na areia: o desenho achatado e
// virado a partir do chão (y 300), com as pernas em traços grossos.
const MOON_SHADOW = 'matrix(1 0 0.5 -0.18 -150 354)'
// Sombras que as duas fogueiras, baixas e um pouco atrás dele, jogam na areia: a da esquerda para a frente e a direita,
// a da direita para a frente e a esquerda, compridas e fracas.
const FIRE_SHADOWS = ['matrix(1 0 -0.9 -0.12 270 336)', 'matrix(1 0 0.9 -0.12 -270 336)']
// Cicatrizes antigas, sem pelo, de batalhas de séculos no flanco e na garupa.
const OLD_SCARS = 'M318 196q10 -4 18 2M326 204q8 -2 12 3M432 176q6 6 4 14'
// Manchas do pelo mesclado do tanuki, mais claras e mais escuras (cx, cy, rx, ry, claro).
const MOTTLE = [[300, 188, 14, 8, 1], [342, 206, 18, 9, 0], [384, 160, 16, 7, 1], [420, 208, 14, 8, 0], [356, 176, 10, 6, 0], [448, 186, 9, 7, 1]]
// Escamas soltas que nascem no pelo da garupa em volta da raiz da cauda: a emenda entre o tanuki e a serpente.
const ROOT_SCALES = [[456, 176], [462, 184], [452, 190], [466, 194], [458, 198], [448, 180], [470, 186]]
// Fiapos da nuvem negra que sobem do dorso enquanto ele tem força, e o vapor do corpo cansado no frio (a partir de 50%).
const RISING = [[310, 140], [350, 136], [392, 138], [436, 146]].map(([x, y], i) => `M${x} ${y}q${i % 2 ? 6 : -6} -8 0 -16q-6 -8 0 -16`)
// Luz do raio no corpo: vem da esquerda, de onde ele cai.
const BOLT_LIGHT = 'M258 150C290 140 320 140 340 146L330 250C300 248 276 236 262 214Z'
// No clarão do raio, a forma verdadeira do Nue aparece gigante na nuvem atrás dele, como na noite em que Yorimasa o viu:
// a mesma silhueta, ampliada e erguida para o céu.
const GIANT = 'matrix(1.6 0 0 1.6 -204 -261)'
// Arquejo do Nue ferido (a 50%): a boca abre e fecha com o fôlego curto, com a língua de fora.
const PANT = 'M185 151Q198 147 213 151Q211 161 199 163Q187 161 185 151Z'
const PANT_TONGUE = 'M190 158Q199 154 208 158Q206 166 199 168Q192 166 190 158Z'
// O espírito do Nue, uma nuvem negra com os olhos amarelos, que deixa o corpo e sobe para a lua antes do selo.
const SPIRIT = 'M300 228C292 214 302 200 318 202C322 188 342 184 352 196C362 186 384 190 386 206C400 206 408 220 398 230C386 240 312 240 300 228Z'
// Tufos de pelo que se soltam do corpo ferido enquanto ele anda (a partir de 25%), e as gotas que pingam da barriga
// (a partir de 50%): de onde saem.
const SHED = [[318, 236], [366, 242], [412, 238], [440, 232]]
const DRIPS = [[372, 235], [393, 226], [340, 244]]
// Pelo branco do peito do tigre na frente da espádua, e as mechas da barba.
const BEARD_STRANDS = furStrokes(186, 146, 250, 192, 3, () => 100, 39)
const CHEST_WHITE = 'M286 222C292 232 300 240 300 250C292 250 288 244 287 236Z'

// Redemoinho do pelo na espádua, onde o fluxo do dorso encontra o do peito.
const WHORL = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
  const a = i * 45
  return `M${pt(add([300, 176], polar(2, a)))}Q${pt(add([300, 176], polar(6, a + 30)))} ${pt(add([300, 176], polar(9, a + 70)))}`
}).join('')
// Pelo afundado para dentro em volta de cada flecha cravada: a do flanco (a partir de 50%) e a da espádua (a partir de
// 25%), em traços do raio r até a ferida.
const splay = (c: Pt, count: number, r: number) => Array.from({ length: count }, (_, i) => `M${pt(add(c, polar(r, (i * 360) / count + 10)))}L${pt(add(c, polar(r * 0.34, (i * 360) / count + 14)))}`).join('')
const SPLAY = splay([404, 192], 7, 7)
const SPLAY_BACK = splay([292, 174], 6, 6)
// Gotas de veneno que a víbora cospe ao dar o bote.
const VENOM = [[30, 6, 0.9], [34, 10, 0.7], [27, 12, 0.6], [36, 15, 0.5]]
// Na queda, as garras rasgam sulcos na areia e o corpo arrasta um rastro de sangue.
const FURROWS = [266, 290, 420, 448].map((x) => `M${x} 296l-14 3M${x + 3} 297l-14 3M${x + 6} 298l-13 3`).join('')
const SMEAR = 'M300 301C330 298 380 299 420 302C390 305 340 305 300 301Z'

// Fibras da íris em raios do centro de cada olho (cx, cy, raio), e as veias do olho injetado do Nue ferido nos cantos,
// fora da íris.
const IRIS_FIBRES = [[224, 125, 3.6], [205.4, 124.4, 2.8]].map(([cx, cy, r]) =>
  Array.from({ length: 14 }, (_, i) => `M${pt(add([cx, cy], polar(r * 0.5, i * 25.7)))}L${pt(add([cx, cy], polar(r * (0.86 + noise(i + 41) * 0.1), i * 25.7)))}`).join('')).join('')
const VEINS = 'M217.8 126l1.6 -.4l.4 .8M230.2 124.4l-1.4 .2l-.4 1M200.8 125.6l1.2 -.4M209.8 123.6l-1 .4'
// Gengiva escura acima dos dentes no arreganho, e o desgaste amarelado nas pontas dos caninos de um bicho velho.
const GUM = 'M186 151.5Q198 147.6 212 151.6Q198 149.4 186 151.5Z'
const STAIN = 'M190.6 154.6l.5 1.4M207.6 154.4l.4 1.2'
// Uma flecha que ele partiu no dente, caída na areia: a haste quebrada com as penas e a ponta solta (a partir de 25%).
const SNAPPED = 'M196 300L238 296'
const SNAPPED_TIP = 'M256 299L270 297'
// Tufos de pelo arrancados caídos na areia (a partir de 25%).
const TUFTS_GROUND = [[226, 302], [282, 304], [368, 303], [478, 301], [512, 304]]

// Hematoma roxo sob o olho e o corte da sobrancelha que sangra para dentro dele (a partir de 50% e de 25%).
const BRUISE = 'M218 129Q224 134 231 130Q229 137 223 137Q218 135 218 129Z'
// Cílios curtos nas pálpebras de cima, as rugas do canto do olho de um macaco velho e as veias que a lua, por trás,
// acende na orelha.
const LASHES = 'M220 121.6l-.8 -1.6M222.6 120.8l-.4 -1.8M225.4 120.8l.4 -1.8M228 121.6l.8 -1.6M202.6 121.2l-.6 -1.4M205.4 120.6v-1.6M208 121.2l.6 -1.4'
const CROW_FEET = 'M231 123.6l3 -1.4M231.4 125.6l3 .4M231 127.4l2.6 1.6'
const EAR_VEINS = 'M264 124q1 -5 4 -9M266 119l3 1.4M265.4 121.6l-2.4 -1.6'
// Fios de baba entre os dentes do grito.
const SALIVA = 'M189 152q1 6 3 11M207 151q-1 6 -2 10'
// Brilho da lua no sangue fresco das feridas.
const BLOOD_GLINTS = [[372.6, 226], [393.4, 217.4], [306, 165], [383.4, 222]]
// Sombra das flechas cravadas, para a sombra que as luzes deitam na areia (a da cauda vem da curva SNAKE_UP).
const ARROW_SHADOWS = ['M404 192l57 -33', 'M292 174l35 -56']
// Músculo do flanco tremendo sob a pele do Nue exausto (a 25%).
const TWITCH = 'M338 196C346 192 356 194 360 200C352 204 342 203 338 196Z'
// Utsubo-bune: as cavilhas que pregam a tampa, as placas de casca que sobraram no tronco, o musgo e os tufos de pelo
// presos na emenda.
const PEGS = [244, 290, 336, 384, 430, 476]
const BARK_PLATES = [252, 306, 392, 446].map((x) => `M${x} 269q6 -3 12 0q-6 2 -12 0Z`).join('')
const MOSS = [[262, 298, 8], [468, 297, 6]]
const CAUGHT_FUR = [318, 352, 426].map((x) => `M${x} 280q-2 -4 -5 -5M${x + 2} 280q0 -4 2 -6M${x + 4} 280q2 -3 5 -3`).join('')
// Escamas do lábio de cima da víbora.
const LABIALS = 'M4 4.2l-.4 -2M8 3.2l-.4 -2M12 2.4l-.4 -2M16 1.6l-.3 -1.8M20 1l-.2 -1.6M24 .8l-.2 -1.4'
// Pregas que o focinho franze no grito do ataque, entre os olhos e as narinas, e o vinco da bochecha esticada.
const SNARL = 'M190 131q4 -2 8 0M189 134q5 -2.4 10 0M192 128q3 -1.4 6 0M183 144q-2 4 0 8'
// Lágrima de dor que escorre do canto do olho e corta o vermelho do rosto (a partir de 75%).
const TEAR = 'M213 128q-1.4 6 .6 11q.8 3 -.4 6'
// Sulcos das garras na areia: três riscos paralelos por patada (a partir de 25%).
const SCRATCHES = [[252, 304], [418, 308], [330, 312]].flatMap(([x, y]) => [0, 1, 2].map((k) => `M${x + k * 3} ${y + k * 0.8}q8 -1.6 17 .6`))
// Rastro da pata de trás que ele arrasta quando já não a levanta direito (a partir de 75%).
const DRAG = 'M470 306C440 304 410 306 380 304M472 309C444 308 414 310 386 308'
// Respingos de sangue secando na areia, cada um com a cauda que o espirro deixou (x, y, raio), a partir de 50%.
const SPATTER = [[298, 306, 1.4], [312, 310, 0.9], [386, 304, 1.2], [402, 311, 0.8], [440, 307, 1.1], [270, 312, 0.7]]
// Inchaço escuro em volta de cada flecha cravada (x, y).
const SWELLING = [[404, 192], [292, 174]]
// Os dois montinhos de sal (morishio) que os monges deixam diante do barco selado para purificar o pátio (x).
const SALT = [212, 512]
// Lascas da casca do telhado que o Nue arranca ao descer da nuvem, caindo do beiral até a areia (x, giro).
const SHINGLES = [[250, 120], [318, -80], [372, 200], [430, -140], [470, 60]]
// Pelos da sobrancelha subindo da arcada, os bigodes curtos do lábio e a dobra da bochecha sobre a boca fechada.
const BROW_HAIRS = [204, 207.4, 211, 214.6, 219, 222.6, 226, 229.4].map((x, i) => `M${x} ${117.6 + (i % 2) * 0.6}l${i < 4 ? -0.8 : 0.8} -2.6`).join('')
const WHISKERS = 'M190 148l-5 -1.6M190.4 150.4l-5.4 .2M191 152.6l-4.6 1.6M196 147.4l-1 -3'
const JOWL = 'M209 154q4 3 9 1M207 158q3 3 8 2'
// Sombra de cada flecha cravada deitada no pelo, para baixo e à esquerda (contra a lua), e o fio de sangue que escorre
// da ferida.
const SHAFT_SHADOWS = ['M402 195l14 -8', 'M290 177l6 -10']
const TRICKLES = ['M404 194q1.4 5 -.6 9q-.6 3 .4 6', 'M292 176q-1 5 1 9q.6 3 -.4 5']
const BROW_CUT = 'M228 112l5 4M230 116q1 6 -2 9'
const SHADOW_LEGS = 'M300 200L300 298M316 200L312 298M432 200L446 298M450 200L456 298'

const MIASMA_BACK = [[250, 294, 44], [330, 297, 56], [420, 295, 50], [500, 293, 40]]
const MIASMA_FRONT = [[290, 302, 36], [380, 303, 44], [470, 302, 34]]
const MIASMA_OPACITY = [0.75, 0.6, 0.45, 0.25, 0]
// Rastro de sangue deixado no chão do pátio a partir de 50% (mais gotas a 25%).
const BLOOD_TRAIL = [[262, 3], [300, 2], [338, 3.6], [352, 1.6], [391, 2.6], [430, 2], [212, 2.4], [470, 3]]
// Tufos de pelo que voam no golpe: deslocamento final e giro de cada um.
const TUFTS = [[-40, -36, 120], [-12, -54, -80], [26, -44, 160], [44, -20, -140], [-30, -8, 60], [8, -64, 200]]
// Dedos de poeira levantados pelo corpo ao desabar.
const FALL_DUST = [[270, 0], [320, 1], [380, 2], [440, 3], [500, 4], [560, 5]]
// Hototogisu (cuco) que cruza a lua na derrota (lore.ts).
const CUCKOO = 'M0 0 C4 -2 10 -2 14 0 L22 -1 L16 2 C12 4 5 4 0 0Z'
const CUCKOO_WING = 'M6 -1 C8 -8 13 -11 18 -12 C15 -7 12 -3 10 0Z'

/**
 * Mechas grossas do pelo, por cima dos fios: pontas curvas na direção do pelo (angle), em fileiras desencontradas,
 * cada uma com a sombra que faz embaixo e o luar na crista.
 */
function locks(x0: number, y0: number, x1: number, y1: number, step: number, angle: (x: number, y: number) => number, seed: number) {
  const shape: string[] = []
  const shadow: string[] = []
  const crest: string[] = []
  for (let y = y0, row = 0; y < y1; y += step * 0.7, row++) {
    for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) {
      const i = seed * 1000 + x * 5.1 + y * 2.3
      const root: Pt = [x + (noise(i) - 0.5) * step * 0.8, y + (noise(i + 1) - 0.5) * step * 0.5]
      const a = angle(root[0], root[1]) + (noise(i + 2) - 0.5) * 18
      const len = step * (1.1 + noise(i + 3) * 0.7)
      const [tip, mid] = [add(root, polar(len, a)), add(root, polar(len * 0.45, a))]
      const w = step * (0.2 + noise(i + 4) * 0.1)
      const [up, down] = [polar(w, a - 90), polar(w, a + 90)]
      shape.push(`M${pt(add(root, up))}Q${pt(add(mid, up))} ${pt(tip)}Q${pt(add(mid, down))} ${pt(add(root, down))}Z`)
      shadow.push(`M${pt(add(mid, down))}Q${pt(add(add(mid, polar(len * 0.3, a)), down))} ${pt(add(tip, polar(1, a + 90)))}`)
      crest.push(`M${pt(add(root, polar(len * 0.1, a)))}Q${pt(add(mid, polar(w * 0.6, a - 90)))} ${pt(add(root, polar(len * 0.75, a)))}`)
    }
  }
  return { shape: shape.join(''), shadow: shadow.join(''), crest: crest.join('') }
}

function join(...parts: Fur[]) {
  return { band: parts.map((p) => p.band).join(''), wisps: parts.map((p) => p.wisps).join('') }
}

// Listras de tigre num segmento de membro (de a até b, raio r1 a r2): cunhas que entram alternadas pelos dois
// lados e afinam, inclinadas como no pelo do tigre, cada uma do tamanho da largura onde nasce; ficam recortadas pela
// silhueta do membro.
function stripes(a: Pt, b: Pt, r1: number, r2: number, count: number, seed: number) {
  const d = angleOf(a, b)
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  return Array.from({ length: count }, (_, k) => {
    const side = k % 2 ? 1 : -1
    const f = (k + 0.5 + (noise(seed + k) - 0.5) * 0.4) / count
    const r = r1 + (r2 - r1) * f
    const base = add(a, polar(len * f, d))
    const w = 1.8 + noise(seed + k + 20) * 1.6
    const reach = r * (0.9 + noise(seed + k + 40) * 0.9)
    const edge = (along: number) => add(add(base, polar(along, d)), polar(side * (r + 2), d + 90))
    const tip = add(add(base, polar(w * 1.8, d)), polar(side * (r + 2 - reach), d + 90))
    const bow = add(add(base, polar(w * 0.6, d)), polar(side * (r + 2 - reach * 0.55), d + 90))
    return `M${pt(edge(-w))}Q${pt(add(bow, polar(-w, d)))} ${pt(tip)}Q${pt(add(bow, polar(w * 0.4, d)))} ${pt(edge(w))}Z`
  }).join('')
}

// Listras numa elipse (coxa ou espádua): faixas que descem da borda de cima, afinando e curvando para trás.
function bands(cx: number, cy: number, rx: number, ry: number, count: number, seed: number) {
  return Array.from({ length: count }, (_, k) => {
    const x = cx - rx + ((k + 0.5) * 2 * rx) / count + (noise(seed + k) - 0.5) * 4
    const w = 2.4 + noise(seed + k + 10) * 1.8
    const end = cy + ry * (0.1 + noise(seed + k + 30) * 0.7)
    const top = cy - ry - 4
    return `M${num(x - w)} ${num(top)}Q${num(x - w * 0.4)} ${num((top + end) / 2)} ${num(x + 4)} ${num(end)}Q${num(x + w * 0.9)} ${num((top + end) / 2)} ${num(x + w)} ${num(top)}Z`
  }).join('')
}

/**
 * Dedo de gato visto de lado: um lobo redondo, que estreita até a junta (knuckle, escondida dentro da luva) e pisa
 * com a almofada; os dedos de uma pata dobram juntos, os do meio um pouco mais que os de fora (bend). Por baixo, a
 * lasca escura da almofada; na frente, o brilho do contorno e a garra recolhida, que sai no ataque girando pela base
 * (hook). crease: o vinco que separa o lobo do dedo da frente; tuft: o tufo de pelo que brota entre os dois.
 */
type Toe = { knuckle: Pt; hook: Pt; bend: number; lobe: string; pad: string; shine: string; crease: string; tuft: string; claw: string; stub: string }
function toeOf(tip: Pt, r: number, bend: number): Toe {
  const knuckle = add(tip, polar(r, -75))
  const hook = add(tip, [-r * 0.85, r * 0.25])
  const [hx, hy] = hook
  const [tx, ty] = tip
  return {
    knuckle,
    hook,
    bend,
    lobe: taper(knuckle, tip, r * 0.8, r * 1.2),
    pad: `M${num(tx - r * 0.75)} ${num(ty + r * 0.62)}Q${num(tx)} ${num(ty + r * 1.18)} ${num(tx + r * 0.8)} ${num(ty + r * 0.58)}Q${num(tx)} ${num(ty + r * 0.86)} ${num(tx - r * 0.75)} ${num(ty + r * 0.62)}Z`,
    shine: `M${pt(add(knuckle, polar(r * 0.6, 200)))}Q${pt(add(tip, polar(r, 195)))} ${pt(add(tip, polar(r * 0.8, 135)))}`,
    crease: `M${pt(add(tip, polar(r * 1.1, 235)))}A${num(r * 1.15)} ${num(r * 1.15)} 0 0 0 ${pt(add(tip, polar(r * 1.1, 150)))}`,
    tuft: [[-1, -1.2, -2.2, -1.6, 1.2, 1], [-1.4, -0.2, -2.6, 0, 1.4, -0.6], [-1.2, 0.6, -2.2, 1.4, 1.2, -1]]
      .map(([qx, qy, ex, ey, bx, by]) => `M${pt(add(tip, polar(r * 1.05, 205)))}q${num(qx)} ${num(qy)} ${num(ex)} ${num(ey)}q${num(bx)} ${num(by)} ${num(-ex)} ${num(-ey)}Z`).join(''),
    claw: `M${num(hx)} ${num(hy - 1.2)}Q${num(hx - 3.8)} ${num(hy - 0.6)} ${num(hx - 4.4)} ${num(hy + 2.8)}Q${num(hx - 2.4)} ${num(hy + 0.6)} ${num(hx)} ${num(hy + 1)}Z`,
    stub: `M${num(hx)} ${num(hy - 1.2)}L${num(hx - 1.8)} ${num(hy - 0.6)}L${num(hx - 1.2)} ${num(hy + 0.6)}L${num(hx)} ${num(hy + 1)}Z`,
  }
}

/**
 * Pata de gato no fim da canela (pulso c, canela descendo na direção u com raio r), como nos desenhos de gato
 * andando: luva baixa, bem mais comprida que o pulso é largo, com o calcanhar redondo saindo para trás dele (size é
 * a distância do pulso até lá) e a sola reta no chão. A frente são os quatro dedos, lobos gordos sobrepostos (cada um
 * meio coberto pelo de cá; o de lá, mais à frente, é o menor e aparece inteiro); a luva só cobre as juntas deles, com
 * o peito descendo da canela. A da frente tem ainda o esporão atrás do pulso.
 */
function paw(c: Pt, u: Pt, r: number, size: number, dew: boolean) {
  const [x, y] = c
  const on = (along: number, side: number): Pt => [x + u[0] * along + u[1] * side, y + u[1] * along - u[0] * side]
  const p = (dx: number, dy: number) => `${num(x + dx)} ${num(y + dy)}`
  const front = on(-6, -r)
  const heel = `M${pt(on(-6, r))}C${pt(on(-1, r + 0.3))} ${p(size + 0.9, 0)} ${p(size + 0.7, 4)}C${p(size + 0.4, 8)} ${p(6, 10)} ${p(2, 10)}`
  const instep = `M${p(-14.6, 1)}C${p(-12, -4.4)} ${pt(on(-3, -r - 1.4))} ${pt(front)}`
  return {
    // A luva cobre as juntas e desce na frente atrás do lobo do dedo de cá; o peito (instep) fecha de volta na canela.
    palm: `${heel}L${p(-3, 10)}C${p(-6, 7)} ${p(-10, 4)} ${instep.slice(1)}Z`,
    edge: `${heel}${instep}`,
    sole: `M${p(size + 0.2, 7)}C${p(6, 10.3)} ${p(0, 10.3)} ${p(-4, 10)}`,
    stripes: `M${pt(on(-4, r))}l-6.4 2.4l6.4 1.2Z M${p(size + 1.4, 0)}l-5.6 1.6l5.6 1Z M${pt(on(-5, -r * 0.4))}l1.6 4.2l2.4 -4.6Z`,
    // Punho de pelo que cai sobre a luva e esconde a emenda com a canela quando a pata dobra.
    cuff: fringe([[on(-2, -r * 0.75), on(-6, -r * 0.3), on(-6, r * 0.3), on(-2, r * 0.75)]], 6, 4, 1, 1, x),
    toes: [2.8, 3, 3.2, 3.4].map((t, i) => toeOf([x - 17.5 + 4.2 * i, y + 10 - t], t, 1 - Math.abs(i - 1.5) * 0.12)),
    // Tufos de pelo que saem entre os dedos, por cima das juntas.
    tufts: [0, 1, 2].map((i) => `M${p(-15.6 + 4.2 * i, 6)}l-.8 -2.6M${p(-15 + 4.2 * i, 6.2)}l.5 -2.8`).join(''),
    dew: dew ? toeOf(on(-3, r + 1.2), 1.6, 0) : null,
    // Almofada do pulso (carpal), atrás dele na pata da frente.
    carpal: dew ? `M${pt(on(0.5, r + 0.2))}q3 -1.6 4.4 1q-1 2.6 -4.4 1.2q-1.2 -1 0 -2.2Z` : null,
  }
}

type Fur = { band: string; wisps: string }

/**
 * Coxa ou espádua: a massa de tigre no alto da perna, que é o próprio segmento de cima dela. Em vez de girar inteira,
 * ela inclina e estica presa ao corpo pela linha hinge (o alto da linha do pelo; na coxa ela desce em diagonal pela garupa), levando o ponto knot (onde a junta fica escondida sob
 * a barra) até o cotovelo ou jarrete. A borda de fora segue a silhueta (a garupa desce para a coxa, o peito para o
 * braço), como no gato, em vez de uma bola colada no flanco. skirt: a linha, de frente para trás, onde o pelo do tanuki cai por cima (o alto da massa
 * volta por ela); segs: o contorno a partir do fim dela, com a barra (hem) no segundo trecho, onde o pelo de tigre
 * cobre a emenda com a perna; edges: os trechos à mostra, que levam traço; box: cx, cy, rx, ry das listras.
 */
type Mass = { path: string; hinge: number; knot: Pt; cut: string; skirt: Fur; hem: Fur; crease: string; stripes: string }
const massOf = (skirt: Pt[], segs: Pt[][], edges: number[], box: number[], knot: Pt, lean: number, seed: number): Mass => {
  // O alto sobe 10 px por baixo do corpo: girando com a perna, ele continua passando da linha do pelo do tanuki.
  const top = [add(skirt[1], [0, -10]), add(skirt[2], [0, -10]), skirt[3]]
  const ends = [skirt[3], ...segs.map((seg) => seg[2])]
  const [cx, cy, rx, ry] = box
  return {
    path: pathOf({ start: skirt[3], segs: [...segs, top] }),
    hinge: Math.min(skirt[0][1], skirt[3][1]),
    knot,
    // Recorte parado (fora do giro): só o que fica abaixo da linha do pelo, prolongada reta para os dois lados; sem o
    // prolongamento, a massa girada para a frente ou para trás espetaria um bico além do peito ou da garupa.
    cut: `M-200 ${num(skirt[0][1])}H${num(skirt[0][0])}C${skirt.slice(1).map(pt).join(' ')}H900V600H-200Z`,
    skirt: fringe([skirt], 12, 14, 1, lean, seed),
    hem: fringe([[segs[1][2], segs[1][1], segs[1][0], ends[1]]], 7, 5, 1, lean, seed + 10),
    crease: edges.map((k) => `M${pt(ends[k])}C${segs[k].map(pt).join(' ')}`).join(''),
    stripes: bands(cx, cy, rx, ry, 6, seed + 20),
  }
}
// Coxa: da garupa (trecho exato do corpo) desce pela dobra até o jarrete, cruza a perna na barra e sobe pela frente,
// com o joelho um pouco abaixo da barriga.
const THIGH = massOf(
  [[400, 216], [420, 200], [446, 192], at(torso(2), 0.55)],
  [slice(torso(2), 0.55, 1).slice(1), [[462.4, 224], [459, 238], [455, 248]], [[450, 253], [441, 256], [435, 253]], [[426, 247], [406, 234], [400, 216]]],
  [0, 1, 3], [436, 222, 34, 32], [446, 250], 1, 620,
)
// Espádua: das costas desce até o cotovelo, cruza o braço na barra, sobe pela frente dele e continua pelo peito.
const SHOULDER = massOf(
  [at(torso(5), 0.7), [284, 202], [306, 200], [328, 207]],
  [[[325, 226], [316, 238], [312, 245]], [[306, 250], [296, 250], [291, 247]], [[289.6, 242], [288.6, 238], at(torso(5), 0.2)], slice(torso(5), 0.2, 0.7).slice(1)],
  [0, 2, 3], [296, 225, 32, 25], [301, 246], -1, 600,
)
// O corpo (tronco, cabeça, serpente, coxa e espádua) fica LIFT px acima de onde foi desenhado e as pernas crescem até o
// chão: com as pernas curtas de antes, o Nue parecia um boneco cabeçudo. Mas sem esticá-las: o felino anda agachado,
// de juntas sempre dobradas, se esgueirando; pernas retas sob o corpo alto lembram um cavalo.
const LIFT = 20
// O Nue inteiro a 70%, com os pés no chão do pátio: do tamanho desenhado ele cobria o Seiryōden. O passeio, a fumaça
// e a poeira das pisadas entram na mesma escala, senão os pés escorregam.
const SIZE = 'translate(340 300) scale(0.7) translate(-340 -300)'
const RAISED = `translate(0 -${LIFT})`
// A cabeça do macaco, um pouco menor que no desenho e mais baixa e à frente, na altura dos ombros, como a do gato que
// espreita.
const HEAD_SIZE = 'translate(258 158) scale(0.86) translate(-262 -150)'
// Do lado de lá, as pernas só aparecem abaixo do corpo: deslocadas, coxa e espádua sairiam pela garupa. Atrás, o
// recorte desce pela curva da garupa, para a coxa de lá encostar no corpo sem passar dele. Derrotado, com as patas
// esticadas, ficam sem esse recorte.
const FLANK_BAND = `M0 330V${240 - LIFT}H380V${226 - LIFT}H452V${174 - LIFT}H474C482 ${190 - LIFT} 494 ${212 - LIFT} 504 ${250 - LIFT}V330Z`

/**
 * Perna articulada (espádua ou quadril, cotovelo ou jarrete, pulso), cujo segmento de cima é a coxa ou a espádua
 * (mass). As duas juntas do meio dobram para trás (bend), como no tigre: na da frente o úmero desce inclinado para
 * trás até o cotovelo, rente ao peito, e o antebraço volta para a frente até o pulso; na de trás o joelho fica dentro
 * da coxa, que desce para trás até o jarrete alto, de onde o metatarso comprido desce em diagonal para a frente. Cada segmento afina em
 * curva, e o pulso fica bem mais fino que a pata (r: raios no cotovelo ou jarrete e no pulso, e o calcanhar da
 * pata).
 */
type Leg = { joints: Pt[]; bend: number; mass: Mass; lower: string; lining: string; paw: ReturnType<typeof paw>; lowerStripes: string; lowerFeather: Fur; lowerFur: { light: string; dark: string }; tendon: string; elbow: string }
const legOf = (joints: Pt[], bend: number, mass: Mass, r: number[], dew: boolean, seed: number): Leg => {
  const [, b, c] = joints
  const d = angleOf(b, c)
  const len = Math.hypot(c[0] - b[0], c[1] - b[1])
  return {
    joints,
    bend,
    mass,
    lower: taper(b, c, r[0], r[1]),
    // Pelo claro na frente da canela.
    lining: capsule(add(b, polar(r[0] * 0.9, d + 90)), add(c, polar(r[1] * 0.9, d + 90)), r[0] * 0.5, r[1] * 0.5),
    paw: paw(c, [(c[0] - b[0]) / len, (c[1] - b[1]) / len], r[1], r[2], dew),
    lowerStripes: stripes(b, c, r[0], r[1], 4, seed + 90),
    // Tufo de pelo comprido atrás do cotovelo (ou do jarrete), saindo da borda de trás para fora.
    elbow: (() => {
      const root = taperEdges(b, c, r[0] - 1, r[1] - 1)[0][0]
      const out = angleOf(b, root)
      return [-1, 0, 1].map((k) => `M${pt(root)}q${pt(polar(3, out + k * 18))} ${pt(polar(5 + k, out + k * 26 - 20))}`).join('')
    })(),
    // Tendão na borda de trás da canela (o de Aquiles, na perna de trás), que pega o luar.
    tendon: rim([slice(taperEdges(b, c, r[0] - 2, r[1] - 1.4)[0], 0.15, 0.85)]),
    // Franja curta do pelo do tigre na borda de trás, 1 px para dentro dela; para antes do pulso, onde as mechas
    // pendurariam atrás do calcanhar.
    lowerFeather: fringe([slice(taperEdges(b, c, r[0] - 1, r[1] - 1)[0], 0, 0.65)], 6, 3.5, -1, 1, seed + 130),
    // Pelo curto da canela, deitado no sentido dela.
    lowerFur: furStrokes(Math.min(b[0], c[0]) - r[0], Math.min(b[1], c[1]), Math.max(b[0], c[0]) + r[0], Math.max(b[1], c[1]), 3.2, () => d, seed + 170),
  }
}
const FRONT = legOf([[296, 214 - LIFT], [310, 236], [294, 290]], -1, SHOULDER, [9.5, 5.5, 8.5], true, 400)
const HIND = legOf([[428, 218 - LIFT], [466, 244], [440, 290]], -1, THIGH, [7, 5, 7.5], false, 500)
/**
 * Inclinação (skewX, em graus) e esticão vertical da coxa ou espádua, presas na linha hinge, para a raiz da perna
 * girada angle graus: a junta do meio vai para onde o giro a leva, e a barra vai junto com ela.
 */
function stretchOf(leg: Leg, angle: number) {
  const [root, mid] = leg.joints
  const y0 = leg.mass.hinge - LIFT
  const [kx, ky] = add(leg.mass.knot, [0, -LIFT])
  const [x, y] = add(root, polar(dist(root, mid), angleOf(root, mid) + angle))
  return { skew: (Math.atan2(x - kx, y - y0) * 180) / Math.PI, scale: (y - y0) / (ky - y0) }
}
// Ordem das pernas nos quadros: frente e trás deste lado, frente e trás do lado de lá (as mesmas, deslocadas).
const LEGS = [FRONT, HIND, FRONT, HIND]
const FAR_LEG = 'translate(22 -6)'
const boneLengths = (leg: Leg) => [0, 1].map((j) => Math.hypot(leg.joints[j + 1][0] - leg.joints[j][0], leg.joints[j + 1][1] - leg.joints[j][1]))

/**
 * Cauda de serpente: espinha cúbica (base, da garupa até o pescoço) que ondula em volta dela, presa na raiz e cada
 * vez mais solta para a cabeça. Devolve o contorno, a faixa clara do ventre (lado de dentro do arco), as placas do
 * ventre, o zigue-zague do dorso, as manchas de moeda, as escamas, o brilho, os cortes (a partir de 75%) e a posição
 * e direção da cabeça.
 */
type Serpent = { body: string; belly: string; scutes: string; zigzag: string; coins: string; scales: string; sheen: string; scars: string; head: Pt; angle: number }
function serpent(base: Pt[], wave: number, phase: number): Serpent {
  const half = (t: number) => 8 + 3 * Math.sin(Math.PI * t * 0.9) - 3.5 * t
  const sway = (t: number) => wave * 10 * t * Math.sin(2 * Math.PI * (1.3 * t - phase))
  const p = (t: number, side: number): Pt => {
    const [x, y] = at(base, t)
    const { nx, ny } = frame(base, t)
    const d = sway(t) + side * half(t)
    return [x + nx * d, y + ny * d]
  }
  const ts = samples(32)
  const back = [...ts].reverse()
  const line = (list: number[], side: (i: number) => number, move = 'M') => list.map((t, i) => `${i ? 'L' : move}${pt(p(t, side(i)))}`).join('')
  return {
    body: `${line(ts, () => -1)}${line(back, () => 1, 'L')}Z`,
    belly: `${line(ts, () => -0.3)}${line(back, () => -1, 'L')}Z`,
    scutes: samples(26).slice(1, -1).map((t) => `M${pt(p(t, -0.32))}L${pt(p(t, -0.98))}`).join(''),
    zigzag: line(samples(28), (i) => (i % 2 ? 0.78 : 0.08)),
    // Manchas de moeda da mamushi (zenigata): anéis escuros de miolo claro, alternados de um lado e do outro do dorso.
    coins: samples(12).slice(1, -1).map((t, i) => {
      const [x, y] = p(t, i % 2 ? 0.62 : 0.2)
      const r = 2.4 - t * 1.2
      return `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`
    }).join(''),
    // Fileiras de escamas do dorso: arcos curtos desencontrados entre o ventre e o meio das costas.
    scales: samples(40).slice(1, -1).map((t, i) => [0.3, 0.6, 0.9].map((side) => {
      const s = side + (i % 2) * 0.15
      return `M${pt(p(t - 0.008, s))}Q${pt(p(t, s + 0.12))} ${pt(p(t + 0.008, s))}`
    }).join('')).join(''),
    sheen: line(ts.slice(2, -2), () => 0.42),
    scars: [0.42, 0.55, 0.68].map((t) => `M${pt(p(t - 0.012, 0.95))}L${pt(p(t + 0.02, -0.5))}`).join(''),
    head: p(1, 0),
    angle: angleOf(p(0.95, 0), p(1, 0)),
  }
}
// Erguida sobre o dorso, com a cabeça para a frente; caída do lado (desmaiada, a 25%); estirada no chão (derrota).
const SNAKE_UP: Pt[] = [[458, 186], [524, 172], [528, 58], [444, 70]]
const SNAKE_DROOP: Pt[] = [[458, 186], [506, 194], [528, 246], [500, 280]]
const SNAKE_DEAD: Pt[] = [[458, 186], [500, 236], [552, 254], [612, 250]]
const SNAKE_TIME = 2.6
const WRITHE = AMPLITUDE.slice(0, 3).map((wave) => samples(16).map((u) => serpent(SNAKE_UP, wave, u)))
const DROOP = serpent(SNAKE_DROOP, 0, 0)
const DEAD = serpent(SNAKE_DEAD, 0, 0)
// Cabeça de víbora desenhada apontando para +x, com o pescoço na origem; a mandíbula gira pela articulação.
// Voltada para a esquerda a cabeça girada ficaria de ponta-cabeça: nesse caso ela é espelhada na vertical.
const VIPER = 'M-2 -6 C4 -9 12 -11.5 20 -9.5 C27 -7.5 31 -3.5 31 0 L18 1 C12 2 4 4 -2 6Z'
const VIPER_JAW = 'M-2 6 C4 4 12 3 18 2 L30 1 C28 5 22 8 14 9 C8 9.5 2 8 -2 6Z'
const VIPER_SCALES = 'M6 -7.5 Q8 -2 6 3.5 M11 -9.6 Q13 -3 11 2.4 M16 -10.4 Q18 -6 21 -5 M22 -1 Q25 -2 28 -1'
const MAW = 'M-1 4 L30 0.6 L20 4.4Z'
const FANG = 'M27 0.6 L26 5.6 L24.6 0.8Z'
const TONGUE = 'M30 1 L40 1 M40 1 L44 -2 M40 1 L44 4'

/**
 * Passeio de quadrúpede: anda WALK px para a esquerda, para, vira, volta e vira de novo. A passada é a do tigre
 * (trás, frente, trás, frente do outro lado); cada pé fica no chão DUTY do passo e, nesse tempo, recua na mesma
 * velocidade em que o corpo avança, por isso fica plantado. O sobe e desce do corpo é compensado nos pés.
 */
const STEP = 1.1
const WALK_TIME = STEP * 3
const STAND = 2.8
const TURN = 0.45
const WALK = 100
const HALF = WALK_TIME + STAND + TURN
const PERIOD = HALF * 2
const RAMP = 0.5
const DUTY = 0.65
const FRAMES = 260
const LEG_PHASE = [0.25, 0, 0.75, 0.5]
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

// Dobra dos dedos por pé: 1 é o dedo todo enrolado (no ar), negativo é erguido (o empurrão ao sair do chão).
// toes: dobra; dust: poeira do pouso (some em 15% do passo); feet: onde o pé está plantado, para a poeira ficar nele.
type Gait = { x: number; down: number; face: number; legs: number[][]; toes: number[]; dust: number[]; feet: number[] }
const STILL_LEGS = LEGS.map(() => [0, 0, 0])
const RESTING = LEGS.map(() => 0)
// Derrotado, deitado de lado: patas da frente esticadas para a frente, as de trás para trás, dedos meio fechados.
const DEAD_LEGS = [[84, -22, 14], [-74, 12, -12], [74, -18, 12], [-66, 10, -10]]
const DEAD_CURL = 0.5
// Giro dos dedos na junta por unidade de dobra (negativo enrola para baixo).
const TOE_BEND = -24
// A pata descola pelo calcanhar e pousa pela ponta: no fim do apoio gira PEEL graus sobre a base dos dedos (BALL, em
// relação ao pulso), e chega do ar com LAND graus de dedos para baixo, baixando o calcanhar depois de tocar o chão.
const BALL: Pt = [-12, 10]
const PEEL = 34
const LAND = 18
// Onde fica o pulso (em relação ao apoio) com a pata girada tilt graus, calcanhar para cima, e a base dos dedos parada.
const onToes = (tilt: number) => add(BALL, polar(Math.hypot(BALL[0], BALL[1]), angleOf(BALL, [0, 0]) - tilt))

// Ângulos (raiz, junta do meio, pata) para o pé avançado forward px, erguido lift px e inclinado toe graus.
function legAngles(leg: Leg, forward: number, lift: number, toe: number, down: number) {
  const [root, mid, end] = leg.joints
  const [a, b] = boneLengths(leg)
  const foot: Pt = [end[0] - forward, end[1] - lift - down]
  const knee = ik(root, foot, a, b, leg.bend)
  const hip = angleOf(root, knee) - angleOf(root, mid)
  const shin = angleOf(knee, foot) - angleOf(mid, end)
  return [hip, shin - hip, toe - shin]
}

/**
 * Quadro do passeio no instante t. Parado, ele ergue a pata da frente e abre os dedos, como gato que vai se
 * lamber. limp (a partir de 50%): a pata de trás deste lado, a da flechada, mal sai do chão e fica de dedos
 * encolhidos, e o corpo se ergue quando ela pisa, para não pôr peso nela.
 */
function gaitAt(t: number, limp: boolean): Gait {
  const back = t >= HALF
  const w = back ? t - HALF : t
  const face = back ? -1 : 1
  const home = back ? -WALK : 0
  if (w >= WALK_TIME) {
    const u = Math.min(1, (w - WALK_TIME) / STAND)
    const raise = Math.sin(Math.PI * Math.max(0, Math.min(1, (u - 0.15) / 0.6)))
    const turning = Math.max(0, (w - WALK_TIME - STAND) / TURN)
    // Vira num salto curto, como gato: no alto já está do outro lado, com os dedos encolhidos.
    const hop = Math.sin(Math.PI * Math.min(1, turning))
    return {
      x: home - face * WALK,
      down: -10 * hop,
      face: turning < 0.5 ? face : -face,
      legs: [legAngles(FRONT, -3 * raise, 12 * raise, 26 * raise, 0), ...STILL_LEGS.slice(1)],
      toes: LEGS.map((_, k) => (k === 0 ? -0.7 * raise : 0) + hop * 0.6 + (limp && k === 1 ? 0.5 : 0)),
      dust: RESTING,
      feet: RESTING,
    }
  }
  const r = ramp(w)
  const phase = (w / STEP) % 1
  const hurt = (phase + LEG_PHASE[1]) % 1
  const down = (r * 1.6 * (1 + Math.cos(4 * Math.PI * phase))) / 2 - (limp && hurt < DUTY ? 2.6 * r * Math.sin((Math.PI * hurt) / DUTY) : 0)
  const steps = LEGS.map((leg, k) => {
    const p = (phase + LEG_PHASE[k]) % 1
    const lame = limp && k === 1
    // A pata ferida mal gira: pisa e sai quase chapada.
    const roll = (lame ? 0.3 : 1) * r
    if (p < DUTY) {
      const forward = r * STRIDE * (0.5 - p / DUTY)
      const settle = Math.max(0, 1 - p / 0.15)
      const push = Math.max(0, (p - DUTY + 0.3) / 0.3)
      const tilt = roll * (LAND * settle * settle + PEEL * push * push)
      const [dx, dy] = onToes(tilt)
      // Os dedos ficam deitados no chão enquanto a pata gira sobre eles.
      return { angles: legAngles(leg, forward - dx, -dy, -tilt, down), curl: lame ? 0.5 : tilt / TOE_BEND, dust: r * settle * (lame ? 0.4 : 1), foot: forward }
    }
    const q = (p - DUTY) / (1 - DUTY)
    const swing = Math.sin(Math.PI * q)
    const lift = (lame ? 0.45 : 1) * r * swing
    // Sai com o calcanhar erguido e chega de ponta; no meio, a pata pende do pulso de dedos para baixo (bem caída na da
    // frente, menos na de trás) e os dedos enrolam.
    const ease = (1 - Math.cos(Math.PI * q)) / 2
    const tilt = roll * (PEEL + (LAND - PEEL) * ease)
    const [dx, dy] = onToes(tilt)
    return {
      angles: legAngles(leg, r * STRIDE * (-0.5 + ease) - dx, (k % 2 ? 10 : 14) * lift - dy, (k % 2 ? -16 : -34) * lift - tilt, down),
      curl: lame ? 0.5 + 0.5 * swing : (tilt / TOE_BEND) * (1 - swing) + r * swing,
      dust: 0,
      foot: 0,
    }
  })
  return {
    x: home - (face * WALK * travelled(w)) / FULL,
    down,
    face,
    legs: steps.map((x) => x.angles),
    toes: steps.map((x) => x.curl),
    dust: steps.map((x) => x.dust),
    feet: steps.map((x) => x.foot),
  }
}

// Trilhas do SMIL para o passeio normal e para o manco.
function motionOf(limp: boolean) {
  const gait = Array.from({ length: FRAMES + 1 }, (_, i) => gaitAt((i * PERIOD) / FRAMES, limp))
  const track = (f: (g: Gait) => string) => gait.map(f).join(';')
  return {
    move: track((g) => `${num(g.x)} ${num(g.down)}`),
    // O que fica no chão (sombra, miasma) desfaz o sobe e desce do corpo; no pulo da virada a sombra encolhe.
    ground: track((g) => `0 ${num(-g.down)}`),
    shrink: track((g) => num(Math.min(1, 1 + g.down / 25))),
    facing: track((g) => `${num(g.face)} 1`),
    legs: LEGS.map((leg, k) => leg.joints.map((joint, j) => track((g) => `${num(g.legs[k][j])} ${pt(joint)}`))),
    masses: LEGS.map((leg, k) => ({
      skew: track((g) => num(stretchOf(leg, g.legs[k][0]).skew)),
      scale: track((g) => `1 ${num(stretchOf(leg, g.legs[k][0]).scale)}`),
    })),
    toes: LEGS.map((leg, k) => leg.paw.toes.map((toe) => track((g) => `${num(g.toes[k] * TOE_BEND * toe.bend)} ${pt(toe.knuckle)}`))),
    dust: LEGS.map((_, k) => ({ move: track((g) => `${num(-g.feet[k])} 0`), fade: track((g) => num(g.dust[k])) })),
  }
}
const MOTION = [motionOf(false), motionOf(true)]

/**
 * Fumaça negra que brota em volta do Nue e se desfaz: cada bolo nasce onde ele está naquele quadro e fica ali (não
 * segue o passo), crescendo, subindo e sumindo em um quarto do passeio; atrás dele densa, na frente rala, para ele
 * parecer estar dentro dela. born: quadro em que nasce (o ciclo de vida cabe certo no passeio, sem salto no laço).
 */
const LIFE = FRAMES / 4
// Centro do corpo no pátio a cada quadro: o deslocamento do passeio, com o tronco virado para o lado do passo.
const SPOTS = Array.from({ length: FRAMES + 1 }, (_, f) => {
  const g = gaitAt((f * PERIOD) / FRAMES, false)
  return 340 + g.x + g.face * 28
})
type Puff = { r: number; move: string; scale: string; fade: string }
const smokeOf = (count: number, seed: number, top: number, span: number, size: number, peak: number): Puff[] => Array.from({ length: count }, (_, i) => {
  const n = (k: number) => noise(seed + i * 7 + k)
  const born = Math.floor(n(0) * LIFE)
  const dx = (n(1) - 0.5) * 260
  const y = top + n(2) * span
  const rise = 20 + n(3) * 30
  const drift = (n(4) - 0.5) * 30
  const ages = Array.from({ length: FRAMES + 1 }, (_, f) => (f - born + FRAMES) % LIFE)
  return {
    r: size * (0.7 + n(5) * 0.6),
    move: ages.map((a, f) => `${num(SPOTS[(f - a + FRAMES) % FRAMES] + dx + (drift * a) / LIFE)} ${num(y - (rise * a) / LIFE)}`).join(';'),
    scale: ages.map((a) => num(0.5 + (1.1 * a) / LIFE)).join(';'),
    // Surge rápido, fica cheio e só se desfaz na metade final da vida.
    fade: ages.map((a) => num(peak * Math.min(1, a / (LIFE * 0.15), (LIFE - a) / (LIFE * 0.5)))).join(';'),
  }
})
const SMOKE_BACK = smokeOf(36, 900, 90, 150, 50, 1)
const SMOKE_FRONT = smokeOf(12, 960, 225, 75, 30, 0.55)

// Uma camada de bolos de fumaça, cada um com três volutas (a de cima à esquerda clareada pelo luar); o ruído do filtro fica parado e a borda ferve neles.
function Smoke({ puffs }: { puffs: Puff[] }) {
  return (
    <g filter="url(#nue-smoke)">
      {puffs.map(({ r, move, scale, fade }, i) => (
        <g key={i} opacity={0}>
          <animate attributeName="opacity" values={fade} dur={`${PERIOD}s`} repeatCount="indefinite" />
          <Track type="translate" value="0 0" values={move}>
            <Track type="scale" value="1" values={scale}>
              <circle r={r} fill="url(#nue-smoke-puff)" />
              <circle cx={-r * 0.55} cy={-r * 0.35} r={r * 0.7} fill="url(#nue-smoke-lit)" />
              <circle cx={r * 0.5} cy={-r * 0.45} r={r * 0.65} fill="url(#nue-smoke-puff)" />
            </Track>
          </Track>
        </g>
      ))}
    </g>
  )
}

// Grupo com transformação animada por SMIL (passeio ou serpente) ou parada no valor dado; o espelhamento troca de
// lado de uma vez (discrete), sem afinar o corpo até virar papel.
function Track({ type, value, values, dur = PERIOD, discrete, children }: { type: 'translate' | 'scale' | 'rotate' | 'skewX'; value: string; values?: string; dur?: number; discrete?: boolean; children: ReactNode }) {
  return (
    <g transform={`${type}(${value})`}>
      {values && <animateTransform attributeName="transform" type={type} values={values} dur={`${dur}s`} repeatCount="indefinite" calcMode={discrete ? 'discrete' : undefined} />}
      {children}
    </g>
  )
}

// Caminho que troca de forma pelos quadros do SMIL (a serpente ondulando) ou fica no primeiro.
function Morph({ d, frames, dur, ...rest }: { d: string; frames?: string; dur: number; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number; strokeLinejoin?: 'round'; strokeLinecap?: 'round' }) {
  return (
    <path d={d} {...rest}>
      {frames && <animate attributeName="d" values={frames} dur={`${dur}s`} repeatCount="indefinite" />}
    </path>
  )
}

// Flecha cravada com a ponta na origem e a haste saindo no ângulo a: bambu com nós e penas de falcão listradas.
// Cravada, balança com o passo (pela ponta); kabura é a flecha assobiadora em voo, com o bulbo furado atrás da ponta e
// o assobio no ar.
function Arrow({ x, y, a, kabura = false }: { x: number; y: number; a: number; kabura?: boolean }) {
  return (
    <g className={kabura ? undefined : 'nue-arrow'} style={{ transformOrigin: `${x}px ${y}px` }}>
      <g transform={`translate(${x} ${y}) rotate(${a})`}>
        <path d="M0 0H-66" stroke="#2A1E14" strokeWidth={3.2} strokeLinecap="round" />
        <path d="M0 0H-66" stroke="#B89A62" strokeWidth={2} strokeLinecap="round" />
        <path d="M-18 -1.2V1.2M-36 -1.2V1.2M-52 -1.2V1.2" stroke="#6E5530" strokeWidth={1} />
        <path d="M-50 -1L-66 -1L-72 -7L-56 -7Z M-50 1L-66 1L-72 7L-56 7Z" fill="#EDE6D8" stroke="#3A3028" strokeWidth={0.5} />
        <path d="M-55 -1L-58 -7M-61 -1L-64 -7M-55 1L-58 7M-61 1L-64 7" stroke="#2A2420" strokeWidth={1.6} />
        <path d="M-66 -1.6L-70 0L-66 1.6Z" fill="#2A1E14" />
        {kabura ? (
          <>
            <path d="M0 0L-5 -2.6L-5 2.6Z" fill="#8A8A90" />
            <ellipse cx="-10" cy="0" rx="6" ry="4.4" fill="#C9A86A" stroke="#5A4426" strokeWidth={0.6} />
            <path d="M-12 -2.2h2 M-9 1.4h2" stroke="#2A1E14" strokeWidth={1.2} strokeLinecap="round" />
            <path d="M-14 -9 Q-20 -12 -26 -9 M-18 -14 Q-26 -18 -34 -13" fill="none" stroke="#ECE6F4" strokeWidth={1} strokeLinecap="round" opacity={0.7} />
          </>
        ) : (
          <path d="M0 0l2 -2l3 2l-3 2Z" fill={BLOOD} opacity={0.8} />
        )}
      </g>
    </g>
  )
}

// Pegada de tigre na areia (almofada e quatro dedos), achatada pela perspectiva do chão.
function Print({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 299.5) scale(1 .32)`}>
      <path d="M-6 2 C-6 -4 6 -4 6 2 C6 6 -6 6 -6 2Z" />
      {[[-9, -6], [-3.4, -10], [3.4, -10], [9, -6]].map(([dx, dy], i) => <ellipse key={i} cx={dx} cy={dy} rx="2.4" ry="3" />)}
    </g>
  )
}
// Utsubo-bune: o tronco escavado que sela o corpo do Nue, com as cordas e os ofuda que o prendem e a ponta da cauda de
// serpente ainda saindo pela fresta.
const BOAT = 'M228 300C218 296 218 274 232 268H490C504 272 506 296 494 300Z'
const BOAT_ROPES = [272, 362, 452]
// Veios e nós (cx, cy, rx, ry) da madeira, a areia acumulada no pé, as pétalas que o vento deixou na tampa (x, y, giro) e
// os fios de miasma que ainda escapam pela emenda e se desfazem.
const BOAT_GRAIN = 'M244 274C300 272 360 276 420 273C450 272 470 274 484 273M240 285C290 287 340 283 400 286C440 288 470 285 490 286M246 295C300 293 360 297 430 294C456 293 474 295 486 294'
const BOAT_KNOTS = [[318, 278, 3, 1.4], [408, 291, 2.4, 1.2], [262, 290, 2, 1]]
const BOAT_PETALS = [[300, 268.6, 20], [338, 268.2, -30], [430, 268.8, 60]]
const BOAT_SEEP = [[286, 280], [340, 280], [396, 280], [444, 280]]

// true por ms milissegundos quando on liga, para a transformação tocar uma vez.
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

// Pegadas de sangue da pata ferida pelo caminho do passeio, a partir de 50%.
const PRINTS = [446, 398, 350, 302, 254]

/**
 * Nue da batalha, alternativa ao dragão com o mesmo contrato, no pátio do palácio à noite (`Seiryoden`): quimera com
 * cara de macaco, corpo de tanuki, patas de tigre e cauda de serpente. Quatro pernas compridas,
 * articuladas como as de gato (espádua ou quadril, cotovelo ou jarrete alto, pulso): coxa e espádua inclinam e esticam
 * com elas e, de pé, seguem a silhueta do corpo sob o pelo do tanuki, e elas afinam até o pulso; cada pata, bem mais
 * larga que ele, é uma luva baixa com quatro dedos em lobos (a da frente com esporão), num passeio de tigre com os pés
 * plantados e poeira em cada pisada (SMIL, calculado aqui): a pata descola pelo calcanhar, girando sobre os dedos, e
 * pousa pela ponta; no ar ela pende do pulso com os dedos encolhidos; parado, ergue a pata da frente e abre os dedos. A serpente ondula por conta
 * própria, dá linguadas e sibila; o macaco olha em volta, pisca e arreganha os dentes, com o bafo condensando no
 * frio, e um miasma negro corre rente ao chão (CSS); a nuvem negra é fumaça que brota em volta dele, fica onde nasceu e
 * se desfaz subindo, atrás densa e na frente rala, com relâmpagos correndo por dentro. No ataque, o pelo
 * do dorso se eriça, a serpente dá o bote de boca aberta, o macaco grita (o canto agourento do tora-tsugumi), dá uma
 * patada com as garras de fora e a nuvem negra solta um raio que queima a areia; no golpe, uma flecha assobiadora
 * crava no flanco, voam tufos de pelo, o macaco range os dentes e a serpente recua. A cada faixa: arranhões no
 * flanco, no rosto e na serpente (≤75%), sangue, falhas no pelo, orelha rasgada, a flecha de Yorimasa no flanco, a
 * pata de trás mancando e um rastro de sangue e pegadas (≤50%), segunda flecha, garra quebrada, serpente desmaiada,
 * olhos pesados, orelha caída e para onde estava (≤25%); derrotado, deita de lado com as patas esticadas e os dedos
 * meio fechados, levantando poeira, a serpente estirada no chão, o sangue empoça, a nuvem negra que o trazia se
 * desfaz em fumaça e um hototogisu cruza a lua; depois o corpo é selado no utsubo-bune (tronco oco amarrado com
 * ofuda) e só a ponta da serpente fica de fora. Acima de LURE da vida é a isca: só o palácio, o imperador doente atrás
 * da persiana, os olhos na nuvem, o canto e um fio de fumaça descendo ao telhado; ao cair abaixo dela, um clarão e
 * a fumaça anunciam a chegada (reveal) e a flecha do golpe só sobe ao céu.
 */
export function Nue({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  // Acima de 87,5% da vida é a isca: o palácio sem o Nue; ao sair dela ele desce da nuvem uma vez.
  const lure = hp > max * LURE
  const reveal = useTurnOn(!lure, 2600)
  const fur = FUR[s]
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties
  // Cansado, para onde o relógio do passeio o deixou (e virado para onde estava).
  const svg = useRef<SVGSVGElement>(null)
  const stopped = useRef<Gait | null>(null)
  const walking = s < 3 && !STILL
  if (s < 3) stopped.current = null
  else if (stopped.current === null) {
    const g = gaitAt(STILL ? 0 : (svg.current?.getCurrentTime() ?? 0) % PERIOD, true)
    stopped.current = { ...g, down: 0, face: g.face < 0 ? -1 : 1, legs: STILL_LEGS, toes: RESTING }
  }
  const still = stopped.current ?? gaitAt(0, false)
  const m = MOTION[s >= 2 ? 1 : 0]
  const legs = s === 4 ? DEAD_LEGS : still.legs
  const curl = s === 4 ? DEAD_CURL : 0
  const face = (children: ReactNode) => <Track type="scale" value={`${still.face} 1`} values={walking ? m.facing : undefined} discrete>{children}</Track>

  // Serpente: ondula enquanto há fôlego (mais devagar a cada faixa); desmaiada ou morta, uma pose parada.
  const coil = s < 3 && !STILL ? WRITHE[s] : null
  const snake = s < 3 ? WRITHE[s][0] : s === 3 ? DROOP : DEAD
  const snakeDur = (SNAKE_TIME * CYCLE[s]) / CYCLE[0]
  const film = (f: (x: Serpent) => string) => coil?.map(f).join(';')
  const heading = (x: Serpent) => num(snake.angle + wrap(x.angle - snake.angle))

  const leg = (spec: Leg, k: number, far: boolean) => {
    const tiger = far ? TIGER_FAR[s] : TIGER[s]
    const lining = far ? TIGER_FAR[s] : CREAM[s]
    const id = `nue-${spec === FRONT ? 'front' : 'hind'}`
    const joint = (j: number, children: ReactNode) => (
      <Track type="rotate" value={`${num(legs[k][j])} ${pt(spec.joints[j])}`} values={walking ? m.legs[k][j] : undefined}>{children}</Track>
    )
    // Lobo do dedo com a almofada e a garra; o esporão usa o mesmo desenho, parado. Vinco e tufo só onde o dedo
    // encosta no da frente.
    const toePaths = (toe: Toe, i: number) => (
      <>
        <path d={toe.lobe} fill={tiger} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.55} />
        <path d={toe.lobe} fill="url(#nue-limb)" />
        <path d={toe.shine} fill="none" stroke={lining} strokeWidth={0.6} strokeLinecap="round" opacity={0.35} />
        <path d={toe.pad} fill="#3A2A26" />
        {i > 0 && i < 4 && (
          <>
            <path d={toe.crease} fill="none" stroke={STRIPE} strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />
            <path d={toe.tuft} fill={tiger} stroke={EDGE} strokeWidth={0.3} strokeOpacity={0.5} />
          </>
        )}
        <g className="nue-claw" style={{ '--i': i, transformOrigin: `${toe.hook[0]}px ${toe.hook[1]}px` } as CSSProperties}>
          <path d={s >= 3 && !far && k === 0 && i === 1 ? toe.stub : toe.claw} fill="#F4EEE2" stroke="#8A7E6A" strokeWidth={0.4} />
          {/* Na garra ainda o sangue de quem ela rasgou, e o sabugo escuro na raiz. */}
          {s >= 2 && !far && <path d={toe.claw} fill={BLOOD} opacity={0.4} />}
          <circle cx={toe.hook[0]} cy={toe.hook[1]} r="0.7" fill="#8A6A5A" opacity={0.6} />
        </g>
      </>
    )
    const digit = (toe: Toe, i: number) => (
      <Track key={i} type="rotate" value={`${num(curl * TOE_BEND * toe.bend)} ${pt(toe.knuckle)}`} values={walking ? m.toes[k][i] : undefined}>
        {toePaths(toe, i)}
      </Track>
    )
    // Na patada, a espádua estica até onde o giro dela (rotate do nue-swipe) leva o cotovelo, somado à pose atual.
    const base = stretchOf(spec, legs[k][0])
    const swing = (turn: number) => {
      const { skew, scale } = stretchOf(spec, legs[k][0] + turn)
      const s = scale / base.scale
      const k1 = (Math.tan((skew * Math.PI) / 180) * scale - Math.tan((base.skew * Math.PI) / 180) * base.scale) / base.scale
      return { skew: `${num((Math.atan(k1 / s) * 180) / Math.PI)}deg`, scale: num(s) }
    }
    const reach = swing(40)
    const recoil = swing(-12)
    const y0 = spec.mass.hinge
    // O recorte do alto fica fora do giro (e da patada, só na perna da frente de cá), parado no corpo.
    return (
      <g clipPath={`url(#${id}-cut)`}>
        <g className={k === 0 ? 'nue-swipe' : undefined}>
          {joint(0, joint(1, (
            <>
              <path d={spec.lowerFeather.band} fill={tiger} />
              <path d={spec.lowerFeather.wisps} fill="none" stroke={tiger} strokeWidth={0.7} strokeLinecap="round" />
              <path d={spec.lower} fill={tiger} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
              <g clipPath={`url(#${id}-lower)`}>
                <path d={spec.lining} fill={lining} opacity={0.6} />
                <path d={spec.lowerFur.dark} fill="none" stroke={STRIPE} strokeWidth={0.4} opacity={0.3} />
                <path d={spec.lowerFur.light} fill="none" stroke={CREAM[s]} strokeWidth={0.4} opacity={0.3} />
                <path d={spec.lowerStripes} fill={STRIPE} opacity={far ? 0.7 : 0.9} />
              </g>
              <path d={spec.lower} fill="url(#nue-limb)" />
              {!far && <path d={spec.lower} fill="url(#nue-firelight)" />}
              <path d={spec.tendon} fill="none" stroke={far ? STRIPE : CREAM[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.4} />
              <path d={spec.elbow} fill="none" stroke={tiger} strokeWidth={1} strokeLinecap="round" />
              {joint(2, (
                <>
                  {/* Dedos primeiro: a luva cobre as juntas e eles só despontam na frente. */}
                  {spec.paw.toes.map(digit)}
                  <path d={spec.paw.palm} fill={tiger} />
                  <path d={spec.paw.stripes} fill={STRIPE} opacity={0.8} />
                  <path d={spec.paw.palm} fill="url(#nue-limb)" />
                  <path d={spec.paw.edge} fill="none" stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
                  <path d={spec.paw.sole} fill="none" stroke="#3A2A26" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
                  {spec.paw.dew && toePaths(spec.paw.dew, 4)}
                  {spec.paw.carpal && <path d={spec.paw.carpal} fill="#4A3230" stroke={EDGE} strokeWidth={0.4} />}
                  <path d={spec.paw.tufts} fill="none" stroke={lining} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
                  <path d={spec.paw.cuff.band} fill={tiger} />
                  <path d={spec.paw.cuff.wisps} fill="none" stroke={tiger} strokeWidth={0.6} strokeLinecap="round" />
                </>
              ))}
            </>
          )))}
        </g>
        {/* Coxa ou espádua por cima do cotovelo ou jarrete, com a barra de pelo sobre a junta. */}
        <g transform={RAISED}>
          <g className={k === 0 ? 'nue-swipe-mass' : undefined} style={{ '--hinge': `${num(y0)}px`, '--reach-skew': reach.skew, '--reach-scale': reach.scale, '--recoil-skew': recoil.skew, '--recoil-scale': recoil.scale } as CSSProperties}>
            <g transform={`translate(0 ${num(y0)})`}>
              <Track type="skewX" value={num(base.skew)} values={walking ? m.masses[k].skew : undefined}>
                <Track type="scale" value={`1 ${num(base.scale)}`} values={walking ? m.masses[k].scale : undefined}>
                  <g transform={`translate(0 ${num(-y0)})`}>
                    <path d={spec.mass.path} fill={tiger} />
                    <g clipPath={`url(#${id}-mass)`}>
                      <path d={TIGER_FUR[spec === FRONT ? 0 : 1].dark} fill="none" stroke={STRIPE} strokeWidth={0.5} opacity={0.3} />
                      <path d={TIGER_FUR[spec === FRONT ? 0 : 1].light} fill="none" stroke={lining} strokeWidth={0.5} opacity={0.3} />
                      <path d={spec.mass.stripes} fill={STRIPE} opacity={far ? 0.7 : 0.9} />
                      <path d={spec.mass.path} fill="url(#nue-limb)" />
                      <path d={spec.mass.path} fill="url(#nue-mass)" />
                      <path d={spec.mass.path} fill="url(#nue-muscle)" />
                      {!far && <path d={spec.mass.path} fill="url(#nue-firelight)" />}
                      {!far && spec === FRONT && <path d={CHEST_WHITE} fill={CREAM[s]} opacity={0.75} filter="url(#nue-blur)" />}
                    </g>
                    <path d={spec.mass.crease} fill="none" stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                    <path d={spec.mass.hem.band} fill={tiger} />
                    <path d={spec.mass.hem.wisps} fill="none" stroke={tiger} strokeWidth={0.6} strokeLinecap="round" />
                    {!far && k === 0 && s >= 2 && <path d="M286 222 l10 8 M282 228 l10 8" stroke={BLOOD} strokeWidth={1.4} strokeLinecap="round" />}
                  </g>
                </Track>
              </Track>
            </g>
          </g>
        </g>
      </g>
    )
  }

  // Rosto do macaco por faixa: sobrancelhas franzidas (bravo), erguidas (dor), olhos pesados e, morto, um X.
  const brows = s < 2 ? 'M215 120 Q222 115 233 117 M198 118 Q203 116 210 120' : 'M215 115 Q224 116 233 120 M198 121 Q203 116 210 116'
  const eyes = (
    <>
      <ellipse cx="224" cy="124.5" rx="6.6" ry="5" fill="#5A1A18" opacity={0.5} />
      <ellipse cx="205" cy="124" rx="4.6" ry="4" fill="#5A1A18" opacity={0.5} />
      {s < 4 && (
        <>
          <ellipse cx="224" cy="125" rx="3.8" ry="3.4" fill="url(#nue-iris)" />
          <ellipse cx="205.4" cy="124.4" rx="2.8" ry="3" fill="url(#nue-iris)" />
          <path d={IRIS_FIBRES} fill="none" stroke="#6A3A10" strokeWidth={0.25} opacity={0.6} />
          <path d="M224 125m-3.8 0a3.8 3.4 0 1 0 7.6 0a3.8 3.4 0 1 0 -7.6 0 M205.4 124.4m-2.8 0a2.8 3 0 1 0 5.6 0a2.8 3 0 1 0 -5.6 0" fill="none" stroke="#3A1A08" strokeWidth={0.5} opacity={0.6} />
          {s >= 2 && <path d={VEINS} fill="none" stroke="#C0302A" strokeWidth={0.3} strokeLinecap="round" opacity={0.8} />}
          {/* No ataque as pupilas correm para a frente, mirando o aluno. */}
          <g className="nue-gaze">
            <circle cx="223.4" cy="125" r="1.7" fill="#0D0907" />
            <circle cx="222.4" cy="123.8" r="0.8" fill="#FFFFFF" />
            <circle cx="205" cy="124.4" r="1.3" fill="#0D0907" />
            <circle cx="204.3" cy="123.4" r="0.6" fill="#FFFFFF" />
          </g>
          {s < 2 && <path d="M224 125m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0 M205.4 124.4m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" fill="#FFD27A" opacity={0.3} filter="url(#nue-glow)" />}
          {FIRE_GLINT.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#FFB060" opacity={0.8} />)}
          <path d={CARUNCLE} fill="#D88A84" />
          <path d={LID_WET} fill="none" stroke="#F4C8C0" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
          {/* No ataque do raio, os olhos acendem com o clarão. */}
          <path className="nue-static" d="M224 125m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M205.4 124.4m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0" fill="#D8D0FF" filter="url(#nue-glow)" />
        </>
      )}
      <path d={LID_CREASE} fill="none" stroke="#7A2420" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
      <path d={CROW_FEET} fill="none" stroke="#7A2420" strokeWidth={0.4} strokeLinecap="round" opacity={0.5} />
      {s < 4 && <path d={LASHES} fill="none" stroke="#3A1210" strokeWidth={0.3} strokeLinecap="round" />}
      {s < 3 && <path className="nue-lid" d="M219.4 120.6 Q224 119 228.6 120.8 L228.6 129 Q224 130.4 219.4 129Z M201.8 120.4 Q205.4 119 209 120.6 L209 128.2 Q205.4 129.4 201.8 128.2Z" fill={FACE[s]} />}
      {s === 3 && <path d="M219.6 121.6 Q224 120 228.4 122 L228.4 125 Q224 123.6 219.6 125Z M202 121.4 Q205.4 120 208.6 121.6 L208.6 124.4 Q205.4 123.2 202 124.4Z" fill={FACE[s]} />}
      {s === 3 && <path d="M219.6 125 Q224 123.6 228.4 125 M202 124.4 Q205.4 123.2 208.6 124.4" fill="none" stroke="#3A1210" strokeWidth={1} strokeLinecap="round" />}
      {s === 4 && <path d="M220.5 121.5 l7 7 M227.5 121.5 l-7 7 M202.5 121.5 l5.5 5.5 M208 121.5 l-5.5 5.5" stroke="#1A0E0C" strokeWidth={1.3} strokeLinecap="round" />}
    </>
  )
  const mouth = s < 3 ? (
    <>
      <path className="nue-rest" d={MOUTH_REST} fill="none" stroke="#3A1210" strokeWidth={1.2} strokeLinecap="round" />
      {s === 1 && <path className="nue-rest" d="M205.4 154.6 l1 4.4 l1.6 -4.6Z" fill="#F2EADA" />}
      {s === 2 && (
        <g className="nue-pant">
          <path d={PANT} fill="#3A1210" />
          <path d={PANT_TONGUE} fill="#C25A5E" stroke="#8A3236" strokeWidth={0.4} />
          <path d="M199 157V164" stroke="#8A3236" strokeWidth={0.4} />
          <path d={GRIN_TEETH} fill="#F2EADA" />
        </g>
      )}
      <g className="nue-grin">
        <path d={GRIN} fill="#3A1210" />
        <path d={GRIN_TEETH} fill="#F2EADA" stroke="#B9AE98" strokeWidth={0.3} />
        <path d={GUM} fill="#8A3A3A" />
        <path d={STAIN} stroke="#C8A860" strokeWidth={0.6} strokeLinecap="round" />
      </g>
      <g className="nue-ouch">
        <path d={OUCH} fill="#3A1210" />
        <path d={OUCH_TEETH} fill="none" stroke="#F2EADA" strokeWidth={1.6} />
        <path d={OUCH_TEETH} fill="none" stroke="#9A8E78" strokeWidth={0.3} />
      </g>
      <g className="nue-scream">
        <path d={SCREAM} fill="#2A0C0A" />
        <path d={SCREAM_TONGUE} fill="#C25A5E" />
        <path d={SALIVA} fill="none" stroke="#E8E4D8" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
        <path d="M222 146 C230 144 236 150 234 158 C230 162 224 160 222 154Z" fill={FACE[s]} stroke="#6E2420" strokeWidth={0.5} />
        <path d={SCREAM_TEETH} fill="#F2EADA" />
      </g>
    </>
  ) : (
    <>
      <path d={SLACK} fill="none" stroke="#3A1210" strokeWidth={1.2} strokeLinecap="round" />
      {s === 4 && <path d="M194 157 Q192 167 198 169 Q203 166 201 158Z" fill="#C9828C" stroke="#8F5960" strokeWidth={0.5} />}
    </>
  )

  // Silhueta do corpo deitada na areia pela matriz (a sombra de uma luz), desfocada.
  const cast = (matrix: string, opacity: number) => (
    <g key={matrix} opacity={opacity} filter="url(#nue-soft-shadow)">
      <g transform={matrix} fill="#0A0810">
        <g transform={RAISED}>
          <path d={TORSO_PATH} />
          <path d={HEAD_PATH} transform={HEAD_SIZE} />
          <path d={`M${pt(SNAKE_UP[0])}C${SNAKE_UP.slice(1).map(pt).join(' ')}`} fill="none" stroke="#0A0810" strokeWidth={8} strokeLinecap="round" />
          {s >= 2 && <path d={ARROW_SHADOWS[0]} stroke="#0A0810" strokeWidth={2} />}
          {s >= 3 && <path d={ARROW_SHADOWS[1]} stroke="#0A0810" strokeWidth={2} />}
        </g>
        <path d={SHADOW_LEGS} stroke="#0A0810" strokeWidth={12} strokeLinecap="round" />
      </g>
    </g>
  )

  const miasma = (list: number[][], k: number) => s < 4 && (
    <g className="nue-miasma" opacity={MIASMA_OPACITY[s] * k}>
      {list.map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.22} fill="url(#nue-cloud)" style={{ '--i': i } as CSSProperties} />)}
    </g>
  )

  const viper = (
    <>
      <path d={MAW} fill="#C25A5E" />
      <path d={FANG} fill="#F4EEE2" />
      <path className="nue-static" d="M26 1.4l1.2 1.4l-1 1l1.4 1.6" fill="none" stroke="#E8E4FF" strokeWidth={0.5} strokeLinejoin="round" />
      <g className="nue-venom" fill="#E8E0A0">
        <path d="M26 5 q1.4 2.6 0 4 q-1.4 -1.4 0 -4Z" />
        <path d="M23 7 q1.2 2.2 0 3.4 q-1.2 -1.2 0 -3.4Z" />
      </g>
      <g className="nue-spit" fill="#D8D090">
        {VENOM.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} style={{ '--i': i } as CSSProperties} />)}
      </g>
      <g className="nue-jaw">
        <path d={VIPER_JAW} fill={SNAKE_BELLY[s]} stroke={DARK} strokeWidth={0.6} />
        <path d="M2 7 Q14 6 28 2" fill="none" stroke={DARK} strokeWidth={0.4} opacity={0.5} />
      </g>
      <path d={VIPER} fill={SNAKE[s]} stroke={DARK} strokeWidth={0.7} />
      <path d={VIPER_SCALES} fill="none" stroke={DARK} strokeWidth={0.5} opacity={0.55} />
      <path d="M2 4.4 L6 3.6 M8 3.2 L12 2.6 M14 2.2 L18 1.6 M20 0.8 L24 0.6" stroke={SNAKE_BELLY[s]} strokeWidth={0.8} opacity={0.7} />
      <path d="M-2 -2 Q12 -6 30 -1" fill="none" stroke="#1E2410" strokeWidth={2} opacity={0.4} />
      <path d="M14 -8.6 Q19 -11 24 -7.4" fill="none" stroke="#1E2410" strokeWidth={1.4} strokeLinecap="round" />
      <path d={CROWN_PLATES} fill="none" stroke={DARK} strokeWidth={0.4} opacity={0.5} />
      <path d={POSTOCULAR} fill="none" stroke="#1E2410" strokeWidth={1.8} strokeLinecap="round" opacity={0.8} />
      <path d={POSTOCULAR_EDGE} fill="none" stroke={SNAKE_BELLY[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
      <circle cx="23.2" cy="-0.6" r="0.7" fill="#1A1A10" />
      <path d={CHIN_SHIELDS} fill="none" stroke={DARK} strokeWidth={0.4} opacity={0.45} />
      <path d={LABIALS} fill="none" stroke={DARK} strokeWidth={0.3} opacity={0.45} />
      <circle cx="26" cy="-1.6" r="0.9" fill="#1A1A10" />
      <circle cx="29.4" cy="-2.4" r="0.6" fill="#1A1A10" />
      {s < 3 && (
        <>
          <circle cx="19" cy="-4.4" r="2.7" fill="#E8C43A" stroke="#1A1A10" strokeWidth={0.4} />
          <ellipse cx="19.2" cy="-4.4" rx="0.7" ry="2.3" fill="#0D0D08" />
          <path className="nue-tongue" d={TONGUE} fill="none" stroke="#C3242B" strokeWidth={1.1} strokeLinecap="round" />
        </>
      )}
      {s === 3 && <path d="M16.4 -4.2 Q19 -3 21.6 -4.4" fill="none" stroke="#0D0D08" strokeWidth={0.9} strokeLinecap="round" />}
      {s === 4 && <path d="M16.6 -6.6 l4.6 4.6 M21.2 -6.6 l-4.6 4.6" stroke="#0D0D08" strokeWidth={0.9} strokeLinecap="round" />}
      {s >= 3 && <path d="M29 2 Q33 6 32 11 M32 11 l-2 3 M32 11 l2.4 2.6" fill="none" stroke="#C3242B" strokeWidth={1} strokeLinecap="round" />}
      {s >= 1 && <path d="M3 -6 l6 4" stroke="#2A1210" strokeWidth={0.7} strokeLinecap="round" />}
      {s >= 2 && <path d="M7 -8 l5 6 M9.5 -9 l4 5" stroke={BLOOD} strokeWidth={1.1} strokeLinecap="round" />}
      {s >= 2 && <path className="nue-drip" d="M12 -1 q2 4 0 6 q-2 -2 0 -6Z" fill={BLOOD} />}
    </>
  )

  return (
    <svg ref={svg} className={`nue s${s} ${s === 4 ? 'dead' : ''} ${reveal ? 'reveal' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Nue com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="nue-body-form" cx=".4" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#140E0A" stopOpacity={0.5} />
        </radialGradient>
        <radialGradient id="nue-head-form" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
          <stop offset=".55" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#1A120D" stopOpacity={0.45} />
        </radialGradient>
        <radialGradient id="nue-face-form" cx=".3" cy=".35" r=".8">
          <stop offset="0" stopColor="#FFD0C0" stopOpacity={0.35} />
          <stop offset=".6" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#4A1010" stopOpacity={0.4} />
        </radialGradient>
        <radialGradient id="nue-iris" cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#E8B060" />
          <stop offset=".6" stopColor="#9A5A1E" />
          <stop offset="1" stopColor="#3A2210" />
        </radialGradient>
        <linearGradient id="nue-limb" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </linearGradient>
        {/* Sombra que o pelo do tanuki faz no alto da coxa e da espádua, sumindo antes da barra para fundir com a perna. */}
        <linearGradient id="nue-mass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A120D" stopOpacity={0.4} />
          <stop offset=".35" stopColor="#1A120D" stopOpacity={0} />
        </linearGradient>
        {/* Luz morna das fogueiras do pátio, que vem de baixo: só a metade de baixo de cada parte a pega. */}
        <linearGradient id="nue-firelight" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".55" stopColor="#FF9A3A" stopOpacity={0} />
          <stop offset="1" stopColor="#FF9A3A" stopOpacity={0.26} />
        </linearGradient>
        <radialGradient id="nue-scorch-smoke">
          <stop offset="0" stopColor="#4A4450" stopOpacity={0.6} />
          <stop offset="1" stopColor="#4A4450" stopOpacity={0} />
        </radialGradient>
        {/* Bojo do músculo na coxa e na espádua: o meio aceso, a borda virando para a sombra. */}
        <radialGradient id="nue-muscle" cx=".42" cy=".5" r=".62">
          <stop offset="0" stopColor="#FFF2D8" stopOpacity={0.22} />
          <stop offset=".5" stopColor="#FFF2D8" stopOpacity={0} />
          <stop offset="1" stopColor="#1A0E06" stopOpacity={0.38} />
        </radialGradient>
        <linearGradient id="nue-snake-form" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.18} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#0A0C04" stopOpacity={0.35} />
        </linearGradient>
        <radialGradient id="nue-cloud">
          <stop offset="0" stopColor="#0C0A14" stopOpacity={0.95} />
          <stop offset=".7" stopColor="#1A1626" stopOpacity={0.8} />
          <stop offset="1" stopColor="#1A1626" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="nue-smoke-puff">
          <stop offset="0" stopColor="#16131E" />
          <stop offset=".6" stopColor="#221E2C" />
          <stop offset=".85" stopColor="#2C2838" stopOpacity={0.7} />
          <stop offset="1" stopColor="#2C2838" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="nue-smoke-lit" fx=".35" fy=".3">
          <stop offset="0" stopColor="#4A4560" />
          <stop offset=".6" stopColor="#2C2838" />
          <stop offset=".85" stopColor="#2C2838" stopOpacity={0.7} />
          <stop offset="1" stopColor="#2C2838" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="nue-smoke-glow">
          <stop offset="0" stopColor="#9C92E8" stopOpacity={0.55} />
          <stop offset="1" stopColor="#9C92E8" stopOpacity={0} />
        </radialGradient>
        {/* Ruído parado no espaço: os bolos giram por dentro dele e a borda da fumaça ferve. */}
        <filter id="nue-smoke" x="-20%" y="-30%" width="140%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.035" numOctaves={2} seed={7} />
          <feDisplacementMap in="SourceGraphic" scale={30} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="nue-soft-shadow" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="nue-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id="nue-glow" x="-50%" y="-20%" width="200%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <clipPath id="nue-torso-clip"><path d={TORSO_PATH} /></clipPath>
        <clipPath id="nue-head-clip"><path d={HEAD_PATH} /></clipPath>
        <clipPath id="nue-belly-clip"><path d={BELLY_PATH} /></clipPath>
        <clipPath id="nue-beard-clip"><path d={BEARD.band} /></clipPath>
        <clipPath id="nue-face-clip"><path d={FACE_PATH} /></clipPath>
        <clipPath id="nue-flank"><path d={FLANK_BAND} /></clipPath>
        {[FRONT, HIND].map((spec) => {
          const id = `nue-${spec === FRONT ? 'front' : 'hind'}`
          return (
            <g key={id}>
              <clipPath id={`${id}-mass`}><path d={spec.mass.path} /></clipPath>
              <clipPath id={`${id}-cut`} transform={RAISED}><path d={spec.mass.cut} /></clipPath>
              <clipPath id={`${id}-lower`}><path d={spec.lower} /></clipPath>
            </g>
          )
        })}
      </defs>

      <Seiryoden stage={s} lure={lure} reveal={reveal} event={event} />
      {s >= 2 && (
        <g fill={BLOOD} opacity={0.75}>
          {BLOOD_TRAIL.slice(0, s >= 3 ? 8 : 4).map(([x, r], i) => <ellipse key={i} cx={x} cy={299 + (i % 2)} rx={r} ry={r * 0.35} />)}
          <g opacity={0.6}>{PRINTS.slice(0, s >= 3 ? 5 : 3).map((x) => <Print key={x} x={x} />)}</g>
        </g>
      )}
      {s === 4 && (
        <g className="nue-cuckoo">
          <g transform="translate(560 70)">
            <path d={CUCKOO} fill="#141018" />
            <path className="nue-wing" d={CUCKOO_WING} fill="#141018" />
          </g>
        </g>
      )}

      {/* Na isca, a flecha de Yorimasa vai contra a nuvem, onde a criatura se esconde. */}
      {lure && (
        <g key={event?.id} ref={steadyLoops} className={event ? `sky-${event.kind}` : undefined}>
          <g className="nue-skyshot"><Arrow x={462} y={70} a={-34} kabura /></g>
        </g>
      )}
      {/* Ao sair da isca: a nuvem desaba sobre o pátio num rolo de fumaça, com um clarão, e ele surge de dentro dela. */}
      {reveal && (
        <g>
          <rect className="nue-arrival-flash" width="680" height="330" fill="#E8E4FF" />
          {/* Lascas da casca do telhado arrancadas na descida, caindo rodando do beiral até a areia. */}
          {SHINGLES.map(([x, turn], i) => (
            <path key={x} className="nue-shingle" d={`M${x} 170l6 -1.4l1 2.6l-6 1.2Z`} fill="#2A2228" stroke="#6A6070" strokeWidth={0.3}
              style={{ '--i': i, '--turn': `${turn}deg` } as CSSProperties} />
          ))}
          {[[330, 210, 60], [260, 236, 44], [410, 224, 52], [350, 150, 40], [470, 250, 36], [210, 260, 30]].map(([x, y, r], i) => (
            <circle key={i} className="nue-burst" cx={x} cy={y} r={r} fill="url(#nue-smoke-puff)" style={{ '--i': i } as CSSProperties} />
          ))}
        </g>
      )}

      <g transform={SIZE}>
      {/* A nuvem negra que trouxe o Nue, densa enquanto ele tem força e anda. */}
      {walking && !lure && <g opacity={[1, 0.75, 0.5][s]}><Smoke puffs={SMOKE_BACK} /></g>}
      {/* Sulcos das garras na areia, cada um com a borda de areia levantada ao lado, e o rastro da pata arrastada. */}
      {s >= 1 && (
        <g fill="none" strokeLinecap="round">
          {SCRATCHES.map((d) => (
            <g key={d}>
              <path d={d} stroke="#5E584E" strokeWidth={1} opacity={0.55} />
              <path d={d} stroke="#F4EEE2" strokeWidth={0.5} opacity={0.7} transform="translate(0.4 -1)" />
            </g>
          ))}
          {s >= 3 && <path d={DRAG} stroke="#5E584E" strokeWidth={1.6} opacity={0.3} />}
          {s >= 2 && SPATTER.map(([x, y, r]) => (
            <g key={x} fill={BLOOD} opacity={0.7}>
              <circle cx={x} cy={y} r={r} />
              <path d={`M${x - r} ${y}l${-r * 3} -.6l${r * 3} ${num(r * 0.8)}Z`} />
            </g>
          ))}
        </g>
      )}
      {s >= 3 && (
        <g>
          <path d={SNAPPED} stroke="#5A3A1E" strokeWidth={1.6} strokeLinecap="round" />
          <path d="M238 296l3 -1.4l-1 2.6l3 -.4" fill="none" stroke="#C8B48A" strokeWidth={0.8} strokeLinejoin="round" />
          <path d="M196 300l-8 -4l2 4.6l-6 1.4l8 1.8Z M200 299.6l-6 -3.4l1.4 3.8" fill="#E8E0D0" stroke="#3A2A1A" strokeWidth={0.4} />
          <path d="M190 297.4l4 1.6M188 301.6l4 -.6" stroke="#3A2A1A" strokeWidth={0.6} />
          <path d={SNAPPED_TIP} stroke="#5A3A1E" strokeWidth={1.6} strokeLinecap="round" />
          <path d="M270 294.4l7 2.4l-6.4 3Z" fill="#8A8A90" stroke="#2A2A30" strokeWidth={0.4} />
          {TUFTS_GROUND.map(([x, y]) => (
            <path key={x} d={`M${x} ${y}q4 -4 9 -2q-2 -3 -6 -3M${x + 2} ${y}q3 -5 7 -6`} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" opacity={0.85} />
          ))}
        </g>
      )}

      {!lure && <g className="nue-arrive">
      <Track type="translate" value={`${num(still.x)} 0`} values={walking ? m.move : undefined}>
        <g transform="translate(340 0)">
          {face(
            <g transform="translate(-340 0)">
              <Track type="translate" value="0 0" values={walking ? m.ground : undefined}>
                {s < 4 && cast(MOON_SHADOW, 0.3)}
                {s < 4 && FIRE_SHADOWS.map((matrix) => cast(matrix, 0.14))}
                <g transform={`translate(${s === 4 ? 392 : 362} 300)`}>
                  <Track type="scale" value="1" values={walking ? m.shrink : undefined}>
                    <ellipse rx={s === 4 ? 180 : 130} ry="7" fill="#0A0810" opacity={0.45} filter="url(#nue-soft-shadow)" />
                  </Track>
                </g>
                {miasma(MIASMA_BACK, 1)}
              </Track>
              {walking && STRIKES.map(({ glow: [x, y, rx, ry], bolt }, i) => (
                <g key={i} className="nue-crawl" opacity={[1, 0.75, 0.5][s]} style={{ '--i': i } as CSSProperties}>
                  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#nue-smoke-glow)" />
                  <path d={bolt} fill="none" stroke="#B8B0FF" strokeWidth={4} opacity={0.5} filter="url(#nue-glow)" />
                  <path d={bolt} fill="none" stroke="#F2F0FF" strokeWidth={1.1} strokeLinejoin="round" strokeLinecap="round" />
                </g>
              ))}
              {s === 4 && <ellipse className="nue-pool" cx="330" cy="301" rx="44" ry="5" fill={BLOOD} opacity={0.8} />}
              {s === 4 && <ellipse className="nue-pool" cx="346" cy="300" rx="12" ry="1" fill="#E8E4F4" opacity={0.25} />}
              {s === 4 && (
                <g className="nue-pool">
                  <path d={SMEAR} fill={BLOOD} opacity={0.45} />
                  <path d={FURROWS} fill="none" stroke="#8A8276" strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
                  <path d={FURROWS} fill="none" stroke="#F2EEE4" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} transform="translate(0 -1)" />
                </g>
              )}
              {/* Poeira de areia em cada pisada, presa ao lugar onde o pé pousou enquanto o corpo segue. */}
              {walking && LEGS.map((spec, k) => (
                <g key={k} transform={k > 1 ? FAR_LEG : undefined}>
                  <Track type="translate" value="0 0" values={m.dust[k].move}>
                    <g opacity={0}>
                      <animate attributeName="opacity" values={m.dust[k].fade} dur={`${PERIOD}s`} repeatCount="indefinite" />
                      {[-10, 0, 9].map((dx, i) => <ellipse key={i} cx={spec.joints[2][0] - 14 + dx} cy={298 - (i % 2) * 2} rx={5 + i} ry={2.6} fill="#D8D0C2" opacity={0.6} />)}
                    </g>
                    {/* A pegada que a pata deixa na areia, sob a poeira e sumindo com ela; ferido, ela sai tingida de sangue. */}
                    <g opacity={0} fill={s >= 2 ? '#7A3A30' : '#7A7266'}>
                      <animate attributeName="opacity" values={m.dust[k].fade} dur={`${PERIOD}s`} repeatCount="indefinite" />
                      <Print x={spec.joints[2][0] - 10} />
                    </g>
                  </Track>
                </g>
              ))}

              <g key={event?.id} ref={steadyLoops} className={event ? `${event.kind} ${event.kind === 'attack' && event.id % 2 === 0 ? 'pounce' : ''}` : undefined}>
                {/* No ataque, a nuvem negra solta o raio que cai à frente do Nue. */}
                {s < 4 && (
                  <g className="nue-storm">
                    <g className="nue-static">{cast(GIANT, 0.4)}</g>
                    <rect className="nue-flash" x="-900" y="-200" width="2480" height="700" fill="#E8E4FF" />
                    <g className="nue-bolt">
                      <path d={BOLT} fill="none" stroke="#B8B0FF" strokeWidth={8} opacity={0.6} filter="url(#nue-glow)" />
                      <path d={BOLT} fill="none" stroke="#F6F4FF" strokeWidth={2.4} strokeLinejoin="round" />
                      <path d="M148 176L132 196M128 250L116 262" fill="none" stroke="#F6F4FF" strokeWidth={1.2} />
                      <ellipse cx="104" cy="300" rx="18" ry="3.4" fill="#F6F4FF" opacity={0.7} filter="url(#nue-glow)" />
                      <path d="M104 300l-12 -8 M104 300l10 -10 M104 300l-4 -14 M104 300l16 -4" stroke="#FFF2C0" strokeWidth={1} strokeLinecap="round" />
                    </g>
                    {/* Marca de queimado na areia onde o raio caiu, com as rachaduras de vidro de areia e a fumaça subindo dela. */}
                    <ellipse cx="104" cy="300.5" rx="20" ry="3.6" fill="#1A1410" opacity={0.6} />
                    <path d={SCORCH} fill="none" stroke="#2A2018" strokeWidth={0.8} strokeLinecap="round" />
                    <path d={SCORCH} fill="none" stroke="#FFB060" strokeWidth={0.3} strokeLinecap="round" opacity={0.7} />
                    {SCORCH_SMOKE.map(([x, y, r], i) => <circle key={i} className="nue-scorch" cx={x} cy={y} r={r} fill="url(#nue-scorch-smoke)" style={{ '--i': i } as CSSProperties} />)}
                  </g>
                )}

                <g transform={RAISED}>
                  {/* No golpe, uma flecha (como a de Yorimasa) vem da esquerda e crava no flanco, arrancando tufos de pelo. */}
                  {s < 4 && (
                    <g className="nue-shot">
                      <Arrow x={330} y={204} a={0} kabura />
                    </g>
                  )}
                  {/* Clarão no ponto onde a flecha crava. */}
                  <path className="nue-spark" d="M330 190L333 201L344 204L333 207L330 218L327 207L316 204L327 201Z" fill="#FFF4D0" />
                  {/* O impacto corre pelo pelo em ondas a partir da flecha. */}
                  <g fill="none" stroke="#E8D9BC" strokeLinecap="round">
                    {[0, 1, 2].map((i) => (
                      <ellipse key={i} className="nue-ripple" cx="330" cy="204" rx={10 + i * 8} ry={7 + i * 6} strokeWidth={1.2 - i * 0.3} style={{ '--i': i } as CSSProperties} />
                    ))}
                  </g>
                  {SCALE_BITS.map(([x, y, dx, dy, turn], i) => (
                    <path key={i} className="nue-tuft" d={`M${x} ${y}l3 -2.4l3 2.4l-3 2.4Z`} fill={SNAKE[s]} stroke={DARK} strokeWidth={0.4}
                      style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg` } as CSSProperties} />
                  ))}
                  {SPRAY.map(([dx, dy, r], i) => (
                    <circle key={i} className="nue-tuft" cx="332" cy="204" r={r} fill={BLOOD} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': '0deg' } as CSSProperties} />
                  ))}
                  {TUFTS.map(([dx, dy, turn], i) => (
                    <path key={i} className="nue-tuft" d={`M330 ${200 + i * 2} q4 -3 9 -1 q-3 2 -9 1Z M332 ${200 + i * 2} q3 -6 8 -6`} fill={fur} stroke={fur} strokeWidth={0.6}
                      style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg` } as CSSProperties} />
                  ))}
                </g>

                <g className="nue-pose">
                  <g clipPath={s < 4 ? 'url(#nue-flank)' : undefined}>
                    <g transform={FAR_LEG}>
                      {leg(FRONT, 2, true)}
                      {leg(HIND, 3, true)}
                    </g>
                  </g>

                  <g transform={RAISED}>
                    <g className="nue-snake">
                      <Morph d={snake.body} frames={film((x) => x.body)} dur={snakeDur} fill={SNAKE[s]} stroke={DARK} strokeWidth={0.8} strokeLinejoin="round" />
                      <Morph d={snake.belly} frames={film((x) => x.belly)} dur={snakeDur} fill={SNAKE_BELLY[s]} />
                      <Morph d={snake.scutes} frames={film((x) => x.scutes)} dur={snakeDur} fill="none" stroke="#7A7040" strokeWidth={0.6} opacity={0.8} />
                      <Morph d={snake.scales} frames={film((x) => x.scales)} dur={snakeDur} fill="none" stroke="#2A3214" strokeWidth={0.4} opacity={0.5} />
                      <Morph d={snake.zigzag} frames={film((x) => x.zigzag)} dur={snakeDur} fill="none" stroke="#1E2410" strokeWidth={2.6} strokeLinejoin="round" opacity={0.75} />
                      <Morph d={snake.coins} frames={film((x) => x.coins)} dur={snakeDur} fill="none" stroke="#1E2410" strokeWidth={1.1} opacity={0.55} />
                      <Morph d={snake.sheen} frames={film((x) => x.sheen)} dur={snakeDur} fill="none" stroke="#E8F0C0" strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
                      <Morph d={snake.body} frames={film((x) => x.body)} dur={snakeDur} fill="url(#nue-snake-form)" />
                      <Morph d={snake.body} frames={film((x) => x.body)} dur={snakeDur} fill="url(#nue-firelight)" />
                      {s >= 2 && <Morph d={snake.scars} frames={film((x) => x.scars)} dur={snakeDur} fill="none" stroke={BLOOD} strokeWidth={2.4} strokeLinecap="round" opacity={0.8} />}
                      {s >= 1 && <Morph d={snake.scars} frames={film((x) => x.scars)} dur={snakeDur} fill="none" stroke="#2A1210" strokeWidth={0.9} strokeLinecap="round" />}
                      <Track type="translate" value={pt(snake.head)} values={film((x) => pt(x.head))} dur={snakeDur}>
                        <Track type="rotate" value={num(snake.angle)} values={film(heading)} dur={snakeDur}>
                          <g className="nue-viper" transform={`scale(1.3 ${Math.abs(snake.angle) > 90 ? -1.3 : 1.3})`}>{viper}</g>
                        </Track>
                      </Track>
                    </g>

                    <g className="nue-breath">
                      <path d={TORSO_PATH} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                      <g clipPath="url(#nue-torso-clip)">
                        <path d={TORSO_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.6} opacity={0.4} />
                        <path d={TORSO_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.6} opacity={0.3} />
                        <g filter="url(#nue-blur)">
                          {MOTTLE.map(([cx, cy, rx, ry, light]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={light ? '#E8D9BC' : DARK} opacity={light ? 0.18 : 0.22} />)}
                        </g>
                        <path d={TORSO_LOCKS.shape} fill={fur} />
                        <path d={TORSO_LOCKS.shadow} fill="none" stroke={DARK} strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
                        <path d={TORSO_LOCKS.crest} fill="none" stroke="#E8D9BC" strokeWidth={0.6} strokeLinecap="round" opacity={0.35} />
                        <path d={BACK_TIPS.shape} fill={DARK} opacity={0.22} />
                        <path d={BACK_TIPS.crest} fill="none" stroke="#C8D2F0" strokeWidth={0.4} strokeLinecap="round" opacity={0.25} />
                        <path d={OLD_SCARS} fill="none" stroke="#B8A890" strokeWidth={1.6} strokeLinecap="round" opacity={0.45} />
                        <path d={OLD_SCARS} fill="none" stroke={DARK} strokeWidth={0.4} strokeLinecap="round" opacity={0.4} />
                        {ROOT_SCALES.map(([x, y], i) => (
                          <path key={i} d={`M${x} ${y}q3 -2.6 6 0q-3 2.6 -6 0Z`} fill={SNAKE[s]} stroke={DARK} strokeWidth={0.4} opacity={0.5 + (x - 448) / 44} />
                        ))}
                        <path d={SPINE_STREAK} fill={DARK} opacity={0.4} filter="url(#nue-blur)" />
                        <path d={SADDLE} fill={DARK} opacity={0.6} filter="url(#nue-blur)" />
                        {/* No Nue magro (a partir de 50%) a luz pega na aresta de cada costela. */}
                        {s >= 2 && <path d={RIBS} fill="none" stroke="#C8C0B8" strokeWidth={0.5} strokeLinecap="round" opacity={0.22} transform="translate(-1.6 -0.6)" />}
                        <path d={BELLY_PATH} fill={BELLY[s]} />
                        <g clipPath="url(#nue-belly-clip)">
                          <path d={BELLY_FUR.light} fill="none" stroke={CREAM[s]} strokeWidth={0.5} opacity={0.5} />
                          <path d={BELLY_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.4} opacity={0.2} />
                        </g>
                        {s >= 2 && (
                          <g>
                            <path d={MATTED.shape} fill="#5A1A14" opacity={0.55} />
                            <path d={MATTED.shadow} fill="none" stroke="#2A0806" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
                            <path d={MATTED.crest} fill="none" stroke="#C0403A" strokeWidth={0.5} strokeLinecap="round" opacity={0.5} />
                          </g>
                        )}
                        {s >= 3 && (
                          <g>
                            <path d={GASH} fill="#6E1A16" stroke="#2A0806" strokeWidth={0.6} />
                            <path d="M302 163C307 162 313 164 316 167" fill="none" stroke="#C86A60" strokeWidth={0.8} strokeLinecap="round" />
                            <path d={GASH_RUN} fill="none" stroke={BLOOD} strokeWidth={1.2} strokeLinecap="round" />
                          </g>
                        )}
                        <rect className="nue-fire" x="250" y="130" width="232" height="128" fill="url(#nue-firelight)" />
                        <g filter="url(#nue-blur)">
                          <path d={LIT} fill="#F4E8D4" opacity={0.16} />
                          <path d={HOLLOW} fill={DARK} opacity={0.3} />
                          <path d={RIBS} fill="none" stroke={DARK} strokeWidth={3} opacity={0.16} />
                          <path d={UNDER} fill="none" stroke={DARK} strokeWidth={8} opacity={0.3} />
                        </g>
                        <rect x="250" y="130" width="232" height="128" fill="url(#nue-body-form)" />
                        <g opacity={0.45}><path className="nue-static" d={BOLT_LIGHT} fill="#C8C0FF" filter="url(#nue-blur)" /></g>
                        {s >= 2 && <path d={BARE} fill="#B48A80" opacity={0.85} />}
                        {s >= 2 && <path d="M330 208 Q338 206 344 211" fill="none" stroke={BLOOD} strokeWidth={0.8} />}
                        <path d={WHORL} fill="none" stroke={DARK} strokeWidth={0.6} strokeLinecap="round" opacity={0.2} />
                        <path d={WHORL} fill="none" stroke="#E8D9BC" strokeWidth={0.4} strokeLinecap="round" opacity={0.14} transform="translate(0.8 -0.8)" />
                        {s >= 2 && <path d={SPLAY} fill="none" stroke="#3A2218" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />}
                      </g>
                      <g className="nue-hackles">
                        <path d={BACK_FRINGE.band} fill={fur} />
                        <path d={BACK_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                        <path d={GUARD.wisps} fill="none" stroke={DARK} strokeWidth={0.6} strokeLinecap="round" opacity={0.65} />
                      </g>
                      <path d={RUMP_FRINGE.band} fill={fur} />
                      <path d={RUMP_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                      <path d={BELLY_FRINGE.band} fill={BELLY[s]} />
                      <path d={BELLY_FRINGE.wisps} fill="none" stroke={BELLY[s]} strokeWidth={0.6} strokeLinecap="round" />
                      <path d={CHEST_FRINGE.band} fill={DARK} opacity={0.85} />
                      <path d={RIM_BACK} fill="none" stroke="#C8D2F0" strokeWidth={1.6} strokeLinecap="round" opacity={0.3} />
                      <g className="nue-static" fill="none" strokeLinejoin="round" strokeLinecap="round">
                        <path d={STATIC} stroke="#B8B0FF" strokeWidth={3} opacity={0.5} filter="url(#nue-glow)" />
                        <path d={STATIC} stroke="#F2F0FF" strokeWidth={0.8} />
                      </g>
                      {/* Com força, fiapos da nuvem negra sobem do dorso; cansado, é o vapor do corpo quente no frio. */}
                      {s < 4 && (
                        <g className="nue-rise" fill="none" stroke={s < 2 ? '#1C1729' : '#E8E4F0'} strokeWidth={s < 2 ? 2.4 : 1.6} strokeLinecap="round" opacity={s < 2 ? 0.55 : 0.3} filter="url(#nue-blur)">
                          {RISING.map((d, i) => <path key={i} d={d} style={{ '--i': i } as CSSProperties} />)}
                        </g>
                      )}

                      {s >= 1 && <path d="M362 188 Q370 204 372 222 M372 186 Q380 202 383 219 M382 186 Q389 200 393 214" fill="none" stroke="#6E1A15" strokeWidth={1.4} strokeLinecap="round" />}
                      {s >= 2 && <path d="M372 222 Q374 230 371 235 Q369 229 372 222Z M393 214 Q395 221 392 225 Q390 220 393 214Z" fill={BLOOD} />}
                      {s >= 2 && <path className="nue-drip" d="M383 220 q2 4 0 6 q-2 -2 0 -6Z" fill={BLOOD} />}
                      {s >= 2 && s < 4 && DRIPS.map(([x, y], i) => (
                        <path key={x} className="nue-drip" d={`M${x} ${y}q1.6 3.4 0 5q-1.6 -1.6 0 -5Z`} fill={BLOOD} style={{ animationDelay: `${i * 0.5}s` }} />
                      ))}
                      {s === 3 && SHED.map(([x, y], i) => (
                        <path key={x} className="nue-shed" d={`M${x} ${y}q4 -3 9 -1q-3 2 -9 1Z M${x + 2} ${y}q3 -6 8 -6`} fill={fur} stroke={fur} strokeWidth={0.5} style={{ '--i': i } as CSSProperties} />
                      ))}
                      {s >= 3 && <ellipse cx="314" cy="214" rx="12" ry="9" fill="#4A2A3A" opacity={0.35} />}
                      {SWELLING.slice(0, Math.max(0, s - 1)).map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.4" fill="#5A1A14" opacity={0.35} filter="url(#nue-blur)" />)}
                      {s >= 2 && s < 4 && BLOOD_GLINTS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.5" fill="#FFE8E0" opacity={0.8} />)}
                      {s === 3 && <path className="nue-twitch" d={TWITCH} fill={DARK} opacity={0.18} filter="url(#nue-blur)" />}
                      {s >= 2 && (
                        <g clipPath="url(#nue-torso-clip)">
                          <path d={SHAFT_SHADOWS[0]} stroke="#0A0810" strokeWidth={2} strokeLinecap="round" opacity={0.3} filter="url(#nue-blur)" />
                          <path d={TRICKLES[0]} fill="none" stroke={BLOOD} strokeWidth={0.9} strokeLinecap="round" />
                        </g>
                      )}
                      {s >= 2 && <Arrow x={404} y={192} a={150} />}
                      {/* Na derrota, as nove estocadas de espada no flanco. */}
                      {s === 4 && STABS.map(([x, y], i) => (
                        <g key={i}>
                          <path d={`M${x} ${y}l5 -3.4`} stroke="#2A0C0A" strokeWidth={1.6} strokeLinecap="round" />
                          <path d={`M${x + 2} ${y}q2 4 0 6q-2 -2 0 -6Z`} fill={BLOOD} />
                        </g>
                      ))}
                    </g>
                  </g>

                  {leg(HIND, 1, false)}
                  {/* No ataque, a pata da frente se ergue e dá uma patada com as garras de fora (nue-swipe), deixando o rastro no ar. */}
                  {leg(FRONT, 0, false)}
                  {s < 4 && (
                    <>
                      <g className="nue-slash" fill="none" stroke="#F4EEE2" strokeLinecap="round">
                        <path d="M214 226 Q236 252 236 286" strokeWidth={2} />
                        <path d="M226 222 Q248 248 248 282" strokeWidth={1.6} />
                        <path d="M238 220 Q258 244 260 276" strokeWidth={1.2} />
                      </g>
                      {/* Sulcos que a patada abre na areia, e a areia que as patas levantam no bote. */}
                      <path className="nue-grooves" d="M208 299 l26 -1.6 M214 301.4 l28 -1.4 M222 303.6 l26 -1" fill="none" stroke="#5E584E" strokeWidth={1.4} strokeLinecap="round" />
                      {KICK.map(([x, y, dx, dy, r], i) => (
                        <circle key={i} className="nue-kick" cx={x} cy={y} r={r} fill="#D8D0C2" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
                      ))}
                    </>
                  )}
                  <g transform={RAISED}>
                    {/* Pelo do tanuki que cai por cima da coxa e da espádua: a emenda entre o corpo mesclado e o tigre. */}
                    {[FRONT, HIND].map((spec, k) => (
                      <g key={k}>
                        <path d={spec.mass.skirt.band} fill={fur} />
                        <path d={spec.mass.skirt.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                      </g>
                    ))}
                    {s >= 3 && (
                      <g clipPath="url(#nue-torso-clip)">
                        <path d={SPLAY_BACK} fill="none" stroke="#3A2218" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
                        <path d={SHAFT_SHADOWS[1]} stroke="#0A0810" strokeWidth={2} strokeLinecap="round" opacity={0.3} filter="url(#nue-blur)" />
                        <path d={TRICKLES[1]} fill="none" stroke={BLOOD} strokeWidth={0.9} strokeLinecap="round" />
                      </g>
                    )}
                    {s >= 3 && <Arrow x={292} y={174} a={122} />}

                    <g transform={HEAD_SIZE}>
                      <g style={{ transform: s === 3 ? 'rotate(-7deg)' : undefined, transformOrigin: '262px 150px' }}>
                        <g className="nue-head">
                          <g transform={s >= 3 ? 'rotate(-20 213 98)' : undefined}>
                            <path d={FAR_EAR} fill={RUFF[s]} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
                            <path d={FAR_EAR_INNER} fill={FACE[s]} opacity={0.7} />
                          </g>
                          <path d={RUFF_UNDER.band} fill={shade(RUFF[s], 0.78)} />
                          <path d={RUFF_UNDER.wisps} fill="none" stroke={shade(RUFF[s], 0.78)} strokeWidth={0.7} strokeLinecap="round" />
                          <path d={CROWN_HAIR.band} fill={RUFF[s]} />
                          <path d={CROWN_HAIR.wisps} fill="none" stroke={RING[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
                          <path d={NAPE.band} fill={RUFF[s]} />
                          <path d={NAPE.wisps} fill="none" stroke={RUFF[s]} strokeWidth={0.7} strokeLinecap="round" />
                          <path d={BEARD.band} fill={RING[s]} />
                          <path d={BEARD.wisps} fill="none" stroke={RING[s]} strokeWidth={0.7} strokeLinecap="round" />
                          <g clipPath="url(#nue-beard-clip)">
                            <path d={BEARD_STRANDS.dark} fill="none" stroke={DARK} strokeWidth={0.4} opacity={0.3} />
                            <path d={BEARD_STRANDS.light} fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.35} />
                            <path d={BEARD.band} fill="url(#nue-firelight)" />
                          </g>
                          <path d={RUFF_FRINGE.band} fill={RUFF[s]} />
                          <path d={RUFF_FRINGE.wisps} fill="none" stroke={RUFF[s]} strokeWidth={0.8} strokeLinecap="round" />
                          <path d={HEAD_PATH} fill={RUFF[s]} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.4} />
                          <g clipPath="url(#nue-head-clip)">
                            <path d={HEAD_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.5} opacity={0.35} />
                            <path d={HEAD_FUR.light} fill="none" stroke="#F0E8DC" strokeWidth={0.5} opacity={0.35} />
                            <rect x="186" y="80" width="100" height="96" fill="url(#nue-head-form)" />
                          </g>
                          <path d={RUFF_FRINGE.band} fill="url(#nue-head-form)" />
                          <path d={RIM_HEAD} fill="none" stroke="#C8D2F0" strokeWidth={1.4} strokeLinecap="round" opacity={0.3} />
                          <path d={CREST} fill={DARK} opacity={0.3} />
                          {s >= 2 && <path d={RUFF_BALD} fill="#B48A80" opacity={0.8} />}

                          {/* A queda da orelha fica num grupo sem CSS: com transform-origin, o rotate do SVG sairia deslocado. */}
                          <g transform={s >= 3 ? 'rotate(24 262 118)' : undefined}>
                            <g className="nue-ear">
                              <path d={s >= 2 ? EAR_TORN : EAR} fill={FACE[s]} stroke="#5A2420" strokeWidth={0.8} />
                              <path d={EAR_INNER} fill="#7A2A26" opacity={0.5} />
                              <path d={EAR_FOLDS} fill="none" stroke="#5A1E1A" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
                              <path d={EAR_VEINS} fill="none" stroke="#B0302A" strokeWidth={0.3} strokeLinecap="round" opacity={0.5} />
                              <path d={EAR_HAIRS} fill="none" stroke={RING[s]} strokeWidth={0.4} strokeLinecap="round" />
                              <path d="M259 109Q265 103.4 272 108" fill="none" stroke="#F4B0A8" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
                              {s >= 2 && <path d="M267 108 l3 3 l-2 2Z" fill={BLOOD} />}
                            </g>
                          </g>

                          <path d={FACE_RING.band} fill={RING[s]} />
                          <path d={FACE_RING.wisps} fill="none" stroke={RING[s]} strokeWidth={0.7} strokeLinecap="round" />
                          <path d={FACE_PATH} fill={FACE[s]} stroke="#6E2420" strokeWidth={0.7} />
                          <g clipPath="url(#nue-face-clip)">
                            <path d={BROW_RIDGE} fill="#8E2A26" opacity={0.6} />
                            <path d={BROW_HAIRS} fill="none" stroke="#5A1A16" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
                            <path d={WRINKLES} fill="none" stroke="#7A2420" strokeWidth={0.6} opacity={0.5} />
                            <path className="nue-scream" d={SNARL} fill="none" stroke="#6E1E1A" strokeWidth={0.6} strokeLinecap="round" />
                            {s >= 3 && (
                              <g opacity={0.5}>
                                <path d={TEAR} fill="none" stroke="#F0ECF4" strokeWidth={0.7} strokeLinecap="round" />
                                <circle cx="212.6" cy="145.2" r="0.8" fill="#F0ECF4" />
                              </g>
                            )}
                            <path d={MOON_BROW} fill="none" stroke="#FFD8CC" strokeWidth={1.2} strokeLinecap="round" opacity={0.3} />
                            <rect x="186" y="100" width="60" height="72" fill="url(#nue-face-form)" />
                          </g>
                          <path d={MUZZLE} fill={FACE[s]} stroke="#6E2420" strokeWidth={0.6} />
                          <path d={MUZZLE} fill="url(#nue-face-form)" />
                          <path d={PORES} fill="none" stroke="#7A2420" strokeWidth={0.7} strokeLinecap="round" opacity={0.3} clipPath="url(#nue-face-clip)" />
                          <path d="M188 136 Q196 133 206 135" fill="none" stroke="#FFD8CC" strokeWidth={0.8} opacity={0.5} />
                          <path d={BRIDGE} fill="none" stroke="#7A2420" strokeWidth={0.9} strokeLinecap="round" />
                          <path d={MOON_NOSE} fill="none" stroke="#FFD8CC" strokeWidth={0.7} strokeLinecap="round" opacity={0.45} />
                          <path d={PHILTRUM} fill="none" stroke="#7A2420" strokeWidth={0.6} opacity={0.6} />
                          <path d={LIP_RIDGE} fill="none" stroke="#F0A096" strokeWidth={0.6} strokeLinecap="round" opacity={0.5} />
                          <path className="nue-nose" d={NOSTRILS} fill="#2A0C0A" />
                          <path d={WHISKERS} fill="none" stroke="#F0E8DC" strokeWidth={0.3} strokeLinecap="round" opacity={0.6} />
                          {s < 3 && <path d={JOWL} fill="none" stroke="#7A2420" strokeWidth={0.5} strokeLinecap="round" opacity={0.5} />}
                          <path d="M192 145.5 Q193.4 149 192.4 152.4" fill="none" stroke="#7A2420" strokeWidth={0.7} opacity={0.7} />
                          {eyes}
                          <path className="nue-brow" d={brows} fill="none" stroke="#4A1412" strokeWidth={1.6} strokeLinecap="round" />
                          {mouth}
                          {s >= 1 && <path d="M228 138 l8 10 M232 136 l7 9" stroke="#6E1A15" strokeWidth={1.1} strokeLinecap="round" />}
                          {s >= 2 && <path d={BRUISE} fill="#5A2A4A" opacity={0.45} filter="url(#nue-blur)" />}
                          {s >= 3 && (
                            <g fill="none" strokeLinecap="round">
                              <path d={BROW_CUT} stroke={BLOOD} strokeWidth={1.1} />
                              <path className="nue-drip" d="M228.6 125.6q1.4 3 0 4.4q-1.4 -1.4 0 -4.4Z" fill={BLOOD} />
                            </g>
                          )}
                          {s >= 2 && <path d="M236 148 Q238 154 235 158 Q233 153 236 148Z" fill={BLOOD} />}
                          {s === 4 && <path d="M236 160 Q240 164 238 168" fill="none" stroke={BLOOD} strokeWidth={1.2} />}
                          {/* Exausto, a espuma no canto da boca e o fio de baba. */}
                          {s >= 3 && (
                            <g>
                              <path d={DROOL} fill="none" stroke="#E8E4D8" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
                              {FOAM.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#F2EEE4" stroke="#B8B0A4" strokeWidth={0.2} opacity={0.85} />)}
                            </g>
                          )}
                          <g className="nue-static" fill="none" strokeLinejoin="round" strokeLinecap="round">
                            <path d={STATIC_RUFF} stroke="#B8B0FF" strokeWidth={2.6} opacity={0.5} filter="url(#nue-glow)" />
                            <path d={STATIC_RUFF} stroke="#F2F0FF" strokeWidth={0.7} />
                          </g>
                          {s < 3 && (
                            <g className="nue-call" fill="none" stroke="#C8C2E0" strokeWidth={0.8} strokeLinecap="round">
                              {CALL.map((d, k) => <path key={k} d={d} style={{ '--i': k } as CSSProperties} />)}
                            </g>
                          )}

                          {/* Bafo que condensa no ar frio da noite. */}
                          {s < 4 && (
                            <g className="nue-vapor">
                              {[0, 1, 2].map((i) => <circle key={i} cx="182" cy="156" r={3 + i} fill="#E8E4F0" style={{ '--i': i } as CSSProperties} />)}
                            </g>
                          )}
                          {s < 3 && (
                            <g className="nue-cry" fill="none" stroke="#ECE6F4" strokeWidth={1.6} strokeLinecap="round">
                              <path d="M176 142 Q168 154 176 166" />
                              <path d="M166 134 Q154 154 166 174" />
                              <path d="M156 126 Q140 154 156 182" />
                            </g>
                          )}
                        </g>
                      </g>
                    </g>
                  </g>
                </g>
              </g>
              <Track type="translate" value="0 0" values={walking ? m.ground : undefined}>{miasma(MIASMA_FRONT, 0.4)}</Track>

              {s === 4 && (
                <g>
                  {FALL_DUST.map(([x, i]) => (
                    <ellipse key={i} className="nue-dust" cx={x} cy="298" rx="16" ry="6" fill="#D8D0C2" style={{ '--i': i } as CSSProperties} />
                  ))}
                  {/* O espírito deixa o corpo: a nuvem negra com os olhos, que se fecham enquanto ela sobe para a lua e some. */}
                  <g className="nue-spirit">
                    <path d={SPIRIT} fill="#14101E" opacity={0.85} filter="url(#nue-blur)" />
                    <path d={SPIRIT} fill="none" stroke="#6A6286" strokeWidth={0.8} opacity={0.5} />
                    <g className="nue-spirit-eyes">
                      <path d="M332 214q4 -2.6 8 0q-4 2.6 -8 0Z M350 214q4 -2.6 8 0q-4 2.6 -8 0Z" fill="#FFD84A" />
                      <path d="M336 212.6v2.8M354 212.6v2.8" stroke="#1A1008" strokeWidth={0.9} />
                    </g>
                  </g>
                  {/* A nuvem negra que trazia o Nue se desfaz em fumaça e uma pena da flecha desce rodopiando. */}
                  {[[300, 210, 30], [360, 190, 36], [430, 206, 28], [250, 230, 24], [520, 236, 26], [400, 170, 22]].map(([x, y, r], i) => (
                    <circle key={i} className="nue-dissipate" cx={x} cy={y} r={r} fill="url(#nue-cloud)" style={{ animationDelay: `${i * 0.12}s` }} />
                  ))}
                  {/* Pouco depois da queda, o corpo some selado no utsubo-bune, com a cauda ainda se mexendo na fresta e o
                      sangue vazando pela emenda da tampa. */}
                  <g className="nue-boat">
                    <path d={BOAT} fill="#4A3826" stroke="#1E160E" strokeWidth={1} />
                    <path d="M232 276H492M228 290H496M240 296H486" stroke="#2E2216" strokeWidth={0.7} opacity={0.8} />
                    <path d="M230 280H494" stroke="#120C08" strokeWidth={1.4} />
                    <path d="M234 270H488" stroke="#7A6448" strokeWidth={0.8} opacity={0.7} />
                    <path d={BOAT_GRAIN} fill="none" stroke="#2E2216" strokeWidth={0.5} opacity={0.6} />
                    {BOAT_KNOTS.map(([x, y, rx, ry]) => (
                      <g key={x}>
                        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#2E2216" />
                        <ellipse cx={x} cy={y} rx={rx * 1.8} ry={ry * 1.8} fill="none" stroke="#2E2216" strokeWidth={0.4} opacity={0.6} />
                      </g>
                    ))}
                    {BOAT_PETALS.map(([x, y, a]) => <ellipse key={x} cx={x} cy={y} rx="2" ry="1.1" fill="#D8A8B4" transform={`rotate(${a} ${x} ${y})`} />)}
                    <path d="M222 300Q360 296 500 300Q360 303 222 300Z" fill="#E4DCCC" opacity={0.7} />
                    {BOAT_SEEP.map(([x, y], i) => <path key={x} className="nue-seep" d={`M${x} ${y}q-3 -6 1 -11q4 -5 0 -10`} fill="none" stroke="#1C1729" strokeWidth={1.6} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />)}
                    <ellipse cx="232" cy="284" rx="7" ry="15" fill="#6A5236" stroke="#1E160E" strokeWidth={0.8} />
                    <path d="M232 274a3 9 0 1 0 0.1 0M232 279a1.4 4.4 0 1 0 0.1 0" fill="none" stroke="#3E2E1C" strokeWidth={0.6} />
                    {BOAT_ROPES.map((x) => (
                      <g key={x}>
                        <path d={`M${x} 268V300M${x + 4} 268V300`} stroke="#B8A47A" strokeWidth={1.6} />
                        <path d={`M${x - 1} 274h7v12h-7Z`} fill="#EDE4CC" />
                        <circle cx={x + 2.5} cy="277" r="1.3" fill="#B0302A" />
                        <path d={`M${x + 2.5} 279.4v5`} stroke="#2A1E18" strokeWidth={0.6} />
                      </g>
                    ))}
                    <path d="M300 281C301 285 299 288 300 292M410 281C409 284 411 287 410 290" fill="none" stroke={BLOOD} strokeWidth={1.4} strokeLinecap="round" />
                    {SALT.map((x) => (
                      <g key={x}>
                        <ellipse cx={x} cy="302" rx="6" ry="1.4" fill="#2A2420" opacity={0.3} />
                        <path d={`M${x - 5} 302l5 -9l5 9Z`} fill="#F4F2EC" stroke="#B8B2A6" strokeWidth={0.4} />
                        <path d={`M${x} 293l-1.6 9`} stroke="#D8D4CA" strokeWidth={0.6} />
                        <path d={`M${x - 7} 302h14`} stroke="#4A3826" strokeWidth={1.2} />
                      </g>
                    ))}
                    {/* Cavilhas na emenda da tampa, tufos de pelo presos nela, placas de casca no alto e musgo na base. */}
                    {PEGS.map((x) => (
                      <g key={x}>
                        <circle cx={x} cy="280" r="1.6" fill="#6A5236" stroke="#120C08" strokeWidth={0.5} />
                        <path d={`M${x - 0.8} 279.4l1.4 -.4`} stroke="#9A8060" strokeWidth={0.4} />
                      </g>
                    ))}
                    <path d={CAUGHT_FUR} fill="none" stroke="#8A7A68" strokeWidth={0.7} strokeLinecap="round" />
                    <path d={BARK_PLATES} fill="#2E2216" stroke="#7A6448" strokeWidth={0.3} />
                    {MOSS.map(([x, y, r]) => (
                      <g key={x} fill="#3E4A2A">
                        <ellipse cx={x} cy={y} rx={r} ry="1.8" opacity={0.8} />
                        <ellipse cx={x + r * 0.4} cy={y - 1} rx={r * 0.5} ry="1.2" fill="#5A6A3A" />
                      </g>
                    ))}
                    <path className="nue-boat-tail" d="M494 280C504 276 512 280 514 288C516 294 522 296 528 292" fill="none" stroke="#3E4A2A" strokeWidth={3.4} strokeLinecap="round" />
                  </g>
                  <g className="nue-feather">
                    <g transform="translate(250 294) rotate(-80)">
                      <path d="M0 0 C-3 -6 -3 -14 0 -20 C3 -14 3 -6 0 0Z" fill="#EDE6D8" stroke="#3A3028" strokeWidth={0.5} />
                      <path d="M0 2 V-20 M-2 -6 L2 -8 M-2 -12 L2 -14" stroke="#2A2420" strokeWidth={0.8} />
                    </g>
                  </g>
                </g>
              )}
            </g>,
          )}
        </g>
      </Track>
      </g>}
      {/* Fumaça rala na frente do corpo, para ele ficar no meio dela e não diante dela. */}
      {walking && !lure && <g opacity={[1, 0.75, 0.5][s]}><Smoke puffs={SMOKE_FRONT} /></g>}
      </g>
    </svg>
  )
}
