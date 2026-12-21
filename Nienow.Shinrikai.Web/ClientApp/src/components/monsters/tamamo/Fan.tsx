import { add, noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { KASANE } from './look'

/*
 * Hiōgi: o leque da corte Heian, de lâminas finas de cipreste (hinoki) presas no pé pelo rebite (kaname) e costuradas
 * perto do alto por um fio de seda, cujas pontas descem do canto como os cordões enfeitados (kazari-ito) com as flores
 * artificiais de pinheiro, ameixeira e tachibana e as borlas. O papel dourado é pintado: o morro com o pinheiro e o
 * regato embaixo, as faixas de névoa suyari-gasumi, o sol vermelho, um grou cruzando e o pó e as folhas de ouro
 * (sunago, kirihaku). A pintura segue o leque aberto: o pé (perto do pivô) é o chão, a borda de fora é o céu.
 *
 * Fechado, o FanArt é desenhado uma vez por lâmina (recortado), então cada camada da pintura é um path só.
 */

// Hiōgi (leque de cipreste) aberto em 90° a partir da mão, com o contorno passando pela ponta de cada vareta.
const FAN_PIVOT: Pt = [288, 152]
const FROM = -165
const TO = -75
const R = 46
// Ponto no leque: raio a partir do pivô e ângulo (de FROM, a borda das cordas, a TO).
const fp = (r: number, a: number): Pt => add(FAN_PIVOT, polar(r, a))
const FAN_CORNER = fp(R, FROM)
const FAN_TIPS = Array.from({ length: 25 }, (_, k) => fp(R, FROM + k * 3.75))
const FAN = `M${pt(fp(6, FROM))}L${FAN_TIPS.map(pt).join('L')}L${pt(fp(6, TO))}Z`
const FAN_RIBS = FAN_TIPS.filter((_, k) => k % 2 === 0).map((tip) => `M${pt(FAN_PIVOT)}L${pt(tip)}`).join('')
// Fora da isca o mesmo leque fica fechado: cada lâmina é um setor de 7,5° da pintura dele, girado até o feixe (centro em
// -120°); nos ataques as lâminas se espalham até os 90° e voltam. O recorte vai do pivô e passa um pouco das bordas,
// para não abrir frestas entre as lâminas.
export const SLATS = Array.from({ length: 12 }, (_, k) => {
  const a = FROM + k * 7.5
  return { d: `M${pt(FAN_PIVOT)}L${pt(fp(50, a - 0.3))}L${pt(fp(50, a + 7.8))}Z`, fold: -123.75 - a }
})
// Os cordões acompanham o canto do leque, que fechado vai com a primeira lâmina para a ponta do feixe.
const CORNER_SHUT = fp(R, FROM + SLATS[0].fold)
export const CORDS_SHUT = `${num(CORNER_SHUT[0] - FAN_CORNER[0])}px ${num(CORNER_SHUT[1] - FAN_CORNER[1])}px`

// Lâminas: as 24 juntas entre as varetas. Cada lâmina cobre a seguinte, então a borda dela joga uma sombra fina do lado
// de dentro e pega luz do lado de fora; perto do pé, a madeira crua aparece sem papel, com o veio do cipreste.
const SEAMS = Array.from({ length: 23 }, (_, k) => FROM + (k + 1) * 3.75)
const SEAM_SHADE = SEAMS.map((a) => `M${pt(fp(8, a + 0.5))}L${pt(fp(R - 0.6, a + 0.35))}`).join('')
const SEAM_LIGHT = SEAMS.map((a) => `M${pt(fp(8, a - 0.35))}L${pt(fp(R - 0.6, a - 0.25))}`).join('')
const GRAIN = SEAMS.flatMap((a, k) => [0.9, 2.2].map((d, i) => {
  const r0 = 6.5 + noise(k * 3 + i + 40) * 1.5
  return `M${pt(fp(r0, a - d))}Q${pt(fp(r0 + 3, a - d + (noise(k + i + 60) - 0.5) * 0.8))} ${pt(fp(r0 + 6 + noise(k + i + 80) * 3, a - d))}`
})).join('')
// Pé de madeira crua, abaixo do papel: faixa do pivô até o raio 12.
const WOOD = `M${pt(fp(6, FROM))}${Array.from({ length: 13 }, (_, k) => `L${pt(fp(12, FROM + k * 7.5))}`).join('')}L${pt(fp(6, TO))}Z`

// Borda laqueada de cada lâmina no alto: o arremate escuro com o fio de ouro, recortado em arco suave de ponta a ponta.
const RIM = FAN_TIPS.map((tip, k) => (k ? `Q${pt(fp(R + 1, FROM + k * 3.75 - 1.875))} ${pt(tip)}` : `M${pt(tip)}`)).join('')
const RIM_GOLD = FAN_TIPS.map((_, k) => {
  const a = FROM + k * 3.75
  return k ? `Q${pt(fp(R - 0.4, a - 1.875))} ${pt(fp(R - 1.4, a))}` : `M${pt(fp(R - 1.4, a))}`
}).join('')

// Uso: o ouro da borda gastou nas pontas das lâminas, onde a manga e os dedos roçam, e mostra a laca escura por baixo;
// no papel logo abaixo, o ouro esfregado deixa ver o fundo pardo em riscos curtos.
const RIM_WEAR = FAN_TIPS.map((_, k) => FROM + k * 3.75).filter((_, k) => noise(k + 990) > 0.4).map((a, k) => `M${pt(fp(R - 1.2, a - 0.4 - noise(k + 995) * 0.8))}L${pt(fp(R - 1.25, a + 0.5))}`).join('')
const RUBBED = Array.from({ length: 16 }, (_, k) => {
  const a = FROM + 1 + noise(k + 1000) * 88
  const r = R - 2.6 - noise(k + 1010) * 3
  return `M${pt(fp(r, a))}L${pt(fp(r - 0.4, a + 0.8 + noise(k + 1020)))}`
}).join('')
// Os dois cantos, por onde ela abre e fecha o leque, ficaram encardidos do toque, numa faixa ao longo da lâmina de fora.
const corner = (a: number, s: number) => `M${pt(fp(12, a))}L${pt(fp(R, a))}Q${pt(fp(R - 1, a + s * 2))} ${pt(fp(R - 4, a + s * 3))}Q${pt(fp(26, a + s * 3.4))} ${pt(fp(12, a + s * 1.4))}Z`
const SOILED = `${corner(FROM, 1)}${corner(TO, -1)}`
// Espessura de cada lâmina de cipreste: a borda de fora mostra o corte claro da madeira, além da junta do papel.
const SLAT_EDGES = SLATS.slice(1).map((_, k) => FROM + (k + 1) * 7.5).map((a) => `M${pt(fp(6.4, a - 0.2))}L${pt(fp(R - 1.6, a - 0.15))}`).join('')

// Fio de seda que costura as lâminas perto do alto: passa por cima de uma e por baixo da seguinte; dos dois cantos ele
// sai e vira os cordões.
const THREAD_R = 41
const THREAD = SEAMS.filter((_, k) => k % 2 === 0).map((a) => `M${pt(fp(THREAD_R + 0.8, a - 1.6))}Q${pt(fp(THREAD_R + 1.6, a))} ${pt(fp(THREAD_R + 0.8, a + 1.6))}`).join('')
const THREAD_HOLES = SEAMS.map((a) => `M${pt(fp(THREAD_R + 0.8, a))}h.01`).join('')

// Faixa de névoa suyari-gasumi: banda em arco (raio, meia largura, ângulo inicial e final) com as pontas arredondadas em
// sobrancelha, a de baixo mais comprida que a de cima, como na pintura yamato-e.
const haze = (r: number, w: number, a1: number, a2: number) => {
  const steps = 10
  const outer = Array.from({ length: steps + 1 }, (_, i) => fp(r + w, a1 + 1.4 + ((a2 - a1 - 2.8) * i) / steps))
  const inner = Array.from({ length: steps + 1 }, (_, i) => fp(r - w, a2 - ((a2 - a1) * i) / steps))
  return `M${pt(outer[0])}${outer.slice(1).map((p) => `L${pt(p)}`).join('')}Q${pt(fp(r + w * 0.6, a2 + 1.6))} ${pt(fp(r - w, a2))}${inner.slice(1).map((p) => `L${pt(p)}`).join('')}Q${pt(fp(r + w * 0.4, a1 - 1.6))} ${pt(outer[0])}Z`
}
const HAZE_BLUE: [number, number, number, number][] = [[27, 3.6, -163, -124], [37, 3, -116, -79], [20, 2.6, -112, -86], [42.4, 2, -161, -140]]
const HAZE_PINK: [number, number, number, number][] = [[31.4, 2, -151, -118], [24, 1.6, -96, -78]]
const HAZES = HAZE_BLUE.map((h) => haze(...h)).join('')
const BLUSH = HAZE_PINK.map((h) => haze(...h)).join('')

// Kirihaku: folhinhas de ouro cortadas em quadrado, mais juntas no céu; sunago: o pó de ouro espalhado.
const LEAF_GOLD = Array.from({ length: 34 }, (_, k) => {
  const [x, y] = fp(14 + noise(k + 500) * 30, FROM + 3 + noise(k + 520) * 84)
  const s = 0.35 + noise(k + 540) * 0.55
  const a = noise(k + 560) * 90
  return `M${pt(add([x, y], polar(s, a)))}L${pt(add([x, y], polar(s, a + 90)))}L${pt(add([x, y], polar(s, a + 180)))}L${pt(add([x, y], polar(s, a + 270)))}Z`
}).join('')
const SUNAGO = Array.from({ length: 70 }, (_, k) => `M${pt(fp(10 + Math.sqrt(noise(k + 600)) * 35, FROM + 2 + noise(k + 640) * 86))}h.01`).join('')

// O sol vermelho com o halo de ouro (no lugar antigo, a 22 e 24 do pivô).
const SUN: Pt = [FAN_PIVOT[0] - 22, FAN_PIVOT[1] - 24]
// Kirikane: os raios de folha de ouro cortada em fio em volta do sol.
const SUN_RAYS = Array.from({ length: 12 }, (_, k) => `M${pt(add(SUN, polar(7.4, k * 30 + 8)))}L${pt(add(SUN, polar(k % 2 ? 9 : 10.4, k * 30 + 8)))}`).join('')

// Desenhos no referencial do leque: o pé em (0, 0) e o alto para -y. Como na pintura de um leque de verdade, o alto é o
// do leque aberto de pé (o eixo do meio, a -120°), não o raio; place os leva ao raio e ao ângulo dados.
const UP = (FROM + TO) / 2
const place = (r: number, a: number, s = 1, tilt = 0) => `translate(${pt(fp(r, a))}) rotate(${num(UP + 90 + tilt)}) scale(${s})`

// Morro (doha) dourado-esverdeado sob o pinheiro, com a borda acesa e as manchas de musgo (tarashikomi).
const MOUND = 'M-16 2C-12 -2 -6 -4.6 0 -4.8C6 -5 11 -3 16 2Z'
const MOUND_EDGE = 'M-15 1.2C-11 -2.2 -5 -4.2 0 -4.4C5 -4.6 10 -2.8 15 1.2'
const MOUND_MOSS = 'M-9 -1.6a1.4 .7 0 1 0 2.8 0a1.4 .7 0 1 0 -2.8 0ZM-2 -3a1.8 .8 0 1 0 3.6 0a1.8 .8 0 1 0 -3.6 0ZM5 -1.8a1.3 .6 0 1 0 2.6 0a1.3 .6 0 1 0 -2.6 0ZM-13 0.6a1 .5 0 1 0 2 0a1 .5 0 1 0 -2 0Z'
// Pinheiro (matsu) torto, o símbolo da longevidade: tronco de casca escamada, galhos e copas em almofadas chatas.
const TRUNK = 'M-1.6 -3C-1.2 -7 -3 -10 -2 -14C-1 -18 -3.4 -21 -2 -25.4C-1.4 -27 -0.6 -28 0 -28.6L1 -28C0.6 -26.6 0 -25.6 0.2 -24C0.8 -20.6 2 -17.6 1 -14C0 -10.4 1.8 -7 1.6 -3Z'
const BARK = 'M-1.4 -5.6l1.6 -.6M-1.8 -8.6l1.8 .4M-1.4 -11.6l1.6 -.8M-1.8 -15l1.4 .6M-1.6 -18.2l1.6 -.4M-2 -21.4l1.8 .6M-1.4 -24.4l1.4 -.6'
const BOUGHS = 'M-1.6 -9.6C-4.4 -10.4 -7.4 -9.6 -10.6 -11.6M0.8 -14.4C3.6 -15.6 6.6 -14.4 9.6 -16.6M-1.8 -19.6C-3.6 -20.6 -5.6 -20.2 -7.8 -22.4M0.2 -23.8C2.2 -24.8 4.2 -24.4 6.2 -25.8M5 -15.2l1.6 -2.4M-6.6 -10.4l-1.4 -2'
// Almofadas de agulhas: topo festonado e base reta (x, y, meia largura).
const PADS: [number, number, number][] = [[-10.6, -11.6, 7.4], [9.6, -16.6, 7], [-7.8, -22.4, 6], [6.2, -25.8, 5.2], [0, -29.6, 4.6], [-3, -15.8, 4]]
const pad = ([x, y, w]: [number, number, number]) => {
  const n = Math.max(3, Math.round(w / 1.6))
  const top = Array.from({ length: n }, (_, i) => {
    const x0 = x - w + (2 * w * i) / n
    const x1 = x - w + (2 * w * (i + 1)) / n
    return `Q${num((x0 + x1) / 2)} ${num(y - 4.4 - (i % 2) * 0.8)} ${num(x1)} ${num(y - 1)}`
  }).join('')
  return `M${num(x - w)} ${num(y + 0.8)}L${num(x - w)} ${num(y - 0.6)}${top}L${num(x + w)} ${num(y + 0.8)}Q${num(x)} ${num(y + 1.8)} ${num(x - w)} ${num(y + 0.8)}Z`
}
const PAD_FILL = PADS.map(pad).join('')
const PAD_LIGHT = PADS.map(([x, y, w]) => `M${num(x - w + 0.6)} ${num(y - 1.2)}Q${num(x - w * 0.3)} ${num(y - 3.4)} ${num(x + w * 0.2)} ${num(y - 2.6)}`).join('')
// Agulhas em leque sobre cada almofada.
const NEEDLES = PADS.flatMap(([x, y, w], k) => Array.from({ length: Math.round(w * 1.2) }, (_, i) => {
  const cx = x - w + 0.8 + ((2 * w - 1.6) * i) / Math.max(1, Math.round(w * 1.2) - 1)
  const lean = (noise(k * 9 + i + 700) - 0.5) * 1.6
  return `M${num(cx)} ${num(y)}l${num(lean - 0.6)} -2.2M${num(cx)} ${num(y)}l${num(lean + 0.6)} -2.2`
})).join('')

// Regato no pé do leque, de margem a margem do outro lado do pinheiro, com as ondinhas em azul e prata.
const STREAM = `M${pt(fp(12.4, -134))}${[-126, -118, -110, -102, -94, -86, -78].map((a, i) => `Q${pt(fp(i % 2 ? 15.6 : 13.2, a + 4))} ${pt(fp(14.2, a))}`).join('')}L${pt(fp(17.6, -78))}${[-86, -94, -102, -110, -118, -126, -134].map((a, i) => `Q${pt(fp(i % 2 ? 16.4 : 18.6, a + 4))} ${pt(fp(17.4, a))}`).join('')}Z`
const RIPPLES = [-128, -120, -112, -104, -96, -88].map((a, i) => `M${pt(fp(15.4 + (i % 2) * 0.8, a))}Q${pt(fp(16.6, a + 1.6))} ${pt(fp(15.6 + (i % 2) * 0.8, a + 3.2))}`).join('')

// Ervas de outono (aki no nanakusa) na beira do morro e do regato: folhas de susuki, as plumas e os botões de kikyō.
const GRASS = Array.from({ length: 16 }, (_, k) => {
  const a = -162 + k * 5.2 + noise(k + 800) * 2
  const h = 4.6 + noise(k + 820) * 3.6
  const lean = (noise(k + 840) - 0.5) * 6
  return `M${pt(fp(12, a))}Q${pt(fp(12 + h * 0.6, a + lean * 0.2))} ${pt(fp(12 + h, a + lean))}`
}).join('')
const PLUMES = [0, 3, 6, 9, 13].map((k) => {
  const a = -162 + k * 5.2 + noise(k + 800) * 2
  const lean = (noise(k + 840) - 0.5) * 6
  const tip = 12 + 4.6 + noise(k + 820) * 3.6
  return `M${pt(fp(tip - 2, a + lean * 0.8))}Q${pt(fp(tip + 0.6, a + lean + 1.2))} ${pt(fp(tip + 1.4, a + lean + 2.6))}`
}).join('')
const KIKYO = [-157, -146, -99, -84].map((a, k) => {
  const [x, y] = fp(15.4 + noise(k + 860) * 2, a)
  return `M${num(x - 0.9)} ${num(y)}a.9 .9 0 1 0 1.8 0a.9 .9 0 1 0 -1.8 0Z`
}).join('')

// Grou (tsuru) cruzando o céu do leque, de asas erguidas: corpo e asas brancos, pescoço, cauda e ponta das asas pretos,
// a coroa vermelha.
const CRANE_WHITE = 'M-6 0C-3 -1.6 2 -1.8 5 -0.8L6.2 -0.4C3 1.4 -2.4 1.6 -6 0ZM-2 -0.8C-0.6 -4 1.4 -7 4.6 -9.4C3.8 -6.2 3.2 -3.2 2.4 -0.8ZM0 -0.8C-2.4 -3 -5.6 -4.6 -9 -5C-6.8 -3.2 -4.4 -1.6 -1.6 -0.2Z'
const CRANE_BLACK = 'M-6 0L-9.4 -0.4L-8.6 0.6L-10 1.4L-6.6 1ZM4.6 -9.4L3.4 -7.6L4.2 -7.2L5.4 -8.6ZM-9 -5L-7.2 -4.6L-7.8 -3.6Z'
const CRANE_NECK = 'M5 -0.8C7 -1.4 9 -2 11.2 -2.2'
const CRANE_LEGS = 'M-4.6 0.6L-11 2.4M-4 0.8L-10.6 3.2'
const CRANE_FEATHERS = 'M0.8 -2.4L3 -6.4M1.6 -1.8L3.8 -5M-1.6 -1.4L-5.4 -3.6M-2.6 -0.8L-6.4 -2.4M-3 0.2L2.6 0'

/** Degradês do papel e da luz, e os recortes do leque e de cada lâmina. */
export function FanDefs() {
  const def = useDef()
  return (
    <defs>
      <radialGradient id={def.id('tamamo-fan')} gradientUnits="userSpaceOnUse" cx={FAN_PIVOT[0]} cy={FAN_PIVOT[1]} r={R}>
        <stop offset="0" stopColor="#8A5A2A" />
        <stop offset=".22" stopColor="#E9D6A8" />
        <stop offset=".62" stopColor="#F7EBCB" />
        <stop offset=".86" stopColor="#E6BC55" />
        <stop offset="1" stopColor="#C7902A" />
      </radialGradient>
      {/* Madeira de cipreste no pé: clara no meio da lâmina, mais escura junto do rebite. */}
      <radialGradient id={def.id('tamamo-fan-wood')} gradientUnits="userSpaceOnUse" cx={FAN_PIVOT[0]} cy={FAN_PIVOT[1]} r="12">
        <stop offset=".4" stopColor="#6E4420" />
        <stop offset=".75" stopColor="#B4844E" />
        <stop offset="1" stopColor="#D6AE78" />
      </radialGradient>
      {/* Luz da lua vindo do alto à esquerda: o lado de fora do leque brilha e o pé, junto da mão, fica na sombra. */}
      <linearGradient id={def.id('tamamo-fan-sheen')} gradientUnits="userSpaceOnUse" x1="250" y1="108" x2="292" y2="150">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.32} />
        <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset=".8" stopColor="#3A2410" stopOpacity={0} />
        <stop offset="1" stopColor="#3A2410" stopOpacity={0.3} />
      </linearGradient>
      <radialGradient id={def.id('tamamo-fan-sun')}>
        <stop offset=".55" stopColor="#D42A3A" />
        <stop offset=".85" stopColor="#B81E2E" />
        <stop offset="1" stopColor="#E6BC55" stopOpacity={0.6} />
      </radialGradient>
      <clipPath id={def.id('tamamo-fan-clip')}><path d={FAN} /></clipPath>
      {SLATS.map(({ d }, k) => <clipPath key={d} id={def.id(`tamamo-slat-${k}`)}><path d={d} /></clipPath>)}
    </defs>
  )
}

// Ume: a flor de ameixeira de cinco pétalas redondas, com os estames.
const ume = ([x, y]: Pt, r: number, turn: number) => Array.from({ length: 5 }, (_, k) => {
  const [cx, cy] = add([x, y], polar(r * 0.55, turn + k * 72))
  return `M${num(cx - r * 0.5)} ${num(cy)}a${num(r * 0.5)} ${num(r * 0.5)} 0 1 0 ${num(r)} 0a${num(r * 0.5)} ${num(r * 0.5)} 0 1 0 ${num(-r)} 0Z`
}).join('')
const umeStamens = ([x, y]: Pt, r: number) => Array.from({ length: 8 }, (_, k) => `M${pt([x, y])}L${pt(add([x, y], polar(r * 0.5, k * 45 + 10)))}`).join('')
// Flores artificiais no canto: três de ameixeira (onde ficavam os pompons), o raminho de pinheiro e a tachibana.
const BLOSSOMS: [number, number, number][] = [[-3, 2, 0], [2, 4, 30], [-1, -2, 60]]
const blossomAt = ([dx, dy]: [number, number, number]): Pt => [FAN_CORNER[0] + dx, FAN_CORNER[1] + dy]
const UME = BLOSSOMS.map((b) => ume(blossomAt(b), 2.6, b[2])).join('')
const UME_HEART = BLOSSOMS.map((b) => umeStamens(blossomAt(b), 2.6)).join('')
const UME_DOTS = BLOSSOMS.map((b) => {
  const [x, y] = blossomAt(b)
  return `M${num(x - 0.5)} ${num(y)}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0Z`
}).join('')
// Pétalas de seda em duas camadas: as de dentro, menores e mais claras, ficam entre as de fora; o tecido puxa uma
// nervura no meio de cada pétala, a borda de cima pega o brilho da seda e os estames terminam em anteras de ouro.
const UME_INNER = BLOSSOMS.map((b) => ume(blossomAt(b), 1.7, b[2] + 36)).join('')
const UME_VEINS = BLOSSOMS.map((b) => Array.from({ length: 5 }, (_, k) => `M${pt(add(blossomAt(b), polar(0.9, b[2] + k * 72)))}L${pt(add(blossomAt(b), polar(2.3, b[2] + k * 72)))}`).join('')).join('')
const UME_SHEEN = BLOSSOMS.map((b) => {
  const [x, y] = blossomAt(b)
  return `M${num(x - 1.9)} ${num(y - 0.9)}Q${num(x - 1)} ${num(y - 2.3)} ${num(x + 0.5)} ${num(y - 2.1)}`
}).join('')
const UME_ANTHERS = BLOSSOMS.map((b) => Array.from({ length: 8 }, (_, k) => `M${pt(add(blossomAt(b), polar(1.3, k * 45 + 10)))}h.01`).join('')).join('')
// Botões de ameixeira ainda fechados, com o cálice escuro, entre as flores abertas.
const BUDS: Pt[] = [[FAN_CORNER[0] + 1.4, FAN_CORNER[1] - 4.4], [FAN_CORNER[0] - 6.2, FAN_CORNER[1] + 3.6]]
const BUD = BUDS.map(([x, y]) => `M${num(x - 0.9)} ${num(y)}a.9 1.1 0 1 0 1.8 0a.9 1.1 0 1 0 -1.8 0Z`).join('')
const CALYX = BUDS.map(([x, y]) => `M${num(x - 0.9)} ${num(y + 0.3)}Q${num(x)} ${num(y + 1.9)} ${num(x + 0.9)} ${num(y + 0.3)}`).join('')

const SPRIG_BASE: Pt = [FAN_CORNER[0] - 4, FAN_CORNER[1] - 3]
const SPRIG = Array.from({ length: 9 }, (_, k) => `M${pt(SPRIG_BASE)}l${pt(polar(3.4 + noise(k + 900) * 1.4, -200 + k * 16))}`).join('')
// Pinha pequena no raminho, com as escamas em losango.
const CONE: Pt = add(SPRIG_BASE, [-1.4, 1.6])
const CONE_SCALES = `M${num(CONE[0] - 0.8)} ${num(CONE[1] - 0.4)}l1.6 .8M${num(CONE[0] - 0.8)} ${num(CONE[1] + 0.4)}l1.6 -.8M${num(CONE[0] - 0.4)} ${num(CONE[1] - 1)}l.8 2`
const TACHIBANA: Pt = [FAN_CORNER[0] + 4.6, FAN_CORNER[1] - 1.6]
// Folhas da tachibana (ângulo, comprimento), com a nervura do meio e as laterais.
const LEAVES: [number, number][] = [[-70, 6], [-20, 5.6], [-120, 5.4]]
const TACHIBANA_LEAVES = LEAVES.map(([a, l]) => {
  const tip = add(TACHIBANA, polar(l, a))
  const mid = add(TACHIBANA, polar(l / 2, a))
  const side = polar(1, a + 90)
  return `M${pt(TACHIBANA)}Q${pt(add(mid, [side[0] * 1.2, side[1] * 1.2]))} ${pt(tip)}Q${pt(add(mid, [-side[0] * 1.2, -side[1] * 1.2]))} ${pt(TACHIBANA)}Z`
}).join('')
const TACHIBANA_RIBS = LEAVES.map(([a, l]) => {
  const vein = (u: number, s: number) => `M${pt(add(TACHIBANA, polar(l * u, a)))}l${pt(polar(0.9, a + s * 40))}`
  return `M${pt(TACHIBANA)}L${pt(add(TACHIBANA, polar(l * 0.92, a)))}${vein(0.4, 1)}${vein(0.4, -1)}${vein(0.65, 1)}${vein(0.65, -1)}`
}).join('')
// Casca da laranjinha: os poros de óleo em pontinhos e o cabinho escuro.
const RIND = Array.from({ length: 7 }, (_, k) => `M${pt(add([TACHIBANA[0], TACHIBANA[1] + 1.2], polar(0.6 + noise(k + 930) * 0.9, k * 51)))}h.01`).join('')
// Flor branca da tachibana ao lado do fruto, de cinco pétalas finas.
const TACHIBANA_FLOWER: Pt = add(TACHIBANA, [2.6, 2.4])
const TACHIBANA_PETALS = Array.from({ length: 5 }, (_, k) => {
  const tip = add(TACHIBANA_FLOWER, polar(1.5, k * 72 - 90))
  return `M${pt(TACHIBANA_FLOWER)}Q${pt(add(TACHIBANA_FLOWER, polar(1.1, k * 72 - 70)))} ${pt(tip)}Q${pt(add(TACHIBANA_FLOWER, polar(1.1, k * 72 - 110)))} ${pt(TACHIBANA_FLOWER)}Z`
}).join('')

// Agemaki: o nó decorativo de quatro alças onde os fios se juntam, logo abaixo do canto, com as duas pontas descendo.
const KNOT: Pt = [FAN_CORNER[0] - 0.6, FAN_CORNER[1] + 9]
const loop = ([x, y]: Pt, a: number, l: number) => {
  const tip = add([x, y], polar(l, a))
  return `M${pt([x, y])}C${pt(add([x, y], polar(l * 0.9, a - 34)))} ${pt(add(tip, polar(1.2, a - 90)))} ${pt(tip)}C${pt(add(tip, polar(1.2, a + 90)))} ${pt(add([x, y], polar(l * 0.9, a + 34)))} ${pt([x, y])}Z`
}
const AGEMAKI = [-90, 180, 0].map((a, k) => loop(KNOT, a, k === 0 ? 2.6 : 3.4)).join('')
const AGEMAKI_CROSS = `M${pt(add(KNOT, [-1.4, -1.4]))}L${pt(add(KNOT, [1.4, 1.4]))}M${pt(add(KNOT, [1.4, -1.4]))}L${pt(add(KNOT, [-1.4, 1.4]))}`
// O vão de cada alça e o lado de baixo delas, na sombra do próprio nó.
const AGEMAKI_HOLES = [-90, 180, 0].map((a, k) => loop(add(KNOT, polar(k === 0 ? 0.9 : 1.2, a)), a, k === 0 ? 1.1 : 1.5)).join('')
// Amarração do fio no canto: as voltas que prendem os cordões na lâmina de fora antes do nó.
const CORNER_WRAP = [0, 1, 2].map((i) => `M${pt(add(FAN_CORNER, [-1.6, 1.6 + i * 1.1]))}l3.2 -.5`).join('')

// Alça para passar no pulso: um cordão vermelho que sai do nó, faz a volta e torna a ele por uma conta corrediça; com o
// leque na mão, pende solta ao lado dos outros.
const STRAP_NECK: Pt = add(KNOT, [-1.2, 4.4])
const STRAP = `M${pt(add(KNOT, [-0.6, 1.4]))}L${pt(STRAP_NECK)}C${pt(add(STRAP_NECK, [-7, 3]))} ${pt(add(STRAP_NECK, [-10, 15]))} ${pt(add(STRAP_NECK, [-5, 19]))}C${pt(add(STRAP_NECK, [-1, 21.6]))} ${pt(add(STRAP_NECK, [2.4, 11]))} ${pt(STRAP_NECK)}`

// Cordões de seda que pendem do canto do leque, nas cores do kasane: cada um passa pelo nó, desce e abre numa borla.
const cordEnd = (k: number): Pt => [FAN_CORNER[0] - 2 + k * 2.2, FAN_CORNER[1] + 82 + k * 3]
const CORDS = KASANE.map((_, k) => {
  const [x, y] = FAN_CORNER
  return `M${pt(FAN_CORNER)}C${num(x - 3 + k)} ${num(y + 30)} ${num(x + 4 + k * 1.6)} ${num(y + 60)} ${pt(cordEnd(k))}`
})
// Torção do fio: um tracejado claro sobre cada cordão dá o brilho do trançado.
const CORD_TWIST = CORDS.join('')
// Borla (fusa): a amarração de ouro na ponta e os fios soltos que abrem em leque, uns mais compridos.
const TASSEL_CAPS = KASANE.map((_, k) => {
  const [x, y] = cordEnd(k)
  return `M${num(x - 1)} ${num(y - 1.4)}h2l.3 2.4h-2.6Z`
}).join('')
const tassel = (k: number) => {
  const [x, y] = cordEnd(k)
  return Array.from({ length: 6 }, (_, i) => {
    const spread = (i - 2.5) * 0.5
    const len = 6 + noise(k * 7 + i + 950) * 3
    return `M${num(x + spread * 0.4)} ${num(y + 1)}Q${num(x + spread)} ${num(y + len * 0.5)} ${num(x + spread * 1.8 + (noise(k + i + 970) - 0.5))} ${num(y + len)}`
  }).join('')
}
// Franja de cima: fios curtos e lustrosos que cobrem a raiz dos compridos; e um fio desgarrado em cada borla, que se
// soltou do feixe de tanto o leque balançar.
const tasselTop = (k: number) => {
  const [x, y] = cordEnd(k)
  return Array.from({ length: 5 }, (_, i) => {
    const spread = (i - 2) * 0.4
    return `M${num(x + spread * 0.3)} ${num(y + 1)}Q${num(x + spread * 0.8)} ${num(y + 2.6)} ${num(x + spread * 1.3)} ${num(y + 3.6 + noise(k * 5 + i + 980) * 1.4)}`
  }).join('')
}
const stray = (k: number) => {
  const [x, y] = cordEnd(k)
  const side = k % 2 ? 1 : -1
  return `M${num(x + side * 0.6)} ${num(y + 3)}C${num(x + side * 2.6)} ${num(y + 5)} ${num(x + side * 1.2)} ${num(y + 7)} ${num(x + side * 3)} ${num(y + 9.4)}`
}
// Cabeça da borla (o botão por onde entra o cordão) e as voltas de fio de ouro que amarram o feixe.
const TASSEL_HEADS = KASANE.map((_, k) => {
  const [x, y] = cordEnd(k)
  return `M${num(x - 0.9)} ${num(y - 1.4)}a.9 1 0 0 1 1.8 0Z`
}).join('')
const CAP_WRAPS = KASANE.map((_, k) => {
  const [x, y] = cordEnd(k)
  return `M${num(x - 1)} ${num(y - 0.7)}h2.1M${num(x - 1.1)} ${num(y)}h2.3M${num(x - 1.2)} ${num(y + 0.6)}h2.4`
}).join('')

// Contas de vidro enfiadas em dois dos cordões, a meio caminho.
const BEADS: [number, number][] = [[1, 0.45], [4, 0.6]]
const bead = ([k, t]: [number, number]): Pt => {
  const [x, y] = FAN_CORNER
  const [ex, ey] = cordEnd(k)
  const c1: Pt = [x - 3 + k, y + 30]
  const c2: Pt = [x + 4 + k * 1.6, y + 60]
  const u = 1 - t
  return [u * u * u * x + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * ex, u * u * u * y + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * ey]
}

/** Cordões de seda com o nó agemaki, as flores artificiais e as borlas, pendendo do canto do leque. */
export function Cords() {
  return (
    <g>
      {/* A alça do pulso, por trás dos cordões, com a conta corrediça no pescoço. */}
      <path d={STRAP} fill="none" stroke="#6E1414" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={STRAP} fill="none" stroke="#C8243A" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={STRAP} fill="none" stroke="#FFD8DC" strokeWidth={0.35} strokeDasharray="0.7 1.4" opacity={0.5} />
      <ellipse cx={STRAP_NECK[0]} cy={STRAP_NECK[1]} rx="1.1" ry="1.3" fill="#E6BC55" stroke="#8A5A1C" strokeWidth={0.3} />
      <circle cx={STRAP_NECK[0] - 0.3} cy={STRAP_NECK[1] - 0.5} r="0.35" fill="#FFF1B0" />
      {CORDS.map((d, k) => <path key={k} d={d} fill="none" stroke={KASANE[k]} strokeWidth={1.1} strokeLinecap="round" />)}
      {/* O lado da sombra de cada cordão, que dá o volume do fio redondo. */}
      <path d={CORD_TWIST} fill="none" stroke="#1E1414" strokeWidth={0.35} opacity={0.3} transform="translate(.35 0)" />
      <path d={CORD_TWIST} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeDasharray="0.8 1.6" strokeLinecap="round" opacity={0.35} />
      <path d={CORNER_WRAP} stroke="#E6BC55" strokeWidth={0.5} strokeLinecap="round" />
      {KASANE.map((c, k) => <path key={c} d={tassel(k)} fill="none" stroke={c} strokeWidth={0.45} strokeLinecap="round" opacity={0.9} />)}
      {/* Por baixo dos fios curtos, a sombra que o feixe faz em si mesmo. */}
      <path d={KASANE.map((_, k) => tassel(k)).join('')} fill="none" stroke="#1E1414" strokeWidth={0.3} strokeLinecap="round" opacity={0.2} transform="translate(.3 .2)" />
      {KASANE.map((c, k) => <path key={c} d={tasselTop(k)} fill="none" stroke={c} strokeWidth={0.5} strokeLinecap="round" />)}
      <path d={KASANE.map((_, k) => tasselTop(k)).join('')} fill="none" stroke="#FFFFFF" strokeWidth={0.2} strokeLinecap="round" opacity={0.4} transform="translate(-.2 0)" />
      {KASANE.map((c, k) => <path key={c} d={stray(k)} fill="none" stroke={c} strokeWidth={0.3} strokeLinecap="round" opacity={0.8} />)}
      <path d={TASSEL_HEADS} fill="#C8243A" stroke="#6E1414" strokeWidth={0.25} />
      <path d={TASSEL_CAPS} fill="#D9AE4E" stroke="#8A5A1C" strokeWidth={0.3} />
      <path d={CAP_WRAPS} stroke="#8A5A1C" strokeWidth={0.25} opacity={0.8} />
      <path d={CAP_WRAPS} stroke="#FFF1B0" strokeWidth={0.2} opacity={0.6} transform="translate(0 -.25)" />
      {BEADS.map((b) => {
        const [x, y] = bead(b)
        return (
          <g key={b[0]}>
            <ellipse cx={x} cy={y} rx="1.4" ry="1.7" fill="#3A6A8E" stroke="#1E3A52" strokeWidth={0.3} />
            <circle cx={x - 0.4} cy={y - 0.6} r="0.45" fill="#FFFFFF" opacity={0.7} />
          </g>
        )
      })}
      {/* O nó agemaki, onde os fios se juntam antes de descer. */}
      <path d={AGEMAKI} fill="#B8322B" stroke="#6E1414" strokeWidth={0.35} />
      <path d={AGEMAKI_HOLES} fill="#4A0E0E" opacity={0.55} />
      <path d={AGEMAKI_CROSS} stroke="#E6BC55" strokeWidth={0.6} strokeLinecap="round" />
      {/* Flores artificiais: o pinheiro e a tachibana atrás, as ameixeiras na frente. */}
      <path d={SPRIG} stroke="#3E5A2A" strokeWidth={0.55} strokeLinecap="round" />
      <path d={SPRIG} stroke="#8AAE6A" strokeWidth={0.2} strokeLinecap="round" opacity={0.7} transform="translate(-.2 -.2)" />
      <ellipse cx={CONE[0]} cy={CONE[1]} rx="1" ry="1.4" fill="#7A5230" stroke="#4A3018" strokeWidth={0.25} />
      <path d={CONE_SCALES} stroke="#4A3018" strokeWidth={0.2} />
      <path d={TACHIBANA_LEAVES} fill="#4E6E2E" stroke="#2E4418" strokeWidth={0.25} />
      <path d={TACHIBANA_RIBS} fill="none" stroke="#9AB86A" strokeWidth={0.18} strokeLinecap="round" opacity={0.8} />
      <path d={TACHIBANA_PETALS} fill="#FBF8F0" stroke="#B8B0A0" strokeWidth={0.18} />
      <circle cx={TACHIBANA_FLOWER[0]} cy={TACHIBANA_FLOWER[1]} r="0.4" fill="#E6BC55" />
      <circle cx={TACHIBANA[0]} cy={TACHIBANA[1] + 1.2} r="1.8" fill="#E89A2A" stroke="#A8601A" strokeWidth={0.3} />
      <path d={RIND} stroke="#A8601A" strokeWidth={0.3} strokeLinecap="round" opacity={0.7} />
      <path d={`M${pt(add(TACHIBANA, [0, -0.6]))}l.3 -.8`} stroke="#3A2A14" strokeWidth={0.35} strokeLinecap="round" />
      <circle cx={TACHIBANA[0] - 0.6} cy={TACHIBANA[1] + 0.6} r="0.5" fill="#FFE2A0" opacity={0.8} />
      <path d={BUD} fill="#E88AA2" stroke="#B85A72" strokeWidth={0.3} />
      <path d={CALYX} fill="none" stroke="#4A2A1E" strokeWidth={0.45} strokeLinecap="round" />
      <path d={UME} fill="#F2B8C6" stroke="#B85A72" strokeWidth={0.35} />
      <path d={UME_INNER} fill="#FBDCE4" stroke="#D88AA0" strokeWidth={0.2} />
      <path d={UME_VEINS} stroke="#D88AA0" strokeWidth={0.15} opacity={0.8} />
      <path d={UME_SHEEN} fill="none" stroke="#FFFFFF" strokeWidth={0.3} strokeLinecap="round" opacity={0.45} />
      <path d={UME_HEART} stroke="#C8243A" strokeWidth={0.3} strokeLinecap="round" />
      <path d={UME_ANTHERS} stroke="#F3D27A" strokeWidth={0.4} strokeLinecap="round" />
      <path d={UME_DOTS} fill="#F3D27A" />
    </g>
  )
}

// Pintura do hiōgi: o pé de madeira, o papel dourado com o regato, o morro e o pinheiro, as névoas, o sol, o grou e o ouro
// em pó e em folha; por cima, as juntas das lâminas, o fio que as costura, a borda laqueada e o rebite.
export function FanArt() {
  const def = useDef()
  return (
    <g>
      <path d={FAN} fill={def.url('tamamo-fan')} stroke="#8A5A2A" strokeWidth={0.7} />
      <g clipPath={def.url('tamamo-fan-clip')}>
        <path d={STREAM} fill="#7FA3C4" opacity={0.75} />
        <path d={RIPPLES} fill="none" stroke="#E8EEF4" strokeWidth={0.45} strokeLinecap="round" opacity={0.8} />
        <path d={HAZES} fill="#9FC2E0" stroke="#6F95BC" strokeWidth={0.35} opacity={0.62} />
        <path d={BLUSH} fill="#F2B8C6" stroke="#C87A92" strokeWidth={0.3} opacity={0.7} />
        <path d={SUN_RAYS} stroke="#D9AE4E" strokeWidth={0.4} strokeLinecap="round" opacity={0.85} />
        <circle cx={SUN[0]} cy={SUN[1]} r="6.6" fill={def.url('tamamo-fan-sun')} opacity={0.88} />
        <g transform={place(12.6, -146, 0.95)}>
          <path d={MOUND} fill="#A89A4A" />
          <path d={MOUND_MOSS} fill="#6E7A2E" opacity={0.7} />
          <path d={MOUND_EDGE} fill="none" stroke="#F3D98A" strokeWidth={0.5} opacity={0.8} />
          <path d={TRUNK} fill="#5A3A22" />
          <path d={`${BOUGHS}${BARK}`} fill="none" stroke="#5A3A22" strokeWidth={0.7} strokeLinecap="round" />
          <path d={PAD_FILL} fill="#2E5A34" />
          <path d={NEEDLES} fill="none" stroke="#1E3E24" strokeWidth={0.22} strokeLinecap="round" opacity={0.8} />
          <path d={PAD_LIGHT} fill="none" stroke="#8AAE6A" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
        </g>
        <path d={GRASS} fill="none" stroke="#6E7A3A" strokeWidth={0.45} strokeLinecap="round" />
        <path d={PLUMES} fill="none" stroke="#F4EBD4" strokeWidth={0.9} strokeLinecap="round" opacity={0.9} />
        <path d={KIKYO} fill="#6A5AAE" />
        <g transform={place(34, -98, 0.92, -14)}>
          <path d={CRANE_WHITE} fill="#FBF8F0" stroke="#8C8478" strokeWidth={0.25} />
          <path d={CRANE_FEATHERS} fill="none" stroke="#B8B0A0" strokeWidth={0.25} strokeLinecap="round" />
          <path d={CRANE_BLACK} fill="#1E1A1A" />
          <path d={CRANE_NECK} fill="none" stroke="#1E1A1A" strokeWidth={0.9} strokeLinecap="round" />
          <path d={CRANE_LEGS} fill="none" stroke="#3A3030" strokeWidth={0.35} strokeLinecap="round" />
          <circle cx="11.2" cy="-2.6" r="0.75" fill="#D42A3A" />
        </g>
        <path d={LEAF_GOLD} fill="#E6BC55" stroke="#B8862A" strokeWidth={0.15} opacity={0.85} />
        <path d={SUNAGO} stroke="#D9AE4E" strokeWidth={0.55} strokeLinecap="round" opacity={0.8} />
        <path d={RUBBED} stroke="#A07A44" strokeWidth={0.35} strokeLinecap="round" opacity={0.55} />
        <path d={SOILED} fill="#5A3A18" opacity={0.16} />
        <path d={FAN} fill={def.url('tamamo-fan-sheen')} />
        <path d={WOOD} fill={def.url('tamamo-fan-wood')} />
        <path d={GRAIN} fill="none" stroke="#5A3418" strokeWidth={0.25} opacity={0.6} />
      </g>
      <path d={SEAM_SHADE} fill="none" stroke="#6A4418" strokeWidth={0.5} opacity={0.32} />
      <path d={SEAM_LIGHT} fill="none" stroke="#FFF6DC" strokeWidth={0.35} opacity={0.4} />
      <path d={FAN_RIBS} fill="none" stroke="#8A5A2A" strokeWidth={0.4} opacity={0.6} />
      <path d={THREAD} fill="none" stroke="#F5EFE3" strokeWidth={0.32} strokeLinecap="round" opacity={0.85} />
      <path d={THREAD_HOLES} stroke="#5A3418" strokeWidth={0.45} strokeLinecap="round" opacity={0.6} />
      <path d={RIM} fill="none" stroke="#3A2414" strokeWidth={1} strokeLinejoin="round" />
      <path d={RIM_GOLD} fill="none" stroke="#F3D27A" strokeWidth={0.4} opacity={0.75} />
      <path d={RIM_WEAR} stroke="#3A2414" strokeWidth={0.5} strokeLinecap="round" />
      <path d={SLAT_EDGES} stroke="#D6AE78" strokeWidth={0.3} opacity={0.6} />
      {/* Kaname: o rebite de metal em borboleta que prende as lâminas no pé. */}
      <path d={`M${pt(FAN_PIVOT)}m-3 -1.6q1.6 -1.4 3 1.6q1.4 -3 3 -1.6q.6 1.6 -3 1.6q-3.6 0 -3 -1.6Z`} fill="#C9B27A" stroke="#6A4A1A" strokeWidth={0.3} />
      <circle cx={FAN_PIVOT[0]} cy={FAN_PIVOT[1]} r="0.8" fill="#8A6A2A" />
    </g>
  )
}
