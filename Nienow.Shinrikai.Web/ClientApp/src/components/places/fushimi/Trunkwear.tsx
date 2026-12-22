import { add, blob, noise, num, polar, pt, samples, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { lens, lerp, line, onTrunk, poly, rand, smooth } from './branching'
import { merge } from './blades'
import { PALETTE, SNOW, speck, type Season } from './layout'

/** O que o tempo pôs na casca do cedro: cicatrizes de galho, a samambaia nokishinobu e o sol coado pelos ramos. */

// Cicatriz de galho caído: a fibra desvia em volta do olho, que a árvore vai fechando com um beiço de casca nova.
const SCARS = [{ deg: -22, y: 214, r: 11 }, { deg: 30, y: 338, r: 7 }, { deg: -44, y: 536, r: 6.5 }].map(({ deg, y, r }, i) => {
  const seed = 10800 + i * 40
  const c = onTrunk(deg, y)
  const squash = Math.cos((deg * Math.PI) / 180)
  const ring = (k: number, j: number) => blob(c, r * k * squash, r * k * 1.25, seed + j, 0.24)
  // Fibras: cada uma desce reta, abre à altura do olho e volta a fechar embaixo.
  const flow = [-1, 1].flatMap((side) => [1.25, 1.55, 1.85, 2.2].map((k, j) => smooth(samples(8).map((t): Pt => {
    const dy = (t - 0.5) * r * (6.5 - j * 0.5)
    const open = Math.exp(-((dy / (r * 1.5)) ** 2))
    return [c[0] + side * r * squash * lerp(0.35 + j * 0.42, k, open), c[1] + dy + noise(seed + j) * 3]
  }))))
  return {
    bed: ring(2.1, 1),
    lip: ring(1.42, 2),
    lipLit: smooth(samples(6).map((t) => add(c, [Math.cos((165 + t * 130) * Math.PI / 180) * r * 1.22 * squash, Math.sin((165 + t * 130) * Math.PI / 180) * r * 1.5]))),
    hole: ring(0.86, 3),
    deep: blob(add(c, [-r * 0.04, -r * 0.08]), r * 0.66 * squash, r * 0.86, seed + 4, 0.3),
    // O fundo do oco ainda pega um fio de luz embaixo.
    sill: smooth(samples(6).map((t) => add(c, [Math.cos((25 + t * 110) * Math.PI / 180) * r * 0.62 * squash, Math.sin((25 + t * 110) * Math.PI / 180) * r * 0.88]))),
    flow: flow.filter((_, j) => j % 2 === 0).join(''),
    flowLit: flow.filter((_, j) => j % 2).join(''),
  }
})

// Nokishinobu: fitas coriáceas em tufo, presas ao musgo dos sulcos; o avesso traz duas fileiras de soros.
const TUFTS = [{ deg: 8, y: 262 }, { deg: -50, y: 372 }, { deg: 46, y: 176 }, { deg: -14, y: 566 }].map(({ deg, y }, i) => {
  const seed = 10960 + i * 40
  const root = onTrunk(deg, y)
  const straps = Array.from({ length: 9 }, (_, k) => {
    const a = 22 + k * 17 + rand(-7, 7, seed + k)
    const len = rand(15, 25, seed + k + 10)
    const from = add(root, [(k - 4) * 1.1, rand(-2, 2, seed + k + 20)])
    const knee = add(from, polar(len * 0.5, a - (a < 90 ? 38 : -38)))
    const tip = add(knee, polar(len * 0.62, lerp(a, 90, 0.55)))
    const width = 1.5
    return {
      back: k % 3 === 0,
      blade: `M${pt(from)}Q${pt(add(knee, [-width, -width]))} ${pt(tip)}Q${pt(add(knee, [width, width]))} ${pt(from)}Z`,
      rib: `M${pt(from)}Q${pt(knee)} ${pt(tip)}`,
      sori: samples(4).slice(1).map((t) => speck([lerp(knee[0], tip[0], t * 0.8), lerp(knee[1], tip[1], t * 0.8)])).join(''),
    }
  })
  return {
    pad: Array.from({ length: 9 }, (_, k) => speck(add(root, [rand(-6, 6, seed + k + 30), rand(-4, 5, seed + k + 31.5)]))).join(''),
    straps,
    cap: lens(add(root, [-6, -3]), 12, 4, 1.4),
  }
})

// Sol coado: manchas alongadas pela altura, só na metade que olha para a luz.
const DAPPLES = Array.from({ length: 24 }, (_, k) => {
  const [deg, y] = [rand(-74, 4, 11100 + k), rand(150, 610, 11130 + k)]
  const [w, h] = [rand(5, 13, 11160 + k), rand(7, 20, 11190 + k)]
  return poly(samples(9).slice(1).map((t, j) => {
    const [a, r] = [t * 2 * Math.PI, rand(0.7, 1.15, 11220 + k * 11 + j)]
    return onTrunk(deg + Math.cos(a) * w * r, y + Math.sin(a) * h * r + Math.cos(a) * 3)
  }))
}).join('')
// Sombra das frondes no alto do tronco: ramos em pente, projetados para baixo e para a direita.
const FROND_SHADE = [[-62, 60], [-30, 96], [2, 52], [-50, 150]].map(([deg, y], k) => {
  const stalk = samples(7).map((t) => onTrunk(deg + 26 * t, y + 58 * t))
  return line(stalk) + stalk.slice(1).flatMap((p, j) => [-1, 1].map((side) => `M${pt(p)}l${num(side * rand(5, 9, 11400 + k * 9 + j) + 2)} ${num(10 - side * 2)}`)).join('')
}).join('')

export function Trunkwear({ s, bark }: { s: Season; bark: string }) {
  const light = PALETTE.light[s]
  const green = mix(PALETTE.moss[s], '#3C6636', 0.55)
  return (
    <g>
      <path d={FROND_SHADE} stroke="#120C18" strokeWidth="4.5" opacity="0.22" />
      {s < 3 && <path d={DAPPLES} fill={light} opacity="0.13" />}
      {SCARS.map(({ bed, lip, lipLit, hole, deep, sill, flow, flowLit }, k) => (
        <g key={k}>
          <path d={bed} fill={shade(bark, 0.62)} />
          <path d={flow} stroke={shade(bark, 0.28)} strokeWidth="1.1" />
          <path d={flowLit} stroke={mix(bark, light, 0.3)} strokeWidth="0.8" />
          <path d={lip} fill={shade(bark, 0.98)} stroke={shade(bark, 0.3)} strokeWidth="0.8" />
          <path d={lipLit} stroke={mix(bark, light, 0.5)} strokeWidth="1.3" />
          <path d={hole} fill={shade(bark, 0.42)} />
          <path d={deep} fill={shade(bark, 0.12)} />
          <path d={sill} stroke={mix(bark, light, 0.16)} strokeWidth="1" />
        </g>
      ))}
      {TUFTS.map(({ pad, straps, cap }, k) => {
        const [under, over] = [straps.filter((b) => b.back), straps.filter((b) => !b.back)]
        return (
          <g key={k}>
            <path d={pad} stroke={shade(PALETTE.moss[s], 0.55)} strokeWidth="5" />
            <path d={merge(straps, 'blade')} transform="translate(2 3)" fill="#120C18" opacity="0.4" />
            <path d={merge(under, 'blade')} fill={mix(green, '#C8B878', 0.3)} />
            <path d={merge(under, 'sori')} stroke="#9A6A2E" strokeWidth="1.3" />
            <path d={merge(over, 'blade')} fill={shade(green, 0.92)} stroke={shade(green, 0.5)} strokeWidth="0.5" />
            <path d={merge(over, 'rib')} stroke={mix(green, light, 0.45)} strokeWidth="0.55" />
            {s === 3 && <path d={cap} fill={SNOW} />}
          </g>
        )
      })}
    </g>
  )
}
