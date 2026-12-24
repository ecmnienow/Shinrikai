import { noise } from '../../../battle/art'
import { fissure, groove, type Pen, type Pt } from '../brush'

/*
 * As estalactites grandes do teto, na camada near. As pedras dos cantos (camada fore) não têm detalhe de propósito: são moldura
 * parada, e com faceta ou brilho passam por pedra do chão que segue o dragão.
 */
/** Estalactites de cá: eixo na raiz e na ponta, o meio diâmetro na raiz e quantos anéis. */
const FANGS: [root: Pt, tip: Pt, half: number, rings: number][] = [
  [[142, 0], [150, 154], 20, 9], [[399, 0], [402, 136], 15, 8], [[436, 0], [437, 54], 7, 4], [[656, 0], [655, 62], 8, 4], [[771, 0], [772, 88], 11, 6], [[929, 0], [930, 110], 12, 7], [[1076, 0], [1063, 174], 26, 11],
]
export function fangs(pen: Pen) {
  for (const [[x0, y0], [x1, y1], half, rings] of FANGS) {
    const axis = (k: number, side = 0): Pt => [x0 + (x1 - x0) * k + side * half * (1 - k) ** 0.8, y0 + (y1 - y0) * k]
    for (let i = 1; i <= rings; i++) {
      const k = (i - 0.4 * noise(i + x0)) / (rings + 1)
      const bow = 0.02 + 0.03 * (1 - k)
      groove(pen, [-0.9, -0.5, 0, 0.5, 0.9].map((s): Pt => [axis(k, s)[0], axis(k + bow * (1 - s * s), s)[1]]), 1.2 + noise(i), 'rgba(6,12,12,.42)', 'rgba(190,208,190,.15)')
    }
    // Filete d'água do lado aceso, até a gota da ponta.
    pen.fillStyle = 'rgba(170,206,194,.10)'
    for (const wide of [half * 0.24, half * 0.11]) pen.fill(fissure([axis(0.96, 0.1), axis(0.72, 0.34), axis(0.44, 0.42), axis(0.2, 0.5)], wide, 0))
  }
}
