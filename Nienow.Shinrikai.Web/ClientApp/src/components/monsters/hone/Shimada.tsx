import { blob, noise, num, pt, useDef, type Pt } from '../../battle/art'
import { FACE_FIT, tonesOf } from '../face/features'
import { brush, closed, swell } from '../face/pen'
import { Locks } from '../hair/Locks'
import type { FacePalette } from '../parts/Face'
import { HONE_HAIR } from './hair'
import { PEONY_PIN } from './look'
import { Peony } from './Peony'

/*
 * O penteado e os seus enfeites, no espaço da cabeça: o tegara de crepe vermelho de pontinhos brancos (kanoko) na base do coque, o pente de
 * casco de tartaruga (kushi), o grampo comprido que atravessa o coque (kōgai), o de coral (tama) e o kanzashi de peônia de seda com as
 * tiras de prata (bira). O volume do cabelo está em hair.ts.
 */
const HAIR_INK = '#07090F'
const CREPE = ['#9E1E2C', '#5E0E1A']
const SOIL = '#5A4632'
const CLODS: [number, number, number][] = [[372, 55.6, 1.3], [375.4, 57.8, 0.8], [368.6, 54.8, 0.6], [379, 66, 1], [380.6, 69, 0.6]]
const TEGARA = 'M371.5 40.4C374.8 39.8 378.4 39.8 380.8 40.5L381.6 56.9C378.4 57.3 374.8 57.3 372 56.9Z'
const KANOKO: Pt[] = Array.from({ length: 10 }, (_, i): Pt => [374 + (i % 2) * 4 + (Math.floor(i / 2) % 2) * 0.9, 42.6 + Math.floor(i / 2) * 3.1])
const KUSHI = 'M344 55C346 48.8 352 44.9 359 44.9C362 44.9 364 45.9 364.6 47.8L362 53.5C356 53.2 350 53.8 344 55Z'
const KUSHI_TEETH = 'M347 54L346.4 55.9M350 53.5L349.6 55.5M353 53.2L352.8 55.2M356 53V55M359 53L359.2 55'
const KUSHI_SPOTS: [number, number, number][] = [[350, 49.8, 1.4], [355, 47.8, 1], [359.6, 48.4, 1.2], [347, 52.7, 0.8]]
const KOGAI: [Pt, Pt] = [[344, 43.9], [403.6, 49.8]]
const BIRA = Array.from({ length: 7 }, (_, k) => ({ x: PEONY_PIN[0] - 3 + k, len: 9 + 3.4 * noise(k + 61) }))

const Strands = ({ id }: { id: string }) => <Locks id={id} hair={HONE_HAIR[id]} />

/** Orelha de cá, que a asa cobre pela metade. */
function Ear({ palette }: { palette: FacePalette }) {
  const def = useDef()
  const { skin } = palette
  const { shadow, deep: ink } = tonesOf(palette)
  const id = `hone-ear-${skin.slice(1)}`
  return (
    <g>
      <linearGradient id={def.id(id)} gradientUnits="userSpaceOnUse" x1="162.2" y1="128" x2="169" y2="126">
        <stop offset="0" stopColor={skin} stopOpacity={0} />
        <stop offset="1" stopColor={skin} />
      </linearGradient>
      <path d={closed([[162.6, 116], [171.6, 108], [179.2, 112], [180.6, 122], [177.2, 132], [174, 139], [172, 146], [167, 149], [163, 145], [161.6, 134]])} fill={def.url(id)} />
      <path d={brush([[172.6, 109], [179.2, 112.6], [180.2, 122], [176.8, 132], [173.6, 139], [171.6, 146], [167, 148.8], [163.6, 146.6]], swell(1.1))} fill={ink} opacity={0.55} />
      <path d={closed([[167.6, 118], [173.6, 113], [177, 119], [174.2, 128], [170.2, 137], [166.6, 137.6], [167, 128]])} fill={shadow} opacity={0.5} />
      <path d={closed([[169, 122], [173, 119], [173.2, 126], [169.6, 134.4], [167.4, 134], [168, 128]])} fill={ink} opacity={0.3} />
      <path d={brush([[164.4, 127], [167.4, 130.4], [166.2, 135]], swell(1.3))} fill={ink} opacity={0.45} />
    </g>
  )
}

/** Tama-kanzashi: o grampo de casco de tartaruga com a conta de coral na ponta, cravado na frente do coque, ao lado do pente. */
function Tama() {
  return (
    <g>
      <path d="M353 53.2L344.6 41.3" stroke="#6A3A18" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M352.6 52.7L345 41.9" stroke="#E0A860" strokeWidth={0.25} opacity={0.6} />
      <path d="M345.6 42.7L344.2 43.3L344.6 41.9Z" fill="#D4A84A" />
      <circle cx="343.6" cy="40.4" r="2.6" fill="#D8343E" stroke="#7A0E1A" strokeWidth={0.3} />
      <path d="M342 39.4C342.6 38.4 343.8 38 344.8 38.4" fill="none" stroke="#F49A9A" strokeWidth={0.4} />
      <circle cx="342.8" cy="39.4" r="0.6" fill="#FFFFFF" opacity={0.7} />
    </g>
  )
}

/** Fios que afundam os dentes do pente no topete. */
const OVER = ([[[64, 39], [84, 32.6], [106, 31], [128, 33]], [[70, 42], [92, 34.4], [114, 33], [136, 35]], [[60, 43], [76, 36], [98, 32.6], [118, 32]]] as Pt[][]).map((p) => brush(p, swell(2.6))).join('')
const OVER_LIT = brush([[66, 38.4], [88, 31.6], [110, 30.4], [130, 32.4]], swell(0.7))

type Props = { s: number; lure: boolean }
/** O que fica atrás do corpo: a asa de lá e o bojo da nuca, que a 75% escorre pelas costas. */
export function HairBehind({ s, lure }: Props) {
  const dead = lure ? '' : 'dead-'
  return (
    <g transform={FACE_FIT}>
      {(lure || s < 2) && <Strands id={`${dead}temple`} />}
      <Strands id={lure || s < 1 ? `${dead}nape` : 'back'} />
    </g>
  )
}

/**
 * Por cima do rosto. A 87,5% o kanzashi de peônia já caiu; a 75% o coque tomba de lado, com o tegara frouxo; a 50% caem o pente e o kōgai, e o
 * cabelo pende solto dos dois lados.
 */
export function Shimada({ s, lure, skin, censored }: Props & { skin: FacePalette; censored: boolean }) {
  const dead = lure ? '' : 'dead-'
  const [tied, combed] = [lure || s < 1, lure || s < 2]
  const tegara = (
    <g>
      <path d={TEGARA} fill={CREPE[0]} stroke={CREPE[1]} strokeWidth={0.4} />
      {KANOKO.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.55" fill="#F6E8E0" opacity={tied ? 0.85 : 0.4} />)}
    </g>
  )
  return (
    <g>
      {tied && <g transform={FACE_FIT}><Ear palette={skin} /></g>}
      {combed && (
        <g transform={tied ? undefined : 'translate(3 9) rotate(34 380 57)'}>
          <g transform={FACE_FIT}><Strands id={`${dead}bun`} /></g>
          {!tied && tegara}
        </g>
      )}
      <g transform={FACE_FIT}>
        {!tied && <Strands id="near" />}
        {!combed && <Strands id="far" />}
        <Strands id={combed ? `${dead}brow` : s < 3 ? 'cap' : 'bald'} />
      </g>
      {tied && tegara}
      {combed && (
        <g>
          <path d={KUSHI} fill="#8A4A1E" stroke="#3A1C08" strokeWidth={0.5} />
          {KUSHI_SPOTS.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#3E1C08" opacity={0.7} />)}
          <path d={KUSHI_TEETH} stroke="#4A2410" strokeWidth={0.6} strokeLinecap="round" />
          <path d="M346 53C350 49.8 355 47.8 360 47.5" fill="none" stroke="#F0B070" strokeWidth={0.6} opacity={0.6} />
          <path d={`M${pt(KOGAI[0])}L${pt(KOGAI[1])}`} stroke="#6A3A18" strokeWidth={1.6} strokeLinecap="round" />
          <path d={`M${pt(KOGAI[0])}L${pt(KOGAI[1])}`} stroke="#E0A860" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} transform="translate(0 -.5)" />
          {KOGAI.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="1.8" ry="1.3" fill="#6A3A18" stroke="#3A1C08" strokeWidth={0.3} />)}
          {tied && <Tama />}
          <g transform={FACE_FIT}>
            <path d={OVER} fill={HAIR_INK} />
            <path d={OVER_LIT} fill="#6F89BC" opacity={lure ? 0.5 : 0.25} />
          </g>
        </g>
      )}
      {lure && (
        <g>
          {/* A haste da peônia entra na asa. */}
          <path d="M384.2 54.3C386.4 55.6 389 57 391.6 58.8" fill="none" stroke="#6A3A18" strokeWidth={0.5} />
          <Peony at={PEONY_PIN} r={4.2} tint={0} />
          <g className="hone-bira">
            {BIRA.map(({ x, len }) => (
              <g key={x}>
                <path d={`M${x} ${PEONY_PIN[1] + 1.6}v${num(len)}`} stroke="#C8CCD4" strokeWidth={0.5} />
                <path d={`M${num(x - 0.8)} ${num(PEONY_PIN[1] + 1.6 + len)}h1.6l-.8 1.6Z`} fill="#E8ECF2" />
              </g>
            ))}
          </g>
        </g>
      )}
      {/* Terra da cova presa no cabelo desfeito. */}
      {!tied && CLODS.map(([x, y, r]) => <path key={x} d={blob([x, y], r, r * 0.6, 87 + x, 0.5)} fill={SOIL} opacity={censored ? 0.5 : 0.9} />)}
    </g>
  )
}
