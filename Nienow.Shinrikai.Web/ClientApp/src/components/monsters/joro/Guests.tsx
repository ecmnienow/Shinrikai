import type { CSSProperties } from 'react'
import { add, num, polar, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { ribbon } from './cloth'
import { line, pick, px, smooth } from './look'

/*
 * Quem mora na teia dela, como na das aranhas-jorō de verdade: os machos, pardos e com um quinto do tamanho, que esperam a
 * vez na beirada sem chegar perto, e as aranhas-hóspedes prateadas (isōrō-gumo) que roubam as presas pequenas e parecem
 * gotas de orvalho. Conforme a teia rasga, todos recuam para o miolo. No amanhecer da derrota os filhotes vão embora do
 * jeito deles: soltam um fio e o vento os leva.
 */
// Pernas do macho, esticadas aos pares para a frente e para trás, como ele fica pousado no raio.
const SUITOR_LEGS = [-1, 1].map((x) => ([[2.6, -4.4, 3.4, -10.4], [3.4, -2.6, 6, -6.8], [3, 1.4, 4.6, 3.6], [2.8, 3, 3.8, 9.6]] as const)
  .map(([kx, ky, fx, fy]) => `M${x * 0.7} 0Q${x * kx * 1.2} ${ky * 0.7} ${x * kx} ${ky}L${x * fx} ${fy}`).join('')).join('')
const SUITOR_JOINTS = [-1, 1].map((x) => [[2.6, -4.4], [3.4, -2.6], [3, 1.4], [2.8, 3]].map(([kx, ky]) => `M${x * kx} ${ky}h.01`).join('')).join('')
const SUITOR_BODY = 'M0 -2.8C1.3 -2.6 1.6 -0.8 1.2 0.4C1.7 1.6 1.6 4.6 0.7 6.6C0.4 7.2 -0.4 7.2 -0.7 6.6C-1.6 4.6 -1.7 1.6 -1.2 0.4C-1.6 -0.8 -1.3 -2.6 0 -2.8Z'
// Os palpos inchados são o que distingue o macho.
const PALPS = 'M-0.6 -2.8Q-1.8 -4 -1 -5M0.6 -2.8Q1.8 -4 1 -5'

type Guest = { at: Pt[]; turn: number; size: number; beat: number }
// Um ponto por faixa de dano: da borda para o centro.
const SUITORS: Guest[] = [
  { at: [[458, 30], [462, 48], [446, 66], [430, 86]], turn: 26, size: 0.92, beat: 3.1 },
  { at: [[366, 26], [372, 40], [382, 62], [392, 86]], turn: -24, size: 0.8, beat: 4.3 },
  { at: [[536, 84], [512, 90], [480, 98], [442, 104]], turn: 72, size: 0.86, beat: 3.7 },
]
const LODGERS: Guest[] = [
  { at: [[330, 66], [344, 74], [370, 90], [396, 100]], turn: -40, size: 1, beat: 2.9 },
  { at: [[498, 28], [486, 48], [462, 74], [428, 98]], turn: 34, size: 0.9, beat: 3.9 },
  { at: [[278, 74], [310, 84], [352, 98], [390, 108]], turn: -80, size: 0.8, beat: 4.7 },
]

const Suitor = () => (
  <g strokeLinecap="round" strokeLinejoin="round">
    <path d={SUITOR_LEGS} fill="none" stroke="#1C120A" strokeWidth={0.75} />
    <path d={SUITOR_LEGS} fill="none" stroke="#A9743E" strokeWidth={0.4} />
    <path d={SUITOR_JOINTS} stroke="#E8C98A" strokeWidth={0.7} />
    <path d={PALPS} fill="none" stroke="#5A3416" strokeWidth={0.5} />
    <path d="M-1 -5h.01M1 -5h.01" stroke="#1C120A" strokeWidth={1.1} />
    <path d={SUITOR_BODY} fill="#7A4E26" stroke="#2A180A" strokeWidth={0.3} />
    <path d="M-0.5 1.2V5.6M0.5 1.2V5.6" stroke="#D9B06A" strokeWidth={0.35} />
    <path d="M0.9 -1.6C1.2 -1 1.1 -0.4 0.9 0" fill="none" stroke="#F2DDB0" strokeWidth={0.3} />
  </g>
)
// Hóspede: abdome em cone, de prata polida.
const Lodger = () => {
  const def = useDef()
  return (
    <g strokeLinecap="round">
      <path d="M-0.4 -1Q-2.6 -3 -3 -0.6M0.4 -1Q2.6 -3 3 -0.6M-0.4 -0.6Q-2.4 -0.6 -2.6 1.8M0.4 -0.6Q2.4 -0.6 2.6 1.8M-0.3 -1.2L-1.6 -4.2M0.3 -1.2L1.6 -4.2" fill="none" stroke="#2A2430" strokeWidth={0.35} />
      <circle cy="-1.2" r=".8" fill="#3A3038" />
      <path d="M0 -0.8C1.9 -0.6 2 2 0.4 3.6C0 4 -0.4 3.8 -0.6 3.2C-1.9 1.8 -1.7 -0.6 0 -0.8Z" fill={def.url('joro-quicksilver')} stroke="#4A4C5E" strokeWidth={0.2} />
      <path d="M0.4 -0.1C1.1 0.4 1 1.6 0.5 2.4" fill="none" stroke="#FFFFFF" strokeWidth={0.4} />
    </g>
  )
}

/** Machos e hóspedes sobre a teia, na faixa s (some todo mundo na derrota). */
export function Guests({ s }: { s: number }) {
  const def = useDef()
  if (s === 4) return null
  const place = ({ at }: Guest) => ({ translate: `${px(at[s][0])} ${px(at[s][1])}` }) as CSSProperties
  return (
    <g className="joro-guests">
      <radialGradient id={def.id('joro-quicksilver')} cx=".65" cy=".3" r=".8">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".45" stopColor="#B9C2D6" />
        <stop offset="1" stopColor="#4C5168" />
      </radialGradient>
      {[...SUITORS.map((g) => ({ g, male: true })), ...LODGERS.map((g) => ({ g, male: false }))].map(({ g, male }) => (
        <g key={g.beat} className="joro-guest" style={place(g)}>
          <g transform={`rotate(${g.turn}) scale(${g.size})`}>
            {/* Ele dedilha o fio de leve, para avisar que não é comida. */}
            {!STILL && <animateTransform attributeName="transform" additive="sum" type="translate" values="0 0;0 .5;0 0;0 .5;0 0;0 -1.6;0 0" keyTimes="0;.03;.06;.09;.12;.6;1" dur={`${g.beat}s`} repeatCount="indefinite" />}
            {male ? <Suitor /> : <Lodger />}
          </g>
        </g>
      ))}
    </g>
  )
}

// ---- Alvorada --------------------------------------------------------------------------------------------------------
// Voo de cada filhote: de onde sai (do corpo caído e da teia), por onde o vento o leva e o fio que o carrega.
const FLIGHTS = Array.from({ length: 11 }, (_, k) => {
  const from: Pt = [pick(k + 3, 330, 548), pick(k + 23, 214, 262)]
  const rise = pick(k + 43, 150, 250)
  const drift = pick(k + 63, 30, 120)
  const path = [from, add(from, [drift * 0.1 - 12, -rise * 0.3]), add(from, [drift * 0.5 + 8, -rise * 0.62]), add(from, [drift, -rise])]
  const len = pick(k + 83, 22, 46)
  // O fio sobe à frente dela, ondulado e quase deitado no vento.
  const silk = smooth(samples(5).map((u): Pt => [u * len * 0.5 + Math.sin(u * 5 + k) * 2.4, -u * len]))
  return { path: smooth(path), silk, from, dur: pick(k + 103, 9, 15), delay: k * 1.15 }
})
const HATCHLING = Array.from({ length: 8 }, (_, k) => { const [x, y] = polar(2.1, (k < 4 ? -52 : 128) + (k % 4) * 34); return `M0 0L${num(x)} ${num(y)}` }).join('')

/** Filhotes que partem ao amanhecer, um a um, cada qual no seu fio de seda. */
export const Farewell = () => (
  <g className="joro-farewell">
    {FLIGHTS.map(({ path, silk, from, dur, delay }, k) => (
      <g key={k} transform={STILL ? `translate(${pt(from)})` : undefined} opacity={STILL ? 0.8 : 0}>
        {!STILL && <animateMotion path={path} dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines=".5 0 .8 1" />}
        {!STILL && <animate attributeName="opacity" values="0;.95;.9;0" keyTimes="0;.12;.75;1" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />}
        <path d={silk} fill="none" stroke="#FFE7A8" strokeWidth={1.4} strokeLinecap="round" opacity={0.25} />
        <path d={silk} fill="none" stroke="#FFFBEA" strokeWidth={0.45} strokeLinecap="round" />
        <path d={HATCHLING} stroke="#2A1A12" strokeWidth={0.4} strokeLinecap="round" />
        <circle r=".9" fill="#2A1A12" />
        <circle cy="1.2" r="1.1" fill="#C98B2E" stroke="#2A1A12" strokeWidth={0.3} />
      </g>
    ))}
  </g>
)

// ---- Porcelana -------------------------------------------------------------------------------------------------------
// Cacos do rosto que saltam no golpe: o avesso de cada um é escuro, da quitina que está por baixo.
const CHIPS = Array.from({ length: 10 }, (_, k) => {
  const [a, b, c]: Pt[] = [polar(pick(k, 2, 4.4), k * 40), polar(pick(k + 11, 1.6, 4), k * 40 + 130), polar(pick(k + 21, 1.6, 3.6), k * 40 + 235)]
  return { d: `${line([a, b, c])}Z`, edge: line([a, b]), to: polar(pick(k + 31, 22, 58), -206 + k * 25), turn: pick(k + 51, -260, 260) }
})
const FLASH = Array.from({ length: 7 }, (_, k) => ribbon([[0, 0], polar(5, k * 51), polar(9, k * 51), polar(pick(k + 61, 12, 19), k * 51)], (t) => 1 - t, undefined, 4)).join('')
export const Shatter = () => (
  <g transform="translate(362 90)">
    <path className="joro-burst" d={FLASH} fill="#FFFDF6" />
    {CHIPS.map(({ d, edge, to, turn }, k) => (
      <g key={k} className="joro-fly" style={{ '--dx': px(to[0]), '--dy': px(to[1] * 0.8), '--turn': `${num(turn)}deg` } as CSSProperties}>
        <path d={d} fill={k % 3 ? '#F7ECE5' : '#262E42'} stroke="#8A5E62" strokeWidth={0.25} />
        <path d={edge} stroke="#FFFFFF" strokeWidth={0.5} />
      </g>
    ))}
  </g>
)
