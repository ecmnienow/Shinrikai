import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { add, at, blob, frame, noise, num, polar, pt, samples, STILL, type Pt } from './art'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import { flashEvery, Itsukushima, Waterspout } from './Itsukushima'

type Tufts = { outer: string; inner: string; strands: string }

// Vértebras da cadeia e distância entre juntas.
export const N = 28
export const L = 21
// Meia largura em cada junta: pescoço mais fino sob a juba, corpo cheio e cauda afinando até a ponta.
export const HALF = Array.from({ length: N + 1 }, (_, i) => (i === N ? 2.5 : (i < 3 ? 30 + i * 3 : i < 9 ? 40 : Math.max(7, 40 - (i - 9) * 1.65)) / 2))
// Dobra de cada junta em graus, em voo e caído no chão; a raiz é a nuca (a cabeça fica fora da cadeia).
export const FLYING = [62, 1, 3, 3, 1, -8, -17, -17, -8, -14, -26, -14, -6, -12, -6, 13, 24, 13, 14, 26, 14, -4, -7, -4, -27, -27, -14, -26]
export const FALLEN = [-6, 6, 12, 12, 6, -6, -15, -18, -15, -6, 6, 15, 18, 15, 6, -6, -14, -17, -14, -6, 6, 12, 12, 6, -13, -31, -37, -31]
export const ROOT: Pt[] = [[206, 116], [128, 252]]
// Na isca ele dorme no fundo, estendido sob a água com ondulação mais rasa que a do chão: SUNK e a raiz dela.
const SUNK = FALLEN.map((bend) => bend * 0.6)
const SUNK_ROOT: Pt = [150, 286]
// Linha da água na maré cheia: abaixo dela o corpo submerso aparece apagado; a sombra do voo cai sobre ela.
const SEA = 258
// Quanto da pose caída entra em cada faixa: exausto (≤25%), já voa baixo e sem força.
export const DROOP = [0, 0, 0.08, 0.35, 1]
/**
 * Visual do corpo de dragão oriental, compartilhado pelo Ryū e pelo dragão do trovão (ThunderDragon): cores por faixa
 * de dano (pele, ventre, barbatana e tufos, miolo dos tufos, galhada), tons fixos e enfeites. id prefixa os gradientes
 * das defs (RyuDefs), para as duas criaturas na mesma página não trocarem as cores uma da outra. stripe liga as listras
 * de tigre no dorso; wisps, as nuvens zuiun; jewel, a kanju na garra de trás. anatomy 'thunder' troca as marcas do Ryū
 * pelas do deus do trovão: crista de raio (nas cores de crest) no lugar da juba e das barbatanas, escamas de víbora com
 * quilha, chifres de bode, sobrolho pesado, espinhos na bochecha, farpas no queixo, fosseta de víbora, língua que lambe
 * e cauda em raio; some a orelha de boi, o shakuboku e a gekirin.
 */
export type Look = {
  id: string
  skin: string[]
  belly: string[]
  fin: string[]
  flame: string[]
  horn: string[]
  stripe?: string[]
  edge: string
  shadow: string
  sheen: string
  gold: string
  strand: string
  plate: string
  ground: string
  wisps: boolean
  jewel: boolean
  anatomy: 'ryu' | 'thunder'
  crest?: string[]
}
export const RyuLook = createContext<Look>({
  id: 'ryu',
  skin: ['#2E8E6C', '#2C8466', '#3A7B64', '#55706A', '#666B69'],
  belly: ['#F0DFAE', '#E8D8AA', '#DDCFA6', '#CBC2A3', '#B4AE9E'],
  fin: ['#D6402A', '#C8402C', '#AE4531', '#894B3D', '#6B4D46'],
  flame: ['#F6A83C', '#EE9F3C', '#D79441', '#AE8756', '#8A7C6A'],
  // Galhada: perde o brilho de marfim a cada faixa.
  horn: ['#DCC79C', '#DCC79C', '#CDBB96', '#B8AC92', '#A09A8C'],
  edge: '#0F3B2D',
  shadow: '#06261C',
  sheen: '#BDF2DA',
  gold: '#E8D890',
  strand: '#7A1E12',
  plate: '#8C7A52',
  ground: '#B49C74',
  wisps: true,
  jewel: true,
  anatomy: 'ryu',
})
// Juba: vai assentando a cada faixa até cair sobre a nuca na derrota.
const MANE_DROOP = [0, 0, 4, 10, 24]
const IVORY = '#F4EBD3'
const BLOOD = '#7E1F19'
const HEAD_TILT = [0, 0, 5, 14, -6]
// Pernas: giro extra por faixa, até ficarem largadas no chão.
const FRONT_DROP = [0, 0, 0, 12, 40]
const HIND_DROP = [0, 0, 0, -10, -40]
const GLOW = [1, 0.9, 0.7, 0.45, 0]
const CLOUD_FADE = [1, 1, 0.9, 0.55, 0]
export const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
export const CYCLE = [1.4, 1.8, 2.4, 3.2, 3.2]
// Cortes no corpo: vértebra e faixa a partir da qual aparecem.
const CUTS = [[7, 1], [13, 1], [20, 1], [10, 2], [17, 2], [4, 3]]
const TORN = [9, 10, 11, 22]
const PEARL: Pt = [168, 240]
// Escamas arrancadas, com a carne à mostra: vértebra e faixa a partir da qual aparecem.
const RIPPED = [[6, 2], [12, 2], [19, 3], [24, 3], [3, 3]]
// Escamas rachadas: vértebra e faixa a partir da qual aparecem.
const CRACKED = [[5, 1], [11, 1], [16, 2], [21, 2], [8, 3], [14, 3], [25, 3]]
// Vértebras com nuvens (zuiun) enroladas no corpo, como nas pinturas de dragão entre as nuvens.
const WISPS = [11, 22]
// Vértebra onde o golpe do aluno acerta.
export const HIT_AT = 8

// Ponto no meio de base→tip deslocado k para um dos lados: controle das curvas das folhas e dos fios.
const side = (base: Pt, tip: Pt, k: number): Pt => {
  const len = Math.hypot(tip[0] - base[0], tip[1] - base[1])
  return [(base[0] + tip[0]) / 2 - ((tip[1] - base[1]) / len) * k, (base[1] + tip[1]) / 2 + ((tip[0] - base[0]) / len) * k]
}
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
// Folha (língua de chama, tufo de pelo) da base à ponta, com largura w e arqueada bend para um dos lados.
const leaf = (base: Pt, tip: Pt, w: number, bend: number) => `M${pt(base)}Q${pt(side(base, tip, w + bend))} ${pt(tip)}Q${pt(side(base, tip, bend - w))} ${pt(base)}Z`
// Tufos em chama: vermelho por fora, um miolo laranja mais curto e dois fios de pelo seguindo a curva de cada tufo.
const tufts = (list: [Pt, Pt, number, number][]): Tufts => ({
  outer: list.map(([base, tip, w, bend]) => leaf(base, tip, w, bend)).join(''),
  inner: list.map(([base, tip, w, bend]) => leaf(base, lerp(base, tip, 0.7), w * 0.45, bend * 0.7)).join(''),
  strands: list.map(([base, tip, w, bend]) => [[0.4, 0.88], [-0.35, 0.72]].map(([k, t]) => `M${pt(base)}Q${pt(side(base, tip, bend + w * k))} ${pt(lerp(base, tip, t))}`).join('')).join(''),
})
// Leque de tufos nascendo ao longo de from→to, cada um com ângulo e comprimento entre os limites dados.
const fan = (from: Pt, to: Pt, count: number, angles: Pt, lengths: Pt, w: number, bend: number, seed: number) => tufts(
  Array.from({ length: count }, (_, k) => {
    const t = count === 1 ? 0 : k / (count - 1)
    const base: Pt = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    const len = lengths[0] + (lengths[1] - lengths[0]) * noise(seed + k)
    return [base, add(base, polar(len, angles[0] + (angles[1] - angles[0]) * t)), w, bend]
  }))

/**
 * Peça de uma vértebra no espaço da junta: corpo de i até i+1 (eixo x) com tampa redonda no fim, que preenche a
 * cunha do lado de fora quando a junta dobra; o filho desenha por cima a metade de dentro. O dorso fica em -y
 * (barbatana ou juba) e o ventre em +y (faixa creme com placas). Escamas de carpa (uma das nove semelhanças do
 * dragão), em fileiras desencontradas abertas para a cabeça: contorno, brilho em crescente e a sombra onde a escama da
 * frente cobre a de trás; no meio do flanco, a linha lateral da carpa, uma fila de pontos. O ventre é de concha (mais
 * uma semelhança): placas largas com a sombra da sobreposição. A barbatana leva raios do dorso até a borda.
 */
export const SEGMENTS = Array.from({ length: N }, (_, i) => {
  const a = HALF[i]
  const b = HALF[i + 1]
  const half = (x: number) => a + ((b - a) * Math.min(x, L)) / L
  const cap = `A${num(b)} ${num(b)} 0 0 1 ${L} ${num(b)}`
  const size = Math.max(1.4, a * 0.15)
  const scales: string[] = []
  const sheen: string[] = []
  const gold: string[] = []
  const shade: string[] = []
  for (let y = -a + size * 1.8, row = 0; y < a * 0.22; y += size * 1.8, row++) {
    for (let x = (row % 2) * (L / 6) + 1; x < L + b * 0.6; x += L / 3) {
      if (Math.abs(y) > (x > L ? Math.sqrt(Math.max(0, b * b - (x - L) ** 2)) : half(x)) - size * 1.2) continue
      const p = (dx: number, dy: number) => `${num(x + size * dx)} ${num(y + size * dy)}`
      scales.push(`M${p(-1, -1)}Q${p(1.4, 0)} ${p(-1, 1)}`)
      const glint = `M${p(-0.6, -0.8)}Q${p(0.8, -0.1)} ${p(-0.2, 0.3)}Q${p(0.1, -0.3)} ${p(-0.6, -0.8)}Z`
      if (row % 2) gold.push(glint)
      else sheen.push(glint)
      shade.push(`M${p(-1, -1)}Q${p(-0.2, 0)} ${p(-1, 1)}Q${p(-0.55, 0)} ${p(-1, -1)}Z`)
    }
  }
  // Anatomia do trovão: escamas de víbora em losango, cada uma com a quilha no meio. Como as de carpa, têm tamanho fixo
  // ao longo do corpo (um terço da vértebra): encolhendo com a largura, na cauda a trama ficava com 2 a 3 pixels e,
  // com o corpo andando frações de pixel por quadro, o serrilhado mudava a cada quadro e a pele parecia tremer.
  const dw = L / 6
  const dh = Math.max(1.6, size * 0.9)
  const diamonds: string[] = []
  const keels: string[] = []
  for (let y = -a + dh * 1.6, row = 0; y < a * 0.22; y += dh * 1.8, row++) {
    for (let x = (row % 2) * dw + dw; x < L; x += dw * 2) {
      if (Math.abs(y) > half(x) - dh) continue
      diamonds.push(`M${num(x - dw)} ${num(y)}L${num(x)} ${num(y - dh)}L${num(x + dw)} ${num(y)}L${num(x)} ${num(y + dh)}Z`)
      keels.push(`M${num(x - dw * 0.4)} ${num(y)}h${num(dw * 0.8)}`)
    }
  }
  const plateAt = [L / 6, L / 2, (5 * L) / 6]
  const h = Math.max(4, 15 - (i - 5) * 0.42)
  // Crista de raio (inazuma) em zigue-zague, de altura sorteada; partida, o pico mais alto vira toco.
  const zig = h * (0.85 + noise(i + 3110) * 0.3)
  const bolt = (peak: number) => `M0 ${num(-a + 1)}L${num(L * 0.18)} ${num(-a - zig)}L${num(L * 0.32)} ${num(-a - zig * 0.42)}L${num(L * 0.58)} ${num(-a - zig * peak)}L${num(L * 0.72)} ${num(-a - zig * 0.48)}L${L} ${num(-b + 1)}Z`
  const top = (k: number) => num(-a - h * k)
  // Listra de tigre (só no visual com stripe): faixa do dorso até o meio do flanco, de largura e inclinação sorteadas.
  const sx = L * (0.3 + noise(i * 3 + 3100) * 0.4)
  const sw = Math.min(a * 0.3, 2.4 + noise(i * 3 + 3101) * 2.2)
  const lean = (noise(i * 3 + 3102) - 0.5) * 6
  return {
    body: `M0 ${num(-a)}L${L} ${num(-b)}${cap}L0 ${num(a)}Z`,
    edge: `M0 ${num(-a)}L${L} ${num(-b)}${cap}L0 ${num(a)}`,
    belly: `M0 ${num(a * 0.3)}L${num(L + b * 0.954)} ${num(b * 0.3)}${cap}L0 ${num(a)}Z`,
    plates: plateAt.map((x) => `M${num(x)} ${num(half(x) * 0.34)}Q${num(x + 2.5)} ${num(half(x) * 0.68)} ${num(x)} ${num(half(x) * 0.97)}`).join(''),
    plateShade: plateAt.map((x) => `M${num(x)} ${num(half(x) * 0.34)}Q${num(x + 2.5)} ${num(half(x) * 0.68)} ${num(x)} ${num(half(x) * 0.97)}L${num(x - 2.6)} ${num(half(x) * 0.97)}Q${num(x)} ${num(half(x) * 0.68)} ${num(x - 2.6)} ${num(half(x) * 0.34)}Z`).join(''),
    scales: scales.join(''),
    sheen: sheen.join(''),
    gold: gold.join(''),
    plateLight: plateAt.map((x) => `M${num(x + 1)} ${num(half(x) * 0.38)}Q${num(x + 3.4)} ${num(half(x) * 0.68)} ${num(x + 1)} ${num(half(x) * 0.94)}`).join(''),
    shade: shade.join(''),
    lateral: plateAt.map((x) => `M${num(x - 0.4)} ${num(-half(x) * 0.12)}h0.8`).join(''),
    dorsal: [0, L / 2].map((x) => `M${num(x)} ${num(-half(x) + 0.6)}Q${num(x + L / 4)} ${num(-half(x) + size * 2.6)} ${num(x + L / 2 + 1)} ${num(-half(x + L / 2) + 0.6)}`).join(''),
    crack: `M${num(L * 0.3)} ${num(-a * 0.62)}l2.2 3l-1.6 2.4l2.8 2.6l-1 2.4M${num(L * 0.3 + 2.2)} ${num(-a * 0.62 + 3)}l3 -1`,
    ridge: `M0 ${num(-a * 0.55)}L${L} ${num(-b * 0.55)}`,
    fin: `M-3 ${num(-a + 2)}Q${num(L * 0.3)} ${top(0.4)} ${num(L * 0.75)} ${top(1)}Q${num(L * 0.62)} ${top(0.35)} ${L + 2} ${num(-b + 2)}Z`,
    torn: `M-3 ${num(-a + 2)}Q${num(L * 0.3)} ${top(0.4)} ${num(L * 0.5)} ${top(0.5)}L${num(L * 0.58)} ${top(0.22)}L${num(L * 0.67)} ${top(0.55)}L${num(L * 0.8)} ${top(0.2)}L${L + 2} ${num(-b + 2)}Z`,
    wet: [[0.3, -0.55], [0.72, -0.25], [0.5, -0.75]].map(([x, y], k) => `M${num(L * (x + (noise(i * 5 + k + 1900) - 0.5) * 0.2))} ${num(a * y)}h0.1`).join(''),
    sand: Array.from({ length: 5 }, (_, k) => `M${num(L * noise(i * 7 + k + 1950))} ${num(a * (0.62 + noise(i * 7 + k + 1960) * 0.32))}h0.1`).join(''),
    rays: [[0.1, 0.3, 0.5], [0.35, 0.55, 0.82], [0.6, 0.75, 0.97]].map(([x0, x1, k]) => `M${num(L * x0)} ${num(-a + 1.5)}L${num(L * x1)} ${top(k)}`).join(''),
    vein: `M${num(L * 0.05)} ${num(-a + 1)}Q${num(L * 0.4)} ${top(0.4)} ${num(L * 0.72)} ${num(-a - h + 2)}`,
    back: `M0 ${num(-a)}L${L} ${num(-b)}L${L} ${num(-b * 0.45)}L0 ${num(-a * 0.45)}Z`,
    spark: `M${num(L * 0.75)} ${top(1.05)}l3 -4l-2 -1l4 -5M${num(L * 0.75)} ${top(1.05)}l-4 -3l2 -2l-3 -4`,
    rim: `M0 ${num(-a + 0.8)}L${L} ${num(-b + 0.8)}`,
    bare: `M${num(L * 0.2)} ${num(-a * 0.35)}C${num(L * 0.4)} ${num(-a * 0.62)} ${num(L * 0.8)} ${num(-a * 0.5)} ${num(L * 0.86)} ${num(-a * 0.1)}C${num(L * 0.8)} ${num(a * 0.2)} ${num(L * 0.36)} ${num(a * 0.16)} ${num(L * 0.2)} ${num(-a * 0.35)}Z`,
    cut: `M${num(L * 0.15)} ${num(-a * 0.75)}L${num(L * 0.8)} ${num(a * 0.15)}`,
    drip: `M${num(L * 0.8)} ${num(a * 0.15)}q2.2 6 0 11q-2.2 -5 0 -11Z`,
    stripe: `M${num(sx - sw)} ${num(-a)}C${num(sx - sw + lean)} ${num(-a * 0.5)} ${num(sx - sw * 0.3)} ${num(-a * 0.1)} ${num(sx + lean * 0.6)} ${num(a * 0.24)}C${num(sx + sw * 0.3 + lean * 0.3)} ${num(-a * 0.1)} ${num(sx + sw + lean)} ${num(-a * 0.5)} ${num(sx + sw)} ${num(-a)}Z`,
    diamonds: diamonds.join(''),
    keels: keels.join(''),
    crest: bolt(1.1),
    crestTorn: bolt(0.3),
    crestCore: `M${num(L * 0.04)} ${num(-a - 0.5)}L${num(L * 0.18)} ${num(-a - zig * 0.7)}L${num(L * 0.32)} ${num(-a - zig * 0.3)}L${num(L * 0.58)} ${num(-a - zig * 0.8)}L${num(L * 0.72)} ${num(-a - zig * 0.35)}L${num(L * 0.96)} ${num(-b - 0.5)}`,
    mane: i < 5 ? fan([1, -a + 3], [L, -b + 3], 3, [-62, -58], [18, 28], 5, 3, i * 7) : null,
  }
})

/**
 * Peças do deus do trovão (anatomy 'thunder'), no espaço da nuca como a cabeça do Ryū. Chifres de bode voltados para
 * trás, de anéis grossos; o de lá fica atrás da cabeça, mais escuro. Coroa de raio na nuca, continuando a crista do
 * dorso; sobrolho pesado de víbora sobre o olho; espinhos atrás do canto da boca, apontando para a nuca; farpas no
 * queixo; a fosseta de calor das víboras entre a narina e o olho.
 */
const CHARGE = [1, 0.75, 0.45, 0.2, 0]
const GOAT_HORN = 'M-32 -27C-28 -44 -14 -56 8 -62C14 -64 20 -64 26 -62C18 -60 10 -56 2 -50C-8 -42 -14 -34 -18 -24Z'
const GOAT_HORN_BROKEN = 'M-32 -27C-28 -44 -18 -52 -6 -57L-4 -52L-8 -50L-6 -46C-10 -40 -14 -34 -18 -24Z'
const GOAT_RINGS = 'M-28 -36l9 4M-21 -45l8 5M-12 -52l6 6M-1 -57l3 6M10 -61l1 4'
const GOAT_RINGS_BROKEN = 'M-28 -36l9 4M-21 -45l8 5M-12 -52l6 5'
const CROWN = 'M-30 -28L-25 -50L-17 -34L-6 -62L0 -33L11 -54L12 -27L24 -24L10 -18L-28 -28Z'
const CROWN_CORE = 'M-29 -30L-25 -46L-17 -33L-6 -57L0 -32L11 -49L11 -27'
const VIPER_BROW = 'M-66 -18C-58 -29 -42 -35 -26 -32C-20 -31 -18 -28 -20 -26C-32 -28 -46 -25 -58 -15Z'
const VIPER_BROW_SCALES = 'M-60 -21q3 -2.6 6 -1.4M-53 -25q3 -2.6 6 -1.4M-45 -28q3 -2.4 6 -1.2M-37 -30q3 -2.2 6 -1'
const CHEEK_SPIKES = 'M-16 4L6 -3L-8 9ZM-12 11L12 9L-4 15ZM-6 -8L16 -15L0 -2Z'
const CHIN_BARBS = 'M-62 24L-66 33L-58 25ZM-50 24L-52 32L-46 24ZM-40 23L-40 30L-35 23Z'
const PIT = 'M-82 -7q2 -1.8 4.4 0q-2.2 1.2 -4.4 0Z'
// Raio quebrado de a até b, desviando para os lados (jag) em steps pontos.
const jagged = (a: Pt, b: Pt, steps: number, jag: number, seed: number) => `M${pt(a)}${Array.from({ length: steps - 1 }, (_, k) => {
  const t = (k + 1) / steps
  return `L${pt([a[0] + (b[0] - a[0]) * t + (noise(seed + k) - 0.5) * jag, a[1] + (b[1] - a[1]) * t + (noise(seed + k + 50) - 0.5) * jag])}`
}).join('')}L${pt(b)}`
// Raios entre as pontas dos chifres e a coroa, dois desenhos por arco.
const HORN_ARCS = [[[26, -62], [36, -65]], [[-10, -50], [26, -62]], [[-26, -42], [-10, -50]], [[36, -65], [50, -82]], [[26, -62], [40, -78]]]
  .flatMap(([a, b], k) => [0, 1].map((v) => jagged(a as Pt, b as Pt, 4, 9, 3300 + k * 20 + v * 10)))
// Ponta da cauda em raio de dois golpes, com o miolo aceso enquanto ele tem carga.
const BOLT_TAIL = 'M-2 -3L16 -15L12 -4L34 -11L15 9L19 0L-2 3Z'
const BOLT_TAIL_CORE = 'M1 -1L15 -11L11 -2L30 -9'

function Crest({ seg, s, torn }: { seg: (typeof SEGMENTS)[number]; s: number; torn: boolean }) {
  const { crest = [] } = useContext(RyuLook)
  return (
    <>
      <path d={torn ? seg.crestTorn : seg.crest} fill={crest[s]} stroke="#5A7A92" strokeWidth={0.6} strokeLinejoin="round" />
      {!torn && <path d={seg.crestCore} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinejoin="round" opacity={CHARGE[s]} />}
    </>
  )
}

// Osso afunilado ao longo de +x, com o músculo saltando do lado de cima e pontas redondas: a junta gira sem fresta.
const bone = (len: number, w0: number, w1: number) =>
  `M0 ${num(-w0)}C${num(len * 0.35)} ${num(-w0 * 1.3)} ${num(len * 0.7)} ${num(-w1 * 1.15)} ${len} ${num(-w1)}` +
  `A${num(w1)} ${num(w1)} 0 0 1 ${len} ${num(w1)}C${num(len * 0.7)} ${num(w1 * 1.05)} ${num(len * 0.35)} ${num(w0 * 1.1)} 0 ${num(w0)}` +
  `A${num(w0)} ${num(w0)} 0 0 1 0 ${num(-w0)}Z`
// Garra de águia (outra das nove semelhanças) na ponta da falange, curvada para o lado da palma (curl ±1): grossa na
// base, com a quilha clara no dorso e a bainha de pele cobrindo a raiz; quebrada, sobra o toco lascado.
const claw = (curl: number) => `M0 ${num(-2.2 * curl)}Q7.5 ${num(-1.8 * curl)} 12 ${num(5.2 * curl)}Q5.6 ${num(1.6 * curl)} 0 ${num(2.2 * curl)}Z`
const clawRidge = (curl: number) => `M1 ${num(-0.7 * curl)}Q7 ${num(-0.5 * curl)} 10.6 ${num(4 * curl)}`
const clawStub = (curl: number) => `M0 ${num(-2.2 * curl)}Q3 ${num(-2 * curl)} 4.4 ${num(-0.4 * curl)}L3.4 ${num(0.6 * curl)}L4.6 ${num(1.4 * curl)}Q2.4 ${num(1.8 * curl)} 0 ${num(2.2 * curl)}Z`
const sheath = (curl: number) => `M-0.6 ${num(-2.6 * curl)}Q1.6 0 -0.6 ${num(2.6 * curl)}`
// Escudos (escamas largas) atravessando o osso da perna, como nas patas das aves.
const scutes = (len: number, w0: number, w1: number, count: number) => Array.from({ length: count }, (_, k) => {
  const t = (k + 1) / (count + 1)
  const w = w0 + (w1 - w0) * t
  return `M${num(len * t)} ${num(-w * 1.08)}Q${num(len * t + 1.8)} 0 ${num(len * t)} ${num(w * 1.02)}`
}).join('')
// Nuvem auspiciosa (zuiun): três bolos com as espirais e a cauda de fumaça, enrolada nas pernas e no corpo.
const WISP = 'M-14 6C-21 5 -21 -4 -13 -4C-12 -11 -2 -12 1 -6C4 -11 13 -9 12 -2C17 -2 19 5 13 6Z'
const WISP_LINES = 'M-13 -4C-11 0 -6 0 -6 -3C-6 -5 -9 -5 -9 -3M1 -6C2 -1 8 -1 8 -4C8 -6 5 -6 5 -4M13 6C20 8 26 6 32 9M-14 6C-20 8 -26 7 -30 10'

/**
 * Perna de três dedos e um esporão (como nas pinturas japonesas), com os eixos do quadro: a vértebra desfaz o próprio
 * giro e a perna fica na mesma direção em qualquer pose. Ossos: [comprimento, meia largura no início e no fim, ângulo
 * da junta, balanço]; cada junta balança atrasada em relação à anterior, e os dedos abrem e fecham a garra. curl é o
 * lado da palma.
 */
const FRONT_LEG = { bones: [[20, 7, 5.5, 95, 12], [18, 5.5, 4, 55, 16], [7, 4, 3.4, 12, 14]], curl: -1, tuft: fan([20, 0], [20, 0], 3, [-120, -70], [14, 22], 4, 2, 100) }
// Tufo de chama no cotovelo ou no jarrete, para trás.
const ELBOW = fan([0, -2], [0, 2], 3, [-150, -120], [10, 16], 3, 1.5, 120)
const HIND_LEG = { bones: [[20, 8.5, 6, 35, 10], [18, 6, 4, 55, 14], [7, 4, 3.4, -60, 12]], curl: 1, tuft: fan([20, 0], [20, 0], 3, [-80, -35], [16, 24], 4.5, 2, 110) }

// Cabeça no espaço da nuca, olhando para a esquerda; a mandíbula gira em torno do canto da boca (-26, 11).
const HEAD = 'M8 -18C-2 -30 -16 -31 -27 -27C-35 -33 -46 -31 -51 -24C-60 -20 -73 -18 -85 -17C-95 -21 -103 -13 -101 -4C-100 2 -95 6 -88 5C-76 4 -62 6 -50 9C-42 11 -34 12 -28 10C-18 16 -2 19 7 11C12 4 12 -10 8 -18Z'
const LIP = 'M-88 5C-76 4 -62 6 -50 9C-42 11 -34 12 -28 10'
const JAW_PATH = 'M-26 11C-44 12 -62 10 -82 9C-89 9 -93 13 -91 19C-82 25 -58 27 -38 25C-26 24 -16 20 -10 16Z'
// Mucosa da boca, só do canto (-26, 11) até o último dente, em dois leques: um preso à cabeça, abaixo do lábio, e outro
// à mandíbula, acima dela. Aberta até uns 30°, os dois se encontram sem fresta; fechada, cada um some atrás da outra
// peça. Na frente dela a boca fica aberta, como no desenho de perfil.
// fold é só a borda da frente, uma dobra mais escura.
const membrane = (from: number, to: number) => {
  const fold = `M${pt(add([-26, 11], polar(23, from)))}A23 23 0 0 1 ${pt(add([-26, 11], polar(23, to)))}`
  return { fill: `M-26 11L${fold.slice(1)}Z`, fold }
}
const UPPER_MEMBRANE = membrane(172, 188)
const LOWER_MEMBRANE = membrane(176, 204)
// Língua grossa no fundo, arqueada para cima no meio e afinando até a ponta bifurcada.
const TONGUE = 'M-30 16C-34 12 -44 9 -58 6C-72 4 -86 1 -97 -4L-106 -8L-100 -1L-108 2L-97 3C-86 9 -70 13 -54 14C-44 14.5 -36 16 -30 16Z'
const TONGUE_GROOVE = 'M-36 12C-50 8 -70 8 -94 0'
const fangs = (list: number[][], dir: number) => list.map(([x, y, h]) => `M${x - 2} ${y}Q${x - 0.5} ${y + dir * h * 0.6} ${x + 0.4} ${y + dir * h}Q${x + 1} ${y + dir * h * 0.4} ${x + 2} ${y}Z`).join('')
// Presas longas intercaladas com dentes miúdos, os de trás (molares) mais baixos.
const UPPER_TEETH = fangs([[-86, 5, 10], [-80.4, 4.5, 3], [-75, 4.6, 4], [-70, 4.8, 2.6], [-65, 5.6, 4], [-60, 6.6, 3], [-55, 8, 9], [-50, 9, 2.6], [-45, 10, 4], [-40, 10.6, 2.4]], 1)
const LOWER_TEETH = fangs([[-84, 9, 9], [-78, 9.2, 3], [-72, 9.6, 4], [-67, 9.8, 2.6], [-62, 10, 4], [-56, 10.4, 3], [-50, 11, 8], [-44.6, 11.4, 2.4]], -1)
const ANTLER = 'M-24 -27C-22 -46 -10 -60 8 -70C18 -76 28 -78 36 -76M-16 -46C-24 -54 -27 -62 -24 -72M-2 -62C-6 -72 -4 -80 2 -86M16 -73C18 -80 24 -86 30 -88'
const ANTLER_BROKEN = 'M-24 -27C-22 -46 -10 -60 5 -68M-16 -46C-24 -54 -27 -62 -24 -72M-2 -62C-6 -72 -4 -80 2 -86'
const MANE = fan([-24, -27], [6, 14], 11, [-58, 28], [30, 46], 7, 4, 40)
const MANE_FRONT = fan([-8, -24], [2, 8], 6, [-40, 36], [20, 30], 5, 3, 50)
const BROWS = fan([-46, -28], [-30, -28], 3, [-38, -22], [20, 28], 3.5, 2, 60)
// Espinhos da bochecha, atrás do canto da boca, apontando para a nuca.
const JOWL = fan([-30, 2], [-18, 8], 3, [150, 120], [12, 18], 2.6, -1, 75)
const FRILL = fan([-18, 6], [-4, 14], 4, [-8, 30], [20, 26], 4, -1.5, 70)
const BEARD = fan([-86, 20], [-56, 26], 5, [112, 80], [18, 30], 4, 2, 80)
// Cauda: um leque de fora, maior e mais apagado, atrás do tufo de chama.
const TAIL_OUTER = fan([-2, 0], [0, 0], 9, [-72, 62], [36, 56], 7, 4, 95)
const TAIL_TUFT = fan([-2, 0], [0, 0], 7, [-55, 45], [26, 42], 6, 3, 90)

/**
 * Detalhes da cabeça, também no espaço da nuca. Orelha de boi (mais uma das nove semelhanças) atrás do olho, voltada
 * para trás: mexe de tempos em tempos, deita no golpe, cai na derrota e, a partir de 50%, tem um rasgo. No alto da
 * testa, o shakuboku (尺木), o calombo sem o qual o dragão não consegue subir ao céu: a partir de 25% ele racha e
 * escurece, e é quando o Ryū já só voa baixo.
 */
const EAR = 'M-14 -22C-8 -34 4 -42 18 -44C12 -36 6 -26 -2 -18C-6 -17 -11 -18 -14 -22Z'
const EAR_INNER = 'M-9 -23C-4 -31 4 -37 12 -40C8 -33 3 -26 -3 -21C-5 -20.5 -7.5 -21 -9 -23Z'
const EAR_TORN = 'M-14 -22C-8 -34 4 -42 18 -44L12 -38L8.6 -40.4L6 -31C2 -24 -1 -20 -2 -18C-6 -17 -11 -18 -14 -22Z'
const EAR_FUR = 'M-8 -24l3 -2.4M-4 -28l3 -2.4M0 -32l3 -2.4M4 -35l3 -2.4'
const EAR_DROOP = [0, 0, 6, 18, 42]
const SHAKUBOKU = 'M-47 -30C-48 -38 -41 -43 -35 -40C-31 -38 -31 -33 -33 -30Z'
const SHAKUBOKU_RIDGES = 'M-45 -33Q-41 -37 -36 -36M-44 -31Q-41 -34 -36 -33'
const SHAKUBOKU_CRACK = 'M-40 -41l1 3l-2 2l1.6 3l-1 3'
// Focinho: o calombo do nariz arrebitado com a borda da narina; dobras e gengiva que aparecem no rosnado do ataque.
const NOSE = 'M-103 -11C-104 -15 -100 -19 -95 -18.6C-92 -17.6 -91.4 -14 -93.4 -11.4C-96.6 -9.6 -101 -9.4 -103 -11Z'
const NOSTRIL_RIM = 'M-99 -13.6C-97 -17 -92.6 -16 -92.4 -12.6'
const SNARL_WRINKLES = 'M-86 -12q2 -3.4 5 -1M-80 -13q2 -3.4 5 -1M-74 -14q2 -3.4 5 -1M-64 -12q1 -2.6 3.6 -1.6'
const GUM = 'M-90 4C-76 1.6 -62 3.6 -50 6.6C-42 8.6 -34 9.6 -28 8.6L-28 10.6C-34 12 -42 11 -50 9C-62 6 -76 4 -88 5Z'
// Olho: sombra da órbita, vinco da pálpebra de cima e a borda da de baixo.
const EYE_SOCKET = 'M-60 -15Q-50 -28 -33 -19Q-40 -11 -50 -11Q-57 -11 -60 -15Z'
const LID_CREASE = 'M-58 -17Q-48 -27 -35 -20'
const LOWER_LID = 'M-55 -14Q-46 -11.6 -38 -17'
/**
 * Gekirin (逆鱗), a escama invertida da garganta: quem a toca desperta a fúria do dragão. Ao contrário das outras,
 * abre para a cauda; brilha fraca o tempo todo e, no golpe a partir de 75%, incendeia e o olho fica vermelho de raiva.
 */
const GEKIRIN = 'M-6 9.6Q-16 13.4 -6 17.2Q-9 13.4 -6 9.6Z'
// Escamas miúdas em fileiras desencontradas: bochecha (maiores, atrás da boca), alto do focinho e queixada.
const smallScales = (x0: number, x1: number, y0: number, y1: number, size: number) => {
  const list: string[] = []
  for (let y = y0, row = 0; y <= y1; y += size * 1.7, row++) {
    for (let x = x0 + (row % 2) * size; x <= x1; x += size * 2) list.push(`M${num(x - size)} ${num(y - size)}Q${num(x + size * 1.3)} ${num(y)} ${num(x - size)} ${num(y + size)}`)
  }
  return list.join('')
}
const CHEEK_SCALES = smallScales(-44, 4, -14, 8, 2.2)
const SNOUT_SCALES = smallScales(-90, -60, -19, -12, 1.5)
const CHIN_SCALES = smallScales(-84, -30, 14, 23, 1.6)
// Galhada de cervo: anéis ao longo da haste principal e a roseta (burr) na base.
const BEAM: Pt[] = [[-24, -27], [-22, -46], [-10, -60], [8, -70]]
const ANTLER_RINGS = samples(10).slice(1, 9).map((t) => {
  const [x, y] = at(BEAM, t)
  const { nx, ny } = frame(BEAM, t)
  return `M${pt([x - nx * 2.6, y - ny * 2.6])}L${pt([x + nx * 2.6, y + ny * 2.6])}`
}).join('')
const BURR = blob([-23.5, -28], 4.4, 2.6, 1800, 0.5)
// Derrotado, a língua cai para fora da boca; a partir de 25%, sangue escorre do canto.
const TONGUE_OUT = 'M-92 7C-98 12 -102 22 -100 30C-99 35 -93 35 -92 29C-91 22 -88 13 -85 8Z'
const MOUTH_BLOOD = 'M-64 7q2.4 7 0 12q-2.4 -5 0 -12Z'

/**
 * Kanju (干珠), a joia da vazante, a outra joia da maré de Ryūjin, presa na garra de trás. Enquanto ele está inteiro
 * quem manda é a da cheia (o hōju); a cada faixa a kanju acende mais e a maré do cenário desce. Na derrota ela cai na
 * areia ao lado dele, ainda acesa: foi ela que secou a baía.
 */
const KANJU_GLOW = [0, 0.35, 0.6, 0.85, 1]
const KANJU = 'M0 -7.8C1.5 -5.4 5.4 -3.4 5.4 0.5C5.4 3.7 2.9 5.9 0 5.9C-2.9 5.9 -5.4 3.7 -5.4 0.5C-5.4 -3.4 -1.5 -5.4 0 -7.8Z'
const KANJU_FLAMES = tufts([[[0, -5], [-3, -15], 2.4, -1], [[0, -5], [0.6, -18], 2.6, 0.6], [[0, -5], [4, -14], 2.4, 1]])
// Sobrancelhas compridas (mayu) que saem da testa e ondulam para trás, como os bigodes; caem rente à cabeça a 25%.
const BROW_HAIRS = [
  [[[-40, -30], [-30, -52], [-6, -60], [22, -54]], 0.2],
  [[[-36, -29], [-22, -46], [0, -50], [26, -44]], 0.55],
] as [Pt[], number][]
const BROW_HAIRS_LOW = [
  [[[-40, -30], [-24, -36], [-2, -36], [22, -28]], 0.2],
  [[[-36, -29], [-20, -33], [2, -31], [26, -24]], 0.55],
] as [Pt[], number][]
// Cicatriz de garra no focinho (≤75%) e a presa da frente lascada (≤25%).
const SNOUT_SCAR = 'M-84 -16L-70 -6M-80 -18L-67 -9'
const UPPER_TEETH_CHIPPED = fangs([[-86, 5, 4], [-80.4, 4.5, 3], [-75, 4.6, 4], [-70, 4.8, 2.6], [-65, 5.6, 4], [-60, 6.6, 3], [-55, 8, 9], [-50, 9, 2.6], [-45, 10, 4], [-40, 10.6, 2.4]], 1)
// Na derrota, a luz do hōju escapa em fagulhas que sobem e somem.
const MOTES = Array.from({ length: 8 }, (_, k) => [(noise(k + 2100) - 0.5) * 26, (noise(k + 2110) - 0.5) * 10, 0.8 + noise(k + 2120)])

/**
 * Quadros (SMIL) de um bigode: a curva-base com uma onda que corre da raiz para a ponta, crescendo para a ponta.
 * reach corta o bigode (faixa ≥2). Ondas com período inteiro: o último quadro é igual ao primeiro.
 */
const whisker = (curve: Pt[], phase: number, reach: number) => Array.from({ length: 13 }, (_, f) => `M${samples(16).map((k) => {
  const t = k * reach
  const [x, y] = at(curve, t)
  const { nx, ny } = frame(curve, t)
  const off = 7 * t * Math.sin(2 * Math.PI * (f / 12 + phase - t))
  return pt([x + nx * off, y + ny * off])
}).join('L')}`).join(';')
const UPPER_WHISKER: Pt[] = [[-97, -6], [-132, -30], [-112, -72], [-48, -82]]
const LOWER_WHISKER: Pt[] = [[-93, 2], [-128, 18], [-120, 56], [-60, 64]]
// Em voo, inteiros; da faixa 2 em diante o de baixo cortado; derrotado, caídos no chão.
const WHISKERS = [
  [whisker(UPPER_WHISKER, 0, 1), whisker(LOWER_WHISKER, 0.4, 1)],
  [whisker(UPPER_WHISKER, 0, 1), whisker(LOWER_WHISKER, 0.4, 0.45)],
  [whisker([[-97, -6], [-112, -2], [-116, 14], [-104, 30]], 0, 1), whisker([[-93, 2], [-104, 12], [-100, 26], [-84, 32]], 0, 1)],
]

/**
 * A pérola é o hōju (如意宝珠), a joia que realiza desejos que o dragão leva consigo: gota de ponta para cima, com o
 * halo de chamas (kaen) em volta e três línguas mais altas subindo da ponta. Racha a partir de 50% e apaga na derrota.
 */
const HOJU = 'M0 -16C3 -11 11 -7 11 1C11 7.6 6 12 0 12C-6 12 -11 7.6 -11 1C-11 -7 -3 -11 0 -16Z'
const HOJU_BAND = 'M-10.6 4.4C-4 7.6 4 7.6 10.6 4.4'
const HOJU_FLAMES = tufts([[[0, -14], [-6, -34], 4.5, -2], [[0, -14], [1, -40], 5, 1], [[0, -14], [8, -32], 4.5, 2]])
// Chamas do hōju (kaen) em volta dele.
const AURA = tufts(Array.from({ length: 9 }, (_, k) => [polar(8, k * 40), polar(19 + noise(k + 5) * 6, k * 40 + 14), 6, 2]))
const CLOUD = 'M0 0C-8 -2 -10 -14 0 -16C0 -28 18 -32 26 -22C30 -34 52 -36 58 -22C64 -30 82 -28 84 -16C96 -18 104 -6 96 0Z'
const CLOUD_LINES = 'M26 -22C28 -14 38 -14 38 -20C38 -24 33 -25 32 -21M58 -22C58 -12 72 -12 72 -18C72 -22 67 -22 67 -19M0 -16C6 -10 14 -12 13 -17M96 0C110 2 124 -2 140 4'
const CLOUDS = [[396, 262, 1.9, 0], [548, 118, 0.9, 0], [26, 64, 0.8, 0], [214, 314, 1.2, 1], [500, 306, 1.2, 1]]

/**
 * Sopro de tempestade (ataque), no espaço da cabeça: do canto da boca sai um cone de névoa em direção ao aluno, com
 * três correntes de água em espiral que abrem com a distância, um raio no meio e gotas soltas.
 */
export const MOUTH: Pt = [-98, 3]
const BREATH_CONE = 'M-98 0C-160 -10 -250 -44 -350 -52Q-372 4 -350 60C-250 50 -160 14 -98 6Z'
const BREATH_STREAMS = [[0, 1], [2.1, 0.8], [4.2, 0.6]].map(([phase, amp]) =>
  `M${samples(40).map((t) => pt([MOUTH[0] - t * 250, MOUTH[1] + Math.sin(t * 6 * Math.PI + phase) * (3 + 40 * t) * amp])).join('L')}`)
const BREATH_BOLT = `M${pt(MOUTH)}${Array.from({ length: 9 }, (_, k) => `L${num(MOUTH[0] - (k + 1) * 28)} ${num(MOUTH[1] + (noise(k + 1100) - 0.5) * (8 + k * 4))}`).join('')}`
const BREATH_DROPS = Array.from({ length: 16 }, (_, k): [number, number, number] => {
  const t = 0.2 + noise(k + 1120) * 0.8
  return [MOUTH[0] - t * 250, MOUTH[1] + (noise(k + 1130) - 0.5) * 80 * t, 1 + noise(k + 1140) * 1.6]
})
// Raios correndo entre as pontas da galhada enquanto ele comanda a tempestade (até ela quebrar), dois desenhos por arco.
const ARC_ENDS: Pt[][] = [[[-24, -72], [2, -86]], [[2, -86], [30, -88]], [[30, -88], [36, -76]], [[8, -70], [-16, -46]], [[36, -76], [52, -96]]]
const ARCS = ARC_ENDS.flatMap(([a, b], k) => [0, 1].map((v) => `M${pt(a)}${[0.25, 0.5, 0.75].map((t, j) => {
  const seed = 1200 + k * 20 + v * 10 + j
  return `L${pt([a[0] + (b[0] - a[0]) * t + (noise(seed) - 0.5) * 9, a[1] + (b[1] - a[1]) * t + (noise(seed + 5) - 0.5) * 9])}`
}).join('')}L${pt(b)}`))
// Olho (amêndoa) e a pálpebra que pisca por cima dela; no golpe a pálpebra aperta e a pele enruga.
const EYE = 'M-56 -15Q-48 -24 -37 -18Q-46 -12 -56 -15Z'
const WINCE = 'M-60 -14Q-58 -10 -54 -9M-36 -16Q-33 -13 -32 -9M-50 -24Q-46 -27 -41 -25'
// Golpe: estrela de impacto, escamas arrancadas voando e girando, água espirrando (ele está molhado) e sangue.
export const IMPACT = `M${Array.from({ length: 16 }, (_, k) => pt(polar(k % 2 ? 7 : 18 + noise(k + 1300) * 6, k * 22.5))).join('L')}Z`
export const SCALE_SHARD = 'M-3.4 -2.6Q3 -3.2 4.2 0Q3 3.2 -3.4 2.6Q-1.2 0 -3.4 -2.6Z'
export const SHARDS = Array.from({ length: 10 }, (_, k) => ({ x: (noise(k + 1310) - 0.5) * 110, y: -24 - noise(k + 1320) * 56, r: (noise(k + 1330) - 0.5) * 900 }))
export const SPLASH = Array.from({ length: 12 }, (_, k) => ({ x: (noise(k + 1340) - 0.5) * 70, y: -10 - noise(k + 1350) * 40, r: 0.8 + noise(k + 1360) * 1.4 }))
// Escamas que se soltam do corpo quando ele perde uma faixa: vértebra de onde caem e deriva para o lado.
export const SHED = Array.from({ length: 9 }, (_, k): [number, number, number] => [2 + Math.floor(noise(k + 2200) * 24), (noise(k + 2210) - 0.5) * 30, (noise(k + 2220) - 0.5) * 720])
export const DISCHARGE = Array.from({ length: 5 }, (_, k) => `M0 0${[1, 2, 3].map((j) => `L${pt(add(polar(j * 9, k * 72 + 20), [(noise(k * 3 + j + 2300) - 0.5) * 8, (noise(k * 3 + j + 2310) - 0.5) * 8]))}`).join('')}`).join('')
// Poeira de areia molhada onde o corpo bate no chão ao cair, e o vapor que sobe dele depois.
export const DUST = Array.from({ length: 5 }, (_, k): [number, number, number] => [(k - 2) * 9, -4 - noise(k + 1400) * 8, 6 + noise(k + 1410) * 6])

export const HIT = [{ translate: '0 0' }, { translate: '-10px 0' }, { translate: '10px 0' }, { translate: '0 0' }]
export const ROAR = [{ rotate: '-2deg' }, { rotate: '-30deg', offset: 0.25 }, { rotate: '-30deg', offset: 0.75 }, { rotate: '-2deg' }]
export const PUPIL_SLIT = [{ scale: '1 1' }, { scale: '0.35 1', offset: 0.2 }, { scale: '0.35 1', offset: 0.8 }, { scale: '1 1' }]
export const EAR_FLAT = [{ rotate: '0deg' }, { rotate: '38deg', offset: 0.25 }, { rotate: '38deg', offset: 0.7 }, { rotate: '0deg' }]
export const RECOIL = [{ rotate: '0deg' }, { rotate: '3deg', offset: 0.3 }, { rotate: '-1.5deg', offset: 0.65 }, { rotate: '0deg' }]
export const CLENCH = [{ rotate: '-2deg' }, { rotate: '1deg', offset: 0.3 }, { rotate: '-2deg' }]
export const LUNGE = [{ translate: '0 0', scale: '1' }, { translate: '-40px 10px', scale: '1.06' }, { translate: '0 0', scale: '1' }]

function Flame({ part, s }: { part: Tufts; s: number }) {
  const { fin, flame, strand } = useContext(RyuLook)
  return (
    <>
      <path d={part.outer} fill={fin[s]} />
      <path d={part.inner} fill={flame[s]} opacity={0.85} />
      <path d={part.strands} fill="none" stroke={strand} strokeWidth={0.6} strokeLinecap="round" opacity={0.45} />
    </>
  )
}

// Junta de perna na ponta do osso anterior: gira base graus e balança ±swing (vezes --amp), atrasada lag do ciclo.
function Joint({ at, base, swing, lag, children }: { at?: Pt; base: number; swing: number; lag: number; children: ReactNode }) {
  return (
    <g transform={at ? `translate(${pt(at)})` : undefined}>
      <g className="ryu-joint" style={{ transform: `rotate(${num(base)}deg)`, '--swing': swing, '--lag': lag } as CSSProperties}>{children}</g>
    </g>
  )
}

function Wisp({ k, i }: { k: number; i: number }) {
  return (
    <g transform={`scale(${k})`}>
      <g className="ryu-wisp" style={{ '--i': i } as CSSProperties}>
        <path d={WISP} fill="#E8EEF2" fillOpacity={0.92} stroke="#93A9BA" strokeWidth={0.8} />
        <path d={WISP_LINES} fill="none" stroke="#93A9BA" strokeWidth={0.8} strokeLinecap="round" />
      </g>
    </g>
  )
}

function Bone({ len, w0, w1, s, rings = 0 }: { len: number; w0: number; w1: number; s: number; rings?: number }) {
  const { skin, edge, id } = useContext(RyuLook)
  const d = bone(len, w0, w1)
  return (
    <>
      <path d={d} fill={skin[s]} stroke={edge} strokeWidth={0.8} />
      {rings > 0 && <path d={scutes(len, w0, w1, rings)} fill="none" stroke={edge} strokeWidth={0.6} opacity={0.45} />}
      <path d={d} fill={`url(#${id}-cylinder)`} />
    </>
  )
}

// Dedo de duas falanges com a almofada embaixo: a de baixo abre e fecha menos que a da ponta, que vem depois.
function Finger({ at, base, curl, s, broken }: { at: Pt; base: number; curl: number; s: number; broken?: boolean }) {
  const { edge, id } = useContext(RyuLook)
  return (
    <Joint at={at} base={base} swing={8 * curl} lag={0.4}>
      <ellipse cx="3.6" cy={num(1.7 * curl)} rx="2.6" ry="1.2" fill="#7E6A5C" opacity={0.8} />
      <Bone len={7} w0={2.5} w1={2.1} s={s} rings={1} />
      <Joint at={[7, 0]} base={22 * curl} swing={16 * curl} lag={0.5}>
        <Bone len={6} w0={2.1} w1={1.7} s={s} rings={1} />
        <g transform="translate(5.5 0)">
          <path d={broken ? clawStub(curl) : claw(curl)} fill={`url(#${id}-talon)`} stroke="#6A5A3C" strokeWidth={0.5} />
          {!broken && <path d={clawRidge(curl)} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />}
          <path d={sheath(curl)} fill="none" stroke={edge} strokeWidth={0.8} strokeLinecap="round" />
        </g>
      </Joint>
    </Joint>
  )
}

function Kanju({ s }: { s: number }) {
  const { id } = useContext(RyuLook)
  return (
    <g transform="translate(9 3)">
      <circle r="12" fill={`url(#${id}-kanju-glow)`} opacity={KANJU_GLOW[s]} />
      {/* Cada faixa perdida, a kanju pulsa e a maré baixa mais um pouco. */}
      {s > 0 && [0, 1].map((k) => (
        <circle key={`${s}-${k}`} className="ryu-pulse" r="7" fill="none" stroke="#FFE08A" strokeWidth={1.2} style={{ '--i': k } as CSSProperties} />
      ))}
      <g className="ryu-kaen" opacity={KANJU_GLOW[s]}>
        <path d={KANJU_FLAMES.outer} fill="#F2C860" opacity={0.7} />
        <path d={KANJU_FLAMES.inner} fill="#FFF4D0" opacity={0.85} />
      </g>
      <path d={KANJU} fill={`url(#${id}-kanju)`} stroke="#8A6A2A" strokeWidth={0.5} />
      <path d="M-2.4 -1.6Q-1.6 -3.4 0.4 -3.6" fill="none" stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
    </g>
  )
}

function Leg({ limb, turn, s, far, jewel }: { limb: typeof FRONT_LEG; turn: number; s: number; far?: boolean; jewel?: boolean }) {
  const { horn, sheen, edge, wisps, anatomy } = useContext(RyuLook)
  const [upper, fore, palm] = limb.bones
  const c = limb.curl
  return (
    <g className="ryu-leg" style={{ transform: `rotate(${num(turn)}deg) scale(1.2)`, filter: far ? 'brightness(0.6)' : undefined }}>
      <Joint base={upper[3]} swing={upper[4]} lag={0}>
        {anatomy === 'ryu' && <Flame part={limb.tuft} s={s} />}
        <Bone len={upper[0]} w0={upper[1]} w1={upper[2]} s={s} rings={3} />
        <path d={`M3 ${num(-upper[1] * 0.4)}Q${upper[0] / 2} ${num(-upper[1] * 0.9)} ${upper[0] - 2} ${num(-upper[2] * 0.5)}`} fill="none" stroke={sheen} strokeWidth={0.8} strokeLinecap="round" opacity={0.35} />
        <path d={`M4 ${num(upper[1] * 0.5)}Q${upper[0] / 2} ${num(upper[1] * 0.2)} ${upper[0] - 3} ${num(upper[2] * 0.6)}`} fill="none" stroke={edge} strokeWidth={0.6} opacity={0.35} />
        <Joint at={[upper[0], 0]} base={fore[3]} swing={fore[4]} lag={0.15}>
          {anatomy === 'ryu' && <Flame part={ELBOW} s={s} />}
          <path d="M0 -2.4L-8 -7.4L-6 -4.6L-9 -3L-1 1.4Z" fill={horn[s]} stroke="#5E4B30" strokeWidth={0.5} />
          <Bone len={fore[0]} w0={fore[1]} w1={fore[2]} s={s} rings={4} />
          <Joint at={[fore[0], 0]} base={palm[3]} swing={palm[4]} lag={0.3}>
            <Finger at={[2, 0]} base={130 * c} curl={c} s={s} />
            {[-1, 0, 1].map((k) => <Finger key={k} at={[palm[0], k * 2.2]} base={k * 24 + c * 8} curl={c} s={s} broken={limb === FRONT_LEG && k === 0 && s >= 3} />)}
            <Bone len={palm[0]} w0={palm[1]} w1={palm[2]} s={s} />
            {jewel && s < 4 && <Kanju s={s} />}
            {/* Palma de tigre: a almofada grande embaixo da mão, com o vinco no meio. */}
            <ellipse cx={num(palm[0] * 0.55)} cy={num(c * 2.6)} rx="3.8" ry="2.1" fill="#7E6A5C" stroke={edge} strokeWidth={0.4} />
            <path d={`M${num(palm[0] * 0.55 - 2)} ${num(c * 2.6)}h4`} stroke="#4E3E34" strokeWidth={0.5} />
          </Joint>
        </Joint>
      </Joint>
      {wisps && s < 3 && (
        <g transform={`translate(${far ? 4 : -8} 14)`}>
          <Wisp k={0.75} i={far ? 1 : 0} />
        </g>
      )}
    </g>
  )
}

/**
 * Vértebra i com o resto da cadeia (children) pendurado na ponta. A cadeia é montada duas três vezes com as mesmas juntas
 * (e as mesmas animações) em três camadas: só as pernas de lá, o corpo por cima delas e, por cima de tudo, só as pernas
 * de cá. Assim nenhuma perna atravessa o corpo nem entra na barriga das vértebras vizinhas.
 */
function Vertebra({ i, s, bend, heading, layer, every, attack, children }: { i: number; s: number; bend: number; heading: number; layer: 'far' | 'body' | 'near'; every: number; attack: number | null; children: ReactNode }) {
  const { skin, belly, fin, flame, stripe, edge, shadow, sheen, gold, plate, strand, ground, wisps, jewel, anatomy, id } = useContext(RyuLook)
  const thunder = anatomy === 'thunder'
  const seg = SEGMENTS[i]
  const leg = i === 4 ? { limb: FRONT_LEG, turn: -heading + FRONT_DROP[s] } : i === 15 ? { limb: HIND_LEG, turn: -heading + HIND_DROP[s] } : null
  const legAt = `translate(${L / 2} ${num(HALF[i] * 0.7)})`
  return (
    <g transform={i > 0 ? `translate(${L} 0)` : undefined}>
      <g className="ryu-seg" style={{ transform: `rotate(${num(bend)}deg)`, '--i': i } as CSSProperties}>
        {layer === 'far' && leg && <g transform={`${legAt} translate(-5 -4)`}><Leg {...leg} s={s} far /></g>}
        {layer === 'near' && leg && <g transform={legAt}><Leg {...leg} s={s} jewel={jewel && leg.limb === HIND_LEG} /></g>}
        {layer === 'near' && wisps && WISPS.includes(i) && s < 3 && (
          <g transform={`translate(${L / 2} ${num(HALF[i] * 0.8)})`}>
            <g style={{ transform: `rotate(${num(-heading)}deg)` }}>
              <Wisp k={1.3} i={i} />
            </g>
          </g>
        )}
        {layer === 'body' && (
          <>
            {thunder ? <Crest seg={seg} s={s} torn={s >= 2 && TORN.includes(i)} /> : seg.mane ? <Flame part={seg.mane} s={s} /> : (
              <g>
                <path d={s >= 2 && TORN.includes(i) ? seg.torn : seg.fin} fill={fin[s]} stroke="#6E1E14" strokeWidth={0.6} />
                <path d={s >= 2 && TORN.includes(i) ? seg.torn : seg.fin} fill={`url(#${id}-fin)`} />
                {!(s >= 2 && TORN.includes(i)) && <path d={seg.rays} fill="none" stroke={strand} strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />}
                <path d={seg.vein} fill="none" stroke={flame[s]} strokeWidth={1} opacity={0.7} />
              </g>
            )}
            <path d={seg.body} fill={skin[s]} />
            {stripe && <path d={seg.stripe} fill={stripe[s]} opacity={0.85} />}
            <path d={seg.belly} fill={belly[s]} />
            {thunder ? (
              <>
                <path d={seg.diamonds} fill="none" stroke={edge} strokeWidth={0.6} opacity={0.5} />
                <path d={seg.keels} fill="none" stroke={sheen} strokeWidth={0.8} strokeLinecap="round" opacity={[0.4, 0.34, 0.26, 0.16, 0.08][s]} />
              </>
            ) : (
              <>
                <path d={seg.shade} fill={edge} opacity={0.22} />
                <path d={seg.sheen} fill={sheen} opacity={[0.3, 0.27, 0.2, 0.12, 0.06][s]} />
                <path d={seg.gold} fill={gold} opacity={[0.32, 0.28, 0.2, 0.1, 0.04][s]} />
                <path d={seg.scales} fill="none" stroke={edge} strokeWidth={0.7} opacity={0.55} />
              </>
            )}
            <path d={seg.dorsal} fill="none" stroke={edge} strokeWidth={0.9} opacity={0.5} />
            {!thunder && <path d={seg.lateral} fill="none" stroke="#0A2A20" strokeWidth={1.3} strokeLinecap="round" opacity={0.5} />}
            <path d={seg.plateShade} fill={plate} opacity={0.22} />
            <path d={seg.plates} fill="none" stroke={plate} strokeWidth={0.8} opacity={0.6} />
            <path d={seg.plateLight} fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.3} />
            <path d={seg.back} fill={shadow} opacity={0.18} />
            <path d={seg.body} fill={`url(#${id}-cylinder)`} />
            <path d={seg.ridge} stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.18} />
            <path d={seg.edge} fill="none" stroke={edge} strokeWidth={0.9} opacity={0.65} />
            {(thunder ? s < 2 && i % 4 === 1 && i < 10 : s === 0 && !seg.mane && i % 7 === 3) && (
              <g className="ryu-arc" style={{ '--i': i } as CSSProperties} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={seg.spark} stroke="#8EC2FF" strokeWidth={2.4} opacity={0.4} />
                <path d={seg.spark} stroke="#F4FAFF" strokeWidth={0.8} />
              </g>
            )}
            {s === 0 && <path className="ryu-gleam" d={seg.rim} fill="none" stroke="#FFE7A0" strokeWidth={1.6} strokeLinecap="round" />}
            {s < 3 && <path className="ryu-wet" d={seg.wet} fill="none" stroke="#FFFFFF" strokeWidth={1.3} strokeLinecap="round" />}
            {s === 4 && <path d={seg.sand} fill="none" stroke={ground} strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />}
            {attack !== null && <path key={attack} className="ryu-charge" d={seg.ridge} fill="none" stroke="#CFE6FF" strokeWidth={2.4} strokeLinecap="round" />}
            {every > 0 && <path key={every} className="ryu-lit" d={seg.rim} fill="none" stroke="#EAF2FF" strokeWidth={2} strokeLinecap="round" />}
            {CRACKED.some(([k, from]) => k === i && s >= from) && <path d={seg.crack} fill="none" stroke="#0A2018" strokeWidth={0.8} strokeLinejoin="round" opacity={0.8} />}
            {RIPPED.filter(([k, from]) => k === i && s >= from).map(([k]) => (
              <g key={k}>
                <path d={seg.bare} fill="#6A4640" stroke="#3A1E18" strokeWidth={0.7} opacity={0.85} />
                <path d={seg.bare} fill="none" stroke="#C8786C" strokeWidth={0.6} opacity={0.6} transform="translate(0.6 0.6)" />
              </g>
            ))}
            {CUTS.filter(([k, from]) => k === i && s >= from).map(([k]) => (
              <g key={k} fill="none" strokeLinecap="round">
                <path d={seg.cut} stroke="#C0574B" strokeWidth={3.4} opacity={0.5} />
                <path d={seg.cut} stroke={BLOOD} strokeWidth={1.4} />
                {s >= 2 && <path d={seg.drip} fill={BLOOD} />}
              </g>
            ))}
          </>
        )}
        {children}
      </g>
    </g>
  )
}

/** Gradientes, filtro e recortes do corpo, com os ids prefixados pelo visual (Look.id). */
export function RyuDefs() {
  const { id, shadow } = useContext(RyuLook)
  return (
    <defs>
      {/* Volume de cilindro na largura de cada vértebra: dorso com brilho, flanco limpo e ventre na sombra. */}
      <linearGradient id={`${id}-cylinder`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={shadow} stopOpacity={0.4} />
        <stop offset=".16" stopColor="#FFFFFF" stopOpacity={0.2} />
        <stop offset=".42" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset=".75" stopColor={shadow} stopOpacity={0.1} />
        <stop offset="1" stopColor={shadow} stopOpacity={0.42} />
      </linearGradient>
      <linearGradient id={`${id}-head-form`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.24} />
        <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset="1" stopColor={shadow} stopOpacity={0.4} />
      </linearGradient>
      <radialGradient id={`${id}-membrane`} gradientUnits="userSpaceOnUse" cx="-26" cy="11" r="23">
        <stop offset="0" stopColor="#5A1613" />
        <stop offset=".55" stopColor="#8E2E28" />
        <stop offset="1" stopColor="#B5534B" />
      </radialGradient>
      <linearGradient id={`${id}-tongue`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E0716A" />
        <stop offset="1" stopColor="#9C302A" />
      </linearGradient>
      {/* Chifre de bode (anatomy 'thunder'): escuro na base, clareando até a ponta de osso. */}
      <linearGradient id={`${id}-goat`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#2A1E12" stopOpacity={0.5} />
        <stop offset=".6" stopColor="#5A4630" stopOpacity={0} />
        <stop offset="1" stopColor="#E8D8A8" stopOpacity={0.85} />
      </linearGradient>
      <radialGradient id={`${id}-iris`} cx=".45" cy=".4" r=".7">
        <stop offset="0" stopColor="#FFF2B0" />
        <stop offset=".4" stopColor="#F5C03A" />
        <stop offset="1" stopColor="#B5560F" />
      </radialGradient>
      <radialGradient id={`${id}-pearl`} cx=".35" cy=".3" r=".75">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".4" stopColor="#E2F5FF" />
        <stop offset=".8" stopColor="#82C6EE" />
        <stop offset="1" stopColor="#3C84C0" />
      </radialGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0" stopColor="#9ED8FF" stopOpacity={0.6} />
        <stop offset=".5" stopColor="#6CB8F0" stopOpacity={0.18} />
        <stop offset="1" stopColor="#6CB8F0" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-eye-glow`}>
        <stop offset="0" stopColor="#FFD86A" stopOpacity={0.7} />
        <stop offset="1" stopColor="#FFB020" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-breath`} gradientUnits="userSpaceOnUse" cx="-98" cy="3" r="270">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
        <stop offset=".5" stopColor="#B8D8E8" stopOpacity={0.5} />
        <stop offset="1" stopColor="#8AB0C4" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${id}-rage-glow`}>
        <stop offset="0" stopColor="#FF6A3A" stopOpacity={0.9} />
        <stop offset=".5" stopColor="#E0302A" stopOpacity={0.35} />
        <stop offset="1" stopColor="#E0302A" stopOpacity={0} />
      </radialGradient>
      {/* Barbatana translúcida: clareia para a borda, onde a luz atravessa. */}
      <linearGradient id={`${id}-fin`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#5A0E08" stopOpacity={0.3} />
        <stop offset=".6" stopColor="#FFB060" stopOpacity={0} />
        <stop offset="1" stopColor="#FFD090" stopOpacity={0.45} />
      </linearGradient>
      <radialGradient id={`${id}-kanju`} cx=".35" cy=".3" r=".8">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".45" stopColor="#FFF0C0" />
        <stop offset="1" stopColor="#D8A040" />
      </radialGradient>
      <radialGradient id={`${id}-kanju-glow`}>
        <stop offset="0" stopColor="#FFE08A" stopOpacity={0.7} />
        <stop offset="1" stopColor="#FFC04A" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-talon`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#C8B488" />
        <stop offset=".5" stopColor="#F4EBD3" />
        <stop offset="1" stopColor="#3A3024" />
      </linearGradient>
      <filter id={`${id}-soft-shadow`} x="-40%" y="-80%" width="180%" height="260%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
      <clipPath id={`${id}-head-clip`}><path d={HEAD} /></clipPath>
      <clipPath id={`${id}-jaw-clip`}><path d={JAW_PATH} /></clipPath>
      <clipPath id={`${id}-sea-clip`}><rect y={SEA} width="680" height={330 - SEA} /></clipPath>
    </defs>
  )
}

/** Cadeia do corpo numa das três camadas (Vertebra), com a cauda de tufos na ponta. */
export function Spine({ s, bends, headings, every, attack, layer }: { s: number; bends: number[]; headings: number[]; every: number; attack: number | null; layer: 'far' | 'body' | 'near' }) {
  const { flame, wisps, anatomy, crest = [] } = useContext(RyuLook)
  return SEGMENTS.reduceRight<ReactNode>((child, _, i) => (
    <Vertebra i={i} s={s} bend={bends[i]} heading={headings[i]} layer={layer} every={every} attack={attack}>{child}</Vertebra>
  ), layer === 'body' && (anatomy === 'thunder' ? (
    <g className="ryu-tail">
      <path d={BOLT_TAIL} fill={crest[s]} stroke="#5A7A92" strokeWidth={0.7} strokeLinejoin="round" />
      <path d={BOLT_TAIL_CORE} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinejoin="round" opacity={CHARGE[s]} />
    </g>
  ) : (
    <g className="ryu-tail">
      <g opacity={0.7}>
        <Flame part={TAIL_OUTER} s={s} />
      </g>
      <Flame part={TAIL_TUFT} s={s} />
      <path d="M2 0C10 -6 20 -4 22 4C23 10 16 13 12 9C9 6 12 2 15 4" fill="none" stroke={flame[s]} strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
      {wisps && s < 3 && (
        <g transform="translate(14 18)">
          <Wisp k={0.9} i={3} />
        </g>
      )}
    </g>
  )))
}

/**
 * Cabeça no espaço da nuca, com a mandíbula, os olhos, a galhada, a juba e os bigodes. behind fica atrás de tudo e
 * breath é o sopro do ataque, de cada criatura; os refs recebem as animações de golpe e ataque.
 */
export function RyuHead({ s, lure, hit, attack, every, jaw, ear, pupil, behind, breath }: { s: number; lure: boolean; hit: number | null; attack: number | null; every: number; jaw: RefObject<SVGGElement>; ear: RefObject<SVGGElement>; pupil: RefObject<SVGEllipseElement>; behind?: ReactNode; breath: ReactNode }) {
  const { skin, belly, horn, edge, shadow, anatomy, crest = [], id } = useContext(RyuLook)
  const thunder = anatomy === 'thunder'
  const goat = s >= 2 ? GOAT_HORN_BROKEN : GOAT_HORN
  return (
  <g className="ryu-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
    {behind}
    {thunder ? (
      <>
        <path d={goat} transform="translate(12 -3)" fill={horn[s]} stroke="#1E160E" strokeWidth={0.6} style={{ filter: 'brightness(0.6)' }} />
        <path d={CROWN} fill={crest[s]} stroke="#5A7A92" strokeWidth={0.6} strokeLinejoin="round" />
        <path d={CROWN_CORE} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinejoin="round" opacity={CHARGE[s]} />
      </>
    ) : (
      <>
        <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} transform="translate(12 -3)" fill="none" stroke="#4E3E27" strokeWidth={5.5} strokeLinecap="round" />
        <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} transform="translate(12 -3)" fill="none" stroke="#A8936A" strokeWidth={3.6} strokeLinecap="round" />
        <g className="ryu-mane" style={{ transform: `rotate(${MANE_DROOP[s]}deg)` }}>
          <Flame part={MANE} s={s} />
        </g>
      </>
    )}

    <path d={UPPER_MEMBRANE.fill} fill={`url(#${id}-membrane)`} />
    <path d={UPPER_MEMBRANE.fold} fill="none" stroke="#5E1A16" strokeWidth={0.8} opacity={0.7} />
    <g className="ryu-jaw" ref={jaw}>
      {thunder ? <path d={CHIN_BARBS} fill={horn[s]} stroke="#1E160E" strokeWidth={0.4} /> : <Flame part={BEARD} s={s} />}
      {/* a partir de 25% a língua sai pendurada pelo canto da boca no lugar da bifurcada */}
      {s < 3 && (
        <g className={thunder ? 'thunder-tongue' : undefined}>
          <path d={TONGUE} fill={`url(#${id}-tongue)`} stroke="#6E1F1B" strokeWidth={0.6} />
          <path d={TONGUE_GROOVE} fill="none" stroke="#7A2420" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
        </g>
      )}
      <path d={LOWER_MEMBRANE.fill} fill={`url(#${id}-membrane)`} />
      <path d={LOWER_MEMBRANE.fold} fill="none" stroke="#5E1A16" strokeWidth={0.8} opacity={0.7} />
      <path d={JAW_PATH} fill={skin[s]} stroke={edge} strokeWidth={0.9} />
      <path d="M-84 18C-74 22 -56 23 -40 22" fill="none" stroke={belly[s]} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
      <path d={CHIN_SCALES} fill="none" stroke={edge} strokeWidth={0.5} opacity={0.4} clipPath={`url(#${id}-jaw-clip)`} />
      <path d={JAW_PATH} fill={`url(#${id}-head-form)`} />
      <path d={LOWER_TEETH} fill={IVORY} stroke="#8A7A5A" strokeWidth={0.4} />
    </g>

    <path d={HEAD} fill={skin[s]} stroke={edge} strokeWidth={0.9} />
    <g clipPath={`url(#${id}-head-clip)`}>
      <path d="M-14 -6q3 2 0 5M-8 -11q3 2 0 5M-20 -1q3 2 0 5M-6 -1q3 2 0 5M0 -7q3 2 0 5M-2 -15q3 2 0 5M-26 -6q3 2 0 5" fill="none" stroke={edge} strokeWidth={0.7} opacity={0.5} />
      <path d="M-60 -6C-52 -2 -42 0 -34 2M-40 -9C-32 -3 -22 1 -12 3" fill="none" stroke={edge} strokeWidth={0.8} opacity={0.4} />
      <path d={CHEEK_SCALES} fill="none" stroke={edge} strokeWidth={0.55} opacity={0.4} />
      <path d={SNOUT_SCALES} fill="none" stroke={edge} strokeWidth={0.5} opacity={0.35} />
      <path d={EYE_SOCKET} fill={shadow} opacity={0.25} />
      <rect x="-104" y="-34" width="114" height="50" fill={`url(#${id}-head-form)`} />
    </g>
    {thunder ? (
      <>
        <path d={CHEEK_SPIKES} fill={horn[s]} stroke="#1E160E" strokeWidth={0.5} strokeLinejoin="round" />
        <path d={PIT} fill="#1A0F0A" />
      </>
    ) : (
      <>
        <Flame part={JOWL} s={s} />
        <Flame part={FRILL} s={s} />
        <Flame part={MANE_FRONT} s={s} />
      </>
    )}
    {!thunder && (
    <>
    <g className="ryu-ear" ref={ear} style={{ transform: `rotate(${EAR_DROOP[s]}deg)` }}>
      <g className="ryu-ear-flick">
        <path d={s >= 2 ? EAR_TORN : EAR} fill={skin[s]} stroke={edge} strokeWidth={0.8} />
        <path d={EAR_INNER} fill="#C98A7C" opacity={s >= 2 ? 0.55 : 0.8} />
        <path d={EAR_FUR} fill="none" stroke="#EADBB0" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
      </g>
    </g>
    <path d={SHAKUBOKU} fill={s >= 3 ? '#3E4A44' : skin[s]} stroke={edge} strokeWidth={0.8} />
    <path d={SHAKUBOKU_RIDGES} fill="none" stroke={edge} strokeWidth={0.6} opacity={0.6} />
    <path d="M-44 -37Q-40 -41 -36 -39" fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={s >= 3 ? 0.1 : 0.4} />
    {s >= 3 && <path d={SHAKUBOKU_CRACK} fill="none" stroke="#0A1A14" strokeWidth={0.8} strokeLinejoin="round" />}
    <circle className="ryu-gekirin" cx="-9" cy="13.4" r="6" fill={`url(#${id}-rage-glow)`} opacity={GLOW[s] * 0.5} />
    <path d={GEKIRIN} fill="#E8B04A" stroke="#8A3A1A" strokeWidth={0.6} />
    <path d="M-8 11.4Q-12 13.4 -8 15.4" fill="none" stroke="#FFF2C0" strokeWidth={0.6} opacity={0.7} />
    {hit !== null && s >= 1 && <circle key={`rage-${hit}`} className="ryu-rage" cx="-9" cy="13.4" r="14" fill={`url(#${id}-rage-glow)`} />}
    </>
    )}
    <path d="M-32 -24C-50 -23 -68 -16 -84 -14" fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.4} />
    {attack !== null && (
      <g key={`snarl-${attack}`} className="ryu-snarl">
        <path d={GUM} fill="#C2564E" stroke="#6E1F1B" strokeWidth={0.5} />
        <path d={SNARL_WRINKLES} fill="none" stroke={edge} strokeWidth={0.8} strokeLinecap="round" />
      </g>
    )}
    <path d="M-88 6.6C-76 5.6 -62 7.6 -50 10.4C-42 12.2 -34 13 -29 12" fill="none" stroke="#8E3A34" strokeWidth={1} opacity={0.7} />
    <path d={LIP} fill="none" stroke={edge} strokeWidth={1.4} />
    <path d={s >= 3 ? UPPER_TEETH_CHIPPED : UPPER_TEETH} fill={IVORY} stroke="#8A7A5A" strokeWidth={0.4} />
    {s >= 3 && <path d="M-87.6 9L-84.4 8.4L-85.6 10.6Z" fill="#B8AC92" />}
    {s >= 3 && <path d={MOUTH_BLOOD} fill={BLOOD} />}
    {s === 3 && <path d="M-90 6C-95 8 -98 12 -97 15C-95 16 -92 14 -91 11C-90 9 -88 7 -86 6.4Z" fill={`url(#${id}-tongue)`} stroke="#6E1F1B" strokeWidth={0.5} />}
    {s === 4 && <path d={TONGUE_OUT} fill={`url(#${id}-tongue)`} stroke="#6E1F1B" strokeWidth={0.6} />}
    <path d={NOSE} fill={skin[s]} stroke={edge} strokeWidth={0.5} opacity={0.9} />
    <path d={NOSE} fill={`url(#${id}-head-form)`} />
    <path d={NOSTRIL_RIM} fill="none" stroke={edge} strokeWidth={0.8} strokeLinecap="round" />
    <path d="M-95 -12q4 -4 8 -1q-4 1 -8 1Z" fill="#0E1F18" />
    <circle cx="-97" cy="-6" r="1.9" fill={skin[s]} stroke={edge} strokeWidth={0.5} />
    <circle cx="-93" cy="2" r="1.7" fill={skin[s]} stroke={edge} strokeWidth={0.5} />
    <path d="M-86 -14C-91 -18 -96 -16 -97 -11" fill="none" stroke={edge} strokeWidth={0.9} opacity={0.5} />

    {lure && (
      <g>
        <path d={EYE} fill={skin[s]} stroke={edge} strokeWidth={0.5} />
        <path d="M-56 -15Q-46 -14 -37 -18" fill="none" stroke="#1A0F0A" strokeWidth={1.2} strokeLinecap="round" />
      </g>
    )}
    {s < 4 && !lure && (
      <g>
        <circle className={thunder ? 'thunder-gleam' : undefined} cx="-46.5" cy="-17.2" r={thunder ? 15 : 11} fill={`url(#${id}-eye-glow)`} opacity={[0.9, 0.7, 0.4, 0, 0][s]} />
        <path d={EYE} fill="#1A0F0A" />
        <ellipse cx="-46.5" cy="-17.2" rx="5.2" ry="3.6" fill={`url(#${id}-iris)`} />
        <path d="M-50.6 -17.2h2.6M-43 -17.2h2.6M-46.5 -20.4v1.6" stroke="#B5560F" strokeWidth={0.4} opacity={0.6} />
        {attack !== null && <circle key={`flare-${attack}`} className="ryu-snarl" cx="-46.5" cy="-17.2" r="16" fill={`url(#${id}-eye-glow)`} />}
        {hit !== null && s >= 1 && <ellipse key={`red-${hit}`} className="ryu-rage" cx="-46.5" cy="-17.2" rx="5.2" ry="3.6" fill="#E0302A" />}
        <ellipse className="ryu-pupil" ref={pupil} cx="-46" cy="-17.2" rx="1" ry="3.2" fill="#120804" />
        <circle cx="-48" cy="-18.6" r="0.8" fill="#FFFFFF" />
        <circle cx="-44" cy="-15.6" r="0.4" fill="#FFFFFF" opacity={0.6} />
        {s === 3 && <path d="M-56 -15Q-48 -24 -37 -18Q-47 -16.4 -56 -15Z" fill={skin[s]} />}
        <path d={LOWER_LID} fill="none" stroke={edge} strokeWidth={0.7} opacity={0.7} />
        <path className="ryu-lid" d={EYE} fill={skin[s]} stroke={edge} strokeWidth={0.5} />
        {hit !== null && (
          <g key={hit} className="ryu-wince">
            <path d={EYE} fill={skin[s]} stroke={edge} strokeWidth={0.5} />
            <path d="M-56 -15Q-46 -16 -37 -18" fill="none" stroke="#1A0F0A" strokeWidth={1.3} strokeLinecap="round" />
            <path d={WINCE} fill="none" stroke={edge} strokeWidth={0.8} strokeLinecap="round" />
          </g>
        )}
      </g>
    )}
    {s === 4 && <path d="M-56 -15Q-46 -13.6 -37 -18" fill="none" stroke="#1A0F0A" strokeWidth={1.3} strokeLinecap="round" />}
    {s >= 1 && (
      <g fill="none" strokeLinecap="round">
        <path d={SNOUT_SCAR} stroke="#C0574B" strokeWidth={2.2} opacity={0.5} />
        <path d={SNOUT_SCAR} stroke={BLOOD} strokeWidth={0.9} />
      </g>
    )}
    {!thunder && (s >= 3 ? BROW_HAIRS_LOW : BROW_HAIRS).map(([curve, phase], k) => {
      const values = whisker(curve, phase, 1)
      return (
        <path key={k} d={values.slice(0, values.indexOf(';'))} fill="none" stroke="#EADBB0" strokeWidth={1.1} strokeLinecap="round" opacity={0.85}>
          {!STILL && s < 4 && <animate attributeName="d" values={values} dur={`${CYCLE[s] * 2.4 + k * 0.4}s`} repeatCount="indefinite" />}
        </path>
      )
    })}
    <path d={LID_CREASE} fill="none" stroke={edge} strokeWidth={0.6} opacity={0.5} />
    <path d="M-61 -18Q-50 -32 -32 -28Q-44 -24 -61 -18Z" fill={skin[s]} stroke={edge} strokeWidth={0.9} />
    <path d="M-57 -20.6q2 -2.4 4.4 -1.6M-51 -24q2 -2.2 4.4 -1.4M-45 -26q2 -2 4.4 -1" fill="none" stroke={edge} strokeWidth={0.5} opacity={0.5} />
    <path d="M-56 -21Q-48 -28 -36 -27" fill="none" stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" opacity={0.35} />
    {thunder ? (
      <>
        <path d={VIPER_BROW} fill={skin[s]} stroke={edge} strokeWidth={0.9} />
        <path d={VIPER_BROW} fill={`url(#${id}-head-form)`} />
        <path d={VIPER_BROW_SCALES} fill="none" stroke={edge} strokeWidth={0.6} opacity={0.6} />
      </>
    ) : <Flame part={BROWS} s={s} />}
    {s >= 2 && <path d="M-30 -20Q-26 -14 -29 -6Q-31 -13 -30 -20Z" fill={BLOOD} />}

    {thunder ? (
      <>
        <path d={goat} fill={horn[s]} stroke="#1E160E" strokeWidth={0.7} />
        <path d={goat} fill={`url(#${id}-goat)`} />
        <path d={s >= 2 ? GOAT_RINGS_BROKEN : GOAT_RINGS} fill="none" stroke="#1E160E" strokeWidth={0.8} opacity={0.6} />
        <path d="M-28 -32C-22 -46 -10 -55 6 -60" fill="none" stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" opacity={0.3} />
      </>
    ) : (
      <>
        <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} fill="none" stroke="#5E4B30" strokeWidth={6.5} strokeLinecap="round" />
        <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} fill="none" stroke={horn[s]} strokeWidth={4.5} strokeLinecap="round" />
        <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" opacity={0.35} transform="translate(-0.8 -0.8)" />
        <path d={ANTLER_RINGS} fill="none" stroke="#8A7650" strokeWidth={0.6} opacity={0.7} />
        <path d={BURR} fill="#B8A27A" stroke="#5E4B30" strokeWidth={0.7} />
        {s >= 2 && <path d="M3 -71L6 -66L8 -70L7 -66Z" fill="#5E4B30" />}
      </>
    )}
    {every > 0 && <path key={every} className="ryu-lit" d="M8 -18C-2 -30 -16 -31 -27 -27C-35 -33 -46 -31 -51 -24C-60 -20 -73 -18 -85 -17" fill="none" stroke="#EAF2FF" strokeWidth={2} strokeLinecap="round" />}
    {s < 2 && !lure && (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {(thunder ? HORN_ARCS : ARCS).map((d, k) => (
          <g key={k} className="ryu-arc" style={{ '--i': k } as CSSProperties}>
            <path d={d} stroke="#8EC2FF" strokeWidth={3} opacity={0.4} />
            <path d={d} stroke="#F4FAFF" strokeWidth={1} />
          </g>
        ))}
      </g>
    )}
    {attack !== null && s < 2 && (
      <g key={`crown-${attack}`} className="ryu-snarl" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {(thunder ? HORN_ARCS : ARCS).map((d, k) => <path key={k} d={d} stroke="#F4FAFF" strokeWidth={1.4} />)}
        <circle cx={thunder ? 26 : 8} cy={thunder ? -62 : -70} r="20" fill={`url(#${id}-halo)`} />
      </g>
    )}
    {s < 4 && !lure && [0, 1, 2].map((k) => (
      <path key={k} className="ryu-snort" d={blob([-100, -13], 4, 2.6, 1500 + k * 7, 0.4)} fill="#DCE6EA" style={{ '--i': k } as CSSProperties} />
    ))}
    {attack !== null && <g key={attack} className="ryu-breath">{breath}</g>}

    {WHISKERS[[0, 0, 1, 1, 2][s]].map((values, k) => [['#7A6A48', 3], ['#EADBB0', 2], ['#FFFFFF', 0.6]].map(([color, width]) => (
      <path key={`${k}${color}`} d={values.slice(0, values.indexOf(';'))} fill="none" stroke={color as string} strokeWidth={width} strokeLinecap="round" opacity={color === '#FFFFFF' ? 0.5 : 0.95}>
        {!STILL && s < 4 && <animate attributeName="d" values={values} dur={`${CYCLE[s] * 2 + k * 0.3}s`} repeatCount="indefinite" />}
      </path>
    )))}
  </g>
  )
}

function RyuBreath() {
  const { id } = useContext(RyuLook)
  return (
    <>
      <path d={BREATH_CONE} fill={`url(#${id}-breath)`} />
      {BREATH_STREAMS.map((d, k) => <path key={k} d={d} fill="none" stroke={k ? '#BFE0F0' : '#F4FAFF'} strokeWidth={3 - k * 0.8} strokeLinecap="round" opacity={0.85} />)}
      <path d={BREATH_BOLT} fill="none" stroke="#9CC8FF" strokeWidth={4} opacity={0.5} strokeLinejoin="round" />
      <path d={BREATH_BOLT} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinejoin="round" />
      {BREATH_DROPS.map(([x, y, r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill="#E6F4FA" opacity={0.85} />)}
    </>
  )
}

/**
 * Ryū, dragão japonês da batalha, alternativa ao dragão europeu com o mesmo contrato. Corpo de serpente em 28
 * vértebras encaixadas: cada junta tem a sua dobra e uma onda corre da nuca à cauda (atraso por vértebra), então o
 * corpo inteiro ondula; entre as faixas as juntas giram com transição até a pose nova. Voa entre nuvens segurando a
 * pérola; a cada faixa a pele e as chamas se apagam: cortes (≤75%), chifre quebrado, bigode cortado, barbatanas
 * rasgadas e pérola rachada (≤50%), voo baixo e olho semicerrado (≤25%) e, derrotado, cai estendido no chão com a
 * pérola apagada. Os golpes animam o desenho pela Web Animations, sem remontar a cadeia, para não perder as
 * transições.
 *
 * O desenho segue as nove semelhanças (kyūji) do dragão chinês que o Japão herdou: chifres de cervo, cabeça de
 * camelo, olhos de demônio, pescoço de serpente, ventre de concha, escamas de carpa, garras de águia, palmas de tigre
 * e orelhas de boi. Na testa fica o shakuboku, sem o qual ele não sobe ao céu, e na garganta a gekirin, a escama
 * invertida que o enfurece. Ele leva o hōju, a joia dos desejos, e na garra de trás a kanju, a joia da vazante.
 *
 * O cenário é o mar de Itsukushima (Itsukushima.tsx). Acima de LURE da vida é a isca: noite calma de maré cheia, só a
 * pérola (a joia da maré de Ryūjin) boiando diante do torii, e ele dormindo estendido no fundo, apagado sob a água,
 * só com o olho aceso e bolhas subindo das narinas; ao sair dela, as juntas o levam devagar do fundo até o voo,
 * dentro de uma tromba-d'água (Waterspout), e ele traz a tempestade; curado de volta, desce por ela e o mar se acalma.
 * Em voo, a sombra dele passa sobre o mar.
 *
 * Na tempestade os raios correm entre as pontas da galhada, o olho brilha e pisca, o bafo sai das narinas, a água
 * pinga do ventre e o contorno acende a cada clarão do cenário. No golpe do aluno ele aperta o olho e a mandíbula e
 * escamas, água e sangue voam do flanco; no ataque ele ruge e solta o sopro de tempestade em direção ao aluno. As
 * escamas arrancadas deixam a carne à mostra a partir de 50%; na queda, a areia molhada espirra e o vapor sobe do corpo.
 */
const LURE = 0.875
const REVEAL_MS = 2600
const HIDE_MS = 1400

export function Ryu({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const { skin, belly, edge, id } = useContext(RyuLook)
  const s = stageOf(hp, max)
  const lure = max > 0 && hp / max > LURE
  const reveal = useTurnOn(!lure, REVEAL_MS)
  const hide = useTurnOn(lure, HIDE_MS)
  const shown = !lure || hide
  // Dormindo no fundo: o corpo fica sob a água; ao acordar, as juntas o levam devagar da pose submersa até o voo.
  const deep = lure && !hide
  const fighter = useRef<SVGGElement>(null)
  const bends = lure ? SUNK : FLYING.map((bend, i) => bend + (FALLEN[i] - bend) * DROOP[s])
  const headings = bends.map((_, i) => bends.slice(0, i + 1).reduce((sum, b) => sum + b, 0))
  const root = lure ? SUNK_ROOT : ROOT[0].map((v, k) => v + (ROOT[1][k] - v) * DROOP[s])
  const every = flashEvery(s, lure)
  // Dormindo no fundo só respira: onda quase parada e lenta.
  const motion = { '--amp': lure ? 0.1 : AMPLITUDE[s], '--cycle': lure ? '5s' : `${CYCLE[s]}s`, '--every': `${every}s` } as CSSProperties
  const jaw = useRef<SVGGElement>(null)
  const ear = useRef<SVGGElement>(null)
  const pupil = useRef<SVGEllipseElement>(null)
  const body = useRef<SVGGElement>(null)
  // Juntas da espinha no quadro, para o que fica fora da cadeia (pingos, golpe, poeira da queda) seguir o corpo.
  const spine = headings.reduce<Pt[]>((list, h) => [...list, add(list[list.length - 1], polar(L, h))], [[root[0], root[1]]])
  const flank = (i: number, k: number) => add(spine[i], add(polar(L / 2, headings[i]), polar(HALF[i] * k, headings[i] + 90)))
  // Pingos só onde o ventre está virado para baixo.
  const drips = SEGMENTS.map((_, i) => i).filter((i) => i % 3 === 1 && Math.sin(((headings[i] + 90) * Math.PI) / 180) > 0.3).map((i) => flank(i, 0.9))
  const hit = event?.kind === 'hit' ? event.id : null
  const attack = event?.kind === 'attack' ? event.id : null

  useEffect(() => {
    if (!event || STILL) return
    fighter.current?.animate(event.kind === 'hit' ? HIT : LUNGE, { duration: event.kind === 'hit' ? 350 : 500, easing: 'ease-in-out' })
    jaw.current?.animate(event.kind === 'hit' ? CLENCH : ROAR, { duration: event.kind === 'hit' ? 400 : 900, easing: 'ease-in-out' })
    if (event.kind === 'hit') ear.current?.animate(EAR_FLAT, { duration: 700, easing: 'ease-out' })
    if (event.kind === 'hit') body.current?.animate(RECOIL, { duration: 600, easing: 'ease-out' })
    else pupil.current?.animate(PUPIL_SLIT, { duration: 900, easing: 'ease-in-out' })
  }, [event])

  const clouds = (front: number) => CLOUDS.filter((c) => c[3] === front).map(([x, y, k], i) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
      <g className="ryu-cloud" style={{ opacity: CLOUD_FADE[s], animationDelay: `${-i * 2.3}s` }}>
        <path d={CLOUD} fill="#E8EEF2" fillOpacity={0.9} stroke="#93A9BA" strokeWidth={1.1} />
        <path d={CLOUD_LINES} fill="none" stroke="#93A9BA" strokeWidth={1.1} strokeLinecap="round" />
      </g>
    </g>
  ))

  return (
    <svg className={`ryu ${s === 4 ? 'dead' : ''} ${lure ? 'asleep' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={lure ? `Pérola de Ryūjin boiando no mar diante do torii de Itsukushima, com ${hp} de ${max} pontos de vida` : `Ryū com ${hp} de ${max} pontos de vida`}>
      <RyuDefs />

      <Itsukushima s={s} lure={lure} event={event} />
      {s === 4 && <ellipse cx="370" cy="300" rx="270" ry="6" fill="#161313" opacity={0.32} filter={`url(#${id}-soft-shadow)`} />}
      {shown && clouds(0)}
      {(reveal || hide) && <Waterspout sink={hide} />}

      {!lure && s < 4 && (
        <g filter={`url(#${id}-soft-shadow)`}>
          {spine.filter((_, i) => i % 3 === 0).map(([x, y], i) => (
            <ellipse key={i} cx={num(x)} cy={SEA + 10} rx="16" ry="3" fill="#06121E" opacity={num(Math.max(0.05, 0.3 - (SEA - y) / 700))} />
          ))}
        </g>
      )}
      {!lure && s < 4 && <ellipse cx={PEARL[0]} cy={SEA + 6} rx="16" ry="3.6" fill="#9ED8FF" opacity={GLOW[s] * 0.35} />}
      {deep && (
        <g>
          <circle className="itsu-glint" cx={num(root[0] - 46.5)} cy={num(root[1] - 17.2)} r="7" fill={`url(#${id}-eye-glow)`} />
          {[0, 1, 2, 3].map((k) => <circle key={k} className="ryu-bubble" cx={num(root[0] - 98 + k * 2)} cy={num(root[1] - 14)} r={num(1 + noise(k + 2000))} fill="none" stroke="#CFE8FF" strokeWidth={0.6} style={{ '--i': k } as CSSProperties} />)}
        </g>
      )}

      <g ref={fighter}>
        <g className={reveal ? 'ryu-surfacing' : undefined} clipPath={deep ? `url(#${id}-sea-clip)` : undefined} opacity={deep ? 0.3 : 1}>
        <g className="ryu-root" ref={body} style={{ transform: `translate(${num(root[0])}px, ${num(root[1])}px)` }}>
          <Spine s={s} bends={bends} headings={headings} every={every} attack={attack} layer="far" />
          <Spine s={s} bends={bends} headings={headings} every={every} attack={attack} layer="body" />
          <Spine s={s} bends={bends} headings={headings} every={every} attack={attack} layer="near" />

          <RyuHead s={s} lure={lure} hit={hit} attack={attack} every={every} jaw={jaw} ear={ear} pupil={pupil} breath={<RyuBreath />} />
        </g>

        {/* Pingos do mar escorrendo do ventre: uma enxurrada ao sair da água e, molhado de chuva, um pingar contínuo. */}
        {(reveal || (!lure && s < 3)) && (
          <g className={reveal ? 'ryu-pour' : undefined}>
            {drips.map(([x, y], k) => <path key={k} className="ryu-drip" d={`M${num(x)} ${num(y)}q1.4 3 0 4.6q-1.4 -1.6 0 -4.6Z`} fill="#D8ECF4" style={{ '--i': k } as CSSProperties} />)}
          </g>
        )}
        </g>

        {/* Golpe no flanco: impacto, escamas voando, água espirrando e, ferido, sangue. */}
        {hit !== null && shown && (
          <g key={hit} transform={`translate(${pt(flank(HIT_AT, 0))})`}>
            <path className="ryu-impact" d={IMPACT} fill="#FFF6D8" stroke="#F5C03A" strokeWidth={1} />
            {s < 3 && (
              <g className="ryu-impact" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={DISCHARGE} stroke="#8EC2FF" strokeWidth={2.6} opacity={0.5} />
                <path d={DISCHARGE} stroke="#F4FAFF" strokeWidth={0.9} />
              </g>
            )}
            {SHARDS.map(({ x, y, r }, k) => (
              <path key={k} className="ryu-shard" d={SCALE_SHARD} fill={k % 3 ? skin[s] : belly[s]} stroke={edge} strokeWidth={0.5}
                style={{ '--x': `${num(x)}px`, '--y': `${num(y)}px`, '--r': `${num(r)}deg` } as CSSProperties} />
            ))}
            {SPLASH.map(({ x, y, r }, k) => (
              <circle key={k} className="ryu-shard" r={num(r)} fill={s >= 1 && k % 3 === 0 ? BLOOD : '#E6F4FA'}
                style={{ '--x': `${num(x)}px`, '--y': `${num(y)}px`, '--r': '0deg' } as CSSProperties} />
            ))}
          </g>
        )}

        {s === 4 && (
          <g transform={`translate(${pt(add(flank(15, 1.4), [14, 6]))})`}>
            <Kanju s={s} />
          </g>
        )}

        {/* A cada faixa perdida, escamas se soltam e caem girando no mar. */}
        {!lure && s > 0 && (
          <g key={`shed-${s}`}>
            {SHED.map(([i, dx, turn], k) => (
              <g key={k} transform={`translate(${pt(flank(i, 0.3))})`}>
                <path className="ryu-shed" d={SCALE_SHARD} fill={k % 3 ? skin[s] : belly[s]} stroke={edge} strokeWidth={0.5}
                  style={{ '--x': `${num(dx)}px`, '--r': `${num(turn)}deg`, '--i': k } as CSSProperties} />
              </g>
            ))}
          </g>
        )}

        {/* Na derrota: a areia molhada espirra onde o corpo bate, e o vapor da tempestade sobe dele devagar. */}
        {s === 4 && (
          <g>
            {spine.filter((_, i) => i % 4 === 2).map((p, i) => (
              <g key={i} transform={`translate(${pt(add(p, [0, 16]))})`}>
                {DUST.map(([x, y, r], k) => <path key={k} className="ryu-dust" d={blob([x, y], r, r * 0.55, 1600 + i * 10 + k, 0.4)} fill="#C8B48E" style={{ '--i': k } as CSSProperties} />)}
              </g>
            ))}
            {spine.filter((_, i) => i % 6 === 3).map((p, i) => (
              <path key={i} className="ryu-steam" d={blob(add(p, [0, -10]), 10, 5, 1700 + i * 9, 0.45)} fill="#E8EEF2" style={{ '--i': i } as CSSProperties} />
            ))}
          </g>
        )}

        <g transform={`translate(${pt(PEARL)})`}>
          <g className="ryu-pearl" style={{ transform: s === 4 ? 'translate(28px, 50px)' : undefined }}>
            <g className="ryu-pearl-bob">
              <circle r="34" fill={`url(#${id}-halo)`} opacity={GLOW[s]} />
              <g className="ryu-aura" opacity={GLOW[s] * 0.8}>
                <path d={AURA.outer} fill="#7DC3F2" opacity={0.55} />
                <path d={AURA.inner} fill="#D8F0FF" opacity={0.8} />
              </g>
              <g className="ryu-kaen" opacity={GLOW[s]}>
                <path d={HOJU_FLAMES.outer} fill="#7DC3F2" opacity={0.6} />
                <path d={HOJU_FLAMES.inner} fill="#E8F6FF" opacity={0.85} />
              </g>
              <path d={HOJU} fill={`url(#${id}-pearl)`} stroke="#2F6E9E" strokeWidth={0.6} />
              <path d={HOJU_BAND} fill="none" stroke="#2F6E9E" strokeWidth={0.6} opacity={0.5} />
              <path d={HOJU} fill="#2B3138" opacity={[0, 0, 0.12, 0.35, 0.6][s]} />
              <path className="ryu-swirl" d="M0 -8A8 8 0 0 1 0 8A4 4 0 0 1 0 0A4 4 0 0 0 0 -8Z" fill="#FFFFFF" opacity={GLOW[s] * 0.45} />
              <ellipse cx="-3.6" cy="-4.2" rx="3.4" ry="2.2" fill="#FFFFFF" opacity={0.8} transform="rotate(-30 -3.6 -4.2)" />
              {s === 4 && MOTES.map(([x, y, rad], k) => <circle key={k} className="ryu-mote" cx={num(x)} cy={num(y)} r={num(rad)} fill="#BFE6FF" style={{ '--i': k } as CSSProperties} />)}
            {s >= 2 && <path d="M2 -11L0 -5L4 -1L1 4L3 10M0 -5L-4 -3M4 -1L8 0" fill="none" stroke="#1F3D55" strokeWidth={0.8} strokeLinejoin="round" />}
            </g>
          </g>
        </g>
      </g>

      {shown && clouds(1)}
      <Itsukushima s={s} lure={lure} event={event} front />
    </svg>
  )
}
