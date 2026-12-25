import type { ReactNode } from 'react'
import { Face, FACES, type Expression, type FaceShape } from '../parts/Face'
import { BLOOD, COLD_FACE, COMB_SPOT, LURE_FACE, SKIN } from './look'
import { CombArt, Crown } from './Mane'

/*
 * Cabeça da yamahime, no espaço do rosto (o grupo de fora a gira com o rig). Na isca, o rosto de moça, de sorriso doce,
 * e as expressões da coreografia cruzando por cima dele (o rig acende cada uma): os olhos fechados de quem canta, o
 * olhar lânguido, o riso por trás da mão, a piscadela e, sem censura, o lábio mordido da carícia. Revelada, o olhar fica
 * vazio, de ouro velho, e a boca escura de quem bebeu: desdém, fúria, cansaço e, calada, os olhos fechados.
 */
const HIME: FaceShape = { ...FACES[7], outline: 0, mouth: 'smile' }
const SINGING: FaceShape = { ...HIME, mouth: 'open' }
const HOLLOW: FaceShape = { ...HIME, hollow: true, mouth: 'flat' }
const MOOD: Expression[] = ['smirk', 'smirk', 'fierce', 'weary', 'closed']
// Boca suja de sangue depois de beber: o lábio de baixo e um fio que desce pelo canto, sobre o queixo.
const SMEAR = 'M346.8 99.6C348.6 100.8 351.4 101.2 354.4 100.6C353.2 102 350.4 102.4 348 101.4Z'
const TRICKLE = 'M347.8 100.6C347.4 102.4 347.6 104 347 105.8C346.8 106.6 347.6 107 348 106.2C348.4 104.6 348.4 102.6 348.6 100.8Z'

export function Head({ s, lure, censored, flesh }: { s: number; lure: boolean; censored: boolean; flesh: string }) {
  const face = (shape: FaceShape, expression: Expression, id: string, eyes?: 'closed') => (
    <Face shape={shape} palette={lure ? LURE_FACE : { ...COLD_FACE, skin: SKIN[s] }} expression={expression} eyes={eyes} id={id} />
  )
  const layer = (key: string, art: ReactNode) => <g data-r={`face.${key}`} opacity={0}>{art}</g>
  return (
    <g>
      {lure ? (
        <g>
          {face(HIME, 'calm', 'yama-face')}
          {layer('sing', face(SINGING, 'calm', 'yama-sing', 'closed'))}
          {layer('sultry', face(HIME, 'sultry', 'yama-sultry'))}
          {layer('laugh', face(SINGING, 'shy', 'yama-laugh'))}
          {layer('wink', face(HIME, 'wink', 'yama-wink'))}
          {!censored && layer('bite', face(HIME, 'bite', 'yama-bite'))}
          {layer('blink', face(HIME, 'calm', 'yama-blink', 'closed'))}
          <g className="face-react face-hurt">{face(HIME, 'pain', 'yama-hurt-lure')}</g>
        </g>
      ) : (
        <g>
          {face(HOLLOW, MOOD[s], 'yama-face')}
          {s < 4 && layer('laugh', face(HOLLOW, 'shout', 'yama-cackle'))}
          {s < 4 && layer('blink', face(HOLLOW, MOOD[s], 'yama-blink', 'closed'))}
          {s < 4 && (
            <g>
              <g className="face-react face-hurt">{face(HOLLOW, 'pain', 'yama-hurt')}</g>
              <g className="face-react face-shout">{face(HOLLOW, 'shout', 'yama-shout')}</g>
            </g>
          )}
          {!censored && s >= 1 && (
            <g>
              <path d={SMEAR} fill={BLOOD.wet} opacity={0.7} />
              <path d={TRICKLE} fill={BLOOD.wet} opacity={0.85} />
              <circle cx="347.4" cy="106.4" r="0.5" fill={BLOOD.gleam} opacity={0.6} />
            </g>
          )}
          <path data-r="tongue" fill="#B4505E" stroke="#6E2232" strokeWidth={0.4} strokeLinejoin="round" />
        </g>
      )}
      <Crown flesh={flesh} />
      <g data-r="comb.hair" transform={`matrix(${COMB_SPOT.join(' ')})`}><CombArt /></g>
    </g>
  )
}
