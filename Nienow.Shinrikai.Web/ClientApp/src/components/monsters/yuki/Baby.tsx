import { useDef } from '../../battle/art'
import { HAIR, ICE, LURE_SKIN } from './look'

/*
 * O bebê da isca, enfaixado na manta de kasuri índigo: o capuz com o rosto à esquerda e o corpo deitado para a direita. O rig o
 * leva para cima dos braços (data-r baby), e na revelação ele vira gelo ali mesmo.
 */
const BUNDLE = 'M252 124C262 120 282 122 292 130C298 136 296 148 288 153C278 159 262 158 252 154Z'
const [HX, HY] = [250, 136]
const BUNDLE_FOLDS = 'M258 123C266 134 270 146 266 156M264 155C276 150 288 144 296 136'
const KASURI = [[266, 130], [278, 128], [288, 136], [272, 142], [284, 148], [262, 146], [292, 146]].map(([x, y]) => `M${x - 1.4} ${y}h2.8M${x} ${y - 1.4}v2.8`).join('')

export function Baby() {
  return (
    <>
      <path d={BUNDLE} fill="#34466E" stroke="#1E2A44" strokeWidth={0.7} />
      <circle cx={HX} cy={HY} r="12.6" fill="#34466E" stroke="#1E2A44" strokeWidth={0.7} />
      <path d={BUNDLE} fill="#34466E" />
      <path d={KASURI} fill="none" stroke="#DCE6F4" strokeWidth={0.8} opacity={0.8} />
      <path d={BUNDLE_FOLDS} fill="none" stroke="#6C80AE" strokeWidth={1} />
      <path d="M276 125C280 134 281 146 278 157L284 156C287 146 286 134 282 126Z" fill="#C9506A" />
      {/* A mãozinha escapa da manta. */}
      <ellipse cx="264" cy="139" rx="2.8" ry="2.4" fill={LURE_SKIN} stroke="#B08878" strokeWidth={0.5} />
      <path d="M262.6 138.4q1 .6 2.2 .2" fill="none" stroke="#B08878" strokeWidth={0.4} />
      <circle cx={HX} cy={HY} r="10.2" fill="#F1E6D6" />
      <circle cx={HX} cy={HY + 0.6} r="8.4" fill={LURE_SKIN} stroke="#C9A090" strokeWidth={0.5} />
      {/* Deitado, o rosto segue o corpo: testa no capuz, boca para os pés. */}
      <g transform={`rotate(-90 ${HX} ${HY + 0.6})`}>
        <path d="M245.4 131.4Q248 128.6 250.8 130.6Q252.6 129.2 254.6 130.6" fill="none" stroke={HAIR} strokeWidth={1} strokeLinecap="round" />
        <path d="M245 136.4q1.5 1.2 3 0M251.6 136.4q1.5 1.2 3 0" fill="none" stroke="#4A3A34" strokeWidth={0.8} strokeLinecap="round" />
        <ellipse cx="245.2" cy="139.4" rx="2" ry="1.2" fill="#F2A0A4" opacity={0.6} />
        <ellipse cx="254.8" cy="139.4" rx="2" ry="1.2" fill="#F2A0A4" opacity={0.6} />
        <ellipse cx="250" cy="138.4" rx="0.7" ry="0.45" fill="#D9A592" />
        <path d="M249 140.6q1 .8 2 0" fill="none" stroke="#B0706A" strokeWidth={0.7} strokeLinecap="round" />
      </g>
    </>
  )
}

export function FrozenBaby() {
  const def = useDef()
  return (
    <>
      <path d={BUNDLE} fill={def.url('yuki-ice')} stroke={ICE} strokeWidth={0.8} />
      <circle cx={HX} cy={HY} r="12.6" fill={def.url('yuki-ice')} stroke={ICE} strokeWidth={0.8} />
      <path d="M246 126L254 140L248 152M254 140L270 136L282 146M270 136L266 124" fill="none" stroke="#FFFFFF" strokeWidth={1} />
    </>
  )
}
