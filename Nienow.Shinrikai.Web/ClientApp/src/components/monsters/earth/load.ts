import { loadCavern, type Drawings } from '../../scenes/cavern/layers'
import { unpack, type Box } from '../../scenes/cavern/sheet'
import piecesUrl from './pieces.bin?url'
import type { Piece } from './rig'
import { resolution, warm } from './sprites'

/** Camada de cor de uma peça; o traçado vem em décimos da unidade da cena. */
export type Ink = [color: string, alpha: number, path: string]
/** Peça do desenho, na ordem de pintura; bare é o couro e a carne que ela deixa à mostra ao cair. */
export interface Drawn extends Piece { box: Box; layers: Ink[]; bare?: Ink[] }
export interface Cast { pieces: Drawn[]; cavern: Drawings }

/** Altura da arte na batalha (EarthDragon.css) e o que sobra dos lados dela na página, que no celular é quem a limita. */
const BATTLE = 300
const MARGINS = 66
let cast: Cast | undefined
/** Baixa, abre e já assa os desenhos no tamanho da batalha; creatures.ts espera por ela antes de montar o EarthDragon. */
export async function loadCast() {
  if (cast) return
  const [pieces, cavern] = await Promise.all([unpack<Drawn[]>(piecesUrl), loadCavern()])
  cast = { pieces, cavern }
  await warm(cast, resolution(innerWidth - MARGINS, BATTLE))
}
export function castOf() {
  if (cast == null) throw new Error('O dragão da terra foi montado antes de loadCast terminar.')
  return cast
}
