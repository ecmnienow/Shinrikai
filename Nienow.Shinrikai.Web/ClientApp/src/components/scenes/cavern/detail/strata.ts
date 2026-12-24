import { noise } from '../../../battle/art'
import { fissure, stain, type Pen, type Pt } from '../brush'
import { glow, sheet } from '../sheet'
import { grain, once, sculpt, type Skin } from './relief'

/*
 * A parede do fundo, na camada far: o mar que virou pedra. Camadas de sedimento que a serra dobrou, nódulos de sílex numa delas,
 * veios de calcita e as amonitas que ficaram presas. A camada se repete espelhada: nas pontas, a dobra chega na horizontal, e a
 * emenda vira o alto ou o fundo de outra dobra.
 */
const dip = (x: number, y: number) => y + (52 + y * 0.06) * Math.cos((x / 1200) * Math.PI) - 16 * Math.sin((x / 1200) * Math.PI * 2) + 9 * (grain(x / 88, y / 30) - 0.5)

/** Cada camada: onde começa, a grossura, a cor que a distingue e a fundura da junta em cima dela. */
const BEDS: [y: number, thick: number, tint: string, joint: number][] = [
  [64, 66, 'rgba(96,116,108,.10)', 3], [130, 30, 'rgba(8,16,18,.30)', 1.6], [160, 92, 'rgba(104,118,104,.08)', 4], [252, 24, 'rgba(8,16,18,.30)', 1.8], [276, 80, 'rgba(112,120,100,.10)', 3.4],
  [356, 36, 'rgba(8,16,18,.32)', 2], [392, 104, 'rgba(96,114,106,.08)', 4.2], [496, 30, 'rgba(8,16,18,.26)', 1.8], [526, 90, 'rgba(92,110,102,.07)', 3],
]
/** Nódulos de sílex, enfileirados numa camada só, como nascem. */
const FLINT: [x: number, rx: number, ry: number][] = [[238, 13, 4.6], [291, 7, 3], [337, 16, 5], [874, 9, 3.6], [921, 17, 5], [986, 7, 3.2], [1049, 14, 4.8]]
/** Veios de calcita: de onde a onde e a largura. */
const VEINS: [from: Pt, to: Pt, width: number][] = [[[226, 60], [326, 392], 3], [[892, 70], [958, 430], 3], [[1108, 96], [1062, 420], 1.8]]
/** Por onde a água sai da junta e escurece a pedra abaixo dela. */
const SEEPS: [x: number, y: number, wide: number, long: number][] = [[236, 160, 26, 130], [318, 392, 34, 110], [450, 276, 30, 150], [900, 160, 32, 200], [1076, 276, 36, 170], [1150, 392, 28, 130]]

function beds(pen: Pen) {
  // O lado da câmara acesa recebe a luz morna; o outro, o reflexo frio.
  const lip = pen.createLinearGradient(0, 0, 1200, 0)
  lip.addColorStop(0, 'rgba(198,164,104,.34)')
  lip.addColorStop(0.32, 'rgba(142,142,112,.24)')
  lip.addColorStop(0.55, 'rgba(84,110,106,.14)')
  lip.addColorStop(1, 'rgba(98,130,126,.20)')
  for (const [n, [y, thick, tint, joint]] of BEDS.entries()) {
    pen.fillStyle = tint
    pen.beginPath()
    for (let x = 0; x <= 1200; x += 24) pen.lineTo(x, dip(x, y))
    for (let x = 1200; x >= 0; x -= 24) pen.lineTo(x, dip(x, y + thick))
    pen.fill()
    // A junta abre e fecha: trechos de comprimento desigual, nunca um risco de ponta a ponta.
    for (let x = -60 + 130 * noise(n); x < 1210;) {
      const long = 34 + 128 * noise(x + n * 3)
      const width = joint * (0.4 + 0.9 * noise(x))
      const cleft = (down: number, half: number) => {
        const [roof, bed]: Pt[][] = [[], []]
        for (let i = 0; i <= 8; i++) {
          const [a, open] = [x + (long * i) / 8, half * Math.sin((i / 8) * Math.PI)]
          const b = dip(a, y) + down + 3 * (noise(i + x) - 0.5)
          roof.push([a, b - open])
          bed.unshift([a, b + open * (0.5 + 0.9 * noise(i * 3 + x))])
        }
        pen.beginPath()
        for (const p of [...roof, ...bed]) pen.lineTo(...p)
        pen.fill()
      }
      pen.fillStyle = lip
      cleft(width * 1.1, width * 0.8)
      pen.fillStyle = 'rgba(4,9,10,.66)'
      cleft(0, width * 0.66)
      x += long + 30 + 150 * noise(x * 3)
    }
  }
}
function flints(pen: Pen) {
  for (const [x, rx, ry] of FLINT) {
    const at: Pt = [x, dip(x, 310)]
    stain(pen, [at[0] + 0.4, at[1] + 1.4], rx, ry, x, 'rgba(140,146,122,.22)', 6, 0.5)
    stain(pen, at, rx, ry, x, 'rgba(7,13,14,.78)', 6, 0.5)
  }
}
function veins(pen: Pen) {
  for (const [[x0, y0], [x1, y1], width] of VEINS) {
    const path = Array.from({ length: 11 }, (_, i): Pt => [x0 + ((x1 - x0) * i) / 10 + 12 * (noise(i + x0) - 0.5), y0 + ((y1 - y0) * i) / 10])
    pen.fillStyle = 'rgba(158,168,146,.24)'
    pen.fill(fissure(path, width))
    const [bx, by] = path[4]
    pen.fill(fissure([[bx, by], [bx + 15, by + 16], [bx + 20, by + 44], [bx + 32, by + 66]], width * 0.7))
  }
}
/** Mancha molhada, larga na junta e rala embaixo, com o fio que ainda corre no meio dela. */
function seeps(pen: Pen) {
  for (const [x, y, wide, long] of SEEPS) {
    const top = dip(x, y)
    const wet = pen.createLinearGradient(0, top, 0, top + long)
    wet.addColorStop(0, 'rgba(4,10,11,.46)')
    wet.addColorStop(1, 'rgba(4,10,11,0)')
    pen.fillStyle = wet
    pen.beginPath()
    for (let i = 0; i <= 10; i++) pen.lineTo(x + (i / 5 - 1) * wide * 0.5, top + (i % 10 === 0 ? 0 : long * (0.35 + 0.65 * noise(i * 3 + x))))
    pen.fill()
    pen.fillStyle = 'rgba(126,168,162,.17)'
    pen.fill(fissure([[x + 1, top], [x + 3, top + long * 0.2], [x + 2, top + long * 0.7]], 2.6))
  }
}

const WARM: Skin = { ramp: ['#0c1110', '#181d19', '#272921', '#38372a', '#4b4634', '#5f5640'], wet: 0.06, rough: 0.16 }
const COLD: Skin = { ramp: ['#0a1112', '#121b1b', '#1b2625', '#263230', '#33413d', '#42514b'], wet: 0.08, rough: 0.16 }
/** Amonitas: centro, raio, giro, costelas por volta e a pele. A pedra ainda cobre um pedaço de cada uma. Longe da ponta direita, onde a gêmea
    espelhada apareceria ao lado. */
const AMMONITES: { x: number; y: number; r: number; turn: number; ribs: number; skin: Skin }[] = [
  { x: 416, y: 330, r: 54, turn: 0.4, ribs: 31, skin: WARM },
  { x: 872, y: 262, r: 33, turn: 2.2, ribs: 27, skin: COLD },
]
const LAP = Math.PI * 2
/** Quanto a espiral cresce a cada radiano. */
const GROWTH = 0.104
/** O vão em volta da concha, onde a rocha soltou. */
const HOLLOW = glow(64, [[0, 'rgba(3,7,8,.9)'], [0.6, 'rgba(3,7,8,.62)'], [1, 'rgba(3,7,8,0)']])
/** O tubo é redondo, enrola em volta de si, e as costelas o cruzam, arqueadas para a frente. */
const fossils = AMMONITES.map(({ x, y, r, turn, ribs, skin }) => once(() => sculpt([Math.floor(x - r * 1.1), Math.floor(y - r * 1.1), Math.ceil(r * 2.2), Math.ceil(r * 2.2)], skin, ({ field }) => field((px, py) => {
  const [u, v] = [(px - x) / r, (py - y) / (r * 0.9)]
  const d = Math.hypot(u, v) * Math.exp(GROWTH * LAP)
  if (d < 0.03) return 8
  const angle = Math.atan2(v, u) - turn
  const lap = Math.log(d) / GROWTH / LAP - angle / LAP
  const whorl = Math.floor(lap)
  const across = lap - whorl
  const wound = whorl * LAP + angle
  // A última volta acaba na boca; e a pedra avança, irregular, sobre a borda de baixo.
  if (wound > -0.5 || v * 0.8 + u * 0.35 > 0.6 + 0.24 * grain(px / 7, py / 7)) return 0
  const tube = Math.sqrt(1 - (across * 2 - 1) ** 2)
  const rib = 0.5 + 0.5 * Math.sin((wound * ribs) / LAP * 2 - across * 2.4)
  return 2 + r * (0.1 + d * tube * (0.12 + 0.1 * rib))
}))))

/** Tudo numa folha à parte: some no meio, onde a caverna não tem fundo, e se cala na câmara acesa. */
export function strata(pen: Pen) {
  const { a: res } = pen.getTransform()
  const wall = sheet(1200 * res, 700 * res)
  wall.pen.scale(res, res)
  for (const paint of [beds, seeps, flints, veins]) paint(wall.pen)
  wall.pen.globalCompositeOperation = 'destination-in'
  const reach = wall.pen.createLinearGradient(0, 0, 1200, 0)
  for (const [x, k] of [[0, 0.8], [40, 0.55], [130, 0.3], [215, 0.8], [360, 0.9], [540, 0.22], [700, 0.1], [850, 0.45], [980, 1], [1200, 0.9]]) reach.addColorStop(x / 1200, `rgba(0,0,0,${k})`)
  wall.pen.fillStyle = reach
  wall.pen.fillRect(0, 0, 1200, 700)
  pen.drawImage(wall.image, 0, 0, 1200, 700)
  AMMONITES.forEach(({ x, y, r }, i) => {
    pen.drawImage(HOLLOW, x - r * 1.1, y - r * 0.95, r * 2.3, r * 2.2)
    const { image, box } = fossils[i]()
    pen.drawImage(image, ...box)
  })
}
