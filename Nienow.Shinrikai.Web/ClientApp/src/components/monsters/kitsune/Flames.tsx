import type { CSSProperties } from 'react'
import { noise, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { tongue } from './coat'
import { blade } from './fur'
import { useBefore } from './useBefore'

const FLAMES = [4, 3, 2, 1, 0]
const SPOTS: Pt[] = [[176, 64], [396, 52], [638, 262], [136, 204]]

/**
 * Quadros (separados por ";", para o SMIL) de uma camada do kitsunebi: língua central e duas laterais, cada uma
 * balançando e esticando no seu ritmo. As ondas usam múltiplos inteiros do ciclo, então o último quadro é igual ao
 * primeiro e a volta não dá salto.
 */
const blaze = (phase: number) => Array.from({ length: 13 }, (_, i) => {
  const wave = (n: number, shift: number) => Math.sin(2 * Math.PI * (n * (i / 12) + phase + shift))
  return tongue(0, 10, 9, 42 + 6 * wave(1, 0) + 3 * wave(2, 0.3), 6 * wave(1, 0.15) + 2 * wave(3, 0.6)) +
    tongue(-3, 2, 5, 22 + 5 * wave(2, 0.5), -3 + 3 * wave(1, 0.7)) +
    tongue(3, 0, 4.5, 24 + 6 * wave(2, 0.9), 3 + 3 * wave(1, 0.35))
}).join(';')

// Camadas da chama, de fora para dentro: azul, azul-claro e o miolo quase branco, cada vez menor e rentes à base.
const LAYERS = [
  { values: blaze(0), fit: undefined, pace: 1.3 },
  { values: blaze(0.37), fit: 'translate(0 3) scale(.8)', pace: 1 },
  { values: blaze(0.71), fit: 'translate(0 8.5) scale(.45)', pace: 0.8 },
]
const LICK = tongue(0, -18, 1.8, 9, 0)
// Primeiro quadro de cada camada, para as chamas paradas.
const FRAME = LAYERS.map(({ values }) => values.slice(0, values.indexOf(';')))
// Fio de fogo que se solta da ponta e se enrola, como o hitodama das gravuras, e o miolo azul na base da chama.
const CURL = 'M1 -26C-6 -33 -5 -42 2 -47C6 -51 5 -56 1 -58C8 -57 10 -50 6 -45C1 -40 0 -34 4 -28Z'
const HEART = 'M0 4C3 7 4 11 2.4 15C1 18 -1.4 18 -2.6 15C-4 11 -2.4 7 0 4Z'

export function FlameDefs() {
  const def = useDef()
  return (
    <>
      {/* Cada camada se apaga em direção às pontas, e o brilho em volta é só um degradê, sem desfoque. */}
      <linearGradient id={def.id('kitsune-flame-0')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#4A90DD" stopOpacity={0.6} />
        <stop offset=".35" stopColor="#2F74CF" stopOpacity={0.9} />
        <stop offset="1" stopColor="#6FA8F0" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('kitsune-flame-1')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#8FD0FF" stopOpacity={0.95} />
        <stop offset=".6" stopColor="#B4E2FF" stopOpacity={0.7} />
        <stop offset="1" stopColor="#D8F1FF" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('kitsune-flame-2')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".5" stopColor="#EAF8FF" stopOpacity={0.9} />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('kitsune-flame-glow')}>
        <stop offset="0" stopColor="#4A9BF0" stopOpacity={0.45} />
        <stop offset=".5" stopColor="#3C83D0" stopOpacity={0.16} />
        <stop offset="1" stopColor="#3C83D0" stopOpacity={0} />
      </radialGradient>
      {/* Sopro: aceso na boca, que fica à direita, e se desfazendo para a ponta. */}
      {[['#EAF8FF', '#6FB4F4', '#2F74CF'], ['#FFFFFF', '#B4E2FF', '#6FB4F4'], ['#FFFFFF', '#FFFFFF', '#D8F1FF']].map(([near, mid, far], k) => (
        <linearGradient key={k} id={def.id(`kitsune-breath-${k}`)} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor={near} stopOpacity={0.95} />
          <stop offset=".4" stopColor={mid} stopOpacity={0.8} />
          <stop offset="1" stopColor={far} stopOpacity={0} />
        </linearGradient>
      ))}
    </>
  )
}

/** A chama parada, para as pequenas (barra do quimono, sopro, alma), que só balançam. */
export function StillFlame() {
  const def = useDef()
  return (
    <>
      <circle cy="2" r="30" fill={def.url('kitsune-flame-glow')} />
      {FRAME.map((d, j) => <path key={j} d={d} fill={def.url(`kitsune-flame-${j}`)} transform={LAYERS[j].fit} />)}
    </>
  )
}

function Kitsunebi({ i }: { i: number }) {
  const def = useDef()
  return (
    <g className="kitsune-flame" style={{ animationDelay: `${-i * 0.55}s` }}>
      <circle cy="2" r="52" fill={def.url('kitsune-flame-glow')} opacity={0.4} />
      <circle className="kitsune-glow" cy="2" r="30" fill={def.url('kitsune-flame-glow')} style={{ animationDelay: `${-i * 0.3}s` }} />
      <path className="kitsune-curl" d={CURL} fill={def.url('kitsune-flame-1')} style={{ animationDelay: `${-i * 0.8}s` }} />
      {LAYERS.map(({ values, fit, pace }, k) => (
        <path key={k} d={FRAME[k]} fill={def.url(`kitsune-flame-${k}`)} transform={fit}>
          {!STILL && <animate attributeName="d" values={values} dur={`${pace + i * 0.07}s`} repeatCount="indefinite" />}
        </path>
      ))}
      <path d={HEART} fill="#4A90DD" opacity={0.28} />
      {[-1, 1].map((side, k) => (
        <g key={side} style={{ '--dx': `${side * 4}px`, '--delay': `${-k * 0.6 - i * 0.2}s` } as CSSProperties}>
          <path className="kitsune-lick" d={LICK} fill={def.url('kitsune-flame-1')} />
          <circle className="kitsune-ember" cx={side * 5} cy="-8" r="1.1" fill="#CDEBFF" />
        </g>
      ))}
    </g>
  )
}

/** Os kitsunebi que rondam a raposa; o que a faixa leva encolhe até a brasa e deixa um fio de fumaça. */
export function Flames({ s }: { s: number }) {
  const def = useDef()
  const count = FLAMES[s]
  const before = useBefore(count)
  return (
    <>
      {SPOTS.slice(0, count).map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {y > 150 && <ellipse cy={y > 240 ? 40 : 34} rx="34" ry="5" fill={def.url('kitsune-flame-glow')} opacity={0.8} />}
          <g className={before < count && i >= before ? 'kitsune-tail-sprout' : undefined}><Kitsunebi i={i} /></g>
        </g>
      ))}
      {SPOTS.slice(count, before).map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className="kitsune-flame-out"><StillFlame /></g>
          <path className="kitsune-smoke" d="M0 12C-7 4 5 -4 -1 -13C-7 -22 6 -28 1 -40C9 -29 0 -23 5 -14C11 -5 -1 3 3 12Z" fill="#A8B8D4" />
        </g>
      ))}
    </>
  )
}

// Sopro: jato de fogo que sai da boca (origem) para a esquerda, da largura da boca aberta, e só se abre longe dela. As
// labaredas da borda nascem da metade em diante, viradas para trás pelo ar, e as da frente rasgam a ponta.
const cone = (len: number, wide: number, mouth: number, seed: number) => {
  // Começa em ponta, na garganta, e já sai da boca com a largura dela.
  const half = (f: number) => (mouth + (wide - mouth) * f ** 1.5) * Math.min(1, 0.12 + f * 9)
  const samples = Array.from({ length: 15 }, (_, k) => k / 14)
  const side = (dir: number) => samples.map((f): Pt => [-len * f, dir * half(f) * (1 + 0.1 * Math.sin(f * 17 + seed + dir))])
  const edge = [-1, 1].map((dir) => Array.from({ length: 13 }, (_, k) => {
    const f = 0.46 + (k / 13) * 0.5
    return blade(-len * f, dir * half(f) * 0.86, 180 - dir * (6 + 20 * noise(seed + k + dir * 20)), len * (0.16 + 0.16 * noise(seed + k + 60)), wide * 0.36, dir * 0.2)
  }).join('')).join('')
  const front = Array.from({ length: 11 }, (_, k) => {
    const f = (k / 10) * 2 - 1
    return blade(-len * 0.9, f * wide * 0.8, 180 - f * 10, len * (0.24 + 0.24 * noise(seed + k + 90)) * (1.1 - Math.abs(f) * 0.4), wide * 0.46, (noise(seed + k + 120) - 0.5) * 0.3)
  }).join('')
  // Em dois caminhos: num só, as lâminas correm no sentido contrário do cone e abririam furos nele.
  return [`M${side(-1).map(pt).join('L')}L${side(1).reverse().map(pt).join('L')}Z`, edge + front]
}
const BREATH = [cone(158, 25, 5.4, 4001), cone(134, 16, 3.8, 4041), cone(104, 7.4, 2.2, 4081)]
const SPARKS = Array.from({ length: 14 }, (_, k): [number, number, number] => [-90 - 120 * noise(4120 + k), (noise(4150 + k) - 0.5) * 84, 0.7 + noise(4180 + k)])
const BOLTS: [number, number][] = [[-52, 0.42], [-92, 0.62], [-134, 0.84]]

export function Breath() {
  const def = useDef()
  return (
    <g transform="translate(262 169) rotate(1)">
      <g>
        <ellipse className="kitsune-breath-cone" cx="-80" rx="110" ry="58" fill={def.url('kitsune-flame-glow')} />
        {BREATH.map((parts, k) => (
          <g key={k} className="kitsune-breath-cone" fill={def.url(`kitsune-breath-${k}`)} style={{ animationDelay: `${k * 0.05}s` }}>
            {parts.map((d) => <path key={d} d={d} />)}
          </g>
        ))}
        {BOLTS.map(([x, k], i) => (
          <g key={x} transform={`translate(${x} 0) rotate(90) scale(${k})`}>
            <g className="kitsune-breath-flame" style={{ animationDelay: `${0.12 + i * 0.08}s` }}><StillFlame /></g>
          </g>
        ))}
        {SPARKS.map(([dx, dy, r], k) => (
          <circle
            key={k}
            className="kitsune-breath-spark"
            r={num(r)}
            fill="#DFF3FF"
            style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, animationDelay: `${(k * 0.025).toFixed(3)}s` } as CSSProperties}
          />
        ))}
      </g>
    </g>
  )
}

// Saraivada: uma bola de fogo salta da ponta de cada cauda, sobe até CRUISE, por cima das orelhas, e só cai depois do focinho.
const CRUISE = [22, 34, 28, 42, 36]
const VOLLEY: { from: Pt; to: Pt }[] = [
  { from: [500, 30], to: [-430, 104] },
  { from: [562, 40], to: [-520, 150] },
  { from: [604, 72], to: [-540, 60] },
  { from: [630, 118], to: [-590, 96] },
  { from: [644, 168], to: [-560, 26] },
]
const TAIL_SHOTS = [5, 4, 3, 2, 0]
// Estouro no fim do voo: a bola se abre num leque de chamas, as do meio maiores, e cospe estilhaços de fogo.
const FAN: [number, number][] = [[-74, 0.5], [-40, 0.74], [-8, 0.95], [26, 0.8], [62, 0.56]]
const DEBRIS = Array.from({ length: 7 }, (_, k): Pt => {
  const a = (k / 7) * 2 * Math.PI + noise(9681 + k)
  return [Math.cos(a) * (24 + 14 * noise(9701 + k)), Math.sin(a) * (20 + 12 * noise(9721 + k))]
})

function Burst({ at: [x, y], i }: { at: Pt; i: number }) {
  const def = useDef()
  return (
    <g transform={`translate(${num(x)} ${num(y)})`} style={{ '--i': i } as CSSProperties}>
      <circle className="kitsune-burst" r="44" fill={def.url('kitsune-flame-glow')} />
      {FAN.map(([deg, k]) => (
        <g key={deg} transform={`rotate(${deg}) translate(0 -7) scale(${k})`}>
          <g className="kitsune-burst"><StillFlame /></g>
        </g>
      ))}
      {DEBRIS.map(([dx, dy], k) => (
        <circle key={k} className="kitsune-debris" r={num(0.8 + noise(9741 + k))} fill="#DFF3FF" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
      ))}
    </g>
  )
}

export function Volley({ s }: { s: number }) {
  return (
    <g>
      {VOLLEY.slice(0, TAIL_SHOTS[s]).map(({ from: [x, y], to: [dx, dy] }, i) => {
        const path = { '--dx': `${dx}px`, '--dy': `${dy}px`, '--rise': `${CRUISE[i] - y}px`, '--i': i } as CSSProperties
        return (
          <g key={x} transform={`translate(${x} ${y})`}>
            {[1, 2, 3].map((k) => (
              <g key={k} className="kitsune-volley" style={{ ...path, '--i': i + k * 0.5 } as CSSProperties}>
                <circle cx={k * 3} cy={(k - 2) * 3} r={num(2.6 - k * 0.6)} fill="#CDEBFF" />
              </g>
            ))}
            <g className="kitsune-volley" style={path}>
              <g transform="rotate(84) scale(.78)"><StillFlame /></g>
            </g>
            <Burst at={[dx, dy]} i={i} />
          </g>
        )
      })}
    </g>
  )
}
