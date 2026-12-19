import type { ComponentType } from 'react'
import { Kinkakuji } from './kinkakuji/Kinkakuji'
import type { Season } from './season'

export type Place = 'kinkakuji'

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
}
