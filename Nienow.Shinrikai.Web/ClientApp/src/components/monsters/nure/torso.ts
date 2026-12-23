import { angleOf, dist, polar, type Pt } from '../../battle/art'
import { shoulderAt } from './arm'
import type { Side } from './clips'
import type { Mood } from './gestures'
import { clamp, disc, fix, p2, ramp, smooth, type Pen, type V3 } from './kin'
import type { Frame } from './strands'

/*
 * Tronco vivo da Nure-onna. O desenho parado (contorno, clavículas, trapézio, músculos do pescoço, costelas, ventre) é
 * deformado a cada quadro por um campo suave: o ombro sobe e entra quando o braço se ergue e avança quando ele se estica,
 * levando a clavícula e o trapézio; o peito enche com a respiração; e o alto do pescoço acompanha a cabeça.
 */

/** Um path de coordenadas absolutas partido em comandos e pontos, pronto para ser redesenhado noutra forma. */
type Cut = { cmd: string; points: Pt[] }[]
export function cut(d: string): Cut {
  let y = 0
  return [...d.matchAll(/([MLCQHZ])([^MLCQHZ]*)/g)].map(([, cmd, rest]) => {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    // Traço horizontal vira reta comum: deformado, ele pode deixar de ser horizontal.
    if (cmd === 'H') return { cmd: 'L', points: [[n[0], y] as Pt] }
    const points = Array.from({ length: n.length / 2 }, (_, i): Pt => [n[i * 2], n[i * 2 + 1]])
    if (points.length > 0) y = points[points.length - 1][1]
    return { cmd, points }
  })
}
export const redraw = (parts: Cut, warp: (p: Pt) => Pt) => parts.map(({ cmd, points }) => cmd + points.map((p) => p2(warp(p))).join(' ')).join('')

/** Tronco nu em três quartos, virado para a esquerda: ombro de cá baixo, cintura fina e o quadril virando serpente. */
const BODY = 'M353.2 110.6C352.8 116.8 345.6 119.6 339.4 123.8C336.6 125.8 334.4 128.4 333 131C331 135 331 139 332 143C333 150 334 157 335 164C336 172 338 179 338 186C337 194 335.5 200 335 206H390.5C389.5 200 387 194 386 186C386 179 388 172 389 164C390 157 391 150 392 143C393 139 393 135 391 131C389.6 128.4 387.4 125.8 384.6 123.8C378 119.6 370.2 116.8 369.2 110.6Z'
/**
 * Sai de sob o queixo, à esquerda, e desce inclinado até o meio das clavículas. Fino, com dois quintos da largura do rosto
 * de cima a baixo: só abre na base, para o trapézio dos dois lados.
 */
const NECK = 'M350.2 96C351.2 102 352.9 106.6 353.2 110.6C353.4 113.6 353.4 116.6 353 119.6H371C370 116.6 369.6 113.6 369.2 110.6C368.2 106 366.4 101 365 94Z'

const SHAPES = {
  'body.skin': BODY,
  // Aberto na cintura, onde a pele vira serpente sem borda.
  'body.edge': BODY.replace('H390.5', 'M390.5 206').slice(0, -1),
  neck: NECK,
  // Pescoço: os dois esternocleidomastóideos, de trás da orelha à fúrcula (o de lá salta, com o rosto virado para cá), a
  // luz na borda de cá, a sombra da mandíbula e a dobra da garganta.
  'neck.muscles': 'M364.2 99.6C365.4 105.6 365 112.4 362.8 119.6M352.8 104.6C354 109.6 356.6 114.6 360.2 119.6',
  'neck.light': 'M352 104.6C353.2 109.8 355.6 114.8 358.8 119.2',
  'neck.throat': 'M353 111.4C357.4 111.2 362.6 107 366 100.6',
  'neck.fold': 'M355.8 114.4C358 115.2 361.2 114.6 363.4 113',
  // Alças do biquíni: nascem sob a taça, sobem pelo colo e contornam a base do pescoço por trás, onde o recorte do corpo as
  // esconde.
  strap: 'M341.6 151L342 143C344.6 132.6 348 122 351 112.6M382.4 151L382 143C379.4 132.6 375 122 372 112.6',
  // Ombros: o trapézio caindo do pescoço e a ponta da clavícula (acrômio).
  trapezius: 'M352.8 113.8C349 119.2 341.4 123 335.8 128.4M370.4 113.8C374.2 119.2 382.2 123 388 128.4',
  acromion: 'M334.6 127.4Q336.4 125.6 338.6 126.6M385.6 126.4Q388 125.4 389.8 127.6',
  // Clavículas em volume: o osso, a luz em cima dele e a cova de sombra logo abaixo.
  clavicle: 'M336 129C342 131 348 129 353 125M371 125C376 129 382 131 388 129',
  'clavicle.light': 'M337 127.6C342 129.6 348 127.6 352.6 123.8M371.4 123.8C376 127.6 382 129.6 387.6 127.6',
  'clavicle.hollow': 'M337.4 131.2C342.4 133.2 348.4 131.2 353 127.4M371 127.4C375.6 131.2 381.6 133.2 387.2 131.2',
  // Costelas: só as últimas, de leve; abrem com o ar.
  ribs: 'M336.8 180.4C338.8 181.4 341 181.8 343.2 181.4M337.6 184.4C339.6 185.2 341.6 185.4 343.6 185M387.2 180.4C385.2 181.4 383 181.8 380.8 181.4M386.4 184.4C384.4 185.2 382.4 185.4 380.4 185',
  // Os oblíquos que afinam a cintura, a luz do baixo-ventre e a dobra macia embaixo dela.
  obliques: 'M339.4 180C341 185 342.6 190 343.6 195M384.6 180C383 185 381.4 190 380.4 195',
  'belly.light': 'M352.4 189.6C357.6 193.4 368.6 193.4 375.8 189.6',
  'belly.fold': 'M350 197.4C358 201 370 201 378 197.4',
  // Borda de cá, por dentro, onde bate a luz quente da lanterna.
  rim: 'M333 131C331 135 331 139 332 143C333 150 334 157 335 164C336 172 338 179 338 186C337 194 335.5 200 335 206',
} as const
const CUTS = Object.entries(SHAPES).map(([key, d]) => [key, cut(d)] as const)

const NECK_PIVOT: Pt = [354, 116]
const BREATH = [3.2, 2.9, 2.4, 1.9, 1.9]
const DEPTH = [0.8, 0.9, 1.25, 1.6, 0]
/** Ar no peito, de 0 a 1: ofega mais depressa e mais fundo a cada faixa; derrotada, não respira. */
const breathing = ({ s, lure }: Mood, t: number) => {
  const phase = (t / (lure ? 3.4 : BREATH[s])) % 1
  // Enche em dois quintos do tempo, solta no resto e para um instante vazio.
  return (lure ? 0.7 : DEPTH[s]) * (phase < 0.4 ? ramp(phase, 0, 0.4) : 1 - ramp(phase, 0.4, 0.92))
}

/** Peso do ombro num ponto do tronco: inteiro na ponta da clavícula, nada no esterno nem na cintura. */
const pull = (side: Side, [x, y]: Pt) => (side === 'near' ? ramp(-x, -357, -335) : ramp(x, 366, 389)) * Math.exp(-(((y - 130) / 24) ** 2))

function warpOf(shrugs: Record<Side, Pt>, air: number, head: number) {
  const { near, far } = shrugs
  return (p: Pt): Pt => {
    const [n, f] = [pull('near', p), pull('far', p)]
    const chest = ramp(p[1], 112, 134) * (1 - ramp(p[1], 168, 192))
    let q: Pt = [p[0] + near[0] * n + far[0] * f + (p[0] - 362) * 0.022 * air * chest, p[1] + near[1] * n + far[1] * f - 0.9 * air * (1 - ramp(p[1], 130, 176)) * ramp(p[1], 104, 122)]
    // O alto do pescoço vai com a cabeça; a base fica com os ombros.
    const high = 1 - ramp(p[1], 95, 116)
    if (high > 0) {
      const d = dist(NECK_PIVOT, q)
      const [dx, dy] = polar(d, angleOf(NECK_PIVOT, q) + head * high)
      q = [NECK_PIVOT[0] + dx, NECK_PIVOT[1] + dy]
    }
    return q
  }
}

/** Dobra da axila e a sombra dela, que só existem com o braço erguido: a pele estica do peito para o braço. */
function armpit(side: Side, [sx, sy]: V3, lift: number) {
  const out = side === 'near' ? -1 : 1
  const at = (x: number, y: number): Pt => [sx + out * x, sy + y]
  const fold: Pt[] = [at(-2, 14 - 2 * lift), at(1.4, 9 - 2 * lift), at(5, 6.6)]
  const deep: Pt[] = [at(-3.4, 17), at(-0.6, 11), at(2.4, 8.4)]
  return `M${p2(fold[0])}${smooth(fold)}M${p2(deep[0])}${smooth(deep)}`
}

/** Pinta o tronco e devolve a deformação dele, para a roupa de outra mulher acompanhar os mesmos ombros. */
export function drawTorso(ink: Pen, mood: Mood, t: number, frame: Frame, shrugs: Record<Side, Pt>) {
  const air = breathing(mood, t)
  const warp = warpOf(shrugs, air, frame.head)
  CUTS.forEach(([key, parts]) => ink.d(key, redraw(parts, warp)))
  // Tendões do pescoço saltam quando a cabeça gira ou quando ela puxa o ar com força.
  ink.fade('neck.muscles', 0.28 + 0.03 * Math.abs(frame.head) + 0.1 * air)
  ink.fade('ribs', 0.14 + 0.16 * air)
  for (const side of ['near', 'far'] as const) {
    const s = shrugs[side]
    const lift = clamp(-s[1] / 6.4)
    const at = shoulderAt(side, s)
    ink.d(`armpit.${side}`, lift > 0.05 ? armpit(side, at, lift) : '')
    ink.fade(`armpit.${side}`, 0.5 * lift)
    // Água empoçada na cova da clavícula: escorre quando o ombro sobe.
    const [x, y] = side === 'near' ? [343.6, 129.8] : [380.4, 129.8]
    const [px, py] = warp([x, y])
    ink.move(`pool.${side}`, `translate(${fix(px - x)} ${fix(py - y)})`)
    ink.fade(`pool.${side}`, 1 - 0.75 * lift)
  }
  const [cx, cy] = shoulderAt('near', shrugs.near)
  ink.d('shoulder.near', disc(cx, cy + 0.9, 6.2))
  return warp
}
