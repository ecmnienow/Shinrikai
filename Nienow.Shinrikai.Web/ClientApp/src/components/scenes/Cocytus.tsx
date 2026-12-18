import { useContext, type CSSProperties } from 'react'
import { add, blob, Censored, noise, num, pt, samples, STILL, type Pt } from '../battle/art'
import { Layer } from './Graveyard'
import { cracks } from '../monsters/Zirnitra'

/*
 * Isca do Abadom (lenda em lore.ts): ele preso até o peito no gelo do Cocito, roendo um traidor de cabeça para dentro
 * da boca e pernas para fora, chorando sangue que congela, com o vento das asas gelando o lago. No gelo, os condenados
 * da Judeca, cobertos inteiros, e na beira as cabeças dos de Antenora para fora, com Ugolino roendo a nuca de
 * Ruggieri. Diante dele, presa no gelo, a chave do poço do abismo; à esquerda, Dante e Virgílio. É o próprio Dragon
 * com a aparência gelada, parado no primeiro quadro, com isto por cima (ver Abaddon).
 * Cada golpe é uma fase:
 *  0. o gelo inteiro, o olho fechado sob a geada; as pernas do traidor esperneiam; Dante olha de trás de Virgílio;
 *  1. o gelo racha em volta dele com o vermelho por dentro e solta vapor, o olho abre em brasa, a chave esquenta, o
 *     traidor para de espernear e Dante se agarra a Virgílio;
 *  2. o gelo se parte em blocos que se erguem do peito, a água derretida empoça, a luz vermelha corre sob o gelo e
 *     acende os condenados, a chave fica em brasa e solta vapor, ele bafeja, e Virgílio põe Dante nas costas para
 *     descer pelo corpo dele.
 * Ao sair da isca (wake) o gelo estoura em estilhaços, o traidor cai, um clarão vermelho sai do olho, a onda de choque
 * corre no lago e o vapor sobe; curado de volta (sleep), o gelo se refaz sobre ele.
 */
export type IceEntry = 'still' | 'wake' | 'sleep'

const vars = (v: Record<string, string | number>) => v as CSSProperties
const ICE = '#9EC4E8'
const ICE_DEEP = '#2A4A72'
const HELL = '#FF3A1A'
const BLOOD = '#6E0A0A'

// Linha do gelo: a superfície do lago passa à altura do peito dele, e o gelo se amontoa contra o peito e a anca.
const SURFACE = 236
const MOUND = `M0 ${SURFACE}L276 ${SURFACE}Q290 ${SURFACE - 2} 300 226Q312 212 326 214Q346 208 362 218Q380 226 404 228Q440 230 462 226Q486 214 508 216Q526 218 534 228Q546 ${SURFACE - 2} 560 ${SURFACE}L680 ${SURFACE}L680 330L0 330Z`
// Aresta clara da superfície, onde o gelo pega a luz, e a franja de cristais no amontoado.
const RIM = `M0 ${SURFACE + 0.6}L276 ${SURFACE + 0.6}Q290 ${SURFACE - 1.4} 300 226.6Q312 212.6 326 214.6Q346 208.6 362 218.6Q380 226.6 404 228.6Q440 230.6 462 226.6Q486 214.6 508 216.6Q526 218.6 534 228.6Q546 ${SURFACE - 1.4} 560 ${SURFACE + 0.6}L680 ${SURFACE + 0.6}`
const SPIKES = samples(40).map((u, k): Pt => {
  const x = 296 + u * 250
  return [x, (x < 380 ? 214 + (x - 326) ** 2 * 0.004 : x < 480 ? 226 : 218 + (x - 508) ** 2 * 0.006) - 1 + noise(k + 600) * 2]
})

// Bolhas presas no gelo e os veios brancos de tensão.
const BUBBLES = Array.from({ length: 40 }, (_, k): [number, number, number] => [noise(k + 610) * 680, SURFACE + 8 + noise(k + 620) * 84, 0.5 + noise(k + 630) * 1.5])
const VEINS = samples(14).slice(1).map((u, k) => {
  const [x, y] = [u * 680, SURFACE + 14 + noise(k + 640) * 60]
  return `M${num(x)} ${num(y)}q${num(10 + noise(k + 650) * 20)} ${num((noise(k + 660) - 0.5) * 12)} ${num(30 + noise(k + 670) * 30)} ${num((noise(k + 680) - 0.5) * 8)}`
}).join('')

/*
 * Condenados da Judeca, cobertos pelo gelo (x, y do quadril, giro, tamanho): deitados, em pé, de cabeça para baixo,
 * curvados com o rosto nos pés. Cada um é uma silhueta de corpo, com braços e pernas nas juntas.
 */
const DAMNED: [number, number, number, number][] = [[70, 286, 90, 1], [168, 300, 0, 0.9], [236, 276, 180, 0.8], [432, 296, -20, 1], [598, 282, 160, 0.9], [640, 310, 70, 0.8], [120, 318, -60, 0.7], [520, 312, 10, 0.75], [300, 314, 120, 0.85], [380, 270, -150, 0.7], [470, 320, 40, 0.8], [20, 312, -30, 0.75]]
/*
 * Os cadáveres presos no gelo, cada um numa pose de juntas (quadril perto da origem, cabeça para cima): em pé
 * empurrando o gelo de cima com as mãos, contorcido, encolhido, curvado em arco com o rosto nos pés e de braços e
 * pernas abertos como quem caiu. O corpo leva o rosto de órbitas e boca abertas, o cabelo solto parado na água que
 * congelou, as costelas marcadas pela fome do frio, mãos de dedos abertos e a geada no lado da luz;
 * alguns, a ferida de onde o sangue subiu e congelou.
 */
type Pose = { head: Pt; neck: Pt; sh: [Pt, Pt]; el: [Pt, Pt]; ha: [Pt, Pt]; hip: [Pt, Pt]; kn: [Pt, Pt]; ft: [Pt, Pt] }
const POSES: Pose[] = [
  { head: [0, -17.5], neck: [0, -13], sh: [[-5, -11], [5, -11]], el: [[-9, -17], [9, -18]], ha: [[-8, -24], [10, -25]], hip: [[-3.4, 2], [3.4, 2]], kn: [[-4, 12], [4.4, 12]], ft: [[-4.6, 22], [5, 22]] },
  { head: [-3, -17], neck: [-1, -13], sh: [[-6, -11], [4, -10]], el: [[-12, -14], [9, -4]], ha: [[-15, -21], [13, 1]], hip: [[-1.4, 2], [4.6, 1.6]], kn: [[-6, 10], [10, 8]], ft: [[-3, 19], [8, 18]] },
  { head: [4, -12], neck: [2, -9], sh: [[-1, -8], [5, -6]], el: [[3, -1], [8, 0]], ha: [[7, 4], [10, 5]], hip: [[-3, 2], [1, 4]], kn: [[6, 0], [9, 3]], ft: [[2, 9], [5, 11]] },
  { head: [-8, 10], neck: [-8, 6], sh: [[-9, 3], [-5, 2]], el: [[-13, 8], [-10, 10]], ha: [[-12, 14], [-7, 15]], hip: [[1, -2], [4, 1]], kn: [[-2, 8], [2, 10]], ft: [[-6, 14], [-3, 16]] },
  { head: [1, -17], neck: [0, -13], sh: [[-5, -11], [5, -11]], el: [[-12, -9], [12, -14]], ha: [[-18, -12], [17, -11]], hip: [[-3, 2], [3, 2]], kn: [[-9, 10], [8, 11]], ft: [[-12, 19], [13, 18]] },
]
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const unit = (a: Pt, b: Pt): Pt => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
}
const turnBy = ([x, y]: Pt, a: number): Pt => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
const seg = (a: Pt, b: Pt) => `M${pt(a)}L${pt(b)}`
const BODIES = POSES.map(({ head, neck, sh, el, ha, hip, kn, ft }) => {
  const mid = mix(mix(sh[0], sh[1], 0.5), mix(hip[0], hip[1], 0.5), 0.5)
  const waist = (j: number) => mix(mix(sh[j], hip[j], 0.55), mid, 0.18)
  const up = unit(mix(hip[0], hip[1], 0.5), mix(sh[0], sh[1], 0.5))
  const rib = (t: number) => {
    const [a, b] = [mix(sh[0], hip[0], t), mix(sh[1], hip[1], t)]
    return `M${pt(a)}Q${pt(add(mix(a, b, 0.5), [up[0] * 1.6, up[1] * 1.6]))} ${pt(b)}`
  }
  const fingers = (j: number) => {
    const d = unit(el[j], ha[j])
    return [-0.7, -0.25, 0.2, 0.65].map((a) => seg(ha[j], add(ha[j], turnBy([d[0] * 2.6, d[1] * 2.6], a)))).join('')
  }
  const foot = (j: number) => {
    const d = turnBy(unit(kn[j], ft[j]), j ? 1.4 : -1.4)
    return seg(ft[j], add(ft[j], [d[0] * 2.8, d[1] * 2.8]))
  }
  return {
    torso: `M${pt(sh[0])}L${pt(sh[1])}Q${pt(waist(1))} ${pt(hip[1])}L${pt(hip[0])}Q${pt(waist(0))} ${pt(sh[0])}Z`,
    upper: [0, 1].map((j) => seg(sh[j], el[j])).join(''),
    fore: [0, 1].map((j) => seg(el[j], ha[j])).join(''),
    thigh: [0, 1].map((j) => seg(hip[j], kn[j])).join(''),
    shin: [0, 1].map((j) => seg(kn[j], ft[j])).join(''),
    neck: seg(neck, mix(sh[0], sh[1], 0.5)),
    ribs: [0.22, 0.34, 0.46].map(rib).join('') + seg(mix(sh[0], sh[1], 0.5), mid) + `M${pt(hip[0])}Q${pt(add(mix(hip[0], hip[1], 0.5), [up[0] * -1.4, up[1] * -1.4]))} ${pt(hip[1])}`,
    hands: fingers(0) + fingers(1),
    feet: foot(0) + foot(1),
    knees: kn,
    frost: `M${pt(sh[0])}Q${pt(waist(0))} ${pt(hip[0])}`,
    wound: mix(mix(sh[1], hip[0], 0.5), mid, 0.3),
    head,
    tilt: (Math.atan2(head[1] - neck[1], head[0] - neck[0]) * 180) / Math.PI + 90,
  }
})

function Corpse({ pose, lit, wounded, censored }: { pose: number; lit: boolean; wounded: boolean; censored: boolean }) {
  const b = BODIES[pose]
  const [skin, dark, face] = lit ? ['#5A1414', '#1A0404', '#9A4A4A'] : [ICE_DEEP, '#0C1A30', '#6A7A98']
  const [wx, wy] = b.wound
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={b.thigh} stroke={skin} strokeWidth={3.8} />
      <path d={b.shin} stroke={skin} strokeWidth={2.8} />
      <path d={b.feet} stroke={skin} strokeWidth={1.4} />
      <path d={b.torso} fill={skin} stroke={skin} strokeWidth={1.6} />
      <path d={b.neck} stroke={skin} strokeWidth={2} />
      <path d={b.upper} stroke={skin} strokeWidth={2.8} />
      <path d={b.fore} stroke={skin} strokeWidth={2.1} />
      <path d={b.hands} stroke={skin} strokeWidth={0.6} />
      <path d={b.ribs} fill="none" stroke={dark} strokeWidth={0.4} opacity={0.8} />
      {b.knees.map(([kx, ky], j) => <circle key={j} cx={kx} cy={ky} r={0.7} fill={dark} opacity={0.6} />)}
      <path d={b.frost} fill="none" stroke="#C8DCF0" strokeWidth={0.5} opacity={0.5} />
      <g transform={`translate(${pt(b.head)}) rotate(${num(b.tilt)}) scale(0.46)`}>
        <DeadFace eyes={pose % 2 ? 'open' : 'hollow'} mouth="scream" hair="drowned" face={face} shade={lit ? '#3A0A0A' : LIVID_DARK} />
      </g>
      {wounded && !censored && (
        <g>
          <path d={`M${num(wx - 1.6)} ${num(wy - 1)}l3.2 2`} stroke={BLOOD} strokeWidth={0.9} />
          <path d={`M${num(wx)} ${num(wy)}q3 -3 1 -7t2 -7`} fill="none" stroke={BLOOD} strokeWidth={0.7} opacity={0.6} />
        </g>
      )}
    </g>
  )
}

function Damned({ x, y, turn, k, lit, j }: { x: number; y: number; turn: number; k: number; lit: boolean; j: number }) {
  const censored = useContext(Censored)
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k * 1.35})`} opacity={lit ? 0.8 : 0.6}>
      <Corpse pose={j % POSES.length} lit={lit} wounded={j % 3 === 0} censored={censored} />
    </g>
  )
}

// Cabeças de Antenora para fora do gelo, com as lágrimas congeladas nos olhos; a da direita é Ugolino roendo a nuca
// de Ruggieri, que fica na frente dele, de costas.
const HEADS: [number, Grief][] = [[30, 'scream'], [96, 'chatter'], [140, 'bowed'], [236, 'scream'], [548, 'chatter'], [596, 'visor']]
function Ugolino() {
  const censored = useContext(Censored)
  return (
    <g transform={`translate(640 ${SURFACE}) scale(0.6)`}>
      {/* Ruggieri, de costas, e Ugolino atrás dele, de dentes na nuca. */}
      <path d="M-14 0Q-15 -9 -8 -11Q-1 -10 -1 0Z" fill={LIVID_DARK} stroke="#3A3036" strokeWidth={0.5} />
      <path d="M-14 -4Q-12 -11 -6 -11" fill="none" stroke="#5A5048" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M-2 0Q-2 -12 6 -13Q13 -11 12 0Z" fill={LIVID} stroke="#3A3036" strokeWidth={0.5} />
      <path d="M0 -10Q6 -16 12 -9" fill="none" stroke="#6A6058" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M2 -7h2.4" stroke="#2A1E1C" strokeWidth={0.8} strokeLinecap="round" />
      {!censored && <path d="M-1 -6Q-3 -5 -2 -3Q-4 -2 -3 0M-3 0Q-4 6 -2 12Q-3 18 -1 24" fill="none" stroke={BLOOD} strokeWidth={1.4} strokeLinecap="round" />}
      <path d="M-18 1Q-2 -2 16 1" fill="none" stroke="#E8F4FF" strokeWidth={1.4} strokeLinecap="round" />
    </g>
  )
}

/*
 * Dante e Virgílio na beira do gelo, de perfil para ele, na escala de gente da isca (48 de altura, sete cabeças e meia;
 * as cabeças presas no gelo e os braços em volta seguem a mesma medida). Virgílio de túnica clara e manto atravessado
 * no peito, cabelo grisalho e coroa de louro, sandálias, apontando para ele; Dante de lucco vermelho até os pés,
 * capuz com a ponta caída nas costas, a touca branca em volta do rosto e o perfil de nariz curvo. O hálito dos dois
 * congela na frente da boca. Na primeira fase, Dante espia de trás do mestre com a mão no ombro dele; na segunda, se
 * encolhe e se agarra ao manto; na terceira, vai nas costas de Virgílio, de braços no pescoço e pernas em volta da
 * cintura, e Virgílio o segura para descer pelo pelo do anjo. Quando ele acorda, Virgílio atravessa o gelo com Dante
 * nas costas até a pata dianteira e desce por ela para baixo do chão, a caminho da burella; curado de volta, sobem
 * por ali até a beira.
 */
const LAUREL = samples(8).map((u, k): [number, number, number] => {
  const at = (p: number, c: number, e: number) => (1 - u) ** 2 * p + 2 * (1 - u) * u * c + u ** 2 * e
  const slope = (p: number, c: number, e: number) => 2 * (1 - u) * (c - p) + 2 * u * (e - c)
  return [at(-2.2, 1, 4.4), at(-45.6, -49.4, -47.2), (Math.atan2(slope(-45.6, -49.4, -47.2), slope(-2.2, 1, 4.4)) * 180) / Math.PI + (k % 2 ? 35 : -35)]
})
const VIRGIL_SKIN = '#D8C0A8'
const DANTE_SKIN = '#D8B8A0'
const ROBE = '#B8B0A0'
const ROBE_DARK = '#8A8270'
const LUCCO = '#9A1A14'
const LUCCO_DARK = '#5A0A08'

function Virgil({ phase }: { phase: number }) {
  return (
    <g>
      <path d="M-3 -0.6Q-0.4 -1.4 0.8 -0.2Q-1 0.3 -3 0Z" fill="#4A3A2A" />
      <path d="M-4.6 -40Q-6.4 -30 -6.8 -20Q-7.6 -9 -8.4 -1.4Q0 0.6 8 -1.4Q7.2 -10 6.4 -20Q6.2 -31 4.8 -40Q0 -41.6 -4.6 -40Z" fill={ROBE} stroke="#2A2620" strokeWidth={0.4} />
      <path d="M-3 -26Q-3.6 -14 -4.6 -2M0 -27Q0.4 -14 0 -1.2M3 -26Q4 -14 5 -2M-5.4 -18Q-6 -10 -6.8 -2" fill="none" stroke={ROBE_DARK} strokeWidth={0.4} />
      <path d="M1.4 -24Q2 -14 2.4 -2" fill="none" stroke="#D8D0C0" strokeWidth={0.5} opacity={0.7} />
      <path d="M-4.8 -40.4Q0 -41.8 4.6 -40Q3 -33 -1 -28Q-4 -24 -6.6 -20.8Q-6.4 -31 -4.8 -40.4Z" fill="#CEC6B4" stroke="#2A2620" strokeWidth={0.3} />
      <path d="M2.6 -38Q0 -33 -3.6 -28.6M0.4 -39.6Q-2 -34 -5.2 -30" fill="none" stroke={ROBE_DARK} strokeWidth={0.35} />
      <path d="M-1 -31.6q1 -0.6 1.8 0.2q-0.6 1 -1.8 0.4Z" fill={VIRGIL_SKIN} stroke="#5A4030" strokeWidth={0.2} />
      <path d="M3 -0.8Q6.4 -1.6 7.6 -0.2Q5.4 0.4 3 0Z" fill={VIRGIL_SKIN} stroke="#4A3A2A" strokeWidth={0.4} />
      <path d="M3.6 -0.9l0.4 0.8M5.2 -1.1l0.3 1" stroke="#4A3A2A" strokeWidth={0.4} />
      <path d="M-8 -1.6Q0 0.2 7.8 -1.6" fill="none" stroke={FROST_WHITE} strokeWidth={0.5} opacity={0.6} />
      <path d="M-0.4 -41.8L-0.2 -39.8H2.2L2 -41.8Z" fill={VIRGIL_SKIN} />
      <path d="M-1.8 -44Q-2.6 -48.4 1 -48.8Q4 -48.8 4.2 -46L4.4 -45.2Q5.4 -44.2 4.6 -43.8L4.6 -42.8Q4 -41.4 2.4 -41.4Q0 -41.4 -1.2 -42.2Q-2.2 -43 -1.8 -44Z" fill={VIRGIL_SKIN} stroke="#5A4030" strokeWidth={0.3} />
      <path d="M-1.8 -44Q-2.8 -48.6 1 -49.2Q4 -49.2 4.4 -46.6Q2.8 -47.6 1.6 -47Q0.8 -45.6 -0.4 -45.8Q-1.4 -45.4 -1.8 -44Z" fill="#8A8478" />
      {LAUREL.map(([x, y, a], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={0.9} ry={0.38} transform={`rotate(${num(a)} ${num(x)} ${num(y)})`} fill="#4A7A30" stroke="#2A4A18" strokeWidth={0.12} />)}
      <path d="M0.2 -45.2q-0.9 0.2 -0.6 1.4q0.5 0.4 0.9 0" fill="none" stroke="#8A6A50" strokeWidth={0.3} />
      <path d="M2.6 -46.4q0.8 -0.4 1.6 0" fill="none" stroke="#5A5048" strokeWidth={0.3} />
      <path d="M3.1 -45.6h0.8" stroke="#1A120C" strokeWidth={0.35} strokeLinecap="round" />
      <path d="M3.8 -42.8h0.8M2.6 -44.2q0.6 0.8 1.6 0.6" fill="none" stroke="#7A5A48" strokeWidth={0.25} strokeLinecap="round" />
      {phase === 2 ? (
        <g>
          <path d="M3 -39Q2.6 -31 -1.6 -27L-4.8 -25.8" fill="none" stroke={ROBE} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M3 -39Q2.6 -31 -1.6 -27" fill="none" stroke={ROBE_DARK} strokeWidth={0.3} />
          <circle cx={-5.2} cy={-25.8} r={0.9} fill={VIRGIL_SKIN} stroke="#5A4030" strokeWidth={0.2} />
        </g>
      ) : (
        <g>
          <path d="M2.8 -39.6Q7 -38.8 9 -36.6L14 -38.4L14.2 -36.8L9.4 -34.4Q8 -33 6.6 -33.4Q4 -35 2.6 -36Z" fill={ROBE} stroke="#2A2620" strokeWidth={0.3} />
          <path d="M6.6 -33.4Q7.6 -30 6.4 -28.4Q5.4 -30.6 5 -34Z" fill={ROBE_DARK} />
          <path d="M14 -38.4Q15.2 -38.8 15.6 -38L18.2 -38.4Q18.6 -38 18.2 -37.7L15.8 -37.4Q15.4 -36.6 14.2 -36.8Z" fill={VIRGIL_SKIN} stroke="#5A4030" strokeWidth={0.2} />
          <path d="M15.4 -37.6q0.4 0.6 1.2 0.6" fill="none" stroke="#8A6A50" strokeWidth={0.2} />
        </g>
      )}
    </g>
  )
}

// A cabeça de Dante: perfil de nariz curvo e queixo forte, capuz vermelho com a ponta nas costas e a touca branca.
function DanteHead({ fear }: { fear: boolean }) {
  return (
    <g>
      <path d="M-2 -45.6Q-5 -45 -6.2 -41Q-5.6 -40.6 -5 -41.4Q-4 -43.6 -1.6 -44.4Z" fill="#7A1410" />
      <path d="M-1.6 -41.4Q-2.2 -45.6 1 -46Q3.8 -46 4 -43.4L4.4 -42.8Q5.4 -41.6 4.6 -41.2L4.4 -40.4Q4.6 -39.6 3.8 -39.2Q1.6 -38.8 -0.8 -39.6Q-1.8 -40.4 -1.6 -41.4Z" fill={DANTE_SKIN} stroke="#5A3020" strokeWidth={0.3} />
      <path d="M-2.4 -40.6Q-3.2 -46.6 1.2 -47.2Q4.4 -47.2 4.6 -44.2Q3.6 -45 2.4 -44.8Q1.6 -43.6 0.4 -43.4Q0.2 -41.4 -0.6 -39.4Q-1.8 -39.4 -2.4 -40.6Z" fill="#B8261C" stroke="#2A0A08" strokeWidth={0.3} />
      <path d="M2.4 -44.8Q1.6 -43.6 0.4 -43.4Q0.2 -41.4 -0.6 -39.4" fill="none" stroke="#E8E0D0" strokeWidth={0.6} />
      <path d="M0 -46.4Q2.4 -46.8 3.8 -45.4" fill="none" stroke="#E04A3A" strokeWidth={0.4} opacity={0.7} />
      <path d={fear ? 'M2.4 -43.6l1.4 0.3' : 'M2.4 -43.8l1.4 -0.2'} stroke="#3A2018" strokeWidth={0.3} strokeLinecap="round" />
      <path d="M2.9 -42.9h0.8" stroke="#1A0E08" strokeWidth={0.35} strokeLinecap="round" />
      <path d={fear ? 'M3.4 -40.4q0.5 0.4 1 0' : 'M3.6 -40.2h0.7'} fill="none" stroke="#7A4A38" strokeWidth={0.3} strokeLinecap="round" />
    </g>
  )
}

// O lucco de Dante, do pescoço até onde a figura pede (até os pés de pé, até o quadril montado).
const LUCCO_FULL = 'M-4.4 -37.6Q-6 -28 -6.4 -18Q-7 -8 -7.6 -1.2Q0 0.6 7.2 -1.2Q6.6 -9 6 -18Q5.6 -29 4.4 -37.6Q0 -39.2 -4.4 -37.6Z'
const LUCCO_UPPER = 'M-4.4 -37.6Q-6 -30 -5.6 -21Q0 -19.6 5 -21Q5.4 -30 4.4 -37.6Q0 -39.2 -4.4 -37.6Z'

function Dante({ phase }: { phase: number }) {
  const collar = <path d="M-1.2 -39.4Q1 -38.4 3 -39.4L3 -38Q1 -37 -1.2 -38Z" fill="#E8E0D0" />
  if (phase === 2) {
    return (
      <g transform="translate(-7 -5)">
        <path d={LUCCO_UPPER} fill={LUCCO} stroke="#2A0A08" strokeWidth={0.4} />
        <path d="M-2 -34Q-3 -28 -3.4 -22M1.6 -34Q2 -28 2 -22" fill="none" stroke={LUCCO_DARK} strokeWidth={0.4} />
        {collar}
        <DanteHead fear />
      </g>
    )
  }
  const cling = phase === 1
  return (
    <g transform={cling ? 'translate(-12 0) rotate(4)' : 'translate(-10 0)'}>
      <path d="M-2.6 -0.6Q0 -1.4 1.4 -0.2Q-0.6 0.3 -2.6 0Z" fill="#1A0A08" />
      <path d="M2.6 -0.8Q5.6 -1.6 6.6 -0.2Q4.6 0.4 2.6 0Z" fill="#1A0A08" />
      <path d={LUCCO_FULL} fill={LUCCO} stroke="#2A0A08" strokeWidth={0.4} />
      <path d="M-2.6 -26Q-3.4 -14 -4.4 -2M1 -27Q1.4 -14 1.2 -1.2M3.6 -24Q4.4 -13 5 -2" fill="none" stroke={LUCCO_DARK} strokeWidth={0.4} />
      <path d="M-0.6 -30Q-0.8 -16 -1.4 -2" fill="none" stroke="#C83A2A" strokeWidth={0.5} opacity={0.6} />
      <path d="M-7.4 -1.4Q0 0.2 7 -1.4" fill="none" stroke={FROST_WHITE} strokeWidth={0.5} opacity={0.6} />
      {collar}
      <DanteHead fear={cling} />
      {cling ? (
        <g>
          <path d="M3 -36.6Q6 -35 7.2 -33.2M1.4 -36Q4.4 -32.4 6 -30.4" fill="none" stroke={LUCCO} strokeWidth={2} strokeLinecap="round" />
          <circle cx={7.6} cy={-33} r={0.85} fill={DANTE_SKIN} stroke="#5A3020" strokeWidth={0.2} />
          <circle cx={6.4} cy={-30.2} r={0.85} fill={DANTE_SKIN} stroke="#5A3020" strokeWidth={0.2} />
        </g>
      ) : (
        <g>
          <path d="M3 -36.6Q6 -36.4 8.4 -38.6" fill="none" stroke={LUCCO} strokeWidth={2} strokeLinecap="round" />
          <path d="M8.2 -39.4q1.4 -0.4 1.6 0.6q-0.6 0.8 -1.6 0.4Z" fill={DANTE_SKIN} stroke="#5A3020" strokeWidth={0.2} />
        </g>
      )}
    </g>
  )
}

// Dante montado: as pernas na frente da cintura de Virgílio e os braços no pescoço dele (por cima de Virgílio).
function DanteAstride() {
  return (
    <g transform="translate(-7 -5)">
      <path d="M-4 -23Q2 -24.4 8.6 -21.6Q10.4 -20.6 9.6 -18.6Q4 -19.4 -3.6 -19Z" fill={LUCCO} stroke="#2A0A08" strokeWidth={0.35} />
      <path d="M0 -22.6Q4 -22.8 8 -21" fill="none" stroke={LUCCO_DARK} strokeWidth={0.35} />
      <path d="M7.4 -20Q8.6 -15 8.8 -11L10.8 -11Q10.8 -16 10.2 -20.2Z" fill="#4A1410" stroke="#1A0604" strokeWidth={0.3} />
      <path d="M8.6 -11Q12 -11.6 12.8 -10Q10.6 -9.4 8.6 -10Z" fill="#1A0A08" />
      <path d="M3 -36.4Q6 -35.8 8.2 -35" fill="none" stroke={LUCCO} strokeWidth={2} strokeLinecap="round" />
      <circle cx={8.6} cy={-35} r={0.85} fill={DANTE_SKIN} stroke="#5A3020" strokeWidth={0.2} />
    </g>
  )
}

function Poets({ phase }: { phase: number }) {
  return (
    <g className="abaddon-poets">
      <g transform={`translate(60 ${SURFACE})`}>
        <ellipse cx={-2} cy={0.8} rx={18} ry={1.8} fill="#06101C" opacity={0.6} />
        <g className="abaddon-stride">
          <Dante phase={phase} />
          <Virgil phase={phase} />
          {phase === 2 && <DanteAstride />}
          <circle cx={7.4} cy={-43.2} r={1.8} fill="url(#cocytus-steam)" opacity={0.7} />
          {phase < 2 && <circle cx={phase ? 3.8 : -1.2} cy={phase ? -36.8 : -40.6} r={1.5} fill="url(#cocytus-steam)" opacity={0.6} />}
        </g>
      </g>
    </g>
  )
}

/*
 * A chave do poço do abismo, presa no gelo diante dele de palhetão para baixo, com a argola de fora: fria e coberta de
 * geada, depois escurecendo em brasa e, na última fase, rubra, derretendo uma poça e soltando vapor.
 */
const KEY_AT: Pt = [258, SURFACE]
function Key({ phase }: { phase: number }) {
  const [metal, glow] = [['#3A4048', '#5A2A24', '#A8301A'][phase], [0, 0.4, 1][phase]]
  const [x, y] = KEY_AT
  return (
    <g>
      {phase === 2 && <ellipse cx={x} cy={y + 1.5} rx={16} ry={2.6} fill="#0A1A2A" stroke="#4A6A8A" strokeWidth={0.5} />}
      <g transform={`translate(${x} ${y})`}>
        <path d="M-1.6 0V-26M1.6 0V-26" stroke={metal} strokeWidth={1.4} />
        <rect x={-1.8} y={-26} width={3.6} height={26} fill={metal} />
        <circle cy={-33} r={7.4} fill="none" stroke={metal} strokeWidth={3} />
        <path d="M-6 -36a7 7 0 0 1 9 -3" fill="none" stroke={phase ? '#FF9A6A' : '#C8DCF0'} strokeWidth={0.6} opacity={0.7} />
        {/* O palhetão, dentro do gelo, visto através dele. */}
        <path d="M-1.8 6H-10V16H-1.8M-6 6V12" fill="none" stroke={metal} strokeWidth={2.6} opacity={0.55} />
        {glow > 0 && <path className="abaddon-pulse" d="M0 -2V-26M0 -40.4a7.4 7.4 0 1 1 -0.01 0" fill="none" stroke={HELL} strokeWidth={1} opacity={glow} />}
        {phase === 0 && <path d="M-7 -36l2 -1M5 -38l1.6 1M-2 -10h3M-1.6 -18h3" stroke="#E8F4FF" strokeWidth={0.7} strokeLinecap="round" />}
      </g>
      {phase === 2 && !STILL && [0, 1, 2].map((k) => <circle key={k} className="abaddon-steam" cx={x - 4 + k * 4} cy={y - 6} r={4} fill="url(#cocytus-steam)" style={vars({ '--d': `${-k * 0.7}s` })} />)}
    </g>
  )
}

/*
 * O traidor na boca, de cabeça para dentro: quadril e pernas para fora, com o farrapo da túnica e os pés descalços.
 * Esperneia na primeira fase, mal se mexe na segunda e pende morto na terceira, pingando sangue; ao acordar cai no
 * gelo. Na versão censurada não aparece.
 */
const MOUTH: Pt = [152, 101]
function Traitor({ phase }: { phase: number }) {
  const censored = useContext(Censored)
  if (censored) return null
  const kick = ['abaddon-kick', 'abaddon-twitch', ''][phase]
  const leg = (dx: number, knee: number) => `M${dx} 0Q${dx - 2} 10 ${dx - 4 + knee} 18Q${dx - 6 + knee} 26 ${dx - 6} 33`
  return (
    <g className="abaddon-traitor" transform={`translate(${pt(MOUTH)}) rotate(16)`}>
      <path d="M-7 -6Q-9 2 -6 6H6Q9 2 7 -6Z" fill="#5A4436" stroke="#1A100A" strokeWidth={0.5} />
      <path d="M-7 4L-8 8L-5 6L-3 9L-1 6L2 9L4 6L7 8L6 4" fill="#5A4436" stroke="#1A100A" strokeWidth={0.4} />
      <path d="M-6 -5Q-2 -2 6 -5" fill="none" stroke={BLOOD} strokeWidth={1.6} />
      {[[-3, 3, 0], [3, -2, 0.4]].map(([dx, knee, delay], k) => (
        <g key={k} className={kick} style={vars({ '--d': `${delay}s`, transformOrigin: `${dx}px 6px` })}>
          <path d={leg(dx, knee)} transform="translate(0 6)" fill="none" stroke="#C8A898" strokeWidth={3.4} strokeLinecap="round" />
          <path d={leg(dx, knee)} transform="translate(-0.8 6)" fill="none" stroke="#8A6A5A" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
          <path d={`M${dx - 6} 39l-4 1.4l-0.6 1.6l5 -0.4Z`} fill="#C8A898" stroke="#5A3A2A" strokeWidth={0.4} />
        </g>
      ))}
      {phase === 2 && <path d="M0 8Q1 16 0 22" fill="none" stroke={BLOOD} strokeWidth={1.2} strokeLinecap="round" />}
    </g>
  )
}

/*
 * Rachaduras da segunda e da terceira fase: saem do peito e da anca pelo lago, com o vermelho dele por dentro; e os
 * blocos que se erguem do gelo na terceira, inclinados, com a aresta clara.
 */
const RIFTS = [
  cracks([[[330, 220], [250, 252], 700], [[420, 230], [470, 270], 710], [[516, 222], [600, 246], 720]]),
  cracks([[[300, 230], [190, 268], 730], [[360, 232], [330, 300], 740], [[470, 228], [560, 300], 750], [[530, 230], [650, 260], 760], [[400, 232], [410, 320], 770]]),
]
const BLOCKS: [Pt, number, number, number][] = [[[316, 214], 18, 10, -18], [[356, 216], 14, 8, 12], [[500, 214], 16, 9, -10], [[538, 226], 12, 7, 16], [[290, 232], 10, 6, -24]]

function Rifts({ phase }: { phase: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {RIFTS.slice(0, phase).map((d, k) => (
        <g key={k} className="abaddon-open">
          <path d={d} stroke="#0A1424" strokeWidth={2.6} />
          <path className="abaddon-pulse" d={d} stroke={HELL} strokeWidth={1.3} />
          <path d={d} stroke="#FFD0A0" strokeWidth={0.4} />
        </g>
      ))}
    </g>
  )
}

/*
 * Os condenados espremidos contra a face do gelo, de rosto e palmas, como se quisessem sair para a frente; o sangue
 * dele descendo do peito e da anca para dentro do gelo em fios que se abrem em manchas; e os ossos dos traidores que
 * ele já roeu, empilhados na beira sob a boca.
 */
const SLAB_PRESSED: [number, number, number, number][] = [[24, 266, 4, 1.6], [118, 284, -12, 1.8], [200, 258, 8, 1.4], [330, 290, -6, 1.9], [444, 268, 14, 1.6], [560, 294, -10, 1.8], [646, 262, 6, 1.5]]
const SEEP_FROM: Pt[] = [[318, 222], [362, 222], [410, 230], [452, 228], [500, 220], [528, 228]]
const SEEPS = SEEP_FROM.map(([x, y], k) => `M${x} ${y}q${num((noise(k + 1010) - 0.5) * 16)} 20 ${num((noise(k + 1020) - 0.5) * 10)} ${num(36 + noise(k + 1030) * 30)}`).join('')
const SEEP_ENDS = SEEP_FROM.map(([x, y], k): [Pt, number] => [[x + (noise(k + 1020) - 0.5) * 10, y + 36 + noise(k + 1030) * 30], 4 + noise(k + 1040) * 4])
const BONE_PILE: [number, number][] = [[160, -6], [176, 12], [198, -16], [214, 8]]

// Estilhaços que voam ao acordar: de onde, para onde, giro e tamanho.
const SHARDS = Array.from({ length: 44 }, (_, k) => {
  const x = 280 + noise(k + 800) * 290
  const y = 206 + noise(k + 810) * 40
  return [x, y, (x - 420) * (0.4 + noise(k + 820) * 0.6), -40 - noise(k + 830) * 80, (noise(k + 840) - 0.5) * 600, 2 + noise(k + 850) * 5]
})
// Vento das asas: riscos de geada correndo do alto das asas para a esquerda, sobre o lago.
const GUSTS = Array.from({ length: 12 }, (_, k) => [360 + noise(k + 860) * 220, 30 + noise(k + 870) * 160, 140 + noise(k + 880) * 160, 2 + noise(k + 890) * 2, noise(k + 900) * 3])
// Olho na tela (o da cabeça, passado por HEAD_FIT e pelos 24 px do corpo) e a narina.
const EYE: Pt = [211, 79]
const NOSE: Pt = [148, 87]

/*
 * O lago por dentro, abaixo dos da Judeca: a multidão empilhada até onde a vista alcança, cada vez mais apagada, como
 * se o gelo não tivesse fundo. Acesa de vermelho quando ele quebra o gelo.
 */
const THRONG = Array.from({ length: 64 }, (_, k): [number, number, number, number] => [noise(k + 6000) * 680, SURFACE + 26 + noise(k + 6010) ** 0.7 * 100, (noise(k + 6020) - 0.5) * 360, 0.3 + noise(k + 6030) * 0.3])
function Throng({ lit }: { lit: boolean }) {
  return (
    <g>
      {THRONG.map(([x, y, turn, k], j) => (
        <g key={j} transform={`translate(${num(x)} ${num(y)}) rotate(${num(turn)}) scale(${num(k)})`} opacity={num(0.42 - (y - SURFACE) / 360)}>
          <Corpse pose={j % POSES.length} lit={lit} wounded={false} censored />
        </g>
      ))}
    </g>
  )
}

// O sangue dele se abriu na água antes de congelar: nuvens em camadas e fiapos enrolados, como fumaça presa no vidro.
const PLUMES = SEEP_ENDS.map(([[x, y], r], k) => ({
  clouds: [0, 1, 2].map((j) => blob([x + (noise(k * 5 + j + 6100) - 0.5) * r * 3, y + j * r * 0.8], r * (1.6 + j * 0.7), r * (1 + j * 0.4), 6110 + k * 5 + j, 0.5)),
  curls: [-1, 1].map((s) => `M${num(x)} ${num(y)}q${num(s * r * 2)} ${num(r * 0.6)} ${num(s * r * 2.6)} ${num(r * 2.2)}t${num(-s * r * 1.4)} ${num(r * 1.8)}`).join(''),
}))

// O último fôlego de cada um, em bolhas que subiam da boca quando a água congelou e ficaram paradas no meio do caminho.
const BREATH = SLAB_PRESSED.flatMap(([x, y, , k], j) => Array.from({ length: 6 }, (_, i): [number, number, number] => [x + Math.sin(i * 1.3 + j) * 2.4, y - k * (13 + i * 5.5), k * (1.4 - i * 0.16)]))

/*
 * O rosto de cadáver de todos os mortos do lago (os espremidos no gelo, os corpos inteiros, as cabeças para fora e o
 * pendurado), em unidades de um rosto de 17 de altura com o centro no nariz: crânio fundo nas têmporas, maçãs saltadas
 * sobre as bochechas chupadas, orelhas, nariz e testa negros da queimadura do gelo. Variam os olhos (abertos e turvos
 * como os dos mortos, um aberto e o outro de pálpebra caída, fechados, órbitas vazias ou a viseira de lágrimas da
 * Tolomeia), a boca (o grito de queixo caído com gelo dentro, os dentes batendo ou os lábios rachados fechados) e o
 * cabelo (de afogado, aberto fio a fio na água antes de congelar, ou duro de geada, nos que estão para fora).
 */
type Eyes = 'open' | 'mixed' | 'shut' | 'hollow' | 'visor'
type Mouth = 'scream' | 'chatter' | 'shut'
// Cabelo de afogado: os fios saem do couro, se abrem para os lados e descem em ondas ao lado do rosto, passando do queixo.
const DROWNED_HAIR = Array.from({ length: 26 }, (_, k) => {
  const side = k < 13 ? -1 : 1
  const i = k % 13
  const a = -Math.PI / 2 + side * (0.15 + (i / 12) * 1.25)
  const [sx, sy] = [Math.cos(a) * 4.4, -3.4 + Math.sin(a) * 4.6]
  const [ex, ey] = [side * (5 + i * 0.45 + noise(k + 6400) * 3), -3 + i * 0.9 + noise(k + 6410) * 5]
  const wob = (noise(k + 6420) - 0.5) * 3
  return `M${num(sx)} ${num(sy)}C${num(sx + side * 3)} ${num(sy - 2)} ${num(ex - side)} ${num(ey - 6)} ${num(ex)} ${num(ey)}S${num(ex + side * 1.5)} ${num(ey + 3)} ${num(ex - side * 0.5 + wob)} ${num(ey + 6 + noise(k + 6430) * 4)}`
}).join('')
// Cabelo duro de geada, em mechas espetadas, com a ponta branca.
const STIFF_HAIR = 'M-4 -5.6Q-5.6 -7.6 -5.4 -10.2M-2.6 -7.2Q-3.4 -9.6 -2.6 -11.8M-0.8 -8Q-0.6 -10.6 0.6 -12.4M1.2 -7.8Q2.4 -10 3.8 -11.2M3 -7Q4.8 -8.4 5.8 -10.4M4.2 -5Q5.8 -5.8 7 -7.6'
const STIFF_FROST = 'M-5.5 -9.4l0.1 -0.8M-2.8 -11.1l0.2 -0.7M0.3 -11.8l0.3 -0.6M3.3 -10.8l0.5 -0.4M5.4 -9.7l0.4 -0.7M6.6 -7.1l0.4 -0.5'
const HAIR_CAP = 'M-4.6 -3Q-5 -8.6 0 -8.8Q5 -8.6 4.6 -3Q3.6 -6.4 0 -6.8Q-3.6 -6.4 -4.6 -3Z'
const EARS = 'M-4.6 -1.6Q-5.6 -1.8 -5.6 -0.4Q-5.4 1 -4.2 0.8M4.6 -1.6Q5.6 -1.8 5.6 -0.4Q5.4 1 4.2 0.8'
const DEAD_SKULL = 'M-4.4 -3.4Q-4.8 -7.8 0 -8.2Q4.8 -7.8 4.4 -3.4Q4.6 -0.8 3.8 0.8Q3.2 2.6 2.8 4.8Q2.2 7.8 0 8.4Q-2.2 7.8 -2.8 4.8Q-3.2 2.6 -3.8 0.8Q-4.6 -0.8 -4.4 -3.4Z'
const HOLLOWS = 'M-3.8 0.8Q-3 2.4 -2.6 4.4Q-2 2.6 -1.8 1.2Q-2.6 0.4 -3.8 0.8ZM3.8 0.8Q3 2.4 2.6 4.4Q2 2.6 1.8 1.2Q2.6 0.4 3.8 0.8ZM-4.4 -3.4Q-4 -5 -3.4 -5.4Q-3.8 -4 -3.6 -2.6ZM4.4 -3.4Q4 -5 3.4 -5.4Q3.8 -4 3.6 -2.6Z'
const FROSTBITE: [string, string, number][] = [
  [blob([0, 0.6], 0.9, 0.9, 6420, 0.5), '#2A1A34', 0.7],
  [blob([-5, -0.6], 0.8, 1.2, 6421, 0.5), '#140C1A', 0.6],
  [blob([5, -0.6], 0.8, 1.2, 6422, 0.5), '#140C1A', 0.6],
  [blob([-2.4, -5.6], 1.2, 0.6, 6423, 0.5), '#3A2A48', 0.4],
]
const DEAD_INK = '#2A2030'
const CLOUDED = '#B8BCC0'

function DeadEye({ x, kind }: { x: number; kind: Eyes }) {
  switch (kind) {
    case 'hollow':
      return <ellipse cx={x} cy={-1.8} rx={1.05} ry={0.85} fill="#06030A" />
    case 'shut':
      return <path d={`M${x - 1.1} -2Q${x} -1.2 ${x + 1.1} -2`} fill="none" stroke="#1A1020" strokeWidth={0.3} strokeLinecap="round" />
    case 'mixed':
      if (x > 0) {
        return (
          <g>
            <path d={`M${x - 0.9} -1.9Q${x} -1.4 ${x + 0.9} -1.9Q${x} -1.6 ${x - 0.9} -1.9Z`} fill={CLOUDED} />
            <path d={`M${x - 1.1} -2Q${x} -3 ${x + 1.1} -2Q${x} -1.6 ${x - 1.1} -2Z`} fill={LIVID} stroke="#1A1020" strokeWidth={0.2} />
          </g>
        )
      }
      return <DeadEye x={x} kind="open" />
    default:
      return (
        <g>
          <ellipse cx={x} cy={-1.9} rx={1} ry={0.72} fill={CLOUDED} />
          <circle cx={x + 0.1} cy={-1.8} r={0.5} fill="#8A96A4" />
          <circle cx={x + 0.1} cy={-1.8} r={0.18} fill="#4A5260" />
          <path d={`M${x - 1} -2.4Q${x} -2.9 ${x + 1} -2.4`} fill="none" stroke="#1A1020" strokeWidth={0.25} />
          <path d={`M${x - 0.7} -2.55l-0.12 -0.2M${x + 0.2} -2.8l0 -0.2M${x + 0.8} -2.6l0.1 -0.18`} stroke={FROST_WHITE} strokeWidth={0.1} strokeLinecap="round" opacity={0.7} />
        </g>
      )
  }
}

function DeadMouth({ kind }: { kind: Mouth }) {
  if (kind === 'shut') {
    return (
      <g fill="none" strokeLinecap="round">
        <path d="M-1.8 4.4Q0 3.8 1.8 4.4" stroke="#0A0410" strokeWidth={0.5} />
        <path d="M-1.8 4.4l-0.3 0.5M1.8 4.4l0.3 0.5M-0.6 3.9l0.1 0.6M0.7 3.9l-0.1 0.5" stroke="#1A1020" strokeWidth={0.2} />
      </g>
    )
  }
  if (kind === 'chatter') {
    return (
      <g className={STILL ? undefined : 'coc-chatter'}>
        <path d="M-2.2 3.4Q0 2.8 2.2 3.4V5Q0 5.6 -2.2 5Z" fill="#140810" />
        <path d="M-2 3.6h4M-2 4.8h4" stroke="#C8C0A8" strokeWidth={0.55} strokeDasharray="0.36 0.14" />
        <path d="M-2.3 3.3Q0 2.6 2.3 3.3M-2.3 5.1Q0 5.8 2.3 5.1" fill="none" stroke="#0A0410" strokeWidth={0.45} strokeLinecap="round" />
      </g>
    )
  }
  return (
    <g>
      <path d="M-1.8 2.4Q0 1.8 1.8 2.4Q2 5.2 1.2 6.4Q0 7 -1.2 6.4Q-2 5.2 -1.8 2.4Z" fill="#140810" />
      <path d="M-1.6 2.5h3.2" stroke="#C8C0A8" strokeWidth={0.45} strokeDasharray="0.36 0.14" />
      <path d="M-1 6.2h2" stroke="#B8B098" strokeWidth={0.4} strokeDasharray="0.3 0.2 0.3 0.4" />
      <path d="M-0.8 3.6L-0.2 3L0.6 3.8L1 3.2L0.8 5.2L-0.4 5.6Z" fill={FROST_WHITE} opacity={0.6} />
      <path d="M-1.9 2.3Q0 1.5 1.9 2.3M-1.3 6.6Q0 7.2 1.3 6.6" fill="none" stroke="#0A0410" strokeWidth={0.45} strokeLinecap="round" />
    </g>
  )
}

function DeadFace({ eyes, mouth, hair, face = LIVID, shade = LIVID_DARK, neck = false, tears = false }: { eyes: Eyes; mouth: Mouth; hair: 'drowned' | 'stiff' | 'none'; face?: string; shade?: string; neck?: boolean; tears?: boolean }) {
  return (
    <g>
      {hair === 'drowned' && <path d={DROWNED_HAIR} fill="none" stroke={DEAD_INK} strokeWidth={0.28} strokeLinecap="round" opacity={0.75} />}
      {hair === 'stiff' && <path d={STIFF_HAIR} fill="none" stroke="#1E1826" strokeWidth={0.9} strokeLinecap="round" />}
      {hair === 'stiff' && <path d={STIFF_FROST} stroke={FROST_WHITE} strokeWidth={0.5} strokeLinecap="round" />}
      {hair !== 'none' && <path d={HAIR_CAP} fill="#1E1826" />}
      <path d={EARS} fill={shade} stroke="#1A1020" strokeWidth={0.2} />
      {neck && <path d="M-1.4 8.2L-1.8 12M1.4 8.2L1.8 12M0 8.4V12" stroke={shade} strokeWidth={1.1} strokeLinecap="round" />}
      <path d={DEAD_SKULL} fill={face} stroke={DEAD_INK} strokeWidth={0.25} />
      <path d={HOLLOWS} fill={shade} opacity={0.75} />
      {FROSTBITE.map(([d, c, o], k) => <path key={k} d={d} fill={c} opacity={o} />)}
      <path d="M-3.4 -3.4Q-1.8 -4.4 -0.6 -3.6M3.4 -3.4Q1.8 -4.4 0.6 -3.6" fill="none" stroke={DEAD_INK} strokeWidth={0.4} strokeLinecap="round" />
      <ellipse cx={-1.9} cy={-1.9} rx={1.5} ry={1.15} fill={shade} />
      <ellipse cx={1.9} cy={-1.9} rx={1.5} ry={1.15} fill={shade} />
      {eyes === 'visor' ? (
        <g>
          <path d="M-3.8 -3.2Q0 -4 3.8 -3.2L3.6 -0.8Q0 -0.2 -3.6 -0.8Z" fill="#D8ECFF" stroke="#FFFFFF" strokeWidth={0.2} opacity={0.88} />
          <path d="M-2.6 -3.4L-1.8 -0.6M-0.4 -3.6L0.2 -0.4M1.6 -3.5L2.4 -0.6" stroke="#9ABCE0" strokeWidth={0.15} />
        </g>
      ) : (
        <g>
          <DeadEye x={-1.9} kind={eyes} />
          <DeadEye x={1.9} kind={eyes} />
        </g>
      )}
      {tears && <path d="M-1.6 -1.1Q-1.8 0 -1.5 1.2M2 -1.1Q2.2 0.2 1.9 1" fill="none" stroke={FROST_WHITE} strokeWidth={0.35} strokeLinecap="round" />}
      <path d="M0 -2.4Q-0.3 -0.6 -0.5 0.8Q0 1.1 0.5 0.8" fill="none" stroke={DEAD_INK} strokeWidth={0.25} />
      <path d="M-0.5 0.8h0.3M0.2 0.8h0.3" stroke="#0A0610" strokeWidth={0.3} strokeLinecap="round" />
      <DeadMouth kind={mouth} />
      <path d="M-3.2 -6.6Q0 -8 3.2 -6.6M-3.6 0.4Q-3 -0.4 -2.2 -0.2M3.6 0.4Q3 -0.4 2.2 -0.2" fill="none" stroke={FROST_WHITE} strokeWidth={0.3} opacity={0.6} />
    </g>
  )
}

// Um rosto colado ao gelo bem na frente, maior que os outros, de um olho aberto e o outro de pálpebra caída.
function Starer() {
  return (
    <g transform="translate(262 304) rotate(-6) scale(2.4)" opacity={0.78}>
      <ellipse rx={11} ry={12} fill="#C8DCF0" opacity={0.1} />
      <DeadFace eyes="mixed" mouth="scream" hair="drowned" neck />
    </g>
  )
}

/*
 * Sob o peito dele, onde o gelo se amontoa, os que ficaram embaixo foram esmagados: um crânio achatado e partido, de
 * queixo solto, com a rachadura correndo pelo gelo, e uma caixa torácica de costelas quebradas.
 */
const RIBS = samples(5).map((u, i) => {
  const x = -8 + u * 16
  const broke = i % 2 ? 1.4 : 0
  return `M${num(x)} 0q-1 -4 ${num(1.4 - broke)} ${num(-6.4 + broke * 2)}M${num(x)} 0q-1 4 1.4 6.4`
}).join('')
function Crushed() {
  return (
    <g opacity={0.5}>
      <path d="M392 240L378 232L372 224M398 250L420 262L428 274M388 252L376 266" fill="none" stroke={FROST_WHITE} strokeWidth={0.5} opacity={0.6} />
      <g transform="translate(386 246) rotate(-8) scale(1.6)">
        <path d="M-6 0Q-7 -5 -4 -7.4Q0 -9 4 -7.4Q7 -5 6 0Q3 1.4 0 0.6Q-3 1.4 -6 0Z" fill="#A8B4C0" stroke="#3A4250" strokeWidth={0.4} />
        <ellipse cx={-2.2} cy={-3.6} rx={1.4} ry={1.1} fill="#1A1410" />
        <ellipse cx={2.4} cy={-3.4} rx={1.2} ry={1} fill="#1A1410" />
        <path d="M-0.4 -1.6L0 -0.6L0.4 -1.6Z" fill="#1A1410" />
        <path d="M1 -8.4L0 -6L1.6 -4.2L0.6 -2" fill="none" stroke="#1A1410" strokeWidth={0.5} />
        <path d="M-4 2.8Q0 4.6 4 2.8" fill="none" stroke="#A8B4C0" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M-3 2.4h6" stroke="#1A1410" strokeWidth={0.4} strokeDasharray="0.5 0.4" />
      </g>
      <g transform="translate(472 252) rotate(6) scale(1.5)">
        <path d="M-10 0H10" stroke="#A8B4C0" strokeWidth={1.2} strokeLinecap="round" />
        <path d={RIBS} fill="none" stroke="#A8B4C0" strokeWidth={0.8} strokeLinecap="round" />
      </g>
    </g>
  )
}

/*
 * Braços que romperam o gelo por cima e congelaram arranhando o ar: o antebraço roxo de veias escuras, os dedos tortos
 * com a ponta negra de necrose, as unhas arrancadas de tanto cavar e o sangue delas congelado no pulso.
 */
const REACHERS: [number, number, number][] = [[118, -10, 0.55], [574, 12, 0.5], [668, 8, 0.46]]
const FINGERS_UP = 'M-2.4 -27L-4.6 -31.4L-4 -34M-0.8 -27.8L-1.6 -33L-0.6 -35.8M0.8 -27.8L1.4 -33.2L2.8 -35.4M2.4 -27.2L4.4 -31L5.8 -32.2M3.2 -23L6 -24.6L6.6 -27'
const NECROSIS = 'M-4.6 -31.4L-4 -34M-1.6 -33L-0.6 -35.8M1.4 -33.2L2.8 -35.4M4.4 -31L5.8 -32.2M6 -24.6L6.6 -27'
const NAIL_BEDS: Pt[] = [[-4, -34], [-0.6, -35.8], [2.8, -35.4], [5.8, -32.2], [6.6, -27]]
function Reacher({ x, y = SURFACE, turn, k, censored }: { x: number; y?: number; turn: number; k: number; censored: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
      <path d="M-2.6 2L-2.2 -14Q-2 -18 -2.8 -21L2.6 -21Q2.4 -17 2.6 -14L3 2Z" fill={LIVID} stroke="#2A2030" strokeWidth={0.4} />
      <path d="M-1 -4Q-0.4 -10 -1.2 -16M1 -6Q1.6 -12 0.8 -18" fill="none" stroke={LIVID_DARK} strokeWidth={0.4} />
      <path d="M-3.4 -21Q-4.2 -25 -2.6 -27.4Q0 -28.4 2.8 -27.2Q4 -25 3.4 -21Z" fill={LIVID} stroke="#2A2030" strokeWidth={0.4} />
      <path d={FINGERS_UP} fill="none" stroke={LIVID} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={NECROSIS} fill="none" stroke="#14080E" strokeWidth={1.4} strokeLinecap="round" />
      {!censored && NAIL_BEDS.map(([nx, ny], j) => <circle key={j} cx={nx} cy={ny} r={0.5} fill={BLOOD} />)}
      {!censored && <path d="M2 -27Q2.6 -22 2.2 -16Q2.4 -10 2 -4" fill="none" stroke={FROZEN_BLOOD} strokeWidth={0.7} strokeLinecap="round" />}
      <path d="M-2.4 -10v-3M2.6 -8v-4M-1.6 -26.6l1 -0.6" stroke={FROST_WHITE} strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
      <path d={ICE_COLLAR} transform="scale(0.8)" fill={FROST_WHITE} opacity={0.9} />
      <path d="M-9 2.4Q0 0.4 9 2.4" fill="none" stroke="#4A6A90" strokeWidth={0.6} opacity={0.6} />
    </g>
  )
}

/*
 * A baba de sangue que escorre pelos queixos dele, congelada em colunas de contas até o gelo, com a poça gelada em
 * volta do pé de cada uma. Na versão censurada são pingentes de gelo.
 */
const DROOL = ([[178, 118, 1.7], [204, 120, 1.3]] as [number, number, number][]).map(([x, y, w], k) => {
  const at = samples(14).map((u, i) => [y + u * (SURFACE - y), w * (0.45 + noise(k * 20 + i + 6300) * 0.5 + u ** 4 * 1.8), Math.sin(u * 3 + k) * 1.2])
  const side = (s: number) => at.map(([py, half, sway]) => `${num(x + sway + s * half)} ${num(py)}`)
  return {
    d: `M${side(-1).join('L')}L${side(1).reverse().join('L')}Z`,
    shine: `M${at.map(([py, half, sway]) => `${num(x + sway - half * 0.5)} ${num(py)}`).join('L')}`,
    pool: blob([x, SURFACE + 1], w * 5, 1.8, 6340 + k, 0.4),
  }
})
function Drool({ censored }: { censored: boolean }) {
  const [core, edge] = censored ? ['#A8C8E8', FROST_WHITE] : ['#4A0610', '#B83A4A']
  return (
    <g>
      {DROOL.map(({ d, shine, pool }, k) => (
        <g key={k}>
          <path d={pool} fill={core} opacity={0.8} />
          <path d={d} fill="#C8E0F4" stroke={FROST_WHITE} strokeWidth={1.6} strokeOpacity={0.35} opacity={0.4} />
          <path d={d} fill={core} opacity={0.75} />
          <path d={shine} fill="none" stroke={edge} strokeWidth={0.5} opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

export function Cocytus({ hp, max, entry, phase }: { hp: number; max: number; entry: IceEntry; phase: number }) {
  const censored = useContext(Censored)
  const label = ['preso no gelo, roendo um traidor', 'com o gelo rachando e o olho aceso', 'quebrando o gelo, em brasa'][phase]
  const lit = phase === 2
  return (
    <svg className={`dragon abaddon-ice abaddon-${entry}`} viewBox="0 0 680 330" role="img" aria-label={`Abadom no gelo do Cocito, ${label}, com ${hp} de ${max} pontos de vida`}>
      <defs>
        <linearGradient id="cocytus-ice" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D8ECFF" stopOpacity={0.92} />
          <stop offset=".08" stopColor={ICE} stopOpacity={0.78} />
          <stop offset=".6" stopColor="#4A7AAA" stopOpacity={0.82} />
          <stop offset="1" stopColor="#14284A" stopOpacity={0.95} />
        </linearGradient>
        <radialGradient id="cocytus-under" cx=".5" cy=".1" r=".7">
          <stop offset="0" stopColor={HELL} stopOpacity={0.55} />
          <stop offset=".5" stopColor="#8A0A06" stopOpacity={0.25} />
          <stop offset="1" stopColor="#3A0000" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="cocytus-steam">
          <stop offset="0" stopColor="#E8F0F8" stopOpacity={0.6} />
          <stop offset="1" stopColor="#E8F0F8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="cocytus-flash">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".3" stopColor="#FFB08A" stopOpacity={0.9} />
          <stop offset=".65" stopColor={HELL} stopOpacity={0.45} />
          <stop offset="1" stopColor="#5A0000" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="cocytus-melt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A1424" stopOpacity={0.9} />
          <stop offset="1" stopColor="#1A3050" stopOpacity={0.7} />
        </linearGradient>
        <linearGradient id="cocytus-gloom" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".2" stopColor="#0A0410" stopOpacity={0} />
          <stop offset="1" stopColor="#0A0410" stopOpacity={0.5} />
        </linearGradient>
        <clipPath id="cocytus-clip"><path d={MOUND} /></clipPath>
      </defs>
      <g className="abaddon-slab">
        <path d={MOUND} fill="url(#cocytus-ice)" />
        <g clipPath="url(#cocytus-clip)">
          <Throng lit={lit} />
          {DAMNED.map(([x, y, turn, k], j) => <Damned key={j} j={j} x={x} y={y} turn={turn} k={k} lit={lit} />)}
          <rect y={SURFACE} width={680} height={330 - SURFACE} fill="url(#cocytus-gloom)" />
          <Starer />
          <Crushed />
          {!censored && PLUMES.map(({ clouds, curls }, k) => (
            <g key={k}>
              {clouds.map((d, j) => <path key={j} d={d} fill={BLOOD} opacity={0.24 - j * 0.06} />)}
              <path d={curls} fill="none" stroke={BLOOD} strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
            </g>
          ))}
          {!censored && <path d={SEEPS} fill="none" stroke={BLOOD} strokeWidth={1.8} strokeLinecap="round" opacity={0.55} />}
          {!censored && SEEP_ENDS.map(([c, r], k) => <path key={k} d={blob(c, r, r * 0.7, 1000 + k, 0.6)} fill={BLOOD} opacity={0.4} />)}
          {SLAB_PRESSED.map(([x, y, turn, k], j) => <Pressed key={j} at={[x, y]} turn={turn} k={k} depth={lit ? 0.8 : 0.62} seed={j + 40} />)}
          {BREATH.map(([x, y, r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill="#E8F4FF" fillOpacity={0.15} stroke="#E8F4FF" strokeWidth={0.4} opacity={0.7} />)}
          {phase > 0 && <ellipse className="abaddon-open" cx={420} cy={SURFACE + 20} rx={260} ry={70} fill="url(#cocytus-under)" opacity={phase === 2 ? 1 : 0.5} />}
          <path d={VEINS} fill="none" stroke="#E8F4FF" strokeWidth={0.6} opacity={0.35} />
          {BUBBLES.map(([x, y, r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill="none" stroke="#E8F4FF" strokeWidth={0.4} opacity={0.5} />)}
          {/* A água derretida empoçando em volta do peito na última fase. */}
          {lit && <path className="abaddon-open" d={blob([420, SURFACE + 3], 140, 6, 950, 0.4)} fill="url(#cocytus-melt)" />}
        </g>
        <path d={RIM} fill="none" stroke="#F4FAFF" strokeWidth={1.4} opacity={0.85} />
        <path d={SPIKES.map(([x, y], k) => `M${num(x - 2)} ${num(y + 3)}L${num(x)} ${num(y - 2 - noise(k + 960) * 4)}L${num(x + 2)} ${num(y + 3)}`).join('')} fill="#E8F4FF" opacity={0.8} />
        <Rifts phase={phase} />
        {lit && BLOCKS.map(([[x, y], w, h, turn], k) => (
          <g key={k} className="abaddon-heave" transform={`rotate(${turn} ${x} ${y})`}>
            <path d={`M${x - w} ${y + h}L${x - w + 2} ${y - h}L${x + w - 1} ${y - h + 2}L${x + w} ${y + h}Z`} fill={ICE} stroke="#E8F4FF" strokeWidth={0.8} opacity={0.9} />
            <path d={`M${x - w + 2} ${y - h}L${x + w - 1} ${y - h + 2}`} stroke="#FFFFFF" strokeWidth={1.2} />
            <path d={`M${x - w} ${y + h}L${x + w} ${y + h}`} stroke={HELL} strokeWidth={1} opacity={0.7} />
          </g>
        ))}
        {BONE_PILE.map(([x, turn], k) => <Bones key={k} x={x} y={SURFACE} turn={turn} />)}
        {!censored && HEADS.map(([x], k) => <path key={k} d={blob([x, SURFACE + 0.8], 5, 1, 6200 + k, 0.5)} fill={FROZEN_BLOOD} opacity={0.6} />)}
        {HEADS.map(([x, grief], k) => <Sinner key={k} x={x} y={SURFACE} grief={grief} size={0.6} />)}
        <Ugolino />
        <Key phase={phase} />
        {REACHERS.map(([x, turn, k]) => <Reacher key={x} x={x} turn={turn} k={k} censored={censored} />)}
        <Drool censored={censored} />
      </g>
      <Poets phase={phase} />
      <Traitor phase={phase} />
      {/* O vento das asas, gelando o lago; na última fase, ele bafeja vapor quente pela narina. */}
      {!STILL && GUSTS.map(([x, y, len, dur, delay], k) => (
        <path key={k} className="abaddon-gust" d={`M${num(x)} ${num(y)}q${num(-len * 0.5)} ${num(4 + k % 3 * 3)} ${num(-len)} ${num(2 + k % 2 * 4)}`} fill="none" stroke="#E8F4FF" strokeWidth={0.7} strokeLinecap="round" strokeDasharray={`${num(len * 0.3)} ${num(len * 2)}`} style={vars({ '--len': `${num(len * 2.3)}`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
      {lit && entry === 'still' && [0, 1, 2].map((k) => <circle key={k} className="abaddon-exhale" cx={NOSE[0]} cy={NOSE[1]} r={3} fill="url(#cocytus-steam)" style={vars({ '--d': `${-k * 0.8}s` })} />)}
      {phase > 0 && entry === 'still' && (
        <g key={phase}>
          {samples(8).map((u, k) => <circle key={k} className="abaddon-frostdust" cx={num(300 + u * 240)} cy={num(218 + noise(k + 970) * 14)} r={5} fill="url(#cocytus-steam)" style={vars({ '--dx': `${num((u - 0.5) * 40)}px`, '--d': `${num(noise(k + 980) * 0.4)}s` })} />)}
        </g>
      )}
      <g className="abaddon-shatter">
        {SHARDS.map(([x, y, dx, dy, turn, r], k) => (
          <path key={k} className="abaddon-shard" d={`M${num(x - r)} ${num(y)}L${num(x)} ${num(y - r * 1.4)}L${num(x + r * 0.8)} ${num(y + r * 0.2)}L${num(x - r * 0.1)} ${num(y + r)}Z`} fill={k % 3 ? '#D8ECFF' : ICE} stroke="#FFFFFF" strokeWidth={0.4}
            style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(0.15 + noise(k + 990) * 0.3)}s` })} />
        ))}
      </g>
      <circle className="abaddon-flare" cx={EYE[0]} cy={EYE[1]} r={46} fill="url(#cocytus-flash)" />
      <ellipse className="abaddon-iceshock" cx={420} cy={SURFACE + 2} rx={60} ry={6} fill="none" stroke="#E8F4FF" strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} className="abaddon-burststeam" cx={300 + k * 46} cy={SURFACE - 6} r={10} fill="url(#cocytus-steam)" style={vars({ '--d': `${0.2 + k * 0.06}s` })} />)}
    </svg>
  )
}

/* ==================================================================================================================
 * O fundo do Cocito, atrás dele na isca e nos degraus do abismo (ver Purgatorio), de longe para perto, cada plano no
 * seu parallax:
 * - a abóbada: os anéis dos círculos de cima vistos do fundo do funil, com as fornalhas de Dite acesas lá no alto, a
 *   única luz que chega ao poço;
 * - as paredes do poço, com o Flegetonte, o rio de sangue, descendo congelado em cascata até o lago com os violentos
 *   presos dentro;
 * - os gigantes de pé na borda, da cintura para cima, como torres;
 * - a borda do poço, com os condenados espremidos no gelo da parede, pingentes de sangue e um pendurado de cabeça
 *   para baixo dentro de um pingente;
 * - o lago: ao longe o campo de rostos roxos de frio, mais perto as cabeças da Caína, da Antenora e da Tolomeia, mãos
 *   arranhando para sair, pernas para fora, ossos dos que ele já roeu e Bocca degli Abati com os tufos de cabelo
 *   arrancados;
 * - o chão sob os pés dele: o gelo da Judeca, transparente, com os rostos e as palmas colados por baixo.
 * Acordado (depois da isca), o vermelho do poço do abismo corre sob o gelo e a fumaça sobe ao longe.
 * Na versão censurada, o sangue vira gelo.
 * ================================================================================================================ */

const W = 680
const H = 330
const LIVID = '#8A7896'
const LIVID_DARK = '#4A3A58'
const RIME = '#9ABCE0'
const FROST_WHITE = '#E8F4FF'
const FROZEN_BLOOD = '#6A0A14'
// O corpo do pendurado, azulado do gelo que o cobre.
const HANGED = '#6A6A88'
const quad = (p: Pt, c: Pt, q: Pt, t: number): Pt => [(1 - t) ** 2 * p[0] + 2 * (1 - t) * t * c[0] + t ** 2 * q[0], (1 - t) ** 2 * p[1] + 2 * (1 - t) * t * c[1] + t ** 2 * q[1]]
// Círculo como caminho, para juntar muitos num só.
const ring = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0`

/* ---------------------------------------------------------------- abóbada ---------------------------------------------------------------- */

// Anéis dos círculos de cima, do mais baixo (o poço) ao mais alto: borda de pedra em arco, quebrada, cada vez mais
// larga e mais acima, com a face escura de cada degrau embaixo dela.
const RINGS = samples(5).map((_, k) => {
  const [y, rx] = [100 - k * 18, 260 + k * 45]
  return { from: [340 - rx, y + 100] as Pt, c: [340, y - 40] as Pt, to: [340 + rx, y + 100] as Pt }
})
const ringAt = (k: number, u: number) => quad(RINGS[k].from, RINGS[k].c, RINGS[k].to, u)
const RING_EDGES = RINGS.map((_, k) => samples(40).map((u, j): Pt => add(ringAt(k, u), [0, (noise(k * 50 + j + 5080) - 0.5) * 3])))
// Fornalhas de Dite nas bordas de cima: anel, ponto ao longo dele, tamanho e adiantamento da piscada.
const DIS_FIRES = Array.from({ length: 30 }, (_, k): [number, number, number, number] => [3 + (k % 3), 0.08 + noise(k + 5000) * 0.84, 0.5 + noise(k + 5010) * 1.1, noise(k + 5020) * 3])
// Almas caindo pelo funil, das bordas de cima até o escuro: ponto de partida, queda, duração e adiantamento.
const FALLING = Array.from({ length: 5 }, (_, k): [number, number, number, number] => [80 + noise(k + 5030) * 520, 20 + noise(k + 5040) * 30, 5 + noise(k + 5050) * 4, noise(k + 5060) * 9])

function Vault() {
  return (
    <g>
      <rect width={W} height={H} fill="url(#coc-vault)" />
      <ellipse cx={340} cy={-20} rx={460} ry={120} fill="url(#coc-dis)" />
      {RING_EDGES.map((edge, k) => (
        <g key={k} fill="none">
          <path d={`M${edge.map(pt).join('L')}${edge.slice().reverse().map((p) => `L${pt(add(p, [0, 9 + k * 1.6]))}`).join('')}Z`} fill="#03050A" opacity={0.92} />
          <path d={`M${edge.map(pt).join('L')}`} stroke={k > 2 ? '#8A3420' : '#2A3A54'} strokeWidth={0.9} opacity={0.35 + k * 0.1} />
        </g>
      ))}
      {DIS_FIRES.map(([k, u, r, delay], j) => {
        const [x, y] = ringAt(k, u)
        return (
          <g key={j}>
            <circle cx={num(x)} cy={num(y + 2)} r={num(r * 3)} fill="url(#coc-ember)" opacity={0.5} />
            <circle className={STILL ? undefined : 'purg-twinkle'} cx={num(x)} cy={num(y + 2)} r={num(r)} fill="#FF7A3A" style={vars({ animationDelay: `${num(-delay)}s` })} />
          </g>
        )
      })}
      {!STILL && FALLING.map(([x, y, dur, delay], k) => (
        <g key={k} className="coc-fall" style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })}>
          <path d={`M${num(x)} ${num(y)}l-1.2 3l1.2 4l1.2 -4Z`} fill="#3A2A34" />
          <path d={`M${num(x - 1)} ${num(y + 1)}l-2 -2M${num(x + 1)} ${num(y + 1)}l2 -2.4`} stroke="#3A2A34" strokeWidth={0.6} />
        </g>
      ))}
    </g>
  )
}

/* ---------------------------------------------------------------- paredes e Flegetonte ---------------------------------------------------------------- */

// Rochas das paredes do poço subindo dos dois lados (no parallax, viram um só penhasco onde a faixa se repete).
const CRAGS = [
  'M0 216V0Q22 18 34 46Q46 72 42 96Q58 116 66 140Q80 170 104 216Z',
  'M680 216V0Q656 22 640 48Q624 74 630 100Q612 122 606 146Q594 176 574 216Z',
  'M142 216Q150 170 164 150Q170 120 186 104Q196 90 206 98Q214 124 228 150Q240 186 250 216Z',
  'M420 216Q434 178 444 150Q452 126 470 116Q482 110 488 124Q500 150 506 176Q514 200 526 216Z',
]
const CRAG_SEAMS = 'M20 30Q30 60 26 96M40 110Q48 150 60 190M650 40Q640 80 644 120M624 130Q616 170 600 210M180 120Q188 160 200 200M470 130Q476 170 488 210'
// O Flegetonte congelado: a cascata de sangue escorrendo pela parede, com a espuma parada no pé.
const FALL = 'M296 0Q290 40 292 80Q288 120 280 160Q276 190 268 216H330Q322 192 320 166Q314 126 314 86Q316 40 312 0Z'
const FALL_STREAKS = samples(7).slice(1, -1).map((u) => `M${num(294 + u * 18)} 0Q${num(290 + u * 22)} 100 ${num(272 + u * 54)} 214`).join('')
// Os violentos presos na cascata, de cabeça para baixo e de braços abertos: posição, giro e tamanho.
const BOILED: [number, number, number, number][] = [[302, 60, 170, 0.7], [298, 120, 200, 0.8], [306, 176, 150, 0.9]]

function Walls({ censored }: { censored: boolean }) {
  return (
    <g>
      {CRAGS.map((d, k) => <path key={k} d={d} fill={k < 2 ? '#070C16' : '#0A1220'} />)}
      <path d={CRAG_SEAMS} fill="none" stroke="#1A2A40" strokeWidth={0.8} />
      <path d={CRAG_SEAMS} fill="none" stroke={RIME} strokeWidth={0.4} opacity={0.25} transform="translate(1.4 0)" />
      <path d={FALL} fill="url(#coc-fall)" />
      <path d={FALL_STREAKS} fill="none" stroke={censored ? '#C8DCF0' : '#D86A6A'} strokeWidth={0.6} opacity={0.4} />
      {BOILED.map(([x, y, turn, k], j) => (
        <g key={j} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`} opacity={0.55}>
          <Corpse pose={(j + 1) % POSES.length} lit={!censored} wounded={false} censored={censored} />
        </g>
      ))}
      <path d="M262 216Q270 204 284 206Q298 198 312 206Q326 202 336 216Z" fill={censored ? '#8AA8C8' : '#7A2A30'} />
      <path d="M266 212Q280 204 296 206Q312 200 330 210" fill="none" stroke={FROST_WHITE} strokeWidth={0.6} opacity={0.5} />
    </g>
  )
}

/* ---------------------------------------------------------------- gigantes ---------------------------------------------------------------- */

/*
 * Os gigantes de pé no poço, da cintura para cima (base na borda, em y 150): Nemrod gritando, com a trompa pendurada
 * na correia; Efialtes com a corrente dando cinco voltas no corpo, um braço preso na frente e o outro atrás; Anteu,
 * solto, inclinado com o braço estendido para baixo. A geada pega no cabelo, na barba e nos ombros, e o hálito
 * condensa no frio.
 */
const GIANT_TORSO = 'M-32 4Q-36 -30 -32 -62Q-28 -78 -13 -82H13Q28 -78 32 -62Q36 -30 32 4Z'
// Crânio de queixo largo; o cabelo comprido e desgrenhado cai atrás até os ombros e a barba termina em pontas.
const GIANT_HEAD = 'M-11 -92Q-13 -106 -8 -113Q0 -118 8 -113Q13 -106 11 -92Q10 -86 6 -83L0 -81L-6 -83Q-10 -86 -11 -92Z'
const GIANT_BEARD = 'M-10 -92Q-11 -82 -8 -76L-6 -71L-4 -76L-2 -69L0 -75L2 -69L4 -76L6 -71L8 -76Q11 -82 10 -92Q6 -86 0 -86Q-6 -86 -10 -92Z'
const GIANT_HAIR = 'M-14 -96Q-18 -114 -6 -120Q6 -122 14 -112Q18 -102 17 -84L13 -90L14 -79L10 -88H-10L-14 -79L-13 -90L-17 -84Q-17 -90 -14 -96Z'
const GIANT_FACE = 'M-9 -102Q-4.4 -105 -1 -101.6M9 -102Q4.4 -105 1 -101.6M0 -100L-1.4 -93.6H1.2M-11.6 -100q-2.6 1 -1.6 5M11.6 -100q2.6 1 1.6 5'
const GIANT_MUSCLE = 'M-16 -66Q-6 -58 0 -66Q6 -58 16 -66M-9 -46H9M-9 -32H9M-9 -18H9M0 -60V-6'
const GIANT_RIME = 'M-7 -117Q0 -121 8 -116M-30 -66Q-26 -76 -16 -80M16 -80Q26 -76 30 -66M-6 -76l0.8 2M2 -73l0.8 2M-3 -80l-0.6 2.4M15 -86l0.6 3M-15 -86l-0.4 3'
const GIANTS: [number, number][] = [[96, 0], [400, 1], [566, 2]]

function Giant({ x, kind }: { x: number; kind: number }) {
  const lean = kind === 2 ? 12 : 0
  return (
    <g transform={`translate(${x} 150) rotate(${lean})`}>
      <path d={GIANT_TORSO} fill="#0A1020" />
      <path d={GIANT_HAIR} fill="#05080F" />
      <path d="M-8 -82L-7 -88H7L8 -82Z" fill="#0A1020" />
      <path d={GIANT_HEAD} fill="#0E1626" />
      <path d={GIANT_FACE} fill="none" stroke="#02040A" strokeWidth={1.4} strokeLinecap="round" />
      <path d={GIANT_BEARD} fill="#05080F" />
      <path d={GIANT_MUSCLE} fill="none" stroke="#18243A" strokeWidth={1.2} />
      <ellipse cx={-4.4} cy={-99} rx={2.4} ry={1.8} fill="#010204" />
      <ellipse cx={4.4} cy={-99} rx={2.4} ry={1.8} fill="#010204" />
      <circle cx={-4} cy={-99} r={0.5} fill="#B8D4F0" />
      <circle cx={4.8} cy={-99} r={0.5} fill="#B8D4F0" />
      {kind === 0 ? <ellipse cy={-88} rx={2.6} ry={3.4} fill="#010204" /> : <path d="M-3 -88.4Q0 -87 3 -88.4" stroke="#010204" strokeWidth={0.9} />}
      {kind === 1 && (
        <g fill="none">
          <path d="M-30 -66Q-10 -48 14 -44" stroke="#0A1020" strokeWidth={11} strokeLinecap="round" />
          {[-60, -46, -32, -18, -4].map((y) => (
            <g key={y}>
              <path d={`M-34 ${y}Q0 ${y + 8} 34 ${y}`} stroke="#02040A" strokeWidth={3.4} />
              <path d={`M-34 ${y}Q0 ${y + 8} 34 ${y}`} stroke="#4A5A70" strokeWidth={2.2} strokeDasharray="3 1.4" />
            </g>
          ))}
          <path d="M34 -4Q44 10 40 30" stroke="#4A5A70" strokeWidth={2.2} strokeDasharray="3 1.4" />
        </g>
      )}
      {kind !== 1 && <path d={kind === 2 ? 'M-24 -70Q-40 -36 -44 4M24 -70Q40 -30 30 20' : 'M-24 -70Q-38 -40 -34 -4M24 -70Q38 -40 34 -4'} fill="none" stroke="#0A1020" strokeWidth={11} strokeLinecap="round" />}
      {kind === 2 && <path d="M26 16l4 8M30 18l6 6M32 14l7 3" stroke="#0A1020" strokeWidth={2.4} strokeLinecap="round" />}
      {kind === 0 && (
        <g>
          <path d="M-26 -78L24 -22" stroke="#1E1610" strokeWidth={2.2} />
          <path d="M16 -30Q30 -28 40 -12L44 -17L42 -2Q32 -14 16 -22Z" fill="#2A2018" stroke="#5A4A38" strokeWidth={0.5} />
          <path d="M20 -27Q30 -24 37 -13" fill="none" stroke="#8A7A60" strokeWidth={0.5} opacity={0.6} />
        </g>
      )}
      <path d={GIANT_RIME} fill="none" stroke={RIME} strokeWidth={1.4} strokeLinecap="round" opacity={0.5} />
      <path d="M32 -62Q36 -30 32 4M11 -92Q13 -106 8 -113" fill="none" stroke="#5A7AA8" strokeWidth={1} opacity={0.4} />
      {!STILL && [0, 1].map((k) => <ellipse key={k} className="coc-breath" cx={-2} cy={-86} rx={5} ry={3} fill="url(#coc-mist)" style={vars({ animationDelay: `${-k * 1.6 - kind}s` })} />)}
    </g>
  )
}

/* ---------------------------------------------------------------- borda do poço ---------------------------------------------------------------- */

const RIM_TOP = samples(34).map((u, k): Pt => [u * W, 148 + noise(k + 3000) * 10])
const RIM_WALL = `M${RIM_TOP.map(pt).join('L')}L${W} 216L0 216Z`
const RIM_STRATA = [172, 188, 202].map((y, j) => `M0 ${y}${samples(17).slice(1).map((u, k) => `L${num(u * W)} ${num(y + (noise(k + 5100 + j * 20) - 0.5) * 6)}`).join('')}`).join('')
const RIM_SEEPS = Array.from({ length: 14 }, (_, k) => {
  const x = noise(k + 5160) * W
  return `M${num(x)} ${num(156 + noise(k + 5170) * 6)}q${num((noise(k + 5180) - 0.5) * 6)} 26 ${num((noise(k + 5190) - 0.5) * 8)} ${num(40 + noise(k + 5200) * 16)}`
}).join('')
// Pingentes da borda: posição ao longo dela, comprimento, largura e se são de sangue congelado.
const RIM_ICICLES = Array.from({ length: 46 }, (_, k): [number, number, number, boolean] => [noise(k + 5210) * W, 6 + noise(k + 5220) ** 2 * 26, 1.4 + noise(k + 5230) * 2.4, noise(k + 5240) < 0.28])
const rimAt = (x: number) => {
  const k = Math.min(RIM_TOP.length - 2, Math.floor((x / W) * (RIM_TOP.length - 1)))
  const f = (x - RIM_TOP[k][0]) / (RIM_TOP[k + 1][0] - RIM_TOP[k][0])
  return RIM_TOP[k][1] + (RIM_TOP[k + 1][1] - RIM_TOP[k][1]) * f
}
// Condenados espremidos no gelo da parede: rosto, giro e tamanho.
const WALL_PRESSED: [number, number, number, number][] = [[40, 176, -8, 0.8], [132, 190, 12, 0.7], [236, 178, -16, 0.75], [356, 186, 6, 0.8], [478, 194, -10, 0.7], [520, 172, 18, 0.65], [634, 184, -4, 0.8]]

function Rim({ censored }: { censored: boolean }) {
  return (
    <g>
      <path d={RIM_WALL} fill="url(#coc-wall)" />
      <path d={RIM_STRATA} fill="none" stroke="#1C2A40" strokeWidth={1} />
      <path d={RIM_SEEPS} fill="none" stroke={RIME} strokeWidth={1.6} strokeLinecap="round" opacity={0.18} />
      {WALL_PRESSED.map(([x, y, turn, k], j) => <Pressed key={j} at={[x, y]} turn={turn} k={k} depth={0.45} seed={j} />)}
      <path d={`M${RIM_TOP.map(pt).join('L')}`} fill="none" stroke={RIME} strokeWidth={1.4} opacity={0.55} />
      {RIM_ICICLES.map(([x, len, w, bloody], k) => {
        const y = rimAt(x) + 1
        const red = bloody && !censored
        return (
          <g key={k}>
            <path d={`M${num(x - w)} ${num(y)}Q${num(x - w * 0.3)} ${num(y + len * 0.6)} ${num(x)} ${num(y + len)}Q${num(x + w * 0.2)} ${num(y + len * 0.5)} ${num(x + w)} ${num(y)}Z`} fill={red ? FROZEN_BLOOD : '#6A8AB0'} opacity={red ? 0.9 : 0.7} />
            <path d={`M${num(x - w * 0.4)} ${num(y + 1)}L${num(x - w * 0.1)} ${num(y + len * 0.7)}`} stroke={red ? '#D8584A' : FROST_WHITE} strokeWidth={0.4} opacity={0.6} />
          </g>
        )
      })}
      <Hanged x={70} censored={censored} />
      <Hanged x={452} censored={censored} flip />
      <path d={`M0 215H${W}`} stroke="#6A8AB0" strokeWidth={0.8} opacity={0.5} />
    </g>
  )
}

/*
 * Um condenado pendurado de cabeça para baixo na borda, os pés presos no gelo de cima e o corpo dentro de um pingente
 * comprido, de braços caídos, a boca aberta e o sangue que escorreu da boca congelado até a ponta do cabelo.
 */
function Hanged({ x, censored, flip = false }: { x: number; censored: boolean; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${num(rimAt(x))}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-8 0Q-9 30 -5 54Q0 68 5 54Q9 30 8 0Z" fill="#9ABCE0" opacity={0.22} stroke={FROST_WHITE} strokeWidth={0.5} strokeOpacity={0.5} />
      <path d="M-2.6 1L-2.2 20M2.6 1L2.2 20" stroke={HANGED} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-3.8 19Q-4.4 28 -3.2 34H3.2Q4.4 28 3.8 19Z" fill={HANGED} />
      <path d="M-3 22Q-7 32 -6 47M3 22Q6 34 4 48" fill="none" stroke={HANGED} strokeWidth={1.5} strokeLinecap="round" />
      <path d="M-6.6 47l-0.8 2.4M-6 47.4l0.2 2.6M4 48l-0.6 2.4M4.4 48l0.8 2.2" stroke={HANGED} strokeWidth={0.6} strokeLinecap="round" />
      <g transform="translate(0 38.6) rotate(180) scale(0.42)">
        <DeadFace eyes="open" mouth="scream" hair="none" face={HANGED} />
      </g>
      <path d="M-2.6 40.6Q-2.4 46 -1.4 49M0 41.4V50M2.6 40.6Q2.4 46 1.4 49" stroke="#2A2030" strokeWidth={0.6} fill="none" />
      {!censored && <path d="M0.2 36.8Q1 40 0.4 44Q0.2 48 0.6 55" fill="none" stroke={FROZEN_BLOOD} strokeWidth={0.9} strokeLinecap="round" />}
      <path d="M-5 4Q-6 30 -3 50" fill="none" stroke={FROST_WHITE} strokeWidth={0.6} opacity={0.45} />
    </g>
  )
}

/*
 * Um condenado espremido contra o gelo, visto através dele: rosto de boca aberta e órbitas fundas, as duas palmas
 * coladas ao lado, o cabelo solto parado na água que congelou e o halo de geada em volta (depth: o quanto se vê).
 */
const PALM = 'M-1.8 0.6Q-2 -1.6 -1.6 -2.4Q0 -3.2 1.6 -2.4Q2.2 -1 1.8 0.8Q0 2 -1.8 0.6Z'
const FINGERS = 'M-1.4 -2.2L-3 -6.4L-3.4 -7.6M-0.4 -2.8L-0.8 -7.6L-0.6 -8.8M0.6 -2.8L1.2 -7.4L1.6 -8.4M1.4 -2.2L3 -6L3.8 -6.8M1.8 0L4.2 -1.6L5 -1.4'
function Pressed({ at: [x, y], turn, k, depth, seed }: { at: Pt; turn: number; k: number; depth: number; seed: number }) {
  const [lx, rx] = [-8 - noise(seed + 5300) * 3, 8 + noise(seed + 5310) * 3]
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`} opacity={depth}>
      <ellipse rx={9} ry={10} fill="#C8DCF0" opacity={0.12} />
      <DeadFace eyes={(['open', 'shut', 'mixed', 'hollow'] as Eyes[])[seed % 4]} mouth={seed % 3 ? 'scream' : 'shut'} hair="drowned" />
      {[[lx, -1, -20], [rx, -3, 16]].map(([hx, hy, a], j) => (
        <g key={j} transform={`translate(${num(hx)} ${hy}) rotate(${a}) scale(1.3)`}>
          <path d={PALM} fill={LIVID} />
          <path d={FINGERS} fill="none" stroke={LIVID} strokeWidth={0.6} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </g>
  )
}

/* ---------------------------------------------------------------- lago ao longe ---------------------------------------------------------------- */

// O campo de cabeças, em fileiras que se afastam: altura, raio e passo (as de trás, menores e mais juntas).
const FIELD_ROWS: [number, number, number][] = [[218, 0.8, 6], [221, 1, 7], [225, 1.3, 9], [230, 1.7, 11], [236, 2.1, 14], [243, 2.6, 18], [251, 3.1, 23]]
const FIELD = FIELD_ROWS.map(([y, r, step], j) => {
  const xs = Array.from({ length: Math.floor(W / step) }, (_, k) => k * step + noise(k + j * 97 + 5400) * step * 0.8)
  const at = (x: number, k: number): Pt => [x, y + (noise(k + j * 97 + 5500) - 0.5) * r]
  return {
    heads: xs.map((x, k) => { const [hx, hy] = at(x, k); return `M${num(hx - r * 0.85)} ${num(hy - r * 0.2)}Q${num(hx - r * 0.95)} ${num(hy - r * 1.25)} ${num(hx)} ${num(hy - r * 1.3)}Q${num(hx + r * 0.95)} ${num(hy - r * 1.25)} ${num(hx + r * 0.85)} ${num(hy - r * 0.2)}Q${num(hx + r * 0.6)} ${num(hy + r * 0.9)} ${num(hx)} ${num(hy + r * 1.05)}Q${num(hx - r * 0.6)} ${num(hy + r * 0.9)} ${num(hx - r * 0.85)} ${num(hy - r * 0.2)}Z` }).join(''),
    collars: xs.map((x, k) => { const [hx, hy] = at(x, k); return `M${num(hx - r * 1.5)} ${num(hy + r * 1.15)}l${num(r * 0.4)} ${num(-r * 0.45)}l${num(r * 0.35)} ${num(r * 0.3)}l${num(r * 0.4)} ${num(-r * 0.55)}l${num(r * 0.35)} ${num(r * 0.4)}l${num(r * 0.4)} ${num(-r * 0.5)}l${num(r * 0.35)} ${num(r * 0.35)}l${num(r * 0.4)} ${num(-r * 0.45)}l${num(r * 0.35)} ${num(r * 0.6)}Z` }).join(''),
    mouths: r > 1.2 ? xs.map((x, k) => ring(add(at(x, k), [0, r * 0.5]), r * 0.2, r * 0.32)).join('') : '',
    hair: xs.map((x, k) => { const [hx, hy] = at(x, k); return `M${num(hx - r * 0.9)} ${num(hy - r * 0.4)}Q${num(hx - r)} ${num(hy - r * 1.45)} ${num(hx)} ${num(hy - r * 1.4)}Q${num(hx + r)} ${num(hy - r * 1.45)} ${num(hx + r * 0.9)} ${num(hy - r * 0.4)}Q${num(hx + r * 0.5)} ${num(hy - r * 0.95)} ${num(hx)} ${num(hy - r * 0.95)}Q${num(hx - r * 0.5)} ${num(hy - r * 0.95)} ${num(hx - r * 0.9)} ${num(hy - r * 0.4)}Z` }).join(''),
    eyes: r > 1.6 ? xs.map((x, k) => [-1, 1].map((s) => ring(add(at(x, k), [s * r * 0.38, -r * 0.2]), r * 0.2, r * 0.17)).join('')).join('') : '',
  }
})
// Seracs: agulhas de gelo do lago (x, altura, largura), uns com um condenado preso dentro.
const SERACS = [[60, 40, 18], [190, 26, 14], [300, 34, 16], [470, 46, 20], [600, 30, 15]].map(([x, h, w], k) => {
  const pts: Pt[] = [[x - w, 254], [x - w * 0.6, 254 - h * 0.6], [x - w * 0.2, 254 - h], [x + w * 0.1, 254 - h * 0.7], [x + w * 0.5, 254 - h * 0.85], [x + w, 254]]
  const j = pts.map(([px, py], i): Pt => [px + (i % 5 ? (noise(k * 9 + i + 3030) - 0.5) * 3 : 0), py])
  return { d: `M${j.map(pt).join('L')}Z`, lit: `M${pt(j[0])}L${pt(j[1])}L${pt(j[2])}L${num(x - w * 0.1)} 254Z`, x, h, w }
})

function FarIce({ awake }: { awake: boolean }) {
  return (
    <g>
      <rect y={212} width={W} height={92} fill="url(#coc-plain)" />
      <path d={`M0 213.5H${W}`} stroke={FROST_WHITE} strokeWidth={0.6} opacity={0.4} />
      {FIELD.map(({ heads, collars, mouths, hair, eyes }, j) => (
        <g key={j} opacity={0.55 + j * 0.06}>
          <path d={heads} fill={j < 3 ? LIVID_DARK : LIVID} />
          <path d={hair} fill="#1A1420" />
          {mouths && <path d={mouths} fill="#120610" />}
          {eyes && <path d={eyes} fill="#120610" />}
          <path d={collars} fill={FROST_WHITE} opacity={0.8} />
        </g>
      ))}
      {SERACS.map(({ d, lit, x, h, w }, k) => (
        <g key={k}>
          <path d={d} fill="#2E4A6E" stroke="#8AAAD0" strokeWidth={0.6} />
          <path d={lit} fill="#6A8AB0" opacity={0.5} />
          {k % 2 === 0 && (
            <g transform={`translate(${x} ${num(254 - h * 0.4)}) rotate(${k * 40 - 30}) scale(${num(w / 26)})`} opacity={0.6}>
              <Corpse pose={k % POSES.length} lit={false} wounded={false} censored />
            </g>
          )}
          <path d={`M${num(x - w * 0.2)} ${num(254 - h)}L${num(x - w * 0.1)} 254`} stroke={FROST_WHITE} strokeWidth={0.8} opacity={0.6} />
        </g>
      ))}
      {awake && <ellipse cx={420} cy={262} rx={300} ry={30} fill="url(#coc-under)" />}
    </g>
  )
}

/* ---------------------------------------------------------------- lago perto ---------------------------------------------------------------- */

/*
 * As cabeças mais perto, cada uma com o castigo da sua zona: na Caína, curvadas, de rosto para o gelo; na Antenora,
 * de frente, gritando ou batendo os dentes; na Tolomeia, de rosto virado para o alto, com as lágrimas congeladas
 * tapando os olhos como uma viseira de cristal.
 */
type Grief = 'bowed' | 'scream' | 'chatter' | 'visor'
// A gola de gelo quebrado onde o pescoço some no lago.
const ICE_COLLAR = 'M-8 1L-6.4 -2L-5 0.2L-3.6 -2.8L-2 -0.2L0 -1.6L2 0L3.6 -2.6L5 0.2L6.4 -1.8L8 1Z'
const NEAR_HEADS: [number, number, Grief][] = [[24, 268, 'bowed'], [70, 284, 'scream'], [150, 262, 'visor'], [214, 290, 'chatter'], [276, 270, 'bowed'], [352, 286, 'scream'], [416, 266, 'visor'], [488, 288, 'chatter'], [534, 264, 'scream'], [612, 276, 'visor'], [660, 292, 'bowed']]

function Sinner({ x, y, grief, size = 1.35 }: { x: number; y: number; grief: Grief; size?: number }) {
  const tilt = { bowed: 30, scream: 0, chatter: 0, visor: -34 }[grief]
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <g transform={`rotate(${tilt} 0 -2)`}>
        <g transform="translate(0 -5.6) scale(0.72)">
          <DeadFace eyes={grief === 'visor' ? 'visor' : grief === 'bowed' ? 'shut' : 'open'} mouth={grief === 'scream' ? 'scream' : grief === 'chatter' ? 'chatter' : 'shut'} hair="stiff" tears={grief !== 'visor'} />
        </g>
      </g>
      <path d={ICE_COLLAR} fill={FROST_WHITE} opacity={0.9} />
      <path d="M-7 1.6Q0 0 7 1.6" stroke="#4A6A90" strokeWidth={0.6} opacity={0.6} />
    </g>
  )
}

// Mãos para fora do gelo, arranhando o ar (as mesmas da isca, menores): base, giro e tamanho.
const HANDS: [number, number, number, number][] = [[110, 276, -14, 1], [250, 280, 10, 0.9], [386, 274, -6, 1.1], [574, 282, 16, 0.9], [640, 270, -20, 0.8]]

// Pernas para fora do gelo, de cabeça para baixo, com os pés roxos.
const LEGS_OUT: Pt[] = [[132, 290], [312, 262], [450, 294], [544, 272]]
function Legs({ at: [x, y] }: { at: Pt }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-4.4 0L-4.6 -6Q-5 -9.6 -4.2 -13H-2Q-2.6 -9.6 -2.2 -6.4L-1.8 0Z" fill={LIVID} stroke={DEAD_INK} strokeWidth={0.3} />
      <path d="M1.8 0L2.4 -5.6Q3 -9 4.4 -12L6.4 -11Q4.8 -8.4 4.4 -5.8L4.4 0Z" fill={LIVID} stroke={DEAD_INK} strokeWidth={0.3} />
      <path d="M-4.2 -13Q-6.8 -13.4 -8 -14.8Q-6.6 -16.2 -3.4 -15.4Q-1.8 -14.6 -2 -13Z" fill={LIVID} stroke={DEAD_INK} strokeWidth={0.3} />
      <path d="M4.4 -12Q6.4 -14.2 8.8 -14.8Q9.6 -13.4 8 -12.2Q7 -11 6.4 -11Z" fill={LIVID} stroke={DEAD_INK} strokeWidth={0.3} />
      <path d="M-7.8 -14.8l-0.8 -0.2M-7.4 -15.4l-0.6 -0.6M-6.6 -15.8l-0.3 -0.7M8.8 -14.8l0.7 -0.4M9.3 -14l0.8 -0.1M9.4 -13.3l0.7 0.2" stroke="#14080E" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M-3.8 -6.4Q-3.2 -5.6 -2.4 -6.4M2.8 -5.4Q3.6 -4.8 4.2 -5.6M-3.6 -12.4Q-3 -11.6 -2.4 -12.4" fill="none" stroke={LIVID_DARK} strokeWidth={0.35} />
      <path d={blob([-3.4, -14.6], 1.4, 0.7, 6500, 0.5)} fill="#2A1A34" opacity={0.7} />
      <path d={blob([7.2, -13.4], 1.4, 0.7, 6501, 0.5)} fill="#2A1A34" opacity={0.7} />
      <path d="M-4.5 -10v-2.4M4.8 -8.4l0.8 -2M2.6 -3v-2" stroke={FROST_WHITE} strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
      <path d={ICE_COLLAR} transform="scale(0.9 0.8)" fill={FROST_WHITE} opacity={0.9} />
    </g>
  )
}

// Ossos dos traidores que ele já roeu, meio enterrados: crânio e costelas (x, y, giro).
const BONES: [number, number, number][] = [[46, 294, -10], [196, 270, 14], [328, 296, -4], [508, 278, 20], [598, 296, -16]]
function Bones({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-3.4 0Q-4.4 -5 -1 -6Q3 -6.4 3.6 -2.4Q3.8 0 2.4 0Z" fill="#D8D0C0" stroke="#4A4238" strokeWidth={0.4} />
      <ellipse cx={-1.2} cy={-3} rx={0.9} ry={1} fill="#1A1410" />
      <ellipse cx={1.4} cy={-3.2} rx={0.8} ry={0.9} fill="#1A1410" />
      <path d="M-1 -1h2.4" stroke="#1A1410" strokeWidth={0.5} strokeDasharray="0.4 0.3" />
      <path d="M6 0Q6 -5 10 -5M8 0Q8 -4 11 -3.6M10 0Q10 -3 12 -2.6M5 -0.4H13" fill="none" stroke="#D8D0C0" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M-6 0.6Q3 -1.6 14 0.6" stroke={FROST_WHITE} strokeWidth={1} strokeLinecap="round" />
    </g>
  )
}

/*
 * Em Caína, dois condenados presos no gelo tão juntos que os cabelos se misturam, batendo as cabeças um no outro
 * como bodes.
 */
function Brothers() {
  return (
    <g transform="translate(590 290)">
      {[-1, 1].map((side) => (
        <g key={side} className={STILL ? undefined : 'purg-butt'} style={vars({ '--dx': `${side * -1.4}px` })}>
          <circle cx={side * 4.4} cy={-6} r={3.8} fill={LIVID} stroke="#2A2030" strokeWidth={0.4} />
          <path d={`M${side * 8} -8Q${side * 4} -12 ${side * 0.6} -8`} fill="none" stroke="#2A2030" strokeWidth={1.6} />
          <ellipse cx={side * 3.4} cy={-6.4} rx={0.8} ry={0.9} fill="#0A0610" />
          <path d={`M${side * 3.4} -5.6v1.6`} stroke={FROST_WHITE} strokeWidth={0.5} />
        </g>
      ))}
      <path d="M-13 0.6Q0 -2.4 13 0.6" stroke={FROST_WHITE} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  )
}

/*
 * Bocca degli Abati, de olhos baixos e com o cabelo arrancado em tufos, que ficam no gelo, ao lado.
 */
function Bocca({ censored }: { censored: boolean }) {
  return (
    <g transform="translate(470 278)">
      <Sinner x={0} y={0} grief="bowed" />
      <path d="M-2.6 -11.4Q-1 -12.6 0.6 -11.8" stroke={censored ? LIVID : '#8A2A2A'} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M10 0Q12 -3 11 -6M11 0Q14 -2 15 -5M13 0Q15 -1 18 -3M-12 0Q-14 -2 -13 -5M-13 0Q-16 -1 -17 -4" fill="none" stroke="#2A2030" strokeWidth={0.6} strokeLinecap="round" />
    </g>
  )
}

// Sangue congelado no gelo, em manchas achatadas pela perspectiva (centro, raios, semente).
const STAINS: [Pt, number, number, number][] = [[[90, 288], 14, 2.4, 5600], [[232, 296], 10, 2, 5610], [[400, 290], 18, 2.6, 5620], [[560, 298], 12, 2.2, 5630]]

function NearIce({ awake, censored }: { awake: boolean; censored: boolean }) {
  return (
    <g>
      {!censored && STAINS.map(([c, rx, ry, seed], k) => <path key={k} d={blob(c, rx, ry, seed, 0.6)} fill={FROZEN_BLOOD} opacity={0.45} />)}
      {LEGS_OUT.map((at, k) => <Legs key={k} at={at} />)}
      {BONES.map(([x, y, turn], k) => <Bones key={k} x={x} y={y} turn={turn} />)}
      {NEAR_HEADS.map(([x, y, grief], k) => <Sinner key={k} x={x} y={y} grief={grief} />)}
      {HANDS.map(([x, y, turn, k], j) => <Reacher key={j} x={x} y={y} turn={turn} k={k * 0.62} censored={censored} />)}
      <Brothers />
      <Bocca censored={censored} />
      {awake && <path d="M150 262L200 266L230 263M430 266L470 270L500 268M40 284L90 280" fill="none" stroke="#FF3A1A" strokeWidth={0.9} opacity={0.5} />}
    </g>
  )
}

/* ---------------------------------------------------------------- chão (Judeca) ---------------------------------------------------------------- */

const FLOOR = 300
// Rostos colados por baixo do gelo do chão: rosto, giro e tamanho.
const UNDER: [number, number, number, number][] = [[40, 316, 80, 1.5], [150, 322, -70, 1.7], [276, 314, 100, 1.4], [372, 324, -90, 1.8], [470, 316, 70, 1.5], [590, 322, -100, 1.7], [660, 314, 90, 1.3]]
// Os da Judeca, inteiros e retorcidos mais fundo, vistos através do gelo.
const JUDECCA: [number, number, number, number][] = [[96, 326, 20, 0.9], [214, 328, -60, 0.8], [330, 330, 160, 0.9], [420, 326, 90, 0.8], [530, 330, -20, 0.9], [626, 328, 130, 0.8]]
const FLOOR_CRACKS = [[60, 0], [250, 1], [440, 2], [610, 3]].map(([x, k]) => {
  const rays = samples(6).slice(0, -1).map((u, j) => {
    const a = u * Math.PI * 2 + noise(k * 7 + j + 5700)
    const len = 10 + noise(k * 7 + j + 5710) * 14
    return `M${x} ${FLOOR + 14}l${num(Math.cos(a) * len)} ${num(Math.sin(a) * len * 0.3)}`
  }).join('')
  return `${rays}${ring([x, FLOOR + 14], 7, 2)}`
}).join('')
// Riscos das garras dele no gelo, de três em três.
const CLAWS = [[120, 306], [360, 304], [520, 308]].map(([x, y]) => [0, 1, 2].map((j) => `M${x + j * 3} ${y + j * 0.6}l18 3`).join('')).join('')
const DRIFTS = Array.from({ length: 10 }, (_, k): [number, number, number, number] => [noise(k + 5800) * W, FLOOR + 1 + noise(k + 5810) * 6, 2.4 + noise(k + 5820) * 2, noise(k + 5830) * 5])

function Floor({ awake, censored }: { awake: boolean; censored: boolean }) {
  return (
    <g>
      <rect y={FLOOR} width={W} height={H - FLOOR} fill="url(#coc-floor)" />
      {JUDECCA.map(([x, y, turn, k], j) => (
        <g key={j} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`} opacity={0.35}>
          <Corpse pose={(j + 2) % POSES.length} lit={awake} wounded={false} censored={censored} />
        </g>
      ))}
      {!censored && <path d={blob([300, 322], 40, 5, 5900, 0.7)} fill={FROZEN_BLOOD} opacity={0.3} />}
      {UNDER.map(([x, y, turn, k], j) => <Pressed key={j} at={[x, y]} turn={turn} k={k} depth={0.6} seed={j + 20} />)}
      <rect y={FLOOR} width={W} height={H - FLOOR} fill="url(#coc-glaze)" />
      {awake && <ellipse cx={360} cy={322} rx={320} ry={16} fill="url(#coc-under)" />}
      <path d={FLOOR_CRACKS} fill="none" stroke={awake ? '#FF5A3A' : FROST_WHITE} strokeWidth={0.5} opacity={0.5} />
      <path d={CLAWS} fill="none" stroke={FROST_WHITE} strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
      <path d={`M0 ${FLOOR + 0.5}H${W}`} stroke={FROST_WHITE} strokeWidth={1} opacity={0.7} />
      {!STILL && DRIFTS.map(([x, y, dur, delay], k) => (
        <path key={k} className="coc-drift" d={`M${num(x)} ${num(y)}q-10 -1.4 -24 0`} fill="none" stroke={FROST_WHITE} strokeWidth={0.8} strokeLinecap="round" style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
    </g>
  )
}

/* ---------------------------------------------------------------- vento, fumaça e montagem ---------------------------------------------------------------- */

// O vento gelado das asas: rajadas varrendo o gelo da direita para a esquerda, com o pó de neve.
const WINDS = Array.from({ length: 7 }, (_, k) => [180 + noise(k + 3150) * 120, 2.4 + noise(k + 3160) * 2, noise(k + 3170) * 4, 40 + noise(k + 3180) * 60])
const FLAKES = Array.from({ length: 40 }, (_, k) => [noise(k + 3040) * W, 20 + noise(k + 3050) * 280, 1.6 + noise(k + 3060) * 2.4, noise(k + 3070) * 4, 0.5 + noise(k + 3080)])
// A névoa gelada parada no pé dos gigantes.
const MIST: [Pt, number, number][] = [[[80, 156], 90, 12], [[260, 160], 110, 10], [[470, 154], 100, 14], [[640, 158], 80, 10]]

// Acordado, o poço do abismo se abre no gelo ao longe e a fumaça sobe em coluna, avermelhada por baixo.
const SMOKE = Array.from({ length: 12 }, (_, k) => [600 + (noise(k + 3150) - 0.5) * 30, 18 + noise(k + 3160) * 14, 6 + noise(k + 3170) * 3, noise(k + 3180) * 6])
function PitSmoke({ n }: { n: number }) {
  return (
    <g opacity={0.5 + (n - 3) * 0.12}>
      <ellipse cx={600} cy={214} rx={40} ry={6} fill="url(#coc-pit)" />
      {!STILL && SMOKE.map(([x, r, dur, delay], k) => <circle key={k} className="purg-pillar" cx={num(x)} cy={210} r={num(r)} fill="url(#coc-smoke)" style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />)}
      <path d="M586 214Q590 150 584 60Q590 20 606 0H640Q618 30 622 70Q628 150 616 214Z" fill="#0A0606" opacity={0.5} />
    </g>
  )
}

/*
 * Nemrod gritando do alto da borda, desperto: só quando ele já está solto.
 */
function Babel() {
  if (STILL) return null
  return <text className="purg-gloria" x={60} y={60} fill="#5A7AA8" fontSize={8} fontStyle="italic" fontFamily="serif">Raphèl maì amècche zabì almi</text>
}

function CocitoDefs({ censored }: { censored: boolean }) {
  const glow = (id: string, c: string, o: number) => (
    <radialGradient id={id}>
      <stop offset="0" stopColor={c} stopOpacity={o} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  )
  const fall = censored ? ['#2A3A5A', '#5A7AA8', '#A8C4E0'] : ['#2A0408', '#7A1420', '#B87A8A']
  return (
    <defs>
      <linearGradient id="coc-vault" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#020104" />
        <stop offset=".4" stopColor="#05080F" />
        <stop offset=".66" stopColor="#0C1626" />
        <stop offset="1" stopColor="#16263C" />
      </linearGradient>
      <radialGradient id="coc-dis" cx=".5" cy="0" r=".6">
        <stop offset="0" stopColor="#8A1A0A" stopOpacity={0.55} />
        <stop offset=".5" stopColor="#3A0806" stopOpacity={0.3} />
        <stop offset="1" stopColor="#100204" stopOpacity={0} />
      </radialGradient>
      {glow('coc-ember', '#FF5A1A', 0.6)}
      {glow('coc-mist', '#C8DCF0', 0.45)}
      {glow('coc-pit', '#FF3A1A', 0.8)}
      {glow('coc-smoke', '#1A1012', 0.7)}
      <radialGradient id="coc-under" cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#FF3A1A" stopOpacity={0.4} />
        <stop offset=".6" stopColor="#8A0A06" stopOpacity={0.18} />
        <stop offset="1" stopColor="#3A0000" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="coc-fall" x1="0" y1="0" x2="0" y2="1">
        {fall.map((c, j) => <stop key={j} offset={j / 2} stopColor={c} />)}
      </linearGradient>
      <linearGradient id="coc-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#16243A" />
        <stop offset=".3" stopColor="#0C1626" />
        <stop offset="1" stopColor="#060A12" />
      </linearGradient>
      <linearGradient id="coc-plain" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3A5A80" />
        <stop offset=".25" stopColor="#1E3456" />
        <stop offset="1" stopColor="#2A4466" />
      </linearGradient>
      <linearGradient id="coc-floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5A7AA0" />
        <stop offset=".4" stopColor="#2A4466" />
        <stop offset="1" stopColor="#0E1A2C" />
      </linearGradient>
      <linearGradient id="coc-glaze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C8DCF0" stopOpacity={0.35} />
        <stop offset=".3" stopColor="#C8DCF0" stopOpacity={0.08} />
        <stop offset="1" stopColor="#C8DCF0" stopOpacity={0.02} />
      </linearGradient>
    </defs>
  )
}

export function CocitoDepths({ n, speed }: { n: number; speed: number }) {
  const censored = useContext(Censored)
  const awake = n >= 3
  return (
    <g>
      <CocitoDefs censored={censored} />
      <Vault />
      <Layer speed={speed} factor={0.02}><Walls censored={censored} /></Layer>
      <Layer speed={speed} factor={0.04}>{GIANTS.map(([x, kind]) => <Giant key={x} x={x} kind={kind} />)}</Layer>
      {awake && <><PitSmoke n={n} /><Babel /></>}
      <Layer speed={speed} factor={0.08}>{MIST.map(([c, rx, ry], k) => <ellipse key={k} cx={c[0]} cy={c[1]} rx={rx} ry={ry} fill="url(#coc-mist)" />)}</Layer>
      <Layer speed={speed} factor={0.12}><Rim censored={censored} /></Layer>
      <Layer speed={speed} factor={0.2}><FarIce awake={awake} /></Layer>
      <Layer speed={speed} factor={0.35}><NearIce awake={awake} censored={censored} /></Layer>
      <Layer speed={speed} factor={1}>
        <Floor awake={awake} censored={censored} />
        {!STILL && WINDS.map(([y, dur, delay, len], k) => (
          <path key={k} className="purg-gust" d={`M${W} ${num(y)}q${num(-len / 2)} -3 ${num(-len)} 0`} fill="none" stroke="#D8ECFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
        ))}
      </Layer>
      {!STILL && FLAKES.map(([x, y, dur, delay, r], k) => (
        <circle key={k} className="purg-flake" cx={num(x)} cy={num(y)} r={num(r)} fill="#E8F4FF" opacity={0.7} style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
    </g>
  )
}
