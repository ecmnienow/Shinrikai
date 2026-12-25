import type { ComponentType } from 'react'
import type { CreatureSetting } from '../../api/types'
import { lazyArt } from '../lazyArt'
import type { DragonEvent } from '../monsters/Dragon'
// A base vem antes das folhas das criaturas, que mudam o que ela define com seletores do mesmo peso.
import '../monsters/Dragon.css'

const Abaddon = lazyArt(() => Promise.all([import('../monsters/Abaddon').then((m) => m.Abaddon), import('../monsters/Abaddon.css'), import('../scenes/Cocytus.css'), import('../scenes/Purgatorio.css')]))
const AncientDragon = lazyArt(() => Promise.all([import('../monsters/AncientDragon').then((m) => m.AncientDragon), import('../monsters/AncientDragon.css'), import('../scenes/SkyRuins.css')]))
const BakeDanuki = lazyArt(() => Promise.all([import('../monsters/BakeDanuki').then((m) => m.BakeDanuki), import('../monsters/BakeDanuki.css'), import('../scenes/Shojoji.css')]))
const BiomechDragon = lazyArt(() => Promise.all([import('../monsters/BiomechDragon').then((m) => m.BiomechDragon), import('../monsters/BiomechDragon.css'), import('../scenes/BiomechNave.css')]))
const BoneDragon = lazyArt(() => Promise.all([import('../monsters/BoneDragon').then((m) => m.BoneDragon), import('../monsters/BoneDragon.css'), import('../scenes/Graveyard.css')]))
const ColourDragon = lazyArt(() => Promise.all([import('../monsters/ColourDragon').then((m) => m.ColourDragon), import('../monsters/ColourDragon.css'), import('../scenes/Gardner.css')]))
const CosmicDragon = lazyArt(() => Promise.all([import('../monsters/CosmicDragon').then((m) => m.CosmicDragon), import('../monsters/CosmicDragon.css'), import('../scenes/Rlyeh.css')]))
const CyberDragon = lazyArt(() => Promise.all([import('../monsters/CyberDragon').then((m) => m.CyberDragon), import('../monsters/CyberDragon.css'), import('../monsters/BoneDragon.css')]))
const CyberDragonII = lazyArt(() => Promise.all([import('../monsters/CyberDragonII').then((m) => m.CyberDragonII), import('../monsters/CyberDragonII.css'), import('../scenes/Hangar.css')]))
const CyberDragonIII = lazyArt(() => Promise.all([import('../monsters/CyberDragonIII').then((m) => m.CyberDragonIII), import('../monsters/CyberDragonIII.css'), import('../monsters/CyberDragon.css'), import('../monsters/BoneDragon.css')]))
const DemonicDragon = lazyArt(() => Promise.all([import('../monsters/DemonicDragon').then((m) => m.DemonicDragon), import('../monsters/DemonicDragon.css'), import('../scenes/Pandemonium.css')]))
const Dracolich = lazyArt(() => Promise.all([import('../monsters/Dracolich').then((m) => m.Dracolich), import('../monsters/Dracolich.css'), import('../scenes/Nastrond.css')]))
const EarthDragon = lazyArt(() => Promise.all([import('../monsters/EarthDragon').then((m) => m.EarthDragon), import('../monsters/EarthDragon.css'), import('../monsters/earth/load').then((m) => m.loadCast())]))
const Gashadokuro = lazyArt(() => Promise.all([import('../monsters/Gashadokuro').then((m) => m.Gashadokuro), import('../monsters/Gashadokuro.css'), import('../scenes/SomaPalace.css')]))
const Hitotsume = lazyArt(() => Promise.all([import('../monsters/Hitotsume').then((m) => m.Hitotsume), import('../monsters/Hitotsume.css'), import('../scenes/Colony.css')]))
const HoneOnna = lazyArt(() => Promise.all([import('../monsters/HoneOnna').then((m) => m.HoneOnna), import('../monsters/HoneOnna.css'), import('../scenes/Nezu.css')]))
const Jorogumo = lazyArt(() => Promise.all([import('../monsters/Jorogumo').then((m) => m.Jorogumo), import('../monsters/Jorogumo.css'), import('../scenes/JorenFalls.css')]))
const Kasha = lazyArt(() => Promise.all([import('../monsters/Kasha').then((m) => m.Kasha), import('../monsters/Kasha.css'), import('../scenes/Nobeokuri.css')]))
const Kitsune = lazyArt(() => Promise.all([import('../monsters/Kitsune').then((m) => m.Kitsune), import('../monsters/Kitsune.css'), import('../scenes/InariRoad.css')]))
const Nekomata = lazyArt(() => Promise.all([import('../monsters/Nekomata').then((m) => m.Nekomata), import('../monsters/Nekomata.css'), import('../scenes/Odoriba.css')]))
const Ningyo = lazyArt(() => Promise.all([import('../monsters/Ningyo').then((m) => m.Ningyo), import('../monsters/Ningyo.css'), import('../scenes/Wakasa.css')]))
const Nue = lazyArt(() => Promise.all([import('../monsters/Nue').then((m) => m.Nue), import('../monsters/Nue.css'), import('../scenes/Seiryoden.css')]))
const NureOnna = lazyArt(() => Promise.all([import('../monsters/NureOnna').then((m) => m.NureOnna), import('../monsters/NureOnna.css'), import('../scenes/IwamiShore.css')]))
const Oni = lazyArt(() => Promise.all([import('../monsters/Oni').then((m) => m.Oni), import('../monsters/Oni.css'), import('../scenes/Oeyama.css')]))
const RedDragon = lazyArt(() => Promise.all([import('../monsters/RedDragon').then((m) => m.RedDragon), import('../monsters/RedDragon.css'), import('../scenes/Barrow.css'), import('../scenes/Geatland.css')]))
const Ryu = lazyArt(() => Promise.all([import('../monsters/Ryu').then((m) => m.Ryu), import('../monsters/Ryu.css'), import('../scenes/Itsukushima.css')]))
const SteamDragon = lazyArt(() => Promise.all([import('../monsters/SteamDragon').then((m) => m.SteamDragon), import('../monsters/SteamDragon.css'), import('../scenes/Ginza.css'), import('../monsters/BoneDragon.css')]))
const TamamoNoMae = lazyArt(() => Promise.all([import('../monsters/TamamoNoMae').then((m) => m.TamamoNoMae), import('../monsters/TamamoNoMae.css'), import('../scenes/ImperialGarden.css')]))
const ThunderDragon = lazyArt(() => Promise.all([import('../monsters/ThunderDragon').then((m) => m.ThunderDragon), import('../monsters/ThunderDragon.css'), import('../scenes/Asuka.css'), import('../monsters/Ryu.css'), import('../scenes/Itsukushima.css')]))
const Ubume = lazyArt(() => Promise.all([import('../monsters/Ubume').then((m) => m.Ubume), import('../monsters/Ubume.css')]))
const WelshDragon = lazyArt(() => Promise.all([import('../monsters/WelshDragon').then((m) => m.WelshDragon), import('../monsters/WelshDragon.css'), import('../monsters/welsh/load').then((m) => m.loadCast())]))
const WindDragon = lazyArt(() => Promise.all([import('../monsters/WindDragon').then((m) => m.WindDragon), import('../monsters/WindDragon.css'), import('../scenes/Teotihuacan.css')]))
const Yamahime = lazyArt(() => Promise.all([import('../monsters/Yamahime').then((m) => m.Yamahime), import('../monsters/Yamahime.css'), import('../monsters/yama/Skirt.css'), import('../monsters/yama/Strikes.css'), import('../scenes/Shiratani.css')]))
const YukiOnna = lazyArt(() => Promise.all([import('../monsters/YukiOnna').then((m) => m.YukiOnna), import('../monsters/YukiOnna.css'), import('../scenes/SnowPass.css')]))
const Zirnitra = lazyArt(() => Promise.all([import('../monsters/Zirnitra').then((m) => m.Zirnitra), import('../monsters/Zirnitra.css'), import('../scenes/Rethra.css')]))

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
// em 12; o Hitotsume, o dragão da terra e o de Gales têm 16, os dragões cibernéticos 20 degraus, o Zirnitra, o ancestral, o biomecânico, o a vapor, o cósmico e o da Cor 24 e o Abadom 28).
export const CREATURES = {
  dragon: { name: 'Dragão (Beowulf)', Art: RedDragon, of: 'do dragão', won: 'Você derrotou o dragão!', lost: 'O dragão venceu esta rodada.', stages: 12, rating: 'free' },
  dracolich: { name: 'Dracolich (Níðhöggr)', Art: Dracolich, of: 'do dracolich', won: 'Você derrotou o dracolich!', lost: 'O dracolich venceu esta rodada.', stages: 12, rating: 'scenes' },
  boneDragon: { name: 'Dragão de ossos', Art: BoneDragon, of: 'do dragão de ossos', won: 'Você desmontou o dragão de ossos!', lost: 'O dragão de ossos venceu esta rodada.', stages: 12, rating: 'free' },
  cyberDragon: { name: 'Dragão cibernético', Art: CyberDragon, of: 'do dragão cibernético', won: 'Você desmontou o dragão cibernético!', lost: 'O dragão cibernético venceu esta rodada.', stages: 20, rating: 'free' },
  cyberDragonII: { name: 'Dragão cibernético II (Nigōki)', Art: CyberDragonII, of: 'do Nigōki', won: 'Você derrubou o Nigōki!', lost: 'O Nigōki venceu esta rodada.', stages: 20, rating: 'free' },
  cyberDragonIII: { name: 'Dragão cibernético III (Sangōki)', Art: CyberDragonIII, of: 'do Sangōki', won: 'Você desmontou o Sangōki!', lost: 'O Sangōki venceu esta rodada.', stages: 20, rating: 'free' },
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
  earthDragon: { name: 'Dragão da terra (Jishin)', Art: EarthDragon, of: 'do dragão da terra', won: 'Você derrotou o dragão da terra!', lost: 'O dragão da terra venceu esta rodada.', stages: 16, rating: 'free' },
  welshDragon: { name: 'Dragão de Gales (Y Ddraig Goch)', Art: WelshDragon, of: 'do dragão de Gales', won: 'Você fez o dragão de Gales dormir de novo!', lost: 'O dragão de Gales venceu esta rodada.', stages: 16, rating: 'free' },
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
  yamahime: { name: 'Yamahime', Art: Yamahime, of: 'da yamahime', won: 'Você calou a yamahime!', lost: 'A yamahime venceu esta rodada.', stages: 12, rating: 'scenes' },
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
