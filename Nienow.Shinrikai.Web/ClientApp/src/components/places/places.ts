import type { ComponentType } from 'react'
import { Kinkakuji } from './kinkakuji/Kinkakuji'
import { Sagano } from './sagano/Sagano'
import type { Season } from './season'

export type Place = 'kinkakuji' | 'sagano'

/** Lugares da página Lugares: o desenho, que recebe a estação, e o texto do "?" (a história e a paisagem). */
export const PLACES: Record<Place, { name: string; local: string; Art: ComponentType<{ season: Season }>; history: string; landscape: string }> = {
  kinkakuji: {
    name: 'Kinkaku-ji',
    local: '金閣寺 · Kitayama, Quioto',
    Art: Kinkakuji,
    history:
      'O Pavilhão Dourado é o Shariden do Rokuon-ji, templo zen da escola Rinzai. Começou como a Kitayama-den, a vila de ' +
      'repouso que o xogum Ashikaga Yoshimitsu ergueu em 1397; com a morte dele, em 1408, virou templo, como ele pediu. ' +
      'Os três andares seguem três estilos: o térreo (Hōsui-in), de madeira natural e reboco branco, é o shinden das ' +
      'mansões da corte; o segundo (Chōon-dō), folheado a ouro, é o das casas dos samurais; o terceiro (Kukkyō-chō), ' +
      'dourado por dentro e por fora, com as janelas em sino, é o dos templos zen. No topo, uma fênix de bronze dourado.\n\n' +
      'Em 1950 um jovem monge noviço incendiou o pavilhão, episódio que Mishima Yukio contou no romance "O Templo do ' +
      'Pavilhão Dourado" (1956). Ele foi reconstruído em 1955 e recebeu a folha de ouro nova em 1987. Faz parte dos ' +
      'Monumentos Históricos da Antiga Quioto, Patrimônio Mundial desde 1994.',
    landscape:
      'O jardim é de passeio em volta do Kyōko-chi, o "lago espelho", que reflete o pavilhão inteiro quando a água está ' +
      'parada. Na água ficam a ilha Ashiwara, as ilhotas da tartaruga e do grou (votos de vida longa) e pedras doadas ' +
      'por senhores feudais, como as de Hosokawa, Hatakeyama e Akamatsu. Atrás, o monte Kinugasa entra na composição ' +
      'como paisagem emprestada (shakkei). Pinheiros podados, bordos, musgo e azaleias marcam as estações: o verde-novo ' +
      'e as cerejeiras da primavera, os nenúfares do verão, os bordos vermelhos do outono e, nos raros dias de neve, o ' +
      'ouro contra o branco.',
  },
  sagano: {
    name: 'Sagano Torokko',
    local: '嵯峨野トロッコ列車 · garganta do Hozu, Quioto',
    Art: Sagano,
    history:
      'O trem romântico de Sagano corre 7,3 km pelo antigo traçado da linha San\'in, aberto em 1899 ao longo do rio Hozu ' +
      'entre Saga e Kameoka. Quando a linha nova, eletrificada e em túneis retos, foi inaugurada em 1989, o trecho velho, ' +
      'colado à garganta, ficou sem uso; a JR Oeste o reabriu em 1991 como linha turística, a Sagano Kankō Tetsudō. São ' +
      'quatro estações (Torokko Saga, Torokko Arashiyama, Torokko Hozukyō e Torokko Kameoka) e uns 25 minutos de viagem ' +
      'a 25 km/h, devagar para olhar.\n\n' +
      'Os cinco vagões foram feitos de vagões de carga Toki 25000: vermelhos em cima, com a faixa amarela de desenho art ' +
      'déco embaixo, bancos de madeira e lâmpadas penduradas. O nº 5, "The Rich", não tem vidro nenhum. A locomotiva a ' +
      'diesel DE10 1104, de capô preto e cabine vermelha, fica sempre do lado de Saga: puxa rumo a Arashiyama e empurra ' +
      'rumo a Kameoka, quando o maquinista vai na cabine do vagão nº 1. Esse trem se aposenta no fim de 2026.',
    landscape:
      'Em Hozukyō a linha sai de um túnel de boca de tijolo vermelho, cruza o rio na ponte de treliça verde, de 85 m de ' +
      'vão, e para na estação sem funcionários, encravada entre dois túneis, onde tanukis de cerâmica de Shigaraki esperam ' +
      'na plataforma. Lá embaixo o Hozu corre verde-esmeralda entre pedras claras e corredeiras, e os barcos de madeira do ' +
      'Hozugawa kudari descem com três barqueiros: um rema na proa, um afasta o barco das pedras com a vara de bambu e um ' +
      'governa na popa. As encostas são de cedro, hinoki e pinheiro-vermelho, com bordos ao longo da linha: as cerejeiras ' +
      'silvestres da primavera, o verde fundo do verão, o túnel de bordos vermelhos do outono e, em dezembro, às vezes, a ' +
      'neve.',
  },
}
