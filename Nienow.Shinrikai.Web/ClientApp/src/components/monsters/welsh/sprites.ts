import { HILLS, paintHills } from '../../scenes/emrys/hills'
import { bakeLand, HEIGHT, ink, WIDTH, type Land } from '../../scenes/emrys/land'
import { bakeScraps, type Scrap } from '../../scenes/emrys/scraps'
import { paintBank, paintShore, SHORE } from '../../scenes/emrys/shore'
import { paintTower, TOWER } from '../../scenes/emrys/tower'
import { inSlices, resolutionFor, sheet, soften, type Box, type Sprite } from '../parts/sheet'
import { smooth } from '../parts/space'
import { WOUNDS } from './damage'
import { LOOKS, type Layer } from './layers'
import type { Cast, Drawn } from './load'
import { buildMesh, type Mesh } from './mesh'
import { shardOf } from './wounds'

/** Uma camada pronta para a placa de vídeo: a figura inteira, a sombra borrada que ela faz e a malha. */
export interface Hide { name: Layer; whole: Sprite; shadow: HTMLCanvasElement; mesh: Mesh }
/** Tudo o que o palco usa, numa resolução. */
export interface Sprites {
  res: number
  hides: Hide[]
  /** Por ferida que parte alguma coisa, o pedaço que cai. */
  shards: Record<number, Sprite>
  land: Land
  hills: Sprite
  tower: Sprite
  shore: Sprite
  bank: Sprite
  scraps: Record<Scrap, Sprite>
}

/** Onde a camada nasce de dentro do corpo, desfaz a borda de cima dela no que está por baixo, seguindo o contorno. */
function melt({ image, pen }: ReturnType<typeof sheet>, top: number, res: number, [from, to, radius]: readonly number[]) {
  const inside = soften(image, radius * res).getContext('2d')!.getImageData(0, 0, image.width, image.height).data
  const data = pen.getImageData(0, 0, image.width, image.height)
  for (let i = 3; i < inside.length; i += 4) {
    const y = top + Math.floor((i >> 2) / image.width) / res
    data.data[i] *= 1 - smooth(to, from, y) * (1 - smooth(0.5, 0.96, inside[i] / 255))
  }
  pen.putImageData(data, 0, 0)
}
export function shadowOf(image: HTMLCanvasElement, res: number) {
  const small = sheet(image.width / res / 2, image.height / res / 2)
  small.pen.drawImage(image, 0, 0, small.image.width, small.image.height)
  return soften(small.image, 6)
}
function bakeHide(piece: Drawn, res: number, known?: Mesh): Hide {
  const { name, box } = piece
  const [left, top, width, height] = box
  const page = sheet(width * res, height * res)
  ink(page.pen, piece, res, left, top)
  const { melt: fade } = LOOKS[name] ?? {}
  if (fade) melt(page, top, res, fade)
  return { name, whole: { image: page.image, box }, shadow: shadowOf(page.image, res), mesh: known ?? meshOf(piece, page.image) }
}
/** A malha procura a tinta de 2 em 2 unidades. */
function meshOf(piece: Drawn, image: HTMLCanvasElement) {
  const [left, top, width, height] = piece.box
  const small = sheet(width / 2, height / 2)
  small.pen.drawImage(image, 0, 0, small.image.width, small.image.height)
  const { data } = small.pen.getImageData(0, 0, small.image.width, small.image.height)
  return buildMesh(piece, (x, y) => {
    const [i, j] = [Math.round((x - left) / 2), Math.round((y - top) / 2)]
    return i < 0 || j < 0 || i >= small.image.width || j >= small.image.height ? 0 : data[(j * small.image.width + i) * 4 + 3] / 255
  })
}
function bakeScene(paint: (pen: CanvasRenderingContext2D) => void, box: Box, res: number): Sprite {
  const { image, pen } = sheet(box[2] * res, box[3] * res)
  pen.setTransform(res, 0, 0, res, -box[0] * res, -box[1] * res)
  paint(pen)
  return { image, box }
}

function* baking({ pieces, land }: Cast, res: number): Generator<void, Sprites> {
  const hides: Hide[] = []
  for (const piece of pieces) {
    // Malha, céu e serra não dependem da resolução.
    hides.push(bakeHide(piece, res, ready?.hides.find((h) => h.name === piece.name)?.mesh))
    yield
  }
  const shards: Record<number, Sprite> = {}
  WOUNDS.forEach((w, i) => {
    if (w.kind === 'snap') shards[i] = shardOf(hides.find((h) => h.name === w.layer)!.whole, w)
  })
  const ground = yield* bakeLand(land, Math.min(1, res), ready?.land.sky)
  const hills = ready?.hills ?? bakeScene(paintHills, HILLS, 0.5)
  yield
  const scene: Sprite[] = []
  for (const [paint, box, k] of [[paintTower, TOWER, res], [paintShore, SHORE, res], [paintBank, SHORE, res]] as const) {
    scene.push(bakeScene(paint, box, k))
    yield
  }
  const [tower, shore, bank] = scene
  return { res, hides, shards, land: ground, hills, tower, shore, bank, scraps: bakeScraps(res) }
}

export const resolution = resolutionFor(WIDTH, HEIGHT)
// Uma resolução por vez: a janela que muda de tamanho não acumula folhas.
let ready: Sprites | undefined
export const sprites = () => ready!
export async function warm(cast: Cast, res: number) {
  ready = await inSlices(baking(cast, res))
}
