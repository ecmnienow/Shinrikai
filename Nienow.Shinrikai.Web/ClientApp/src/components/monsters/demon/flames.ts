import type { Pt } from '../../battle/art'
import { lerp, p2, ramp, smooth } from '../body/kin'
import type { Ink } from './ink'
import { HUES, lit } from './look'
import { bareNape, type Neck } from './neck'
import type { Frame } from './skeleton'
import { rotate } from './space'

/*
 * Mechas em chama: saem da nuca, correm para trás da cabeça e viram a ponta para cima, como na referência de perfil. Cada uma
 * ondula e aponta para onde a cabeça estava há pouco. Só existem na queda, e pendem.
 */
type Flame = { u: number; v: number; long: number; wide: number; curl: number }
/** Da mais baixa à mais alta, que cobre a raiz das outras; a de curl negativo é a que se bifurca para baixo. */
const FLAMES: Flame[] = [
  { u: 0.42, v: 0.74, long: 46, wide: 15, curl: 0.4 },
  { u: 0.57, v: 0.66, long: 70, wide: 20, curl: 0.56 },
  { u: 0.72, v: 0.72, long: 58, wide: 14, curl: -0.24 },
  { u: 0.8, v: 0.62, long: 80, wide: 23, curl: 0.58 },
  { u: 0.96, v: 0.6, long: 70, wide: 22, curl: 0.72 },
]
export const FLAME_COUNT = FLAMES.length
/** Do focinho para a nuca e da garganta para a testa, com a cabeça em repouso. */
const BACK: Pt = [0.41, 0.91]
const CROWN: Pt = [0.91, -0.41]
const STEPS = 9

export function drawFlames(ink: Ink, neck: Neck, t: number, frames: Frame[], { ember, ash }: { ember: number; ash: number }) {
  // O desenho não as tem: só aparecem quando a cabeça cai e a nuca se descobre.
  const spread = bareNape(neck.slim)
  ink.show('neck.flames', spread > 0)
  if (!spread) return
  const limp = 0.85 * ramp(ash, 0.75, 1)
  // Direções da cabeça agora, há pouco e antes disso: a ponta segue a mais antiga.
  const past = frames.map(({ skull }) => [BACK, CROWN].map(([x, y]) => rotate(skull, [x, y, 0])))
  FLAMES.forEach(({ u, v, long, wide, curl }, i) => {
    const root = neck.on(u, v)
    const size = long * spread
    const spine = Array.from({ length: STEPS + 1 }, (_, k): Pt => {
      const s = k / STEPS
      const lag = s * 1.999
      const [now, then] = [past[Math.floor(lag)], past[Math.floor(lag) + 1]]
      const dir = (axis: number, c: number) => lerp(lerp(now[axis][c], then[axis][c], lag % 1), axis === 0 && c === 1 ? 1 : 0, limp)
      const wave = (1 - 0.5 * ash) * 0.1 * s * s * Math.sin(t * 2.3 - s * 3.2 + i * 1.3)
      const [along, up] = [s - 0.14 * s * s, curl * (-0.16 * s + s ** 2.3) + wave]
      return [root[0] + size * (dir(0, 0) * along + dir(1, 0) * up), root[1] + size * (dir(0, 1) * along + dir(1, 1) * up)]
    })
    // Beirada a uma fração k da meia largura: positivo é o lado da testa.
    const edge = (k: number, from = 0) => spine.slice(from).map(([x, y], j): Pt => {
      const n = from + j
      const [a, b] = [spine[Math.max(0, n - 1)], spine[Math.min(STEPS, n + 1)]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const s = n / STEPS
      const half = 0.5 * wide * spread * (1 - s) ** 0.74 * (0.62 + 0.75 * Math.sin(Math.PI * Math.min(1, s * 1.35)))
      return [x + ((b[1] - a[1]) / len) * half * k, y - ((b[0] - a[0]) / len) * half * k]
    })
    const shape = (top: number, low: number, from: number) => {
      const [upper, under] = [edge(top, from), edge(low, from).reverse()]
      return `M${p2(upper[0])}${smooth(upper)}${smooth(under)}Z`
    }
    ink.d(`flame.${i}`, shape(1, -1, 0))
    ink.d(`flame.${i}.face`, shape(0.6, -0.15, 1))
    ink.tint(`flame.${i}.face`, lit(HUES.scale(150), [0.2, -0.3, 0.93], ember, ash))
    // O fio de luz para antes da ponta: até o fim, ela viraria um espinho claro.
    const glint = edge(0.84, 3).slice(0, 5)
    ink.fade(`flame.${i}.glint`, 0.9 - 0.8 * ash)
    ink.d(`flame.${i}.glint`, `M${p2(glint[0])}${smooth(glint)}`)
  })
}
