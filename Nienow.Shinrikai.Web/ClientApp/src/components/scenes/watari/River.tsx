import type { ReactNode } from 'react'
import { blob, noise, num, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { line, pick } from '../graveyard/layout'
import { Haze } from './Bank'
import { chop, COLD, depth, fade, glints, H, lens, MUD, ring, SHORE, soft, tint, W, WARM, type Foul } from './layout'

/*
 * O rio raso e largo, da esquerda para a direita. Limpo, ele devolve o céu e deixa ver os seixos do fundo; o que sai do
 * pano toma conta dele em camadas que se somam: fios (s0), manchas largas (s1), o lençol grosso (s2) e o Lago de Sangue
 * inteiro (s3), com o brilho de óleo, os coágulos e as bolhas. Na versão censurada as mesmas camadas são barro, e no
 * lugar dos coágulos descem folhas e gravetos.
 */

/** Faixa da correnteza: duas cópias emendadas que descem o rio sem parar. */
export const Drift = ({ dur, children }: { dur: number; children: ReactNode }) => (
  <g>
    {!STILL && <animateTransform attributeName="transform" type="translate" from="0 0" to={`${W} 0`} dur={`${dur}s`} repeatCount="indefinite" />}
    {children}
    <g transform={`translate(${-W} 0)`}>{children}</g>
  </g>
)

// Correnteza: o claro devolve a fresta do céu, o escuro é o cavado da onda seguinte.
const FLOW: [string, string, number][] = [[chop(190, 214, 60, 11), chop(190, 214, 46, 61), 46], [chop(214, 252, 62, 111, 46), chop(214, 252, 52, 171, 50), 27], [chop(250, 326, 46, 211, 62), chop(250, 326, 48, 271, 70), 16]]
// O que está em pé na margem de lá, deitado na água: a mata, os dois salgueiros e as frestas claras do céu.
const DARK_MIRROR = glints(100, 90, 189, 226, 22, 31) + glints(610, 110, 189, 236, 26, 71) + glints(340, 330, 187, 204, 26, 113)
const BRIGHT_MIRROR = glints(196, 80, 196, 262, 26, 151) + glints(500, 96, 196, 276, 34, 191) + glints(486, 50, 210, 300, 20, 233)
const REED_MIRROR = glints(120, 150, 189, 206, 16, 401) + glints(580, 120, 189, 206, 16, 431)
const LAMP_MIRROR = glints(207, 17, 262, 326, 22, 307)
const LAMP_CORE = glints(207, 8, 264, 318, 16, 353)

// Seixos do fundo, visíveis só na água limpa e perto da margem de cá.
const COBBLES = Array.from({ length: 110 }, (_, k): [Pt, number] => [[noise(k + 900) * W, 246 + noise(k + 1020) ** 0.8 * 84], pick(k + 1140, 3, 7.5)]).sort((a, b) => a[0][1] - b[0][1])
const cobble = (dy: number, k: number) => COBBLES.map(([[x, y], r], i) => blob([x, y + dy], r * depth(y) * k, r * depth(y) * 0.42 * k, i * 7, 0.3)).join('')
const [BED_SHADE, BED, BED_LIT] = [cobble(1, 1.12), cobble(0, 1), cobble(-0.8, 0.6)]

/** Pedra que aflora: x, linha d'água, meia largura, altura e semente. */
type Rock = [x: number, y: number, rx: number, h: number, seed: number]
const ROCKS: Rock[] = [[252, 212, 9, 6, 5], [268, 215, 5, 3, 19], [300, 199, 6, 3.6, 29], [446, 204, 8, 4.6, 43], [478, 224, 13, 8, 57], [496, 228, 7, 4, 71], [560, 212, 9, 5.4, 83], [598, 246, 17, 10, 97], [626, 251, 9, 5, 109], [520, 268, 12, 5, 127], [232, 246, 11, 5.6, 139], [668, 222, 12, 8, 151]]
// Bloco lascado: a crista, a face que olha o céu, a do outro lado, na sombra, e a faixa que o rio suja.
const rock = ([x, y, rx, h, seed]: Rock) => {
  const p = [[-1, 0], [-0.8, 0.52], [-0.36, 0.94], [0.14, 1], [0.56, 0.7], [0.86, 0.36], [1.05, 0]].map(([u, v], k): Pt => [x + u * rx * pick(seed + k, 0.9, 1.08), y - v * h * pick(seed + k + 9, 0.78, 1.2)])
  const [knee, foot]: Pt[] = [[x - rx * 0.02, y - h * 0.5], [x + rx * 0.22, y + 0.6]]
  return {
    body: line(p) + 'Z', lit: line([p[1], p[2], p[3], knee, [x - rx * 0.5, y - h * 0.34]]) + 'Z', shade: line([p[3], p[4], p[5], p[6], foot, knee]) + 'Z', crest: line(p.slice(1, 4)),
    tide: line([p[0], [x - rx * 0.86, y - h * 0.34], [x - rx * 0.4, y - h * 0.22], [x, y - h * 0.4], [x + rx * 0.5, y - h * 0.2], [x + rx * 0.9, y - h * 0.26], p[6]]) + 'Z',
    wake: [-0.06, 0.12].map((v) => lens(x + rx * 0.7, y + rx * v, rx * 3.4, 0.5 + rx * 0.05)).join(''),
    line: `M${num(x - rx - 2)} ${num(y + 0.4)}Q${x} ${num(y + rx * 0.14 + 0.8)} ${num(x + rx + 2.5)} ${num(y + 0.4)}`,
  }
}
const rocks = ROCKS.map(rock)
const allOf = (part: keyof ReturnType<typeof rock>) => rocks.map((a) => a[part]).join('')

/** Fita do que sai do pano e desce o rio, alargando: origem, altura no fim, meia largura no começo e no fim. */
type Ribbon = [x: number, y0: number, y1: number, w0: number, w1: number, seed: number]
// Meandro comum à massa e ao fio de uma mesma fita: um vaivém largo que cresce rio abaixo e um tremor miúdo.
const path = ([x0, y0, y1, , , seed]: Ribbon, u: number): Pt => [x0 + u * (W + 20 - x0), y0 + (y1 - y0) * u ** 0.75 + Math.sin(u * 11 + seed) * (1.2 + u * 4.2) + Math.sin(u * 29 + seed * 2) * (0.5 + u * 1.3)]
const ribbon = (r: Ribbon) => {
  const [, , , w0, w1, seed] = r
  const edge = (side: number) => samples(34).map((u, k): Pt => [path(r, u)[0], path(r, u)[1] + side * (w0 + (w1 - w0) * u) * (0.2 + noise(seed + k + side * 40) * 1.4)])
  return soft([...edge(-1), ...edge(1).reverse()])
}
const strand = (r: Ribbon) => `M${samples(40).map((u) => pt(path(r, u))).join('L')}`
const THREADS: Ribbon[] = [[94, 285, 262, 0.7, 2.6, 3], [104, 287, 274, 1.3, 3.6, 5], [118, 288, 291, 1.7, 4.4, 9], [132, 289, 306, 1.2, 3.8, 14], [146, 288, 320, 0.7, 3, 22]]
const FINE: Ribbon[] = [[98, 286, 254, 0, 0, 7], [110, 288, 283, 0, 0, 31], [126, 288, 299, 0, 0, 40], [140, 289, 314, 0, 0, 52]]
const STAINS: Ribbon[] = [[90, 284, 250, 1.6, 11, 61], [104, 287, 278, 3, 13, 73], [122, 291, 309, 3, 14, 85]]
const POOLS: [Pt, number, number, number][] = [[[258, 262], 46, 6, 3], [[330, 240], 34, 4, 17], [[430, 246], 60, 7, 29], [[560, 238], 62, 7, 41], [[640, 262], 60, 9, 53], [[486, 290], 76, 10, 67], [[268, 296], 60, 9, 79], [[610, 306], 80, 11, 91]]
const pools = (k: number) => POOLS.map(([c, rx, ry, seed]) => blob(c, rx * k, ry * k, seed, 0.75)).join('')
// O lençol sobe rio abaixo e a beira dele se desfaz em línguas deitadas; por cima ainda corre água escura.
const rim = (x: number) => 280 - Math.min(1, Math.max(0, (x - 90) / 230)) ** 0.8 * 62 - (x / W) * 12
const SHEET = `M60 ${H}L82 286${samples(30).map((u, k) => `L${num(96 + u * 600)} ${num(rim(96 + u * 600) + 5 + noise(k + 77) * 4)}`).join('')}V${H}Z`
const tongues = (n: number, seed: number, off: number, rx: number, ry: number) => samples(n).map((u, k) => {
  const x = 110 + u * 590
  return blob([x, rim(x) + (noise(seed + k) - 0.5) * 12 + off], pick(seed + k + 50, 0.5, 1.3) * rx, pick(seed + k + 90, 0.6, 1.3) * ry * depth(rim(x) + 20), seed + k * 9, 0.7)
}).join('')
const TONGUES = tongues(44, 7700, 5, 44, 6)
const ISLETS = tongues(26, 7900, -9, 26, 2.6)
const VEIL = tongues(30, 8100, -4, 60, 7)

/** Crescente de luz no dorso de uma onda grossa: o líquido viscoso brilha em gomos lisos, não em riscos. */
const crescent = (x: number, y: number, w: number, h: number) => `M${num(x)} ${num(y)}C${num(x + w * 0.2)} ${num(y - h)} ${num(x + w * 0.75)} ${num(y - h * 1.1)} ${num(x + w)} ${num(y + h * 0.2)}C${num(x + w * 0.72)} ${num(y - h * 0.35)} ${num(x + w * 0.25)} ${num(y - h * 0.2)} ${num(x)} ${num(y)}Z`
const spots = (n: number, seed: number) => samples(n).map((_, i): Pt => [noise(seed + i + 400), 194 + noise(seed + i) ** 0.9 * 132])
const gleams = (n: number, seed: number, k = 1) => spots(n, seed).map(([u, y], i) => {
  const w = pick(seed + i + 200, 16, 62) * depth(y) * k
  return crescent(u * (W - w), y, w, pick(seed + i + 600, 2, 4.6) * depth(y) * k)
}).join('')
// Gomo: o dorso inteiro da onda, que se levanta liso e cai na sombra; cada um leva degradê próprio, por isso é solto.
const ROLLS = spots(30, 1201).map(([u, y], i) => {
  const w = pick(1400 + i, 60, 150) * depth(y)
  return blob([w * 0.64 + u * (W - w * 1.28), y], w / 2, pick(1500 + i, 3, 6.5) * depth(y), i * 11, 0.5)
})
const [SHINE, GLOSS] = [gleams(46, 1501), gleams(34, 1801, 0.6)]

// Película: onde o sangue parado coalhou, uma pele fosca que a correnteza enruga.
const SKINS: [number, number, number, number, number][] = [[120, 218, 74, 5, 7], [330, 268, 104, 10, 23], [536, 246, 92, 9, 37], [168, 300, 110, 13, 53], [484, 314, 130, 13, 71]]
const skinOf = (k: number) => SKINS.map(([x, y, rx, ry, seed]) => blob([x, y], rx * k, ry * k, seed, 0.85)).join('')
const WRINKLES = SKINS.flatMap(([x, y, rx, ry, seed]) => samples(4).map((u, k) => {
  const len = rx * pick(seed + k + 30, 0.35, 0.95)
  const [px, py] = [x - rx * 0.55 + noise(seed + k) * (rx * 1.1 - len), y + (u - 0.5) * ry * 0.8]
  return `M${num(px)} ${num(py)}q${num(len * 0.25)} ${num(-ry * pick(seed + k + 50, 0.1, 0.45))} ${num(len * 0.55)} ${num(-ry * 0.05)}t${num(len * 0.45)} ${num(ry * pick(seed + k + 70, -0.15, 0.2))}`
})).join('')
// Espuma: cachos de bolhas miúdas que encalham nas pedras e na beira.
const FROTH = [[250, 219, 1], [482, 231, 1.2], [596, 253, 1.5], [232, 253, 1.2], [94, 291, 1.5], [128, 301, 1.7], [196, 312, 1.8], [540, 276, 1.4], [448, 208, 0.7], [290, 288, 1.4], [668, 230, 1.1]].flatMap(([x, y, k], g) =>
  samples(18).map((_, i) => [x + (noise(g * 20 + i + 7000) - 0.5) * 20 * k, y + (noise(g * 20 + i + 7200) - 0.5) * 4 * k, pick(g * 20 + i + 7400, 0.4, 1.7) * k]))
const dome = (x: number, y: number, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * 0.85)} 0 0 1 ${num(r * 2)} 0a${num(r)} ${num(r * 0.3)} 0 0 1 ${num(-r * 2)} 0Z`
const [FROTH_BODY, FROTH_LIT] = [FROTH.map(([x, y, r]) => dome(x, y, r)).join(''), FROTH.map(([x, y, r]) => `M${num(x - r * 0.6)} ${num(y - r * 0.3)}q${num(r * 0.2)} ${num(-r * 0.36)} ${num(r * 0.7)} ${num(-r * 0.3)}`).join('')]

// Coágulos: x, y, meia largura, semente. Os de longe só no lago cheio; a fileira da frente dela fica em Front.
export type Clot = [x: number, y: number, r: number, seed: number]
const FAR_CLOTS: Clot[] = [[60, 230, 12, 7], [214, 224, 9, 23], [390, 236, 16, 37], [556, 228, 11, 51]]
const CLOTS: Clot[] = [[130, 262, 21, 67], [330, 254, 14, 83], [480, 270, 26, 97], [624, 256, 13, 113]]
// Os torrões menores que se soltam do maior e ficam presos a ele pela pele do coágulo.
const crumbs = ([x, y, r, seed]: Clot) => [[-1.15, -0.1, 0.42], [-1.75, 0.08, 0.24], [0.95, 0.12, 0.5], [1.5, -0.04, 0.22], [0.2, 0.26, 0.36]].map(([dx, dy, k], i): Clot => [x + dx * r * pick(seed + i + 60, 0.85, 1.1), y + dy * r, r * k, seed + i * 7])

/** Coágulo: torrões gelatinosos e quase pretos num filme rasgado, com a borda ainda vermelha e o dorso molhado. */
const Clots = ({ list, foul }: { list: Clot[]; foul: Foul }) => {
  const def = useDef()
  return list.map((clot) => {
    const [x, y, r, seed] = clot
    const lumps = [...crumbs(clot), clot]
    return (
      <g key={seed}>
        <path d={blob([x - r * 0.5, y + r * 0.08], r * 2.7, r * 0.42, seed + 2, 0.9)} fill={foul.near} opacity={0.5} />
        <path d={blob([x - r * 0.1, y + r * 0.05], r * 1.75, r * 0.4, seed + 4, 0.8)} fill="#4A070E" opacity={0.9} />
        <path d={lumps.map(([lx, ly, lr, ls]) => blob([lx + lr * 0.05, ly + lr * 0.13], lr * 1.1, lr * 0.4, ls, 0.55)).join('')} fill={foul.edge} opacity={0.6} />
        {lumps.map(([lx, ly, lr, ls]) => <path key={ls} d={blob([lx, ly - lr * 0.04], lr, lr * 0.38, ls, 0.55)} fill={def.url('river-clot')} />)}
        <path d={[[-0.4, -0.12, 0.34], [0.3, -0.16, 0.26], [0.02, 0.1, 0.3]].map(([dx, dy, k], i) => blob([x + dx * r, y + dy * r], r * k, r * k * 0.34, seed + i, 0.7)).join('')} fill="#6E0E18" opacity={0.75} />
        <path d={lumps.map(([lx, ly, lr]) => crescent(lx - lr * 0.7, ly - lr * 0.13, lr * 0.85, lr * 0.12)).join('')} fill={foul.sheen} opacity={0.8} />
        <path d={blob([x + r * 0.44, y - r * 0.16], r * 0.13, r * 0.03, seed + 3, 0.4)} fill="#FFE0D8" opacity={0.65} />
      </g>
    )
  })
}

// Folha de salgueiro e graveto, o que o barro traz no lugar dos coágulos.
const debris = ([x, y, r, seed]: Clot) => samples(8).map((_, k) => {
  const [dx, dy, turn] = [(noise(seed + k + 20) - 0.5) * r * 3.6, (noise(seed + k) - 0.5) * r * 0.7, (noise(seed + k + 5) - 0.5) * 0.7]
  const len = r * pick(seed + k + 40, 0.35, 0.8)
  return `M${num(x + dx)} ${num(y + dy)}q${num(len * 0.5)} ${num((turn * 0.5 - 0.13) * len)} ${num(len)} ${num(turn * len)}q${num(-len * 0.5)} ${num((0.16 - turn * 0.5) * len)} ${num(-len)} ${num(-turn * len)}Z`
}).join('')
const twig = ([x, y, r]: Clot) => `M${num(x - r)} ${num(y + r * 0.2)}L${num(x + r * 1.4)} ${num(y - r * 0.1)}M${num(x + r * 0.2)} ${num(y + r * 0.05)}l${num(r * 0.5)} ${num(-r * 0.34)}`
const Debris = ({ list }: { list: Clot[] }) => (
  <g>
    <path d={list.map((c) => blob([c[0] + c[2] * 0.4, c[1]], c[2] * 1.9, c[2] * 0.3, c[3], 0.6)).join('')} fill="#8E8468" opacity={0.18} />
    <path d={list.map(twig).join('')} stroke="#15120C" strokeWidth={1.1} strokeLinecap="round" />
    <path d={list.map(debris).join('')} fill="#7C7446" />
    <path d={list.map(debris).join('')} fill="#B9AE74" opacity={0.5} transform="translate(-.4 -.5)" />
  </g>
)

/** O que boia no rio grosso: coágulos no sangue, folhas e gravetos no barro. */
export const Flotsam = ({ list, foul }: { list: Clot[]; foul: Foul }) => (foul === MUD ? <Debris list={list} /> : <Clots list={list} foul={foul} />)

// Bolhas do lago: x, y, raio, ciclo e atraso. Incham, esticam a película e estouram num anel com respingos.
type Boil = [x: number, y: number, r: number, dur: number, late: number]
const BUBBLES: Boil[] = [[244, 278, 11, 3.4, 0], [456, 262, 9, 4.2, 1.1], [540, 280, 14, 4.8, 2.9]]
export const Bubble = ({ at: [x, y, r, dur, late], boil }: { at: Boil; boil: boolean }) => {
  const def = useDef()
  const loop = { dur: `${dur}s`, begin: `${-late}s`, repeatCount: 'indefinite' }
  return (
    <g transform={`translate(${x} ${y})`}>
      <g opacity={0}>
        {boil && !STILL && <animate data-sound="bubble" attributeName="opacity" values="0;0;.9;0;0" keyTimes="0;.74;.76;.94;1" {...loop} />}
        <path d={ring(0, 0, r * 1.5)} fill="none" stroke="#E07A74" strokeWidth={1.1} />
        <path d={ring(0, 0, r * 2.1)} fill="none" stroke="#1C0206" strokeWidth={1.4} opacity={0.7} />
        <path d={[-1.5, -0.8, 0.1, 0.9, 1.6].map((u, k) => `M${num(u * r)} ${num(-r * (0.35 + noise(k + r) * 0.9))}h.01`).join('')} stroke="#C22A32" strokeWidth={num(r * 0.17)} strokeLinecap="round" />
      </g>
      <g>
        {boil && !STILL && <animateTransform attributeName="transform" type="scale" values=".05;.6;.92;1;1.14 1.06;0;0" keyTimes="0;.24;.5;.66;.74;.76;1" {...loop} />}
        <ellipse rx={r * 1.25} ry={r * 0.34} cy={r * 0.06} fill="#1C0206" opacity={0.7} />
        <path d={`M${-r} 0C${-r} ${num(-r * 1.02)} ${r} ${num(-r * 1.02)} ${r} 0C${num(r * 0.6)} ${num(r * 0.3)} ${num(-r * 0.6)} ${num(r * 0.3)} ${-r} 0Z`} fill={def.url('river-bubble')} />
        <path d={`M${num(-r * 0.74)} ${num(-r * 0.2)}C${num(-r * 0.62)} ${num(-r * 0.56)} ${num(-r * 0.3)} ${num(-r * 0.68)} ${num(-r * 0.04)} ${num(-r * 0.69)}`} fill="none" stroke="#FFD9CE" strokeWidth={num(r * 0.13)} strokeLinecap="round" opacity={0.85} />
        <path d={`M${num(r * 0.8)} ${num(-r * 0.06)}C${num(r * 0.7)} ${num(-r * 0.36)} ${num(r * 0.5)} ${num(-r * 0.5)} ${num(r * 0.36)} ${num(-r * 0.56)}`} fill="none" stroke="#E0605C" strokeWidth={num(r * 0.09)} strokeLinecap="round" opacity={0.7} />
      </g>
    </g>
  )
}

/** O rio se encrespa na rajada: cristas miúdas que correm contra a correnteza, para o lado do aluno. */
const RIPPLES = chop(194, 292, 150, 2700, 24)
export const Ripple = ({ d, color }: { d: string; color: string }) => !STILL && (
  <g opacity={0}>
    <animate data-on="attack" attributeName="opacity" values="0;.75;.6;0" keyTimes="0;.18;.6;1" dur="1.9s" begin="indefinite" />
    <animateTransform data-on="attack" attributeName="transform" type="translate" values="36 0;-64 0" dur="1.9s" begin="indefinite" />
    <path d={d} style={{ fill: color }} />
    <path d={d} fill="#04080C" opacity={0.55} transform="translate(1.5 1.2)" />
  </g>
)

/** Gotas da garoa batendo: duas levas de anéis que se revezam. */
const DROPS = [0, 1].map((g) => Array.from({ length: 24 }, (_, k) => {
  const y = 194 + noise(g * 50 + k + 2100) * 92
  return ring(12 + noise(g * 50 + k + 2200) * 656, y, pick(g * 50 + k + 2300, 2.5, 7) * depth(y))
}).join(''))
export const Drops = ({ sets, step }: { sets: string[]; step: number }) => (
  <g fill="none" stroke={COLD} strokeWidth={0.6} style={fade([0.8, 0.8, 0.7, 0.5, 0.32, 0][step])}>
    {sets.map((d, k) => (
      <path key={k} d={d} opacity={STILL ? 0.4 : 0}>
        {!STILL && step < 5 && <animate attributeName="opacity" values="0;.85;0;0" keyTimes="0;.18;.6;1" dur="1.3s" begin={`${-k * 0.65}s`} repeatCount="indefinite" />}
      </path>
    ))}
  </g>
)

export function River({ step, foul, censored }: { step: number; foul: Foul; censored: boolean }) {
  const def = useDef()
  const thick = step === 3 || step === 4
  return (
    <g>
      <defs>
        <linearGradient id={def.id('river-clean')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={tint(step === 5 ? '#6E8EA2' : '#46576A')} />
          <stop offset=".22" style={tint(step === 5 ? '#3E5A70' : '#2C3B4A')} />
          <stop offset=".6" style={tint(step === 5 ? '#1D3042' : '#15202B')} />
          <stop offset="1" stopColor="#0B121A" />
        </linearGradient>
        <linearGradient id={def.id('river-lake')} x1="0" y1={SHORE} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={foul.far} />
          <stop offset=".42" stopColor={foul.middle} />
          <stop offset="1" stopColor={foul.near} />
        </linearGradient>
        <linearGradient id={def.id('river-thread')} x1={90} y1="0" x2={W} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={foul.bright} />
          <stop offset=".45" stopColor={foul.thread} stopOpacity={0.9} />
          <stop offset="1" stopColor={foul.stain} stopOpacity={0.6} />
        </linearGradient>
        <radialGradient id={def.id('river-source')}>
          <stop offset="0" stopColor={foul.bright} stopOpacity={0.95} />
          <stop offset=".6" stopColor={foul.thread} stopOpacity={0.6} />
          <stop offset="1" stopColor={foul.stain} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('river-clot')} cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#4A0810" />
          <stop offset=".5" stopColor="#240308" />
          <stop offset="1" stopColor="#0E0103" />
        </radialGradient>
        <radialGradient id={def.id('river-bubble')} cx=".38" cy=".3" r=".75">
          <stop offset="0" stopColor="#E0645C" stopOpacity={0.75} />
          <stop offset=".4" stopColor="#9A1620" stopOpacity={0.85} />
          <stop offset=".8" stopColor="#4A0810" stopOpacity={0.95} />
          <stop offset="1" stopColor="#B83A3E" />
        </radialGradient>
        <linearGradient id={def.id('river-oil')} x1="0" y1="0" x2="1" y2=".3">
          <stop offset="0" stopColor="#5AA0A8" stopOpacity={0} />
          <stop offset=".25" stopColor="#6FB0B4" stopOpacity={0.7} />
          <stop offset=".5" stopColor="#9A6CB4" stopOpacity={0.7} />
          <stop offset=".75" stopColor="#D0A050" stopOpacity={0.6} />
          <stop offset="1" stopColor="#C86A50" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('river-roll')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={foul.edge} stopOpacity={0.75} />
          <stop offset=".35" stopColor={foul.bright} stopOpacity={0.45} />
          <stop offset=".75" stopColor={foul.near} stopOpacity={0.4} />
          <stop offset="1" stopColor={foul.near} stopOpacity={0.75} />
        </linearGradient>
        <linearGradient id={def.id('river-shade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060A0D" stopOpacity={0.85} />
          <stop offset="1" stopColor="#060A0D" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('river-rock')} x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#6F808C" />
          <stop offset=".4" stopColor="#303B44" />
          <stop offset="1" stopColor="#0A0F13" />
        </linearGradient>
      </defs>

      <rect y={SHORE + 2} width={W} height={H - SHORE - 2} fill={def.url('river-clean')} />
      <g style={fade([1, 0.9, 0.6, 0.2, 0, 1][step])}>
        <path d={BED_SHADE} fill="#05090D" opacity={0.4} />
        <path d={BED} fill="#4A5A60" opacity={0.34} />
        <path d={BED_LIT} fill="#93A6AC" opacity={0.2} />
      </g>
      {/* A claridade larga das frestas, e a margem que se deita escura na água. */}
      {[[196, 226, 120, 26], [510, 232, 130, 34]].map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('sky-gap')} style={fade([0.32, 0.3, 0.22, 0.1, 0, 0.6][step])} />)}
      <path d={DARK_MIRROR} fill="#080D12" opacity={0.62} />
      <path d={REED_MIRROR} fill="#93A3A6" style={fade([0.3, 0.3, 0.2, 0, 0, 0.4][step])} />
      <path d={BRIGHT_MIRROR} style={{ ...fade([0.5, 0.45, 0.36, 0.2, 0, 0.75][step]), fill: step === 5 ? '#D6E4E8' : '#A9C0D2' }} />

      {/* Fios: a massa que se abre, o miolo vivo e os fiapos que se torcem ao lado. */}
      <g style={fade([0, 1, 1, 0.6, 0, 0][step])}>
        <ellipse cx={122} cy={287} rx={56} ry={8} fill={def.url('river-source')} />
        <path d={THREADS.map(([x, y0, y1, w0, w1, seed]) => ribbon([x, y0, y1, w0 * 2.4, w1 * 2.8, seed])).join('')} fill={foul.thread} opacity={0.3} />
        <path d={THREADS.map(ribbon).join('')} fill={def.url('river-thread')} />
        <path d={FINE.map(strand).join('')} fill="none" stroke={foul.thread} strokeWidth={0.8} opacity={0.75} />
        <path d={THREADS.map(strand).join('')} fill="none" stroke={foul.edge} strokeWidth={0.9} strokeLinecap="round" strokeDasharray="34 26 60 44" opacity={0.45}>
          {!STILL && step > 0 && step < 4 && <animate attributeName="stroke-dashoffset" from="164" to="0" dur="6s" repeatCount="indefinite" />}
        </path>
      </g>
      <g style={fade([0, 0, 1, 1, 0, 0][step])}>
        <path d={pools(1.18)} fill={foul.thread} opacity={0.4} />
        <path d={STAINS.map(ribbon).join('')} fill={def.url('river-thread')} />
        <path d={pools(0.86)} fill={foul.stain} opacity={0.8} />
        <path d={pools(0.45)} fill={foul.near} opacity={0.55} />
      </g>
      <g style={fade([0, 0, 0, 1, 1, 0][step])}>
        <path d={VEIL} fill={foul.thread} opacity={0.35} />
        <path d={ISLETS} fill={foul.stain} opacity={0.85} />
        <path d={SHEET + TONGUES} fill={def.url('river-lake')} />
      </g>
      <rect y={SHORE + 2} width={W} height={H - SHORE - 2} fill={def.url('river-lake')} style={fade(step === 4 ? 1 : 0)} />

      {FLOW.map(([light, dark, dur], k) => (
        <Drift key={k} dur={dur}>
          <path d={dark} style={{ fill: thick ? foul.near : '#060B10', transition: 'fill 2.2s' }} opacity={0.42} />
          <path d={light} style={{ fill: thick ? foul.edge : '#9DB4C6', transition: 'fill 2.2s' }} opacity={0.28} />
        </Drift>
      ))}

      <g style={fade([0, 0, 0, 0.75, 1, 0][step])}>
        <Drift dur={64}>
          {ROLLS.map((d) => <path key={d} d={d} fill={def.url('river-roll')} />)}
          <path d={skinOf(1)} fill={foul.near} stroke={foul.edge} strokeWidth={0.6} fillOpacity={0.62} strokeOpacity={0.5} />
          <path d={skinOf(0.7)} fill={foul.stain} opacity={0.6} />
          <path d={WRINKLES} fill="none" stroke={foul.near} strokeWidth={1.1} strokeLinecap="round" opacity={0.8} />
          <path d={WRINKLES} fill="none" stroke={foul.edge} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} transform="translate(0 -.7)" />
          <path d={SHINE} fill={foul.edge} opacity={0.5} />
          <path d={GLOSS} fill={foul.sheen} opacity={0.72} />
          <g style={fade(step === 4 ? 1 : 0)}><Flotsam list={FAR_CLOTS} foul={foul} /></g>
        </Drift>
      </g>
      {!censored && (
        <g style={fade(step === 4 ? 1 : 0)}>
          {[[180, 232, 120, 9], [476, 214, 130, 6], [560, 272, 150, 14], [300, 306, 130, 12]].map(([x, y, rx, ry]) => <path key={x} d={blob([x, y], rx, ry, x, 0.8)} fill={def.url('river-oil')} opacity={0.17} />)}
        </g>
      )}

      <rect y={SHORE + 2} width={W} height={26} fill={def.url('river-shade')} />
      <path d={allOf('wake')} style={{ fill: thick ? foul.sheen : '#B4C8D6', transition: 'fill 2.2s' }} opacity={0.4} />
      <g strokeLinejoin="round">
        <path d={allOf('body')} fill={def.url('river-rock')} stroke="#1A2229" strokeWidth={0.8} />
        <path d={allOf('lit')} style={{ fill: step === 4 && !censored ? '#A07A78' : '#7D8F9B', transition: 'fill 2.2s' }} opacity={0.75} />
        <path d={allOf('shade')} fill="#070B0F" opacity={0.6} />
        <path d={allOf('crest')} fill="none" stroke="#DCE8F0" strokeWidth={0.6} strokeLinecap="round" opacity={0.75} />
      </g>
      {/* A linha de maré: o vermelho agarra na pedra e fica acima da água. */}
      <path d={allOf('tide')} fill={foul.thread} style={fade([0, 0.15, 0.5, 0.8, 0.95, 0][step])} />
      <path d={allOf('line')} fill="none" strokeLinecap="round" style={{ stroke: thick ? foul.edge : '#C4D6E2', transition: 'stroke 2.2s' }} strokeWidth={0.8} opacity={0.6} />

      <g style={fade(step === 3 || step === 4 ? 1 : 0)}><Drift dur={30}><Flotsam list={CLOTS} foul={foul} /></Drift></g>
      <Ripple d={RIPPLES} color={thick ? foul.sheen : '#C9DAE6'} />
      {!censored && <g style={fade(step === 4 ? 1 : 0)}>{BUBBLES.map((b) => <Bubble key={b[0]} at={b} boil={step === 4} />)}</g>}

      <g style={fade([0, 0, 0.25, 0.8, 1, 0][step])}>
        <path d={FROTH_BODY} fill={foul.stain} fillOpacity={0.55} stroke={foul.sheen} strokeWidth={0.3} strokeOpacity={0.45} />
        <path d={FROTH_LIT} fill="none" stroke={foul.sheen} strokeWidth={0.4} strokeLinecap="round" opacity={0.8} />
      </g>
      <Haze x={130} rx={210} y={191} ry={9} k={0.4} />
      <Haze x={570} rx={200} y={191} ry={9} k={0.4} />

      {/* O candeeiro na água: a coluna quente quebrada, que o rio grosso devolve mais baça. */}
      <g style={fade([1, 0.95, 0.9, 0.75, 0.7, 0.9][step])}>
        <path d={LAMP_MIRROR} fill={WARM} opacity={0.5} />
        <path d={LAMP_CORE} fill="#FFE9BE" opacity={0.75} />
      </g>
      <Drops sets={DROPS} step={step} />
    </g>
  )
}
