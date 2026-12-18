import type { CSSProperties } from 'react'
import { blob, noise, num, polar, pt, samples, shade, useDef, steadyLoops, type Pt } from '../battle/art'
import type { DragonEvent } from '../monsters/Dragon'

// Cenário da nekomata (lenda em lore.ts): Totsuka-juku, a estação do Tōkaidō, numa noite de lua cheia de outono. À
// esquerda, a loja de shoyu Mizumoto-ya: casa de comerciante (machiya) de dois andares, com o telhado de kawara, o
// letreiro de telhado (yane-kanban), a parede corta-fogo (udatsu), a janela de ripas rebocadas do sobrado
// (mushiko-mado), a treliça (kōshi) com a cerca de bambu curvo (inuyarai), o noren índigo com o nome da casa, o shōji
// aceso pelo andon lá dentro, a oferenda da lua (tsukimi) na soleira, a placa de pé (oki-kanban) de "醤油", os barris
// de shoyu e o varal de bambu onde os tenugui da casa secam à noite. Atrás, as casas da estação com a torre de vigia de
// incêndio, a estrada com a fileira de pinheiros (matsunamiki), o marco do ri (ichirizuka) com o enoki, o marco de
// pedra da bifurcação para Kamakura ("左 かまくら道"), as colinas de Sagami, o Ōyama e o Fuji ao luar. À direita, o
// campo do Odoriba: o poço de balancim (hanetsurube) onde se lavam os tenugui, as sete flores do outono (aki no
// nanakusa), a roda de gatos dançando de tenugui na cabeça, de pelagens diferentes, e o kuyōtō de pedra (o
// "寒念佛供養塔" de 1737, que o bairro chama de túmulo dos gatos).
//
// Ao sair da isca o shōji fica rasgado por onde ela saltou e o tenugui do patrão some do varal; a cada faixa um gato da
// roda foge, a nuvem cobre mais a lua, a estação acorda janela por janela e acendem luzes na loja: o aprendiz (detchi)
// espiando com a lanterna e a concha d'água, depois o patrão, que acende a lanterna do beiral e por fim sai de
// vassoura. Derrotada, amanhece: a lua cheia se põe no oeste, o Fuji fica rosado com a luz do sol que nasce às costas
// de quem olha, a fumaça sobe das cozinhas, os corvos passam, o galo canta no telhado e o tenugui fica sobre o kuyōtō.
const W = 680
const MOON: Pt = [548, 62]
// Céu do alto ao horizonte: noite de outono; na derrota, o amanhecer.
const SKY = [['#0E1430', '#1E2A52', '#3A4A72'], ['#0D1229', '#1B2649', '#34436A'], ['#0C1024', '#182140', '#2E3C5E'], ['#0A0D1E', '#141B36', '#283450'], ['#2A3A66', '#7A6E8A', '#E8A878']]
const STARS = Array.from({ length: 46 }, (_, k): [number, number, number] => [noise(k + 3) * W, noise(k + 53) * 140, 0.3 + noise(k + 103) * 0.7])
// Via Láctea (amanogawa), a faixa clara que atravessa o céu de outono em diagonal: a névoa e a poeira de estrelas,
// mais densa no meio da faixa. Some quando as nuvens fecham.
const MILKY_TILT = 18
const MILKY_DUST = Array.from({ length: 110 }, (_, k): [number, number, number] => {
  const u = noise(k + 600) * 780 - 390
  const v = (noise(k + 660) - 0.5) * (noise(k + 700) * 34)
  const [cos, sin] = [Math.cos((MILKY_TILT * Math.PI) / 180), Math.sin((MILKY_TILT * Math.PI) / 180)]
  return [330 + u * cos - v * sin, 46 + u * sin + v * cos, 0.2 + noise(k + 740) * 0.45]
})
// O Triângulo de Verão, que no começo da noite de outono desce para o oeste ao longo da Via Láctea: Vega (Orihime) e
// Altair (Hikoboshi), os amantes do Tanabata separados pelo rio do céu, e Deneb na beira dele.
const SUMMER_TRIANGLE = [[208, 18, 'Vega'], [330, 70, 'Altair'], [262, 6, 'Deneb']] as const
const TRIANGLE_LINES = 'M208 18L330 70L262 6Z'
// Nuvens que vão cobrindo a lua: x, y, raio; cada faixa traz mais uma para cima dela.
const CLOUDS = [[512, 66, 30], [584, 54, 26], [548, 80, 34], [532, 46, 22]]
const COVER = [0, 1, 2, 3, 4]
// O coelho que soca o mochi no pilão (usagi no mochitsuki): é assim que no Japão se lêem os mares da lua cheia. Em
// volta do centro da lua: corpo, cabeça, orelhas, o pilão (usu) e o malho (kine).
const RABBIT_BODY = 'M-12 6C-14 0 -10 -4 -5 -3C-2 -2 0 2 -1 6C-2 10 -10 11 -12 6Z'
const RABBIT_HEAD = 'M-7 -3C-9.4 -6 -8 -9.4 -5 -9.2C-2.6 -9 -2 -6 -3 -3.6Z'
const RABBIT_EARS = 'M-6.4 -9L-9.6 -17L-7.6 -17.4L-4.6 -9.2ZM-4.4 -9L-3.4 -17L-1.4 -16.2L-3 -8.6Z'
const USU = 'M4 6H13L11.6 12.6H5.4Z'
const KINE = 'M-2 -1.4L9 4.6'
// Gansos selvagens (kari) passando diante da lua, em fila torta: o "tsuki ni kari" das pinturas de outono.
const GEESE: Pt[] = [[504, 50], [515, 45], [526, 50], [537, 55], [548, 51], [559, 57], [570, 53]]
const GOOSE = 'M-4.4 0.8Q-2.2 -1.8 0 0Q2.2 -1.8 4.4 0.8M-1.2 0.2L1.8 -0.2'
// Morcegos (kōmori) que caçam os insetos do campo nas primeiras faixas: centro do voo e atraso.
const BATS = [[218, 84, 0], [264, 62, 1], [302, 100, 2]]
const BAT = 'M0 0Q-2.6 -3 -7 -2.2Q-5 0 -7.2 2Q-4.4 0.8 -2.4 2.8Q-1.2 1 0 2Q1.2 1 2.4 2.8Q4.4 0.8 7.2 2Q5 0 7 -2.2Q2.6 -3 0 0Z'

// Montanhas: o Fuji com a neve no cume, o Ōyama, as cristas de Hakone e Tanzawa e as colinas perto de Totsuka.
const FUJI = 'M296 216L386 152Q402 138 414 138Q426 138 442 152L534 216Z'
const FUJI_SNOW = 'M386 152Q402 138 414 138Q426 138 442 152L436 157L428 151L421 160L413 150L406 159L398 151L392 157Z'
// Ravinas da encosta do Fuji, riscos finos que descem da neve.
const FUJI_GULLIES = 'M404 160L388 188M413 162L410 196M423 160L436 192M396 158L372 182M431 158L456 184'
// A encosta da esquerda fica na sombra (a lua vem da direita); nela, a corcova do Hōei-zan, a cratera da erupção de
// 1707 no flanco sudeste, que de Totsuka (a leste) se vê à esquerda do cume.
const FUJI_SHADE = 'M296 216L386 152Q402 138 414 138L404 216Z'
const HOEI = 'M361 171Q366 163.6 374 164.6L373.4 167Q368 167 363 171.4Z'
// Dedos de neve que descem pelas ravinas mais fundas no outono.
const SNOW_FINGERS = 'M398 151L394 166L397 164L399 156ZM413 150L411 170L414 168L415 156ZM428 151L433 165L430 163L426 156Z'
// Ōyama (Afuri-san), a montanha de romaria vista a oeste de Totsuka, à direita do Fuji, mais perto e escura.
const OYAMA = 'M566 214L606 176Q612 170 618 176L680 206V214Z'
const OYAMA_RIDGE = 'M606 176Q612 170 618 176L632 186'
const RIDGES = 'M0 206C40 196 80 200 120 192C160 186 200 198 250 196C290 194 300 204 340 206C360 207 380 204 400 210C450 206 500 198 540 202C590 206 630 194 680 198V240H0Z'
const HILLS = 'M0 222C30 214 70 218 110 212C150 208 190 220 240 218C300 216 340 228 400 226C460 224 520 216 580 220C620 222 650 214 680 216V250H0Z'
// Copas de árvores na crista das colinas, contra o céu.
const HILL_TREES = Array.from({ length: 40 }, (_, k): [number, number, number] => {
  const x = 6 + k * 17 + noise(k + 200) * 8
  return [x, 219 + Math.sin(x / 70) * 4 + noise(k + 240) * 4, 4 + noise(k + 280) * 4]
})
// Cedros (sugi) em ponta entre as copas redondas da crista: x e altura.
const SUGI = [[54, 14], [146, 12], [372, 16], [508, 13], [618, 15]]
// O rio Kashio, que corre pelo vale de Totsuka entre as cristas e as colinas, com os brilhos da lua na água.
const RIVER = 'M300 214Q360 210 420 213Q480 216 540 212Q580 210 620 213L620 215.6Q580 212.6 540 214.6Q480 218.6 420 215.6Q360 212.6 300 216.6Z'
const RIVER_GLINTS = [[452, 214.6, 8], [470, 215.2, 5], [488, 214.8, 6], [506, 214, 4]]
// A ponte de madeira de Yoshida (Yoshida-ōhashi) sobre o Kashio, a da gravura de Totsuka no Tōkaidō de Hiroshige:
// o tabuleiro em arco, os pilares e o guarda-corpo.
const BRIDGE = 'M372 213Q386 208.6 400 213'
const BRIDGE_PIERS = [376, 382, 388, 394]
// Névoa deitada nos vales entre as cristas e as colinas: x, y, meia largura.
const VALLEY_MIST = [[120, 212, 90], [330, 214, 80], [600, 210, 100], [460, 222, 70]]

// Casas da estação de Totsuka na beira da estrada, atrás do varal: x, largura, altura da parede, altura do telhado e
// se a cumeeira é de frente (tsumairi) ou de lado (hirairi). As de chaminé de fumaça (kemuridashi) mostram onde fica o
// fogão; a janela de cada uma acende quando a estação acorda.
const HOUSES = [[198, 22, 10, 7, 0], [220, 16, 12, 9, 1], [246, 26, 9, 6, 0], [272, 16, 11, 8, 1], [290, 24, 10, 7, 0], [314, 20, 9, 6, 1]]
const VENTS = [0, 2, 4]
// Quantas janelas da estação estão acesas em cada faixa (a isca é antes de qualquer barulho).
const TOWN_LIT = [0, 1, 3, 6, 0]
// Totsuka era o primeiro pernoite de quem saía de Edo, cheia de hospedarias (hatago): a da terceira casa tem as
// lanternas do beiral e o andon de pé à porta com "御宿" (hospedagem); as portas de correr de madeira (amado) ficam
// fechadas à noite e se abrem no amanhecer.
const HATAGO = 2
const HATAGO_LAMPS = [252, 266]
const AMADO = (x: number, w: number, top: number) => Array.from({ length: Math.floor(w / 4) }, (_, k) => `M${x + 1 + k * 4} ${top + 7}V239`).join('')
// Vizinho que espia pela janela entreaberta a partir de 25%: cabeça e ombro em silhueta contra a luz.
const PEEKER = 'M0 0Q-0.6 -3 1.4 -3.6Q3.4 -3.4 3 -0.6L4 1.6H-1Z'
// Halo da lua (tsuki no kasa) nas faixas em que a nuvem fina chega: "lua de chapéu, chuva amanhã".
const MOON_KASA = 36
// Estrela cadente cruzando o céu limpo do começo da noite.
const METEOR = 'M120 30L176 52'
// Torre de vigia de incêndio (hinomi-yagura) da estação, com a escada, o telhadinho e o sino de alarme (hanshō).
const YAGURA_LEGS = 'M231 240L234 190M243 240L240 190'
const YAGURA_BRACES = 'M232 228L242 216M242 228L232 216M233 214L241 202M241 214L233 202'
const YAGURA_LADDER = 'M236 240V190M238.6 240V190' + Array.from({ length: 10 }, (_, k) => `M236 ${237 - k * 5}H238.6`).join('')
const YAGURA_ROOF = 'M229 186L237 178.6L245 186Z'
const HANSHO = 'M235.4 186.4Q237 185 238.6 186.4V189.6H235.4Z'
// O vigia (bannin) que sobe na torre a 25% para ver de onde vem o barulho, e o martelo do sino pendurado.
const BANNIN = 'M239.6 190L240 184.6Q239 183.6 239.4 182Q240.4 180.8 241.6 181.6Q242.4 183 241.6 184.4L242.2 190Z'
const HAMMER = 'M233 186.4L234.6 190M232.4 189.6h2.6'
// Plaquinhas dos grupos de romeiros (kō) penduradas no beiral da hospedagem que os acolhe, como no Totsuka do
// Tōkaidō de Hiroshige.
const KO_BOARDS = [0, 1, 2, 3, 4]

// Estrada do Tōkaidō com os pinheiros-negros de tronco torto: x da base, altura e para onde inclinam.
const ROAD = 'M0 240C140 238 300 242 440 239C540 237 620 240 680 238V250C600 252 520 249 440 251C300 253 140 249 0 251Z'
const ROAD_RUTS = 'M0 245C140 243 300 247 440 244C540 242 620 245 680 243M0 248C150 246 310 250 450 247C550 245 620 248 680 246'
const PINES = [[330, 52, 6], [372, 44, -4], [418, 58, 8], [470, 42, -6], [520, 54, 4], [574, 48, -8], [626, 60, 6], [668, 44, -4]]
// Tufos de agulhas de cada pinheiro: deslocamento do topo do tronco (dx, dy) e meia largura.
const PADS = [[0, 0, 16], [-12, 12, 12], [12, 18, 11], [-4, 26, 9]]
// Ichirizuka: o montinho de terra que marcava cada ri (uns 4 km) do Tōkaidō, com um enoki plantado em cima para dar
// sombra aos viajantes; a copa, de folhas que amarelam no outono, em quatro maços.
const ICHIRIZUKA = 'M430 240Q437 228 450 227Q463 228 470 240Z'
const ENOKI_TRUNK = 'M448 228Q447 220 444 214M452 228Q453 219 457 211M449 228Q450 222 450 216'
const ENOKI_CROWN = [[450, 208, 15, 10], [440, 213, 9, 6], [461, 204, 9, 7], [452, 199, 8, 5]]
// Varais de secar arroz (hazakake) no arrozal colhido atrás da estrada, com os feixes pendurados de cabeça para baixo, e
// o espantalho (kakashi) de chapéu de palha que ficou no campo depois da colheita.
const HAZA = [[486, 40], [540, 34]]
const SHEAF = 'M0 0Q-1.6 3 -1 7H1Q1.6 3 0 0Z'
const KAKASHI = 'M604 238V222M598 226H610M602 226L601 232H607L606 226'
const KAKASHI_HAT = 'M599.6 222Q604 216.6 608.4 222Z'
const STUBBLE = Array.from({ length: 24 }, (_, k): Pt => [480 + k * 6 + noise(k + 1100) * 3, 234 + noise(k + 1130) * 4])
// Coruja (fukurō, "sem sofrimento") empoleirada no primeiro pinheiro, de olho na roda: corpo, disco do rosto e asas.
const OWL_AT: Pt = [340, 184]
const OWL_BODY = 'M-3.4 0Q-4.4 -4 -3 -7.4Q0 -9 3 -7.4Q4.4 -4 3.4 0Q0 1.4 -3.4 0Z'
const OWL_HEAD = 'M-3.4 -7.6Q-3.8 -11.6 0 -12.2Q3.8 -11.6 3.4 -7.6Q0 -6.2 -3.4 -7.6Z'
const OWL_DISC = 'M-2.8 -9.4Q-1.4 -11.4 0 -9.6Q1.4 -11.4 2.8 -9.4Q2.4 -7.4 0 -7.6Q-2.4 -7.4 -2.8 -9.4Z'
const OWL_WINGS = 'M-3.2 -6.4Q-4.4 -2 -2.6 0.6M3.2 -6.4Q4.4 -2 2.6 0.6'
const OWL_BREAST = 'M-1.2 -5.6v1.2M0.8 -5v1.2M-0.4 -3.4v1.2M1.6 -3v1.2M-1.6 -2.4v1.2'
// A 25% a coruja levanta voo do pinheiro, assustada com o sino, e cruza o céu de asas abertas para o lado das colinas.
const OWL_FLIGHT = 'M0 0Q-5 -4 -12 -3Q-8 -1 -6 1Q-3 0.6 0 2Q3 0.6 6 1Q8 -1 12 -3Q5 -4 0 0Z'
const OWL_FLIGHT_BARS = 'M-9 -2.4l1 1.6M-6.4 -2.2l0.8 1.6M6.4 -2.2l-0.8 1.6M9 -2.4l-1 1.6'
// Viajante que sai antes de clarear ("お江戸日本橋七つ立ち": quem pernoitava em Totsuka partia de madrugada): chapéu de
// palha (sandogasa), a trouxa (furoshiki) nas costas, o cajado e a lanterna de papel dobrável (odawara-chōchin).
const TRAVELER = 'M0 0L0.8 -6Q-1 -8 -0.6 -11.4Q0.4 -13 2 -12.4Q3.4 -11 3 -8L3.6 -6L4.4 0H3L2.4 -5H1.4L1.2 0Z'
const KASA = 'M-2.6 -12.2Q1.4 -16.4 5.4 -12.2Z'
const BUNDLE = 'M-1.4 -10.4Q-3.6 -9.6 -3 -7.2Q-1.4 -6.4 0 -7.4Z'
const STAFF = 'M5 -11L7 0.6'
// Vizinho que vem pela estrada com a lanterna a 25%, ver o que é o barulho no campo.
const NEIGHBOR = 'M0 0L0.6 -7Q-1 -9 -0.4 -12Q0.6 -13.6 2.2 -13Q3.6 -11.6 3 -9L3.4 -7L4 0H2.6L2 -5H1.2L1 0Z'
// Vendedor de soba da madrugada (yotaka-soba), que passa a 50% com a banca nas costas pela vara: a caixa do fogareiro
// na frente, o armário das tigelas atrás e a lanterna com "二八" (o preço, 16 mon) pendurada.
const SOBA_MAN = 'M0 0L0.4 -6.6Q-1.4 -8.4 -1 -11.4Q0 -12.8 1.6 -12.4Q3 -11.2 2.6 -8.6L3 -6.4L3.6 0H2.2L1.8 -4.6H1L0.8 0Z'
const SOBA_POLE = 'M-12 -9.6L14 -9'
const SOBA_STALLS = [[-12, 7], [12, 6]]
// Lanterna de pedra comunitária (jōyatō) da entrada da estação, dedicada a Akiba, o deus contra incêndios, acesa a
// noite inteira por turno dos moradores.
const JOYATO = [344, 244]
const JOYATO_BODY = 'M-2.6 0V-12H2.6V0Z'
const JOYATO_BOX = 'M-4 -12V-18H4V-12Z'
const JOYATO_ROOF = 'M-6 -18L0 -23L6 -18Z'
// Cachorro de rua da estação que late para a roda a partir de 50%, de pé na estrada.
const DOG = 'M0 0L0.6 -5Q-2 -6 -2.4 -8.6L-4.4 -9.8L-3.6 -11.4L-1.4 -10.4Q0 -11 1.4 -9.4L8.4 -9Q11 -9.4 12 -7.4L13.6 -10L14 -6.4Q13.4 -4.6 12 -5L11.4 0H10.2L10 -4.4H2.4L2 0Z'

// Loja de shoyu Mizumoto-ya.
const UPPER_ROOF = 'M-8 112H188L198 126H-8Z'
const UPPER_WALL = 'M0 126H184V172H0Z'
const MUSHIKO = Array.from({ length: 13 }, (_, k) => `M${44 + k * 8} 136V162`).join('')
const LOWER_ROOF = 'M-8 170H194Q200 176 206 184H-8Z'
// Fileiras de telhas dos dois telhados e o arremate redondo (tomoe) nas pontas.
const TILES = Array.from({ length: 24 }, (_, k) => `M${k * 8 + 2} 112.6V125.4`).join('') + Array.from({ length: 26 }, (_, k) => `M${k * 8 + 1} 170.6V183`).join('')
const TOMOE = [[192, 124], [200, 182]]
// Cumeeira de telhas empilhadas (munagawara) e, na ponta, o onigawara: a telha de ponta que protege a casa.
const RIDGE_CAP = 'M-8 108H186V112H-8Z'
const ONIGAWARA = 'M184 113V104.6Q188.6 99 193.4 104.6V113Z'
const ONI_MARK = 'M186.4 108.4Q188.8 104.6 191.2 108.4M187 110.6H190.6'
// Letreiro de telhado (yane-kanban) de pé sobre a cumeeira, com o telhadinho e os pés; o nome se lê da direita para a
// esquerda, como os letreiros horizontais de Edo.
const KANBAN = 'M14 92H98V108H14Z'
const KANBAN_ROOF = 'M10 92L14 87.4H98L102 92Z'
const KANBAN_LEGS = 'M24 108V112M88 108V112'
const KANBAN_TEXT = [[82, '水'], [56, '本'], [30, '屋']] as const
// Udatsu: a parede corta-fogo rebocada que sobe entre uma casa e outra, na ponta do sobrado, com o telhadinho dela.
const UDATSU = 'M184 126H195V172H184Z'
const UDATSU_CAP = 'M182 126.4L184.6 121.6H194.4L197 126.4Z'
// Caquis secando (hoshigaki) em fieiras debaixo do beiral do sobrado, como se faz no outono: cada fio, x e quantos.
const HOSHIGAKI = [[160, 6], [167, 7], [174, 6]]
const KOSHI = Array.from({ length: 14 }, (_, k) => `M${6 + k * 4} 190V286`).join('')
// Caixa das portas de correr (tobukuro) no canto da fachada, onde os amado dormem de dia, com a tábua de pregos.
const TOBUKURO = 'M0 190H5V286H0Z'
const TOBUKURO_BOARDS = [206, 222, 238, 254, 270]
// Inuyarai: a cerca de bambu curvo ao pé da fachada, que afasta cães e respingos da estrada; as ripas e o perfil curvo.
const INUYARAI_SLATS = Array.from({ length: 23 }, (_, k) => `M${3 + k * 2.4} 268V291`).join('')
const INUYARAI_RAILS = 'M2 268H59M2 279H59'
const INUYARAI_CURVE = 'M58 266Q59 284 63 292'
// Shōji da frente: quatro folhas com a grade (kumiko) de barras horizontais e a do meio.
const SHOJI_X = [64, 91, 118, 145]
const KUMIKO = SHOJI_X.map((x) => `M${x + 13.5} 192V284` + [204, 216, 228, 240, 252, 264, 276].map((y) => `M${x} ${y}H${x + 27}`).join('')).join('')
// Por onde ela saltou ao sair da isca: o papel rasgado em pontas, com as tiras penduradas.
const TEAR = 'M118 232L124 226L128 234L136 224L140 236L146 230L150 244L144 252L150 262L140 266L136 276L128 268L120 274L118 262L112 256L116 246L110 240Z'
const FLAPS = 'M124 226L122 218L128 228ZM146 230L152 224L150 236ZM150 262L158 264L148 268ZM120 274L116 282L124 272Z'
// Remendos de papel nos quadrinhos do shōji, colados por cima dos furos (o sakura-gata das casas pobres de Edo).
const PATCHES = [[72, 210], [154, 270], [100, 222]]
const NOREN = [[66, '水'], [101, '本'], [136, '屋']] as const
// Lanterna do beiral (nokishita-chōchin) com a marca da casa, apagada até o patrão acendê-la (50%).
const EAVE_LAMP: Pt = [30, 197]
// Oferenda da lua (tsukimi) na soleira, à esquerda do shōji: o suporte (sanbō), a pirâmide de dango e o vaso com o
// susuki. A partir de 50% falta o dango de cima: os gatos da roda passaram por ali.
const SANBO = 'M68 292L70 285H82L84 292Z'
// Pedra de descalçar (kutsunugi-ishi) na entrada da loja e os tamancos (geta) do aprendiz, que ficam nela enquanto ele
// dorme e somem quando ele sai a 75%.
const KUTSUNUGI = 'M98 298Q97 292.6 104 292Q118 291.4 126 292.4Q129 295 127 298Z'
const GETA = [[106, 292.4], [114, 292.2]]
const GETA_BOARD = 'M0 0H6V-1.2H0Z'
// O rato que sai de trás dos barris enquanto a gata da casa está fora dançando, e corre quando a loja acorda.
const MOUSE = 'M0 0Q0.4 -2.6 3 -2.8Q5 -2.6 5.6 -1L7.2 -0.6L5.8 0Z'
const MOUSE_TAIL = 'M0 -0.4Q-3 -1 -4.4 0.8Q-5.6 2.4 -7.4 1.6'
// Libélula-vermelha (akatombo) pousada de asas abertas na ponta do susuki no amanhecer, ainda fria do sereno.
const AKATOMBO = 'M0 0L9 0.4'
const AKATOMBO_WINGS = 'M2 0Q3 -4 5 -4.4Q4.4 -1 2.6 0ZM2 0Q3 4 5 4.4Q4.4 1 2.6 0ZM3 0Q4.4 -3.4 6.6 -3.2Q5.6 -0.6 3.4 0ZM3 0Q4.4 3.4 6.6 3.2Q5.6 0.6 3.4 0Z'
// Teia de aranha (kumo no su) entre as hastes de susuki da direita, que o orvalho do amanhecer revela.
const WEB_SPOKES = Array.from({ length: 8 }, (_, k) => polar(8, k * 45))
const WEB_RINGS = [2.4, 4.4, 6.4].map((r) => Array.from({ length: 9 }, (_, k) => pt(polar(r, k * 45 + 8))).join('L'))
const SANBO_TRAY = 'M66 282.4H86V285H66Z'
const SANBO_HOLE = 'M73.6 291.4Q76 287.4 78.4 291.4Z'
const DANGO: Pt[] = [[71.6, 280], [76, 280], [80.4, 280], [73.8, 276], [78.2, 276], [76, 272]]
const VASE = 'M61 292Q58.6 286 62.4 281.6H66.6Q70.4 286 68 292Z'
const VASE_SUSUKI = [[-8, -30], [-3, -36], [3, -32], [-12, -22]]
const BARRELS = [[204, 278, 20], [228, 278, 20], [216, 256, 18]]
// Fardos de palha (tawara) de sal, a matéria-prima do shoyu com a soja e o trigo, deitados ao pé dos barris: x, y.
const TAWARA = [[214, 296], [234, 297]]
const TAWARA_BODY = 'M-9 -4Q-10 0 -9 4H9Q10 0 9 -4Z'
const TAWARA_ROPES = 'M-5 -4.4V4.4M0 -4.6V4.6M5 -4.4V4.4'
const TAWARA_CAP = 'M-9 -4Q-11 0 -9 4Q-7.4 0 -9 -4Z'
// A dona da casa (okami-san) que abre a janela do sobrado a 25%, em silhueta atrás das ripas.
const OKAMI = 'M92 166V150Q88 146 90 141Q93 137 97 139Q100 142 98 147L104 151V166Z'
const OKAMI_HAIR = 'M89 141Q90 135 95 135Q100 136 99 141Q96 138 89 141Z'
// Prateleiras da loja vistas pela treliça acesa: os jarros de empréstimo (kayoi-tokkuri) com o nome da casa, que o
// freguês levava cheios de shoyu e devolvia vazios, e a balança de vara (sao-bakari) pendurada.
const SHELVES = 'M4 226H58M4 252H58'
const TOKKURI = [[10, 226], [20, 226], [30, 226], [42, 226], [52, 226], [14, 252], [26, 252], [38, 252], [50, 252]]
const TOKKURI_SHAPE = 'M-1.2 -11.6H1.2V-10Q1.4 -8.6 3.2 -6.4Q4.6 -4.4 4 -1.6Q3.6 0 0 0Q-3.6 0 -4 -1.6Q-4.6 -4.4 -3.2 -6.4Q-1.4 -8.6 -1.2 -10Z'
const SCALE_BEAM = 'M8 266H40M24 262V266M10 266V272M38 266l2 6'
const SCALE_PAN = 'M6 272H14L12 274H8Z'
// Calha de bambu partido ao longo do beiral de baixo e o cano que desce ao lado da placa até o barril de chuva.
const GUTTER = 'M-6 186.4H200'
const DOWNPIPE = 'M200 186V284'
const RAIN_BARREL = 'M196 284H205L204.4 294H196.6Z'
// Cerca de bambu (yotsume-gaki, de quadrados vazados) que separa o quintal da loja do campo, atrás do varal.
const FENCE_POSTS = [334, 350, 366, 382]
const FENCE = 'M330 254H386M330 262H386' + Array.from({ length: 12 }, (_, k) => `M${331 + k * 4.6} 251V268`).join('')
// Remo de mexer a salmoura (kai), de cabo comprido e tábua na ponta, encostado na parede ao lado dos barris.
const KAI = 'M200 296L194 198'
const KAI_BLADE = 'M196.4 294L203.6 293.4L204.2 299.4L197 300Z'
// Varal: as duas tesouras de bambu, a vara e os tenugui pendurados (o do patrão com a marca da loja, o do aprendiz
// de listras).
const POLE = 'M246 300L262 224M262 300L246 224M304 300L320 224M320 300L304 224'
const POLE_KNOTS = [[249.6, 284], [258.6, 240], [307.6, 284], [316.6, 240]]
const TENUGUI_MASTER = 'M262 227H280V262Q271 264 262 262Z'
const TENUGUI_DETCHI = 'M288 227H304V258Q296 260 288 258Z'
// Marco de pedra da bifurcação para Kamakura.
const SIGNPOST = 'M282 262V236Q286 232 290 236V262Z'
const SIGN_TEXT = ['左', 'か', 'ま', 'く', 'ら', '道']
// Jizō de pedra ao lado do marco, protetor dos viajantes, com o babador vermelho (yodarekake), o gorro de pano e a
// pilha de pedrinhas que os passantes deixam; o marco de madeira do ichirizuka diz a légua.
const JIZO = 'M296 262V252Q296 246 300 245Q304 246 304 252V262Z'
const JIZO_HEAD = 'M297.2 246.4Q297 241.6 300 241.2Q303 241.6 302.8 246.4Q300 247.4 297.2 246.4Z'
const JIZO_BIB = 'M296.4 247.4Q300 246.4 303.6 247.4L302.6 252Q300 253.4 297.4 252Z'
const JIZO_CAP = 'M297 243.4Q300 239.4 303 243.4Q300 242.4 297 243.4Z'
const JIZO_STONES = [[294.6, 262, 1.4], [305.4, 262, 1.2], [295.4, 260.4, 0.9], [305, 260.6, 0.8]]
const RI_POST = 'M466 240V228H468V240Z'

// Campo do Odoriba.
const GROUND = 'M0 250C120 248 260 252 400 249C520 247 600 250 680 248V330H0Z'
// Tufos de susuki: x, y da base, altura e quantas folhas.
const SUSUKI = [[470, 304, 46, 9], [604, 310, 40, 8], [664, 300, 52, 10], [250, 322, 38, 7], [430, 268, 20, 6], [660, 266, 22, 6], [366, 274, 18, 5]]
// Folhas de um tufo: base comum, pontas abertas em leque e caindo para os lados, com a espiga plumosa nas mais altas.
const blades = (h: number, count: number, seed: number) => Array.from({ length: count }, (_, k) => {
  const a = -90 + (k - (count - 1) / 2) * (70 / count) + (noise(seed + k) - 0.5) * 10
  const len = h * (0.6 + noise(seed + k + 20) * 0.5)
  const tip = polar(len, a)
  const droop: Pt = [tip[0] * 1.2, tip[1] * 0.75]
  return { d: `M0 0Q${pt([tip[0] * 0.4, tip[1] * 0.8])} ${pt(droop)}`, plume: len > h * 0.8 ? droop : null }
})
const GRASS = Array.from({ length: 70 }, (_, k): Pt => [noise(k + 400) * W, 256 + noise(k + 450) * 72])

// As sete flores do outono (aki no nanakusa) que o Man'yōshū enumera, de cores apagadas ao luar e vivas no amanhecer:
// hagi, kikyō, ominaeshi, nadeshiko, fujibakama e kuzu (a sétima, o obana, é o próprio susuki).
const BLOOM = {
  hagi: ['#7A4E6A', '#C8609A'],
  kikyo: ['#4E4A86', '#6A58D0'],
  ominaeshi: ['#7E7434', '#E0C838'],
  nadeshiko: ['#8A5E70', '#EE8AAC'],
  fujibakama: ['#7A6A80', '#C8A8D0'],
  kuzu: ['#6A3E6A', '#A84A9A'],
}
const STEM = ['#3E4A36', '#6E7A3E']
// Hagi (trevo-arbusto): moitas de hastes finas que arqueiam e caem, com as florzinhas de ervilha ao longo da ponta.
const HAGI = [[520, 306, 30, 11], [646, 324, 26, 12], [392, 318, 22, 13]]
const hagiStems = (h: number, seed: number) => Array.from({ length: 7 }, (_, k) => {
  const side = k % 2 ? 1 : -1
  const reach = side * (8 + noise(seed + k) * 16)
  const tip: Pt = [reach * 1.3, -h * (0.35 + noise(seed + k + 9) * 0.3)]
  const ctrl: Pt = [reach * 0.4, -h * (0.9 + noise(seed + k + 17) * 0.2)]
  const flowers = samples(6).slice(2).map((t): Pt => {
    const u = 1 - t
    return [2 * u * t * ctrl[0] + t * t * tip[0], 2 * u * t * ctrl[1] + t * t * tip[1]]
  })
  return { d: `M0 0Q${pt(ctrl)} ${pt(tip)}`, flowers }
})
// Kikyō (campânula): haste reta, a flor de cinco pontas aberta e o botão inchado como um balão.
const KIKYO = [[456, 314, 22, 2], [588, 320, 18, 1], [676, 292, 16, 2], [404, 296, 14, 1]]
const KIKYO_STAR = Array.from({ length: 10 }, (_, k) => {
  const p = polar(k % 2 ? 1.4 : 3.6, k * 36 - 90)
  return `${k ? 'L' : 'M'}${pt(p)}`
}).join('') + 'Z'
const KIKYO_BUD = 'M0 0C-1.8 -1 -1.8 -4 0 -5C1.8 -4 1.8 -1 0 0Z'
// Ominaeshi: haste alta que se ramifica no alto numa umbela chata de florzinhas amarelas.
const OMINAESHI = [[426, 290, 30], [634, 290, 34], [500, 324, 26]]
const UMBEL = Array.from({ length: 16 }, (_, k): Pt => [(noise(k + 820) - 0.5) * 12, -(noise(k + 850) * 2.6)])
// Nadeshiko: rasteira, as cinco pétalas de borda franjada (o "nadeshiko" das moças de Yamato).
const NADESHIKO = [[474, 322], [560, 328], [616, 314], [440, 326]]
const NADESHIKO_PETAL = 'M0 0L-1.2 -3.4L-0.4 -4L0 -3.4L0.4 -4L1.2 -3.4Z'
// Fujibakama: cachos lilases fofos no alto das hastes.
const FUJIBAKAMA = [[396, 324, 24], [548, 298, 20]]
// Kuzu: o cipó que sobe pela base do kuyōtō, com as folhas de três e a espiga roxa de flores.
const KUZU_VINE = 'M646 304Q652 296 648 288Q644 280 650 272'
const KUZU_LEAVES = [[648, 296, 30], [646, 284, -40], [650, 276, 20]]
const KUZU_LEAF = 'M0 0Q-3 -2 -2.4 -5Q0 -4 0 0ZM0 0Q3 -2 2.4 -5Q0 -4 0 0ZM0 0Q-1.2 -4 0 -7Q1.2 -4 0 0Z'
const KUZU_SPIKE = 'M651 272Q652 266 650 262'
// Trilha pisada no capim, da estrada ao chão da roda, por onde os gatos vêm toda noite.
const PATH = 'M384 252Q420 258 446 262Q480 266 500 270'
// Pedras soltas no campo e a sandália de palha (waraji) gasta que um viajante largou na beira da trilha.
const PEBBLES = [[404, 268, 2.4], [444, 280, 1.8], [512, 296, 2.2], [590, 278, 1.6], [654, 284, 2], [470, 286, 1.4]]
const WARAJI = 'M0 0Q-1 -2 2 -2.6H9Q11 -2 10 0Q9 1.4 2 1.2Q-0.4 1 0 0Z'
const WARAJI_WEAVE = 'M2.6 -2.2V1M5 -2.4V1.2M7.4 -2.4V1.2M1 -0.6H9.6'
// Grilos do outono (suzumushi, matsumushi), que se ia ouvir no campo nas noites de lua (mushi-kiki): pousados no
// capim, cantando; calam quando a roda se dispersa.
const CRICKETS = [[418, 306, -20], [588, 300, 15], [462, 282, -10]]
const CRICKET = 'M0 0Q2 -1.4 5 -0.6Q6 0 5 0.6Q2 1.2 0 0ZM5 -0.4L8 -2.6M5 0.4L8.4 -1.4M1.6 0.6L0.4 2.4M3 0.8L3.4 2.6'
// Rastro das patinhas da Tora atravessando o campo da loja até a roda, que o aprendiz seguiu; no amanhecer o orvalho o
// deixa nítido. Cada pegada: x, y.
const TRAIL = Array.from({ length: 9 }, (_, k): Pt => [392 + k * 11, 290 - k * 2.6 + (k % 2) * 3])

// Poço de balancim (hanetsurube) onde a casa lava os tenugui: a borda de tábuas com a armação em "井" (igeta), o poste
// de forquilha, a vara que pende do pivô com a pedra de contrapeso numa ponta e o balde (tsurube) na outra, erguido,
// e a tina (tarai) de lavar, com a lua refletida na água.
const WELL_CURB = 'M398 287V273Q410 270 422 273V287Q410 290 398 287Z'
const WELL_MOUTH = 'M400 272.4Q410 269.4 420 272.4Q410 274.4 400 272.4Z'
const IGETA = 'M393 271H427M393 274.4H427M400.6 267.4V278M419.4 267.4V278'
const WELL_HOOPS = 'M398 278Q410 280.4 422 278M398 284Q410 286.4 422 284'
const WELL_POST = 'M437 290L434 228M434 228L430 221M434 228L438.4 221'
const WELL_BEAM = 'M402 205L461 244'
const WELL_ROPE = 'M402 205V256'
const TSURUBE = 'M398.4 256H405.6L404.6 264H399.4Z'
const WEIGHT: Pt = [462, 249]
const TARAI = [440, 295, 13, 3.4]

// Roda de gatos dançando sob a lua: posição dos pés, escala, atraso do passo e a faixa em que cada um foge.
const RING = [[488, 262, 0.9, 0, 1], [516, 258, 0.78, 0.35, 3], [552, 257, 0.74, 0.7, 2], [584, 260, 0.8, 0.15, 1], [602, 267, 0.95, 0.55, 2], [528, 270, 1, 0.85, 4]]
const LEFT = [6, 4, 2, 1, 0]
// O chão da roda, pisado e gasto pela dança noite após noite: a elipse de capim amassado.
const TRAMPLED = [546, 266, 76, 11]
// Gatinho dançando de pé, de frente, com os pés na origem: pernas, tronco, cabeça com as orelhas e a cauda em gancho;
// os braços vão à parte (odo-arm), um acenando e o outro descendo, como no neko-odori.
const LEGS = 'M-4.2 0L-3.4 -8H-0.6L-1 0ZM4.2 0L3.4 -8H0.6L1 0Z'
const TORSO = 'M-3.6 -7Q-6 -12 -5 -17Q-4.6 -21.6 -2 -23H2Q4.6 -21.6 5 -17Q6 -12 3.6 -7Z'
const HEAD = 'M-4.2 -23.4Q-5.4 -27 -4.4 -30.2L-5.2 -34.4L-2 -31.4Q0 -32.2 2 -31.4L5.2 -34.4L4.4 -30.2Q5.4 -27 4.2 -23.4Q0 -21 -4.2 -23.4Z'
const INNER_EARS = 'M-4.4 -31.2L-4.8 -33.4L-3 -31.8ZM4.4 -31.2L4.8 -33.4L3 -31.8Z'
const DANCER_TAIL = 'M3 -9Q12 -10 12 -18Q12 -24 8 -25'
const SHOULDER = 3.8
const ARM = (side: number) => `M0 0Q${side * 3} -3 ${side * 5} -8`
// Marcas das pelagens: o rosto e o peito brancos do hachiware (o "V" invertido entre os olhos), as manchas da mike,
// as listras do tigrado e as meias brancas.
const WHITE_FACE = 'M-3.4 -23.6Q-1.4 -26 -0.6 -30.4H0.6Q1.4 -26 3.4 -23.6Q0 -21.8 -3.4 -23.6Z'
const BIB = 'M-2.6 -22Q0 -20 2.6 -22Q3.4 -16 0 -11Q-3.4 -16 -2.6 -22Z'
const SOCKS = 'M-4.2 0L-4 -2.4H-0.8L-1 0ZM4.2 0L4 -2.4H0.8L1 0Z'
const PATCH_ORANGE = 'M-5.4 -17Q-2 -20.6 1 -16Q0 -11.6 -4.4 -11.4ZM-4.6 -30.4Q-2.2 -32.6 -1 -28.2Q-3 -26 -4.8 -27Z'
const PATCH_BLACK = 'M1.6 -22Q5.2 -21.4 5.2 -15.6Q3 -14.6 1.8 -18ZM2.4 -30.6Q4.4 -31.6 4.8 -28.6Q3.4 -27.4 2.2 -28.4Z'
const TABBY = 'M-4.8 -15.4h3M-5 -12.4h3.4M1.6 -15.4h3.2M1.8 -12.4h3.4M-1.2 -30.4l1.2 2l1.2 -2M-4.4 -26.6h1.8M2.6 -26.6h1.8'
const DANCER_EYES: Pt[] = [[-1.7, -26.8], [1.7, -26.8]]
type Coat = { fur: string; ears?: string; patches?: boolean; stripe?: string; face?: boolean; bib?: boolean; socks?: boolean }
// Chatora, kuro, mike, saba, hachiware e shiro, na ordem da roda.
const COATS: Coat[] = [
  { fur: '#C47A3C', stripe: '#7A4018', bib: true },
  { fur: '#1C1816' },
  { fur: '#ECE6DA', ears: '#D89A94', patches: true },
  { fur: '#7E7E7A', stripe: '#34342F' },
  { fur: '#1E1A18', face: true, bib: true, socks: true },
  { fur: '#E6E2DA', ears: '#D89A94' },
]
// Tenugui de cada um, amarrado na cabeça (hokkamuri) com o nó do lado: a cor do pano e o desenho tingido nele.
const CLOTH = 'M-5 -31.6Q0 -35.6 5 -31.6L5.2 -28.4Q0 -30.8 -5.2 -28.4Z'
const CLOTH_KNOT = 'M4.8 -29.4L8 -27.4L7.4 -26L4.6 -27.8Z'
const CLOTH_DOTS: Pt[] = [[-3, -31.2], [-1, -32.8], [1, -31.6], [3, -32.2], [-2.2, -29.8], [2.2, -30]]
const CLOTH_STRIPES = 'M-3 -33.6V-29M-1 -34.2V-29.8M1 -34.2V-29.8M3 -33.6V-29'
const CLOTH_CROSS = 'M-5 -31.2H5'
type Cloth = { cloth: string; ink: string; kind: 'dots' | 'stripes' | 'plain' | 'check' }
const CLOTHS: Cloth[] = [
  { cloth: '#2E4A7A', ink: '#E8E4D8', kind: 'dots' },
  { cloth: '#E8E4D8', ink: '#3A5A8A', kind: 'stripes' },
  { cloth: '#E8E4D8', ink: '#E8E4D8', kind: 'plain' },
  { cloth: '#A83A2E', ink: '#E8D8C8', kind: 'check' },
  { cloth: '#2E4A7A', ink: '#E8E4D8', kind: 'stripes' },
  { cloth: '#5A6A3A', ink: '#E8E4D8', kind: 'dots' },
]
// Sombra de cada dançarino ao luar: deitada para a esquerda e para a frente, como a da nekomata.
const DANCER_SHADOW = 'matrix(1 0 0.5 -0.18 0 0)'
// Bigodes de cada gatinho, três de cada lado do focinho.
const DANCER_WHISKERS = 'M-1.4 -25.4l-4 -0.8M-1.4 -24.8l-4 0.4M-1.4 -24.4l-3.4 1.4M1.4 -25.4l4 -0.8M1.4 -24.8l4 0.4M1.4 -24.4l3.4 1.4'
// O tenugui que cada gato que fugiu deixou cair no capim, dobrado e torto, ao lado de onde dançava.
const DROPPED = 'M0 0Q4 -2.4 9 -1Q10 1 8 2.4Q3 3 -0.6 1.6Z'
const DROPPED_FOLD = 'M2 -0.8Q4 0.4 7.6 0'

// Kuyōtō: a pedra de cima, a base e a laje.
const STELE = 'M618 300V246Q618 238 629 236Q640 238 640 246V300Z'
const STELE_BASE = 'M612 300H646V306H612Z'
const STELE_PLINTH = 'M606 306H652V311H606Z'
const STELE_TEXT = ['寒', '念', '佛', '供', '養', '塔']
// A data gravada ao lado da inscrição: o segundo ano de Genbun (1737).
const STELE_DATE = ['元', '文', '二', '年']
// No alto da pedra, a sílaba-semente (bonji) de Amida, kiriku, no círculo: um risco estilizado do sânscrito.
const BONJI = 'M626.4 242.4Q629 240 631.4 242.6Q629.4 243.6 629 245.4Q628 244 626.4 242.4ZM629 245.4V247.6'
const STELE_CRACK = 'M638.4 262L635.6 268L637 272L634.4 279'
const MOSS = [[620, 296, 4], [638, 290, 3], [624, 252, 2.4], [636, 270, 2]]
const LICHEN = Array.from({ length: 14 }, (_, k): [number, number, number] => [619 + noise(k + 900) * 20, 246 + noise(k + 930) * 52, 0.4 + noise(k + 960) * 0.8])
// Os tubos de bambu de flores (hanatate) dos dois lados da pedra, com ominaeshi e kikyō, e o copinho d'água (mizu).
const HANATATE = [612, 646]
const WATER_CUP = 'M626 300L627 296.4H631L632 300Z'
// Tábuas de sotoba atrás da pedra, de topo recortado em cinco rodas (gorin), com o risco da escrita a pincel.
const SOTOBA = [[623, 80, -6], [633, 86, 3], [641, 76, 9]]
const SOTOBA_TOP = 'M-2 0V-3L-1.4 -3.6L-2 -4.4L-1.4 -5.4H1.4L2 -4.4L1.4 -3.6L2 -3V0Z'
// O incensário de pedra (kōro) diante da laje com três varetas de incenso (senkō) acesas e a fumaça subindo.
const KORO = 'M621 311Q620 307 622 305.6H628Q630 307 629 311Z'
const SENKO = [[623.4, -3], [625, 0], [626.6, 3]]
// Peixinhos secos (niboshi) numa folha de bambu: a oferenda de quem sabe que o memorial é dos gatos.
const BAMBOO_LEAF = 'M634 308Q640 304.4 648 306Q642 309.6 634 308Z'
const NIBOSHI = [[637, 306.6, -8], [641, 306.2, 6], [644.4, 306.4, -4]]
const NIBOSHI_FISH = 'M0 0Q1.6 -0.8 3.4 0L4.2 -0.6V0.6L3.4 0Q1.6 0.8 0 0Z'

// Gente da loja: o aprendiz de cabeça raspada e o patrão de coque (chonmage), em silhueta contra a luz da lanterna.
const DETCHI = 'M196 292L198 266Q194 262 196 256Q200 250 206 254Q209 258 206 264L208 292Z'
const MASTER = 'M170 292L172 260Q168 256 170 248Q174 242 182 246Q186 250 183 258L186 292Z'
const TOPKNOT = 'M176 244Q178 240 182 241L181 244Z'
// O aprendiz segura a concha (hishaku) com que joga água na gata, e o balde (teoke) está aos pés dele; o quimono de
// listras (shima) do uniforme de aprendiz.
const LADLE = 'M197 268L188 254'
const LADLE_CUP = 'M185.2 252.2L190 250.4L191.4 254.6L186.6 256.4Z'
const TEOKE = 'M190 292L189 284H197L196 292Z'
const DETCHI_STRIPES = 'M199 268V290M201.6 268V291M204.2 268V291'
// Rim de luz da lanterna no rosto e no ombro de cada um, que vem da direita.
const DETCHI_RIM = 'M206 255Q208.6 258 206 263.4M206.4 266L207.4 280'
const MASTER_RIM = 'M182 246.4Q185.4 250 183 257.4M183.6 260L185 276'
// Castiçal de mão (teshoku) com que o patrão sai a 50%, antes de pegar a vassoura: o prato, a vela e a chama.
const TESHOKU = 'M184 262L190 258M188 258.6H193L192 260H189Z'
const CANDLE = 'M190 258.6V254.4H191.4V258.6Z'
const CANDLE_FLAME = 'M190.7 254.4Q189.4 252 190.8 249.6Q192 252 190.7 254.4Z'
// Vassoura de palha (hōki) que o patrão ergue para enxotar os gatos a partir de 25%.
const BROOM_STICK = 'M168 262L154 226'
const BROOM_HEAD = 'M156 230L148 214L152 212L160 228Z'
const BROOM_STRAWS = 'M149 214L146.6 209M150.6 213L149 207.6M152 212.4L151.6 207'
// Galo do amanhecer no telhado: corpo, crista e a cauda em arco.
const ROOSTER = 'M0 0C2 -6 8 -8 12 -6L14 -12L17 -9L16 -4C18 0 16 6 10 8C4 9 -2 6 0 0Z'
const ROOSTER_TAIL = 'M0 1C-8 -2 -12 -10 -10 -18C-6 -12 -4 -8 2 -4Z'
// Corvos da manhã (asagarasu) que passam sobre a estação no amanhecer.
const CROWS = [[220, 60, 0], [246, 72, 1], [270, 54, 2], [300, 66, 3]]
const CROW = 'M0 0Q-3 -3.4 -8 -2Q-5 -0.6 -3.4 0.6Q-1.4 0.4 0 1.4Q1.4 0.4 3.4 0.6Q5 -0.6 8 -2Q3 -3.4 0 0Z'
// Orvalho no capim do amanhecer: gotas que brilham nas pontas.
const DEW = Array.from({ length: 30 }, (_, k): Pt => [380 + noise(k + 980) * 300, 262 + noise(k + 1010) * 64])

type Scene = { s: number; lure: boolean; dawn: boolean }
const tone = (dawn: boolean, [night, day]: string[]) => (dawn ? day : night)

function Sky({ s, dawn }: Scene) {
  const def = useDef()
  const clear = s < 2 && !dawn
  return (
    <g>
      <rect width={W} height="330" fill={def.url('odo-sky')} />
      {clear && (
        <g opacity={s ? 0.6 : 1}>
          <ellipse cx="330" cy="46" rx="400" ry="22" transform={`rotate(${MILKY_TILT} 330 46)`} fill="#B8C4E8" opacity={0.07} filter={def.url('odo-blur')} />
          <ellipse cx="330" cy="46" rx="300" ry="8" transform={`rotate(${MILKY_TILT} 330 46)`} fill="#D8DEF4" opacity={0.06} filter={def.url('odo-blur')} />
          <g fill="#E8ECF8" opacity={0.55}>
            {MILKY_DUST.map(([x, y, r], i) => <circle key={i} cx={num(x)} cy={num(y)} r={num(r)} />)}
          </g>
        </g>
      )}
      {!dawn && (
        <g fill="#F4F0E0">
          {STARS.map(([x, y, r], i) => <circle key={i} className="odo-star" cx={num(x)} cy={num(y)} r={num(r)} style={{ '--i': i % 7 } as CSSProperties} />)}
        </g>
      )}
      {s === 0 && <path className="odo-meteor" d={METEOR} stroke="#F4F0E0" strokeWidth={0.8} strokeLinecap="round" />}
      {clear && (
        <g>
          <path d={TRIANGLE_LINES} fill="none" stroke="#C8D0F0" strokeWidth={0.3} opacity={0.12} strokeDasharray="1 3" />
          {SUMMER_TRIANGLE.map(([x, y, name]) => (
            <g key={name}>
              <circle cx={x} cy={y} r="3.4" fill="#E8F0FF" opacity={0.15} filter={def.url('odo-blur')} />
              <circle className="odo-star" cx={x} cy={y} r="1.2" fill={name === 'Altair' ? '#FFF4E0' : '#E8F0FF'} style={{ '--i': x % 7 } as CSSProperties} />
              <path d={`M${x - 3} ${y}H${x + 3}M${x} ${y - 3}V${y + 3}`} stroke="#E8F0FF" strokeWidth={0.3} opacity={0.5} />
            </g>
          ))}
        </g>
      )}
      {(s === 2 || s === 3) && (
        <circle cx={MOON[0]} cy={MOON[1]} r={MOON_KASA} fill="none" stroke="#E8E4F0" strokeWidth={2.4} opacity={0.14} filter={def.url('odo-blur')} />
      )}

      {/* A lua cheia de outono com o coelho do mochi; amanhecendo, ela se põe atrás das colinas, no oeste. */}
      <g className="odo-moon" style={{ translate: dawn ? '60px 120px' : undefined, opacity: dawn ? 0.35 : 1 }}>
        <circle cx={MOON[0]} cy={MOON[1]} r="62" fill={def.url('odo-halo')} />
        <circle cx={MOON[0]} cy={MOON[1]} r="22" fill={def.url('odo-moon')} />
        <g transform={`translate(${pt(MOON)})`} fill="#C8B88E" opacity={0.55}>
          <path d={RABBIT_BODY} />
          <path d={RABBIT_HEAD} />
          <path d={RABBIT_EARS} />
          <path d={USU} />
          <path d={KINE} fill="none" stroke="#C8B88E" strokeWidth={1.6} strokeLinecap="round" />
        </g>
        <path d="M538 56q4 -3 8 0q-3 4 -8 0Z M552 70q5 -2 8 1q-4 3 -8 -1Z M556 52q3 -1 5 1q-2 2 -5 -1Z" fill="#CFC096" opacity={0.3} />
        {/* Terminador apagado no lado de baixo: a lua de outono fica dourada perto da borda. */}
        <circle cx={MOON[0]} cy={MOON[1]} r="22" fill="none" stroke="#E8D49A" strokeWidth={1.4} opacity={0.4} />
      </g>
      {clear && (
        <g className="odo-geese">
          {GEESE.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path className="odo-goose" d={GOOSE} fill="none" stroke="#141826" strokeWidth={0.8} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />
            </g>
          ))}
        </g>
      )}
      <g className="odo-clouds">
        {CLOUDS.slice(0, COVER[s]).map(([x, y, r], i) => (
          <g key={i} className="odo-cloud" style={{ '--i': i } as CSSProperties}>
            <ellipse cx={x} cy={y} rx={r * 1.8} ry={r * 0.55} fill={def.url('odo-cloud')} />
            <ellipse cx={x - r * 0.6} cy={y - r * 0.25} rx={r} ry={r * 0.45} fill={def.url('odo-cloud')} />
            <path d={`M${x - r * 1.6} ${y + r * 0.3}Q${x} ${y + r * 0.1} ${x + r * 1.6} ${y + r * 0.34}`} fill="none" stroke="#C8C4D8" strokeWidth={0.6} opacity={0.35} />
            {/* A borda de cima, prateada pela lua atrás da nuvem. */}
            <path d={`M${x - r * 1.2} ${y - r * 0.4}Q${x - r * 0.6} ${y - r * 0.8} ${x} ${y - r * 0.45}`} fill="none" stroke="#E8E4D0" strokeWidth={0.8} opacity={0.3} />
            {/* Asayake: no amanhecer o sol, ainda abaixo do horizonte, tinge de rosa a barriga das nuvens. */}
            {dawn && <ellipse cx={x} cy={y + r * 0.22} rx={r * 1.6} ry={r * 0.24} fill="#F0A088" opacity={0.45} />}
          </g>
        ))}
      </g>
      {s < 2 && !dawn && BATS.map(([x, y, i]) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="odo-bat" style={{ '--i': i } as CSSProperties}>
            <path className="odo-wing" d={BAT} fill="#0A0C16" style={{ '--i': i } as CSSProperties} />
          </g>
        </g>
      ))}
      {dawn && CROWS.map(([x, y, i]) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="odo-crows" style={{ '--i': i } as CSSProperties}>
            <path className="odo-wing" d={CROW} fill="#141210" style={{ '--i': i } as CSSProperties} />
          </g>
        </g>
      ))}
    </g>
  )
}

function Distance({ dawn }: Scene) {
  const def = useDef()
  return (
    <g>
      <path d={OYAMA} fill="#263452" opacity={0.85} />
      <path d={OYAMA_RIDGE} fill="none" stroke="#8A98B8" strokeWidth={0.6} opacity={0.35} />
      <path d={FUJI} fill={def.url('odo-fuji')} opacity={0.75} />
      <path d={FUJI_SHADE} fill="#141C34" opacity={0.25} />
      <path d={HOEI} fill="#4A5A80" opacity={0.8} />
      <path d={FUJI_SNOW} fill="#E8ECF4" opacity={0.8} />
      <path d={SNOW_FINGERS} fill="#E8ECF4" opacity={0.6} />
      <path d={FUJI_GULLIES} fill="none" stroke="#D8DEEA" strokeWidth={0.6} opacity={0.35} />
      {/* Fuji vermelho do amanhecer: o sol nasce às costas de quem olha para o oeste e acende o cume primeiro. */}
      {dawn && (
        <g className="odo-alpenglow">
          <path d={FUJI} fill="#F0A070" opacity={0.3} />
          <path d={FUJI_SNOW} fill="#FFC8B0" opacity={0.7} />
          <path d={SNOW_FINGERS} fill="#FFC8B0" opacity={0.5} />
        </g>
      )}
      <path d={RIDGES} fill="#22304E" />
      <path d={RIDGES.slice(0, RIDGES.indexOf('V'))} fill="none" stroke="#8A98B8" strokeWidth={0.6} opacity={0.4} />
      <path d={RIVER} fill={dawn ? '#B8A8B8' : '#3A4A6E'} opacity={0.8} />
      <path d={BRIDGE} fill="none" stroke={dawn ? '#5A4A3A' : '#1A1612'} strokeWidth={1.4} />
      <path d={BRIDGE} fill="none" stroke={dawn ? '#5A4A3A' : '#1A1612'} strokeWidth={0.4} transform="translate(0 -2)" />
      <path d={BRIDGE_PIERS.map((x) => `M${x} ${x < 386 ? 211.4 : 211} V216`).join('')} stroke={dawn ? '#5A4A3A' : '#1A1612'} strokeWidth={0.6} />
      {!dawn && RIVER_GLINTS.map(([x, y, w], i) => (
        <path key={i} className="odo-star" d={`M${x - w / 2} ${y}H${x + w / 2}`} stroke="#F4ECD0" strokeWidth={0.6} opacity={0.7} style={{ '--i': i } as CSSProperties} />
      ))}
      <g className="odo-mist" opacity={dawn ? 0.45 : 0.22} filter={def.url('odo-blur')}>
        {VALLEY_MIST.map(([x, y, w], i) => <ellipse key={i} cx={x} cy={y} rx={w} ry="4" fill="#9AA8C8" style={{ '--i': i } as CSSProperties} />)}
      </g>
      <path d={HILLS} fill="#18221E" />
      <g fill="#18221E">
        {HILL_TREES.map(([x, y, r], i) => <circle key={i} cx={num(x)} cy={num(y)} r={num(r)} />)}
        {SUGI.map(([x, h]) => {
          const base = 222 + Math.sin(x / 70) * 4
          return <path key={x} d={`M${x - 4} ${num(base)}L${x} ${num(base - h)}L${x + 4} ${num(base)}Z`} />
        })}
      </g>
    </g>
  )
}

// As casas da estação: dormindo na isca, acordando janela por janela com o barulho da roda, e com a fumaça das
// cozinhas no amanhecer.
function Town({ s, lure, dawn }: Scene) {
  const def = useDef()
  const lit = lure ? 0 : TOWN_LIT[s]
  return (
    <g>
      <g stroke="#1E1814" strokeWidth={1.6} strokeLinecap="round">
        <path d={YAGURA_LEGS} />
        <path d={YAGURA_BRACES} strokeWidth={0.7} />
        <path d={YAGURA_LADDER} strokeWidth={0.6} />
      </g>
      <path d="M230 190H245V192H230Z" fill="#1E1814" />
      <path d={YAGURA_ROOF} fill="#1E1814" />
      <path d={HANSHO} fill="#3A3A34" stroke="#8A8A7A" strokeWidth={0.3} />
      <path d={HAMMER} stroke="#2A2420" strokeWidth={0.5} />
      {s === 3 && <path d={BANNIN} fill="#14100E" />}
      {/* O vigia bate o sino em toques espaçados (o aviso de que não é fogo perto), e o som sai em ondas. */}
      {s === 3 && [0, 1, 2].map((i) => (
        <path key={i} className="odo-crow" d={`M${231.4 - i * 2.4} ${185 - i}q-2 3 0 6M${242.6 + i * 2.4} ${185 - i}q2 3 0 6`} fill="none" stroke="#E8DCC0" strokeWidth={0.4} style={{ '--i': i } as CSSProperties} />
      ))}
      {HOUSES.map(([x, w, h, rh, front], i) => {
        const top = 240 - h
        const roof = front
          ? `M${x - 2} ${top}L${x + w / 2} ${top - rh}L${x + w + 2} ${top}Z`
          : `M${x - 2} ${top}H${x + w + 2}L${x + w - 2} ${top - rh}H${x + 2}Z`
        const on = i < lit
        return (
          <g key={x}>
            <path d={`M${x} ${top}H${x + w}V240H${x}Z`} fill="#221C18" />
            <path d={AMADO(x, w, top)} stroke={dawn ? '#0E0A08' : '#2E2620'} strokeWidth={dawn ? 2.4 : 0.5} />
            <path d={roof} fill="#1A1A1E" />
            <path d={front ? `M${x + w / 2} ${top - rh}L${x + w + 2} ${top}` : `M${x + 2} ${top - rh}H${x + w - 2}`} stroke="#5A6070" strokeWidth={0.5} opacity={0.5} />
            {VENTS.includes(i) && <path d={`M${x + w * 0.6} ${top - rh - 2}h3v2.4h-3Z`} fill="#1A1A1E" />}
            <path d={`M${x + w * 0.3} ${top + 3}h${num(w * 0.34)}v3.4h${num(-w * 0.34)}Z`} fill={on ? '#FFC468' : '#14100E'} className={on ? 'odo-window' : undefined} />
            {on && <circle cx={x + w * 0.47} cy={top + 4.6} r="7" fill={def.url('odo-lamp')} />}
            {i === 1 && s >= 3 && !dawn && <path d={PEEKER} transform={`translate(${x + w * 0.36} ${top + 6.4}) scale(0.9)`} fill="#120E0C" />}
            {i === HATAGO && (
              <g>
                {HATAGO_LAMPS.map((lx) => (
                  <g key={lx}>
                    <path d={`M${lx} ${top}v1.4`} stroke="#141010" strokeWidth={0.4} />
                    <ellipse cx={lx} cy={top + 3.2} rx="1.6" ry="2.2" fill={dawn ? '#C8B898' : '#F4B860'} />
                    {!dawn && <circle cx={lx} cy={top + 3.2} r="5" fill={def.url('odo-lamp')} />}
                  </g>
                ))}
                {KO_BOARDS.map((k) => (
                  <path key={k} d={`M${x + 1.6 + k * 2} ${top + 0.6}h1.4v2.6h-1.4Z`} fill={k % 2 ? '#C8B890' : '#A89A70'} opacity={dawn ? 0.9 : 0.5} />
                ))}
                <path d={`M${x + 10} 233.4h3.4v6.6h-3.4Z`} fill={dawn ? '#D8CCB0' : '#F0D8A0'} stroke="#2A1E14" strokeWidth={0.3} />
                <text x={x + 11.7} y="236.2" fontSize="2.2" textAnchor="middle" fill="#2A1E14" fontFamily="serif">御</text>
                <text x={x + 11.7} y="238.8" fontSize="2.2" textAnchor="middle" fill="#2A1E14" fontFamily="serif">宿</text>
              </g>
            )}
            {dawn && VENTS.includes(i) && (
              <path className="odo-smoke" d={`M${x + w * 0.6 + 1.5} ${top - rh - 3}q-3 -6 1 -12q4 -6 0 -14`} fill="none" stroke="#C8C0B8" strokeWidth={2.4} strokeLinecap="round" opacity={0.5}
                style={{ '--i': i } as CSSProperties} />
            )}
          </g>
        )
      })}
    </g>
  )
}

function Road({ s, dawn }: Scene) {
  const def = useDef()
  return (
    <g>
      {/* Estrada do Tōkaidō com os sulcos das rodas e dos cascos, o ichirizuka e os pinheiros da beira. */}
      {STUBBLE.map(([x, y], i) => <path key={i} d={`M${num(x)} ${num(y)}l-0.6 -2M${num(x + 0.8)} ${num(y)}l0.4 -2.2`} stroke={dawn ? '#8A7A48' : '#2A3026'} strokeWidth={0.4} />)}
      {HAZA.map(([x, w]) => (
        <g key={x}>
          <path d={`M${x} 238V224M${x + w / 2} 238V223M${x + w} 238V224M${x - 2} 226H${x + w + 2}`} stroke="#2A2218" strokeWidth={0.8} />
          <path d={`M${x} 224L${x - 3} 238M${x + w} 224L${x + w + 3} 238`} stroke="#2A2218" strokeWidth={0.5} />
          {Array.from({ length: Math.floor(w / 2.4) }, (_, k) => (
            <path key={k} d={SHEAF} transform={`translate(${x + 1.2 + k * 2.4} 226)`} fill={dawn ? (k % 2 ? '#C8A858' : '#B89848') : (k % 2 ? '#4A4430' : '#3E3A28')} />
          ))}
        </g>
      ))}
      <path d={KAKASHI} fill="none" stroke="#2A2218" strokeWidth={0.8} />
      <path d="M601 226H607L606.4 232H601.6Z" fill={dawn ? '#6A5A7A' : '#2A2630'} />
      <circle cx="604" cy="222.6" r="1.6" fill={dawn ? '#D8CCB0' : '#4A4638'} />
      <path d={KAKASHI_HAT} fill={dawn ? '#B8A070' : '#3E3626'} />
      <path d="M598 226l-1.6 1.6M610 226l1.6 1.6" stroke="#2A2218" strokeWidth={0.4} />
      <path d={ROAD} fill={dawn ? '#9A8C70' : '#5E5A4E'} />
      <path d={ROAD_RUTS} fill="none" stroke="#2E2C26" strokeWidth={0.7} opacity={0.5} />
      <path d={ICHIRIZUKA} fill="#1C2420" />
      <path d="M434 236Q440 230 450 229.4" fill="none" stroke="#6A7A68" strokeWidth={0.6} opacity={0.4} />
      <path d={ENOKI_TRUNK} fill="none" stroke="#1E1812" strokeWidth={1.4} strokeLinecap="round" />
      {ENOKI_CROWN.map(([x, y, rx, ry], i) => (
        <g key={i}>
          <path d={blob([x, y], rx, ry, i * 13 + 500, 0.35)} fill={dawn ? '#7A7030' : '#18241C'} />
          <path d={blob([x + 2, y - 2], rx * 0.6, ry * 0.5, i * 13 + 520, 0.4)} fill={dawn ? '#B8A048' : '#2A3A2E'} opacity={0.6} />
        </g>
      ))}
      {PINES.map(([x, h, lean], i) => {
        const top: Pt = [x + lean, 240 - h]
        return (
          <g key={i}>
            <path d={`M${x - 2.4} 241Q${x - 1} ${240 - h / 2} ${pt(top)}L${num(top[0] + 2)} ${num(top[1] + 2)}Q${x + 2} ${240 - h / 2} ${x + 2.4} 241Z`} fill="#1E1812" />
            {/* Casca do pinheiro-negro em placas, e o luar na beira de cá do tronco. */}
            <path d={[0.2, 0.36, 0.52, 0.68].map((k) => `M${num(x - 1.4 + lean * k)} ${num(240 - h * k)}h2.2`).join('')} stroke="#3A2E22" strokeWidth={0.5} />
            <path d={`M${x + 2} 240Q${x + 2.6} ${240 - h / 2} ${num(top[0] + 1.6)} ${num(top[1] + 3)}`} fill="none" stroke="#8A8070" strokeWidth={0.4} opacity={0.35} />
            {PADS.map(([dx, dy, w], j) => (
              <g key={j}>
                <path d={`M${num(top[0] + dx - w)} ${num(top[1] + dy + 3)}Q${num(top[0] + dx)} ${num(top[1] + dy - 6)} ${num(top[0] + dx + w)} ${num(top[1] + dy + 3)}Z`} fill="#142018" />
                <path d={`M${num(top[0] + dx - w * 0.8)} ${num(top[1] + dy)}Q${num(top[0] + dx)} ${num(top[1] + dy - 5.4)} ${num(top[0] + dx + w * 0.8)} ${num(top[1] + dy)}`} fill="none" stroke="#5A7A6A" strokeWidth={0.6} opacity={0.5} />
                {/* Galhos que saem do tronco para cada tufo. */}
                {j > 0 && <path d={`M${num(top[0] + lean * 0.2)} ${num(top[1] + dy + 4)}Q${num(top[0] + dx * 0.5)} ${num(top[1] + dy + 4)} ${num(top[0] + dx)} ${num(top[1] + dy + 2)}`} fill="none" stroke="#1E1812" strokeWidth={0.9} />}
              </g>
            ))}
            {/* Pinhas pendendo debaixo do tufo de cima. */}
            <ellipse cx={num(top[0] + 5)} cy={num(top[1] + 4)} rx="1" ry="1.4" fill="#3A2C1E" />
          </g>
        )
      })}
      {s < 3 && !dawn && (
        <g transform={`translate(${pt(OWL_AT)})`}>
          <path d={OWL_BODY} fill="#3A3026" />
          <path d={OWL_WINGS} fill="none" stroke="#1E1812" strokeWidth={0.6} />
          <path d={OWL_BREAST} stroke="#C8B898" strokeWidth={0.4} opacity={0.6} />
          <path d="M-1.4 0.4v1.6M1.4 0.4v1.6" stroke="#8A7A50" strokeWidth={0.5} />
          <g className="odo-owl-head">
            <path d={OWL_HEAD} fill="#4A3E30" />
            <path d={OWL_DISC} fill="#8A7A62" />
            <circle className="odo-owl-eye" cx="-1.3" cy="-9.2" r="0.8" fill="#E8C860" />
            <circle className="odo-owl-eye" cx="1.3" cy="-9.2" r="0.8" fill="#E8C860" />
            <path d="M0 -8.6l-0.4 1l0.4 0.6l0.4 -0.6Z" fill="#3A2A18" />
          </g>
        </g>
      )}
      {s === 3 && (
        <g className="odo-bat" transform="translate(372 150) rotate(-8)" style={{ '--i': 0 } as CSSProperties}>
          <path d={OWL_FLIGHT} fill="#2A2218" />
          <path d={OWL_FLIGHT_BARS} stroke="#8A7A62" strokeWidth={0.4} />
          <path d="M-1.6 -0.8Q0 -3 1.6 -0.8Q0 0.6 -1.6 -0.8Z" fill="#4A3E30" />
          <circle cx="-0.6" cy="-1.2" r="0.35" fill="#E8C860" />
          <circle cx="0.6" cy="-1.2" r="0.35" fill="#E8C860" />
        </g>
      )}
      <g transform={`translate(${JOYATO[0]} ${JOYATO[1]})`}>
        <path d="M-4.4 0H4.4V1.6H-4.4Z" fill="#3E403E" />
        <path d={JOYATO_BODY} fill={def.url('odo-stone')} stroke="#2A2C2A" strokeWidth={0.3} />
        <path d={JOYATO_BOX} fill="#2A2C2A" />
        <path d="M-2.6 -16.6H2.6V-13.4H-2.6Z" fill={dawn ? '#5A5A52' : '#F4B860'} />
        <path d={JOYATO_ROOF} fill={def.url('odo-stone')} stroke="#2A2C2A" strokeWidth={0.3} />
        <circle cx="0" cy="-23.6" r="0.8" fill="#6A6E6C" />
        {!dawn && <circle className="odo-flame" cx="0" cy="-15" r="9" fill={def.url('odo-lamp')} />}
        {['秋', '葉'].map((c, i) => <text key={c} x="0" y={-8 + i * 3.6} fontSize="2.6" textAnchor="middle" fill="#1E201E" fontFamily="serif">{c}</text>)}
      </g>
      {s === 2 && (
        <g transform="translate(372 247)">
          {SOBA_STALLS.map(([x, w]) => <path key={x} d={`M${x - w / 2} -1V-8H${x + w / 2}V-1Z`} fill="#3A2A1E" stroke="#1A120C" strokeWidth={0.3} />)}
          <path d="M-15 -4.4H-9M9 -5H15M9 -2.6H15" stroke="#5A4430" strokeWidth={0.4} />
          <path d={SOBA_POLE} stroke="#5A4430" strokeWidth={0.8} strokeLinecap="round" />
          <path d={SOBA_MAN} fill="#14100E" />
          <path d="M-2 -12.6Q0.8 -15 3.6 -12.6Z" fill="#14100E" />
          <path d="M-14 -9.4V-11" stroke="#14100E" strokeWidth={0.3} />
          <path d="M-15.4 -11h2.8v-4h-2.8Z" fill="#F0B058" stroke="#5A3A1A" strokeWidth={0.2} />
          <text x="-14" y="-12.2" fontSize="1.8" textAnchor="middle" fill="#3A1E0E" fontFamily="serif">二八</text>
          <circle cx="-14" cy="-13" r="6" fill={def.url('odo-lamp')} />
          {[0, 1].map((i) => <path key={i} className="odo-smoke" d={`M${-13 + i * 2} -8.4q-1 -2.4 0.6 -4.6`} fill="none" stroke="#C8C4B8" strokeWidth={0.4} style={{ '--i': i } as CSSProperties} />)}
        </g>
      )}
      {s === 3 && (
        <g transform="translate(356 246)">
          <path d={NEIGHBOR} fill="#14100E" />
          <path d="M3 -8L6 -5V-2" fill="none" stroke="#14100E" strokeWidth={0.6} />
          <ellipse cx="6" cy="-0.4" rx="1.4" ry="2" fill="#F0B058" />
          <circle cx="6" cy="-0.4" r="7" fill={def.url('odo-lamp')} />
        </g>
      )}
      {dawn && (
        <g transform="translate(560 246)">
          <g className="odo-walk">
            <path d={BUNDLE} fill="#5A4A3A" />
            <path d={TRAVELER} fill="#2A2420" />
            <path d={KASA} fill="#B8A070" stroke="#5A4A2A" strokeWidth={0.3} />
            <path d="M1.4 -14.4L1.4 -12.4" stroke="#5A4A2A" strokeWidth={0.3} />
            <path d={STAFF} stroke="#6A5434" strokeWidth={0.6} strokeLinecap="round" />
            <path d="M-0.6 -5h1.6v2.4h-1.6Z" fill="#E8DCC0" opacity={0.8} />
          </g>
        </g>
      )}
      {(s === 2 || s === 3) && (
        <g transform="translate(398 247)">
          <path d={DOG} fill="#1A1612" />
          <path d="M-4.2 -9.4l-1.6 1" stroke="#1A1612" strokeWidth={0.6} />
          {[0, 1, 2].map((i) => <path key={i} className="odo-crow" d={`M${-7 - i * 3} ${-11 + i}q-2 2.4 0 5`} fill="none" stroke="#C8C4B8" strokeWidth={0.6} style={{ '--i': i } as CSSProperties} />)}
        </g>
      )}
      <path d={SIGNPOST} fill={def.url('odo-stone')} stroke="#2A2C2A" strokeWidth={0.5} />
      {SIGN_TEXT.map((c, i) => <text key={i} x="286" y={241 + i * 3.8} fontSize="3.6" textAnchor="middle" fill="#1E201E" fontFamily="serif">{c}</text>)}
      <path d={JIZO} fill={def.url('odo-stone')} stroke="#2A2C2A" strokeWidth={0.4} />
      <path d={JIZO_HEAD} fill={def.url('odo-stone')} stroke="#2A2C2A" strokeWidth={0.4} />
      <path d={JIZO_CAP} fill="#A8342A" />
      <path d={JIZO_BIB} fill="#B83A2E" stroke="#6A1E16" strokeWidth={0.3} />
      <path d="M299 244.6h0.8M301 244.6h0.8M299.8 246h0.6" stroke="#2A2C2A" strokeWidth={0.3} />
      <path d="M300 254V262M298 256Q300 258 302 256" fill="none" stroke="#2A2C2A" strokeWidth={0.3} opacity={0.6} />
      {JIZO_STONES.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.7} fill="#6A6E6C" stroke="#2A2C2A" strokeWidth={0.2} />)}
      <path d={RI_POST} fill={dawn ? '#A8987A' : '#3A342A'} />
      {['一', '里'].map((c, i) => <text key={c} x="467" y={232 + i * 3} fontSize="2.4" textAnchor="middle" fill="#1A1612" fontFamily="serif">{c}</text>)}
    </g>
  )
}

// As flores do outono do campo, uma função por espécie, nas cores da noite ou do amanhecer.
function Flowers({ dawn }: Scene) {
  const stem = tone(dawn, STEM)
  return (
    <g>
      {HAGI.map(([x, y, h, seed]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {hagiStems(h, seed * 31).map(({ d, flowers }, k) => (
            <g key={k}>
              <path d={d} fill="none" stroke={stem} strokeWidth={0.6} />
              {flowers.map(([fx, fy], j) => <ellipse key={j} cx={num(fx)} cy={num(fy)} rx="1.1" ry="0.7" fill={tone(dawn, BLOOM.hagi)} />)}
            </g>
          ))}
        </g>
      ))}
      {OMINAESHI.map(([x, y, h]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={`M0 0Q1 ${-h / 2} 0 ${-h}M0 ${-h * 0.8}L-5 ${-h - 1}M0 ${-h * 0.8}L5 ${-h - 1}`} fill="none" stroke={stem} strokeWidth={0.6} />
          <path d={`M-2 ${-h * 0.3}l-3 -1.6M1 ${-h * 0.5}l3 -1.4`} stroke={stem} strokeWidth={1} strokeLinecap="round" />
          <g fill={tone(dawn, BLOOM.ominaeshi)}>
            {UMBEL.map(([ux, uy], k) => <circle key={k} cx={num(ux)} cy={num(uy - h - 1)} r="0.8" />)}
          </g>
        </g>
      ))}
      {FUJIBAKAMA.map(([x, y, h]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={`M0 0V${-h}M0 ${-h * 0.7}L-4 ${-h - 2}M0 ${-h * 0.7}L4 ${-h - 1}`} fill="none" stroke={stem} strokeWidth={0.6} />
          {[[-4, -h - 3], [0, -h - 2], [4, -h - 2]].map(([cx, cy], k) => (
            <path key={k} d={blob([cx, cy], 2.4, 1.8, x + k, 0.5)} fill={tone(dawn, BLOOM.fujibakama)} opacity={0.9} />
          ))}
        </g>
      ))}
      {KIKYO.map(([x, y, h, buds]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={`M0 0Q-1 ${-h / 2} 0 ${-h}M0 ${-h * 0.6}l3 -3`} fill="none" stroke={stem} strokeWidth={0.6} />
          <path d={`M-1 ${-h * 0.4}l-2.4 -1.2`} stroke={stem} strokeWidth={0.9} strokeLinecap="round" />
          <g transform={`translate(0 ${-h - 2})`}>
            <path d={KIKYO_STAR} fill={tone(dawn, BLOOM.kikyo)} />
            <path d={KIKYO_STAR} fill="none" stroke="#D8D4F0" strokeWidth={0.3} opacity={0.5} />
            <circle r="0.7" fill="#E8E4C8" />
          </g>
          {buds > 1 && (
            <g transform={`translate(3 ${-h * 0.6 - 3})`}>
              <path d={KIKYO_BUD} fill={tone(dawn, BLOOM.kikyo)} opacity={0.9} />
            </g>
          )}
        </g>
      ))}
      {NADESHIKO.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 0Q-1 -3 0 -6M0 -3l-3 -1" fill="none" stroke={stem} strokeWidth={0.5} />
          <g transform="translate(0 -6)" fill={tone(dawn, BLOOM.nadeshiko)}>
            {[0, 72, 144, 216, 288].map((a) => <path key={a} d={NADESHIKO_PETAL} transform={`rotate(${a})`} />)}
            <circle r="0.6" fill="#8A3A50" />
          </g>
        </g>
      ))}
      <path d={KUZU_VINE} fill="none" stroke={stem} strokeWidth={0.7} />
      {KUZU_LEAVES.map(([x, y, a]) => <path key={y} d={KUZU_LEAF} transform={`translate(${x} ${y}) rotate(${a})`} fill={dawn ? '#5A6A34' : '#2A3A28'} />)}
      <path d={KUZU_SPIKE} fill="none" stroke={tone(dawn, BLOOM.kuzu)} strokeWidth={2} strokeLinecap="round" />
    </g>
  )
}

// Grilos cantando no capim e o rastro das patas da gata até a roda.
function Crickets({ s, dawn }: Scene) {
  const def = useDef()
  return (
    <g>
      {FENCE_POSTS.map((x) => <path key={x} d={`M${x} 250V270`} stroke="#3A2E1E" strokeWidth={1.6} />)}
      <path d={FENCE} fill="none" stroke={dawn ? '#8A7A50' : '#3E3424'} strokeWidth={0.8} />
      <path d="M330 254H386" stroke="#C8B878" strokeWidth={0.3} opacity={0.4} transform="translate(0 -0.6)" />
      {/* As amarrações de corda de palmeira (shuro) nos cruzamentos. */}
      <path d={FENCE_POSTS.map((x) => `M${x - 1} 253l2 2M${x - 1} 261l2 2`).join('')} stroke="#1A140C" strokeWidth={0.6} />
      <path d={PATH} fill="none" stroke={dawn ? '#7A7A52' : '#34402E'} strokeWidth={7} strokeLinecap="round" opacity={0.5} />
      <path d={PATH} fill="none" stroke={dawn ? '#9A9466' : '#46543E'} strokeWidth={2} strokeLinecap="round" opacity={0.4} strokeDasharray="3 5" />
      {PEBBLES.map(([x, y, r], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.6} fill={def.url('odo-stone')} />
          <path d={`M${x - r * 0.6} ${y - r * 0.3}Q${x} ${y - r * 0.7} ${x + r * 0.5} ${y - r * 0.3}`} fill="none" stroke="#C8CCD0" strokeWidth={0.3} opacity={0.4} />
        </g>
      ))}
      <g transform="translate(476 300) rotate(-12)">
        <path d={WARAJI} fill={dawn ? '#B8A070' : '#5A5038'} />
        <path d={WARAJI_WEAVE} fill="none" stroke="#2E2818" strokeWidth={0.4} opacity={0.7} />
        <path d="M2 -2.4Q4 -5 7 -2.4" fill="none" stroke={dawn ? '#8A7448' : '#4A4030'} strokeWidth={0.5} />
      </g>
      <g fill={dawn ? '#8A8060' : '#3A4030'} opacity={dawn ? 0.8 : 0.5}>
        {TRAIL.map(([x, y], i) => (
          <g key={i} transform={`translate(${num(x)} ${num(y)}) scale(1 .45)`}>
            <ellipse rx="1.6" ry="1.4" />
            {[-1.8, -0.6, 0.6, 1.8].map((dx) => <circle key={dx} cx={dx} cy="-2.2" r="0.6" />)}
          </g>
        ))}
      </g>
      {s < 3 && !dawn && CRICKETS.map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
          <path d="M-4 3Q0 0 6 -1" fill="none" stroke={tone(dawn, STEM)} strokeWidth={0.6} />
          <path d={CRICKET} fill="#2A2418" stroke="#1A140E" strokeWidth={0.3} />
          {[0, 1].map((k) => <path key={k} className="odo-crow" d={`M${-2 - k * 2.4} ${-2 - k}q-1.4 1.6 0 3.4`} fill="none" stroke="#C8C4B0" strokeWidth={0.4} style={{ '--i': k + i } as CSSProperties} />)}
        </g>
      ))}
    </g>
  )
}

function Well({ s, dawn }: Scene) {
  const def = useDef()
  const [tx, ty, trx, try_] = TARAI
  return (
    <g>
      <path d={WELL_POST} fill="none" stroke="#2E241A" strokeWidth={2.6} strokeLinecap="round" />
      <path d={WELL_ROPE} stroke="#5A4A34" strokeWidth={0.5} />
      <path d={WELL_BEAM} stroke="#3E3224" strokeWidth={2.2} strokeLinecap="round" />
      <path d={WELL_BEAM} stroke="#8A7A5A" strokeWidth={0.5} opacity={0.5} transform="translate(0 -0.8)" />
      <path d="M432.6 226.8l2.8 2.4" stroke="#1A140E" strokeWidth={1.6} />
      <path d={blob(WEIGHT, 5, 4, 700, 0.3)} fill={def.url('odo-stone')} />
      <path d={`M${WEIGHT[0] - 1} ${WEIGHT[1] - 4}L461 244`} stroke="#5A4A34" strokeWidth={0.6} />
      <path d={TSURUBE} fill="#5A4630" stroke="#2A2014" strokeWidth={0.4} />
      <path d="M398.6 259H405.4" stroke="#2A2014" strokeWidth={0.6} />
      <path d={WELL_CURB} fill="#4A3A2A" />
      <path d={WELL_HOOPS} fill="none" stroke="#2A2014" strokeWidth={0.8} />
      <path d="M404 273V287.6M410 273.4V288.4M416 273V287.6" stroke="#2E2418" strokeWidth={0.4} opacity={0.6} />
      <path d={WELL_MOUTH} fill="#0A0806" />
      <path d={IGETA} stroke="#5A4630" strokeWidth={1.8} strokeLinecap="square" />
      <path d={IGETA} stroke="#9A8A64" strokeWidth={0.4} opacity={0.5} transform="translate(0 -0.6)" />
      {/* Tina com a água da lavagem: a lua refletida nela, menos de dia e tremendo quando a roda se assusta. */}
      <ellipse cx={tx} cy={ty} rx={trx} ry={try_} fill="#3A2E20" />
      <ellipse cx={tx} cy={ty - 0.6} rx={trx - 1.6} ry={try_ - 1} fill={dawn ? '#8A9AB0' : '#2A3448'} />
      {!dawn && s < 3 && <ellipse className="odo-ripple" cx={tx + 3} cy={ty - 0.8} rx="2.4" ry="0.6" fill="#F4ECD0" opacity={0.7} />}
      <path d={`M${tx - trx} ${ty}V${ty + 2.4}Q${tx} ${ty + 5} ${tx + trx} ${ty + 2.4}V${ty}`} fill="#3A2E20" />
      <path d={`M${tx - trx} ${ty + 1.2}Q${tx} ${ty + 3.6} ${tx + trx} ${ty + 1.2}`} fill="none" stroke="#1E160E" strokeWidth={0.6} />
    </g>
  )
}

// Um gatinho da roda, com a pelagem e o tenugui dele; os pés na origem.
function Dancer({ coat, cloth, delay }: { coat: Coat; cloth: Cloth; delay: number }) {
  const def = useDef()
  const fur = shade(coat.fur, 0.8)
  const white = shade('#ECE6DA', 0.8)
  return (
    <g>
      <g transform={DANCER_SHADOW} fill="#06080A" opacity={0.3}>
        <path d={LEGS} />
        <path d={TORSO} />
        <path d={HEAD} />
      </g>
      <path d={DANCER_TAIL} fill="none" stroke={fur} strokeWidth={2.2} strokeLinecap="round" />
      {coat.stripe && <path d={DANCER_TAIL} fill="none" stroke={shade(coat.stripe, 0.8)} strokeWidth={2.4} strokeDasharray="1.4 2" />}
      <path d={LEGS} fill={fur} />
      <path d={TORSO} fill={fur} />
      <path d={HEAD} fill={fur} />
      <g clipPath={def.url('odo-cat-clip')}>
        {coat.patches && (
          <g>
            <path d={PATCH_ORANGE} fill={shade('#C87A36', 0.8)} />
            <path d={PATCH_BLACK} fill={shade('#1E1A18', 0.8)} />
          </g>
        )}
        {coat.stripe && <path d={TABBY} fill="none" stroke={shade(coat.stripe, 0.8)} strokeWidth={0.8} strokeLinecap="round" />}
        {coat.face && <path d={WHITE_FACE} fill={white} />}
        {coat.bib && <path d={BIB} fill={white} />}
        {coat.socks && <path d={SOCKS} fill={white} />}
        {/* O luar que vem da direita acende a borda de cá de cada um. */}
        <path d="M4.6 -17Q5.6 -12 3.6 -7M4.6 -28Q5 -26 4 -23.6" fill="none" stroke="#E8E4F0" strokeWidth={0.8} opacity={0.35} />
      </g>
      {coat.ears && <path d={INNER_EARS} fill={shade(coat.ears, 0.8)} />}
      {DANCER_EYES.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.55" fill="#E8D86A" />)}
      <path d="M-0.6 -25.2h1.2l-0.6 0.8Z" fill="#C88A84" />
      <path d={DANCER_WHISKERS} fill="none" stroke="#E8E4D8" strokeWidth={0.25} opacity={0.7} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * SHOULDER} -20)`}>
          <g className="odo-arm" style={{ '--d': delay, '--side': side } as CSSProperties}>
            <path d={ARM(side)} fill="none" stroke={fur} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={side * 5} cy="-8.4" r="1.3" fill={coat.socks || coat.bib ? white : fur} />
          </g>
        </g>
      ))}
      <path d={CLOTH} fill={shade(cloth.cloth, 0.85)} />
      <g clipPath={def.url('odo-cloth-clip')} opacity={0.85}>
        {cloth.kind === 'dots' && CLOTH_DOTS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.4" fill={cloth.ink} />)}
        {(cloth.kind === 'stripes' || cloth.kind === 'check') && <path d={CLOTH_STRIPES} stroke={cloth.ink} strokeWidth={0.5} />}
        {cloth.kind === 'check' && <path d={CLOTH_CROSS} stroke={cloth.ink} strokeWidth={0.5} />}
      </g>
      <g className="odo-knot" style={{ '--d': delay } as CSSProperties}>
        <path d={CLOTH_KNOT} fill={shade(cloth.cloth, 0.85)} />
      </g>
    </g>
  )
}

function Stele({ s, dawn }: Scene) {
  const def = useDef()
  return (
    <g>
      {/* Kuyōtō: a pedra do memorial com a inscrição, musgo e, derrotada a nekomata, o tenugui dela por cima. */}
      {SOTOBA.map(([x, h, a]) => (
        <g key={x} transform={`translate(${x} 306) rotate(${a})`}>
          <path d={`M-2 0V${-h}H2V0Z`} fill={dawn ? '#B8A888' : '#5A5244'} stroke="#2A2620" strokeWidth={0.3} />
          <path d={SOTOBA_TOP} transform={`translate(0 ${-h})`} fill={dawn ? '#B8A888' : '#5A5244'} stroke="#2A2620" strokeWidth={0.3} />
          <path d={`M0 ${-h + 4}V${-h + 30}`} stroke="#1A1814" strokeWidth={0.6} strokeDasharray="1.4 0.8" opacity={0.6} />
        </g>
      ))}
      <path d={STELE_PLINTH} fill="#3E403E" />
      <path d={STELE_BASE} fill="#4A4C4A" />
      <path d="M612 300H646" stroke="#8A8C8A" strokeWidth={0.5} opacity={0.5} />
      <path d={STELE} fill={def.url('odo-stone')} stroke="#2A2C2A" strokeWidth={0.6} />
      <path d="M621 248Q629 240 637 248" fill="none" stroke="#C8CCD0" strokeWidth={0.6} opacity={0.5} />
      <circle cx="629" cy="244" r="3.6" fill="none" stroke="#2A2C2A" strokeWidth={0.4} opacity={0.7} />
      <path d={BONJI} fill="none" stroke="#2A2C2A" strokeWidth={0.6} strokeLinecap="round" />
      {STELE_TEXT.map((c, i) => <text key={i} x="629" y={256 + i * 7} fontSize="6.2" textAnchor="middle" fill="#2A2C2A" fontFamily="serif">{c}</text>)}
      {STELE_DATE.map((c, i) => <text key={i} x="637" y={262 + i * 3.6} fontSize="3" textAnchor="middle" fill="#2A2C2A" fontFamily="serif" opacity={0.8}>{c}</text>)}
      <path d={STELE_CRACK} fill="none" stroke="#1E201E" strokeWidth={0.5} opacity={0.7} />
      <g fill="#8A9A7A" opacity={0.5}>
        {LICHEN.map(([x, y, r], i) => <circle key={i} cx={num(x)} cy={num(y)} r={num(r)} />)}
      </g>
      <g fill="#4A6040" opacity={0.8}>
        {MOSS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
      </g>
      {HANATATE.map((x, i) => (
        <g key={x}>
          <path d={`M${x - 2} 306V292H${x + 2}V306Z`} fill="#5A6A3A" stroke="#2A3220" strokeWidth={0.4} />
          <path d={`M${x - 2} 298H${x + 2}`} stroke="#2A3220" strokeWidth={0.5} />
          <path d={`M${x} 292Q${x - 1} 286 ${x - 2} 282M${x} 292Q${x + 1} 285 ${x + 3} 281`} fill="none" stroke={tone(dawn, STEM)} strokeWidth={0.6} />
          <g fill={tone(dawn, i ? BLOOM.kikyo : BLOOM.ominaeshi)}>
            <circle cx={x - 2} cy="281.4" r="1.4" />
            <circle cx={x + 3} cy="280.4" r="1.2" />
            <circle cx={x - 1} cy="283" r="0.9" />
          </g>
        </g>
      ))}
      <path d={WATER_CUP} fill="#C8C4B8" stroke="#5A5852" strokeWidth={0.4} />
      <path d={KORO} fill={def.url('odo-stone')} stroke="#2A2C2A" strokeWidth={0.4} />
      <ellipse cx="625" cy="305.6" rx="3" ry="0.6" fill="#8A8680" />
      {SENKO.map(([x, lean], i) => (
        <g key={x}>
          <path d={`M${x} 305.6L${x + lean * 0.3} 298`} stroke="#3A5A3A" strokeWidth={0.5} />
          {s < 4 && <circle cx={x + lean * 0.3} cy="298" r="0.4" fill="#F08040" />}
          {s < 4 && <path className="odo-smoke" d={`M${x + lean * 0.3} 297.6q-1.4 -3 0.4 -6q1.6 -3 -0.6 -6`} fill="none" stroke="#C8CCD8" strokeWidth={0.4} opacity={0.5} style={{ '--i': i } as CSSProperties} />}
        </g>
      ))}
      <path d={BAMBOO_LEAF} fill={dawn ? '#6A8A4A' : '#2E4228'} />
      <path d="M635 308Q641 306 647.4 306" fill="none" stroke="#1E2A1A" strokeWidth={0.3} />
      {NIBOSHI.map(([x, y, a]) => <path key={x} d={NIBOSHI_FISH} transform={`translate(${x} ${y}) rotate(${a})`} fill="#B8B4A8" stroke="#5A5852" strokeWidth={0.2} />)}
      <ellipse cx="629" cy="296.4" rx="2" ry="0.5" fill={dawn ? '#A8B8C8' : '#5A6478'} />
      {dawn && (
        <g className="odo-offering">
          <path d="M617 244Q629 232 641 244L642 258Q636 254 630 258Q624 254 616 258Z" fill="#3A5A8A" stroke="#1E2E4A" strokeWidth={0.5} />
          <circle cx="629" cy="248" r="3" fill="none" stroke="#E8E4D8" strokeWidth={0.7} />
          <text x="629" y="249.6" fontSize="3.6" textAnchor="middle" fill="#E8E4D8" fontFamily="serif">水</text>
        </g>
      )}
    </g>
  )
}

function Shop({ s, lure, dawn }: Scene) {
  const def = useDef()
  const night = dawn ? 0.15 : 0.45
  const lamp = s >= 2 && !lure && !dawn
  return (
    <g>
      {/* Mizumoto-ya. */}
      <path d={UPPER_WALL} fill="#D8CDB4" />
      <path d={UPPER_WALL} fill="#000000" opacity={night} />
      <path d="M40 132H152V166H40Z" fill="#2A2019" />
      <path d={MUSHIKO} stroke="#C8BCA2" strokeWidth={4} />
      <path d={MUSHIKO} stroke="#000000" strokeWidth={4} opacity={dawn ? 0.1 : 0.4} />
      {s >= 2 && <path className="odo-window" d="M40 132H152V166H40Z" fill="#FFC060" opacity={0.35} />}
      {s === 3 && (
        <g opacity={0.8}>
          <path d={OKAMI} fill="#1A1210" />
          <path d={OKAMI_HAIR} fill="#0E0A08" />
          <path d="M94 135.4L100 133.6" stroke="#C8A040" strokeWidth={0.6} />
        </g>
      )}
      {/* Rachaduras e manchas de chuva no reboco do sobrado. */}
      <path d="M12 134L16 142L14 150M168 140L164 150M26 160Q30 164 28 170" fill="none" stroke="#5A5040" strokeWidth={0.5} opacity={0.5} />
      {HOSHIGAKI.map(([x, n]) => (
        <g key={x}>
          <path d={`M${x} 126V${128 + n * 5.4}`} stroke="#6A5A3A" strokeWidth={0.4} />
          {Array.from({ length: n }, (_, k) => (
            <g key={k}>
              <ellipse cx={x} cy={130 + k * 5.4} rx="1.9" ry="2.2" fill={dawn ? '#C86A2A' : '#6A3418'} />
              <path d={`M${x - 0.8} ${128.2 + k * 5.4}h1.6`} stroke="#2A3018" strokeWidth={0.6} />
            </g>
          ))}
        </g>
      ))}
      <path d={UDATSU} fill="#D8CDB4" />
      <path d={UDATSU} fill="#000000" opacity={night} />
      <path d="M184 126V172" stroke="#8A7E66" strokeWidth={0.6} />
      <path d={UDATSU_CAP} fill="#2E3238" />
      <path d={UPPER_ROOF} fill="#2E3238" />
      <path d={RIDGE_CAP} fill="#262A30" />
      <path d="M-8 108H186" stroke="#7A808C" strokeWidth={0.5} opacity={0.5} />
      <path d={ONIGAWARA} fill="#34383E" stroke="#1A1C20" strokeWidth={0.6} />
      <path d={ONI_MARK} fill="none" stroke="#7A808C" strokeWidth={0.5} opacity={0.6} />
      {/* Letreiro de telhado com o nome da casa, de madeira escurecida e letras brancas. */}
      <path d={KANBAN_LEGS} stroke="#1A120C" strokeWidth={1.6} />
      <path d={KANBAN} fill="#2A1E14" stroke="#120C08" strokeWidth={0.8} />
      <path d="M16 94H96V106H16Z" fill="none" stroke="#5A4630" strokeWidth={0.5} />
      <path d={KANBAN_ROOF} fill="#2E3238" />
      {KANBAN_TEXT.map(([x, c]) => <text key={x} x={x} y="104" fontSize="11" textAnchor="middle" fill={dawn ? '#ECE6D6' : '#B8B2A4'} fontFamily="serif">{c}</text>)}
      <path d={LOWER_ROOF} fill="#2E3238" />
      <path d={TILES} stroke="#1A1C20" strokeWidth={1.4} />
      <path d={TILES} stroke="#7A808C" strokeWidth={0.4} opacity={0.5} transform="translate(-1 0)" />
      {TOMOE.map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#3E424A" stroke="#1A1C20" strokeWidth={0.6} />)}
      {/* Telhas de beiral (nokigawara), cada uma com o tomoe na ponta redonda, ao longo do telhado de baixo. */}
      {Array.from({ length: 25 }, (_, k) => <circle key={k} cx={k * 8 + 1} cy="184" r="1.4" fill="#34383E" stroke="#1A1C20" strokeWidth={0.3} />)}
      <path d="M0 184H186V292H0Z" fill={def.url('odo-wall')} />
      <path d="M2 188H60V288H2Z" fill="#FFC070" opacity={0.18} />
      {/* A loja por dentro, entre as ripas: prateleiras de jarros de shoyu e a balança. */}
      <path d={SHELVES} stroke="#4A3422" strokeWidth={1.4} />
      {TOKKURI.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d={TOKKURI_SHAPE} fill={i % 3 ? '#3A2A1E' : '#4A3A2A'} />
          <path d="M-2.4 -6H2.4V-2.4H-2.4Z" fill="#C8B890" opacity={0.6} />
          <path d="M-0.6 -11.6Q-2 -11 -1.4 -9.6" fill="none" stroke="#E8C880" strokeWidth={0.4} opacity={0.4} />
        </g>
      ))}
      <path d={SCALE_BEAM} fill="none" stroke="#2A1E14" strokeWidth={0.7} />
      <path d={SCALE_PAN} fill="#5A4630" />
      <path d="M36 272h4v3h-4Z" fill="#3A3A3A" />
      <path d={TOBUKURO} fill="#2A1E16" stroke="#120C08" strokeWidth={0.4} />
      <path d={TOBUKURO_BOARDS.map((y) => `M0 ${y}H5`).join('')} stroke="#120C08" strokeWidth={0.4} />
      <path d={KOSHI} stroke="#1A120C" strokeWidth={2.4} />
      <path d="M62 188V292M174 188V292" stroke="#1A120C" strokeWidth={3} />
      <path d={INUYARAI_SLATS} stroke="#3A2A1A" strokeWidth={1.4} />
      <path d={INUYARAI_SLATS} stroke="#8A7050" strokeWidth={0.3} opacity={0.6} transform="translate(-0.5 0)" />
      <path d={INUYARAI_RAILS} stroke="#2A1C10" strokeWidth={1} />
      <path d={INUYARAI_CURVE} fill="none" stroke="#3A2A1A" strokeWidth={1.4} />

      <path d="M64 192H172V284H64Z" fill={def.url('odo-shoji')} />
      {PATCHES.map(([x, y]) => <path key={x} d={`M${x} ${y}h7v6h-7Z`} fill="#FFF2C8" opacity={0.35} />)}
      {!lure && (
        <g>
          <path d={TEAR} fill="#2A1A10" />
          <path d={TEAR} fill="#FFB050" opacity={0.25} />
          <path d={FLAPS} fill="#F0D8A0" stroke="#A07840" strokeWidth={0.3} />
        </g>
      )}
      <path d={KUMIKO} fill="none" stroke="#5A3A1E" strokeWidth={1.1} />
      <path d={SHOJI_X.map((x) => `M${x} 192V284`).join('') + 'M172 192V284M64 192H172M64 284H172'} fill="none" stroke="#3A2414" strokeWidth={2} />
      <ellipse cx="104" cy="286" rx="70" ry="10" fill={def.url('odo-lamp')} />
      {NOREN.map(([x, c]) => (
        <g key={x} className="odo-noren" style={{ transformOrigin: `${x + 17}px 188px` }}>
          <path d={`M${x} 188H${x + 34}V212Q${x + 17} 214 ${x} 212Z`} fill="#22345A" />
          <path d={`M${x} 188H${x + 34}V192H${x}Z`} fill="#18243E" />
          <text x={x + 17} y="206" fontSize="13" textAnchor="middle" fill="#ECE6D6" fontFamily="serif">{c}</text>
          <path d={`M${x + 1} 190H${x + 33}`} stroke="#ECE6D6" strokeWidth={0.4} opacity={0.4} />
        </g>
      ))}
      <path d="M60 188H176" stroke="#1A120C" strokeWidth={2} />
      <path d="M-4 286H190V294H-4Z" fill="#3A2C22" />
      <path d="M-4 286H190" stroke="#6A5440" strokeWidth={0.5} opacity={0.6} />

      {/* Lanterna do beiral, com a marca da casa: acesa pelo patrão a partir de 50%. */}
      <g className="odo-noren" style={{ transformOrigin: `${EAVE_LAMP[0]}px 184px` }}>
        <path d={`M${EAVE_LAMP[0]} 184V189`} stroke="#141010" strokeWidth={0.7} />
        <ellipse cx={EAVE_LAMP[0]} cy={EAVE_LAMP[1]} rx="5.4" ry="8" fill={lamp ? '#F4C070' : '#C8B898'} opacity={lamp ? 1 : 0.55} />
        <path d={`M${EAVE_LAMP[0] - 5} 193H${EAVE_LAMP[0] + 5}M${EAVE_LAMP[0] - 5.4} 197H${EAVE_LAMP[0] + 5.4}M${EAVE_LAMP[0] - 5} 201H${EAVE_LAMP[0] + 5}`} stroke="#8A6A3A" strokeWidth={0.3} />
        <path d={`M${EAVE_LAMP[0] - 3} 188.4h6v1.6h-6ZM${EAVE_LAMP[0] - 3} 204h6v1.6h-6Z`} fill="#141010" />
        <circle cx={EAVE_LAMP[0]} cy={EAVE_LAMP[1]} r="3" fill="none" stroke="#2A1E14" strokeWidth={0.6} />
        <text x={EAVE_LAMP[0]} y={EAVE_LAMP[1] + 1.4} fontSize="3.8" textAnchor="middle" fill="#2A1E14" fontFamily="serif">水</text>
        {lamp && <circle className="odo-flame" cx={EAVE_LAMP[0]} cy={EAVE_LAMP[1]} r="20" fill={def.url('odo-lamp')} />}
        {/* Mariposas rodando a lanterna acesa do beiral. */}
        {lamp && [0, 1].map((i) => (
          <g key={i} transform={`translate(${pt(EAVE_LAMP)})`}>
            <g className="odo-moth" style={{ '--i': i } as CSSProperties}>
              <path d="M6 0L4.6 -1.4L5.6 0L4.6 1.4Z" fill="#D8CCB0" opacity={0.8} />
            </g>
          </g>
        ))}
      </g>

      <path d={KUTSUNUGI} fill={def.url('odo-stone')} stroke="#2A2C2A" strokeWidth={0.4} />
      <path d="M102 293.4Q112 292.4 124 293" fill="none" stroke="#C8CCD0" strokeWidth={0.4} opacity={0.4} />
      {s === 0 && GETA.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={GETA_BOARD} fill="#8A6A44" />
          <path d="M0.8 0v0.8M5.2 0v0.8" stroke="#3A2A1A" strokeWidth={0.8} />
          <path d="M3 -1.2L1.4 -2.4M3 -1.2L4.6 -2.4" stroke="#6A1E1E" strokeWidth={0.5} />
        </g>
      ))}
      {/* Oferenda da lua na soleira: dango no sanbō e o susuki no vaso. */}
      <path d={SANBO} fill="#C8A878" stroke="#5A4630" strokeWidth={0.4} />
      <path d={SANBO_HOLE} fill="#3A2A1A" />
      <path d={SANBO_TRAY} fill="#D8BC8C" stroke="#5A4630" strokeWidth={0.4} />
      {DANGO.slice(0, s >= 2 && !lure ? 5 : 6).map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="2.2" fill="#F4EEDC" />
          <circle cx={x - 0.6} cy={y - 0.7} r="0.7" fill="#FFFFFF" opacity={0.7} />
        </g>
      ))}
      <path d={VASE} fill="#6A5A48" stroke="#2A2018" strokeWidth={0.4} />
      <path d="M62.4 283.4Q64.6 284.4 66.6 283.4" fill="none" stroke="#B8A888" strokeWidth={0.4} opacity={0.6} />
      {VASE_SUSUKI.map(([dx, dy], i) => (
        <g key={i}>
          <path d={`M64.6 282Q${64.6 + dx * 0.2} ${282 + dy * 0.6} ${64.6 + dx} ${282 + dy}`} fill="none" stroke="#7A7A5A" strokeWidth={0.6} />
          <ellipse cx={64.6 + dx} cy={282 + dy} rx="1.4" ry="3.6" transform={`rotate(${dx * 2} ${64.6 + dx} ${282 + dy})`} fill="#D8D0B8" opacity={0.85} />
        </g>
      ))}

      {/* Placa de pé com "醤油" e a marca da casa (o 水 no círculo). */}
      <path d="M176 210H192V290H176Z" fill="#E4D8BC" stroke="#3A2A1C" strokeWidth={0.8} />
      <path d="M174 206H194V212H174Z" fill="#3A2A1C" />
      <circle cx="184" cy="222" r="5.4" fill="none" stroke="#2A1E14" strokeWidth={1} />
      <text x="184" y="225" fontSize="7" textAnchor="middle" fill="#2A1E14" fontFamily="serif">水</text>
      <text x="184" y="246" fontSize="12" textAnchor="middle" fill="#2A1E14" fontFamily="serif">醤</text>
      <text x="184" y="262" fontSize="12" textAnchor="middle" fill="#2A1E14" fontFamily="serif">油</text>
      <path d="M184 266V286" stroke="#2A1E14" strokeWidth={0.6} opacity={0.4} />
      <path d="M176 290L174 296H194L192 290Z" fill="#3A2A1C" />
      <path d={GUTTER} stroke="#4A5A3A" strokeWidth={2} strokeLinecap="round" />
      <path d={GUTTER} stroke="#8A9A6A" strokeWidth={0.5} opacity={0.5} transform="translate(0 -0.6)" />
      <path d={DOWNPIPE} stroke="#4A5A3A" strokeWidth={1.8} />
      <path d={[200, 220, 240, 260].map((y) => `M199 ${y}h2`).join('')} stroke="#2A3220" strokeWidth={0.6} />
      <path d={RAIN_BARREL} fill="#4A3A2A" stroke="#1E160E" strokeWidth={0.4} />
      <ellipse cx="200.5" cy="284.2" rx="4.2" ry="0.8" fill={dawn ? '#8A9AB0' : '#2A3448'} />
      <path d={KAI} stroke="#6A5034" strokeWidth={1.6} strokeLinecap="round" />
      <path d={KAI_BLADE} fill="#7A5E3E" stroke="#3A2A1A" strokeWidth={0.4} />
    </g>
  )
}

function People({ s }: Scene) {
  const def = useDef()
  if (s < 1) return null
  return (
    <g className="odo-people">
      {s >= 2 && (
        <g>
          <path d={MASTER} fill="#141010" />
          <path d={TOPKNOT} fill="#141010" />
          <path d={MASTER_RIM} fill="none" stroke="#F0A850" strokeWidth={0.7} opacity={0.6} />
          {/* Mon da casa nas costas do haori do patrão, que a lanterna pega de raspão. */}
          <circle cx="177" cy="262" r="1.8" fill="none" stroke="#5A4A3A" strokeWidth={0.4} />
          {s === 2 && (
            <g>
              <path d={TESHOKU} fill="#3A2E22" stroke="#3A2E22" strokeWidth={0.8} />
              <path d={CANDLE} fill="#F0E8D8" />
              <path className="odo-flame" d={CANDLE_FLAME} fill="#FFD070" />
              <circle cx="190.7" cy="252" r="9" fill={def.url('odo-lamp')} />
            </g>
          )}
          {s >= 3 && (
            <g className="odo-broom" style={{ transformOrigin: '168px 262px' }}>
              <path d={BROOM_STICK} stroke="#3A2A18" strokeWidth={1.4} strokeLinecap="round" />
              <path d={BROOM_HEAD} fill="#8A7A4A" stroke="#3A2E18" strokeWidth={0.4} />
              <path d={BROOM_STRAWS} stroke="#8A7A4A" strokeWidth={0.6} />
              <path d="M154.4 226.4L157 225" stroke="#C8302A" strokeWidth={0.8} />
            </g>
          )}
        </g>
      )}
      <path d={TEOKE} fill="#5A4630" stroke="#1E160E" strokeWidth={0.5} />
      <path d="M189.6 287H196.4" stroke="#1E160E" strokeWidth={0.6} />
      <ellipse cx="193" cy="284.4" rx="3.6" ry="0.8" fill="#6A7A90" />
      <path d={DETCHI} fill="#181412" />
      <path d={DETCHI_STRIPES} stroke="#2E2824" strokeWidth={0.8} />
      <path d={DETCHI_RIM} fill="none" stroke="#F0A850" strokeWidth={0.7} opacity={0.7} />
      <g className="odo-ladle" style={{ transformOrigin: '197px 268px' }}>
        <path d={LADLE} stroke="#7A6A44" strokeWidth={1} strokeLinecap="round" />
        <path d={LADLE_CUP} fill="#8A7650" stroke="#3A2E18" strokeWidth={0.4} />
      </g>
      <g className="odo-lantern" style={{ transformOrigin: '212px 252px' }}>
        <path d="M212 252V258" stroke="#141010" strokeWidth={0.8} />
        <ellipse cx="212" cy="265" rx="5" ry="7" fill="#F0B058" />
        <path d="M207.4 261H216.6M207 265H217M207.4 269H216.6" stroke="#B0702A" strokeWidth={0.4} />
        <path d="M209 258H215V259.6H209ZM209 270.4H215V272H209Z" fill="#141010" />
        <circle cx="212" cy="265" r="22" fill={def.url('odo-lamp')} />
      </g>
    </g>
  )
}

function Yard({ s, lure }: Scene) {
  const def = useDef()
  return (
    <g>
      {s < 2 && (
        <g transform="translate(248 298)">
          <path d={MOUSE_TAIL} fill="none" stroke="#3A3430" strokeWidth={0.4} />
          <path d={MOUSE} fill="#4A4440" />
          <circle cx="3.6" cy="-2.8" r="0.9" fill="#6A5A58" />
          <circle cx="5" cy="-1.6" r="0.3" fill="#0E0A08" />
          <path d="M7 -0.8l2 -0.6M7 -0.6l2 0.4" stroke="#8A8480" strokeWidth={0.15} />
        </g>
      )}
      {BARRELS.map(([x, y, w], i) => (
        <g key={i}>
          <path d={`M${x - w / 2} ${y - 11}Q${x} ${y - 14} ${x + w / 2} ${y - 11}L${x + w / 2 + 1} ${y + 9}Q${x} ${y + 12} ${x - w / 2 - 1} ${y + 9}Z`} fill={def.url('odo-barrel')} stroke="#2A1A10" strokeWidth={0.6} />
          {/* As aduelas de cedro e a tampa com as cavilhas. */}
          <path d={[-0.3, -0.1, 0.1, 0.3].map((k) => `M${num(x + k * w)} ${y - 11.6}Q${num(x + k * w * 1.06)} ${y} ${num(x + k * w)} ${y + 10}`).join('')} fill="none" stroke="#4A3020" strokeWidth={0.4} opacity={0.6} />
          <path d={`M${x - w / 2} ${y - 11}Q${x} ${y - 8.4} ${x + w / 2} ${y - 11}`} fill="none" stroke="#2A1A10" strokeWidth={0.5} />
          <circle cx={x - w / 4} cy={y - 11.4} r="0.6" fill="#2A1A10" />
          <circle cx={x + w / 4} cy={y - 11.4} r="0.6" fill="#2A1A10" />
          {/* Arcos de bambu trançado (taga) que apertam o barril. */}
          <path d={`M${x - w / 2} ${y - 6}Q${x} ${y - 3.6} ${x + w / 2} ${y - 6}M${x - w / 2 - 0.6} ${y + 4}Q${x} ${y + 6.6} ${x + w / 2 + 0.6} ${y + 4}`} fill="none" stroke="#3A2A1A" strokeWidth={1.4} />
          <path d={Array.from({ length: 6 }, (_, k) => `M${num(x - w / 2 + 1 + k * (w - 2) / 5)} ${y - 6.6}l1 1.4M${num(x - w / 2 + 1 + k * (w - 2) / 5)} ${y + 3.4}l1 1.4`).join('')} stroke="#8A6A3A" strokeWidth={0.4} opacity={0.7} />
          <path d={`M${x - 4} ${y - 4}H${x + 4}V${y + 3}H${x - 4}Z`} fill="#E8DCC0" />
          <text x={x} y={y + 1.8} fontSize="4.6" textAnchor="middle" fill="#2A1E14" fontFamily="serif">醤</text>
          <circle cx={x + 2.6} cy={y - 2.6} r="0.9" fill="none" stroke="#A8302A" strokeWidth={0.4} />
        </g>
      ))}

      {TAWARA.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={TAWARA_BODY} fill="#A8945E" stroke="#4A3E22" strokeWidth={0.4} />
          <path d="M-9 -1.6Q0 -2.6 9 -1.6M-9 1.6Q0 2.6 9 1.6" fill="none" stroke="#7A6A3E" strokeWidth={0.3} />
          <path d={TAWARA_ROPES} stroke="#4A3E22" strokeWidth={0.8} />
          <path d={TAWARA_CAP} fill="#8A7848" stroke="#4A3E22" strokeWidth={0.3} />
          <path d="M-9.6 -2L-8.6 2M-10 0H-8.4" stroke="#4A3E22" strokeWidth={0.3} />
          <text x="0" y="1.6" fontSize="4" textAnchor="middle" fill="#2A2014" fontFamily="serif" opacity={0.7}>塩</text>
        </g>
      ))}

      {/* Varal dos tenugui: o do patrão some quando ela salta do shōji; o do aprendiz, quando um gato da roda o leva. */}
      <path d={POLE} stroke="#6A5A34" strokeWidth={2} strokeLinecap="round" />
      {POLE_KNOTS.map(([x, y]) => <path key={`${x} ${y}`} d={`M${x - 1.6} ${y}h3.2`} stroke="#4A3E24" strokeWidth={0.8} />)}
      <path d="M252 230L258 222M310 230L316 222" stroke="#3A2E18" strokeWidth={0.8} />
      <path d="M240 227H326" stroke="#8A7A44" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M240 227H326" stroke="#C8B878" strokeWidth={0.6} opacity={0.6} />
      {[256, 284, 312].map((x) => <path key={x} d={`M${x} 226v2.4`} stroke="#4A3E24" strokeWidth={1} />)}
      {lure && (
        <g className="odo-hanging">
          <path d={TENUGUI_MASTER} fill="#2E4A7A" />
          <path d="M262 230H280" stroke="#1E2E4A" strokeWidth={1} />
          <circle cx="271" cy="246" r="4.4" fill="none" stroke="#E8E4D8" strokeWidth={0.8} />
          <text x="271" y="248" fontSize="5.4" textAnchor="middle" fill="#E8E4D8" fontFamily="serif">水</text>
          <path d="M264 256h3M269 257h3M274 256h3" stroke="#E8E4D8" strokeWidth={0.6} opacity={0.7} />
          {/* As pontas cortadas sem bainha (kirippanashi), desfiando, e as manchas de shoyu que não saíram. */}
          <path d="M263 262.6l-.4 1.8M266 263.2l-.2 1.8M270 263.6v1.8M274 263.4l.2 1.8M278 262.8l.4 1.8" stroke="#2E4A7A" strokeWidth={0.4} />
          <ellipse cx="266" cy="236" rx="1.8" ry="1.2" fill="#5A3A20" opacity={0.4} />
        </g>
      )}
      {(lure || s === 0) && (
        <g className="odo-hanging" style={{ '--i': 1 } as CSSProperties}>
          <path d={TENUGUI_DETCHI} fill="#E8E4D8" />
          <path d="M290 227V258M294 227V259M298 227V259M302 227V258" stroke="#4A6A9A" strokeWidth={1} />
          <path d="M289 258.6l-.2 1.6M293 259.4v1.6M297 259.6v1.6M301 259l.2 1.6" stroke="#E8E4D8" strokeWidth={0.4} />
          <ellipse cx="300" cy="244" rx="1.6" ry="1.1" fill="#7A5030" opacity={0.35} />
        </g>
      )}
      {/* O prendedor de bambu rachado que segurava o tenugui do patrão, vazio depois que ela o levou. */}
      {!lure && <path d="M270 225.6v3.6M272 225.6v3.6" stroke="#4A3E24" strokeWidth={0.6} />}
    </g>
  )
}

export function Odoriba({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const def = useDef()
  const dawn = s === 4
  const sky = SKY[s]
  const scene = { s, lure, dawn }
  const [cx, cy, crx, cry] = TRAMPLED
  return (
    <g className={`odoriba s${s}`}>
      <defs>
        <linearGradient id={def.id('odo-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset=".6" stopColor={sky[1]} />
          <stop offset="1" stopColor={sky[2]} />
        </linearGradient>
        <radialGradient id={def.id('odo-halo')}>
          <stop offset=".35" stopColor="#F4ECD0" stopOpacity={0.45} />
          <stop offset="1" stopColor="#F4ECD0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('odo-moon')} cx=".42" cy=".4" r=".65">
          <stop offset="0" stopColor="#FFFBEA" />
          <stop offset=".7" stopColor="#F2E6C2" />
          <stop offset="1" stopColor="#D8C89C" />
        </radialGradient>
        <radialGradient id={def.id('odo-cloud')}>
          <stop offset="0" stopColor="#2A3050" stopOpacity={0.95} />
          <stop offset=".7" stopColor="#3A4066" stopOpacity={0.7} />
          <stop offset="1" stopColor="#3A4066" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('odo-fuji')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6A7AA0" />
          <stop offset="1" stopColor="#2E3A5C" />
        </linearGradient>
        <linearGradient id={def.id('odo-ground')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dawn ? '#5E6448' : '#2E3A30'} />
          <stop offset="1" stopColor={dawn ? '#3A3E2C' : '#161E18'} />
        </linearGradient>
        <linearGradient id={def.id('odo-wall')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3A2E26" />
          <stop offset="1" stopColor="#2A2019" />
        </linearGradient>
        {/* O shōji aceso pelo andon atrás dele: claro em volta da lamparina, morno nas bordas. */}
        <radialGradient id={def.id('odo-shoji')} cx="104" cy="256" r="90" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE6A8" />
          <stop offset=".5" stopColor="#E8B868" />
          <stop offset="1" stopColor="#9A6A34" />
        </radialGradient>
        <radialGradient id={def.id('odo-lamp')}>
          <stop offset="0" stopColor="#FFB050" stopOpacity={0.55} />
          <stop offset="1" stopColor="#FFB050" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('odo-barrel')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A5E36" />
          <stop offset=".4" stopColor="#B8895A" />
          <stop offset="1" stopColor="#4A3020" />
        </linearGradient>
        <linearGradient id={def.id('odo-stone')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A8C8A" />
          <stop offset=".5" stopColor="#6A6E6C" />
          <stop offset="1" stopColor="#3E4240" />
        </linearGradient>
        <filter id={def.id('odo-blur')} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        {/* Recortes no espaço de cada gatinho da roda: as manchas ficam dentro do corpo e o desenho, dentro do pano. */}
        <clipPath id={def.id('odo-cat-clip')}>
          <path d={LEGS} />
          <path d={TORSO} />
          <path d={HEAD} />
        </clipPath>
        <clipPath id={def.id('odo-cloth-clip')}><path d={CLOTH} /></clipPath>
      </defs>

      <Sky {...scene} />
      <Distance {...scene} />
      <Town {...scene} />
      <Road {...scene} />

      <path d={GROUND} fill={def.url('odo-ground')} />
      <g stroke={dawn ? '#8A9060' : '#4A5A44'} strokeWidth={0.6} opacity={0.6}>
        {GRASS.map(([x, y], i) => <path key={i} d={`M${num(x)} ${num(y)}l-1 -3M${num(x + 1.4)} ${num(y)}l1 -3.6`} />)}
      </g>
      <ellipse cx={cx} cy={cy} rx={crx} ry={cry} fill="none" stroke={dawn ? '#8A8458' : '#3E4C3A'} strokeWidth={5} opacity={0.5} />
      <ellipse cx={cx} cy={cy} rx={crx} ry={cry} fill="none" stroke={dawn ? '#A89E6A' : '#56664E'} strokeWidth={0.8} opacity={0.5} strokeDasharray="2 3" />
      <Well {...scene} />
      <Flowers {...scene} />
      <Crickets {...scene} />

      {/* A roda de gatos do Odoriba: dançam de pé com o tenugui na cabeça; a cada faixa um ou dois fogem para o mato. */}
      <g key={event?.id} ref={steadyLoops} className={event ? `odo-${event.kind}` : undefined}>
        {RING.map(([x, y, , , flee], i) => flee < s && (
          <g key={i} transform={`translate(${x + 3} ${y + 1}) rotate(${(i % 3) * 14 - 10})`}>
            <path d={DROPPED} fill={shade(CLOTHS[i].cloth, 0.75)} />
            <path d={DROPPED_FOLD} fill="none" stroke="#0E0E12" strokeWidth={0.4} opacity={0.5} />
          </g>
        ))}
        {RING.map(([x, y, k, delay, flee], i) => {
          const gone = i >= LEFT[s]
          if (gone && flee !== s) return null
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
              <g className={gone ? 'odo-flee' : 'odo-dancer'} style={{ '--d': delay } as CSSProperties}>
                <Dancer coat={COATS[i]} cloth={CLOTHS[i]} delay={delay} />
              </g>
            </g>
          )
        })}
        {SUSUKI.map(([x, y, h, count], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="odo-susuki" style={{ '--i': i } as CSSProperties}>
              {blades(h, count, i * 40).map(({ d, plume }, k) => (
                <g key={k}>
                  <path d={d} fill="none" stroke={dawn ? '#8A7E4E' : '#4E5A3E'} strokeWidth={1} strokeLinecap="round" />
                  {plume && <ellipse cx={num(plume[0])} cy={num(plume[1])} rx="2.2" ry="5" transform={`rotate(${num((Math.atan2(plume[1], plume[0]) * 180) / Math.PI + 90)} ${pt(plume)})`} fill={dawn ? '#E8D8B0' : '#B8B4A8'} opacity={0.85} />}
                </g>
              ))}
            </g>
          </g>
        ))}
      </g>

      <Stele {...scene} />
      <Shop {...scene} />
      <g key={`people-${event?.id}`} ref={steadyLoops} className={event ? `odo-${event.kind}` : undefined}>
        <People {...scene} />
      </g>
      <Yard {...scene} />

      {/* Amanhecer: o galo canta no telhado da loja, o orvalho brilha no capim e os youkai se recolhem. */}
      {dawn && (
        <g>
          <g transform="translate(118 112)">
            <g className="odo-rooster">
              <path d={ROOSTER_TAIL} fill="#1E1A16" />
              <path d={ROOSTER} fill="#2A2420" />
              <path d="M12 -6L14 -12L17 -9" fill="#C8302A" />
              <path d="M16.6 -4l3 .6l-3 1Z" fill="#D8A040" />
              <path d="M15.4 -2.4q1 2 -.4 3" fill="#C8302A" />
              <path d="M6 8V12M9 8V12" stroke="#D8A040" strokeWidth={0.8} />
              <path d="M2 -2Q6 -4 10 -1" fill="none" stroke="#8A5A2A" strokeWidth={0.6} opacity={0.7} />
              {[0, 1, 2].map((i) => <path key={i} className="odo-crow" d={`M${23 + i * 4} ${-8 - i * 2}q3 4 0 8`} fill="none" stroke="#F0E8D0" strokeWidth={0.8} style={{ '--i': i } as CSSProperties} />)}
            </g>
          </g>
          <g fill="#F4FAFF">
            {DEW.map(([x, y], i) => <circle key={i} className="odo-star" cx={num(x)} cy={num(y)} r="0.6" style={{ '--i': i % 7 } as CSSProperties} />)}
          </g>
          <g transform="translate(668 274)" fill="none" stroke="#E8F0F8" strokeWidth={0.2} opacity={0.8}>
            <path d={WEB_SPOKES.map((p) => `M0 0L${pt(p)}`).join('')} />
            {WEB_RINGS.map((d) => <path key={d} d={`M${d}`} />)}
            <path d="M-0.8 -0.6Q0 -1.6 0.8 -0.6Q1 0.8 0 1.4Q-1 0.8 -0.8 -0.6Z" fill="#2A2420" stroke="none" />
            <path d={`M${pt(WEB_SPOKES[2])}L1 -12M${pt(WEB_SPOKES[6])}L-1 12`} />
          </g>
          <g transform="translate(668 274)" fill="#F4FAFF">
            {WEB_SPOKES.map(([x, y], i) => <circle key={i} className="odo-star" cx={num(x)} cy={num(y)} r="0.45" style={{ '--i': i % 7 } as CSSProperties} />)}
          </g>
        </g>
      )}
      {dawn && (
        <g transform="translate(660 262) rotate(-14)">
          <path d={AKATOMBO_WINGS} fill="#E8F0F8" opacity={0.5} stroke="#C8D0D8" strokeWidth={0.15} />
          <path d={AKATOMBO} stroke="#C8382A" strokeWidth={0.9} strokeLinecap="round" />
          <circle cx="-0.4" cy="0" r="0.9" fill="#8A2A1E" />
        </g>
      )}
      {/* Névoa rente ao campo ao luar, mais grossa no amanhecer. */}
      <g className="odo-mist" opacity={dawn ? 0.5 : 0.25} filter={def.url('odo-blur')}>
        {samples(5).map((u, i) => <ellipse key={i} cx={num(260 + u * 420)} cy={num(266 + (i % 2) * 6)} rx="60" ry="5" fill="#C8D0E0" style={{ '--i': i } as CSSProperties} />)}
      </g>
    </g>
  )
}
