import type { CSSProperties } from 'react'
import { blob, noise, num, pt, samples, STILL, type Pt } from './art'
import { Layer } from './Graveyard'

/**
 * Gautlândia, a terra dos gautas no Beowulf (2207–2335), por onde o dragão vermelho caminha: acordado pelo roubo da taça,
 * ele sai do túmulo à noite cuspindo fogo, queima as casas e o salão do próprio Beowulf, "o trono das dádivas", e volta
 * ao túmulo antes do dia. Ao fundo, o mar com o cabo alto de Hronesness, onde o monte do Beowulf seria erguido, visível
 * aos navegantes, e um barco de vela quadrada; no meio, o litoral com as casas compridas de teto de colmo, as tábuas
 * cruzadas nas empenas, cercas e medas de feno; na frente, a charneca de urze com o escudo e a lança largados. A cada
 * faixa queimam mais casas (BURNING), o céu avermelha, a fumaça engrossa, as faíscas sobem e a urze pega fogo; derrotado,
 * o fogo se apaga e ficam as ruínas fumegando. Calmo (calm, na isca do túmulo), ainda nada queima: as portas acesas pelo
 * fogo da lareira, a fumaça fina saindo dos telhados e a lua no mar. As camadas correm em parallax (Layer).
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
 * a fumaça sobe grossa; em ruína, restam os esteios e os caibros quebrados sobre as brasas.
 */
function House({ x, w, h, state, seed }: { x: number; w: number; h: number; state: HouseState; seed: number }) {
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
    </g>
  )
}

// Céu, mar e brilhos ficam fora das camadas; os relevos correm.
function FarLayer({ calm }: { calm: boolean }) {
  return (
    <g>
      {/* Cabo de Hronesness, com o monte no alto, e o mais baixo de Earnaness, onde fica o túmulo do dragão. */}
      <path d={`M420 ${HORIZON}C440 ${HORIZON - 8} 452 182 482 176L560 172C578 172 588 168 600 170C616 174 628 196 650 ${HORIZON}Z`} fill="#0D0E14" />
      <path d="M534 173C540 162 560 160 568 172Z" fill="#0D0E14" />
      <path d={`M482 176L560 172M600 170C616 174 628 196 650 ${HORIZON}`} fill="none" stroke={calm ? '#5A6478' : '#8A3A22'} strokeWidth={0.7} opacity={0.4} />
      <path d={`M60 ${HORIZON}C80 ${HORIZON - 6} 100 202 130 200C160 199 176 206 196 ${HORIZON}Z`} fill="#0D0E14" />
      {/* Barco de vela quadrada, com a proa e a popa altas. */}
      <g transform={`translate(272 ${HORIZON - 1})`} fill="#07080C">
        <path d="M-12 -2Q0 2 12 -2L14 -6Q12 -3 10 -3H-10Q-12 -3 -14 -6Z" />
        <path d="M-0.5 -3V-20H0.5V-3Z" />
        <path d="M-7 -19H7L6 -8H-6Z" fill={calm ? '#1A1C24' : '#2A1410'} />
        <path d="M-7 -19H7L6 -8H-6Z" fill="none" stroke={calm ? '#4A5266' : '#7A2E1A'} strokeWidth={0.4} strokeDasharray="2 1.4" />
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
  return (
    <g>
      <path d={HILL} fill={LAND} />
      <path d={samples(68).map((u, k) => `${k ? 'L' : 'M'}${num(u * W)} ${num(hill(u * W))}`).join('')} fill="none" stroke={calm ? '#2A3040' : '#4A2014'} strokeWidth={0.8} opacity={0.6} />
      {PINES.map(([x, h], k) => (
        <path key={k} d={`M${x} ${num(hill(x) + 1)}V${num(hill(x) - h * 0.2)}${[0, 1, 2, 3].map((j) => `L${num(x - h * (0.32 - j * 0.07))} ${num(hill(x) - h * (0.2 + j * 0.2))}L${x} ${num(hill(x) - h * (0.34 + j * 0.2))}L${num(x + h * (0.32 - j * 0.07))} ${num(hill(x) - h * (0.2 + j * 0.2))}`).join('')}L${x} ${num(hill(x) - h)}Z`} fill="#08080A" />
      ))}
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
      {HOUSES.map(([x, w, h, order], k) => <House key={k} x={x} w={w} h={h} state={state(order)} seed={6500 + k * 31} />)}
    </g>
  )
}

function NearLayer({ s, calm }: { s: number; calm: boolean }) {
  const fires = calm ? 0 : NEAR_FIRES[s]
  return (
    <g>
      <path d={GROUND} fill="url(#geat-heath)" />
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
        </g>
      ))}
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
        <clipPath id="geat-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#geat-frame)">
        <rect width={W} height={330} fill="url(#geat-sky)" />
        {/* O que depende do brilho do incêndio passa de uma faixa a outra aos poucos (geat-fade). */}
        <g className="geat-fade" style={{ opacity: 1 - glow * 0.7 }}>
          {samples(26).map((u, k) => <circle key={k} cx={num(u * W)} cy={num(6 + noise(k + 6000) * 150)} r={num(0.4 + noise(k + 6020) * 0.7)} fill="#E4E8F0" opacity={num(0.2 + noise(k + 6040) * 0.5)} />)}
        </g>
        <circle className="geat-fade" cx={92} cy={58} r={70} fill="url(#geat-halo)" style={{ opacity: 1 - glow * 0.6 }} />
        <circle className="geat-fade" cx={92} cy={58} r={20} fill="url(#geat-moon)" style={{ opacity: 1 - glow * 0.4 }} />
        <path d="M86 46a14 14 0 1 0 18 18a17 17 0 0 1 -18 -18Z" fill="#9A9888" opacity={0.25} />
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
        {/* Mar até o litoral, com o rastro da lua ou do fogo. */}
        <rect y={HORIZON} width={W} height={70} fill="url(#geat-sea)" />
        <path d={`M0 ${HORIZON + 0.5}H${W}`} stroke={calm ? '#5A6478' : '#8A3A22'} strokeWidth={0.6} opacity={0.6} />
        <path className="geat-fade" d={`M86 ${HORIZON + 2}h12l6 40h-24Z`} fill="url(#geat-glitter)" style={{ opacity: 0.35 * (1 - glow) }} />
        <path className="geat-fade" d={`M300 ${HORIZON + 2}h80l40 40h-160Z`} fill="#FF7A2A" style={{ opacity: glow * 0.18 }} />
        <Layer speed={speed} factor={0.1}><FarLayer calm={calm} /></Layer>
        <Layer speed={speed} factor={0.3}><MidLayer s={s} calm={calm} /></Layer>
        <Layer speed={speed} factor={0.55}>
          <g className="geat-fade" fill="url(#geat-haze)" style={{ opacity: calm ? 0.4 : 0.6 + Math.min(s, 3) * 0.25 }}>
            {[[110, 270, 140], [360, 262, 120], [580, 274, 150]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.14} />)}
          </g>
        </Layer>
        <Layer speed={speed} factor={1}><NearLayer s={s} calm={calm} /></Layer>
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
