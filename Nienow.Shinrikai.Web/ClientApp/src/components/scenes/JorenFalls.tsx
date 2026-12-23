import type { DragonEvent } from '../monsters/Dragon'
import { Brood, BROOD_DEFS } from './joren/Brood'
import { Cliff, CLIFF_DEFS } from './joren/Cliff'
import { Dawn, DAWN_DEFS } from './joren/Dawn'
import { Falls, FALLS_DEFS } from './joren/Falls'
import { Front, FRONT_DEFS } from './joren/Front'
import { Ground, GROUND_DEFS } from './joren/Ground'
import { Grove, GROVE_DEFS } from './joren/Grove'
import { Higanbana, LILY_DEFS } from './joren/Higanbana'
import { H, joren, W } from './joren/layout'
import { Pool, POOL_DEFS } from './joren/Pool'
import { Range, RANGE_DEFS } from './joren/Range'
import { Sky, SKY_DEFS } from './joren/Sky'
import { Wasabi, WASABI_DEFS } from './joren/Wasabi'
import { Webs, WEB_DEFS } from './joren/Webs'
import { Woodcutter, STUMP_DEFS } from './joren/Woodcutter'

/**
 * Cenário da Jorōgumo (lenda em lore.ts): a cachoeira de Jōren, em Izu, numa noite de fim de setembro, com as partes em
 * joren/, na ordem de pintura: céu, serra de Amagi, terraços de wasabi, paredões de basalto, queda, chão, poço, cedros,
 * teias, rastro do lenhador, higanbana e as aranhinhas de fogo de Sekien; a moldura da frente (JorenFront) passa por cima
 * dela.
 *
 * Na isca o toco ainda está à beira do poço, com os fios enrolados e o machado cravado, e as luzinhas parecem vaga-lumes.
 * Quando ela se revela, o toco é puxado para a água, a voz sai da névoa, os casulos aparecem nos cedros e as luzinhas
 * mostram que são aranhas. A cada faixa uma teia rasga, mais filhotes descem pelos fios, a névoa engrossa e mais lírios
 * são pisoteados. Derrotada, amanhece. No ataque dela as teias tremem; no golpe do aluno, o poço espirra.
 */
export function JorenFalls({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const state = joren(s, lure)
  return (
    <g>
      <defs>
        {SKY_DEFS}
        {RANGE_DEFS}
        {CLIFF_DEFS}
        {FALLS_DEFS}
        {POOL_DEFS}
        {WASABI_DEFS}
        {GROVE_DEFS}
        {GROUND_DEFS}
        {LILY_DEFS}
        {STUMP_DEFS}
        {WEB_DEFS}
        {BROOD_DEFS}
        {DAWN_DEFS}
        {FRONT_DEFS}
        <clipPath id="joren-frame"><rect width={W} height={H} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#joren-frame)">
        <Sky {...state} />
        <Range {...state} />
        <Wasabi {...state} />
        <Cliff {...state} />
        <Falls {...state} />
        <Ground {...state} />
        <Pool {...state} event={event} />
        <Grove {...state} />
        {state.dawn && <Dawn {...state} />}
        <Webs {...state} event={event} />
        <Woodcutter {...state} />
        <Higanbana {...state} />
        <Brood {...state} />
      </g>
    </g>
  )
}

/** O que passa na frente dela: a moldura do primeiro plano e a névoa rasteira. */
export const JorenFront = ({ s, lure }: { s: number; lure: boolean }) => (
  <g clipPath="url(#joren-frame)">
    <Front {...joren(s, lure)} />
  </g>
)
