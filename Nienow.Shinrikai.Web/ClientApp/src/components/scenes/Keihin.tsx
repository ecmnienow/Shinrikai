import type { CSSProperties, ReactNode } from 'react'
import { add, angleOf, blob, noise, num, polar, pt, samples, STILL, type Pt } from '../battle/art'
import { Layer } from './Graveyard'

/**
 * Zona industrial de Keihin à noite (lore.ts), por onde o dragão cibernético caminha, saído da doca da fábrica. Ao
 * fundo, sob o céu alaranjado pela poluição, o casario da fábrica com as janelas acesas em andares, os galpões de
 * telhado de serra, as caixas-d'água e as antenas, as torres de destilação com as plataformas acesas, as chaminés
 * listradas com a luz vermelha de aviação, as esferas de gás, o guindaste de contêiner, a torre do flare com a chama e
 * o reflexo das luzes no canal; mais longe, os prédios da outra margem, a ponte estaiada na névoa e um avião descendo
 * para Haneda; um helicóptero de TV que vem filmar o dragão com o holofote; no canal, um petroleiro passando devagar;
 * no meio, o cais com os tanques, a tubovia sobre cavaletes com as válvulas, o contêiner, o caminhão-tanque com a
 * placa 危, os tambores em paletes, os postes de sódio e as placas 高圧ガス, 火気厳禁 e 危険; mais perto, a cerca de
 * tela com 立入禁止, os cones de obra, a máquina de bebidas acesa e o transformador; na frente, o concreto molhado com
 * a faixa amarela, a canaleta de drenagem, poças com o reflexo do neon e porcas soltas. Chove fino, respingando no chão
 * e nas poças. A cada faixa de dano o alarme gira mais (giroflex nos tanques e o céu tingido de vermelho), o flare
 * cresce, o vapor escapa, o transformador solta faíscas e um cano rompido pega fogo; derrotado, o alarme cala e só o
 * vapor sobe. Armado (armed, até a faixa 2), o laser do dragão, do dorso ou da boca (mouth), derruba o helicóptero e parte ao meio o
 * petroleiro, numa explosão que acende o céu; ele afunda quando a fumaça some. O da boca abate também os drones que vêm na
 * frente do dragão (KeihinDrone). Calmo (calm, na isca), a fábrica só
 * trabalha: luzes acesas, flare baixo, sem alarme.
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
// Guindaste de contêiner (pórtico) no cais do outro lado do canal, com a lança baixada sobre a água.
const CRANE_X = 330
// Prédios (x, largura, altura) lado a lado a partir de x0, com vão entre eles; a semente separa uma fileira da outra.
type Block = [number, number, number]
function blocks(seed: number, x0: number, width: [number, number], height: [number, number], gap: number) {
  const out: Block[] = []
  for (let k = 0, x = x0; x < W; k++) {
    const w = width[0] + noise(k + seed) * width[1]
    out.push([x, Math.min(w, W - x), height[0] + noise(k + seed + 10) * height[1]])
    x += w + noise(k + seed + 20) * gap
  }
  return out
}
// Janelas acesas, uma trilha por tom (sódio, branco, fluorescente): cada andar tem a sua chance de estar aceso e um tom
// só, então as janelas se agrupam em andares de escritório e galpões apagados, como num prédio de verdade.
function windows(list: Block[], seed: number, pitch: number, lit: number) {
  const d = ['', '', '']
  list.forEach(([x, w, h], k) => {
    for (let y = HORIZON - h + 2.5; y < HORIZON - 2; y += pitch) {
      const floor = noise(k * 13 + y + seed)
      for (let c = x + 1.8; c < x + w - 2.4; c += pitch * 0.85) {
        if (noise(k * 97 + y * 11 + c + seed) < floor * lit) d[Math.floor(noise(k * 7 + y + seed + 5) * 2.99)] += `M${num(c)} ${num(y)}h${num(pitch * 0.45)}`
      }
    }
  })
  return d
}
// Casario baixo da fábrica na linha do horizonte e, mais longe na névoa, os prédios da outra margem.
const HOUSES = blocks(3000, 0, [14, 26], [6, 18], 0)
const DISTANT = blocks(3300, -4, [8, 16], [16, 30], 30)
const HOUSE_WINDOWS = windows(HOUSES, 3200, 3, 0.75)
const DISTANT_WINDOWS = windows(DISTANT, 3350, 2.6, 0.45)
const WINDOW_TINTS = [SODIUM, '#D8E4F0', '#BFE8D0']
// Luzes das estruturas: (x, y, branca?) espalhadas nas torres de destilação.
const LIGHTS = TOWERS.flatMap(([x, w, h], k) => samples(Math.floor(h / 8)).slice(1, -1).map((u, j): [number, number, boolean] => [x + (noise(k * 31 + j) - 0.5) * w * 1.6, HORIZON - u * h, noise(k * 31 + j + 7) > 0.65]))
// Reflexo no canal: as luzes das torres e uma por prédio do casario.
const GLINTS = [...LIGHTS.map(([x]) => x), ...HOUSES.map(([x, w]) => x + w / 2)]

// Casario: o bloco com a borda acesa pelo sódio de baixo, as janelas e, em cima, o que cada prédio tem: telhado de
// serra com os vidros voltados para o norte (galpão), caixa-d'água sobre pernas, antena com a luz vermelha, ou as
// condensadoras do ar-condicionado atrás da platibanda.
function Houses() {
  return (
    <g>
      {HOUSES.map(([x, w, h], k) => {
        const top = HORIZON - h
        const kind = noise(k + 3260)
        const teeth = Math.floor(w / 5)
        return (
          <g key={k}>
            <rect x={x} y={top} width={w + 0.3} height={h} fill={STRUCT} />
            {kind < 0.24 && (
              <>
                <path d={`M${x} ${top}${samples(teeth).slice(1).map((u) => `L${num(x + u * teeth * 5 - 5)} ${top - 3}L${num(x + u * teeth * 5)} ${top}`).join('')}Z`} fill={STRUCT} />
                <path d={samples(teeth).slice(0, -1).map((u) => `M${num(x + u * teeth * 5)} ${top - 2.6}V${top - 0.3}`).join('')} stroke="#BFD8E8" strokeWidth={0.6} opacity={0.35} />
              </>
            )}
            {kind >= 0.24 && kind < 0.4 && (
              <g fill={STRUCT} stroke={STRUCT}>
                <path d={`M${x + w * 0.3} ${top}V${top - 3}M${x + w * 0.3 + 4} ${top}V${top - 3}`} strokeWidth={0.6} />
                <rect x={x + w * 0.3 - 0.6} y={top - 7} width={5.2} height={4} rx={1.2} />
                <path d={`M${x + w * 0.3 + 0.2} ${top - 6.6}H${x + w * 0.3 + 3.8}`} stroke={SODIUM} strokeWidth={0.4} opacity={0.25} />
              </g>
            )}
            {kind >= 0.4 && kind < 0.52 && (
              <>
                <path d={`M${x + w * 0.7} ${top}V${top - 10}M${x + w * 0.7 - 2} ${top - 6}H${x + w * 0.7 + 2}M${x + w * 0.7 - 1.4} ${top - 8.4}H${x + w * 0.7 + 1.4}`} stroke={STRUCT} strokeWidth={0.6} />
                <circle cx={x + w * 0.7} cy={top - 10.4} r={0.7} fill="#FF3030">
                  {!STILL && <animate attributeName="opacity" values="1;0.15;1" dur={`${num(1.4 + noise(k + 3270) * 1.2)}s`} repeatCount="indefinite" />}
                </circle>
              </>
            )}
            {kind >= 0.52 && kind < 0.8 && [0.2, 0.42, 0.64].slice(0, 1 + Math.floor(w / 12)).map((u) => <rect key={u} x={num(x + u * w)} y={top - 1.6} width={2.6} height={1.6} fill={STRUCT} />)}
            {kind >= 0.24 && <rect x={x} y={top - 0.8} width={w + 0.3} height={0.8} fill={STRUCT} />}
            <path d={`M${x} ${top - (kind >= 0.24 ? 0.6 : 0)}H${x + w}`} stroke={SODIUM} strokeWidth={0.4} opacity={0.2} />
          </g>
        )
      })}
      {HOUSE_WINDOWS.map((d, k) => <path key={k} d={d} stroke={WINDOW_TINTS[k]} strokeWidth={1.1} opacity={0.7} />)}
    </g>
  )
}

// Prédios da outra margem, apagados pela névoa: só a silhueta, as janelas fracas e a luz de aviação nos mais altos.
function Distant() {
  return (
    <g>
      {DISTANT.map(([x, w, h], k) => (
        <g key={k}>
          <rect x={x} y={HORIZON - h} width={w} height={h} fill="#141A28" />
          <path d={`M${x} ${HORIZON - h + 0.3}H${x + w}`} stroke="#2A3248" strokeWidth={0.6} />
          {h > 40 && (
            <circle cx={x + w / 2} cy={HORIZON - h - 1} r={0.8} fill="#FF3030">
              {!STILL && <animate attributeName="opacity" values="1;0.1;1" dur="2.4s" begin={`${num(-noise(k + 3360) * 2)}s`} repeatCount="indefinite" />}
            </circle>
          )}
        </g>
      ))}
      {DISTANT_WINDOWS.map((d, k) => <path key={k} d={d} stroke={WINDOW_TINTS[k]} strokeWidth={0.9} opacity={0.28} />)}
    </g>
  )
}

function FarLayer({ s, calm }: { s: number; calm?: boolean }) {
  const flare = calm || s === 4 ? 0.6 : 0.9 + Math.min(s, 3) * 0.35
  return (
    <g>
      <Houses />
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
          {/* Plataformas com o guarda-corpo, e o sódio de baixo recortando a borda direita e o topo. */}
          <path d={samples(Math.floor(h / 16)).slice(1, -1).map((u) => `M${num(x - w / 2 - 3)} ${num(HORIZON - u * h)}H${num(x + w / 2 + 3)}`).join('')} stroke="#3A2E28" strokeWidth={0.8} />
          <path d={samples(Math.floor(h / 16)).slice(1, -1).map((u) => `M${num(x - w / 2 - 3)} ${num(HORIZON - u * h - 2)}H${num(x + w / 2 + 3)}`).join('')} stroke="#3A2E28" strokeWidth={0.6} strokeDasharray="0.4 1.4" />
          <path d={`M${x + w / 2 + 1.5} ${HORIZON}V${HORIZON - h + 8}`} stroke="#2A2420" strokeWidth={0.6} strokeDasharray="1 1.4" />
          <path d={`M${x + w / 2 - 0.3} ${HORIZON - 8}V${HORIZON - h + 4}Q${x + w * 0.3} ${HORIZON - h - 1.6} ${x} ${HORIZON - h - 0.6}`} fill="none" stroke={SODIUM} strokeWidth={0.5} opacity={0.28} />
        </g>
      ))}
      {CHIMNEYS.map(([x, w, h], k) => (
        <g key={k}>
          <path d={`M${x - w / 2 - 1} ${HORIZON}L${x - w / 2} ${HORIZON - h}H${x + w / 2}L${x + w / 2 + 1} ${HORIZON}Z`} fill={STRUCT} />
          {/* Faixas vermelhas e brancas do alto, mal acesas pelo sódio, a plataforma de inspeção e a borda acesa. */}
          {[0, 1, 2].map((b) => <rect key={b} x={x - w / 2} y={HORIZON - h + 4 + b * 10} width={w} height={5} fill={b % 2 ? '#3A3A40' : '#4A1A1A'} opacity={0.8} />)}
          <path d={`M${x - w / 2 - 2.5} ${HORIZON - h + 36}H${x + w / 2 + 2.5}`} stroke={STRUCT} strokeWidth={1.4} />
          <path d={`M${x - w / 2 - 2.5} ${HORIZON - h + 34}H${x + w / 2 + 2.5}`} stroke="#2A2420" strokeWidth={0.5} strokeDasharray="0.4 1.2" />
          <path d={`M${x + w / 2 + 0.6} ${HORIZON - 6}L${x + w / 2 - 0.2} ${HORIZON - h + 2}`} stroke={SODIUM} strokeWidth={0.5} opacity={0.22} />
          <circle cx={x} cy={HORIZON - h - 1.5} r={1.4} fill="#FF3030">
            {!STILL && <animate attributeName="opacity" values="1;0.15;1" dur={`${num(1.6 + noise(k + 3200) * 0.8)}s`} repeatCount="indefinite" />}
          </circle>
          {/* Fumaça que sai em baforadas e o vento deita para a direita, crescendo e sumindo. */}
          {STILL ? (
            <path d={blob([x + 26, HORIZON - h - 10], 30, 6, 3300 + k * 9, 0.4)} fill="#6A5E56" opacity={0.18} />
          ) : (
            [0, 1, 2].map((j) => (
              <g key={j} opacity={0}>
                <animate attributeName="opacity" values="0;0.9;0" dur="9s" begin={`${num(-j * 3 - k * 1.3)}s`} repeatCount="indefinite" />
                <animateTransform attributeName="transform" type="translate" values={`${x} ${HORIZON - h - 3};${x + 46} ${HORIZON - h - 18}`} dur="9s" begin={`${num(-j * 3 - k * 1.3)}s`} repeatCount="indefinite" />
                <g>
                  <animateTransform attributeName="transform" type="scale" values="0.4;1.8" dur="9s" begin={`${num(-j * 3 - k * 1.3)}s`} repeatCount="indefinite" />
                  <ellipse rx={10} ry={5.5} fill="url(#keihin-smoke)" />
                </g>
              </g>
            ))
          )}
        </g>
      ))}
      {/* Pórtico do guindaste: pernas, viga, lança com o carro e o spreader pendurado, e os estais até o topo. */}
      <g stroke={STRUCT} fill="none" strokeLinecap="square">
        <path d={`M${CRANE_X - 10} ${HORIZON}V${HORIZON - 58}M${CRANE_X + 12} ${HORIZON}V${HORIZON - 58}M${CRANE_X - 12} ${HORIZON - 58}H${CRANE_X + 14}`} strokeWidth={1.6} />
        <path d={`M${CRANE_X - 10} ${HORIZON - 24}L${CRANE_X + 12} ${HORIZON - 52}M${CRANE_X + 12} ${HORIZON - 24}L${CRANE_X - 10} ${HORIZON - 52}`} strokeWidth={0.7} />
        <path d={`M${CRANE_X - 46} ${HORIZON - 63}H${CRANE_X + 30}`} strokeWidth={2.4} />
        <path d={`M${CRANE_X} ${HORIZON - 58}L${CRANE_X + 3} ${HORIZON - 86}L${CRANE_X + 12} ${HORIZON - 58}M${CRANE_X + 3} ${HORIZON - 86}L${CRANE_X - 46} ${HORIZON - 63}M${CRANE_X + 3} ${HORIZON - 86}L${CRANE_X - 22} ${HORIZON - 63}M${CRANE_X + 3} ${HORIZON - 86}L${CRANE_X + 30} ${HORIZON - 63}`} strokeWidth={0.7} />
        <path d={`M${CRANE_X - 31} ${HORIZON - 61}V${HORIZON - 42}M${CRANE_X - 27} ${HORIZON - 61}V${HORIZON - 42}`} strokeWidth={0.4} />
        <rect x={CRANE_X - 33} y={HORIZON - 42} width={8} height={2.4} fill={STRUCT} strokeWidth={0.4} />
        <rect x={CRANE_X - 33} y={HORIZON - 65} width={8} height={4} fill={STRUCT} strokeWidth={0.4} />
      </g>
      {[-42, -30, -14, 2, 18, 28].map((dx) => <circle key={dx} cx={CRANE_X + dx} cy={HORIZON - 63} r={0.6} fill={WHITE} opacity={0.8} />)}
      <circle cx={CRANE_X + 3} cy={HORIZON - 87.5} r={1.3} fill="#FF3030">
        {!STILL && <animate attributeName="opacity" values="1;0.15;1" dur="2.1s" repeatCount="indefinite" />}
      </circle>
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
        {GLINTS.filter((_, k) => k % 2 === 0).map((x, k) => (
          <path key={k} d={`M${num(x)} ${HORIZON + 3 + noise(k + 3500) * 4}v${num(4 + noise(k + 3510) * 10)}`} strokeWidth={0.9} strokeDasharray="2 1.6">
            {!STILL && <animate attributeName="stroke-dashoffset" values="0;3.6" dur={`${num(0.8 + noise(k + 3520) * 0.8)}s`} repeatCount="indefinite" />}
          </path>
        ))}
      </g>
      <path d={`M${FLARE_X - 8} ${HORIZON + 4}h16l6 28h-28Z`} fill="#FF8A2A" opacity={0.12 * flare} />
    </g>
  )
}

// Ponte estaiada atravessando a baía ao longe, apagada pela névoa: os dois pilares, o tabuleiro com a fileira de sódio,
// os estais em leque (os de cima vão mais longe) com as luzes brancas, e a luz de aviação no alto de cada pilar.
const PYLONS = [96, 262]
const DECK = HORIZON - 16
const HAZE = '#1E2638'
const STAYS = PYLONS.flatMap((x) => samples(7).slice(1).flatMap((u) => [-1, 1].map((side): [Pt, Pt] => [[x, HORIZON - 96 + (1 - u) * 24], [x + side * u * 76, DECK]])))
function Bridge() {
  return (
    <g>
      <path d={`M-20 ${DECK}H380`} stroke={HAZE} strokeWidth={2.4} />
      <path d={STAYS.map(([a, b]) => `M${num(a[0])} ${num(a[1])}L${num(b[0])} ${num(b[1])}`).join('')} stroke={HAZE} strokeWidth={0.5} />
      {PYLONS.map((x) => <path key={x} d={`M${x - 2.6} ${HORIZON}L${x - 1.4} ${HORIZON - 100}H${x + 1.4}L${x + 2.6} ${HORIZON}Z`} fill={HAZE} />)}
      {samples(50).map((u) => <circle key={u} cx={num(-20 + u * 400)} cy={DECK - 1.6} r={0.5} fill={SODIUM} opacity={0.45} />)}
      {STAYS.map(([a, b], k) => <circle key={k} cx={num((a[0] + b[0]) / 2)} cy={num((a[1] + b[1]) / 2)} r={0.4} fill={WHITE} opacity={0.4} />)}
      {PYLONS.map((x, k) => (
        <circle key={x} cx={x} cy={HORIZON - 101.5} r={1.1} fill="#FF3030">
          {!STILL && <animate attributeName="opacity" values="1;0.15;1" dur="1.8s" begin={`${-k * 0.9}s`} repeatCount="indefinite" />}
        </circle>
      ))}
    </g>
  )
}

// Avião descendo para Haneda do outro lado da baía: cruza o céu a cada 70 s, com o farol de pouso, o estroboscópio
// branco e a luz vermelha.
function Plane() {
  if (STILL) return null
  return (
    <g opacity={0}>
      <animate attributeName="opacity" values="0;0.9;0.9;0;0" keyTimes="0;0.04;0.5;0.56;1" dur="70s" begin="-20s" repeatCount="indefinite" />
      <animateTransform attributeName="transform" type="translate" values={`${W + 20} 34;-40 108;-40 108`} keyTimes="0;0.56;1" dur="70s" begin="-20s" repeatCount="indefinite" />
      <ellipse cx={-7} cy={0.8} rx={6} ry={2.4} fill="url(#keihin-glint)" />
      <path d="M-4.4 0.6H3.6L5 -0.8H4L3.4 0H-3.8Z" fill="#1E2432" />
      <path d="M-0.6 0.4L1.6 1.8H2.4L1.2 0.4Z" fill="#1E2432" />
      <circle cx={-4.6} cy={0.6} r={0.7} fill={WHITE} />
      <circle cx={0.2} cy={-0.2} r={0.5} fill="#FF3030">
        <animate attributeName="opacity" values="1;0.1;1" dur="1.4s" repeatCount="indefinite" />
      </circle>
      <circle cx={1.4} cy={1.6} r={0.6} fill={WHITE} opacity={0}>
        <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.04;0.1;1" dur="1.1s" repeatCount="indefinite" />
      </circle>
    </g>
  )
}

// Petroleiro saindo devagar pelo canal, navegando por conta própria (alheio ao passo do dragão): casco com o vermelho da
// linha d'água, a tubulação do convés com as luzes, o castelo de popa com as janelas acesas, a chaminé e os mastros.
const SAIL = 240
const SAIL_BEGIN = -SAIL * 0.45
const PORTHOLES = samples(5).flatMap((u, j) => [-22, -18.4, -14.8].map((y, r): [number, number, boolean] => [86 + u * 13, y, noise(j * 7 + r + 3950) > 0.3]))
const sea = (x: number) => `${num(x)} ${HORIZON + 3}`
function Tanker({ armed }: { armed: boolean }) {
  return (
    <g transform={`translate(300 ${HORIZON + 3})`}>
      {!STILL && <animateTransform attributeName="transform" type="translate" {...loopOf(SAIL, SAIL_BEGIN)(sea(W + 20), armed ? WRECKED : [[SAIL - 0.01, sea(-100)]])} />}
      <g transform="scale(0.75)">{armed ? <Sinking /> : <Hull />}</g>
    </g>
  )
}
// wrecked: sem energia, com as luzes apagadas e sem o reflexo delas na água.
function Hull({ wrecked = false }: { wrecked?: boolean }) {
  return (
    <>
      <path d="M-2 -10L5 0H104L109 -11Z" fill="#0E121A" stroke="#05080C" strokeWidth={0.6} />
      <path d="M5.5 -1H104" stroke="#5A1A14" strokeWidth={1.4} />
      <path d="M8 -11.4H84M30 -11.4V-15H34M60 -11.4V-15H64" fill="none" stroke="#2A3240" strokeWidth={0.9} />
      {!wrecked && samples(9).map((u) => <circle key={u} cx={num(10 + u * 72)} cy={-12.6} r={0.55} fill={SODIUM} opacity={0.8} />)}
      <path d="M9 -10.6V-23" stroke="#1A2030" strokeWidth={0.8} />
      <rect x={84} y={-26} width={18} height={15} fill="#161C26" stroke="#05080C" strokeWidth={0.6} />
      <path d="M80 -24.4H104" stroke="#1A2030" strokeWidth={1.4} />
      {PORTHOLES.map(([x, y, on], k) => {
        const lit = on && !wrecked
        return <rect key={k} x={num(x)} y={y} width={1.2} height={1} fill={lit ? (k % 4 ? SODIUM : WHITE) : '#05080C'} opacity={lit ? 0.85 : 1} />
      })}
      <rect x={96} y={-33} width={6} height={7} fill="#1A2030" stroke="#05080C" strokeWidth={0.5} />
      <rect x={96} y={-33} width={6} height={2} fill="#6A1A14" />
      <path d="M90 -26V-35" stroke="#1A2030" strokeWidth={0.7} />
      {!wrecked && (
        <>
          <circle cx={9} cy={-23.6} r={0.8} fill={WHITE} />
          <circle cx={90} cy={-35.6} r={0.8} fill={WHITE} />
          <circle cx={81} cy={-24.4} r={0.8} fill="#3AFF8A" />
          {/* Reflexo das janelas e das luzes do convés na água. */}
          <g stroke={SODIUM} strokeWidth={0.9} strokeDasharray="1.6 1.4" opacity={0.3}>
            {[14, 40, 66, 88, 96].map((x) => (
              <path key={x} d={`M${x} 1.5v${x > 80 ? 10 : 6}`}>
                {!STILL && <animate attributeName="stroke-dashoffset" values="0;3" dur="0.9s" repeatCount="indefinite" />}
              </path>
            ))}
          </g>
        </>
      )}
    </>
  )
}

/**
 * Canhão de laser no dorso do dragão cibernético (a torreta está em CyberDragon): derruba o helicóptero que vem filmá-lo
 * e afunda o petroleiro, cada um quando passa diante da cabeça. Tudo corre no relógio do documento, com begin fixo e
 * laços que cabem em LASER_LOOP, para a torreta, o raio e o alvo baterem sem combinar nada em tempo de execução.
 */
export const LASER_LOOP = 240
// Eixo da cabeça da torreta erguida, no quadro do cenário, e o cano até a lente.
export const TURRET: Pt = [314, 110]
export const BARREL = 14
// Helicóptero: um a cada HELI segundos; entra, paira em HOVER e leva o tiro HELI_HIT segundos depois de entrar.
export const HELI = 80
export const HELI_BEGIN = -71
const HELI_HIT = 18
const HOVER: Pt = [104, 40]
// Contra o dragão que atira pela boca (mouth), que se vira, o primeiro e o último pairam atrás dele, por cima da cauda.
const HOVER_BACK: Pt = [630, 62]
const MOUTH_HOVERS = [HOVER_BACK, HOVER, HOVER_BACK]
/** Drones da segurança (KeihinDrone), entre nós e o dragão: o instante do tiro e onde ele o acerta. */
export const DRONES: [number, Pt][] = [[57, [582, 86]], [147, [604, 70]], [217, [566, 94]]]
/** Onde paira o helicóptero do voo k; o 0 é o do primeiro tiro. */
export const hoverOf = (k: number, mouth: boolean) => (mouth ? MOUTH_HOVERS[((k % 3) + 3) % 3] : HOVER)
// Petroleiro: o tiro no laço dele, com a meia-nau diante da cabeça (casco em x 50); explode um instante depois.
const SHIP_HIT = 195
const SHIP_BOOM = SHIP_HIT + 0.3
const SHIP_X = W + 20 - ((W + 120) * SHIP_HIT) / SAIL
// Partido, o casco perde o embalo e fica à deriva, para trás como o resto do canal; quando a fumaça some, em SINK, afunda.
const WRECKED: [number, string][] = [[SHIP_HIT, sea(SHIP_X)], [SHIP_HIT + 3, sea(SHIP_X - 6)], [SHIP_HIT + 8, sea(SHIP_X - 8)], [SAIL - 0.01, sea(SHIP_X + 14)]]
const SINK = SHIP_BOOM + 15
export const SHIP_SINK = SAIL_BEGIN + SINK
/** near: o alvo está na frente do dragão, não ao fundo. */
export type Shot = { at: number; to: Pt; aim: number; near?: boolean }
// aim: giro da cabeça (cano para -x) que leva a lente ao alvo.
const shotAt = (at: number, to: Pt): Shot => ({ at, to, aim: angleOf(to, TURRET) })
const shotsOf = (mouth: boolean) => [
  ...[0, 1, 2].map((k) => shotAt(HELI_BEGIN + HELI_HIT + HELI * (k + 1), hoverOf(k, mouth))),
  shotAt(SAIL_BEGIN + SHIP_HIT, [SHIP_X + 37.5, HORIZON - 6]),
  ...(mouth ? DRONES.map(([at, to]) => ({ ...shotAt(at, to), near: true })) : []),
].sort((a, b) => a.at - b.at)
export const SHOTS = shotsOf(false)
export const MOUTH_SHOTS = shotsOf(true)
export const SHIP_SHOT = SAIL_BEGIN + SHIP_BOOM
const muzzle = (shot: Shot) => add(TURRET, polar(BARREL, shot.aim + 180))
// Animação de um laço de loop segundos, parada em rest e passando pelos pontos (instante, valor); ease suaviza cada trecho.
export const timeline = (loop: number, rest: string, keys: [number, string][], ease = false) => {
  const all: [number, string][] = [[0, rest], ...keys, [loop, rest]]
  return {
    values: all.map(([, v]) => v).join(';'),
    keyTimes: all.map(([t]) => (t / loop).toFixed(5)).join(';'),
    dur: `${loop}s`,
    repeatCount: 'indefinite',
    ...(ease && { calcMode: 'spline', keySplines: all.slice(1).map(() => '.45 0 .25 1').join(';') }),
  }
}
// O mesmo num laço que começa em begin (o do helicóptero, o do petroleiro).
type Loop = (rest: string, keys: [number, string][], ease?: boolean) => ReturnType<typeof timeline> & { begin: string }
export const loopOf = (loop: number, begin: number): Loop => (rest, keys, ease = false) => ({ ...timeline(loop, rest, keys, ease), begin: `${begin}s` })
// Acende num instante, segura e apaga devagar: opacidade de clarões e fogo.
export const glow = (at: number, peak: number, hold: number, fade: number): [number, string][] => [[at - 0.01, '0'], [at + 0.04, `${peak}`], [at + hold, `${peak}`], [at + hold + fade, '0']]
const FLAME = 'M0 0C-3 -2.6 -2.4 -7 0 -11C2.2 -7 3 -2.6 0 0Z'
// Labareda tremendo no lugar, cada uma num ritmo.
export function Flame({ x, y, size, seed, fill = '#FF8A2A' }: { x: number; y: number; size: number; seed: number; fill?: string }) {
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${num(size)})`}>
      <path d={FLAME} fill={fill}>
        <animateTransform attributeName="transform" type="scale" values="1 1;0.8 1.3;1.1 0.85;0.9 1.15;1 1" dur={`${num(0.35 + noise(seed) * 0.3)}s`} repeatCount="indefinite" />
      </path>
      <path d={FLAME} fill="#FFE08A" transform="scale(0.5)" />
    </g>
  )
}

/**
 * Tufo de uma explosão: nasce branco em born, incha saindo de from para to e esfria (amarelo, laranja, vermelho, fumaça
 * escura), mais devagar quanto maior cool. O miolo, deslocado para baixo, é o fogo que ainda o ilumina por dentro e se
 * apaga antes; tufos sobrepostos fazem a borda de couve-flor, sem os anéis de camadas concêntricas.
 */
type PuffSpec = { born: number; from: Pt; to: Pt; r: number; cool: number; seed: number }
function Puff({ loop, born, from, to, r, cool, seed }: PuffSpec & { loop: Loop }) {
  return (
    <g transform={`translate(${pt(from)})`}>
      <animateTransform attributeName="transform" type="translate" {...loop(pt(from), [[born, pt(from)], [born + 2.5 * cool, pt(to)], [born + 30, pt(to)]], true)} />
      <g transform="scale(0)">
        <animateTransform attributeName="transform" type="scale" {...loop('0', [[born - 0.01, '0'], [born + 0.3, '1'], [born + 5 * cool, '1.35'], [born + 30, '1.5']], true)} />
        <path d={blob([0, 0], r, r * 0.86, seed, 0.45)}>
          <animate attributeName="fill" {...loop('#FFF4C8', [[born, '#FFF4C8'], [born + 0.35 * cool, '#FFB040'], [born + 1.3 * cool, '#E8601E'], [born + 3 * cool, '#8A2E1A'], [born + 6 * cool, '#3A2A2A'], [born + 12 * cool, '#2A2226']])} />
        </path>
        <path d={blob([r * 0.1, r * 0.32], r * 0.62, r * 0.42, seed + 1, 0.45)} fill="#FFD070" opacity={0}>
          <animate attributeName="opacity" {...loop('0', glow(born + 0.2, 0.95, 1.4 * cool, 3 * cool))} />
        </path>
      </g>
    </g>
  )
}
const cluster = (born: number, size: number, seed: number): PuffSpec[] =>
  Array.from({ length: 7 }, (_, k) => {
    const [dx, dy] = polar(size * (2 + noise(seed + k) * 5), k * 51 + noise(seed + k + 9) * 30)
    return { born: born + k * 0.03, from: [0, 0], to: [dx, dy - size * 3], r: size * (5 + noise(seed + k + 18) * 3), cool: 0.6 + size * 0.3, seed: seed + k * 3 }
  })
// Explosão menor (helicóptero, tanques de bordo): o clarão branco e um bolo de tufos que sobe e vira fumaça.
export function Blast({ loop, at, p, size, seed, hold = 3 * size }: { loop: Loop; at: number; p: Pt; size: number; seed: number; hold?: number }) {
  return (
    <g transform={`translate(${pt(p)})`}>
      <circle r={num(26 * size)} fill="url(#keihin-fireball)" opacity={0}>
        <animate attributeName="opacity" {...loop('0', glow(at, 1, 0.12, 0.5 * size))} />
      </circle>
      <g opacity={0}>
        <animate attributeName="opacity" {...loop('0', glow(at, 1, hold, 2 * hold))} />
        {cluster(at, size, seed).map((puff, k) => <Puff key={k} loop={loop} {...puff} />)}
      </g>
    </g>
  )
}
/**
 * A carga de meia-nau: o estouro largo rente ao casco, a coluna que sobe e o chapéu do cogumelo, cujos tufos rolam
 * para fora. O chapéu esfria primeiro e vira fumaça; o estouro da base (BURST) se desfaz antes, para o casco partido
 * aparecer sob a coluna.
 */
const CAP: Pt = [50, -112]
const MUSHROOM: PuffSpec[] = [
  ...samples(8).map((u, k): PuffSpec => {
    const [dx, dy] = polar(1, u * 360 + 10)
    return { born: SHIP_BOOM + 0.45 + k * 0.04, from: add(CAP, [0, 16]), to: add(CAP, [dx * 40, dy * 12]), r: 13 + noise(k + 4400) * 5, cool: 1.5, seed: 4410 + k * 3 }
  }),
  ...[-12, 2, 14].map((dx, k): PuffSpec => ({ born: SHIP_BOOM + 0.55, from: add(CAP, [0, 10]), to: add(CAP, [dx, -12 - noise(k + 4440) * 6]), r: 15, cool: 1.6, seed: 4450 + k * 3 })),
  ...samples(5).map((u, k): PuffSpec => ({ born: SHIP_BOOM + 0.08 + u * 0.4, from: [50, -16], to: [50 + (noise(k + 4470) - 0.5) * 8, -22 - u * 76], r: 11 - u * 3, cool: 1.3, seed: 4480 + k * 3 })),
]
const BURST = samples(7).map((u, k): PuffSpec => ({ born: SHIP_BOOM + Math.abs(u - 0.5) * 0.3, from: [50, -10], to: [-6 + u * 112, -8 - noise(k + 4500) * 8], r: 12 + noise(k + 4510) * 5, cool: 1.2, seed: 4520 + k * 3 }))

// Raio: liga e desliga em cada tiro, com o miolo branco tremendo e a faísca onde acerta. Se sai da boca (mouth), quem o
// desenha é o dragão, preso à cabeça; aqui fica o que ele faz no alvo e na noite.
function Beams({ mouth }: { mouth: boolean }) {
  if (mouth) return <Impacts />
  return (
    <g strokeLinecap="round">
      {SHOTS.map((shot) => {
        const d = `M${pt(muzzle(shot))}L${pt(shot.to)}`
        return (
          <g key={shot.at} opacity={0}>
            <animate attributeName="opacity" {...timeline(LASER_LOOP, '0', [[shot.at - 0.02, '0'], [shot.at, '1'], [shot.at + 0.7, '1'], [shot.at + 0.9, '0']])} />
            <path d={d} stroke="#2FD8FF" strokeWidth={7} opacity={0.16} />
            <path d={d} stroke="#5FF4FF" strokeWidth={2.6} opacity={0.75} />
            <path d={d} stroke="#F4FFFF" strokeWidth={1}>
              <animate attributeName="stroke-width" values="1;1.6;0.8;1.3;1" dur="0.12s" repeatCount="indefinite" />
            </path>
            <circle cx={shot.to[0]} cy={shot.to[1]} r={8} fill="url(#keihin-zap)" />
          </g>
        )
      })}
    </g>
  )
}

const SPATTER = samples(11).slice(1).map((u, k) => ({ deg: u * 360 + noise(k + 4700) * 26, len: 12 + noise(k + 4720) * 16 }))
/** Onde o raio da boca bate: nos alvos do fundo ou, com near, nos que estão na frente do dragão, maiores. */
export function Impacts({ near = false }: { near?: boolean }) {
  const shots = (keys: (t: number) => [number, string][], list: Shot[] = MOUTH_SHOTS) => timeline(LASER_LOOP, '0', list.flatMap(({ at }) => keys(at)))
  return (
    <g strokeLinecap="round">
      {!near && <rect width={W} height={330} fill="#3F9CFF" opacity={0}><animate attributeName="opacity" {...shots((t) => [[t - 0.01, '0'], [t + 0.03, '0.16'], [t + 0.2, '0.07'], [t + 0.75, '0.06'], [t + 0.9, '0']])} /></rect>}
      {[...new Set(MOUTH_SHOTS.filter((shot) => !!shot.near === near).map(({ to }) => pt(to)))].map((to) => {
        const list = MOUTH_SHOTS.filter((shot) => pt(shot.to) === to)
        return (
          <g key={to} transform={`translate(${to})${near ? ' scale(1.7)' : ''}`} opacity={0}>
            <animate attributeName="opacity" {...shots((t) => [[t - 0.01, '0'], [t + 0.02, '1'], [t + 0.72, '1'], [t + 0.9, '0']], list)} />
            <g><animateTransform attributeName="transform" type="scale" values="1;1.35;0.9;1.2;1" dur="0.14s" repeatCount="indefinite" /><circle r={17} fill="url(#keihin-zap)" /></g>
            {/* Metal derretido saltando de onde o raio bate */}
            {SPATTER.map(({ deg, len }, k) => (
              <path key={k} d={`M${pt(polar(4, deg))}L${pt(polar(len, deg))}`} stroke={k % 3 ? '#FFD27A' : '#DDF7FF'} strokeWidth={0.9} strokeDasharray="4 40"><animate attributeName="stroke-dashoffset" values="4;-28" dur={`${num(0.22 + noise(k + 4740) * 0.2)}s`} repeatCount="indefinite" /></path>
            ))}
          </g>
        )
      })}
    </g>
  )
}

// Clarão da explosão do petroleiro: o céu se acende por trás das silhuetas, repica e volta a escurecer.
function SkyFlash({ peak, fill }: { peak: number; fill: string }) {
  return (
    <rect width={W} height={330} fill={fill} opacity={0}>
      <animate attributeName="opacity" {...timeline(LASER_LOOP, '0', [[SHIP_SHOT - 0.01, '0'], [SHIP_SHOT + 0.06, `${peak}`], [SHIP_SHOT + 0.35, `${peak * 0.55}`], [SHIP_SHOT + 0.55, `${peak * 0.9}`], [SHIP_SHOT + 1.8, `${peak * 0.3}`], [SHIP_SHOT + 5, '0']])} />
    </rect>
  )
}

/**
 * Onda de choque do petroleiro: um anel de ar comprimido sai do casco a SHOCK_SPEED e varre o quadro. Na água vira uma
 * crista branca; por onde passa levanta borrifo do canal e poeira do cais, empurra a chuva e sacode a câmera.
 */
export const SHOCK: Pt = [SHIP_X + 37.5, HORIZON - 6]
const SHOCK_SPEED = 620
const reach = (p: Pt) => SHIP_SHOT + Math.hypot(p[0] - SHOCK[0], p[1] - SHOCK[1]) / SHOCK_SPEED
const SHOCK_END = reach([W, 330])
// Tremor da câmera: o tranco, os ecos e o ajuste; o zoom leve esconde as bordas enquanto ela sacode.
const JOLT: [number, number, number][] = [[0, 0, 0], [0.04, 4, -3], [0.1, -3, 2.5], [0.17, 3, -1.5], [0.26, -2, 1.2], [0.36, 1.2, -0.6], [0.5, -0.6, 0.3], [0.7, 0, 0]]
export const SHAKE_AT = reach([W / 2, 165])
const SPRAY = samples(14).map((u, k): Pt => [u * W, HORIZON + 4 + noise(k + 4600) * 28])
const DUST = samples(18).map((u, k): Pt => [u * W, QUAY + 4 + noise(k + 4620) * 50])
function Shake({ on, children }: { on: boolean; children: ReactNode }) {
  if (!on) return <>{children}</>
  return (
    <g>
      <animateTransform attributeName="transform" type="translate" {...timeline(LASER_LOOP, '0 0', JOLT.map(([dt, x, y]): [number, string] => [SHAKE_AT + dt, `${x} ${y}`]))} />
      <g transform="translate(340 165)">
        <g>
          <animateTransform attributeName="transform" type="scale" {...timeline(LASER_LOOP, '1', [[SHAKE_AT - 0.01, '1'], [SHAKE_AT + 0.03, '1.03'], [SHAKE_AT + 0.7, '1.03'], [SHAKE_AT + 1.4, '1']], true)} />
          <g transform="translate(-340 -165)">{children}</g>
        </g>
      </g>
    </g>
  )
}
function Shockwave() {
  const wave = (keys: [number, string][], ease = false) => timeline(LASER_LOOP, keys[0][1], keys, ease)
  return (
    <g>
      {/* O anel: uma faixa larga e pálida de ar comprimido com a frente fina e clara. */}
      {([[14, '#F4E8D8', 0.22], [2, '#FFFFFF', 0.5]] as [number, string, number][]).map(([width, stroke, peak]) => (
        <circle key={width} cx={SHOCK[0]} cy={SHOCK[1]} r={1} fill="none" stroke={stroke} strokeWidth={width} opacity={0}>
          <animate attributeName="r" {...wave([[SHIP_SHOT, '1'], [SHOCK_END, num(SHOCK_SPEED * (SHOCK_END - SHIP_SHOT))]])} />
          <animate attributeName="opacity" {...wave([[SHIP_SHOT - 0.01, '0'], [SHIP_SHOT + 0.05, `${peak}`], [SHOCK_END, '0']])} />
        </circle>
      ))}
      {/* Na água, a crista que corre rente ao canal. */}
      <ellipse cx={SHOCK[0]} cy={SHOCK[1] + 8} rx={1} ry={0.5} fill="none" stroke="#E8ECF2" strokeWidth={1.4} opacity={0}>
        <animate attributeName="rx" {...wave([[SHIP_SHOT, '1'], [SHOCK_END, num(SHOCK_SPEED * (SHOCK_END - SHIP_SHOT))]])} />
        <animate attributeName="ry" {...wave([[SHIP_SHOT, '0.5'], [SHOCK_END, '40']])} />
        <animate attributeName="opacity" {...wave([[SHIP_SHOT - 0.01, '0'], [SHIP_SHOT + 0.05, '0.8'], [SHOCK_END, '0']])} />
      </ellipse>
      {/* Borrifo do canal e poeira do cais, cada tufo quando o anel chega a ele, soprado para longe do casco. */}
      {([[SPRAY, 'url(#keihin-steam)', 1, 12], [DUST, 'url(#keihin-dust)', 0.9, 16]] as [Pt[], string, number, number][]).flatMap(([spots, fill, peak, size], j) =>
        spots.map((p, k) => {
          const at = reach(p)
          return (
            <g key={`${j}-${k}`} transform={`translate(${pt(p)})`}>
              <ellipse rx={size} ry={num(size * 0.4)} fill={fill} opacity={0} transform="scale(0)">
                <animate attributeName="opacity" {...wave([[at - 0.01, '0'], [at + 0.08, `${peak}`], [at + 2.4, '0']])} />
                <animateTransform attributeName="transform" type="translate" {...wave([[at, '0 0'], [at + 2.4, `${Math.sign(p[0] - SHOCK[0]) * 14} ${-size}`]], true)} />
                <animateTransform attributeName="transform" type="scale" additive="sum" {...wave([[at - 0.01, '0'], [at + 0.15, '1'], [at + 2.4, '1.8']], true)} />
              </ellipse>
            </g>
          )
        }),
      )}
    </g>
  )
}

// Helicóptero de TV que vem filmar o dragão: entra pela esquerda, para diante da cabeça com o holofote nele e, com o
// canhão armado, leva o tiro, explode e cai girando no canal, deixando o rastro de fumaça; senão, segue por cima dele.
export const HELI_BOOM = HELI_HIT + 0.15
export const SPLASH = HELI_HIT + 4.2
/** Onde o destroço cai, para o meio do quadro. */
export const wreckAt = ([x]: Pt): Pt => [x + (x < W / 2 ? 52 : -34), HORIZON]
// O destroço e a ponta do rastro na mesma curva: a fumaça só existe por onde ele já passou.
const FALL_EASE = '.5 0 .9 .7'
const DEBRIS = Array.from({ length: 8 }, (_, k): Pt => [(noise(k + 4100) - 0.5) * 50, -10 + noise(k + 4110) * 46])
function Helicopter({ armed, hover = HOVER, loop = HELI, begin = HELI_BEGIN }: { armed: boolean; hover?: Pt; loop?: number; begin?: number }) {
  const heli = loopOf(loop, begin)
  const wreck = wreckAt(hover)
  const fall = `M${pt(hover)}Q${num(wreck[0] - (wreck[0] - hover[0]) * 0.12)} ${hover[1] + 20} ${pt(wreck)}`
  // Quem passa do dragão se volta para continuar filmando.
  const past = hover[0] > W / 2
  const flight: [number, string][] = armed ? [[11, pt(hover)], [loop - 0.01, pt(hover)]] : [[11, pt(hover)], [26, pt(hover)], [40, `${W + 40} -10`], [loop - 0.01, `${W + 40} -10`]]
  const pitch: [number, string][] = [[1, '8'], [9, '6'], [11.5, '-3'], [13, '0'], ...(armed ? [] : ([[26, '0'], [28, '10'], [40, '10']] as [number, string][]))]
  return (
    <g>
      <g opacity={1}>
        {armed && <animate attributeName="opacity" {...heli('1', [[HELI_BOOM, '1'], [HELI_BOOM + 0.02, '0'], [loop - 0.02, '0']])} />}
        <g>
          <animateTransform attributeName="transform" type="translate" {...heli('-30 26', flight, true)} />
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -1.4;0 0" dur="3s" repeatCount="indefinite" />
            <g>
              {past && <animateTransform attributeName="transform" type="scale" {...heli('1 1', [[10.4, '1 1'], [12, '-1 1'], ...(armed ? [[loop - 0.01, '-1 1']] : [[26, '-1 1'], [27.6, '1 1']]) as [number, string][]], true)} />}
            <g>
              <animateTransform attributeName="transform" type="rotate" {...heli('0', pitch, true)} />
              {/* Holofote no dragão, varrendo devagar, aceso enquanto paira. */}
              <path d={`M7 3L${pt(add([7, 3], polar(210, 28)))}L${pt(add([7, 3], polar(210, 44)))}Z`} fill="url(#keihin-searchlight)" opacity={0}>
                <animate attributeName="opacity" {...heli('0', [[9, '0'], [10.5, '1'], [armed ? HELI_BOOM : 26, '1'], [(armed ? HELI_BOOM : 26) + 0.1, '0']])} />
                <animateTransform attributeName="transform" type="rotate" values="-5 7 3;5 7 3;-5 7 3" dur="6s" repeatCount="indefinite" />
              </path>
              <path d="M-6 -1.4L-19 -0.7V0.7L-5.6 1.4Z" fill="#1A2230" />
              <path d="M-19 -0.6L-21.2 -4.6H-19.6L-17.4 -0.6Z" fill="#1A2230" />
              <circle cx={-19.4} cy={-0.4} r={2.4} fill="none" stroke="#8A94A0" strokeWidth={0.5} opacity={0.35} />
              <path d="M-6 -2.6C-3 -4.4 4 -4.6 7.4 -2.4C9.6 -1 9.8 1.8 8 2.8H-5.4C-7 2.6 -7.6 -0.6 -6 -2.6Z" fill="#1E2634" stroke="#05080C" strokeWidth={0.4} />
              <path d="M3.4 -3.6C6.2 -3.2 8.2 -1.9 8.7 0.1H4Z" fill="#8FB8D8" opacity={0.5} />
              <path d="M-4 2.8L-5 5M5 2.8L6 5M-7.6 5H8.6" fill="none" stroke="#2A3240" strokeWidth={0.6} />
              <path d="M0 -4.4V-6" stroke="#2A3240" strokeWidth={0.8} />
              <ellipse cy={-6.3} rx={15} ry={0.6} fill="#9AA4B0" opacity={0.3}>
                <animate attributeName="rx" values="15;12;15" dur="0.09s" repeatCount="indefinite" />
              </ellipse>
              <circle cy={-4.8} r={0.8} fill="#FF3030">
                <animate attributeName="opacity" values="1;0.1;1" dur="1.1s" repeatCount="indefinite" />
              </circle>
              <circle cx={-21} cy={-4.6} r={0.7} fill={WHITE} opacity={0}>
                <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.05;0.1;1" dur="1.4s" repeatCount="indefinite" />
              </circle>
            </g>
            </g>
          </g>
        </g>
      </g>
      {armed && (
        <>
          {/* Explosão no ar e os pedaços que saltam. */}
          <Blast loop={heli} at={HELI_BOOM} p={hover} size={1.3} seed={4140} />
          <g transform={`translate(${pt(hover)})`}>
            {DEBRIS.map(([dx, dy], k) => (
              <circle key={k} r={0.8} fill={k % 3 ? '#FFC060' : '#2A3240'} opacity={0}>
                <animate attributeName="opacity" {...heli('0', glow(HELI_BOOM, 1, 0.6, 0.8))} />
                <animateTransform attributeName="transform" type="translate" {...heli('0 0', [[HELI_BOOM, '0 0'], [HELI_BOOM + 0.5, `${num(dx * 0.6)} ${num(dy * 0.3 - 12)}`], [HELI_BOOM + 1.4, `${num(dx)} ${num(dy)}`]])} />
              </circle>
            ))}
          </g>
          {/* Rastro de fumaça da queda, que fica no céu e se desfaz. */}
          <g fill="none" strokeLinecap="round" opacity={0}>
            <animate attributeName="opacity" {...heli('0', [[HELI_BOOM - 0.01, '0'], [HELI_BOOM, '0.6'], [SPLASH + 3, '0.45'], [SPLASH + 16, '0']])} />
            {([[5, '#2A2226', 0.6], [2.2, '#4A3C34', 1]] as [number, string, number][]).map(([w, c, o]) => (
              <path key={c} d={fall} stroke={c} strokeWidth={w} opacity={o} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1}>
                <animate attributeName="stroke-dashoffset" {...heli('1', [[HELI_BOOM, '1'], [SPLASH, '0'], [loop - 0.01, '0']])} calcMode="spline" keySplines={`0 0 1 1;${FALL_EASE};0 0 1 1;0 0 1 1`} />
              </path>
            ))}
          </g>
          {/* Destroço em chamas, girando até a água. */}
          <g opacity={0}>
            <animate attributeName="opacity" {...heli('0', [[HELI_BOOM - 0.01, '0'], [HELI_BOOM, '1'], [SPLASH, '1'], [SPLASH + 0.05, '0']])} />
            <animateMotion path={fall} keyPoints="0;0;1;1" keyTimes={`0;${(HELI_BOOM / loop).toFixed(5)};${(SPLASH / loop).toFixed(5)};1`} calcMode="spline" keySplines={`0 0 1 1;${FALL_EASE};0 0 1 1`} dur={`${loop}s`} begin={`${begin}s`} repeatCount="indefinite" />
            <g>
              <animateTransform attributeName="transform" type="rotate" {...heli('0', [[HELI_BOOM, '0'], [SPLASH, '620']])} />
              <circle r={6} fill="url(#keihin-flareglow)" />
              <path d="M-7 -1.6C-3 -3.6 3 -3.4 6 -1L5 2.4H-6.4Z" fill="#14181F" />
              <path d="M-6 -0.6L-13 1.4" stroke="#14181F" strokeWidth={1.2} />
              <Flame x={0} y={-1.6} size={0.5} seed={4120} />
              <Flame x={-3.6} y={-1.2} size={0.35} seed={4121} />
            </g>
          </g>
          {/* Queda no canal: clarão, a coluna d'água e o fogo boiando. */}
          <g transform={`translate(${pt(wreck)})`}>
            <g opacity={0}>
              <animate attributeName="opacity" {...heli('0', glow(SPLASH, 1, 0.2, 1.2))} />
              <circle r={14} fill="url(#keihin-fireball)" />
            </g>
            <path d="M-5 0Q-3 -12 0 -20Q3 -12 5 0Z" fill="#B8C8D8" opacity={0}>
              <animate attributeName="opacity" {...heli('0', glow(SPLASH, 0.7, 0.3, 1.2))} />
              <animateTransform attributeName="transform" type="scale" {...heli('1 0.1', [[SPLASH, '1 0.1'], [SPLASH + 0.5, '1.4 1'], [SPLASH + 1.5, '2 0.6']])} />
            </path>
            <g opacity={0}>
              <animate attributeName="opacity" {...heli('0', glow(SPLASH + 0.2, 0.9, 8, 6))} />
              <ellipse rx={10} ry={2} fill="url(#keihin-flareglow)" />
              {[-4, 0, 3.6].map((x, k) => <Flame key={x} x={x} y={0} size={0.35 + k * 0.08} seed={4130 + k} />)}
            </g>
          </g>
        </>
      )}
    </g>
  )
}

// O petroleiro atingido: a meia-nau explode e parte o casco em dois, os tanques de bordo estouram em seguida, o óleo pega
// fogo na água e o anel do choque corre pelo canal. As metades boiam em V, ardendo sob a coluna de fumaça; quando ela
// some, empinam e descem pelo lado rompido, a proa primeiro.
const SMOKE = Array.from({ length: 8 }, (_, k): [number, number] => [SHIP_BOOM + 0.6 + k * 0.8, noise(k + 4200)])
const EMBERS = Array.from({ length: 12 }, (_, k): Pt => [(noise(k + 4210) - 0.5) * 150, -40 - noise(k + 4220) * 70])
const OIL_FIRE = samples(9).map((u, k): [number, number] => [-10 + u * 124, 0.5 + noise(k + 4230) * 0.6])
// Metades (recorte, lado, instante em que somem na água, chapas rasgadas no corte).
const HALVES: [string, number, number, string][] = [
  ['keihin-bow', -1, SINK + 8, 'M51.2 -11L54 -12.6M49.4 -8L52.4 -7.4M47 -4L50.4 -2.8'],
  ['keihin-stern', 1, SINK + 11, 'M51.2 -11L48.6 -13M49.4 -8L46.6 -8.6M47 -4L44.6 -5.4'],
]
const TEAR = 'M51.2 -11L47 -4L49 0'
const BUBBLES = Array.from({ length: 9 }, (_, k): [number, number] => [(noise(k + 4570) - 0.5) * 26, 0.6 + noise(k + 4580) * 0.9])
// Chapas arremessadas: (alcance, altura do arco, giro).
const SHARDS = Array.from({ length: 7 }, (_, k): [number, number, number] => [(noise(k + 4540) - 0.5) * 220, 50 + noise(k + 4550) * 70, (noise(k + 4555) - 0.5) * 1400])
function Sinking() {
  const sail = loopOf(SAIL, SAIL_BEGIN)
  const end = SAIL - 0.02
  return (
    <>
      <g>
        <animate attributeName="opacity" {...sail('1', [[SHIP_BOOM, '1'], [SHIP_BOOM + 0.01, '0'], [end, '0']])} />
        <Hull />
      </g>
      {SMOKE.map(([at, u], k) => (
        <g key={k} opacity={0}>
          <animate attributeName="opacity" {...sail('0', [[at - 0.01, '0'], [at + 1, '0.9'], [SINK - 6, '0.7'], [SINK + 0.5, '0']])} />
          <animateTransform attributeName="transform" type="translate" {...sail('50 -14', [[at, '50 -14'], [SINK + 0.5, `${num(70 + u * 40)} ${num(-190 + k * 14 - u * 20)}`]])} />
          <g>
            <animateTransform attributeName="transform" type="scale" {...sail('0.4', [[at, '0.4'], [SINK + 0.5, `${num(3 + u)}`]])} />
            <path d={blob([0, 0], 12, 9, 4270 + k * 7, 0.5)} fill="url(#keihin-smoke-column)" />
          </g>
        </g>
      ))}
      <g clipPath="url(#keihin-sea)" opacity={0}>
        <animate attributeName="opacity" {...sail('0', [[SHIP_BOOM, '0'], [SHIP_BOOM + 0.01, '1'], [end, '1']])} />
        {HALVES.map(([clip, side, gone, plates]) => (
          <g key={clip}>
            <animateTransform attributeName="transform" type="translate" {...sail('0 0', [[SHIP_BOOM, '0 0'], [SHIP_BOOM + 1.4, `${side * 6} 1`], [SINK, `${side * 10} 3`], [gone - 3, `${side * 12} 14`], [gone, `${side * 13} 64`], [end, `${side * 13} 64`]], true)} />
            <g>
              <animateTransform attributeName="transform" type="rotate" {...sail('0 50 0', [[SHIP_BOOM, 0], [SHIP_BOOM + 1.2, 17], [SHIP_BOOM + 2.6, 11], [SHIP_BOOM + 4.4, 14], [SHIP_BOOM + 9, 12], [SINK, 17], [gone - 2.5, 50], [gone, 60], [end, 60]].map(([t, tilt]): [number, string] => [t, `${-side * tilt} 50 0`]), true)} />
              <g clipPath={`url(#${clip})`}><Hull wrecked /></g>
              <path d={plates} fill="none" stroke="#1E2634" strokeWidth={0.9} />
              {/* O corte em brasa e o fogo do convés, que a água apaga. */}
              <g>
                <animate attributeName="opacity" {...sail('1', [[SINK + 1, '1'], [gone - 3, '0'], [end, '0']])} />
                <path d={TEAR} fill="none" stroke="#D8501E" strokeWidth={0.8} strokeLinejoin="round" />
                {[8, 18, 30, 41].map((dx, k) => <Flame key={dx} x={50 + side * dx} y={-11} size={0.6 + noise(k + side + 4280) * 0.5} seed={4290 + k + side * 4} />)}
              </g>
            </g>
          </g>
        ))}
      </g>
      {/* Cada metade que desce: a espuma em volta, o vapor da brasa molhada, as bolhas e o último jorro. */}
      {HALVES.map(([clip, side, gone]) => (
        <g key={clip} transform={`translate(${50 + side * 22} 1)`}>
          <ellipse rx={8} ry={1} fill="#C8D4E0" opacity={0}>
            <animate attributeName="opacity" {...sail('0', [[SINK, '0'], [SINK + 3, '0.45'], [gone, '0.6'], [gone + 6, '0']])} />
            <animate attributeName="rx" {...sail('8', [[SINK, '8'], [gone, '20'], [gone + 6, '34']])} />
            <animate attributeName="ry" {...sail('1', [[SINK, '1'], [gone, '2.4'], [gone + 6, '3']])} />
          </ellipse>
          <ellipse cy={-8} rx={22} ry={12} fill="url(#keihin-steam)" opacity={0}>
            <animate attributeName="opacity" {...sail('0', [[SINK + 1.5, '0'], [SINK + 4, '0.9'], [gone, '0.6'], [gone + 3, '0']])} />
            <animate attributeName="cy" {...sail('-8', [[SINK + 1.5, '-8'], [gone + 3, '-34']])} />
          </ellipse>
          <path d="M-7 0Q-4 -9 0 -14Q4 -9 7 0Z" fill="#B8C8D8" opacity={0}>
            <animate attributeName="opacity" {...sail('0', glow(gone - 1.2, 0.6, 0.4, 1.4))} />
            <animateTransform attributeName="transform" type="scale" {...sail('1 0.1', [[gone - 1.2, '1 0.1'], [gone - 0.6, '1.3 1'], [gone + 0.6, '2 0.4']])} />
          </path>
          <g fill="none" stroke="#DCE6EE" strokeWidth={0.5} opacity={0}>
            <animate attributeName="opacity" {...sail('0', [[SINK + 3, '0'], [gone, '0.8'], [gone + 1, '0.8'], [gone + 5, '0']])} />
            {BUBBLES.map(([x, r], k) => (
              <circle key={k} cx={num(x)} cy={num(noise(k + 4590) * 3 - 1)} r={0}>
                <animate attributeName="r" values={`0;${num(r)};0`} keyTimes="0;0.8;1" dur={`${num(0.6 + r * 0.5)}s`} begin={`${num(-k * 0.23)}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </g>
        </g>
      ))}
      <g opacity={0}>
        <animate attributeName="opacity" {...sail('0', [[SHIP_BOOM + 0.4, '0'], [SHIP_BOOM + 2, '1'], [SINK + 6, '0.9'], [SINK + 22, '0']])} />
        <ellipse cx={52} cy={0.5} rx={80} ry={6} fill="url(#keihin-flareglow)" />
        {OIL_FIRE.map(([x, size], k) => <Flame key={k} x={x} y={1} size={size} seed={4300 + k} />)}
      </g>
      <ellipse cx={50} cy={0} rx={2} ry={0.5} fill="none" stroke="#FFD8A0" strokeWidth={1.2} opacity={0}>
        <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM, 0.8, 0.1, 1.4))} />
        <animate attributeName="rx" {...sail('2', [[SHIP_BOOM, '2'], [SHIP_BOOM + 1.5, '170']])} />
        <animate attributeName="ry" {...sail('0.5', [[SHIP_BOOM, '0.5'], [SHIP_BOOM + 1.5, '9']])} />
      </ellipse>
      {/* Reflexo do clarão na água e a cúpula de borrifo que o estouro levanta em volta do casco. */}
      <ellipse cx={50} cy={4} rx={110} ry={9} fill="url(#keihin-flareglow)" opacity={0}>
        <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM, 1, 1.5, 5))} />
      </ellipse>
      <g transform="translate(50 0)">
        <path d="M-30 0C-30 -24 30 -24 30 0Z" fill="#C8D0DA" transform="scale(0)" opacity={0}>
          <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM, 0.65, 0.2, 1.4))} />
          <animateTransform attributeName="transform" type="scale" {...sail('0', [[SHIP_BOOM, '0.1'], [SHIP_BOOM + 0.9, '2.2 1.4']], true)} />
        </path>
      </g>
      <circle cx={50} cy={-14} r={140} fill="url(#keihin-fireball)" opacity={0}>
        <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM, 1, 0.1, 0.9))} />
      </circle>
      {/* Domo de fogo que rompe o casco no primeiro instante, antes de a carga subir em coluna. */}
      <g transform="translate(50 0)">
        <path d="M-42 0C-42 -50 42 -50 42 0Z" fill="url(#keihin-dome)" transform="scale(0)" opacity={0}>
          <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM, 1, 0.35, 1.1))} />
          <animateTransform attributeName="transform" type="scale" {...sail('0', [[SHIP_BOOM, '0.1'], [SHIP_BOOM + 0.25, '1 1.1'], [SHIP_BOOM + 1.4, '0.8 1.7']], true)} />
        </path>
      </g>
      {/* Esfera de condensação que o choque acende em volta da bola de fogo e some num piscar. */}
      <circle cx={50} cy={-30} r={2} fill="url(#keihin-wilson)" opacity={0}>
        <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM + 0.05, 0.8, 0.15, 0.7))} />
        <animate attributeName="r" {...sail('2', [[SHIP_BOOM, '2'], [SHIP_BOOM + 0.8, '120']], true)} />
      </circle>
      {/* O cogumelo, que o vento leva devagar para a direita enquanto vira fumaça: o chapéu aceso por baixo pelo fogo do
          caule e a saia de vapor que se forma em volta da coluna. */}
      <g opacity={0}>
        <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM, 1, 7, 8))} />
        <animateTransform attributeName="transform" type="translate" {...sail('0 0', [[SHIP_BOOM, '0 0'], [SHIP_BOOM + 30, '46 -36']])} />
        {MUSHROOM.map((puff, k) => <Puff key={k} loop={sail} {...puff} />)}
        <ellipse cx={CAP[0]} cy={CAP[1] + 14} rx={46} ry={12} fill="url(#keihin-flareglow)" opacity={0}>
          <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM + 0.6, 1, 2.5, 5))} />
        </ellipse>
        <ellipse cx={50} cy={-64} rx={4} ry={1.5} fill="none" stroke="#E8E4DC" strokeWidth={5} opacity={0}>
          <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM + 1.1, 0.35, 0.6, 2.6))} />
          <animate attributeName="rx" {...sail('4', [[SHIP_BOOM + 1.1, '4'], [SHIP_BOOM + 4, '54']], true)} />
          <animate attributeName="ry" {...sail('1.5', [[SHIP_BOOM + 1.1, '1.5'], [SHIP_BOOM + 4, '8']], true)} />
        </ellipse>
      </g>
      <g opacity={0}>
        <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM, 1, 1.6, 2.4))} />
        {BURST.map((puff, k) => <Puff key={k} loop={sail} {...puff} />)}
      </g>
      {/* Chapas do casco arremessadas em arco, ardendo até caírem na água. */}
      {SHARDS.map(([dx, h, spin], k) => (
        <g key={k} opacity={0}>
          <animate attributeName="opacity" {...sail('0', [[SHIP_BOOM - 0.01, '0'], [SHIP_BOOM + 0.05, '1'], [SHIP_BOOM + 2.2, '1'], [SHIP_BOOM + 2.25, '0']])} />
          <animateMotion path={`M50 -14Q${num(50 + dx * 0.5)} ${num(-14 - h)} ${num(50 + dx)} 0`} keyPoints="0;0;1;1" keyTimes={`0;${(SHIP_BOOM / SAIL).toFixed(5)};${((SHIP_BOOM + 2.2) / SAIL).toFixed(5)};1`} calcMode="linear" dur={`${SAIL}s`} begin={`${SAIL_BEGIN}s`} repeatCount="indefinite" />
          <g>
            <animateTransform attributeName="transform" type="rotate" {...sail('0', [[SHIP_BOOM, '0'], [SHIP_BOOM + 2.2, `${spin}`]])} />
            <path d="M-3 -1.4L2.6 -2L3.4 1.2L-2.4 1.8Z" fill="#14181F" />
            <Flame x={0} y={-1} size={0.3} seed={4560 + k} />
          </g>
        </g>
      ))}
      <Blast loop={sail} at={SHIP_BOOM + 0.5} p={[22, -10]} size={1.4} seed={4250} hold={1.4} />
      <Blast loop={sail} at={SHIP_BOOM + 1.1} p={[86, -20]} size={1.8} seed={4260} hold={1.4} />
      {EMBERS.map(([dx, dy], k) => (
        <circle key={k} r={1.1} fill="#FFC060" opacity={0}>
          <animate attributeName="opacity" {...sail('0', glow(SHIP_BOOM, 1, 1, 1.4))} />
          <animateTransform attributeName="transform" type="translate" {...sail('50 -14', [[SHIP_BOOM, '50 -14'], [SHIP_BOOM + 0.9, `${num(50 + dx * 0.6)} ${num(-14 + dy)}`], [SHIP_BOOM + 2.4, `${num(50 + dx)} ${num(-14 + dy * 0.2 + 30)}`]])} />
        </circle>
      ))}
    </>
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
// Flanges nos trechos retos da tubovia e as válvulas de volante vermelho em cima do cano mais alto.
const FLANGES = [30, 96, 162, 228, 294, 350, 500, 566, 632]
const VALVES = [126, 548]
// Contêiner e pilhas de tambores no cais (x da esquerda e as cores de cada fileira, de baixo para cima).
const CONTAINER = 306
// Caminhão-tanque (タンクローリー) parado sob a ponte de canos, de frente para a esquerda.
const LORRY = 380

/**
 * Caminhão-tanque com a placa 危 (preta com a letra amarela) sobre a cabine e na traseira do tanque, as luzes de
 * posição âmbar ao longo do chassi e o reflexo do sódio no tanque.
 */
function Lorry() {
  const plate = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width={4.6} height={3.6} fill="#111111" stroke="#05080C" strokeWidth={0.3} />
      <text x={2.3} y={2.9} textAnchor="middle" fontSize={3.2} fontWeight={700} fill="#F2C230" fontFamily={JP}>危</text>
    </g>
  )
  return (
    <g transform={`translate(${LORRY} ${QUAY})`}>
      <rect x={1} y={-6.4} width={43} height={2.2} fill="#141A22" />
      <rect x={12} y={-17.5} width={31.5} height={11.5} rx={5.6} fill="#586270" stroke="#05080C" strokeWidth={0.6} />
      <rect x={12} y={-17.5} width={31.5} height={11.5} rx={5.6} fill="url(#keihin-cylv)" />
      <path d="M22 -17.4V-6.1M33 -17.4V-6.1" stroke="#2A323C" strokeWidth={0.5} />
      <path d="M14 -18.6H41" stroke="#3A4450" strokeWidth={0.8} strokeDasharray="0.8 1.6" />
      <path d="M15 -16.2H34" stroke={SODIUM} strokeWidth={0.5} opacity={0.4} />
      <path d="M1 -5.8V-15L3.4 -18.4H11.4V-5.8Z" fill="#8E96A0" stroke="#05080C" strokeWidth={0.6} />
      <path d="M2.2 -14.2L3.8 -16.8H8.6V-12.4H2.2Z" fill="#141C26" />
      <path d="M2.6 -16.4L4.4 -16.4" stroke={WHITE} strokeWidth={0.4} opacity={0.4} />
      {plate(4.4, -22.2)}
      {plate(43.6, -15)}
      {[6.5, 31, 38].map((x) => (
        <g key={x}>
          <circle cx={x} cy={-2.6} r={2.6} fill="#0A0D11" stroke="#2A323C" strokeWidth={0.5} />
          <circle cx={x} cy={-2.6} r={0.9} fill="#3A4450" />
        </g>
      ))}
      {[15, 20.5, 26, 34.5, 41].map((x) => <circle key={x} cx={x} cy={-5.3} r={0.5} fill="#FFB030" />)}
      <circle cx={1.4} cy={-7.4} r={0.6} fill="#FFE8B0" opacity={0.7} />
    </g>
  )
}
const STACKS: [number, number[][]][] = [[110, [[0, 2, 0], [1, 0]]], [578, [[2, 3, 2], [3]]]]

// Tambores de 200 L em paletes, um palete por fileira; dim escurece os que estão longe da luz.
const DRUM_PAINT = ['#1D4C96', '#B0241A', '#2A2F36', '#5E2A18']
function DrumStack({ x, base, scale, rows, dim }: { x: number; base: number; scale: number; rows: number[][]; dim: number }) {
  return (
    <g transform={`translate(${x} ${base}) scale(${scale})`}>
      {rows.map((row, r) => (
        <g key={r} transform={`translate(0 ${-r * 20})`}>
          <rect x={-0.5} y={-3} width={row.length * 13} height={3} fill="#4A3420" stroke="#05070A" strokeWidth={0.6} />
          {row.map((c, k) => (
            <g key={k} transform={`translate(${k * 13 + 6} -3)`}>
              <rect x={-6} y={-17} width={12} height={17} fill={DRUM_PAINT[c]} stroke="#05070A" strokeWidth={0.6} />
              <rect x={-6} y={-17} width={12} height={17} fill="url(#keihin-cyl)" />
              <path d="M-6 -11.3H6M-6 -5.7H6" stroke="#05070A" strokeWidth={0.9} />
              <path d="M-5 -11.9H2M-5 -6.3H2" stroke={SODIUM} strokeWidth={0.4} opacity={0.3} />
              <ellipse cy={-17} rx={6} ry={1.2} fill={DRUM_PAINT[c]} stroke="#05070A" strokeWidth={0.6} />
              <rect x={-6.4} y={-18.4} width={12.8} height={18.4} fill="#05070A" opacity={dim} />
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}

function MidLayer({ s, calm }: { s: number; calm?: boolean }) {
  const alarm = !calm && s > 0 && s < 4
  const vents = calm ? 1 : VENTING[s]
  return (
    <g>
      <rect y={QUAY} width={W} height={330 - QUAY} fill={MIDC} />
      <path d={`M0 ${QUAY}H${W}`} stroke="#2A3444" strokeWidth={0.8} />
      {TANKS.map(([x, w, h], k) => {
        const roof = `M${x - w / 2} ${QUAY - h + 6}Q${x} ${QUAY - h - 6} ${x + w / 2} ${QUAY - h + 6}`
        return (
          <g key={k}>
            <path d={`${roof}V${QUAY}H${x - w / 2}Z`} fill="url(#keihin-tank)" stroke="#232D3C" strokeWidth={0.8} />
            {/* Chapas do costado: anéis soldados na horizontal e as juntas na vertical, desencontradas. */}
            <path d={`M${x - w / 2} ${QUAY - h * 0.35}H${x + w / 2}M${x - w / 2} ${QUAY - h * 0.7}H${x + w / 2}`} stroke="#0A0E15" strokeWidth={0.8} />
            <path d={samples(6).slice(1, -1).map((u, j) => `M${num(x - w / 2 + u * w + (j % 2 ? 4 : 0))} ${num(QUAY - h * 0.35)}V${num(QUAY - h * 0.7)}M${num(x - w / 2 + u * w - (j % 2 ? 0 : 5))} ${QUAY}V${num(QUAY - h * 0.35)}`).join('')} stroke="#0A0E15" strokeWidth={0.5} opacity={0.7} />
            {/* Guarda-corpo em volta do teto, a escada em espiral e o sódio batendo na borda. */}
            <path d={roof} transform="translate(0 -2.4)" fill="none" stroke="#3A4656" strokeWidth={0.5} />
            <path d={roof} transform="translate(0 -1.2)" fill="none" stroke="#3A4656" strokeWidth={1.2} strokeDasharray="0.4 2.6" />
            <path d={`M${x - w / 2 + 2} ${QUAY}L${x + w / 2 - 2} ${QUAY - h + 8}`} stroke="#3A4656" strokeWidth={1.2} strokeDasharray="2 1.2" />
            <path d={`M${x - w / 2} ${QUAY - h + 6}Q${x} ${QUAY - h - 4} ${x + w * 0.1} ${QUAY - h - 4}`} fill="none" stroke={SODIUM} strokeWidth={0.7} opacity={0.4} />
            {/* Linha de espuma contra incêndio subindo pelo costado até a câmara no topo. */}
            <path d={`M${x + w / 2 - 6} ${QUAY}V${QUAY - h + 4}`} stroke="#4A1812" strokeWidth={1.3} />
            <rect x={x + w / 2 - 8.5} y={QUAY - h + 1} width={5} height={4} rx={0.8} fill="#5A1A14" stroke="#05080C" strokeWidth={0.5} />
            {/* Número pintado no alto do costado, acima da tubovia. */}
            <text x={x - w * 0.12} y={QUAY - h + 14} textAnchor="middle" fontSize={9} fontWeight={700} fill="#C8CCD4" opacity={0.42} fontFamily={JP}>{['第一', '第二', '第三'][k]}</text>
            {/* Dique de contenção (防油堤) em volta da base. */}
            <rect x={x - w / 2 - 8} y={QUAY - 5} width={w + 16} height={5} fill="#1A2230" stroke="#05080C" strokeWidth={0.6} />
            <path d={`M${x - w / 2 - 8} ${QUAY - 4.6}H${x + w / 2 + 8}`} stroke={SODIUM} strokeWidth={0.5} opacity={0.25} />
          </g>
        )
      })}
      {/* Contêiner de 20 pés no cais, desbotado, com as ondas da chapa e as travas da porta. */}
      <g transform={`translate(${CONTAINER} ${QUAY})`}>
        <rect x={0} y={-17} width={40} height={17} fill="#1E3248" stroke="#05080C" strokeWidth={0.7} />
        <rect x={0} y={-17} width={40} height={17} fill="url(#keihin-ribs)" />
        <path d="M0 -16.4H40M0 -0.8H40" stroke="#05080C" strokeWidth={0.8} />
        <path d="M33 -15V-2M36.5 -15V-2" stroke="#4A6078" strokeWidth={0.5} />
        <path d="M1 -16.8H26" stroke={SODIUM} strokeWidth={0.5} opacity={0.3} />
        <text x={16} y={-6.5} textAnchor="middle" fontSize={4.5} fontWeight={700} fill="#8AA0B8" opacity={0.55} fontFamily="sans-serif">KHNU 204</text>
      </g>
      {STACKS.map(([x, rows], k) => <DrumStack key={k} x={x} base={QUAY} scale={0.45} rows={rows} dim={0.45} />)}
      {/* Tubovia: três canos correndo o cais sobre cavaletes, com a ponte de canos subindo sobre a via. */}
      <g fill="none" strokeLinecap="round">
        {TRESTLES.map((x) => <path key={x} d={`M${num(x)} ${QUAY}V232M${num(x - 8)} ${QUAY}L${num(x)} 240L${num(x + 8)} ${QUAY}M${num(x - 6)} 232H${num(x + 6)}`} stroke={RAIL} strokeWidth={1.4} />)}
        {PIPES.map(([y, w, color]) => (
          <g key={y}>
            <path d={pipe(y)} stroke="#05080C" strokeWidth={w + 1.2} />
            <path d={pipe(y)} stroke={color} strokeWidth={w} />
            <path d={`M0 ${num(y - w * 0.3)}H372`} stroke="#5A6A80" strokeWidth={0.4} opacity={0.5} />
            <path d={FLANGES.map((x) => `M${x} ${num(y - w / 2 - 0.7)}V${num(y + w / 2 + 0.7)}`).join('')} stroke="#3A4A5E" strokeWidth={1.3} strokeLinecap="butt" />
          </g>
        ))}
        <path d="M376 262V214M464 262V214M376 214H464" stroke={RAIL} strokeWidth={1.6} />
        {VALVES.map((x) => (
          <g key={x}>
            <path d={`M${x} 232V227`} stroke="#3A4A5E" strokeWidth={1.4} />
            <ellipse cx={x} cy={226.6} rx={3.2} ry={1} stroke="#8A1E16" strokeWidth={0.9} />
            <path d={`M${x - 3} 226.6H${x + 3}`} stroke="#8A1E16" strokeWidth={0.5} />
          </g>
        ))}
      </g>
      <Lorry />
      {LAMPS.map((x) => (
        <g key={x}>
          {/* Poste de braço curvo com a luminária de cabeça chata e a lente acesa por baixo. */}
          <path d={`M${x} ${QUAY}V213Q${x} 205.4 ${x + 7} 205.4H${x + 9}`} fill="none" stroke={RAIL} strokeWidth={1.4} />
          <path d={`M${x} ${QUAY}V${QUAY - 3}`} stroke={RAIL} strokeWidth={2.6} />
          <path d={`M${x + 4} 210L${x - 16} ${QUAY}H${x + 36}Z`} fill="url(#keihin-cone)" />
          <path d={`M${x + 6.5} 204.2H${x + 15.5}L${x + 14.6} 206.8H${x + 7.2}Z`} fill="#2A3240" stroke="#05080C" strokeWidth={0.4} />
          <rect x={x + 7.6} y={206.6} width={6.6} height={1.6} rx={0.8} fill="#FFD9A0" />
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
        <g key={k} fill="url(#keihin-steam)">
          {/* Vapor em tufos macios que sobem, abrem e o vento leva para a direita. */}
          {[0, 1, 2, 3, 4].map((j) => (
            <circle key={j} cx={x} cy={y} r={4} opacity={STILL ? 0.5 : 0}>
              {!STILL && <animate attributeName="cy" values={`${y};${y - 44}`} dur="3s" begin={`${num(-j * 0.6 - k * 0.4)}s`} repeatCount="indefinite" />}
              {!STILL && <animate attributeName="cx" values={`${x};${x + 10 + j * 2}`} dur="3s" begin={`${num(-j * 0.6 - k * 0.4)}s`} repeatCount="indefinite" />}
              {!STILL && <animate attributeName="r" values="3;16" dur="3s" begin={`${num(-j * 0.6 - k * 0.4)}s`} repeatCount="indefinite" />}
              {!STILL && <animate attributeName="opacity" values="0;0.75;0" keyTimes="0;0.25;1" dur="3s" begin={`${num(-j * 0.6 - k * 0.4)}s`} repeatCount="indefinite" />}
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

// Perto: postes da cerca (de 34 em 34 px), a placa de entrada proibida e o transformador que solta faíscas, os cones de
// obra com a barra zebrada (コーンバー) e a máquina de bebidas (自動販売機) acesa junto à cerca.
const POSTS = samples(20).slice(0, -1).map((u) => u * W + 6)
const CONES = [270, 296, 322]
const VENDING = 590
const CANS = ['#C8281E', '#2A7AC8', '#F2C230', '#3A9A4A', '#E8E4D8', '#7A3A1E']

// Cone de obra com as duas luvas refletivas e a base quadrada.
function Cone({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 304)`}>
      <path d="M-5 0H5V-1.2H-5Z" fill="#14181E" />
      <path d="M-3.6 -1.2L-1 -14H1L3.6 -1.2Z" fill="#E0501A" stroke="#05080C" strokeWidth={0.5} />
      <path d="M-2.6 -5.6H2.6M-1.8 -9.6H1.8" stroke="#E8ECEF" strokeWidth={1.3} opacity={0.85} />
      <path d="M-1.4 -12.6L-3 -2" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.3} />
    </g>
  )
}

/** Máquina de bebidas: vitrine branca acesa com as fileiras de latas, os botões e a boca de saída; a luz se espalha no chão. */
function Vending() {
  return (
    <g transform={`translate(${VENDING} 304)`}>
      <ellipse cx={9} cy={0.5} rx={30} ry={4.5} fill="url(#keihin-vend)" />
      <circle cx={9} cy={-18} r={28} fill="url(#keihin-vend)" opacity={0.45} />
      <rect x={0} y={-34} width={18} height={34} rx={1} fill="#C8CED6" stroke="#05080C" strokeWidth={0.7} />
      <rect x={1.6} y={-32.2} width={14.8} height={15} fill="#EEF6FF" />
      {[-30.6, -25.6, -20.6].map((y, r) => [0, 1, 2, 3, 4].map((k) => <rect key={`${r}${k}`} x={2.6 + k * 2.8} y={y} width={1.6} height={3} rx={0.4} fill={CANS[(k + r * 2) % CANS.length]} />))}
      {[-26.8, -21.8, -16.8].map((y) => <path key={y} d={`M2.4 ${y}H15.6`} stroke="#3A4450" strokeWidth={0.4} />)}
      <path d="M2.6 -16H15.4" stroke="#FF3A3A" strokeWidth={0.6} strokeDasharray="0.8 2" />
      <rect x={11} y={-14.4} width={4.4} height={5.4} fill="#2A2F36" />
      <rect x={2} y={-6} width={14} height={4} fill="#14181E" />
      <rect x={1.6} y={-33.6} width={14.8} height={1.2} fill="#2A7AC8" />
    </g>
  )
}
function FenceLayer({ s, calm }: { s: number; calm?: boolean }) {
  const sparking = !calm && s >= 2 && s < 4
  return (
    <g>
      {/* Tambores guardados do lado de dentro da cerca, vistos através da tela. */}
      <DrumStack x={392} base={304} scale={0.8} rows={[[1, 0, 2]]} dim={0.5} />
      <rect y={272} width={W} height={32} fill="url(#keihin-mesh)" opacity={0.55} />
      <path d={`M0 272H${W}M0 289H${W}`} stroke="#2A3240" strokeWidth={1.2} />
      <path d={samples(68).map((u, k) => `${k ? 'L' : 'M'}${num(u * W)} ${k % 2 ? 266 : 270}`).join('')} fill="none" stroke="#3A4250" strokeWidth={0.6} />
      {POSTS.map((x) => (
        <g key={x}>
          <path d={`M${num(x)} 304V266`} stroke="#222A36" strokeWidth={2.2} />
          <path d={`M${num(x + 0.6)} 302V267`} stroke={SODIUM} strokeWidth={0.4} opacity={0.15} />
          <rect x={num(x - 1.6)} y={264.6} width={3.2} height={1.6} rx={0.6} fill="#2A323E" />
        </g>
      ))}
      {/* Meio-fio de concreto entre a cerca e a pista, em blocos. */}
      <rect y={301.5} width={W} height={4.5} fill="#262C34" />
      <path d={`M0 301.9H${W}`} stroke="#4A5260" strokeWidth={0.7} />
      <path d={samples(17).slice(1, -1).map((u) => `M${num(u * W)} 302V306`).join('')} stroke="#0A0D11" strokeWidth={0.5} />
      <g transform="translate(214 276)">
        <rect width={40} height={16} rx={1.5} fill="#E8E4D8" stroke="#05080C" strokeWidth={0.8} />
        <text x={20} y={11.5} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#C8281E" fontFamily={JP}>立入禁止</text>
      </g>
      {CONES.slice(1).map((x) => <rect key={x} x={x - 26} y={292.4} width={26} height={1.6} fill="url(#keihin-zebra)" stroke="#05080C" strokeWidth={0.3} />)}
      {CONES.map((x) => <Cone key={x} x={x} />)}
      <Vending />
      {/* Subestação em gabinete (キュービクル) sobre a base de concreto: duas portas com venezianas e trinco, a placa
          de alta tensão, a face lateral na sombra e as buchas de porcelana em cima, de onde saem as faíscas. */}
      <g transform="translate(500 270)">
        <rect x={-14} y={31} width={30} height={3.4} fill="#2E343C" stroke="#05080C" strokeWidth={0.5} />
        <rect x={-12} y={0} width={24} height={31} fill="#2A323C" stroke="#05080C" />
        <rect x={9} y={0.5} width={2.6} height={30} fill="#141A22" />
        <path d="M-12 0.6H12" stroke={SODIUM} strokeWidth={0.5} opacity={0.3} />
        <path d="M-0.5 1.5V30" stroke="#05080C" strokeWidth={0.6} />
        <path d={[3, 4.6, 6.2, 7.8, 23.4, 25, 26.6].map((y) => `M-10 ${y}H-2.5M1.5 ${y}H7.5`).join('')} stroke="#141A22" strokeWidth={0.7} />
        <rect x={-3} y={14} width={1} height={3} fill="#8A949E" />
        <rect x={1} y={14} width={1} height={3} fill="#8A949E" />
        <path d="M-7.4 18.6L-4.6 13.6L-1.8 18.6Z" fill="#F2C230" stroke="#05080C" strokeWidth={0.3} />
        <path d="M-4.3 14.8L-5.2 16.6H-4.1L-4.9 18" fill="none" stroke="#05080C" strokeWidth={0.4} />
        <rect x={1.6} y={10} width={6} height={2.4} fill="#E8E4D8" />
        <text x={4.6} y={11.9} textAnchor="middle" fontSize={2} fontWeight={700} fill="#C8281E" fontFamily={JP}>高圧危険</text>
        <path d="M-6 0V-10M6 0V-10" stroke="#5A6470" strokeWidth={1.6} />
        {[-6, 6].map((x) => [-2.6, -5, -7.4].map((y) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={2} ry={0.7} fill="#9AA0A8" stroke="#05080C" strokeWidth={0.25} />))}
        <circle cx={-6} cy={-11} r={1.6} fill="#8A949E" />
        <circle cx={6} cy={-11} r={1.6} fill="#8A949E" />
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
// Manchas de óleo no concreto (x, y, raio).
const STAINS = [[214, 318, 16], [452, 316, 12], [618, 320, 20]]
function NearLayer() {
  return (
    <g>
      <path d={`M0 330V306H${W}V330Z`} fill="url(#keihin-concrete)" />
      <path d={`M0 313H${W}`} stroke="#C8A020" strokeWidth={2.2} strokeDasharray="22 12" opacity={0.6} />
      {/* Juntas de dilatação e manchas de óleo. */}
      <path d={samples(8).slice(0, -1).map((u) => `M${num(u * W + 40)} 307L${num(u * W + 34)} 330`).join('')} stroke="#05070A" strokeWidth={0.8} opacity={0.7} />
      {STAINS.map(([x, y, r], k) => <path key={k} d={blob([x, y], r, r * 0.16, 3750 + k * 12, 0.5)} fill="#05070A" opacity={0.55} />)}
      {/* Canaleta de drenagem com a grelha de aço, em placas, e a tampa de bueiro. */}
      {samples(10).slice(0, -1).map((u) => (
        <g key={u}>
          <rect x={num(u * W + 2)} y={326.5} width={64} height={3} fill="#0A0D11" stroke="#2A323C" strokeWidth={0.5} />
          <rect x={num(u * W + 2)} y={326.5} width={64} height={3} fill="url(#keihin-grate)" />
        </g>
      ))}
      <g transform="translate(338 319)">
        <ellipse rx={10} ry={2.6} fill="#1A1F26" stroke="#05070A" strokeWidth={0.6} />
        <ellipse rx={7.5} ry={1.8} fill="none" stroke="#2E3640" strokeWidth={0.5} />
        <path d="M-6 0H6M-4 -1.2L4 1.2M-4 1.2L4 -1.2" stroke="#2E3640" strokeWidth={0.4} />
        <path d="M-8 -1.4A10 2.6 0 0 1 4 -2.5" fill="none" stroke={SODIUM} strokeWidth={0.4} opacity={0.3} />
      </g>
      {PUDDLES.map(([x, rx, color], k) => (
        <g key={k}>
          <ellipse cx={x} cy={322} rx={rx} ry={3.6} fill="#0A1018" />
          <ellipse cx={x} cy={322} rx={rx * 0.8} ry={2.4} fill={color} opacity={0.18}>
            {!STILL && <animate attributeName="opacity" values="0.18;0.08;0.18" dur={`${2 + k * 0.5}s`} repeatCount="indefinite" />}
          </ellipse>
          <path d={`M${x - rx * 0.5} 322H${x + rx * 0.3}`} stroke={color} strokeWidth={0.6} opacity={0.5} />
          {/* Anéis da chuva batendo na poça. */}
          {!STILL && [0, 1, 2].map((j) => {
            const [dur, begin] = [`${num(1.1 + noise(k * 5 + j + 3960) * 0.7)}s`, `${num(-noise(k * 5 + j + 3970) * 2)}s`]
            return (
              <ellipse key={j} cx={num(x + (noise(k * 5 + j + 3980) - 0.5) * rx * 1.2)} cy={322} rx={0.3} ry={0.1} fill="none" stroke="#9AB0C8" strokeWidth={0.3}>
                <animate attributeName="rx" values="0.3;4" dur={dur} begin={begin} repeatCount="indefinite" />
                <animate attributeName="ry" values="0.1;1" dur={dur} begin={begin} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.7;0" dur={dur} begin={begin} repeatCount="indefinite" />
              </ellipse>
            )
          })}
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
          {/* Cavalete de obra: a tábua zebrada, os pés em A com a sapata de borracha e o pisca no alto. */}
          <path d="M-15 -13L-18.4 0M-15 -13L-11.6 0M15 -13L11.6 0M15 -13L18.4 0" stroke="#3A4250" strokeWidth={1.3} />
          <path d="M-17 -4.4H-13M13 -4.4H17" stroke="#3A4250" strokeWidth={0.8} />
          <path d="M-20 0H-10M10 0H20" stroke="#14171A" strokeWidth={1.6} strokeLinecap="round" />
          <rect x={-18} y={-12} width={36} height={6} fill="url(#keihin-zebra)" stroke="#05070A" strokeWidth={0.6} />
          <path d="M-17.4 -11.4H17.4" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.35} />
          <path d="M-14 -12V-13.2" stroke="#3A4250" strokeWidth={0.8} />
          <circle cx={-14} cy={-14} r={2.6} fill="url(#keihin-flareglow)" />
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
// Nuvens de fumaça (x, y, meia largura).
const CLOUDS = [[80, 70, 110], [300, 50, 140], [520, 84, 120], [640, 40, 70]]
// Respingos da chuva no concreto: piscam em pontos soltos do chão, cada um no seu ritmo.
const SPLASHES = Array.from({ length: 18 }, (_, k): [number, number, number] => [noise(k + 3830) * W, 308 + noise(k + 3840) * 17, 0.7 + noise(k + 3850) * 0.8])

export function Keihin({ s, speed, calm, armed: arms, mouth = false }: { s: number; speed: number; calm?: boolean; armed?: boolean; mouth?: boolean }) {
  const armed = !!arms && !calm && !STILL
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
        <linearGradient id="keihin-tank">
          <stop offset="0" stopColor="#0C111A" />
          <stop offset=".3" stopColor="#1E2836" />
          <stop offset=".62" stopColor="#141B27" />
          <stop offset="1" stopColor="#090D14" />
        </linearGradient>
        <linearGradient id="keihin-cyl">
          <stop offset="0" stopColor="#000000" stopOpacity={0.55} />
          <stop offset=".28" stopColor="#FFFFFF" stopOpacity={0.14} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.6} />
        </linearGradient>
        <pattern id="keihin-ribs" patternUnits="userSpaceOnUse" width="2.4" height="17">
          <rect width="1.2" height="17" fill="#000000" opacity={0.28} />
        </pattern>
        <pattern id="keihin-grate" patternUnits="userSpaceOnUse" width="1.8" height="3">
          <rect width="0.7" height="3" fill="#3A4450" />
        </pattern>
        <linearGradient id="keihin-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A1622" />
          <stop offset=".6" stopColor="#3A2630" />
          <stop offset="1" stopColor="#7A4630" />
        </linearGradient>
        <radialGradient id="keihin-steam">
          <stop offset="0" stopColor="#C8CCD4" stopOpacity={0.55} />
          <stop offset=".6" stopColor="#B8BCC4" stopOpacity={0.25} />
          <stop offset="1" stopColor="#B8BCC4" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="keihin-smoke">
          <stop offset="0" stopColor="#6A5E56" stopOpacity={0.35} />
          <stop offset="1" stopColor="#6A5E56" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="keihin-glint">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.6} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="keihin-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A6262" stopOpacity={0} />
          <stop offset=".55" stopColor="#7A6262" stopOpacity={0.16} />
          <stop offset="1" stopColor="#7A6262" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="keihin-cylv" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity={0.45} />
          <stop offset=".25" stopColor="#FFFFFF" stopOpacity={0.18} />
          <stop offset=".55" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.6} />
        </linearGradient>
        <radialGradient id="keihin-vend">
          <stop offset="0" stopColor="#DFF0FF" stopOpacity={0.55} />
          <stop offset="1" stopColor="#9FC8FF" stopOpacity={0} />
        </radialGradient>
        <pattern id="keihin-zebra" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#E8B320" />
          <rect width="4" height="8" fill="#14171A" />
        </pattern>
        <clipPath id="keihin-frame"><rect width={W} height={330} rx={14} /></clipPath>
        <radialGradient id="keihin-zap">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".3" stopColor="#8FF6FF" stopOpacity={0.8} />
          <stop offset="1" stopColor="#2FD8FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="keihin-fireball">
          <stop offset="0" stopColor="#FFF6D8" />
          <stop offset=".35" stopColor="#FFB040" stopOpacity={0.85} />
          <stop offset="1" stopColor="#C8401A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="keihin-blast" gradientUnits="userSpaceOnUse" cx={90} cy={215} r={430}>
          <stop offset="0" stopColor="#FFF6D8" />
          <stop offset=".12" stopColor="#FFC070" stopOpacity={0.9} />
          <stop offset=".45" stopColor="#C86040" stopOpacity={0.45} />
          <stop offset="1" stopColor="#402040" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="keihin-smoke-column" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E1A1E" />
          <stop offset=".6" stopColor="#3A2A2A" />
          <stop offset="1" stopColor="#8A4E32" />
        </linearGradient>
        <linearGradient id="keihin-searchlight" x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0" stopColor="#F4F8FF" stopOpacity={0.4} />
          <stop offset="1" stopColor="#F4F8FF" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="keihin-dust">
          <stop offset="0" stopColor="#9A7A62" stopOpacity={0.55} />
          <stop offset=".6" stopColor="#6A5648" stopOpacity={0.25} />
          <stop offset="1" stopColor="#6A5648" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="keihin-dome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6D8" />
          <stop offset=".5" stopColor="#FFB040" />
          <stop offset="1" stopColor="#E8601E" stopOpacity={0.6} />
        </linearGradient>
        {/* Esfera de condensação: transparente no meio, um véu claro na casca. */}
        <radialGradient id="keihin-wilson">
          <stop offset=".7" stopColor="#E8E4DC" stopOpacity={0} />
          <stop offset=".92" stopColor="#E8E4DC" stopOpacity={0.45} />
          <stop offset="1" stopColor="#E8E4DC" stopOpacity={0} />
        </radialGradient>
        {/* Água para o casco que afunda, e as duas metades dele, partidas num corte dentado. */}
        <clipPath id="keihin-sea"><rect x={-60} y={-300} width={260} height={301} /></clipPath>
        <clipPath id="keihin-bow"><path d="M-10 -60H50L46 -30L53 -14L47 -4L52 10H-10Z" /></clipPath>
        <clipPath id="keihin-stern"><path d="M50 -60H130V10H52L47 -4L53 -14L46 -30Z" /></clipPath>
      </defs>
      <g clipPath="url(#keihin-frame)">
        <Shake on={armed}>
          <rect width={W} height={330} fill="url(#keihin-sky)" />
          {samples(14).map((u, k) => <circle key={k} cx={num(u * W)} cy={num(6 + noise(k + 3900) * 70)} r={num(0.4 + noise(k + 3920) * 0.5)} fill="#C8D0E0" opacity={num(0.15 + noise(k + 3940) * 0.3)} />)}
          <Layer speed={speed} factor={0.03}>
            {/* Nuvens baixas de fumaça, acesas por baixo pelo laranja da refinaria: cada uma, um bolo de tufos. */}
            {CLOUDS.map(([x, y, rx], k) => (
              <g key={k}>
                <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.16} fill="url(#keihin-smog)" />
                {[-0.55, -0.2, 0.15, 0.5].map((dx, j) => (
                  <path key={j} d={blob([x + dx * rx, y + (j % 2 ? 1 : -1.5)], rx * (0.32 + noise(k * 4 + j + 4000) * 0.14), rx * 0.07 + 2, 4010 + k * 8 + j, 0.45)} fill="url(#keihin-cloud)" opacity={0.5} />
                ))}
              </g>
            ))}
          </Layer>
          <Plane />
          {armed && <SkyFlash peak={1} fill="url(#keihin-blast)" />}
          <Layer speed={speed} factor={0.04}><Distant /><Bridge /></Layer>
          <rect y={HORIZON} width={W} height={QUAY - HORIZON} fill="url(#keihin-water)" />
          <Layer speed={speed} factor={0.08}><FarLayer s={s} calm={calm} /></Layer>
          {/* Névoa baixa sobre o canal, entre a outra margem e o cais. */}
          <rect y={206} width={W} height={34} fill="url(#keihin-mist)" />
          <Tanker armed={armed} />
          {!STILL && (mouth ? [0, 1, 2].map((k) => <Helicopter key={k} armed={armed} hover={hoverOf(k, true)} loop={LASER_LOOP} begin={HELI_BEGIN + HELI * (k + 1) - LASER_LOOP} />) : <Helicopter armed={armed} />)}
          <Layer speed={speed} factor={0.3}><MidLayer s={s} calm={calm} /></Layer>
          <Layer speed={speed} factor={0.6}><FenceLayer s={s} calm={calm} /></Layer>
          <Layer speed={speed} factor={1}><NearLayer /></Layer>
          {!STILL && (
            <g fill="none" stroke="#9AB0C8" strokeWidth={0.4} strokeLinecap="round">
              {SPLASHES.map(([x, y, dur], k) => (
                <path key={k} d={`M${num(x - 1.4)} ${num(y)}L${num(x - 0.4)} ${num(y - 1.4)}M${num(x + 1.4)} ${num(y)}L${num(x + 0.4)} ${num(y - 1.4)}`} opacity={0}>
                  <animate attributeName="opacity" values="0;0.7;0;0" keyTimes="0;0.06;0.2;1" dur={`${num(dur)}s`} begin={`${num(-noise(k + 3860) * 2)}s`} repeatCount="indefinite" />
                </path>
              ))}
            </g>
          )}
          {armed && <Shockwave />}
          {armed && <Beams mouth={mouth} />}
          {armed && <SkyFlash peak={0.22} fill="#FFB070" />}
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
        </Shake>
      </g>
    </svg>
  )
}
