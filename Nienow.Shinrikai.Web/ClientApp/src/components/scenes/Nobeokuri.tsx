import { useState, type CSSProperties, type ReactNode } from 'react'
import { noise, num, useDef, steadyLoops } from '../battle/art'
import type { DragonEvent } from '../monsters/Dragon'

// Cenário do Kasha (lenda em lore.ts): o nobe-okuri, o cortejo que leva o morto do templo ao cemitério, parado numa
// noite de tempestade. À esquerda, o cemitério do templo: sotoba de madeira com os entalhes das cinco esferas, gorintō
// e lápides de pedra, o monte das pedras sem dono (muenbotoke), a lanterna de pedra acesa, o jizō de babador vermelho,
// os rokujizō da entrada e os higanbana, a flor dos mortos; os fogos-fátuos (onibi) vagam entre os túmulos. No meio, o
// muro de taipa com o portão e, atrás dele, a torre do sino e o salgueiro. À direita, o hondō de telhado de telhas, com
// a cortina listrada do funeral (kujira-maku), o gongo da porta, a caixa de oferendas, a lanterna de bronze no beiral,
// o shōji aceso com a sombra dos parentes ajoelhados lá dentro e o incensário na frente; ao fundo, os cedros (sugi) e
// os montes. No caminho, o cortejo vestido de branco: o porta-estandarte com o verso da impermanência, o monge de
// koromo preto e kesa, com o juzu e o hossu, o homem da lanterna branca do enterro, o herdeiro de chapéu de palha com
// a tabuleta do morto (ihai), os dois carregadores com o hayaoke (o caixão de tina dos plebeus de Edo) na vara e o do
// pálio (tengai) por cima dele.
//
// Na isca a nuvem negra se junta sobre o cortejo, relampejando sem som, e um gato preto velho está sentado na tampa do
// caixão (gato não pode passar por cima do morto). Ao sair dela, um raio cai no caixão e o gato salta em chamas para
// virar o kasha; o caixão sobe para a nuvem, de tampa aberta, as seis moedas do Sanzu caem dele e o pálio vai ao chão.
// A cada faixa o kasha enfraquece e o caixão desce um pouco, a chuva e a nuvem diminuem, as luzes se apagam e o
// cortejo foge (o estandarte, um carregador, o outro e o herdeiro, depois o da lanterna, que a larga acesa no chão),
// deixando as sandálias para trás; só o monge fica. Derrotado, o caixão desce inteiro ao chão, a nuvem se abre na lua,
// o sino toca, a névoa baixa no caminho, o herdeiro volta e se ajoelha de mãos juntas e o incenso sobe reto.
const W = 680
// Altura do caixão por faixa: no chão do cortejo na isca, puxado para a nuvem com o kasha forte, descendo com ele.
const COFFIN_LIFT = [-96, -74, -52, -32, 26]
const RAIN = [0.7, 0.6, 0.45, 0.3, 0]
const CLOUD = [1, 0.85, 0.66, 0.46, 0]
// Farrapos de nuvem que correm pela lua: quantos por faixa (isca na última posição).
const SCUD_COUNT = [5, 4, 3, 2, 0, 4]

const HILLS = 'M0 196C40 180 90 186 130 172C170 160 210 176 250 170C300 162 340 182 390 176C440 170 470 154 520 158C570 162 620 150 680 160V262H0Z'
const HILLS_NEAR = 'M0 214C60 204 110 210 170 202C230 196 280 208 340 204C400 200 450 212 510 206C570 200 630 208 680 204V262H0Z'
// Faixas de névoa da chuva presas nas encostas, entre os dois montes.
const HILL_MIST = ['M0 200C60 194 120 198 180 192C240 188 300 196 360 192', 'M300 196C380 190 460 198 540 190C600 186 640 192 680 188']
// Cedros do templo: x, altura e meia largura; cada um em andares de galhos que pendem.
const SUGI = [[16, 120, 16], [52, 150, 20], [92, 128, 17], [132, 100, 14], [208, 92, 13], [402, 96, 13], [432, 118, 15], [668, 130, 17]]
const sugiOf = ([x, h, w]: number[]) => {
  const base = 252
  return Array.from({ length: 6 }, (_, k) => {
    const y = base - h + (k * h) / 7
    const half = w * (0.3 + (k / 6) * 0.9)
    return `M${x} ${num(y)}L${num(x - half)} ${num(y + h / 5)}Q${x} ${num(y + h / 6)} ${num(x + half)} ${num(y + h / 5)}Z`
  }).join('')
}
// A luz da lua pega a ponta de cada andar dos cedros, do lado dela (a esquerda).
const sugiRim = ([x, h, w]: number[]) => Array.from({ length: 6 }, (_, k) => {
  const y = 252 - h + (k * h) / 7
  const half = w * (0.3 + (k / 6) * 0.9)
  return `M${x} ${num(y)}L${num(x - half * 0.8)} ${num(y + h / 6.2)}`
}).join('')
const STARS = Array.from({ length: 26 }, (_, k) => [num(noise(k + 4100) * W), num(noise(k + 4130) * 120), num(0.4 + noise(k + 4160) * 0.8)])
// Mares escuros da lua cheia (as manchas que no Japão se lê como o coelho batendo mochi).
const MARIA = 'M98 50C102 46 108 48 108 52C108 56 104 58 100 57C97 56 96 53 98 50Z M110 58C114 56 120 58 121 62C122 66 118 69 114 68C110 67 108 62 110 58Z M112 46C115 45 118 47 117 49C116 51 113 51 112 49Z M101 62C103 61 105 62 105 64C104 66 101 66 101 64Z'
// Nuvem negra do kasha sobre o cortejo: rolos (x, y, r) de trás para a frente.
const STORM = [[520, 44, 30], [566, 36, 34], [612, 46, 30], [650, 58, 24], [488, 62, 22], [540, 66, 30], [590, 72, 32], [636, 80, 24], [500, 84, 18], [560, 92, 22], [614, 98, 20]]
// Relâmpagos dentro da nuvem: o clarão e o risco.
const INNER = [[548, 60, 'M548 44l-6 12l8 2l-10 16'], [608, 70, 'M606 52l4 10l-7 3l6 14'], [580, 86, 'M584 76l-8 8l6 3l-6 10']] as const
const STRIKE = 'M600 92L590 120L602 124L586 160L596 162L584 196'
// Relâmpagos longe, atrás dos montes: onde clareia o horizonte e o risco que cai nele.
const FAR_BOLTS = [[150, 'M152 126l-5 14l6 2l-7 22'], [322, 'M324 138l4 10l-6 3l5 14'], [436, 'M434 132l-3 9l5 2l-4 13']] as const
// Farrapos de nuvem que o vento arrasta depressa pela frente da lua: y, comprimento e espessura.
const SCUD = [[40, 160, 6], [70, 120, 4], [96, 200, 7], [24, 90, 3], [118, 140, 5]]
// Cortina do aguaceiro que desce da nuvem negra até o chão, com os fios mais grossos dentro dela.
const CURTAIN = 'M476 92C520 100 600 104 680 96V262H452C458 210 466 150 476 92Z'
const CURTAIN_STREAKS = Array.from({ length: 14 }, (_, k) => {
  const x = 486 + k * 14 + noise(k + 4300) * 6
  return `M${num(x)} ${num(100 + noise(k + 4320) * 10)}L${num(x - 18)} 258`
}).join('')
// Véu de nuvens finas sobre a lua, que se abre na derrota.
const VEIL = 'M60 50C80 44 110 48 140 42C160 38 180 44 200 40M50 66C90 60 120 66 170 60C186 58 196 62 210 60M70 78C100 74 130 80 160 76'

// Hondō do templo, à direita: base de pedra, pilares, portas de shōji, beiral curvo e telhado de telhas.
const PILLARS = [470, 516, 562, 608, 654, 700]
const ROOF = 'M424 196Q442 190 452 172L486 142H700V196Z'
const EAVE = 'M418 194Q440 194 458 190H700V200H458Q436 202 414 200Z'
const RIDGE = 'M478 140H700V134H484Q476 132 470 126L466 130Q472 138 478 140Z'
const TILES = Array.from({ length: 22 }, (_, k) => {
  const x = 488 + k * 10
  return `M${x} 143L${x - 34} 192`
}).join('')
// As bocas redondas das telhas de ponta (nokigawara) ao longo do beiral, cada uma com o brasão.
const TILE_ENDS = Array.from({ length: 24 }, (_, k) => 462 + k * 10)
const ONI = 'M462 118C468 116 474 120 474 126C474 132 468 136 462 134C458 132 456 126 458 122Z'
const STONES = 'M440 244H700M470 238V250M520 238V244M560 244V250M610 238V244M650 244V250'
// Kujira-maku: a cortina de listras pretas e brancas dos funerais, presa sob o beiral e caída em festões entre os
// pilares. A partir de 50% o vento solta o último festão, que fica batendo.
const makuOf = (loose: boolean) => {
  const swags = PILLARS.slice(0, loose ? -2 : -1).map((x, i) => [x, PILLARS[i + 1]])
  const back = [...swags].reverse().map(([a, b]) => `Q${(a + b) / 2} 216 ${a} 201`).join('')
  const right = loose ? PILLARS[PILLARS.length - 2] : 700
  return `M450 199H${right}V201${back}L450 201Z`
}
const MAKU_FLAP = 'M654 199H700V202L692 226L682 220L672 230L664 214Z'
// Toko (os blocos de madeira que sustentam o beiral) no alto de cada pilar.
const BRACKETS = PILLARS.map((x) => `M${x - 5} 196h10v4h-10ZM${x - 3} 193h6v3h-6Z`).join('')
// Escada de madeira (kizahashi) que sobe do caminho para a varanda, com o corrimão e as bolas de bronze (giboshi).
const STEPS = 'M566 252H604V248H566ZM569 248H601V244H569ZM572 244H598V240H572Z'
const STAIR_RAILS = 'M566 250L572 236M604 250L598 236'
const RAIL = 'M450 230H566M598 230H700M450 234.6H566M598 234.6H700'
const RAIL_POSTS = [456, 480, 504, 528, 552, 612, 636, 660, 684]
// Waniguchi: o gongo achatado de boca rasgada pendurado sobre a porta, e a corda de cinco cores que o faz soar.
const GONG = 'M579 203C579 199 591 199 591 203C591 207 579 207 579 203Z'
const GONG_MOUTH = 'M580 203.6H590'
const ROPE = 'M585 206C584 214 586 222 584 234'
// Caixa de oferendas (saisen-bako) na varanda, com as ripas da tampa por onde caem as moedas.
const OFFERING = 'M575 230H595V238H575Z'
const OFFERING_SLATS = 'M576 231.6H594M576 233.2H594M576 234.8H594'
// Sombras dos parentes ajoelhados lá dentro, contra o papel do shōji aceso: x e se está de pé (a partir de 50%).
const KIN = [[528, 0], [544, 1], [622, 0], [636, 0], [646, 1]]
// Painéis de shōji que a ventania rasga (x, y do furo e a faixa a partir da qual aparece): o papel abre em abas que
// tremem e mostram o escuro de dentro.
const TEARS = [[490, 214, 1], [624, 224, 2], [538, 230, 2], [672, 210, 3], [504, 226, 3]]
// Telhas que o vento arranca do telhado (x, y do buraco) e os cacos delas no chão do caminho, a partir de 75%.
const TILE_GAPS = [[520, 160], [578, 172], [640, 150], [606, 186]]
const SHARDS = [[470, 270, 30], [492, 276, -50], [626, 262, 70], [664, 268, -20], [508, 284, 10]]
// Kusari-doi: a corrente de anéis de cobre que desce do canto do beiral no lugar da calha, levando a água ao chão.
const CHAIN = Array.from({ length: 13 }, (_, k) => 202 + k * 4)
const KNEEL = 'M-6 0C-7 -6 -5 -12 0 -13C4 -12 6 -7 6 0Z'
const STAND = 'M-4 0C-5 -8 -5 -16 -2 -21H2C5 -16 5 -8 4 0Z'

// Muro de taipa (dobei) atrás do caminho, entre o cemitério e o hondō: base de pedra, o barro rebocado, as falhas onde
// o reboco caiu e mostra a palha e a cobertura de telhas; no meio, o portão (munamon) de portas abertas para dentro.
const WALL = 'M236 230H440V252H236Z'
const WALL_CAP = 'M231 231L236 224H440L445 231Z'
const WALL_TILES = Array.from({ length: 26 }, (_, k) => `M${239 + k * 8} 224.8V230.4`).join('')
const WALL_BASE = 'M236 248H440M248 248V252M268 248V252M290 248V252M352 248V252M376 248V252M404 248V252M426 248V252'
const WALL_SCARS = [[252, 238, 7, 4], [282, 244, 5, 3], [364, 236, 8, 5], [412, 242, 6, 4]]
const GATE_ROOF = 'M292 212Q300 210 304 203H340Q344 210 352 212L348 216H296Z'
const GATE_RIDGE = 'M304 203H340V200H304Z'
const GATE_OPEN = 'M306 218H338V252H306Z'
const GATE_LEAVES = 'M306 218L312 220V250L306 252ZM338 218L332 220V250L338 252Z'

/**
 * Shōrō, a torre do sino, atrás do muro: quatro pilares abertos para baixo, o telhado de quatro águas e o bonshō de
 * bronze pendurado na viga, com a alça de dragão (ryūzu) no alto, os mamilos (nyū) na faixa de cima, as faixas do kesa
 * em cruz e o assento de lótus onde bate a tora (tsukiza); a tora (shumoku) pende de duas cordas ao lado. Na
 * tempestade o sino balança e a tora bate solta no vento; na derrota ele toca o sino do fim, em ondas.
 */
function Belfry({ storm, ringing }: { storm: boolean; ringing: boolean }) {
  return (
    <g>
      <path d="M380 252L383 192M404 252L401 192" stroke="#1A1410" strokeWidth={2.4} />
      <path d="M372 252L378 190M412 252L406 190" stroke="#2A2018" strokeWidth={3} />
      <path d="M378 198H406M375 226H409" stroke="#2A2018" strokeWidth={1.6} />
      <path d="M362 192Q372 190 378 180L386 172H398L406 180Q412 190 422 192L418 195H366Z" fill="#1C1E24" stroke="#0A0A0E" strokeWidth={0.6} />
      <path d="M386 172H398M366 192H418" fill="none" stroke="#6A7290" strokeWidth={0.6} opacity={0.5} />
      <path d="M384 171q-2 -4 1 -6M400 171q2 -4 -1 -6" fill="none" stroke="#2A2C34" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M392 195V198" stroke="#2A2A22" strokeWidth={1.2} />
      <g className={storm ? 'nobe-bell' : undefined}>
        <path d="M389 199q3 -4 6 0" fill="none" stroke="#3A4A3A" strokeWidth={1.4} />
        <path d="M386 200C385 207 385 214 384 222H400C399 214 399 207 398 200Q392 197 386 200Z" fill="#3E4E40" stroke="#1A2018" strokeWidth={0.6} />
        {[202, 204.4, 206.8].flatMap((y) => [387.4, 390, 392.6, 395.2].map((x) => <circle key={`${x} ${y}`} cx={x + 0.4} cy={y} r="0.6" fill="#5A6A58" />))}
        <path d="M385 208.6H399M392 208.6V222M384.6 215.6H399.4" fill="none" stroke="#1A2018" strokeWidth={0.6} />
        <circle cx="396" cy="218.6" r="1.4" fill="none" stroke="#8A9A80" strokeWidth={0.5} />
        <path d="M384 222H400" stroke="#8A9A80" strokeWidth={0.6} />
        <path d="M387 202C386.4 208 386.2 214 385.6 220" fill="none" stroke="#9AAAB8" strokeWidth={0.6} opacity={0.5} />
      </g>
      <g className={storm ? 'nobe-log' : undefined}>
        <path d="M404 192V209M418 192V209" stroke="#8A7A5A" strokeWidth={0.4} />
        <path d="M402 209H420" stroke="#5A4228" strokeWidth={3} strokeLinecap="round" />
        <path d="M402 208.2H420" stroke="#9A7A50" strokeWidth={0.6} />
      </g>
      {ringing && [0, 1, 2].map((i) => (
        <ellipse key={i} className="nobe-toll" cx="392" cy="212" rx="16" ry="12" fill="none" stroke="#E8E0C0" strokeWidth={0.8} style={{ '--i': i } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * Salgueiro (yanagi) junto ao muro, a árvore dos fantasmas: tronco torto, a copa rala e os ramos compridos que pendem
 * até quase o chão e chicoteiam no vento da tempestade; calmos na derrota.
 */
const WILLOW = Array.from({ length: 14 }, (_, k) => {
  const x = 238 + k * 5.4 + noise(k + 4400) * 4
  const y = 164 + noise(k + 4420) * 10
  const len = 50 + noise(k + 4440) * 34
  return { x, y, d: `M${num(x)} ${num(y)}C${num(x - 2)} ${num(y + len * 0.4)} ${num(x + 3)} ${num(y + len * 0.7)} ${num(x - 1)} ${num(y + len)}` }
})
function Willow({ calm }: { calm: boolean }) {
  return (
    <g>
      <path d="M262 256C258 230 266 206 260 186C258 178 262 170 268 166" fill="none" stroke="#1A140E" strokeWidth={4} strokeLinecap="round" />
      <path d="M262 196C254 186 246 180 240 170M264 184C272 176 282 172 292 168" fill="none" stroke="#1A140E" strokeWidth={1.6} strokeLinecap="round" />
      {WILLOW.map(({ x, y, d }, i) => (
        <g key={i} className={calm ? undefined : 'nobe-willow'} style={{ '--i': i, transformOrigin: `${num(x)}px ${num(y)}px` } as CSSProperties}>
          <path d={d} fill="none" stroke="#1E3020" strokeWidth={1.4} strokeLinecap="round" />
          <path d={d} fill="none" stroke="#3E5A3A" strokeWidth={0.5} strokeDasharray="1.6 2.4" />
        </g>
      ))}
    </g>
  )
}

// Cemitério à esquerda: sotoba (x, altura, inclinação), gorintō (x, altura) e lápides (x, largura, altura, texto).
const SOTOBA = [[18, 48, -4], [28, 56, 2], [40, 44, -2], [112, 52, 5], [124, 46, -6], [158, 58, 3], [170, 50, -3], [222, 44, 6]]
const GORINTO = [[66, 44], [146, 36]]
const GRAVES = [[96, 14, 34, '南無阿弥陀仏'], [186, 12, 28, '先祖代々之墓']] as const
// Lápides velhas mais para trás, escuras e com musgo: x, meia largura e altura.
const BACK_GRAVES = [[10, 7, 14], [52, 8, 18], [84, 6, 12], [138, 7, 15], [178, 8, 16], [204, 6, 12]]
// Muenbotoke: as pedras dos túmulos que ficaram sem família, juntadas num monte em degraus; em cada fileira, quantas.
const MUEN = [5, 4, 3, 2, 1]
// Fogos-fátuos (onibi) que vagam baixo entre os túmulos, azuis: somem quando o kasha perde força.
const ONIBI = [[56, 226], [128, 212], [194, 230]]
// Higanbana: x, y, tamanho de cada flor, no primeiro plano dos dois lados.
const LILIES = [[18, 318, 1], [36, 312, 0.8], [52, 322, 0.9], [70, 314, 0.7], [600, 318, 0.8], [622, 312, 1], [646, 322, 0.9], [666, 314, 0.75]]
// Poças do caminho que refletem as luzes (x, y, raio).
const PUDDLES = [[120, 288, 30], [430, 296, 40], [250, 312, 26], [560, 286, 24]]
const GRAVEL = Array.from({ length: 80 }, (_, k) => [num(noise(k + 4200) * W), num(262 + noise(k + 4240) * 68)])
// Raminhos de cedro que a ventania arranca e joga no caminho.
const TWIGS = Array.from({ length: 12 }, (_, k) => [num(noise(k + 4460) * W), num(266 + noise(k + 4480) * 58), num(noise(k + 4500) * 180)])
// Coroas das gotas batendo no chão encharcado.
const SPLASHES = Array.from({ length: 18 }, (_, k) => [Math.round(noise(k + 4520) * W), Math.round(262 + noise(k + 4540) * 64)])
// Folhas e papel do estandarte rasgado voando no vento, da direita para a esquerda.
const LEAVES = [[640, 150], [600, 210], [560, 120], [520, 180], [660, 240], [580, 260]]
// Rokujizō: os seis jizō da entrada do cemitério, um por mundo do renascimento, de babador e gorro vermelhos de tricô;
// cada um segura o cajado de argolas (shakujō) ou a joia (hōju).
const ROKUJIZO = [14, 34, 54, 74, 94, 114]
// As seis moedas de Sanzu (rokumonsen), que vão no caixão para pagar o barqueiro do rio dos mortos: caem dele quando o
// kasha o abre.
const COINS = [[604, 270], [611, 274], [618, 269], [626, 275], [633, 270], [641, 276]]
// Sandálias de palha que os que fogem largam no caminho: x, y, giro e a faixa em que aparecem.
const SANDALS = [[590, 270, 20, 1], [654, 274, -30, 2], [540, 268, 60, 3]]
// Mantra da luz (Kōmyō shingon), que o monge recita no segundo tipo de golpe: as sílabas saem da boca dele em luz.
// A cova nova cavada para o hayaoke (os plebeus de Edo eram enterrados sentados no caixão de tina): a boca, a terra
// tirada num monte ao lado com a enxada fincada, a sotoba nova de madeira clara e, nos quatro cantos, o shikabana, os
// quatro paus envoltos em papel branco recortado em franjas, lembrança das árvores que embranqueceram na morte do
// Buda. A chuva vai enchendo a cova a cada faixa (fração da boca coberta de água).
const PIT_WATER = [0.2, 0.4, 0.6, 0.8, 0.9]
const PIT = 'M150 270C150 266 162 264 176 264C190 264 200 266 200 270C200 274 190 276 176 276C162 276 150 274 150 270Z'
const PIT_WALL = 'M152 270C154 272 162 273 176 273C190 273 198 272 198 270'
const SPOIL = 'M120 272C122 262 132 258 142 260C148 261 152 266 152 272Z'
const SPOIL_CLODS = [[126, 266], [132, 262], [138, 264], [144, 268], [130, 270], [140, 271]]
const SHIKABANA = [[150, 266], [200, 266], [154, 278], [198, 278]]
// Tiras recortadas do papel do shikabana: cada uma sai do alto do pau e cai em leque.
const PAPER_FRINGE = Array.from({ length: 7 }, (_, k) => `M0 -18L${num((k - 3) * 1.4)} ${num(-10 + Math.abs(k - 3) * 0.8)}`).join('')
// Susuki (o capim dos pampas japonês, o do outono das higanbana): touceiras de folhas finas e as plumas que o vento
// dobra; x, y e tamanho.
const SUSUKI = [[140, 310, 1], [470, 262, 0.7], [586, 306, 0.9], [676, 296, 0.8]]
const SUSUKI_BLADES = [[-8, -26], [-4, -32], [0, -34], [4, -30], [8, -24], [-11, -18], [11, -16]]
const SUSUKI_PLUMES = [[-6, -40], [1, -46], [7, -38]]
// Zen-no-tsuna: o pano branco comprido amarrado ao caixão, que o herdeiro segura na mão para guiar o morto; o kasha o
// rasga ao arrancar o caixão, e a ponta fica pendendo dele enquanto a outra metade cai no caminho.
const TSUNA = 'M600 222C590 230 566 232 547 236'
const TSUNA_TORN = 'M600 222C597 228 594 232 596 240C597 244 594 248 592 250'
const TSUNA_FALLEN = 'M548 266C560 268 572 265 584 268L586 266'
// O cedro do cemitério que o raio do kasha parte quando ele fica com metade da força: o toco aberto em lascas claras,
// a copa caída para a esquerda por cima das lápides e a brasa que fumega na fenda.
const SPLIT = SUGI[3]
const SPLIT_AT = 200
const SPLIT_STUMP = 'M130 252V202L128 196L132 199L134 193L136 200V252Z'
const SPLINTERS = 'M131 200l-3 -6M133 198l2 -7M134.6 199l3 -5'
// Gojū-no-tō: o pagode de cinco andares do templo, longe no monte, recortado contra a nuvem; x do eixo, base e altura
// de cada andar, que vai estreitando, e o sōrin, o mastro de nove anéis no alto.
const PAGODA_X = 330
const PAGODA = [[186, 22], [178, 19], [171, 16], [165, 13.4], [160, 11]]
// Chōchin brancos do funeral pendurados no beiral, com o brasão da família: x e a faixa em que o vento o apaga.
const CHOCHIN = [[536, 2], [632, 1], [680, 3]]
// Footprints de quem fugiu, na lama do caminho, indo para a direita: x, y e a faixa a partir da qual aparecem.
const STEPS_AWAY = [[548, 278, 1], [562, 282, 1], [576, 278, 1], [602, 284, 2], [618, 280, 2], [636, 286, 2], [520, 290, 3], [540, 294, 3], [560, 290, 3]]
// Corvos, as aves que no Japão rondam os mortos: pousados na cumeeira do hondō e no portão na isca (x, y, virado
// para a esquerda ou não), espantados em voo quando o kasha aparece, de volta à cumeeira na derrota.
const CROWS = [[520, 133, 1], [664, 133, 0], [322, 199, 1]]
const CROW_FLIGHT = [[470, 60], [420, 40], [380, 74]]
// Makura-dango e makura-meshi: as oferendas de travesseiro do morto, os seis bolinhos brancos no suporte de madeira
// e a tigela de arroz com o hashi espetado em pé, postos no degrau de cima do hondō; a ventania os derruba a 50%.
const DANGO = [[-4, 0], [0, 0], [4, 0], [-2, -3.4], [2, -3.4], [0, -6.8]]
// Gotas que escorrem da beira do beiral na chuva, em fila.
const EAVE_DRIPS = Array.from({ length: 14 }, (_, k) => 462 + k * 17)
// Yotsume-gaki: a cerca baixa de bambu em grade que separa o cemitério do caminho, com os nós de corda preta.
const FENCE_POSTS = [132, 156, 180, 204, 228]
// Tobi-ishi: as pedras chatas do caminho que levam do portão à escada do hondō.
const STEPPING = [[330, 262, 8], [352, 266, 7], [376, 262, 8], [400, 267, 7], [424, 262, 8], [448, 266, 7], [472, 262, 8], [496, 266, 7], [520, 262, 7], [544, 258, 8]]
const MANTRA = [...'唵阿謨伽尾盧左曩']

/**
 * Uma higanbana: haste nua e a coroa de seis pétalas finas que se enrolam para trás, com os estames compridos
 * subindo em arco. Ao vento as pétalas vão caindo (a partir de 50%).
 */
function Lily({ x, y, k, bare }: { x: number; y: number; k: number; bare: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M0 0Q-1 -14 0 -26" stroke="#3A5A2A" strokeWidth={1.2} fill="none" />
      <g className="nobe-lily" transform="translate(0 -28)">
        {!bare && [0, 60, 120, 180, 240, 300].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M0 0C3 -2 7 -1 9 2C10 4 8 5 7 3C6 1 3 0 0 0Z" fill="#C2181A" />
            <path d="M1 -1C6 -8 10 -14 11 -20M0 -1C3 -9 4 -15 3 -22" fill="none" stroke="#D8262A" strokeWidth={0.4} />
            <circle cx="11" cy="-20" r="0.6" fill="#E8B040" />
          </g>
        ))}
        <circle r="1.6" fill="#8A1012" />
      </g>
    </g>
  )
}

// Figura do cortejo de pé, olhando para a esquerda, com o pé em (x, 266): quimono com a manga larga, obi, cabeça com o
// coque (mage) ou raspada, e as sandálias de palha; agachada, encolhe-se com a cabeça entre os ombros. hat: o amigasa
// fundo de palha que esconde o rosto do herdeiro; vest: o kataginu engomado dos ombros do kamishimo de luto. children:
// o que ela carrega, em coordenadas da cena.
function Walker({ x, robe, shaved = false, crouch = false, hat = false, vest = false, children }: { x: number; robe: string; shaved?: boolean; crouch?: boolean; hat?: boolean; vest?: boolean; children?: ReactNode }) {
  return (
    <g>
      <g transform={`translate(${x} 0)`}>
        <ellipse cx="0" cy="266" rx="13" ry="2.4" fill="#000000" opacity={0.35} />
        {crouch ? (
          <path d="M-10 266C-13 258 -11 248 -4 244C3 242 9 246 11 252C12 258 10 264 8 266Z" fill={robe} stroke="#2A2620" strokeWidth={0.6} />
        ) : (
          <>
            <path d="M-8 230C-10 240 -12 252 -12 264H10C10 252 8 240 7 230Z" fill={robe} stroke="#2A2620" strokeWidth={0.6} />
            <path d="M-2 232L-6 262M3 234L4 262M-8 231L2 246" fill="none" stroke="#000000" strokeWidth={0.5} opacity={0.25} />
          </>
        )}
        <path d={crouch ? 'M-9 254H10' : 'M-9 244H8'} stroke="#3A3630" strokeWidth={2.4} />
        <path d={crouch ? 'M-2 246C-8 248 -10 256 -6 260C-2 258 2 254 2 250Z' : 'M-4 231C-9 236 -10 246 -7 250C-4 250 -1 246 -1 240Z'} fill={robe} stroke="#2A2620" strokeWidth={0.5} />
        {vest && <path d={crouch ? 'M-13 249L9 245L11 249L-14 252Z' : 'M-13 230L9 227L11 231L-14 233Z'} fill={robe} stroke="#6A665A" strokeWidth={0.5} />}
        <path d="M-6 265h5v1.6h-5ZM2 265h5v1.6h-5Z" fill="#C8B078" />
        <g transform={crouch ? 'translate(0 22)' : undefined}>
          <path d="M-3 226V230H2V226Z" fill="#B08060" />
          <circle cx="-1" cy="222" r="5.6" fill="#C89A78" stroke="#5A3A28" strokeWidth={0.4} />
          <path d="M-6.4 222.6l-1.6 1.2l1.4 .6" fill="#C89A78" stroke="#5A3A28" strokeWidth={0.4} />
          <path d="M-4.6 220.4h2" stroke="#1A1008" strokeWidth={0.6} />
          {shaved ? (
            <path d="M-5.6 219.4Q-1 215 4.4 219" fill="none" stroke="#E8D0B8" strokeWidth={0.8} opacity={0.6} />
          ) : (
            <>
              <path d="M-6 220C-6 214 4 213 5 219C5 222 4 224 3 225C2 220 -2 218 -6 220Z" fill="#141010" />
              <path d="M0 215.4L-1 211L2 212Z" fill="#141010" />
            </>
          )}
          <circle cx="1.6" cy="223" r="1.4" fill="#B08060" />
          {hat && (
            <g>
              <path d="M-9 224C-10 212 8 211 7 224L5 228H-7Z" fill="#B89A60" stroke="#5A4A28" strokeWidth={0.5} />
              <path d="M-8 222L5 214M-8 226L7 216M-6 228L7 220M-7 216L6 226M-8 219L3 228" fill="none" stroke="#7A6038" strokeWidth={0.35} />
              <path d="M-9 224H7" stroke="#5A4A28" strokeWidth={0.6} />
            </g>
          )}
        </g>
      </g>
      {children}
    </g>
  )
}

/**
 * Hayaoke: o caixão de tina com os aros de bambu e a tampa amarrada, sentado na vara. open: no ar, a tampa
 * entreaberta com o braço do morto de quimono branco pendendo para fora (camada sensitive, escondida na versão
 * censurada); fire: as chamas do kasha lambendo o fundo.
 */
function Coffin({ open, fire, censored }: { open: boolean; fire: boolean; censored: boolean }) {
  const def = useDef()
  return (
    <g>
      {fire && [600, 610, 622, 630].map((x, i) => (
        <path key={x} className="nobe-lick" d={`M${x} 236C${x - 5} 240 ${x - 6} 248 ${x - 2} 254C${x} 248 ${x + 3} 246 ${x + 3} 240Z`} fill={def.url('nobe-fire')} style={{ '--i': i } as CSSProperties} />
      ))}
      <path d="M599 202C598 214 599 226 601 236H631C633 226 634 214 633 202Z" fill="#8A6A42" stroke="#3A2A18" strokeWidth={0.8} />
      <path d="M604 203V235M610 202.4V236M616 202.4V236M622 202.4V236M628 203V235" stroke="#5A4228" strokeWidth={0.5} opacity={0.7} />
      {[208, 222, 232].map((y) => <path key={y} d={`M599.4 ${y}H632.6`} stroke="#4A5A2A" strokeWidth={2} />)}
      {[208, 222, 232].map((y) => <path key={y} d={`M599.4 ${y - 0.6}H632.6`} stroke="#8AA05A" strokeWidth={0.5} opacity={0.6} />)}
      <path d="M601 236H631" stroke="#000000" strokeWidth={1} opacity={0.4} />
      <path d="M604 204C604 216 605 226 606 234" fill="none" stroke="#C8A878" strokeWidth={1.2} opacity={0.3} />
      {/* O fundo chamuscado pelo fogo do kasha, que fica preto mesmo depois de apagado. */}
      {fire && <path d="M600 226C606 230 626 230 632 226L631 236H601Z" fill="#1A120A" opacity={0.6} />}
      {open && !censored && (
        <g className="sensitive">
          <path d="M630 203C636 206 638 214 637 224C636 230 634 234 632 236C631 228 630 220 628 210Z" fill="#EDEAE0" stroke="#8A867A" strokeWidth={0.5} />
          <path d="M632 234C632 238 634 242 633 246C632 249 630 250 629 248C628 244 630 240 630 236Z" fill="#B8B4A4" stroke="#6A6658" strokeWidth={0.4} />
          <path d="M629 248l-1 3M630.6 249l.2 3M632 248l1 2.6" stroke="#6A6658" strokeWidth={0.6} strokeLinecap="round" />
          {/* O juzu que se põe enrolado na mão do morto. */}
          <path d="M629 244a2.4 1.6 0 1 0 .1 0" fill="none" stroke="#3A2418" strokeWidth={0.8} strokeDasharray="0.6 0.5" />
        </g>
      )}
      <g transform={open ? 'rotate(-24 600 202)' : undefined}>
        <path d="M596 198H636V204H596Z" fill="#9A7A50" stroke="#3A2A18" strokeWidth={0.8} />
        <path d="M612 198V194H620V198" fill="#6A4A2A" stroke="#3A2A18" strokeWidth={0.6} />
        <path d="M596 199H636" stroke="#E8D0A0" strokeWidth={0.5} opacity={0.4} />
      </g>
      {!open && <path d="M616 194V236M600 216H632" fill="none" stroke="#D8D0B8" strokeWidth={0.8} opacity={0.8} />}
    </g>
  )
}

/**
 * O gato preto velho da isca, sentado na tampa do caixão, de lado para a esquerda: cauda enrolada nas patas, orelhas
 * em pé e os olhos amarelos que acendem. Pisca, sacode a ponta da cauda; no golpe arqueia as costas e chia; no ataque
 * os olhos flamejam. Ao sair da isca (leap) ele salta para o meio do caminho, crescendo e pegando fogo.
 */
function OldCat({ leap }: { leap: boolean }) {
  return (
    <g className={leap ? 'nobe-leap' : 'nobe-cat'}>
      <g className="nobe-arch">
        <path d="M624 196C630 196 634 192 634 186C634 180 630 178 626 180C632 182 630 190 624 192Z" fill="#141010" className="nobe-cat-tail" />
        <path d="M606 197C604 190 605 182 610 177C614 173 620 174 624 178C628 184 628 192 626 197Z" fill="#161212" stroke="#000000" strokeWidth={0.5} />
        <path d="M608 197C607 192 607 188 609 185" fill="none" stroke="#000000" strokeWidth={0.6} />
        <path d="M606 197h6v1.6h-6Z" fill="#161212" />
        <path d="M604 172C604 166 608 163 612 163C617 163 620 167 619 172C618 176 614 178 610 178C606 178 604 176 604 172Z" fill="#161212" stroke="#000000" strokeWidth={0.5} />
        <path d="M605 167l-1 -6l4 3ZM613 164l3 -5l1 6Z" fill="#161212" stroke="#000000" strokeWidth={0.4} />
        <path d="M605.6 166l-.4 -3l1.8 1.6ZM614 164l1.6 -2.4l.4 2.8Z" fill="#5A3C3A" />
        <path d="M604 172.6l-1.4 .4" stroke="#000000" strokeWidth={0.6} />
        <path d="M603 173l-8 -1M603 174l-8 2M603.4 175l-7 4" stroke="#C8C2BC" strokeWidth={0.25} />
        <path d="M612 178C614 180 620 182 624 182" fill="none" stroke="#8A9AC0" strokeWidth={0.5} opacity={0.4} />
        <path d="M611 164C614 163 617 164 618.6 167" fill="none" stroke="#8A9AC0" strokeWidth={0.5} opacity={0.5} />
        {/* Pelo molhado da chuva arrepiado em pontas no dorso do gato velho. */}
        <path d="M614 176l1 -2.4l1 2.2M618 177l1.4 -2.2l.6 2.4M621 179.6l1.6 -1.8l.2 2.4" fill="#161212" stroke="#000000" strokeWidth={0.3} />
        <g className="nobe-cat-eye">
          <ellipse cx="607.6" cy="170" rx="1.8" ry="1.2" fill="#F6C82E" />
          <ellipse cx="607.6" cy="170" rx="0.4" ry="1.1" fill="#000000" />
          <circle cx="607.6" cy="170" r="4" fill="#F6C82E" opacity={0.25} />
        </g>
        <path className="nobe-cat-lid" d="M605.8 168.8h3.6v2.4h-3.6Z" fill="#161212" />
      </g>
    </g>
  )
}

/**
 * Tengai: o pálio de seda levado sobre o caixão na ponta de uma vara curva, com o florão (hōju) no alto, a barra
 * bordada e as franjas de contas (yōraku) que pendem e balançam; caído no chão quando o kasha arranca o caixão.
 */
function Canopy({ fallen }: { fallen: boolean }) {
  if (fallen) {
    return (
      <g>
        <path d="M558 272L646 264" stroke="#5A4228" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M598 272Q610 258 628 266L626 271Q612 268 600 275Z" fill="#E8E2D2" stroke="#6A6458" strokeWidth={0.5} />
        <path d="M600 275L626 271" stroke="#B89A40" strokeWidth={1.4} />
        <path d="M604 276l-1 4M610 275l0 4M616 274l1 4M622 273l1 3" stroke="#B89A40" strokeWidth={0.4} />
      </g>
    )
  }
  return (
    <g>
      <path d="M662 236Q668 156 616 140" fill="none" stroke="#5A4228" strokeWidth={1.4} />
      <g className="nobe-sway" style={{ transformOrigin: '616px 140px' }}>
        <circle cx="616" cy="139" r="2" fill="#C8A040" />
        <path d="M600 154Q616 140 632 154Z" fill="#ECE6D6" stroke="#6A6458" strokeWidth={0.5} />
        <path d="M606 152Q616 144 626 152" fill="none" stroke="#C8C0B0" strokeWidth={0.4} />
        <path d="M600 154H632V158H600Z" fill="#E8E2D2" stroke="#B89A40" strokeWidth={0.6} />
        <path d="M602 156h28" stroke="#B89A40" strokeWidth={0.4} strokeDasharray="1 1" />
        {[602, 606, 610, 614, 618, 622, 626, 630].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 158V${166 + (i % 2) * 3}`} stroke="#B8B0A0" strokeWidth={0.3} />
            <circle cx={x} cy={166 + (i % 2) * 3} r="0.7" fill="#C8A040" />
          </g>
        ))}
      </g>
    </g>
  )
}

/**
 * Hata: o estandarte branco comprido do enterro na vara de bambu com a travessa, onde se escreve o verso da
 * impermanência (諸行無常, o primeiro dos quatro estandartes do funeral zen). Na mão, balança; o vento forte o chicoteia;
 * largado, fica no chão do caminho.
 */
function Banner({ held, whip }: { held: boolean; whip: boolean }) {
  if (!held) {
    return (
      <g>
        <path d="M398 276L470 268" stroke="#4A5A2A" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M404 274L444 268L448 273L436 278L408 280Z" fill="#E8E4D8" stroke="#8A867A" strokeWidth={0.4} />
        <path d="M412 274l3 -.4M420 273l3 -.4M428 272l3 -.4" stroke="#1A1410" strokeWidth={0.6} />
      </g>
    )
  }
  return (
    <g>
      <path d="M452 242L450 146" stroke="#4A5A2A" strokeWidth={1.4} />
      <path d="M440 150H462" stroke="#4A5A2A" strokeWidth={1.2} />
      <g className={whip ? 'nobe-whip' : 'nobe-banner'} style={{ transformOrigin: '451px 150px' }}>
        <path d="M442 150H460V212L451 220L442 212Z" fill="#ECE8DC" stroke="#8A867A" strokeWidth={0.4} />
        <path d="M444 152V210" stroke="#C8C4B8" strokeWidth={0.4} />
        {[...'諸行無常'].map((c, i) => <text key={i} x="451" y={164 + i * 12} fontSize="9" textAnchor="middle" fill="#1A1410" fontFamily="serif">{c}</text>)}
      </g>
      <circle cx="452" cy="242" r="1.8" fill="#C89A78" />
    </g>
  )
}

/**
 * O que o cortejo largou no chão. fall: viu-se ele largar, e então a peça de pé tomba girando em volta da base (base),
 * cai pelo deslocamento shift até bater no chão e some, e a caída aparece onde ela bateu; quem abre a batalha depois
 * disso só encontra a peça no chão.
 */
function Dropped({ fall, base, turn, shift, upright, fallen }: { fall: boolean; base: [number, number]; turn: number; shift: [number, number]; upright: ReactNode; fallen: ReactNode }) {
  if (!fall) return <g>{fallen}</g>
  const motion = { transformOrigin: `${base[0]}px ${base[1]}px`, '--turn': `${turn}deg`, '--dx': `${shift[0]}px`, '--dy': `${shift[1]}px` }
  return (
    <g>
      <g className="nobe-topple" style={motion as CSSProperties}>{upright}</g>
      <g className="nobe-landed">{fallen}</g>
    </g>
  )
}

/**
 * Jōkōro: o incensário de bronze na frente do hondō, em três pés, com as alças de cara de leão, a tampa vazada e o
 * leão no alto; a fumaça do incenso sai pela tampa, rasgada pelo vento enquanto o kasha está forte e reta na derrota.
 */
function Censer({ calm, smoke }: { calm: boolean; smoke: boolean }) {
  return (
    <g>
      <path d="M444 262l-2 4M460 262l2 4M452 263v4" stroke="#1E2A22" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M441 250C441 260 463 260 463 250Z" fill="#3A4A40" stroke="#141A16" strokeWidth={0.6} />
      <path d="M439 249h26v2h-26Z" fill="#4A5A4E" stroke="#141A16" strokeWidth={0.5} />
      <circle cx="440" cy="254" r="1.6" fill="none" stroke="#5A6A5E" strokeWidth={0.8} />
      <circle cx="464" cy="254" r="1.6" fill="none" stroke="#5A6A5E" strokeWidth={0.8} />
      <path d="M444 249C444 242 460 242 460 249Z" fill="#3E4E44" stroke="#141A16" strokeWidth={0.5} />
      <path d="M447 246h2M451 245h2M455 246h2M449 248h2M453 248h2" stroke="#0E120E" strokeWidth={0.8} />
      <path d="M450 242C450 238 454 238 454 241L455 242Z" fill="#4A5A4E" stroke="#141A16" strokeWidth={0.4} />
      <path d="M443 252C446 256 458 256 461 252" fill="none" stroke="#8A9A8C" strokeWidth={0.5} opacity={0.5} />
      {smoke && [0, 1, 2].map((i) => (
        <path key={i} className={calm ? 'nobe-incense calm' : 'nobe-incense'} d={`M452 240C${448 + i * 3} 232 ${456 - i * 2} 226 ${452 + i} 218C${448 + i} 212 ${454} 206 ${452 - i} 198`}
          fill="none" stroke="#C8C8D0" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} style={{ '--i': i } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * Um dos rokujizō: o corpo de monge em pedra, a cabeça raspada de olhos fechados, o babador e o gorro vermelhos que as
 * famílias tricotam para eles, e na mão o cajado de argolas ou a joia que realiza os desejos. bare: o vento levou o gorro.
 */
function Jizo({ x, staff, bare }: { x: number; staff: boolean; bare: boolean }) {
  return (
    <g transform={`translate(${x} 284)`}>
      <path d="M-6 0C-7 -8 -6 -14 -3 -16H3C6 -14 7 -8 6 0Z" fill="#6A6A62" stroke="#1E1E1A" strokeWidth={0.5} />
      <circle cx="0" cy="-19.4" r="4" fill="#6E6E66" stroke="#1E1E1A" strokeWidth={0.5} />
      <path d="M-2.2 -19.4h1.4M.8 -19.4h1.4" stroke="#1E1E1A" strokeWidth={0.4} />
      <path d="M-4 -15C-2 -11 2 -11 4 -15L3 -12C1 -9 -1 -9 -3 -12Z" fill="#B02020" />
      {!bare && <path d="M-4.2 -20.6C-4.4 -25 4.4 -25 4.2 -20.6Z" fill="#A81C1C" stroke="#6A1010" strokeWidth={0.3} />}
      {!bare && <path d="M-3.6 -21.6h7.2M-3.2 -23h6.4" stroke="#7A1414" strokeWidth={0.3} />}
      {staff ? (
        <>
          <path d="M-5 -2V-26" stroke="#3A3A34" strokeWidth={0.8} />
          <circle cx="-5" cy="-27" r="1.6" fill="none" stroke="#3A3A34" strokeWidth={0.5} />
          <path d="M-6.6 -26.6a.6 .6 0 1 0 .1 0M-3.4 -26.6a.6 .6 0 1 0 .1 0" fill="none" stroke="#3A3A34" strokeWidth={0.4} />
        </>
      ) : (
        <path d="M-2 -8C-2 -11 2 -11 2 -8C2 -6 -2 -6 -2 -8Z" fill="#7A7A70" stroke="#1E1E1A" strokeWidth={0.3} />
      )}
      <path d="M-4 -22a4 4 0 0 1 5 -1" fill="none" stroke="#A8ACC0" strokeWidth={0.5} opacity={0.5} />
      <path d="M-6 -2C-5 -6 -6 -10 -5 -12" fill="none" stroke="#3A5A30" strokeWidth={1} opacity={0.6} />
    </g>
  )
}

/**
 * A cova nova à espera do caixão, com o monte de terra, a enxada, a sotoba nova e o shikabana nos cantos. water: quanto
 * da boca a chuva já encheu; flood: a água transbordando pela borda mais baixa; torn: o vento já rasgou o papel dos
 * shikabana (a partir de 50%), que fica em farrapos nos paus.
 */
function FreshGrave({ water, flood, torn, calm }: { water: number; flood: boolean; torn: boolean; calm: boolean }) {
  return (
    <g>
      <path d={SPOIL} fill="#3A2E20" stroke="#1A140C" strokeWidth={0.5} />
      <path d="M124 266C130 262 138 261 146 264" fill="none" stroke="#6A5A40" strokeWidth={0.6} opacity={0.6} />
      {SPOIL_CLODS.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="2" ry="1.2" fill="#2A2016" />)}
      {/* Enxada (kuwa) fincada no monte, o cabo de madeira e a lâmina de ferro. */}
      <path d="M136 262L128 240" stroke="#6A4A28" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M134 259l6 -3l2 4l-5 3Z" fill="#3A3A3A" stroke="#141414" strokeWidth={0.4} />
      <path d="M128 240.6l1 2.6" stroke="#A88A58" strokeWidth={0.5} />
      <path d={PIT} fill="#0E0A06" stroke="#2A2016" strokeWidth={0.6} />
      <path d={PIT_WALL} fill="none" stroke="#3A2E20" strokeWidth={1.2} />
      <ellipse cx="176" cy={num(272 - water * 3)} rx={num(22 * Math.sqrt(water))} ry={num(3 * Math.sqrt(water))} fill="#2A3040" />
      <ellipse className={calm ? undefined : 'nobe-ripple'} cx="176" cy={num(272 - water * 3)} rx={num(9 * Math.sqrt(water))} ry={num(1.2 * Math.sqrt(water))} fill="none" stroke="#8A94B8" strokeWidth={0.4} style={{ '--i': 1 } as CSSProperties} />
      {calm && <ellipse cx="170" cy="270" rx="4" ry="0.8" fill="#E8E6DA" opacity={0.6} />}
      {flood && <path d="M198 271C204 274 210 274 216 278C222 282 230 282 236 284" fill="none" stroke="#4A5068" strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />}
      {/* A sotoba nova, de madeira clara, com o nome póstumo ainda fresco de tinta. */}
      <path d="M204 266V226l1.6 -1.6l-1.6 -1.8l1.6 -1.6l-1.6 -1.8L206.4 216L208.8 219.2l-1.6 1.8l1.6 1.6l-1.6 1.8l1.6 1.6V266Z" fill="#D8C8A0" stroke="#6A5A38" strokeWidth={0.4} />
      {[...'新圓寂'].map((c, i) => <text key={i} x="206.4" y={234 + i * 7} fontSize="4.4" textAnchor="middle" fill="#1A1410" fontFamily="serif">{c}</text>)}
      <path d="M205 228V264" stroke="#F4ECD8" strokeWidth={0.4} opacity={0.5} />
      {SHIKABANA.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0 0V-18" stroke="#C8C0A8" strokeWidth={0.8} />
          <g className={calm ? undefined : 'nobe-rattle'} style={{ '--i': i, transformOrigin: `${x}px ${y - 18}px` } as CSSProperties}>
            {torn ? (
              <path d="M0 -18l-1 4M0 -18l1.6 3M0 -17l-2.4 8" fill="none" stroke="#E8E4D8" strokeWidth={0.6} strokeLinecap="round" />
            ) : (
              <>
                <path d={PAPER_FRINGE} fill="none" stroke="#F0ECE0" strokeWidth={0.6} strokeLinecap="round" />
                <path d="M-1 -18h2v-3h-2Z" fill="#F4F0E4" />
              </>
            )}
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * Touceira de susuki: as folhas finas em arco e as plumas prateadas no alto, que o vento da tempestade deita para a
 * esquerda e que ficam paradas e claras ao luar na derrota.
 */
function Susuki({ x, y, k, calm }: { x: number; y: number; k: number; calm: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {SUSUKI_BLADES.map(([dx, dy], i) => (
        <path key={i} d={`M0 0Q${dx * 0.3} ${dy * 0.6} ${dx} ${dy}`} fill="none" stroke={i % 2 ? '#2E3A22' : '#3A4A2A'} strokeWidth={1} strokeLinecap="round" />
      ))}
      <g className={calm ? undefined : 'nobe-susuki'} style={{ '--i': x % 5 } as CSSProperties}>
        {SUSUKI_PLUMES.map(([dx, dy], i) => (
          <g key={i}>
            <path d={`M0 0Q${dx * 0.2} ${dy * 0.5} ${dx} ${dy}`} fill="none" stroke="#4A5030" strokeWidth={0.6} />
            <path d={`M${dx} ${dy}c-3 2 -4 6 -5 10M${dx} ${dy}c-1 3 -1 6 -2 10M${dx} ${dy}c1 3 1 6 0 9`} fill="none" stroke={calm ? '#D8D4C4' : '#A8A494'} strokeWidth={0.8} strokeLinecap="round" />
          </g>
        ))}
      </g>
    </g>
  )
}

/**
 * Mulher da família no luto de Edo, toda de branco: o kosode branco e a faixa da cabeça (o pano branco do luto que
 * cobre o cabelo) e o juzu nas mãos juntas. Sai do salão para a varanda do hondō quando o kasha desce e chora com a
 * manga no rosto; na derrota, fica de mãos juntas.
 */
function Mourner({ x, weep }: { x: number; weep: boolean }) {
  return (
    <g transform={`translate(${x} 238) scale(0.8) translate(${-x} -238)`}>
      <ellipse cx={x} cy="238" rx="8" ry="1.4" fill="#000000" opacity={0.3} />
      <path d={`M${x - 6} 210C${x - 8} 222 ${x - 9} 232 ${x - 8} 238H${x + 7}C${x + 8} 232 ${x + 7} 222 ${x + 5} 210Z`} fill="#E8E4DA" stroke="#5A564C" strokeWidth={0.5} />
      <path d={`M${x - 7} 224H${x + 6}`} stroke="#CFCAC0" strokeWidth={2} />
      <path d={`M${x - 1} 210L${x - 3} 224M${x - 4} 226L${x - 6} 238`} fill="none" stroke="#8A867A" strokeWidth={0.4} />
      <path d={`M${x - 3} 210V206H${x + 2}V210Z`} fill="#B08060" />
      <circle cx={x - 0.6} cy="202" r="4.6" fill="#C89A78" stroke="#5A3A28" strokeWidth={0.4} />
      <path d={`M${x - 5.4} 202C${x - 6} 195 ${x + 5} 194 ${x + 4.4} 202L${x + 5} 208L${x + 2} 205C${x + 2} 200 ${x - 3} 199 ${x - 5.4} 202Z`} fill="#F0ECE4" stroke="#6A665A" strokeWidth={0.4} />
      {weep ? (
        <g>
          <path d={`M${x - 4} 212C${x - 9} 210 ${x - 9} 204 ${x - 6} 200L${x - 2} 202C${x - 4} 205 ${x - 4} 208 ${x - 1} 211Z`} fill="#E8E4DA" stroke="#5A564C" strokeWidth={0.4} />
          <path d={`M${x - 5} 203.6l-.6 2.4`} stroke="#A8C0E0" strokeWidth={0.4} />
        </g>
      ) : (
        <g>
          <path d={`M${x - 5} 214L${x - 4} 220L${x + 3} 220L${x + 4} 214`} fill="none" stroke="#5A564C" strokeWidth={0.5} />
          <circle cx={x - 0.4} cy="219" r="1.4" fill="#C89A78" />
          <path d={`M${x - 0.4} 220a1.6 2.6 0 1 0 .1 0`} fill="none" stroke="#3A2418" strokeWidth={0.7} strokeDasharray="0.6 0.5" />
          <path d={`M${x - 4.6} 201.4h1.6`} stroke="#1A1008" strokeWidth={0.5} />
        </g>
      )}
    </g>
  )
}

/**
 * O acólito (unsui) do monge, de koromo preto e cabeça raspada, com os pratos de bronze do funeral zen (nyōhachi), que
 * ele bate de mãos levantadas enquanto o cortejo anda; foge quando o kasha aparece e os pratos ficam no chão.
 */
function Acolyte({ there, beat }: { there: boolean; beat: boolean }) {
  if (!there) {
    return (
      <g>
        <ellipse cx="420" cy="272" rx="5" ry="1.6" fill="#5A5A3A" stroke="#2A2A1A" strokeWidth={0.4} />
        <ellipse cx="434" cy="276" rx="5" ry="2.4" fill="#5A5A3A" stroke="#2A2A1A" strokeWidth={0.4} transform="rotate(-20 434 276)" />
        <circle cx="434" cy="276" r="1" fill="#2A2A1A" />
      </g>
    )
  }
  return (
    <Walker x={432} robe="#1A181C" shaved>
      <g className={beat ? 'nobe-clash' : undefined} style={{ transformOrigin: '426px 222px' }}>
        <path d="M428 232L424 222M434 232L428 222" stroke="#1A181C" strokeWidth={2.4} strokeLinecap="round" />
        <ellipse cx="423" cy="220" rx="1.6" ry="5" fill="#6A6A40" stroke="#2A2A1A" strokeWidth={0.4} transform="rotate(-20 423 220)" />
        <ellipse cx="428" cy="219" rx="1.6" ry="5" fill="#7A7A48" stroke="#2A2A1A" strokeWidth={0.4} transform="rotate(16 428 219)" />
        <path d="M425.4 216l-.4 6" stroke="#E8E8B0" strokeWidth={0.4} opacity={0.6} />
      </g>
    </Walker>
  )
}

/**
 * Gojū-no-tō no monte ao fundo: os cinco telhados de beiral largo, cada andar um pouco menor que o de baixo, o sōrin
 * com os anéis e o suien no alto; o relâmpago de longe o recorta contra o céu.
 */
function Pagoda({ lit }: { lit: boolean }) {
  return (
    <g fill="#0A0C14" stroke="#0A0C14">
      <path d={`M${PAGODA_X - 7} 196V${PAGODA[4][0] - 2}H${PAGODA_X + 7}V196Z`} />
      {PAGODA.map(([y, w], i) => (
        <g key={i}>
          <path d={`M${PAGODA_X - w} ${y}Q${PAGODA_X - w * 0.6} ${y - 1.4} ${PAGODA_X - w * 0.5} ${y - 4}H${PAGODA_X + w * 0.5}Q${PAGODA_X + w * 0.6} ${y - 1.4} ${PAGODA_X + w} ${y}Z`} strokeWidth={0.4} />
          {lit && <path d={`M${PAGODA_X - w} ${y}Q${PAGODA_X - w * 0.6} ${y - 1.4} ${PAGODA_X - w * 0.5} ${y - 4}`} fill="none" stroke="#5A6080" strokeWidth={0.5} />}
        </g>
      ))}
      <path d={`M${PAGODA_X} ${PAGODA[4][0] - 4}V${PAGODA[4][0] - 22}`} strokeWidth={0.8} />
      {Array.from({ length: 9 }, (_, k) => <path key={k} d={`M${PAGODA_X - 1.6} ${PAGODA[4][0] - 6 - k * 1.6}h3.2`} strokeWidth={0.5} />)}
      <circle cx={PAGODA_X} cy={PAGODA[4][0] - 23} r="1.2" />
    </g>
  )
}

/**
 * Chōchin branco do funeral, de papel em gomos sobre as varetas de bambu, com as tampas pretas em cima e em baixo e o
 * brasão da família (três folhas de malva, o mitsuba-aoi) pintado; aceso, brilha e balança; apagado pela tempestade,
 * fica cinza e molhado.
 */
function Chochin({ x, lit }: { x: number; lit: boolean }) {
  const def = useDef()
  return (
    <g className="nobe-sway" style={{ transformOrigin: `${x}px 200px` } as CSSProperties}>
      <path d={`M${x} 200V203`} stroke="#2A2018" strokeWidth={0.6} />
      <path d={`M${x - 3.6} 203h7.2v2h-7.2Z`} fill="#141010" />
      <path d={`M${x - 4.6} 205C${x - 6} 209 ${x - 6} 214 ${x - 4.6} 218H${x + 4.6}C${x + 6} 214 ${x + 6} 209 ${x + 4.6} 205Z`} fill={lit ? '#F4EEDC' : '#8A8A84'} stroke="#6A6458" strokeWidth={0.4} />
      <path d={`M${x - 5.4} 207.6H${x + 5.4}M${x - 5.8} 210.4H${x + 5.8}M${x - 5.8} 213.2H${x + 5.8}M${x - 5.4} 216H${x + 5.4}`} stroke="#B8B0A0" strokeWidth={0.25} />
      <path d={`M${x - 3.6} 218h7.2v2h-7.2Z`} fill="#141010" />
      <g fill="#1A1410" transform={`translate(${x} 211.6)`}>
        <circle r="2.4" fill="none" stroke="#1A1410" strokeWidth={0.3} />
        {[0, 120, 240].map((a) => <path key={a} d="M0 0C-1 -0.6 -1 -1.8 0 -2.1C1 -1.8 1 -0.6 0 0Z" transform={`rotate(${a})`} />)}
      </g>
      {lit && <circle className="nobe-glow" cx={x} cy="212" r="12" fill={def.url('nobe-light')} />}
      {!lit && <path d={`M${x - 4} 216.6l-.4 2.4M${x + 3} 217l.4 2`} stroke="#A8B4D0" strokeWidth={0.4} />}
    </g>
  )
}

/**
 * O altar do hondō visto pela porta do meio, aberta: o Amida dourado sentado no lótus com a auréola, os dois castiçais
 * de grou (tsurukame) com as velas, o pálio interno (tengai) e as flores de lótus de metal. As velas vão se apagando com
 * o vento que entra pela porta (uma a 50%, a outra a 25%) e voltam a arder na derrota.
 */
function Altar({ candles, dim }: { candles: number; dim: number }) {
  const def = useDef()
  return (
    <g>
      <path d="M567 204H603V236H567Z" fill="#120A06" />
      <g opacity={dim}>
        <circle cx="585" cy="216" r="8" fill="none" stroke="#B88A30" strokeWidth={0.6} />
        <path d="M585 208a8 8 0 0 1 0 16" fill="none" stroke="#E8C060" strokeWidth={0.3} strokeDasharray="0.8 0.8" />
        <circle cx="585" cy="213" r="2.4" fill="#B8902E" />
        <path d="M580 226C580 218 590 218 590 226Z" fill="#A87A24" />
        <path d="M582 221l3 2l3 -2" fill="none" stroke="#7A5418" strokeWidth={0.4} />
        <path d="M578 228C580 225 590 225 592 228C590 230 580 230 578 228Z" fill="#8A6A28" />
        <path d="M580 227.6l2 -2l1 2l2 -2.4l2 2.4l1 -2l2 2" fill="none" stroke="#C8A040" strokeWidth={0.4} />
        <path d="M576 230H594V234H576Z" fill="#2A1A0E" stroke="#6A4A20" strokeWidth={0.4} />
        <path d="M574 205H596L594 208H576Z" fill="#6A4A1C" />
        <path d="M576 208l-.6 3M580 208v3.4M585 208v3.6M590 208v3.4M594 208l.6 3" stroke="#B89040" strokeWidth={0.3} />
        {[571, 599].map((x) => (
          <g key={x}>
            <path d={`M${x} 234V226M${x - 2} 234h4`} stroke="#5A5A3A" strokeWidth={0.8} />
            <path d={`M${x - 1.6} 226q1.6 -2 3.2 0`} fill="none" stroke="#5A5A3A" strokeWidth={0.6} />
            <path d={`M${x - 0.6} 226v-3h1.2v3Z`} fill="#E8E0C8" />
          </g>
        ))}
      </g>
      {[571, 599].slice(0, candles).map((x) => (
        <g key={x}>
          <path className="nobe-lick" d={`M${x} 223C${x - 1} 221.6 ${x - 0.6} 220 ${x} 219C${x + 0.6} 220 ${x + 1} 221.6 ${x} 223Z`} fill="#FFD070" style={{ '--i': x % 3 } as CSSProperties} />
          <circle cx={x} cy="221" r="6" fill={def.url('nobe-light')} />
        </g>
      ))}
    </g>
  )
}

/**
 * Tsukubai: a bacia de pedra para lavar as mãos antes de entrar no cemitério, com a bica de bambu (kakehi) que deixa
 * cair um fio d'água, a concha de bambu atravessada por cima e as pedras em volta; com a chuva ela transborda.
 */
function Basin({ overflow }: { overflow: boolean }) {
  return (
    <g>
      <path d="M520 300C516 296 520 290 528 290C536 290 542 294 540 300Z" fill="#3A3A34" stroke="#141412" strokeWidth={0.5} />
      <path d="M548 302C546 298 552 296 556 298C560 300 558 304 552 304Z" fill="#34342E" stroke="#141412" strokeWidth={0.4} />
      <path d="M522 286C520 278 524 272 534 272C544 272 548 278 546 286C544 292 524 292 522 286Z" fill="#5A5A52" stroke="#1E1E1A" strokeWidth={0.6} />
      <ellipse cx="534" cy="276" rx="8" ry="2.6" fill="#1A2030" />
      <ellipse cx="534" cy="276" rx="5" ry="1.4" fill="none" stroke="#8A94B8" strokeWidth={0.4} opacity={0.6} />
      <path d="M526 276a8 3 0 0 1 8 -3" fill="none" stroke="#A8ACC0" strokeWidth={0.5} opacity={0.5} />
      <path d="M554 272L540 270" stroke="#6A7A40" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M554 271L540 269" stroke="#A8B870" strokeWidth={0.5} />
      <path d="M554 280V270" stroke="#5A6A34" strokeWidth={1.6} />
      <path className="nobe-trickle" d="M540 271C539 273 538.6 275 538.6 276" fill="none" stroke="#C8D4E8" strokeWidth={0.6} />
      <path d="M524 274L546 272" stroke="#9A8A5A" strokeWidth={0.8} />
      <path d="M543 272.4c1 -2 3 -2 3.6 0Z" fill="#9A8A5A" />
      {overflow && <path d="M523 282C521 288 520 292 518 298M546 282C548 288 548 292 550 296" fill="none" stroke="#8A94B8" strokeWidth={0.6} opacity={0.6} />}
    </g>
  )
}

/**
 * Corvo pousado (corpo gordo, bico grosso de corvo-da-selva, cauda em leque, olho que brilha) ou em voo, de asas
 * abertas com as penas primárias separadas como dedos.
 */
function Crow({ x, y, left, flying }: { x: number; y: number; left: boolean; flying: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${left ? 1 : -1} 1)`} fill="#07070A">
      {flying ? (
        <g className="nobe-flap-wing">
          <path d="M-4 0C-2 -2 2 -2 4 0C2 1.4 -2 1.4 -4 0Z" />
          <path d="M-5 -0.6l-2.4 -.8l2.4 1.6Z" />
          <path d="M-1 -1C-4 -7 -10 -10 -16 -9l2 1.4l-3 .6l2.4 1.2l-2.6 1l3 .4C-10 -3 -5 -1 -1 -1Z" />
          <path d="M1 -1C4 -6 9 -9 14 -9l-2 1.4l3 .6l-2.4 1.2l2.6 1l-3 .4C9 -3 5 -1 1 -1Z" />
          <path d="M4 0l5 -1l-1 2l1 1.4l-5 -1Z" />
        </g>
      ) : (
        <g>
          <path d="M-3 0C-4 -4 -2 -7 1 -7C4 -7 6 -5 6 -2C6 1 3 2 0 2C-1 2 -2 1 -3 0Z" />
          <circle cx="-2" cy="-8" r="2.4" />
          <path d="M-4 -9C-6 -9 -8 -8 -8.6 -7C-7 -7.2 -5.4 -7 -4 -7.4Z" />
          <path d="M5 0l6 4l-1 -3l1 -1l-6 -2Z" />
          <path d="M-1 2v2M1 2v2" stroke="#07070A" strokeWidth={0.5} />
          <circle cx="-2.6" cy="-8.4" r="0.4" fill="#C8C8D8" />
          <path d="M-1 -6C1 -6.6 3 -6 4.6 -4" fill="none" stroke="#3A3E58" strokeWidth={0.4} />
        </g>
      )}
    </g>
  )
}

/**
 * As oferendas de travesseiro no degrau de cima da escada: o suporte branco com os seis dango empilhados e a tigela
 * de arroz em monte com o hashi em pé; derrubadas, rolam escada abaixo e o hashi fica caído no degrau.
 */
function PillowOffering({ spilled }: { spilled: boolean }) {
  if (spilled) {
    return (
      <g>
        <path d="M574 247l7 1l-1 2l-6 -1Z" fill="#D8D0B8" stroke="#6A6450" strokeWidth={0.3} />
        {DANGO.map(([dx], i) => <circle key={i} cx={572 + i * 6 + dx * 0.2} cy={252 + (i % 2) * 2} r="1.5" fill="#F0ECE0" stroke="#8A8470" strokeWidth={0.2} />)}
        <path d="M590 241.4c2 -1.6 6 -1.6 7 0l-1 2.4h-5Z" fill="#2A1A14" stroke="#0A0606" strokeWidth={0.3} transform="rotate(30 593 242)" />
        <path d="M584 239.6l10 -1" stroke="#C8B078" strokeWidth={0.5} />
      </g>
    )
  }
  return (
    <g>
      <path d="M574 240h8l-1 -2h-6Z" fill="#E0D8C0" stroke="#6A6450" strokeWidth={0.3} />
      <g transform="translate(578 236.6)">
        {DANGO.map(([dx, dy], i) => <circle key={i} cx={dx * 0.7} cy={dy * 0.6} r="1.4" fill="#F0ECE0" stroke="#8A8470" strokeWidth={0.2} />)}
      </g>
      <path d="M590 240c0 -2 6 -2 6 0l-1 -2h-4Z" fill="#2A1A14" />
      <path d="M589.6 238.2c.4 -3 6.4 -3 6.8 0Z" fill="#F4F0E4" stroke="#8A8470" strokeWidth={0.2} />
      <path d="M593 237V229" stroke="#C8B078" strokeWidth={0.5} />
    </g>
  )
}

/**
 * Cenário do Kasha. s: faixa de dano dele (0 a 4); lure: isca; reveal: o instante em que ele sai dela; event: o golpe
 * (o "katsu!" do monge, que sai numa onda, ou o mantra da luz em letras) ou o ataque (o caixão é puxado para a nuvem
 * com um raio); kind: as classes do evento, com a variante (pounce ou sutra); censored: o caixão aberto não mostra o
 * morto.
 */
export function Nobeokuri({ s, lure, reveal, event, kind, censored }: { s: number; lure: boolean; reveal: boolean; event: DragonEvent | null; kind?: string; censored: boolean }) {
  const def = useDef()
  const dead = s === 4
  const storm = lure ? 0.6 : CLOUD[s]
  const rain = lure ? 0.3 : RAIN[s]
  const windy = lure || s < 3
  // Quem ainda está no cortejo: os carregadores fogem primeiro, depois o da lanterna; o monge fica.
  const carriers = lure ? 2 : s === 0 ? 2 : s === 1 ? 1 : 0
  const lantern = lure || s < 3
  // O pálio cai quando o kasha aparece e o estandarte na primeira faixa perdida; o herdeiro fica ajoelhado até 75%,
  // foge, e volta na derrota.
  const banner = lure || s === 0
  // A faixa em que a batalha abriu (-1 na isca): só o que cai depois dela tomba à vista.
  const [born] = useState(lure ? -1 : s)
  const heir = lure || s < 2 || dead
  // Luzes que o vento e a chuva apagam: a da lanterna de pedra (a partir de 75%) e a do beiral do templo (50%).
  const stoneLit = lure || s < 1
  const eaveLit = lure || s < 2 || dead
  // A chuva apaga o incenso dos túmulos a partir de 50%; volta a subir depois dela.
  const incense = lure || s < 2 || dead
  const lift = lure ? 0 : COFFIN_LIFT[s]
  const scud = SCUD_COUNT[lure ? 5 : s]
  const shoji = lure ? 0.75 : dead ? 0.8 : 0.65 - s * 0.12
  // O raio do kasha parte o cedro do cemitério a partir de 50%.
  const split = !lure && s >= 2
  const splashes = Math.round((rain / RAIN[0]) * SPLASHES.length)
  return (
    <g className={`nobe ${dead ? 'calm' : ''}`}>
      <defs>
        <linearGradient id={def.id('nobe-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#07080F" />
          <stop offset=".6" stopColor="#151726" />
          <stop offset="1" stopColor="#24242E" />
        </linearGradient>
        <radialGradient id={def.id('nobe-moon-halo')}>
          <stop offset="0" stopColor="#D8DCF0" stopOpacity={0.5} />
          <stop offset="1" stopColor="#D8DCF0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nobe-moon')} cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#F4F2E8" />
          <stop offset=".8" stopColor="#E4E2D4" />
          <stop offset="1" stopColor="#C8C6B8" />
        </radialGradient>
        <radialGradient id={def.id('nobe-puff')} fx=".6" fy=".7">
          <stop offset="0" stopColor="#0A0A10" />
          <stop offset=".7" stopColor="#141420" />
          <stop offset="1" stopColor="#1C1C28" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nobe-flash')}>
          <stop offset="0" stopColor="#C8C4FF" stopOpacity={0.8} />
          <stop offset="1" stopColor="#C8C4FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nobe-light')}>
          <stop offset="0" stopColor="#FFC870" stopOpacity={0.6} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nobe-onibi')}>
          <stop offset="0" stopColor="#E8FCFF" />
          <stop offset=".35" stopColor="#7AD0F0" stopOpacity={0.8} />
          <stop offset="1" stopColor="#2A6AC0" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('nobe-fire')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFD060" />
          <stop offset=".5" stopColor="#F06A1E" />
          <stop offset="1" stopColor="#A81E10" stopOpacity={0.4} />
        </linearGradient>
        <linearGradient id={def.id('nobe-ground')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A2824" />
          <stop offset="1" stopColor="#16140F" />
        </linearGradient>
        <linearGradient id={def.id('nobe-shoji')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E8B870" />
          <stop offset="1" stopColor="#A86A30" />
        </linearGradient>
        <linearGradient id={def.id('nobe-wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A5040" />
          <stop offset="1" stopColor="#3A3428" />
        </linearGradient>
        <linearGradient id={def.id('nobe-curtain')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A0A14" stopOpacity={0.6} />
          <stop offset="1" stopColor="#0A0A14" stopOpacity={0} />
        </linearGradient>
        <pattern id={def.id('nobe-rain')} width="30" height="60" patternUnits="userSpaceOnUse">
          <path d="M6 0l-4 12M22 20l-4 12M14 40l-4 12M28 46l-3 9" stroke="#A8B4D0" strokeWidth={0.6} strokeLinecap="round" />
        </pattern>
        {/* Gotas de perto, maiores e mais raras, que caem mais depressa que a chuva do fundo. */}
        <pattern id={def.id('nobe-rain-near')} width="70" height="120" patternUnits="userSpaceOnUse">
          <path d="M12 0l-7 22M50 46l-7 22M32 86l-6 18" stroke="#C8D0E4" strokeWidth={1} strokeLinecap="round" opacity={0.7} />
        </pattern>
        <filter id={def.id('nobe-blur')} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <clipPath id={def.id('nobe-split-low')}><rect x="0" y={SPLIT_AT} width={W} height="130" /></clipPath>
        <clipPath id={def.id('nobe-split-high')}><rect x="0" y="0" width={W} height={SPLIT_AT} /></clipPath>
        <clipPath id={def.id('nobe-roof-clip')}><path d={ROOF} /></clipPath>
        <clipPath id={def.id('nobe-maku-clip')}><path d={makuOf(!lure && s >= 2 && !dead)} /></clipPath>
      </defs>

      <rect width={W} height="330" fill={def.url('nobe-sky')} />
      <g className="nobe-stars" opacity={dead ? 1 : 0.35}>
        {STARS.map(([x, y, r], i) => <circle key={i} className="nobe-star" cx={x} cy={y} r={r} fill="#E8ECF8" style={{ '--i': i } as CSSProperties} />)}
      </g>
      <circle cx="110" cy="58" r="46" fill={def.url('nobe-moon-halo')} opacity={dead ? 1 : 0.5} />
      <circle cx="110" cy="58" r="20" fill={def.url('nobe-moon')} />
      <path d={MARIA} fill="#B8B4A4" opacity={0.55} />
      {/* Anel de luz em volta da lua úmida (kasa), que anuncia a chuva. */}
      {!dead && <circle cx="110" cy="58" r="34" fill="none" stroke="#C8CCE0" strokeWidth={0.6} opacity={0.18} />}
      <g className="nobe-veil" fill="none" stroke="#2A2C3E" strokeWidth={7} filter={def.url('nobe-blur')} strokeLinecap="round" opacity={dead ? 0 : lure ? 0.55 : 0.85 - s * 0.15}>
        <path d={VEIL} />
      </g>
      {SCUD.slice(0, scud).map(([y, len, w], i) => (
        <path key={i} className="nobe-scud" d={`M0 ${y}c${len * 0.3} ${-w} ${len * 0.7} ${w} ${len} 0`} fill="none" stroke="#22242E" strokeWidth={w * 2} strokeLinecap="round" filter={def.url('nobe-blur')} style={{ '--i': i } as CSSProperties} />
      ))}

      {/* A nuvem negra do kasha sobre o cortejo, com os relâmpagos correndo por dentro. */}
      <g className="nobe-storm" opacity={storm}>
        {INNER.map(([x, y, d], i) => (
          <g key={i} className="nobe-flicker" style={{ '--i': i } as CSSProperties}>
            <circle cx={x} cy={y} r="30" fill={def.url('nobe-flash')} />
            <path d={d} fill="none" stroke="#E8E4FF" strokeWidth={0.9} strokeLinejoin="round" />
          </g>
        ))}
        {STORM.map(([x, y, r], i) => (
          <g key={i} className="nobe-roll" style={{ '--i': i } as CSSProperties}>
            <circle cx={x} cy={y} r={r} fill={def.url('nobe-puff')} />
            <path d={`M${x - r * 0.7} ${y - r * 0.5}a${r * 0.8} ${r * 0.8} 0 0 1 ${r * 1.2} -${r * 0.2}`} fill="none" stroke="#4A4A66" strokeWidth={1.2} opacity={0.22} />
          </g>
        ))}
        <path d="M470 96C500 104 540 100 570 108C600 114 640 106 680 112" fill="none" stroke="#0A0A10" strokeWidth={8} strokeLinecap="round" opacity={0.6} filter={def.url('nobe-blur')} />
      </g>
      {dead && STORM.map(([x, y, r], i) => <circle key={i} className="nobe-part" cx={x} cy={y} r={r} fill={def.url('nobe-puff')} style={{ '--i': i } as CSSProperties} />)}

      {/* Relâmpagos longe, atrás dos montes, que clareiam o horizonte sem som. */}
      {!dead && (
        <g opacity={storm}>
          {FAR_BOLTS.map(([x, d], i) => (
            <g key={x} className="nobe-far" style={{ '--i': i } as CSSProperties}>
              <ellipse cx={x} cy="176" rx="70" ry="30" fill={def.url('nobe-flash')} />
              <path d={d} fill="none" stroke="#D8D4FF" strokeWidth={0.7} strokeLinejoin="round" />
            </g>
          ))}
        </g>
      )}
      <Pagoda lit={!dead} />
      <path d={HILLS} fill="#121420" />
      <path d={HILLS.slice(0, HILLS.indexOf('V'))} fill="none" stroke="#3A3E58" strokeWidth={0.8} opacity={0.6} />
      <g fill="none" stroke="#3A3E52" strokeWidth={10} strokeLinecap="round" opacity={dead ? 0.15 : 0.3} filter={def.url('nobe-blur')}>
        {HILL_MIST.map((d, i) => <path key={i} className="nobe-mist" d={d} style={{ '--i': i } as CSSProperties} />)}
      </g>
      <path d={HILLS_NEAR} fill="#0E1018" />
      <g className="nobe-sugi">
        {SUGI.map((tree, i) => tree === SPLIT && split ? (
          <g key={i}>
            <g clipPath={def.url('nobe-split-low')}>
              <path d={sugiOf(tree)} fill="#0C140F" stroke="#1E2A20" strokeWidth={0.5} />
            </g>
            <path d={SPLIT_STUMP} fill="#1A120C" />
            <path d={SPLINTERS} stroke="#C8B488" strokeWidth={0.6} strokeLinecap="round" />
            <g transform={`rotate(-58 133 ${SPLIT_AT})`} clipPath={def.url('nobe-split-high')}>
              <path d={`M${tree[0]} ${SPLIT_AT}V${252 - tree[1] * 0.4}`} stroke="#1A120C" strokeWidth={2.4} />
              <path d={sugiOf(tree)} fill="#0C140F" stroke="#1E2A20" strokeWidth={0.5} />
            </g>
            {!dead && <circle className="nobe-glow" cx="133" cy="199" r="2" fill="#FF8A3A" />}
            {!dead && <path className="nobe-wisp" d="M133 196q-3 -6 1 -11q3 -5 -1 -10" fill="none" stroke="#8A8A94" strokeWidth={0.8} opacity={0.6} />}
          </g>
        ) : (
          <g key={i}>
            <path d={`M${tree[0]} 252V${252 - tree[1] * 0.4}`} stroke="#1A120C" strokeWidth={2.4} />
            <path d={sugiOf(tree)} fill="#0C140F" stroke="#1E2A20" strokeWidth={0.5} />
            <path d={sugiRim(tree)} fill="none" stroke="#5A6A80" strokeWidth={0.5} opacity={dead ? 0.5 : 0.25} />
          </g>
        ))}
      </g>

      <Belfry storm={windy} ringing={dead} />
      {/* A cortina de chuva da nuvem negra caindo atrás do templo. */}
      <g opacity={storm}>
        <path d={CURTAIN} fill={def.url('nobe-curtain')} />
        <path className="nobe-curtain" d={CURTAIN_STREAKS} stroke="#3A3E52" strokeWidth={2} opacity={0.4} />
      </g>

      {/* Muro de taipa com o portão aberto para o pátio do templo. */}
      <g>
        <path d={WALL} fill={def.url('nobe-wall')} stroke="#1A1814" strokeWidth={0.5} />
        {WALL_SCARS.map(([x, y, rx, ry], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#2A2418" />
            <path d={`M${x - rx * 0.7} ${y - 1}l${rx * 0.5} 2M${x - 1} ${y - ry * 0.6}l${rx * 0.6} 1M${x} ${y + 1}l${rx * 0.5} -1.6`} stroke="#8A7A50" strokeWidth={0.4} />
          </g>
        ))}
        <path d={WALL_BASE} fill="none" stroke="#1A1814" strokeWidth={0.6} />
        <path d="M236 248H440V252H236Z" fill="#2E2C28" />
        <path d={WALL_CAP} fill="#1E2026" stroke="#0A0A0E" strokeWidth={0.5} />
        <path d={WALL_TILES} stroke="#3A3E4A" strokeWidth={1} />
        <path d="M231 231H445" stroke="#5A6078" strokeWidth={0.5} opacity={0.5} />
        <path d="M236 232H440" stroke="#000000" strokeWidth={2} opacity={0.3} />
        <path d={GATE_OPEN} fill="#07070C" />
        <path d={GATE_LEAVES} fill="#2A1E14" stroke="#140C08" strokeWidth={0.4} />
        <path d="M304 214V252M340 214V252" stroke="#2A1E14" strokeWidth={3} />
        <path d="M302 218H342" stroke="#2A1E14" strokeWidth={2} />
        <path d={GATE_ROOF} fill="#1E2026" stroke="#0A0A0E" strokeWidth={0.5} />
        <path d={GATE_RIDGE} fill="#101216" />
        <path d="M296 212Q300 210 304 203H340Q344 210 348 212" fill="none" stroke="#6A7290" strokeWidth={0.5} opacity={0.5} />
        <path d="M306 252H338" stroke="#3A3832" strokeWidth={1.6} />
      </g>
      <Willow calm={dead} />
      {/* Prateleira dos baldes de água (teoke) de cada família, com as conchas, para lavar os túmulos. */}
      <g>
        <path d="M278 258V234M300 258V234" stroke="#3A2A18" strokeWidth={1.4} />
        <path d="M276 240H302M276 251H302" stroke="#4A3620" strokeWidth={1.2} />
        {[283, 289.4, 295.8].map((x, i) => (
          <g key={x} transform={`translate(${x} 240)`}>
            <path d="M-2.8 0.4h5.6l-.6 6h-4.4Z" fill="#7A5A36" stroke="#2A1A0C" strokeWidth={0.4} />
            <path d="M-2.6 2h5.2M-2.4 5h4.8" stroke="#2A2418" strokeWidth={0.5} />
            <path d="M-2 0.4V-2.6M2 0.4V-2.6" stroke="#7A5A36" strokeWidth={0.6} />
            <path d={`M${i % 2 ? 1 : -1} 0L${i % 2 ? 4 : -4} -7`} stroke="#9A7A4A" strokeWidth={0.5} />
          </g>
        ))}
      </g>

      {/* Hondō: base, pilares e portas de shōji acesas por dentro, que escurecem com a tempestade. */}
      <g>
        <path d="M436 238H700V252H436Z" fill="#3A3832" stroke="#1A1814" strokeWidth={0.6} />
        <path d={STONES} stroke="#1A1814" strokeWidth={0.5} />
        <path d="M450 200H700V238H450Z" fill="#2A1E16" />
        {PILLARS.slice(0, -1).map((x, i) => i === 2 ? <Altar key={x} candles={lure || dead ? 2 : s < 2 ? 2 : s < 3 ? 1 : 0} dim={shoji + 0.2} /> : (
          <g key={x}>
            <path d={`M${x + 5} 204H${PILLARS[i + 1] - 5}V236H${x + 5}Z`} fill={def.url('nobe-shoji')} opacity={shoji} />
            {TEARS.filter(([tx, , from]) => !lure && s >= from && tx > x && tx < PILLARS[i + 1]).map(([tx, ty]) => (
              <g key={tx}>
                <path d={`M${tx - 4} ${ty - 3}L${tx + 3} ${ty - 4}L${tx + 4} ${ty + 3}L${tx - 3} ${ty + 4}Z`} fill="#120A06" />
                <path className="nobe-rattle" d={`M${tx - 4} ${ty - 3}l-3 -2l2 5ZM${tx + 4} ${ty + 3}l4 1l-3 -4Z`} fill="#E8D8B0" opacity={0.8} style={{ '--i': tx % 4, transformOrigin: `${tx}px ${ty}px` } as CSSProperties} />
              </g>
            ))}
            <path d={`M${x + 5} 212H${PILLARS[i + 1] - 5}M${x + 5} 220H${PILLARS[i + 1] - 5}M${x + 5} 228H${PILLARS[i + 1] - 5}M${(x + PILLARS[i + 1]) / 2} 204V236M${x + 16} 204V236M${PILLARS[i + 1] - 16} 204V236`} stroke="#3A2414" strokeWidth={0.6} />
          </g>
        ))}
        {/* Os parentes no velório, ajoelhados atrás do papel; a partir de 50% um se levanta, a 25% fogem do salão. */}
        {(lure || dead || s < 3) && (
          <g fill="#3A1E0C" opacity={shoji * 0.6}>
            {KIN.map(([x, up]) => (
              <g key={x} transform={`translate(${x} 236)`}>
                <path d={up && !lure && !dead && s >= 2 ? STAND : KNEEL} />
                <circle cx="-0.6" cy={up && !lure && !dead && s >= 2 ? -24 : -16} r="3.4" />
              </g>
            ))}
          </g>
        )}
        {PILLARS.map((x) => <path key={x} d={`M${x - 2.6} 198H${x + 2.6}V238H${x - 2.6}Z`} fill="#3A2416" stroke="#140C08" strokeWidth={0.5} />)}
        <path d="M450 200H700" stroke="#4A3020" strokeWidth={3} />
        <path d={BRACKETS} fill="#3A2416" stroke="#140C08" strokeWidth={0.4} />
        <path d={ROOF} fill="#1E2026" stroke="#0A0A0E" strokeWidth={0.6} />
        <path d={TILES} stroke="#3A3E4A" strokeWidth={1.2} opacity={0.7} clipPath={def.url('nobe-roof-clip')} />
        <path d="M452 172L486 142H700" fill="none" stroke="#6A7290" strokeWidth={0.8} opacity={0.5} />
        <path d={EAVE} fill="#14161C" stroke="#0A0A0E" strokeWidth={0.6} />
        <g fill="#2A2C34" stroke="#0A0A0E" strokeWidth={0.3}>
          {TILE_ENDS.map((x) => <circle key={x} cx={x} cy="195" r="2.2" />)}
        </g>
        {!lure && s >= 1 && TILE_GAPS.map(([x, y]) => <path key={x} d={`M${x} ${y}l-6 8h5l6 -8Z`} fill="#0A0A10" />)}
        {/* Kusari-doi no canto do beiral, com a água escorrendo pelos anéis e respingando na pedra embaixo. */}
        <g fill="none" stroke="#4A6A58" strokeWidth={0.6}>
          {CHAIN.map((y, k) => <ellipse key={y} cx="424" cy={y} rx={k % 2 ? 0.8 : 1.6} ry="2.2" />)}
        </g>
        {rain > 0 && <path className="nobe-trickle" d="M425.6 202V252" stroke="#A8B8D8" strokeWidth={0.6} opacity={rain} />}
        <ellipse cx="424" cy="253" rx="5" ry="1.6" fill="#3A3A34" stroke="#141412" strokeWidth={0.4} />
        {rain > 0 && <path className="nobe-drop" d="M420 251l-2 -2M424 250.4v-2.6M428 251l2 -2" stroke="#B8C4DC" strokeWidth={0.4} style={{ '--i': 3 } as CSSProperties} />}
        <path d="M418 194Q440 194 458 190H700" fill="none" stroke="#5A6078" strokeWidth={0.6} opacity={0.6} />
        {rain > 0 && EAVE_DRIPS.map((x, i) => <circle key={x} className="nobe-eave-drip" cx={x} cy="201" r="0.7" fill="#B8C4DC" opacity={rain} style={{ '--i': i } as CSSProperties} />)}
        <path d={RIDGE} fill="#101216" stroke="#3A3E4A" strokeWidth={0.6} />
        <path d={ONI} fill="#2A2C34" stroke="#0A0A0E" strokeWidth={0.6} />
        <path d="M462 124q3 -2 6 0M461 128h8" stroke="#0A0A0E" strokeWidth={0.6} />
        {(lure || dead) && CROWS.slice(0, dead ? 2 : 3).map(([x, y, left]) => <Crow key={x} x={x} y={y} left={left === 1} flying={false} />)}
        {!lure && !dead && s < 2 && CROW_FLIGHT.map(([x, y], i) => (
          <g key={x} className="nobe-crow" style={{ '--i': i } as CSSProperties}>
            <Crow x={x} y={y} left={i % 2 === 0} flying />
          </g>
        ))}
        {/* Placa com o nome do salão, pendurada sob o beiral. */}
        <path d="M570 176H600V188H570Z" fill="#1A1410" stroke="#8A7040" strokeWidth={0.8} />
        <text x="585" y="185.4" fontSize="7" textAnchor="middle" fill="#C8A050" fontFamily="serif">本堂</text>
        {/* Gongo da porta com a corda de cinco cores, que o vento balança. */}
        <g className={windy ? 'nobe-sway' : undefined} style={{ transformOrigin: '585px 200px' }}>
          <path d="M585 200V203" stroke="#2A2A22" strokeWidth={0.6} />
          <path d={GONG} fill="#5A5A3A" stroke="#2A2A1A" strokeWidth={0.5} />
          <path d={GONG_MOUTH} stroke="#1A1A10" strokeWidth={0.8} />
          <path d={ROPE} fill="none" stroke="#E8E0D0" strokeWidth={1.8} strokeLinecap="round" />
          <path d={ROPE} fill="none" stroke="#B02020" strokeWidth={1.8} strokeDasharray="1.2 3.6" />
          <path d={ROPE} fill="none" stroke="#5A2A7A" strokeWidth={1.8} strokeDasharray="1.2 3.6" strokeDashoffset={2.4} />
          <path d="M583 234l-1 4M584 234v4.4M585 234l1 4" stroke="#B02020" strokeWidth={0.5} />
        </g>
        {/* Kujira-maku: o festão listrado do funeral; a partir de 50% a última ponta se solta e bate no vento. */}
        <g clipPath={def.url('nobe-maku-clip')}>
          {Array.from({ length: 42 }, (_, k) => <path key={k} d={`M${450 + k * 6} 198h3v20h-3Z`} fill="#0E0E10" />)}
          <path d="M450 198H700V218H450Z" fill="#E8E4DA" opacity={0.92} style={{ mixBlendMode: 'multiply' }} />
        </g>
        {!lure && s >= 2 && !dead && (
          <g className="nobe-flap" style={{ transformOrigin: '654px 200px' }}>
            <path d={MAKU_FLAP} fill="#E8E4DA" stroke="#2A2A28" strokeWidth={0.4} />
            <path d="M660 200L666 214M672 200L676 222M684 200L686 220M694 201L692 224" stroke="#0E0E10" strokeWidth={2.6} />
          </g>
        )}
        {/* Varanda com o corrimão, a escada que desce ao caminho e a caixa de oferendas. */}
        <path d={RAIL} fill="none" stroke="#3A2416" strokeWidth={1.2} />
        {RAIL_POSTS.map((x) => <path key={x} d={`M${x} 229V238`} stroke="#3A2416" strokeWidth={1.4} />)}
        <path d={STEPS} fill="#3A2A1C" stroke="#140C08" strokeWidth={0.5} />
        <path d="M566 248H604M569 244H601M572 240H598" stroke="#8A6A48" strokeWidth={0.4} opacity={0.6} />
        <path d={STAIR_RAILS} stroke="#3A2416" strokeWidth={1.4} />
        <circle cx="572" cy="235" r="1.4" fill="#5A6A4A" />
        <circle cx="598" cy="235" r="1.4" fill="#5A6A4A" />
        <PillowOffering spilled={!lure && s >= 2 && !dead} />
        <path d={OFFERING} fill="#3A2818" stroke="#140C08" strokeWidth={0.5} />
        <path d={OFFERING_SLATS} stroke="#140C08" strokeWidth={0.5} />
        <text x="585" y="237.6" fontSize="2.6" textAnchor="middle" fill="#C8A050" fontFamily="serif">淨財</text>
        {CHOCHIN.map(([x, out]) => <Chochin key={x} x={x} lit={lure || dead || s < out} />)}
        {/* Na derrota o caixão volta ao chão diante da porta, e a mulher que estava atrás dele vai para o lado. */}
        {!lure && (s < 3 || dead) && [dead ? 642 : 612, 664].map((x) => <Mourner key={x} x={x} weep={!dead} />)}
        {/* Lanterna de bronze pendurada no beiral. */}
        <g className="nobe-sway" style={{ transformOrigin: '500px 200px' }}>
          <path d="M500 200V206" stroke="#2A2A22" strokeWidth={0.8} />
          <path d="M494 206H506L504 210H496Z" fill="#3A4A3A" stroke="#1A2018" strokeWidth={0.5} />
          <path d="M496 210H504V220H496Z" fill={eaveLit ? '#FFC870' : '#2A2C24'} stroke="#2A3A2A" strokeWidth={0.6} />
          <path d="M498 210V220M502 210V220" stroke="#2A3A2A" strokeWidth={0.5} />
          <path d="M495 220H505L503 223H497Z" fill="#3A4A3A" />
          {eaveLit && <circle className="nobe-glow" cx="500" cy="215" r="16" fill={def.url('nobe-light')} />}
        </g>
      </g>

      {/* Cemitério: lápides velhas ao fundo, o monte dos sem-família, sotoba que batem no vento (os soltos caem a partir
          de 50%), gorintō, lápides com incenso e a lanterna de pedra. */}
      <g>
        {BACK_GRAVES.map(([x, w, h]) => (
          <g key={x}>
            <path d={`M${x - w} 250V${250 - h + 2}Q${x} ${250 - h - 2} ${x + w} ${250 - h + 2}V250Z`} fill="#3A3A36" stroke="#141412" strokeWidth={0.5} />
            <path d={`M${x - w} 250V${250 - h * 0.4}Q${x - w * 0.4} ${250 - h * 0.6} ${x} ${250 - h * 0.3}`} fill="none" stroke="#2E4A2A" strokeWidth={1.4} opacity={0.6} />
          </g>
        ))}
        {MUEN.flatMap((count, row) => Array.from({ length: count }, (_, i) => {
          const x = 106 + i * 6 + row * 3
          const y = 250 - row * 5
          return <path key={`${row}-${i}`} d={`M${x - 2.6} ${y}V${y - 3.6}Q${x} ${y - 5.4} ${x + 2.6} ${y - 3.6}V${y}Z`} fill={(row + i) % 2 ? '#4A4A44' : '#44443E'} stroke="#1A1A16" strokeWidth={0.3} />
        }))}
        {SOTOBA.map(([x, h, lean], i) => {
          const down = !lure && s >= 2 && i % 3 === 1
          return (
            <g key={x} transform={`rotate(${down ? 74 : lean} ${x} 256)`}>
              <g className={down ? undefined : 'nobe-rattle'} style={{ '--i': i, transformOrigin: `${x}px 256px` } as CSSProperties}>
                <path d={`M${x - 2.4} 256V${256 - h + 8}l1.2 -1.4l-1.2 -1.6l1.2 -1.4l-1.2 -1.6L${x} ${256 - h}L${x + 2.4} ${256 - h + 2}l-1.2 1.6l1.2 1.4l-1.2 1.6l1.2 1.4V256Z`} fill="#8A7C66" stroke="#3A3226" strokeWidth={0.4} />
                <path d={`M${x} ${256 - h + 12}v4M${x - 1} ${256 - h + 20}h2M${x} ${256 - h + 24}v6M${x - 1} ${256 - h + 34}l2 2`} stroke="#1A1410" strokeWidth={0.6} />
              </g>
            </g>
          )
        })}
        {GORINTO.map(([x, h]) => {
          const u = h / 44
          return (
            <g key={x} transform={`translate(${x} 258) scale(${u})`}>
              <path d="M-10 0V-12H10V0Z" fill="#5A5A54" stroke="#1E1E1A" strokeWidth={0.6} />
              <circle cx="0" cy="-18" r="7" fill="#5E5E58" stroke="#1E1E1A" strokeWidth={0.6} />
              <path d="M-11 -24L11 -24L6 -30H-6Z" fill="#56564F" stroke="#1E1E1A" strokeWidth={0.6} />
              <path d="M-6 -30Q0 -34 6 -30Q2 -35 0 -36Q-2 -35 -6 -30Z" fill="#5A5A54" stroke="#1E1E1A" strokeWidth={0.6} />
              <path d="M0 -36C-3 -38 -2 -42 0 -44C2 -42 3 -38 0 -36Z" fill="#5E5E58" stroke="#1E1E1A" strokeWidth={0.6} />
              <path d="M-8 -2V-11M-10 -12H10" stroke="#8A8A80" strokeWidth={0.5} opacity={0.5} />
              <path d="M-4 -22a5 5 0 0 1 6 -2" fill="none" stroke="#A8ACC0" strokeWidth={0.8} opacity={0.5} />
              {/* As letras sânscritas das cinco esferas (kya, ka, ra, ba, a), de cima para baixo. */}
              {['ㇰ', 'カ', 'ラ', 'バ', 'ア'].map((c, i) => (
                <text key={i} x="0" y={[-39, -30.6, -24.6, -16.4, -4.4][i]} fontSize="3.4" textAnchor="middle" fill="#1E1E1A" fontFamily="serif">{c}</text>
              ))}
            </g>
          )
        })}
        {GRAVES.map(([x, w, h, text]) => (
          <g key={x}>
            <path d={`M${x - w / 2 - 4} 260V254H${x + w / 2 + 4}V260Z`} fill="#4A4A44" stroke="#1E1E1A" strokeWidth={0.5} />
            <path d={`M${x - w / 2} 254V${254 - h}H${x + w / 2}V254Z`} fill="#5E5E58" stroke="#1E1E1A" strokeWidth={0.6} />
            <path d={`M${x - w / 2} ${254 - h}h${w}`} stroke="#A8ACC0" strokeWidth={0.8} opacity={0.5} />
            {[...text].map((c, i) => (
              <text key={i} x={x} y={254 - h + 5.6 + i * ((h - 4) / text.length)} fontSize={Math.min(4.6, (h - 4) / text.length)} textAnchor="middle" fill="#1E1E1A" fontFamily="serif">{c}</text>
            ))}
            {/* Copo de água e ramos de shikimi da oferenda, e o incenso aceso no suporte de pedra. */}
            <path d={`M${x - 3} 260v-3h2.4v3Z`} fill="#8A8A80" />
            {/* O vaso de bambu (takezutsu) com os ramos de shikimi: a ventania o derruba e espalha os ramos (50%). */}
            {!lure && s >= 2 && !dead ? (
              <g>
                <path d={`M${x + 2} 259l8 -2l.6 2l-8 2Z`} fill="#5A6A34" stroke="#2A3418" strokeWidth={0.3} />
                <path d={`M${x + 10} 257q4 -1 7 1M${x + 10} 258q5 1 8 4`} fill="none" stroke="#2A4A2A" strokeWidth={0.8} />
              </g>
            ) : (
              <g>
                <path d={`M${x + 3} 260v-6h2.4v6Z`} fill="#5A6A34" stroke="#2A3418" strokeWidth={0.3} />
                <path d={`M${x + 4} 254q-2 -6 1 -10M${x + 4} 254q3 -5 6 -7`} fill="none" stroke="#2A4A2A" strokeWidth={0.8} />
              </g>
            )}
            <path d={`M${x - w / 2 - 2} 260v-2.4h5v2.4Z`} fill="#3A3A34" />
            <path d={`M${x - w / 2 - 1} 257.6l-.6 -4M${x - w / 2} 257.6v-4.4M${x - w / 2 + 1} 257.6l.6 -4`} stroke="#5A3A2A" strokeWidth={0.4} />
            {incense ? (
              <>
                <circle cx={x - w / 2} cy="253.2" r="0.5" fill="#FF8A40" />
                <path className={dead ? 'nobe-incense calm' : 'nobe-incense'} d={`M${x - w / 2} 253C${x - w / 2 - 2} 248 ${x - w / 2 + 2} 244 ${x - w / 2} 238C${x - w / 2 - 2} 234 ${x - w / 2 + 1} 230 ${x - w / 2} 226`}
                  fill="none" stroke="#B8B8C4" strokeWidth={0.5} opacity={0.5} style={{ '--i': x % 3 } as CSSProperties} />
              </>
            ) : (
              <path d={`M${x - w / 2 - 1} 253.6h2`} stroke="#1A1410" strokeWidth={0.6} />
            )}
          </g>
        ))}
        {/* Jizō de babador vermelho, o protetor das crianças mortas, à beira do cemitério. */}
        <g>
          <path d="M226 262C224 254 224 246 228 242H238C242 246 242 254 240 262Z" fill="#6A6A62" stroke="#1E1E1A" strokeWidth={0.6} />
          <circle cx="233" cy="238" r="5" fill="#6E6E66" stroke="#1E1E1A" strokeWidth={0.6} />
          <path d="M228 242C230 248 236 248 238 242L237 246C234 250 231 250 229 246Z" fill="#B82020" />
          <path d="M231 238.6h1.4M234 238.6h1.4" stroke="#1E1E1A" strokeWidth={0.5} />
          <path d="M229 236a5 5 0 0 1 7 -2" fill="none" stroke="#A8ACC0" strokeWidth={0.6} opacity={0.5} />
          {/* Cata-vento de papel e pedrinhas empilhadas que os pais deixam para a criança no rio dos mortos. */}
          <path d="M222 262V248" stroke="#5A4A3A" strokeWidth={0.5} />
          <g className={windy ? 'nobe-pinwheel' : undefined} style={{ transformOrigin: '222px 248px' }}>
            <path d="M222 248l-3 -3l3 0ZM222 248l3 -3l0 3ZM222 248l3 3l-3 0ZM222 248l-3 3l0 -3Z" fill="#D84A4A" stroke="#8A2020" strokeWidth={0.2} />
          </g>
          <path d="M244 262h5v-2h-5ZM245 260h3v-1.6h-3ZM245.6 258.4h1.8v-1.4h-1.8Z" fill="#5A5A54" stroke="#1E1E1A" strokeWidth={0.3} />
        </g>
        {/* Lanterna de pedra (ishi-dōrō): pé, caixa do fogo, chapéu e a joia no alto. */}
        <g>
          <path d="M202 262h16v-3h-16Z M206 259V242h8V259Z" fill="#5A5A54" stroke="#1E1E1A" strokeWidth={0.5} />
          <path d="M202 242h16v-3h-16Z" fill="#5E5E58" stroke="#1E1E1A" strokeWidth={0.5} />
          <path d="M204 239v-10h12v10Z" fill="#4A4A44" stroke="#1E1E1A" strokeWidth={0.5} />
          <path d="M207 237v-6h6v6Z" fill={stoneLit ? '#FFC060' : '#1A1A16'} />
          <path d="M198 229L210 222L222 229Z" fill="#5E5E58" stroke="#1E1E1A" strokeWidth={0.5} />
          <circle cx="210" cy="220" r="2" fill="#5E5E58" stroke="#1E1E1A" strokeWidth={0.4} />
          {stoneLit && <circle className="nobe-glow" cx="210" cy="234" r="14" fill={def.url('nobe-light')} />}
          {!stoneLit && !dead && <path className="nobe-wisp" d="M210 230q-3 -6 1 -11q3 -5 -1 -10" fill="none" stroke="#8A8A94" strokeWidth={0.8} opacity={0.6} />}
        </g>
        {/* Fogos-fátuos entre os túmulos, que vêm com o kasha e somem quando ele enfraquece. */}
        {(lure || s < 2) && ONIBI.map(([x, y], i) => (
          <g key={x} className="nobe-onibi" style={{ '--i': i } as CSSProperties}>
            <circle cx={x} cy={y} r="7" fill={def.url('nobe-onibi')} />
            <path d={`M${x} ${y + 2}C${x - 3} ${y} ${x - 2} ${y - 4} ${x} ${y - 7}C${x + 2} ${y - 4} ${x + 3} ${y} ${x} ${y + 2}Z`} fill="#C8F0FF" opacity={0.8} />
          </g>
        ))}
      </g>

      {/* Caminho de terra molhada, com o cascalho e as poças que refletem o fogo e a lua. */}
      <path d="M0 252C120 256 240 258 340 258C460 258 580 254 680 250V330H0Z" fill={def.url('nobe-ground')} />
      <g fill="#4A4840" opacity={0.6}>{GRAVEL.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.7" />)}</g>
      {PUDDLES.map(([x, y, r], i) => (
        <g key={i}>
          {/* A água vai se juntando nas poças enquanto a chuva dura. */}
          <ellipse cx={x} cy={y} rx={r * (1 + (lure ? 0 : s) * 0.08)} ry={r * 0.12} fill="#2E3240" opacity={0.8} />
          {/* O brilho das luzes acesas mais perto, partido em faixas na água. */}
          {(i === 1 ? lantern : i === 3 ? eaveLit : stoneLit) && <path d={`M${x - r * 0.3} ${y}h${r * 0.2}M${x - r * 0.05} ${y + 1}h${r * 0.3}M${x - r * 0.2} ${y + 2}h${r * 0.16}`} stroke="#FFC870" strokeWidth={0.8} opacity={0.5} />}
          <ellipse className="nobe-ripple" cx={x} cy={y} rx={r * 0.4} ry={r * 0.05} fill="none" stroke="#8A94B8" strokeWidth={0.4} opacity={rain} style={{ '--i': i } as CSSProperties} />
        </g>
      ))}
      {/* Com o céu aberto, a lua aparece inteira na poça. */}
      {dead && <ellipse cx="114" cy="288" rx="7" ry="1.4" fill="#E8E6DA" opacity={0.7} />}
      <g fill="none" stroke="#2A3A20" strokeWidth={0.7} strokeLinecap="round">
        {TWIGS.map(([x, y, a], i) => (
          <path key={i} d="M-5 0H5M-3 0l-1.4 -1.6M-1 0l-1.4 1.6M1 0l-1.4 -1.6M3 0l-1.4 1.6" transform={`translate(${x} ${y}) rotate(${a})`} />
        ))}
      </g>
      {/* A cerca de bambu entre o cemitério e o caminho. */}
      <g stroke="#6A7A40" strokeLinecap="round">
        {FENCE_POSTS.map((x) => <path key={x} d={`M${x} 264V250`} strokeWidth={1.6} />)}
        <path d="M128 252H232M128 258H232" strokeWidth={1} />
        {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M${138 + k * 8} 263V251`} strokeWidth={0.8} />)}
        <path d="M128 251.6H232" stroke="#A8B870" strokeWidth={0.3} />
      </g>
      <path d={FENCE_POSTS.map((x) => `M${x - 1.4} 251l2.8 2M${x + 1.4} 251l-2.8 2`).join('')} stroke="#141210" strokeWidth={0.5} />
      {STEPPING.map(([x, y, r]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.28} fill="#3E3C36" stroke="#141412" strokeWidth={0.4} />
          <ellipse cx={x - r * 0.2} cy={y - 0.6} rx={r * 0.5} ry={r * 0.1} fill="#8A94B8" opacity={0.25} />
        </g>
      ))}
      {/* A luz das lanternas acesas pousada no chão molhado embaixo delas. */}
      {lantern && <ellipse cx="514" cy="266" rx="22" ry="3" fill="#FFC870" opacity={0.18} />}
      {stoneLit && <ellipse cx="210" cy="264" rx="16" ry="2.4" fill="#FFC870" opacity={0.2} />}
      <FreshGrave water={lure ? 0.1 : PIT_WATER[s]} flood={!lure && s >= 3} torn={split && !dead} calm={dead} />
      {SUSUKI.map(([x, y, k]) => <Susuki key={x} x={x} y={y} k={k} calm={dead} />)}
      <g fill="none" stroke="#B8C4DC" strokeWidth={0.4} strokeLinecap="round">
        {SPLASHES.slice(0, splashes).map(([x, y], i) => (
          <path key={i} className="nobe-drop" d={`M${x - 2.4} ${y}l-1.4 -2M${x} ${y - 0.4}v-2.6M${x + 2.4} ${y}l1.4 -2`} style={{ '--i': i } as CSSProperties} />
        ))}
      </g>
      <Censer calm={dead} smoke={incense} />
      <Basin overflow={!lure && s >= 2 && !dead} />
      {/* Onde o raio caiu no caixão, o chão ficou queimado em estrela, com o cascalho preto. */}
      {!lure && (
        <g>
          <path d="M616 262l-14 -2l12 4l-16 4l18 -2l-8 8l12 -6l4 6l2 -6l10 4l-8 -6l14 -2l-14 -2l6 -6l-10 4Z" fill="#0A0806" opacity={0.7} />
          {!dead && <circle className="nobe-glow" cx="616" cy="264" r="2" fill="#FF8A3A" />}
        </g>
      )}
      {/* Cacos das telhas arrancadas, espatifados no caminho. */}
      {!lure && s >= 1 && SHARDS.map(([x, y, a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
          <path d="M-4 0Q0 -3 4 0L3 1.4Q0 -1 -3 1.4Z" fill="#2A2C34" stroke="#0A0A0E" strokeWidth={0.3} />
          <path d="M5 1l2 -1l1 1.6Z" fill="#2A2C34" />
        </g>
      ))}
      {/* As pegadas na lama de quem fugiu do cortejo, a cada faixa mais. */}
      {!lure && STEPS_AWAY.filter(([, , from]) => s >= from).map(([x, y], i) => (
        <path key={i} d={`M${x} ${y}c2 -1 5 -1 6 0c-1 1 -4 1.4 -6 0Z`} fill="#100E0A" opacity={0.7} />
      ))}

      {/* Rokujizō da entrada, na pedra comprida, no primeiro plano à esquerda. */}
      <g>
        <path d="M4 290H124V284H4Z" fill="#4A4A44" stroke="#1E1E1A" strokeWidth={0.5} />
        <path d="M4 284.6H124" stroke="#8A8A80" strokeWidth={0.4} opacity={0.5} />
        {ROKUJIZO.map((x, i) => <Jizo key={x} x={x} staff={i % 2 === 0} bare={!lure && s >= 2 && i === 2} />)}
      </g>

      {/* Caídos, o estandarte e o pálio ficam fora do grupo do evento, que remonta a cada golpe e repetiria a queda. */}
      {!banner && <Dropped fall={born < 1} base={[452, 242]} turn={-95} shift={[18, 26]} upright={<Banner held whip={false} />} fallen={<Banner held={false} whip={false} />} />}
      {!lure && <Dropped fall={born < 0} base={[662, 236]} turn={-70} shift={[-16, 30]} upright={<Canopy fallen={false} />} fallen={<Canopy fallen />} />}
      {/* Os dois grupos do evento são irmãos: cada um com a sua chave, ou o React deixa cópias velhas no lugar. */}
      <g key={`march${event?.id}`} ref={steadyLoops} className={kind}>
        {/* O cortejo: o estandarte e o monge na frente, o homem da lanterna, o herdeiro com o ihai, os carregadores e o do
            pálio, que fogem a cada faixa. */}
        <g className="nobe-procession">
          <Acolyte there={lure} beat={lure} />
          {banner && <Walker x={462} robe="#DCD8CC"><Banner held whip={!lure} /></Walker>}
          <Walker x={492} robe="#18161A" shaved>
            {/* Kesa de retalhos atravessado do ombro esquerdo e a argola (kan) no peito; na derrota ele o jogou sobre o kasha. */}
            {!dead && (
              <g>
                <path d="M495 230L499 232L484 258L480 256Z" fill="#6E4A22" stroke="#2A1A08" strokeWidth={0.5} />
                <path d="M492 236l4 2M489 242l4 2M486 248l4 2M483 254l4 2" stroke="#A88A50" strokeWidth={0.5} />
                <circle cx="489" cy="240" r="1.6" fill="none" stroke="#D8C8A0" strokeWidth={0.7} />
              </g>
            )}
            {/* Hossu: o espanador de crina branca do monge zen, que ele brande no inkō, o rito que guia o morto. */}
            {!dead && (
              <g>
                <path d="M497 240L503 224" stroke="#3A2414" strokeWidth={1} strokeLinecap="round" />
                <g className={windy ? 'nobe-hossu' : undefined} style={{ transformOrigin: '503px 224px' }}>
                  <path d="M503 224C509 230 510 242 506 252M503 224C507 232 507 242 504 250M503 224C505 232 504 242 502 250" fill="none" stroke="#E8E4D8" strokeWidth={0.6} strokeLinecap="round" />
                </g>
              </g>
            )}
            {dead ? (
              <g>
                <path d="M486 232L480 240L484 242Z" fill="#18161A" />
                <path d="M478 236l3 -6l2 7Z" fill="#C89A78" stroke="#5A3A28" strokeWidth={0.4} />
                <path d="M480 242a3 3 0 1 0 .1 0" fill="none" stroke="#5A2A18" strokeWidth={1.2} strokeDasharray="0.8 0.6" />
              </g>
            ) : (
              <g className="nobe-arm" style={{ transformOrigin: '488px 232px' }}>
                <path d="M488 232L478 244L482 247L492 236Z" fill="#18161A" />
                <circle cx="478" cy="245" r="2" fill="#C89A78" />
                <path d="M478 247a4 6 0 1 0 .1 0" fill="none" stroke="#5A2A18" strokeWidth={1.2} strokeDasharray="0.9 0.6" />
                <path d="M478 253l-1 4M478 253l1.4 3.6" stroke="#B83020" strokeWidth={0.6} />
              </g>
            )}
            {/* O sutra que ele recita, saindo em fiapos. */}
            {!lure && !dead && <path className="nobe-chant" d="M484 220q-4 -2 -6 -6M484 222q-6 0 -9 -3" fill="none" stroke="#E8E0C8" strokeWidth={0.5} strokeLinecap="round" />}
          </Walker>
          {lantern && (
            <Walker x={534} robe="#DCD8CC">
              <path d="M530 236L512 204" stroke="#3A2A18" strokeWidth={1.2} />
              <circle cx="530" cy="236" r="1.8" fill="#C89A78" />
              <g className="nobe-sway" style={{ transformOrigin: '512px 204px' }}>
                <path d="M512 204V208" stroke="#2A2018" strokeWidth={0.6} />
                <path d="M508 208H516V210H508Z M508 222H516V224H508Z" fill="#1A1410" />
                <path d="M507 210C506 214 506 218 507 222H517C518 218 518 214 517 210Z" fill="#F4EEDC" stroke="#8A8270" strokeWidth={0.4} />
                <path d="M506.6 213H517.4M506.4 216H517.6M506.6 219H517.4" stroke="#B8B0A0" strokeWidth={0.3} />
                <circle cx="512" cy="216" r="2.2" fill="none" stroke="#2A2018" strokeWidth={0.5} />
                <circle className="nobe-glow" cx="512" cy="216" r="14" fill={def.url('nobe-light')} />
              </g>
            </Walker>
          )}
          {/* Sem o homem, a lanterna caída no chão pega fogo e queima o papel. */}
          {!lure && !lantern && (
            <g transform="translate(520 262) rotate(80)">
              <path d="M-5 -6H5V6H-5Z" fill="#3A3026" stroke="#1A1410" strokeWidth={0.5} />
              {!dead && <path className="nobe-lick" d="M0 -6C-4 -10 -3 -16 0 -20C1 -15 4 -13 2 -8Z" fill={def.url('nobe-fire')} style={{ '--i': 2 } as CSSProperties} />}
            </g>
          )}
          {/* O herdeiro, de amigasa e kamishimo branco, com o ihai do morto ("novo morto em quietude", no zen): de pé na
              isca, ajoelhado agarrado a ele no ataque, e de volta na derrota, de mãos juntas com o ihai no chão. */}
          {heir ? (
            <Walker x={556} robe="#E4E0D4" hat vest crouch={!lure}>
              {lure ? (
                <g>
                  <path d="M542 240h5v-14h-5Z" fill="#141010" stroke="#B89A40" strokeWidth={0.4} />
                  <path d="M541.4 226h6.2l-1 -2h-4.2Z" fill="#141010" stroke="#B89A40" strokeWidth={0.3} />
                  <path d="M541 240h7v2h-7Z" fill="#2A2018" />
                  {[...'新圓寂'].map((c, i) => <text key={i} x="544.5" y={230 + i * 3.4} fontSize="2.8" textAnchor="middle" fill="#D8B850" fontFamily="serif">{c}</text>)}
                  <circle cx="546" cy="236" r="1.6" fill="#C89A78" />
                </g>
              ) : dead ? (
                <g>
                  <path d="M538 264h5v-12h-5Z" fill="#141010" stroke="#B89A40" strokeWidth={0.4} />
                  <path d="M537 266h7v-2h-7Z" fill="#2A2018" />
                  <path d="M546 246l-3 -4l3 1l1 3Z" fill="#C89A78" stroke="#5A3A28" strokeWidth={0.3} />
                </g>
              ) : (
                <g>
                  <path d="M542 258h5v-12h-5Z" fill="#141010" stroke="#B89A40" strokeWidth={0.4} />
                  <circle cx="547" cy="254" r="1.6" fill="#C89A78" />
                </g>
              )}
            </Walker>
          ) : (
            <g transform="translate(548 266) rotate(-80)">
              <path d="M0 0h5v-12h-5Z" fill="#141010" stroke="#B89A40" strokeWidth={0.4} />
            </g>
          )}
          {carriers > 0 && <Walker x={578} robe="#DCD8CC" crouch={!lure}>{lure && <circle cx="582" cy="234" r="1.8" fill="#C89A78" />}</Walker>}
          {carriers > 1 && <Walker x={644} robe="#DCD8CC" crouch={!lure}>{lure && <circle cx="640" cy="234" r="1.8" fill="#C89A78" />}</Walker>}
          {lure && <Walker x={670} robe="#DCD8CC"><circle cx="662" cy="236" r="1.8" fill="#C89A78" /></Walker>}
          <path d={lure ? TSUNA : TSUNA_FALLEN} fill="none" stroke="#F0ECE0" strokeWidth={1.4} strokeLinecap="round" />
          {lure && <Canopy fallen={false} />}
          {/* O bangasa de papel oleado de um dos carregadores, largado na fuga e virado pelo vento, de varetas à mostra. */}
          {!lure && (
            <g className={dead ? undefined : 'nobe-rattle'} style={{ '--i': 2, transformOrigin: '664px 282px' } as CSSProperties}>
              <path d="M650 282C652 272 676 272 678 282Z" fill="#C8A060" stroke="#5A4020" strokeWidth={0.4} />
              <path d="M664 274V282M657 275l3 7M671 275l-3 7M653 279l6 3M675 279l-6 3" stroke="#6A4A20" strokeWidth={0.4} />
              <path d="M664 282l10 8" stroke="#8A6A3A" strokeWidth={0.8} strokeLinecap="round" />
              <path d="M650 282C656 284 672 284 678 282" fill="none" stroke="#2A1A0A" strokeWidth={0.8} />
              <text x="664" y="280" fontSize="3.4" textAnchor="middle" fill="#2A1A0A" fontFamily="serif">寺</text>
            </g>
          )}
          {/* Vara do caixão: no ombro na isca, largada no chão depois. */}
          <path d={lure ? 'M566 236H652' : 'M560 264L668 262'} stroke="#5A4228" strokeWidth={2} strokeLinecap="round" />
          <path d={lure ? 'M566 235.4H652' : 'M560 263.4L668 261.4'} stroke="#9A7A50" strokeWidth={0.6} opacity={0.6} />
          {!lure && COINS.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <ellipse rx="2.4" ry="1" fill="#8A7A4A" stroke="#3A3018" strokeWidth={0.3} />
              <path d="M-0.5 -0.25h1v0.5h-1Z" fill="#141008" />
            </g>
          ))}
          {!lure && SANDALS.filter(([, , , from]) => s >= from).map(([x, y, a]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(1 .5)`}>
              <path d="M-5 -2h10v4h-10Z" fill="#C8B078" stroke="#6A5A38" strokeWidth={0.4} />
              <path d="M-3 -2L0 0L-3 2M0 0h4" fill="none" stroke="#3A2A20" strokeWidth={0.6} />
            </g>
          ))}
        </g>

      </g>

      {/* O caixão: no ar, preso à nuvem por um fio de fumaça e lambido pelo fogo, descendo a cada faixa (fora do grupo
          do evento, que remonta a cada golpe e cortaria a descida). */}
      <g className="nobe-coffin" style={{ translate: `0 ${lift}px` }}>
        <g key={event?.id} ref={steadyLoops} className={kind}>
          <g className={lure || dead ? undefined : 'nobe-hang'}>
            <g className="nobe-yank">
              {!lure && !dead && <path className="nobe-tether" d="M616 194C610 170 624 150 612 120C606 104 590 96 584 86" fill="none" stroke="#0E0E16" strokeWidth={5} strokeLinecap="round" opacity={0.75} />}
              <Coffin open={!lure && !dead} fire={!lure && !dead} censored={censored} />
              {!lure && <path d={TSUNA_TORN} fill="none" stroke="#F0ECE0" strokeWidth={1.4} strokeLinecap="round" />}
            </g>
          </g>
          {(lure || reveal) && <OldCat leap={reveal} />}
        </g>
      </g>
      {/* As moedas que caem do caixão aberto quando ele sobe. */}
      {reveal && COINS.map(([x], i) => (
        <circle key={i} className="nobe-coin" cx={x} cy="200" r="1.8" fill="#8A7A4A" stroke="#3A3018" strokeWidth={0.3} style={{ '--i': i } as CSSProperties} />
      ))}

      <g key={`rite${event?.id}`} ref={steadyLoops} className={kind}>

        {/* Golpe: o "katsu!" do monge sai numa onda em direção ao kasha; no outro, as sílabas do mantra em luz. */}
        <g className="nobe-katsu">
          <text x="470" y="226" fontSize="14" fontFamily="serif" fill="#FFF0C0" stroke="#5A3A10" strokeWidth={0.5} textAnchor="middle">喝</text>
        </g>
        {[0, 1, 2].map((i) => (
          <circle key={i} className="nobe-wave" cx="484" cy="222" r={8 + i * 6} fill="none" stroke="#FFE8B0" strokeWidth={1.4 - i * 0.3} style={{ '--i': i } as CSSProperties} />
        ))}
        <g className="nobe-mantra">
          {MANTRA.map((c, i) => (
            <text key={i} x="478" y={214 + (i % 3) * 6} fontSize="7" fontFamily="serif" fill="#FFF4D0" stroke="#C88A20" strokeWidth={0.3} textAnchor="middle" style={{ '--i': i } as CSSProperties}>{c}</text>
          ))}
        </g>
        {/* Ataque: o raio que cai da nuvem no caixão, e o clarão. */}
        <rect className="nobe-flash" width={W} height="330" fill="#E8E4FF" />
        <g className="nobe-bolt" transform={`translate(0 ${lift})`}>
          <path d={STRIKE} fill="none" stroke="#B8B0FF" strokeWidth={6} opacity={0.5} filter={def.url('nobe-blur')} />
          <path d={STRIKE} fill="none" stroke="#F6F4FF" strokeWidth={1.6} strokeLinejoin="round" />
        </g>
      </g>

      {/* Ao sair da isca: o raio que cai no caixão com o clarão. */}
      {reveal && (
        <g>
          <rect className="nobe-reveal-flash" width={W} height="330" fill="#E8E4FF" />
          <path className="nobe-reveal-bolt" d={`${STRIKE}L590 198`} fill="none" stroke="#F6F4FF" strokeWidth={2} strokeLinejoin="round" />
        </g>
      )}

      {/* Chuva oblíqua da tempestade em duas camadas, a de perto mais rápida, que para na derrota. */}
      {rain > 0 && (
        <g opacity={rain}>
          <rect className="nobe-rain" x="-60" y="-60" width="800" height="450" fill={def.url('nobe-rain')} />
          <rect className="nobe-rain-near" x="-140" y="-120" width="900" height="570" fill={def.url('nobe-rain-near')} />
        </g>
      )}
      {/* Folhas e pedaços de papel que o vento leva enquanto a tempestade dura. */}
      {windy && !dead && LEAVES.slice(0, lure ? 3 : 6 - s * 2).map(([x, y], i) => (
        <path key={i} className="nobe-leaf" d={i % 2 ? 'M0 0l4 -1l1 3l-4 1Z' : 'M0 0C2 -2 5 -2 6 0C5 2 2 2 0 0Z'} fill={i % 2 ? '#E8E4D8' : '#3A4A2A'} transform={`translate(${x} ${y})`} style={{ '--i': i } as CSSProperties} />
      ))}
      {/* Na derrota a névoa baixa no caminho, à luz da lua. */}
      {dead && (
        <g fill="#C8CCE0" filter={def.url('nobe-blur')}>
          <ellipse className="nobe-mist" cx="200" cy="268" rx="180" ry="6" opacity={0.12} style={{ '--i': 0 } as CSSProperties} />
          <ellipse className="nobe-mist" cx="520" cy="276" rx="200" ry="7" opacity={0.1} style={{ '--i': 1 } as CSSProperties} />
        </g>
      )}
      {LILIES.map(([x, y, k], i) => <Lily key={i} x={x} y={y} k={k} bare={!lure && s >= 2 && i % 2 === 0} />)}
      {/* Pétalas de higanbana arrancadas pelo vento (a partir de 50%). */}
      {!lure && s >= 2 && !dead && [0, 1, 2, 3, 4].map((i) => (
        <path key={i} className="nobe-petal" d="M0 0C3 -2 7 -1 9 2C6 1 3 1 0 0Z" fill="#C2181A" transform={`translate(${30 + i * 140} ${290 - (i % 2) * 20})`} style={{ '--i': i } as CSSProperties} />
      ))}
    </g>
  )
}
