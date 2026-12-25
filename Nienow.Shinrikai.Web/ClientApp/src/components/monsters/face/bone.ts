import type { Pt } from '../../battle/art'
import type { Features } from './features'
import { closed } from './pen'

/** Volta do rosto: o ramo e a borda da mandíbula de cá até o queixo, e dele à testa pela maçã e pela órbita de lá. */
export function bone({ cheek, temple, jaw, angle, chin, chinW }: Features, drop = 0) {
  const C = 191.6 + chin * 0.8 + drop
  const G: Pt = [151.4 + jaw, 164 + angle + drop * 0.25]
  const K: Pt = [105 + chinW, C - 2.5]
  const [dx, dy] = [K[0] - G[0], K[1] - G[1]]
  const edge = (t: number, out: number): Pt => [G[0] + dx * t + (dy / Math.hypot(dx, dy)) * out, G[1] + dy * t - (dx / Math.hypot(dx, dy)) * out]
  const near: Pt[] = [[165.4, 108], [164.4, 128], [160 + jaw * 0.6, 147 + angle * 0.6], [G[0] + 2, G[1] - 5.2], edge(0.1, 1.1), edge(0.36, 2.4), edge(0.7, 2), K, [98.4 + chinW * 0.9, C - 0.2]]
  const far: Pt[] = [[92, C - 0.1], [84.8 - chinW * 0.6, C - 2.8], [77.8 - chinW * 0.5, C - 10.6], [71.2 - chinW * 0.25, 167 + chin * 0.3], [64.4 - cheek * 0.6, 152.6], [60.2 - cheek, 138], [60.4 - cheek * 0.8, 127], [62.2, 115], [59 - temple * 0.5, 102], [57.6 - temple, 86], [62, 66], [77, 46]]
  return { near, far, chinY: C, contour: closed([[106, 36], [144, 48], [160, 78], ...near, ...far]) }
}
/** Recorte do rosto em repouso, no espaço dele, para o que se pinta sobre a pele. */
export const contourOf = (look: Features) => bone(look).contour
