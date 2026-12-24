import { at, blob, DefsScope, frame, noise, num, pt, samples, STILL, useScope, type Pt } from '../battle/art'
import { DRAGON, DragonHead, EDGE, HeadDefs, SPADE, SPADE_RIBS, tailHalf, type DragonLook } from '../monsters/Dragon'
import { Geatland } from './Geatland'

/**
 * Isca do dragão vermelho: o túmulo do dragão (lore.ts). No cabo sobre o mar da Gautlândia, ainda em paz (Geatland
 * calmo), o monte coberto de relva com o anel de pedras na base, a fachada de pedra seca e a porta de pilares e verga;
 * da escuridão sai o pescoço de escamas e a cabeça do próprio Dragon (DragonHead) dorme sobre o ouro derramado, de
 * olho fechado com a brasa luzindo por baixo da pálpebra e a fumaça subindo da narina. Em volta, moedas, braceletes,
 * a espada cravada, o elmo caído, o escudo encostado e, no alto do monte de ouro, a taça com as granadas, brilhando.
 * Ao lado, uma pedra rúnica pintada de vermelho, com a serpente e as runas ᚢᚱᛘᛦ. Ao sair da isca (wake) a taça some,
 * o chão treme, a pálpebra abre, a cabeça se ergue com o olho aceso, o fogo estoura da porta e o túmulo se apaga sobre
 * o dragão, que já anda por baixo; curado de volta (sleep), o túmulo reaparece. As escamas, os chifres e o olho usam
 * os degradês e recortes do Dragon montado por baixo (RedDragon).
 *
 * Com o poema por guia: o aluno é o ladrão, e suas pegadas descalças afundam no ouro desde a pedra rúnica até a taça,
 * perto demais da cabeça (v. 2288–2290), com a tocha dele fincada na terra e as mariposas na luz. Lá dentro, além da
 * porta, o estandarte todo de ouro acende o fundo, com as taças sem quem as lustre e os elmos enferrujados (v. 2756–
 * 2771); diante da fachada, a lira sem alegria e a cota que se desfaz, do lamento do último sobrevivente (v. 2247–
 * 2266), o prato de prata e o corno de beber. O calor do dragão escapa por respiros no monte, a fuligem das saídas de
 * fogo marca a verga e, no alto, um carvalho morto segura o bufo-real. A cada expiração um bafo de cinza sai da narina
 * e as moedas tremem. Ferido mas ainda na isca (stir), ele se inquieta: respira mais depressa, a brasa arde mais, a
 * fumaça engrossa, os vaga-lumes se apagam e o bufo arregala os olhos para a porta; ao acordar, o bufo foge.
 */
const GOLD_EDGE = '#5E4210'
const STONE = '#2B3030'
const STONE_EDGE = '#4C5658'
const FIRE = '#FFB038'
const SKIN = DRAGON.skin[0]
const FAR = DRAGON.far[0]
const BELLY = DRAGON.belly[0]

// Alto do monte: sobe da esquerda até o topo largo, com ondulações na relva.
const surface = (x: number) => 128 + 180 * (1 - Math.sin((Math.min(1, Math.max(0, (x - 150) / 400)) * Math.PI) / 2)) ** 1.6 + Math.max(0, x - 560) * 0.05 + 1.5 * Math.sin(x / 9)
const MOUND = `M150 312${samples(60).map((u) => `L${num(150 + u * 540)} ${num(surface(150 + u * 540))}`).join('')}L690 312Z`
const GRASS = samples(80).map((u, k) => {
  const x = 156 + u * 530
  const y = surface(x) + 1
  return [-2, 0, 2].map((dx, j) => `M${num(x + dx)} ${num(y)}q${num(dx * 0.4)} -2 ${num(dx * 0.9 + (noise(k * 3 + j + 1200) - 0.5) * 3)} ${num(-3 - noise(k * 3 + j + 1300) * 5)}`).join('')
}).join('')
// Pedras aparecendo na relva e o anel de pedras (kerb) na base do monte.
const EMBEDDED: [Pt, number, number][] = [[[470, 178], 9, 4], [[604, 150], 7, 3.5], [[430, 214], 8, 4.5], [[540, 236], 11, 5], [[640, 206], 8, 4], [[500, 268], 9, 4]]
const KERB: [Pt, number, number][] = samples(9).map((u, k) => [[452 + u * 226, 302 + noise(k + 1400) * 3], 12 + noise(k + 1410) * 5, 7 + noise(k + 1420) * 3])

// Fachada de pedra seca dos dois lados da porta: fiadas de lajes chatas e tortas, de largura e altura sorteadas,
// recortadas na forma. Cada laje: centro, meia largura, meia altura e semente.
const courses = (x0: number, x1: number, seed: number) => Array.from({ length: 11 }, (_, row) => {
  const slabs: number[][] = []
  for (let x = x0 - noise(seed + row) * 10; x < x1; ) {
    const k = seed + row * 17 + slabs.length
    const w = 8 + noise(k) * 14
    slabs.push([x + w / 2, 302 - row * 9.4 + (noise(k + 50) - 0.5) * 1.6, w / 2 + 0.6, 3.2 + noise(k + 90) * 1.6, k])
    x += w + 0.8
  }
  return slabs
}).flat()
const FACADE_LEFT = 'M232 308L242 214Q262 204 282 206V308Z'
const FACADE_RIGHT = 'M386 308V206Q410 204 434 214L448 308Z'
const SLABS = [...courses(230, 284, 1500), ...courses(384, 450, 1600)]

// Porta: dois pilares, a verga por cima e a abertura escura entre eles.
const JAMB_LEFT = 'M280 308L277 224L299 221L302 308Z'
const JAMB_RIGHT = 'M364 308L367 221L389 224L387 308Z'
const LINTEL = 'M266 226L268 206Q332 196 400 206L402 226Q332 217 266 226Z'
const OPENING = 'M300 308L298 222Q333 216 368 222L366 308Z'

// Moedas no monte de ouro (centro, meia largura, meia altura) e espalhadas no chão.
const HEAP: Pt = [236, 308]
const HEAP_R: Pt = [118, 14]
const COINS = Array.from({ length: 120 }, (_, k): number[] => {
  const x = HEAP[0] + (noise(k + 1700) - 0.5) * 2 * HEAP_R[0] * 0.94
  const h = HEAP_R[1] * Math.sqrt(1 - ((x - HEAP[0]) / HEAP_R[0]) ** 2)
  return [x, HEAP[1] - h + noise(k + 1800) * h * 1.7, (noise(k + 1900) - 0.5) * 60, 0.8 + noise(k + 2000) * 0.5]
}).sort((a, b) => a[1] - b[1])
const LOOSE = Array.from({ length: 30 }, (_, k) => [80 + noise(k + 2100) * 290, 309 + noise(k + 2200) * 14, (noise(k + 2300) - 0.5) * 60, 0.8 + noise(k + 2400) * 0.4])
// Moedas por cima da mandíbula, como se ela afundasse no ouro.
const OVER_JAW = Array.from({ length: 14 }, (_, k) => [226 + noise(k + 2500) * 96, 299 + noise(k + 2600) * 7, (noise(k + 2700) - 0.5) * 60, 1])
const GLINTS: [Pt, number][] = [[[188, 278], 0], [[250, 297], 1.1], [[154, 303], 2.3], [[310, 304], 0.6], [[120, 316], 1.7], [[205, 302], 2.9]]
// Brilho fraco das moedas lá dentro, na luz da brasa.
const INSIDE = Array.from({ length: 12 }, (_, k) => [306 + noise(k + 2800) * 56, 296 + noise(k + 2900) * 10])

// Runas ᚢ ᚱ ᛘ ᛦ, numa célula de 4 × 8.
const RUNES = ['M0 8V0L4 3V8', 'M0 8V0L3.2 2L0 4L4 8', 'M2 8V0M0 1L2 3L4 1', 'M2 8V0M0 7L2 5L4 7']
const RUNESTONE = 'M50 310L46 242C46 220 58 204 76 202C94 204 102 222 100 246L96 310Z'
// Serpente da pedra: a faixa em arco, com a cabeça embaixo à direita e o rabo enrolado embaixo à esquerda.
const BAND = 'M58 304C54 276 54 244 60 228C66 214 86 212 90 226C94 242 90 276 88 300'

// Pegadas do ladrão no ouro (centro, ângulo, pé esquerdo?): vêm da pedra rúnica até a taça, perto demais da cabeça
// (v. 2288–2290).
const PRINTS: [Pt, number, boolean][] = [[[104, 321], -14, true], [[116, 316], -18, false], [[128, 314], -16, true], [[141, 310], -22, false], [[153, 307], -20, true], [[166, 303], -24, false], [[176, 301], -20, true]]
// Respiros no monte por onde escapa o calor do dragão, com a relva queimada em volta (centro, raio).
const VENTS: [Pt, number][] = [[[492, 160], 7], [[566, 200], 9], [[618, 166], 6], [[440, 196], 5]]
// Urze e samambaia no monte, e o pé de cada tufo na relva.
const MOUND_HEATHER = [330, 372, 420, 470, 528, 590, 650].map((x, k): Pt => [x + noise(k + 3400) * 12, surface(x) + 6 + noise(k + 3410) * 30])
const JUNIPERS = [[476, 300, 26], [662, 298, 30]]
// Carvalho morto no alto do monte (pé) e seus galhos, do tronco às pontas (traço, largura).
const OAK = [620, surface(620) + 2]
const BOUGHS: [string, number][] = [
  ['M-1 -27C-6 -36 -14 -40 -22 -40', 2.4],
  ['M1 -27C4 -38 10 -46 12 -58', 2.2],
  ['M-14 -39C-17 -44 -18 -48 -24 -50', 1.2],
  ['M8 -44C14 -46 20 -46 26 -52', 1.3],
  ['M11 -54C9 -60 6 -62 4 -66', 0.9],
  ['M-6 -34C-6 -42 -4 -48 -8 -54', 1.2],
  ['M-22 -40L-28 -38M-24 -50L-27 -56M26 -52L30 -51M26 -52L27 -58M4 -66L2 -70M-8 -54L-11 -58M12 -58L15 -63', 0.5],
]
// Vaga-lumes na relva da base, piscando (lugar, atraso).
const GLOWWORMS = Array.from({ length: 12 }, (_, k): [Pt, number] => [[k < 3 ? 10 + k * 12 : 452 + (k - 3) * 25 + noise(k + 3500) * 12, 292 + noise(k + 3510) * 22], noise(k + 3520) * 4])
// Covinhas rituais (skålgropar) numa pedra do anel.
const CUP_MARKS: Pt[] = [[-4, -2], [1, -3], [5, -1], [-1, 1], [3, 2]]

function Coin({ c }: { c: number[] }) {
  const [x, y, turn, k] = c
  return (
    <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(turn)}) scale(${num(k)})`}>
      <ellipse rx={2.7} ry={1.2} fill="url(#barrow-gold)" stroke={GOLD_EDGE} strokeWidth={0.35} />
      <path d="M-1.6 -0.4Q0 -0.9 1.6 -0.4" fill="none" stroke="#FFF1B8" strokeWidth={0.35} opacity={0.8} />
    </g>
  )
}

// Brilho em cruz numa moeda ou na borda da taça, piscando fora de fase.
function Glint({ at, delay, r = 4 }: { at: Pt; delay: number; r?: number }) {
  const d = `M0 ${-r}L${num(r * 0.18)} ${num(-r * 0.18)}L${r} 0L${num(r * 0.18)} ${num(r * 0.18)}L0 ${r}L${num(-r * 0.18)} ${num(r * 0.18)}L${-r} 0L${num(-r * 0.18)} ${num(-r * 0.18)}Z`
  return (
    <g transform={`translate(${pt(at)})`} opacity={STILL ? 0.8 : 0}>
      {!STILL && <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.6;0.7;0.8;1" dur="3.4s" begin={`${delay}s`} repeatCount="indefinite" />}
      <circle r={r * 0.8} fill="url(#barrow-shine)" />
      <path d={d} fill="#FFF8DC" />
    </g>
  )
}

// A taça: pé, haste com o nó, o bojo de ouro com a faixa de granadas em células (cloisonné), filigrana embaixo dela,
// a pedra no meio e a boca escura.
const BOWL = 'M-7.5 -21C-7.5 -12.5 -4 -8 0 -8C4 -8 7.5 -12.5 7.5 -21Z'
function Cup() {
  return (
    <g className="barrow-cup" transform="translate(188 293) rotate(-6)">
      <ellipse cy={0} rx={6} ry={1.7} fill="url(#barrow-gold)" stroke={GOLD_EDGE} strokeWidth={0.5} />
      <path d="M-1.7 -0.8L-1.1 -8L1.1 -8L1.7 -0.8Z" fill="url(#barrow-gold-side)" stroke={GOLD_EDGE} strokeWidth={0.4} />
      <ellipse cy={-4.6} rx={2.4} ry={1.3} fill="url(#barrow-gold-side)" stroke={GOLD_EDGE} strokeWidth={0.4} />
      <clipPath id="barrow-bowl"><path d={BOWL} /></clipPath>
      <path d={BOWL} fill="url(#barrow-gold-side)" stroke={GOLD_EDGE} strokeWidth={0.5} />
      <g clipPath="url(#barrow-bowl)">
        <rect x={-8} y={-18} width={16} height={4} fill={GOLD_EDGE} />
        {[-3, -2, -1, 0, 1, 2, 3].map((i) => <rect key={i} x={i * 2.1 - 0.85} y={-17.4} width={1.7} height={2.8} rx={0.3} fill={i % 2 ? '#7E1414' : '#B32424'} />)}
        <path d="M-8 -12.2q1 -1.2 2 0t2 0t2 0t2 0t2 0t2 0t2 0t2 0" fill="none" stroke="#FFE7A0" strokeWidth={0.4} />
        <path d="M-5.6 -19.5C-5.8 -14 -4 -10.5 -2 -9.4" fill="none" stroke="#FFF6D2" strokeWidth={0.9} opacity={0.7} />
      </g>
      <ellipse cy={-15.9} rx={1.5} ry={1.8} fill="#C0262A" stroke="#FFE7A0" strokeWidth={0.4} />
      <circle cx={-0.5} cy={-16.6} r={0.5} fill="#FFD0C8" />
      <ellipse cy={-21} rx={7.5} ry={1.7} fill="#3A2608" stroke="#FFE7A0" strokeWidth={0.6} />
      <Glint at={[5.5, -21]} delay={0.4} r={5} />
    </g>
  )
}

// Espada cravada no ouro: lâmina, guarda, empunhadura enrolada e pomo com granada.
function Sword() {
  return (
    <g transform="translate(146 300) rotate(-18)">
      <path d="M-1.8 -1L-1.6 9L1.6 9L1.8 -1Z" fill="url(#barrow-steel)" stroke="#1E2422" strokeWidth={0.4} />
      <path d="M0 -1V9" stroke="#C9D3CF" strokeWidth={0.4} opacity={0.6} />
      <path d="M-7 -3.4H7V-1H-7Z" fill="url(#barrow-gold-side)" stroke={GOLD_EDGE} strokeWidth={0.4} />
      <path d="M-1.4 -3.4V-13H1.4V-3.4Z" fill="#3A2418" stroke="#140A06" strokeWidth={0.4} />
      <path d="M-1.4 -5L1.4 -6M-1.4 -7L1.4 -8M-1.4 -9L1.4 -10M-1.4 -11L1.4 -12" stroke="#C9A24A" strokeWidth={0.4} />
      <path d="M-4.2 -13Q0 -19 4.2 -13Z" fill="url(#barrow-gold-side)" stroke={GOLD_EDGE} strokeWidth={0.4} />
      <circle cy={-14.6} r={1} fill="#B32424" />
    </g>
  )
}

// Elmo caído de lado: calota de ferro com a crista e as sobrancelhas de ouro, a guarda do nariz e a do rosto.
function Helmet() {
  return (
    <g transform="translate(112 307) rotate(-16)">
      <path d="M-12 0C-12 -16 12 -16 12 0Z" fill="url(#barrow-steel)" stroke="#121614" strokeWidth={0.6} />
      <path d="M0 -12.5V0" stroke="url(#barrow-gold-side)" strokeWidth={2} />
      <path d="M-10 -2Q-5 -6 -0.6 -2.6M0.6 -2.6Q5 -6 10 -2" fill="none" stroke="#C9A24A" strokeWidth={1.4} />
      <path d="M-1 -2.6L-1 4L1 4L1 -2.6Z" fill="#4A524E" stroke="#121614" strokeWidth={0.4} />
      <path d="M8 -1L12 0L11 8L7 7Z" fill="#3C4440" stroke="#121614" strokeWidth={0.5} />
      <path d="M-8 -9Q-4 -12.5 2 -12.4" fill="none" stroke="#D6E0DA" strokeWidth={0.8} opacity={0.5} />
    </g>
  )
}

// Escudo encostado na fachada: tábuas de madeira, aro de ferro, rebites e o umbo de ouro.
function Shield() {
  return (
    <g transform="translate(416 284) rotate(-10)">
      <ellipse rx={19} ry={21} fill="#4A3424" />
      <clipPath id="barrow-shield"><ellipse rx={19} ry={21} /></clipPath>
      <g clipPath="url(#barrow-shield)">
        <path d={[-12, -6, 0, 6, 12].map((x) => `M${x} -22V22`).join('')} stroke="#2A1C12" strokeWidth={0.7} />
        <ellipse cx={6} cy={4} rx={18} ry={20} fill="#120A06" opacity={0.35} />
      </g>
      <ellipse rx={19} ry={21} fill="none" stroke="#2A2C28" strokeWidth={2.4} />
      {samples(10).slice(1).map((u, k) => <circle key={k} cx={num(17 * Math.cos(u * 2 * Math.PI))} cy={num(19 * Math.sin(u * 2 * Math.PI))} r={0.7} fill="#8A8A80" />)}
      <circle r={5.4} fill="url(#barrow-gold)" stroke={GOLD_EDGE} strokeWidth={0.6} />
      <circle cx={-1.6} cy={-1.8} r={1.4} fill="#FFF1B8" opacity={0.7} />
    </g>
  )
}

// Bracelete torcido caído no chão.
const Ring = ({ c, rx, turn }: { c: Pt; rx: number; turn: number }) => (
  <g transform={`translate(${pt(c)}) rotate(${turn})`} fill="none">
    <ellipse rx={rx} ry={rx * 0.38} stroke={GOLD_EDGE} strokeWidth={2.2} />
    <ellipse rx={rx} ry={rx * 0.38} stroke="#D9A93A" strokeWidth={1.4} />
    <ellipse rx={rx} ry={rx * 0.38} stroke="#FFE7A0" strokeWidth={1.4} strokeDasharray="0.9 1.3" opacity={0.8} />
  </g>
)

/** Pegada de pé descalço afundada no ouro: a sola, o calcanhar e os dedos, achatados pela perspectiva do chão. */
function Print({ at, turn, left }: { at: Pt; turn: number; left: boolean }) {
  return (
    <g transform={`translate(${pt(at)}) rotate(${turn}) scale(1.35 ${left ? 1.35 : -1.35})`} fill="#24180A" opacity={0.85}>
      <path d="M-3.4 0C-3.4 -1.1 -1 -1.3 0.6 -1C2 -0.8 3 -0.9 3.4 -0.3C3.6 0.4 2.4 0.9 0.6 0.8C-1 0.7 -3.4 1 -3.4 0Z" />
      {[[4.2, -0.7], [4.6, -0.1], [4.6, 0.5], [4.2, 1]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx={0.5} ry={0.3} />)}
      <path d="M-2.8 -0.9Q0 -1.6 3 -0.8" fill="none" stroke="#FFE7A0" strokeWidth={0.3} opacity={0.6} />
    </g>
  )
}

/**
 * O fundo do túmulo, além da porta: o estandarte todo de ouro erguido sobre o tesouro, de onde sai a luz que deixa ver o
 * chão (v. 2767–2771), as taças sem quem as lustre e os elmos velhos e enferrujados numa saliência, e os brilhos das
 * maravilhas penduradas nas paredes. Fica atrás do pescoço e mais apagado para a direita, na sombra.
 */
function Deep() {
  return (
    <g>
      <ellipse cx={322} cy={238} rx={22} ry={16} fill="url(#barrow-banner-glow)">
        {!STILL && <animate attributeName="opacity" values="0.7;1;0.8;1;0.7" dur="5.2s" repeatCount="indefinite" />}
      </ellipse>
      <path d="M322 300V226M314 228.4H330" stroke="#5A4418" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M315 229C315 236 314.4 242 315.4 248L318 245L320.4 249L323 245.6L325.6 249L328 245.4L329.4 248C330 242 329.4 236 329 229Z" fill="url(#barrow-gold-side)" stroke={GOLD_EDGE} strokeWidth={0.4} opacity={0.85} />
      <path d={samples(5).slice(1, -1).map((u) => `M${num(315 + u * 14)} 230V${num(246 - (u * 7) % 2)}`).join('')} stroke={GOLD_EDGE} strokeWidth={0.3} opacity={0.6} />
      <path d="M317 233H327M316.6 238H327.6M316.4 243H328" stroke="#FFF1B8" strokeWidth={0.3} strokeDasharray="0.8 0.6" opacity={0.7} />
      <circle cx={322} cy={225.4} r={1.2} fill="url(#barrow-gold)" />
      <path d="M336 246H366" stroke="#100806" strokeWidth={1.4} />
      {[[341, 1], [350, 0.9], [358, 0.8]].map(([x, k], j) => (
        <g key={j} transform={`translate(${x} 245.4) scale(${k})`} opacity={0.75 - j * 0.15}>
          {j === 1 ? (
            <path d="M-3.6 0C-3.6 -4.6 3.6 -4.6 3.6 0ZM-0.5 0V1.8H0.5V0" fill="#4A3020" stroke="#2A1608" strokeWidth={0.3} />
          ) : (
            <path d="M-1.6 0H1.6L0.4 -1.2V-2.6L2.4 -5.4H-2.4L-0.4 -2.6V-1.2Z" fill="#8A6420" stroke="#3A2608" strokeWidth={0.3} />
          )}
        </g>
      ))}
      {[[304, 232], [310, 252], [360, 230], [306, 240]].map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={0.6} fill="#FFE7A0">
          {!STILL && <animate attributeName="opacity" values="0;0.8;0" dur={`${num(3 + k * 0.7)}s`} begin={`${num(k * 0.9)}s`} repeatCount="indefinite" />}
        </circle>
      ))}
    </g>
  )
}

/** Respiro no monte: a relva queimada em volta da fenda e o calor subindo em fios de fumaça, mais grossos se inquieto. */
function Vent({ c, r, seed, stir }: { c: Pt; r: number; seed: number; stir: boolean }) {
  return (
    <g>
      <path d={blob(c, r, r * 0.4, seed, 0.5)} fill="#1A140E" opacity={0.85} />
      <path d={blob([c[0], c[1] + 0.4], r * 0.4, r * 0.12, seed + 3, 0.6)} fill="#0A0604" />
      <path d={blob([c[0], c[1] + 0.4], r * 0.24, r * 0.07, seed + 5, 0.6)} fill="#C8501E" opacity={0.6}>
        {!STILL && <animate attributeName="opacity" values="0.2;0.7;0.2" dur="4.6s" repeatCount="indefinite" />}
      </path>
      <path d={samples(6).map((u) => `M${num(c[0] - r + u * 2 * r)} ${num(c[1] - r * 0.2)}l${num((noise(seed + u * 9) - 0.5) * 2)} -2.4`).join('')} stroke="#3A2A18" strokeWidth={0.5} />
      {!STILL && [0, 1, stir ? 2 : -1].filter((j) => j >= 0).map((j) => (
        <circle key={j} cx={c[0]} cy={c[1]} r={1.5} fill="#8A8A86" opacity={0}>
          <animateTransform attributeName="transform" type="translate" values={`0 0;${num(-6 - noise(seed + j) * 6)} -26`} dur={`${num(stir ? 3 : 5)}s`} begin={`${num(j * 1.6 + noise(seed + j) * 2)}s`} repeatCount="indefinite" />
          <animate attributeName="r" values="1.5;6" dur={`${num(stir ? 3 : 5)}s`} begin={`${num(j * 1.6 + noise(seed + j) * 2)}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.22;0" dur={`${num(stir ? 3 : 5)}s`} begin={`${num(j * 1.6 + noise(seed + j) * 2)}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  )
}

/** Tufo de urze no monte: hastes curtas com as flores miúdas apagadas pela noite. */
function Heather({ at: [x, y], seed }: { at: Pt; seed: number }) {
  return (
    <g>
      <path d={[-4, -2, 0, 2, 4].map((dx, j) => `M${num(x + dx * 0.4)} ${num(y)}q${num(dx * 0.4)} -3 ${num(dx + (noise(seed + j) - 0.5) * 2)} ${num(-4 - noise(seed + j + 5) * 3)}`).join('')} fill="none" stroke="#263020" strokeWidth={0.7} strokeLinecap="round" />
      {[-3, -1, 1, 3].map((dx, j) => <circle key={j} cx={num(x + dx)} cy={num(y - 5 - noise(seed + j + 9) * 2.4)} r={0.7} fill="#4A3A52" />)}
    </g>
  )
}

/** Zimbro junto do anel de pedras: um cone escuro e eriçado, com a borda tocada pela lua. */
function Juniper({ x, y, h }: { x: number; y: number; h: number }) {
  const side = samples(8).map((u) => `${num(x - h * 0.28 * (1 - u * 0.9) - (u * 10 % 2))} ${num(y - h * u)}`)
  const back = samples(8).reverse().map((u) => `${num(x + h * 0.26 * (1 - u * 0.9) + (u * 10 % 2))} ${num(y - h * u)}`)
  return (
    <g>
      <path d={`M${side.join('L')}L${back.join('L')}Z`} fill="#0E1510" />
      <path d={`M${side.join('L')}`} fill="none" stroke="#5A6E62" strokeWidth={0.5} opacity={0.5} />
      <path d={samples(6).slice(1, -1).map((u) => `M${x} ${num(y - h * u)}l-2 -2.4M${x} ${num(y - h * u - 2)}l2 -2.4`).join('')} stroke="#1C2A20" strokeWidth={0.5} />
    </g>
  )
}

/**
 * Bufo-real pousado no carvalho morto, de penachos e olhos cor de laranja, piscando devagar; inquieto, vira a cabeça
 * para a porta. Quando o dragão acorda, levanta voo (barrow-owl).
 */
function Owl({ stir }: { stir: boolean }) {
  return (
    <g className="barrow-owl" transform="translate(-15 -40)">
      <path d="M-1.6 0.2l-0.6 0.8M-0.6 0.2V1.2M0.6 0.2V1.2M1.6 0.2l0.6 0.8" stroke="#6A5A40" strokeWidth={0.4} />
      <path d="M0 0C-4 0 -5 -4 -5 -7C-5 -10 -3.6 -12 0 -12C3.6 -12 5 -10 5 -7C5 -4 4 0 0 0Z" fill="#2A221A" stroke="#6A7A88" strokeWidth={0.3} />
      <path d="M-2 -8l0.4 1.2M0 -7l0.4 1.2M2 -8l0.4 1.2M-1 -4.6l0.4 1.2M1 -4.6l0.4 1.2" stroke="#120E0A" strokeWidth={0.4} />
      <path d="M-4.6 -9C-5.6 -6 -5 -2 -3 0.4" fill="none" stroke="#1A140E" strokeWidth={1.2} />
      <g transform={stir ? 'rotate(-14 0 -12)' : undefined}>
        <path d="M-4 -11C-4.4 -14 -3 -16 0 -16C3 -16 4.4 -14 4 -11Z" fill="#2E261C" stroke="#6A7A88" strokeWidth={0.3} />
        <path d="M-3.4 -15L-4.6 -18.4L-2 -15.6ZM3.4 -15L4.6 -18.4L2 -15.6Z" fill="#2A221A" />
        <ellipse cy={-12.8} rx={3.6} ry={2.6} fill="#4A3A2A" />
        {[-1.4, 1.4].map((x) => (
          <g key={x} transform={`translate(${x} -12.9)`}>
            <circle r={stir ? 1.2 : 1} fill="#FF8A1E" />
            <circle r={0.5} fill="#050403" />
            <ellipse rx={1.3} ry={1.3} fill="#3A2E22" transform="scale(1 0)">
              {!STILL && <animateTransform attributeName="transform" type="scale" values="1 0;1 0;1 1;1 0" keyTimes="0;0.9;0.95;1" dur={`${stir ? 7 : 4.4}s`} repeatCount="indefinite" />}
            </ellipse>
          </g>
        ))}
        <path d="M0 -12.2L-0.5 -11.2L0 -10.4L0.5 -11.2Z" fill="#8A8070" />
      </g>
    </g>
  )
}

/** O carvalho morto no alto do monte, retorcido, com as raízes agarradas à terra e a lua na quina dos galhos. */
function Oak({ stir }: { stir: boolean }) {
  return (
    <g transform={`translate(${OAK[0]} ${num(OAK[1])}) scale(1.35)`}>
      <path d="M-5 0C-9 1 -12 0 -15 2M6 0C10 1 13 1 16 3M-2 0C-3 2 -5 3 -7 4" fill="none" stroke="#0E100E" strokeWidth={1.6} strokeLinecap="round" />
      {BOUGHS.map(([d, w], k) => <path key={k} d={d} fill="none" stroke="#0E100E" strokeWidth={w} strokeLinecap="round" />)}
      <path d="M-5 0C-4 -8 -4 -18 -2 -28L2 -28C3 -18 4 -8 6 0Z" fill="#0E100E" />
      <path d="M-4.4 -1C-3.6 -9 -3.6 -18 -1.8 -27M-1 -27C-6 -36 -14 -40 -22 -40M1 -27C4 -38 10 -46 12 -58" fill="none" stroke="#6A7A88" strokeWidth={0.4} opacity={0.5} />
      <path d="M0 -6C-1 -10 1 -12 0 -16M2 -18l-1.6 3" fill="none" stroke="#050605" strokeWidth={0.5} />
      <ellipse cx={1} cy={-12} rx={0.9} ry={1.6} fill="#050605" />
      <Owl stir={stir} />
    </g>
  )
}

/**
 * A lira de quem enterrou o tesouro, sem alegria de harpa (v. 2262–2263): a caixa de bordo com os braços, a ponte, as
 * placas de ouro com granadas nas pontas e as cordas arrebentadas, caída encostada na fachada.
 */
function Lyre() {
  return (
    <g transform="translate(486 300) rotate(16)">
      <path d="M-5.6 0V-24Q-5.6 -27 -3 -27H3Q5.6 -27 5.6 -24V0Q0 1.6 -5.6 0Z" fill="#4A2E1C" stroke="#1A0E08" strokeWidth={0.5} />
      <path d="M-3.2 -2V-21Q-3.2 -23.4 -1 -23.4H1Q3.2 -23.4 3.2 -21V-2Z" fill="#120A06" />
      <path d="M-3.4 -25.4H3.4" stroke="#2A1810" strokeWidth={1} />
      <path d="M-2.4 -3.4V-25M-0.8 -3.4V-14M0.8 -3.4V-25M2.4 -3.4V-8" stroke="#C8B890" strokeWidth={0.2} opacity={0.8} />
      <path d="M-0.8 -14Q-1.6 -16 -1 -18M2.4 -8Q3.4 -9 3 -11" fill="none" stroke="#C8B890" strokeWidth={0.2} opacity={0.8} />
      <path d="M-3 -4H3" stroke="#6A4A30" strokeWidth={0.8} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 4.2} -20)`}>
          <rect x={-1.2} y={-1.6} width={2.4} height={3.2} rx={0.3} fill="url(#barrow-gold-side)" stroke={GOLD_EDGE} strokeWidth={0.3} />
          <circle r={0.6} fill="#B32424" />
        </g>
      ))}
      <path d="M-5 -23V-2" stroke="#8A6A4A" strokeWidth={0.4} opacity={0.5} />
    </g>
  )
}

/**
 * A cota de malha que se desfaz depois do guerreiro (v. 2260–2262): largada sobre uma pedra do anel, caindo em dobras,
 * enferrujada, com os anéis em trama e a manga solta.
 */
function Byrnie() {
  const coat = 'M-10 -4C-6 -7 6 -7 10 -4L13 -1C14 2 12 6 9 7L8 4L6 8C2 9 -3 9 -7 8L-9 3L-12 5C-14 2 -13 -2 -10 -4Z'
  return (
    <g transform="translate(522 298) rotate(-6)">
      <clipPath id="barrow-mail"><path d={coat} /></clipPath>
      <path d={coat} fill="#3A3430" stroke="#16120E" strokeWidth={0.6} />
      <rect x={-15} y={-8} width={30} height={18} fill="url(#barrow-rings)" clipPath="url(#barrow-mail)" />
      <path d={blob([3, 3], 6, 3, 3600, 0.6)} fill="#6A3414" opacity={0.45} clipPath="url(#barrow-mail)" />
      <path d={blob([-6, -1], 3, 2, 3610, 0.6)} fill="#6A3414" opacity={0.4} clipPath="url(#barrow-mail)" />
      <path d="M-6 -6C-2 -4 2 -4 6 -6M-4 2C-1 4 2 4 5 2" fill="none" stroke="#16120E" strokeWidth={0.5} />
      <path d="M-8 -5.6C-4 -7 4 -7 8 -5.6" fill="none" stroke="#9AA6A0" strokeWidth={0.4} opacity={0.5} />
    </g>
  )
}

/** Prato de prata meio enterrado em pé no ouro, com a borda frisada e a roseta no meio. */
function Dish() {
  return (
    <g transform="translate(128 302) rotate(-12)">
      <ellipse rx={11} ry={8} fill="url(#barrow-silver)" stroke="#3A4040" strokeWidth={0.5} />
      <ellipse rx={9} ry={6.4} fill="none" stroke="#5A6262" strokeWidth={0.4} strokeDasharray="0.8 0.6" />
      <path d={samples(8).slice(0, -1).map((u) => `M0 0l${num(3.2 * Math.cos(u * 2 * Math.PI))} ${num(2.4 * Math.sin(u * 2 * Math.PI))}`).join('')} stroke="#5A6262" strokeWidth={0.4} />
      <circle r={1} fill="#C8D0CC" />
      <path d="M-8 -4Q-4 -7 2 -7.4" fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.6} />
    </g>
  )
}

/** Corno de beber largado na frente do ouro, com a boca e a ponta de ouro em espiral. */
function Horn() {
  return (
    <g transform="translate(270 317) rotate(-4)">
      <path d="M-12 -3C-4 -4 6 -3 10 0C11 1 11 2 10 2.4C6 0 -4 1 -12 3Z" fill="#6A4A2A" stroke="#2A1A0E" strokeWidth={0.5} />
      <path d="M-11 -1.8C-4 -2.4 4 -2 9 0.4" fill="none" stroke="#C8A070" strokeWidth={0.5} opacity={0.6} />
      <path d="M-13 -3.4L-11 -3.2V3.2L-13 3.4Z" fill="url(#barrow-gold-side)" stroke={GOLD_EDGE} strokeWidth={0.4} />
      <path d="M-13 -3.4Q-14.6 0 -13 3.4" fill="#120A06" />
      <path d="M8.6 -0.8L12 0.8L10.4 3.2L8 1.6Z" fill="url(#barrow-gold)" stroke={GOLD_EDGE} strokeWidth={0.3} />
      <path d="M-11 -3.2V3.2M-3 -3.6V2.8" stroke={GOLD_EDGE} strokeWidth={0.5} opacity={0.8} />
    </g>
  )
}

/** A tocha do ladrão fincada na terra, de junco e sebo, queimando baixo, com as mariposas rodando na luz. */
function Torch() {
  return (
    <g transform="translate(26 316) rotate(8)">
      <ellipse cy={-22} rx={20} ry={16} fill="url(#barrow-torchlight)" />
      <path d="M-0.9 0L-1.2 -20H1.2L0.9 0Z" fill="#3A2A18" stroke="#120A06" strokeWidth={0.4} />
      <path d="M-1.6 -18H1.6V-21H-1.6Z" fill="#1A0E08" />
      <path d="M-1.6 -21C-2.6 -24 -1 -27 0 -30C1 -27 2.6 -24 1.6 -21Z" fill="#FF9A2A">
        {!STILL && <animateTransform attributeName="transform" type="scale" values="1 1;1.1 0.86;0.92 1.14;1 1" dur="0.5s" repeatCount="indefinite" additive="sum" />}
      </path>
      <path d="M-0.8 -21C-1.2 -23 -0.4 -25 0 -26.4C0.4 -25 1.2 -23 0.8 -21Z" fill="#FFF0B0" />
      {!STILL && [0, 1].map((k) => (
        <g key={k}>
          <path d="M0 0l-1.4 -0.8l0.4 1.2ZM0 0l1.4 -0.8l-0.4 1.2Z" fill="#B8A890">
            <animateMotion path={`M0 -24a${7 + k * 3} ${4 + k * 2} 0 1 ${k} 0.1 0Z`} dur={`${2.4 + k * 0.9}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
    </g>
  )
}

/**
 * O sopro do dragão adormecido: a cada expiração (o mesmo ritmo da brasa sob a pálpebra), um bafo de cinza sai da
 * narina e as moedas na frente dela tremem; inquieto, respira mais depressa e mais quente.
 */
function Breath({ stir }: { stir: boolean }) {
  const dur = `${stir ? 2.4 : 4.6}s`
  return (
    <g>
      {!STILL && [0, 1].map((k) => (
        <circle key={k} cx={216} cy={279} r={2} fill={stir ? '#C8784A' : '#9A928A'} opacity={0}>
          <animateTransform data-sound="snore" attributeName="transform" type="translate" values={`0 0;0 0;${-12 - k * 6} ${5 + k * 2}`} keyTimes="0;0.45;1" dur={dur} repeatCount="indefinite" />
          <animate attributeName="r" values="1;1;5" keyTimes="0;0.45;1" dur={dur} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.35;0" keyTimes="0;0.5;1" dur={dur} repeatCount="indefinite" />
        </circle>
      ))}
      {[[203, 296, 20], [209, 298, -30], [198, 299, 10]].map(([x, y, turn], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g>
            {!STILL && <animateTransform data-sound="jingle" attributeName="transform" type="rotate" values={`0;0;${k % 2 ? 6 : -6};0`} keyTimes="0;0.5;0.6;0.75" dur={dur} repeatCount="indefinite" />}
            <Coin c={[0, 0, turn, 0.9]} />
          </g>
        </g>
      ))}
    </g>
  )
}

// Ponta da cauda na escala da cabeça (TAIL_K), com a largura da cauda do Dragon (tailHalf) dos 60% até a ponta: sai de
// baixo do ouro no canto da porta, deita no limiar diante do pilar e ergue a pá. Dois trechos de Bézier emendados com a
// mesma tangente, da raiz à ponta.
const TAIL_K = 0.66
const TAIL: Pt[][] = [[[346, 308], [368, 314], [392, 320], [416, 318]], [[416, 318], [434, 319], [448, 316], [456, 307]]]
const TAIL_PTS = samples(24).map((u) => {
  const c = TAIL[u < 0.5 ? 0 : 1]
  const t = u < 0.5 ? u * 2 : u * 2 - 1
  return { p: at(c, t), ...frame(c, t), w: tailHalf(0.6 + 0.4 * u) * TAIL_K }
})
// Ponto da cauda a uma fração f da meia largura (negativa para o dorso, positiva para a barriga).
const tailAt = ({ p, nx, ny, w }: (typeof TAIL_PTS)[number], f: number): Pt => [p[0] + nx * w * f, p[1] + ny * w * f]
const tailLine = (f: number) => TAIL_PTS.map((q) => pt(tailAt(q, f))).join('L')
const TAIL_SKIN = `M${tailLine(-1)}L${TAIL_PTS.map((q) => pt(tailAt(q, 1))).reverse().join('L')}Z`
// Placas da barriga: a faixa clara de baixo, com as emendas atravessadas.
const TAIL_BELLY = `M${tailLine(0.42)}L${TAIL_PTS.map((q) => pt(tailAt(q, 1))).reverse().join('L')}Z`
const TAIL_SEAMS = TAIL_PTS.slice(1, -2).map((q) => `M${pt(tailAt(q, 0.42))}L${pt(tailAt(q, 1))}`).join('')
// Escamas em fileiras desencontradas entre o dorso e a barriga, como as do pescoço, diminuindo para a ponta.
const TAIL_SCALES = [-0.72, -0.36, 0.02].map((f, row) => TAIL_PTS.filter((q, k) => (k + row) % 2 === 0 && q.w > 2.6).map((q) => {
  const [x, y] = tailAt(q, f)
  const a = q.w * 0.3
  return `M${num(x - q.tx * a)} ${num(y - q.ty * a)}Q${num(x + q.nx * a * 0.9)} ${num(y + q.ny * a * 0.9)} ${num(x + q.tx * a)} ${num(y + q.ty * a)}`
}).join('')).join('')
// Espinhos do dorso, de duas faces como os da cauda do Dragon, inclinados para a ponta e menores a cada um.
const TAIL_SPINES = TAIL_PTS.filter((_, k) => k % 2 === 1 && k < 21).map((q) => {
  const [bx, by] = tailAt(q, -0.92)
  const [h, b] = [2.2 + q.w * 0.5, 0.8 + q.w * 0.16]
  const tip = `${num(bx - q.nx * h + q.tx * h * 0.55)} ${num(by - q.ny * h + q.ty * h * 0.55)}`
  return { light: `M${num(bx - q.tx * b)} ${num(by - q.ty * b)}L${tip}L${num(bx)} ${num(by)}Z`, dark: `M${num(bx)} ${num(by)}L${tip}L${num(bx + q.tx * b)} ${num(by + q.ty * b)}Z` }
})
const TAIL_END = TAIL_PTS[TAIL_PTS.length - 1]
// Escamas trocadas caídas diante da porta (centro, ângulo) e as gotas de orvalho na relva do monte.
const SHED: [Pt, number][] = [[[302, 326], -20], [[318, 325], 30], [[470, 318], 10], [[486, 326], -50], [[458, 327], 70]]
const DEW = [258, 300, 344, 390, 436, 482, 528, 574, 640].map((x, k): Pt => [x + noise(k + 3700) * 14, surface(x) + 3 + noise(k + 3710) * 3])
// Moedas que pulam quando o chão treme ao acordar (lugar, atraso em décimos de segundo).
const HOPS = Array.from({ length: 10 }, (_, k): [Pt, number] => [[130 + noise(k + 3800) * 200, 300 + noise(k + 3810) * 14], Math.round(noise(k + 3820) * 4)])

/**
 * A ponta da cauda que o dragão enrolou no tesouro e deixou à mostra, na largura da cauda do corpo: sai de baixo do ouro
 * no escuro da porta, separada do pescoço pela sombra do limiar, e deita diante do pilar com a crista de espinhos de
 * duas faces, as escamas em fileiras, as placas claras da barriga e a pá do Dragon (SPADE) erguida. A raiz fica no
 * escuro e a luz da lua pega o dorso; a pá se contrai devagar no sono, e mais vezes se inquieto.
 */
function TailTip({ stir }: { stir: boolean }) {
  const turn = num((Math.atan2(TAIL_END.ty, TAIL_END.tx) * 180) / Math.PI)
  return (
    <g>
      <path d={`M${tailLine(0)}`} fill="none" stroke="#050403" strokeWidth={12} strokeLinecap="round" opacity={0.35} transform="translate(2 6)" />
      <path d={`M${tailLine(-0.2)}`} fill="none" stroke="#020101" strokeWidth={9} opacity={0.6} transform="translate(0 -8)" clipPath="url(#barrow-opening)" />
      {TAIL_SPINES.map((spine, k) => <Spine key={k} part={spine} />)}
      <path d={TAIL_SKIN} fill={SKIN} stroke={EDGE} strokeWidth={0.7} />
      <path d={TAIL_BELLY} fill={BELLY} />
      <path d={TAIL_SEAMS} stroke="#4A2614" strokeWidth={0.6} opacity={0.6} />
      <path d={TAIL_SCALES} fill="none" stroke="#1A0605" strokeWidth={0.5} opacity={0.5} />
      <path d={TAIL_SKIN} fill="url(#barrow-tail-shade)" />
      <path d={`M${TAIL_PTS.slice(6).map((q) => pt(tailAt(q, -0.85))).join('L')}`} fill="none" stroke="#FFC9B2" strokeWidth={0.7} opacity={0.35} />
      <g transform={`translate(${pt(TAIL_END.p)}) rotate(${turn})`}>
        <g>
          {!STILL && <animateTransform attributeName="transform" type="rotate" values="0;0;-12;3;0" keyTimes="0;0.7;0.8;0.9;1" dur={stir ? '3s' : '9s'} repeatCount="indefinite" />}
          <g transform={`scale(${TAIL_K})`}>
            <path d={SPADE} fill={FAR} stroke={EDGE} strokeWidth={0.8} />
            <path d={SPADE_RIBS} fill="none" stroke="#E39B7E" strokeWidth={0.7} opacity={0.45} />
          </g>
        </g>
      </g>
      <path d={TAIL_SKIN} fill="url(#barrow-tail-dark)" />
      {TAIL_SPINES.slice(0, 3).map((spine, k) => <path key={k} d={`${spine.light}${spine.dark}`} fill="url(#barrow-tail-dark)" />)}
    </g>
  )
}

/** Espinho de duas faces, a clara virada para a lua e a escura para trás, com as cores da crista do Dragon. */
const Spine = ({ part }: { part: { light: string; dark: string } }) => (
  <>
    <path d={part.light} fill="#E2D1B4" stroke={EDGE} strokeWidth={0.4} strokeOpacity={0.6} />
    <path d={part.dark} fill="#6B5A4C" stroke={EDGE} strokeWidth={0.4} strokeOpacity={0.6} />
  </>
)

/** O saco de couro que o ladrão trouxe para o ouro, largado entre a tocha e a pedra, com o cordão solto e moedas caindo. */
function Sack() {
  return (
    <g transform="translate(38 320)">
      <path d="M-8 0C-9 -4 -6 -9 -2 -10L1 -12L3 -9.6C7 -8.6 9 -4 8 0Z" fill="#4A3220" stroke="#1A0E08" strokeWidth={0.5} />
      <path d="M-5 -2C-2 -5 2 -5 5 -3M-6 -6C-3 -7 0 -7 2 -8" fill="none" stroke="#2A1A0E" strokeWidth={0.5} />
      <path d="M-1 -10.6C-3 -12 -4 -11 -6 -12.6M2.6 -10C5 -12 7 -10 9 -12" fill="none" stroke="#8A6A4A" strokeWidth={0.4} />
      <path d="M-6 -6C-7 -3 -6 -1 -5 0" fill="none" stroke="#FFB058" strokeWidth={0.5} opacity={0.4} />
      {[[10, 1, 20, 0.8], [13, 2.4, -30, 0.8], [11.6, -0.4, 50, 0.8]].map((c, k) => <Coin key={k} c={c} />)}
    </g>
  )
}

/** Colar de contas de âmbar e granada escorrendo pela beira do monte de ouro, com o pingente de ouro (bracteata). */
function Beads() {
  const strand: Pt[] = [[166, 309], [172, 318], [186, 320], [194, 314]]
  return (
    <g>
      {samples(14).map((t, k) => {
        const [x, y] = at(strand, t)
        return <circle key={k} cx={num(x)} cy={num(y)} r={k % 3 ? 0.9 : 1.2} fill={k % 3 ? '#C86A1A' : '#8A1A1A'} stroke="#3A1606" strokeWidth={0.25} />
      })}
      <g transform="translate(180 322.6)">
        <circle r={2.4} fill="url(#barrow-gold)" stroke={GOLD_EDGE} strokeWidth={0.4} />
        <path d="M-1.2 0.6C-0.6 -1 0.8 -1 1.2 0.2M-0.4 1.2L0.6 -0.4" fill="none" stroke={GOLD_EDGE} strokeWidth={0.3} />
      </g>
    </g>
  )
}

/**
 * Fivela grande de ouro de um cinto de chefe, à maneira de Sutton Hoo: a placa de ponta arredondada coberta de bichos
 * entrelaçados, os três rebites em cúpula, o aro e a lingueta; largada de lado na beira do ouro.
 */
function Buckle() {
  const plate = 'M-9 -3.4C-9 -4.6 -8 -5 -6 -5H4C8 -5 11 -2.6 11 0C11 2.6 8 5 4 5H-6C-8 5 -9 4.6 -9 3.4Z'
  return (
    <g transform="translate(150 324) rotate(-8) scale(0.8 0.5)">
      <path d="M-9 -4.4C-14 -4.4 -15 4.4 -9 4.4" fill="none" stroke={GOLD_EDGE} strokeWidth={2.4} />
      <path d="M-9 -4.4C-14 -4.4 -15 4.4 -9 4.4" fill="none" stroke="#E8B84A" strokeWidth={1.2} />
      <path d="M-13 0H-7" stroke="#C8962E" strokeWidth={1.2} strokeLinecap="round" />
      <path d={plate} fill="url(#barrow-gold)" stroke={GOLD_EDGE} strokeWidth={0.6} />
      <clipPath id="barrow-buckle"><path d={plate} /></clipPath>
      <path
        d="M-8 -2C-5 -5 -3 1 0 -2S5 -5 8 -1M-8 2C-5 -1 -3 5 0 2S5 -1 9 2M-6 -4C-4 0 -2 0 -1 4M3 -4C4 0 6 0 7 4"
        fill="none" stroke={GOLD_EDGE} strokeWidth={0.5} clipPath="url(#barrow-buckle)"
      />
      {[[-6, 0], [3, -2.6], [3, 2.6]].map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={1.3} fill="url(#barrow-gold)" stroke={GOLD_EDGE} strokeWidth={0.4} />
          <circle cx={x - 0.4} cy={y - 0.4} r={0.4} fill="#FFF6D2" />
        </g>
      ))}
      <path d="M-6 -4.2H5C7 -4.2 9 -3 10 -1.4" fill="none" stroke="#FFF1B8" strokeWidth={0.5} opacity={0.7} />
    </g>
  )
}

/** Escama trocada, caída diante da porta: em forma de escudo, com a quilha no meio e a borda clara. */
function Scale({ at: c, turn }: { at: Pt; turn: number }) {
  return (
    <g transform={`translate(${pt(c)}) rotate(${turn}) scale(1 0.55)`}>
      <path d="M-2.4 -2Q0 -3 2.4 -2Q2.6 1 0 3Q-2.6 1 -2.4 -2Z" fill={SKIN} stroke="#2A0E0B" strokeWidth={0.4} />
      <path d="M0 -2.4V2.4" stroke="#1A0605" strokeWidth={0.4} opacity={0.5} />
      <path d="M-2 -1.8Q0 -2.6 2 -1.8" fill="none" stroke="#FFC9B2" strokeWidth={0.4} opacity={0.5} />
    </g>
  )
}

/** Pedrinhas soltas que rolam encosta abaixo, sacudidas pelo dragão inquieto. */
function Pebbles() {
  const path = samples(8).map((u, k) => {
    const x = 430 - u * 150
    return `${k ? 'L' : 'M'}${num(x - 430)} ${num(surface(x) - surface(430) - 1)}`
  }).join('')
  return (
    <g transform={`translate(430 ${num(surface(430))})`}>
      {[0, 1, 2].map((k) => (
        <path key={k} d={blob([0, 0], 1.2 + k * 0.3, 1, 3900 + k, 0.4)} fill="#4A5250" opacity={0}>
          <animateMotion path={path} rotate="auto" dur={`${2 + k * 0.5}s`} begin={`${k * 1.3}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur={`${2 + k * 0.5}s`} begin={`${k * 1.3}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  )
}

// Pescoço que sai da escuridão até a nuca da cabeça (na mesma escala dela) e sobe para dentro da porta, com a crista
// de espinhos, as placas da garganta e fileiras de escamas.
// A cabeça deitada no ouro, nas coordenadas do DragonHead, e o olho nelas.
const HEAD_AT = 'translate(214 302) scale(.66) translate(-140 -136)'
const EYE: Pt = [233, 87]
const NECK = 'M300 268C318 258 344 250 372 247V290C350 292 328 296 306 302C298 292 296 278 300 268Z'
const NECK_SPINES = [0, 1, 2, 3, 4].map((k) => {
  const x = 318 + k * 12
  const y = 261 - k * 3
  return `M${x - 3} ${y + 1}L${x + 2} ${y - 7}L${x + 4} ${y}Z`
}).join('')
const NECK_SCALES = [0, 1, 2, 3].map((row) => samples(7).map((u) => {
  const x = 310 + u * 58 + (row % 2) * 4
  const y = 266 + row * 8 - u * 16 + (1 - u) * row * 1.5
  return `M${num(x - 3.5)} ${num(y)}q3.5 3.4 7 0`
}).join('')).join('')
const THROAT = 'M306 302C328 296 350 292 372 290'
const THROAT_SEAMS = samples(6).slice(1, -1).map((u) => `M${num(306 + u * 66)} ${num(302 - u * 12)}l-1 -6`).join('')

export type BarrowEntry = 'still' | 'wake' | 'sleep'

export function Barrow({ hp, max, entry, look }: { hp: number; max: number; entry: BarrowEntry; look: DragonLook }) {
  // Fora do Dragon, a cabeça leva as próprias defs, com prefixo só dela (ver DefsScope).
  const scope = useScope()
  const stir = hp < max
  return (
    <svg className={`dragon barrow barrow-${entry}`} viewBox="0 0 680 330" role="img" aria-label={`Dragão dormindo no túmulo, sobre o tesouro, com ${hp} de ${max} pontos de vida`}>
      <defs>
        <linearGradient id="barrow-mound" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2E3836" />
          <stop offset=".5" stopColor="#1A2221" />
          <stop offset="1" stopColor="#0B0F0F" />
        </linearGradient>
        <radialGradient id="barrow-dark" cx=".5" cy=".9" r=".9">
          <stop offset="0" stopColor="#3A1606" />
          <stop offset=".5" stopColor="#0C0503" />
          <stop offset="1" stopColor="#020101" />
        </radialGradient>
        <linearGradient id="barrow-shadow" gradientUnits="userSpaceOnUse" x1="310" y1="0" x2="366" y2="0">
          <stop offset="0" stopColor="#020403" stopOpacity={0} />
          <stop offset="1" stopColor="#020403" stopOpacity={0.92} />
        </linearGradient>
        <radialGradient id="barrow-gold" cx=".35" cy=".3">
          <stop offset="0" stopColor="#FFF0B0" />
          <stop offset=".5" stopColor="#D9A93A" />
          <stop offset="1" stopColor="#7A5414" />
        </radialGradient>
        <linearGradient id="barrow-gold-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFE7A0" />
          <stop offset=".4" stopColor="#D9A93A" />
          <stop offset="1" stopColor="#6B4A12" />
        </linearGradient>
        <linearGradient id="barrow-heap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C8983A" />
          <stop offset=".5" stopColor="#8A6420" />
          <stop offset="1" stopColor="#3A2A0E" />
        </linearGradient>
        <linearGradient id="barrow-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9AA6A0" />
          <stop offset=".5" stopColor="#5A6460" />
          <stop offset="1" stopColor="#262C2A" />
        </linearGradient>
        <radialGradient id="barrow-shine">
          <stop offset="0" stopColor="#FFF4C8" stopOpacity={0.8} />
          <stop offset="1" stopColor="#FFF4C8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="barrow-eyelight">
          <stop offset="0" stopColor={FIRE} stopOpacity={0.45} />
          <stop offset="1" stopColor={FIRE} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="barrow-burst">
          <stop offset="0" stopColor="#FFF4C2" />
          <stop offset=".4" stopColor={FIRE} stopOpacity={0.8} />
          <stop offset="1" stopColor="#B8260E" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="barrow-neck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFC2A6" stopOpacity={0.25} />
          <stop offset=".45" stopColor="#FFC2A6" stopOpacity={0} />
          <stop offset="1" stopColor="#1A0605" stopOpacity={0.5} />
        </linearGradient>
        <radialGradient id="barrow-banner-glow">
          <stop offset="0" stopColor="#FFD878" stopOpacity={0.5} />
          <stop offset=".5" stopColor="#C88A2A" stopOpacity={0.18} />
          <stop offset="1" stopColor="#C88A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="barrow-torchlight">
          <stop offset="0" stopColor="#FFB058" stopOpacity={0.35} />
          <stop offset="1" stopColor="#FF8A2A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="barrow-silver" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E8EEEC" />
          <stop offset=".5" stopColor="#9AA4A2" />
          <stop offset="1" stopColor="#4A5250" />
        </linearGradient>
        {/* A raiz da cauda some no escuro da porta; o resto da cauda escurece para a barriga. */}
        <linearGradient id="barrow-tail-dark" gradientUnits="userSpaceOnUse" x1="346" y1="0" x2="390" y2="0">
          <stop offset="0" stopColor="#020101" stopOpacity={0.95} />
          <stop offset=".3" stopColor="#020101" stopOpacity={0.7} />
          <stop offset="1" stopColor="#020101" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="barrow-tail-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFC2A6" stopOpacity={0.2} />
          <stop offset=".45" stopColor="#FFC2A6" stopOpacity={0} />
          <stop offset="1" stopColor="#1A0605" stopOpacity={0.45} />
        </linearGradient>
        <radialGradient id="barrow-soot" cy=".8">
          <stop offset="0" stopColor="#050403" stopOpacity={0.8} />
          <stop offset="1" stopColor="#050403" stopOpacity={0} />
        </radialGradient>
        <pattern id="barrow-rings" patternUnits="userSpaceOnUse" width={1.6} height={1.2}>
          <circle cx={0.8} cy={0.6} r={0.5} fill="none" stroke="#6A6660" strokeWidth={0.25} />
          <circle cx={0} cy={0} r={0.5} fill="none" stroke="#4A4640" strokeWidth={0.25} />
        </pattern>
        <clipPath id="barrow-left"><path d={FACADE_LEFT} /></clipPath>
        <clipPath id="barrow-right"><path d={FACADE_RIGHT} /></clipPath>
        <clipPath id="barrow-opening"><path d={OPENING} /></clipPath>
      </defs>
      <Geatland s={0} speed={0} calm />
      <g className="barrow-shake">
        {/* Pedra rúnica: laje com líquen, a serpente pintada de vermelho e as runas ao longo dela. */}
        <g>
          <ellipse cx={73} cy={310} rx={30} ry={3} fill="#060807" opacity={0.6} />
          <path d={RUNESTONE} fill={STONE} stroke={STONE_EDGE} strokeWidth={0.9} />
          <path d="M50 300L48 244C48 226 58 210 72 206" fill="none" stroke="#6E8070" strokeWidth={1.2} opacity={0.5} />
          <path d={BAND} fill="none" stroke="#141A16" strokeWidth={9} strokeLinecap="round" opacity={0.5} />
          <path d={BAND} fill="none" stroke="#7A3A30" strokeWidth={7} strokeLinecap="round" opacity={0.55} />
          <path d="M88 300l5 4l-6 1Z" fill="#7A3A30" opacity={0.7} />
          <circle cx={58} cy={306} r={3} fill="none" stroke="#7A3A30" strokeWidth={1.6} opacity={0.55} />
          {RUNES.map((d, k) => <path key={k} d={d} transform={`translate(54 ${292 - k * 12}) rotate(-90 2 4) scale(0.95)`} fill="none" stroke="#E8D8B8" strokeWidth={0.8} strokeLinecap="round" opacity={0.75} />)}
          <path d="M57 246h1.4M57 252h1.4" stroke="#E8D8B8" strokeWidth={0.8} opacity={0.75} />
          {[[64, 262, 5, 3], [90, 280, 4, 6], [80, 214, 6, 3], [52, 286, 3, 5]].map(([x, y, rx, ry], k) => <path key={k} d={blob([x, y], rx, ry, 1450 + k * 7, 0.6)} fill="#6E7A4A" opacity={0.45} />)}
          <path d="M98 250C100 236 96 220 86 210" fill="none" stroke="#FFB058" strokeWidth={0.8} opacity={0.18} />
        </g>
        <Torch />
        <Sack />

        {/* O monte: relva, pedras aflorando, sombra do lado de lá e o anel de pedras na base. */}
        <path d={MOUND} fill="url(#barrow-mound)" />
        <path d={MOUND} fill="none" stroke="#56684A" strokeWidth={1.4} opacity={0.55} />
        <path d={GRASS} fill="none" stroke="#2A3826" strokeWidth={0.9} strokeLinecap="round" />
        {/* O carvalho morto com o bufo no alto, a urze, e o calor do dragão escapando pelos respiros do monte. */}
        <Oak stir={stir} />
        {MOUND_HEATHER.map((c, k) => <Heather key={k} at={c} seed={3420 + k * 11} />)}
        {VENTS.map(([c, r], k) => <Vent key={k} c={c} r={r} seed={3450 + k * 13} stir={stir} />)}
        {DEW.map(([x, y], k) => (
          <circle key={k} cx={num(x)} cy={num(y)} r={0.5} fill="#E8F0FF" opacity={STILL ? 0.5 : 0}>
            {!STILL && <animate attributeName="opacity" values="0;0.9;0" dur={`${num(2.6 + noise(k + 3720) * 2)}s`} begin={`${num(noise(k + 3730) * 3)}s`} repeatCount="indefinite" />}
          </circle>
        ))}
        {stir && !STILL && <Pebbles />}
        {JUNIPERS.map(([x, y, h], k) => <Juniper key={k} x={x} y={y} h={h} />)}
        {EMBEDDED.map(([c, rx, ry], k) => (
          <g key={k}>
            <path d={blob(c, rx, ry, 1500 + k * 7, 0.4)} fill={STONE} stroke={STONE_EDGE} strokeWidth={0.6} />
            <path d={blob([c[0] - 1, c[1] - ry * 0.4], rx * 0.6, ry * 0.3, 1520 + k * 7, 0.3)} fill="#5A6A5E" opacity={0.4} />
          </g>
        ))}
        {KERB.map(([c, rx, ry], k) => (
          <g key={k}>
            <path d={blob(c, rx, ry, 1550 + k * 7, 0.35)} fill={STONE} stroke={STONE_EDGE} strokeWidth={0.8} />
            <path d={blob([c[0] - 2, c[1] - ry * 0.45], rx * 0.6, ry * 0.3, 1570 + k * 7, 0.3)} fill="#62726A" opacity={0.45} />
            {k === 6 && CUP_MARKS.map(([x, y], j) => (
              <g key={j} transform={`translate(${num(c[0] + x)} ${num(c[1] + y)})`}>
                <ellipse rx={1.1} ry={0.8} fill="#141A17" />
                <path d="M-0.9 0.4Q0 1 0.9 0.4" fill="none" stroke="#7A8A80" strokeWidth={0.3} />
              </g>
            ))}
          </g>
        ))}
        {/* Névoa rasteira passando no pé do monte e os vaga-lumes na relva, que se apagam se ele se mexe. */}
        {[[540, 304, 90], [150, 318, 70], [640, 308, 60]].map(([x, y, rx], k) => (
          <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.06} fill="#B8C4CC" opacity={0.08}>
            {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${-20 - k * 6} 0;0 0`} dur={`${24 + k * 5}s`} repeatCount="indefinite" />}
          </ellipse>
        ))}
        {!stir && GLOWWORMS.map(([[x, y], delay], k) => (
          <circle key={k} cx={num(x)} cy={num(y)} r={0.8} fill="#C8FF8A" opacity={STILL ? 0.6 : 0}>
            {!STILL && <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.2;0.6;1" dur="3.6s" begin={`${num(delay)}s`} repeatCount="indefinite" />}
          </circle>
        ))}

        {/* Fachada de pedra seca e a abertura escura, com o ouro brilhando fraco na luz da brasa lá dentro. */}
        {[['barrow-left', FACADE_LEFT], ['barrow-right', FACADE_RIGHT]].map(([id, d]) => (
          <g key={id}>
            <path d={d} fill="#141A15" />
            <g clipPath={`url(#${id})`}>
              {SLABS.map(([x, y, rx, ry, seed], k) => <path key={k} d={blob([x, y], rx, ry, seed, 0.22)} fill={k % 3 ? STONE : '#323C35'} stroke="#0C100D" strokeWidth={0.7} />)}
              {SLABS.map(([x, y, rx, ry], k) => <path key={k} d={`M${num(x - rx * 0.7)} ${num(y - ry * 0.55)}h${num(rx * 1.3)}`} stroke="#66766A" strokeWidth={0.6} opacity={0.4} />)}
            </g>
          </g>
        ))}
        <path d={OPENING} fill="url(#barrow-dark)" />
        {INSIDE.map(([x, y], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={2.4} ry={1} fill="#E8B04A" opacity={0.25 + noise(k + 3000) * 0.25} />)}
        <g clipPath="url(#barrow-opening)"><Deep /></g>
        {/* O pescoço sobe junto com a cabeça, girando na mesma raiz, dentro da porta. */}
        <g className="barrow-neck">
          <path d={NECK_SPINES} fill="#E2D1B4" stroke="#2A0E0B" strokeWidth={0.5} />
          <path d={NECK} fill={SKIN} stroke="#2A0E0B" strokeWidth={0.8} />
          <path d={NECK_SCALES} fill="none" stroke="#1A0605" strokeWidth={0.6} opacity={0.5} />
          <path d={`${THROAT}L372 282C350 284 328 288 304 295Z`} fill="#A8714A" />
          <path d={THROAT_SEAMS} stroke="#4A2614" strokeWidth={0.7} opacity={0.6} />
          <path d={NECK} fill="url(#barrow-neck)" />
          <path d="M302 268C320 259 344 252 368 249" fill="none" stroke="#FFC9B2" strokeWidth={1} opacity={0.35} />
        </g>
        <rect x={296} y={216} width={74} height={94} fill="url(#barrow-shadow)" clipPath="url(#barrow-opening)" />

        {/* Pilares e verga, com a luz da lua na quina e o líquen. */}
        {[JAMB_LEFT, JAMB_RIGHT, LINTEL].map((d, k) => <path key={k} d={d} fill={k === 2 ? '#323C35' : STONE} stroke="#0C100D" strokeWidth={0.9} />)}
        <path d="M278 300L276 226M268 208Q332 198 398 208" fill="none" stroke="#7A8A7E" strokeWidth={1.2} opacity={0.5} />
        <path d="M300 300L298 226M366 300L368 226" fill="none" stroke={FIRE} strokeWidth={1} opacity={0.25} />
        {[[286, 250, 4, 6], [380, 270, 4, 7], [300, 212, 8, 3], [370, 211, 6, 2.5]].map(([x, y, rx, ry], k) => <path key={k} d={blob([x, y], rx, ry, 3200 + k * 7, 0.6)} fill="#5A6A3E" opacity={0.4} />)}
        {/* Fuligem das saídas de fogo na verga e nos pilares, e as rachaduras do calor. */}
        <ellipse cx={333} cy={216} rx={42} ry={14} fill="url(#barrow-soot)" />
        <path d="M296 236l2 6l-1 5l2 7M370 250l-2 5l1 6M318 210l3 4l-1 4M352 209l-2 5" fill="none" stroke="#080A09" strokeWidth={0.6} />
        <Shield />
        <Lyre />
        <Byrnie />
        <TailTip stir={stir} />
        {SHED.map(([c, turn], k) => <Scale key={k} at={c} turn={turn} />)}

        {/* O ouro derramado diante da porta, na luz da brasa. */}
        <path d={blob(HEAP, HEAP_R[0], HEAP_R[1], 3300, 0.18)} fill="url(#barrow-heap)" />
        <Dish />
        <Sword />
        {COINS.map((c, k) => <Coin key={k} c={c} />)}
        {LOOSE.map((c, k) => <Coin key={k} c={c} />)}
        {PRINTS.map(([c, turn, left], k) => <Print key={k} at={c} turn={turn} left={left} />)}
        <Beads />
        <Ring c={[96, 318]} rx={6} turn={-8} />
        <Ring c={[336, 320]} rx={5} turn={12} />
        <Horn />
        <Buckle />
        <Helmet />
        <ellipse cx={290} cy={300} rx={84} ry={18} fill="url(#barrow-eyelight)" />

        {/* A cabeça dormindo no ouro, com a brasa pulsando devagar sob a pálpebra: ergue-se ao acordar. */}
        <g className="barrow-head">
          <g transform={HEAD_AT}>
            <DefsScope.Provider value={scope}>
              <defs><HeadDefs look={look} /></defs>
              <DragonHead s={0} look={look} asleep />
            </DefsScope.Provider>
            <circle cx={EYE[0]} cy={EYE[1]} r={14} fill="url(#barrow-eyelight)">
              {!STILL && <animate attributeName="opacity" values={stir ? '0.6;1;0.6' : '0.3;1;0.3'} dur={stir ? '2.4s' : '4.6s'} repeatCount="indefinite" />}
            </circle>
            <circle className="barrow-flare" cx={EYE[0]} cy={EYE[1]} r={20} fill="url(#barrow-burst)" />
          </g>
        </g>
        <Breath stir={stir} />
        {OVER_JAW.map((c, k) => <Coin key={k} c={c} />)}
        <Cup />
        {GLINTS.map(([c, delay], k) => <Glint key={k} at={c} delay={delay} />)}
        {/* Moedas que pulam com o tremor ao acordar (barrow-hop). */}
        {HOPS.map(([[x, y], delay], k) => (
          <g key={k} className="barrow-hop" style={{ animationDelay: `${0.45 + delay / 10}s` }}>
            <Coin c={[x, y, (noise(k + 3830) - 0.5) * 60, 0.9]} />
          </g>
        ))}
      </g>
      <ellipse className="barrow-burst" cx={333} cy={266} rx={60} ry={50} fill="url(#barrow-burst)" />
    </svg>
  )
}
