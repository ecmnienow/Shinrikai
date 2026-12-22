import type { CSSProperties, ReactNode } from 'react'
import { add, at, blob, frame, noise, num, polar, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { limb } from '../kinkakuji/trees'
import { PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'

/**
 * Moldura de Flüelen: o que está colado em quem olha, da sacada de um chalé na encosta. À esquerda a bétula, com o
 * tronco branco de lenticelas e cicatrizes pretas saindo pelo alto e os galhos que entram pelo canto e pendem com as
 * folhas uma a uma; à direita os três abetos, escalonados em distância, de ramos em camadas que descem e reviram a ponta, com
 * a cortina de raminhos pendentes, as pinhas e o tronco; no canto de baixo à direita a quina do parapeito de tábuas
 * recortadas (corações e gotas, à moda do Oberland) com a floreira pendurada por fora.
 * O sol vem do alto, da esquerda e de trás de quem olha.
 *
 * Primavera: bétula de folha nova com os amentos, pontas verde-claras nos abetos, gerânios começando. Verão: tudo
 * cheio. Outono: bétula dourada, urze e crisântemos na floreira. Inverno: galhos nus com neve e os amentos de inverno,
 * neve em cada ramo dos abetos, ramos de abeto e pinhas na floreira.
 */
const vars = (o: Record<string, string | number>) => o as CSSProperties
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const towards = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const line = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
const poly = (ps: Pt[]) => `${line(ps)}Z`
const curve = (c: Pt[]) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`
// Traço de comprimento zero: com strokeLinecap round vira um ponto, e centenas cabem num path só.
const fleck = ([x, y]: Pt) => `M${num(x)} ${num(y)}h.01`
const local = (c: Pt, deg: number, x: number, y: number): Pt => add(c, add(polar(x, deg), polar(y, deg + 90)))
const lens = (c: Pt, len: number, deg: number, w: number, belly = 0.45) =>
  `M${pt(c)}Q${pt(local(c, deg, len * belly, -w))} ${pt(local(c, deg, len, 0))}Q${pt(local(c, deg, len * belly, w))} ${pt(c)}Z`
const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('')}`
const inside = ([x, y]: Pt, rx: number, ry: number, seed: number): Pt => {
  const d = Math.sqrt(noise(seed + 1))
  return [x + Math.cos(noise(seed) * 2 * Math.PI) * rx * d, y + Math.sin(noise(seed) * 2 * Math.PI) * ry * d]
}

export function Sway({ at: [x, y], dur, deg, lag, children }: { at: Pt; dur: number; deg: number; lag: number; children: ReactNode }) {
  return (
    <g className="fl-front-sway" style={vars({ transformOrigin: `${num(x)}px ${num(y)}px`, '--deg': `${deg}deg`, animationDuration: `${dur}s`, animationDelay: `${-lag}s` })}>
      {children}
    </g>
  )
}

/* ------------------------------------------------------------- Bétula ------------------------------------------------------------- */

const TRUNK: Pt[] = [[38, 780], [28, 520], [24, 250], [-4, -30]]
const TRUNK_R: Pt = [24, 13]
// Ponto do tronco na fração t da altura e u do raio (-1 a borda da esquerda, ao sol; 1 a da direita, na sombra).
const onTrunk = (t: number, u: number): Pt => {
  const [x, y] = at(TRUNK, t)
  const { nx, ny } = frame(TRUNK, Math.min(0.99, Math.max(0.01, t)))
  const r = lerp(TRUNK_R[0], TRUNK_R[1], t) * u
  return [x + nx * r, y + ny * r]
}
const trunkBand = (u0: number, u1: number) => poly([...samples(12).map((t) => onTrunk(t, u0)), ...samples(12).reverse().map((t) => onTrunk(t, u1))])
const BARK = {
  body: limb(TRUNK, TRUNK_R[0], TRUNK_R[1]),
  shade: trunkBand(0.2, 1.02),
  deep: trunkBand(0.66, 1.02),
  gleam: trunkBand(-1.02, -0.72),
  // Lenticelas: riscos de través, em lente de pontas finas; umas poucas são largas.
  marks: Array.from({ length: 150 }, (_, k) => {
    const t = 0.14 + noise(k + 100) * 0.84
    const u = noise(k + 400) * 1.8 - 0.98
    const end = Math.min(1, u + 0.1 + noise(k + 700) ** 2 * 0.7)
    const thick = (k % 6 ? 0.0009 : 0.0028) * (0.6 + noise(k + 800))
    return `M${pt(onTrunk(t, u))}Q${pt(onTrunk(t - thick, (u + end) / 2))} ${pt(onTrunk(t + (noise(k + 850) - 0.5) * 0.003, end))}Q${pt(onTrunk(t + thick, (u + end) / 2))} ${pt(onTrunk(t, u))}Z`
  }).join(''),
  // Cicatrizes dos galhos caídos: o nó preto com as duas sobrancelhas que descem para os lados.
  scars: [[0.3, 0.1], [0.47, -0.35], [0.62, 0.3], [0.8, -0.1]].map(([t, u], k) => {
    const c = onTrunk(t, u)
    const r = 3.4 - k * 0.3
    return {
      knot: blob(c, r, r * 0.7, 900 + k, 0.3),
      brows: `M${pt(add(c, [-r * 2.2, r * 2.4]))}Q${pt(add(c, [-r * 1.1, -r * 0.4]))} ${pt(add(c, [0, -r * 0.8]))}Q${pt(add(c, [r * 1.1, -r * 0.4]))} ${pt(add(c, [r * 2, r * 2.1]))}`,
    }
  }),
  // Pé do tronco: a casca velha, preta e fendida em losangos, mais cerrada para baixo.
  rough: Array.from({ length: 46 }, (_, k) => {
    const t = 0.26 * noise(k + 1000) ** 1.6
    return blob(onTrunk(t, noise(k + 1100) * 2 - 1), 2 + noise(k + 1200) * 3 * (1 - t * 3), 5 + noise(k + 1300) * 9, 1400 + k, 0.5, (noise(k + 1500) - 0.5) * 24)
  }).join(''),
  // Papel da casca que se solta e enrola, com a sombra embaixo.
  curls: Array.from({ length: 7 }, (_, k) => {
    const p = onTrunk(0.2 + noise(k + 1600) * 0.7, noise(k + 1650) * 1.2 - 0.8)
    return `M${pt(p)}q${num(5 + noise(k + 1700) * 4)} -1 ${num(7 + noise(k + 1700) * 5)} 2.4q-1.6 2 -3.4 0.6`
  }).join(''),
  blush: Array.from({ length: 9 }, (_, k) => blob(onTrunk(0.2 + noise(k + 1800) * 0.75, noise(k + 1850) * 1.2 - 0.8), 5 + noise(k + 1900) * 5, 10 + noise(k + 1950) * 16, 2000 + k, 0.5)).join(''),
  // Sombra das folhas no alto do tronco.
  dapple: Array.from({ length: 12 }, (_, k) => blob(onTrunk(0.5 + noise(k + 2600) * 0.45, noise(k + 2650) * 1.6 - 0.8), 5 + noise(k + 2700) * 6, 7 + noise(k + 2750) * 12, 2800 + k, 0.6, noise(k + 2850) * 60)).join(''),
  algae: Array.from({ length: 8 }, (_, k) => blob(onTrunk(noise(k + 2050) * 0.3, 0.1 + noise(k + 2100) * 0.8), 4 + noise(k + 2150) * 4, 8 + noise(k + 2200) * 10, 2250 + k, 0.6)).join(''),
  snow: Array.from({ length: 9 }, (_, k) => blob(onTrunk(noise(k + 2300) * 0.5, -0.95 + noise(k + 2350) * 0.3), 2.4 + noise(k + 2400) * 2.4, 6 + noise(k + 2450) * 9, 2500 + k, 0.5)).join(''),
}

/*
 * Folha da bétula: em losango de base larga e ponta comprida, de serrilha dupla. PROFILE é a meia largura ao longo do
 * eixo [fração do comprimento, fração de largura]; os pontos pares são os dentes.
 */
const PROFILE: Pt[] = [[0, 0], [0.08, 0.3], [0.17, 0.36], [0.27, 0.46], [0.37, 0.38], [0.47, 0.36], [0.57, 0.25], [0.67, 0.22], [0.77, 0.12], [0.87, 0.09], [1, 0]]
const birchLeaf = (c: Pt, len: number, deg: number, tilt: number) => {
  const half = (side: number) => PROFILE.map(([t, w]) => local(c, deg, len * t, side * tilt * len * w))
  return poly([...half(-1), ...half(1).reverse().slice(1)])
}
const birchRibs = (c: Pt, len: number, deg: number, tilt: number) =>
  `M${pt(c)}L${pt(local(c, deg, len * 0.92, 0))}${[0.16, 0.32, 0.48, 0.64].flatMap((t) => [-1, 1].map((side) => `M${pt(local(c, deg, len * t, 0))}L${pt(local(c, deg, len * (t + 0.14), side * tilt * len * 0.3 * (1 - t)))}`)).join('')}`

/*
 * Galhos que entram pelo canto de cima: de cada um pendem os raminhos compridos (a bétula-pendente), com as folhas
 * alternadas de pecíolo fino, em duas camadas (a de trás na sombra, a da frente ao sol). k é o tamanho: os de trás são
 * menores e esmaecidos. Na primavera os amentos amarelos pendem das pontas; no inverno ficam os de inverno, curtos e
 * duros, aos pares.
 */
type Bough = { c: Pt[]; r: Pt; n: number; seed: number; len: Pt; k: number }
const BOUGHS: Bough[] = [
  { c: [[-10, 150], [40, 150], [84, 176], [112, 224]], r: [4, 1.2], n: 6, seed: 3000, len: [40, 76], k: 0.74 },
  { c: [[90, -12], [150, 14], [230, 6], [322, 44]], r: [4.4, 1.2], n: 8, seed: 3200, len: [50, 100], k: 0.76 },
  { c: [[-10, 34], [70, 4], [170, 30], [262, 92]], r: [7, 1.6], n: 10, seed: 3400, len: [70, 138], k: 1 },
  { c: [[-10, 92], [44, 84], [108, 112], [166, 174]], r: [5.6, 1.4], n: 8, seed: 3600, len: [60, 104], k: 1.05 },
]
const grow = ({ c, r, n, seed, len, k }: Bough) => {
  // slot é a camada (trás, frente) e o tom; stay, a folha que ainda não caiu no outono.
  const leaves: { d: string; rib: string; stem: string; slot: number; stay: boolean }[] = []
  const out = { twigs: [] as string[], catkins: [] as string[], buds: [] as string[], snow: [] as string[] }
  const leaf = (p: Pt, a0: number, id: number) => {
    const a = a0 + (90 - a0) * 0.45 + (noise(id) - 0.5) * 30
    const base = add(p, polar((4 + noise(id + 1) * 3) * k, a0))
    const size = (10 + noise(id + 2) * 4.5) * k
    const tilt = 0.5 + noise(id + 3) * 0.5
    leaves.push({ d: birchLeaf(base, size, a, tilt), rib: birchRibs(base, size, a, tilt), stem: `M${pt(p)}L${pt(base)}`, slot: (noise(id + 4) < 0.4 ? 0 : 3) + Math.floor(noise(id + 5) * 3), stay: noise(id + 8) < 0.68 })
  }
  for (let j = 0; j < n; j++) {
    const from = at(c, 0.1 + (0.9 * (j + noise(seed + j) * 0.7)) / n)
    const l = lerp(len[0], len[1], noise(seed + j + 20))
    const drift = (noise(seed + j + 30) - 0.25) * 22
    const twig: Pt[] = [from, add(from, [5 + drift * 0.3, l * 0.1]), add(from, [drift * 0.9, l * 0.5]), add(from, [drift, l])]
    out.twigs.push(curve(twig))
    const nodes = Math.round(l / (7.6 * k))
    for (let m = 1; m <= nodes; m++) {
      const p = at(twig, m / nodes)
      const id = seed * 7 + j * 131 + m * 17
      const side = m % 2 ? 1 : -1
      leaf(p, 90 + side * (40 + noise(id + 6) * 30), id)
      // Raminho de lado, de três folhas.
      if (noise(id + 7) < 0.34 && m < nodes - 1) {
        const end = add(p, polar((12 + noise(id + 8) * 10) * k, 90 - side * (34 + noise(id + 9) * 20)))
        out.twigs.push(`M${pt(p)}L${pt(end)}`)
        leaf(towards(p, end, 0.55), 90 + side * 60, id + 40)
        leaf(end, 90 - side * 50, id + 50)
        leaf(end, 90 + side * 10, id + 60)
      }
    }
    const tip = twig[3]
    if (noise(seed + j + 40) < 0.6) {
      const hang = (16 + noise(seed + j + 50) * 9) * k
      out.catkins.push(`M${pt(tip)}q1.4 ${num(hang * 0.5)} -0.6 ${num(hang)}`)
    }
    out.buds.push(`M${pt(tip)}l${num(-2 * k)} ${num(6.4 * k)}M${pt(tip)}l${num(2.4 * k)} ${num(5.6 * k)}`)
    out.snow.push(blob(add(from, [0, -r[1] - 1]), 4 + noise(seed + j + 60) * 4, 1.6 + noise(seed + j + 70), seed + j * 3 + 80, 0.4))
  }
  const top = samples(10).map((t): Pt => add(at(c, t), [0, -lerp(r[0], r[1], t) * 0.9]))
  const lid = top.map(([x, y], i): Pt => [x, y - (1.2 + r[0] * 0.5) * (0.3 + 0.7 * Math.sin((Math.PI * i) / 10)) * (0.7 + noise(seed + i + 90) * 0.6)]).reverse()
  return { ...out, leaves, wood: limb(c, r[0], r[1] * 0.5), gleam: line(top.slice(1, 9)), lid: `${line(top)}L${lid.map(pt).join('L')}Z` }
}
const BIRCH = BOUGHS.map(grow)
const BIRCH_LEAF = [['#6E962E', '#8CB63C', '#AACE50'], ['#9CC646', '#B8DC5C', '#D6EC84'], ['#2E6426', '#3C7A2C', '#4C8C34'], ['#5A9E38', '#74B646', '#9CD060'], ['#B87A16', '#D0921C', '#DCA428'], ['#EAB42A', '#F6CC40', '#FCE272']]
const BIRCH_WOOD = ['#4A3836', '#46363A', '#4A3832', '#3E3238']

export function Birch({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  const haze = PALETTE.haze[s]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fl-frame-birch')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
          <stop offset="0.5" stopColor="#B8B4C4" stopOpacity={0} />
          <stop offset="1" stopColor="#3A3848" stopOpacity={0.5} />
        </linearGradient>
      </defs>
      {BIRCH.map((b, i) => {
        const { k, c } = BOUGHS[i]
        // No outono a copa já rareou: caiu uma folha em cada três.
        const leaves = s === 2 ? b.leaves.filter((l) => l.stay) : b.leaves
        const tone = (hex: string) => (k < 1 ? mix(hex, haze, 0.3) : hex)
        return (
          <Sway key={i} at={c[0]} dur={7 + i * 1.3} deg={0.5 + (i % 2) * 0.25} lag={i * 2.1}>
            <path d={b.wood} fill={tone(BIRCH_WOOD[s])} />
            <path d={b.gleam} fill="none" stroke={tone('#B8A49A')} strokeWidth={0.8 * k} opacity={0.7} />
            <path d={b.twigs.join('')} fill="none" stroke={tone(BIRCH_WOOD[s])} strokeWidth={0.9 * k} strokeLinecap="round" />
            {winter ? (
              <g>
                <path d={b.buds.join('')} fill="none" stroke={tone('#6A4A44')} strokeWidth={1.8 * k} strokeLinecap="round" />
                <path d={b.lid} fill={SNOW} />
                <path d={b.gleam} fill="none" stroke={SNOW_SHADE} strokeWidth={0.7} opacity={0.8} />
                <path d={b.snow.join('')} fill={SNOW} />
              </g>
            ) : (
              <g>
                <path d={leaves.map((l) => l.stem).join('')} fill="none" stroke={tone(['#8AA83A', '#4E7A30', '#B8862A'][s])} strokeWidth={0.6 * k} />
                {[0, 1, 2, 3, 4, 5].map((slot) => <path key={slot} d={leaves.filter((l) => l.slot === slot).map((l) => l.d).join('')} fill={tone(BIRCH_LEAF[s * 2 + Math.floor(slot / 3)][slot % 3])} />)}
                <path d={leaves.map((l) => l.rib).join('')} fill="none" stroke={tone(['#F0F8B8', '#B8DC84', '#FFF0A8'][s])} strokeWidth={0.35 * k} opacity={0.6} />
                {s === 0 && <path d={b.catkins.join('')} fill="none" stroke={tone('#B89A3E')} strokeWidth={2.8 * k} strokeLinecap="round" />}
                {s === 0 && <path d={b.catkins.join('')} fill="none" stroke={tone('#EAD47A')} strokeWidth={2 * k} strokeDasharray="1 1.3" />}
              </g>
            )}
          </Sway>
        )
      })}
      <path d={BARK.body} fill={winter ? '#E6E8EA' : '#EFEBE1'} />
      <path d={BARK.blush} fill="#E2B89A" opacity={0.22} />
      <path d={BARK.shade} fill="#6E6C88" opacity={0.36} />
      <path d={BARK.deep} fill="#3E3C58" opacity={0.42} />
      <path d={BARK.body} fill={def.url('fl-frame-birch')} />
      {!winter && <path d={BARK.dapple} fill="#4E5478" opacity={0.26} />}
      <path d={BARK.gleam} fill="#FFFFFF" opacity={0.7} />
      <path d={BARK.marks} fill="#2A2424" opacity={0.85} />
      <path d={BARK.curls} fill="none" stroke="#3A3434" strokeWidth={1.6} strokeLinecap="round" opacity={0.5} transform="translate(0.6 1.2)" />
      <path d={BARK.curls} fill="none" stroke="#FFFDF6" strokeWidth={1.3} strokeLinecap="round" />
      {BARK.scars.map((scar, i) => (
        <g key={i}>
          <path d={scar.brows} fill="none" stroke="#221E1E" strokeWidth={1.7 - i * 0.2} strokeLinecap="round" />
          <path d={scar.knot} fill="#1C1818" />
        </g>
      ))}
      <path d={BARK.rough} fill="#2C2624" />
      <path d={BARK.rough} fill="none" stroke="#6A625C" strokeWidth={0.5} opacity={0.6} transform="translate(-0.8 -0.6)" />
      {winter ? <path d={BARK.snow} fill={SNOW} /> : <path d={BARK.algae} fill="#6E8A3A" opacity={0.3} />}
    </g>
  )
}

/* ------------------------------------------------------------- Abetos ------------------------------------------------------------- */

/*
 * Abeto-vermelho (Picea abies): os ramos saem do tronco em andares, descem, e a ponta revira para cima; de cada um pende
 * a cortina de raminhos. Cada ramo é a massa escura de baixo (com as agulhas eriçadas nas pontas), a faixa de cima ao
 * sol e o brilho nas agulhas; os da esquerda pegam o sol, os da direita ficam na sombra, e os que vêm para quem olha
 * caem mais. As pinhas pendem das pontas dos ramos de cima.
 */
type Fir = { apex: Pt; foot: number; w: number; tiers: number; seed: number; haze: number }
const FIRS: Fir[] = [
  { apex: [1082, 540], foot: 790, w: 78, tiers: 11, seed: 4000, haze: 0.07 },
  { apex: [1156, 392], foot: 800, w: 108, tiers: 14, seed: 5000, haze: 0.03 },
  { apex: [1278, 30], foot: 820, w: 226, tiers: 22, seed: 6000, haze: 0 },
]
// [direção e alcance de lado, queda a mais]: esquerda, direita e os dois que vêm para cá.
const SIDES: Pt[] = [[-1, 0], [0.96, 0], [-0.4, 0.3], [0.34, 0.34]]
const fir = ({ apex: [ax, ay], foot, w, tiers, seed }: Fir) => Array.from({ length: tiers }, (_, i) => {
  const t = 1 - i / tiers
  // Os andares se apertam para a ponta e não são regulares: uns mais juntos, uns ramos mais compridos.
  const gap = ((foot - ay) * 1.35 * t ** 0.35) / tiers
  const base = lerp(ay, foot, t ** 1.35) + (noise(seed + i + 7) - 0.5) * gap * 0.5
  const reach = w * t ** 0.85 * (0.74 + noise(seed + i) * 0.42)
  const slope = lerp(-0.1, 0.36, t)
  const tier = { dark: '', bristles: '', lit: '', dim: '', gleam: '', glints: '', tips: '', snow: '', snowShade: '', cones: [] as Pt[] }
  SIDES.forEach(([dx, fall], b) => {
    const id = seed + i * 53 + b * 211
    // Um em cada três dos ramos que vêm para cá falta: pela brecha se veem o tronco e o miolo escuro.
    if (fall && noise(id + 5) < 0.34) return
    const x1 = dx * reach * (0.9 + noise(id) * 0.2)
    const [len, dir] = [Math.abs(x1) / Math.abs(dx), Math.sign(dx)]
    // Os que vêm para cá nascem entre dois andares e tapam o tronco.
    const oy = base + (fall ? gap * 0.5 : 0)
    const spine = (u: number): Pt => [ax + x1 * u, oy + len * (slope + fall) * (1.6 * u - 1.05 * u ** 3) + (noise(id + 1) - 0.5) * 6]
    const top = (u: number): Pt => add(spine(u), [0, -Math.max(1.2, len * 0.055 * (1 - u))])
    // Contorno do ramo com a cortina de raminhos de comprimento k (1 a inteira, menos as faixas de luz).
    const mass = (k: number, fingers: number, salt: number) => {
      const hang = Array.from({ length: fingers }, (_, f) => {
        const [ua, ub] = [f / fingers, (f + 1) / fingers]
        const uc = (ua + ub) / 2 + (noise(id + salt + f) - 0.5) * 0.3 / fingers
        const h = (len * 0.33 * (1 - 0.85 * uc ** 2.5) * (0.5 + noise(id + salt + f + 40) * 0.9) + 3) * k
        return { a: add(spine(ub), [0, 1.5 * k]), b: add(spine(ua), [0, 1.5 * k]), tip: add(spine(uc), [-dir, h]), h }
      }).reverse()
      return {
        hang,
        d: `${line(samples(8).map(top))}L${pt(add(spine(1), [dir * 5, 1]))}${hang.map(({ a, b, tip, h }) => `L${pt(a)}Q${num(lerp(a[0], tip[0], 0.15))} ${num(tip[1] - h * 0.2)} ${pt(tip)}Q${num(lerp(b[0], tip[0], 0.15))} ${num(tip[1] - h * 0.2)} ${pt(b)}`).join('')}Z`,
      }
    }
    const fingers = Math.max(3, Math.round(Math.abs(x1) / 8.5))
    const full = mass(1, fingers, 2)
    tier.dark += full.d
    // Agulhas em espinha na metade de baixo de cada raminho e eriçadas ao longo do lombo do ramo.
    tier.bristles += full.hang.map(({ tip, h }) => Array.from({ length: Math.floor((h * 0.6) / 3.4) }, (_, m) => `M${num(tip[0] - 3.6)} ${num(tip[1] - m * 3.4 - 0.4)}l3.6 -3l3.6 3`).join('')).join('')
      + samples(Math.max(1, Math.round(Math.abs(x1) / 3.2))).map((u, m) => `M${pt(top(u))}l${num(dir * (0.4 + noise(id + m + 1100) * 2.4))} ${num(-1.4 - noise(id + m + 1200) * 2.2)}`).join('')
    const sun = mass(0.5, Math.max(3, Math.round(fingers * 0.8)), 90).d
    if (dir < 0) {
      tier.lit += sun
      tier.gleam += mass(0.2, fingers + 1, 170).d
    } else tier.dim += sun
    tier.glints += Array.from({ length: Math.round(Math.abs(x1) / (dir < 0 ? 2.2 : 5)) }, (_, m) => {
      const [x, y] = add(top(noise(id + m + 300)), [0, 1 + noise(id + m + 500) * len * 0.12])
      return `M${num(x)} ${num(y)}l${num(-1.2)} ${num(3.4 + noise(id + m + 700) * 2)}`
    }).join('')
    tier.tips += full.hang.map(({ tip }) => `M${pt(add(tip, [0, -4]))}v3.4`).join('')
    const lump = samples(9).map((u, m): Pt => add(top(0.06 + u * 0.92), [0, -(3 + len * 0.09) * Math.sin(Math.PI * u) ** 0.6 * (0.7 + noise(id + m + 900) * 0.6)]))
    const bed = samples(9).map((u) => add(top(0.06 + u * 0.92), [0, 1.4])).reverse()
    tier.snow += `${line(lump)}L${bed.map(pt).join('L')}Z`
    tier.snowShade += line(bed)
    if (Math.abs(dx) > 0.9 && t < 0.56 && t > 0.1 && noise(id + 11) < 0.5) tier.cones.push(...[0.7, 0.86].filter((_, m) => noise(id + 12 + m) < 0.6).map((u) => add(spine(u), [0, 2])))
  })
  return tier
})
const firCore = ({ apex: [ax, ay], foot, w }: Fir) =>
  poly([...samples(8).map((t): Pt => [ax - w * 0.3 * t ** 0.85, lerp(ay + 20, foot, t ** 1.35)]), ...samples(8).reverse().map((t): Pt => [ax + w * 0.3 * t ** 0.85, lerp(ay + 20, foot, t ** 1.35)])])
const FIR_ART = FIRS.map((f) => ({ ...f, core: firCore(f), tiers: fir(f) }))
const FIR_DARK = ['#0C2416', '#0A2014', '#0E2214', '#10221E']
const FIR_MID = ['#1E4A28', '#1A4224', '#20401F', '#22382E']
const FIR_LIT = ['#4C8438', '#3E7432', '#55762E', '#4A6A50']
const BARK_FIR = ['#5A4436', '#564234', '#5A4232', '#4E4040']

function Cone({ c: [x, y], k }: { c: Pt; k: number }) {
  return (
    <g>
      <path d={blob([x, y + 9 * k], 3 * k, 9 * k, Math.round(x + y), 0.12)} fill="#7A4E28" />
      <path d={blob([x - 0.9 * k, y + 8.4 * k], 1.3 * k, 7.4 * k, Math.round(x - y), 0.1)} fill="#C0884A" opacity={0.75} />
      <path d={Array.from({ length: 6 }, (_, m) => `M${num(x - 2.8 * k)} ${num(y + (2.4 + m * 2.6) * k)}l${num(2.8 * k)} ${num(1.7 * k)}l${num(2.8 * k)} ${num(-1.7 * k)}`).join('')} fill="none" stroke="#3E2412" strokeWidth={0.5 * k} />
    </g>
  )
}

export function Firs({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  return (
    <g>
      {FIR_ART.map(({ apex: [ax, ay], foot, w, seed, haze, core, tiers }, n) => {
        const tone = (hex: string) => mix(hex, PALETTE.haze[s], haze)
        const k = w / 244
        return (
          <g key={n}>
            {/* Sombra própria: escurece do lado do sol (alto, à esquerda) para o de baixo e da direita. */}
            <defs>
              <linearGradient id={def.id(`fl-frame-fir${n}`)} x1={ax - w * 0.7} y1={ay} x2={ax + w * 0.5} y2={ay + (foot - ay) * 0.8} gradientUnits="userSpaceOnUse">
                <stop offset="0.2" stopColor="#06141C" stopOpacity={0} />
                <stop offset="1" stopColor="#06141C" stopOpacity={0.62 - haze} />
              </linearGradient>
            </defs>
            {/* Miolo escuro, o tronco com a casca em escamas e a flecha da ponta. */}
            <path d={core} fill={tone(shade(FIR_DARK[s], 0.7))} />
            <path d={poly([[ax - 1, ay], [ax - w * 0.06, foot], [ax + w * 0.06, foot], [ax + 1, ay]])} fill={tone(BARK_FIR[s])} />
            <path d={poly([[ax - 1, ay], [ax - w * 0.06, foot], [ax - w * 0.025, foot], [ax, ay]])} fill={tone('#8A7058')} opacity={0.6} />
            <path d={Array.from({ length: 60 }, (_, m) => {
              const v = noise(seed + m + 40)
              return `M${num(ax + (noise(seed + m + 100) - 0.5) * w * 0.1 * v)} ${num(lerp(ay, foot, v))}v${num(3 + noise(seed + m + 160) * 5)}`
            }).join('')} fill="none" stroke={tone('#2E221C')} strokeWidth={0.9} opacity={0.7} />
            <path d={`M${num(ax)} ${num(ay + 26)}V${num(ay - 26 * k)}${[0.2, 0.45, 0.7].map((v) => `M${num(ax)} ${num(ay - 26 * k * v + 20)}l${num(-9 * k * (1 - v))} ${num(-7 * k)}M${num(ax)} ${num(ay - 26 * k * v + 20)}l${num(9 * k * (1 - v))} ${num(-7 * k)}`).join('')}`} fill="none" stroke={tone(FIR_MID[s])} strokeWidth={2.2 * k + 0.6} strokeLinecap="round" />
            {tiers.map((tier, i) => (
              <g key={i}>
                <path d={tier.dark} fill={tone(FIR_DARK[s])} />
                <path d={tier.bristles} fill="none" stroke={tone(FIR_DARK[s])} strokeWidth={1} strokeLinecap="round" />
                <path d={tier.dim} fill={tone(shade(FIR_MID[s], 0.62))} />
                <path d={tier.lit} fill={tone(FIR_MID[s])} />
                <path d={tier.gleam} fill={tone(FIR_LIT[s])} opacity={0.75} />
                <path d={tier.glints} fill="none" stroke={tone(FIR_LIT[s])} strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
                {/* Brotos de maio: a ponta verde-clara de cada raminho. */}
                {s === 0 && <path d={tier.tips} fill="none" stroke={tone('#9CD25A')} strokeWidth={1.6 * k + 0.8} strokeLinecap="round" opacity={0.8} />}
                {tier.cones.map((c, j) => <Cone key={j} c={c} k={0.4 + k * 0.4} />)}
                {winter && <path d={tier.snow} fill={tone('#8EA4C6')} transform="translate(0 3)" />}
                {winter && <path d={tier.snow} fill={tone(SNOW)} />}
                {winter && <path d={tier.snowShade} fill="none" stroke={tone(SNOW_SHADE)} strokeWidth={1.4} strokeLinecap="round" />}
              </g>
            ))}
            <path d={tiers.map((tier) => tier.dark + tier.snow).join('')} fill={def.url(`fl-frame-fir${n}`)} />
          </g>
        )
      })}
    </g>
  )
}

/* ------------------------------------------------------------- Sacada ------------------------------------------------------------- */

/*
 * Quina do parapeito da sacada, vista por dentro. Do pilar do canto saem dois lanços: um foge para a direita, o outro vem
 * para quem olha e sai por baixo do quadro. Um Run leva a fração t do lanço e a altura h (px junto do pilar) à tela.
 * As tábuas são recortadas na junta: um coração em cima e uma gota embaixo, por onde se vê o lago.
 */
const POST: Pt = [1040, 744]
type Run = (t: number, h: number) => Pt
const run = (to: Pt, growth: number): Run => (t, h) => {
  const [x, y] = towards(POST, to, t)
  return [x, y - h * lerp(1, growth, t)]
}
const band = (f: Run, h0: number, h1: number, t0 = 0, t1 = 1.1) => poly([f(t0, h0), f(t1, h0), f(t1, h1), f(t0, h1)])
const HEART = samples(18).map((u): Pt => {
  const a = u * 2 * Math.PI
  return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]
})
const DROP = samples(14).map((u): Pt => {
  const a = u * 2 * Math.PI
  return [Math.sin(a) * (0.5 - 0.5 * Math.cos(a)) * 0.9, Math.cos(a)]
})
const cut = (f: Run, shape: Pt[], t: number, h: number, r: number, kt: number, shift = 0) => poly(shape.map(([x, y]) => f(t + (x * r + shift) * kt, h + y * r)))
const parapet = (f: Run, boards: number, kt: number, seed: number) => {
  const joints = samples(boards).slice(1, -1).map((u) => u * 1.1)
  const holes = (shift: number) => joints.map((t) => cut(f, HEART, t, 60, 9.5, kt, shift) + cut(f, DROP, t, 32, 9, kt, shift)).join('')
  return {
    f,
    boards: band(f, -40, 86) + holes(0),
    // Espessura da tábua no recorte: a meia-lua clara que sobra entre o furo e ele mesmo deslocado.
    edge: holes(0) + holes(2.4),
    joints: joints.map((t) => [[-40, 22], [42, 49], [70, 86]].map(([h0, h1]) => `M${pt(f(t, h0))}L${pt(f(t, h1))}`).join('')).join(''),
    grain: Array.from({ length: boards * 5 }, (_, k) => {
      const t = ((k + 0.5 + (noise(seed + k) - 0.5) * 0.5) / (boards * 5)) * 1.1
      const [h0, h1] = [noise(seed + k + 50) * 40 - 30, 50 + noise(seed + k + 100) * 34]
      return `M${pt(f(t, h0))}Q${pt(f(t + (noise(seed + k + 150) - 0.5) * 6 * kt, (h0 + h1) / 2))} ${pt(f(t, h1))}`
    }).join(''),
    knots: Array.from({ length: boards }, (_, k) => blob(f(((k + 0.5) / boards) * 1.1, 6 + noise(seed + k + 200) * 36), 2.4, 3.4, seed + k + 250, 0.3)).join(''),
    under: band(f, 78, 86),
    rail: band(f, 86, 96, -0.02, 1.12),
    railShade: band(f, 86, 89, -0.02, 1.12),
    top: band(f, 96, 104, -0.02, 1.12),
    wear: Array.from({ length: 6 }, (_, k) => `M${pt(f(noise(seed + k + 300) * 0.9, 100))}L${pt(f(noise(seed + k + 300) * 0.9 + 0.1, 100.4))}`).join(''),
    snow: `${line(samples(14).map((u) => f(u * 1.12 - 0.02, 103)))}L${samples(14).reverse().map((u, k) => pt(f(u * 1.12 - 0.02, 106 + 5 * (0.5 + noise(seed + k + 350) * 0.8)))).join('L')}Z`,
  }
}
const FAR = parapet(run([1300, 706], 0.86), 10, 1 / 262, 7000)
const NEAR = parapet(run([952, 872], 1.7), 3, 1 / 250, 7500)
const WOOD = ['#7A4A26', '#764824', '#74442A', '#6A4630']
const WOOD_LIGHT = ['#C08A4C', '#BC8648', '#B87E46', '#AE8A66']
const WOOD_DARK = ['#3E2412', '#3A2210', '#3A2012', '#34221A']

/*
 * Floreira, pendurada por fora do lanço da direita: o que passa por cima do corrimão. spot leva a fração do lanço e a
 * altura ao ponto; as plantas nascem em 100 (a borda da floreira) e sobem.
 */
const spot = FAR.f
const along = (k: number, n: number, seed: number) => 0.07 + ((k + noise(seed + k) * 0.8) / n) * 1.02
// Gerânios: folhas redondas de borda ondulada, com o anel escuro, e as umbelas de florzinhas de cinco pétalas.
const GERANIUM = {
  leaves: Array.from({ length: 64 }, (_, k) => {
    const c = spot(along(k, 64, 7800), 94 + noise(k + 7900) ** 1.4 * 40)
    return { c, r: 6 + noise(k + 8000) * 4, tilt: 0.55 + noise(k + 8100) * 0.4, rot: noise(k + 8200) * 60 - 30, tone: k % 3 }
  }),
  heads: Array.from({ length: 19 }, (_, k) => {
    const t = along(k, 19, 8300)
    const c = spot(t, 112 + noise(k + 8400) * 38 - (k % 5 === 4 ? 26 : 0))
    return { c, base: spot(t + (noise(k + 8500) - 0.5) * 0.03, 98), r: 8 + noise(k + 8600) * 4, pink: k % 6 === 2, seed: 8700 + k * 40 }
  }),
}
const floret = (c: Pt, r: number, face: number) => [0, 72, 144, 216, 288].map((d) => lens(c, r, face + d, r * 0.42, 0.6)).join('')
const umbel = ({ c, r, seed }: { c: Pt; r: number; seed: number }, from: number, to: number) =>
  Array.from({ length: to - from }, (_, m) => floret(inside(c, r, r * 0.8, seed + (from + m) * 3), 3.2 + noise(seed + from + m + 30), noise(seed + from + m + 60) * 72)).join('')
// Urze: moitas de hastes finas em leque, com os sininhos miúdos nos dois terços de cima.
const HEATHER = Array.from({ length: 6 }, (_, k) => {
  const base = spot(0.1 + k * 0.2 + noise(k + 9000) * 0.04, 98)
  const stems = Array.from({ length: 26 }, (_, m) => {
    const a = -90 + (noise(k * 40 + m + 9100) - 0.5) * 96
    const l = 20 + noise(k * 40 + m + 9300) * 18
    return [base, add(base, polar(l * 0.5, a + 8)), add(base, polar(l, a))] as Pt[]
  })
  return {
    stems: stems.map(([a, b, c]) => `M${pt(a)}Q${pt(b)} ${pt(c)}`).join(''),
    bells: [0, 1, 2].map((tone) => stems.flatMap(([a, , c], m) => samples(7).slice(2).filter((_, j) => (m + j) % 3 === tone).map((u) => fleck(add(towards(a, c, u), [(noise(m * 9 + u * 50 + k) - 0.5) * 2.4, 0])))).join('')),
  }
})
// Crisântemos: o pompom de pétalas finas em duas voltas, sobre as folhas recortadas.
const MUMS = Array.from({ length: 8 }, (_, k) => {
  const c = spot(0.2 + k * 0.118 + noise(k + 9500) * 0.03, 110 + noise(k + 9600) * 16)
  const r = 8 + noise(k + 9700) * 3.4
  const ring = (n: number, size: number, turn: number) => Array.from({ length: n }, (_, m) => lens(c, size, (m / n) * 360 + turn, size * 0.17, 0.6)).join('')
  return { c, r, outer: ring(22, r, 0), inner: ring(16, r * 0.66, 11), rust: k % 3 === 1, leaves: [-1, 1].map((d) => blob(add(c, [d * r * 0.8, r * 0.9]), r * 0.7, r * 0.4, 9800 + k * 2 + d, 0.7, d * 25)).join('') }
})
// Ramos de abeto deitados na floreira no inverno: a haste, as agulhas em espinha, a neve por cima e duas pinhas.
const SPRAYS = Array.from({ length: 13 }, (_, k) => {
  const from = spot(along(k, 13, 10000), 99)
  const a = (k % 2 ? -22 : -158) + (noise(k + 10100) - 0.5) * 50
  const l = 30 + noise(k + 10200) * 22
  const p = (u: number) => add(from, add(polar(l * u, a), [0, -Math.sin(u * Math.PI) * 4]))
  return {
    stem: line(samples(6).map(p)),
    needles: samples(Math.round(l / 2.4)).slice(1).map((u) => [-58, 58].map((d) => `M${pt(p(u))}l${pt(polar(6.4 * (1.1 - u * 0.5), a + d))}`).join('')).join(''),
    snow: blob(add(p(0.55), [0, -3]), l * 0.3, 2.8, 10300 + k, 0.5, a > -90 ? a : a + 180),
  }
})

function Planter({ s }: { s: Season }) {
  if (s === 3) {
    return (
      <g>
        <path d={SPRAYS.map((b) => b.needles).join('')} fill="none" stroke="#1C4226" strokeWidth={1.5} strokeLinecap="round" />
        <path d={SPRAYS.filter((_, k) => k % 2 === 0).map((b) => b.needles).join('')} fill="none" stroke="#3E7040" strokeWidth={0.8} strokeLinecap="round" transform="translate(-0.5 -0.8)" />
        <path d={SPRAYS.map((b) => b.stem).join('')} fill="none" stroke="#5A4030" strokeWidth={1.6} strokeLinecap="round" />
        <g transform={`rotate(-64 ${pt(spot(0.42, 104))})`}><Cone c={spot(0.42, 104)} k={1.1} /></g>
        <g transform={`rotate(58 ${pt(spot(0.8, 104))})`}><Cone c={spot(0.8, 104)} k={0.95} /></g>
        <path d={SPRAYS.map((b) => b.snow).join('')} fill={SNOW} />
        <path d={SPRAYS.map((b) => b.snow).join('')} fill="none" stroke={SNOW_SHADE} strokeWidth={0.8} strokeDasharray="7 16" opacity={0.8} />
      </g>
    )
  }
  if (s === 2) {
    return (
      <g>
        <path d={HEATHER.map((h) => h.stems).join('')} fill="none" stroke="#3E5A2A" strokeWidth={1} strokeLinecap="round" />
        {['#9A3A82', '#C2569E', '#E48CC4'].map((ink, tone) => <path key={ink} d={HEATHER.map((h) => h.bells[tone]).join('')} fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />)}
        <path d={MUMS.map((m) => m.leaves).join('')} fill="#35602A" />
        {MUMS.map((m, k) => (
          <g key={k}>
            <path d={m.outer} fill={m.rust ? '#A8441A' : '#D89A12'} />
            <path d={m.inner} fill={m.rust ? '#D8702A' : '#F6C830'} />
            <path d={blob(add(m.c, [-m.r * 0.1, -m.r * 0.1]), m.r * 0.24, m.r * 0.22, 9900 + k, 0.3)} fill={m.rust ? '#F0A04A' : '#FCE478'} />
          </g>
        ))}
      </g>
    )
  }
  // Na primavera ainda há poucas umbelas abertas.
  const heads = GERANIUM.heads.filter((_, k) => s === 1 || k % 3 !== 1)
  return (
    <Sway at={spot(0.5, 96)} dur={6.5} deg={0.35} lag={1}>
      <path d={heads.map(({ c, base }) => `M${pt(base)}Q${num(base[0])} ${num((base[1] + c[1]) / 2)} ${pt(c)}`).join('')} fill="none" stroke="#6E8A3A" strokeWidth={1.2} />
      {[['#2C5E26', '#3A7430', '#4A8A38'], ['#3C7A2E', '#4E9038', '#62A644']][s].map((ink, tone) => (
        <path key={ink} d={GERANIUM.leaves.filter((l) => l.tone === tone).map((l) => blob(l.c, l.r, l.r * l.tilt, Math.round(l.c[0] * 7), 0.22, l.rot)).join('')} fill={ink} />
      ))}
      <path d={GERANIUM.leaves.map((l) => blob(l.c, l.r * 0.56, l.r * l.tilt * 0.56, Math.round(l.c[0] * 3), 0.2, l.rot)).join('')} fill="none" stroke="#1E4420" strokeWidth={1.3} opacity={0.4} />
      <path d={GERANIUM.leaves.map((l) => blob(add(l.c, [-l.r * 0.3, -l.r * l.tilt * 0.34]), l.r * 0.36, l.r * l.tilt * 0.26, Math.round(l.c[0] * 5), 0.3, l.rot)).join('')} fill="#A8D46A" opacity={0.4} />
      {heads.map((h, k) => (
        <g key={k}>
          <path d={umbel(h, 0, 6)} fill={h.pink ? '#C24A72' : '#9A0E14'} />
          <path d={umbel(h, 6, 15)} fill={h.pink ? '#EE7CA0' : '#D81E1E'} />
          <path d={umbel(h, 15, 19)} fill={h.pink ? '#FCB4CA' : '#F65A44'} />
        </g>
      ))}
    </Sway>
  )
}

export function Balcony({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fl-frame-rail')} x1="0" y1="640" x2="0" y2="724" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1A0E06" stopOpacity={0.05} />
          <stop offset="1" stopColor="#1A0E06" stopOpacity={0.6} />
        </linearGradient>
      </defs>
      <Planter s={s} />
      {[FAR, NEAR].map((r, i) => (
        <g key={i}>
          <path d={r.edge} fill={WOOD_LIGHT[s]} fillRule="evenodd" />
          <path d={r.boards} fill={shade(WOOD[s], i ? 0.82 : 1)} fillRule="evenodd" />
          <path d={r.grain} fill="none" stroke={WOOD_DARK[s]} strokeWidth={0.6} opacity={0.45} />
          <path d={r.knots} fill={WOOD_DARK[s]} opacity={0.55} />
          <path d={r.joints} fill="none" stroke="#140A04" strokeWidth={1.3} opacity={0.8} />
          <path d={r.joints} fill="none" stroke={WOOD_LIGHT[s]} strokeWidth={0.5} opacity={0.5} transform="translate(1.1 0)" />
          <path d={r.boards} fill={def.url('fl-frame-rail')} fillRule="evenodd" />
          <path d={r.under} fill="#140A04" opacity={0.4} />
          <path d={r.rail} fill={shade(WOOD[s], i ? 0.9 : 1.08)} />
          <path d={r.railShade} fill="#140A04" opacity={0.4} />
          <path d={r.top} fill={WOOD_LIGHT[s]} />
          <path d={r.wear} fill="none" stroke={PALETTE.light[s]} strokeWidth={1.4} strokeLinecap="round" opacity={0.5} />
          {winter && <path d={r.snow} fill={SNOW} />}
          {winter && <path d={band(r.f, 102.4, 104, -0.02, 1.12)} fill={SNOW_SHADE} opacity={0.7} />}
        </g>
      ))}
      {/* Pilar do canto: a face de cá, a aresta chanfrada clara, a sombra da direita e o remate em pirâmide. */}
      <g transform={`translate(${pt(POST)})`}>
        <path d="M-10 0H10V-112H-10Z" fill={shade(WOOD[s], 1.05)} />
        <path d="M4.6 0H10V-112H4.6Z" fill="#140A04" opacity={0.42} />
        <path d="M-10 0V-112h2.6V0Z" fill={WOOD_LIGHT[s]} opacity={0.7} />
        <path d="M-4.6 -30C-5.2 -50 -4 -74 -4.8 -100M-0.8 -26C-0.2 -48 -1.4 -70 -0.6 -104M2.4 -34C3 -56 2 -80 2.6 -102" fill="none" stroke={WOOD_DARK[s]} strokeWidth={0.6} opacity={0.6} />
        <path d="M-10 -84H10M-10 -88H10" fill="none" stroke="#140A04" strokeWidth={0.9} opacity={0.6} />
        <path d="M-12.4 -112H12.4V-117H-12.4Z" fill={WOOD[s]} />
        <path d="M-12.4 -117H12.4L0 -133Z" fill={WOOD_LIGHT[s]} />
        <path d="M0 -133L12.4 -117H1Z" fill="#140A04" opacity={0.4} />
        <path d="M-12.4 -112H12.4" fill="none" stroke="#140A04" strokeWidth={1.2} opacity={0.5} />
        {winter && <path d="M-13.4 -116.4C-10 -122 -4 -128 0 -135C4 -128 10 -122 13.4 -116.4C8 -118.4 4 -116 0 -118C-4 -116 -8 -118.6 -13.4 -116.4Z" fill={SNOW} />}
        {winter && <path d="M1 -131C4 -126 8 -122 11.6 -118.4" fill="none" stroke={SNOW_SHADE} strokeWidth={1} strokeLinecap="round" />}
      </g>
    </g>
  )
}

// Silhueta da floreira por estação: gerânios na primavera e no verão, urze e crisântemos no outono, ramos com neve no inverno.
const GERANIUM_SHADE = GERANIUM.leaves.map((l) => blob(l.c, l.r, l.r * l.tilt, Math.round(l.c[0] * 7), 0.22, l.rot)).join('') + GERANIUM.heads.map(({ c, r, seed }) => blob(c, r, r * 0.8, seed, 0.2)).join('')
const PLANTER_SHADE = [
  GERANIUM_SHADE,
  GERANIUM_SHADE,
  HEATHER.map((_, k) => blob(add(spot(0.1 + k * 0.2 + noise(k + 9000) * 0.04, 98), [0, -14]), 22, 17, 9400 + k, 0.3)).join('') + MUMS.map((m) => blob(m.c, m.r, m.r, 9450, 0.1) + m.leaves).join(''),
  SPRAYS.map((b) => b.snow).join(''),
]

/** Silhueta dos abetos e da sacada, em preto: a máscara da noite tapa com ela as luzes que passam por trás. */
export const FrameShade = ({ s }: { s: Season }) => (
  <g>
    <path d={FIR_ART.map((f) => f.core + f.tiers.map((t) => t.dark + (s === 3 ? t.snow : '')).join('')).join('')} />
    <g transform="translate(0 44)">
      <path d={PLANTER_SHADE[s]} />
      {[FAR, NEAR].map((r, i) => (
        <g key={i}>
          <path d={r.boards} fillRule="evenodd" />
          <path d={r.rail + r.top + (s === 3 ? r.snow : '')} />
        </g>
      ))}
      <path d="M-10 0V-112H-12.4V-117L0 -133L12.4 -117V-112H10V0Z" transform={`translate(${pt(POST)})`} />
    </g>
  </g>
)
