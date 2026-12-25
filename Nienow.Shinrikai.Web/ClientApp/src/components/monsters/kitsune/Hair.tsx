import { at, frame, noise, pt, useDef, type Pt } from '../../battle/art'
import { flow, framesOf, lock, wave } from '../YukiOnna'

const HAIR = '#ECE9F0'
const SHEEN = '#A9A2BE'
const DUR = '4.8s'

type Curl = { spine: (i: number) => Pt[]; w0: number; w1: number; tips: number; seed: number; fibers: number }

// Fios dentro de uma mecha: a mesma medida do lock (meia largura por altura), para acompanharem o contorno em cada quadro.
const fibersOf = (spine: Pt[], { w0, w1, seed, fibers }: Curl, tone: number) => Array.from({ length: fibers }, (_, k) => {
  const i = seed * 7 + k * 3 + tone * 101
  const side = -0.92 + (1.84 * (k + noise(i))) / fibers
  const p = (t: number): Pt => {
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    const half = (w0 + (w1 - w0) * Math.min(t, 1)) * (1 - 0.45 * Math.min(t, 1) ** 2)
    return [x + nx * half * side, y + ny * half * side]
  }
  const a = noise(i + 1) * 0.36
  const b = Math.min(1.06, a + 0.34 + noise(i + 2) * 0.5)
  return `M${pt(p(a))}Q${pt(p(a + (b - a) * 0.36))} ${pt(p((a + b) / 2))}T${pt(p(b))}`
}).join('')

const framed = (c: Curl) => framesOf(1, (i) => {
  const spine = c.spine(i)
  const shape = lock(spine, c.w0, c.w1, c.tips, c.seed)
  return { ...shape, dark: fibersOf(spine, c, 0), pale: fibersOf(spine, c, 1) }
})

// Cabelo das costas: a massa de trás, na sombra, e por cima dela quatro mechas que ondulam cada uma no seu tempo.
const BACK = framed({ spine: (i) => [[371, 64], [385, 102], [402 + 2 * wave(i, 1, 0.1), 174], [416 + 6 * wave(i, 1, 0.3), 246]], w0: 12, w1: 26, tips: 9, seed: 21, fibers: 12 })
const BACK_OVER = [
  framed({ spine: (i) => [[380, 66], [394, 104], [418 + 2 * wave(i, 1, 0.3), 176], [432 + 6 * wave(i, 1, 0.55), 232]], w0: 3, w1: 11, tips: 5, seed: 33, fibers: 7 }),
  framed({ spine: (i) => [[373, 66], [387, 106], [407 + 2 * wave(i, 1, 0.2), 184], [420 + 6 * wave(i, 1, 0.4), 250]], w0: 5, w1: 12, tips: 6, seed: 45, fibers: 8 }),
  framed({ spine: (i) => [[366, 70], [378, 110], [394 + 2 * wave(i, 1, 0.05), 180], [402 + 5 * wave(i, 1, 0.22), 240]], w0: 7, w1: 10, tips: 5, seed: 57, fibers: 7 }),
]
// As mechas da frente nascem por baixo da touca: com a raiz à mostra, pareciam tiras de papel coladas.
const NEAR = framed({ spine: (i) => [[371, 62], [381, 90], [373 + 2 * wave(i, 1, 0.5), 124], [370 + 4 * wave(i, 1, 0.7), 146]], w0: 3, w1: 5.5, tips: 4, seed: 3, fibers: 9 })
const FAR = framed({ spine: (i) => [[344, 61.2], [339, 84.7], [337 + 2 * wave(i, 1, 0.6), 114], [334 + 3 * wave(i, 1, 0.8), 136]], w0: 3, w1: 5.5, tips: 4, seed: 5, fibers: 8 })

export function HairDefs() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('nogi-hair')} gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="0" y2="262">
        <stop offset="0" stopColor="#FBFAFD" />
        <stop offset=".4" stopColor={HAIR} />
        <stop offset="1" stopColor="#B9B4D2" />
      </linearGradient>
      <linearGradient id={def.id('nogi-scalp')} gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="0" y2="102">
        <stop offset="0" stopColor="#FBFAFD" />
        <stop offset=".7" stopColor="#F5F3F8" />
        <stop offset="1" stopColor="#F2F0F6" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('nogi-hair-deep')} gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="0" y2="262">
        <stop offset="0" stopColor="#C9C4DA" />
        <stop offset="1" stopColor="#8E8AB4" />
      </linearGradient>
    </>
  )
}

function Curls({ frames, deep = false }: { frames: ReturnType<typeof framed>; deep?: boolean }) {
  const def = useDef()
  const loop = (key: 'outline' | 'dark' | 'pale' | 'wisps') => flow(frames.map((f) => f[key]), DUR)
  return (
    <g>
      <path d={frames[0].outline} fill={def.url(deep ? 'nogi-hair-deep' : 'nogi-hair')} stroke="#A7A1C0" strokeWidth={0.35}>{loop('outline')}</path>
      <path d={frames[0].dark} fill="none" stroke={deep ? '#6E6A96' : SHEEN} strokeWidth={0.5} strokeLinecap="round" opacity={0.6}>{loop('dark')}</path>
      <path d={frames[0].pale} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={deep ? 0.3 : 0.8}>{loop('pale')}</path>
      <path d={frames[0].wisps} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" opacity={0.8}>{loop('wisps')}</path>
    </g>
  )
}

/** Cabelo das costas, solto até a barra, com a massa de trás na sombra. */
export function BackHair() {
  return (
    <>
      <Curls frames={BACK} deep />
      {BACK_OVER.map((frames, k) => <Curls key={k} frames={frames} />)}
    </>
  )
}
export const NearLock = () => <Curls frames={NEAR} />
export const FarLock = () => <Curls frames={FAR} />

// Feixe entre duas curvas: fios que passam gradualmente da linha da testa para o contorno da cabeça.
const sheaf = (inner: Pt[], outer: Pt[], count: number, seed: number, from = 0, to = 1) => Array.from({ length: count }, (_, k) => {
  const f = (k + noise(seed + k)) / count
  const c = inner.map(([x, y], j): Pt => [x + (outer[j][0] - x) * f, y + (outer[j][1] - y) * f])
  const [a, b] = [from + noise(seed + k + 40) * 0.12, to - noise(seed + k + 80) * 0.2]
  return `M${pt(at(c, a))}Q${pt(at(c, a + (b - a) * 0.32))} ${pt(at(c, (a + b) / 2))}T${pt(at(c, b))}`
}).join('')
const LEFT: [Pt[], Pt[]] = [[[357, 63.3], [352, 64.7], [346, 68.6], [342.6, 77.1]], [[358, 52.4], [346, 53.2], [337.6, 61.2], [337, 79.1]]]
const RIGHT: [Pt[], Pt[]] = [[[359, 63], [366, 64.2], [373, 70], [376, 82.9]], [[360, 52.4], [375, 52.7], [386.4, 64.2], [387, 88.4]]]
// Da têmpora para a mecha de cá, com que estes fios balançam.
const TEMPLE: [Pt[], Pt[]] = [[[368, 68], [372, 76], [373, 90], [373.6, 112]], [[379, 62], [386, 72], [384, 92], [378.6, 114]]]
const TEMPLE_DARK = sheaf(...TEMPLE, 9, 5821)
const TEMPLE_PALE = sheaf(...TEMPLE, 9, 5841)
const CROWN = {
  dark: sheaf(...LEFT, 14, 5701) + sheaf(...RIGHT, 20, 5721),
  pale: sheaf(...LEFT, 12, 5741, 0.1, 0.9) + sheaf(...RIGHT, 18, 5761, 0.1, 0.9),
  // A argola de luz que corta os fios no alto da cabeça.
  ring: sheaf(...LEFT, 18, 5781, 0.34, 0.66) + sheaf(...RIGHT, 26, 5801, 0.3, 0.6),
}
const PARTING = 'M358.6 52.6C358.2 56 358 59.2 358.2 62.7'
// Touca: o contorno do alto da cabeça e a linha do cabelo na testa. Abaixo da têmpora ela some (nogi-scalp) sobre as mechas da
// frente, que nascem dela.
const SKULL = 'M337.8 78C336.6 75.4 335.4 72.6 335.6 69C337 58.4 345 52.9 356 52.5C370.4 51.8 381.8 58.6 385.4 71.6'
const HAIRLINE = 'C370.4 73 366.6 67.9 360 64.9L353.4 63.4C349 63.6 344.6 66 341.6 70'
const SCALP = `${SKULL}C388 81 386.4 92 382 100L378 98C376 90 373 85 371.4 79${HAIRLINE}C340 72.2 338.8 74.6 337.8 78Z`

/** Alto da cabeça: a touca e os fios por cima dela. */
export function CrownHair() {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round">
      <path d={SCALP} fill={def.url('nogi-scalp')} />
      <path d={`${SKULL}M371.4 79${HAIRLINE}`} stroke="#BDB6CC" strokeWidth={0.5} />
      <path d={CROWN.dark} stroke={SHEEN} strokeWidth={0.45} opacity={0.6} />
      <path d={CROWN.pale} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.8} />
      <path d={CROWN.ring} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.75} />
      <path d={PARTING} stroke="#8E88A8" strokeWidth={0.7} opacity={0.6} />
      <g className="nogitsune-hair">
        <path d={TEMPLE_DARK} stroke={SHEEN} strokeWidth={0.45} opacity={0.6} />
        <path d={TEMPLE_PALE} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.8} />
      </g>
    </g>
  )
}
