import { shade, useDef, type Pt } from '../../battle/art'
import './Face.css'

/**
 * Rosto feminino em três quartos, virado para a esquerda, na estética moe dos animes atuais: crânio grande, olhos
 * grandes e baixos com íris em degradê e dois brilhos, nariz de um traço, boca pequena e queixo curto e fino. É o
 * padrão das mulheres das batalhas: desenhado num espaço de 200×240 e encaixado no lugar do rosto da Tamamo-no-Mae
 * por FACE_FIT, entre o cabelo de trás e a franja de cada uma.
 */
type Mouth = 'smile' | 'smirk' | 'open' | 'flat' | 'cat' | 'o' | 'pant' | 'grit' | 'shout' | 'pout' | 'bite'
type Eyes = 'open' | 'heavy' | 'closed' | 'squeeze' | 'wink'

export type FaceShape = {
  name: string
  // Largura e altura dos olhos; inclinação positiva sobe o canto de fora (tsurime), negativa desce (tareme).
  eyeWidth: number
  eyeHeight: number
  tilt: number
  // Pálpebra baixando sobre a íris (jitome, sono).
  lidCut: number
  lowerLash: boolean
  lashes: number
  doubleLid: boolean
  // Pupila em anel, sem brilho: o olhar vazio da yandere.
  hollow: boolean
  // Sobrancelha: positivo sobe o começo (aflita), negativo desce (brava).
  browAngle: number
  mouth: Mouth
  // Índice em OUTLINES: o formato de testa, bochechas e queixo.
  outline: number
  hatch: boolean
  mole: boolean
}

/**
 * Contorno em três quartos: testa (forehead), bochechas (cheek: largura; cheekDrop: altura do ponto mais largo),
 * mandíbula (jaw: largura; jawDrop: altura do ângulo) e queixo (chin: comprimento; chinWidth: largura da ponta).
 * Os pontos de cada lado formam uma curva sempre convexa, sem reentrância na têmpora nem calombo na bochecha.
 */
export type FaceOutline = { name: string; forehead: number; cheek: number; cheekDrop: number; jaw: number; jawDrop: number; chin: number; chinWidth: number }

const outline = (name: string, v: Partial<FaceOutline>): FaceOutline => ({ name, forehead: 0, cheek: 0, cheekDrop: 0, jaw: 0, jawDrop: 0, chin: 0, chinWidth: 0, ...v })

export const OUTLINES = [
  outline('Oval suave', {}),
  outline('Coração', { forehead: 4, cheek: 1, jaw: -8, chin: 3, chinWidth: -3 }),
  outline('Redondo', { cheek: 4, cheekDrop: 4, jaw: 6, chin: -4, chinWidth: 4 }),
  outline('V marcado', { cheek: -1, jaw: -10, chin: 8, chinWidth: -4 }),
  outline('Maçãs altas', { cheek: 3, cheekDrop: -8, jaw: -4, chin: 2 }),
  outline('Longo', { forehead: -2, cheek: -2, cheekDrop: 4, jaw: -2, chin: 10 }),
  outline('Infantil', { forehead: 6, cheek: 3, cheekDrop: 8, jaw: 2, chin: -6, chinWidth: 2 }),
  outline('Diamante', { forehead: -4, cheek: 4, jaw: -6, chin: 4, chinWidth: -2 }),
  outline('Quadrado suave', { jaw: 8, jawDrop: -6, chinWidth: 5 }),
  outline('Ovo', { forehead: 3, jaw: -2, chin: 4, chinWidth: 2 }),
]

export type FacePalette = { skin: string; lid: string; iris: [string, string]; lips: string; blush: string; brow: string }

const shape = (name: string, v: Partial<FaceShape>): FaceShape => ({
  name, eyeWidth: 1, eyeHeight: 1, tilt: 0, lidCut: 0, lowerLash: false, lashes: 1, doubleLid: false, hollow: false,
  browAngle: 0, mouth: 'smile', outline: 0, hatch: false, mole: false, ...v,
})

export const FACES = [
  shape('Tareme gentil', { tilt: -4, eyeHeight: 1.05, browAngle: 2, hatch: true }),
  shape('Tsurime orgulhosa', { tilt: 6, eyeHeight: 0.9, lowerLash: true, lashes: 2, browAngle: -3, mouth: 'smirk', outline: 3 }),
  shape('Olhos redondos', { eyeWidth: 1.05, eyeHeight: 1.15, mouth: 'open', outline: 2, hatch: true }),
  shape('Jitome', { tilt: 1, lidCut: 0.38, mouth: 'flat' }),
  shape('Onee-san', { tilt: -2, eyeWidth: 1.1, eyeHeight: 0.95, lowerLash: true, lashes: 3, doubleLid: true, outline: 9, mole: true }),
  shape('Raposa', { tilt: 9, eyeWidth: 1.15, eyeHeight: 0.7, lowerLash: true, lashes: 2, browAngle: -1, mouth: 'cat', outline: 3 }),
  shape('Yandere', { tilt: -1, eyeHeight: 1.1, lidCut: 0.1, hollow: true, browAngle: 1, hatch: true }),
  shape('Hime', { tilt: -1, eyeWidth: 0.95, doubleLid: true, mouth: 'flat', outline: 2 }),
  shape('Sonolenta', { tilt: -3, lidCut: 0.25, browAngle: 1, mouth: 'open', outline: 6, hatch: true }),
  shape('Beleza fria', { tilt: 4, eyeWidth: 1.1, eyeHeight: 0.85, lowerLash: true, lashes: 2, doubleLid: true, browAngle: -1, mouth: 'flat', outline: 5 }),
]

/**
 * Expressão por situação, somada ao formato: sobrancelha (brow: positivo sobe o começo, aflita; negativo desce, brava;
 * knit: franze para o meio), pálpebra (lid), abertura (open), tamanho da íris (pupil: menor no susto e na raiva),
 * boca, olhos, suor, lágrima, rubor de vergonha (flush) e o olhar (gaze: a íris corre para o canto, negativo para o
 * lado do aluno). gasp, shy e wink são os momentos do ciclo da isca; sultry (pálpebras pesadas, olhar de canto e a boca
 * entreaberta) é a isca sedutora e bite, o lábio de baixo preso nos dentes, o momento em que ela provoca.
 */
export type Expression = 'calm' | 'plea' | 'smirk' | 'fierce' | 'shout' | 'pain' | 'weary' | 'closed' | 'gasp' | 'shy' | 'wink' | 'sultry' | 'bite'
type Mood = { brow: number; knit: number; lid: number; open: number; pupil: number; gaze: number; mouth?: Mouth; eyes: Eyes; sweat: boolean; tear: boolean; flush: boolean }

const CALM: Mood = { brow: 0, knit: 0, lid: 0, open: 1, pupil: 1, gaze: 0, eyes: 'open', sweat: false, tear: false, flush: false }
const MOODS: { [k in Expression]: Partial<Mood> } = {
  calm: {},
  plea: { brow: 3, open: 1.05, mouth: 'o', tear: true },
  smirk: { brow: -1.5, lid: 0.22, mouth: 'smirk' },
  fierce: { brow: -4, knit: 2, lid: 0.08, pupil: 0.8, mouth: 'grit' },
  shout: { brow: -5, knit: 3, open: 1.12, pupil: 0.7, mouth: 'shout' },
  pain: { brow: 4, knit: 3, eyes: 'squeeze', mouth: 'grit', sweat: true },
  weary: { brow: 3, knit: 1, lid: 0.35, mouth: 'pant', sweat: true, tear: true },
  closed: { brow: 2, eyes: 'closed', mouth: 'pant' },
  gasp: { brow: 3, open: 1.12, pupil: 0.75, mouth: 'o' },
  shy: { brow: 2, eyes: 'closed', flush: true },
  wink: { brow: -1, eyes: 'wink', mouth: 'smirk' },
  sultry: { brow: -0.8, lid: 0.3, gaze: -0.14, mouth: 'pout' },
  bite: { brow: 0.6, lid: 0.26, gaze: -0.14, mouth: 'bite', flush: true },
}

const FACE_FIT = 'translate(325.34 46.51) scale(.29)'
const E = 128
const f = (v: number) => +v.toFixed(1)
const P = (p: Pt) => `${f(p[0])} ${f(p[1])}`
// Multiplica os canais: k < 1 escurece (sombra da própria pele, quente ou fria), k > 1 clareia até o branco.
// Mancha difusa: a cor some do centro para a borda, no lugar de um filtro de desfoque, que pesaria com 7 rostos por mulher.
const Soft = ({ id, color, opacity }: { id: string; color: string; opacity: number }) => (
  <radialGradient id={id}>
    <stop offset="0" stopColor={color} stopOpacity={opacity} />
    <stop offset="1" stopColor={color} stopOpacity={0} />
  </radialGradient>
)
// Contorno fechado e suave (Catmull-Rom em cúbicas) pelos pontos.
const closed = (p: Pt[]) => `M${P(p[0])}${p.map((b, i) => {
  const a = p[(i - 1 + p.length) % p.length]
  const c = p[(i + 1) % p.length]
  const e = p[(i + 2) % p.length]
  return `C${P([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${P([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${P(c)}`
}).join('')}Z`

// Olho moe: dir 1 é o de perto (canto de dentro à esquerda), -1 o de longe, mais estreito pelo escorço.
function Eye({ cx, cy, w, h, dir, p, c, eyes, pupil, gaze, slit, id }: { cx: number; cy: number; w: number; h: number; dir: number; p: FaceShape; c: FacePalette; eyes: Eyes; pupil: number; gaze: number; slit: boolean; id: string }) {
  const inner: Pt = [cx - dir * w / 2, cy - h * 0.05]
  const outer: Pt = [cx + dir * w / 2, cy - p.tilt]
  const k = dir > 0 ? 1 : 0.85
  // Traço da cor da íris bem escurecida, quase preto mas nunca preto: firme como nanquim sem endurecer o rosto.
  const liner = shade(c.iris[1], 0.3)
  if (eyes === 'closed') {
    return <path d={`M${P(inner)}Q${P([cx, cy + h * 0.35])} ${P(outer)}l${dir * 4} -1.6`} fill="none" stroke={liner} strokeWidth={3 * k} strokeLinecap="round" strokeLinejoin="round" />
  }
  // Olhos apertados de dor: o ângulo aponta para o nariz.
  if (eyes === 'squeeze') {
    return <path d={`M${P([outer[0], cy - h * 0.35])}L${P([cx - dir * w * 0.25, cy])}L${P([outer[0], cy + h * 0.3])}`} fill="none" stroke={liner} strokeWidth={3 * k} strokeLinecap="round" strokeLinejoin="round" />
  }
  const top = cy - h * 0.62 + (p.lidCut + (eyes === 'heavy' ? 0.4 : 0)) * h * 1.2
  const lid: [Pt, Pt] = [[inner[0] + dir * w * 0.1, top], [outer[0] - dir * w * 0.25, top - p.tilt]]
  const white = `M${P(inner)}C${P(lid[0])} ${P(lid[1])} ${P(outer)}C${P([outer[0] - dir * w * 0.05, cy + h * 0.45])} ${P([inner[0] + dir * w * 0.2, cy + h * 0.5])} ${P(inner)}Z`
  // Pálpebra superior em faixa grossa que engrossa para fora e termina numa asa virada para baixo; a borda de baixo
  // invade um pouco o branco para não abrir fresta entre os dois.
  const lash = `M${P([inner[0], inner[1] + 0.5])}C${P([lid[0][0], lid[0][1] - 2.2 * k])} ${P([lid[1][0], lid[1][1] - 5.5 * k])} ${P([outer[0] + dir * 5 * k, outer[1] - 3.5 * k])}L${P([outer[0] + dir * 7 * k, outer[1] - 0.2 * k])}L${P([outer[0] + dir, outer[1] + 1.4 * k])}C${P([lid[1][0], lid[1][1] + 1.2])} ${P([lid[0][0], lid[0][1] + 0.8])} ${P([inner[0], inner[1] + 0.5])}Z`
  // Cílio de baixo afinando do canto de fora até o meio do olho.
  const low: Pt = [outer[0] + dir * 0.5, outer[1] + 1.5]
  const lower = `M${P(low)}Q${P([outer[0] - dir * w * 0.12, cy + h * 0.42 + 1.4 * k])} ${P([cx, cy + h * 0.36])}Q${P([outer[0] - dir * w * 0.12, cy + h * 0.33])} ${P(low)}Z`
  // Sombra azulada que a pálpebra projeta no branco e no alto da íris.
  const cast = `M${P(inner)}C${P([lid[0][0], lid[0][1] + h * 0.32])} ${P([lid[1][0], lid[1][1] + h * 0.32])} ${P(outer)}V${f(top - h)}H${f(inner[0])}Z`
  const iris: Pt = [cx - w * (0.06 - gaze), cy + h * 0.02]
  const rx = w * 0.34 * pupil
  const ry = h * 0.5 * pupil
  const glint: Pt = [iris[0] - rx * 0.3, Math.max(iris[1] - ry * 0.38, top + ry * 0.32)]
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-iris`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(c.iris[1], 0.45)} />
          <stop offset=".45" stopColor={c.iris[1]} />
          <stop offset=".85" stopColor={c.iris[0]} />
          <stop offset="1" stopColor={shade(c.iris[0], 1.25)} />
        </linearGradient>
        <Soft id={`${id}-glow`} color="#FFFFFF" opacity={0.85} />
        <clipPath id={id}><path d={white} /></clipPath>
      </defs>
      <path d={`M${P([inner[0] + dir * w * 0.2, top - 7])}Q${P([cx, top - 11 - p.tilt * 0.5])} ${P([outer[0] - dir * 2, outer[1] - 10])}`} fill="none" stroke={shade(c.skin, 0.6)} strokeWidth={0.9} strokeLinecap="round" opacity={p.doubleLid ? 0.8 : 0.45} />
      {p.doubleLid && <path d={`M${P([inner[0] + dir * w * 0.35, top - 10])}Q${P([cx + dir * w * 0.1, top - 14 - p.tilt * 0.5])} ${P([outer[0] - dir * 3, outer[1] - 13])}`} fill="none" stroke={shade(c.skin, 0.65)} strokeWidth={0.7} strokeLinecap="round" opacity={0.5} />}
      <ellipse cx={cx} cy={top - 4} rx={w * 0.55} ry={h * 0.22} fill={c.lid} opacity={0.25} />
      <path d={white} fill="#FFFFFF" />
      <g clipPath={`url(#${id})`}>
        <ellipse cx={iris[0]} cy={iris[1]} rx={rx} ry={ry} fill={`url(#${id}-iris)`} stroke={shade(c.iris[1], 0.5)} strokeWidth={1} />
        <ellipse cx={iris[0]} cy={iris[1]} rx={rx * 0.74} ry={ry * 0.74} fill="none" stroke={shade(c.iris[1], 0.55)} strokeWidth={0.6} opacity={0.5} />
        {p.hollow
          ? <ellipse cx={iris[0]} cy={iris[1]} rx={rx * 0.62} ry={ry * 0.62} fill="none" stroke={shade(c.iris[1], 0.5)} strokeWidth={0.9} />
          : <ellipse cx={iris[0]} cy={iris[1] - ry * 0.08} rx={rx * (slit ? 0.12 : 0.36)} ry={ry * (slit ? 0.8 : 0.42)} fill={shade(c.iris[1], 0.35)} opacity={0.9} />}
        {p.hollow && <circle cx={iris[0]} cy={iris[1]} r={rx * 0.16} fill={shade(c.iris[1], 0.3)} />}
        {/* Meia-lua clara na base da íris: a luz que atravessa e volta do fundo do olho. */}
        <path d={`M${P([iris[0] - rx * 0.72, iris[1] + ry * 0.28])}Q${P([iris[0], iris[1] + ry * 1.15])} ${P([iris[0] + rx * 0.72, iris[1] + ry * 0.28])}Q${P([iris[0], iris[1] + ry * 0.72])} ${P([iris[0] - rx * 0.72, iris[1] + ry * 0.28])}Z`} fill={shade(c.iris[0], 1.6)} opacity={p.hollow ? 0.3 : 0.75} />
        <path d={cast} fill="#4A5A88" opacity={0.3} />
      </g>
      {!p.hollow && (
        <g fill="#FFFFFF">
          <ellipse cx={glint[0]} cy={glint[1]} rx={rx * 0.75} ry={ry * 0.6} fill={`url(#${id}-glow)`} />
          <ellipse cx={glint[0]} cy={glint[1]} rx={rx * 0.34} ry={ry * 0.27} />
          <circle cx={iris[0] + rx * 0.42} cy={iris[1] + ry * 0.34} r={rx * 0.13} opacity={0.9} />
        </g>
      )}
      <path d={lash} fill={liner} />
      {Array.from({ length: p.lashes + 1 }, (_, n) => (
        <path key={n} d={`M${P([outer[0] - dir * (n * 3.4 + 0.5), outer[1] - 3.4 - n * 0.9 + (top - cy + h * 0.62) * 0.5])}q${dir * 3} -.6 ${dir * 4.6} ${-2.4 - n * 0.8}`} fill="none" stroke={liner} strokeWidth={1.1 * k} strokeLinecap="round" />
      ))}
      <path d={lower} fill={liner} opacity={p.lowerLash ? 0.95 : 0.55} />
    </g>
  )
}

const MOUTHS = {
  smile: (m: Pt) => `M${P([m[0] - 6, m[1]])}Q${P([m[0], m[1] + 3])} ${P([m[0] + 6, m[1] - 0.5])}`,
  smirk: (m: Pt) => `M${P([m[0] - 5, m[1]])}Q${P([m[0] + 1, m[1] + 1.5])} ${P([m[0] + 6, m[1] - 2])}`,
  flat: (m: Pt) => `M${P([m[0] - 4, m[1]])}L${P([m[0] + 4, m[1]])}`,
  cat: (m: Pt) => `M${P([m[0] - 7, m[1] - 1])}Q${P([m[0] - 4, m[1] + 3])} ${P(m)}Q${P([m[0] + 4, m[1] + 3])} ${P([m[0] + 7, m[1] - 1])}`,
  open: (m: Pt) => `M${P([m[0] - 6, m[1]])}Q${P([m[0], m[1] + 1])} ${P([m[0] + 6, m[1]])}Q${P([m[0] + 1, m[1] + 8])} ${P([m[0] - 6, m[1]])}Z`,
  o: (m: Pt) => `M${P([m[0] - 3, m[1] + 1])}Q${P([m[0], m[1] - 2])} ${P([m[0] + 3, m[1] + 1])}Q${P([m[0], m[1] + 5])} ${P([m[0] - 3, m[1] + 1])}Z`,
  pant: (m: Pt) => `M${P([m[0] - 5, m[1]])}Q${P([m[0], m[1] - 1])} ${P([m[0] + 5, m[1]])}Q${P([m[0], m[1] + 6])} ${P([m[0] - 5, m[1]])}Z`,
  grit: (m: Pt) => `M${P([m[0] - 8, m[1] - 1])}Q${P([m[0], m[1] - 3])} ${P([m[0] + 8, m[1] - 1])}L${P([m[0] + 7, m[1] + 4])}Q${P([m[0], m[1] + 6])} ${P([m[0] - 7, m[1] + 4])}Z`,
  shout: (m: Pt) => `M${P([m[0] - 9, m[1] - 2])}Q${P([m[0], m[1] - 4])} ${P([m[0] + 9, m[1] - 2])}Q${P([m[0] + 6, m[1] + 14])} ${P([m[0], m[1] + 14])}Q${P([m[0] - 7, m[1] + 13])} ${P([m[0] - 9, m[1] - 2])}Z`,
  // Entreaberta: uma fresta em lente, mais funda no meio.
  pout: (m: Pt) => `M${P([m[0] - 4.4, m[1]])}Q${P([m[0], m[1] - 0.9])} ${P([m[0] + 4.8, m[1] - 0.5])}Q${P([m[0] + 0.4, m[1] + 1.8])} ${P([m[0] - 4.4, m[1]])}Z`,
  // Lábio de cima reto e tenso sobre os dentes que prendem o de baixo.
  bite: (m: Pt) => `M${P([m[0] - 5, m[1] - 0.2])}Q${P([m[0], m[1] - 1])} ${P([m[0] + 5.4, m[1] - 0.8])}`,
}
// Bocas preenchidas: por dentro, a cor do lábio escurecida; os dentes cerrados ficam brancos.
const FILLED: Mouth[] = ['open', 'o', 'pant', 'shout', 'pout']
// Bocas fechadas ou quase, que ganham lábios cheios: o arco do cupido em cima e o lábio de baixo em volume, com o
// brilho úmido; no bite o lábio de baixo fica mais cheio e prensado, com os dentes de cima à mostra.
const LIPPED: Mouth[] = ['smile', 'smirk', 'flat', 'cat', 'pout', 'bite']
function Lips({ m, mouth, c }: { m: Pt; mouth: Mouth; c: FacePalette }) {
  const bite = mouth === 'bite'
  const low = bite ? 1.4 : 2.2
  const deep = bite ? 5.6 : 6.6
  return (
    <g>
      <path d={`M${P([m[0] - 5, m[1] - 0.4])}Q${P([m[0] - 2.4, m[1] - 3])} ${P([m[0] - 0.2, m[1] - 1.8])}Q${P([m[0] + 2, m[1] - 3])} ${P([m[0] + 5.4, m[1] - 0.8])}Q${P([m[0] + 0.4, m[1] - 0.4])} ${P([m[0] - 5, m[1] - 0.4])}Z`} fill={c.lips} opacity={0.4} />
      <path d={`M${P([m[0] - 4.6, m[1] + low])}Q${P([m[0] + 0.4, m[1] + deep + 1])} ${P([m[0] + 5, m[1] + low - 0.2])}Q${P([m[0] + 0.4, m[1] + low + 1.4])} ${P([m[0] - 4.6, m[1] + low])}Z`} fill={c.lips} opacity={bite ? 0.7 : 0.5} />
      <ellipse cx={m[0] + 0.8} cy={m[1] + low + (deep - low) * 0.55} rx="1.8" ry="0.6" fill="#FFFFFF" opacity={0.6} />
      {/* Os dentes da frente, de lado, afundando no lábio de baixo. */}
      {bite && <path d={`M${P([m[0] + 0.2, m[1] - 0.4])}H${f(m[0] + 2.8)}V${f(m[1] + 0.8)}Q${P([m[0] + 1.5, m[1] + 1.5])} ${P([m[0] + 0.2, m[1] + 0.8])}Z`} fill="#FFFFFF" stroke={shade(c.lips, 0.6)} strokeWidth={0.3} />}
    </g>
  )
}

// slit: pupila em fenda, os olhos da raposa.
export function Face({ shape: p, palette: c, expression = 'calm', eyes, slit = false, id: name }: { shape: FaceShape; palette: FacePalette; expression?: Expression; eyes?: Eyes; slit?: boolean; id: string }) {
  const id = useDef().id(name)
  const mood = { ...CALM, ...MOODS[expression] }
  const q = { ...p, lidCut: p.lidCut + mood.lid }
  const look = eyes ?? mood.eyes
  const mouth = mood.mouth ?? p.mouth
  const brow = p.browAngle + mood.brow
  const sh = shade(c.skin, 0.85)
  const liner = shade(c.iris[1], 0.45)
  const o = OUTLINES[p.outline]
  const C = 200 + o.chin
  const contour = closed([[104, 34], [146 + o.forehead, 50], [160 + o.forehead * 0.5, 92], [161 + o.cheek, 128 + o.cheekDrop], [150 + o.cheek * 0.8 + o.jaw, 160 + o.jawDrop],
    [126 + o.jaw * 0.6, 186 + o.chin * 0.6], [98 + o.chinWidth, C - 2], [86, C], [77 - o.chinWidth * 0.5, C - 5], [66 - o.cheek * 0.4, 180 + o.chin * 0.3],
    [57 - o.cheek, 150 + o.cheekDrop], [55 - o.cheek * 0.6, 124], [57 - o.forehead * 0.3, 96], [62 - o.forehead * 0.4, 70], [76, 48]])
  const nearH = 30 * p.eyeHeight * mood.open
  const farH = 28 * p.eyeHeight * mood.open
  const B = E - nearH * 0.75 - 9
  const m: Pt = [90, E + 52 + o.chin * 0.4]
  return (
    <g transform={FACE_FIT}>
      <defs>
        <clipPath id={`${id}-face`}><path d={contour} /></clipPath>
        <Soft id={`${id}-blush`} color={c.blush} opacity={0.75} />
        <Soft id={`${id}-shadow`} color={shade(c.blush, 0.6)} opacity={0.55} />
        <linearGradient id={`${id}-fringe`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sh} stopOpacity={0.9} />
          <stop offset="1" stopColor={sh} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={contour} fill={c.skin} />
      {/* Sombra chapada de anime no lado de perto, sombra difusa da franja na testa e blush esfumado sob os olhos. */}
      <g clipPath={`url(#${id}-face)`}>
        <path d={`M150 40C170 90 172 150 140 196L200 240V0Z`} fill={sh} opacity={0.4} />
        <rect x="0" y="30" width="200" height={B - 26} fill={`url(#${id}-fringe)`} />
        <ellipse cx="122" cy={E + 25} rx="24" ry="11" fill={`url(#${id}-blush)`} />
        <ellipse cx="60" cy={E + 25} rx="10" ry="8" fill={`url(#${id}-blush)`} opacity={0.85} />
      </g>
      <path d={contour} fill="none" stroke={shade(c.skin, 0.45)} strokeWidth={1.7} strokeOpacity={0.85} strokeLinejoin="round" />
      {mood.flush && <ellipse cx="118" cy={E + 25} rx="32" ry="14" fill={`url(#${id}-blush)`} />}
      {(p.hatch || mood.flush) && <path d={`M114 ${E + 23}l-3 6M120 ${E + 23}l-3 6M126 ${E + 23}l-3 6`} fill="none" stroke={shade(c.blush, 0.75)} strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />}

      <path d={`M${P([100 - mood.knit * 2, B - brow * 2 + mood.knit])}Q${P([118, B - 5 - brow * 0.5])} ${P([138, B + 2 + brow])}Q${P([118, B - 3.6 - brow * 0.5])} ${P([100 - mood.knit * 2, B + 1.6 - brow * 2 + mood.knit])}Z`} fill={c.brow} opacity={0.95} />
      <path d={`M${P([76 + mood.knit * 2, B + 1 - brow * 2 + mood.knit])}Q${P([63, B - 3.4 - brow * 0.5])} ${P([54, B + 3.6 + brow])}Q${P([63, B - 2.2 - brow * 0.5])} ${P([76 + mood.knit * 2, B + 2.4 - brow * 2 + mood.knit])}Z`} fill={c.brow} opacity={0.95} />
      <Eye cx={118} cy={E} w={34 * p.eyeWidth} h={nearH} dir={1} p={q} c={c} eyes={look === 'wink' ? 'closed' : look} pupil={mood.pupil} gaze={mood.gaze} slit={slit} id={`${id}-near`} />
      <Eye cx={67} cy={E + 1} w={20 * p.eyeWidth} h={farH} dir={-1} p={q} c={c} eyes={look === 'wink' ? 'open' : look} pupil={mood.pupil} gaze={mood.gaze} slit={slit} id={`${id}-far`} />
      {mood.tear && look === 'open' && <ellipse cx={126} cy={E + nearH * 0.5} rx="5" ry="1.8" fill="#E2F4FF" opacity={0.85} />}
      {mood.sweat && <path d={`M152 ${E - 40}q-4.4 7.4 0 10.4q4.4 -3 0 -10.4Z`} fill="#D6ECFF" stroke={shade(c.skin, 0.6)} strokeWidth={1} />}

      {/* Nariz só em sombra esfumada com um ponto de luz, boca pequena e, na onee-san, a pinta sob o olho. */}
      <ellipse cx="84" cy={E + 35} rx="5" ry="3.6" fill={`url(#${id}-shadow)`} />
      <circle cx="87" cy={E + 32} r=".9" fill="#FFFFFF" opacity={0.6} />
      {LIPPED.includes(mouth) && <Lips m={m} mouth={mouth} c={c} />}
      <path d={MOUTHS[mouth](m)} fill={mouth === 'grit' ? '#FFFFFF' : mouth === 'pout' ? shade(c.lips, 0.62) : FILLED.includes(mouth) ? shade(c.lips, 0.42) : 'none'} stroke={shade(c.lips, 0.4)} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      {mouth === 'grit' && <path d={`M${m[0] - 7} ${m[1] + 1.6}H${m[0] + 7}`} stroke={shade(c.lips, 0.6)} strokeWidth={1} />}
      {mouth === 'shout' && <path d={`M${m[0] - 8} ${m[1] - 1.6}Q${m[0]} ${m[1] - 3.4} ${m[0] + 8} ${m[1] - 1.6}L${m[0] + 7.4} ${m[1] + 1.4}Q${m[0]} ${m[1]} ${m[0] - 7.4} ${m[1] + 1.4}Z`} fill="#FFFFFF" />}
      {/* Língua rosada no fundo da boca aberta. */}
      {(mouth === 'open' || mouth === 'shout' || mouth === 'pant') && <ellipse cx={m[0] + 0.5} cy={m[1] + (mouth === 'shout' ? 10 : 4.6)} rx={mouth === 'shout' ? 5.4 : 3.4} ry={mouth === 'shout' ? 2.8 : 1.8} fill={shade(c.blush, 0.95)} />}
      {!FILLED.includes(mouth) && mouth !== 'grit' && <path d={`M${m[0] - 2} ${m[1] + 4}Q${m[0] + 1} ${m[1] + 5} ${m[0] + 3} ${m[1] + 4}`} fill="none" stroke={c.lips} strokeWidth={1.1} strokeLinecap="round" opacity={0.5} />}
      {p.mole && <circle cx="136" cy={E + 20} r="1.1" fill={liner} />}
    </g>
  )
}
