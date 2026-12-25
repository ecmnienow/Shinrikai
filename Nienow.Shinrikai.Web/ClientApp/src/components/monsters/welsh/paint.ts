import { noise } from '../../battle/art'
import { HEIGHT, WIDTH } from '../../scenes/emrys/land'
import type { Scrap } from '../../scenes/emrys/scraps'
import { paintFloor, paintFlood, paintPond, paintRuins, paintShoreAt, paintSky, paintTowerAt, uploadScenery, type Lights, type Mood } from '../../scenes/emrys/view'
import { LIMBS } from '../parts/gait'
import { glow, sheet, soften, type Sprite } from '../parts/sheet'
import { apply, clamp, lerp, pulse, RAD, smooth } from '../parts/space'
import type { Painter } from '../parts/useStage'
import { HEAD, LEGS, type Point } from './bones'
import { STEPS, WOUNDS } from './damage'
import { createGait } from './gait'
import { openGL, type Image, type Placed, type Tool } from './gl'
import { LOOKS, type Layer } from './layers'
import { bendMesh, project, type Mesh } from './mesh'
import { DIVE, rest, SWOOP, type Act } from './motion'
import { pose, type Beats, type Pose } from './rig'
import { shadowOf, type Hide, type Sprites } from './sprites'
import { wound } from './wounds'
import { GROUND, WATERLINE, type Dive, type World } from './world'

/** Quanto a câmera recua, para as asas caberem quando sobem. */
const BACK = 0.945
const spark = (...stops: [number, string][]) => glow(128, stops)
const SPOTS: Record<keyof Lights | 'smoke' | 'white' | 'cyan', HTMLCanvasElement> = {
  fire: spark([0, 'rgba(255,190,90,.95)'], [0.4, 'rgba(255,96,24,.5)'], [1, 'rgba(255,50,10,0)']),
  ember: spark([0, '#fff3c8'], [0.25, '#ff9a3c'], [0.6, 'rgba(255,80,20,.35)'], [1, 'rgba(255,60,10,0)']),
  dust: spark([0, 'rgba(120,92,84,.5)'], [0.5, 'rgba(98,74,70,.22)'], [1, 'rgba(80,60,58,0)']),
  steam: spark([0, 'rgba(205,196,196,.34)'], [0.5, 'rgba(180,170,172,.15)'], [1, 'rgba(160,150,155,0)']),
  smoke: spark([0, 'rgba(38,24,24,.55)'], [0.5, 'rgba(34,24,26,.26)'], [1, 'rgba(30,22,26,0)']),
  shade: spark([0, 'rgba(6,3,5,.95)'], [0.5, 'rgba(6,3,5,.6)'], [1, 'rgba(6,3,5,0)']),
  dawn: spark([0, 'rgba(255,206,170,.62)'], [0.45, 'rgba(196,140,138,.3)'], [1, 'rgba(110,100,140,0)']),
  white: spark([0, '#fff'], [0.3, 'rgba(226,240,255,.8)'], [1, 'rgba(170,205,255,0)']),
  cyan: spark([0, 'rgba(120,235,255,.8)'], [0.3, 'rgba(50,170,220,.32)'], [1, 'rgba(20,110,160,0)']),
}
/** Línguas de fogo, da raiz à ponta: de fora para dentro, cada vez mais claras. */
const TONGUES = [
  'M8 62Q34 8 96 26Q134 4 168 24Q160 36 212 34Q196 50 250 60Q200 66 214 92Q170 82 150 110Q124 92 84 112Q28 116 8 62Z',
  'M8 66Q30 20 84 18Q120 30 150 12Q150 34 204 22Q190 44 248 72Q196 72 190 98Q150 84 128 116Q100 98 70 108Q24 110 8 66Z',
].map((path) => {
  const { image, pen } = sheet(256, 128)
  for (const [size, color] of [[1, 'rgba(236,58,10,.5)'], [0.78, 'rgba(255,112,28,.62)'], [0.54, 'rgba(255,186,84,.8)'], [0.3, 'rgba(255,240,196,.9)']] as const) {
    pen.setTransform(size, 0, 0, size, 14 * (1 - size), 64 * (1 - size))
    pen.fillStyle = color
    pen.fill(new Path2D(path))
  }
  return soften(image, 4)
})
const IRIS = (() => {
  const { image, pen } = sheet(160, 100)
  const light = pen.createRadialGradient(80, 50, 0, 80, 50, 74)
  ;[[0, '#fff'], [0.18, '#d5fcff'], [0.45, '#4fd6f5'], [1, '#0f6f98']].forEach(([at, color]) => light.addColorStop(at as number, color as string))
  pen.fillStyle = light
  pen.fill(new Path2D('M2 50Q80-12 158 50Q80 104 2 50Z'))
  pen.fillStyle = '#fff'
  pen.fill(new Path2D('M65 48a15 15 0 1 0 30 0a15 15 0 1 0-30 0Z'))
  return image
})()
/** Faíscas soltas no ar: x, y, subida, raio e fase. */
const SPARKS = Array.from({ length: 90 }, (_, i) => {
  const [a, b, c, d, e] = [1, 2, 3, 4, 5].map((s) => noise(i * 5 + s))
  return { x: a * WIDTH, y: b, up: 14 + 30 * c, r: 0.8 + 1.7 * d * d, f: e * 6 }
})

type Page = ReturnType<typeof sheet>
/**
 * Uma camada na placa: a figura, com as feridas já pintadas; a sombra; a brasa das feridas; e a malha. cuts são as feridas que ela já
 * mostra, e pages, as folhas em que foram pintadas, a da figura e a da brasa.
 */
interface Skin { name: Layer; hide: Hide; mesh: Mesh; placed: Placed; figure: Image; shadow: Image; glow: Image | null; cuts: number[]; pages: [Page, Page] | null }

/** O dragão branco é o mesmo corpo, pálido, em FRAMES quadros de uma batida de asa, pintados uma vez só. */
const FRAMES = 24
const COLS = 5
const FLIGHT = 1.35
const CELL = 0.24
/** Metade do comprimento dele, em unidades da cena, no tamanho 1. */
const WHITE_SIZE = 887
/** Depois da batida, o quadro do bote: garras da frente esticadas. Onde elas ficam na figura, contado do meio dela. */
const POUNCE = FRAMES
const CLAWS: Point = [566, 306]
const LAST = FRAMES + 1

export function createPainter(board: HTMLCanvasElement, sprites: Sprites): Painter<World> {
  board.width = Math.round(WIDTH * sprites.res)
  board.height = Math.round(HEIGHT * sprites.res)
  const tool = openGL(board)
  // Sem WebGL fica a miniatura, que está por baixo (WelshDragon.css).
  return tool === null ? () => {} : painterOn(tool, sprites)
}
function painterOn(tool: Tool, sprites: Sprites): Painter<World> {
  const { gl, view, spots, paste, add, normal, marks } = tool
  gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)

  const lights = Object.fromEntries(Object.entries(SPOTS).map(([name, image]) => [name, tool.image(image)])) as Record<keyof typeof SPOTS, Image>
  const iris = tool.image(IRIS)
  const tongues = TONGUES.map((image) => tool.image(image))
  const scenery = uploadScenery(tool, sprites.land, sprites)
  const scraps = Object.fromEntries(Object.entries(sprites.scraps).map(([name, { image }]) => [name, tool.image(image)])) as Record<Scrap, Image>
  const shards = Object.fromEntries(Object.entries(sprites.shards).map(([n, { image }]) => [n, tool.image(image)]))
  let count = 0
  const skins = sprites.hides.map((hide): Skin => {
    const { name, whole, shadow, mesh } = hide
    const placed = tool.place(mesh.triangles, count)
    count += mesh.count
    return { name, hide, mesh, placed, figure: tool.image(whole.image), shadow: tool.image(shadow), glow: null, cuts: [], pages: null }
  })
  const points = new Float32Array(count * 5)
  tool.reserve(points.length)

  /** Leva todas as malhas à pose e as manda para a placa. */
  function bendAll(at: Pose, t: number, air: number, wind: number) {
    skins.forEach(({ mesh, placed }) => bendMesh(mesh, at, points, placed.from, { t, air, wind }))
    tool.send(points)
  }
  /** Pinta nas folhas as feridas que abriram; na cura, começa de novo da folha inteira. */
  function cut(wounds: Map<number, number>, t: number) {
    for (const skin of skins) {
      const mine = [...wounds].flatMap(([n, at]) => (at <= t && WOUNDS[n].layer === skin.name ? [n] : [])).sort((a, b) => a - b)
      if (mine.join() === skin.cuts.join()) continue
      const healed = skin.cuts.some((n) => !mine.includes(n))
      if (healed || skin.pages === null) skin.pages = blank(skin.hide.whole)
      const [page, heat] = skin.pages
      const fresh = healed ? mine : mine.filter((n) => !skin.cuts.includes(n))
      fresh.forEach((n) => wound(page.pen, heat.pen, WOUNDS[n], n))
      tool.image(page.image, skin.figure)
      skin.glow = tool.image(heat.image, skin.glow ?? undefined)
      // O risco não muda o contorno, e a sombra sai dele.
      if (healed || fresh.some((n) => WOUNDS[n].kind !== 'rake')) tool.image(shadowOf(page.image, sprites.res), skin.shadow)
      skin.cuts = mine
    }
  }
  function blank({ image, box: [x, y] }: Sprite): [Page, Page] {
    const { res } = sprites
    const pages: [Page, Page] = [sheet(image.width, image.height), sheet(image.width, image.height)]
    pages[0].pen.drawImage(image, 0, 0)
    pages.forEach(({ pen }) => pen.setTransform(res, 0, 0, res, -x * res, -y * res))
    return pages
  }
  /** heat: quanto a brasa das feridas brilha; after e before: o que se pinta junto de cada camada. */
  function drawBody(heat: number, after: (name: Layer) => void = () => {}, before: (name: Layer) => void = () => {}) {
    for (const { name, placed, figure, shadow, glow: hot, cuts } of skins) {
      const { tone = [1, 1, 1], cast } = LOOKS[name] ?? {}
      before(name)
      if (cast) {
        const [strong, x, y] = cast
        marks(false)
        tool.darken()
        view.x += x
        view.y += y
        tool.mesh(placed, 'shade', shadow, [0.36, 0.22, 0.19, strong])
        view.x -= x
        view.y -= y
      }
      marks(true)
      normal()
      tool.mesh(placed, 'figure', figure, [...tone, 1])
      if (hot && cuts.length && heat > 0) {
        marks(false)
        add()
        tool.mesh(placed, 'figure', hot, [1, 1, 1, heat])
        normal()
      }
      after(name)
    }
  }

  // ---- o dragão branco ----
  const flock = tool.atlas(Math.round(WIDTH * CELL), Math.round(HEIGHT * CELL), COLS, LAST, (n) => {
    const pounce = n === POUNCE
    const p = pounce ? 0.8 : n / FRAMES
    const wave = Math.sin(p * 2 * Math.PI)
    const act = { ...rest(), tilt: 20 + 34 * wave, lift: -4 - 8 * wave, fold: 0.22 * Math.max(0, Math.cos(p * 2 * Math.PI)), air: Math.max(0, Math.cos(p * 2 * Math.PI)), chest: [0, 6 * wave] as [number, number], neck: 8, tail: -4 }
    // As patas recolhidas para trás.
    for (const limb of LIMBS) act.paws[limb] = { k: 1, x: limb.startsWith('fore') ? -96 : -120, y: limb.startsWith('fore') ? -92 : -66, heel: 58, toes: 40 }
    if (pounce) {
      Object.assign(act, { tilt: -14, lift: 8, fold: 0, roar: 0.9, neck: -6 })
      act.paws.foreN = { k: 1, x: 150, y: -92, heel: -26, toes: -34 }
      act.paws.foreF = { k: 1, x: 40, y: -120, heel: -22, toes: -34 }
    }
    const beats: Beats = { wingN: act, wingM: act, wingF: act }
    bendAll(pose(0, createGait(), 0, act, beats), p * FLIGHT, act.air, 1)
    view.zoom = 0.94
    view.y = 30
    view.pale = 1
    drawBody(0)
    Object.assign(view, { zoom: BACK, y: 0, pale: 0 })
  })
  /** size: comprimento dele em relação ao vermelho; dir: 1 para a direita, -1 para a esquerda. */
  function drawWhite([x, y]: Point, size: number, dir: number, frame: number, alpha: number, turn = 0) {
    const cell = (n: number) => {
      const [i, j] = [n % COLS, Math.floor(n / COLS)]
      // A folha pintada na placa fica de ponta-cabeça.
      return [i / COLS, (j + 1) / (LAST / COLS), (i + 1) / COLS, j / (LAST / COLS)]
    }
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const [a, b] = [WHITE_SIZE * size, (WHITE_SIZE * size) / 2]
    paste(flock, [x - dir * a * cos + b * sin, y - dir * a * sin - b * cos], [2 * dir * a * cos, 2 * dir * a * sin], [-2 * b * sin, 2 * b * cos], [1, 1, 1, alpha], cell(frame))
  }
  const beat = (time: number) => Math.floor((time / FLIGHT) * FRAMES) % FRAMES
  /** O mergulho: desce de bico até as garras tocarem o ponto e sobe para o outro lado, deixando a ferida à vista. */
  function drawDive({ at, to, from, turn, alone }: Dive, t: number) {
    const age = t - at
    const falling = age < DIVE
    const [size, lean] = [0.38, -0.55]
    const [cos, sin] = [Math.cos(lean) * size, Math.sin(lean) * size]
    // Onde o meio dele fica para as garras, espelhadas, caírem no ponto.
    const reach: Point = [to[0] + CLAWS[0] * cos + CLAWS[1] * sin, to[1] + CLAWS[0] * sin - CLAWS[1] * cos]
    if (!falling) drawSlash(to, turn, age - DIVE)
    if (!alone) return
    if (falling) {
      const k = (age / DIVE) ** 1.6
      drawWhite([lerp(from[0], reach[0], k), lerp(from[1], reach[1], k)], lerp(0.14, size, k), -1, k > 0.35 ? POUNCE : beat(t), 1, lean * smooth(0, 0.5, k))
      return
    }
    const k = clamp((age - DIVE) / (SWOOP - DIVE))
    const rise = 1 - (1 - k) ** 1.7
    drawWhite([reach[0] - 1250 * rise, reach[1] - 620 * rise + 90 * Math.sin(Math.PI * rise)], size * (1 - 0.2 * rise), -1, k < 0.16 ? POUNCE : beat(age * 1.5), 1, lerp(lean, 0.42, smooth(0, 0.45, k)))
  }
  /** Três riscos claros, que correm no sentido da garra e somem deixando a ferida. */
  function drawSlash(to: Point, turn: number, age: number) {
    const fade = 1 - smooth(0.12, 0.5, age)
    if (fade <= 0) return
    const way = (turn + 180) * RAD
    add()
    const strokes = [-1, 0, 1].map((n) => {
      const long = (150 - 26 * Math.abs(n)) * smooth(0, 0.13, age)
      return { x: to[0] - Math.sin(way) * n * 30 + Math.cos(way) * (long - 140) * 0.5, y: to[1] + Math.cos(way) * n * 30 + Math.sin(way) * (long - 140) * 0.5, rx: long, ry: 9 * fade + 2, a: fade, turn: way }
    })
    spots(lights.white, strokes)
    spots(lights.white, strokes.map((q) => ({ ...q, ry: q.ry * 3.4, a: q.a * 0.3 })), [0.55, 0.8, 1, 1])
    normal()
  }

  /** O olho no paralelogramo dado por em(u, v): fecha com os lids e se acende com a fúria. */
  function drawEye(at: (u: number, v: number) => Point, open: number, blaze: number, t: number) {
    const [a, b, c] = [at(-7.6, -4.8 * open), at(7.6, -4.8 * open), at(-7.6, 4.8 * open)]
    marks(false)
    normal()
    if (open > 0.04) paste(iris, a, [b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]])
    add()
    const [x, y] = at(0, 0)
    const r = 17 + 1.5 * Math.sin(t * 3.3) + 12 * blaze
    spots(lights.cyan, [{ x, y, rx: r, ry: r, a: (0.55 + 0.35 * blaze) * open }])
    normal()
  }

  function paint(world: World) {
    const s = world.state
    const { t } = s
    const { act, pose: now, beats, sink } = world.look()
    const [jx, jy] = world.shake()
    const roar = clamp(act.roar) * act.alive
    const camera = act.camera
    const shake: Point = [jx + roar * 1.2 * Math.sin(t * 47) * (1 - s.under), jy + roar * 1.1 * Math.cos(t * 59) * (1 - s.under)]
    const wild = s.fate!.degree / STEPS
    const water = Math.max(s.flood, s.spill)
    const boil = Math.max(0.6 * s.spill * s.boil, 0.5 * (1 - smooth(0.2, 0.9, s.flood)) * (s.flood > 0 ? 1 : 0))
    const mood: Mood = { t, dist: s.dist, camera, shake, flare: clamp(roar * 0.8 + 0.5 * wild + 0.5 * s.fury) * (1 - s.flood), cold: smooth(0.1, 0.8, water), dawn: s.dawn }
    cut(s.wounds, t)

    marks(true)
    gl.clearColor(0.1, 0.08, 0.1, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    // O cenário não marca o alfa: é por ele que as sombras de contato sabem o que é dragão.
    marks(false)
    Object.assign(view, { x: 0, y: 0, zoom: BACK })
    paintSky(tool, scenery, lights, mood)
    if (s.dives.length === 0) {
      const [x, y] = world.whiteAt()
      const roams = Math.max(s.under, s.flood) > 0.5
      const way = roams ? clamp(Math.cos(t * 0.19 + 1.1) * 5, -1, 1) : -1
      add()
      spots(lights.white, [{ x, y, rx: 170, ry: 80, a: 0.16 }], [0.7, 0.85, 1, 1])
      normal()
      drawWhite([x, y], 0.13 + 0.05 * wild, Math.sign(way) * Math.max(0.25, Math.abs(way)), beat(t), 0.92)
    }
    paintRuins(tool, scenery, mood)
    paintFloor(tool, scenery, mood)

    // Daqui em diante tudo está no chão, que a câmera acompanha.
    const site = s.site - s.dist - camera
    const near = site > -1900
    if (near) {
      paintTowerAt(tool, scenery, lights, (at, open) => drawEye((u, v) => [at[0] + u * 1.9, at[1] + v * 1.9 + u * 0.35], open, s.woke, t), mood, site, s.sunk, s.lean, s.woke * (1 - 0.9 * world.blink()) * (1 - smooth(0.1, 0.2, s.sunk)), s.boil)
      paintPond(tool, scenery, mood, site, s.boil, s.sunk)
    }
    if (water > 0) paintFlood(tool, mood, water, boil, 1, 0)
    view.x = shake[0] - camera
    view.y = shake[1]
    const awake = s.under < 0.98
    if (awake) paintContact(now, (1 - s.under) ** 4 * (1 - s.flood))
    // Depois da sombra das patas, que tornaria o fogo cor de oliva.
    paintFurrows(s.furrows, s.dist, t)
    paintVents(s.vents, s.dist, t)
    paintPuffs(s.puffs, 1)
    const sunk = smooth(0.35, 0.75, water)
    for (const c of s.chunks) if (c.ground < GROUND + 14) paintChunk(c, sunk)

    if (awake) {
      bendAll(now, t, act.air, 0.7 + 0.6 * s.gait.speed + 1.4 * roar + 1.2 * beats.wingN.air)
      const body = () => {
        view.y = shake[1] + sink
        const heat = (0.55 + 0.25 * Math.sin(t * 3.7) + 0.5 * s.pain + 0.3 * s.fury + 0.5 * roar) * (1 - 0.85 * s.flood)
        drawBody(heat, (name) => face(now, name, act, world), (name) => {
          if (name === 'jaw') throat(now, roar, t, [1658, 338], 27 + 4 * Math.sin(t * 23), 0.8)
        })
        view.y = shake[1]
      }
      if (sink > 0) tool.between(0, WATERLINE + shake[1], body)
      else body()
    }
    marks(false)
    if (water > 0) paintNearWater(mood, water, boil, awake ? sink : 0, shake[1])

    // ---- frente ----
    // Com a lagoa transbordada, a margem de cá está debaixo d'água.
    if (near && s.spill < 1) {
      view.x = 0
      view.y = 0
      paintShoreAt(tool, scenery, mood, site, 1 - smooth(0, 0.6, s.spill))
      view.x = shake[0] - camera
      view.y = shake[1]
    }
    for (const c of s.chunks) if (c.ground >= GROUND + 14) paintChunk(c, sunk)
    paintPuffs(s.puffs, 0.3)
    add()
    spots(lights.white, s.embers.filter((e) => e.drop).map(({ x, y, r, age, life }) => ({ x, y, rx: r, ry: r * 1.5, a: 0.5 * (1 - age / life) })), [0.8, 0.86, 0.95, 1])
    spots(lights.ember, s.embers.filter((e) => !e.drop).map(({ x, y, r, age, life }) => ({ x, y, rx: r * 2.2, ry: r * 2.2, a: (1 - age / life) * Math.min(1, age * 12) })))
    spots(lights.white, s.gusts.filter((g) => g.age > 0).map(({ x, y, r, age, life, vx, vy }) => ({ x, y, rx: r, ry: 2.4, a: 0.2 * Math.sin((Math.PI * age) / life), turn: Math.atan2(vy, vx) })))
    normal()
    paintFlames(s.flames, t)
    view.x = shake[0]
    add()
    spots(lights.ember, SPARKS.map(({ x, y, up, r, f }) => {
      const high = 860 - ((y * 700 + t * up) % 700)
      const across = (((x - (s.dist + camera) * 0.6 + 16 * Math.sin(t * 0.7 + f)) % WIDTH) + WIDTH) % WIDTH
      return { x: across, y: high, rx: r * 2, ry: r * 1.8, a: smooth(160, 420, high) * (0.55 + 0.45 * Math.sin(t * 5 + f)) * (1 - s.dawn) }
    }))
    normal()
    view.x = shake[0] - camera
    s.dives.forEach((d) => drawDive(d, t))
    gl.colorMask(false, false, false, true)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }

  // ---- partes do quadro ----
  /** A água diante dele: cobre o que afundou, devolve o corpo de cabeça para baixo e lambe a linha em que ele entra nela. */
  function paintNearWater(mood: Mood, water: number, boil: number, sink: number, lift: number) {
    const { t } = mood
    paintFlood(tool, mood, water, boil, 0.94 * smooth(0, 0.5, water), WATERLINE)
    if (sink === 0) return
    view.y = lift - sink
    view.mirror = WATERLINE
    tool.between(WATERLINE + 1, HEIGHT, () => skins.forEach(({ name, placed, figure }) => {
      const [r, g, b] = LOOKS[name]?.tone ?? [1, 1, 1]
      tool.mesh(placed, 'figure', figure, [r * 0.62, g * 0.6, b * 0.68, 0.3 * smooth(0.3, 0.9, water)])
    }))
    view.mirror = null
    view.y = lift
    // Espuma só onde há corpo saindo da água.
    const wet = skins.flatMap(({ mesh, placed }) => {
      const xs: number[] = []
      for (let k = placed.from; k < placed.from + mesh.count; k += 3) if (Math.abs(points[k * 5 + 1] + sink - WATERLINE) < 13) xs.push(points[k * 5])
      return xs
    })
    add()
    spots(lights.white, wet.filter((_, i) => i % 4 === 0).slice(0, 140).map((x, i) => ({ x: x + 10 * Math.sin(t * 0.7 + i), y: WATERLINE + 1 + 1.6 * Math.sin(t * 1.1 + i * 1.7), rx: 24 + 12 * Math.sin(i * 2.3), ry: 2.6, a: water * (0.11 + 0.07 * Math.sin(t * 1.3 + i * 2.1)) })), [0.96, 0.92, 0.96, 1])
    normal()
  }
  const onSkull = (now: Pose, [x, y]: readonly number[], z = 18) => project(apply(now.skull, [x, y, z]), z)
  function throat(now: Pose, roar: number, t: number, at: Point, size: number, strong: number) {
    if (roar < 0.02) return
    const [x, y] = onSkull(now, at)
    marks(false)
    add()
    spots(lights.fire, [{ x, y, rx: size, ry: size * 0.86, a: strong * roar * (0.85 + 0.15 * Math.sin(t * 23)) }])
    normal()
  }
  function face(now: Pose, name: Layer, act: Act, world: World) {
    const { t, fury } = world.state
    const roar = clamp(act.roar) * act.alive
    if (name === 'hinge') throat(now, roar, t, [1668, 352], 46, 0.62)
    if (name !== 'skull') return
    const [cos, sin] = [Math.cos(HEAD.tilt * RAD), Math.sin(HEAD.tilt * RAD)]
    const open = (1 - 0.92 * Math.max(act.lids, world.blink())) * (1 + 0.12 * roar)
    drawEye((u, v) => onSkull(now, [HEAD.eye[0] + cos * u - sin * v, HEAD.eye[1] + sin * u + cos * v]), open, Math.max(roar, fury * 0.8), t)
  }
  /** A sombra do corpo, da cauda e de cada pata no chão. */
  function paintContact(now: Pose, strong: number) {
    if (strong < 0.02) return
    const tail = now.spine.flatMap(({ at: [x, y] }, i) => (i >= 44 && i % 4 === 0 ? [{ x, y: 812, rx: 58, ry: 10, a: 0.62 * strong * smooth(560, 770, y) }] : []))
    const paws = LIMBS.map((limb) => {
      const { ball: [x, y] } = LEGS[limb]
      const { step } = now.legs[limb]
      const high = clamp(-step.y / 52)
      const near = limb.endsWith('N')
      return { x: x + step.x + 8, y: y + (near ? 20 : 12), rx: (near ? 96 : 84) * (1 - 0.2 * high), ry: (near ? 15 : 12) * (1 - 0.25 * high), a: (0.95 - 0.62 * high) * strong }
    })
    spots(lights.shade, [{ x: 1130, y: 824, rx: 380, ry: 26, a: 0.55 * strong }, ...tail, ...paws])
  }
  function paintPuffs(puffs: World['state']['puffs'], strong: number) {
    for (const steam of [false, true]) {
      spots(steam ? lights.steam : lights.dust, puffs.filter((p) => p.steam === steam).map(({ x, y, r, age, life }) => {
        const k = age / life
        const wide = r * (1 + 2 * k)
        return { x, y: y - wide * 0.2, rx: wide, ry: wide * 0.6, a: strong * (1 - k) * Math.min(1, age * 9) }
      }))
    }
  }
  /** sunk: quanto a água já cobriu o que está no chão. */
  function paintChunk({ scrap, shard, x, y, angle, size, rest: lies }: World['state']['chunks'][number], sunk: number) {
    if (lies && sunk >= 1) return
    const image = shard === undefined ? scraps[scrap!] : shards[shard]
    const { box }: Sprite = shard === undefined ? sprites.scraps[scrap!] : sprites.shards[shard]
    const [w, h] = [box[2] * size, box[3] * size * (lies ? 0.72 : 1)]
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const dim = lies ? 0.72 : 1
    paste(image, [x - (w * cos - h * sin) / 2, y - (w * sin + h * cos) / 2], [w * cos, w * sin], [-h * sin, h * cos], [dim, dim, dim, lies ? 1 - sunk : 1])
  }
  /** Os três sulcos da garra: correm à frente dela em diagonal, abrem depressa, ardem e esfriam enquanto ficam para trás. */
  function paintFurrows(furrows: World['state']['furrows'], dist: number, t: number) {
    for (const { x, at } of furrows) {
      const age = t - at
      const heat = 1 - smooth(2.2, 6.6, age)
      const cuts = [[0, -20, 0.8], [26, 4, 1], [70, 28, 0.86]].map(([dx, y, k]) => {
        const long = 210 * k * smooth(0, 0.34, age)
        return { x: x - dist + dx + long * 0.98, y: 822 + y - long * 0.09, rx: long, ry: 7 + 3 * k, turn: -0.09 }
      })
      spots(lights.shade, cuts.map((q) => ({ ...q, rx: q.rx * 1.12, ry: q.ry * 2.6, a: 1 })))
      spots(lights.shade, cuts.map((q) => ({ ...q, ry: q.ry * 1.7, a: 1 })))
      add()
      spots(lights.fire, cuts.map((q) => ({ ...q, y: q.y - 10, ry: q.ry * 4.4, a: 0.34 * heat })))
      spots(lights.fire, cuts.map((q) => ({ ...q, ry: q.ry * 1.1, a: 0.95 * heat })))
      spots(lights.ember, cuts.map((q) => ({ ...q, rx: q.rx * 0.82, ry: q.ry * 0.5, a: heat * (0.8 + 0.2 * Math.sin(t * 9 + q.x)) })))
      normal()
    }
  }
  /** A fenda que cospe: uma língua de fogo que sobe e cai em menos de um segundo. */
  function paintVents(vents: World['state']['vents'], dist: number, t: number) {
    add()
    for (const { x, at } of vents) {
      const k = pulse(t - at, 0, 0.14, 0.45, 1.2)
      spots(lights.fire, [{ x: x - dist, y: 826, rx: 110, ry: 36, a: 0.7 * k }, ...[0, 1, 2, 3].map((i) => ({ x: x - dist + 7 * Math.sin(t * 17 + i * 2), y: 822 - i * 30 * k, rx: 26 - i * 4, ry: 44, a: 0.8 * k * (1 - i * 0.18) }))])
      spots(lights.ember, [{ x: x - dist, y: 818, rx: 22, ry: 40 * k + 4, a: k }])
    }
    normal()
  }
  /** O jato: línguas que se atropelam, com o miolo claro perto da boca, e no fim fumaça. O clarão dele bate no focinho e no chão. */
  function paintFlames(flames: World['state']['flames'], t: number) {
    const live = flames.filter((f) => f.age >= 0).map(({ x, y, r, age, life, vx, vy }) => {
      // O raio de nascença, que não muda, faz as vezes de número da chama: é dele que saem a figura e o tremor dela.
      const i = Math.floor(r * 1000)
      const k = age / life
      return { x, y, i, k, size: r * (0.8 + 5.6 * k), turn: Math.atan2(vy, vx) + 0.34 * Math.sin(i * 2.4 + t * 19) }
    })
    if (live.length === 0) return
    spots(lights.smoke, live.filter((f) => f.k > 0.5).map(({ x, y, k, size }) => ({ x, y: y - 34 * k, rx: size * 1.3, ry: size, a: 0.6 * pulse(k, 0.5, 0.75, 0.85, 1) })))
    add()
    spots(lights.fire, live.filter((f) => f.i % 3 === 0).map(({ x, y, k, size, turn }) => ({ x, y, rx: size * 1.7, ry: size * 1.2, a: 0.22 * (1 - k), turn })))
    tongues.forEach((image, n) => spots(image, live.filter((f) => f.i % 2 === n).map(({ x, y, i, k, size, turn }) => ({ x, y, rx: size * (1.5 + 0.4 * Math.sin(i * 5)), ry: size * (0.72 + 0.2 * Math.sin(i * 3)), a: 0.6 * (1 - k) ** 0.9, turn }))))
    const hot = Math.min(1, live.length / 60)
    const first = live[live.length - 1]
    spots(lights.fire, [{ x: live.reduce((sum, f) => sum + f.x, 0) / live.length + 60, y: 812, rx: 460, ry: 64, a: 0.5 * hot * (0.9 + 0.1 * Math.sin(t * 31)) }, { x: first.x, y: first.y, rx: 130, ry: 110, a: 0.34 * hot }])
    normal()
  }
  return Object.assign(paint, { dispose: tool.dispose })
}
