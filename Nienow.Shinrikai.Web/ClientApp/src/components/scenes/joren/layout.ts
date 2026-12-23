import { add, at, frame, noise, num, polar, pt, samples, type Pt } from '../../battle/art'

/**
 * Medidas, cores e traços compartilhados pelas partes da cachoeira de Jōren (JorenFalls). É fim de setembro: as aranhas-jorō
 * estão adultas, a higanbana floresce e as primeiras folhas do bordo já viraram. A lua fica no alto à direita (MOON): toda
 * face voltada para a direita e para cima recebe o luar frio, e as sombras caem para a esquerda. Quanto mais longe o plano,
 * mais claro e lavado pela névoa; o primeiro plano é o mais escuro e emoldura. O ponto mais claro da noite é a queda.
 * A Jorōgumo ocupa x 165 a 610 e pisa em y 292 a 302: atrás dela, só massas calmas.
 */
export const W = 680
export const H = 330
export const MOON: Pt = [490, 40]
// Derrotada, amanhece: o sol nasce atrás da serra.
export const SUN: Pt = [470, 150]
export const POOL = { x: 114, y: 268, rx: 106, ry: 15 }

export const SKY = { top: '#0C1030', mid: '#2A3062', low: '#8577A0', star: '#F2ECF8', moon: '#F6EBD0', cloud: '#5E6490', cloudLit: '#B9BAD6' }
export const RANGE = { far: '#6A6E98', mid: '#4C527C', near: '#363D5C', wood: '#242B40', lit: '#A3A8CC', fog: '#C4C2DA' }
export const ROCK = { dark: '#0E111A', base: '#232937', face: '#38425A', lit: '#66779A', rim: '#B4C6E0' }
export const WATER = { deep: '#0E2029', mid: '#28505E', lit: '#8DB6C8', foam: '#EEF7FC' }
export const MOSS = { dark: '#1C2A18', base: '#3A5530', lit: '#7E9F58', rim: '#B9CF8C' }
export const CEDAR = { dark: '#0B1514', base: '#182823', lit: '#3F5F50', rim: '#8FB3A2' }
export const BARK = { dark: '#140E0B', base: '#35261D', lit: '#6E5442', rim: '#B9A28C' }
export const MAPLE = { dark: '#3E0E16', base: '#8A1D22', lit: '#D6462C', gold: '#EB9A42' }
export const SOIL = { far: '#36473C', near: '#0F1610', grass: '#3A5238', lit: '#7D9A72' }
export const SILK = '#EEDDAE'
export const FIRE = { core: '#FFF3C0', body: '#FF9A3C', rim: '#C8401E' }

/** O que muda com a faixa de dano s e com o disfarce (lure): ver JorenFalls. */
export type Joren = { s: number; lure: boolean; dawn: boolean; torn: number; fires: number; brood: number; mist: number }
export const joren = (s: number, lure: boolean): Joren => ({
  s,
  lure,
  dawn: s === 4,
  // Quantas teias já rasgaram, chamas de aranha acesas e filhotes à vista.
  torn: lure ? 0 : s,
  fires: lure ? 14 : [12, 10, 7, 4, 0][s],
  brood: lure ? 0 : [0, 2, 4, 7, 0][s],
  mist: [0.75, 0.85, 0.95, 1, 0.55][s],
})

export const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
export const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const poly = (pts: Pt[]) => `M${pts.map(pt).join('L')}Z`
export const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
// Sorteio de a a b pelo ruído da semente.
export const pick = (seed: number, a: number, b: number) => a + noise(seed) * (b - a)
/** Linha suave pelos meios dos pontos. */
export const soft = (pts: Pt[]) => `M${pt(pts[0])}${pts.slice(1).map((p, i) => `Q${pt(pts[i])} ${pt(mid(pts[i], p))}`).join('')}L${pt(pts[pts.length - 1])}`

/** Tufos de capim entre x0 e x1, com a raiz em y: cada um é um leque de folhas que o ruído inclina. */
export const tufts = (x0: number, x1: number, y: number, n: number, h: number, seed: number) =>
  samples(n).map((u, k) => {
    const x = x0 + u * (x1 - x0) + (noise(seed + k) - 0.5) * ((x1 - x0) / n) * 0.8
    return [-0.8, -0.3, 0.2, 0.7].map((lean, j) => {
      const tall = h * pick(seed + k * 7 + j, 0.45, 1)
      return `M${num(x + lean * 1.6)} ${num(y)}q${num(lean * tall * 0.15)} ${num(-tall * 0.6)} ${num((lean + noise(seed + k + j * 3) - 0.5) * tall * 0.7)} ${num(-tall)}`
    }).join('')
  }).join('')

/** Tira que afina de w0 a w1 ao longo da cúbica c (galho, raiz, corda) e a beirada dela do lado da lua. */
export const strip = (c: Pt[], w0: number, w1: number, n = 10) => {
  const side = (k: number) => samples(n).map((t): Pt => {
    const { nx, ny } = frame(c, t)
    // A normal que olha para o alto à direita é a do luar.
    const up = nx - ny > 0 ? 1 : -1
    return add(at(c, t), [nx * up * k * (w0 + (w1 - w0) * t) / 2, ny * up * k * (w0 + (w1 - w0) * t) / 2])
  })
  return { body: poly([...side(1), ...side(-1).reverse()]), lit: poly([...side(1), ...side(0.35).reverse()]) }
}
export const join = (parts: { body: string; lit: string }[]) => ({ body: parts.map((p) => p.body).join(''), lit: parts.map((p) => p.lit).join('') })

/**
 * Teia de aranha em volta de c: spokes raios de comprimento desigual e as voltas caídas para dentro. kept diz que raios
 * sobraram (rasgada, os outros somem e três fios pendem do centro).
 */
export const orb = (c: Pt, r: number, seed: number, spokes = 14, kept: (j: number) => boolean = () => true) => {
  const end = (j: number, f: number) => add(c, polar(r * f * (0.8 + noise((j % spokes) + seed) * 0.4), (j % spokes) * (360 / spokes) + 8 * (noise((j % spokes) + seed + 40) - 0.5)))
  const all = Array.from({ length: spokes }, (_, j) => j)
  const rays = all.filter(kept).map((j) => `M${pt(c)}L${pt(end(j, 1))}`).join('')
  const rings = [0.16, 0.24, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82, 0.92].map((f) => all.filter((j) => kept(j) && kept((j + 1) % spokes)).map((j) => {
    const [a, b] = [end(j, f), end(j + 1, f)]
    return `M${pt(a)}Q${pt(mix(c, mid(a, b), 0.93))} ${pt(b)}`
  }).join('')).join('')
  const loose = all.every(kept) ? '' : [0, 1, 2].map((n) => `M${pt(c)}q${num(-4 + n * 5)} ${num(r * 0.4)} ${num(-2 + n * 3)} ${num(r * (0.6 + noise(n + seed) * 0.4))}`).join('')
  return { rays, rings, loose }
}
