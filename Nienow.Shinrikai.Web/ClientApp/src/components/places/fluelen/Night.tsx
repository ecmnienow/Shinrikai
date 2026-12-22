import type { CSSProperties } from 'react'
import { noise, num, pt, useDef, type Pt } from '../../battle/art'
import { GLOW, NightLights, NightTint, starField, twinkle, type Pool } from '../night'
import { DIR } from './draw'
import { FrontShade } from './Front'
import { H, inLake, PEAK, ROAD, scale, track, TRACK_NEAR, W, WATER, type Season } from './layout'
import { ShipLights } from './Ship'
import { TrainLights } from './Train'

/**
 * Noite de Flüelen (as camadas são as de ../night). O trem e o vapor seguem passando, escurecidos pela tinta, com as luzes deles por cima; acendem:
 * - as janelas acesas das casas da vila e dos hotéis do cais, nas mesmas fachadas da Village e da Front, menos as que a
 *   copa do primeiro plano tapa; algumas com a luz azulada da televisão;
 * - a igreja velha iluminada de baixo, com o relógio aceso;
 * - a estação: as lâmpadas da plataforma, o abrigo e o sinal verde de saída;
 * - os postes da estrada, com os carros que passam (faróis brancos vindo, lanternas vermelhas indo);
 * - o calçadão e o galpão do cais, com as luzes compridas e trêmulas na água, e as lanternas de topo dos veleiros;
 * - do outro lado: a estrada de Seedorf nas galerias, Isleten, Altdorf com a igreja de São Martinho e a autoestrada;
 * - a lua sobre o lago, com a estrada de luz na água e o brilho frio na neve dos cumes;
 * - o céu da estação: Leão e a Ursa Maior na primavera, o Triângulo de Verão e a Via Láctea no verão, Pégaso e
 *   Cassiopeia no outono; no inverno o teto fechado não deixa ver estrela e devolve o clarão laranja das vilas;
 * - os vaga-lumes de junho e julho no gramado da orla e os morcegos caçando em volta dos postes;
 * - os sinais de bloco da linha, as luzes vermelha e verde da entrada do porto e o pisca de um avião no céu limpo;
 * - no inverno, o Advento: a estrela nas janelas, o cordão de lâmpadas no calçadão e o abeto aceso no pontão.
 */
const vars = (o: Record<string, string | number>) => o as CSSProperties
const dots = (list: Pt[]) => list.map((p) => `M${pt(p)}h.01`).join('')
const rect = ([x, y]: Pt, w: number, h: number) => `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`

/* ------------------------------------------------------------- Casas ------------------------------------------------------------- */

/*
 * Fachadas das casas (canto da frente, largura, fundo, altura, andares), copiadas da Village (cais) e da Front (vila de
 * cá), e as janelas na mesma grade de HouseBox: n vãos por andar, a partir do soco.
 */
type Facade = [Pt, number, number, number, number]
const FACADES: Facade[] = [
  [[196, 404], 30, 34, 26, 3], [[232, 400], 24, 28, 22, 3], [[262, 398], 34, 30, 30, 4], [[302, 396], 22, 24, 18, 2],
  [[330, 392], 26, 22, 16, 2], [[214, 374], 26, 22, 18, 2], [[248, 372], 18, 18, 13, 2], [[276, 370], 22, 20, 14, 2],
  [[306, 368], 20, 16, 12, 2], [[348, 366], 22, 16, 11, 2], [[388, 368], 18, 14, 10, 2],
  [[0, 446], 46, 40, 48, 5], [[52, 432], 30, 30, 30, 3], [[86, 420], 24, 26, 22, 2], [[40, 404], 22, 20, 18, 2],
  [[66, 396], 24, 22, 16, 2], [[0, 398], 30, 24, 22, 2], [[96, 392], 16, 16, 12, 2], [[0, 520], 40, 46, 40, 3],
  [[60, 488], 34, 34, 30, 3],
]
type Pane = { c: Pt; w: number; h: number; side: boolean; k: number }
const panes = ([p, w, d, h, rows]: Facade, f: number): Pane[] => {
  const socle = Math.min(2.4, h * 0.1)
  const fh = (h - socle) / rows
  const grid = (o: Pt, axis: Pt, len: number, side: boolean) => {
    const n = Math.max(2, Math.round(len / 7))
    const ww = Math.min((len / n) * 0.42, fh * 0.42)
    return Array.from({ length: rows * n }, (_, k): Pane => {
      const [r, i] = [Math.floor(k / n), k % n]
      const u = (len * (i + 0.5)) / n
      return { c: [o[0] + axis[0] * u, o[1] + axis[1] * u - socle - fh * (r + 0.24)], w: ww, h: fh * 0.52, side, k: f * 100 + k + (side ? 50 : 0) }
    })
  }
  return [...grid(p, [1, 0], w, false), ...grid(p, DIR, d, true)]
}
// Copas do primeiro plano que tapam as casas de cá: o abeto grande da esquerda e as duas folhosas de baixo.
const hidden = ([x, y]: Pt) =>
  (y > 360 && Math.abs(x - 30) < 34 + (y - 360) * 0.34) || Math.hypot(x - 196, (y - 560) * 1.1) < 66 || Math.hypot(x - 110, y - 640) < 54
// Uma parte das janelas acesa; poucas com a luz fria e trêmula da televisão.
const LIT = FACADES.flatMap(panes).filter((w) => !hidden(w.c) && noise(w.k + 11000) < 0.58)
const WARM = LIT.filter((w) => noise(w.k + 11001) > 0.12)
const TV = LIT.filter((w) => noise(w.k + 11001) <= 0.12)
// Vidraça: retângulo do vão (a lateral, na sombra, sai como um traço mais estreito, de lado com a linha).
const glass = (list: Pane[]) => list.map(({ c, w, h, side }) => (side
  ? `M${pt([c[0] - DIR[0] * w * 0.5, c[1] - DIR[1] * w * 0.5])}l${num(DIR[0] * w)} ${num(DIR[1] * w)}v${num(-h)}l${num(-DIR[0] * w)} ${num(-DIR[1] * w)}Z`
  : rect([c[0] - w / 2, c[1] - h], w, h))).join('')

/* ------------------------------------------------------------ Vila e linha ------------------------------------------------------------ */

const CHURCH: Pt = [135, 436]
const STATION_Q = 1040
// Lâmpadas da plataforma, a cada tanto, do lado do lago.
const PLATFORM = [950, 1000, 1050, 1100, 1150, 1200].map((q) => track(q, 4.8, 4.2))
// Postes da estrada (do lado de fora) e o cone de luz no asfalto.
const STREET = [60, 200, 340, 480, 620, 760, 900, 1040].map((q) => ({ q, top: track(q, ROAD[0] - 2, 6), foot: track(q, (ROAD[0] + ROAD[1]) / 2) }))
// Calçadão e cais: os lampiões da orla, o pontão e o mastro.
const PROMENADE: Pt[] = [[552, 459], [636, 511], [719, 568], [790, 620]]
const PIER: Pt[] = [[490, 408], [520, 408], [548, 408], [557, 392]]
// Lanternas de topo dos veleiros do pontão e do fundo do braço do porto.
const MASTHEADS: Pt[] = [[457, 398], [533, 424], [559, 418], [572, 420], [552, 432], [580, 428]]

/*
 * Reflexo de uma luz na água: traços horizontais que descem do pé dela, mais longos e espaçados para cá, e trêmulos.
 * O brilho de uma luz na margem de lá é curto (a água a espelha logo embaixo).
 */
const streak = ([x, y]: Pt, len: number, w: number, seed: number) =>
  Array.from({ length: Math.round(len / 3) }, (_, i) => {
    const t = i / Math.max(1, Math.round(len / 3) - 1)
    const l = w * (0.6 + noise(seed + i) * 0.8) * (1 - t * 0.5)
    const yy = y + 2 + t * len
    return inLake([x, yy]) ? `M${num(x - l / 2 + (noise(seed + i + 40) - 0.5) * 2)} ${num(yy)}h${num(l)}` : ''
  }).join('')
const QUAY_STREAKS = [...PROMENADE.map((p): [Pt, number] => [[p[0] + 6, p[1] + 10], 46]), ...PIER.map((p): [Pt, number] => [[p[0], p[1] + 14], 60])]
  .map(([p, l], i) => streak(p, l, 3.4, 12000 + i * 30)).join('')

/* -------------------------------------------------------- Margem de lá e vale -------------------------------------------------------- */

// Estrada de Seedorf: os postes de sódio ao longo da água, com os vãos das galerias mais claros.
const SEEDORF_ROAD = Array.from({ length: 28 }, (_, i): Pt => [574 + i * 25 + noise(i + 12100) * 6, WATER - 3 - noise(i + 12101) * 1.5])
const GALLERIES = [[880, 960], [1060, 1110], [1170, 1230]]
const ISLETEN: Pt[] = Array.from({ length: 20 }, (_, k): Pt => [560 + noise(k + 12200) * 170, WATER - 4 - noise(k + 12201) * 7])
const FAR_STREAKS = [...SEEDORF_ROAD.filter((_, i) => i % 2 === 0), ...ISLETEN.filter((_, i) => i % 3 === 0)].map((p, i) => streak([p[0], WATER], 12, 2.2, 12300 + i * 20)).join('')
// Altdorf: janelas e ruas mais densas no centro; a autoestrada na planície e os carros nela.
const ALTDORF: Pt[] = Array.from({ length: 170 }, (_, k): Pt => {
  const t = noise(k + 12400) ** 0.8
  return [60 + t * 400, 312 + (t * 400 / 420) * 26 + noise(k + 12401) * 18]
})
const A2: Pt[] = Array.from({ length: 22 }, (_, i): Pt => [20 + i * 22, 352 - i * 0.9])
const BUERGLEN: Pt[] = Array.from({ length: 22 }, (_, k): Pt => [30 + noise(k + 12500) * 120, 276 + noise(k + 12501) * 16])
const ST_MARTIN: Pt = [263, 304]
// Uma janela acesa na cabana da pastagem alta (o vaqueiro ainda está lá até o fim do verão).
const ALP: Pt = [1049, 221]

/* -------------------------------------------------------------- Céu -------------------------------------------------------------- */

// Lua sobre o lago, para a estrada de luz cair na água; o céu livre é o mesmo de antes (acima das cristas).
const MOON: Pt = [1010, 62]
const clear = ([x, y]: Pt) => y < (x < 560 ? 176 : x < 980 ? Math.max(40, 60 + Math.abs(x - PEAK[0]) * 0.5) : 120)
const STARS = starField(7800, [0, 1280], 200, clear)
const MOON_ROAD = Array.from({ length: 34 }, (_, i) => {
  const t = i / 33
  const y = WATER + 6 + t ** 1.3 * 250
  const l = (4 + t * 26) * (0.5 + noise(i + 12600) * 0.9)
  return `M${num(MOON[0] - l / 2 + (noise(i + 12601) - 0.5) * (8 + t * 30))} ${num(y)}h${num(l)}`
}).join('')
// Força da estrada de luz por estação: a cheia do outono é a mais clara; no inverno a lua mal passa do teto.
const MOON_ROAD_O = [0.3, 0.4, 0.5, 0.08]

/*
 * Constelações da estação, na hora em que a noite cai: cada estrela com o brilho (raio do ponto). Coordenadas em graus
 * aproximados (x para a direita, y para baixo) postas na tela com o centro e a escala de cada uma.
 */
type Constellation = { at: Pt; k: number; stars: [number, number, number][] }
const SKY_STARS: Constellation[][] = [
  [
    // Leão: a foice com Régulo embaixo e o triângulo de Denébola.
    { at: [120, 70], k: 3.2, stars: [[9, 8, 2.4], [9, 2, 1.4], [6, -3, 1.6], [7, -8, 1.2], [11, -10, 1.4], [14, -7, 1.1], [22, 0, 1.4], [30, 3, 1.8], [22, 5, 1.2]] },
    // Ursa Maior: o Grande Carro, alto, de cabeça para baixo no começo da noite de primavera.
    { at: [360, 30], k: 3, stars: [[0, 0, 1.7], [9, 2, 1.7], [17, 0, 1.6], [24, 4, 1.3], [25, 12, 1.6], [36, 14, 1.7], [37, 5, 1.6]] },
  ],
  [
    // Triângulo de Verão: Vega, Deneb e Altair, com a Lira junto de Vega e o Cisne em cruz por Deneb.
    { at: [160, 30], k: 3.4, stars: [[0, 0, 2.6], [2, 4, 1], [4, 4, 1], [3, 7, 1], [32, -2, 2.1], [28, 6, 1.4], [24, 14, 1.2], [36, 8, 1.2], [20, 8, 1.1], [16, 38, 2.2], [14, 36, 1.1], [18, 40, 1.1]] },
    // Arcturo, alaranjado, a oeste.
    { at: [460, 120], k: 1, stars: [[0, 0, 2.3]] },
  ],
  [
    // Pégaso: o grande quadrado, com Andrômeda saindo de um canto.
    { at: [1040, 30], k: 3, stars: [[0, 0, 1.7], [18, 1, 1.7], [18, 17, 1.6], [0, 16, 1.7], [-7, -6, 1.4], [-13, -10, 1.6], [-20, -12, 1.2]] },
    // Cassiopeia: o W, alto, ao norte.
    { at: [300, 30], k: 3, stars: [[0, 6, 1.5], [6, 0, 1.6], [12, 5, 1.7], [18, -1, 1.5], [25, 3, 1.4]] },
    // O Triângulo de Verão ainda no oeste.
    { at: [80, 60], k: 2.4, stars: [[0, 0, 2.2], [26, -8, 1.8], [14, 30, 1.9]] },
  ],
  [],
]
const skyStars = (s: Season, big: boolean) => SKY_STARS[s].flatMap(({ at, k, stars }) => stars
  .map(([x, y, r]): [Pt, number] => [[at[0] + x * k, at[1] + y * k], r])
  .filter(([p, r]) => clear(p) && r >= 1.8 === big))
// Via Láctea do verão: a faixa leitosa que passa pelo Cisne e desce para o sul, sobre as cristas da esquerda.
const MILKY: [number, number, number, number, number][] = Array.from({ length: 9 }, (_, i) => [110 + i * 28 + (noise(i + 12691) - 0.5) * 40, -40 + i * 30, 80, 50 + noise(i + 12690) * 30, 46])
const MILKY_DUST = Array.from({ length: 220 }, (_, i): Pt => {
  const t = noise(i + 12700)
  return [130 + t * 190 + (noise(i + 12701) - 0.5) * 110, -40 + t * 220]
}).filter(clear)
// Neve dos cumes ao luar: o brilho frio do lado da lua (a face leste do Gitschen e as cristas da direita).
const SNOW_GLOW = [0.35, 0.08, 0.3, 0.12]
// Clarão laranja das vilas na base das nuvens de inverno.
const SKYGLOW = [0, 0, 0, 0.35]

/* ---------------------------------------------------------- Linha e porto ---------------------------------------------------------- */

// Sinais de bloco entre a estrada e a linha: o da frente verde (a via livre), o do fundo vermelho (o trem acabou de passar).
const BLOCKS = [
  { at: track(260, -3.2, 4.4), k: scale(260), tone: '#5AFF8A' },
  { at: track(760, -3.2, 4.4), k: scale(760), tone: '#FF4A3A' },
]
// Entrada do porto: o farolete vermelho na ponta do molhe e o verde do outro lado, com o reflexo longo na água.
const HARBOUR: [Pt, string][] = [[[448, 404], '#FF4A3A'], [[480, 388], '#5AFF8A']]
const HARBOUR_STREAKS = HARBOUR.map(([p], i) => streak([p[0], p[1] + 4], 30, 2.4, 13100 + i * 40))

/* ------------------------------------------------------------- Advento ------------------------------------------------------------- */

// Cordão de lâmpadas pendurado sob o beiral do galpão do cais, em barriga; as lâmpadas piscam em três grupos.
const GARLAND = PIER.slice(0, 3).flatMap((a, i, list) => {
  const b = list[i + 1]
  if (b == null) return []
  return Array.from({ length: 7 }, (_, k): Pt => {
    const u = (k + 0.5) / 7
    return [a[0] + (b[0] - a[0]) * u, a[1] - 4 + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * 4]
  })
})
const GARLAND_WIRE = PIER.slice(0, 3).map((a, i, list) => {
  const b = list[i + 1]
  return b == null ? '' : `M${pt([a[0], a[1] - 4])}Q${pt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4])} ${pt([b[0], b[1] - 4])}`
}).join('')
// O abeto de Natal no pontão: as luzes em espiral, de baixo para cima, e a estrela no topo.
const XMAS: Pt = [516, 392]
const XMAS_LIGHTS = Array.from({ length: 22 }, (_, i): Pt => {
  const u = i / 21
  return [XMAS[0] + Math.sin(u * Math.PI * 7) * (1 - u) * 6, XMAS[1] - u * 18]
})
// Estrela do Advento (Adventsstern) em algumas janelas das casas.
const STAR = (c: Pt, r: number) => Array.from({ length: 10 }, (_, k) => {
  const [a, l] = [(k * Math.PI) / 5 - Math.PI / 2, k % 2 ? r * 0.4 : r]
  return `${k ? 'L' : 'M'}${pt([c[0] + Math.cos(a) * l, c[1] + Math.sin(a) * l])}`
}).join('') + 'Z'

/* ------------------------------------------------------------ Morcegos ------------------------------------------------------------ */

// Morcego-anão (Zwergfledermaus) visto de baixo: as asas de membrana com os dedos, que batem rápido. Caça em volta dos postes.
const BAT = 'M0 -0.6C-1.4 -2.4 -3.4 -3 -5 -2.4L-4.2 -1.4L-5 -0.4L-3.4 0L-2 0.4L0 0.6L2 0.4L3.4 0L5 -0.4L4.2 -1.4L5 -2.4C3.4 -3 1.4 -2.4 0 -0.6Z'
const BATS = [1, 3, 5].map((i) => ({ c: STREET[i].top, dur: 2.6 + i * 0.3, lag: i * 0.7 }))

/* ------------------------------------------------------------- Carros ------------------------------------------------------------- */

/*
 * Carros na estrada: os que vêm têm os dois faróis e o facho no asfalto à frente; os que vão, as lanternas vermelhas.
 * A volta (fl-night-drive) leva de from a to crescendo de k0 a k1, acelerando quando vem (perto anda mais na tela).
 */
type Drive = { from: Pt; to: Pt; k0: number; k1: number; dur: number; lag: number; coming: boolean }
const lane = (side: number, coming: boolean, dur: number, lag: number): Drive => {
  const [far, near] = [track(1100, side), track(TRACK_NEAR - 20, side)]
  const [kf, kn] = [scale(1100), scale(TRACK_NEAR - 20)]
  return coming ? { from: far, to: near, k0: kf, k1: kn, dur, lag, coming } : { from: near, to: far, k0: kn, k1: kf, dur, lag, coming }
}
const CARS: Drive[] = [lane(ROAD[0] + 1.6, true, 9, 0), lane(ROAD[1] - 1.6, false, 11, 4), lane(ROAD[0] + 1.6, true, 9, 13)]
const MOTORWAY = [0, 1, 2, 3].map((i) => ({ from: [i % 2 ? 480 : -20, 352] as Pt, to: [i % 2 ? -20 : 480, 352] as Pt, dur: 14 + i * 3, lag: i * 5, red: i % 2 === 1 }))

function Car({ d }: { d: Drive }) {
  const def = useDef()
  return (
    <g className="fl-night-drive" style={vars({ '--from': `${num(d.from[0])}px ${num(d.from[1])}px`, '--to': `${num(d.to[0])}px ${num(d.to[1])}px`, '--k0': d.k0.toFixed(3), '--k1': d.k1.toFixed(3), animationDuration: `${d.dur}s`, animationDelay: `${-d.lag}s`, animationTimingFunction: d.coming ? 'cubic-bezier(0.5, 0, 0.9, 0.6)' : 'cubic-bezier(0.1, 0.4, 0.5, 1)' })}>
      {d.coming ? (
        <g>
          <path d="M-2 -1L-16 16L22 16L4 -1Z" fill={def.url('fl-night-beam')} opacity={0.5} />
          <circle cx="-2.6" cy="-2" r="5" fill={def.url(GLOW)} />
          <circle cx="2.6" cy="-2" r="5" fill={def.url(GLOW)} />
          <path d="M-2.6 -2h.01M2.6 -2h.01" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle r="4" cy="-2" fill="#FF3020" opacity={0.25} />
          <path d="M-2.4 -2h.01M2.4 -2h.01" stroke="#FF4030" strokeWidth={1.6} strokeLinecap="round" />
        </g>
      )}
    </g>
  )
}

/* ----------------------------------------------------------- Vaga-lumes ----------------------------------------------------------- */

// Vaga-lumes (Glühwürmchen) piscando no gramado da orla e sob as árvores, só nas noites de verão.
const FIREFLIES = Array.from({ length: 60 }, (_, i): Pt => [180 + noise(i + 12800) * 600, 440 + noise(i + 12801) * 220])
  .filter((p) => !inLake(p) && !hidden(p)).slice(0, 26)

/* -------------------------------------------------------------- Tinta -------------------------------------------------------------- */

const POOLS: Pool[] = [
  [[100, 430], 120, 70, 0.55],
  [[280, 384], 120, 38, 0.6],
  [CHURCH, 26, 80, 0.7],
  [track(STATION_Q, 6), 70, 26, 0.6],
  [[514, 404], 44, 24, 0.65],
  ...STREET.map(({ foot, q }): Pool => [foot, 30 * scale(q), 12 * scale(q), 0.45]),
  ...PROMENADE.map((p): Pool => [[p[0] + 4, p[1] + 14], 22, 9, 0.4]),
]
export const Tint = () => <NightTint pools={POOLS} sky={WATER - 60} />

/* -------------------------------------------------------------- Luzes -------------------------------------------------------------- */

const LAMPS: Pt[] = [...STREET.map(({ top }) => top), ...PROMENADE, ...PIER, ...PLATFORM]
const INK = ['#FFD9A0', '#FFF2D8', '#FFC27A']

export function Lights({ s }: { s: Season }) {
  const def = useDef()
  const [station, signal] = [track(STATION_Q, 6.6), track(900, 2.6, 4.75)]
  return (
    <NightLights s={s} moon={MOON} stars={STARS} lamps={LAMPS}>
      <defs>
        <linearGradient id={def.id('fl-night-beam')} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#FFF4D8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFF4D8" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={def.id('fl-night-soft')}>
          <stop offset="0" stopColor="#E4ECFF" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fl-night-skyglow')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#E89A5A" stopOpacity="0.6" />
          <stop offset="1" stopColor="#E89A5A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={def.id('fl-night-flood')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFE6B8" stopOpacity="0.6" />
          <stop offset="1" stopColor="#FFE6B8" stopOpacity="0" />
        </linearGradient>
        <mask id={def.id('fl-night-front')} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <rect width={W} height={H} fill="#FFFFFF" />
          <FrontShade s={s} />
        </mask>
      </defs>
      {/* As luzes do vapor e do trem, no mesmo percurso dos corpos, que a tinta da noite escurece na camada deles. */}
      <g mask={def.url('fl-night-front')}>
        <ShipLights />
        <TrainLights s={s} />
      </g>

      {/* Céu: Via Láctea no verão, as constelações da estação e o clarão das vilas nas nuvens de inverno. */}
      {s === 1 && (
        <g opacity={0.5}>
          {MILKY.map(([x, y, rx, ry, a], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${a} ${x} ${y})`} fill={def.url('fl-night-soft')} opacity={0.1} />)}
          <path d={dots(MILKY_DUST)} stroke="#E8ECFF" strokeWidth={0.8} opacity={0.7} />
        </g>
      )}
      <path d={skyStars(s, false).map(([p]) => `M${pt(p)}h.01`).join('')} stroke="#F4F6FF" strokeWidth={1.8} strokeLinecap="round" opacity={0.95} />
      <g className="place-night-twinkle" style={twinkle(1, 5)}>
        <path d={skyStars(s, true).map(([p]) => `M${pt(p)}h.01`).join('')} stroke="#FFFFFF" strokeWidth={2.8} strokeLinecap="round" />
      </g>
      {s === 1 && <path d={`M${pt([460, 120])}h.01`} stroke="#FFC890" strokeWidth={2.6} strokeLinecap="round" />}
      {SKYGLOW[s] > 0 && <ellipse cx="200" cy="290" rx="340" ry="130" fill={def.url('fl-night-skyglow')} opacity={SKYGLOW[s]} />}

      {/* Luar na neve dos cumes e a estrada de luz da lua no lago. */}
      <ellipse cx={PEAK[0] + 40} cy={PEAK[1] + 60} rx="90" ry="70" fill={def.url('fl-night-soft')} opacity={SNOW_GLOW[s] * 0.5} />
      <ellipse cx="1120" cy="150" rx="170" ry="26" fill={def.url('fl-night-soft')} opacity={SNOW_GLOW[s] * 0.35} />
      <g opacity={MOON_ROAD_O[s]}><path className="place-night-twinkle" style={twinkle(0, 2.6)} d={MOON_ROAD} stroke="#F2F0E0" strokeWidth={1} strokeLinecap="round" /></g>

      {/* Margem de lá: Altdorf, Bürglen, a autoestrada, a estrada de Seedorf com as galerias, Isleten e os reflexos. */}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <path d={dots(ALTDORF.filter((_, i) => i % 3 === k))} stroke={INK[k]} strokeWidth={1.2} opacity={0.85} />
          <path className={k ? 'place-night-twinkle' : undefined} style={twinkle(k, 6 + k)} d={dots(ISLETEN.filter((_, i) => i % 3 === k))} stroke={INK[k]} strokeWidth={1.3} />
        </g>
      ))}
      <path d={dots(BUERGLEN)} stroke="#FFD9A0" strokeWidth={1} opacity={0.7} />
      <path d={dots(A2)} stroke="#FFB45A" strokeWidth={1.1} opacity={0.8} />
      {MOTORWAY.map((c, i) => (
        <g key={i} className="fl-sky-cross" style={vars({ '--from': `${c.from[0]}px ${c.from[1]}px`, '--to': `${c.to[0]}px ${c.to[1]}px`, animationDuration: `${c.dur}s`, animationDelay: `${-c.lag}s` })}>
          <path d="M0 0h.01" stroke={c.red ? '#FF5040' : '#FFF6E0'} strokeWidth={1.3} strokeLinecap="round" />
        </g>
      ))}
      <circle cx={ST_MARTIN[0]} cy={ST_MARTIN[1]} r="7" fill={def.url(GLOW)} />
      <path d={`M${pt(ST_MARTIN)}v-6`} stroke="#FFF0D0" strokeWidth={1} opacity={0.8} />
      <g mask={def.url('fl-night-front')}>
        <path d={dots(SEEDORF_ROAD)} stroke="#FFB45A" strokeWidth={1.4} />
        {GALLERIES.map(([a, b], i) => <path key={i} d={`M${a} ${WATER - 5}H${b}`} stroke="#FFC070" strokeWidth={1.2} strokeDasharray="2 3" opacity={0.7} />)}
        <g opacity={0.6}><path className="place-night-twinkle" style={twinkle(2, 2.2)} d={FAR_STREAKS} stroke="#FFB45A" strokeWidth={0.8} /></g>
      </g>
      {s === 1 && <path d={`M${pt(ALP)}h.01`} stroke="#FFD08A" strokeWidth={1.4} strokeLinecap="round" />}

      {/* Vila: as janelas acesas e as televisões. */}
      <path d={glass(WARM.filter((w) => !w.side))} fill="#FFD48A" opacity={0.9} />
      <path d={glass(WARM.filter((w) => w.side))} fill="#E8B26A" opacity={0.75} />
      <path className="fl-night-tv" d={glass(TV)} fill="#9AB8FF" />
      {WARM.filter((w) => noise(w.k + 11002) < 0.25).map((w, i) => <circle key={i} cx={w.c[0]} cy={w.c[1] - w.h / 2} r={w.w * 2.2} fill={def.url(GLOW)} opacity={0.5} />)}

      {/* Igreja: holofote de baixo na torre e o relógio aceso. */}
      <path d={`M${CHURCH[0] - 9} ${CHURCH[1]}l-6 -84h30l-6 84Z`} fill={def.url('fl-night-flood')} />
      <circle cx={CHURCH[0]} cy={CHURCH[1] - 50} r="3.4" fill="#FFF2D0" />
      <circle cx={CHURCH[0]} cy={CHURCH[1] - 50} r="9" fill={def.url(GLOW)} />

      {/* Estação: a sala acesa, o abrigo e o sinal verde de saída. */}
      <ellipse cx={station[0] + 10} cy={station[1] - 6} rx="22" ry="9" fill={def.url(GLOW)} />
      <path d={`M${pt(track(960, 3.6, 2.6))}L${pt(track(1010, 3.6, 2.6))}`} stroke="#F4F8FF" strokeWidth={1.4} strokeLinecap="round" opacity={0.85} />
      <circle cx={signal[0]} cy={signal[1]} r="4" fill="#3AE070" opacity={0.35} />
      <path d={`M${pt(signal)}h.01`} stroke="#6AFFA0" strokeWidth={1.6} strokeLinecap="round" />

      {/* Estrada: os fachos dos postes e os carros. */}
      {STREET.map(({ top, foot, q }, i) => <path key={i} d={`M${pt([top[0] + 2, top[1]])}L${pt([foot[0] - 12 * scale(q), foot[1]])}L${pt([foot[0] + 12 * scale(q), foot[1]])}Z`} fill={def.url('fl-night-flood')} opacity={0.5} />)}
      {CARS.map((d, i) => <Car key={i} d={d} />)}

      {/* Cais: os reflexos compridos das luzes da orla e as lanternas de topo dos veleiros. */}
      <g opacity={0.75}><path className="place-night-twinkle" style={twinkle(0, 1.8)} d={QUAY_STREAKS} stroke="#FFD08A" strokeWidth={1.1} strokeLinecap="round" /></g>
      <path d={dots(MASTHEADS)} stroke="#FFFFFF" strokeWidth={1.3} strokeLinecap="round" />
      <g opacity={0.5}><path className="place-night-twinkle" style={twinkle(1, 2.4)} d={MASTHEADS.map((p, i) => streak([p[0], p[1] + 10], 10, 1.6, 12900 + i * 9)).join('')} stroke="#FFFFFF" strokeWidth={0.6} /></g>

      {/* Linha: os sinais de bloco, com o brilho no trilho. */}
      {BLOCKS.map(({ at, k, tone }, i) => (
        <g key={`b${i}`}>
          <circle cx={at[0]} cy={at[1]} r={6 * k} fill={tone} opacity={0.25} />
          <path d={`M${pt(at)}h.01`} stroke={tone} strokeWidth={Math.max(1.2, 2.4 * k)} strokeLinecap="round" />
        </g>
      ))}
      {/* Porto: os faroletes da entrada, com os reflexos. */}
      {HARBOUR.map(([p, tone], i) => (
        <g key={`h${i}`}>
          <circle cx={p[0]} cy={p[1]} r="5" fill={tone} opacity={0.3} />
          <path d={`M${pt(p)}h.01`} stroke={tone} strokeWidth={1.8} strokeLinecap="round" />
          <g opacity={0.6}><path className="place-night-twinkle" style={twinkle(i, 1.6)} d={HARBOUR_STREAKS[i]} stroke={tone} strokeWidth={0.9} /></g>
        </g>
      ))}
      {/* Avião alto atravessando o céu limpo, com o pisca vermelho e o estroboscópio branco. */}
      {s !== 3 && (
        <g className="fl-sky-cross" style={vars({ '--from': '-30px 60px', '--to': '1310px 24px', animationDuration: '70s', animationDelay: '-20s' })}>
          <path className="fl-night-strobe" d="M0 0h.01" stroke="#FF4030" strokeWidth={1.6} strokeLinecap="round" />
          <path className="fl-night-strobe" style={{ animationDelay: '-0.6s' }} d="M2 0h.01" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )}
      {/* Morcegos em volta dos postes, do fim da primavera ao começo do outono. */}
      {(s === 1 || s === 2) && BATS.map((b, i) => (
        <g key={`m${i}`} transform={`translate(${pt([b.c[0], b.c[1] + 4])})`}>
          <g className="fl-sky-orbit-x" style={vars({ '--r': '10px', animationDuration: `${b.dur}s`, animationDelay: `${-b.lag}s` })}>
            <g className="fl-sky-orbit-y" style={vars({ '--r': '5px', animationDuration: `${b.dur * 0.7}s`, animationDelay: `${-b.lag - 0.4}s` })}>
              <g className="fl-sky-flap" style={vars({ '--flap': 0.3, animationDuration: '0.09s' })}>
                <path d={BAT} fill="#1A1614" transform="scale(0.8)" />
              </g>
            </g>
          </g>
        </g>
      ))}
      {/* Advento: o cordão do calçadão, o abeto aceso no pontão e as estrelas nas janelas. */}
      {s === 3 && (
        <g>
          <path d={GARLAND_WIRE} stroke="#2A2620" strokeWidth={0.3} fill="none" />
          {[0, 1, 2].map((k) => (
            <path key={k} className="place-night-twinkle" style={twinkle(k, 1.4 + k * 0.5)} d={dots(GARLAND.filter((_, i) => i % 3 === k))} stroke={INK[k]} strokeWidth={1.3} strokeLinecap="round" />
          ))}
          <path d={`M${pt(XMAS)}l-7 0l7 -20l7 20Z`} fill="#0E1A14" />
          <circle cx={XMAS[0]} cy={XMAS[1] - 9} r="14" fill={def.url(GLOW)} opacity={0.6} />
          <path className="place-night-twinkle" style={twinkle(2, 1.2)} d={dots(XMAS_LIGHTS)} stroke="#FFE6A0" strokeWidth={1.2} strokeLinecap="round" />
          <path d={STAR([XMAS[0], XMAS[1] - 21], 2.4)} fill="#FFF2B0" />
          {WARM.filter((w) => !w.side && noise(w.k + 11003) < 0.2).map((w, i) => <path key={i} d={STAR([w.c[0], w.c[1] - w.h / 2], w.w * 0.7)} fill="#FFFFFF" />)}
        </g>
      )}
      {s === 1 && FIREFLIES.map((p, i) => (
        <circle key={i} className="fl-night-firefly" cx={p[0]} cy={p[1]} r="1.1" fill="#E4FF7A" style={vars({ animationDuration: `${2.4 + noise(i + 12850) * 2.6}s`, animationDelay: `${-noise(i + 12851) * 5}s` })} />
      ))}
    </NightLights>
  )
}
