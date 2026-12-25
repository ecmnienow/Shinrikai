import { useDef, type Pt } from '../../battle/art'
import type { Side } from '../body/clips'
import { join } from './fur'
import { pleat } from '../body/sleeve'
import { crest, flakes, FOLD, foxfire, GOLD, INDIGO, mist, RUNNER, SILK, susuki, VERMILION } from './silk'

type Painting = {
  grass: { stems: string; plumes: string }[]
  fires: ReturnType<typeof foxfire>
  mists: string
  gold: string
  foxes?: [number, number, number, boolean][]
}

// Cada peça do quimono com as dobras do caimento (sombra e o fio de luz da lua à direita delas) e a pintura da barra.
const SKIRT_PLEATS: [Pt, Pt, number, number, number][] = [
  [[348, 200], [338, 300], 1, 10, -3], [[357, 200], [362, 300], 1, 11, -2], [[366, 199], [386, 300], 1, 12, -3], [[375, 198], [410, 300], 1, 13, -6],
  [[383, 197], [432, 300], 1, 12, -10], [[389, 195], [454, 300], 1, 8, -14],
]
const FLAP_PLEATS: [Pt, Pt, number, number, number][] = [[[337, 200], [304, 300], 1, 5, 4], [[341, 204], [313, 300], 0.8, 3, 5]]
const drape = (list: [Pt, Pt, number, number, number][]) => ({
  shade: list.map(([a, b, w0, w1, bow]) => pleat(a, b, w0, w1, bow)).join(''),
  deep: list.map(([a, b, w0, w1, bow]) => pleat([a[0] + w0 * 0.2, a[1] + (b[1] - a[1]) * 0.3], b, w0 * 0.3, w1 * 0.36, bow * 0.7)).join(''),
  light: list.map(([a, b, w0, w1, bow]) => pleat([a[0] + w0 + 0.8, a[1] + 2], [b[0] + w1 + 0.8, b[1]], 0.4, w1 * 0.3, bow)).join(''),
})

const SKIRT_ART = {
  pleats: drape(SKIRT_PLEATS),
  paint: {
    grass: [susuki(352, 298, 7, 44, 5001), susuki(398, 299, 6, 34, 5021), susuki(446, 299, 6, 24, 5041)],
    fires: foxfire([[368, 262, 1.5], [420, 268, 1.3], [384, 282, 1], [404, 248, 0.9], [448, 290, 0.9], [352, 246, 0.8]]),
    mists: mist([[340, 288, 30], [376, 270, 26], [398, 290, 34], [426, 280, 22], [360, 254, 16]]),
    gold: flakes([336, 236, 452, 297], 44, 5061),
    foxes: [[344, 292, 0.9, false], [374, 293, 0.78, false], [404, 292.6, 0.84, false], [436, 293.4, 0.7, false]],
  } as Painting,
}
const FLAP_ART = {
  pleats: drape(FLAP_PLEATS),
  paint: {
    grass: [susuki(308, 299, 5, 36, 5101)],
    fires: foxfire([[322, 262, 1.2], [312, 284, 0.9], [327, 240, 0.7]]),
    mists: mist([[302, 290, 14], [314, 272, 10]]),
    gold: flakes([302, 238, 334, 297], 18, 5121),
  } as Painting,
}
// Mangas, numa caixa só (x 251 a 317, barra em y 224): a de cá com o brasão e as raposas correndo, a de lá com o susuki alto.
const SLEEVE_PAINT: Record<Side, Painting> = {
  near: {
    grass: [susuki(274, 223, 6, 40, 5201), susuki(302, 222, 5, 30, 5221)],
    fires: foxfire([[285, 190, 1.4], [262, 204, 1.1], [306, 190, 0.9], [269, 180, 0.7]]),
    mists: mist([[254, 208, 22], [276, 212, 24], [292, 200, 20], [260, 194, 12]]),
    gold: flakes([252, 164, 318, 222], 30, 5241),
    foxes: [[292, 217, 0.6, false], [268, 218, 0.5, false]],
  },
  far: {
    grass: [susuki(290, 223, 7, 46, 5301), susuki(262, 223, 4, 28, 5311)],
    fires: foxfire([[272, 196, 1.25], [299, 206, 1], [286, 176, 0.75], [260, 214, 0.7]]),
    mists: mist([[256, 212, 20], [282, 204, 24], [270, 218, 18]]),
    gold: flakes([254, 168, 316, 222], 24, 5321),
  },
}
const PIECES = { skirt: SKIRT_ART, flap: FLAP_ART }
type Piece = keyof typeof PIECES
// Altura em que o índigo começa e em que ele fica cheio, em cada peça.
const DIP: Record<Piece | 'sleeve', [number, number]> = { skirt: [232, 302], flap: [232, 302], sleeve: [168, 226] }

export function KimonoDefs() {
  const def = useDef()
  return (
    <>
      {(Object.keys(DIP) as (keyof typeof DIP)[]).map((piece) => (
        <linearGradient key={piece} id={def.id(`nogi-dip-${piece}`)} gradientUnits="userSpaceOnUse" x1="0" y1={DIP[piece][0]} x2="0" y2={DIP[piece][1]}>
          <stop offset="0" stopColor="#8FA8DC" stopOpacity={0} />
          <stop offset=".4" stopColor="#7E9AD6" stopOpacity={0.34} />
          <stop offset=".78" stopColor={INDIGO} stopOpacity={0.72} />
          <stop offset="1" stopColor="#1E3064" stopOpacity={0.9} />
        </linearGradient>
      ))}
      {/* Luz azul da lanterna, à esquerda, e o luar, à direita. */}
      <linearGradient id={def.id('nogi-lamp')} gradientUnits="userSpaceOnUse" x1="258" y1="0" x2="330" y2="0">
        <stop offset="0" stopColor="#7FC4FF" stopOpacity={0.42} />
        <stop offset="1" stopColor="#7FC4FF" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('nogi-front')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
        <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset=".66" stopColor={FOLD} stopOpacity={0.06} />
        <stop offset=".86" stopColor={FOLD} stopOpacity={0.36} />
        <stop offset="1" stopColor={FOLD} stopOpacity={0.12} />
      </linearGradient>
      <linearGradient id={def.id('nogi-round')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={FOLD} stopOpacity={0.34} />
        <stop offset=".22" stopColor={FOLD} stopOpacity={0} />
        <stop offset=".8" stopColor="#FFFFFF" stopOpacity={0.2} />
        <stop offset="1" stopColor={FOLD} stopOpacity={0.3} />
      </linearGradient>
    </>
  )
}

/** Pintura da barra: o campo de susuki, a névoa, os kitsunebi, as raposas e o ouro. */
function Paint({ paint: { grass, fires, mists, gold, foxes } }: { paint: Painting }) {
  return (
    <>
      <path d={mists} fill="#F4F8FF" opacity={0.34} />
      {grass.map((g) => (
        <g key={g.stems}>
          <path d={g.stems} fill="none" stroke="#DCE6FA" strokeWidth={0.55} strokeLinecap="round" opacity={0.75} />
          <path d={g.plumes} fill="#FFFFFF" opacity={0.85} />
        </g>
      ))}
      <path d={fires.curl} fill="none" stroke="#BFE0FF" strokeWidth={0.55} strokeLinecap="round" opacity={0.8} />
      <path d={fires.outer} fill="#4E8FE4" opacity={0.85} />
      <path d={fires.inner} fill="#A8D8FF" opacity={0.95} />
      <path d={fires.core} fill="#FFFFFF" />
      {foxes?.map(([x, y, k, flip]) => <path key={x} d={RUNNER} transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`} fill="#FFFFFF" opacity={0.92} />)}
      <path d={gold} fill={GOLD} opacity={0.9} />
    </>
  )
}

/** Dobras e pintura de uma peça do quimono, recortadas na forma dela. Vem logo depois do tecido e antes da barra vermelha. */
export function SilkArt({ piece, shape, clip = `nogi-silk-${piece}` }: { piece: Piece; shape: string; clip?: string }) {
  const def = useDef()
  const { pleats, paint } = PIECES[piece]
  return (
    <>
      <clipPath id={def.id(clip)}><path d={shape} /></clipPath>
      <g clipPath={def.url(clip)}>
        <path d={shape} fill={def.url(`nogi-dip-${piece}`)} />
        <Paint paint={paint} />
        <path d={pleats.shade} fill={FOLD} opacity={0.2} />
        <path d={pleats.deep} fill="#3E4066" opacity={0.24} />
        <path d={pleats.light} fill="#FFFFFF" opacity={0.42} />
      </g>
    </>
  )
}

const SLEEVE_CREST = crest([298, 158], 4.6)
/** Pintura de uma manga, sem recorte: quem a leva para cima do pano é o rig (body/sleeve.ts). */
export function SleevePaint({ side }: { side: Side }) {
  const def = useDef()
  return (
    <>
      <path d="M200 160H370V290H200Z" fill={def.url('nogi-dip-sleeve')} />
      <Paint paint={SLEEVE_PAINT[side]} />
      {side === 'near' && (
        <g opacity={0.85}>
          <path d={SLEEVE_CREST.stems} fill="none" stroke={INDIGO} strokeWidth={0.5} />
          <path d={SLEEVE_CREST.ears} fill={INDIGO} />
        </g>
      )}
    </>
  )
}

// Barra acolchoada (fuki): o forro vermelho dobra para fora, com volume, a costura e o brilho em cima.
export function Hem({ w = 3.2, ...line }: { d?: string; 'data-r'?: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path {...line} stroke="#6E1C10" strokeWidth={w + 0.8} />
      <path {...line} stroke={VERMILION} strokeWidth={w} />
      <path {...line} stroke="#F08A6E" strokeWidth={w * 0.28} opacity={0.8} transform="translate(0 -.7)" />
      <path {...line} stroke="#5E1A10" strokeWidth={0.4} strokeDasharray="1.2 1.6" opacity={0.5} transform="translate(0 .8)" />
    </g>
  )
}

const TORSO_FOLDS = join(
  pleat([342, 120], [337, 176], 1, 4, -5), pleat([374, 119], [386, 172], 1, 5, 6), pleat([384, 122], [390, 158], 0.8, 3, 4), pleat([337, 128], [334, 158], 0.8, 3, -2),
)
/** Dobras do corpo do quimono, dos ombros à faixa. */
export function TorsoFolds() {
  return (
    <>
      <path d={TORSO_FOLDS} fill={FOLD} opacity={0.2} />
      <path d="M340 122C337 126 335.4 132 335.4 138M388 126C390 131 390.6 137 390 143" fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
    </>
  )
}

/*
 * Frente do quimono fechado: um pano só, preso em cima pela gola e embaixo pela faixa. As dobras saem do ombro e da axila e
 * morrem no meio, e a sobra (ohashori) faz a prega logo acima do obi.
 */
const FRONT = 'M336 126C329 134 325 145 324.4 156C324 166 327.4 175 335 185C352 190 374 190 389 182C396.6 174 400 165 399.4 155C398.6 144 395 133 389.4 125.6C387.4 121.6 384.4 117.6 380.6 114.4C376 122 369.6 128.6 361.4 134.6L354 115.2C347.6 116.8 341 120 336 126Z'
const FRONT_FOLDS = join(
  pleat([337, 128], [350, 184], 0.8, 4, -7), pleat([332, 138], [341, 184], 0.8, 3, -5), pleat([328, 150], [337, 182], 0.6, 2.4, -3),
  pleat([388, 127], [374, 185], 0.8, 4, 7), pleat([394, 138], [383, 183], 0.8, 3, 5), pleat([398, 150], [389, 179], 0.6, 2.4, 3),
  pleat([362, 146], [361, 186], 0.4, 4, 1),
)
// O pano vira para trás nos lados e recolhe embaixo, para dentro da faixa: é a sombra que tira dele o ar de tambor.
const FRONT_SIDES = 'M331 134C326 143 323.6 154 325 163C327 173 331 180 336.4 185.4C348 189 360 189.6 372 188.4C356 184 342 176 336.6 164C333 155 332.4 144 333.6 133ZM392.4 130C397.6 141 400 153 398.6 162C396.6 171 393 178 388.6 182.6C383 185.6 378 187.4 372 188.4C382 182 389.4 173 391.6 162C393.4 152 393 140 391 129.4Z'
const FRONT_CREASES = 'M333.6 134C338 142 345 148 352.6 151M330 144C335 150 341 154 348 156M391.4 133C387 141 380.4 147 373 150M395.4 143C391 149 385.4 153 378 155.4M334 177C348 183.4 376 183.4 390 175'

export function ClosedFront() {
  const def = useDef()
  return (
    <g>
      <path d={FRONT} fill={SILK} stroke={FOLD} strokeWidth={0.5} strokeOpacity={0.5} />
      <path d={FRONT} fill={def.url('nogi-front')} />
      <path d={FRONT} fill={def.url('nogi-round')} />
      <path d={FRONT_SIDES} fill={FOLD} opacity={0.2} />
      <path d={FRONT_FOLDS} fill={FOLD} opacity={0.15} />
      <path d={FRONT_CREASES} fill="none" stroke={FOLD} strokeWidth={0.6} strokeLinecap="round" opacity={0.36} />
      <path d={FRONT_CREASES} fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} transform="translate(.4 -1)" />
    </g>
  )
}

// Golas em camadas, da pele para fora: a do juban bordada (han-eri), o vivo vermelho e a gola larga da seda, por cima.
const COLLAR_NEAR = 'M353.4 114.4C355.6 126.6 362 141 370.6 156C376 166 381 174 384 182'
const COLLAR_FAR = 'M382.4 114.8C378 122.4 370.4 129.2 361 134.4'
const COLLAR_BAND = 'M348 115.4C351.4 129 358 143 366.8 158C372 168 377 176 380 183.4L388.6 181C385 173 380 165 374 154.6C366 140 359.6 127.6 356.6 114Z'

export function ClosedCollar() {
  return (
    <g fill="none">
      <path d={COLLAR_FAR} stroke="#8A5E62" strokeWidth={4} opacity={0.16} transform="translate(-1.4 .6)" />
      <path d={COLLAR_FAR} stroke="#FFFFFF" strokeWidth={2.6} transform="translate(-1 0)" />
      <path d={COLLAR_FAR} stroke={VERMILION} strokeWidth={1.3} transform="translate(1 0)" />
      <path d={COLLAR_FAR} stroke={SILK} strokeWidth={3.4} transform="translate(3 2)" />
      <path d={COLLAR_BAND} fill="#F2F4FA" stroke={FOLD} strokeWidth={0.5} strokeOpacity={0.6} />
      <path d="M351.6 115.2C354.4 128 361 142 370.2 156.6C375.4 166 380.4 174.6 383.8 182.4" stroke={FOLD} strokeWidth={0.5} opacity={0.35} />
      <path d={COLLAR_NEAR} stroke="#8A5E62" strokeWidth={3.6} strokeLinecap="round" opacity={0.12} transform="translate(4.6 1.4)" />
      <path d={COLLAR_NEAR} stroke="#FFFFFF" strokeWidth={2.2} transform="translate(3.4 -.4)" />
      <path d={COLLAR_NEAR} stroke={GOLD} strokeWidth={0.6} strokeLinecap="round" strokeDasharray="0.6 2.2" transform="translate(3.4 -.4)" opacity={0.9} />
      <path d={COLLAR_NEAR} stroke={VERMILION} strokeWidth={1.6} transform="translate(1.5 -.2)" />
    </g>
  )
}

// Sombra que a faixa deita na saia.
export const ObiShadow = () => <path d="M334 194C349 199 376 199 390.6 193L389 201C376 206 350 206 336 201.6Z" fill="#2E2638" opacity={0.24} />
