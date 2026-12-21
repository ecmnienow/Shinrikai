import { noise, num, samples, useDef } from '../../battle/art'
import type { Garden } from './layout'

/*
 * Seiryōden à direita, visto de frente: o beiral de casca de cipreste (hiwadabuki) com a borda grossa em camadas e os
 * caibros duplos (futanoki) por baixo, o forro escuro do beiral, a terça (keta) sobre os suportes em barco
 * (funahijiki), a viga de cabeça (kashira-nuki) com as ferragens douradas, os pilares redondos de hinoki, o salão aceso
 * atrás da sudare (biombo kichō, o mar bravo do Araumi no shōji, o byōbu dourado e o candeeiro tōdai), o assoalho
 * elevado (sunoko) com o guarda-corpo de giboshi, a escada (kizahashi) que desce ao jardim e, por baixo, os pés sobre
 * as pedras de fundação.
 *
 * A lua vem do alto à esquerda: toda face voltada para a esquerda e para cima recebe um fio frio; as faces à direita
 * dos pilares e o que olha para dentro recebem o reflexo quente do salão enquanto ele está aceso (hall). As luzes
 * (hall, lamp e as lanternas) se apagam com o vento, e tudo que é quente segue elas.
 */

// Beirada de baixo do telhado, quase reta: y em cada x da frente.
const eaveY = (x: number) => 40 - (x - 436) * 0.0866
const eave = (o: number) => `M436 ${num(40 - o)}Q560 ${num(30 - o)} 690 ${num(18 - o)}`

const PILLARS = [456, 492, 586, 676]
const BAYS: [number, number][] = [[460, 487], [497, 581], [591, 671]]
const ROOF = 'M436 40Q560 30 690 18V0H436Z'
// Borda grossa do hiwadabuki: as lâminas de casca empilhadas aparecem no corte como finas camadas.
const KOBA = 'M436 40Q560 30 690 18V11Q560 23 436 33Z'
const KOBA_LAYERS = [1.2, 2.3, 3.4, 4.5, 5.6].map(eave).join('')
// Fiadas de casca no telhado, mais juntas ao subir (perspectiva), e as emendas desencontradas de uma fiada para outra.
const ROWS = [10, 14.5, 18.6, 22.4, 26, 29.4, 32.6, 35.6].map(eave).join('')
const SEAMS = [7, 10, 14.5, 18.6, 22.4, 26, 29.4, 32.6].flatMap((o, k) => samples(Math.round(26 - k * 1.4)).map((u, n) => {
  const x = 436 + u * 254 + (noise(k * 31 + n) - 0.5) * 6 + (k % 2) * 4
  return `M${num(x)} ${num(eaveY(x) - o)}v${num(-3.2 + k * 0.2)}`
})).join('')
// Lascas soltas da casca, claras onde o luar pega.
const BARK_FLAKES = samples(34).map((u, n) => {
  const x = 440 + u * 246
  const o = 8 + noise(n + 600) * 26
  return `M${num(x)} ${num(eaveY(x) - o)}l${num(2 + noise(n + 640) * 3)} ${num(-0.3)}`
}).join('')
// Forro do beiral, do corte do telhado até a viga, e o caibro voador (hiendaruki, quadrado) e o de baixo (jidaruki,
// redondo, desencontrado meio passo) com o fundo fugindo para dentro.
const SOFFIT = 'M436 40Q560 30 690 18V48H436Z'
const UPPER = samples(18).map((u) => 440 + u * 244)
const LOWER = UPPER.slice(0, -1).map((x, k) => (x + UPPER[k + 1]) / 2)
const RAFTERS = UPPER.map((x) => `M${num(x)} ${num(eaveY(x))}v5`).join('')
const RAFTER_FACES = UPPER.map((x) => `M${num(x - 1.4)} ${num(eaveY(x) + 0.6)}h2.8`).join('')
const ROUND_RAFTERS = LOWER.map((x) => `M${num(x)} ${num(eaveY(x) + 6)}v3.6`).join('')
const RAFTER_RUNS = LOWER.map((x) => `M${num(x)} ${num(eaveY(x) + 9.6)}L${num(x - 5)} 40`).join('')
// Suporte em forma de barco sobre cada pilar, segurando a terça.
const funahijiki = (x: number) => `M${x - 15} 48C${x - 14} 45 ${x - 10} 43.6 ${x - 5} 43.6H${x + 5}C${x + 10} 43.6 ${x + 14} 45 ${x + 15} 48Z`

// Ferragem dourada (kazari kanagu) cobrindo a junta do pilar com a viga e o pé dele no assoalho, com os pregos.
const kanagu = (x: number, y: number, h: number) => `M${x - 6} ${y}H${x + 6}V${y + h}H${x - 6}Z`
const KANAGU_NAILS = PILLARS.flatMap((x) => [[x - 3, 51.5], [x + 3, 51.5], [x - 3, 207.5], [x + 3, 207.5]]).map(([x, y]) => `M${x} ${y}h.01`).join('')
// Veio do hinoki: linhas finas levemente onduladas ao longo de cada pilar.
const grain = (x: number) => [-2.6, -0.4, 1.8].map((d, k) => `M${num(x + d)} 58C${num(x + d + 0.6)} ${90 + k * 7} ${num(x + d - 0.6)} 140 ${num(x + d + 0.3)} ${180 + k * 6}`).join('')

// Sudare: ripas na horizontal, os fios de amarração na vertical, a borda de brocado e as borlas vermelhas.
const sudareSlats = ([a, b]: [number, number], bottom: number) => samples(Math.round((bottom - 60) / 3)).map((u) => `M${a} ${num(60 + u * (bottom - 60))}H${b}`).join('')
const sudareThreads = ([a, b]: [number, number], bottom: number) => samples(Math.max(2, Math.round((b - a) / 9))).slice(1, -1).map((u) => `M${num(a + u * (b - a))} 63V${bottom}`).join('')
const tornEdge = ([a, b]: [number, number]) => `M${a} 60H${b}V${136}L${b - 10} 150L${b - 22} 132L${b - 36} 158L${b - 50} 138L${a + 26} 152L${a + 12} 134L${a} 146Z`
// Sombra do kichō que a luz de dentro projeta na sudare do vão do meio.
// Ripas soltas pendendo do rasgo (pontas do tornEdge), com os fios de amarração partidos enrolando.
const tornSlats = ([a, b]: [number, number]) => `M${b - 10} 150l-2.4 13M${b - 12} 148.6l1 9M${b - 36} 158l1.6 15M${b - 33} 156l-1 8M${a + 26} 152l-1.2 11M${a + 12} 134l2 10`
const tornThreads = ([a, b]: [number, number]) => `M${b - 22} 132c1 4 -2 6 0 9c1.6 2 -1 4 0.4 6M${b - 50} 138c-1 3 2 5 0 8M${a + 18} 143c1.4 3 -1.6 5 0.2 8`
// Garras da raposa (≤25%) nos pilares do meio: três sulcos paralelos com a madeira clara à mostra e as farpas.
const CLAWS: [number, number][] = [[492, 120], [586, 146]]
const claws = ([x, y]: [number, number]) => [-2.6, 0, 2.6].map((d, k) => `M${x - 4 + d} ${y + k}C${x - 1 + d} ${y + 8 + k} ${x + 1 + d} ${y + 16 + k} ${x + 3 + d} ${y + 26 + k}`).join('')
const splinters = ([x, y]: [number, number]) => [-2.6, 0, 2.6].map((d, k) => `M${x + 3 + d} ${y + 26 + k}l1.4 2.4M${x - 4 + d} ${y + k}l-1.2 -1.6`).join('')
// Folhas de bordo que o vento já jogou no sunoko e nos degraus (x, y, giro, cor), mais a cada faixa.
const STRAY = Array.from({ length: 14 }, (_, k): [number, number, number, string] => {
  const onStairs = k % 3 === 0
  return [onStairs ? 596 + noise(k + 800) * 40 : 462 + noise(k + 800) * 214, onStairs ? 216 + Math.floor(noise(k + 810) * 6) * 9 - 7.6 : 202.6, noise(k + 820) * 360, ['#B8321F', '#D86A2A', '#8A2A1C'][k % 3]]
})
const strayLeaf = (x: number, y: number) => `M${num(x)} ${num(y)}m-2.4 0l1 -1.4l1.4 .4l1.4 -.4l1 1.4l-1.6 .4Z`
// Face lateral do salão, voltada para a lua, fugindo em perspectiva: y em x sobre a linha que no canto de trás (x 438)
// está em y. As colunas da treliça se apertam para o fundo.
const sy = (x: number, y: number) => y - ((x - 438) * 4) / 14
const side = (y0: number, y1: number) => `M438 ${y0}L452 ${num(sy(452, y0))}V${num(sy(452, y1))}L438 ${y1}Z`
const SIDE = side(61, 208)
// Shitomido: a metade de baixo fica presa (treliça laqueada sobre a tábua), a de cima está erguida e mostra o vão escuro
// com a sudare de dentro; a travessa (nageshi) separa as duas.
const OPENING = side(61, 132)
const RAIL = side(132, 136)
const LOWER_PANEL = side(136, 208)
const SIDE_COLUMNS = [439.8, 441.8, 444, 446.4, 449, 451.6]
const SIDE_BARS = samples(13).slice(1, -1).map((u) => 136 + u * 72)
const SIDE_GRID = [...SIDE_BARS.map((y) => `M438 ${num(y)}L452 ${num(sy(452, y))}`), ...SIDE_COLUMNS.map((x) => `M${x} ${num(sy(x, 136))}V${num(sy(x, 208))}`)].join('')
const SIDE_GRID_LIT = [...SIDE_BARS.map((y) => `M438 ${num(y - 0.7)}L452 ${num(sy(452, y) - 0.7)}`), ...SIDE_COLUMNS.map((x) => `M${x - 0.6} ${num(sy(x, 136))}V${num(sy(x, 208))}`)].join('')
const INNER_SUDARE = samples(16).slice(1, -1).map((u) => `M440 ${num(70 + u * 56)}L452 ${num(sy(452, 70 + u * 56))}`).join('')
// Canto do telhado: a água lateral (voltada para a lua) subindo até a cumeeira fora do quadro, a borda que se revira
// na ponta (sori), o forro do canto, a ponta da viga de canto (sumigi) com o capuz dourado e o sino de vento (fūtaku)
// pendurado nela, com o badalo e a palheta que o vento empurra.
const CORNER = 'M436 40C430 39.6 425 37.4 420.6 34C418.6 32.6 417.2 30.6 416.6 28.4L431 0H436Z'
const CORNER_KOBA = 'M436 40C430 39.6 425 37.4 420.6 34C418.6 32.6 417.2 30.6 416.6 28.4L419.4 23.4C420 25.6 421.4 27.6 423.4 29C427.6 32 431.6 33.6 436 34Z'
const CORNER_ROWS = [0.22, 0.42, 0.6, 0.78].map((u) => `M436 ${num(34 - 34 * u)}Q${num(426 + 6 * u)} ${num(32 - 30 * u)} ${num(419.4 + 13 * u)} ${num(23.4 - 23.4 * u)}`).join('')
const CORNER_SOFFIT = 'M436 40C430 39.6 425 37.4 420.6 34L436 48Z'
const FUTAKU = 'M418.2 38.6H421.8L423 44.6H417Z'
const FUTAKU_TONGUE = 'M420 44.6V47.4M418.6 47.4H421.4L421 52.6H419Z'
// A metade de cima, erguida para fora e presa ao gancho do beiral: vê-se a tábua de baixo, na sombra, e a borda ao luar.
const RAISED = 'M438 61L452 57L441 47L425 51.4Z'
const RAISED_EDGE = 'M425 51.4L441 47L441.4 48.4L425.4 52.8Z'
const RAISED_GRAIN = [0.25, 0.5, 0.75].map((u) => `M${num(438 - 13 * u)} ${num(61 - 9.6 * u)}L${num(452 - 11 * u)} ${num(57 - 10 * u)}`).join('')
const SIDE_FLOOR = 'M442 204.6L452 201.6V216L442 217.4Z'
const KICHO_SILHOUETTE = 'M512 107H566V110H540V148H538V110H512ZM514 111H526V148H514ZM528 111H537V148H528ZM541 111H554V148H541ZM556 111H566V148H556Z'

// Assoalho do salão: tábuas que fogem para o fundo (linhas mais juntas no alto).
const floorLines = ([a, b]: [number, number]) => [187.5, 190, 193, 196.6, 201].map((y) => `M${a} ${y}H${b}`).join('')
// Araumi no shōji: o painel do mar bravo de pé no vão estreito, com as ondas e as cristas de espuma.
const WAVES = [156, 163, 170, 177].map((y, k) => `M463 ${y}${[0, 1, 2].map((n) => `q2.2 ${-3 - (k + n) % 2} 4 -0.4q1.6 2 3.4 0.4`).join('')}`).join('')
const FOAM = [[466, 154], [474, 161], [469, 168], [478, 175], [465, 175]].map(([x, y]) => `M${x} ${y}c1 -1.6 2.6 -1.8 3.4 -0.6`).join('')
// Byōbu dourado em sanfona no vão da direita (x de cada dobra), com bordos e o riacho pintados.
const BYOBU = [596, 602, 608, 614, 620, 626, 632]
const BYOBU_MAPLE = [[600, 160], [605, 166], [611, 158], [617, 170], [623, 162], [628, 172], [606, 176]]
// Kichō: o pano de cada faixa (katabira) com as fitas (nobe) e os laços.
const KICHO_PANELS = [[514, 526, 196], [528, 540, 198], [542, 554, 196], [556, 566, 194]]

// Guarda-corpo (kōran): postes com giboshi, o corrimão redondo (hoko-gi), a travessa (hira-geta), a de baixo (jifuku)
// e os pés curtos entre o corrimão e a travessa. Abre no vão da escada.
const RAIL_POSTS = [456, 520, 584, 648]
const RAIL_SPANS: [number, number][] = [[452, 584], [648, 680]]
const STRUTS = RAIL_SPANS.flatMap(([a, b]) => samples(Math.round((b - a) / 16)).slice(1, -1).map((u) => num(a + u * (b - a))))
const giboshi = (x: number, y: number) => `M${x} ${y}C${x - 4.2} ${y - 3} ${x - 3.6} ${y - 8} ${x} ${y - 11}C${x + 3.6} ${y - 8} ${x + 4.2} ${y - 3} ${x} ${y}Z`

// Escada (kizahashi) do sunoko à areia, alargando para baixo; os degraus e os banzos dos lados.
const STEPS = samples(7).slice(1).map((u) => [216 + u * 54, 593 - u * 5, 639 + u * 5])
const STRINGERS = 'M588 206L578 272H586L594 206ZM644 206L654 272H646L638 206Z'
const STAIR_RAILS = 'M584 182L576 258M648 182L656 258'

// Pés sob o assoalho: a fileira da frente sobre pedras de fundação (soseki) e a de trás, mais apagada e menor.
const POSTS = [474, 528, 582, 636]
const BACK_POSTS = [501, 555, 609, 663]
const soseki = (x: number) => `M${x - 8.4} 266C${x - 8.6} 262 ${x - 4} 260.2 ${x} 260.2C${x + 5} 260.2 ${x + 8.8} 262 ${x + 8.4} 266C${x + 6} 268.6 ${x - 6} 268.6 ${x - 8.4} 266Z`

// Tsuri-dōrō: lanterna de bronze pendurada, de seis faces (três à vista), com o telhado de pontas reviradas (warabite),
// o florão (hōju), as janelas de fogo com treliça e os recortes de nuvem no friso de baixo.
const LANTERNS = [539, 633]
const lanternRoof = (x: number) => `M${x - 11} 66.4C${x - 12.6} 65 ${x - 12.4} 63.6 ${x - 11.2} 63.4C${x - 7} 63 ${x - 3} 61 ${x} 58.6C${x + 3} 61 ${x + 7} 63 ${x + 11.2} 63.4C${x + 12.4} 63.6 ${x + 12.6} 65 ${x + 11} 66.4Z`
const lanternBody = (x: number) => `M${x - 7.4} 67H${x + 7.4}L${x + 8.6} 69V81L${x + 7.4} 83H${x - 7.4}L${x - 8.6} 81V69Z`
const lanternWindows = (x: number) => `M${x - 3.6} 69H${x + 3.6}V81H${x - 3.6}ZM${x - 7.6} 69.6L${x - 5} 69V81L${x - 7.6} 80.4ZM${x + 7.6} 69.6L${x + 5} 69V81L${x + 7.6} 80.4Z`
const lanternLattice = (x: number) => `M${x} 69V81M${x - 3.6} 72H${x + 3.6}M${x - 3.6} 75H${x + 3.6}M${x - 3.6} 78H${x + 3.6}M${x - 6.3} 72.2V78.4M${x + 6.3} 72.2V78.4`
const lanternCuts = (x: number) => `M${x - 3} 84.6c.6 -.8 1.6 -.8 2 0M${x + 1} 84.6c.6 -.8 1.6 -.8 2 0`
const lanternChain = (x: number) => samples(3).map((u) => `M${x} ${num(55.4 + u * 1.6)}h.01`).join('')

/** O Seiryōden: o salão aceso atrás da sudare, que o vento sacode e a raposa rasga, e as lanternas que se apagam. */
export function Hall({ g }: { g: Garden }) {
  const def = useDef()
  const { s, lit, hall, lamp, lanterns, wind, exposed } = g
  const warm = hall ? 1 : 0
  return (
    <g>
      <defs>
        <linearGradient id={def.id('garden-wood')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6E5A4C" />
          <stop offset=".18" stopColor="#8C6C4C" />
          <stop offset=".55" stopColor="#6A4E36" />
          <stop offset="1" stopColor={hall ? '#7A5232' : '#3E2E22'} />
        </linearGradient>
        <linearGradient id={def.id('garden-hall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hall ? '#5A3A22' : '#16121C'} />
          <stop offset=".35" stopColor={hall ? '#C88A44' : '#241E2A'} />
          <stop offset=".75" stopColor={hall ? '#F2C06A' : '#2A2230'} />
          <stop offset="1" stopColor={hall ? '#B87638' : '#16121A'} />
        </linearGradient>
        <linearGradient id={def.id('garden-eave')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120C0A" stopOpacity={0.8} />
          <stop offset="1" stopColor="#120C0A" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('seiryo-roof')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8E88AC" stopOpacity={0.32} />
          <stop offset=".45" stopColor="#8E88AC" stopOpacity={0.1} />
          <stop offset="1" stopColor="#0E0A10" stopOpacity={0.35} />
        </linearGradient>
        <linearGradient id={def.id('seiryo-soffit')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120C0C" />
          <stop offset="1" stopColor={hall ? '#4A3020' : '#231A16'} />
        </linearGradient>
        <linearGradient id={def.id('seiryo-under')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#09070C" />
          <stop offset=".7" stopColor="#141219" />
          <stop offset="1" stopColor="#2A2A38" />
        </linearGradient>
        {/* Luz de dentro atravessando a sudare: mais forte no meio de cada vão, perto da altura da lâmpada. */}
        <radialGradient id={def.id('seiryo-sudare-glow')} cy=".7" r=".7">
          <stop offset="0" stopColor="#FFE2A0" stopOpacity={0.7} />
          <stop offset=".6" stopColor="#FFC870" stopOpacity={0.22} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('seiryo-spill')}>
          <stop offset="0" stopColor="#FFC870" stopOpacity={0.4} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('seiryo-hall-shadow')}>
          <stop offset="0" stopColor="#0A0810" stopOpacity={0.55} />
          <stop offset="1" stopColor="#0A0810" stopOpacity={0} />
        </radialGradient>
        {/* Face lateral: o luar mais forte no alto da tábua, apagando para baixo, e a sombra do beiral por cima de tudo. */}
        <linearGradient id={def.id('seiryo-side-moon')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B4B2D8" stopOpacity={0.42} />
          <stop offset=".6" stopColor="#8A88B4" stopOpacity={0.16} />
          <stop offset="1" stopColor="#0C0A14" stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id={def.id('seiryo-side-eave')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A0810" stopOpacity={0.75} />
          <stop offset=".16" stopColor="#0A0810" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('seiryo-side-warm')} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#D8904A" stopOpacity={0.5} />
          <stop offset="1" stopColor="#D8904A" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('seiryo-gold')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F2DC8A" />
          <stop offset=".5" stopColor="#B8923C" />
          <stop offset="1" stopColor="#6E5220" />
        </linearGradient>
        <linearGradient id={def.id('seiryo-bronze')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7E8A6C" />
          <stop offset=".4" stopColor="#5A5A44" />
          <stop offset="1" stopColor="#34362A" />
        </linearGradient>
      </defs>

      {/* Sombra do salão na areia e, enquanto está aceso, a claridade que passa por cima do guarda-corpo. */}
      <ellipse cx="584" cy="268" rx="140" ry="9" fill={def.url('seiryo-hall-shadow')} />
      {hall && <ellipse cx="584" cy="286" rx="120" ry="20" fill={def.url('seiryo-spill')} />}

      {/* Face lateral ao luar: o shitomido em perspectiva, mais claro que a frente, e o lado do assoalho. */}
      <path d={OPENING} fill="#100C14" />
      <path d={OPENING} fill={def.url('seiryo-side-warm')} opacity={warm} />
      <path d={INNER_SUDARE} stroke={hall ? '#9A7A44' : '#2E2A30'} strokeWidth={0.6} opacity={0.6} />
      <path d={LOWER_PANEL} fill="#3A3448" />
      <path d={LOWER_PANEL} fill={def.url('seiryo-side-moon')} />
      <path d={SIDE_GRID} stroke="#0C0A10" strokeWidth={1.1} />
      <path d={SIDE_GRID_LIT} stroke="#B8B6D6" strokeWidth={0.35} opacity={0.55} />
      <path d={RAIL} fill="#4A3A30" />
      <path d={`M438 132L452 ${num(sy(452, 132))}`} stroke="#C8C0D4" strokeWidth={0.6} opacity={0.7} />
      <path d={SIDE} fill={def.url('seiryo-side-eave')} />
      <path d="M438 61V208" stroke="#7A6A64" strokeWidth={2.4} />
      <path d="M437.4 64V207" stroke="#D2CEE4" strokeWidth={0.6} opacity={0.7} />
      <path d={SIDE_FLOOR} fill="#7A6658" />
      <path d="M442 204.6L452 201.6" stroke="#D0C8D8" strokeWidth={0.5} opacity={0.6} />

      {/* Debaixo do assoalho: o escuro, os pés do fundo, a travessa e os pés da frente nas pedras. */}
      <path d="M452 214H680V264H452Z" fill={def.url('seiryo-under')} />
      {/* Pelo vão de baixo se vê a areia do outro lado, ao luar: dá a fundura do salão. */}
      <path d="M452 250C520 248 600 251 680 249V256H452Z" fill="#4A4A62" opacity={0.45} />
      <path d="M452 250.4C520 248.4 600 251.4 680 249.4" stroke="#8A8AA4" strokeWidth={0.5} opacity={0.4} />
      {BACK_POSTS.map((x) => <rect key={x} x={x - 2} y="214" width="4" height="40" fill="#1E1A1E" />)}
      <path d="M452 236H680" stroke="#211A18" strokeWidth={3} />
      <path d="M452 234.6H680" stroke="#4A3E36" strokeWidth={0.6} opacity={0.6} />
      {POSTS.map((x) => (
        <g key={x}>
          <rect x={x - 3} y="214" width="6" height="48" fill="#2E241E" />
          <path d={`M${x - 3} 216V262`} stroke="#8A86A0" strokeWidth={0.8} opacity={0.35} />
          <path d={`M${x + 2.4} 216V262`} stroke="#0C0808" strokeWidth={1.2} opacity={0.5} />
          <path d={soseki(x)} fill="#5E5E6E" />
          <path d={`M${x - 7.6} 264C${x - 7} 261.4 ${x - 3} 260.6 ${x} 260.6C${x + 2} 260.6 ${x + 4} 261 ${x + 5} 261.6`} fill="none" stroke="#A4A4B8" strokeWidth={0.8} opacity={0.7} />
        </g>
      ))}

      {/* Escada do jardim: banzos, degraus com o luar no piso, o espelho no escuro e o corrimão descendo. */}
      <path d={STRINGERS} fill="#4A3828" />
      <path d="M588 206L578 272M644 206L654 272" stroke="#9C8CA0" strokeWidth={0.6} opacity={0.5} />
      {STEPS.map(([y, a, b]) => (
        <g key={y}>
          <rect x={a} y={y - 6} width={b - a} height="6" fill="#3A2C20" />
          <rect x={a} y={y - 7.6} width={b - a} height="1.8" fill="#9C8466" />
          <path d={`M${a} ${y - 7.6}H${b}`} stroke="#C4BCD0" strokeWidth={0.4} opacity={0.6} />
        </g>
      ))}
      {hall && <path d="M594 208H638L652 272H580Z" fill="#FFC870" opacity={0.12} />}
      <path d={STAIR_RAILS} stroke="#5A4330" strokeWidth={2.4} strokeLinecap="round" />
      <path d={STAIR_RAILS} stroke="#A89878" strokeWidth={0.6} opacity={0.6} transform="translate(-0.8 -0.4)" />
      {[576, 656].map((x) => (
        <g key={x}>
          <rect x={x - 2.5} y="256" width="5" height="16" fill="#4E3A28" />
          <path d={giboshi(x, 256)} fill={def.url('seiryo-gold')} stroke="#5A4A2A" strokeWidth={0.5} />
        </g>
      ))}

      {BAYS.map(([a, b], k) => (
        <g key={a}>
          <rect x={a} y="50" width={b - a} height="156" fill={def.url('garden-hall')} />
          {/* Uchi-nageshi: a viga de dentro, em sombra, e o assoalho polido que reflete a luz. */}
          <path d={`M${a} 112H${b}`} stroke="#1A120E" strokeWidth={3} opacity={0.45} />
          <rect x={a} y="186" width={b - a} height="20" fill={hall ? '#8A5A2E' : '#1E1820'} />
          <path d={floorLines([a, b])} stroke={hall ? '#5A3618' : '#100C12'} strokeWidth={0.5} opacity={0.7} />
          {k === 0 && (
            <g>
              {/* Araumi no shōji: o mar bravo pintado em azul sobre o papel, com moldura laqueada e os pés. */}
              <rect x="461.5" y="118" width="24" height="68" fill={hall ? '#9AA8AC' : '#2E3440'} stroke="#140E0E" strokeWidth={1.6} />
              <path d={WAVES} fill="none" stroke={hall ? '#2E5270' : '#1A2232'} strokeWidth={0.9} />
              <path d={FOAM} fill="none" stroke={hall ? '#F4F0E6' : '#4A5060'} strokeWidth={0.7} />
              <path d="M460 188H468M479 188H487" stroke="#140E0E" strokeWidth={2.4} />
            </g>
          )}
          {/* Kichō: o biombo de cortinas de seda em pé no salão, atrás da sudare, com o estrado de tatami atrás. */}
          {k === 1 && (
            <g>
              <rect x="500" y="183" width="78" height="7" fill={hall ? '#B89A5A' : '#2A2622'} />
              <path d="M500 183.6H578" stroke="#ECE4D0" strokeWidth={1.6} />
              <path d="M500 183.6H578" stroke="#1A1414" strokeWidth={1.2} strokeDasharray="1.2 2" />
              <path d="M520 190V183M540 190V183M560 190V183" stroke="#7A6A40" strokeWidth={0.4} opacity={0.7} />
              <g>
                <path d="M512 108H566M539 108V200M516 200H562" stroke="#2A1E1A" strokeWidth={1.4} />
                {KICHO_PANELS.map(([x0, x1, y1]) => (
                  <g key={x0}>
                    <path d={`M${x0} 110H${x1}V${y1}H${x0}Z`} fill={hall ? '#8A2A3A' : '#3A1A22'} />
                    <path d={`M${x0 + 1} 110V${y1}`} stroke="#F2C9A0" strokeWidth={0.5} opacity={hall ? 0.4 : 0.1} />
                    <path d={`M${(x0 + x1) / 2} 110V${y1}`} stroke="#D9AE4E" strokeWidth={0.6} opacity={0.6} />
                    <path d={`M${(x0 + x1) / 2 - 1} 112V${y1 - 18}M${(x0 + x1) / 2 + 1} 112V${y1 - 14}`} stroke="#1A1414" strokeWidth={0.7} opacity={0.7} />
                    <circle cx={(x0 + x1) / 2} cy="126" r="1.4" fill="none" stroke="#C8243A" strokeWidth={0.7} />
                    {[146, 172].map((y) => <circle key={y} cx={(x0 + x1) / 2} cy={y} r="2.6" fill="none" stroke="#E8C8A0" strokeWidth={0.4} opacity={0.4} />)}
                  </g>
                ))}
                <path d="M510.6 108h2.8M564.6 108h2.8" stroke="#D9AE4E" strokeWidth={2.4} />
                <path d="M512 198H522V202H512ZM556 198H566V202H556Z" fill="#140E0E" />
                <path d="M512 198H522M556 198H566" stroke="#7A6A6A" strokeWidth={0.4} />
              </g>
            </g>
          )}
          {k === 2 && (
            <g>
              {/* Byōbu dourado em sanfona: as dobras alternam luz e sombra; bordos e um riacho pintados. */}
              {BYOBU.slice(0, -1).map((x, n) => (
                <path key={x} d={`M${x} ${n % 2 ? 146 : 148}L${x + 6} ${n % 2 ? 148 : 146}V${n % 2 ? 188 : 186}L${x} ${n % 2 ? 186 : 188}Z`} fill={hall ? (n % 2 ? '#B88E3C' : '#E2BC62') : (n % 2 ? '#2A2418' : '#3A3220')} />
              ))}
              <path d="M598 180C606 176 612 182 620 178C626 175 630 179 632 177" fill="none" stroke={hall ? '#4A6A8A' : '#202830'} strokeWidth={1.2} />
              {BYOBU_MAPLE.map(([x, y]) => <path key={x} d={`M${x - 1.2} ${y}l1.2 -1l1.2 1l-1.2 1Z`} fill={hall ? '#A8402A' : '#3A2420'} opacity={0.8} />)}
              <path d="M596 147V187M632 147V187" stroke="#140E0E" strokeWidth={1} />
              {/* Tōdai: pé redondo, haste, prato de óleo com o pavio e a claridade em volta. */}
              {lamp && <circle cx="640" cy="152" r="26" fill={def.url('garden-glow')} className="garden-glow" />}
              <ellipse cx="640" cy="200.5" rx="8" ry="2" fill="#1A1414" />
              <path d="M640 200V158M634.6 166H645.4" stroke="#2A2220" strokeWidth={1.6} />
              <path d="M641 200V158" stroke={lamp ? '#E8A44E' : '#4A4040'} strokeWidth={0.4} />
              <path d="M633 158C635 161 645 161 647 158Z" fill="#2A2220" />
              <path d="M633.6 158H646.4" stroke={lamp ? '#F2C06A' : '#5A4E44'} strokeWidth={0.7} />
              {lamp && <path className="tamamo-flicker" filter={def.url('garden-soft-glow')} d="M640 157C637 153 639 149 640 145C641 149 643 153 640 157Z" fill="#FFD27A" />}
              {lamp && <ellipse cx="640" cy="196" rx="6" ry="1.4" fill="#FFD27A" opacity={0.5} />}
              {!lamp && s < 2 && <circle className="garden-smoke" cx="640" cy="150" r="5" fill={def.url('garden-smoke')} />}
            </g>
          )}
        </g>
      ))}

      {BAYS.map((bay, k) => {
        const torn = exposed && k > 0
        const bottom = torn ? 150 : 148
        const slats = torn ? 132 : bottom
        return (
          <g key={bay[0]} className={wind ? 'garden-sudare' : undefined} style={{ transformOrigin: `${(bay[0] + bay[1]) / 2}px 56px`, animationDelay: `${-k * 0.7}s` }}>
            <path d={torn ? tornEdge(bay) : `M${bay[0]} 60H${bay[1]}V${bottom}H${bay[0]}Z`} fill={hall ? '#C4A86C' : '#7E7A6A'} opacity={0.92} />
            {hall && <rect x={bay[0]} y="60" width={bay[1] - bay[0]} height={slats - 60} fill={def.url('seiryo-sudare-glow')} />}
            {hall && k === 1 && <path d={KICHO_SILHOUETTE} fill="#2A140C" opacity={0.12} />}
            <path d={sudareSlats(bay, slats)} stroke={hall ? '#8A7244' : '#4E4A40'} strokeWidth={0.5} opacity={0.7} />
            <path d={sudareSlats(bay, slats)} stroke="#F2E6C4" strokeWidth={0.3} opacity={0.25} transform="translate(0 -0.8)" />
            <path d={sudareThreads(bay, slats)} stroke="#3A2E1E" strokeWidth={0.4} opacity={0.5} />
            {torn && <path d={tornSlats(bay)} stroke={hall ? '#B89A5E' : '#6E6A5C'} strokeWidth={1.2} strokeLinecap="round" />}
            {torn && <path d={tornThreads(bay)} fill="none" stroke="#3A2E1E" strokeWidth={0.4} />}
            <rect x={bay[0]} y="56" width={bay[1] - bay[0]} height="7" fill="#1A1414" />
            <path d={samples(Math.round((bay[1] - bay[0]) / 7)).map((u) => `M${num(bay[0] + u * (bay[1] - bay[0]))} 59.5h3`).join('')} stroke="#E8E2D4" strokeWidth={2} />
            <path d={`M${bay[0]} 56.6H${bay[1]}`} stroke="#5A4A44" strokeWidth={0.5} />
            <path d={`M${bay[0] + 1.5} 63V${bottom}M${bay[1] - 1.5} 63V${bottom}`} stroke="#1A1414" strokeWidth={3} />
            <path d={`M${bay[0] + 8} 63V${bottom + 22}M${bay[1] - 8} 63V${bottom + 22}`} stroke="#B8322B" strokeWidth={1} opacity={torn ? 0.5 : 1} />
            {/* Gancho (kagi) de bronze que segura o cordão quando a sudare sobe. */}
            <path d={`M${bay[0] + 8} 64.4a1.6 1.6 0 1 1 0.1 0M${bay[1] - 8} 64.4a1.6 1.6 0 1 1 0.1 0`} fill="none" stroke="#D9AE4E" strokeWidth={0.7} />
            <circle cx={bay[0] + 8} cy={bottom + 2} r="2.6" fill="#C8243A" />
            <circle cx={bay[1] - 8} cy={bottom + 2} r="2.6" fill="#C8243A" />
            <path d={`M${bay[0] + 6.4} ${bottom + 3}l-.6 6M${bay[0] + 8} ${bottom + 3.4}v6.4M${bay[0] + 9.6} ${bottom + 3}l.6 6M${bay[1] - 9.6} ${bottom + 3}l-.6 6M${bay[1] - 8} ${bottom + 3.4}v6.4M${bay[1] - 6.4} ${bottom + 3}l.6 6`} stroke="#A81C30" strokeWidth={0.7} />
            <path d={`M${bay[0] + 7} ${bottom + 1}h1M${bay[1] - 9} ${bottom + 1}h1`} stroke="#FFB0A0" strokeWidth={0.8} opacity={0.6} />
          </g>
        )
      })}

      {/* Pilares de hinoki: o luar na face esquerda, o veio, o reflexo quente do salão na direita. */}
      {PILLARS.map((x, k) => (
        <g key={x}>
          <rect x={x - (k ? 5 : 4)} y="38" width={k ? 10 : 8} height="170" fill={def.url('garden-wood')} />
          <path d={grain(x)} fill="none" stroke="#3A2A1E" strokeWidth={0.4} opacity={0.5} />
          <path d={`M${x - (k ? 4.4 : 3.4)} 58V204`} stroke="#B8B6D0" strokeWidth={k ? 0.9 : 1.4} opacity={k ? 0.35 : 0.55} />
          {k > 0 && <path d={`M${x + 4} 60V204`} stroke="#FFB860" strokeWidth={1.4} opacity={0.4 * warm} />}
        </g>
      ))}
      {/* Sombra do beiral sobre a sudare e o salão. */}
      <rect x="452" y="56" width="228" height="34" fill={def.url('garden-eave')} />

      {/* Forro do beiral com os caibros, a terça, os suportes e a viga de cabeça. */}
      <path d={SOFFIT} fill={def.url('seiryo-soffit')} />
      <path d={RAFTER_RUNS} stroke="#3A2C24" strokeWidth={1.6} opacity={0.8} />
      <path d={ROUND_RAFTERS} stroke="#2A1E18" strokeWidth={2.6} strokeLinecap="round" />
      <rect x="436" y="40" width="244" height="4" fill="#2E221C" />
      <path d="M436 40.4H680" stroke="#6E5A4A" strokeWidth={0.5} opacity={0.7} />
      {PILLARS.slice(1).map((x) => (
        <g key={x}>
          <path d={funahijiki(x)} fill="#5A4330" />
          <path d={`M${x - 14} 46.4C${x - 12} 44.4 ${x - 9} 43.8 ${x - 5} 43.8`} fill="none" stroke="#A89480" strokeWidth={0.6} opacity={0.7} />
        </g>
      ))}
      <rect x="436" y="48" width="244" height="8" fill="#5A4330" />
      <path d="M436 48.6H680" stroke="#9C7C5A" strokeWidth={0.7} />
      <path d="M436 55.6H680" stroke="#2A1E16" strokeWidth={0.8} />
      {/* Kibana: o topo cortado da viga que passa do canto, com os anéis do tronco ao luar. */}
      <rect x="436" y="48" width="4" height="8" fill="#8C7460" />
      <path d="M437 50.4h2M437 52.6h2" stroke="#5A4434" strokeWidth={0.4} />

      {/* Ferragens douradas nas juntas dos pilares com a viga e no pé deles. */}
      {PILLARS.map((x) => (
        <g key={x}>
          <path d={kanagu(x, 47.6, 8.8)} fill={def.url('seiryo-gold')} opacity={0.9} />
          <path d={kanagu(x, 204, 7)} fill={def.url('seiryo-gold')} opacity={0.85} />
          <path d={`M${x - 6} 47.8H${x + 6}M${x - 6} 204.2H${x + 6}`} stroke="#FFF2B8" strokeWidth={0.5} opacity={0.7} />
        </g>
      ))}
      <path d={KANAGU_NAILS} stroke="#5A4218" strokeWidth={1.1} strokeLinecap="round" />

      {/* A metade de cima do shitomido, erguida e presa ao gancho de bronze que desce do beiral. */}
      <path d={RAISED} fill="#2A2026" />
      <path d={RAISED_GRAIN} stroke="#14100E" strokeWidth={0.5} opacity={0.8} />
      <path d={RAISED_EDGE} fill="#8C8098" />
      <path d="M425 51.4L441 47" stroke="#DAD6EA" strokeWidth={0.5} opacity={0.7} />
      <path d="M430 41.4V50.2M430 50.2c-1.4 0 -1.6 1.6 -.2 1.8" fill="none" stroke="#C8A44A" strokeWidth={0.7} />
      <circle cx="430" cy="40.6" r="1" fill="none" stroke="#C8A44A" strokeWidth={0.6} />

      {/* Telhado de casca de cipreste: a borda grossa em camadas, as fiadas, as emendas e o luar vindo da esquerda. */}
      <path d={ROOF} fill="#3A2A24" />
      <path d={ROWS} fill="none" stroke="#2A1C18" strokeWidth={1} />
      <path d={ROWS} fill="none" stroke="#6A5044" strokeWidth={0.5} opacity={0.6} transform="translate(0 -0.8)" />
      <path d={SEAMS} stroke="#24180F" strokeWidth={0.5} opacity={0.7} />
      <path d={BARK_FLAKES} stroke="#9A8070" strokeWidth={0.5} opacity={0.45} />
      <path d={ROOF} fill={def.url('seiryo-roof')} />
      <path d={KOBA} fill="#4A362C" />
      <path d={KOBA_LAYERS} fill="none" stroke="#2A1E18" strokeWidth={0.5} opacity={0.8} />
      <path d={eave(7)} fill="none" stroke="#B4A8BC" strokeWidth={0.8} opacity={0.55} />
      <path d={eave(0.3)} fill="none" stroke="#1A100C" strokeWidth={0.8} />
      <path d={RAFTERS} stroke="#2A1E18" strokeWidth={3} />
      <path d={RAFTER_FACES} stroke="#8A7462" strokeWidth={0.6} opacity={0.6} />

      {/* Canto do telhado com a água ao luar, a ponta revirada e o fūtaku. */}
      <path d={CORNER_SOFFIT} fill="#1A1210" />
      <path d="M422 35.4L436 46M426 37.6L436 45" stroke="#3A2C24" strokeWidth={1.4} />
      <path d={CORNER} fill="#56464C" />
      <path d={CORNER_ROWS} fill="none" stroke="#2E2226" strokeWidth={0.8} />
      <path d={CORNER_ROWS} fill="none" stroke="#9A8EA8" strokeWidth={0.4} opacity={0.6} transform="translate(-0.4 -0.6)" />
      <path d="M416.6 28.4L431 0" stroke="#C8C2DA" strokeWidth={0.8} opacity={0.6} />
      <path d={CORNER_KOBA} fill="#4A362C" />
      <path d="M436 34C431.6 33.6 427.6 32 423.4 29C421.4 27.6 420 25.6 419.4 23.4" fill="none" stroke="#C4BACE" strokeWidth={0.7} opacity={0.7} />
      <path d="M419 35.2L422.4 34.6V37.6H419Z" fill={def.url('seiryo-gold')} />
      <g className={wind ? 'garden-swing' : undefined} style={{ transformOrigin: '420.6px 37.6px', animationDelay: '-0.5s' }}>
        <path d="M420.6 37.6V38.6" stroke="#4A4A3A" strokeWidth={0.8} />
        <path d={FUTAKU} fill={def.url('seiryo-bronze')} stroke="#2E3024" strokeWidth={0.4} />
        <path d="M417.6 42.6H422.4" stroke="#2E3024" strokeWidth={0.4} />
        <path d="M418.4 39.2L417.6 44" stroke="#B4C0A0" strokeWidth={0.4} opacity={0.7} />
        <path d={FUTAKU_TONGUE} fill="#5A5A44" stroke="#2E3024" strokeWidth={0.3} transform="translate(0.6 0)" />
      </g>

      {/* Sunoko: a face da borda com os pregos de cabeça dourada e o piso das tábuas com o luar e o reflexo de dentro. */}
      <rect x="452" y="204" width="228" height="12" fill="#6B5038" />
      <rect x="452" y="201.6" width="228" height="3" fill="#8C7058" />
      <path d={samples(57).map((u) => `M${num(452 + u * 228)} 201.6v3`).join('')} stroke="#4A3626" strokeWidth={0.4} />
      <path d="M452 201.8H680" stroke="#C2B8C8" strokeWidth={0.5} opacity={0.6} />
      {hall && <path d="M460 202.4H680" stroke="#FFC870" strokeWidth={1.6} opacity={0.35} />}
      <path d="M452 206H680" stroke="#8C6C4C" strokeWidth={1} />
      <path d="M456 210.4H680" stroke="#E2C06A" strokeWidth={1.2} strokeDasharray="0 11.4" strokeLinecap="round" />
      <path d="M452 215.4H680" stroke="#2A1E16" strokeWidth={1.2} />

      {/* Kōran: travessa de baixo, pés curtos, travessa do meio e o corrimão redondo, aberto na escada. */}
      {RAIL_SPANS.map(([a, b]) => (
        <g key={a}>
          <path d={`M${a} 200H${b}`} stroke="#4E3A28" strokeWidth={2} />
          <path d={STRUTS.filter((x) => Number(x) > a && Number(x) < b).map((x) => `M${x} 182V193`).join('')} stroke="#4E3A28" strokeWidth={2.2} />
          <path d={`M${a} 180H${b}M${a} 194H${b}`} stroke="#5A4330" strokeWidth={3} />
          <path d={`M${a} 179H${b}M${a} 193H${b}`} stroke="#9C7C5A" strokeWidth={0.8} />
          <path d={`M${a} 181.2H${b}`} stroke="#2A1E14" strokeWidth={0.6} opacity={0.7} />
        </g>
      ))}
      {RAIL_POSTS.map((x) => (
        <g key={x}>
          <rect x={x - 2.5} y="176" width="5" height="30" fill="#4E3A28" />
          <path d={`M${x - 2.2} 177V205`} stroke="#A8A0B8" strokeWidth={0.6} opacity={0.45} />
          {/* Giboshi: o remate em gota de bronze dourado, com os anéis do pescoço. */}
          <path d={giboshi(x, 176)} fill={def.url('seiryo-gold')} stroke="#5A4A2A" strokeWidth={0.6} />
          <path d={`M${x - 3} 174.6H${x + 3}M${x - 2.4} 172.8H${x + 2.4}`} stroke="#5A4A2A" strokeWidth={0.6} />
          <path d={`M${x - 1.4} 172C${x - 2} 169.6 ${x - 1.2} 167.4 ${x} 165.6`} fill="none" stroke="#FFF2B8" strokeWidth={0.6} opacity={0.8} />
        </g>
      ))}

      {/* Garras e folhas: o dano que se acumula na fachada. */}
      {s >= 3 && CLAWS.map((c) => (
        <g key={c[0]}>
          <path d={claws(c)} fill="none" stroke="#1E140E" strokeWidth={1.6} strokeLinecap="round" />
          <path d={claws(c)} fill="none" stroke="#D8B88A" strokeWidth={0.6} strokeLinecap="round" transform="translate(0.6 0)" />
          <path d={splinters(c)} stroke="#C8A878" strokeWidth={0.5} />
        </g>
      ))}
      {!lit && STRAY.slice(0, 4 + s * 3).map(([x, y, a, c]) => <path key={x} d={strayLeaf(x, y)} fill={c} transform={`rotate(${num(a / 12)} ${num(x)} ${num(y)})`} />)}

      {/* Apagado o salão, o luar frio toma a fachada. */}
      {!hall && <path d="M436 0H690V216H656L654 272H578L588 216H438V40H436Z" fill="#141230" opacity={0.3} />}
      {LANTERNS.map((x, k) => (
        <g key={x} className={wind ? 'garden-swing' : undefined} style={{ transformOrigin: `${x}px 56px` }}>
          <path d={lanternChain(x)} stroke="#4A4A3A" strokeWidth={1.4} strokeLinecap="round" />
          {lanterns[k] && <circle className="garden-glow" cx={x} cy="76" r="24" fill={def.url('garden-glow')} />}
          <path d={`M${x} 56.6C${x - 1.6} 57.4 ${x - 1.2} 58.6 ${x} 59.2C${x + 1.2} 58.6 ${x + 1.6} 57.4 ${x} 56.6Z`} fill={def.url('seiryo-bronze')} />
          <path d={lanternRoof(x)} fill={def.url('seiryo-bronze')} stroke="#2E3024" strokeWidth={0.5} />
          <path d={`M${x - 10} 64.4C${x - 6} 63.6 ${x - 3} 61.6 ${x} 59.6`} fill="none" stroke="#A8B494" strokeWidth={0.6} opacity={0.7} />
          <path d={`M${x - 4} 62L${x - 4.6} 66.2M${x + 4} 62L${x + 4.6} 66.2`} stroke="#2E3024" strokeWidth={0.4} />
          <path d={lanternBody(x)} fill={def.url('seiryo-bronze')} stroke="#2E3024" strokeWidth={0.6} />
          <path d={lanternWindows(x)} fill={lanterns[k] ? '#F4C76A' : '#1E1C18'} filter={lanterns[k] ? def.url('garden-soft-glow') : undefined} />
          <path d={lanternLattice(x)} stroke="#3A3A2C" strokeWidth={0.6} />
          <path d={`M${x - 8.6} 83.2H${x + 8.6}V86H${x - 8.6}Z`} fill={def.url('seiryo-bronze')} />
          <path d={lanternCuts(x)} fill="none" stroke={lanterns[k] ? '#FFD27A' : '#1E1C18'} strokeWidth={0.6} />
          <path d={`M${x - 6} 86L${x - 7} 88.4M${x + 6} 86L${x + 7} 88.4M${x - 4} 86L${x} 91L${x + 4} 86`} fill="none" stroke="#3E4032" strokeWidth={0.8} />
          <path d={`M${x - 8.4} 69.4V80.6`} stroke="#B4C0A0" strokeWidth={0.5} opacity={0.6} />
        </g>
      ))}
    </g>
  )
}
