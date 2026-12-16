import { useContext, type CSSProperties, type ReactNode } from 'react'
import { blob, Censored, noise, num, pt, samples, STILL, type Pt } from './art'
import { CocitoDepths } from './Cocytus'
import { Layer } from './Graveyard'

/**
 * O caminho de Dante, por onde o Abadom sobe do inferno ao céu (ver Abaddon): o degrau de dano escolhe o trecho, que
 * entra aos poucos (purg-in) sobre o anterior, e as camadas correm em parallax (Layer) na velocidade dos pés.
 * - Cocito (até a burella, desenhado em Cocytus): o lago gelado no fundo do poço, com os gigantes de pé na borda como torres (Inferno XXXI),
 *   o vento das asas e, desperto, a fumaça do poço do abismo subindo "como de uma grande fornalha" (Ap 9:2).
 * - Natural burella: a gruta escura por onde Dante e Virgílio sobem, com o córrego descendo pela pedra e, no último
 *   degrau, as estrelas no buraco redondo da saída ("e quindi uscimmo a riveder le stelle", Inferno XXXIV, 139).
 * - Praia: o céu de safira oriental com a Via Láctea, Vênus velando os Peixes e as quatro estrelas, o monte com as
 *   cornijas e a floresta no cume, a nau afundada de Ulisses, o mar em cristas, os juncos, o orvalho, Catão e Virgílio
 *   lavando o rosto de Dante (Purgatório I) e, no segundo degrau, o sol, o barco do anjo, de asas por vela, trazendo as
 *   almas, o rebanho dos excomungados e Manfredo com as feridas (Purgatório II e III).
 * - Porta: os três degraus (mármore branco, pedra roxa rachada, pórfiro vermelho), o anjo de veste cor de cinza com a
 *   espada que escreve os sete P na testa de Dante e as duas chaves, de ouro e de prata, a porta de bronze entreaberta na
 *   fenda do paredão, com o canto saindo, e Lúcia subindo de volta ao céu (Purgatório IX).
 * - Cornijas: uma por degrau, cada uma com o castigo do seu pecado (Purgatório X a XXVII): os relevos de mármore e as
 *   almas curvadas sob as pedras, as de cilício encostadas na pedra lívida, a fumaça da ira, a corrida da preguiça sob
 *   a lua, as almas de bruços da avareza e o tremor do monte, a árvore da gula com a água caindo nela, e o muro de fogo.
 * - Paraíso Terrestre: a floresta divina, o Lete e depois o Eunoé, Matelda colhendo flores e, a cada degrau, mais da
 *   procissão (Purgatório XXIX a XXXII): os sete candelabros pintando o céu, os anciãos, o grifo com o carro, a chuva
 *   de flores dos anjos e a árvore que volta a florir.
 * - Subida: as esferas, a lua como uma pérola (Paraíso II) e o monte lá embaixo, entre as nuvens.
 * - Empíreo (derrota): a rosa branca dos bem-aventurados, os anjos indo e vindo como abelhas, de rosto de chama e asas
 *   de ouro (Paraíso XXXI), e o ponto de luz com os nove círculos de anjos (Paraíso XXVIII).
 */
export const PATH = { burella: 7, shore: 10, gate: 12, terraces: 13, fire: 19, eden: 20, ascent: 27, empyrean: 28 }
type Region = 'cocito' | 'burella' | 'shore' | 'gate' | 'terrace' | 'eden' | 'ascent' | 'empyrean'
const regionOf = (n: number): Region => (n < PATH.burella ? 'cocito' : n < PATH.shore ? 'burella' : n < PATH.gate ? 'shore' : n === PATH.gate ? 'gate' : n < PATH.eden ? 'terrace' : n < PATH.ascent ? 'eden' : n === PATH.ascent ? 'ascent' : 'empyrean')

const W = 680
const H = 330
const vars = (v: Record<string, string | number>) => v as CSSProperties

// Estrelas: posição, raio e brilho fixos pelo ruído; as twinkle piscam.
function Stars({ count, top = 0, bottom = 180, seed, twinkle = 6, fill = '#E8ECFF' }: { count: number; top?: number; bottom?: number; seed: number; twinkle?: number; fill?: string }) {
  return (
    <g>
      {samples(count - 1).map((u, k) => (
        <circle key={k} cx={num(u * W + noise(seed + k) * 12)} cy={num(top + noise(seed + k + 300) * (bottom - top))} r={num(0.4 + noise(seed + k + 600) * 0.8)} fill={fill} opacity={num(0.3 + noise(seed + k + 900) * 0.6)}>
          {!STILL && k % Math.max(1, Math.round(count / twinkle)) === 0 && <animate attributeName="opacity" values="0.8;0.15;0.8" dur={`${num(2 + noise(seed + k + 1200) * 2)}s`} repeatCount="indefinite" />}
        </circle>
      ))}
    </g>
  )
}

// Figurinha de alma (base em x, y, altura h), de túnica: em pé, curvada (bend, graus) ou sentada.
function Soul({ x, y, h = 16, bend = 0, fill = '#C8C0B0', seated = false, children }: { x: number | string; y: number; h?: number; bend?: number; fill?: string; seated?: boolean; children?: ReactNode }) {
  const k = h / 16
  return (
    <g transform={`translate(${x} ${y}) scale(${num(k)})`}>
      <g transform={`rotate(${bend} 0 ${seated ? -6 : -8})`}>
        <path d={seated ? 'M-4 0L-4 -8Q-4 -12 0 -12Q4 -12 4 -8L6 -4L10 -3L10 0Z' : 'M-3.6 0L-3 -10Q-3 -13 0 -13Q3 -13 3 -10L3.6 0Z'} fill={fill} stroke="#2A2620" strokeWidth={0.4} />
        <circle cy={seated ? -14 : -15} r={2.2} fill="#D8C4B0" stroke="#2A2620" strokeWidth={0.35} />
        {children}
      </g>
    </g>
  )
}

// Casella cantando na praia para as almas recém-chegadas, que param para ouvir (Purgatório II, 106-117).
function Casella() {
  return (
    <g>
      <Soul x={110} y={SEA + 64} h={14} fill="#D8C8A8">
        <path d="M2 -14q4 -2 6 0M3 -12q4 0 6 2" fill="none" stroke="#F8F0E0" strokeWidth={0.5} />
      </Soul>
      {!STILL && <text className="purg-gloria" x={60} y={SEA + 34} fill="#FFF4E0" fontSize={8} fontStyle="italic" fontFamily="serif">Amor che ne la mente mi ragiona</text>}
    </g>
  )
}

/*
 * Maria no alto da rosa, com o anjo Gabriel diante dela de asas abertas cantando "Ave, Maria, gratia plena" (Paraíso
 * XXXII, 94-96).
 */
function Gabriel() {
  return (
    <g>
      <Soul x={400} y={196} h={14} fill="#5A7AC8">
        <circle cy={-16} r={5} fill="url(#purg-star)" opacity={0.8} />
      </Soul>
      <g transform="translate(424 196)">
        <path d="M0 0Q-2 -10 0 -12Q2 -10 4 0Z" fill="#FFFFFF" />
        <path d="M0 -8Q-10 -20 -12 -8Q-6 -10 0 -6ZM4 -8Q14 -20 16 -8Q10 -10 4 -6Z" fill="#FFF8E0" stroke="#D8C8A0" strokeWidth={0.3} />
        <circle cx={2} cy={-14} r={2} fill="#F8E8D0" />
      </g>
      {!STILL && <text className="purg-gloria" x={430} y={170} fill="#C89A30" fontSize={7} fontStyle="italic" fontFamily="serif">Ave, Maria, gratia plena</text>}
    </g>
  )
}

// São Bernardo, de velho, apontando para Maria no alto da rosa (Paraíso XXXI, 58-63 e 112-117).
function Bernard() {
  return (
    <g>
      <Soul x={300} y={250} h={18} fill="#F4F0E4">
        <path d="M-1.6 -12Q0 -7 1.6 -12" fill="#FFFFFF" />
      </Soul>
      <path d="M304 240L330 196" stroke="#F4F0E4" strokeWidth={1.2} strokeLinecap="round" />
      <path d="M330 196L400 156" stroke="#FFF4D0" strokeWidth={0.5} strokeDasharray="2 3" opacity={0.6} />
    </g>
  )
}

// A águia que as mesmas luzes formam depois, a partir do M de TERRAM (Paraíso XVIII, 97-108).
const EAGLE_LIGHTS: Pt[] = [[200, 110], [190, 104], [178, 100], [166, 104], [210, 104], [222, 100], [234, 104], [200, 100], [200, 92], [196, 118], [204, 118], [200, 124]]

/* ------------------------------------------------------------------ Natural burella ------------------------------------------------------------------ */

/*
 * A natural burella (Inferno XXXIV, 85-139): o corredor de pedra que sobe do centro da Terra ao outro hemisfério, "de
 * chão ruim e pouca luz". É o caminho da própria queda dele: a terra fugiu quando ele caiu do céu e abriu este vão
 * (XXXIV, 121-126), e a pedra guarda o rastro, com os sulcos das garras e, presas na rocha, penas de pedra das asas que
 * ele tinha. O riacho que desce gastando a pedra é o caminho da subida, e no alto, pelo buraco redondo, aparecem as
 * estrelas. A rocha é feita de blocos com a borda acesa pelo lado de onde vem a luz. Por degrau (out):
 *  0. escuro, só o último vermelho do inferno lá embaixo acendendo as bordas de baixo; os poetas no pé da subida;
 *  1. a luz fria entra pelo buraco e acende as bordas de cima, a poeira e os morcegos que fogem; os poetas no meio;
 *  2. o céu estrelado no buraco, com o mar e o monte ao longe, raízes e musgo na borda, as penas acesas e os poetas
 *     na saída, contra as estrelas.
 */
const HOLE: Pt = [112, 66]
const HOLE_PATH = blob(HOLE, 44, 36, 3300, 0.22)
// Os blocos da parede do fundo e os da frente, cada um com a borda acesa (centro, raios, semente).
const BACK_ROCKS = Array.from({ length: 22 }, (_, k): [Pt, number, number, number] => [[(k % 11) * 66 + noise(k + 3200) * 40, 40 + Math.floor(k / 11) * 120 + noise(k + 3205) * 80], 34 + noise(k + 3210) * 30, 26 + noise(k + 3215) * 24, 3220 + k])
const MID_ROCKS: [Pt, number, number, number][] = [[[30, 160], 40, 60, 3250], [[230, 170], 36, 44, 3251], [[370, 120], 30, 40, 3252], [[520, 200], 44, 50, 3253], [[650, 110], 34, 54, 3254]]
// Os sulcos das garras dele na queda, de quatro em quatro, numa face de pedra (origem, giro).
const GOUGES: [Pt, number][] = [[[218, 142], 24], [[512, 174], 18]]
// Penas de pedra presas na rocha, em relevo: posição, giro, tamanho.
const STONE_FEATHERS: [number, number, number, number][] = [[28, 196, -24, 1], [372, 110, 16, 0.8], [660, 120, -8, 0.9]]
const FEATHER_VANE = 'M0 0Q8 -14 7 -36Q5 -52 1 -62Q-1 -54 -4 -44Q-8 -24 0 0Z'
const FEATHER_BARBS = samples(12).slice(1, -1).map((v) => `M${num(v * 0.6)} ${num(-v * 60)}l${num(6 * Math.sin(v * Math.PI) + 0.8)} ${num(-4 - v * 3)}M${num(v * 0.6)} ${num(-v * 60)}l${num(-4 * Math.sin(v * Math.PI) - 0.6)} ${num(-3 - v * 3)}`).join('')

// A subida: lajes de pedra em degraus do chão até a borda do buraco, e em quais delas os poetas estão.
const STEPS: [Pt, number][] = [[[16, 292], 26], [[44, 270], 22], [[30, 246], 20], [[60, 226], 22], [[46, 202], 18], [[74, 182], 20], [[62, 158], 18], [[88, 140], 20], [[78, 118], 18], [[100, 102], 22]]
const POETS_ON = [[1, 0], [5, 4], [9, 9]]
// O esporão de rocha em que os degraus foram gastos, do chão até a borda do buraco.
const RAMP = `M0 304L0 ${STEPS[0][0][1]}${STEPS.map(([[x, y], w]) => `L${x - w / 2 - 6} ${y}`).join('')}L${STEPS[9][0][0] + 18} ${STEPS[9][0][1] - 2}${STEPS.slice().reverse().map(([[x, y], w]) => `L${x + w / 2 + 10} ${y + 10}`).join('')}L60 304Z`
// O riacho: sai do buraco, desce em quedas pela pedra ao lado dos degraus e corre pelo chão.
const STREAM = 'M136 96Q150 118 140 140Q130 160 148 182Q164 202 146 226Q130 248 154 270Q168 288 160 304'
const FALLS: Pt[] = [[140, 140], [148, 182], [146, 226], [154, 270]]

// Colunas onde a estalactite encontrou a estalagmite (x, largura) e as estalactites do teto (x, comprimento, largura).
const PILLARS = [[292, 26], [586, 22]]
const pillarPath = (x: number, w: number) => `M${x - w * 1.6} 0Q${x - w * 0.5} 60 ${x - w * 0.7} 120Q${x - w * 1.1} 150 ${x - w * 0.6} 190Q${x - w * 0.4} 250 ${x - w * 1.4} 302H${x + w * 1.4}Q${x + w * 0.5} 250 ${x + w * 0.7} 190Q${x + w * 1.1} 150 ${x + w * 0.6} 120Q${x + w * 0.5} 60 ${x + w * 1.6} 0Z`
const STALACTITES = samples(20).map((u, k): [number, number, number] => [u * W + (noise(k + 3240) - 0.5) * 20, 14 + noise(k + 3245) ** 1.5 * 60, 5 + noise(k + 3250) * 7])
const STALAGMITES = [[200, 30, 9], [350, 20, 7], [470, 26, 8], [640, 34, 10]] as [number, number, number][]
const DRIPS = STALACTITES.filter((_, k) => k % 2 === 0).map(([x, len], k) => [x, len + 2, 1.4 + noise(k + 3370) * 1.2, noise(k + 3380) * 3])
// Morcegos fugindo para a saída (as asas dele eram assim, XXXIV, 49): partida, caminho, duração e adiantamento.
const BATS = Array.from({ length: 8 }, (_, k) => [300 + noise(k + 3500) * 340, 120 + noise(k + 3510) * 120, -(220 + noise(k + 3520) * 300), -(80 + noise(k + 3530) * 120), 3 + noise(k + 3540) * 3, noise(k + 3550) * 6])
const MOTES = Array.from({ length: 30 }, (_, k): [number, number, number, number] => [HOLE[0] + 10 + noise(k + 3560) * 220, HOLE[1] + 30 + noise(k + 3570) * 240, (noise(k + 3580) - 0.5) * 8, 3 + noise(k + 3590) * 4])

// O chão ruim: pedra quebrada, poças que refletem a saída, o riacho e a cortina do teto em primeiro plano.
const GROUND_TOP = `M0 300${samples(40).slice(1).map((u, k) => `L${num(u * W)} ${num(298 + noise(k + 3330) * 6)}`).join('')}`
const GROUND = `${GROUND_TOP}L${W} ${H}H0Z`
const BOULDERS = Array.from({ length: 14 }, (_, k): [Pt, number, number] => [[noise(k + 3600) * W, 302 + noise(k + 3610) * 10], 8 + noise(k + 3620) * 14, 5 + noise(k + 3630) * 5])
const PEBBLES = Array.from({ length: 30 }, (_, k): [Pt, number] => [[noise(k + 3640) * W, 308 + noise(k + 3650) * 20], 1 + noise(k + 3660) * 2])
const PUDDLES: [Pt, number][] = [[[200, 314], 22], [[400, 322], 30], [[560, 314], 26]]
const BROOK = `M160 304Q260 312 340 320Q510 326 ${W} 316`
const CURTAIN = `M0 0H${W}V8${samples(34).reverse().map((u, k) => `L${num(u * W)} ${num(6 + noise(k + 3680) * 18)}`).join('')}Z`

// Um bloco de pedra com a borda acesa: a luz por baixo dele, deslocada para o lado da luz, e o corpo por cima.
function Rock({ c, rx, ry, seed, fill, rim, dir }: { c: Pt; rx: number; ry: number; seed: number; fill: string; rim: string; dir: number }) {
  const d = blob(c, rx, ry, seed, 0.35)
  return (
    <g>
      <path d={d} fill={rim} />
      <path d={d} fill={fill} transform={`translate(${2 * dir} ${2 * dir})`} />
      <path d={blob([c[0] + rx * 0.2 * dir, c[1] + ry * 0.25 * dir], rx * 0.6, ry * 0.5, seed + 50, 0.4)} fill="#000000" opacity={0.25} />
    </g>
  )
}

function Climbers({ out }: { out: number }) {
  const [[vx, vy], [dx, dy]] = POETS_ON[out].map((k) => STEPS[k][0])
  const dark = out === 2
  return (
    <g>
      <Soul x={vx + 4} y={vy - 3} h={15} bend={dark ? 0 : -16} fill={dark ? '#05040A' : '#4A4A5A'}>
        {!dark && <path d="M-2 -16.6Q0 -18.4 2 -16.6" fill="none" stroke="#5A8A3A" strokeWidth={0.8} />}
      </Soul>
      <Soul x={dx - 6} y={dy - 3} h={14} bend={dark ? 4 : -22} fill={dark ? '#05040A' : '#9A2A24'}>
        <path d={dark ? 'M3 -12L7 -18' : 'M3 -10Q7 -12 9 -14'} fill="none" stroke={dark ? '#05040A' : '#9A2A24'} strokeWidth={1.4} strokeLinecap="round" />
      </Soul>
    </g>
  )
}

function Bat({ x, y, dx, dy, dur, delay }: { x: number; y: number; dx: number; dy: number; dur: number; delay: number }) {
  return (
    <g className="purg-bat" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })}>
      <g transform={`translate(${num(x)} ${num(y)})`}>
        <path className="purg-flap" d="M0 0Q-3 -3 -6 -2Q-5 0 -8 1Q-4 1 -2 2Q-1 0 0 1Q1 0 2 2Q4 1 8 1Q5 0 6 -2Q3 -3 0 0Z" fill="#05040A" />
        <ellipse cy={0.8} rx={1.2} ry={1.6} fill="#05040A" />
      </g>
    </g>
  )
}

// O que se vê pelo buraco no último degrau: o céu do outro hemisfério, as quatro estrelas, e o mar com o monte ao longe.
function Outside() {
  return (
    <g clipPath="url(#purg-hole)">
      <rect x={HOLE[0] - 50} y={HOLE[1] - 40} width={100} height={80} fill="url(#purg-sky-shore-night)" />
      <Stars count={30} top={HOLE[1] - 36} bottom={HOLE[1] + 16} seed={3310} twinkle={8} />
      {[[100, 46], [108, 40], [116, 48], [107, 54]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.1} fill="#FFFFFF" />)}
      <circle cx={108} cy={48} r={12} fill="url(#purg-star)" opacity={0.5} />
      <path d={`M${HOLE[0] - 50} ${HOLE[1] + 18}H${HOLE[0] + 50}V${HOLE[1] + 40}H${HOLE[0] - 50}Z`} fill="#0E1838" />
      <path d={`M128 ${HOLE[1] + 18}L138 ${HOLE[1] + 4}L146 ${HOLE[1] + 18}Z`} fill="#1A2048" />
      <path d={`M${HOLE[0] - 40} ${HOLE[1] + 22}h20M${HOLE[0] - 10} ${HOLE[1] + 26}h24M${HOLE[0] + 4} ${HOLE[1] + 21}h14`} stroke="#8A9AD0" strokeWidth={0.6} opacity={0.6} />
    </g>
  )
}

function Burella({ n, speed }: { n: number; speed: number }) {
  const out = n - PATH.burella
  const lit = out > 0
  const dir = lit ? 1 : -1
  const rim = ['#3A1410', '#3A4660', '#4A5A80'][out]
  return (
    <g>
      <rect width={W} height={H} fill="url(#purg-burella)" />
      <ellipse cx={540} cy={350} rx={340} ry={90} fill="url(#purg-hellglow)" opacity={[0.8, 0.35, 0.12][out]} />
      <Layer speed={speed} factor={0.06}>
        {BACK_ROCKS.map(([c, rx, ry, seed], k) => <Rock key={k} c={c} rx={rx} ry={ry} seed={seed} fill={k % 2 ? '#0E0C12' : '#121016'} rim={rim} dir={dir} />)}
        {/* A saída: a boca de pedra em camadas e, dentro, o escuro, a madrugada ou as estrelas. */}
        <path d={blob(HOLE, 60, 50, 3301, 0.3)} fill="#08070C" />
        <path d={blob(HOLE, 52, 43, 3302, 0.25)} fill="#1E1A24" />
        <path d={HOLE_PATH} fill={['#04050A', '#1A2A4C', '#0A1638'][out]} stroke={lit ? '#8A9ABA' : '#2A2630'} strokeWidth={1.6} />
        {out === 2 && <Outside />}
        {out === 2 && (
          <g>
            <path d="M80 40Q74 58 78 84M90 32Q86 46 92 60M134 32Q140 50 132 72M146 44Q152 58 148 80M104 28Q100 36 106 44" fill="none" stroke="#2A1E14" strokeWidth={1} strokeLinecap="round" />
            {[[74, 48], [140, 36], [152, 66], [80, 86], [120, 30]].map(([x, y], k) => <path key={k} d={blob([x, y], 7, 3, 3320 + k, 0.6)} fill="#2A4A2A" opacity={0.85} />)}
          </g>
        )}
        {lit && <ellipse cx={HOLE[0]} cy={HOLE[1]} rx={90} ry={72} fill="url(#purg-holelight)" opacity={out === 2 ? 0.8 : 0.5} />}
      </Layer>
      <Layer speed={speed} factor={0.18}>
        {MID_ROCKS.map(([c, rx, ry, seed], k) => <Rock key={k} c={c} rx={rx} ry={ry} seed={seed} fill="#16131A" rim={rim} dir={dir} />)}
        {/* Os sulcos das garras: quatro talhos fundos, com a beira de baixo acesa. */}
        {GOUGES.map(([[x, y], turn], s) => (
          <g key={s} transform={`translate(${x} ${y}) rotate(${turn})`}>
            {[0, 1, 2, 3].map((k) => (
              <g key={k}>
                <path d={`M${k * 9} 0Q${k * 9 + 3} 24 ${k * 9 - 1} 54`} fill="none" stroke="#020104" strokeWidth={5 - Math.abs(k - 1.5)} strokeLinecap="round" />
                <path d={`M${k * 9 + 2.4} 4Q${k * 9 + 5} 26 ${k * 9 + 1.4} 52`} fill="none" stroke={rim} strokeWidth={0.9} />
              </g>
            ))}
          </g>
        ))}
        {STONE_FEATHERS.map(([x, y, turn, k], j) => (
          <g key={j} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
            <path d={FEATHER_VANE} fill="#000000" opacity={0.5} transform="translate(2 2)" />
            <path d={FEATHER_VANE} fill={lit ? '#3A3848' : '#1E1C24'} stroke={lit ? '#D8C890' : '#3A3440'} strokeWidth={0.7} strokeOpacity={0.3 + out * 0.3} />
            <path d={`M0 0Q1 -30 1 -62${FEATHER_BARBS}`} fill="none" stroke={lit ? '#B8A878' : '#3A3440'} strokeWidth={0.5} opacity={0.5 + out * 0.2} />
            {out === 2 && <path className={STILL ? undefined : 'purg-twinkle'} d={FEATHER_VANE} fill="#FFF4C8" opacity={0.18} />}
          </g>
        ))}
      </Layer>
      <Layer speed={speed} factor={0.3}>
        {/* A subida: lajes em degraus com o alto aceso, o riacho em quedas ao lado e os poetas subindo. */}
        <path d={STREAM} fill="none" stroke="#05060A" strokeWidth={12} strokeLinecap="round" />
        <path d={STREAM} fill="none" stroke="#1A2838" strokeWidth={7} strokeLinecap="round" />
        <path d={STREAM} fill="none" stroke="#4A6A90" strokeWidth={3} strokeLinecap="round" opacity={0.5 + out * 0.15} />
        <path className={STILL ? undefined : 'purg-flow'} d={STREAM} fill="none" stroke="#C8E0F8" strokeWidth={0.9} strokeDasharray="14 10" strokeLinecap="round" opacity={0.4 + out * 0.2} />
        {FALLS.map(([x, y], k) => <path key={k} d={`M${x - 4} ${y + 2}q2 -2 4 0t4 0`} fill="none" stroke="#E8F4FF" strokeWidth={0.6} opacity={0.5} />)}
        <path d={RAMP} fill="#121016" />
        <path d={RAMP} fill="none" stroke={rim} strokeWidth={1} opacity={0.6} transform={`translate(${-1.4 * dir} ${-1.4 * dir})`} />
        {STEPS.map(([[x, y], w], k) => (
          <g key={k}>
            <path d={`M${x - w / 2} ${y}L${x - w / 2 + 3} ${y - 4}H${x + w / 2 - 2}L${x + w / 2} ${y}L${x + w / 2 - 2} ${y + 14}H${x - w / 2 + 2}Z`} fill="#1A161E" />
            <path d={`M${x - w / 2 + 3} ${y - 4}H${x + w / 2 - 2}`} stroke={rim} strokeWidth={1.4} opacity={0.9} />
            <path d={`M${x - w / 2 + 4} ${y + 3}l3 6M${x + 2} ${y + 2}l-2 7`} stroke="#000000" strokeWidth={0.5} opacity={0.5} />
          </g>
        ))}
        <Climbers out={out} />
        {PILLARS.map(([x, w], k) => (
          <g key={k}>
            <path d={pillarPath(x, w)} fill="#14111A" />
            <path d={pillarPath(x, w)} fill="none" stroke={rim} strokeWidth={1.4} transform={`translate(${-1.6 * dir} 0)`} opacity={0.8} />
            <path d={`M${x + w * 0.2} 10Q${x + w * 0.5} 120 ${x + w * 0.3} 190Q${x + w * 0.1} 250 ${x + w * 0.6} 300`} fill="none" stroke="#000000" strokeWidth={w * 0.6} opacity={0.3} />
            {[60, 140, 220].map((y) => <path key={y} d={`M${x - w * 0.8} ${y}q${w * 0.8} 6 ${w * 1.6} 0`} fill="none" stroke="#000000" strokeWidth={1} opacity={0.4} />)}
          </g>
        ))}
        {STALACTITES.map(([x, len, w], k) => (
          <g key={k}>
            <path d={`M${num(x - w)} 0Q${num(x - w * 0.4)} ${num(len * 0.6)} ${num(x)} ${num(len)}Q${num(x + w * 0.3)} ${num(len * 0.5)} ${num(x + w)} 0Z`} fill="#18151E" />
            <path d={`M${num(x - w * 0.7)} 2Q${num(x - w * 0.3)} ${num(len * 0.5)} ${num(x)} ${num(len - 2)}`} fill="none" stroke={rim} strokeWidth={0.8} opacity={0.7} />
            <circle cx={num(x)} cy={num(len + 1)} r={1} fill="#8AAAD0" opacity={0.6} />
          </g>
        ))}
        {!STILL && DRIPS.map(([x, y, dur, delay], k) => <ellipse key={k} className="purg-drip" cx={num(x)} cy={num(y)} rx={0.8} ry={1.3} fill="#8AAAD0" style={vars({ '--dy': `${num(300 - y)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />)}
        {lit && [[-10, 160, 250], [30, 100, 170]].map(([dx, near, far], k) => (
          <path key={k} d={`M${HOLE[0] + dx} ${HOLE[1] + 26}L${HOLE[0] + near} ${H}H${HOLE[0] + far}L${HOLE[0] + dx + 30} ${HOLE[1] + 26}Z`} fill="url(#purg-shaft)" opacity={out * (0.3 - k * 0.1)} />
        ))}
        {lit && !STILL && MOTES.map(([x, y, drift, dur], k) => <circle key={k} className="purg-mote" cx={num(x)} cy={num(y)} r={0.6} fill="#D8E4F4" opacity={0.35 * out} style={vars({ '--dx': `${num(drift)}px`, '--dy': `${num(-drift)}px`, animationDuration: `${num(dur)}s` })} />)}
        {lit && !STILL && BATS.slice(0, out * 4).map(([x, y, dx, dy, dur, delay], k) => <Bat key={k} x={x} y={y} dx={dx} dy={dy} dur={dur} delay={delay} />)}
      </Layer>
      <Layer speed={speed} factor={1}>
        <path d={GROUND} fill="#16141A" />
        <path d={GROUND_TOP} fill="none" stroke={rim} strokeWidth={1.2} />
        {STALAGMITES.map(([x, h, w], k) => (
          <g key={k}>
            <path d={`M${x - w} 302Q${x - w * 0.3} ${302 - h * 0.6} ${x} ${302 - h}Q${x + w * 0.4} ${302 - h * 0.5} ${x + w} 302Z`} fill="#1C1A20" />
            <path d={`M${x - w * 0.6} 300Q${x - w * 0.2} ${302 - h * 0.6} ${x} ${302 - h + 2}`} fill="none" stroke={rim} strokeWidth={0.8} />
          </g>
        ))}
        {BOULDERS.map(([c, rx, ry], k) => <Rock key={k} c={c} rx={rx} ry={ry} seed={3340 + k * 3} fill="#221E26" rim={rim} dir={dir} />)}
        {PEBBLES.map(([[x, y], r], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(r)} ry={num(r * 0.6)} fill={k % 3 ? '#2A2630' : '#1A1820'} />)}
        {PUDDLES.map(([[x, y], r], k) => (
          <g key={k}>
            <ellipse cx={x} cy={y} rx={r} ry={r * 0.16} fill="#0A1018" stroke="#2A3440" strokeWidth={0.5} />
            {lit && <ellipse cx={x - r * 0.2} cy={y} rx={r * 0.4} ry={r * 0.05} fill="#A8C4E8" opacity={0.2 * out} />}
          </g>
        ))}
        <path d={BROOK} fill="none" stroke="#1A2838" strokeWidth={7} />
        <path className={STILL ? undefined : 'purg-flow'} d={BROOK} fill="none" stroke="#8AAAD0" strokeWidth={1} strokeDasharray="10 14" opacity={0.5 + out * 0.15} />
        {/* A cortina de pedra do teto, perto, por onde a gruta é vista. */}
        <path d={CURTAIN} fill="#050408" />
      </Layer>
    </g>
  )
}

/* ------------------------------------------------------------------ Praia ------------------------------------------------------------------ */

const SEA = 212
const BEACH = SEA + 64
// O monte do Purgatório na outra ponta da praia: o pé de rocha a pique, as sete cornijas com a estrada em espiral, a
// porta, o cinto de nuvens que não passa da porta (Purgatório XXI, 43-57) e a floresta do Paraíso Terrestre no cume.
const PEAK: Pt = [556, 34]
const halfWidth = (y: number) => (y - PEAK[1]) * 0.7
const CORNICES = [170, 152, 134, 116, 98, 82, 66]
// Os flancos em degraus: em cada cornija a pedra avança um pouco, como uma prateleira.
const flank = (side: number) => samples(43).map((v, k): Pt => {
  const y = 40 + v * 172
  const shelf = CORNICES.some((c) => y >= c && y < c + 4) ? 3 : 0
  return [Math.min(W, PEAK[0] + side * (halfWidth(y) + 8 + shelf + (noise(k + side * 50 + 3680) - 0.5) * 4)), y]
})
const [LEFT_FLANK, RIGHT_FLANK] = [flank(-1), flank(1)]
const MOUNT = `M${LEFT_FLANK.slice().reverse().map(pt).join('L')}L${RIGHT_FLANK.map(pt).join('L')}Z`
const MOUNT_RIDGE = `M${RIGHT_FLANK.map(pt).join('L')}`
const MOUNT_LIT = `${MOUNT_RIDGE}L${samples(12).reverse().map((v) => pt([PEAK[0] + 2 + v * 14 + Math.sin(v * 9) * 5, 40 + v * 172])).join('L')}Z`
const SCREE = Array.from({ length: 60 }, (_, k) => {
  const y = 46 + noise(k + 3670) * 160
  return `M${num(PEAK[0] + (noise(k + 3675) - 0.5) * 2 * halfWidth(y))} ${num(y)}h${num(1 + noise(k + 3678) * 3)}`
}).join('')
const LEDGES = CORNICES.map((y, k) => `M${num(PEAK[0] - halfWidth(y) - 10)} ${y}Q${PEAK[0] + 4} ${y + 5 + k * 0.4} ${num(Math.min(W, PEAK[0] + halfWidth(y) + 10))} ${y}`).join('')
// A estrada sobe de uma cornija à outra por uma fenda na pedra, ora de um lado, ora do outro.
const STAIRS = CORNICES.slice(0, -1).map((y, k) => {
  const side = k % 2 ? 1 : -1
  const x = PEAK[0] + side * halfWidth(y) * 0.55
  return `M${num(x)} ${y}L${num(x - side * 8)} ${CORNICES[k + 1]}`
}).join('')
const CRAGS = CORNICES.slice(0, -1).map((y, k) => Array.from({ length: 7 - Math.floor(k / 2) }, (_, j) => {
  const x = PEAK[0] + (noise(k * 10 + j + 3690) - 0.5) * 1.6 * halfWidth(y)
  return `M${num(x)} ${y - 1}l${num((noise(k * 10 + j + 3695) - 0.5) * 2)} ${num(-(y - CORNICES[k + 1]) * (0.4 + noise(k * 10 + j + 3698) * 0.5))}`
}).join('')).join('')
const FISSURES = Array.from({ length: 16 }, (_, k) => {
  const x = 420 + noise(k + 3700) * 250
  return `M${num(x)} 212l${num((noise(k + 3710) - 0.5) * 6)} ${num(-10 - noise(k + 3720) * 18)}l${num((noise(k + 3730) - 0.5) * 4)} ${num(-4 - noise(k + 3740) * 8)}`
}).join('')
const CROWN = samples(8).map((u, k): [number, number, number] => [546 + u * 20, 34 - Math.sin(u * Math.PI) * 4 + noise(k + 3750) * 2, 2.2 + noise(k + 3760) * 1.6])
const BELT: [Pt, number, number][] = [[[430, 196], 40, 5], [[500, 190], 46, 6], [[600, 192], 50, 5], [[660, 198], 30, 4]]

// As quatro estrelas (Purgatório I, 23), Vênus fazendo rir o oriente, com os Peixes que ela vela, e as nuvens finas.
const FOUR: Pt[] = [[250, 40], [268, 30], [286, 44], [266, 56]]
const VENUS: Pt = [600, 30]
const PISCES: Pt[] = [[572, 14], [580, 20], [590, 18], [600, 30], [612, 40], [626, 36], [636, 44], [646, 40], [640, 50], [628, 52]]
const CLOUDS: [Pt, number, number][] = [[[60, 120], 60, 4], [[200, 96], 80, 5], [[420, 150], 90, 5], [[640, 130], 70, 4], [[320, 170], 110, 3]]

// O mar em perspectiva: fileiras de cristas, cada vez maiores e mais claras para perto.
const WAVES = samples(12).slice(1).map((v, r) => {
  const y = SEA + 2 + v * v * 60
  const len = 3 + v * 14
  return Array.from({ length: 12 + r * 2 }, (_, k) => `M${num(noise(r * 40 + k + 3800) * W)} ${num(y)}q${num(len / 2)} ${num(-0.6 - v * 1.8)} ${num(len)} 0`).join('')
})
const SHORE_LINE = `M0 ${SEA + 64}Q90 ${SEA + 58} 170 ${SEA + 62}Q260 ${SEA + 66} 340 ${SEA + 62}Q430 ${SEA + 58} 510 ${SEA + 66}Q600 ${SEA + 70} ${W} ${SEA + 62}`
const SHORE_MARSH = Array.from({ length: 34 }, (_, k): [number, number, number] => [150 + noise(k + 3820) * 140, SEA + 62 + noise(k + 3830) * 6, 6 + noise(k + 3840) * 8])
const SHORE_ROCKS: [Pt, number, number][] = [[[390, 280], 16, 7], [[420, 284], 10, 5], [[300, 290], 8, 4], [[660, 282], 14, 6]]
// As flores do vale dos príncipes: ouro, prata fina, cochonilha, alvaiade, índigo e esmeralda (Purgatório VII, 73-78).
const FLOWER_COLORS = ['#F0C83A', '#D8DCE4', '#C8203A', '#F8F4EC', '#2A3A9A', '#2AAA6A']
const VALLEY_FLOWERS = Array.from({ length: 60 }, (_, k): [number, number, string] => [10 + noise(k + 3850) * 230, BEACH + 2 + noise(k + 3860) * 14, FLOWER_COLORS[k % FLOWER_COLORS.length]])

const REEDS = samples(26).map((u, k): [number, number, number] => [u * W + (noise(k + 3400) - 0.5) * 16, 16 + noise(k + 3410) * 16, noise(k + 3420)])
const DEW = Array.from({ length: 26 }, (_, k): Pt => [noise(k + 3430) * W, 306 + noise(k + 3440) * 20])
const RIPPLES = Array.from({ length: 18 }, (_, k) => `M${num(noise(k + 3870) * W)} ${num(308 + noise(k + 3880) * 20)}q4 -1.4 8 0t8 0`).join('')
const SHELLS: Pt[] = Array.from({ length: 9 }, (_, k): Pt => [noise(k + 3890) * W, 310 + noise(k + 3895) * 16])
const TUFTS = Array.from({ length: 14 }, (_, k): Pt => [noise(k + 3900) * W, 304 + noise(k + 3905) * 8])

/*
 * O barco do anjo barqueiro, tão leve que a água não o engolia, sem remo nem vela além das asas do anjo em pé na popa,
 * com mais de cem almas cantando "In exitu Israel" (Purgatório II, 13-48).
 */
const BOAT_SOULS = Array.from({ length: 24 }, (_, k): Pt => [-28 + (k % 12) * 4.6 + (k < 12 ? 0 : 2.3), k < 12 ? -3.4 : -5.6])

function Boat() {
  return (
    <g className={STILL ? undefined : 'purg-sail'}>
      <ellipse cx={-30} cy={7} rx={80} ry={2.4} fill="#FFFFFF" opacity={0.18} />
      <path d="M-90 5q30 -2 56 1M-84 8q34 -1 60 2M-70 11q30 0 50 1" fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.45} />
      <path d="M-36 -2Q0 4 36 -5L31 2Q0 8 -31 2Z" fill="#E8DCC8" stroke="#8A7A60" strokeWidth={0.5} />
      <path d="M-34 -1Q0 4 34 -4M-32 1Q0 6 32 -1" fill="none" stroke="#B8A888" strokeWidth={0.4} />
      {BOAT_SOULS.map(([x, y], k) => (
        <g key={k}>
          <path d={`M${num(x - 1.6)} ${num(y + 3)}q1.6 -4 3.2 0`} fill={k % 3 ? '#E0D8C8' : '#C8C0B0'} />
          <circle cx={num(x)} cy={num(y)} r={1.3} fill="#E8D4BC" />
        </g>
      ))}
      <circle cx={30} cy={-24} r={20} fill="url(#purg-star)" opacity={0.8} />
      <path d="M27 -18Q14 -38 2 -56Q10 -44 12 -34Q16 -24 26 -14Z" fill="#FFFFFF" stroke="#D8D0C0" strokeWidth={0.4} />
      <path d="M33 -18Q40 -40 48 -58Q46 -44 42 -32Q38 -24 32 -14Z" fill="#FFFFFF" stroke="#D8D0C0" strokeWidth={0.4} />
      <path d="M22 -22L10 -42M20 -20L8 -36M24 -24L12 -48M36 -22L44 -46M38 -20L44 -38M35 -24L46 -52" stroke="#D8D0C0" strokeWidth={0.35} />
      <path d="M28 -2L27 -17Q27 -20 30 -20Q33 -20 33 -17L32 -2Z" fill="#FFFFFF" stroke="#D8D0C0" strokeWidth={0.4} />
      <circle cx={30} cy={-22.4} r={2.2} fill="#FFF4E0" />
      <circle cx={30} cy={-22.4} r={5} fill="#FFFFFF" opacity={0.35} />
    </g>
  )
}

/*
 * A nau de Ulisses, que afundou à vista do monte, no redemoinho que a fez girar três vezes com todas as águas (Inferno
 * XXVI, 133-142): o casco virado em costelas, o mastro quebrado com o trapo da vela e um crânio preso no cavername.
 */
function Wreck() {
  return (
    <g transform={`translate(60 ${SEA + 10}) scale(1.3)`}>
      {[34, 24, 14].map((rx, k) => <ellipse key={k} className={STILL ? undefined : 'purg-whirl'} rx={rx} ry={rx * 0.1} fill="none" stroke="#9AAAD8" strokeWidth={0.5} strokeDasharray="6 5" opacity={0.25 + k * 0.1} style={vars({ animationDuration: `${6 - k * 1.5}s` })} />)}
      <path d="M-26 2Q-8 -6 18 0L20 -6M-26 2l-3 -7" fill="none" stroke="#140E0A" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-18 0Q-6 -3 10 -1" fill="none" stroke="#3A2A1C" strokeWidth={0.6} />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <path key={k} d={`M${-20 + k * 5.4} ${num(-1 - Math.sin(k / 2) * 1.6)}q-3 -6 -1 ${-8 - (k % 3) * 3}`} fill="none" stroke="#2A1E14" strokeWidth={1.2} strokeLinecap="round" />)}
      <path d="M4 -2L16 -32M10 -20l12 -3" fill="none" stroke="#1E140C" strokeWidth={1.3} strokeLinecap="round" />
      <path className={STILL ? undefined : 'purg-rag'} d="M12 -21q7 3 5 13q-3 -2 -4 -1q-1 -4 -4 -5Z" fill="#5A4A3A" opacity={0.85} />
      <circle cx={-8} cy={-9} r={1.7} fill="#D8D0BC" />
      <path d="M-8.8 -9.2h0.6M-7.6 -9.2h0.6M-8.6 -7.6h1.4" stroke="#2A2018" strokeWidth={0.4} />
      <path d="M-28 2q4 -2 8 0M14 1q4 -2 8 0M-4 3q4 -1.6 8 0" fill="none" stroke="#E8F0FF" strokeWidth={0.5} opacity={0.6} />
    </g>
  )
}

// Antes da aurora, o lume que vem pelo mar tão rápido que voo nenhum o igualaria, com um branco de cada lado (Purgatório II, 17-24).
function Approach() {
  return (
    <g className={STILL ? undefined : 'purg-approach'} transform={`translate(110 ${SEA - 1})`}>
      <circle r={16} fill="url(#purg-star)" />
      <path d="M-3 0Q-10 -6 -14 -2Q-9 -1 -3 1ZM3 0Q10 -6 14 -2Q9 -1 3 1Z" fill="#FFFFFF" opacity={0.7} />
      <circle r={1.6} fill="#FFFFFF" />
      <path d="M-2 3h4M-3 6h6M-2 10h4" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.5} />
    </g>
  )
}

// O sol nascendo sobre o mar, com os raios e o caminho quebrado do reflexo, e a névoa rosa da manhã no horizonte.
function Sunrise() {
  return (
    <g>
      <circle cx={80} cy={SEA} r={120} fill="url(#purg-sun)" />
      {samples(11).map((u, k) => <path key={k} d={`M80 ${SEA}L${num(80 + Math.cos(Math.PI * (1 + u)) * 180)} ${num(SEA + Math.sin(Math.PI * (1 + u)) * 150)}`} stroke="#FFE8C0" strokeWidth={k % 2 ? 4 : 1.4} opacity={0.14} />)}
      <path d={`M54 ${SEA}A26 26 0 0 1 106 ${SEA}Z`} fill="#FFE0A8" />
      <path d={`M60 ${SEA - 8}h40M64 ${SEA - 14}h32`} stroke="#F8B880" strokeWidth={1.2} opacity={0.6} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <path key={k} className={STILL || k % 2 ? undefined : 'purg-twinkle'} d={`M${70 - k * 3} ${SEA + 4 + k * 7}h${20 + k * 6}M${60 - k * 4} ${SEA + 6 + k * 7}h${4 + k}`} stroke="#FFE0A8" strokeWidth={1.4} opacity={0.65 - k * 0.07} />)}
    </g>
  )
}
const NEWCOMERS = [[44, 0], [56, 1], [66, 0], [80, 1], [92, 0]]

function Newcomers() {
  return (
    <g>
      {NEWCOMERS.map(([x, k]) => (
        <Soul key={x} x={x} y={BEACH} h={13} bend={k ? 8 : -6} fill={k ? '#E8E0D0' : '#C8C0B0'}>
          <path d={k ? 'M2 -10Q6 -14 8 -18' : 'M-2 -10Q-6 -12 -8 -10'} fill="none" stroke={k ? '#E8E0D0' : '#C8C0B0'} strokeWidth={1.2} strokeLinecap="round" />
        </Soul>
      ))}
    </g>
  )
}

// O rebanho dos excomungados, que anda como ovelhas saindo do curral, uma, duas, três, de cabeça baixa (Purgatório III, 79-84).
const FLOCK = [[250, 0], [262, 1], [268, 1], [282, 2], [289, 2], [296, 2], [312, 3], [320, 3]]

function Flock() {
  return (
    <g>
      {FLOCK.map(([x, k]) => <Soul key={x} x={x} y={BEACH - 6} h={8} bend={18} fill={k % 2 ? '#B8B0A0' : '#A8A090'} />)}
    </g>
  )
}

// Manfredo, louro, belo e de aspecto nobre, que mostra a ferida no alto do peito e a sobrancelha partida (Purgatório III, 107-111).
function Manfred() {
  const censored = useContext(Censored)
  return (
    <Soul x={220} y={BEACH} h={18} fill="#D8D0C0">
      <path d="M-2.4 -16.4Q0 -19 2.4 -16.4Q1 -17 -2.4 -16.4Z" fill="#E8C060" />
      <path d="M-1.4 -15.6l1.6 1" stroke={censored ? '#8A7A68' : '#8A1A14'} strokeWidth={0.5} />
      <path d="M-1 -10q1 1.4 2.4 0.4" fill="none" stroke={censored ? '#8A7A68' : '#A8201A'} strokeWidth={0.9} strokeLinecap="round" />
      {!censored && <path d="M0.4 -9.4v2.6" stroke="#8A1A14" strokeWidth={0.4} />}
      <path d="M3 -11Q4 -9 2 -9" fill="none" stroke="#D8D0C0" strokeWidth={1.2} strokeLinecap="round" />
    </Soul>
  )
}

// Catão, o velho de barba longa e branca, com os cabelos caindo ao peito em duas mechas, o rosto aceso pelas quatro estrelas (Purgatório I, 31-39).
function Cato() {
  return (
    <g transform={`translate(150 ${BEACH})`}>
      <circle cy={-32} r={16} fill="url(#purg-star)" opacity={0.55} />
      <path d="M-7 0L-5.6 -22Q-5 -27 0 -27Q5 -27 5.6 -22L8 0Z" fill="#CFC6B4" stroke="#3A342A" strokeWidth={0.5} />
      <path d="M-2 -20L-3 0M2 -20L3.4 0M0 -16V0M-4 -12L-5 0" stroke="#A89E8A" strokeWidth={0.5} />
      <path d="M-5.6 -22Q-2 -12 6.4 -5L7.6 -9Q2 -14 5 -24Z" fill="#B8AE9A" stroke="#3A342A" strokeWidth={0.3} />
      <path d="M4 -22Q10 -24 15 -29" fill="none" stroke="#CFC6B4" strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={15.4} cy={-29.4} r={1.1} fill="#E0CCB4" />
      <circle cy={-30} r={3.2} fill="#E0CCB4" stroke="#3A342A" strokeWidth={0.4} />
      <path d="M-3 -32Q-4.6 -26 -3.6 -19M3 -32Q4.6 -26 3.6 -19" fill="none" stroke="#F4F2EC" strokeWidth={1.2} strokeLinecap="round" />
      <path d="M-2 -28.6Q-2.8 -22 0 -15Q2.8 -22 2 -28.6Q0 -27.4 -2 -28.6Z" fill="#F8F6F0" />
      <path d="M-0.6 -26v8M0.6 -26v7" stroke="#D8D4CC" strokeWidth={0.3} />
      <path d="M-3.2 -31Q-3 -34 0 -34Q3 -34 3.2 -31Q0 -32.4 -3.2 -31Z" fill="#F4F2EC" />
      <path d="M-1.8 -30.8l1.2 0.4M0.6 -30.4l1.2 -0.4" stroke="#3A342A" strokeWidth={0.45} />
    </g>
  )
}

/*
 * Virgílio lavando com o orvalho o rosto de Dante, que o inferno tinha escurecido, e o junco que ele arranca para
 * cingi-lo e que renasce na hora, onde foi colhido (Purgatório I, 121-136).
 */
function Washing() {
  return (
    <g>
      <Soul x={40} y={BEACH} h={15} bend={38} fill="#4A4A5A">
        <path d="M-2 -16.6Q0 -18.4 2 -16.6" fill="none" stroke="#5A8A3A" strokeWidth={0.8} />
      </Soul>
      <path d={`M46 ${BEACH - 4}q4 -2 7 -8`} fill="none" stroke="#4A4A5A" strokeWidth={1.2} strokeLinecap="round" />
      <Soul x={58} y={BEACH} h={12} seated bend={-14} fill="#9A2A24" />
      <circle className={STILL ? undefined : 'purg-twinkle'} cx={53} cy={BEACH - 12} r={0.8} fill="#FFFFFF" />
      <g className={STILL ? undefined : 'purg-regrow'} style={vars({ transformOrigin: `30px ${BEACH}px` })}>
        <path d={`M30 ${BEACH}Q29 ${BEACH - 8} 31 ${BEACH - 16}`} fill="none" stroke="#7AAA4A" strokeWidth={1} strokeLinecap="round" />
      </g>
    </g>
  )
}

/*
 * Belacqua, o preguiçoso que deixou o arrependimento para a hora da morte: sentado à sombra de uma rocha, abraçado aos
 * joelhos e de cabeça baixa entre eles, esperando, com outros negligentes largados na sombra (Purgatório IV, 103-114).
 */
function Belacqua() {
  return (
    <g transform={`translate(600 ${BEACH + 4})`}>
      <path d={blob([14, -20], 32, 22, 3490, 0.35)} fill="#3A3430" stroke="#1A1612" strokeWidth={0.6} />
      <path d={blob([18, -30], 22, 9, 3495, 0.3)} fill="#5A5048" opacity={0.7} />
      <path d="M0 -30l6 10l-2 8M24 -36l-4 12l6 10" fill="none" stroke="#1A1612" strokeWidth={0.6} />
      <path d={blob([4, -40], 6, 2, 3497, 0.6)} fill="#3A5A2A" opacity={0.8} />
      <ellipse cx={-6} cy={0} rx={30} ry={3} fill="#1A1612" opacity={0.4} />
      <path d="M-16 0Q-16 -9 -9 -11Q-4 -12 -2 -6L0 0Z" fill="#8A7A68" stroke="#3A3024" strokeWidth={0.4} />
      <path d="M-4 -6Q-2 -11 2 -10L2 0" fill="#7A6A58" stroke="#3A3024" strokeWidth={0.4} />
      <circle cx={-5} cy={-9} r={2.4} fill="#C8B49A" />
      <path d="M-13 -5Q-6 -2 1 -5" fill="none" stroke="#6A5A48" strokeWidth={1.1} strokeLinecap="round" />
      <Soul x={-30} y={0} h={11} seated bend={-10} fill="#7A6E60" />
      <Soul x={36} y={0} h={11} seated bend={12} fill="#6E6456" />
    </g>
  )
}

/*
 * O vale dos príncipes ao anoitecer (Purgatório VIII, 25-108): os dois anjos verdes como folhas recém-nascidas, de
 * cabelo louro e espadas de fogo sem ponta, e a serpente que entra pelas flores, lambendo o dorso como um bicho.
 */
function Angel({ x, side }: { x: number; side: number }) {
  return (
    <g transform={`translate(${x} ${SEA + 36}) scale(${side * 1.4} 1.4)`}>
      <circle cy={-8} r={9} fill="url(#purg-star)" opacity={0.7} />
      <path d="M-2 -3Q-12 -18 -22 -16Q-17 -12 -18 -6Q-12 -8 -10 -2Q-6 -4 -2 2Z" fill="#7ACA6A" stroke="#2A5A22" strokeWidth={0.3} />
      <path d="M-4 -4L-16 -14M-4 -1L-16 -7M-5 1L-11 -1" stroke="#3A7A2A" strokeWidth={0.3} />
      <path d="M-4 12Q-5 2 -3 -2Q-3 -6 0 -6Q3 -6 3 -2Q5 2 5 12Q2 10 0 12Q-2 10 -4 12Z" fill="#6ABA5A" stroke="#2A5A22" strokeWidth={0.4} />
      <path d="M-1 -2Q-2 4 -2 11M1.4 -2Q2 4 2.6 11" stroke="#4A9A3A" strokeWidth={0.4} />
      <circle cy={-8} r={2} fill="#F8E8D0" />
      <path d="M-2 -8.6Q-2 -10.6 0 -10.6Q2 -10.6 2 -8.6Q1 -9.6 -2 -8.6Z" fill="#E8C060" />
      <path d="M2 1L4.4 -1.4" stroke="#6A4A2A" strokeWidth={1} />
      <path d="M2.6 -2.4L5 0" stroke="#C8A040" strokeWidth={0.8} />
      <path d="M4 -1Q6 -8 11 -13Q10 -7 4 -1Z" fill="#FF7A1A" opacity={0.45} />
      <path d="M4 -1L10 -11" stroke="#FFC860" strokeWidth={1.1} />
      <path className={STILL ? undefined : 'purg-gleam'} d="M5 -3L10 -11" stroke="#FFF4C8" strokeWidth={0.5} />
    </g>
  )
}

function Valley() {
  return (
    <g>
      {VALLEY_FLOWERS.map(([x, y, c], k) => <circle key={k} cx={num(x)} cy={num(y)} r={k % 4 ? 0.9 : 1.3} fill={c} opacity={0.85} />)}
      <Angel x={30} side={1} />
      <Angel x={200} side={-1} />
      <g className={STILL ? undefined : 'purg-serpent'}>
        <path d={`M60 ${BEACH + 6}q6 -4 12 0t12 0t12 0q4 -3 8 -1`} fill="none" stroke="#2A3A1A" strokeWidth={2} strokeLinecap="round" />
        <path d={`M60 ${BEACH + 6}q6 -4 12 0t12 0t12 0q4 -3 8 -1`} fill="none" stroke="#6A7A3A" strokeWidth={0.6} strokeDasharray="1.4 2" />
        <ellipse cx={105} cy={BEACH + 4.6} rx={2.4} ry={1.4} fill="#2A3A1A" />
        <path d={`M107 ${BEACH + 4.6}l2.4 -0.4m-2.4 0.4l2.4 0.6`} stroke="#C8203A" strokeWidth={0.35} />
      </g>
    </g>
  )
}

function Shore({ n, speed }: { n: number; speed: number }) {
  const dawn = n - PATH.shore
  const rock = dawn ? '#4A4058' : '#1E2038'
  return (
    <g>
      <rect width={W} height={SEA} fill="url(#purg-sky-shore-night)" />
      <rect className="purg-fade" width={W} height={SEA} fill="url(#purg-sky-shore-day)" style={{ opacity: dawn }} />
      <path d="M-10 30Q200 90 380 60Q520 34 700 84" fill="none" stroke="#C8D0FF" strokeWidth={40} opacity={dawn ? 0.015 : 0.035} />
      <path d="M-10 34Q200 92 380 62Q520 36 700 86" fill="none" stroke="#E8ECFF" strokeWidth={12} opacity={dawn ? 0.015 : 0.04} />
      <Stars count={dawn ? 24 : 80} bottom={190} seed={3450} twinkle={10} />
      <g opacity={dawn ? 0.5 : 1}>
        <path d={`M${pt(FOUR[0])}L${pt(FOUR[2])}M${pt(FOUR[1])}L${pt(FOUR[3])}`} stroke="#C8D4FF" strokeWidth={0.3} opacity={0.3} />
        {FOUR.map(([x, y], k) => (
          <g key={k}>
            <circle cx={x} cy={y} r={8} fill="url(#purg-star)" />
            <path d={`M${x - 6} ${y}H${x + 6}M${x} ${y - 6}V${y + 6}M${x - 2.4} ${y - 2.4}l4.8 4.8M${x + 2.4} ${y - 2.4}l-4.8 4.8`} stroke="#FFFFFF" strokeWidth={0.5} />
            <circle cx={x} cy={y} r={1.2} fill="#FFFFFF">
              {!STILL && <animate attributeName="r" values="1.2;1.8;1.2" dur={`${2 + k * 0.4}s`} repeatCount="indefinite" />}
            </circle>
          </g>
        ))}
      </g>
      <path d={PISCES.map((p, k) => `${k ? 'L' : 'M'}${pt(p)}`).join('')} fill="none" stroke="#A8B4E8" strokeWidth={0.3} opacity={0.3} />
      {PISCES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.6} fill="#D8E0FF" opacity={0.6} />)}
      <circle cx={VENUS[0]} cy={VENUS[1]} r={16} fill="url(#purg-star)" />
      <circle cx={VENUS[0]} cy={VENUS[1]} r={2.2} fill="#FFFFFF" />
      <path d={`M${VENUS[0] - 9} ${VENUS[1]}h18M${VENUS[0]} ${VENUS[1] - 9}v18`} stroke="#FFFFFF" strokeWidth={0.4} opacity={0.7} />
      {CLOUDS.map(([c, rx, ry], k) => (
        <g key={k}>
          {[[-0.5, 0.3, 0.5], [0, 0, 0.7], [0.45, 0.4, 0.45]].map(([dx, dy, s], j) => <path key={j} d={blob([c[0] + rx * dx, c[1] + ry * dy], rx * s, ry * (1 + s), 3500 + k * 3 + j, 0.45)} fill={dawn ? '#7A6488' : '#16245A'} opacity={0.55} />)}
          <path d={`M${num(c[0] - rx * 0.8)} ${num(c[1] + ry * 0.6)}Q${num(c[0])} ${num(c[1] + ry * 1.3)} ${num(c[0] + rx * 0.8)} ${num(c[1] + ry * 0.6)}`} fill="none" stroke={dawn ? '#F8B890' : '#3A4A8A'} strokeWidth={0.8} opacity={0.5} />
        </g>
      ))}
      {dawn === 1 && <Sunrise />}
      <Layer speed={speed} factor={0.03}>
        <path d={MOUNT} fill={rock} />
        <path d={MOUNT_LIT} fill={dawn ? '#8A6A7A' : '#2A3258'} opacity={0.8} />
        <path d={SCREE} stroke={dawn ? '#2A2438' : '#12142A'} strokeWidth={0.6} />
        <path d={MOUNT_RIDGE} fill="none" stroke={dawn ? '#F8C8A0' : '#5A6A9A'} strokeWidth={1} opacity={0.8} />
        <path d={CRAGS} fill="none" stroke="#0A0A18" strokeWidth={0.6} opacity={0.7} />
        <path d={LEDGES} fill="none" stroke="#0E0E1E" strokeWidth={1.8} opacity={0.6} transform="translate(0 1.4)" />
        <path d={LEDGES} fill="none" stroke={dawn ? '#C8A8A8' : '#5A6A98'} strokeWidth={0.6} opacity={0.7} />
        <path d={STAIRS} fill="none" stroke={dawn ? '#E8C8B0' : '#6A7AA8'} strokeWidth={0.5} strokeDasharray="1 1" opacity={0.7} />
        <path d={`M410 212L428 184H676L680 212Z`} fill="#0E0E1E" opacity={0.35} />
        <path d={FISSURES} fill="none" stroke="#0A0A16" strokeWidth={0.8} opacity={0.8} />
        <path d="M545 178h7v-5q-3.5 -3 -7 0Z" fill="#F8E8C8" opacity={dawn ? 0.9 : 0.6} />
        <circle cx={548.5} cy={176} r={6} fill="url(#purg-star)" opacity={0.6} />
        {BELT.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, 3510 + k, 0.25)} fill={dawn ? '#C8A8B8' : '#2A3460'} opacity={0.55} />)}
        <circle cx={PEAK[0]} cy={PEAK[1] + 2} r={34} fill="url(#purg-star)" opacity={dawn ? 0.5 : 0.3} />
        {CROWN.map(([x, y, r], k) => (
          <g key={k}>
            <path d={`M${num(x)} 41V${num(y)}`} stroke="#1A120C" strokeWidth={0.6} />
            <circle cx={num(x)} cy={num(y)} r={num(r)} fill={k % 2 ? '#1E3A2A' : '#2A5A34'} />
            <circle cx={num(x + r * 0.3)} cy={num(y - r * 0.3)} r={num(r * 0.5)} fill={dawn ? '#6A9A5A' : '#3A6A44'} opacity={0.6} />
          </g>
        ))}
        {[[392, 10], [664, 8]].map(([x, r], k) => (
          <g key={k}>
            <path d={`M${x - r * 1.4} 212L${x - r * 0.4} ${212 - r}L${x + r * 0.6} ${212 - r * 0.7}L${x + r * 1.4} 212Z`} fill={rock} stroke="#0A0A16" strokeWidth={0.4} />
            <path d={`M${x - r * 1.8} 212q${r * 0.4} -1 ${r * 0.8} 0M${x + r * 1.2} 212q${r * 0.4} -1 ${r * 0.8} 0`} stroke="#E8F0FF" strokeWidth={0.6} opacity={0.6} />
          </g>
        ))}
      </Layer>
      <rect y={SEA} width={W} height={70} fill="url(#purg-shore-sea)" />
      <rect y={SEA} width={W} height={70} fill="url(#purg-shore-warm)" opacity={dawn} />
      <rect y={SEA - 0.6} width={W} height={1.4} fill={dawn ? '#FFE0B8' : '#8A9AD0'} opacity={0.6} />
      {dawn === 1 && <rect y={SEA - 6} width={W} height={8} fill="#F8C8C0" opacity={0.25} />}
      <Layer speed={speed} factor={0.08}>
        {WAVES.map((d, r) => <path key={r} d={d} fill="none" stroke={dawn ? '#F8E0D0' : '#9AAAD8'} strokeWidth={num(0.3 + r * 0.08)} opacity={num(0.2 + r * 0.03)} strokeLinecap="round" />)}
      </Layer>
      {/* O tremular da marina: brilhos que piscam ao longo do mar (Purgatório I, 117). */}
      {samples(30).map((u, k) => (
        <path key={k} d={`M${num(noise(k + 3460) * W)} ${num(SEA + 4 + u * u * 54)}h${num(4 + u * 14)}`} stroke="#F8E8D8" strokeWidth={0.7} opacity={0.4}>
          {!STILL && k % 3 === 0 && <animate attributeName="opacity" values="0.6;0.05;0.6" dur={`${num(1.4 + noise(k + 3470) * 1.6)}s`} repeatCount="indefinite" />}
        </path>
      ))}
      {dawn === 0 && [0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${VENUS[0] - 3 - k} ${SEA + 3 + k * 6}h${6 + k * 2}`} stroke="#E8ECFF" strokeWidth={0.8} opacity={0.4 - k * 0.06} />)}
      {dawn === 0 && <Approach />}
      <Layer speed={speed} factor={0.12}>
        <Wreck />
      </Layer>
      {dawn === 1 && (
        <g transform={`translate(0 ${SEA + 12})`}>
          <g>
            {!STILL && <animateTransform attributeName="transform" type="translate" from={`${W + 80} 0`} to="-120 0" dur="24s" repeatCount="indefinite" />}
            <Boat />
          </g>
        </g>
      )}
      <Layer speed={speed} factor={0.4}>
        <path d={`${SHORE_LINE}V${H}H0Z`} fill="url(#purg-shore-sand)" />
        <path d={SHORE_LINE} fill="none" stroke={dawn ? '#F8D8C0' : '#8A9AC8'} strokeWidth={4} opacity={0.18} transform="translate(0 3)" />
        <path className={STILL ? undefined : 'purg-wash'} d={SHORE_LINE} fill="none" stroke="#F8F4F0" strokeWidth={1.2} strokeDasharray="14 3 6 4" opacity={0.7} />
        <path className={STILL ? undefined : 'purg-wash'} d={SHORE_LINE} fill="none" stroke="#F8F4F0" strokeWidth={0.6} strokeDasharray="4 6 10 4" opacity={0.5} transform="translate(0 -3)" style={{ animationDelay: '-2s' }} />
        {/* Os juncos sobre o lodo mole, lá onde a onda bate (Purgatório I, 100-105). */}
        {SHORE_MARSH.map(([x, y, h], k) => <path key={k} d={`M${num(x)} ${num(y)}q${num((noise(k + 3845) - 0.5) * 3)} ${num(-h * 0.6)} ${num((noise(k + 3846) - 0.5) * 4)} ${num(-h)}`} fill="none" stroke={dawn ? '#4A5A2A' : '#1E2A1A'} strokeWidth={0.7} />)}
        {SHORE_ROCKS.map(([c, rx, ry], k) => (
          <g key={k}>
            <path d={blob(c, rx, ry, 3520 + k, 0.35)} fill={dawn ? '#4A4038' : '#22222E'} stroke="#0E0C10" strokeWidth={0.4} />
            <path d={`M${num(c[0] - rx * 0.6)} ${num(c[1] - ry * 0.6)}q${num(rx * 0.5)} ${num(-ry * 0.4)} ${num(rx * 1.1)} 0`} fill="none" stroke={dawn ? '#C8A890' : '#5A6A90'} strokeWidth={0.6} opacity={0.6} />
          </g>
        ))}
        {dawn === 0 && <><Valley /><Washing /><Cato /></>}
        {dawn === 1 && <><Flock /><Newcomers /><Casella /><Manfred /></>}
        <Belacqua />
      </Layer>
      <Layer speed={speed} factor={1}>
        <rect y={300} width={W} height={30} fill={dawn ? '#5A4A3A' : '#2A2836'} />
        <path d={`M0 300H${W}`} stroke={dawn ? '#A8907A' : '#5A5A78'} strokeWidth={1} />
        <path d={RIPPLES} fill="none" stroke={dawn ? '#7A6650' : '#3A3A4E'} strokeWidth={0.6} />
        {SHELLS.map(([x, y], k) => (
          <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num((noise(k + 3898) - 0.5) * 60)})`}>
            <path d="M0 0L-2.4 -2.6Q0 -4 2.4 -2.6Z" fill={dawn ? '#E8D4C0' : '#8A8AA0'} />
            <path d="M0 0L-1.2 -3.2M0 0V-3.4M0 0L1.2 -3.2" stroke={dawn ? '#A88A70' : '#5A5A70'} strokeWidth={0.25} />
          </g>
        ))}
        {TUFTS.map(([x, y], k) => <path key={k} d={`M${num(x - 3)} ${num(y)}q1 -4 0 -6M${num(x)} ${num(y)}q-0.6 -5 1 -8M${num(x + 3)} ${num(y)}q-1 -3 1 -5`} fill="none" stroke={dawn ? '#5A7A3A' : '#2A3A2A'} strokeWidth={0.6} />)}
        <ellipse cx={420} cy={318} rx={34} ry={3.4} fill={dawn ? '#D8A898' : '#2A3A6A'} opacity={0.6} />
        <ellipse cx={410} cy={317.6} rx={12} ry={0.8} fill="#FFFFFF" opacity={0.3} />
        {/* Os juncos da areia mole, que só eles crescem ali e se curvam sem quebrar (Purgatório I, 100-105). */}
        {REEDS.map(([x, h, sway], k) => (
          <g key={k} className={STILL ? undefined : 'purg-reed'} style={vars({ transformOrigin: `${num(x)}px 302px`, animationDelay: `${num(-sway * 3)}s` })}>
            <path d={`M${num(x)} 302Q${num(x - 2)} ${num(302 - h * 0.6)} ${num(x + 1 + sway * 3)} ${num(302 - h)}`} fill="none" stroke="#5A7A3A" strokeWidth={1} strokeLinecap="round" />
            <path d={`M${num(x + 3)} 302Q${num(x + 4)} ${num(302 - h * 0.5)} ${num(x + 6)} ${num(302 - h * 0.8)}`} fill="none" stroke="#6A8A4A" strokeWidth={0.8} strokeLinecap="round" />
            <path d={`M${num(x - 2)} 302Q${num(x - 4)} ${num(302 - h * 0.4)} ${num(x - 5)} ${num(302 - h * 0.6)}`} fill="none" stroke="#4A6A2A" strokeWidth={0.7} strokeLinecap="round" />
            {k % 3 === 0 && <ellipse cx={num(x + 1 + sway * 3)} cy={num(302 - h - 2)} rx={0.8} ry={2.4} fill="#6A5A3A" />}
          </g>
        ))}
        {/* O orvalho na relva, com que Virgílio lavou o rosto de Dante. */}
        {DEW.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={0.8} fill="#FFFFFF" opacity={0.8}>{!STILL && k % 2 === 0 && <animate attributeName="opacity" values="0.9;0.2;0.9" dur={`${num(1.6 + noise(k + 3480))}s`} repeatCount="indefinite" />}</circle>)}
      </Layer>
    </g>
  )
}

/* ------------------------------------------------------------------ Porta ------------------------------------------------------------------ */

/*
 * A porta do Purgatório numa fenda da rocha, como um rombo que parte o muro (Purgatório IX, 73-145): o primeiro degrau
 * de mármore branco e polido, em que Dante se espelha; o segundo de pedra quase negra, áspera e rachada ao comprido e
 * de través; o terceiro de pórfiro flamejante como sangue que jorra da veia; o limiar de diamante e o anjo sentado nele,
 * de veste cor de cinza, com a espada que reflete os raios e as chaves de ouro e de prata. Com a ponta da espada ele
 * escreve sete P na testa de Dante, as chagas que cada cornija lava, e a porta abre rugindo nos gonzos, com o "Te Deum"
 * cantado lá dentro, como voz que se mistura ao órgão.
 */
const BREACH = `M-96 300${samples(18).slice(1, -1).map((v, k) => {
  const a = Math.PI * (1 - v)
  return `L${num(Math.cos(a) * (84 + noise(k + 3960) * 14))} ${num(150 - Math.sin(a) * (88 + noise(k + 3965) * 12))}`
}).join('')}L96 300Z`
// As aduelas do arco, do pé esquerdo ao direito, e o fecho no alto.
const VOUSSOIRS = samples(14).map((v) => {
  const a = Math.PI * (1 - v)
  return `M${num(Math.cos(a) * 44)} ${num(132 - Math.sin(a) * 44)}L${num(Math.cos(a) * 60)} ${num(132 - Math.sin(a) * 60)}`
}).join('')
const PLANKS = [-34, -26, -18, -10, 10, 18, 26, 34].map((x) => `M${x} ${num(132 - Math.sqrt(44 * 44 - Math.min(44, Math.abs(x)) ** 2))}V258`).join('')
const STUDS = [150, 196, 238].flatMap((y) => [-36, -28, -20, -12, -6, 6, 12, 20, 28, 36].map((x): Pt => [x, y]))
const MARBLE_VEINS = 'M-66 296q10 -4 18 -1t16 -2M-10 298q12 -5 24 -2M30 294q10 3 22 -1t12 2'
const DARK_CRACKS = 'M-50 288l4 -6l-3 -4M-30 288l1 -12M-12 288l3 -5l-2 -4l2 -3M8 288l-2 -12M22 288l4 -7l-1 -5M44 288l-3 -12M-58 282h18M-24 280h26M14 282h30'
const DIAMOND_GLINTS: Pt[] = [[-38, 261], [-24, 260], [-8, 262], [6, 260], [20, 261.6], [34, 260.4]]
const DUST = Array.from({ length: 10 }, (_, k): [number, number, number, number] => [(k % 2 ? 1 : -1) * (44 + noise(k + 3970) * 14), 150 + noise(k + 3975) * 80, 2 + noise(k + 3980) * 2, noise(k + 3985) * 4])

function Porter() {
  const censored = useContext(Censored)
  return (
    <g transform="translate(6 258) scale(1.5)">
      {samples(15).map((u, k) => <path key={k} d={`M0 -24L${num(Math.cos(u * Math.PI * 2) * (16 + (k % 2) * 8))} ${num(-24 + Math.sin(u * Math.PI * 2) * (16 + (k % 2) * 8))}`} stroke="#FFF8DC" strokeWidth={0.5} opacity={0.4} />)}
      <circle cy={-24} r={14} fill="url(#purg-star)" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M3 -18Q10 -36 24 -46Q28 -49 32 -52Q29 -46 28 -40L24 -37L27 -31L21 -29L23 -23L17 -22L18 -16L12 -16L12 -11L7 -12Q4 -12 3 -14Z" fill={side < 0 ? '#E8E4DC' : '#F4F0E8'} stroke="#A8A49C" strokeWidth={0.35} />
          <path d="M6 -18Q16 -32 28 -40M6 -16L24 -37M7 -15L27 -31M8 -14L23 -23M9 -13L18 -16M9 -12L12 -11" fill="none" stroke="#B8B4AC" strokeWidth={0.3} />
        </g>
      ))}
      {/* A veste cor de cinza, ou de terra que se cava seca, sentado no limiar com os pés no pórfiro. */}
      <path d="M-7 0L-6 -14Q-6 -20 0 -21Q6 -20 6 -14L6 -4Q10 -2 10 6L4 6L3 0Z" fill="#8A8478" stroke="#3A3632" strokeWidth={0.4} />
      <path d="M-4 -14L-5 0M-1 -16L-1 0M3 -14L5 4M7 -2L8 6" stroke="#6A645A" strokeWidth={0.35} />
      <circle cy={-23.5} r={3} fill="#FFF8E8" />
      <circle cy={-23.5} r={5} fill="#FFFFFF" opacity={0.5} />
      {/* A espada nua estendida para a testa de Dante, devolvendo os raios. */}
      <path d="M-5 -14Q-8 -12 -10 -10" fill="none" stroke="#8A8478" strokeWidth={2} strokeLinecap="round" />
      <circle cx={-10.4} cy={-9.6} r={1} fill="#F0DCC8" />
      <path d="M-12.4 -11.6L-9.6 -7.6" stroke="#C8A040" strokeWidth={0.8} />
      <path d="M-11 -9.6L-36 2.4" stroke="#E8ECF4" strokeWidth={1.2} strokeLinecap="round" />
      <path className={STILL ? undefined : 'purg-gleam'} d="M-13 -8.6L-36 2.4" stroke="#FFFFFF" strokeWidth={0.5} />
      {[-30, -24, -18].map((x, k) => <path key={k} d={`M${x} ${num(-0.5 - (x + 30) * 0.48)}l-26 ${-16 + k * 8}`} stroke="#FFF8DC" strokeWidth={2.4 - k * 0.5} opacity={0.12} />)}
      {/* As duas chaves pendentes do cinto: a de ouro, da autoridade, e a de prata, da arte de discernir. */}
      <g transform="translate(2 -10)">
        <path d="M0 0V8M0 6h2.4M0 3.4h1.8" stroke="#E8B848" strokeWidth={0.9} />
        <circle cy={-1.6} r={1.6} fill="none" stroke="#E8B848" strokeWidth={0.7} />
        <path d="M3 0V8M3 6h2.4M3 3.4h1.8" stroke="#D8DCE4" strokeWidth={0.9} />
        <circle cx={3} cy={-1.6} r={1.6} fill="none" stroke="#D8DCE4" strokeWidth={0.7} />
      </g>
      {!censored && <circle cx={-36} cy={2.6} r={0.6} fill="#C81A14" />}
    </g>
  )
}

function Gate() {
  return (
    <g transform="translate(470 300) scale(0.85) translate(0 -300)">
      {/* A fenda que parte o paredão, com as bordas quebradas e a sombra funda em volta do portal. */}
      <path d={BREACH} fill="#24201C" />
      <path d="M-80 240l8 -20l-4 -16M-74 160l10 -12l-2 -14M70 230l-6 -18l5 -12M76 150l-8 -10" fill="none" stroke="#000000" strokeWidth={0.8} opacity={0.5} />
      <path d={BREACH} fill="none" stroke="#000000" strokeWidth={6} opacity={0.3} />
      <path d={BREACH} fill="none" stroke="#FFFFFF" strokeWidth={0.8} opacity={0.15} transform="translate(-1.6 -1.6)" />
      <path d="M-60 300V132A60 60 0 0 1 60 132V300Z" fill="#6A645A" stroke="#2A2620" strokeWidth={0.8} />
      <path d={VOUSSOIRS} stroke="#2A2620" strokeWidth={0.7} />
      <path d="M-60 132A60 60 0 0 1 60 132" fill="none" stroke="#FFFFFF" strokeWidth={0.8} opacity={0.2} />
      <path d="M-6 72L6 72L5 90L-5 90Z" fill="#7A7468" stroke="#2A2620" strokeWidth={0.7} />
      <path d="M-60 180H-44M-60 220H-44M44 180H60M44 220H60" stroke="#2A2620" strokeWidth={0.7} />
      <path d="M-44 258V132A44 44 0 0 1 44 132V258Z" fill="#0A0806" />
      {/* As folhas de bronze cravejado, entreabertas, com a luz e o canto saindo pela fresta. */}
      <path d="M-44 258V132A44 44 0 0 1 -3 88.1V258Z" fill="#5A4632" stroke="#2A1E12" strokeWidth={0.6} />
      <path d="M3 88.1A44 44 0 0 1 44 132V258H3Z" fill="#5A4632" stroke="#2A1E12" strokeWidth={0.6} />
      <path d={PLANKS} stroke="#3A2A1A" strokeWidth={0.6} />
      {[146, 192, 236].map((y) => <path key={y} d={`M-44 ${y}H-3M3 ${y}H44`} stroke="#2A2420" strokeWidth={3} />)}
      {STUDS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.9} fill="#A89068" />)}
      {[146, 236].map((y) => <path key={y} d={`M-44 ${y}h12q4 0 4 -3M44 ${y}h-12q-4 0 -4 -3`} fill="none" stroke="#1A1410" strokeWidth={2.2} strokeLinecap="round" />)}
      <path d="M-12 170h9v16h-9ZM3 170h9v16h-9Z" fill="#7A6A4A" stroke="#2A1E12" strokeWidth={0.5} />
      <path d="M-7.5 175v4M7.5 175v4" stroke="#0A0806" strokeWidth={1.4} strokeLinecap="round" />
      <circle cx={-7.5} cy={174.4} r={1.2} fill="#E8B848" />
      <circle cx={7.5} cy={174.4} r={1.2} fill="#D8DCE4" />
      <path d="M-3 88V258H3V88Z" fill="#FFF0C0" />
      <path className={STILL ? undefined : 'purg-gleam'} d="M0 88V258" stroke="#FFFFFF" strokeWidth={1.4} />
      <circle cy={170} r={60} fill="url(#purg-star)" opacity={0.35} />
      {!STILL && [0, 1, 2].map((k) => <path key={k} className="purg-sound" d="M-16 110Q0 96 16 110" fill="none" stroke="#FFE8A0" strokeWidth={0.8} style={vars({ animationDelay: `${-k}s` })} />)}
      {!STILL && <text className="purg-gloria" x={0} y={56} textAnchor="middle" fill="#FFF8E8" fontSize={9} fontStyle="italic" fontFamily="serif">Te Deum laudamus</text>}
      {/* A poeira que cai dos gonzos quando a porta range, como a de Tarpeia. */}
      {!STILL && DUST.map(([x, y, dur, delay], k) => <circle key={k} className="purg-dust" cx={num(x)} cy={num(y)} r={0.7} fill="#C8B8A0" style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />)}
      {/* A luz da porta derramada pelos degraus. */}
      <path d="M-3 258L-70 300H70L3 258Z" fill="#FFE8A0" opacity={0.18} />
      {/* Os três degraus, do branco espelhado ao pórfiro, e o limiar de diamante. */}
      <path d="M-72 300H72V288H-72Z" fill="#F0EEEA" stroke="#A8A49C" strokeWidth={0.6} />
      <path d={MARBLE_VEINS} fill="none" stroke="#C8C4BC" strokeWidth={0.5} />
      <path d="M-70 289.4H70" stroke="#FFFFFF" strokeWidth={0.8} />
      <g opacity={0.25} transform="translate(0 576) scale(1 -1)">
        <Soul x={-50} y={288} h={11} seated fill="#9A2A24" />
      </g>
      <path d="M-64 288H64V276H-64Z" fill="#2A2228" stroke="#0E0A0E" strokeWidth={0.6} />
      <path d={DARK_CRACKS} fill="none" stroke="#060406" strokeWidth={0.6} />
      <path d={DARK_CRACKS} fill="none" stroke="#5A4A58" strokeWidth={0.3} transform="translate(0.6 -0.6)" opacity={0.5} />
      <path d="M-56 276H56V264H-56Z" fill="#A01818" stroke="#4A0808" strokeWidth={0.6} />
      <path d="M-54 266H54" stroke="#E04030" strokeWidth={0.6} opacity={0.6} />
      <path d="M-40 270q6 -2 10 1t10 -1M10 272q8 -3 14 0t12 -2" fill="none" stroke="#6A0808" strokeWidth={0.6} />
      <path d="M-48 264H48V258H-48Z" fill="#E8F4FF" stroke="#8AAAC8" strokeWidth={0.5} />
      <path d="M-48 264L-40 258M-28 264L-20 258M-8 264L0 258M12 264L20 258M32 264L40 258" stroke="#A8C8E8" strokeWidth={0.4} />
      {DIAMOND_GLINTS.map(([x, y], k) => <path key={k} className={STILL || k % 2 ? undefined : 'purg-twinkle'} d={`M${x - 1.6} ${y}h3.2M${x} ${y - 1.6}v3.2`} stroke="#FFFFFF" strokeWidth={0.5} />)}
      <Porter />
      {/* Dante de joelhos no pórfiro, com os sete P na testa, e Virgílio ao pé da escada. */}
      <Soul x={-50} y={276} h={14} bend={14} seated fill="#9A2A24" />
      <Soul x={-86} y={300} h={16} fill="#4A4A5A">
        <path d="M-2 -16.6Q0 -18.4 2 -16.6" fill="none" stroke="#5A8A3A" strokeWidth={0.8} />
      </Soul>
    </g>
  )
}

// Paredão do monte; serve à porta e às cornijas (com a cor de cada uma), por isso o relevo é feito de sombra e luz.
const CLIFF_EDGE = (k: number) => `M0 ${70 + k}${samples(24).slice(1).map((u, j) => `L${num(u * W)} ${num(64 + k + noise(j + 3500 + k) * 16)}`).join('')}`
const CLIFF_TOP = (k: number) => `${CLIFF_EDGE(k)}L${W} 300L0 300Z`
const CLIFF_SEAMS = samples(12).slice(1).map((u, k) => `M${num(u * W)} ${num(80 + noise(k + 3520) * 30)}q${num((noise(k + 3530) - 0.5) * 20)} 60 ${num((noise(k + 3540) - 0.5) * 30)} ${num(120 + noise(k + 3550) * 80)}`).join('') +
  [120, 170, 230].map((y, k) => `M0 ${y + k * 3}Q170 ${y - 6} 340 ${y + 4}Q510 ${y + 8} ${W} ${y}`).join('')
// Estratos com a sombra da saliência embaixo e a luz em cima, blocos, rachaduras, manchas de água, musgo e cascalho.
const CLIFF_STRATA = [96, 132, 158, 196, 224, 256, 282].map((y, k) => samples(16).map((u, j): Pt => [u * W, y + Math.sin(u * 9 + k) * 3 + (noise(k * 20 + j + 4000) - 0.5) * 4]))
const CLIFF_JOINTS = CLIFF_STRATA.slice(0, -1).map((row, k) => Array.from({ length: 9 }, (_, j) => {
  const x = (j + noise(k * 10 + j + 4100) * 0.6 + (k % 2) * 0.5) * (W / 9)
  return `M${num(x)} ${num(row[0][1] + 4)}l${num((noise(k * 10 + j + 4110) - 0.5) * 4)} ${num(CLIFF_STRATA[k + 1][0][1] - row[0][1] - 6)}`
}).join('')).join('')
const CLIFF_CRACKS = Array.from({ length: 10 }, (_, k) => {
  const [x, y] = [noise(k + 4200) * W, 90 + noise(k + 4205) * 180]
  return `M${num(x)} ${num(y)}l${num((noise(k + 4210) - 0.5) * 8)} 8l${num((noise(k + 4215) - 0.5) * 6)} 7l${num(-3 + noise(k + 4220) * 2)} 5m${num(2 + noise(k + 4225) * 2)} -6l5 3`
}).join('')
const CLIFF_STAINS = Array.from({ length: 8 }, (_, k): [number, number, number] => [noise(k + 4230) * W, 100 + noise(k + 4235) * 100, 30 + noise(k + 4240) * 60])
const CLIFF_MOSS = Array.from({ length: 18 }, (_, k): [Pt, number] => [[noise(k + 4250) * W, CLIFF_STRATA[k % 6][0][1] - 1], 4 + noise(k + 4255) * 6])
// Contrafortes de rocha saindo da parede, com a luz à esquerda e a sombra projetada à direita (x, largura, semente);
// ficam entre os relevos da soberba e longe da porta.
const BUTTRESSES: [number, number, number][] = [[12, 30, 4300], [220, 44, 4310], [672, 34, 4320]]
const buttress = (x: number, w: number, seed: number, top: number) => `M${x - w / 2} 300${samples(8).map((u, j) => `L${num(x - w / 2 + (noise(seed + j) - 0.5) * 8 + u * 4)} ${num(300 - u * (300 - top))}`).join('')}${samples(8).reverse().map((u, j) => `L${num(x + w / 2 + (noise(seed + j + 10) - 0.5) * 8 - u * 6)} ${num(300 - u * (300 - top))}`).join('')}Z`
const BUTTRESS_CRACKS = BUTTRESSES.map(([x, w, seed]) => samples(6).slice(1, -1).map((u, j) => `M${num(x - w / 2 + 2)} ${num(80 + u * 210)}l${num(w * 0.5)} ${num((noise(seed + j + 20) - 0.5) * 6)}l${num(w * 0.4)} ${num((noise(seed + j + 30) - 0.5) * 6)}`).join('')).join('')
const BLOCKS = Array.from({ length: 7 }, (_, k): [Pt, number, number, number] => [[40 + k * 100 + noise(k + 4330) * 40, 292], 12 + noise(k + 4335) * 10, 8 + noise(k + 4340) * 5, 4345 + k])
// Arbustos e capim na beira da cornija de cima e raízes descendo pela parede.
const EDGE_SHRUBS = samples(24).slice(1, -1).filter((_, j) => j % 3 !== 1).map((u, j): [number, number, number] => [u * W, j, 5 + noise(j + 4360) * 6])
const ROOTS = samples(14).slice(1, -1).map((u, j) => `M${num(u * W + noise(j + 4370) * 20)} 66q${num((noise(j + 4375) - 0.5) * 8)} ${num(10 + noise(j + 4380) * 14)} ${num((noise(j + 4385) - 0.5) * 6)} ${num(20 + noise(j + 4390) * 30)}`).join('')
const RUBBLE = Array.from({ length: 16 }, (_, k): [Pt, number] => [[noise(k + 4260) * W, 296 + noise(k + 4265) * 4], 3 + noise(k + 4270) * 5])

function Cliff({ stone, seam, k = 0 }: { stone: string; seam: string; k?: number }) {
  return (
    <g>
      <path d={CLIFF_TOP(k)} fill={stone} />
      {CLIFF_STAINS.map(([x, y, h], j) => <path key={j} d={`M${num(x - 3)} ${num(y)}q-2 ${num(h / 2)} 1 ${num(h)}h6q2 ${num(-h / 2)} -1 ${num(-h)}Z`} fill="#000000" opacity={0.08} />)}
      {CLIFF_STRATA.map((row, j) => (
        <g key={j}>
          <path d={`M${row.map(pt).join('L')}L${W} ${num(row[row.length - 1][1] + 7)}L0 ${num(row[0][1] + 7)}Z`} fill="#000000" opacity={0.14} />
          <path d={`M${row.map(pt).join('L')}`} fill="none" stroke="#FFFFFF" strokeWidth={0.8} opacity={0.14} transform="translate(0 -1.2)" />
        </g>
      ))}
      <path d={CLIFF_JOINTS} fill="none" stroke={seam} strokeWidth={0.7} opacity={0.5} />
      <path d={CLIFF_SEAMS} fill="none" stroke={seam} strokeWidth={0.8} opacity={0.4} />
      <path d={CLIFF_CRACKS} fill="none" stroke="#000000" strokeWidth={0.6} opacity={0.45} />
      {CLIFF_MOSS.map(([c, r], j) => <path key={j} d={blob(c, r, 1.6, 4280 + j, 0.6)} fill="#4A6A3A" opacity={0.55} />)}
      {/* A beira da cornija de cima, gasta e clara, e a escada talhada que sobe para ela. */}
      <path d={CLIFF_EDGE(k)} fill="none" stroke="#FFFFFF" strokeWidth={1.4} opacity={0.25} />
      <path d={CLIFF_EDGE(k)} fill="none" stroke="#000000" strokeWidth={3} opacity={0.15} transform="translate(0 3)" />
      <path d={samples(6).map((u, j) => `M${num(60 + u * 30)} ${num(300 - j * 6)}h14`).join('')} stroke={seam} strokeWidth={1.2} opacity={0.5} transform="translate(520 -30)" />
      {RUBBLE.map(([c, r], j) => <path key={j} d={blob(c, r, r * 0.6, 4290 + j, 0.4)} fill="#000000" opacity={0.18} />)}
      {BUTTRESSES.map(([x, w, seed]) => {
        const d = buttress(x, w, seed, 74 + k)
        return (
          <g key={x}>
            <path d={d} fill="#000000" opacity={0.18} transform="translate(9 3)" />
            <path d={d} fill={stone} />
            <path d={`M${x - w / 2 + 3} 300V${80 + k}`} stroke="#FFFFFF" strokeWidth={w * 0.25} opacity={0.12} />
            <path d={`M${x + w * 0.15} 300V${80 + k}`} stroke="#000000" strokeWidth={w * 0.35} opacity={0.14} />
            <path d={d} fill="none" stroke={seam} strokeWidth={0.8} opacity={0.6} />
          </g>
        )
      })}
      <path d={BUTTRESS_CRACKS} fill="none" stroke={seam} strokeWidth={0.7} opacity={0.6} />
      {BLOCKS.map(([[x, y], rx, ry, seed], j) => (
        <g key={j}>
          <ellipse cx={x + 3} cy={y + ry * 0.7} rx={rx * 1.1} ry={2.6} fill="#000000" opacity={0.25} />
          <path d={blob([x, y], rx, ry, seed, 0.35)} fill={stone} stroke={seam} strokeWidth={0.6} />
          <path d={blob([x - rx * 0.25, y - ry * 0.35], rx * 0.55, ry * 0.4, seed + 20, 0.4)} fill="#FFFFFF" opacity={0.18} />
        </g>
      ))}
      <path d={ROOTS} fill="none" stroke="#3A4A2A" strokeWidth={0.8} opacity={0.6} transform={`translate(0 ${k})`} />
      {EDGE_SHRUBS.map(([x, j, r]) => {
        const y = 64 + k + noise(Math.round((x / W) * 23) - 1 + 3500 + k) * 16 + 2
        return (
          <g key={j}>
            <path d={blob([x, y - r * 0.4], r * 1.4, r * 0.8, 4400 + j, 0.5)} fill="#2E4A26" />
            <path d={blob([x - r * 0.3, y - r * 0.7], r * 0.8, r * 0.4, 4430 + j, 0.5)} fill="#5A7A3A" opacity={0.8} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * A águia de penas de ouro do sonho de Dante antes da porta (Purgatório IX, 19-33), girando alta no céu: no sonho ela o
 * leva ao fogo, e acordado ele sabe que foi Lúcia quem o carregou até ali enquanto dormia, e que ela subiu de volta
 * quando o dia clareou (IX, 52-63).
 */
function DreamEagle() {
  return (
    <g className={STILL ? undefined : 'purg-circle'} style={vars({ transformOrigin: '200px 70px' })}>
      <g transform="translate(260 60)">
        <path d="M0 0Q-10 -8 -24 -4Q-14 -2 -8 2Q-16 4 -22 10Q-8 6 0 2Q8 6 22 10Q16 4 8 2Q14 -2 24 -4Q10 -8 0 0Z" fill="#E8B848" stroke="#8A6A10" strokeWidth={0.5} />
        <path d="M-20 -4.6l-3 -2M-16 -3.4l-2 -3M20 -4.6l3 -2M16 -3.4l2 -3M-18 8l-3 2M18 8l3 2" stroke="#8A6A10" strokeWidth={0.5} />
        <path d="M-2 2L0 8L2 2Z" fill="#C8962A" />
        <circle cx={0} cy={-1.6} r={1.6} fill="#F8D870" />
      </g>
    </g>
  )
}

function Lucia() {
  return (
    <g className={STILL ? undefined : 'purg-lucia'}>
      <circle cx={90} cy={40} r={22} fill="url(#purg-star)" />
      <Soul x={90} y={54} h={20} fill="#FFFFFF">
        <path d="M-3 -10Q-6 0 -4 10M3 -10Q6 0 4 10" fill="none" stroke="#F8E8C8" strokeWidth={0.5} />
      </Soul>
      <path d="M90 56Q84 140 120 200Q140 240 150 290" fill="none" stroke="#FFF4D8" strokeWidth={0.8} strokeDasharray="1 4" opacity={0.6} />
    </g>
  )
}

// O sol já alto, a segunda hora do dia, quando Dante acorda diante da porta (Purgatório IX, 44).
function MorningSun() {
  return (
    <g>
      <circle cx={600} cy={34} r={70} fill="url(#purg-sun)" />
      {samples(13).map((u, k) => <path key={k} d={`M600 34L${num(600 + Math.cos(u * Math.PI * 2) * 60)} ${num(34 + Math.sin(u * Math.PI * 2) * 60)}`} stroke="#FFF4D8" strokeWidth={k % 2 ? 2 : 0.8} opacity={0.25} />)}
      <circle cx={600} cy={34} r={12} fill="#FFF4D8" />
    </g>
  )
}

function GateRegion({ speed }: { speed: number }) {
  return (
    <g>
      <rect width={W} height={H} fill="url(#purg-sky-day)" />
      <MorningSun />
      <Clouds y={120} seed={3560} />
      <Lucia />
      <DreamEagle />
      <Layer speed={speed} factor={0.2}><Cliff stone="#5A5650" seam="#2A2824" /></Layer>
      <Layer speed={speed} factor={0.45}><Gate /></Layer>
      <Ledge speed={speed} stone="#6A6458" edge="#9A9286" />
    </g>
  )
}

// Nuvens claras e baixas (estão abaixo do monte), em faixas.
function Clouds({ y, seed, fill = '#FFFFFF', opacity = 0.5 }: { y: number; seed: number; fill?: string; opacity?: number }) {
  return <g opacity={opacity}>{[0, 1, 2, 3].map((k) => <path key={k} d={blob([60 + k * 190 + noise(seed + k) * 40, y + noise(seed + k + 10) * 30], 70, 9, seed + k * 7, 0.4)} fill={fill} />)}</g>
}

// Chão da cornija: as lajes gastas, com as rachaduras, o musgo nas juntas e os seixos; a beira com a luz em cima.
const SLAB_JOINTS = samples(14).slice(1).map((u, k) => `M${num(u * W)} 300l${num(-4 + noise(k + 3600) * 8)} 30`).join('') + `M0 314H${W}` +
  samples(14).slice(1).map((u, k) => `M${num(u * W + 24)} 314l${num(-3 + noise(k + 3610) * 6)} 16`).join('')
const SLAB_CRACKS = Array.from({ length: 8 }, (_, k) => `M${num(noise(k + 3620) * W)} ${num(302 + noise(k + 3625) * 10)}l${num(4 + noise(k + 3630) * 4)} 3l3 -2l4 4`).join('')
const SLAB_MOSS = Array.from({ length: 12 }, (_, k): Pt => [noise(k + 3640) * W, 313.4 + (k % 2) * 0.4])
const SLAB_PEBBLES = Array.from({ length: 20 }, (_, k): [Pt, number] => [[noise(k + 3650) * W, 304 + noise(k + 3655) * 24], 0.8 + noise(k + 3660) * 1.6])

function Ledge({ speed, stone, edge }: { speed: number; stone: string; edge: string }) {
  return (
    <Layer speed={speed} factor={1}>
      <rect y={300} width={W} height={30} fill={stone} />
      <rect y={300} width={W} height={4} fill="#000000" opacity={0.12} transform="translate(0 2)" />
      <path d={`M0 300H${W}`} stroke={edge} strokeWidth={1.2} />
      <path d={SLAB_JOINTS} fill="none" stroke="#000000" strokeWidth={0.6} opacity={0.22} />
      <path d={SLAB_CRACKS} fill="none" stroke="#000000" strokeWidth={0.4} opacity={0.3} />
      {SLAB_MOSS.map(([x, y], k) => <path key={k} d={`M${num(x)} ${num(y)}h${num(6 + (k % 3) * 3)}`} stroke="#4A6A3A" strokeWidth={1.2} opacity={0.5} />)}
      {SLAB_PEBBLES.map(([[x, y], r], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(r)} ry={num(r * 0.6)} fill={k % 2 ? '#FFFFFF' : '#000000'} opacity={0.15} />)}
    </Layer>
  )
}

/* ------------------------------------------------------------------ Cornijas ------------------------------------------------------------------ */

// Céu, pedra e vinco de cada cornija, da soberba à luxúria: as horas passam enquanto ele sobe.
const TERRACES = [
  { sky: 'day', stone: '#E2DED4', seam: '#A8A498', floor: '#D0CCC0' },
  { sky: 'day', stone: '#5A6A7A', seam: '#2A3440', floor: '#6A7480' },
  { sky: 'dusk', stone: '#3A3834', seam: '#1A1816', floor: '#4A4640' },
  { sky: 'night', stone: '#2A2E3A', seam: '#12141C', floor: '#2E323E' },
  { sky: 'dawn', stone: '#7A7064', seam: '#3A342C', floor: '#867C70' },
  { sky: 'day', stone: '#8A8070', seam: '#4A4438', floor: '#968C7C' },
  { sky: 'dusk', stone: '#7A5A4A', seam: '#3A2418', floor: '#8A6A56' },
]

/*
 * Os relevos de mármore da soberba, exemplos de humildade tão vivos que pareciam falar (Purgatório X, 34-93): a
 * Anunciação, com o anjo dizendo "Ave" e Maria respondendo "Ecce ancilla Dei"; Davi dançando de túnica curta diante da
 * arca levada no carro, e Micol olhando da janela, desdenhosa; e Trajano a cavalo, com as águias de ouro nos
 * estandartes, parando pela viúva que chora agarrada ao freio.
 */
// Uma figura talhada em relevo: a sombra embaixo à direita, o corpo de mármore e a luz na borda de cima.
function Carved({ d, limbs }: { d: string; limbs?: string }) {
  return (
    <g>
      <path d={d} fill="#7A766C" transform="translate(1.4 1.6)" opacity={0.6} />
      {limbs && <path d={limbs} fill="none" stroke="#7A766C" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" transform="translate(1.4 1.6)" opacity={0.6} />}
      {limbs && <path d={limbs} fill="none" stroke="#F8F6F0" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
      <path d={d} fill="#F8F6F0" stroke="#C8C4BA" strokeWidth={0.5} />
      <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={0.9} transform="translate(-0.6 -0.6)" opacity={0.8} />
    </g>
  )
}

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`

function Panel({ x, title, children }: { x: number; title: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x} 80)`}>
      <rect x={-72} y={-6} width={144} height={132} fill="#D0CCC2" stroke="#7A766C" strokeWidth={1} />
      <path d={samples(34).map((u) => `M${num(-70 + u * 140)} -4v3.4`).join('')} stroke="#9A968C" strokeWidth={1.6} />
      <rect x={-68} y={2} width={136} height={120} fill="#ECE8E0" stroke="#A8A498" strokeWidth={1.2} />
      <rect x={-64} y={6} width={128} height={112} fill="#E2DED4" />
      <rect x={-64} y={6} width={128} height={8} fill="#000000" opacity={0.08} />
      <rect x={-64} y={6} width={4} height={112} fill="#000000" opacity={0.06} />
      {children}
      <text y={114} textAnchor="middle" fill="#9A968C" fontSize={5} fontStyle="italic" fontFamily="serif" letterSpacing={0.6}>{title}</text>
    </g>
  )
}

function Reliefs() {
  return (
    <g>
      <Panel x={100} title="Ave · Ecce ancilla Dei">
        <Carved d="M-50 108L-42 66Q-40 56 -32 54Q-24 56 -22 64L-16 108Z" limbs="M-25 64Q-14 56 -6 48" />
        <Carved d="M-36 56Q-60 34 -54 12Q-48 30 -40 42Q-46 24 -38 14Q-36 36 -32 52Z" />
        <Carved d={ring(-32, 46, 6)} />
        <path d="M-38 70L-44 106M-32 66L-34 106M-26 70L-22 106" stroke="#C8C4BA" strokeWidth={0.6} />
        <path d={ring(-32, 46, 9)} fill="none" stroke="#B8B4AA" strokeWidth={0.6} />
        <Carved d="M-5 108L-7 96H7L5 108ZM-1.2 96V60H1.2V96Z" />
        <Carved d={`${ring(0, 56, 3.4)}${ring(-4, 66, 2.6)}${ring(4, 72, 2.6)}`} />
        <Carved d="M14 108V82H46V108Z" />
        <Carved d="M20 108Q18 82 24 72Q28 64 34 64Q40 66 40 76L44 108Z" limbs="M26 76Q30 82 34 80" />
        <Carved d="M24 58Q25 44 32 44Q39 44 40 58L41 70Q32 64 23 68Z" />
        <Carved d={ring(32, 56, 5.4)} />
        <path d="M26 80L24 106M32 78L34 106M38 80L42 106" stroke="#C8C4BA" strokeWidth={0.6} />
        <Carved d="M-6 22Q0 16 6 22Q2 20 0 26Q-2 20 -6 22Z" />
      </Panel>
      <Panel x={340} title="Davi diante da arca">
        <Carved d={`M-62 94H-14V86H-62ZM-56 86V64H-20V86Z${ring(-52, 100, 6)}${ring(-24, 100, 6)}`} />
        <Carved d="M-56 64Q-46 52 -40 62Q-34 52 -20 64Z" />
        <Carved d="M4 76Q2 64 8 58Q14 58 16 66L20 78Q12 76 4 76Z" limbs="M8 76L0 94L-2 100M16 76L24 88L30 90M6 62L-2 50M14 62L22 48" />
        <Carved d={ring(10, 52, 5)} />
        <Carved d="M30 12H60V46H30ZM34 16V42H56V16Z" />
        <Carved d="M39 42Q40 32 45 32Q50 32 51 42Z" />
        <Carved d={ring(45, 28, 4)} />
        <Carved d="M-12 108L-10 88Q-8 82 -4 82Q0 82 0 88L2 108Z" />
        <Carved d={ring(-5, 78, 3.4)} />
      </Panel>
      <Panel x={580} title="Trajano e a viúva">
        <Carved d="M-32 80Q-34 66 -22 64H12Q20 64 22 72L20 80Z" limbs="M-26 80L-30 104M-18 80L-14 104M12 80L8 104M18 78L26 98" />
        <Carved d="M-28 70Q-38 54 -46 54Q-50 56 -48 60L-38 66Z" />
        <Carved d="M-10 64L-8 44Q-6 38 0 38Q4 40 4 46L6 64Z" limbs="M-4 46L-20 54" />
        <Carved d={ring(-2, 32, 5)} />
        <path d="M-7 28L-2 24L3 28" fill="none" stroke="#A8A498" strokeWidth={0.8} />
        {[14, 30, 46].map((bx) => <Carved key={bx} d={`M${bx - 1} 70V12H${bx + 1}V70ZM${bx - 7} 16Q${bx} 6 ${bx + 7} 16Q${bx + 3} 14 ${bx} 22Q${bx - 3} 14 ${bx - 7} 16Z`} />)}
        <Carved d="M-62 108Q-64 92 -58 86Q-52 84 -50 92L-46 108Z" limbs="M-54 92L-46 64" />
        <Carved d={ring(-56, 80, 4.4)} />
        <path d="M-57 82v4M-55 82v3" stroke="#A8C8E8" strokeWidth={0.5} />
      </Panel>
    </g>
  )
}

/*
 * As almas da soberba, dobradas sob pedras, umas maiores, outras menores, de joelhos contra o peito como as figuras que
 * sustentam um teto, e a mais paciente parece dizer chorando "não aguento mais" (Purgatório X, 130-139).
 */
const STONE_SIZES = [1, 1.3, 0.85, 1.15]

function Bearer({ x, k }: { x: number; k: number }) {
  const s = STONE_SIZES[k]
  return (
    <g transform={`translate(${x} 300) scale(1.8)`}>
      <ellipse rx={16 * s} ry={1.6} fill="#000000" opacity={0.25} />
      <path d="M5 0L3 -6L-3 -8L-6 0" fill="none" stroke="#A8A090" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
      <path d="M8 -4Q12 -14 4 -20Q-4 -24 -10 -16Q-12 -12 -8 -8L-2 -6Z" fill="#B8B0A0" stroke="#4A443A" strokeWidth={0.5} />
      <path d="M6 -8Q4 -14 -2 -17M2 -6Q0 -12 -6 -14" fill="none" stroke="#8A8274" strokeWidth={0.4} />
      <circle cx={-10} cy={-9} r={2.6} fill="#C8B49A" stroke="#4A443A" strokeWidth={0.4} />
      <path d="M-12.4 -10.4Q-10 -12.6 -7.8 -10.6" fill="none" stroke="#5A4A3A" strokeWidth={0.8} />
      <path d="M-11.4 -7.4l-0.2 1.6M-11.6 -4.6l-0.2 1.4" stroke="#A8C8E8" strokeWidth={0.5} strokeLinecap="round" />
      <path d="M-7 -15Q-11 -21 -9 -26M5 -18Q9 -24 7 -28" fill="none" stroke="#B8B0A0" strokeWidth={1.6} strokeLinecap="round" />
      <g transform={`translate(0 -20) scale(${s}) translate(0 -10)`}>
        <path d={blob([0, 0], 15, 11, 3700 + k, 0.3)} fill="#8A867C" stroke="#3A362E" strokeWidth={0.6} />
        <path d={blob([2, 5], 12, 4, 3705 + k, 0.3)} fill="#000000" opacity={0.18} />
        <path d="M-11 -5q8 -6 18 -3" fill="none" stroke="#E0DCD2" strokeWidth={0.8} opacity={0.7} />
        <path d="M-4 3l3 -5l4 2l2 -4M6 6l2 -3" fill="none" stroke="#3A362E" strokeWidth={0.5} />
      </g>
    </g>
  )
}

function Burdened() {
  return (
    <g>
      {[50, 236, 440, 620].map((x, k) => <Bearer key={k} x={x} k={k} />)}
    </g>
  )
}

/*
 * A inveja: as almas de cilício, sentadas contra a pedra lívida e encostadas umas nas outras, de pálpebras costuradas com
 * arame (Purgatório XIII, 58-72); no ar, as vozes que passam voando sem ninguém ver quem fala (XIII, 25-36).
 */
const VOICES = ['Vinum non habent', 'Io sono Oreste', 'Amate da cui male aveste']
function Blind({ x, lean, k }: { x: number; lean: number; k: number }) {
  const censored = useContext(Censored)
  return (
    <g transform={`translate(${x} 300) scale(1.75)`}>
      <g transform={`rotate(${lean} 0 -4)`}>
        <path d="M2 0Q8 -5 13 0Z" fill="#5E5A54" stroke="#2A2824" strokeWidth={0.4} />
        <path d="M-6 0Q-7 -10 -4 -16Q0 -19 4 -16Q7 -10 6 0Z" fill="#5E5A54" stroke="#2A2824" strokeWidth={0.5} />
        <path d="M-5 -12l2 2M-4 -8l2 2M0 -14l2 2M1 -9l2 2M-3 -4l2 2M2 -4l2 2M-1 -6l2 2M4 -11l1.4 1.4" stroke="#3A3632" strokeWidth={0.4} />
        <path d={k % 2 ? 'M4 -15Q10 -16 13 -14' : 'M-4 -15Q-10 -16 -13 -14'} fill="none" stroke="#5E5A54" strokeWidth={1.8} strokeLinecap="round" />
        <circle cy={-19.6} r={3.4} fill="#B0A69C" stroke="#2A2824" strokeWidth={0.4} />
        <path d="M-2.4 -18.4Q-2 -17 -1.4 -16.6M2.4 -18.4Q2 -17 1.4 -16.6" fill="none" stroke="#7A7068" strokeWidth={0.35} />
        {/* As pálpebras costuradas com arame e as lágrimas espremidas pela costura horrível (XIII, 70-84). */}
        <path d="M-2.6 -20.2h2M0.6 -20.2h2" stroke="#3A2A24" strokeWidth={0.5} />
        <path d="M-2.4 -21l0.5 1.6M-1.4 -21l0.5 1.6M0.8 -21l0.5 1.6M1.8 -21l0.5 1.6" stroke="#9A9AA4" strokeWidth={0.3} />
        <path d="M-1.6 -19.4q-0.5 2 0 4.4M1.6 -19.4q0.5 2 0 4.4" fill="none" stroke={censored ? '#A8C0D8' : '#8A2A2A'} strokeWidth={0.4} />
        <path d="M-1.2 -16.8q1.2 -1 2.4 0" fill="none" stroke="#3A2A24" strokeWidth={0.4} />
        <path d="M-4.4 -15Q-5.4 -24 0 -24.6Q5.4 -24 4.4 -15Q3.6 -19 3 -21Q0 -23 -3 -21Q-3.6 -19 -4.4 -15Z" fill="#4E4A44" stroke="#2A2824" strokeWidth={0.4} />
      </g>
    </g>
  )
}

function Envious() {
  return (
    <g>
      {[[44, -8], [70, 4], [96, 10], [290, -6], [316, 8], [486, -10], [512, 2], [538, 8], [564, 14]].map(([x, lean], k) => <Blind key={k} x={x} lean={lean} k={k} />)}
    </g>
  )
}
function Voices() {
  if (STILL) return null
  return (
    <g>
      {VOICES.map((v, k) => (
        <text key={k} className="purg-voice" x={W} y={70 + k * 30} fill="#F8F4E8" fontSize={9} fontStyle="italic" fontFamily="serif" style={vars({ animationDelay: `${-k * 3}s` })}>{v}</text>
      ))}
    </g>
  )
}

// A fumaça da ira, escura e áspera como nenhuma noite (Purgatório XVI, 1-7), em rolos que vão e vêm.
const FOG = Array.from({ length: 14 }, (_, k): [Pt, number, number] => [[noise(k + 3800) * W, 60 + noise(k + 3810) * 240], 60 + noise(k + 3820) * 60, 18 + noise(k + 3830) * 20])
// Na fumaça, os vultos que rezam em coro e Marco Lombardo, que fala sem ser visto (Purgatório XVI, 25-45).
const FOG_SWIRLS = Array.from({ length: 12 }, (_, k) => {
  const [x, y] = [noise(k + 3870) * W, 70 + noise(k + 3875) * 220]
  return `M${num(x)} ${num(y)}q12 -8 22 0t20 2q6 -6 2 -10`
}).join('')
const BILLOWS = Array.from({ length: 22 }, (_, k): [Pt, number, number] => [[(k % 11) * 66 + noise(k + 3900) * 40, 110 + Math.floor(k / 11) * 110 + noise(k + 3905) * 60], 40 + noise(k + 3910) * 30, 20 + noise(k + 3915) * 14])

function Smoke() {
  return (
    <g>
      <rect width={W} height={H} fill="#1A1816" opacity={0.3} />
      {BILLOWS.map(([[x, y], rx, ry], k) => (
        <g key={k} className={STILL ? undefined : 'purg-fog'} style={vars({ animationDelay: `${num(-noise(k + 3880) * 9)}s`, animationDuration: '14s' })}>
          <path d={blob([x, y + ry * 0.3], rx, ry, 3920 + k, 0.4)} fill="#141210" opacity={0.55} />
          <path d={blob([x, y], rx * 0.9, ry * 0.85, 3950 + k, 0.4)} fill="#46423C" opacity={0.6} />
          <path d={blob([x - rx * 0.2, y - ry * 0.4], rx * 0.5, ry * 0.35, 3980 + k, 0.45)} fill="#8A8478" opacity={0.3} />
        </g>
      ))}
      {[[90, 0.7], [160, 0.55], [400, 0.65], [470, 0.5], [610, 0.6]].map(([x, o], k) => (
        <g key={k} opacity={o}>
          <Soul x={x} y={298} h={28} bend={k % 2 ? 6 : -4} fill="#6A645A">
            <path d="M-2 -10Q-2 -14 0 -16Q2 -14 2 -10" fill="none" stroke="#6A645A" strokeWidth={1.2} />
          </Soul>
        </g>
      ))}
      {/* Dante de olhos fechados, com a mão no ombro de Virgílio, que o guia pela fumaça (XVI, 7-15). */}
      <Soul x={300} y={298} h={28} fill="#4A4A5A" />
      <Soul x={316} y={298} h={27} bend={6} fill="#9A2A24">
        <path d="M-2 -12L-14 -20" stroke="#9A2A24" strokeWidth={1.4} strokeLinecap="round" />
      </Soul>
      {FOG.map(([c, rx, ry], k) => (
        <ellipse key={k} className={STILL ? undefined : 'purg-fog'} cx={c[0]} cy={c[1]} rx={rx} ry={ry} fill="url(#purg-fog)" opacity={0.6} style={vars({ animationDelay: `${num(-noise(k + 3840) * 9)}s` })} />
      ))}
      <path d={FOG_SWIRLS} fill="none" stroke="#8A8478" strokeWidth={1.4} opacity={0.35} />
      <text x={180} y={150} fill="#B8B2A6" fontSize={8} fontStyle="italic" fontFamily="serif" opacity={0.7}>Agnus Dei, qui tollis peccata mundi</text>
      <text x={430} y={226} fill="#C8C2B6" fontSize={7} fontStyle="italic" fontFamily="serif" opacity={0.6}>Lombardo fui, e fu&apos; chiamato Marco</text>
    </g>
  )
}

// A preguiça, à noite: a multidão correndo pela cornija, curvada para a frente, gritando os exemplos de pressa
// (Purgatório XVIII, 94-105), sob a lua alta, vermelha como um balde em brasa (XVIII, 76-78).
function Runner({ x, leader }: { x: number; leader?: boolean }) {
  return (
    <g transform={`translate(${num(x)} 300) scale(1.75)`}>
      <path d="M8 -20h9M10 -16h12M9 -12h8M7 -7h10" stroke="#C8C4BA" strokeWidth={0.5} opacity={0.4} />
      <path d="M0 -10L-6 -5L-9 0M0 -10L4 -5L9 -3" fill="none" stroke="#6A6458" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-3 -10Q-7 -18 -3 -23Q1 -25 4 -21Q5 -15 4 -10Z" fill="#9A9488" stroke="#3A362E" strokeWidth={0.4} />
      <path d="M3 -13Q8 -14 11 -10Q7 -11 4 -10Z" fill="#9A9488" stroke="#3A362E" strokeWidth={0.3} />
      <path d="M-2 -20L-8 -15M1 -21L6 -24" fill="none" stroke="#9A9488" strokeWidth={1.3} strokeLinecap="round" />
      <circle cx={-4} cy={-25} r={2.4} fill="#C8B49A" stroke="#3A362E" strokeWidth={0.35} />
      {leader && <ellipse cx={-6} cy={-24.4} rx={0.6} ry={0.9} fill="#2A1E16" />}
      {leader && <path d="M-8 -26l-3 -1M-8 -24.6h-3.4M-8 -23.2l-3 1" stroke="#E8E0D0" strokeWidth={0.4} />}
    </g>
  )
}

function Running() {
  return (
    <g className={STILL ? undefined : 'purg-run'}>
      <Runner x={30} leader />
      <Runner x={64} leader />
      {samples(8).slice(1).map((u, k) => <Runner key={k} x={110 + u * 520 + (noise(k + 3890) - 0.5) * 20} />)}
      <text x={60} y={250} fill="#E8E0D0" fontSize={8} fontStyle="italic" fontFamily="serif" opacity={0.7}>Maria corse con fretta a la montagna</text>
    </g>
  )
}

// A avareza: as almas deitadas de bruços, de mãos e pés atados, chorando com o rosto na terra (Purgatório XIX, 70-75).
function Prone({ x, k }: { x: number; k: number }) {
  return (
    <g transform={`translate(${x} 300) scale(1.9)`}>
      <ellipse cx={-18} cy={0.2} rx={3.4} ry={0.7} fill="#8AA8C8" opacity={0.55} />
      <g className={STILL ? undefined : 'purg-sob'} style={vars({ animationDelay: `${-k * 0.7}s` })}>
        <path d="M-12 0Q-13 -4 -8 -4.6Q0 -5.6 8 -4Q13 -3.6 14 0Z" fill="#4A3E30" stroke="#2A2620" strokeWidth={0.4} />
        <path d="M-6 -4.4Q0 -3 6 -4.2M-2 -5Q2 -2 4 0" fill="none" stroke="#6A5A48" strokeWidth={0.35} />
      </g>
      <path d="M-10 -2.6L-22 -1.4" stroke="#C8B4A0" strokeWidth={1.2} strokeLinecap="round" />
      <circle cx={-14.6} cy={-2} r={2.4} fill="#2A1E16" stroke="#2A2620" strokeWidth={0.35} />
      <path d="M-16.6 -3.4Q-14.6 -4.8 -12.6 -3.6" fill="none" stroke="#3A2E22" strokeWidth={0.8} />
      {/* Atados de pés e mãos: as cordas nos pulsos e nos tornozelos. */}
      <path d="M-20.6 -2.6v2.4M-19.6 -2.6v2.4M12.4 -3.4v3.4M13.4 -3.2v3.2" stroke="#8A6A3A" strokeWidth={0.6} />
      <path d="M-20.2 -0.2q-4 2 -8 1M13 0q3 2 8 1" fill="none" stroke="#8A6A3A" strokeWidth={0.4} />
    </g>
  )
}

function Prostrate() {
  return (
    <g>
      {[60, 190, 300, 440, 570].map((x, k) => <Prone key={k} x={x} k={k} />)}
      <text x={210} y={262} fill="#3A342C" fontSize={8} fontStyle="italic" fontFamily="serif" opacity={0.75}>Adhaesit pavimento anima mea</text>
    </g>
  )
}

/*
 * A gula: a árvore de frutos de cheiro doce que vai se estreitando para baixo, para ninguém subir, com a água clara
 * caindo da rocha sobre as folhas (Purgatório XXII, 130-138), e as almas magras olhando para cima, de órbitas como anéis
 * sem pedra (XXIII, 31).
 */
function Tree({ x }: { x: number }) {
  return (
    <g>
      <ellipse cx={x} cy={110} rx={60} ry={30} fill="url(#purg-star)" opacity={0.3} />
      <path d={`M${x - 3} 300L${x - 1.6} 200L${x + 1.6} 200L${x + 3} 300Z`} fill="#4A3A2A" />
      <path d={[0, 1, 2, 3, 4].map((k) => `M${x} ${206 - k * 22}l${-(10 + k * 9)} ${-8 - k}M${x} ${206 - k * 22}l${10 + k * 9} ${-8 - k}`).join('') + `M${x} 200V100`} stroke="#4A3A2A" strokeWidth={1.2} />
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <path d={blob([x, 200 - k * 22], 14 + k * 9, 10, 3900 + k, 0.4)} fill={k % 2 ? '#3A6A2A' : '#4A7A34'} stroke="#2A4A1A" strokeWidth={0.6} />
          <path d={blob([x - 2, 196 - k * 22], 10 + k * 6, 5, 3905 + k, 0.4)} fill="#6A9A4A" opacity={0.5} />
        </g>
      ))}
      {Array.from({ length: 20 }, (_, k) => (
        <g key={k}>
          <circle cx={num(x + (noise(k + 3910) - 0.5) * (20 + (k % 5) * 16))} cy={num(204 - (k % 5) * 22 + (noise(k + 3920) - 0.5) * 8)} r={2.2} fill={k % 3 ? '#E06A2A' : '#F0B03A'} />
          <circle cx={num(x + (noise(k + 3910) - 0.5) * (20 + (k % 5) * 16) - 0.6)} cy={num(203.4 - (k % 5) * 22 + (noise(k + 3920) - 0.5) * 8)} r={0.6} fill="#FFF4D8" opacity={0.8} />
        </g>
      ))}
      <path className={STILL ? undefined : 'purg-flow'} d={`M${x + 50} 64Q${x + 40} 80 ${x + 30} 112M${x + 56} 64Q${x + 46} 84 ${x + 40} 120`} fill="none" stroke="#C8E4F8" strokeWidth={1.4} strokeDasharray="4 6" opacity={0.85} />
      {[0, 1, 2, 3].map((k) => <circle key={k} className={STILL ? undefined : 'purg-twinkle'} cx={x + 20 + k * 8} cy={116 + k * 10} r={0.8} fill="#E8F4FF" />)}
    </g>
  )
}
// Ossos cobertos de pele, de olhos fundos como anéis sem pedra, em que se lê "OMO" no rosto (Purgatório XXIII, 22-36).
function Gaunt({ x, k }: { x: number; k: number }) {
  return (
    <g transform={`translate(${x} 300) scale(1.8)`}>
      <path d="M-1.6 0L-1.2 -9M1.6 0L1.2 -9" stroke="#B8A890" strokeWidth={1} strokeLinecap="round" />
      <path d="M-1.6 -4.6h0.6M1 -4.6h0.6" stroke="#6A5A48" strokeWidth={0.8} />
      <path d="M-3 -9L-2.6 -12H2.6L3 -9L1 -7.6L0 -9.4L-1 -7.6Z" fill="#6A6050" />
      <path d="M-2.6 -12L-3 -19Q0 -20.6 3 -19L2.6 -12Q0 -11 -2.6 -12Z" fill="#B8A890" stroke="#5A4A38" strokeWidth={0.35} />
      <path d="M-2.4 -17.6q2.4 1 4.8 0M-2.4 -16.2q2.4 1 4.8 0M-2.4 -14.8q2.4 1 4.8 0M0 -18.6V-12.6" fill="none" stroke="#6A5A48" strokeWidth={0.3} />
      <path d={k % 2 ? 'M-2.8 -18.4L-5 -24L-4.4 -29M2.8 -18.4L5 -24L4.4 -29' : 'M-2.8 -18.4L-4.6 -14L-4 -11M2.8 -18.4L5 -24L4.6 -29'} fill="none" stroke="#B8A890" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M-2.2 -20Q-2.6 -24 0 -24.6Q2.6 -24 2.2 -20Q1.4 -18.2 0 -18Q-1.4 -18.2 -2.2 -20Z" fill="#C8B89C" stroke="#5A4A38" strokeWidth={0.35} />
      <circle cx={-1} cy={-21.8} r={0.7} fill="#1A120C" />
      <circle cx={1} cy={-21.8} r={0.7} fill="#1A120C" />
      <path d="M0 -21.4v1.6M-0.5 -19.2h1" stroke="#5A4A38" strokeWidth={0.3} />
      <path d="M-2 -21Q-1.6 -19.6 -1.2 -19.4M2 -21Q1.6 -19.6 1.2 -19.4" fill="none" stroke="#8A7A60" strokeWidth={0.3} />
    </g>
  )
}

function Starved() {
  return (
    <g>
      {[[128, 0], [162, 1], [206, 0], [418, 1], [454, 0], [494, 1]].map(([x, k]) => <Gaunt key={x} x={x} k={k} />)}
    </g>
  )
}

/*
 * A luxúria: o muro de fogo que sai da parede e cobre a cornija, deixando livre só a beira, com as almas andando dentro
 * das chamas (Purgatório XXV, 109-117), e o anjo do lado de fora cantando "Beati mundo corde" (XXVII, 6-8). Ele passa
 * pelo fogo: as chamas da frente também ardem.
 */
// O fogo só ocupa a cornija até antes do anjo, que fica do lado de fora, na beira livre.
const FIRE_END = 584
// As línguas de fogo: posição, altura, largura, quanto a ponta tomba com o vento que vem da beira, duração.
const TONGUES = Array.from({ length: 46 }, (_, k): [number, number, number, number, number] => [k * 13 + noise(k + 4000) * 10 - 4, 110 + noise(k + 4010) * 110, 9 + noise(k + 4020) * 9, (noise(k + 4030) - 0.5) * 34, 0.5 + noise(k + 4040) * 0.5])
const FIRE_SHEET = `M0 300V120${samples(16).slice(1).map((u, k) => `Q${num(u * FIRE_END - 18)} ${num(70 + noise(k + 4050) * 40)} ${num(u * FIRE_END)} ${num(110 + noise(k + 4055) * 50 + u * u * 80)}`).join('')}L${FIRE_END + 8} 300Z`
// As brasas que sobem do fogo: posição, duração, atraso, raio.
const EMBERS = Array.from({ length: 40 }, (_, k): [number, number, number, number, number] => [noise(k + 4060) * FIRE_END, 150 + noise(k + 4065) * 140, 2 + noise(k + 4070) * 3, noise(k + 4075) * 4, 0.6 + noise(k + 4080) * 1.2])
// A fumaça escura que o fogo solta lá em cima, contra a rocha.
const FIRE_SMOKE = Array.from({ length: 13 }, (_, k): [number, number, number] => [k * 46 + noise(k + 4085) * 30, 56 + noise(k + 4090) * 40, 26 + noise(k + 4095) * 22])

function Flame({ x, h, w, dur, lean = 0, base = 300 }: { x: number; h: number; w: number; dur: number; lean?: number; base?: number }) {
  return (
    <g transform={`translate(${num(x)} ${base})`}>
      {[[h, w, 0], [h * 0.7, w * 0.65, 1], [h * 0.4, w * 0.35, 2]].map(([fh, fw, j]) => {
        const t = lean * (1 - j * 0.3)
        return (
          <path key={j} d={`M${num(-fw)} 0C${num(-fw)} ${num(-fh * 0.45)} ${num(t * 0.4 - fw * 0.6)} ${num(-fh * 0.7)} ${num(t)} ${num(-fh)}C${num(t * 0.4 + fw * 0.2)} ${num(-fh * 0.62)} ${num(fw)} ${num(-fh * 0.4)} ${num(fw)} 0Z`} fill={`url(#purg-flame-${j})`}>
            {!STILL && <animateTransform attributeName="transform" type="scale" values={`1 1;${num(1.08 - j * 0.04)} 0.86;0.92 1.14;1 1`} dur={`${num(dur + j * 0.1)}s`} repeatCount="indefinite" />}
          </path>
        )
      })}
    </g>
  )
}

// Uma alma ardendo dentro do fogo, escura contra o clarão, com os braços erguidos.
function Burning({ x, bend = 0 }: { x: number; bend?: number }) {
  return (
    <g>
      <Soul x={x} y={298} h={30} bend={bend} fill="#1A0A06">
        <path d="M-2 -13L-7 -22M2 -13L7 -22" stroke="#1A0A06" strokeWidth={1.6} strokeLinecap="round" />
      </Soul>
    </g>
  )
}

function FireWall() {
  return (
    <g>
      <rect y={40} width={W} height={260} fill="url(#purg-firelight)" />
      {FIRE_SMOKE.map(([x, y, r], k) => <path key={k} d={blob([x, y], r * 0.6, r * 0.5, 4130 + k, 0.5)} fill="#3A2420" opacity={0.25} />)}
      <path d={FIRE_SHEET} fill="url(#purg-firesheet)" />
      {TONGUES.filter((_, k) => k % 3 !== 1).map(([x, h, w, lean, dur], k) => <Flame key={k} x={x} h={h * (k % 2 ? 0.7 : 1.15)} w={w + 5} lean={lean} dur={dur} />)}
      {[120, 360, 540].map((x) => <Burning key={x} x={x} />)}
      <Lovers />
      <g opacity={0.6}>
        {TONGUES.filter((_, k) => k % 3 === 1).map(([x, h, w, lean, dur], k) => <Flame key={k} x={x} h={h * 0.35} w={w} lean={lean * 0.6} dur={dur} />)}
      </g>
      {!STILL && EMBERS.map(([x, y, dur, delay, r], k) => (
        <circle key={k} className="purg-ember" cx={num(x)} cy={num(y)} r={num(r)} fill="#FFD070" style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
      <g transform="translate(632 298)">
        <circle cy={-14} r={22} fill="url(#purg-star)" opacity={0.8} />
        <Soul x={0} y={0} h={22} fill="#FFFFFF">
          <path d="M-3 -10Q-12 -26 -22 -30Q-18 -20 -20 -12Q-12 -14 -4 -7ZM3 -10Q12 -26 22 -30Q18 -20 20 -12Q12 -14 4 -7Z" fill="#FFFFFF" stroke="#E0D4C0" strokeWidth={0.4} />
          <path d="M-6 -14l-10 -10M-8 -11l-10 -4M6 -14l10 -10M8 -11l10 -4" stroke="#E0D4C0" strokeWidth={0.4} />
        </Soul>
      </g>
      <text x={632} y={248} textAnchor="middle" fill="#FFF4D8" fontSize={7} fontStyle="italic" fontFamily="serif">Beati mundo corde</text>
    </g>
  )
}

/*
 * O piso da primeira cornija, entalhado com os exemplos de soberba punida (Purgatório XII, 25-63): o primeiro é ele
 * mesmo, "o que foi criado mais nobre que toda criatura" caindo do céu como raio; depois Nemrod ao pé da torre de
 * Babel e Níobe entre os filhos mortos. As lajes correm com o chão.
 */
function Pavement() {
  const slab = (x: number, children: ReactNode) => (
    <g transform={`translate(${x} 312)`}>
      <path d="M-34 -9H34L38 13H-38Z" fill="#E8E4DA" stroke="#A8A498" strokeWidth={0.8} />
      <g fill="none" stroke="#8A867C" strokeWidth={0.8} strokeLinecap="round" strokeLinejoin="round">{children}</g>
    </g>
  )
  return (
    <g>
      {slab(120, (
        <>
          <path d="M-20 -4l6 4l-4 2l8 5" />
          <path d="M2 -2Q6 4 4 10M4 10l-3 -2M4 10l3 -2M0 0Q-8 -6 -12 2Q-4 0 2 2M8 0Q16 -6 20 2Q12 0 6 2" />
          <path d="M4 -6a2.4 2.4 0 1 0 0.01 0" />
        </>
      ))}
      {slab(340, (
        <>
          <path d="M-14 10V4H-6V-2H2V-6H8V10" />
          <path d="M18 10V2M18 2l-3 -4h6ZM18 -4a2 2 0 1 0 0.01 0" />
        </>
      ))}
      {slab(560, (
        <>
          <path d="M-4 10V0Q-4 -4 0 -4Q4 -4 4 0V10M0 -6a2.4 2.4 0 1 0 0.01 0" />
          <path d="M-18 8h8M-26 10h6M12 8h8M20 10h6" />
          <path d="M-14 -6l4 4M16 -8l-4 5" />
        </>
      ))}
    </g>
  )
}

/*
 * O anjo de cada escada, ao pé dela, que com a asa apaga um P da testa de quem passa (Purgatório XII, 98) e diz a
 * bem-aventurança daquela cornija; o do fogo está do lado de fora dele (ver FireWall).
 */
const BEATITUDES = ['Beati pauperes spiritu', 'Beati misericordes', 'Beati pacifici', 'Beati qui lugent', 'Beati qui sitiunt', 'Beati qui esuriunt']

function StairAngel({ k }: { k: number }) {
  if (k >= BEATITUDES.length) return null
  return (
    <g transform="translate(612 266)">
      <circle cy={-16} r={18} fill="url(#purg-star)" opacity={0.5} />
      <Soul x={0} y={0} h={18} fill="#FFFFFF">
        <path d="M-3 -10Q-14 -24 -18 -10Q-12 -12 -4 -6M3 -10Q14 -24 18 -10Q12 -12 4 -6" fill="#FFFFFF" stroke="#D8D4CC" strokeWidth={0.4} />
      </Soul>
      <text x={0} y={-30} textAnchor="middle" fill="#FFF8E0" fontSize={7} fontStyle="italic" fontFamily="serif" opacity={0.85}>{BEATITUDES[k]}</text>
    </g>
  )
}

// Na luxúria, as duas fileiras de almas que se encontram no fogo, se beijam depressa e seguem (Purgatório XXVI, 31-36).
function Lovers() {
  return (
    <g>
      {[230, 450].map((x) => (
        <g key={x}>
          <Soul x={x - 6} y={298} h={30} bend={14} fill="#1A0A06" />
          <Soul x={x + 6} y={298} h={30} bend={-14} fill="#2A1008" />
        </g>
      ))}
    </g>
  )
}

/*
 * As visões de mansidão que aparecem a Dante ao entrar na fumaça da ira (Purgatório XV, 85-114): Maria achando o
 * filho no templo, Pisístrato perdoando o rapaz que beijou a filha dele, e Estêvão apedrejado rezando pelos que o
 * matam. Acendem e apagam na fumaça, uma depois da outra.
 */
function Visions() {
  const vision = (x: number, k: number, children: ReactNode) => (
    <g key={k} className={STILL ? undefined : 'purg-vision'} style={vars({ animationDelay: `${-k * 3}s` })} transform={`translate(${x} 120)`}>
      <ellipse rx={40} ry={30} fill="url(#purg-star)" opacity={0.35} />
      <g fill="none" stroke="#F8F0E0" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" opacity={0.8}>{children}</g>
    </g>
  )
  return (
    <g>
      {vision(120, 0, (
        <>
          <path d="M-20 20V-6l10 -10l10 10V20M-14 20V4h8V20" />
          <path d="M8 20L10 2Q10 -4 14 -4Q18 -4 18 2L20 20M14 -8a3 3 0 1 0 0.01 0" />
          <path d="M26 20L27 10Q27 6 29 6Q31 6 31 10L32 20M29 3a2 2 0 1 0 0.01 0" />
        </>
      ))}
      {vision(330, 1, (
        <>
          <path d="M-16 20L-14 0Q-14 -6 -9 -6Q-4 -6 -4 0L-2 20M-9 -10a3 3 0 1 0 0.01 0M-14 -14l5 -4l5 4" />
          <path d="M10 20L11 4Q11 0 14 0Q17 0 17 4L18 20M14 -3a2.4 2.4 0 1 0 0.01 0M-4 4Q4 2 10 6" />
        </>
      ))}
      {vision(540, 2, (
        <>
          <path d="M-4 20L-8 8Q-8 2 -2 2Q4 2 4 8L0 20M-2 -2a3 3 0 1 0 0.01 0M-6 -6Q-2 -14 4 -10" />
          <path d="M14 -16a3 3 0 1 0 0.01 0M22 -6a2.4 2.4 0 1 0 0.01 0M-18 -12a2.6 2.6 0 1 0 0.01 0M-24 4a2.2 2.2 0 1 0 0.01 0" />
        </>
      ))}
    </g>
  )
}

/*
 * Os versos que se ouvem em cada cornija, de quem está nela: o Pai-Nosso dos soberbos (Purgatório XI, 1), o Agnus Dei
 * na fumaça da ira (XVI, 19), o grito dos que correm na preguiça (XVIII, 100), o salmo dos avaros de bruços (XIX, 73), o aviso da árvore da gula (Purgatório XXII, 141) e o
 * trovador Arnaut Daniel no fogo, chorando e cantando (XXVI, 142). Correm devagar pelo alto, como as vozes da inveja.
 */
const SAYINGS: Record<number, string> = {
  0: "O Padre nostro, che ne' cieli stai",
  2: 'Agnus Dei',
  3: 'Maria corse con fretta a la montagna',
  4: 'Adhaesit pavimento anima mea',
  5: 'Di questo cibo avrete caro',
  6: 'Ieu sui Arnaut, que plor e vau cantan',
}

function Saying({ k }: { k: number }) {
  if (STILL || SAYINGS[k] === undefined) return null
  return <text className="purg-voice" x={W} y={44} fill={k === 6 ? '#FFF0D0' : '#F8F4E8'} fontSize={9} fontStyle="italic" fontFamily="serif">{SAYINGS[k]}</text>
}

// Estácio, que acaba de terminar a pena, levantando-se entre os de bruços enquanto o monte treme (Purgatório XXI, 58-72).
function Statius() {
  return (
    <g>
      <ellipse cx={370} cy={282} rx={16} ry={20} fill="url(#purg-star)" opacity={0.5} />
      <Soul x={370} y={298} h={19} fill="#E8E0D0">
        <path d="M-3 -10Q-8 -14 -10 -20M3 -10Q8 -14 10 -20" fill="none" stroke="#E8E0D0" strokeWidth={1.4} strokeLinecap="round" />
      </Soul>
    </g>
  )
}

const WALL_VEINS = Array.from({ length: 16 }, (_, k) => {
  const [x, y] = [noise(k + 4500) * W, 80 + noise(k + 4505) * 210]
  return `M${num(x)} ${num(y)}q${num(10 + noise(k + 4510) * 20)} ${num(-6 + noise(k + 4515) * 12)} ${num(30 + noise(k + 4520) * 30)} ${num(-4 + noise(k + 4525) * 8)}t${num(30 + noise(k + 4530) * 20)} ${num(-6 + noise(k + 4535) * 12)}`
}).join('')

function Terrace({ k, speed }: { k: number; speed: number }) {
  const { sky, stone, seam, floor } = TERRACES[k]
  const fire = k === 6
  return (
    <g>
      <rect width={W} height={H} fill={`url(#purg-sky-${sky})`} />
      {sky === 'night' && (
        <g>
          <Stars count={36} bottom={120} seed={4100} />
          <circle cx={150} cy={40} r={44} fill="url(#purg-sun)" opacity={0.6} />
          <circle cx={150} cy={40} r={14} fill="#E8A070" />
          <path d="M144 34a3 3 0 1 0 0.01 0M154 44a2 2 0 1 0 0.01 0M156 34a1.6 1.6 0 1 0 0.01 0" fill="#C87A50" />
          <path d={blob([110, 52], 40, 4, 4120, 0.3)} fill="#2A1A2A" opacity={0.8} />
          <path d="M80 54Q110 58 140 54" fill="none" stroke="#C87A50" strokeWidth={0.6} opacity={0.6} />
        </g>
      )}
      <Clouds y={200} seed={4110} opacity={sky === 'night' ? 0.15 : 0.5} />
      <Layer speed={speed} factor={0.2}>
        <g className={k === 4 && !STILL ? 'purg-quake' : undefined}>
          <Cliff stone={stone} seam={seam} k={k * 2} />
          {k === 0 && <><path d={WALL_VEINS} fill="none" stroke="#B8B4A8" strokeWidth={0.6} opacity={0.6} /><Reliefs /></>}
          {k === 5 && <><Tree x={180} /><Tree x={520} /></>}
          <StairAngel k={k} />
        </g>
      </Layer>
      <Layer speed={speed} factor={0.6}>
        {k === 0 && <Burdened />}
        {k === 1 && <Envious />}
        {k === 3 && <Running />}
        {k === 4 && <><Prostrate /><Statius /></>}
        {k === 5 && <Starved />}
        {fire && <FireWall />}
      </Layer>
      {k === 1 && <Voices />}
      {k === 2 && <><Smoke /><Visions /></>}
      <Saying k={k} />
      {k === 4 && !STILL && <text className="purg-gloria" x={260} y={50} fill="#FFF8E8" fontSize={10} fontFamily="serif">Gloria in excelsis Deo</text>}
      <Ledge speed={speed} stone={floor} edge={seam} />
      {k === 0 && <Layer speed={speed} factor={1}><Pavement /></Layer>}
      {fire && (
        <Layer speed={speed} factor={1.2}>
          {TONGUES.filter((t, j) => j % 3 === 0 && t[0] < FIRE_END).map(([x, h, w, lean, dur], j) => <Flame key={j} x={x} h={h * 0.3} w={w} lean={lean * 0.4} dur={dur} base={332} />)}
        </Layer>
      )}
    </g>
  )
}

/* ------------------------------------------------------------------ Paraíso Terrestre ------------------------------------------------------------------ */

/*
 * A floresta divina, espessa e viva, que tempera a luz nova aos olhos (Purgatório XXVIII, 1-21): as copas claras ao
 * fundo, enevoadas, as árvores do meio, as grandes da frente com a casca, as folhas tremendo na brisa sempre igual e
 * os passarinhos cantando nos galhos; o prado florido e o Lete na frente, tão claro que nada esconde.
 */
const canopy = (base: number, top: number, seed: number) => `M0 ${base}${samples(30).slice(1).map((u, k) => `Q${num(u * W - 11)} ${num(top + noise(k + seed) * 30)} ${num(u * W)} ${num(top + 20 + noise(k + seed + 40) * 24)}`).join('')}L${W} ${base + 40}L0 ${base + 40}Z`
const FAR_CANOPY = canopy(150, 110, 4200)
const MID_CANOPY = canopy(190, 150, 4250)
const MID_TREES = Array.from({ length: 9 }, (_, k): [number, number, number] => [k * 76 + noise(k + 4600) * 30, 150 + noise(k + 4605) * 30, 22 + noise(k + 4610) * 12])
const TREES = [[30, 150, 3], [210, 170, 2.6], [470, 160, 3.2], [640, 140, 2.8]]
const LEAF_CLUSTERS = [[-1, 0, 1], [-0.6, -0.5, 0.8], [0.5, -0.4, 0.85], [0.9, 0.2, 0.7], [-0.1, -0.85, 0.7], [-0.9, 0.4, 0.6]]
const VINES = TREES.map(([x, h], k) => `M${x + 20} ${300 - h + 10}q-4 30 2 50q3 14 -2 26M${x - 24} ${300 - h + 16}q4 24 -1 40${k % 2 ? `M${x + 4} ${300 - h + 20}q-3 20 1 36` : ''}`).join('')
const RAYS = [[120, 0.12], [300, 0.08], [520, 0.1]]
const FLOWERS = Array.from({ length: 70 }, (_, k): [Pt, string] => [[noise(k + 4220) * W, 284 + noise(k + 4230) * 16], ['#F0A0C0', '#FFFFFF', '#F8D860', '#C0A0F0', '#F07070', '#A0C8F0'][k % 6]])
const GRASS = Array.from({ length: 60 }, (_, k) => {
  const x = noise(k + 4700) * W
  return `M${num(x)} 300q${num(-1 - noise(k + 4705) * 2)} -5 ${num(-2 + noise(k + 4710) * 4)} ${num(-6 - noise(k + 4715) * 6)}`
}).join('')
const MEADOW_TUFTS = Array.from({ length: 40 }, (_, k) => `M${num(noise(k + 4750) * W)} ${num(236 + noise(k + 4755) * 44)}q-1 -3 0 -5m2 5q1 -3 0 -4`).join('')
const LETHE_GLINTS = Array.from({ length: 22 }, (_, k): [Pt, number] => [[noise(k + 4720) * W, 306 + noise(k + 4725) * 22], 6 + noise(k + 4730) * 14])
const FLOATING = Array.from({ length: 8 }, (_, k): [Pt, string] => [[noise(k + 4740) * W, 310 + noise(k + 4745) * 16], ['#F8B0C8', '#FFFFFF', '#F8D860'][k % 3]])
const BIRDS = Array.from({ length: 6 }, (_, k) => [noise(k + 4240) * W, 60 + noise(k + 4250) * 60, 8 + noise(k + 4260) * 6])

// Os sete candelabros de ouro e as faixas de sete cores que eles deixam no céu (Purgatório XXIX, 43-78).
const STREAMERS = ['#E84848', '#F09040', '#F0D040', '#58B858', '#4890E0', '#5858C0', '#A058C0']
function Candles() {
  return (
    <g>
      {STREAMERS.map((c, k) => <path key={k} d={`M${W + 20} ${num(38 + k * 6)}Q${W * 0.6} ${num(30 + k * 6)} 0 ${num(46 + k * 6)}`} fill="none" stroke={c} strokeWidth={7} opacity={0.32} />)}
      {STREAMERS.map((_, k) => (
        <g key={k} transform={`translate(${468 + k * 22} 228)`}>
          <circle cy={-40} r={9} fill="url(#purg-star)" />
          <path d="M-5 0h10L2 -4V-34M-2 -4V-34M-4 -34h8M-4 -20h8" fill="none" stroke="#E8B848" strokeWidth={1.2} />
          <circle cy={-20} r={1.2} fill="#F8D870" />
          <path d="M0 -35Q-2.6 -39 0 -45Q2.6 -39 0 -35Z" fill="#FFF0B0" />
          <path d="M0 -36Q-1 -38 0 -41Q1 -38 0 -36Z" fill="#FFFFFF" />
        </g>
      ))}
    </g>
  )
}
// Os vinte e quatro anciãos, dois a dois, coroados de lírios (XXIX, 83-84); aqui oito deles.
function Elders() {
  return (
    <g>
      {samples(7).map((u, k) => (
        <Soul key={k} x={num(250 + u * 190)} y={226} h={20} bend={k % 2 ? 3 : -3} fill="#F8F4EC">
          <path d="M-2 -10L-2.6 0M2 -10L2.6 0M0 -12V0" stroke="#D8D4CC" strokeWidth={0.3} />
          {[-2, 0, 2].map((dx) => <path key={dx} d={`M${dx} -17.4l-0.8 -1.6q0.8 0.4 1.6 0Z`} fill="#FFFFFF" stroke="#D8D4CC" strokeWidth={0.2} />)}
          <path d="M-1.6 -13Q0 -9 1.6 -13" fill="#F0ECE4" />
        </Soul>
      ))}
    </g>
  )
}
/*
 * O grifo puxando o carro triunfal, metade águia de ouro, metade leão branco e vermelho (XXIX, 106-114), com as três
 * damas dançando junto à roda direita, de vermelho, verde e branco (XXIX, 121-126).
 */
/*
 * Beatriz no carro, sob a nuvem de flores: véu branco, coroa de oliveira, manto verde e veste cor de chama viva
 * (Purgatório XXX, 31-33); e as quatro damas de púrpura dançando junto à roda esquerda (XXIX, 130-132).
 */
function Beatrice() {
  return (
    <g>
      <Soul x={40} y={-10} h={14} fill="#D83A2A">
        <path d="M-3.6 -10L-4.6 0H4.6L3.6 -10Q0 -12.4 -3.6 -10Z" fill="#3A8A4A" opacity={0.9} />
        <path d="M-2.6 -16Q0 -20 2.6 -16L3.4 -8Q0 -6 -3.4 -8Z" fill="#FFFFFF" opacity={0.85} />
        <path d="M-2.6 -17.2q2.6 -1.8 5.2 0" fill="none" stroke="#6A8A3A" strokeWidth={0.9} />
      </Soul>
      {[16, 22, 28, 34].map((x, k) => <Soul key={x} x={x - 2} y={0} h={11} bend={k % 2 ? 12 : -12} fill="#7A2A7A" />)}
    </g>
  )
}

function Griffin() {
  return (
    <g transform="translate(130 226) scale(1.4)">
      <path d="M0 0L4 -10Q10 -16 20 -14L26 -18L24 -10Q22 -4 16 -2L14 0" fill="#F0F0EC" stroke="#8A2A20" strokeWidth={0.6} />
      <path d="M2 -10Q-4 -16 -2 -22L-8 -22L-2 -26Q4 -24 6 -16Z" fill="#E8B848" stroke="#8A6A20" strokeWidth={0.5} />
      <path d="M10 -14Q16 -40 30 -50Q24 -32 22 -16Z" fill="#E8B848" stroke="#8A6A20" strokeWidth={0.5} />
      <path d="M26 -10H46V-2H26Z" fill="#C8A050" stroke="#5A4020" strokeWidth={0.6} />
      <circle cx={36} cy={0} r={6} fill="none" stroke="#5A4020" strokeWidth={1.2} />
      <path d="M36 -6V6M30 0H42" stroke="#5A4020" strokeWidth={0.6} />
      <Beatrice />
      {['#D83030', '#3A9A4A', '#FFFFFF'].map((c, k) => <Soul key={k} x={54 + k * 8} y={0} h={12} bend={k % 2 ? 10 : -10} fill={c} />)}
    </g>
  )
}
// A chuva de flores que os anjos jogam sobre o carro (XXX, 28-33).
const PETALS = Array.from({ length: 30 }, (_, k) => [noise(k + 4300) * W, (noise(k + 4310) - 0.5) * 60, 4 + noise(k + 4320) * 4, noise(k + 4330) * 8, ['#F8B0C8', '#FFFFFF', '#F0D0F0'][k % 3]])
// A árvore despida, que se cobre de flores entre a rosa e a violeta (XXXII, 37-60).
function Renewed({ bloom }: { bloom: boolean }) {
  return (
    <g transform="translate(330 214)">
      <path d="M-3 0L-2 -40Q-12 -56 -26 -60M-2 -40Q4 -58 18 -66M0 -48Q-2 -64 2 -78M-1 -30Q10 -38 22 -40M-2 -36Q-14 -40 -24 -38" fill="none" stroke="#5A4434" strokeWidth={2} strokeLinecap="round" />
      {bloom && Array.from({ length: 30 }, (_, k) => <circle key={k} className="purg-bloom" cx={num((noise(k + 4340) - 0.5) * 50)} cy={num(-40 - noise(k + 4350) * 38)} r={2.2} fill={k % 2 ? '#E890C0' : '#B080D8'} style={vars({ animationDelay: `${num(noise(k + 4360) * 1.5)}s` })} />)}
    </g>
  )
}

/*
 * Os quatro animais da procissão, cada um com seis asas cheias de olhos, como os de Ezequiel e de João (Purgatório
 * XXIX, 92-105; Ap 4:8): o leão, o boi, a águia e o homem, em volta do carro. As asas dele, no alto, serão como essas.
 */
const LIVING = [{ x: 210, face: '#E8B848' }, { x: 236, face: '#B88A5A' }, { x: 418, face: '#8A6A4A' }, { x: 444, face: '#E8D0B8' }]

function Living({ x, face }: { x: number; face: string }) {
  return (
    <g transform={`translate(${x} 208)`}>
      {[-1, 1].map((side) => [-20, 10, 40].map((deg, k) => (
        <g key={`${side}${k}`} transform={`scale(${side} 1) rotate(${deg - 60})`}>
          <path d="M0 0Q3 -5 12 -4Q8 0 0 2Z" fill="#FFFFFF" stroke="#C8C0B0" strokeWidth={0.3} />
          <circle cx={7} cy={-2} r={0.6} fill="#C8962A" />
          <circle cx={10} cy={-3} r={0.5} fill="#C8962A" />
        </g>
      )))}
      <circle r={3} fill={face} stroke="#5A4A30" strokeWidth={0.4} />
      <circle cx={-1} cy={-0.6} r={0.4} fill="#2A1A0A" />
      <circle cx={1} cy={-0.6} r={0.4} fill="#2A1A0A" />
    </g>
  )
}

/*
 * A fonte única de onde saem os dois rios, o Lete e o Eunoé, que se separam devagar como amigos (Purgatório XXXIII,
 * 112-114): depois do Lete, ela aparece na margem e o braço dourado corre até a frente.
 */
function Fountain() {
  return (
    <g>
      <path d="M40 232Q60 226 80 232Q72 238 48 238Z" fill="#B8E0F8" stroke="#4A7A9A" strokeWidth={0.6} />
      <path className={STILL ? undefined : 'purg-flow'} d="M60 234Q50 260 30 300M60 234Q90 262 140 300" fill="none" stroke="#B8E0F8" strokeWidth={2} strokeDasharray="5 6" />
      <path d="M60 234Q90 262 140 300" fill="none" stroke="#E8C870" strokeWidth={0.8} opacity={0.8} />
      <circle cx={60} cy={230} r={3} fill="#FFFFFF" opacity={0.8} />
    </g>
  )
}

/*
 * No Sol, a coroa de doze luzes dos sábios girando em volta dele, como um relógio (Paraíso X, 64-81 e 139-148).
 */
function Wise() {
  return (
    <g>
      <circle cx={560} cy={150} r={26} fill="url(#purg-sun)" />
      <circle cx={560} cy={150} r={9} fill="#FFF4D0" />
      <g className={STILL ? undefined : 'purg-turn'} style={vars({ transformOrigin: '560px 150px' })}>
        {samples(12).slice(0, -1).map((u, k) => <circle key={k} cx={num(560 + Math.cos(u * 2 * Math.PI) * 18)} cy={num(150 + Math.sin(u * 2 * Math.PI) * 18)} r={1.4} fill="#FFFFFF" />)}
      </g>
    </g>
  )
}

/*
 * Os anjos que voam em volta do alto da rosa, em festa, cada um com seu brilho e sua arte, em volta de Maria
 * (Paraíso XXXI, 130-138), e o estandarte de luz no meio (XXXI, 127).
 */
function Oriflamme() {
  return (
    <g>
      <path d="M400 188Q396 170 400 150Q404 170 400 188Z" fill="#FFE8A8" opacity={0.85} />
      <circle cx={400} cy={150} r={3.4} fill="#FFFFFF" />
      {samples(10).slice(0, -1).map((u, k) => {
        const a = u * 2 * Math.PI
        return <path key={k} d={`M${num(400 + Math.cos(a) * 26)} ${num(160 + Math.sin(a) * 8)}q-2 -3 0 -5q2 2 0 5Z`} fill="#F0C860" opacity={0.9} />
      })}
    </g>
  )
}

function NearTree({ x, h, s, k }: { x: number; h: number; s: number; k: number }) {
  const top = 300 - h
  return (
    <g>
      <path d={`M${x - 6 * s} 300Q${x - 3 * s} ${top + h * 0.5} ${x - 2 * s} ${top + 20}H${x + 2 * s}Q${x + 3 * s} ${top + h * 0.5} ${x + 6 * s} 300Z`} fill="#4A3A2A" />
      <path d={`M${x - 2} 296Q${x - 1} ${top + h * 0.5} ${x} ${top + 30}M${x + 3} 290Q${x + 3} ${top + h * 0.6} ${x + 2} ${top + 40}`} fill="none" stroke="#2A1E14" strokeWidth={0.7} />
      <path d={`M${x} ${top + 40}Q${x - 14 * s} ${top + 26} ${x - 22 * s} ${top + 18}M${x} ${top + 34}Q${x + 12 * s} ${top + 20} ${x + 20 * s} ${top + 14}`} fill="none" stroke="#4A3A2A" strokeWidth={2.4} strokeLinecap="round" />
      {LEAF_CLUSTERS.map(([dx, dy, r], j) => (
        <g key={j} className={STILL ? undefined : 'purg-leaves'} style={vars({ animationDelay: `${-(k + j) * 0.7}s` })}>
          <path d={blob([x + dx * 14 * s, top + dy * 12 * s], 16 * s * r, 12 * s * r, 4400 + k * 10 + j, 0.45)} fill={j % 2 ? '#2E6A2A' : '#3A7A30'} />
          <path d={blob([x + dx * 14 * s - 3 * s, top + dy * 12 * s - 4 * s], 10 * s * r, 6 * s * r, 4450 + k * 10 + j, 0.45)} fill="#6AAA4A" opacity={0.7} />
          <path d={blob([x + dx * 14 * s + 3 * s, top + dy * 12 * s + 6 * s], 12 * s * r, 4 * s * r, 4480 + k * 10 + j, 0.4)} fill="#1A4A1A" opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

function Eden({ n, speed }: { n: number; speed: number }) {
  const eunoe = n > PATH.eden
  return (
    <g>
      <rect width={W} height={H} fill="url(#purg-sky-eden)" />
      <circle cx={600} cy={30} r={90} fill="url(#purg-sun)" opacity={0.6} />
      {n >= PATH.eden + 2 && <g className="purg-in"><Candles /></g>}
      {!STILL && BIRDS.map(([x, y, s], k) => (
        <path key={k} className="purg-bird" d={`M${num(x - s)} ${num(y)}q${num(s / 2)} -4 ${num(s)} 0q${num(s / 2)} -4 ${num(s)} 0`} fill="none" stroke="#3A4A3A" strokeWidth={0.9} style={vars({ animationDelay: `${-k * 2}s` })} />
      ))}
      <Layer speed={speed} factor={0.05}>
        <path d={FAR_CANOPY} fill="#8AB890" opacity={0.7} />
        <path d={FAR_CANOPY} fill="none" stroke="#C8E0C0" strokeWidth={0.8} opacity={0.6} />
      </Layer>
      <Layer speed={speed} factor={0.1}>
        {MID_TREES.map(([x, y, r], k) => (
          <g key={k}>
            <path d={`M${num(x - 2)} 236V${num(y)}H${num(x + 2)}V236Z`} fill="#3A4A30" />
            <path d={blob([x, y], r, r * 0.8, 4620 + k, 0.4)} fill="#4A8A44" />
            <path d={blob([x - r * 0.3, y - r * 0.3], r * 0.6, r * 0.4, 4630 + k, 0.4)} fill="#7AB060" opacity={0.6} />
          </g>
        ))}
        <path d={MID_CANOPY} fill="#3A7034" />
        <path d={MID_CANOPY} fill="none" stroke="#8AC070" strokeWidth={0.8} opacity={0.6} />
        <rect y={228} width={W} height={60} fill="url(#purg-meadow)" />
        <path d={MEADOW_TUFTS} fill="none" stroke="#3A7030" strokeWidth={0.6} />
        {FLOWERS.filter((_, k) => k % 2 === 0).map(([[x, y], c], k) => <circle key={k} cx={num(x)} cy={num(y - 40)} r={0.9} fill={c} opacity={0.8} />)}
      </Layer>
      {RAYS.map(([x, o], k) => <path key={k} className={STILL ? undefined : 'purg-ray'} d={`M${x} 0L${x + 60} 300H${x + 110}L${x + 34} 0Z`} fill="#FFF8D8" opacity={o} style={vars({ animationDelay: `${-k * 2}s` })} />)}
      <Layer speed={speed} factor={0.3}>
        {n >= PATH.eden + 3 && <g className="purg-in"><Elders />{LIVING.map((l) => <Living key={l.x} {...l} />)}</g>}
        {eunoe && <Fountain />}
        {n >= PATH.eden + 4 && <g className="purg-in"><Griffin /></g>}
        {n >= PATH.eden + 4 && <Renewed bloom={n >= PATH.eden + 6} />}
        {/* Matelda na outra margem, cantando e colhendo flor por flor (XXVIII, 40-42). */}
        <Soul x={560} y={232} h={20} bend={-18} fill="#E88AA0">
          <path d="M-2 -10L-3 0M2 -10L3 0" stroke="#C86A80" strokeWidth={0.3} />
          <circle cx={4} cy={-6} r={1.6} fill="#FFFFFF" />
          <circle cx={2} cy={-4} r={1.2} fill="#F8D860" />
          <path d="M2 -16q4 -4 8 -2" fill="none" stroke="#C86A3A" strokeWidth={1} />
        </Soul>
        {!STILL && <text className="purg-gloria" x={520} y={196} fill="#FFF8E8" fontSize={7} fontStyle="italic" fontFamily="serif">Beati quorum tecta sunt peccata</text>}
      </Layer>
      <Layer speed={speed} factor={0.55}>
        {TREES.map(([x, h, s], k) => <NearTree key={k} x={x} h={h} s={s} k={k} />)}
        <path d={VINES} fill="none" stroke="#3A6A2A" strokeWidth={0.8} />
        <rect y={282} width={W} height={20} fill="#4A8A3A" />
        <path d={GRASS} fill="none" stroke="#2A5A22" strokeWidth={0.7} transform="translate(0 -2)" />
        {FLOWERS.map(([[x, y], c], k) => (
          <g key={k}>
            <path d={`M${num(x)} ${num(y + 4)}V${num(y)}`} stroke="#3A6A2A" strokeWidth={0.4} />
            <circle cx={num(x)} cy={num(y)} r={1.6} fill={c} />
            <circle cx={num(x)} cy={num(y)} r={0.5} fill="#F8D860" />
          </g>
        ))}
      </Layer>
      {n >= PATH.eden + 5 && !STILL && PETALS.map(([x, dx, dur, delay, c], k) => (
        <ellipse key={k} className="purg-petal" cx={num(x as number)} cy={-6} rx={2} ry={1.2} fill={c as string} style={vars({ '--dx': `${num(dx as number)}px`, animationDuration: `${num(dur as number)}s`, animationDelay: `${num(-(delay as number))}s` })} />
      ))}
      <Layer speed={speed} factor={1}>
        <rect y={300} width={W} height={30} fill={eunoe ? 'url(#purg-eunoe)' : 'url(#purg-lethe)'} />
        <rect y={300} width={W} height={8} fill="#2A5A22" opacity={0.25} />
        <path d={`M0 300.5H${W}`} stroke="#4A7A3A" strokeWidth={2} />
        <path d={GRASS} fill="none" stroke="#3A7A2A" strokeWidth={0.9} transform="translate(0 2)" />
        {LETHE_GLINTS.map(([[x, y], w], k) => (
          <path key={k} d={`M${num(x)} ${num(y)}h${num(w)}`} stroke="#FFFFFF" strokeWidth={0.7} opacity={0.5}>
            {!STILL && k % 3 === 0 && <animate attributeName="opacity" values="0.6;0.1;0.6" dur={`${num(1.6 + noise(k + 4735) * 1.6)}s`} repeatCount="indefinite" />}
          </path>
        ))}
        {FLOATING.map(([[x, y], c], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={2} ry={0.9} fill={c} opacity={0.9} />)}
      </Layer>
    </g>
  )
}

/* ------------------------------------------------------------------ Subida e Empíreo ------------------------------------------------------------------ */

// A subida pelas esferas: a lua como uma pérola eterna (Paraíso II, 34), os arcos das esferas e o monte lá embaixo.
/*
 * As esferas por onde ele passa: Marte com a cruz de luz feita de almas (Paraíso XIV, 94-108) e, de Saturno, a escada
 * de ouro que sobe até perder de vista, com os esplendores descendo por ela (Paraíso XXI, 25-33).
 */
// A cruz de Marte feita de almas acesas (Paraíso XIV, 109-111): os braços cheios de luzes que correm de ponta a ponta.
const CROSS_LIGHTS = [...samples(9).map((u): Pt => [0, -26 + u * 52]), ...samples(7).map((u): Pt => [-18 + u * 36, -8])]

function Spheres() {
  return (
    <g>
      <circle cx={430} cy={64} r={44} fill="url(#purg-mars)" />
      <circle cx={430} cy={64} r={14} fill="#B8402A" />
      <circle cx={426} cy={60} r={8} fill="#E06A4A" opacity={0.6} />
      <g transform="translate(430 64)">
        <path d="M0 -28V28M-20 -8H20" stroke="#FFF4D8" strokeWidth={6} strokeLinecap="round" opacity={0.25} />
        <path d="M0 -28V28M-20 -8H20" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" />
        {CROSS_LIGHTS.map(([x, y], k) => <circle key={k} className={STILL ? undefined : 'purg-twinkle'} cx={num(x)} cy={num(y)} r={1.3} fill="#FFFFFF" style={vars({ animationDelay: `${-k * 0.3}s` })} />)}
      </g>
      <circle cx={340} cy={34} r={11} fill="#D8C08A" />
      <path d="M332 30Q340 28 348 31" fill="none" stroke="#B89A60" strokeWidth={1.4} opacity={0.6} />
      <ellipse cx={340} cy={34} rx={20} ry={4.4} fill="none" stroke="#F0E0B0" strokeWidth={1.6} transform="rotate(-14 340 34)" />
      <g opacity={0.85}>
        <path d="M300 236L330 -10M316 236L346 -10" stroke="#E8C060" strokeWidth={1.2} />
        {samples(14).slice(1, -1).map((u, k) => <path key={k} d={`M${num(300 + u * 30)} ${num(236 - u * 246)}h16`} stroke="#E8C060" strokeWidth={1} />)}
        {[0.2, 0.38, 0.55, 0.7, 0.85].map((u, k) => (
          <g key={k} transform={`translate(${num(308 + u * 30)} ${num(236 - u * 246)})`}>
            <circle r={6} fill="url(#purg-star)" />
            <circle className={STILL ? undefined : 'purg-twinkle'} r={2.2} fill="#FFF8E0" style={vars({ animationDelay: `${-k * 0.5}s` })} />
          </g>
        ))}
      </g>
    </g>
  )
}
/*
 * Na Lua, as almas aparecem como rostos tão apagados que parecem reflexos numa água parada (Paraíso III, 10-18); em
 * Júpiter, as luzes dos justos escrevem no céu o primeiro versículo do livro da Sabedoria (Paraíso XVIII, 70-93).
 */
// Os rostos na Lua, a pérola da subida.
function Moon() {
  return (
    <g opacity={0.4}>
      {[[114, 66], [126, 72], [118, 78]].map(([x, y], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={2.6} ry={3.2} fill="none" stroke="#8A8AA8" strokeWidth={0.4} />
          <path d={`M${x - 1} ${y - 0.6}h0.4M${x + 0.6} ${y - 0.6}h0.4M${x - 0.6} ${y + 1.4}h1.2`} stroke="#8A8AA8" strokeWidth={0.3} />
        </g>
      ))}
    </g>
  )
}

function Justice() {
  return (
    <g>
      {EAGLE_LIGHTS.map(([x, y], k) => <circle key={k} transform="translate(-150 -70)" className={STILL ? undefined : 'purg-twinkle'} cx={x} cy={y} r={1.2} fill="#FFF4D0" />)}
      <text className={STILL ? undefined : 'purg-twinkle-text'} x={180} y={16} fill="#FFF4D0" fontSize={6} letterSpacing={2.4} fontFamily="serif" opacity={0.75}>
      DILIGITE IVSTITIAM QVI IVDICATIS TERRAM
    </text>
    </g>
  )
}

/*
 * No fim da visão, os três círculos de três cores e do mesmo tamanho, um refletido no outro como arco-íris em
 * arco-íris e o terceiro como fogo soprado dos dois (Paraíso XXXIII, 115-120), no alto, acima do ponto.
 */
function Trinity() {
  return (
    <g transform="translate(400 30)" fill="none" strokeWidth={1.4} opacity={0.9}>
      <circle cx={-7} r={12} stroke="#F0C860" />
      <circle cx={7} r={12} stroke="#A8C8F8" />
      <circle cy={-10} r={12} stroke="#F08A6A" />
      <circle r={24} fill="url(#purg-glory)" stroke="none" opacity={0.6} />
    </g>
  )
}

/*
 * As cascas cristalinas das esferas, uma dentro da outra, a Via Láctea atravessando o céu e, lá embaixo, entre as
 * nuvens, a curva da Terra com o monte do Purgatório, que ele olha de cima "aiuola che ci fa tanto feroci" (Paraíso
 * XXII, 151).
 */
const SPHERE_SHELLS = [220, 270, 320, 370, 420, 470]
const CLOUD_BANK = Array.from({ length: 26 }, (_, k): [Pt, number, number, number] => [[k * 28 + noise(k + 4800) * 20 - 10, 300 + noise(k + 4805) * 14], 22 + noise(k + 4810) * 20, 9 + noise(k + 4815) * 7, 4820 + k])

function Ascent() {
  return (
    <g>
      <rect width={W} height={H} fill="url(#purg-sky-ascent)" />
      <ellipse cx={340} cy={110} rx={430} ry={46} fill="url(#purg-milky)" transform="rotate(-14 340 110)" />
      <Stars count={110} bottom={250} seed={4500} twinkle={16} />
      {SPHERE_SHELLS.map((r, k) => (
        <g key={r}>
          <ellipse cx={340} cy={480} rx={r * 1.7} ry={r} fill="none" stroke="#A8C0F0" strokeWidth={8} opacity={0.06} />
          <ellipse cx={340} cy={480} rx={r * 1.7} ry={r} fill="none" stroke="#C8D8FF" strokeWidth={0.5} opacity={0.35} />
          <ellipse className={STILL ? undefined : 'purg-ring'} cx={340} cy={480} rx={r * 1.7} ry={r} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeDasharray="1 13" opacity={0.5} style={vars({ animationDuration: `${2 + k}s` })} />
        </g>
      ))}
      <Justice />
      <circle cx={240} cy={130} r={7} fill="url(#purg-star)" />
      <circle cx={240} cy={130} r={2} fill="#D8D8E8" />
      <circle cx={530} cy={34} r={14} fill="url(#purg-star)" />
      <circle cx={530} cy={34} r={3} fill="#FFF0D0" />
      <circle cx={120} cy={70} r={40} fill="url(#purg-star)" opacity={0.5} />
      <circle cx={120} cy={70} r={22} fill="url(#purg-pearl)" />
      <Moon />
      <Spheres />
      <Wise />
      <circle cx={340} cy={1060} r={800} fill="url(#purg-earth)" />
      <circle cx={340} cy={1060} r={800} fill="none" stroke="#8AC0F8" strokeWidth={6} opacity={0.35} />
      <circle cx={340} cy={1060} r={800} fill="none" stroke="#C8E0FF" strokeWidth={1.2} opacity={0.8} />
      <path d={blob([540, 284], 46, 6, 4840, 0.3)} fill="#3A5A3A" />
      <path d="M508 286L528 264L534 254L540 246L546 254L552 264L572 286Z" fill="#5A6A8A" />
      <path d="M522 272h36M528 263h24M533 255h14" stroke="#8A9AB8" strokeWidth={0.8} />
      <circle cx={540} cy={245} r={3} fill="#5AAA4A" />
      <path d="M120 272q30 -3 60 0M380 266q24 -2 50 0" stroke="#C8E0FF" strokeWidth={0.6} opacity={0.5} />
      {CLOUD_BANK.map(([[x, y], rx, ry, seed], k) => (
        <g key={k}>
          <path d={blob([x, y + 4], rx, ry, seed, 0.35)} fill="#8A9AC8" />
          <path d={blob([x, y], rx, ry, seed, 0.35)} fill="#EEF2FF" />
          <path d={blob([x - rx * 0.2, y - ry * 0.4], rx * 0.6, ry * 0.4, seed + 30, 0.35)} fill="#FFFFFF" />
        </g>
      ))}
      <rect y={314} width={W} height={16} fill="#DDE4F8" />
      <ellipse cx={400} cy={190} rx={260} ry={140} fill="url(#purg-glory)" opacity={0.35} />
    </g>
  )
}
/*
 * O Empíreo: a rosa dos bem-aventurados, fileira sobre fileira, branca, com as almas nas pétalas; os anjos voando como
 * abelhas da flor à luz e de volta, de rosto de chama e asas de ouro (Paraíso XXXI, 1-15); e o ponto de luz com os nove
 * círculos de anjos girando em volta, o mais perto o mais rápido (Paraíso XXVIII, 16-39).
 */
const ROSE = samples(7).map((u) => ({ rx: 120 + u * 230, ry: 18 + u * 52, cy: 250 - u * 40 }))
const BEES = Array.from({ length: 14 }, (_, k) => [180 + noise(k + 4600) * 440, 60 + noise(k + 4610) * 30, 200 + noise(k + 4620) * 30, 3 + noise(k + 4630) * 3, noise(k + 4640) * 6])
const POINT: Pt = [400, 48]

/*
 * O rio de luz entre margens pintadas de primavera, do qual saem faíscas vivas que pousam nas flores e voltam a
 * mergulhar (Paraíso XXX, 61-69); depois ele vira a rosa.
 */
const SPARKS = Array.from({ length: 22 }, (_, k) => [noise(k + 4700) * W, 1.6 + noise(k + 4710) * 1.6, noise(k + 4720) * 3])

function RiverOfLight() {
  return (
    <g>
      <path d={`M0 284Q170 276 340 286Q510 294 ${W} 282V300H0Z`} fill="url(#purg-river)" />
      {samples(24).map((u, k) => <circle key={k} cx={num(u * W)} cy={num(298 + noise(k + 4730) * 4)} r={1.6} fill={['#F8B0C8', '#FFFFFF', '#F8D860'][k % 3]} />)}
      {!STILL && SPARKS.map(([x, dur, delay], k) => <circle key={k} className="purg-spark" cx={num(x)} cy={286} r={1} fill="#FFF8D8" style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />)}
    </g>
  )
}

// Uma pétala da rosa, com a ponta para fora.
const petal = (s: number) => `M0 0Q${num(-s * 0.7)} ${num(-s * 0.5)} 0 ${num(-s * 1.3)}Q${num(s * 0.7)} ${num(-s * 0.5)} 0 0Z`

// A rosa em fileiras de pétalas, as de trás mais apagadas, e as almas de branco sentadas nas da frente.
function Rose() {
  return (
    <g>
      <ellipse cx={400} cy={236} rx={380} ry={100} fill="url(#purg-rose-bowl)" />
      {ROSE.map(({ rx, ry, cy }, k) => (
        <g key={k}>
          <ellipse cx={400} cy={cy} rx={rx} ry={ry} fill="none" stroke="#D8B878" strokeWidth={ry * 0.2 + 3} opacity={0.45} />
          {samples(21 + k * 6).slice(0, -1).map((u, j) => {
            const a = u * 2 * Math.PI
            const [x, y] = [400 + Math.cos(a) * rx, cy + Math.sin(a) * ry]
            const s = 5 + k * 1.6
            return (
              <g key={j} opacity={Math.sin(a) > 0 ? 1 : 0.6}>
                <g transform={`translate(${num(x)} ${num(y)}) scale(1 0.5) rotate(${num((a * 180) / Math.PI + 90)})`}>
                  <path d={petal(s * 1.15)} fill="#C89A50" opacity={0.55} />
                  <path d={petal(s)} fill="#FFFDF6" stroke="#B8904A" strokeWidth={0.6} />
                  <path d={`M0 -1V${num(-s)}`} stroke="#EEDDB8" strokeWidth={0.5} />
                </g>
                {Math.sin(a) > 0.2 && j % 2 === 0 && (
                  <g transform={`translate(${num(x)} ${num(y - 2)}) scale(${num(0.8 + k * 0.16)})`}>
                    <path d="M-1.6 0Q-1.8 -3 0 -4Q1.8 -3 1.6 0Z" fill="#FFFFFF" stroke="#C8B080" strokeWidth={0.3} />
                    <circle cy={-4.8} r={1.7} fill="none" stroke="#F0C860" strokeWidth={0.35} />
                    <circle cy={-4.8} r={0.9} fill="#F8E8D0" />
                  </g>
                )}
              </g>
            )
          })}
        </g>
      ))}
      <ellipse cx={400} cy={252} rx={100} ry={14} fill="#F8D870" opacity={0.7} />
      <ellipse cx={400} cy={252} rx={110} ry={16} fill="url(#purg-glory)" />
    </g>
  )
}

function Empyrean() {
  return (
    <g>
      <rect width={W} height={H} fill="url(#purg-sky-empyrean)" />
      {samples(25).slice(0, -1).map((u, k) => {
        const a = u * 2 * Math.PI
        return <path key={k} d={`M${POINT[0]} ${POINT[1]}L${num(POINT[0] + Math.cos(a) * 520)} ${num(POINT[1] + Math.sin(a) * 520)}`} stroke="#FFFFFF" strokeWidth={k % 2 ? 2 : 6} opacity={0.18} />
      })}
      {[6, 12, 18, 25, 32, 40, 48, 57, 66].map((r, k) => (
        // Os anjos de cada círculo correm pelo traço: o mais perto do ponto, o mais rápido.
        <g key={k}>
          <ellipse cx={POINT[0]} cy={POINT[1]} rx={r * 1.4} ry={r * 0.5} fill="none" stroke="#F8E0A0" strokeWidth={2.4} opacity={0.3 - k * 0.02} />
          <ellipse className={STILL ? undefined : 'purg-ring'} cx={POINT[0]} cy={POINT[1]} rx={r * 1.4} ry={r * 0.5} fill="none" stroke={k % 3 === 0 ? '#E8603A' : '#D8A030'} strokeWidth={1.2} strokeDasharray="2 5" opacity={0.85 - k * 0.06} style={vars({ animationDuration: `${1 + k * 0.8}s` })} />
        </g>
      ))}
      <circle cx={POINT[0]} cy={POINT[1]} r={20} fill="url(#purg-glory)" />
      <circle cx={POINT[0]} cy={POINT[1]} r={2.6} fill="#FFFFFF" />
      <RiverOfLight />
      <Trinity />
      <Rose />
      <Oriflamme />
      <Bernard />
      <Gabriel />
      {!STILL && BEES.map(([x, y0, y1, dur, delay], k) => (
        <g key={k}>
          <animateMotion path={`M${num(x)} ${num(y1)}Q${num(x + 30)} ${num((y0 + y1) / 2)} ${num(x)} ${num(y0)}Q${num(x - 30)} ${num((y0 + y1) / 2)} ${num(x)} ${num(y1)}`} dur={`${num(dur)}s`} begin={`${num(-delay)}s`} repeatCount="indefinite" />
          <circle r={5} fill="url(#purg-star)" />
          <path d="M-4 -1Q-2 -5 0 -1Q2 -5 4 -1" fill="#F0C860" />
          <circle r={1.4} fill="#FF9A50" />
          <path d="M-1 1L0 4L1 1Z" fill="#FFFFFF" />
        </g>
      ))}
      <ellipse cx={400} cy={190} rx={260} ry={140} fill="url(#purg-glory)" opacity={0.2} />
    </g>
  )
}
function Defs() {
  const sky = (id: string, stops: string[]) => (
    <linearGradient id={`purg-sky-${id}`} x1="0" y1="0" x2="0" y2="1">
      {stops.map((c, k) => <stop key={k} offset={num(k / (stops.length - 1))} stopColor={c} />)}
    </linearGradient>
  )
  const glow = (id: string, c: string, o = 0.6) => (
    <radialGradient id={id}>
      <stop offset="0" stopColor={c} stopOpacity={o} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  )
  return (
    <defs>
      {sky('shore-night', ['#050A26', '#0E1E5A', '#2A4A92', '#5A72B0'])}
      {sky('shore-day', ['#1A2A5A', '#5A6AA0', '#C89AA8', '#F8C890'])}
      {sky('day', ['#4A7AC0', '#8AB4E0', '#D8E8F4'])}
      {sky('dusk', ['#2A2A48', '#8A5A6A', '#E0905A'])}
      {sky('night', ['#03050E', '#0E1430', '#1E2848'])}
      {sky('dawn', ['#3A4A7A', '#B89AB0', '#F4C89A'])}
      {sky('eden', ['#5A90D8', '#A8CCEC', '#F8ECC8'])}
      {sky('ascent', ['#02051A', '#0E1E5A', '#3A5AA0'])}
      <radialGradient id="purg-sky-empyrean" cx=".55" cy=".15" r="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".35" stopColor="#FFF0C8" />
        <stop offset="1" stopColor="#D8A860" />
      </radialGradient>
      {glow('purg-holelight', '#8AAAD8', 0.5)}
      {glow('purg-hellglow', '#7A1A0A', 0.6)}
      <linearGradient id="purg-burella" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#08080E" />
        <stop offset=".7" stopColor="#0A080C" />
        <stop offset="1" stopColor="#140A0A" />
      </linearGradient>
      {glow('purg-star', '#FFFFFF', 0.9)}
      {glow('purg-fog', '#0E0C0A', 0.75)}
      <linearGradient id="purg-shaft" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#A8C4E8" stopOpacity={0.4} />
        <stop offset="1" stopColor="#A8C4E8" stopOpacity={0} />
      </linearGradient>
      <linearGradient id="purg-shore-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3A4A80" />
        <stop offset=".5" stopColor="#1A2652" />
        <stop offset="1" stopColor="#0A1230" />
      </linearGradient>
      <linearGradient id="purg-shore-warm" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C88A90" stopOpacity={0.8} />
        <stop offset="1" stopColor="#3A4A80" stopOpacity={0.3} />
      </linearGradient>
      <linearGradient id="purg-shore-sand" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2E3040" />
        <stop offset=".12" stopColor="#4A4448" />
        <stop offset=".3" stopColor="#6A5A4A" />
        <stop offset="1" stopColor="#4A3E32" />
      </linearGradient>
      <linearGradient id="purg-firesheet" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8A1A0A" stopOpacity={0} />
        <stop offset=".25" stopColor="#C8320E" stopOpacity={0.8} />
        <stop offset=".65" stopColor="#F88A24" />
        <stop offset="1" stopColor="#FFF0B0" />
      </linearGradient>
      <linearGradient id="purg-firelight" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FF8A3A" stopOpacity={0} />
        <stop offset="1" stopColor="#FF6A1A" stopOpacity={0.55} />
      </linearGradient>
      {[['#C8300E', '#FF7A1E'], ['#FF7A1E', '#FFB038'], ['#FFB038', '#FFF4C2']].map(([tip, base], k) => (
        <linearGradient key={k} id={`purg-flame-${k}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={base} />
          <stop offset=".55" stopColor={tip} stopOpacity={0.9} />
          <stop offset="1" stopColor={tip} stopOpacity={0} />
        </linearGradient>
      ))}
      <linearGradient id="purg-meadow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4A8038" />
        <stop offset="1" stopColor="#6AA04A" />
      </linearGradient>
      <linearGradient id="purg-lethe" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7AB4D8" />
        <stop offset="1" stopColor="#2A5A7A" />
      </linearGradient>
      <linearGradient id="purg-eunoe" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F0D890" />
        <stop offset="1" stopColor="#A8843A" />
      </linearGradient>
      <radialGradient id="purg-sun">
        <stop offset="0" stopColor="#FFF0C8" stopOpacity={0.9} />
        <stop offset=".4" stopColor="#FFB070" stopOpacity={0.4} />
        <stop offset="1" stopColor="#FF8A50" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="purg-river" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".5" stopColor="#FFF4C8" />
        <stop offset="1" stopColor="#F0D890" />
      </linearGradient>
      <radialGradient id="purg-pearl" cx=".4" cy=".35">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".7" stopColor="#E8E4F0" />
        <stop offset="1" stopColor="#B8B4C8" />
      </radialGradient>
      <linearGradient id="purg-cloudfloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
        <stop offset="1" stopColor="#C8D4F0" stopOpacity={0.8} />
      </linearGradient>
      <radialGradient id="purg-glory">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
        <stop offset=".4" stopColor="#FFF4C8" stopOpacity={0.5} />
        <stop offset="1" stopColor="#FFE08A" stopOpacity={0} />
      </radialGradient>
      {glow('purg-mars', '#E0603A', 0.5)}
      {glow('purg-milky', '#C8D8FF', 0.22)}
      <linearGradient id="purg-earth" gradientUnits="userSpaceOnUse" x1="0" y1="256" x2="0" y2="330">
        <stop offset="0" stopColor="#2A5A9A" />
        <stop offset="1" stopColor="#0A1A3A" />
      </linearGradient>
      <radialGradient id="purg-rose-bowl" cy=".7">
        <stop offset="0" stopColor="#FFF4D0" stopOpacity={0.9} />
        <stop offset="1" stopColor="#E8C880" stopOpacity={0} />
      </radialGradient>
      <clipPath id="purg-hole"><path d={HOLE_PATH} /></clipPath>
      <clipPath id="purg-frame"><rect width={W} height={H} rx={14} /></clipPath>
    </defs>
  )
}

/** O cenário no degrau n, recortado no quadro; o trecho novo entra aos poucos sobre o anterior. */
export function Purgatorio({ speed, n }: { speed: number; n: number }) {
  const region = regionOf(n)
  return (
    <svg overflow="hidden">
      <Defs />
      <g clipPath="url(#purg-frame)">
        <g key={region === 'terrace' ? `terrace-${n}` : region} className="purg-in">
          {region === 'cocito' && <CocitoDepths n={n} speed={speed} />}
          {region === 'burella' && <Burella n={n} speed={speed} />}
          {region === 'shore' && <Shore n={n} speed={speed} />}
          {region === 'gate' && <GateRegion speed={speed} />}
          {region === 'terrace' && <Terrace k={n - PATH.terraces} speed={speed} />}
          {region === 'eden' && <Eden n={n} speed={speed} />}
          {region === 'ascent' && <Ascent />}
          {region === 'empyrean' && <Empyrean />}
        </g>
      </g>
    </svg>
  )
}
