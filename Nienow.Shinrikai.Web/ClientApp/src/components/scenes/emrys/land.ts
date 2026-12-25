import { sheet, soften, unpack } from '../../monsters/parts/sheet'
import { clamp, lerp, smooth } from '../../monsters/parts/space'
import layersUrl from './layers.bin?url'

/*
 * O céu, as ruínas das beiras e o chão de lava vêm de um desenho só (layers.bin), da imagem de onde saiu o dragão. Aqui eles se
 * separam: o céu fica parado, as ruínas passam ao longe e o chão se repete debaixo das patas.
 */
export const [WIDTH, HEIGHT] = [1774, 887]
/** Quanto o fim do chão se mistura com o começo, e de quanto em quanto ele se repete. */
const SEAM = 260
export const SPAN = WIDTH - SEAM
/** Altura da faixa de chão, contada de baixo. */
export const FLOOR = 160

/** Traço com a cor e a opacidade dele, em 1/fine de unidade da cena. */
export type Ink = [color: string, alpha: number, path: string]
interface Drawing { fine: number; inks: Ink[] }
export const loadLand = () => unpack<{ sky: Drawing; ground: Drawing }>(layersUrl)

export function ink(pen: CanvasRenderingContext2D, { fine, inks }: Drawing, res: number, x = 0, y = 0) {
  pen.setTransform(res / fine, 0, 0, res / fine, -x * res, -y * res)
  for (const [color, alpha, path] of inks) {
    pen.globalAlpha = alpha
    pen.fillStyle = color
    pen.fill(new Path2D(path), 'evenodd')
  }
  pen.globalAlpha = 1
  pen.resetTransform()
}

const HAZY = 0.5
/** Um retângulo que se desfaz nas bordas, para o remendo não ter beira. */
function patch(width: number, height: number, [x, y, w, h]: readonly number[], radius: number, draw: (pen: CanvasRenderingContext2D) => void) {
  const mask = sheet(width, height)
  mask.pen.fillRect(x, y, w, h)
  const { image, pen } = sheet(width, height)
  pen.drawImage(soften(mask.image, radius), 0, 0)
  pen.globalCompositeOperation = 'source-in'
  draw(pen)
  return image
}
function bakeSky(drawing: Drawing) {
  const raw = sheet(WIDTH * HAZY, HEIGHT * HAZY)
  ink(raw.pen, drawing, HAZY)
  const sky = sheet(WIDTH * HAZY, HEIGHT * HAZY)
  sky.pen.drawImage(soften(raw.image, 5), 0, 0)
  const cover = (box: readonly number[], draw: (pen: CanvasRenderingContext2D) => void) =>
    sky.pen.drawImage(patch(sky.image.width, sky.image.height, box.map((v) => v * HAZY), 62, draw), 0, 0)
  // Na imagem o dragão tapava o meio do céu, e o contorno do pescoço ficou nas nuvens: ali elas se fundem.
  cover([1000, 330, 620, 330], (pen) => pen.drawImage(soften(raw.image, 70), 0, 0))
  // Tira a mancha das ruínas, que agora correm por conta própria: cobre com o vizinho espelhado, de borda macia.
  for (const [mirror, box] of [[300, [-140, 40, 390, 900]], [1440, [1500, 420, 400, 600]]] as const) cover(box, (pen) => {
    pen.translate(mirror * 2 * HAZY, 0)
    pen.scale(-1, 1)
    pen.drawImage(sky.image, 0, 0)
  })
  return sky.image
}

/** Onde as patas da imagem borravam o chão: de x a x, coberto pela rocha que está tantas unidades à esquerda. */
const SMUDGES = [[835, 1000, 335], [1140, 1420, 800], [1455, 1640, 815]]
function bakeGround(drawing: Drawing, res: number) {
  const { image, pen } = sheet(WIDTH * res, HEIGHT * res)
  ink(pen, drawing, res)
  for (const [from, to, jump] of SMUDGES) {
    pen.drawImage(patch(image.width, image.height, [from * res, 764 * res, (to - from) * res, 70 * res], 16 * res, (over) => over.drawImage(image, jump * res, 0)), 0, 0)
  }
  return image
}

/** Encosta de cada lado: y e até que x ela vai. */
const SLOPES = { left: [[380, 212], [480, 192], [640, 194], [700, 238], [900, 260]], right: [[600, 1640], [680, 1604], [740, 1552], [900, 1530]] }
const edgeOf = (slope: number[][], y: number) => {
  const n = Math.max(1, slope.findIndex(([h]) => h >= y))
  const [[h0, x0], [h1, x1]] = [slope[n - 1], slope[n]]
  return lerp(x0, x1, clamp((y - h0) / (h1 - h0)))
}
/** As ruínas: o recorte sai da sombra delas contra o céu, mais o que está em brasa; a encosta entra inteira e some na névoa. */
function bakeRuins(ground: HTMLCanvasElement, res: number) {
  const { image, pen } = sheet(ground.width, ground.height)
  pen.drawImage(ground, 0, 0)
  const data = pen.getImageData(0, 0, image.width, image.height)
  const v = data.data
  for (let j = 0, o = 0; j < image.height; j++) {
    const y = j / res
    const fog = 1 - smooth(690, 768, y)
    const slopes = [edgeOf(SLOPES.left, y), edgeOf(SLOPES.right, y)]
    const wall = y < 130 ? lerp(60, 110, (y - 60) / 70) : lerp(110, 262, clamp((y - 130) / 95))
    const brink = lerp(1700, lerp(1650, 1560, smooth(560, 610, y)), smooth(526, 540, y))
    const [margin, rim] = [lerp(18, 130, smooth(360, 560, y)), lerp(1702, 1600, smooth(560, 700, y))]
    const [low, high] = [lerp(43, 58, smooth(80, 420, y)), lerp(55, 84, smooth(80, 420, y))]
    for (let i = 0; i < image.width; i++, o += 4) {
      const x = i / res
      if (fog === 0 || (x > 330 && x < 1500)) {
        v[o + 3] = 0
        continue
      }
      const left = x < 330
      const light = 0.3 * v[o] + 0.59 * v[o + 1] + 0.11 * v[o + 2]
      const shade = 1 - (left ? smooth(low, high, light) : smooth(66, 98, light))
      const area = left ? smooth(wall - 5, wall - 20, x) * smooth(70, 96, y) : smooth(brink - 14, brink + 14, x) * smooth(484, 496, y)
      const slope = left ? smooth(slopes[0] + 30, slopes[0] - 30, x) * smooth(370, 420, y) : smooth(slopes[1] - 30, slopes[1] + 30, x) * smooth(590, 640, y)
      const end = left ? smooth(0, margin, x) : smooth(1773, rim, x)
      v[o + 3] *= Math.max(slope, area * Math.max(shade, smooth(60, 120, v[o] - v[o + 2]))) * end * fog
    }
  }
  pen.putImageData(data, 0, 0)
  return image
}
/** A faixa de chão que se repete: o começo entra esfumado por cima do fim. */
function bakeStrip(ground: HTMLCanvasElement, res: number) {
  const solid = sheet(ground.width, ground.height)
  solid.pen.drawImage(ground, 0, 0)
  solid.pen.globalCompositeOperation = 'destination-in'
  const rise = solid.pen.createLinearGradient(0, 748 * res, 0, 784 * res)
  rise.addColorStop(0, 'rgba(0,0,0,0)')
  rise.addColorStop(1, '#000')
  solid.pen.fillStyle = rise
  solid.pen.fillRect(0, 0, ground.width, ground.height)

  const strip = sheet(SPAN * res, FLOOR * res)
  const tail = sheet(SEAM * res, FLOOR * res)
  const top = -(HEIGHT - FLOOR) * res
  const fade = tail.pen.createLinearGradient(0, 0, SEAM * res, 0)
  fade.addColorStop(0, '#000')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  tail.pen.drawImage(solid.image, -SPAN * res, top)
  tail.pen.globalCompositeOperation = 'destination-in'
  tail.pen.fillStyle = fade
  tail.pen.fillRect(0, 0, tail.image.width, tail.image.height)
  // Tira do começo o que a ponta vai pôr: somando as duas, a névoa do horizonte marcava uma linha.
  strip.pen.drawImage(solid.image, 0, top)
  strip.pen.globalCompositeOperation = 'destination-out'
  strip.pen.fillStyle = fade
  strip.pen.fillRect(0, 0, tail.image.width, tail.image.height)
  strip.pen.globalCompositeOperation = 'lighter'
  strip.pen.drawImage(tail.image, 0, 0)
  return strip.image
}
/** Só a lava da faixa, para ela pulsar e, quando ele adormece, se apagar. */
function bakeLava(strip: HTMLCanvasElement) {
  const { image, pen } = sheet(strip.width / 2, strip.height / 2)
  pen.drawImage(strip, 0, 0, image.width, image.height)
  const data = pen.getImageData(0, 0, image.width, image.height)
  const v = data.data
  for (let i = 0; i < v.length; i += 4) v[i + 3] *= clamp((v[i] - 110) / 110) * clamp((v[i] - v[i + 2] * 1.7) / 80)
  pen.putImageData(data, 0, 0)
  return soften(image, 3)
}

export interface Land { sky: HTMLCanvasElement; ruins: HTMLCanvasElement; floor: HTMLCanvasElement; lava: HTMLCanvasElement }
/** Assa o terreno por partes; quem chama decide se para entre uma e outra. */
export function* bakeLand({ sky, ground }: { sky: Drawing; ground: Drawing }, res: number, known?: HTMLCanvasElement): Generator<void, Land> {
  const air = known ?? bakeSky(sky)
  yield
  const soil = bakeGround(ground, res)
  yield
  const ruins = bakeRuins(soil, res)
  yield
  const floor = bakeStrip(soil, res)
  yield
  return { sky: air, ruins, floor, lava: bakeLava(floor) }
}
