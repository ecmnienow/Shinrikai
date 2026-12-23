import { useDef, type Pt } from '../../battle/art'
import { join } from './fur'
import { crest, flakes, FOLD, foxfire, GOLD, INDIGO, mist, pleat, RUNNER, SILK, susuki, VERMILION } from './silk'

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
const SLEEVE_PLEATS: [Pt, Pt, number, number, number][] = [
  [[262, 138], [256, 214], 1, 6, -5], [[276, 135], [272, 226], 1, 7, -4], [[292, 132], [290, 220], 1, 7, -3], [[308, 128], [306, 208], 1, 6, 0], [[322, 124], [318, 196], 1, 5, 2],
]
const HANGING_PLEATS: [Pt, Pt, number, number, number][] = [[[388, 124], [394, 234], 1, 6, 1], [[398, 134], [406, 238], 1, 6, 3], [[407, 152], [418, 232], 0.8, 4, 3]]
const TUCK_PLEATS: [Pt, Pt, number, number, number][] = [[[386, 104], [390, 200], 0.8, 5, 6], [[392, 106], [400, 206], 0.8, 5, 7], [[397, 112], [411, 194], 0.6, 3, 5]]
const CLUTCH_PLEATS: [Pt, Pt, number, number, number][] = [[[378, 152], [374, 196], 0.8, 5, -4], [[388, 160], [388, 204], 0.8, 5, -2], [[399, 170], [401, 198], 0.6, 4, 0]]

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
const SLEEVE_ART = {
  pleats: drape(SLEEVE_PLEATS),
  paint: {
    grass: [susuki(278, 223, 6, 40, 5201), susuki(304, 212, 5, 30, 5221)],
    fires: foxfire([[286, 190, 1.4], [262, 204, 1.1], [306, 188, 0.9], [270, 180, 0.7]]),
    mists: mist([[254, 208, 22], [276, 212, 24], [292, 200, 20], [260, 194, 12]]),
    gold: flakes([252, 168, 318, 220], 30, 5241),
    foxes: [[284, 214, 0.66, false], [266, 216, 0.56, false]],
  } as Painting,
}
const HANGING_ART = {
  pleats: drape(HANGING_PLEATS),
  paint: {
    grass: [susuki(402, 237, 5, 32, 5301)],
    fires: foxfire([[408, 212, 1.2], [396, 226, 0.9], [402, 194, 0.7]]),
    mists: mist([[390, 226, 18], [402, 216, 16]]),
    gold: flakes([388, 184, 424, 234], 18, 5321),
  } as Painting,
}
const TUCK_ART = {
  pleats: drape(TUCK_PLEATS),
  paint: {
    grass: [susuki(398, 207, 5, 32, 5401)],
    fires: foxfire([[402, 184, 1.1], [392, 196, 0.8], [399, 166, 0.7]]),
    mists: mist([[386, 196, 16], [396, 186, 14]]),
    gold: flakes([384, 158, 416, 204], 16, 5421),
  } as Painting,
}
const CLUTCH_ART = {
  pleats: drape(CLUTCH_PLEATS),
  paint: {
    grass: [susuki(384, 204, 5, 24, 5501)],
    fires: foxfire([[380, 188, 1], [394, 192, 0.8]]),
    mists: mist([[372, 194, 16], [386, 198, 14]]),
    gold: flakes([370, 172, 410, 202], 14, 5521),
  } as Painting,
}
const PIECES = { skirt: SKIRT_ART, flap: FLAP_ART, sleeve: SLEEVE_ART, hanging: HANGING_ART, tuck: TUCK_ART, clutch: CLUTCH_ART }
type Piece = keyof typeof PIECES
// Altura em que o índigo começa e em que ele fica cheio, em cada peça.
const DIP: Record<Piece, [number, number]> = { skirt: [232, 302], flap: [232, 302], sleeve: [172, 226], hanging: [184, 240], tuck: [154, 210], clutch: [170, 208] }

export function KimonoDefs() {
  const def = useDef()
  return (
    <>
      {(Object.keys(DIP) as Piece[]).map((piece) => (
        <linearGradient key={piece} id={def.id(`nogi-dip-${piece}`)} gradientUnits="userSpaceOnUse" x1="0" y1={DIP[piece][0]} x2="0" y2={DIP[piece][1]}>
          <stop offset="0" stopColor="#8FA8DC" stopOpacity={0} />
          <stop offset=".4" stopColor="#7E9AD6" stopOpacity={0.34} />
          <stop offset=".78" stopColor={INDIGO} stopOpacity={0.72} />
          <stop offset="1" stopColor="#1E3064" stopOpacity={0.9} />
        </linearGradient>
      ))}
      {/* Luz azul da lanterna, à esquerda, e o luar, à direita. */}
      <linearGradient id={def.id('nogi-lamp')} gradientUnits="userSpaceOnUse" x1="244" y1="0" x2="330" y2="0">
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

/**
 * Dobras e pintura de uma peça do quimono, recortadas na forma dela (clip é o id do recorte). Vem logo depois do tecido e
 * antes da barra vermelha; soft é para a peça que está na sombra.
 */
export function SilkArt({ piece, shape, clip = `nogi-silk-${piece}`, soft = false }: { piece: Piece; shape: string; clip?: string; soft?: boolean }) {
  const def = useDef()
  const { pleats, paint } = PIECES[piece]
  return (
    <>
      <clipPath id={def.id(clip)}><path d={shape} /></clipPath>
      <g clipPath={def.url(clip)}>
        <path d={shape} fill={def.url(`nogi-dip-${piece}`)} />
        <path d={paint.mists} fill="#F4F8FF" opacity={0.34} />
        {paint.grass.map((g) => (
          <g key={g.stems}>
            <path d={g.stems} fill="none" stroke="#DCE6FA" strokeWidth={0.55} strokeLinecap="round" opacity={0.75} />
            <path d={g.plumes} fill="#FFFFFF" opacity={0.85} />
          </g>
        ))}
        <path d={paint.fires.curl} fill="none" stroke="#BFE0FF" strokeWidth={0.55} strokeLinecap="round" opacity={0.8} />
        <path d={paint.fires.outer} fill="#4E8FE4" opacity={0.85} />
        <path d={paint.fires.inner} fill="#A8D8FF" opacity={0.95} />
        <path d={paint.fires.core} fill="#FFFFFF" />
        {paint.foxes?.map(([x, y, k, flip]) => <path key={x} d={RUNNER} transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`} fill="#FFFFFF" opacity={0.92} />)}
        <path d={paint.gold} fill={GOLD} opacity={0.9} />
        <path d={pleats.shade} fill={FOLD} opacity={0.2} />
        <path d={pleats.deep} fill="#3E4066" opacity={0.24} />
        <path d={pleats.light} fill="#FFFFFF" opacity={0.42} />
        {soft && <path d={shape} fill="#4A4668" opacity={0.14} />}
      </g>
    </>
  )
}

// Barra acolchoada (fuki): o forro vermelho dobra para fora, com volume, a costura e o brilho em cima.
export function Hem({ d, w = 3.2 }: { d: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#6E1C10" strokeWidth={w + 0.8} />
      <path d={d} stroke={VERMILION} strokeWidth={w} />
      <path d={d} stroke="#F08A6E" strokeWidth={w * 0.28} opacity={0.8} transform="translate(0 -.7)" />
      <path d={d} stroke="#5E1A10" strokeWidth={0.4} strokeDasharray="1.2 1.6" opacity={0.5} transform="translate(0 .8)" />
    </g>
  )
}

const SLEEVE_CREST = crest([302, 150], 4.6)
// Boca da manga: o forro aparece por dentro, com a manga de baixo (juban) entre ele e o pulso.
const CUFF = 'M254.9 137L250.3 157C252.4 154.8 256 148 257.4 138.4Z'
const SHOULDER_SEAM = 'M330 123.6C325 133 322.6 146 323.6 160C324.4 170 325.8 177 328.4 183'

/** O que só a manga da lanterna tem: a luz dela, a costura do ombro, o brasão da espiga e o forro na boca. */
export function LanternSleeve({ shape }: { shape: string }) {
  const def = useDef()
  return (
    <>
      <SilkArt piece="sleeve" shape={shape} />
      <path d={shape} fill={def.url('nogi-lamp')} />
      <path d={SHOULDER_SEAM} fill="none" stroke={FOLD} strokeWidth={0.6} opacity={0.4} />
      <path d={CUFF} fill="#7A2214" />
      <path d="M255.6 138C254.6 145 252.8 151 250.8 155.4" fill="none" stroke="#FFFFFF" strokeWidth={0.8} opacity={0.75} />
      <g opacity={0.85}>
        <path d={SLEEVE_CREST.stems} fill="none" stroke={INDIGO} strokeWidth={0.5} />
        <path d={SLEEVE_CREST.ears} fill={INDIGO} />
      </g>
    </>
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
const FRONT = 'M336 126C329 134 325 145 324.4 156C324 166 327.4 175 335 185C352 190 374 190 389 182C396.6 174 400 165 399.4 155C398.6 144 395 133 389.4 125.6C382 121.4 374 118.6 366 117.4L356 132L345 117.8C341.6 119.6 338.6 122.4 336 126Z'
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
const COLLAR_NEAR = 'M346 118C352 128 360 140 370 156C376 166 381 174 384 182'
const COLLAR_FAR = 'M362 117C361 123 358.6 128 356 132'
const COLLAR_BAND = 'M341.4 119.6C348 130 356 142 366 158C372 168 377 176 380 183.4L388.6 181C385 173 380 165 373.4 154.6C364 140 355.6 127.6 349.4 117.4Z'

export function ClosedCollar() {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={COLLAR_FAR} stroke="#8A5E62" strokeWidth={4} opacity={0.16} transform="translate(-1.4 .6)" />
      <path d={COLLAR_FAR} stroke="#FFFFFF" strokeWidth={2.6} transform="translate(-1 0)" />
      <path d={COLLAR_FAR} stroke={VERMILION} strokeWidth={1.3} transform="translate(1 0)" />
      <path d={COLLAR_FAR} stroke={SILK} strokeWidth={3.4} transform="translate(3.4 .4)" />
      <path d={COLLAR_BAND} fill="#F2F4FA" stroke={FOLD} strokeWidth={0.5} strokeOpacity={0.6} />
      <path d="M345 118.8C351.6 129 359.8 141 369.6 156.6C375.4 166 380.4 174.6 383.8 182.4" stroke={FOLD} strokeWidth={0.5} opacity={0.35} />
      <path d={COLLAR_NEAR} stroke="#8A5E62" strokeWidth={3.6} opacity={0.12} transform="translate(5 -1)" />
      <path d={COLLAR_NEAR} stroke="#FFFFFF" strokeWidth={2.2} transform="translate(3.6 -1.2)" />
      <path d={COLLAR_NEAR} stroke={GOLD} strokeWidth={0.6} strokeDasharray="0.6 2.2" transform="translate(3.6 -1.2)" opacity={0.9} />
      <path d={COLLAR_NEAR} stroke={VERMILION} strokeWidth={1.6} transform="translate(1.6 -.4)" />
    </g>
  )
}

// Sombra que a faixa deita na saia.
export const ObiShadow = () => <path d="M334 194C349 199 376 199 390.6 193L389 201C376 206 350 206 336 201.6Z" fill="#2E2638" opacity={0.24} />
