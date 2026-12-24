import { noise, num, useDef, type Pt } from '../../battle/art'
import { disc, grain } from './house'
import { type Scene } from './stage'

// Shōji da frente: quatro folhas de papel colado na grade (kumiko), acesas por trás pelo andon do cômodo.
const PAPER = 'M64 192H172V284H64Z'
// Por onde ela saltou ao sair da isca. O papel rasga em diagonais compridas e para onde está colado nas ripas.
const TEAR = 'M118.8 231.2L121.6 228.6L125.2 228.2L128 224.4L130.2 225.8L131.2 223.6L134.6 227.2C137 228.6 139 227.6 141.4 228.4L144.4 226.4L146 229.8C148.6 231.2 150 234.6 149.2 238.6L152.6 240.6L156.6 240.2L155.4 246.4L157 251.2L153.8 253.2C152.4 257.4 154.6 260.4 153.2 263.6L148.2 264.8L146.4 270.2L145.8 275.4L141.2 274.2C138.6 276.6 135.4 275.6 132.4 276.4L130.6 279.8L126.4 277L119.4 276.2L118.4 270.6L113.4 268.4L111.8 264.2L108.8 263.6L110.4 257.2L108 252.4L112.2 250.6L114.6 244.8L111.4 240.2L116.4 238.8L117.6 234.6Z'

// A grade: cada ripa tem a posição e, se ela a partiu, o vão entre os dois tocos.
type Slat = { at: number; gap?: [number, number] }
const RAILS: Slat[] = [{ at: 204 }, { at: 216 }, { at: 228, gap: [124.6, 139.4] }, { at: 240, gap: [113.6, 151.4] }, { at: 252, gap: [109.4, 154.6] }, { at: 264, gap: [115.6, 149.6] }, { at: 276, gap: [127.4, 137.8] }]
const STILES: Slat[] = [{ at: 77.5 }, { at: 104.5 }, { at: 131.5, gap: [227.6, 274.4] }, { at: 158.5 }]
const FRAMES: Slat[] = [{ at: 65 }, { at: 91 }, { at: 118, gap: [236.4, 267] }, { at: 145, gap: [232, 261.4] }, { at: 171 }]
const rail = ({ at, gap }: Slat, torn: boolean) => (torn && gap ? `M64 ${at}H${gap[0]}M${gap[1]} ${at}H172` : `M64 ${at}H172`)
const stile = ({ at, gap }: Slat, torn: boolean) => (torn && gap ? `M${at} 192V${gap[0]}M${at} ${gap[1]}V284` : `M${at} 192V284`)
// Ponta estilhaçada de um toco: duas lascas desiguais ao longo da fibra, na direção em que a ripa seguia.
const splinter = (x: number, y: number, dx: number, dy: number, w: number, seed: number) => {
  const [long, short] = [2.4 + noise(seed) * 3.4, 0.8 + noise(seed + 1) * 1.6]
  const p = (along: number, across: number) => `${num(x + dx * along - dy * across * w)} ${num(y + dy * along + dx * across * w)}`
  return `M${p(-0.4, -0.5)}L${p(long, -0.34)}L${p(long * 0.4, -0.06)}L${p(short, 0.3)}L${p(-0.4, 0.5)}Z`
}
const split = (slats: Slat[], upright: boolean, w: number) => slats.flatMap(({ at, gap }) => (gap ? gap.map((end, i) => (upright
  ? splinter(at, end, 0, i ? -1 : 1, w, at + end)
  : splinter(end, at, i ? -1 : 1, 0, w, at + end))) : [])).join('')
const BREAKS = split(RAILS, false, 1.3) + split(STILES, true, 1.3) + split(FRAMES, true, 2.6)
// O que ficou dependurado, cada pedaço preso por uma lasca: a cruzeta da folha do meio e a ripa que tombou do montante.
const HANGING: [from: Pt, to: Pt, w: number][] = [[[131.4, 227.4], [127.6, 246.6], 1.4], [[122.6, 235], [136.8, 238.8], 1.2], [[145.2, 235.4], [141.2, 250.4], 1.4], [[112.8, 240.4], [115.6, 251], 1.2]]
const hung = HANGING.map(([[x0, y0], [x1, y1], w]) => {
  const len = Math.hypot(x1 - x0, y1 - y0)
  const [nx, ny] = [(-(y1 - y0) / len) * (w / 2), ((x1 - x0) / len) * (w / 2)]
  return `M${num(x0 + nx)} ${num(y0 + ny)}L${num(x1 + nx)} ${num(y1 + ny)}L${num(x1 - nx)} ${num(y1 - ny)}L${num(x0 - nx)} ${num(y0 - ny)}Z`
}).join('')
const HUNG_BREAKS = HANGING.map(([[x0, y0], [x1, y1], w], i) => {
  const len = Math.hypot(x1 - x0, y1 - y0)
  return splinter(x1, y1, (x1 - x0) / len, (y1 - y0) / len, w, 80 + i * 3)
}).join('')

// Tiras de papel. As duas de cima pendem no vão e a luz do cômodo as atravessa; as outras viraram para fora, sobre o papel
// que ficou, e ali duas folhas seguram mais luz. TIPS é a ponta de cada uma, que se enrola e mostra o avesso à rua.
const STRIPS = 'M120.8 229L125.2 228.2L126.8 234.4L125.2 240L126.6 246.4L123.6 251.2L122.6 243.8L123.2 237.2ZM135 227.2L141.4 228.4L142.4 233.4L140 239.6L138.4 233.4Z'
const FLAPS = [
  'M145.8 229.6L149.4 238.8C152 238.4 153.6 240.4 156.4 243.6C157.4 240 156.2 236.6 158.6 233.4C154.6 233 150.4 231.6 145.8 229.6Z',
  'M153.8 253L153.2 263.8C154.6 266.6 156.6 268 157.4 272.4C159.8 269.6 160 265.4 163.6 262C160 260.8 157.4 256.6 153.8 253Z',
  'M132.2 276.4L141.4 274C141.8 278 144.6 280.4 144 285.6L141.4 284L139.8 290C137.6 286.6 134.4 286.4 133.6 282.6Z',
  'M119.2 276L126.6 277C126.2 279.4 127.2 281.4 125 284.6L123.4 282.4L120.6 286.6C120.6 282.6 118.4 280.4 119.2 276Z',
  'M111.6 264L118.6 270.6C116 271.6 114.6 274 114.8 277.6L111.8 275.6C109.6 276.6 108 278.6 105 279.4C106.6 274.6 108 268.6 111.6 264Z',
  'M112.4 250.4L108 252.4C105.4 251.6 103 253.4 99 255.6C100.4 252.4 99.8 250 102.4 246.6C105.4 247.8 109 246 112.2 246.4Z',
].join('')
const TIPS = 'M125.2 240L126.6 246.4L123.6 251.2L122.6 243.8ZM142.4 233.4L140 239.6L140.4 234.4ZM156.4 243.6C157.4 240 156.2 236.6 158.6 233.4C160.6 235.6 160 241.4 156.4 243.6ZM157.4 272.4C159.8 269.6 160 265.4 163.6 262C165.2 264.6 163.4 270.6 157.4 272.4ZM144 285.6L141.4 284L139.8 290C142 290.4 144.6 288.8 144 285.6ZM125 284.6L123.4 282.4L120.6 286.6C122.6 287.6 125.4 286.8 125 284.6ZM114.8 277.6L111.8 275.6C109.6 276.6 108 278.6 105 279.4C107.6 281.4 113.2 280.8 114.8 277.6ZM99 255.6C100.4 252.4 99.8 250 102.4 246.6C99.6 246 97 250.6 99 255.6Z'
// A dobra por onde cada tira ainda se prende.
const HINGES = 'M146.4 230.6L149.4 238.4M153.8 253.8L153.3 263M132.8 276.6L141 274.6M119.6 276.5L126.2 277.4M112 265L118 270.4M112 250L108 251.8'
// Fiapos de fibra ao longo do rasgo.
const FIBERS = [[120, 230], [127, 225.8], [132.8, 225.6], [150.2, 239.2], [156, 244], [156.2, 249], [153.4, 258], [147, 268], [131.4, 278], [118.8, 273], [110, 260], [109.6, 254.6], [113.6, 247], [117, 236.6], [143, 227.2]]
  .map(([x, y], i) => `M${x} ${y}q${num((noise(i + 830) - 0.5) * 3)} 1 ${num((noise(i + 850) - 0.5) * 4)} ${num(1.4 + noise(i + 870) * 1.6)}`).join('')

// Remendos nos quadrinhos do shōji, colados por cima dos furos (o sakura-gata das casas pobres de Edo).
const PATCHES = [[72, 210], [154, 270], [99, 222]].map(([x, y]) => `M${x} ${y + 0.8}l2 -.8l2.4 .5l2.4 -.4l.4 2.6l-.5 3l-2.4 .5l-2 -.4l-2 .3l-.6 -3Z`).join('')
// Emendas e fibras do papel washi contra a luz.
const WASHI = Array.from({ length: 46 }, (_, k) => {
  const [x, y] = [66 + noise(k + 900) * 100, 214 + noise(k + 940) * 66]
  return `M${num(x)} ${num(y)}q${num(2 + noise(k) * 2)} ${num(noise(k + 3) * 3 - 1.5)} ${num(4 + noise(k + 6) * 3)} ${num(noise(k + 8) * 3 - 1.5)}`
}).join('')

// O cômodo pelo rasgo: parede de barro com o rodapé alto, a prateleira com os jarros de shoyu, o livro de contas pendurado
// na coluna, o tatame em fuga e o andon de onde vem a luz toda.
const ROOM = 'M104 220H162V282H104Z'
const FLOOR = 'M104 267H162V282H104Z'
const TATAMI = 'M112 267L104 275.6M123.6 267L119.6 282M136 267L140 282M148.4 267L160 282M104 271.4H162'
const TATAMI_WEAVE = [268.4, 269.8, 272.6, 274.2, 276, 278, 280].map((y) => `M104 ${y}H162`).join('')
const SHELF = 'M134 246H162V247.6H134Z'
const JARS = [[138, 246, 1], [143.4, 246, 0.8], [152, 246, 1]].map(([x, y, k]) => `M${x - 1 * k} ${y - 9 * k}h${2 * k}v1.4q3 1.6 ${2.4 * k} 5q-.4 2 -1.6 ${2.6 * k}h${-3.6 * k}q-1.4 -.8 -1.6 ${-2.6 * k}q-.4 -3.4 ${2.4 * k} -5Z`).join('')
const LEDGER = 'M146.6 251H151V260.4H146.6Z'
const LAMP = 'M113.4 246.6H122.6V264.4H113.4Z'
const LAMP_FRAME = 'M113.4 246V268M122.6 246V268M112.8 246.6H123.2M113.4 258H122.6M113.4 264.4H122.6M118 246.6V264.4'

function Room() {
  const def = useDef()
  return (
    <g fill="none">
      <path d={ROOM} fill={def.url('shop-room')} />
      <path d="M104 262.6H162V267H104Z" fill="#1E0F08" opacity={0.5} />
      <path d="M104 233H162V235.4H104Z" fill="#2A160A" opacity={0.75} />
      <path d="M130.6 220H133.6V267H130.6Z" fill="#2A160A" />
      <path d="M130.8 236V262" stroke="#F0A850" strokeWidth={0.5} opacity={0.8} />
      <path d={FLOOR} fill={def.url('shop-tatami')} />
      <path d={TATAMI_WEAVE} stroke="#5E4A1E" strokeWidth={0.3} opacity={0.5} />
      <path d={TATAMI} stroke="#2A2414" strokeWidth={1} />
      <path d="M134 248.2H162V250.6H134Z" fill="#170B05" opacity={0.5} />
      <path d={SHELF} fill="#3A2010" />
      <path d="M134 246.2H162" stroke="#E0A050" strokeWidth={0.4} opacity={0.7} />
      <path d={JARS} fill="#24140C" />
      <path d="M136 242q-.6 1.6 0 2.6M141.6 242.6q-.4 1.2 0 2M150 242q-.6 1.6 0 2.6" stroke="#F0B060" strokeWidth={0.6} strokeLinecap="round" />
      <path d={LEDGER} fill="#C89A58" />
      <path d="M148.8 247.8V251M148.8 252.6V258.6M146.6 251V260.4" stroke="#3A2010" strokeWidth={0.5} />
      {/* A luz do andon numa poça no tatame, e a lamparina de papel com o prato de óleo por dentro. */}
      <path d={disc(118, 270, 15, 4)} fill="#FFD890" opacity={0.5} />
      <path d="M114 268.2H123.4L127 271H112Z" fill="#3A2008" opacity={0.6} />
      <path d={LAMP} fill={def.url('shop-andon')} />
      <path d={LAMP_FRAME} stroke="#3A1E0C" strokeWidth={0.8} />
      <path d="M115.6 257.2q2.4 1.4 4.8 0" stroke="#7A4418" strokeWidth={0.7} />
    </g>
  )
}

export function Shoji({ lure, dawn }: Scene) {
  const def = useDef()
  const torn = !lure
  const thin = RAILS.map((slat) => rail(slat, torn)).join('') + STILES.map((slat) => stile(slat, torn)).join('')
  const frames = FRAMES.map((slat) => stile(slat, torn)).join('')
  return (
    <g fill="none">
      {torn && <Room />}
      <path d={torn ? PAPER + TEAR : PAPER} fillRule="evenodd" fill={def.url('odo-shoji')} />
      <path d={WASHI} stroke="#FFF6D8" strokeWidth={0.4} opacity={0.18} />
      <path d={PATCHES} fill="#C88A40" opacity={0.3} />
      <path d={PATCHES} stroke="#FFF2C8" strokeWidth={0.4} opacity={0.6} />
      {/* O noren e a verga deixam o alto do papel na sombra. */}
      <path d="M64 192H172V220H64Z" fill={def.url('shop-under-noren')} />
      {torn && (
        <g>
          {/* O papel tem espessura: a fibra clara na borda do rasgo e, por dentro dela, a sombra que ele faz no vão. */}
          <path d={TEAR} stroke="#2A1408" strokeWidth={1.6} opacity={0.35} transform="translate(.5 .7)" />
          <path d={TEAR} stroke="#FFF4D4" strokeWidth={0.8} />
          <path d={FIBERS} stroke="#FFF0C8" strokeWidth={0.3} />
        </g>
      )}

      <path d={thin} stroke="#4E2E14" strokeWidth={1.3} />
      <path d={thin} stroke="#FFD890" strokeWidth={0.3} opacity={0.6} transform="translate(-.5 -.5)" />
      <path d={frames} stroke="#2E1A0E" strokeWidth={2.6} />
      <path d={frames} stroke="#8A5628" strokeWidth={0.5} opacity={0.8} transform="translate(-1 0)" />
      <path d="M64 192H172V194H64ZM64 282H172V285H64Z" fill="#2E1A0E" />
      <path d={grain(66, 282, 104, 2.6, 2, 960)} stroke="#6A4020" strokeWidth={0.4} />
      {torn && (
        <g>
          {/* Madeira nova à vista em cada quebra. */}
          <path d={BREAKS + HUNG_BREAKS} fill="#D8A25E" />
          <path d={hung} fill="#4E2E14" />
          <path d={hung} stroke="#C8864A" strokeWidth={0.25} />
          <path d={STRIPS} fill="#FFE8B4" />
          <path d={FLAPS} fill="#3E1E06" opacity={0.45} transform="translate(-1.2 2)" />
          <path d={FLAPS} fill={def.url('shop-flap')} />
          <path d={HINGES} stroke="#7A4A18" strokeWidth={0.9} opacity={0.55} />
          <path d={TIPS} fill={dawn ? '#D0B49A' : '#A8917C'} />
          <path d={STRIPS + FLAPS} stroke="#FFF2CC" strokeWidth={0.3} strokeLinejoin="round" opacity={0.7} />
        </g>
      )}
    </g>
  )
}
