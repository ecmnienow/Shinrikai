import { add, at, frame, num, pt, samples, useDef, type Pt } from '../../battle/art'
import { axis, fibres, outline, skin, type Bole } from './bole'
import { cushion } from './growth'
import { BARK, DUSK, MIST, MOSS, poly, smooth } from './layout'
import { MossPad } from './Rocks'

/*
 * Os yakusugi: o gigante da esquerda, de que só cabe a metade de cá, e o da direita, recuado na névoa. A casca é de fibras
 * avermelhadas e compridas que torcem em espiral (bole.ts), com nós (kobu), e as raízes que descem por cima dos matacões
 * até o riacho. O sol vem da esquerda e um pouco de frente: a frente acende e o flanco de lá cai na sombra.
 */
const GIANT: Bole = { x: -8, foot: 292, w: 98, lean: 0.06, twist: 0.3, seed: 5 }
const FAR: Bole = { x: 664, foot: 240, w: 40, lean: -0.04, twist: -0.24, seed: 17 }

/** Nó da casca (kobu): sem contorno, só o inchaço que acende em cima à esquerda e escurece embaixo. */
const burl = (c: Pt, rx: number, ry: number) => ({
  shade: `M${pt(add(c, [-rx, 0]))}A${rx} ${ry} 0 0 0 ${pt(add(c, [rx, 0]))}A${rx} ${ry * 0.55} 0 0 1 ${pt(add(c, [-rx, 0]))}Z`,
  lit: `M${pt(add(c, [-rx * 0.9, ry * 0.1]))}A${rx * 0.9} ${ry * 0.9} 0 0 1 ${pt(add(c, [rx * 0.6, -ry * 0.6]))}A${rx * 0.8} ${ry * 0.6} 0 0 0 ${pt(add(c, [-rx * 0.9, ry * 0.1]))}Z`,
})
const BURLS = [burl([52, 112], 13, 10), burl([30, 204], 17, 12), burl([74, 30], 9, 12), burl([84, 238], 8, 6)]

/**
 * Raiz que nasce por trás do pé e desce pelo matacão até a água: um tubo só, que afina, vestido de musgo em cima e com a
 * casca à mostra na barriga (o degradê shiratani-root, de cima para baixo).
 */
const root = (c: Pt[], w0: number, w1: number) => {
  // O lado de cima é o mesmo do começo ao fim: virar a normal a cada ponto torce o tubo numa tábua.
  const up = c[3][0] > c[0][0] ? -1 : 1
  const side = (k: number) => samples(14).map((t) => {
    const { nx, ny } = frame(c, t)
    const r = ((w0 + (w1 - w0) * t ** 0.8) / 2) * k * up
    return add(at(c, t), [nx * r, ny * r])
  })
  return { body: poly([...side(1), ...side(-1).reverse()]), rim: smooth(side(0.92).slice(2, 10)), belly: smooth(side(-0.7).slice(3, 13)) }
}
const ROOTS = [
  root([[56, 258], [124, 254], [178, 264], [222, 300]], 30, 6),
  root([[66, 282], [140, 288], [196, 296], [254, 314]], 22, 5),
  root([[36, 290], [70, 302], [96, 312], [118, 332]], 24, 9),
]
const BASE_MOSS = cushion([skin(GIANT, -6, 282), skin(GIANT, 20, 266), skin(GIANT, 50, 258), skin(GIANT, 76, 262), skin(GIANT, 90, 276)], 5, 12, 470)

export const Trunk = ({ b, strips, fog }: { b: Bole; strips: number; fog: number }) => {
  const def = useDef()
  const f = fibres(b, strips)
  const id = `shiratani-cedar-round-${b.seed}`
  return (
    <g>
      <defs>
        <linearGradient id={def.id(id)} gradientUnits="userSpaceOnUse" x1={num(axis(b, 150) - b.w)} x2={num(axis(b, 150) + b.w)}>
          <stop offset=".22" stopColor={DUSK} stopOpacity={0.22} />
          <stop offset=".5" stopColor={DUSK} stopOpacity={0} />
          <stop offset=".72" stopColor="#120806" stopOpacity={0.3} />
          <stop offset="1" stopColor="#120806" stopOpacity={0.75} />
        </linearGradient>
      </defs>
      <path d={outline(b)} fill={BARK.deep} />
      <path d={f.deep} fill="#3A1F15" />
      <path d={f.mid} fill={BARK.base} />
      <path d={f.lit} fill={BARK.mid} />
      <path d={f.grooves} fill="none" stroke={BARK.deep} strokeWidth={0.9} opacity={0.75} />
      <path d={f.ridges} fill="none" stroke={BARK.lit} strokeWidth={0.6} opacity={0.6} />
      <path d={outline(b)} fill={def.url(id)} />
      {fog > 0 && <path d={outline(b)} fill={MIST} opacity={fog} />}
    </g>
  )
}

/** O gigante da esquerda, com os nós, a cicatriz, o musgo do pé e as raízes sobre as pedras da frente. */
export function Giant() {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('shiratani-root')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#94AC4C" />
          <stop offset=".25" stopColor="#58782C" />
          <stop offset=".55" stopColor="#34481E" />
          <stop offset=".75" stopColor={BARK.base} />
          <stop offset="1" stopColor="#1C0E08" />
        </linearGradient>
      </defs>
      {ROOTS.map(({ body, rim, belly }, k) => (
        <g key={k}>
          <path d={body} transform="translate(2 3)" fill="#0A0E08" opacity={0.35} />
          <path d={body} fill={def.url('shiratani-root')} />
          <path d={belly} fill="none" stroke={BARK.lit} strokeWidth={0.8} opacity={0.4} />
          <path d={rim} fill="none" stroke={MOSS.glow} strokeWidth={1} strokeLinecap="round" opacity={0.5} />
        </g>
      ))}
      <Trunk b={GIANT} strips={34} fog={0} />
      <path d={BURLS.map((b) => b.shade).join('')} fill={BARK.deep} opacity={0.5} />
      <path d={BURLS.map((b) => b.lit).join('')} fill={BARK.lit} opacity={0.45} />
      <MossPad pad={BASE_MOSS} glow={0.4} />
    </g>
  )
}

const FAR_MOSS = cushion([skin(FAR, -90, 242), skin(FAR, -50, 230), skin(FAR, 0, 228), skin(FAR, 50, 232), skin(FAR, 90, 244)], 4, 10, 520)

/** O cedro da direita, atrás da cascata, já lavado pela névoa. */
export const Far = () => (
  <g>
    <Trunk b={FAR} strips={20} fog={0.4} />
    <g opacity={0.75}><MossPad pad={FAR_MOSS} /></g>
  </g>
)
