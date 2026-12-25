import type { ComponentType } from 'react'
import { lazyArt } from '../lazyArt'
import './places.css'
import type { Season } from './season'

const Caxias = lazyArt(() => Promise.all([import('./caxias/Caxias').then((m) => m.Caxias), import('./caxias/Caxias.css')]))
const Fluelen = lazyArt(() => Promise.all([import('./fluelen/Fluelen').then((m) => m.Fluelen), import('./fluelen/Fluelen.css')]))
const Fushimi = lazyArt(() => Promise.all([import('./fushimi/Fushimi').then((m) => m.Fushimi), import('./fushimi/Fushimi.css')]))
const Kinkakuji = lazyArt(() => Promise.all([import('./kinkakuji/Kinkakuji').then((m) => m.Kinkakuji), import('./kinkakuji/Kinkakuji.css')]))
const Kiyomizu = lazyArt(() => Promise.all([import('./kiyomizu/Kiyomizu').then((m) => m.Kiyomizu), import('./kiyomizu/Kiyomizu.css')]))
const Sagano = lazyArt(() => Promise.all([import('./sagano/Sagano').then((m) => m.Sagano), import('./sagano/Sagano.css')]))
const Yakushima = lazyArt(() => Promise.all([import('./yakushima/Yakushima').then((m) => m.Yakushima), import('./yakushima/Yakushima.css')]))

export type Place = 'kinkakuji' | 'sagano' | 'kiyomizu' | 'fushimi' | 'fluelen' | 'caxias' | 'yakushima'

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
  kiyomizu: {
    name: 'Kiyomizu-dera',
    local: '清水寺 · Higashiyama, Quioto',
    Art: Kiyomizu,
    history:
      'O "templo da água pura" foi fundado em 778 pelo monge Enchin, que achou a nascente do monte Otowa, e ganhou o ' +
      'primeiro salão em 798, do general Sakanoue no Tamuramaro. É dedicado a Kannon de onze rostos e mil braços e ' +
      'pertence à escola Kita-Hossō. Queimou e foi refeito muitas vezes; quase tudo o que está de pé é de 1633, obra ' +
      'do xogum Tokugawa Iemitsu. O Hondō, tesouro nacional, tem o telhado de casca de hinoki e, à frente, o palco ' +
      '(butai) onde se dançava para Kannon: uns 190 m² de tábuas de hinoki a 13 m do chão, sobre pilares de keyaki ' +
      'de mais de 400 anos travados por vigas que os atravessam, sem um prego (kakezukuri).\n\n' +
      'Daí vem o ditado "saltar do palco de Kiyomizu", para uma decisão sem volta: no período Edo, 234 pessoas ' +
      'pularam, na crença de que quem sobrevivesse teria o desejo atendido (a maioria sobreviveu; a prática foi ' +
      'proibida em 1872). Faz parte dos Monumentos Históricos da Antiga Quioto, Patrimônio Mundial desde 1994.',
    landscape:
      'A vista é a do Okunoin, o salão de dentro. Ao pé do palco cai a Otowa-no-taki, a nascente que dá nome ao ' +
      'templo, dividida em três fios: os visitantes fazem fila para colher a água com conchas de cabo comprido, e ' +
      'cada fio traz um voto (vida longa, amor, estudo); beber dos três é ganância. À esquerda sobe o Sanjū-no-tō, ' +
      'o pagode de três andares, de 31 m, vermelhão, um dos mais altos do Japão, com o portão oeste e os outros ' +
      'salões entre as árvores; ao fundo, a bacia de Quioto com a torre, o pagode de Yasaka e as montanhas do ' +
      'oeste, com o monte Atago. Atrás do salão fica a mata do monte Otowa. O vale embaixo do palco, o Kinunkei, ' +
      'é de bordos, e o recinto tem cerca de 1500 cerejeiras: as nuvens de flores da primavera, o verde fundo do ' +
      'verão, o mar vermelho e dourado do outono e, no inverno, a neve sobre o hinoki.',
  },
  fushimi: {
    name: 'Fushimi Inari Taisha',
    local: '伏見稲荷大社 · Fushimi, Quioto',
    Art: Fushimi,
    history:
      'É o santuário principal dos cerca de 30 mil dedicados a Inari, a divindade do arroz, das boas colheitas e, com o ' +
      'tempo, dos negócios. A tradição conta que Hata no Irogu a consagrou nos três picos do monte Inari em 711, antes ' +
      'mesmo de Quioto ser a capital. O salão principal (honden), destruído na guerra de Ōnin, foi refeito em 1499 e ' +
      'abriga cinco divindades. O Rōmon, o portão de dois andares, foi doado em 1589 por Toyotomi Hideyoshi, que rezou ' +
      'aqui pela cura da mãe; o ano apareceu escrito a tinta na madeira quando o portão foi desmontado para restauro, em ' +
      '1973.\n\n' +
      'Os torii são ofertas de pessoas e empresas, em pedido ou em agradecimento, costume que se espalhou no período ' +
      'Edo. São uns 10 mil no monte inteiro, cerca de 800 deles no Senbon Torii ("mil torii"): os velhos apodrecem e ' +
      'saem, e outros entram no lugar. O nome do doador e a data ficam nas costas dos pilares, à vista de quem desce.',
    landscape:
      'A cena junta num quadro só o que no santuário fica em sequência: o Rōmon no alto da escadaria, com os corredores ' +
      'dos lados e o telhado do honden atrás, e o Senbon Torii, que começa mais acima, subindo a mata do monte Inari, de ' +
      '233 m. As raposas de pedra (kitsune) são as mensageiras de Inari, com o babador vermelho dos devotos; levam na ' +
      'boca a espiga de arroz, a chave do celeiro ou a joia dos desejos. O vermelhão dos portais afasta o mal e, por ' +
      'causa do mercúrio do pigmento, protegia a madeira. As cerejeiras florescem em volta do portão na primavera; em ' +
      'julho, no Motomiya-sai, milhares de lanternas de papel iluminam o recinto; no outono os bordos acendem entre os ' +
      'cedros; e, nos raros dias de neve, cada torii ganha a sua linha branca. O santuário não fecha à noite, e a ' +
      'trilha segue acesa morro acima.',
  },
  fluelen: {
    name: 'Flüelen',
    local: 'Urnersee · Flüelen, Uri, Suíça',
    Art: Fluelen,
    history:
      'Flüelen fica na ponta sul do lago dos Quatro Cantões, onde o caminho do Gotthard trocava o barco pela trilha da ' +
      'montanha: durante séculos as mercadorias vinham de Lucerna pela água, eram descarregadas no porto de Flüelen e ' +
      'seguiam por terra até o passo e a Itália. Em 1882 abriu a ferrovia do Gotthard, com o túnel de 15 km sob o ' +
      'passo; a linha corre pela margem do Urnersee colada à água, em galerias e túneis cavados na rocha. Desde 2016 os ' +
      'trens rápidos passam pelo túnel de base, de 57 km, e a linha velha ficou para os regionais e o Gotthard ' +
      'Panorama Express, que junta o vapor de Lucerna a Flüelen e o trem de Flüelen ao Ticino.\n\n' +
      'Os vapores de rodas do lago (Uri, de 1901, Unterwalden, Schiller, Gallia e Stadt Luzern) formam a maior frota ' +
      'de vapores de rodas em serviço na Suíça; o cais de Flüelen fica do outro lado da rua da estação. Foi no ' +
      'Urnersee que a lenda pôs Guilherme Tell saltando do barco de Gessler, e é no prado do Rütli, na margem oeste, ' +
      'que a tradição põe o juramento de 1291 que deu origem à Suíça.',
    landscape:
      'O Urnersee é o braço mais estreito do lago, encaixado entre paredões de calcário: a água é de um turquesa ' +
      'leitoso, tingida pelo pó de rocha que o Reuss traz das montanhas. Do outro lado da água sobe o Gitschen, de ' +
      '2513 m, uma pirâmide de rocha cinza com abetos, faias e lariços na base e pastagens de verão nas cristas; à ' +
      'esquerda, a planície do delta do Reuss com Altdorf e, ao fundo, as montanhas do vale. O föhn, vento quente e ' +
      'seco que desce dos Alpes, é famoso em Uri: limpa o céu, empilha nuvens lenticulares sobre os cumes e arranca ' +
      'as folhas do outono. Na primavera os pomares florescem e ainda há neve no alto; no verão o lago se enche de ' +
      'veleiros; no outono as faias e os lariços douram a encosta; no inverno a neve desce até a água.',
  },
  caxias: {
    name: 'Caxias do Sul',
    local: 'Réplica de Caxias 1885 · Rio Grande do Sul, Brasil',
    Art: Caxias,
    history:
      'A colônia nasceu em 1875, quando os primeiros imigrantes italianos subiram a serra até o Campo dos Bugres e abriram ' +
      'os lotes na mata. A Réplica de Caxias, inaugurada na Festa da Uva de 1978, reproduz dois quarteirões da antiga Rua ' +
      'Grande, hoje avenida Júlio de Castilhos, como eram em 1885: as casas de tábua, a igreja com o campanário separado e ' +
      'o coreto. Fica no parque da Festa da Uva, onde também está o monumento Jesus Terceiro Milênio.\n\n' +
      'A festa começou em 1931, como uma exposição de uvas, e virou a maior da cidade, no tempo da vindima. Em 1972, foi com ' +
      'ela que a televisão brasileira fez a sua primeira transmissão oficial em cores.',
    landscape:
      'Caxias fica no planalto, no alto da serra. As araucárias adultas, de tronco reto e copa em taça, marcam o horizonte ' +
      'atrás das casas, e o parreiral em latada, o jeito dos colonos de conduzir a videira, cobre a frente do gramado como ' +
      'um teto de folhas. As estações são as do hemisfério sul: na primavera brotam a parreira e as azaleias, com o ' +
      'ipê-amarelo em flor; o verão é a vindima, de janeiro a março, com as hortênsias azuis; no outono a parreira e os ' +
      'plátanos amarelam e é tempo de pinhão, que a gralha-azul enterra e às vezes esquece, plantando a araucária. O ' +
      'inverno é de geada e cerração: o gramado amanhece branco e derrete com o sol, e a neve é rara. A cena aproxima o ' +
      'parreiral, que no parque é menor. No banco do gramado, dois nonnos dividem o chimarrão, a erva-mate na cuia, tomada ' +
      'pela bomba e servida com água da térmica: costume guarani que virou hábito de todo o Rio Grande do Sul.',
  },
  yakushima: {
    name: 'Yakushima',
    local: '屋久島 · Senpiro-no-taki (千尋の滝), Kagoshima',
    Art: Yakushima,
    history:
      'Yakushima é uma ilha de granito ao sul de Kyūshū, erguida do mar por um magma que se solidificou há uns 15 milhões de ' +
      'anos. Os cedros velhos das montanhas, os yakusugi, eram tidos por sagrados. Em 1640 o monge e erudito Tomari Jochiku, ' +
      'nascido na ilha, propôs ao clã Shimazu que fossem cortados, e no período Edo os ilhéus pagavam o tributo ao domínio de ' +
      'Satsuma em hiragi, tabuinhas de telhado de yakusugi. Conta-se que antes do corte se encostava o machado na árvore por ' +
      'uma noite: se amanhecesse caído, os deuses tinham recusado.\n\n' +
      'O botânico inglês Ernest Wilson esteve na ilha em 1914, e o toco oco de um cedro derrubado no fim do século XVI leva o ' +
      'nome dele. O mais famoso dos vivos, o Jōmon-sugi, tem 16 m de volta. Em dezembro de 1993 cerca de um quinto da ilha ' +
      'entrou na lista do Patrimônio Mundial, junto com a serra de Shirakami: os primeiros sítios naturais do Japão.',
    landscape:
      'A vista é a do mirante, que olha para o norte. O rio Tainokawa cai 60 m num paredão escuro, no fundo de um vale em V; ' +
      'à esquerda desce uma laje inteiriça de granito, de centenas de metros, no flanco do monte Mocchomu, de 940 m. O nome ' +
      'Senpiro, "mil braças", viria dela: teria a largura de mil pessoas de mãos dadas. O mar fica atrás de quem olha.\n\n' +
      'A mata é perene, de sudajii, himeyuzuriha e carvalhos sempre-verdes, e aqui embaixo não há neve nem encosta vermelha: ' +
      'o que muda é a luz e a água. Na primavera vêm os brotos claros, as cerejeiras-do-monte (yamazakura) e a azaleia ' +
      'sakura-tsutsuji; no verão, depois das chuvas de junho, a cachoeira engrossa e o martim-pescador-vermelho (akashōbin) ' +
      'aparece na mata; no começo de outubro os sashiba, gaviões em migração, sobem em círculos junto ao Mocchomu; no ' +
      'inverno a água afina, o haze-no-ki avermelha e o sol baixo do meio-dia abre arco-íris na garoa. Chove tanto que ' +
      'Hayashi Fumiko pôs no romance Ukigumo que ali chove trinta e cinco dias por mês. As plantas da beira do mirante são ' +
      'composição do desenho.',
  },
}
