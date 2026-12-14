import type { CSSProperties } from 'react'
import { blob, noise, num, type Pt } from './art'
import type { DragonEvent } from './Dragon'

/**
 * Cenário do dragão do trovão: Asuka, na província de Yamato, num fim de tarde de verão. Ao fundo, o cone do monte
 * Miwa (o Mimoro), que é ele mesmo o corpo do deus e por isso não tem salão de culto, só o torii ao pé; à esquerda o
 * Toyura-dera, de telhado de telha com os shibi nas pontas da cumeeira; à direita a Ikazuchi-no-oka, a colina do
 * trovão, à beira do rio Asuka com as pedras de travessia; na frente, os arrozais e o dique de terra onde ele pisa.
 *
 * O resto conta a lenda (Nihon Shoki, Yūryaku 7; Nihon Ryōiki I-1): o imperador mandou Chiisakobe no Sugaru trazer o
 * deus do Mimoro, e ele voltou com uma grande serpente que trovejava de olhos faiscando. No Ryōiki, Sugaru corre de
 * faixa vermelha na testa e alabarda de estandarte vermelho, o trovão cai entre o Toyura-dera e a colina, e os
 * sacerdotes o levam num palanquim; o imperador, com medo, o devolve onde caiu, que desde então é a Ikazuchi-no-oka.
 *
 * Na isca é o entardecer abafado antes da tempestade: a bigorna de nuvem sobre o Miwa relampeja por dentro sem som, os
 * vaga-lumes piscam sobre os arrozais, as garças pescam e o palanquim fechado espera no dique (Palanquin), com o
 * estandarte de Sugaru fincado no alto da colina. Acordado, ele traz a tempestade: céu verde-chumbo, chuva, raios caindo
 * na colina e nos arrozais, o rio barrento subindo e o estandarte chicoteando. A cada faixa a tempestade enfraquece; com
 * ele derrotado, o céu limpa num fim de tarde dourado, o vapor sobe dos arrozais, as garças voltam e as libélulas
 * (akitsu, o velho nome do Japão é Akitsushima) voam sobre a água.
 */
const W = 680
const HORIZON = 206
// Cena: 0 é a isca; 1 a 5, as faixas de dano 0 a 4.
const STORM = [0, 1, 0.85, 0.62, 0.38, 0]
const RAIN = [0, 0.8, 0.65, 0.45, 0.2, 0]
const DUSK = [1, 0, 0, 0, 0, 0]
const CLEAR = [0, 0, 0, 0, 0.15, 1]
// Força do vento no estandarte e nas mudas, e quanto o rio já subiu barrento.
const WIND = [0.25, 1, 0.85, 0.6, 0.35, 0.08]
const FLOOD = [0, 0.45, 0.65, 0.8, 0.6, 0.3]
// Intervalo entre os raios (s); na isca só os relâmpagos mudos dentro da bigorna.
const FLASH_EVERY = [0, 3.8, 5.5, 8.5, 0, 0]
export const flashEvery = (s: number, lure: boolean) => FLASH_EVERY[lure ? 0 : s + 1]

// Monte Miwa: cone suave, com a mata cerrada de cedros (sugi) e cipreste.
const MIWA = 'M0 206C34 196 64 178 94 152C118 130 136 104 150 88C158 80 168 80 176 88C196 110 218 138 248 162C274 182 304 194 344 202C360 205 372 206 384 206Z'
const MIWA_TREES = Array.from({ length: 170 }, (_, k): [Pt, number] => [[noise(k + 9000) * 384, 84 + noise(k + 9010) * 124], 3 + noise(k + 9020) * 4])
const FAR_HILLS = 'M300 206C340 192 380 188 420 182C460 176 500 186 540 180C580 174 622 180 680 172V240H300Z'
const NEAR_HILLS = 'M0 222C40 214 80 216 120 210C150 206 180 212 214 216C260 220 300 214 340 216C380 218 410 224 440 236H0Z'
// Ikazuchi-no-oka: colina baixa e arredondada, de mata, com o estandarte no topo.
const HILL = 'M432 236C462 216 496 198 534 184C562 174 590 170 614 178C644 188 664 204 680 212V240H432Z'
const HILL_TREES = Array.from({ length: 90 }, (_, k): [Pt, number] => [[440 + noise(k + 9100) * 240, 178 + noise(k + 9110) * 58], 4 + noise(k + 9120) * 5])
const BANNER: Pt = [590, 172]

// Rio Asuka, raso, com as pedras de travessia (tobi-ishi) e a correnteza.
const RIVER = 'M0 238C100 234 200 240 300 236C400 232 520 238 680 232V248C520 254 400 248 300 252C200 256 100 250 0 254Z'
const FLOW = Array.from({ length: 22 }, (_, k): Pt => [noise(k + 9200) * W, 240 + noise(k + 9210) * 10])
const STONES = Array.from({ length: 7 }, (_, k): Pt => [356 + k * 14, 243 - k * 0.8 + (noise(k + 9220) - 0.5) * 2])
// Arrozais: a faixa de trás, o dique de terra (onde ele pisa) e os de frente, divididos pelos diques baixos (aze).
const BACK_PADDY = 252
const BANK = [262, 278]
const AZE = ['M0 300C120 296 260 302 400 298C520 295 600 300 680 296', 'M210 278L150 330', 'M470 278L540 330']
// Mudas de arroz em fileiras: x, y e tamanho (maiores mais perto).
const SEEDLINGS: [number, number, number][] = [
  ...Array.from({ length: 48 }, (_, k): [number, number, number] => [k * 14 + noise(k + 9300) * 6, BACK_PADDY + 4 + (k % 3) * 2.4, 0.7]),
  ...Array.from({ length: 110 }, (_, k): [number, number, number] => {
    const row = Math.floor(k / 22)
    return [((k % 22) * 32 + (row % 2) * 16 + noise(k + 9310) * 4) % W, 286 + row * 9, 1 + row * 0.15]
  }),
]
// Reflexos de luz na água dos arrozais da frente: x, y e meia largura.
const GLARE = [[90, 288, 34], [330, 312, 52], [600, 290, 30], [250, 296, 24]]

// Toyura-dera: salão (kondō) sobre o embasamento de pedra, pilares vermelhos, paredes brancas e telhado de quatro águas
// de telha cinza, com os shibi (rabo de peixe) nas pontas da cumeeira.
const HALL = { x: 70, base: 226 }
const HALL_ROOF = 'M14 206Q30 204 40 196L52 186H88L100 196Q110 204 126 206L122 208H18Z'
const HALL_UPPER = 'M46 186Q58 182 64 176H76Q82 182 94 186Z'
const SHIBI = 'M0 0C-1 -3 -3 -5 -5 -6C-3 -6 -1 -5 0 -4C0 -6 1 -7 2 -8C2 -5 1 -2 1 0Z'
const PILLARS = [30, 44, 58, 72, 86, 100, 112]
// Nuvens: a bigorna (cumulonimbo) sobre o Miwa na isca, as da tempestade e as cor-de-rosa da tarde limpa.
const ANVIL: [Pt, number, number][] = [[[140, 132], 62, 18], [[180, 128], 50, 16], [[158, 112], 48, 20], [[132, 100], 34, 18], [[186, 98], 36, 20], [[160, 84], 40, 20], [[140, 68], 30, 16], [[180, 66], 32, 18], [[160, 52], 34, 16], [[170, 36], 110, 9], [[120, 30], 60, 7], [[230, 32], 70, 8]]
const HEAT = [[156, 96], [182, 70], [134, 54], [200, 40]]
const STORM_CLOUDS = Array.from({ length: 11 }, (_, k): [Pt, number, number] => [[k * 68 - 10 + noise(k + 9400) * 30, 16 + noise(k + 9410) * 46], 60 + noise(k + 9420) * 40, k])
const CLEAR_CLOUDS: [Pt, number][] = [[[110, 70], 56], [[420, 52], 74], [[600, 96], 44], [[280, 30], 40]]
const RAINDROPS = Array.from({ length: 170 }, (_, k) => `M${num(noise(k + 9500) * (W + 120) - 60)} ${num(noise(k + 9510) * 660 - 330)}l-6 ${num(15 + noise(k + 9520) * 8)}`).join('')
const SPLASHES = Array.from({ length: 40 }, (_, k): Pt => [noise(k + 9530) * W, k < 12 ? BACK_PADDY + 3 + noise(k + 9540) * 6 : 282 + noise(k + 9540) * 46])

// Raio quebrado de (x, 0) até o ponto onde cai, desviando para os lados, com um galho no meio.
const bolt = (x: number, [tx, ty]: Pt, seed: number) => {
  const pts = Array.from({ length: 9 }, (_, k): Pt => {
    const t = (k + 1) / 9
    return [x + (tx - x) * t + (k < 8 ? (noise(seed + k) - 0.5) * 30 : 0), ty * t]
  })
  const [bx, by] = pts[3]
  return `M${x} 0${pts.map(([px, py]) => `L${num(px)} ${num(py)}`).join('')}M${num(bx)} ${num(by)}l${num(-14 - noise(seed + 20) * 10)} 18l5 3l-12 20`
}
// Onde os raios caem: no topo da colina, no Miwa e no arrozal de trás.
const BOLTS = [bolt(600, [596, 176], 9600), bolt(150, [158, 92], 9620), bolt(400, [388, 252], 9640)]
const STRIKE = bolt(110, [70, 300], 9660)

// Vaga-lumes da isca e libélulas (akitsu) da tarde limpa: posição e semente.
const FIREFLIES = Array.from({ length: 26 }, (_, k): Pt => [noise(k + 9700) * W, 236 + noise(k + 9710) * 70])
const DRAGONFLIES = Array.from({ length: 7 }, (_, k): Pt => [60 + noise(k + 9720) * 560, 214 + noise(k + 9730) * 60])
// Garças-brancas (shirasagi) pescando no arrozal: posição, lado e se está de pescoço esticado.
const EGRETS: [number, number, number, boolean][] = [[48, 254, 1, false], [652, 256, -1, true], [600, 302, -1, false], [110, 306, 1, true]]
const STEAM = Array.from({ length: 9 }, (_, k): [Pt, number] => [[30 + k * 76 + noise(k + 9800) * 30, 268 + noise(k + 9810) * 40], 26 + noise(k + 9820) * 16])

// Garça-branca de pé na água: corpo em gota, pescoço em S (ou esticado, bicando), bico amarelo e pernas negras.
function Egret({ x, y, flip, reach, i }: { x: number; y: number; flip: number; reach: boolean; i: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip} 1)`}>
      <ellipse cy="1" rx="7" ry="1.4" fill="#FFFFFF" opacity={0.2} />
      <path d="M-1 0L-1.6 -8M2 0L1.8 -8" stroke="#1A1A1A" strokeWidth={0.8} />
      <path d="M-7 -12C-6 -16 0 -17 5 -14C8 -12 8 -9 5 -8C0 -7 -5 -8 -7 -12Z" fill="#F6F6F0" />
      <path d="M-7 -12C-10 -11 -12 -9 -13 -6" stroke="#E8E8E0" strokeWidth={1} strokeLinecap="round" />
      <g className={reach ? 'asuka-peck' : undefined} style={{ '--i': i } as CSSProperties}>
        <path d={reach ? 'M4 -14C8 -16 12 -14 14 -10C15 -8 15 -6 16 -4' : 'M4 -14C2 -18 4 -22 7 -24C10 -26 10 -29 8 -31'} fill="none" stroke="#F6F6F0" strokeWidth={2} strokeLinecap="round" />
        <path d={reach ? 'M16 -4l6 3l-6 -1Z' : 'M8 -31l7 1.4l-7 0.6Z'} fill="#E8C040" />
        <circle cx={reach ? 15 : 8.4} cy={reach ? -5.4 : -31.4} r="0.5" fill="#1A1A1A" />
      </g>
    </g>
  )
}

// Libélula vista de cima: corpo fino com o tórax e quatro asas translúcidas que vibram.
function Dragonfly({ at: [x, y], i }: { at: Pt; i: number }) {
  return (
    <g className="asuka-hover" style={{ '--i': i } as CSSProperties}>
      <g transform={`translate(${num(x)} ${num(y)}) rotate(${num((noise(i + 9740) - 0.5) * 40)})`}>
        <g className="asuka-buzz" fill="#E8F0F4" opacity={0.55}>
          <ellipse cx="-3" cy="-4" rx="1.4" ry="4.4" transform="rotate(-20 -3 -1)" />
          <ellipse cx="3" cy="-4" rx="1.4" ry="4.4" transform="rotate(20 3 -1)" />
          <ellipse cx="-3" cy="2" rx="1.2" ry="3.6" transform="rotate(30 -3 0)" />
          <ellipse cx="3" cy="2" rx="1.2" ry="3.6" transform="rotate(-30 3 0)" />
        </g>
        <path d="M0 -2V10" stroke="#C0602A" strokeWidth={1.1} strokeLinecap="round" />
        <circle cy="-2.4" r="1.3" fill="#8A3A1A" />
      </g>
    </g>
  )
}

/**
 * Estandarte de Sugaru: a alabarda (hoko) fincada no alto da colina, com a lâmina no topo e a longa faixa vermelha (o
 * "赤い幡桙" do Ryōiki) presa na travessa, ondulando com o vento da cena; rasga na tempestade e fica de pé no fim.
 */
function Banner({ wind, torn }: { wind: number; torn: boolean }) {
  return (
    <g transform={`translate(${BANNER[0]} ${BANNER[1]})`}>
      <path d="M0 2V-58" stroke="#3A2A1A" strokeWidth={1.6} />
      <path d="M-1.4 -58L0 -70L1.4 -58Z" fill="#C8CCD0" stroke="#6A6E72" strokeWidth={0.4} />
      <path d="M-5 -58H5" stroke="#3A2A1A" strokeWidth={1.2} />
      <g className="asuka-flag" style={{ '--wind': wind } as CSSProperties}>
        <path d={torn ? 'M1 -57H17L18 -30L14 -26L16 -20L11 -16L13 -10L9 -12Q4 -20 1 -24Z' : 'M1 -57H17C18 -44 17 -30 18 -14Q10 -10 4 -12Q2 -30 1 -57Z'} fill="#C8281E" stroke="#7A1410" strokeWidth={0.5} />
        <path d="M3 -50H15M3 -40H15" stroke="#E8604A" strokeWidth={0.7} opacity={0.6} />
      </g>
    </g>
  )
}

// Toyura-dera: o salão com as lanternas da varanda, acesas no entardecer e na tarde limpa.
function Temple({ lit }: { lit: number }) {
  const { x, base } = HALL
  return (
    <g>
      <path d={`M${x - 56} ${base}H${x + 56}V${base + 4}H${x - 56}Z`} fill="#8A8478" />
      <path d={`M${x - 46} ${base}V${base - 18}H${x + 46}V${base}Z`} fill="#E8E2D2" />
      {PILLARS.map((px) => <path key={px} d={`M${px} ${base}V${base - 18}`} stroke="#A8342A" strokeWidth={2} />)}
      <path d={`M${x - 46} ${base - 18}H${x + 46}`} stroke="#A8342A" strokeWidth={2.4} />
      <path d={`M${x - 12} ${base}V${base - 14}H${x + 12}V${base}`} fill="#3A2C22" />
      <path d={HALL_ROOF} fill="#5A5E62" />
      <path d="M20 206H120" stroke="#3A3E42" strokeWidth={1.2} />
      {Array.from({ length: 17 }, (_, k) => <path key={k} d={`M${24 + k * 6} 205L${30 + k * 5} 196`} stroke="#4A4E52" strokeWidth={0.5} opacity={0.7} />)}
      <path d={HALL_UPPER} fill="#4E5256" />
      <path d="M64 176H76" stroke="#2E3236" strokeWidth={1.6} />
      <g transform="translate(64 176)"><path d={SHIBI} fill="#C8A848" transform="scale(-1 1)" /></g>
      <g transform="translate(76 176)"><path d={SHIBI} fill="#C8A848" /></g>
      {[38, 102].map((lx, i) => (
        <g key={lx} className="asuka-fade" style={{ opacity: lit }}>
          <circle className="asuka-lamp" cx={lx} cy={base - 8} r="8" fill="url(#asuka-lamp)" style={{ '--i': i } as CSSProperties} />
          <rect x={lx - 1.6} y={base - 11} width="3.2" height="5" rx="1" fill="#FFD890" />
        </g>
      ))}
    </g>
  )
}

/**
 * Palanquim (koshi) em que os sacerdotes levaram o trovão e o devolveram à colina: caixa de hinoki sobre as duas
 * varas, porta de treliça, telhado de duas águas, a corda sagrada (shimenawa) com as tiras shide e o gohei no alto. Na
 * isca a luz amarela do deus vaza pelas frestas e ele estremece com o trovão abafado; no despertar, as tábuas voam;
 * na volta, ele se refaz.
 */
const PIECES: [string, number, number, number][] = [
  ['M-26 -44L0 -58L26 -44L22 -42L0 -53L-22 -42Z', -30, -90, -160],
  ['M-20 -42H-6V-6H-20Z', -70, -30, -220],
  ['M6 -42H20V-6H6Z', 70, -40, 200],
  ['M-6 -42H6V-6H-6Z', 10, -110, 300],
  ['M-44 -10H44V-6H-44Z', 30, 30, 40],
]
export function Palanquin({ state }: { state: 'closed' | 'burst' | 'return' }) {
  return (
    <g transform="translate(322 270) scale(1.5)" className={`asuka-koshi ${state}`}>
      <ellipse cy="2" rx="46" ry="4" fill="#1A1410" opacity={0.35} />
      <circle cy="-26" r="54" fill="url(#asuka-god-glow)" className="asuka-koshi-glow" />
      {state === 'burst' && <circle cy="-26" r="90" fill="#FFF8D8" className="asuka-burst-flash" />}
      {PIECES.map(([d, x, y, r], k) => (
        <path key={k} className="asuka-piece" d={d} fill={k === 0 ? '#5A3E28' : '#B88A58'} stroke="#5A3E24" strokeWidth={0.6}
          style={{ '--x': `${x}px`, '--y': `${y}px`, '--r': `${r}deg` } as CSSProperties} />
      ))}
      <g className="asuka-koshi-body">
        <path d="M-50 -8H50" stroke="#6A4A2E" strokeWidth={3} strokeLinecap="round" />
        <path d="M-50 -8H50" stroke="#C49868" strokeWidth={1} strokeLinecap="round" opacity={0.6} transform="translate(0 -0.8)" />
        <path d="M-22 -6V2M22 -6V2" stroke="#4A3420" strokeWidth={2.4} />
        <path d="M-22 -42H22V-6H-22Z" fill="#C8986A" stroke="#5A3E24" strokeWidth={0.8} />
        {[-14, -8, 8, 14].map((x) => <path key={x} d={`M${x} -42V-6`} stroke="#9A7048" strokeWidth={0.6} />)}
        {/* Porta de treliça com a luz do deus vazando pelos vãos. */}
        <path d="M-7 -38H7V-8H-7Z" fill="#FFE070" className="asuka-leak" />
        <path d="M-7 -38H7V-8H-7ZM-7 -31H7M-7 -24H7M-7 -17H7M-3.5 -38V-8M0 -38V-8M3.5 -38V-8" fill="none" stroke="#5A3E24" strokeWidth={0.9} />
        <path d="M-22 -42H22" stroke="#FFE070" strokeWidth={0.8} className="asuka-leak" />
        <path d="M-26 -44L0 -58L26 -44L22 -42L0 -53L-22 -42Z" fill="#5A3E28" />
        <path d="M-26 -44L0 -58L26 -44" fill="none" stroke="#3A2818" strokeWidth={1} />
        <path d="M-3 -58V-62M3 -58V-62M-5 -62H5" stroke="#3A2818" strokeWidth={1.2} />
        {/* Gohei: o bastão com as tiras de papel em zigue-zague. */}
        <path d="M0 -62V-74" stroke="#C8A878" strokeWidth={1} />
        <path d="M0 -74l-3 4l2 1l-3 5M0 -74l3 4l-2 1l3 5" fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinejoin="bevel" />
        {/* Shimenawa: a corda de palha torcida em volta da caixa, com quatro shide. */}
        <path d="M-24 -38Q0 -33 24 -38" fill="none" stroke="#C8B070" strokeWidth={2.4} />
        <path d="M-20 -37.4l3 -1.6M-12 -36l3 -1.6M-4 -35.2l3 -1.6M4 -35.2l3 -1.6M12 -36l3 -1.6M20 -37.4l3 -1.6" stroke="#8A7440" strokeWidth={0.7} />
        {[-14, -4, 6, 16].map((x) => <path key={x} d={`M${x} -35l-1.4 3l1.2 0.6l-1.4 3.4`} fill="none" stroke="#FFFFFF" strokeWidth={1.1} />)}
      </g>
    </g>
  )
}

/**
 * Cenário completo atrás do dragão do trovão; com front, só o que passa na frente dele: o clarão do raio, a chuva e,
 * no ataque, o raio que cai do lado do aluno.
 */
export function Asuka({ s, lure, event, front }: { s: number; lure: boolean; event: DragonEvent | null; front?: boolean }) {
  const k = lure ? 0 : s + 1
  const every = FLASH_EVERY[k]
  const fade = (o: number) => ({ opacity: o })
  if (front) return (
    <g>
      {every > 0 && <rect key={every} className="itsu-bolt" width={W} height="330" fill="#F2F0D8" style={{ '--every': `${every}s`, '--i': 0, '--peak': 0.25 } as CSSProperties} />}
      <g style={fade(RAIN[k])} className="asuka-fade">
        <path className="itsu-rain" d={RAINDROPS} stroke="#C8D2C8" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
      </g>
      {!lure && event?.kind === 'attack' && (
        <g key={event.id} className="itsu-strike">
          <rect width={W} height="330" fill="#FFF8D8" />
          <path d={STRIKE} fill="none" stroke="#FFE68A" strokeWidth={6} opacity={0.5} strokeLinejoin="round" />
          <path d={STRIKE} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinejoin="round" />
          <ellipse cx="70" cy="300" rx="30" ry="6" fill="#FFF4C0" opacity={0.8} />
        </g>
      )}
    </g>
  )

  return (
    <g>
      <defs>
        <linearGradient id="asuka-dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A3466" />
          <stop offset=".55" stopColor="#B0607A" />
          <stop offset=".85" stopColor="#EE9A5E" />
          <stop offset="1" stopColor="#F6C27A" />
        </linearGradient>
        <linearGradient id="asuka-storm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1C2220" />
          <stop offset=".6" stopColor="#34403A" />
          <stop offset="1" stopColor="#56645A" />
        </linearGradient>
        <linearGradient id="asuka-clear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E8CC0" />
          <stop offset=".6" stopColor="#B8C8D0" />
          <stop offset=".88" stopColor="#F2D49A" />
          <stop offset="1" stopColor="#F8DCA0" />
        </linearGradient>
        <linearGradient id="asuka-anvil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F8D2B8" />
          <stop offset=".5" stopColor="#C88A9A" />
          <stop offset="1" stopColor="#5A4A6A" />
        </linearGradient>
        <linearGradient id="asuka-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#262C2A" />
          <stop offset="1" stopColor="#4A5650" />
        </linearGradient>
        <linearGradient id="asuka-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A6A8A" />
          <stop offset="1" stopColor="#3A3A54" />
        </linearGradient>
        <linearGradient id="asuka-mud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A6444" />
          <stop offset="1" stopColor="#4A3A26" />
        </linearGradient>
        <linearGradient id="asuka-bank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6E5A3E" />
          <stop offset=".4" stopColor="#5A4830" />
          <stop offset="1" stopColor="#3E3222" />
        </linearGradient>
        <radialGradient id="asuka-heat">
          <stop offset="0" stopColor="#FFF4D0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFC8E0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="asuka-lamp">
          <stop offset="0" stopColor="#FFD890" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFB050" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="asuka-firefly">
          <stop offset="0" stopColor="#E8FF9A" stopOpacity={1} />
          <stop offset="1" stopColor="#B8F060" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="asuka-god-glow">
          <stop offset="0" stopColor="#FFE88A" stopOpacity={0.6} />
          <stop offset=".5" stopColor="#FFD040" stopOpacity={0.16} />
          <stop offset="1" stopColor="#FFD040" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="asuka-sun">
          <stop offset="0" stopColor="#FFF0C0" stopOpacity={0.9} />
          <stop offset=".4" stopColor="#FFD890" stopOpacity={0.3} />
          <stop offset="1" stopColor="#FFD890" stopOpacity={0} />
        </radialGradient>
        <clipPath id="asuka-miwa-clip"><path d={MIWA} /></clipPath>
        <clipPath id="asuka-hill-clip"><path d={HILL} /></clipPath>
      </defs>

      {/* Céu: entardecer abafado, tempestade e a tarde limpa, um sobre o outro. */}
      <rect width={W} height={HORIZON + 30} fill="url(#asuka-dusk)" />
      <rect className="asuka-fade" width={W} height={HORIZON + 30} fill="url(#asuka-storm)" style={fade(STORM[k])} />
      <rect className="asuka-fade" width={W} height={HORIZON + 30} fill="url(#asuka-clear)" style={fade(CLEAR[k])} />
      <g className="asuka-fade" style={fade(CLEAR[k])}>
        <circle cx="560" cy="150" r="90" fill="url(#asuka-sun)" />
        {CLEAR_CLOUDS.map(([c, r], i) => <path key={i} className="itsu-drift" d={blob(c, r, r * 0.18, 9850 + i * 20, 0.4)} fill="#F8E4D0" opacity={0.75} style={{ '--i': i } as CSSProperties} />)}
      </g>

      {/* Bigorna do cumulonimbo sobre o Miwa, que relampeja por dentro sem trovão. */}
      <g className="asuka-fade" style={fade(DUSK[k])}>
        {/* Cada bolo com a base na sombra, que o de cima cobre: a torre ganha volume em vez de discos chapados. */}
        {ANVIL.map(([c, rx, ry], i) => (
          <g key={i}>
            <path d={blob(c, rx, ry, 9870 + i * 13, 0.35)} fill="url(#asuka-anvil)" />
            <path d={blob([c[0] + rx * 0.08, c[1] + ry * 0.45], rx * 0.85, ry * 0.5, 9880 + i * 13, 0.3)} fill="#5A4468" opacity={0.45} />
          </g>
        ))}
        {HEAT.map(([x, y], i) => <circle key={i} className="asuka-heat" cx={x} cy={y} r="26" fill="url(#asuka-heat)" style={{ '--i': i } as CSSProperties} />)}
        <path d="M60 38C120 30 200 26 260 32" fill="none" stroke="#FFE0C8" strokeWidth={1.2} opacity={0.5} />
      </g>
      <g className="asuka-fade" style={fade(STORM[k])}>
        {STORM_CLOUDS.map(([c, r, i]) => (
          <g key={i} className="itsu-drift" style={{ '--i': i } as CSSProperties}>
            <path d={blob(c, r, r * 0.42, 9900 + i * 20, 0.45)} fill="url(#asuka-cloud)" />
            <path d={blob([c[0] + 6, c[1] + 10], r * 0.7, r * 0.22, 9950 + i * 20, 0.4)} fill="#5E6A62" opacity={0.5} />
          </g>
        ))}
      </g>
      {every > 0 && BOLTS.map((d, i) => (
        <g key={`${i}-${every}`} className="itsu-bolt" style={{ '--every': `${every}s`, '--i': i } as CSSProperties}>
          <path d={d} fill="none" stroke="#FFE68A" strokeWidth={4} opacity={0.45} strokeLinejoin="round" />
          <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinejoin="round" />
        </g>
      ))}

      {/* Monte Miwa coberto de mata, com o torii ao pé; as colinas de Asuka à direita. */}
      <path d={FAR_HILLS} fill="#3A4A44" />
      <path d={MIWA} fill="#1E2E26" />
      <g clipPath="url(#asuka-miwa-clip)">
        {MIWA_TREES.map(([c, r], i) => <path key={i} d={`M${num(c[0])} ${num(c[1] - r * 1.6)}L${num(c[0] + r)} ${num(c[1] + r)}H${num(c[0] - r)}Z`} fill={i % 3 ? '#243A2E' : '#1A2A22'} />)}
        <rect width={W} height={HORIZON} fill="#E89A70" className="asuka-fade" style={fade(DUSK[k] * 0.18 + CLEAR[k] * 0.12)} />
        <rect width={W} height={HORIZON} fill="url(#asuka-storm)" className="asuka-fade" style={fade(STORM[k] * 0.4)} />
      </g>
      <g transform="translate(206 204)">
        <path d="M-6 0V-10M6 0V-10" stroke="#3A2A20" strokeWidth={1.4} />
        <path d="M-9 -10.6Q0 -12 9 -10.6L9.6 -12.4Q0 -13.6 -9.6 -12.4Z" fill="#2A201A" />
        <path d="M-7 -8H7" stroke="#3A2A20" strokeWidth={0.9} />
      </g>
      <path d={NEAR_HILLS} fill="#2E3E30" />
      <Temple lit={lure ? 1 : CLEAR[k] > 0.5 ? 0.5 : 0.2} />

      {/* Ikazuchi-no-oka, com a mata e o estandarte de Sugaru no alto. */}
      <path d={HILL} fill="#24382A" />
      <g clipPath="url(#asuka-hill-clip)">
        {HILL_TREES.map(([c, r], i) => <path key={i} d={blob(c, r, r * 0.8, 9960 + i, 0.4)} fill={i % 3 === 0 ? '#34503A' : i % 3 === 1 ? '#2A4430' : '#1E3424'} />)}
        <rect y="160" width={W} height="80" fill="#E89A70" className="asuka-fade" style={fade(DUSK[k] * 0.16 + CLEAR[k] * 0.14)} />
      </g>
      <Banner wind={WIND[k]} torn={k >= 2 && k < 5} />

      {/* Rio Asuka: correnteza, pedras de travessia e, na tempestade, a cheia barrenta. */}
      <path d={RIVER} fill="url(#asuka-water)" />
      <path className="asuka-fade" d={RIVER} fill="url(#asuka-mud)" style={fade(FLOOD[k])} />
      {FLOW.map(([x, y], i) => (
        <path key={i} className="asuka-flow" d={`M${num(x)} ${num(y)}h${num(8 + noise(i + 9230) * 10)}`} stroke="#E8ECF0" strokeWidth={0.8} strokeLinecap="round" opacity={0.4}
          style={{ '--i': i, '--speed': `${3 / (1 + STORM[k] * 2)}s` } as CSSProperties} />
      ))}
      {STONES.map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={num(x)} cy={num(y)} rx="5.4" ry="2.2" fill="#8A8478" />
          <path d={`M${num(x - 4)} ${num(y - 0.8)}q4 -2 8 0`} stroke="#B8B2A4" strokeWidth={0.7} fill="none" />
          <path className="asuka-fade" d={`M${num(x - 6)} ${num(y + 1.4)}q6 2 12 0`} stroke="#F0F0E8" strokeWidth={0.8} fill="none" style={fade(STORM[k])} />
        </g>
      ))}

      {/* Arrozal de trás, o dique onde ele pisa e os arrozais da frente, com a água espelhando o céu. */}
      <rect y={BACK_PADDY - 2} width={W} height={BANK[0] - BACK_PADDY + 2} fill="url(#asuka-water)" />
      <rect className="asuka-fade" y={BACK_PADDY - 2} width={W} height={BANK[0] - BACK_PADDY + 2} fill="url(#asuka-dusk)" style={fade(DUSK[k] * 0.5)} />
      <rect className="asuka-fade" y={BACK_PADDY - 2} width={W} height={BANK[0] - BACK_PADDY + 2} fill="url(#asuka-clear)" style={fade(CLEAR[k] * 0.5)} />
      <path d={`M0 ${BACK_PADDY - 2}H${W}`} stroke="#4A3C2A" strokeWidth={1.6} />
      <rect y={BANK[0]} width={W} height={BANK[1] - BANK[0]} fill="url(#asuka-bank)" />
      <path d={`M0 ${BANK[0]}C120 ${BANK[0] - 1.5} 300 ${BANK[0] + 1} 680 ${BANK[0] - 1}`} stroke="#8A7454" strokeWidth={1.2} fill="none" />
      {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${num(noise(i + 9240) * W)} ${num(BANK[0] + 2 + noise(i + 9250) * 13)}q1.6 -3 3.2 0`} stroke="#4E6A36" strokeWidth={0.8} fill="none" />)}
      <rect y={BANK[1]} width={W} height={330 - BANK[1]} fill="url(#asuka-water)" />
      <rect className="asuka-fade" y={BANK[1]} width={W} height={330 - BANK[1]} fill="url(#asuka-dusk)" style={fade(DUSK[k] * 0.55)} />
      <rect className="asuka-fade" y={BANK[1]} width={W} height={330 - BANK[1]} fill="url(#asuka-storm)" style={fade(STORM[k] * 0.5)} />
      <rect className="asuka-fade" y={BANK[1]} width={W} height={330 - BANK[1]} fill="url(#asuka-clear)" style={fade(CLEAR[k] * 0.6)} />
      {GLARE.map(([x, y, rx]) => <path key={x} d={`M${x - rx} ${y}h${rx * 2}`} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.3} />)}
      {AZE.map((d) => <path key={d} d={d} fill="none" stroke="#4A3C2A" strokeWidth={3.2} strokeLinecap="round" />)}
      {AZE.map((d) => <path key={`${d}-top`} d={d} fill="none" stroke="#7A6448" strokeWidth={1} strokeLinecap="round" transform="translate(0 -1.2)" />)}
      <g className="asuka-sway" style={{ '--wind': WIND[k] } as CSSProperties}>
        {SEEDLINGS.map(([x, y, size], i) => (
          <path key={i} d={`M${num(x)} ${y}q${num(-1.4 * size)} ${num(-4 * size)} ${num(-2.6 * size)} ${num(-6 * size)}M${num(x)} ${y}q${num(0.4 * size)} ${num(-4 * size)} ${num(1.6 * size)} ${num(-6.6 * size)}M${num(x)} ${y}v${num(-5 * size)}`}
            fill="none" stroke={i % 2 ? '#5E8A3A' : '#4A7A30'} strokeWidth={0.8} strokeLinecap="round" />
        ))}
      </g>

      {/* Chuva batendo nos arrozais. */}
      <g className="asuka-fade" style={fade(RAIN[k])}>
        {SPLASHES.map(([x, y], i) => <ellipse key={i} className="itsu-splash" cx={num(x)} cy={num(y)} rx="4.4" ry="1" fill="none" stroke="#E8F0EC" strokeWidth={0.7} style={{ '--i': i } as CSSProperties} />)}
      </g>
      {every > 0 && (
        <g key={`ground-${every}`} className="itsu-bolt" style={{ '--every': `${every}s`, '--i': 2 } as CSSProperties}>
          <ellipse cx="388" cy="254" rx="22" ry="4" fill="#FFF4C0" opacity={0.8} />
        </g>
      )}

      {/* Garças pescando (fogem na tempestade e voltam), vaga-lumes do entardecer, libélulas e vapor da tarde limpa. */}
      <g className="asuka-fade" style={fade(k === 0 || k === 5 ? 1 : 0)}>
        {EGRETS.map(([x, y, flip, reach], i) => <Egret key={i} x={x} y={y} flip={flip} reach={reach} i={i} />)}
      </g>
      <g className="asuka-fade" style={fade(DUSK[k])}>
        {FIREFLIES.map(([x, y], i) => <circle key={i} className="asuka-firefly" cx={num(x)} cy={num(y)} r="3.4" fill="url(#asuka-firefly)" style={{ '--i': i } as CSSProperties} />)}
      </g>
      {k === 5 && (
        <g className="itsu-dawn-in">
          {STEAM.map(([c, r], i) => <path key={i} className="asuka-steam" d={blob(c, r, r * 0.22, 9990 + i * 7, 0.4)} fill="#F8F0E0" style={{ '--i': i } as CSSProperties} />)}
          {DRAGONFLIES.map((p, i) => <Dragonfly key={i} at={p} i={i} />)}
        </g>
      )}
    </g>
  )
}
