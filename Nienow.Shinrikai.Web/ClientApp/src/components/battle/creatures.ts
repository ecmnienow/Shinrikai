import type { ComponentType } from 'react'
import type { CreatureSetting } from '../../api/types'
import { Abaddon } from '../monsters/Abaddon'
import { AncientDragon } from '../monsters/AncientDragon'
import { BakeDanuki } from '../monsters/BakeDanuki'
import { BiomechDragon } from '../monsters/BiomechDragon'
import { BoneDragon } from '../monsters/BoneDragon'
import { ColourDragon } from '../monsters/ColourDragon'
import { CosmicDragon } from '../monsters/CosmicDragon'
import { CyberDragon } from '../monsters/CyberDragon'
import { CyberDragonII } from '../monsters/CyberDragonII'
import { CyberDragonIII } from '../monsters/CyberDragonIII'
import { DemonicDragon } from '../monsters/DemonicDragon'
import { Dracolich } from '../monsters/Dracolich'
import type { DragonEvent } from '../monsters/Dragon'
import { Gashadokuro } from '../monsters/Gashadokuro'
import { Hitotsume } from '../monsters/Hitotsume'
import { HoneOnna } from '../monsters/HoneOnna'
import { Jorogumo } from '../monsters/Jorogumo'
import { Kasha } from '../monsters/Kasha'
import { Kitsune } from '../monsters/Kitsune'
import { Nekomata } from '../monsters/Nekomata'
import { Ningyo } from '../monsters/Ningyo'
import { Nue } from '../monsters/Nue'
import { NureOnna } from '../monsters/NureOnna'
import { Oni } from '../monsters/Oni'
import { RedDragon } from '../monsters/RedDragon'
import { Ryu } from '../monsters/Ryu'
import { SteamDragon } from '../monsters/SteamDragon'
import { TamamoNoMae } from '../monsters/TamamoNoMae'
import { ThunderDragon } from '../monsters/ThunderDragon'
import { Ubume } from '../monsters/Ubume'
import { WindDragon } from '../monsters/WindDragon'
import { YukiOnna } from '../monsters/YukiOnna'
import { Zirnitra } from '../monsters/Zirnitra'

/**
 * Classificação de cada criatura, obrigatória em toda criatura nova. free: nada a censurar. scenes: livre, mas o desenho
 * se censura para quem não pode ver: troca as cenas pela versão vestida (ou menos macabra) quando recebe censored (ArtProps) e, no que for
 * só esconder, as camadas com a classe sensitive somem. adult: a criatura inteira é sensível, e quem não pode ver enfrenta
 * o dragão no lugar dela.
 */
export const RATINGS = { free: 'Livre', scenes: 'Cenas censuradas', adult: '18+' }
export type Rating = keyof typeof RATINGS

/**
 * Contrato de desenho das criaturas: vida, máximo e último evento; real troca o corpo SD pelo realista em quem tem os
 * dois; censored pede a versão sem conteúdo sensível (quem não pode vê-lo; UserInfo.seesSensitive).
 */
export interface ArtProps {
  hp: number
  max: number
  event: DragonEvent | null
  real?: boolean
  censored?: boolean
}

// Criaturas da batalha, com o mesmo contrato de desenho (vida, máximo e último evento). stages: quantos pontos de
// vida a prévia da página de criaturas dá a ela, um por estágio de dano (as 5 faixas, a isca e as faixas finais cabem
// em 12; o Hitotsume tem 16, os dragões cibernéticos 20 degraus, o Zirnitra, o ancestral, o biomecânico, o a vapor, o cósmico e o da Cor 24 e o Abadom 28).
// sound: tem sonoplastia, e a batalha mostra o botão de mudo.
export const CREATURES = {
  dragon: { name: 'Dragão (Beowulf)', Art: RedDragon, of: 'do dragão', won: 'Você derrotou o dragão!', lost: 'O dragão venceu esta rodada.', stages: 12, rating: 'free' },
  dracolich: { name: 'Dracolich (Níðhöggr)', Art: Dracolich, of: 'do dracolich', won: 'Você derrotou o dracolich!', lost: 'O dracolich venceu esta rodada.', stages: 12, rating: 'scenes' },
  boneDragon: { name: 'Dragão de ossos', Art: BoneDragon, of: 'do dragão de ossos', won: 'Você desmontou o dragão de ossos!', lost: 'O dragão de ossos venceu esta rodada.', stages: 12, rating: 'free' },
  cyberDragon: { name: 'Dragão cibernético', Art: CyberDragon, of: 'do dragão cibernético', won: 'Você desmontou o dragão cibernético!', lost: 'O dragão cibernético venceu esta rodada.', stages: 20, rating: 'free', sound: true },
  cyberDragonII: { name: 'Dragão cibernético II (Nigōki)', Art: CyberDragonII, of: 'do Nigōki', won: 'Você derrubou o Nigōki!', lost: 'O Nigōki venceu esta rodada.', stages: 20, rating: 'free', sound: true },
  cyberDragonIII: { name: 'Dragão cibernético III (Sangōki)', Art: CyberDragonIII, of: 'do Sangōki', won: 'Você desmontou o Sangōki!', lost: 'O Sangōki venceu esta rodada.', stages: 20, rating: 'free', sound: true },
  windDragon: { name: 'Dragão do vento (Ehécatl)', Art: WindDragon, of: 'do dragão do vento', won: 'Você acalmou o dragão do vento!', lost: 'O dragão do vento venceu esta rodada.', stages: 12, rating: 'free' },
  zirnitra: { name: 'Dragão demoníaco (Zirnitra)', Art: Zirnitra, of: 'do Zirnitra', won: 'Você derrotou o Zirnitra!', lost: 'O Zirnitra venceu esta rodada.', stages: 24, rating: 'free' },
  abaddon: { name: 'Dragão caído (Abadom)', Art: Abaddon, of: 'do Abadom', won: 'Você redimiu o Abadom!', lost: 'O Abadom venceu esta rodada.', stages: 28, rating: 'scenes' },
  ancientDragon: { name: 'Dragão ancestral', Art: AncientDragon, of: 'do dragão ancestral', won: 'Você derrotou o dragão ancestral!', lost: 'O dragão ancestral venceu esta rodada.', stages: 24, rating: 'free' },
  biomechDragon: { name: 'Dragão biomecânico', Art: BiomechDragon, of: 'do dragão biomecânico', won: 'Você desligou o dragão biomecânico!', lost: 'O dragão biomecânico venceu esta rodada.', stages: 24, rating: 'free' },
  steamDragon: { name: 'Dragão a vapor (Karakuri)', Art: SteamDragon, of: 'do dragão a vapor', won: 'Você parou o dragão a vapor!', lost: 'O dragão a vapor venceu esta rodada.', stages: 24, rating: 'free' },
  cosmicDragon: { name: 'Dragão cósmico (Cthulhu)', Art: CosmicDragon, of: 'do dragão cósmico', won: 'Você fez R’lyeh afundar de novo!', lost: 'O dragão cósmico venceu esta rodada.', stages: 24, rating: 'free' },
  colourDragon: { name: 'Dragão da Cor (Arkham)', Art: ColourDragon, of: 'do dragão da Cor', won: 'Você mandou a Cor de volta para o céu!', lost: 'O dragão da Cor venceu esta rodada.', stages: 24, rating: 'free' },
  kitsune: { name: 'Kitsune', Art: Kitsune, of: 'da kitsune', won: 'Você derrotou a kitsune!', lost: 'A kitsune venceu esta rodada.', stages: 12, rating: 'scenes' },
  gashadokuro: { name: 'Gashadokuro', Art: Gashadokuro, of: 'do gashadokuro', won: 'Você derrotou o gashadokuro!', lost: 'O gashadokuro venceu esta rodada.', stages: 12, rating: 'free' },
  ryu: { name: 'Ryū', Art: Ryu, of: 'do Ryū', won: 'Você derrotou o Ryū!', lost: 'O Ryū venceu esta rodada.', stages: 12, rating: 'free' },
  thunderDragon: { name: 'Dragão do trovão (Ikazuchi)', Art: ThunderDragon, of: 'do dragão do trovão', won: 'Você prendeu o dragão do trovão!', lost: 'O dragão do trovão venceu esta rodada.', stages: 12, rating: 'free' },
  bakeDanuki: { name: 'Bake-danuki', Art: BakeDanuki, of: 'do bake-danuki', won: 'Você derrotou o bake-danuki!', lost: 'O bake-danuki venceu esta rodada.', stages: 12, rating: 'free' },
  oni: { name: 'Oni', Art: Oni, of: 'do oni', won: 'Você derrotou o oni!', lost: 'O oni venceu esta rodada.', stages: 12, rating: 'free' },
  yukiOnna: { name: 'Yuki-onna', Art: YukiOnna, of: 'da yuki-onna', won: 'Você derrotou a yuki-onna!', lost: 'A yuki-onna venceu esta rodada.', stages: 12, rating: 'free' },
  demonicDragon: { name: 'Dragão demoníaco', Art: DemonicDragon, of: 'do dragão demoníaco', won: 'Você derrotou o dragão demoníaco!', lost: 'O dragão demoníaco venceu esta rodada.', stages: 12, rating: 'free' },
  tamamo: { name: 'Tamamo-no-Mae', Art: TamamoNoMae, of: 'da Tamamo-no-Mae', won: 'Você derrotou a Tamamo-no-Mae!', lost: 'A Tamamo-no-Mae venceu esta rodada.', stages: 12, rating: 'scenes' },
  jorogumo: { name: 'Jorōgumo', Art: Jorogumo, of: 'da jorōgumo', won: 'Você derrotou a jorōgumo!', lost: 'A jorōgumo venceu esta rodada.', stages: 12, rating: 'scenes' },
  nue: { name: 'Nue', Art: Nue, of: 'do nue', won: 'Você derrotou o nue!', lost: 'O nue venceu esta rodada.', stages: 12, rating: 'free' },
  kasha: { name: 'Nekomata (Kasha)', Art: Kasha, of: 'do kasha', won: 'Você expulsou o kasha!', lost: 'O kasha venceu esta rodada.', stages: 12, rating: 'scenes' },
  nekomata: { name: 'Nekomata (Totsuka)', Art: Nekomata, of: 'da nekomata', won: 'Você derrotou a nekomata!', lost: 'A nekomata venceu esta rodada.', stages: 12, rating: 'free' },
  nureOnna: { name: 'Nure-onna', Art: NureOnna, of: 'da nure-onna', won: 'Você derrotou a nure-onna!', lost: 'A nure-onna venceu esta rodada.', stages: 12, rating: 'scenes' },
  ubume: { name: 'Ubume', Art: Ubume, of: 'da ubume', won: 'Você libertou a ubume!', lost: 'A ubume venceu esta rodada.', stages: 12, rating: 'scenes' },
  honeOnna: { name: 'Hone-onna', Art: HoneOnna, of: 'da hone-onna', won: 'Você derrotou a hone-onna!', lost: 'A hone-onna venceu esta rodada.', stages: 12, rating: 'scenes' },
  ningyo: { name: 'Ningyo', Art: Ningyo, of: 'da ningyo', won: 'Você devolveu a ningyo ao mar!', lost: 'A ningyo venceu esta rodada.', stages: 12, rating: 'scenes' },
  hitotsume: { name: 'Mecha (Hitotsume)', Art: Hitotsume, of: 'do Hitotsume', won: 'Você derrubou o Hitotsume!', lost: 'O Hitotsume venceu esta rodada.', stages: 16, rating: 'free' },
} satisfies Record<string, { Art: ComponentType<ArtProps>; rating: Rating; [key: string]: unknown }>
export type Creature = keyof typeof CREATURES

/** Modalidades de estudo com batalha; o professor escolhe a criatura de cada uma. */
export const MODALITIES = { vocabulary: 'Estudo de vocabulário', kanji: 'Leitura de kanjis' }
/** Todas as criaturas, na ordem do administrador; as que ele ainda não ordenou vão no fim, na ordem do registro. */
export function orderedCreatures(settings: CreatureSetting[]): Creature[] {
  const order = new Map(settings.map((s) => [s.id, s.order]))
  const at = (c: Creature) => order.get(c) ?? Number.MAX_SAFE_INTEGER
  return (Object.keys(CREATURES) as Creature[]).sort((a, b) => at(a) - at(b))
}

export type Modality = keyof typeof MODALITIES

/** Criatura gravada para a modalidade; uma que não existe mais no cliente vira o dragão. */
export const toCreature = (key?: string): Creature => (key && key in CREATURES ? key as Creature : 'dragon')

export const artOf = (creature: Creature): ComponentType<ArtProps> => CREATURES[creature].Art

/**
 * Criatura que aparece de fato: a 18+ vira o dragão para quem não pode ver conteúdo sensível (UserInfo.seesSensitive). O
 * Rating explícito mantém a regra mesmo quando nenhuma criatura está classificada como adult.
 */
export const shownCreature = (creature: Creature, seesSensitive: boolean): Creature =>
  seesSensitive || (CREATURES[creature].rating as Rating) !== 'adult' ? creature : 'dragon'
