import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { at, blob, curveOf, dist, frame, noise, num, pt, samples, STILL, type Pt } from '../battle/art'
import { Barrow, type BarrowEntry } from '../scenes/Barrow'
import { BELLY_PLATES, CHIN_PLATES, ClockContext, DRAGON, Dragon, EDGE, FIRE_EVERY, FRONT_LIMB, HIND_LIMB, JAW, NECK, SCALES, TAIL_HALF, TAIL_LEN, THROAT_PLATES, TORSO, UPPER, Wounds, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { Geatland } from '../scenes/Geatland'
import { MouthCorner } from './parts/MouthCorner'

/*
 * Dragão vermelho, o do Beowulf (lore.ts), sobre o Dragon. Trezentos anos deitado no ouro deixaram o tesouro grudado
 * nele: moedas, anéis e granadas em cloisonné presos entre as placas do ventre, da garganta, do queixo e da cauda, e as
 * escamas dos cotovelos e joelhos polidas e douradas de tanto roçar no monte. A brasa de dentro luz entre as placas do
 * peito e da garganta, o focinho e os lábios estão negros de fuligem, os lábios acendem quando ele abre a boca para o
 * fogo e as presas pingam veneno (o attor do poema). Cicatrizes velhas cruzam o focinho.
 *
 * Degraus de dano: doze por batalha (STEPS), um por golpe com a vida de 12 pontos, para quase todo golpe deixar marca.
 * Do 0 ao 1 ele dorme no túmulo (a isca, no RedDragon); do 2 ao 11 anda, e cada golpe solta moedas do ventre (que caem
 * tilintando) e traz uma ferida da história: as flechas e a lança dos gautas que defendem as casas, a espada Nægling
 * que parte no crânio dele (versos 2677–2687), a mordida no pescoço do rei (2691–2693), o golpe do Wiglaf "um pouco mais
 * baixo", que faz o fogo ceder (2697–2702), e a faca do Beowulf que o corta ao meio (2702–2705). No 12 (derrota) jaz no
 * chão entre as moedas, com a fumaça das brasas apagando (3040–3043).
 */
const STEPS = 12
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.floor(((max - hp) * STEPS) / max + 1e-9)) : STEPS)
// Degrau em que cada ferida aparece (e fica nos seguintes).
const ARROW = 3
const SPEAR = 4
const VOLLEY = 5
const FLANK = 6
const PIERCED = 7
const NAEGLING = 8
const BITE = 9
const WIGLAF = 10
const SEAX = 11
// Peça que nunca cai.
const KEEP = 99

const GOLD = '#E3A92E'
const GOLD_LIGHT = '#FFE89C'
const GOLD_DARK = '#8A5A12'
const GOLD_EDGE = '#3E2606'
const GARNET = '#8E0F22'
const FIRE = '#FF8A2A'
const FIRE_CORE = '#FFE08A'
const FIRE_DEEP = '#B8300E'
const VENOM = '#C8D25A'
const BLOOD = '#7A1714'
const GORE = '#3A0705'
const SCAR = '#E2A58E'
const SHAFT = '#A9845A'
const SHAFT_DARK = '#24170D'
const FEATHER = '#6A6058'
const IRON_DARK = '#25292C'
const SOOT = '#140504'
const ASH = '#B8B0A8'

// Membrana da comissura por faixa: vermelho vivo, apagando conforme ele se machuca.
const LIP_FLESH = ['#8E2A22', '#862A26', '#7A2C2A', '#6A302E', '#5A3230']

const vars = (v: Record<string, string | number>) => v as CSSProperties
// Brasa do peito: plena até o golpe do Wiglaf, quando "o fogo começou a ceder", e apagada na derrota.
const heatOf = (n: number) => (n < WIGLAF ? 1 : n === WIGLAF ? 0.5 : n === SEAX ? 0.25 : 0)

/*
 * Tesouro grudado, em montinhos: o centro de cada um (t ao longo da borda c, depth para dentro), quantas peças e o
 * degrau a partir do qual a parte solta dele cai; side escolhe o lado da normal que entra no corpo. As peças saem
 * sorteadas em volta do centro, sobrepostas, de tipo, tamanho e giro variados (as de prata são sceattas frísios); perto
 * de metade fica presa até o fim, e as soltas caem em golpes seguidos, não todas de uma vez.
 */
type Kind = 'coin' | 'silver' | 'ring' | 'gem'
type Piece = { at: Pt; r: number; kind: Kind; tilt: number; lost: number; seed: number }
const kindOf = (roll: number): Kind => (roll < 0.1 ? 'gem' : roll < 0.2 ? 'ring' : roll < 0.45 ? 'silver' : 'coin')
const pieceAt = (at: Pt, angle: number, lost: number, k: number): Piece => {
  const kind = kindOf(noise(k + 2))
  return { at, r: (kind === 'gem' ? 1.1 : 1.6) + noise(k + 3) * 0.9, kind, tilt: angle + (noise(k + 4) - 0.5) * 80, lost: noise(k + 5) < 0.42 ? KEEP : Math.min(SEAX, lost + Math.floor(noise(k + 6) * 3)), seed: k }
}
const clumps = (c: Pt[], side: number, seed: number, spread: number, list: [number, number, number, number][]) => list.flatMap(([t0, depth, count, lost], g) =>
  Array.from({ length: count }, (_, j) => {
    const k = seed + g * 17 + j * 5
    const t = t0 + (noise(k) - 0.5) * spread
    const [x, y] = at(c, t)
    const { tx, ty, nx, ny } = frame(c, t)
    const d = (depth + (noise(k + 1) - 0.5) * 4) * side
    return pieceAt([x + nx * d, y + ny * d], (Math.atan2(ty, tx) * 180) / Math.PI, lost, k)
  }))

// Ventre, entre as patas (a borda de baixo do tronco, da anca ao peito): o que mais cai a cada golpe.
const BELLY_HOARD = clumps(curveOf(TORSO, 4), 1, 4100, 0.06, [[0.06, 6, 4, 4], [0.2, 8, 5, ARROW], [0.33, 5, 3, FLANK], [0.45, 8, 6, VOLLEY], [0.58, 6, 4, NAEGLING], [0.7, 7, 3, PIERCED]])
// Garganta, onde ele deita a cabeça sobre o monte (nas coordenadas do pescoço).
const THROAT_HOARD = [
  ...clumps(curveOf(NECK, 3), -1, 4300, 0.06, [[0.28, 4, 3, VOLLEY], [0.5, 5, 5, PIERCED], [0.74, 4, 3, BITE], [0.92, 5, 4, SPEAR]]),
  ...clumps(curveOf(NECK, 4), -1, 4380, 0.12, [[0.4, 4, 3, NAEGLING]]),
]
// Queixo, por baixo da mandíbula (nas coordenadas da cabeça).
const CHIN_HOARD = clumps(curveOf(JAW, 3), 1, 4450, 0.07, [[0.25, 2.4, 3, NAEGLING], [0.62, 2.6, 3, BITE]])
// Na face de baixo da mandíbula, o lado que fica no ouro quando ele dorme de cabeça deitada.
const CHEEK_HOARD = clumps(curveOf(JAW, 3), 1, 4470, 0.1, [[0.35, 7, 2, FLANK], [0.55, 8, 3, KEEP]])
// Cauda, na barriga das primeiras vértebras: vértebra, fração do comprimento, fração da meia largura para a barriga,
// quantas peças e o degrau.
const TAIL_HOARD = [[1, 0.5, 0.66, 4, FLANK], [2, 0.45, 0.7, 4, VOLLEY], [3, 0.6, 0.68, 3, BITE], [4, 0.5, 0.7, 2, KEEP]].reduce<Record<number, Piece[]>>((all, [k, u, v, count, lost]) => ({
  ...all,
  [k]: Array.from({ length: count }, (_, j) => pieceAt([(u + (noise(4500 + k * 9 + j) - 0.5) * 0.5) * TAIL_LEN[k], (v + (noise(4520 + k * 9 + j) - 0.5) * 0.3) * TAIL_HALF[k]], 0, lost, 4540 + k * 9 + j * 5)),
}), {})

/*
 * Cunhos das moedas, no raio 1: a cruz dos sólidos, o busto de perfil, o "porco-espinho" dos sceattas frísios e uma
 * runa riscada.
 */
const STAMPS = [
  'M-0.5 0H0.5M0 -0.5V0.5M-0.5 -0.15V0.15M0.5 -0.15V0.15',
  'M-0.25 0.45Q-0.5 -0.1 -0.05 -0.4Q0.4 -0.35 0.35 0.05Q0.1 0.1 0.15 0.45',
  'M-0.55 0.2Q-0.3 -0.2 0 0.1Q0.3 0.4 0.55 0M-0.4 0.05V-0.3M-0.15 0V-0.35M0.1 0.15V-0.25M0.35 0.15V-0.2',
  'M-0.4 -0.4L0.4 0.4M0.4 -0.4L-0.4 0.4M0 -0.5V0.5',
]
// Brilho em cruz que pisca em algumas peças.
const GLINT = 'M0 -1L0.16 -0.16L1 0L0.16 0.16L0 1L-0.16 0.16L-1 0L-0.16 -0.16Z'

// Moeda de ouro ou de prata: borda, miolo, cunho e brilho.
const METAL = { coin: ['url(#red-coin)', GOLD_EDGE, GOLD_DARK, GOLD_LIGHT], silver: ['url(#red-silver)', '#24262A', '#5A5E66', '#F4F6FA'] }

function Treasure({ at: [x, y], r, kind, tilt, seed }: Piece) {
  return (
    <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(tilt)})`}>
      {(kind === 'coin' || kind === 'silver') && (
        <>
          <ellipse cx={0.3} cy={0.4} rx={r} ry={r * 0.72} fill={SOOT} opacity={0.45} />
          <ellipse rx={r} ry={r * 0.72} fill={METAL[kind][0]} stroke={METAL[kind][1]} strokeWidth={0.35} />
          <ellipse rx={r * 0.74} ry={r * 0.52} fill="none" stroke={METAL[kind][2]} strokeWidth={0.22} opacity={0.8} />
          <path d={STAMPS[seed % STAMPS.length]} transform={`scale(${num(r)} ${num(r * 0.72)})`} fill="none" stroke={METAL[kind][2]} strokeWidth={0.2 / r} strokeLinecap="round" />
          <ellipse cx={-r * 0.35} cy={-r * 0.28} rx={r * 0.3} ry={r * 0.16} fill={METAL[kind][3]} opacity={0.8} />
        </>
      )}
      {/* Anel de braço (beag), de fio torcido: o fio escuro em espiral por cima do ouro. */}
      {kind === 'ring' && (
        <>
          <ellipse rx={r} ry={r * 0.55} fill="none" stroke={GOLD_EDGE} strokeWidth={r * 0.42} />
          <ellipse rx={r} ry={r * 0.55} fill="none" stroke="url(#red-gold)" strokeWidth={r * 0.28} />
          <ellipse rx={r} ry={r * 0.55} fill="none" stroke={GOLD_DARK} strokeWidth={r * 0.28} strokeDasharray="0.35 0.5" opacity={0.7} />
          <path d={`M${num(-r * 0.7)} ${num(-r * 0.45)}Q0 ${num(-r * 0.68)} ${num(r * 0.7)} ${num(-r * 0.45)}`} fill="none" stroke={GOLD_LIGHT} strokeWidth={0.3} opacity={0.8} />
        </>
      )}
      {/* Granada em célula de ouro (cloisonné), como as da taça do túmulo. */}
      {kind === 'gem' && (
        <>
          <path d={`M${num(-r)} 0L${num(-r * 0.5)} ${num(-r * 0.85)}H${num(r * 0.5)}L${num(r)} 0L${num(r * 0.5)} ${num(r * 0.85)}H${num(-r * 0.5)}Z`} fill="url(#red-gold)" stroke={GOLD_EDGE} strokeWidth={0.3} />
          <path d={`M${num(-r * 0.7)} 0L${num(-r * 0.35)} ${num(-r * 0.6)}H${num(r * 0.35)}L${num(r * 0.7)} 0L${num(r * 0.35)} ${num(r * 0.6)}H${num(-r * 0.35)}Z`} fill="url(#red-garnet)" />
          <path d={`M${num(-r * 0.35)} ${num(-r * 0.6)}L0 0L${num(r * 0.35)} ${num(-r * 0.6)}M0 0V${num(r * 0.6)}`} fill="none" stroke={GOLD_DARK} strokeWidth={0.18} opacity={0.6} />
          <circle cx={-r * 0.25} cy={-r * 0.28} r={r * 0.17} fill="#FFD6D6" />
        </>
      )}
    </g>
  )
}

// Onde uma peça estava: a escama crua, mais escura, e pó de ouro preso nas frestas.
function Socket({ at: [x, y], r, tilt, seed }: Piece) {
  return (
    <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(tilt)})`}>
      <ellipse rx={r * 1.05} ry={r * 0.75} fill={SOOT} opacity={0.4} />
      <ellipse cx={r * 0.15} cy={r * 0.2} rx={r * 0.8} ry={r * 0.45} fill="#5A1A10" opacity={0.35} />
      {[0, 1, 2].map((j) => <circle key={j} cx={num((noise(seed + j) - 0.5) * r * 1.6)} cy={num((noise(seed + j + 3) - 0.5) * r)} r={0.3} fill={GOLD} opacity={0.7} />)}
    </g>
  )
}

function Glint({ at: [x, y], r, delay }: { at: Pt; r: number; delay: number }) {
  return (
    <g transform={`translate(${num(x - r * 0.35)} ${num(y - r * 0.3)}) scale(${num(r * 1.4)})`}>
      <path className="red-glint" d={GLINT} fill="#FFF7D6" style={vars({ '--d': `${num(delay)}s` })} />
    </g>
  )
}

// As peças de um lugar, recortadas na faixa de placas (band), com o brilho piscando por cima, fora do recorte.
function Hoard({ pieces, n, band }: { pieces: Piece[]; n: number; band?: string }) {
  return (
    <g>
      <g clipPath={band}>{pieces.map((p, k) => (p.lost <= n ? <Socket key={k} {...p} /> : <Treasure key={k} {...p} />))}</g>
      {pieces.filter((p, k) => p.lost > n && k % 3 === 0).map((p, k) => <Glint key={k} at={p.at} r={p.r} delay={noise(p.seed) * 4} />)}
    </g>
  )
}

// Cicatriz velha e curada: o sulco, a pele lisa e clara por cima e o brilho da borda de cima.
function Scars({ d, w = 1 }: { d: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#2A0806" strokeWidth={2.1 * w} opacity={0.35} />
      <path d={d} stroke={SCAR} strokeWidth={0.9 * w} opacity={0.55} />
      <path d={d} stroke="#FFE2D2" strokeWidth={0.35 * w} opacity={0.5} transform="translate(-0.4 -0.4)" />
    </g>
  )
}

// Fio de sangue escorrendo de (x, y) para baixo, com a gota na ponta.
const trickle = ([x, y]: Pt, len: number, seed: number) => {
  const sway = (noise(seed) - 0.5) * 2
  return `M${num(x - 0.6)} ${num(y)}Q${num(x - 0.9 + sway)} ${num(y + len * 0.5)} ${num(x + sway * 0.6 - 0.5)} ${num(y + len)}Q${num(x + sway * 0.6)} ${num(y + len + 1.6)} ${num(x + sway * 0.6 + 0.6)} ${num(y + len)}Q${num(x + 0.9 + sway)} ${num(y + len * 0.5)} ${num(x + 0.6)} ${num(y)}Z`
}
// Ponta lascada de um cabo quebrado em x.
const splinter = (x: number, w = 1) => `M${num(x)} ${num(-0.5 * w)}L${num(x + 2 * w)} ${num(-0.9 * w)}L${num(x + 1 * w)} ${num(-0.2 * w)}L${num(x + 2.4 * w)} ${num(0.3 * w)}L${num(x + 0.9 * w)} ${num(0.4 * w)}L${num(x + 1.6 * w)} ${num(0.9 * w)}L${num(x)} ${num(0.5 * w)}Z`
// Ferida em lente ao longo de a–c–b, de meia largura w.
const lens = ([a, c, b]: Pt[], w: number) => {
  const len = dist(a, b)
  const [nx, ny] = [(b[1] - a[1]) / len, (a[0] - b[0]) / len]
  return `M${pt(a)}Q${pt([c[0] + nx * 2 * w, c[1] + ny * 2 * w])} ${pt(b)}Q${pt([c[0] - nx * 2 * w, c[1] - ny * 2 * w])} ${pt(a)}Z`
}

/**
 * Flecha dos gautas cravada: entra em at e o cabo sai na direção angle (graus) com len para fora, com as penas de ganso
 * amarradas e o entalhe da corda; broken a deixa quebrada pela metade (ele as parte ao se esfregar). O sangue escorre
 * da boca da ferida.
 */
function Arrow({ at: [x, y], angle, len, broken, seed }: { at: Pt; angle: number; len: number; broken: boolean; seed: number }) {
  const out = broken ? len * 0.45 : len
  return (
    <g>
      <path d={trickle([x, y + 0.8], 5 + noise(seed) * 5, seed)} fill={BLOOD} />
      <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(angle)})`}>
        <ellipse rx={2.2} ry={1.6} fill={GORE} />
        <ellipse rx={1.2} ry={0.9} fill={BLOOD} />
        <path d={`M0.6 1.4H${num(out * 0.8)}`} stroke={SOOT} strokeWidth={1.2} opacity={0.25} strokeLinecap="round" />
        <path d={`M0 0H${num(out)}`} stroke={SHAFT_DARK} strokeWidth={1.8} strokeLinecap="round" />
        <path d={`M0 0H${num(out)}`} stroke={SHAFT} strokeWidth={1} strokeLinecap="round" />
        <path d={`M1.5 -0.25H${num(out - 0.8)}`} stroke="#E6C89C" strokeWidth={0.3} opacity={0.7} />
        {broken ? <path d={splinter(out)} fill={SHAFT} stroke={SHAFT_DARK} strokeWidth={0.3} /> : (
          <g>
            <path d={`M${num(out - 8)} -0.4L${num(out - 3)} -2.8Q${num(out - 0.6)} -3 ${num(out)} -2.6L${num(out - 1.2)} -0.4Z`} fill={FEATHER} stroke={SHAFT_DARK} strokeWidth={0.3} />
            <path d={`M${num(out - 8)} 0.4L${num(out - 3)} 2.8Q${num(out - 0.6)} 3 ${num(out)} 2.6L${num(out - 1.2)} 0.4Z`} fill="#4A423C" stroke={SHAFT_DARK} strokeWidth={0.3} />
            <path d={[-2.2, -1.4, 1.4, 2.2].map((v) => `M${num(out - 6)} ${num(v * 0.35)}L${num(out - 4.4)} ${num(v)}M${num(out - 3.6)} ${num(v * 0.35)}L${num(out - 2)} ${num(v * 1.05)}`).join('')} stroke="#2E2824" strokeWidth={0.2} />
            <path d={`M${num(out - 8.6)} -0.7v1.4M${num(out - 0.9)} -0.7v1.4`} stroke="#3A2A1A" strokeWidth={0.45} />
            <path d={`M${num(out)} -0.6L${num(out + 0.9)} -0.3M${num(out)} 0.6L${num(out + 0.9)} 0.3`} stroke={SHAFT_DARK} strokeWidth={0.4} />
          </g>
        )}
      </g>
    </g>
  )
}

/**
 * Lança cravada: o alvado de ferro rebitado na boca da ferida (a folha ficou dentro) e o cabo de freixo pendendo para
 * fora, com os veios; quebrada, sobra o toco lascado.
 */
function Spear({ at: [x, y], angle, len, broken, seed }: { at: Pt; angle: number; len: number; broken: boolean; seed: number }) {
  const out = broken ? len * 0.4 : len
  return (
    <g>
      <path d={trickle([x - 1, y + 1.5], 9 + noise(seed) * 4, seed)} fill={BLOOD} />
      <path d={trickle([x + 1.4, y + 1], 5 + noise(seed + 2) * 3, seed + 2)} fill={BLOOD} />
      <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(angle)})`}>
        <ellipse rx={3.2} ry={2.3} fill={GORE} />
        {/* O cabo pesado balança na ferida a cada passo; quebrado, o toco fica firme. */}
        <g className={broken ? undefined : 'red-sway'}>
        <ellipse rx={2} ry={1.4} fill={BLOOD} />
        <path d={`M1 2.2H${num(out * 0.7)}`} stroke={SOOT} strokeWidth={1.8} opacity={0.22} strokeLinecap="round" />
        <path d="M-0.5 -1.5L7 -1.1L7 1.1L-0.5 1.5Z" fill="url(#red-iron)" stroke={IRON_DARK} strokeWidth={0.4} />
        <circle cx={4.5} r={0.45} fill={IRON_DARK} />
        <path d="M1.5 -1.2H6.5" stroke="#D8DEE2" strokeWidth={0.35} opacity={0.7} />
        <path d={`M7 0H${num(out)}`} stroke={SHAFT_DARK} strokeWidth={2.5} strokeLinecap={broken ? 'butt' : 'round'} />
        <path d={`M7 0H${num(out)}`} stroke={SHAFT} strokeWidth={1.6} strokeLinecap={broken ? 'butt' : 'round'} />
        <path d={`M8 -0.35H${num(out - 1)}M10 0.3H${num(out - 3)}`} stroke="#6A4C2C" strokeWidth={0.2} strokeDasharray="5 2 9 3" />
        <path d={`M8 -0.55H${num(out - 0.8)}`} stroke="#E6C89C" strokeWidth={0.35} opacity={0.6} />
        {broken && <path d={splinter(out, 1.6)} fill={SHAFT} stroke={SHAFT_DARK} strokeWidth={0.3} />}
        </g>
      </g>
    </g>
  )
}

// Furo de flecha quebrada rente à pele, nas patas e na cauda (que recortam o que passa da pele): a boca da ferida, o
// toco lascado e o sangue escorrendo.
function Puncture({ at: [x, y], angle, seed }: { at: Pt; angle: number; seed: number }) {
  return (
    <g>
      <path d={trickle([x, y + 0.8], 4 + noise(seed) * 4, seed)} fill={BLOOD} />
      <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(angle)})`}>
        <ellipse rx={1.9} ry={1.4} fill={GORE} />
        <path d="M0 0H3.6" stroke={SHAFT_DARK} strokeWidth={1.7} />
        <path d="M0 0H3.6" stroke={SHAFT} strokeWidth={0.9} />
        <path d={splinter(3.6, 0.8)} fill={SHAFT} stroke={SHAFT_DARK} strokeWidth={0.25} />
      </g>
    </g>
  )
}

/*
 * Cabeça (coordenadas do crânio do Dragon, antes do HEAD_FIT). Escamas labiais ao longo dos dois lábios, um pouco
 * maiores que as do focinho; a fuligem do fogo em volta da narina e na frente dos lábios; o arco da bochecha modelado
 * em luz e sombra; as pregas em volta do olho; três cicatrizes velhas de garra no focinho.
 */
const LIP = curveOf(UPPER, 5)
const CHIN_LIP = curveOf(JAW, 0)
// Fileira de escamas ao longo da borda c: arcos de borda a borda, erguidos rise para dentro.
const scaleRow = (c: Pt[], count: number, rise: number) => samples(count).slice(0, -1).map((t) => {
  const [a, b] = [at(c, t), at(c, t + 1 / count)]
  const { nx, ny } = frame(c, t + 0.5 / count)
  return `M${pt(a)}Q${pt([(a[0] + b[0]) / 2 + nx * rise, (a[1] + b[1]) / 2 + ny * rise])} ${pt(b)}`
}).join('')
const LABIALS = scaleRow(LIP, 14, -3.6)
const INFRALABIALS = scaleRow(CHIN_LIP, 12, 3.2)
const LIP_EDGE = `M${pt(LIP[0])}C${pt(LIP[1])} ${pt(LIP[2])} ${pt(LIP[3])}`
const SNOUT_SCARS = 'M168 88.5Q173 96 175 106M178.5 87Q184 95 186.5 105M189 85.5Q194 93 197.5 102.5'
// Pregas da pálpebra: a de baixo, a da quina de trás e a de dentro.
const LID_FOLDS = 'M217 91.6Q229 95.6 243 90.6M245 83.4Q251 84.4 255 88.6M213.6 89.6Q211.6 86.4 213.4 83.2M219 93.8Q230 97.4 241 93.6'
// Arco da bochecha: o alto aceso e a sombra embaixo, entre o olho e a quina da boca.
const CHEEK_LIGHT = 'M238 97Q256 93 276 98Q258 99.5 238 97Z'
const CHEEK_SHADE = 'M236 101Q258 105 280 102Q260 108 236 101Z'
// Narina: a borda de cima, acesa pelo fogo de dentro, e o ar quente tremendo em cima.
const NOSTRIL_RIM = 'M144.5 98.2Q150 100.6 155.6 97.6'
const SHIMMER = ['M146 90q1.5 -1.6 0 -3.2q-1.5 -1.6 0 -3.2', 'M150 89q1.5 -1.6 0 -3.2q-1.5 -1.6 0 -3.2q1.5 -1.6 0 -3.2']

/*
 * Chifre de cá: os sulcos de crescimento ao comprido, a fuligem na raiz e a pele enrugada em volta dela, por cima do
 * chifre do Dragon (a espinha dele vai de 274,84 a 354,30). Quebrado da faixa 2 em diante, só até onde sobra.
 */
const HORN_SPINE: Pt[] = [[274, 84], [300, 64], [330, 54], [354, 30]]
const hornGroove = (side: number, t0: number, t1: number) => samples(8).map((u, k) => {
  const t = t0 + (t1 - t0) * u
  const [x, y] = at(HORN_SPINE, t)
  const { nx, ny } = frame(HORN_SPINE, t)
  const w = side * 8 * (1 - t) * 0.45
  return `${k ? 'L' : 'M'}${pt([x + nx * w, y + ny * w])}`
}).join('')
const HORN_COLLAR = 'M268 88Q272 80 281 79M266 85Q269 78 276 76M271 90Q277 85 284 86'

/*
 * Nægling, a espada "velha e cinzenta" do Beowulf, partiu no crânio dele: o toco da lâmina ficou cravado no alto da
 * cabeça, atrás do olho, com o padrão serpenteado da solda damasquinada, o sulco do meio e a ponta lascada; as
 * escamas racharam em volta e o sangue desce pela têmpora.
 */
const NAEGLING_AT: Pt = [258, 72]
const SKULL_CRACKS = 'M258 72L252.5 76.5L249 76M258 72L263 77.5L266.5 77M258 72L255 67.6M258 72L262.5 68.4L265 69'
const WELD = samples(10).slice(0, -1).map((u) => `M${num(1 + u * 22)} -2q1.2 1 2.4 0M${num(1 + u * 22)} 2q1.2 -1 2.4 0M${num(2 + u * 22)} -1q0.6 0.5 1.2 0`).join('')

function Naegling() {
  const [x, y] = NAEGLING_AT
  return (
    <g>
      <path d={blob([x, y + 0.5], 4, 2.6, 4600, 0.5)} fill={GORE} />
      <path d={SKULL_CRACKS} fill="none" stroke={GORE} strokeWidth={0.8} strokeLinecap="round" />
      <path d={SKULL_CRACKS} fill="none" stroke="#FFC9B2" strokeWidth={0.3} opacity={0.3} transform="translate(-0.4 -0.4)" />
      <path d={trickle([x - 2, y + 2], 7, 4610)} fill={BLOOD} />
      <path d={trickle([x + 1.5, y + 2.4], 11, 4620)} fill={BLOOD} />
      <g transform={`translate(${x} ${y}) rotate(-104)`}>
        <path d="M-3 -3.9L24 -3.4L25.8 -1.8L28.8 -2.4L27 0.2L29.6 1.6L25 3.1L-3 3.9Z" fill="url(#red-blade)" stroke="#16181A" strokeWidth={0.5} strokeLinejoin="round" />
        <path d={WELD} fill="none" stroke="#5A6268" strokeWidth={0.35} opacity={0.8} />
        <path d="M-2 0L23 0" stroke="#3A4046" strokeWidth={1.6} opacity={0.75} />
        <path d="M-2 -0.7L22.5 -0.7" stroke="#C8D0D6" strokeWidth={0.3} opacity={0.6} />
        <path d="M-2 -3.5L23.6 -3.1" stroke="#EEF2F4" strokeWidth={0.4} opacity={0.75} />
        <path d="M-3 -3.9L3.5 -3.8L3.5 3.8L-3 3.9Z" fill={BLOOD} opacity={0.75} />
        <path d="M25.8 -1.8L27 0.2L25 3.1" fill="none" stroke="#E8ECEE" strokeWidth={0.3} opacity={0.7} />
      </g>
    </g>
  )
}

/*
 * Presas que pingam: o veneno (attor) da presa grande e da do meio, desde o começo; depois de morder o rei no pescoço
 * (BITE), sangue com o veneno.
 */
const FANG_TIPS: Pt[] = [[163.6, 122.4], [197.6, 121.9]]

const GUM_BLOOD = [156, 163, 171, 179, 188, 197, 206].map((x) => {
  const y = 112.8 + (x - 150) * 0.045
  return `M${num(x - 2.6)} ${num(y - 0.2)}Q${num(x)} ${num(y + 2.6 + noise(x) * 1.6)} ${num(x + 2.6)} ${num(y - 0.2)}Z`
}).join('')

function Drips({ n }: { n: number }) {
  const [color, sheen] = n >= BITE ? [BLOOD, '#E0705A'] : [VENOM, '#F4F8C0']
  return (
    <g>
      {FANG_TIPS.map(([x, y], k) => (
        <g key={k}>
          <path d={`M${num(x - 0.7)} ${num(y - 1)}Q${num(x - 1)} ${num(y + 1.8)} ${num(x)} ${num(y + 2.8)}Q${num(x + 1)} ${num(y + 1.8)} ${num(x + 0.7)} ${num(y - 1)}Z`} fill={color} opacity={0.9} />
          <circle cx={x - 0.3} cy={y + 1.4} r={0.35} fill={sheen} opacity={0.8} />
          {!STILL && <circle className="red-drip" cx={x} cy={y + 3.2} r={0.95} fill={color} style={vars({ '--dy': '34px', '--t': `${num(1.9 + k * 0.8)}s`, '--d': `${num(k * 1.1)}s` })} />}
        </g>
      ))}
      {n >= BITE && <path d="M176 116Q178 121 176.5 124Q175 121 176 116ZM212 117Q213.5 121 212 123Q210.6 121 212 117Z" fill={BLOOD} opacity={0.85} />}
      {/* Depois da mordida, o sangue do rei na base dos dentes da frente, mais escuro nas frestas. */}
      {n >= BITE && <path d={GUM_BLOOD} fill={BLOOD} opacity={0.7} />}
    </g>
  )
}

function Head({ n, s, jaw }: { n: number; s: number; jaw: JawMotion }) {
  const alive = n < STEPS
  const horn = s < 2 ? 0.92 : 0.62
  return (
    <g>
      <ellipse cx={151} cy={97} rx={11} ry={6} fill="url(#red-soot)" />
      <ellipse cx={178} cy={111.5} rx={28} ry={3.6} fill="url(#red-soot)" opacity={0.7} />
      <path d={CHEEK_LIGHT} fill="#FFC2A6" opacity={0.16} />
      <path d={CHEEK_SHADE} fill="#1A0605" opacity={0.22} />
      <path d={LABIALS} fill="none" stroke={EDGE} strokeWidth={0.5} opacity={0.55} />
      <path d={LABIALS} fill="none" stroke="#FFC9B2" strokeWidth={0.35} opacity={0.28} transform="translate(0 -0.6)" />
      {/* O fundo aceso da boca ilumina a borda do lábio quando ela abre para o fogo. */}
      {alive && <path d={LIP_EDGE} fill="none" stroke={FIRE} strokeWidth={1.1} strokeLinecap="round" opacity={0}>{jaw.sync('opacity', '0', '0.75')}</path>}
      <Scars d={SNOUT_SCARS} />
      <path d={LID_FOLDS} fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.45} />
      <path d={LID_FOLDS} fill="none" stroke="#FFC9B2" strokeWidth={0.3} strokeLinecap="round" opacity={0.25} transform="translate(0 -0.5)" />
      <path d={hornGroove(1, 0.08, horn) + hornGroove(-1, 0.12, horn - 0.06)} fill="none" stroke="#4E3F33" strokeWidth={0.5} opacity={0.55} />
      <path d={hornGroove(0.4, 0.1, horn - 0.1)} fill="none" stroke="#F4E6CC" strokeWidth={0.35} opacity={0.4} />
      <ellipse cx={276} cy={83} rx={7} ry={4.5} fill="url(#red-soot)" opacity={0.8} />
      <path d={HORN_COLLAR} fill="none" stroke={EDGE} strokeWidth={0.55} strokeLinecap="round" opacity={0.5} />
      <path d={NOSTRIL_RIM} fill="none" stroke={FIRE} strokeWidth={0.6} opacity={alive ? 0.55 : 0} />
      {/* Na baforada a narina abre e acende por dentro. */}
      {alive && <path d="M146 97.8Q150.5 101 155 97.4Q150.5 99.4 146 97.8Z" fill={FIRE_CORE} opacity={0}>{jaw.sync('opacity', '0', '0.8')}</path>}
      {/* E uma baba de fogo pende do lábio da frente enquanto a boca está aberta. */}
      {alive && <path d="M153.4 113Q152.6 117 154 119.6Q155.4 117 154.6 113Z" fill={FIRE} opacity={0}>{jaw.sync('opacity', '0', '0.9')}</path>}
      {alive && !STILL && SHIMMER.map((d, k) => <path key={k} className="red-shimmer" d={d} fill="none" stroke="#FFD8B0" strokeWidth={0.5} style={vars({ '--d': `${num(k * 0.7)}s` })} />)}
      {alive && s < 3 && <circle className="red-furnace" cx={233} cy={86.2} r={8.5} fill="url(#red-eyeglow)" />}
      {/* O incêndio refletido na curva de baixo do olho e o brilho úmido da pálpebra. */}
      {alive && s < 3 && <path d="M228.5 89.2Q233.5 90.6 237.8 88.2" fill="none" stroke="#FFB070" strokeWidth={0.6} strokeLinecap="round" opacity={0.75} />}
      {alive && <path d="M222 87.4Q229 82 240 83.4" fill="none" stroke="#FFE2D2" strokeWidth={0.3} opacity={0.35} />}
      {n >= NAEGLING && <Naegling />}
      {alive && <Drips n={n} />}
    </g>
  )
}

// Mandíbula: as escamas do lábio de baixo, a fuligem embaixo da frente, a mossa velha de uma mordida e o ouro grudado
// no queixo, onde ele apoia a cabeça no monte.
function Jaw({ n }: { n: number }) {
  return (
    <g>
      <ellipse cx={172} cy={122} rx={20} ry={3.4} fill="url(#red-soot)" opacity={0.75} />
      <path d={INFRALABIALS} fill="none" stroke={EDGE} strokeWidth={0.5} opacity={0.5} />
      <path d={INFRALABIALS} fill="none" stroke="#FFC9B2" strokeWidth={0.3} opacity={0.22} transform="translate(0 0.5)" />
      <Scars d="M206 128.5Q210.5 131.6 216.5 130.4M210 126.6Q212 128 214.5 127.8" w={0.8} />
      <Hoard pieces={CHIN_HOARD} n={n} band="url(#red-chin-band)" />
      <Hoard pieces={CHEEK_HOARD} n={n} />
    </g>
  )
}

/*
 * Pescoço (coordenadas do Dragon). A brasa luz entre as placas da garganta, o caminho do fogo até a boca; as pregas
 * da garganta embaixo da mandíbula e as da nuca, onde o pescoço dobra; o ouro grudado nas placas; a cinza das casas
 * assentando no alto. As feridas: o corte da faixa 1 do Dragon, as flechas e a lança no peito.
 */
const GULAR_FOLDS = 'M262 124Q270 121 276 126M264 131Q273 127 280 133M268 139Q277 134 285 140M273 146Q282 142 290 147'
const NAPE_FOLDS = 'M298 112Q304 110 306 116M304 118Q311 116 313 122M310 124Q318 123 320 129'
const NECK_CUT = 'M294 138 Q303 146 310 156 M303 134 Q312 142 319 152'
const NECK_SCAR = 'M336 168Q330 180 333 192M341 172Q337 181 339 189'
// Flechas no pescoço (entrada, ângulo do cabo, comprimento, degrau) e a lança no peito, tortas para quem atirou de baixo.
const NECK_ARROWS: [Pt, number, number, number][] = [[[328, 168], 158, 19, ARROW], [[284, 124], 168, 16, VOLLEY]]
const BREAST_SPEAR: [Pt, number, number] = [[341, 212], 128, 44]

// Cinza assentando no dorso: n flocos ao longo da borda c, a depth para dentro (side escolhe o lado da normal).
const ashOf = (c: Pt[], side: number, count: number, seed: number) => Array.from({ length: count }, (_, k): [Pt, number] => {
  const t = noise(seed + k)
  const [x, y] = at(c, t)
  const { nx, ny } = frame(c, t)
  const depth = 1.5 + noise(seed + k + 50) * 7
  return [[x + nx * depth * side, y + ny * depth * side], 0.4 + noise(seed + k + 90) * 0.6]
})
const NECK_ASH = ashOf(curveOf(NECK, 0), -1, 24, 4700)
const BACK_ASH = [...ashOf(curveOf(TORSO, 0), 1, 20, 4750), ...ashOf(curveOf(TORSO, 1), 1, 22, 4800)]
const ashCount = (n: number) => Math.max(0, n - 2) * 3

function Ash({ flakes, n }: { flakes: [Pt, number][]; n: number }) {
  return (
    <g fill={ASH}>
      {/* Uma em cada seis é uma brasa do colmo que caiu nele e ainda arde. */}
      {flakes.slice(0, ashCount(n)).map(([[x, y], r], k) => (k % 6 === 0
        ? <ellipse key={k} className="red-furnace" cx={num(x)} cy={num(y)} rx={num(r * 0.8)} ry={num(r * 0.5)} fill={FIRE} style={vars({ animationDelay: `${-k * 0.3}s` })} />
        : <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(r)} ry={num(r * 0.6)} opacity={0.35 + (k % 3) * 0.15} />))}
    </g>
  )
}

/*
 * Na baforada, a brasa da garganta e do peito sobe junto com a boca: no relógio do fogo do Dragon, acende quando a
 * mandíbula abre (de 1 a 1,25 s de cada FIRE_EVERY[s]) e apaga quando fecha (de 2,3 a 2,6 s). Sem baforada, nada.
 */
function Flare({ s, children }: { s: number; children: ReactNode }) {
  const clock = useContext(ClockContext)
  const fire = STILL ? 0 : FIRE_EVERY[s]
  if (fire === 0) return null
  return (
    <g opacity={0}>
      <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes={[0, 1, 1.25, 2.3, 2.6, fire].map((t) => (t / fire).toFixed(3)).join(';')} dur={`${fire}s`} begin={clock.run('fire', fire, true)} repeatCount="indefinite" />
      {children}
    </g>
  )
}

function Neck({ n, s }: { n: number; s: number }) {
  const heat = heatOf(n)
  return (
    <g>
      {heat > 0 && (
        <g clipPath="url(#dragon-neck-clip)" opacity={heat}>
          {[[270, 128, 14], [288, 156, 16], [310, 184, 16], [334, 212, 14]].map(([x, y, r], k) => <ellipse key={k} className="red-furnace" cx={x} cy={y} rx={r} ry={r * 0.6} fill="url(#red-furnace)" style={vars({ animationDelay: `${-k * 0.35}s` })} />)}
          <path className="red-furnace" d={THROAT_PLATES.seams} fill="none" stroke={FIRE} strokeWidth={0.9} opacity={0.55} />
          <Flare s={s}>
            <path d={THROAT_PLATES.band} fill={FIRE} opacity={0.22} />
            <path d={THROAT_PLATES.seams} fill="none" stroke={FIRE_CORE} strokeWidth={1.3} />
          </Flare>
        </g>
      )}
      <path d={GULAR_FOLDS} fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.45} />
      <path d={GULAR_FOLDS} fill="none" stroke="#FFC9B2" strokeWidth={0.3} strokeLinecap="round" opacity={0.22} transform="translate(0 -0.6)" />
      <path d={NAPE_FOLDS} fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.4} />
      <Hoard pieces={THROAT_HOARD} n={n} band="url(#red-throat-band)" />
      <Scars d={NECK_SCAR} />
      {RAW.slice(0, 2).filter(([, , , , from]) => from <= n).map(([p, rx, ry, turn], k) => <Raw key={k} at={p} rx={rx} ry={ry} turn={turn} seed={5170 + k * 11} />)}
      <Ash flakes={NECK_ASH} n={n} />
      {s >= 1 && (
        <g fill="none" strokeLinecap="round">
          <path d={NECK_CUT} stroke="#2E0807" strokeWidth={3.2} />
          <path d={NECK_CUT} stroke="#B3332A" strokeWidth={1.3} />
        </g>
      )}
      {NECK_ARROWS.filter(([, , , from]) => from <= n).map(([p, angle, len], k) => <Arrow key={k} at={p} angle={angle} len={len} broken={n >= PIERCED} seed={4900 + k * 5} />)}
      {n >= SPEAR && <Spear at={BREAST_SPEAR[0]} angle={BREAST_SPEAR[1]} len={BREAST_SPEAR[2]} broken={n >= BITE} seed={4920} />}
    </g>
  )
}

/*
 * Tronco. A brasa do peito entre as placas do ventre, a cinza no dorso e o tesouro grudado no ventre, que solta peças a
 * cada golpe (deixando a escama crua). Por cima, as garradas do Dragon (Wounds), as flechas no flanco, o golpe do
 * Wiglaf no ventre, de onde o fogo vaza, e o corte do Beowulf no meio, com a faca ainda cravada.
 */
// Flechas no flanco, entre a pata da frente e a coxa (que cobre o resto): uma embaixo das garradas, outra no alto do
// ombro, com o cabo por cima do dorso.
const FLANK_ARROWS: [Pt, number, number][] = [[[404, 223], 194, 17], [[392, 176], 214, 16]]
// O golpe do Wiglaf, "um pouco mais baixo" (verso 2699): entre as placas do ventre, logo atrás da pata da frente.
const STAB: Pt[] = [[388, 244], [397, 241], [407, 244]]
// O corte do Beowulf "no meio" do dragão (verso 2705), mais para trás, com o seax cravado na ponta.
const CUT: Pt[] = [[412, 234], [428, 231], [444, 236]]
const SEAX_AT: Pt = [440, 235]
// Pó de ouro preso entre as escamas do flanco baixo, logo acima das placas, mais denso perto delas.
const FLANK_DUST = Array.from({ length: 34 }, (_, k): [Pt, number] => {
  const t = noise(k + 5070) * 0.75
  const [x, y] = at(curveOf(TORSO, 4), t)
  return [[x + (noise(k + 5080) - 0.5) * 3, y - 13 - Math.pow(noise(k + 5090), 2) * 22], 0.25 + noise(k + 5100) * 0.35]
})
// Cicatrizes velhas no ombro, de outras brigas, debaixo das feridas novas.
const SHOULDER_SCARS = 'M372 182Q384 188 390 200M368 190Q378 196 382 208'
// Placas chamuscadas e riscos claros nas do ventre, de se arrastar sobre o ouro.
const PLATE_SCRATCHES = samples(16).slice(1, -1).map((t, k) => {
  const [x, y] = at(curveOf(TORSO, 4), t * 0.8)
  const dy = 3 + noise(k + 5000) * 6
  return `M${num(x - 1.5)} ${num(y - dy)}l${num(2.5 + noise(k + 5010) * 2)} ${num(-1 - noise(k + 5020) * 2)}`
}).join('')

/*
 * Escamas arrancadas por um golpe de raspão: a pele crua e rosada por baixo, a borda das escamas que sobraram
 * levantada e o sangue brotando em pontinhos; from é o degrau em que abre.
 */
const RAW: [Pt, number, number, number, number][] = [[[318, 176], 6, 3.4, 30, SPEAR], [[294, 136], 4.5, 2.6, 40, NAEGLING], [[430, 212], 5, 3, -10, VOLLEY]]

function Raw({ at: [x, y], rx, ry, turn, seed }: { at: Pt; rx: number; ry: number; turn: number; seed: number }) {
  return (
    <g>
      <path d={blob([x, y], rx + 0.9, ry + 0.8, seed, 0.6, turn)} fill={EDGE} opacity={0.75} />
      <path d={blob([x, y], rx, ry, seed + 3, 0.6, turn)} fill="#9E4038" />
      <path d={blob([x - rx * 0.2, y - ry * 0.25], rx * 0.6, ry * 0.4, seed + 5, 0.4, turn)} fill="#E08A7A" opacity={0.35} />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={num(x + (noise(seed + k) - 0.5) * rx * 1.2)} cy={num(y + (noise(seed + k + 9) - 0.5) * ry)} r={0.45} fill={BLOOD} />)}
    </g>
  )
}

/*
 * Ferida funda com o fogo de dentro: o halo da brasa em volta, o lábio escuro, a carne, o fundo e, no meio, a fresta
 * acesa; apagada na derrota. A borda de baixo, molhada, pega a luz.
 */
function Rift({ lip, w, live }: { lip: Pt[]; w: number; live: boolean }) {
  const [a, c, b] = lip
  return (
    <g>
      <ellipse cx={c[0]} cy={c[1] + 1} rx={dist(a, b) * 0.75} ry={w * 2.2} fill="url(#red-scorch)" />
      {live && <ellipse className="red-furnace" cx={c[0]} cy={c[1] + 1} rx={dist(a, b) * 0.7} ry={w * 2} fill="url(#red-furnace)" />}
      <path d={lens(lip, w + 0.8)} fill={GORE} />
      <path d={lens(lip, w)} fill="#8E211A" />
      <path d={lens(lip, w * 0.75)} fill="#2A0403" />
      {live && <path className="red-furnace" d={lens(lip, w * 0.28)} fill="url(#red-molten)" />}
      <path d={`M${pt(a)}Q${pt([c[0], c[1] + w * 2])} ${pt(b)}`} fill="none" stroke="#D9584A" strokeWidth={0.6} opacity={0.8} />
    </g>
  )
}

/*
 * O fogo que vaza da ferida derrete o ouro grudado em volta: filetes dourados escorrendo das placas até a borda do
 * ventre, com uma gota pendurada na ponta, e os que esfriaram, foscos.
 */
const MELT: [Pt, number][] = [[[384, 240], 6], [[392, 238], 9], [[401, 239], 7], [[410, 241], 5]]

function Stab({ live }: { live: boolean }) {
  return (
    <g>
      {MELT.map(([p, len], k) => (
        <g key={k}>
          <path d={trickle(p, len, 5035 + k)} fill={live ? GOLD : GOLD_DARK} opacity={live ? 0.95 : 0.7} />
          {live && <ellipse cx={p[0] - 0.3} cy={p[1] + len * 0.4} rx={0.3} ry={len * 0.25} fill={GOLD_LIGHT} opacity={0.8} />}
        </g>
      ))}
      <Rift lip={STAB} w={2.6} live={live} />
      <path d={trickle([398, 245], 7, 5030)} fill={live ? FIRE_DEEP : BLOOD} />
    </g>
  )
}

/*
 * O seax, a faca de um gume que o Beowulf trazia na cota de malha: quase toda a lâmina dentro do corte, a virola de
 * bronze, o cabo de chifre com os anéis entalhados e o botão de bronze.
 */
function Seax({ live }: { live: boolean }) {
  return (
    <g>
      <Rift lip={CUT} w={2.2} live={live} />
      <path d={trickle([420, 237], 6, 5040)} fill={BLOOD} />
      <path d={trickle([433, 237], 9, 5050)} fill={BLOOD} />
      <g transform={`translate(${pt(SEAX_AT)}) rotate(-58)`}>
        <path d="M-2 -1.7L5 -1.5L5 1.3L-2 1.9Z" fill="url(#red-iron)" stroke={IRON_DARK} strokeWidth={0.35} />
        <path d="M5 -2.1H6.6V1.9H5Z" fill="#B07A3A" stroke="#3A2410" strokeWidth={0.35} />
        <path d="M6.6 -1.6Q11 -2 15.2 -1.4V1.4Q11 1.8 6.6 1.5Z" fill="#CDBB98" stroke="#3A2E20" strokeWidth={0.4} />
        <path d="M8.4 -1.75V1.65M10.4 -1.8V1.7M12.4 -1.7V1.6M14.2 -1.5V1.45" stroke="#7A6A50" strokeWidth={0.35} />
        <path d="M7 -1.1Q11 -1.5 15 -1" stroke="#F4EAD4" strokeWidth={0.35} opacity={0.7} />
        <path d="M15.2 -1.6Q17.4 -1.2 17.4 0Q17.4 1.2 15.2 1.6Z" fill="#B07A3A" stroke="#3A2410" strokeWidth={0.35} />
        <path d="M-2 1.9L5 1.3" stroke={BLOOD} strokeWidth={1} />
      </g>
    </g>
  )
}

function Torso({ n, s }: { n: number; s: number }) {
  const heat = heatOf(n)
  return (
    <g>
      {heat > 0 && (
        <g clipPath="url(#dragon-torso-clip)" opacity={heat}>
          <ellipse className="red-furnace" cx={404} cy={246} rx={58} ry={16} fill="url(#red-furnace)" />
          <ellipse className="red-furnace" cx={360} cy={232} rx={26} ry={14} fill="url(#red-furnace)" style={vars({ animationDelay: '-0.9s' })} />
          <path className="red-furnace" d={BELLY_PLATES.seams} fill="none" stroke={FIRE} strokeWidth={0.8} opacity={0.5} />
          <Flare s={s}><path d={BELLY_PLATES.seams} fill="none" stroke={FIRE_CORE} strokeWidth={1} opacity={0.7} /></Flare>
        </g>
      )}
      <g clipPath="url(#red-belly-band)">
        <path d={PLATE_SCRATCHES} fill="none" stroke="#FFE4BE" strokeWidth={0.35} opacity={0.45} strokeLinecap="round" />
      </g>
      <g clipPath="url(#dragon-torso-clip)" fill={GOLD}>
        {FLANK_DUST.map(([[x, y], r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} opacity={0.45 + (k % 4) * 0.12} />)}
      </g>
      <Scars d={SHOULDER_SCARS} w={0.9} />
      {n >= RAW[2][4] && <Raw at={RAW[2][0]} rx={RAW[2][1]} ry={RAW[2][2]} turn={RAW[2][3]} seed={5195} />}
      <Hoard pieces={BELLY_HOARD} n={n} band="url(#red-belly-band)" />
      <Ash flakes={BACK_ASH} n={n} />
      {s >= 1 && <Wounds s={s} />}
      {n >= FLANK && FLANK_ARROWS.map(([p, angle, len], k) => <Arrow key={k} at={p} angle={angle} len={len} broken={n >= PIERCED && k === 0} seed={5060 + k * 5} />)}
      {n >= WIGLAF && <Stab live={n < STEPS} />}
      {n >= SEAX && <Seax live={n < STEPS} />}
    </g>
  )
}

/*
 * Patas (coordenadas de repouso de FRONT_LIMB e HIND_LIMB, por baixo da pele recortada). Na coxa e no braço, o cotovelo
 * e o joelho polidos e dourados de roçar no ouro e a luz e a sombra do músculo; na traseira, os furos da saraivada. Na
 * canela e no metatarso, os escudos largos da frente; na canela da frente, o furo da flecha.
 */
const POLISH: Record<'front' | 'hind', [Pt, number, number]> = { front: [[373, 238], 7, 4.5], hind: [[471, 243], 9, 6] }
const THIGH_LIGHT = 'M478 206Q496 198 510 210Q494 206 480 214Z'
const THIGH_GROOVE = 'M508 214Q496 228 480 240'
const ARM_SCAR = 'M361 205Q365.5 213 364.5 222'
const HIND_PUNCTURES: [Pt, number][] = [[[500, 216], 190], [[488, 228], 176]]
const FRONT_PUNCTURE: [Pt, number] = [[368, 262], 200]

// Escudos (escamas largas e transversais) na frente do osso de a a b, de meia largura half: arcos de borda a borda.
const scutes = (a: Pt, b: Pt, half: number, count: number) => {
  const len = dist(a, b)
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
  const [nx, ny] = [-uy, ux]
  return samples(count).slice(0, -1).map((t) => {
    const edge = (f: number): Pt => [a[0] + (b[0] - a[0]) * f + nx * half * 0.92, a[1] + (b[1] - a[1]) * f + ny * half * 0.92]
    const [p, q] = [edge(t), edge(t + 1 / count)]
    return `M${pt(p)}Q${pt([(p[0] + q[0]) / 2 - nx * half * 0.5, (p[1] + q[1]) / 2 - ny * half * 0.5])} ${pt(q)}`
  }).join('')
}
const SCUTES = {
  front: ['', scutes(FRONT_LIMB.rest[1], FRONT_LIMB.rest[2], FRONT_LIMB.half[1], 6), scutes(FRONT_LIMB.rest[2], FRONT_LIMB.rest[3], FRONT_LIMB.half[2], 4)],
  hind: ['', scutes(HIND_LIMB.rest[1], HIND_LIMB.rest[2], HIND_LIMB.half[1], 7), scutes(HIND_LIMB.rest[2], HIND_LIMB.rest[3], HIND_LIMB.half[2], 5)],
}

function Limb({ kind, n }: { kind: 'front' | 'hind'; n: number }) {
  const [[x, y], rx, ry] = POLISH[kind]
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#red-polish)" />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={num(x + (noise(k + 5100) - 0.5) * rx * 1.4)} cy={num(y + (noise(k + 5110) - 0.5) * ry * 1.2)} r={0.35} fill={GOLD_LIGHT} opacity={0.8} />)}
      {kind === 'hind' && (
        <>
          <path d={THIGH_LIGHT} fill="#FFC2A6" opacity={0.14} />
          <path d={THIGH_GROOVE} fill="none" stroke="#1A0605" strokeWidth={1.4} strokeLinecap="round" opacity={0.2} />
          {n >= VOLLEY && HIND_PUNCTURES.map(([p, angle], k) => <Puncture key={k} at={p} angle={angle} seed={5120 + k * 3} />)}
        </>
      )}
      {kind === 'front' && <Scars d={ARM_SCAR} w={0.9} />}
    </g>
  )
}

// Fuligem nos pés, de andar pelas casas queimando: sobe do tornozelo, mais alta a cada degrau.
const sootOf = (n: number) => Math.min(1, Math.max(0, n - 2) / 8)

function Shin({ kind, k, n }: { kind: 'front' | 'hind'; k: number; n: number }) {
  const limb = kind === 'front' ? FRONT_LIMB : HIND_LIMB
  const [ax, ay] = limb.rest[3]
  return (
    <g>
      {k === 2 && n > 2 && <ellipse cx={ax} cy={ay} rx={limb.half[2] * 1.8} ry={dist(limb.rest[2], limb.rest[3]) * (0.4 + 0.6 * sootOf(n))} fill="url(#red-soot)" opacity={0.5 + 0.4 * sootOf(n)} />}
      <path d={SCUTES[kind][k]} fill="none" stroke={EDGE} strokeWidth={0.55} opacity={0.55} />
      <path d={SCUTES[kind][k]} fill="none" stroke="#FFC9B2" strokeWidth={0.3} opacity={0.25} transform="translate(0.5 0.3)" />
      {kind === 'front' && k === 1 && n >= PIERCED && <Puncture at={FRONT_PUNCTURE[0]} angle={FRONT_PUNCTURE[1]} seed={5140} />}
    </g>
  )
}

// Cauda (coordenadas de cada vértebra): o ouro na barriga das primeiras, a cicatriz velha da sexta e o furo da lança
// que pegou a terceira.
// Barriga das vértebras do meio, que arrasta no chão: escamas gastas, riscadas ao comprido.
const TAIL_SCUFF = (k: number) => samples(4).slice(1).map((u) => `M${num(TAIL_LEN[k] * (u - 0.2))} ${num(TAIL_HALF[k] * (0.72 + u * 0.12))}h${num(TAIL_LEN[k] * 0.3)}`).join('')
const TAIL_SCAR = (k: number) => `M${num(TAIL_LEN[k] * 0.2)} ${num(-TAIL_HALF[k] * 0.5)}Q${num(TAIL_LEN[k] * 0.5)} ${num(-TAIL_HALF[k] * 0.1)} ${num(TAIL_LEN[k] * 0.85)} ${num(TAIL_HALF[k] * 0.2)}`

function TailPiece({ k, n }: { k: number; n: number }) {
  return (
    <g>
      <Hoard pieces={TAIL_HOARD[k] ?? []} n={n} />
      {k === 5 && <Scars d={TAIL_SCAR(k)} w={0.8} />}
      {k >= 3 && k <= 6 && <path d={TAIL_SCUFF(k)} fill="none" stroke="#E8C8B0" strokeWidth={0.4} strokeLinecap="round" opacity={0.4} />}
      {k === 2 && n >= PIERCED && <Puncture at={[TAIL_LEN[2] * 0.55, -TAIL_HALF[2] * 0.15]} angle={-150} seed={5160} />}
    </g>
  )
}

/*
 * Asa (as formas de id): a luz do fogo de baixo atravessando a membrana, os vasos com o halo do sangue contra a luz e
 * a rede de capilares; da saraivada em diante, os furos das flechas, de borda chamuscada, crescendo um a cada golpe.
 */
const CAPILLARIES = Array.from({ length: 40 }, (_, k) => {
  const [x, y] = [6 + noise(k + 5200) * 88, 6 + noise(k + 5210) * 88]
  const a = 0.5 + noise(k + 5220) * 1.1
  const len = 5 + noise(k + 5230) * 8
  const p = (f: number, da: number): Pt => [x + Math.cos(a + da) * len * f, y + Math.sin(a + da) * len * f]
  return `M${num(x)} ${num(y)}Q${pt(p(0.5, 0.25))} ${pt(p(1, 0))}M${pt(p(0.55, 0.14))}L${pt(p(0.95, 0.55))}M${pt(p(0.8, 0.04))}L${pt(p(1.25, -0.3))}`
}).join('')
// Furos: centro e raio em fração da caixa da asa (para acompanhar a batida) e o degrau em que abrem.
const HOLES: [number, number, number, number][] = [[0.56, 0.46, 0.014, VOLLEY], [0.7, 0.62, 0.01, VOLLEY], [0.44, 0.64, 0.012, PIERCED], [0.64, 0.3, 0.016, NAEGLING], [0.36, 0.42, 0.011, BITE], [0.78, 0.44, 0.013, WIGLAF]]

function Wing({ id, far, n }: { id: string; far: boolean; n: number }) {
  const open = HOLES.filter(([, , , from]) => from <= n)
  return (
    <>
      <defs>
        <pattern id={`${id}-red-cap`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
          <path d={CAPILLARIES} transform="scale(.01)" fill="none" stroke="#4A0E08" strokeWidth={0.12} strokeLinecap="round" />
        </pattern>
        {open.length > 0 && (
          <pattern id={`${id}-red-holes`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
            {/* Em centésimos da caixa, porque num arredonda a uma casa. */}
            {open.map(([x, y, r, from], k) => (
              <g key={k} transform="scale(.01)">
                <path d={blob([x * 100, y * 100], r * 180, r * 160, 5300 + k * 31, 0.7)} fill={SOOT} opacity={0.55} />
                <path d={blob([x * 100, y * 100], r * 120, r * 105, 5310 + k * 31, 0.8)} fill="#6A2A12" />
                <path d={blob([x * 100, y * 100], r * 90 * (1 + 0.06 * (n - from)), r * 80 * (1 + 0.06 * (n - from)), 5320 + k * 31, 0.9)} fill="#07060A" />
              </g>
            ))}
          </pattern>
        )}
      </defs>
      <use href={`#${id}-membrane`} fill="url(#red-wing-glow)" fillRule="evenodd" opacity={far ? 0.5 : 1} />
      <use href={`#${id}-veins`} fill="none" stroke="#FF9A6A" strokeWidth={2.6} opacity={far ? 0.05 : 0.1} clipPath={`url(#${id}-clip)`} />
      <use href={`#${id}-veins`} fill="none" stroke="#3A0C08" strokeWidth={0.35} opacity={0.5} clipPath={`url(#${id}-clip)`} />
      <use href={`#${id}-membrane`} fill={`url(#${id}-red-cap)`} fillRule="evenodd" opacity={far ? 0.3 : 0.55} />
      {open.length > 0 && <use href={`#${id}-membrane`} fill={`url(#${id}-red-holes)`} fillRule="evenodd" />}
    </>
  )
}

/*
 * Por cima de tudo, refeito a cada golpe ou ataque: a cada golpe as peças que se soltaram do ventre caem girando até o
 * chão e o pó de ouro estoura de onde saíram; a cada baforada, brasas caem na urze diante dele; do golpe do Wiglaf em
 * diante, o fogo de dentro pinga da ferida e faíscas sobem dela.
 */
const GROUND = 306
// Ar quente subindo do dorso enquanto a brasa de dentro arde: x, y e atraso.
const HAZE: [number, number, number][] = [[396, 150, 0], [430, 142, 0.6], [470, 144, 1.1], [508, 152, 0.3]]
const DUST = Array.from({ length: 10 }, (_, k) => [((k / 10) * 2 + noise(k + 5400) * 0.3) * Math.PI, 8 + noise(k + 5410) * 14])
const CINDERS = Array.from({ length: 14 }, (_, k) => [70 + noise(k + 5420) * 110, GROUND - noise(k + 5430) * 4, 0.6 + noise(k + 5440) * 1.1, 0.25 + noise(k + 5450) * 0.9])
const SPARKS = Array.from({ length: 6 }, (_, k) => [390 + noise(k + 5460) * 16, 243, (noise(k + 5470) - 0.5) * 16, 20 + noise(k + 5480) * 30, noise(k + 5490) * 3])

// Onde abre a ferida nova de alguns golpes no tronco, para o clarão do golpe.
const FLASH: Record<number, Pt> = { [FLANK]: FLANK_ARROWS[0][0], [WIGLAF]: STAB[1], [SEAX]: CUT[1] }
// Ao acordar, o que estava solto em cima dele escorrega quando ele se levanta do monte, enquanto o túmulo se apaga.
const WAKE_SHOWER = [...BELLY_HOARD, ...THROAT_HOARD].filter((_, k) => k % 2 === 0).map((p): Piece => ({ ...p, at: [p.at[0] + 3, p.at[1] - 4], lost: KEEP, seed: p.seed + 1 }))

function Over({ n, event, waking }: { n: number; event: DragonEvent | null; waking: boolean }) {
  if (STILL || n >= STEPS) return null
  const shed = BELLY_HOARD.filter((p) => p.lost === n)
  const [hx, hy] = shed.length ? shed[0].at : [420, 236]
  return (
    <g>
      {heatOf(n) === 1 && HAZE.map(([x, y, delay], k) => <path key={k} className="red-shimmer" d={`M${x} ${y}q2 -2.5 0 -5q-2 -2.5 0 -5q2 -2.5 0 -5`} fill="none" stroke="#FFD8B0" strokeWidth={0.6} style={vars({ '--d': `${delay}s` })} />)}
      {n >= WIGLAF && (
        <g>
          {[0, 1].map((k) => <ellipse key={k} className="red-fall" cx={396 + k * 3} cy={246} rx={0.9} ry={1.4} fill={k ? FIRE_DEEP : FIRE} style={vars({ '--dy': `${GROUND - 246}px`, animationDuration: `${num(2.2 + k * 1.3)}s`, animationDelay: `${num(k * 0.8)}s` })} />)}
          {[STAB[1], ...(n >= SEAX ? [CUT[1]] : [])].map(([x, y], k) => <circle key={k} className="red-wisp" cx={x} cy={y - 2} r={2.4} fill="#3A2A24" style={vars({ '--dx': '-6px', '--dy': '-26px', animationDuration: '3.4s', animationDelay: `${-k * 1.7}s` })} />)}
          {SPARKS.map(([x, y, dx, dy, delay], k) => <circle key={k} className="red-spark" cx={num(x)} cy={y} r={0.6} fill={FIRE_CORE} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(-dy)}px`, animationDelay: `${num(delay)}s` })} />)}
        </g>
      )}
      {waking && WAKE_SHOWER.map((p, k) => (
        <g key={k} className="red-shed" style={vars({ '--dx': `${num((noise(p.seed) - 0.5) * 30)}px`, '--dy': `${num(GROUND - p.at[1])}px`, '--spin': `${num(300 + noise(p.seed + 1) * 400)}deg`, animationDelay: `${num(1 + noise(p.seed + 2) * 0.9)}s` })}>
          <Treasure {...p} />
        </g>
      ))}
      {event?.kind === 'hit' && (
        <g key={event.id}>
          {FLASH[n] && <circle className="red-flash" cx={FLASH[n][0]} cy={FLASH[n][1]} r={7} fill="url(#red-furnace)" />}
          {shed.map((p, k) => (
            <g key={k} className="red-shed" style={vars({ '--dx': `${num((noise(p.seed) - 0.5) * 26)}px`, '--dy': `${num(GROUND - p.at[1])}px`, '--spin': `${num(200 + noise(p.seed + 1) * 500)}deg` })}>
              <Treasure {...p} />
            </g>
          ))}
          {DUST.map(([a, r], k) => <circle key={k} className="red-dust" cx={num(hx)} cy={num(hy)} r={0.5 + (k % 3) * 0.25} fill={k % 2 ? GOLD_LIGHT : GOLD} style={vars({ '--dx': `${num(Math.cos(a) * r)}px`, '--dy': `${num(Math.sin(a) * r)}px` })} />)}
        </g>
      )}
      {event?.kind === 'attack' && (
        <g key={event.id}>
          {CINDERS.map(([x, y, r, delay], k) => <ellipse key={k} className="red-cinder" cx={num(x)} cy={num(y)} rx={num(r * 1.6)} ry={num(r * 0.6)} fill={k % 3 ? FIRE : FIRE_CORE} style={vars({ animationDelay: `${num(delay)}s` })} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Derrotado, ele jaz "cinquenta pés" no chão, "queimado pelas próprias brasas" (versos 3040–3043): o ouro que se soltou
 * espalhado em volta, uns deitados, outros de pé na terra, a poça escura com as brasas apagando debaixo do ventre, o
 * punho da Nægling largado com o toco da lâmina, as metades das flechas e da lança que ele quebrou e a fumaça das brasas de dentro subindo do dorso. Num svg interno, que
 * o CSS da derrota não desce junto com o corpo.
 */
const SPILL = Array.from({ length: 28 }, (_, k): [Pt, number, number, boolean] => [[96 + noise(k + 5500) * 520, GROUND + 1 + noise(k + 5510) * 12], 1.8 + noise(k + 5520) * 0.9, (noise(k + 5530) - 0.5) * 40, noise(k + 5540) > 0.8])
const WISPS = Array.from({ length: 9 }, (_, k) => [300 + noise(k + 5560) * 250, 250 + noise(k + 5570) * 20, 3 + noise(k + 5580) * 3, -8 - noise(k + 5590) * 16, 30 + noise(k + 5600) * 30, 3 + noise(k + 5610) * 2, noise(k + 5620) * 4])
const HILT_AT: Pt = [176, 314]
// As metades das flechas e da lança que ele quebrou, caídas no chão: onde, giro, comprimento e se é a da lança.
const SHARDS: [Pt, number, number, boolean][] = [[[232, 316], -8, 10, false], [[300, 319], 14, 9, false], [[516, 318], -20, 11, false], [[584, 315], 6, 9, false], [[264, 322], 4, 26, true]]

// A metade de trás de um cabo quebrado: a ponta lascada, o cabo e, na flecha, as penas; na lança, o conto de ferro.
function Shard({ at: [x, y], turn, len, spear }: { at: Pt; turn: number; len: number; spear: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse cx={len / 2} cy={1.2} rx={len / 2 + 1} ry={0.9} fill="#000" opacity={0.3} />
      <path d={`M0 0H${len}`} stroke={SHAFT_DARK} strokeWidth={spear ? 2.2 : 1.6} />
      <path d={`M0 0H${len}`} stroke={SOOT} strokeWidth={spear ? 1.4 : 0.9} opacity={0.6} />
      <path d={`M0 0H${len}`} stroke={SHAFT} strokeWidth={spear ? 1.4 : 0.9} opacity={0.5} />
      <path d={splinter(0, spear ? -1.5 : -1)} fill={SHAFT} stroke={SHAFT_DARK} strokeWidth={0.25} />
      {spear
        ? <path d={`M${len} -1.3H${len + 2.6}V1.3H${len}Z`} fill="url(#red-iron)" stroke={IRON_DARK} strokeWidth={0.3} />
        : <path d={`M${len - 6} -0.3L${len - 2} -2.2L${len} -2L${len - 1} -0.3ZM${len - 6} 0.3L${len - 2} 2L${len} 1.8L${len - 1} 0.3Z`} fill={FEATHER} stroke={SHAFT_DARK} strokeWidth={0.25} />}
    </g>
  )
}

// O punho da Nægling no chão: o pomo de três lóbulos, o cabo com o fio enrolado, a guarda reta e o toco da lâmina.
function Hilt() {
  return (
    <g transform={`translate(${pt(HILT_AT)}) rotate(-6)`}>
      <ellipse cy={2} rx={20} ry={2.2} fill="#000" opacity={0.35} />
      <path d="M8 -1.3L19 -1.1L20.4 -0.2L19.2 0.6L20 1.2L8 1.3Z" fill="url(#red-blade)" stroke="#16181A" strokeWidth={0.4} />
      <path d="M9 0H18.5" stroke="#3A4046" strokeWidth={0.7} />
      <path d="M6.2 -4.2H8.2V4.2H6.2Z" fill="#7A7E80" stroke="#1A1C1E" strokeWidth={0.4} />
      <path d="M-4.6 -1.5H6.2V1.5H-4.6Z" fill="#3A2416" stroke="#120A06" strokeWidth={0.4} />
      <path d="M-4 -1.5L-3 1.5M-2.6 -1.5L-1.6 1.5M-1.2 -1.5L-0.2 1.5M0.2 -1.5L1.2 1.5M1.6 -1.5L2.6 1.5M3 -1.5L4 1.5M4.4 -1.5L5.4 1.5" stroke="#B89A5A" strokeWidth={0.35} />
      <path d="M-4.6 -2.8H-6.2V2.8H-4.6Z" fill="#7A7E80" stroke="#1A1C1E" strokeWidth={0.4} />
      <path d="M-6.2 -2.6Q-8 -3.4 -8.6 -1.6Q-9.8 -1.2 -9.6 0Q-9.8 1.2 -8.6 1.6Q-8 3.4 -6.2 2.6Z" fill="#8A8E90" stroke="#1A1C1E" strokeWidth={0.4} />
      <path d="M-7.6 -1.6V1.6M-6.8 -2.2V2.2" stroke="#3A3E40" strokeWidth={0.3} />
      <path d="M6.4 -3.8V3.6M-8 -2.6Q-9 -1.4 -9 0" stroke="#DADEE0" strokeWidth={0.3} opacity={0.6} />
    </g>
  )
}

function Ground() {
  return (
    <svg overflow="visible">
      <ellipse cx={410} cy={GROUND + 6} rx={80} ry={5.5} fill="url(#red-pool)" />
      <path d={blob([414, GROUND + 6], 46, 3.2, 5630, 0.4)} fill={GORE} opacity={0.85} />
      {[388, 404, 422, 440].map((x, k) => <circle key={k} className="red-furnace" cx={x} cy={GROUND + 6 + (k % 2)} r={0.8} fill={FIRE} style={vars({ animationDelay: `${-k * 0.6}s` })} />)}
      {SPILL.map(([[x, y], r, tilt, edge], k) => (edge ? (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(tilt * 0.4)})`}>
          <path d={`M${num(-0.5)} 0V${num(-r * 1.8)}H0.5V0Z`} fill="url(#red-gold)" stroke={GOLD_EDGE} strokeWidth={0.3} />
        </g>
      ) : (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(tilt * 0.15)})`}>
          <ellipse rx={r} ry={r * 0.32} fill="url(#red-coin)" stroke={GOLD_EDGE} strokeWidth={0.3} />
          <ellipse cx={-r * 0.3} cy={-r * 0.08} rx={r * 0.3} ry={r * 0.08} fill={GOLD_LIGHT} opacity={0.8} />
        </g>
      )))}
      {SPILL.filter((_, k) => k % 4 === 0).map(([p, r], k) => <Glint key={k} at={[p[0], p[1] - r * 0.3]} r={r} delay={noise(k + 5650) * 4} />)}
      <Hilt />
      {SHARDS.map(([p, turn, len, spear], k) => <Shard key={k} at={p} turn={turn} len={len} spear={spear} />)}
      {!STILL && WISPS.map(([x, y, r, dx, dy, dur, delay], k) => (
        <circle key={k} className="red-wisp" cx={num(x)} cy={num(y)} r={num(r)} fill={k % 3 ? '#2A2422' : '#4A2A1E'} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(-dy)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
    </svg>
  )
}

const Defs = () => (
  <>
    <radialGradient id="red-coin" cx=".38" cy=".32" r=".75">
      <stop offset="0" stopColor={GOLD_LIGHT} />
      <stop offset=".45" stopColor={GOLD} />
      <stop offset="1" stopColor={GOLD_DARK} />
    </radialGradient>
    <radialGradient id="red-silver" cx=".38" cy=".32" r=".75">
      <stop offset="0" stopColor="#F4F6FA" />
      <stop offset=".45" stopColor="#A8AEB6" />
      <stop offset="1" stopColor="#4A4E56" />
    </radialGradient>
    <linearGradient id="red-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={GOLD_LIGHT} />
      <stop offset=".5" stopColor={GOLD} />
      <stop offset="1" stopColor={GOLD_DARK} />
    </linearGradient>
    <radialGradient id="red-garnet" cx=".35" cy=".3">
      <stop offset="0" stopColor="#FF8A8A" />
      <stop offset=".5" stopColor={GARNET} />
      <stop offset="1" stopColor="#3A0410" />
    </radialGradient>
    <radialGradient id="red-furnace">
      <stop offset="0" stopColor={FIRE_CORE} stopOpacity={0.55} />
      <stop offset=".5" stopColor={FIRE} stopOpacity={0.25} />
      <stop offset="1" stopColor={FIRE_DEEP} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="red-eyeglow">
      <stop offset="0" stopColor="#FFB038" stopOpacity={0.45} />
      <stop offset=".5" stopColor="#FF7A1E" stopOpacity={0.15} />
      <stop offset="1" stopColor="#FF7A1E" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="red-soot">
      <stop offset="0" stopColor={SOOT} stopOpacity={0.6} />
      <stop offset="1" stopColor={SOOT} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="red-scorch">
      <stop offset="0" stopColor="#0A0302" stopOpacity={0.7} />
      <stop offset="1" stopColor="#0A0302" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="red-molten" r=".6">
      <stop offset="0" stopColor={FIRE_CORE} />
      <stop offset=".5" stopColor={FIRE} />
      <stop offset="1" stopColor={FIRE_DEEP} />
    </radialGradient>
    <radialGradient id="red-polish">
      <stop offset="0" stopColor="#FFD27A" stopOpacity={0.4} />
      <stop offset="1" stopColor="#FFD27A" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="red-iron" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#D4DADE" />
      <stop offset=".45" stopColor="#8C9398" />
      <stop offset="1" stopColor={IRON_DARK} />
    </linearGradient>
    <linearGradient id="red-blade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#E4E8EA" />
      <stop offset=".5" stopColor="#9AA2A8" />
      <stop offset="1" stopColor="#4A5056" />
    </linearGradient>
    {/* A luz do incêndio de baixo atravessando a membrana: forte na borda de baixo da caixa, sumindo para cima. */}
    <linearGradient id="red-wing-glow" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor={FIRE} stopOpacity={0.3} />
      <stop offset=".6" stopColor={FIRE} stopOpacity={0} />
    </linearGradient>
    <radialGradient id="red-pool">
      <stop offset="0" stopColor="#2A0604" stopOpacity={0.9} />
      <stop offset=".7" stopColor={GORE} stopOpacity={0.5} />
      <stop offset="1" stopColor={GORE} stopOpacity={0} />
    </radialGradient>
    <clipPath id="red-belly-band"><path d={BELLY_PLATES.band} /></clipPath>
    <clipPath id="red-throat-band"><path d={THROAT_PLATES.band} /></clipPath>
    <clipPath id="red-chin-band"><path d={CHIN_PLATES.band} /></clipPath>
  </>
)

const RED: DragonLook = { ...DRAGON, mouth: (s, jaw) => <MouthCorner jaw={jaw} skin={DRAGON.skin[s]} field={SCALES.head} flesh={LIP_FLESH[s]} /> }

// Aparência no degrau n; asleep é o corpo parado sob o túmulo, com a terra ainda calma, e waking a saída dele.
const lookOf = (n: number, asleep: boolean, waking: boolean): DragonLook => ({
  ...RED,
  // Bicho pesado de tesouro: passada longa e o pé bem erguido do chão, que ele recua antes de levantar.
  ...(!asleep && { step: { lift: 11, push: 0.4, reach: 1.4 } }),
  defs: <Defs />,
  scene: (s, speed) => <Geatland s={s} speed={speed} calm={asleep} />,
  head: (s, jaw) => <Head n={n} s={s} jaw={jaw} />,
  jaw: () => <Jaw n={n} />,
  neck: (s) => <Neck n={n} s={s} />,
  torso: (s) => <Torso n={n} s={s} />,
  limb: (kind) => <Limb kind={kind} n={n} />,
  shin: (kind, k) => <Shin kind={kind} k={k} n={n} />,
  tail: (k) => <TailPiece k={k} n={n} />,
  wing: (id, far) => <Wing id={id} far={far} n={n} />,
  over: (_, event) => <Over n={n} event={event} waking={waking} />,
  ground: () => n >= STEPS && <Ground />,
})

/**
 * Dragão vermelho (lore.ts): caminha pela Gautlândia em chamas (Geatland). Com a vida quase cheia (acima de 87,5%,
 * como a dos outros) dorme no túmulo sobre o tesouro (Barrow), que cobre o Dragon parado por baixo, com a terra ainda
 * calma. Ao sair da isca (wake) o Dragon volta a andar dali, o túmulo se apaga sobre ele e a terra pega fogo
 * (o atraso fica no Geatland.css, enquanto dura WAKE_MS). Curado de volta (sleep), o túmulo reaparece sobre o fogo, e só
 * depois de coberto o Dragon para e a terra se acalma.
 */
const LURE = 0.875
const WAKE_MS = 3300

export function RedDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const lure = props.max > 0 && props.hp / props.max > LURE
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<BarrowEntry>('still')
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'sleep' : 'wake')
  }
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (lure && entry === 'still') body?.pauseAnimations()
    else body?.unpauseAnimations()
  }, [lure, entry])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), WAKE_MS)
    return () => clearTimeout(t)
  }, [entry])
  return (
    <div ref={box} className={`barrow-lair ${entry}`}>
      <Dragon {...props} look={lookOf(stepOf(props.hp, props.max), lure && entry === 'still', entry === 'wake')} />
      {(lure || entry === 'wake') && <Barrow hp={props.hp} max={props.max} entry={entry} look={RED} />}
    </div>
  )
}
