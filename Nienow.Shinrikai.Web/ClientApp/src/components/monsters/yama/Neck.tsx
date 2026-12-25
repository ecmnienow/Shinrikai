import type { Pt } from '../../battle/art'
import { cut, redraw, type Pen } from '../body/kin'
import { tonesOf } from '../face/features'
import { blend, brush, swell } from '../face/pen'
import type { FacePalette } from '../parts/Face'

/*
 * Pescoço da yamahime, no espaço do tronco: nasce atrás do queixo, sob a mandíbula, e assenta entre as clavículas, com o
 * contorno continuando no do ombro. Substitui o de nure/torso.ts, estreito demais para o rosto dela; o alto dele vai com a cabeça
 * pela mesma deformação do tronco.
 */
const SKIN = cut('M351 97C352.6 102 353.2 107.5 352.4 112.6C351.9 115.8 349.4 117.6 344.1 120.8L362 124L379.6 120.8C374.4 117.6 372.2 115.8 371.8 112.4C371 107 371.8 98 374.6 87L356 85Z')
const EDGE = cut('M351.6 99C353 104 353.2 108 352.4 112.6C351.9 115.8 349.4 117.6 344.1 120.8M373 94C371.6 101 371.2 107 371.8 112.4C372.2 115.8 374.4 117.6 379.6 120.8')
/**
 * Volume, em pinceladas cada vez mais finas, para a borda sair macia sem filtro: a nuca, o músculo que desce de trás da orelha à
 * fúrcula, a cova na frente dele e o tendão de lá. [traço, larguras, opacidade de cada pincelada, se é luz]
 */
const RELIEF: [Pt[], number[], number, boolean][] = [
  [[[375, 88], [373.4, 100], [373.8, 114]], [6, 4.4, 2.8, 1.4], 0.1, false],
  [[[373, 93], [370.8, 103], [366, 113], [362.4, 121]], [5.4, 4, 2.7, 1.4], 0.11, true],
  [[[369.6, 95], [367.2, 105], [363.6, 113], [360.6, 119.4]], [3.4, 2.4, 1.4], 0.09, false],
  [[[353.2, 103], [354.8, 110], [357.6, 115.6], [361, 120]], [2.4, 1.5, 0.7], 0.08, false],
]

export const drawNeck = (ink: Pen, warp: (p: Pt) => Pt) => {
  ink.d('throat.skin', redraw(SKIN, warp))
  ink.d('throat.edge', redraw(EDGE, warp))
  RELIEF.forEach(([line, widths], i) => widths.forEach((w) => ink.d(`throat.${i}.${w}`, brush(line.map(warp), swell(w)))))
}

export function NeckRelief({ palette }: { palette: FacePalette }) {
  const [dark, light] = [tonesOf(palette).shadow, blend(palette.skin, '#FFFFFF', 0.6)]
  return RELIEF.map(([, widths, opacity, lit], i) => widths.map((w) => <path key={w} data-r={`throat.${i}.${w}`} fill={lit ? light : dark} opacity={opacity} />))
}
