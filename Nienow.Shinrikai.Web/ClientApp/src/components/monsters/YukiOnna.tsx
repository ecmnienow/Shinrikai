import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { add, at, DefsScope, frame, noise, num, polar, pt, scoped, STILL, useScope, steadyLoops, type Pt } from '../battle/art'
import { stageOf, type DragonEvent } from './Dragon'
import { SnowPass } from '../scenes/SnowPass'
import { Face, FACES, type Expression, type FacePalette } from './parts/Face'
import { CAP, NECK } from './TamamoNoMae'

// Kimono e pele perdem o brilho gelado a cada faixa, puxando para um cinza-azulado de neve suja.
const KIMONO = ['#F8FBFE', '#EEF3F9', '#E2EAF3', '#D4DEE9', '#C7D2DE']
const SKIN = ['#F2F6FB', '#ECF1F7', '#E2E8F0', '#D6DEE8', '#CAD3DF']
const HAIR = '#15181F'
const EDGE = '#7D90A6'
const ICE = '#3D6C9C'
const CRYSTALS = [4, 3, 2, 1, 0]
const CRYSTAL_SPOTS: Pt[] = [[214, 58], [482, 64], [528, 176], [192, 206]]
const SNOW = [30, 22, 14, 6, 0]
// Movimento parado (flutuar, cabelo e barra ao vento): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.75, 0.5, 0.25, 0]
const CYCLE = [3, 3.4, 4, 4.8, 4.8]
const BREATH = [0.9, 0.7, 0.45, 0.2, 0]
const AURA = [0.55, 0.42, 0.3, 0.16, 0]
const FADE = [1, 1, 0.95, 0.88, 0.82]
const HEAD_TILT = [0, 0, -4, -12, -8]
// Expressão por faixa (a última é a da isca): desdém, raiva, raiva, exaustão, olhos fechados e o pedido aflito.
const MOOD: Expression[] = ['smirk', 'fierce', 'fierce', 'weary', 'closed', 'plea']

// Curva suave (Catmull-Rom em cúbicas) passando pelos pontos, sem fechar.
const through = (p: Pt[]) => p.slice(0, -1).map((b, i) => {
  const a = p[Math.max(0, i - 1)]
  const c = p[i + 1]
  const e = p[Math.min(p.length - 1, i + 2)]
  return `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
}).join('')

// Quadros do SMIL: ondas com múltiplos inteiros do ciclo, então o último quadro repete o primeiro e a volta não salta.
const FRAMES = 12
export const wave = (i: number, n: number, shift: number) => Math.sin(2 * Math.PI * (n * (i / FRAMES) + shift))
export const framesOf = <T,>(amp: number, draw: (i: number) => T) => (amp === 0 ? [draw(0)] : Array.from({ length: FRAMES + 1 }, (_, i) => draw(i)))

/**
 * Mecha de cabelo ao longo de uma espinha cúbica: alarga de w0 para w1, afina de novo no fim e termina em pontas de
 * comprimentos bem diferentes, curvadas para dentro. Devolve o contorno, os fios de brilho por dentro e fios soltos
 * que passam da borda.
 */
export function lock(spine: Pt[], w0: number, w1: number, tips: number, seed: number) {
  const p = (t: number, s: number): Pt => {
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    const half = (w0 + (w1 - w0) * Math.min(t, 1)) * (1 - 0.45 * Math.min(t, 1) ** 2)
    return [x + nx * half * s, y + ny * half * s]
  }
  const edge = (s: number) => Array.from({ length: 25 }, (_, k) => p(k / 24, s))
  const ends = Array.from({ length: tips }, (_, k) => {
    const s0 = -1 + (2 * k) / tips
    const s1 = -1 + (2 * (k + 1)) / tips
    const mid = (s0 + s1) / 2
    const reach = 1.03 + noise(seed + k) * 0.22
    return `Q${pt(p(1 + (reach - 1) * 0.5, s0 * 0.9))} ${pt(p(reach, mid * 0.7))}Q${pt(p(1 + (reach - 1) * 0.4, s1 * 0.9))} ${pt(p(1, s1))}`
  }).join('')
  const right = edge(1).reverse()
  const sheen = [-0.6, -0.35, -0.1, 0.15, 0.4, 0.65].map((s, k) => {
    const a = 0.04 + noise(seed + 20 + k) * 0.2
    const b = Math.min(1.04, a + 0.55 + noise(seed + 30 + k) * 0.3)
    return `M${pt(p(a, s))}Q${pt(p((a + b) / 2, s * 1.08))} ${pt(p(b, s * 0.9))}`
  }).join('')
  const wisps = Array.from({ length: 6 }, (_, k) => {
    const side = k % 2 ? 1 : -1
    const a = 0.45 + noise(seed + 40 + k) * 0.4
    return `M${pt(p(a, side * 0.92))}Q${pt(p(a + 0.1, side * 1.12))} ${pt(p(a + 0.22, side * (1.05 + noise(seed + 50 + k) * 0.25)))}`
  }).join('')
  return { outline: `M${pt(p(0, -1))}${through(edge(-1))}${ends}L${pt(right[0])}${through(right)}Z`, sheen, wisps }
}

/**
 * Cabelo de trás no quadro i: a espinha desce pelas costas e o vento leva a ponta para a direita, ondulando mais na
 * ponta do que na raiz.
 */
const backSpine = (i: number, amp: number): Pt[] => [
  [364, 66],
  [392 + 3 * amp * wave(i, 1, 0.1), 122],
  [398 + 7 * amp * wave(i, 1, 0.35), 196 + 3 * amp * wave(i, 2, 0)],
  [462 + 12 * amp * wave(i, 1, 0.6), 248 + 6 * amp * wave(i, 1, 0.85)],
]
const backHair = (i: number, amp: number) => lock(backSpine(i, amp), 21, 30, 9, 7)
// Derrotada, a cabeça gira -88° (tronco -80° no YukiOnna.css, cabeça -8° em HEAD_TILT); LYING é o ângulo final de cada
// ponto da espinha visto da raiz, já no cenário: deitado no chão, à direita da cabeça.
const FALL_TURN = 88
const LYING = [0, 5, 4, 3]
const FALL_FRAMES = 12
/**
 * Quadro i da queda do cabelo: pendurado, ele desce com a cabeça e vai se deitando à direita conforme toca o chão, sem
 * nunca apontar para cima; a ponta, que toca antes, deita primeiro. O ritmo segue o yuki-slump (parado até 25%, depois
 * acelerando).
 */
function fallingHair(i: number) {
  const done = Math.max(0, (i / FALL_FRAMES - 0.25) / 0.75) ** 1.7
  const spine = backSpine(0, 0)
  const [root] = spine
  return lock(spine.map((p, k) => {
    const [x, y] = [p[0] - root[0], p[1] - root[1]]
    const from = (Math.atan2(y, x) * 180) / Math.PI
    const g = done ** (1 / (1 + 0.3 * k))
    return add(root, polar(Math.hypot(x, y), from + (LYING[k] - from) * g + FALL_TURN * done))
  }), 21, 30, 9, 7)
}
const frontLock = (i: number, amp: number, root: Pt, end: Pt, seed: number) => lock([
  root,
  [root[0] + 3, root[1] + 34],
  [end[0] - 2 + 2 * amp * wave(i, 1, seed * 0.1), end[1] - 34],
  [end[0] + 5 * amp * wave(i, 1, seed * 0.1 + 0.3), end[1]],
], 4.5, 7, 4, seed)

/**
 * Metade de baixo do kimono no quadro i: quadril estreito abrindo até a barra, que se desfaz em tiras de névoa
 * arrastadas pelo vento para a direita (o resto do apagamento é a máscara em degradê).
 */
function hem(i: number, amp: number) {
  const left: Pt = [298 - 4 * amp * wave(i, 1, 0), 266]
  const right: Pt = [454 + 8 * amp * wave(i, 1, 0.3), 252 + 4 * amp * wave(i, 2, 0.1)]
  // Divisões desiguais da barra, para as tiras não saírem com a mesma largura.
  const cuts = [0, 0.1, 0.24, 0.33, 0.47, 0.6, 0.71, 0.86, 1]
  const along = (f: number) => add(left, [(right[0] - left[0]) * f, (right[1] - left[1]) * f])
  const lobes = cuts.slice(0, -1).map((f, k) => {
    const a = along(f)
    const b = along(cuts[k + 1])
    const w = b[0] - a[0]
    const len = 14 + 22 * noise(k + 5) + 7 * amp * wave(i, 1, k * 0.13)
    const lean = 7 + 6 * amp * wave(i, 1, k * 0.11 + 0.2)
    const tip: Pt = [a[0] + w * 0.5 + lean, (a[1] + b[1]) / 2 + len]
    return `C${pt([a[0], a[1] + len * 0.55])} ${pt([tip[0] - w * 0.35, tip[1] - len * 0.3])} ${pt(tip)}C${pt([tip[0] - w * 0.05, tip[1] - len * 0.45])} ${pt([b[0], b[1] + len * 0.5])} ${pt(b)}`
  }).join('')
  return `M330 186C326 212 ${num(left[0] + 14)} 244 ${pt(left)}${lobes}C${num(right[0] - 22)} 234 404 210 396 186Z`
}

// Cristal de neve de seis braços, cada um com um par de galhos.
const crystal = (r: number) => Array.from({ length: 6 }, (_, k) => {
  const a = k * 60 - 90
  const m = polar(r * 0.55, a)
  return `M0 0L${pt(polar(r, a))}M${pt(m)}L${pt(add(m, polar(r * 0.32, a - 50)))}M${pt(m)}L${pt(add(m, polar(r * 0.32, a + 50)))}`
}).join('')
const CRYSTAL = crystal(9)

// Yukiwa (anel de neve), o motivo estampado no kimono: seis pétalas em volta de um miolo.
const yukiwa = (r: number) => Array.from({ length: 6 }, (_, k) => {
  const [x, y] = polar(r * 0.62, k * 60)
  return `M${num(x + r * 0.38)} ${num(y)}a${num(r * 0.38)} ${num(r * 0.38)} 0 1 0 0 .1`
}).join('')
const YUKIWA = yukiwa(7)
const YUKIWA_SPOTS: Pt[] = [[350, 224], [408, 236], [322, 254], [290, 192], [378, 146]]

// Forma animada pelos quadros; com um quadro só (derrotada) ou movimento reduzido, fica parada.
export const flow = (frames: string[], dur: string) => (frames.length > 1 && !STILL ? <animate attributeName="d" values={frames.join(';')} dur={dur} repeatCount="indefinite" /> : null)

// Uma vez só, disparada pelo componente: fica no último quadro, que também é o desenho antes de disparar.
const once = (frames: string[], dur: string) => (STILL ? null : <animate className="hair-once" attributeName="d" values={frames.join(';')} dur={dur} begin="indefinite" fill="freeze" />)

// Mecha com contorno, fios soltos e brilho, todos com o mesmo vento; com `fall`, os quadros tocam uma vez (a queda).
export function Hair({ frames, dur, fall = false }: { frames: ReturnType<typeof lock>[]; dur: string; fall?: boolean }) {
  const last = frames[fall ? frames.length - 1 : 0]
  const play = (part: string[]) => (fall ? once(part, dur) : flow(part, dur))
  return (
    <g>
      <path d={last.outline} fill={HAIR}>{play(frames.map((f) => f.outline))}</path>
      <path d={last.wisps} fill="none" stroke={HAIR} strokeWidth={0.7} strokeLinecap="round">{play(frames.map((f) => f.wisps))}</path>
      <path d={last.sheen} fill="none" stroke="#7D90AE" strokeWidth={0.7} strokeLinecap="round" opacity={0.45}>{play(frames.map((f) => f.sheen))}</path>
    </g>
  )
}

// Rachaduras de gelo: brilho largo e claro por baixo, fio escuro por cima.
function Crack({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#E6F6FF" strokeWidth={2.6} opacity={0.8} />
      <path d={d} stroke={ICE} strokeWidth={0.9} />
    </g>
  )
}

// Rosto, olhos, franja e pescoço da Tamamo-no-Mae, como na Jorōgumo, ampliados pelo mesmo HEAD.
const HEAD = 'translate(350 109) scale(1.14) translate(-350 -104)'
// Kimono amarrado com o lado direito por cima.
export const TORSO = 'M344 118C335 122 327 127 321 134C317 146 319 160 325 174L329 192H395L397 174C401 158 401 144 395 133C389 125 379 120 366 118Z'
export const COLLAR = 'M343 118C350 134 360 152 373 172L379 170C368 150 358 132 351 117Z'
export const UNDER_COLLAR = 'M362 117C359 125 356 133 352 141L356 145C360 136 364 127 368 118Z'
export const OBI = 'M326 168C348 173 374 173 397 166L399 189C375 195 349 195 328 191Z'
export const SLEEVE = 'M331 128C307.6 128 281.9 132 254.9 137L250.3 157C246.8 172 245.6 190 249.1 206C251.4 216 257.3 223 269 224C285.4 225 301.8 214 315.8 200C322.8 192 328.7 182 331 170Z'
export const SLEEVE_TORN = 'M331 128C307.6 128 281.9 132 254.9 137L250.3 157C246.8 172 245.6 190 249.1 206C251.4 214 254.9 219 260.8 222L266.6 212L272.5 223C286.5 223 294.7 216 299.4 211L305.3 218L315.8 200C322.8 192 328.7 182 331 170Z'
export const SLEEVE_BACK = 'M384 128C398 132 407 146 411 162C415 180 421 200 425 218C427 230 420 238 409 238C397 238 390 229 388 214L384 170Z'
export const HAND = 'M265 141C259 140 252 139 246 137.5C242 136.6 238 136.8 234.6 136.4C232.6 136.2 232.4 138.2 234.4 138.8L244.4 140.6C240 141 234.6 141.2 230.4 141.6C228.2 142 228.6 144 230.8 144L244.6 143.6C240.4 144.6 235.4 145.8 231.8 147C230 147.6 230.8 149.6 232.6 149.2L245.6 146.6C242.6 148.2 239.6 150 237.2 151.4C235.6 152.4 236.8 154 238.4 153.4L249 149.2C253 151.6 258 152.6 264 152.6Z'
// Mão no fim da manga: 0,86 do desenho (do pulso à ponta, sete décimos do antebraço) e levada até onde o pulso fica com o
// braço no comprimento certo, 84 do ombro.
export const HAND_FIT = 'matrix(.86 0 0 .86 27.6 20.4)'
// Detalhe da mão aberta (HAND), comum às mulheres: tendões no dorso que convergem no pulso, luz nos nós, as dobras das
// juntas e as unhas (x, y, giro, tamanho) giradas com cada dedo, com a ponta corada (tip), a lúnula e o brilho.
const KNUCKLES = 'M246 140.4L252 141.4M246.4 143.4L252 143.8M247 146.2L252.6 146'
const TENDONS = 'M252.6 140.6C255.6 141.4 258.6 142.2 262 142.8M252.8 143.6C256 144 259 144.4 262.4 144.8M253.4 146.2C256.4 146.4 259.4 146.6 262.6 146.8'
const KNUCKLE_LIGHT = 'M250.4 139.4Q251.6 140.4 251 141.2M250.8 142.6Q252 143.4 251.4 144.2M251.4 145.2Q252.4 146 251.8 146.8'
const FINGER_NAILS: [number, number, number, number][] = [[235.2, 137.9, -8, 1], [231.4, 142.9, -3, 1], [233.2, 148.3, 8, 1], [238.8, 152.6, 22, 1]]
export function Fingers({ tone, nail = '#F2DEDA', tip = '#F6B8B4', nails = true }: { tone: string; nail?: string; tip?: string; nails?: boolean }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={TENDONS} stroke={tone} strokeWidth={0.4} opacity={0.22} />
      <path d={KNUCKLE_LIGHT} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.4} />
      <path d={KNUCKLES} stroke={tone} strokeWidth={0.5} opacity={0.6} />
      {nails &&
        FINGER_NAILS.map(([x, y, a, r]) => (
          <g key={y} transform={`rotate(${a} ${x} ${y})`}>
            <ellipse cx={x + 0.5 * r} cy={y} rx={1.9 * r} ry={1.05 * r} fill={tip} opacity={0.3} />
            <ellipse cx={x} cy={y} rx={1.4 * r} ry={0.75 * r} fill={nail} stroke={tone} strokeWidth={0.3} strokeOpacity={0.5} />
            <path d={`M${num(x + 0.9 * r)} ${num(y - 0.5 * r)}Q${num(x + 0.5 * r)} ${y} ${num(x + 0.9 * r)} ${num(y + 0.5 * r)}`} stroke="#FFFFFF" strokeWidth={0.3} opacity={0.5} />
            <ellipse cx={x - 0.3 * r} cy={y - 0.25 * r} rx={0.6 * r} ry={0.2 * r} fill="#FFFFFF" opacity={0.6} />
          </g>
        ))}
    </g>
  )
}
const FOLDS = 'M342 194C338 220 326 248 314 274M358 196C358 226 352 254 346 282M377 196C381 224 389 250 399 278M391 194C403 216 421 238 441 260'
export const SLEEVE_FOLDS = 'M294.7 140C292.4 168 285.4 196 276 220M315.8 150C313.4 172 308.8 192 299.4 210M266.6 146C264.3 170 259.6 194 257.3 214'
const MIST: { cx: number; cy: number; rx: number; delay: number }[] = [
  { cx: 316, cy: 288, rx: 70, delay: 0 },
  { cx: 396, cy: 292, rx: 84, delay: -2.4 },
  { cx: 462, cy: 284, rx: 56, delay: -4.1 },
]
const SHARDS: Pt[] = [[-26, -18], [-34, 6], [-12, 26], [18, -28], [28, 14], [6, -34]]

// Isca: com a vida quase cheia (acima de 87,5%, como a Jorōgumo e a Tamamo-no-Mae) ela é a moça perdida na nevasca,
// de pele corada e olhos escuros, de pé no chão com o kimono até os pés e as pegadas atrás, oferecendo ao viajante o
// bebê enrolado no braço estendido ("segura o meu filho?"). Na revelação o bebê vira gelo e se parte.
const LURE = 0.875
const LURE_SKIN = '#F7E9E1'
const LURE_FACE: FacePalette = { skin: LURE_SKIN, lid: '#C98080', iris: ['#E3AC86', '#8A4A30'], lips: '#C9405A', blush: '#F08C9A', brow: '#5A3A2C' }
const COLD_FACE: FacePalette = { skin: '#ECF1F7', lid: '#6FA6D8', iris: ['#9CD0F2', '#2F6AA6'], lips: '#9088BC', blush: '#9EC3EA', brow: '#3A4458' }
const LURE_SKIRT = 'M330 186C326 222 316 262 302 300H450C440 270 418 228 396 186Z'
const LURE_FOLDS = 'M342 194C338 226 330 262 320 298M360 196C360 230 358 264 356 298M382 194C392 226 408 262 424 298'
const FOOTPRINTS: Pt[] = [[470, 297], [494, 301], [520, 296], [546, 300], [574, 295], [602, 299], [630, 294]]
// Bebê enfaixado na manta de kasuri índigo: capuz com o rosto à esquerda e o corpo deitado no braço.
const BUNDLE = 'M252 124C262 120 282 122 292 130C298 136 296 148 288 153C278 159 262 158 252 154Z'
const HOOD: Pt = [250, 136]
const BUNDLE_FOLDS = 'M258 123C266 134 270 146 266 156M264 155C276 150 288 144 296 136'
const KASURI = [[266, 130], [278, 128], [288, 136], [272, 142], [284, 148], [262, 146], [292, 146]].map(([x, y]) => `M${x - 1.4} ${y}h2.8M${x} ${y - 1.4}v2.8`).join('')
// Na isca o braço de lá vem do ombro, desce na frente do obi até o cotovelo e sobe até o bebê, com a manga do kimono
// pendendo do antebraço; a mão o apoia por baixo, dedos subindo pela frente da manta. O braço vai em duas peças com o
// mesmo movimento do .yuki-arm: a de cima antes da cabeça, para o ombro sumir sob o cabelo, e o antebraço por cima da
// manga de cá. Os contornos são abertos na emenda do cotovelo.
const FAR_UPPER = 'M394 133C378 143 358 156 342 166L356 200C372 190 388 176 402 164Z'
const FAR_UPPER_EDGES = 'M388 137C374 146 358 156 344 165M358 198C370 190 382 180 394 170'
const FAR_FOREARM = 'M346 167C338 162 326 157 314 153L315 172C316 186 318 200 322 212C328 222 340 222 348 212C353 206 356 200 359 196Z'
const FAR_FOREARM_EDGES = 'M346 167C338 162 326 157 314 153L315 172C316 186 318 200 322 212C328 222 340 222 348 212C353 206 356 200 359 196'
// Dobras do tecido sempre na vertical, pendendo da manga.
const FAR_ARM_FOLDS = 'M320 170C321 186 324 200 328 214M334 170C336 186 338 200 340 214'
// Na isca o braço de cá dobra e traz a mão e o bebê para perto do corpo: a manga encolhe para o ombro e a mão e o bebê
// chegam HOLD à direita.
const HOLD = 20
const LURE_SLEEVE = 'matrix(.6 0 0 1 132.4 0)'
const FAR_PALM = 'M299 155C294 154.6 288 155.4 281.6 157C279.6 159.6 281 162.8 284.2 163.6C289 164.2 294 164 299 163.4Z'
const FAR_FINGERS = 'M291.4 157L290.8 149.4M288.2 157.6L287.4 148.6M285 158.2L283.8 149.4M282.2 158.6L281 151.6'
// Pedaços do bebê de gelo: de onde se partem (no braço) até onde ficam deitados no chão.
const CHUNKS: { at: Pt; rest: Pt; turn: number; d: string }[] = [
  { at: [246, 132], rest: [236, 297], turn: 140, d: 'M-5 -3L4 -5L6 2L-2 4Z' },
  { at: [262, 140], rest: [258, 299], turn: -90, d: 'M-7 -2L2 -6L7 0L0 5Z' },
  { at: [276, 134], rest: [280, 296], turn: 200, d: 'M-4 -4L5 -3L3 4L-5 2Z' },
  { at: [256, 152], rest: [218, 299], turn: -160, d: 'M-3 -3L4 -2L2 3L-4 2Z' },
  { at: [272, 150], rest: [300, 299], turn: 70, d: 'M-6 -1L1 -4L5 1L-1 4Z' },
]
const BURST: Pt[] = [[318, 262], [346, 240], [372, 228], [400, 242], [428, 262], [336, 288], [372, 292], [410, 288], [262, 142]]

// Ferimentos, um conjunto a mais por faixa (≤75%, ≤50%, ≤25%): rachaduras de gelo que vazam água de degelo pelas
// pontas de baixo (ends), escorrendo pela superfície; a água pinga de drip até o chão e empoça embaixo.
const WOUNDS: { part: 'arm' | 'head' | 'skirt' | 'torso'; d: string; ends: Pt[] }[][] = [
  [{ part: 'arm', d: 'M300 160L306 170L301 178L309 188L304 198M306 170L314 168M301 178L294 182', ends: [[304, 198]] }],
  [
    { part: 'head', d: 'M359.5 84L361.5 90L358.6 94.6L359.6 99M361.5 90L366 92', ends: [[359.6, 99]] },
    { part: 'skirt', d: 'M386 214L380 226L386 234L379 246M380 226L372 230M386 234L394 240', ends: [[379, 246]] },
  ],
  [
    { part: 'torso', d: 'M386 134L378 146L386 154L379 166M378 146L369 149M386 154L393 158', ends: [[379, 166]] },
    { part: 'arm', d: 'M251 140L245 145L248 151M245 145L239 144', ends: [[248, 151]] },
  ],
]
const DRIP_FROM: Pt[] = [[300, 214], [382, 262], [232, 152]]

// Enfeites e pedaços que se soltam e ficam no chão até o fim: o kanzashi de gelo (≤50%), o retalho da manga (≤50%) e o
// caco do rosto (≤25%), que deixa à mostra o vazio gelado por baixo da beleza.
const PIN = 'M372 62L392 44M392 44l-3 -6l6 3zM392 44l5 2l-5 3z'
const FACE_CHIP = 'M357.5 84L365 82.5L368.4 89L363.6 96.5L357 94Z'

// Gelo na pele, como a água na da Nure-onna (o rosto de FACE_FIT é o mesmo, no espaço de HEAD): cristais de geada nas
// maçãs e no queixo que cintilam cada um no seu tempo, o brilho gelado no lábio de baixo, o pescoço (garganta,
// músculos e a luz da lua) e a neve que pousa no alto do cabelo e nos ombros e não derrete na pele fria.
const FROST: [number, number, number][] = [[344.4, 94, 0], [364.2, 92.4, 1.3], [353.6, 105.6, 2.6], [340.2, 82.6, 3.4]]
const LIP_ICE: Pt = [351.6, 101.2]
const RIME = crystal(1.6)
const NECK_MUSCLES = 'M348.6 99C350.6 105 353.6 111 357.4 117.6M359.6 98.4C359.2 104 359.8 110 361.8 116.8'
const NECK_LIGHT = 'M347.8 100C349.6 106 352.4 111.6 356 117.4'
const THROAT = 'M349.6 97.4C352 101 356 102.6 359.8 101'
const HAIR_SNOW: [number, number, number][] = [[350, 52.6, 1], [358.6, 50.4, 0.8], [366.4, 52.4, 1.1], [374, 57.6, 0.7], [343.6, 58, 0.7]]
const SHOULDER_SNOW: [number, number, number][] = [[334, 127.4, 1.2], [340.4, 125, 0.8], [386.4, 127.6, 1], [392, 130.4, 0.7]]

function Frost({ lips }: { lips: boolean }) {
  return (
    <g>
      {FROST.map(([x, y, delay]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={RIME} fill="none" stroke="#FFFFFF" strokeWidth={0.3} strokeLinecap="round" opacity={0.75} />
          <circle r="0.35" fill="#FFFFFF" opacity={0}>
            {!STILL && <animate attributeName="opacity" values="0;0.95;0;0" keyTimes="0;0.08;0.16;1" dur="5s" begin={`${delay}s`} repeatCount="indefinite" />}
            {!STILL && <animate attributeName="r" values="0.2;1.4;0.2;0.2" keyTimes="0;0.08;0.16;1" dur="5s" begin={`${delay}s`} repeatCount="indefinite" />}
          </circle>
        </g>
      ))}
      {lips && <ellipse cx={LIP_ICE[0]} cy={LIP_ICE[1]} rx="0.8" ry="0.28" fill="#F4FAFF" opacity={0.75} />}
    </g>
  )
}

function SnowRest({ flakes }: { flakes: [number, number, number][] }) {
  return (
    <g>
      {flakes.map(([x, y, r]) => (
        <g key={x}>
          <ellipse cx={x + 0.2} cy={y + 0.4} rx={1.1 * r} ry={0.6 * r} fill="#56708F" opacity={0.2} />
          <ellipse cx={x} cy={y} rx={1.1 * r} ry={0.65 * r} fill="#FFFFFF" opacity={0.9} />
        </g>
      ))}
    </g>
  )
}
const SCRAP = 'M-12 -3L-4 -6L6 -4L13 -1L8 3L-2 4L-10 2Z'
const PIECES = [
  { from: 2, rest: [304, 297] as Pt, start: [382, 53] as Pt, turn: -40, kind: 'pin' },
  { from: 2, rest: [252, 298] as Pt, start: [284, 218] as Pt, turn: 80, kind: 'scrap' },
  { from: 3, rest: [462, 298] as Pt, start: [364, 91] as Pt, turn: 150, kind: 'chip' },
]

// Agulhas de gelo do chão, que a batalha quebra: a cada faixa uma tomba e se estilhaça.
const SPIKES = [3, 3, 2, 1, 0]
const SPIKE_SPOTS = [112, 606, 566]
const SPIKE = 'M-9 0L-3 -36L3 0Z M1 0L7 -26L12 0Z M-15 0L-11 -19L-6 0Z'
const SPIKE_LIGHT = 'M-9 0L-3 -36L-3 0Z M1 0L7 -26L7 0Z M-15 0L-11 -19L-11 0Z'

/**
 * Verdadeiro só por ms depois de on virar verdadeiro: marca uma passagem que anima uma vez (a revelação). A troca é
 * guardada no próprio render, senão o estado novo aparece um quadro antes da animação; os golpes remontam a pose, então
 * a passagem não pode morar nela.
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
 * Yuki-onna da batalha, alternativa ao dragão com o mesmo contrato, num passo de montanha nevado à noite (`SnowPass`).
 * Acima de 87,5% da vida é a isca: a moça perdida na nevasca oferecendo o bebê, de pé, com o kimono até o chão. Ao
 * sair da isca ela se revela uma vez: o bebê vira gelo e se parte (os cacos ficam no chão), uma rajada de neve a
 * envolve, a pele perde a cor, os olhos acendem e os pés somem na névoa enquanto ela flutua. Daí em diante é a mulher
 * das neves de kimono branco e cabelo negro comprido, flutuando sobre a névoa (a barra se desfaz em tiras), com o sopro
 * gelado, cristais em volta e nevasca, que diminuem por faixa. Cada faixa soma um conjunto de rachaduras que vazam
 * água de degelo, escorrendo, pingando e empoçando no chão; o kanzashi e um retalho da manga caem (≤50%), o caco do
 * rosto se solta mostrando o vazio gelado, os olhos se fecham, a cabeça e o braço caem (≤25%); as agulhas de gelo do
 * chão tombam uma a uma. Derrotada, a saia se esparrama e ela deita de bruços, derretendo numa poça que se espalha, com
 * o vapor subindo. Cabelo, barra e patas do vento são SMIL; o resto fica no YukiOnna.css. O único desfoque é o da sombra.
 */
export function YukiOnna({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const svg = useRef<SVGSVGElement>(null)
  // A queda do cabelo acompanha o tombo do tronco (yuki-slump, 1,2 s) ao chegar à derrota.
  useEffect(() => {
    if (s === 4) svg.current?.querySelectorAll<SVGAnimationElement>('.hair-once').forEach((a) => a.beginElement())
  }, [s])
  const lure = hp > max * LURE
  const reveal = useTurnOn(!lure, 2600)
  const amp = AMPLITUDE[s]
  const kimono = KIMONO[s]
  const skin = lure ? LURE_SKIN : SKIN[s]
  const face = lure ? LURE_FACE : { ...COLD_FACE, skin }
  const dur = `${CYCLE[s] * 2}s`
  const art = useMemo(() => ({
    hair: s === 4 ? Array.from({ length: FALL_FRAMES + 1 }, (_, i) => fallingHair(i)) : framesOf(amp, (i) => backHair(i, amp)),
    near: framesOf(amp, (i) => frontLock(i, amp, [376, 80], [370, 190], 3)),
    far: framesOf(amp, (i) => frontLock(i, amp, [341, 72], [331, 168], 5)),
    hem: framesOf(amp, (i) => hem(i, amp)),
  }), [amp, s])
  const motion = { '--amp': amp, '--cycle': `${CYCLE[s]}s`, '--breath': lure ? 0.45 : BREATH[s] } as CSSProperties
  const wounds = (part: string) => WOUNDS.slice(0, s).flat().filter((w) => w.part === part).map((w) => (
    <g key={w.d}>
      <Crack d={w.d} />
      {w.ends.map(([x, y]) => <path key={x} className="yuki-ooze" d={`M${x} ${y}c.6 5 -.4 9 .4 14`} fill="none" stroke="#9FD2F2" strokeWidth={1.4} strokeLinecap="round" />)}
    </g>
  ))

  return (
    <DefsScope.Provider value={scope}>
      <svg ref={svg} className={`yuki s${s} ${s === 4 ? 'dead' : ''} ${lure ? 'lure' : ''} ${reveal ? 'reveal' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Yuki-onna com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('yuki-aura')}>
            <stop offset="0" stopColor="#BFE3FF" stopOpacity={0.5} />
            <stop offset=".55" stopColor="#8CC4F2" stopOpacity={0.14} />
            <stop offset="1" stopColor="#8CC4F2" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('yuki-cloth')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
            <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#4F6A8C" stopOpacity={0.32} />
          </linearGradient>
          <linearGradient id={def.id('yuki-sleeve')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#4F6A8C" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id={def.id('yuki-obi')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#DCE9F6" />
            <stop offset=".5" stopColor="#B4CBE3" />
            <stop offset="1" stopColor="#8CA8C8" />
          </linearGradient>
          <radialGradient id={def.id('yuki-puff')}>
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
            <stop offset=".6" stopColor="#BFDDF5" stopOpacity={0.4} />
            <stop offset="1" stopColor="#BFDDF5" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('yuki-glow')}>
            <stop offset="0" stopColor="#CFEFFF" stopOpacity={0.8} />
            <stop offset="1" stopColor="#7FC2F5" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('yuki-void')}>
            <stop offset="0" stopColor="#6FC4FF" />
            <stop offset=".35" stopColor="#1E3A66" />
            <stop offset="1" stopColor="#0B1428" />
          </radialGradient>
          <linearGradient id={def.id('yuki-gust')} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
            <stop offset=".6" stopColor="#CBEBFF" stopOpacity={0.4} />
            <stop offset="1" stopColor="#CBEBFF" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('yuki-water')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#A8D4F2" stopOpacity={0.8} />
            <stop offset="1" stopColor="#5E93C2" stopOpacity={0.6} />
          </linearGradient>
          <linearGradient id={def.id('yuki-drift')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#C9D9EA" />
          </linearGradient>
          <linearGradient id={def.id('yuki-ice')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F4FBFF" />
            <stop offset=".5" stopColor="#AFDDF8" />
            <stop offset="1" stopColor="#5E9FD0" />
          </linearGradient>
          {/* A barra se apaga em direção ao chão: opaca até a cintura das pernas, transparente nas tiras. */}
          <linearGradient id={def.id('yuki-fade')} gradientUnits="userSpaceOnUse" x1="0" y1="232" x2="0" y2="292">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </linearGradient>
          <mask id={def.id('yuki-hem-mask')} maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="330">
            <rect width="680" height="330" fill={def.url('yuki-fade')} />
          </mask>
          <filter id={def.id('yuki-soft-shadow')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <clipPath id={def.id('yuki-sleeve-clip')}><path d={s < 2 ? SLEEVE : SLEEVE_TORN} /></clipPath>
          {/* Derrotada, ela afunda: o que passa do chão não aparece. */}
          <clipPath id={def.id('yuki-ground')}><rect width="680" height="302" /></clipPath>
        </defs>

        <SnowPass s={s} lure={lure} event={event} />
        {!lure && <circle cx="362" cy="150" r="170" fill={def.url('yuki-aura')} opacity={AURA[s]} />}
        {/* Flocos espalhados pela altura toda, para o quadro parado (movimento reduzido) também parecer nevasca. */}
        {Array.from({ length: lure ? 18 : SNOW[s] }, (_, i) => {
          const y = noise(i + 210) * 290
          return (
            <circle
              key={i}
              className="yuki-snow"
              cx={num(40 + noise(i + 60) * 600)}
              cy={num(y)}
              r={num(0.8 + noise(i + 90) * 1.6)}
              fill="#E4EEF8"
              style={{ '--dx': `${num((noise(i + 120) - 0.3) * 50)}px`, '--from': `${num(-y - 10)}px`, '--to': `${num(300 - y)}px`, '--fall': `${num(5 + noise(i + 150) * 5)}s`, animationDelay: `${num(-noise(i + 180) * 10)}s` } as CSSProperties}
            />
          )
        })}

        <ellipse cx="372" cy="300" rx={lure ? 80 : 120} ry="6" fill="#161A20" opacity={0.25} filter={def.url('yuki-soft-shadow')} />
        {lure && FOOTPRINTS.map(([x, y], k) => <ellipse key={x} cx={x} cy={y} rx="5" ry="1.6" fill="#8FA6C0" opacity={0.6 - k * 0.06} />)}
        {/* As agulhas de gelo que a batalha quebra tombam sobre a base e ficam estilhaçadas no chão. */}
        {SPIKE_SPOTS.map((x, k) => {
          const broken = k >= SPIKES[s]
          return (
            <g key={x} transform={`translate(${x} 300)`}>
              <g className="yuki-spike" style={{ rotate: broken ? `${x < 340 ? -84 : 84}deg` : '0deg' }}>
                <path d={SPIKE} fill={def.url('yuki-ice')} stroke={ICE} strokeWidth={0.6} opacity={broken ? 0.75 : 0.95} />
                <path d={SPIKE_LIGHT} fill="#FFFFFF" opacity={0.45} />
              </g>
              {broken && <path className="yuki-splinters" d="M-20 -1l3 -2l1 3z M14 -1l4 -1l-1 2z M24 0l3 -2l1 2z M-30 0l2 -2l2 2z" fill="#DDF1FF" stroke={ICE} strokeWidth={0.4} />}
            </g>
          )
        })}

        {/* Uma poça embaixo de cada ponto que pinga, crescendo com as faixas; derrotada, uma poça grande se espalha. */}
        {!lure && DRIP_FROM.slice(0, s).map(([x], k) => (
          <ellipse key={k} className="yuki-puddle" cx={x} cy="300" rx={8 + (s - k) * 6} ry={1.8 + (s - k) * 0.5} fill={def.url('yuki-water')} />
        ))}
        {s === 4 && (
          <g>
            <ellipse className="yuki-pool" cx="300" cy="300" rx="130" ry="7" fill={def.url('yuki-water')} />
            <path className="yuki-pool" d="M210 299Q300 295 380 299" fill="none" stroke="#FFFFFF" strokeWidth={0.8} opacity={0.7} />
          </g>
        )}
        {!lure && CHUNKS.map(({ at: from, rest, turn, d }, k) => (
          <g key={k} transform={`translate(${rest[0]} ${rest[1]})`}>
            <path className="yuki-chunk" d={d} fill={def.url('yuki-ice')} stroke={ICE} strokeWidth={0.5}
              style={{ '--from': `${from[0] - rest[0]}px ${from[1] - rest[1]}px`, '--turn': `${turn}deg`, animationDelay: `${0.3 + k * 0.06}s` } as CSSProperties} />
          </g>
        ))}
        {PIECES.filter((p) => !lure && s >= p.from).map(({ rest, start, turn, kind }) => (
          <g key={kind} transform={`translate(${rest[0]} ${rest[1]})`}>
            <g className="yuki-piece" style={{ '--from': `${start[0] - rest[0]}px ${start[1] - rest[1]}px`, '--turn': `${turn}deg` } as CSSProperties}>
              {kind === 'pin' && <path d="M-14 -1L10 -2M10 -2l4 -4l1 5zM10 -2l4 3l-5 1z" fill="#E6F6FF" stroke="#6FA6D8" strokeWidth={1.2} strokeLinecap="round" />}
              {kind === 'scrap' && <path d={SCRAP} fill={kimono} stroke={EDGE} strokeWidth={0.6} />}
              {kind === 'chip' && <path d="M-6 -2L2 -4L6 1L1 4L-5 2Z" fill={skin} stroke="#8193AB" strokeWidth={0.6} />}
            </g>
          </g>
        ))}

        <g clipPath={def.url('yuki-ground')}>
          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
            <g className="yuki-pose" opacity={lure ? 1 : FADE[s]}>
              <g className="yuki-float">
                <g className="yuki-upper">
                  <g className="yuki-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                    <Hair frames={art.hair} dur={s === 4 ? '1.2s' : dur} fall={s === 4} />
                    <Hair frames={art.far} dur={dur} />
                  </g>
                  {!lure && <g className="yuki-far-sleeve">
                    <path d={SLEEVE_BACK} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                    <path d={SLEEVE_BACK} fill={def.url('yuki-sleeve')} />
                    <path d="M392 150C396 176 400 200 404 228M402 156C407 180 412 204 418 226" fill="none" stroke="#6E86A3" strokeWidth={0.8} opacity={0.4} />
                  </g>}
                </g>

                {lure ? (
                  <g>
                    <path d={LURE_SKIRT} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                    <path d={LURE_SKIRT} fill={def.url('yuki-cloth')} />
                    <path d={LURE_FOLDS} fill="none" stroke="#6E86A3" strokeWidth={0.9} opacity={0.45} />
                    <path d={LURE_FOLDS} fill="none" stroke="#FFFFFF" strokeWidth={1.4} opacity={0.6} transform="translate(3 0)" />
                    <g fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5}>
                      {YUKIWA_SPOTS.slice(0, 3).map(([x, y]) => <path key={x} d={YUKIWA} transform={`translate(${x} ${y + 20})`} />)}
                    </g>
                    {/* Pés calçados com waraji, afundando na neve. */}
                    <path d="M318 296C320 292 330 291 336 294L338 300H316Z M346 297C348 293 358 292 364 295L366 300H344Z" fill="#B49A72" stroke="#6E5A3E" strokeWidth={0.5} />
                    <path d="M300 300C330 294 420 294 452 300Z" fill={def.url('yuki-drift')} />
                  </g>
                ) : (
                  <g className="yuki-skirt" mask={def.url('yuki-hem-mask')}>
                    <path d={art.hem[0]} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5}>{flow(art.hem, dur)}</path>
                    <path d={art.hem[0]} fill={def.url('yuki-cloth')}>{flow(art.hem, dur)}</path>
                    <path d={FOLDS} fill="none" stroke="#6E86A3" strokeWidth={0.9} opacity={0.45} />
                    <path d={FOLDS} fill="none" stroke="#FFFFFF" strokeWidth={1.4} opacity={0.6} transform="translate(3 0)" />
                    <g fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5}>
                      {YUKIWA_SPOTS.slice(0, 3).map(([x, y]) => <path key={x} d={YUKIWA} transform={`translate(${x} ${y})`} />)}
                    </g>
                    {wounds('skirt')}
                  </g>
                )}
                {reveal && (
                  <g>
                    <path className="yuki-shed" d={LURE_SKIRT} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                    <circle className="yuki-flash" cx="300" cy="170" r="150" fill={def.url('yuki-glow')} />
                    {BURST.map(([cx, cy], k) => (
                      <circle key={k} className="yuki-burst" cx={cx} cy={cy} r="26" fill={def.url('yuki-puff')} style={{ animationDelay: `${k * 0.06}s` }} />
                    ))}
                  </g>
                )}

                <g className="yuki-upper">
                  <path className="yuki-skin" d={NECK} fill={skin} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.4} />
                  <path d="M344 112C350 116 358 117 364 112L364 124H343Z" fill="#56708F" opacity={0.22} />
                  <g fill="none" stroke="#56708F" strokeLinecap="round">
                    <path d={THROAT} strokeWidth={2.4} opacity={0.1} />
                    <path d={NECK_MUSCLES} strokeWidth={0.7} opacity={0.25} />
                    <path d={NECK_LIGHT} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.4} />
                  </g>
                  <path d={TORSO} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                  <path d={TORSO} fill={def.url('yuki-cloth')} />
                  <path d={UNDER_COLLAR} fill="#DCEAF7" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.5} />
                  <path d={COLLAR} fill="#FFFFFF" stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
                  <path d="M351 117C358 132 367 150 379 170" fill="none" stroke="#6E86A3" strokeWidth={0.8} opacity={0.5} />
                  <path d="M330 150C340 156 352 160 362 162M388 140C390 150 392 160 392 168" fill="none" stroke="#6E86A3" strokeWidth={0.7} opacity={0.35} />
                  <path d={YUKIWA} transform={`translate(${YUKIWA_SPOTS[4][0]} ${YUKIWA_SPOTS[4][1]})`} fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5} />
                  {wounds('torso')}
                  {s < 4 && <SnowRest flakes={SHOULDER_SNOW} />}
                  <path d={OBI} fill={def.url('yuki-obi')} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
                  <path d="M328 175C350 180 374 180 397 173M329 186C350 190 374 190 398 184" fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.6} />
                  <path d="M327 180C350 185 374 184 398 178" fill="none" stroke="#6D8DB5" strokeWidth={1.8} />
                  <path d={CRYSTAL} transform="translate(362 183) scale(.42)" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />

                  {lure && (
                    <g className="yuki-arm">
                      <path d={FAR_UPPER} fill={kimono} />
                      <path d={FAR_UPPER_EDGES} fill="none" stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                    </g>
                  )}
                  <g className={lure ? 'yuki-head yuki-plea' : 'yuki-head'} style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                    <g transform={HEAD}>
                      <Hair frames={art.near} dur={dur} />
                      {/* Rosto moe padrão; a expressão muda com a situação e, no golpe e no ataque, a reação cobre o rosto por um instante. */}
                      <Face shape={FACES[0]} palette={face} expression={MOOD[lure ? 5 : s]} id="yuki-face" />
                      {s < 4 && (
                        <g>
                          <g className="face-react face-hurt"><Face shape={FACES[0]} palette={face} expression="pain" id="yuki-hurt" /></g>
                          <g className="face-react face-shout"><Face shape={FACES[0]} palette={face} expression="shout" id="yuki-shout" /></g>
                        </g>
                      )}
                      {/* Isca: de tempos em tempos ela pisca, com frio. */}
                      {lure && <g className="yuki-blink"><Face shape={FACES[0]} palette={face} expression="plea" eyes="closed" id="yuki-blink" /></g>}
                      {s < 4 && <Frost lips={s < 3} />}
                      {wounds('head')}
                      {/* A 25% o caco do rosto se solta: por baixo da beleza, o vazio gelado com um brilho frio. */}
                      {s >= 3 && (
                        <g>
                          <path d={FACE_CHIP} fill={def.url('yuki-void')} />
                          <path d={FACE_CHIP} fill="none" stroke="#E6F6FF" strokeWidth={1.2} strokeLinejoin="round" />
                          <path d="M358.4 86.6L360.4 90M367.6 89.6L364.6 91.6" fill="none" stroke="#E6F6FF" strokeWidth={0.6} />
                        </g>
                      )}

                      <path d={CAP} fill={HAIR} />
                      <path d="M356 51Q350 58 345 66M360 51Q368 58 372 70M366 53Q376 62 380 78" fill="none" stroke="#7D90AE" strokeWidth={0.7} opacity={0.45} />
                      {s < 4 && <SnowRest flakes={HAIR_SNOW} />}
                      {s >= 3 && <path d="M358 62C356 74 359 86 358 98C357 104 354 108 352 112" fill="none" stroke={HAIR} strokeWidth={1.4} strokeLinecap="round" />}
                      {!lure && s < 2 && <path d={PIN} fill="#E6F6FF" stroke="#6FA6D8" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />}
                      {BREATH[s] > 0 && (
                        <g transform="translate(351 99)">
                          {[0, 1, 2, 3].map((k) => (
                            <circle key={k} className="yuki-breath" r="7" fill={def.url('yuki-puff')} style={{ animationDelay: `${-k * 0.6}s` }} />
                          ))}
                          {!lure && [0, 1, 2].map((k) => (
                            <circle key={k} className="yuki-sparkle" r="0.9" fill="#FFFFFF" style={{ animationDelay: `${-k * 0.8}s`, '--dy': `${(k - 1) * 8}px` } as CSSProperties} />
                          ))}
                        </g>
                      )}
                    </g>
                  </g>

                  <g className="yuki-arm">
                    <g transform={lure ? `translate(${HOLD} 0)` : HAND_FIT}>
                      <path className="yuki-skin" d={HAND} fill={skin} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
                      <Fingers tone="#8193AB" nail={s < 2 ? '#EEF4FA' : '#C9D8E8'} tip="#A9C6E6" />
                    </g>
                    <g transform={lure ? LURE_SLEEVE : undefined}>
                    <path d={s < 2 ? SLEEVE : SLEEVE_TORN} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                    <g clipPath={def.url('yuki-sleeve-clip')}>
                      <rect x="244" y="126" width="90" height="100" fill={def.url('yuki-sleeve')} />
                      <path d={SLEEVE_FOLDS} fill="none" stroke="#6E86A3" strokeWidth={0.8} opacity={0.4} />
                      <path d={YUKIWA} transform={`translate(${YUKIWA_SPOTS[3][0]} ${YUKIWA_SPOTS[3][1]})`} fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5} />
                    </g>
                    <path d="M254.9 137L250.3 157" stroke="#DCEAF7" strokeWidth={2.2} strokeLinecap="round" />
                    {wounds('arm')}
                    </g>
                    {/* O bebê enrolado no braço estendido; na revelação ele vira gelo e se parte. */}
                    {lure && (
                      <g className="yuki-baby" transform={`translate(${HOLD} 0)`}>
                        <path d={BUNDLE} fill="#34466E" stroke="#1E2A44" strokeWidth={0.7} />
                        <circle cx={HOOD[0]} cy={HOOD[1]} r="12.6" fill="#34466E" stroke="#1E2A44" strokeWidth={0.7} />
                        <path d={BUNDLE} fill="#34466E" />
                        <path d={KASURI} fill="none" stroke="#DCE6F4" strokeWidth={0.8} opacity={0.8} />
                        <path d={BUNDLE_FOLDS} fill="none" stroke="#6C80AE" strokeWidth={1} />
                        <path d="M276 125C280 134 281 146 278 157L284 156C287 146 286 134 282 126Z" fill="#C9506A" />
                        {/* A mãozinha escapa da manta. */}
                        <ellipse cx="264" cy="139" rx="2.8" ry="2.4" fill={LURE_SKIN} stroke="#B08878" strokeWidth={0.5} />
                        <path d="M262.6 138.4q1 .6 2.2 .2" fill="none" stroke="#B08878" strokeWidth={0.4} />
                        <circle cx={HOOD[0]} cy={HOOD[1]} r="10.2" fill="#F1E6D6" />
                        <circle cx={HOOD[0]} cy={HOOD[1] + 0.6} r="8.4" fill={LURE_SKIN} stroke="#C9A090" strokeWidth={0.5} />
                        {/* Deitado, o rosto segue o corpo: testa no capuz, boca para os pés. */}
                        <g transform={`rotate(-90 ${HOOD[0]} ${HOOD[1] + 0.6})`}>
                        <path d="M245.4 131.4Q248 128.6 250.8 130.6Q252.6 129.2 254.6 130.6" fill="none" stroke={HAIR} strokeWidth={1} strokeLinecap="round" />
                        <path d="M245 136.4q1.5 1.2 3 0M251.6 136.4q1.5 1.2 3 0" fill="none" stroke="#4A3A34" strokeWidth={0.8} strokeLinecap="round" />
                        <ellipse cx="245.2" cy="139.4" rx="2" ry="1.2" fill="#F2A0A4" opacity={0.6} />
                        <ellipse cx="254.8" cy="139.4" rx="2" ry="1.2" fill="#F2A0A4" opacity={0.6} />
                        <ellipse cx="250" cy="138.4" rx="0.7" ry="0.45" fill="#D9A592" />
                        <path d="M249 140.6q1 .8 2 0" fill="none" stroke="#B0706A" strokeWidth={0.7} strokeLinecap="round" />
                        </g>
                      </g>
                    )}
                    {lure && (
                      <g>
                        <g transform={`translate(${HOLD} 0)`}>
                          <path d={FAR_PALM} fill={LURE_SKIN} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
                          <path d={FAR_FINGERS} fill="none" stroke={EDGE} strokeOpacity={0.6} strokeWidth={3.4} strokeLinecap="round" />
                          <path d={FAR_FINGERS} fill="none" stroke={LURE_SKIN} strokeWidth={2.4} strokeLinecap="round" />
                        </g>
                        <path d={FAR_FOREARM} fill={kimono} />
                        <path d={FAR_FOREARM} fill={def.url('yuki-sleeve')} />
                        <path d={FAR_FOREARM_EDGES} fill="none" stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                        <path d={FAR_ARM_FOLDS} fill="none" stroke="#6E86A3" strokeWidth={0.8} opacity={0.4} />
                      </g>
                    )}
                    {reveal && (
                      <g className="yuki-frozen">
                        <path d={BUNDLE} fill={def.url('yuki-ice')} stroke={ICE} strokeWidth={0.8} />
                        <circle cx={HOOD[0]} cy={HOOD[1]} r="12.6" fill={def.url('yuki-ice')} stroke={ICE} strokeWidth={0.8} />
                        <path d="M246 126L254 140L248 152M254 140L270 136L282 146M270 136L266 124" fill="none" stroke="#FFFFFF" strokeWidth={1} />
                      </g>
                    )}
                  </g>
                </g>
                {!lure && s < 4 && DRIP_FROM.slice(0, s).map(([x, y], k) => (
                  <circle key={k} className="yuki-drop" cx={x} cy={y} r="1.6" fill="#BFE3FF" style={{ '--fall': `${298 - y}px`, animationDelay: `${k * 0.6}s` } as CSSProperties} />
                ))}
              </g>
            </g>

            <g className="yuki-gust">
              <path d="M246 134L92 92Q66 140 92 188L246 154Z" fill={def.url('yuki-gust')} />
              <path d="M236 140L120 116M236 146L104 142M236 150L118 170" fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />
            </g>
            <g className="yuki-shards" transform="translate(362 150)">
              {SHARDS.map(([dx, dy], k) => (
                <path key={k} d="M0 -4L2.4 1.6L-2.2 2.4Z" fill="#E6F6FF" stroke={ICE} strokeWidth={0.5} style={{ '--dx': `${dx * 1.6}px`, '--dy': `${dy * 1.6}px` } as CSSProperties} />
              ))}
            </g>
          </g>
        </g>

        {!lure && s < 4 && MIST.map(({ cx, cy, rx, delay }) => (
          <ellipse key={cx} className="yuki-mist" cx={cx} cy={cy} rx={rx} ry="14" fill={def.url('yuki-puff')} opacity={0.7} style={{ animationDelay: `${delay}s` }} />
        ))}
        {/* Derrotada, o vapor do degelo sobe do corpo. */}
        {s === 4 && [236, 290, 344].map((x, k) => (
          <path key={x} className="yuki-vapor" d={`M${x} 284c-6 -10 6 -18 0 -28c-6 -10 6 -18 0 -28`} fill="none" stroke="#E6F2FC" strokeWidth={3} strokeLinecap="round" style={{ animationDelay: `${1.4 + k * 0.9}s` }} />
        ))}

        {!lure && CRYSTAL_SPOTS.slice(0, CRYSTALS[s]).map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className="yuki-crystal" style={{ animationDelay: `${-i * 0.9}s` }}>
              <circle r="18" fill={def.url('yuki-glow')} opacity={0.6} />
              <path d={CRYSTAL} fill="none" stroke="#6FA6D8" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
              <path d={CRYSTAL} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" />
            </g>
          </g>
        ))}
      </svg>
    </DefsScope.Provider>
  )
}
