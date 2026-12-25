import type { Image, Tool } from '../../monsters/welsh/gl'
import { lerp, RAD, smooth } from '../../monsters/parts/space'
import type { Sprite } from '../../monsters/parts/sheet'
import { FLOOR, HEIGHT, SPAN, WIDTH, type Land } from './land'
import { HILLS } from './hills'
import { SHORE } from './shore'
import { CLEFT, TORCHES, TOWER } from './tower'

/*
 * Dinas Emrys no palco: céu e serra ao fundo, as ruínas que passam ao longe, o chão de lava que corre, e a lagoa com a torre de
 * Vortigern, que fica para trás quando ele anda.
 */
type Spot = [x: number, y: number]
interface Scenery { sky: Image; ruins: Image; floor: Image; lava: Image; hills: Image; tower: Image; shore: Image; bank: Image }
/** Manchas de luz e fumaça, prontas para o bando. */
export interface Lights { fire: Image; ember: Image; dust: Image; steam: Image; shade: Image; dawn: Image }
export interface Mood {
  t: number
  /** Quanto o chão andou e quanto a câmera se adiantou. */
  dist: number
  camera: number
  shake: Spot
  /** Brilho extra da lava, 0 a 1, e quanto ela se apagou; dawn: quanto a noite acabou. */
  flare: number
  cold: number
  dawn: number
}
/** Fração do passo com que cada fundo anda. */
const FAR = { hills: 0.07, ruins: 0.2 }
/** A cada quantas unidades as ruínas voltam, e onde cada pedaço da imagem está no começo: [de, até, x]. */
const RUINS_EVERY = 3300
const RUINS = [[0, 0.17, -52], [0.84, 1, 1542], [0.17, 0, 2420]]
/** Linha em que a torre some na terra, atrás das lajes da margem. */
const BURIED = 800
/** A lagoa: meio e raios. */
const POND = [1010, 823, 560, 41] as const

export const uploadScenery = ({ image }: Tool, land: Land, scene: { hills: Sprite; tower: Sprite; shore: Sprite; bank: Sprite }): Scenery => ({
  sky: image(land.sky), ruins: image(land.ruins), floor: image(land.floor), lava: image(land.lava),
  hills: image(scene.hills.image), tower: image(scene.tower.image), shore: image(scene.shore.image), bank: image(scene.bank.image),
})

export function paintSky(tool: Tool, pics: Scenery, lights: Lights, { t, dist, camera, shake: [dx, dy], dawn, flare }: Mood) {
  const zoom = tool.view.zoom
  tool.view.zoom = 1
  tool.paste(pics.sky, [-6, -4], [WIDTH + 12, 0], [0, HEIGHT + 8], [1 - 0.18 * dawn, 1 - 0.08 * dawn, 1 + 0.06 * dawn, 1])
  tool.view.zoom = zoom
  tool.add()
  // O clarão da lava na barra do horizonte; com ele adormecido, quem clareia é a manhã.
  const beat = 0.85 + 0.15 * Math.sin(t * 0.9)
  tool.spots(lights.fire, [{ x: 520, y: 760, rx: 900, ry: 210, a: (0.1 + 0.16 * flare) * beat * (1 - dawn) }, { x: 1500, y: 770, rx: 760, ry: 180, a: (0.08 + 0.14 * flare) * beat * (1 - dawn) }])
  if (dawn > 0) tool.spots(lights.dawn, [{ x: 1380, y: 720, rx: 1400, ry: 620, a: 0.8 * dawn }, { x: 1380, y: 750, rx: 700, ry: 230, a: 0.8 * dawn }])
  tool.normal()
  const slide = (dist + camera) * FAR.hills
  const [, top, wide, tall] = HILLS
  for (let x = -(slide % wide) - 60; x < WIDTH + 60; x += wide) tool.paste(pics.hills, [x + dx * 0.15, top + dy * 0.15], [wide + 0.6, 0], [0, tall])
}
export function paintRuins(tool: Tool, pics: Scenery, { dist, camera, shake: [dx, dy], dawn }: Mood) {
  const far = (dist + camera) * FAR.ruins
  for (const [from, to, start] of RUINS) {
    const x = start + 400 - ((far + 400) % RUINS_EVERY)
    const at = x < -400 ? x + RUINS_EVERY : x
    if (at < WIDTH + 60) tool.paste(pics.ruins, [at + dx * 0.3, dy * 0.3], [Math.abs(to - from) * WIDTH, 0], [0, HEIGHT], [1, 1 + 0.04 * dawn, 1 + 0.12 * dawn, 1], [from, 0, to, 1])
  }
}
export function paintFloor(tool: Tool, pics: Scenery, { t, dist, camera, shake: [dx, dy], flare, cold }: Mood) {
  const run = (dist + camera) % SPAN
  const top = HEIGHT - FLOOR
  const along = (draw: (x: number) => void) => {
    for (let x = -run - 60; x < WIDTH + 60; x += SPAN) draw(x + dx)
  }
  tool.normal()
  along((x) => tool.paste(pics.floor, [x, top + dy], [SPAN + 0.6, 0], [0, FLOOR + 3]))
  if (cold > 0) {
    // A crosta fecha sobre a lava: tira dela a luz, não a pedra.
    tool.darken(true)
    along((x) => tool.paste(pics.lava, [x, top + dy], [SPAN + 0.6, 0], [0, FLOOR + 2], [0.86, 0.8, 0.6, 0.92 * cold]))
  }
  tool.add()
  for (const [strong, slow] of [[0.16, 1.7], [0.1, 2.9]]) along((x) => tool.paste(pics.lava, [x, top + dy], [SPAN + 0.6, 0], [0, FLOOR + 2], [1, 1, 1, (strong * (0.6 + 0.4 * Math.sin(t * slow + strong * 40)) + 0.12 * flare) * (1 - cold)]))
  tool.normal()
}

/** Onde um ponto da torre está, com ela afundada e tombando. */
function leaning(sunk: number, lean: number, x0: number, shake: Spot) {
  const angle = -(8 * lean + 9 * smooth(0.1, 0.7, sunk)) * RAD
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const foot: Spot = [TOWER[0] + TOWER[2] / 2, BURIED]
  const down = sunk * (BURIED - TOWER[1])
  return ([x, y]: Spot): Spot => [x0 + shake[0] + foot[0] + (x - foot[0]) * cos - (y - foot[1]) * sin, shake[1] + foot[1] + down + (x - foot[0]) * sin + (y - foot[1]) * cos]
}
/** A torre até a linha da terra, o olho na fenda, as tochas e o reflexo na água. open: quanto o olho está aberto. */
export function paintTowerAt(tool: Tool, pics: Scenery, lights: Lights, eye: (at: Spot, open: number) => void, { t, shake }: Mood, x0: number, sunk: number, lean: number, open: number, heat: number) {
  if (sunk >= 1.1) return
  const place = leaning(sunk, lean, x0, shake)
  const [x, y, w, h] = TOWER
  const [a, b, c] = [place([x, y]), place([x + w, y]), place([x, y + h])]
  tool.between(0, BURIED + 2, () => {
    tool.paste(pics.tower, a, [b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]])
    const cleft = place(CLEFT)
    tool.add()
    tool.spots(lights.fire, [{ x: cleft[0], y: cleft[1] + 14, rx: 120, ry: 92, a: (0.22 + 0.3 * heat) * (0.8 + 0.2 * Math.sin(t * 1.1)) }])
    TORCHES.forEach((torch, i) => {
      const [fx, fy] = place(torch)
      const flick = 0.8 + 0.2 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.3 + i)
      tool.spots(lights.fire, [{ x: fx, y: fy, rx: 78, ry: 70, a: 0.34 * flick }, { x: fx + 1.4 * Math.sin(t * 9 + i), y: fy - 9, rx: 8, ry: 17 * flick, a: 0.95 }])
      tool.spots(lights.ember, [{ x: fx, y: fy - 4, rx: 6, ry: 10 * flick, a: 1 }])
    })
    tool.normal()
    eye(cleft, open)
  })
}
/** A lagoa: a margem de lá, a água e, por cima dela, o reflexo da torre. x0: onde ela está agora. */
export function paintPond(tool: Tool, pics: Scenery, { t, shake: [dx, dy] }: Mood, x0: number, boil: number, sunk: number) {
  const [sx, sy, sw, sh] = SHORE
  tool.paste(pics.bank, [sx + x0 + dx, sy + dy], [sw, 0], [0, sh])
  tool.water([POND[0] + x0 + dx, POND[1] + dy, POND[2], POND[3]], t, boil, 1, 0.8)
  if (sunk >= 1) return
  const [x, y, w, h] = TOWER
  tool.view.mirror = BURIED + dy
  tool.between(BURIED + 1, POND[1] + POND[3] * 0.8, () => tool.paste(pics.tower, [x + x0 + dx + 3 * Math.sin(t * 1.3), y + sunk * h], [w, 0], [0, h], [0.85, 0.72, 0.7, 0.5 * (1 - sunk) * (1 - 0.5 * boil)]))
  tool.view.mirror = null
}
export const paintShoreAt = (tool: Tool, pics: Scenery, { shake: [dx, dy] }: Mood, x0: number, alpha: number) => tool.paste(pics.shore, [SHORE[0] + x0 + dx, SHORE[1] + 17 + dy], [SHORE[2], 0], [0, SHORE[3]], [1, 1, 1, alpha])
/** A água que sobe quando ele adormece e transborda quando ele sai: abre do meio para as beiras e cobre a lava. from: de que altura para baixo. */
export const paintFlood = (tool: Tool, { t, dawn }: Mood, level: number, boil: number, alpha: number, from: number) =>
  tool.between(from, HEIGHT, () => tool.water([1010, lerp(832, 872, level), lerp(420, 2300, smooth(0, 0.8, level)), lerp(20, 104, smooth(0, 0.8, level))], t * 0.8, boil, alpha, 0.8 + 0.5 * dawn))
