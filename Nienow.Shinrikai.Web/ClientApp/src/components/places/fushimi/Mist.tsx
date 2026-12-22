import { noise, num, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { FOOT } from './hill'
import { mass } from './leafage'
import { PALETTE, ridge, type Season } from './layout'

/**
 * Bruma do monte Inari; parada, porque divide o svg com a mata. Mist são os bancos deitados nas grotas, entre a mata e o
 * portão, com farrapos que sobem a encosta; Threads são os fiapos que passam por trás de umas árvores e pela frente de
 * outras.
 */
type Bank = { at: Pt; rx: number; ry: number }
const BANKS: Bank[] = [
  { at: [250, 292], rx: 190, ry: 12 }, { at: [660, 312], rx: 90, ry: 8 }, { at: [700, 214], rx: 90, ry: 8 },
  { at: [1010, 212], rx: 150, ry: 8 }, { at: [1130, 158], rx: 130, ry: 7 }, { at: [930, 262], rx: 180, ry: 9 },
]
const THICK = [0.42, 0.22, 0.34, 0.42]
const BODY = BANKS.map(({ at, rx, ry }, k) => mass(at, rx, ry, 9990 + k * 9, 11)).join('')
// Farrapo: fita que se solta do banco e sobe a grota, afinando.
const wisp = ([x, y]: Pt, w: number, k: number) => {
  const rise = 10 + noise(k) * 18
  return `M${num(x - w)} ${num(y)}Q${num(x - w * 0.3)} ${num(y - rise * 0.2)} ${num(x + w * 0.1)} ${num(y - rise * 0.6)}T${num(x + w)} ${num(y - rise)}Q${num(x + w * 0.4)} ${num(y - rise * 0.3)} ${num(x + w * 0.2)} ${num(y - rise * 0.2)}T${num(x - w)} ${num(y)}Z`
}
const WISPS = BANKS.flatMap(({ at: [x, y], rx, ry }, b) => Array.from({ length: 4 }, (_, k) =>
  wisp([x + (noise(b * 9 + k) - 0.5) * rx * 1.5, y - ry * noise(b * 7 + k)], rx * (0.16 + noise(b + k * 3) * 0.2), b * 11 + k))).join('')

// Fiapo que acompanha a encosta na altura t dela (0 na cumeada, 1 no pé), entre x e x + w: grosso no meio, em ondas.
const thread = (t: number, x: number, w: number, seed: number) => {
  const n = 7
  const spine = Array.from({ length: n }, (_, i): Pt => {
    const px = x + (w * i) / (n - 1)
    return [px, ridge(px) + t * (FOOT - ridge(px)) - 8 + (noise(seed + i) - 0.5) * 9]
  })
  const edge = (side: number) => spine.map(([px, py], i): Pt => [px, py + side * Math.sin((i / (n - 1)) * Math.PI) * (3 + noise(seed + i * 3) * 5)])
  const ring = [...edge(-1), ...edge(1).reverse()]
  return `M${num(ring[0][0])} ${num(ring[0][1])}${ring.slice(1).map(([px, py], i) => {
    const [qx, qy] = ring[i]
    return `Q${num(qx + (px - qx) * 0.3)} ${num(qy)} ${num((qx + px) / 2)} ${num((qy + py) / 2)}T${num(px)} ${num(py)}`
  }).join('')}Z`
}
const VEILS = [
  [[0.13, 640, 110], [0.16, 890, 130], [0.12, 1080, 130], [0.2, 190, 120]],
  [[0.3, 575, 130], [0.3, 960, 150], [0.27, 1120, 100], [0.4, 60, 170]],
  [[0.46, 600, 110], [0.42, 880, 150], [0.4, 1060, 150], [0.62, 150, 130]],
].map((veil, k) => veil.map(([t, x, w], i) => thread(t, x, w, 300 + k * 50 + i * 9)).join(''))
/** Fileira da mata (t) antes da qual cada véu de fiapos entra. */
export const VEIL_AT = [0.2, 0.38, 0.55]
export function Threads({ s, k }: { s: Season; k: number }) {
  const def = useDef()
  return (
    <g>
      <defs><filter id={def.id(`fi-mata-thread${k}`)} x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation={`${5 + k} ${2 + k * 0.4}`} /></filter></defs>
      <path d={VEILS[k]} fill={mix(PALETTE.air[s], PALETTE.light[s], 0.35)} opacity={num(THICK[s] * (1.5 - k * 0.15))} filter={def.url(`fi-mata-thread${k}`)} />
    </g>
  )
}

export function Mist({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <filter id={def.id('fi-mata-soft')} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="16 6" /></filter>
        <filter id={def.id('fi-mata-wisp')} x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="6 2.2" /></filter>
      </defs>
      <path d={BODY} fill={PALETTE.air[s]} opacity={THICK[s]} filter={def.url('fi-mata-soft')} />
      <path d={WISPS} fill={mix(PALETTE.air[s], PALETTE.light[s], 0.5)} opacity={num(THICK[s] * 0.8)} filter={def.url('fi-mata-wisp')} />
    </g>
  )
}
