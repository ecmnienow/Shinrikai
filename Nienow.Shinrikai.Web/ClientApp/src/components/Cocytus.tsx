import { useContext, type CSSProperties } from 'react'
import { add, blob, Censored, noise, num, pt, samples, STILL, type Pt } from './art'
import { Layer } from './Graveyard'
import { cracks } from './Zirnitra'

/*
 * Isca do Abadom: ele preso até o peito no gelo do Cocito, o lago congelado do fundo do inferno, como o anjo caído do
 * último canto do Inferno (XXXIV): roendo um traidor de cabeça para dentro da boca e pernas para fora, chorando sangue
 * que congela, com o vento das asas gelando o lago. No gelo, os condenados da Judeca, cobertos inteiros e vistos "como
 * palha no vidro" (XXXIV, 12), e na beira as cabeças dos de Antenora para fora, o conde Ugolino roendo a nuca do
 * arcebispo Ruggieri (XXXII-XXXIII). Diante dele, presa no gelo, a chave do poço do abismo (Ap 9:1); à esquerda, Dante
 * e Virgílio. É o próprio Dragon com a aparência gelada, parado no primeiro quadro, com isto por cima (ver Abaddon).
 * Cada golpe é uma fase:
 *  0. o gelo inteiro, o olho fechado sob a geada; as pernas do traidor esperneiam; Dante olha de trás de Virgílio;
 *  1. o gelo racha em volta dele com o vermelho por dentro e solta vapor, o olho abre em brasa, a chave esquenta, o
 *     traidor para de espernear e Dante se agarra a Virgílio;
 *  2. o gelo se parte em blocos que se erguem do peito, a água derretida empoça, a luz vermelha corre sob o gelo e
 *     acende os condenados, a chave fica em brasa e solta vapor, ele bafeja, e Virgílio põe Dante nas costas para
 *     descer pelo corpo dele, como no canto.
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
 * curvados com o rosto nos pés (XXXIV, 13-15). Cada um é uma silhueta de corpo, com braços e pernas nas juntas.
 */
const DAMNED: [number, number, number, number][] = [[70, 286, 90, 1], [168, 300, 0, 0.9], [236, 276, 180, 0.8], [432, 296, -20, 1], [598, 282, 160, 0.9], [640, 310, 70, 0.8], [120, 318, -60, 0.7], [520, 312, 10, 0.75], [300, 314, 120, 0.85], [380, 270, -150, 0.7], [470, 320, 40, 0.8], [20, 312, -30, 0.75]]
function Damned({ x, y, turn, k, lit }: { x: number; y: number; turn: number; k: number; lit: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`} opacity={lit ? 0.75 : 0.45}>
      <path d={BODY} fill={lit ? '#5A1414' : ICE_DEEP} />
      <path d={ARMS} fill="none" stroke={lit ? '#5A1414' : ICE_DEEP} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M-1 -19.6Q0 -20.4 1.4 -19.6" fill="none" stroke="#C8DCF0" strokeWidth={0.5} opacity={0.6} />
    </g>
  )
}

// Cabeças de Antenora para fora do gelo, com as lágrimas congeladas nos olhos (XXXII, 46-48); a da direita é Ugolino
// roendo a nuca de Ruggieri, que fica na frente dele, de costas.
const HEADS: [number, Grief][] = [[30, 'scream'], [96, 'chatter'], [140, 'bowed'], [236, 'scream'], [548, 'chatter'], [596, 'visor']]
function Ugolino() {
  const censored = useContext(Censored)
  return (
    <g transform={`translate(640 ${SURFACE})`}>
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
 * Dante e Virgílio na beira do gelo (base em x, sobre a superfície): Virgílio de manto claro e coroa de louro, apontando
 * para ele; Dante de lucco vermelho e capuz, atrás. Na primeira fase, Dante espia de trás do mestre; na segunda, se
 * agarra a ele; na terceira, vai nas costas de Virgílio, que se prepara para descer pelo pelo do anjo (XXXIV, 70-75).
 */
function Poets({ phase }: { phase: number }) {
  const robe = 'M-5 0L-4 -14Q-4 -19 0 -20Q4 -19 4 -14L5 0Z'
  return (
    <g transform={`translate(46 ${SURFACE})`}>
      <g>
        <path d={robe} fill="#B8B0A0" stroke="#2A2620" strokeWidth={0.5} />
        <path d="M-3 -8Q0 -9 3 -8M-3.6 -4Q0 -5 3.6 -4" fill="none" stroke="#8A8270" strokeWidth={0.5} />
        <circle cy={-22.4} r={2.6} fill="#D8C0A8" stroke="#2A2620" strokeWidth={0.4} />
        <path d="M-2.8 -23.4Q0 -26.4 2.8 -23.4" fill="none" stroke="#5A8A3A" strokeWidth={1.1} strokeDasharray="1 0.6" />
        <path d={phase === 2 ? 'M3 -16Q7 -18 8 -22' : 'M3 -16L12 -20'} fill="none" stroke="#B8B0A0" strokeWidth={1.8} strokeLinecap="round" />
      </g>
      {phase === 2 ? (
        // Dante nas costas de Virgílio, de braços no pescoço dele.
        <g transform="translate(-3 -13)">
          <path d="M-4 2L-3 -9Q-3 -13 0 -13Q3 -13 3 -9L4 2Z" fill="#8A1A14" stroke="#2A0A08" strokeWidth={0.5} />
          <circle cy={-15} r={2.3} fill="#D8B8A0" stroke="#2A0A08" strokeWidth={0.4} />
          <path d="M-2.6 -15.6Q-2 -18.6 1 -18Q3 -17 2.4 -15.6Z" fill="#A01E16" />
          <path d="M2 -9Q6 -9 6 -6" fill="none" stroke="#8A1A14" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      ) : (
        <g transform={`translate(${phase ? -6 : -11} 0)`}>
          <path d="M-4 0L-3 -13Q-3 -17 0 -18Q3 -17 3 -13L4 0Z" fill="#8A1A14" stroke="#2A0A08" strokeWidth={0.5} />
          <circle cy={-20.2} r={2.4} fill="#D8B8A0" stroke="#2A0A08" strokeWidth={0.4} />
          <path d="M-2.6 -20.8Q-2 -24 1 -23.4Q3.4 -22.4 2.6 -20.6Q4 -19 3 -17Z" fill="#A01E16" />
          <path d={phase ? 'M2 -14Q5 -14 6.4 -12' : 'M2 -14Q3 -9 2 -6'} fill="none" stroke="#8A1A14" strokeWidth={1.5} strokeLinecap="round" />
        </g>
      )}
      <ellipse cy={1} rx={14} ry={1.6} fill="#06101C" opacity={0.6} />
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
 * O traidor na boca, de cabeça para dentro (XXXIV, 61-63): quadril e pernas para fora, com o farrapo da túnica e os pés
 * descalços. Esperneia na primeira fase, mal se mexe na segunda e pende morto na terceira, pingando sangue; ao acordar
 * cai no gelo. Na versão censurada não aparece.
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
// Vento das asas: riscos de geada correndo do alto das asas para a esquerda, sobre o lago (XXXIV, 49-52).
const GUSTS = Array.from({ length: 12 }, (_, k) => [360 + noise(k + 860) * 220, 30 + noise(k + 870) * 160, 140 + noise(k + 880) * 160, 2 + noise(k + 890) * 2, noise(k + 900) * 3])
// Olho na tela (o da cabeça, passado por HEAD_FIT e pelos 24 px do corpo) e a narina.
const EYE: Pt = [211, 79]
const NOSE: Pt = [148, 87]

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
        <clipPath id="cocytus-clip"><path d={MOUND} /></clipPath>
      </defs>
      <g className="abaddon-slab">
        <path d={MOUND} fill="url(#cocytus-ice)" />
        <g clipPath="url(#cocytus-clip)">
          {DAMNED.map(([x, y, turn, k], j) => <Damned key={j} x={x} y={y} turn={turn} k={k} lit={lit} />)}
          {!censored && <path d={SEEPS} fill="none" stroke={BLOOD} strokeWidth={1.8} strokeLinecap="round" opacity={0.55} />}
          {!censored && SEEP_ENDS.map(([c, r], k) => <path key={k} d={blob(c, r, r * 0.7, 1000 + k, 0.6)} fill={BLOOD} opacity={0.4} />)}
          {SLAB_PRESSED.map(([x, y, turn, k], j) => <Pressed key={j} at={[x, y]} turn={turn} k={k} depth={lit ? 0.8 : 0.62} seed={j + 40} />)}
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
        {HEADS.map(([x, grief], k) => <Sinner key={k} x={x} y={SURFACE} grief={grief} />)}
        <Ugolino />
        <Key phase={phase} />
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
 *   única luz que chega ao poço (Inferno VIII, 67-75);
 * - as paredes do poço, com o Flegetonte, o rio de sangue fervente, descendo congelado em cascata até o lago com os
 *   violentos presos dentro (Inferno XII e XIV, 112-120: os rios do inferno terminam no Cocito);
 * - os gigantes de pé na borda, da cintura para cima, que de longe parecem torres (XXXI, 19-45);
 * - a borda do poço, com os condenados espremidos no gelo da parede, pingentes de sangue e um pendurado de cabeça
 *   para baixo dentro de um pingente;
 * - o lago: ao longe o campo de "mil rostos roxos de frio" (XXXII, 70-72), mais perto as cabeças da Caína, da Antenora
 *   e da Tolomeia, mãos arranhando para sair, pernas para fora, ossos dos que ele já roeu e Bocca degli Abati com os
 *   tufos de cabelo que Dante lhe arrancou (XXXII, 97-105);
 * - o chão sob os pés dele: o gelo da Judeca, transparente, com os rostos e as palmas colados por baixo.
 * Acordado (depois da isca), o vermelho do poço do abismo corre sob o gelo e a fumaça sobe ao longe (Ap 9:2).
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

// Silhueta de um condenado inteiro, retorcido: braços e pernas abertos, a cabeça para trás.
const BODY = 'M-3 -18Q0 -21 3 -18Q4 -14 1 -12L4 -11Q6 -4 4 2L5 14L2 22H-1L0 13L-1 4L-3 13L-4 22H-7L-5 13L-5 2Q-7 -4 -5 -11L-2 -12Q-5 -14 -3 -18Z'
const ARMS = 'M4 -10Q10 -14 13 -20M-5 -10Q-11 -6 -14 -12'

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
          <path d={BODY} fill={censored ? LIVID_DARK : '#2A0406'} />
          <path d={ARMS} fill="none" stroke={censored ? LIVID_DARK : '#2A0406'} strokeWidth={2} strokeLinecap="round" />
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
 * solto, inclinado com o braço estendido para baixo, como quando pôs Dante e Virgílio no gelo. A geada pega no
 * cabelo, na barba e nos ombros, e o hálito condensa no frio.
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
      <circle cy={38} r={3.2} fill={HANGED} />
      <ellipse cy={36.4} rx={1.1} ry={1.4} fill="#120610" />
      <path d="M-1.6 39.6h1M0.6 39.6h1" stroke="#120610" strokeWidth={0.7} strokeLinecap="round" />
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
      <path d="M-4.4 -3Q-6 -9 -2 -10.6Q-6 -12 -8 -8M4.4 -3Q6 -9 2 -10.6Q6 -12 8 -7M0 -6Q-1 -12 -3 -13M0 -6Q1 -12 3 -13.4" fill="none" stroke="#2A2030" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M-4 -3Q-4.6 -7 0 -7.4Q4.6 -7 4 -3Q4 3 2 6.6Q0 8 -2 6.6Q-4 3 -4 -3Z" fill={LIVID} />
      <path d="M-2.8 -2.6L-0.6 -2M2.8 -2.6L0.6 -2" stroke="#2A2030" strokeWidth={0.5} strokeLinecap="round" />
      <ellipse cx={-1.6} cy={-1} rx={0.9} ry={1.3} fill="#0A0610" />
      <ellipse cx={1.6} cy={-1} rx={0.9} ry={1.3} fill="#0A0610" />
      <ellipse cy={3.6} rx={1.4} ry={2.6} fill="#0A0610" />
      <path d="M-0.9 1.4h1.8M-0.8 5.8h1.6" stroke="#C8C0B0" strokeWidth={0.4} strokeDasharray="0.4 0.3" />
      <path d="M-3.6 -3.6Q0 -5.4 3.6 -3.6" fill="none" stroke={FROST_WHITE} strokeWidth={0.4} opacity={0.6} />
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
    heads: xs.map((x, k) => ring(at(x, k), r, r * 1.1)).join(''),
    collars: xs.map((x, k) => { const [hx, hy] = at(x, k); return `M${num(hx - r * 1.7)} ${num(hy + r)}q${num(r * 1.7)} ${num(-r * 0.9)} ${num(r * 3.4)} 0` }).join(''),
    mouths: r > 2 ? xs.map((x, k) => ring(add(at(x, k), [0, r * 0.35]), r * 0.22, r * 0.34)).join('') : '',
    hair: xs.map((x, k) => { const [hx, hy] = at(x, k); return `M${num(hx - r)} ${num(hy - r * 0.1)}a${num(r)} ${num(r * 1.1)} 0 0 1 ${num(2 * r)} 0q${num(-r)} ${num(-r * 0.5)} ${num(-2 * r)} 0Z` }).join(''),
    eyes: r > 2.4 ? xs.map((x, k) => { const [hx, hy] = at(x, k); return `M${num(hx - r * 0.45)} ${num(hy - r * 0.25)}h${num(r * 0.3)}M${num(hx + r * 0.15)} ${num(hy - r * 0.25)}h${num(r * 0.3)}` }).join('') : '',
    r,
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
      {FIELD.map(({ heads, collars, mouths, hair, eyes, r }, j) => (
        <g key={j} opacity={0.55 + j * 0.06}>
          <path d={heads} fill={j < 3 ? LIVID_DARK : LIVID} />
          <path d={hair} fill="#1A1420" />
          {mouths && <path d={mouths} fill="#120610" />}
          {eyes && <path d={eyes} stroke="#120610" strokeWidth={num(r * 0.28)} strokeLinecap="round" />}
          <path d={collars} fill="none" stroke={FROST_WHITE} strokeWidth={num(Math.max(0.4, r * 0.35))} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}
      {SERACS.map(({ d, lit, x, h, w }, k) => (
        <g key={k}>
          <path d={d} fill="#2E4A6E" stroke="#8AAAD0" strokeWidth={0.6} />
          <path d={lit} fill="#6A8AB0" opacity={0.5} />
          {k % 2 === 0 && (
            <g transform={`translate(${x} ${num(254 - h * 0.4)}) rotate(${k * 40 - 30}) scale(${num(w / 30)})`} opacity={0.5}>
              <path d={BODY} fill={LIVID_DARK} />
              <path d={ARMS} fill="none" stroke={LIVID_DARK} strokeWidth={2} strokeLinecap="round" />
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
 * de frente, gritando ou batendo os dentes "em nota de cegonha" (XXXII, 36); na Tolomeia, de rosto virado para o
 * alto, com as lágrimas congeladas tapando os olhos como uma viseira de cristal (XXXIII, 94-99).
 */
type Grief = 'bowed' | 'scream' | 'chatter' | 'visor'
const SINNER_SKULL = 'M-4.4 -1Q-5.4 -6 -4.6 -9Q-3 -12.4 0 -12.4Q3 -12.4 4.6 -9Q5.4 -6 4.4 -1Q2 1 0 1Q-2 1 -4.4 -1Z'
const SINNER_HAIR = 'M-4.8 -6Q-5.6 -11 -2 -12.8Q2 -14 4.8 -10.8Q5.6 -8 4.8 -6L4 -8.6L3 -7.2L2.4 -9.6L1 -8.4L0 -10.2L-1.2 -8.6L-2.4 -9.8L-3 -7.8L-4 -8.8Z'
// A gola de gelo quebrado onde o pescoço some no lago.
const ICE_COLLAR = 'M-8 1L-6.4 -2L-5 0.2L-3.6 -2.8L-2 -0.2L0 -1.6L2 0L3.6 -2.6L5 0.2L6.4 -1.8L8 1Z'
const NEAR_HEADS: [number, number, Grief][] = [[24, 268, 'bowed'], [70, 284, 'scream'], [150, 262, 'visor'], [214, 290, 'chatter'], [276, 270, 'bowed'], [352, 286, 'scream'], [416, 266, 'visor'], [488, 288, 'chatter'], [534, 264, 'scream'], [612, 276, 'visor'], [660, 292, 'bowed']]

function Sinner({ x, y, grief }: { x: number; y: number; grief: Grief }) {
  const tilt = { bowed: 30, scream: 0, chatter: 0, visor: -34 }[grief]
  return (
    <g transform={`translate(${x} ${y}) scale(1.35)`}>
      <g transform={`rotate(${tilt} 0 -2)`}>
        <path d={SINNER_SKULL} fill={LIVID} stroke="#2A2030" strokeWidth={0.4} />
        <path d="M-3.4 -4Q-2.6 -2.4 -1.6 -2.2M3.4 -4Q2.6 -2.4 1.6 -2.2" fill="none" stroke={LIVID_DARK} strokeWidth={0.5} />
        <path d={SINNER_HAIR} fill="#1E1824" />
        <path d="M-3.6 -11.4l0.4 1M-1 -12.6l0.2 1.2M1.6 -12.4l-0.2 1.2M3.8 -10.8l-0.6 1" stroke={FROST_WHITE} strokeWidth={0.5} strokeLinecap="round" />
        <path d="M-3.2 -7.8L-0.8 -7.1M3.2 -7.8L0.8 -7.1" stroke="#1E1824" strokeWidth={0.6} strokeLinecap="round" />
        {grief === 'visor' ? (
          <path d="M-3.6 -7.4Q0 -8.6 3.6 -7.4L3.2 -5.2Q0 -4.4 -3.2 -5.2Z" fill="#D8ECFF" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.9} />
        ) : (
          <g>
            <ellipse cx={-1.7} cy={-6.4} rx={0.9} ry={1} fill="#0A0610" />
            <ellipse cx={1.7} cy={-6.4} rx={0.9} ry={1} fill="#0A0610" />
            <path d="M-1.7 -5.4v2M1.7 -5.4v1.6" stroke={FROST_WHITE} strokeWidth={0.5} strokeLinecap="round" />
          </g>
        )}
        {grief === 'scream' && (
          <g>
            <ellipse cy={-2.6} rx={1.4} ry={2.2} fill="#0A0610" />
            <path d="M-0.9 -4.4h1.8M-0.9 -0.8h1.8" stroke="#C8C0B0" strokeWidth={0.4} strokeDasharray="0.4 0.3" />
          </g>
        )}
        {grief === 'chatter' && (
          <g className={STILL ? undefined : 'coc-chatter'}>
            <path d="M-1.8 -3.4h3.6v1.2h-3.6Z" fill="#0A0610" />
            <path d="M-1.4 -3.4v1.2M-0.4 -3.4v1.2M0.6 -3.4v1.2M1.4 -3.4v1.2" stroke="#E8E0D0" strokeWidth={0.4} />
          </g>
        )}
        {grief === 'bowed' && <path d="M-1.2 -3.2q1.2 0.6 2.4 0" fill="none" stroke="#0A0610" strokeWidth={0.5} />}
      </g>
      <path d={ICE_COLLAR} fill={FROST_WHITE} opacity={0.9} />
      <path d="M-7 1.6Q0 0 7 1.6" stroke="#4A6A90" strokeWidth={0.6} opacity={0.6} />
    </g>
  )
}

// Mãos para fora do gelo, arranhando o ar: base, giro e tamanho.
const HANDS: [number, number, number, number][] = [[110, 276, -14, 1], [250, 280, 10, 0.9], [386, 274, -6, 1.1], [574, 282, 16, 0.9], [640, 270, -20, 0.8]]
function Hand({ x, y, turn, k }: { x: number; y: number; turn: number; k: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
      <path d="M-2 0L-1.6 -11Q0 -12.4 1.6 -11L2 0Z" fill={LIVID} stroke="#2A2030" strokeWidth={0.4} />
      <path d="M-2.4 -11Q-3 -14 -1.6 -15.4Q0 -16 1.8 -15.2Q3 -13.6 2.4 -11Z" fill={LIVID} />
      <path d="M-1.8 -15L-3.6 -19.2L-4.6 -18.6M-0.6 -15.6L-1 -20.6L-2 -21M0.6 -15.6L1.2 -20.4L0.4 -21.4M1.8 -15L3.4 -18.6L2.8 -19.8M2.4 -12.4L4.6 -13.4L5 -14.6" fill="none" stroke={LIVID} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-1.6 -6Q0 -6.8 1.6 -6M-1.4 -9Q0 -9.6 1.4 -9" stroke={FROST_WHITE} strokeWidth={0.5} opacity={0.7} />
      <path d="M-6 0.6Q0 -1.6 6 0.6" stroke={FROST_WHITE} strokeWidth={1.2} strokeLinecap="round" />
    </g>
  )
}

// Pernas para fora do gelo, de cabeça para baixo (XXXIV, 15), com os pés roxos.
const LEGS_OUT: Pt[] = [[132, 290], [312, 262], [450, 294], [544, 272]]
function Legs({ at: [x, y] }: { at: Pt }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-3 0L-4 -13L-6.4 -15M3 0L4.4 -12L7.4 -14" fill="none" stroke={LIVID} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-6.4 -15l-2 -0.6M7.4 -14l2 -0.4" stroke={LIVID_DARK} strokeWidth={1.6} strokeLinecap="round" />
      <path d="M-4.6 -9h1.6M3.4 -8h1.8" stroke={FROST_WHITE} strokeWidth={0.6} />
      <path d="M-8 0.6Q0 -1.6 8 0.6" stroke={FROST_WHITE} strokeWidth={1.2} strokeLinecap="round" />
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
 * Em Caína, os dois irmãos que se mataram, presos no gelo tão juntos que os cabelos se misturam, batendo as cabeças
 * um no outro como bodes (Inferno XXXII, 41-51).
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
 * Bocca degli Abati, o traidor de Montaperti, que se recusou a dizer o nome: Dante o pegou pelos cabelos e arrancou
 * mais de um tufo, e ele latia de olhos baixos (Inferno XXXII, 97-105). Os tufos ficam no gelo, ao lado.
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
      {HANDS.map(([x, y, turn, k], j) => <Hand key={j} x={x} y={y} turn={turn} k={k} />)}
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
// Os da Judeca, inteiros e retorcidos mais fundo, "como palha no vidro" (XXXIV, 12).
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
          <path d={BODY} fill={awake ? '#4A0A0A' : '#1A2C48'} />
          <path d={ARMS} fill="none" stroke={awake ? '#4A0A0A' : '#1A2C48'} strokeWidth={2} strokeLinecap="round" />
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

// O vento gelado das asas (XXXIV, 46-52): rajadas varrendo o gelo da direita para a esquerda, com o pó de neve.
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
 * Nemrod gritando do alto da borda, desperto, as palavras sem sentido da torre de Babel (Inferno XXXI, 67): só
 * quando ele já está solto.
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
