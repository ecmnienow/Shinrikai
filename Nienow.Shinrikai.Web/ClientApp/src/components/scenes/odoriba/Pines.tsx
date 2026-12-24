import { add, at, frame, noise, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import { lump, pick, poly } from '../inari/HillsShape'
import { MOONLIGHT, type Scene } from './stage'

/*
 * O matsunamiki, a fileira de pinheiros-negros (kuromatsu) do Tōkaidō. Nenhum é igual ao outro: o vento e a idade
 * entortaram cada tronco para um lado, e a copa são patamares de agulhas nas pontas dos galhos, com o alto aceso pela lua,
 * a barriga escura e galhos secos embaixo, onde a luz não chega.
 *
 * Tronco: base x, altura e as curvas (desvio a 1/3, a 2/3 e na ponta, em alturas). Galho: onde sai do tronco (0 a 1),
 * alcance para o lado, subida e meia largura do patamar de agulhas; sem patamar, é galho seco.
 */
type Branch = [from: number, reach: number, rise: number, pad?: number]
type Pine = { x: number; h: number; bend: [number, number, number]; r: number; branches: Branch[] }
const GROVE: Pine[] = [
  // O primeiro é o poleiro da coruja: o patamar do alto fica logo abaixo de (340, 184).
  { x: 330, h: 51, bend: [0.12, -0.04, 0.16], r: 2.9, branches: [[1, 1, 1, 12], [0.82, -14, 3, 9], [0.7, 15, 1, 9.5], [0.56, -11, -1, 7], [0.42, 9, 2], [0.36, -7, -1]] },
  { x: 372, h: 40, bend: [-0.16, -0.02, -0.3], r: 2.4, branches: [[1, -2, 1, 11], [0.8, 12, 2, 8.5], [0.66, -14, -1, 8], [0.48, 9, 0, 6], [0.38, -6, 2]] },
  { x: 418, h: 66, bend: [0.1, 0.24, 0.12], r: 3.3, branches: [[1, -1, 2, 13], [0.88, 15, 2, 9.5], [0.78, -16, 0, 10], [0.62, 19, -2, 10.5], [0.54, -9, -1, 6.5], [0.4, 10, 1], [0.34, -8, 3]] },
  { x: 474, h: 46, bend: [-0.2, -0.34, -0.2], r: 2.6, branches: [[1, 2, 1, 11], [0.8, -15, 1, 9.5], [0.68, 14, 0, 8.5], [0.5, -9, -2, 6], [0.4, 8, 2]] },
  { x: 520, h: 60, bend: [0.16, 0.06, 0.2], r: 3, branches: [[1, 1, 2, 12], [0.86, -15, 1, 9.5], [0.76, 15, 0, 9.5], [0.6, -17, -2, 9], [0.5, 9, -1, 6], [0.36, -7, 2]] },
  { x: 574, h: 80, bend: [-0.1, 0.1, -0.02], r: 3.8, branches: [[1, 0, 2, 13], [0.9, 15, 2, 10], [0.84, -17, 1, 11], [0.7, 20, -1, 11.5], [0.6, -19, -2, 10], [0.48, 11, -1, 6.5], [0.42, -9, 3], [0.33, 8, 2]] },
  { x: 628, h: 62, bend: [0.18, 0.3, 0.16], r: 3.1, branches: [[1, -2, 1, 12], [0.86, 15, 1, 9.5], [0.74, -14, 0, 9], [0.6, 13, -2, 8], [0.42, -8, 2]] },
  { x: 670, h: 96, bend: [-0.06, -0.16, -0.12], r: 4.4, branches: [[1, 1, 2, 15], [0.92, -17, 2, 12], [0.86, 14, 1, 11], [0.74, -24, -1, 13], [0.66, 16, -1, 11], [0.54, -20, -3, 10], [0.44, -10, 3], [0.36, 8, 1]] },
]
const trunk = ({ x, h, bend: [a, b, c] }: Pine): Pt[] => [[x, 242], [x + a * h, 242 - h * 0.34], [x + b * h, 242 - h * 0.68], [x + c * h, 242 - h]]

/** Tufos de agulhas em leque ao redor de c, de comprimento r, entre os ângulos a0 e a1. */
const needles = (c: Pt, r: number, a0: number, a1: number, n: number, seed: number) => samples(n - 1).map((u, k) => {
  const tip = polar(r * pick(seed + k, 0.7, 1.15), a0 + (a1 - a0) * u + pick(seed + k + 9, -8, 8))
  return `M${pt(c)}l${num(tip[0])} ${num(tip[1])}`
}).join('')

const grow = (pine: Pine, i: number) => {
  const axis = trunk(pine)
  const radius = (t: number) => pine.r * (1 - 0.72 * t) * (t < 0.08 ? 1.5 - t * 6 : 1)
  const side = (dir: number) => samples(14).map((t): Pt => {
    const { nx, ny } = frame(axis, t)
    // A casca grossa deixa a beira do tronco irregular.
    const w = radius(t) * pick(i * 90 + Math.round(t * 14) + dir * 20, 0.86, 1.14)
    return add(at(axis, t), [nx * w * dir, ny * w * dir])
  })
  const bark = samples(9).slice(1).map((t, k) => {
    const [x, y] = at(axis, t * 0.9)
    const w = radius(t * 0.9)
    return `M${num(x - w * 0.7)} ${num(y)}q${num(w * 0.6)} ${num(1 + noise(k + i * 7))} ${num(w * 1.1)} ${num(-0.6)}M${num(x + w * 0.1)} ${num(y - 1.4)}l${num(w * 0.2)} ${num(2.2)}`
  }).join('')
  const limbs = pine.branches.map(([from, reach, rise, pad], k) => {
    const root = at(axis, from * 0.98)
    const tip = add(root, [reach, -rise])
    // Galho de pinheiro velho: sobe, quebra e se deita; o seco termina em forquilha.
    const mid = add(root, [reach * 0.45, -rise - 2.4 - Math.abs(reach) * 0.05])
    const fork = pad ? '' : `M${pt(add(mid, [reach * 0.1, 0.4]))}l${num(reach * 0.3)} ${num(-2.6 - noise(k + i) * 2)}M${pt(tip)}l${num(reach * 0.24)} 1.6`
    return { pad, tip, seed: i * 200 + k * 23, wood: Math.abs(reach) > 3 ? `M${pt(root)}Q${pt(mid)} ${pt(tip)}${fork}` : '' }
  })
  const pads = limbs.flatMap(({ pad, tip, seed }) => pad ? [{ at: add(tip, [0, -pad * 0.12]), w: pad, seed }] : [])
  // Cada patamar: a base chata e escura, a corcova de folhagem em cima e os tufos que espetam a borda.
  const clumps = pads.flatMap(({ at: c, w, seed }) => samples(Math.round(w * 0.55)).map((u, k) => {
    const a = u * 2 - 1
    return { c: add(c, [a * w * 0.86, -(1 - a * a) * w * 0.26 + pick(seed + k, -0.13, 0.12) * w]), a, w: w * pick(seed + k + 6, 0.75, 1.25), seed: seed + k * 11 }
  }))
  return {
    trunk: poly([...side(-1), ...side(1).reverse()]), bark, rim: `M${side(1).map(pt).join('L')}`,
    wood: limbs.map((l) => l.wood).join(''),
    belly: pads.map(({ at: c, w, seed }) => lump(c[0], c[1] + w * 0.06, w * 1.02, w * 0.24, seed, 0.35)).join(''),
    mass: clumps.map(({ c, w, seed }) => lump(c[0], c[1] + w * 0.05, w * 0.26, w * 0.17, seed + 3, 0.6)).join(''),
    crown: clumps.filter(({ a }) => a > -0.85).map(({ c, w, seed }) => lump(c[0] + w * 0.05, c[1] - w * 0.02, w * 0.15, w * 0.085, seed + 5, 0.6)).join(''),
    dark: clumps.map(({ c, a, w, seed }) => needles(c, w * 0.27, -172 + a * 30, -8 + a * 30, 8, seed)).join('') + pads.map(({ at: c, w, seed }) => samples(4).map((u, k) => needles(add(c, [(u - 0.5) * w * 1.6, w * 0.2]), w * 0.17, 20, 160, 4, seed + k * 5)).join('')).join(''),
    lit: clumps.filter(({ a, seed }) => a > -0.7 && noise(seed + 2) > 0.16).map(({ c, w, seed }) => needles(add(c, [w * 0.03, -w * 0.03]), w * 0.22, -140, -12, 5, seed + 31)).join(''),
  }
}
// Os três primeiros ficam atrás da gata: mais apagados, para ela se soltar do fundo.
const TREES = GROVE.map(grow)
const [CALM, BRIGHT] = [TREES.slice(0, 3), TREES.slice(3)]
type Part = keyof (typeof TREES)[number]

/**
 * A sombra de cada pinheiro ao luar: a lua está atrás deles, então ela vem para cá, por cima da estrada e do capim, e abre
 * para os lados a partir da vertical da lua.
 */
const SHADOWS = GROVE.map(({ x, h, r }) => {
  const lean = (x - 548) * 0.3 * (h / 60)
  const end: Pt = [x + lean, 242 + h * 0.5]
  return `M${num(x - r)} 241L${pt([end[0] - 1, end[1]])}h2.4L${num(x + r)} 241Z`
}).join('')

export function PineShadows({ s, dawn }: Scene) {
  const def = useDef()
  return (
    <g opacity={dawn ? 0.3 : 0.8 * MOONLIGHT[s]}>
      <defs>
        <linearGradient id={def.id('pine-shadow')} gradientUnits="userSpaceOnUse" x1="0" y1="240" x2="0" y2="292">
          <stop offset="0" stopColor="#080E18" stopOpacity={0.66} />
          <stop offset=".5" stopColor="#080E18" stopOpacity={0.4} />
          <stop offset="1" stopColor="#080E18" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={SHADOWS} fill={def.url('pine-shadow')} />
    </g>
  )
}

export function Pines({ s, dawn }: Scene) {
  const def = useDef()
  const stand = (trees: typeof TREES, tones: string[], shine: number) => {
    const all = (part: Part) => trees.map((t) => t[part]).join('')
    const [belly, mass, crown, lit, wood, bark] = tones
    return (
      <g fill="none" strokeLinecap="round">
        <path d={all('wood')} stroke={wood} strokeWidth={1.1} strokeLinejoin="round" />
        <path d={all('trunk')} fill={wood} />
        <path d={all('bark')} stroke={bark} strokeWidth={0.4} opacity={0.5} />
        <path d={all('rim')} stroke={def.url('pine-rim')} strokeWidth={0.6} opacity={shine} />
        <path d={all('dark')} stroke={belly} strokeWidth={0.5} />
        <path d={all('belly')} fill={belly} />
        <path d={all('mass')} fill={mass} />
        <path d={all('crown')} fill={crown} opacity={0.8} />
        <path d={all('lit')} stroke={lit} strokeWidth={0.36} opacity={shine} />
      </g>
    )
  }
  const shine = dawn ? 0.75 : 0.3 + 0.6 * MOONLIGHT[s]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('pine-rim')} gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="242">
          <stop offset="0" stopColor={dawn ? '#FFC8A0' : '#AFC0E6'} />
          <stop offset="1" stopColor={dawn ? '#B08868' : '#4A587C'} />
        </linearGradient>
      </defs>
      {stand(CALM, dawn ? ['#2A3426', '#3E4A30', '#5C6238', '#A89458', '#3A2E28', '#7A5E48'] : ['#0C1524', '#15233A', '#1F3350', '#4C6890', '#0F1522', '#3A4660'], shine * 0.62)}
      {stand(BRIGHT, dawn ? ['#1E2A1E', '#33422A', '#56602F', '#C0A860', '#30241E', '#7A5E48'] : ['#08101A', '#10202E', '#1C3644', '#86A8C4', '#0B0F18', '#46526E'], shine)}
    </g>
  )
}
