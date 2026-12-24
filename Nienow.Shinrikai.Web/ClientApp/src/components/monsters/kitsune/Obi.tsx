import { useDef, type Pt } from '../../battle/art'
import { ruff } from './fur'
import { pleat } from '../parts/sleeve'
import { FOLD, GOLD } from './silk'

const SASH = 'M334 182C348 188 376 188 390 180L391 194C376 200 349 200 335 196Z'
// Lenço de shibori (obi-age) que aparece por cima da faixa, e o cordão trançado (obi-jime) no meio dela, com o nó.
const SCARF = 'M333.6 183.4C334.6 180 337 179.4 340 180.6C354 185.4 372 185 384.4 179.6C387.4 178.2 390.4 178.6 390.6 181.4C376 189 348 189 333.6 183.4Z'
const SCARF_CRIMPS = 'M338 180.8L337.4 184.4M343 182.4L342.6 186M348.4 183.4L348.2 187M354 184L354 187.6M360 184.2L360.2 187.8M366 184L366.4 187.4M372 183.2L372.6 186.6M377.6 182L378.4 185.4M383 180.2L384 183.6'
const CORD = 'M334.8 189.6C350 194.4 376 194.4 390.4 187.6'
const CORD_KNOT = 'M350.4 189.4C352 187.4 356 187.6 357 190C358 192.6 355.6 195 353 194.6C350.4 194.4 349 191.4 350.4 189.4Z'
const CORD_TAILS = 'M352.4 194C351 198 349.8 202 350.4 206.4M355 194.2C355.6 198 357 201.6 356.4 205.4'
// Laço do lado de lá (bunko), com as duas asas, o miolo e as pontas pendendo com franja.
const WING_UP = 'M387 184C392 175 402 171.6 407 176C410.6 180 407 187.6 398 189.4C393.6 190 389 188.6 387 184Z'
const WING_LOW = 'M388 188.6C397 189 406.4 194.6 405.6 201C404 206.6 396.6 206 392.4 201C389.4 197.4 387.6 192.4 388 188.6Z'
const HEART = 'M384.6 182.4C388 180.6 391.4 181.8 392.4 185.2C393.2 188.8 391.4 192 388 192.6C385.4 192.8 383.8 190.6 383.8 187.6Z'
const TAIL_FRONT = 'M389 191C391.4 205 393 219 391 234L399.6 234.6C401 219 398.6 203 393 190Z'
const TAIL_BACK = 'M391.6 190.6C396.4 203 400.6 214 401.4 228L408.6 227C407.4 213 401.6 200 395.4 189.6Z'
const fringeOf = (a: Pt, b: Pt, seed: number) => ruff([a, [a[0] + (b[0] - a[0]) / 3, a[1]], [b[0] - (b[0] - a[0]) / 3, b[1]], b], 15, () => 88, () => 6, seed, 0.3).fill
const FRINGES = [fringeOf([391.2, 234], [399.4, 234.6], 5601), fringeOf([401.6, 228], [408.4, 227], 5621)]
const WING_FOLDS = pleat([389, 184.6], [404, 177], 0.6, 3, 1) + pleat([389.6, 187], [406, 183.4], 0.5, 2.4, 1) + pleat([389, 190], [402, 203], 0.6, 3, 2) + pleat([390.4, 190.6], [405, 197], 0.5, 2.2, 2)

export function ObiDefs() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('nogi-sash')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E86A4E" />
        <stop offset=".5" stopColor="#C8402A" />
        <stop offset="1" stopColor="#7E2216" />
      </linearGradient>
      <linearGradient id={def.id('nogi-obi-round')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3E0E08" stopOpacity={0.5} />
        <stop offset=".3" stopColor="#FFFFFF" stopOpacity={0.14} />
        <stop offset=".7" stopColor="#FFFFFF" stopOpacity={0.06} />
        <stop offset="1" stopColor="#3E0E08" stopOpacity={0.5} />
      </linearGradient>
      {/* Brocado de sete tesouros (shippō) em fio de ouro. kept: o mapa do corpo realista não mexe no ladrilho. */}
      <pattern id={def.id('nogi-brocade')} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-4)">
        <g className="kept" fill="none" stroke={GOLD} strokeWidth={0.42}>
          <path d="M0 0A3 3 0 0 1 3 3A3 3 0 0 1 0 6A3 3 0 0 1 -3 3A3 3 0 0 1 0 0ZM6 0A3 3 0 0 1 9 3A3 3 0 0 1 6 6A3 3 0 0 1 3 3A3 3 0 0 1 6 0ZM3 -3A3 3 0 0 1 6 0A3 3 0 0 1 3 3A3 3 0 0 1 0 0A3 3 0 0 1 3 -3ZM3 3A3 3 0 0 1 6 6A3 3 0 0 1 3 9A3 3 0 0 1 0 6A3 3 0 0 1 3 3Z" />
          <circle cx="3" cy="3" r="0.5" fill={GOLD} stroke="none" />
          <circle r="0.5" fill={GOLD} stroke="none" />
        </g>
      </pattern>
    </>
  )
}

// Uma peça do laço no mesmo brocado da faixa; dim a escurece quando ela fica atrás.
function Cloth({ d, dim = 0 }: { d: string; dim?: number }) {
  const def = useDef()
  return (
    <>
      <path d={d} fill={def.url('nogi-sash')} stroke="#5E1A10" strokeWidth={0.6} />
      <path d={d} fill={def.url('nogi-brocade')} opacity={0.8} />
      {dim > 0 && <path d={d} fill="#3E0E08" opacity={dim} />}
    </>
  )
}

/** Faixa de brocado com o lenço, o cordão trançado e o laço do lado de lá, que balança as pontas. */
export function Obi() {
  const def = useDef()
  return (
    <g>
      <g className="nogitsune-obi-tails">
        <path d={FRINGES[1]} fill="#A8321E" />
        <Cloth d={TAIL_BACK} dim={0.34} />
        <path d={FRINGES[0]} fill="#D8583C" />
        <Cloth d={TAIL_FRONT} />
        <path d="M391.4 192C394.4 206 396 220 394.6 233.6" fill="none" stroke="#5E1A10" strokeWidth={0.8} opacity={0.4} />
        <path d="M397 200C399.4 211 400 222 399.2 233.6" fill="none" stroke="#FFB49A" strokeWidth={0.5} opacity={0.6} />
      </g>
      <Cloth d={WING_LOW} dim={0.12} />
      <Cloth d={WING_UP} />
      <path d={WING_FOLDS} fill="#4A120A" opacity={0.34} />
      <path d="M390 180C395 175.4 401 173.6 405.4 176.4" fill="none" stroke="#FFC4AC" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
      <Cloth d={SASH} />
      <path d={SASH} fill={def.url('nogi-obi-round')} />
      <path d="M335 195C349 199 376 199 390.8 193" fill="none" stroke="#5E1A10" strokeWidth={1.2} opacity={0.4} />
      <path d={SCARF} fill="#F4F1F6" stroke={FOLD} strokeWidth={0.4} strokeOpacity={0.6} />
      <path d={SCARF_CRIMPS} stroke={FOLD} strokeWidth={0.5} strokeLinecap="round" opacity={0.5} />
      <path d={SCARF_CRIMPS} stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" transform="translate(1 0)" />
      <path d={CORD} fill="none" stroke="#2C3E70" strokeWidth={2} strokeLinecap="round" />
      <path d={CORD} fill="none" stroke="#F4F1F6" strokeWidth={1.4} strokeDasharray="1.5 1.3" />
      <path d={CORD} fill="none" stroke={GOLD} strokeWidth={0.4} strokeDasharray="0.8 2" transform="translate(0 -.4)" />
      <path d={CORD_TAILS} fill="none" stroke="#2C3E70" strokeWidth={1.4} strokeLinecap="round" />
      <path d={CORD_TAILS} fill="none" stroke="#F4F1F6" strokeWidth={0.9} strokeDasharray="1.2 1.1" />
      <path d="M349.2 206.2L348.6 211.6M350.4 206.6L350.4 212M351.4 206.2L352 211.4M355.4 205.2L354.8 210.4M356.4 205.6L356.6 211M357.4 205.2L358.2 210.2" stroke="#F4F1F6" strokeWidth={0.6} strokeLinecap="round" />
      <path d={CORD_KNOT} fill="#F4F1F6" stroke="#2C3E70" strokeWidth={0.5} />
      <path d="M351 191.6C353 190 355.4 190.2 356.6 191.8M352.6 188.4C352 190.4 352.4 192.6 353.6 194.2" fill="none" stroke="#2C3E70" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
      <Cloth d={HEART} />
      <path d="M385.4 184C388 182.8 390.6 183.8 391.2 186.4" fill="none" stroke="#FFC4AC" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
    </g>
  )
}
