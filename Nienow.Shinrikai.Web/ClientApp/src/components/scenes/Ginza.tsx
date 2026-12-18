import type { CSSProperties, ReactNode } from 'react'
import { blob, noise, num, polar, samples, shade, useDef, type Pt } from '../battle/art'
import { Layer } from './Graveyard'

/**
 * Ginza ao entardecer, por onde anda o dragão a vapor (lore.ts). Ao longe, o Fuji entre as serras, as nuvens de barriga
 * acesa e os corvos voltando ao ninho; os telhados de Edo com os kura, o salão e o pagode de Zōjō-ji e a torre de vigia
 * de incêndio; a estação de Shinbashi de pedra, com a plataforma coberta, a locomotiva, os vagões, o semáforo e o
 * telégrafo. Mais perto, a oficina-fundição de Tanaka Hisashige (por dentro, o eixo de transmissão, o torno e o
 * vazamento do cadinho) e o quarteirão de tijolos com a colunata, as lojas e as varandas. Na frente, a calçada com os
 * lampiões a gás e as árvores plantadas em 1874, e a vida da rua: na isca (lure, a fase dela), o acendedor, os
 * riquixás, o ônibus a cavalo, o yatai de soba, o jornaleiro e o povo que se junta; na luta, a rua esvazia, ele derruba
 * os lampiões, o gás do cano partido arde, o sino de alarme toca e chegam os bombeiros com o matoi e a bomba; derrotado,
 * a fumaça se abre sobre a rua à noite, as estrelas aparecem, o soba volta e o guarda faz a ronda com a lanterna. As
 * camadas correm em parallax (Layer).
 */
const W = 680
const H = 330
const HORIZON = 206
const STREET = 296
// Pé dos prédios e topo da calçada.
const WALK = STREET - 10
const BRICK = '#6E3426'
const BRICK_DARK = '#3A1A14'
const STUCCO = '#D8CDB6'
const STUCCO_DARK = '#6A5E4E'
const IRON = '#1E1A18'
const GAS = '#FFD890'
const GOLD = '#C8A050'
const PAPER = '#E8DCC0'
const WOOD = '#2A1E14'
const INK = '#1C1618'
const WATER = '#BFDCF0'

// Fumaça de carvão por faixa (0 a 4): fecha o céu e só se abre na derrota.
const SMOKE = [0.15, 0.35, 0.55, 0.75, 0.05]
// Quantos lampiões da calçada (de LAMPS) estão derrubados, ardendo, em cada faixa.
const FALLEN = [0, 1, 2, 4, 4]

const vars = (v: Record<string, string | number>) => v as CSSProperties
// Braços, varas e cordas das figuras: traço na cor do corpo (currentColor).
const limb = { stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', fill: 'none' } as const
// Raios de uma roda de raio r, a partir do centro (0, 0).
const spokes = (r: number, n: number) => samples(n).slice(0, -1).map((u) => `M0 0l${polar(r, u * 360).map(num).join(' ')}`).join('')

// --- O céu ---

// Nuvens do entardecer (centro, raio).
const CLOUDS: [Pt, number][] = [[[80, 58], 42], [[236, 30], 56], [[392, 70], 34], [[540, 40], 48], [[630, 96], 30], [[170, 104], 26]]
const MOON: Pt = [118, 50]
// Corvos (início, atraso): à tarde voltam ao ninho; na luta, debandam.
const CROWS = Array.from({ length: 8 }, (_, k): [Pt, number] => [[noise(k + 3800) * 240, 30 + noise(k + 3810) * 70], k * 1.7])
// Fumaça de carvão que o vento arrasta pelo céu na luta (centro, raio).
const DRIFT = Array.from({ length: 6 }, (_, k): [Pt, number] => [[k * 116 + noise(k + 3830) * 50, 24 + noise(k + 3840) * 70], 40 + noise(k + 3850) * 30])

// --- Longe: as serras, o Fuji, os telhados de Edo, os templos e a torre de vigia ---

const FUJI = `M380 ${HORIZON}L440 ${HORIZON - 30}Q452 ${HORIZON - 40} 458 ${HORIZON - 44}H470Q476 ${HORIZON - 40} 488 ${HORIZON - 30}L560 ${HORIZON}Z`
const FUJI_SNOW = `M446 ${HORIZON - 36}Q452 ${HORIZON - 40} 458 ${HORIZON - 44}H470Q476 ${HORIZON - 40} 482 ${HORIZON - 34}L476 ${HORIZON - 31}L471 ${HORIZON - 35}L466 ${HORIZON - 30}L461 ${HORIZON - 35}L455 ${HORIZON - 31}L451 ${HORIZON - 35}Z`
// Tanzawa à esquerda do Fuji e Hakone à direita; as pontas batem na mesma altura para a emenda do parallax.
const RIDGES = [
  `M0 ${HORIZON}V${HORIZON - 8}Q40 ${HORIZON - 22} 90 ${HORIZON - 14}T190 ${HORIZON - 20}T300 ${HORIZON - 12}T400 ${HORIZON - 4}V${HORIZON}Z`,
  `M520 ${HORIZON}Q560 ${HORIZON - 16} 600 ${HORIZON - 12}T${W} ${HORIZON - 8}V${HORIZON}Z`,
]
// Telhados de Edo: cada um um telhado de quatro águas com a cumeeira (x, largura, altura).
const ROOFS = Array.from({ length: 22 }, (_, k): [number, number, number] => [k * 32 + noise(k + 3000) * 14, 30 + noise(k + 3010) * 18, 6 + noise(k + 3020) * 6])
const roof = ([x, w, h]: [number, number, number]) => `M${num(x)} ${HORIZON + 4}V${num(HORIZON - h * 0.4)}L${num(x + w * 0.2)} ${num(HORIZON - h)}H${num(x + w * 0.8)}L${num(x + w)} ${num(HORIZON - h * 0.4)}V${HORIZON + 4}Z`
// Hinomi-yagura: a torre de escada de onde se vigiava o fogo, com o sino de alarme (hanshō) no alto.
const YAGURA: Pt = [150, HORIZON - 4]
// Zōjō-ji: o pagode de cinco andares (cada andar: base, meia largura do corpo, meia largura do beiral) e o salão.
const PAGODA: Pt = [252, HORIZON]
const TIERS = Array.from({ length: 5 }, (_, i): [number, number, number] => [PAGODA[1] - 2 - i * 9.6, 5.6 - i * 0.5, 13 - i * 1.5])
const PAGODA_TOP = TIERS[4][0] - 9.4
const HALL: [number, number] = [282, 344]
// Kura, os armazéns de reboco branco à prova de fogo, e os pinheiros dos jardins.
const KURA = [64, 404, 476]
const EDO_PINES = [22, 362, 528, 622]

// --- A estação de Shinbashi, o trem e o telégrafo ---

// Bloco do meio de dois andares, as alas mais baixas (x, largura, altura, telhado).
const STATION: [number, number, number, number][] = [[392, 70, 46, 14], [352, 40, 30, 9], [462, 40, 30, 9]]
const STATION_BASE = HORIZON + 12
const LOCO: Pt = [530, STATION_BASE]
// Vagões britânicos de quatro rodas atrás da locomotiva (x) e a cobertura da plataforma sobre eles.
const COACHES = [566, 590, 614]
const CANOPY: [number, number] = [500, 646]
const TANK: Pt = [262, STATION_BASE]
const SIGNAL: Pt = [300, STATION_BASE]
// Postes de telégrafo ao longo da via (x) e a curva dos fios entre eles.
const POLES = [40, 200, 330, 600]

// --- A oficina de Tanaka: o galpão, a chaminé e o guindaste ---

const SHED: [number, number] = [392, 640]
const SHED_EAVE = 226
const SHED_RIDGE = 204
const SHED_MID = (SHED[0] + SHED[1]) / 2
const CHIMNEY: Pt = [600, SHED_EAVE]
const CHIMNEY_TOP = 66
const CRANE: Pt = [372, 286]
// Fumaça da chaminé: atraso e tamanho de cada bolha.
const PLUMES = Array.from({ length: 6 }, (_, k): [number, number] => [k * 1.1, 6 + noise(k + 3100) * 5])
// Polias do eixo de transmissão no portão (x relativo ao meio, raio).
const PULLEYS: [number, number][] = [[-18, 4], [-4, 2.6], [10, 3.4]]
// Faíscas do vazamento (deslocamento x, y e atraso).
const SPARKS = Array.from({ length: 8 }, (_, k): [number, number, number] => [(noise(k + 3900) - 0.5) * 18, -6 - noise(k + 3910) * 12, noise(k + 3920) * 0.8])

// --- O quarteirão de tijolos de Ginza, com a colunata ---

const BLOCK: [number, number] = [0, 318]
const ROOFLINE = 196
const BALCONY = 238
const BAY = (BLOCK[1] - BLOCK[0]) / 8
// Placas de loja penduradas na colunata, por vão (o resto fica vazio): relógios, fotografia, cozido de boi, jornal.
const SIGNS: Record<number, string> = { 1: '時計', 3: '写真', 5: '牛鍋', 7: '新聞' }
// O que cada loja vende, por vão: tecidos, relógios, chá, fotografia, lampiões de querosene, gyūnabe, artigos
// ocidentais e jornais.
type Goods = 'cloth' | 'clock' | 'tea' | 'camera' | 'lamp' | 'pot' | 'hat' | 'paper'
const GOODS: Goods[] = ['cloth', 'clock', 'tea', 'camera', 'lamp', 'pot', 'hat', 'paper']
// Cor do noren e do brasão (mon) de cada loja.
const NOREN: [string, string][] = [['#22304A', PAPER], ['#3A2418', GOLD], ['#2E4A30', PAPER], ['#22304A', PAPER], ['#4A2A40', '#E8D090'], ['#7A1E18', '#F0E0C0'], ['#22304A', GOLD], ['#1E1E22', PAPER]]
// Janelas do andar de cima acesas, por vão; as que estilhaçam a partir da faixa 2.
const LIT = [true, false, true, true, false, true, false, true]
const BROKEN = [2, 5]
// Vãos com vasos na varanda e com chaminé no telhado.
const POTS = [2, 5, 7]
const CHIMNEYS = [1, 4, 6]
// Poste de telégrafo na esquina do quarteirão.
const TPOLE = 338

// --- A calçada, a rua e a gente ---

const LAMPS = [70, 240, 410, 580]
// A ordem em que caem: os da frente do dragão primeiro.
const LAMP_ORDER = [2, 0, 3, 1]
const RUTS = [STREET + 10, STREET + 21]
const PUDDLES: [Pt, number][] = [[[120, 318], 22], [[350, 324], 30], [[520, 316], 18]]
const COBBLES = Array.from({ length: 60 }, (_, k): [Pt, number] => [[noise(k + 3200) * W, STREET + 6 + noise(k + 3210) * 26], 1.2 + noise(k + 3220) * 1.8])
// As árvores de rua plantadas em 1874: cerejeira, pinheiro e bordo, já no outono.
type Tree = 'sakura' | 'matsu' | 'momiji'
const TREES: [number, Tree][] = [[150, 'sakura'], [322, 'matsu'], [494, 'momiji'], [632, 'sakura']]
// O meio-fio de granito (blocos de x), as grelhas de ferro da sarjeta e as tampas de pedra entre elas.
const CURBS = samples(21).map((u) => u * W)
const GRATES = [34, 196, 286, 470, 556]
// Folhas caídas na calçada e na sarjeta, juntas debaixo das árvores de folha (ponto, giro, árvore).
const LITTER = Array.from({ length: 28 }, (_, k): [Pt, number, number] => {
  const tree = [0, 2, 3][k % 3]
  return [[TREES[tree][0] + (noise(k + 4100) - 0.5) * 60, WALK + 2 + noise(k + 4110) * 12], noise(k + 4120) * 180, tree]
})
// Na isca, as guirlandas de lanternas da exposição, de lampião a lampião (a última emenda no primeiro da cópia seguinte do
// Layer), e quantas lanternas leva cada uma.
const GARLANDS = LAMPS.map((x, k): [number, number] => [x, LAMPS[k + 1] ?? LAMPS[0] + W])
const GARLAND_N = 7
// Folhas caindo das árvores (início, atraso).
const LEAVES = Array.from({ length: 12 }, (_, k): [Pt, number] => [[TREES[k % 4][0] + (noise(k + 4000) - 0.5) * 30, 250 + noise(k + 4010) * 20], noise(k + 4020) * 6])

type Garb = 'kimono' | 'coat' | 'hanten' | 'junsa'
type Hat = 'bun' | 'mage' | 'bowler' | 'kasa' | 'zukin' | 'kepi' | 'bare'
// Quem olha da varanda na isca (vão, traje, cabeça, virado).
const WATCHERS: [number, Garb, Hat, boolean][] = [[0, 'kimono', 'bun', false], [3, 'coat', 'bowler', true], [6, 'kimono', 'mage', false]]

// Silhuetas a 30 unidades de altura, pés em (0, 0): o corpo de cada traje, o acabamento e o que vai na cabeça.
const BODY: Record<Garb, string> = {
  kimono: 'M-3 -23Q-5 -18 -4.4 -10L-5.2 0H5.2L4.4 -10Q5 -18 3 -23Q0 -24.4 -3 -23Z',
  coat: 'M-3.4 -23Q-4.4 -16 -3.6 -10L-2.6 -9.6L-2.8 0H-0.6L0 -8L0.6 0H2.8L2.6 -9.6L3.6 -10Q4.4 -16 3.4 -23Q0 -24.4 -3.4 -23Z',
  hanten: 'M-3.6 -23L-4.8 -11H-2.6L-3 0H-1L0 -8L1 0H3L2.6 -11H4.8L3.6 -23Q0 -24.4 -3.6 -23Z',
  junsa: 'M-3.2 -23Q-4 -16 -3.4 -11L-2.8 0H-0.6L0 -8L0.6 0H2.8L3.4 -11Q4 -16 3.2 -23Q0 -24.4 -3.2 -23Z',
}
const TRIM: Record<Garb, string> = {
  kimono: 'M-4.4 -15.6h8.8M-4.5 -13h9M-1.6 -23L0 -19.6L1.6 -23M0.6 -13L-1 -1',
  coat: 'M0 -23V-10M-1.4 -23L0 -19L1.4 -23M-3.6 -10.4h7.2',
  hanten: 'M-4.2 -15h8.4M-1.4 -23L-1 -11M1.4 -23L1 -11',
  junsa: 'M-3.6 -14h7.2M0 -23V-14M-1.2 -23L0 -21.4L1.2 -23',
}
const HATS: Record<Hat, string> = {
  bun: 'M-2.8 -27.6q0 -3 2.8 -3t2.8 3q-0.6 -1.6 -2.8 -1.6t-2.8 1.6ZM-1.6 -31.2a1.6 1.2 0 1 1 3.2 0a1.6 1.2 0 1 1 -3.2 0Z',
  mage: 'M-2.6 -27.4q0.2 -2.6 2.6 -2.6t2.6 2.6ZM-0.4 -29.6l2.8 -1.4l0.4 0.8l-2.8 1.2Z',
  bowler: 'M-3.8 -28.2h7.6v0.9h-7.6ZM-2.4 -28.2q0 -3.2 2.4 -3.2t2.4 3.2Z',
  kasa: 'M-6.4 -27.2L0 -31.8L6.4 -27.2Q0 -28.2 -6.4 -27.2Z',
  zukin: 'M-3.4 -21.6V-27q0 -3.6 3.4 -3.6t3.4 3.6v5.4l-1.2 0.4V-26.6q0 -2.2 -2.2 -2.2t-2.2 2.2v5.4Z',
  kepi: 'M-2.4 -28.2l0.4 -2.8h4l0.4 2.8ZM-2.6 -28.4h6l-0.8 0.8h-4.4Z',
  bare: '',
}

/*
 * A roupa de quem está perto, na frente do estrado da isca, em vez da silhueta: o pano e o forro, a faixa (obi) do
 * quimono, o cabelo e os braços. arms diz que manga cai de cada lado (a de cá, a de lá); a que não cai vem nos filhos,
 * apontando ou erguida.
 */
type Dress = { cloth: string; lining: string; obi?: string; hair?: string; arms?: [boolean, boolean] }
const SKIN = '#D8AE84'
// O lado de lá de cada coisa fica na sombra; o de cá pega a luz quente do poente e das lanternas.
const SHADE: Record<Garb, string> = {
  kimono: 'M0.8 -24.2Q5 -18 4.4 -10L5.2 0H1.6L1.2 -10Z',
  coat: 'M0.6 -24.2Q4.4 -16 3.6 -10L2.6 -9.6L2.8 0H0.8L0.6 -8Z',
  hanten: 'M0.6 -24.2L3.6 -23L4.8 -11H2.6L3 0H1L0.6 -8Z',
  junsa: 'M0.6 -24.2Q4 -16 3.4 -11L2.8 0H0.8L0.6 -8Z',
}
const RIM: Record<Garb, string> = {
  kimono: 'M-3 -23Q-5 -18 -4.4 -10L-5.2 0',
  coat: 'M-3.4 -23Q-4.4 -16 -3.6 -10L-2.6 -9.6L-2.8 0',
  hanten: 'M-3.6 -23L-4.8 -11M-2.6 -11L-3 0',
  junsa: 'M-3.2 -23Q-4 -16 -3.4 -11L-2.8 0',
}
// A manga caída do lado de cá, com a mão em hand (a de lá é o espelho): a do quimono larga (tamoto), as outras justas.
const SLEEVE: Record<Garb, [string, Pt]> = {
  kimono: ['M-2.8 -22.8Q-5.8 -21 -6.2 -15.4Q-5.4 -13.4 -3.4 -14.2L-3.2 -20Z', [-4.8, -13.6]],
  coat: ['M-3.2 -22.6Q-4.9 -20 -4.9 -13.6H-3.3L-2.8 -20Z', [-4.1, -12.9]],
  hanten: ['M-3.4 -22.8L-5.7 -14.6H-3.9L-2.8 -20Z', [-4.8, -13.9]],
  junsa: ['M-3 -22.6Q-4.6 -20 -4.6 -13.8H-3L-2.6 -20Z', [-3.8, -13.1]],
}
// Os pés: geta de madeira com as tabi brancas, sapatos de couro, ou waraji de palha.
const FEET: Record<Garb, [string, string]> = {
  kimono: ['M-3.6 -0.9h2.8v0.9h-2.8ZM0.8 -0.9h2.8v0.9h-2.8Z', '#5A3A22'],
  coat: ['M-3.4 -0.9h3v0.9h-3.6ZM0.4 -0.9h3l0.6 0.9h-3.6Z', '#141010'],
  hanten: ['M-3.4 -0.6h2.8v0.6h-2.8ZM0.6 -0.6h2.8v0.6h-2.8Z', '#B8A070'],
  junsa: ['M-3.4 -0.9h3v0.9h-3.6ZM0.4 -0.9h3l0.6 0.9h-3.6Z', '#141010'],
}
const hatColor = (hat: Hat, hair: string) => (hat === 'bun' || hat === 'mage' ? hair : hat === 'kasa' ? '#B0965E' : '#1C1818')

/**
 * Uma pessoa de pé em (x, y), na escala k; os filhos (braços, coisas na mão) vêm no mesmo sistema. head é a animação da
 * cabeça, que gira no pescoço. Sem dress é uma silhueta de tone; com ela, vestida e com a luz do entardecer.
 */
function Figure({ x, y, k = 1, garb, hat, tone = INK, trim = '#5A4A48', flip = false, lean = 0, head, dress, children }: { x: number; y: number; k?: number; garb: Garb; hat: Hat; tone?: string; trim?: string; flip?: boolean; lean?: number; head?: string; dress?: Dress; children?: ReactNode }) {
  const at = `translate(${num(x)} ${num(y)}) scale(${flip ? -k : k} ${k}) rotate(${lean})`
  if (dress === undefined) {
    return (
      <g transform={at} color={tone} fill="currentColor">
        <path d={BODY[garb]} />
        <g className={head}>
          <circle cy={-26.4} r={2.6} />
          <path d={HATS[hat]} />
        </g>
        <path d={TRIM[garb]} fill="none" stroke={trim} strokeWidth={0.6} />
        {children}
      </g>
    )
  }
  const { cloth, lining, obi, hair = '#141010', arms = [true, true] } = dress
  const [sleeve, [hx, hy]] = SLEEVE[garb]
  return (
    <g transform={at} color={cloth} fill="currentColor">
      <path d={FEET[garb][0]} fill={FEET[garb][1]} />
      {garb === 'kimono' && <path d="M-3.3 -1.8h2.2v0.9h-2.2ZM1.1 -1.8h2.2v0.9h-2.2Z" fill="#EEE6D8" />}
      {arms.map((down, side) => down && (
        <g key={side} transform={side ? 'scale(-1 1)' : undefined}>
          <path d={sleeve} />
          {side === 1 && <path d={sleeve} fill="#000" opacity={0.28} />}
          <circle cx={hx} cy={hy} r={0.9} fill={SKIN} />
        </g>
      ))}
      <path d={BODY[garb]} />
      {garb === 'coat' && <path d="M-2.8 -10H2.8V0H-2.8Z" fill="#000" opacity={0.25} />}
      <path d={SHADE[garb]} fill="#000" opacity={0.28} />
      <path d={RIM[garb]} fill="none" stroke="#F0A868" strokeWidth={0.5} opacity={0.6} />
      <path d={TRIM[garb]} fill="none" stroke={lining} strokeWidth={0.6} />
      {garb === 'kimono' && (
        <g>
          <path d="M-4.4 -16.4h8.8v3.4h-8.8Z" fill={obi ?? lining} />
          <path d="M-4.4 -14.7h8.8" stroke="#E8C060" strokeWidth={0.3} />
          <path d="M-1.6 -23L0 -19.6L1.6 -23" fill="none" stroke="#F0E8DC" strokeWidth={0.7} />
        </g>
      )}
      {(garb === 'coat' || garb === 'junsa') && (
        <g>
          <path d="M-1.3 -23L0 -19.4L1.3 -23Z" fill="#E8E4DC" />
          <path d="M-0.5 -22.6h1l-0.5 1.4Z" fill="#2A1A1A" />
          <path d="M0.6 -18.4v0.01M0.6 -15.6v0.01M0.6 -12.8v0.01" stroke={garb === 'junsa' ? '#C8A050' : '#0E0A0A'} strokeWidth={0.7} strokeLinecap="round" />
        </g>
      )}
      <g className={head}>
        <path d="M-0.9 -24.4h1.8v1.6h-1.8Z" fill="#A87A58" />
        <circle cy={-26.4} r={2.6} fill={SKIN} />
        <path d="M0 -29A2.6 2.6 0 0 1 0 -23.8Z" fill="#000" opacity={0.25} />
        <path d="M-2.4 -25.6A2.6 2.6 0 0 1 -1.2 -28.6" fill="none" stroke="#F0A868" strokeWidth={0.4} opacity={0.7} />
        <path d={HATS[hat]} fill={hatColor(hat, hair)} />
        {hat === 'bun' && <circle cx={1.9} cy={-30.6} r={0.5} fill="#C83A2A" />}
      </g>
      {children}
    </g>
  )
}

/** Roda de raios girando; o aro inteiro dá o centro do giro. */
function Wheel({ x, y, r, n = 10, t = 1.2, color = WOOD }: { x: number; y: number; r: number; n?: number; t?: number; color?: string }) {
  return (
    <g transform={`translate(${num(x)} ${num(y)})`}>
      <g className="ginza-spin" style={vars({ '--t': `${t}s` })}>
        <circle r={r} fill="none" stroke={color} strokeWidth={r * 0.14} />
        <path d={spokes(r * 0.94, n)} stroke={color} strokeWidth={0.5} />
        <circle r={r * 0.18} fill={color} />
      </g>
    </g>
  )
}

// --- O céu ---

/** Nuvens do entardecer: a barriga acesa pelo sol posto (à noite, pela lua) e o dorso escuro. */
function Clouds({ night }: { night: boolean }) {
  return (
    <g>
      {CLOUDS.map(([[x, y], r], k) => (
        <g key={k}>
          <path d={blob([x, y + r * 0.08], r, r * 0.26, 3860 + k, 0.35)} fill={night ? '#5A5A78' : '#F0A070'} opacity={0.7} />
          <path d={blob([x - r * 0.1, y - r * 0.04], r * 0.94, r * 0.24, 3870 + k, 0.35)} fill={night ? '#20223A' : '#5A3A5A'} opacity={0.85} />
          <path d={blob([x + r * 0.3, y - r * 0.14], r * 0.5, r * 0.18, 3880 + k, 0.4)} fill={night ? '#2A2C46' : '#7A4A62'} opacity={0.7} />
          <path d={`M${num(x - r * 0.7)} ${num(y + r * 0.22)}Q${x} ${num(y + r * 0.32)} ${num(x + r * 0.8)} ${num(y + r * 0.2)}`} fill="none" stroke={night ? '#8A8EA8' : '#FFD8A0'} strokeWidth={0.8} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

/** A lua crescente da noite da derrota, acesa do lado do poente, com o halo na fumaça que se abriu. */
function Moon() {
  const [x, y] = MOON
  return (
    <g>
      <circle cx={x} cy={y} r={30} fill="#F4ECD0" opacity={0.06} />
      <circle cx={x} cy={y} r={18} fill="#F4ECD0" opacity={0.1} />
      <path d={`M${x} ${y - 11}a11 11 0 1 1 0 22a7 11 0 1 0 0 -22Z`} fill="#F4ECD0" />
      <path d={`M${x + 7} ${y - 3}a1.2 1 0 1 0 0.1 0ZM${x + 5} ${y + 5}a0.9 0.7 0 1 0 0.1 0Z`} fill="#C8C0A8" opacity={0.7} />
    </g>
  )
}

/** Corvos: à tarde voltam ao ninho devagar; na luta, debandam assustados para o outro lado. */
function Crows({ scared }: { scared: boolean }) {
  return (
    <g fill="#140E12">
      {CROWS.map(([[x, y], delay], k) => (
        <g key={k} className="ginza-crow" style={vars({ '--d': `${num(-delay * (scared ? 0.5 : 1))}s`, '--t': scared ? '7s' : '16s', '--dx': scared ? '-300px' : '440px', '--dy': scared ? '-60px' : '-20px' })}>
          <g transform={`translate(${num(scared ? x + 360 : x)} ${num(y)}) scale(${num(0.8 + noise(k + 3820) * 0.5)})`}>
            <g className="ginza-flap" style={vars({ '--d': `${num(-noise(k + 3825))}s` })}>
              <path d="M-5 0q2.4 -2.6 5 0q2.6 -2.6 5 0q-2.6 -1 -5 1q-2.4 -2 -5 -1Z" />
            </g>
          </g>
        </g>
      ))}
    </g>
  )
}

// --- Longe ---

/** O pagode de cinco andares de Zōjō-ji: cada andar mais estreito, os beirais revirados e o sōrin de nove anéis. */
function Pagoda({ tone, rim }: { tone: string; rim: string }) {
  const [x, y] = PAGODA
  return (
    <g fill={tone}>
      <path d={`M${x - 8} ${y + 4}V${y - 2}h16V${y + 4}Z`} />
      {TIERS.map(([b, w, e], i) => (
        <g key={i}>
          <path d={`M${num(x - w)} ${num(b)}V${num(b - 6)}h${num(w * 2)}V${num(b)}Z`} />
          <path d={`M${num(x - e)} ${num(b - 5)}l1.4 -2Q${num(x - e * 0.5)} ${num(b - 8)} ${num(x - w)} ${num(b - 9.4)}H${num(x + w)}Q${num(x + e * 0.5)} ${num(b - 8)} ${num(x + e - 1.4)} ${num(b - 7)}L${num(x + e)} ${num(b - 5)}Q${x} ${num(b - 7.4)} ${num(x - e)} ${num(b - 5)}Z`} />
          <path d={`M${num(x - e + 1)} ${num(b - 5.2)}Q${x} ${num(b - 7.2)} ${num(x + e - 1)} ${num(b - 5.2)}`} fill="none" stroke={rim} strokeWidth={0.5} opacity={0.6} />
          <path d={`M${num(x - w + 1)} ${num(b - 1)}v-3h1.6v3Z`} fill={rim} opacity={0.4} />
        </g>
      ))}
      <path d={`M${x - 0.6} ${num(PAGODA_TOP)}V${num(PAGODA_TOP - 18)}h1.2V${num(PAGODA_TOP)}Z`} />
      <path d={samples(9).slice(1).map((u) => `M${x - 2} ${num(PAGODA_TOP - 2 - u * 12)}h4`).join('')} stroke={tone} strokeWidth={0.7} />
      <path d={`M${x} ${num(PAGODA_TOP - 18)}q-2 -2 0 -4q2 2 0 4Z`} />
    </g>
  )
}

/** O salão principal de Zōjō-ji: o telhado irimoya de beirais curvos sobre as colunas, com as pontas da cumeeira. */
function Hall({ tone, rim }: { tone: string; rim: string }) {
  const [a, b] = HALL
  const mid = (a + b) / 2
  const y = HORIZON
  return (
    <g fill={tone}>
      <path d={`M${a + 6} ${y + 4}V${y - 12}H${b - 6}V${y + 4}Z`} />
      <path d={samples(8).map((u) => `M${num(a + 8 + u * (b - a - 16))} ${y - 11}v12`).join('')} stroke={rim} strokeWidth={0.5} opacity={0.4} />
      <path d={`M${a - 4} ${y - 11}Q${a + 10} ${y - 14} ${a + 16} ${y - 24}L${mid - 6} ${y - 30}H${mid + 6}L${b - 16} ${y - 24}Q${b - 10} ${y - 14} ${b + 4} ${y - 11}Q${mid} ${y - 15} ${a - 4} ${y - 11}Z`} />
      <path d={`M${mid - 8} ${y - 26}L${mid} ${y - 33}L${mid + 8} ${y - 26}Z`} fill={rim} opacity={0.3} />
      <path d={`M${mid - 7} ${y - 31}q-2 -3 1 -4M${mid + 7} ${y - 31}q2 -3 -1 -4`} fill="none" stroke={tone} strokeWidth={1.2} />
      <path d={`M${a - 2} ${y - 11.6}Q${mid} ${y - 15.4} ${b + 2} ${y - 11.6}`} fill="none" stroke={rim} strokeWidth={0.5} opacity={0.5} />
      <path d={`M${mid - 18} ${y - 4}h36v-3h-36Z`} fill={rim} opacity={0.25} />
    </g>
  )
}

/** Kura: o armazém de reboco branco, com a faixa de namako (azulejo em losango) embaixo e a janelinha de ferro. */
function Kura({ x, night }: { x: number; night: boolean }) {
  const y = HORIZON
  const wall = night ? '#4A4A5A' : '#C8B4B0'
  return (
    <g>
      <path d={`M${x} ${y + 4}V${y - 16}h18V${y + 4}Z`} fill={wall} />
      <path d={`M${x} ${y + 4}V${y - 4}h18V${y + 4}Z`} fill={night ? '#2A2A36' : '#5A5058'} />
      <path d={`M${x} ${y - 4}l8 8M${x + 6} ${y - 4}l8 8M${x + 12} ${y - 4}l6 6M${x + 18} ${y - 4}l-8 8M${x + 12} ${y - 4}l-8 8M${x + 6} ${y - 4}l-6 6`} stroke={wall} strokeWidth={0.4} opacity={0.6} />
      <path d={`M${x - 2} ${y - 16}L${x + 9} ${y - 23}L${x + 20} ${y - 16}Z`} fill={night ? '#14121E' : '#2A2030'} />
      <path d={`M${x + 7} ${y - 12}h4v4h-4Z`} fill={night ? '#14121E' : '#2A2030'} />
      <path d={`M${x + 9} ${y - 23}v-1.6`} stroke={night ? '#14121E' : '#2A2030'} strokeWidth={1.4} />
    </g>
  )
}

/** Pinheiro de jardim em silhueta: o tronco torto e as almofadas de agulhas. */
function EdoPine({ x, tone }: { x: number; tone: string }) {
  const y = HORIZON + 4
  return (
    <g fill={tone}>
      <path d={`M${x - 1} ${y}Q${x - 3} ${y - 12} ${x + 2} ${y - 22}l1.4 0.6Q${x} ${y - 12} ${x + 1} ${y}Z`} />
      <path d={blob([x + 2, y - 22], 9, 3, x + 4100, 0.4)} />
      <path d={blob([x - 4, y - 15], 7, 2.6, x + 4110, 0.4)} />
      <path d={blob([x + 7, y - 12], 6, 2.2, x + 4120, 0.4)} />
    </g>
  )
}

/** A torre de vigia: a escada de pernas abertas, o telhadinho e o sino de alarme, que toca enquanto há fogo. */
function Yagura({ ringing }: { ringing: boolean }) {
  const [x, y] = YAGURA
  return (
    <g>
      <g stroke="#1E1624" strokeWidth={1.2} fill="none">
        <path d={`M${x - 8} ${y}L${x - 4} ${y - 56}M${x + 8} ${y}L${x + 4} ${y - 56}`} />
        <path d={samples(7).slice(1).map((u) => `M${num(x - 8 + u * 4)} ${num(y - u * 56)}h${num(16 - u * 8)}`).join('')} strokeWidth={0.7} />
        <path d={`M${x - 8} ${y}L${x + 6} ${y - 28}M${x + 8} ${y}L${x - 6} ${y - 28}`} strokeWidth={0.5} />
        <path d={`M${x - 8} ${y - 56}h16l-8 -7Z`} fill="#1E1624" />
        <path d={`M${x - 6} ${y - 56}v-1h12v1`} strokeWidth={0.6} />
      </g>
      <g className={ringing ? 'ginza-bell' : undefined}>
        <path d={`M${x} ${y - 56}v2`} stroke="#1E1624" strokeWidth={0.5} />
        <path d={`M${x - 1.6} ${y - 50.6}q0 -3.4 1.6 -3.4t1.6 3.4Z`} fill="#8A7040" />
      </g>
      {ringing && <path className="ginza-flicker" d={`M${x - 5} ${y - 54}q-2 2 0 4M${x + 5} ${y - 54}q2 2 0 4`} fill="none" stroke="#E8C080" strokeWidth={0.5} />}
    </g>
  )
}

// --- A estação de Shinbashi ---

/** A estação de pedra de Izu: os cunhais nas quinas, as janelas de arco, o pórtico de três arcos e os telhados. */
function Station({ night }: { night: boolean }) {
  const wall = night ? '#3A3440' : '#8A7E78'
  const quoin = night ? '#4A4450' : '#A89A90'
  return (
    <g>
      {STATION.map(([x, w, h, r], k) => (
        <g key={k}>
          <path d={`M${x} ${STATION_BASE}V${STATION_BASE - h}h${w}V${STATION_BASE}Z`} fill={wall} stroke="#2A2228" strokeWidth={0.5} />
          <path d={`M${x - 3} ${STATION_BASE - h}L${x + w * 0.25} ${STATION_BASE - h - r}H${x + w * 0.75}L${x + w + 3} ${STATION_BASE - h}Z`} fill="#3A3238" />
          <path d={`M${x - 2} ${STATION_BASE - h}h${w + 4}v1.6h${-(w + 4)}Z`} fill={quoin} />
          {/* Cunhais: blocos alternados, longos e curtos, subindo pelas duas quinas. */}
          {Array.from({ length: Math.floor(h / 4) }, (_, j) => (
            <path key={j} d={`M${x} ${STATION_BASE - j * 4 - 3.4}h${j % 2 ? 3 : 5}v3h${j % 2 ? -3 : -5}ZM${x + w} ${STATION_BASE - j * 4 - 3.4}h${j % 2 ? -3 : -5}v3h${j % 2 ? 3 : 5}Z`} fill={quoin} />
          ))}
          {k === 0 && <path d={`M${x} ${STATION_BASE - h * 0.5}h${w}`} stroke={quoin} strokeWidth={1.2} />}
          {samples(Math.round(w / 10)).slice(1, -1).map((u, j) => [0.3, 0.7].filter((f) => f * h > 12 || k === 0).map((f) => (
            <path key={`${j}-${f}`} d={`M${num(x + u * w - 2)} ${num(STATION_BASE - h * f + 5)}v-6a2 2 0 0 1 4 0v6Z`} fill={(j + k) % 3 ? '#F0B060' : '#2A2228'} opacity={0.85} />
          )))}
        </g>
      ))}
      {/* O pórtico do bloco do meio: três arcos, a cornija e o frontão com o relógio da estação. */}
      <path d={`M412 ${STATION_BASE}V${STATION_BASE - 12}h30V${STATION_BASE}Z`} fill={quoin} />
      {[417, 427, 437].map((x) => <path key={x} d={`M${x - 3} ${STATION_BASE}v-6a3 3 0 0 1 6 0v6Z`} fill="#2A2228" />)}
      <path d={`M410 ${STATION_BASE - 12}h34v-1.4h-34Z`} fill={wall} stroke="#2A2228" strokeWidth={0.3} />
      <path d={`M418 ${STATION_BASE - 46}L427 ${STATION_BASE - 53}L436 ${STATION_BASE - 46}Z`} fill={quoin} stroke="#2A2228" strokeWidth={0.4} />
      <circle cx={427} cy={STATION_BASE - 48.6} r={2} fill={PAPER} stroke="#2A2228" strokeWidth={0.4} />
      <path d={`M427 ${STATION_BASE - 48.6}v-1.4M427 ${STATION_BASE - 48.6}l1 0.6`} stroke="#2A2228" strokeWidth={0.3} />
      <path d={`M340 ${STATION_BASE}H560v3H340Z`} fill="#2A2228" />
    </g>
  )
}

/** Locomotiva de tanque, de chaminé reta, domo de latão, cabine aberta e rodas grandes, soltando fumaça. */
function Loco({ dark }: { dark: boolean }) {
  const [x, y] = LOCO
  const ink = dark ? '#120E0E' : '#1E1816'
  return (
    <g>
      <path d={`M${x - 30} ${y - 2}h70`} stroke="#2A2220" strokeWidth={1} />
      <path d={`M${x - 26} ${y - 16}h42a5 5 0 0 1 0 10h-42Z`} fill={ink} />
      <path d={`M${x - 26} ${y - 12}h42`} stroke="#4A4038" strokeWidth={0.4} />
      <path d={`M${x + 16} ${y - 24}h20v20h-22Z`} fill={ink} />
      <path d={`M${x + 14} ${y - 26}h24v2h-24Z`} fill={ink} />
      <path d={`M${x + 18} ${y - 22}h6v6h-6Z`} fill="#F0B060" opacity={0.6} />
      <path d={`M${x + 27} ${y - 22}h6v6h-6Z`} fill="#F0B060" opacity={0.35} />
      <path d={`M${x - 20} ${y - 16}v-10h4v10Z`} fill={ink} />
      <path d={`M${x - 22} ${y - 26}h8v-2h-8Z`} fill={ink} />
      <path d={`M${x - 2} ${y - 16}a4 4 0 0 1 8 0Z`} fill="#8A6A30" />
      <path d={`M${x + 8} ${y - 16}v-3h2v3Z`} fill={ink} />
      <path d={`M${x - 26} ${y - 6}h4l-6 4h-2Z`} fill={ink} />
      <path d={`M${x - 29} ${y - 9}h3v-3h-3Z`} fill={ink} />
      <circle cx={x - 27} cy={y - 14} r={1.6} fill={GAS} opacity={dark ? 0.9 : 0.5} />
      {[-16, -2, 12, 26].map((dx, k) => <circle key={k} cx={x + dx} cy={y - 4} r={k === 1 || k === 2 ? 4.6 : 3} fill="none" stroke={ink} strokeWidth={1.4} />)}
      <path d={`M${x - 2} ${y - 4}h14`} stroke="#6A5E54" strokeWidth={0.8} />
      {PLUMES.slice(0, 4).map(([delay, r], k) => <circle key={k} className="ginza-puff" cx={x - 18} cy={y - 30} r={r * 0.7} fill="#C8BCB0" style={vars({ '--d': `${num(-delay)}s`, '--dx': '-26px', '--dy': '-18px' })} />)}
      <circle className="ginza-puff" cx={x + 9} cy={y - 20} r={2.4} fill="#F0ECE8" style={vars({ '--d': '-0.6s', '--dx': '-6px', '--dy': '-10px' })} />
    </g>
  )
}

/** Vagões britânicos de quatro rodas, de portas de compartimento, com o teto em arco e as luzes de dentro. */
function Coaches({ dark }: { dark: boolean }) {
  const ink = dark ? '#1A1418' : '#4A2A24'
  return (
    <g>
      {COACHES.map((x, k) => (
        <g key={x}>
          <path d={`M${x} ${STATION_BASE - 5}v-12h21v12Z`} fill={ink} stroke="#120E0E" strokeWidth={0.4} />
          <path d={`M${x - 0.6} ${STATION_BASE - 17}q11 -3 22.2 0Z`} fill="#2A2220" />
          {[0, 1, 2, 3].map((j) => <path key={j} d={`M${x + 2 + j * 5} ${STATION_BASE - 15}h3v4h-3Z`} fill={(j + k) % 4 ? '#F0B060' : '#2A2220'} opacity={0.8} />)}
          <path d={[5, 10, 15].map((dx) => `M${x + dx + 0.5} ${STATION_BASE - 16}v10`).join('')} stroke="#120E0E" strokeWidth={0.4} />
          <path d={`M${x + 1} ${STATION_BASE - 8}h19`} stroke={GOLD} strokeWidth={0.3} opacity={0.6} />
          <circle cx={x + 5} cy={STATION_BASE - 3} r={2.4} fill="none" stroke="#120E0E" strokeWidth={1} />
          <circle cx={x + 16} cy={STATION_BASE - 3} r={2.4} fill="none" stroke="#120E0E" strokeWidth={1} />
          <path d={`M${x - 3} ${STATION_BASE - 7}h3M${x + 21} ${STATION_BASE - 7}h3`} stroke="#120E0E" strokeWidth={0.8} />
        </g>
      ))}
    </g>
  )
}

/** A cobertura da plataforma: o telhado de ferro corrugado sobre as colunas finas, com a borda recortada. */
function Canopy({ night }: { night: boolean }) {
  const [a, b] = CANOPY
  const top = STATION_BASE - 24
  return (
    <g>
      <path d={samples(6).map((u) => `M${num(a + 4 + u * (b - a - 8))} ${STATION_BASE}V${top}`).join('')} stroke="#1E1820" strokeWidth={0.8} />
      <path d={`M${a} ${top}L${a + 6} ${top - 5}H${b - 6}L${b} ${top}Z`} fill={night ? '#22202A' : '#4A4048'} />
      <path d={samples(36).map((u) => `M${num(a + u * (b - a))} ${top}l1.2 1.6l1.2 -1.6`).join('')} fill="none" stroke={night ? '#22202A' : '#4A4048'} strokeWidth={0.6} />
      <path d={`M${a + 6} ${top - 3}H${b - 6}`} stroke="#8A7E78" strokeWidth={0.3} opacity={0.6} />
      <path d={`M${a} ${STATION_BASE - 1}H${b}v2H${a}Z`} fill="#5A5058" />
    </g>
  )
}

/** A caixa d'água das locomotivas: a cuba cintada sobre o cavalete e o braço de lona. */
function Tank() {
  const [x, y] = TANK
  return (
    <g stroke="#1E1820">
      <path d={`M${x - 7} ${y}L${x - 5} ${y - 20}M${x + 7} ${y}L${x + 5} ${y - 20}M${x - 7} ${y}L${x + 5} ${y - 20}M${x + 7} ${y}L${x - 5} ${y - 20}`} strokeWidth={0.8} />
      <path d={`M${x - 8} ${y - 20}V${y - 32}h16V${y - 20}Z`} fill="#3A3238" strokeWidth={0.4} />
      <path d={`M${x - 8} ${y - 24}h16M${x - 8} ${y - 28}h16`} strokeWidth={0.4} />
      <path d={`M${x + 8} ${y - 22}h7l1 4`} fill="none" strokeWidth={1} />
    </g>
  )
}

/** O semáforo de braço: inclinado, a via está livre; na luta, de braço reto e luz vermelha, ninguém passa. */
function Signal({ stop }: { stop: boolean }) {
  const [x, y] = SIGNAL
  return (
    <g>
      <path d={`M${x} ${y}V${y - 42}`} stroke="#1E1820" strokeWidth={1.2} />
      <path d={`M${x - 1.6} ${y - 42}h3.2l-1.6 -2Z`} fill="#1E1820" />
      <path d={`M${x - 3} ${y - 30}h6M${x - 2} ${y - 30}v6M${x + 2} ${y - 30}v6`} stroke="#1E1820" strokeWidth={0.5} />
      <g transform={`rotate(${stop ? 0 : 40} ${x} ${y - 38})`}>
        <path d={`M${x} ${y - 39}h12v2.4h-12Z`} fill="#B02A1E" stroke="#1E1820" strokeWidth={0.3} />
        <path d={`M${x + 8} ${y - 39}v2.4`} stroke={PAPER} strokeWidth={1} />
      </g>
      <circle className="ginza-flicker" cx={x - 2} cy={y - 34} r={3} fill={stop ? '#FF5A3A' : '#7AFFB0'} opacity={0.35} />
      <circle cx={x - 2} cy={y - 34} r={0.9} fill={stop ? '#FF8A6A' : '#B0FFD0'} />
    </g>
  )
}

/** Postes de telégrafo ao longo da via, com os isoladores nas travessas e os fios caídos entre eles. */
function Telegraph() {
  return (
    <g>
      {POLES.map((x) => (
        <g key={x}>
          <path d={`M${x} ${STATION_BASE + 2}V${STATION_BASE - 50}M${x - 6} ${STATION_BASE - 46}h12M${x - 5} ${STATION_BASE - 40}h10`} stroke="#1E1820" strokeWidth={1} />
          <path d={[-5, -2, 2, 5].map((dx) => `M${x + dx} ${STATION_BASE - 46}v-1.2`).join('') + [-4, 4].map((dx) => `M${x + dx} ${STATION_BASE - 40}v-1.2`).join('')} stroke="#C8C0B8" strokeWidth={0.9} />
        </g>
      ))}
      <path d={POLES.slice(1).map((x, k) => [-46, -40].map((dy) => `M${POLES[k]} ${STATION_BASE + dy}Q${(POLES[k] + x) / 2} ${STATION_BASE + dy + 6} ${x} ${STATION_BASE + dy}`).join('')).join('') + `M${POLES[3]} ${STATION_BASE - 46}Q${(POLES[3] + W + POLES[0]) / 2} ${STATION_BASE - 40} ${W + POLES[0]} ${STATION_BASE - 46}`} fill="none" stroke="#1E1820" strokeWidth={0.4} />
    </g>
  )
}

// --- A oficina de Tanaka ---

/** Dentro do portão: o eixo de transmissão girando as polias, as correias até o torno e o vazamento do cadinho. */
function Foundry({ calm }: { calm: boolean }) {
  const mid = SHED_MID
  const shaft = SHED_EAVE + 30
  return (
    <g>
      {/* O eixo no teto, preso por mancais, e as polias que giram com ele. */}
      <path d={`M${mid - 26} ${shaft}h52`} stroke="#120A08" strokeWidth={1.2} />
      <path d={`M${mid - 22} ${shaft}v-6M${mid + 18} ${shaft}v-6`} stroke="#120A08" strokeWidth={0.8} />
      {PULLEYS.map(([dx, r]) => <Wheel key={dx} x={mid + dx} y={shaft} r={r} n={6} t={calm ? 1.4 : 0.8} color="#120A08" />)}
      {/* As correias descendo até o torno e a furadeira. */}
      <path d={`M${mid - 22} ${shaft}L${mid - 22} ${WALK - 16}M${mid - 14} ${shaft}L${mid - 17} ${WALK - 16}M${mid - 6.6} ${shaft}L${mid - 6} ${WALK - 20}M${mid - 1.4} ${shaft}L${mid - 2} ${WALK - 20}`} stroke="#2A1A10" strokeWidth={0.7} />
      {/* O torno: a bancada, o cabeçote com a polia, a peça e o cabeçote móvel. */}
      <path d={`M${mid - 26} ${WALK - 10}h16v-2h-16Z`} fill="#120A08" />
      <path d={`M${mid - 25} ${WALK}v-10M${mid - 11} ${WALK}v-10`} stroke="#120A08" strokeWidth={1} />
      <path d={`M${mid - 25} ${WALK - 12}v-5h5v5Z`} fill="#120A08" />
      <path d={`M${mid - 20} ${WALK - 14.4}h7`} stroke="#8A7060" strokeWidth={1.4} />
      <path d={`M${mid - 13} ${WALK - 12}v-4h3v4Z`} fill="#120A08" />
      <path d={`M${mid - 6} ${WALK}v-20h-2v20Z`} fill="#120A08" />
      <Figure x={mid - 16} y={WALK} k={0.6} garb="hanten" hat="mage" tone="#120A08" trim="#2A1A10">
        <path d="M2 -21L6 -16L9 -17" {...limb} />
      </Figure>
      {/* O cubilô aceso à direita e o cadinho pendurado nas tenazes, vazando o ferro no molde. */}
      <path d={`M${mid + 10} ${WALK}v-30q0 -4 7 -4t7 4v30Z`} fill="#2A1A14" />
      <path d={`M${mid + 10} ${WALK - 24}h14M${mid + 10} ${WALK - 14}h14`} stroke="#120A08" strokeWidth={0.8} />
      <path className="ginza-forge" d={`M${mid + 14} ${WALK - 8}h6v-4h-6Z`} fill="#FFB050" />
      <g className="ginza-pour">
        <path d={`M${mid + 6} ${WALK - 20}L${mid - 2} ${WALK - 13}`} stroke="#120A08" strokeWidth={1} />
        <path d={`M${mid - 6} ${WALK - 16}l6 0l-1 5h-4Z`} fill="#3A2A20" />
        <path d={`M${mid - 6} ${WALK - 16}h6`} stroke="#FFD070" strokeWidth={0.8} />
      </g>
      <path className="ginza-flicker" d={`M${mid - 5.6} ${WALK - 15}q-1 4 -0.4 10`} stroke="#FFE080" strokeWidth={1.2} fill="none" />
      <path d={`M${mid - 10} ${WALK}v-4h10v4Z`} fill="#1A100C" />
      <path className="ginza-forge" d={`M${mid - 9} ${WALK - 4}h8`} stroke="#FF8A2A" strokeWidth={0.8} />
      {SPARKS.map(([dx, dy, delay], k) => (
        <circle key={k} className="ginza-ember" cx={mid - 6} cy={WALK - 5} r={0.6} fill="#FFE8A0" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--t': '0.9s', '--d': `${num(-delay)}s` })} />
      ))}
      <Figure x={mid + 6} y={WALK} k={0.62} garb="hanten" hat="zukin" tone="#120A08" trim="#2A1A10" flip>
        <path d="M2 -20L7 -17L11 -19" {...limb} />
      </Figure>
    </g>
  )
}

/** A oficina de Tanaka: o galpão de tijolo com o portão aberto para a fornalha, a chaminé, o pátio e as placas. */
function Workshop({ s, calm }: { s: number; calm: boolean }) {
  const def = useDef()
  const [a, b] = SHED
  const mid = SHED_MID
  return (
    <g>
      {/* Chaminé: alta, afinando, com o capitel de tijolo e os aros de ferro, e a fumaça que engrossa com a luta. */}
      <path d={`M${CHIMNEY[0] - 11} ${CHIMNEY[1]}L${CHIMNEY[0] - 7} ${CHIMNEY_TOP}h14L${CHIMNEY[0] + 11} ${CHIMNEY[1]}Z`} fill={def.url('ginza-brick')} stroke={BRICK_DARK} strokeWidth={0.6} />
      <path d={`M${CHIMNEY[0] - 9} ${CHIMNEY_TOP}h18v-6h-18Z`} fill={BRICK} stroke={BRICK_DARK} strokeWidth={0.6} />
      <path d={`M${CHIMNEY[0] - 10} ${CHIMNEY_TOP - 6}h20v-2h-20Z`} fill={BRICK_DARK} />
      <path d={samples(8).slice(1, -1).map((u) => `M${num(CHIMNEY[0] - 7 - u * 4)} ${num(CHIMNEY_TOP + u * (CHIMNEY[1] - CHIMNEY_TOP))}h${num(14 + u * 8)}`).join('')} stroke={IRON} strokeWidth={1} opacity={0.7} />
      <path d={`M${CHIMNEY[0] + 5} ${CHIMNEY_TOP + 2}L${CHIMNEY[0] + 9} ${CHIMNEY[1]}`} stroke="#F0A870" strokeWidth={1.2} opacity={0.35} />
      <path d={`M${CHIMNEY[0] + 7} ${CHIMNEY_TOP - 8}V${CHIMNEY_TOP - 20}`} stroke={IRON} strokeWidth={0.6} />
      {PLUMES.map(([delay, r], k) => (
        <circle key={k} className="ginza-puff" cx={CHIMNEY[0]} cy={CHIMNEY_TOP - 8} r={r * (calm ? 1 : 1 + s * 0.25)} fill={calm || s === 4 ? '#8A8078' : '#3A3230'}
          style={vars({ '--d': `${num(-delay)}s`, '--dx': '-60px', '--dy': '-56px' })} />
      ))}
      {/* Galpão de duas águas, com o lanternim de ventilação na cumeeira, as âncoras de ferro e a calha. */}
      <path d={`M${a} ${WALK}V${SHED_EAVE}L${mid} ${SHED_RIDGE}L${b} ${SHED_EAVE}V${WALK}Z`} fill={def.url('ginza-brick')} stroke={BRICK_DARK} strokeWidth={0.6} />
      <path d={`M${a - 6} ${SHED_EAVE + 2}L${mid} ${SHED_RIDGE - 4}L${b + 6} ${SHED_EAVE + 2}`} fill="none" stroke="#2A2422" strokeWidth={4} strokeLinejoin="round" />
      <path d={`M${a - 6} ${SHED_EAVE + 0.4}L${mid} ${SHED_RIDGE - 5.6}L${b + 6} ${SHED_EAVE + 0.4}`} fill="none" stroke="#6A5E58" strokeWidth={0.5} opacity={0.6} />
      <path d={`M${mid - 24} ${SHED_RIDGE + 1}v-8h48v8`} fill="#2A2422" />
      <path d={`M${mid - 27} ${SHED_RIDGE - 7}h54l-4 -4h-46Z`} fill="#2A2422" />
      <path d={`M${mid - 22} ${SHED_RIDGE - 2}h44`} stroke={GAS} strokeWidth={2} opacity={calm ? 0.35 : 0.6} strokeDasharray="3 2" />
      {[0, 1].map((k) => <circle key={k} className="ginza-puff" cx={mid - 10 + k * 20} cy={SHED_RIDGE - 12} r={3} fill="#E8E0D8" style={vars({ '--d': `${-k * 2.4}s`, '--dx': '-20px', '--dy': '-24px' })} />)}
      <path d={[a + 10, a + 50, b - 50, b - 10].map((x) => `M${x} ${SHED_EAVE + 15}m-2 -2l4 4m0 -4l-4 4`).join('')} stroke={IRON} strokeWidth={0.8} />
      <path d={`M${a + 4} ${SHED_EAVE + 3}V${WALK}M${b - 4} ${SHED_EAVE + 3}V${WALK}`} stroke="#3A3230" strokeWidth={1.4} />
      <path d={`M${a + 2} ${WALK - 1}h5M${b - 6} ${WALK - 1}h5`} stroke="#3A3230" strokeWidth={1.4} />
      {/* Portão aberto: as folhas de madeira escancaradas e, no fundo, a fornalha acesa com a oficina. */}
      <path d={`M${mid - 30} ${WALK}V${SHED_EAVE + 22}a30 18 0 0 1 60 0V${WALK}Z`} fill="#140C0A" />
      <path className="ginza-forge" d={`M${mid - 26} ${WALK}V${SHED_EAVE + 26}a26 15 0 0 1 52 0V${WALK}Z`} fill={def.url('ginza-forge')} />
      <Foundry calm={calm} />
      <path d={`M${mid - 30} ${WALK}V${SHED_EAVE + 22}a30 18 0 0 1 60 0V${WALK}`} fill="none" stroke={BRICK_DARK} strokeWidth={2.4} />
      <path d={`M${mid - 3} ${SHED_EAVE + 5}h6v3h-6Z`} fill={STUCCO} stroke={BRICK_DARK} strokeWidth={0.4} />
      <path d={`M${mid - 30} ${WALK}V${SHED_EAVE + 26}l-9 3V${WALK + 1}Z`} fill="#3A2A1C" stroke={WOOD} strokeWidth={0.5} />
      <path d={`M${mid + 30} ${WALK}V${SHED_EAVE + 26}l9 3V${WALK + 1}Z`} fill="#3A2A1C" stroke={WOOD} strokeWidth={0.5} />
      <path d={`M${mid - 33} ${SHED_EAVE + 28}V${WALK}M${mid - 36} ${SHED_EAVE + 29}V${WALK}M${mid + 33} ${SHED_EAVE + 28}V${WALK}M${mid + 36} ${SHED_EAVE + 29}V${WALK}M${mid - 39} ${WALK - 22}l9 -4M${mid + 39} ${WALK - 22}l-9 -4`} stroke={WOOD} strokeWidth={0.5} />
      <ellipse cx={mid} cy={WALK} rx={46} ry={5} fill={def.url('ginza-glow')} opacity={0.6} />
      {/* Janelas altas de arco, de vidros miúdos, com o brilho da fornalha. */}
      {[a + 26, a + 62, b - 62, b - 26].map((x, k) => (
        <g key={k}>
          <path d={`M${x - 9} ${WALK - 14}V${SHED_EAVE + 18}a9 9 0 0 1 18 0V${WALK - 14}Z`} fill={calm && k % 2 ? '#3A2A20' : '#E8A050'} opacity={0.85} stroke={BRICK_DARK} strokeWidth={1.2} />
          <path d={`M${x} ${WALK - 14}V${SHED_EAVE + 9}M${x - 9} ${SHED_EAVE + 32}h18M${x - 9} ${SHED_EAVE + 46}h18`} stroke={BRICK_DARK} strokeWidth={0.8} />
          <path d={`M${x - 10} ${WALK - 14}h20v2h-20Z`} fill={STUCCO} opacity={0.8} />
          <path d={`M${x - 9.6} ${SHED_EAVE + 18}a9.6 9.6 0 0 1 19.2 0`} fill="none" stroke={STUCCO} strokeWidth={1} opacity={0.7} />
        </g>
      ))}
      {/* Placa do nome no frontão e, ao lado do portão, a placa vertical: aceitam-se encomendas de toda máquina. */}
      <path d={`M${mid - 26} ${SHED_EAVE + 2}h52v11h-52Z`} fill="#2A1E14" stroke={GOLD} strokeWidth={0.6} />
      <text x={mid} y={SHED_EAVE + 10.6} textAnchor="middle" fontSize={8} fill="#E8D090" fontFamily="serif">田中製造所</text>
      <path d={`M${a + 92} ${SHED_EAVE + 14}h11v66h-11Z`} fill={PAPER} stroke="#3A2A1A" strokeWidth={0.8} />
      <path d={`M${a + 91} ${SHED_EAVE + 13}h13v2h-13Z`} fill={WOOD} />
      <text x={a + 97.5} y={SHED_EAVE + 21} fontSize={5.6} fill="#1A1410" fontFamily="serif" style={{ writingMode: 'vertical-rl' }}>万般の機械考案の依頼に応ず</text>
      <Yard calm={calm} />
    </g>
  )
}

/** O pátio da oficina: o monte de carvão com a pá, os caixotes marcados, os barris, as engrenagens e a caldeira. */
function Yard({ calm }: { calm: boolean }) {
  const [a, b] = SHED
  return (
    <g>
      {/* Carvão para a fornalha, com o brilho dos pedaços e a pá fincada. */}
      <path d={blob([a + 30, WALK], 24, 9, 4200, 0.35)} fill="#141012" />
      <path d={samples(10).map((u, k) => `M${num(a + 10 + u * 40)} ${num(WALK - 2 - noise(k + 4210) * 6)}l1 -0.8`).join('')} stroke="#6A6470" strokeWidth={0.6} />
      <path d={`M${a + 40} ${WALK - 4}L${a + 48} ${WALK - 22}`} stroke={WOOD} strokeWidth={1} />
      <path d={`M${a + 37} ${WALK - 2}l2 -5l4 1.6l-2 5Z`} fill="#3A3436" />
      <path d={`M${a + 47} ${WALK - 22}h3`} stroke={WOOD} strokeWidth={1.2} />
      {/* Caixotes empilhados com a marca da casa, e os barris de óleo. */}
      <path d={`M${b - 92} ${WALK}v-12h16v12Z`} fill="#6A4A2A" stroke={WOOD} strokeWidth={0.6} />
      <path d={`M${b - 90} ${WALK - 12}v-10h13v10Z`} fill="#7A5A34" stroke={WOOD} strokeWidth={0.6} />
      <path d={`M${b - 92} ${WALK}l16 -12M${b - 90} ${WALK - 12}l13 -10`} stroke={WOOD} strokeWidth={0.5} opacity={0.7} />
      <text x={b - 84} y={WALK - 3} textAnchor="middle" fontSize={4} fill="#1A1008" fontFamily="serif">田中</text>
      {[b - 66, b - 58].map((x) => (
        <g key={x}>
          <path d={`M${x - 3.6} ${WALK}q-0.8 -5 0 -10h7.2q0.8 5 0 10Z`} fill="#3A2A1C" stroke={WOOD} strokeWidth={0.4} />
          <path d={`M${x - 3.8} ${WALK - 2.4}h7.6M${x - 3.8} ${WALK - 7.6}h7.6`} stroke={IRON} strokeWidth={0.6} />
        </g>
      ))}
      {/* Caldeira nova à espera no pátio, rebitada, com o apito soltando vapor. */}
      <ellipse cx={b - 32} cy={WALK - 4} rx={14} ry={8} fill="#3A3230" stroke="#120E0C" strokeWidth={0.6} />
      <path d={`M${b - 46} ${WALK - 4}h28`} stroke="#6A5E54" strokeWidth={0.8} />
      <path d={samples(8).map((u) => `M${num(b - 44 + u * 24)} ${WALK - 9}v0.1`).join('')} stroke="#8A7E70" strokeWidth={0.9} strokeLinecap="round" />
      <path d={`M${b - 30} ${WALK - 11}v-5h2v5Z`} fill="#8A6A30" />
      <circle className="ginza-puff" cx={b - 29} cy={WALK - 18} r={2} fill="#F0ECE8" style={vars({ '--d': '-1.3s', '--dx': '-8px', '--dy': '-14px' })} />
      {/* Rodas dentadas encostadas na parede. */}
      {[[a + 120, 12], [a + 140, 8]].map(([x, r], k) => (
        <g key={k}>
          <circle cx={x} cy={WALK - r} r={r} fill="none" stroke="#4A3E30" strokeWidth={3} strokeDasharray="2.4 2" />
          <circle cx={x} cy={WALK - r} r={r * 0.6} fill="none" stroke="#4A3E30" strokeWidth={1.4} />
          <path d={spokes(r * 0.6, 4)} transform={`translate(${x} ${WALK - r})`} stroke="#4A3E30" strokeWidth={1} />
        </g>
      ))}
      {calm && (
        <Figure x={a + 160} y={WALK} k={0.7} garb="hanten" hat="mage" tone="#1A1210" trim="#4A3A30">
          <path d="M-2 -21L-6 -16M2 -21L6 -16" {...limb} />
          <path d="M-7 -16h13v-4h-13Z" fill="#6A4A2A" />
        </Figure>
      )}
    </g>
  )
}

/** Guindaste de pórtico de madeira: a lança, as escoras, o sarilho e a caldeira pendurada no gancho. */
function Crane({ calm }: { calm: boolean }) {
  const [x, y] = CRANE
  const tip: Pt = [x - 66, y - 92]
  return (
    <g>
      <g stroke={WOOD} strokeLinecap="round">
        <path d={`M${x - 16} ${y}L${x} ${y - 112}L${x + 16} ${y}M${x - 10} ${y - 40}h20M${x - 6} ${y - 76}h12M${x - 14} ${y - 8}L${x + 6} ${y - 76}`} strokeWidth={3} fill="none" />
        <path d={`M${x} ${y - 112}L${tip[0]} ${tip[1]}`} strokeWidth={2.6} />
        <path d={`M${tip[0]} ${tip[1]}L${x} ${y - 60}`} strokeWidth={1} opacity={0.8} />
        <path d={`M${x} ${y - 112}L${x + 30} ${y}`} strokeWidth={0.6} opacity={0.7} />
        <circle cx={x + 2} cy={y - 30} r={5} fill="#3A2A1C" strokeWidth={1} />
        <path d={`M${x + 2} ${y - 30}l6 4`} strokeWidth={1.2} />
      </g>
      <path d={`M${x + 4} ${y}h10l-2 -6h-7Z`} fill="#4A4448" />
      {calm && (
        <Figure x={x + 14} y={y} k={0.72} garb="hanten" hat="mage" tone="#1A1210" trim="#4A3A30" flip>
          <path d="M1 -20L6 -22" {...limb} />
        </Figure>
      )}
      {/* A caldeira na corrente: balança mais quando a rua treme. */}
      <g className="ginza-swing" style={vars({ '--a': calm ? '2deg' : '6deg' })}>
        <path d={`M${tip[0] + 2} ${tip[1]}V${tip[1] + 44}`} stroke="#120E0C" strokeWidth={0.8} strokeDasharray="1.4 0.8" />
        <path d={`M${tip[0] + 2} ${tip[1] + 44}q-4 4 0 7q3 -1 2 -3`} fill="none" stroke="#120E0C" strokeWidth={1.4} />
        <path d={`M${tip[0] + 2} ${tip[1] + 50}L${tip[0] - 10} ${tip[1] + 58}M${tip[0] + 2} ${tip[1] + 50}L${tip[0] + 14} ${tip[1] + 58}`} stroke="#120E0C" strokeWidth={0.6} />
        <path d={`M${tip[0] - 12} ${tip[1] + 58}h28a4 6 0 0 1 0 12h-28a4 6 0 0 1 0 -12Z`} fill="#4A3E38" stroke="#120E0C" strokeWidth={0.6} />
        <ellipse cx={tip[0] - 12} cy={tip[1] + 64} rx={4} ry={6} fill="#5A4E46" stroke="#120E0C" strokeWidth={0.5} />
        <path d={samples(6).map((u) => `M${num(tip[0] - 8 + u * 22)} ${tip[1] + 59.6}v0.1M${num(tip[0] - 8 + u * 22)} ${tip[1] + 68.4}v0.1`).join('')} stroke="#9A8A78" strokeWidth={0.9} strokeLinecap="round" />
        <circle cx={tip[0] - 12} cy={tip[1] + 64} r={1.6} fill="none" stroke="#120E0C" strokeWidth={0.5} />
      </g>
    </g>
  )
}

// --- O quarteirão de tijolos ---

/** O que se vê dentro de cada loja, desenhado a partir do canto de baixo à esquerda da vitrine (largura w). */
function Wares({ kind, w }: { kind: Goods; w: number }) {
  switch (kind) {
    case 'cloth':
      return (
        <g>
          <path d={`M0 -10h${w}M0 -18h${w}M0 -26h${w}`} stroke={WOOD} strokeWidth={0.8} />
          {[0, 1, 2].map((row) => [0, 1, 2, 3, 4].map((col) => (
            <rect key={`${row}-${col}`} x={2 + col * 5.4} y={-16.4 - row * 8} width={4.4} height={6} fill={['#2A3A6A', '#8A2A2A', '#3A6A4A', '#C8A050', '#6A3A6A'][(row + col * 2) % 5]} />
          )))}
          <path d={`M0 -4h${w}v4h${-w}Z`} fill="#8A6A40" />
          <path d={`M${w - 10} -6h6v2h-6Z`} fill={WOOD} />
          <path d={`M${w - 9.4} -5h5`} stroke={PAPER} strokeWidth={0.6} strokeDasharray="0.6 0.6" />
        </g>
      )
    case 'clock':
      return (
        <g>
          <path d="M2 0V-24h5V0Z" fill="#4A2A18" stroke={WOOD} strokeWidth={0.4} />
          <circle cx={4.5} cy={-20} r={2} fill={PAPER} />
          <path d="M4.5 -12v6" stroke={GOLD} strokeWidth={0.6} />
          <circle className="ginza-flicker" cx={4.5} cy={-6} r={0.9} fill={GOLD} />
          {[[13, -22, 3], [21, -18, 2.6], [27, -24, 2.2], [17, -10, 2]].map(([x, y, r]) => (
            <g key={x}>
              <circle cx={x} cy={y} r={r} fill={PAPER} stroke={WOOD} strokeWidth={0.6} />
              <path d={`M${x} ${y}v${-r * 0.7}M${x} ${y}l${r * 0.5} ${r * 0.2}`} stroke={INK} strokeWidth={0.4} />
            </g>
          ))}
          <path d={`M0 -4h${w}v4h${-w}Z`} fill="#6A4A2A" />
        </g>
      )
    case 'tea':
      return (
        <g>
          <path d={`M0 -13h${w}M0 -24h${w}`} stroke={WOOD} strokeWidth={0.8} />
          {[0, 1].map((row) => [0, 1, 2, 3].map((col) => {
            const x = 4 + col * 7
            const y = -13.6 - row * 11
            return <path key={`${row}-${col}`} d={`M${x} ${y}q-3 -2 -2.4 -5.4q0.6 -1.6 2.4 -1.6t2.4 1.6q0.6 3.4 -2.4 5.4Z`} fill={(row + col) % 2 ? '#5A4A30' : '#3A4A3A'} />
          }))}
          {[0, 1, 2, 3].map((col) => <path key={col} d={`M${3 + col * 7} -19h2v3h-2Z`} fill={PAPER} opacity={0.8} />)}
          <path d={`M0 -4h${w}v4h${-w}Z`} fill="#8A6A40" />
          <path d={`M${w - 9} -4v-4M${w - 13} -8h8M${w - 13} -8l-1 2h2ZM${w - 5} -8l-1 2h2Z`} stroke={IRON} strokeWidth={0.5} fill={IRON} />
        </g>
      )
    case 'camera':
      return (
        <g>
          <path d="M8 0L11 -14L14 0M11 -14V0" fill="none" stroke={WOOD} strokeWidth={0.7} />
          <path d="M7 -14h8v-6h-8Z" fill="#3A2A1C" />
          <path d="M15 -18h3v-2h-3Z" fill="#8A6A30" />
          <circle cx={18.4} cy={-17} r={1.2} fill="#8ABADA" />
          <path d="M7 -20q-3 3 -2 10l2 0Z" fill={INK} />
          {[[19, -27], [24, -27], [21.6, -21.6]].map(([x, y]) => (
            <g key={`${x}${y}`}>
              <path d={`M${x} ${y}h4v5h-4Z`} fill="#3A2A1C" />
              <path d={`M${x + 0.8} ${y + 0.8}h2.4v3.4h-2.4Z`} fill="#C8A878" />
              <circle cx={x + 2} cy={y + 2.2} r={0.7} fill="#6A4A30" />
            </g>
          ))}
        </g>
      )
    case 'lamp':
      return (
        <g>
          {[5, 13, 21].map((x, k) => (
            <g key={x}>
              <path d={`M${x} -30v${4 + k * 2}`} stroke={IRON} strokeWidth={0.4} />
              <path d={`M${x - 2} ${-26 + k * 2}h4l-1 3h-2Z`} fill="#8A6A30" />
              <path d={`M${x - 1} ${-23 + k * 2}v-5h2v5`} fill="none" stroke="#E8F0F0" strokeWidth={0.4} opacity={0.8} />
              <circle className="ginza-flicker" cx={x} cy={-24 + k * 2} r={2.6} fill={GAS} opacity={0.5} />
            </g>
          ))}
          <path d={`M0 -4h${w}v4h${-w}Z`} fill="#6A4A2A" />
          <path d={`M${w - 8} -4l1 -4h3l1 4Z`} fill="#8A6A30" />
          <path d={`M${w - 6.4} -8v-4h1.6v4`} fill="none" stroke="#E8F0F0" strokeWidth={0.4} />
        </g>
      )
    case 'pot':
      return (
        <g>
          {[7, 21].map((x, k) => (
            <g key={x}>
              <path d={`M${x - 7} -6h14v2h-14ZM${x - 6} -4v4M${x + 6} -4v4`} fill={WOOD} stroke={WOOD} strokeWidth={0.8} />
              <path d={`M${x - 4} -6q4 3 8 0Z`} fill={IRON} />
              <circle className="ginza-forge" cx={x} cy={-4} r={1} fill="#FF8A2A" />
              <circle className="ginza-puff" cx={x} cy={-9} r={1.8} fill="#F0E8E0" style={vars({ '--d': `${-k * 1.6}s`, '--dx': '2px', '--dy': '-14px' })} />
              <circle cx={x - 7} cy={-12} r={2} fill={INK} />
              <path d={`M${x - 10} -6v-4q3 -2 6 0v4Z`} fill={INK} />
            </g>
          ))}
          <path d={`M0 -27h${w}`} stroke={WOOD} strokeWidth={0.8} />
          <text x={w / 2} y={-22} textAnchor="middle" fontSize={4} fill={WOOD} fontFamily="serif">御一人前</text>
        </g>
      )
    case 'hat':
      return (
        <g>
          <path d={`M0 -20h${w}`} stroke={WOOD} strokeWidth={0.6} />
          {[4, 11, 18, 25].map((x) => <path key={x} d={`M${x - 3} -20.4h6M${x - 2} -20.4q0 -3 2 -3t2 3`} fill={INK} stroke={INK} strokeWidth={0.6} />)}
          {[6, 10, 14].map((x) => <path key={x} d={`M${x} -4V-14q1 -1 1.4 0l1.4 10Z`} fill={INK} />)}
          <path d="M20 0v-5h4l2 3v2Z" fill="#3A2A1C" />
          <path d={`M0 -2h${w}`} stroke={WOOD} strokeWidth={0.6} />
        </g>
      )
    case 'paper':
      return (
        <g>
          {[3, 11, 19].map((x, k) => (
            <g key={x}>
              <path d={`M${x} 0v${-6 - k * 2}h7v${6 + k * 2}Z`} fill="#D8CCB0" stroke="#8A7E6A" strokeWidth={0.3} />
              <path d={samples(3).map((u) => `M${x} ${num(-u * (6 + k * 2))}h7`).join('')} stroke="#8A7E6A" strokeWidth={0.3} />
            </g>
          ))}
          <path d={`M1 -28h${w - 2}`} stroke={IRON} strokeWidth={0.4} />
          {[4, 14, 24].map((x) => (
            <g key={x}>
              <path d={`M${x - 3} -28h6v9h-6Z`} fill={PAPER} />
              <path d={`M${x - 2} -26h4M${x - 2} -24.6h4M${x - 2} -23.2h4M${x - 2} -21.8h2.4`} stroke={INK} strokeWidth={0.3} />
            </g>
          ))}
        </g>
      )
  }
}

/** Brasão (mon) no noren: um anel, um losango ou três pontos, conforme a loja. */
function Mon({ x, y, k, color }: { x: number; y: number; k: number; color: string }) {
  if (k % 3 === 0) {
    return <circle cx={x} cy={y} r={2.4} fill="none" stroke={color} strokeWidth={0.8} />
  }
  if (k % 3 === 1) {
    return <path d={`M${x} ${y - 2.8}l2.8 2.8l-2.8 2.8l-2.8 -2.8Z`} fill="none" stroke={color} strokeWidth={0.8} />
  }
  return <path d={`M${x} ${y - 1.8}a0.9 0.9 0 1 0 0.1 0ZM${x - 1.8} ${y + 1.2}a0.9 0.9 0 1 0 0.1 0ZM${x + 1.8} ${y + 1.2}a0.9 0.9 0 1 0 0.1 0Z`} fill={color} />
}

/** O relógio de consola da relojoaria, preso na coluna: o mostrador de algarismos e o ponteiro dos minutos andando. */
function BracketClock({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y - 8}l-6 0l0 2l6 2`} fill="none" stroke={IRON} strokeWidth={0.8} />
      <circle cx={x - 7} cy={y} r={7.4} fill={IRON} />
      <circle cx={x - 7} cy={y} r={6.2} fill={PAPER} />
      <path d={samples(12).slice(0, -1).map((u) => { const [dx, dy] = polar(5.4, u * 360); return `M${num(x - 7 + dx)} ${num(y + dy)}l${num(dx * 0.12)} ${num(dy * 0.12)}` }).join('')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${x - 7} ${y}l2 -2.4`} stroke={INK} strokeWidth={0.8} strokeLinecap="round" />
      <g transform={`translate(${num(x - 7)} ${y})`}>
        <g className="ginza-spin" style={vars({ '--t': '60s' })}>
          <circle r={5} fill="none" />
          <path d="M0 0.8V-4.6" stroke={INK} strokeWidth={0.5} strokeLinecap="round" />
        </g>
      </g>
      <circle cx={x - 7} cy={y} r={0.6} fill={GOLD} />
      <path d={`M${x - 7} ${y - 7.4}v-2`} stroke={GOLD} strokeWidth={0.8} />
    </g>
  )
}

/** Par de chōchin vermelhos do restaurante de gyūnabe, pendurados na colunata. */
function Chochin({ x, y }: { x: number; y: number }) {
  const def = useDef()
  return (
    <g>
      <path d={`M${x} ${y - 6}v2`} stroke={IRON} strokeWidth={0.4} />
      <circle className="ginza-flicker" cx={x} cy={y + 2} r={8} fill={def.url('ginza-glow')} opacity={0.7} />
      <path d={`M${x - 2.4} ${y - 4}h4.8l1.2 2v8l-1.2 2h-4.8l-1.2 -2v-8Z`} fill="#C8301E" />
      <path d={`M${x - 3.6} ${y}h7.2M${x - 3.6} ${y + 2}h7.2M${x - 3.6} ${y + 4}h7.2`} stroke="#7A1A10" strokeWidth={0.3} />
      <path d={`M${x - 2.6} ${y - 4.6}h5.2v1h-5.2ZM${x - 2.6} ${y + 8}h5.2v1h-5.2Z`} fill={IRON} />
    </g>
  )
}

/** O quarteirão de tijolos: dois andares, a varanda de ferro sobre a colunata branca e as lojas por baixo. */
function Block({ calm, s }: { calm: boolean; s: number }) {
  const def = useDef()
  const [a, b] = BLOCK
  const bays = samples(8).slice(0, -1).map((u) => a + u * (b - a))
  const shattered = (k: number) => !calm && s >= 2 && BROKEN.includes(k)
  return (
    <g>
      {/* As chaminés do telhado e o mastro com a bandeira. */}
      {CHIMNEYS.map((k) => (
        <g key={k}>
          <path d={`M${bays[k] + 8} ${ROOFLINE - 6}v-12h7v12Z`} fill={def.url('ginza-brick')} stroke={BRICK_DARK} strokeWidth={0.5} />
          <path d={`M${bays[k] + 7} ${ROOFLINE - 18}h9v-2h-9Z`} fill={BRICK_DARK} />
          <path d={`M${bays[k] + 9.6} ${ROOFLINE - 20}v-2h1.6v2M${bays[k] + 12.4} ${ROOFLINE - 20}v-2h1.6v2`} fill="#6A4A3A" />
          {calm && <circle className="ginza-puff" cx={bays[k] + 11} cy={ROOFLINE - 24} r={2} fill="#B8ACA0" style={vars({ '--d': `${-k}s`, '--dx': '-14px', '--dy': '-18px' })} />}
        </g>
      ))}
      <path d={`M10 ${ROOFLINE - 6}V${ROOFLINE - 36}`} stroke={IRON} strokeWidth={0.8} />
      <circle cx={10} cy={ROOFLINE - 37} r={0.9} fill={GOLD} />
      <g className="ginza-flag">
        <path d={`M10.4 ${ROOFLINE - 35}h14v9h-14Z`} fill="#F0ECE0" />
        <circle cx={17.4} cy={ROOFLINE - 30.5} r={2.6} fill="#C8301E" />
      </g>
      {/* A fachada, a cornija com os dentículos e a platibanda. */}
      <path d={`M${a} ${WALK}V${ROOFLINE}H${b}V${WALK}Z`} fill={def.url('ginza-brick')} />
      <path d={`M${a} ${ROOFLINE}h${b - a}v-6h${-(b - a)}Z`} fill={STUCCO} stroke={STUCCO_DARK} strokeWidth={0.5} />
      <path d={`M${a} ${ROOFLINE + 1.5}h${b - a}`} stroke="#8A7E6A" strokeWidth={0.6} />
      <path d={samples(80).map((u) => `M${num(a + u * (b - a))} ${ROOFLINE}v2`).join('')} stroke={STUCCO} strokeWidth={1.2} />
      <path d={`M${a} ${ROOFLINE - 6}h${b - a}v-1.6h${-(b - a)}Z`} fill={STUCCO_DARK} />
      <path d={`M${b - 3} ${WALK}V${ROOFLINE}h3V${WALK}Z`} fill={STUCCO} opacity={0.7} />
      {bays.map((x, k) => (
        <g key={k}>
          {/* Janela de cima, de verga em arco, com as venezianas verdes abertas e a cortina (ou o vidro partido). */}
          <path d={`M${x + BAY / 2 - 6} ${BALCONY - 8}V${ROOFLINE + 18}a6 6 0 0 1 12 0V${BALCONY - 8}Z`} fill={shattered(k) ? '#120A0A' : LIT[k] && !calm ? '#F0B060' : LIT[k] ? '#D89850' : '#2A1E1A'} stroke={STUCCO} strokeWidth={1.2} />
          <path d={`M${x + BAY / 2} ${BALCONY - 8}V${ROOFLINE + 12}M${x + BAY / 2 - 6} ${ROOFLINE + 26}h12`} stroke="#3A2A20" strokeWidth={0.6} />
          {LIT[k] && !shattered(k) && <path d={`M${x + BAY / 2 - 5.4} ${ROOFLINE + 13}q2 6 1 15h-1.2ZM${x + BAY / 2 + 5.4} ${ROOFLINE + 13}q-2 6 -1 15h1.2Z`} fill={PAPER} opacity={0.7} />}
          {shattered(k) && <path d={`M${x + BAY / 2 - 6} ${ROOFLINE + 18}l3 4l-3 3ZM${x + BAY / 2 + 6} ${ROOFLINE + 14}l-4 5l4 2ZM${x + BAY / 2 - 6} ${BALCONY - 8}l4 -5l2 5Z`} fill="#CFE4F0" opacity={0.6} />}
          {calm && k === 3 && <path d={`M${x + BAY / 2 + 1} ${BALCONY - 8}v-6q2 -3 4 0v6ZM${x + BAY / 2 + 3} ${BALCONY - 17}a2 2 0 1 0 0.1 0Z`} fill="#3A2018" />}
          {[-1, 1].map((side) => <path key={side} d={`M${num(x + BAY / 2 + side * 7)} ${BALCONY - 8}v-22h${side * 4}v22Z`} fill="#3E5A44" stroke="#1E2A20" strokeWidth={0.4} />)}
          {[-1, 1].map((side) => <path key={side} d={`M${num(x + BAY / 2 + side * 7.4)} ${BALCONY - 28}h${side * 3.2}M${num(x + BAY / 2 + side * 7.4)} ${BALCONY - 22}h${side * 3.2}M${num(x + BAY / 2 + side * 7.4)} ${BALCONY - 16}h${side * 3.2}`} stroke="#1E2A20" strokeWidth={0.3} />)}
          <path d={`M${x + BAY / 2 - 8} ${BALCONY - 8}h16v1.6h-16Z`} fill={STUCCO} />
          <path d={`M${x + BAY / 2 - 1.6} ${ROOFLINE + 10}h3.2v3h-3.2Z`} fill={STUCCO} />
          {/* A coluna toscana da colunata, com o fuste claro de um lado. */}
          <path d={`M${x - 3.4} ${WALK}V${BALCONY + 6}h6.8V${WALK}Z`} fill={STUCCO} stroke={STUCCO_DARK} strokeWidth={0.5} />
          <path d={`M${x - 5} ${BALCONY + 6}h10v-3h-10ZM${x - 5} ${WALK}h10v-3h-10Z`} fill={STUCCO} stroke={STUCCO_DARK} strokeWidth={0.5} />
          <path d={`M${x + 1.8} ${WALK - 3}V${BALCONY + 7}`} stroke="#8A7E6A" strokeWidth={1.2} opacity={0.6} />
          {/* A loja, recuada na sombra da colunata: a luz de dentro, as mercadorias e o noren com o brasão. */}
          <path d={`M${x + 5} ${WALK}V${BALCONY + 8}h${BAY - 10}V${WALK}Z`} fill={k % 3 === 1 && !calm ? '#3A2418' : '#C88848'} opacity={0.75} />
          <g transform={`translate(${num(x + 5)} ${WALK})`} opacity={calm ? 1 : 0.7}>
            <Wares kind={GOODS[k]} w={BAY - 10} />
          </g>
          <path d={`M${x + 5} ${BALCONY + 8}h${BAY - 10}v10h${-(BAY - 10)}Z`} fill={NOREN[k][0]} />
          <path d={samples(3).slice(1, -1).map((u) => `M${num(x + 5 + u * (BAY - 10))} ${BALCONY + 8}v10`).join('')} stroke="#0E1424" strokeWidth={0.6} />
          <Mon x={x + 5 + (BAY - 10) / 6} y={BALCONY + 13} k={k} color={NOREN[k][1]} />
          <path d={`M${x + 5} ${BALCONY + 8}h${BAY - 10}`} stroke={WOOD} strokeWidth={1} />
          {SIGNS[k] && (
            <g>
              <path d={`M${x + BAY / 2 - 5} ${BALCONY + 2}h10v24h-10Z`} fill="#1A120C" stroke={GOLD} strokeWidth={0.6} />
              <path d={`M${x + BAY / 2 - 3} ${BALCONY + 2}v-2M${x + BAY / 2 + 3} ${BALCONY + 2}v-2`} stroke={IRON} strokeWidth={0.5} />
              <text x={x + BAY / 2} y={BALCONY + 9} fontSize={7.4} fill="#E8D090" fontFamily="serif" style={{ writingMode: 'vertical-rl' }}>{SIGNS[k]}</text>
            </g>
          )}
          {/* Vasos de bonsai na varanda. */}
          {POTS.includes(k) && (
            <g>
              <path d={`M${x + 4} ${BALCONY}l1 -3h6l1 3Z`} fill="#4A5A6A" />
              <path d={blob([x + 8, BALCONY - 6], 5, 2.4, 4300 + k, 0.4)} fill="#2E4A30" />
              <path d={`M${x + 8} ${BALCONY - 3}q1 -2 -1 -4`} stroke={WOOD} strokeWidth={0.6} fill="none" />
            </g>
          )}
        </g>
      ))}
      <BracketClock x={2 * BAY} y={BALCONY + 15} />
      <Chochin x={5 * BAY + 5} y={BALCONY + 22} />
      <Chochin x={6 * BAY - 5} y={BALCONY + 22} />
      {/* Quem olha da varanda na isca, atrás do parapeito. */}
      {calm && WATCHERS.map(([k, garb, hat, flip]) => (
        <Figure key={k} x={bays[k] + BAY / 2 + (flip ? 6 : -6)} y={BALCONY} k={0.62} garb={garb} hat={hat} tone="#2A1A18" trim="#6A4A40" flip={flip}>
          <path d="M3 -20L8 -14" {...limb} />
        </Figure>
      ))}
      {/* A varanda de ferro sobre a colunata: o piso, o corrimão, os balaústres e os arabescos. */}
      <path d={`M${a} ${BALCONY}h${b - a}v4h${-(b - a)}Z`} fill={STUCCO} stroke={STUCCO_DARK} strokeWidth={0.5} />
      <path d={`M${a} ${BALCONY - 9}h${b - a}`} stroke={IRON} strokeWidth={1} />
      <path d={samples(64).map((u) => `M${num(a + u * (b - a))} ${BALCONY}v-9`).join('')} stroke={IRON} strokeWidth={0.6} />
      <path d={samples(32).slice(0, -1).map((u) => `M${num(a + u * (b - a) + 1)} ${BALCONY - 4.5}q2.5 -3 5 0q-2.5 3 -5 0`).join('')} fill="none" stroke={IRON} strokeWidth={0.4} />
      <path d={`M${a} ${BALCONY + 4}h${b - a}`} stroke={STUCCO_DARK} strokeWidth={0.8} />
      <path d={`M${a} ${ROOFLINE + 6}h${b - a}v${WALK - ROOFLINE - 6}h${-(b - a)}Z`} fill={def.url('ginza-dusk')} />
    </g>
  )
}

/** O poste de telégrafo da esquina: os isoladores e os fios entrando no quarteirão e na oficina. */
function CornerPole() {
  const x = TPOLE
  return (
    <g>
      <path d={`M${x} ${WALK}V${ROOFLINE - 10}`} stroke={WOOD} strokeWidth={2} />
      <path d={`M${x - 7} ${ROOFLINE - 6}h14M${x - 6} ${ROOFLINE}h12`} stroke={WOOD} strokeWidth={1.2} />
      <path d={[-6, -2, 2, 6].map((dx) => `M${x + dx} ${ROOFLINE - 6}v-1.6`).join('') + [-5, 5].map((dx) => `M${x + dx} ${ROOFLINE}v-1.6`).join('')} stroke="#C8C0B8" strokeWidth={1.2} />
      <path d={`M${x - 6} ${ROOFLINE - 7.6}Q${x - 14} ${ROOFLINE - 2} ${BLOCK[1]} ${ROOFLINE - 4}M${x + 6} ${ROOFLINE - 7.6}Q${x + 30} ${ROOFLINE + 2} ${SHED[0]} ${SHED_EAVE + 4}M${x + 2} ${ROOFLINE - 7.6}Q${x + 30} ${ROOFLINE - 2} ${SHED[0] + 20} ${SHED_EAVE - 3}`} fill="none" stroke={IRON} strokeWidth={0.4} />
      <path d={`M${x - 1} ${WALK - 30}h2M${x - 1} ${WALK - 40}h2M${x - 1} ${WALK - 50}h2`} stroke="#4A3A2A" strokeWidth={0.8} />
    </g>
  )
}

// --- A calçada e a rua ---

/** Lampião a gás de ferro fundido: a coluna canelada, a travessa onde o acendedor apoiava a escada e a lanterna de quatro vidros. */
function Lamp({ x, down, burning, lit, seed }: { x: number; down: boolean; burning: boolean; lit: boolean; seed: number }) {
  const def = useDef()
  const base = STREET - 2
  if (down) {
    return (
      <g>
        {/* Derrubado: a calçada arrancada até o cano de gás partido, o poste deitado na rua e os vidros espalhados. */}
        <path d={blob([x, base + 1], 16, 3.6, seed + 40, 0.4)} fill="#1A120E" />
        <path d={`M${x - 14} ${base + 1}h8.6M${x + 3.6} ${base + 1}h10`} stroke="#5A5048" strokeWidth={2.2} />
        <path d={`M${x - 5.4} ${base + 1}l1.4 -1.6l0.4 2.6M${x + 3.6} ${base + 1}l-1 1.4l-0.6 -2.4`} fill="none" stroke="#7A6E64" strokeWidth={0.8} />
        {[0, 1, 2, 3].map((k) => <path key={k} d={blob([x - 18 + k * 12 + noise(seed + k + 50) * 4, base + 4 + noise(seed + k + 60) * 3], 2.6, 1.4, seed + k + 70, 0.5)} fill="#6A5A48" />)}
        <path d={`M${x - 6} ${base}h12l-2 -6h-8Z`} fill={IRON} />
        <path d={`M${x - 2} ${base - 6}v-10l2 -3l2 3v10Z`} fill={IRON} stroke="#4A4440" strokeWidth={0.4} />
        <path d={`M${x + 6} ${base + 10}l52 6l1 -3l-52 -6Z`} fill={IRON} stroke="#4A4440" strokeWidth={0.4} />
        <path d={`M${x + 30} ${base + 10}l-0.4 6M${x + 26} ${base + 9.6}l7 -2.4`} stroke={IRON} strokeWidth={1.2} />
        <path d={`M${x + 58} ${base + 14}l9 -4l4 6l-8 5Z`} fill="#2A2420" stroke="#6A6058" strokeWidth={0.5} />
        <path d={`M${x + 67} ${base + 10}l5 -2l2 4l-3 2Z`} fill={IRON} />
        {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${num(x + 40 + noise(seed + k) * 40)} ${num(base + 18 + noise(seed + k + 9) * 8)}l2 -1.4l1 2Z`} fill="#CFE4F0" opacity={0.7} />)}
        {burning && (
          <g>
            <g className="ginza-gasflame" style={vars({ '--d': `${num(-noise(seed + 20) * 2)}s` })}>
              <path d={`M${x - 5} ${base - 19}Q${x - 6} ${base - 34} ${x} ${base - 48}Q${x + 6} ${base - 34} ${x + 5} ${base - 19}Z`} fill={def.url('ginza-flame')} />
              <path d={`M${x - 2} ${base - 19}Q${x - 2.5} ${base - 28} ${x} ${base - 36}Q${x + 2.5} ${base - 28} ${x + 2} ${base - 19}Z`} fill="#BFE0FF" opacity={0.8} />
            </g>
            <g className="ginza-gasflame" style={vars({ '--d': `${num(-noise(seed + 21) * 2)}s` })}>
              <path d={`M${x - 6} ${base + 1}q-1 -6 -4 -10q4 3 5 8Z`} fill={def.url('ginza-flame')} />
              <path d={`M${x + 4} ${base + 1}q1 -5 4 -8q-3 2 -4 6Z`} fill={def.url('ginza-flame')} />
            </g>
            {[0, 1, 2, 3, 4].map((k) => (
              <circle key={k} className="ginza-ember" cx={x} cy={base - 30} r={0.7} fill="#FFC060" style={vars({ '--dx': `${num((noise(seed + k + 80) - 0.5) * 30)}px`, '--dy': `${num(-30 - noise(seed + k + 90) * 30)}px`, '--t': '2.2s', '--d': `${num(-noise(seed + k + 100) * 2.2)}s` })} />
            ))}
            <ellipse cx={x} cy={base} rx={40} ry={9} fill={def.url('ginza-glow')} opacity={0.6} />
          </g>
        )}
      </g>
    )
  }
  return (
    <g>
      <path d={`M${x - 6} ${base}h12l-2 -6h-8Z`} fill={IRON} stroke="#4A4440" strokeWidth={0.4} />
      <path d={`M${x - 4} ${base - 6}h8v-2h-8Z`} fill={IRON} />
      <path d={`M${x - 2.4} ${base - 8}L${x - 1.6} ${base - 62}h3.2L${x + 2.4} ${base - 8}Z`} fill={IRON} stroke="#4A4440" strokeWidth={0.4} />
      <path d={`M${x - 0.6} ${base - 10}V${base - 60}`} stroke="#6A625A" strokeWidth={0.5} opacity={0.6} />
      <path d={`M${x - 3} ${base - 24}h6v-2h-6Z`} fill={IRON} />
      <path d={`M${x - 9} ${base - 56}h18v1.6h-18Z`} fill={IRON} />
      <path d={`M${x - 9} ${base - 55.2}a1.4 1.4 0 1 1 0 -1.4M${x + 9} ${base - 55.2}a1.4 1.4 0 1 0 0 -1.4`} fill="none" stroke={IRON} strokeWidth={0.6} />
      {/* A lanterna: base em cálice, os quatro vidros (acesos ou à espera do acendedor), o chapéu e o respiro. */}
      <path d={`M${x - 3} ${base - 62}L${x - 6} ${base - 66}h12L${x + 3} ${base - 62}Z`} fill={IRON} />
      <path d={`M${x - 6} ${base - 66}L${x - 8} ${base - 80}h16L${x + 6} ${base - 66}Z`} fill={lit ? GAS : '#5A5448'} stroke={IRON} strokeWidth={0.9} />
      <path d={`M${x} ${base - 66}V${base - 80}`} stroke={IRON} strokeWidth={0.7} />
      {lit && <path d={`M${x - 1.4} ${base - 68}q1.4 -5 2.8 0Z`} fill="#FFFFFF" opacity={0.8} />}
      <path d={`M${x - 10} ${base - 80}L${x} ${base - 87}L${x + 10} ${base - 80}Z`} fill={IRON} />
      <path d={`M${x - 1} ${base - 87}v-3h2v3Z`} fill={IRON} />
      <circle cx={x} cy={base - 91} r={1.2} fill={IRON} />
      {lit && <circle className="ginza-flicker" cx={x} cy={base - 73} r={16} fill={def.url('ginza-glow')} />}
      {lit && <ellipse cx={x} cy={base + 1} rx={26} ry={4} fill={def.url('ginza-glow')} opacity={0.5} />}
    </g>
  )
}

/** Árvore de rua com o cercadinho de bambu na base: cerejeira e bordo de folhas de outono, pinheiro de almofadas. */
function StreetTree({ x, kind, night, seed }: { x: number; kind: Tree; night: boolean; seed: number }) {
  const base = STREET - 2
  const bark = night ? '#140E0C' : '#2A1C16'
  const [leaf, dark] = kind === 'momiji' ? ['#C8401E', '#7A1E10'] : kind === 'sakura' ? ['#B8883A', '#6A4A24'] : ['#2E4A30', '#16261A']
  const crown = kind === 'matsu'
    ? [[x + 6, base - 46, 14, 4], [x - 8, base - 36, 12, 3.6], [x + 10, base - 28, 10, 3.2], [x - 2, base - 54, 8, 3]]
    : [[x, base - 46, 16, 12], [x - 10, base - 38, 11, 9], [x + 11, base - 40, 12, 9], [x + 2, base - 56, 10, 8]]
  return (
    <g>
      <g className="ginza-sway" style={vars({ '--d': `${num(-noise(seed) * 3)}s` })}>
        <path d={kind === 'matsu'
          ? `M${x - 2} ${base}Q${x - 6} ${base - 20} ${x + 2} ${base - 34}Q${x + 6} ${base - 44} ${x} ${base - 54}l1.4 0.4Q${x + 8} ${base - 44} ${x + 4} ${base - 32}Q${x - 2} ${base - 20} ${x + 2} ${base}Z`
          : `M${x - 2.4} ${base}Q${x - 3} ${base - 18} ${x - 1} ${base - 34}L${x + 1} ${base - 34}Q${x + 2} ${base - 18} ${x + 2.4} ${base}Z`} fill={bark} />
        <path d={kind === 'matsu'
          ? `M${x} ${base - 30}L${x - 8} ${base - 36}M${x + 3} ${base - 24}L${x + 10} ${base - 28}M${x + 3} ${base - 42}L${x + 6} ${base - 46}`
          : `M${x} ${base - 30}L${x - 10} ${base - 40}M${x} ${base - 28}L${x + 11} ${base - 40}M${x} ${base - 34}L${x + 2} ${base - 52}`} stroke={bark} strokeWidth={1.4} fill="none" />
        {crown.map(([cx, cy, rx, ry], k) => (
          <g key={k}>
            <path d={blob([cx, cy + ry * 0.2], rx, ry, seed + k, 0.4)} fill={night ? shade(dark, 0.45) : dark} />
            <path d={blob([cx - rx * 0.1, cy - ry * 0.1], rx * 0.86, ry * 0.8, seed + k + 10, 0.45)} fill={night ? shade(leaf, 0.35) : leaf} />
          </g>
        ))}
        {kind !== 'matsu' && !night && <path d={samples(9).map((u, k) => `M${num(x - 16 + u * 32)} ${num(base - 60 + noise(seed + k + 20) * 24)}l0.8 -0.8`).join('')} stroke={kind === 'momiji' ? '#F07040' : '#E0B050'} strokeWidth={1.2} strokeLinecap="round" />}
      </g>
      <path d={`M${x - 6} ${base}v-8M${x + 6} ${base}v-8M${x} ${base + 1}v-8M${x - 6.6} ${base - 3}h13.2M${x - 6.6} ${base - 6.6}h13.2`} stroke={night ? '#3A3020' : '#8A7A4A'} strokeWidth={0.8} />
    </g>
  )
}

/**
 * A calçada de tijolos da Ginza de tijolos, em fiadas desencontradas, o meio-fio de granito e a sarjeta de pedra, tampada
 * em lajes com as grelhas de ferro do escoamento.
 */
function Sidewalk() {
  const rows = [WALK, WALK + 2.6, WALK + 5.2, WALK + 7.8]
  return (
    <g>
      {/* As faixas passam 1 de cada lado: as cópias do Layer se sobrepõem e não fica a fresta clara na emenda. */}
      <path d={`M-1 ${WALK}H${W + 1}V${STREET}H-1Z`} fill="#6A4A3A" />
      <path d={rows.slice(0, 3).map((y, r) => samples(86).map((u) => `M${num(u * W + (r % 2) * 4)} ${y + 0.5}h7`).join('')).join('')} stroke="#7E5A44" strokeWidth={1.2} opacity={0.6} />
      <path d={rows.map((y) => `M-1 ${y}H${W + 1}`).join('') + rows.slice(0, 3).map((y, r) => samples(86).map((u) => `M${num(u * W + (r % 2) * 4)} ${y}v2.6`).join('')).join('')} stroke="#3A241C" strokeWidth={0.4} opacity={0.7} />
      <path d={`M-1 ${WALK + 0.3}H${W + 1}`} stroke="#B88A64" strokeWidth={0.6} opacity={0.6} />
      <path d={`M-1 ${STREET - 2.4}H${W + 1}V${STREET + 1}H-1Z`} fill="#7A746C" />
      <path d={`M-1 ${STREET - 2.2}H${W + 1}`} stroke="#C8BCA8" strokeWidth={0.6} opacity={0.8} />
      <path d={CURBS.map((x) => `M${num(x)} ${STREET - 2.4}v3.4`).join('')} stroke="#3A3430" strokeWidth={0.4} />
      <path d={`M-1 ${STREET + 1}H${W + 1}V${STREET + 3.6}H-1Z`} fill="#1A1410" />
      <path d={samples(13).map((u) => `M${num(u * W + 6)} ${STREET + 1}h22v2.6h-22Z`).join('')} fill="#4A443E" stroke="#2A2420" strokeWidth={0.3} />
      {GRATES.map((x) => (
        <g key={x}>
          <path d={`M${x - 4} ${STREET + 1}h8v2.6h-8Z`} fill={IRON} />
          <path d={[-2.6, -1, 0.6, 2.2].map((dx) => `M${x + dx} ${STREET + 1.4}v1.8`).join('')} stroke="#5A524A" strokeWidth={0.5} />
        </g>
      ))}
    </g>
  )
}

/**
 * Guirlanda de lanternas de papel (chōchin) da exposição, presa no chapéu de dois lampiões, vermelhas e brancas,
 * balançando na corda.
 */
function Garland({ from, to, seed }: { from: number; to: number; seed: number }) {
  const y = STREET - 2 - 84
  const sag = 16
  // Ponto da corda (curva quadrática) em u, de 0 a 1.
  const at = (u: number): Pt => [from + (to - from) * u, y + 4 * sag * u * (1 - u)]
  return (
    <g>
      <path d={`M${from} ${y}Q${(from + to) / 2} ${y + 2 * sag} ${to} ${y}`} fill="none" stroke="#2A1E14" strokeWidth={0.5} />
      {Array.from({ length: GARLAND_N }, (_, k) => {
        const [x, cy] = at((k + 1) / (GARLAND_N + 1))
        const red = k % 2 === 0
        return (
          <g key={k} transform={`translate(${num(x)} ${num(cy)})`}>
            <g className="ginza-swing" style={vars({ '--a': `${num(3 + noise(seed + k) * 4)}deg`, animationDelay: `${num(-noise(seed + k + 20) * 2.4)}s` })}>
              <path d="M0 0v2" stroke="#2A1E14" strokeWidth={0.4} />
              <ellipse cy={5.2} rx={2.6} ry={3.4} fill={red ? '#C83A2A' : PAPER} />
              <path d="M-2.4 4h4.8M-2.5 5.4h5M-2.4 6.8h4.8" stroke={red ? '#8A1E14' : '#B8A888'} strokeWidth={0.25} />
              <path d="M-0.6 2.6a2.6 3.4 0 0 1 1.8 0" stroke="#FFF0C8" strokeWidth={0.4} fill="none" opacity={0.6} />
              <path d="M-1.4 1.8h2.8v0.9h-2.8ZM-1.4 7.7h2.8v0.9h-2.8Z" fill="#1A1210" />
              <circle cy={5.2} r={4.4} fill="#FFC060" opacity={0.18} />
            </g>
          </g>
        )
      })}
    </g>
  )
}

/** O acendedor de lampiões na escada, com a vara de pavio aceso: na primeira fase da isca, a lanterna ainda apagada. */
function Lamplighter({ x, lighting }: { x: number; lighting: boolean }) {
  const base = STREET - 2
  return (
    <g>
      <path d={`M${x + 16} ${base + 2}L${x + 4} ${base - 56}M${x + 21} ${base + 2}L${x + 9} ${base - 56}`} stroke="#5A4A30" strokeWidth={0.9} />
      <path d={samples(10).slice(1, -1).map((u) => `M${num(x + 16 - u * 12)} ${num(base + 2 - u * 58)}h5`).join('')} stroke="#5A4A30" strokeWidth={0.6} />
      <Figure x={x + 14} y={base - 22} k={0.8} garb="hanten" hat="kasa" tone="#1E1A22" trim="#4A4A5A" flip>
        <path d="M1.4 -21L5 -28" {...limb} />
        <path d="M-1 -20L-4 -14" {...limb} />
        <path d="M5 -28L13 -60" stroke="#6A5A40" strokeWidth={0.8} />
        {lighting && <circle className="ginza-flicker" cx={13} cy={-61} r={1.6} fill="#FFE080" />}
      </Figure>
    </g>
  )
}

/** Jinrikisha: a roda alta de raios, a capota de lona, o assento e os varais; o puxador de chapéu de palha corre entre eles. */
function Rickshaw({ x, y, flip = false, toppled = false }: { x: number; y: number; flip?: boolean; toppled?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1) rotate(${toppled ? -62 : 0})`}>
      {!toppled && (
        <Figure x={-2} y={-10} k={0.62} garb="coat" hat="bowler" dress={{ cloth: '#2A2A34', lining: '#6A5A50', arms: [true, false] }}>
          <path d="M3 -20L8 -16" {...limb} />
        </Figure>
      )}
      <path d="M-9 -12h16l3 -4h-6l-1 -9q-6 -2 -12 0Z" fill="#1E1210" />
      <path d="M-8 -14h14" stroke="#8A2A1E" strokeWidth={1.4} />
      <path d={toppled ? 'M-9 -25q-3 -10 4 -13l1.6 2.4q-4 3 -3 10Z' : 'M-9 -25q-4 -12 6 -14l2 3q-6 2 -4 11Z'} fill="#1E2A22" />
      <path d="M-10 -26q2 -7 8 -11M-8 -25q1 -6 6 -9" stroke="#3A4A3A" strokeWidth={0.4} fill="none" />
      <path d="M6 -14L36 -17M5 -12L35 -15" stroke="#3A2A1A" strokeWidth={1} />
      <path d="M35 -17v3" stroke="#3A2A1A" strokeWidth={1.2} />
      <path d="M4 -12h10l-1 2h-9Z" fill="#1E1210" />
      <Wheel x={0} y={-10} r={10} n={12} t={toppled ? 5 : 1.1} />
      {!toppled && (
        <Figure x={40} y={0} k={0.9} garb="hanten" hat="kasa" lean={10} dress={{ cloth: '#2A3A5A', lining: '#E8E0D0', arms: [false, false] }}>
          <path d="M-1 -21L-4 -16M1 -21L-2 -15" {...limb} />
        </Figure>
      )}
    </g>
  )
}

/** Cavalo de tiro em silhueta, de cabeça para a esquerda, com a crina e o rabo. */
function Horse({ x, y, tone }: { x: number; y: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y})`} className="ginza-trot" fill={tone}>
      <ellipse cy={-14} rx={10} ry={4.6} />
      <path d="M-8 -16L-13 -24L-17 -25L-20.4 -21L-19 -19.8L-15 -21.4L-11 -12Z" />
      <path d="M-13 -24l0.6 -2.4l1 2Z" />
      <path d="M-12 -23Q-9 -20 -7 -17" stroke="#4A3A30" strokeWidth={0.8} fill="none" />
      <path d="M-7 -11l-1 11M-5 -11l1 11M6 -11l-1.4 11M8 -11l0.6 11" stroke={tone} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M10 -15q4 2 3 9" stroke={tone} strokeWidth={1.4} fill="none" />
    </g>
  )
}

/** Ônibus a cavalo (乗合馬車), a novidade de 1874 entre Shinbashi e Asakusa: a caixa de janelas, o cocheiro e a parelha,
 *  que empina no susto (scared). */
function Omnibus({ x, y, scared = false }: { x: number; y: number; scared?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={scared ? 'ginza-rear' : undefined}>
        <Horse x={-34} y={-1} tone="#2A1A14" />
        <Horse x={-40} y={0} tone="#4A2A1A" />
      </g>
      <path d="M-16 -12L-30 -16M-16 -11L-36 -15" stroke="#1A1210" strokeWidth={0.8} />
      <path d="M-14 -40Q-30 -34 -56 -21" stroke="#1A1210" strokeWidth={0.4} fill="none" />
      <path d="M-16 -10V-34h44V-10Z" fill="#5A2A1E" stroke="#1A0E0A" strokeWidth={0.6} />
      <path d="M-18 -34h48v-3h-48Z" fill="#2A1A14" />
      <path d="M-14 -37v-3M-2 -37v-3M10 -37v-3M22 -37v-3M-15 -40h38" stroke="#2A1A14" strokeWidth={0.6} />
      <path d="M0 -40h10v-4h-10Z" fill="#6A5A40" />
      {[-12, -2, 8, 18].map((wx, k) => <path key={wx} d={`M${wx} -31h7v8h-7Z`} fill={k % 2 ? '#F0B060' : '#D89850'} stroke="#1A0E0A" strokeWidth={0.4} />)}
      <path d="M-16 -21h44" stroke={GOLD} strokeWidth={0.6} />
      <text x={6} y={-13.4} textAnchor="middle" fontSize={4.6} fill="#E8D090" fontFamily="serif">乗合馬車</text>
      <path d="M28 -10v-18h3v18Z" fill="#3A1A14" />
      <Figure x={-12} y={-34} k={0.55} garb="coat" hat="bowler" dress={{ cloth: '#3A2418', lining: '#8A6A4A', arms: [false, true] }}>
        <path d="M-2 -20L-7 -16" {...limb} />
        <path d="M2 -20L4 -36" stroke="#1A1210" strokeWidth={0.5} />
      </Figure>
      <Wheel x={20} y={-8} r={8} n={12} t={1.4} color="#1A0E0A" />
      <Wheel x={-9} y={-6} r={6} n={10} t={1} color="#1A0E0A" />
    </g>
  )
}

/** Guarda-chuva de papel (wagasa): aberto na mão de quem passeia, ou largado no chão na fuga. */
function Wagasa({ x, y, k = 1, fallen = false, color = '#8A2A2A' }: { x: number; y: number; k?: number; fallen?: boolean; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) rotate(${fallen ? 160 : 0})`}>
      <path d="M-9 0Q0 -7 9 0Q0 -2 -9 0Z" fill={color} />
      <path d="M-6 -1.6L0 -4.6L6 -1.6M-3 -2.4L0 -4.6L3 -2.4" stroke="#F0D8C0" strokeWidth={0.3} fill="none" />
      <path d="M0 -4.6V8" stroke={WOOD} strokeWidth={0.6} />
    </g>
  )
}

/** Os bombeiros (hikeshi): o porta-estandarte rodando o matoi, a bomba ryūdosui de balancim e o esguicho no gás. */
function Brigade({ target }: { target: number }) {
  const [px, py] = [target + 66, STREET + 26]
  return (
    <g>
      {/* O matoi: a vara, o topo da companhia e as franjas de papel que giram com o porta-estandarte. */}
      <Figure x={target - 60} y={STREET + 20} k={1} garb="hanten" hat="zukin" tone="#1A1A2A" trim="#C8C0B0">
        <path d="M1 -20L3 -25M-1 -20L2 -14" {...limb} />
        <path d="M3 -12V-60" stroke={WOOD} strokeWidth={1} />
        <path d="M0 -66h6v-4h-6Z" fill={PAPER} stroke={INK} strokeWidth={0.4} />
        <circle cx={3} cy={-72} r={2.6} fill={PAPER} stroke={INK} strokeWidth={0.4} />
        <path d="M3 -75v-3" stroke={INK} strokeWidth={0.6} />
        <g className="ginza-matoi">
          <path d="M-5 -61h16" stroke={INK} strokeWidth={0.8} />
          <path d={samples(8).map((u) => `M${num(-5 + u * 16)} -61v9`).join('')} stroke={PAPER} strokeWidth={1.4} />
          <path d={samples(8).map((u) => `M${num(-5 + u * 16)} -54v1.6`).join('')} stroke="#B02A1E" strokeWidth={1.4} />
        </g>
      </Figure>
      {/* A bomba de madeira: a caixa d'água, o cilindro e o balancim que dois homens sobem e descem. */}
      <path d={`M${px - 10} ${py}v-10h20v10Z`} fill="#5A3A20" stroke={WOOD} strokeWidth={0.6} />
      <path d={`M${px - 10} ${py - 5}h20`} stroke={WOOD} strokeWidth={0.5} />
      <path d={`M${px - 2} ${py - 10}v-10h4v10Z`} fill="#6A4A2A" stroke={WOOD} strokeWidth={0.5} />
      <g className="ginza-pump">
        <path d={`M${px - 18} ${py - 20}h36`} stroke={WOOD} strokeWidth={1.6} strokeLinecap="round" />
        <circle cx={px} cy={py - 20} r={1.2} fill={IRON} />
      </g>
      <Figure x={px - 20} y={py} k={0.9} garb="hanten" hat="zukin" tone="#1A1A2A" trim="#C8C0B0">
        <path d="M1 -21L3 -24M2 -21L4 -23" {...limb} />
      </Figure>
      <Figure x={px + 20} y={py} k={0.9} garb="hanten" hat="zukin" tone="#1A1A2A" trim="#C8C0B0" flip>
        <path d="M1 -21L3 -24M2 -21L4 -23" {...limb} />
      </Figure>
      {/* A mangueira até o esguichador e o jato d'água no fogo do cano. */}
      <path d={`M${px - 4} ${py - 4}Q${px - 20} ${py + 2} ${target + 34} ${py - 4}`} stroke="#3A2A1A" strokeWidth={1.2} fill="none" />
      <Figure x={target + 34} y={py - 2} k={0.95} garb="hanten" hat="zukin" tone="#1A1A2A" trim="#C8C0B0" flip lean={-6}>
        <path d="M1 -20L7 -24" {...limb} />
        <path d="M7 -24l4 -2" stroke={IRON} strokeWidth={1.2} />
      </Figure>
      <path className="ginza-jet" d={`M${target + 24} ${py - 25}Q${target + 10} ${py - 66} ${target + 2} ${STREET - 32}`} stroke={WATER} strokeWidth={1.6} fill="none" strokeDasharray="4 2" />
      <path className="ginza-jet" d={`M${target + 24} ${py - 25}Q${target + 12} ${py - 62} ${target + 4} ${STREET - 28}`} stroke={WATER} strokeWidth={0.6} fill="none" opacity={0.6} />
      {[0, 1, 2].map((k) => <circle key={k} className="ginza-puff" cx={target + 2} cy={STREET - 30} r={3} fill="#E8E4E0" style={vars({ '--d': `${-k * 1.6}s`, '--dx': '6px', '--dy': '-30px' })} />)}
    </g>
  )
}

/** O junsa da ronda noturna: o quepe, o sabre e a lanterna de papel que balança na mão. */
function Junsa({ x, y }: { x: number; y: number }) {
  const def = useDef()
  return (
    <g>
      <circle className="ginza-flicker" cx={x + 7} cy={y - 12} r={14} fill={def.url('ginza-glow')} opacity={0.8} />
      <Figure x={x} y={y} k={1} garb="junsa" hat="kepi" tone="#141A2A" trim="#C8A050">
        <path d="M2.6 -21L7 -16" {...limb} />
        <path d="M-2.4 -13l-3 11" stroke="#8A8A90" strokeWidth={0.8} />
        <path d="M7 -16v2" stroke={IRON} strokeWidth={0.4} />
        <g className="ginza-swing" style={vars({ '--a': '5deg' })}>
          <path d="M7 -14v1" stroke={IRON} strokeWidth={0.4} />
          <path d="M5.4 -13h3.2l0.6 1.4v4.4l-0.6 1.4h-3.2l-0.6 -1.4v-4.4Z" fill="#F0E0B0" />
          <path d="M4.8 -11h4.4M4.8 -9h4.4" stroke="#C8A878" strokeWidth={0.2} />
          <path d="M5.4 -13.4h3.2M5.4 -5.8h3.2" stroke={IRON} strokeWidth={0.6} />
        </g>
      </Figure>
    </g>
  )
}

/** Yatai de soba: os dois armários na vara de ombro, a lanterna escrita そば e o caldo fumegando; volta à rua à noite. */
function Yatai({ x, y }: { x: number; y: number }) {
  const def = useDef()
  return (
    <g transform={`translate(${x} ${y})`}>
      <Figure x={3} y={0} k={0.8} garb="hanten" hat="mage" tone="#22202A" trim="#8A7A6A">
        <path d="M2 -20L7 -16" {...limb} />
      </Figure>
      <path d="M-16 -24L22 -22" stroke={WOOD} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M-9 -18v-6M14 -10v-12" stroke={WOOD} strokeWidth={0.6} />
      {/* O armário alto das tigelas e do macarrão, com as gavetinhas. */}
      <path d="M-14 0v-18h10v18Z" fill="#4A2A18" stroke={WOOD} strokeWidth={0.5} />
      <path d="M-15 -18h12l-1 -3h-10Z" fill={WOOD} />
      <path d="M-13 -14h8M-13 -9h8M-13 -4h8" stroke={WOOD} strokeWidth={0.4} />
      <path d="M-9.6 -11.6h1.2M-9.6 -6.6h1.2M-9.6 -1.6h1.2" stroke={GOLD} strokeWidth={0.6} />
      {/* O armário baixo com o fogareiro e a panela de caldo. */}
      <path d="M8 0v-10h12v10Z" fill="#4A2A18" stroke={WOOD} strokeWidth={0.5} />
      <path className="ginza-forge" d="M10 -3h8v-3h-8Z" fill="#FF8A2A" opacity={0.8} />
      <path d="M10 -10q4 -3 8 0Z" fill={IRON} />
      <circle className="ginza-puff" cx={14} cy={-14} r={2} fill="#F0E8E0" style={vars({ '--d': '-0.8s', '--dx': '3px', '--dy': '-16px' })} />
      <circle className="ginza-puff" cx={14} cy={-14} r={1.6} fill="#F0E8E0" style={vars({ '--d': '-3.2s', '--dx': '-2px', '--dy': '-14px' })} />
      {/* A lanterna pendurada na vara. */}
      <circle className="ginza-flicker" cx={2} cy={-15} r={10} fill={def.url('ginza-glow')} />
      <path d="M2 -23.4v2" stroke={IRON} strokeWidth={0.4} />
      <path d="M0 -21.4h4l1 1.4v8l-1 1.4h-4l-1 -1.4v-8Z" fill="#F0E0B0" />
      <path d="M0 -21.8h4M0 -10.2h4" stroke={IRON} strokeWidth={0.8} />
      <text x={2} y={-19.6} fontSize={3.4} fill="#7A1A10" fontFamily="serif" style={{ writingMode: 'vertical-rl' }}>そば</text>
    </g>
  )
}

/** O vendedor de jornal correndo com o maço debaixo do braço, a bandeirinha nas costas e o sino na cintura. */
function Newsboy({ x, y }: { x: number; y: number }) {
  return (
    <Figure x={x} y={y} k={0.78} garb="hanten" hat="mage" lean={8} dress={{ cloth: '#4A3A5A', lining: '#E8C060', arms: [false, false] }}>
      <path d="M-1 -21L-5 -15" {...limb} />
      <path d="M1 -21L5 -18L8 -19" {...limb} />
      <path d="M3 -20h7v-3h-7Z" fill={PAPER} />
      <path d="M-6 -22V-40" stroke={WOOD} strokeWidth={0.6} />
      <path d="M-6 -40h-5v9h5Z" fill="#B02A1E" />
      <text x={-8.6} y={-39} fontSize={3.2} fill={PAPER} fontFamily="serif" style={{ writingMode: 'vertical-rl' }}>新聞</text>
      <g className="ginza-bell">
        <path d="M-4 -15v1.4" stroke={GOLD} strokeWidth={0.4} />
        <circle cx={-4} cy={-12.6} r={1.2} fill={GOLD} />
      </g>
    </Figure>
  )
}

/** Um vira-lata da rua: na isca abana o rabo para o povo; na noite da derrota fareja os destroços. */
function Dog({ x, y, sniff }: { x: number; y: number; sniff: boolean }) {
  const coat = '#5A4030'
  return (
    <g transform={`translate(${x} ${y})`} fill={coat}>
      <ellipse cy={-7} rx={6} ry={2.8} />
      <path d={sniff ? 'M-4 -8L-7 -5L-9 -2.2L-10 -3.4L-8.4 -6L-6 -9Z' : 'M-4 -8L-6 -13L-9.4 -13.2L-10 -11.6L-7.6 -11L-6 -6Z'} />
      <path d={sniff ? 'M-7 -6l-0.4 -2l1.6 0.6Z' : 'M-6 -13l0.4 -2l1.2 1.6Z'} />
      <path d="M-4 -5v5M-2 -5v5M3 -5v5M5 -5v5" stroke={coat} strokeWidth={1} strokeLinecap="round" />
      <path d="M-3 -9.4q3 -1 7 0" stroke="#7A5A40" strokeWidth={0.6} fill="none" />
      <g className={sniff ? undefined : 'ginza-wag'}>
        <path d="M5.6 -8q3 -2 3 -6" stroke={coat} strokeWidth={1} fill="none" strokeLinecap="round" />
      </g>
    </g>
  )
}

/*
 * Caixa de correio de madeira pintada de preto, como as que o correio de Maejima Hisoka espalhou a partir de 1872 (as
 * vermelhas de ferro só viriam no século XX): o pilar quadrado com o telhadinho, a fenda das cartas, a placa 郵便 e o
 * horário da coleta. Na luta, tombada, com a portinhola aberta e as cartas espalhadas pela calçada.
 */
const POST: Pt = [462, WALK]

function PostBox({ knocked }: { knocked: boolean }) {
  const [x, y] = POST
  const letters = [[-14, 4, -20], [-6, 8, 15], [4, 5, -8], [12, 9, 30]]
  return (
    <g>
      <g transform={knocked ? `rotate(-82 ${x - 3} ${y})` : undefined}>
        <path d={`M${x - 3} ${y}V${y - 22}h6V${y}Z`} fill="#141012" stroke={INK} strokeWidth={0.5} />
        <path d={`M${x - 4.4} ${y - 22}l1.4 -2.4h6l1.4 2.4Z`} fill="#1E1A1C" stroke={INK} strokeWidth={0.4} />
        <path d={`M${x - 2} ${y - 18}h4`} stroke="#000" strokeWidth={0.8} />
        <path d={`M${x - 2.4} ${y - 16}h4.8v5h-4.8Z`} fill={PAPER} stroke={INK} strokeWidth={0.3} />
        <text x={x} y={y - 13.6} textAnchor="middle" fontSize={2} fill={INK} fontFamily="serif">郵</text>
        <text x={x} y={y - 11.4} textAnchor="middle" fontSize={2} fill={INK} fontFamily="serif">便</text>
        <path d={`M${x - 2} ${y - 8}h4M${x - 2} ${y - 6.6}h3`} stroke="#8A8278" strokeWidth={0.3} />
        <path d={`M${x - 3.4} ${y - 1}h6.8`} stroke="#2A2224" strokeWidth={1} />
        {knocked && <path d={`M${x + 3} ${y - 9}l3 -2v6l-3 1Z`} fill="#1E1A1C" stroke={INK} strokeWidth={0.3} />}
      </g>
      {knocked && letters.map(([dx, dy, turn], k) => (
        <path key={k} d={`M${x + dx} ${y + dy}h5v3h-5Z`} fill={PAPER} stroke="#8A7A60" strokeWidth={0.2} transform={`rotate(${turn} ${x + dx} ${y + dy})`} />
      ))}
    </g>
  )
}

/** A rua na isca, atrás do relógio: o acendedor na escada do lampião e a barraca de soba. */
function Crowd({ lure }: { lure: number }) {
  return (
    <g>
      <Lamplighter x={LAMPS[1]} lighting={lure === 0} />
      <Yatai x={34} y={300} />
    </g>
  )
}
// O meio da isca, para onde o povo olha e aponta e de onde recua quando ela acorda.
const STAGE = 410
// Os riquixás que passam na isca (onde ficam parados sem animação, virado, de onde e até onde em x, segundos por
// travessia); no susto, correm.
const RICKSHAWS: [Pt, boolean, number, number, number][] = [[[196, 326], false, -60, 740, 26], [[620, 322], true, 740, -60, 32]]
/*
 * Quem vem ver o relógio, na ordem em que chega (três em paz, mais um a cada fase): a mãe com a filha pela mão e o
 * guarda-chuva, o velho de bengala, o cavalheiro de relógio de bolso, o fotógrafo com a câmera de caixa no tripé (o
 * estúdio 写真 da rua) e a moça com o bebê nas costas.
 */
type Role = 'mother' | 'elder' | 'gent' | 'photo' | 'nanny'
const PASSERS: { at: Pt; garb: Garb; hat: Hat; flip: boolean; dress: Dress; role: Role }[] = [
  { at: [118, 312], garb: 'kimono', hat: 'bun', flip: false, dress: { cloth: '#2A3A5A', lining: '#B8786A', obi: '#A83A2A' }, role: 'mother' },
  { at: [300, 310], garb: 'kimono', hat: 'mage', flip: false, dress: { cloth: '#4A3A2A', lining: '#8A7A60', obi: '#22201E', hair: '#C8C0B0' }, role: 'elder' },
  { at: [470, 316], garb: 'coat', hat: 'bowler', flip: false, dress: { cloth: '#22222A', lining: '#5A5A64' }, role: 'gent' },
  { at: [182, 320], garb: 'coat', hat: 'bowler', flip: true, dress: { cloth: '#3A2A22', lining: '#6A5A50' }, role: 'photo' },
  { at: [524, 312], garb: 'kimono', hat: 'bun', flip: true, dress: { cloth: '#5A2A3A', lining: '#C89878', obi: '#D8B060' }, role: 'nanny' },
]
// As mangas que caem em cada papel e fase (a de cá, a de lá); o braço que falta vem erguido, apontando ou segurando algo.
const ARMS: Record<Role, [boolean, boolean][]> = {
  mother: [[true, false], [true, false], [true, true]],
  elder: [[true, false], [true, false], [false, false]],
  gent: [[true, false], [true, false], [false, false]],
  photo: [[true, false], [true, false], [false, false]],
  nanny: [[true, true], [false, true], [false, false]],
}
/** Braço erguido, do ombro em from até a mão em to. */
function Arm({ from: [x0, y0], to: [x1, y1] }: { from: Pt; to: Pt }) {
  return (
    <g>
      <path d={`M${num(x0)} ${num(y0)}L${num(x1)} ${num(y1)}`} {...limb} />
      <circle cx={num(x1)} cy={num(y1)} r={0.9} fill={SKIN} />
    </g>
  )
}
const HANDS_UP = <><Arm from={[-2.8, -21.6]} to={[-5, -29]} /><Arm from={[2.8, -21.6]} to={[5, -29]} /></>

/** O que cada um faz, no desenho da pessoa: t é o lado (+1 ou -1) em que fica o relógio. */
function Act({ role, lure, t }: { role: Role; lure: number; t: number }) {
  const scared = lure === 2
  if (role === 'mother') {
    return (
      <g>
        {!scared && <path d="M2.8 -21.4L4.4 -18L3.2 -22.4" {...limb} />}
        <g transform={scared ? 'rotate(34 3 -22)' : undefined} className={scared ? undefined : 'ginza-twirl'}><Wagasa x={3} y={-30} k={0.9} color="#2A4A6A" /></g>
        {!scared && <circle cx={3.2} cy={-22.4} r={0.9} fill={SKIN} />}
        {/* A filha, pela mão: aponta quando a corda dispara e se agarra à mãe no susto. */}
        <path d="M-5.4 -11.9L-4.8 -13.4" stroke="#B83A2A" strokeWidth={1} strokeLinecap="round" />
        <Figure x={scared ? -5 : -7} y={0} k={0.55} garb="kimono" hat="bun" head={scared ? undefined : 'ginza-look'} dress={{ cloth: '#B83A2A', lining: '#E8C090', obi: '#E8C060', arms: [lure !== 1, false] }}>
          {lure === 1 && <Arm from={[-2.8, -21.6]} to={[-4 + 7 * t, -31]} />}
        </Figure>
      </g>
    )
  }
  if (role === 'elder') {
    if (scared) return <g>{HANDS_UP}<path d="M-7 -0.4L7 -0.8" stroke="#5A3A1A" strokeWidth={0.7} strokeLinecap="round" /></g>
    const hand: Pt = lure === 1 ? [6 * t, -27] : [5, -13.6]
    return (
      <g>
        <Arm from={[2.8, -21.6]} to={hand} />
        {/* A bengala: apoiada no chão em paz, erguida para o relógio quando a corda dispara. */}
        <path d={lure === 1 ? `M${hand[0] - 2 * t} ${hand[1] + 3}L${hand[0] + 6 * t} ${hand[1] - 7}` : 'M5.2 -14.8L6.4 0'} stroke="#5A3A1A" strokeWidth={0.7} strokeLinecap="round" />
      </g>
    )
  }
  if (role === 'gent') {
    // O relógio de bolso, que ele confere com o da isca; no susto, cai e fica pendurado na corrente.
    const watch: Pt = scared ? [1, -12.6] : lure === 1 ? [5.6, -27.8] : [1.4, -16.6]
    return (
      <g>
        <path d="M3 -20L5 -10L5.6 0" stroke="#3A2A1A" strokeWidth={0.6} fill="none" />
        {scared ? HANDS_UP : lure === 1 ? <Arm from={[2.8, -21.6]} to={[5.2, -27]} /> : <g><path d="M2.8 -21.4L4.2 -17.4L1.8 -16.4" {...limb} /><circle cx={1.8} cy={-16.4} r={0.9} fill={SKIN} /></g>}
        <path d={`M-0.8 -17Q${num((watch[0] - 0.8) / 2)} ${num(Math.max(watch[1], -17) + 2)} ${watch[0]} ${watch[1]}`} fill="none" stroke="#E8C060" strokeWidth={0.25} />
        <circle cx={watch[0]} cy={watch[1]} r={0.9} fill="#E8C060" stroke="#3A2A10" strokeWidth={0.2} />
      </g>
    )
  }
  if (role === 'photo') {
    // A câmera de caixa no tripé, com a lente para o relógio e o pano preto atrás; no susto, tomba.
    const c = 9 * t
    return (
      <g>
        <path d="M3 -20L5 -10L5.6 0" stroke="#2A1A12" strokeWidth={0.6} fill="none" />
        <g transform={scared ? `rotate(${55 * t} ${c} 0)` : undefined}>
          <path d={`M${c} -14L${c - 3} 0M${c} -14L${c + 3} 0M${c} -14L${c + 0.6} 0`} stroke="#5A3A1A" strokeWidth={0.5} />
          <path d={`M${c - 3} -18.6h6v4.6h-6Z`} fill="#5A3420" stroke="#1A0E08" strokeWidth={0.3} />
          <path d={`M${c + 3 * t} -17.6h${2 * t}v2.6h${-2 * t}Z`} fill="#C8A050" stroke="#1A0E08" strokeWidth={0.2} />
          <circle cx={c + 5.2 * t} cy={-16.3} r={0.8} fill="#1A2428" />
          <path d={`M${c - 3 * t} -18.8Q${c - 5 * t} -16 ${c - 4.4 * t} -11.6H${c - 2.6 * t}V-18.4Z`} fill="#141010" />
        </g>
        {scared ? HANDS_UP : <Arm from={[2.8 * t, -21.6]} to={[c - 3.4 * t, -18.6]} />}
      </g>
    )
  }
  return (
    <g>
      {/* O bebê nas costas, espiando por cima do ombro, e as alças cruzadas no peito. */}
      <path d="M-3 -23L3 -16.6M3 -23L-3 -16.6" stroke="#8A6A4A" strokeWidth={0.5} />
      <circle cx={-3.8} cy={-25.4} r={1.5} fill={SKIN} />
      <path d="M-5.4 -25.6a1.6 1.6 0 0 1 3 -1.4l-0.4 0.6a1.2 1.2 0 0 0 -2.2 1Z" fill="#C8A070" />
      {lure === 1 && <Arm from={[-2.8, -21.6]} to={[-0.6, -25]} />}
      {scared && HANDS_UP}
    </g>
  )
}

/**
 * O povo que vai se juntando para ver o relógio, com os riquixás passando, o ônibus a cavalo e o cão. Fica na rua, na
 * frente do estrado da isca, por isso quem desenha é a isca do dragão a vapor, por cima dele, e não Ginza. A cada fase
 * reage mais: em paz balança e olha em volta; com a corda disparada se inclina para o relógio, aponta e o jornaleiro
 * pula gritando; quando o olho abre, recua tremendo de braços erguidos, os cavalos empinam e os riquixás fogem.
 */
export function Onlookers({ lure }: { lure: number }) {
  const scared = lure === 2
  return (
    <g>
      <g className={scared ? 'ginza-tremble' : undefined}><Dog x={452} y={300} sniff={false} /></g>
      {lure > 0 && <g className="ginza-hop"><Newsboy x={272} y={318} /></g>}
      <Omnibus x={380} y={322} scared={scared} />
      {RICKSHAWS.map(([[x, y], flip, x0, x1, t], k) => (
        <g key={k} className="ginza-pass" style={vars({ '--x0': `${x0 - x}px`, '--x1': `${x1 - x}px`, '--t': `${scared ? t / 4 : t}s`, '--d': `${num(-t * (0.3 + k * 0.4))}s` })}>
          <g className="ginza-trot"><Rickshaw x={x} y={y} flip={flip} /></g>
        </g>
      ))}
      {PASSERS.slice(0, 3 + lure).map(({ at: [x, y], garb, hat, flip, dress, role }, k) => {
        const away = Math.sign(x - STAGE)
        return (
          <g key={k} transform={lure > 0 ? `rotate(${scared ? away * 7 : -away * 3} ${x} ${y})` : undefined}>
            <g className={scared ? 'ginza-tremble' : 'ginza-sway'} style={vars({ '--d': `${num(-k * 1.3)}s` })}>
              <Figure x={x} y={y} garb={garb} hat={hat} flip={flip} head={scared ? undefined : 'ginza-look'} dress={{ ...dress, arms: ARMS[role][lure] }}>
                <Act role={role} lure={lure} t={-away * (flip ? -1 : 1)} />
              </Figure>
            </g>
          </g>
        )
      })}
    </g>
  )
}

/** A rua depois do susto: o riquixá virado de roda girando, o guarda-chuva e as getas largados, a cesta de mikan
 *  espalhada e, a partir da faixa 2, os jornais voando da banca. */
function Debris({ s }: { s: number }) {
  return (
    <g>
      <Rickshaw x={262} y={324} toppled />
      <Wagasa x={150} y={322} fallen color="#2A4A6A" />
      <path d="M196 318h4v1.4h-4ZM202 320h4v1.4h-4Z" fill="#6A4A2A" />
      <path d="M197 319.4v1M199 319.4v1M203 321.4v1M205 321.4v1" stroke={WOOD} strokeWidth={0.6} />
      <path d="M552 322l-4 -6h12l-2 6Z" fill="#8A6A30" transform="rotate(-30 552 320)" />
      {[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={560 + k * 5 + noise(k + 4400) * 4} cy={320 + noise(k + 4410) * 6} r={1.4} fill="#F08A2A" />)}
      {s >= 2 && [0, 1, 2, 3, 4].map((k) => (
        <path key={k} d={`M${num(290 + noise(k + 4420) * 90)} ${num(310 + noise(k + 4430) * 16)}l6 -1l1 4l-6 1Z`} fill={PAPER} opacity={0.85} transform={`rotate(${num(noise(k + 4440) * 60 - 30)} ${num(290 + noise(k + 4420) * 90)} ${num(310 + noise(k + 4430) * 16)})`} />
      ))}
      {s === 1 && (
        <g>
          <Figure x={520} y={316} garb="kimono" hat="bun" flip lean={-12} tone="#2A1E22" trim="#B8786A">
            <path d="M3 -20L9 -24" {...limb} />
          </Figure>
          <Figure x={110} y={320} garb="coat" hat="bare" lean={-14} tone="#1E2230">
            <path d="M3 -21L8 -26M-3 -21L-7 -15" {...limb} />
          </Figure>
        </g>
      )}
    </g>
  )
}

export function Ginza({ s, speed, lure }: { s: number; speed: number; lure?: number }) {
  const def = useDef()
  const calm = lure !== undefined
  const smoke = calm ? 0.1 + lure * 0.08 : SMOKE[s]
  const night = !calm && s === 4
  const fire = !calm && s > 0 && s < 4
  const fallen = (k: number) => !calm && LAMP_ORDER.indexOf(k) < FALLEN[s]
  const edo = night ? '#14121E' : '#2A2030'
  const edoRim = night ? '#4A4A6A' : '#8A6A6A'
  return (
    <svg overflow="hidden">
      <defs>
        <linearGradient id={def.id('ginza-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#0E1222' : '#2A2240'} />
          <stop offset=".45" stopColor={night ? '#22253A' : '#6A4660'} />
          <stop offset=".8" stopColor={night ? '#4A3A48' : '#D8845A'} />
          <stop offset="1" stopColor={night ? '#6A4A48' : '#F2BC7A'} />
        </linearGradient>
        <linearGradient id={def.id('ginza-smoke')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#140E0C" stopOpacity={0.95} />
          <stop offset=".7" stopColor="#3A2A22" stopOpacity={0.5} />
          <stop offset="1" stopColor="#3A2A22" stopOpacity={0} />
        </linearGradient>
        <pattern id={def.id('ginza-brick')} width={12} height={6} patternUnits="userSpaceOnUse">
          <rect width={12} height={6} fill={BRICK} />
          <path d="M0 0.3h12M0 3.3h12M3 0v3M9 3v3" stroke={BRICK_DARK} strokeWidth={0.5} opacity={0.8} />
          <path d="M0.4 1h5M6.4 4h5" stroke="#9A5A40" strokeWidth={0.4} opacity={0.4} />
        </pattern>
        <linearGradient id={def.id('ginza-dusk')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0A060" stopOpacity={0.12} />
          <stop offset=".5" stopColor="#140A10" stopOpacity={0.25} />
          <stop offset="1" stopColor="#140A10" stopOpacity={0.45} />
        </linearGradient>
        <radialGradient id={def.id('ginza-glow')}>
          <stop offset="0" stopColor={GAS} stopOpacity={0.7} />
          <stop offset=".4" stopColor="#F0A040" stopOpacity={0.25} />
          <stop offset="1" stopColor="#F0A040" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('ginza-flame')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFF0B0" />
          <stop offset=".4" stopColor="#FF9A30" />
          <stop offset="1" stopColor="#C0300A" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('ginza-forge')} cy=".8">
          <stop offset="0" stopColor="#FFE8A0" />
          <stop offset=".4" stopColor="#FF8A2A" />
          <stop offset="1" stopColor="#6A1A08" />
        </radialGradient>
        <linearGradient id={def.id('ginza-street')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A4A3C" />
          <stop offset=".3" stopColor="#3E3228" />
          <stop offset="1" stopColor="#1E1814" />
        </linearGradient>
        {/* A névoa do entardecer no pé do horizonte, entre a estação e o quarteirão, que separa os planos. */}
        <linearGradient id={def.id('ginza-haze')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#4A4A6A' : '#F0A880'} stopOpacity={0} />
          <stop offset=".6" stopColor={night ? '#4A4A6A' : '#F0A880'} stopOpacity={0.3} />
          <stop offset="1" stopColor={night ? '#4A4A6A' : '#F0A880'} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('ginza-fire')}>
          <stop offset="0" stopColor="#FF8A30" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FF5A1A" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={def.url('ginza-sky')} />
      {night && Array.from({ length: 30 }, (_, k) => <circle key={k} className="ginza-twinkle" cx={num(noise(k + 3300) * W)} cy={num(noise(k + 3310) * 120)} r={num(0.4 + noise(k + 3320) * 0.7)} fill="#FFF4D8" style={vars({ '--d': `${num(-noise(k + 3330) * 4)}s` })} />)}
      {night && <Moon />}
      {!night && <circle cx={470} cy={HORIZON - 14} r={30} fill="#FFD090" opacity={0.25} />}
      {!night && <circle cx={470} cy={HORIZON - 6} r={9} fill="#FFE0A0" opacity={0.6} />}

      <Layer speed={speed} factor={0.02}>
        <Clouds night={night} />
      </Layer>
      {!night && <Crows scared={!calm} />}

      <Layer speed={speed} factor={0.03}>
        <path d={RIDGES.join('')} fill={night ? '#1E2034' : '#7A5A7A'} opacity={0.55} />
        <path d={FUJI} fill={night ? '#22243A' : '#6A5A78'} opacity={0.8} />
        <path d={FUJI_SNOW} fill={night ? '#8A8EA8' : '#F4E4E0'} opacity={0.85} />
        <path d={`M458 ${HORIZON - 44}L452 ${HORIZON - 28}M470 ${HORIZON - 44}L478 ${HORIZON - 26}`} stroke={night ? '#3A3C52' : '#8A7A98'} strokeWidth={0.6} opacity={0.6} />
      </Layer>
      <rect className="ginza-fade" width={W} height={HORIZON} fill={def.url('ginza-smoke')} style={{ opacity: smoke }} />
      {fire && DRIFT.map(([c, r], k) => <path key={k} className="ginza-drift" d={blob(c, r, r * 0.4, 3860 + k, 0.45)} fill="#1A1210" style={vars({ '--d': `${-k * 4}s`, '--o': num(0.2 + s * 0.12) })} />)}

      <Layer speed={speed} factor={0.07}>
        {EDO_PINES.map((x) => <EdoPine key={x} x={x} tone={edo} />)}
        <Hall tone={edo} rim={edoRim} />
        <Pagoda tone={edo} rim={edoRim} />
        <path d={ROOFS.map(roof).join('')} fill={edo} />
        <path d={ROOFS.map(([x, w, h]) => `M${num(x + w * 0.2)} ${num(HORIZON - h)}H${num(x + w * 0.8)}`).join('')} stroke={edoRim} strokeWidth={0.6} opacity={0.5} />
        {KURA.map((x) => <Kura key={x} x={x} night={night} />)}
        <Yagura ringing={fire} />
      </Layer>

      <Layer speed={speed} factor={0.14}>
        <Tank />
        <Station night={night} />
        <Coaches dark={night} />
        <Loco dark={night} />
        <Canopy night={night} />
        <Signal stop={!calm} />
        <Telegraph />
      </Layer>

      <rect y={HORIZON - 36} width={W} height={56} fill={def.url('ginza-haze')} />

      <Layer speed={speed} factor={0.4}>
        <Workshop s={s} calm={calm} />
        <Block calm={calm} s={s} />
        <CornerPole />
        <Crane calm={calm} />
      </Layer>
      <rect className="ginza-fade" width={W} height={H} fill="#100A14" style={{ opacity: night ? 0.35 : 0.08 + smoke * 0.15 }} />

      <Layer speed={speed} factor={1}>
        <path d={`M-1 ${STREET}H${W + 1}V${H}H-1Z`} fill={def.url('ginza-street')} />
        <Sidewalk />
        <path d={RUTS.map((y) => `M0 ${y}${samples(12).slice(1).map((u, k) => `L${num(u * W)} ${num(y + (noise(k + 3400 + y) - 0.5) * 2)}`).join('')}`).join('')} fill="none" stroke="#120E0A" strokeWidth={1.2} opacity={0.5} />
        {COBBLES.map(([c, r], k) => <path key={k} d={blob(c, r * 1.4, r * 0.6, 3500 + k, 0.5)} fill={k % 3 ? '#4A3E32' : '#6A5A48'} opacity={0.7} />)}
        {PUDDLES.map(([c, r], k) => (
          <g key={k}>
            <path d={blob(c, r, r * 0.14, 3600 + k, 0.4)} fill="#2A2C3A" opacity={0.8} />
            <path className={fire ? 'ginza-flicker' : undefined} d={blob([c[0] + 3, c[1] - 0.5], r * 0.5, r * 0.05, 3610 + k, 0.4)} fill={night ? '#8A8EA8' : fire ? '#FF8A40' : '#F0B070'} opacity={0.5} />
            {fire && <path d={`M${c[0] - r * 0.3} ${c[1]}h${r * 0.2}M${c[0] + r * 0.2} ${c[1] + 0.6}h${r * 0.14}`} stroke="#FFD080" strokeWidth={0.6} opacity={0.6} />}
          </g>
        ))}
        {LITTER.map(([[x, y], turn, tree], k) => (
          <path key={k} d={`M${num(x)} ${num(y)}q1.2 -1.2 2.4 0q-1.2 1.2 -2.4 0Z`} transform={`rotate(${num(turn)} ${num(x + 1.2)} ${num(y)})`}
            fill={shade(TREES[tree][1] === 'momiji' ? '#C8401E' : '#C09040', night ? 0.35 : 0.8 + (k % 3) * 0.1)} />
        ))}
        {TREES.map(([x, kind], k) => <StreetTree key={x} x={x} kind={kind} night={night} seed={4500 + k * 30} />)}
        {LAMPS.map((x, k) => <Lamp key={x} x={x} down={fallen(k)} burning={!night} lit={!(calm && lure === 0 && k === 1)} seed={3700 + k * 30} />)}
        {calm && GARLANDS.map(([a, b], k) => <Garland key={a} from={a} to={b} seed={4200 + k * 30} />)}
        <PostBox knocked={!calm && s >= 2} />
        {calm && <Crowd lure={lure} />}
        {!calm && <Debris s={s} />}
        {fire && s >= 2 && <Brigade target={LAMPS[2]} />}
        {night && <Junsa x={124} y={318} />}
        {night && (
          <g>
            <Yatai x={34} y={300} />
            <Dog x={300} y={322} sniff />
            <Figure x={204} y={314} k={0.9} garb="kimono" hat="mage" tone="#1A1A24" trim="#5A5A6A" flip />
            <Figure x={216} y={316} k={0.8} garb="kimono" hat="bun" tone="#22202A" trim="#6A5A6A" flip />
          </g>
        )}
      </Layer>
      {/* Folhas de outono caindo das árvores: poucas na isca, uma chuva delas quando a luta sacode a rua. */}
      {!night && LEAVES.slice(0, calm ? 4 : 12).map(([[x, y], delay], k) => (
        <path key={k} className="ginza-leaf" d={`M${num(x)} ${num(y)}q1.4 -1.4 2.8 0q-1.4 1.4 -2.8 0Z`} fill={TREES[k % 4][1] === 'momiji' ? '#E0502A' : '#D0A040'}
          style={vars({ '--d': `${num(-delay)}s`, '--dx': `${num(-20 - noise(k + 4030) * 30)}px`, '--dy': `${num(40 + noise(k + 4040) * 20)}px`, '--t': calm ? '6s' : '3s' })} />
      ))}
      {/* O fogo do gás tinge a rua de laranja, mais a cada lampião derrubado. */}
      {fire && <rect className="ginza-fade" y={200} width={W} height={130} fill={def.url('ginza-fire')} style={{ opacity: s * 0.25 }} />}
    </svg>
  )
}
