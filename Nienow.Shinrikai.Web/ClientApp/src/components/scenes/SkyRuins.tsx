import type { CSSProperties } from 'react'
import { add, blob, noise, num, pt, samples, useDef, type Pt } from '../battle/art'
import { Layer } from './Graveyard'

/**
 * Ruínas sobre as nuvens por onde o dragão ancestral anda: uma calçada de lajes partidas suspensa acima de um mar de
 * nuvens, ao fim da tarde, com o sol dourado baio atrás da névoa. Ao longe flutuam ilhas de rocha com templos em ruína;
 * mais perto, a colunata partida, o arco caído e as estátuas sem cabeça. Por cima, as nuvens de tempestade, onde o raio
 * carmesim dele estala, cada vez mais escuras à medida que se machuca; derrotado, a tempestade se desfaz e o ouro do sol
 * volta. Na isca do ovo (lure, a fase dela), o céu começa limpo e a tempestade se arma a cada fase, até o primeiro raio. As camadas correm em parallax (Layer).
 */
const W = 680
const HORIZON = 214
const ROCK = '#3A3430'
const ROCK_LIT = '#7A6A58'
const MARBLE = '#A89C88'
const MARBLE_DARK = '#4E463C'
const MARBLE_LIT = '#E4D6B8'
const BOLT = '#FF2E3A'

// Escuridão da tempestade por faixa (0 a 4); na derrota se abre.
const STORM = [0.35, 0.5, 0.65, 0.8, 0.1]
// Raios ao longe, por faixa: quantos piscam nas nuvens.
const FLASHES = [2, 3, 4, 5, 0]

const vars = (v: Record<string, string | number>) => v as CSSProperties
const SUN: Pt = [430, HORIZON - 26]

// Ilha flutuante com a base em (x, y) de largura w: o topo plano de relva seca e o cone de rocha pendendo, com raízes.
const islandUnder = ([x, y]: Pt, w: number, seed: number) => {
  const depth = w * (0.7 + noise(seed) * 0.4)
  return samples(10).map((u, k): Pt => {
    const a = Math.PI * u
    const r = 1 - 0.25 * noise(seed + k + 1)
    return [x + (w / 2) * Math.cos(a) * r, y + depth * Math.sin(a) ** 1.6 * r]
  })
}
const island = ([x, y]: Pt, w: number, seed: number) => `M${pt([x + w / 2, y])}${islandUnder([x, y], w, seed).map((p) => `L${pt(p)}`).join('')}L${pt([x - w / 2, y])}Q${num(x)} ${num(y - 4)} ${num(x + w / 2)} ${num(y)}Z`
/*
 * Facetas da rocha: cada ponto do contorno de baixo liga a um ponto do topo, em leque, e as faces se alternam entre
 * mais clara (de frente para o sol) e mais escura, como pedra lascada.
 */
const facets = ([x, y]: Pt, w: number, seed: number) => {
  const under = islandUnder([x, y], w, seed)
  return under.slice(0, -1).map((a, k) => {
    const top: Pt = [x + w / 2 - (k / (under.length - 2)) * w, y + 2]
    return `M${pt(top)}L${pt(a)}L${pt(under[k + 1])}Z`
  })
}
// Raízes pendendo da ponta de baixo, enroladas, cada uma com um galho.
const roots = ([x, y]: Pt, w: number, seed: number) => islandUnder([x, y], w, seed).slice(3, 8).map(([rx, ry], k) => {
  const len = 10 + noise(seed + k + 60) * 18
  const sway = (noise(seed + k + 70) - 0.5) * 10
  return `M${num(rx)} ${num(ry - 1)}q${num(sway)} ${num(len * 0.5)} ${num(sway * 0.3)} ${num(len)}t${num(-sway * 0.6)} ${num(len * 0.6)}M${num(rx + sway * 0.4)} ${num(ry + len * 0.5)}q${num(4 + sway * 0.2)} 3 ${num(5 + sway * 0.3)} 9`
}).join('')

// Meia largura da ilha na fração f da profundidade (do topo à ponta de baixo), para os estratos caberem nela.
const islandHalf = (w: number, f: number) => (w / 2) * Math.cos(Math.asin(f ** (1 / 1.6))) * 0.92
// Camadas da rocha: as linhas dos estratos, ondulando, a 15%, 35% e 60% da profundidade.
const strata = ([x, y]: Pt, w: number, seed: number) => {
  const depth = w * (0.7 + noise(seed) * 0.4)
  return [0.15, 0.35, 0.6].map((f, k) => {
    const half = islandHalf(w, f)
    return `M${samples(6).map((u, j) => pt([x - half + u * half * 2, y + depth * f + (noise(seed + k * 7 + j + 30) - 0.5) * 3])).join('L')}`
  }).join('')
}
// Ilhas ao longe: centro do topo, largura, e o que sobra do templo nelas (colunas de x relativo e altura).
const ISLANDS: [Pt, number, [number, number][]][] = [
  [[96, 118], 70, [[-22, 26], [-10, 30], [2, 18], [14, 30]]],
  [[318, 84], 46, [[-12, 18], [-2, 20], [8, 12]]],
  [[548, 134], 92, [[-34, 22], [-20, 34], [-6, 34], [8, 34], [22, 14]]],
]
// Tufos de relva seca na borda de cima das ilhas: x relativo à largura.
const TUFTS = [0.08, 0.3, 0.62, 0.9]
// Lascas de pedra pairando entre as ilhas.
const FLOATERS = Array.from({ length: 9 }, (_, k): [Pt, number] => [[30 + noise(k + 600) * 620, 70 + noise(k + 610) * 120], 2 + noise(k + 620) * 5])
/*
 * Muito ao longe, meio apagado pela névoa, o anel colossal de pedra de um portal partido, de pé sobre o mar de nuvens:
 * a volta de RING_R com a espessura RING_T, aberta no alto à direita, e os blocos que se soltaram dela pairando na
 * abertura.
 */
const RING: Pt = [196, 176]
const RING_R = 112
const RING_T = 16
const arcAt = (r: number, deg: number): Pt => [RING[0] + Math.cos((deg * Math.PI) / 180) * r, RING[1] + Math.sin((deg * Math.PI) / 180) * r]
const RING_PATH = (() => {
  const [a, b] = [-28, 292]
  const outer = samples(30).map((u) => arcAt(RING_R, a + (b - a) * u))
  const inner = samples(30).reverse().map((u) => arcAt(RING_R - RING_T, a + (b - a) * u))
  return `M${outer.map(pt).join('L')}L${pt(arcAt(RING_R - RING_T * 0.4, b + 4))}L${inner.map(pt).join('L')}L${pt(arcAt(RING_R - RING_T * 0.6, a - 5))}Z`
})()
// As juntas dos blocos do anel, de dentro para fora.
const RING_JOINTS = samples(14).slice(1, -1).map((u) => {
  const deg = -28 + 320 * u
  return `M${pt(arcAt(RING_R - RING_T, deg))}L${pt(arcAt(RING_R, deg))}`
}).join('')
// Aduelas soltas pairando na abertura: o ângulo de onde saíram e quanto se afastaram (para fora e para cima).
const RING_BLOCKS = [[-44, 10, -4], [-58, 22, 4], [-72, 14, -10]].map(([deg, out, lift]) => {
  const corners = [arcAt(RING_R, deg - 4), arcAt(RING_R, deg + 4), arcAt(RING_R - RING_T, deg + 4), arcAt(RING_R - RING_T, deg - 4)]
  const [dx, dy] = [Math.cos((deg * Math.PI) / 180) * out, Math.sin((deg * Math.PI) / 180) * out + lift]
  return `M${corners.map((c) => pt(add(c, [dx, dy]))).join('L')}Z`
})
// Mar de nuvens: os topos de cúmulo, em três faixas.
const cloudTops = (y: number, size: number, seed: number) => `M0 330L0 ${y}${samples(20).slice(1).map((u, k) => {
  const x = u * W
  const h = size * (0.5 + noise(seed + k))
  return `Q${num(x - W / 40)} ${num(y - h)} ${num(x)} ${num(y - (k % 2 ? 2 : 0))}`
}).join('')}L${W} 330Z`
const CLOUD_FAR = cloudTops(HORIZON + 6, 12, 640)
const CLOUD_MID = cloudTops(HORIZON + 16, 15, 650)
const CLOUD_NEAR = cloudTops(HORIZON + 26, 18, 660)

// Nuvens de tempestade no alto: bolhas com o fundo mais claro.
const STORM_CLOUDS = Array.from({ length: 14 }, (_, k): [Pt, number, number] => [[noise(k + 700) * W, 10 + noise(k + 710) * 40], 50 + noise(k + 720) * 60, 16 + noise(k + 730) * 14])
// Raios dentro das nuvens: onde piscam e o atraso.
const CLOUD_FLASHES = Array.from({ length: 5 }, (_, k): [Pt, number] => [[80 + k * 130 + noise(k + 740) * 40, 30 + noise(k + 750) * 20], noise(k + 760) * 6])
const BOLTS = CLOUD_FLASHES.map(([[x, y]], k) => `M${num(x)} ${num(y + 10)}${samples(6).slice(1).map((u, j) => `L${num(x + (noise(k * 9 + j + 770) - 0.5) * 18)} ${num(y + 10 + u * (HORIZON - y - 20))}`).join('')}`)

// Colunata do meio: colunas (x, altura, se a ponta é partida), o arco caído (pés e vão) e as estátuas sem cabeça.
const COLUMNS: [number, number, boolean][] = [[40, 92, true], [72, 120, false], [104, 60, true], [300, 110, false], [332, 74, true], [470, 124, false], [502, 118, false], [534, 40, true], [620, 86, true]]
const ARCH: [number, number, number] = [180, 236, 98]
const STATUES = [[410, 1], [578, -1]]
const COL_BASE = 286
// Rachaduras das lajes da calçada e o entulho sobre ela.
const SLABS = samples(16).slice(1, -1).map((u) => u * W)
const RUBBLE = Array.from({ length: 22 }, (_, k): [Pt, number] => [[noise(k + 800) * W, 312 + noise(k + 810) * 14], 1.5 + noise(k + 820) * 3.5])
const DRUMS: [Pt, number][] = [[[152, 314], 9], [[452, 318], 11], [[612, 316], 8]]

/** Coluna canelada de base (x, COL_BASE) e altura h, com capitel; partida, termina em lascas e sem capitel. */
function Column({ x, h, broken, seed }: { x: number; h: number; broken: boolean; seed: number }) {
  const def = useDef()
  const top = COL_BASE - h
  const jag = samples(5).map((u, k) => `L${num(x + 7 - u * 14)} ${num(top + (noise(seed + k) - 0.5) * 8)}`).join('')
  return (
    <g>
      <path d={`M${x - 10} ${COL_BASE}h20v-5h-20Z`} fill={MARBLE_DARK} />
      <path d={`M${x - 9} ${COL_BASE - 5}Q${x - 10.5} ${COL_BASE - 6.5} ${x - 9} ${COL_BASE - 8}H${x + 9}Q${x + 10.5} ${COL_BASE - 6.5} ${x + 9} ${COL_BASE - 5}Z`} fill={def.url('ruins-marble')} stroke="#1E1A16" strokeWidth={0.6} />
      <path d={`M${x + 7} ${COL_BASE - 8}V${top}${broken ? jag : `L${x - 7} ${top}`}V${COL_BASE - 8}Z`} fill={def.url('ruins-marble')} stroke="#1E1A16" strokeWidth={0.6} />
      {[-4, 0, 4].map((dx) => <path key={dx} d={`M${x + dx} ${COL_BASE - 6}V${top + (broken ? 5 : 1)}`} stroke={MARBLE_DARK} strokeWidth={0.8} opacity={0.5} />)}
      {!broken && (
        <g stroke="#1E1A16" strokeWidth={0.6}>
          <path d={`M${x - 7} ${top}Q${x - 10} ${top - 1.5} ${x - 10.5} ${top - 4}H${x + 10.5}Q${x + 10} ${top - 1.5} ${x + 7} ${top}Z`} fill={def.url('ruins-marble')} />
          <path d={`M${x - 11.5} ${top - 4}h23v-3h-23Z`} fill={MARBLE} />
        </g>
      )}
      {/* Partida, a quebra fresca é mais clara que o fuste gasto. */}
      {broken && <path d={`M${x + 7} ${top + 1}${jag}L${x - 7} ${top + 4}Z`} fill={MARBLE_LIT} opacity={0.5} />}
      <path d={`M${x - 6} ${COL_BASE - 6}V${top + 4}`} stroke={MARBLE_LIT} strokeWidth={1.2} opacity={0.35} />
      <path d={blob([x + 2, top + h * 0.4], 4, 9, seed + 20, 0.8)} fill="#6A7240" opacity={0.35} />
    </g>
  )
}

/** Estátua sem cabeça de um guardião, de pé sobre o pedestal, olhando para dir, com a espada de pedra apoiada. */
function Statue({ x, dir }: { x: number; dir: number }) {
  const def = useDef()
  return (
    <g transform={`translate(${x} ${COL_BASE}) scale(${dir} 1)`}>
      {/* Pedestal com a cornija e o rodapé. */}
      <path d="M-14 0h28v-2.5h-2v-7h2v-2.5h-28v2.5h2v7h-2Z" fill={MARBLE_DARK} stroke="#1E1A16" strokeWidth={0.6} />
      <path d="M-12 -9.5h24" stroke={MARBLE} strokeWidth={0.6} opacity={0.6} />
      {/* O manto, largo nos ombros e caindo até os pés, e o braço de trás, partido no cotovelo. */}
      <path d="M-9 -58L-12 -48" stroke="#1E1A16" strokeWidth={5.4} strokeLinecap="round" />
      <path d="M-9 -58L-12 -48" stroke={MARBLE_DARK} strokeWidth={4.2} strokeLinecap="round" />
      <path d="M-10 -12L-11 -40Q-12 -56 -10 -60Q-6 -63 -3 -64H3Q6 -63 10 -60Q12 -56 11 -40L11 -12Z" fill={def.url('ruins-marble')} stroke="#1E1A16" strokeWidth={0.6} />
      <path d="M-12 -12Q0 -15 12 -12L11 -16Q0 -18 -11 -16Z" fill={MARBLE} stroke="#1E1A16" strokeWidth={0.5} />
      <path d="M-9 -57Q0 -48 9 -57M-6 -40Q-5 -26 -7 -15M-1 -42Q0 -28 -2 -16M6 -38Q7 -26 7 -15M-8 -46Q-4 -42 0 -46" fill="none" stroke={MARBLE_DARK} strokeWidth={0.7} opacity={0.6} />
      <path d="M-8 -15V-40Q-9 -52 -7 -58" fill="none" stroke={MARBLE_LIT} strokeWidth={1} opacity={0.4} />
      {/* A gola partida: onde estava a cabeça, a quebra clara. */}
      <path d="M-3.5 -64l1 -3l1.6 1.4l1.4 -2.4l1.6 1.8l1.4 -1l0.8 3.2Z" fill={MARBLE_LIT} stroke="#1E1A16" strokeWidth={0.5} />
      {/* A espada fincada diante dele, com as mãos no pomo. */}
      <path d="M2.6 -40h2.8l-0.2 24l-1.2 2.4l-1.2 -2.4Z" fill={MARBLE} stroke="#1E1A16" strokeWidth={0.5} />
      <path d="M-1 -41.5h10v1.6h-10Z" fill={MARBLE} stroke="#1E1A16" strokeWidth={0.5} />
      <path d="M9 -58L11 -48L5 -45" fill="none" stroke="#1E1A16" strokeWidth={5.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 -58L11 -48L5 -45" fill="none" stroke={MARBLE} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={blob([4, -44.5], 3.2, 2.4, 975, 0.4)} fill={MARBLE} stroke="#1E1A16" strokeWidth={0.5} />
      <path d="M-11 -30l5 1.5l3 -2l4 2.5" fill="none" stroke="#1E1A16" strokeWidth={0.5} opacity={0.7} />
      <path d={blob([-5, -22], 3, 5, 976, 0.8)} fill="#6A7240" opacity={0.35} />
    </g>
  )
}

// Ponto t da curva quadrática p0, c, p1.
const quad = ([ax, ay]: Pt, [cx, cy]: Pt, [bx, by]: Pt, t: number): Pt => [(1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t ** 2 * bx, (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t ** 2 * by]
/** Arco caído: dois pés de pedra em blocos, com a imposta, e a volta partida no meio em aduelas, com a solta pendendo. */
function Arch() {
  const def = useDef()
  const [a, b, h] = ARCH
  const mid = (a + b) / 2
  return (
    <g>
      {[a, b].map((x) => <path key={x} d={`M${x - 8} ${COL_BASE}V${COL_BASE - h + 22}h16V${COL_BASE}Z`} fill={def.url('ruins-marble')} stroke="#1E1A16" strokeWidth={0.6} />)}
      <path d={`M${a - 8} ${COL_BASE - h + 22}Q${a - 6} ${COL_BASE - h - 4} ${mid - 8} ${COL_BASE - h - 6}L${mid - 4} ${COL_BASE - h + 4}L${mid - 10} ${COL_BASE - h + 10}Q${a + 10} ${COL_BASE - h + 6} ${a + 8} ${COL_BASE - h + 22}Z`} fill={MARBLE} stroke="#1E1A16" strokeWidth={0.6} />
      <path d={`M${b + 8} ${COL_BASE - h + 22}Q${b + 6} ${COL_BASE - h + 2} ${mid + 14} ${COL_BASE - h + 2}L${mid + 10} ${COL_BASE - h + 12}Q${b - 10} ${COL_BASE - h + 14} ${b - 8} ${COL_BASE - h + 22}Z`} fill={MARBLE} stroke="#1E1A16" strokeWidth={0.6} />
      <path d={`M${mid + 6} ${COL_BASE - h + 14}l6 2l-2 9l-6 -1Z`} fill={MARBLE_DARK} stroke="#1E1A16" strokeWidth={0.5} />
      {/* Juntas das aduelas: entre a curva de fora e a de dentro de cada metade da volta. */}
      <path d={[0.25, 0.5, 0.75].map((t) => [
        [quad([a - 8, COL_BASE - h + 22], [a - 6, COL_BASE - h - 4], [mid - 8, COL_BASE - h - 6], t), quad([a + 8, COL_BASE - h + 22], [a + 10, COL_BASE - h + 6], [mid - 10, COL_BASE - h + 10], t)],
        [quad([b + 8, COL_BASE - h + 22], [b + 6, COL_BASE - h + 2], [mid + 14, COL_BASE - h + 2], t), quad([b - 8, COL_BASE - h + 22], [b - 10, COL_BASE - h + 14], [mid + 10, COL_BASE - h + 12], t)],
      ].map(([o, i]) => `M${pt(o)}L${pt(i)}`).join('')).join('')} stroke={MARBLE_DARK} strokeWidth={0.7} opacity={0.8} />
      {[a, b].map((x) => <path key={x} d={`M${x - 10} ${COL_BASE - h + 22}h20v4h-20Z`} fill={MARBLE_LIT} stroke="#1E1A16" strokeWidth={0.5} />)}
      <path d={[a, b].map((x) => samples(6).slice(1, -1).map((u) => `M${x - 8} ${num(COL_BASE - (h - 26) * u)}h16`).join('')).join('')} stroke={MARBLE_DARK} strokeWidth={0.6} opacity={0.6} />
      <path d={`M${a - 6} ${COL_BASE - h + 20}Q${a - 4} ${COL_BASE - h - 2} ${mid - 8} ${COL_BASE - h - 4}`} fill="none" stroke={MARBLE_LIT} strokeWidth={0.8} opacity={0.5} />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${num(a + 8 + k * 4)} ${COL_BASE - h + 24 + k * 6}q1 ${num(6 + noise(k + 830) * 10)} -1 ${num(14 + noise(k + 840) * 12)}`} fill="none" stroke="#4E5A2E" strokeWidth={1} opacity={0.6} />)}
    </g>
  )
}

export function SkyRuins({ s, speed, lure }: { s: number; speed: number; lure?: number }) {
  const def = useDef()
  const storm = lure === undefined ? STORM[s] : 0.1 + lure * 0.15
  const flashes = lure === undefined ? FLASHES[s] : lure === 2 ? 1 : 0
  return (
    <svg overflow="hidden">
      <defs>
        <linearGradient id={def.id('ruins-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A1C20" />
          <stop offset=".45" stopColor="#7A4A34" />
          <stop offset=".8" stopColor="#D0904A" />
          <stop offset="1" stopColor="#F2C47A" />
        </linearGradient>
        <linearGradient id={def.id('ruins-storm')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0E080A" stopOpacity={0.95} />
          <stop offset=".6" stopColor="#2A1416" stopOpacity={0.5} />
          <stop offset="1" stopColor="#2A1416" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('ruins-sun')}>
          <stop offset="0" stopColor="#FFF4D0" />
          <stop offset=".18" stopColor="#FFD890" stopOpacity={0.9} />
          <stop offset=".5" stopColor="#F0A050" stopOpacity={0.3} />
          <stop offset="1" stopColor="#F0A050" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('ruins-cloud')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4D4A0" />
          <stop offset=".3" stopColor="#B88A6A" />
          <stop offset="1" stopColor="#5A4448" />
        </linearGradient>
        <linearGradient id={def.id('ruins-marble')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={MARBLE_LIT} />
          <stop offset=".4" stopColor={MARBLE} />
          <stop offset="1" stopColor={MARBLE_DARK} />
        </linearGradient>
        <linearGradient id={def.id('ruins-rock')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ROCK_LIT} />
          <stop offset=".3" stopColor={ROCK} />
          <stop offset="1" stopColor="#1A1614" />
        </linearGradient>
        <linearGradient id={def.id('ruins-floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A7C68" />
          <stop offset=".2" stopColor="#5E5446" />
          <stop offset="1" stopColor="#2A2420" />
        </linearGradient>
        <linearGradient id={def.id('ruins-shade-l')} x1="0" y1="0" x2="1" y2="0">
          <stop offset=".1" stopColor="#0E0A08" stopOpacity={0.55} />
          <stop offset=".6" stopColor="#0E0A08" stopOpacity={0} />
          <stop offset="1" stopColor="#F0B070" stopOpacity={0.25} />
        </linearGradient>
        <linearGradient id={def.id('ruins-shade-r')} x1="1" y1="0" x2="0" y2="0">
          <stop offset=".1" stopColor="#0E0A08" stopOpacity={0.55} />
          <stop offset=".6" stopColor="#0E0A08" stopOpacity={0} />
          <stop offset="1" stopColor="#F0B070" stopOpacity={0.25} />
        </linearGradient>
        <linearGradient id={def.id('ruins-sand')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A7258" stopOpacity={0.7} />
          <stop offset="1" stopColor="#C8A878" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('ruins-stormcloud')} cy=".6">
          <stop offset=".3" stopColor="#140C0E" stopOpacity={0.9} />
          <stop offset="1" stopColor="#140C0E" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('ruins-flash')}>
          <stop offset="0" stopColor="#FF8A80" stopOpacity={0.8} />
          <stop offset="1" stopColor={BOLT} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={330} fill={def.url('ruins-sky')} />
      <circle cx={SUN[0]} cy={SUN[1]} r={120} fill={def.url('ruins-sun')} />
      <circle cx={430} cy={HORIZON - 26} r={16} fill="#FFF4D8" opacity={0.85} />
      {/* Os raios de sol saindo por trás da névoa, em leque. */}
      <g opacity={0.05 * (1 - storm)}>
        {samples(10).map((u, k) => {
          const a = Math.PI * (1.05 + u * 0.9)
          return <path key={k} d={`M430 ${HORIZON - 26}L${num(430 + Math.cos(a - 0.03) * 400)} ${num(HORIZON - 26 + Math.sin(a - 0.03) * 400)}L${num(430 + Math.cos(a + 0.03) * 400)} ${num(HORIZON - 26 + Math.sin(a + 0.03) * 400)}Z`} fill="#FFE8B0" />
        })}
      </g>
      <Layer speed={speed} factor={0.03}>
        <g opacity={0.7}>
          <path d={RING_PATH} fill="#3A2624" />
          <path d={RING_JOINTS} stroke="#4A3430" strokeWidth={0.8} />
          <path d={`M${samples(20).map((u) => pt(arcAt(RING_R - RING_T + 1, 110 + 120 * u))).join('L')}`} fill="none" stroke="#F0B878" strokeWidth={1.4} opacity={0.7} />
          <path d={`M${samples(10).map((u) => pt(arcAt(RING_R - 1, -26 + 40 * u))).join('L')}`} fill="none" stroke="#F0B878" strokeWidth={1.4} opacity={0.7} />
          {RING_BLOCKS.map((d, k) => <path key={k} className="ruins-drift" d={d} fill="#3A2624" style={vars({ '--d': `${-k * 1.7}s` })} />)}
        </g>
      </Layer>
      <rect className="ruins-fade" width={W} height={HORIZON} fill={def.url('ruins-storm')} style={{ opacity: storm }} />

      <Layer speed={speed} factor={0.06}>
        <g className="ruins-fade" style={{ opacity: 0.5 + storm * 0.5 }}>
          {STORM_CLOUDS.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, 900 + k * 7, 0.5)} fill={def.url('ruins-stormcloud')} />)}
        </g>
        {CLOUD_FLASHES.slice(0, flashes).map(([[x, y], delay], k) => (
          <g key={k} className="ruins-flash" style={vars({ '--d': `${num(-delay)}s`, '--t': `${num(5 + noise(k + 780) * 4)}s` })}>
            <ellipse cx={x} cy={y} rx={60} ry={26} fill={def.url('ruins-flash')} />
            <path d={BOLTS[k]} fill="none" stroke={BOLT} strokeWidth={2.2} strokeLinejoin="round" opacity={0.6} />
            <path d={BOLTS[k]} fill="none" stroke="#FFE4E0" strokeWidth={0.7} strokeLinejoin="round" />
          </g>
        ))}
      </Layer>

      <Layer speed={speed} factor={0.12}>
        {ISLANDS.map(([[x, y], w, cols], k) => (
          <g key={k} className="ruins-drift" style={vars({ '--d': `${-k * 2.3}s` })}>
            <path d={island([x, y], w, 400 + k * 11)} fill={def.url('ruins-rock')} stroke="#120E0C" strokeWidth={0.6} />
            <clipPath id={def.id(`ruins-isle-${k}`)}><path d={island([x, y], w, 400 + k * 11)} /></clipPath>
            <g clipPath={def.url(`ruins-isle-${k}`)}>
              {facets([x, y], w, 400 + k * 11).map((d, j) => <path key={j} d={d} fill={j % 2 ? '#0E0A08' : ROCK_LIT} opacity={j % 2 ? 0.25 : 0.12} />)}
              <path d={island([x, y], w, 400 + k * 11)} fill={def.url(x < SUN[0] ? 'ruins-shade-l' : 'ruins-shade-r')} />
              <path d={strata([x, y], w, 400 + k * 11)} fill="none" stroke="#1A1614" strokeWidth={0.7} opacity={0.6} />
              <path d={strata([x, y - 1.2], w, 400 + k * 11)} fill="none" stroke={ROCK_LIT} strokeWidth={0.5} opacity={0.35} />
              <path d={`M${x - w / 2} ${y + 2.5}Q${x} ${y - 1.5} ${x + w / 2} ${y + 2.5}`} fill="none" stroke="#5A4A34" strokeWidth={3} opacity={0.6} />
            </g>
            <path d={roots([x, y], w, 400 + k * 11)} fill="none" stroke="#2A2218" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
            {k === 2 && <path className="ruins-fall" d={`M${x - 4} ${num(y + w * 0.9)}q-2 40 -8 ${num(HORIZON - y - w * 0.9)}h14q-4 -30 -2 ${num(-(HORIZON - y - w * 0.9))}Z`} fill={def.url('ruins-sand')} />}
            <path d={`M${x - w / 2} ${y}Q${x} ${y - 4} ${x + w / 2} ${y}`} fill="none" stroke="#C8A070" strokeWidth={1.2} opacity={0.6} />
            <path d={`M${x + cols[0][0] - 6} ${y - 0.5}h${cols[cols.length - 1][0] - cols[0][0] + 12}v-2.5h${-(cols[cols.length - 1][0] - cols[0][0] + 9)}Z`} fill={MARBLE_DARK} opacity={0.8} />
            {cols.map(([dx, h], j) => <path key={j} d={`M${x + dx - 2.4} ${y - 3}v${-h}h4.8v${h}Z`} fill={MARBLE} opacity={0.75} stroke="#3A322A" strokeWidth={0.4} />)}
            {cols.map(([dx, h], j) => <path key={`l${j}`} d={`M${x + dx + (x < SUN[0] ? 1.6 : -1.6)} ${y - 3.5}v${-h + 1}`} stroke={MARBLE_LIT} strokeWidth={0.8} opacity={0.6} />)}
            {cols.length > 3 && <path d={`M${x + cols[0][0] - 5} ${y - 4 - cols[1][1]}L${num(x + (cols[0][0] + cols[2][0]) / 2)} ${y - 13 - cols[1][1]}L${x + cols[2][0] + 5} ${y - 4 - cols[1][1]}Z`} fill={MARBLE} opacity={0.75} stroke="#3A322A" strokeWidth={0.4} />}
            {TUFTS.map((u, j) => <path key={`t${j}`} d={`M${num(x - w / 2 + u * w - 2)} ${y}l1 -3l1 2.4l1 -3.4l1 4Z`} fill="#7A7A42" />)}
            <path d={`M${x + cols[0][0] - 4} ${y - 3 - cols[1][1]}h${cols[2][0] - cols[0][0] + 8}v-3h${-(cols[2][0] - cols[0][0] + 8)}Z`} fill={MARBLE_LIT} opacity={0.7} />
          </g>
        ))}
        {FLOATERS.map(([[x, y], r], k) => (
          <g key={k} className="ruins-drift" style={vars({ '--d': `${-k * 1.1}s` })}>
            <g transform={`rotate(${num((noise(k + 630) - 0.5) * 140)} ${num(x)} ${num(y)})`}>
            <path d={`M${num(x - r)} ${num(y - r * 0.2)}L${num(x - r * 0.3)} ${num(y - r * 0.6)}L${num(x + r)} ${num(y - r * 0.3)}L${num(x + r * 0.5)} ${num(y + r * 0.5)}L${num(x)} ${num(y + r * 1.1)}L${num(x - r * 0.6)} ${num(y + r * 0.4)}Z`} fill={ROCK} />
            <path d={`M${num(x - r)} ${num(y - r * 0.2)}L${num(x - r * 0.3)} ${num(y - r * 0.6)}L${num(x + r)} ${num(y - r * 0.3)}L${num(x + r * 0.1)} ${num(y)}Z`} fill={ROCK_LIT} opacity={0.7} />
            </g>
          </g>
        ))}
      </Layer>

      <Layer speed={speed} factor={0.2}>
        <path d={CLOUD_FAR} fill={def.url('ruins-cloud')} opacity={0.85} />
      </Layer>
      {/* O sol baixo acende o mar de nuvens embaixo dele. */}
      <ellipse className="ruins-fade" cx={SUN[0]} cy={HORIZON + 8} rx={200} ry={18} fill={def.url('ruins-sun')} style={{ opacity: 0.55 * (1 - storm * 0.6) }} />
      <Layer speed={speed} factor={0.26}>
        <path d={CLOUD_MID} fill={def.url('ruins-cloud')} opacity={0.92} />
        <path d={CLOUD_MID} fill="none" stroke="#FFE4B0" strokeWidth={0.8} opacity={0.35} />
      </Layer>
      <Layer speed={speed} factor={0.32}>
        <path d={CLOUD_NEAR} fill={def.url('ruins-cloud')} />
        <path d={CLOUD_NEAR} fill="none" stroke="#FFE4B0" strokeWidth={1.2} opacity={0.5} />
      </Layer>

      <Layer speed={speed} factor={0.6}>
        {/* O estilóbato em três degraus, com a aresta de cada um batida pelo sol e as juntas dos blocos. */}
        <path d={`M0 ${COL_BASE}H${W}V300H0Z`} fill="#3A322A" />
        {[0, 1, 2].map((k) => <path key={k} d={`M0 ${COL_BASE + k * 4.7}H${W}`} stroke={k ? '#8A7C68' : '#B8A88C'} strokeWidth={0.8} opacity={0.7 - k * 0.15} />)}
        <path d={samples(30).slice(1, -1).map((u, k) => `M${num(u * W + (k % 3) * 6)} ${COL_BASE + (k % 3) * 4.7}v4.7`).join('')} stroke="#1E1A16" strokeWidth={0.6} opacity={0.6} />
        {COLUMNS.map(([x, h, broken], k) => <Column key={k} x={x} h={h} broken={broken} seed={500 + k * 9} />)}
        <path d={`M${COLUMNS[5][0] - 12} ${COL_BASE - COLUMNS[5][1] - 7}h${COLUMNS[6][0] - COLUMNS[5][0] + 24}v-8h${-(COLUMNS[6][0] - COLUMNS[5][0] + 24)}Z`} fill={MARBLE} stroke="#1E1A16" strokeWidth={0.6} />
        <Arch />
        {STATUES.map(([x, dir]) => <Statue key={x} x={x} dir={dir} />)}
      </Layer>

      <Layer speed={speed} factor={1}>
        <path d={`M0 300H${W}V330H0Z`} fill={def.url('ruins-floor')} />
        <path d={`M0 300.5H${W}`} stroke="#C8B090" strokeWidth={1} opacity={0.5} />
        <path d={SLABS.map((x, k) => `M${num(x)} 301L${num(x + (noise(k + 850) - 0.5) * 20)} 330`).join('')} stroke="#1E1A16" strokeWidth={0.8} opacity={0.7} />
        <path d={`M0 316${samples(12).slice(1).map((u, k) => `L${num(u * W)} ${num(316 + (noise(k + 860) - 0.5) * 3)}`).join('')}`} fill="none" stroke="#1E1A16" strokeWidth={0.6} opacity={0.5} />
        {SLABS.map((x, k) => <path key={k} d={`M${num(x - 3)} 301.5l1.2 -4l1 3l1 -5l1.2 4.4l1 -3l0.8 4.6Z`} fill={k % 2 ? '#6A6A3A' : '#5A5E32'} />)}
        {SLABS.filter((_, k) => k % 3 === 1).map((x, k) => <path key={k} d={blob([x + 14, 310 + k * 3], 7, 2, 880 + k, 0.7)} fill="#7A8044" opacity={0.3} />)}
        {RUBBLE.map(([c, r], k) => <path key={k} d={blob(c, r, r * 0.6, 870 + k, 0.7)} fill={k % 3 ? '#5E5446' : MARBLE_DARK} />)}
        {DRUMS.map(([[x, y], r], k) => (
          <g key={k}>
            <path d={`M${x - r * 1.6} ${y - r}h${r * 3.2}v${r * 2}h${-r * 3.2}Z`} fill={def.url('ruins-marble')} stroke="#1E1A16" strokeWidth={0.6} />
            <ellipse cx={x + r * 1.6} cy={y} rx={r * 0.4} ry={r} fill={MARBLE} stroke="#1E1A16" strokeWidth={0.6} />
            <path d={`M${x - r * 1.6} ${y - r * 0.3}h${r * 3.2}M${x - r * 1.6} ${y + r * 0.3}h${r * 3.2}`} stroke={MARBLE_DARK} strokeWidth={0.6} opacity={0.5} />
          </g>
        ))}
      </Layer>
      {/* Derrotado, a tempestade se abre: o ouro do sol banha as ruínas. */}
      <rect className="ruins-fade" width={W} height={330} fill="#FFD890" style={{ opacity: s === 4 && lure === undefined ? 0.12 : 0, mixBlendMode: 'soft-light' }} />
    </svg>
  )
}
