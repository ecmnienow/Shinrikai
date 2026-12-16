import { blob, DefsScope, noise, num, pt, samples, STILL, useScope, type Pt } from './art'
import { DRAGON, DragonHead, HeadDefs } from './Dragon'
import { Geatland } from './Geatland'

/**
 * Isca do dragão vermelho, o guardião do ouro: o túmulo do dragão do Beowulf. No poema, um dragão dorme trezentos anos sobre o tesouro de um
 * povo extinto, num monte de terra com arcos de pedra sobre pilares, até que um escravo fugido entra e leva uma taça
 * cravejada; ao acordar ele dá pela falta dela e sai queimando a terra. Do draugr nórdico (o haugbúi, "o que mora no
 * monte") vem o morto que guarda o próprio túmulo. Aqui o aluno é o ladrão: no cabo sobre o mar da Gautlândia, ainda em
 * paz (Geatland calmo), o monte coberto de relva com o anel de pedras na base, a fachada de pedra seca e a porta de
 * pilares e verga; da escuridão sai o pescoço de escamas e a cabeça do próprio Dragon (DragonHead) dorme sobre o ouro
 * derramado, de olho fechado com a brasa luzindo por baixo da pálpebra e a fumaça subindo da narina. Em volta,
 * moedas, braceletes, a espada cravada, o elmo caído, o escudo encostado e, no alto do monte de ouro, a taça com as
 * granadas, brilhando. Ao lado, uma pedra rúnica pintada de vermelho, com a serpente e as runas ᚢᚱᛘᛦ (ormr, a serpe).
 * Ao sair da isca (wake) a taça some, o chão treme, a pálpebra abre, a cabeça se ergue com o olho aceso, o fogo estoura
 * da porta e o túmulo se apaga sobre o dragão, que já anda por baixo; curado de volta (sleep), o túmulo reaparece. As
 * escamas, os chifres e o olho usam os degradês e recortes do Dragon montado por baixo (RedDragon).
 */
const GOLD_EDGE = '#5E4210'
const STONE = '#2B3030'
const STONE_EDGE = '#4C5658'
const FIRE = '#FFB038'
const SKIN = DRAGON.skin[0]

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

// Runas da palavra ormr (serpe) em fuþark novo, numa célula de 4 × 8: ᚢ ᚱ ᛘ ᛦ.
const RUNES = ['M0 8V0L4 3V8', 'M0 8V0L3.2 2L0 4L4 8', 'M2 8V0M0 1L2 3L4 1', 'M2 8V0M0 7L2 5L4 7']
const RUNESTONE = 'M50 310L46 242C46 220 58 204 76 202C94 204 102 222 100 246L96 310Z'
// Serpente da pedra: a faixa em arco, com a cabeça embaixo à direita e o rabo enrolado embaixo à esquerda.
const BAND = 'M58 304C54 276 54 244 60 228C66 214 86 212 90 226C94 242 90 276 88 300'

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

// A taça: pé, haste com o nó, o bojo de ouro com a faixa de granadas em células (o cloisonné anglo-saxão), filigrana
// embaixo dela, a pedra no meio e a boca escura.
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

export function Barrow({ hp, max, entry }: { hp: number; max: number; entry: BarrowEntry }) {
  // Fora do Dragon, a cabeça leva as próprias defs, com prefixo só dela (ver DefsScope).
  const scope = useScope()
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
        </g>

        {/* O monte: relva, pedras aflorando, sombra do lado de lá e o anel de pedras na base. */}
        <path d={MOUND} fill="url(#barrow-mound)" />
        <path d={MOUND} fill="none" stroke="#56684A" strokeWidth={1.4} opacity={0.55} />
        <path d={GRASS} fill="none" stroke="#2A3826" strokeWidth={0.9} strokeLinecap="round" />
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
          </g>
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
        <Shield />

        {/* O ouro derramado diante da porta, na luz da brasa. */}
        <path d={blob(HEAP, HEAP_R[0], HEAP_R[1], 3300, 0.18)} fill="url(#barrow-heap)" />
        <Sword />
        {COINS.map((c, k) => <Coin key={k} c={c} />)}
        {LOOSE.map((c, k) => <Coin key={k} c={c} />)}
        <Ring c={[96, 318]} rx={6} turn={-8} />
        <Ring c={[336, 320]} rx={5} turn={12} />
        <Helmet />
        <ellipse cx={290} cy={300} rx={84} ry={18} fill="url(#barrow-eyelight)" />

        {/* A cabeça dormindo no ouro, com a brasa pulsando devagar sob a pálpebra: ergue-se ao acordar. */}
        <g className="barrow-head">
          <g transform={HEAD_AT}>
            <DefsScope.Provider value={scope}>
              <defs><HeadDefs look={DRAGON} /></defs>
              <DragonHead s={0} asleep />
            </DefsScope.Provider>
            <circle cx={EYE[0]} cy={EYE[1]} r={14} fill="url(#barrow-eyelight)">
              {!STILL && <animate attributeName="opacity" values="0.3;1;0.3" dur="4.6s" repeatCount="indefinite" />}
            </circle>
            <circle className="barrow-flare" cx={EYE[0]} cy={EYE[1]} r={20} fill="url(#barrow-burst)" />
          </g>
        </g>
        {OVER_JAW.map((c, k) => <Coin key={k} c={c} />)}
        <Cup />
        {GLINTS.map(([at, delay], k) => <Glint key={k} at={at} delay={delay} />)}
      </g>
      <ellipse className="barrow-burst" cx={333} cy={266} rx={60} ry={50} fill="url(#barrow-burst)" />
    </svg>
  )
}
