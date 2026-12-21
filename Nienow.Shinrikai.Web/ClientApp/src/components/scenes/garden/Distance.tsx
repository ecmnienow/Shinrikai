import { at, blob, glide, noise, num, samples, useDef, type Pt } from '../../battle/art'
import { MOON, MOUNTAINS, W, type Garden } from './layout'

/*
 * Fundo do jardim, de trás para a frente: três planos de Higashiyama com a orla de sugi e pinheiros na crista e a névoa
 * entre eles (perspectiva aérea: o plano mais longe é o mais claro e frio), o luar lavando as encostas perto da lua, o
 * muro tsuijibei de cinco faixas brancas (o do palácio imperial), os pinheiros podados, os pavilhões e a galeria coberta
 * (kairō) com as lanternas. A lua fica no alto à esquerda: as arestas de cima e da esquerda recebem o luar (garden-rim,
 * mais forte perto dela) e os planos voltados para baixo e para a direita ficam na sombra. A Tamamo fica na frente de
 * x 240..500, por isso ali só há silhuetas de pouco contraste.
 */

const MOUNTAINS_FAR = 'M0 150C60 132 120 146 180 128C240 112 300 138 360 124C430 110 500 132 560 118C610 108 650 122 680 116V330H0Z'
const MOUNTAINS_BACK = 'M0 184C70 162 140 176 210 156C280 138 350 164 420 150C500 136 580 160 680 146V330H0Z'

// Pontos da crista de um caminho "M x y C ... V" (só as curvas antes do V), para assentar as árvores sobre ela.
const crest = (d: string): Pt[] => {
  const n = d.split('V')[0].match(/-?[\d.]+/g)!.map(Number)
  const pts: Pt[] = [[n[0], n[1]]]
  for (let i = 2; i + 5 < n.length; i += 6) {
    const c: Pt[] = [pts[pts.length - 1], [n[i], n[i + 1]], [n[i + 2], n[i + 3]], [n[i + 4], n[i + 5]]]
    samples(16).slice(1).forEach((t) => pts.push(at(c, t)))
  }
  return pts
}
const heightAt = (c: Pt[], x: number) => {
  const i = Math.max(1, c.findIndex((p) => p[0] >= x))
  const [a, b] = [c[i - 1], c[i]]
  return a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0] || 1))
}
const ridgeLine = (d: string) => d.split('V')[0]

// Sugi em silhueta: cone de galhos em camadas, alternando a largura; o lado esquerdo pega o luar.
const sugi = (x: number, y: number, h: number) => {
  const side = samples(6).map((u, i): Pt => [h * 0.22 * (1 - u) * (i % 2 ? 0.68 : 1), y - h * u])
  const left = side.map(([w, yy]) => `${num(x - w)} ${num(yy)}`)
  return [`M${left.join('L')}${side.slice(0, -1).reverse().map(([w, yy]) => `L${num(x + w)} ${num(yy)}`).join('')}Z`, `M${left.slice(1).join('L')}`]
}
// Copa redonda (pinheiro ou folhosa) vista de longe: meia cúpula, com o quarto de cima à esquerda aceso.
const dome = (x: number, y: number, r: number) => [
  `M${num(x - r)} ${num(y)}A${num(r)} ${num(r * 0.8)} 0 0 1 ${num(x + r)} ${num(y)}Z`,
  `M${num(x - r)} ${num(y)}A${num(r)} ${num(r * 0.8)} 0 0 1 ${num(x)} ${num(y - r * 0.8)}`,
]
// Orla de árvores ao longo da crista: sugi e copas misturados, com falhas, mais altos no plano mais perto.
const treeline = (c: Pt[], step: number, size: number, seed: number) => {
  const trees = samples(Math.round(W / step)).map((u, i) => {
    const x = u * W + (noise(seed + i) - 0.5) * step * 0.8
    const y = heightAt(c, x) + 1.5
    const h = size * (0.6 + noise(seed + i + 50) * 0.7)
    if (noise(seed + i + 150) < 0.12) return ['', '']
    return noise(seed + i + 100) < 0.35 ? dome(x, y, h * 0.42) : sugi(x, y, h)
  })
  return { fill: trees.map((t) => t[0]).join(''), lit: trees.map((t) => t[1]).join('') }
}
// Textura da mata na encosta: fileiras de copas abaixo da crista, só o arco de cima aceso pelo luar.
const canopy = (c: Pt[], rows: number, step: number, seed: number) => samples(Math.round(W / step)).flatMap((u, i) => Array.from({ length: rows }, (_, row) => {
  const x = u * W + (noise(seed + i * 7 + row) - 0.5) * step
  const r = 2.4 + noise(seed + i * 3 + row) * 2.2
  return dome(x, heightAt(c, x) + 7 + row * 7 + noise(seed + i + row * 31) * 4, r)[1]
})).join('')

const FAR = crest(MOUNTAINS_FAR)
const BACK = crest(MOUNTAINS_BACK)
const FRONT = crest(MOUNTAINS)
const FAR_TREES = treeline(FAR, 4, 4, 700)
const BACK_TREES = treeline(BACK, 5, 6, 800)
const FRONT_TREES = treeline(FRONT, 6.5, 9, 900)
const BACK_CANOPY = canopy(BACK, 2, 8, 1000)
const FRONT_CANOPY = canopy(FRONT, 3, 9, 1100)
// Dobras do relevo: ravinas na sombra descendo das selas e esporões ao luar descendo dos picos, por plano.
const FOLDS = [
  {
    shade: 'M140 174C137 182 133 188 126 194M352 158C350 166 346 174 340 182M580 156C578 164 574 170 568 178M60 172C58 180 54 186 48 192M446 147C444 154 440 160 434 166',
    lit: 'M210 157C215 165 221 172 229 180M282 144C288 152 292 160 300 168M500 140C506 150 512 158 522 166M30 178C36 184 40 188 46 194M650 147C654 154 658 160 664 166',
  },
  {
    shade: 'M96 178C94 183 90 187 86 192M246 167C244 174 240 180 236 186M404 166C402 172 398 178 394 184M560 163C558 170 554 176 550 182',
    lit: 'M140 169C146 175 150 180 156 186M290 163C296 169 300 175 306 182M460 161C466 168 470 174 478 180M640 160C646 166 650 172 656 178',
  },
]
// Paredões nus da encosta de trás, onde a mata abre e a rocha pega o luar (só a face voltada para a lua).
const CLIFFS = 'M228 150L234 146L238 152L232 156ZM296 146L301 143L304 148L299 151ZM508 140L513 137L517 142L511 146ZM96 170L101 167L104 171L99 174Z'
// Luzes de templos e eremitérios na encosta de trás, logo acima da crista da frente: a névoa as vela.
const TEMPLE_LIGHTS = [64, 118, 176, 258, 306, 344, 392].map((x, k): Pt => [x, heightAt(FRONT, x) - 2.5 - noise(k + 1200) * 4])
// Faixas de névoa entre os planos (y, altura, opacidade).
const MISTS: [number, number, number][] = [[134, 30, 0.55], [160, 34, 0.5], [180, 34, 0.6]]
const MOON_WASH = [0.55, 0.42, 0.16, 0.05, 0]

// Pavilhões ao fundo (x, beiral, largura, altura do telhado, parede): telhado irimoya de casca de cipreste (hiwadabuki)
// sobre paredes de shitomido entre pilares; as janelas acesas se apagam com o vento.
type Pavilion = [number, number, number, number, number]
const HALLS: Pavilion[] = [[18, 194, 140, 24, 20], [190, 184, 220, 32, 28], [424, 198, 80, 16, 14]]
const hallRoof = ([x, y, w, h]: number[]) => `M${x - 8} ${y - 4}Q${x + w / 2} ${y + 5} ${x + w + 8} ${y - 4}L${num(x + w * 0.8)} ${y - h}H${num(x + w * 0.2)}Z`
const hallGable = ([x, y, w, h]: number[]) => `M${num(x + w * 0.36)} ${y - h}L${num(x + w * 0.42)} ${num(y - h * 1.5)}H${num(x + w * 0.58)}L${num(x + w * 0.64)} ${y - h}Z`
const eave = ([x, y, w]: number[], dy = 0) => `M${x - 8} ${num(y - 4 + dy)}Q${x + w / 2} ${num(y + 5 + dy)} ${x + w + 8} ${num(y - 4 + dy)}`
// Borda grossa do beiral, onde aparecem as camadas de casca empilhadas.
const eaveEdge = ([x, y, w]: number[]) => `${eave([x, y, w])}L${x + w + 8} ${y - 1.8}Q${x + w / 2} ${y + 7.2} ${x - 8} ${y - 1.8}Z`
// Fiadas de casca de cipreste: curvas paralelas ao beiral subindo até a cumeeira.
const barkLayers = ([x, y, w, h]: number[]) => [0.16, 0.32, 0.48, 0.64, 0.8].map((t) => {
  const inset = t * (w * 0.2 + 8)
  const ye = y - 4 - t * (h - 4)
  return `M${num(x - 8 + inset)} ${num(ye)}Q${num(x + w / 2)} ${num(ye + 9 * (1 - t))} ${num(x + w + 8 - inset)} ${num(ye)}`
}).join('')
// Espigões do telhado de quatro águas: o da esquerda pega o luar, o da direita fica na sombra.
const hipLeft = ([x, y, w, h]: number[]) => `M${x - 8} ${y - 4}L${num(x + w * 0.2)} ${y - h}`
const hipRight = ([x, y, w, h]: number[]) => `M${num(x + w * 0.8)} ${y - h}L${x + w + 8} ${y - 4}`
// Empena: a gelosia kitsune-goshi no triângulo, a tábua de baixo, as tábuas hafu e a cumeeira com os oni-ita.
const gableLattice = ([x, y, w, h]: number[]) => samples(Math.max(3, Math.round((w * 0.13) / 2.4))).map((u) => `M${num(x + w * (0.435 + u * 0.13))} ${num(y - h * 1.5 + 1)}V${y - h}`).join('') + `M${num(x + w * 0.38)} ${num(y - h - 0.8)}H${num(x + w * 0.62)}`
const hafuLeft = ([x, y, w, h]: number[]) => `M${num(x + w * 0.355)} ${num(y - h + 0.6)}L${num(x + w * 0.42)} ${num(y - h * 1.5)}`
const hafuRight = ([x, y, w, h]: number[]) => `M${num(x + w * 0.58)} ${num(y - h * 1.5)}L${num(x + w * 0.645)} ${num(y - h + 0.6)}`
const ridge = ([x, y, w, h]: number[]) => `M${num(x + w * 0.4)} ${num(y - h * 1.5 - 0.6)}H${num(x + w * 0.6)}`
const oniIta = ([x, y, w, h]: number[]) => [0.4, 0.6].map((u) => `M${num(x + w * u - 1.6)} ${num(y - h * 1.5 + 0.4)}v-3.2q1.6 -1.4 3.2 0v3.2Z`).join('')
// Gegyo: o enfeite de tábua pendurado no meio da empena.
const gegyo = ([x, y, w, h]: number[]) => `M${num(x + w / 2 - 1.4)} ${num(y - h * 1.5 + 0.8)}h2.8l-0.6 2.4l-0.8 0.8l-0.8 -0.8Z`
// Pilares: os dos cantos e um entre cada par de janelas.
const pillarXs = ([x, , w]: number[]) => [x + 0.8, x + w - 0.8, ...Array.from({ length: Math.round(w / 24) }, (_, i) => x + ((i + 0.5) * w) / Math.round(w / 24))]

// Galeria coberta (kairō) que corre na frente dos pavilhões, e as lanternas penduradas sob o beiral (x e a fração de
// vida acima da qual cada uma segue acesa: o vento as apaga uma a uma).
const GALLERY_POSTS = samples(28).map((u) => num(u * W))
const GALLERY_LAMPS: [number, number][] = [[138, 0.95], [226, 0.9], [318, 0.84], [404, 0.78]]
const galleryLamp = (x: number) => `M${x - 2.2} 221.5H${x + 2.2}L${x + 2.7} 223.6L${x + 2} 227.4H${x - 2}L${x - 2.7} 223.6Z`

// Pinheiros podados (niwaki) do palácio: tronco torto, galhos e as almofadas de agulhas em camadas.
// Almofada de agulhas: três lóbulos sobrepostos, o do meio mais alto, em vez de uma elipse lisa.
const padLobes = (x: number, y: number, rx: number, ry: number, seed: number) => [[-0.42, 0.25, 0.62], [0.4, 0.15, 0.6], [0, -0.3, 0.6]].map(([dx, dy, k], i) => blob([x + dx * rx, y + dy * ry], rx * k, ry * (0.9 + k * 0.4), seed * 3 + i, 0.4)).join('')
const PINES = [
  {
    trunk: 'M176 212C171 200 181 190 176 178C172 168 179 160 183 151',
    branches: 'M177 190C170 188 164 188 158 186M178 178C184 176 190 176 194 175M176 168C171 165 168 164 164 163M181 158C185 155 188 153 190 152',
    pads: [[159, 185, 13, 4.6], [193, 174, 12, 4.2], [166, 162, 11, 4], [190, 151, 9, 3.4], [183, 143, 6.5, 2.8]],
  },
  {
    trunk: 'M418 210C422 196 412 186 417 172C421 162 414 152 410 141',
    branches: 'M418 192C426 190 432 189 438 187M416 178C410 176 404 175 398 174M418 164C424 161 428 160 433 159M412 150C407 148 402 147 399 146',
    pads: [[438, 186, 12, 4.4], [398, 173, 13, 4.4], [432, 158, 10, 3.8], [400, 145, 9, 3.4], [410, 134, 6.5, 2.8]],
  },
]

/** Fundo do palácio: Higashiyama em três planos com névoa, o muro, os pinheiros, os pavilhões e a galeria coberta. */
export function Distance({ g }: { g: Garden }) {
  const def = useDef()
  const { s, f, hall } = g
  const warm = s < 2
  const rim = def.url('garden-rim')
  return (
    <g>
      <defs>
        <linearGradient id={def.id('garden-rim')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
          <stop offset="0" stopColor="#D2CCEE" stopOpacity={0.6} />
          <stop offset=".35" stopColor="#B4AED6" stopOpacity={0.4} />
          <stop offset="1" stopColor="#9A94BE" stopOpacity={0.18} />
        </linearGradient>
        <linearGradient id={def.id('garden-far')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A4470" />
          <stop offset=".25" stopColor="#3A3660" />
        </linearGradient>
        <linearGradient id={def.id('garden-back')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#332F56" />
          <stop offset=".25" stopColor="#24223E" />
        </linearGradient>
        <linearGradient id={def.id('garden-front')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2E2B4E" />
          <stop offset=".22" stopColor="#1E1C34" />
        </linearGradient>
        <linearGradient id={def.id('garden-mist')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8E7EA6" stopOpacity={0} />
          <stop offset=".55" stopColor="#8E7EA6" stopOpacity={0.4} />
          <stop offset="1" stopColor="#8E7EA6" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('distance-moonwash')} gradientUnits="userSpaceOnUse" cx={MOON[0]} cy={MOON[1]} r="300">
          <stop offset="0" stopColor="#C8C2E8" stopOpacity={0.5} />
          <stop offset=".5" stopColor="#A49CC8" stopOpacity={0.16} />
          <stop offset="1" stopColor="#A49CC8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('garden-roof')} x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#3E3A68" />
          <stop offset=".6" stopColor="#262342" />
          <stop offset="1" stopColor="#1A182E" />
        </linearGradient>
        {/* O luar batendo de raspão no telhado: um brilho frio no alto, do lado da lua. */}
        <radialGradient id={def.id('distance-sheen')} cx=".22" cy=".1" r=".65">
          <stop offset="0" stopColor="#9A94CC" stopOpacity={0.32} />
          <stop offset="1" stopColor="#9A94CC" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('garden-under')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A0814" stopOpacity={0.8} />
          <stop offset="1" stopColor="#0A0814" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('garden-plaster')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A4670" />
          <stop offset="1" stopColor="#2E2B4A" />
        </linearGradient>
        <linearGradient id={def.id('garden-pine')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2E3A48" />
          <stop offset="1" stopColor="#12161F" />
        </linearGradient>
        <linearGradient id={def.id('garden-gallery')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38345E" />
          <stop offset="1" stopColor="#17152A" />
        </linearGradient>
        <pattern id={def.id('garden-lattice')} width="2.6" height="2.6" patternUnits="userSpaceOnUse">
          <path d="M0 .3H2.6M.3 0V2.6" stroke="#0E0C1A" strokeWidth={0.55} />
        </pattern>
      </defs>

      {/* Higashiyama: o plano mais longe, claro e frio, com a orla de árvores miúdas. */}
      <path d={MOUNTAINS_FAR} fill={def.url('garden-far')} opacity={0.75} />
      <path d={FAR_TREES.fill} fill="#3E3A64" opacity={0.75} />
      <path d={ridgeLine(MOUNTAINS_FAR)} fill="none" stroke={rim} strokeWidth={0.6} opacity={0.5} />
      <rect y={MISTS[0][0]} width={W} height={MISTS[0][1]} fill={def.url('garden-mist')} opacity={MISTS[0][2]} />

      {/* Segundo plano: crista com sugi e copas, a mata da encosta pega o luar só no alto das copas. */}
      <path d={MOUNTAINS_BACK} fill={def.url('garden-back')} />
      <path d={BACK_TREES.fill} fill="#2C2950" />
      <path d={BACK_TREES.lit} fill="none" stroke={rim} strokeWidth={0.45} opacity={0.45} />
      <path d={BACK_CANOPY} fill="none" stroke="#4A4676" strokeWidth={0.6} opacity={0.4} />
      <path d={ridgeLine(MOUNTAINS_BACK)} fill="none" stroke={rim} strokeWidth={0.5} opacity={0.35} />
      <path d={CLIFFS} fill="#4A4676" opacity={0.5} />
      <path d={FOLDS[0].shade} fill="none" stroke="#14122A" strokeWidth={6} strokeLinecap="round" opacity={0.3} />
      <path d={FOLDS[0].lit} fill="none" stroke={rim} strokeWidth={1.2} strokeLinecap="round" opacity={0.2} />
      {warm && TEMPLE_LIGHTS.map(([x, y]) => (
        <g key={x}>
          <circle cx={num(x)} cy={num(y)} r="2.6" fill={def.url('garden-glow')} opacity={0.45} />
          <circle cx={num(x)} cy={num(y)} r=".6" fill="#FFD48A" opacity={0.8} />
        </g>
      ))}
      <rect y={MISTS[1][0]} width={W} height={MISTS[1][1]} fill={def.url('garden-mist')} opacity={MISTS[1][2]} />

      {/* Plano da frente, o mais escuro, com as árvores maiores e a mata em fileiras. */}
      <path d={MOUNTAINS} fill={def.url('garden-front')} />
      <path d={FRONT_TREES.fill} fill="#28264A" />
      <path d={FRONT_TREES.lit} fill="none" stroke={rim} strokeWidth={0.55} opacity={0.6} />
      <path d={FOLDS[1].shade} fill="none" stroke="#100E22" strokeWidth={7} strokeLinecap="round" opacity={0.35} />
      <path d={FOLDS[1].lit} fill="none" stroke={rim} strokeWidth={1.4} strokeLinecap="round" opacity={0.22} />
      <path d={FRONT_CANOPY} fill="none" stroke="#45416E" strokeWidth={0.7} opacity={0.45} />
      {/* O luar lava as encostas perto da lua; some com as nuvens e na derrota. */}
      <rect width={W} height={240} fill={def.url('distance-moonwash')} opacity={glide(MOON_WASH, f)} />
      <rect y={MISTS[2][0]} width={W} height={MISTS[2][1]} fill={def.url('garden-mist')} opacity={MISTS[2][2]} />

      {/* Tsuijibei: o muro de taipa com telhadinho e as cinco faixas brancas (gohon-suji) dos muros imperiais. */}
      <path d="M0 192H680V212H0Z" fill={def.url('garden-plaster')} />
      <path d={[195.5, 198.5, 201.5, 204.5, 207.5].map((y) => `M0 ${y}H680`).join('')} stroke="#6E6A96" strokeWidth={0.7} opacity={0.65} />
      <rect y="192" width={W} height="4" fill={def.url('garden-under')} />
      <path d="M-2 192.4L2 187.4H678L682 192.4Z" fill="#1A182C" />
      <path d="M2 187.6H678" stroke={rim} strokeWidth={0.7} />
      <path d="M0 191.6H680" stroke="#4E4A74" strokeWidth={1.4} strokeDasharray="0.1 4.4" strokeLinecap="round" />

      {/* Pinheiros podados atrás dos pavilhões. */}
      {PINES.map((p, k) => (
        <g key={k}>
          <path d={p.trunk} fill="none" stroke="#141019" strokeWidth={4.2} strokeLinecap="round" />
          <path d={p.trunk} fill="none" stroke={rim} strokeWidth={0.5} opacity={0.4} transform="translate(-1.2 0)" />
          <path d={p.branches} fill="none" stroke="#141019" strokeWidth={1.3} strokeLinecap="round" />
          {p.pads.map(([x, y, rx, ry], i) => (
            <g key={i}>
              <path d={padLobes(x, y, rx, ry, k * 20 + i)} fill={def.url('garden-pine')} />
              <path d={`M${num(x - rx * 0.95)} ${num(y)}A${rx} ${ry} 0 0 1 ${num(x + rx * 0.35)} ${num(y - ry * 0.95)}`} fill="none" stroke={rim} strokeWidth={0.7} opacity={0.55} />
              <path d={`M${num(x - rx * 0.6)} ${num(y - ry * 0.2)}h${num(rx * 0.3)}M${num(x - rx * 0.1)} ${num(y - ry * 0.45)}h${num(rx * 0.35)}M${num(x + rx * 0.3)} ${num(y - ry * 0.1)}h${num(rx * 0.3)}`} stroke="#3E4C5C" strokeWidth={0.5} opacity={0.5} />
            </g>
          ))}
        </g>
      ))}

      {/* Uma névoa quente em volta do salão aceso, antes de o vento apagar as janelas. */}
      {warm && hall && <ellipse cx="300" cy="196" rx="130" ry="24" fill={def.url('garden-glow')} opacity={0.22} />}

      {HALLS.map((h) => {
        const [x, y, w, , wh] = h
        const sill = y - 2 + wh
        const windows = samples(Math.round(w / 24)).slice(1, -1).map((u) => x + u * w - 5)
        return (
          <g key={x}>
            {/* Telhado de casca de cipreste, aceso no alto à esquerda, com as fiadas e os espigões. */}
            <path d={hallRoof(h)} fill={def.url('garden-roof')} />
            <path d={barkLayers(h)} fill="none" stroke="#4E4A7C" strokeWidth={0.45} opacity={0.5} />
            <path d={hallRoof(h)} fill={def.url('distance-sheen')} />
            <path d={hipLeft(h)} stroke={rim} strokeWidth={0.8} />
            <path d={hipRight(h)} stroke="#120F20" strokeWidth={1} />
            {/* Empena com a gelosia, as tábuas hafu, o gegyo e a cumeeira com os oni-ita. */}
            <path d={hallGable(h)} fill="#1E1B34" />
            <path d={gableLattice(h)} stroke="#3C3864" strokeWidth={0.4} />
            <path d={hafuLeft(h)} stroke={rim} strokeWidth={0.9} />
            <path d={hafuRight(h)} stroke="#100E1C" strokeWidth={0.9} />
            <path d={gegyo(h)} fill="#120F20" />
            <path d={ridge(h)} stroke="#120F20" strokeWidth={2.4} strokeLinecap="round" />
            <path d={ridge(h)} stroke={rim} strokeWidth={0.5} transform="translate(0 -1.1)" />
            <path d={oniIta(h)} fill="#120F20" />
            {/* Parede de shitomido entre os pilares, na sombra do beiral. */}
            <rect x={x} y={y - 2} width={w} height={wh} fill="#221F38" />
            <rect x={x} y={y - 2} width={w} height={wh} fill={def.url('garden-lattice')} opacity={0.5} />
            {windows.map((wx) => (
              <g key={wx}>
                {warm && hall && <ellipse cx={wx + 5} cy={y + wh / 2} rx="10" ry={wh * 0.45} fill={def.url('garden-glow')} opacity={0.35} />}
                <rect x={num(wx)} y={y + 4} width="10" height={wh - 10} fill={warm ? '#E8A94E' : '#2E2A40'} opacity={hall ? 0.75 : 0.35} />
                <rect x={num(wx)} y={y + 4} width="10" height={wh - 10} fill={def.url('garden-lattice')} opacity={warm ? 0.55 : 0.8} />
                {/* A metade de cima do shitomido, erguida e presa sob o beiral. */}
                <path d={`M${num(wx - 1)} ${y + 4}H${num(wx + 11)}L${num(wx + 12)} ${y + 1.6}H${num(wx - 2)}Z`} fill="#15122A" />
                {warm && hall && <path d={`M${num(wx)} ${sill - 0.8}h10`} stroke="#FFC46E" strokeWidth={0.7} opacity={0.55} />}
              </g>
            ))}
            <path d={pillarXs(h).map((px) => `M${num(px)} ${y + 1}V${sill}`).join('')} stroke="#15122A" strokeWidth={1.6} />
            <path d={pillarXs(h).map((px) => `M${num(px - 0.7)} ${y + 2}V${sill}`).join('')} stroke={rim} strokeWidth={0.4} opacity={0.55} />
            {/* Nageshi: a viga de cima e a de baixo amarrando os pilares, com as cabeças de bronze (kanamono). */}
            <path d={`M${x} ${y + 2}H${x + w}M${x} ${sill - 3.4}H${x + w}`} stroke="#15122A" strokeWidth={1.3} />
            <path d={`M${x} ${y + 1.3}H${x + w}M${x} ${sill - 4.1}H${x + w}`} stroke={rim} strokeWidth={0.35} opacity={0.45} />
            <path d={pillarXs(h).map((px) => `M${num(px - 0.7)} ${y + 2}h1.4M${num(px - 0.7)} ${sill - 3.4}h1.4`).join('')} stroke="#9A8A58" strokeWidth={1} opacity={0.5} />
            <rect x={x} y={y - 2} width={w} height="6" fill={def.url('garden-under')} />
            {/* Beiral: a borda grossa das camadas de casca, o fio de luar em cima e as pontas dos caibros embaixo. */}
            <path d={eaveEdge(h)} fill="#14122A" />
            <path d={eave(h, 1.1)} fill="none" stroke="#2A2648" strokeWidth={0.4} />
            <path d={eave(h)} fill="none" stroke={rim} strokeWidth={0.8} />
            <path d={eave(h, 3.4)} fill="none" stroke="#0A0814" strokeWidth={1.2} strokeDasharray="0.9 2" />
            <path d={`M${x - 2} ${sill}H${x + w + 2}`} stroke="#15122A" strokeWidth={2} />
            <path d={`M${x - 2} ${sill - 1}H${x + w + 2}`} stroke={rim} strokeWidth={0.4} opacity={0.5} />
          </g>
        )
      })}

      {/* Kairō: o fundo na sombra, o telhado com o fio de luar e os caibros, os pilares, o guarda-corpo e as lanternas. */}
      <rect y="214" width={W} height="24" fill="#1A1830" />
      {GALLERY_LAMPS.map(([x, on]) => f > on && <ellipse key={x} cx={x} cy="226" rx="16" ry="11" fill={def.url('garden-glow')} opacity={0.75} />)}
      <path d="M0 208.6H680V219H0Z" fill={def.url('garden-gallery')} />
      <path d="M0 212H680M0 215.2H680" stroke="#2C2850" strokeWidth={0.45} opacity={0.8} />
      <path d="M0 209H680" stroke={rim} strokeWidth={0.9} />
      <path d="M0 218.6H680" stroke="#0A0814" strokeWidth={1.3} strokeDasharray="0.9 1.9" />
      <rect y="219" width={W} height="6" fill={def.url('garden-under')} />
      <path d={GALLERY_POSTS.map((x) => `M${x} 219V238`).join('')} stroke="#17152A" strokeWidth={2.2} />
      <path d={GALLERY_POSTS.map((x) => `M${num(Number(x) - 0.9)} 220V238`).join('')} stroke={rim} strokeWidth={0.45} opacity={0.6} />
      <rect y="228.6" width={W} height="6" fill={def.url('garden-lattice')} opacity={0.9} />
      <path d="M0 228.6H680M0 234.6H680" stroke="#2A2646" strokeWidth={1.1} />
      <path d="M0 228H680" stroke={rim} strokeWidth={0.4} opacity={0.5} />
      <path d="M0 237H680" stroke="#100E1C" strokeWidth={2} />
      {GALLERY_LAMPS.map(([x, on]) => (
        <g key={x}>
          <path d={`M${x} 219V221.4`} stroke="#2A2830" strokeWidth={0.6} />
          <path d={`M${x - 3.4} 221.8L${x} 219.6L${x + 3.4} 221.8Z`} fill="#3A3A2E" />
          <path d={galleryLamp(x)} fill={f > on ? '#F4C76A' : '#3E3A34'} stroke="#2E2C24" strokeWidth={0.5} />
          <path d={`M${x} 221.5V227.4M${x - 2.5} 224.4H${x + 2.5}`} stroke="#2E2C24" strokeWidth={0.4} />
          {f > on && <path d={`M${x - 4} 236.2h8`} stroke="#FFC46E" strokeWidth={0.8} opacity={0.5} />}
        </g>
      ))}
    </g>
  )
}
