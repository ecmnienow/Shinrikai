import { BakeDanuki } from './BakeDanuki'
import { BoneDragon } from './BoneDragon'
import { CyberDragon } from './CyberDragon'
import { DemonicDragon } from './DemonicDragon'
import { Dracolich } from './Dracolich'
import { Gashadokuro } from './Gashadokuro'
import { Jorogumo } from './Jorogumo'
import { Kitsune } from './Kitsune'
import { Nue } from './Nue'
import { NureOnna } from './NureOnna'
import { Oni } from './Oni'
import { RedDragon } from './RedDragon'
import { Ryu } from './Ryu'
import { TamamoNoMae } from './TamamoNoMae'
import { WindDragon } from './WindDragon'
import { YukiOnna } from './YukiOnna'

// Criaturas da batalha, com o mesmo contrato de desenho (vida, máximo e último evento). stages: quantos pontos de
// vida a prévia da página de criaturas dá a ela, um por estágio de dano (as 5 faixas, a isca e as faixas finais cabem
// em 12; o dragão cibernético tem 20 degraus).
export const CREATURES = {
  dragon: { name: 'Dragão', Art: RedDragon, of: 'do dragão', won: 'Você derrotou o dragão!', lost: 'O dragão venceu esta rodada.', stages: 12 },
  dracolich: { name: 'Dracolich (Níðhöggr)', Art: Dracolich, of: 'do dracolich', won: 'Você derrotou o dracolich!', lost: 'O dracolich venceu esta rodada.', stages: 12 },
  boneDragon: { name: 'Dragão de ossos', Art: BoneDragon, of: 'do dragão de ossos', won: 'Você desmontou o dragão de ossos!', lost: 'O dragão de ossos venceu esta rodada.', stages: 12 },
  cyberDragon: { name: 'Dragão cibernético', Art: CyberDragon, of: 'do dragão cibernético', won: 'Você desmontou o dragão cibernético!', lost: 'O dragão cibernético venceu esta rodada.', stages: 20 },
  windDragon: { name: 'Dragão do vento (Ehécatl)', Art: WindDragon, of: 'do dragão do vento', won: 'Você acalmou o dragão do vento!', lost: 'O dragão do vento venceu esta rodada.', stages: 12 },
  kitsune: { name: 'Kitsune', Art: Kitsune, of: 'da kitsune', won: 'Você derrotou a kitsune!', lost: 'A kitsune venceu esta rodada.', stages: 12 },
  gashadokuro: { name: 'Gashadokuro', Art: Gashadokuro, of: 'do gashadokuro', won: 'Você derrotou o gashadokuro!', lost: 'O gashadokuro venceu esta rodada.', stages: 12 },
  ryu: { name: 'Ryū', Art: Ryu, of: 'do Ryū', won: 'Você derrotou o Ryū!', lost: 'O Ryū venceu esta rodada.', stages: 12 },
  bakeDanuki: { name: 'Bake-danuki', Art: BakeDanuki, of: 'do bake-danuki', won: 'Você derrotou o bake-danuki!', lost: 'O bake-danuki venceu esta rodada.', stages: 12 },
  oni: { name: 'Oni', Art: Oni, of: 'do oni', won: 'Você derrotou o oni!', lost: 'O oni venceu esta rodada.', stages: 12 },
  yukiOnna: { name: 'Yuki-onna', Art: YukiOnna, of: 'da yuki-onna', won: 'Você derrotou a yuki-onna!', lost: 'A yuki-onna venceu esta rodada.', stages: 12 },
  demonicDragon: { name: 'Dragão demoníaco', Art: DemonicDragon, of: 'do dragão demoníaco', won: 'Você derrotou o dragão demoníaco!', lost: 'O dragão demoníaco venceu esta rodada.', stages: 12 },
  tamamo: { name: 'Tamamo-no-Mae', Art: TamamoNoMae, of: 'da Tamamo-no-Mae', won: 'Você derrotou a Tamamo-no-Mae!', lost: 'A Tamamo-no-Mae venceu esta rodada.', stages: 12 },
  jorogumo: { name: 'Jorōgumo', Art: Jorogumo, of: 'da jorōgumo', won: 'Você derrotou a jorōgumo!', lost: 'A jorōgumo venceu esta rodada.', stages: 12 },
  nue: { name: 'Nue', Art: Nue, of: 'do nue', won: 'Você derrotou o nue!', lost: 'O nue venceu esta rodada.', stages: 12 },
  nureOnna: { name: 'Nure-onna', Art: NureOnna, of: 'da nure-onna', won: 'Você derrotou a nure-onna!', lost: 'A nure-onna venceu esta rodada.', stages: 12 },
}
export type Creature = keyof typeof CREATURES

/** Modalidades de estudo com batalha; o administrador escolhe a criatura de cada uma. */
export const MODALITIES = { vocabulary: 'Estudo de vocabulário', kanji: 'Leitura de kanjis' }
export type Modality = keyof typeof MODALITIES

/** Criatura gravada para a modalidade; uma que não existe mais no cliente vira o dragão. */
export const toCreature = (key?: string): Creature => (key && key in CREATURES ? key as Creature : 'dragon')
