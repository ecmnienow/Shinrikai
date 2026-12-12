import type { CSSProperties } from 'react'
import { blob, noise, num, samples, STILL, type Pt } from './art'
import { Layer } from './Graveyard'

/**
 * Zona industrial de Keihin (京浜工業地帯), na baía de Tóquio entre Kawasaki e Yokohama, à noite: o "kōjō yakei", a
 * paisagem das refinarias acesas que se visita de barco. Por ela o dragão cibernético caminha, saído da doca da
 * fábrica onde foi montado. Ao fundo, sob o céu alaranjado pela poluição, as torres de destilação com as plataformas
 * acesas, as chaminés listradas com a luz vermelha de aviação, as esferas de gás, a torre do flare com a chama e o
 * reflexo das luzes no canal; no meio, o cais com os tanques, a tubovia sobre cavaletes, os postes de sódio e as placas
 * 高圧ガス (gás de alta pressão), 火気厳禁 (proibido fogo) e 危険 (perigo); mais perto, a cerca de tela com 立入禁止
 * (entrada proibida) e o transformador; na frente, o concreto molhado com a faixa amarela, poças com o reflexo do neon,
 * porcas e parafusos soltos. Chove fino. A cada faixa de dano o alarme gira mais (giroflex nos tanques e o céu tingido de
 * vermelho), o flare cresce, o vapor escapa, o transformador solta faíscas e um cano rompido pega fogo; derrotado, o
 * alarme cala e só o vapor sobe. Calmo (calm, na isca), a fábrica só trabalha: luzes acesas, flare baixo, sem alarme.
 * As camadas correm em parallax (Layer).
 */
const W = 680
const HORIZON = 226
const QUAY = 262
const SKY_DARK = '#080B13'
const STRUCT = '#0B0F18'
const MIDC = '#0F1520'
const RAIL = '#1A2230'
const SODIUM = '#FFB25A'
const WHITE = '#F4F1E0'
const JP = "'Noto Sans JP', 'Yu Gothic', 'Meiryo', sans-serif"

// Fundo: torres de destilação (x, largura, altura), chaminés, esferas de gás (x, raio) e a torre do flare.
const TOWERS = [[34, 9, 72], [48, 6, 50], [146, 11, 88], [161, 7, 62], [296, 9, 80], [414, 13, 98], [430, 7, 66], [602, 10, 84]]
const CHIMNEYS = [[92, 6, 120], [246, 7, 134], [368, 5, 106], [520, 6, 142], [646, 6, 112]]
const SPHERES = [[196, 15], [228, 12], [466, 17], [500, 13]]
const FLARE_X = 566
const FLARE_TOP = 104
// Casario baixo da fábrica na linha do horizonte, em degraus, com as pontas na mesma altura para emendar.
const SKYLINE = (() => {
  let x = 0
  const steps: string[] = []
  for (let k = 0; x < W; k++) {
    const w = 14 + noise(k + 3000) * 26
    steps.push(`H${num(Math.min(W, x))}V${num(HORIZON - 6 - noise(k + 3010) * 18)}`)
    x += w
  }
  return `M0 ${HORIZON}V${HORIZON - 10}${steps.join('')}H${W}V${HORIZON}Z`
})()
// Luzes das estruturas: (x, y, branca?) espalhadas nas torres e chaminés, e as do casario.
const LIGHTS: [number, number, boolean][] = [
  ...TOWERS.flatMap(([x, w, h], k) => samples(Math.floor(h / 8)).slice(1, -1).map((u, j): [number, number, boolean] => [x + (noise(k * 31 + j) - 0.5) * w * 1.6, HORIZON - u * h, noise(k * 31 + j + 7) > 0.65])),
  ...samples(70).map((u, k): [number, number, boolean] => [u * W, HORIZON - 3 - noise(k + 3100) * 14, noise(k + 3120) > 0.75]),
]

function FarLayer({ s, calm }: { s: number; calm?: boolean }) {
  const flare = calm || s === 4 ? 0.6 : 0.9 + Math.min(s, 3) * 0.35
  return (
    <g>
      <path d={SKYLINE} fill={STRUCT} />
      {SPHERES.map(([x, r], k) => (
        <g key={k} fill={STRUCT}>
          <path d={`M${x - r * 0.7} ${HORIZON}L${x - r * 0.5} ${HORIZON - r - 6}M${x + r * 0.7} ${HORIZON}L${x + r * 0.5} ${HORIZON - r - 6}M${x} ${HORIZON}V${HORIZON - 8}`} stroke={STRUCT} strokeWidth={1.6} />
          <circle cx={x} cy={HORIZON - r - 8} r={r} />
          <path d={`M${x - r * 0.8} ${HORIZON - r - 12}A${r} ${r} 0 0 1 ${x + r * 0.3} ${HORIZON - r * 2 - 6}`} fill="none" stroke={SODIUM} strokeWidth={0.6} opacity={0.35} />
          <circle cx={x} cy={HORIZON - r * 2 - 8} r={0.9} fill={WHITE} opacity={0.9} />
        </g>
      ))}
      {TOWERS.map(([x, w, h], k) => (
        <g key={k}>
          <path d={`M${x - w / 2} ${HORIZON}V${HORIZON - h + 4}Q${x} ${HORIZON - h - 3} ${x + w / 2} ${HORIZON - h + 4}V${HORIZON}Z`} fill={STRUCT} />
          <path d={samples(Math.floor(h / 16)).slice(1, -1).map((u) => `M${num(x - w / 2 - 3)} ${num(HORIZON - u * h)}H${num(x + w / 2 + 3)}`).join('')} stroke="#3A2E28" strokeWidth={0.8} />
          <path d={`M${x + w / 2 + 1.5} ${HORIZON}V${HORIZON - h + 8}`} stroke="#2A2420" strokeWidth={0.6} strokeDasharray="1 1.4" />
        </g>
      ))}
      {CHIMNEYS.map(([x, w, h], k) => (
        <g key={k}>
          <path d={`M${x - w / 2 - 1} ${HORIZON}L${x - w / 2} ${HORIZON - h}H${x + w / 2}L${x + w / 2 + 1} ${HORIZON}Z`} fill={STRUCT} />
          {/* Faixas vermelhas e brancas do alto, mal acesas pelo sódio. */}
          {[0, 1, 2].map((b) => <rect key={b} x={x - w / 2} y={HORIZON - h + 4 + b * 10} width={w} height={5} fill={b % 2 ? '#3A3A40' : '#4A1A1A'} opacity={0.8} />)}
          <circle cx={x} cy={HORIZON - h - 1.5} r={1.4} fill="#FF3030">
            {!STILL && <animate attributeName="opacity" values="1;0.15;1" dur={`${num(1.6 + noise(k + 3200) * 0.8)}s`} repeatCount="indefinite" />}
          </circle>
          {/* Fumaça clara que o vento deita para trás. */}
          <path d={blob([x + 26, HORIZON - h - 10], 30, 6, 3300 + k * 9, 0.4)} fill="#5A5048" opacity={0.18} />
        </g>
      ))}
      {/* Torre do flare em treliça, com a chama no alto (maior quanto mais o alarme sobe). */}
      <g stroke={STRUCT} strokeWidth={1.4} fill="none">
        <path d={`M${FLARE_X - 9} ${HORIZON}L${FLARE_X - 2} ${FLARE_TOP}M${FLARE_X + 9} ${HORIZON}L${FLARE_X + 2} ${FLARE_TOP}`} />
        <path d={samples(10).slice(1, -1).map((u) => `M${num(FLARE_X - 9 + 7 * u)} ${num(HORIZON - u * (HORIZON - FLARE_TOP))}L${num(FLARE_X + 9 - 7 * (u + 0.1))} ${num(HORIZON - (u + 0.1) * (HORIZON - FLARE_TOP))}`).join('')} strokeWidth={0.7} />
      </g>
      <g transform={`translate(${FLARE_X} ${FLARE_TOP}) scale(${num(flare)})`}>
        <circle r={22} fill="url(#keihin-flareglow)" />
        <path d="M0 0C-6 -6 -4 -14 0 -22C2 -14 6 -8 0 0Z" fill="#FF8A2A">
          {!STILL && <animate attributeName="d" values="M0 0C-6 -6 -4 -14 0 -22C2 -14 6 -8 0 0Z;M0 0C-7 -5 -2 -16 3 -24C3 -14 6 -7 0 0Z;M0 0C-5 -7 -6 -12 -2 -20C2 -13 7 -9 0 0Z;M0 0C-6 -6 -4 -14 0 -22C2 -14 6 -8 0 0Z" dur="0.7s" repeatCount="indefinite" />}
        </path>
        <path d="M0 0C-3 -4 -2 -9 0 -13C1 -9 3 -5 0 0Z" fill="#FFE8A0" />
      </g>
      {LIGHTS.map(([x, y, white], k) => <circle key={k} cx={num(x)} cy={num(y)} r={white ? 0.7 : 0.9} fill={white ? WHITE : SODIUM} opacity={num(0.55 + noise(k + 3400) * 0.45)} />)}
      {/* Reflexo das luzes no canal, em riscos que tremem com a água. */}
      <g stroke={SODIUM} strokeLinecap="round" opacity={0.35}>
        {LIGHTS.filter((_, k) => k % 3 === 0).map(([x], k) => (
          <path key={k} d={`M${num(x)} ${HORIZON + 3 + noise(k + 3500) * 4}v${num(4 + noise(k + 3510) * 10)}`} strokeWidth={0.9} strokeDasharray="2 1.6">
            {!STILL && <animate attributeName="stroke-dashoffset" values="0;3.6" dur={`${num(0.8 + noise(k + 3520) * 0.8)}s`} repeatCount="indefinite" />}
          </path>
        ))}
      </g>
      <path d={`M${FLARE_X - 8} ${HORIZON + 4}h16l6 28h-28Z`} fill="#FF8A2A" opacity={0.12 * flare} />
    </g>
  )
}

// Meio: tanques do cais (x, largura, altura), cavaletes da tubovia, postes de sódio e placas (x, y, texto, fundo, letra).
const TANKS = [[64, 70, 44], [250, 92, 52], [524, 80, 48]]
const TRESTLES = samples(10).slice(0, -1).map((u) => u * W + 20)
const LAMPS = [142, 352, 610]
const SIGNS: [number, number, string, string, string][] = [[176, 244, '高圧ガス', '#F2C230', '#111111'], [430, 240, '火気厳禁', '#C8281E', '#FFFFFF'], [632, 246, '危険', '#F2C230', '#111111']]
// Giroflex do alarme no alto dos tanques e o vapor que escapa (x, base) por faixa.
const BEACONS: Pt[] = [[64, QUAY - 50], [250, QUAY - 58], [524, QUAY - 54]]
const VENTS: Pt[] = [[300, QUAY - 54], [196, 232], [560, QUAY - 50], [462, 230]]
const VENTING = [1, 2, 3, 4, 2]
// Canos da tubovia (altura, grossura, cor), que sobem 30 px na ponte sobre a via.
const PIPES: [number, number, string][] = [[234, 3.4, '#2A3546'], [239, 2.4, '#3A3030'], [244, 4.2, '#26303E']]
const pipe = (y: number) => `M0 ${y}H372Q384 ${y - 30} 400 ${y - 30}H440Q456 ${y - 30} 468 ${y}H${W}`

function MidLayer({ s, calm }: { s: number; calm?: boolean }) {
  const alarm = !calm && s > 0 && s < 4
  const vents = calm ? 1 : VENTING[s]
  return (
    <g>
      <rect y={QUAY} width={W} height={330 - QUAY} fill={MIDC} />
      <path d={`M0 ${QUAY}H${W}`} stroke="#2A3444" strokeWidth={0.8} />
      {TANKS.map(([x, w, h], k) => (
        <g key={k}>
          <path d={`M${x - w / 2} ${QUAY}V${QUAY - h + 6}Q${x} ${QUAY - h - 6} ${x + w / 2} ${QUAY - h + 6}V${QUAY}Z`} fill="#141B27" stroke="#232D3C" strokeWidth={0.8} />
          <path d={`M${x - w / 2} ${QUAY - h * 0.35}H${x + w / 2}M${x - w / 2} ${QUAY - h * 0.7}H${x + w / 2}`} stroke="#0A0E15" strokeWidth={0.8} />
          {/* Escada em espiral em volta do tanque. */}
          <path d={`M${x - w / 2 + 2} ${QUAY}L${x + w / 2 - 2} ${QUAY - h + 8}`} stroke="#3A4656" strokeWidth={1.2} strokeDasharray="2 1.2" />
          <path d={`M${x - w / 2} ${QUAY - h + 6}Q${x} ${QUAY - h - 4} ${x + w * 0.1} ${QUAY - h - 4}`} fill="none" stroke={SODIUM} strokeWidth={0.7} opacity={0.4} />
          <text x={x} y={QUAY - h * 0.48} textAnchor="middle" fontSize={8} fill="#3E4A5A" fontFamily={JP}>{['第一', '第二', '第三'][k]}</text>
        </g>
      ))}
      {/* Tubovia: três canos correndo o cais sobre cavaletes, com a ponte de canos subindo sobre a via. */}
      <g fill="none" strokeLinecap="round">
        {TRESTLES.map((x) => <path key={x} d={`M${num(x)} ${QUAY}V232M${num(x - 8)} ${QUAY}L${num(x)} 240L${num(x + 8)} ${QUAY}M${num(x - 6)} 232H${num(x + 6)}`} stroke={RAIL} strokeWidth={1.4} />)}
        {PIPES.map(([y, w, color]) => (
          <g key={y}>
            <path d={pipe(y)} stroke="#05080C" strokeWidth={w + 1.2} />
            <path d={pipe(y)} stroke={color} strokeWidth={w} />
            <path d={`M0 ${num(y - w * 0.3)}H372`} stroke="#5A6A80" strokeWidth={0.4} opacity={0.5} />
          </g>
        ))}
        <path d="M376 262V214M464 262V214M376 214H464" stroke={RAIL} strokeWidth={1.6} />
      </g>
      {LAMPS.map((x) => (
        <g key={x}>
          <path d={`M${x} ${QUAY}V208H${x + 10}`} fill="none" stroke={RAIL} strokeWidth={1.4} />
          <path d={`M${x + 4} 210L${x - 16} ${QUAY}H${x + 36}Z`} fill="url(#keihin-cone)" />
          <rect x={x + 7} y={206.5} width={7} height={2.6} rx={1} fill="#FFD9A0" />
          <circle cx={x + 10} cy={208} r={10} fill="url(#keihin-lamp)" />
        </g>
      ))}
      {SIGNS.map(([x, y, text, bg, fg]) => (
        <g key={text} transform={`translate(${x} ${y})`}>
          <path d="M-1 6V18M27 6V18" stroke={RAIL} strokeWidth={1.2} />
          <rect x={-4} y={-6} width={text.length * 8 + 6} height={13} rx={1.5} fill={bg} stroke="#05080C" strokeWidth={0.8} />
          <text x={text.length * 4 - 1} y={4} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={fg} fontFamily={JP}>{text}</text>
        </g>
      ))}
      {VENTS.slice(0, vents).map(([x, y], k) => (
        <g key={k} fill="#B8BCC4">
          {[0, 1, 2].map((j) => (
            <circle key={j} cx={x} cy={y} r={4} opacity={STILL ? 0.2 : 0}>
              {!STILL && <animate attributeName="cy" values={`${y};${y - 40}`} dur="3s" begin={`${-j - k * 0.4}s`} repeatCount="indefinite" />}
              {!STILL && <animate attributeName="r" values="3;14" dur="3s" begin={`${-j - k * 0.4}s`} repeatCount="indefinite" />}
              {!STILL && <animate attributeName="opacity" values="0;0.32;0" dur="3s" begin={`${-j - k * 0.4}s`} repeatCount="indefinite" />}
            </circle>
          ))}
        </g>
      ))}
      {alarm && BEACONS.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <rect x={-2.5} y={-4} width={5} height={4} rx={1} fill="#7A1010" />
          <ellipse cx={0} cy={-2} rx={22} ry={6} fill="url(#keihin-beacon)">
            {!STILL && <animate attributeName="rx" values="22;2;22" dur="0.9s" begin={`${-k * 0.3}s`} repeatCount="indefinite" />}
            {!STILL && <animate attributeName="opacity" values="1;0.2;1" dur="0.9s" begin={`${-k * 0.3}s`} repeatCount="indefinite" />}
          </ellipse>
        </g>
      ))}
      {/* Cano rompido pegando fogo no fim. */}
      {!calm && s === 3 && (
        <g transform="translate(470 233)">
          <circle r={18} fill="url(#keihin-flareglow)" />
          {[0, 1, 2].map((j) => (
            <path key={j} d="M-3 0C-8 -6 -4 -14 0 -20C2 -12 7 -7 3 0Z" fill={['#FF5A1A', '#FF9A3A', '#FFE08A'][j]} transform={`scale(${1 - j * 0.3})`}>
              {!STILL && <animate attributeName="d" values="M-3 0C-8 -6 -4 -14 0 -20C2 -12 7 -7 3 0Z;M-3 0C-7 -8 0 -16 3 -22C4 -12 8 -6 3 0Z;M-3 0C-8 -6 -4 -14 0 -20C2 -12 7 -7 3 0Z" dur={`${0.5 + j * 0.1}s`} repeatCount="indefinite" />}
            </path>
          ))}
        </g>
      )}
    </g>
  )
}

// Perto: postes da cerca (de 34 em 34 px), a placa de entrada proibida e o transformador que solta faíscas.
const POSTS = samples(20).slice(0, -1).map((u) => u * W + 6)
function FenceLayer({ s, calm }: { s: number; calm?: boolean }) {
  const sparking = !calm && s >= 2 && s < 4
  return (
    <g>
      <rect y={272} width={W} height={32} fill="url(#keihin-mesh)" opacity={0.55} />
      <path d={`M0 272H${W}M0 289H${W}`} stroke="#2A3240" strokeWidth={1.2} />
      <path d={samples(68).map((u, k) => `${k ? 'L' : 'M'}${num(u * W)} ${k % 2 ? 266 : 270}`).join('')} fill="none" stroke="#3A4250" strokeWidth={0.6} />
      {POSTS.map((x) => <path key={x} d={`M${num(x)} 304V266`} stroke="#222A36" strokeWidth={2.2} />)}
      <g transform="translate(214 276)">
        <rect width={40} height={16} rx={1.5} fill="#E8E4D8" stroke="#05080C" strokeWidth={0.8} />
        <text x={20} y={11.5} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#C8281E" fontFamily={JP}>立入禁止</text>
      </g>
      <g transform="translate(500 270)">
        <rect x={-12} y={0} width={24} height={34} fill="#1A222C" stroke="#05080C" />
        <path d="M-8 4H8M-8 8H8M-8 12H8" stroke="#2E3846" strokeWidth={1} />
        <path d="M-6 0V-10M6 0V-10" stroke="#5A6470" strokeWidth={1.6} />
        <circle cx={-6} cy={-11} r={1.6} fill="#8A949E" />
        <circle cx={6} cy={-11} r={1.6} fill="#8A949E" />
        <path d="M-3 18l3 -4l3 4l-3 4Z" fill="#F2C230" />
        {sparking && !STILL && [0, 1, 2, 3, 4].map((k) => (
          <path key={k} d="M-1.6 0H0.6" stroke="#FFF1B0" strokeWidth={0.9} strokeLinecap="round" opacity={0}>
            <animateMotion path={`M6 -11Q${num(6 + (noise(k + 3600) - 0.5) * 30)} ${num(-30 - noise(k + 3610) * 10)} ${num(6 + (noise(k + 3600) - 0.5) * 60)} 30`} dur="0.9s" begin={`${num(-noise(k + 3620) * 2)}s`} rotate="auto" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;1;0" dur="0.9s" begin={`${num(-noise(k + 3620) * 2)}s`} repeatCount="indefinite" />
          </path>
        ))}
        {sparking && <circle cx={6} cy={-11} r={6} fill="url(#keihin-arc)" opacity={0}>{!STILL && <animate attributeName="opacity" values="0;1;0;0;0.8;0;0" keyTimes="0;0.05;0.1;0.5;0.55;0.6;1" dur="1.7s" repeatCount="indefinite" />}</circle>}
      </g>
    </g>
  )
}

// Frente: poças (x, meia largura, cor do reflexo), porcas e parafusos soltos (x, y, giro) e as barreiras zebradas.
const PUDDLES: [number, number, string][] = [[70, 34, '#3FF2FF'], [260, 26, '#FFB25A'], [410, 40, '#FF3B6A'], [590, 30, '#3FF2FF']]
const NUTS = samples(16).slice(1).map((u, k): Pt => [u * W - 10 + noise(k + 3700) * 14, 314 + noise(k + 3710) * 12])
const BARRIERS = [150, 498]
function NearLayer() {
  return (
    <g>
      <path d={`M0 330V306H${W}V330Z`} fill="url(#keihin-concrete)" />
      <path d={`M0 313H${W}`} stroke="#C8A020" strokeWidth={2.2} strokeDasharray="22 12" opacity={0.6} />
      {/* Juntas de dilatação e manchas de óleo. */}
      <path d={samples(8).slice(0, -1).map((u) => `M${num(u * W + 40)} 307L${num(u * W + 34)} 330`).join('')} stroke="#05070A" strokeWidth={0.8} opacity={0.7} />
      {PUDDLES.map(([x, rx, color], k) => (
        <g key={k}>
          <ellipse cx={x} cy={322} rx={rx} ry={3.6} fill="#0A1018" />
          <ellipse cx={x} cy={322} rx={rx * 0.8} ry={2.4} fill={color} opacity={0.18}>
            {!STILL && <animate attributeName="opacity" values="0.18;0.08;0.18" dur={`${2 + k * 0.5}s`} repeatCount="indefinite" />}
          </ellipse>
          <path d={`M${x - rx * 0.5} 322H${x + rx * 0.3}`} stroke={color} strokeWidth={0.6} opacity={0.5} />
        </g>
      ))}
      {NUTS.map(([x, y], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(noise(k + 3720) * 60)})`}>
          {k % 3 ? (
            <>
              <path d="M-2.4 0L-1.2 -2.1H1.2L2.4 0L1.2 2.1H-1.2Z" fill="#5A646E" stroke="#05070A" strokeWidth={0.4} />
              <circle r={0.9} fill="#05070A" />
            </>
          ) : (
            <>
              <rect x={-4} y={-0.9} width={7} height={1.8} fill="#6A747E" />
              <path d="M3 -2L5 -1.2V1.2L3 2Z" fill="#5A646E" />
            </>
          )}
        </g>
      ))}
      {BARRIERS.map((x) => (
        <g key={x} transform={`translate(${x} 306)`}>
          <rect x={-18} y={-12} width={36} height={6} fill="url(#keihin-zebra)" stroke="#05070A" strokeWidth={0.6} />
          <path d="M-14 -6L-17 0M14 -6L17 0" stroke="#3A4250" strokeWidth={1.6} />
          <circle cx={-14} cy={-14} r={1.4} fill="#FF8A2A">
            {!STILL && <animate attributeName="opacity" values="1;0.2;1" dur="1s" repeatCount="indefinite" />}
          </circle>
        </g>
      ))}
    </g>
  )
}

// Chuva fina: riscos inclinados descendo em laço, cada um com o próprio atraso.
const RAIN = Array.from({ length: 46 }, (_, k): [number, number, number] => [noise(k + 3800) * (W + 60), noise(k + 3810) * 330, 0.55 + noise(k + 3820) * 0.35])

export function Keihin({ s, speed, calm }: { s: number; speed: number; calm?: boolean }) {
  const alarm = !calm && s > 0 && s < 4
  return (
    <svg overflow="hidden">
      <defs>
        <linearGradient id="keihin-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SKY_DARK} />
          <stop offset=".45" stopColor="#141A30" />
          <stop offset=".8" stopColor="#3A2630" />
          <stop offset="1" stopColor="#6A3E2A" />
        </linearGradient>
        <linearGradient id="keihin-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A1A26" />
          <stop offset="1" stopColor="#06080E" />
        </linearGradient>
        <radialGradient id="keihin-flareglow">
          <stop offset="0" stopColor="#FFB040" stopOpacity={0.7} />
          <stop offset="1" stopColor="#FF6A1A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="keihin-lamp">
          <stop offset="0" stopColor="#FFD08A" stopOpacity={0.7} />
          <stop offset="1" stopColor="#FFB25A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="keihin-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFC27A" stopOpacity={0.22} />
          <stop offset="1" stopColor="#FFC27A" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="keihin-beacon">
          <stop offset="0" stopColor="#FF3030" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FF3030" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="keihin-arc">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".4" stopColor="#9FF6FF" stopOpacity={0.7} />
          <stop offset="1" stopColor="#3FF2FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="keihin-smog">
          <stop offset=".3" stopColor="#2A2028" stopOpacity={0.7} />
          <stop offset="1" stopColor="#2A2028" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="keihin-concrete" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#262C34" />
          <stop offset=".3" stopColor="#161B22" />
          <stop offset="1" stopColor="#0A0D11" />
        </linearGradient>
        <pattern id="keihin-mesh" patternUnits="userSpaceOnUse" width="6" height="6">
          <path d="M0 0L6 6M6 0L0 6" stroke="#3A4452" strokeWidth={0.5} />
        </pattern>
        <pattern id="keihin-zebra" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#E8B320" />
          <rect width="4" height="8" fill="#14171A" />
        </pattern>
        <clipPath id="keihin-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#keihin-frame)">
        <rect width={W} height={330} fill="url(#keihin-sky)" />
        {samples(14).map((u, k) => <circle key={k} cx={num(u * W)} cy={num(6 + noise(k + 3900) * 70)} r={num(0.4 + noise(k + 3920) * 0.5)} fill="#C8D0E0" opacity={num(0.15 + noise(k + 3940) * 0.3)} />)}
        <Layer speed={speed} factor={0.03}>
          <g fill="url(#keihin-smog)">
            {[[80, 70, 110], [300, 50, 140], [520, 84, 120], [640, 40, 70]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.14} />)}
          </g>
        </Layer>
        <rect y={HORIZON} width={W} height={QUAY - HORIZON} fill="url(#keihin-water)" />
        <Layer speed={speed} factor={0.08}><FarLayer s={s} calm={calm} /></Layer>
        <Layer speed={speed} factor={0.3}><MidLayer s={s} calm={calm} /></Layer>
        <Layer speed={speed} factor={0.6}><FenceLayer s={s} calm={calm} /></Layer>
        <Layer speed={speed} factor={1}><NearLayer /></Layer>
        {/* O alarme tinge tudo de vermelho, mais forte a cada faixa. */}
        {alarm && (
          <rect width={W} height={330} fill="#FF2020" opacity={0} style={{ mixBlendMode: 'screen' } as CSSProperties}>
            {!STILL && <animate attributeName="opacity" values={`0;${num(0.03 + s * 0.025)};0`} dur="0.9s" repeatCount="indefinite" />}
          </rect>
        )}
        <g stroke="#9AB0C8" strokeWidth={0.6} strokeLinecap="round" opacity={0.35}>
          {RAIN.map(([x, y, dur], k) => (
            <path key={k} d={`M${num(x)} ${num(y)}l-3 9`}>
              {!STILL && <animateTransform attributeName="transform" type="translate" values="0 -340;-34 0" dur={`${num(dur)}s`} begin={`${num(-(y / 330) * dur)}s`} repeatCount="indefinite" />}
            </path>
          ))}
        </g>
      </g>
    </svg>
  )
}
