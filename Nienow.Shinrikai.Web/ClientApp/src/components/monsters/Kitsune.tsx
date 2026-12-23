import { useContext, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Censored, DefsScope, noise, num, useDef, useScope, steadyLoops, type Pt } from '../battle/art'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import { Face, FACES, type FacePalette } from './parts/Face'
import { Front } from '../scenes/inari/Front'
import { InariRoad } from '../scenes/InariRoad'
import { lerpTable, mapPath, reshape } from './parts/proportions'
import { GLOW, NOTCH } from './NureOnna'
import { CAP, Hand, LURE } from './TamamoNoMae'
import { Body, BodyDefs, Neck, SaggedBelly } from './kitsune/Body'
import { CharmDefs, FoxMask, Geta, Kanzashi, Lantern, MaskCord, Moths, Pole, Tabi } from './kitsune/Charms'
import { damageOf, EDGE, FUR, HEAD_OFFSET, TAILS } from './kitsune/coat'
import { Dropped } from './kitsune/Dropped'
import { Breath, FlameDefs, Flames, StillFlame, Volley } from './kitsune/Flames'
import { BackHair, CrownHair, FarLock, HairDefs, NearLock } from './kitsune/Hair'
import { Head, HeadDefs } from './kitsune/Head'
import { ClosedCollar, ClosedFront, Hem, KimonoDefs, LanternSleeve, ObiShadow, SilkArt, TorsoFolds } from './kitsune/Kimono'
import { Jewel, JewelDefs, Soul } from './kitsune/Jewel'
import { LEAF_TINTS, MAPLE, MAPLE_VEINS, OAK, OAK_VEINS } from './kitsune/leaves'
import { Leg, LegDefs, LyingLeg } from './kitsune/Legs'
import { Mend } from './kitsune/Mend'
import { Obi, ObiDefs } from './kitsune/Obi'
import { Smoke, SproutingEars, SproutingTails, Unmasking } from './kitsune/Reveal'
import { FoxShape, GroundShadow } from './kitsune/Shadow'
import { TailArt, TailDefs, Tails, TailStubs } from './kitsune/Tails'
import { Cinders, Swipe, Traces } from './kitsune/Traces'
import { useBefore } from './kitsune/useBefore'
import { Visage } from './kitsune/Visage'
import { Windswept } from './kitsune/Wind'
import { BloodOnRoad, BodyWounds, FaceWounds, HitBurst, Slash, Wounds } from './kitsune/Wounds'
import { Fingers, HAND, HAND_FIT } from './YukiOnna'

// Pescoço: o esternocleidomastóideo, de trás da orelha à fúrcula (o de cá inteiro, o de lá curto, pelos três quartos), a
// luz na borda dele, a sombra que o queixo deita na garganta e a dobra macia dela.
const NECK_MUSCLES = 'M348.6 99C350.6 105 353.6 111 357.4 117.6M359.6 98.4C359.2 104 359.8 110 361.8 116.8'
const NECK_LIGHT = 'M347.8 100C349.6 106 352.4 111.6 356 117.4'
const THROAT = 'M349.6 97.4C352 101 356 102.6 359.8 101'
const THROAT_FOLD = 'M352.6 106.4C354.4 107.4 356.6 107.4 358.4 106.6'

const HEAD_TILT = [0, 0, -4, -11, -38]
// Movimento parado (cabeça, corpo, caudas): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.4, 1.8, 2.4, 3.2, 3.2]
// Isca: a moça da estrada. Cabelo branco como o pelo da raposa, olhos de âmbar e as marcas vermelhas da raposa no canto
// dos olhos; kimono branco de chamas azuis (kitsunebi) usado frouxo, com o decote aberto até a faixa baixa e a fenda
// mostrando a perna, a máscara de raposa de Inari presa de lado e a lanterna na mão.
const KIMONO = '#E6E9F0'
const HAIR = '#ECE9F0'
const HAIR_SHEEN = '#A9A2BE'
const VERMILION = '#C8402A'
const WOMAN_SKIN = '#F8E2D4'
const WOMAN_FACE: FacePalette = { skin: WOMAN_SKIN, lid: VERMILION, iris: ['#F6D27A', '#C0801C'], lips: '#D6102C', blush: '#F08A8E', brow: '#B9B2C4' }
const HEAD_FIT = 'translate(350 109) scale(1.14) translate(-350 -104)'
// Corpo realista, de 6,5 cabeças (o SD tem umas 4,5): para onde vai a altura de cada marco do corpo SD (queixo, clavícula,
// mamilo, cintura, quadril, gancho, joelho, tornozelo e sola) e a largura, em relação ao centro (x 362), em cada altura.
// A cabeça encolhe para 0,723 da SD presa ao queixo (HEAD_FIT_REAL); o busto sobe inteiro, sem mudar nada nele (.bust no
// Kitsune.css), para o mamilo ficar a uma cabeça abaixo do queixo.
const HEAD_FIT_REAL = 'translate(350 88.15) scale(.824) translate(-350 -104)'
// Em cabeças a partir do alto (y 52, cabeça de 38,4): mamilo em 2, umbigo (y 184) em 2,9, gancho em 3,35, quase na metade
// da altura, e joelho em 4,8; o tronco não passa da coxa.
const REAL_Y: Pt[] = [[107, 86.8], [121, 102.6], [160, 130.3], [186, 163.4], [203, 174.6], [207, 181], [243, 237], [287, 288.2], [300, 300]]
// Braço de lá, pendente: do ombro (y 121) ao punho ele encolhe junto com o tronco, e não com as pernas, para a mão parar
// na altura do gancho e não do joelho. Até o fim do ombro (y 136) ele desce como o tronco, para a manga não descolar dele.
const REAL_ARM: Pt[] = [[107, 86.8], [121, 102.6], [136, 113.25], [233, 190]]
// Larguras em cabeças (38,4 no corpo realista): ombros com 1,55, tórax no mamilo com 1,25, cintura com 1,1 logo acima
// do umbigo e quadril com 1,6, abrindo em curva a partir do umbigo. O tronco do SD é quase reto (56 no peito, 48 na
// cintura), então o fator muda a cada altura.
const REAL_WIDTH: Pt[] = [[112, 1], [121, 1.1], [130, 1.05], [143, 0.95], [157, 0.88], [164, 0.86], [176, 0.84], [180, 0.86], [186, 0.95], [190, 1], [195, 0.99], [203, 1], [207, 1.04]]
// Pernas em cabeças: coxa com 0,75 logo abaixo do gancho e 0,55 acima do joelho, joelho com 0,45, panturrilha com 0,5 e
// tornozelo com 0,22. O mapa de altura estica a perna 1,55 vezes e sem isto ela afinava num palito, com um vão largo
// entre as coxas. Cada perna engrossa em volta do próprio eixo (LEG_AXIS, o x do meio dela no SD; a de lá é o espelho em
// x 362), do gancho até o tornozelo; o pé fica como está.
const LEG_AXIS: Pt[] = [[205, 346.4], [214, 345.2], [222, 344.3], [230, 343.7], [241, 343.5], [249, 341.3], [256, 338.5], [263, 335.5], [269, 332.6], [276, 330], [282, 327.3], [287.5, 325.8]]
const LEG_WIDTH: Pt[] = [[205, 1], [214, 1.09], [222, 1.19], [230, 1.33], [236, 1.45], [241, 1.5], [249, 1.38], [256, 1.36], [263, 1.3], [269, 1.35], [276, 1.3], [286, 1.3], [292, 1]]
const toLeg = ([x, y]: Pt): number => {
  const axis = 362 - lerpTable(LEG_AXIS, y, false)
  const d = axis + (Math.abs(x - 362) - axis) * lerpTable(LEG_WIDTH, y, false)
  return x < 362 ? 362 - d : 362 + d
}
// Pés com uma cabeça de comprimento: do tornozelo (y 284 a 288) para baixo, cada pé alonga para o lado a partir do meio do
// tornozelo dele (o de lá é o de cá espelhado em x 362).
const FOOT_LONG = 1.3
const toFoot = ([x, y]: Pt): number => {
  const ankle = x < 362 ? 325.8 : 398.2
  return ankle + (x - ankle) * (1 + (FOOT_LONG - 1) * Math.min(1, Math.max(0, (y - 284) / 4)))
}
const realHead = ([x, y]: Pt): Pt => [350 + 0.723 * (x - 350), 88.15 + 0.723 * (y - 109)]
// Braço da lanterna e o lado de lá só descem (a largura deles não acompanha a da cintura); o pescoço passa da escala da
// cabeça para a do corpo em 14 de altura e o cabelo das costas, que cai até a cintura, em 90.
// A manga da lanterna fica como o braço, menos a borda de dentro, que acompanha a cintura (x de 318 a 332 passa aos poucos
// para o mapa do corpo) para continuar encostada nela.
type Reach = 'body' | 'leg' | 'arm' | 'far' | 'sleeve' | 'hair'
const toReal = ([x, y]: Pt, reach: Reach): Pt => {
  const ry = lerpTable(REAL_Y, y, true)
  if (reach === 'sleeve') {
    const pull = Math.min(1, Math.max(0, (x - 318) / 14))
    return [x + (toReal([x, y], 'body')[0] - x) * pull, ry]
  }
  if (reach === 'arm' || reach === 'far') return [x, reach === 'far' ? lerpTable(REAL_ARM, y, true) : ry]
  if (y < 107) return realHead([x, y])
  const a = Math.min(1, (y - 107) / (reach === 'hair' ? 90 : 14))
  const fx = reach === 'body' || reach === 'leg' ? toFoot([reach === 'leg' ? toLeg([x, y]) : x, y]) : x
  return [realHead([x, y])[0] * (1 - a) + (362 + (fx - 362) * lerpTable(REAL_WIDTH, y, false)) * a, ry]
}
const reachOf = (el: Element): Reach => (el.closest('.nogitsune-far') ? 'far' : el.closest('.nogitsune-sleeve') ? 'sleeve' : el.closest('.nogitsune-arm') ? 'arm' : el.closest('.nogitsune-hair') ? 'hair' : el.closest('.nogitsune-woman-leg') ? 'leg' : 'body')
// Fora do mapa: a cabeça (tem o próprio HEAD_FIT_REAL), o busto (sobe inteiro), o vento e o que é da raposa.
const NOT_RESHAPED = '.kept, .bust, .nogitsune-head, .nogitsune-streak, .nogitsune-leaf, .nogitsune-puff'
// O kimono marca o quadril logo abaixo da faixa (a curva sai da cintura fina e volta para cair até a barra) e desce
// solto até o chão.
const SKIRT = 'M336 194C330 204 324 214 323.4 228C322.6 250 312 276 298 300H474C462 292 448 280 438 264C426 246 414 236 410 224C405 210 397 200 390 192Z'
const HIP_LIGHT = 'M333.6 200C329 208 326.4 216 325.8 226M394 199C400 206 405 214 407.4 223'
// A aba da frente se afasta da perna a partir da fenda; por trás dela aparece o forro vermelho.
const FLAP = 'M336 194C330 204 324 214 323.4 228C322.6 250 312 276 298 300H316C326 262 334 230 346 206C342 202 339 198 338 194Z'
const SLIT = 'M346 206C334 230 326 262 316 300H372C366 268 360 236 352 206Z'
const SLIT_EDGE = 'M346 206C334 230 326 262 316 300'
const SLIT_BACK = 'M352 206C358 236 364 268 372 300'
// Pernas em proporção humana para esta figura (do ombro, y 131, ao chão, y 300, ela tem uns 206 de altura): gancho perto
// de y 205, joelho em 242, tornozelo em 288; coxa com uns 20 de largura no meio, joelho e panturrilha com 13 e tornozelo
// com 6, pé com uns 28 de comprimento. Vista de três quartos virada para a esquerda: a frente (coxa, joelho e canela) fica
// à esquerda e a panturrilha atrás, à direita.
// Perna feminina de frente, em A (centro do corpo em x 362), num contorno liso por pontos: coxa longa e cheia, quase
// vertical, que estreita até um joelho alto e fino com a rótula marcada; dali a canela abre até os pés afastados, com a
// panturrilha alta por fora e mais baixa por dentro, afinando até o tornozelo.
// Perna de cá, a que sai pela fenda: o joelho um pouco à frente passa por cima da aba (KNEE_CLIP).
const LEG = 'M333 198C332.9 199.3 332.3 203.3 332.2 206C332.1 208.7 332.2 211.3 332.4 214C332.6 216.7 333 219.3 333.4 222C333.8 224.7 334.4 227.7 335 230C335.6 232.3 336.3 234.2 336.8 236C337.3 237.8 337.9 239.5 338 241C338.1 242.5 338 243.6 337.6 245C337.2 246.4 336.4 247.9 335.6 249.4C334.8 250.9 333.6 252.3 332.6 254C331.6 255.7 330.5 257.4 329.6 259.4C328.7 261.4 327.7 263.6 327 266C326.3 268.4 325.9 271.3 325.4 274C324.9 276.7 324.2 279.7 323.8 282C323.4 284.3 323 286.7 322.8 287.6C319.8 290.6 312 293.4 305.6 295.4C301.8 296.6 301.6 300 304.8 300.4H329.8C331.8 300 332 297 330.6 294.4C329.6 292.2 328.8 290 328.8 287.4C329.1 286.5 329.9 283.9 330.8 282C331.7 280.1 333 278.1 334.2 276C335.4 273.9 336.8 271.6 338.2 269.4C339.6 267.2 341.3 265.2 342.4 263C343.5 260.8 344.3 258.5 345 256.4C345.7 254.3 346.1 252.4 346.6 250.6C347.1 248.8 347.8 247 348.2 245.4C348.6 243.8 348.6 242.5 349 241C349.4 239.5 349.8 238.3 350.4 236.6C351 234.9 351.6 232.9 352.4 230.6C353.2 228.3 354.3 225.5 355.2 222.6C356.1 219.7 357.1 215.9 358 213C358.9 210.1 360.2 206.3 360.6 205L360 198Z'
const LEG_EDGE = LEG.slice(0, LEG.lastIndexOf('L'))
// A sombra da perna começa no lado da bacia (o de PELVIS), para não enfraquecer na emenda com ela.
const LEG_SHADE = `M338 181C338.2 188 335 193.6 ${LEG_EDGE.slice(1)}`
// Joelho, dobra de trás do joelho, panturrilha, osso do tornozelo e os dedos.
const LEG_LINES = 'M340 246Q343 248 346 245.8M327.6 285.6Q329 286.8 328 288.6M307.4 295.8Q308.4 297.8 307.6 300M311.4 294.6Q312.4 296.8 311.6 300'
// Do joelho para baixo a perna fica na frente da aba; o corte diagonal acompanha a borda da fenda.
const KNEE_CLIP = 'M333 232L296 266V310H358V232Z'
// Perna de lá: a de cá espelhada no centro do corpo (x 362), virada para fora inteira, do quadril ao pé, como numa
// pessoa de pé com as pernas abertas e os pés apontando cada um para o seu lado. Fica atrás da saia.
const FAR_LEG_FIT = 'matrix(-1 0 0 1 724 0)'
// Corpo inteiro sob o kimono, para as partes que aparecem pelas aberturas serem coerentes: a bacia sai da cintura do
// tronco (BODY), alarga no quadril por igual dos dois lados e entrega cada coxa à sua perna (LEG na frente e a mesma
// espelhada atrás); embaixo desce em V até o gancho, deixando o vão entre as coxas. Fica toda coberta pela saia; só se
// vê pela fenda. O caminho fica aberto: o contorno não passa no topo, que é a emenda com o tronco.
// Os lados saem da cintura em curva longa e descem pelo mesmo contorno do topo de cada coxa (LEG), para o quadril não
// fazer degrau onde a perna começa.
const PELVIS = 'M338 181C338.2 188 335 193.6 333 198C332.9 199.3 332.4 201.6 332.3 203C341 204 350 205 357 207.4Q362 211 367 207.4C374 205 383 204 391.7 203C391.6 201.6 391.1 199.3 391 198C389 193.6 385.8 188 386 181'
// Por baixo do kimono não há calcinha, que no Japão só chegou no século XX: nua, o púbis fica à mostra; censurada, ela
// veste o susoyoke.
// Sombra da pele nua: uma só, macia (nogi-soft), por dentro do contorno do tronco e da bacia (BODY_EDGE) e de cada perna
// (LEG_EDGE). Com o degradê de cada peça na caixa dela, a luz saltava onde as larguras mudam e as emendas viravam faixas.
const BODY_EDGE = 'M347 117C342.6 119 338 121.6 335.4 125.6C333.4 129 333.2 136 334.2 143C334.6 150 334.8 157 335 164C336 172 338 179 338 181C338.2 188 335 193.6 333 198C332.9 199.3 332.4 201.6 332.3 203M372 117C380 119 386 121.6 388.6 125.6C390.6 129 390.8 136 389.8 143C389.4 150 389.2 157 389 164C388 172 386 179 386 181C385.8 188 389 193.6 391 198C391.1 199.3 391.6 201.6 391.7 203'
// Virilha: só uma sombra macia que sai do osso do quadril e some antes do púbis (uma linha até o gancho recortava o quadril
// em triângulos).
const GROIN = 'M340.4 193C343.6 196.4 347 199.2 350.6 201.4M383.6 193C380.4 196.4 377 199.2 373.4 201.4'
const PUBIC = 'M358.4 199.6Q360.6 199 362 198.8Q363.4 199 365.6 199.6Q364 201.6 362 203Q360 201.6 358.4 199.6Z'
const PUBIC_STRANDS = 'M358.6 199.8q.8 .9 .4 1.8M359.8 199.4q.9 1 .5 2.2M361 199q.8 1.2 .3 2.6M362.2 198.9q.6 1.3 0 2.9M363.4 199.1q.4 1.2 -.3 2.6M364.6 199.4q.2 1.1 -.5 2.1M365.4 199.8q0 .8 -.6 1.5'
const CLEFT = 'M362 203.6C361.6 205.4 361.6 207.4 362 209.6'
const LABIA_MINORA = 'M362 204.2C360.2 205.6 359.9 208.2 361.2 210C361.7 210.5 362.3 210.5 362.8 210C364.1 208.2 363.8 205.6 362 204.2Z'
const LABIA_SIDES = 'M359.4 204C358.2 205.8 358.4 208.2 360.2 209.6M364.6 204C365.8 205.8 365.6 208.2 363.8 209.6'
// Censurada, ela veste o susoyoke, o pano enrolado no quadril que as mulheres usavam sob o kimono: branco, com a ponta
// de cima cruzando na frente e a barra vermelha no meio das coxas.
const SUSOYOKE = 'M335 186C333 193 331.6 200 331 206C330.2 214 329.8 221 329.8 228C340 230.6 352 231.2 362 230.8C372 231.2 384 230.6 394.2 228C394.2 221 393.8 214 393 206C392.4 200 391 193 389 186Z'
const SUSOYOKE_OVERLAP = 'M357 186C356 200 354.6 215 353.6 230.8'
const SUSOYOKE_FOLDS = 'M341 200C340 210 339.4 220 339.6 229.6M347.6 204C347 214 346.6 222 346.8 230.4M372 204C372.6 214 373 222 372.8 230.6M383 200C384 210 384.6 220 384.4 229.4'
const SUSOYOKE_HEM = 'M329.8 228C340 230.6 352 231.2 362 230.8C372 231.2 384 230.6 394.2 228'
// Fenda aberta pela rajada: a aba da frente voa para fora mostrando o forro e a fenda sobe até o lado do quadril; o lado
// de dentro (SLIT_BACK) não se mexe.
// O topo fica abaixo da faixa e ao lado do quadril, longe do púbis.
// A aba voa a 0,6 do caminho (nogitsune-skirt-flutter no CSS, presa em x 337): a borda de fora da fenda é a dela nessa
// escala, para a fenda não mostrar mais do que a aba descobre. A borda de dentro é a que o vento abre bem para a
// direita (SLIT_BACK_WIDE): desce rente ao gancho, abaixo do púbis, e se afasta até a barra, dobrando o forro para fora.
const SLIT_BACK_WIDE = 'M352.4 207.4C357 222 370 244 386 262C398 276 410 290 424 300'
const SLIT_WIDE = 'M338.6 199.6C332.8 224 328 262 322 300H424C410 290 398 276 386 262C370 244 357 222 352.4 207.4C348 204.6 344 202 339.6 199.6Z'
const BACK_LINING = 'M352.4 207.4C357 222 370 244 386 262C398 276 410 290 424 300H432C416 290 404 274 392 260C376 242 362 222 354 208Z'
const SLIT_EDGE_WIDE = 'M339.6 199.6C330 224 322 262 312 300'
const FLAP_WIDE = 'M334 194C324 208 314 226 306 246C298 264 288 280 278 294C286 296 300 299 312 300C322 262 330 224 339.6 199.6Z'
const FLAP_LINING = 'M339.6 199.6C330 224 322 262 312 300H304C316 264 326 228 336.6 200Z'
const FLAP_FOLDS = 'M332 206C322 228 310 256 294 284M336 214C328 236 318 262 304 290'

// Perna de lá: a de cá espelhada, com a mesma pele e brilho, só sem a tornozeleira.
function FarLeg() {
  return (
    <g transform={FAR_LEG_FIT}>
      <WomanLeg bare />
    </g>
  )
}

// Aréola e mamilo nos tons rosados da moça da Nure-onna (aréola do centro para a borda; mamilo em luz, meio e sombra) e
// as glândulas de Montgomery em volta da aréola (graus).
const AREOLA = ['#cf7674', '#e0948e', '#ebb2ac', '#f5ccc7']
const TEAT = ['#e69793', '#bd6463', '#944345']
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]

// Tronco sob o kimono (HIDDEN_TORSO, com os seios de BUST), para o corpo ficar inteiro e coerente com o que aparece
// no decote: cintura com sombra, clavículas, seios com volume, prega de baixo, aréola e mamilo no ponto NIPPLE (o
// mesmo que marca o kimono), o vale entre eles e o umbigo.
function Teat({ at: [x, y], k }: { at: Pt; k: number }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx={x} cy={y} rx="7.4" ry="7" fill={def.url('nogi-areola')} />
      <ellipse cx={x} cy={y} rx="4.8" ry="4.6" fill="none" stroke={AREOLA[0]} strokeWidth={0.4} strokeDasharray="0.4 1.1" opacity={0.22} />
      {GLANDS.map((a) => {
        const r = 4.8 + 1.8 * noise(a + k * 7)
        const gx = x + r * Math.cos((a * Math.PI) / 180)
        const gy = y + r * 0.96 * Math.sin((a * Math.PI) / 180)
        return <circle key={a} cx={num(gx)} cy={num(gy)} r={num(0.26 + 0.14 * noise(a + 3))} fill={AREOLA[0]} opacity={0.45} />
      })}
      <circle cx={x + 0.4} cy={y + 0.5} r="2.2" fill="#873c3f" opacity={0.3} />
      <circle cx={x} cy={y} r="2" fill={def.url('nogi-nipple')} />
      <path d={`M${num(x - 1.5)} ${num(y + 0.7)}Q${x} ${num(y + 1.7)} ${num(x + 1.5)} ${num(y + 0.7)}`} fill="none" stroke={TEAT[2]} strokeWidth={0.35} opacity={0.4} />
      <circle cx={x - 0.7} cy={y - 0.7} r="0.7" fill="#fad7d4" opacity={0.65} />
      <circle cx={x + 0.8} cy={y - 1} r="0.3" fill="#FFFFFF" opacity={0.8} />
    </g>
  )
}

// Seios nus como os da Nure-onna: o contorno só aparece onde o seio passa da borda do tronco (desenhado antes dele) e,
// por cima do tronco, a pele é contínua com o peito; o volume vem do mesmo degradê do decote (nogi-bust), da luz no alto,
// da prega e da sombra macia embaixo.
function BareBreast({ c, side, k, under = true }: { c: Pt; side: number; k: number; under?: boolean }) {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g>
      <Mound c={c} side={side}>
        {under && <ellipse cx={c[0] + side * 2} cy={c[1] + 21} rx="15" ry="4.5" fill={def.url('nogi-under')} />}
        {/* O alto do seio some no peito (nogi-breast-top), como no decote: só a metade de baixo tem volume e contorno. */}
        <g mask={def.url('nogi-breast-top')}>
          <path d={breast(c, side)} fill={WOMAN_SKIN} />
          <path d={breast(c, side)} fill={def.url('nogi-bust')} />
        </g>
        <ellipse cx={c[0] - side * 4} cy={c[1] - 2} rx="7" ry="5" fill={def.url('nogi-highlight')} opacity={0.3} />
        <ellipse cx={c[0] + side * -9} cy={c[1] - 5} rx="1.4" ry="5" fill={GLOW} opacity={0.28} transform={`rotate(${side * 14} ${c[0] + side * -9} ${c[1] - 5})`} />
        <path d={crease(c, side)} fill="none" stroke="#A86A5E" strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
        {k === 0 && <circle cx={MOLE[0]} cy={MOLE[1]} r="0.6" fill="#5A3A34" opacity={0.75} />}
        {!censored && <Areola c={c} side={side}><Teat at={NIPPLE(c, side)} k={k} /></Areola>}
      </Mound>
    </g>
  )
}

// Braço de lá, pendente na manga, com a mão no quadril: fica na frente do tronco (a manga sai do ombro) e atrás do seio,
// cujo contorno é redesenhado por cima dela onde os dois se cruzam.
function FarArm() {
  const def = useDef()
  const [c, side] = BUST[1]
  return (
    <>
      <g className="nogitsune-far">
        <g className="nogitsune-hip-hand"><g className="rigid" transform={FAR_HAND}><g className="nogitsune-palm"><Hand skin={WOMAN_SKIN} /></g></g></g>
        {/* A manga inteira só com a mão no quadril; com o antebraço erguido (nogitsune-tuck, nogitsune-clutch) a manga dele
            sobe junto e aqui fica só a do braço. */}
        <g className="nogitsune-hip-hand">
          <path d={SLEEVE_BACK} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
          <path d={SLEEVE_BACK} fill={def.url('nogi-sleeve')} />
          <SilkArt piece="hanging" shape={SLEEVE_BACK} soft />
          <Hem d="M409 236.6C400 236.6 392 230 389 218" w={2.4} />
        </g>
        {['tuck', 'clutch'].map((gesture) => (
          <g key={gesture} className={`nogitsune-${gesture}-arm`} clipPath={def.url(`nogi-${gesture}-upper-clip`)}>
            <path d={SLEEVE_BACK} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
            <path d={SLEEVE_BACK} fill={def.url('nogi-sleeve')} />
          </g>
        ))}
      </g>
      <g clipPath={def.url('nogi-sleeve-back-clip')}>
        <g className="bust"><BreastEdge c={c} side={side} /></g>
      </g>
    </>
  )
}

// No corpo realista o seio encolhe (CSS) em volta da raiz dele no peito, levando o mamilo junto; a aréola (Areola)
// volta ao tamanho dela em volta do mamilo.
function Mound({ c, side, children }: { c: Pt; side: number; children: ReactNode }) {
  return <g className="nogitsune-mound" style={{ transformOrigin: `${c[0] + side * 2}px ${c[1] - 17}px` }}>{children}</g>
}

function Areola({ c, side, children }: { c: Pt; side: number; children: ReactNode }) {
  const [x, y] = NIPPLE(c, side)
  return <g className="nogitsune-areola" style={{ transformOrigin: `${x}px ${y}px` }}>{children}</g>
}

const BreastEdge = ({ c, side }: { c: Pt; side: number }) => <Mound c={c} side={side}><path d={breast(c, side)} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} /></Mound>

function HiddenTorso() {
  const def = useDef()
  return (
    <g>
      <g className="bust">
        {BUST.map(([c, side], k) => <BreastEdge key={k} c={c} side={side} />)}
      </g>
      <path d={HIDDEN_TORSO} fill={WOMAN_SKIN} />
      <path d={TORSO_SIDES} fill="none" stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
      {/* A mesma sombra entra de novo na bacia (nogi-pelvis-clip), que fica por cima: as duas casam na emenda. A luz
          quente da lanterna bate do lado de cá e a do luar no alto dos ombros. */}
      <g clipPath={def.url('nogi-bare-torso-clip')}>
        <SkinShade d={BODY_EDGE} />
        <rect x="330" y="112" width="34" height="96" fill={def.url('nogi-warm')} />
        <ellipse cx="341" cy="123" rx="4" ry="1.6" fill={GLOW} opacity={0.3} />
        <ellipse cx="383" cy="123" rx="4" ry="1.6" fill={GLOW} opacity={0.3} />
      </g>
      <FarArm />
      <g className="bust">
        {BUST.map(([c, side], k) => <BareBreast key={k} c={c} side={side} k={k} />)}
      </g>
      <Chest />
    </g>
  )
}

// Corpo inteiro sob o kimono: o tronco, a bacia embaixo das coxas (a borda dela some sob elas), as duas pernas e, por
// cima, o púbis nu ou, censurada, o susoyoke.
function HiddenBody() {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g className="nogitsune-hidden-body">
      <HiddenTorso />
      <path d={PELVIS} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
      <g clipPath={def.url('nogi-pelvis-clip')}><SkinShade d={BODY_EDGE} /></g>
      {/* Depois da bacia, que começa logo acima do umbigo e o cobria. */}
      <Belly bare />
      <FarLeg />
      <WomanLeg />
      {censored ? (
        <g>
          <path d={SUSOYOKE} fill="#F7F4F8" stroke="#BDB6CC" strokeWidth={0.5} />
          <path d={SUSOYOKE} fill={def.url('nogi-limb')} opacity={0.35} />
          <path d={SUSOYOKE_FOLDS} fill="none" stroke="#BDB6CC" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
          <path d={SUSOYOKE_OVERLAP} fill="none" stroke="#A9A2BE" strokeWidth={0.6} />
          <path d={SUSOYOKE_HEM} fill="none" stroke={VERMILION} strokeWidth={2} />
        </g>
      ) : (
        <g>
          <ellipse cx="362" cy="199" rx="9" ry="4.6" fill={def.url('nogi-highlight')} opacity={0.35} />
          <path d={GROIN} fill="none" stroke="#A86A5E" strokeWidth={1.6} strokeLinecap="round" opacity={0.12} />
          <path d={LABIA_SIDES} fill="none" stroke="#A86A5E" strokeWidth={0.9} strokeLinecap="round" opacity={0.22} />
          <ellipse cx="360.2" cy="206.4" rx="0.9" ry="2.2" fill={GLOW} opacity={0.45} />
          <ellipse cx="363.8" cy="206.4" rx="0.9" ry="2.2" fill={GLOW} opacity={0.3} />
          <path d={CLEFT} fill="none" stroke="#A86A5E" strokeWidth={1.4} strokeLinecap="round" opacity={0.18} />
          <path d={LABIA_MINORA} fill="#C98480" />
          <path d={LABIA_MINORA} fill="none" stroke="#9A5654" strokeWidth={0.35} opacity={0.4} />
          <ellipse cx="361.2" cy="206.8" rx="0.4" ry="1.4" fill="#FFFFFF" opacity={0.35} />
          <path d={CLEFT} fill="none" stroke="#8E5A52" strokeWidth={0.45} strokeLinecap="round" opacity={0.75} />
          <ellipse cx="362" cy="210.2" rx="2" ry="0.8" fill="#8E5A52" opacity={0.15} />
          <path d={PUBIC} fill={HAIR_SHEEN} opacity={0.12} />
          <path d={PUBIC_STRANDS} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.3} strokeLinecap="round" opacity={0.5} />
        </g>
      )}
    </g>
  )
}

// Perna com volume: degradê, brilho na coxa e na canela, sombra do lado de dentro, as linhas do joelho ao pé, unhas
// vermelhas, a tira do geta e uma tornozeleira de cordão com o guizo de Inari.
const SkinShade = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#A86A5E" strokeWidth={7} opacity={0.3} filter={useDef().url('nogi-soft')} />

function WomanLeg({ bare = false }: { bare?: boolean }) {
  const def = useDef()
  return (
    <g className="nogitsune-woman-leg">
      {/* Contorno aberto no topo da coxa, a emenda com a bacia: o de dentro começa no gancho. */}
      <path d={LEG} fill={WOMAN_SKIN} />
      <path d={LEG_EDGE} fill="none" stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
      <g clipPath={def.url('nogi-leg-clip')}>
        <SkinShade d={LEG_SHADE} />
        <ellipse cx="341" cy="220" rx="4.4" ry="15" fill={def.url('nogi-highlight')} opacity={0.5} transform="rotate(4 341 220)" />
        <ellipse cx="343" cy="242" rx="2.4" ry="2.8" fill={def.url('nogi-highlight')} opacity={0.55} />
        <ellipse cx="337.6" cy="263" rx="1.8" ry="13" fill={def.url('nogi-highlight')} opacity={0.5} transform="rotate(24 337.6 263)" />
        <path d="M359 211C357.6 220 355 229 351.4 237" fill="none" stroke="#A86A5E" strokeWidth={4} strokeLinecap="round" opacity={0.14} />
        {/* Quadril e coxa: a sombra do lado de fora, onde o glúteo e o trocânter arredondam o contorno, a luz no músculo da
            frente acima do joelho e a covinha de dentro, logo acima dele. */}
        <path d="M333.6 199C332.6 207 332.8 216 334.2 225" fill="none" stroke="#A86A5E" strokeWidth={3.4} strokeLinecap="round" opacity={0.12} />
        <ellipse cx="339" cy="233.4" rx="2" ry="5" fill={def.url('nogi-highlight')} opacity={0.35} transform="rotate(-8 339 233.4)" />
        <ellipse cx="347.4" cy="236.6" rx="1.8" ry="3" fill="#A86A5E" opacity={0.05} transform="rotate(20 347.4 236.6)" />
      </g>
      <path d={LEG_LINES} fill="none" stroke="#B08A80" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
      <path d="M302.6 297.6Q303.4 297 304.2 297.8Q303.4 299 302.6 297.6Z" fill="#C8243A" opacity={0.8} />
      {!bare && (
        <>
          <path d="M322.6 284.2Q326 286.6 329.4 283.6" fill="none" stroke={VERMILION} strokeWidth={0.9} strokeLinecap="round" />
          <circle cx="325.4" cy="287.4" r="1.2" fill="#E3B54A" stroke="#9C6F1E" strokeWidth={0.3} />
        </>
      )}
      <path d="M306 298.6Q312 294.6 318 297.4" fill="none" stroke={VERMILION} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  )
}
// Tronco no formato da Nure-onna, em três quartos e virado para a esquerda: ombro de cá baixo, cintura fina. O kimono
// veste o corpo direto, sem camadas por baixo. Cada parte é um objeto próprio (BODY, BUST, OPEN, SASH e os componentes
// Torso, Bust, Neckline e Sash), para ajustar à mão. Os ombros do kimono passam um pouco acima dos do corpo (HIDDEN_TORSO),
// para a pele não aparecer por cima; o topo desce no meio para dentro do decote, sem traço atravessando o pescoço.
const BODY = 'M344 115.4C339 118.2 335 122.4 333 129C331.4 133 331 139 332 143C333 150 334 157 335 164C336 172 338 179 338 186C337.6 190 337 193 336.6 196H388.8C388.4 193 387 190 386 186C386 179 388 172 389 164C390 157 391 150 392 143C393 139 393 135 391 131C392.4 125.6 386 116 364 115C358 120.6 350 120.8 344 115.4Z'
// Tronco nu sob o kimono: a cintura e o quadril de BODY, mas com ombros de corpo (o kimono alarga e arredonda os dele):
// do pescoço desce o trapézio até o ombro e o deltoide cai reto até a axila.
const HIDDEN_TORSO = 'M347 117C342.6 119 338 121.6 335.4 125.6C333.4 129 333.2 136 334.2 143C334.6 150 334.8 157 335 164C336 172 338 179 338 186C337.6 190 337 193 336.6 196H388.8C388.4 193 387 190 386 186C386 179 388 172 389 164C389.2 157 389.4 150 389.8 143C390.8 136 390.6 129 388.6 125.6C386 121.6 380 119 372 117Z'
// Contorno do tronco só nos lados: embaixo a pele segue na bacia e em cima no pescoço, sem linha cortando o corpo.
const [TORSO_LEFT, TORSO_RIGHT] = HIDDEN_TORSO.slice(0, -1).split('H388.8')
const TORSO_SIDES = `${TORSO_LEFT}M388.8 196${TORSO_RIGHT}`
// Pescoço com os lados do da Tamamo-no-Mae, mas a base desce reta e some aos poucos (nogi-neck-skin) sobre o peito, em vez
// de terminar no V que o kimono escondia: sem kimono ele se funde aos ombros. Contorno só nos lados. O degradê já traz a
// sombra do queixo, nos mesmos tons e alturas da do decote (nogi-neck), para os dois emendarem sem degrau.
const NOGI_NECK = 'M347 98C348.4 108 347.8 114 344 120L344 126H364V120C359 114 358 108 360.6 96Z'
const NOGI_NECK_SIDES = 'M347 98C348.4 108 347.8 114 344 120M364 120C359 114 358 108 360.6 96'
const WAIST_SHADE = 'M335 164C336 172 338 179 338 186C337.6 190 337 193 336.6 196H344C341 190 341 184 339 172ZM389 164C388 172 386 179 386 186C386.4 190 388 193 388.8 196H381C383 190 383 184 385 172Z'
const CLAVICLES = 'M336 129C342 131 348 129 353 125M371 125C376 129 382 131 388 129'
// Seios em gota da Nure-onna (centro, lado de fora: −1 o de cá, 1 o de lá): a encosta de cima sai do peito abaixo da
// clavícula e a metade de baixo é cheia e redonda; por dentro os dois se encontram em 362.
const BUST: [Pt, number][] = [[[345, 157], -1], [[379, 157], 1]]
// Ponto do mamilo em cada seio (no mesmo lugar da Nure-onna): o kimono marca o tecido ali; fica nomeado como referência
// de anatomia para as outras criaturas.
const NIPPLE = ([x, y]: Pt, side: number): Pt => [x + side * 2, y + 3]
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
// Gola fechada da versão censurada: as golas se cruzam logo abaixo da fúrcula, a de cá por cima, e descem até a faixa
// do lado de lá; da pele só fica o V curto do pescoço.
const MODEST_OPEN = 'M346 118C349 123 352.6 128 356 132C359 127 361 122 362 117Z'


// Rajada da isca (Kitsune.css, ciclo de 24 s): golas que levantam mostrando o forro, a mão de lá que sobe e segura as duas
// golas no peito (antebraço na manga, de onde a manga pende), riscos de vento e folhas de bordo arrastadas.
// Decote aberto pela rajada: as golas se afastam e mostram mais da encosta de dentro de cada seio, sem chegar à frente
// deles; é o excesso que a mão fecha. Cada gola se afasta por igual de cima a baixo.
const OPEN_WIDE = 'M342.4 118C345.4 130 346.4 142 345.4 154C346.4 170 351.4 186 353.4 196H372.6C374.6 186 378.6 170 378.6 154C378.6 142 374.6 130 365.6 117Z'
const LAPELS_WIDE = 'M342.4 118C345.4 130 346.4 142 345.4 154C346.4 170 351.4 186 353.4 196M365.6 117C374.6 130 378.6 142 378.6 154C378.6 170 374.6 186 372.6 196'
const FLAPS: [string, string][] = [
  ['M342.4 118C345.4 130 346.4 142 345.4 154C340.6 150 335.6 140 334.6 128C336.2 123 338.6 120 342.4 118Z', '347px 136px'],
  ['M365.6 117C374.6 130 378.6 142 378.6 154C383.4 148 386.4 138 385.4 128C380.4 122 372.6 118 365.6 117Z', '371px 136px'],
]
// Mangas da Yuki-onna com o alto puxado até o ombro, para o tecido sair dele e não abaixo, deixando o ombro nu como um
// calombo: a de cá (braço da lanterna) parte do deltoide e a de lá, que pende, cobre a curva do ombro.
const SLEEVE = 'M337 121.4C311.1 123.4 283 131 254.9 137L250.3 157C246.8 172 245.6 190 249.1 206C251.4 216 257.3 223 269 224C285.4 225 301.8 214 315.8 200C322.8 192 328.7 182 331 170Z'
// Com o antebraço de lá erguido, fica só a manga do braço, cortada por baixo da manga do antebraço de cada gesto: na
// mão no cabelo, a do antebraço sobe do cotovelo (TUCK_SLEEVE); na mão no peito, sai da borda de cima de CLUTCH_SLEEVE.
// O corte passa pelo mapa do corpo, como a manga do antebraço, para casar com ela também no corpo realista; as bordas de
// fora vão longe para nenhuma cair dentro da manga.
const TUCK_UPPER = 'M300 0H600V150L418 160C412 170 400 176 388 172L300 160Z'
const CLUTCH_UPPER = 'M300 0H600V186L414 182L378 147H300Z'
const SLEEVE_BACK = 'M378 118.6C392 120 405 140 411 162C415 180 421 200 425 218C427 230 420 238 409 238C397 238 390 229 388 214L384 170Z'
const CLUTCH_SLEEVE = 'M378 147L414 178C414 186 410 192 404 196C398 204 384 208 376 200C368 190 366 172 370 155Z'
const CLUTCH_HEM = 'M370 155C366 172 368 190 376 200C384 208 398 204 404 196'
const CLUTCH_HAND = 'translate(373 151) rotate(4) translate(-301 -150)'
const STREAKS: [number, number, number][] = [[150, 96, 70], [210, 150, 90], [120, 200, 60], [260, 236, 80], [180, 270, 70], [300, 74, 50], [90, 128, 54]]
const LEAVES: Pt[] = [[170, 132], [230, 210], [140, 250]]

// Anatomia da pele à mostra, a mesma da Nure-onna (o tronco é o dela): pescoço e fúrcula, o rubor do colo, a luz no
// alto das encostas, a pinta na do seio de cá, as últimas costelas sob os seios e, na rajada, o arrepio da pele exposta
// ao vento frio. A luz e a sombra das clavículas ficam de fora: no V estreito só as pontas apareciam, como arranhões.
const MOLE: Pt = [356.8, 149.6]
const RIB_HINTS = 'M355.4 168.6C357.4 170 359.6 170.6 361.4 170.4M369.4 168.6C367.4 170 365.4 170.6 363.6 170.4'
const GOOSEBUMPS: Pt[] = Array.from({ length: 34 }, (_, i): Pt => [348 + 28 * noise(i * 3.7 + 2), 124 + 56 * noise(i * 6.1 + 13)])

// Peito e barriga, iguais no decote e nua: clavículas, fúrcula, a covinha do esterno e o rubor do colo; o vale entre os
// seios, a luz na barriga, as últimas costelas e o umbigo.
function Chest() {
  const def = useDef()
  return (
    <g fill="none" stroke="#A86A5E" strokeLinecap="round">
      <path d={CLAVICLES} strokeWidth={0.7} opacity={0.4} />
      <path d={NOTCH} fill="#A86A5E" stroke="none" opacity={0.3} />
      <path d="M356 122Q359 126 362 122" strokeWidth={0.7} opacity={0.4} />
      <ellipse cx="362" cy="141" rx="16" ry="10" fill={def.url('nogi-blush')} stroke="none" />
    </g>
  )
}

// Nua (bare), sem a gola apertando um seio contra o outro, o vale entre eles é só uma sombra rasa.
function Belly({ bare = false }: { bare?: boolean }) {
  return (
    <g fill="none" stroke="#A86A5E" strokeLinecap="round">
      <path d="M362.4 140C363 148 363 156 362.4 168" strokeWidth={4} opacity={bare ? 0.07 : 0.14} />
      <path d="M362.4 144C362.8 152 362.8 160 362.4 168" strokeWidth={bare ? 0.5 : 0.8} opacity={bare ? 0.15 : 0.45} />
      <ellipse cx="363.6" cy="175" rx="3.4" ry="6" fill={GLOW} stroke="none" opacity={0.18} />
      <path d={RIB_HINTS} strokeWidth={0.6} opacity={0.2} />
      <ellipse cx="363.4" cy="184" rx="2.4" ry="3" fill="#8A5E62" stroke="none" opacity={0.14} />
      <path d="M363 182.6C362.6 183.6 362.8 184.8 363.4 185.4C364 184.8 364.2 183.6 363.8 182.6Z" fill="#6E4248" stroke="none" opacity={0.5} />
    </g>
  )
}

export function Throat() {
  return (
    <g fill="none" stroke="#A86A5E" strokeLinecap="round">
      <path d={THROAT} strokeWidth={2.4} opacity={0.12} />
      <path d={THROAT_FOLD} strokeWidth={0.5} opacity={0.3} />
      <path d={NECK_MUSCLES} strokeWidth={0.7} opacity={0.3} />
      <path d={NECK_LIGHT} stroke={GLOW} strokeWidth={0.6} opacity={0.35} />
    </g>
  )
}

function Torso() {
  const def = useDef()
  return (
    <g>
      <path d={BODY} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
      <path d={BODY} fill={def.url('nogi-cloth')} />
      <path d={WAIST_SHADE} fill="#5A4E5E" opacity={0.16} />
      <g clipPath={def.url('nogi-torso-clip')}>
        <TorsoFolds />
      </g>
    </g>
  )
}

// Seios cobertos pelo kimono: o tecido segue a forma (sem aro em cima, que se funde ao peito), o volume vem do degradê,
// das dobras de tensão e da prega de baixo, e cada um faz sombra no tronco.
function CoveredBreast({ c, side, k, under = true }: { c: Pt; side: number; k: number; under?: boolean }) {
  const def = useDef()
  const n = NIPPLE(c, side)
  const censored = useContext(Censored)
  return (
    <g className={censored ? undefined : 'nogitsune-jiggle'} style={{ animationDelay: `${k * 0.08}s` }}>
      <Mound c={c} side={side}>
      {under && <ellipse cx={c[0] + side * 2} cy={c[1] + 21} rx="15" ry="4.5" fill="#5A4E5E" opacity={0.2} />}
      <path d={breast(c, side)} fill={KIMONO} />
      <path d={breast(c, side)} fill={def.url('nogi-bust-cloth')} />
      <ellipse cx={c[0] - side * 4} cy={c[1] - 6} rx="9" ry="6" fill={def.url('nogi-highlight')} opacity={0.6} />
      <path d={pull(c, side)} fill="none" stroke="#5A4E5E" strokeWidth={0.7} strokeLinecap="round" opacity={0.3} />
      <path d={crease(c, side)} fill="none" stroke="#5A4E5E" strokeWidth={0.9} strokeLinecap="round" opacity={0.45} />
      {/* O mamilo marca o tecido fino (no ponto dele na Nure-onna): luz em cima, sombra embaixo e duas pregas curtas. */}
      {!censored && (
        <>
      <ellipse cx={n[0] + side * 0.6} cy={n[1] + 2.6} rx="1.8" ry="1" fill="#5A4E5E" opacity={0.16} />
      <ellipse cx={n[0]} cy={n[1]} rx="2.2" ry="1.4" fill={def.url('nogi-highlight')} opacity={0.7} />
      <path d={`M${num(n[0] + side * 1.4)} ${num(n[1] + 1.6)}q${side * 2.4} 1 ${side * 4} 3.4M${num(n[0] - side * 1.4)} ${num(n[1] + 2)}q${side * -1.2} 1.6 ${side * -1.6} 3.6`} fill="none" stroke="#5A4E5E" strokeWidth={0.5} strokeLinecap="round" opacity={0.22} />
        </>
      )}
      </Mound>
    </g>
  )
}

function Bust() {
  return <g className="bust">{BUST.map(([c, side], k) => <CoveredBreast key={k} c={c} side={side} k={k} />)}</g>
}

// O seio de cá fica na frente da manga da lanterna, que pende ao lado dele: por cima da manga ele é desenhado de novo,
// recortado pela forma dela (nogi-sleeve-clip, que balança junto), nu e, se ela estiver vestida, coberto pelo kimono. A
// sombra de baixo fica de fora: na manga ela virava mancha.
// Manga 0,8 para a direita: somada à própria manga, o recorte cobre também o traço da borda de dentro, que passa para fora
// da forma (a manga balança com transform no CSS, então o deslocamento não pode ser um atributo transform).
const SLEEVE_REACH = mapPath(SLEEVE, ([x, y]) => [x + 0.8, y])

function FrontBreast() {
  const def = useDef()
  const censored = useContext(Censored)
  const [c, side] = BUST[0]
  return (
    <g clipPath={def.url('nogi-sleeve-clip')}>
      <g className="bust">
        <BreastEdge c={c} side={side} />
        <BareBreast c={c} side={side} k={0} under={false} />
        {!censored && <g className="garment"><CoveredBreast c={c} side={side} k={0} under={false} /></g>}
      </g>
      {censored && <g className="garment"><ClosedFront /></g>}
    </g>
  )
}

// Pele à mostra no decote: a encosta de dentro de cada seio com o mesmo volume deles, o vale, as clavículas, a barriga e o
// umbigo; a gola por cima, com o vivo branco.
function Neckline({ wide = false }: { wide?: boolean }) {
  const def = useDef()
  const lapels = wide ? LAPELS_WIDE : LAPELS
  return (
    <g>
      <path d={wide ? OPEN_WIDE : OPEN} fill={WOMAN_SKIN} />
      <g clipPath={def.url(`nogi-open${wide ? '-wide' : ''}-clip`)}>
        <rect x="340" y="112" width="40" height="24" fill={def.url('nogi-neck')} />
        <Chest />
        <g className="bust">
          {BUST.map(([c, side], k) => (
            <g key={k} className="nogitsune-jiggle" style={{ animationDelay: `${k * 0.08}s` }}>
              <Mound c={c} side={side}>
                <path d={breast(c, side)} fill={def.url('nogi-bust')} />
                <path d={crease(c, side)} fill="none" stroke="#A86A5E" strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
                {/* Luz no alto da encosta de dentro, onde o seio vira para cima. */}
                <ellipse cx={c[0] + side * -9} cy={c[1] - 5} rx="1.4" ry="5" fill={GLOW} opacity={0.28} transform={`rotate(${side * 14} ${c[0] + side * -9} ${c[1] - 5})`} />
                {k === 0 && <circle cx={MOLE[0]} cy={MOLE[1]} r="0.6" fill="#5A3A34" opacity={0.75} />}
              </Mound>
            </g>
          ))}
        </g>
        <rect x="340" y="166" width="40" height="34" fill={def.url('nogi-belly')} />
        <Belly />
        {/* Sombra das golas na pele: cai para dentro do decote, rente ao vivo. */}
        <path d={wide ? LAPELS_WIDE : LAPELS} fill="none" stroke="#8A5E62" strokeWidth={4} opacity={0.14} />
        {/* Na rajada, a pele exposta ao vento frio da noite arrepia. */}
        {wide && GOOSEBUMPS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.25" fill="#A86A5E" opacity={0.35} />)}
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

function ModestNeckline() {
  const def = useDef()
  return (
    <g>
      <path d={MODEST_OPEN} fill={WOMAN_SKIN} />
      <path d={MODEST_OPEN} fill={def.url('nogi-neck')} />
      <ClosedCollar />
    </g>
  )
}

const FAR_HAND = 'translate(413 233) rotate(-70) translate(-301 -150)'
// Mão de lá ajeitando o cabelo atrás da orelha (nogitsune-tuck): o antebraço sobe do cotovelo, com a manga pendendo dele,
// e a mão chega ao lado da cabeça puxando uma mecha.
const TUCK_SLEEVE = 'M380 98C386 92 394 94 396 100C402 118 410 140 414 160C418 178 416 196 406 204C396 210 386 204 384 192C382 176 386 160 390 146C388 130 384 112 380 98Z'
const TUCK_HEM = 'M414 160C418 178 416 196 406 204C396 210 386 204 384 192'
const TUCK_HAND = 'translate(388 96) rotate(18) translate(-301 -150)'
const TUCK_LOCK = 'M371 72C377 75 382 82 384 92'
// Gola escorregando do ombro de lá (nogitsune-slip, só sem censura): a abertura do kimono vai de fechada ao ombro nu e
// depois se abre contornando o lado do seio de lá e passando por baixo dele até a lapela, na faixa, e volta. Cada parada
// é a borda aberta (do ombro à lapela, três curvas) e a volta pela lapela, no espaço do corpo SD; as keyframes de
// nogitsune-open transformam uma na outra, por isso todas têm os mesmos comandos.
// Aberta, a metade de lá do kimono caiu inteira: a volta (lapel) e o alto (top) passam à esquerda da lapela de lá
// (LAPELS), para a pele cobrir o vivo dela do pescoço até a faixa.
type Open = { edge: Pt[]; lapel: Pt[]; top?: Pt }
const OPENS: Open[] = [
  { edge: [[390.6, 126], [390.4, 125.8], [390.2, 125.6], [390, 125.4], [384, 121.5], [376, 118], [370, 117.2], [368, 116.6], [367, 116], [366.1, 115.7]], lapel: [[366.06, 115.66], [366.03, 115.63]] },
  { edge: [[393.2, 142], [393, 141.6], [392.8, 141.4], [392.6, 141.2], [386, 135.4], [378, 128], [372, 124], [371, 123.4], [370.4, 122.8], [370, 122.4]], lapel: [[369, 120], [367.4, 117.6]] },
  { edge: [[391.6, 128], [397.6, 140], [400.4, 160], [397, 176], [392, 182.6], [382, 182.6], [375.4, 182.4], [372, 182.4], [369, 182.4], [366, 182.4]], lapel: [[366.4, 160], [366, 134]], top: [359, 116.8] },
]
// No corpo realista o busto sobe inteiro (.bust no CSS) e fica mais longe da faixa: a abertura contorna o seio onde ele
// está, logo abaixo dele.
const OPEN_REAL: Open = { edge: [[391.6, 128], [397.6, 134], [400.4, 150], [399, 178], [394, 188], [382, 190], [375.4, 190], [372, 190], [369, 190], [366.2, 190]], lapel: [[366.4, 164], [366, 132]], top: [359, 116.8] }
const SHOULDER_TOP: Pt[] = [[366, 115.6], [376, 116], [386, 119], [390.6, 126]]
// Caminhos da abertura (pele) e da borda já no corpo posto (pose e, no realista, toReal), como variáveis do CSS.
function slipOpen(real: boolean): CSSProperties {
  const at = (p: Pt) => (real ? toReal(pose(p), 'body') : pose(p))
  const xy = (ps: Pt[]) => ps.map((p) => at(p).map((v) => v.toFixed(2)).join(' '))
  const vars = (real ? [OPENS[0], OPENS[1], OPEN_REAL] : OPENS).map(({ edge, lapel, top: start }, i) => {
    const [s, ...c] = xy(edge)
    const curves = `C${c.slice(0, 3).join(' ')}C${c.slice(3, 6).join(' ')}C${c.slice(6, 9).join(' ')}`
    const [top, ...shoulder] = xy([start ?? SHOULDER_TOP[0], ...SHOULDER_TOP.slice(1)])
    return [
      [`--open${i}`, `path("M${top}C${shoulder.join(' ')}L${s}${curves}C${xy(lapel).join(' ')} ${top}Z")`],
      [`--open-edge${i}`, `path("M${s}${curves}")`],
    ]
  })
  return Object.fromEntries(vars.flat()) as CSSProperties
}
// Mechas que a rajada cola no corpo, contornando a cintura e o quadril.
const CLING = 'M394 140C398 158 394 172 384 182C378 188 372 194 368 202M398 146C402 166 398 180 390 190C386 196 382 204 380 212M390 136C392 152 388 166 380 176'
// Antebraço da lanterna sob a manga, que aparece quando a rajada empurra a manga braço acima.
const FOREARM = 'M244.5 141.4C251 139.4 262 137.4 272 136L272 151.6C262 152.8 252 153.6 245.4 153.4Z'
// Pegadas de geta na estrada, de onde ela veio.
const PRINTS: Pt[] = [[432, 305], [452, 309], [474, 304.6], [496, 308.6], [520, 305]]
// Kitsunebi miúdos rondando a barra da moça: a única pista, além da sombra, do que ela é.
const WISPS: Pt[] = [[288, 262], [484, 254]]

// Contrapposto da isca, no espaço do corpo SD (antes do corpo realista): o peso vai para a perna de cá, então o quadril
// desliza para ela (POSE_DX) e sobe desse lado, com os ombros inclinados ao contrário (POSE_TILT, por unidade de x a
// partir do meio, até 32 para cada lado, para o braço da lanterna só acompanhar o ombro). Do quadril aos pés o
// deslocamento cai em linha reta, para as pernas continuarem retas, e os pés ficam onde estão. A cabeça e o busto ficam fora do mapa e andam com POSE_HEAD e POSE_BUST.
const POSE_DX: Pt[] = [[107, -2], [121, -2.4], [160, -3.6], [203, -7], [300, 0]]
const POSE_TILT: Pt[] = [[121, -0.05], [170, 0], [203, 0.08], [243, 0], [300, 0]]
export const POSE_HEAD = -2
const pose = ([x, y]: Pt): Pt => [
  x + lerpTable(POSE_DX, y, false),
  y + lerpTable(POSE_TILT, y, false) * Math.max(-32, Math.min(32, x - 362)),
]

// Grava o corpo realista (e a pose, se posed) a cada render, só nas peças que ainda não passaram pelo mapa (cada uma
// fica marcada): o que monta depois, como a gola ao ligar ou desligar a censura, entra já mapeado.
function useRealBody(real: boolean, posed = false) {
  const root = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    const g = root.current
    if ((!real && !posed) || !g) return
    reshape(g, NOT_RESHAPED, (el) => {
      const reach = reachOf(el)
      const placed = posed ? pose : (p: Pt) => p
      return (p) => (real ? toReal(placed(p), reach) : placed(p))
    })
  })
  return root
}

// Degradês e recortes do corpo nu (HiddenBody).
function WomanDefs({ real }: { real: boolean }) {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('nogi-limb')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
        <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset="1" stopColor="#A86A5E" stopOpacity={0.3} />
      </linearGradient>
      <radialGradient id={def.id('nogi-areola')} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={AREOLA[0]} stopOpacity="0.92" />
        <stop offset="55%" stopColor={AREOLA[1]} stopOpacity="0.82" />
        <stop offset="82%" stopColor={AREOLA[2]} stopOpacity="0.48" />
        <stop offset="100%" stopColor={AREOLA[3]} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={def.id('nogi-nipple')} cx="42%" cy="38%" r="55%">
        <stop offset="0%" stopColor={TEAT[0]} />
        <stop offset="55%" stopColor={TEAT[1]} />
        <stop offset="100%" stopColor={TEAT[2]} />
      </radialGradient>
      <radialGradient id={def.id('nogi-highlight')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('nogi-bust')} cy=".2" r=".85">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
        <stop offset=".3" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset=".65" stopColor="#A86A5E" stopOpacity={0} />
        <stop offset="1" stopColor="#A86A5E" stopOpacity={0.32} />
      </radialGradient>
      <linearGradient id={def.id('nogi-fade-in')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000000" />
        <stop offset=".42" stopColor="#FFFFFF" />
      </linearGradient>
      {/* Em unidades da caixa de quem usa a máscara: kept, para o mapa do corpo realista não mexer nela. */}
      <mask id={def.id('nogi-breast-top')} maskContentUnits="objectBoundingBox"><rect className="kept" width="1" height="1" fill={def.url('nogi-fade-in')} /></mask>
      <linearGradient id={def.id('nogi-warm')} gradientUnits="userSpaceOnUse" x1="330" y1="0" x2="356" y2="0">
        <stop offset="0" stopColor="#FFB070" stopOpacity={0.22} />
        <stop offset="1" stopColor="#FFB070" stopOpacity={0} />
      </linearGradient>
      <filter id={def.id('nogi-soft')} x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="1.8" /></filter>
      <radialGradient id={def.id('nogi-under')}>
        <stop offset="0" stopColor="#A86A5E" stopOpacity={0.3} />
        <stop offset="1" stopColor="#A86A5E" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('nogi-blush')}>
        <stop offset="0" stopColor="#F08A8E" stopOpacity={0.3} />
        <stop offset="1" stopColor="#F08A8E" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('nogi-belly')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8A5E62" stopOpacity={0.24} />
        <stop offset=".5" stopColor="#8A5E62" stopOpacity={0} />
        <stop offset="1" stopColor="#8A5E62" stopOpacity={0.2} />
      </linearGradient>
      <linearGradient id={def.id('nogi-neck')} gradientUnits="userSpaceOnUse" x1="0" y1={real ? 92.4 : 112} x2="0" y2={real ? 111.8 : 134}>
        <stop offset="0" stopColor="#8A5E62" stopOpacity={0.22} />
        <stop offset="1" stopColor="#8A5E62" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('nogi-neck-skin')} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".53" stopColor="#E0C5BB" />
        <stop offset=".73" stopColor="#E6CDC2" />
        <stop offset="1" stopColor={WOMAN_SKIN} stopOpacity={0} />
      </linearGradient>
      <clipPath id={def.id('nogi-leg-clip')} className="nogitsune-woman-leg"><path d={LEG} /></clipPath>
      <clipPath id={def.id('nogi-bare-torso-clip')}><path d={HIDDEN_TORSO} /></clipPath>
      <clipPath id={def.id('nogi-pelvis-clip')}><path d={PELVIS} /></clipPath>
    </>
  )
}

/**
 * A moça da isca, de frente para o viajante na estrada: segura a lanterna de papel com a chama azul do kitsunebi, a
 * cabeça pende num ciclo de 24 s até o sorriso de canto e a piscadela, e de vez em quando a ponta da cauda escapa da
 * barra; a sombra dela na estrada já é a da raposa. entry 'reveal' (ao sair da isca): ela se assusta, as orelhas e as
 * caudas brotam, a máscara cai e tudo some numa nuvem de onde sai a raposa; 'return' (curada de volta): ela reaparece da
 * nuvem.
 */
function Nogitsune({ entry, real, hit }: { entry: 'still' | 'reveal' | 'return'; real: boolean; hit?: number }) {
  const def = useDef()
  const root = useRealBody(real, true)
  // Censurada, o kimono fica fechado: gola cruzada no pescoço, sem fenda e sem a rajada que abre decote e fenda.
  const censored = useContext(Censored)
  return (
    <g ref={root} className={`nogitsune bodies ${entry} ${real ? 'real' : ''}`}>
      <defs>
        <WomanDefs real={real} />
        <linearGradient id={def.id('nogi-cloth')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.32} />
        </linearGradient>
        <linearGradient id={def.id('nogi-sleeve')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.3} />
        </linearGradient>
        <radialGradient id={def.id('nogi-bust-cloth')} cx=".42" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset=".8" stopColor="#5A4E5E" stopOpacity={0.08} />
          <stop offset="1" stopColor="#5A4E5E" stopOpacity={0.22} />
        </radialGradient>
        <HairDefs />
        <KimonoDefs />
        <ObiDefs />
        <radialGradient id={def.id('nogi-glow')}>
          <stop offset="0" stopColor="#8FD0FF" stopOpacity={0.5} />
          <stop offset="1" stopColor="#8FD0FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nogi-smoke')}>
          <stop offset="0" stopColor="#F4F9FF" />
          <stop offset=".55" stopColor="#E6EFFB" />
          <stop offset=".8" stopColor="#C6D9F2" stopOpacity={0.72} />
          <stop offset="1" stopColor="#9DBBE2" stopOpacity={0} />
        </radialGradient>
        <clipPath id={def.id('nogi-lock-clip')}><rect className="kept" x="300" y={real ? 92 : 112} width="60" height="80" /></clipPath>
        <clipPath id={def.id('nogi-torso-clip')}><path d={BODY} /></clipPath>
        <clipPath id={def.id('nogi-open-clip')}><path d={OPEN} /></clipPath>
        <clipPath id={def.id('nogi-open-wide-clip')}><path d={OPEN_WIDE} /></clipPath>
        {/* A coxa só aparece pela fenda: acima dela a saia a cobre; embaixo o recorte desce até o geta. */}
        <clipPath id={def.id('nogi-slit-clip')}><path d={SLIT} /><rect x="300" y="296" width="80" height="14" /></clipPath>
        <clipPath id={def.id('nogi-slit-wide-clip')}><path d={SLIT_WIDE} /><rect x="300" y="296" width="136" height="14" /></clipPath>
        <clipPath id={def.id('nogi-knee-clip')}><path d={KNEE_CLIP} /></clipPath>
        <clipPath id={def.id('nogi-tuck-upper-clip')}><path d={TUCK_UPPER} /></clipPath>
        <clipPath id={def.id('nogi-clutch-upper-clip')}><path d={CLUTCH_UPPER} /></clipPath>
        <clipPath id={def.id('nogi-sleeve-back-clip')}><path className="nogitsune-far" d={SLEEVE_BACK} /></clipPath>
        <clipPath id={def.id('nogi-sleeve-clip')}><path className="nogitsune-sleeve" d={SLEEVE} /><path className="nogitsune-sleeve" d={SLEEVE_REACH} /></clipPath>
      </defs>

      <g className="nogitsune-body">
        {/* A sombra na estrada é a da raposa: o corpo dela achatado e espelhado no chão. */}
        <g className="kept" transform="translate(40 300) scale(1 -.16) translate(0 -300)" fill="#0C0A10" opacity={0.3}>
          <FoxShape s={0} />
        </g>

        <g className="kept" fill="#2A2018" opacity={0.22}>
          {PRINTS.map(([x, y]) => <path key={x} d={`M${x - 3} ${y - 1.6}h6v1.2h-6ZM${x - 3} ${y + 0.6}h6v1.2h-6Z`} />)}
        </g>
        <g className="kept" transform="translate(452 296) rotate(64) scale(.42)">
          <g className="nogitsune-peek">
            <TailArt i={2} s={0} />
          </g>
        </g>
        {entry === 'reveal' && <SproutingTails />}

        <g className="nogitsune-hair"><BackHair /></g>


        {!censored && <ellipse className="nogitsune-backlight" cx="362" cy="214" rx="56" ry="92" fill={def.url('nogi-glow')} />}
        <HiddenBody />
        {/* garment: camadas do kimono, que a página de criaturas esconde para mostrar o corpo (HiddenBody). */}
        <g className="garment">
          {/* Sem censura, a seda fica fina contra a luz de vez em quando e mostra a silhueta das pernas (nogitsune-sheer). */}
          <path className={censored ? undefined : 'nogitsune-sheer'} d={SKIRT} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
          <path d={SKIRT} fill={def.url('nogi-cloth')} />
          <SilkArt piece="skirt" shape={SKIRT} />
          {/* O tecido esticado no quadril pega luz na curva de cada lado, logo abaixo da faixa. */}
          <path d={HIP_LIGHT} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
          <Hem d="M298 298.4H474" />
          {!censored && (
            <>
              <path d={SLIT} fill="#7A2A20" />
              <path d={SLIT} fill="#000000" opacity={0.25} />
              <g clipPath={def.url('nogi-slit-clip')}><WomanLeg /></g>
            </>
          )}
        </g>
        <Geta />
        <g className="garment">
          <path className={censored ? undefined : 'nogitsune-sheer'} d={FLAP} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
          <path d={FLAP} fill={def.url('nogi-cloth')} />
          <SilkArt piece="flap" shape={FLAP} />
          {!censored && (
            <>
              <path d={SLIT_EDGE} fill="none" stroke={VERMILION} strokeWidth={3} />
              <path d={SLIT_BACK} fill="none" stroke={VERMILION} strokeWidth={2} opacity={0.8} />
              <g clipPath={def.url('nogi-knee-clip')}><WomanLeg /></g>
            </>
          )}
          <Hem d="M298 298.4H316.6" />
        </g>
        {censored && <g className="garment"><Tabi /></g>}
        {!censored && <g className="nogitsune-slit-wide garment">
          <path d={SLIT_WIDE} fill="#7A2A20" />
          <path d={SLIT_WIDE} fill="#000000" opacity={0.25} />
          <g clipPath={def.url('nogi-slit-wide-clip')}>
            <FarLeg />
          </g>
          <path d={BACK_LINING} fill="#9E3426" />
          <path d={SLIT_BACK_WIDE} fill="none" stroke={VERMILION} strokeWidth={2} />
          {/* A aba tremula no ar enquanto a fenda está aberta. */}
          <g className="nogitsune-skirt-flutter">
            <path d={FLAP_WIDE} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
            <path d={FLAP_WIDE} fill={def.url('nogi-cloth')} />
            <SilkArt piece="flap" shape={FLAP_WIDE} clip="nogi-silk-flap-wide" />
            <path d={FLAP_FOLDS} fill="none" stroke="#5A4E5E" strokeWidth={0.8} opacity={0.35} />
            <path d={FLAP_LINING} fill="#9E3426" />
            <path d={SLIT_EDGE_WIDE} fill="none" stroke={VERMILION} strokeWidth={3} />
            <path d="M278 294C286 296 300 299 312 300" fill="none" stroke={VERMILION} strokeWidth={3.2} />
          </g>
          <g clipPath={def.url('nogi-slit-wide-clip')}><WomanLeg /></g>
          <g clipPath={def.url('nogi-knee-clip')}><WomanLeg /></g>
        </g>}

        {WISPS.map(([x, y], i) => (
          <g key={x} className="kept" transform={`translate(${x} ${y}) scale(.3)`}>
            <g className="kitsune-flame" style={{ animationDelay: `${-i * 1.1}s` }}>
              <StillFlame />
            </g>
          </g>
        ))}

        <path d={NOGI_NECK} fill={def.url('nogi-neck-skin')} />
        <path d={NOGI_NECK_SIDES} fill="none" stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.5} />
        <Throat />
        <g className="garment">
          <Torso />
          {censored ? <ClosedFront /> : <Bust />}
          {censored ? <ModestNeckline /> : <Neckline />}
          {!censored && <g className="nogitsune-open-wide"><Neckline wide /></g>}
        </g>
        {!censored && (
          <g className="nogitsune-slip garment" style={slipOpen(real)}>
            {/* A pele e o seio só aparecem dentro da abertura; a borda vermelha é desenhada por cima, no contorno dela. */}
            <clipPath id={def.id('nogi-slip-open')}><path className="kept nogitsune-open" /></clipPath>
            <path className="kept nogitsune-open" fill={WOMAN_SKIN} />
            <g clipPath={def.url('nogi-slip-open')}>
              <path d={CLAVICLES} fill="none" stroke="#A86A5E" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
              <ellipse cx="385" cy="123.6" rx="4" ry="1.6" fill={GLOW} opacity={0.35} />
              <g className="bust"><BareBreast c={BUST[1][0]} side={BUST[1][1]} k={1} /></g>
            </g>
            <g className="nogitsune-slip-band" fill="none" strokeLinecap="round">
              <path className="kept nogitsune-open-edge" stroke="#5A3A3E" strokeWidth={4} opacity={0.15} />
              <path className="kept nogitsune-open-edge" stroke={VERMILION} strokeWidth={2.6} />
              <path className="kept nogitsune-open-edge" stroke="#FFFFFF" strokeWidth={0.7} />
            </g>
          </g>
        )}
        {/* O obi vem depois da gola caída, para a abertura e a pele passarem por baixo dele. */}
        <g className="garment">
          <ObiShadow />
          <Obi />
        </g>
        <g className="nogitsune-cling" fill="none" strokeLinecap="round">
          <path d={CLING} stroke={HAIR} strokeWidth={1.6} />
          <path d={CLING} stroke={HAIR_SHEEN} strokeWidth={0.5} opacity={0.6} />
        </g>
        <g className="nogitsune-clutch garment">
          {/* Sombra do antebraço no peito, para a manga branca se destacar do kimono. */}
          <path d={CLUTCH_SLEEVE} transform="translate(-3 4)" fill="#2E2638" opacity={0.28} />
          <path d={CLUTCH_SLEEVE} fill="#DCE0EA" stroke="#6E6478" strokeWidth={1} />
          <path d={CLUTCH_SLEEVE} fill={def.url('nogi-sleeve')} />
          <SilkArt piece="clutch" shape={CLUTCH_SLEEVE} soft />
          <path d="M380 152L410 180M386 166C384 180 386 192 392 200M398 176C396 186 398 194 402 198" fill="none" stroke="#5A4E5E" strokeWidth={0.8} opacity={0.45} />
          <Hem d={CLUTCH_HEM} w={2.4} />
          <g className="rigid" transform={CLUTCH_HAND}><g className="nogitsune-palm"><Hand skin={WOMAN_SKIN} /></g></g>
          <Hem d="M378 147L370 155" w={2} />
        </g>

        <g className="nogitsune-head">
          <g transform={`translate(${POSE_HEAD} 0) ${real ? HEAD_FIT_REAL : HEAD_FIT}`}>
            <g className="nogitsune-hair"><FarLock /></g>
            {entry === 'reveal' && <SproutingEars />}
            <Face shape={FACES[5]} palette={WOMAN_FACE} expression="sultry" id="nogi-face" />
            {/* Brilho úmido no lábio de baixo do rosto de sempre (as outras expressões cobrem por cima). */}
            <ellipse cx="351.8" cy="100.4" rx="0.8" ry="0.28" fill="#FFFFFF" opacity={0.75} />
            <g className="nogitsune-bite"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="bite" id="nogi-bite" /></g>
            <g className="face-smirk"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="smirk" id="nogi-smirk" /></g>
            <g className="face-wink"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="wink" id="nogi-wink" /></g>
            <g className="nogitsune-gust-gasp"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="gasp" id="nogi-gust-gasp" /></g>
            <g className="nogitsune-gust-shy"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="shy" id="nogi-gust-shy" /></g>
            <Visage />
            {/* A lanterna azula o lado de cá do rosto; a lua clareia o outro. */}
            <ellipse cx="341" cy="90" rx="7" ry="17" fill={def.url('nogi-glow')} opacity={0.7} />
            <path d="M369.4 74C370 82 367.6 91 362 98.6" fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.35} />
            {/* Golpe recebido: as bochechas coram e o rubor some devagar (key remonta a cada golpe). */}
            {hit !== undefined && (
              <g key={hit} className="nogitsune-flush">
                <ellipse cx="360.7" cy="91" rx="7.4" ry="3.4" fill={def.url('nogi-blush')} />
                <ellipse cx="344" cy="91" rx="4" ry="2.6" fill={def.url('nogi-blush')} />
              </g>
            )}
            {entry === 'reveal' && <g className="nogitsune-gasp"><Face shape={FACES[5]} palette={WOMAN_FACE} expression="gasp" slit id="nogi-gasp" /></g>}
            <path d="M341.4 81.6Q339.6 83 338.8 85.4M367.4 80.6Q369.6 81.6 370.6 83.6" fill="none" stroke={VERMILION} strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
            <path d={CAP} fill={HAIR} stroke="#BDB6CC" strokeWidth={0.5} />
            <CrownHair />
            <g className="nogitsune-hair"><NearLock /></g>
            <g transform="translate(339 60)"><Kanzashi /></g>
            <g transform="translate(382 60) rotate(24) scale(.8)">
              <g className="nogitsune-mask">
                <MaskCord />
                <FoxMask />
              </g>
            </g>
          </g>
        </g>

        <g className="nogitsune-tuck">
          <path d={TUCK_SLEEVE} fill="#DCE0EA" stroke="#6E6478" strokeWidth={1} />
          <path d={TUCK_SLEEVE} fill={def.url('nogi-sleeve')} />
          <SilkArt piece="tuck" shape={TUCK_SLEEVE} soft />
          <Hem d={TUCK_HEM} w={2.4} />
          <path d={TUCK_LOCK} fill="none" stroke={HAIR} strokeWidth={1.8} strokeLinecap="round" />
          <path d={TUCK_LOCK} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
          <g className="rigid" transform={TUCK_HAND}><g className="nogitsune-palm"><Hand skin={WOMAN_SKIN} /></g></g>
          <Hem d="M380 98C386 92 394 94 396 100" w={2} />
        </g>

        <g className="nogitsune-arm">
          <path d={FOREARM} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
          <Pole />
          <g className="rigid" transform="translate(202 109.6)">
            <g className="nogitsune-lantern-gust"><g className="nogitsune-lantern">
              <Lantern />
            </g></g>
            <Moths />
          </g>
          <g className="rigid"><g className="nogitsune-palm near"><g transform={HAND_FIT}>
            <path d={HAND} fill={WOMAN_SKIN} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
            <Fingers tone="#B08A80" />
          </g></g></g>
          <g className="nogitsune-sleeve-slide">
          <g className="nogitsune-sleeve">
            <path d={SLEEVE} fill={KIMONO} stroke={EDGE} strokeWidth={0.8} />
            <path d={SLEEVE} fill={def.url('nogi-sleeve')} />
            <LanternSleeve shape={SLEEVE} />
            <Hem d="M249.1 200C252.6 216 259.6 222 269 224C285.4 225 301.8 214 315.8 200" w={2.6} />
          </g>
          <Hem d="M254.9 137L250.3 157" w={2} />
          </g>
        </g>
        <FrontBreast />
        {/* A mecha de cá de novo, do queixo para baixo: a frente do quimono, desenhada por cima da manga, a cortava. */}
        <g clipPath={def.url('nogi-lock-clip')}>
          <g className="nogitsune-head"><g transform={`translate(${POSE_HEAD} 0) ${real ? HEAD_FIT_REAL : HEAD_FIT}`}><g className="nogitsune-hair"><FarLock /></g></g></g>
        </g>

        <g fill="none" stroke="#DCE6F4" strokeWidth={1} strokeLinecap="round">
          {STREAKS.map(([x, y, w], i) => (
            <path key={i} className="nogitsune-streak" d={`M${x} ${y}c${w * 0.3} -3 ${w * 0.7} 3 ${w} 0`} style={{ '--i': i } as CSSProperties} />
          ))}
        </g>
        {LEAVES.map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className="nogitsune-leaf" style={{ '--i': i } as CSSProperties}>
              <path d={i % 2 ? OAK : MAPLE} fill={LEAF_TINTS[i]} stroke="#5E1E10" strokeWidth={0.3} />
              <path d={i % 2 ? OAK_VEINS : MAPLE_VEINS} fill="none" stroke="#FFD9A0" strokeWidth={0.35} opacity={0.7} />
            </g>
          </g>
        ))}
      </g>

      {entry === 'reveal' && <Unmasking />}
      {entry !== 'still' && <Smoke />}
    </g>
  )
}

// Os ataques se revezam pelo número do golpe: sopro, saraivada das caudas e patada.
const MOVES = ['volley', 'breath', 'claw']
const REVEAL_MS = 2600
const HIDE_MS = 1400

/**
 * Kitsune da batalha, alternativa ao dragão com o mesmo contrato. Raposa branca naturalista, montada com as partes de
 * kitsune/: o pelo são lâminas geradas uma vez (ruído fixo), claras ou escuras conforme o músculo de baixo. A cada faixa de
 * vida ela perde caudas (9, 7, 5, 3, 1) e kitsunebi; entre as faixas, cada ponto perdido abre um ferimento e uma trinca na
 * joia (Jewel), de onde a alma sai na derrota. As animações ficam no Kitsune.css, menos a forma das chamas e do cabelo (SMIL).
 * É a nogitsune da estrada de Inari (InariRoad): acima de LURE da vida ela é a isca, a moça da lanterna (Nogitsune); ao sair
 * dela a moça se assusta, brotam orelhas e caudas, a máscara cai na estrada e a raposa surge da fumaça.
 */
export function Kitsune({ hp, max, event, real = false, censored = false }: { hp: number; max: number; event: DragonEvent | null; real?: boolean; censored?: boolean }) {
  const scope = useScope()
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  const reveal = useTurnOn(!lure, REVEAL_MS)
  const hide = useTurnOn(lure, HIDE_MS)
  const fur = FUR[s]
  const d = damageOf(hp, max)
  // Fora do grupo que remonta a cada golpe, que esqueceria quantas caudas havia.
  const tailsBefore = useBefore(TAILS[s], event)
  const act = event ? `${event.kind} ${MOVES[event.id % MOVES.length]}` : undefined
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties

  return (
    <Censored.Provider value={censored}>
    <DefsScope.Provider value={scope}>
      <svg className={`kitsune ${lure ? 'lure' : ''} ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={lure ? `Moça com uma lanterna na estrada de Inari, com ${hp} de ${max} pontos de vida` : `Kitsune com ${hp} de ${max} pontos de vida`}>
        <defs>
          <BodyDefs />
          <HeadDefs />
          <LegDefs />
          <TailDefs />
          <FlameDefs />
          <JewelDefs />
          <CharmDefs />
        </defs>

        <InariRoad s={s} event={event} />
        {(lure || reveal) && <Nogitsune key={real ? 'real' : 'sd'} real={real} hit={event?.id} entry={reveal ? 'reveal' : hide ? 'return' : 'still'} />}

        {(!lure || hide) && <g className={reveal ? 'kitsune-arrive' : hide ? 'kitsune-leave' : undefined}>
          <GroundShadow s={s} />
          <Dropped s={s} />
          <Traces d={d} fur={fur} />
          <BloodOnRoad d={d} />
          <g className="kitsune-fallen-mask" transform="translate(262 303) rotate(-14) scale(.9 .5)"><FoxMask broken={s === 4 ? 3 : Math.min(2, s)} /></g>
          {s === 4 && <Jewel s={s} d={d} />}

          <g key={event?.id} ref={steadyLoops} className={act}>
            <g className="kitsune-pose">
              <Leg kind="front" s={s} far />
              <Leg kind="hind" s={s} far />
              {s === 4 && <LyingLeg kind="front" s={s} far />}
              {s === 4 && <LyingLeg kind="hind" s={s} far />}

              <Tails s={s} before={tailsBefore} />

              <Leg kind="front" s={s}><Wounds part="foreleg" d={d} fur={fur} /></Leg>
              <Leg kind="hind" s={s}><Wounds part="thigh" d={d} fur={fur} /></Leg>
              {s === 4 && <SaggedBelly s={s} />}

              <g className="kitsune-bob">
                <Body s={s} />

                <TailStubs s={s} />
                <Windswept part="back" s={s} />
                <Windswept part="sides" s={s} />
                <BodyWounds d={d} fur={fur} />

                <g className="kitsune-guard"><g className="kitsune-head" style={{ transform: `${s === 4 ? 'translate(2px, 12px) ' : ''}rotate(${HEAD_TILT[s]}deg)` }}>
                  <Neck s={s} />
                  <Windswept part="neck" s={s} />
                  <Wounds part="neck" d={d} fur={fur} />

                  <g transform={HEAD_OFFSET}>
                    <Head s={s}><FaceWounds d={d} fur={fur} /></Head>
                  </g>
                </g></g>
                {s === 4 && (
                  <>
                    <LyingLeg kind="hind" s={s}><Wounds part="laidThigh" d={d} fur={fur} /></LyingLeg>
                    <LyingLeg kind="front" s={s}><Wounds part="laidForeleg" d={d} fur={fur} /></LyingLeg>
                  </>
                )}
              </g>
            </g>

            <Breath />
            <Cinders />
            <Volley s={s} />
            <Swipe />
            <Slash d={d} />
            <HitBurst d={d} fur={fur} />
          </g>

          {s < 4 && <Jewel s={s} d={d} hit={event?.id} act={act} />}
          <Mend d={d} />
          <Flames s={s} />
          {s === 4 && <Soul />}
        </g>}
        <Front s={s} />
      </svg>
    </DefsScope.Provider>
    </Censored.Provider>
  )
}
