import { overhead } from '../../scenes/cavern/breach'
import { before, behind, type Air } from '../../scenes/cavern/detail'
import { drawBack } from '../../scenes/cavern/layers'
import { HEIGHT, WIDTH, type Sprite } from '../../scenes/cavern/sheet'
import { DOOMED, FRACTURES, ROOT, SPIKES } from './damage'
import { alive, EYE, lids, type Mood } from './detail/live'
import { LIMBS, type Limb } from './gait'
import type { Drawn } from './load'
import { FALL } from './motion'
import type { Core } from './rig'
import { clamp, RAD, smooth, through, type Affine } from './space'
import { DUST, EMBER, SHADE, type Sprites } from './sprites'
import { DEPTH, type Chunk, type World } from './world'

/** Contorno do fundo da boca, na borda do crânio e da mandíbula: sem ele se veria a caverna através dela. */
const LIPS: [number, number][] = [[893, 300], [908, 326], [936, 356], [968, 386], [996, 408]]
/** Cor do miolo do tronco e das pernas, e a dos dedos: entre eles, o vão que se abre tem de parecer pele. */
const INNER: Record<Limb | 'trunk', [string, string]> = { trunk: ['#0f0a08', '#0f0a08'], foreN: ['#2c3126', '#5a5c45'], hindN: ['#2c3126', '#50543f'], foreF: ['#121714', '#212821'], hindF: ['#121714', '#212821'] }

/**
 * O que pintar antes de cada peça: o miolo do membro que ela começa e o fundo da boca. As pernas de cá são pintadas antes da barriga, e a cabeça, antes das placas do pescoço; quando o corpo desce, a
 * pata se ergue ou a cabeça deita, têm de passar para a frente: hold são as peças de cada um, e at, o ponto em que entram.
 */
function cuesOf(pieces: Drawn[]) {
  const of = (limb: Limb) => pieces.flatMap(({ key, tag }, i) => (key.includes(`:${limb}`) || tag?.limb === limb ? [i] : []))
  const hides = pieces.flatMap((p, i) => (/^(band|hide)/.test(p.key) ? [i] : []))
  const hind = of('hindN')
  const haunch = hides.find((i) => i > hind[hind.length - 1])! + 1
  const front = of('foreN').find((i) => i > hides[hides.length - 1])!
  const cores = new Map<number, Limb | 'trunk'>([[hides[0], 'trunk'], ...LIMBS.map((limb): [number, Limb] => [of(limb)[0], limb])])
  return {
    cores,
    hind: { at: haunch, hold: hind },
    fore: { at: front, hold: of('foreN').filter((i) => i < front) },
    head: { at: front, hold: pieces.flatMap((p, i) => (/^(jaw|skull|hornN)$/.test(p.key) ? [i] : [])) },
    mouth: Math.min(...['skull', 'jaw', 'throat'].map((key) => pieces.findIndex((p) => p.key === key))),
  }
}

export function createPainter(canvas: HTMLCanvasElement, pieces: Drawn[], sprites: Sprites) {
  const pen = canvas.getContext('2d', { alpha: false })!
  const { res, cavern } = sprites
  const { cores, mouth, hind, fore, head } = cuesOf(pieces)
  const cuts = pieces.map(({ key }) => Object.keys(FRACTURES).filter((name) => FRACTURES[name].piece === key))
  canvas.width = Math.round(WIDTH * res)
  canvas.height = Math.round(HEIGHT * res)
  let [ox, oy] = [0, 0]
  const place = ([a, b, c, d, e, f]: Affine, down = 0) => pen.setTransform(a * res, b * res, c * res, d * res, (e + ox) * res, (f + oy + down) * res)
  const SCENE: Affine = [1, 0, 0, 1, 0, 0]
  const put = ({ image, box }: Sprite) => pen.drawImage(image, ...box)

  function flesh(lines: Core[], [limb, toe]: [string, string]) {
    pen.lineCap = 'round'
    lines.forEach((line, n) => {
      pen.strokeStyle = n === 0 ? limb : toe
      for (let i = 1; i < line.length; i++) {
        pen.lineWidth = line[i - 1][2] + line[i][2]
        pen.beginPath()
        pen.moveTo(line[i - 1][0], line[i - 1][1])
        pen.lineTo(line[i][0], line[i][1])
        pen.stroke()
      }
    })
  }
  function cavity(skull: Affine, jaw: Affine) {
    pen.beginPath()
    for (const q of [...LIPS.map((p) => through(skull, p)), ...LIPS.map((p) => through(jaw, p)).reverse()]) pen.lineTo(...q)
    const [x, y] = through(skull, LIPS[1])
    const deep = pen.createRadialGradient(x, y, 4, x, y, 120)
    deep.addColorStop(0, '#0b0302')
    deep.addColorStop(1, '#321009')
    pen.fillStyle = deep
    pen.fill()
  }
  /** A brasa cresce com a fúria e se apaga na queda. */
  function eye(skull: Affine, down: number, t: number, heat: number, life: number) {
    const hot = 1 + 0.1 * Math.sin(t * 3.1) + 0.5 * heat
    place(skull, down)
    pen.translate(EYE.x, EYE.y)
    pen.rotate(EYE.a * RAD)
    const disc = (color: string, rx: number, ry: number) => {
      pen.fillStyle = color
      pen.beginPath()
      pen.ellipse(0, 0, rx, ry, 0, 0, 7)
      pen.fill()
    }
    disc('#1a0b07', EYE.rx, EYE.ry)
    pen.globalAlpha = life
    pen.drawImage(EMBER, -EYE.rx * 4.2 * hot, -EYE.ry * 4.4 * hot, EYE.rx * 8.4 * hot, EYE.ry * 8.8 * hot)
    disc('#ff7a22', EYE.rx, EYE.ry)
    disc('#ffd27a', EYE.rx * 0.62, EYE.ry * 0.62)
    disc('#2a0903', EYE.rx * 0.13 * (1 - 0.4 * heat), EYE.ry * 0.95)
    pen.globalAlpha = 1
  }

  return function paint(world: World) {
    const { state: s } = world
    const { act, pose, bury, mound } = world.look()
    const { t } = s
    ;[ox, oy] = world.shake()
    drawBack(pen, cavern, res, s.dist, [ox, oy])
    const rumble = world.rumble()
    const air: Air = { t, dist: s.dist, rumble, startled: t - s.startled, open: s.open }
    const mood: Mood = { t, act, life: 1 - (s.dead === null ? 0 : smooth(FALL.head, FALL.vault + 1.2, t - s.dead)), awake: s.woke }
    place(SCENE)
    behind(pen, air)

    const chunk = (c: Chunk) => {
      const down = c.rest === null ? 0 : smooth(0, 0.16, t - c.rest)
      const angle = c.angle + (c.lie - c.angle) * down
      const flat = 1 - (1 - c.flat) * down
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
      if (c.rest !== null || c.y > c.ground - 90) {
        place(SCENE)
        pen.globalAlpha = 0.5 * (c.rest === null ? 0.5 : 1)
        pen.drawImage(SHADE, c.x - 46, c.ground - 4, 92, 16)
        pen.globalAlpha = 1
      }
      for (const { piece, shard, layer, matrix: [a, b, d, e, x, y] } of c.parts) {
        const spun = (u: number, v: number): [number, number] => [cos * u - sin * v, (sin * u + cos * v) * flat]
        const [px, py] = spun(x - c.cx, y - c.cy)
        place([...spun(a, b), ...spun(d, e), px + c.x, py + c.y])
        put(layer ? cavern[layer] : shard ? sprites.shards[shard] : sprites.whole[piece!])
      }
    }
    place(SCENE)
    sprites.breach(pen, s.open, s.dist, t)
    for (const { x, at } of s.gaps) sprites.hole(pen, x - s.dist, 0.85 * smooth(0, 0.35, t - at), t)
    // As estalactites tremem com os abalos; a que vai cair, sozinha.
    SPIKES.forEach(({ kind, size, flip, ...spike }, i) => {
      const x = overhead(spike.x, s.dist)
      const falls = (s.spikes[i] ?? Infinity) - t
      if (falls <= 0 || (i < DOOMED && s.open > 0.3)) return
      const sway = 0.035 * Math.max(rumble, falls < 1 ? 0.8 : 0) * Math.sin(58 * t + i * 2.1)
      place([size * flip, sway, -sway, size, x, -ROOT * size])
      put(cavern[`spike-${kind}`])
    })
    s.chunks.filter((c) => c.far).forEach(chunk)

    // ---- sombra e corpo ----
    const buried = bury > 1
    if (buried) {
      pen.save()
      place(SCENE)
      pen.beginPath()
      pen.rect(-20, -40, WIDTH + 40, 40 + 654 + 22 * (1 - bury / DEPTH))
      pen.clip()
    }
    place(SCENE)
    const ground = 1 - clamp(bury / 60)
    pen.globalAlpha = 0.8 * ground
    pen.drawImage(SHADE, 60, 616, 760, 66)
    pen.globalAlpha = 0.45 * ground
    pen.drawImage(SHADE, 20, 618, 260, 34)
    for (const limb of LIMBS) {
      const f = pose.feet[limb]
      const w = (limb.startsWith('fore') ? 210 : 176) * (limb.endsWith('N') ? 1 : 0.92)
      pen.globalAlpha = (0.95 - 0.6 * clamp(-f.y / 40)) * ground
      pen.drawImage(SHADE, f.at[0] - w * 0.36 + f.y * 0.4, f.at[1] - 15, w, 30)
    }
    pen.globalAlpha = 1
    const gone = (key: string) => (s.broken.get(key) ?? Infinity) <= t
    const growth = (key: string) => smooth(0, 0.7, t - (s.mended.get(key) ?? -Infinity))
    const core = (name: Limb | 'trunk') => {
      place(SCENE, bury)
      flesh(pose.cores[name], INNER[name])
    }
    const ahead = [
      ...(act.rump > 20 ? [hind] : []),
      ...((act.hoof !== null && pose.feet.foreN.y < -2) || act.chest[1] > 24 ? [fore] : []),
      ...(act.head < -45 ? [head] : []),
    ]
    const held = ahead.flatMap(({ hold }) => hold)
    pieces.forEach((_, i) => {
      ahead.filter(({ at }) => at === i).forEach(({ hold }) => hold.forEach(piece))
      if (held.includes(i)) return
      piece(i)
    })
    function piece(i: number) {
      const { key, at } = pieces[i]
      const limb = cores.get(i)
      if (limb) core(limb)
      if (i === mouth) {
        place(SCENE, bury)
        cavity(pose.skull, pose.jaw)
      }
      const matrix = pose.matrices[i]
      place(matrix, bury)
      const bare = sprites.bare[i]
      /** Na cura, a placa e o pedaço quebrado crescem de volta, da raiz para fora. */
      const grow = (figure: Sprite, name: string, [x, y]: readonly number[]) => {
        const size = growth(name)
        pen.translate(x, y)
        pen.scale(size, size)
        pen.translate(-x, -y)
        put(figure)
        place(matrix, bury)
      }
      const growing = cuts[i].filter((name) => growth(name) < 1)
      const stump = cuts[i].filter((name) => gone(name) || growing.includes(name)).pop()
      if (stump) {
        put(sprites.stumps[stump])
        growing.forEach((name) => grow(sprites.shards[name], name, FRACTURES[name].line[2]))
        return
      }
      const whole = !gone(key)
      if (bare && (!whole || growth(key) < 1)) put(bare)
      if (!whole) return
      grow(sprites.whole[i], key, at)
      alive(pen, key, mood)
    }
    eye(pose.skull, bury, t, Math.max(act.fury, clamp(act.jaw / 24)), mood.life)
    place(pose.skull, bury)
    lids(pen, mood)
    if (buried) pen.restore()

    // ---- pedras, monte e o que voa ----
    if (mound > 0) {
      place(SCENE)
      pen.globalAlpha = mound
      put(cavern.mound)
      pen.globalAlpha = 1
    }
    s.chunks.filter((c) => !c.far).sort((a, b) => a.ground - b.ground).forEach(chunk)
    place(SCENE)
    for (const p of s.pebbles) {
      pen.fillStyle = p.blood ? '#6d1711' : '#3c3a30'
      pen.fillRect(p.x, p.y, p.r * (p.blood ? 1 : 1.6), p.r)
    }
    for (const p of s.puffs) {
      const k = p.age / p.life
      const r = p.r * (1 + 1.9 * k)
      pen.globalAlpha = clamp((1 - k) * Math.min(1, p.age * 9) * p.thick)
      pen.drawImage(DUST, p.x - r, p.y - r * 0.62, r * 2, r * 1.24)
    }
    pen.globalAlpha = 1
    before(pen, air)
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.drawImage(cavern.fore.image, 0, 0)
  }
}
export type Painter = ReturnType<typeof createPainter>
