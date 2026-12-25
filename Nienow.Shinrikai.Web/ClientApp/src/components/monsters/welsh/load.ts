import { loadLand, WIDTH, type Ink } from '../../scenes/emrys/land'
import { unpack, type Box } from '../parts/sheet'
import type { Layer } from './layers'
import piecesUrl from './pieces.bin?url'
import { resolution, warm } from './sprites'

/** Uma camada do dragão: os traços em 1/fine de unidade, o lado da célula da malha e o relevo, numa grade de step em step. */
export interface Drawn { name: Layer; box: Box; fine: number; inks: Ink[]; cell: number; step: number; cols: number; relief: (number | null)[] }
export interface Cast { pieces: Drawn[]; land: Awaited<ReturnType<typeof loadLand>> }

/** Altura da arte na batalha (WelshDragon.css) e o que sobra dos lados dela na página, que no celular é quem a limita. */
const BATTLE = 300
const MARGINS = 66
let cast: Cast | undefined
/** Baixa, abre e já assa os desenhos no tamanho da batalha; creatures.ts espera por ela antes de montar o WelshDragon. */
export async function loadCast() {
  if (cast) return
  const [pieces, land] = await Promise.all([unpack<Drawn[]>(piecesUrl), loadLand()])
  cast = { pieces, land }
  await warm(cast, resolution(Math.min(innerWidth - MARGINS, WIDTH), BATTLE))
}
export function castOf() {
  if (cast == null) throw new Error('O dragão de Gales foi montado antes de loadCast terminar.')
  return cast
}
