import type { CSSProperties } from 'react'
import { noise, num, samples, steadyLoops } from '../battle/art'
import type { DragonEvent } from '../monsters/Dragon'

// Cenário do Nue (lenda em lore.ts): o pátio do palácio imperial numa noite de nuvens. Ao fundo, as colinas de
// Higashiyama com um pagode e os pinheiros do muro; o salão erguido sobre pilotis, de telhado de casca de hinoki
// (hiwadabuki) em irimoya, varanda com balaustrada, escada central, persianas de bambu (sudare) acesas por dentro e
// lanternas de bronze nos beirais; os corredores cobertos dos lados; a cerejeira e a tangerineira do pátio (sakon no
// sakura e ukon no tachibana), com pétalas ao vento; as fogueiras de vigia soltando faíscas, a névoa rente ao chão e a
// areia branca rastelada sob o luar.
//
// Atrás da sudare do meio, o imperador doente, com uma dama ajoelhada ao lado; nos pilares, os ofuda tremem no ataque
// e queimam; o sino de um templo nas colinas marca a hora do boi. Na isca o Nue ainda não chegou: só a nuvem negra,
// com a forma dele nos relâmpagos e os olhos, o canto e um fio de fumaça descendo sobre o telhado; quando ele desce, a
// nuvem se desfaz. A cada faixa o jardim murcha, as lamparinas enfraquecem e mais ofuda queimam; com o Nue morto, o
// imperador se ergue e o quarto volta a se acender.
const W = 680
const MOON: [number, number] = [560, 58]
const HILLS_FAR = 'M0 178C60 150 110 158 160 140C210 124 260 146 320 138C380 130 430 150 490 132C540 118 600 126 680 142V250H0Z'
const HILLS_NEAR = 'M0 200C50 186 100 192 150 180C210 168 250 186 300 182C360 178 420 192 480 180C540 170 600 176 680 186V250H0Z'
// Nuvem negra: rolos (x, y, r) de trás para a frente, os de baixo cobrindo os de cima, sobre um bojo
// borrado que dá corpo; cada um sombreado pela lua, à direita, com a borda esfiapada e a base se desfazendo.
const CLOUD = [[456, 52, 21], [480, 47, 19], [434, 60, 18], [503, 54, 17], [412, 68, 14], [524, 61, 15], [544, 68, 12],
  [394, 75, 10], [563, 74, 10], [580, 80, 7], [424, 78, 14], [452, 74, 18], [486, 72, 19], [518, 76, 15], [548, 80, 11]]
// Farrapos pendurados sob a base da nuvem.
const SCUD = 'M404 86C410 92 420 90 430 94C440 98 452 92 462 96M478 86C490 92 500 89 512 94C522 98 534 92 546 95'
// Fiapos de nuvem passando pela lua.
// Na cura, a lua cheia já se põe no oeste, atrás do salão: desce até as colinas, à direita do telhado.
const SETTING = 'translate(-60 68)'
const STREAKS = 'M496 72C520 64 560 70 600 62C616 60 628 64 640 62M512 82C540 78 572 84 612 76M470 90C496 86 520 92 552 86'
// Pinheiros atrás do muro: x, altura e largura.
const PINES = [[60, 46, 26], [104, 36, 22], [150, 52, 30], [530, 44, 26], [578, 54, 30], [640, 40, 24]]
// Os três andares de cada pinheiro: x, y da base do andar, meia largura e a altura da árvore.
const PINE_TIERS = PINES.flatMap(([x, h, w]) => [0.45, 0.7, 0.92].map((f, i) => [x, 236 - h * f, (w / 2) * (1 - i * 0.25), h]))

// Salão: pilares (oito vãos), beiral com a curva (sori) subindo nas pontas, telhado em quatro águas com a empena em
// cima e a cumeeira de pontas erguidas.
const PILLARS = Array.from({ length: 9 }, (_, k) => 200 + k * 35)
const EAVE = 'M146 166Q160 176 200 174H480Q520 176 534 166L540 172Q524 184 480 182H200Q156 184 140 172Z'
const ROOF = 'M150 168Q200 160 220 134H460Q480 160 530 168Q500 176 480 176H200Q180 176 150 168Z'
const GABLE = 'M246 136L272 110H408L434 136Z'
const RIDGE = 'M236 112Q250 106 262 108H418Q430 106 444 112L446 106Q432 100 418 104H262Q248 100 234 106Z'
// Cursos da casca na água de baixo, cada vez mais curvos para o beiral, onde sobem nas pontas (sori); o contorno da
// água os corta. Na água de cima, retos.
const BARK = Array.from({ length: 8 }, (_, k) => {
  const [y, t] = [139 + k * 4.4, k / 7]
  return `M140 ${num(y - 4 * t)}Q340 ${num(y + 3 * t)} 540 ${num(y - 4 * t)}`
}).join('')
const UPPER_BARK = [113, 118, 124, 130].map((y) => `M${246 + 136 - y} ${y}H${434 - 136 + y}`).join('')
const shift = (d: string, dy: number) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => `${x} ${num(Number(y) + dy)}`)
// Borda grossa da cobertura de casca (koba), em camadas que seguem o beiral.
const KOBA = [2.6, 5.2].map((dy) => shift('M146 166Q160 176 200 174H480Q520 176 534 166', dy)).join('')
// Mísulas (masugumi) no alto de cada pilar, sob o beiral.
const BRACKETS = (x: number) => `M${x - 5} 182h10v2.4h-10Z M${x - 3} 184.4h6v2h-6Z`
// Corda sagrada em catenárias de pilar a pilar, logo abaixo da viga.
const ROPE = PILLARS.slice(0, -1).map((x) => `M${x} 180Q${x + 17.5} 186 ${x + 35} 180`).join('')
// Borda das colinas, que pega o luar.
const crest = (d: string) => d.slice(0, d.indexOf('V'))
const STAIRS = 'M306 222H374L386 248H294Z'
const STEPS = [226, 230, 234, 238, 242, 246].map((y) => {
  const t = (y - 222) / 26
  return `M${num(306 - 12 * t)} ${y}H${num(374 + 12 * t)}`
}).join('')

// Cerejeira (sakon no sakura) e tangerineira (ukon no tachibana).
const SAKURA_BRANCHES = 'M70 286C68 262 74 240 66 216M68 236C56 226 46 214 38 198M68 222C80 212 92 204 104 188M66 216C64 200 70 186 66 170M40 202C32 196 26 190 22 180M100 192C110 186 116 178 120 168'
const BLOSSOMS = Array.from({ length: 110 }, (_, k) => {
  const [cx, cy] = [[40, 192], [66, 168], [104, 182], [24, 178], [120, 166], [84, 204]][k % 6]
  return [cx + (noise(k + 500) - 0.5) * 38, cy + (noise(k + 520) - 0.5) * 26, 2.2 + noise(k + 540) * 2.6, k % 3]
})
// Flor de cerejeira: cinco pétalas redondas em volta do miolo, girada em rot graus.
const flower = (cx: number, cy: number, r: number, rot: number) => [0, 72, 144, 216, 288].map((a) => {
  const t = ((a + rot) * Math.PI) / 180
  const [x, y, p] = [cx + Math.cos(t) * r * 0.55, cy + Math.sin(t) * r * 0.55, r * 0.5]
  return `M${num(x - p)} ${num(y)}a${num(p)} ${num(p)} 0 1 0 ${num(2 * p)} 0a${num(p)} ${num(p)} 0 1 0 ${num(-2 * p)} 0`
}).join('')
// Cachos de flor, massas difusas atrás das flores soltas.
const CLUSTERS = [[40, 192, 22], [66, 168, 20], [104, 182, 22], [24, 178, 14], [120, 166, 14], [84, 204, 18]]
// Cor das flores por faixa de murcha (0 a 3): do rosa ao castanho de pétala morta.
const BLOSSOM_TONES = [['#E9C4CC', '#F4D8DE', '#D8A8B4'], ['#D8B4BA', '#E4C4C8', '#C49AA2'], ['#B8948E', '#C4A49C', '#A07E78'], ['#7E625C', '#8C706A', '#6A524C']]
const LEAF_TONES = [['#3E5E40', '#2C4630', '#1F3324'], ['#4E5E38', '#36462A', '#26331E'], ['#6A6234', '#4E4A28', '#33301C'], ['#6E5630', '#4E3E24', '#2E2618']]
// Quanto de flores e folhas ainda resta, e quantos frutos já caíram, em cada faixa de murcha.
const LEFT = [1, 0.7, 0.45, 0.25]
const DROPPED = [0, 3, 6, 9]
const CROWN = [[626, 196, 34, 28], [604, 214, 22, 18], [650, 212, 22, 18], [620, 176, 20, 14]]
const LEAVES = Array.from({ length: 90 }, (_, k) => [594 + noise(k + 580) * 66, 168 + noise(k + 590) * 62, 3 + noise(k + 595) * 2.4, noise(k + 597) * 180])
const FRUITS = Array.from({ length: 13 }, (_, k) => [598 + noise(k + 600) * 56, 178 + noise(k + 620) * 48])
// Pétalas que o vento solta da cerejeira e leva pelo pátio, e as que já caíram na areia.
const PETALS = Array.from({ length: 12 }, (_, k) => [num(30 + noise(k + 640) * 90), num(160 + noise(k + 660) * 50)])
const FALLEN = Array.from({ length: 44 }, (_, k) => [20 + noise(k + 680) * 150, 288 + noise(k + 690) * 30, noise(k + 700) * 180])
const ROTTEN = Array.from({ length: 9 }, (_, k) => [596 + noise(k + 710) * 70, 286 + noise(k + 720) * 14])

// Ofuda colados nos pilares, na ordem em que vão queimando; e o sino do templo, ao pé do pagode.
const BURN_ORDER = [0, 8, 4, 2, 6, 1, 7, 3, 5]
const BELL: [number, number] = [590, 138]

// Areia branca: sulcos do rastelo, mais juntos ao fundo (perspectiva), e grãos soltos.
const RAKES = [252, 256, 261, 267, 274, 282, 291, 301, 312, 324]
const GRAINS = Array.from({ length: 90 }, (_, k) => [num(noise(k + 760) * W), num(250 + noise(k + 780) * 80)])
const MIST = [[90, 252, 120], [300, 256, 150], [520, 250, 130], [660, 258, 90]]

// Céu: nuvens finas que atravessam devagar (x, y, comprimento, espessura) e a estrela cadente que risca o alto.
const DRIFT = [[120, 40, 90, 5], [300, 22, 120, 4], [40, 96, 70, 4], [250, 110, 100, 5]]
const METEOR = 'M150 30L196 52'
// Copas na crista da colina de trás, só onde o salão não a cobre (x, y da crista); e as lamparinas dos templos nas
// encostas, cada uma tremulando no seu tempo.
const FAR_TREES = [[14, 174], [30, 168], [43, 163], [60, 159], [84, 155], [104, 153], [122, 150], [140, 146], [530, 125], [548, 124],
  [622, 131], [640, 134], [660, 138], [676, 141]]
const TEMPLE_LIGHTS = [[36, 182], [96, 170], [128, 176], [612, 150], [650, 160]]
// Ondulação das copas: um semicírculo por árvore, de raio variado, e um menor encostado à direita; o luar no quarto
// de cima à direita da copa maior.
const TREE_R = FAR_TREES.map((_, k) => Number(num(4 + noise(k + 800) * 3)))
const TREE_TOPS = FAR_TREES.map(([x, y], k) => `M${num(x - TREE_R[k])} ${y + 2}a${TREE_R[k]} ${TREE_R[k]} 0 0 1 ${num(2 * TREE_R[k])} 0Z` +
  `M${num(x + TREE_R[k] * 0.3)} ${y + 2}a${num(TREE_R[k] * 0.7)} ${num(TREE_R[k] * 0.7)} 0 0 1 ${num(TREE_R[k] * 1.4)} 0Z`).join('')
const TREE_RIMS = FAR_TREES.map(([x, y], k) => `M${x} ${num(y + 2 - TREE_R[k])}a${TREE_R[k]} ${TREE_R[k]} 0 0 1 ${TREE_R[k]} ${TREE_R[k]}`).join('')

// Corredores cobertos (watadono): pilares, o piso de tábuas sobre estacas e a balaustrada na frente; as sudare
// meio enroladas no alto de cada vão.
const CORRIDOR_POSTS = [6, 40, 74, 108, 142, 172, 508, 538, 572, 606, 640, 674]
const CORRIDOR_BAYS = [[8, 30], [42, 30], [76, 30], [110, 30], [144, 26], [510, 26], [540, 30], [574, 30], [608, 30], [642, 30]]
const CORRIDOR_BARK = [1.6, 3.4, 5.2].map((dy) => shift('M0 204Q90 198 176 206', dy) + shift('M504 206Q590 198 680 204', dy)).join('')
const BALUSTERS = [...samples(30).map((u) => num(2 + u * 168)), ...samples(30).map((u) => num(510 + u * 168))]

// Os dois bambus do jardim leste do salão, cada um no seu cercado baixo de treliça, desenhados na origem: o kawatake
// à esquerda e o kuretake à direita. As cores amarelam a cada faixa (colmo, sombra, folha nova).
const BAMBOO_TONES = [['#5E7A3E', '#3E5A2C', '#8AA05A'], ['#6E7A3C', '#4E5A2A', '#98A05A'], ['#8A7E3E', '#6A5E2C', '#A89A5A'], ['#8A6E3A', '#6A5230', '#A08458']]
const FENCE = 'M-15 258V249M15 258V249M0 258V250M-15 251H15M-15 255H15' + [-15, -10, -5, 0, 5, 10].map((dx) => `M${dx} 258l5 -7M${dx + 5} 258l-5 -7`).join('')
// Colmos (x na base, altura, quanto a ponta pende), com os nós a cada 7 px.
const STALKS = [[-9, 44, -4], [-4.5, 54, -1.6], [0, 50, 0.6], [4.5, 56, 2], [9, 42, 4.4]].map(([x, h, lean]) => ({
  d: `M${x} 258Q${x} ${258 - h / 2} ${x + lean} ${258 - h}`,
  nodes: Array.from({ length: Math.floor(h / 7) }, (_, k) => `M${num(x + (lean * (k + 1) * 7) / h - 1)} ${258 - (k + 1) * 7}h2`).join(''),
}))
// Folhas em lança (x, y a partir do topo da touceira, ângulo), metade caindo para cada lado.
const BAMBOO_LEAVES = Array.from({ length: 44 }, (_, k) => [(noise(k + 820) - 0.5) * 30, noise(k + 840) * 30, (noise(k + 860) - 0.5) * 130 + (noise(k + 880) > 0.5 ? 0 : 180)])

// Remates de bronze (giboshi) em forma de botão de lótus nos cantos da balaustrada e ao pé do corrimão da escada.
const GIBOSHI = [[178, 212], [502, 212], [306, 212], [374, 212], [294, 240], [386, 240]]

// Flechas erradas cravadas na areia (x, y, inclinação), mais a cada faixa de luta.
const STUCK = [[40, 300, -20], [610, 318, 14], [168, 314, -8], [512, 308, 18], [96, 322, 12], [652, 304, -14]]
// Cinzas dos ofuda queimados, que o vento leva para cima e para a esquerda (x, y, deriva).
const ASH = Array.from({ length: 12 }, (_, k) => [num(204 + noise(k + 900) * 276), num(192 + noise(k + 920) * 10), num(-10 - noise(k + 940) * 30)])
// O riacho do palácio (mikawamizu), que corria rente ao Seiryōden pela borda do jardim, ao pé da base de pedra e passando
// sob os corredores: o leito, a margem de trás na sombra, a borda da frente pegando o luar, as marolas (x, y, largura)
// e as pétalas que a água leva (y).
const BROOK_TOP = 'M0 251.2C200 250.6 480 251.6 680 251'
const BROOK_LIP = 'M0 256C200 255.4 480 256.6 680 255.8'
const BROOK = `${BROOK_TOP}V255.8C480 256.6 200 255.4 0 256Z`
const RIPPLES = Array.from({ length: 14 }, (_, k) => [num(20 + k * 47 + noise(k + 1000) * 20), num(252.2 + noise(k + 1010) * 2.6), num(4 + noise(k + 1020) * 6)])
const BROOK_PETALS = [252.6, 254, 253.2, 254.6, 252.8, 254.2]
// Seixos da margem da frente, fora da laje da escada (x, y, raio).
const PEBBLES = Array.from({ length: 22 }, (_, k) => [10 + k * 31 + noise(k + 1040) * 16, 256.2 + noise(k + 1050), 1 + noise(k + 1060) * 1.2]).filter(([x]) => x < 318 || x > 362)
// Ofuda que o vento da luta arrancou dos pilares e largou na areia (x, y, giro), a partir de 50%.
const BLOWN = [[188, 292, 24], [472, 300, -38], [404, 314, 70]]
// Gansos em fila diagonal subindo para a direita, para passar diante da lua.
const GEESE = [[506, 72], [514, 68], [522, 64.4], [530, 61], [538, 58]]
// Areia revolvida pela luta (x, y, raio), no caminho do Nue.
const SCUFFS = Array.from({ length: 15 }, (_, k) => [190 + noise(k + 960) * 300, 270 + noise(k + 980) * 50, 5 + noise(k + 990) * 6])
// Aves da manhã quando o imperador sara: um bando em V passando ao longe.
const DAWN_BIRDS = [[0, 0], [-6, 3], [-12, 6], [-6, -3], [-12, -6]]

// Fogueira de vigia (kagaribi): cesto de ferro no tripé com lenha, chama em três camadas, faíscas subindo e o halo
// que tremula, com o reflexo dele na areia.
const Fire = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 250)`}>
    <ellipse cy="35" rx="40" ry="6" fill="url(#seiryoden-glow)" className="seiryoden-glow" />
    <circle cy="-14" r="38" fill="url(#seiryoden-glow)" className="seiryoden-glow" />
    {/* Tripé: a perna de trás, mais fina e no escuro, e as duas da frente cruzadas no anel, com os pés abertos. */}
    <path d="M1 6L3 32" stroke="#0E0A08" strokeWidth={1.2} />
    <path d="M-5 5L8 34M5 5L-8 34" fill="none" stroke="#1A1410" strokeWidth={1.6} strokeLinecap="round" />
    <path d="M-10 34h4M6 34h4" stroke="#1A1410" strokeWidth={1.4} strokeLinecap="round" />
    {/* Lenha de reserva empilhada ao pé do tripé, com os topos dos toros e a luz do fogo por cima. */}
    <path d="M12 34l14 -1M13 31l13 0M15 28l9 1" stroke="#3A2618" strokeWidth={2.6} strokeLinecap="round" />
    <path d="M12 33l14 -1M13 30l13 0M15 27l9 1" stroke="#B0602A" strokeWidth={0.4} opacity={0.6} />
    <path d="M26 33a1.3 1.3 0 1 0 .1 0M26 30a1.3 1.3 0 1 0 .1 0M24 28.4a1.2 1.2 0 1 0 .1 0" fill="#8A6A44" stroke="#2A1A10" strokeWidth={0.3} />
    <ellipse cy="14" rx="2.6" ry="1.2" fill="none" stroke="#3A2A1E" strokeWidth={0.9} />
    <path d="M-5 5L-1 13M5 5L1 13" stroke="#B0602A" strokeWidth={0.5} opacity={0.6} />
    {/* Cesto de ferro aberto, com a brasa da lenha acesa entre as barras. */}
    <path d="M-9 -5H9L6 5H-6Z" fill="url(#seiryoden-ember)" />
    <path d="M-8 -3H8M-7 0H7M-6 3H6M-5 -5V5M0 -5V5M5 -5V5" stroke="#1A1410" strokeWidth={0.8} />
    <path d="M-9.6 -5H9.6M-6 5H6" stroke="#2A1E16" strokeWidth={1.4} strokeLinecap="round" />
    <path d="M-9.6 -5.6H9.6" stroke="#FF9A4A" strokeWidth={0.5} opacity={0.7} />
    <path d="M-6 -6L4 -9M-3 -9L7 -6M-8 -7L-1 -10" stroke="#5A3A22" strokeWidth={2} strokeLinecap="round" />
    <path d="M4 -9h.1M7 -6h.1M-8 -7h.1" stroke="#FF8A3A" strokeWidth={2} strokeLinecap="round" />
    <path className="seiryoden-flame" d="M-8 -6C-9 -14 -3 -18 -1 -30C1 -22 4 -26 5 -20C8 -16 9 -11 8 -6Z" fill="#E8701E" />
    <path className="seiryoden-flame" d="M3 -8C3 -14 7 -17 9 -24C10 -18 12 -13 9 -7Z" fill="#D8601A" opacity={0.85} />
    <path className="seiryoden-flame" d="M-6 -6C-7 -12 -2 -15 0 -24C2 -16 7 -12 6 -6Z" fill="#FFB347" />
    <path d="M-3 -6C-3 -10 0 -12 0 -16C1 -11 3 -9 3 -6Z" fill="#FFF0C0" />
    {/* Brasas que caem das barras do cesto e se apagam na areia. */}
    {[0, 1].map((i) => <circle key={`d${i}`} className="seiryoden-drop" cx={-4 + i * 7} cy="5" r="0.7" fill="#FF8A3A" style={{ '--i': i } as CSSProperties} />)}
    {/* Fumaça da lenha subindo acima da chama e se abrindo no ar frio. */}
    {[0, 1, 2].map((i) => <circle key={`s${i}`} className="seiryoden-smoke" cy="-34" r="7" fill="url(#seiryoden-smoke)" style={{ '--i': i } as CSSProperties} />)}
    {[0, 1, 2, 3, 4].map((i) => <circle key={i} className="seiryoden-spark" cx={num((noise(x + i) - 0.5) * 8)} cy="-22" r="0.8" fill="#FFD27A" style={{ '--i': i, '--dx': `${num((noise(x + i + 10) - 0.5) * 24)}px` } as CSSProperties} />)}
  </g>
)

/**
 * Bambu no cercado de treliça: os colmos com os nós e a luz da lua do lado direito, a touceira de folhas em lança
 * balançando ao vento, e as folhas secas que caem na areia conforme ele amarela.
 */
const Bamboo = ({ x, wither }: { x: number; wither: number }) => {
  const [stalk, shadow, leaf] = BAMBOO_TONES[wither]
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cy="258" rx="18" ry="2.4" fill="#2A2620" opacity={0.35} />
      {/* Brotos (takenoko) despontando na areia, com as bainhas. */}
      <path d="M-13 258l1.6 -5l1.6 5Z M12 258l1.4 -4l1.4 4Z" fill="#6A5A3A" />
      <path d="M-12.6 256.4l1.2 -1M12.4 256.6l1 -.8" stroke="#3A2E1E" strokeWidth={0.4} />
      {STALKS.map(({ d, nodes }) => (
        <g key={d}>
          <path d={d} fill="none" stroke={shadow} strokeWidth={2} strokeLinecap="round" />
          <path d={d} fill="none" stroke={stalk} strokeWidth={1.2} strokeLinecap="round" transform="translate(0.4 0)" />
          <path d={nodes} stroke={shadow} strokeWidth={0.8} strokeLinecap="round" />
        </g>
      ))}
      <g className="seiryoden-bamboo" style={{ '--i': x } as CSSProperties}>
        {BAMBOO_LEAVES.slice(0, Math.round(BAMBOO_LEAVES.length * LEFT[wither])).map(([dx, dy, a], k) => (
          <path key={k} d="M0 0q4 -1.6 10 0q-6 1.6 -10 0Z" fill={k % 3 ? stalk : k % 2 ? shadow : leaf} transform={`translate(${num(dx)} ${num(204 + dy)}) rotate(${num(a)})`} />
        ))}
      </g>
      {BAMBOO_LEAVES.slice(0, wither * 4).map(([dx, , a], k) => (
        <path key={k} d="M0 0q3 -1 7 0q-4 1 -7 0Z" fill="#A08458" opacity={0.8} transform={`translate(${num(dx * 1.4)} ${261 + (k % 3) * 2}) rotate(${num(a / 8)})`} />
      ))}
      <path d={FENCE} fill="none" stroke="#2A1E16" strokeWidth={1.1} strokeLinecap="round" />
      <path d={FENCE} fill="none" stroke="#8A7458" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} transform="translate(0.4 -0.4)" />
    </g>
  )
}

// Flecha cravada na areia: a haste inclinada com as penas, o monte de areia na base e a sombra curta da lua.
const StuckArrow = ({ x, y, a }: { x: number; y: number; a: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0l-12 3" stroke="#3A3430" strokeWidth={1.2} strokeLinecap="round" opacity={0.25} />
    <ellipse rx="3" ry="1" fill="#E8E2D6" />
    <g transform={`rotate(${a})`}>
      <path d="M0 0V-26" stroke="#2A1E14" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M0 0V-26" stroke="#B89A62" strokeWidth={0.7} />
      <path d="M-0.6 -20l-2.4 -6v-3l2.4 3Z M0.6 -20l2.4 -6v-3l-2.4 3Z" fill="#EDE6D8" stroke="#3A3028" strokeWidth={0.3} />
      <path d="M-1.4 -23.6l-1 1M1.4 -23.6l1 1" stroke="#2A2420" strokeWidth={0.6} />
    </g>
  </g>
)

/**
 * A dama da corte no corredor, ajoelhada de frente para o salão: as camadas do quimono (kasane) aparecendo na barra,
 * o cabelo negro até o chão e o leque (hiōgi) no peito, que ela ergue até o rosto quando o Nue ataca ou quando o
 * medo cresce; no fim, curvada em reverência.
 */
const Lady = ({ x, bow, afraid }: { x: number; bow: boolean; afraid: boolean }) => (
  <g transform={bow ? `rotate(24 ${x + 10} 242)` : undefined}>
    <g className="seiryoden-courtier">
      <path d={`M${x - 9} 242Q${x - 10} 232 ${x - 4} 228Q${x + 2} 226 ${x + 6} 230Q${x + 10} 236 ${x + 10} 242Z`} fill="#5A2038" />
      <path d={`M${x - 9.4} 241h19.4M${x - 9.6} 239.6h19.8`} stroke="#C04040" strokeWidth={0.8} />
      <path d={`M${x - 9.8} 238.4h20`} stroke="#3E6A3A" strokeWidth={0.8} />
      <path d={`M${x - 10} 237.2h20`} stroke="#E0C070" strokeWidth={0.6} opacity={0.8} />
      <path d={`M${x + 2} 232q6 0 8 6l-2 4q-4 -2 -7 -2Z`} fill="#7A2C48" stroke="#3A1020" strokeWidth={0.3} />
      <path d={`M${x - 2} 222q-6 2 -7 10q-1 6 -4 10h3q2 -6 4 -10q2 -5 4 -8Z`} fill="#0E0A0C" />
      <circle cx={x + 0.6} cy="222.6" r="2.6" fill="#EDE4D8" />
      <path d={`M${x - 2} 223q0 -4 3 -4q2 0 3 2q-2 -1 -3 0q-2 1 -3 2Z`} fill="#0E0A0C" />
      <path d={`M${x + 1.2} 220.8h1.2`} stroke="#4A4048" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
      <circle cx={x + 2.6} cy="224.2" r="0.4" fill="#B0302A" />
      <g className={afraid ? 'seiryoden-fan seiryoden-hide' : 'seiryoden-fan'} style={{ transformOrigin: `${x + 4}px 230px` }}>
        <path d={`M${x + 4} 230l5 -4a6 6 0 0 1 1 6Z`} fill="#E8D8B0" stroke="#8A6A3A" strokeWidth={0.3} />
        <path d={`M${x + 4} 230l6.6 -2.4M${x + 4} 230l6.8 -.4`} stroke="#8A6A3A" strokeWidth={0.25} />
      </g>
    </g>
  </g>
)

/**
 * O nobre da corte em traje de corte (sokutai) negro, ajoelhado com a cauda do manto (kyo) estendida atrás no piso, o
 * chapéu (kanmuri) com a fita dura (ei) para trás e a tabuleta de cerimônia (shaku) erguida diante do peito.
 */
const Noble = ({ x, bow }: { x: number; bow: boolean }) => (
  <g transform={bow ? `rotate(20 ${x + 9} 242)` : undefined}>
    <g className="seiryoden-courtier">
      <path d={`M${x - 8} 241q-12 -1 -22 1v1.6q12 -1 22 0Z`} fill="#141016" />
      <path d={`M${x - 30} 241.6q11 -1 22 -.4`} stroke="#4A4458" strokeWidth={0.3} />
      <path d={`M${x - 9} 242Q${x - 9} 232 ${x - 3} 228Q${x + 3} 226 ${x + 6} 229Q${x + 9} 235 ${x + 9} 242Z`} fill="#16121A" stroke="#4A4458" strokeWidth={0.4} />
      {/* O padrão de losangos (karabishi) tecido no negro do manto, que só o luar revela. */}
      <path d={`M${x - 6} 236l2 -2l2 2l-2 2ZM${x - 1} 238l2 -2l2 2l-2 2ZM${x + 4} 236l2 -2l2 2l-2 2ZM${x - 2} 232l2 -2l2 2l-2 2Z`} fill="none" stroke="#3A3448" strokeWidth={0.3} />
      <path d={`M${x - 9.4} 241h18.6`} stroke="#E8E2D4" strokeWidth={0.6} opacity={0.7} />
      <path d={`M${x + 1} 229q3 1 5 0`} stroke="#B0302A" strokeWidth={0.5} />
      <circle cx={x + 1.4} cy="223" r="2.6" fill="#D8C0A0" />
      <path d={`M${x - 1} 222q0 -3.4 2.4 -4.4h2.6v4Z M${x + 0.6} 217.6v-1.6h2v1.6`} fill="#0E0C10" />
      <path d={`M${x - 1} 219q-3 -1 -4 -6`} fill="none" stroke="#0E0C10" strokeWidth={1.1} strokeLinecap="round" />
      <path d={`M${x + 4} 230l2 -7`} stroke="#C8B08A" strokeWidth={1} strokeLinecap="round" />
      <circle cx={x + 4.4} cy="229.4" r="1" fill="#D8C0A0" />
    </g>
  </g>
)

/**
 * O guarda do palácio (takiguchi) no outro corredor, de joelho, com o chapéu laqueado (eboshi), a aljava às costas e
 * o arco longo de pé na mão, com as amarras de junco; ergue o arco quando o Nue é ferido e se curva no fim.
 */
const Guard = ({ x, bow }: { x: number; bow: boolean }) => (
  <g transform={bow ? `rotate(-22 ${x - 9} 242)` : undefined}>
    <g className="seiryoden-courtier">
      <path d={`M${x + 5} 228l3 -1l1 10l-3 1Z`} fill="#3A2A1E" />
      <path d={`M${x + 6} 227l-1 -5M${x + 7} 227l0 -5.4M${x + 8} 227l1 -5`} stroke="#EDE6D8" strokeWidth={0.6} />
      <path d={`M${x + 6} 242V236Q${x + 7} 228 ${x + 2} 226Q${x - 4} 226 ${x - 5} 232L${x - 9} 236V242Z`} fill="#1E1A22" stroke="#4A4458" strokeWidth={0.4} />
      <path d={`M${x + 2} 226q4 2 4 10`} fill="none" stroke="#6A6280" strokeWidth={0.5} opacity={0.7} />
      <circle cx={x + 1} cy="222.4" r="2.6" fill="#C8A888" />
      <path d={`M${x - 1} 221q1 -6 4 -7q1 3 0 7Z`} fill="#0E0C10" />
      <g className="seiryoden-raise" style={{ transformOrigin: `${x - 9}px 230px` }}>
        <path d={`M${x - 8} 210Q${x - 13} 227 ${x - 8} 244`} fill="none" stroke="#3A1A12" strokeWidth={1.3} strokeLinecap="round" />
        <path d={`M${x - 10.4} 216h1.2M${x - 11.4} 222h1.2M${x - 11.4} 232h1.2M${x - 10.4} 238h1.2`} stroke="#D8C8A0" strokeWidth={0.6} />
        <path d={`M${x - 8} 210V244`} stroke="#D8D0C0" strokeWidth={0.3} opacity={0.7} />
        {/* Ao ferir o Nue ele dedilha a corda (tsuru-uchi), o rito que espanta os maus espíritos: a corda vibra e o
            zumbido se espalha. */}
        <g className="seiryoden-twang" fill="none" stroke="#D8D0C0" strokeWidth={0.3}>
          <path d={`M${x - 8} 210Q${x - 6} 227 ${x - 8} 244Q${x - 10} 227 ${x - 8} 210`} />
          <path d={`M${x - 5} 218q2 4 0 8M${x - 2.6} 215q3 7 0 14`} strokeLinecap="round" opacity={0.6} />
        </g>
        <path d={`M${x - 2} 228Q${x - 6} 231 ${x - 10} 230`} fill="none" stroke="#1E1A22" strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={x - 10.6} cy="230" r="1.2" fill="#C8A888" />
      </g>
    </g>
  </g>
)

// Lanterna de bronze pendurada no beiral (tsuri-dōrō), com a luz das frestas, a poça de luz no piso da varanda e as
// mariposas rodando; apagada (out), só o bronze frio e um fio de fumaça do pavio.
const Lantern = ({ x, out = false }: { x: number; out?: boolean }) => (
  <g transform={`translate(${x} 180)`}>
    <path d="M0 0V8" stroke="#3A3028" strokeWidth={0.8} />
    {!out && <circle cy="16" r="14" fill="url(#seiryoden-lamp)" className="seiryoden-glow" />}
    <path d="M-5 8H5L7 11H-7Z M-4 21H4L5 23H-5Z" fill="#2E2A22" />
    <path d="M-5 11H5V21H-5Z" fill={out ? '#2E2620' : '#5A4A2E'} />
    <path d="M-3 12V20M0 12V20M3 12V20" stroke={out ? '#1A1612' : '#FFD890'} strokeWidth={0.9} opacity={0.85} />
    <path d="M-7 11H7" stroke="#8A7A5A" strokeWidth={0.5} />
    <circle cy="-1" r="1.4" fill="none" stroke="#3A3028" strokeWidth={0.6} />
    <path d="M0 23V26M-1 26h2l-1 2Z" stroke="#2E2A22" strokeWidth={0.5} fill="#2E2A22" />
    {out ? (
      <path className="seiryoden-incense" d="M0 8q-2 -4 0 -8q2 -4 0 -8" fill="none" stroke="#8A8490" strokeWidth={0.5} />
    ) : (
      <>
        <ellipse cy="38" rx="16" ry="2.2" fill="url(#seiryoden-pool)" className="seiryoden-glow" />
        {/* Um círculo sem tinta centra a órbita de cada mariposa. */}
        {[0, 1].map((k) => (
          <g key={k} className="seiryoden-moth" style={{ '--i': k } as CSSProperties}>
            <circle cy="16" r={9 + k * 3} fill="none" />
            <path d={`M${9 + k * 3} 16l-1.4 -1.4l.4 1.4l-1.4 .4l1.4 .4l-.4 1.4Z`} fill="#D8CCB8" opacity={0.85} />
          </g>
        ))}
      </>
    )}
  </g>
)

// Ofuda: tira de papel com o selo vermelho e a reza em tinta; queimado, sobra o alto chamuscado, com a brasa na borda
// e a fuligem subindo pelo pilar.
const Ofuda = ({ x, burnt }: { x: number; burnt: boolean }) => (
  <g className="seiryoden-ofuda" style={{ '--i': x } as CSSProperties}>
    {burnt ? (
      <>
        <path d={`M${x - 3.4} 187q3.4 -12 6.8 0Z`} fill="#0E0A0C" opacity={0.45} />
        <path d={`M${x - 3} 186h6v8l-1 2l-1 -1.6l-1 2.2l-1 -2l-1 1.4l-1 -2Z`} fill="#5E4E3E" />
        <path className="seiryoden-ember" d={`M${x + 3} 194l-1 2l-1 -1.6l-1 2.2l-1 -2l-1 1.4l-1 -2`} fill="none" stroke="#FF8A3A" strokeWidth={0.6} />
      </>
    ) : (
      <>
        <path d={`M${x - 3} 186h6v16h-6Z`} fill="#EDE4CC" />
        <circle cx={x} cy="189.6" r="1.4" fill="#B0302A" />
        <path d={`M${x - 1.6} 193.4h3.2M${x} 192.6v8M${x - 1.4} 197h2.8`} stroke="#2A1E18" strokeWidth={0.6} />
      </>
    )}
  </g>
)

// Gohei ao pé da escada: a vara com as tiras de papel em zigue-zague (shide).
const Gohei = ({ x }: { x: number }) => (
  <g>
    <path d={`M${x} 250V222`} stroke="#8A6A44" strokeWidth={1} />
    <g className="seiryoden-shide" style={{ transformOrigin: `${x}px 222px` }}>
      <path d={`M${x} 222h-3v3h2v3h-3v3h2v3h-3v2 M${x} 222h3v3h-2v3h3v3h-2v3h3v2`} fill="none" stroke="#F2EEE2" strokeWidth={1.2} strokeLinejoin="round" />
    </g>
  </g>
)

// Monge sentado em seiza atrás da sudare, de cabeça raspada e estola (kesa), com o rosário nas mãos postas e o
// bordão de argolas (shakujō) de pé; mirror o vira para a esquerda.
const Monk = ({ x, mirror = false }: { x: number; mirror?: boolean }) => (
  <g fill="#2A1C14" opacity={0.7} transform={mirror ? `translate(${2 * x + 29} 0) scale(-1 1)` : undefined}>
    <path d={`M${x + 8} 216Q${x + 7} 205 ${x + 13} 202Q${x + 19} 203 ${x + 21} 216Z`} />
    <circle cx={x + 14.6} cy="198.6" r="3.2" />
    <path d={`M${x + 15} 206q5 1 6 4l-3 1Z`} />
    <path d={`M${x + 10} 204L${x + 19} 214`} stroke="#2A1C14" strokeWidth={1.4} />
    <path d={`M${x + 25} 188V216`} stroke="#2A1C14" strokeWidth={0.8} />
    <circle cx={x + 25} cy="187" r="2" fill="none" stroke="#2A1C14" strokeWidth={0.6} />
    <path d={`M${x + 23.4} 188.4l-.6 2M${x + 26.6} 188.4l.6 2`} stroke="#2A1C14" strokeWidth={0.5} />
  </g>
)

/**
 * O imperador atrás da sudare do meio, em silhueta parada contra a lamparina: deitado em febre, com a dama ajoelhada
 * ao lado; curado, sentado, e ela prostrada. A sombra só some e volta com a luz.
 */
const Emperor = ({ cured }: { cured: boolean }) => (
  <g fill="#2A1C14" opacity={0.78}>
    {cured ? (
      <>
        <path d="M322 216Q323 205 330 202Q337 205 339 216Z" />
        <circle cx="330" cy="198" r="3.6" />
        <path d="M327 195V189H333V195Z" />
        <path d="M364 216Q368 210 378 210Q382 212 380 216Z" />
        <circle cx="362" cy="213" r="2.8" />
      </>
    ) : (
      <>
        <path d="M309 211h8v4h-8Z" />
        <path d="M333 216V205Q344 203 352 205Q358 204 363 209L366 216Z" />
        <circle cx="318" cy="207" r="3.4" />
        <path d="M321 216V206Q326 202 335 204V216Z" />
        <path d="M366 216Q367 204 371 200Q375 204 377 216Z" />
        <circle cx="371" cy="197" r="3" />
        <path d="M373 197Q377 206 378 216" fill="none" stroke="#2A1C14" strokeWidth={2} />
      </>
    )}
  </g>
)

export function Seiryoden({ stage, lure, reveal, event }: { stage: number; lure: boolean; reveal: boolean; event: DragonEvent | null }) {
  // Murcha do jardim e dos ofuda: nada na isca, uma faixa a mais a cada perda de vida do Nue, e fica no fim.
  const wither = lure ? 0 : Math.min(stage, 3)
  const cured = stage === 4
  const tones = BLOSSOM_TONES[wither]
  const leaves = LEAF_TONES[wither]
  const room = cured ? 0.95 : [0.8, 0.66, 0.52, 0.4][wither]
  return (
    <g>
      <defs>
        <linearGradient id="seiryoden-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A0E1E" />
          <stop offset=".45" stopColor="#1E1C34" />
          <stop offset=".8" stopColor="#3A3150" />
          <stop offset="1" stopColor="#4C3E58" />
        </linearGradient>
        <linearGradient id="seiryoden-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E5A58" />
          <stop offset=".35" stopColor="#B8B1A4" />
          <stop offset=".6" stopColor="#D2CBBD" />
          <stop offset="1" stopColor="#8A847A" />
        </linearGradient>
        <linearGradient id="seiryoden-roof" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1A161C" />
          <stop offset=".7" stopColor="#2A2228" />
          <stop offset="1" stopColor="#3C3238" />
        </linearGradient>
        {/* O luar desce pela água: alto aceso, beiral no escuro. */}
        <linearGradient id="seiryoden-roof-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B8B0D0" stopOpacity={0.14} />
          <stop offset=".5" stopColor="#B8B0D0" stopOpacity={0} />
          <stop offset="1" stopColor="#06040A" stopOpacity={0.4} />
        </linearGradient>
        <radialGradient id="seiryoden-sheen">
          <stop offset="0" stopColor="#A8A0C0" stopOpacity={0.28} />
          <stop offset="1" stopColor="#A8A0C0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-ember" cy=".7">
          <stop offset="0" stopColor="#FFD27A" />
          <stop offset=".5" stopColor="#E0601E" />
          <stop offset="1" stopColor="#5A1E0C" />
        </radialGradient>
        <clipPath id="seiryoden-roof-clip"><path d={ROOF} /></clipPath>
        <linearGradient id="seiryoden-sudare" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C89A52" />
          <stop offset="1" stopColor="#7A5A30" />
        </linearGradient>
        <radialGradient id="seiryoden-moon">
          <stop offset=".2" stopColor="#F2E6C8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#F2E6C8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-glow">
          <stop offset="0" stopColor="#FFB347" stopOpacity={0.55} />
          <stop offset="1" stopColor="#FFB347" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-lamp">
          <stop offset="0" stopColor="#FFD08A" stopOpacity={0.6} />
          <stop offset="1" stopColor="#FFD08A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-mist">
          <stop offset="0" stopColor="#B8B4C8" stopOpacity={0.35} />
          <stop offset="1" stopColor="#B8B4C8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-billow-tone" cx=".66" cy=".28" r=".78">
          <stop offset="0" stopColor="#3E3754" />
          <stop offset=".35" stopColor="#241E34" />
          <stop offset=".8" stopColor="#15111F" stopOpacity={0.95} />
          <stop offset="1" stopColor="#15111F" stopOpacity={0.6} />
        </radialGradient>
        <filter id="seiryoden-billow" x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves={4} seed={3} />
          <feDisplacementMap in="SourceGraphic" scale={13} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="0.6" />
        </filter>
        <filter id="seiryoden-haze" x="-20%" y="-60%" width="140%" height="240%"><feGaussianBlur stdDeviation="5" /></filter>
        <linearGradient id="seiryoden-cloud-fall" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".7" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id="seiryoden-cloud-fade" maskUnits="userSpaceOnUse" x="340" y="0" width="300" height="104"><rect x="340" y="0" width="300" height="104" fill="url(#seiryoden-cloud-fall)" /></mask>
        <filter id="seiryoden-wisp" x="-30%" y="-80%" width="160%" height="260%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.05 0.09" numOctaves={3} seed={11} />
          <feDisplacementMap in="SourceGraphic" scale={12} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <filter id="seiryoden-soft" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="1.6" /></filter>
        <linearGradient id="seiryoden-meteor" gradientUnits="userSpaceOnUse" x1="150" y1="30" x2="196" y2="52">
          <stop offset="0" stopColor="#E8E4F0" stopOpacity={0} />
          <stop offset="1" stopColor="#FFFFFF" />
        </linearGradient>
        <linearGradient id="seiryoden-morning" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFB27A" stopOpacity={0} />
          <stop offset=".4" stopColor="#FFB27A" stopOpacity={0.1} />
          <stop offset="1" stopColor="#FFB27A" stopOpacity={0.14} />
        </linearGradient>
        <linearGradient id="seiryoden-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E8A0B0" stopOpacity={0} />
          <stop offset=".6" stopColor="#E8A0B0" stopOpacity={0.35} />
          <stop offset=".82" stopColor="#D898B0" stopOpacity={0.4} />
          <stop offset="1" stopColor="#5A6090" stopOpacity={0.35} />
        </linearGradient>
        <radialGradient id="seiryoden-smoke">
          <stop offset="0" stopColor="#4A4450" stopOpacity={0.5} />
          <stop offset="1" stopColor="#4A4450" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="seiryoden-brook" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141826" />
          <stop offset="0.6" stopColor="#262C44" />
          <stop offset="1" stopColor="#3A4260" />
        </linearGradient>
        <radialGradient id="seiryoden-pool">
          <stop offset="0" stopColor="#FFC870" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </radialGradient>
        <clipPath id="seiryoden-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#seiryoden-frame)">
        <rect width={W} height={330} fill="url(#seiryoden-sky)" />
        {samples(30).map((u, k) => (
          <circle key={k} className={k % 4 === 0 ? 'seiryoden-star' : undefined} cx={num(10 + u * 660)} cy={num(6 + noise(k + 700) * 100)} r={num(0.4 + noise(k + 720) * 0.7)}
            fill="#E8E4F0" opacity={num(0.2 + noise(k + 740) * 0.4)} style={{ '--i': k } as CSSProperties} />
        ))}

        {/* Lua cheia com mares, halo e fiapos de nuvem passando por ela; na cura, baixa e avermelhada, se pondo. */}
        <g transform={cured ? SETTING : undefined}>
          <g className={cured ? 'seiryoden-set' : undefined}>
            <circle cx={MOON[0]} cy={MOON[1]} r="80" fill="url(#seiryoden-moon)" />
            <circle cx={MOON[0]} cy={MOON[1]} r="18" fill="#EFE4C8" />
            <path d="M552 50c4 -3 9 -2 10 2c1 4 -4 6 -8 5c-3 -1 -4 -4 -2 -7Z M564 62c3 -1 6 1 5 4c-1 2 -5 2 -6 0Z M548 64c2 0 3 2 2 3c-2 1 -3 -1 -2 -3Z" fill="#D8CCAE" opacity={0.7} />
            <path d={STREAKS} fill="none" stroke="#2A2638" strokeWidth={6} strokeLinecap="round" opacity={0.45} filter="url(#seiryoden-soft)" />
            {/* Halo de gelo em volta da lua, com a borda de dentro avermelhada, e as crateras claras na borda acesa. */}
            <circle cx={MOON[0]} cy={MOON[1]} r="44" fill="none" stroke="#E8E0F0" strokeWidth={1.4} opacity={0.1} />
            <circle cx={MOON[0]} cy={MOON[1]} r="42.4" fill="none" stroke="#C8A0A0" strokeWidth={0.8} opacity={0.08} />
            <path d="M570 52a2 2 0 1 0 .1 0Z M574 60a1.2 1.2 0 1 0 .1 0Z M566 68a1.4 1.4 0 1 0 .1 0Z" fill="#FFF8E4" opacity={0.6} />
            <path d="M576 52a18 18 0 0 1 0 12" fill="none" stroke="#FFF8E4" strokeWidth={0.8} opacity={0.5} />
            {cured && <circle cx={MOON[0]} cy={MOON[1]} r="18" fill="#F0A070" opacity={0.35} />}
          </g>
        </g>
        <g filter="url(#seiryoden-soft)">
          {DRIFT.map(([x, y, len, h], k) => (
            <ellipse key={k} className="seiryoden-drift" cx={x} cy={y} rx={len / 2} ry={h} fill="#2A2640" opacity={0.5} style={{ '--i': k } as CSSProperties} />
          ))}
        </g>
        {/* Um véu de nuvem que de tempos em tempos passa na frente da lua e a apaga um pouco. */}
        <g filter="url(#seiryoden-soft)" transform={cured ? SETTING : undefined}>
          <ellipse className="seiryoden-veil" cx={MOON[0] - 70} cy={MOON[1] + 2} rx="26" ry="4" fill="#24203A" opacity={0.7} />
        </g>
        {!cured && <path className="seiryoden-meteor" d={METEOR} fill="none" stroke="url(#seiryoden-meteor)" strokeWidth={1.2} strokeLinecap="round" />}
        {/* Gansos voltando para o norte na primavera (kigan): uma fila passando devagar diante da lua. */}
        {!cured && (
          <g className="seiryoden-geese" fill="#1A1626">
            {GEESE.map(([x, y]) => (
              <g key={x}>
                <path d={`M${x - 3} ${y - 1.4}q2 .4 3 1.4q1 -1 3 -1.4q-1.4 1.4 -3 2.4q-1.6 -1 -3 -2.4Z`} />
                <path d={`M${x} ${y}l2.6 -.8`} stroke="#1A1626" strokeWidth={0.5} strokeLinecap="round" />
              </g>
            ))}
          </g>
        )}
        {/* Curado, amanhece atrás de quem olha (o salão é voltado para o leste): no céu do oeste sobe a faixa rosada da
            aurora sobre a sombra azulada da terra, e um bando de aves passa ao longe. */}
        {cured && (
          <g>
            <rect className="seiryoden-dawn" y="60" width={W} height="190" fill="url(#seiryoden-dawn)" />
            <g className="seiryoden-birds" fill="none" stroke="#1E1A2A" strokeWidth={0.7} strokeLinecap="round">
              {DAWN_BIRDS.map(([dx, dy], k) => <path key={k} d={`M${120 + dx} ${70 + dy}q2 -2 3 0q1 -2 3 0`} />)}
            </g>
          </g>
        )}

        {/* A nuvem negra que esconde o Nue: só existe até ele descer dela (reveal), quando se desfaz; na luta, a nuvem
            é a fumaça que ele traz consigo. */}
        {(lure || reveal) && (
        <g className={reveal ? 'seiryoden-cloud-gone' : undefined}>
        <path d={SCUD} fill="none" stroke="#100D18" strokeWidth={7} strokeLinecap="round" opacity={0.6} filter="url(#seiryoden-wisp)" />
        <g mask="url(#seiryoden-cloud-fade)">
          <g filter="url(#seiryoden-haze)">
            {CLOUD.map(([x, y, r], k) => <circle key={k} cx={x} cy={y + 4} r={r * 1.15} fill="#100D18" opacity={0.85} />)}
          </g>
          <g filter="url(#seiryoden-billow)">
            {CLOUD.map(([x, y, r], k) => <circle key={`rim${k}`} cx={x + 1} cy={y - 1.2} r={r} fill="#7C7498" opacity={0.4} />)}
            {CLOUD.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill="url(#seiryoden-billow-tone)" opacity={0.92} />)}
          </g>
        </g>
        <path className="seiryoden-flicker" d="M486 72l-6 10l5 1l-6 11l4 1l-5 8" fill="none" stroke="#C8C0FF" strokeWidth={1} strokeLinejoin="round" />
        {/* No clarão do relâmpago, a forma escondida na nuvem: cabeça de macaco, dorso e cauda. */}
        <g className="seiryoden-flicker" fill="none" stroke="#8A82B8" strokeWidth={1} opacity={0.8}>
          <path d="M448 66C444 58 452 52 460 54C466 50 474 56 472 64C478 62 500 60 520 64C532 66 538 72 534 78M472 64C470 72 462 76 454 72C448 70 448 68 448 66Z" />
          <path d="M534 78C542 74 548 66 546 58" />
          <circle cx="456" cy="62" r="1.2" fill="#FFD84A" stroke="none" />
          <circle cx="463" cy="61" r="1.2" fill="#FFD84A" stroke="none" />
        </g>
        </g>
        )}
        {lure && (
          <g>
            {/* Os olhos dele na nuvem, que se abrem e piscam, antes de ele descer. */}
            {[[450, 64], [508, 70]].map(([x, y], k) => (
              <g key={k} className="seiryoden-eyes" style={{ '--i': k, transformOrigin: `${x + 4}px ${y}px` } as CSSProperties}>
                <path d={`M${x - 3} ${y}q3 -2 6 0q-3 2 -6 0Z M${x + 5} ${y}q3 -2 6 0q-3 2 -6 0Z`} fill="#FFD84A" />
                <path d={`M${x} ${y - 1.2}v2.4M${x + 8} ${y - 1.2}v2.4`} stroke="#1A1008" strokeWidth={0.8} />
              </g>
            ))}
            {/* O canto agourento do tora-tsugumi, que chega da nuvem em ondas finas. */}
            <g className="seiryoden-call" fill="none" stroke="#C8C2E0" strokeWidth={0.8} strokeLinecap="round">
              {[0, 1, 2].map((k) => <path key={k} d={`M${440 - k * 14} ${86 + k * 8}q-6 4 -12 0t-12 0t-12 0`} style={{ '--i': k } as CSSProperties} />)}
            </g>
            {/* Um fio de fumaça negra desce da nuvem até a cumeeira (o resto se enrosca na frente do telhado): o Nue está vindo. */}
            <g className="seiryoden-wisp" filter="url(#seiryoden-wisp)" fill="#1C1729" stroke="#6A6286" strokeWidth={0.8} strokeOpacity={0.5}>
              <path d="M436 84C446 84 454 86 452 92C448 100 440 102 436 106L426 106C430 100 434 94 436 84Z" opacity={0.85} />
              <path d="M456 86C454 94 448 100 442 106" fill="none" strokeWidth={2.4} strokeLinecap="round" opacity={0.45} />
            </g>
          </g>
        )}

        {/* Colinas de Higashiyama, com um pagode de cinco andares, e os pinheiros atrás do muro do palácio. */}
        <path d={HILLS_FAR} fill="#2C2A42" />
        <path d={crest(HILLS_FAR)} fill="none" stroke="#5A5680" strokeWidth={1} opacity={0.6} />
        <path d={TREE_TOPS} fill="#2C2A42" />
        <path d={TREE_RIMS} fill="none" stroke="#5A5680" strokeWidth={0.8} opacity={0.5} />
        {TEMPLE_LIGHTS.map(([x, y], k) => (
          <g key={x} className="seiryoden-temple" style={{ '--i': k } as CSSProperties}>
            <circle cx={x} cy={y} r="3.4" fill="url(#seiryoden-lamp)" />
            <circle cx={x} cy={y} r="0.7" fill="#FFD08A" />
          </g>
        ))}
        <g transform="translate(590 140)" fill="#24223A">
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${-12 + i * 1.6} ${-i * 9}h${24 - i * 3.2}l4 3h${-32 + i * 3.2}Z M${-8 + i * 1.2} ${3 - i * 9}h${16 - i * 2.4}v6h${-16 + i * 2.4}Z`} />)}
          <path d="M0 -33V-50" stroke="#24223A" strokeWidth={1.4} />
          {/* Luar no beiral de cada andar e os anéis do mastro (sōrin). */}
          <path d={[0, 1, 2, 3, 4].map((i) => `M${-12 + i * 1.6} ${-i * 9}h${24 - i * 3.2}l4 3`).join('')} fill="none" stroke="#4A4670" strokeWidth={0.6} />
          <path d="M-2 -37h4M-2 -40h4M-2 -43h4M-1.6 -46h3.2M-1.2 -49h2.4" stroke="#24223A" strokeWidth={0.9} />
          {/* A lamparina acesa na porta do pagode. */}
          <circle cy="6" r="4" fill="url(#seiryoden-lamp)" className="seiryoden-temple" />
          <path d="M-1 9v-3h2v3Z" fill="#FFD08A" opacity={0.8} />
          {/* Sinetas de vento (fūtaku) nas pontas de cada beiral. */}
          <path d={[0, 1, 2, 3, 4].map((i) => [-1, 1].map((s) => `M${num(s * (16 - i * 1.6))} ${3 - i * 9}v1.6`).join('')).join('')} stroke="#24223A" strokeWidth={0.5} />
          {[0, 1, 2, 3, 4].map((i) => [-1, 1].map((s) => <circle key={`${i}${s}`} cx={num(s * (16 - i * 1.6))} cy={5 - i * 9} r="0.7" />))}
        </g>
        {/* O sino do templo nas colinas marcando a hora do boi: o som corre em ondas pelo céu. */}
        {!cured && (
          <g fill="none" stroke="#A8A0C8" strokeWidth={0.8}>
            {[0, 1, 2].map((k) => <circle key={k} className="seiryoden-toll" cx={BELL[0]} cy={BELL[1]} r="8" style={{ '--i': k } as CSSProperties} />)}
          </g>
        )}
        <path d={HILLS_NEAR} fill="#221F34" />
        <path d={crest(HILLS_NEAR)} fill="none" stroke="#46426A" strokeWidth={0.8} opacity={0.6} />
        {PINES.map(([x, h, w]) => (
          <path key={x} d={`M${x} 236V${236 - h * 0.4}M${x - w / 2} ${236 - h * 0.45}Q${x} ${236 - h * 0.62} ${x + w / 2} ${236 - h * 0.45}Z M${x - w * 0.4} ${236 - h * 0.7}Q${x} ${236 - h * 0.86} ${x + w * 0.4} ${236 - h * 0.7}Z M${x - w * 0.25} ${236 - h * 0.92}Q${x} ${236 - h * 1.04} ${x + w * 0.25} ${236 - h * 0.92}Z`}
            fill="#161424" stroke="#161424" strokeWidth={3} />
        ))}
        {/* Tufos de agulhas pendendo de cada andar do pinheiro e o luar na ponta direita. */}
        <path d={PINE_TIERS.map(([x, y, half]) => samples(5).map((u) => `M${num(x - half + u * half * 2)} ${num(y + 1)}v2.4`).join('')).join('')} stroke="#22203A" strokeWidth={1} strokeLinecap="round" />
        <path d={PINE_TIERS.map(([x, y, half, h]) => `M${num(x + half * 0.4)} ${num(y - h * 0.08)}q${num(half * 0.4)} 0 ${num(half * 0.6)} ${num(h * 0.08)}`).join('')}
          fill="none" stroke="#3A3858" strokeWidth={0.6} opacity={0.7} />

        {/* Corredores cobertos (watadono) dos dois lados, com treliça. */}
        <path d="M0 204Q90 198 176 206L184 214Q90 208 0 214Z M504 206Q590 198 680 204V214Q590 208 496 214Z" fill="#1A161E" />
        <path d="M0 214H172V242H0Z M508 214H680V242H508Z" fill="#2A2430" />
        <path d={[...samples(10).map((u) => `M${num(u * 172)} 214V242`), ...samples(10).map((u) => `M${num(508 + u * 172)} 214V242`)].join('') + 'M0 222H172M0 232H172M508 222H680M508 232H680'} stroke="#1A1518" strokeWidth={0.8} />
        {/* Cursos da casca no telhado do corredor, com o luar na borda, e a luz das lamparinas de dentro na treliça. */}
        <path d={CORRIDOR_BARK} fill="none" stroke="#0C0A0E" strokeWidth={0.5} opacity={0.7} />
        <path d="M0 204Q90 198 176 206M504 206Q590 198 680 204" fill="none" stroke="#6A6280" strokeWidth={0.7} opacity={0.6} />
        <rect className="seiryoden-lamplight" x="20" y="214" width="120" height="28" fill="url(#seiryoden-pool)" opacity={0.35 * room} />
        <rect className="seiryoden-lamplight" x="540" y="214" width="120" height="28" fill="url(#seiryoden-pool)" opacity={0.35 * room} />
        {CORRIDOR_BAYS.map(([x, w]) => (
          <g key={x}>
            <path d={`M${x} 214h${w}v6h${-w}Z`} fill="url(#seiryoden-sudare)" opacity={0.6} />
            <path d={`M${x} 220h${w}`} stroke="#3A2A1C" strokeWidth={2.2} strokeLinecap="round" />
            <path d={`M${x} 219.4h${w}`} stroke="#C8A060" strokeWidth={0.4} opacity={0.6} />
            <path d={`M${x + 5} 214v8.6M${x + w - 5} 214v8.6`} stroke="#B0302A" strokeWidth={0.5} />
          </g>
        ))}
        {/* O nobre, a dama da corte e o guarda com o arco esperam a hora do boi nos corredores; encolhem-se no ataque, o
            guarda ergue o arco quando o Nue é ferido, e no fim os três se curvam ao imperador. */}
        <g key={`court${event?.id}`} ref={steadyLoops} className={event ? `seiryoden-${event.kind}` : undefined}>
          <Lady x={96} bow={cured} afraid={wither >= 2 && !cured} />
          <Noble x={34} bow={cured} />
          <Guard x={526} bow={cured} />
        </g>
        <path d="M0 242H174V246H0Z M506 242H680V246H506Z" fill="#3A2E28" />
        <path d="M0 242H174M506 242H680" stroke="#6A5648" strokeWidth={0.6} />
        <path d="M0 246H174V250H0Z M506 246H680V250H506Z" fill="#141016" />
        <path d={CORRIDOR_POSTS.map((x) => `M${x} 246V250`).join('')} stroke="#2A2026" strokeWidth={2} />
        <path d="M0 234H174M506 234H680" stroke="#4A3A30" strokeWidth={1.2} />
        <path d={BALUSTERS.map((x) => `M${x} 234V242`).join('')} stroke="#3A2E28" strokeWidth={0.8} />
        <path d={CORRIDOR_POSTS.map((x) => `M${x} 208V246`).join('')} stroke="#1E1820" strokeWidth={2.6} />
        <path d={CORRIDOR_POSTS.map((x) => `M${x + 1} 208V246`).join('')} stroke="#5A5068" strokeWidth={0.4} opacity={0.6} />

        {/* Salão sobre pilotis: base de pedra, piso elevado, varanda com balaustrada e escada no meio. */}
        <path d="M184 238H496V250H184Z" fill="#4A4448" />
        <path d="M184 238H496" stroke="#6A6268" strokeWidth={0.8} />
        <path d="M190 222H490V238H190Z" fill="#141016" />
        {/* Escoras em X entre as estacas, as estacas e a pedra de base (soseki) sob cada uma. */}
        <path d={PILLARS.slice(0, -1).map((x) => `M${x} 224L${x + 35} 236M${x + 35} 224L${x} 236`).join('')} stroke="#221A20" strokeWidth={0.8} />
        {PILLARS.map((x) => <path key={`p${x}`} d={`M${x} 222V238`} stroke="#2C2228" strokeWidth={3} />)}
        <path d={PILLARS.map((x) => `M${x - 3} 236h6l1 2h-8Z`).join('')} fill="#5A5458" />
        <path d={PILLARS.map((x) => `M${x - 3} 236h6`).join('')} stroke="#8A8488" strokeWidth={0.4} />
        <path d="M176 218H504V223H176Z" fill="#4A3A30" />
        <path d="M176 218H504" stroke="#7A6656" strokeWidth={0.8} />

        <path d="M200 176H480V218H200Z" fill="#2C2630" />
        {/* Sudare baixadas nos vãos, acesas pelas lamparinas de dentro; nos do meio, as treliças (shitomi) erguidas e presas
            nos ganchos de ferro. */}
        {PILLARS.slice(0, -1).map((x, k) => (
          <g key={`b${x}`}>
            {(k < 3 || k > 4) && <path d={`M${x + 3} 180h29v36h-29Z`} fill="url(#seiryoden-sudare)" opacity={0.5 * room / 0.8} className={k % 3 === 1 ? 'seiryoden-lamplight' : undefined} />}
            {k > 2 && k < 5 && (
              <g>
                <path d={`M${x + 3} 178h29v8h-29Z`} fill="#1E1A1C" stroke="#3A3036" strokeWidth={0.6} />
                <path d={`M${x + 3} 180.6h29M${x + 3} 183.2h29${samples(8).map((u) => `M${num(x + 4 + u * 27)} 178v8`).join('')}`} stroke="#3A3036" strokeWidth={0.4} />
                <path d={`M${x + 6} 186v3a1 1 0 0 0 2 0M${x + 27} 186v3a1 1 0 0 0 2 0`} fill="none" stroke="#6A5E50" strokeWidth={0.5} />
              </g>
            )}
          </g>
        ))}
        {/* O quarto do imperador: a lamparina por trás da sudare enfraquece a cada faixa e quase apaga no ataque,
            levando junto as sombras, que só existem contra ela. */}
        <g key={`room${event?.id}`} ref={steadyLoops} className={event ? `seiryoden-${event.kind}` : undefined}>
          <g className="seiryoden-room" style={{ '--room': room } as CSSProperties}>
            <path d="M308 186h64v30h-64Z" fill="url(#seiryoden-sudare)" />
            <Emperor cured={cured} />
            {/* Nos vãos acesos dos lados, as sombras dos monges que rezam pela cura, virados para o quarto. */}
            <Monk x={238} />
            <Monk x={413} mirror />
          </g>
        </g>
        <path d={samples(8).map((u) => `M200 ${num(188 + u * 28)}H480`).join('')} stroke="#2C2420" strokeWidth={0.5} opacity={0.5} />
        {/* Talas de bambu da sudare e a sanefa no alto de cada uma (no quarto, acima da sudare do meio). */}
        <path d={samples(24).map((u) => `M200 ${num(184 + u * 32)}H480`).join('')} stroke="#2C2420" strokeWidth={0.25} opacity={0.4} />
        {[...[...PILLARS.slice(0, 3), ...PILLARS.slice(5, -1)].map((x) => [x + 3, 180, 29]), [308, 186, 64]].map(([x, y, w]) => (
          <g key={x}>
            <path d={`M${x} ${y}h${w}v3.4h${-w}Z`} fill="#3A2622" />
            <path d={samples(Math.round(w / 4)).map((u) => `M${num(x + 1.5 + u * (w - 3))} ${y + 1.7}h.1`).join('')} stroke="#D8C8A8" strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />
          </g>
        ))}
        {PILLARS.map((x) => <path key={x} d={`M${x} 176V219`} stroke="#3A2E30" strokeWidth={4} />)}
        <g key={`ofuda${event?.id}`} ref={steadyLoops} className={event ? `seiryoden-${event.kind}` : undefined}>
          {PILLARS.map((x, k) => <Ofuda key={x} x={x} burnt={BURN_ORDER.indexOf(k) < wither * 3} />)}
        </g>
        {ASH.slice(0, wither * 4).map(([x, y, dx], k) => (
          <path key={k} className="seiryoden-ash" d={`M${x} ${y}l1.6 -.6l.4 1.2l-1.4 .8Z`} fill={k % 3 ? '#3A3430' : '#8A7E70'} style={{ '--i': k, '--dx': `${dx}px` } as CSSProperties} />
        ))}
        {/* Vigas brancas (nageshi) amarrando os pilares. */}
        <path d="M196 178H484M196 214H484" stroke="#8E8680" strokeWidth={2} />
        <path d="M196 212H484" stroke="#5A5250" strokeWidth={0.6} />
        {/* Sombra do beiral na parede e as mísulas no alto dos pilares. */}
        <path d="M196 182H484V190H196Z" fill="#06040A" opacity={0.35} filter="url(#seiryoden-soft)" />
        <path d={PILLARS.map(BRACKETS).join('')} fill="#2A2026" stroke="#4A3E44" strokeWidth={0.4} />
        {/* Corda sagrada (shimenawa) pendendo entre os pilares sob a viga, torcida, com as tiras de papel (shide) no
            meio de cada vão, que o vento do ataque sacode como os ofuda. */}
        <path d={ROPE} fill="none" stroke="#8A7A58" strokeWidth={1.6} />
        <path d={ROPE} fill="none" stroke="#3A2E20" strokeWidth={1.6} strokeDasharray="0.8 1.2" />
        <g key={`rope${event?.id}`} ref={steadyLoops} className={event ? `seiryoden-${event.kind}` : undefined}>
          {PILLARS.slice(0, -1).map((x) => (
            <path key={x} className="seiryoden-ofuda" d={`M${x + 17.5} 182.6h-1.6v2h1.4v2h-1.6v2h1.4v1.6 M${x + 17.5} 182.6h1.6v2h-1.4v2h1.6v2h-1.4v1.6`}
              fill="none" stroke="#F2EEE2" strokeWidth={0.7} strokeLinejoin="round" style={{ '--i': x } as CSSProperties} />
          ))}
        </g>

        {/* As oferendas das rezas num suporte de cipreste (sanbō): arroz, sal e o frasco de saquê. */}
        <path d="M312 218l1 -5h8l1 5Z" fill="#C8B490" stroke="#6A5838" strokeWidth={0.3} />
        <path d="M315.4 218v-1.6a1.6 1.6 0 0 1 3.2 0v1.6" fill="#6A5838" />
        <path d="M311 213h12v-1.2h-12Z" fill="#D8C4A0" stroke="#6A5838" strokeWidth={0.3} />
        <path d="M312.6 211.8q1.2 -2.6 2.4 0Z M319 211.8q1.2 -2.6 2.4 0Z" fill="#F4F0E8" />
        <path d="M316.2 211.8v-3q-.6 -1 .4 -1.6v-.8h.8v.8q1 .6 .4 1.6v3Z" fill="#F0ECE4" stroke="#8A8070" strokeWidth={0.2} />
        {/* Incensário de bronze na varanda, diante do quarto, com a fumaça das rezas subindo pela sudare. */}
        <path d="M336 218l1 -3M344 218l-1 -3" stroke="#3A2E22" strokeWidth={0.8} />
        <path d="M334 215q0 -5 6 -5q6 0 6 5Z" fill="#6A5634" stroke="#2A2018" strokeWidth={0.4} />
        <path d="M336 210q4 -3 8 0M340 207.6v-1.2" fill="none" stroke="#6A5634" strokeWidth={0.8} />
        <path d="M341 211q3 1 4 4" fill="none" stroke="#C8B080" strokeWidth={0.4} opacity={0.7} />
        <g className="seiryoden-incense" fill="none" stroke="#B8B0C0" strokeWidth={0.7} strokeLinecap="round">
          {[0, 1, 2].map((k) => <path key={k} d={`M340 206q-3 -5 0 -10q3 -5 0 -10q-3 -5 0 -9`} style={{ '--i': k } as CSSProperties} />)}
        </g>
        {/* O biombo do mar bravo (araumi no shōji) no canto da varanda: ondas a nanquim e o pernalta levando o
            braçudo nos ombros, que pesca com os braços compridos. */}
        <path d="M484 218V194h18v24" fill="#1A1416" />
        <path d="M485.4 195.4h15.2v21.2h-15.2Z" fill="#D8CCB0" opacity={0.85 * room / 0.8} />
        <path d="M486 214q2 -3 4 0t4 0t4 0M486 210q2 -3 4 0t4 0t4 0M486 206q2.4 -3.4 5 0q2 2 4 -1" fill="none" stroke="#4A5868" strokeWidth={0.5} />
        <path d="M491 212l1 -8M494 212l-1 -8M492 204l1 -3M493 201a1 1 0 1 0 .1 0M492 203.4l-3 4l-1 3M494 203.4l3 4l1 4" fill="none" stroke="#2A2020" strokeWidth={0.4} />
        <path d="M498 211q0.6 -0.8 1.2 0" fill="none" stroke="#2A2020" strokeWidth={0.4} />
        <path d="M178 212H502M178 218H502" stroke="#5A463A" strokeWidth={1.2} />
        {samples(32).map((u, k) => <path key={k} d={`M${num(178 + u * 324)} 212V218`} stroke="#5A463A" strokeWidth={1} />)}
        {/* Postes dos remates ao pé do corrimão e os remates de bronze, com o luar na face direita do botão. */}
        <path d="M294 248V240M386 248V240" stroke="#4A3A30" strokeWidth={2.4} />
        {GIBOSHI.map(([x, y]) => (
          <g key={x}>
            <path d={`M${x - 2} ${y}v-3q-1 -1 0 -2.4q2 -2.4 2 -4.6q0 2.2 2 4.6q1 1.4 0 2.4v3Z`} fill="#7A5E34" stroke="#3A2A18" strokeWidth={0.4} />
            <path d={`M${x + 0.6} ${y - 9.6}q1.4 2 1.4 3.4`} fill="none" stroke="#E0C890" strokeWidth={0.5} opacity={0.7} />
            <path d={`M${x - 2} ${y - 1.6}h4`} stroke="#3A2A18" strokeWidth={0.5} />
          </g>
        ))}
        <path d={STAIRS} fill="#4E3E34" />
        <path d={STEPS} stroke="#2E241E" strokeWidth={0.8} />
        <path d="M306 212L294 248M374 212L386 248" stroke="#5A463A" strokeWidth={1.6} />
        <Gohei x={288} />
        <Gohei x={392} />

        {/* Telhado de casca de hinoki em irimoya: águas, empena, cumeeira, beiral curvo e as pontas dos caibros. */}
        <path d={ROOF} fill="url(#seiryoden-roof)" />
        <g clipPath="url(#seiryoden-roof-clip)">
          <path d={BARK} fill="none" stroke="#100C12" strokeWidth={0.6} opacity={0.7} />
          <path d={shift(BARK, 0.8)} fill="none" stroke="#6A6070" strokeWidth={0.4} opacity={0.35} />
          <path d={ROOF} fill="url(#seiryoden-roof-shade)" />
          <ellipse cx="480" cy="148" rx="80" ry="22" fill="url(#seiryoden-sheen)" />
        </g>
        <path d={GABLE} fill="#241E26" />
        <path d={UPPER_BARK} stroke="#100C12" strokeWidth={0.6} opacity={0.7} />
        <path d={shift(UPPER_BARK, 0.8)} stroke="#6A6070" strokeWidth={0.4} opacity={0.35} />
        <path d={GABLE} fill="url(#seiryoden-roof-shade)" />
        <path d="M252 134L274 112H406L428 134" fill="none" stroke="#6A5E58" strokeWidth={1.4} />
        <path d="M406 112L428 134" fill="none" stroke="#A89CA8" strokeWidth={0.6} opacity={0.6} />
        <path d={RIDGE} fill="#120E14" />
        <path d="M262 104H418Q430 102 444 106" fill="none" stroke="#8A8098" strokeWidth={0.8} opacity={0.7} />
        {/* Curado, dois corvos pousam na cumeeira ao amanhecer. */}
        {cured && [[282, 1], [404, -1]].map(([x, s]) => (
          <g key={x} transform={`translate(${x} 103) scale(${s} 1)`} fill="#0E0C12">
            <path d="M-5 0q1 -4 5 -4q3 0 4 2l3 .4l-3 1q-1 3 -5 3l-4 2Z" />
            <path d="M-1 2v2M1 2v2" stroke="#0E0C12" strokeWidth={0.4} />
            <circle cx="2.4" cy="-2.6" r="0.4" fill="#8A8098" />
          </g>
        ))}
        <path d={EAVE} fill="#241E24" />
        {/* Sinetas de bronze (fūtaku) nas pontas erguidas do beiral, balançando ao vento. */}
        {[[142, 172], [538, 172]].map(([x, y]) => (
          <g key={x} className="seiryoden-shide" style={{ transformOrigin: `${x}px ${y}px` }}>
            <path d={`M${x} ${y}v3`} stroke="#3A3028" strokeWidth={0.5} />
            <path d={`M${x - 2} ${y + 7}q0 -4 2 -4q2 0 2 4Z`} fill="#6A5634" stroke="#2A2018" strokeWidth={0.3} />
            <path d={`M${x} ${y + 7}v2.4M${x - 1} ${y + 9.4}h2v2.4h-2Z`} stroke="#3A3028" strokeWidth={0.4} fill="#C8B080" />
          </g>
        ))}
        <path d={KOBA} fill="none" stroke="#0C0A0E" strokeWidth={0.6} opacity={0.8} />
        <path d="M146 166Q160 176 200 174H480Q520 176 534 166" fill="none" stroke="#5A5060" strokeWidth={0.5} opacity={0.7} />
        <path d="M480 174Q520 176 534 166" fill="none" stroke="#8A8098" strokeWidth={0.8} opacity={0.6} />
        <path d={samples(40).map((u) => `M${num(160 + u * 360)} 181v2.4`).join('')} stroke="#4A4048" strokeWidth={1.4} />
        <Lantern x={224} />
        <Lantern x={456} out={wither === 3 && !cured} />
        {lure && (
          <g filter="url(#seiryoden-wisp)" fill="#1C1729" stroke="#6A6286" strokeWidth={0.8} strokeOpacity={0.4}>
            <path className="seiryoden-wisp" d="M426 104C436 102 444 104 440 110C434 118 418 118 410 124C402 130 394 128 388 132C396 124 404 120 412 114C418 110 422 108 426 104Z" opacity={0.7} />
            {[[402, 122, 6], [390, 128, 4.5], [414, 116, 5]].map(([x, y, r], k) => (
              <circle key={k} className="seiryoden-puff" cx={x} cy={y} r={r} opacity={0.55} style={{ '--i': k } as CSSProperties} />
            ))}
          </g>
        )}

        {/* Cerejeira à esquerda do salão e tangerineira à direita. */}
        <path d={SAKURA_BRANCHES} fill="none" stroke="#2A1E1A" strokeWidth={4} strokeLinecap="round" />
        <path d="M70 286C69 270 72 254 68 240" fill="none" stroke="#2A1E1A" strokeWidth={8} strokeLinecap="round" />
        <path d="M72 282C71 270 73 258 70 246M66 276C65 266 67 256 65 248" fill="none" stroke="#3E2E28" strokeWidth={0.8} />
        {/* Luar no lado direito do tronco e dos galhos. */}
        <path d="M73 284C72 270 75 254 71 240M69 222C81 212 93 204 105 188M68 216C66 200 72 186 68 170" fill="none" stroke="#6A5A68" strokeWidth={0.8} opacity={0.7} />
        <g filter="url(#seiryoden-haze)" opacity={LEFT[wither] * 0.45}>
          {CLUSTERS.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill={tones[2]} />)}
        </g>
        {BLOSSOMS.slice(0, Math.round(BLOSSOMS.length * LEFT[wither])).map(([x, y, r, tone], k) => <path key={k} d={flower(x, y, r, k * 37)} fill={tones[tone]} opacity={0.9} />)}
        {BLOSSOMS.slice(0, Math.round(BLOSSOMS.length * LEFT[wither])).map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r * 0.22} fill={wither < 2 ? '#B0606E' : '#4A3430'} opacity={0.8} />)}
        <path d="M628 272C627 252 630 232 628 214M628 236C618 228 610 222 604 212M628 228C638 220 648 214 656 204" fill="none" stroke="#2A1E1A" strokeWidth={5} strokeLinecap="round" />
        {CROWN.map(([x, y, rx, ry], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} fill="#16261A" />)}
        {LEAVES.slice(0, Math.round(LEAVES.length * LEFT[wither])).map(([x, y, r, a], k) => <ellipse key={k} cx={x} cy={y} rx={r} ry={r * 0.45} fill={y < 190 ? leaves[0] : k % 3 === 0 ? leaves[1] : leaves[2]} transform={`rotate(${num(a)} ${num(x)} ${num(y)})`} />)}
        {FRUITS.slice(DROPPED[wither]).map(([x, y], k) => (
          <g key={k}>
            <circle cx={x} cy={y} r="2.8" fill="#E89A3A" />
            <circle cx={x + 0.8} cy={y - 0.8} r="0.9" fill="#FFD08A" />
          </g>
        ))}

        {/* O tora-tsugumi, o pássaro de verdade cujo assobio fino de noite o povo tomava pelo canto do Nue: dourado, com
            escamas pretas em meia-lua, num galho que sai do alto da tangerineira. Bica e olha em volta, foge no ataque e
            volta depois. */}
        <path d="M622 166Q626 158 633 152" fill="none" stroke="#2A1E1A" strokeWidth={1} strokeLinecap="round" />
        <path d="M626 158.6q-3 -2 -5 -1q2 2 5 1Z M629 155.6q1 -3.4 3.4 -4q-.4 2.6 -3.4 4Z" fill="#1E3424" />
        <g key={`thrush${event?.id}`} ref={steadyLoops} className={event ? `seiryoden-${event.kind}` : undefined}>
          <g transform="translate(631 150.6) scale(0.42)">
            <g className="seiryoden-thrush">
              <path d="M-6 3l-6 3l1 1.6l6 -2" fill="#3A2A18" />
              <path d="M-7 3Q-5 -3 1 -3Q5 -2 4 3Q0 7 -7 3Z" fill="#A88440" stroke="#2A1E10" strokeWidth={0.4} />
              <path d="M-4 0q1 1 2 0M-2 2.4q1 1 2 0M0 0q1 1 2 0M1.2 3.4q1 1 2 0M-4.6 3q1 1 2 0" fill="none" stroke="#1A120A" strokeWidth={0.6} />
              <path d="M-5.4 0.4q4 -2.4 8.4 1" fill="none" stroke="#5A4020" strokeWidth={1} opacity={0.7} />
              <path d="M-6 3.4q4 3 9 .6" fill="none" stroke="#E8D8A8" strokeWidth={0.6} opacity={0.6} />
              <path d="M-1 5v3.6M1 5v3.6M-2 8.6h2.4M0 8.6h2.4" stroke="#6A5034" strokeWidth={0.6} />
              <g className="seiryoden-peck">
                <circle cx="4" cy="-4" r="2.6" fill="#A88440" stroke="#2A1E10" strokeWidth={0.4} />
                <path d="M6.2 -4.6l2.4 .8l-2.4 .5Z" fill="#3A2A18" />
                <circle cx="4.8" cy="-4.6" r="0.7" fill="#0A0808" />
                <circle cx="5" cy="-4.9" r="0.25" fill="#F4EEE2" />
                <path d="M2.4 -2.6q1.2 1 2.4 0M2 -5.4q1 .8 2 0" fill="none" stroke="#1A120A" strokeWidth={0.5} />
              </g>
            </g>
          </g>
        </g>

        {PETALS.map(([x, y], k) => <ellipse key={k} className="seiryoden-petal" cx={x} cy={y} rx="2.2" ry="1.3" fill={tones[1]} style={{ '--i': k } as CSSProperties} />)}

        {/* Areia branca rastelada, mais escura ao fundo, com os sulcos pegando o luar. */}
        <path d="M0 248H680V330H0Z" fill="url(#seiryoden-ground)" />
        {RAKES.map((y, k) => (
          <g key={y} opacity={0.25 + k * 0.04}>
            <path d={`M0 ${y}C120 ${y - 2} 240 ${y + 2} 340 ${y}S560 ${y - 2} 680 ${y}`} fill="none" stroke="#5E5850" strokeWidth={0.7} />
            <path d={`M0 ${y + 0.9}C120 ${y - 1.1} 240 ${y + 2.9} 340 ${y + 0.9}S560 ${y - 1.1} 680 ${y + 0.9}`} fill="none" stroke="#F2ECDF" strokeWidth={0.5} />
          </g>
        ))}
        {/* O riacho rente à base do salão, com o reflexo da lua (alta à direita), das fogueiras e das lanternas tremendo,
            as marolas correndo e as pétalas levadas pela água. */}
        <path d={BROOK} fill="url(#seiryoden-brook)" />
        <path d={BROOK_TOP} fill="none" stroke="#2A2630" strokeWidth={1} />
        <path d={BROOK_LIP} fill="none" stroke="#F2ECDF" strokeWidth={0.6} opacity={0.6} />
        {RIPPLES.map(([x, y, w], k) => <path key={k} className="seiryoden-ripple" d={`M${x} ${y}h${w}`} stroke="#8A90B8" strokeWidth={0.4} strokeLinecap="round" style={{ '--i': k } as CSSProperties} />)}
        {!cured && (
          <>
            <ellipse className="seiryoden-glitter" cx="566" cy="253.2" rx="14" ry="0.8" fill="#E8E4F4" opacity={0.5} />
            <ellipse className="seiryoden-glitter" cx="586" cy="254.6" rx="7" ry="0.6" fill="#E8E4F4" opacity={0.35} style={{ animationDelay: '-0.7s' }} />
          </>
        )}
        {[140, 548].map((x) => <ellipse key={x} className="seiryoden-glitter" cx={x} cy="254" rx="6" ry="0.7" fill="#FFB060" opacity={0.45} />)}
        {[300, 456].map((x) => <ellipse key={x} className="seiryoden-glitter" cx={x} cy="253" rx="3" ry="0.5" fill="#FFC870" opacity={0.35} />)}
        {PEBBLES.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.5} fill="#8A8488" stroke="#3A3640" strokeWidth={0.3} />)}
        {BROOK_PETALS.slice(0, 2 + wither).map((y, k) => (
          <ellipse key={k} className="seiryoden-float" cx={60 + k * 96} cy={y} rx="1.4" ry="0.6" fill={tones[k % 3]} style={{ '--i': k } as CSSProperties} />
        ))}
        {/* Sombra do salão deitada na areia e na água pela lua, que está alta à direita; de manhã ela cai para trás do salão. */}
        {!cured && <path d="M184 250H496L470 266H158Z" fill="#2A2630" opacity={0.2} filter="url(#seiryoden-soft)" />}
        {/* Ao pé da escada, a laje de pedra que passa sobre o riacho serve de pedra de descalçar: a água abre nas pontas,
            há musgo, rachaduras e pétalas pousadas nela. */}
        <path d="M324 249.4h32l2 2v4l-2 2h-32l-2 -2v-4Z" fill="#7A7478" stroke="#3A3640" strokeWidth={0.5} />
        <path d="M324 249.4h32M322 251.4h36" stroke="#C8C2C4" strokeWidth={0.5} opacity={0.8} />
        <path d="M326 257.4h28l-2 1.2h-24Z" fill="#141826" opacity={0.6} />
        <path d="M330 251.6l2.6 3.2l3.6 .8M346 251.4l-1.6 3.6" fill="none" stroke="#4A4448" strokeWidth={0.4} />
        <path d="M324 257q5 -1.2 10 0M350 257q3 -.8 6 0" fill="none" stroke="#3E4A2A" strokeWidth={0.8} opacity={0.7} />
        <path d="M321 252q-4 1.4 -9 1.4M321 255.6q-5 1 -11 .6M359 252q4 1.4 8 1.6M359 255.6q5 .8 10 .4" fill="none" stroke="#8A90B8" strokeWidth={0.4} opacity={0.6} />
        <ellipse cx="338.6" cy="252.6" rx="1.4" ry="0.7" fill={tones[0]} transform="rotate(20 338.6 252.6)" />
        <ellipse cx="327.4" cy="253.4" rx="1.2" ry="0.6" fill={tones[1]} />
        {/* O par de sapatos de laca negra (asagutsu) deixado na laje por quem subiu ao salão. */}
        {[333, 344].map((x) => (
          <g key={x}>
            <path d={`M${x - 3.6} 250.4q0 -2.8 3.6 -2.8q3.6 0 3.6 2.8Z`} fill="#141016" />
            <path d={`M${x - 2} 248.6q2 -1 4 0`} fill="none" stroke="#6A6070" strokeWidth={0.4} />
          </g>
        ))}
        {/* Uma rã (kawazu, o bicho da primavera) na ponta da laje, inflando o papo; pula para longe quando o Nue ataca. */}
        <g key={`frog${event?.id}`} ref={steadyLoops} className={event ? `seiryoden-${event.kind}` : undefined}>
          <g className="seiryoden-frog">
            <path d="M351 251q0 -3 3 -3.2q3 .2 3 3.2Z" fill="#4A5A34" stroke="#1E2414" strokeWidth={0.3} />
            <circle cx="355.6" cy="248" r="0.7" fill="#6A7A44" stroke="#1E2414" strokeWidth={0.2} />
            <circle className="seiryoden-croak" cx="356.4" cy="250" r="0.9" fill="#C8C8A0" />
            <path d="M350.6 251l-1.4 .2M357 251l1 .2" stroke="#4A5A34" strokeWidth={0.5} />
          </g>
        </g>
        {GRAINS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.6" fill={k % 2 ? '#F4EEE2' : '#6E685E'} opacity={0.5} />)}
        {/* O rastelado desmanchado pela luta, mais a cada faixa. */}
        {SCUFFS.slice(0, wither * 5).map(([x, y, r], k) => (
          <g key={k}>
            <ellipse cx={num(x)} cy={num(y)} rx={num(r)} ry={num(r * 0.3)} fill="#8A847A" opacity={0.35} />
            <path d={`M${num(x - r)} ${num(y - r * 0.3)}q${num(r)} ${num(-r * 0.3)} ${num(r * 2)} 0`} fill="none" stroke="#F4EEE2" strokeWidth={0.6} opacity={0.6} />
          </g>
        ))}
        {/* Ofuda arrancados dos pilares pelo vento da luta, largados na areia. */}
        {BLOWN.slice(0, Math.max(0, wither - 1) * 2).map(([x, y, a]) => (
          <g key={x} transform={`rotate(${a} ${x} ${y})`}>
            <path d={`M${x - 2} ${y - 6}h4v12h-4Z`} fill="#E8E2D4" stroke="#8A8070" strokeWidth={0.3} />
            <circle cx={x} cy={y - 3.6} r="1" fill="#B0302A" />
            <path d={`M${x} ${y - 1.6}v5M${x - 1} ${y + 0.6}h2`} stroke="#2A2420" strokeWidth={0.4} />
          </g>
        ))}
        {FALLEN.slice(0, 14 + wither * 10).map(([x, y, a], k) => <ellipse key={k} cx={x} cy={y} rx="1.8" ry="1" fill={tones[k % 3]} opacity={0.7} transform={`rotate(${num(a)} ${num(x)} ${num(y)})`} />)}
        {/* Tangerinas caídas, apodrecendo na areia. */}
        {ROTTEN.slice(0, DROPPED[wither]).map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="2.8" ry="2" fill={k % 2 ? '#8A5A28' : '#5E3E1E'} />)}
        <Bamboo x={246} wither={wither} />
        <Bamboo x={434} wither={wither} />
        {/* As flechas que erraram o Nue, cravadas tortas na areia. */}
        {STUCK.slice(0, wither * 2).map(([x, y, a]) => <StuckArrow key={x} x={x} y={y} a={a} />)}
        {/* Névoa rente ao chão, entre o salão e o pátio. */}
        {MIST.map(([x, y, r], k) => <ellipse key={k} className="seiryoden-mist" cx={x} cy={y} rx={r} ry={r * 0.12} fill="url(#seiryoden-mist)" style={{ '--i': k } as CSSProperties} />)}
        {/* Na cura, o sol que nasce atrás de quem olha aquece tudo o que está de frente, a fachada do salão mais que o resto. */}
        {cured && (
          <g className="seiryoden-dawn" fill="#FFB27A">
            <rect y="120" width={W} height="210" fill="url(#seiryoden-morning)" />
            <rect x="190" y="176" width="300" height="74" opacity={0.12} />
          </g>
        )}
        <Fire x={140} />
        <Fire x={548} />
      </g>
    </g>
  )
}
