import { add, at, blob, frame, noise, num, polar, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { PALETTE, SNOW, SNOW_SHADE, on, type Season } from './layout'
import { cloud, limb, pad } from './trees'

/**
 * Margens e moldura do Kinkaku-ji, o que fica mais perto de quem olha. À direita a margem leste, do fundo até a borda:
 * as pedras de contenção (gogan-ishigumi) na beira da água, as azaleias podadas em bolas e ondas (o-karikomi), o
 * pinheiro-negro debruçado sobre o lago, os bordos e a camélia, com a sombra e o reflexo curto na água. No canto de baixo
 * à esquerda a margem da frente: pedras grandes, o musgo sugigoke, samambaias, kumazasa, tokusa, o nanten, as íris e a
 * cerca baixa Kinkaku-ji-gaki ao longo do caminho; no canto de baixo à direita, pedras. Emolduram a vista o pinheiro que
 * entra pelo canto de cima à esquerda e o bordo que pende do canto de cima à direita.
 *
 * Primavera: azaleias floridas, folhas novas do bordo, brotos do pinheiro e os botões de fukinotō no musgo. Verão: íris
 * roxas na beira da água e o verde fundo. Outono: bordos vermelhos, folhas no musgo e na água, lírios-aranha na margem.
 * Inverno: bordo nu, neve em tudo, camélias vermelhas com o mejiro, as frutinhas do nanten e a palha no tronco do pinheiro.
 * Tudo fica montado: cada estação acende as próprias camadas por opacidade e troca as cores por atributo.
 */

// Cores próprias por estação (primavera, verão, outono, inverno).
const ROCK_DARK = PALETTE.rock.map((c) => shade(c, 0.58))
const LICHEN = ['#C6CAA6', '#B6BE98', '#CAC2A0', '#D2D6D2']
const MOSS_DARK = PALETTE.moss.map((c) => shade(c, 0.6))
const MOSS_LIGHT = ['#B6D86A', '#8CBA4E', '#A8B05A', '#8EA27A']
const EARTH = ['#5E5038', '#4C4230', '#5C4832', '#5A544C']
const AZALEA = ['#5A8A3A', '#3A6A2C', '#4C6830', '#445C38']
const AZALEA_DARK = AZALEA.map((c) => shade(c, 0.6))
const AZALEA_LIGHT = ['#9CC860', '#62944A', '#7A9446', '#6E8460']
const PINE_DARK = PALETTE.pine.map((c) => shade(c, 0.62))
const BARK_DARK = PALETTE.bark.map((c) => shade(c, 0.6))
const BARK_LIGHT = PALETTE.bark.map((c) => shade(c, 1.45))
const MAPLE_DARK = ['#6EA03A', '#36682A', '#A02414', '#5A4440']
const MAPLE_GOLD = ['#C0E070', '#5E9A3C', '#F4A83A', '#7A6458']
const MAPLE_TONES = [MAPLE_DARK, PALETTE.maple, PALETTE.mapleLight, MAPLE_GOLD]
// Pecíolos avermelhados das folhas novas e as sâmaras em par, vermelhas no fim da primavera e secando no verão.
const MAPLE_STEM = ['#B04A3A', '#6A8A3A', '#B03A22', '#6A5048']
const SAMARA = ['#C8402E', '#B06A40', '#8A6A40', '#8A6A40']
// Folhas de bordo no chão e na água do outono: carmim, laranja e amarelo.
const FALLEN = ['#B42616', '#DE561C', '#E8A42E']
const FERN = ['#80B44E', '#4E8A3A', '#AC9A48', '#7C7050']
const FERN_DARK = FERN.map((c) => shade(c, 0.62))
const SASA = ['#5E9440', '#3E7A32', '#5A7A38', '#4E6A3A']
const SASA_LIGHT = ['#8CBC5C', '#5E9A48', '#7E9A4E', '#6E8A56']
const HORSETAIL = ['#4E7E44', '#3C6C38', '#4C6C3A', '#4A6246']
// Nanten: os brotos novos da primavera saem verde-bronze, o verão é todo verde; no frio só as folhas de cima, que pegam
// sol, ficam vermelhas, e as de baixo seguem verdes, mais vinho no inverno.
const NANDINA_TOP = ['#8E9A46', '#3E7434', '#A65A2C', '#B0302A']
const NANDINA_LOW = ['#4E7A34', '#2E5E2A', '#3E6A2E', '#5A4A2A']
const CAMELLIA_LEAF = ['#2E5A30', '#24502A', '#2A4E2C', '#2A4830']
const IRIS_LEAF = ['#6EA048', '#4A8436', '#8C9046', '#8C7A58']
const STEM = ['#6A9A44', '#5A8A3C', '#5C8A3C', '#6A7A4A']
const BAMBOO = ['#C8B47C', '#BEA870', '#C0A46C', '#ACA28E']
const BAMBOO_DARK = BAMBOO.map((c) => shade(c, 0.64))
const BAMBOO_LIGHT = BAMBOO.map((c) => shade(c, 1.18))
const WATER_SHADE = ['#1C3028', '#142E28', '#24301E', '#283438']
const ICE = '#DCE8F0'
// Corda preta de fibra de palmeira (shuro-nawa) das amarras da cerca e da esteira de palha.
const ROPE = '#1E1A18'

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const towards = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const mid = (a: Pt, b: Pt) => towards(a, b, 0.5)
// Trecho suave pelos pontos (eles viram controles e a curva passa pelos meios), sem o M; ps tem 3 ou mais pontos.
const through = (ps: Pt[]) =>
  ps.slice(1, -1).map((p, i) => `Q${pt(p)} ${pt(i === ps.length - 3 ? ps[ps.length - 1] : mid(p, ps[i + 2]))}`).join('')
const smooth = (ps: Pt[]) => `M${pt(ps[0])}${through(ps)}`
// Traço de comprimento zero: com strokeLinecap round vira um ponto redondo, e centenas cabem num path só.
const fleck = ([x, y]: Pt) => `M${num(x)} ${num(y)}h.01`
const dot = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`
// Folha em lente da base c até c + polar(len, deg), com largura w: camélia, folíolos, sasa, pétalas, botões.
const lens = (c: Pt, len: number, deg: number, w: number) => {
  const m = add(c, polar(len * 0.45, deg))
  return `M${pt(c)}Q${pt(add(m, polar(w, deg - 90)))} ${pt(add(c, polar(len, deg)))}Q${pt(add(m, polar(w, deg + 90)))} ${pt(c)}Z`
}
// Tufinho de musgo (o sugigoke parece um pinheirinho de dois milímetros): três traços abrindo para cima.
const tuft = ([x, y]: Pt, k: number) =>
  `M${num(x)} ${num(y)}l${num(-k)} ${num(-1.5 * k)}M${num(x)} ${num(y)}v${num(-2 * k)}M${num(x)} ${num(y)}l${num(k)} ${num(-1.5 * k)}`

// Sete lobos da folha do bordo-japonês (ângulo a partir do eixo e comprimento relativo): estreitos, fundos, os de baixo
// curtos.
const LOBES: Pt[] = [[-118, 0.42], [-78, 0.72], [-38, 0.92], [0, 1], [38, 0.92], [78, 0.72], [118, 0.42]]
// Folha com a base no pecíolo c, apontando para deg, de raio r; flat achata na vertical as que estão deitadas no chão.
const mapleLeaf = (c: Pt, r: number, deg: number, flat = 1) => {
  const p = (a: number, k: number) => {
    const [dx, dy] = polar(r * k, deg + a)
    return pt([c[0] + dx, c[1] + dy * flat])
  }
  return `M${pt(c)}${LOBES.map(([a, k], i) => `Q${p(a - 10, k * 0.55)} ${p(a, k)}Q${p(a + 10, k * 0.55)} ${i < 6 ? p((a + LOBES[i + 1][0]) / 2, 0.34) : pt(c)}`).join('')}Z`
}
const leafVeins = (c: Pt, r: number, deg: number) => LOBES.slice(1, 6).map(([a, k]) => `M${pt(c)}L${pt(add(c, polar(r * k * 0.8, deg + a)))}`).join('')
// Folhas espalhadas em três cores do outono; cada lugar leva o tamanho.
const leafPile = (spots: [Pt, number][], seed: number, flat = 1) => [0, 1, 2].map((tone) =>
  spots.filter((_, k) => Math.floor(noise(seed + k) * 3) === tone).map(([c, r], k) => mapleLeaf(c, r, noise(seed + k * 7 + tone) * 360, flat)).join(''))

// Borda de cima de um galho (a cúbica c, raio r0 a r1), onde a neve assenta.
const topEdge = (c: Pt[], r0: number, r1: number) => samples(10).map((t): Pt => {
  const [x, y] = at(c, t)
  const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t)))
  const r = lerp(r0, r1, t) * (ny > 0 ? -0.85 : 0.85)
  return [x + nx * r, y + ny * r]
})
// Faixa ao longo de um galho entre as frações a e b do raio, contadas para baixo (negativas sobem): a sombra de baixo e o
// brilho de cima que dão volume de cilindro.
const limbBand = (c: Pt[], r0: number, r1: number, a: number, b: number) => {
  const side = (f: number) => samples(10).map((t): Pt => {
    const [x, y] = at(c, t)
    const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t)))
    const r = lerp(r0, r1, t) * f * (ny > 0 ? 1 : -1)
    return [x + nx * r, y + ny * r]
  })
  return `M${[...side(a), ...side(b).reverse()].map(pt).join('L')}Z`
}
// Neve num galho: faixa sobre a borda de cima, grossa d no meio e afinando nas pontas.
const branchSnow =(c: Pt[], r0: number, r1: number, d: number) => {
  const edge = topEdge(c, r0, r1)
  const lid = edge.map(([x, y], k): Pt => [x, y - d * (0.35 + 0.65 * Math.sin((Math.PI * k) / 10))]).reverse()
  return `${smooth(edge)}L${pt(lid[0])}${through(lid)}Z`
}
// Fendas da casca ao longo de um tronco ou galho: traços curtos e tortos, de través.
const barkMarks = (c: Pt[], r0: number, r1: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const t = (k + noise(seed + k)) / n
  const [x, y] = at(c, t)
  const { nx, ny } = frame(c, Math.min(0.99, Math.max(0.01, t)))
  const r = lerp(r0, r1, t) * 0.8
  const u = noise(seed + k + 50) * 2 - 1
  return `M${num(x + nx * r * u)} ${num(y + ny * r * u)}l${num(nx * r * 0.45)} ${num(ny * r * 0.45 + (noise(seed + k + 9) - 0.5) * 2.4)}`
}).join('')

/**
 * Perfil de cima de um monte (pedra, arbusto podado) de base w no chão y e altura h: nove pontos do pé esquerdo ao
 * direito. round baixo deixa o topo chato e os lados a pique; 1 deixa redondo.
 */
const ridge = ([x, y]: Pt, w: number, h: number, seed: number, round: number, jag = 0.3) => samples(8).map((u, i): Pt => {
  if (i === 0 || i === 8) return [x - w / 2 + w * u, y]
  return [x - w / 2 + w * u + (noise(seed + i * 3) - 0.5) * w * 0.05, y - h * Math.sin(Math.PI * u) ** round * (1 - jag / 2 + noise(seed + i) * jag)]
})
// Ponto do perfil na fração u da largura.
const topAt = (ps: Pt[], u: number) => {
  const f = Math.min(7.999, Math.max(0, u * 8))
  const i = Math.floor(f)
  return towards(ps[i], ps[i + 1], f - i)
}
// Corpo fechado pelo perfil, com a base afundando sag px.
const hull = (ps: Pt[], sag: number) => `${smooth(ps)}Q${num((ps[0][0] + ps[8][0]) / 2)} ${num(ps[0][1] + sag)} ${pt(ps[0])}Z`
// Faixa que acompanha o perfil do ponto i ao j (neve, musgo): grossa d no meio, afinando nas pontas, erguida lift px.
const cap = (ps: Pt[], i: number, j: number, d: number, lift = 0) => {
  const top = ps.slice(i, j + 1).map(([x, y]): Pt => [x, y - lift])
  const low = top.map(([x, y], k): Pt => [x, y + lift + d * Math.sin((Math.PI * k) / (top.length - 1)) ** 0.6]).reverse()
  return `${smooth(top)}L${pt(low[0])}${through(low)}Z`
}
// Lado que pega a luz (alto e à esquerda: o sol vem de trás de quem olha, um pouco à esquerda) e lado na sombra.
const litSide = (ps: Pt[], w: number, h: number) => `${smooth(ps.slice(1, 5))}Q${num(ps[3][0] - w * 0.08)} ${num(ps[3][1] + h * 0.5)} ${pt(ps[1])}Z`
const shadeSide = (ps: Pt[], w: number, h: number, sag: number) =>
  `${smooth(ps.slice(5))}Q${num(ps[8][0] - w * 0.12)} ${num(ps[8][1] + sag)} ${num(ps[4][0])} ${num(ps[8][1] + sag * 0.6)}Q${num(ps[5][0] - w * 0.04)} ${num(ps[5][1] + h * 0.6)} ${pt(ps[5])}Z`
// Pontos espalhados por dentro do perfil, mais juntos no alto quando bias > 1: folhinhas, flores.
const speckle = (ps: Pt[], count: number, seed: number, bias = 1.6) => Array.from({ length: count }, (_, k) => {
  const [x, top] = topAt(ps, 0.05 + noise(seed + k * 3) * 0.9)
  return fleck([x, lerp(top + 1, ps[0][1] - 1, noise(seed + k * 3 + 1) ** bias)])
}).join('')

type Stone = ReturnType<typeof stone>
// Pedra assentada em c: o corpo, os lados de luz e de sombra, a faixa molhada do pé, as fendas, os liquens, o musgo do
// alto com os tufinhos e a neve com a sombra azulada embaixo.
const stone = (c: Pt, w: number, h: number, seed: number, round = 0.45) => {
  const ps = ridge(c, w, h, seed, round)
  const [x, y] = c
  const sag = h * 0.1
  // Lascas na encosta que pega o sol: uma face pequena com a quina clara em cima e a sombra logo embaixo.
  const flakes = Array.from({ length: Math.ceil(w / 20) }, (_, k) => {
    const [fx, top] = topAt(ps, 0.16 + noise(seed + k * 4 + 90) * 0.52)
    return { at: [fx, lerp(top, y, 0.22 + noise(seed + k * 4 + 91) * 0.42)] as Pt, r: w * 0.018 + 0.8 + noise(seed + k * 4 + 92) * 1.1 }
  })
  return {
    ps,
    base: y,
    body: hull(ps, sag),
    lit: litSide(ps, w, h),
    dim: shadeSide(ps, w, h, sag),
    wet: `M${num(x - w / 2)} ${num(y)}Q${num(x)} ${num(y + sag)} ${num(x + w / 2)} ${num(y)}L${num(x + w * 0.47)} ${num(y - h * 0.18)}Q${num(x)} ${num(y - h * 0.08)} ${num(x - w * 0.47)} ${num(y - h * 0.18)}Z`,
    cracks: [0.3, 0.66].map((u, k) => {
      const [cx, top] = topAt(ps, u + (noise(seed + k + 40) - 0.5) * 0.12)
      const len = (y - top) * (0.35 + noise(seed + k + 41) * 0.4)
      return `M${num(cx)} ${num(top + 1)}l${num((noise(seed + k + 42) - 0.5) * w * 0.07)} ${num(len * 0.45)}l${num((noise(seed + k + 43) - 0.5) * w * 0.09)} ${num(len * 0.55)}`
    }).join(''),
    // Plano do meio da face, entre a luz e a sombra: a pedra lascada em faces, não um morro liso.
    facet: `M${pt(ps[3])}L${pt(ps[5])}Q${num(ps[5][0] - w * 0.02)} ${num(lerp(ps[5][1], y, 0.5))} ${num(x + w * 0.06)} ${num(y)}L${num(x - w * 0.18)} ${num(y)}Q${num(ps[3][0] + w * 0.05)} ${num(lerp(ps[3][1], y, 0.4))} ${pt(ps[3])}Z`,
    lichen: Array.from({ length: Math.ceil(w / 14) }, (_, k) => {
      const [lx, top] = topAt(ps, 0.15 + noise(seed + k * 5 + 50) * 0.7)
      const r = 0.5 + noise(seed + k * 5 + 52) * w * 0.01
      return blob([lx, lerp(top, y, 0.3 + noise(seed + k * 5 + 51) * 0.5)], r * 1.4, r, seed + k * 5 + 53, 0.7)
    }).join(''),
    // Furinhos de intemperismo, um veio claro de quartzo de través e a sombra que a pedra deita no chão atrás dela.
    pits: Array.from({ length: Math.ceil(w / 8) }, (_, k) => {
      const [px, top] = topAt(ps, 0.12 + noise(seed + k * 3 + 70) * 0.76)
      return fleck([px, lerp(top, y, 0.2 + noise(seed + k * 3 + 71) * 0.6)])
    }).join(''),
    vein: noise(seed + 85) < 0.45 ? '' : `M${pt(towards(ps[2], c, 0.35))}Q${pt(towards(ps[4], c, 0.5))} ${pt(towards(ps[6], c, 0.4))}`,
    cast: blob([ps[8][0] - w * 0.08, y - h * 0.1], w * 0.32, h * 0.16, seed + 80, 0.3),
    moss: cap(ps, 2, 6, h * 0.24),
    tufts: Array.from({ length: Math.ceil(w / 2.2) }, (_, k) => {
      const [tx, top] = topAt(ps, 0.27 + noise(seed + k * 7 + 60) * 0.46)
      return tuft([tx, top + 1 + noise(seed + k * 7 + 61) * h * 0.14], 0.5 + w * 0.0035)
    }).join(''),
    snow: cap(ps, 2, 6, h * 0.16, 1.6),
    snowShade: cap(ps, 2, 6, h * 0.26, 0.4),
    chips: flakes.map(({ at: [fx, fy], r }) => `M${num(fx - r)} ${num(fy)}L${num(fx - r * 0.1)} ${num(fy - r * 0.7)}L${num(fx + r * 1.2)} ${num(fy + r * 0.15)}Z`).join(''),
    chipShade: flakes.map(({ at: [fx, fy], r }) => `M${num(fx - r)} ${num(fy)}L${num(fx + r * 1.2)} ${num(fy + r * 0.15)}L${num(fx + r * 0.8)} ${num(fy + r * 0.85)}L${num(fx - r * 0.5)} ${num(fy + r * 0.6)}Z`).join(''),
    // Camadas da rocha nas pedras grandes: o contorno encolhido para dentro em dois níveis vira o degrau de cada camada.
    ledges: w < 70 ? '' : [0.42, 0.68].map((f, k) => smooth(ps.slice(2, 7).map((q) => towards(q, [x + (noise(seed + k + 95) - 0.5) * w * 0.1, y], f)))).join(''),
    // Escuro rente ao chão, onde a pedra assenta e a luz do céu não entra.
    ao: `M${num(x - w * 0.56)} ${num(y - 1)}Q${num(x)} ${num(y + sag + h * 0.08 + 2)} ${num(x + w * 0.56)} ${num(y - 1)}Q${num(x)} ${num(y + sag * 0.4)} ${num(x - w * 0.56)} ${num(y - 1)}Z`,
  }
}

// Pedra pintada em camadas; moss é quanto musgo ela tem no alto e wet, a faixa escura de quem tem o pé na água.
function Rock({ r, s, moss = 1, wet = 0 }: { r: Stone; s: Season; moss?: number; wet?: number }) {
  const def = useDef()
  return (
    <g>
      <path d={r.cast} fill="#14200E" opacity={0.22} />
      <path d={r.ao} fill="#0E140A" opacity={0.5} />
      <path d={r.body} fill={PALETTE.rock[s]} />
      <path d={r.body} fill={def.url('kk-shore-rock-volume')} />
      <path d={r.chipShade} fill={ROCK_DARK[s]} opacity={0.3} />
      <path d={r.chips} fill={PALETTE.light[s]} opacity={0.16} />
      <path d={r.ledges} fill="none" stroke={ROCK_DARK[s]} strokeWidth={1.4} strokeLinejoin="round" opacity={0.35} transform="translate(0.4 1)" />
      <path d={r.ledges} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.7} strokeLinejoin="round" opacity={0.28} />
      <path d={r.facet} fill={ROCK_DARK[s]} opacity={0.18} />
      <path d={r.dim} fill={ROCK_DARK[s]} opacity={0.55} />
      <path d={r.lit} fill={PALETTE.light[s]} opacity={0.3} />
      <path d={r.wet} fill={ROCK_DARK[s]} opacity={wet * 0.6} />
      <path d={r.cracks} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.3} transform="translate(-0.9 -0.5)" />
      <path d={r.cracks} fill="none" stroke={ROCK_DARK[s]} strokeWidth={0.8} strokeLinecap="round" opacity={0.75} />
      <path d={r.vein} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.9} strokeLinecap="round" opacity={0.3} />
      <path d={r.pits} fill="none" stroke={ROCK_DARK[s]} strokeWidth={1} strokeLinecap="round" opacity={0.35} />
      <path d={r.lichen} fill={LICHEN[s]} opacity={0.35} />
      <g opacity={moss}>
        <path d={r.moss} fill={PALETTE.moss[s]} />
        <path d={r.tufts} fill="none" stroke={MOSS_LIGHT[s]} strokeWidth={0.5} strokeLinecap="round" />
      </g>
      <path d={r.snowShade} fill={SNOW_SHADE} opacity={on(s, 3)} />
      <path d={r.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Folhas de bordo caídas, só no outono.
function FallenLeaves({ pile, s }: { pile: string[]; s: Season }) {
  return (
    <g opacity={on(s, 2)}>
      {pile.map((d, i) => <path key={i} d={d} fill={FALLEN[i]} />)}
    </g>
  )
}

/*
 * Plantas miúdas da beira, geradas por touceira em c com escala k (o tamanho de perto); cada uma devolve os caminhos de
 * cada estilo já juntos, para a touceira inteira sair em poucos paths.
 */

// Kakitsubata na água rasa: folhas em espada abrindo em leque e as flores roxas, de três sépalas caídas com a linha
// branca no meio e três pétalas estreitas em pé; botões na primavera, cápsulas de sementes no outono.
const iris = ([x, y]: Pt, k: number, seed: number) => {
  const heads = [0.3, 0.62, 0.9].map((f, j): Pt => [x + (f - 0.6) * 12 * k, y - (30 + noise(seed + j + 30) * 10) * k])
  const falls = [90, 25, 155]
  return {
    leaves: Array.from({ length: 9 }, (_, j) => {
      const lean = (j / 8 - 0.5) * 1.1 + (noise(seed + j) - 0.5) * 0.3
      const h = (24 + noise(seed + j + 10) * 16) * k * (1 - Math.abs(lean) * 0.35)
      const b: Pt = [x + (j / 8 - 0.5) * 8 * k, y]
      const w = 1.5 * k
      return `M${num(b[0] - w)} ${num(b[1])}Q${num(b[0] - w + lean * h * 0.2)} ${num(b[1] - h * 0.6)} ${num(b[0] + lean * h * 0.55)} ${num(b[1] - h)}Q${num(b[0] + w + lean * h * 0.25)} ${num(b[1] - h * 0.55)} ${num(b[0] + w)} ${num(b[1])}Z`
    }).join(''),
    stems: heads.map((h, j) => `M${num(h[0] + (noise(seed + j + 40) - 0.5) * 3)} ${num(y)}L${pt(h)}`).join(''),
    falls: heads.map((h) => falls.map((a) => `M${pt(h)}Q${pt(add(h, polar(3.5 * k, a - 28)))} ${pt(add(h, polar(5.5 * k, a + 6)))}Q${pt(add(h, polar(3.6 * k, a + 30)))} ${pt(h)}Z`).join('')).join(''),
    standards: heads.map((h) => [-90, -58, -122].map((a) => lens(h, 4.2 * k, a, 1.4 * k)).join('')).join(''),
    signals: heads.map((h) => falls.map((a) => `M${pt(add(h, polar(1.2 * k, a)))}L${pt(add(h, polar(3.8 * k, a)))}`).join('')).join(''),
    buds: heads.map((h) => lens(add(h, [0, 3 * k]), 6 * k, -90, 1.6 * k)).join(''),
    pods: heads.map((h) => lens(add(h, [0, 4 * k]), 5 * k, -92, 2.4 * k)).join(''),
    base: y,
    // Anéis na água em volta das hastes, só a metade da frente.
    rings: [7, 11].map((r) => `M${num(x - r * k)} ${num(y)}a${num(r * k)} ${num(r * k * 0.24)} 0 0 0 ${num(2 * r * k)} 0`).join(''),
  }
}
type IrisArt = ReturnType<typeof iris>

function Iris({ f, s }: { f: IrisArt; s: Season }) {
  return (
    <g>
      <path d={f.rings} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.6} opacity={0.35} />
      <path d={f.leaves} fill={IRIS_LEAF[s]} opacity={[1, 1, 1, 0.6][s]} />
      <path d={f.stems} fill="none" stroke={STEM[s]} strokeWidth={0.9} opacity={[1, 1, 1, 0][s]} />
      <path d={f.buds} fill="#5A3A8E" opacity={on(s, 0)} />
      <g opacity={on(s, 1)}>
        <path d={f.standards} fill="#6E50BA" />
        <path d={f.falls} fill="#4A2C94" />
        <path d={f.signals} fill="none" stroke="#F4F0FF" strokeWidth={0.7} strokeLinecap="round" />
      </g>
      <path d={f.pods} fill="#7A7440" opacity={on(s, 2)} />
    </g>
  )
}

// Higanbana (lírio-aranha): hastes nuas, sem folha, com a umbela de flores vermelhas de pétalas enroladas e os estames
// compridos curvados para cima. As folhas estreitas de nervura clara só nascem depois da flor e passam o inverno.
const lycoris = ([x, y]: Pt, k: number, seed: number, n = 5) => {
  const heads = Array.from({ length: n }, (_, j): [Pt, Pt] => {
    const b: Pt = [x + (noise(seed + j) - 0.5) * 16 * k, y + noise(seed + j + 1) * 3 * k]
    return [b, add(b, [(noise(seed + j + 2) - 0.5) * 8 * k, -(20 + noise(seed + j + 3) * 12) * k])]
  })
  const florets = heads.flatMap(([, h], j) => Array.from({ length: 6 }, (_, f) => {
    const a = f * 60 - 90 + (noise(seed + j * 7 + f) - 0.5) * 30
    return { h, a: a > 90 ? a - 360 : a }
  }))
  const reach = ({ h, a }: { h: Pt; a: number }) => add(h, add(polar(7.5 * k, lerp(a, -90, 0.3)), [0, -2.5 * k]))
  return {
    stems: heads.map(([b, h]) => `M${pt(b)}Q${pt([b[0], lerp(b[1], h[1], 0.5)])} ${pt(h)}`).join(''),
    petals: florets.map(({ h, a }) => {
      const tip = add(h, polar(3.4 * k, a))
      return `M${pt(h)}Q${pt(add(h, polar(2.6 * k, a - 22)))} ${pt(tip)}Q${pt(add(tip, polar(1.6 * k, a + 70)))} ${pt(add(tip, polar(1.2 * k, a + 160)))}`
    }).join(''),
    stamens: florets.map((f) => `M${pt(f.h)}Q${pt(add(f.h, add(polar(4.5 * k, f.a), [0, -2 * k])))} ${pt(reach(f))}`).join(''),
    anthers: florets.map((f) => fleck(reach(f))).join(''),
    leaves: Array.from({ length: 7 }, (_, j) => {
      const a = -160 + j * 23 + (noise(seed + j + 30) - 0.5) * 12
      const b: Pt = [x + (j - 3) * 1.6 * k, y]
      return `M${pt(b)}Q${pt(add(b, polar(7 * k, a + (a < -90 ? 8 : -8))))} ${pt(add(b, polar(13 * k, a + (a < -90 ? -24 : 24))))}`
    }).join(''),
  }
}
type LycorisArt = ReturnType<typeof lycoris>

function Lycoris({ l, s }: { l: LycorisArt; s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      <g opacity={[0.8, 0, 0, 1][s]}>
        <path d={l.leaves} stroke="#2E5A34" strokeWidth={1.6} />
        <path d={l.leaves} stroke="#9AB89A" strokeWidth={0.4} />
      </g>
      <g opacity={on(s, 2)}>
        <path d={l.stems} stroke="#5C8A3C" strokeWidth={0.9} />
        <path d={l.stamens} stroke="#E2382C" strokeWidth={0.4} />
        <path d={l.petals} stroke="#C81E18" strokeWidth={1.3} />
        <path d={l.anthers} stroke="#F2C24A" strokeWidth={0.9} />
      </g>
    </g>
  )
}

// Samambaia: frondes em arco saindo da touceira, com os folíolos alternados que encurtam até a ponta; os virados para
// cima pegam a luz.
const fern = ([x, y]: Pt, k: number, seed: number, n = 7) => {
  const fronds = Array.from({ length: n }, (_, j): Pt[] => {
    const a = -164 + ((j + 0.5) * 148) / n + (noise(seed + j) - 0.5) * 12
    const droop = a < -90 ? -28 : 28
    const len = (24 + noise(seed + j + 10) * 14) * k
    return [[x, y], add([x, y], polar(len * 0.42, a)), add([x, y], polar(len * 0.8, a + droop * 0.6)), add([x, y], polar(len, a + droop * 1.5))]
  })
  const pinnae = fronds.flatMap((c, j) => samples(13).slice(1, -1).flatMap((t) => {
    const { tx, ty } = frame(c, t)
    const dir = (Math.atan2(ty, tx) * 180) / Math.PI
    const len = (3 + 9 * (1 - t) ** 0.8) * k * (0.85 + noise(seed + j * 20 + t * 40) * 0.3)
    return [1, -1].map((side) => ({ d: lens(at(c, t), len, dir + side * 64, len * 0.34), up: Math.sin(((dir + side * 64) * Math.PI) / 180) < 0 }))
  }))
  return {
    rachis: fronds.map((c) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`).join(''),
    upper: pinnae.filter((p) => p.up).map((p) => p.d).join(''),
    lower: pinnae.filter((p) => !p.up).map((p) => p.d).join(''),
    snow: fronds.map((c, j) => blob(add(at(c, 0.5), [0, -1.4 * k]), 3.4 * k, 1.5 * k, seed + j * 3, 0.4)).join(''),
  }
}
type FernArt = ReturnType<typeof fern>

function Fern({ f, s }: { f: FernArt; s: Season }) {
  return (
    <g>
      <path d={f.lower} fill={FERN_DARK[s]} />
      <path d={f.rachis} fill="none" stroke={FERN_DARK[s]} strokeWidth={0.8} />
      <path d={f.upper} fill={FERN[s]} />
      <path d={f.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Kumazasa: colmos finos com as folhas largas em leque no alto; do outono ao inverno as bordas secam e ficam brancas,
// a moldura (kuma) que dá o nome.
const sasa = ([x, y]: Pt, k: number, seed: number, n = 9) => {
  const culms = Array.from({ length: n }, (_, j): [Pt, Pt] => {
    const b: Pt = [x + (j / (n - 1) - 0.5) * 44 * k + (noise(seed + j) - 0.5) * 6 * k, y + noise(seed + j + 1) * 5 * k]
    return [b, add(b, [(noise(seed + j + 2) - 0.5) * 10 * k, -(16 + noise(seed + j + 3) * 16) * k])]
  })
  const leaves = culms.flatMap(([, top], j) => Array.from({ length: 5 }, (_, i) => {
    const a0 = -172 + i * 41 + (noise(seed + j * 7 + i) - 0.5) * 22
    const a = a0 + (a0 < -90 ? -24 : 24)
    const len = (11 + noise(seed + j * 7 + i + 50) * 6) * k
    return { d: lens(top, len, a, len * 0.42), rib: `M${pt(top)}L${pt(add(top, polar(len * 0.85, a)))}`, light: (i + j) % 3 === 0 }
  }))
  return {
    culms: culms.map(([b, top]) => `M${pt(b)}Q${pt(add(mid(b, top), [1.6 * k, 0]))} ${pt(top)}`).join(''),
    dark: leaves.filter((l) => !l.light).map((l) => l.d).join(''),
    light: leaves.filter((l) => l.light).map((l) => l.d).join(''),
    ribs: leaves.map((l) => l.rib).join(''),
    snow: culms.map(([, top], j) => blob(add(top, [0, -1.5 * k]), 6 * k, 2.4 * k, seed + j * 5, 0.4)).join(''),
  }
}
type SasaArt = ReturnType<typeof sasa>

function Sasa({ f, s }: { f: SasaArt; s: Season }) {
  return (
    <g>
      <path d={f.culms} fill="none" stroke={shade(SASA[s], 0.8)} strokeWidth={0.9} />
      <path d={f.dark} fill={SASA[s]} />
      <path d={f.light} fill={SASA_LIGHT[s]} />
      <path d={f.ribs} fill="none" stroke={shade(SASA[s], 0.75)} strokeWidth={0.35} opacity={0.6} />
      <path d={f.dark + f.light} fill="none" stroke="#F0EEDC" strokeWidth={0.9} opacity={[0, 0, 0.45, 1][s]} />
      <path d={f.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Tokusa (cavalinha): hastes ocas e retas de verde-escuro, com os nós em anel preto e cinza, algumas com a espiga na
// ponta; verde o ano todo.
const horsetail = ([x, y]: Pt, k: number, seed: number, n = 16) => {
  const stems = Array.from({ length: n }, (_, j): [Pt, Pt] => {
    const b: Pt = [x + (j / (n - 1) - 0.5) * 22 * k + (noise(seed + j) - 0.5) * 3, y + noise(seed + j + 1) * 3 * k]
    return [b, add(b, [(j / (n - 1) - 0.5) * 8 * k + (noise(seed + j + 2) - 0.5) * 4, -(26 + noise(seed + j + 3) * 22) * k])]
  })
  const nodes = stems.flatMap(([b, top], j) => samples(Math.round((b[1] - top[1]) / (6 * k))).slice(1, -1).map((t) => towards(b, top, t + (noise(seed + j * 13 + t * 20) - 0.5) * 0.03)))
  return {
    stems: stems.map(([b, top]) => `M${pt(b)}L${pt(top)}`).join(''),
    bands: nodes.map(([nx, ny]) => `M${num(nx - 1.1 * k)} ${num(ny)}h${num(2.2 * k)}`).join(''),
    rings: nodes.map(([nx, ny]) => `M${num(nx - k)} ${num(ny - 0.9 * k)}h${num(2 * k)}`).join(''),
    cones: stems.filter((_, j) => noise(seed + j + 7) < 0.35).map(([, top]) => lens(top, 3.6 * k, -90, 1.8 * k)).join(''),
    tips: stems.map(([, top]) => fleck(top)).join(''),
  }
}
type HorsetailArt = ReturnType<typeof horsetail>

function Horsetail({ f, s }: { f: HorsetailArt; s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={f.stems} stroke={HORSETAIL[s]} strokeWidth={1.9} />
      <path d={f.stems} stroke={shade(HORSETAIL[s], 1.35)} strokeWidth={0.5} opacity={0.6} transform="translate(-0.5 0)" />
      <path d={f.rings} stroke="#C8C8A4" strokeWidth={0.6} />
      <path d={f.bands} stroke="#1E2418" strokeWidth={0.9} />
      <path d={f.cones} fill="#4A3C2A" stroke="none" />
      <path d={f.tips} stroke={SNOW} strokeWidth={2.4} opacity={on(s, 3)} />
    </g>
  )
}

// Nanten: moita de canas finas, cada uma com folhas bipinadas em andares (a raque se abre em três pinas de folíolos
// lanceolados aos pares, com um na ponta). Na ponta das canas mais altas, os cachos pendentes de frutinhas, verdes no
// verão, vermelhas do fim do outono ao inverno; no começo do verão, as panículas de florzinhas brancas no lugar delas.
const nandina = ([x, y]: Pt, k: number, seed: number) => {
  const canes = [-9, -5, -2, 1, 4, 8].map((dx, j): [Pt, Pt] => [[x + dx * k, y], [x + dx * k * 1.5 + (noise(seed + j) - 0.5) * 5 * k, y - (28 + noise(seed + j + 1) * 26) * k]])
  const fronds = canes.flatMap(([b, top]) => [1, 0.78, 0.56].map((t, tier) => ({ p: towards(b, top, t), tier }))).flatMap(({ p, tier }, i) => Array.from({ length: 3 }, (_, m) => {
    const a = -150 + m * 60 + (noise(seed + i * 9 + m) - 0.5) * 40 + (tier ? 12 : 0)
    const end = add(p, polar(8 * k, a))
    const pinnae = [a - 40, a, a + 40].map((b, n): [Pt, number] => [n === 1 ? end : towards(p, end, 0.55), b])
    return {
      rachis: `M${pt(p)}L${pt(end)}${pinnae.map(([o, b]) => `M${pt(o)}L${pt(add(o, polar(6 * k, b)))}`).join('')}`,
      blades: pinnae.map(([o, b]) => [0.35, 0.7].flatMap((u) => [b - 58, b + 58].map((c) => lens(add(o, polar(6 * k * u, b)), 3.8 * k, c, 1.7 * k))).join('') + lens(add(o, polar(6 * k, b)), 4.2 * k, b, 1.8 * k)).join(''),
      top: tier === 0 || (tier === 1 && (i + m) % 2 === 0),
      snow: tier < 2 && m !== 1 ? blob(add(towards(p, end, 0.7), [0, -1 * k]), 3.6 * k, 1.2 * k, seed + i * 5 + m, 0.4) : '',
    }
  }))
  // Cacho que pende de um cabinho torto, com as frutinhas mais cheias embaixo.
  const cluster = (top: Pt, count: number, s0: number, dir: number) => {
    const end = add(top, [2 * k, dir * 13 * k])
    return {
      stalk: `M${pt(top)}Q${pt(add(top, [3 * k, dir * 4 * k]))} ${pt(end)}`,
      dots: Array.from({ length: count }, (_, j): Pt => {
        const v = noise(s0 + j * 2) ** 0.7
        return add(towards(top, end, 0.15 + v * 0.85), [(noise(s0 + j * 2 + 1) - 0.5) * (2 + 7 * v) * k, 0])
      }),
    }
  }
  const berries = [canes[1][1], canes[4][1], canes[5][1]].map((top, j) => cluster(top, 26, seed + 100 + j * 60, 1))
  const flowers = [canes[0][1], canes[3][1]].map((top, j) => cluster(top, 22, seed + 300 + j * 60, -1))
  return {
    canes: canes.map(([b, top]) => `M${pt(b)}Q${pt(add(mid(b, top), [1.2 * k, 0]))} ${pt(top)}`).join(''),
    rachis: fronds.map((f) => f.rachis).join(''),
    low: fronds.filter((f) => !f.top).map((f) => f.blades).join(''),
    top: fronds.filter((f) => f.top).map((f) => f.blades).join(''),
    stalks: berries.map((c) => c.stalk).join(''),
    berries: berries.flatMap((c) => c.dots).map((b) => dot(b, 1.4 * k)).join(''),
    shine: berries.flatMap((c) => c.dots).map((b) => fleck(add(b, [-0.45 * k, -0.5 * k]))).join(''),
    flowers: flowers.flatMap((c) => c.dots).map(fleck).join(''),
    // A neve fica presa nos andares de folhas, em placas pequenas.
    snow: fronds.map((f) => f.snow).join(''),
  }
}
type NandinaArt = ReturnType<typeof nandina>

function Nandina({ f, s }: { f: NandinaArt; s: Season }) {
  return (
    <g>
      <path d={f.canes} fill="none" stroke={PALETTE.bark[s]} strokeWidth={1.2} />
      <path d={f.rachis} fill="none" stroke={shade(NANDINA_LOW[s], 0.8)} strokeWidth={0.45} />
      <path d={f.low} fill={NANDINA_LOW[s]} />
      <path d={f.top} fill={NANDINA_TOP[s]} />
      <path d={f.top} fill="none" stroke={shade(NANDINA_TOP[s], 0.7)} strokeWidth={0.3} />
      <path d={f.flowers} fill="none" stroke="#F6F2E2" strokeWidth={1.4} strokeLinecap="round" opacity={on(s, 1)} />
      <path d={f.snow} fill={SNOW} opacity={on(s, 3)} />
      <path d={f.stalks} fill="none" stroke={['#6A8A3A', '#6A8A3A', '#8A4A2A', '#7A3A26'][s]} strokeWidth={0.6} opacity={[0, 0.5, 1, 1][s]} />
      <g opacity={[0.2, 0.5, 1, 1][s]}>
        <path d={f.berries} fill={['#C41E1E', '#7A9A44', '#C8281C', '#C41E1E'][s]} />
        <path d={f.shine} fill="none" stroke="#FFD8D0" strokeWidth={0.6} strokeLinecap="round" opacity={[1, 0, 1, 1][s]} />
      </g>
    </g>
  )
}

// Fukinotō: os botões do petasites que furam o musgo no começo da primavera, de brácteas verde-claras em volta do miolo.
const FUKINOTO: Pt[] = [[142, 655], [236, 670], [300, 676]]
const FUKI_BRACTS = FUKINOTO.map((c) => [-30, -60, -90, -120, -150].map((a) => lens(c, 5.6, a, 3.2)).join('')).join('')
const FUKI_HEARTS = FUKINOTO.map((c) => dot(add(c, [0, -3.4]), 1.8)).join('')

/*
 * Margem leste. A beira é uma cúbica do fundo (onde encontra a margem norte) até sair pela direita perto de quem olha; ao
 * longo dela tudo escala com a profundidade, e a terra fica do lado de dentro da curva.
 */
const EAST_EDGE: Pt[] = [[1126, 435], [1168, 466], [1226, 532], [1292, 610]]
// Perspectiva ao longo da beira: no fundo tudo sai com 30% do tamanho da frente.
const depth = (t: number) => 0.3 + 0.7 * t
// Ponto a d px da beira, para a terra (d > 0) ou para a água (d < 0).
const fromEdge = (t: number, d: number): Pt => {
  const { nx, ny } = frame(EAST_EDGE, t)
  return add(at(EAST_EDGE, t), [-nx * d, -ny * d])
}
// Faixa ao longo da beira com largura d(t): sombra e gelo na água (d < 0), barranco de terra (d > 0).
const edgeBand = (d: (t: number) => number) => {
  const ts = samples(20)
  return `${smooth(ts.map((t) => at(EAST_EDGE, t)))}L${pt(fromEdge(1, d(1)))}${through(ts.map((t) => fromEdge(t, d(t))).reverse())}Z`
}
const EAST_LAND = `M1098 433L${pt(EAST_EDGE[0])}C${EAST_EDGE.slice(1).map(pt).join(' ')}L1292 350C1232 356 1166 390 1098 425Z`
// A água do lado de cá da beira leste: o reflexo curto não pode passar para o gramado.
const EAST_POOL = `M900 433L1098 433L${pt(EAST_EDGE[0])}C${EAST_EDGE.slice(1).map(pt).join(' ')}V720H900Z`
const EAST_LIP = edgeBand((t) => 6 * depth(t))
const EAST_SHADOW = edgeBand((t) => -(14 + 8 * noise(t * 40)) * depth(t))
const EAST_ICE = edgeBand((t) => -(4 + 6 * noise(t * 40 + 3)) * depth(t))
// Riscos de luz na água rente à margem.
const EAST_GLINTS = Array.from({ length: 18 }, (_, k) => {
  const t = (k + noise(k + 860)) / 18
  return `M${pt(fromEdge(t, -(10 + noise(k + 861) * 28) * depth(t)))}h${num((5 + noise(k + 862) * 9) * depth(t))}`
}).join('')
// Tufos de capim e musgo no chão da margem, só dentro da terra (abaixo do alto do barranco).
const EAST_TUFTS = [0, 1].map((tone) => Array.from({ length: 300 }, (_, k): [Pt, number] => {
  const t = noise(k + 800) ** 0.7
  return [fromEdge(t, (6 + noise(k + 801) * 90) * depth(t)), depth(t)]
}).filter(([[x, y]], k) => y > 429 - ((x - 1098) * 75) / 194 && k % 2 === tone).map(([p, k]) => tuft(p, 0.6 + k)).join(''))
// Folhas do bordo caídas na beira e as que boiam rente a ela.
const EAST_FALLEN = leafPile(Array.from({ length: 34 }, (_, k): [Pt, number] => {
  const t = noise(k + 820)
  return [fromEdge(t, (1 + noise(k + 821) * 12) * depth(t)), (2 + noise(k + 822) * 1.6) * depth(t)]
}), 830, 0.5)
const EAST_FLOATING = leafPile(Array.from({ length: 14 }, (_, k): [Pt, number] => {
  const t = noise(k + 840)
  return [fromEdge(t, -(3 + noise(k + 841) * 22) * depth(t)), (2.2 + noise(k + 842) * 1.6) * depth(t)]
}), 850, 0.45)

// Pedras de contenção ao longo da beira, mais espaçadas e maiores perto de quem olha (t sai da integral da escala).
const EAST_STONES = Array.from({ length: 16 }, (_, i) => {
  const t = (Math.sqrt(0.09 + (1.4 * 0.65 * (i + 0.5)) / 16) - 0.3) / 0.7
  const k = depth(t)
  return stone(add(at(EAST_EDGE, t), [-2 * k, 3 * k]), 34 * k * (0.75 + noise(i + 140) * 0.5), 15 * k * (0.7 + noise(i + 141) * 0.6), 140 + i * 9)
})

type Shrub = ReturnType<typeof shrub>
// Azaleia podada em bola na beira leste, em t, de raio r, recuada back raios para dentro da terra.
const shrub = (t: number, r: number, back: number, seed: number) => {
  const k = depth(t)
  const [w, h] = [r * 2.2, r * 1.15]
  const ps = ridge(fromEdge(t, r * (0.45 + back) + 4 * k), w, h, seed, 0.42, 0.12)
  return {
    // O reflexo dobra no nível da água na mesma profundidade, não no pé, que fica acima dela, na terra.
    mirror: at(EAST_EDGE, t)[1] + 2 * k,
    bloom: seed % 4,
    size: 0.8 + r * 0.012,
    body: hull(ps, h * 0.06),
    lit: litSide(ps, w, h),
    dim: shadeSide(ps, w, h, h * 0.06),
    dark: speckle(ps, Math.round(w * 1.5), seed),
    light: speckle(ps, Math.round(w * 1.3), seed + 500, 2.6),
    red: speckle(ps, Math.round(w * 0.35), seed + 900),
    flowers: speckle(ps, Math.round(w * 2.2), seed + 1300, 1.1),
    bright: speckle(ps, Math.round(w * 1.3), seed + 1700, 2),
    snow: cap(ps, 1, 7, h * 0.3, 1.2),
    snowShade: cap(ps, 1, 7, h * 0.42),
  }
}
// Fila da frente, colada nas pedras, e as de trás, subindo o barranco entre os troncos (de trás para a frente).
const AZALEAS = [[0.03, 9], [0.15, 13], [0.29, 17], [0.45, 22], [0.63, 28], [0.83, 34], [1.02, 40]].map(([t, r], i) => shrub(t, r, 0, 200 + i * 11))
const AZALEAS_BACK = [[0.12, 16, 1.6], [0.3, 20, 2.6], [0.4, 24, 1.6], [0.56, 26, 2.4], [0.7, 32, 1.6], [0.9, 34, 2.2]]
  .map(([t, r, back], i) => shrub(t, r, back, 231 + i * 13))
// Flores por bola: kirishima vermelha, hirado magenta, rosa e branca (a cor de fundo e a mais clara por cima).
const BLOOM = [['#D02C3A', '#F06470'], ['#C2368A', '#E874B6'], ['#E8789E', '#F8B6CC'], ['#EEE4EA', '#FFFFFF']]

// Quanto cada bola está florida: as tsutsuji abrem na primavera; as satsuki (cada terceira bola) só com os botões
// corados e abrem no começo do verão.
const bloomOf = (i: number, s: Season) => (i % 3 ? [1, 0, 0, 0] : [0.12, 0.9, 0, 0])[s]

// Azaleias podadas: a massa de folhinhas, a luz e a sombra, o vermelho das folhas velhas no frio, as flores e a neve.
function Azaleas({ balls, s }: { balls: Shrub[]; s: Season }) {
  return (
    <g>
      {balls.map((b, i) => (
        <g key={i}>
          <path d={b.body} fill={AZALEA[s]} />
          <g fill="none" strokeLinecap="round">
            <path d={b.dark} stroke={AZALEA_DARK[s]} strokeWidth={1.6 * b.size} />
            <path d={b.light} stroke={AZALEA_LIGHT[s]} strokeWidth={1.3 * b.size} />
            <path d={b.red} stroke="#A8442C" strokeWidth={1.5 * b.size} opacity={[0, 0, 0.7, 0.4][s]} />
          </g>
          {/* Em plena flor a bola inteira vira uma cor só, com as flores dando a textura. */}
          <g opacity={bloomOf(i, s)} fill="none" strokeLinecap="round">
            <path d={b.body} fill={BLOOM[b.bloom][0]} opacity={0.85} />
            <path d={b.flowers} stroke={shade(BLOOM[b.bloom][0], 0.82)} strokeWidth={2.2 * b.size} />
            <path d={b.bright} stroke={BLOOM[b.bloom][1]} strokeWidth={1.6 * b.size} />
          </g>
          <path d={b.dim} fill="#18240F" opacity={0.36} />
          <path d={b.lit} fill={PALETTE.light[s]} opacity={0.16} />
          <path d={b.snowShade} fill={SNOW_SHADE} opacity={on(s, 3)} />
          <path d={b.snow} fill={SNOW} opacity={on(s, 3)} />
        </g>
      ))}
    </g>
  )
}

// Bordo da margem: tronco, galhos em leque e os raminhos que ficam nus no inverno; a copa em bolotas por cima, com as
// folhinhas soltas na borda.
const mapleTree = ([x, y]: Pt, h: number, seed: number) => {
  const crown: Pt = [x - h * 0.05, y - h * 0.5]
  const arms = Array.from({ length: 6 }, (_, k): Pt[] => {
    const a = -162 + k * 29 + (noise(seed + k) - 0.5) * 14
    const len = h * (0.32 + noise(seed + k + 10) * 0.16) * (1 - Math.abs(a + 90) / 260)
    const end = add(crown, polar(len, a))
    return [crown, add(crown, polar(len * 0.4, a + 14)), add(end, [0, len * 0.14]), end]
  })
  const top = add(crown, [0, -h * 0.14])
  const [rx, ry] = [h * 0.42, h * 0.3]
  return {
    base: y,
    trunk: limb([[x, y], [x + h * 0.05, y - h * 0.2], [x - h * 0.07, y - h * 0.34], crown], h * 0.038, h * 0.02),
    arms: arms.map((c) => limb(c, h * 0.016, h * 0.005)).join(''),
    twigs: arms.flatMap((arm, k) => [0.4, 0.7, 1].map((u, j) => {
      const from = at(arm, u)
      const a = -90 + (noise(seed + k * 9 + j) - 0.5) * 150
      const end = add(from, polar(h * 0.09 * (0.6 + noise(seed + k * 9 + j + 5)), a))
      return `M${pt(from)}L${pt(end)}M${pt(mid(from, end))}l${pt(polar(h * 0.045, a - 32))}M${pt(end)}l${pt(polar(h * 0.04, a + 26))}M${pt(end)}l${pt(polar(h * 0.035, a - 20))}`
    })).join(''),
    snow: arms.map((c) => branchSnow(c, h * 0.016, h * 0.005, 1.4)).join(''),
    shade: cloud(add(top, [rx * 0.08, ry * 0.18]), rx, ry * 0.9, seed, 9),
    crown: cloud(top, rx * 0.96, ry, seed + 1, 9),
    light: cloud(add(top, [-rx * 0.18, -ry * 0.25]), rx * 0.62, ry * 0.55, seed + 2, 6),
    leaves: Array.from({ length: Math.round(h * 1.2) }, (_, k) => {
      const [a, d] = [noise(seed + k * 3) * 2 * Math.PI, Math.sqrt(noise(seed + k * 3 + 1))]
      return fleck([top[0] + Math.cos(a) * rx * d * 1.02, top[1] + Math.sin(a) * ry * d * 0.98])
    }).join(''),
  }
}
// Um bordo grande no fundo à direita (a copa sai do quadro) e um pequeno no canto onde a margem encontra a norte.
const EAST_MAPLES = [mapleTree([1270, 440], 150, 31), mapleTree([1130, 432], 90, 37)]

function EastMaples({ s }: { s: Season }) {
  return (
    <g>
      {EAST_MAPLES.map((m, i) => (
        <g key={i}>
          <path d={m.trunk + m.arms} fill={PALETTE.bark[s]} />
          <path d={m.twigs} fill="none" stroke={PALETTE.bark[s]} strokeWidth={0.7} strokeLinecap="round" />
          <path d={m.snow} fill={SNOW} opacity={on(s, 3)} />
          <g opacity={[1, 1, 1, 0][s]}>
            <path d={m.shade} fill={MAPLE_DARK[s]} />
            <path d={m.crown} fill={PALETTE.maple[s]} />
            <path d={m.light} fill={PALETTE.mapleLight[s]} opacity={0.8} />
            <path d={m.leaves} fill="none" stroke={MAPLE_GOLD[s]} strokeWidth={2.2} strokeLinecap="round" opacity={0.7} />
          </g>
        </g>
      ))}
    </g>
  )
}

// Agulhas de uma almofada do pinheiro: tufos em leque por todo o contorno de cima, cada um abrindo para fora; os que
// apontam para o alto pegam a luz e uma agulha em dez é velha (amarela no outono, quando o pinheiro troca as de três
// anos).
const needles = ([x, y]: Pt, rx: number, ry: number, len: number, seed: number) => {
  const dark: string[] = []
  const bright: string[] = []
  const old: string[] = []
  const n = Math.round(rx / 1.5)
  for (let k = 0; k < n; k++) {
    const th = 165 + ((k + noise(seed + k)) / n) * 210
    const rad = (th * Math.PI) / 180
    const base: Pt = [x + Math.cos(rad) * rx * 0.74, y - ry * 0.5 + Math.sin(rad) * ry * (0.75 + noise(seed + k + 50) * 0.2)]
    for (let j = 0; j < 7; j++) {
      const a = th + (j - 3) * 19 + (noise(seed + k * 11 + j) - 0.5) * 14
      const d = `M${pt(base)}l${pt(polar(len * (0.6 + noise(seed + k * 11 + j + 100) * 0.5), a))}`
      if (noise(seed + k * 11 + j + 200) < 0.1) old.push(d)
      else if (Math.sin((a * Math.PI) / 180) < -0.45) bright.push(d)
      else dark.push(d)
    }
  }
  return { dark: dark.join(''), bright: bright.join(''), old: old.join('') }
}
type PinePad = ReturnType<typeof pinePad>
// Almofada podada de pinheiro em (x, y): chata embaixo e fofa em cima, a parte de cima na luz, as agulhas, os brotos
// novos (midori) que se erguem como velas na primavera e a neve do inverno.
const pinePad = ([x, y]: Pt, rx: number, seed: number, len: number) => {
  const ry = rx * 0.46
  return {
    base: pad([x, y], rx, ry, seed),
    body: cloud([x, y - ry * 0.6], rx * 0.7, ry * 0.7, seed + 4, 7),
    light: cloud([x - rx * 0.16, y - ry * 1.05], rx * 0.4, ry * 0.36, seed + 1, 5),
    ...needles([x, y], rx, ry, len, seed),
    candles: [-0.5, -0.1, 0.3, 0.65].map((u, k) => `M${pt([x + u * rx, y - ry * (1.2 + noise(seed + k) * 0.3)])}v${num(-len * (0.5 + noise(seed + k + 9) * 0.4))}`).join(''),
    snowShade: pad([x, y - ry * 0.75], rx * 0.9, ry * 0.55, seed + 2),
    snow: pad([x, y - ry * 0.95], rx * 0.82, ry * 0.45, seed + 3),
  }
}

function PinePads({ pads, s, width }: { pads: PinePad[]; s: Season; width: number }) {
  const join = (key: keyof PinePad) => pads.map((p) => p[key]).join('')
  return (
    <g>
      <path d={join('base')} fill={PINE_DARK[s]} />
      <path d={join('body')} fill={PALETTE.pine[s]} />
      <path d={join('light')} fill={PALETTE.pineLight[s]} opacity={0.55} />
      <g fill="none" strokeLinecap="round" strokeWidth={width}>
        <path d={join('dark')} stroke={PINE_DARK[s]} />
        <path d={join('bright')} stroke={PALETTE.pineLight[s]} />
        <path d={join('old')} stroke={s === 2 ? '#C8A44A' : PINE_DARK[s]} />
        <path d={join('candles')} stroke="#C4D088" strokeWidth={width * 2.2} opacity={on(s, 0) * 0.9} />
      </g>
      <path d={join('snowShade')} fill={SNOW_SHADE} opacity={on(s, 3)} />
      <path d={join('snow')} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Pinheiro-negro podado da margem leste, inclinado sobre a água: tronco, galhos e as almofadas de agulhas em andares.
const EP_TRUNK: Pt[] = [[1242, 490], [1238, 432], [1200, 398], [1186, 318]]
// Almofadas: ponto do tronco de onde sai o galho (t), centro e meia largura; a última é o topo.
const EP_PADS: [number, number, number, number][] = [
  [0.3, 1148, 426, 32], [0.42, 1272, 404, 26], [0.55, 1132, 382, 30], [0.68, 1238, 362, 24], [0.82, 1154, 344, 22], [1, 1188, 314, 24],
]
const EP_LIMBS = EP_PADS.slice(0, -1).map(([t, x, y]): Pt[] => {
  const from = at(EP_TRUNK, t)
  const bend: Pt = [(from[0] + x) / 2, Math.min(from[1], y) - 7]
  return [from, bend, bend, [x, y]]
})
const EAST_PINE = {
  trunk: limb(EP_TRUNK, 8.5, 3.4),
  branches: EP_LIMBS.map((c, k) => limb(c, 3.4 - EP_PADS[k][0] * 1.6, 1.1)).join(''),
  marks: barkMarks(EP_TRUNK, 8.5, 3.4, 40, 610),
  snow: EP_LIMBS.map((c, k) => branchSnow(c, 3.4 - EP_PADS[k][0] * 1.6, 1.1, 1.4)).join(''),
  pads: EP_PADS.map(([, x, y, rx], k) => pinePad([x, y], rx, 600 + k * 7, 5)),
}
// Komomaki: a esteira de palha amarrada no tronco no inverno; os jardins de Quioto a põem no começo do frio e a queimam
// em março com os bichos que se esconderam nela. komo(u, v): u de -1 a 1 em volta do tronco, v de 0 (alto) a 1 (pé).
const KOMO = [at(EP_TRUNK, 0.17), at(EP_TRUNK, 0.04)]
const komo = (u: number, v: number): Pt => {
  const r = lerp(7.6, 8.6, v) * 1.2
  return [lerp(KOMO[0][0], KOMO[1][0], v) + u * r, lerp(KOMO[0][1], KOMO[1][1], v) + (1 - u * u) * 2.4]
}
const KOMOMAKI = {
  mat: `${smooth(samples(8).map((u) => komo(u * 2 - 1, 0)))}L${pt(komo(1, 1))}${through(samples(8).map((u) => komo(1 - u * 2, 1)))}Z`,
  straw: samples(14).map((u) => `M${pt(komo(u * 1.8 - 0.9, 0.04))}L${pt(komo(u * 1.8 - 0.86, 1.06))}`).join(''),
  ropes: [0.22, 0.8].map((v) => smooth(samples(8).map((u) => komo(u * 2 - 1, v)))).join(''),
  fringe: samples(12).map((u) => `M${pt(komo(u * 1.8 - 0.9, 1))}l${num((noise(u * 50 + 3) - 0.5) * 1.6)} ${num(2 + noise(u * 50 + 4) * 2.4)}`).join(''),
}

// Escora (shichū) de bambu sob o galho comprido que avança sobre a água, amarrada com corda preta: os jardineiros apoiam
// os galhos velhos para o peso da neve não os quebrar. O pé some entre as azaleias.
const PROP_TOP = at(EP_LIMBS[0], 0.62)
const PROP_FOOT: Pt = [PROP_TOP[0] + 6, 474]
const PROP = {
  pole: `M${pt(PROP_FOOT)}L${pt(add(PROP_TOP, [0, 1.5]))}`,
  nodes: [0.3, 0.62].map((t) => towards(PROP_FOOT, PROP_TOP, t)).map(([x, y]) => `M${num(x - 1.5)} ${num(y)}h3`).join(''),
  tie: `M${num(PROP_TOP[0] - 2.2)} ${num(PROP_TOP[1] - 1.6)}l4.4 3.4M${num(PROP_TOP[0] + 2.2)} ${num(PROP_TOP[1] - 1.6)}l-4.4 3.4`,
}
// Casca vazia de cigarra (utsusemi) agarrada ao tronco no verão, de onde a cigarra saiu depois de anos debaixo da terra.
const SHELL_AT = add(at(EP_TRUNK, 0.26), [-5.5, 0])

function EastPine({ s }: { s: Season }) {
  return (
    <g>
      <path d={EAST_PINE.trunk + EAST_PINE.branches} fill={PALETTE.bark[s]} />
      <g transform={`translate(${pt(SHELL_AT)}) rotate(-8)`} opacity={on(s, 1)}>
        <path d="M0 -3.6C1.4 -3.6 2 -2 2 0C2 2 1.2 3.4 0 3.6C-1.2 3.4 -2 2 -2 0C-2 -2 -1.4 -3.6 0 -3.6Z" fill="#A87A3C" />
        <path d="M-1.8 -1.6l-1.6 -1M1.8 -1.6l1.6 -1M-1.9 0.6l-1.8 0.4M1.9 0.6l1.8 0.4M-1.6 2.2l-1.4 1.4M1.6 2.2l1.4 1.4" fill="none" stroke="#7A5428" strokeWidth={0.45} />
        <path d="M0 -3.4V-0.6" fill="none" stroke="#D8B070" strokeWidth={0.5} />
      </g>
      <path d={EAST_PINE.marks} fill="none" stroke={BARK_DARK[s]} strokeWidth={0.8} strokeLinecap="round" />
      <path d={EAST_PINE.snow} fill={SNOW} opacity={on(s, 3)} />
      <g opacity={on(s, 3)}>
        <path d={KOMOMAKI.mat} fill="#C8A862" />
        <path d={KOMOMAKI.straw} fill="none" stroke="#8E7440" strokeWidth={0.5} />
        <path d={KOMOMAKI.fringe} fill="none" stroke="#B8985A" strokeWidth={0.6} />
        <path d={KOMOMAKI.ropes} fill="none" stroke={ROPE} strokeWidth={1.1} />
      </g>
      <PinePads pads={EAST_PINE.pads} s={s} width={0.5} />
      <g fill="none">
        <path d={PROP.pole} stroke={BAMBOO_DARK[s]} strokeWidth={2.6} />
        <path d={PROP.pole} stroke={BAMBOO[s]} strokeWidth={1.8} />
        <path d={PROP.nodes} stroke={BAMBOO_DARK[s]} strokeWidth={0.6} />
        <path d={PROP.tie} stroke={ROPE} strokeWidth={0.9} />
      </g>
    </g>
  )
}

// Camélia (yabu-tsubaki) no fundo da margem: folhas escuras e lustrosas e as flores vermelhas de taça com o tubo de
// estames amarelo, que abrem do inverno ao começo da primavera e caem inteiras; os botões engordam no outono.
const CAMELLIA_AT: Pt = [1286, 518]
const CAM = ridge(CAMELLIA_AT, 76, 74, 700, 0.8, 0.24)
const CAM_LEAVES = Array.from({ length: 110 }, (_, k) => {
  const [x, top] = topAt(CAM, 0.04 + noise(700 + k * 3) * 0.92)
  return { c: [x, lerp(top + 2, CAMELLIA_AT[1] - 3, noise(701 + k * 3) ** 1.3)] as Pt, a: -90 + (noise(702 + k * 3) - 0.5) * 230, len: 6 + noise(703 + k) * 2.4 }
})
const camBloom = (count: number, seed: number) => Array.from({ length: count }, (_, k): Pt => {
  const [x, top] = topAt(CAM, 0.08 + noise(seed + k * 2) * 0.84)
  return [x, lerp(top + 3, CAMELLIA_AT[1] - 6, noise(seed + k * 2 + 1) ** 2)]
})
const CAM_FLOWERS = camBloom(18, 760)
const CAMELLIA = {
  body: hull(CAM, 5),
  dim: shadeSide(CAM, 76, 74, 5),
  dark: CAM_LEAVES.filter((_, k) => k % 3 === 0).map(({ c, a, len }) => lens(c, len, a, len * 0.62)).join(''),
  mid: CAM_LEAVES.filter((_, k) => k % 3 !== 0).map(({ c, a, len }) => lens(c, len, a, len * 0.62)).join(''),
  gloss: CAM_LEAVES.filter((_, k) => k % 3 !== 0).map(({ c, a, len }) => `M${pt(add(c, add(polar(len * 0.25, a), polar(0.9, a - 90))))}l${pt(polar(len * 0.4, a))}`).join(''),
  flowers: CAM_FLOWERS.map((p) => dot(p, 3.4)).join(''),
  petals: CAM_FLOWERS.map((p) => dot(add(p, [-0.6, -0.8]), 2.2)).join(''),
  stamens: CAM_FLOWERS.map((p) => dot(add(p, [0.3, 0.2]), 1.1)).join(''),
  buds: camBloom(14, 790).map((p) => dot(p, 1.5)).join(''),
  snow: cap(CAM, 1, 7, 74 * 0.22, 1.2),
  snowShade: cap(CAM, 1, 7, 74 * 0.32),
}
// Flores caídas inteiras na beira, debaixo da camélia, e as que a água leva.
const CAM_DROPPED = Array.from({ length: 8 }, (_, k) => dot(fromEdge(0.76 + noise(k + 820) * 0.22, 1 + noise(k + 821) * 9), 2.4)).join('')
const CAM_FLOATING = Array.from({ length: 5 }, (_, k) => dot(fromEdge(0.7 + noise(k + 825) * 0.28, -(5 + noise(k + 826) * 16)), 2.2)).join('')
// Mejiro pousado no alto da camélia, de onde bebe o néctar no inverno: verde-oliva, garganta amarela e o anel branco no
// olho; de vez em quando baixa a cabeça para a flor.
const MEJIRO_AT = add(topAt(CAM, 0.3), [0, -1])

function Camellia({ s }: { s: Season }) {
  return (
    <g>
      <path d={CAMELLIA.body} fill={shade(CAMELLIA_LEAF[s], 0.7)} />
      <path d={CAMELLIA.dim} fill="#0E1E12" opacity={0.4} />
      <path d={CAMELLIA.dark} fill={shade(CAMELLIA_LEAF[s], 0.8)} />
      <path d={CAMELLIA.mid} fill={CAMELLIA_LEAF[s]} />
      <path d={CAMELLIA.gloss} fill="none" stroke="#A8C8A0" strokeWidth={0.6} strokeLinecap="round" opacity={0.55} />
      <path d={CAMELLIA.buds} fill="#6E7A34" opacity={on(s, 2)} />
      <path d={CAMELLIA.snowShade} fill={SNOW_SHADE} opacity={on(s, 3)} />
      <path d={CAMELLIA.snow} fill={SNOW} opacity={on(s, 3)} />
      <g opacity={[0.6, 0, 0, 1][s]}>
        <path d={CAMELLIA.flowers} fill="#B8142A" />
        <path d={CAMELLIA.petals} fill="#DE3442" />
        <path d={CAMELLIA.stamens} fill="#F0CC48" />
      </g>
      <g transform={`translate(${pt(MEJIRO_AT)}) scale(0.85)`} opacity={on(s, 3)}>
        <path d="M-1 0L-2 -3M2 0L1.4 -3" fill="none" stroke="#5A4A3A" strokeWidth={0.6} />
        <path d="M-6 -5C-6 -8 -3 -10 0 -10C3 -10 6 -8 7 -6L12 -7L11 -5L7 -4C5 -2 1 -1 -2 -2C-4 -2.6 -6 -3.4 -6 -5Z" fill="#8A9A3A" />
        <path d="M-4 -4C-2 -2 2 -2 4 -3C2 -4.6 -1 -4.6 -4 -4Z" fill="#E4E0CC" />
        <path d="M0 -8C3 -9 6 -7.6 8 -6C5 -5 2 -5.4 0 -8Z" fill="#6A7A30" />
        <g className="kk-shore-peck">
          <circle cx="-5" cy="-9" r="3.2" fill="#9AAA40" />
          <path d="M-8 -9.4L-10.6 -8.8L-8 -8.2Z" fill="#3A3428" />
          <path d="M-7.6 -7.8C-6.6 -6 -4.4 -5.6 -3 -6.6C-4.4 -7.6 -6 -8 -7.6 -7.8Z" fill="#E8D040" />
          <circle cx="-5.8" cy="-9.6" r="1.15" fill="#FFFFFF" />
          <circle cx="-5.9" cy="-9.6" r="0.55" fill="#1A1A14" />
        </g>
      </g>
    </g>
  )
}

// Lírios-aranha no barranco e íris na água rasa, ao longo da beira leste.
const EAST_LYCORIS = [[0.2, 4], [0.5, 6], [0.74, 6]].map(([t, n], i) => lycoris(fromEdge(t, 5 * depth(t)), depth(t), 1500 + i * 17, n))
const EAST_IRISES = [0.36, 0.6, 0.88].map((t, i) => iris(fromEdge(t, -7 * depth(t)), depth(t) * 0.95, 1560 + i * 19))
// Marola clara no pé de cada pedra, onde a água bate (some no inverno, com o gelo).
const EAST_SHALLOWS = Array.from({ length: 22 }, (_, k) => {
  const t = 0.08 + noise(k + 1580) * 0.9
  const r = (3 + noise(k + 1581) * 5) * depth(t)
  return { at: fromEdge(t, -(6 + noise(k + 1582) * 22) * depth(t)), r }
})
const EAST_BED = {
  stones: EAST_SHALLOWS.map(({ at, r }, k) => blob(at, r, r * 0.4, 1590 + k * 3, 0.35)).join(''),
  lit: EAST_SHALLOWS.map(({ at: [x, y], r }, k) => blob([x - r * 0.2, y - r * 0.14], r * 0.55, r * 0.14, 1591 + k * 3, 0.3)).join(''),
}
const EAST_LAPS = EAST_STONES.map(({ ps, base }) => `M${pt([ps[0][0] - 1, base + 0.5])}Q${num((ps[0][0] + ps[8][0]) / 2)} ${num(base + (ps[8][0] - ps[0][0]) * 0.14)} ${pt([ps[8][0] + 1, base + 0.5])}`).join('')

// Yamabuki (kerria) no barranco: varas em arco que seguem verdes até no inverno, sem folhas; as flores amarelo-gema de
// abril e as folhinhas serrilhadas, que amarelam no outono.
const yamabuki = (c: Pt, k: number, seed: number) => {
  const canes = [-1, -0.5, 0.1, 0.5, 1].map((dx, j): Pt[] => {
    const len = (26 + noise(seed + j) * 10) * k
    return [c, add(c, [dx * len * 0.2, -len * 0.9]), add(c, [dx * len * 0.7, -len]), add(c, [dx * len + 6 * k * Math.sign(dx), -len * 0.45])]
  })
  const along = canes.flatMap((cane, j) => samples(7).slice(2).map((t, m) => ({ p: at(cane, t), a: 30 + noise(seed + j * 9 + m) * 120 })))
  const blooms = along.filter((_, i) => i % 2 === 0).map(({ p }) => add(p, [0, -1.2 * k]))
  return {
    canes: canes.map((cn) => `M${pt(cn[0])}C${cn.slice(1).map(pt).join(' ')}`).join(''),
    leaves: along.map(({ p, a }) => lens(p, 4.4 * k, a, 1.6 * k)).join(''),
    flowers: blooms.map((p) => dot(p, 1.8 * k)).join(''),
    hearts: blooms.map(fleck).join(''),
  }
}
// Susuki na beira: touceira de folhas em arco (verdes, douradas no outono, palha no inverno) e as hastes com as plumas
// prateadas que abrem no outono e ficam secas e desgrenhadas no inverno.
const susuki = (c: Pt, k: number, seed: number) => {
  const leaves = Array.from({ length: 13 }, (_, j) => {
    const dx = (j - 6) / 6 + (noise(seed + j) - 0.5) * 0.2
    const len = (22 + noise(seed + j + 20) * 14) * k
    return `M${pt(c)}Q${pt(add(c, [dx * len * 0.3, -len]))} ${pt(add(c, [dx * len * 0.85, -len * (0.8 - Math.abs(dx) * 0.5)]))}`
  })
  const stems = [-0.5, -0.2, 0.1, 0.4, 0.7].map((dx, j): [Pt, Pt] => [c, add(c, [dx * 10 * k, -(36 + noise(seed + j + 40) * 12) * k])])
  return {
    leaves: leaves.join(''),
    stems: stems.map(([b, t]) => `M${pt(b)}L${pt(t)}`).join(''),
    plumes: stems.flatMap(([b, t], j) => Array.from({ length: 7 }, (_, m) =>
      `M${pt(towards(t, b, m * 0.04))}q${num(2.4 * k)} ${num(1.4 * k)} ${num((4 + noise(seed + j * 7 + m + 60) * 3) * k)} ${num((5 + m * 0.6) * k)}`)).join(''),
    snow: blob(add(c, [0, -10 * k]), 9 * k, 2.4 * k, seed + 90, 0.4),
  }
}
const EAST_YAMABUKI = [0.3, 0.66].map((t, i) => yamabuki(fromEdge(t, 9 * depth(t)), depth(t), 1600 + i * 23))
const EAST_SUSUKI = [0.47, 0.8].map((t, i) => susuki(fromEdge(t, 3 * depth(t)), depth(t), 1650 + i * 29))
const SUSUKI = ['#7EAA50', '#4E8A3C', '#BCA25E', '#B4A688']

// Beira leste: as folhas e flores caídas no barranco, a yamabuki e a susuki, os lírios-aranha, as pedras de contenção
// com o pé na água e as íris na frente delas.
function EastEdge({ s }: { s: Season }) {
  return (
    <g>
      <FallenLeaves pile={EAST_FALLEN} s={s} />
      <path d={CAM_DROPPED} fill="#B01828" opacity={[0.7, 0, 0, 1][s]} />
      {EAST_YAMABUKI.map((y, i) => (
        <g key={i}>
          <path d={y.canes} fill="none" stroke="#4E8A3A" strokeWidth={0.8} />
          <path d={y.leaves} fill={['#7EB04A', '#4E8A3A', '#D8B83A', '#000'][s]} opacity={[1, 1, 1, 0][s]} />
          <path d={y.flowers} fill="#F0B418" opacity={on(s, 0)} />
          <path d={y.hearts} fill="none" stroke="#B07A08" strokeWidth={1} strokeLinecap="round" opacity={on(s, 0)} />
        </g>
      ))}
      {EAST_SUSUKI.map((g, i) => (
        <g key={i} fill="none" strokeLinecap="round">
          <path d={g.leaves} stroke={SUSUKI[s]} strokeWidth={1} />
          <path d={g.stems} stroke={shade(SUSUKI[s], 0.85)} strokeWidth={0.6} opacity={on(s, 2, 3)} />
          <path d={g.plumes} stroke={['#E8DCCC', '#E8DCCC', '#E4D2C6', '#C8B898'][s]} strokeWidth={0.9} opacity={on(s, 2, 3)} />
          <path d={g.snow} fill={SNOW} opacity={on(s, 3)} />
        </g>
      ))}
      {EAST_LYCORIS.map((l, i) => <Lycoris key={i} l={l} s={s} />)}
      {EAST_STONES.map((r, i) => <Rock key={i} r={r} s={s} moss={0.75} wet={1} />)}
      <path d={EAST_LAPS} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.6} opacity={on(s, 0, 1, 2) * 0.45} />
      {EAST_IRISES.map((f, i) => <Iris key={i} f={f} s={s} />)}
    </g>
  )
}

// Água junto da margem leste: o reflexo curto (bordos, pinheiro, azaleias e pedras espelhados em torno do nível da água
// na profundidade de cada um, ondulados pelo filtro do lago), a sombra da margem, os riscos de luz, o gelo fino do
// inverno e o que boia rente à beira.
function EastWater({ s }: { s: Season }) {
  const def = useDef()
  const flip = (y: number) => `matrix(1 0 0 -1 0 ${num(2 * y)})`
  return (
    <g>
      <g clipPath={def.url('kk-shore-pool')}>
        <g filter={def.url('kk-ripple')} opacity={[0.36, 0.4, 0.38, 0.3][s]}>
          {EAST_MAPLES.map((m, i) => <path key={i} d={m.crown} transform={flip(m.base)} fill={PALETTE.maple[s]} opacity={[1, 1, 1, 0][s]} />)}
          <g transform={flip(486)}>
            <path d={EAST_PINE.pads.map((p) => p.base + p.body).join('')} fill={PINE_DARK[s]} />
            <path d={EAST_PINE.pads.map((p) => p.snow).join('')} fill={SNOW} opacity={on(s, 3)} />
          </g>
          {AZALEAS.map((b, i) => (
            <g key={i} transform={flip(b.mirror)}>
              <path d={b.body} fill={AZALEA_DARK[s]} />
              <path d={b.body} fill={BLOOM[b.bloom][0]} opacity={bloomOf(i, s) * 0.7} />
              <path d={b.snow} fill={SNOW} opacity={on(s, 3)} />
            </g>
          ))}
          {EAST_STONES.map((r, i) => <path key={i} d={r.body} transform={flip(r.base)} fill={ROCK_DARK[s]} />)}
          {EAST_IRISES.map((f, i) => <path key={i} d={f.leaves} transform={flip(f.base)} fill={shade(IRIS_LEAF[s], 0.7)} />)}
        </g>
      </g>
      <g opacity={[0.5, 0.4, 0.55, 0.6][s]}>
        <path d={EAST_BED.stones} fill={ROCK_DARK[s]} />
        <path d={EAST_BED.lit} fill={PALETTE.rock[s]} opacity={0.7} />
      </g>
      <path d={EAST_SHADOW} fill={WATER_SHADE[s]} opacity={0.45} />
      <path d={EAST_GLINTS} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.8} strokeLinecap="round" opacity={0.4} />
      <path d={EAST_ICE} fill={ICE} opacity={on(s, 3) * 0.55} />
      <FallenLeaves pile={EAST_FLOATING} s={s} />
      <path d={CAM_FLOATING} fill="#A81626" opacity={[0.6, 0, 0, 0.9][s]} />
    </g>
  )
}

/*
 * Ar sobre a margem leste: o trecho do fundo, junto da margem norte, fica mais claro e menos contrastado que o da frente,
 * debaixo de um véu da cor da névoa que se desfaz em direção a quem olha.
 */
function EastAir({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('kk-shore-east-air')} gradientUnits="userSpaceOnUse" cx="1120" cy="440" r="150" gradientTransform="matrix(1 0 0 0.6 0 176)">
          <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={[0.3, 0.22, 0.3, 0.34][s]} />
          <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={960} y={340} width={320} height={200} fill={def.url('kk-shore-east-air')} />
    </g>
  )
}

// Chão da margem leste: a terra com musgo e capim, a neve que a cobre no inverno e o barranco escuro sobre a água.
function EastGround({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={EAST_LAND} fill={def.url('kk-shore-east')} />
      <g fill="none" strokeLinecap="round" strokeWidth={0.6}>
        <path d={EAST_TUFTS[0]} stroke={MOSS_DARK[s]} />
        <path d={EAST_TUFTS[1]} stroke={MOSS_LIGHT[s]} />
      </g>
      <path d={EAST_LAND} fill={SNOW} opacity={on(s, 3) * 0.92} />
      <path d={EAST_LIP} fill={EARTH[s]} />
    </g>
  )
}

/*
 * Margem da frente, no canto de baixo à esquerda: a beira desce da borda esquerda até sumir embaixo perto de x 600, e
 * a terra abaixo dela é coberta de sugigoke.
 */
const FRONT_EDGE: Pt[] = [[-10, 638], [40, 632], [112, 646], [190, 655], [270, 667], [350, 679], [430, 689], [500, 698], [556, 706], [604, 724]]
const FRONT_LAND = `${smooth(FRONT_EDGE)}L604 730H-10Z`
// Altura da beira em x (as retas entre os pontos bastam para espalhar o musgo e as folhas).
const frontY = (x: number) => {
  const i = FRONT_EDGE.findIndex(([px]) => px > x)
  if (i < 0) return FRONT_EDGE[FRONT_EDGE.length - 1][1]
  if (i === 0) return FRONT_EDGE[0][1]
  return lerp(FRONT_EDGE[i - 1][1], FRONT_EDGE[i][1], (x - FRONT_EDGE[i - 1][0]) / (FRONT_EDGE[i][0] - FRONT_EDGE[i - 1][0]))
}
// Faixa na água acima da beira, de largura d(k) em cada ponto: sombra da margem, gelo.
const frontBand = (d: (k: number) => number) =>
  `${smooth(FRONT_EDGE)}L${pt(add(FRONT_EDGE[9], [0, -d(9)]))}${through(FRONT_EDGE.map((p, k) => add(p, [0, -d(k)])).reverse())}Z`
const FRONT_SHADOW = frontBand((k) => 9 + noise(k + 1180) * 6)
const FRONT_ICE = frontBand((k) => 3 + noise(k + 1190) * 5)
const FRONT_FILM = smooth(FRONT_EDGE.map((p, k) => add(p, [0, -13 - noise(k + 1185) * 4])))
// Tufinhos do sugigoke em três tons, maiores perto de quem olha.
const FRONT_MOSS = [0, 1, 2].map((tone) => Array.from({ length: 1100 }, (_, k) => k).filter((k) => Math.floor(noise(k + 1202) * 3) === tone).map((k) => {
  const x = -6 + noise(k + 1200) * 612
  const top = frontY(x)
  const y = top + 3 + noise(k + 1201) ** 0.9 * (726 - top)
  return tuft([x, y], 0.6 + ((y - 630) / 100) * 0.9)
}).join(''))
// Montinhos do musgo, que pegam a luz no alto, e as dobras na sombra logo abaixo deles.
const FRONT_HUMPS = Array.from({ length: 12 }, (_, k): Pt => {
  const x = 10 + k * 48 + noise(k + 1210) * 20
  return [x, frontY(x) + 10 + noise(k + 1211) * 14]
})
const FRONT_HUMMOCKS = FRONT_HUMPS.map((c, k) => blob(c, 22 + noise(k + 1212) * 10, 5 + noise(k + 1213) * 3, 1214 + k * 7, 0.3)).join('')
const FRONT_HOLLOWS = FRONT_HUMPS.map((c, k) => blob(add(c, [8, 7]), 18 + noise(k + 1215) * 8, 2.6, 1216 + k * 7, 0.4)).join('')
// Falhas na neve do inverno, onde ela derreteu e o musgo aparece.
const FRONT_THAW = [[160, 668, 14, 4], [318, 690, 12, 3.4], [480, 708, 16, 3], [60, 690, 20, 4], [250, 706, 18, 4], [400, 714, 14, 3]]
  .map(([x, y, rx, ry], k) => blob([x, y], rx, ry, 1260 + k * 5, 0.5)).join('')

// Pedras da margem da frente, de trás para a frente.
const FRONT_ROCKS = {
  corner: stone([-8, 650], 46, 34, 5, 0.6),
  big: stone([78, 652], 150, 64, 3, 0.32),
  pebble: stone([180, 664], 38, 17, 9),
  mid: stone([256, 686], 108, 42, 7, 0.38),
  small: stone([322, 694], 30, 13, 11),
  low: stone([440, 708], 86, 28, 13, 0.4),
  tip: stone([522, 714], 36, 13, 15),
}
// Manchas de sol que passam pela copa do pinheiro da moldura e caem no musgo, e o musgo mais escuro e úmido que se
// junta no pé de cada pedra.
const SUNFLECKS = Array.from({ length: 16 }, (_, k) => {
  const x = 20 + noise(k + 1370) * 520
  return blob([x, frontY(x) + 8 + noise(k + 1371) * (712 - frontY(x))], 5 + noise(k + 1372) * 7, 1.6 + noise(k + 1373) * 1.4, 1374 + k * 5, 0.4)
}).join('')
const ROCK_FEET = Object.values(FRONT_ROCKS).map(({ ps, base }, k) => blob([(ps[0][0] + ps[8][0]) / 2, base + 1], (ps[8][0] - ps[0][0]) * 0.58, 3.6, 1460 + k * 5, 0.4)).join('')
const FRONT_FERNS = [fern([166, 662], 0.9, 920), fern([368, 690], 0.85, 940)]
const FRONT_SASA = sasa([22, 670], 1, 900)
const FRONT_NANDINA = nandina([206, 660], 1, 980)
const FRONT_HORSETAIL = horsetail([494, 704], 1, 1000)
const FRONT_LYCORIS = [lycoris([226, 672], 0.95, 1020, 4), lycoris([392, 694], 1, 1040)]
const FRONT_IRIS = iris([562, 702], 0.95, 1060)
// Folhas do bordo da moldura caídas no musgo, no alto das pedras e boiando rente à beira.
const FRONT_FALLEN = leafPile(Array.from({ length: 70 }, (_, k): [Pt, number] => {
  const x = noise(k + 1230) * 590
  const y = frontY(x) + 4 + noise(k + 1231) * (722 - frontY(x))
  return [[x, y], 2.6 + ((y - 630) / 90) * 2.4]
}), 1240, 0.5)
const FRONT_ROCK_LEAVES = leafPile([FRONT_ROCKS.big, FRONT_ROCKS.mid, FRONT_ROCKS.low].flatMap((r, j) =>
  [0.3, 0.46, 0.6, 0.72].map((u, k): [Pt, number] => [add(topAt(r.ps, u + (noise(j * 9 + k + 1250) - 0.5) * 0.1), [0, 2 + noise(j * 9 + k + 1251) * 3]), 3.2])), 1255, 0.5)
const FRONT_FLOATING = leafPile(Array.from({ length: 10 }, (_, k): [Pt, number] => {
  const x = 60 + noise(k + 1270) * 500
  return [[x, frontY(x) - 4 - noise(k + 1271) * 14], 3 + noise(k + 1272) * 1.4]
}), 1275, 0.45)
// Amagaeru (perereca-japonesa) verde-viva no alto da pedra baixa, no verão, com a faixa escura pelo olho e a garganta
// que pulsa.
const FROG_AT = topAt(FRONT_ROCKS.low.ps, 0.42)
// Cápsulas do sugigoke: hastes finas avermelhadas com a urna na ponta, que sobem na primavera e secam no verão.
const MOSS_SPORES = Array.from({ length: 140 }, (_, k) => {
  const x = noise(k + 1320) * 600
  const foot: Pt = [x, frontY(x) + 6 + noise(k + 1321) * (720 - frontY(x))]
  return { foot, tip: add(foot, [(noise(k + 1322) - 0.5) * 2, -3.4 - noise(k + 1323) * 1.6]) }
})
const SPORES = {
  stalks: MOSS_SPORES.map(({ foot, tip }) => `M${pt(foot)}L${pt(tip)}`).join(''),
  urns: MOSS_SPORES.map(({ tip }) => fleck(tip)).join(''),
}
// Sumire (violetas) no musgo da primavera: folhas em coração rente ao chão e as flores roxas de miolo branco.
const VIOLETS: Pt[] = [[132, 662], [300, 676], [470, 700], [60, 656], [214, 672], [520, 708], [380, 688]]
const VIOLET = {
  leaves: VIOLETS.flatMap((c, k) => [-1, 0, 1].map((j) => fleck(add(c, [j * 2.6, 1 + Math.abs(j) * 0.6 - noise(k * 3 + j + 1330)])))).join(''),
  petals: VIOLETS.flatMap((c, k) => [[-2, -4], [2.4, -5.2], [0.4, -6.6]].slice(0, 2 + (k % 2)).map((d) => fleck(add(c, d as Pt)))).join(''),
}
// Teia da jorō-gumo entre o nanten e a pedra grande, com o orvalho da manhã de outono nos fios e a aranha no meio.
const WEB_AT: Pt = [188, 630]
const WEB_ANGLES = Array.from({ length: 10 }, (_, k) => k * 36 + (noise(k + 1340) - 0.5) * 14)
const WEB = {
  spokes: WEB_ANGLES.map((a) => `M${pt(WEB_AT)}L${pt(add(WEB_AT, polar(11, a)))}`).join(''),
  rings: [0.3, 0.45, 0.6, 0.75, 0.9].map((f) => `M${WEB_ANGLES.map((a) => pt(add(WEB_AT, polar(11 * f, a)))).join('L')}Z`).join(''),
  dew: WEB_ANGLES.map((a, k) => fleck(add(WEB_AT, polar(11 * (0.45 + (k % 3) * 0.15), a)))).join(''),
}
// Cogumelos que brotam no musgo depois das chuvas de outono: pé creme e chapéu marrom com a luz no alto.
const MUSHROOMS = ([[148, 664], [168, 668], [292, 682], [358, 694], [376, 692], [476, 706], [62, 660]] as Pt[]).map((c, k): [Pt, number] => [c, 0.8 + noise(k + 1360) * 0.5])
const MUSHROOM = {
  stems: MUSHROOMS.map(([[x, y], k]) => `M${num(x)} ${num(y)}v${num(-2.6 * k)}`).join(''),
  caps: MUSHROOMS.map(([[x, y], k]) => `M${num(x - 2.4 * k)} ${num(y - 2.4 * k)}Q${num(x)} ${num(y - 5.6 * k)} ${num(x + 2.4 * k)} ${num(y - 2.4 * k)}Z`).join(''),
  shine: MUSHROOMS.map(([[x, y], k]) => fleck([x - 0.8 * k, y - 3.8 * k])).join(''),
}
// Pegadas de passarinho na neve da margem: três dedos para a frente e um para trás, em fila torta.
const TRACKS = Array.from({ length: 14 }, (_, k): Pt => [70 + k * 26 + (noise(k + 1350) - 0.5) * 6, 668 + k * 1.6 + (k % 2 ? 2.6 : -2.6)])
  .map(([x, y]) => `M${num(x)} ${num(y)}l-1.4 -1.6M${num(x)} ${num(y)}l0.3 -2.2M${num(x)} ${num(y)}l1.6 -1.2M${num(x)} ${num(y)}l-0.4 1.2`).join('')

/*
 * Profundidade da margem da frente. Na água logo além da beira, rasa e transparente, as pedras do fundo com o alto
 * aceso; por cima, o espelho escuro do barranco de musgo. Em terra, o cascalho miúdo na linha da beira, com a sombra de
 * cada pedrinha, e as touceiras de musgo mais perto de quem olha, grandes e de relevo forte, que empurram o resto para
 * trás.
 */
const SHALLOW_STONES = Array.from({ length: 26 }, (_, k) => {
  const x = 4 + noise(k + 1500) * 590
  const r = 2.6 + noise(k + 1501) * 4.4
  return { at: [x, frontY(x) - 4 - noise(k + 1502) * 18] as Pt, r }
})
const SHALLOWS = {
  stones: SHALLOW_STONES.map(({ at, r }, k) => blob(at, r, r * 0.4, 1510 + k * 3, 0.35)).join(''),
  lit: SHALLOW_STONES.map(({ at: [x, y], r }, k) => blob([x - r * 0.2, y - r * 0.14], r * 0.55, r * 0.14, 1511 + k * 3, 0.3)).join(''),
}
const FRONT_SHOAL = frontBand((k) => 20 + noise(k + 1525) * 8)
const FRONT_LAPS = [3, 7, 12, 18].map((off, r) => Array.from({ length: 22 - r * 3 }, (_, k) => {
  const x = 6 + ((k + noise(r * 40 + k + 1620)) / (22 - r * 3)) * 590
  const l = 8 + r * 5 + noise(r * 40 + k + 1621) * 8
  const y = frontY(x) - off - noise(r * 40 + k + 1622) * 1.4
  return `M${num(x)} ${num(y)}q${num(l / 2)} ${num(-0.8 - r * 0.3)} ${num(l)} ${num(frontY(x + l) - frontY(x))}`
}).join('')).join('')
const FRONT_MIRROR = frontBand((k) => 5 + noise(k + 1520) * 3)
const GRAVEL = Array.from({ length: 90 }, (_, k) => {
  const x = noise(k + 1530) * 600
  const r = 0.9 + noise(k + 1531) * 1.8
  return { at: [x, frontY(x) + 1.5 + noise(k + 1532) * 5] as Pt, r }
})
const PEBBLES = {
  body: GRAVEL.map(({ at, r }, k) => blob(at, r * 1.3, r * 0.7, 1540 + k, 0.3)).join(''),
  lit: GRAVEL.map(({ at: [x, y], r }) => dot([x - r * 0.3, y - r * 0.3], r * 0.45)).join(''),
  shadow: GRAVEL.map(({ at: [x, y], r }) => `M${num(x - r * 1.2)} ${num(y + r * 0.4)}q${num(r * 1.3)} ${num(r * 0.8)} ${num(r * 2.6)} 0`).join(''),
}
// Água junto da margem da frente: a sombra do barranco, a película clara, o gelo do inverno e as folhas que boiam.
function FrontWater({ s }: { s: Season }) {
  return (
    <g>
      <path d={FRONT_SHOAL} fill="#8C8A6A" opacity={[0.16, 0.12, 0.16, 0.1][s]} />
      <g opacity={[0.6, 0.45, 0.65, 0.7][s]}>
        <path d={SHALLOWS.stones} fill={ROCK_DARK[s]} />
        <path d={SHALLOWS.lit} fill={PALETTE.rock[s]} opacity={0.7} />
      </g>
      <path d={FRONT_MIRROR} fill={MOSS_DARK[s]} opacity={0.4} />
      <path d={FRONT_SHADOW} fill={WATER_SHADE[s]} opacity={0.4} />
      <path d={FRONT_FILM} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.8} opacity={0.3} />
      <path d={FRONT_LAPS} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.7} strokeLinecap="round" opacity={[0.4, 0.45, 0.4, 0.15][s]} />
      <path d={FRONT_ICE} fill={ICE} opacity={on(s, 3) * 0.6} />
      <FallenLeaves pile={FRONT_FLOATING} s={s} />
    </g>
  )
}

// Chão da margem da frente: o musgo em degradê, os montinhos na luz e as dobras na sombra, os tufinhos, a borda do
// barranco, as folhas do outono e o manto de neve do inverno com as falhas.
function FrontGround({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={FRONT_LAND} fill={def.url('kk-shore-front')} />
      <path d={FRONT_HOLLOWS} fill={MOSS_DARK[s]} opacity={0.45} />
      <path d={FRONT_HUMMOCKS} fill={MOSS_LIGHT[s]} opacity={0.35} />
      <g fill="none" strokeLinecap="round" strokeWidth={0.7}>
        <path d={FRONT_MOSS[0]} stroke={MOSS_DARK[s]} />
        <path d={FRONT_MOSS[1]} stroke={PALETTE.moss[s]} />
        <path d={FRONT_MOSS[2]} stroke={MOSS_LIGHT[s]} />
      </g>
      <path d={SUNFLECKS} fill={PALETTE.light[s]} opacity={[0.22, 0.2, 0.16, 0][s]} />
      <path d={ROCK_FEET} fill={MOSS_DARK[s]} opacity={0.5} />
      <path d={smooth(FRONT_EDGE)} fill="none" stroke={EARTH[s]} strokeWidth={2.4} />
      <path d={PEBBLES.shadow} fill="none" stroke="#14200E" strokeWidth={0.9} opacity={0.4} />
      <path d={PEBBLES.body} fill={shade(PALETTE.rock[s], 0.85)} />
      <path d={PEBBLES.lit} fill={PALETTE.light[s]} opacity={0.4} />
      <g fill="none" strokeLinecap="round" opacity={[1, 0.7, 0, 0][s]}>
        <path d={SPORES.stalks} stroke="#9A4A2A" strokeWidth={0.4} />
        <path d={SPORES.urns} stroke="#7A5A2E" strokeWidth={1.2} />
      </g>
      <g fill="none" strokeLinecap="round" opacity={on(s, 0)}>
        <path d={VIOLET.leaves} stroke="#3E6A2E" strokeWidth={3} />
        <path d={VIOLET.petals} stroke="#7448B0" strokeWidth={2.4} />
        <path d={VIOLET.petals} stroke="#F4ECFF" strokeWidth={0.6} />
      </g>
      <FallenLeaves pile={FRONT_FALLEN} s={s} />
      <g opacity={on(s, 3)}>
        <path d={FRONT_LAND} fill={SNOW} />
        <path d={FRONT_HOLLOWS} fill={SNOW_SHADE} opacity={0.7} />
        <path d={FRONT_THAW} fill={PALETTE.moss[3]} />
        <path d={TRACKS} fill="none" stroke="#9AA8BA" strokeWidth={0.6} strokeLinecap="round" />
      </g>
      <g opacity={on(s, 2)}>
        <path d={MUSHROOM.stems} fill="none" stroke="#E8DCC0" strokeWidth={1.1} />
        <path d={MUSHROOM.caps} fill="#8A5A34" />
        <path d={MUSHROOM.shine} fill="none" stroke="#C89A6A" strokeWidth={1} strokeLinecap="round" />
      </g>
    </g>
  )
}

// Pedras e plantas da margem da frente, de trás para a frente.
function FrontPlants({ s }: { s: Season }) {
  const r = FRONT_ROCKS
  return (
    <g>
      <Rock r={r.corner} s={s} />
      <Rock r={r.big} s={s} wet={0.6} />
      <g opacity={on(s, 0)}>
        <path d={FUKI_BRACTS} fill="#B4D27A" />
        <path d={FUKI_HEARTS} fill="#E8E2A0" />
      </g>
      <Nandina f={FRONT_NANDINA} s={s} />
      <Rock r={r.pebble} s={s} />
      <Fern f={FRONT_FERNS[0]} s={s} />
      <Sasa f={FRONT_SASA} s={s} />
      <Lycoris l={FRONT_LYCORIS[0]} s={s} />
      <Rock r={r.mid} s={s} wet={0.8} />
      <Rock r={r.small} s={s} />
      <Fern f={FRONT_FERNS[1]} s={s} />
      <Lycoris l={FRONT_LYCORIS[1]} s={s} />
      <Iris f={FRONT_IRIS} s={s} />
      <Horsetail f={FRONT_HORSETAIL} s={s} />
      <Rock r={r.low} s={s} wet={1} />
      <Rock r={r.tip} s={s} wet={1} />
      <FallenLeaves pile={FRONT_ROCK_LEAVES} s={s} />
      <g fill="none" strokeLinecap="round" opacity={on(s, 2)}>
        <path d={WEB.spokes + WEB.rings} stroke="#EEF2F4" strokeWidth={0.25} opacity={0.7} />
        <path d={WEB.dew} stroke="#FFFFFF" strokeWidth={0.9} />
        <path d={fleck(WEB_AT)} stroke="#2A2418" strokeWidth={2} />
        <path d={fleck(add(WEB_AT, [0.4, 0.6]))} stroke="#E8C030" strokeWidth={1} />
      </g>
      <g transform={`translate(${pt(FROG_AT)})`} opacity={on(s, 1)}>
        <path d="M-5 0C-5 -3 -2 -5 1 -5C4 -5 6 -3 6 -1C6 0 5 0.6 4 0.6H-4C-4.6 0.6 -5 0.4 -5 0Z" fill="#6CB03A" />
        <path d="M-4 0.4C-5 0.4 -6.4 0.8 -6.6 1.2M5 0.4C6 0.6 7 1 7.4 1.4" fill="none" stroke="#5A9A30" strokeWidth={1} strokeLinecap="round" />
        <path d="M-4.4 -3.4L-0.6 -3" fill="none" stroke="#2E3A22" strokeWidth={0.9} />
        <circle cx="-2.4" cy="-4.2" r="0.9" fill="#1A1A10" />
        <circle className="kk-shore-throat" cx="-3.4" cy="-1" r="1.3" fill="#E8EEC8" />
      </g>
    </g>
  )
}

// Pedras do canto de baixo à direita, com o pé na água e uma samambaia entre elas.
const CORNER = {
  far: stone([1302, 716], 84, 76, 37, 0.5),
  left: stone([1064, 738], 54, 24, 31),
  mid: stone([1124, 744], 132, 58, 33, 0.4),
  near: stone([1224, 752], 176, 92, 35, 0.42),
}
const CORNER_FERN = fern([1176, 716], 1.05, 960, 6)
const CORNER_LEAVES = leafPile([CORNER.mid, CORNER.near].flatMap((r, j) =>
  [0.34, 0.5, 0.62, 0.7].map((u, k): [Pt, number] => [add(topAt(r.ps, u + (noise(j * 9 + k + 1290) - 0.5) * 0.12), [0, 2 + noise(j * 9 + k + 1291) * 4]), 4])), 1295, 0.5)

// Seguro-sekirei (alvéola-japonesa), que vive o ano todo na beira das águas de Quioto: preta de testa e sobrancelha
// brancas, barriga branca, abanando sem parar a cauda comprida de bordas brancas.
const WAGTAIL_AT = add(topAt(CORNER.mid.ps, 0.38), [0, 1])

const CORNER_CAST = Object.values(CORNER).map(({ ps, base }, k) => {
  const w = ps[8][0] - ps[0][0]
  return blob([(ps[0][0] + ps[8][0]) / 2 + w * 0.2, base - (base - ps[4][1]) * 0.55], w * 0.55, (base - ps[4][1]) * 0.3, 1640 + k * 3, 0.3)
}).join('')
const CORNER_SHALLOWS = Array.from({ length: 12 }, (_, k): [Pt, number] => [[1010 + noise(k + 1650) * 270, 676 + noise(k + 1651) * 40], 3 + noise(k + 1652) * 5])
const CORNER_BED = {
  stones: CORNER_SHALLOWS.map(([c, r], k) => blob(c, r, r * 0.4, 1660 + k * 3, 0.35)).join(''),
  lit: CORNER_SHALLOWS.map(([[x, y], r], k) => blob([x - r * 0.2, y - r * 0.14], r * 0.55, r * 0.14, 1661 + k * 3, 0.3)).join(''),
}

function CornerRocks({ s }: { s: Season }) {
  return (
    <g>
      <g opacity={[0.5, 0.4, 0.55, 0.6][s]}>
        <path d={CORNER_BED.stones} fill={ROCK_DARK[s]} />
        <path d={CORNER_BED.lit} fill={PALETTE.rock[s]} opacity={0.7} />
      </g>
      <path d={CORNER_CAST} fill={WATER_SHADE[s]} opacity={[0.35, 0.4, 0.35, 0.15][s]} />
      <Rock r={CORNER.far} s={s} moss={0.5} wet={1} />
      <Rock r={CORNER.left} s={s} moss={0.4} wet={1} />
      <Rock r={CORNER.mid} s={s} moss={0.8} wet={1} />
      <g transform={`translate(${pt(WAGTAIL_AT)})`}>
        <path d="M-1 0l-0.6 -3M1 0l0.2 -3" fill="none" stroke="#2A2620" strokeWidth={0.6} />
        <path className="kk-shore-bob" d="M4 -6L13 -8L13.4 -7L4.6 -4.6Z" fill="#1A1A1C" />
        <path d="M-6 -6C-6 -8.6 -3.6 -10 -1 -9.6C2 -9.2 4 -7.6 5 -6L4 -4C1 -3 -3 -3 -5 -4C-5.6 -4.6 -6 -5.2 -6 -6Z" fill="#1E1E22" />
        <path d="M-5 -4.4C-3 -3 1 -3 4 -4.4C1 -5.2 -3 -5.4 -5 -4.4Z" fill="#F4F4F0" />
        <path d="M-2 -8.4C0 -8 2 -7 3.6 -6" fill="none" stroke="#E8E8E4" strokeWidth={0.6} />
        <circle cx="-6.4" cy="-9" r="2.6" fill="#1A1A1C" />
        <path d="M-8.8 -9.4C-7.8 -11 -5.6 -11.4 -4.2 -10.2M-8.4 -7.6C-7.6 -6.8 -6.6 -6.8 -6 -7.2" fill="none" stroke="#F4F4F0" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M-8.8 -8.8L-11 -8.4L-8.8 -8Z" fill="#141414" />
      </g>
      <Fern f={CORNER_FERN} s={s} />
      <Rock r={CORNER.near} s={s} moss={0.9} wet={1} />
      <FallenLeaves pile={CORNER_LEAVES} s={s} />
    </g>
  )
}

/*
 * Kinkaku-ji-gaki ao longo do caminho, da borda esquerda até o mourão do fim: varas finas de bambu em pé (tateko), uma
 * travessa (dōbuchi) amarrada a elas e, por cima, o tamabuchi, o feixe de bambu rachado que fecha o alto, amarrado de
 * espaço em espaço com corda preta em xis. O alto foge um pouco para o fundo à direita; o pé fica fora do quadro.
 */
const FENCE_END = 436
const fenceTop = (x: number) => 684 + (x + 10) * 0.03
const FENCE_FOOT = 736
const FENCE_POSTS = [2, 146, 292, FENCE_END]
const TATEKO = Array.from({ length: 68 }, (_, i) => 5 + i * 6.35 + (noise(i + 1100) - 0.5) * 0.9)
  .filter((x) => x < FENCE_END - 4 && FENCE_POSTS.every((p) => Math.abs(p - x) > 4.5))
const RAIL_DROP = 17
const rail = (drop: number) => `M-10 ${num(fenceTop(-10) + drop)}L${FENCE_END + 4} ${num(fenceTop(FENCE_END + 4) + drop)}`
const TIES = Array.from({ length: 23 }, (_, i) => 8 + i * 19.2).filter((x) => x < FENCE_END)
const FENCE = {
  tateko: TATEKO.map((x) => `M${num(x)} ${num(fenceTop(x) + 3)}V${FENCE_FOOT}`).join(''),
  shine: TATEKO.map((x) => `M${num(x - 0.7)} ${num(fenceTop(x) + 5)}V${FENCE_FOOT}`).join(''),
  nodes: TATEKO.map((x, i) => [14, 30].map((d) => `M${num(x - 1.7)} ${num(fenceTop(x) + d + noise(i + 1150) * 8)}h3.4`).join('')).join(''),
  railTies: TATEKO.filter((_, i) => i % 2 === 0).map((x) => {
    const y = fenceTop(x) + RAIL_DROP
    return `M${num(x - 2)} ${num(y - 2.2)}l4 4.4M${num(x + 2)} ${num(y - 2.2)}l-4 4.4`
  }).join(''),
  strips: [-2.4, -0.8, 0.8, 2.4].map(rail).join(''),
  ties: TIES.map((x) => {
    const y = fenceTop(x)
    return `M${num(x - 1.8)} ${num(y - 4.2)}l3.6 8.4M${num(x + 1.8)} ${num(y - 4.2)}l-3.6 8.4`
  }).join(''),
  // Pontas soltas da corda (warabi-nawa) penduradas sob cada nó.
  tails: TIES.map((x) => `M${num(x)} ${num(fenceTop(x) + 4.2)}l-1 3.2M${num(x)} ${num(fenceTop(x) + 4.2)}l1.1 3.4`).join(''),
  posts: FENCE_POSTS.map((x) => `M${num(x)} ${num(fenceTop(x) - 5)}V${FENCE_FOOT}`).join(''),
  postCaps: FENCE_POSTS.map((x) => dot([x, fenceTop(x) - 5], 3)).join(''),
  postNodes: FENCE_POSTS.map((x) => `M${num(x - 3.4)} ${num(fenceTop(x) + 12)}h6.8M${num(x - 3.4)} ${num(fenceTop(x) + 34)}h6.8`).join(''),
  // Sombra que a cerca joga no musgo atrás dela (o sol vem de trás de quem olha).
  shadow: `M-10 ${num(fenceTop(-10) - 3)}L${FENCE_END} ${num(fenceTop(FENCE_END) - 3)}L${FENCE_END - 6} ${num(fenceTop(FENCE_END) - 11)}L-10 ${num(fenceTop(-10) - 13)}Z`,
  snow: `${smooth(samples(24).map((u): Pt => [-10 + u * (FENCE_END + 14), fenceTop(-10 + u * (FENCE_END + 14)) - 4.6 - noise(u * 90 + 1160) * 2.6]))}` +
    `L${num(FENCE_END + 4)} ${num(fenceTop(FENCE_END) - 2)}L-10 ${num(fenceTop(-10) - 2)}Z`,
  postSnow: FENCE_POSTS.map((x, k) => blob([x, fenceTop(x) - 7.4], 4, 2, 1170 + k * 3, 0.3)).join(''),
  // Rachas finas ao comprido em parte dos bambus, abertas pelo sol e pela geada, o lado direito de cada vara na sombra e
  // o anel claro logo abaixo de cada nó.
  cracks: TATEKO.filter((_, i) => noise(i + 1180) > 0.62).map((x, i) => `M${num(x + 0.5)} ${num(fenceTop(x) + 6 + noise(i + 1181) * 8)}v${num(8 + noise(i + 1182) * 14)}`).join(''),
  edge: TATEKO.map((x) => `M${num(x + 1.2)} ${num(fenceTop(x) + 4)}V${FENCE_FOOT}`).join(''),
  nodeLight: TATEKO.map((x, i) => [14, 30].map((d) => `M${num(x - 1.4)} ${num(fenceTop(x) + d + noise(i + 1150) * 8 + 1)}h2.8`).join('')).join(''),
  // O nó de cada amarração, onde as duas voltas da corda se cruzam, e as manchas de líquen nos mourões velhos.
  knots: TIES.map((x) => dot([x, fenceTop(x)], 1.4)).join(''),
  // O musgo visto pelas frestas, mais escuro que o da frente porque fica atrás das varas e à sombra delas.
  back: `M-10 ${num(fenceTop(-10) + 2)}L${FENCE_END + 4} ${num(fenceTop(FENCE_END + 4) + 2)}V${FENCE_FOOT}H-10Z`,
  // A sombra que o tamabuchi e a travessa deitam nas varas logo abaixo deles.
  railShade: TATEKO.map((x) => `M${num(x)} ${num(fenceTop(x) + 4.4)}v3.4M${num(x)} ${num(fenceTop(x) + RAIL_DROP + 2.2)}v2.6`).join(''),
  lichen: FENCE_POSTS.flatMap((x, k) => [0, 1, 2, 3].map((j) => blob([x + (noise(k * 9 + j + 1190) - 0.5) * 3.4, fenceTop(x) + 4 + j * 7 + noise(k * 9 + j + 1191) * 4], 1.2, 0.8, 1192 + k * 9 + j, 0.5))).join(''),
}

// Entre a beira e a cerca (que tapa o resto) e, depois do fim dela, até a borda de baixo; maiores quanto mais embaixo.
const CLUMPS = Array.from({ length: 26 }, (_, k): [Pt, number] => {
  const x = noise(k + 1550) * 590
  const y = lerp(frontY(x) + 10, x < FENCE_END ? fenceTop(x) + 2 : 722, noise(k + 1551))
  return [[x, y], 5 + ((y - 640) / 80) * 9 + noise(k + 1552) * 4]
})
const CLUMP = {
  body: CLUMPS.map(([c, r], k) => blob(c, r, r * 0.42, 1560 + k * 3, 0.4)).join(''),
  lit: CLUMPS.map(([[x, y], r], k) => blob([x - r * 0.2, y - r * 0.2], r * 0.62, r * 0.2, 1561 + k * 3, 0.4)).join(''),
  belly: CLUMPS.map(([[x, y], r]) => `M${num(x - r * 0.95)} ${num(y + r * 0.05)}Q${num(x)} ${num(y + r * 0.55)} ${num(x + r * 0.95)} ${num(y + r * 0.05)}Q${num(x)} ${num(y + r * 0.28)} ${num(x - r * 0.95)} ${num(y + r * 0.05)}Z`).join(''),
  tufts: CLUMPS.flatMap(([[x, y], r], k) => Array.from({ length: Math.round(r / 1.6) }, (_, j) =>
    tuft([x + (noise(k * 20 + j + 1570) - 0.5) * r * 1.6, y - r * 0.15 + (noise(k * 20 + j + 1571) - 0.5) * r * 0.4], 1.4 + r * 0.04))).join(''),
}

function FrontDepth({ s }: { s: Season }) {
  return (
    <g>
      <path d={CLUMP.belly} fill={shade(MOSS_DARK[s], 0.7)} opacity={0.75} />
      <path d={CLUMP.body} fill={PALETTE.moss[s]} />
      <path d={CLUMP.lit} fill={MOSS_LIGHT[s]} opacity={0.6} />
      <path d={CLUMP.tufts} fill="none" stroke={MOSS_LIGHT[s]} strokeWidth={0.9} strokeLinecap="round" />
      <g opacity={on(s, 3)}>
        <path d={CLUMP.body} fill={SNOW} />
        <path d={CLUMP.belly} fill={SNOW_SHADE} />
      </g>
    </g>
  )
}

// Capim alto (chikara-shiba) que cresce na frente da cerca, cortado pela borda de baixo: lâminas largas e escuras, com a
// nervura acesa, por cima de tudo o que fica atrás.
const BLADES = Array.from({ length: 70 }, (_, k) => {
  const x = -6 + noise(k + 1600) * (FENCE_END + 10)
  const h = 14 + noise(k + 1601) * 22
  const lean = (noise(k + 1602) - 0.5) * h * 0.9
  const w = 1.2 + noise(k + 1603) * 1.2
  return { x, h, lean, w }
})
const GRASS = {
  blades: BLADES.map(({ x, h, lean, w }) => `M${num(x - w)} 724Q${num(x - w * 0.6 + lean * 0.3)} ${num(724 - h * 0.6)} ${num(x + lean)} ${num(724 - h)}Q${num(x + w * 0.4 + lean * 0.3)} ${num(724 - h * 0.55)} ${num(x + w)} 724Z`).join(''),
  ribs: BLADES.filter((_, k) => k % 2 === 0).map(({ x, h, lean }) => `M${num(x)} 724Q${num(x + lean * 0.3)} ${num(724 - h * 0.6)} ${num(x + lean * 0.92)} ${num(724 - h * 0.94)}`).join(''),
  // Espigas finas do fim do verão e do outono.
  spikes: BLADES.filter((_, k) => k % 5 === 1).map(({ x, h, lean }) => `M${num(x + lean * 0.5)} ${num(724 - h * 0.5)}q${num(lean * 0.3)} ${num(-h * 0.5)} ${num(lean * 0.6 + 2)} ${num(-h * 0.8)}`).join(''),
}
const GRASS_TONE = ['#3E6A2C', '#2A5222', '#6A6A30', '#5A5444']

function Grass({ s }: { s: Season }) {
  return (
    <g>
      <path d={GRASS.blades} fill={GRASS_TONE[s]} />
      <path d={GRASS.ribs} fill="none" stroke={shade(GRASS_TONE[s], 1.6)} strokeWidth={0.4} opacity={0.6} />
      <path d={GRASS.spikes} fill="none" stroke={['#5A7A3A', '#7A8A4A', '#B49A5A', '#8A8272'][s]} strokeWidth={0.9} strokeLinecap="round" opacity={on(s, 1, 2, 3)} />
      <path d={GRASS.blades} fill={SNOW} opacity={on(s, 3) * 0.35} />
    </g>
  )
}

function Fence({ s }: { s: Season }) {
  return (
    <g fill="none">
      <path d={FENCE.shadow} fill="#14200E" opacity={0.18} />
      <path d={FENCE.back} fill="#0E160A" opacity={0.32} />
      <path d={FENCE.tateko} stroke={BAMBOO_DARK[s]} strokeWidth={4.2} />
      <path d={FENCE.tateko} stroke={BAMBOO[s]} strokeWidth={3.1} />
      <path d={FENCE.shine} stroke={BAMBOO_LIGHT[s]} strokeWidth={0.9} opacity={0.6} />
      <path d={FENCE.edge} stroke={BAMBOO_DARK[s]} strokeWidth={0.8} opacity={0.5} />
      <path d={FENCE.cracks} stroke={BAMBOO_DARK[s]} strokeWidth={0.45} />
      <path d={FENCE.nodes} stroke={BAMBOO_DARK[s]} strokeWidth={0.8} />
      <path d={FENCE.nodeLight} stroke={BAMBOO_LIGHT[s]} strokeWidth={0.5} opacity={0.8} />
      <path d={FENCE.railShade} stroke="#1A1408" strokeWidth={3.1} opacity={0.3} />
      <path d={rail(RAIL_DROP)} stroke={BAMBOO_DARK[s]} strokeWidth={4.4} />
      <path d={rail(RAIL_DROP)} stroke={BAMBOO[s]} strokeWidth={3.2} />
      <path d={rail(RAIL_DROP - 0.8)} stroke={BAMBOO_LIGHT[s]} strokeWidth={0.8} opacity={0.6} />
      <path d={FENCE.railTies} stroke={ROPE} strokeWidth={0.9} />
      <path d={FENCE.posts} stroke={BAMBOO_DARK[s]} strokeWidth={7.4} />
      <path d={FENCE.posts} stroke={shade(BAMBOO[s], 0.88)} strokeWidth={6} />
      <path d={FENCE.postNodes} stroke={BAMBOO_DARK[s]} strokeWidth={1} />
      <path d={FENCE.lichen} fill={LICHEN[s]} opacity={0.55} />
      <path d={FENCE.postCaps} fill={BAMBOO_LIGHT[s]} stroke={BAMBOO_DARK[s]} strokeWidth={0.6} />
      <path d={rail(0)} stroke={BAMBOO_DARK[s]} strokeWidth={8.6} strokeLinecap="round" />
      <path d={rail(0)} stroke={BAMBOO[s]} strokeWidth={7} strokeLinecap="round" />
      <path d={FENCE.strips} stroke={BAMBOO_DARK[s]} strokeWidth={0.4} opacity={0.6} />
      <path d={rail(-2.6)} stroke={BAMBOO_LIGHT[s]} strokeWidth={1} opacity={0.7} />
      <path d={FENCE.ties} stroke={ROPE} strokeWidth={1.1} />
      <path d={FENCE.knots} fill={ROPE} />
      <path d={FENCE.tails} stroke={ROPE} strokeWidth={0.6} />
      <g opacity={on(s, 3)}>
        <path d={FENCE.snow} fill={SNOW} />
        <path d={FENCE.postSnow} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Pinheiro-negro que entra pelo canto de cima à esquerda: o tronco na borda, de casca em placas como casco de
 * tartaruga, e três galhos (mais um raminho que desce) com as almofadas de agulhas e as pinhas.
 */
const PF_TRUNK: Pt[] = [[-30, 200], [14, 140], [32, 70], [18, -24]]
const PF_TRUNK_D = limb(PF_TRUNK, 30, 24)
const PF_LIMBS: { c: Pt[]; r: Pt }[] = [
  { c: [[22, 128], [84, 112], [150, 134], [268, 112]], r: [12, 3.5] },
  { c: [[30, 66], [84, 44], [132, 62], [210, 40]], r: [9, 3] },
  { c: [[28, 22], [66, 4], [112, 10], [170, -12]], r: [7, 2.5] },
  { c: [[150, 133], [168, 146], [186, 150], [212, 156]], r: [3.5, 1.6] },
]
// Almofadas (centro) e a meia largura de cada uma.
const PF_PADS: Pt[] = [[262, 102], [222, 112], [176, 118], [214, 150], [118, 122], [64, 104], [204, 34], [152, 46], [96, 48], [166, -6], [106, 2]]
const PF_PAD_RX = [34, 30, 26, 22, 22, 16, 34, 28, 20, 36, 24]
const PF_CONES: Pt[] = [[236, 118], [140, 58], [188, 130]]
// Casca do pinheiro-negro velho em placas compridas e tortas, em colunas desencontradas: as fendas fundas são o tronco
// escuro que aparece entre elas, e a borda esquerda de cada placa pega a luz.
const barkPlates = () => {
  const plates: string[] = []
  const light: string[] = []
  for (let col = 0; col < 12; col++) {
    const x0 = -42 + col * 9.2
    let y0 = -40 - noise(col + 1320) * 20
    let k = 0
    while (y0 < 210) {
      const h = 12 + noise(col * 40 + k + 1321) * 20
      const w = 6.4 + noise(col * 40 + k + 1322) * 4
      const j = (i: number) => (noise(col * 97 + k * 13 + i + 1323) - 0.5) * 4
      const [l, r, t, b] = [x0 + j(0), x0 + w + j(1), y0 + 1.2, y0 + h - 1.2]
      plates.push(`M${num(l + 1)} ${num(t + j(2))}L${num(r)} ${num(t + j(3))}L${num(r + j(4) * 0.5)} ${num((t + b) / 2)}L${num(r - 0.6)} ${num(b + j(5))}L${num(l + 0.4)} ${num(b + j(6))}L${num(l + j(7) * 0.5)} ${num((t + b) / 2)}Z`)
      light.push(`M${num(l + 1.2)} ${num(t + 1.4)}L${num(l + 3)} ${num(t + 1.2)}L${num(l + 2.4)} ${num(b - 1.6)}L${num(l + 0.8)} ${num(b - 1.4)}Z`)
      y0 += h
      k++
    }
  }
  return { plates: plates.join(''), plateLight: light.join('') }
}
// Raminho de cada almofada até o ponto mais perto dos galhos, para nenhuma ficar solta no ar.
const PF_LIMB_POINTS = PF_LIMBS.flatMap(({ c }) => samples(20).map((t) => at(c, t)))
const PF_TWIGS = PF_PADS.map((c): Pt[] => {
  const gap = (p: Pt) => Math.hypot(p[0] - c[0], p[1] - c[1])
  const from = PF_LIMB_POINTS.reduce((a, b) => (gap(b) < gap(a) ? b : a))
  const bend: Pt = [lerp(from[0], c[0], 0.5), Math.min(from[1], c[1]) - 3]
  return [from, bend, bend, add(c, [0, -2])]
})
const FRAME_PINE = {
  limbs: PF_LIMBS.map(({ c, r }) => limb(c, r[0], r[1])).join('') + PF_TWIGS.map((c) => limb(c, 2.6, 1.2)).join(''),
  marks: PF_LIMBS.map(({ c, r }, k) => barkMarks(c, r[0], r[1], 18, 1300 + k * 31)).join(''),
  shadow: PF_LIMBS.map(({ c, r }) => limbBand(c, r[0], r[1], 0.1, 1)).join(''),
  gleam: PF_LIMBS.map(({ c, r }) => limbBand(c, r[0], r[1], -0.85, -0.45)).join(''),
  snow: PF_LIMBS.map(({ c, r }) => branchSnow(c, r[0], r[1], 2.4)).join(''),
  pads: PF_PADS.map((c, k) => pinePad(c, PF_PAD_RX[k], 1400 + k * 7, 11)),
  ...barkPlates(),
  // Pinhas penduradas sob as almofadas, com as escamas em losango.
  cones: PF_CONES.map((c, k) => blob(c, 2.8, 4, 1350 + k, 0.1)).join(''),
  scales: PF_CONES.map(([x, y]) => `M${x - 2.4} ${y - 2}l4.8 3M${x - 2.6} ${y + 1}l5 2.6M${x + 2.4} ${y - 2}l-4.8 3M${x + 2.6} ${y + 1}l-5 2.6`).join(''),
}

// O tronco fica parado; os galhos balançam devagar em volta de onde saem dele.
function FramePine({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <g className="kk-shore-sway" style={{ transformOrigin: '20px 100px', animationDuration: '11s' }}>
        <path d={FRAME_PINE.limbs} fill={PALETTE.bark[s]} />
        <path d={FRAME_PINE.shadow} fill={BARK_DARK[s]} opacity={0.55} />
        <path d={FRAME_PINE.gleam} fill={BARK_LIGHT[s]} opacity={0.45} />
        <path d={FRAME_PINE.marks} fill="none" stroke={BARK_DARK[s]} strokeWidth={0.9} strokeLinecap="round" />
        <path d={FRAME_PINE.snow} fill={SNOW} opacity={on(s, 3)} />
        <path d={FRAME_PINE.cones} fill="#6A5236" />
        <path d={FRAME_PINE.scales} fill="none" stroke="#3E2E1E" strokeWidth={0.5} />
        <PinePads pads={FRAME_PINE.pads} s={s} width={0.8} />
      </g>
      <path d={PF_TRUNK_D} fill={BARK_DARK[s]} />
      <g clipPath={def.url('kk-shore-bark')}>
        <path d={FRAME_PINE.plates} fill={PALETTE.bark[s]} />
        <path d={FRAME_PINE.plateLight} fill={BARK_LIGHT[s]} opacity={0.55} />
        <rect x="-40" y="-30" width="110" height="250" fill={def.url('kk-shore-trunk')} />
      </g>
    </g>
  )
}

/*
 * Bordo-japonês (momiji) que pende do canto de cima à direita: galhos que entram pela borda e ramos em arco com as
 * folhas de sete lobos aos pares (opostas), viradas para baixo como num ramo que pende, mais um raminho de três folhas no
 * meio de cada ramo. Por baixo, os raminhos nus que aparecem no inverno, com os botões avermelhados nas pontas.
 */
const MAPLE_LIMBS: { c: Pt[]; r: Pt; sprays: number; seed: number }[] = [
  { c: [[1296, -14], [1240, 14], [1150, 12], [1046, 52]], r: [8, 2.6], sprays: 8, seed: 300 },
  { c: [[1300, 40], [1250, 56], [1196, 92], [1132, 150]], r: [7, 2.2], sprays: 7, seed: 340 },
  { c: [[1250, -16], [1200, -2], [1080, -10], [948, 26]], r: [5.5, 2], sprays: 8, seed: 380 },
  { c: [[1300, 128], [1276, 150], [1254, 182], [1236, 216]], r: [5, 1.8], sprays: 4, seed: 420 },
]
const FRAME_MAPLE = MAPLE_LIMBS.map(({ c, r, sprays, seed }) => {
  const tones: string[][] = [[], [], [], []]
  const veins: string[] = []
  const stems: string[] = []
  const wood: string[] = [limb(c, r[0], r[1])]
  const bare: string[] = []
  const buds: string[] = []
  const samaras: string[] = []
  const flowers: string[] = []
  // Folha presa no ponto p do ramo, apontando para a0 puxado para baixo, porque o ramo pende.
  const leaf = (p: Pt, a0: number, i: number) => {
    const a = a0 + (90 - a0) * 0.35 + (noise(i) - 0.5) * 22
    const rr = 6.5 + noise(i + 1) * 3.5
    const base = add(p, polar(rr * 0.5, a))
    tones[Math.floor(noise(i + 2) * 4)].push(mapleLeaf(base, rr, a))
    veins.push(leafVeins(base, rr, a))
    stems.push(`M${pt(p)}L${pt(base)}`)
  }
  for (let j = 0; j < sprays; j++) {
    const from = at(c, 0.2 + (0.78 * (j + noise(seed + j) * 0.8)) / sprays)
    const ang = 100 + noise(seed + j + 20) * 60
    const len = 34 + noise(seed + j + 30) * 30
    const twig: Pt[] = [from, add(from, polar(len * 0.35, ang - 40)), add(from, polar(len * 0.7, ang - 10)), add(from, polar(len, ang))]
    wood.push(limb(twig, 1.4, 0.5))
    ;[0.3, 0.48, 0.66, 0.84, 1].forEach((u, n) => {
      const p = at(twig, u)
      const { tx, ty } = frame(twig, Math.min(u, 0.99))
      const dir = (Math.atan2(ty, tx) * 180) / Math.PI
      const id = seed * 10 + j * 97 + n * 13
      ;(u === 1 ? [dir - 30, dir, dir + 30] : [dir - 62, dir + 62]).forEach((a, m) => leaf(p, a, id + m * 5))
      ;[-35, 35].forEach((d, m) => {
        const spur = add(p, polar(5 + noise(id + 40 + m) * 6, dir + d))
        const tip = add(spur, polar(3 + noise(id + 44 + m) * 3, dir + d * 1.8))
        bare.push(`M${pt(p)}L${pt(spur)}L${pt(tip)}`)
        buds.push(fleck(tip))
      })
    })
    // Raminho lateral com três folhas na ponta, que no inverno fica nu e se bifurca.
    const sideFrom = at(twig, 0.45)
    const side = add(sideFrom, polar(12 + noise(seed + j + 50) * 6, ang + 45))
    wood.push(limb([sideFrom, mid(sideFrom, side), mid(sideFrom, side), side], 0.8, 0.4))
    ;[ang + 15, ang + 45, ang + 75].forEach((a, m) => leaf(side, a, seed * 10 + j * 97 + 70 + m * 5))
    ;[-28, 24].forEach((d) => {
      const tip = add(side, polar(7 + noise(seed + j + d) * 4, ang + 45 + d))
      bare.push(`M${pt(side)}L${pt(tip)}`)
      buds.push(fleck(tip))
    })
    buds.push(fleck(twig[3]))
    // Sâmaras em par, em V, a cada dois ramos; nos outros, os cachinhos de flores vinho de abril, pendurados.
    const p = at(twig, 0.58)
    if (j % 2 === 0) samaras.push(lens(p, 7, 70, 1.8) + lens(p, 7, 122, 1.8))
    else flowers.push([[0, 2], [-1.6, 4], [1.4, 4.6], [-0.4, 6.4], [1, 8]].map((d) => fleck(add(p, d as Pt))).join(''))
  }
  // Raminhos que sobem do galho e se bifurcam: a renda que fica contra o céu no inverno.
  samples(12).slice(1, -1).forEach((t, k) => {
    const p = at(c, t)
    const a = -90 + (noise(seed + k + 60) - 0.5) * 80
    const end = add(p, polar(10 + noise(seed + k + 61) * 10, a))
    const fork = add(mid(p, end), polar(5 + noise(seed + k + 62) * 4, a + (k % 2 ? 40 : -40)))
    bare.push(`M${pt(p)}L${pt(end)}M${pt(mid(p, end))}L${pt(fork)}`)
    buds.push(fleck(end) + fleck(fork))
  })
  return {
    origin: c[0],
    wood: wood.join(''),
    bare: bare.join(''),
    buds: buds.join(''),
    tones: tones.map((t) => t.join('')),
    veins: veins.join(''),
    stems: stems.join(''),
    samaras: samaras.join(''),
    flowers: flowers.join(''),
    snow: branchSnow(c, r[0], r[1], 2.2),
    shadow: limbBand(c, r[0], r[1], 0.1, 1),
    gleam: limbBand(c, r[0], r[1], -0.85, -0.5),
  }
})

// Cada galho balança por conta própria em volta de onde entra no quadro.
function FrameMaple({ s }: { s: Season }) {
  return (
    <g>
      {FRAME_MAPLE.map((m, i) => (
        <g key={i} className="kk-shore-sway" style={{ transformOrigin: `${m.origin[0]}px ${m.origin[1]}px`, animationDuration: `${8 + i * 1.6}s`, animationDelay: `${-i * 2.2}s` }}>
          <path d={m.wood} fill={PALETTE.bark[s]} />
          <path d={m.shadow} fill={BARK_DARK[s]} opacity={0.5} />
          <path d={m.gleam} fill={BARK_LIGHT[s]} opacity={0.4} />
          <path d={m.bare} fill="none" stroke={PALETTE.bark[s]} strokeWidth={0.75} strokeLinecap="round" />
          <path d={m.buds} fill="none" stroke="#8A3A2C" strokeWidth={1.4} strokeLinecap="round" opacity={on(s, 3)} />
          <path d={m.snow} fill={SNOW} opacity={on(s, 3)} />
          <g opacity={[1, 1, 1, 0][s]}>
            <path d={m.stems} fill="none" stroke={MAPLE_STEM[s]} strokeWidth={0.6} />
            {m.tones.map((d, k) => <path key={k} d={d} fill={MAPLE_TONES[k][s]} />)}
            <path d={m.veins} fill="none" stroke={MAPLE_DARK[s]} strokeWidth={0.35} opacity={0.5} />
          </g>
          <path d={m.samaras} fill={SAMARA[s]} opacity={[0.5, 0.9, 0, 0][s]} />
          <path d={m.flowers} fill="none" stroke="#9A2438" strokeWidth={1.5} strokeLinecap="round" opacity={on(s, 0)} />
        </g>
      ))}
    </g>
  )
}

export function Shore({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kk-shore-east')} gradientUnits="userSpaceOnUse" x1="0" y1="350" x2="0" y2="610">
          <stop offset="0" stopColor={PALETTE.moss[s]} />
          <stop offset="1" stopColor={MOSS_DARK[s]} />
        </linearGradient>
        <linearGradient id={def.id('kk-shore-front')} gradientUnits="userSpaceOnUse" x1="0" y1="630" x2="0" y2="720">
          <stop offset="0" stopColor={MOSS_LIGHT[s]} />
          <stop offset=".35" stopColor={PALETTE.moss[s]} />
          <stop offset="1" stopColor={MOSS_DARK[s]} />
        </linearGradient>
        {/* O lado direito do tronco do pinheiro da moldura, longe da luz. */}
        <linearGradient id={def.id('kk-shore-trunk')} gradientUnits="userSpaceOnUse" x1="-10" y1="0" x2="60" y2="0">
          <stop offset="0" stopColor="#000000" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.45} />
        </linearGradient>
        {/* Volume das pedras: claro no alto à esquerda, de onde vem o sol, e fechando no escuro embaixo à direita. */}
        <radialGradient id={def.id('kk-shore-rock-volume')} cx="0.32" cy="0.22" r="0.95">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.2} />
          <stop offset="0.45" stopColor={PALETTE.light[s]} stopOpacity={0} />
          <stop offset="0.75" stopColor="#000000" stopOpacity={0.1} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.34} />
        </radialGradient>
        <radialGradient id={def.id('kk-shore-vignette')} gradientUnits="userSpaceOnUse" cx="640" cy="300" r="900" gradientTransform="matrix(1 0 0 0.62 0 114)">
          <stop offset="0.62" stopColor="#0A1006" stopOpacity={0} />
          <stop offset="0.86" stopColor="#0A1006" stopOpacity={[0.2, 0.24, 0.2, 0.12][s]} />
          <stop offset="1" stopColor="#0A1006" stopOpacity={[0.34, 0.4, 0.34, 0.22][s]} />
        </radialGradient>
        <clipPath id={def.id('kk-shore-pool')}>
          <path d={EAST_POOL} />
        </clipPath>
        <clipPath id={def.id('kk-shore-bark')}>
          <path d={PF_TRUNK_D} />
        </clipPath>
      </defs>
      <EastWater s={s} />
      <EastGround s={s} />
      <Azaleas balls={AZALEAS_BACK} s={s} />
      <EastMaples s={s} />
      <EastPine s={s} />
      <Camellia s={s} />
      <Azaleas balls={AZALEAS} s={s} />
      <EastEdge s={s} />
      <EastAir s={s} />
      <CornerRocks s={s} />
      <FrontWater s={s} />
      <FrontGround s={s} />
      <FrontPlants s={s} />
      <FrontDepth s={s} />
      <Fence s={s} />
      <Grass s={s} />
      {/* O primeiro plano mais escuro nos cantos de baixo, como fica numa foto: o olho vai para o lago e o pavilhão. */}
      <rect width={1280} height={720} fill={def.url('kk-shore-vignette')} pointerEvents="none" />
      <FramePine s={s} />
      <FrameMaple s={s} />
    </g>
  )
}
