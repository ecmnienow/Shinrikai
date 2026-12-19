import type { CSSProperties, ReactNode } from 'react'
import { at, blob, frame, noise, num, polar, pt, samples, STILL, type Pt } from '../battle/art'
import { Layer } from './Graveyard'

/**
 * Gautlândia (lore.ts), por onde o dragão vermelho caminha queimando as casas. Ao fundo, o mar com o cabo alto de
 * Hronesness e um barco de vela quadrada; no meio, o litoral com as casas compridas de teto de colmo, as tábuas
 * cruzadas nas empenas, cercas e medas de feno; na frente, a charneca de urze com o escudo e a lança largados. A cada
 * faixa queimam mais casas (BURNING), o céu avermelha, a fumaça engrossa, as faíscas sobem e a urze pega fogo;
 * derrotado, o fogo se apaga e ficam as ruínas fumegando. Calmo (calm, na isca do túmulo), ainda nada queima: as portas
 * acesas pelo fogo da lareira, a fumaça fina saindo dos telhados e a lua no mar. As camadas correm em parallax (Layer).
 *
 * Com o poema por guia: no céu o Carro (Ursa Maior) e a lua com os mares, que avermelha atrás da fumaça; o manto de
 * fumaça deita sobre tudo e a cinza cai. Em Earnaness, o túmulo do tesouro de porta acesa e o riacho quente saindo
 * dele (v. 2542–2547), e a águia-rabalva do cabo das águias. Os corvos, a águia e o lobo, as feras da batalha
 * (v. 3024–3027), chegam com o fogo; na derrota, a pira do Beowulf arde no alto de Hronesness (v. 3137–3155). A vila
 * vive na calma (vigia de tocha no salão, bichos no pasto, poço, casa de barcos, varal de peixe) e foge no incêndio
 * (fila de baldes, gente e cavalo correndo); na charneca ficam as flechas perdidas, as pegadas chamuscadas e o
 * escudo de tília do Wiglaf queimando até o umbo.
 */
const W = 680
const HORIZON = 214
const LAND = '#0B0A0C'
const NEAR = '#120E0B'
const THATCH = '#2A2117'
const TIMBER = '#1A130E'
const SMOKE = '#2A2624'

// Litoral do meio: ondula com período W, para as duas cópias emendarem; as casas ficam sobre ele.
const hill = (x: number) => 252 - 7 * Math.sin((2 * Math.PI * x) / W) - 4 * Math.sin((6 * Math.PI * x) / W + 1)
const HILL = `M0 330${samples(68).map((u) => `L${num(u * W)} ${num(hill(u * W))}`).join('')}L${W} 330Z`
// Chão da frente: a charneca, com as pontas na mesma altura.
const GROUND = `M0 330L0 306${samples(34).slice(1, -1).map((u, k) => `L${num(u * W)} ${num(305 + (noise(k + 6000) - 0.5) * 4)}`).join('')}L${W} 306L${W} 330Z`

// Casas compridas: x, meia largura, altura, ordem em que pegam fogo; o salão do Beowulf é a maior.
const HOUSES = [[64, 26, 26, 3], [196, 20, 20, 0], [338, 44, 40, 1], [486, 24, 22, 4], [606, 30, 26, 2]]
// Quantas casas ardem em cada faixa; na derrota todas já queimaram e só fumegam.
const BURNING = [2, 3, 4, 5, 5]
// Medas de feno (x, altura) e cercas de varas (de x a x).
const STACKS = [[120, 10], [134, 8], [420, 11], [548, 9]]
const FENCES = [[96, 160], [236, 300], [392, 452], [520, 574], [636, 676]]
// Pinheiros escuros no litoral (x, altura).
const PINES = [[16, 30], [30, 22], [262, 26], [448, 20], [660, 28]]

// Charneca: tufos de urze, pedras, focos de fogo por faixa (x, y, tamanho) e manchas queimadas com brasas.
const HEATHER = samples(40).slice(1).map((u, k): Pt => [u * W - 8 + noise(k + 6100) * 10, 309 + noise(k + 6110) * 16])
const ROCKS: [Pt, number, number][] = [[[150, 318], 9, 4], [[372, 322], 7, 3.4], [[604, 316], 11, 5], [[520, 326], 6, 3]]
const HEATH_FIRES = [[250, 314, 1], [560, 318, 0.8], [40, 316, 0.9], [410, 322, 1.1]]
const NEAR_FIRES = [0, 1, 2, 4, 0]
const SCORCH: [Pt, number][] = [[[250, 316], 30], [[560, 320], 26], [[40, 318], 24], [[410, 324], 32]]

// Faíscas subindo: x, y de partida, deriva, subida, duração e atraso; mais delas a cada faixa.
const SPARKS = Array.from({ length: 22 }, (_, k) => [40 + noise(k + 6200) * 600, 250 + noise(k + 6210) * 60, -20 - noise(k + 6220) * 50, 90 + noise(k + 6230) * 120, 3 + noise(k + 6240) * 3, noise(k + 6250) * 5])
const SPARKS_BY = [6, 10, 15, 22, 3]
// Brilho do incêndio no céu, por faixa.
const GLOW = [0.45, 0.6, 0.8, 1, 0.35]
// Pé de cada coisa sobre o litoral do meio.
const on = (x: number) => `translate(${num(x)} ${num(hill(x))})`

// O Carro (Wænes þisla, Ursa Maior): o cabo de Alkaid a Megrez e a caçamba até Dubhe, com o raio de cada estrela;
// Alcor bem junto de Mizar.
const WAIN: [Pt, number][] = [[[470, 46], 0.9], [[491, 34], 1], [[512, 30], 1], [[531, 36], 0.75], [[534, 54], 0.95], [[560, 56], 1], [[558, 33], 1.15]]
const ALCOR: Pt = [494.6, 30.4]
// Mares escuros e crateras claras da lua (centro em 92, 58, raio 20).
const MARIA: [Pt, number, number][] = [[[84, 50], 6, 4.4], [[95, 46], 4.2, 3], [[100, 57], 5, 3.6], [[88, 63], 3.6, 2.6], [[79, 60], 2.6, 2]]
const CRATERS: [Pt, number][] = [[[96, 70], 1.6], [[104, 51], 1], [[78, 51], 0.9], [[90, 74], 1.1], [[83, 68], 0.7]]

// Manto de fumaça do incêndio deitando no céu (centro, raio), mais fechado a cada faixa; na derrota, já cinzento.
const PALL = samples(10).map((u, k): [Pt, number] => [[u * W + (noise(k + 7100) - 0.5) * 30, 14 + noise(k + 7110) * 46], 50 + noise(k + 7120) * 40])
const PALL_BY = [0.3, 0.5, 0.7, 0.9, 0.6]
// Cinza caindo: x, y de partida, deriva, duração e atraso; uma em cinco ainda em brasa.
const ASH = Array.from({ length: 30 }, (_, k) => [noise(k + 7300) * W, -10 + noise(k + 7310) * 120, (noise(k + 7320) - 0.5) * 60, 9 + noise(k + 7330) * 8, noise(k + 7340) * 12])
const ASH_BY = [6, 12, 18, 26, 30]

// Corvos rodando sobre o incêndio (centro, raio da volta, duração); chegam mais a cada faixa, todos na derrota.
const RAVENS = Array.from({ length: 6 }, (_, k): [Pt, number, number] => [[150 + k * 78 + noise(k + 7200) * 30, 56 + noise(k + 7210) * 56], 22 + noise(k + 7220) * 30, 10 + noise(k + 7230) * 8])
const RAVENS_BY = [1, 2, 3, 4, 6]
// Asas de corvo para cima e para baixo, com os mesmos comandos para o SMIL passar de uma à outra.
const WINGS_UP = 'M0 0C-2 -1 -4 -4 -9 -5C-6 -2 -4 0 -1 1L0 3L1 1C4 0 6 -2 9 -5C4 -4 2 -1 0 0Z'
const WINGS_DOWN = 'M0 0C-2 0 -5 1 -9 4C-6 3 -3 2 -1 1L0 3L1 1C3 2 6 3 9 4C5 1 2 0 0 0Z'

// Ilhotas no horizonte (x, meia largura, altura), estratos e rochedos de Hronesness e a espuma no pé dos penhascos.
const ISLES = [[24, 14, 4], [228, 10, 3], [404, 7, 2.4]]
const STRATA = 'M592 176Q606 177 614 182M596 184Q612 185 624 194M604 192Q618 194 632 204M590 196Q606 198 620 210M444 196Q456 192 470 190M432 206Q446 202 462 200M470 182Q480 180 492 181M548 168Q556 166 562 168'
const STACKS_SEA = `M652 ${HORIZON}L653.6 205L656.4 203.6L658 ${HORIZON}ZM662 ${HORIZON}L663 209L665.4 208L666.6 ${HORIZON}Z`
const SURF = [[422, 4], [432, 5], [640, 4], [649, 3], [658, 2.4], [668, 3]]

// Vila: ovelhas no cercado (x, para onde olham), vacas, troncos da pilha de lenha e as bétulas (x, altura).
const SHEEP = [[244, 1], [254, -1], [265, 1], [276, 1], [287, -1]]
const HUDDLE = [[284, 1], [289, -1], [293, 1], [297, -1], [291, 1]]
const COWS = [[408, 1], [438, -1]]
const LOGS = Array.from({ length: 15 }, (_, k): Pt => [-5 + (k % 5) * 2.5 + (Math.floor(k / 5) % 2) * 1.2, -1.3 - Math.floor(k / 5) * 2.3])
const BIRCHES = [[282, 17], [572, 14]]
// Gente fugindo pelo litoral (de x a x), por faixa.
const RUNNERS = [[530, 498], [276, 246], [646, 616]]
const RUNNERS_BY = [3, 3, 2, 1, 0]
// Corvos comendo diante das ruínas do salão na derrota (x, para onde olham, se bicam o chão).
const PICKERS: [number, number, boolean][] = [[356, 1, true], [364, -1, false], [372, 1, true]]

// Charneca: samambaias, algodão-do-pântano, flechas cravadas (ponta, ângulo), pegadas do dragão e fumaça rasteira.
const BRACKEN: Pt[] = [[22, 312], [96, 321], [178, 314], [290, 318], [346, 327], [466, 316], [538, 323], [626, 320], [664, 313]]
const COTTON: Pt[] = [[58, 314], [146, 322], [238, 312], [318, 320], [398, 314], [512, 316], [586, 322], [646, 326]]
const STUCK: [Pt, number][] = [[[72, 318], -64], [[208, 324], -116], [[228, 314], -72], [[396, 318], -104], [[452, 326], -60], [[592, 324], -118], [[650, 316], -78]]
const STUCK_BY = [0, 2, 4, 6, 7]
const TRACKS: Pt[] = [[50, 322], [124, 327], [200, 321], [272, 326], [352, 322], [424, 327], [500, 321], [572, 326], [640, 322]]
const TRACKS_BY = [0, 2, 4, 6, 9]
const LOW_SMOKE: [Pt, number][] = [[[90, 304], 40], [[300, 308], 50], [[520, 302], 46]]

// Língua de fogo com a base em (0, 0): sobe h, de meia largura w, com a ponta torta para lean.
const tongue = (h: number, w: number, lean: number) =>
  `M${num(-w)} 0C${num(-w)} ${num(-h * 0.4)} ${num(lean * 0.5 - w * 0.3)} ${num(-h * 0.7)} ${num(lean)} ${num(-h)}C${num(lean * 0.5 + w * 0.5)} ${num(-h * 0.6)} ${num(w)} ${num(-h * 0.35)} ${num(w)} 0Z`

/**
 * Fogo de três línguas (de fora para dentro: vermelha, laranja e o miolo claro), tremendo cada uma no seu ritmo. Ao
 * aparecer, pega e cresce da base (geat-ignite, cada um com seu atraso), a não ser que já venha aceso (lit).
 */
function Fire({ at, k = 1, seed, lit }: { at: Pt; k?: number; seed: number; lit?: boolean }) {
  return (
    <g transform={`translate(${pt(at)}) scale(${num(k)})`}>
      <g className={lit ? undefined : 'geat-ignite'} style={{ '--d': `${num(noise(seed + 99) * 0.9)}s` } as CSSProperties}>
      <ellipse cy={-4} rx={16} ry={10} fill="url(#geat-fireglow)" />
      {[[16, 6, 'geat-fire-0'], [11, 4, 'geat-fire-1'], [6, 2.2, 'geat-fire-2']].map(([h, w, id], j) => {
        const lean = (noise(seed + j) - 0.6) * 6
        const dur = num(0.35 + noise(seed + j + 10) * 0.3)
        return [-1, 1].map((side) => (
          <g key={`${j}${side}`} transform={`translate(${side * (3 - j)} 0)`}>
            <path d={tongue(Number(h) * (side < 0 ? 0.85 : 1), Number(w), lean + side)} fill={`url(#${id})`}>
              {!STILL && <animateTransform attributeName="transform" type="scale" values={`1 1;${num(1.1 - j * 0.05)} 0.8;0.9 ${num(1.2 + noise(seed + j) * 0.2)};1 1`} dur={`${dur}s`} begin={`${num(noise(seed + j + side) * 0.4)}s`} repeatCount="indefinite" />}
            </path>
          </g>
        ))
      })}
      </g>
    </g>
  )
}

/**
 * Coluna de fumaça saindo de (x, y): rolos que crescem e se apagam subindo e deitando para a esquerda, os de baixo
 * tingidos pelo fogo, e outros subindo por ela; thin é a fumaça da lareira. Ao aparecer, cresce da base (geat-plume).
 */
function Plume({ at, k, thin, seed }: { at: Pt; k: number; thin?: boolean; seed: number }) {
  const [x, y] = at
  const lean = -30 - noise(seed) * 20
  const billows = samples(8).map((u, j): [Pt, number, number] => [[x + lean * u * u * 1.4 + (noise(seed + j) - 0.5) * 8 * k, y - 4 * k - 150 * k * u], (5 + 20 * u) * k, 0.8 - 0.7 * u])
  return (
    <g className="geat-plume" opacity={thin ? 0.4 : 0.9}>
      {billows.map(([c, r, o], j) => <path key={j} d={blob(c, r, r * 0.7, seed + j * 7, 0.4)} fill={SMOKE} opacity={num(o)} />)}
      {!thin && billows.slice(0, 3).map(([c, r], j) => <path key={j} d={blob([c[0], c[1] + r * 0.2], r * 0.8, r * 0.45, seed + j * 7 + 3, 0.4)} fill="#B8461A" opacity={num(0.4 - j * 0.12)} />)}
      {!STILL && [0, 1, 2].map((j) => (
        <circle key={j} cx={x} cy={y - 6} r={5 * k} fill={SMOKE} opacity={0}>
          <animateTransform attributeName="transform" type="translate" values={`0 0;${num(lean * 0.7)} ${num(-120 * k)}`} dur={`${num(5 + j)}s`} begin={`${num(j * 1.8 + noise(seed + j) * 2)}s`} repeatCount="indefinite" />
          <animate attributeName="r" values={`${num(4 * k)};${num(16 * k)}`} dur={`${num(5 + j)}s`} begin={`${num(j * 1.8 + noise(seed + j) * 2)}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.5;0" dur={`${num(5 + j)}s`} begin={`${num(j * 1.8 + noise(seed + j) * 2)}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  )
}

type HouseState = 'calm' | 'burning' | 'ruin'

/**
 * Casa comprida de lados bojudos, com a base em (0, 0): parede de tábuas com os esteios inclinados por fora, teto de
 * colmo curvo com a cumeeira mais alta no meio, as tábuas cruzadas nas pontas da cumeeira terminando em cabeças
 * de bicho, a porta e o respiro do fogo da lareira. Ardendo, o colmo brilha em buracos, o fogo corre pela cumeeira e
 * a fumaça sobe grossa; em ruína, restam os esteios e os caibros quebrados sobre as brasas. O colmo é preso por cordas
 * com pedras penduradas na beira, a fumaça sai por um respiro coberto na cumeeira e a porta tem batente, verga e soleira
 * de pedra sobre o alicerce. O salão do Beowulf (hall), o melhor das casas e trono das dádivas dos gautas (v. 2325–2327),
 * tem as pontas das tábuas cruzadas douradas, escudos pendurados na parede e, na calma, o vigia de tocha na porta.
 */
function House({ x, w, h, state, seed, hall }: { x: number; w: number; h: number; state: HouseState; seed: number; hall?: boolean }) {
  const y = hill(x)
  const eave = -h * 0.34
  const wall = `M${-w} 0L${num(-w + 2)} ${num(eave)}Q0 ${num(eave - h * 0.05)} ${num(w - 2)} ${num(eave)}L${w} 0Z`
  const roof = `M${num(-w - 5)} ${num(eave + 3)}Q${num(-w * 0.95)} ${num(-h * 0.92)} ${num(-w * 0.55)} ${-h}Q0 ${num(-h * 1.07)} ${num(w * 0.55)} ${-h}Q${num(w * 0.95)} ${num(-h * 0.92)} ${num(w + 5)} ${num(eave + 3)}Q0 ${num(eave - h * 0.08)} ${num(-w - 5)} ${num(eave + 3)}Z`
  const thatch = samples(Math.round(w / 3)).map((u) => {
    const tx = -w * 0.9 + u * w * 1.8
    return `M${num(tx * 1.05)} ${num(eave + 1)}L${num(tx * 0.62)} ${num(-h * 0.98)}`
  }).join('')
  const ends = [-1, 1].map((side) => {
    const ex = side * w * 0.55
    return `M${num(ex - 4)} ${num(-h + 4)}L${num(ex + 5)} ${num(-h - 8)}q2 -2 0 -4M${num(ex + 4)} ${num(-h + 4)}L${num(ex - 5)} ${num(-h - 8)}q-2 -2 0 -4`
  }).join('')
  const posts = samples(5).map((u) => {
    const px = -w + 3 + u * (2 * w - 6)
    return `M${num(px + Math.sign(px) * 3)} 0L${num(px)} ${num(eave + 1)}`
  }).join('')
  const door = -w * 0.3
  const charred = state !== 'calm'
  // Parede e teto; o colmo e a porta mudam de cor aos poucos ao pegar fogo (geat-char).
  const body = (
    <>
      <path d={wall} fill={TIMBER} stroke="#050404" strokeWidth={0.6} />
      <path d={samples(Math.round(w / 2.5)).map((u) => `M${num(-w + 1 + u * (2 * w - 2))} -1V${num(eave + 1)}`).join('')} stroke="#0A0806" strokeWidth={0.5} />
      <path className="geat-char" d={`M${num(door - 3)} 0V${num(eave * 0.62)}Q${num(door)} ${num(eave * 0.8)} ${num(door + 3)} ${num(eave * 0.62)}V0Z`} style={{ fill: charred ? '#FFB038' : '#E08A30', opacity: charred ? 1 : 0.85 }} />
      <path className="geat-char" d={roof} stroke="#080605" strokeWidth={0.7} style={{ fill: charred ? '#1A120C' : THATCH }} />
      <path className="geat-char" d={thatch} strokeWidth={0.5} opacity={0.7} style={{ stroke: charred ? '#3A1A0C' : '#3A2E20' }} />
      <path d={`M${num(-w * 0.55)} ${-h}Q0 ${num(-h * 1.07)} ${num(w * 0.55)} ${-h}`} fill="none" stroke="#0A0806" strokeWidth={1.6} />
      <path d={ends} fill="none" stroke={TIMBER} strokeWidth={1.4} strokeLinecap="round" />
      {hall && <path d={ends} fill="none" stroke="#B8862A" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />}
      {/* Cordas sobre o colmo com as pedras penduradas, o respiro coberto e o alicerce de pedra. */}
      {[-0.6, 0, 0.6].map((u, k) => {
        const tx = u * w
        return (
          <g key={k}>
            <path d={`M${num(tx * 0.62)} ${num(-h * 0.99)}L${num(tx * 1.05)} ${num(eave + 1)}V${num(eave + 3)}`} fill="none" stroke="#0A0806" strokeWidth={0.5} />
            <path d={blob([tx * 1.05, eave + 4], 1.4, 1.1, seed + k * 3 + 40, 0.4)} fill="#2A2826" stroke="#0A0806" strokeWidth={0.3} />
          </g>
        )
      })}
      <path className="geat-char" d={`M${num(w * 0.1 - 4)} ${num(-h * 1.03)}L${num(w * 0.1)} ${num(-h * 1.03 - 4)}L${num(w * 0.1 + 4)} ${num(-h * 1.03)}Z`} stroke="#050404" strokeWidth={0.4} style={{ fill: charred ? '#120C08' : TIMBER }} />
      <path d={`M${-w} 0.4H${w}`} stroke="#1C1A18" strokeWidth={1.4} strokeDasharray="2.4 0.8" />
      {/* Batente, verga e soleira da porta. */}
      <path d={`M${num(door - 3.8)} 0V${num(eave * 0.6)}M${num(door + 3.8)} 0V${num(eave * 0.6)}M${num(door - 4.6)} ${num(eave * 0.66)}H${num(door + 4.6)}`} stroke="#2A1C12" strokeWidth={0.9} />
      <path d={`M${num(door - 4.4)} 0.6H${num(door + 4.4)}`} stroke="#2E2C2A" strokeWidth={1.2} />
      {hall && (
        <>
          <circle cx={num(door + 1.6)} cy={num(eave * 0.3)} r={0.7} fill="none" stroke="#6A5A40" strokeWidth={0.4} />
          {[-0.8, -0.6, 0.05, 0.3, 0.55, 0.8].map((u, k) => (
            <g key={k} transform={`translate(${num(u * w)} ${num(eave * 0.5)})`}>
              <circle r={2.2} fill={['#5A2418', '#24303C', '#6A5020'][k % 3]} stroke="#0A0806" strokeWidth={0.5} />
              <path d="M-2 0H2M0 -2V2" stroke="#0A0806" strokeWidth={0.3} opacity={0.6} />
              <circle r={0.7} fill="#8A7A60" />
            </g>
          ))}
          {[-1, 1].flatMap((side) => [-1, 1].map((tip) => (
            <circle key={`${side}${tip}`} cx={num(side * w * 0.55 + tip * 5.4)} cy={num(-h - 9)} r={0.7} fill="#FFD878">
              {!STILL && <animate attributeName="opacity" values="0.2;1;0.3" dur={`${num(2 + noise(seed + side + tip * 3) * 2)}s`} repeatCount="indefinite" />}
            </circle>
          )))}
        </>
      )}
    </>
  )
  // Buracos brilhando no colmo e o fogo correndo pela cumeeira.
  const blaze = (lit: boolean) => (
    <>
      {[[-0.5, -0.7], [0.1, -0.85], [0.6, -0.6], [-0.15, -0.55]].map(([u, v], k) => (
        <path key={k} d={blob([w * u, h * v], 3 + noise(seed + k) * 4, 2 + noise(seed + k + 5), seed + k * 7, 0.6)} fill="#FF7A1E" opacity={0.8}>
          {!STILL && <animate attributeName="opacity" values="0.5;1;0.6;0.9;0.5" dur={`${num(0.9 + noise(seed + k) * 0.8)}s`} repeatCount="indefinite" />}
        </path>
      ))}
      {samples(Math.max(2, Math.round(w / 12))).map((u, k) => <Fire key={k} at={[-w * 0.7 + u * w * 1.4, -h * (1.02 - Math.abs(u - 0.5) * 0.14)]} k={(0.7 + noise(seed + k + 20) * 0.5) * (h / 26)} seed={seed + k * 3} lit={lit} />)}
    </>
  )
  // Ao pegar fogo, o brilho e os buracos acendem devagar (geat-kindle); ao virar ruína, o teto em chamas desaba e some
  // (geat-collapse) e os caibros e as brasas aparecem por baixo.
  return (
    <g transform={`translate(${num(x)} ${num(y)})`}>
      {state === 'burning' && <ellipse className="geat-kindle" cy={-h * 0.6} rx={w * 2.2} ry={h * 1.4} fill="url(#geat-houseglow)" />}
      {state === 'ruin' ? (
        <>
          <g className="geat-kindle geat-late">
            <ellipse cy={-1} rx={w * 1.05} ry={3} fill="url(#geat-embers)" />
            <path d={samples(6).map((u, k) => {
              const rx = -w * 0.85 + u * w * 1.7
              return `M${num(rx * 1.1)} ${num(eave)}L${num(rx * 0.7 + (noise(seed + k) - 0.5) * 4)} ${num(eave - (h * 0.65 - eave) * (0.4 + noise(seed + k + 9) * 0.6))}`
            }).join('')} stroke="#0C0907" strokeWidth={1.3} strokeLinecap="round" />
            <path d={`M${num(-w * 0.55)} ${num(-h * 0.8)}L${num(-w * 0.1)} ${num(-h * 0.86)}`} stroke="#0C0907" strokeWidth={1.6} />
          </g>
          <g className="geat-collapse">{body}{blaze(true)}</g>
        </>
      ) : body}
      <path d={posts} stroke="#0E0A07" strokeWidth={1.2} strokeLinecap="round" />
      {state === 'burning' && <g className="geat-kindle">{blaze(false)}</g>}
      {state === 'ruin' && [-0.4, 0.3].map((u, k) => <Fire key={k} at={[w * u, -1]} k={0.35} seed={seed + k * 5} />)}
      <Plume key={state === 'burning' ? 'thick' : 'thin'} at={[w * 0.1, -h]} k={state === 'calm' ? 0.4 : h / 26} thin={state !== 'burning'} seed={seed} />
      {hall && state === 'calm' && (
        <g transform={`translate(${num(door - 6)} 0)`}>
          <Person pose="torch" rim="#C87A30" seed={seed} />
          <g transform="translate(-7 0) scale(-1 1)"><Hound /></g>
        </g>
      )}
    </g>
  )
}

/** Estrela com o halo e o brilho em cruz, piscando no seu ritmo. */
function Star({ at: [x, y], r, seed }: { at: Pt; r: number; seed: number }) {
  return (
    <g transform={`translate(${num(x)} ${num(y)})`}>
      <circle r={num(r * 4)} fill="url(#geat-starglow)" />
      <path d={`M0 ${num(-r * 4)}L${num(r * 0.3)} 0L0 ${num(r * 4)}L${num(-r * 0.3)} 0ZM${num(-r * 3)} 0L0 ${num(r * 0.25)}L${num(r * 3)} 0L0 ${num(-r * 0.25)}Z`} fill="#E8ECF6" opacity={0.45} />
      <circle r={num(r)} fill="#F4F6FF">
        {!STILL && <animate attributeName="opacity" values="1;0.5;1;0.8;1" dur={`${num(2 + noise(seed) * 3)}s`} begin={`${num(noise(seed + 1) * 3)}s`} repeatCount="indefinite" />}
      </circle>
    </g>
  )
}

/** Corvo dando voltas no céu, ora batendo as asas, ora planando, com a cauda em cunha. */
function Raven({ c, r, dur, seed }: { c: Pt; r: number; dur: number; seed: number }) {
  return (
    <g transform={`translate(${pt(c)})`}>
      <g>
        {!STILL && <animateMotion path={`M${num(r)} 0A${num(r)} ${num(r * 0.3)} 0 1 1 ${num(-r)} 0A${num(r)} ${num(r * 0.3)} 0 1 1 ${num(r)} 0`} dur={`${num(dur)}s`} begin={`${num(-noise(seed) * dur)}s`} repeatCount="indefinite" />}
        <g transform={`scale(${num(0.7 + noise(seed + 1) * 0.4)})`} fill="#060506" stroke="#4A1A10" strokeWidth={0.3}>
          <path d="M-1 1.4L0 6.4L1 1.4Z" />
          <path d={WINGS_UP}>
            {!STILL && <animate attributeName="d" values={`${WINGS_UP};${WINGS_DOWN};${WINGS_UP};${WINGS_UP}`} keyTimes="0;0.2;0.4;1" dur={`${num(1.3 + noise(seed + 2))}s`} repeatCount="indefinite" />}
          </path>
          <circle cy={-0.8} r={1.1} />
        </g>
      </g>
    </g>
  )
}

/**
 * Águia-rabalva de Earnaness, o cabo das águias: pousada no ninho do penhasco na calma, de cabeça clara e cauda
 * branca; com o fogo, plana em voltas largas sobre o cabo, de asas retas e as rêmiges abertas como dedos.
 */
function Eagle({ calm }: { calm: boolean }) {
  if (calm) {
    return (
      <g transform="translate(177 197)">
        <path d="M-0.6 -0.5L-1.6 2.6H0.6L0.8 -0.5Z" fill="#C8C4B8" />
        <path d="M0 0C-1.6 -1 -2 -4 -1.4 -6.4C-1 -8 1 -8 1.4 -6.4C2 -4 1.6 -1 0 0Z" fill="#14110E" stroke="#4A5266" strokeWidth={0.3} />
        <circle cx={0.2} cy={-7.4} r={1.1} fill="#8A8678" />
        <path d="M1.2 -7.6L2.3 -7.1L1.2 -6.8Z" fill="#B89A40" />
      </g>
    )
  }
  return (
    <g transform="translate(128 172)">
      <g>
        {!STILL && <animateMotion path="M30 0A30 9 0 1 0 -30 0A30 9 0 1 0 30 0" dur="16s" repeatCount="indefinite" />}
        <g fill="#0A0908" stroke="#6A2A16" strokeWidth={0.3}>
          {!STILL && <animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="5s" repeatCount="indefinite" />}
          <path d="M0 0C-3 -1 -7 -1 -12 0L-13 1L-11.6 1.2L-12.4 2L-10.8 1.8L-11 2.8L-9 2C-6 2 -3 2 -1 1.6L0 3L1 1.6C3 2 6 2 9 2L11 2.8L10.8 1.8L12.4 2L11.6 1.2L13 1L12 0C7 -1 3 -1 0 0Z" />
          <path d="M-1.2 3L0 5.8L1.2 3Z" fill="#D8D4C8" stroke="none" />
          <circle cy={-0.8} r={1} fill="#9A9484" stroke="none" />
        </g>
      </g>
    </g>
  )
}

/**
 * Barco comprido: casco de tábuas sobrepostas com a proa e a popa enroladas, a borda curva com os escudos, os remos,
 * o mastro com os estais, a verga e a vela quadrada de listras; balança devagar e se espelha no mar.
 */
function Ship({ calm }: { calm: boolean }) {
  const lit = calm ? '#4A5266' : '#8A3A1E'
  const sail = samples(6)
  return (
    <g transform={`translate(272 ${HORIZON + 1}) scale(1.2)`}>
      <g opacity={0.25} stroke={lit} strokeWidth={0.5} strokeLinecap="round">
        <path d="M-12 1.6h8M2 2.6h9M-6 4.2h10M-2 6h5" />
      </g>
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="-1.4;1.2;-1.4" dur="7s" repeatCount="indefinite" />}
        <path d="M0 -27L-15.6 -11M0 -27L15.6 -11" stroke="#07080C" strokeWidth={0.3} />
        <path d="M-13 -4Q-14.6 -7 -16.6 -10.6Q-17.4 -12.2 -16 -12.4Q-14.8 -12.2 -15.4 -11Q-13.6 -7.2 -11.6 -5Q0 -3.4 11.6 -5Q13.6 -7.2 15.4 -11Q14.8 -12.2 16 -12.4Q17.4 -12.2 16.6 -10.6Q14.6 -7 13 -4Q0 1.6 -13 -4Z" fill="#07080C" />
        <path d="M-13.2 -4.4Q0 -1.2 13.2 -4.4M-12.4 -3.2Q0 -0.2 12.4 -3.2" fill="none" stroke={lit} strokeWidth={0.3} opacity={0.5} />
        <path d={samples(6).map((u) => `M${num(-9 + 18 * u)} ${num(-3.8 + 0.8 * (1 - ((-9 + 18 * u) / 11.6) ** 2))}l${num(-1.6 + u * 0.4)} 5.4`).join('')} stroke="#07080C" strokeWidth={0.4} />
        {samples(8).slice(1, -1).map((u, k) => {
          const x = -10 + 20 * u
          return <circle key={k} cx={num(x)} cy={num(-4.6 + 0.8 * (1 - (x / 11.6) ** 2))} r={1} fill={k % 2 ? '#3A1A12' : '#1E242E'} stroke={lit} strokeWidth={0.2} />
        })}
        <path d="M-0.35 -4.4V-27H0.35V-4.4Z" fill="#07080C" />
        {sail.slice(0, -1).map((u, j) => (
          <path key={j} d={`M${num(-8.8 + 17.6 * u)} -25.2H${num(-8.8 + 17.6 * sail[j + 1])}L${num(-7.6 + 15.2 * sail[j + 1])} -10H${num(-7.6 + 15.2 * u)}Z`} fill={j % 2 ? (calm ? '#2E3240' : '#6A2A16') : calm ? '#1A1C24' : '#2A1410'} />
        ))}
        <path d="M-8.8 -25.2Q-10.2 -17.6 -7.6 -10" fill="none" stroke={lit} strokeWidth={0.4} opacity={0.6} />
        <path d="M-8.4 -21H8.4M-8 -16.4H8" stroke="#07080C" strokeWidth={0.25} strokeDasharray="0.8 0.8" />
        <path d="M-9.4 -25.4H9.4" stroke="#07080C" strokeWidth={0.8} strokeLinecap="round" />
      </g>
    </g>
  )
}

/**
 * O túmulo do tesouro em Earnaness, de onde o dragão saiu: o monte com as pedras em pé, a porta de arcos de pedra e,
 * com o dragão fora, o ouro acendendo a porta e o riacho quente de fogo de batalha correndo dela (v. 2542–2547); na
 * derrota o brilho míngua. Na calma, fechado no escuro.
 */
function Mound({ s, calm }: { s: number; calm: boolean }) {
  return (
    <g transform="translate(112 202)">
      <path d="M-18 1C-14 -6 -6 -10 0 -10C6 -10 14 -6 18 1Z" fill="#0B0C11" />
      <path d="M-14 -3C-9 -8 -3 -9.4 2 -9.2" fill="none" stroke={calm ? '#4A5266' : '#7A3420'} strokeWidth={0.5} opacity={0.5} />
      <path d={samples(10).map((u) => `M${num(-15 + u * 30)} ${num(-1 - 8 * Math.sin(u * Math.PI))}l${num((noise(u * 10 + 7650) - 0.5) * 0.8)} -0.8`).join('')} stroke="#1E2226" strokeWidth={0.3} />
      <path d="M-21 1V-3.4H-19.6V1ZM19.4 1V-2.8H20.8V1ZM-24 1.4V-1.8H-23V1.4Z" fill="#14161C" />
      <path d="M-3.6 1V-3.4Q0 -6.4 3.6 -3.4V1Z" fill="#050406" stroke="#2A2A30" strokeWidth={0.9} />
      <g className="geat-fade" style={{ opacity: calm ? 0 : s === 4 ? 0.3 : 1 }}>
        <ellipse cy={-1} rx={10} ry={6} fill="url(#geat-fireglow)" />
        <path d="M-2.6 1V-2.9Q0 -5.2 2.6 -2.9V1Z" fill="url(#geat-hoardglow)">
          {!STILL && <animate attributeName="opacity" values="0.7;1;0.8;1;0.7" dur="1.8s" repeatCount="indefinite" />}
        </path>
        <path d="M0 1C1 4 -2 6 0 8C2 10 4 10 5 12" fill="none" stroke="#FF6A1E" strokeWidth={2} opacity={0.3} />
        <path d="M0 1C1 4 -2 6 0 8C2 10 4 10 5 12" fill="none" stroke="#FFB038" strokeWidth={0.8} strokeDasharray="1.6 1">
          {!STILL && <animate attributeName="stroke-dashoffset" values="0;-5.2" dur="1.2s" repeatCount="indefinite" />}
        </path>
      </g>
    </g>
  )
}

/**
 * A pira do Beowulf no alto de Hronesness (v. 3137–3155): a lenha cruzada, os postes com os elmos, os escudos e as
 * cotas pendurados, o fogo, a fumaça de lenha subindo preta, os gautas de lança em volta e a mulher de cabelo preso
 * cantando o lamento de braços erguidos.
 */
function Pyre() {
  return (
    <g className="geat-kindle" transform="translate(512 174.6)">
      <Plume at={[0, -5]} k={0.8} seed={7500} />
      <path d="M-8 0.4V-12M8 0.4V-12M-8.6 -11.4H8.6" stroke="#0A0908" strokeWidth={0.6} />
      <path d={[0, 1, 2, 3].map((j) => `M${j % 2 ? -7 : -6.4} ${num(-0.8 - j * 1.4)}H${j % 2 ? 7 : 6.4}`).join('')} stroke="#1A120C" strokeWidth={1.2} />
      <g fill="#2A2824" stroke="#0A0908" strokeWidth={0.2}>
        <path d="M-6.2 -11.4V-10.4A1.4 1.4 0 0 0 -3.4 -10.4V-11.4ZM-4.8 -10.4V-9.2" />
        <circle cx={-0.6} cy={-9.6} r={1.5} fill="#3A2418" />
        <circle cx={3.4} cy={-9.6} r={1.5} fill="#24303C" />
        <path d="M5.6 -11.4H7.4L7.8 -8.4H5.2Z" fill="#4A4844" />
      </g>
      <Fire at={[0, -4]} k={0.45} seed={7510} lit />
      {[-16, -13, 14, 17].map((x, k) => (
        <g key={k} transform={`translate(${x} 0.4) scale(${x < 0 ? 1 : -1} 1) scale(0.7)`}>
          <Person pose="stand" rim="#8A3A1E" />
          <path d="M2 0.4L2.6 -13" stroke="#050406" strokeWidth={0.5} />
        </g>
      ))}
      <g transform="translate(-21 0.6) scale(0.72)"><Person pose="lament" rim="#8A3A1E" /></g>
    </g>
  )
}

type Pose = 'stand' | 'torch' | 'bucket' | 'lament' | 'kneel' | 'run'
// Pernas e braços de cada pose; a corrida alterna duas passadas.
const LIMBS: Record<Pose, string> = {
  stand: 'M-1 0L-0.7 -4M1 0L0.7 -4M-1.2 -7.2L-1.8 -4M1.2 -7.2L1.8 -4',
  torch: 'M-1 0L-0.7 -4M1 0L0.7 -4M-1.2 -7.2L-1.8 -4M1.2 -7.2L2.7 -10',
  bucket: 'M-1 0L-0.7 -4M1 0L0.7 -4M-1.2 -7.2L1.6 -5.6M1.2 -7.2L3 -5.6',
  lament: 'M-1.2 -7.2L-2.6 -10.6M1.2 -7.2L2.6 -10.6',
  kneel: 'M-1.8 0L0.4 -0.4L-0.4 -3.2M1.4 0L1 -2.8M-0.8 -4.6L0.8 -2M1 -4.6L1.8 -2.2',
  run: 'M0 -6.8L-2.4 -5M1.6 -7L3.4 -8.4',
}
const STRIDES = ['M0 -4L-2 -1.6L-3 0M0.4 -4L1.6 -2L2.6 -1', 'M0 -4L1 -2L2.4 -0.4M0.4 -4L-1 -2.2L-1.6 0']

/** Gauta em silhueta, de pé na origem, com a borda tocada pela luz (rim). */
function Person({ pose, rim, seed = 0 }: { pose: Pose; rim: string; seed?: number }) {
  const lean = pose === 'run' ? 16 : pose === 'kneel' ? 20 : 0
  return (
    <g>
      <path d={LIMBS[pose]} stroke="#050406" strokeWidth={0.9} strokeLinecap="round" fill="none" />
      {pose === 'run' && (
        <path d={STRIDES[0]} stroke="#050406" strokeWidth={0.9} strokeLinecap="round" fill="none">
          {!STILL && <animate attributeName="d" values={`${STRIDES[0]};${STRIDES[1]};${STRIDES[0]}`} dur="0.4s" repeatCount="indefinite" />}
        </path>
      )}
      <g transform={`translate(0 ${pose === 'kneel' ? 2.8 : 0}) rotate(${lean} 0 -4)`} fill="#050406" stroke={rim} strokeWidth={0.3}>
        <path d={pose === 'lament' ? 'M-2 0L-1.2 -7.6Q0 -8.4 1.2 -7.6L2 0Z' : 'M-1.6 -3.4L-1.2 -7.6Q0 -8.4 1.2 -7.6L1.6 -3.4Z'} />
        <circle cy={-9.2} r={1.1} />
        {pose === 'lament' && <circle cx={-1} cy={-10} r={0.6} stroke="none" />}
      </g>
      {pose === 'bucket' && <path d="M2.4 -5.8H4.2L3.9 -3.8H2.7Z" fill="#2A1C12" />}
      {pose === 'torch' && (
        <g transform="translate(2.8 -10.4)">
          <circle r={7} fill="url(#geat-fireglow)" />
          <Fire at={[0, 0]} k={0.16} seed={seed + 3} lit />
        </g>
      )}
    </g>
  )
}

/** Corre de from a to seguindo o litoral e some, de novo e de novo, cada um no seu tempo. */
function Flee({ from, to, seed, children }: { from: number; to: number; seed: number; children: ReactNode }) {
  const dur = `${num(3 + noise(seed) * 1.6)}s`
  const begin = `${num(noise(seed + 1) * 3)}s`
  const path = samples(6).map((u, k) => `${k ? 'L' : 'M'}${num((to - from) * u)} ${num(hill(from + (to - from) * u) - hill(from))}`).join('')
  return (
    <g transform={on(from)}>
      <g>
        {!STILL && <animateMotion path={path} dur={dur} begin={begin} repeatCount="indefinite" />}
        {!STILL && <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.8;1" dur={dur} begin={begin} repeatCount="indefinite" />}
        <g transform={`scale(${Math.sign(to - from)} 1)`}>{children}</g>
      </g>
    </g>
  )
}

/** Ovelha de lã clara, pastando ou de cabeça erguida, assustada. */
function Sheep({ x, f, up }: { x: number; f: number; up: boolean }) {
  return (
    <g transform={`${on(x)} scale(${f} 1)`}>
      <path d="M-1.8 0V-2.6M-0.8 0V-2.6M1 0V-2.6M1.9 0V-2.6" stroke="#0A0808" strokeWidth={0.6} />
      <path d={blob([0, -3.8], 2.8, 1.8, x, 0.45)} fill="#4E4A42" />
      <path d={blob([-0.3, -4.7], 2, 0.7, x + 3, 0.4)} fill="#8A8478" opacity={0.5} />
      <g transform={up ? 'translate(3 -5.4) rotate(-20)' : 'translate(2.9 -2.4) rotate(40)'}>
        <ellipse rx={1.2} ry={0.75} fill="#0E0C0A" />
      </g>
    </g>
  )
}

/** Vaca de chifres curtos, pastando ou de cabeça erguida. */
function Cow({ x, f, up, rim }: { x: number; f: number; up: boolean; rim: string }) {
  return (
    <g transform={`${on(x)} scale(${f} 1)`} fill="#120E0B">
      <path d="M-4 0V-3.4M-2.8 0V-3.4M3 0V-3.4M4 0V-3.4M-5 -6Q-6 -4 -5.6 -2.4" stroke="#120E0B" strokeWidth={0.8} fill="none" />
      <path d={blob([0, -5.2], 5, 2.4, x, 0.25)} />
      <path d="M-3 -7.3Q0 -7.9 3 -7.3" stroke={rim} strokeWidth={0.4} fill="none" opacity={0.6} />
      <path d={up ? 'M4 -6.4L5.4 -8.2L7.4 -8L7.2 -6.6L5.4 -5.4Z' : 'M4 -6L6 -3.6L7.4 -2.4L6.8 -1.6L5 -3L3.6 -4.6Z'} />
      {up && <path d="M5.6 -8.2l-0.8 -1.2M6.6 -8.2l0.6 -1.2" stroke="#2A2620" strokeWidth={0.4} />}
    </g>
  )
}

const HORSE_STAND = 'M-4 -5.6V0M-3 -5.6V0M3 -5.6V0M4 -5.6V0'
const GALLOP = ['M-4 -5.6L-6 -2.4L-6.6 0M-3 -5.6L-4.4 -3L-3.6 -0.4M3 -5.6L5 -3.4L6.6 -3M4 -5.6L6.4 -4.4L7.6 -5', 'M-4 -5.6L-3 -2.6L-1.6 -0.6M-3 -5.6L-1.6 -3L-0.6 -1M3 -5.6L2.4 -2.6L1 -0.8M4 -5.6L3.6 -2.6L2.6 -0.4']

/** Cavalo pastando (graze) ou em disparada (run), de crina curta e cauda solta ao vento. */
function Horse({ graze, run, rim }: { graze?: boolean; run?: boolean; rim: string }) {
  return (
    <g>
      <path d={run ? GALLOP[0] : HORSE_STAND} stroke="#0A0808" strokeWidth={0.9} strokeLinecap="round" fill="none">
        {run && !STILL && <animate attributeName="d" values={`${GALLOP[0]};${GALLOP[1]};${GALLOP[0]}`} dur="0.45s" repeatCount="indefinite" />}
      </path>
      <path d="M-5 -7.4C-5 -9.6 4 -10 5.2 -8C5.6 -6.4 4 -5.2 3 -5.2H-3.6C-5.2 -5.2 -5.6 -6 -5 -7.4Z" fill="#0A0808" stroke={rim} strokeWidth={0.3} />
      <path d={graze ? 'M3.4 -8.2L6.4 -4.6L7.6 -2.4L6.6 -1.8L4.8 -4L3 -6Z' : 'M3.2 -8.4C4.4 -9.6 5.4 -10.8 6.2 -11.2L8.6 -9.6L8.2 -8.8L6.4 -9.2C5.8 -8.2 5 -7 4.4 -6.2Z'} fill="#0A0808" stroke={rim} strokeWidth={0.3} />
      <path d={graze ? 'M3.6 -8.4l0.8 -0.6M4.4 -7.4l0.8 -0.6M5.2 -6.4l0.8 -0.6' : 'M3.6 -8.8l-0.8 -0.6M4.4 -9.8l-0.8 -0.6M5.2 -10.6l-0.8 -0.6M6.2 -11.2l-0.2 -0.9'} stroke="#0A0808" strokeWidth={0.5} />
      <path d={run ? 'M-5 -8Q-7.6 -8.6 -9 -7.4' : 'M-5 -8Q-6.6 -7 -6.4 -4'} stroke="#0A0808" strokeWidth={0.9} fill="none" strokeLinecap="round" />
    </g>
  )
}

/** Corvo pousado, bicando o chão (peck) ou de cabeça erguida, com o bico grosso e a cauda em cunha. */
function Perched({ peck }: { peck?: boolean }) {
  return (
    <g fill="#050405" stroke="#6A2A16" strokeWidth={0.25}>
      <path d="M0.2 -0.9V0M0.8 -0.9V0" stroke="#050405" strokeWidth={0.4} />
      <path d="M-3.4 -1.6L-1.6 -2.6C-0.6 -3.4 0.8 -3.4 1.6 -2.4L1.2 -0.8L-1.6 -1Z" />
      <g transform={peck ? 'rotate(50 1.4 -2.4)' : undefined}>
        <path d="M1.2 -2.2C1.2 -3.6 2.6 -4 3 -3L4.2 -2.8L3 -2.2Z" />
      </g>
    </g>
  )
}

/** Cão deitado de focinho nas patas, junto do vigia. */
function Hound() {
  return (
    <g fill="#08070A" stroke="#6A4A30" strokeWidth={0.25}>
      <path d="M-4 0C-4.4 -1.6 -3 -2.6 -1 -2.6H1.6L2.6 -3.4L3.2 -2.6L4.6 -1.2L5.6 -0.4L5.4 0Z" />
      <path d="M-4 -0.4Q-5.6 -0.4 -6 0.2" fill="none" stroke="#08070A" strokeWidth={0.6} />
    </g>
  )
}

/** Barco a remo levando gente para longe da praia em chamas, os remos subindo e descendo, devagar mar adentro. */
function Skiff() {
  const strokes = ['M-3 -1.4L-6 1.2M1 -1.4L-2 1.2', 'M-3 -1.4L-4.6 1.6M1 -1.4L-0.6 1.6']
  return (
    <g className="geat-kindle" transform={`translate(214 ${HORIZON + 22})`}>
      <g>
        {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;-26 -6" dur="50s" repeatCount="indefinite" />}
        {!STILL && <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.06;0.9;1" dur="50s" repeatCount="indefinite" />}
        <path d="M-7 -1.2Q0 1.6 6 -1.2L7 -2.8L5.6 -2H-6Z" fill="#07080C" stroke="#8A3A1E" strokeWidth={0.25} />
        {[-3.4, -1, 1.4, 3.6].map((x, k) => <circle key={k} cx={x} cy={-3.2 + (k % 2) * 0.3} r={0.8} fill="#07080C" stroke="#8A3A1E" strokeWidth={0.2} />)}
        <path d={strokes[0]} stroke="#07080C" strokeWidth={0.4}>
          {!STILL && <animate attributeName="d" values={`${strokes[0]};${strokes[1]};${strokes[0]}`} dur="1.6s" repeatCount="indefinite" />}
        </path>
        <path d="M-6 0.8h-2M-2 1h-1.6" stroke="#E8A070" strokeWidth={0.3} opacity={0.5} />
      </g>
    </g>
  )
}

/** Lobo sentado no alto do litoral, uivando de focinho para cima (as feras da batalha, na derrota). */
function Wolf({ x }: { x: number }) {
  return (
    <g className="geat-kindle" transform={on(x)} fill="#050405" stroke="#6A2A16" strokeWidth={0.3}>
      <path d="M-4 -0.4Q-6.6 -0.6 -7.6 0.2" fill="none" stroke="#050405" strokeWidth={1.1} strokeLinecap="round" />
      <path d="M-4 0C-5 -2 -4.6 -5 -2.4 -6L0.6 -9.4C1 -10.6 1.4 -11.6 2.2 -12.4L4.6 -15L5.2 -14.4L3.6 -11.8L4 -11C3.8 -10 3 -9.6 2.4 -9C2.6 -6 2.4 -3 1.6 0H0.6V-3.6L-0.4 -1.4L-1 0Z" />
      <path d="M1.2 -11.6L0.6 -13.6L2 -12.6Z" />
    </g>
  )
}

/** Poço de alavanca (picota): o parapeito de pedra, o poste em forquilha, a vara com a pedra de contrapeso e o balde. */
function Well({ x }: { x: number }) {
  return (
    <g transform={on(x)} strokeLinecap="round" fill="none" stroke="#18120E">
      <path d="M-3.4 0V-2.6H3.4V0Z" fill="#1A1816" strokeWidth={0.5} />
      <path d="M-3.4 -1.3H3.4" strokeWidth={0.4} strokeDasharray="1.4 0.8" />
      <path d="M6 0.4L6.4 -10.6M6.4 -10.6L5.6 -11.8M6.4 -10.6L7.2 -11.8" strokeWidth={1} />
      <path d="M-1 -6.6L16 -15.4" strokeWidth={0.7} />
      <path d={blob([16.4, -15.6], 1.6, 1.2, 7700, 0.4)} fill="#1C1A18" stroke="none" />
      <path d="M-1 -6.6V-3.4" strokeWidth={0.3} />
      <path d="M-1.9 -3.6H-0.1L-0.4 -2H-1.6Z" fill="#2A1C12" stroke="none" />
    </g>
  )
}

/** Casa de barcos (naust) de pedra seca e teto de turfa, aberta para o mar, com a popa enrolada do barco lá dentro. */
function Naust({ x }: { x: number }) {
  return (
    <g transform={on(x)}>
      <path d="M-12 0L-11 -6L0 -12L11 -6L12 0Z" fill="#100E0C" />
      <path d="M-11 -1.6H11M-10.6 -3.4H10.6M-10.2 -5H10.2" stroke="#1C1A18" strokeWidth={0.5} strokeDasharray="2 0.7" />
      <path d="M-6 0V-6L0 -9.6L6 -6V0Z" fill="#050405" />
      <path d="M0 -0.4Q-1.2 -6 1.6 -8.2Q2.8 -8.6 2.2 -7.4" fill="none" stroke="#2A1C12" strokeWidth={0.7} />
      <path d="M-12.6 -5.6L0 -12.6L12.6 -5.6" fill="none" stroke="#1C2216" strokeWidth={1.6} strokeLinejoin="round" />
      <path d={samples(12).map((u) => `M${num(-12 + u * 24)} ${num(-5.8 - 6.6 * (1 - Math.abs(u - 0.5) * 2))}l${num((u - 0.5) * 1.4)} -1.4`).join('')} stroke="#242A1A" strokeWidth={0.4} />
    </g>
  )
}

/** Pilha de lenha encostada no salão, sob um telheiro; pega fogo na faixa 2 e vira brasa na derrota. */
function Woodpile({ x, s, calm }: { x: number; s: number; calm: boolean }) {
  const burnt = !calm && s >= 2
  return (
    <g transform={on(x)}>
      <path d="M-7.6 -9L7.4 -8L8 -7L-8.2 -8Z" fill={TIMBER} />
      <path d="M-6.8 0V-8.4M6.8 0V-7.6" stroke={TIMBER} strokeWidth={0.8} />
      {LOGS.map(([lx, ly], k) => <circle key={k} cx={lx} cy={ly} r={1.2} fill={burnt ? '#120A06' : '#2E2216'} stroke="#120C08" strokeWidth={0.35} />)}
      {!burnt && LOGS.map(([lx, ly], k) => <circle key={k} cx={lx} cy={ly} r={0.45} fill="none" stroke="#3E3020" strokeWidth={0.25} />)}
      {burnt && s < 4 && <Fire at={[0, -3]} k={0.45} seed={7800} />}
      {burnt && s === 4 && <ellipse cy={-1} rx={7} ry={1.6} fill="url(#geat-embers)" />}
    </g>
  )
}

/** Varal de peixe (hjell): os cavaletes, as duas varas e as fileiras de bacalhau secando. */
function Rack({ x, rim }: { x: number; rim: string }) {
  return (
    <g transform={on(x)}>
      <path d="M-10 0L-8 -11L-6 0M6 0L8 -11L10 0M-8 -10.4H8M-8 -6.8H8" stroke="#140F0B" strokeWidth={0.7} fill="none" strokeLinecap="round" />
      {[-10.4, -6.8].flatMap((y) => samples(7).slice(1, -1).map((u, k) => (
        <path key={`${y}${k}`} d={`M${num(-7 + u * 14)} ${y}c-0.6 0.8 -0.6 2.4 0 3.2c0.6 -0.8 0.6 -2.4 0 -3.2Z`} fill="#3A342C" stroke={rim} strokeWidth={0.2} strokeOpacity={0.35} />
      )))}
    </g>
  )
}

/** Carroça de duas rodas com feno, de varais no chão; pega fogo na faixa 3 e fica a carcaça na derrota. */
function Cart({ x, s, calm }: { x: number; s: number; calm: boolean }) {
  const burnt = !calm && s === 4
  return (
    <g transform={on(x)}>
      <path d="M5.4 -5.4L14 -0.6" stroke="#1A120C" strokeWidth={0.8} strokeLinecap="round" />
      {!burnt && <path d={blob([-1, -8.6], 7, 2.6, 7850, 0.5)} fill={calm || s < 3 ? '#2A2216' : '#1A0E08'} />}
      <path d="M-8 -5.4H6L6.6 -7.4H-7.4Z" fill={burnt ? '#0A0605' : '#2A1E14'} stroke="#120C08" strokeWidth={0.4} />
      <circle cy={-3.4} r={3.3} fill="none" stroke="#1A120C" strokeWidth={0.8} />
      <path d={samples(6).slice(0, -1).map((u) => `M0 -3.4l${pt(polar(3.2, u * 360))}`).join('')} stroke="#1A120C" strokeWidth={0.4} />
      {!calm && s === 3 && <Fire at={[-1, -8]} k={0.42} seed={7900} />}
    </g>
  )
}

/** Bétula de tronco claro com as marcas escuras e a copa rala; queimada, ficam os galhos nus. */
function Birch({ x, h, seed, burnt }: { x: number; h: number; seed: number; burnt: boolean }) {
  return (
    <g transform={on(x)}>
      <path d={`M0 0Q-0.6 ${num(-h * 0.5)} 0.4 ${-h}`} stroke={burnt ? '#2A2622' : '#7A766C'} strokeWidth={1.1} fill="none" />
      <path d={samples(5).map((u) => `M-0.5 ${num(-1 - h * u * 0.85)}h1`).join('')} stroke="#0A0908" strokeWidth={0.5} />
      {burnt ? (
        <path d={`M0.2 ${num(-h * 0.6)}l-3 -3M0.3 ${num(-h * 0.75)}l3 -2.6M0.4 ${num(-h * 0.9)}l-2 -2.4`} stroke="#141210" strokeWidth={0.5} />
      ) : (
        [[0, -h], [-3, -h * 0.8], [3, -h * 0.78], [-1, -h * 0.62], [2, -h * 0.94]].map(([cx, cy], k) => <path key={k} d={blob([cx, cy], 3, 2.6, seed + k * 5, 0.6)} fill="#0B0D0A" opacity={0.92} />)
      )}
    </g>
  )
}

/** Samambaia: frondes arqueadas com os folíolos diminuindo até a ponta; seca e preta depois do fogo. */
function Bracken({ at: [x, y], seed, burnt }: { at: Pt; seed: number; burnt: boolean }) {
  return (
    <g fill="none" stroke={burnt ? '#0E0906' : '#2C2614'} strokeWidth={0.6} strokeLinecap="round">
      {[-1, -0.3, 0.5, 1].map((side, j) => {
        const w = 8 + noise(seed + j) * 6
        const h = 9 + noise(seed + j + 4) * 6
        const c: Pt[] = [[x, y], [x + side, y - h * 0.7], [x + side * w * 0.5, y - h * 1.1], [x + side * w, y - h * 0.75]]
        const leaves = samples(6).slice(1, -1).map((t) => {
          const [px, py] = at(c, t)
          const { nx, ny } = frame(c, t)
          const l = 2.4 * (1 - t)
          return `M${num(px + nx * l)} ${num(py + ny * l)}L${num(px - nx * l)} ${num(py - ny * l)}`
        })
        return <path key={j} d={`M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}${leaves.join('')}`} />
      })}
    </g>
  )
}

/** Algodão-do-pântano: três hastes com os tufos brancos balançando, pegando a luz da lua ou do fogo. */
function Cotton({ at: c, seed, tint }: { at: Pt; seed: number; tint: string }) {
  return (
    <g transform={`translate(${pt(c)})`}>
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="-3;4;-3" dur={`${num(3 + noise(seed) * 2)}s`} repeatCount="indefinite" />}
        {[-2, 0, 2.4].map((dx, j) => {
          const tip: Pt = [dx + (noise(seed + j) - 0.5) * 2, -10 - noise(seed + j + 3) * 5]
          return (
            <g key={j}>
              <path d={`M0 0Q${num(dx * 0.3)} ${num(tip[1] * 0.5)} ${pt(tip)}`} stroke="#2A2616" strokeWidth={0.5} fill="none" />
              <path d={blob(tip, 1.3, 1.1, seed + j * 5, 0.6)} fill={tint} />
            </g>
          )
        })}
      </g>
    </g>
  )
}

/** Flecha perdida cravada na urze, com as penas; perto do fogo, as penas viram brasa. */
function Stuck({ at: c, angle, burning }: { at: Pt; angle: number; burning: boolean }) {
  return (
    <g transform={`translate(${pt(c)}) rotate(${angle})`}>
      <path d="M-1.2 0H14" stroke="#3A2C1C" strokeWidth={0.6} />
      <path d="M10.6 0L13.6 -1.6L14.2 -0.2ZM10.6 0L13.6 1.6L14.2 0.2Z" fill={burning ? '#1A0E08' : '#7A7268'} />
      {burning && (
        <circle cx={12.6} r={0.8} fill="#FF8A2A">
          {!STILL && <animate attributeName="opacity" values="0.3;1;0.4" dur="1.3s" repeatCount="indefinite" />}
        </circle>
      )}
    </g>
  )
}

/** Pegada de três dedos chamuscada na urze (achatada pela perspectiva do chão), com brasas nas pontas enquanto arde. */
function Track({ at: c, seed, hot }: { at: Pt; seed: number; hot: boolean }) {
  return (
    <g fill="#060403" opacity={0.9}>
      <path d={blob(c, 3, 1.1, seed, 0.4)} />
      {[-1.3, 0, 1.3].map((dy, j) => (
        <g key={j}>
          <path d={blob([c[0] - 4.4 + Math.abs(dy) * 0.8, c[1] + dy * 0.9], 2.2, 0.5, seed + j * 3, 0.4, dy * 8)} />
          {hot && (
            <circle cx={num(c[0] - 6.4 + Math.abs(dy) * 0.8)} cy={num(c[1] + dy * 1.1)} r={0.5} fill="#FF8A2A">
              {!STILL && <animate attributeName="opacity" values="0.2;0.9;0.3" dur={`${num(1 + noise(seed + j) * 1.5)}s`} repeatCount="indefinite" />}
            </circle>
          )}
        </g>
      ))}
    </g>
  )
}

/**
 * O escudo de tília amarela do Wiglaf, que a onda de fogo queimou até o umbo (v. 2672–2673): ardendo na faixa 3, com
 * as tábuas, a borda comida pela brasa e as chamas no aro; na derrota, só o umbo de ferro no aro carbonizado.
 */
function Linden({ s }: { s: number }) {
  return (
    <g transform="translate(232 322)">
      <g transform="scale(1 0.45)">
        {s === 3 ? (
          <>
            <circle r={11} fill="#B8923A" stroke="#5A3A14" strokeWidth={0.8} />
            <path d="M-7 -8.4V8.4M-2.4 -10.8V10.8M2.4 -10.8V10.8M7 -8.4V8.4" stroke="#7A5A22" strokeWidth={0.5} />
            <path d={blob([5, 1], 8, 9, 8300, 0.5)} fill="#1A0E08" />
            <path d={blob([5, 1], 8, 9, 8300, 0.5)} fill="none" stroke="#FF8A2A" strokeWidth={0.8}>
              {!STILL && <animate attributeName="opacity" values="0.5;1;0.6" dur="1.1s" repeatCount="indefinite" />}
            </path>
          </>
        ) : (
          <circle r={11} fill="none" stroke="#120A06" strokeWidth={1.6} strokeDasharray="6 4 2 5" />
        )}
        <circle r={3.2} fill="#4A4440" stroke="#16100C" strokeWidth={0.6} />
        <circle cx={-1} cy={-1} r={1} fill="#FFB878" opacity={0.5} />
      </g>
      {s === 3 ? [8, 3, 10].map((x, k) => <Fire key={k} at={[x, k - 1]} k={0.3} seed={8310 + k * 5} />) : <ellipse rx={9} ry={2.4} fill="url(#geat-embers)" opacity={0.5} />}
    </g>
  )
}

// Céu, mar e brilhos ficam fora das camadas; os relevos correm.
function FarLayer({ s, calm }: { s: number; calm: boolean }) {
  const rim = calm ? '#5A6478' : '#8A3A22'
  return (
    <g>
      {ISLES.map(([x, w, h], k) => <path key={k} d={`M${x - w} ${HORIZON}Q${num(x - w * 0.3)} ${HORIZON - h} ${x} ${num(HORIZON - h * 0.9)}Q${num(x + w * 0.5)} ${num(HORIZON - h * 0.8)} ${x + w} ${HORIZON}Z`} fill="#0A0B10" />)}
      {/* Cabo de Hronesness, com o monte no alto, os estratos, os rochedos e a espuma no pé; e o mais baixo de Earnaness. */}
      <path d={`M420 ${HORIZON}C440 ${HORIZON - 8} 452 182 482 176L560 172C578 172 588 168 600 170C616 174 628 196 650 ${HORIZON}Z`} fill="#0D0E14" />
      <path d="M534 173C540 162 560 160 568 172Z" fill="#0D0E14" />
      <path d={`M482 176L560 172M600 170C616 174 628 196 650 ${HORIZON}`} fill="none" stroke={rim} strokeWidth={0.7} opacity={0.4} />
      <path d={STRATA} fill="none" stroke="#181A24" strokeWidth={0.6} />
      <path d={STACKS_SEA} fill="#0D0E14" stroke={rim} strokeWidth={0.3} strokeOpacity={0.4} />
      <g stroke={calm ? '#A8B4C8' : '#E8A070'} strokeWidth={0.6} strokeLinecap="round">
        {SURF.map(([x, l], k) => (
          <path key={k} d={`M${x} ${num(HORIZON + 1.2 + (k % 2) * 0.8)}h${l}`} opacity={0.3}>
            {!STILL && <animate attributeName="opacity" values="0.1;0.6;0.1" dur={`${num(3 + noise(k + 7400) * 2)}s`} begin={`${num(noise(k + 7410) * 3)}s`} repeatCount="indefinite" />}
          </path>
        ))}
      </g>
      <path d={`M60 ${HORIZON}C80 ${HORIZON - 6} 100 202 130 200C160 199 176 206 196 ${HORIZON}Z`} fill="#0D0E14" />
      <path d="M166 211L169 205.6L171.4 203.8L173 200.4L175.6 198.6L178.8 198.2L180.6 200.6L181.6 203L184 206L187 211Z" fill="#0D0E14" stroke={rim} strokeWidth={0.3} strokeOpacity={0.5} />
      <path d="M174 201.6l1.2 4l-0.8 3M179.4 200.4l-0.6 3.4M170.6 206.4l2.4 1" fill="none" stroke="#181A24" strokeWidth={0.4} />
      <path d={blob([177, 197.8], 3.4, 1.1, 7600, 0.6)} fill="#16130E" />
      <path d="M174 198l-1 -0.8M180 197.6l1.2 -0.6M175.6 197.2l-0.4 -1M178.6 197.2l0.6 -0.9" stroke="#1E1A14" strokeWidth={0.3} />
      <Mound s={s} calm={calm} />
      <Eagle calm={calm} />
      {!calm && s === 4 && <Pyre />}
      {!calm && s >= 1 && s < 4 && <Skiff />}
      {/* Barco de vela quadrada, com a proa e a popa altas, e outro bem longe. */}
      <Ship calm={calm} />
      <g transform={`translate(388 ${HORIZON})`} fill="#0A0B10">
        <path d="M-6 -1Q0 1 6 -1L7 -3.4Q6 -2 4 -2H-4Q-6 -2 -7 -3.4Z" />
        <path d="M-0.2 -2V-11H0.2V-2Z" />
        <path d="M-3 -10.4H3L2.6 -3.4H-2.6Z" fill={calm ? '#161820' : '#22120E'} />
      </g>
      {/* Marolas no mar, que pegam a luz da lua ou do fogo. */}
      <g stroke={calm ? '#8A9AB8' : '#E06A30'} strokeWidth={0.6} strokeLinecap="round" opacity={0.35}>
        {samples(16).slice(1).map((u, k) => <path key={k} d={`M${num(u * W - 20)} ${num(HORIZON + 6 + noise(k + 6300) * 34)}h${num(4 + noise(k + 6310) * 10)}`} />)}
      </g>
    </g>
  )
}

function MidLayer({ s, calm }: { s: number; calm: boolean }) {
  const state = (order: number): HouseState => (calm ? 'calm' : s === 4 ? 'ruin' : order < BURNING[s] ? 'burning' : 'calm')
  const rim = calm ? '#4A5266' : '#B8501E'
  const fleeing = !calm && s < 4
  return (
    <g>
      <path d={HILL} fill={LAND} />
      <path d={samples(68).map((u, k) => `${k ? 'L' : 'M'}${num(u * W)} ${num(hill(u * W))}`).join('')} fill="none" stroke={calm ? '#2A3040' : '#4A2014'} strokeWidth={0.8} opacity={0.6} />
      {/* Espuma batendo na praia, por baixo do litoral. */}
      <g stroke={calm ? '#8A98B0' : '#D88A5A'} strokeWidth={0.5} strokeLinecap="round" fill="none">
        {samples(12).slice(1).map((u, k) => (
          <path key={k} d={`M${num(u * W - 24)} ${num(hill(u * W - 24) - 1.6)}q4 -1 9 0`} opacity={0.2}>
            {!STILL && <animate attributeName="opacity" values="0;0.5;0" dur={`${num(4 + noise(k + 7450) * 3)}s`} begin={`${num(noise(k + 7460) * 4)}s`} repeatCount="indefinite" />}
          </path>
        ))}
      </g>
      {PINES.map(([x, h], k) => (
        <path key={k} d={`M${x} ${num(hill(x) + 1)}V${num(hill(x) - h * 0.2)}${[0, 1, 2, 3].map((j) => `L${num(x - h * (0.32 - j * 0.07))} ${num(hill(x) - h * (0.2 + j * 0.2))}L${x} ${num(hill(x) - h * (0.34 + j * 0.2))}L${num(x + h * (0.32 - j * 0.07))} ${num(hill(x) - h * (0.2 + j * 0.2))}`).join('')}L${x} ${num(hill(x) - h)}Z`} fill="#08080A" />
      ))}
      {BIRCHES.map(([x, h], k) => <Birch key={k} x={x} h={h} seed={7950 + k * 9} burnt={!calm && s >= 3} />)}
      <Naust x={248} />
      <Well x={146} />
      <Rack x={530} rim={rim} />
      <Cart x={456} s={s} calm={calm} />
      <g stroke="#120E0A" strokeWidth={0.9} strokeLinecap="round" fill="none">
        {FENCES.map(([a, b], k) => (
          <g key={k}>
            <path d={samples(24).map((u, j) => `${j ? 'L' : 'M'}${num(a + u * (b - a))} ${num(hill(a + u * (b - a)) - 4)}`).join('')} />
            <path d={samples(Math.round((b - a) / 7)).map((u) => `M${num(a + u * (b - a))} ${num(hill(a + u * (b - a)) + 1)}v-7`).join('')} />
          </g>
        ))}
      </g>
      {STACKS.map(([x, h], k) => {
        const y = hill(x)
        return (
          <g key={k}>
            <path d={`M${x - h * 0.55} ${num(y)}Q${x - h * 0.5} ${num(y - h * 0.8)} ${x} ${num(y - h)}Q${x + h * 0.5} ${num(y - h * 0.8)} ${x + h * 0.55} ${num(y)}Z`} fill="#241C12" />
            <path d={`M${x} ${num(y - h)}v-3`} stroke="#120E0A" strokeWidth={0.8} />
            {!calm && s < 4 && k < s && <Fire at={[x, y - h * 0.3]} k={0.5} seed={6400 + k * 5} />}
          </g>
        )
      })}
      {/* Bichos: pastando na calma, juntos e de cabeça erguida no incêndio; na derrota já fugiram. */}
      {calm && SHEEP.map(([x, f], k) => <Sheep key={k} x={x} f={f} up={k === 2} />)}
      {fleeing && HUDDLE.map(([x, f], k) => <Sheep key={k} x={x} f={f} up />)}
      {(calm || fleeing) && COWS.map(([x, f], k) => <Cow key={k} x={x} f={f} up={!calm || k === 1} rim={rim} />)}
      {calm && <g transform={on(548)}><Horse graze rim={rim} /></g>}
      {fleeing && <Flee from={566} to={512} seed={7960}><Horse run rim={rim} /></Flee>}
      <Woodpile x={392} s={s} calm={calm} />
      {/* Barcos emborcados na praia, de quilha para cima sobre os cavaletes. */}
      {[[104, 1], [116, -1]].map(([x, f], k) => (
        <g key={k} transform={`${on(x)} scale(${f} 1)`}>
          <path d="M-5 0V-1.6M4 0V-1.6" stroke="#140F0B" strokeWidth={0.6} />
          <path d="M-6.6 -1.4Q-6 -4.4 0 -4.6Q5 -4.4 6.6 -2.6L7.4 -3.6L6.8 -1.4Z" fill="#14100C" stroke={rim} strokeWidth={0.3} strokeOpacity={0.5} />
          <path d="M-6 -2.4Q0 -3.4 6.4 -2" fill="none" stroke="#241C14" strokeWidth={0.3} />
        </g>
      ))}
      {HOUSES.map(([x, w, h, order], k) => <House key={k} x={x} w={w} h={h} state={state(order)} seed={6500 + k * 31} hall={k === 2} />)}
      {/* Gente: a mulher no poço na calma; a fila de baldes até a primeira casa em chamas e os que fogem; na derrota, o
          que chora de joelhos diante do salão e o lobo uivando. */}
      {calm && <g transform={`${on(152)} scale(-1 1)`}><Person pose="bucket" rim={rim} /></g>}
      {!calm && s < 2 && (
        <g className="geat-kindle">
          {[154, 162, 170].map((x, k) => <g key={k} transform={on(x)}><Person pose="bucket" rim={rim} /></g>)}
          <g transform={on(174)} stroke="#8AA0C0" strokeWidth={0.5} fill="none" strokeLinecap="round">
            <path d="M0 -5.6q2 -2.4 3.6 -1.6M0.4 -4.8q1.8 -1 3.2 0.4" opacity={0.6}>
              {!STILL && <animate attributeName="opacity" values="0;0.8;0" dur="1.4s" repeatCount="indefinite" />}
            </path>
          </g>
        </g>
      )}
      {fleeing && RUNNERS.slice(0, RUNNERS_BY[s]).map(([from, to], k) => <Flee key={k} from={from} to={to} seed={7970 + k * 7}><Person pose="run" rim={rim} /></Flee>)}
      {!calm && s === 4 && (
        <g className="geat-kindle">
          <g transform={on(300)}><Person pose="stand" rim={rim} /></g>
          <g transform={`${on(308)} scale(-1 1)`}><Person pose="kneel" rim={rim} /></g>
          <Wolf x={226} />
          {/* Os corvos já descem para o banquete nas ruínas. */}
          {PICKERS.map(([x, f, peck], k) => <g key={k} transform={`${on(x)} scale(${f} 1)`}><Perched peck={peck} /></g>)}
        </g>
      )}
    </g>
  )
}

function NearLayer({ s, calm }: { s: number; calm: boolean }) {
  const fires = calm ? 0 : NEAR_FIRES[s]
  const step = calm ? 0 : s
  return (
    <g>
      <path d={GROUND} fill="url(#geat-heath)" />
      {/* Fumaça rasteira correndo sobre a charneca e as pegadas chamuscadas do dragão. */}
      {!calm && LOW_SMOKE.map(([c, r], k) => (
        <path key={k} d={blob(c, r, r * 0.12, 8100 + k * 7, 0.5)} fill={SMOKE} opacity={0.45}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;-14 -2;0 0" dur={`${12 + k * 3}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="opacity" values="0.25;0.55;0.25" dur={`${7 + k * 2}s`} repeatCount="indefinite" />}
        </path>
      ))}
      {TRACKS.slice(0, TRACKS_BY[step]).map((c, k) => <Track key={k} at={c} seed={8150 + k * 7} hot={s < 4} />)}
      {BRACKEN.map((c, k) => <Bracken key={k} at={c} seed={8200 + k * 9} burnt={!calm && s >= 2} />)}
      {COTTON.map((c, k) => <Cotton key={k} at={c} seed={8250 + k * 7} tint={calm ? '#B8BECA' : '#E0A878'} />)}
      {!calm && SCORCH.slice(0, s === 4 ? 4 : fires).map(([c, rx], k) => (
        <g key={k}>
          <path d={blob(c, rx, rx * 0.16, 6700 + k * 7, 0.5)} fill="#050403" opacity={0.85} />
          {[-0.5, -0.1, 0.3, 0.6].map((u, j) => (
            <circle key={j} cx={num(c[0] + u * rx)} cy={num(c[1] + (noise(k * 4 + j + 6720) - 0.5) * 3)} r={0.9} fill="#FF8A2A">
              {!STILL && <animate attributeName="opacity" values="0.3;1;0.4" dur={`${num(1 + noise(k * 4 + j) * 1.4)}s`} repeatCount="indefinite" />}
            </circle>
          ))}
        </g>
      ))}
      {/* Urze: tufos de hastes com as flores miúdas, apagadas pela noite. */}
      {HEATHER.map(([x, y], k) => (
        <g key={k}>
          <path d={[-3, -1.5, 0, 1.5, 3].map((dx, j) => `M${num(x)} ${num(y)}q${num(dx * 0.5)} -3 ${num(dx + (noise(k * 5 + j + 6800) - 0.5) * 2)} ${num(-4 - noise(k * 5 + j + 6810) * 4)}`).join('')} fill="none" stroke="#1E1A12" strokeWidth={0.8} strokeLinecap="round" />
          {[-2, 0, 2].map((dx, j) => <circle key={j} cx={num(x + dx)} cy={num(y - 5 - noise(k * 3 + j + 6820) * 3)} r={0.8} fill={calm ? '#3A2A40' : '#5A2A30'} />)}
        </g>
      ))}
      {ROCKS.map(([c, rx, ry], k) => (
        <g key={k}>
          <path d={blob(c, rx, ry, 6900 + k * 7, 0.4)} fill="#1C1A1A" stroke="#2E2A28" strokeWidth={0.6} />
          <path d={blob([c[0] - 1, c[1] - ry * 0.45], rx * 0.6, ry * 0.3, 6920 + k * 7, 0.3)} fill={calm ? '#4A5266' : '#6A3420'} opacity={0.35} />
          {[-0.5, 0.1, 0.45].map((u, j) => <path key={j} d={blob([c[0] + u * rx, c[1] + (noise(k * 3 + j + 6930) - 0.6) * ry], 1 + noise(k * 3 + j + 6940), 0.6, 6950 + k * 9 + j, 0.6)} fill="#5A6248" opacity={0.35} />)}
        </g>
      ))}
      {STUCK.slice(0, STUCK_BY[step]).map(([c, a], k) => <Stuck key={k} at={c} angle={a} burning={s < 4 && k % 3 === 0} />)}
      {/* O balde largado da fila, com a água derramada, e a roda quebrada da carroça. */}
      {step >= 1 && (
        <g transform="translate(300 321)">
          <path d={blob([6, 1.6], 7, 1.4, 8350, 0.4)} fill="#141A22" />
          <path d="M2 1.4h7" stroke="#E08A40" strokeWidth={0.4} opacity={0.5} />
          <g transform="rotate(80)">
            <path d="M-2.6 -3H2.6L2.2 3H-2.2Z" fill="#2A1C12" stroke="#140E08" strokeWidth={0.4} />
            <path d="M-2.5 -1.6H2.5M-2.3 1.6H2.3" stroke="#4A4440" strokeWidth={0.5} />
            <path d="M-2.6 -3Q0 -6.4 2.6 -3" fill="none" stroke="#3A3430" strokeWidth={0.4} />
          </g>
        </g>
      )}
      {step >= 2 && (
        <g transform="translate(482 322)">
          <g transform="scale(1 0.4)" stroke="#1E140C" fill="none">
            <path d="M5 -2.6A5.6 5.6 0 1 1 3.4 4.4" strokeWidth={1.4} />
            <path d={samples(6).slice(0, 5).map((u, k) => `M0 0l${pt(polar(k === 2 ? 3 : 5.2, u * 300 + 30))}`).join('')} strokeWidth={0.8} />
            <circle r={1.2} fill="#2A2420" />
          </g>
          <path d="M5 -1l6 2.6" stroke="#1E140C" strokeWidth={1.2} strokeLinecap="round" />
        </g>
      )}
      {!calm && s >= 3 && <Linden s={s} />}
      {/* Escudo redondo largado, com o umbo e as tábuas, e a lança caída. */}
      <g transform="translate(118 318) rotate(-8) scale(1 0.5)">
        <circle r={10} fill="#3A2418" stroke="#16100C" strokeWidth={1.4} />
        <path d="M-6 -8V8M0 -10V10M6 -8V8" stroke="#22160E" strokeWidth={0.6} />
        <circle r={3} fill="#5A5048" stroke="#16100C" strokeWidth={0.6} />
        <circle cx={-1} cy={-1} r={1} fill={calm ? '#9AA6BC' : '#FFB878'} opacity={0.6} />
      </g>
      <path d="M440 324L486 314" stroke="#2A1C12" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M486 314L496 311.6L489 316Z" fill="#4A4642" />
      {HEATH_FIRES.slice(0, fires).map(([x, y, k], j) => <Fire key={j} at={[x, y]} k={k * 0.7} seed={6600 + j * 9} />)}
    </g>
  )
}

/** Cenário da Gautlândia (ver o topo do arquivo); speed 0 deixa as camadas paradas, como na isca. */
export function Geatland({ s, speed, calm = false }: { s: number; speed: number; calm?: boolean }) {
  const glow = calm ? 0 : GLOW[s]
  const sparks = calm ? 0 : SPARKS_BY[s]
  return (
    <svg overflow="hidden">
      <defs>
        <linearGradient id="geat-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#05060B" />
          <stop offset=".6" stopColor="#0E1020" />
          <stop offset="1" stopColor="#1C2236" />
        </linearGradient>
        <radialGradient id="geat-blaze" cx=".5" cy="1" r=".8">
          <stop offset="0" stopColor="#FF7A2A" stopOpacity={0.7} />
          <stop offset=".45" stopColor="#B8300E" stopOpacity={0.35} />
          <stop offset="1" stopColor="#5A100A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="geat-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141A2A" />
          <stop offset="1" stopColor="#06080E" />
        </linearGradient>
        <linearGradient id="geat-glitter" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="geat-moon" cx=".4" cy=".35">
          <stop offset="0" stopColor="#F4F1E2" />
          <stop offset="1" stopColor="#B8B6A6" />
        </radialGradient>
        <radialGradient id="geat-halo">
          <stop offset=".3" stopColor="#C8D0E0" stopOpacity={0.2} />
          <stop offset="1" stopColor="#C8D0E0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="geat-cloud">
          <stop offset=".4" stopColor="#0A0808" stopOpacity={0.85} />
          <stop offset="1" stopColor="#0A0808" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="geat-cloudlit" cx=".5" cy=".9" r=".7">
          <stop offset="0" stopColor="#C8501E" stopOpacity={0.45} />
          <stop offset="1" stopColor="#C8501E" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="geat-houseglow">
          <stop offset="0" stopColor="#FF9A3A" stopOpacity={0.55} />
          <stop offset="1" stopColor="#B8300E" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="geat-fireglow">
          <stop offset="0" stopColor="#FFB038" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FF7A1E" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="geat-embers">
          <stop offset="0" stopColor="#FF8A2A" stopOpacity={0.9} />
          <stop offset=".6" stopColor="#8C2A0E" stopOpacity={0.6} />
          <stop offset="1" stopColor="#2A0A04" stopOpacity={0} />
        </radialGradient>
        {[['#C8300E', '#FF7A1E'], ['#FF7A1E', '#FFB038'], ['#FFB038', '#FFF4C2']].map(([tip, base], k) => (
          <linearGradient key={k} id={`geat-fire-${k}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={base} />
            <stop offset=".55" stopColor={tip} stopOpacity={0.9} />
            <stop offset="1" stopColor={tip} stopOpacity={0} />
          </linearGradient>
        ))}
        <linearGradient id="geat-heath" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E1812" />
          <stop offset=".3" stopColor={NEAR} />
          <stop offset="1" stopColor="#060504" />
        </linearGradient>
        <radialGradient id="geat-haze">
          <stop offset="0" stopColor="#8A5038" stopOpacity={0.22} />
          <stop offset="1" stopColor="#8A5038" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="geat-starglow">
          <stop offset="0" stopColor="#DCE4FF" stopOpacity={0.5} />
          <stop offset="1" stopColor="#DCE4FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="geat-hoardglow" cx=".5" cy=".8" r=".8">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset=".5" stopColor="#E8962A" />
          <stop offset="1" stopColor="#7A2A0E" />
        </radialGradient>
        {[['geat-pall', '#140C0A'], ['geat-pallgrey', '#2A2624']].map(([id, color]) => (
          <radialGradient key={id} id={id}>
            <stop offset=".35" stopColor={color} stopOpacity={0.9} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </radialGradient>
        ))}
        <clipPath id="geat-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#geat-frame)">
        <rect width={W} height={330} fill="url(#geat-sky)" />
        {/* O que depende do brilho do incêndio passa de uma faixa a outra aos poucos (geat-fade). */}
        <g className="geat-fade" style={{ opacity: 1 - glow * 0.7 }}>
          {samples(26).map((u, k) => (
            <circle key={k} cx={num(u * W)} cy={num(6 + noise(k + 6000) * 150)} r={num(0.4 + noise(k + 6020) * 0.7)} fill="#E4E8F0" opacity={num(0.2 + noise(k + 6040) * 0.5)}>
              {!STILL && k % 3 === 0 && <animate attributeName="opacity" values="0.7;0.15;0.7" dur={`${num(2.5 + noise(k + 6060) * 3)}s`} repeatCount="indefinite" />}
            </circle>
          ))}
          {/* O Carro, ligado por um traço apagado, e Alcor junto de Mizar. */}
          <path d={`M${WAIN.slice(0, 4).map(([c]) => pt(c)).join('L')}L${pt(WAIN[4][0])}L${pt(WAIN[5][0])}L${pt(WAIN[6][0])}L${pt(WAIN[3][0])}`} fill="none" stroke="#8A96B0" strokeWidth={0.3} opacity={0.12} />
          {WAIN.map(([c, r], k) => <Star key={k} at={c} r={r} seed={7050 + k * 3} />)}
          <circle cx={ALCOR[0]} cy={ALCOR[1]} r={0.45} fill="#DCE2F0" opacity={0.7} />
          {/* Estrela cadente de vez em quando, só na noite calma. */}
          {calm && !STILL && (
            <path d="M0 0L24 -9.4L23.6 -10.2Z" fill="#E8ECF6" opacity={0}>
              <animateTransform attributeName="transform" type="translate" values="330 26;330 26;300 38;272 49;272 49" keyTimes="0;0.9;0.93;0.96;1" dur="13s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0;0.9;0;0" keyTimes="0;0.9;0.93;0.96;1" dur="13s" repeatCount="indefinite" />
            </path>
          )}
        </g>
        <circle className="geat-fade" cx={92} cy={58} r={70} fill="url(#geat-halo)" style={{ opacity: 1 - glow * 0.6 }} />
        <circle className="geat-fade" cx={92} cy={58} r={46} fill="none" stroke="#C8D0E0" strokeWidth={2.4} style={{ opacity: calm ? 0.06 : 0 }} />
        <circle className="geat-fade" cx={92} cy={58} r={20} fill="url(#geat-moon)" style={{ opacity: 1 - glow * 0.4 }} />
        {/* Mares e crateras da lua; atrás da fumaça, ela avermelha. */}
        <g className="geat-fade" style={{ opacity: 1 - glow * 0.4 }}>
          {MARIA.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, 7060 + k * 7, 0.45)} fill="#8A887A" opacity={0.35} />)}
          {CRATERS.map(([[x, y], r], k) => (
            <g key={k}>
              <circle cx={x} cy={y} r={r} fill="#FFFFF4" opacity={0.35} />
              <circle cx={x + r * 0.2} cy={y + r * 0.2} r={r * 0.6} fill="#9A9888" opacity={0.3} />
            </g>
          ))}
          <path d="M96 70L99 76.4M96 70L106.4 72.6M96 70L90.6 76.6M96 70L101 61" stroke="#FFFFF4" strokeWidth={0.3} opacity={0.2} />
        </g>
        <path d="M86 46a14 14 0 1 0 18 18a17 17 0 0 1 -18 -18Z" fill="#9A9888" opacity={0.25} />
        <circle className="geat-fade" cx={92} cy={58} r={20} fill="#C2441A" style={{ opacity: glow * 0.4 }} />
        <g className="geat-fade" style={{ opacity: glow }}>
          <ellipse cx={340} cy={HORIZON + 40} rx={460} ry={190} fill="url(#geat-blaze)">
            {!STILL && <animate attributeName="opacity" values="1;0.8;1" dur="2.6s" repeatCount="indefinite" />}
          </ellipse>
        </g>
        <Layer speed={speed} factor={0.04}>
          <g>
            {[[70, 40, 80], [250, 70, 110], [420, 34, 90], [600, 60, 100]].map(([x, y, rx], k) => (
              <g key={k}>
                <path d={blob([x, y], rx, rx * 0.14, 7000 + k * 7, 0.35)} fill="url(#geat-cloud)" opacity={calm ? 0.6 : 0.9} />
                <path className="geat-fade" d={blob([x, y + 3], rx * 0.9, rx * 0.1, 7020 + k * 7, 0.35)} fill="url(#geat-cloudlit)" style={{ opacity: glow }} />
              </g>
            ))}
          </g>
        </Layer>
        {/* Manto de fumaça do incêndio, de barriga acesa por baixo, e os corvos rodando nele. */}
        <Layer speed={speed} factor={0.02}>
          <g className="geat-fade" style={{ opacity: calm ? 0 : PALL_BY[s] }}>
            {PALL.map(([c, r], k) => (
              <g key={k}>
                {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${num(-6 - noise(k + 7130) * 8)} 2;0 0`} dur={`${num(18 + noise(k + 7140) * 10)}s`} repeatCount="indefinite" />}
                <path d={blob(c, r, r * 0.34, 7150 + k * 7, 0.45)} fill={s === 4 ? 'url(#geat-pallgrey)' : 'url(#geat-pall)'} />
                <path d={blob([c[0], c[1] + r * 0.2], r * 0.8, r * 0.12, 7160 + k * 7, 0.4)} fill="url(#geat-cloudlit)" opacity={s === 4 ? 0.3 : 1} />
              </g>
            ))}
          </g>
        </Layer>
        {!calm && RAVENS.slice(0, RAVENS_BY[s]).map(([c, r, dur], k) => <Raven key={k} c={c} r={r} dur={dur} seed={7250 + k * 5} />)}
        {/* Mar até o litoral, com o rastro da lua ou do fogo partido nas marolas. */}
        <rect y={HORIZON} width={W} height={70} fill="url(#geat-sea)" />
        <path d={`M0 ${HORIZON + 0.5}H${W}`} stroke={calm ? '#5A6478' : '#8A3A22'} strokeWidth={0.6} opacity={0.6} />
        <path className="geat-fade" d={`M86 ${HORIZON + 2}h12l6 40h-24Z`} fill="url(#geat-glitter)" style={{ opacity: 0.35 * (1 - glow) }} />
        <g className="geat-fade" stroke="#E8ECF4" strokeWidth={0.6} strokeLinecap="round" style={{ opacity: 0.6 * (1 - glow) }}>
          {samples(10).map((u, k) => (
            <path key={k} d={`M${num(92 - 2 - u * 9 + (noise(k + 7480) - 0.5) * 4)} ${num(HORIZON + 3 + u * 36)}h${num(3 + u * 12)}`}>
              {!STILL && <animate attributeName="opacity" values="1;0.2;1" dur={`${num(1.4 + noise(k + 7490) * 2)}s`} repeatCount="indefinite" />}
            </path>
          ))}
        </g>
        <path className="geat-fade" d={`M300 ${HORIZON + 2}h80l40 40h-160Z`} fill="#FF7A2A" style={{ opacity: glow * 0.18 }} />
        <g className="geat-fade" stroke="#FFA050" strokeWidth={0.7} strokeLinecap="round" style={{ opacity: glow * 0.7 }}>
          {samples(12).map((u, k) => (
            <path key={k} d={`M${num(330 - u * 60 + noise(k + 7500) * 40)} ${num(HORIZON + 3 + u * 36)}h${num(4 + u * 14)}`}>
              {!STILL && <animate attributeName="opacity" values="0.9;0.3;0.9" dur={`${num(0.9 + noise(k + 7510) * 1.4)}s`} repeatCount="indefinite" />}
            </path>
          ))}
        </g>
        <Layer speed={speed} factor={0.1}><FarLayer s={s} calm={calm} /></Layer>
        <Layer speed={speed} factor={0.3}><MidLayer s={s} calm={calm} /></Layer>
        <Layer speed={speed} factor={0.55}>
          <g className="geat-fade" fill="url(#geat-haze)" style={{ opacity: calm ? 0.4 : 0.6 + Math.min(s, 3) * 0.25 }}>
            {[[110, 270, 140], [360, 262, 120], [580, 274, 150]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.14} />)}
          </g>
        </Layer>
        <Layer speed={speed} factor={1}><NearLayer s={s} calm={calm} /></Layer>
        {/* Cinza caindo do manto de fumaça, girando no ar; umas ainda em brasa. */}
        {!STILL && !calm && ASH.slice(0, ASH_BY[s]).map(([x, y, dx, dur, delay], k) => (
          <g key={k} transform={`translate(${num(x)} ${num(y)})`}>
            <path d={blob([0, 0], 1.2 + noise(k + 7350) * 0.6, 0.6, 7360 + k, 0.5)} fill={k % 5 ? '#5A524C' : '#FF9A4A'} opacity={0}>
              <animateMotion path={`M0 0c${num(dx)} 60 ${num(-dx)} 140 ${num(dx * 0.5)} ${num(330 - y)}`} rotate="auto" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0.8;0.8;0" keyTimes="0;0.1;0.8;1" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
            </path>
          </g>
        ))}
        {!STILL && SPARKS.slice(0, sparks).map(([x, y, dx, dy, dur, delay], k) => (
          <circle key={k} cx={num(x)} cy={num(y)} r={num(0.8 + noise(k + 6260) * 0.8)} fill="#FFC85A" opacity={0}>
            <animateMotion path={`M0 0q${num(dx * 0.2)} ${num(-dy * 0.5)} ${num(dx)} ${num(-dy)}`} dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0.8;0" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    </svg>
  )
}
