import type { Pt } from '../../battle/art'
import { brush, swell } from '../face/pen'
import { Hairline } from '../hair/Hairline'
import type { Hair } from '../hair/brushes'
import { Locks } from '../hair/Locks'
import { strandsOf, type Mass, type Tones } from '../hair/mass'

/*
 * Cabelo da mulher das neves, no espaço do rosto: liso e muito longo, repartido, com o brilho frio do luar. A cauda corre no
 * vento; a mecha do ombro e a de lá só respiram com a mesma rajada.
 */
const TONES: Tones = { deep: '#05070D', dark: '#0E131E', body: '#161D2C', light: '#1F293D', strand: '#53688F', lit: '#9DB6DE', core: '#EDF5FF' }
const PART: [Pt, Pt] = [[98, 59], [128, 17]]
const NEAR_CAP: Mass = {
  a: [PART[0], [117, 58], [135, 66], [149, 82], [157, 102], [162, 126], [166, 150], [173, 178], [181, 210]],
  b: [PART[1], [158, 20], [185, 37], [203, 64], [210, 96], [212, 130], [211, 166], [212, 204], [216, 236]],
  n: 12, seed: 3, ragged: 0.14, taper: 0.3, rings: [[0.36, 0.13, 1], [0.72, 0.08, 0.15]], shade: 0.7,
}
const FAR_CAP: Mass = {
  a: [PART[0], [84, 62], [71, 71], [63, 85], [58, 102], [55, 124], [53, 148], [51, 176]],
  b: [PART[1], [104, 18], [79, 27], [59, 45], [47, 70], [41, 98], [36, 130], [32, 166]],
  n: 8, seed: 9, ragged: 0.16, taper: 0.3, rings: [[0.42, 0.13, 0.9]], turn: 'none',
}
const FAR_LOCK: Mass = {
  a: [[62, 92], [55, 136], [53, 190], [51, 250], [46, 320], [41, 400]],
  b: [[48, 94], [36, 138], [29, 190], [23, 250], [15, 320], [7, 388]],
  n: 6, seed: 21, ragged: 0.3, taper: 0.4, rings: [[0.52, 0.12, 0.45]], turn: 'both', shade: 0.4,
}
const TAIL: Mass = {
  a: [[112, 60], [140, 150], [166, 240], [184, 340], [200, 430], [242, 520], [330, 600], [450, 668]],
  b: [[196, 60], [213, 110], [227, 180], [246, 260], [262, 340], [284, 418], [338, 488], [430, 548], [560, 602]],
  n: 17, seed: 33, ragged: 0.14, taper: 0.2, rings: [[0.3, 0.1, 0.5], [0.66, 0.12, 0.35]], turn: 'both', shade: 0.6, sway: 1, fine: 0.8,
}
const SHOULDER: Mass = {
  a: [[161, 120], [168, 172], [178, 224], [196, 272], [224, 314]],
  b: [[176, 116], [193, 172], [209, 220], [230, 264], [262, 300]],
  n: 5, seed: 41, ragged: 0.34, taper: 0.45, rings: [[0.4, 0.13, 0.6]],
}
/** Mecha que se solta sobre o rosto quando a cabeça pende. */
const STRAY: Mass = {
  a: [[104, 20], [99, 78], [105, 122], [104, 160], [97, 192], [92, 218]],
  b: [[112, 20], [109, 80], [114, 122], [113, 158], [105, 190], [98, 214]],
  n: 4, seed: 57, ragged: 0.42, taper: 0.55, rings: [[0.36, 0.14, 0.9]], turn: 'none',
}
const cap = [FAR_CAP, NEAR_CAP].map((mass) => strandsOf(mass, TONES))
export const YUKI_HAIR = {
  tail: { box: [90, 40, 620, 800], ...strandsOf(TAIL, TONES, { lift: 0.62, ripple: 0.22, from: 0.12, waves: 1.05, spread: 0.36 }) },
  far: { box: [-60, 70, 160, 380], ...strandsOf(FAR_LOCK, TONES, { lift: 0.16, ripple: 0.1, from: 0.05, waves: 0.4, spread: 0.4 }) },
  shoulder: { box: [130, 100, 220, 290], ...strandsOf(SHOULDER, TONES, { lift: 0.34, ripple: 0.05, from: 0.12, waves: 0.3, spread: 0.4 }) },
  stray: { box: [40, 10, 130, 250], ...strandsOf(STRAY, TONES, { lift: 0.08, ripple: 0.05, from: 0.3, waves: 0.5, spread: 0.5 }) },
  cap: { box: [20, 10, 205, 235], still: true, pose: () => {}, draw: (ctx) => cap.forEach((half) => half.draw(ctx)) },
} satisfies Record<string, Hair>

const EDGE: Pt[] = [[57, 104], [62, 86], [71, 72], [84, 63], [98, 60], [117, 59], [135, 67], [149, 83], [157, 103], [162, 127]]
const ROOTS = brush([[99, 55], [106, 44], [117, 30], [130, 17]], (t) => 7 - 3 * t)
const SCALP = brush([[98.4, 58.6], [102, 52], [106.6, 44], [111.6, 37]], swell(1.2, 0.25))

/** Atrás da cabeça e do corpo. */
export const BackHair = () => <g><Locks id="tail" hair={YUKI_HAIR.tail} /><Locks id="far" hair={YUKI_HAIR.far} /></g>
/** Por cima do rosto; flesh é a sombra que a raiz deita na pele, e loose, a mecha caída sobre ele. */
export const FrontHair = ({ flesh, scalp, loose }: { flesh: string; scalp: string; loose: boolean }) => (
  <g>
    <Hairline p={EDGE} hair={TONES.body} skin={flesh} seed={5} />
    <Locks id="shoulder" hair={YUKI_HAIR.shoulder} />
    {loose && <Locks id="stray" hair={YUKI_HAIR.stray} />}
    <Locks id="cap" hair={YUKI_HAIR.cap} />
    <path d={ROOTS} fill={TONES.deep} opacity={0.34} />
    <path d={SCALP} fill={scalp} opacity={0.3} />
  </g>
)
