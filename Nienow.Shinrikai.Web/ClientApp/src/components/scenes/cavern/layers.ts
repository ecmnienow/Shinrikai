import { ETCHED } from './detail'
import { COLUMNS, SPAN } from './detail/drift'
import layersUrl from './layers.bin?url'
import { HEIGHT, sheet, unpack, WIDTH, type Box, type Sprite } from './sheet'

/*
 * A caverna do dragão da terra em camadas. As que correm com o passo se repetem; o monte da isca, as lajes que estouram
 * dele e as estalactites são figuras soltas. O desenho está em layers.bin, em svg, uma entrada por camada.
 */
const SCENE: Box = [0, 0, WIDTH, HEIGHT]
/** Janela dos cristais, que passam da borda da cena. */
const GEMS: Box = [750, 0, 700, HEIGHT]
const SLAB: Box = [-66, -44, 132, 88]
const SPIKE: Box = [-28, -2, 56, 182]
const BOXES = {
  deep: SCENE, far: SCENE, veil: SCENE, columns: SCENE, floor: SCENE, gems: GEMS, near: SCENE, top: SCENE, fore: SCENE,
  mound: [70, 600, 1070, 124] as Box,
  'slab-1': SLAB, 'slab-2': SLAB, 'slab-3': SLAB, 'slab-4': SLAB, 'slab-5': SLAB, 'slab-6': SLAB, 'slab-7': SLAB,
  'spike-1': SPIKE, 'spike-2': SPIKE, 'spike-3': SPIKE,
}
export type Layer = keyof typeof BOXES
export type Drawings = Record<Layer, HTMLImageElement>
export type Cavern = Record<Layer, Sprite>
const NAMES = Object.keys(BOXES) as Layer[]
/** Quanto um trecho de chão cobre o outro. */
const JOIN = WIDTH - SPAN
/** Tamanho em que o svg é aberto; na folha ele é desenhado no tamanho que ela pedir. */
const OPENED = 1.5

export async function loadCavern(): Promise<Drawings> {
  const { defs, ...layers } = await unpack<Record<Layer | 'defs', string>>(layersUrl)
  const images = await Promise.all(NAMES.map(async (name) => {
    const [x, y, w, h] = BOXES[name]
    const image = new Image()
    image.src = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w * OPENED}" height="${h * OPENED}">${BOXES[name] === SLAB || BOXES[name] === SPIKE ? '' : defs}${layers[name]}</svg>`], { type: 'image/svg+xml' }))
    await image.decode()
    URL.revokeObjectURL(image.src)
    return image
  }))
  return Object.fromEntries(NAMES.map((name, i) => [name, images[i]])) as Drawings
}

/** Assa camada por camada; quem chama decide se para entre uma e outra. */
export function* bakeCavern(drawings: Drawings, res: number): Generator<void, Cavern> {
  const cavern = {} as Cavern
  for (const name of NAMES) {
    const box = BOXES[name]
    const { image, pen } = sheet(box[2] * res, box[3] * res)
    pen.drawImage(drawings[name], 0, 0, image.width, image.height)
    const { on, over = [] } = ETCHED[name] ?? {}
    pen.setTransform(res, 0, 0, res, -box[0] * res, -box[1] * res)
    pen.globalCompositeOperation = 'source-atop'
    on?.(pen)
    pen.globalCompositeOperation = 'source-over'
    for (const paint of over) {
      paint(pen)
      yield
    }
    // Quem vem depois (closeFloor, shadeEdges) pinta em pixels.
    pen.resetTransform()
    cavern[name] = { image, box }
    yield
  }
  closeFloor(cavern.floor.image, res)
  shadeEdges(cavern.fore.image)
  cavern.floor.image = strip(cavern.floor.image, res, true)
  cavern.columns.image = strip(cavern.columns.image, res, false)
  return cavern
}

/** Acima do horizonte o chão só guardava a silhueta das estalagmites, que correm com os cristais; por baixo dele, fecha o pé das colunas. */
function closeFloor(image: HTMLCanvasElement, res: number) {
  const pen = image.getContext('2d')!
  const wipe = (mode: GlobalCompositeOperation, [from, to]: [number, number], [a, b]: [string, string]) => {
    const fade = pen.createLinearGradient(0, from * res, 0, to * res)
    fade.addColorStop(0, a)
    fade.addColorStop(1, b)
    pen.globalCompositeOperation = mode
    pen.fillStyle = fade
    pen.fillRect(0, 0, image.width, image.height)
  }
  wipe('destination-out', [490, 503], ['#000', 'rgba(0,0,0,0)'])
  wipe('destination-over', [498, 508], ['rgba(18,24,24,0)', '#121818'])
}
function shadeEdges(image: HTMLCanvasElement) {
  const pen = image.getContext('2d')!
  const k = image.width / WIDTH
  const fade = pen.createRadialGradient(640 * k, 360 * k, 0, 640 * k, 360 * k, 760 * k)
  fade.addColorStop(0.55, 'rgba(0,0,0,0)')
  fade.addColorStop(1, 'rgba(0,0,0,.62)')
  pen.fillStyle = fade
  pen.fillRect(0, 0, image.width, image.height)
}
/** Trecho que se repete sem espelhar: o começo entra esfumado por cima do fim do anterior. solid: o fim fica inteiro por baixo. */
function strip(raw: HTMLCanvasElement, res: number, solid: boolean) {
  const { image, pen } = sheet(SPAN * res, HEIGHT * res)
  const faded = (from: number, to: number) => {
    const copy = sheet(raw.width, raw.height)
    const fade = copy.pen.createLinearGradient(from * res, 0, to * res, 0)
    fade.addColorStop(0, 'rgba(0,0,0,0)')
    fade.addColorStop(1, '#000')
    copy.pen.drawImage(raw, 0, 0)
    copy.pen.globalCompositeOperation = 'destination-in'
    copy.pen.fillStyle = fade
    copy.pen.fillRect(0, 0, raw.width, raw.height)
    return copy.image
  }
  pen.drawImage(solid ? raw : faded(WIDTH, SPAN), -image.width, 0)
  pen.drawImage(faded(0, JOIN), 0, 0)
  return image
}

/** Névoa no fim do chão, onde as colunas nascem. */
const HAZE: [number, string][] = [[0, 'rgba(12,20,23,0)'], [0.75, 'rgba(12,20,23,.86)'], [1, 'rgba(12,20,23,.95)']]

/** Tudo o que fica atrás do dragão; dist é quanto ele já andou. */
export function drawBack(pen: CanvasRenderingContext2D, cavern: Cavern, res: number, dist: number, [ox, oy]: [number, number]) {
  const at = (image: HTMLCanvasElement, x: number, y = 0, flip = 1) => {
    pen.setTransform(flip, 0, 0, 1, Math.round(x * res), Math.round(y * res))
    pen.drawImage(image, 0, 0)
  }
  /** Repete espelhando, para não haver emenda. */
  const mirrored = ({ image }: Sprite, speed: number) => {
    const off = (dist * speed) % (2 * WIDTH)
    for (let k = Math.floor(off / WIDTH); k * WIDTH - off < WIDTH; k++) at(image, (k % 2 === 0 ? k : k + 1) * WIDTH - off, 0, k % 2 === 0 ? 1 : -1)
  }
  const repeated = ({ image }: Sprite, speed = 1) => {
    for (let x = -((dist * speed) % SPAN); x < WIDTH; x += SPAN) at(image, x + ox, oy)
  }
  at(cavern.deep.image, 0)
  mirrored(cavern.far, 0.42)
  at(cavern.veil.image, 0)
  repeated(cavern.columns, COLUMNS)
  pen.setTransform(res, 0, 0, res, 0, 0)
  const haze = pen.createLinearGradient(0, 400, 0, 530)
  HAZE.forEach(([k, color]) => haze.addColorStop(k, color))
  pen.fillStyle = haze
  pen.fillRect(0, 400, WIDTH, 200)
  repeated(cavern.floor)
  // Um grupo de cristais por trecho de chão, só à frente de onde ele partiu.
  for (let k = Math.max(0, Math.floor(dist / SPAN) - 1); GEMS[0] + k * SPAN - dist < WIDTH; k++) at(cavern.gems.image, GEMS[0] + k * SPAN - dist + ox, oy)
  mirrored(cavern.near, 1.08)
  at(cavern.top.image, 0)
}
