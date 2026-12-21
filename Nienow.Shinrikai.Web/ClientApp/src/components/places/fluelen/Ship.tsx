import type { CSSProperties, ReactNode } from 'react'
import { blob, noise, num, pt, useDef, type Pt } from '../../battle/art'
import { PALETTE, SHIP_FROM, SHIP_LOOP_S, SHIP_TO, SNOW, type Season } from './layout'

/**
 * Vapor de rodas da frota do lago (como o Uri, de 1901, o mais velho dos cinco que ainda andam), de lado e rumo ao cais
 * de Flüelen.
 *
 * - Casco branco de chapas rebitadas, proa fina com o ornamento dourado e o nome, popa redonda com o espelho de madeira e
 *   o porto de registro (Luzern), o verde do fundo, as escotilhas aneladas, os frisos e a defensa de madeira.
 * - Salão do convés principal: pilastras, caixilhos de madeira envernizada, cortinas presas, as luminárias acesas lá
 *   dentro, as portas e o friso dourado; o salão de cima com as clarabóias e os ventiladores em cogumelo.
 * - Convés de cima: bancos, o toldo listrado da popa (enrolado no inverno), guarda-corpos de balaústres, poucos
 *   passageiros vestidos conforme a estação.
 * - Caixas das rodas com o leque dourado, as aberturas e o escudo de Uri; embaixo, pela boca da caixa, as pás da roda
 *   girando; a ponte de comando atravessada sobre elas, com o telégrafo, a roda do leme, a bitácula, a lanterna verde de
 *   boreste e o comandante.
 * - Chaminé creme de topo preto com os aros, os estais e o apito de latão; o mastro com os estais, a lanterna, a flâmula
 *   e a adriça de sinais; os botes nos turcos; a bandeira de Uri na proa e a suíça na popa.
 * - Na água: o bigode da proa, a espuma das rodas, a esteira e o rastro em V; o reflexo é o próprio barco espelhado,
 *   achatado e quebrado pelas rugas do lago.
 *
 * Coordenadas próprias: linha d'água em y = 0, proa em x = -90 (à esquerda), popa em x = 90. A volta (fl-ship-run)
 * traz o barco da borda direita ao bosque do cais, freando, e ele some na chegada. O barco tem ~1 px por unidade
 * quando está perto: os detalhes são poucos caminhos com muitos trechos, porque esta camada nunca congela.
 *
 * Longe, junto da margem de lá, cruza no sentido contrário a motonave pequena que faz a linha de Isleten.
 */
const vars = (o: Record<string, string | number>) => o as CSSProperties

const dot = (x: number, y: number, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`
const box = (x: number, y: number, w: number, h: number) => `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`
// Fileira de n vãos entre x0 e x1: as pontas de cada um, para janelas, cortinas e reflexos.
const bays = (x0: number, x1: number, n: number, gap = 0.3) => {
  const step = (x1 - x0) / n
  return Array.from({ length: n }, (_, i): [number, number] => [x0 + i * step + (step * gap) / 2, x0 + (i + 1) * step - (step * gap) / 2])
}
const panes = (list: [number, number][], y0: number, y1: number, inset = 0) => list.map(([a, b]) => box(a + inset, y0 + inset, b - a - 2 * inset, y1 - y0 - 2 * inset)).join('')
// Balaústres: traços verticais de passo step, com o corrimão em cima e a travessa do meio.
const rail = (x0: number, x1: number, y: number, h: number, step = 2) =>
  `${Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, i) => `M${num(x0 + i * step)} ${y}v${-h}`).join('')}M${x0} ${y - h}H${x1}M${x0} ${num(y - h / 2)}H${x1}`

/* -------------------------------------------------------------- Estação -------------------------------------------------------------- */

// Toldo da popa: listras azuis na primavera e no outono, vermelhas no verão; no inverno fica enrolado.
const STRIPE = ['#3A6A9A', '#B8322A', '#3A6A9A', '#7A8494']
// Brilho do céu nos vidros, e as luminárias de dentro, mais visíveis na luz baixa do outono e do inverno.
const GLARE = [0.3, 0.4, 0.35, 0.25]
const LAMP = [0.35, 0.15, 0.6, 0.85]
// Roupa dos passageiros: as cores de cada estação (camisas claras no verão, casacos escuros no inverno).
const CLOTHES = [
  ['#5A7AA6', '#E8E0D0', '#8A3A3A', '#6A8A4A', '#D8B060'],
  ['#F2F2EA', '#C83A2A', '#3A7AC8', '#F2D44A', '#E88AA0'],
  ['#8A5A2A', '#3A4A6A', '#C8783A', '#5A6A3A', '#B8B0A0'],
  ['#2A2E3A', '#5A2A2A', '#3A4A5A', '#1E1E22', '#6A5A4A'],
]

/* --------------------------------------------------------------- Casco --------------------------------------------------------------- */

const HULL = 'M-92 -9C-84 -7 -70 -6 -50 -6L60 -6C76 -6 86 -8 92 -11C93 -6 90 -1 84 0L-74 0C-82 -2 -88 -5 -92 -9Z'
const UNDER = 'M-74 0L84 0C82 2 76 3 68 3L-62 3C-68 2 -72 1 -74 0Z'
// Escotilhas do casco, entre o friso e a linha d'água, fora da caixa da roda.
const PORTS = Array.from({ length: 22 }, (_, i) => -70 + i * 7).filter((x) => Math.abs(x) > 19 && x < 80)
// Emendas das chapas: uma a cada 9 unidades, com os rebites em pontilhado; e a fiada horizontal do meio do costado.
const SEAMS = Array.from({ length: 19 }, (_, i) => -76 + i * 9).map((x) => `M${x} -5.6V-0.6`).join('')

function Hull() {
  return (
    <g>
      {/* O verde do fundo e a faixa vermelha da linha de flutuação, que aparece na esteira. */}
      <path d={UNDER} fill="#2E3A36" />
      <path d="M-74 0L84 0C83 1 80 1.4 76 1.4L-68 1.4C-71 1.2 -73 0.6 -74 0Z" fill="#8A2A22" opacity={0.8} />
      <path d={HULL} fill="#F6F6F2" />
      {/* Sombra do costado, que se curva para baixo: mais escuro rente à água. */}
      <path d="M-74 0C-82 -2 -88 -5 -92 -9C-88 -6 -82 -3 -72 -2L80 -2C86 -2 90 -4 92 -6C91 -3 88 -1 84 0Z" fill="#DADAD2" />
      <path d="M-70 -0.4L82 -0.4" stroke="#C8C8C0" strokeWidth={0.6} />
      <path d={SEAMS} stroke="#E2E2DA" strokeWidth={0.35} />
      <path d={SEAMS} stroke="#B8B8B0" strokeWidth={0.4} strokeDasharray="0.1 0.9" strokeLinecap="round" />
      <path d="M-80 -3.2C-60 -2.6 -40 -2.6 -20 -2.6M20 -2.6L60 -2.6C72 -2.8 80 -3.6 86 -4.6" stroke="#B8B8B0" strokeWidth={0.4} strokeDasharray="0.1 0.9" strokeLinecap="round" fill="none" />
      {/* Frisos: o dourado do convés e o marrom da defensa, a defensa de madeira em si. */}
      <path d="M-86 -7.4C-70 -5.6 -50 -5.4 -40 -5.4L62 -5.4C76 -5.6 86 -7.6 90 -9.6" stroke="#C8A24A" strokeWidth={0.9} fill="none" />
      <path d="M-84 -5.2C-70 -3.8 -50 -3.6 -40 -3.6L62 -3.6C76 -3.8 84 -5.4 88 -7.2" stroke="#8A6A3A" strokeWidth={0.7} fill="none" />
      <path d="M-74 -1L84 -1" stroke="#1E2A2A" strokeWidth={1.4} />
      <path d="M-74 -1.6L84 -1.6" stroke="#5A4A3A" strokeWidth={0.4} opacity={0.6} />
      {/* Escotilhas aneladas, com o vidro e o brilho. */}
      <path d={PORTS.map((x) => dot(x, -2.6, 0.75)).join('')} fill="#2E3A44" />
      <path d={PORTS.map((x) => dot(x - 0.25, -2.85, 0.3)).join('')} fill="#C8D8E4" opacity={0.6} />
      <path d={PORTS.map((x) => dot(x, -2.6, 0.9)).join('')} fill="none" stroke="#C8A24A" strokeWidth={0.3} />
      <path d={PORTS.map((x) => `M${x - 0.9} -1.6h1.8`).join('')} stroke="#9A9A92" strokeWidth={0.2} />

      {/* Proa: o ornamento dourado em volutas, o nome, o escovém, a âncora e o gurupés curto. */}
      <path d="M-90 -8.6C-88 -7.6 -86 -8.4 -85 -7.4C-84 -6.4 -86 -5.6 -87 -6.4M-88.6 -7.8C-87.6 -6.2 -85.4 -5 -83 -5.6" stroke="#C8A24A" strokeWidth={0.45} fill="none" />
      <path d={dot(-86.4, -7.2, 0.4)} fill="#E8C060" />
      <text x="-78" y="-6.6" fontSize="2.6" fontFamily="Georgia, serif" fill="#C8A24A" fontWeight="bold" fontStyle="italic">Uri</text>
      <path d={dot(-84, -5.4, 0.9)} fill="#3A3A3A" />
      <path d="M-84 -4.6v2.6M-85.4 -2.6q1.4 1.4 2.8 0M-84.6 -4h1.2" stroke="#3A3A3A" strokeWidth={0.4} fill="none" />
      <path d="M-84 -4.4c-1 1 -2 2.4 -2.6 4" stroke="#5A5A5A" strokeWidth={0.25} strokeDasharray="0.4 0.25" fill="none" />
      <path d="M-91 -9.2l-4 -1.6" stroke="#8A6A3A" strokeWidth={0.8} />
      <path d="M-95 -10.8l4.4 4" stroke="#9A9890" strokeWidth={0.25} />

      {/* Popa redonda: o espelho de madeira, o nome e o porto de registro, o leme e as luzes. */}
      <path d="M82 -9.6C86 -9.8 89 -10.4 91 -11C91.4 -8 90 -5 86 -4C84 -6 83 -8 82 -9.6Z" fill="#E8E4D8" />
      <path d="M83.4 -9.2C86 -9.4 88.6 -9.8 90.4 -10.4C90.6 -8.4 89.6 -6.4 86.8 -5.4C85.4 -6.6 84.2 -8 83.4 -9.2Z" fill="#9A6A3A" />
      <text x="85.2" y="-7.8" fontSize="1.2" fontFamily="Georgia, serif" fill="#E8C060" fontStyle="italic">Uri</text>
      <text x="85" y="-6.3" fontSize="0.8" fontFamily="Georgia, serif" fill="#E8C060">LUZERN</text>
      <path d="M86 0l3 -0.4l0.6 2.6l-3.2 0.4Z" fill="#2E3A36" />
      <path d="M84 -8h5" stroke="#8A6A3A" strokeWidth={0.5} />
    </g>
  )
}

/* ------------------------------------------------------------ Convés principal ------------------------------------------------------------ */

const MAIN = [...bays(-62, -18, 7), ...bays(18, 72, 8)]
// Cortinas: dois panos presos dos lados de cada janela, com a dobra e a abraçadeira.
const CURTAINS = MAIN.map(([a, b]) => `M${num(a)} -14.6h1.4l-0.6 5.4h-0.8ZM${num(b)} -14.6h-1.4l0.6 5.4h0.8Z`).join('')
const TIEBACKS = MAIN.map(([a, b]) => `M${num(a + 0.1)} -11.6h1.1M${num(b - 1.2)} -11.6h1.1`).join('')
// Luminárias do teto do salão, uma por janela, vistas por dentro do vidro.
const LAMPS = MAIN.map(([a, b]) => dot((a + b) / 2, -13.6, 0.5)).join('')
// Pilastras entre as janelas e o friso de folhas do alto.
const PILASTERS = MAIN.map(([, b], i) => (i === 6 || i === 14 ? '' : box(b + 0.1, -16, 0.8, 9.6))).join('')
const DINERS = MAIN.filter((_, i) => noise(i + 9800) < 0.5)
const GARLAND = Array.from({ length: 34 }, (_, i) => -62 + i * 4).filter((x) => Math.abs(x) > 18).map((x) => `M${x} -16.4q1 0.8 2 0q1 0.8 2 0`).join('')

function Saloon({ s }: { s: Season }) {
  return (
    <g>
      {/* Convés de proa aberto: guarda-corpo, cabrestante, os cabeços e as espias enroladas. */}
      <path d={rail(-86, -64, -8.4, 3.2, 1.6)} stroke="#E2E2DA" strokeWidth={0.4} fill="none" />
      <path d="M-74 -8.4h3v-1.6h-3Z" fill="#3A3C3E" />
      <path d="M-73 -10h1v-1h-1Z" fill="#C8A24A" />
      <path d="M-82 -8.4v-1.2h1v1.2ZM-67 -8.4v-1.2h1v1.2Z" fill="#2E3032" />
      <path d={dot(-79, -8.9, 0.9) + dot(-79, -8.9, 0.5)} fill="none" stroke="#B89A6A" strokeWidth={0.3} />

      {/* Salão: painéis brancos, o rodapé e o friso dourado, as pilastras e o friso de folhas. */}
      <path d="M-64 -6V-17H74V-6Z" fill="#FAFAF6" />
      <path d="M-64 -7.4H74" stroke="#C8A24A" strokeWidth={0.4} />
      <path d="M-64 -6.6H74" stroke="#D8D4C8" strokeWidth={0.5} />
      <path d={PILASTERS} fill="#EDEAE0" />
      <path d={GARLAND} stroke="#C8A24A" strokeWidth={0.25} fill="none" opacity={0.8} />
      {/* Janelas: o caixilho de madeira, o vidro, a luz de dentro, a travessa, as cortinas e o brilho do céu. */}
      <path d={panes(MAIN, -15.4, -8.4)} fill="#6A4A30" />
      <path d={panes(MAIN, -15.4, -8.4, 0.4)} fill="#2E3E4A" opacity={0.85} />
      <path d={LAMPS} fill="#FFE6A8" opacity={LAMP[s]} />
      <path d={MAIN.map(([a, b]) => dot((a + b) / 2, -13.6, 1.6)).join('')} fill="#FFD88A" opacity={LAMP[s] * 0.3} />
      {/* Quem janta no salão: a toalha branca e as cabeças contra a luz, em metade das mesas. */}
      <path d={DINERS.map(([a, b]) => `M${num(a + 0.8)} -10.4H${num(b - 0.8)}`).join('')} stroke="#F4F0E4" strokeWidth={0.6} opacity={0.8} />
      <path d={DINERS.map(([a, b]) => dot(a + (b - a) * 0.3, -11.8, 0.7) + dot(a + (b - a) * 0.7, -11.6, 0.7)).join('')} fill="#2A2228" opacity={0.55} />
      <path d={MAIN.map(([a, b]) => `M${num((a + b) / 2)} -15.4v7`).join('')} stroke="#6A4A30" strokeWidth={0.5} />
      <path d={MAIN.map(([a, b]) => `M${num(a)} -12.6H${num(b)}`).join('')} stroke="#6A4A30" strokeWidth={0.4} />
      <path d={CURTAINS} fill={s === 3 ? '#C89A6A' : '#F0E2C0'} opacity={0.85} />
      <path d={TIEBACKS} stroke="#C8A24A" strokeWidth={0.3} />
      <path d={MAIN.map(([a]) => `M${num(a + 1.6)} -14.4l2 0l-3 5h-1.2Z`).join('')} fill="#FFFFFF" opacity={GLARE[s]} />
      <path d={MAIN.map(([a, b]) => `M${num(a - 0.4)} -8h${num(b - a + 0.8)}`).join('')} stroke="#C8A24A" strokeWidth={0.3} />
      {/* Portas do salão na meia-nau, dos dois lados da caixa da roda, com a bandeira de vidro e a maçaneta. */}
      <path d="M-18 -6V-15.6H-16V-6ZM16 -6V-15.6H18V-6Z" fill="#7A5434" />
      <path d="M-17.6 -15.2h1.2v2.4h-1.2ZM16.4 -15.2h1.2v2.4h-1.2Z" fill="#2E3E4A" />
      <path d={dot(-16.4, -10.6, 0.2) + dot(16.4, -10.6, 0.2)} fill="#E8C060" />
      {/* Porta da popa e a escotilha de carga da proa. */}
      <path d="M72.4 -6V-15h1.4V-6Z" fill="#7A5434" />
      <path d="M-63.6 -6v-4.4h3v4.4Z" fill="#E2DED2" />
      <path d="M-63.6 -10.4h3" stroke="#C8A24A" strokeWidth={0.25} />
      {/* Cornija do salão, o convés de cima em balanço. */}
      <path d="M-66 -17H76" stroke="#E4E0D6" strokeWidth={1.4} />
      <path d="M-66 -17.8H76" stroke="#C8A24A" strokeWidth={0.3} />
      <path d={Array.from({ length: 36 }, (_, i) => `M${-64 + i * 4} -16.3v0.6`).join('')} stroke="#C8C4B8" strokeWidth={0.5} />
      {s === 3 && <path d="M-86 -8.6H-64" stroke={SNOW} strokeWidth={0.8} opacity={0.9} />}
    </g>
  )
}

/* ------------------------------------------------------------ Convés de cima ------------------------------------------------------------ */

const UPPER = bays(-32, 54, 11)
// Clarabóias do salão de cima: os caixilhos em telhado de duas águas, sobre a cobertura.
const SKYLIGHTS = [-26, -4, 22, 44].map((x) => `M${x} -25.4l1 -1.8h6l1 1.8Z`).join('')
// Bancos de ripas do convés aberto, entre a ponte e o toldo e na proa do convés de cima.
const BENCHES = [-46, -40, 24, 30, 62, 70, 78].map((x) => `M${x} ${x > 56 ? -17 : x > 0 ? -25 : -17}h4v-1.4h-4ZM${x} ${num((x > 56 ? -17 : x > 0 ? -25 : -17) - 1.4)}v-1.8`).join('')

type Person = { x: number; y: number; k: number; hat: number; sit: boolean; face: number }
// Poucos e espaçados: debaixo do toldo, no convés de cima perto da proa e encostados na amurada.
const DECK: Person[] = [-44, -38, -30, -21, 26, 31, 44, 62, 68, 76, 82].map((x, i) => ({
  x: x + noise(i + 9900) * 3,
  y: x > 56 ? -17 : x > 0 ? -25 : -17,
  k: i % 5,
  hat: noise(i + 9910),
  sit: noise(i + 9920) < 0.4,
  face: noise(i + 9930) < 0.5 ? -1 : 1,
}))
const BOW_FOLK: Person[] = [-80, -76, -58].map((x, i) => ({ x, y: -8.4, k: (i + 2) % 5, hat: noise(i + 9940), sit: false, face: -1 }))

/*
 * Passageiro de perfil, com tronco, cabeça, braço e, conforme a estação, chapéu de palha, boné, gorro com o cachecol;
 * sentado fica mais baixo. Tudo pequeno: a cabeça tem raio 1.
 */
function Passenger({ p, s }: { p: Person; s: Season }) {
  const h = p.sit ? 2.6 : 3.6
  const top = p.y - h
  const coat = CLOTHES[s][p.k]
  return (
    <g>
      <path d={`M${num(p.x - 1.3)} ${p.y}v${-h}q1.3 -0.8 2.6 0v${h}Z`} fill={coat} />
      {s === 3 && <path d={`M${num(p.x - 1.3)} ${p.y}v-1.2h2.6v1.2Z`} fill={coat} opacity={0.8} />}
      <path d={`M${num(p.x + p.face * 0.9)} ${num(top + 0.6)}l${num(p.face * 0.9)} 1.6`} stroke={coat} strokeWidth={0.7} strokeLinecap="round" />
      <path d={dot(p.x, top - 1.2, 1)} fill="#E8C4A0" />
      <path d={`M${num(p.x - p.face * 0.9)} ${num(top - 1.8)}q${num(p.face * 0.6)} -0.8 ${num(p.face * 1.6)} -0.2`} stroke="#5A3A22" strokeWidth={0.5} fill="none" />
      {s === 1 && p.hat < 0.45 && <path d={`M${num(p.x - 1.8)} ${num(top - 1.9)}h3.6M${num(p.x - 0.9)} ${num(top - 1.9)}v-0.9h1.8v0.9`} stroke="#F2E2B0" strokeWidth={0.6} />}
      {s !== 1 && s !== 3 && p.hat < 0.3 && <path d={`M${num(p.x - 1)} ${num(top - 1.8)}h2.2q-0.2 -1 -1.1 -1q-0.9 0 -1.1 1Z`} fill="#3A3A3E" />}
      {s === 3 && (
        <g>
          <path d={`M${num(p.x - 1)} ${num(top - 1.6)}q1 -1.6 2 0Z`} fill={p.hat < 0.5 ? '#C83A2A' : '#3A4A6A'} />
          <path d={`M${num(p.x - 1.1)} ${num(top + 0.2)}h2.2`} stroke={p.hat < 0.5 ? '#E8E0D0' : '#C8A24A'} strokeWidth={0.6} />
        </g>
      )}
    </g>
  )
}

function UpperDeck({ s }: { s: Season }) {
  const winter = s === 3
  const awning = winter ? '#D8DCE2' : '#F2EEE4'
  return (
    <g>
      {/* Salão de cima: o corpo, as janelas com caixilho e brilho, a cobertura com a borda. */}
      <path d="M-34 -17V-25H56V-17Z" fill="#F6F6F0" />
      <path d="M-34 -18H56" stroke="#D8D4C8" strokeWidth={0.4} />
      <path d={panes(UPPER, -23.6, -18.6)} fill="#3A4A56" opacity={0.85} />
      <path d={UPPER.map(([a, b]) => `M${num(a)} -21.4H${num(b)}`).join('')} stroke="#E8E6E0" strokeWidth={0.4} />
      <path d={UPPER.map(([a]) => `M${num(a + 0.6)} -23.2l1.6 0l-2 4.2h-1Z`).join('')} fill="#FFFFFF" opacity={GLARE[s]} />
      <path d={UPPER.map(([a, b]) => dot((a + b) / 2, -22.6, 0.35)).join('')} fill="#FFE6A8" opacity={LAMP[s]} />
      <path d="M-36 -25.4H58" stroke="#D8D4C8" strokeWidth={1} />
      {winter && <path d="M-36 -26.2H58" stroke={SNOW} strokeWidth={0.9} />}
      <path d={SKYLIGHTS} fill="#E0DCD0" />
      <path d={SKYLIGHTS} fill="none" stroke="#8A6A3A" strokeWidth={0.25} />
      {winter && <path d={[-26, -4, 22, 44].map((x) => `M${x + 1} -27.2h6`).join('')} stroke={SNOW} strokeWidth={0.6} />}
      {/* Ventiladores em cogumelo e as bocas em trombeta, latão por dentro. */}
      <path d="M-14 -25.4v-1.6h1.4v1.6ZM36 -25.4v-1.6h1.4v1.6Z" fill="#E8E4DA" />
      <path d={dot(-13.3, -27.4, 1.1) + dot(36.7, -27.4, 1.1)} fill="#C8A24A" />
      <path d="M-6 -25.4v-2.4q0 -1.2 1.4 -1.2M12 -25.4v-2.4q0 -1.2 -1.4 -1.2" stroke="#E8E4DA" strokeWidth={0.9} fill="none" />
      <path d="M-4.8 -29.6v1.6M10.8 -29.6v1.6" stroke="#B8902E" strokeWidth={0.6} />

      {/* Guarda-corpos do convés de cima, do convés aberto da popa e a escada entre eles. */}
      <path d={rail(-48, -34, -17, 3.2)} stroke="#D8D8D0" strokeWidth={0.4} fill="none" />
      <path d={rail(-36, 56, -25, 3.2)} stroke="#D0D0C8" strokeWidth={0.4} fill="none" />
      <path d={rail(56, 88, -17, 3, 2)} stroke="#D8D8D0" strokeWidth={0.4} fill="none" />
      <path d="M52 -17l4 -8M54 -17l4 -8" stroke="#B8B4A8" strokeWidth={0.4} />
      <path d="M52.6 -18.6h1.8M53.4 -20.2h1.8M54.2 -21.8h1.8M55 -23.4h1.8" stroke="#B8B4A8" strokeWidth={0.3} />
      <path d={BENCHES} stroke="#8A6A3A" strokeWidth={0.4} fill="#A87A4A" />

      {/* Botes salva-vidas nos turcos: o casco, a capa amarrada, o friso e os cabos dos turcos. */}
      {[-30, 40].map((x) => (
        <g key={x}>
          <path d={`M${x - 1} -25.4v-6.6q0 -1 1.4 -1M${x + 15} -25.4v-6.6q0 -1 -1.4 -1`} stroke="#B8B8B0" strokeWidth={0.6} fill="none" />
          <path d={`M${x + 0.4} -33v1.8M${x + 13.6} -33v1.8`} stroke="#8A8A86" strokeWidth={0.25} />
          <path d={`M${x} -30.6q7 3.4 14 0l-0.8 -1.6h-12.4Z`} fill="#F4F4F0" />
          <path d={`M${x + 0.8} -32.2h12.4q-6.2 -1.8 -12.4 0Z`} fill={winter ? SNOW : '#C8783A'} />
          <path d={`M${x + 3} -32.6v1.4M${x + 7} -32.8v1.6M${x + 11} -32.6v1.4`} stroke={winter ? '#C6D2E2' : '#8A4A22'} strokeWidth={0.25} />
          <path d={`M${x + 1} -30.6q6 2.4 12 0`} stroke="#C8A24A" strokeWidth={0.3} fill="none" />
          <text x={x + 4.6} y={-29.4} fontSize="0.9" fontFamily="Georgia, serif" fill="#2A3A5A">URI</text>
        </g>
      ))}
      {/* Boias salva-vidas penduradas na borda do convés de cima. */}
      <path d={dot(-24, -19.4, 1.2) + dot(52, -19.4, 1.2) + dot(76, -14.6, 1.1)} fill="none" stroke="#E2601A" strokeWidth={0.7} />
      <path d="M-25.2 -19.4h0.5M-23.3 -19.4h0.5M50.8 -19.4h0.5M52.7 -19.4h0.5" stroke="#FFFFFF" strokeWidth={0.7} />

      {/* Toldo da popa, listrado, nos seus pés; no inverno, só a armação e a lona enrolada. */}
      {winter ? (
        <g>
          <path d="M58 -28.6h30" stroke="#9A9890" strokeWidth={0.4} />
          <path d="M58 -29.2h30v1.2h-30Z" fill="#C8C2B4" />
          <path d="M58 -29.6h30" stroke={SNOW} strokeWidth={0.6} />
        </g>
      ) : (
        <g>
          <path d="M58 -25h30v-1.6l-2 -2h-26l-2 2Z" fill={awning} />
          <path d={Array.from({ length: 7 }, (_, i) => `M${60 + i * 4} -26.6h2v-2h-2Z`).join('')} fill={STRIPE[s]} opacity={0.75} />
          <path d="M58 -25q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 2 0" stroke={awning} strokeWidth={0.6} fill="none" />
          <path d="M58 -25q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 4 0q2 1.2 2 0" stroke={STRIPE[s]} strokeWidth={0.25} fill="none" opacity={0.6} transform="translate(0 0.5)" />
          <path d="M60 -24.6h26v1.4h-26Z" fill="#1A2A3A" opacity={0.12} />
        </g>
      )}
      <path d="M60 -25V-17M86 -25V-17M73 -25V-17" stroke="#C8C8C0" strokeWidth={0.6} />
      {[...DECK, ...BOW_FOLK].map((p, i) => <Passenger key={i} p={p} s={s} />)}
    </g>
  )
}

/* ------------------------------------------------------------ Caixa da roda ------------------------------------------------------------ */

// Leque de ripas da caixa e as aberturas em arco, por onde a roda respira.
const FAN = Array.from({ length: 15 }, (_, i) => {
  const a = Math.PI + (i / 14) * Math.PI
  return `M${num(Math.cos(a) * 6.5)} ${num(-6 + Math.sin(a) * 6.5)}L${num(Math.cos(a) * 14.6)} ${num(-6 + Math.sin(a) * 14.6)}`
}).join('')
const VENTS = Array.from({ length: 9 }, (_, i) => {
  const a = Math.PI * 1.08 + (i / 8) * Math.PI * 0.84
  return `M${num(Math.cos(a) * 10)} ${num(-6 + Math.sin(a) * 10)}L${num(Math.cos(a) * 12.4)} ${num(-6 + Math.sin(a) * 12.4)}`
}).join('')
// Contas douradas no arco de fora.
const BEADS = Array.from({ length: 19 }, (_, i) => {
  const a = Math.PI + (i / 18) * Math.PI
  return dot(Math.cos(a) * 16.5, -6 + Math.sin(a) * 16.5, 0.28)
}).join('')
/*
 * Roda de pás fixas, vista de lado: o aro, os raios e as pás de madeira. Só a parte de baixo aparece, pela boca da
 * caixa, entre a borda e a água; o recorte é estático e a roda gira dentro dele.
 */
const WHEEL_R = 13
const SPOKES = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2
  return `M0 0L${num(Math.cos(a) * WHEEL_R)} ${num(Math.sin(a) * WHEEL_R)}`
}).join('')
const PADDLES = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return `M${num(c * (WHEEL_R - 3.4) - s * 0.7)} ${num(s * (WHEEL_R - 3.4) + c * 0.7)}L${num(c * (WHEEL_R + 0.6) - s * 0.7)} ${num(s * (WHEEL_R + 0.6) + c * 0.7)}L${num(c * (WHEEL_R + 0.6) + s * 0.7)} ${num(s * (WHEEL_R + 0.6) - c * 0.7)}L${num(c * (WHEEL_R - 3.4) + s * 0.7)} ${num(s * (WHEEL_R - 3.4) - c * 0.7)}Z`
}).join('')

function Wheel() {
  const def = useDef()
  return (
    <g>
      <clipPath id={def.id('fl-ship-wheel')}>
        <path d="M-15 -6.4H15V1H-15Z" />
      </clipPath>
      <path d="M-15 -6.4H15V0H-15Z" fill="#3A4446" />
      <g clipPath={def.url('fl-ship-wheel')}>
        <g transform="translate(0 -6)">
          <g className="fl-ship-wheel">
            <circle r={WHEEL_R} fill="none" stroke="#3A3E40" strokeWidth={0.8} />
            <circle r={WHEEL_R - 4} fill="none" stroke="#3A3E40" strokeWidth={0.5} />
            <path d={SPOKES} stroke="#4A4E50" strokeWidth={0.5} />
            <path d={PADDLES} fill="#6A4A30" />
            <circle r="1.6" fill="#4A4E50" />
          </g>
        </g>
      </g>
      {/* Água levantada pelas pás, presa à boca da caixa. */}
      <path d="M-14 -1.6q3.5 -2.2 7 0q3.5 -2.2 7 0q3.5 -2.2 7 0q3.5 -2.2 7 0V0H-14Z" fill="#E8F4F4" opacity={0.7} className="fl-ship-churn" />
    </g>
  )
}

function PaddleBox({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d="M-17 -6A17 17 0 0 1 17 -6Z" fill="#EAE6DA" />
      <path d="M-16 -6A16 16 0 0 1 16 -6Z" fill="#F4F2EC" />
      <path d="M-16 -6A16 16 0 0 1 16 -6M-17 -6A17 17 0 0 1 17 -6" stroke="#C8A24A" strokeWidth={0.8} fill="none" />
      <path d={BEADS} fill="#E8C060" />
      {/* O nome em arco, por dentro do friso, acima do leque. */}
      <path id={def.id('fl-ship-arc')} d="M-14.4 -6A14.4 14.4 0 0 1 14.4 -6" fill="none" />
      <text fontSize="1.3" fontFamily="Georgia, serif" fontWeight="bold" fill="#8A6A2A" letterSpacing="0.4">
        <textPath href={`#${def.id('fl-ship-arc')}`} startOffset="50%" textAnchor="middle">· URI ·</textPath>
      </text>
      <path d={FAN} stroke="#C8A24A" strokeWidth={0.6} />
      <path d={VENTS} stroke="#3A3E44" strokeWidth={1.1} />
      <path d={VENTS} stroke="#5A5E64" strokeWidth={0.3} transform="translate(-0.3 -0.3)" />
      {/* Sol nascente dourado no meio, com o escudo de Uri (o touro preto com a argola vermelha no focinho). */}
      <path d="M-6.5 -6a6.5 6.5 0 0 1 13 0Z" fill="#C8A24A" />
      <path d="M-4.6 -6a4.6 4.6 0 0 1 9.2 0Z" fill="#E8C060" />
      <path d="M-1.8 -10.8h3.6v2.6q0 1.6 -1.8 2.2q-1.8 -0.6 -1.8 -2.2Z" fill="#F2C81E" />
      <path d="M-1.8 -10.8h3.6v2.6q0 1.6 -1.8 2.2q-1.8 -0.6 -1.8 -2.2Z" fill="none" stroke="#8A6A2A" strokeWidth={0.2} />
      <path d={dot(0, -9, 0.8)} fill="#1A1A1A" />
      <path d="M-0.8 -9.6l-0.5 -0.6M0.8 -9.6l0.5 -0.6" stroke="#1A1A1A" strokeWidth={0.3} />
      <path d="M0 -8.2v0.4" stroke="#C02A2A" strokeWidth={0.4} />
      {/* Saia da caixa até a borda do casco, com a fileira de rebites. */}
      <path d="M-17 -6h34" stroke="#C8A24A" strokeWidth={0.5} />
      <path d="M-15 -6.8h30" stroke="#C0BCB0" strokeWidth={0.35} strokeDasharray="0.1 1" strokeLinecap="round" />
      {s === 3 && <path d="M-16.6 -7A16.6 16.6 0 0 1 -6 -21.6" stroke={SNOW} strokeWidth={0.8} fill="none" />}
    </g>
  )
}

/* ------------------------------------------------------------- Ponte e mastros ------------------------------------------------------------- */

function Bridge({ s }: { s: Season }) {
  return (
    <g>
      {/* Ponte de comando atravessada sobre as caixas: o piso, o guarda-corpo, a lona de abrigo da frente. */}
      <path d="M-20 -25.4h40v-1.2h-40Z" fill="#E6E2D6" />
      <path d={rail(-20, 20, -26.6, 2.6, 2.5)} stroke="#D0D0C8" strokeWidth={0.4} fill="none" />
      <path d="M-20 -26.6h9v-2.2h-9Z" fill={s === 3 ? '#D0D4DA' : '#E8E2CC'} opacity={0.9} />
      <path d="M-20 -28.8h9" stroke="#8A6A3A" strokeWidth={0.3} />
      {/* Telégrafo da casa de máquinas: a coluna, o mostrador de latão e a alavanca. */}
      <path d="M-14 -26.6v-2.4h1.4v2.4Z" fill="#8A6A3A" />
      <path d={dot(-13.3, -29.6, 0.9)} fill="#C8A24A" />
      <path d={dot(-13.3, -29.6, 0.55)} fill="#F4EED8" />
      <path d="M-13.3 -29.6l0.5 -0.5" stroke="#3A2A1A" strokeWidth={0.2} />
      {/* Roda do leme na coluna e a bitácula com a agulha. */}
      <path d="M2 -26.6v-2.6" stroke="#6A4A30" strokeWidth={0.5} />
      <path d={dot(2, -30, 1.5)} fill="none" stroke="#7A5434" strokeWidth={0.4} />
      <path d="M0.4 -30h3.2M2 -31.6v3.2M0.9 -31.1l2.2 2.2M3.1 -31.1l-2.2 2.2" stroke="#7A5434" strokeWidth={0.2} />
      <path d="M6 -26.6v-1.6h1.4v1.6Z" fill="#7A5434" />
      <path d="M5.8 -28.2a0.9 0.9 0 0 1 1.8 0Z" fill="#C8A24A" />
      {/* O comandante de quepe branco e túnica azul, de binóculo. */}
      <path d="M-9.4 -26.6v-4.2h2.6v4.2Z" fill="#1E2A44" />
      <path d="M-9.4 -28.4h2.6" stroke="#C8A24A" strokeWidth={0.2} />
      <path d={dot(-8.1, -32, 1.1)} fill="#E8C4A0" />
      <path d="M-9.6 -33h3l-0.4 -1h-2.2Z" fill="#F6F6F2" />
      <path d="M-9.8 -33h3.4" stroke="#1A1A1A" strokeWidth={0.4} />
      <path d="M-7 -32.2h1.2v0.8h-1.2Z" fill="#1A1A1A" />
      <path d="M-7.2 -30.4l1 -1.2" stroke="#1E2A44" strokeWidth={0.6} />
      {/* O timoneiro na roda. */}
      <path d="M3.4 -26.6v-3.8h2.2v3.8Z" fill="#2A3A5A" />
      <path d={dot(4.5, -31.6, 1)} fill="#E8C4A0" />
      <path d="M3.5 -32.4h2q-0.2 -0.9 -1 -0.9q-0.8 0 -1 0.9Z" fill="#1E2A44" />
      {/* Lanterna verde de boreste no anteparo sobre a caixa. */}
      <path d="M14 -26.6v-2.4h2.2v2.4Z" fill="#2E5A34" />
      <path d={dot(15.1, -27.8, 0.6)} fill="#5AE88A" opacity={0.85} />
    </g>
  )
}

// Pano tremulando a partir do pau: as bordas de cima e de baixo em onda.
const cloth = (w: number, h: number, a = 0.7) => `M0 0q${num(w / 4)} ${-a} ${num(w / 2)} 0t${num(w / 2)} 0v${h}q${num(-w / 4)} ${a} ${num(-w / 2)} 0t${num(-w / 2)} 0Z`

/*
 * Bandeira presa ao pau em `at`, voando para trás (à direita, com o vento do andar do barco). Duas animações somadas:
 * o pano encolhe e estica (fl-ship-flag) e a onda corre por ele (fl-ship-ripple); as dobras escuras e a clara vão junto.
 */
function Flag({ at, w, h, fill, delay = 0, children }: { at: Pt; w: number; h: number; fill: string; delay?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <g className="fl-ship-flag" style={vars({ transformOrigin: '0 0', animationDelay: `${delay}s` })}>
        <g className="fl-ship-ripple" style={vars({ transformOrigin: '0 0', animationDelay: `${delay - 0.3}s` })}>
          <path d={cloth(w, h)} fill={fill} />
          {children}
          <path d={`M${num(w * 0.25)} 0.3v${num(h - 0.6)}M${num(w * 0.75)} 0.3v${num(h - 0.6)}`} stroke="#000000" strokeWidth={num(w * 0.1)} opacity={0.14} />
          <path d={`M${num(w * 0.5)} 0.3v${num(h - 0.6)}`} stroke="#FFFFFF" strokeWidth={num(w * 0.08)} opacity={0.18} />
        </g>
      </g>
    </g>
  )
}

function Funnel({ s }: { s: Season }) {
  return (
    <g>
      {/* Estais da chaminé, presos ao convés de cima. */}
      <path d="M-0.6 -46L-12 -25.4M7.6 -46L18 -25.4M-0.4 -42L-6 -25.4M7.4 -42L12 -25.4" stroke="#9A9890" strokeWidth={0.25} />
      {/* Chaminé creme, um pouco inclinada, com o lado aceso, a sombra, os aros e o topo preto. */}
      <path d="M-3 -25L-1 -52H8L7 -25Z" fill="#EAD8A8" />
      <path d="M-3 -25L-1 -52H1.6L0 -25Z" fill="#F6EACA" />
      <path d="M5.6 -25L6.8 -52H8L7 -25Z" fill="#C8B07A" />
      <path d="M-1.2 -48L-1 -52H8L7.8 -48Z" fill="#1A1A1A" />
      <path d="M-1.4 -52.4H8.2" stroke="#2A2A2A" strokeWidth={0.8} />
      <path d="M-1.6 -38H7.6M-1.4 -36.8H7.5M-2.4 -30H7.2M-1 -44H7.8" stroke="#C8B07A" strokeWidth={0.5} />
      <path d="M-2.6 -27l-4 2M7 -27l4 2" stroke="#9A9890" strokeWidth={0.3} />
      {/* Cano do vapor de escape colado à chaminé e o apito de latão. */}
      <path d="M8.4 -25V-46" stroke="#B8A27A" strokeWidth={0.7} />
      <path d="M9 -40v-5M8.4 -45h1.2v-1.6h-1.2Z" stroke="#C8A24A" strokeWidth={0.7} fill="#C8A24A" />
      <path d="M8.6 -46.8h0.8" stroke="#E8C060" strokeWidth={0.3} />
      {s === 3 && <path d="M-1.4 -52.8H8.2" stroke={SNOW} strokeWidth={0.4} opacity={0.6} />}
      {/* Mastro: a verga, os estais, a lanterna branca de tope e a adriça de sinais com as bandeirolas. */}
      <path d="M-70 -17V-47" stroke="#8A6A3A" strokeWidth={0.8} />
      <path d="M-73 -42h6" stroke="#8A6A3A" strokeWidth={0.5} />
      <path d="M-70 -44L-90 -10M-70 -44L-40 -25.4M-70 -40L-64 -17M-70 -40L-76 -17M-70 -36h-4M-70 -36h4" stroke="#8A8A86" strokeWidth={0.35} />
      <path d="M-71 -36.4h2v1.4h-2Z" fill="#E8E4C8" />
      <path d="M-71 -36.4h2" stroke="#3A3A3A" strokeWidth={0.2} />
      <path d="M-73 -42L-88 -24" stroke="#9A9890" strokeWidth={0.2} />
      <path d={Array.from({ length: 5 }, (_, i) => {
        const [x, y] = [-74.4 - i * 2.6, -40.4 + i * 3.1]
        return `M${num(x)} ${num(y)}l-1.2 0.6l1.2 0.6Z`
      }).join('')} fill="#D52B1E" />
      <path d={Array.from({ length: 5 }, (_, i) => `M${num(-73.2 - i * 2.6 - 1.3)} ${num(-39.8 + i * 3.1 + 1.6)}l-1.2 0.6l1.2 0.6Z`).join('')} fill="#2A4A8A" />
      <g className="fl-ship-flag" style={vars({ transformOrigin: '-70px -47px', animationDuration: '0.5s' })}>
        <path d="M-70 -47l12 1.2l-12 1.2Z" fill="#D52B1E" />
        <path d="M-70 -46.4l6 0.6l-6 0.6Z" fill="#FFFFFF" />
      </g>

      {/* Bandeiras: Uri na proa, Suíça na popa, cada uma no seu pau. */}
      <path d="M-88 -9V-24" stroke="#B8B8B4" strokeWidth={0.5} />
      <path d={dot(-88, -24.3, 0.35)} fill="#C8A24A" />
      <Flag at={[-88, -24]} w={6} h={4.4} fill="#F2C81E">
        {/* O touro de Uri: a cabeça preta de frente, os chifres, as orelhas, a língua e a argola vermelha no focinho. */}
        <path d="M2 1.3q1 -0.4 2 0l0.2 1.6q-0.3 1.3 -1.2 1.4q-0.9 -0.1 -1.2 -1.4Z" fill="#1A1A1A" />
        <path d="M2 1.4q-0.8 -0.2 -0.9 -0.9M4 1.4q0.8 -0.2 0.9 -0.9M1.9 2l-0.6 0.3M4.1 2l0.6 0.3" stroke="#1A1A1A" strokeWidth={0.3} fill="none" />
        <path d="M3 3.5v0.5" stroke="#C02A2A" strokeWidth={0.25} />
        <path d={dot(3, 3.9, 0.35)} fill="none" stroke="#C02A2A" strokeWidth={0.18} />
        <path d={dot(2.5, 2.2, 0.12) + dot(3.5, 2.2, 0.12)} fill="#F2C81E" />
      </Flag>
      <path d="M90 -11V-30" stroke="#B8B8B4" strokeWidth={0.5} />
      <path d={dot(90, -30.3, 0.35)} fill="#C8A24A" />
      <Flag at={[90, -30]} w={7} h={7} fill="#D52B1E" delay={-0.4}>
        <path d="M3.5 1.6v3.8M1.6 3.5h3.8" stroke="#FFFFFF" strokeWidth={1.1} />
      </Flag>
    </g>
  )
}

/* ------------------------------------------------------------- Tripulação ------------------------------------------------------------- */

/*
 * A chegada ao cais: o marinheiro da proa com a retinida enrolada na mão, pronto para jogar, e o da popa com a espia;
 * a prancha encostada na frente do salão e as defensas já penduradas no costado, entre as escotilhas.
 */
const FENDERS = [-38.5, 31.5, 66.5]

function Sailor({ x, y, face, s }: { x: number; y: number; face: number; s: Season }) {
  const jersey = s === 3 ? '#1E2A44' : '#2A3E6A'
  return (
    <g>
      <path d={`M${num(x - 0.8)} ${y}v-2.6h0.7v2.6ZM${num(x + 0.1)} ${y}v-2.6h0.7v2.6Z`} fill="#1E2430" />
      <path d={`M${num(x - 1.3)} ${num(y - 2.4)}v-3q1.3 -0.8 2.6 0v3Z`} fill={jersey} />
      <path d={`M${num(x - 1.3)} ${num(y - 4.4)}h2.6M${num(x - 1.3)} ${num(y - 3.6)}h2.6`} stroke="#F2F2EA" strokeWidth={0.25} opacity={0.6} />
      <path d={dot(x, y - 6.6, 1)} fill="#E0B890" />
      <path d={`M${num(x - 1.1)} ${num(y - 7.3)}h2.2q-0.1 -1 -1.1 -1q-1 0 -1.1 1Z`} fill="#F6F6F2" />
      <path d={`M${num(x - 1.1)} ${num(y - 7.3)}h2.2`} stroke="#1A1A1A" strokeWidth={0.3} />
      <path d={`M${num(x + face * 1)} ${num(y - 5)}l${num(face * 1.4)} 1.2`} stroke={jersey} strokeWidth={0.7} strokeLinecap="round" />
      <path d={dot(x + face * 2.6, y - 3.4, 0.9) + dot(x + face * 2.6, y - 3.4, 0.5)} fill="none" stroke="#C8B080" strokeWidth={0.3} />
      <path d={`M${num(x + face * 2.6)} ${num(y - 2.5)}q${num(face * 0.4)} 1.4 ${num(face * -0.6)} 2.5`} stroke="#C8B080" strokeWidth={0.25} fill="none" />
    </g>
  )
}

function Crew({ s }: { s: Season }) {
  return (
    <g>
      {/* A prancha encostada no anteparo da frente do salão, com as ripas e o corrimão de cabo. */}
      <path d="M-66.4 -8.4l1.4 -7.4h1.2l-1.4 7.4Z" fill="#A87A4A" />
      <path d="M-66 -10.2h1.2M-65.6 -12h1.2M-65.3 -13.8h1.2" stroke="#7A5434" strokeWidth={0.25} />
      <path d="M-67 -8.6l1.5 -7.6" stroke="#E8E4D8" strokeWidth={0.2} />
      {/* Defensas no costado: o cabo e o cilindro de borracha. */}
      <path d={FENDERS.map((x) => `M${x} -5.8v1.4`).join('')} stroke="#C8B080" strokeWidth={0.2} />
      <path d={FENDERS.map((x) => `M${x - 0.5} -4q0 -0.5 0.5 -0.5q0.5 0 0.5 0.5v1.6q0 0.5 -0.5 0.5q-0.5 0 -0.5 -0.5Z`).join('')} fill="#2A3A4A" />
      <path d={FENDERS.map((x) => `M${x - 0.2} -4.2v1.6`).join('')} stroke="#5A6A7A" strokeWidth={0.2} />
      <Sailor x={-68} y={-8.4} face={-1} s={s} />
      <Sailor x={84} y={-17} face={1} s={s} />
    </g>
  )
}

/*
 * Embandeiramento em arco: o cabo vai do pau da proa ao tope do mastro, à chaminé e ao pau da popa, com a barriga de
 * cada lance. Na primavera e no verão leva as bandeirolas de sinais; no outono e no inverno, o cordão de lâmpadas dos
 * passeios de fim de tarde.
 */
const DRESS: Pt[] = [[-88, -24], [-70, -47], [3.5, -52], [90, -30]]
const DRESS_AT = DRESS.slice(1).flatMap(([x1, y1], k) => {
  const [x0, y0] = DRESS[k]
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 3)
  return Array.from({ length: n }, (_, i): Pt => {
    const t = (i + 0.5) / n
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * 2]
  })
})
const DRESS_LINE = DRESS.slice(1).map(([x1, y1], k) => `M${pt(DRESS[k])}Q${num((DRESS[k][0] + x1) / 2)} ${num((DRESS[k][1] + y1) / 2 + 4)} ${x1} ${y1}`).join('')
const SIGNALS = ['#D52B1E', '#F2C81E', '#2A4A8A', '#FFFFFF', '#2A7A3A']
// Floreiras na grade da ponte e da popa: gerânios vermelhos no verão, só a folhagem na primavera, murchos no outono.
const BOXES = [-19, -12, 12, 15, 60, 70, 80].map((x) => ({ x, y: x > 50 ? -20 : -29.2 }))
const BLOOM = [0.3, 1, 0.45, 0]

function Dressing({ s }: { s: Season }) {
  const lights = s > 1
  return (
    <g>
      <path d={DRESS_LINE} stroke="#8A8A86" strokeWidth={0.2} fill="none" />
      {lights ? (
        <g>
          <path d={DRESS_AT.map(([x, y]) => dot(x, y + 0.4, 0.35)).join('')} fill="#FFE6A8" />
          <path d={DRESS_AT.map(([x, y]) => dot(x, y + 0.4, 1)).join('')} fill="#FFD88A" opacity={LAMP[s] * 0.3} />
        </g>
      ) : (
        DRESS_AT.map(([x, y], i) => <path key={i} d={`M${num(x - 0.7)} ${num(y)}h1.4l-0.7 1.8Z`} fill={SIGNALS[i % 5]} />)
      )}
      {s < 3 && BOXES.map((b) => (
        <g key={b.x}>
          <path d={box(b.x, b.y, 3, 0.9)} fill="#7A5434" />
          <path d={[0.4, 1.2, 2, 2.7].map((k) => dot(b.x + k, b.y - 0.3, 0.5)).join('')} fill={s === 2 ? '#7A7A3A' : '#3A7A2A'} />
          <path d={[0.7, 1.6, 2.4].map((k) => dot(b.x + k, b.y - 0.8, 0.35)).join('')} fill={s === 2 ? '#A85A3A' : '#E0282A'} opacity={BLOOM[s]} />
        </g>
      ))}
      {s === 3 && <path d={BOXES.map((b) => box(b.x, b.y, 3, 0.9)).join('')} fill="#7A5434" />}
      {s === 3 && <path d={BOXES.map((b) => `M${b.x} ${b.y - 0.2}h3`).join('')} stroke={SNOW} strokeWidth={0.6} />}
    </g>
  )
}

function Body({ s }: { s: Season }) {
  return (
    <g>
      <Hull />
      <Saloon s={s} />
      <UpperDeck s={s} />
      <Funnel s={s} />
      <Wheel />
      <PaddleBox s={s} />
      <Bridge s={s} />
      <Crew s={s} />
      <Dressing s={s} />
      {/* Lanternas de navegação: a branca de tope no mastro e a de popa, acesas na luz baixa. */}
      <path d={dot(-70, -35.7, 1.2) + dot(90.6, -12.2, 1)} fill="#FFF6D8" opacity={LAMP[s] * 0.5} />
      <path d={dot(90.6, -12.2, 0.4)} fill="#FFF6D8" />
    </g>
  )
}

/* --------------------------------------------------------------- Água --------------------------------------------------------------- */

// Fumaça: tufos que saem da chaminé, crescem, sobem e ficam para trás, apagando; cada um com o lado claro e o miolo.
const PUFFS = Array.from({ length: 8 }, (_, i) => ({ lag: i * 0.8, r: 3 + noise(i + 9950) * 2, dx: (noise(i + 9955) - 0.5) * 1.6, seed: 9980 + i * 20 }))
// Esteira: faixas de espuma que saem da roda e ficam para trás, abrindo e apagando.
const WAKE = Array.from({ length: 6 }, (_, i) => ({ lag: i * 0.7, w: 18 + noise(i + 9960) * 10, y: 1.6 + noise(i + 9961) * 2.4 }))
// Ondas do rastro em V: os dois braços, o de cá abrindo para quem olha, o de lá rente ao casco, mais fino.
const V_NEAR = Array.from({ length: 11 }, (_, i) => `M${-60 + i * 28} ${num(2 + i * 1.7)}q6 -1.2 12 0`).join('')
const V_FAR = Array.from({ length: 9 }, (_, i) => `M${-50 + i * 30} ${num(-0.4 - i * 0.25)}q5 -0.6 10 0`).join('')
// Bigode da proa: a onda que a proa levanta, em camadas.
const BOW_WAVE = 'M-93 -2.4C-97 -0.6 -97 2.6 -90 3.6C-84 4.2 -78 3.2 -72 2L-74 0C-80 0.4 -86 -0.6 -93 -2.4Z'
// Quebras do reflexo: as rugas do lago passam por cima da imagem espelhada.
const BREAKS = Array.from({ length: 16 }, (_, i) => `M${num(-90 + noise(i + 9970) * 20)} ${num(2 + i * 1.6)}h${num(140 + noise(i + 9971) * 40)}`).join('')
// Reflexo das janelas acesas: traços que tremem na água embaixo de cada vão do salão.
const GLOWS = MAIN.map(([a, b], i) => `M${num(a)} ${num(2.6 + noise(i + 9990))}h${num(b - a)}M${num(a + 0.6)} ${num(5 + noise(i + 9991) * 1.4)}h${num(b - a - 1.2)}M${num(a + 1.2)} ${num(7.6 + noise(i + 9992) * 2)}h${num(b - a - 2.4)}`).join('')

/*
 * Gaivotas-de-cabeça-preta atrás da popa, uma a uma, cada qual no seu vaivém (fl-ship-gull) e no seu bater de asas. O
 * capuz escuro é a plumagem da primavera e do verão; no outono e no inverno a cabeça é branca com a mancha da orelha.
 */
const GULLS = [
  { x: 104, y: -34, d: 5.2, lag: 0, flap: 0.26 },
  { x: 124, y: -48, d: 6.4, lag: -2.1, flap: 0.31 },
  { x: 146, y: -28, d: 7.1, lag: -4.3, flap: 0.28 },
]

function Gull({ g, s }: { g: (typeof GULLS)[number]; s: Season }) {
  const hood = s < 2
  return (
    <g transform={`translate(${g.x} ${g.y})`}>
      <g className="fl-ship-gull" style={vars({ animationDuration: `${g.d}s`, animationDelay: `${g.lag}s` })}>
        <path d="M-1.6 0q1.2 -0.7 3 -0.2q0.6 0.3 0.4 0.6q-1.6 0.4 -3.4 -0.4Z" fill="#F4F4F0" />
        <path d="M-1.6 0l-0.9 -0.3l0.2 0.6Z" fill="#E4E6E8" />
        <path d={dot(1.6, -0.3, 0.45)} fill={hood ? '#3A2A22' : '#F4F4F0'} />
        {!hood && <path d={dot(1.7, -0.2, 0.13)} fill="#3A3A3A" />}
        <path d="M2 -0.2l0.7 0.15" stroke="#C83A2A" strokeWidth={0.2} />
        <g className="fl-sky-flap" style={vars({ '--flap': -0.5, animationDuration: `${g.flap}s` })}>
          <path d="M-0.2 -0.3q-0.8 -1.4 -3 -2q1.6 0.9 2.2 2.1ZM0.4 -0.3q0.6 -1.8 2.6 -2.6q-1.4 1.2 -1.8 2.6Z" fill="#D8DCE0" />
          <path d="M-3.2 -2.3l0.8 0.3M3 -2.9l-0.7 0.4" stroke="#1A1A1A" strokeWidth={0.35} />
        </g>
      </g>
    </g>
  )
}

/*
 * Motonave da linha de Isleten: casco branco com a faixa azul e o fundo vermelho, o salão envidraçado com os caixilhos e
 * a porta, o convés de cima com balaústres, o toldo e três passageiros, a casa de comando com o mastro, o radar e a
 * chaminé curta do motor; a bandeira suíça na popa. Em coordenadas próprias, proa à direita, linha d'água em 0, ~45 de
 * comprimento.
 */
const LAUNCH_WIN = bays(-15, 7, 8)
const LAUNCH_FOLK = [-13, -7, 1].map((x, i) => ({ x, c: CLOTHES[0][(i * 2) % 5] }))

function LaunchBody({ s }: { s: Season }) {
  return (
    <g>
      <path d="M-19 0L18 0C17 0.8 15 1.2 12 1.2L-16 1.2C-18 1 -19 0.6 -19 0Z" fill="#8A2A22" />
      <path d="M-20 -3L18 -3C22 -3 24 -4 25 -5C24 -2 22 0 18 0L-18 0C-20 -1 -20 -2 -20 -3Z" fill="#F4F4F0" />
      <path d="M-19.6 -0.8L20 -0.8C22 -1 23.6 -2 24.6 -3.2" stroke="#2A4A8A" strokeWidth={0.9} fill="none" />
      <path d="M-19.4 -2.6H20C22 -2.6 23.6 -3.4 24.6 -4.6" stroke="#C8C8C0" strokeWidth={0.4} fill="none" />
      <path d={Array.from({ length: 8 }, (_, i) => dot(-16 + i * 4, -1.9, 0.35)).join('')} fill="#2E3A44" />
      {/* Salão de baixo: as vidraças com caixilho, o reflexo do céu e a porta de embarque. */}
      <path d="M-16 -3v-4h24v4Z" fill="#F2F2EC" />
      <path d={panes(LAUNCH_WIN, -6.4, -4)} fill="#2E3E4A" opacity={0.85} />
      <path d={LAUNCH_WIN.map(([a]) => `M${num(a + 0.3)} -6.2l0.8 0l-1 2h-0.5Z`).join('')} fill="#FFFFFF" opacity={GLARE[s]} />
      <path d={LAUNCH_WIN.map(([a, b]) => dot((a + b) / 2, -5.8, 0.25)).join('')} fill="#FFE6A8" opacity={LAMP[s]} />
      <path d="M7 -3v-3.6h1v3.6Z" fill="#7A8494" />
      <path d={dot(-15, -5, 0.7) + dot(6, -5, 0.7)} fill="none" stroke="#E2601A" strokeWidth={0.4} />
      {/* Convés de cima: o piso, os balaústres, o toldo com os pés e os passageiros. */}
      <path d="M-17 -7.4h26" stroke="#D8D4C8" strokeWidth={0.8} />
      <path d={rail(-16, 7, -7.8, 1.6, 1.2)} stroke="#D0D0C8" strokeWidth={0.25} fill="none" />
      {LAUNCH_FOLK.map((p) => (
        <g key={p.x}>
          <path d={`M${p.x - 0.8} -7.8v-1.2h1.6v1.2Z`} fill={s === 3 ? CLOTHES[3][(p.x + 13) % 5] : p.c} />
          <path d={dot(p.x, -9.6, 0.55)} fill="#E8C4A0" />
        </g>
      ))}
      {s !== 3 && <path d="M-16 -10.6h22v-1.2h-22Z" fill={STRIPE[s]} opacity={0.8} />}
      {s !== 3 && <path d="M-16 -10.6q1.4 0.7 2.75 0q1.4 0.7 2.75 0q1.4 0.7 2.75 0q1.4 0.7 2.75 0q1.4 0.7 2.75 0q1.4 0.7 2.75 0q1.4 0.7 2.75 0q1.4 0.7 2.75 0" stroke={STRIPE[s]} strokeWidth={0.3} fill="none" />}
      <path d="M-15 -7.4V-10.6M-5 -7.4V-10.6M5 -7.4V-10.6" stroke="#C8C8C0" strokeWidth={0.4} />
      {/* Casa de comando com a vidraça inclinada, a chaminé do motor, o mastro com o radar e as luzes. */}
      <path d="M8 -3v-6h5l2 3v3Z" fill="#F6F6F0" />
      <path d="M9 -8h3.4l1.4 2h-4.8Z" fill="#2E3E4A" />
      <path d="M9.4 -7.8h2.6l1 1.6" stroke="#FFFFFF" strokeWidth={0.2} fill="none" opacity={GLARE[s]} />
      <path d="M8 -9.2h5.2" stroke="#D8D4C8" strokeWidth={0.5} />
      <path d="M6.4 -7.4l0.4 -3h1.8l-0.2 3Z" fill="#2A4A8A" />
      <path d="M6.6 -9.2h1.9" stroke="#FFFFFF" strokeWidth={0.4} />
      <path d="M11 -9v-3.4" stroke="#8A8A86" strokeWidth={0.4} />
      <path d="M9.6 -11.6h2.8" stroke="#3A3A3A" strokeWidth={0.4} />
      <path d={dot(11, -12.6, 0.3)} fill="#FFF6D8" />
      {s === 3 && <path d="M-16 -7.8h24M8 -9.6h5" stroke={SNOW} strokeWidth={0.5} />}
      {/* Pau da popa com a bandeira suíça. */}
      <path d="M-20 -3v-5" stroke="#B8B8B4" strokeWidth={0.3} />
      <g transform="scale(-1 1)">
        <Flag at={[20, -8]} w={3} h={3} fill="#D52B1E">
          <path d="M1.5 0.7v1.6M0.7 1.5h1.6" stroke="#FFFFFF" strokeWidth={0.5} />
        </Flag>
      </g>
    </g>
  )
}

function Launch({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      {/* Esteira, o reflexo fraco e o bigode da proa. */}
      <path d="M-20 1l-40 4v1l40 -3Z" fill="#FFFFFF" opacity={0.35} />
      <path d="M-18 1.6l-30 6" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.3} strokeDasharray="4 3" />
      <g transform="translate(0 1) scale(1 -0.6)" opacity={0.2}>
        <use href={`#${def.id('fl-launch-body')}`} />
      </g>
      <g id={def.id('fl-launch-body')}>
        <LaunchBody s={s} />
      </g>
      <path d="M24 -3.4C27 -2 27 0 22 1L18 0Z" fill="#FFFFFF" opacity={0.6} className="fl-ship-churn" />
      <path d="M-19 0.2q-3 1 -6 0.6" stroke="#FFFFFF" strokeWidth={0.6} fill="none" opacity={0.6} className="fl-ship-churn" />
    </g>
  )
}

/* -------------------------------------------------------------- Percurso -------------------------------------------------------------- */

const RUN = vars({ '--from': `${SHIP_FROM[0]}px ${SHIP_FROM[1]}px`, '--to': `${SHIP_TO[0]}px ${SHIP_TO[1]}px`, '--k0': 1, '--k1': 0.55, animationDuration: `${SHIP_LOOP_S}s` })
// Percurso do vapor: o mesmo para o barco e para as luzes da noite, para que andem juntos.
const Run = ({ children }: { children: ReactNode }) => <g className="fl-ship-run" style={RUN}>{children}</g>

/*
 * Luzes do vapor para a camada place-night (Night.tsx): só o que acende, no mesmo percurso do barco. As vidraças dos
 * dois salões, o reflexo delas na água, a lanterna de tope, a de popa e a verde de boreste.
 */
export function ShipLights() {
  return (
    <Run>
      <path d={GLOWS} stroke="#FFD88A" strokeWidth={0.8} opacity={0.45} />
      <path d={panes(MAIN, -15.4, -8.4, 0.4) + panes(UPPER, -23.6, -18.6)} fill="#FFD88A" opacity={0.85} />
      <path d={MAIN.map(([a, b]) => dot((a + b) / 2, -12, 4)).join('')} fill="#FFC870" opacity={0.08} />
      <path d={dot(-70, -35.7, 2.4) + dot(90.6, -12.2, 2)} fill="#FFF6D8" opacity={0.35} />
      <path d={dot(-70, -35.7, 0.7) + dot(90.6, -12.2, 0.6)} fill="#FFFFFF" />
      <path d={dot(15.1, -27.8, 1.8)} fill="#5AE88A" opacity={0.4} />
      <path d="M-70 3v14M90.6 3v10" stroke="#FFF6D8" strokeWidth={0.6} strokeDasharray="1.4 1" opacity={0.4} />
    </Run>
  )
}

export function Ship({ s }: { s: Season }) {
  const def = useDef()
  const smoke = s === 3 ? '#9EA4AC' : '#C8C8C4'
  return (
    <g>
      {/* A motonave longe, junto à margem de lá, rumo a Isleten; sai de trás do bosque do cais. */}
      <g className="fl-lake-cross" style={vars({ '--from': '470px 386px', '--to': '1340px 392px', animationDuration: '96s', animationDelay: '-30s' })}>
        <g transform="scale(0.3)">
          <g className="fl-lake-bob">
            <Launch s={s} />
          </g>
        </g>
      </g>
      <Run>
        {/* Rastro em V e a esteira das rodas, ficando para trás (à direita). */}
        <path d="M-80 1L240 16L240 22L-70 3Z" fill="#E4F2F2" opacity={0.18} />
        <path d="M-10 2L260 10L260 13L0 4Z" fill="#FFFFFF" opacity={0.3} />
        <path d="M10 2.6L200 7" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.4} strokeDasharray="6 4" />
        <path d={V_NEAR} stroke="#FFFFFF" strokeWidth={0.7} fill="none" opacity={0.45} />
        <path d={V_FAR} stroke="#FFFFFF" strokeWidth={0.4} fill="none" opacity={0.35} />
        {WAKE.map((w, i) => (
          <path key={i} className="fl-ship-wake" d={`M14 ${num(w.y)}q${num(w.w / 2)} -1.4 ${num(w.w)} 0q${num(-w.w / 2)} 1.6 ${num(-w.w)} 0Z`} fill="#FFFFFF" style={vars({ animationDelay: `${-w.lag}s` })} />
        ))}
        {/* Reflexo: o barco espelhado e achatado, fraco, quebrado pelas rugas da cor do lago; e as janelas acesas na água. */}
        <g transform="translate(0 3) scale(1 -0.7)" opacity={0.22}>
          <use href={`#${def.id('fl-ship-body')}`} />
        </g>
        <path d={BREAKS} stroke={PALETTE.lake[s]} strokeWidth={0.7} opacity={0.6} />
        <path d={GLOWS} stroke="#FFD88A" strokeWidth={0.6} opacity={LAMP[s] * 0.35} />
        <g id={def.id('fl-ship-body')}>
          <Body s={s} />
        </g>
        {/* Bigode da proa e a espuma das rodas, por cima do casco na linha d'água. */}
        <path d={BOW_WAVE} fill="#FFFFFF" opacity={0.75} className="fl-ship-churn" />
        <path d="M-90 1C-84 3 -78 3 -70 2M-92 3.2C-86 4.6 -80 4.4 -74 3.6" stroke="#FFFFFF" strokeWidth={0.8} fill="none" opacity={0.6} />
        {[-1, 1].map((k) => (
          <g key={k} className="fl-ship-churn" style={vars({ animationDelay: `${k * 0.2}s` })}>
            <path d={`M-16 0q8 ${num(3 + k)} 16 0q8 3 16 0q-8 4 -16 3q-8 1 -16 -3Z`} fill="#FFFFFF" opacity={0.85} />
          </g>
        ))}
        <path d="M-14 1.2q4 -1 8 0M2 1.6q4 -1 8 0" stroke="#D8ECEC" strokeWidth={0.6} fill="none" className="fl-ship-churn" style={vars({ animationDelay: '-0.3s' })} />
        {PUFFS.map((p, i) => (
          <g key={i} className="fl-ship-smoke" style={vars({ animationDelay: `${-p.lag}s` })}>
            <path d={blob([3.5 + p.dx, -54], p.r, p.r * 0.8, p.seed, 0.35)} fill={smoke} />
            <path d={blob([3.5 + p.dx - p.r * 0.25, -54 - p.r * 0.3], p.r * 0.6, p.r * 0.45, p.seed + 13, 0.3)} fill="#FFFFFF" opacity={0.35} />
            <path d={blob([3.5 + p.dx + p.r * 0.2, -54 + p.r * 0.3], p.r * 0.55, p.r * 0.35, p.seed + 7, 0.3)} fill="#5A5E64" opacity={0.18} />
          </g>
        ))}
        {/* Vapor do apito: um jato branco curto de tempos em tempos. */}
        <circle className="fl-ship-whistle" cx="9" cy="-47.6" r="1.6" fill="#FFFFFF" />
        {GULLS.map((g) => <Gull key={g.x} g={g} s={s} />)}
      </Run>
    </g>
  )
}
