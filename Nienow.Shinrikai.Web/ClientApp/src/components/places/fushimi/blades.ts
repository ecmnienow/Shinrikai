import { noise, pt, samples, type Pt } from '../../battle/art'
import { disc, lens, line, local, poly, rand } from './branching'

/**
 * Folhas e flores desenhadas uma a uma: cada função devolve as peças da mesma cor em separado, para que centenas delas
 * caibam em poucos paths. tilt achata de través quem está virado de lado; bend curva a nervura do meio.
 */
export type Blade = { fill: string; dim: string; veins: string }
export const merge = <K extends string>(parts: Record<K, string>[], key: K) => parts.map((p) => p[key]).join('')

const rad = (deg: number) => (deg * Math.PI) / 180
const fan = (c: Pt, r: number, deg: number, tilt: number) => (a: number, k: number) => local(c, deg, r * k * Math.cos(rad(a)), r * k * Math.sin(rad(a)) * tilt)

/** Folha de cerejeira: oval de ponta comprida, serrilha fina e nervuras em espinha que se curvam para a ponta. */
export const cherryLeaf = (c: Pt, len: number, deg: number, tilt: number, bend: number, bite = 0): Blade => {
  const p = (t: number, v: number) => local(c, deg + bend * t, len * t, v * tilt * len * 0.27 * Math.sin(Math.PI * t ** 0.68))
  // bite é a altura da mordida de lagarta: um arco que falta na metade de lá, até perto da nervura.
  const gone = (t: number) => bite > 0 && Math.abs(t - bite) < 0.13
  const half = (side: number) => samples(16).map((t, k) => p(t, side * (side > 0 && gone(t) ? 0.24 + 4 * Math.abs(t - bite) : k % 2 ? 1.12 : 0.93)))
  const rib = samples(5).map((t) => p(t, 0))
  return {
    fill: poly([...half(-1), ...half(1).reverse()]),
    dim: poly([...half(1), ...rib.reverse()]),
    veins: line(samples(5).map((t) => p(t * 0.95, 0))) + [0.12, 0.25, 0.38, 0.51, 0.64].flatMap((t) => [-0.82, 0.82].filter((v) => v < 0 || !gone(t + 0.12)).map((v) => `M${pt(p(t, 0))}Q${pt(p(t + 0.06, v * 0.6))} ${pt(p(t + 0.17, v))}`)).join(''),
  }
}

// Bordo iroha-momiji: ângulo e comprimento dos sete lobos; TEETH é a serrilha de meia borda, do seio à ponta.
const LOBES: Pt[] = [[-130, 0.42], [-86, 0.72], [-42, 0.94], [0, 1], [42, 0.94], [86, 0.72], [130, 0.42]]
const TEETH: Pt[] = [[1, 0.42], [1.12, 0.58], [0.72, 0.62], [0.8, 0.78], [0.36, 0.84]]
export const mapleLeaf = (c: Pt, r: number, deg: number, tilt: number, curl = 0): Blade => {
  const spread = fan(c, r, deg, tilt)
  const p = (a: number, k: number) => spread(a + curl * k * k, k)
  const lobe = ([a, k]: Pt, i: number) => {
    const w = 8 + 5 * k
    const side = (sign: number) => TEETH.map(([o, f]) => p(a + sign * w * o, k * f))
    return { left: side(-1), tip: p(a, k), right: [...side(1).reverse(), ...(i < 6 ? [p((a + LOBES[i + 1][0]) / 2, 0.26)] : [])] }
  }
  const lobes = LOBES.map(lobe)
  return {
    fill: poly([c, ...lobes.flatMap(({ left, tip, right }) => [...left, tip, ...right])]),
    dim: poly([c, lobes[3].tip, ...lobes[3].right, ...lobes.slice(4).flatMap(({ left, tip, right }) => [...left, tip, ...right])]),
    veins: LOBES.map(([a, k]) => `M${pt(c)}Q${pt(p(a, k * 0.45))} ${pt(p(a, k * 0.86))}`).join('') + LOBES.slice(1, 6).flatMap(([a, k]) => [-1, 1].map((d) => `M${pt(p(a, k * 0.5))}L${pt(p(a + d * 7, k * 0.68))}`)).join(''),
  }
}
/** A folha caída, vista de longe ou deitada: os sete lobos sem a serrilha. */
export const mapleFlat = (c: Pt, r: number, deg: number, flat: number) => {
  const p = (a: number, k: number): Pt => [c[0] + r * k * Math.cos(rad(a + deg)), c[1] + r * k * Math.sin(rad(a + deg)) * flat]
  return `M${pt(c)}${LOBES.map(([a, k], i) => `L${pt(p(a - 13, k * 0.56))}L${pt(p(a, k))}L${pt(p(a + 13, k * 0.56))}${i < 6 ? `L${pt(p((a + LOBES[i + 1][0]) / 2, 0.36))}` : ''}`).join('')}Z`
}

export type Bloom = { petals: string; throat: string; folds: string; threads: string; anthers: string; calyx: string }
/** Flor da somei-yoshino de frente: pétalas largas com o entalhe na ponta, estames abertos em leque. */
export const openBloom = (c: Pt, r: number, deg: number, tilt: number, seed: number): Bloom => {
  const p = fan(c, r, deg, tilt)
  const petals = [0, 72, 144, 216, 288].map((a, k) => a + rand(-5, 5, seed + k))
  const tips = Array.from({ length: 10 }, (_, k) => p(k * 36 + rand(-10, 10, seed + k + 9), rand(0.28, 0.48, seed + k + 19)))
  return {
    petals: petals.map((a) => `M${pt(c)}C${pt(p(a - 40, 0.5))} ${pt(p(a - 38, 0.94))} ${pt(p(a - 9, 1.02))}L${pt(p(a, 0.86))}L${pt(p(a + 9, 1.02))}C${pt(p(a + 38, 0.94))} ${pt(p(a + 40, 0.5))} ${pt(c)}Z`).join(''),
    throat: petals.map((a) => `M${pt(c)}L${pt(p(a - 24, 0.4))}L${pt(p(a, 0.58))}L${pt(p(a + 24, 0.4))}Z`).join(''),
    folds: petals.map((a) => `M${pt(p(a + 36, 0.22))}L${pt(p(a + 34, 0.8))}M${pt(p(a - 7, 0.5))}L${pt(p(a - 9, 0.8))}`).join(''),
    threads: tips.map((tip) => `M${pt(c)}L${pt(tip)}`).join(''),
    anthers: tips.map((tip) => `M${pt(tip)}h.1`).join(''),
    calyx: '',
  }
}
/** A flor de perfil: três pétalas em taça, os estames saindo e o cálice vinho de sépalas em ponta. */
export const sideBloom = (c: Pt, r: number, deg: number, seed: number): Bloom => {
  const p = fan(c, r, deg, 1)
  const tips = [-20, -7, 6, 19].map((a, k) => p(a, rand(0.95, 1.12, seed + k)))
  return {
    petals: [-46, 44, -2].map((a) => `M${pt(c)}C${pt(p(a - 34, 0.6))} ${pt(p(a - 24, 1))} ${pt(p(a - 5, 0.98))}L${pt(p(a, 0.9))}L${pt(p(a + 5, 0.98))}C${pt(p(a + 24, 1))} ${pt(p(a + 34, 0.6))} ${pt(c)}Z`).join(''),
    throat: `M${pt(c)}L${pt(p(-34, 0.42))}L${pt(p(0, 0.5))}L${pt(p(34, 0.42))}Z`,
    folds: [-24, 22].map((a) => `M${pt(p(a, 0.2))}L${pt(p(a * 1.1, 0.84))}`).join(''),
    threads: tips.map((tip) => `M${pt(p(0, 0.6))}L${pt(tip)}`).join(''),
    anthers: tips.map((tip) => `M${pt(tip)}h.1`).join(''),
    calyx: lens(local(c, deg, -r * 0.55, 0), r * 0.8, deg, r * 0.13) + [-58, 0, 58].map((a) => lens(c, r * 0.36, deg + a, r * 0.07)).join(''),
  }
}
/** Botão: o cálice e as pétalas ainda enroladas, mais rosadas que as abertas. */
export const bud = (c: Pt, r: number, deg: number) => ({ shut: lens(c, r * 1.15, deg, r * 0.36, 0.55), sheath: lens(local(c, deg, -r * 0.45, 0), r * 0.8, deg, r * 0.16) })

/** Folha em rim, lustrosa, da tsuwabuki (e, menor e em coração, da violeta). */
export const roundLeaf = (c: Pt, r: number, deg: number, flat: number, waves = 9): Blade => {
  const p = (a: number, k: number): Pt => [c[0] + r * k * Math.cos(rad(a + deg)), c[1] + r * k * Math.sin(rad(a + deg)) * flat]
  const rim = samples(waves * 2).map((t, k) => p(-152 + 304 * t, k % 2 ? 1.02 : 0.94))
  return { fill: poly([c, ...rim]), dim: poly([c, ...rim.slice(waves)]), veins: [-110, -66, -28, 0, 28, 66, 110].map((a) => `M${pt(c)}L${pt(p(a, 0.82))}`).join('') }
}

/** Margarida amarela da tsuwabuki: lígulas soltas e o miolo de florzinhas. */
export const daisy = (c: Pt, r: number, flat: number, seed: number) => ({
  rays: Array.from({ length: 11 }, (_, k) => {
    const a = k * 32.7 + noise(seed + k) * 12
    const tip: Pt = [c[0] + r * Math.cos(rad(a)), c[1] + r * Math.sin(rad(a)) * flat]
    const wide: Pt = [-Math.sin(rad(a)) * r * 0.17, Math.cos(rad(a)) * r * 0.17 * flat]
    return `M${pt(c)}Q${pt([(c[0] + tip[0]) / 2 + wide[0] * 2, (c[1] + tip[1]) / 2 + wide[1] * 2])} ${pt(tip)}Q${pt([(c[0] + tip[0]) / 2 - wide[0] * 2, (c[1] + tip[1]) / 2 - wide[1] * 2])} ${pt(c)}Z`
  }).join(''),
  core: disc(c, r * 0.3, flat),
})
