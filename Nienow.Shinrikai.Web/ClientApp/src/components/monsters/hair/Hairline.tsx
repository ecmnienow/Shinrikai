import { noise, type Pt } from '../../battle/art'
import { line, p2, smooth } from '../body/kin'
import { brush, swell } from '../face/pen'
import { curve } from './mass'

const FACE_CENTER: Pt = [104, 118]
/** Raiz na testa, pela linha p do cabelo: a sombra que ele deita na pele e fios curtos e desiguais que quebram a borda. */
export function Hairline({ p, hair, skin, seed }: { p: Pt[]; hair: string; skin: string; seed: number }) {
  const on = curve(p)
  /** Ponto a d unidades da linha, para dentro do rosto. */
  const into = (t: number, d: number, slide = 0): Pt => {
    const [x, y] = on(t + slide)
    const [dx, dy] = [FACE_CENTER[0] - x, FACE_CENTER[1] - y]
    const reach = d / Math.hypot(dx, dy)
    return [x + dx * reach, y + dy * reach]
  }
  const band = (d: number) => {
    const inner = Array.from({ length: 16 }, (_, k) => into(k / 15, (d + 4) * (0.8 + 0.2 * Math.sin(k * 1.7)) * Math.sin(Math.PI * (0.06 + (0.88 * k) / 15)) ** 0.5 - 4)).reverse()
    return `${line(Array.from({ length: 16 }, (_, k) => into(k / 15, -4)))}L${p2(inner[0])}${smooth(inner)}Z`
  }
  const down = Array.from({ length: 46 }, (_, i) => {
    const r = (k: number) => noise(seed * 9.1 + i * 7 + k)
    const t = 0.02 + (0.96 * (i + r(1))) / 46
    const lean = (t < 0.44 ? -1 : 1) * (0.08 + 0.1 * r(2))
    const d = 0.5 + 2.2 * r(3) ** 2
    return brush([into(t, -2), into(t, d * 0.7, lean * 0.45), into(t, d, lean)], swell(0.3 + 0.36 * r(4)))
  }).join('')
  return (
    <g>
      {[9, 6.5, 4.4, 2.6, 1.2].map((d) => <path key={d} d={band(d)} fill={skin} opacity={0.12} />)}
      <path d={down} fill={hair} opacity={0.5} />
    </g>
  )
}
