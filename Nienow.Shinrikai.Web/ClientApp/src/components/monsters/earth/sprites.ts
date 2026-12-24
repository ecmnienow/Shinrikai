import { createBreach } from '../../scenes/cavern/breach'
import { bakeCavern, type Cavern } from '../../scenes/cavern/layers'
import { glow, HEIGHT, sheet, WIDTH, type Box, type Sprite } from '../../scenes/cavern/sheet'
import { FRACTURES, type Point } from './damage'
import { DETAILS, SPILL } from './detail'
import type { Cast, Ink } from './load'

/** Figuras de uma resolução: cada peça inteira, a ferida sob ela e as que quebram ao meio. */
export interface Sprites {
  res: number
  cavern: Cavern
  /** As brechas do teto, que correm com ele, e um buraco avulso. */
  breach: ReturnType<typeof createBreach>['breach']
  hole: ReturnType<typeof createBreach>['hole']
  whole: Sprite[]
  /** Por peça, o que ela deixa à mostra ao cair. */
  bare: (Sprite | null)[]
  /** Por fratura, o que resta da peça e o pedaço que cai. */
  stumps: Record<string, Sprite>
  shards: Record<string, Sprite>
}

function bake(layers: Ink[], [left, top, width, height]: Box, res: number, key: string): Sprite {
  const { on, over } = DETAILS[key] ?? {}
  const spill = over ? SPILL : 0
  const [x, y, w, h] = [left - spill, top - spill, width + spill * 2, height + spill * 2]
  const { image, pen } = sheet(w * res + 2, h * res + 2)
  pen.setTransform(res / 10, 0, 0, res / 10, 1 - x * res, 1 - y * res)
  for (const [color, alpha, path] of layers) {
    pen.globalAlpha = alpha
    pen.fillStyle = color
    pen.fill(new Path2D(path), 'evenodd')
  }
  pen.globalAlpha = 1
  for (const [paint, mode] of [[on, 'source-atop'], [over, 'source-over']] as const) {
    pen.setTransform(res, 0, 0, res, 1 - x * res, 1 - y * res)
    pen.globalCompositeOperation = mode
    paint?.(pen)
  }
  return { image, box: [x - 1 / res, y - 1 / res, image.width / res, image.height / res] }
}
/** Recorta a figura na fratura: o pedaço de fora (keep 'in') ou o que resta ('out'), com o miolo poroso à mostra na boca da quebra. */
function snap({ image, box }: Sprite, line: Point[], corners: Point[], keep: 'in' | 'out'): Sprite {
  const cut = sheet(image.width, image.height)
  const { pen } = cut
  const res = image.width / box[2]
  const trace = (points: Point[]) => {
    pen.beginPath()
    points.forEach((p) => pen.lineTo(...p))
  }
  pen.drawImage(image, 0, 0)
  pen.setTransform(res, 0, 0, res, -box[0] * res, -box[1] * res)
  pen.globalCompositeOperation = `destination-${keep}`
  trace([...line, ...corners])
  pen.fill()
  pen.globalCompositeOperation = 'source-atop'
  // O miolo é a faixa entre a fratura e uma cópia dela recuada para dentro do que ficou.
  const [a, b] = [line[0], line[line.length - 1]]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const side = Math.sign((b[0] - a[0]) * (corners[0][1] - a[1]) - (b[1] - a[1]) * (corners[0][0] - a[0])) * (keep === 'in' ? 1 : -1)
  const inward = ([x, y]: Point, depth: number): Point => [x - ((b[1] - a[1]) / long) * depth * side, y + ((b[0] - a[0]) / long) * depth * side]
  const face = (depth: number, color: string) => {
    trace([...line, ...line.map((p, i) => inward(p, depth * (0.75 + 0.5 * ((i * 7) % 3) / 2))).reverse()])
    pen.fillStyle = color
    pen.fill()
  }
  face(10.5, '#2a0f0a')
  face(8.5, '#8a5a3c')
  face(5.5, '#b98d63')
  face(2, '#d8b98c')
  return { image: cut.image, box }
}

/** Folhas pelo tamanho em que a cena aparece, em quartos: menores que a tela, embaçam; maiores, só pesam. */
export const LOWEST = 0.5
export const resolution = (width: number, height: number) =>
  Math.min(1.5, Math.max(LOWEST, Math.ceil(Math.min(width / WIDTH, height / HEIGHT) * devicePixelRatio * 4) / 4))

function* baking({ pieces, cavern }: Cast, res: number): Generator<void, Sprites> {
  const whole: Sprite[] = []
  const bare: (Sprite | null)[] = []
  for (const p of pieces) {
    whole.push(bake(p.layers, p.box, res, p.key))
    bare.push(p.bare ? bake(p.bare, p.box, res, `bare:${p.key}`) : null)
    yield
  }
  const stumps: Record<string, Sprite> = {}
  const shards: Record<string, Sprite> = {}
  const left = new Map<string, Sprite>()
  for (const [name, { piece, line, corners }] of Object.entries(FRACTURES)) {
    const from = left.get(piece) ?? whole[pieces.findIndex((p) => p.key === piece)]
    shards[name] = snap(from, line, corners, 'in')
    stumps[name] = snap(from, line, corners, 'out')
    left.set(piece, stumps[name])
  }
  const rocks = yield* bakeCavern(cavern, res)
  return { res, cavern: rocks, ...createBreach(rocks, res), whole, bare, stumps, shards }
}

// Uma resolução por vez: a janela que muda de tamanho não acumula folhas.
let ready: Sprites | undefined
export function spritesOf(cast: Cast, res: number): Sprites {
  if (ready?.res === res) return ready
  const work = baking(cast, res)
  let step = work.next()
  while (!step.done) step = work.next()
  return (ready = step.value)
}
const SLICE = 12
/** Assa de antemão, em fatias de SLICE ms: de uma vez só, a página travaria uns décimos de segundo ao abrir a batalha. */
export async function warm(cast: Cast, res: number) {
  const work = baking(cast, res)
  let since = performance.now()
  let step = work.next()
  while (!step.done) {
    if (performance.now() - since > SLICE) {
      await new Promise((next) => setTimeout(next))
      since = performance.now()
    }
    step = work.next()
  }
  ready = step.value
}

export const SHADE = glow(256, [[0, 'rgba(0,0,0,.9)'], [0.45, 'rgba(0,0,0,.62)'], [1, 'rgba(0,0,0,0)']])
export const DUST = glow(128, [[0, 'rgba(158,148,120,.5)'], [0.5, 'rgba(140,131,106,.22)'], [1, 'rgba(120,112,92,0)']])
export const EMBER = glow(256, [[0, 'rgba(255,179,90,.85)'], [0.3, 'rgba(255,106,28,.45)'], [1, 'rgba(224,60,8,0)']])
