import type { CSSProperties } from 'react'
import { blob, noise, num, type Pt } from './art'
import type { DragonEvent } from './Dragon'

/**
 * Cenário do Ryū: o santuário de Itsukushima, em Miyajima, no mar interior de Seto. O grande torii vermelho fica na
 * água diante do santuário, que se ergue sobre estacas na baía; ao fundo, o monte Misen coberto de mata e o pagode de
 * cinco andares (gojū-no-tō) na colina. Na maré cheia o torii e os corredores parecem flutuar; na vazante a baía vira
 * um banco de areia e dá para andar até o pé do torii.
 *
 * O resto conta a lenda: o mar pertence a Ryūjin, o rei dragão, senhor das chuvas e das marés pelas duas joias, a da
 * maré cheia (manju) e a da vazante (kanju), que ele emprestou à imperatriz Jingū. Nas noites sagradas surgem no mar
 * as ryūtō, as luzes do dragão, que vagam até o santuário como oferenda dele à deusa. A isca é a noite calma de maré
 * cheia: a joia brilha sozinha na água, as ryūtō vagam e o dragão dorme no fundo, apagado sob a superfície. Acordado, ele sobe numa tromba-d'água (tatsumaki, "dragão que gira") e traz a tempestade: nuvens
 * fechando a lua, chuva, raios, ondas com garras de espuma. A cada faixa uma ryūtō se apaga, a tempestade enfraquece e
 * a maré baixa; derrotado, a chuva para, amanhece e ele fica estendido no banco de areia da vazante, ao pé do torii.
 *
 * A ilha também conta: na margem à esquerda, as lanternas de pedra (ishidōrō) e os cervos sagrados de Miyajima, que
 * fogem um a cada faixa e voltam com o sol; no mar da isca passa o gozabune do Kangen-sai, a festa em que a música da
 * corte é tocada para a deusa num barco na maré cheia da noite. Na tempestade a névoa cobre o Misen, a espuma bate nos
 * pilares do torii e os raios clareiam tudo e se refletem na água; no amanhecer as garças cruzam o céu e um sacerdote
 * (kannushi) sai do santuário e purifica a praia com o ōnusa.
 */
const W = 680
const HORIZON = 214
const SHORE = 258
const MOON: Pt = [330, 58]
// Índice da cena: 0 é a isca; 1 a 5, as faixas de dano 0 a 4.
const STORM = [0, 1, 0.85, 0.62, 0.38, 0]
const RAIN = [0, 0.75, 0.6, 0.4, 0.18, 0]
const MOONLIGHT = [1, 0.12, 0.22, 0.38, 0.55, 0.45]
const DAWN = [0, 0, 0, 0, 0.15, 1]
// Altura das ondas e quanto a maré já desceu (px), por cena.
const SWELL = [1.2, 6, 5, 3.6, 2.4, 0.8]
const EBB = [0, 0, 6, 16, 32, 62]
// Raios: intervalo entre clarões (s); sem raio na isca e do fim da tempestade em diante.
const FLASH_EVERY = [0, 4.5, 6.5, 9.5, 0, 0]
// Intervalo dos raios na faixa s, para o Ryū acender o contorno junto com o clarão.
export const flashEvery = (s: number, lure: boolean) => FLASH_EVERY[lure ? 0 : s + 1]
const LIGHTS_LEFT = [9, 9, 7, 5, 3, 0]

const STARS = Array.from({ length: 46 }, (_, k) => [noise(k + 7100) * W, noise(k + 7110) * 150, 0.4 + noise(k + 7120) * 0.9])
// Monte Misen e as colinas da ilha, atrás do santuário.
const MISEN = 'M0 178C36 168 70 154 108 158C150 162 176 140 214 130C250 120 282 132 312 146C342 160 368 150 398 138C432 124 466 112 506 124C548 136 576 154 616 150C640 148 662 142 680 146V214H0Z'
const HILL = 'M380 214C412 200 450 190 500 194C548 198 572 180 610 172C640 166 664 170 680 174V214Z'
const FOREST = Array.from({ length: 150 }, (_, k): [Pt, number, number] => [[370 + noise(k + 7200) * 320, 166 + noise(k + 7210) * 50], 4 + noise(k + 7220) * 5, k])
const RIDGE_TREES = Array.from({ length: 70 }, (_, k): [Pt, number] => [[noise(k + 7300) * W, 128 + noise(k + 7310) * 70], 3 + noise(k + 7320) * 4])

// Pagode de cinco andares na colina: cada andar mais estreito, telhado escuro de pontas erguidas e o sōrin no alto.
const PAGODA = { x: 616, base: 176 }
const pagodaFloor = (k: number) => {
  const { x, base } = PAGODA
  const y = base - k * 11
  const w = 15 - k * 1.6
  return {
    body: `M${num(x - w * 0.62)} ${num(y)}V${num(y - 7)}H${num(x + w * 0.62)}V${num(y)}Z`,
    roof: `M${num(x - w - 3)} ${num(y - 6)}Q${num(x - w)} ${num(y - 8.6)} ${num(x - w * 0.6)} ${num(y - 10)}H${num(x + w * 0.6)}Q${num(x + w)} ${num(y - 8.6)} ${num(x + w + 3)} ${num(y - 6)}Q${num(x + w * 0.4)} ${num(y - 7.6)} ${x} ${num(y - 7.6)}Q${num(x - w * 0.4)} ${num(y - 7.6)} ${num(x - w - 3)} ${num(y - 6)}Z`,
  }
}
const PAGODA_FLOORS = [0, 1, 2, 3, 4].map(pagodaFloor)
const SORIN = `M${PAGODA.x} ${PAGODA.base - 62}V${PAGODA.base - 84}M${PAGODA.x - 2.4} ${PAGODA.base - 66}h4.8M${PAGODA.x - 2} ${PAGODA.base - 70}h4M${PAGODA.x - 1.8} ${PAGODA.base - 74}h3.6M${PAGODA.x - 1.4} ${PAGODA.base - 78}h2.8`

// Santuário sobre estacas: corredores (kairō) com pilares vermelhos, guarda-corpo, telhados de casca de cipreste
// (hiwada) e o salão principal; lanternas penduradas entre os pilares.
const HALL_ROOF = 'M572 196Q590 194 604 184L618 176H668L682 184Q692 194 700 196V204H572Z'
const CORRIDOR_ROOF = 'M540 214Q552 212 560 206H700V214Z'
const POSTS = Array.from({ length: 18 }, (_, k) => 544 + k * 8.4)
const STILTS = Array.from({ length: 22 }, (_, k) => 542 + k * 7)
const LANTERNS = [556, 581, 606, 631, 656]

// Grande torii (ryōbu torii): dois pilares com dois pilares de apoio (sodebashira) cada, nuki atravessado, a placa
// (gakuzuka) e o kasagi negro de pontas erguidas sobre o shimaki vermelho; telhadinhos sobre os apoios.
const TORII = { x: 486, top: 116, base: 292 }
const KASAGI = 'M424 118Q440 122 456 120H516Q532 122 548 118L550 112Q532 116 516 114H456Q440 116 422 112Z'
const SHIMAKI = 'M434 121H538V130H434Z'
const NUKI = 'M444 148H528V155H444Z'
const PILLARS = [[458, 7], [514, 7]]
const SUPPORTS = [445, 471, 501, 527]
const SUPPORT_ROOFS = [458, 514].map((x) => `M${x - 19} 198Q${x} 192 ${x + 19} 198L${x + 17} 201H${x - 17}Z`)

// Luzes do dragão (ryūtō) na água: posição e semente; vão se apagando do fim da lista para o começo.
const LIGHTS: Pt[] = [[60, 238], [118, 226], [252, 233], [300, 250], [386, 230], [420, 246], [568, 236], [612, 244], [646, 228]]
// Nuvens da tempestade e as de rosa da manhã.
const STORM_CLOUDS = Array.from({ length: 11 }, (_, k): [Pt, number, number] => [[k * 68 - 10 + noise(k + 7400) * 30, 18 + noise(k + 7410) * 40], 60 + noise(k + 7420) * 40, k])
const DAWN_CLOUDS: [Pt, number][] = [[[120, 88], 60], [[460, 70], 80], [[620, 104], 46]]
// Chuva em dois andares de 330 px, para o laço da queda não ter emenda.
const RAINDROPS = Array.from({ length: 150 }, (_, k) => `M${num(noise(k + 7500) * (W + 120) - 60)} ${num(noise(k + 7510) * 660 - 330)}l-5 ${num(14 + noise(k + 7520) * 8)}`).join('')
// Raio quebrado de (x, 0) até y, desviando para os lados.
const bolt = (x: number, y: number, seed: number) => `M${x} 0${Array.from({ length: 8 }, (_, k) => `L${num(x + (noise(seed + k) - 0.5) * 34 + k * 2)} ${num(((k + 1) / 8) * y)}`).join('')}`
const BOLTS = [bolt(150, HORIZON + 6, 7600), bolt(560, HORIZON - 10, 7620)]
const STRIKE = bolt(96, 300, 7640)
const FORK = `M${num(96 + (noise(7643) - 0.5) * 34 + 6)} ${num((4 / 8) * 300)}l-22 30l6 4l-16 26`

// Fileira de ondas periódica (sobe e desce a cada len), larga o bastante para correr len sem mostrar a ponta.
const waves = (y: number, len: number, amp: number) => `M${-len * 2} ${y}${Array.from({ length: Math.ceil(W / len) + 4 }, () => `q${len / 4} ${num(-amp)} ${len / 2} 0t${len / 2} 0`).join('')}`
// Garras de espuma (como nas ondas de Hokusai) nas cristas, na tempestade.
const claws = (y: number, len: number, amp: number) => Array.from({ length: Math.ceil(W / len) + 4 }, (_, k) => {
  const x = -len * 2 + k * len + len / 4
  return `M${num(x - 6)} ${num(y - amp * 0.6)}c3 ${num(-amp * 0.9)} 10 ${num(-amp * 1.1)} 13 -2c-2.6 -2.4 -6 -2 -7 0.6c2.4 -0.6 3.8 0.6 3.6 2`
}).join('')
const ROWS = [[222, 30, 0.35], [232, 40, 0.5], [245, 54, 0.7]]
const NEAR_ROWS = [[270, 70, 0.9], [289, 90, 1.1], [310, 112, 1.3]]
const PUDDLES = [[150, 276, 40, 4], [262, 300, 56, 5], [420, 284, 34, 3], [560, 306, 60, 5], [640, 280, 24, 3]]
const SHELLS = Array.from({ length: 26 }, (_, k) => [noise(k + 7700) * W, 266 + noise(k + 7710) * 60, k % 3])

// Margem de Miyajima à esquerda: praia, pinheiro-negro inclinado para o mar e a fila de lanternas de pedra.
const BEACH = 'M0 200C24 198 56 200 86 204C104 207 116 210 128 214H0Z'
const BEACH_EDGE = 'M0 213C30 211 70 211 128 214'
const PINE_TRUNK = 'M10 202C12 190 10 178 16 168C22 158 32 154 40 148'
const PINE_PADS: [Pt, number][] = [[[42, 146], 12], [[26, 158], 10], [[52, 140], 8], [[14, 172], 8], [[34, 150], 7]]
const TORO = [24, 58, 92, 120]
// Cervos sagrados: posição, lado para onde olham, macho com galhada, a cena (índice) em que fogem e se pastam.
const DEER = [
  { x: 44, y: 205, flip: 1, buck: true, leave: 1, graze: false },
  { x: 74, y: 207, flip: -1, buck: false, leave: 2, graze: true },
  { x: 102, y: 210, flip: 1, buck: false, leave: 3, graze: true },
]
// Névoa que desce do Misen na tempestade.
const FOG = Array.from({ length: 6 }, (_, k): [Pt, number] => [[k * 130 - 20 + noise(k + 8200) * 40, 150 + noise(k + 8210) * 40], 90 + noise(k + 8220) * 40])
// Respingos de chuva no mar da frente e espuma batendo nos pilares do torii.
const SPLASHES = Array.from({ length: 34 }, (_, k): Pt => [noise(k + 8300) * W, SHORE + 6 + noise(k + 8310) * 64])
const SPRAY = [445, 458, 471, 501, 514, 527].flatMap((x, k) => [0, 1, 2].map((j): [number, number, number] => [x + (j - 1) * 5, 5 + noise(k * 3 + j + 8400) * 7, k * 3 + j]))
// Garças-reais (aosagi) do amanhecer: altura, escala e atraso do voo.
const HERONS = [[70, 1, 0], [92, 0.8, 1.6], [56, 0.65, 3.4]]
const HERON_BODY = 'M0 0C4 -2.4 10 -2.6 15 -0.8L25 0.4L15 1.6C10 3 4 2.4 0 0ZM0 0C-2 -2.6 -5.6 -3 -8 -1.6L-12 -0.6L-7.6 0.2C-5 0.8 -2 1.2 0 0Z'
const HERON_WING = 'M5 -1C8 -10 14 -15 22 -17C18 -9 14 -4 11 0Z'

// Cervo de Miyajima de perfil (olhando para +x): pelagem castanha com pintas, rabo branco e, no macho, galhada.
function Deer({ x, y, flip, buck, graze, gone, i }: { x: number; y: number; flip: number; buck: boolean; graze: boolean; gone: boolean; i: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip} 1)`}>
      <g className="itsu-deer" style={{ opacity: gone ? 0 : 1, transform: gone ? 'translateX(-36px)' : undefined }}>
        <path d="M-3.4 -2L-4.4 4M-1.6 -2L-1.8 4.2M5 -2L5.8 4M6.8 -2.2L7.8 3.8" stroke="#4E3828" strokeWidth={1.1} strokeLinecap="round" />
        <path d="M-5.6 -5C-5.6 -8.4 -1 -9.4 3 -9C6.4 -8.8 8.6 -7.8 9 -5.6C9.4 -3.2 7.2 -1.6 4 -1.6H-2.4C-5 -1.6 -5.8 -3 -5.6 -5Z" fill="#8A6244" />
        <path d="M-4 -4C-1 -3 3 -3 7 -3.6" stroke="#C8A27C" strokeWidth={1} opacity={0.6} />
        <path d="M-1 -7.4h.1M2 -7.8h.1M4.6 -7.4h.1M0.6 -5.8h.1M3.4 -6h.1" stroke="#E8D4B0" strokeWidth={1.1} strokeLinecap="round" />
        <path d="M-5.4 -6.6l-1.8 -1.2l.6 2Z" fill="#F4EEE2" />
        <g className={graze ? 'itsu-graze' : undefined} style={{ '--i': i } as CSSProperties}>
          <path d="M7 -7L10 -12.6" stroke="#8A6244" strokeWidth={3} strokeLinecap="round" />
          <path d="M9.4 -14.2C11 -15.4 14 -14.8 15.4 -13L15.6 -11.8C14.2 -11 11.8 -11 10.2 -11.8Z" fill="#8A6244" />
          <path d="M10.6 -14.4L9 -16.8L11.6 -15.4" fill="#7A5438" />
          <circle cx="12.8" cy="-13.4" r="0.5" fill="#1A120C" />
          {buck && <path d="M11 -14.8L10 -19.4L8.2 -21.6M10 -19.4L12.2 -21.8M10.4 -17.2L8.4 -18" fill="none" stroke="#E0D2B2" strokeWidth={0.8} strokeLinecap="round" />}
        </g>
      </g>
    </g>
  )
}

// Lanterna de pedra (ishidōrō): base, haste, plataforma, a caixa do fogo com a janela, o telhado (kasa) e a joia.
function Toro({ x, lit }: { x: number; lit: number }) {
  const y = 205 + (x / 128) * 7
  return (
    <g transform={`translate(${x} ${num(y)})`}>
      <circle cy="-10" r="8" fill="url(#itsu-lamp)" className="itsu-fade" style={{ opacity: lit * 0.8 }} />
      <path d="M-3.2 0h6.4l-1 -2h-4.4ZM-1 -2h2v-5h-2ZM-3.6 -7h7.2v-1.4h-7.2Z" fill="#7A7468" />
      <rect x="-2.6" y="-12.4" width="5.2" height="4" fill="#6A645A" />
      <rect x="-1.3" y="-11.6" width="2.6" height="2.4" fill="#FFC870" className="itsu-fade" style={{ opacity: 0.15 + lit * 0.85 }} />
      <path d="M-5.4 -12.2L0 -16L5.4 -12.2Q0 -13 -5.4 -12.2Z" fill="#5E584E" />
      <circle cy="-16.8" r="1.1" fill="#5E584E" />
    </g>
  )
}

/**
 * Gozabune do Kangen-sai: o barco da festa, com o pavilhão de telhado curvo, as cortinas brancas com os músicos de
 * eboshi atrás, as lanternas e a flâmula, puxado por um barco a remo; o reflexo das lanternas treme na água.
 */
function Gozabune() {
  return (
    <g className="itsu-boat">
      <path d="M-30 4h66M-24 7h54M-16 10h38" stroke="#FFC870" strokeWidth={1.2} strokeLinecap="round" opacity={0.35} className="itsu-glitter" />
      <path d="M-50 0L-64 -1M-50 -1C-46 2 -40 2 -38 0L-36 -2H-52Z" fill="#2A1E18" stroke="#2A1E18" strokeWidth={0.5} />
      <path d="M-46 -2L-44 -7M-44 -7l1.4 -1.4" stroke="#1A1410" strokeWidth={1.2} strokeLinecap="round" />
      <path d="M-36 -1.6L-30 -3" stroke="#6A5A48" strokeWidth={0.5} />
      <path d="M-30 0C-20 5 20 5 32 0L36 -4H-34Z" fill="#2A1E18" />
      <path d="M-34 -4H36" stroke="#C63D2F" strokeWidth={1.4} />
      <rect x="-21" y="-12.6" width="42" height="8.6" fill="#F2E8D0" opacity={0.92} />
      <path d="M-21 -9.6h42" stroke="#6A4A8A" strokeWidth={1} opacity={0.7} />
      {[-14, -6, 2, 10].map((x) => <path key={x} d={`M${x} -5.2v-3.4a2 2 0 0 1 4 0v3.4Z`} fill="#3A2C24" opacity={0.55} />)}
      {[-21, -7, 7, 21].map((x) => <path key={x} d={`M${x} -4V-14`} stroke="#C63D2F" strokeWidth={1.4} />)}
      <path d="M-27 -13Q-14 -15 0 -21Q14 -15 27 -13L25 -11.4H-25Z" fill="#1E1814" />
      <path d="M0 -21V-27L7 -25.4L0 -24" fill="#E8E0D0" stroke="#6A5A48" strokeWidth={0.4} />
      {[-24, -12, 0, 12, 24].map((x, i) => (
        <g key={x}>
          <circle className="itsu-lamp" cx={x} cy="-9" r="6" fill="url(#itsu-lamp)" style={{ '--i': i } as CSSProperties} />
          <ellipse cx={x} cy="-9" rx="1.6" ry="2.2" fill="#FFD890" />
        </g>
      ))}
    </g>
  )
}

// Garça-real voando: corpo com o pescoço recolhido em S e as pernas para trás, a asa batendo.
function Heron({ y, k, delay }: { y: number; k: number; delay: number }) {
  return (
    <g className="itsu-heron" style={{ '--delay': `${delay}s` } as CSSProperties}>
      <g transform={`translate(0 ${y}) scale(${k})`}>
        <path d={HERON_BODY} fill="#4A4E5A" />
        <path className="itsu-flap" d={HERON_WING} fill="#5E6472" />
        <path d="M-12 -0.6l-3 0.6" stroke="#D8B04A" strokeWidth={0.9} strokeLinecap="round" />
      </g>
    </g>
  )
}

// Kannushi de jōe branco e eboshi negro, agitando o ōnusa (bastão com as tiras de papel shide) sobre a praia.
function Kannushi() {
  return (
    <g transform="translate(646 304)">
      <ellipse cy="1" rx="9" ry="1.8" fill="#3A2E24" opacity={0.3} />
      <path d="M-6 0C-7 -10 -6 -18 -3 -24H4C6 -18 7 -10 7 0Z" fill="#F4F0E6" stroke="#B8B0A0" strokeWidth={0.5} />
      <path d="M-5 -6H6M-4 -2H6" stroke="#9A6AB0" strokeWidth={1.4} opacity={0.8} />
      <path d="M-1 -24L-6 -12L-1 -14Z" fill="#E8E2D4" />
      <circle cx="0" cy="-27" r="3.2" fill="#E8C8A8" />
      <path d="M-2.6 -29C-3 -34 -1 -37 1.6 -37C3 -35 2.8 -31 2.6 -29Z" fill="#1A1614" />
      <g className="itsu-onusa">
        <path d="M-3 -18L-16 -30" stroke="#C8A878" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M-16 -30l-2 6l1 1l-2 6M-16 -30l1 6l-1 1l1 6M-16 -30l-4 5l1 1l-3 5" fill="none" stroke="#FFFFFF" strokeWidth={1.1} strokeLinejoin="bevel" />
      </g>
    </g>
  )
}

function Torii({ mirror }: { mirror?: boolean }) {
  const { base } = TORII
  return (
    <g transform={mirror ? `translate(0 ${SHORE * 2}) scale(1 -1)` : undefined}>
      {SUPPORTS.map((x) => <path key={x} d={`M${x - 3} 198L${x - 3.6} ${base}H${x + 3.6}L${x + 3} 198Z`} fill="#B8352A" />)}
      <path d="M445 206H471M501 206H527M445 240H471M501 240H527" stroke="#9A2A22" strokeWidth={3} />
      {SUPPORT_ROOFS.map((d) => <path key={d} d={d} fill="#2A1F1C" />)}
      {PILLARS.map(([x, r]) => (
        <g key={x}>
          <path d={`M${x - r + 1} 128L${x - r - 1.6} ${base}H${x + r + 1.6}L${x + r - 1} 128Z`} fill="#C63D2F" />
          <path d={`M${x + r * 0.2} 130L${x + r * 0.3} ${base}H${x + r + 1.4}L${x + r - 1} 130Z`} fill="#7A1E18" opacity={0.45} />
          <path d={`M${x - r * 0.7} 130V${base}`} stroke="#F08A70" strokeWidth={1.2} opacity={0.4} />
          <path d={`M${x - r - 1.6} ${base - 22}H${x + r + 1.6}V${base}H${x - r - 1.6}Z`} fill="#1E1A1A" opacity={0.55} />
        </g>
      ))}
      <path d={NUKI} fill="#C63D2F" />
      <path d="M444 154H528" stroke="#7A1E18" strokeWidth={1.4} opacity={0.6} />
      <path d={SHIMAKI} fill="#C63D2F" />
      <path d="M480 130H492V148H480Z" fill="#C63D2F" />
      <rect x="479" y="131.5" width="14" height="15" fill="#1C2A2A" stroke="#D8B25A" strokeWidth={0.8} />
      <path d="M483 134.5h6M483 138.5h6M483 142.5h6" stroke="#D8B25A" strokeWidth={0.7} opacity={0.8} />
      <path d={KASAGI} fill="#1E1918" />
      <path d="M456 113.6H516Q532 115.6 549 111.4" fill="none" stroke="#5A504C" strokeWidth={0.9} />
    </g>
  )
}

// Ryūtō: chama na água com o brilho em volta e o reflexo esticado embaixo.
function DragonLight({ at: [x, y], i, out }: { at: Pt; i: number; out: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} style={{ opacity: out ? 0 : 1 }} className="itsu-light-fade">
      <g className="itsu-light" style={{ '--i': i } as CSSProperties}>
        <ellipse cx="0" cy="5" rx="3" ry="9" fill="#FFB25A" opacity={0.25} />
        <circle r="12" fill="url(#itsu-light-glow)" />
        <path d="M0 -8C3 -4 4 -1 3 1.6Q2 4 0 4Q-2 4 -3 1.6C-4 -1 -2 -4 0 -8Z" fill="#FFD27A" />
        <path d="M0 -4C1.4 -2 2 0 1.2 1.8Q0 3 -1.2 1.8C-2 0 -1.2 -2 0 -4Z" fill="#FFF6D8" />
      </g>
    </g>
  )
}

/**
 * Cenário completo atrás do Ryū; com front, só o que passa na frente dele: a chuva e, no ataque, o raio que cai do
 * lado do aluno com o clarão.
 */
export function Itsukushima({ s, lure, event, front }: { s: number; lure: boolean; event: DragonEvent | null; front?: boolean }) {
  const k = lure ? 0 : s + 1
  const every = FLASH_EVERY[k]
  if (front) return (
    <g className="itsu-front">
      {every > 0 && <rect key={every} className="itsu-bolt" width={W} height="330" fill="#DCE6FF" style={{ '--every': `${every}s`, '--i': 0, '--peak': 0.22 } as CSSProperties} />}
      <g style={{ opacity: RAIN[k] }} className="itsu-fade">
        <path className="itsu-rain" d={RAINDROPS} stroke="#C8D6E2" strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />
      </g>
      {!lure && event?.kind === 'attack' && (
        <g key={event.id} className="itsu-strike">
          <rect width={W} height="330" fill="#E8F0FF" />
          <path d={`${STRIKE}${FORK}`} fill="none" stroke="#B8D4FF" strokeWidth={5} opacity={0.5} strokeLinejoin="round" />
          <path d={`${STRIKE}${FORK}`} fill="none" stroke="#FFFFFF" strokeWidth={1.8} strokeLinejoin="round" />
        </g>
      )}
    </g>
  )

  const fade = (o: number) => ({ opacity: o })
  return (
    <g className="itsu">
      <defs>
        <linearGradient id="itsu-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A1230" />
          <stop offset=".7" stopColor="#1E2C58" />
          <stop offset="1" stopColor="#36487A" />
        </linearGradient>
        <linearGradient id="itsu-storm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14181C" />
          <stop offset=".7" stopColor="#2C363A" />
          <stop offset="1" stopColor="#46545A" />
        </linearGradient>
        <linearGradient id="itsu-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2E3462" />
          <stop offset=".45" stopColor="#8A6A8E" />
          <stop offset=".8" stopColor="#E59A78" />
          <stop offset="1" stopColor="#F6C88E" />
        </linearGradient>
        <radialGradient id="itsu-moon-glow">
          <stop offset="0" stopColor="#FFF6DA" stopOpacity={0.6} />
          <stop offset=".35" stopColor="#D8E2FF" stopOpacity={0.18} />
          <stop offset="1" stopColor="#D8E2FF" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="itsu-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24406A" />
          <stop offset="1" stopColor="#0E1C36" />
        </linearGradient>
        <linearGradient id="itsu-sea-storm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A5654" />
          <stop offset="1" stopColor="#14262A" />
        </linearGradient>
        <linearGradient id="itsu-sea-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C98C86" />
          <stop offset="1" stopColor="#3E4E6E" />
        </linearGradient>
        <linearGradient id="itsu-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A7A62" />
          <stop offset=".3" stopColor="#B49C74" />
          <stop offset="1" stopColor="#7C6A4E" />
        </linearGradient>
        <radialGradient id="itsu-light-glow">
          <stop offset="0" stopColor="#FFB04A" stopOpacity={0.75} />
          <stop offset=".45" stopColor="#FF8A2A" stopOpacity={0.22} />
          <stop offset="1" stopColor="#FF8A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="itsu-lamp">
          <stop offset="0" stopColor="#FFD890" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFB050" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="itsu-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A3034" />
          <stop offset="1" stopColor="#4A565C" />
        </linearGradient>
        {/* Seigaiha: as escamas de onda das estampas, em arcos concêntricos. */}
        <pattern id="itsu-seigaiha" width="24" height="12" patternUnits="userSpaceOnUse">
          {[0, 12, 24].map((x) => [11, 8, 5].map((r) => <path key={`${x}${r}`} d={`M${x - r} 12A${r} ${r} 0 0 1 ${x + r} 12`} fill="none" stroke="#FFFFFF" strokeWidth={0.6} />))}
          {[11, 8, 5].map((r) => <path key={r} d={`M${12 - r} 6A${r} ${r} 0 0 1 ${12 + r} 6`} fill="none" stroke="#FFFFFF" strokeWidth={0.6} />)}
        </pattern>
        <clipPath id="itsu-hill-clip"><path d={HILL} /></clipPath>
        <clipPath id="itsu-misen-clip"><path d={MISEN} /></clipPath>
        <clipPath id="itsu-near-clip"><rect x="0" y={SHORE} width={W} height="90" /></clipPath>
      </defs>

      {/* Céu: noite de lua, tempestade e o amanhecer depois da derrota, um sobre o outro. */}
      <rect width={W} height={HORIZON} fill="url(#itsu-night)" />
      <g className="itsu-fade" style={fade(Math.max(0, MOONLIGHT[k] - STORM[k] * 0.5))}>
        {STARS.map(([x, y, r], i) => <circle key={i} className="itsu-star" cx={num(x)} cy={num(y)} r={num(r)} fill="#EEF2FF" style={{ '--i': i } as CSSProperties} />)}
      </g>
      <rect className="itsu-fade" width={W} height={HORIZON} fill="url(#itsu-storm)" style={fade(STORM[k])} />
      <rect className="itsu-fade" width={W} height={HORIZON} fill="url(#itsu-dawn)" style={fade(DAWN[k])} />
      <g className="itsu-fade" style={fade(MOONLIGHT[k])}>
        <circle cx={MOON[0]} cy={MOON[1]} r="70" fill="url(#itsu-moon-glow)" />
        <circle cx={MOON[0]} cy={MOON[1]} r="17" fill="#FBF3D8" />
        <path d={`M${MOON[0] - 7} ${MOON[1] - 6}a4 3 0 1 0 1 0M${MOON[0] + 5} ${MOON[1] + 3}a5 4 0 1 0 1 0M${MOON[0] - 2} ${MOON[1] + 8}a2.4 2 0 1 0 1 0`} fill="#E2D6B6" opacity={0.7} />
      </g>
      <g className="itsu-fade" style={fade(DAWN[k])}>
        {DAWN_CLOUDS.map(([c, r], i) => <path key={i} className="itsu-drift" d={blob(c, r, r * 0.16, 7800 + i * 20, 0.4)} fill="#F4B4A0" opacity={0.7} style={{ '--i': i } as CSSProperties} />)}
        {k === 5 && HERONS.map(([y, size, delay]) => <Heron key={y} y={y} k={size} delay={delay} />)}
      </g>
      <g className="itsu-fade" style={fade(STORM[k])}>
        {STORM_CLOUDS.map(([c, r, i]) => (
          <g key={i} className="itsu-drift" style={{ '--i': i } as CSSProperties}>
            <path d={blob(c, r, r * 0.42, 7900 + i * 20, 0.45)} fill="url(#itsu-cloud)" />
            <path d={blob([c[0] + 6, c[1] + 10], r * 0.7, r * 0.22, 7950 + i * 20, 0.4)} fill="#5E6A70" opacity={0.5} />
          </g>
        ))}
      </g>
      {every > 0 && BOLTS.map((d, i) => (
        <g key={`${i}-${every}`} className="itsu-bolt" style={{ '--every': `${every}s`, '--i': i } as CSSProperties}>
          <path d={d} fill="none" stroke="#A8C8FF" strokeWidth={4} opacity={0.45} strokeLinejoin="round" />
          <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinejoin="round" />
        </g>
      ))}

      {/* Monte Misen com a mata, a colina do pagode e o santuário sobre a água. */}
      <path d={MISEN} fill="#16202A" />
      <g clipPath="url(#itsu-misen-clip)">
        {RIDGE_TREES.map(([c, r], i) => <circle key={i} cx={num(c[0])} cy={num(c[1])} r={num(r)} fill={i % 2 ? '#1E2C30' : '#121A20'} />)}
        <rect width={W} height={HORIZON} fill="url(#itsu-storm)" className="itsu-fade" style={fade(STORM[k] * 0.35)} />
        <rect width={W} height={HORIZON} fill="#F0A070" className="itsu-fade" style={fade(DAWN[k] * 0.14)} />
      </g>
      <path d={HILL} fill="#1A2A24" />
      <g clipPath="url(#itsu-hill-clip)">
        {FOREST.map(([c, r, i]) => <path key={i} d={blob(c, r, r * 0.8, 8000 + i, 0.4)} fill={i % 3 === 0 ? '#2A3E30' : i % 3 === 1 ? '#203428' : '#162820'} />)}
      </g>
      <g>
        {PAGODA_FLOORS.map(({ body, roof }, i) => (
          <g key={i}>
            <path d={body} fill="#B8372A" />
            <path d={roof} fill="#2A2220" />
          </g>
        ))}
        <path d={SORIN} stroke="#6A5A40" strokeWidth={1} />
      </g>

      {/* Névoa da tempestade descendo pelas encostas do Misen. */}
      <g className="itsu-fade" style={fade(STORM[k] * 0.55)}>
        {FOG.map(([c, r], i) => <path key={i} className="itsu-drift" d={blob(c, r, r * 0.18, 8250 + i * 13, 0.35)} fill="#8A989E" opacity={0.5} style={{ '--i': i } as CSSProperties} />)}
      </g>

      {/* Margem de Miyajima: praia, pinheiro, lanternas de pedra acesas à noite e os cervos, que fogem e voltam com o sol. */}
      <path d={BEACH} fill="#6E6450" />
      <path d={BEACH} fill="#F0A070" className="itsu-fade" style={fade(DAWN[k] * 0.25)} />
      <path d={BEACH_EDGE} fill="none" stroke="#D8E4EC" strokeWidth={0.9} opacity={0.5} />
      <path d={PINE_TRUNK} fill="none" stroke="#2A1E18" strokeWidth={3} strokeLinecap="round" />
      <path d="M22 160L30 146M28 154L18 150" stroke="#2A1E18" strokeWidth={1.4} strokeLinecap="round" />
      {PINE_PADS.map(([c, r], i) => (
        <g key={i}>
          <path d={blob(c, r, r * 0.42, 8500 + i * 11, 0.3)} fill="#16261E" />
          <path d={blob([c[0] - 1, c[1] - 1.6], r * 0.8, r * 0.22, 8520 + i * 11, 0.3)} fill="#2A4232" />
        </g>
      ))}
      {TORO.map((x) => <Toro key={x} x={x} lit={lure ? 1 : DAWN[k] > 0.5 ? 0 : 0.35} />)}
      {DEER.map((d, i) => <Deer key={i} {...d} i={i} gone={k >= d.leave && k < 5} />)}

      <path d={`M${STILTS[0]} 236H700V${SHORE + 4}H${STILTS[0]}Z`} fill="#1A2630" opacity={0.6} />
      {STILTS.map((x) => <path key={x} d={`M${x} 234V${SHORE + 4}`} stroke="#8E2A22" strokeWidth={1.6} />)}
      <path d="M538 228H700V236H538Z" fill="#B8352A" />
      <path d="M538 222H700" stroke="#E8E0D0" strokeWidth={1.4} />
      {POSTS.map((x) => <path key={x} d={`M${x} 212V229`} stroke="#C63D2F" strokeWidth={2} />)}
      <path d={CORRIDOR_ROOF} fill="#3A2C26" />
      <path d="M560 208H700" stroke="#6A5448" strokeWidth={0.8} />
      <path d="M588 204H684V212H588Z" fill="#E8E0D0" />
      {[592, 604, 616, 628, 640, 652, 664, 676].map((x) => <path key={x} d={`M${x} 204V212`} stroke="#C63D2F" strokeWidth={2.2} />)}
      <path d={HALL_ROOF} fill="#3A2C26" />
      <path d="M604 184H682M612 179H674" stroke="#6A5448" strokeWidth={0.8} />
      <path d="M636 172L643 166L650 172Z" fill="#2A1F1C" />
      <g className="itsu-fade" style={fade(lure ? 1 : DAWN[k] > 0 ? 0.4 : 0.75)}>
        {LANTERNS.map((x, i) => (
          <g key={x}>
            <circle className="itsu-lamp" cx={x} cy="219" r="9" fill="url(#itsu-lamp)" style={{ '--i': i } as CSSProperties} />
            <rect x={x - 2} y="216" width="4" height="6" rx="1.5" fill="#FFD890" />
          </g>
        ))}
      </g>

      {/* Mar aberto: a faixa até a linha da maré cheia, com as escamas de onda e as fileiras correndo. */}
      <rect y={HORIZON} width={W} height={SHORE - HORIZON + 4} fill="url(#itsu-sea)" />
      <rect className="itsu-fade" y={HORIZON} width={W} height={SHORE - HORIZON + 4} fill="url(#itsu-sea-storm)" style={fade(STORM[k])} />
      <rect className="itsu-fade" y={HORIZON} width={W} height={SHORE - HORIZON + 4} fill="url(#itsu-sea-dawn)" style={fade(DAWN[k])} />
      <rect y={HORIZON} width={W} height={SHORE - HORIZON + 4} fill="url(#itsu-seigaiha)" opacity={0.08} />
      <path d={`M${MOON[0] - 30} ${HORIZON + 2}h60M${MOON[0] - 22} ${HORIZON + 9}h44M${MOON[0] - 26} ${HORIZON + 17}h52M${MOON[0] - 16} ${HORIZON + 26}h32M${MOON[0] - 20} ${HORIZON + 36}h40`}
        stroke="#FFF2CC" strokeWidth={1.4} strokeLinecap="round" className="itsu-fade itsu-glitter" style={fade(MOONLIGHT[k] * 0.6)} />
      {ROWS.map(([y, len, f], i) => (
        <path key={y} className="itsu-wave" d={waves(y, len, SWELL[k] * f)} fill="none" stroke="#BFD6E6" strokeWidth={0.9} opacity={0.35}
          style={{ '--len': `${len}px`, '--speed': `${(6 + i * 2) / (1 + STORM[k])}s` } as CSSProperties} />
      ))}
      <g className="itsu-fade" style={fade(lure ? 0.7 : 0)}>
        {[[40, 228, 160], [300, 238, 200], [520, 226, 150]].map(([x, y, w]) => <ellipse key={x} className="itsu-drift" cx={x + w / 2} cy={y} rx={w / 2} ry="5" fill="#B8C8E8" opacity={0.18} style={{ '--i': x } as CSSProperties} />)}
      </g>
      {every > 0 && BOLTS.map((_, i) => (
        <path key={`${i}-${every}`} className="itsu-bolt" d={`M${[150, 560][i] + 10} ${HORIZON + 1}q-4 8 2 14t-2 14t3 12`} fill="none" stroke="#E8F0FF" strokeWidth={5} strokeLinecap="round" opacity={0.6}
          style={{ '--every': `${every}s`, '--i': i } as CSSProperties} />
      ))}
      <g className="itsu-fade" style={fade(lure ? 1 : 0)} transform="translate(250 228)">
        <Gozabune />
      </g>
      {LIGHTS.map((p, i) => <DragonLight key={i} at={p} i={i} out={i >= LIGHTS_LEFT[k]} />)}

      {/* Banco de areia que a vazante descobre, com poças refletindo o céu, conchas e algas. */}
      <rect y={SHORE - 4} width={W} height={330 - SHORE + 4} fill="url(#itsu-sand)" />
      {PUDDLES.map(([x, y, rx, ry]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#5A6E86" opacity={0.7} />
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#itsu-dawn)" className="itsu-fade" style={fade(DAWN[k] * 0.7)} />
          <path d={`M${x - rx * 0.6} ${y - ry * 0.3}h${rx * 0.5}`} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.4} />
        </g>
      ))}
      {SHELLS.map(([x, y, kind], i) => kind === 0
        ? <path key={i} d={`M${num(x)} ${num(y)}q2 -3 4 0z`} fill="#EDE2CC" />
        : kind === 1
          ? <circle key={i} cx={num(x)} cy={num(y)} r="1.4" fill="#5A5044" />
          : <path key={i} d={`M${num(x)} ${num(y)}q3 -4 6 -1q-2 -3 -5 -4`} fill="none" stroke="#3E5A3A" strokeWidth={0.9} />)}

      <Torii />

      {/* Água da maré cheia sobre o banco e o pé do torii; desce a cada faixa (vazante). */}
      <g className="itsu-tide" style={{ transform: `translateY(${EBB[k]}px)` }}>
        <rect y={SHORE - 6} width={W} height="96" fill="url(#itsu-sea)" />
        <rect className="itsu-fade" y={SHORE - 6} width={W} height="96" fill="url(#itsu-sea-storm)" style={fade(STORM[k])} />
        <rect className="itsu-fade" y={SHORE - 6} width={W} height="96" fill="url(#itsu-sea-dawn)" style={fade(DAWN[k])} />
        <rect y={SHORE} width={W} height="90" fill="url(#itsu-seigaiha)" opacity={0.1} />
        <g clipPath="url(#itsu-near-clip)" opacity={0.22}>
          <Torii mirror />
        </g>
        <path d={waves(SHORE, 36, 1.6)} fill="none" stroke="#E8F0F4" strokeWidth={1.4} opacity={EBB[k] > 0 ? 0.8 : 0.2} />
        {NEAR_ROWS.map(([y, len, f], i) => (
          <g key={y} className="itsu-wave" style={{ '--len': `${len}px`, '--speed': `${(7 + i * 2) / (1 + STORM[k])}s` } as CSSProperties}>
            <path d={waves(y, len, SWELL[k] * f)} fill="none" stroke="#D2E2EC" strokeWidth={1.2} opacity={0.4} />
            {STORM[k] > 0.6 && <path d={claws(y, len, SWELL[k] * f)} fill="none" stroke="#F2F6F8" strokeWidth={1.1} strokeLinecap="round" opacity={0.75} />}
          </g>
        ))}
        <g className="itsu-fade" style={fade(RAIN[k])}>
          {SPLASHES.map(([x, y], i) => <ellipse key={i} className="itsu-splash" cx={num(x)} cy={num(y)} rx="5" ry="1.2" fill="none" stroke="#E8F0F4" strokeWidth={0.7} style={{ '--i': i } as CSSProperties} />)}
        </g>
        <g className="itsu-fade" style={fade(STORM[k] > 0.5 ? STORM[k] : 0)}>
          {SPRAY.map(([x, h, i]) => <path key={i} className="itsu-spray-up" d={`M${x - 3} ${SHORE}q1 ${-h} 3 ${-h * 1.4}q2 ${h * 0.4} 3 ${h * 1.4}Z`} fill="#F2F6F8" opacity={0.8} style={{ '--i': i } as CSSProperties} />)}
        </g>
      </g>

      {/* Na isca: os anéis em volta da joia que boia e o brilho dela na água. */}
      {lure && (
        <g>
          {[0, 1, 2].map((i) => <ellipse key={i} className="itsu-ripple" cx="168" cy="251" rx="18" ry="3.2" fill="none" stroke="#CFE8FF" strokeWidth={0.9} style={{ '--i': i } as CSSProperties} />)}
          <ellipse cx="168" cy="258" rx="5" ry="14" fill="#BFE6FF" opacity={0.18} />
        </g>
      )}
      {k === 5 && (
        <g className="itsu-dawn-in">
          <Kannushi />
        </g>
      )}
    </g>
  )
}

/** Tromba-d'água (tatsumaki) por onde o Ryū sobe do mar ao sair da isca, ou desce ao voltar para ela. */
export function Waterspout({ sink }: { sink: boolean }) {
  const funnel = 'M296 0C320 60 324 140 320 196C318 226 306 246 286 258H376C356 246 344 226 342 196C338 140 342 60 366 0Z'
  return (
    <g className={`itsu-spout ${sink ? 'sink' : 'rise'}`}>
      <defs>
        <clipPath id="itsu-spout-clip"><path d={funnel} /></clipPath>
        <linearGradient id="itsu-spout-fill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5E7480" stopOpacity={0.55} />
          <stop offset=".5" stopColor="#C8DCE6" stopOpacity={0.75} />
          <stop offset="1" stopColor="#5E7480" stopOpacity={0.55} />
        </linearGradient>
      </defs>
      <path d={funnel} fill="url(#itsu-spout-fill)" />
      <g clipPath="url(#itsu-spout-clip)">
        <path className="itsu-twist" d={Array.from({ length: 30 }, (_, k) => `M280 ${k * 22 - 330}l100 -36`).join('')} stroke="#FFFFFF" strokeWidth={2.4} opacity={0.35} />
      </g>
      {[0, 1, 2].map((k) => <ellipse key={k} className="itsu-ring" cx="331" cy="258" rx="60" ry="8" fill="none" stroke="#E6F0F6" strokeWidth={1.4} style={{ '--i': k } as CSSProperties} />)}
      {Array.from({ length: 9 }, (_, k) => (
        <path key={k} className="itsu-spray" d={blob([286 + k * 11, 258 - noise(k + 8100) * 6], 14, 7, 8100 + k * 9, 0.5)} fill="#E6F0F6" opacity={0.7} style={{ '--i': k } as CSSProperties} />
      ))}
    </g>
  )
}
