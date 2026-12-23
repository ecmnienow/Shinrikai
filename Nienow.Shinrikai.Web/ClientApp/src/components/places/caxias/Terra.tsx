import { memo } from 'react'
import { useDef, type Pt } from '../../battle/art'
import { araucaria, type Habit, type Pine } from './araucaria'
import { bandstand, church, house, lamp, stones, tower } from './built'
import { Batch, disc, fill, line, pick, poly, puff, rng, smooth, stroke, tint, type Ink } from './draw'
import { bareTree, bush, foliage, type Leaves } from './flora'
import { Inks } from './Inks'
import { FROST, g3, H, HAZE, HORIZON, HOUSES, LAMPS, px, roadEdge, W, type Season } from './layout'
import { GroundDetail } from './near/GroundDetail'
import { BandstandDetails, ChurchDetails, HouseDetails, Yard } from './yard/Yard'

/** A terra, que não se mexe: morros, pinheiral, construções, gramado, rua, muro e sebes. */
const LEAVES = {
  euca: [['#173A2A', '#2A5A34', '#4C8A40', '#8ABA54', '#DCE67A'], ['#143526', '#24522F', '#3F7A38', '#79A845', '#CFD96C'], ['#1C3626', '#33522E', '#5A7438', '#93A048', '#D8CE72'], ['#1E3A30', '#34584A', '#5C7F62', '#93AC84', '#CFDCB8']],
  // Ipê-amarelo: em flor na primavera, ainda sem folha; nu na geada.
  ipe: [['#7A5A12', '#B98A14', '#E6B81E', '#F8D63C', '#FFF29A'], ['#1D4A34', '#2F6A40', '#558F4A', '#93BD5A', '#DBE484'], ['#3E4A1E', '#66702A', '#98963A', '#C6B850', '#EBDC84'], null],
  // Plátano: dourado e ferrugem no outono, nu na geada.
  plane: [['#2C5A30', '#4A803A', '#7DAE48', '#B4D05E', '#ECF29A'], ['#0F2F25', '#1B4A30', '#356B38', '#6A9A45', '#B5C75D'], ['#5A2A14', '#93471A', '#CB7420', '#EDA832', '#FFE07A'], null],
  red: [['#5A1E34', '#8A3A54', '#C06A88', '#EBA6BE', '#FFE2EC'], ['#2F0F16', '#4E1C26', '#7C2D35', '#B04C45', '#E58A62'], ['#3A1012', '#6A1C1C', '#A8302A', '#DA5A34', '#F6A25A'], null],
  hedge: [['#183C22', '#2A5C2E', '#4C8438', '#8AB64A', '#D6E27A'], ['#12321F', '#1F4D2A', '#3A7034', '#73A043', '#C3D468'], ['#1E3520', '#36502A', '#5C7036', '#94984A', '#D2C878'], ['#1E3A30', '#3A5A48', '#6C8A74', '#AFC2B4', '#EEF4F2']],
  gold: [['#5A6A1C', '#8E9A26', '#C4C83A', '#ECE65C', '#FFFBA0'], ['#4D5A1C', '#7F8A26', '#B5B233', '#E0D451', '#FFF08A'], ['#5E4A18', '#947020', '#C89A2C', '#EAC24A', '#FFE88A'], ['#4E5434', '#7E8058', '#B2B288', '#D8DAC0', '#F6F8EE']],
} satisfies Record<string, (string[] | null)[]>
const leaves = (kind: keyof typeof LEAVES, s: Season) => LEAVES[kind][s] as Leaves | null

const SLOPES = [['#9CC4D2', '#82B2B2', '#5E9A7C'], ['#8FB4D0', '#7AA5B8', '#5F8F86'], ['#C2B4B0', '#A89E92', '#8C8A5E'], ['#AFC4D8', '#93AEC2', '#74908E']]
const WOODS = [['#4F8A62', '#7FB46E', '#6BA35C'], ['#3A6B52', '#6C9C62', '#5A8A80'], ['#6E6C3A', '#B88A3E', '#7A8258'], ['#4A6A62', '#8CA69C', '#6E8C8A']]
/** Morros azulados e a mata do de trás, em massas. */
const hills = (s: Season): Ink[] => {
  const ridge = (h: number, amp: number, seed: number) => {
    const r = rng(seed)
    const [a, b, c] = [r(6), r(6), r(6)]
    return Array.from({ length: 54 }, (_, i): Pt => [i * 25 - 20, HORIZON - h - amp * (0.5 * Math.sin(i * 0.17 + a) + 0.3 * Math.sin(i * 0.41 + b) + 0.12 * Math.sin(i * 1.1 + c))])
  }
  const under = (pts: Pt[]) => `${smooth(pts)}L1310 430L-20 430Z`
  const [near, r] = [ridge(6, 20, 15), rng(70)]
  return [
    fill(under(ridge(44, 26, 3)), SLOPES[s][0]), fill(under(ridge(26, 22, 8)), SLOPES[s][1]), fill(under(near), SLOPES[s][2]),
    ...Array.from({ length: 150 }, () => {
      const [x, y] = pick(r, near)
      const [a, b, z] = [x + r(-12, 12), y + r(0, 62), r(8, 17)]
      const [dark, light, far] = WOODS[s]
      const t = (b - y) / 62
      return [fill(puff(r, a, b, z, z * 0.7, 9), tint(far, dark, t)), fill(puff(r, a - z * 0.2, b - z * 0.24, z * 0.7, z * 0.42, 8), tint(tint(light, SLOPES[s][1], 0.5), light, t), 0.85)]
    }).flat(),
  ]
}

const pine = (seed: number, x: number, z: number, h: number, w: number, s: Season, opt: Pine) =>
  araucaria(rng(seed), [g3(x, z)[0], g3(x, Math.min(z, 50))[1]], h * px(z), w * px(z), { mist: HAZE[s], cones: s === 2, ...opt })
// Copas do fundo, repetidas por <use>: hábito, altura, copa e semente de cada variante; e variante, x, base e escala das cópias.
const FAR: [Habit, number, number, number, number][] = [['cup', 262, 196, 21, 0.34], ['tiers', 286, 164, 22, 0.32], ['old', 274, 178, 25, 0.33]]
const FAR_COPIES = [[2, 838, 353, 0.92], [0, 996, 353, 0.86], [1, 1150, 354, 1.04], [1, 736, 352, 0.86], [0, 1262, 354, 1]]
const TINY: [Habit, number, number, number][] = [['cup', 100, 74, 24], ['young', 84, 40, 34], ['dome', 96, 62, 44]]
const TINY_COPIES = Array.from({ length: 13 }, (_, i) => [420 + i * 72 + ((i * 37) % 44) - 22, 352 + ((i * 53) % 15) - 7, 0.78 + ((i * 29) % 40) / 100])

const grove = (s: Season): Ink[] => [
  ...pine(27, 20.4, 60, 17.4, 11.6, s, { habit: 'tiers', haze: 0.13, lean: -5 }), ...pine(26, 25.4, 57, 13.6, 15.4, s, { habit: 'cup', haze: 0.1, lean: 7 }),
  ...pine(28, 31.2, 54, 16.4, 12, s, { habit: 'old', haze: 0.07, lean: -9 }), ...pine(31, 14.4, 49, 10.6, 5.8, s, { habit: 'young', haze: 0.04 }),
]
const park = (s: Season): Ink[] => {
  const r = rng(140)
  const trunk = (x: number, y: number, b: number) => stroke(`M${x} 340Q${x - 4} ${y + b * 0.4} ${x + 3} ${y}`, '#4A382E', 8)
  const [ipe, plane] = [leaves('ipe', s), leaves('plane', s)]
  return [
    ...[[206, 246, 92, 92], [116, 236, 92, 104]].flatMap(([x, y, a, b]) => [trunk(x, y, b), ...foliage(r, [x, y], a, b, leaves('euca', s)!, { n: 22, leaf: 4.4, dense: 1.6 })]),
    ...(ipe ? [trunk(300, 250, 60), ...foliage(r, [298, 252], 60, 62, ipe, { n: 19, leaf: 3.8, dense: 1.5 })] : bareTree([300, 352], 52, 5)),
    ...(plane ? foliage(r, [662, 226], 56, 58, plane, { n: 19, leaf: 3.8, dense: 1.5 }) : bareTree([664, 352], 60, 23)),
  ]
}

const LAWN = {
  tufts: [['#A6CC52', '#84B446', '#C9DE66', '#5E963A', '#E2EC8A', '#6FA540'], ['#8FB646', '#6F9D3A', '#B3CB58', '#4D7F31', '#D3DA74', '#5C8F36'], ['#B2AE4C', '#92983C', '#D0C05C', '#6E7C32', '#E6D27C', '#838A3A'], ['#B4B27C', '#969A5E', '#E6EDEE', '#7E8850', '#C6BC8A', '#A6A26C']],
  tones: [['#C9DE6C', '#6EAA40', '#DCE884', '#58963A', '#AED056'], ['#B9CC5C', '#5D9434', '#D0D472', '#4A8231', '#9DBB48'], ['#D2C062', '#8E9438', '#E2CE78', '#727E34', '#BCAE4C'], ['#C8CFB4', '#929A5C', '#D6DCCB', '#A8AC74', '#C4B886']],
  // Miúdas do gramado: trevo e margarida; no outono, folhas caídas; no inverno, nada.
  specks: [['#FFFDF2', '#F7E06A', '#F3B8D8', '#FFFDF2'], ['#FFFDF2', '#FFFDF2', '#F7E06A', '#F3D9EE'], ['#D8742A', '#EDB23C', '#A8442A', '#C98A34'], []],
  count: [760, 420, 620, 0],
  shade: ['#2A6A38', '#1F5230', '#4A5A2A', '#8FA6B4'],
}
// Sombra da mata de fora do quadro, à esquerda: z, começo e fim em x e meia largura.
const SHADOWS = [[40, -24, 1, 2.6], [31.5, -19, 0.5, 2], [23.5, -14, 1.6, 1.5], [16.4, -10, 1.2, 0.8]]
const lawn = (s: Season, url: (name: string) => string): Ink[] => {
  const r = rng(5)
  const [tone, tufts, specks, shade, rime] = [new Batch(), new Batch(), new Batch(), new Batch(), new Batch()]
  for (let i = 0; i < 260; i++) {
    const z = 9 + r() ** 1.3 * 38
    tone.add(pick(r, LAWN.tones[s]), puff(r, ...g3(r(-0.62, 0.4) * z, z), px(z) * r(0.3, 1.5), px(z) * r(0.03, 0.12), 9, 0.3))
  }
  for (let i = 0; i < 5200; i++) {
    const z = 9 + r() ** 1.5 * 40
    const [x, y] = g3(r(-0.62, 0.64) * z, z)
    tufts.add(pick(r, LAWN.tufts[s]), line([[x, y], [x + r(-0.03, 0.05) * px(z), y - r(0.03, 0.1) * px(z)]]))
  }
  for (let i = 0; i < LAWN.count[s]; i++) {
    const z = 9.5 + r() ** 1.4 * 24
    specks.add(pick(r, LAWN.specks[s]), disc(g3(r(-0.5, 0.2) * z + Math.sin(i * 0.7) * 1.2, z), px(z) * (s === 2 ? 0.045 : 0.014), px(z) * 0.014))
  }
  // Manchas miúdas com furos de sol. Na geada, é nelas que o capim continua branco.
  for (const [z0, x0, x1, w] of SHADOWS) for (let i = 0; i < 420; i++) {
    const t = r() ** 0.8
    const z = z0 + r(-1, 1) * w * (0.35 + 0.65 * Math.sin(t * 9 + z0) ** 2)
    const k = px(z) * (1.1 - t * 0.55)
    const x = x0 + (x1 - x0) * t + (z - z0) * 0.8
    shade.add(LAWN.shade[s], puff(r, ...g3(x, z), k * r(0.12, 0.5), k * r(0.02, 0.07), 7, 0.4))
    if (s === 3) for (let j = 0; j < 3; j++) {
      const [a, b] = g3(x + r(-0.6, 0.6), z + r(-0.7, 0.7))
      rime.add(FROST[j % 2], line([[a, b], [a + r(-0.05, 0.05) * k, b - r(0.03, 0.09) * k]]))
    }
  }
  const crest = line(Array.from({ length: 40 }, (_, i) => g3(-34 + i * 1.8, 52)))
  return [fill(`${crest}L1310 740L-20 740Z`, url('cx-lawn')), ...tone.fills(s === 3 ? 0.5 : 0.3), ...tufts.strokes(1.1, 0.62), ...specks.fills(), ...shade.fills(s === 3 ? 0.36 : 0.5), ...rime.strokes(1.1, 0.7)]
}

const PAVING = [['#C2B8A8', '#A89F94', '#988F87', '#89817B'], ['#C2B8A8', '#A89F94', '#988F87', '#89817B'], ['#C0AE98', '#A6978A', '#94867C', '#847770'], ['#B9B8B4', '#A6A29C', '#97928C', '#88837E']]
/** Rua de paralelepípedo; as fiadas de perto e a guia são de near/paving.ts. */
const street = (s: Season): Ink[] => {
  const r = rng(31)
  const [cobbles, shade] = [new Batch(), new Batch()]
  const row = (i: number) => (i / 168) ** 1.1
  for (let i = 0; i < 168; i++) for (let j = 0; j < 9; j++) {
    const [u, k] = [-1.08 + j * 0.235 + (i % 2) * 0.08, r()]
    cobbles.add(PAVING[s][k > 0.86 ? 0 : k > 0.5 ? 1 : k > 0.2 ? 2 : 3], poly([roadEdge(row(i), u + r(0, 0.02)), roadEdge(row(i), u + 0.205), roadEdge(row(i + 0.86), u + 0.205 - r(0, 0.02)), roadEdge(row(i + 0.86), u)]))
  }
  for (const [z] of SHADOWS) for (let i = 0; i < 16; i++) shade.add('#26343A', puff(r, ...roadEdge((z - 8.6) / 35.6 + r(-0.014, 0.014), r(-1.1, 1)), px(z) * r(0.2, 0.6), px(z) * r(0.03, 0.08), 7, 0.4))
  const T = Array.from({ length: 60 }, (_, i) => i / 59)
  return [fill(poly([...T.map((t) => roadEdge(t, -1.15)), ...T.reverse().map((t) => roadEdge(t, 1.15))]), '#77706A'), ...cobbles.fills(), ...shade.fills(0.3)]
}

// Muro baixo de basalto na frente das casas: x, z de cada canto.
const WALL: Pt[] = [[1.2, 47], [4, 43], [7, 38], [9.4, 33], [11.6, 27.5], [14.4, 23.5]]
const along = (t: number): Pt => {
  const i = Math.min(4, Math.floor(t * 5))
  return [0, 1].map((k) => WALL[i][k] + (WALL[i + 1][k] - WALL[i][k]) * (t * 5 - i)) as Pt
}
const hedges = (s: Season): Ink[] => {
  const r = rng(77)
  const [a, b] = g3(11.2, 31.4)
  const red = leaves('red', s)
  return [
    ...Array.from({ length: 130 }, (_, i) => along(i / 130)).flatMap(([x, z]) => stones(r, [0.08, 0.26, 0.44].map((up) => g3(x, z, up)), px(z) * 0.17)),
    ...Array.from({ length: 26 }, (_, i) => {
      const [[x, z], gold] = [along(i / 26), i % 9 > 6]
      return bush(r, g3(x + 0.5, z + 0.6, 0.85), px(z) * 0.95, px(z) * 0.5, leaves(gold ? 'gold' : 'hedge', s)!, { n: 6, leaf: px(z) * 0.075, dense: 0.8 })
    }).flat(),
    ...(red ? [stroke(`M${a} ${b}q3 -30 -2 -66M${a} ${b - 34}q-12 -14 -20 -34M${a} ${b - 38}q14 -12 24 -30`, '#3B2A27', 6), ...[[-20, -74, 34, 25], [22, -82, 32, 26], [0, -104, 32, 24]].flatMap(([u, v, p, q]) => foliage(r, [a + u, b + v], p, q, red, { n: 17, leaf: 3.6, dense: 1.3 }))] : bareTree([a, b], 42, 71)),
  ]
}

export const Terra = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  const stops = (name: string, colors: [number, string, number?][], x2 = 0) => <linearGradient id={id(name)} x1="0" y1="0" x2={x2} y2="1">{colors.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>
  const mist = [0.4, 0.55, 0.8, 0.95][s]
  return (
    <g>
      <defs>
        {stops('cx-lawn', ([['#BCD468', '#96C24C', '#5E9C38'], ['#A9BF58', '#86AD43', '#4F8431'], ['#C4B860', '#A29C44', '#6A7434'], ['#C2C99E', '#A6AC6C', '#7A8646']][s]).map((c, k): [number, string] => [[0, 0.3, 1][k], c]))}
        {stops('cx-mist', [[0, HAZE[s], 0], [0.6, tint(HAZE[s], '#FFFFFF', 0.55), mist], [1, HAZE[s], 0]])}
        {stops('cx-air', [[0, '#FFF3CF', 0], [0.5, s === 3 ? '#E4EEF6' : '#FFF3CF', s === 3 ? 0.34 : 0.13], [1, '#FFF3CF', 0]])}
        {stops('cx-damp', [[0, '#2C211E', 0], [1, '#2C211E', 0.6]])}
        {stops('cx-roof', [[0, '#FFD9A0', 0.55], [0.6, '#FFD9A0', 0], [1, '#2A1010', 0.45]])}
        {FAR.map(([habit, h, w, seed, haze], k) => <g key={k} id={id(`cx-far-${k}`)}><Inks of={araucaria(rng(seed), [0, 0], h, w, { habit, haze, mist: HAZE[s] })} /></g>)}
        {TINY.map(([habit, h, w, seed], k) => <g key={k} id={id(`cx-tiny-${k}`)}><Inks of={araucaria(rng(seed), [0, 0], h, w, { habit, haze: 0.52, mist: HAZE[s], detail: 0 })} /></g>)}
      </defs>
      <Inks of={hills(s)} />
      {TINY_COPIES.map(([x, y, k], i) => <use key={x} href={`#${id(`cx-tiny-${(i * 5) % 7 % 3}`)}`} transform={`translate(${x} ${y}) scale(${k})`} />)}
      <rect x="0" y="290" width={W} height="110" fill={url('cx-mist')} />
      {FAR_COPIES.map(([v, x, y, k]) => <use key={x} href={`#${id(`cx-far-${v}`)}`} transform={`translate(${x} ${y}) scale(${k})`} />)}
      {s > 1 && <rect x="0" y="230" width={W} height="140" fill={url('cx-mist')} opacity={0.7} />}
      <Inks of={grove(s)} />
      <Inks of={park(s)} />
      <Inks of={lawn(s, url)} />
      <Inks of={street(s)} />
      <GroundDetail s={s} />
      <Inks of={bandstand([-15.6, 46], s)} />
      <BandstandDetails s={s} />
      <Inks of={[...church(s, url), ...tower(s, url)]} />
      <ChurchDetails s={s} />
      <Inks of={house(HOUSES[0], s, url)} />
      <HouseDetails s={s} k={0} />
      <Inks of={house(HOUSES[1], s, url)} />
      <HouseDetails s={s} k={1} />
      <Inks of={pine(30, 6.5, 42.5, 12.6, 11, s, { habit: 'dome', detail: 2 })} />
      <Inks of={house(HOUSES[2], s, url)} />
      <HouseDetails s={s} k={2} />
      <Inks of={hedges(s)} />
      <Yard s={s} />
      <Inks of={LAMPS.slice(0, 2).flatMap(lamp)} />
      <rect x="0" y="250" width={W} height={H - 530} fill={url('cx-air')} />
    </g>
  )
})
