import { noise, num, STILL, useDef } from '../../battle/art'
import { STONE, SWADDLE } from './look'

/*
 * O que ela carrega no braço de cá, ao longo do eixo x (os pés em -27, do lado da mão; a cabeça em 24, na dobra do cotovelo): o
 * recém-nascido de joelhos encolhidos, num ubugi de folha de cânhamo, sobre a manta; a pedra bruta em que ele se transforma; a
 * roupa vazia com as folhas e, no fim, o bebê de novo.
 */
const GOWN = 'M16.6 -12.4C10 -14.4 1 -13 -8 -10L-9 14C1 14 10 13.4 16 10.6C20.6 8.4 21.6 2 20.6 -3.4C20 -8 19 -11.4 16.6 -12.4Z'
// Manta: por trás das costas e da cabeça e, na frente, dobrada sobre as pernas, com a borda virada.
const WRAP = 'M4 -11.6C11 -17 20 -20 28 -17.6C35.6 -15 38.4 -7 36 1C33.6 8.6 26.6 13.6 17 15.4C6 17.4 -10 18 -21 15.6C-29 13.8 -33.6 9.4 -32.4 4C-31.4 -0.8 -26 -3.8 -19 -5.4C-11 -7.4 -3 -8.6 4 -11.6Z'
const FLAP = 'M-32.4 4C-31.4 -0.8 -26 -3.8 -19 -5.4C-13 -7 -7.6 -9.4 -2.4 -12.4C3 -8.4 6.4 -2.4 6 4C5.4 9.6 2 14 -2.4 17.2C-9 17.6 -15.4 16.8 -21 15.6C-29 13.8 -33.6 9.4 -32.4 4Z'
const FLAP_EDGE = 'M-2.4 -12.4C3 -8.4 6.4 -2.4 6 4C5.4 9.6 2 14 -2.4 17.2'
/** Ponta da manta que sobra e pende por baixo do braço. */
const CORNER = 'M-14 13C-13 19 -15.4 24 -12.6 31C-7 28.6 -1 23 3 14Z'
const WOOL = { skin: '#E4DBC8', shade: '#8E8270', light: '#FFFBF0', edge: '#544A3E' }
const MANTLE = 'M-24 6C-22.4 13 -23 20 -25 27C-20.6 30 -17 26.6 -12.6 29.6C-8 32.6 -4.4 28.6 0.4 30.6C5 32.6 8.4 28 13 29.4C16.4 30.4 19 27.4 21.6 27.6C20.6 20 22 12 26 4Z'
const HEMP_LINES = '#F0D9B8'
const star = (x: number, y: number, r: number) => [0, 60, 120].map((a) => {
  const [c, s] = [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]
  return `M${num(x - c)} ${num(y - s)}L${num(x + c)} ${num(y + s)}`
}).join('')
/** Folha de cânhamo (asanoha): estrelas de seis pontas numa malha de triângulos. */
const ASANOHA = Array.from({ length: 13 }, (_, j) => Array.from({ length: 14 }, (_, i) => star(-28 + i * 5.4 + (j % 2) * 2.7, -14 + j * 4.7, 2.5)).join('')).join('')
/** Pregas de um pano que pende do antebraço. */
const FALLS = 'M-17 8C-16 15 -18 21 -18.6 28M-6 10C-8 17 -5 23 -7.4 30M5 10C6 17 3 24 6 31M16 8C13 15 16 22 15 29'

/** O ubugi do bebê, que sobrou debaixo da pedra. */
function Rag() {
  const def = useDef()
  const { skin, shade, light, edge } = SWADDLE
  return (
    <g transform="translate(1 4) scale(.84 .66)">
      <path d={MANTLE} fill={skin} stroke={edge} strokeWidth={0.8} />
      <clipPath id={def.id('ubume-mantle')}><path d={MANTLE} /></clipPath>
      <g clipPath={def.url('ubume-mantle')} fill="none">
        <path d={ASANOHA} stroke={HEMP_LINES} strokeWidth={0.35} opacity={0.4} />
        <path d={FALLS} stroke={shade} strokeWidth={4} opacity={0.45} />
        <path d={FALLS} stroke={light} strokeWidth={0.8} opacity={0.6} transform="translate(-3.4 0)" />
        <path d="M-26 5C-10 13 12 13 27 4V12C12 19 -10 19 -26 12Z" fill={shade} opacity={0.4} />
      </g>
    </g>
  )
}

/** Cabeça em pé, com o queixo para baixo; quem a usa a deita. Virada (away), só se vê o cabelo e a orelha. */
function BabyHead({ away }: { away: boolean }) {
  return (
    <g>
      <path d="M-9 0C-9.4 -6.4 -5 -10 0 -10C5.4 -10 9.4 -6 9 0C8.8 5.4 5 9 0 9C-5 9 -8.8 5.4 -9 0Z" fill="#F6DFD0" stroke="#7A5044" strokeWidth={0.7} />
      {away ? (
        <g>
          <path d="M-9.4 0.6C-10 -7 -5 -11 0 -11C5.6 -11 10 -7 9.4 0.6C9 5 6.4 7.4 3 8.4C0.6 6.8 -1.4 8.6 -4 7.6C-7 6.4 -9.2 4 -9.4 0.6Z" fill="#17161B" />
          <path d="M-6.4 -6.4C-3.4 -9 1.4 -9.4 5 -7.4M-7.6 -3.6C-4 -7 2 -7.6 6.4 -4.8M-7.8 -0.4C-4 -3.6 1.6 -4.4 6.6 -1.6M-7 3C-3.6 0.4 1 -0.6 5.6 1.6M-5.4 5.6C-3 3.8 0 3 3.6 4.4" fill="none" stroke="#66758E" strokeWidth={0.4} opacity={0.55} />
          <path d="M8 0.4C10.6 -0.8 11.4 2.2 9.6 3.8C8.6 4.6 7.6 3.6 7.8 2.4Z" fill="#EFCDBC" stroke="#7A5044" strokeWidth={0.5} />
        </g>
      ) : (
        <g>
          <path d="M8 0.4C10.6 -0.8 11.4 2.2 9.6 3.8C8.6 4.6 7.6 3.6 7.8 2.4Z" fill="#F0CFBE" stroke="#7A5044" strokeWidth={0.5} />
          <path d="M-9.2 -1C-10 -7.4 -5 -11 0.4 -10.8C6 -11 10 -6.6 9.2 -0.4C8.4 -3 7.4 -4.6 5.6 -5.8C5.4 -4.6 4.6 -4 3.6 -3.6C3.4 -5 2.4 -6.2 1 -6.6C0.4 -5 -1 -4.2 -2.4 -4C-2.2 -5 -2.6 -5.8 -3.4 -6.2C-6 -5.4 -8 -3.6 -9.2 -1Z" fill="#17161B" />
          <path d="M-6 -7.6C-3 -9.4 1 -9.6 4 -8.4" fill="none" stroke="#7E8DA6" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
          <ellipse cx="-5.4" cy="3.6" rx="2.3" ry="1.6" fill="#F09A92" opacity={0.5} />
          <ellipse cx="5" cy="3.6" rx="2.3" ry="1.6" fill="#F09A92" opacity={0.5} />
          <path d="M-5.8 0.8Q-3.8 2.8 -1.8 1M1.6 1Q3.6 2.8 5.6 0.8" fill="none" stroke="#3A2620" strokeWidth={0.8} />
          <path d="M-5.4 -1.8Q-3.8 -2.6 -2.2 -1.9M1.8 -1.9Q3.6 -2.6 5.2 -1.8" fill="none" stroke="#8A6A5C" strokeWidth={0.4} />
          <path d="M-0.5 3.4Q0 3.9 0.6 3.4" fill="none" stroke="#B07A6A" strokeWidth={0.5} />
          <path d="M-1.4 5.7Q-0.6 5.1 0 5.6Q0.7 5.1 1.4 5.7Q0 7 -1.4 5.7Z" fill="#C8626A" />
        </g>
      )}
    </g>
  )
}

/** asleep: de rosto para cima, dormindo; senão, com o rosto escondido contra o corpo dela. */
function Baby({ asleep }: { asleep: boolean }) {
  const def = useDef()
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={CORNER} fill={WOOL.skin} stroke={WOOL.edge} strokeWidth={0.8} />
      <path d="M-9 15C-9 20 -10.4 25 -11.6 29.4M-3 15C-4 19 -6 23 -8.4 26" fill="none" stroke={WOOL.shade} strokeWidth={1.6} opacity={0.5} />
      <path d={WRAP} fill={WOOL.skin} stroke={WOOL.edge} strokeWidth={0.8} />
      {/* A manta por dentro, na sombra, em volta da cabeça. */}
      <path d="M6 -10.6C13 -15.4 21 -17.6 27 -15.4C33.4 -12.8 35.4 -6 33.4 0.6C31 7 25 11 16 12.4Z" fill={WOOL.shade} opacity={0.55} />
      <g transform={`translate(24 -4.6) rotate(${asleep ? 58 : 74})`}><BabyHead away={!asleep} /></g>
      <path d={GOWN} fill={SWADDLE.skin} stroke={SWADDLE.edge} strokeWidth={0.8} />
      <clipPath id={def.id('ubume-gown')}><path d={GOWN} /></clipPath>
      <g clipPath={def.url('ubume-gown')} fill="none">
        <path d={ASANOHA} stroke={HEMP_LINES} strokeWidth={0.4} opacity={0.5} />
        <path d="M-9 14C1 14 10 13.4 16 10.6C19 9.2 20.6 6 20.9 2.4C14 7.4 4 8.6 -9 8Z" fill={SWADDLE.shade} opacity={0.6} />
        <path d="M15.6 -13C15.4 -7 17 -1 21 4M20.6 -8C17.4 -4 14.6 1 14 9" stroke={WOOL.shade} strokeWidth={3.2} />
        <path d="M15.6 -13C15.4 -7 17 -1 21 4M20.6 -8C17.4 -4 14.6 1 14 9" stroke="#F6EFE0" strokeWidth={2.4} />
      </g>
      {/* A aba sobre as pernas: o volume dos joelhos, as dobras que saem de baixo dela e a borda virada. */}
      <path d={FLAP} fill={WOOL.skin} stroke={WOOL.edge} strokeWidth={0.8} />
      <clipPath id={def.id('ubume-flap')}><path d={FLAP} /></clipPath>
      <g clipPath={def.url('ubume-flap')} fill="none">
        <path d="M-34 6C-24 12.6 -10 13 6 7V20H-34Z" fill={WOOL.shade} opacity={0.4} />
        <path d="M-1 -9C-8 -4 -17 -0.6 -28 1.4M3.6 -3C-5 3.4 -15 6.6 -29 7.4M4.6 5C-3 9.6 -12 12 -23 12.6" stroke={WOOL.shade} strokeWidth={1.3} opacity={0.6} />
        <path d="M-3 -10.6C-10 -6.4 -17 -3.6 -25 -1.6M2.6 -5C-6 1 -14 4 -24 5" stroke={WOOL.light} strokeWidth={1.1} opacity={0.8} />
      </g>
      <path d={FLAP_EDGE} fill="none" stroke={WOOL.edge} strokeWidth={3.4} />
      <path d={FLAP_EDGE} fill="none" stroke={WOOL.light} strokeWidth={2.4} />
      <path d="M8 -14C15 -18 22 -19.4 28 -16.6C33 -14 36 -9 35.4 -3" fill="none" stroke={WOOL.light} strokeWidth={1.6} opacity={0.9} />
      {/* Braço de cá, com a manga e a mão agarrada na borda da manta. */}
      <path d="M17 -7.6C12 -8.4 7.6 -6.6 4.4 -3.4C3.4 -1 3.6 1.8 5.4 4.2C10 5.4 14.4 4 17.4 1Z" fill="#C8504A" stroke={SWADDLE.edge} strokeWidth={0.7} />
      <path d="M4.4 -3.4C3.4 -1 3.6 1.8 5.4 4.2" fill="none" stroke="#F6EFE0" strokeWidth={1.3} />
      <path d="M15 -5.6C11.6 -6 8.6 -4.8 6.4 -2.8" fill="none" stroke={SWADDLE.light} strokeWidth={0.8} opacity={0.7} />
      <path d="M4 -2.6C1.6 -3.8 -0.6 -2.6 -0.6 -0.4C-0.6 1.8 1.6 3.2 4 2.4Z" fill="#F6DFD0" stroke="#7A5044" strokeWidth={0.5} />
      <path d="M-0.4 -1.2Q0.8 -1 1.4 -1.6M-0.5 0.2Q1 0.4 1.6 -0.2M-0.1 1.5Q1.2 1.6 1.8 1.1" fill="none" stroke="#7A5044" strokeWidth={0.35} />
    </g>
  )
}

/** Pedra bruta de rio, de quinas quebradas, com musgo; a roupa vermelha do bebê sobrou por baixo dela. */
const ROCK = 'M-26 7L-22.6 -1L-14.4 -4.4L-9 -11L1 -10.4L8.4 -17L19 -19.6L27.4 -14L34 -4.4L31 6L22.6 9L15 14L3 11.4L-7 14.6L-18 12.4Z'
// Faces da pedra: [contorno, luz (positivo) ou sombra (negativo)].
const FACES: [string, number][] = [
  ['M-22.6 -1L-14.4 -4.4L-9 -11L-4 -2L-13 4Z', 0.42], ['M-9 -11L1 -10.4L7 -2L-4 -2Z', 0.22], ['M1 -10.4L8.4 -17L15 -9L7 -2Z', 0.5], ['M8.4 -17L19 -19.6L27.4 -14L15 -9Z', 0.62],
  ['M27.4 -14L34 -4.4L23 -3L15 -9Z', 0.06], ['M34 -4.4L31 6L22.6 9L23 -3Z', -0.5], ['M15 -9L23 -3L22.6 9L12 5L7 -2Z', -0.16], ['M7 -2L12 5L3 11.4L-7 14.6L-13 4L-4 -2Z', -0.34],
  ['M-26 7L-22.6 -1L-13 4L-7 14.6L-18 12.4Z', -0.24], ['M22.6 9L15 14L3 11.4L12 5Z', -0.62],
]
function Stone({ cracked }: { cracked: boolean }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Rag />
      <path d={ROCK} fill={STONE.skin} stroke={STONE.edge} strokeWidth={1.2} />
      {FACES.map(([d, k]) => <path key={d} d={d} fill={k > 0 ? STONE.light : STONE.shade} opacity={Math.abs(k)} />)}
      <path d="M-22 -0.6L-14 -4L-8.6 -10.4L1 -9.8L8.6 -16.2L19 -18.8L26.6 -13.6" fill="none" stroke="#E4E2D8" strokeWidth={0.9} opacity={0.75} />
      <path d="M-9 -11L-4 -2L-13 4L-7 14.6M-4 -2L7 -2L15 -9L23 -3L22.6 9M7 -2L12 5L3 11.4" fill="none" stroke={STONE.edge} strokeWidth={0.45} opacity={0.5} />
      <path d="M-20 -1.6q2.6 -2.4 5.4 -2q2 -2.4 4.6 -0.8q1 2.4 -2 3q-4.6 2.6 -8 -0.2ZM17 -18.4q4 -1 6.6 1.4q-2.4 2.4 -5.6 1.4q-2.6 -0.8 -1 -2.8ZM24 5q3.4 -3 6.4 -1.4q-0.6 3 -4 4q-3 0 -2.4 -2.6Z" fill={STONE.moss} opacity={0.85} />
      {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={num(-21 + 50 * noise(i * 3.1))} cy={num(-9 + 19 * noise(i * 5.3))} r={num(0.25 + 0.4 * noise(i))} fill={i % 2 ? STONE.light : STONE.edge} opacity={0.45} />)}
      {cracked && <path d="M3 -13L5 -7L0 -3L4 2L0 7L2 12M0 -3L-6 0M4 2L10 3L13 9" fill="none" stroke="#141414" strokeWidth={1} />}
    </g>
  )
}

/** Folha larga e seca de outono, na origem. */
const LEAF = 'M-5 0C-3 -3.4 2 -3.6 5.6 0C2 3.4 -3 3.2 -5 0ZM-7.4 0.4L5 0M-2 -0.2L0 -2.4M-1 0L1.4 2.2M1.4 -0.1L3 -1.8'
const LEAVES = Array.from({ length: 9 }, (_, i) => ({ x: -20 + 44 * noise(i * 2.7), tint: ['#8A5A26', '#A8742E', '#6E4A20', '#B4552A'][i % 4], dur: 3.6 + 2 * noise(i), delay: 4.6 * noise(i * 4.1), side: 26 + 40 * noise(i * 6.3) }))
/*
 * O pano vazio, preso no punho (a origem é o meio da mão): franzido onde os dedos o apertam, ele se abre em pregas até a barra.
 */
const RAG = 'M-3.6 -7C-1 -9.4 3.4 -9.6 5.4 -6.6C6 -2 6.6 3 9.4 8C13 17 15.4 27 14.6 38C12 41.6 9 38.4 6.4 41C3.4 45.4 0.4 41 -2.4 43.6C-5.6 47.4 -8.4 42 -11 43C-14 44.4 -15.4 40.4 -17.4 39C-16.4 27 -12 16 -7 8C-5 3 -4.4 -2 -3.6 -7Z'
const PLEATS = 'M-1.4 4C-6 15 -10.6 27 -11.4 42M1 4C0 17 -2 29 -2.4 43M3.4 4C5 16 6.6 28 6.4 41'
function Empty() {
  const def = useDef()
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="-3;3.4;-1.6;2.4;-3" dur="5.2s" repeatCount="indefinite" />}
        <clipPath id={def.id('ubume-rag')}><path d={RAG} /></clipPath>
        <path d={RAG} fill={SWADDLE.skin} stroke={SWADDLE.edge} strokeWidth={0.8} />
        <g clipPath={def.url('ubume-rag')} fill="none">
          <path d={ASANOHA} stroke={SWADDLE.light} strokeWidth={0.35} opacity={0.45} transform="translate(-4 2)" />
          <path d={PLEATS} stroke={SWADDLE.shade} strokeWidth={4.4} opacity={0.62} />
          <path d={PLEATS} stroke={SWADDLE.edge} strokeWidth={0.7} opacity={0.6} transform="translate(1.8 0)" />
          <path d="M-3.4 5C-9 17 -14 28 -14.6 39M-0.4 5C-3 18 -6.4 30 -7 42M2.2 5C2.4 18 2.4 30 2 42M4.6 5C8 16 11 27 11 39" stroke={SWADDLE.light} strokeWidth={0.8} opacity={0.5} />
          <path d="M14.6 38C12 41.6 9 38.4 6.4 41C3.4 45.4 0.4 41 -2.4 43.6C-5.6 47.4 -8.4 42 -11 43C-14 44.4 -15.4 40.4 -17.4 39" stroke="#F6EFE0" strokeWidth={2.8} />
        </g>
      </g>
      {[[-4, 14, 70], [6, 23, 110], [-8, 31, 40]].map(([x, y, a], i) => <path key={i} d={LEAF} transform={`translate(${x} ${y}) rotate(${a})`} fill={LEAVES[i].tint} stroke="#3A2410" strokeWidth={0.5} />)}
      {!STILL && LEAVES.map(({ x, tint, dur, delay, side }, i) => (
        <g key={i} opacity={0}>
          <animateTransform attributeName="transform" type="translate" values={`${num(x * 0.3)} 12;${num(x * 0.3 + side * 0.4)} 44;${num(x * 0.3 + side * 0.3)} 74;${num(x * 0.3 + side)} 122`} dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.85;1" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
          <path d={LEAF} fill={tint} stroke="#3A2410" strokeWidth={0.5}>
            <animateTransform attributeName="transform" type="rotate" values="0;140;80;300" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
    </g>
  )
}

export function Bundle({ s, lure }: { s: number; lure: boolean }) {
  if (lure || s === 0 || s === 4) return <Baby asleep={lure || s === 4} />
  return s === 3 ? <Empty /> : <Stone cracked={s === 2} />
}
