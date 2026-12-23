import { add, blob, noise, num, pt, samples, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { join, line, MAPLE, MOON, MOSS, pick, ROCK, SILK, soft, SOIL, strip, tufts, W, type Joren } from './layout'
import { light, momiji, moonward, stone, thread } from './near'

/*
 * O chão da clareira: terra úmida que vem da névoa (azulada, lavada) ao primeiro plano (quase preta). O plano se lê pelo que
 * encurta com a distância: dobras do terreno, mantas de musgo achatadas, folhas e capim que diminuem. Onde ela pisa (y 286
 * a 304) nada risca de lado a lado. À esquerda, a pedra com o nome do lugar.
 */

// 0 no horizonte, 1 na beirada de baixo: escala tudo o que está deitado no chão.
const near = (y: number) => (y - 254) / 76
const EDGE = [...samples(46).map((t, k): Pt => [t * W, 256 + Math.sin(t * 9) * 1.4 + (noise(k + 10) - 0.5) * 1.6])]
const LAND = `${soft(EDGE)}V332H0Z`

/** Dobra do terreno: a crista que a lua roça e a encosta que mergulha na sombra. [x0, x1, y, altura] */
const FOLDS = ([[214, 420, 268, 5], [396, 660, 265, 4], [236, 380, 279, 6], [470, 690, 280, 6], [-10, 250, 303, 8], [130, 420, 315, 7], [372, 700, 312, 9], [-10, 330, 324, 7]] as const).map(([x0, x1, y, h], n) => {
  const crest = samples(14).map((t, k): Pt => [x0 + (x1 - x0) * t, y - Math.sin(Math.PI * t) ** 0.8 * h + (noise(n * 30 + k) - 0.5) * 1.2])
  return {
    glow: 0.3 - near(y) * 0.24,
    slope: `${soft(crest)}Q${num((x0 + x1) / 2)} ${num(y + h * 2.4)} ${num(x0)} ${y}Z`,
    crest: `${soft(crest)}${line(crest.map(([x, cy], k): Pt => [x, cy + 0.4 + 1.4 * near(y) * Math.sin((Math.PI * k) / 14)]).reverse()).replace('M', 'L')}Z`,
  }
})

/** Manta de musgo: mancha achatada com ilhotas em volta, a borda de cá mais escura e os tufos, que esfarelam a beirada. */
const MATS = ([[236, 262, 26], [330, 266, 34], [462, 262, 30], [548, 268, 26], [268, 282, 24], [500, 290, 30], [610, 306, 38], [442, 308, 34], [190, 308, 30], [330, 316, 36], [94, 320, 40], [556, 322, 44], [26, 284, 24]] as const).map(([x, y, r], k) => {
  const h = r * (0.1 + near(y) * 0.1)
  return {
    base: blob([x, y], r, h, k * 17 + 100, 1) + [0, 1, 2, 3].map((n) => blob([x + r * [-1.06, 0.98, -0.5, 0.56][n], y + h * [0.3, -0.24, 0.96, 0.9][n]], r * pick(k * 9 + n, 0.12, 0.26), h * 0.3, k * 17 + n * 5, 0.8)).join(''),
    lit: blob([x + moonward(x) * r * 0.12, y - h * 0.28], r * 0.72, h * 0.55, k * 17 + 100, 1),
    tips: Array.from({ length: Math.round(r * 2.4) }, (_, n) => {
      const a = noise(k * 90 + n) * Math.PI * 2
      const d = Math.sqrt(noise(k * 90 + n + 45)) * 0.98
      return `M${num(x + Math.cos(a) * d * r)} ${num(y + Math.sin(a) * d * h)}l${num(pick(k * 90 + n + 9, -0.7, 0.7))} ${num((-0.7 - near(y) * 1.4) * pick(k * 90 + n + 12, 0.6, 1.3))}`
    }).join(''),
  }
})

/** Grão da terra: torrões e buracos que alongam na horizontal e crescem para cá. */
const grain = (n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const y = 258 + noise(seed + k) ** 0.8 * 70
  const w = 1 + near(y) * pick(seed + k + 300, 2, 7)
  const x = noise(seed + k + 600) * W
  return `M${num(x)} ${num(y)}q${num(w * 0.5)} ${num(-w * 0.22)} ${num(w)} 0q${num(-w * 0.5)} ${num(w * 0.14)} ${num(-w)} 0Z`
}).join('')
const CLODS = grain(190, 2000)
const PITS = grain(150, 3000)
// Agulhas secas de cedro: raminhos de três ou quatro agulhas, mais juntos debaixo das árvores.
const NEEDLES = Array.from({ length: 130 }, (_, k) => {
  const x = k % 3 ? 460 + noise(k + 3400) * 220 : noise(k + 3400) * W
  const y = 266 + noise(k + 3500) * 60
  const [len, dir] = [(1.6 + near(y) * 4) * pick(k + 3600, 0.7, 1.2), noise(k + 3700) * Math.PI]
  const tip: Pt = [x + Math.cos(dir) * len, y + Math.sin(dir) * len * 0.4]
  return `M${pt([x, y])}L${pt(tip)}M${pt([x, y])}L${pt(add(tip, [len * 0.2, len * 0.22]))}M${pt([x, y])}L${pt(add(tip, [-len * 0.24, len * 0.14]))}`
}).join('')

/** Folhas de bordo caídas: vêm do galho da esquerda e o vento as leva; três tons, deitadas no plano. */
const fallen = (n: number, seed: number, tone: number) => Array.from({ length: n }, (_, k) => {
  const y = 262 + noise(seed + k) * 64
  const x = noise(seed + k + 50) ** (k % 4 === 0 ? 1 : 1.9) * 660 + 8
  return momiji([x, y], (1.5 + near(y) * 3.8) * pick(seed + k + 90, 0.8, 1.2), noise(seed + k + 130) * 360, seed + k * 13, 0.42 + tone * 0.04)
})
const LEAVES = [fallen(26, 4000, 0), fallen(24, 4300, 1), fallen(15, 4600, 2)].map((list) => ({ body: list.map((l) => l.body).join(''), veins: list.map((l) => l.veins).join('') }))

/** Pedras meio enterradas: [x, y, meia largura, altura]. */
const STONES = ([[252, 262, 7, 4], [420, 263, 8, 4.4], [436, 265, 4, 2.4], [512, 264, 6, 3.4], [296, 272, 6, 4], [556, 284, 9, 6], [566, 287, 5, 3], [150, 302, 9, 6], [140, 305, 5, 3], [322, 308, 7, 3.6], [470, 304, 6, 3], [612, 318, 13, 8], [596, 321, 7, 4], [240, 318, 11, 6.4], [254, 321, 6, 3.4], [404, 324, 10, 5], [58, 314, 8, 5]] as const).map(([x, y, w, h], k) => ({ x, y, w, h, ...stone([x, y], w, h, 5000 + k * 31) }))
const PEBBLES = Array.from({ length: 60 }, (_, k): Pt => [noise(k + 5600) * W, 260 + noise(k + 5700) * 66]).map(([x, y], k) => {
  const r = (0.6 + near(y) * 1.8) * pick(k + 5800, 0.6, 1.2)
  return { body: `M${num(x - r)} ${num(y)}q0 ${num(-r * 0.9)} ${num(r)} ${num(-r)}q${num(r)} 0.1 ${num(r)} ${num(r)}Z`, lit: `M${num(x + moonward(x) * r * 0.1 - r * 0.4)} ${num(y - r * 0.8)}q${num(r * 0.6)} ${num(-r * 0.3)} ${num(r * 0.9)} ${num(r * 0.3)}` }
})

// Raízes de cedro que afloram na clareira, saindo do bosque.
const ROOTS = join([
  strip([[594, 293], [560, 294], [536, 304], [486, 301]], 5, 1), strip([[548, 299], [530, 296], [514, 294], [498, 296]], 2.4, 0.6),
  strip([[652, 302], [596, 304], [560, 318], [508, 316]], 6, 1), strip([[566, 313], [548, 322], [530, 322], [512, 327]], 2.8, 0.6),
  strip([[586, 288], [556, 281], [540, 286], [520, 283]], 3, 0.6),
])

/** Poças: o céu dentro da terra; a do meio fica embaixo da lua e a devolve quebrada. [x, y, meia largura] */
const PUDDLES = ([[488, 321, 46], [356, 326, 22], [596, 275, 15], [166, 324, 26]] as const).map(([x, y, r], k) => {
  const h = r * (0.09 + near(y) * 0.06)
  return { x, y, r, h, water: blob([x, y], r, h, 6000 + k * 19, 0.55), bank: blob([x, y - h * 0.16], r * 1.06, h * 1.24, 6000 + k * 19, 0.55) }
})
const GLINT = samples(6).map((t, k) => {
  const w = [3, 7, 10, 8, 11, 6, 3][k] * pick(k + 6200, 0.7, 1.1)
  return `M${num(MOON[0] - w + (noise(k + 6300) - 0.5) * 4)} ${num(316.4 + t * 8.4)}q${num(w)} ${num(k % 2 ? 0.9 : -0.9)} ${num(w * 2)} 0q${num(-w)} ${num(k % 2 ? 1.6 : 0.6)} ${num(-w * 2)} 0Z`
}).join('')

// Sombras que os troncos e as pedras deitam para cá, abrindo a partir do pé da lua.
const cast = (x: number, y: number, w: number, len: number) => {
  const dx = ((x - MOON[0]) / 120) * len
  return `M${num(x - w)} ${y}L${num(x + w)} ${y}L${num(x + w * 1.5 + dx)} ${num(y + len)}Q${num(x + dx)} ${num(y + len * 1.06)} ${num(x - w * 1.5 + dx)} ${num(y + len)}Z`
}
const SHADOWS = cast(647, 300, 16, 34) + cast(590, 292, 9, 38) + cast(558, 274, 4, 26) + cast(617, 279, 5, 22) + STONES.map(({ x, y, w, h }) => cast(x, y - 0.6, w * 0.8, h * 0.9)).join('')

/** Capim por distância: [y, tufos, altura, semente]. */
const GRASS = ([[258, 60, 4, 7000], [264, 34, 5, 7100], [274, 22, 6.4, 7200], [310, 9, 8, 7300], [317, 8, 10, 7400], [327, 11, 11, 7500]] as const).map(([y, n, h, seed]) => ({ y, back: tufts(4, W - 4, y, n, h, seed), lit: tufts(8, W - 8, y, Math.round(n / 2), h * 0.8, seed + 50) }))

/*
 * A pedra do nome: um bloco de rio em pé, gravado, com o topo e o lado direito na lua, líquen, a manta de musgo e o calço de
 * pedras. O sulco de seda diz por onde ela passou.
 */
const STELE = 'M12.4 262C11.6 250 12.6 238 14.6 228C15.8 221.4 19.4 216.6 25 215.4C30 214.4 35.4 216.4 38.2 221C41.6 227 43 240 43.6 262Z'
const STELE_SIDE = 'M35.4 217.6C41 222 43 238 43.6 262H37.8C38.6 246 38.6 228 35.4 217.6Z'
const STELE_FACE = 'M17 260C16.4 248 17 238 18.6 229C19.8 223.6 22.4 220.6 26 220C30 219.6 33.6 221.4 35 226C36.8 234 37 248 36.6 260Z'
const CHISEL = Array.from({ length: 34 }, (_, k) => `M${num(pick(k + 7600, 13.6, 41))} ${num(pick(k + 7700, 222, 258))}l${num(pick(k + 7800, 0.6, 2))} ${num(pick(k + 7900, -1.4, 0.4))}`).join('')
const LICHEN = blob([16.4, 240], 2.4, 3.4, 7950, 0.8) + blob([18, 249], 1.6, 2, 7960, 0.8) + blob([38.6, 233], 1.8, 2.6, 7970, 0.8) + blob([22, 218.6], 2.4, 1.2, 7980, 0.8)
const STELE_MOSS = 'M13.6 234C14.4 224 18 216.4 25 214.8C31 213.6 37 216 39.4 221.4C36 219.8 34.4 221.4 32 219.6C29.6 218.4 28.4 221.6 25.6 220.6C22.4 220 21.4 223.4 19.4 225C18 227 17 231 16.2 235.4C15.4 233.4 14.6 236.8 13.6 234Z'
const PLINTH = [stone([12, 264], 8, 7, 8000), stone([42, 265], 9, 8, 8031), stone([27, 267], 10, 5.4, 8062)]
const FURROW = [thread([40, 266], [76, 290], 6), thread([42, 267], [78, 291], 7), thread([37, 267], [70, 294], 5), thread([48, 270], [58, 286], 1), thread([56, 275], [70, 283], -1)].join('')

const Stele = ({ rim, dawn }: { rim: string; dawn: boolean }) => (
  <g transform="translate(0 -5)">
    <path d="M10 263Q-6 268 -14 276L8 278Q22 272 44 264Z" fill="#05080C" opacity={0.5} />
    <path d={STELE} fill={ROCK.base} />
    <path d={STELE_FACE} fill={dawn ? '#6E6472' : ROCK.face} />
    <path d={STELE_SIDE} fill={dawn ? '#C08E78' : ROCK.lit} />
    <path d="M25 215.4C30 214.4 35.4 216.4 38.2 221C41.6 227 43 240 43.6 262" fill="none" stroke={rim} strokeWidth={0.9} />
    <path d="M36 228L33.8 231L35.4 236M20 254L23 256.6L22 260M38.6 246L41 249.4" fill="none" stroke={ROCK.dark} strokeWidth={0.6} />
    <path d={CHISEL} stroke={ROCK.dark} strokeWidth={0.4} opacity={0.6} />
    <path d={LICHEN} fill="#8FA39A" opacity={0.4} />
    {/* Letra gravada: a borda de lá escura e, meio passo abaixo, o fio de luz da borda de cá. */}
    <g fontSize="7.8" fontFamily="serif" fontWeight="bold" writingMode="vertical-rl">
      <text x="27.6" y="223.5" fill={rim} opacity={0.55}>浄蓮の滝</text>
      <text x="27.1" y="223" fill="#080A10">浄蓮の滝</text>
    </g>
    <path d={STELE_MOSS} fill={MOSS.base} />
    <path d="M20 219.4Q24 215.4 30 215.6Q35 216.4 38 219.6" fill="none" stroke={MOSS.rim} strokeWidth={0.8} strokeDasharray="1.4 0.8" />
    {PLINTH.map(({ body, top, side, edge }) => (
      <g key={body}>
        <path d={body} fill={ROCK.dark} />
        <path d={side} fill={ROCK.base} />
        <path d={top} fill={MOSS.base} />
        <path d={edge} fill="none" stroke={rim} strokeWidth={0.5} opacity={0.6} />
      </g>
    ))}
    <path d={tufts(6, 48, 268, 9, 6, 8200)} fill="none" stroke={SOIL.grass} strokeWidth={0.7} strokeLinecap="round" />
  </g>
)

export const Ground = ({ dawn }: Joren) => {
  const { rim, lit } = light(dawn)
  return (
    <Still name={`joren-ground-${dawn}`} box={[0, 210, W, 122]}>
      <path d={LAND} fill={`url(#joren-ground-soil${dawn ? '-dawn' : ''})`} />
      <path d={GRASS[0].back} fill="none" stroke={dawn ? '#7A6A5C' : '#54687A'} strokeWidth={0.6} />
      <ellipse cx={dawn ? 440 : 400} cy={280} rx={270} ry={26} fill="url(#joren-ground-pool)" opacity={dawn ? 1.2 : 1} />
      {FOLDS.map(({ slope, crest, glow }) => (
        <g key={slope}>
          <path d={slope} fill="#0A0F12" opacity={0.3} />
          <path d={crest} fill={lit} opacity={num(glow)} />
        </g>
      ))}
      <path d={PITS} fill="#070B0C" opacity={0.42} />
      <path d={CLODS} fill={lit} opacity={0.24} />
      {MATS.map(({ base, lit: top, tips }) => (
        <g key={base}>
          <path d={base} fill={MOSS.dark} opacity={0.85} />
          <path d={top} fill={dawn ? '#5C5A32' : '#2F4838'} opacity={0.75} />
          <path d={tips} stroke={dawn ? '#C9A868' : '#6F9070'} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}
      <path d={ROOTS.body} fill="#17120F" />
      <path d={ROOTS.lit} fill={lit} opacity={0.5} />
      {PUDDLES.map(({ water, bank, x, y, r }) => (
        <g key={water}>
          <path d={bank} fill="#05080B" opacity={0.7} />
          <path d={water} fill={`url(#joren-ground-puddle${dawn ? '-dawn' : ''})`} />
          <path d={`M${num(x - r * 0.7)} ${num(y + r * 0.07)}Q${x} ${num(y + r * 0.13)} ${num(x + r * 0.62)} ${num(y + r * 0.07)}`} fill="none" stroke={rim} strokeWidth={0.5} opacity={0.55} />
        </g>
      ))}
      <path d={GLINT} fill={dawn ? '#FFD9A0' : '#F6EBD0'} opacity={0.8} />
      <path d={SHADOWS} fill="#04070B" opacity={0.42} />
      <path d={PEBBLES.map((p) => p.body).join('')} fill={ROCK.base} />
      <path d={PEBBLES.map((p) => p.lit).join('')} fill="none" stroke={lit} strokeWidth={0.5} />
      <path d={NEEDLES} fill="none" stroke={dawn ? '#A8764E' : '#6A5448'} strokeWidth={0.4} opacity={0.8} />
      <path d={GRASS[1].back + GRASS[2].back} fill="none" stroke={SOIL.far} strokeWidth={0.7} strokeLinecap="round" />
      <path d={GRASS[1].lit + GRASS[2].lit} fill="none" stroke={dawn ? '#C79A66' : SOIL.lit} strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
      {STONES.map(({ body, top, side, edge }) => (
        <g key={body}>
          <path d={body} fill={ROCK.dark} />
          <path d={side} fill={ROCK.base} />
          <path d={top} fill={dawn ? '#7C6660' : ROCK.face} />
          <path d={edge} fill="none" stroke={rim} strokeWidth={0.6} opacity={0.7} />
        </g>
      ))}
      <path d={LEAVES[0].body} fill={MAPLE.dark} />
      <path d={LEAVES[1].body} fill={MAPLE.base} />
      <path d={LEAVES[2].body} fill={MAPLE.lit} />
      <path d={LEAVES.map((l) => l.veins).join('')} fill="none" stroke={dawn ? MAPLE.gold : '#2A0A12'} strokeWidth={0.3} opacity={0.7} />
      <path d={GRASS.slice(3).map((g) => g.back).join('')} fill="none" stroke="#0A110F" strokeWidth={0.9} strokeLinecap="round" />
      <path d={GRASS.slice(3).map((g) => g.lit).join('')} fill="none" stroke={dawn ? '#7E6A44' : '#33483E'} strokeWidth={0.6} strokeLinecap="round" />
      <path d={FURROW} fill="none" stroke={SILK} strokeWidth={0.4} opacity={0.6} />
      <Stele rim={rim} dawn={dawn} />
      <rect y={250} width={W} height={30} fill="url(#joren-ground-fog)" />
    </Still>
  )
}

const soil = (id: string, stops: [number, string][]) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
  </linearGradient>
)
export const GROUND_DEFS = (
  <>
    {soil('joren-ground-soil', [[0, '#5B6888'], [0.1, '#43526A'], [0.32, '#2A3A44'], [0.62, '#1A262A'], [1, '#0B1112']])}
    {soil('joren-ground-soil-dawn', [[0, '#C79C8E'], [0.12, '#94766E'], [0.36, '#5E5048'], [0.66, '#372F2C'], [1, '#171314']])}
    {soil('joren-ground-puddle', [[0, '#1A2140'], [0.6, '#454C7C'], [1, '#7F86AE']])}
    {soil('joren-ground-puddle-dawn', [[0, '#6E5A78'], [0.6, '#C98E86'], [1, '#FFCF98']])}
    <radialGradient id="joren-ground-pool">
      <stop offset="0" stopColor="#A9BBDC" stopOpacity={0.3} />
      <stop offset=".5" stopColor="#A9BBDC" stopOpacity={0.14} />
      <stop offset="1" stopColor="#A9BBDC" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="joren-ground-fog" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#C4C2DA" stopOpacity={0} />
      <stop offset=".25" stopColor="#C4C2DA" stopOpacity={0.3} />
      <stop offset="1" stopColor="#C4C2DA" stopOpacity={0} />
    </linearGradient>
  </>
)
