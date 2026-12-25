import { shade, useDef, type Pt } from '../../battle/art'
import { line } from '../body/kin'
import type { Expression, FacePalette } from '../parts/Face'
import '../parts/Face.css'
import { bone } from './bone'
import { Eye } from './Eye'
import { FACE_FIT, tonesOf, type Features } from './features'
import { Lips, type Mouth } from './Lips'
import { Nose } from './Nose'
import { brush, swell } from './pen'
import { Soft } from './Soft'

/*
 * Rosto semirrealista em três quartos, virado para a esquerda: olhos no meio da
 * cabeça, osso sob a pele, lábios com volume e o queixo recuado sob a boca. As medidas de cada uma vêm em Features.
 */
type Mood = { brow: number; knit: number; lid: number; open: number; pupil: number; gaze: number; mouth: Mouth; eyes: 'open' | 'closed' | 'squeeze' | 'wink'; sweat: boolean; tear: boolean; flush: boolean; drop: number; tense: number }
/** drop é quanto o queixo desce com a boca aberta, e tense, quanto as narinas se abrem. */
const CALM: Mood = { brow: 0, knit: 0, lid: 0, open: 1, pupil: 1, gaze: 0, mouth: 'smile', eyes: 'open', sweat: false, tear: false, flush: false, drop: 0, tense: 0 }
const MOODS: Record<Expression, Partial<Mood>> = {
  calm: {},
  plea: { brow: 3, open: 1.08, mouth: 'part', tear: true },
  smirk: { brow: -1.8, lid: 0.24, gaze: -0.06, mouth: 'smirk' },
  fierce: { brow: -4, knit: 2.4, lid: 0.12, pupil: 0.88, mouth: 'grit', tense: 0.8 },
  shout: { brow: -5, knit: 3.6, open: 1.14, pupil: 0.62, mouth: 'shout', drop: 9.5, tense: 1 },
  pain: { brow: 0.6, knit: 6, eyes: 'squeeze', mouth: 'clench', sweat: true, tense: 0.8 },
  weary: { brow: 3, knit: 1, lid: 0.32, mouth: 'part', sweat: true },
  closed: { brow: 1, eyes: 'closed', mouth: 'part' },
  gasp: { brow: 3.4, open: 1.2, pupil: 0.55, mouth: 'open', drop: 4, tense: 0.4 },
  shy: { brow: 2, eyes: 'closed', flush: true },
  wink: { brow: -0.6, eyes: 'wink', mouth: 'smirk' },
  sultry: { brow: -0.6, lid: 0.36, gaze: -0.1, mouth: 'part' },
  bite: { brow: 0.6, lid: 0.24, gaze: -0.1, mouth: 'bite', flush: true },
}
/** Altura dos olhos. */
const E = 118

/** Sobrancelha em pincel: cheia no terço de dentro, afinando para a cauda. */
const eyebrow = (p: Pt[], weight: number, [head, body, tail]: [number, number, number]) =>
  brush(p, (t) => weight * (t < 0.3 ? head + t * body : tail * (1 - (t - 0.3) / 0.7) ** 0.75 + 0.15))

/** slit dá a pupila em fenda, fangs, as presas, e blink fecha os olhos sem mudar a expressão. */
type Props = { look: Features; palette: FacePalette; expression?: Expression; slit?: boolean; fangs?: boolean; blink?: boolean; id: string }
export function Face({ look, palette: c, expression = 'calm', slit = false, fangs = false, blink = false, id: name }: Props) {
  const id = useDef().id(name)
  const { brow: worry, knit, open, eyes: gesture, mouth, sweat, tear, flush, drop, tense, lid, ...gaze } = { ...CALM, mouth: look.rest, ...MOODS[expression] }
  const { jaw, nose, browArch: arch, browTail: tail, eyeW, relief } = look
  const eyes = blink ? 'closed' : gesture
  const brow = worry + look.browTilt
  const { warm, shadow, deep } = tonesOf(c)
  const { near, far, chinY, contour } = bone(look, drop)
  const eyeH = 20 * look.eyeH * open
  // Apertar os olhos puxa a sobrancelha para baixo.
  const B = E - 14.6 - 11 * look.eyeH - (open - 1) * 8 - look.browLift + (eyes === 'squeeze' ? 7.5 : 0)
  const browNear: Pt[] = [[100.4 - knit * 1.4, B + 3.6 - brow * 1.3 + knit], [109, B + 1.2 - brow], [119, B - 1.2 * arch - brow * 0.35], [126, B - 2 * arch + brow * 0.3], [134.2, B + 0.2 + brow * 0.7 + tail], [140.4, B + 4.4 + brow + tail]]
  const browFar: Pt[] = [[81 + knit, B + 4.2 - brow * 1.3 + knit], [76, B + 1.8 - brow], [70.4, B - 0.4 * arch - brow * 0.35], [65, B + brow * 0.3], [60.6, B + 4 + brow * 0.8 + tail]]
  const { len = 0, open: nostril = 1, wing = 0, wingH = 0 } = nose
  const lips: Pt = [84.2 + look.mouthX, 167.2 + len * 0.6 + look.chin * 0.25]
  const eye = { look, palette: c, slit, lid: Math.min(0.75, look.lid + lid), ...gaze }
  const shut = eyes === 'closed' || eyes === 'squeeze' ? eyes : false
  const fill = (part: string) => `url(#${id}-${part})`
  return (
    <g transform={FACE_FIT}>
      <defs>
        <clipPath id={`${id}-face`}><path d={contour} /></clipPath>
        <Soft id={`${id}-blush`} color={c.blush} peak={0.4} />
        <Soft id={`${id}-shade`} color={shadow} peak={0.5} />
        <Soft id={`${id}-warm`} color={warm} peak={0.42} />
        <Soft id={`${id}-glow`} color="#FFFFFF" peak={0.75} mid={0.4} />
        <linearGradient id={`${id}-side`} gradientUnits="userSpaceOnUse" x1="126" y1="126" x2="172" y2="138">
          <stop offset="0" stopColor={shadow} stopOpacity={0} />
          <stop offset=".45" stopColor={shadow} stopOpacity={0.22 * relief} />
          <stop offset="1" stopColor={shadow} stopOpacity={0.36 * relief} />
        </linearGradient>
        <radialGradient id={`${id}-top`} gradientUnits="userSpaceOnUse" cx="106" cy="150" r="104">
          <stop offset=".62" stopColor={shadow} stopOpacity={0} />
          <stop offset=".82" stopColor={shadow} stopOpacity={0.3} />
          <stop offset="1" stopColor={shadow} stopOpacity={0.8} />
        </radialGradient>
        <linearGradient id={`${id}-jaw`} gradientUnits="userSpaceOnUse" x1="102" y1="176" x2="106" y2="200">
          <stop offset="0" stopColor={warm} stopOpacity={0} />
          <stop offset="1" stopColor={warm} stopOpacity={0.34 * relief} />
        </linearGradient>
        {[0, 1].map((k) => (
          <linearGradient key={k} id={`${id}-brow-${k}`} x1={k} x2={1 - k}>
            <stop offset="0" stopColor={c.brow} stopOpacity={0.25} />
            <stop offset=".3" stopColor={c.brow} stopOpacity={0.82} />
            <stop offset="1" stopColor={c.brow} stopOpacity={0.9} />
          </linearGradient>
        ))}
      </defs>
      <path d={contour} fill={c.skin} />
      <g clipPath={fill('face')}>
        <rect x="40" y="30" width="130" height="180" fill={fill('top')} />
        <rect x="100" y="30" width="70" height="175" fill={fill('side')} />
        <path d="M60 140H165V210H60Z" fill={fill('jaw')} />
        {/* Órbitas: a sombra entre a sobrancelha e o canto de dentro dos olhos constrói a raiz do nariz. */}
        <ellipse cx="98" cy={E - 13} rx="12" ry="11" fill={fill('warm')} opacity={0.8 * relief} />
        <ellipse cx="78" cy={E - 11} rx="6.5" ry="10" fill={fill('warm')} opacity={relief} />
        <ellipse cx="118" cy={E - 11} rx="25" ry="10" fill={fill('warm')} opacity={0.5 * relief} />
        {/* Maçãs: rubor em diagonal pelo osso, luz por cima e o vazio da bochecha por baixo. */}
        <ellipse cx="129" cy="141" rx="26" ry="13" fill={fill('blush')} transform="rotate(-26 129 141)" opacity={(flush ? 1.5 : 1) * look.blush} />
        <ellipse cx="66" cy="140" rx="8.5" ry="11" fill={fill('blush')} opacity={look.blush} />
        {flush && <ellipse cx="124" cy="138" rx="32" ry="15" fill={fill('blush')} />}
        <ellipse cx="123" cy="133" rx="17" ry="6" fill={fill('glow')} transform="rotate(-16 123 133)" opacity={0.6} />
        <ellipse cx={143 + jaw * 0.6} cy="155" rx="23" ry="9" fill={fill('shade')} transform={`rotate(-52 ${143 + jaw * 0.6} 155)`} opacity={0.62 * relief} />
        {/* Esfumado sob a borda da mandíbula, em pinceladas cada vez mais finas: filtro de desfoque custaria a cada quadro. */}
        {[15, 11, 7.5, 4.5, 2].map((w) => <path key={w} d={brush([...near.slice(2), ...far.slice(0, 3)], swell(w, 0.55))} fill={shadow} opacity={0.12 * relief} />)}
        <ellipse cx="96" cy="82" rx="26" ry="13" fill={fill('glow')} opacity={0.35} />
        {/* Sombra sob o lábio, luz no queixo e o filtro labial. */}
        <ellipse cx={lips[0] + 1.4} cy={lips[1] + 10.6 * look.lipH} rx="10" ry="3.2" fill={fill('warm')} opacity={0.75} />
        <ellipse cx="92" cy={chinY - 8.4} rx="8" ry="4" fill={fill('glow')} opacity={0.28} />
        <path d={brush([[82.2, 152.6 + len], [82.6, lips[1] - 6.4]], swell(1.6))} fill={warm} opacity={0.2} />
      </g>
      {/* O traço some no ramo da mandíbula, para o rosto não se soltar do pescoço, e engrossa sob o queixo e na maçã de lá. */}
      <path d={line([...near.slice(5), ...far, [106, 36]])} fill="none" stroke={deep} strokeWidth={1.1} strokeOpacity={0.7} strokeLinecap="round" strokeLinejoin="round" />
      <path d={line(near.slice(0, 5))} fill="none" stroke={deep} strokeWidth={0.7} strokeOpacity={0.18} />
      <path d={brush([...near.slice(3), ...far.slice(0, 2)], swell(2))} fill={deep} opacity={0.75} />
      <path d={brush(far.slice(3, 8), swell(1.5))} fill={deep} opacity={0.7} />

      <path d={eyebrow(browNear, look.brow, [1.5, 5.4, 3.1])} fill={fill('brow-0')} />
      <path d={eyebrow(browFar, look.brow, [1.3, 4.4, 2.6])} fill={fill('brow-1')} />
      {knit > 1.5 && <path d={brush([[91.5, B + 7], [90, B + 12], [91, B + 16]], swell(1.1)) + brush([[84.5, B + 8], [85.6, B + 12]], swell(0.8))} fill={deep} opacity={0.1 * knit} />}

      <Eye {...eye} inner={[100, E]} w={31 * eyeW} h={eyeH} dir={1} shut={eyes === 'wink' ? 'closed' : shut} id={`${id}-near`} />
      <Eye {...eye} inner={[81.2, E + 0.4]} w={15.8 * (0.6 + 0.4 * eyeW)} h={eyeH * 0.94} dir={-1} shut={shut} id={`${id}-far`} />
      {tear && !blink && <path d={`M125 ${E + eyeH * 0.33}q3 1.6 2.6 5.6q-1.6 3 -3.4 .2q-1 -3 .8 -5.8Z`} fill="#EAF7FF" opacity={0.85} />}
      {sweat && <path d="M152 84q-4 7 0 9.6q4 -2.6 0 -9.6Z" fill="#E4F2FF" stroke={shade(c.skin, 0.6)} strokeWidth={0.7} opacity={0.9} />}

      {look.mole && <circle cx="133" cy={E + 19} r="1.15" fill={shade(c.iris[1], 0.4)} />}
      <Nose shape={{ ...nose, relief, open: nostril + tense, wing: wing + 2.2 * tense, wingH: wingH + 1.8 * tense }} palette={c} id={`${id}-nose`} />
      <Lips center={lips} look={look} mouth={mouth} fangs={fangs} palette={c} id={`${id}-lips`} />
    </g>
  )
}
