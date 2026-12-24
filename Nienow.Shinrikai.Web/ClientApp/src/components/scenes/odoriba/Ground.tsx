import { blob, noise, num, polar, samples, useDef, type Pt } from '../../battle/art'
import { pick, type Height } from '../inari/HillsShape'
import { glints, patchy, turf } from './plants'
import { MOONLIGHT, W, type Scene } from './stage'

/*
 * O campo do Odoriba. O capim vem em ondas, da beira da estrada até a borda do quadro: cada onda tem a crista acesa pela
 * lua e o pé no escuro da onda da frente, e é essa alternância que faz o relevo. No meio dele a clareira que os gatos
 * pisam toda noite, de terra clara, com a trilha que chega da estrada.
 */
const BASE = 'M0 249C120 248 260 251 400 249C520 247 600 250 680 248V330H0Z'
// O chão da roda, gasto pela dança: centro e raios.
const [CX, CY, RX, RY] = [546, 266, 82, 13]
// A faixa por onde a gata passeia fica rala, pisada, para os pés e a sombra dela aparecerem.
const lane = (x: number) => (x > 196 && x < 446 ? 0.42 : 1)
const roll = (y: number, amp: number, phase: number): Height => (x) => y + Math.sin(x / 61 + phase) * amp + Math.sin(x / 23 + phase * 2) * amp * 0.35

type Wave = { h: Height; tall: (x: number) => number; from: number; step: number; deep: number; y: number; high: number }
const wave = (y: number, amp: number, phase: number, lo: number, hi: number, step: number, deep: number, from = 192): Wave => {
  const tall = patchy(lo, hi, phase * 100)
  return { h: roll(y, amp, phase), tall: (x) => tall(x) * lane(x), from, step, deep, y, high: hi }
}
// Atrás da clareira e na frente dela, de longe para perto.
const BACK = [wave(253, 0.8, 1, 1, 3, 1.7, 12), wave(258, 1.2, 2.2, 1.4, 4, 2, 14)]
const FRONT = [wave(281, 1.6, 3.1, 3, 7, 1.7, 14), wave(291, 2.6, 4.4, 3, 8.4, 1.9, 15), wave(302, 2.8, 5.3, 4, 10, 2.1, 17, 0), wave(315, 2.4, 6.6, 4.5, 12, 2.4, 20, 0)]
const paint = (w: Wave, k: number) => ({ body: turf(w.h, w.tall, w.from, W + 4, w.step, w.deep, 2000 + k * 700), lit: glints(w.h, w.tall, w.from, W, Math.round(420 - k * 34), 2300 + k * 700, 0.42), y: w.y, high: w.high, deep: w.deep })
const [BACK_ROWS, FRONT_ROWS] = [BACK.map(paint), FRONT.map((w, k) => paint(w, k + 2))]

// Trilha pisada no capim, da estrada ao chão da roda, por onde os gatos vêm toda noite.
const PATH = 'M372 250.4C398 252 420 256.6 442 259.4C466 262 486 261 506 262L500 273C478 272 456 270.6 434 266.6C412 262.4 394 256.4 360 251Z'
// O capim que cerca a clareira: o de trás de pé na contraluz, o da frente por cima da borda, escuro contra a terra clara.
const rim = (from: number, to: number, n: number, h: number, seed: number) => samples(n).map((u, k) => {
  const a = from + (to - from) * u + pick(seed + k, -2, 2)
  const [x, y] = [CX + Math.cos((a * Math.PI) / 180) * RX * pick(seed + k + 50, 0.93, 1.04), CY + Math.sin((a * Math.PI) / 180) * RY * pick(seed + k + 80, 0.92, 1.06)]
  return [-0.8, -0.2, 0.4, 0.9].map((lean, j) => {
    const t = h * pick(seed + k * 5 + j + 100, 0.45, 1.15)
    return `M${num(x + lean * 1.4 - 0.5)} ${num(y)}Q${num(x + lean * t * 0.3)} ${num(y - t * 0.6)} ${num(x + lean * t * 0.6)} ${num(y - t)}Q${num(x + lean * t * 0.36 + 0.6)} ${num(y - t * 0.5)} ${num(x + lean * 1.4 + 0.5)} ${num(y)}Z`
  }).join('')
}).join('')
const RIM_BACK = rim(184, 356, 62, 4, 4000)
const RIM_FRONT = rim(4, 176, 58, 6.4, 4400)
// O capim amassado, deitado no sentido da dança; o miolo da roda, menos pisado, guarda uns tufos.
const TRODDEN = Array.from({ length: 150 }, (_, k) => {
  const a = noise(k + 4800) * 360
  const r = pick(k + 4960, 0.5, 0.96)
  const [x, y] = polar(1, a)
  return { light: noise(k + 5100) > 0.5, d: `M${num(CX + x * RX * r)} ${num(CY + y * RY * r)}q${num(-y * 3)} ${num(x * 0.5 - 0.3)} ${num(-y * pick(k + 5200, 3, 7))} ${num(x * 0.9)}` }
})
const trodden = (light: boolean) => TRODDEN.filter((t) => t.light === light).map((t) => t.d).join('')
const TRACK = blob([CX, CY], RX * 0.86, RY * 0.84, 5300, 0.12) + blob([CX, CY - 0.4], RX * 0.6, RY * 0.5, 5320, 0.2)
// Orvalho nas pontas do capim da frente.
const DEW = Array.from({ length: 54 }, (_, k): Pt => [6 + noise(k + 5400) * 670, 284 + noise(k + 5500) * 42]).filter(([x]) => x < 190 || x > 430)

/** O chão do campo, com o capim e a marca da roda. */
export function Ground({ s, dawn }: Scene) {
  const def = useDef()
  const light = dawn ? 0.6 : MOONLIGHT[s]
  // Tons por fileira: [ponta, corpo, pé]. Longe a névoa clareia; perto tudo cai para o escuro.
  const tones = dawn
    ? [['#A89C62', '#747248', '#5C6040'], ['#B0A058', '#6E7042', '#525A38'], ['#A8984E', '#5E6638', '#444E2E'], ['#988C48', '#525C32', '#3A4428'], ['#7E7A40', '#444E2C', '#2E3820'], ['#5E6434', '#343E24', '#222A18']]
    : [['#5A7084', '#2F4152', '#223140'], ['#587284', '#2A3D4C', '#1B2A36'], ['#587684', '#263B47', '#14222B'], ['#4E6C78', '#20343F', '#101B24'], ['#3F5A66', '#1A2C36', '#0B151D'], ['#2E4651', '#13222C', '#080F17']]
  const rows = (list: typeof BACK_ROWS, first: number) => list.map(({ body, lit }, k) => (
    <g key={k}>
      <path d={body} fill={def.url(`ground-row-${first + k}`)} />
      <path d={lit} fill="none" stroke={def.url('ground-shine')} strokeWidth={0.26 + (first + k) * 0.03} strokeLinecap="round" opacity={light * 0.8} />
    </g>
  ))
  return (
    <g>
      <defs>
        <linearGradient id={def.id('ground-base')} gradientUnits="userSpaceOnUse" x1="0" y1="248" x2="0" y2="330">
          <stop offset="0" stopColor={tones[0][1]} />
          <stop offset="1" stopColor={tones[5][2]} />
        </linearGradient>
        {[...BACK_ROWS, ...FRONT_ROWS].map(({ y, high, deep }, k) => (
          <linearGradient key={k} id={def.id(`ground-row-${k}`)} gradientUnits="userSpaceOnUse" x1="0" y1={y - high} x2="0" y2={y + deep - 2}>
            <stop offset="0" stopColor={tones[k][0]} />
            <stop offset={high / (high + deep)} stopColor={tones[k][1]} />
            <stop offset="1" stopColor={tones[k][2]} stopOpacity={0} />
          </linearGradient>
        ))}
        {/* O capim acende embaixo da lua e apaga para os lados. */}
        <radialGradient id={def.id('ground-shine')} gradientUnits="userSpaceOnUse" cx="556" cy="262" r="330" gradientTransform="translate(0 131) scale(1 .5)">
          <stop offset="0" stopColor={dawn ? '#FFE8A8' : '#DCE8F4'} />
          <stop offset=".4" stopColor={dawn ? '#E0C878' : '#93AEC4'} stopOpacity={0.8} />
          <stop offset="1" stopColor={dawn ? '#C0A860' : '#5E7C92'} stopOpacity={0.4} />
        </radialGradient>
        <radialGradient id={def.id('ground-pool')}>
          <stop offset="0" stopColor={dawn ? '#FFE0A8' : '#C6D6EC'} stopOpacity={0.34} />
          <stop offset=".5" stopColor={dawn ? '#FFE0A8' : '#A6BCDC'} stopOpacity={0.15} />
          <stop offset="1" stopColor={dawn ? '#FFE0A8' : '#A6BCDC'} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('ground-floor')} cx=".5" cy=".42">
          <stop offset="0" stopColor={dawn ? '#C8B080' : '#82848A'} />
          <stop offset=".72" stopColor={dawn ? '#A89468' : '#5F636C'} />
          <stop offset="1" stopColor={dawn ? '#7C7448' : '#36434C'} />
        </radialGradient>
        <linearGradient id={def.id('ground-path')} gradientUnits="userSpaceOnUse" x1="366" y1="0" x2="500" y2="0">
          <stop offset="0" stopColor={dawn ? '#A08C64' : '#4C5260'} />
          <stop offset="1" stopColor={dawn ? '#A89468' : '#5F636C'} />
        </linearGradient>
      </defs>
      <path d={BASE} fill={def.url('ground-base')} />
      {rows(BACK_ROWS, 0)}
      <path d={PATH} fill={def.url('ground-path')} opacity={0.75} />
      <path d={blob([CX, CY], RX * 1.03, RY * 1.05, 5600, 0.12)} fill={def.url('ground-floor')} />
      <path d={TRACK} fillRule="evenodd" fill={dawn ? '#DCC494' : '#A6A6A8'} opacity={0.22 + light * 0.16} />
      <path d={trodden(false)} fill="none" stroke={dawn ? '#6E6440' : '#2C3A48'} strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
      <path d={trodden(true)} fill="none" stroke={dawn ? '#F0DCAC' : '#C4C6CC'} strokeWidth={0.4} strokeLinecap="round" opacity={0.25 + light * 0.4} />
      <path d={RIM_BACK} fill={tones[1][1]} />
      <path d={RIM_BACK} fill={dawn ? '#E0C878' : '#9FB8CC'} opacity={light * 0.3} transform="translate(0.3 0)" />
      {/* A poça de luar em volta da roda. */}
      <ellipse cx="548" cy="268" rx="200" ry="40" fill={def.url('ground-pool')} opacity={light} />
      {rows(FRONT_ROWS.slice(0, 1), 2)}
      <path d={RIM_FRONT} fill={tones[2][2]} />
      {rows(FRONT_ROWS.slice(1), 3)}
      <path d={DEW.map(([x, y]) => `M${num(x)} ${num(y)}h.01`).join('')} stroke={dawn ? '#FFFBEA' : '#C4D8F0'} strokeWidth={0.8} strokeLinecap="round" opacity={dawn ? 0.8 : 0.2 + light * 0.4} />
    </g>
  )
}
