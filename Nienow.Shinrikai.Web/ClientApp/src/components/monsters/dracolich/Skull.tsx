import type { SVGProps } from 'react'
import { blob, noise, num, pt, useDef, type Pt } from '../../battle/art'
import type { JawMotion } from '../Dragon'
import { BLOOD, BLOOD_DARK, BONE_EDGE, BONE_SHADE, FIBER } from './flesh'

// Cabeça (nas coordenadas dela, antes de encolher): a pele já caiu quase toda e mostra o crânio de dragão, de focinho
// comprido terminando num gancho, com a crista de espinhos no alto, a sobrancelha pesada sobre a órbita enorme (o olho
// aceso no fundo), o furo redondo diante dela, a narina em gota perto da ponta, o arco da bochecha e dentes grandes e
// cônicos, dois pares de chifres para trás (os de cima vêm do dragão) e dois espinhos na quina da mandíbula; o osso
// velho tem estrias na ponta do focinho, poros, costuras entre as placas e rachaduras naturais. Até 75% os músculos da
// mordida continuam presos nele. Sobram retalhos de couro podre no focinho e na nuca, encolhendo a cada faixa, tiras de
// carne decomposta penduradas, balançando (caído, com a cabeça no chão, elas somem; até 75% só no focinho, para não
// cobrir os músculos), e sangue verde escorrendo da boca; o osso racha a partir de 50%.
const SKULL = 'M145 114C139 110 136 102 139 96C141 90 147 87 155 87C162 86 166 89 172 88C186 86 196 84 206 81C215 79 222 75 232 73C246 70 262 71 274 75C284 79 290 87 290 96C290 104 287 110 282 114C250 114 200 114 164 112C158 112 153 114 149 115C147 115.5 146 115 145 114Z'
const MANDIBLE = 'M152 120C150 124 152 128 158 129C166 131 176 132 186 133C214 137 262 137 284 131C292 126 294 118 290 112C282 117 272 120 258 121C226 123 186 122 158 119C155 118.5 153 119 152 120Z'
// Aberturas do crânio, que o deixam em barras de osso: a narina, a janela pequena do focinho, a grande janela diante
// da órbita (antorbital) e uma fenda na bochecha, embaixo e à frente do chifre de baixo. Atrás da órbita o osso fica
// inteiro: é nele que nascem os chifres de cima (262–274, 80–84) e os de baixo (272–276, 98–104).
const OPENINGS = [
  'M166 94C170 89 180 87 188 89C184 93 175 96 166 94Z',
  'M184 101C186 98 192 97 196 99C194 103 188 105 184 101Z',
  'M200 97C204 90 214 87 222 89C227 91 228 97 225 102C221 107 211 108 205 105C200 103 199 100 200 97Z',
  'M256 108C259 105 265 105 268 107C266 110 260 111 256 108Z',
]
const ORBIT_PATH = 'M228 86C232 79 248 77 256 82C261 86 260 96 255 102C250 107 240 108 234 104C228 99 225 92 228 86Z'
const ORBIT: Pt = [243, 93]
const PITS: Pt[] = [[200, 104], [222, 108], [262, 92], [273, 88], [190, 99], [180, 104], [232, 110], [281, 96]]
// Pontos como traços de comprimento zero: a ponta redonda faz o círculo.
const dots = (list: Pt[]) => list.map((p) => `M${pt(p)}h0`).join('')
const CRACKS = ['M214 80L210 86L213 91L209 98', 'M266 74L262 79L265 84M178 88L182 93L179 97']
// Ponta do focinho: estrias finas, como queratina gasta, e a cúpula sobre a narina.
const SNOUT_LINES = 'M141 99C146 97 152 96 159 96M140 103C146 102 152 101 159 101M142 107C147 106 152 106 157 106M147 91C151 90 156 90 161 91M144 111C147 110 150 110 153 110'
// Rachaduras naturais do osso velho (sempre), costuras em zigue-zague entre as placas e poros espalhados.
const NATURAL_CRACKS = 'M196 84L199 88L197 92L200 97M199 88L203 89M224 99L228 102L226 106M262 84L266 88L264 93L268 98M266 88L270 87M176 99L172 103L175 108M240 74L238 78L241 81M282 90L279 95L283 99M158 89L160 93M214 104L218 107L216 111'
const zigzag = (pts: Pt[]) => pts.slice(1).map((b, i) => {
  const a = pts[i]
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4))
  const [nx, ny] = [-(b[1] - a[1]) / (n * 2.4), (b[0] - a[0]) / (n * 2.4)]
  return Array.from({ length: n }, (_, k) => {
    const f = (k + 1) / n
    const w = k % 2 ? -1 : 1
    return `L${num(a[0] + (b[0] - a[0]) * f + nx * w)} ${num(a[1] + (b[1] - a[1]) * f + ny * w)}`
  }).join('')
}).join('')
const SUTURES = [[[188, 86], [190, 96], [186, 110]], [[222, 77], [224, 86], [222, 98]], [[260, 76], [262, 84]], [[256, 104], [266, 111]]].map((pts) => `M${pt(pts[0] as Pt)}${zigzag(pts as Pt[])}`).join('')
const PORES: Pt[] = Array.from({ length: 70 }, (_, i): Pt => [146 + noise(i + 600) * 140, 86 + noise(i + 700) * 25]).filter(([x, y]) => Math.hypot((x - 243) / 18, (y - 93) / 15) > 1 && Math.hypot((x - 212) / 8, (y - 95) / 8) > 1 && y < 112 - Math.max(0, 160 - x) * 0.1 && y > 92 - (x - 150) * 0.12)
// Chifres de baixo (o par que falta, saindo da bochecha para trás, como os de cima): espinha cúbica da base à ponta e
// largura na base. O de lá fica mais alto, menor e na sombra.
export const LOWER_HORNS: [Pt[], number][] = [[[[272, 98], [294, 96], [318, 99], [340, 108]], 5.5], [[[276, 104], [300, 104], [326, 110], [352, 125]], 7]]
const cubic = ([a, b, c, d]: Pt[], t: number): Pt => [0, 1].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t ** 2 * c[i] + t ** 3 * d[i]) as Pt
// Chifre afinando ao longo da espinha, com anéis de crescimento e estrias ao comprido.
const hornOf = (spine: Pt[], width: number) => {
  const side = (t: number, k: number): Pt => {
    const [p, q] = [cubic(spine, Math.max(0, t - 0.01)), cubic(spine, Math.min(1, t + 0.01))]
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    const c = cubic(spine, t)
    const h = width * (1 - t) ** 0.85 * k
    return [c[0] - ((q[1] - p[1]) / len) * h, c[1] + ((q[0] - p[0]) / len) * h]
  }
  const ts = Array.from({ length: 17 }, (_, i) => i / 16)
  const line = (k: number, to = 1) => ts.filter((t) => t <= to).map((t, i) => `${i ? 'L' : 'M'}${pt(side(t, k))}`).join('')
  return {
    outline: `${line(1)}${[...ts].reverse().map((t) => `L${pt(side(t, -1))}`).join('')}Z`,
    rings: [0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((t) => `M${pt(side(t, 1))}Q${pt(cubic(spine, t + 0.04))} ${pt(side(t, -1))}`).join(''),
    grooves: `${line(0.45, 0.85)}${line(-0.3, 0.8)}`,
  }
}
export function Horn({ spine, width, shade }: { spine: Pt[]; width: number; shade?: boolean }) {
  const { outline, rings, grooves } = hornOf(spine, width)
  return (
    <g>
      <path d={outline} fill="url(#dragon-horn)" stroke="#3A2C24" strokeWidth={0.8} />
      {shade && <path d={outline} fill="#1A0D0A" opacity={0.4} />}
      <path d={grooves} fill="none" stroke="#4E3F33" strokeWidth={0.5} opacity={0.6} />
      <path d={rings} fill="none" stroke="#4E3F33" strokeWidth={0.8} opacity={0.6} />
      <path d={rings} fill="none" stroke="#FFF3DC" strokeWidth={0.5} opacity={0.45} transform="translate(-0.8 -0.6)" />
    </g>
  )
}
// Espinhos da crista (base no alto do crânio), apontando para trás.
const CREST: Pt[] = [[238, 73], [248, 71.5], [258, 71.5], [268, 73.5], [278, 77.5], [286, 84]]
// Dentes [x, tamanho], maiores na frente; curvam um pouco para trás.
export const UPPER: [number, number][] = [[150, 9], [158, 15], [167, 9], [176, 11], [186, 13], [196, 10], [206, 9], [216, 8], [226, 7], [236, 6], [246, 5], [256, 4]]
export const LOWER: [number, number][] = [[157, 7], [163, 12], [172, 7], [181, 8], [191, 10], [201, 7], [211, 6], [221, 5], [231, 5], [241, 4], [251, 4]]
const tooth = (x: number, y: number, len: number, dir: number) => {
  const w = 1.2 + len * 0.18
  const tip = y + len * dir
  return `M${num(x - w)} ${num(y)}C${num(x - w * 0.6)} ${num(y + len * 0.5 * dir)} ${num(x - 0.2)} ${num(y + len * 0.9 * dir)} ${num(x + 0.6)} ${num(tip)}C${num(x + w * 0.3)} ${num(y + len * 0.6 * dir)} ${num(x + w * 0.7)} ${num(y + len * 0.3 * dir)} ${num(x + w)} ${num(y)}Z`
}
const UPPER_TEETH = UPPER.map(([x, len]) => tooth(x, 112 + (x - 150) * 0.012, len, 1)).join('')
const LOWER_TEETH = LOWER.map(([x, len]) => tooth(x, 122 + (x - 157) * 0.01, len, -1)).join('')
// Espinhos altos e finos, os do meio maiores, curvando para trás.
const CREST_SPIKES = CREST.map(([x, y], i) => {
  const h = 10 + 6 * Math.sin((Math.PI * (i + 0.5)) / CREST.length)
  return `M${x - 3} ${y + 1}Q${num(x + 0.5)} ${num(y - h * 0.5)} ${num(x + h * 0.55)} ${num(y - h)}Q${num(x + 3)} ${num(y - h * 0.35)} ${x + 3.5} ${y + 1}Z`
}).join('')
// Abertura do osso: fundo escuro, sombra na borda de cima e brilho na de baixo, que dão a espessura.
function Opening({ d }: { d: string }) {
  return (
    <g>
      <path d={d} fill="#0D0806" stroke="#2A2218" strokeWidth={0.9} />
      <path d={d} fill="none" stroke="#F2EAD6" strokeWidth={0.6} opacity={0.4} transform="translate(0.4 0.8)" />
    </g>
  )
}

const Teeth = ({ d }: { d: string }) => <path d={d} fill={useDef().url('dracolich-tooth')} stroke={BONE_EDGE} strokeWidth={0.5} />

// Músculos da mordida, ainda presos no crânio até 75% e soltos dali em diante: o temporal, do alto do crânio atrás da
// órbita até o processo da mandíbula, e o masseter, do arco da bochecha até a quina dela. Apodrecem no lugar, com
// furos que mostram o osso e gotas de sangue verde nas bordas; a ponta presa na mandíbula acompanha a boca ao abrir.
type FanPts = { a: Pt; b: Pt; co: Pt; c: Pt; d: Pt; ci: Pt; cl: Pt; cr: Pt }
// Furo de podridão: centro, raio e quanto acompanha a mandíbula.
type RotHole = [Pt, number, number]
const TEMPORAL: FanPts = { a: [253, 79], b: [288, 86], co: [272, 73], c: [255, 109], d: [268, 112], ci: [262, 114], cl: [246, 94], cr: [293, 104] }
const MASSETER: FanPts = { a: [226, 106], b: [274, 109], co: [250, 103], c: [242, 133], d: [288, 129], ci: [266, 138], cl: [222, 123], cr: [289, 115] }
const TEMPORAL_HOLES: RotHole[][] = [[[[270, 92], 3, 0]], [[[270, 92], 4, 0], [[262, 101], 2.5, 0.2]]]
const MASSETER_HOLES: RotHole[][] = [[[[252, 118], 3, 0.5]], [[[252, 118], 4.5, 0.5], [[270, 121], 3, 0.6], [[240, 112], 2, 0.2]]]
const MUSCLE_BEADS: RotHole[][] = [[[[258, 129], 1.3, 0.9], [[283, 104], 1.3, 0.1]], [[[236, 124], 1.3, 0.6], [[258, 129], 1.3, 0.9], [[276, 126], 1.3, 0.9], [[283, 104], 1.3, 0.1]]]
const mix = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]
const bez = (p: Pt, c: Pt, q: Pt, t: number) => mix(mix(p, c, t), mix(c, q, t), t)
const oval = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 0 ${num(x + rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 0 ${num(x - rx)} ${num(y)}Z`

// Formas do músculo em leque (origem a–b, inserção c–d, lados curvos por cl e cr): contorno, fibras convergindo para a
// inserção, o tendão claro na ponta, o miolo mais claro e os furos com o osso.
function fanShapes({ a, b, co, c, d, ci, cl, cr }: FanPts, holes: [Pt, number, number?][], n = 10, tendon = 0.18) {
  const fibers = Array.from({ length: n - 1 }, (_, i) => [mix(a, b, (i + 1) / n), mix(cl, cr, (i + 1) / n), mix(c, d, (i + 1) / n)])
  const t = 1 - tendon
  const mid = mix(mix(a, b, 0.5), mix(c, d, 0.5), 0.4)
  return {
    outline: `M${pt(a)}Q${pt(cl)} ${pt(c)}Q${pt(ci)} ${pt(d)}Q${pt(cr)} ${pt(b)}Q${pt(co)} ${pt(a)}Z`,
    fiber: fibers.map(([p, m, r]) => `M${pt(p)}Q${pt(m)} ${pt(r)}`).join(''),
    band: `M${pt(bez(a, cl, c, t))}Q${pt(mix(mix(a, cl, t), mix(cl, c, t), 0.5))} ${pt(c)}Q${pt(ci)} ${pt(d)}Q${pt(mix(mix(b, cr, t), mix(cr, d, t), 0.5))} ${pt(bez(b, cr, d, t))}Z`,
    tendons: fibers.map(([p, m, r]) => `M${pt(bez(p, m, r, t))}L${pt(r)}`).join(''),
    belly: oval([mid[0] - 2, mid[1] - 2], 9, 6),
    ring: holes.map(([h, r]) => oval(h, r + 1, r * 0.8 + 1)).join(''),
    bone: holes.map(([h, r]) => oval(h, r, r * 0.8)).join(''),
  }
}

/** Músculo podre preso no osso; com a boca aberta, a inserção vai com a mandíbula e o resto estica atrás dela. */
function Muscle({ id, pts, holes, n, jaw }: { id: string; pts: FanPts; holes: RotHole[]; n: number; jaw: JawMotion }) {
  const def = useDef()
  const open = { ...pts, c: jaw.open(pts.c), d: jaw.open(pts.d), ci: jaw.open(pts.ci), cl: jaw.open(pts.cl, 0.5), cr: jaw.open(pts.cr, 0.5) }
  const [shut, wide] = [fanShapes(pts, holes, n), fanShapes(open, holes.map(([h, r, f]): [Pt, number] => [jaw.open(h, f), r]), n)]
  const path = (key: keyof typeof shut, props: SVGProps<SVGPathElement> = {}) => <path d={shut[key]} {...props}>{jaw.sync('d', shut[key], wide[key])}</path>
  return (
    <g>
      <clipPath id={def.id(`dracolich-${id}`)}>{path('outline')}</clipPath>
      {path('outline', { fill: def.url('lich-raw'), stroke: '#1A0D08', strokeWidth: 0.8 })}
      <g clipPath={def.url(`dracolich-${id}`)} fill="none">
        {path('fiber', { stroke: FIBER, strokeWidth: 0.7, opacity: 0.6 })}
        {path('fiber', { stroke: '#F09A80', strokeWidth: 0.4, opacity: 0.45, transform: 'translate(-0.7 -0.5)' })}
        {path('belly', { fill: def.url('lich-wet'), opacity: 0.8 })}
        {path('band', { fill: def.url('lich-tendon') })}
        {path('tendons', { stroke: '#E8D4AC', strokeWidth: 0.45, opacity: 0.6 })}
        {path('ring', { fill: '#2A0808', opacity: 0.75 })}
        {path('bone', { fill: def.url('dracolich-bone') })}
        {path('bone', { fill: def.url('lich-under'), opacity: 0.8 })}
        {path('outline', { stroke: '#0E0304', strokeWidth: 4, opacity: 0.3, transform: 'translate(0 1.4)' })}
        {path('outline', { stroke: def.url('lich-rim'), strokeWidth: 1, transform: 'translate(0 -0.8)' })}
      </g>
    </g>
  )
}

/** attack (id do ataque, 0 sem ele): a mandíbula escancara, e o masseter, que prende nela, estica junto. */
export function Chewing({ s, jaw, attack }: { s: number; jaw: JawMotion; attack: number }) {
  const beads = (move: boolean) => MUSCLE_BEADS[s].map(([p, r, f]) => oval(move ? jaw.open(p, f) : p, r)).join('')
  return (
    <g>
      <Muscle id="temporal" pts={TEMPORAL} holes={TEMPORAL_HOLES[s]} n={10} jaw={jaw} />
      <g key={attack} className={attack > 0 ? 'lich-stretch' : undefined}>
        <Muscle id="masseter" pts={MASSETER} holes={MASSETER_HOLES[s]} n={11} jaw={jaw} />
        <path d={beads(false)} fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.4}>{jaw.sync('d', beads(false), beads(true))}</path>
      </g>
    </g>
  )
}

/**
 * Degradês do crânio, da mandíbula e dos farrapos, uma vez só no começo das defs (DragonLook.defs e a toca do dragão de
 * ossos), e não no Skull: ele é copiado quando os ossos caem ou sobem, e o WebKit prende a mandíbula, que vem antes dele
 * no desenho, à cópia que sai, deixando-a sem tinta.
 */
export function SkullGradients() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('dracolich-bone')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#DDD3B3" />
        <stop offset=".45" stopColor="#C4B994" />
        <stop offset="1" stopColor={BONE_SHADE} />
      </linearGradient>
      <linearGradient id={def.id('dracolich-tooth')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C9BC96" />
        <stop offset=".5" stopColor="#ECE4CC" />
        <stop offset="1" stopColor="#B2A47E" />
      </linearGradient>
      <linearGradient id={def.id('dracolich-shred')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7E2018" />
        <stop offset=".55" stopColor="#451612" />
        <stop offset="1" stopColor="#2C2A18" />
      </linearGradient>
      <radialGradient id={def.id('dracolich-glow')}>
        <stop offset="0" stopColor="#B8FF9E" stopOpacity={0.95} />
        <stop offset=".4" stopColor="#4FD86A" stopOpacity={0.55} />
        <stop offset="1" stopColor="#1B5E27" stopOpacity={0} />
      </radialGradient>
    </>
  )
}

/**
 * Crânio à mostra (também o do dragão de ossos): o osso com as aberturas, os poros, as costuras e as rachaduras, os
 * dentes de cima, a crista, o chifre de baixo do lado de lá e o olho aceso no fundo da órbita até a derrota; blind é a órbita vazia, sem ele.
 */
export function Skull({ s, blind }: { s: number; blind?: boolean }) {
  const lit = s < 4 && !blind
  const def = useDef()
  return (
    <g>
      <Horn spine={LOWER_HORNS[0][0]} width={LOWER_HORNS[0][1]} shade />
      <path d={CREST_SPIKES} fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={0.7} />
      <Teeth d={UPPER_TEETH} />
      <path d={SKULL} fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={0.9} />
      {[[196, 86, 9, 3], [270, 90, 7, 5], [168, 104, 8, 3], [250, 76, 8, 3], [214, 108, 10, 2.5], [278, 104, 5, 4]].map(([x, y, rx, ry], k) => <path key={k} d={blob([x, y], rx, ry, 300 + k * 7, 0.5)} fill={k % 2 ? '#5A6A3A' : '#6B5A40'} opacity={0.4} />)}
      <g fill="none" strokeLinecap="round">
        {/* Brilho no alto do focinho, linhas do gancho da ponta, sobrancelha pesada e arco da bochecha. */}
        <path d="M150 92C172 88 196 85 214 82" stroke="#F2EAD6" strokeWidth={1} opacity={0.5} />
        <path d={SNOUT_LINES} stroke={BONE_EDGE} strokeWidth={0.5} opacity={0.6} />
        <path d="M150 88C156 86 163 87 168 90" stroke="#F2EAD6" strokeWidth={1.2} opacity={0.6} />
        <path d="M146 112C142 108 140 102 142 97" stroke="#2A2218" strokeWidth={1.2} opacity={0.35} />
        <path d={NATURAL_CRACKS} stroke="#2A2218" strokeWidth={0.55} opacity={0.65} strokeLinejoin="round" />
        <path d={SUTURES} stroke={BONE_EDGE} strokeWidth={0.5} opacity={0.55} strokeLinejoin="round" />
        <path d="M190 90C200 92 212 90 226 88M218 101C222 96 226 92 228 90" stroke="#F2EAD6" strokeWidth={0.8} opacity={0.4} />
        <path d="M227 84C236 78 250 77 258 81" stroke="#2A2218" strokeWidth={2.4} opacity={0.45} />
        <path d="M223 81C233 73 252 72 263 77" stroke="#F2EAD6" strokeWidth={2} opacity={0.6} />
        <path d="M220 109C236 112 254 110 271 111" stroke="#2A2218" strokeWidth={1.6} opacity={0.4} />
        <path d="M220 107C236 110 254 108 270 109" stroke="#F2EAD6" strokeWidth={1} opacity={0.5} />
      </g>
      <path d={dots(PITS)} stroke="#2A2218" strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />
      {/* Poros de três tamanhos, cada um num caminho só: um círculo por poro pesava no Firefox. */}
      {[0, 1, 2].map((size) => <path key={size} d={dots(PORES.filter((_, k) => k % 3 === size))} stroke="#3A3022" strokeWidth={0.8 + size * 0.25} strokeLinecap="round" opacity={0.5} />)}
      {OPENINGS.map((d, k) => <Opening key={k} d={d} />)}
      <Opening d={ORBIT_PATH} />
      {lit && <circle cx={ORBIT[0]} cy={ORBIT[1] + 1} r={s === 3 ? 8 : 12} fill={def.url('dracolich-glow')} />}
      {lit && <ellipse cx={ORBIT[0]} cy={ORBIT[1] + 1} rx={2.8} ry={2.2} fill="#EAFFD8" />}
      {CRACKS.slice(0, Math.max(0, s - 1)).map((d, k) => <path key={k} d={d} fill="none" stroke="#1E170F" strokeWidth={0.9} strokeLinejoin="round" />)}
    </g>
  )
}

// Mandíbula (gira junto ao abrir a boca): o osso grosso à mostra, com o sulco, a abertura de trás e os dentes de
// baixo (os degradês vêm com o Skull), e tiras de carne penduradas.
export function Mandible() {
  const def = useDef()
  return (
    <g>
      <Teeth d={LOWER_TEETH} />
      <path d="M280 123C290 123 299 126 310 133C299 133 290 132 282 130ZM274 130C283 132 291 136 300 144C289 142 282 138 275 136Z" fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={0.8} />
      <path d={MANDIBLE} fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={0.9} />
      <path d="M168 128C200 131 240 131 270 127" fill="none" stroke="#2A2218" strokeWidth={0.9} opacity={0.6} />
      <path d="M156 122C153 124 154 127 158 128M196 127L199 131L197 134M236 126L239 130M262 128L259 132L262 134" fill="none" stroke="#2A2218" strokeWidth={0.55} opacity={0.6} />
      <path d="M160 122C196 125 236 125 270 122" fill="none" stroke="#F2EAD6" strokeWidth={0.8} opacity={0.45} />
      {/* Janela grande da mandíbula, atrás, e a pequena diante dela. */}
      <Opening d="M246 125C252 121 270 120 280 122C279 127 268 131 256 130C250 129 246 128 246 125Z" />
      <Opening d="M226 127C229 125 235 125 238 126C236 129 230 130 226 127Z" />
    </g>
  )
}
