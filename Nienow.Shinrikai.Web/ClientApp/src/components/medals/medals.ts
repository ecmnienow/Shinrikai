import type { Creature } from '../battle/creatures'
import type { MedalDesign } from './Medal'
import { AbaddonEmblem, AbaddonOver } from './emblems/Abaddon'
import { AncientDragonEmblem, AncientDragonOver } from './emblems/AncientDragon'
import { BakeDanukiEmblem, BakeDanukiOver } from './emblems/BakeDanuki'
import { BiomechDragonEmblem, BiomechDragonOver } from './emblems/BiomechDragon'
import { BoneDragonEmblem, BoneDragonOver } from './emblems/BoneDragon'
import { ColourDragonEmblem, ColourDragonOver } from './emblems/ColourDragon'
import { CosmicDragonEmblem, CosmicDragonOver } from './emblems/CosmicDragon'
import { CyberDragonEmblem, CyberDragonOver } from './emblems/CyberDragon'
import { CyberDragonIIEmblem, CyberDragonIIOver } from './emblems/CyberDragonII'
import { CyberDragonIIIEmblem, CyberDragonIIIOver } from './emblems/CyberDragonIII'
import { DemonicDragonEmblem, DemonicDragonOver } from './emblems/DemonicDragon'
import { DracolichEmblem, DracolichOver } from './emblems/Dracolich'
import { DragonEmblem, DragonOver } from './emblems/Dragon'
import { EarthDragonEmblem, EarthDragonOver } from './emblems/EarthDragon'
import { GashadokuroEmblem, GashadokuroOver } from './emblems/Gashadokuro'
import { HitotsumeEmblem, HitotsumeOver } from './emblems/Hitotsume'
import { HoneOnnaEmblem } from './emblems/HoneOnna'
import { JorogumoEmblem, JorogumoOver } from './emblems/Jorogumo'
import { KashaEmblem, KashaOver } from './emblems/Kasha'
import { KitsuneEmblem } from './emblems/Kitsune'
import { NekomataEmblem, NekomataOver } from './emblems/Nekomata'
import { NingyoEmblem, NingyoOver } from './emblems/Ningyo'
import { NueEmblem, NueOver } from './emblems/Nue'
import { NureOnnaEmblem } from './emblems/NureOnna'
import { OniEmblem, OniOver } from './emblems/Oni'
import { RyuEmblem, RyuOver } from './emblems/Ryu'
import { SteamDragonEmblem, SteamDragonOver } from './emblems/SteamDragon'
import { TamamoEmblem, TamamoOver } from './emblems/Tamamo'
import { ThunderDragonEmblem, ThunderDragonOver } from './emblems/ThunderDragon'
import { UbumeEmblem } from './emblems/Ubume'
import { WelshDragonEmblem, WelshDragonOver } from './emblems/WelshDragon'
import { WindDragonEmblem, WindDragonOver } from './emblems/WindDragon'
import { YamahimeEmblem } from './emblems/Yamahime'
import { YukiOnnaEmblem } from './emblems/YukiOnna'
import { ZirnitraEmblem, ZirnitraOver } from './emblems/Zirnitra'

/**
 * Medalha de cada criatura, obrigatória em toda criatura nova. O relevo resume a essência dela num objeto ou gesto que se lê
 * em miniatura, sem nudez, sangue nem cadáver: aparece igual para todos, inclusive menores.
 */
export const MEDALS: Record<Creature, MedalDesign> = {
  dragon: { metal: 'gold', shape: 'scales', field: ['#2b5f73', '#050f18'], ribbon: ['#7d1414', '#eabf55', '#2a0505'], seal: '宝', kanji: '火竜', kana: 'かりゅう', motif: 'O dragão enrolado na taça de granadas cujo roubo o acordou', Emblem: DragonEmblem, Over: DragonOver },
  dracolich: { metal: 'iron', shape: 'scales', field: ['#23694f', '#04140f'], ribbon: ['#12382c', '#8fb39c', '#04140f'], seal: '根', kanji: '冥府の竜', kana: 'めいふのりゅう', motif: 'Níðhöggr roendo a raiz de Yggdrasil, a árvore do mundo', Emblem: DracolichEmblem, Over: DracolichOver },
  boneDragon: { metal: 'bone', shape: 'scales', field: ['#2f6b45', '#07140d'], ribbon: ['#e0d5b4', '#2f6b45', '#443c28'], seal: '魂', kanji: '骨の竜', kana: 'ほねのりゅう', motif: 'O crânio que a alma verde mantém de pé', Emblem: BoneDragonEmblem, Over: BoneDragonOver },
  cyberDragon: { metal: 'iron', shape: 'gear', field: ['#12556b', '#03090f'], ribbon: ['#14171d', '#35d6ee', '#6d7683'], seal: '壱', kanji: '壱号機', kana: 'いちごうき', motif: 'O visor ciano da primeira máquina da fábrica', Emblem: CyberDragonEmblem, Over: CyberDragonOver },
  cyberDragonII: { metal: 'silver', shape: 'gear', field: ['#3d5673', '#0a0f18'], ribbon: ['#7a8494', '#2f86ff', '#14171d'], seal: '弐', kanji: '弐号機', kana: 'にごうき', motif: 'Os dois reatores azuis e a asa de membrana do Nigōki', Emblem: CyberDragonIIEmblem, Over: CyberDragonIIOver },
  cyberDragonIII: { metal: 'silver', shape: 'gear', field: ['#27508f', '#060b1c'], ribbon: ['#14171d', '#c3cbd6', '#2f86ff'], seal: '参', kanji: '参号機', kana: 'さんごうき', motif: 'O Sangōki de boca aberta, carregando o disparo', Emblem: CyberDragonIIIEmblem, Over: CyberDragonIIIOver },
  windDragon: { metal: 'gold', shape: 'scales', field: ['#f4b45c', '#5e1c30'], ribbon: ['#1f4fa6', '#22a6cc', '#eabf55'], seal: '風', kanji: '風の竜', kana: 'かぜのりゅう', motif: 'A serpente emplumada saindo da concha-trompete de Ehécatl', Emblem: WindDragonEmblem, Over: WindDragonOver },
  zirnitra: { metal: 'bronze', shape: 'scales', field: ['#5a3392', '#0d0620'], ribbon: ['#1b0d33', '#c98a4b', '#9a5cff'], seal: '魔', kanji: '魔術の竜', kana: 'まじゅつのりゅう', motif: 'O dragão negro da feitiçaria no altar de Rethra, com as runas acesas', Emblem: ZirnitraEmblem, Over: ZirnitraOver },
  abaddon: { metal: 'silver', shape: 'scales', field: ['#8a2416', '#120304'], ribbon: ['#1a1112', '#b3200f', '#faf7ef'], seal: '翼', kanji: '堕天の竜', kana: 'だてんのりゅう', motif: 'As seis asas que vão do negro ao branco e a chave do abismo', Emblem: AbaddonEmblem, Over: AbaddonOver },
  ancientDragon: { metal: 'iron', shape: 'scales', field: ['#6e2a3c', '#10060c'], ribbon: ['#3a414c', '#c4203a', '#14060a'], seal: '古', kanji: '古竜', kana: 'こりゅう', motif: 'As duas cabeças de pedra e, no lugar da terceira, o raio carmesim', Emblem: AncientDragonEmblem, Over: AncientDragonOver },
  biomechDragon: { metal: 'silver', shape: 'gear', field: ['#46605a', '#080c0b'], ribbon: ['#1b2321', '#9adfd0', '#6d7683'], seal: '機', kanji: '生体機械の竜', kana: 'せいたいきかいのりゅう', motif: 'O crânio alongado ligado à nave por vértebras e mangueiras', Emblem: BiomechDragonEmblem, Over: BiomechDragonOver },
  steamDragon: { metal: 'copper', shape: 'gear', field: ['#6e4767', '#180b19'], ribbon: ['#5a2c16', '#eabf55', '#1d1007'], seal: '汽', kanji: '蒸気の竜', kana: 'じょうきのりゅう', motif: 'O dragão de latão em volta do relógio de mil anos', Emblem: SteamDragonEmblem, Over: SteamDragonOver },
  cosmicDragon: { metal: 'jade', shape: 'scales', field: ['#24705f', '#04110f'], ribbon: ['#0c2a24', '#7dbf9a', '#c9b35a'], seal: '淵', kanji: '深淵の竜', kana: 'しんえんのりゅう', motif: 'O ídolo de tentáculos de R’lyeh, sob o alinhamento das estrelas', Emblem: CosmicDragonEmblem, Over: CosmicDragonOver },
  colourDragon: { metal: 'silver', shape: 'scales', field: ['#7f3a96', '#120818'], ribbon: ['#3b3642', '#d86be0', '#7af0c4'], seal: '彩', kanji: '異彩の竜', kana: 'いさいのりゅう', motif: 'O dragão de galhada sobre o meteorito aberto e o glóbulo de uma cor que não está no espectro', Emblem: ColourDragonEmblem, Over: ColourDragonOver },
  kitsune: { metal: 'gold', shape: 'lobes', field: ['#3a52b4', '#0a0f33'], ribbon: ['#b3281d', '#f6efe6', '#eabf55'], seal: '狐', kanji: '狐', kana: 'きつね', motif: 'A máscara da raposa de Inari e a joia onde ela guarda a alma', Emblem: KitsuneEmblem },
  gashadokuro: { metal: 'bone', shape: 'lobes', field: ['#334d7a', '#060a17'], ribbon: ['#1b2540', '#e0d5b4', '#7a1b1b'], seal: '餓', kanji: '餓者髑髏', kana: 'がしゃどくろ', motif: 'O esqueleto gigante que espia por cima do palácio de Sōma', Emblem: GashadokuroEmblem, Over: GashadokuroOver },
  ryu: { metal: 'gold', shape: 'scales', field: ['#2a7fc0', '#061a38'], ribbon: ['#134a8a', '#ffffff', '#eabf55'], seal: '龍', kanji: '龍', kana: 'りゅう', motif: 'Ryūjin enrolado na joia da maré, acima das ondas', Emblem: RyuEmblem, Over: RyuOver },
  thunderDragon: { metal: 'gold', shape: 'scales', field: ['#6a57b5', '#120c2c'], ribbon: ['#2c2160', '#ffd84a', '#c4203a'], seal: '雷', kanji: '雷の竜', kana: 'いかずちのりゅう', motif: 'O trovão preso na fenda da lápide de Sugaru', Emblem: ThunderDragonEmblem, Over: ThunderDragonOver },
  earthDragon: { metal: 'bronze', shape: 'scales', field: ['#3f7274', '#071417'], ribbon: ['#2c3325', '#b0502f', '#d9d2b0'], seal: '震', kanji: '地震の竜', kana: 'じしんのりゅう', motif: 'O dragão que faz a terra tremer rompendo o chão, que se abre em lajes em volta dele', Emblem: EarthDragonEmblem, Over: EarthDragonOver },
  welshDragon: { metal: 'copper', shape: 'scales', field: ['#3d4f63', '#0b0d14'], ribbon: ['#7a1230', '#e8dcc0', '#d9a441'], seal: '赤', kanji: '赤い竜', kana: 'あかいりゅう', motif: 'O dragão vermelho que dormia na lagoa e parte ao meio a torre de Vortigern', Emblem: WelshDragonEmblem, Over: WelshDragonOver },
  bakeDanuki: { metal: 'copper', shape: 'lobes', field: ['#35805a', '#0a1f16'], ribbon: ['#2a5a40', '#e8d9a8', '#7a3c1c'], seal: '狸', kanji: '化け狸', kana: 'ばけだぬき', motif: 'A chaleira do templo Morin-ji que criou cabeça e cauda de tanuki', Emblem: BakeDanukiEmblem, Over: BakeDanukiOver },
  oni: { metal: 'iron', shape: 'lobes', field: ['#5d6f94', '#0a0f1c'], ribbon: ['#14171d', '#c42a1f', '#eabf55'], seal: '鬼', kanji: '鬼', kana: 'おに', motif: 'Shuten-dōji, o oni do monte Ōe, com o kanabō e a tigela de saquê', Emblem: OniEmblem, Over: OniOver },
  yukiOnna: { metal: 'silver', shape: 'lobes', field: ['#5f9fd0', '#0d2546'], ribbon: ['#e8f4ff', '#5f9fd0', '#16385f'], seal: '雪', kanji: '雪女', kana: 'ゆきおんな', motif: 'O sopro gelado que apaga a lamparina da cabana', Emblem: YukiOnnaEmblem },
  demonicDragon: { metal: 'iron', shape: 'scales', field: ['#b34214', '#1c0502'], ribbon: ['#1c0502', '#ff7a1f', '#3a414c'], seal: '焔', kanji: '魔竜', kana: 'まりゅう', motif: 'Os chifres em meia-lua e o rugido de lava', Emblem: DemonicDragonEmblem, Over: DemonicDragonOver },
  tamamo: { metal: 'gold', shape: 'lobes', field: ['#7d3482', '#1a0722'], ribbon: ['#5a1f5e', '#eabf55', '#f6efe6'], seal: '玉', kanji: '玉藻前', kana: 'たまものまえ', motif: 'As nove caudas abertas sobre a Sesshō-seki, a pedra da morte', Emblem: TamamoEmblem, Over: TamamoOver },
  jorogumo: { metal: 'gold', shape: 'lobes', field: ['#26736c', '#051c1e'], ribbon: ['#123c3a', '#eabf55', '#c4203a'], seal: '糸', kanji: '絡新婦', kana: 'じょろうぐも', motif: 'A aranha-jorō na teia dourada, diante da cachoeira de Jōren', Emblem: JorogumoEmblem, Over: JorogumoOver },
  nue: { metal: 'iron', shape: 'lobes', field: ['#474e86', '#0a0b1e'], ribbon: ['#1b1d38', '#c98a4b', '#f6efe6'], seal: '鵺', kanji: '鵺', kana: 'ぬえ', motif: 'A quimera na nuvem negra e a flecha de Yorimasa', Emblem: NueEmblem, Over: NueOver },
  kasha: { metal: 'iron', shape: 'lobes', field: ['#565d78', '#0b0a14'], ribbon: ['#14171d', '#ff7a1f', '#6d7683'], seal: '車', kanji: '火車', kana: 'かしゃ', motif: 'A roda em chamas que o gato demônio puxa pela tempestade', Emblem: KashaEmblem, Over: KashaOver },
  nekomata: { metal: 'bronze', shape: 'lobes', field: ['#3f5590', '#0b1230'], ribbon: ['#1f3f6b', '#f6efe6', '#c98a4b'], seal: '猫', kanji: '猫又', kana: 'ねこまた', motif: 'A gata Tora dançando com o tenugui na cabeça e as duas caudas', Emblem: NekomataEmblem, Over: NekomataOver },
  nureOnna: { metal: 'silver', shape: 'lobes', field: ['#4c6e92', '#0a1526'], ribbon: ['#123247', '#c3cbd6', '#c4203a'], seal: '濡', kanji: '濡女', kana: 'ぬれおんな', motif: 'A serpente do mar enrolada no pente de laca, na chuva de Iwami', Emblem: NureOnnaEmblem },
  ubume: { metal: 'silver', shape: 'lobes', field: ['#475d9c', '#0b1026'], ribbon: ['#39476f', '#f6efe6', '#c4392b'], seal: '母', kanji: '産女', kana: 'うぶめ', motif: 'O Jizō de babador vermelho que acolhe a criança no vau de Watari', Emblem: UbumeEmblem },
  yamahime: { metal: 'jade', shape: 'lobes', field: ['#3a7f47', '#08190c'], ribbon: ['#1f4a2a', '#f6efe6', '#14171d'], seal: '山', kanji: '山姫', kana: 'やまひめ', motif: 'De costas, ela penteia o cabelo que desce a serra como uma cachoeira', Emblem: YamahimeEmblem },
  honeOnna: { metal: 'bronze', shape: 'lobes', field: ['#8a3860', '#1c0714'], ribbon: ['#4a1730', '#f4a9bf', '#c98a4b'], seal: '灯', kanji: '骨女', kana: 'ほねおんな', motif: 'A lanterna de peônia que ela leva nas noites de Obon', Emblem: HoneOnnaEmblem },
  ningyo: { metal: 'jade', shape: 'lobes', field: ['#2490ae', '#052638'], ribbon: ['#0f5a73', '#ffffff', '#7dbf9a'], seal: '寿', kanji: '人魚', kana: 'にんぎょ', motif: 'A cauda que mergulha entre as camélias brancas da monja de oitocentos anos', Emblem: NingyoEmblem, Over: NingyoOver },
  hitotsume: { metal: 'iron', shape: 'gear', field: ['#5c6e44', '#10150b'], ribbon: ['#3b4a2c', '#c4392b', '#14171d'], seal: '眼', kanji: '一つ目', kana: 'ひとつめ', motif: 'O olho único aceso sob o jingasa, com a bandeira da unidade', Emblem: HitotsumeEmblem, Over: HitotsumeOver },
}
