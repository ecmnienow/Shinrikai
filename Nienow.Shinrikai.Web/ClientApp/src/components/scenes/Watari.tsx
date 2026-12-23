import { useContext } from 'react'
import { Censored, useDef } from '../battle/art'
import type { DragonEvent } from '../monsters/Dragon'
import { Bank } from './watari/Bank'
import { Front } from './watari/Front'
import { BLOOD, H, MUD, stepOf, useStrike, W } from './watari/layout'
import { Rite } from './watari/Rite'
import { River } from './watari/River'
import { Rain, Sky } from './watari/Sky'

/**
 * Cenário da ubume (Konjaku Monogatari 27-43): o vau de Watari, na província de Mino, numa noite sem lua e de garoa no
 * fim do nono mês. Na margem de cá alguém armou um nagare kanjō, o rito da mulher morta no parto: quem passa derrama
 * água no pano vermelho até ele desbotar, e aí ela está livre. Cada acerto desbota o pano (s), e o vermelho que sai dele
 * desce para o rio, em fios, em manchas, num lençol, até o vau virar o Lago de Sangue (chi no ike) dos sutras. Livre, o
 * pano fica branco, a água volta a correr limpa, a garoa para e clareia atrás dos morros. Na versão censurada o rio só
 * escurece de barro e folhas. As partes ficam em watari/, na ordem de pintura.
 */
export function Watari({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const def = useDef()
  const censored = useContext(Censored)
  const strike = useStrike(event)
  const step = stepOf(s, lure)
  const foul = censored ? MUD : BLOOD
  const red = censored ? 0 : [0, 0, 0.15, 0.5, 1, 0][step]
  return (
    <g ref={strike}>
      <clipPath id={def.id('watari-frame')}><rect width={W} height={H} rx={14} /></clipPath>
      <g clipPath={def.url('watari-frame')}>
        <Sky step={step} red={red} />
        <Bank step={step} red={red} />
        <River step={step} foul={foul} censored={censored} />
        <Rite step={step} foul={foul} censored={censored} />
        <Rain step={step} foul={censored ? '#8C8A84' : '#7E2A30'} />
      </g>
    </g>
  )
}

/** Água na frente das pernas dela e primeiro plano; com event, a susuki da frente também sente a rajada. */
export function WatariFront({ s, lure, event }: { s: number; lure: boolean; event?: DragonEvent | null }) {
  const def = useDef()
  const censored = useContext(Censored)
  const strike = useStrike(event)
  return (
    <g ref={strike}>
      <clipPath id={def.id('watari-front-frame')}><rect width={W} height={H} rx={14} /></clipPath>
      <g clipPath={def.url('watari-front-frame')}><Front step={stepOf(s, lure)} foul={censored ? MUD : BLOOD} censored={censored} /></g>
    </g>
  )
}
