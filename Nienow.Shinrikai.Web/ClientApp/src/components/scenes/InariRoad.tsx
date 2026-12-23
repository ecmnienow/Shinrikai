import type { DragonEvent } from '../monsters/Dragon'
import { Guardians } from './inari/Guardian'
import { Hills } from './inari/Hills'
import { Paddies } from './inari/Paddies'
import { Road } from './inari/Road'
import { Shrine } from './inari/Shrine'
import { Sky } from './inari/Sky'

/**
 * Estrada de campo numa noite de fim de setembro: céu estrelado e lua minguante entre nuvens, montes ao longe com o cortejo
 * das raposas atravessando o morro numa fila de lanternas (a noiva vai no kago), a vila, os arrozais colhidos refletindo a
 * lua, o morro de Inari com o senbon torii subindo até o santuário e as raposas de pedra guardando o portal. A cada faixa as
 * lanternas se apagam, as nuvens cobrem a lua e algo do portal se quebra; derrotada, amanhece. No ataque dela, as lanternas do
 * cortejo se inflamam e as velas ficam azuis. O primeiro plano (inari/Front) é desenhado à parte, por cima da criatura.
 */
export function InariRoad({ s, event }: { s: number; event: DragonEvent | null }) {
  return (
    <g className="inari">
      <Sky s={s} />
      <Hills s={s} event={event} />
      <Paddies s={s} />
      <Shrine s={s} event={event} />
      <Road s={s} event={event} />
      <Guardians s={s} event={event} />
    </g>
  )
}
