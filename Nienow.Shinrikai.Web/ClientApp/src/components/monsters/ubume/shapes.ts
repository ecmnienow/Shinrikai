import { add, noise, num, polar, pt, type Pt } from '../../battle/art'
import { lerp, p2, smooth } from '../nure/kin'

// Formas da carne: a linha macia, o rasgo irregular e o leque de sangue.
export const trace = (points: Pt[]) => `M${p2(points[0])}${smooth(points)}`

/** Rasgo irregular em volta de c: entalhes fundos aqui e ali, nunca um zigue-zague regular. */
export function rip(c: Pt, rx: number, ry: number, seed: number, jag = 0.3, count = 26) {
  const points = Array.from({ length: count }, (_, i): Pt => {
    const n = noise(seed + i * 1.7)
    const notch = n > 0.82 ? 1 + jag * 0.9 : 1
    const k = (1 - jag * 0.5 * noise(seed + i * 3.1 + 9)) * notch
    return add(c, [rx * k * Math.cos((i / count) * 2 * Math.PI), ry * k * Math.sin((i / count) * 2 * Math.PI)])
  })
  return `${trace([...points, points[0]])}Z`
}

/** Leque de sangue para um lado: fios que partem do ponto e gotas na ponta deles, de tamanhos desiguais. */
export function fan(count: number, from: number, to: number, reach: number, seed: number) {
  let [threads, drops] = ['', '']
  for (let i = 0; i < count; i++) {
    const a = lerp(from, to, (i + noise(seed + i)) / count)
    const r = reach * (0.35 + 0.8 * noise(seed + i + 30))
    // O fio sai reto e a ponta já cai com o peso.
    const [tip, mid] = [add(polar(r, a), [0, r * 0.26]), polar(r * 0.62, a + 12 * (noise(seed + i + 60) - 0.5))]
    threads += `M${pt(polar(r * 0.18, a))}Q${pt(mid)} ${pt(tip)}`
    const size = 0.5 + 1.5 * noise(seed + i + 90) ** 2
    const [dx, dy] = add(polar(r * 1.1, a), [0, r * 0.34])
    drops += `M${num(dx - size)} ${num(dy)}a${num(size)} ${num(size * 0.8)} ${num(a)} 1 1 ${num(size * 2)} 0a${num(size)} ${num(size * 0.8)} ${num(a)} 1 1 ${num(-size * 2)} 0Z`
  }
  return { threads, drops }
}
