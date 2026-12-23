import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { add, angleOf, capsule, DefsScope, dist, ik, noise, num, polar, pt, scoped, useDef, useScope, wrap, steadyLoops, type Pt } from '../battle/art'
import { stageOf, type DragonEvent } from './Dragon'
import { JorenFalls } from '../scenes/JorenFalls'
import { Throat } from './Kitsune'
import { GLOW, NOTCH } from './NureOnna'
import { Face, FACES, type Expression, type FacePalette } from './parts/Face'
import { CAP, Hand, LEFT_CUFF, LEFT_CUFF_MOUTH, LEFT_HAND, LURE, NECK } from './TamamoNoMae'
import { COLLAR, Fingers, flow, framesOf, Hair, HAND, HAND_FIT, lock, OBI, SLEEVE, SLEEVE_BACK, SLEEVE_FOLDS, SLEEVE_TORN, TORSO, UNDER_COLLAR, wave } from './YukiOnna'

// Kimono, pele e listras do abdome perdem o brilho a cada faixa; o ouro dos bordados e da teia se apaga junto.
const KIMONO = ['#24173F', '#231A3A', '#241F35', '#27242F', '#29282C']
const SKIN = ['#FCEFE7', '#F8EBE4', '#EFE3DE', '#E3D9D6', '#D6CFCF']
const YELLOW = ['#F2C531', '#E6BD38', '#D0AE48', '#B39B58', '#968A64']
const GOLD = [1, 0.85, 0.65, 0.45, 0.3]
const RED = '#B0122C'
const EDGE = '#4A3D63'
const CHITIN = '#141824'
// Movimento parado (patas, tronco e abdome): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.75, 0.5, 0.25, 0]
const CYCLE = [2.6, 3, 3.6, 4.4, 4.4]
const AURA = [0.6, 0.45, 0.3, 0.15, 0]
const HEAD_TILT = [0, 0, -3, -10, -8]
// Expressão por faixa fora da isca: desdém, raiva, raiva, exaustão e olhos fechados.
const MOOD: Expression[] = ['smirk', 'fierce', 'fierce', 'weary', 'closed']
const JORO_FACE = { ...FACES[0], mole: true }
const JORO_PALETTE: FacePalette = { skin: '#F7E9E1', lid: '#C42C4A', iris: ['#F2C14E', '#A8641A'], lips: '#C0203C', blush: '#F07F92', brow: '#2A1A1E' }
const LILIES = [3, 3, 2, 1, 0]

const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// Oito patas saindo do cefalotórax sob a saia: as quatro primeiras do lado de cá, as outras do lado de lá (mais
// escuras e com os pés mais altos, pela distância). Comprimentos fixos, medidos na pose parada.
const ROOTS: Pt[] = [[340, 246], [354, 248], [374, 248], [390, 246], [346, 236], [358, 238], [374, 238], [388, 236]]
const FEET: Pt[] = [[170, 300], [244, 302], [474, 302], [600, 300], [204, 292], [282, 294], [440, 294], [560, 292]]
const BEND = FEET.map((f, k) => (f[0] < ROOTS[k][0] ? 1 : -1))
const FEMUR = FEET.map((f, k) => dist(ROOTS[k], f) * 0.85)
const TIBIA = FEET.map((f, k) => dist(ROOTS[k], f) * 0.8)
const BROKEN = [[], [], [5], [5, 2], []]

// Pata em dois ossos (fêmur e tíbia), com os anéis amarelos da aranha-jorō perto de cada junta.
const limb = (k: number, knee: Pt, end: Pt, w: number, stump: boolean) => ({
  body: capsule(ROOTS[k], knee, 4.6 * w, 3.2 * w) + capsule(knee, end, 3.2 * w, (stump ? 2.6 : 1.1) * w),
  bands: capsule(mix(ROOTS[k], knee, 0.6), mix(ROOTS[k], knee, 0.72), 4 * w, 3.7 * w) + capsule(mix(knee, end, 0.28), mix(knee, end, 0.36), 2.9 * w, 2.7 * w),
})

/**
 * Patas no quadro i: cada uma levanta o pé na sua vez, como quem tamborila na teia. Quebradas, a tíbia pende curta e
 * para de andar; derrotada, todas se partem e os tocos se encolhem sobre o corpo como os de uma aranha morta.
 */
function legs(i: number, amp: number, s: number) {
  const sides = { near: { body: '', bands: '' }, far: { body: '', bands: '' } }
  ROOTS.forEach((root, k) => {
    const out = BEND[k]
    let part
    if (s === 4) {
      const knee = add(root, polar(FEMUR[k] * 0.45, out > 0 ? -125 : -55))
      part = limb(k, knee, add(knee, polar(TIBIA[k] * 0.2, out > 0 ? 35 : 145)), 1, true)
    } else if (BROKEN[s].includes(k)) {
      const knee = ik(root, FEET[k], FEMUR[k], TIBIA[k], out)
      part = limb(k, knee, add(knee, polar(TIBIA[k] * 0.38, 90 - out * 30)), 1, true)
    } else {
      const phase = k * 0.29
      const foot: Pt = [FEET[k][0] - out * amp * 3 * wave(i, 1, phase + 0.25), FEET[k][1] - amp * 10 * Math.max(0, wave(i, 1, phase)) ** 2]
      part = limb(k, ik(root, foot, FEMUR[k], TIBIA[k], out), foot, k < 4 ? 1 : 0.85, false)
    }
    const side = k < 4 ? sides.near : sides.far
    side.body += part.body
    side.bands += part.bands
  })
  return sides
}

// Ponta lascada das patas quebradas, com a carne clara à mostra.
const stump = (k: number) => {
  const end = add(ik(ROOTS[k], FEET[k], FEMUR[k], TIBIA[k], BEND[k]), polar(TIBIA[k] * 0.38, 90 - BEND[k] * 30))
  return `M${pt(add(end, [-3, 0]))}L${pt(add(end, [-1.6, 4.4]))}L${pt(add(end, [0, 1.6]))}L${pt(add(end, [2, 5]))}L${pt(add(end, [3, 0]))}Z`
}

// O resto da tíbia de cada pata quebrada tomba em volta do próprio pé, que fica onde pisava, e se deita no chão
// apontando para o corpo; derrotada, todas as patas se partem.
const LOST = [[], [], [5], [5, 2], [0, 1, 2, 3, 4, 5, 6, 7]]
const severed = (k: number) => {
  const foot = add(FEET[k], [0, -2])
  const toward = BEND[k]
  const length = TIBIA[k] * 0.62
  const mid = add(foot, [toward * length * 0.4, -3])
  const start = add(foot, [toward * length, 0])
  const w = k < 4 ? 1 : 0.85
  const knee = ik(ROOTS[k], FEET[k], FEMUR[k], TIBIA[k], BEND[k])
  return {
    body: capsule(start, mid, 2.7 * w, 2 * w) + capsule(mid, foot, 2 * w, 1.1 * w),
    bands: capsule(mix(start, mid, 0.62), mix(start, mid, 0.74), 2.5 * w, 2.3 * w) + capsule(mix(mid, foot, 0.2), mix(mid, foot, 0.3), 1.9 * w, 1.8 * w),
    start,
    foot,
    // Quanto a peça estava erguida (do pé até o ponto da quebra) em relação a deitada: é de onde ela tomba.
    tilt: wrap(angleOf(FEET[k], mix(knee, FEET[k], 0.38)) - (toward > 0 ? 0 : 180)),
  }
}

function Severed({ k, n, band }: { k: number; n: number; band: string }) {
  const piece = severed(k)
  const style = { transformOrigin: `${num(piece.foot[0])}px ${num(piece.foot[1])}px`, animationDelay: `${n * 0.09}s`, '--tilt': `${num(piece.tilt)}deg` } as CSSProperties
  return (
    <g className="joro-severed" style={style}>
      <path d={piece.body} fill={CHITIN} stroke="#6C7894" strokeWidth={0.7} />
      <path d={piece.bands} fill={band} />
      <circle cx={num(piece.start[0])} cy={num(piece.start[1])} r={2.2} fill="#D8CC90" stroke={CHITIN} strokeWidth={0.5} />
    </g>
  )
}

// A partir da faixa LOOSE o obi se desata e cai e o kimono se abre da gola à barra, como quem afrouxou sem querer:
// mais aberto no peito (o vale e a face de dentro de cada seio, as golas cobrindo o resto) e fechando para baixo, só
// uma fresta na barriga e, na saia, a emenda, onde a pele escurece em pintas e termina numa borda serrilhada de placas
// de quitina que crescem sobre ela, em fileiras, até o cefalotórax.
const LOOSE = 3
const BELLY = 'M346 116C345.5 132 346.8 146 346.8 158C346.8 172 346.8 184 348.2 194H383.3C380.6 184 376.5 172 375.2 158C375.2 146 369.8 132 361.5 116Z'
const BELLY_EDGES = 'M346 116C345.5 132 346.8 146 346.8 158C346.8 172 346.8 184 348.2 194M361.5 116C369.8 132 375.2 146 375.2 158C376.5 172 380.6 184 383.3 194'
const JOIN = 'M348.2 192C345.5 210 344.1 228 345.5 250H394.1C395.4 228 390 210 383.3 192Z'
const JOIN_EDGES = 'M348.2 192C345.5 210 344.1 228 345.5 250M383.3 192C390 210 395.4 228 394.1 250'
const SEAM = 'M332 214L338 207L343 212L349 205L355 211L361 204L367 210L373 204L379 210L385 205L391 211L397 206L404 213V256H332Z'
const PLATES = 'M334 220Q344 213 354 220Q364 213 374 220Q384 213 394 220Q399 217 404 220M332 231Q342 225 352 231Q362 225 372 231Q382 225 392 231Q398 228 404 231M334 242Q344 236 354 242Q364 236 374 242Q384 236 394 242'
const PORES: Pt[] = [[348, 200], [356, 198], [364, 197], [372, 198], [380, 200], [352, 203], [368, 202], [377, 204]]
// Derrotada, o tronco de mulher se solta da aranha: as duas bordas rasgadas na cintura sangram, o sangue escorre
// pela saia e se empoça no chão entre as duas metades.
const BLOOD = '#7A0A14'
const TORN = 'M329 189L334 197L339 192L345 199L351 193L357 200L363 194L369 200L375 193L381 199L387 192L392 197L395 190Z'
const WOUND = 'M336 192C346 186 384 186 394 192C392 198 382 201 365 201C348 201 338 198 336 192Z'
const DRIPS = 'M346 198C345 206 346 214 345 222M358 200C358 212 359 222 358 236M374 200C375 208 374 216 375 226M386 197C387 204 386 210 387 216'
const SPLATTER: Pt[] = [[286, 298], [300, 302], [392, 300], [408, 297], [322, 304], [376, 304]]
// Fora da isca a mão esquerda sai pela boca da manga de lá e pousa na frente da saia (a mão da Tamamo,
// virada com os dedos para baixo e para a frente e o punho escondido na manga).
const FAR_HAND = 'translate(413 233) rotate(-70) translate(-301 -150)'
// Ferimentos do abdome, um conjunto a mais por faixa: garradas (1), garradas na traseira (2) e rachaduras da casca (3).
// Eles sangram hemolinfa, que tem hemocianina (cobre) e fica azul-clara em contato com o ar, não vermelha: o fundo de
// cada marca fica azul, ela escorre da ponta de baixo pela casca, pinga da borda do abdome e empoça no chão. Tudo no
// sistema do abdome (centro e giro de -14°); ends são as pontas de baixo das marcas.
const HEMOLYMPH = '#4FA3CF'
const WOUNDS = [
  { d: 'M-6 -30L18 2M4 -34L28 -2M14 -38L36 -8', width: 1.4, ends: [[18, 2], [28, -2], [36, -8]] as Pt[] },
  { d: 'M44 -22L62 8M54 -26L70 2', width: 1.6, ends: [[62, 8], [70, 2]] as Pt[] },
  { d: 'M-40 10L-26 18L-30 30L-16 38M-26 18L-14 12M30 -40L40 -26L34 -14', width: 1.8, ends: [[-16, 38], [34, -14]] as Pt[] },
]
const ABDOMEN: Pt = [492, 206]
const TILT = (14 * Math.PI) / 180
const onAbdomen = ([x, y]: Pt): Pt => [ABDOMEN[0] + x * Math.cos(TILT) + y * Math.sin(TILT), ABDOMEN[1] - x * Math.sin(TILT) + y * Math.cos(TILT)]
// Ponto da borda de baixo do abdome sob cada ferida, de onde a gota cai.
const DRIP_FROM = WOUNDS.map(({ ends }) => onAbdomen([ends[0][0] + 6, 56 * Math.sqrt(1 - ((ends[0][0] + 6) / 84) ** 2)]))

const FALLEN_OBI = 'M232 297C262 292 300 300 336 294C344 293 350 295 352 298L350 303C316 306 280 300 232 304Z'
const FALLEN_BOW = 'M338 296C330 286 334 280 344 284C350 287 350 292 346 297C356 292 364 294 362 300C358 305 348 302 342 300Z'

// Teia dourada atrás dela: raios saindo do centro e anéis caídos para dentro. A cada faixa mais raios se rompem perto
// do centro e os pedaços ficam pendurados.
const HUB: Pt = [410, 110]
const SPOKES = 16
const RINGS = Array.from({ length: 12 }, (_, k) => 22 + k * 15)
const TEAR = [[], [5], [4, 5, 6, 13], [3, 4, 5, 6, 7, 12, 13, 14], [0, 1, 2, 3, 4, 5, 6, 7, 11, 12, 13, 14, 15]]
const CUT = [0, 120, 96, 66, 40]
const DEW = [14, 10, 6, 3, 0]
const spokeAt = (j: number, r: number) => add(HUB, polar(r * (1 + 0.05 * (noise((j % SPOKES) * 7 + r) - 0.5)), (j % SPOKES) * (360 / SPOKES) + 6 * (noise((j % SPOKES) + 300) - 0.5)))

function web(s: number) {
  const reach = (j: number) => (TEAR[s].includes(j % SPOKES) ? CUT[s] : 210)
  const spokes = Array.from({ length: SPOKES }, (_, j) => `M${pt(HUB)}L${pt(spokeAt(j, reach(j)))}`).join('')
  const rings = RINGS.map((r) => Array.from({ length: SPOKES }, (_, j) => {
    if (r > Math.min(reach(j), reach(j + 1))) return ''
    const a = spokeAt(j, r)
    const b = spokeAt(j + 1, r)
    return `M${pt(a)}Q${pt(mix(HUB, mix(a, b, 0.5), 0.95))} ${pt(b)}`
  }).join('')).join('')
  const loose = TEAR[s].map((j) => {
    const len = 18 + noise(j + 40) * 26
    return `M${pt(spokeAt(j, CUT[s]))}q${num(4 + noise(j) * 6)} ${num(len * 0.5)} ${num(-2 + noise(j + 9) * 6)} ${num(len)}`
  }).join('')
  const dew = Array.from({ length: DEW[s] }, (_, n) => [Math.floor(noise(n + 500) * SPOKES), RINGS[Math.floor(noise(n + 600) * RINGS.length)]])
    .filter(([j, r]) => r <= reach(j))
    .map(([j, r]) => spokeAt(j, r))
  return { silk: spokes + rings, loose, dew }
}

// Teia em miniatura, o motivo bordado a ouro no kimono.
const glyph = (r: number) => Array.from({ length: 8 }, (_, k) => `M0 0L${pt(polar(r, k * 45))}`).join('') +
  [0.45, 0.8].map((f) => `M${Array.from({ length: 9 }, (_, k) => pt(polar(r * f, k * 45))).join('L')}`).join('')
const GLYPH = glyph(7)
const GLYPH_SPOTS: Pt[] = [[376, 146], [292, 190], [306, 160], [404, 200], [338, 222], [394, 216]]

// Higanbana (lírio-aranha vermelho) no chão: pétalas recurvadas e estames longos.
const lily = (c: Pt) => Array.from({ length: 6 }, (_, k) => {
  const a = k * 60 - 90
  return `M${pt(c)}L${pt(add(c, polar(8, a)))}Q${pt(add(c, polar(12, a + 25)))} ${pt(add(c, polar(9, a + 50)))}`
}).join('')
const STAMENS = (c: Pt) => Array.from({ length: 6 }, (_, k) => `M${pt(c)}Q${pt(add(c, polar(9, k * 60 - 100)))} ${pt(add(c, polar(16, k * 60 - 80)))}`).join('')
const LILY_SPOTS: Pt[] = [[112, 262], [636, 266], [80, 274]]

const SKIRT = 'M328 190C322 206 310 222 294 236C306 244 324 248 344 248C368 249 392 246 412 238C424 233 432 226 436 220C424 210 410 200 397 188Z'
const HEM = 'M294 236C306 244 324 248 344 248C368 249 392 246 412 238C424 233 432 226 436 220'
const SKIRT_FOLDS = 'M340 194C334 212 322 228 310 240M362 196C360 216 358 232 356 247M384 194C392 212 404 226 418 236'
// Coque em dois laços no alto da cabeça e o nó da nuca.
const BUN = 'M344 60C338 50 343 40 354 38.6C361 38 366 41 368 45C374 37 387 36 394 43C401 50 399 61 389 65C381 68 373 66 368 62C361 66 350 66 344 60Z'
const NAPE = 'M368 88C377 85 385 91 384 100C383 107 377 110 371 107Z'
// A cabeça da Tamamo-no-Mae é desenhada menor que o tronco da Yuki-onna: crescida 14% a partir do queixo e baixada até a
// gola, sem pescoço comprido.
const HEAD = 'translate(350 109) scale(1.14) translate(-350 -104)'
const BOW = 'M398 172C410 158 428 152 436 160C440 168 432 176 420 178C432 182 440 192 434 200C426 206 410 196 398 186Z'
const SHARDS: Pt[] = [[-26, -18], [-34, 6], [-12, 26], [18, -28], [28, 14], [6, -34]]
// Isca: com a vida quase cheia (acima de 87,5%, como a Tamamo-no-Mae) ela se mostra humana, sem patas, abdome nem
// teia, com o kimono descendo até o chão; só a sombra no chão tem patas. A mão direita segue estendida e a esquerda
// abre o lado esquerdo da gola, cuja borda puxada corta o seio pela metade.
// O kimono da isca marca o quadril largo sob o obi antes de cair até o chão.
const LURE_SKIRT = 'M328 190C321 200 316 212 316 226C315.6 250 310 276 298 300H474C462 292 448 280 438 264C426 246 416 234 412 222C407 206 401 196 397 188Z'
const HIP_LIGHT = 'M325.6 196C320.6 204 318.2 214 318 224M400 194C405 202 409 211 410.6 220'
const LURE_FOLDS = 'M342 194C336 226 326 262 316 298M362 196C362 230 360 264 358 298M394 192C410 220 430 250 456 290'
const OKUMI = 'M372 192C374 228 380 264 388 300'
const LURE_GLYPHS: Pt[] = [[334, 252], [410, 268], [352, 222]]
// Pele por baixo da aba puxada, que a cobre até a borda e a revela ao girar.
const OPEN = 'M344 118C352 132 358 144 364 152L363 166C376 168 390 164 398 158L396 138C394 132 388 126 381 124C376 121 371 119 366 118Z'
// Os dois seios, simétricos ao esterno, para posição e proporção: o do lado de cá fica sob o kimono (só o volume no
// tecido aparece) e o outro, onde a gola se abre.
const BUST: Pt[] = [[343, 152], [380, 152]]
const BUST_R = 17.9
const LAPEL = 'M344 118C352 132 358 144 364 152'
const PULLED = 'M364 152C372 154 384 152 392 147C395 140 391 130 381 124'
const LINING = 'M364 152C372 154 384 152 392 147C395 140 391 130 381 124L385 122C396 130 399 142 395 150C386 158 372 160 362 157Z'
// Passa da borda de baixo e do lado de cá para o giro não abrir fresta junto ao obi.
const FLAP = 'M364 152C372 154 384 152 392 147C395 140 391 130 381 124L386 121L402 130L404 178L346 178L354 160Z'
// Aréola e mamilo, os mesmos na isca e na aranha, como os da Nure-onna: a aréola em degradê, pregas finas que irradiam
// do mamilo, as glândulas de Montgomery em volta (graus), a sombra do mamilo e o brilho no canto de cima.
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]
const PLEATS = Array.from({ length: 12 }, (_, i) => i * 30 + 9)
function Teat({ at: [x, y] }: { at: Pt }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx={x} cy={y} rx="6" ry="6" fill={def.url('areola-realista')} />
      {PLEATS.map((a) => (
        <path key={a} d={`M${pt(add([x, y], polar(2.8, a)))}L${pt(add([x, y], polar(3.4 + 1.6 * noise(a + x), a)))}`} stroke="#B86A68" strokeWidth={0.25} opacity={0.2} />
      ))}
      {GLANDS.map((a) => {
        const [gx, gy] = add([x, y], polar(4.9 + 0.8 * noise(a + x), a))
        return <circle key={a} cx={gx} cy={gy} r="0.32" fill="#C47C78" opacity={0.55} />
      })}
      <circle cx={x + 0.4} cy={y + 0.5} r="2.7" fill="#873c3f" opacity={0.3} />
      <circle cx={x} cy={y} r="2.5" fill={def.url('mamilo-realista')} />
      <path d={`M${num(x - 1.7)} ${num(y + 0.8)}Q${x} ${num(y + 1.9)} ${num(x + 1.7)} ${num(y + 0.8)}`} fill="none" stroke="#944345" strokeWidth={0.35} opacity={0.4} />
      <circle cx={x - 0.8} cy={y - 0.8} r="0.8" fill="#fad7d4" opacity={0.65} />
    </g>
  )
}
// Colo à mostra na isca (o tronco e o pescoço são os da Kitsune e da Nure-onna): a fúrcula, o rubor do colo e uma pinta
// junto ao seio; na aranha, as costelas e a luz no ventre. Sem luz e sombra na clavícula: coberta em parte pelo cabelo,
// elas viravam riscos soltos.
const MOLE: Pt = [372.4, 137.4]
const BELLY_RIBS = 'M348 170C350.4 171.4 353 172 355.4 171.8M374.6 170C372.4 171.6 370 172.2 367.6 172'
const SPIDER_SHADOW = 'M366 300Q336 288 296 301M362 300Q322 294 276 302M370 300Q350 292 322 298M394 300Q424 288 464 301M398 300Q438 294 484 302M390 300Q410 292 438 298'

const sideLock = (i: number, amp: number, root: Pt, end: Pt, seed: number) => lock([
  root,
  [root[0] + 3, root[1] + 24],
  [end[0] - 2 + 2 * amp * wave(i, 1, seed * 0.1), end[1] - 24],
  [end[0] + 4 * amp * wave(i, 1, seed * 0.1 + 0.3), end[1]],
], 3.5, 5.5, 4, seed)

/**
 * Jorōgumo da batalha, alternativa ao dragão com o mesmo contrato: mulher de beleza sedutora (coque com kanzashi de
 * ouro, olhos de âmbar delineados de vermelho, kimono negro-violeta bordado com teias de ouro e obi dourado com laço)
 * cujo quadril vira o corpo de uma aranha-jorō, de abdome amarelo listrado e oito patas longas, diante de uma teia
 * dourada com orvalho e entre lírios-aranha, na cachoeira de Jōren (`JorenFalls`). Acima de 87,5% da vida ela é a isca: humana, de kimono até o chão, sem
 * aranha nem teia (só a sombra tem patas), chamando com a mão direita e abrindo a gola com a esquerda, no ciclo da
 * Tamamo-no-Mae: cinco puxões com o seio balançando, a aba escorrega, ela se assusta, segura, cora e fecha os olhos
 * virando o rosto, e se recompõe com uma piscadela. Ao sair da isca ela se revela: a saia cai em fumaça,
 * as patas se desdobram, o abdome incha e a teia se tece. A cada faixa de vida a teia rasga mais, o ouro e as cores se apagam e
 * os enfeites caem: arranhões no abdome e perde a flor do cabelo (≤75%), pata quebrada e manga rasgada (≤50%), outra
 * pata quebrada, mecha solta, olhos se fechando e os olhos de aranha aparecendo na testa (≤25%) e, derrotada, o
 * corpo desaba com as patas encolhidas e ela tomba para a frente (0). Patas e cabelo são SMIL; o resto fica no
 * index.css. Censurada (censored), a isca fica de kimono fechado, sem gola puxada (só cora e pisca), e o kimono não se
 * solta no peito com o dano; derrotada, ela tomba inteira, sem se partir ao meio nem sangrar.
 */
/**
 * Verdadeiro só por ms depois de on virar verdadeiro: marca uma passagem que anima uma vez. A troca é guardada no próprio
 * render, senão o estado novo aparece um quadro antes da animação; os golpes remontam a pose, então a passagem não pode
 * morar nela.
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

export function Jorogumo({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  // lure é o disfarce humano; bare, a gola puxada da isca; loose, o kimono aberto no peito a partir de LOOSE.
  const bare = lure && !censored
  const loose = s >= LOOSE && !censored
  // Derrotada sem censura, o tronco se solta da aranha e as duas metades sangram; censurada, ela tomba inteira.
  const torn = s === 4 && !censored
  // Ao sair da isca ela se revela uma vez (index.css): a saia de mulher cai em fumaça, as patas se desdobram do quadril,
  // o abdome incha, a teia se tece e o corpo de aranha a ergue. Na faixa LOOSE o kimono se abre uma vez e fica aberto
  // (censurada, fica fechado).
  const reveal = useTurnOn(!lure, 3000)
  const opening = useTurnOn(loose, 1700)
  const amp = AMPLITUDE[s]
  const kimono = KIMONO[s]
  const skin = SKIN[s]
  const face = { ...JORO_PALETTE, skin }
  const yellow = YELLOW[s]
  const dur = `${CYCLE[s] * 2}s`
  const art = useMemo(() => ({
    legs: framesOf(amp, (i) => legs(i, amp, s)),
    web: web(s),
    near: framesOf(amp, (i) => sideLock(i, amp, [374, 80], [370, 128], 3)),
    far: framesOf(amp, (i) => sideLock(i, amp, [340, 74], [335, 116], 5)),
  }), [amp, s])
  const motion = { '--amp': amp, '--cycle': `${CYCLE[s]}s` } as CSSProperties
  const legDur = `${CYCLE[s]}s`
  const legPaths = (side: 'near' | 'far', part: 'body' | 'bands') => art.legs.map((f) => f[side][part])

  return (
    <DefsScope.Provider value={scope}>
      <svg className={`joro s${s} ${s === 4 ? 'dead' : ''} ${torn ? 'torn' : ''} ${reveal ? 'reveal' : ''} ${opening ? 'opening' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Jorōgumo com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('joro-smoke')}>
            <stop offset="0" stopColor="#E9DDF6" stopOpacity={0.95} />
            <stop offset=".55" stopColor="#7A4FA3" stopOpacity={0.6} />
            <stop offset="1" stopColor="#3A2452" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('joro-flash')}>
            <stop offset="0" stopColor="#FFF4D0" stopOpacity={1} />
            <stop offset=".4" stopColor="#F3C85A" stopOpacity={0.7} />
            <stop offset="1" stopColor="#8E4FC2" stopOpacity={0} />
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
          <radialGradient id={def.id('joro-blush')}>
            <stop offset="0" stopColor="#F08A8E" stopOpacity={0.28} />
            <stop offset="1" stopColor="#F08A8E" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('joro-aura')}>
            <stop offset="0" stopColor="#F3C85A" stopOpacity={0.4} />
            <stop offset=".5" stopColor="#8E4FC2" stopOpacity={0.14} />
            <stop offset="1" stopColor="#8E4FC2" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('joro-join')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4A3550" stopOpacity={0} />
            <stop offset=".22" stopColor="#4A3550" stopOpacity={0.5} />
          </linearGradient>
          <clipPath id={def.id('joro-join-clip')}><path d={JOIN} /></clipPath>
          <clipPath id={def.id('joro-belly-clip')}><path d={BELLY} /></clipPath>
          {/* Continua a sombra da base do pescoço na pele da abertura, para não marcar uma emenda. */}
          <linearGradient id={def.id('joro-neck-fade')} gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="134">
            <stop offset="0" stopColor="#8A5E62" stopOpacity={0.2} />
            <stop offset="1" stopColor="#8A5E62" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('joro-belly')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8A5E62" stopOpacity={0.22} />
            <stop offset=".45" stopColor="#8A5E62" stopOpacity={0} />
            <stop offset="1" stopColor="#8A5E62" stopOpacity={0.18} />
          </linearGradient>
          <linearGradient id={def.id('joro-cloth')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#B795E8" stopOpacity={0.35} />
            <stop offset=".45" stopColor="#B795E8" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
          </linearGradient>
          <linearGradient id={def.id('joro-sleeve')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#B795E8" stopOpacity={0.3} />
            <stop offset=".5" stopColor="#B795E8" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
          </linearGradient>
          <linearGradient id={def.id('joro-obi')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F7DE8A" />
            <stop offset=".5" stopColor="#D9A93A" />
            <stop offset="1" stopColor="#9C6F1E" />
          </linearGradient>
          <radialGradient id={def.id('joro-highlight')}>
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.75} />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('joro-bust')} cy="0.2" r="0.85">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
            <stop offset="0.3" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="0.65" stopColor="#A86A5E" stopOpacity={0} />
            <stop offset="1" stopColor="#A86A5E" stopOpacity={0.32} />
          </radialGradient>
          <radialGradient id={def.id('joro-gloss')} cx=".35" cy=".3" r=".75">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
            <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.45} />
          </radialGradient>
          <linearGradient id={def.id('joro-silk')} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#FFF4D0" stopOpacity={0.95} />
            <stop offset="1" stopColor="#F3D27A" stopOpacity={0.3} />
          </linearGradient>
          <filter id={def.id('joro-soft-shadow')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <clipPath id={def.id('joro-sleeve-clip')}><path d={s < 2 ? SLEEVE : SLEEVE_TORN} /></clipPath>
          <clipPath id={def.id('joro-abdomen-clip')}><ellipse rx="84" ry="56" /></clipPath>
          <clipPath id={def.id('joro-open-clip')}><path d={OPEN} /></clipPath>
          <clipPath id={def.id('joro-torso-clip')}><path d={TORSO} /></clipPath>
          {/* Derrotada, ela desaba: o que passa do chão não aparece. */}
          <clipPath id={def.id('joro-ground')}><rect width="680" height="302" /></clipPath>
        </defs>

        <JorenFalls s={s} lure={lure} event={event} />
        <circle cx="380" cy="140" r="190" fill={def.url('joro-aura')} opacity={AURA[s]} />
        {!lure && (
          <g clipPath={def.url('joro-ground')} opacity={GOLD[s] * 0.5 + 0.5}>
            <g className="joro-web">
              <path d={art.web.silk} fill="none" stroke="#F5D27A" strokeWidth={2.6} opacity={0.16 * GOLD[s]} />
              <path d={art.web.silk} fill="none" stroke="#EEDDAE" strokeWidth={0.7} opacity={0.75} />
              <path d={art.web.loose} fill="none" stroke="#EEDDAE" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
              {art.web.dew.map(([x, y], n) => (
                <circle key={n} className="joro-dew" cx={num(x)} cy={num(y)} r="1.5" fill="#FFFDF2" style={{ animationDelay: `${num(-noise(n + 700) * 3)}s` }} />
              ))}
            </g>
          </g>
        )}

        <ellipse cx="390" cy="300" rx={lure ? 110 : 210} ry="7" fill="#161A20" opacity={0.28} filter={def.url('joro-soft-shadow')} />
        {lure && <path d={SPIDER_SHADOW} fill="none" stroke="#161A20" strokeWidth={2} strokeLinecap="round" opacity={0.22} />}
        <path d="M54 300 H646" stroke="currentColor" strokeWidth={1} opacity={0.16} />
        {/* Os lírios que a batalha pisoteia tombam sobre o caule e ficam murchos no chão, com pétalas soltas. */}
        {LILY_SPOTS.map((c, k) => {
          const crushed = k >= LILIES[s]
          const fall = c[0] < 340 ? 82 : -82
          return (
            <g key={c[0]} className={crushed ? 'joro-lily crushed' : 'joro-lily'} fill="none" strokeLinecap="round" style={{ transformOrigin: `${c[0] + 2}px 300px`, rotate: crushed ? `${fall}deg` : '0deg' }}>
              <path d={`M${c[0] + 2} 300Q${c[0] - 2} ${num((300 + c[1]) / 2)} ${pt(c)}`} stroke={crushed ? '#5B5A32' : '#3F6B3A'} strokeWidth={1.4} />
              <path d={STAMENS(c)} stroke={crushed ? '#7A2A30' : '#D8283E'} strokeWidth={0.6} />
              <path d={lily(c)} stroke={crushed ? '#6E1622' : '#C8102E'} strokeWidth={2.2} />
            </g>
          )
        })}
        {LILY_SPOTS.slice(LILIES[s]).map((c) => (
          <g key={c[0]} className="joro-petals" fill="#7A1A26">
            {[[-8, 1], [14, 3], [30, 0], [-18, 3]].map(([dx, dy], k) => (
              <ellipse key={k} cx={c[0] + (c[0] < 340 ? dx : -dx)} cy={300 + dy} rx="3" ry="1" transform={`rotate(${k * 40 - 30} ${c[0] + (c[0] < 340 ? dx : -dx)} ${300 + dy})`} />
            ))}
          </g>
        ))}

        {!lure && LOST[s].filter((k) => k >= 4).map((k, n) => <Severed key={k} k={k} n={n} band={yellow} />)}

        {torn && <ellipse className="joro-pool" cx="344" cy="299" rx="86" ry="6" fill={BLOOD} opacity={0.9} />}
        {!lure && DRIP_FROM.slice(0, s).map(([x], k) => <ellipse key={k} className="joro-hemo-pool" cx={num(x)} cy="299" rx={6 + (s - k) * 4} ry={1.6 + (s - k) * 0.4} fill={HEMOLYMPH} opacity={0.75} />)}

        <g clipPath={def.url('joro-ground')}>
          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
            <g className="joro-pose">
              <g className="joro-body">
                {!lure && (
                  <g>
                    <path d={art.legs[0].far.body} className="joro-legs joro-far" fill="#262C3B" stroke="#4E5770" strokeWidth={0.7}>{flow(legPaths('far', 'body'), legDur)}</path>
                    <path d={art.legs[0].far.bands} className="joro-legs joro-far" fill={yellow} opacity={0.7}>{flow(legPaths('far', 'bands'), legDur)}</path>

                    <g className="joro-abdomen">
                      <g transform="translate(492 206) rotate(-14)">
                        <ellipse rx="84" ry="56" fill={yellow} />
                        <g clipPath={def.url('joro-abdomen-clip')}>
                          <g fill="none" stroke="#1D2A3E" strokeLinecap="round">
                            {[-58, -30, -2, 26, 54].map((x, k) => (
                              <path key={x} d={`M${x} -60C${x + 10} -24 ${x - 8} 20 ${x + 4} 60`} strokeWidth={9 - k * 0.6} />
                            ))}
                            <path d="M-84 -6C-40 -14 20 -12 84 -2" strokeWidth={3} />
                          </g>
                          <path d="M-44 -60C-36 -24 -50 20 -40 60M-16 -60C-6 -24 -22 20 -12 60M12 -60C22 -24 6 20 16 60M40 -60C50 -24 34 20 44 60" fill="none" stroke="#7FA05A" strokeWidth={1} opacity={0.45} />
                          <ellipse cx="62" cy="34" rx="20" ry="13" fill={RED} />
                          <ellipse rx="84" ry="56" fill={def.url('joro-gloss')} />
                          <ellipse cx="-22" cy="-32" rx="38" ry="9" fill="#FFFFFF" opacity={0.28 * GOLD[s]} />
                          {WOUNDS.slice(0, s).map((wound, k) => (
                            <g key={k} strokeLinecap="round" strokeLinejoin="round" fill="none">
                              <path d={wound.d} stroke="#0F2638" strokeWidth={wound.width + 1.4} />
                              <path d={wound.d} stroke={HEMOLYMPH} strokeWidth={wound.width * 0.6} />
                              {wound.ends.map(([x, y]) => (
                                <path key={x} className="joro-ooze" d={`M${x} ${y}C${x + 1} ${y + 10} ${x + 3} ${y + 20} ${x + 4} ${y + 40}`} stroke={HEMOLYMPH} strokeWidth={2} opacity={0.9} />
                              ))}
                            </g>
                          ))}
                        </g>
                        <ellipse rx="84" ry="56" fill="none" stroke="#1D2A3E" strokeWidth={1} />
                        <path d="M82 6L92 10L84 14" fill="#1D2A3E" />
                      </g>
                    </g>

                    {DRIP_FROM.slice(0, s).map(([x, y], k) => (
                      <circle key={k} className="joro-drop" cx={num(x)} cy={num(y)} r="1.8" fill={HEMOLYMPH} style={{ '--fall': `${num(298 - y)}px`, animationDelay: `${k * 0.55}s` } as CSSProperties} />
                    ))}
                    <ellipse className="joro-ceph" cx="368" cy="242" rx="46" ry="19" fill={CHITIN} />
                    <ellipse className="joro-ceph" cx="368" cy="242" rx="46" ry="19" fill={def.url('joro-gloss')} />
                  </g>
                )}

                {lure ? (
                  <g>
                    <path d={LURE_SKIRT} fill={kimono} stroke={EDGE} strokeWidth={0.8} />
                    <path d={LURE_SKIRT} fill={def.url('joro-cloth')} />
                    <path d={LURE_FOLDS} fill="none" stroke="#000000" strokeWidth={0.9} opacity={0.35} />
                    <path d={LURE_FOLDS} fill="none" stroke="#B795E8" strokeWidth={0.8} opacity={0.3} transform="translate(3 0)" />
                    {/* A seda esticada no quadril pega a luz da lua na curva de cada lado, logo abaixo do obi. */}
                    <path d={HIP_LIGHT} fill="none" stroke="#B795E8" strokeWidth={1.6} strokeLinecap="round" opacity={0.5} />
                    <path d={OKUMI} fill="none" stroke={RED} strokeWidth={2.4} />
                    <path d={OKUMI} fill="none" stroke="#E3B54A" strokeWidth={0.8} opacity={GOLD[s]} transform="translate(-3 0)" />
                    <path d="M298 298H474" stroke={RED} strokeWidth={3.2} />
                    <path d="M300 294H468" stroke="#E3B54A" strokeWidth={0.9} opacity={GOLD[s]} />
                    <g fill="none" stroke="#E3B54A" strokeWidth={0.6} opacity={GOLD[s] * 0.8}>
                      {LURE_GLYPHS.map(([x, y]) => <path key={x} d={GLYPH} transform={`translate(${x} ${y})`} />)}
                    </g>
                  </g>
                ) : (
                  <g>
                    <path d={SKIRT} fill={kimono} stroke={EDGE} strokeWidth={0.8} />
                    <path d={SKIRT} fill={def.url('joro-cloth')} />
                    <path d={SKIRT_FOLDS} fill="none" stroke="#000000" strokeWidth={0.9} opacity={0.35} />
                    <path d={SKIRT_FOLDS} fill="none" stroke="#B795E8" strokeWidth={0.8} opacity={0.3} transform="translate(3 0)" />
                    <path d={HEM} fill="none" stroke={RED} strokeWidth={3.2} />
                    <path d={HEM} fill="none" stroke="#E3B54A" strokeWidth={0.9} opacity={GOLD[s]} transform="translate(0 -4)" />
                    <g fill="none" stroke="#E3B54A" strokeWidth={0.6} opacity={GOLD[s] * 0.8}>
                      {GLYPH_SPOTS.slice(4).map(([x, y]) => <path key={x} d={GLYPH} transform={`translate(${x} ${y})`} />)}
                    </g>
                    {loose && (
                      <g className="joro-open">
                        <g clipPath={def.url('joro-join-clip')}>
                          <path d={JOIN} fill={skin} />
                          <path d="M330 192H406V214H330Z" fill={def.url('joro-join')} />
                          <path d="M365 192C365 196 365 200 365 202" fill="none" stroke="#8A5E62" strokeWidth={0.6} opacity={0.35} />
                          {PORES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.7 + (k % 3) * 0.3} fill="#2E2238" opacity={0.6} />)}
                          <path d={SEAM} fill={CHITIN} />
                          <path d={SEAM} fill={def.url('joro-gloss')} opacity={0.6} />
                          <path d="M332 214L338 207L343 212L349 205L355 211L361 204L367 210L373 204L379 210L385 205L391 211L397 206L404 213" fill="none" stroke="#8A93AC" strokeWidth={0.7} />
                          <path d={PLATES} fill="none" stroke="#6C7894" strokeWidth={0.8} />
                          <path d="M332 224Q368 218 404 224L404 228Q368 222 332 228Z" fill={yellow} opacity={0.75} />
                        </g>
                        <path d={JOIN_EDGES} fill="none" stroke={RED} strokeWidth={2.6} />
                        <path d={JOIN_EDGES} fill="none" stroke="#E3B54A" strokeWidth={0.7} opacity={GOLD[s]} transform="translate(0 -1)" />
                      </g>
                    )}
                    {torn && (
                      <g className="joro-bleed">
                        <path d={WOUND} fill={BLOOD} stroke="#4A050C" strokeWidth={0.6} />
                        <path d="M344 193C354 190 376 190 386 193" fill="none" stroke="#C8384A" strokeWidth={1.2} opacity={0.7} />
                        <ellipse cx="365" cy="194" rx="6" ry="2" fill="#E8C9A8" opacity={0.8} />
                        <path className="joro-drip" d={DRIPS} fill="none" stroke={BLOOD} strokeWidth={2.2} strokeLinecap="round" />
                      </g>
                    )}
                    <path d={art.legs[0].near.body} className="joro-legs" fill={CHITIN} stroke="#6C7894" strokeWidth={0.8}>{flow(legPaths('near', 'body'), legDur)}</path>
                    <path d={art.legs[0].near.bands} className="joro-legs" fill={yellow}>{flow(legPaths('near', 'bands'), legDur)}</path>
                    {BROKEN[s].map((k) => <path key={k} d={stump(k)} fill="#D8CC90" stroke={CHITIN} strokeWidth={0.6} />)}
                  </g>
                )}

                {reveal && (
                  <g>
                    <path className="joro-shed" d={LURE_SKIRT} fill={kimono} stroke={EDGE} strokeWidth={0.8} />
                    <circle className="joro-flash" cx="372" cy="250" r="110" fill={def.url('joro-flash')} />
                    {[[318, 270], [346, 250], [372, 240], [400, 252], [428, 270], [336, 292], [372, 296], [410, 292]].map(([cx, cy], k) => (
                      <circle key={k} className="joro-smoke" cx={cx} cy={cy} r="26" fill={def.url('joro-smoke')} style={{ animationDelay: `${k * 0.07}s` }} />
                    ))}
                  </g>
                )}
                <g className="joro-upper">
                  <g className="joro-far-sleeve">
                    {!bare && <g transform={FAR_HAND}><Hand skin={skin} nail={RED} /></g>}
                    <path d={SLEEVE_BACK} fill={kimono} stroke={EDGE} strokeWidth={0.8} />
                    <path d={SLEEVE_BACK} fill={def.url('joro-sleeve')} />
                    <path d={GLYPH} transform={`translate(${GLYPH_SPOTS[3][0]} ${GLYPH_SPOTS[3][1]})`} fill="none" stroke="#E3B54A" strokeWidth={0.6} opacity={GOLD[s] * 0.8} />
                    <path d="M409 236C400 236 392 230 389 218" fill="none" stroke={RED} strokeWidth={2.4} />
                  </g>

                  <g className={lure ? 'joro-head joro-coy' : 'joro-head'} style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                    <g transform={HEAD}>
                      <Hair frames={art.far} dur={dur} />
                      <path d={NAPE} fill="#14121A" />
                    </g>
                  </g>
                  <path d={NECK} fill={skin} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.5} />
                  <path d="M344 112C350 116 358 117 364 112L364 124H343Z" fill="#8A5E62" opacity={0.2} />
                  <Throat />
                  <path d={TORSO} fill={kimono} stroke={EDGE} strokeWidth={0.8} />
                  <path d={TORSO} fill={def.url('joro-cloth')} />
                  {!bare && (
                    <g clipPath={def.url('joro-torso-clip')}>
                      {BUST.map(([x, y]) => (
                        <g key={x}>
                          <ellipse cx={x - 3} cy={y - 5} rx="11" ry="5" fill="#B795E8" opacity={0.3} />
                          <path d={`M${x - BUST_R} ${y + 2}A${BUST_R} ${BUST_R} 0 0 0 ${x + BUST_R} ${y + 2}`} fill="none" stroke="#000000" strokeWidth={1.1} opacity={0.45} />
                        </g>
                      ))}
                    </g>
                  )}
                  {loose && (
                    <g className="joro-open">
                      <path d={BELLY} fill={skin} />
                      <path d={BELLY} fill={def.url('joro-belly')} />
                      <path d={BELLY} fill={def.url('joro-neck-fade')} />
                      <g clipPath={def.url('joro-belly-clip')}>
                        {BUST.map(([x, y]) => (
                          <g key={x}>
                            <circle cx={x} cy={y} r={BUST_R} fill={def.url('joro-bust')} />
                            <path d={`M${x - BUST_R} ${y + 2}A${BUST_R} ${BUST_R} 0 0 0 ${x + BUST_R} ${y + 2}`} fill="none" stroke="#8A5E62" strokeWidth={0.7} opacity={0.45} />
                            <ellipse cx={x - 2} cy={y - 6} rx="8" ry="4.6" fill={def.url('joro-highlight')} opacity={0.5} />
                            <Teat at={[x, y + BUST_R * 0.2]} />
                          </g>
                        ))}
                        <path d="M361 140C361 146 361 152 362 158" fill="none" stroke="#8A5E62" strokeWidth={0.9} opacity={0.3} />
                      </g>
                      <path d="M361 162C363 170 364 176 365 180" fill="none" stroke="#8A5E62" strokeWidth={0.6} opacity={0.35} />
                      <path d={BELLY_RIBS} fill="none" stroke="#8A5E62" strokeWidth={0.6} strokeLinecap="round" opacity={0.25} />
                      <ellipse cx="364" cy="176" rx="4" ry="7" fill={GLOW} opacity={0.16} />
                      {/* Umbigo: covinha suave, fenda curta com a dobra de cima fazendo sombra e luz na borda de baixo. */}
                      <ellipse cx="365" cy="184.4" rx="2.8" ry="3.4" fill="#8A5E62" opacity={0.12} />
                      <path d="M364.5 182.6C364 183.8 364.2 185.2 365 186C365.8 185.2 366 183.8 365.5 182.6C365.2 182.3 364.8 182.3 364.5 182.6Z" fill="#6E4248" opacity={0.5} />
                      <path d="M363.2 182.8C364 181.9 366 181.9 366.8 182.8" fill="none" stroke="#6E4248" strokeWidth={0.5} opacity={0.35} />
                      <path d="M363.8 186.8C364.5 187.4 365.5 187.4 366.2 186.8" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.3} />
                      <path d={BELLY_EDGES} fill="none" stroke={RED} strokeWidth={3} />
                      <path d={BELLY_EDGES} fill="none" stroke="#E3B54A" strokeWidth={0.7} opacity={GOLD[s]} transform="translate(0 -1)" />
                    </g>
                  )}
                  {bare ? (
                    <g>
                      <g clipPath={def.url('joro-torso-clip')}>
                        <g className="joro-jiggle">
                          <ellipse cx={BUST[0][0] - 3} cy={BUST[0][1] - 5} rx="8.5" ry="4" fill="#B795E8" opacity={0.14} />
                          <path d={`M${BUST[0][0] - BUST_R} ${BUST[0][1] + 2}A${BUST_R} ${BUST_R} 0 0 0 ${BUST[0][0] + BUST_R} ${BUST[0][1] + 2}`} fill="none" stroke="#000000" strokeWidth={0.9} opacity={0.25} />
                          {/* <g id="mamilo-direito">
                            <circle cx={BUST[0][0]} cy={BUST[0][1] + BUST_R * 0.2} r="6" fill="#d99b82" />
                            <circle cx={BUST[0][0]} cy={BUST[0][1] + BUST_R * 0.2} r="2.5" fill="#b56e54" />
                          </g> */}
                        </g>
                      </g>
                      <path d={OPEN} fill={skin} />
                      <g clipPath={def.url('joro-open-clip')}>
                        <g className="joro-jiggle">
                          {BUST.map(([x, y]) => (
                            <g key={x}>
                              <circle cx={x} cy={y} r={BUST_R} fill={def.url('joro-bust')} />
                              <ellipse cx={x + 1} cy={y + 12} rx="16" ry="6.5" fill="#A86A5E" opacity={0.26} />
                              <ellipse cx={x + 14} cy={y + 1} rx="7" ry="15" fill="#A86A5E" opacity={0.2} />
                              <path d={`M${x - 17} ${y - 2}Q${x - 15} ${y + 14} ${x} ${y + 17}`} fill="none" stroke="#A86A5E" strokeWidth={0.9} strokeLinecap="round" opacity={0.4} />
                              {/* Só o quarto de cima, junto ao vale, ganha contorno: o resto vem da sombra, sem virar bola. */}
                              <path d={`M${x - 17.5} ${y + 1}C${x - 17} ${y - 8} ${x - 12} ${y - 15} ${x - 4} ${y - 17.5}`} fill="none" stroke="#A86A5E" strokeWidth={1.1} strokeLinecap="round" opacity={0.35} />
                              <ellipse cx={x - 2} cy={y - 4} rx="9" ry="6" fill={def.url('joro-highlight')} opacity={0.7} />
                              <ellipse cx={x + 7} cy={y - 10} rx="7" ry="3.4" fill={def.url('joro-highlight')} opacity={0.6} />
                              {/* <g id="mamilo-esquerdo">
                                <circle cx={x} cy={y + BUST_R * 0.2} r="6" fill="#d99b82" />
                                <circle cx={x} cy={y + BUST_R * 0.2} r="2.5" fill="#b56e54" />
                              </g> */}
                              <Teat at={[x, y + BUST_R * 0.2]} />
                            </g>
                          ))}
                          {/* Vale entre os seios e a sombra que a gola projeta na pele: dão volume ao seio à mostra. */}
                          <path d="M361.5 138C362.5 146 362.5 156 362 166" fill="none" stroke="#A86A5E" strokeWidth={4} strokeLinecap="round" opacity={0.12} />
                          <path d="M361.5 140C362.3 147 362.3 156 362 164" fill="none" stroke="#A86A5E" strokeWidth={1} strokeLinecap="round" opacity={0.45} />
                          <path d={LAPEL} fill="none" stroke="#5A3A40" strokeWidth={3} opacity={0.14} transform="translate(1.5 0)" />
                        </g>
                      </g>
                      <path d="M358 124Q368 121.6 382 123.6" fill="none" stroke="#C99A8E" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
                      <g clipPath={def.url('joro-open-clip')} fill="none" strokeLinecap="round">
                        <path d={NOTCH} fill="#A86A5E" opacity={0.3} />
                        <ellipse cx="366" cy="138" rx="16" ry="9" fill={def.url('joro-blush')} />
                        <circle cx={MOLE[0]} cy={MOLE[1]} r="0.6" fill="#5A3A34" opacity={0.75} />
                      </g>
                      {/* A aba puxada gira no ombro: a cada puxão abre um pouco; na sexta escorrega além da mão. Aba e mão balançam
                          junto com o seio, que elas seguram. */}
                      <g clipPath={def.url('joro-torso-clip')}>
                        <g className="joro-bounce">
                          <g className="joro-collar">
                            <path d={FLAP} fill={kimono} />
                            <path d={FLAP} fill={def.url('joro-cloth')} />
                            <path d={LINING} fill={RED} stroke={EDGE} strokeWidth={0.5} />
                            <path d={PULLED} fill="none" stroke="#E3B54A" strokeWidth={0.9} opacity={GOLD[s]} transform="translate(0 3)" />
                          </g>
                        </g>
                      </g>
                      <path d={LAPEL} fill="none" stroke={RED} strokeWidth={3.4} />
                      <path d={LAPEL} fill="none" stroke="#E3B54A" strokeWidth={0.9} opacity={GOLD[s]} transform="translate(-3 1)" />
                    </g>
                  ) : (
                    <g>
                      {!loose && (
                        <g>
                          <path d={UNDER_COLLAR} fill="#F4E3B0" stroke={EDGE} strokeWidth={0.5} />
                          <path d={COLLAR} fill={RED} stroke={EDGE} strokeWidth={0.6} />
                          <path d="M351 117C358 132 367 150 379 170" fill="none" stroke="#E3B54A" strokeWidth={0.9} opacity={GOLD[s]} />
                          <path d="M330 150C340 156 352 160 362 162M388 140C390 150 392 160 392 168" fill="none" stroke="#000000" strokeWidth={0.7} opacity={0.35} />
                        </g>
                      )}
                      <path d={GLYPH} transform={`translate(${GLYPH_SPOTS[0][0]} ${GLYPH_SPOTS[0][1]})`} fill="none" stroke="#E3B54A" strokeWidth={0.6} opacity={GOLD[s] * 0.8} />
                    </g>
                  )}
                  {!loose && (
                    <g>
                      <path d={BOW} fill={def.url('joro-obi')} stroke="#7A5416" strokeWidth={0.7} />
                      <path d="M402 176C414 168 426 162 432 162M402 182C414 188 426 194 430 198" fill="none" stroke="#FFF0B8" strokeWidth={0.7} opacity={0.6} />
                      <path d={OBI} fill={def.url('joro-obi')} stroke="#7A5416" strokeWidth={0.7} />
                      <path d="M328 175C350 180 374 180 397 173M329 186C350 190 374 190 398 184" fill="none" stroke="#FFF0B8" strokeWidth={0.7} opacity={0.6} />
                      <path d="M327 180C350 185 374 184 398 178" fill="none" stroke={RED} strokeWidth={2} />
                      <circle cx="362" cy="183" r="3" fill={RED} stroke="#E3B54A" strokeWidth={0.8} />
                    </g>
                  )}
                  {torn && <path className="joro-bleed" d={TORN} fill={BLOOD} stroke="#4A050C" strokeWidth={0.5} />}
                  {bare && (
                    <g className="joro-bounce">
                      <g className="joro-collar joro-grip">
                        <g transform="translate(8 -2)">
                          <path d={LEFT_CUFF} fill={kimono} stroke={EDGE} strokeWidth={0.6} />
                          <path d={LEFT_CUFF} fill={def.url('joro-sleeve')} />
                          <path d={LEFT_CUFF_MOUTH} stroke={RED} strokeWidth={2.2} strokeLinecap="round" />
                          <g transform={LEFT_HAND}><Hand skin={skin} nail={RED} /></g>
                        </g>
                      </g>
                    </g>
                  )}

                  <g className={lure ? 'joro-head joro-coy' : 'joro-head'} style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                    <g transform={HEAD}>
                      <path d={BUN} fill="#14121A" />
                      <path d="M346 50C344 42 348 34 356 33M374 44C380 36 390 35 395 42" fill="none" stroke="#8A7DA8" strokeWidth={0.8} opacity={0.5} />
                      <Hair frames={art.near} dur={dur} />
                      {/* Rosto moe padrão, com a pinta da sedutora: na isca, de olhar pesado e de canto, o ciclo de 24 s
                          passa por susto, vergonha, lábio mordido e piscadela; fora dela a expressão segue a faixa, e golpe
                          e ataque mostram dor e grito. */}
                      <Face shape={JORO_FACE} palette={face} expression={lure ? 'sultry' : MOOD[s]} id="joro-face" />
                      {lure && (
                        <g>
                          {bare && <g className="face-gasp"><Face shape={JORO_FACE} palette={face} expression="gasp" id="joro-gasp" /></g>}
                          <g className="face-shy"><Face shape={JORO_FACE} palette={face} expression="shy" id="joro-shy" /></g>
                          {bare && <g className="face-smirk"><Face shape={JORO_FACE} palette={face} expression="bite" id="joro-smirk" /></g>}
                          <g className="face-wink"><Face shape={JORO_FACE} palette={face} expression="wink" id="joro-wink" /></g>
                        </g>
                      )}
                      {s < 4 && (
                        <g>
                          <g className="face-react face-hurt"><Face shape={JORO_FACE} palette={face} expression="pain" id="joro-hurt" /></g>
                          <g className="face-react face-shout"><Face shape={JORO_FACE} palette={face} expression="shout" id="joro-shout" /></g>
                        </g>
                      )}
                      {s >= 3 && (
                        <g fill="#E0182E">
                          <circle cx="349" cy="69.5" r="1.1" />
                          <circle cx="354.4" cy="68" r="1.1" />
                          <circle cx="346" cy="72.4" r="0.8" />
                          <circle cx="358.6" cy="68.4" r="0.8" />
                        </g>
                      )}

                      <path d={CAP} fill="#14121A" />
                      <path d="M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78" fill="none" stroke="#8A7DA8" strokeWidth={0.7} opacity={0.45} />
                      <path d="M341 62Q351 53.4 366 54.6Q374 56 378 62" fill="none" stroke="#9A92B8" strokeWidth={1.8} strokeLinecap="round" opacity={0.4} />
                      {s >= 3 && <path d="M358 52C350 66 356 82 350 96C347 104 348 112 345 120" fill="none" stroke="#14121A" strokeWidth={1.2} strokeLinecap="round" />}

                      <g strokeLinecap="round" opacity={GOLD[s] * 0.6 + 0.4} transform="translate(1 7)">
                        <path d="M334 42L404 30" stroke="#E3B54A" strokeWidth={1.8} />
                        <circle cx="334" cy="42" r="2.6" fill="#D8283E" />
                        <circle cx="404" cy="30" r="2" fill="#E3B54A" />
                        {s < 3 && (
                          <g>
                            <path d="M362 24L394 58" stroke="#E3B54A" strokeWidth={1.6} />
                            <path d="M362 24L354 16A10 10 0 0 1 370 14Z" fill="#E3B54A" stroke="#9C6F1E" strokeWidth={0.5} />
                          </g>
                        )}
                        {s < 1 && (
                          <g className="joro-dangle" fill="#E3B54A">
                            <path d="M400 56L398 84M402 56L403 90M404 56L408 82" stroke="#E3B54A" strokeWidth={0.6} fill="none" />
                            <rect x="396.6" y="84" width="3" height="4" rx="0.6" />
                            <rect x="401.6" y="90" width="3" height="4" rx="0.6" />
                            <rect x="406.6" y="82" width="3" height="4" rx="0.6" />
                          </g>
                        )}
                        {s < 1 && (
                          <g transform="translate(398 52)">
                            {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx="0" cy="-4.4" rx="2.6" ry="4.4" fill="#E0566E" stroke="#A3122C" strokeWidth={0.4} transform={`rotate(${k * 72})`} />)}
                            <circle r="2" fill="#F6D36A" />
                          </g>
                        )}
                      </g>
                    </g>
                  </g>

                  <g className="joro-arm">
                    <g transform={HAND_FIT}>
                      <path d={HAND} fill={skin} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
                      <Fingers tone="#B08A80" nail={RED} />
                    </g>
                    <path d={s < 2 ? SLEEVE : SLEEVE_TORN} fill={kimono} stroke={EDGE} strokeWidth={0.8} />
                    <g clipPath={def.url('joro-sleeve-clip')}>
                      <rect x="244" y="126" width="90" height="100" fill={def.url('joro-sleeve')} />
                      <path d={SLEEVE_FOLDS} fill="none" stroke="#000000" strokeWidth={0.8} opacity={0.35} />
                      <g fill="none" stroke="#E3B54A" strokeWidth={0.6} opacity={GOLD[s] * 0.8}>
                        {GLYPH_SPOTS.slice(1, 3).map(([x, y]) => <path key={x} d={GLYPH} transform={`translate(${x} ${y})`} />)}
                      </g>
                      <path d="M249.1 200C252.6 216 259.6 222 269 224C285.4 225 301.8 214 315.8 200" fill="none" stroke={RED} strokeWidth={3} />
                    </g>
                    <path d="M254.9 137L250.3 157" stroke={RED} strokeWidth={2.2} strokeLinecap="round" />
                  </g>
                </g>
              </g>
            </g>

            <g className="joro-silk">
              <path d="M225 144L70 96M225 144L52 140M225 144L68 188M225 144L110 116M225 144L104 168" fill="none" stroke={def.url('joro-silk')} strokeWidth={1.1} strokeLinecap="round" />
              <path d={GLYPH} transform="translate(64 142) scale(5)" fill="none" stroke="#FFF4D0" strokeWidth={0.2} />
            </g>
            <g className="joro-tufts" transform="translate(362 150)">
              {SHARDS.map(([dx, dy], k) => (
                <circle key={k} r={1.6 + (k % 3) * 0.6} fill={k % 2 ? '#FFF4D0' : '#E3B54A'} style={{ '--dx': `${dx * 1.6}px`, '--dy': `${dy * 1.6}px` } as CSSProperties} />
              ))}
            </g>
          </g>
        </g>
        {!lure && LOST[s].filter((k) => k < 4).map((k, n) => <Severed key={k} k={k} n={n} band={yellow} />)}
        {torn && SPLATTER.map(([x, y], k) => <ellipse key={k} className="joro-pool" cx={x} cy={y} rx={2 + (k % 3)} ry={1 + (k % 2) * 0.5} fill={BLOOD} />)}
        {loose && (
          <g className="joro-obi-fall">
            <path d={FALLEN_OBI} fill={def.url('joro-obi')} stroke="#7A5416" strokeWidth={0.7} />
            <path d="M236 300C266 296 302 302 340 298" fill="none" stroke={RED} strokeWidth={1.6} />
            <path d={FALLEN_BOW} fill={def.url('joro-obi')} stroke="#7A5416" strokeWidth={0.7} />
          </g>
        )}
      </svg>
    </DefsScope.Provider>
  )
}
