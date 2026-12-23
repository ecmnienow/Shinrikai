import { noise, num, samples } from '../../battle/art'
import { pick } from './layout'

/*
 * O chão em volta do corpo caído: a sombra que ele faz, os torrões e o capim que sobe na frente, em touceiras desiguais com
 * vãos. O corpo é recortado na linha do chão (joro-ground), e sem isto ele pareceria serrado a régua.
 */
const [LEFT, RIGHT, LINE] = [168, 600, 302]
const CLUMPS = samples(30).map((u, k) => ({ x: LEFT + u * (RIGHT - LEFT) + pick(k + 700, -7, 7), y: LINE + pick(k + 740, -0.4, 2.6), tall: pick(k + 780, 2.4, 8.6), blades: 2 + Math.floor(noise(k + 820) * 6) }))
const blades = (keep: (k: number) => boolean) => CLUMPS.flatMap(({ x, y, tall, blades: n }, k) => (keep(k) ? Array.from({ length: n }, (_, j) => {
  const [root, lean] = [x + (j - n / 2) * 1.3, (noise(k * 9 + j + 860) - 0.5) * 9]
  const h = tall * pick(k * 9 + j + 900, 0.4, 1)
  return `M${num(root)} ${num(y)}q${num(lean * 0.2)} ${num(-h * 0.7)} ${num(lean)} ${num(-h)}`
}) : [])).join('')
const [SHADED, SUNLIT] = [blades((k) => k % 3 !== 0), blades((k) => k % 3 === 0)]
const CLODS = samples(38).map((u, k) => {
  const [x, y, w] = [LEFT + u * (RIGHT - LEFT) + pick(k + 940, -6, 6), LINE + pick(k + 980, 0, 2), pick(k + 1020, 2, 8)]
  return `M${num(x - w)} ${num(y)}Q${num(x - w * 0.5)} ${num(y - w * 0.36)} ${num(x)} ${num(y - w * 0.28)}Q${num(x + w * 0.6)} ${num(y - w * 0.3 * noise(k + 1060))} ${num(x + w)} ${num(y)}Z`
}).join('')

export const Settle = () => (
  <g strokeLinecap="round" fill="none" className="joren-dawn">
    <radialGradient id="joren-settle">
      <stop offset="0" stopColor="#0C0808" stopOpacity={0.8} />
      <stop offset=".7" stopColor="#0C0808" stopOpacity={0.45} />
      <stop offset="1" stopColor="#0C0808" stopOpacity={0} />
    </radialGradient>
    <ellipse cx={(LEFT + RIGHT) / 2} cy={LINE + 1} rx={(RIGHT - LEFT) / 2 + 14} ry="4.6" fill="url(#joren-settle)" />
    <path d={CLODS} fill="#33271F" />
    <path d={SHADED} stroke="#3A3722" strokeWidth={0.75} />
    <path d={SUNLIT} stroke="#8F7E4C" strokeWidth={0.55} />
  </g>
)
