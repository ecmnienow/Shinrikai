import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, ik, noise, num, samples, STILL, wrap, type Pt } from '../battle/art'
import { stageOf, type DragonEvent } from './Dragon'
import { Colony, Passersby } from '../scenes/Colony'

/*
 * Hitotsume, o mecha de infantaria do inimigo (lenda e batalha em lore.ts): um ashigaru de aço feito em série, de
 * capacete jingasa, tronco de lâminas, ombreira de lâminas amarradas, escudo de pé no ombro de lá, sashimono nas costas
 * e o olho único correndo no trilho do visor. O corpo é um boneco de juntas (perna, braço, tronco e cabeça), cada uma
 * um grupo que gira com transição de CSS: trocar de pose (ajoelhado na isca, em pé, mancando, de joelho, caído) move as
 * juntas até a nova posição. O desenho fica de frente para a esquerda, com o lado de cá no braço do fuzil.
 */

const GROUND = 214
const THIGH = 50
const SHIN = 52
const WAIST = -12
const UPPER = 30
const FORE = 30
// Quadril de lá, recuado e mais alto para dar profundidade; ombros e pescoço no sistema do tronco (cintura na origem).
const FAR_HIP: Pt = [9, -3]
const NECK: Pt = [-4, -62]
const NEAR_SHOULDER: Pt = [-4, -50]
const FAR_SHOULDER: Pt = [8, -53]
// Acima desta fração da vida é a isca: estacionado de joelho diante do mekago; de vida cheia, desligado.
const LURE = 0.875
const EDGE = '#0B0E13'
const BRASS = '#C89A48'
const EYE = '#FF2E3E'

type Tone = { armor: string; dark: string; light: string; lacquer: string; frame: string; metal: string }
const NEAR: Tone = { armor: '#4A586E', dark: '#2E3644', light: '#8494AC', lacquer: '#B23E2C', frame: '#25272D', metal: '#8C949E' }
const FAR: Tone = { armor: '#343E4E', dark: '#20262F', light: '#5A667C', lacquer: '#7E2C20', frame: '#18191E', metal: '#5E646C' }

// Fração da vida perdida a partir da qual aparece cada estrago; a vida da batalha varia (16 pontos na prévia).
const DMG = { dents: 0.12, scorch: 0.18, banner: 0.25, sode: 0.31, hose: 0.37, shield: 0.43, thigh: 0.5, rifle: 0.56, brim: 0.62, chest: 0.68, forearm: 0.81, visor: 0.87, fire: 0.93 }

/**
 * Pose: quadril (hip), inclinação do tronco (lean, negativa para a frente), cabeça, alvo do tornozelo de cada perna com o
 * ângulo do pé (0 = sola no chão), braço de cá e de lá (ombro e cotovelo, 0 = pendurado, positivo para a frente) e o
 * ângulo absoluto da arma na mão (0 = nivelada, positivo de cano para cima).
 */
// toe: dobra da ponta do pé (negativa para cima), para assentá-la no chão quando o pé fica de sola para trás.
type Leg = { ankle: Pt; foot: number; toe?: number }
type Pose = { hip: Pt; lean: number; head: number; near: Leg; far: Leg; arm: number[]; farArm: number[]; aim: number }
const KNELT: Leg = { ankle: [350, 204], foot: -146, toe: -34 }
const POSES: Record<string, Pose> = {
  parked: { hip: [306, 156], lean: -8, head: 16, near: KNELT, far: { ankle: [266, 200], foot: 0 }, arm: [10, 40], farArm: [46, 44], aim: -35 },
  stand: { hip: [300, 104], lean: -4, head: 0, near: { ankle: [284, 200], foot: 0 }, far: { ankle: [326, 200], foot: 0 }, arm: [14, 76], farArm: [16, 30], aim: 0 },
  limp: { hip: [302, 108], lean: -9, head: 6, near: { ankle: [282, 200], foot: 0 }, far: { ankle: [330, 200], foot: 0 }, arm: [26, 60], farArm: [4, 8], aim: -10 },
  kneel: { hip: [306, 156], lean: -16, head: 10, near: KNELT, far: { ankle: [266, 200], foot: 0 }, arm: [34, 46], farArm: [16, 4], aim: -16 },
  dead: { hip: [308, 158], lean: -50, head: 30, near: KNELT, far: { ankle: [344, 204], foot: -146, toe: -34 }, arm: [48, 10], farArm: [44, 8], aim: -84 },
}

// Ângulos da coxa (absoluto), do joelho e do pé (relativos) para o tornozelo cair no alvo com o pé no ângulo pedido.
const legJoints = (hip: Pt, { ankle, foot }: Leg) => {
  const knee = ik(hip, ankle, THIGH, SHIN, 1)
  const thigh = angleOf(hip, knee) - 90
  const shin = angleOf(knee, ankle) - 90
  // Normalizado, para a transição de uma pose a outra não dar uma volta inteira na perna.
  return [wrap(thigh), wrap(shin - thigh), wrap(foot - shin)]
}

/*
 * Patrulha depois da isca: de pé, o mecha avança um passo com cada pé, para com a mira firme e recua para o lugar. Cada
 * quadro dá o deslocamento do quadril, do tornozelo de cá e do de lá (para a frente é -x, o pé sobe em -y); as juntas
 * giram além da pose o que o ik pede, e o Hitotsume.css (hm-gait-t, hm-gait-r) passa pelos 11 quadros nos seus percentuais.
 */
const GAIT: [Pt, Pt, Pt][] = [
  [[0, 0], [0, 0], [0, 0]],
  [[-2, 0], [-7, -9], [0, 0]],
  [[-4, 1], [-14, 0], [0, 0]],
  [[-7, 1], [-14, 0], [0, 0]],
  [[-10, 0], [-14, 0], [-7, -9]],
  [[-14, 1], [-14, 0], [-14, 0]],
  [[-14, 0], [-14, 0], [-14, 0]],
  [[-11, 0], [-14, 0], [-7, -9]],
  [[-8, 1], [-14, 0], [0, 0]],
  [[-5, 0], [-7, -9], [0, 0]],
  [[-1, 1], [0, 0], [0, 0]],
]
// Pés que assentam no chão em cada volta: o quadro, o pé (0 de cá, 1 de lá) e o percentual do ciclo, para o pó subir.
const PLANTS = [[2, 0, 0.16], [5, 1, 0.44], [8, 1, 0.74], [10, 0, 0.9]]
type Gait = { hip: Pt[]; near: number[][]; far: number[][]; pitch: number[] }
// Mancando, a passada encolhe pela metade e o pé de cá, o da coxa aberta, quase não sai do chão: vai arrastado.
const gaitOf = (pose: Pose, stride: number, drag: number): Gait => {
  const frames = GAIT.map(([h, n, f]) => {
    const hip = add(pose.hip, [h[0] * stride, h[1]])
    return {
      hip: [h[0] * stride, h[1]] as Pt,
      near: legJoints(hip, { ...pose.near, ankle: add(pose.near.ankle, [n[0] * stride, n[1] * drag]) }),
      far: legJoints(add(hip, FAR_HIP), { ...pose.far, ankle: add(pose.far.ankle, [f[0] * stride, f[1] * stride]) }),
    }
  })
  const turned = (leg: 'near' | 'far') => frames.map((f) => f[leg].map((a, i) => wrap(a - frames[0][leg][i])))
  return {
    hip: frames.map((f) => f.hip),
    near: turned('near'),
    far: turned('far'),
    // O tronco pende para o lado em que o quadril anda, como quem leva o peso adiante.
    pitch: frames.map((_, i) => (frames[(i + 1) % 11].hip[0] - frames[(i + 10) % 11].hip[0]) * 0.2),
  }
}
// Valores de cada quadro nas variáveis --g0..--g10, que os @keyframes hm-gait-* leem.
const keyed = (values: string[]) => Object.fromEntries(values.map((v, i) => [`--g${i}`, v])) as CSSProperties
const spin = (degs?: number[]) => degs && { className: 'hm-gait-r', style: keyed(degs.map((d) => `${num(d)}deg`)) }
const shift = (pts?: Pt[]) => pts && { className: 'hm-gait-t', style: keyed(pts.map(([x, y]) => `${num(x)}px ${num(y)}px`)) }

/** Junta: grupo deslocado para at e girado deg graus em volta dele, com transição (Hitotsume.css, .hm-j). */
const J = ({ at = [0, 0], deg = 0, className = '', children }: { at?: Pt; deg?: number; className?: string; children: ReactNode }) => (
  <g className={`hm-j ${className}`} style={{ translate: `${num(at[0])}px ${num(at[1])}px`, rotate: `${num(deg)}deg` }}>{children}</g>
)
const P = ({ d, fill, sw = 1.1, op }: { d: string; fill: string; sw?: number; op?: number }) => (
  <path d={d} fill={fill} stroke={EDGE} strokeWidth={sw} strokeLinejoin="round" opacity={op} />
)
const L = ({ d, c = EDGE, sw = 0.8, op }: { d: string; c?: string; sw?: number; op?: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" opacity={op} />
)
const Bolts = ({ at, fill, r = 1.1 }: { at: Pt[]; fill: string; r?: number }) => (
  <>{at.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill={fill} stroke={EDGE} strokeWidth={0.4} />)}</>
)
const delay = (i: number) => ({ '--i': i } as CSSProperties)

// Fumaça que sobe de um estrago, em baforadas defasadas; big para o incêndio e a derrota.
const Smoke = ({ at: [x, y], n = 4, big }: { at: Pt; n?: number; big?: boolean }) => (
  <g className={`hm-smoke ${big ? 'big' : ''}`}>
    {Array.from({ length: n }, (_, i) => <circle key={i} cx={x + (noise(i + x) - 0.5) * 4} cy={y} r={big ? 5 : 3} fill="url(#hm-smoke)" style={delay(i / n)} />)}
  </g>
)
// Faíscas que espirram sem parar de um fio partido.
const Sparks = ({ at: [x, y], dir = 200 }: { at: Pt; dir?: number }) => (
  <g className="hm-sparkle" style={{ translate: `${x}px ${y}px` }}>
    {[-28, -10, 6, 22, 40].map((d, i) => {
      const a = ((dir + d) * Math.PI) / 180
      const r = 6 + noise(i + x) * 6
      return <path key={d} d={`M0 0L${num(Math.cos(a) * r)} ${num(Math.sin(a) * r)}`} stroke="#FFE6A0" strokeWidth={0.7} strokeLinecap="round" style={delay(i / 5)} />
    })}
  </g>
)
// Amassados de bala: o buraco escuro, a borda clara do metal empurrado e um risco do ricochete.
const Dent = ({ at: [x, y], r = 1.6 }: { at: Pt; r?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r + 0.8} fill="#9AA6B8" opacity={0.45} />
    <circle cx={x} cy={y} r={r} fill="#101318" />
    <path d={`M${x - r * 0.4} ${y - r * 0.3}l${num(-r * 2)} ${num(-r * 0.8)}`} stroke="#B8C2D0" strokeWidth={0.5} opacity={0.6} />
  </g>
)

/* ---------------------------------------------------------------- pernas */

// Amassados de bala nas pernas: x, y e a fração da vida perdida em que aparecem (a perna de lá anda mais devagar).
const LEG_DENTS: Record<'thigh' | 'shin', number[][]> = {
  thigh: [[-6, 12, 0.2], [5, 24, 0.33], [-4, 34, 0.47], [6, 38, 0.72]],
  shin: [[-4, 18, 0.27], [10, 40, 0.4], [-8, 36, 0.58], [12, 20, 0.85]],
}
// Riscos de ricochete: a bala que raspa deixa um rasgo claro na tinta, puxado para trás (x, y, comprimento, fração).
const LEG_SCRATCHES: Record<'thigh' | 'shin', number[][]> = {
  thigh: [[-9, 8, 7, 0.16], [-2, 20, 9, 0.29], [3, 34, 6, 0.42], [-7, 42, 8, 0.64]],
  shin: [[-6, 10, 8, 0.23], [4, 30, 7, 0.37], [-3, 44, 6, 0.55], [9, 14, 9, 0.77]],
}
const Scratches = ({ at, w }: { at: number[][]; w: number }) => (
  <>
    {at.map(([x, y, len, from]) => w >= from && (
      <g key={from}>
        <path d={`M${x} ${y}l${len} ${num(len * 0.18)}`} stroke="#C8D0DC" strokeWidth={0.7} strokeLinecap="round" strokeOpacity={0.7} />
        <path d={`M${x + 0.4} ${y + 0.6}l${num(len * 0.8)} ${num(len * 0.15)}`} stroke="#0E1116" strokeWidth={0.4} strokeOpacity={0.6} />
      </g>
    ))}
  </>
)
// Escorrido de sujeira que a chuva da colônia puxa de cada parafuso para baixo.
const Grime = ({ at, len = 8 }: { at: Pt[]; len?: number }) => (
  <>{at.map(([x, y]) => <path key={`${x} ${y}`} d={`M${x} ${y + 1}q0.6 ${len / 2} -0.2 ${len}`} stroke="#0A0C10" strokeWidth={0.9} strokeOpacity={0.22} fill="none" />)}</>
)

const THIGH_SHELL = 'M-11 -2C-14 14 -13 32 -9 46L9 46C12 32 13 14 11 -2Z'
const THIGH_PLATE = 'M-12 2C-14 16 -13 30 -9 42L-3 43C-5 30 -6 16 -5 3Z'
// Casca de trás, que sobra quando a placa da frente cai: a borda rasgada passa pelo meio da coxa.
const THIGH_TORN = 'M1 -2L11 -2C13 14 12 32 9 46L1 46L-1 40L2 33L-1 26L2 18L-1 10L2 4Z'
// Pontas de chapa arrancada que ficam penduradas da borda rasgada, entortadas para fora.
const TORN_FLAPS = ['M-1 10L-4 12L-3 15L-0.6 14', 'M2 18L-2 21L-1 24L1 23', 'M-1 26L-5 29L-4 31L-0.6 30', 'M2 33L-1 36L0.4 38L1.6 36']

function Thigh({ t, bare, w, thrown }: { t: Tone; bare?: boolean; w: number; thrown?: boolean }) {
  return (
    <g>
      <P d="M-7 -4L7 -4L6 48L-6 48Z" fill={t.frame} />
      {/* Esqueleto da coxa: as duas longarinas e as travessas, que só se veem com a placa da frente arrancada. */}
      <L d="M-6 -2L-5 47M5 -2L4.6 47" c="#3A3D46" sw={1.2} />
      <L d="M-6 8L5 4M-5.6 20L5 16M-5.4 32L4.8 28M-5.2 44L4.6 40" c="#2E3138" sw={0.9} />
      {/* Pistão hidráulico da frente e a fiação, à mostra quando a placa cai. */}
      <P d="M-6 6L-1 6L-1 30L-6 30Z" fill={t.metal} sw={0.7} />
      <P d="M-5 30L-2 30L-2 44L-5 44Z" fill="#C8CED6" sw={0.6} />
      <L d="M-4 6C-6 20 -5 34 -3 46M1 4C3 18 2 32 3 46" c="#7A2A22" sw={1.1} />
      <L d="M2 4C4 18 3 32 4 46" c="#2A5A8A" sw={0.9} />
      {bare ? (
        <>
          {/* Servo do quadril, de bobinas à mostra, e o reservatório do fluido com o visor de nível. */}
          <circle cx={-2} cy={6} r={4.4} fill="#3A2A1A" stroke={EDGE} strokeWidth={0.6} />
          <path d="M-5.6 4.4H1.6M-6 6H2M-5.6 7.6H1.6" stroke="#B87A3A" strokeWidth={0.6} />
          <circle cx={-2} cy={6} r={1.2} fill={t.metal} />
          <P d="M-5.4 14L-1.4 14L-1.4 24L-5.4 24Z" fill="#5A626C" sw={0.5} />
          <rect x={-4.6} y={17} width={2.4} height={5} fill="#C89A2A" fillOpacity={0.7} />
          <path d="M-4.6 19.4H-2.2" stroke="#0A0C10" strokeWidth={0.3} />
          {/* Abraçadeiras que prendem o feixe de cabos ao esqueleto. */}
          {[12, 22, 34].map((y) => <rect key={y} x={-0.6} y={y} width={4.4} height={1.6} rx={0.4} fill={t.metal} stroke={EDGE} strokeWidth={0.3} />)}
          <P d={THIGH_TORN} fill={t.armor} />
          {TORN_FLAPS.map((d) => <P key={d} d={`${d}Z`} fill={shadeTone(t.armor)} sw={0.5} />)}
          <L d="M1 -2L-1 40" c={t.light} sw={0.6} op={0.5} />
          {/* Borda da chapa rasgada, com o metal nu brilhando onde a tinta saltou. */}
          <path d="M1 46L-1 40L2 33L-1 26L2 18L-1 10L2 4" fill="none" stroke="#C8CED6" strokeWidth={0.5} strokeOpacity={0.8} />
          <Sparks at={[-3, 24]} dir={190} />
          <Zap at={[-2, 32]} len={5} deg={150} />
          {/* Fio partido pendurado do rasgo, balançando com a ponta de cobre. */}
          <g className="hm-dangle">
            <path d="M-3 28C-6 32 -7 36 -5 40" fill="none" stroke="#7A2A22" strokeWidth={0.9} />
            <path d="M-5 40l-0.6 1.6" stroke="#E8A050" strokeWidth={0.8} strokeLinecap="round" />
          </g>
        </>
      ) : (
        <>
          <P d={THIGH_SHELL} fill={t.armor} />
          <P d={THIGH_PLATE} fill={t.light} sw={0.9} />
          <P d="M-11 12L-6 12L-6.5 22L-11.4 22Z" fill={t.lacquer} sw={0.6} />
          {/* Tinta lascada na quina da placa clara, onde mais bate. */}
          <path d="M-12.4 6l0.8 0.6M-13.2 18l0.6 1M-13 27l0.8 0.4M-12 37l0.6 0.8" stroke="#C8D0DC" strokeWidth={0.6} strokeOpacity={0.7} />
          <L d="M-4 4C-5.4 16 -5.6 30 -3.4 42" c="#E8EEF6" sw={0.4} op={0.4} />
        </>
      )}
      <L d="M-11 15Q0 17 11 14M-10 30Q0 32 11 29" sw={0.6} op={0.7} />
      <L d="M4 2C7 14 7 30 5 42" c={t.light} sw={0.7} op={0.35} />
      {/* Escotilha de inspeção atrás da coxa, com o trinco e a marca 点検 (inspeção). */}
      <P d="M4 33L10 32.4L9.6 42L4.2 42.4Z" fill={shadeTone(t.armor)} sw={0.5} />
      <rect x={6} y={36.4} width={2.4} height={1.2} rx={0.3} fill={t.metal} stroke={EDGE} strokeWidth={0.2} />
      <text x={7} y={34.8} fontSize={1.6} fill="#E8E0C8" fillOpacity={0.7} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">点検</text>
      {/* Degraus embutidos do lado de fora, por onde o piloto sobe até a escotilha do peito. */}
      {[18, 24].map((y) => (
        <g key={y}>
          <rect x={1.4} y={y} width={5.4} height={2} rx={0.6} fill="#0A0C10" />
          <path d={`M1.8 ${y + 0.4}H6.4`} stroke={t.light} strokeWidth={0.3} strokeOpacity={0.5} />
        </g>
      ))}
      <Bolts at={[[-8, 4], [8, 4], [-6, 40], [6, 40]]} fill={t.metal} />
      {/* Granadas de fumaça hōroku presas no gancho da coxa: a bola de ferro com a espoleta e o pino de argola. */}
      {[[9, 8], [9, 15]].map(([x, y], i) => (
        <g key={y}>
          <path d={`M${x - 1} ${y - 2.6}h2`} stroke={t.metal} strokeWidth={0.8} />
          {!(thrown && i === 1) && (
            <g>
              <circle cx={x} cy={y} r={2.4} fill="#3A3D2A" stroke={EDGE} strokeWidth={0.4} />
              <path d={`M${x - 2.2} ${y}h4.4`} stroke="#5A5E3A" strokeWidth={0.3} />
              <rect x={x - 0.6} y={y - 3.4} width={1.2} height={1.2} fill={BRASS} />
              <circle cx={x + 1.2} cy={y - 3.2} r={0.6} fill="none" stroke="#C8D0D8" strokeWidth={0.25} />
            </g>
          )}
        </g>
      ))}
      <Grime at={[[-8, 4], [8, 4], [7, 43]]} />
      <Scratches at={LEG_SCRATCHES.thigh} w={w} />
      {LEG_DENTS.thigh.map(([x, y, from]) => w >= from && <Dent key={from} at={[x, y]} r={1.1} />)}
      {w >= 0.44 && <path d="M6 10l-4 9l3 2l-3 8" fill="none" stroke="#0E1116" strokeWidth={0.8} />}
      {w >= DMG.fire && <ellipse cx={2} cy={20} rx={7} ry={10} fill="url(#hm-scorch)" />}
    </g>
  )
}

function Knee({ t, w }: { t: Tone; w: number }) {
  return (
    <g>
      <circle r={8} fill={t.frame} stroke={EDGE} strokeWidth={1} />
      {/* Rolamento do joelho: o anel dentado do redutor e o eixo, que aparecem pelos lados da joelheira. */}
      <circle r={6.4} fill="none" stroke="#3A3D46" strokeWidth={1.2} strokeDasharray="1 0.8" />
      <circle r={3} fill={t.metal} stroke={EDGE} strokeWidth={0.5} />
      <path d="M-1.6 0H1.6M0 -1.6V1.6" stroke={EDGE} strokeWidth={0.5} />
      {/* Joelheira em duas peças: a de cima articulada sobre a de baixo, que leva a almofada de apoio. */}
      <P d="M-12 4L-10 8L2 9L6 6L4 7L-10 6Z" fill={t.dark} sw={0.6} />
      <P d="M-15 -4L-8 -12L4 -11L9 -2L4 7L-10 8Z" fill={t.armor} />
      <P d="M-15 -4L-8 -12L-3 -11L-6 -3L-10 8Z" fill={t.light} sw={0.6} />
      <L d="M-14 -3L-9 2L3 5" sw={0.6} />
      {/* Almofada de borracha onde ele apoia o joelho no chão, gasta e esbranquiçada de asfalto. */}
      <P d="M-15.4 -3.6L-13 -8L-11 -7L-13.4 -2.6Z" fill="#1A1C20" sw={0.4} />
      <path d="M-14.6 -4.4L-13 -7.2" stroke="#6A6E76" strokeWidth={0.5} strokeOpacity={0.6} />
      {/* Arranhões da almofada contra o asfalto, que aumentam com as quedas de joelho. */}
      {w >= DMG.thigh && <path d="M-14.8 -5.6L-13.8 -5M-14.2 -6.8L-13.2 -6.2M-13.6 -4L-12.8 -3.6" stroke="#9A9EA6" strokeWidth={0.3} />}
      <circle cx={-1} cy={-3} r={1.3} fill={t.lacquer} stroke={EDGE} strokeWidth={0.4} />
      <path d="M5.4 -6.6L8 -2.6" stroke={t.light} strokeWidth={0.5} strokeOpacity={0.4} />
      <Bolts at={[[-9, -9], [2, -9.4], [-11, 5]]} fill={t.metal} r={0.6} />
      {w >= 0.5 && <Dent at={[-9, -4]} r={1} />}
      {w >= 0.78 && <path d="M-13 -4L-9 0L-10 5" fill="none" stroke={EDGE} strokeWidth={0.7} />}
      <text x={-7} y={3.4} fontSize={3.2} fill="#D8DCE2" opacity={0.7} fontFamily="monospace" transform="rotate(-8)">03</text>
    </g>
  )
}

function Shin({ t, w }: { t: Tone; w: number }) {
  return (
    <g>
      <P d="M-6 0L6 0L5 52L-5 52Z" fill={t.frame} />
      {/* Atuador do tornozelo atrás da canela, que desce até o calcanhar. */}
      <P d="M5 30L9 30L8.4 52L5.4 52Z" fill={t.metal} sw={0.5} />
      <P d="M5.6 44L8 44L7.8 54L5.8 54Z" fill="#C8CED6" sw={0.4} />
      <P d="M-10 2C-12 18 -11 36 -8 50L9 50C13 40 19 24 17 8C15 2 10 -2 3 -3L-6 -3Z" fill={t.armor} />
      {/* Quina de cima da canela, mais clara pela luz que vem do alto. */}
      <path d="M-9.6 3C-6 -1.6 4 -3.6 10 -1.6C14 0 16 4 16.6 8" fill="none" stroke={t.light} strokeWidth={0.8} strokeOpacity={0.6} />
      {/* Panturrilha: grelha do ar dos propulsores de manobra e o bocal de trás. */}
      <P d="M8 10L16 11L17 32L9 33Z" fill={t.dark} sw={0.7} />
      <L d="M9.5 14H16M9.8 18H16.4M10 22H16.6M10.2 26H16.6M10.4 30H16.4" c="#05070A" sw={1.2} />
      <L d="M9.5 13.4H16M9.8 17.4H16.4M10 21.4H16.6M10.2 25.4H16.6M10.4 29.4H16.4" c={t.light} sw={0.3} op={0.35} />
      {/* Linha de combustível do bocal, que sobe pela panturrilha até a junta do joelho. */}
      <path d="M15 36C17 30 18 20 16 12C15 8 12 4 8 2" fill="none" stroke="#14171C" strokeWidth={1.4} />
      <path d="M15 36C17 30 18 20 16 12C15 8 12 4 8 2" fill="none" stroke="#5A626C" strokeWidth={0.5} />
      {/* O bocal de manobra dá um tranco de chama no ataque, para firmar o mecha contra o coice. */}
      <path className="hm-vernier" d="M21 37.6Q31 40.5 21 43.4Z" fill="url(#hm-jet)" />
      <P d="M14 36L21 37L20 44L13 42Z" fill={t.frame} sw={0.7} />
      <ellipse cx={20.5} cy={40.5} rx={1.2} ry={3.2} fill="#3A2016" stroke={EDGE} strokeWidth={0.4} />
      <path d="M15 37.6L19.6 38.4M14.6 40.4L19.8 40.8" stroke="#3A3D46" strokeWidth={0.4} />
      {/* 噴射注意 (cuidado com o jato), pintado acima do bocal para a infantaria que passa por trás. */}
      <text x={12.6} y={35} fontSize={1.6} fill="#E8C83A" fillOpacity={0.8} fontFamily="'Noto Sans JP', sans-serif" transform="rotate(4 12.6 35)">噴射注意</text>
      {/* Suneate: as talas da canela, de laca, amarradas por cordões. */}
      <P d="M-11 6L-7 5.5L-6 47L-9 47.5Z" fill={t.lacquer} sw={0.7} />
      <P d="M-6.5 5.5L-2.5 5L-2 46.5L-5.6 47Z" fill={t.lacquer} sw={0.7} />
      <L d="M-10.4 8L-9 44M-5.8 7.6L-4.8 44" c="#E85A44" sw={0.4} op={0.45} />
      <L d="M-11.5 14L-2 13.5M-11 24L-2 23.5M-10.4 34L-2 33.5M-9.8 43L-2 42.5" c="#E8D6B0" sw={0.6} op={0.8} />
      {/* Os nós dos cordões, que ficam do lado de fora de cada tala. */}
      {[13.8, 23.8, 33.8, 42.8].map((y) => <circle key={y} cx={-1.6} cy={y} r={0.7} fill="#E8D6B0" stroke={EDGE} strokeWidth={0.2} />)}
      <L d="M-1 4C1 18 1 34 2 48" c={t.light} sw={0.6} op={0.35} />
      {/* Escotilha da bomba hidráulica, no meio da canela, e a placa de número do lote. */}
      <P d="M-0.6 16L6 15.6L6.2 26L-0.4 26.4Z" fill={shadeTone(t.armor)} sw={0.5} />
      <Bolts at={[[0.6, 17], [5, 16.8], [0.8, 25.2], [5.2, 25]]} fill={t.metal} r={0.45} />
      <rect x={0.6} y={28} width={6} height={2.6} fill="#D8DCE2" fillOpacity={0.6} />
      <text x={3.6} y={30.1} fontSize={1.9} fill="#14171C" textAnchor="middle" fontFamily="monospace">L-117</text>
      <P d="M-8 46L8 46L9 52L-9 52Z" fill={t.dark} sw={0.8} />
      <L d="M-8 48.6H8.6" c="#05070A" sw={0.5} />
      <Bolts at={[[4, 4], [12, 6], [6, 48], [-4, 48]]} fill={t.metal} r={0.9} />
      <Grime at={[[4, 4], [12, 6], [6, 26.4]]} len={7} />
      <Scratches at={LEG_SCRATCHES.shin} w={w} />
      {/* Respingos de lama e pó do asfalto na parte de baixo da canela, que sobem a cada passo. */}
      <path d="M-8 44q1 -1 2 0M-4 41q0.8 -0.6 1.6 0M2 45q1 -0.8 2 0M-9 39l0.6 0.6M5 42l0.8 0.4" stroke="#4A4A46" strokeWidth={0.6} strokeOpacity={0.55} fill="none" />
      {LEG_DENTS.shin.map(([x, y, from]) => w >= from && <Dent key={from} at={[x, y]} r={1.1} />)}
      {/* Talas partidas: a da frente racha e um cordão se solta. */}
      {w >= 0.66 && <path d="M-10.6 28L-7 25L-6.6 31" fill="none" stroke="#2A0A04" strokeWidth={0.9} />}
      {w >= 0.66 && <path d="M-11 24Q-14 28 -12 34" fill="none" stroke="#E8D6B0" strokeWidth={0.6} />}
      {/* Na agonia, a grelha da panturrilha solta fumaça do propulsor engasgado. */}
      {w >= DMG.visor && <Smoke at={[13, 22]} n={3} />}
    </g>
  )
}

// Cravos da sola, à mostra quando o pé fica de sola para cima (o de trás, ajoelhado).
const CLEATS = [-27, -21, -15, -9, -3, 3, 9, 15]

function Foot({ t, toe = 0, ticket }: { t: Tone; toe?: number; ticket?: boolean }) {
  const clip = `hm-toe-${t.armor.slice(1)}`
  return (
    <g>
      {/* Esporão do calcanhar, que crava no asfalto e segura o coice do fuzil. */}
      <P d="M17 10L27 12L26 15L18 14Z" fill={t.frame} sw={0.6} />
      <path d="M26 12.4L28.6 14.2L26 15" fill="#5A626C" stroke={EDGE} strokeWidth={0.4} />
      {/* Ponta do pé: peça à parte, articulada na junta dos dedos, que dobra para assentar no chão ao ajoelhar. */}
      <J at={[-15, 10]} deg={toe}>
        <P d="M-16 4L-14 -3C-11 -6 -7 -7 -3 -7L0.6 -7.4L0 4Z" fill={t.light} sw={0.8} />
        <L d="M-12 -3.6Q-8 -6.4 -3 -6.6" c="#E8EEF6" sw={0.4} op={0.5} />
        <P d="M-17 1.5L0 1.5L0 4L-17 4Z" fill="#141519" sw={0.6} />
        {[-12, -6].map((x) => <rect key={x} x={x} y={3.6} width={3.4} height={1.4} fill="#0A0B0E" />)}
        <L d="M-13 3H0" c="#3A3C44" sw={0.5} />
        <path d="M-15 1.6q3 -1 6 0q4 -0.8 7 0.2" stroke="#4A4A46" strokeWidth={0.6} strokeOpacity={0.6} fill="none" />
        <Bolts at={[[-7, -2]]} fill={t.metal} r={0.9} />
        {/* Faixas de alerta no bico do pé, para a infantaria não ficar embaixo dele. */}
        <clipPath id={clip}><path d="M-16 1.5L-14 -3C-11 -6 -7 -7 -3 -7L0 1.5Z" /></clipPath>
        <path clipPath={`url(#${clip})`} d="M-19 2L-13 -8M-15 2L-9 -8M-11 2L-5 -8M-7 2L-1 -8" stroke="#D8A82A" strokeWidth={1.6} opacity={0.85} />
      </J>
      <P d="M-15.6 14L-14.4 2.6C-10 0.6 -6 0 -2 0C8 0 15 3 18 8L20 14Z" fill={t.armor} />
      <L d="M-15 14L-14.4 3.6" sw={0.7} />
      <P d="M14 6L23 9L22 14L16 14Z" fill={t.dark} sw={0.7} />
      <P d="M-15.6 11.5L21 11.5L21 14L-15.6 14Z" fill="#141519" sw={0.6} />
      {CLEATS.filter((x) => x > -15).map((x) => <rect key={x} x={x} y={13.6} width={3.4} height={1.4} fill="#0A0B0E" />)}
      <L d="M-15 13H18" c="#3A3C44" sw={0.5} />
      {/* Aviso amarelo de 駐車違反 (estacionamento proibido) que o guarda colou no pé, com a ponta solta tremulando. */}
      {ticket && (
        <g transform="rotate(-6 4 6)">
          <rect x={1} y={3} width={7} height={5} fill="#F2D23A" stroke="#8A6A14" strokeWidth={0.2} />
          <text x={4.5} y={5.4} fontSize={1.5} fill="#1A1A1E" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>駐車違反</text>
          <path d="M2 6.6H7M2 7.4H5.6" stroke="#5A4A14" strokeWidth={0.2} />
          <path className="hm-tag" d="M8 3L9.4 2.4L9 4.6Z" fill="#E8C82A" />
        </g>
      )}
      {/* Lama seca de asfalto grudada na borda da sola. */}
      <path d="M2 11.6q3 -0.8 6 0" stroke="#4A4A46" strokeWidth={0.6} strokeOpacity={0.6} fill="none" />
      {/* Kōgake: o peito do pé coberto de placas, com o tornozelo encaixado em cima. */}
      <P d="M-12 3L-4 0.4L-3 6L-11 7.4Z" fill={shadeTone(t.armor)} sw={0.5} />
      <L d="M-11 5L-3.4 3.4" c={t.lacquer} sw={0.8} />
      <P d="M-9 -3L9 -3L12 6L-12 6Z" fill={t.dark} sw={0.8} />
      <circle cx={0} cy={0.4} r={3.4} fill={t.frame} stroke={EDGE} strokeWidth={0.5} />
      <circle cx={0} cy={0.4} r={1.2} fill={t.metal} />
      <L d="M-11 3H11" sw={0.5} />
      {/* Junta dos dedos, com o eixo por cima da dobra. */}
      <circle cx={-14.6} cy={10} r={1.4} fill={t.frame} stroke={EDGE} strokeWidth={0.4} />
      <circle cx={-14.6} cy={10} r={0.5} fill={t.metal} />
      <Bolts at={[[-10, 6], [6, 6], [14, 9]]} fill={t.metal} r={0.9} />
      {/* Olhal de içamento do calcanhar, por onde o guindaste da doca o levanta, com a marca 吊 (içar). */}
      <circle cx={10} cy={2.6} r={1.2} fill="none" stroke={t.metal} strokeWidth={0.6} />
      <text x={13.6} y={5.6} fontSize={2} fill="#E8C83A" fillOpacity={0.8} fontFamily="'Noto Sans JP', sans-serif">吊</text>
    </g>
  )
}

// Ponto p girado deg graus em volta da origem, no sentido do SVG.
const turn = ([x, y]: Pt, deg: number): Pt => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return [x * c - y * s, x * s + y * c]
}

/**
 * Macaco hidráulico entre dois membros: o cilindro preso em top, no membro de cima, e a haste presa em foot, no de
 * baixo (no sistema da junta, girado bend graus). O cilindro gira e a haste corre pela mesma transição das juntas.
 */
function Ram({ top, foot, bend, at, t, body = 22, rod = 34, gait }: { top: Pt; foot: Pt; bend: number; at: Pt; t: Tone; body?: number; rod?: number; gait?: number[] }) {
  const ends = (gait ?? [0]).map((d) => add(at, turn(foot, bend + d)))
  const [end] = ends
  const length = (e: Pt) => Math.hypot(e[0] - top[0], e[1] - top[1])
  return (
    <J at={top} deg={angleOf(top, end) - 90}>
      <g {...spin(gait && ends.map((e) => wrap(angleOf(top, e) - angleOf(top, end))))}>
        <g {...shift(gait && ends.map((e): Pt => [0, length(e) - length(end)]))}>
          <J at={[0, length(end)]}>
            <P d={`M-1.1 ${-rod}L1.1 ${-rod}L1.1 0L-1.1 0Z`} fill="#D8DEE6" sw={0.4} />
            <path d={`M-0.4 ${-rod + 1}V-1`} stroke="#FFFFFF" strokeWidth={0.4} strokeOpacity={0.6} />
            <circle r={2} fill={t.frame} stroke={EDGE} strokeWidth={0.5} />
            <circle r={0.7} fill={t.metal} />
          </J>
        </g>
        <P d={`M-2.6 -2L2.6 -2L2.4 ${body}L-2.4 ${body}Z`} fill={t.metal} sw={0.6} />
        <P d={`M-2.8 ${body - 4}L2.8 ${body - 4}L2.6 ${body + 1}L-2.6 ${body + 1}Z`} fill={t.dark} sw={0.5} />
        <path d={`M-1.4 0V${body - 5}`} stroke="#E8EEF6" strokeWidth={0.5} strokeOpacity={0.45} />
        <path d={`M2.6 3C4.6 6 4.4 ${num(body * 0.55)} 2.6 ${body - 6}`} fill="none" stroke="#14171C" strokeWidth={0.8} />
        {/* Sopro de óleo quente que escapa do selo da haste de tempos em tempos. */}
        <circle className="hm-hiss" cy={body + 1} r={1.6} fill="url(#hm-dust)" style={delay(noise(body + top[0]))} />
        <circle r={2.4} fill={t.frame} stroke={EDGE} strokeWidth={0.5} />
        <circle r={0.8} fill={t.metal} />
      </g>
    </J>
  )
}

function Leg({ angles: [thigh, knee, foot], toe, t, w, bare, thrown, ticket, gait }: { angles: number[]; toe?: number; t: Tone; w: number; bare?: boolean; thrown?: boolean; ticket?: boolean; gait?: number[][] }) {
  const joint = (i: number) => spin(gait?.map((f) => f[i]))
  return (
    <J deg={thigh}>
      <g {...joint(0)}>
        <g transform="scale(1.3 1)"><Thigh t={t} bare={bare} w={w} thrown={thrown} /></g>
        <Ram top={[-15, 20]} foot={[-13, 14]} bend={knee} at={[0, THIGH]} t={t} gait={gait?.map((f) => f[1])} />
        <J at={[0, THIGH]} deg={knee}>
          <g {...joint(1)}>
            <g transform="scale(1.3 1)"><Shin t={t} w={w} /></g>
            <J at={[0, SHIN]} deg={foot}><g {...joint(2)}><g transform="scale(1.18 1)"><Foot t={t} toe={toe} ticket={ticket} /></g></g></J>
            <g transform="scale(1.25 1.1)"><Knee t={t} w={w} /></g>
          </g>
        </J>
      </g>
    </J>
  )
}

/* ---------------------------------------------------------------- quadril */

// Kusazuri: as lâminas da saia, presas por cordões (odoshi) de laca vermelha.
const LAMES = (x0: number, x1: number, y0: number, rows: number, step: number) =>
  Array.from({ length: rows }, (_, i) => {
    const y = y0 + i * step
    return `M${x0 - i * 0.6} ${y}L${x1 + i * 0.4} ${y - 1}L${x1 + i * 0.6} ${y + step}L${x0 - i * 0.9} ${y + step + 1}Z`
  })
// Hishinui: os pontos em X da última lâmina, que travam o cordão na borda de baixo.
const Hishinui = ({ x0, x1, y, n }: { x0: number; x1: number; y: number; n: number }) => (
  <path d={Array.from({ length: n }, (_, i) => { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; return `M${num(x - 1)} ${y - 1}l2 2M${num(x + 1)} ${y - 1}l-2 2` }).join('')} stroke="#E8D6B0" strokeWidth={0.4} strokeOpacity={0.55} />
)

function PelvisBack({ t }: { t: Tone }) {
  const back = LAMES(10, 22, -12, 3, 9)
  return (
    <g>
      {back.map((d) => <P key={d} d={d} fill={FAR.armor} sw={0.8} />)}
      {back.map((_, i) => <L key={i} d={`M13 ${-10 + i * 9}v4M17 ${-10.6 + i * 9}v4M21 ${-11 + i * 9}v4`} c={FAR.lacquer} sw={1} />)}
      <Hishinui x0={9} x1={23} y={16} n={4} />
      {/* Lanterna de ré, vermelha, para quem vem atrás na coluna de marcha. */}
      <rect x={21} y={-10} width={2.4} height={3.4} rx={0.6} fill="#5A0A0A" stroke={EDGE} strokeWidth={0.3} />
      <rect className="hm-glow" x={21.4} y={-9.6} width={1.6} height={2.6} rx={0.4} fill="#FF3A2A" />
      <P d="M-13 -16L13 -16L14 2L5 12L-7 12L-14 2Z" fill={t.frame} />
      {/* Atuador da junta do quadril e os cabos que descem para as pernas. */}
      <circle cx={0} cy={0} r={9} fill={t.dark} stroke={EDGE} strokeWidth={0.8} />
      <circle cx={0} cy={0} r={6} fill="none" stroke={t.metal} strokeWidth={0.8} strokeDasharray="1.6 1.4" />
      <L d="M-6 4C-8 8 -6 12 -4 14M6 4C8 8 7 12 5 14" c="#7A2A22" sw={1.1} />
      <L d="M-12 -10H12M-12 -5H13M-12 0H13" c="#3A3D46" sw={0.7} />
      <circle cx={0} cy={0} r={5} fill={t.dark} stroke={EDGE} strokeWidth={0.7} />
      {/* Tambor reserva preso atrás da cintura, no suporte de engate rápido. */}
      <P d="M12 -12L18 -12L18 -2L12 -2Z" fill={t.dark} sw={0.6} />
      <circle cx={22} cy={-6} r={7} fill={t.dark} stroke={EDGE} strokeWidth={0.9} />
      <circle cx={22} cy={-6} r={4.6} fill="none" stroke={t.armor} strokeWidth={1} />
      <circle cx={22} cy={-6} r={1.6} fill={t.metal} stroke={EDGE} strokeWidth={0.4} />
      <L d="M22 -13A7 7 0 0 1 29 -6" c={t.light} sw={0.7} op={0.5} />
      {/* Trava de mola do suporte, com a alavanca de soltar. */}
      <path d="M15 -12.6V-15L19 -15" fill="none" stroke={t.metal} strokeWidth={0.8} />
      <circle cx={19} cy={-15} r={0.8} fill={t.lacquer} />
      {/* Calha de alimentação que leva os cartuchos do tambor reserva até o fuzil, pelas costas. */}
      <path d="M17 -10C13 -18 6 -20 0 -16" fill="none" stroke="#14171C" strokeWidth={2.2} />
      <path d="M17 -10C13 -18 6 -20 0 -16" fill="none" stroke={t.metal} strokeWidth={1.4} strokeDasharray="1 0.6" />
      {/* Gancho de reboque embaixo da cintura, com o laço de corrente para puxar o mecha atolado. */}
      <P d="M3 10L7 10L7 14L5 17L3 14Z" fill={t.metal} sw={0.5} />
      <path d="M5 17q-2.6 2 0 4q2.4 -2 0 -4" fill="none" stroke="#5A626C" strokeWidth={0.7} />
      <path d="M5 21C2 26 9 28 6 32" fill="none" stroke="url(#hm-kusari)" strokeWidth={1.6} />
    </g>
  )
}

function PelvisFront({ t, axe, w }: { t: Tone; axe: boolean; w: number }) {
  const front = LAMES(-25, -11, -9, 3, 9)
  // A lâmina de baixo da saia da frente, com o cordão rompido, pende torta de um lado só.
  const loose = w >= 0.6
  return (
    <g>
      {/* Cubo da virilha, com a argola de reboque para outro mecha puxá-lo quando para. */}
      <P d="M-14 6L-4 6L-3 16L-12 18Z" fill={t.dark} sw={0.7} />
      <circle cx={-10} cy={18.6} r={2.2} fill="none" stroke={t.metal} strokeWidth={1.1} />
      <path d="M-10 16.4V15" stroke={t.metal} strokeWidth={1.2} />
      <P d="M-16 -2L-6 -2L-4 13L-12 13Z" fill={t.lacquer} sw={0.9} />
      {front.map((d, i) => (loose && i === 2 ? null : <P key={d} d={d} fill={t.armor} sw={0.8} />))}
      {front.map((_, i) => (loose && i === 2 ? null : <L key={i} d={`M-22 ${-6 + i * 9}v4M-17 ${-6.5 + i * 9}v4M-13 ${-7 + i * 9}v4`} c={t.lacquer} sw={1.1} />))}
      {front.map((_, i) => <L key={i} d={`M${-24 - i * 0.6} ${-8.4 + i * 9}L${-11.4 + i * 0.4} ${-9.2 + i * 9}`} c={t.light} sw={0.4} op={0.5} />)}
      {loose ? (
        <g transform="rotate(-16 -12 9)">
          <P d={front[2]} fill={shadeTone(t.armor)} sw={0.8} />
          <L d="M-13 11v4" c={t.lacquer} sw={1.1} />
          <path d="M-22 9Q-23 6 -21 3M-17 8.6Q-17 6 -16 4" fill="none" stroke={t.lacquer} strokeWidth={0.7} />
        </g>
      ) : (
        <Hishinui x0={-27} x1={-10} y={19} n={4} />
      )}
      {/* Saia do lado: a placa grande que cobre a junta do quadril. */}
      <P d="M-12 -14L12 -15L15 18C5 21 -5 21 -14 18Z" fill={t.armor} />
      <P d="M-12 -14L12 -15L12.6 -9L-12.6 -8Z" fill={t.light} sw={0.6} />
      <L d="M-13 -2Q0 0 13.6 -3M-13.6 8Q0 10 14.3 7" sw={0.7} />
      <L d="M-8 -7v4M-2 -7.2v4M4 -7.4v4M10 -7.6v4M-8 3v4M-2 3.4v4M4 3.4v4M10 3v4M-8 12v4M-2 12.6v4M4 12.6v4M10 12v4" c={t.lacquer} sw={1.2} />
      <Hishinui x0={-13} x1={14} y={18.6} n={6} />
      {/* 三 (terceira companhia) pintado na saia, no branco das marcas de unidade. */}
      <text x={6} y={4.6} fontSize={5} fill="#E8E0C8" fillOpacity={0.7} textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>三</text>
      <Bolts at={[[-10, -11], [10, -12], [-12, 16], [-4, 18], [4, 18], [12, 16]]} fill={t.metal} />
      <Grime at={[[-12, 16], [-4, 18], [4, 18]]} len={5} />
      {w >= 0.2 && <Dent at={[-6, 9]} r={1} />}
      {w >= 0.45 && <Dent at={[8, -4]} r={1.2} />}
      {!axe && (
        <g transform="translate(8 6) rotate(172) scale(0.62)">
          <Axe hot={false} />
        </g>
      )}
      {/* Coldre do machado, de couro rebitado; sem o machado, fica a alça aberta. */}
      <P d="M2 12L13 13L12.4 17L1.6 16Z" fill="#3A2A1E" sw={0.5} />
      <Bolts at={[[4, 14.4], [10.6, 15]]} fill={BRASS} r={0.5} />
    </g>
  )
}

/* ---------------------------------------------------------------- tronco */

const CHEST = 'M-21 -14C-27 -28 -27 -46 -19 -60C-8 -66 8 -66 16 -62C22 -48 23 -28 17 -14C6 -11 -10 -11 -21 -14Z'
const DENTS: Pt[] = [[-20, -30], [-12, -44], [-2, -24], [8, -36], [-16, -18], [4, -52]]
// Rebites das lâminas do tronco, como no tatehagi-dō, um a cada poucos passos ao longo de cada costura.
const RIVETS: Pt[] = [-22, -30, -38, -46].flatMap((y, i) => [-21, -14, -7, 0, 7, 14].map((x): Pt => [x + (i === 3 ? 1 : 0), y + 1.6 + (x > -2 ? -(x + 2) * 0.07 : (x + 2) * -0.07)]))
// Lâmina do peito que o fogo de dentro entorta para fora, com a borda rasgada.
const PEELED = 'M-25.4 -30C-29 -33 -32 -36 -33 -40L-26 -39C-25.4 -36 -25.2 -33 -24.6 -31Z'

function Chest({ t, w, dead, on }: { t: Tone; w: number; dead: boolean; on: boolean }) {
  const cracked = w >= DMG.chest
  return (
    <g>
      <P d="M-11 2L11 2L13 -16L-13 -16Z" fill={t.frame} />
      <L d="M-11 -2H11M-12 -6H12M-12 -10H12M-13 -14H13" c="#3A3D46" sw={0.9} />
      <P d="M-6 -2L6 -2L6 -14L-6 -14Z" fill={t.metal} sw={0.5} op={0.5} />
      {/* Anel de giro da cintura, com os parafusos do rolamento e os feixes de cabo que passam por ele. */}
      <P d="M-13.6 -9L13.6 -9L14 -5L-14 -5Z" fill={t.metal} sw={0.6} />
      <Bolts at={[-10, -5, 0, 5, 10].map((x): Pt => [x, -7])} fill={t.dark} r={0.7} />
      <L d="M-9 2C-10 -4 -8 -10 -10 -16M8 2C10 -4 8 -10 10 -16" c="#7A2A22" sw={1.2} />
      <L d="M-7 2C-8 -4 -6 -10 -8 -16" c="#2A5A8A" sw={0.8} />
      {/* Cabine atrás da escotilha: o assento de cinto solto, os dois manches, as telas acesas e o painel. */}
      <P d="M-25.5 -40C-26 -32 -25 -26 -22 -20L-12 -20C-14 -27 -15 -34 -14 -40Z" fill="#07090C" sw={0.6} />
      {dead ? (
        <path d="M-16.4 -38L-16 -22M-14.6 -38L-14.2 -22" stroke="#5A5E66" strokeWidth={0.5} />
      ) : (
        <g>
          <P d="M-17 -38L-14.4 -38L-14 -22L-16.6 -22Z" fill="#3A1A14" sw={0.3} />
          <path d="M-16.4 -36L-21 -28M-15.4 -36L-18 -26" stroke="#B8902A" strokeWidth={0.5} />
        </g>
      )}
      <rect x={-23} y={-37} width={6} height={4} fill="#2A6A8A" opacity={0.8} />
      <path d="M-22.4 -35.6H-18M-22.4 -34.4H-19.4" stroke="#9AE0FF" strokeWidth={0.3} strokeOpacity={0.8} />
      <rect x={-22} y={-31} width={4} height={2.4} fill="#8AC84A" opacity={0.6} />
      <path d="M-24 -25L-22.4 -28.6M-21 -24.6L-20 -28.4" stroke="#1A1C20" strokeWidth={0.8} strokeLinecap="round" />
      <circle cx={-22.4} cy={-28.6} r={0.6} fill="#C83A2A" />
      <circle cx={-20} cy={-28.4} r={0.6} fill="#1A1C20" />
      {/* Lâmpadas de alarme no teto da cabine, que piscam vermelhas na derrota. */}
      <circle className="hm-blink" cx={-23.6} cy={-39} r={0.6} fill="#E83A2A" />
      <circle className="hm-blink" cx={-21.6} cy={-39.2} r={0.6} fill="#E8A030" style={{ animationDelay: '0.7s' }} />
      {/* Radar da tela verde, com o traço que varre. */}
      <path d="M-20 -29.8L-18.6 -30.8" stroke="#D8FFC8" strokeWidth={0.3} />
      {/* Omamori do piloto, o amuleto de seda pendurado no teto, que balança com o passo. */}
      <path d="M-15.4 -40L-15.6 -37.6" stroke="#E8C83A" strokeWidth={0.2} />
      <g className="hm-tag">
        <rect x={-16.4} y={-37.6} width={1.8} height={2.6} rx={0.3} fill="#C83A2A" stroke="#E8C83A" strokeWidth={0.2} />
        <path d="M-16 -36.6H-15" stroke="#E8C83A" strokeWidth={0.2} />
      </g>
      {/* Retrato preso na borda do painel e os pedais no piso. */}
      <rect x={-25} y={-34} width={1.6} height={2} fill="#E8E0D0" stroke="#5A4A36" strokeWidth={0.2} transform="rotate(-8 -24 -33)" />
      <path d="M-22.6 -21.2h2M-19.4 -21.4h2" stroke="#2A2C30" strokeWidth={0.7} />
      {/* Núcleo do gerador, atrás do tronco: o brilho que pulsa pela rachadura quando o peito abre. */}
      {cracked && <ellipse className="hm-core" cx={-8} cy={-33} rx={9} ry={6} fill="url(#hm-boom)" fillOpacity={0.7} />}
      <P d={CHEST} fill={t.armor} />
      {/* Okegawa-dō: as lâminas horizontais do tronco, com a de cima mais clara pela luz. */}
      {[-22, -30, -38, -46].map((y, i) => <L key={y} d={`M${-25 + (i === 3 ? 2 : 0)} ${y}Q-2 ${y + 3} ${20 + (i === 3 ? 1 : 0)} ${y - 1}`} sw={0.7} />)}
      {[-23, -31, -39, -47].map((y) => <L key={y} d={`M-24 ${y}Q-2 ${y + 3} 19 ${y - 1}`} c={t.light} sw={0.5} op={0.45} />)}
      {RIVETS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={0.5} fill={t.metal} stroke={EDGE} strokeWidth={0.2} />)}
      {/* Sombra do lado de trás do tronco, que vira para longe da luz. */}
      <path d="M8 -62C18 -50 19 -28 14 -13C17 -14 18 -14 17 -14C23 -28 22 -48 16 -62Z" fill="#05070A" fillOpacity={0.25} />
      {/* Munaita: a placa alta do peito, com as ferragens de latão do kanamono. */}
      <P d="M-22 -50C-20 -58 -16 -62 -10 -63L-6 -50C-12 -48 -18 -48 -22 -50Z" fill={t.lacquer} sw={0.8} />
      <path d="M-20.6 -51C-19 -57 -15.6 -60.4 -10.6 -61.6" fill="none" stroke="#E85A44" strokeWidth={0.5} strokeOpacity={0.5} />
      <Bolts at={[[-18.4, -51.4], [-12, -60.6], [-8, -51]]} fill={BRASS} r={0.7} />
      {/* Farol de busca do peito: aceso, lança um facho para a frente, pela rua. */}
      <circle cx={-23.4} cy={-45} r={2.8} fill={t.dark} stroke={EDGE} strokeWidth={0.5} />
      <circle cx={-23.6} cy={-45} r={1.9} fill={on ? '#FFF4D0' : '#3A3C42'} stroke="#8A8E96" strokeWidth={0.3} />
      {on && <path className={cracked ? 'hm-beam hm-fail' : 'hm-beam'} d="M-25 -46.6L-150 -70L-150 -14L-25 -43.4Z" fill="url(#hm-beam)" />}
      {cracked && <path d="M-23.6 -45L-25 -46.4M-23.6 -45L-22.2 -46M-23.6 -45L-23.2 -43.4" stroke="#3A3C42" strokeWidth={0.3} />}
      {/* Poeira boiando no facho, que só aparece dentro da luz. */}
      {on && [[-48, -48], [-70, -40], [-92, -54], [-116, -36], [-60, -52]].map(([x, y], i) => <circle key={x} className="hm-mote" cx={x} cy={y} r={0.5} fill="#FFF4D0" style={delay(i)} />)}
      {/* Escotilha da cabine, com as dobradiças e a alça; na derrota ela salta da dobradiça de cima e o piloto foge. */}
      <g className={dead ? 'hm-hatch' : undefined}>
        <P d="M-25.5 -40C-26 -32 -25 -26 -22 -20L-12 -20C-14 -27 -15 -34 -14 -40Z" fill={t.light} sw={0.9} />
        <L d="M-23 -38C-23.4 -32 -22.6 -27 -20.4 -22.6" c={t.armor} sw={0.6} />
        <P d="M-17.5 -33L-15.5 -33L-15.2 -27L-17.2 -27Z" fill={t.dark} sw={0.4} />
        <Bolts at={[[-24.6, -38], [-22.2, -22], [-14.2, -38], [-12.6, -22]]} fill={t.metal} r={0.8} />
        {/* Visor da escotilha: a fenda de vidro blindado por onde o piloto vê se o periscópio falha. */}
        <P d="M-23.4 -30L-19 -30.4L-18.8 -28.6L-23.2 -28.2Z" fill="#0A1A2A" sw={0.3} />
        <path d="M-22.8 -29.6L-20.6 -29.8" stroke="#9AC8E8" strokeWidth={0.3} strokeOpacity={0.7} />
        {/* 非常 (emergência): a marca da abertura de fora, para o resgate. */}
        <text x={-20} y={-35.4} fontSize={3} fill="#C83A2A" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>非常</text>
        <path d="M-22.6 -31L-20 -28.4L-17.4 -31" fill="none" stroke="#C83A2A" strokeWidth={0.6} />
        <text x={-20} y={-24} fontSize={1.6} fill="#E8E0C8" fillOpacity={0.7} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">引く</text>
      </g>
      {/* Alças de mão ao lado da escotilha, por onde o piloto se segura para entrar. */}
      <path d="M-11.4 -38Q-9.6 -36 -11 -33M-11 -28Q-9.2 -26 -10.6 -23" fill="none" stroke={t.metal} strokeWidth={0.9} strokeLinecap="round" />
      {/* Tomadas de ar do peito. */}
      <P d="M-16 -57L-7 -57L-7 -51L-16 -51Z" fill={t.dark} sw={0.6} />
      <L d="M-15 -55.6H-8M-15 -54H-8M-15 -52.4H-8" c="#05070A" sw={0.8} />
      {on && <path className="hm-shimmer" d="M-12 -57Q-14 -61 -11 -64" fill="none" stroke="#C8D8E8" strokeWidth={0.8} opacity={0.15} />}
      <P d="M-16 -60C-10 -66 6 -67 12 -62L10 -58C2 -62 -8 -62 -14 -57Z" fill={t.dark} sw={0.9} />
      <L d="M14 -58C19 -46 20 -30 15 -16" c={t.dark} sw={1.4} op={0.6} />
      <L d="M-22 -16C-26 -28 -26 -44 -20 -57" c={t.light} sw={0.7} op={0.35} />
      <Bolts at={[[-18, -15], [-6, -13], [8, -13], [14, -17], [12, -60], [-12, -63]]} fill={t.metal} />
      <Grime at={[[-18, -15], [8, -13], [12, -60]]} len={6} />
      {/* Número de série pintado na lateral do tronco: 足軽 (ashigaru) e o lote. */}
      <text x={2} y={-40} fontSize={4.4} fill="#D8DCE2" opacity={0.75} fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>足軽</text>
      <text x={3} y={-34} fontSize={3.4} fill="#D8DCE2" opacity={0.6} fontFamily="monospace">03-117</text>
      {/* Marcas de abate pintadas embaixo do número: cada risco é um mecha derrubado por ele. */}
      <path d="M3 -29.6v2.6M4.4 -29.7v2.6M5.8 -29.8v2.6M7.2 -29.9v2.6M2.6 -28.6L8 -28.9" stroke="#D8DCE2" strokeWidth={0.4} strokeOpacity={0.6} />
      {DENTS.map((at, i) => w >= DMG.dents + i * 0.08 && <Dent key={i} at={at} />)}
      {w >= DMG.scorch && <ellipse cx={-14} cy={-28} rx={7} ry={5} fill="url(#hm-scorch)" />}
      {w >= 0.4 && <ellipse cx={6} cy={-24} rx={6} ry={4} fill="url(#hm-scorch)" />}
      {cracked && (
        <g>
          <path d="M-20 -36L-15 -33L-12 -38L-7 -30L-3 -34L1 -27" fill="none" stroke="#2A0A04" strokeWidth={2.2} strokeLinejoin="round" />
          <path className="hm-ember" d="M-20 -36L-15 -33L-12 -38L-7 -30L-3 -34L1 -27" fill="none" stroke="#FF8A2A" strokeWidth={0.9} strokeLinejoin="round" />
          <path d="M-12 -38L-13 -44M-7 -30L-6 -24M-3 -34L2 -38" fill="none" stroke="#2A0A04" strokeWidth={0.8} />
          {!dead && <Zap at={[-4, -33]} len={7} deg={-24} />}
          <path className="hm-lick" d="M-12 -37Q-14 -44 -10 -48Q-10 -42 -7 -40Q-6 -45 -3 -46Q-4 -38 -7 -31Z" fill="url(#hm-flame)" />
        </g>
      )}
      {/* No fim, a lâmina de baixo da frente estoura e fica entortada para fora. */}
      {w >= DMG.fire && (
        <g>
          <path d="M-25 -30L-24.6 -38" stroke="#05070A" strokeWidth={1.6} />
          <P d={PEELED} fill={shadeTone(t.armor)} sw={0.7} />
          <path d="M-27 -32L-31 -38" stroke="#C8CED6" strokeWidth={0.4} strokeOpacity={0.7} />
        </g>
      )}
    </g>
  )
}

// Mochila: o tanque, as aletas de calor e os dois bocais principais, com a chama que ronca parada e estoura no ataque.
// Lâmpadas de estado da mochila, uma por sistema, do verde ao vermelho conforme a faixa de dano.
const LAMPS = [['#4AE07A', '#4AE07A', '#4AE07A'], ['#4AE07A', '#4AE07A', '#FFB030'], ['#4AE07A', '#FFB030', '#FF3A2A'], ['#FFB030', '#FF3A2A', '#FF3A2A'], ['#1A1C20', '#1A1C20', '#1A1C20']]
// Bocal principal: o sino com os anéis de resfriamento e o fundo em brasa enquanto o motor está ligado.
const Nozzle = ({ x, y, r, t, live, capped }: { x: number; y: number; r: number; t: Tone; live: boolean; capped: boolean }) => (
  <g>
    <P d={`M${x - r * 0.7} ${y - 9}L${x + r * 0.7} ${y - 9}L${x + r} ${y}L${x - r} ${y}Z`} fill={t.metal} sw={0.8} />
    {[0.3, 0.55, 0.8].map((k) => <path key={k} d={`M${num(x - r * (0.7 + 0.3 * k))} ${num(y - 9 + 9 * k)}H${num(x + r * (0.7 + 0.3 * k))}`} stroke="#5A626C" strokeWidth={0.5} />)}
    <path d={`M${x - r * 0.5} ${y - 8.6}L${x - r * 0.7} ${y - 0.6}`} stroke="#E8EEF6" strokeWidth={0.5} strokeOpacity={0.5} />
    <ellipse cx={x} cy={y} rx={r} ry={r * 0.23} fill="#120806" stroke={EDGE} strokeWidth={0.5} />
    {live && <ellipse className="hm-glow" cx={x} cy={y} rx={r * 0.72} ry={r * 0.15} fill="#FF9A4A" />}
    {/* Manchas azuladas de calor no metal da boca. */}
    <path d={`M${x - r * 0.9} ${y - 2}H${x + r * 0.9}`} stroke="#6A5A9A" strokeWidth={0.8} strokeOpacity={0.35} />
    {capped && (
      <g>
        <path d={`M${num(x - r * 1.05)} ${y - 1}L${num(x + r * 1.05)} ${y - 1}L${num(x + r * 0.9)} ${num(y + r * 0.3)}L${num(x - r * 0.9)} ${num(y + r * 0.3)}Z`} fill="#C83A2A" stroke={EDGE} strokeWidth={0.4} />
        <path className="hm-tag" d={`M${x} ${num(y + r * 0.3)}l0.4 4l-1 0.6`} fill="none" stroke="#E8E0D0" strokeWidth={0.6} />
      </g>
    )}
  </g>
)

function Backpack({ t, w, s, dead, sealed }: { t: Tone; w: number; s: number; dead: boolean; sealed: boolean }) {
  const leak = w >= 0.6 && !dead
  return (
    <g>
      {/* Grelha de exaustão entre o tronco e a mochila, de onde o ar quente treme. */}
      <P d="M12 -50L18 -50L19 -24L13 -24Z" fill="#0A0B0E" sw={0.6} />
      <L d="M12.6 -46H18.2M12.8 -42H18.4M13 -38H18.6M13.2 -34H18.8M13.4 -30H19" c={t.metal} sw={0.7} />
      {!dead && <path className="hm-shimmer" d="M16 -50Q13 -56 17 -60Q20 -64 16 -70" fill="none" stroke="#FFD8A0" strokeWidth={1.2} opacity={0.18} />}
      <P d="M14 -60L32 -58L36 -20L16 -16Z" fill={t.armor} />
      {/* Pá de trincheira presa de lado na mochila, com a lâmina dobrada e as correias. */}
      <P d="M36.4 -56L38.6 -56L40 -30L37.8 -30Z" fill="#3A2A1E" sw={0.4} />
      <P d="M36 -30L41.6 -30.6L42.4 -22L39.4 -19L36.6 -22Z" fill="#6A727C" sw={0.5} />
      <path d="M37.4 -28L40.6 -28.4" stroke="#C8D0D8" strokeWidth={0.4} />
      <P d="M31 -55L38 -55L39.4 -26L32.6 -26Z" fill={t.dark} sw={0.8} />
      <L d="M33 -50H38.4M33.2 -44H38.6M33.4 -38H38.9M33.6 -32H39.1" c={t.light} sw={0.5} op={0.5} />
      {/* Aletas do radiador, cada uma com a quina acesa e a sombra embaixo. */}
      <L d="M18 -52L28 -51M18.4 -46L28.6 -45M18.8 -40L29.2 -39M19.2 -34L29.8 -33" c="#05070A" sw={1.1} />
      <L d="M18 -53L28 -52M18.4 -47L28.6 -46M18.8 -41L29.2 -40M19.2 -35L29.8 -34" c={t.light} sw={0.4} op={0.45} />
      <P d="M17 -60L31 -58.4L31.4 -56L17.2 -57.4Z" fill={t.lacquer} sw={0.5} />
      {/* Gattari: a peça das costas que segura a haste do sashimono, com o anel e a cunha. */}
      <P d="M27 -62L33 -61.4L33 -57L27 -57.6Z" fill="#2A2420" sw={0.5} />
      <circle cx={30} cy={-59.4} r={1.6} fill="none" stroke={BRASS} strokeWidth={0.6} />
      {/* Medidor do tanque: o ponteiro desce do cheio ao vazio a cada faixa de estrago. */}
      <circle cx={24} cy={-30} r={2.6} fill="#E8E0C8" stroke={EDGE} strokeWidth={0.5} />
      <path d="M21.8 -30.6A2.2 2.2 0 0 1 26.2 -30.6" fill="none" stroke="#C83A2A" strokeWidth={0.4} />
      <path d={`M24 -30L${num(24 + 2 * Math.cos(((-160 + (4 - s) * 35) * Math.PI) / 180))} ${num(-30 + 2 * Math.sin(((-160 + (4 - s) * 35) * Math.PI) / 180))}`} stroke="#1A1A1E" strokeWidth={0.4} />
      <P d="M19 -28L31 -27L31.2 -22L19.2 -23Z" fill="#0A0B0E" sw={0.5} />
      {LAMPS[s].map((c, i) => <circle key={i} className={s === 3 && i > 0 ? 'hm-blink' : 'hm-lamp'} cx={21.6 + i * 3.8} cy={-25.2} r={1.1} fill={sealed ? '#1A1C20' : c} style={delay(i)} />)}
      {/* Baforadas de fumaça dos bocais em marcha lenta, enquanto o motor está ligado. */}
      {!sealed && !dead && [22, 31.5].map((x, i) => <circle key={x} className="hm-idle-puff" cx={x} cy={-4} r={2.4} fill="url(#hm-dust)" style={delay(i)} />)}
      {/* Rolo de cabo de aço para rebocar, preso embaixo das aletas. */}
      <ellipse cx={29} cy={-18} rx={4.4} ry={2} fill="none" stroke="#5A626C" strokeWidth={1.4} />
      <ellipse cx={29} cy={-18} rx={4.4} ry={2} fill="none" stroke="#2A2C32" strokeWidth={0.4} strokeDasharray="0.8 0.6" />
      {!dead && (
        <g className={`hm-burner ${w >= DMG.fire ? 'sputter' : ''}`}>
          <path d="M19 -8Q22 4 25 -8Z" fill="url(#hm-jet)" />
          <path d="M28 -10Q31.5 3 35 -10Z" fill="url(#hm-jet)" />
        </g>
      )}
      <Nozzle x={22} y={-8} r={5.6} t={t} live={!dead && !sealed} capped={sealed} />
      <Nozzle x={31.5} y={-10} r={5.1} t={t} live={!dead && !sealed} capped={sealed} />
      <Bolts at={[[16, -57], [31, -55], [17, -20], [34, -22]]} fill={t.metal} />
      <Grime at={[[16, -57], [31, -55]]} len={10} />
      {/* Linhas de propelente do tanque aos bocais e a antena de chicote, com a luz de posição que pisca. */}
      <L d="M35 -26C36 -22 34 -20 32 -19M33 -26C32 -22 26 -20 24 -17" c="#14171C" sw={1.6} />
      <L d="M35 -26C36 -22 34 -20 32 -19M33 -26C32 -22 26 -20 24 -17" c="#5A626C" sw={0.6} />
      <P d="M34 -57L37 -57L37 -60L34 -60Z" fill={t.dark} sw={0.4} />
      <path d={w >= DMG.fire ? 'M35.5 -60L37 -74L44 -80' : 'M35.5 -60Q36 -78 38.4 -98'} fill="none" stroke="#1A1C20" strokeWidth={0.8} strokeLinecap="round" />
      {!dead && w < DMG.fire && <circle className="hm-blink" cx={38.4} cy={-98} r={1.2} fill="#FF4A3A" />}
      {/* Furo de bala no tanque: o propelente escapa num jato de vapor branco. */}
      {w >= 0.6 && <Dent at={[22, -44]} r={1.2} />}
      {leak && (
        <g className="hm-leak" transform="translate(22 -44)">
          {[0, 1, 2, 3].map((i) => <circle key={i} r={1.4 + i * 0.6} fill="url(#hm-dust)" style={delay(i / 4)} />)}
        </g>
      )}
      {w >= DMG.fire && (
        <g>
          <path className="hm-lick" d="M22 -42Q20 -52 25 -58Q25 -50 28 -48Q29 -55 32 -57Q33 -46 29 -38Z" fill="url(#hm-flame)" />
          <path className="hm-lick slow" d="M18 -30Q16 -38 20 -42Q21 -36 23 -35Q24 -39 26 -40Q26 -32 22 -27Z" fill="url(#hm-flame)" />
        </g>
      )}
    </g>
  )
}

// Sashimono: a bandeira de unidade presa nas costas, com o brasão do olho; o pano tremula pela borda solta.
const banner = (phase: number, torn: boolean) => {
  const a = 2.4 * Math.sin(phase)
  const b = 2.2 * Math.sin(phase + 1.3)
  const c = 1.6 * Math.sin(phase + 2.4)
  return torn
    ? `M0 0L18 0C${num(18 + a)} 8 ${num(18 - b)} 16 ${num(17 + c)} 22L13 26L11 23L8 30L5 27L2 33L0 31Z`
    : `M0 0L18 0C${num(18 + a)} 12 ${num(18 - b)} 30 ${num(18 + c)} 46L${num(9 + c / 2)} ${num(46 + b / 3)}L0 46Z`
}
function Sashimono({ w, live }: { w: number; live: boolean }) {
  const torn = w >= 0.75
  // Na derrota a haste parte rente à mochila e a bandeira cai na rua (DEBRIS).
  if (!live) return <P d="M29 -58L31 -58L32 -66L30.4 -64L29.6 -68Z" fill="#2A2420" sw={0.6} />
  const frames = samples(8).map((u) => banner(u * 2 * Math.PI, torn)).join(';')
  return (
    <g transform="translate(30 -60)">
      <P d="M-1 2L1 2L2.6 -60L0.6 -60Z" fill="#2A2420" sw={0.6} />
      {/* Amarras de corda na haste, a cada palmo, e o remate de latão no alto. */}
      {[-12, -26, -40].map((y) => <path key={y} d={`M${num(0.2 + (-y / 60) * 1.6)} ${y}l2 -0.6M${num(0.2 + (-y / 60) * 1.6)} ${y + 1}l2 -0.6`} stroke="#8A7A5A" strokeWidth={0.6} />)}
      <P d="M0.4 -60L2.8 -60L2.2 -64L1 -64Z" fill={BRASS} sw={0.4} />
      {/* Furin: o sino de vidro que a guarnição pendurou na haste, com a tira de papel tanzaku que o vento empurra. */}
      <g className="hm-furin" transform="translate(0.6 -8)">
        <path d="M0 0V2" stroke="#C8C2B4" strokeWidth={0.2} />
        <path d="M-1.6 4.4Q-1.6 2 0 2Q1.6 2 1.6 4.4Z" fill="#BFE4F2" fillOpacity={0.7} stroke="#5A8AA0" strokeWidth={0.2} />
        <path d="M-1 3.2Q0 2.8 1 3.2" fill="none" stroke="#C83A2A" strokeWidth={0.3} />
        <path d="M0 4.4V6" stroke="#C8C2B4" strokeWidth={0.2} />
        <rect x={-0.6} y={6} width={1.2} height={4} fill="#F2E8C8" stroke="#8A7A5A" strokeWidth={0.1} />
      </g>
      <g transform="translate(1.6 -58) rotate(3)">
        <P d="M-1 -1L19 -1L19 1L-1 1Z" fill="#2A2420" sw={0.5} />
        <path d={banner(0, torn)} fill="#B83226" stroke={EDGE} strokeWidth={0.7} strokeLinejoin="round">
          {live && <animate attributeName="d" values={frames} dur="2.6s" repeatCount="indefinite" />}
        </path>
        <path d="M1 2H17" stroke="#7A1A14" strokeWidth={0.6} opacity={0.6} />
        {/* Chi: as alças de pano que prendem a bandeira à haste, pelo lado de cá. */}
        {[6, 18, 30, 42].filter((y) => !torn || y < 26).map((y) => <rect key={y} x={-1.2} y={y} width={2.4} height={2} fill="#8A2018" stroke={EDGE} strokeWidth={0.2} />)}
        <circle cx={9} cy={13} r={5.4} fill="#F2ECE0" stroke={EDGE} strokeWidth={0.5} />
        <path d="M5.2 13Q9 9.6 12.8 13Q9 16.4 5.2 13Z" fill="#1A1A1E" />
        <circle cx={9} cy={13} r={1.4} fill="#B83226" />
        {/* 一ツ目 (hitotsume) em coluna, como o nome da unidade nos sashimono; o pano rasgado leva o resto. */}
        {['一', 'ツ', '目'].slice(0, torn ? 1 : 3).map((k, i) => (
          <text key={k} x={9} y={25.6 + i * 7} fontSize={6} fill="#F2ECE0" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{k}</text>
        ))}
        {w >= DMG.banner && [[5, 30], [12, 22], [14, 38]].filter(([, y]) => !torn || y < 26).map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.2} fill="#0A0E18" stroke="#5A1610" strokeWidth={0.4} />)}
        {/* Chamuscado em volta dos furos, onde o traçante queimou o pano. */}
        {w >= 0.5 && <circle cx={12} cy={22} r={3} fill="url(#hm-scorch)" />}
        {torn && <path d="M2 33L1 40M8 30L9 36M13 26L15 31" stroke="#8A2A20" strokeWidth={0.6} />}
      </g>
    </g>
  )
}

/* ---------------------------------------------------------------- cabeça */

const VISOR = 'M-18 -24.5L-18 -15L9 -15L10 -25.5Z'
const DOME = 'M-26 -23C-20 -27 -14 -36 -4 -42C6 -40 14 -32 22 -24C10 -22 -12 -21 -26 -23Z'
// Aba lascada: falta a ponta da frente, que cai no chão.
const DOME_CHIPPED = 'M-19 -26.6L-21.6 -24.4L-17 -22.2C-6 -21.4 10 -22 22 -24C14 -32 6 -40 -4 -42C-12 -37 -16 -31 -19 -26.6Z'
const BRIM_CHIP = 'M-26 -23C-24 -24.6 -22 -25.6 -19 -26.6L-21.6 -24.4L-17 -22.2C-21 -22.2 -24 -22.6 -26 -23Z'
// Gomos do jingasa: o chapéu é batido em oito gomos que descem do alto até a aba; aqui se veem os da frente.
const GORES = [-20, -13, -6, 2, 9, 16].map((x) => `M-4 -41.4Q${num((x - 4) / 2)} ${num(-36 + Math.abs(x) * 0.12)} ${x} ${num(-23.4 + Math.abs(x + 2) * 0.02)}`)
// Amassados do capacete, que aparecem com o estrago (x, y, fração).
const HELM_DENTS = [[-14, -29, 0.24], [6, -33, 0.39], [-6, -37, 0.53], [14, -27, 0.7]]

function Head({ w, dead, shut, waking }: { w: number; dead: boolean; shut: boolean; waking: boolean }) {
  const t = NEAR
  const cut = w >= DMG.hose
  return (
    <g>
      {/* Cabos do pescoço, que esticam quando a cabeça pende. */}
      <L d="M-4 6C-6 2 -5 -2 -3 -5M3 6C5 2 4 -2 2 -5" c="#14171C" sw={2} />
      <L d="M-4 6C-6 2 -5 -2 -3 -5" c="#2A5A8A" sw={0.6} />
      <P d="M-6 3L5 3L6 -6L-7 -6Z" fill={t.frame} />
      {/* Discos da junta do pescoço, empilhados como vértebras, que deixam a cabeça girar e acenar. */}
      {[1.6, -1.4, -4.4].map((y) => <rect key={y} x={-6.6} y={y - 0.7} width={12.4} height={1.4} rx={0.6} fill="#3A3D46" stroke={EDGE} strokeWidth={0.3} />)}
      {/* Mangueiras de refrigeração do queixo ao colar do peito; a da frente é cortada e esguicha. */}
      <path d={cut ? 'M-13 -3C-17 0 -18 3 -17 5' : 'M-13 -3C-19 2 -18 8 -12 8'} fill="none" stroke="#14171C" strokeWidth={3.8} strokeLinecap="round" />
      <path d={cut ? 'M-13 -3C-17 0 -18 3 -17 5' : 'M-13 -3C-19 2 -18 8 -12 8'} fill="none" stroke="#4A525E" strokeWidth={2.6} strokeDasharray="0.8 1.1" />
      <path d="M-6 -1C-10 5 -8 10 -4 9" fill="none" stroke="#14171C" strokeWidth={3.8} strokeLinecap="round" />
      <path d="M-6 -1C-10 5 -8 10 -4 9" fill="none" stroke="#4A525E" strokeWidth={2.6} strokeDasharray="0.8 1.1" />
      {/* Braçadeiras das mangueiras, na boca de cada uma. */}
      <rect x={-14.4} y={-4.4} width={2.8} height={2} rx={0.5} fill={t.metal} stroke={EDGE} strokeWidth={0.3} transform="rotate(30 -13 -3.4)" />
      <rect x={-7.4} y={-2.4} width={2.8} height={2} rx={0.5} fill={t.metal} stroke={EDGE} strokeWidth={0.3} transform="rotate(20 -6 -1.4)" />
      {cut && !dead && (
        <g className="hm-spray" transform="translate(-17 5)">
          {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} r={0.7 + (i % 2) * 0.3} fill="#9AE0E8" style={delay(i / 6)} />)}
        </g>
      )}
      {cut && <path d="M-12 8L-13.6 6.4" stroke="#14171C" strokeWidth={3.6} strokeLinecap="round" />}
      {/* Menpō: a máscara de queixo, com as fendas de ventilação e o bigode de ferro. */}
      <P d="M-15 -16L-17 -10L-13 -2L-2 0L7 -3L8 -16Z" fill={t.dark} />
      <L d="M-14.6 -11.5H-9M-14.2 -9H-8.6M-13.4 -6.5H-8M-12.4 -4H-7.6" c="#05070A" sw={1} />
      <L d="M-14.6 -12.1H-9M-14.2 -9.6H-8.6M-13.4 -7.1H-8M-12.4 -4.6H-7.6" c={t.light} sw={0.3} op={0.4} />
      <L d="M-6 -12Q-3 -10 1 -12.6M-6 -12Q-8 -9 -7 -6" c={t.light} sw={0.7} op={0.7} />
      {/* Alto-falante do queixo, por onde a guarnição manda os colonos saírem da rua. */}
      <circle cx={-4} cy={-4} r={2} fill="#14171C" stroke={EDGE} strokeWidth={0.4} />
      <path d="M-5.4 -4.8H-2.6M-5.8 -4H-2.2M-5.4 -3.2H-2.6" stroke="#3A3D46" strokeWidth={0.4} />
      <P d="M-2 -15L7 -15L7.6 -5L0 -3Z" fill={t.armor} sw={0.7} />
      <path d="M-1.4 -14.4L6.4 -14.4" stroke={t.light} strokeWidth={0.5} strokeOpacity={0.5} />
      <Bolts at={[[5, -12], [5, -6]]} fill={t.metal} r={0.8} />
      {/* Câmera lateral, de reserva, no canto do queixo: acende quando o olho principal falha. */}
      <circle cx={2.4} cy={-9} r={1.6} fill="#0A0C10" stroke={t.metal} strokeWidth={0.4} />
      <circle cx={2.2} cy={-9.2} r={0.6} fill={w >= DMG.visor && !dead ? EYE : '#3A4A5A'} />
      <P d={VISOR} fill="#06070A" sw={0.9} />
      {/* Trilho do olho: as duas guias e as polias das pontas, por onde o carro da lente corre. */}
      <path d="M-17 -19.8H8.6" stroke="#1E2228" strokeWidth={3} />
      <path d="M-17 -18.2H8.6" stroke="#2C323A" strokeWidth={0.4} />
      <path d="M-17 -21.4H8.6" stroke="#2C323A" strokeWidth={0.4} />
      <circle cx={-16} cy={-19.8} r={1.2} fill="#2C323A" stroke="#14171C" strokeWidth={0.3} />
      <circle cx={7.6} cy={-19.8} r={1.2} fill="#2C323A" stroke="#14171C" strokeWidth={0.3} />
      {/* Emissores infravermelhos nos cantos do visor, que dão um brilho fraco de brasa. */}
      {[[-16.4, -23.6], [8.4, -24.4], [-16.4, -16], [8.2, -16]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={0.5} fill="#5A1A1A" />)}
      <g clipPath="url(#hm-visor)">
        <g className="hm-eye">
          <circle cx={-12} cy={-19.8} r={8} fill="url(#hm-eye-glow)" />
          {/* Carro da lente, com a esteira de cabos que vai atrás dele pelo trilho. */}
          <rect x={-16.4} y={-23.4} width={8.8} height={7.2} rx={1} fill="#14171C" stroke="#3A3E46" strokeWidth={0.3} />
          <path d="M-7.6 -21L-3 -21L-2 -19L-3 -17.4L-7.6 -17.4" fill="none" stroke="#2C323A" strokeWidth={0.8} strokeDasharray="0.8 0.5" />
          <ellipse cx={-12} cy={-19.8} rx={3.4} ry={3.8} fill="#1A0408" stroke="#3A3E46" strokeWidth={0.5} />
          <ellipse cx={-12} cy={-19.8} rx={2.6} ry={3} fill="url(#hm-eye)" />
          {/* Diafragma da lente: as lâminas que fecham em volta da pupila. */}
          <path d="M-12 -22.8L-11.2 -20.4M-14.4 -20.6L-12.6 -19.2M-13.4 -17.4L-12.2 -19.4M-9.8 -18L-11.4 -19.4M-10 -21.8L-11.4 -20.2" stroke="#6A0612" strokeWidth={0.35} />
          <ellipse cx={-12} cy={-19.8} rx={0.9} ry={1.1} fill="#2A0206" />
          <ellipse cx={-12.8} cy={-20.8} rx={0.8} ry={0.6} fill="#FFE0E4" />
          {/* Na derrota a lente estala: as rachaduras em estrela do vidro apagado. */}
          {dead && <path d="M-12 -19.8L-14 -22.6M-12 -19.8L-9.6 -21.8M-12 -19.8L-13.4 -16.8M-12 -19.8L-10 -17.4" stroke="#C8D2DE" strokeWidth={0.3} />}
          {dead && <circle className="hm-eye-die" cx={-12} cy={-19.8} r={5} fill="url(#hm-eye-glow)" />}
        </g>
      </g>
      {/* Reflexo do vidro blindado do visor, parado por cima do olho que corre. */}
      <path d="M-14 -24.4L-16.6 -15.4M-11 -24.6L-12.4 -19" stroke="#FFFFFF" strokeWidth={0.6} strokeOpacity={0.12} />
      {/* Veneziana do visor, fechada com o mecha desligado. */}
      {shut && <path d="M-17.4 -24L9.4 -25V-15.6H-17.4ZM-17 -22H9.2M-17 -19.6H9.2M-17 -17.2H9.2" fill="#2E3644" stroke={EDGE} strokeWidth={0.5} />}
      {/* Ao acordar, as lâminas da veneziana sobem uma a uma para dentro do capacete. */}
      {waking && (
        <g className="hm-shutter">
          {[-24, -21.6, -19.2, -16.8].map((y, i) => <rect key={y} x={-17.4} y={y} width={26.8} height={2.4} fill="#2E3644" stroke={EDGE} strokeWidth={0.4} style={delay(3 - i)} />)}
        </g>
      )}
      {w >= DMG.visor && <path d="M-16 -24L-12 -20L-14 -16M-12 -20L-7 -22.6L-4 -16.4M-7 -22.6L-2 -24.4" fill="none" stroke="#C8D2DE" strokeWidth={0.5} opacity={0.8} />}
      {/* Shikoro: as duas lâminas que pendem da nuca do capacete, amarradas como a ombreira. */}
      <P d="M8 -22L20 -24L22 -17L10 -15Z" fill={t.armor} sw={0.8} />
      <P d="M9 -15.6L21.6 -17.4L23 -11L11 -9.4Z" fill={shadeTone(t.armor)} sw={0.8} />
      <L d="M13 -21.6v4M17 -22.2v4M13.6 -15v4M18 -15.6v4" c={t.lacquer} sw={1} />
      <L d="M9 -21.6L20 -23.4M10 -15.2L21.4 -17" c={t.light} sw={0.4} op={0.45} />
      {/* Periscópio de reserva: com o visor quebrado, o mastro sobe de trás do capacete e gira procurando. */}
      {w >= DMG.visor && !dead && (
        <g className="hm-periscope">
          <rect x={10} y={-44} width={2.4} height={22} fill="#3A3D46" stroke={EDGE} strokeWidth={0.4} />
          <path d="M10.6 -40h1.2M10.6 -34h1.2M10.6 -28h1.2" stroke="#14171C" strokeWidth={0.5} />
          <P d="M6 -48L13 -48L13 -43L8 -43Z" fill={NEAR.dark} sw={0.4} />
          <rect x={6} y={-47.2} width={1.6} height={3.2} fill="#1A3A5A" stroke="#8AB8E8" strokeWidth={0.3} />
        </g>
      )}
      {/* Antena de lâmina atrás da orelha, a do rádio de esquadra. */}
      <path d="M16 -22L19.6 -31L21 -30.6L18 -22Z" fill={t.dark} stroke={EDGE} strokeWidth={0.4} transform={shut ? 'rotate(58 17 -22)' : undefined} />
      {/* Sem o chapéu, aparece o alto da cabeça: a caixa dos sensores e o mastro do rádio. */}
      {dead && (
        <g>
          <P d="M-16 -23C-14 -30 -6 -34 2 -33C8 -31 12 -27 14 -23Z" fill={t.frame} sw={0.7} />
          <L d="M-10 -25H8M-8 -28H6" c="#3A3D46" sw={0.6} />
          <path d="M2 -33L3 -40" stroke="#1A1C20" strokeWidth={0.8} />
          <Zap at={[-6, -28]} len={6} deg={-30} />
        </g>
      )}
      <g className={dead ? 'hm-dome' : undefined}>
        <P d={w >= DMG.brim ? DOME_CHIPPED : DOME} fill={t.armor} />
        {/* Gomos e o forro escuro da aba, com a luz batendo no alto de cada gomo. */}
        {GORES.map((d) => <path key={d} d={d} fill="none" stroke={EDGE} strokeWidth={0.4} strokeOpacity={0.6} />)}
        <path d="M-4 -41.4Q-11 -36 -19 -26" fill="none" stroke={t.light} strokeWidth={1.8} strokeOpacity={0.25} />
        <path d="M-4 -41.4Q4 -37 13 -27" fill="none" stroke="#05070A" strokeWidth={2.4} strokeOpacity={0.18} />
        <path d="M-25 -22.4C-12 -20.6 10 -21.4 21.4 -23.6L20.6 -22C9 -20 -12 -19.4 -24.4 -21Z" fill={t.dark} />
        <L d="M-18 -28C-12 -34 -8 -38 -3 -40" c={t.light} sw={1} op={0.6} />
        <L d="M-20 -25.4C-8 -24 8 -24.2 18 -25.6" sw={0.5} op={0.8} />
        {[-17, -11, -5, 1, 7, 13].map((x) => <circle key={x} cx={x} cy={-24.6 - (x < -4 ? (x + 17) * 0.08 : (13 - x) * 0.06)} r={0.7} fill={t.metal} stroke={EDGE} strokeWidth={0.3} />)}
        <circle cx={-4} cy={-42} r={1.8} fill={BRASS} stroke={EDGE} strokeWidth={0.5} />
        <circle cx={-4.6} cy={-42.6} r={0.6} fill="#FFF0C0" fillOpacity={0.7} />
        <circle cx={-9} cy={-32} r={3.6} fill={t.lacquer} stroke={EDGE} strokeWidth={0.5} />
        <path d="M-11.6 -32Q-9 -34.2 -6.4 -32Q-9 -29.8 -11.6 -32Z" fill="#F2ECE0" />
        <circle cx={-9} cy={-32} r={0.8} fill="#1A1A1E" />
        {/* Riscas de cabo de esquadra pintadas ao lado do brasão. */}
        <path d="M-3 -32.6L3 -33.4M-2.6 -30.8L3.4 -31.6" stroke="#E8E0C8" strokeWidth={0.7} strokeOpacity={0.55} />
        {/* Shinobi-no-o: o cordão do jingasa, da aba ao queixo, com o nó solto que balança. */}
        <path d="M-20 -22.6Q-22 -12 -14 -3M18 -23.6Q14 -10 6 -3" fill="none" stroke="#8A2A20" strokeWidth={1.1} />
        <path className={dead ? undefined : 'hm-cord'} d="M-14 -3Q-15 2 -12 5M-14 -3Q-12 1 -10 3" fill="none" stroke="#8A2A20" strokeWidth={0.9} strokeLinecap="round" />
        {HELM_DENTS.map(([x, y, from]) => w >= from && <Dent key={from} at={[x, y]} r={1} />)}
        {w >= 0.47 && <path d="M2 -38l6 3M-16 -27l5 -1" stroke="#C8D0DC" strokeWidth={0.6} strokeOpacity={0.6} />}
        {w >= DMG.brim && !dead && <Sparks at={[-19, -24]} dir={220} />}
        {w >= DMG.scorch && <ellipse cx={4} cy={-30} rx={5} ry={3} fill="url(#hm-scorch)" />}
        {w >= DMG.fire && <ellipse cx={-9} cy={-32} rx={5} ry={4} fill="url(#hm-scorch)" />}
      </g>
      {/* Pombos que fizeram poleiro nas pontas da aba do chapéu, parado há dias; ao acordar, revoam. */}
      {(shut || waking) && [[-24, -23, 1], [20, -24.4, -1]].map(([x, y, f], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${f * 1.3} 1.3)`}>
          <g className={waking ? 'hm-pigeon-fly' : 'hm-pigeon'} style={delay(i)}>
            <Pigeon flying={waking} />
          </g>
        </g>
      ))}
    </g>
  )
}

// Pombo cinza-azulado de perfil, olhando para a esquerda: pousado, de peito estufado; voando, de asas abertas.
const Pigeon = ({ flying }: { flying: boolean }) => (
  <g>
    <ellipse cx={0} cy={-1.4} rx={2} ry={1.3} fill="#8A929E" stroke="#3A3E46" strokeWidth={0.2} />
    <circle cx={-1.6} cy={-2.6} r={0.8} fill="#7A828E" />
    <path d="M-2.2 -2.4L-3 -2.2L-2.3 -2Z" fill="#E8A050" />
    <path d="M-1.4 -1.8Q-0.8 -1 -1.2 -0.4" fill="none" stroke="#5A9A7A" strokeWidth={0.4} />
    <path d="M1.8 -1.2L3.2 -0.6L2 -0.4Z" fill="#3A3E46" />
    {flying ? (
      <path className="hm-flap" d="M0 -2L1.4 -5.4L2.4 -2.4ZM-0.4 -2L-1.6 -4.8L0.6 -2.6Z" fill="#9AA2AE" stroke="#3A3E46" strokeWidth={0.2} />
    ) : (
      <path d="M-0.4 -1.8Q1 -2.4 2 -1.2" fill="none" stroke="#5A626C" strokeWidth={0.3} />
    )}
    {!flying && <path d="M-0.4 -0.2V0.4M0.4 -0.2V0.4" stroke="#C86A6A" strokeWidth={0.25} />}
  </g>
)

/* ---------------------------------------------------------------- braços e armas */

// Tira de kusari (a malha de argolas do kote) entre duas placas, na largura do braço.
const Kusari = ({ x0, x1, y, h = 2.4 }: { x0: number; x1: number; y: number; h?: number }) => (
  <rect x={x0} y={y} width={x1 - x0} height={h} fill="url(#hm-kusari)" stroke={EDGE} strokeWidth={0.3} />
)

function UpperArm({ t, w = 0 }: { t: Tone; w?: number }) {
  return (
    <g>
      <P d="M-6 -2L6 -2L5 30L-5 30Z" fill={t.frame} />
      {/* Atuador do bíceps, pelas costas do braço: o cilindro preso no ombro e a haste cromada até o cotovelo. */}
      <rect x={7} y={2} width={3.4} height={14} rx={1} fill="#3A3D46" stroke={EDGE} strokeWidth={0.4} />
      <rect x={7.8} y={16} width={1.8} height={10} fill="#C8D0DA" stroke={EDGE} strokeWidth={0.3} />
      <path d="M8.2 3V15" stroke="#E8EEF6" strokeWidth={0.4} strokeOpacity={0.4} />
      <circle cx={8.7} cy={2} r={1.2} fill={t.metal} stroke={EDGE} strokeWidth={0.3} />
      <circle cx={8.7} cy={26} r={1.2} fill={t.metal} stroke={EDGE} strokeWidth={0.3} />
      {/* Bola do ombro, com o anel de vedação, que aparece por baixo da ombreira quando o braço sobe. */}
      <circle r={6.4} fill={t.frame} stroke={EDGE} strokeWidth={0.8} />
      <circle r={4.6} fill="none" stroke="#3A3D46" strokeWidth={1} />
      {/* Parafusos do rolamento do ombro, em volta da bola. */}
      {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={num(Math.cos((a * Math.PI) / 180) * 5.4)} cy={num(Math.sin((a * Math.PI) / 180) * 5.4)} r={0.4} fill={t.metal} />)}
      <P d="M-8 2C-9 12 -9 22 -7 28L7 28C9 22 9 12 8 2Z" fill={t.armor} />
      {/* Número da peça em estêncil e a seta de içamento, no alto da placa. */}
      <text x={0} y={7.6} fontSize={2.4} fill="#D8DCE2" fillOpacity={0.6} textAnchor="middle" fontFamily="monospace">A-03</text>
      <path d="M-5 26.4l1.4 -2l1.4 2" fill="none" stroke="#E8C83A" strokeWidth={0.4} strokeOpacity={0.7} />
      {/* Kote: as placas do braço com a malha de argolas nas juntas, como a manga de armadura. */}
      <Kusari x0={-8.6} x1={8.6} y={10.8} />
      <Kusari x0={-8.4} x1={8.4} y={19.8} />
      <L d="M-8.6 12Q0 14 8.6 11M-8.4 21Q0 23 8.4 20" sw={0.6} />
      <L d="M-6 4C-7 12 -7 20 -5.6 26" c={t.light} sw={0.7} op={0.4} />
      <L d="M6.4 4C7.4 12 7.4 20 6 26" c="#05070A" sw={1} op={0.25} />
      {/* Lançadores de fumaça: três tubos na frente do braço, com as tampas vermelhas. */}
      {[14, 18.4, 22.8].map((y) => (
        <g key={y} transform={`translate(-9 ${y}) rotate(-30)`}>
          <P d="M-5 -1.6L1 -1.6L1 1.6L-5 1.6Z" fill={t.dark} sw={0.5} />
          <rect x={-5.6} y={-1.6} width={1} height={3.2} fill={t.lacquer} />
        </g>
      ))}
      <path d="M-9.6 12.6L-9.6 25" stroke="#14171C" strokeWidth={0.8} />
      <Bolts at={[[-6, 4], [6, 4], [-5.6, 26], [5.6, 26]]} fill={t.metal} r={0.6} />
      {/* Riscos de bala de raspão e um amassado, que aparecem com o estrago. */}
      {w >= DMG.scorch && <path d="M-6 16l5 -1.4M2 24l4.6 -1" stroke="#C8D0DC" strokeWidth={0.5} strokeOpacity={0.6} />}
      {w >= DMG.sode && <Dent at={[3, 15]} r={1} />}
      {w >= DMG.fire && <ellipse cx={0} cy={18} rx={5} ry={6} fill="url(#hm-scorch)" />}
      <circle cx={0} cy={UPPER} r={6.5} fill={t.frame} stroke={EDGE} strokeWidth={0.9} />
      <circle cx={0} cy={UPPER} r={4.4} fill="none" stroke="#3A3D46" strokeWidth={1} strokeDasharray="1 0.8" />
      <circle cx={0} cy={UPPER} r={2.4} fill={t.metal} stroke={EDGE} strokeWidth={0.5} />
    </g>
  )
}

// Ikada: as plaquinhas retangulares do antebraço, costuradas na malha em duas fileiras.
const IKADA: Pt[] = [[-8, 8], [-8, 15], [-7.4, 22], [-3.4, 8], [-3.2, 15], [-3, 22]]

function Forearm({ t, torn, w = 0 }: { t: Tone; torn?: boolean; w?: number }) {
  return (
    <g>
      <P d="M-5 0L5 0L4 30L-4 30Z" fill={t.frame} />
      {torn ? (
        <>
          <P d="M-4 2L-2.6 10L-4 18L-2 26L-3 30L4 30L5 26L4 18L5 10L4 2Z" fill={t.metal} sw={0.6} />
          {/* Os dois atuadores do pulso e o feixe de cabos, rompidos onde a placa arrancou. */}
          <P d="M-2.6 4L-0.6 4L-0.6 22L-2.6 22Z" fill="#C8CED6" sw={0.3} />
          <P d="M0.6 6L2.6 6L2.6 24L0.6 24Z" fill="#8C949E" sw={0.3} />
          <L d="M-3 4C-1 12 -3 20 -1 28M2 3C3 12 1 20 2.6 29" c="#7A2A22" sw={0.9} />
          <L d="M-1 3C0 12 -2 20 0 27" c="#2A5A8A" sw={0.6} />
          <P d="M3 2C9 4 10 14 8 22L7 30L4 30L5 18L3 10Z" fill={t.armor} sw={0.8} />
          <path d="M3 10L5 18L4 30" fill="none" stroke="#C8CED6" strokeWidth={0.4} strokeOpacity={0.8} />
          {/* Restos de malha pendurados da borda rasgada. */}
          <path d="M3 12Q0 14 1 17M4 20Q1 22 2 25" fill="none" stroke="#5A626C" strokeWidth={0.6} strokeDasharray="0.6 0.4" />
          <Sparks at={[-3, 16]} dir={180} />
        </>
      ) : (
        <>
          <P d="M-9 2C-11 12 -10 22 -7 30L7 30C10 22 11 12 9 2C5 -2 -5 -2 -9 2Z" fill={t.armor} />
          <Kusari x0={-9.6} x1={-2.6} y={6} h={21} />
          {IKADA.map(([x, y]) => <P key={`${x} ${y}`} d={`M${x} ${y}L${x + 4} ${y}L${x + 4} ${y + 5}L${x} ${y + 5}Z`} fill={t.lacquer} sw={0.4} />)}
          {IKADA.map(([x, y]) => <path key={`${x} ${y}`} d={`M${x + 0.4} ${y + 0.6}H${x + 3.6}`} stroke="#E85A44" strokeWidth={0.3} strokeOpacity={0.6} />)}
          <L d="M4 3C7 12 7 22 5 29" c={t.light} sw={0.7} op={0.35} />
          {/* Placa grande de fora do antebraço, com o recorte do respiro do atuador. */}
          <P d="M1 4L8 4L8.6 16L7 26L1 26Z" fill={shadeTone(t.armor)} sw={0.5} />
          <L d="M3 10H6.6M3 12H6.8M3 14H6.8" c="#05070A" sw={0.6} />
          <Bolts at={[[2, 5.4], [7, 5.4], [2, 24.6], [6.4, 24.6]]} fill={t.metal} r={0.45} />
          {/* Ofuda de proteção colado na placa: o papel de templo com o selo vermelho, que tremula solto na ponta. */}
          <g transform="rotate(-4 4.6 18)">
            <rect x={2.6} y={16.4} width={4} height={8} fill="#EFE6CE" stroke="#8A7A5A" strokeWidth={0.2} />
            <path d="M3.4 18h2.4M3.4 19.4h2.4M3.4 20.8h1.6" stroke="#1A1A1E" strokeWidth={0.3} />
            <circle cx={4.6} cy={22.8} r={0.8} fill="#C83A2A" fillOpacity={0.8} />
            <path className="hm-tag" d="M2.6 24.4L3.4 26L4.6 24.4L5.8 26L6.6 24.4" fill="#EFE6CE" stroke="#8A7A5A" strokeWidth={0.2} />
          </g>
          {/* Arranhões e mossas que o antebraço junta à medida que apara os golpes. */}
          {w >= DMG.dents && <path d="M-7 8l4 1.6M-8 18l5 0.6" stroke="#C8D0DC" strokeWidth={0.4} strokeOpacity={0.7} />}
          {w >= DMG.scorch && <ellipse cx={-4} cy={22} rx={4} ry={3} fill="url(#hm-scorch)" />}
          {w >= DMG.shield && <Dent at={[-6, 14]} r={1} />}
          {w >= DMG.rifle && <Dent at={[6, 10]} r={0.9} />}
        </>
      )}
      <P d="M-6 -3L6 -4L8 5L-7 5Z" fill={t.dark} sw={0.8} />
      <P d="M-6 27L6 27L6.6 31L-6.6 31Z" fill={t.dark} sw={0.7} />
      <L d="M-6 29H6.4" c="#05070A" sw={0.4} />
      <Bolts at={[[-4, 1], [4, 0.6]]} fill={t.metal} r={0.8} />
    </g>
  )
}

// Mão aberta e mole do braço que perdeu a força: palma, quatro dedos de duas falanges e o polegar caído.
function LimpHand({ t }: { t: Tone }) {
  return (
    <g>
      <rect x={-5.4} y={-2.4} width={10.8} height={2.8} rx={0.8} fill="#3A3D46" stroke={EDGE} strokeWidth={0.4} />
      {/* Tendões que arrebentaram no pulso e pendem soltos, um ainda dando faísca na ponta. */}
      <path d="M6 1C9 4 9 9 7.6 13M5 2C7.4 6 7 10 8.6 15" fill="none" stroke="#14171C" strokeWidth={0.5} />
      <path d="M7.6 13l0.6 0.8M8.6 15l-0.4 0.9" stroke="#E8A050" strokeWidth={0.5} strokeLinecap="round" />
      <Zap at={[8.6, 15.4]} len={3} deg={70} />
      <P d="M-6 0L6 0L7 8L-7 8Z" fill={t.frame} />
      <P d="M-5 1L5 1L5.6 6L-5.6 6Z" fill={t.dark} sw={0.4} />
      {[-5.4, -2, 1.4, 4.8].map((x, i) => (
        <g key={x}>
          <P d={`M${x - 1.4} 8L${x + 1.4} 8L${x + 1.6 + i * 0.3} 13L${x - 1.2 + i * 0.3} 13Z`} fill={t.frame} sw={0.5} />
          <P d={`M${x - 1.2 + i * 0.3} 13L${x + 1.6 + i * 0.3} 13L${x + 2.4 + i * 0.6} 17L${x + 0.2 + i * 0.6} 17.4Z`} fill={t.dark} sw={0.5} />
          <circle cx={x + 0.2 + i * 0.3} cy={13} r={0.5} fill={t.metal} />
        </g>
      ))}
      <P d="M-7 2L-10 6L-10 11L-8 11L-7.6 7Z" fill={t.dark} sw={0.5} />
      <Bolts at={[[-3.6, 4], [3.6, 4]]} fill={t.metal} r={0.7} />
      {/* Gota de óleo que escorre do pulso e pinga da ponta dos dedos. */}
      <path d="M-1 8Q-1.4 12 -0.6 16" fill="none" stroke="#14120E" strokeWidth={0.6} strokeOpacity={0.8} />
      <circle className="hm-oil" cx={-0.6} cy={17} r={0.6} fill="#14120E" style={{ '--fall': '30px' } as CSSProperties} />
    </g>
  )
}

// Punho fechado em volta do cabo: os quatro dedos dobrados com as falanges e o tekko, a placa das costas da mão.
function Fist({ t, tagged }: { t: Tone; tagged?: boolean }) {
  return (
    <g>
      {/* Anel de giro do pulso, com as marcas de alinhamento, que aparece entre o antebraço e a mão. */}
      <rect x={-5.4} y={-2.4} width={10.8} height={2.8} rx={0.8} fill="#3A3D46" stroke={EDGE} strokeWidth={0.4} />
      <path d="M-3.6 -2.2v2.4M0 -2.2v2.4M3.6 -2.2v2.4" stroke="#14171C" strokeWidth={0.4} />
      <P d="M-6 0L6 0L8 9L5 14L-5 14L-7 8Z" fill={t.frame} />
      {/* Tendões de aço que puxam os dedos, correndo pelas costas da mão até cada falange. */}
      <path d="M-2 0.6C-1 5 3 6 6.6 3.4M0 0.6C1 6 4 9 7 6.8M2 0.6C3 8 4.6 12 6.4 10.2" fill="none" stroke="#14171C" strokeWidth={0.4} />
      {[3.4, 6.8, 10.2].map((y, i) => (
        <g key={y}>
          <P d={`M${-6.4 + i * 0.4} ${y - 1.6}L${7 - i * 0.2} ${y - 1.6}L${7.4 - i * 0.4} ${y + 1.6}L${-6.6 + i * 0.6} ${y + 1.6}Z`} fill="#2C2F36" sw={0.4} />
          <circle cx={7 - i * 0.3} cy={y} r={0.6} fill={t.metal} />
        </g>
      ))}
      <L d="M-6.4 4H7M-6.8 8H7.6M-5.6 11.4H6.4" c="#4A4D56" sw={0.9} />
      {/* Protetores dos nós: as plaquinhas de armadura em cada dedo, com a quina acesa. */}
      {[3.4, 6.8, 10.2].map((y, i) => <rect key={y} x={4.6 - i * 0.3} y={y - 1.4} width={2.4} height={2.8} rx={0.4} fill={t.armor} stroke={EDGE} strokeWidth={0.3} />)}
      {[3.4, 6.8, 10.2].map((y, i) => <path key={y} d={`M${4.8 - i * 0.3} ${y - 1.2}h2`} stroke={t.light} strokeWidth={0.3} strokeOpacity={0.6} />)}
      <P d="M-7 1L-9 6L-7.6 10L-5 9L-5.4 3Z" fill={t.dark} sw={0.6} />
      <circle cx={-6.4} cy={2.6} r={0.8} fill={t.metal} stroke={EDGE} strokeWidth={0.3} />
      <path d="M-8.6 6.4L-7.6 9.4" stroke="#05070A" strokeWidth={0.4} strokeOpacity={0.5} />
      {/* Tekko com o cordão de laca e o rebite de latão. */}
      <P d="M-5 -1L5 -1.4L5.4 3L-5.2 3.4Z" fill={t.armor} sw={0.5} />
      <path d="M-4 1.2H4.4" stroke={t.lacquer} strokeWidth={0.7} />
      <circle cx={0} cy={1} r={1} fill={BRASS} stroke={EDGE} strokeWidth={0.3} />
      {/* Trava do punho, com a fita vermelha de tirar antes de ligar, que o vento faz tremular. */}
      {tagged && (
        <g>
          <path d="M-6.4 2.6L-9 5" stroke="#C8D0D8" strokeWidth={0.5} />
          <path className="hm-tag" d="M-9 5L-10 13L-8.4 12.4L-7.6 14L-7.4 5.6Z" fill="#C83A2A" stroke={EDGE} strokeWidth={0.2} />
          <path d="M-9.2 7.4L-7.6 7.2" stroke="#F2ECE0" strokeWidth={0.4} />
        </g>
      )}
    </g>
  )
}

const MUZZLE: Pt = [-88, -10]
// Seletor de tiro com as marcas ア (安全, trava), タ (単発, tiro a tiro) e レ (連発, rajada), como nos fuzis japoneses.
const SELECTOR = [['ア', -30], ['タ', 0], ['レ', 30]] as const

// Fuzil de tambor, com o cabo na origem e o cano para a esquerda: guarda-mão furado, quebra-chamas e a luneta.
function Rifle({ t, dropped, capped, rounds = 72 }: { t: Tone; dropped?: boolean; capped?: boolean; rounds?: number }) {
  return (
    <g>
      <P d="M16 -15L38 -12L40 0L20 -4Z" fill={t.dark} />
      <L d="M22 -10L36 -8" c={t.light} sw={0.5} op={0.4} />
      {/* Soleira de borracha e o apoio de rosto, gasto onde o braço do mecha encosta. */}
      <P d="M37.6 -12.4L40.6 -12L42 0.4L39.4 0Z" fill="#141519" sw={0.5} />
      <path d="M38.6 -10V-1.6M40 -10V-1.4" stroke="#2A2C32" strokeWidth={0.4} />
      <path d="M20 -14.4L33 -12.6" stroke="#05070A" strokeWidth={0.8} strokeOpacity={0.4} />
      <circle cx={34} cy={-3} r={1} fill="none" stroke={t.metal} strokeWidth={0.6} />
      <P d="M-80 -12L-62 -12L-62 -8L-80 -8Z" fill="#1E2026" sw={0.7} />
      {/* Aletas de resfriamento do cano, cada uma com a borda acesa. */}
      <path d="M-78 -12V-8M-75 -12V-8M-72 -12V-8M-69 -12V-8M-66 -12V-8" stroke="#05070A" strokeWidth={0.7} />
      <path d="M-77.4 -11.8V-8.2M-74.4 -11.8V-8.2M-71.4 -11.8V-8.2M-68.4 -11.8V-8.2M-65.4 -11.8V-8.2" stroke="#5A626C" strokeWidth={0.3} />
      <P d="M-88 -13.5L-80 -13.5L-80 -6.5L-88 -6.5Z" fill="#2A2C32" sw={0.7} />
      <L d="M-86 -13V-11M-83.6 -13V-11M-86 -9V-7M-83.6 -9V-7" c="#05070A" sw={0.8} />
      {/* Fuligem de pólvora na boca do quebra-chamas. */}
      <path d="M-88 -13L-86 -14.4M-88 -7L-86 -5.6" stroke="#0A0A0A" strokeWidth={1} strokeOpacity={0.4} />
      <P d="M-62 -14L-30 -14L-30 -6L-62 -6Z" fill={t.armor} sw={0.9} />
      {[-56, -50, -44, -38].map((x) => <circle key={x} cx={x} cy={-10} r={1.3} fill="#05070A" />)}
      {[-56, -50, -44, -38].map((x) => <path key={x} d={`M${x - 1} ${-11}A1.3 1.3 0 0 1 ${x + 1} ${-11}`} fill="none" stroke={t.light} strokeWidth={0.3} strokeOpacity={0.6} />)}
      {/* Cano em brasa depois da rajada, que esfria devagar. */}
      <rect className="hm-heat" x={-84} y={-11.4} width={20} height={2.8} rx={1.4} fill="#FF7A2A" />
      {/* Bloco do gás, entre o cano e o guarda-mão. */}
      <P d="M-63.4 -15L-60 -15L-60 -5L-63.4 -5Z" fill={t.dark} sw={0.5} />
      <P d="M-30 -16L16 -16L20 -10L18 -4L-28 -4L-32 -10Z" fill={t.armor} />
      <P d="M-30 -16L16 -16L17.6 -13.4L-31 -13.4Z" fill={t.light} sw={0.5} />
      <L d="M-28 -8H16M-6 -13.4V-4" c={EDGE} sw={0.4} op={0.6} />
      {/* Janela de ejeção aberta, com o brilho do estojo pronto, e a alavanca de manejo atrás dela. */}
      <P d="M-4 -15L4 -15L4 -12L-4 -12Z" fill="#05070A" sw={0.4} />
      {!dropped && <rect x={-2.4} y={-14.4} width={3.6} height={1.6} rx={0.6} fill={BRASS} />}
      <P d="M6 -15.6L10 -15.6L10.6 -18L6.4 -18Z" fill={t.metal} sw={0.4} />
      {/* Seletor girado na rajada; caído, fica na trava. */}
      <circle cx={10} cy={-9} r={2} fill={t.dark} stroke={EDGE} strokeWidth={0.4} />
      <path d={`M10 -9l${num(2.4 * Math.sin(((dropped ? -30 : 30) * Math.PI) / 180))} ${num(-2.4 * Math.cos(((dropped ? -30 : 30) * Math.PI) / 180))}`} stroke={t.lacquer} strokeWidth={0.8} strokeLinecap="round" />
      {SELECTOR.map(([k, a]) => (
        <text key={k} x={num(10 + 4.2 * Math.sin((a * Math.PI) / 180))} y={num(-9 - 4.2 * Math.cos((a * Math.PI) / 180) + 0.8)} fontSize={2} fill="#E8E0C8" fillOpacity={0.8} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">{k}</text>
      ))}
      {/* Luneta no trilho: as duas abraçadeiras, o tambor de elevação e a lente da frente com o reflexo. */}
      <path d="M-24 -16.4H6" stroke="#14171C" strokeWidth={0.8} strokeDasharray="1 0.6" />
      <P d="M-20 -22L2 -22L2 -16L-20 -16Z" fill={t.dark} sw={0.8} />
      <P d="M-16 -22.6L-13 -22.6L-13 -15.6L-16 -15.6Z" fill={t.metal} sw={0.4} />
      <P d="M-4 -22.6L-1 -22.6L-1 -15.6L-4 -15.6Z" fill={t.metal} sw={0.4} />
      <P d="M-9.6 -24.6L-6.4 -24.6L-6.4 -22L-9.6 -22Z" fill={t.dark} sw={0.4} />
      <path d="M-9 -24V-22.6M-7.8 -24V-22.6M-6.8 -24V-22.6" stroke={t.metal} strokeWidth={0.3} />
      <P d="M2 -21.4L5 -20.6L5 -17.4L2 -16.6Z" fill="#14171C" sw={0.4} />
      <circle cx={-20} cy={-19} r={2.2} fill="#5AC8FF" stroke={EDGE} strokeWidth={0.5} opacity={0.85} />
      <path d="M-21 -20.2A1.4 1.4 0 0 1 -19.2 -20.6" fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeOpacity={0.8} />
      {/* Guarda-mato e o gatilho, à frente do cabo. */}
      <path d="M-6 -4Q-7 2 -2 3L-1 3" fill="none" stroke={t.dark} strokeWidth={1} />
      <path d="M-3.6 -4Q-4.4 -1 -3 0.6" fill="none" stroke={t.metal} strokeWidth={0.8} strokeLinecap="round" />
      <P d="M-3 -4L5 -4L7 8L-1 8Z" fill={t.dark} sw={0.7} />
      <path d="M-1.6 -2L0 6M1 -2L2.6 6M3.6 -2L5.2 6" stroke="#05070A" strokeWidth={0.4} strokeOpacity={0.6} />
      {!dropped && (
        <g>
          <circle cx={-14} cy={4} r={10} fill={t.dark} stroke={EDGE} strokeWidth={1} />
          <circle cx={-14} cy={4} r={7} fill="none" stroke={t.armor} strokeWidth={1.2} />
          {/* O tambor gira enquanto alimenta a rajada. */}
          <circle className="hm-drum" cx={-14} cy={4} r={4.6} fill="none" stroke={t.light} strokeWidth={1} strokeDasharray="2 2.4" />
          <circle cx={-14} cy={4} r={2.4} fill={t.metal} stroke={EDGE} strokeWidth={0.5} />
          {/* Janela do tambor, com os estojos à mostra; esvazia conforme ele atira. */}
          <path d="M-22.6 6.4A9 9 0 0 0 -18.4 11.8" fill="none" stroke="#05070A" strokeWidth={2.4} />
          {Array.from({ length: Math.ceil(rounds / 18) }, (_, i) => (
            <circle key={i} cx={num(-14 + 9 * Math.cos(((150 - i * 12) * Math.PI) / 180))} cy={num(4 + 9 * Math.sin(((150 - i * 12) * Math.PI) / 180))} r={0.8} fill={BRASS} />
          ))}
          {/* Chave de dar corda na mola do tambor. */}
          <path d="M-14 1.6V-0.6M-15.6 -0.6H-12.4" stroke={t.metal} strokeWidth={0.8} strokeLinecap="round" />
          <L d="M-14 -6A10 10 0 0 0 -24 4" c={t.light} sw={0.8} op={0.5} />
        </g>
      )}
      {dropped && <path d="M-22 -4L-18 0L-12 -3L-8 1L-4 -4" fill="none" stroke="#1A1C20" strokeWidth={1.4} />}
      {/* Largado, o cano ainda quente solta um fio de fumaça que sobe torto. */}
      {dropped && <Smoke at={[-86, -10]} n={2} />}
      <Bolts at={[[-26, -8], [10, -8], [-58, -12], [-34, -12]]} fill={t.metal} r={0.8} />
      {/* Estacionado, o cano leva a capa vermelha contra poeira, com a fita de aviso. */}
      {capped && <P d="M-90 -14.4L-84 -14.4L-84 -5.6L-90 -5.6Z" fill="#C83A2A" sw={0.5} />}
      {capped && <path d="M-84 -10L-80 -6L-81 -2" fill="none" stroke="#E8E0D0" strokeWidth={0.6} />}
      {/* Etiqueta da capa: 起動前 外せ, "tirar antes de ligar", que balança na ponta da fita. */}
      {capped && (
        <g className="hm-tag">
          <P d="M-82.6 -2L-79.4 -2L-79.6 8L-82.4 8Z" fill="#C83A2A" sw={0.3} />
          <text x={-81} y={1.6} fontSize={1.5} fill="#F2ECE0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">起動</text>
          <text x={-81} y={3.4} fontSize={1.5} fill="#F2ECE0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">前</text>
          <text x={-81} y={6.6} fontSize={2} fill="#F2ECE0" textAnchor="middle" fontWeight={700} fontFamily="'Noto Sans JP', sans-serif">外せ</text>
        </g>
      )}
      {/* Baioneta de yari presa sob o cano, a lança dos ashigaru, com a bainha de laca na raiz. */}
      <P d="M-74 -6L-62 -6L-62 -3L-74 -3Z" fill={t.dark} sw={0.5} />
      <P d="M-74 -5.4L-96 -4.6L-100 -4L-96 -3.4L-74 -2.6Z" fill="#B8C0CA" sw={0.6} />
      <L d="M-74 -4H-97" c="#6A727C" sw={0.4} />
      <path d="M-76 -5L-94 -4.4" stroke="#FFFFFF" strokeWidth={0.3} strokeOpacity={0.6} />
      <P d="M-66 -6.4L-62 -6.4L-62 -2.2L-66 -2.2Z" fill={t.lacquer} sw={0.4} />
      {/* Bipé dobrado rente ao guarda-mão, com as pernas presas na mola e os pés de borracha. */}
      <path d="M-58 -5.6L-44 -4.6M-58 -4.2L-44 -3.2" stroke="#3A3D46" strokeWidth={0.9} />
      <circle cx={-58} cy={-4.9} r={1} fill={t.metal} stroke={EDGE} strokeWidth={0.3} />
      <path d="M-44.6 -5.4h1.6v2.8h-1.6Z" fill="#14171C" />
      {/* Contador de munição aceso na lateral do receptor. */}
      <rect x={-24} y={-12} width={8} height={4} fill="#0A1A10" stroke={EDGE} strokeWidth={0.3} />
      <text x={-20} y={-9} fontSize={3} fill="#7AE07A" textAnchor="middle" fontFamily="monospace">{dropped ? '00' : rounds}</text>
      {/* Bandoleira: a alça que pende do guarda-mão à coronha. */}
      <path d="M-30 -5Q-6 14 18 -3" fill="none" stroke="#3A3226" strokeWidth={1.4} />
      <path d="M-30 -5Q-6 14 18 -3" fill="none" stroke="#5A4A36" strokeWidth={0.5} strokeDasharray="2 2" />
      <rect x={-31} y={-6.4} width={2.4} height={2.4} rx={0.4} fill="none" stroke={t.metal} strokeWidth={0.5} />
      {/* Riscos no metal do receptor, das vezes em que ele apoiou o fuzil no chão. */}
      <path d="M-26 -6.4l8 0.6M8 -5.6l6 0.4" stroke="#C8D0DC" strokeWidth={0.4} strokeOpacity={0.5} />
    </g>
  )
}

// Rajada: o clarão na boca do cano, os traçantes que voam para a esquerda e os cartuchos que saltam da janela.
function Burst() {
  return (
    <g className="hm-burst">
      <g className="hm-tracers">
        {[[-3, 0], [-11, 2], [3, 4], [7, 6]].map(([dy, i]) => (
          <path key={i} d={`M${MUZZLE[0] - 6} ${MUZZLE[1]}L${MUZZLE[0] - 420} ${MUZZLE[1] + dy * 6}`} stroke={i % 3 ? '#FFD27A' : '#FF9A5A'} strokeWidth={1.2} strokeDasharray="14 60" style={delay(i)} />
        ))}
      </g>
      {/* Anéis de fumaça que a boca do cano solta no fim da rajada, subindo e abrindo. */}
      <g className="hm-rings" transform={`translate(${MUZZLE[0] - 2} ${MUZZLE[1]})`}>
        {[0, 1, 2].map((i) => <ellipse key={i} rx={2} ry={3} fill="none" stroke="#B8B4AC" strokeWidth={0.8} style={delay(i)} />)}
      </g>
      {/* Fumaça de pólvora que fica na boca do cano e sobe depois da rajada. */}
      <g className="hm-muzzle-smoke" transform={`translate(${MUZZLE[0] - 4} ${MUZZLE[1]})`}>
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={-i * 3} cy={0} r={3} fill="url(#hm-dust)" style={delay(i)} />)}
      </g>
      <g className="hm-flash" transform={`translate(${MUZZLE[0]} ${MUZZLE[1]})`}>
        <path d="M0 0L-12 -5L-8 -1L-20 0L-8 1L-12 5Z" fill="#FFF2B0" />
        {/* Jatos de gás pelas fendas do quebra-chamas, para cima e para baixo. */}
        <path d="M5 -3L3 -9L7 -4ZM5 3L3 9L7 4Z" fill="#FFD890" />
        <circle r={5} fill="url(#hm-muzzle)" />
      </g>
      <g className="hm-casings">
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={-1} y={-15} width={1.4} height={3} rx={0.4} fill={BRASS} style={delay(i)} />)}
      </g>
      {/* Fiapo de fumaça que sai da janela de ejeção junto com cada estojo. */}
      <g className="hm-port-smoke">
        {[0, 1, 2].map((i) => <circle key={i} cx={0} cy={-16} r={1.6} fill="url(#hm-dust)" style={delay(i)} />)}
      </g>
    </g>
  )
}

// Masakari: o machado de lâmina térmica, de cabo para baixo a partir do punho; quente, o fio brilha em laranja.
function Axe({ hot }: { hot: boolean }) {
  return (
    <g>
      <P d="M-2 -44L2 -44L2.4 12L-2.4 12Z" fill="#2A2420" sw={0.7} />
      {/* Tsuka-ito: o cordão trançado em losangos no punho do cabo. */}
      <L d="M-2.2 -4l4.4 2M-2.2 0l4.4 2M-2.2 4l4.4 2M-2.2 8l4.4 2" c="#8A6A3A" sw={0.7} />
      <L d="M2.2 -4l-4.4 2M2.2 0l-4.4 2M2.2 4l-4.4 2M2.2 8l-4.4 2" c="#6A4A2A" sw={0.5} />
      <P d="M-3 12L3 12L2 16L-2 16Z" fill={BRASS} sw={0.5} />
      {/* Cabo de força do fio térmico, que sai do pomo em espiral. */}
      <path d="M0 16C3 18 -3 20 0 22C3 24 -2 26 1 28" fill="none" stroke="#14171C" strokeWidth={1} />
      {/* Anéis de ferro do cabo, perto da lâmina. */}
      <P d="M-2.6 -24L2.6 -24L2.6 -21L-2.6 -21Z" fill="#5A626C" sw={0.4} />
      <P d="M-2.6 -14L2.6 -14L2.6 -12L-2.6 -12Z" fill="#5A626C" sw={0.4} />
      <P d="M-2 -44L-2 -27L-8 -25C-18 -21 -24 -27 -26 -37C-24 -47 -16 -51 -8 -47Z" fill="#7C848E" />
      <P d="M-2 -44L-2 -27L-6 -26L-6 -45Z" fill="#4A5058" sw={0.5} />
      {/* Resistências embutidas na lâmina, em arcos paralelos ao fio. */}
      <path d="M-9 -28C-16 -26 -20 -30 -21.6 -37C-20 -43 -15 -46 -9 -44M-9 -31C-14 -29.4 -17 -32 -18.4 -37C-17 -41 -14 -43 -9 -41.6" fill="none" stroke={hot ? '#FF5A1A' : '#5A626C'} strokeWidth={0.6} strokeOpacity={hot ? 0.8 : 0.6} />
      <text x={-11} y={-35} fontSize={3} fill="#2A2C32" fillOpacity={0.6} fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>熱</text>
      <path className={hot ? 'hm-hot' : undefined} d="M-8 -25C-18 -21 -24 -27 -26 -37C-24 -47 -16 -51 -8 -47" fill="none" stroke={hot ? '#FF7A2A' : '#C8D0D8'} strokeWidth={hot ? 2.2 : 1} />
      {/* Ar quente que treme sobre o fio aceso. */}
      {hot && <path className="hm-shimmer" d="M-20 -50Q-24 -56 -19 -60Q-15 -64 -20 -70" fill="none" stroke="#FFB060" strokeWidth={1.4} opacity={0.2} />}
      {hot && <path d="M-9 -27C-17 -24 -22 -29 -23.6 -37C-22 -45 -16 -48 -9 -45" fill="none" stroke="#FFE0A0" strokeWidth={0.8} />}
      {hot && <ellipse className="hm-glow" cx={-20} cy={-36} rx={9} ry={12} fill="url(#hm-muzzle)" fillOpacity={0.35} />}
      {/* Gotas de escória que derretem do fio e caem acesas. */}
      {hot && [[-24, -30], [-15, -24]].map(([x, y], i) => <circle key={x} className="hm-slag" cx={x} cy={y} r={0.7} fill="#FFB050" style={delay(i)} />)}
      <P d="M2 -42L10 -37L2 -32Z" fill="#5A626C" sw={0.6} />
      <path d="M3 -40L8 -37" stroke="#C8D0D8" strokeWidth={0.4} strokeOpacity={0.6} />
      <Bolts at={[[0, -40], [0, -31]]} fill={BRASS} r={0.8} />
    </g>
  )
}

// Ombreira de cá (sode): cinco lâminas amarradas com o brasão do olho; as duas de baixo caem com o estrago.
const SODE_LAMES = Array.from({ length: 5 }, (_, i) => {
  const y = -9 + i * 7
  return `M${-17 + i * 0.4} ${y}L${15 + i * 0.3} ${y - 1}L${16 + i * 0.3} ${y + 6.4}L${-16 + i * 0.5} ${y + 7.4}Z`
})
function Sode({ t, w }: { t: Tone; w: number }) {
  const lames = w >= DMG.sode ? SODE_LAMES.slice(0, 3) : SODE_LAMES
  return (
    <g>
      {lames.map((d, i) => <P key={d} d={d} fill={i % 2 ? t.armor : shadeTone(t.armor)} sw={0.9} />)}
      {lames.map((_, i) => <L key={i} d={`M-11 ${-7 + i * 7}v4M-5 ${-7.3 + i * 7}v4M1 ${-7.5 + i * 7}v4M7 ${-7.7 + i * 7}v4M12 ${-8 + i * 7}v4`} c={t.lacquer} sw={1.2} />)}
      {lames.map((_, i) => <L key={i} d={`M${-16.6 + i * 0.4} ${-8.4 + i * 7}L${15 + i * 0.3} ${-9.4 + i * 7}`} c={t.light} sw={0.4} op={0.5} />)}
      <P d="M-15 -11C-10 -19 8 -20 15 -13L15 -9L-16 -8Z" fill={t.light} />
      <L d="M-12 -13C-6 -17 6 -17.6 12 -13.6" c="#E8EEF6" sw={0.6} op={0.6} />
      {/* Kanmuri-ita: a borda de laca da placa de cima, com os cordões de amarrar nos cantos. */}
      <path d="M-15.4 -10.6C-10 -18 8 -19 14.6 -12.6" fill="none" stroke={t.lacquer} strokeWidth={0.8} />
      {[[-14, -10], [13.4, -11.4]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={1.1} fill="#E8D6B0" stroke={EDGE} strokeWidth={0.3} />
          <path d={`M${x} ${y + 1}q-1 3 0.6 5M${x} ${y + 1}q1.4 2.6 0.4 4.6`} fill="none" stroke="#E8D6B0" strokeWidth={0.5} />
        </g>
      ))}
      {/* Agemaki: o laço de cordão vermelho atado atrás da ombreira, que balança com o passo. */}
      <g className="hm-agemaki" transform="translate(15 -12)">
        <path d="M0 0C3 -3 6 -1 4 1C6 3 3 5 0 2C-1 5 -4 3 -2 1Z" fill="#B83226" stroke={EDGE} strokeWidth={0.3} />
        <path d="M0 2C-0.4 6 1 9 0 12M0.6 2C1.6 6 3 8 2.4 11" fill="none" stroke="#B83226" strokeWidth={0.8} />
        <circle cx={0.6} cy={1.4} r={0.8} fill="#D84A3A" />
      </g>
      <circle cx={0} cy={6} r={5} fill="#F2ECE0" stroke={EDGE} strokeWidth={0.6} />
      <path d="M-3.6 6Q0 3 3.6 6Q0 9 -3.6 6Z" fill="#1A1A1E" />
      <circle cx={0} cy={6} r={1.2} fill={EYE} />
      {w >= DMG.sode && (
        <g>
          <path d="M-16 12.4L-11 14L-6 12.2L-1 14.6L4 12L9 14.2L15.6 12.6" fill="none" stroke={EDGE} strokeWidth={1} />
          <L d="M-11 13L-12 20M-5 13L-4.4 19M1 13.4L0 21M7 13L8 18" c={t.lacquer} sw={0.9} />
        </g>
      )}
      {w >= DMG.scorch && <ellipse cx={8} cy={0} rx={6} ry={4} fill="url(#hm-scorch)" />}
      {w >= DMG.dents && <Dent at={[-8, 3]} r={1.3} />}
      {[[6, -4, 0.29], [-3, 10, 0.52], [10, 8, 0.7]].map(([x, y, from]) => w >= from && <Dent key={from} at={[x, y]} r={1.1} />)}
      {w >= 0.58 && <path d="M3 4l5 1.4M-12 -2l4 0.6" stroke="#C8D0DC" strokeWidth={0.5} strokeOpacity={0.6} />}
      <Bolts at={[[-12, -10], [11, -11]]} fill={t.metal} />
    </g>
  )
}
const shadeTone = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.substr(i, 2), 16) * 0.86).toString(16).padStart(2, '0')).join('')}`

// Tate: o escudo de pé dos ashigaru, de tábuas com cintas de ferro, preso no ombro de lá; racha ao meio com o estrago.
// Veios da madeira de cada tábua, ondulando em volta dos nós.
const GRAIN = ['M-43 -8Q-41 6 -42 20Q-40 32 -41 44', 'M-39 -10Q-38 4 -39.4 18Q-37 30 -38 45', 'M-30 -13Q-29 2 -30.6 16Q-28 30 -29 46', 'M-26 -14Q-25 0 -26.4 14Q-24 28 -25 45', 'M-18 -15Q-17 0 -18.4 12Q-16 26 -17 44', 'M-14.6 -16Q-14 0 -15 14Q-13 28 -14 44']
function Shield({ w }: { w: number }) {
  const t = FAR
  const split = w >= DMG.shield
  return (
    <g transform="rotate(-4)">
      {/* Braço de fixação do escudo no ombro, com a dobradiça que o deixa balançar. */}
      <P d="M-12 2L-4 -2L-2 2L-10 6Z" fill={t.frame} sw={0.5} />
      <circle cx={-3} cy={0} r={2} fill={t.metal} stroke={EDGE} strokeWidth={0.4} />
      {split ? (
        <P d="M-30 -15L-12 -18L-10 44L-29 47L-26 34L-31 22L-27 10L-31 -2Z" fill={t.armor} />
      ) : (
        <P d="M-46 -13L-12 -18L-10 44L-44 48Z" fill={t.armor} />
      )}
      <g clipPath={split ? 'url(#hm-tate-split)' : 'url(#hm-tate)'}>
        {GRAIN.map((d) => <path key={d} d={d} fill="none" stroke="#1A1F28" strokeWidth={0.4} strokeOpacity={0.55} />)}
        <ellipse cx={-38} cy={24} rx={1.4} ry={2.4} fill="none" stroke="#1A1F28" strokeWidth={0.4} strokeOpacity={0.6} />
      </g>
      <L d={split ? 'M-21 -16.6L-20 46' : 'M-35 -14.6L-34 47M-23 -16.4L-22 45.6'} c="#14181F" sw={0.8} />
      <L d={split ? 'M-29.4 0L-11.4 -3M-29 30L-10.6 27' : 'M-45.6 2L-11.4 -3M-44.6 32L-10.6 27'} c="#5E6672" sw={2} />
      <L d={split ? 'M-29.4 -0.8L-11.4 -3.8M-29 29.2L-10.6 26.2' : 'M-45.6 1.2L-11.4 -3.8M-44.6 31.2L-10.6 26.2'} c="#8A929E" sw={0.4} op={0.6} />
      {/* Cravos das cintas de ferro. */}
      {(split ? [-26, -16] : [-42, -32, -26, -16]).map((x) => <circle key={x} cx={x} cy={x * 0.15 + 3.6} r={0.6} fill="#8A929E" stroke={EDGE} strokeWidth={0.2} />)}
      {split ? null : (
        <g>
          <circle cx={-28} cy={14} r={6} fill="#5A2018" stroke={EDGE} strokeWidth={0.5} />
          <path d="M-32.2 14Q-28 10.6 -23.8 14Q-28 17.4 -32.2 14Z" fill="#C8BEB0" />
          <circle cx={-28} cy={14} r={1.2} fill="#5A2018" />
        </g>
      )}
      {/* Monomi: a seteira de espiar por trás do escudo, com a portinhola de correr. */}
      <rect x={-20} y={-10} width={6} height={2.4} fill="#05070A" stroke={EDGE} strokeWidth={0.4} />
      <P d={split ? 'M-20.6 -10.6L-17 -10.6L-17 -7L-20.6 -7Z' : 'M-24 -10.6L-19.4 -10.6L-19.4 -7L-24 -7Z'} fill="#5E6672" sw={0.3} />
      {/* Abates pintados a giz, em traços de 正 (cinco cada), embaixo da cinta de cima. */}
      {!split && (
        <g stroke="#E8E4DA" strokeWidth={0.6} strokeOpacity={0.8} strokeLinecap="round">
          <path d="M-42 6h4M-40 6v6M-40 9h2M-42 12h4M-41.6 8.4v3.6" />
          <path d="M-36 6h4M-34 6v6M-34 9h2M-36 12h4" />
        </g>
      )}
      {/* A metade que sobrou fica presa por uma amarra de corda passada às pressas. */}
      {split && (
        <g>
          <path d="M-31 8L-11 5M-31.4 18L-10.6 15" stroke="#C8B48A" strokeWidth={1} />
          <path d="M-31 8q-1.6 1 -1 3M-31.4 18q-1.6 1.4 -0.4 3.4" fill="none" stroke="#C8B48A" strokeWidth={0.6} />
          <L d="M-31 7.6L-11 4.6M-31.4 17.6L-10.6 14.6" c="#8A7450" sw={0.3} />
        </g>
      )}
      {/* Argola de içar no alto, para a grua do galpão. */}
      <circle cx={-14} cy={-19.4} r={1.4} fill="none" stroke="#5E6672" strokeWidth={0.7} />
      {w >= DMG.dents && [[-20, 6], [-16, 20], [-24, 38]].map((at) => <Dent key={at[1]} at={at as Pt} r={1.2} />)}
      {/* Lascas de madeira arrancadas em volta de cada furo. */}
      {w >= DMG.dents && [[-20, 6], [-16, 20], [-24, 38]].map(([x, y]) => <path key={y} d={`M${x - 1} ${y - 1}l-2 -2M${x + 1} ${y + 1}l2 1.4`} stroke="#8A7A5A" strokeWidth={0.4} />)}
      {/* Antes de partir, a tábua racha a partir dos furos. */}
      {w >= 0.36 && !split && <path d="M-24 38L-28 30L-25 22L-29 12L-27 2" fill="none" stroke="#0A0C10" strokeWidth={0.9} />}
      {split && <path d="M-26 34L-31 22L-27 10L-31 -2" fill="none" stroke="#8A7A5A" strokeWidth={0.5} />}
    </g>
  )
}

/**
 * Rádio do piloto: a fala de cada momento em kanji, com a leitura e o sentido, no visor verde que acende e apaga a cada
 * golpe, ao lado do painel de avarias com a silhueta do mecha. Ao acordar, 起動; no ataque, 撃て com o fuzil e 斬れ
 * com o machado; na derrota, 脱出, quando ele salta.
 */
const RADIO = {
  wake: ['起動', 'きどう', 'ligar'],
  fire: ['撃て', 'うて', 'atire!'],
  slash: ['斬れ', 'きれ', 'corte!'],
  hit: ['被弾', 'ひだん', 'fui atingido'],
  eject: ['脱出', 'だっしゅつ', 'ejetar!'],
}
// No golpe, o piloto informa a peça que acabou de ser atingida: a do último estrago que a vida perdida alcançou.
const CALLS: Record<keyof typeof DMG, string[]> = {
  dents: RADIO.hit,
  scorch: ['装甲焦げ', 'そうこうこげ', 'blindagem chamuscada'],
  banner: ['旗被弾', 'はたひだん', 'bandeira atingida'],
  sode: ['肩部損傷', 'けんぶそんしょう', 'ombro danificado'],
  hose: ['冷却液漏れ', 'れいきゃくえきもれ', 'vazamento de refrigerante'],
  shield: ['盾破損', 'たてはそん', 'escudo quebrado'],
  thigh: ['脚部損傷', 'きゃくぶそんしょう', 'perna danificada'],
  rifle: ['弾切れ', 'たまぎれ', 'sem munição'],
  brim: ['頭部被弾', 'とうぶひだん', 'cabeça atingida'],
  chest: ['火災発生', 'かさいはっせい', 'fogo a bordo'],
  forearm: ['腕部損傷', 'わんぶそんしょう', 'braço danificado'],
  visor: ['視界不良', 'しかいふりょう', 'visão ruim'],
  fire: ['損傷大', 'そんしょうだい', 'dano grave'],
}
const lastDamage = (w: number) => (Object.keys(DMG) as (keyof typeof DMG)[]).filter((k) => w >= DMG[k]).pop()

// Estado de cada parte no painel de avarias da cabine: 0 inteira, 1 avariada, 2 perdida.
type Status = { head: number; chest: number; arm: number; shield: number; legs: number; pack: number }
const STATUS_COLORS = ['#3AA05A', '#E8A030', '#E83A2A']
const statusOf = (w: number, s: number, lure: boolean): Status => ({
  head: w >= DMG.visor ? 2 : w >= DMG.brim ? 1 : 0,
  chest: w >= DMG.chest ? 2 : w >= DMG.dents ? 1 : 0,
  arm: w >= DMG.forearm ? 2 : w >= DMG.sode ? 1 : 0,
  shield: s >= 2 && !lure ? 2 : w >= DMG.shield ? 1 : 0,
  legs: s >= 3 && !lure ? 2 : w >= DMG.thigh ? 1 : 0,
  pack: w >= DMG.fire ? 2 : w >= DMG.banner ? 1 : 0,
})
// Silhueta do mecha no painel, de frente, uma peça por parte, com a forma do jingasa no alto.
const SCHEMATIC: { part: keyof Status; d: string }[] = [
  { part: 'head', d: 'M12.6 7L17.4 7L17.6 11L12.4 11Z' },
  { part: 'head', d: 'M9.6 7L15 3.6L20.4 7Z' },
  { part: 'chest', d: 'M10.4 12L19.6 12L19 21L11 21Z' },
  { part: 'pack', d: 'M11.6 12.6L18.4 12.6L18.4 13.6L11.6 13.6Z' },
  { part: 'arm', d: 'M5.4 12L9.4 12L9 22.6L5.8 22.6Z' },
  { part: 'shield', d: 'M20.6 12L24.6 12L24.2 22.6L21 22.6Z' },
  { part: 'shield', d: 'M24.8 10L28.4 10.6L28 24L24.6 24.4Z' },
  { part: 'legs', d: 'M10.6 22L14.4 22L14 33.4L10.2 33.4Z' },
  { part: 'legs', d: 'M15.6 22L19.4 22L19.8 33.4L16 33.4Z' },
]

function Radio({ say: [word, reading, meaning], status, axe, ammo }: { say: string[]; status: Status; axe: boolean; ammo: number }) {
  const strain = Object.values(status).reduce((a, b) => a + b, 0)
  return (
    <g className="hm-radio" transform="translate(342 8)">
      <rect x={0} y={0} width={92} height={38} rx={3} fill="#06140C" fillOpacity={0.85} stroke="#4AE07A" strokeWidth={0.8} />
      <path d="M2 6H90M2 12H90M2 18H90M2 24H90M2 30H90" stroke="#4AE07A" strokeWidth={0.3} opacity={0.2} />
      {/* Painel de avarias: cada parte acende verde, âmbar ou vermelho; a perdida pisca. */}
      <rect x={2.6} y={2.6} width={29} height={33} rx={1.4} fill="#020804" stroke="#1E5A2E" strokeWidth={0.4} />
      {SCHEMATIC.map(({ part, d }) => (
        <path key={d} className={status[part] === 2 ? 'hm-blink' : undefined} d={d} fill={STATUS_COLORS[status[part]]} fillOpacity={0.75} stroke="#9AF0B0" strokeWidth={0.25} />
      ))}
      {/* A arma da mão de cá: 銃 (fuzil) enquanto há munição, 斧 (machado) depois. */}
      <path d="M5.8 22.6L3.4 31" stroke={axe ? '#E8A030' : '#9AF0B0'} strokeWidth={0.8} />
      <text x={5} y={35} fontSize={2.6} fill={axe ? '#E8A030' : '#9AF0B0'} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">{axe ? '斧' : '銃'}</text>
      <circle cx={36} cy={5} r={1.3} fill="#FF4A3A" className="hm-blink" />
      {/* Estática da sintonia: a cada fala, listras claras atravessam o visor e somem. */}
      <path className="hm-static" d="M34 9H90M34 17H90M34 26H90" stroke="#C8FFD8" strokeWidth={1.4} strokeOpacity={0.4} />
      {/* Indicativo do mecha no canto: 三番機, a máquina número três da esquadra. */}
      <text x={88} y={5.4} fontSize={3} fill="#4AE07A" textAnchor="end" fontFamily="'Noto Sans JP', sans-serif">三番機</text>
      <text x={61} y={10} fontSize={4.6} fill="#9AF0B0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">{reading}</text>
      <text x={61} y={23} fontSize={num(Math.min(11, 54 / word.length))} fill="#C8FFD8" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>{word}</text>
      <text x={61} y={29.6} fontSize={4} fill="#7AC890" textAnchor="middle">{meaning}</text>
      {/* Medidor de munição: a barra do tambor, que esvazia até o machado, com 弾 (bala) na frente. */}
      <text x={78} y={36.4} fontSize={2.6} fill="#9AF0B0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">弾</text>
      <rect x={80} y={34.2} width={10} height={2} fill="none" stroke="#4AE07A" strokeWidth={0.3} />
      <rect x={80.3} y={34.5} width={num(9.4 * ammo)} height={1.4} fill={ammo < 0.25 ? '#E8A030' : '#4AE07A'} />
      {/* Pulso do piloto: o traço do eletro que corre mais rápido quanto mais avarias o painel acusa, com 心 (coração). */}
      <text x={35.4} y={36.4} fontSize={2.4} fill="#FF8A7A" fontFamily="'Noto Sans JP', sans-serif">心</text>
      <path className="hm-ecg" d="M38 35H40L41 32.4L42 37L43 35H47" fill="none" stroke="#FF8A7A" strokeWidth={0.4} style={{ '--beat': `${num(1.2 - strain * 0.07)}s` } as CSSProperties} />
      {/* Barras do volume da voz, que pulam enquanto ele fala. */}
      <g className="hm-voice" transform="translate(49 36)">
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 2} y={-2.6} width={1.2} height={2.6} fill="#4AE07A" style={delay(noise(i + 40))} />)}
      </g>
    </g>
  )
}

/**
 * Cut-in da cabine: o quadro com o piloto de perfil que entra no canto do céu a cada fala, como nos desenhos de
 * mecha. O rosto muda com o momento: calmo ao acordar, de boca aberta gritando no ataque, de dentes cerrados sob a
 * luz vermelha do alarme no golpe, e puxando a alça amarela entre os joelhos na ejeção.
 */
type Mood = 'calm' | 'shout' | 'hurt' | 'eject'
function CutIn({ mood }: { mood: Mood }) {
  const alarm = mood === 'hurt' || mood === 'eject'
  return (
    <g className="hm-cutin" transform="translate(8 8)">
      <clipPath id="hm-cutin"><path d="M4 0L64 0L60 38L0 38Z" /></clipPath>
      <g clipPath="url(#hm-cutin)">
        <rect x={0} y={0} width={64} height={38} fill="#0A0E14" />
        {/* Telas da cabine atrás do piloto, com a grade do radar e as barras de estado. */}
        <rect x={40} y={4} width={18} height={12} fill="#0A2A1A" stroke="#2A5A3A" strokeWidth={0.4} />
        <circle cx={49} cy={10} r={4.4} fill="none" stroke="#4AE07A" strokeWidth={0.3} strokeOpacity={0.6} />
        <path className="hm-sweep" d="M49 10L49 5.6" stroke="#9AF0B0" strokeWidth={0.4} />
        <circle cx={46.6} cy={8.4} r={0.5} fill="#FF4A3A" />
        <rect x={42} y={19} width={14} height={6} fill="#0A1A2A" stroke="#2A4A6A" strokeWidth={0.4} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={43 + i * 3.2} y={20 + i * 0.6} width={2.2} height={4 - i * 0.6} fill="#4A9AE0" fillOpacity={0.7} />)}
        {/* Luz de cada momento: o clarão alaranjado da rajada entrando pela fenda e o azul das telas ligando. */}
        {mood === 'shout' && <rect className="hm-flash-wash" x={0} y={0} width={64} height={38} fill="#FFB050" fillOpacity={0.2} />}
        {mood === 'calm' && <text x={49} y={30} fontSize={2.4} fill="#9AD8FF" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">起動中</text>}
        {/* O mesmo omamori da cabine, pendurado no alto, que balança com cada tranco. */}
        <g className="hm-charm" transform="translate(12 0)">
          <path d="M0 0V5" stroke="#E8D6B0" strokeWidth={0.3} />
          <rect x={-1.4} y={5} width={2.8} height={3.8} rx={0.4} fill="#B83226" stroke="#E8C83A" strokeWidth={0.2} />
          <path d="M-0.8 6.4H0.8" stroke="#E8C83A" strokeWidth={0.3} />
        </g>
        {/* Na ejeção a capota já foi: o céu claro entra pelo alto e o vento arrasta as linhas para baixo. */}
        {mood === 'eject' && (
          <g>
            <rect x={0} y={0} width={64} height={7} fill="#A8C8E8" fillOpacity={0.6} />
            <path className="hm-wind" d="M8 2V10M20 1V8M40 3V12M52 1V9" stroke="#F2F6FA" strokeWidth={0.4} strokeOpacity={0.6} />
          </g>
        )}
        {/* 警告 (alerta) piscando na tela de cima quando o painel acusa o golpe. */}
        {alarm && <text className="hm-blink" x={49} y={15} fontSize={2.6} fill="#FF4A3A" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>警告</text>}
        {/* Linhas de velocidade que atravessam o quadro no ataque. */}
        {mood === 'shout' && <path d="M0 6H30M2 14H24M0 30H28M6 34H34" stroke="#F2ECE0" strokeWidth={0.4} strokeOpacity={0.35} />}
        {/* Piloto: ombro do macacão com o arnês, o pescoço e a cabeça de perfil olhando para a esquerda. */}
        <path d="M14 38C14 30 18 26 26 25L38 25C44 26 46 32 46 38Z" fill="#7A2A22" />
        <path d="M24 26L30 38M36 25.6L34 38" stroke="#C8A23A" strokeWidth={1.2} />
        <rect x={28.6} y={30} width={3} height={2.4} rx={0.4} fill="#8A929E" />
        <path d="M24 26C24 22 26 20 28 20L32 20C33 22 33 24 32 26Z" fill="#D8A882" />
        <path d="M17 13C17 7 21 3 27 3C33 3 36 7 36 12C36 17 34 21 30 22L22 22C19 21 17 17 17 13Z" fill="#D8A882" />
        {/* Nariz do perfil, com a sombra embaixo. */}
        <path d="M17.4 11.6L15.4 14.6L17.6 15.2Z" fill="#D8A882" />
        <path d="M15.6 14.6L17.6 15.2" stroke="#A87858" strokeWidth={0.4} />
        {/* Boca e queixo de cada expressão. */}
        {mood === 'shout' ? (
          <path d="M18 16L22 15L22 19.6L19 19Z" fill="#5A1A14" />
        ) : mood === 'hurt' ? (
          <path d="M18.4 16.8L22 16.4M18.6 17.8L22 17.6" stroke="#2A1A14" strokeWidth={0.5} />
        ) : (
          <path d="M18.6 17.2L21.6 17" stroke="#5A2A20" strokeWidth={0.5} />
        )}
        {mood === 'shout' && <path d="M18.4 16.2L21.8 15.4" stroke="#F2ECE0" strokeWidth={0.5} />}
        {mood === 'hurt' && <path d="M18.4 17.3H22" stroke="#F2ECE0" strokeWidth={0.6} />}
        {/* Olho e sobrancelha: franzida no golpe e no grito, reta quando calmo. */}
        <path d={mood === 'calm' ? 'M19.4 9.6L23.4 9.4' : 'M19.2 8.8L23.4 10.2'} stroke="#2A1A14" strokeWidth={0.8} />
        {mood === 'hurt' ? <path d="M19.8 11.4L22.4 11.6" stroke="#2A1A14" strokeWidth={0.6} /> : <ellipse cx={21} cy={11.6} rx={1} ry={1.2} fill="#1A1412" />}
        {/* Gota de suor e o corte na bochecha depois de levar o golpe. */}
        {mood === 'hurt' && <path d="M27 6Q28 8.4 27 9Q26 8.4 27 6Z" fill="#9AD8FF" />}
        {mood === 'hurt' && <path d="M23 15L26 14.4" stroke="#C83A2A" strokeWidth={0.4} />}
        {/* Capacete de voo: a casca branca com a faixa vermelha, a viseira refletindo o HUD e o tubo do oxigênio. */}
        <path d="M16 11C15 4 20 -1 28 -1C35 -1 39 4 38 11L36 14L32 9C27 8 22 8 18 10Z" fill="#E8E8EC" stroke={EDGE} strokeWidth={0.4} />
        <path d="M22 -0.4C25 3 30 3 34 0.4" fill="none" stroke="#C83A2A" strokeWidth={1.4} />
        <path d="M17 9.4L30 8.4L30 11.4L17.6 12.6Z" fill={alarm ? '#5A1A1A' : '#1A3A5A'} fillOpacity={0.75} />
        <path d="M19 10.2H24M20 11.2H23" stroke={alarm ? '#FF8A7A' : '#9AF0B0'} strokeWidth={0.3} strokeOpacity={0.9} />
        <path d="M34 14C38 18 38 24 34 28" fill="none" stroke="#2A2C30" strokeWidth={1.2} />
        <path d="M34 14C38 18 38 24 34 28" fill="none" stroke="#4A4C52" strokeWidth={0.6} strokeDasharray="0.6 0.6" />
        {/* Mão no manche, com o gatilho, ou puxando a alça amarela da ejeção. */}
        {mood === 'eject' ? (
          <g>
            <path d="M18 38L20 28L24 27" fill="none" stroke="#7A2A22" strokeWidth={3} strokeLinecap="round" />
            <path d="M22 26Q26 22 30 26" fill="none" stroke="#E8C83A" strokeWidth={1} />
            <path d="M22 26l-2 -1.4M30 26l2 -1.4" stroke="#14171C" strokeWidth={0.7} />
          </g>
        ) : (
          <g>
            <rect x={6} y={24} width={3} height={14} fill="#2A2C30" />
            <path d="M5 24L10 24L10 20L6 19Z" fill="#14171C" />
            <circle cx={7.6} cy={21} r={0.6} fill={mood === 'shout' ? '#FF4A3A' : '#5A1A14'} />
            <path d="M14 34C11 30 9 27 10 24" fill="none" stroke="#7A2A22" strokeWidth={3} strokeLinecap="round" />
            <circle cx={9.6} cy={23.6} r={1.8} fill="#2A2420" />
          </g>
        )}
        {/* Luz do alarme que lava a cabine de vermelho, e as faíscas do painel que estourou. */}
        {alarm && <rect className="hm-alarm" x={0} y={0} width={64} height={38} fill="#E83A2A" fillOpacity={0.25} />}
        {mood === 'hurt' && <path d="M54 30L57 27M55 31L59 31M54 32L56 35" stroke="#FFE6A0" strokeWidth={0.5} />}
      </g>
      <path d="M4 0L64 0L60 38L0 38Z" fill="none" stroke="#4AE07A" strokeWidth={0.8} />
    </g>
  )
}

// Rosto do cut-in para cada fala do rádio; as chamadas de avaria do golpe caem no de dor.
const MOOD = new Map<string[], Mood>([[RADIO.eject, 'eject'], [RADIO.wake, 'calm'], [RADIO.fire, 'shout'], [RADIO.slash, 'shout']])

/* ---------------------------------------------------------------- efeitos */

// Arco elétrico de um fio rompido: dois raios em zigue-zague que se revezam, piscando.
const Zap = ({ at: [x, y], len = 8, deg = 0 }: { at: Pt; len?: number; deg?: number }) => (
  <g className="hm-zap" transform={`translate(${x} ${y}) rotate(${deg})`}>
    <path d={`M0 0L${num(len * 0.25)} -1.6L${num(len * 0.45)} 1.2L${num(len * 0.7)} -1L${len} 0.4`} fill="none" stroke="#BFE8FF" strokeWidth={0.6} />
    <path d={`M0 0L${num(len * 0.2)} 1.4L${num(len * 0.5)} -1.4L${num(len * 0.75)} 1.2L${len} -0.4`} fill="none" stroke="#FFFFFF" strokeWidth={0.4} />
    <circle r={1.4} fill="#BFE8FF" fillOpacity={0.5} />
  </g>
)

// Jingasa arrancado pela explosão da derrota: o mesmo chapéu da cabeça, com a aba, o brasão e o cordão solto.
function FlyingHat({ w }: { w: number }) {
  return (
    <g className="hm-hat">
      <g className="hm-hat-wobble">
        <g className="hm-hat-spin">
          <P d={w >= DMG.brim ? DOME_CHIPPED : DOME} fill={NEAR.armor} />
          {GORES.map((d) => <path key={d} d={d} fill="none" stroke={EDGE} strokeWidth={0.4} strokeOpacity={0.6} />)}
          <path d="M-25 -22.4C-12 -20.6 10 -21.4 21.4 -23.6L20.6 -22C9 -20 -12 -19.4 -24.4 -21Z" fill={NEAR.dark} />
          <circle cx={-9} cy={-32} r={3.6} fill={NEAR.lacquer} stroke={EDGE} strokeWidth={0.5} />
          <path d="M-11.6 -32Q-9 -34.2 -6.4 -32Q-9 -29.8 -11.6 -32Z" fill="#F2ECE0" />
          <circle cx={-4} cy={-42} r={1.8} fill={BRASS} stroke={EDGE} strokeWidth={0.5} />
          <path d="M-20 -22.6Q-24 -16 -20 -12M18 -23.6Q22 -16 17 -13" fill="none" stroke="#8A2A20" strokeWidth={1} />
          <ellipse cx={-2} cy={-30} rx={10} ry={6} fill="url(#hm-scorch)" />
        </g>
      </g>
    </g>
  )
}

/**
 * Derrota: a sequência que segue a ejeção. O tanque da mochila explode numa bola de fogo que sobe, o jingasa voa da
 * cabeça e cai de boca para cima na rua, o combustível derramado pega fogo no chão e a fumaça do destroço sobe em
 * coluna, entortada para o lado do giro da colônia, como a das casas.
 */
function Death({ ground, w }: { ground: number; w: number }) {
  return (
    <g>
      <g className="hm-fireball" transform="translate(-15 -57)">
        <circle r={16} fill="url(#hm-boom)" />
        <circle cx={-6} cy={-8} r={10} fill="url(#hm-boom)" />
        <circle cx={8} cy={-6} r={9} fill="url(#hm-boom)" />
      </g>
      {/* A cabeça fica no lugar da explosão; o chapéu sai do alto dela. */}
      <g transform="translate(-58 -48)"><FlyingHat w={w} /></g>
      {/* Poça de combustível em chamas embaixo do destroço. */}
      <g className="hm-pool" transform={`translate(10 ${ground})`}>
        <ellipse rx={34} ry={2.6} fill="#1A0E06" fillOpacity={0.85} />
        {[-26, -14, -2, 10, 22].map((x, i) => (
          <path key={x} className={`hm-lick ${i % 2 ? 'slow' : ''}`} d={`M${x - 4} 0Q${x - 5} -7 ${x - 1} -11Q${x - 1} -6 ${x + 1} -5Q${x + 2} -9 ${x + 4} -10Q${x + 5} -4 ${x + 3} 0Z`} fill="url(#hm-flame)" />
        ))}
      </g>
      {/* Coluna de fumaça do destroço, em baforadas que sobem e se deitam para a direita. */}
      <g className="hm-pillar" transform="translate(-20 -50)">
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={num((noise(i + 90) - 0.5) * 8)} r={9 + (i % 3) * 3} fill="url(#hm-smoke)" style={delay(i / 16)} />)}
      </g>
      {/* Paraquedas murcho no chão onde o piloto pousou, com as cordas ainda presas no arnês. */}
      <g className="hm-chute-down" transform="translate(-170 68)">
        <path d="M-8 0Q-6 -4 -1 -3Q2 -6 6 -3Q9 -3 10 0Z" fill="#F2ECE0" stroke={EDGE} strokeWidth={0.4} />
        <path d="M-1 -3Q1 -1 0 0M4 -4Q5 -2 4 0" fill="none" stroke="#B83226" strokeWidth={1.2} />
        <path d="M10 0L12 -3M8 -1L12 -3" stroke="#C8C2B4" strokeWidth={0.25} />
      </g>
      {/* Brasas que sobem do destroço enquanto ele queima. */}
      <g className="hm-rise">
        {[-20, -8, 4, 16, 28].map((x, i) => <circle key={x} cx={x} cy={-30} r={0.6} fill="#FFB050" style={delay(i)} />)}
      </g>
      {/* Respingos de faísca que a explosão joga pela rua. */}
      <g className="hm-embers">
        {Array.from({ length: 10 }, (_, i) => (
          <circle key={i} cx={num((noise(i + 60) - 0.5) * 40)} cy={-50} r={0.9} fill="#FFC860" style={{ ...delay(i / 10), '--dx': `${num((noise(i + 70) - 0.5) * 160)}px`, '--dy': `${num(ground + 50 - noise(i + 80) * 20)}px` } as CSSProperties} />
        ))}
      </g>
    </g>
  )
}

// Choque do machado no alvo, no fim do arco: as faíscas que espirram do ponto do golpe.
function AxeStrike() {
  return (
    <g className="hm-strike" transform="translate(-62 -12)">
      {[-150, -120, -95, -70, -40].map((a, i) => (
        <path key={a} d={`M0 0L${num(Math.cos((a * Math.PI) / 180) * 12)} ${num(Math.sin((a * Math.PI) / 180) * 12)}`} stroke="#FFE6A0" strokeWidth={0.8} strokeLinecap="round" style={delay(i / 5)} />
      ))}
      <circle r={4} fill="url(#hm-muzzle)" />
    </g>
  )
}

// Lascas de tinta e metal que voam de cada ponto atingido.
const CHIPS: Pt[] = [[-9, -6], [-6, 7], [4, -10], [8, 4], [-11, 1]]

/* ---------------------------------------------------------------- piloto e guarnição */

/**
 * Gente da guarnição, de pé, com os pés na origem e virada para a esquerda, na escala do mecha (uns 17 de altura para
 * os 170 dele). arm e fore são os ângulos do braço de cá (ombro e cotovelo, 0 = pendurado, positivo para a frente);
 * suit é a cor do macacão e helmet troca o boné do mecânico pelo capacete de voo do piloto.
 */
type Crew = { suit: string; helmet?: boolean; arm?: number; fore?: number; children?: ReactNode }
function Person({ suit, helmet, arm = 6, fore = 10, children }: Crew) {
  const dark = shadeTone(shadeTone(suit))
  return (
    <g>
      {/* Perna de lá, um passo atrás, e a de cá, com a joelheira e a bota de cano alto. */}
      <path d="M0.6 -8L2.4 -0.6" stroke={dark} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M1.4 -0.4h2.6" stroke="#14100C" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M-0.6 -8L-1.4 -0.6" stroke={suit} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M-2.6 -0.4h2.8" stroke="#14100C" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M-1.6 -2.6L-1 -0.6" stroke="#14100C" strokeWidth={2.4} />
      <rect x={-2.2} y={-5.2} width={1.6} height={1.4} rx={0.3} fill="#2A2C30" />
      {/* Tronco do macacão, com o cinto, a faixa refletiva e o bolso do peito. */}
      <path d="M-2.2 -8.4L2.2 -8.4L2.6 -14.6L-2 -14.6Z" fill={suit} stroke={EDGE} strokeWidth={0.3} />
      <path d="M-2.2 -8.8H2.3" stroke="#1A1612" strokeWidth={0.7} />
      <path d="M-2.1 -11.6H2.4" stroke="#E8E8C8" strokeWidth={0.5} strokeOpacity={0.8} />
      <rect x={-1.6} y={-14} width={1.4} height={1.2} fill={dark} />
      {children}
      {/* Braço de cá, girado no ombro e no cotovelo. */}
      <g transform={`translate(-0.6 -13.8) rotate(${arm})`}>
        <path d="M0 0V3.2" stroke={suit} strokeWidth={1.5} strokeLinecap="round" />
        <g transform={`translate(0 3.2) rotate(${fore})`}>
          <path d="M0 0V2.8" stroke={suit} strokeWidth={1.3} strokeLinecap="round" />
          <circle cy={3.2} r={0.7} fill="#2A2420" />
        </g>
      </g>
      {/* Cabeça: o rosto de perfil e o capacete de voo (viseira e tubo) ou o boné de pala. */}
      <circle cx={-0.2} cy={-16.2} r={1.5} fill="#D8A882" />
      {helmet ? (
        <g>
          <path d="M-1.8 -16.4C-2 -18.6 1.6 -19 1.8 -16.6L1.6 -15L-0.4 -15.2L-0.4 -16.6Z" fill="#E8E8EC" stroke={EDGE} strokeWidth={0.3} />
          <path d="M-1.9 -17L-0.2 -17.2L-0.4 -15.6L-1.8 -15.8Z" fill="#2A3A5A" />
          <path d="M1.4 -15.4Q2.4 -13.6 1.2 -12.6" fill="none" stroke="#3A3C42" strokeWidth={0.5} />
          <path d="M-0.6 -18.4L1.4 -18" stroke="#B83226" strokeWidth={0.5} />
        </g>
      ) : (
        <g>
          <path d="M-1.6 -16.8C-1.4 -18.4 1.6 -18.4 1.6 -16.8Z" fill={dark} stroke={EDGE} strokeWidth={0.3} />
          <path d="M-1.6 -16.8L-3.2 -16.6" stroke={dark} strokeWidth={0.6} strokeLinecap="round" />
        </g>
      )}
      <circle cx={-1.2} cy={-16.4} r={0.25} fill="#2A1A10" />
    </g>
  )
}

// Paraquedas aberto: a cúpula de gomos brancos e vermelhos, as linhas e os tirantes até os ombros do piloto.
function Canopy() {
  const gores = [-12, -6, 0, 6, 12]
  return (
    <g>
      <path d="M-14 -26Q0 -40 14 -26Q7 -28 0 -27Q-7 -28 -14 -26Z" fill="#F2ECE0" stroke={EDGE} strokeWidth={0.5} />
      {gores.slice(0, -1).map((x, i) => i % 2 === 0 && (
        <path key={x} d={`M${x - 2} ${-27.4 + Math.abs(x) * 0.05}Q${x / 2 + 1} ${-36 + Math.abs(x) * 0.2} ${x / 4 + 1} -38.6L${x / 4 + 2.4} -38.4Q${(x + 6) / 2 + 1} ${-36 + Math.abs(x + 6) * 0.2} ${x + 4} ${-27.4 + Math.abs(x + 6) * 0.05}Z`} fill="#B83226" fillOpacity={0.9} />
      ))}
      {gores.map((x) => <path key={x} d={`M${x} ${-27 - (x === 0 ? 1 : 0)}Q${x / 2} -35 0 -38.8`} fill="none" stroke={EDGE} strokeWidth={0.25} strokeOpacity={0.6} />)}
      {/* Respiro do topo, por onde o ar escapa para a cúpula não balançar. */}
      <ellipse cx={0} cy={-37.6} rx={1.4} ry={0.5} fill="#2A2C30" />
      <path d="M-14 -26L-1.6 -13.6M14 -26L1.6 -13.6M-7 -27.6L-1 -13.6M7 -27.6L1 -13.6M0 -27L0 -14" stroke="#C8C2B4" strokeWidth={0.25} />
      <path d="M-1.6 -13.6L-1 -12.4M1.6 -13.6L1 -12.4" stroke="#3A3226" strokeWidth={0.5} />
    </g>
  )
}

/**
 * Assento ejetável do piloto: a concha com o encosto e o apoio de cabeça, o foguete embaixo com o bocal aceso e as
 * alças amarelas de puxar. Sobe com ele até o paraquedas abrir, solta e cai girando na rua.
 */
// Sinal verde de resgate que o piloto dispara do chão, já fora do paraquedas: o rastro, a bola e o clarão no alto.
const RescueFlare = () => (
  <g transform="translate(-156 56)">
    <path className="hm-rescue-trail" d="M0 0Q4 -50 16 -110" fill="none" stroke="#C8D8C0" strokeWidth={1} strokeOpacity={0.5} />
    <g className="hm-rescue">
      <circle r={6} fill="#7AE07A" fillOpacity={0.25} />
      <circle r={1.8} fill="#C8FFC8" />
    </g>
  </g>
)

const Seat = ({ land }: { land: number }) => (
  <g className="hm-seat" style={{ '--land': `${land}px` } as CSSProperties}>
    <path className="hm-seat-flame" d="M-1.6 0L0 9L1.6 0Z" fill="url(#hm-jet)" />
    <rect x={-1.4} y={-3} width={2.8} height={3} fill={BRASS} stroke={EDGE} strokeWidth={0.3} />
    <path d="M-3.4 -3L3.4 -3L3 -5L-3 -5Z" fill="#5A6A4A" stroke={EDGE} strokeWidth={0.3} />
    <path d="M2 -5L3.4 -17L1.6 -17.4L0.6 -5Z" fill="#5A6A4A" stroke={EDGE} strokeWidth={0.3} />
    <rect x={1.2} y={-20} width={2.6} height={3} rx={0.6} fill="#7A2A22" stroke={EDGE} strokeWidth={0.3} />
    <path d="M1 -19.6Q-0.6 -21 0.2 -22.4M3.6 -19.6Q5 -21 4.2 -22.4" fill="none" stroke="#E8C83A" strokeWidth={0.5} />
    <path d="M-2.4 -5.2L-2.6 -3.4" stroke="#E8C83A" strokeWidth={0.6} />
    {/* Paraquedas de freio do assento: abre no topo da subida e o segura na descida, de cordas esticadas. */}
    <g className="hm-drogue">
      <path d="M2.4 -20L-1 -30M2.4 -20L6 -30" stroke="#C8C2B4" strokeWidth={0.2} />
      <path d="M-2 -30Q2.4 -36 7 -30Z" fill="#E8682A" stroke={EDGE} strokeWidth={0.3} />
      <path d="M0.6 -30Q2.4 -34 4.2 -30" fill="none" stroke="#F2ECE0" strokeWidth={0.5} />
    </g>
  </g>
)

// Piloto ejetado: de capacete de voo e arnês, preso ao paraquedas, que murcha quando ele pousa.
function Pilot() {
  return (
    <g className="hm-pilot" style={{ translate: '-36px -16px' }}>
      <g className="hm-chute"><Canopy /></g>
      <g className="hm-pilot-body">
        <Person suit="#7A2A22" helmet arm={-150} fore={20}>
          <path d="M-2 -14.4L2.2 -9M2.4 -14.4L-1.8 -9" stroke="#2A2C30" strokeWidth={0.4} />
          {/* Pistola de sinalização no coldre da coxa. */}
          <rect x={1.6} y={-8.6} width={1.2} height={2.2} fill="#2A2420" />
        </Person>
      </g>
    </g>
  )
}

/**
 * Turma de manutenção da isca: com o mecha estacionado, o piloto espera ao pé da escada com o capacete na mão e o
 * mecânico abastece a mochila pela mangueira do carrinho; há cones, o cavalete de 整備中 (em manutenção) e a
 * lanterna de obra acesa. Quando ele acorda, a turma foge e os cones ficam tombados.
 */
function Crew({ ground, sealed, waking }: { ground: number; sealed: boolean; waking: boolean }) {
  return (
    <g>
      {/* Cones de trânsito em volta dos pés; acordado, ele os chuta para os lados. */}
      {[[-76, 0], [84, 1], [124, 2]].map(([x, i]) => (
        <g key={i} transform={`translate(${x} ${ground}) ${sealed ? '' : `rotate(${i % 2 ? 84 : -84} 0 -1)`}`}>
          <path d="M-2.4 0L-0.8 -6L0.8 -6L2.4 0Z" fill="#E8682A" stroke={EDGE} strokeWidth={0.3} />
          <path d="M-1.6 -2.6H1.6M-1.1 -4.4H1.1" stroke="#F2F2EC" strokeWidth={0.7} />
          <rect x={-3} y={-0.6} width={6} height={0.8} fill="#2A2C30" />
        </g>
      ))}
      {/* Palete do canteiro, ao lado do chá: o tambor reserva amarrado com corda e os sacos de areia empilhados. */}
      {(sealed || waking) && (
        <g transform={`translate(204 ${ground})`}>
          <rect x={-9} y={-1.4} width={18} height={1.4} fill="#8A6A3A" stroke={EDGE} strokeWidth={0.2} />
          <path d="M-7 -1.4V0M0 -1.4V0M7 -1.4V0" stroke="#5A4020" strokeWidth={0.6} />
          <circle cx={-3} cy={-7.4} r={6} fill="#2E3644" stroke={EDGE} strokeWidth={0.4} />
          <circle cx={-3} cy={-7.4} r={4} fill="none" stroke="#5A626C" strokeWidth={0.6} />
          <text x={-3} y={-6.4} fontSize={2.6} fill="#E8E0C8" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>予備</text>
          <path d="M-9 -9L3 -5M-9 -5L3 -9" stroke="#C8B48A" strokeWidth={0.5} />
          {[[5, -2.6], [8, -2.6], [6.5, -5.2]].map(([x, y]) => <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={1.8} ry={1.3} fill="#B8A88A" stroke="#6A5A3A" strokeWidth={0.2} />)}
        </g>
      )}
      {sealed && (
        <g>
          {/* Cavalete de aviso: 整備中, em manutenção. */}
          <g transform={`translate(136 ${ground})`}>
            <path d="M-5 0L-3.4 -9M5 0L3.4 -9" stroke="#C8C2B4" strokeWidth={0.6} />
            <rect x={-5} y={-11.4} width={10} height={5} fill="#F2E8C8" stroke="#C83A2A" strokeWidth={0.5} />
            <text x={0} y={-7.6} fontSize={3} fill="#C83A2A" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>整備中</text>
            <path d="M-4.6 -5.6L4.6 -5.6" stroke="#2A2C30" strokeWidth={0.8} strokeDasharray="1.2 1.2" />
          </g>
          {/* Lanterna de obra no tripé, com a luz caindo sobre o pé do mecha. */}
          <g transform={`translate(-104 ${ground})`}>
            <path d="M0 0L-2 -0.2M0 0L2 -0.2M0 0V-12" stroke="#3A3C42" strokeWidth={0.6} />
            <rect x={-2} y={-14.6} width={4} height={2.8} rx={0.5} fill="#2A2C30" />
            <rect x={-1.6} y={-14.2} width={1.4} height={2} fill="#FFF4C8" />
            <path className="hm-worklight" d="M1.6 -13.2L30 0L-4 0Z" fill="url(#hm-beam)" />
          </g>
          {/* Piloto de folga ao pé da escada, de capacete na mão, bebendo do cantil. */}
          <g transform={`translate(-86 ${ground})`}>
            <Person suit="#7A2A22" arm={150} fore={40}>
              <path d="M-2 -14.4L2.2 -9M2.4 -14.4L-1.8 -9" stroke="#2A2C30" strokeWidth={0.4} />
            </Person>
            <g transform="translate(2.6 -9)">
              <circle r={1.6} fill="#E8E8EC" stroke={EDGE} strokeWidth={0.3} />
              <path d="M-1.6 0.2L0 0.4" stroke="#2A3A5A" strokeWidth={0.8} />
            </g>
            <rect x={-2.6} y={-18.4} width={1} height={2} rx={0.3} fill="#5A6A4A" transform="rotate(-40 -2 -17)" />
          </g>
          {/* Carrinho de abastecimento: o tanque, o carretel da mangueira e as rodas, com a mangueira até a mochila. */}
          <g transform={`translate(98 ${ground})`}>
            <circle cx={-6} cy={-1.6} r={1.6} fill="#1A1C20" />
            <circle cx={6} cy={-1.6} r={1.6} fill="#1A1C20" />
            <rect x={-9} y={-9} width={18} height={6.4} rx={1} fill="#C8A23A" stroke={EDGE} strokeWidth={0.4} />
            <path d="M-8 -7H8" stroke="#E8C85A" strokeWidth={0.5} />
            <text x={0} y={-4.4} fontSize={2.6} fill="#2A2C30" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>燃料</text>
            <circle cx={6} cy={-11.6} r={2.6} fill="#2A2C30" stroke={EDGE} strokeWidth={0.3} />
            <circle cx={6} cy={-11.6} r={1.6} fill="none" stroke="#14171C" strokeWidth={0.9} />
            <path d="M-9 -6L-13 -9" stroke="#3A3C42" strokeWidth={0.7} strokeLinecap="round" />
          </g>
          <path d={`M104 ${ground - 11.6}C112 ${ground - 40} 70 ${ground - 60} 40 -70`} fill="none" stroke="#14171C" strokeWidth={1.4} />
          <path d={`M104 ${ground - 11.6}C112 ${ground - 40} 70 ${ground - 60} 40 -70`} fill="none" stroke="#3A3C42" strokeWidth={0.5} strokeDasharray="1.4 1.2" />
          {/* Mecânico de boné, de mão na válvula do carrinho. */}
          <g transform={`translate(112 ${ground})`}>
            <Person suit="#3A5A7A" arm={60} fore={40}>
              <rect x={-2.6} y={-11} width={1.2} height={1.8} fill="#C8C2B4" />
            </Person>
          </g>
          {/* Caixa de ferramentas aberta no chão, com as chaves à mostra. */}
          <g transform={`translate(-96 ${ground})`}>
            <rect x={-4} y={-3} width={8} height={3} fill="#B83226" stroke={EDGE} strokeWidth={0.3} />
            <path d="M-4 -3L-3 -5L3 -5L4 -3" fill="#8A2018" stroke={EDGE} strokeWidth={0.3} />
            <path d="M-2.4 -3.4L-1 -5.6M0 -3.4L1.6 -5.4" stroke="#C8D0D8" strokeWidth={0.5} />
          </g>
          {/* Gerador de terra, 電源 (energia): o carrinho com o motor, o escapamento e o cabo grosso até a mochila. */}
          <g transform={`translate(160 ${ground})`}>
            <circle cx={-5} cy={-1.6} r={1.6} fill="#1A1C20" />
            <circle cx={5} cy={-1.6} r={1.6} fill="#1A1C20" />
            <rect x={-8} y={-11} width={16} height={8.4} rx={1} fill="#4A6A4A" stroke={EDGE} strokeWidth={0.4} />
            <path d="M-6 -9H6M-6 -7.6H6M-6 -6.2H6" stroke="#2A3A2A" strokeWidth={0.5} />
            <rect x={-3} y={-5.6} width={6} height={2.4} fill="#E8E0C8" />
            <text x={0} y={-3.8} fontSize={2} fill="#2A2C30" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>電源</text>
            <path d="M5 -11V-15" stroke="#2A2C30" strokeWidth={1} />
            <circle className="hm-exhaust" cx={5} cy={-16} r={1.6} fill="url(#hm-dust)" />
            <circle cx={-5} cy={-12} r={0.6} fill="#7AE07A" className="hm-blink" />
          </g>
          <path d={`M152 ${ground - 6}C140 ${ground - 2} 120 ${ground} 90 ${ground}C60 ${ground} 50 -20 42 -30`} fill="none" stroke="#14171C" strokeWidth={1.2} />
          <rect x={40} y={-32} width={3} height={4} rx={0.6} fill="#E8C83A" stroke={EDGE} strokeWidth={0.3} />
          {/* Encarregado de capacete branco, conferindo a ficha de inspeção 点検表 na prancheta. */}
          <g transform={`translate(-122 ${ground})`}>
            <Person suit="#5A5A4A" arm={70} fore={-60}>
              <path d="M-1.8 -17.2C-1.6 -19 1.8 -19 1.8 -17.2Z" fill="#F2F2EC" stroke={EDGE} strokeWidth={0.3} />
            </Person>
            <g transform="translate(-4 -12) rotate(-14)">
              <rect x={-1.8} y={-2.6} width={3.6} height={4.8} fill="#8A6A3A" stroke={EDGE} strokeWidth={0.3} />
              <rect x={-1.4} y={-2} width={2.8} height={3.8} fill="#F2ECE0" />
              <path d="M-1 -1H1M-1 0H1M-1 1H0.6" stroke="#5A5A5A" strokeWidth={0.25} />
            </g>
          </g>
          {/* Chá do turno da noite, ao lado do gerador: a chaleira no fogareiro de barro, com o vapor, e as duas xícaras. */}
          <g transform={`translate(176 ${ground})`}>
            <Shichirin />
            <g transform="translate(0 -6)">
              <path d="M-3.4 0Q-3.6 -4 0 -4.2Q3.6 -4 3.4 0Z" fill="#6A5A48" stroke={EDGE} strokeWidth={0.3} />
              <path d="M-2.4 -4.4Q0 -7 2.4 -4.4" fill="none" stroke="#5A5E66" strokeWidth={0.4} />
              <path d="M3.2 -1.4L5.6 -3.2" stroke="#6A5A48" strokeWidth={0.8} />
              <circle className="hm-kettle" cx={5.8} cy={-4} r={1.2} fill="url(#hm-dust)" />
            </g>
            {[8, 10.6].map((x) => <path key={x} d={`M${x - 0.9} 0L${x - 1.1} -1.8H${x + 1.1}L${x + 0.9} 0Z`} fill="#A89A7A" stroke={EDGE} strokeWidth={0.2} />)}
          </g>
          {/* Calço da roda do pé, por segurança, encostado na sola. */}
          <path d={`M-74 ${ground}L-68 ${ground}L-70 ${ground - 3}Z`} fill="#E8C83A" stroke={EDGE} strokeWidth={0.3} />
        </g>
      )}
      {/* Ao acordar, a guarnição larga tudo e corre: o mecânico para a direita, o soldador desce para a esquerda, e
          ficam no chão o boné, a chave inglesa e a caixa de ferramentas virada. */}
      {waking && (
        <g>
          <g transform={`translate(112 ${ground})`}>
            <g className="hm-flee" style={{ '--run': '70px' } as CSSProperties}>
              <g className="hm-run" transform="scale(-1 1)"><Person suit="#3A5A7A" arm={-50} fore={-70} /></g>
            </g>
          </g>
          <g transform={`translate(-90 ${ground})`}>
            <g className="hm-flee" style={{ '--run': '-60px' } as CSSProperties}>
              <g className="hm-run"><Person suit="#3A5A7A" arm={-40} fore={-60} /></g>
            </g>
          </g>
          <g transform={`translate(-96 ${ground})`}>
            <g transform="rotate(170 0 -1.5)">
              <rect x={-4} y={-3} width={8} height={3} fill="#B83226" stroke={EDGE} strokeWidth={0.3} />
            </g>
            <path d="M5 -0.6l4 -0.4M9 -1l1 -0.6M9 -1l1 0.6" stroke="#C8D0D8" strokeWidth={0.6} />
            <path d="M-8 -0.4l-2.4 -0.2M-12 -0.6l1.4 0.4" stroke="#C8D0D8" strokeWidth={0.5} />
          </g>
          <path d={`M124 ${ground - 0.6}q1.6 -2 3.2 0Z`} fill="#2A3A5A" />
          {/* O cavalete de 整備中 tombado de cara no asfalto, com as pernas para cima. */}
          <g transform={`translate(136 ${ground}) rotate(84 0 -1)`}>
            <path d="M-5 0L-3.4 -9M5 0L3.4 -9" stroke="#C8C2B4" strokeWidth={0.6} />
            <rect x={-5} y={-11.4} width={10} height={5} fill="#F2E8C8" stroke="#C83A2A" strokeWidth={0.5} />
          </g>
          {/* A chaleira chutada de lado, o chá escorrendo e as xícaras rolando. */}
          <g transform={`translate(176 ${ground})`}>
            <Shichirin />
            <ellipse className="hm-spill" cx={-6} cy={0.2} rx={5} ry={0.6} fill="#8A6A3A" fillOpacity={0.6} />
            <path d="M-12 0Q-12.2 -4 -8.6 -4.2Q-5 -4 -5.2 0Z" fill="#6A5A48" stroke={EDGE} strokeWidth={0.3} transform="rotate(-80 -8.6 -2)" />
            <path d="M12 -0.2L10.6 -1.6L12.4 -2.6Z" fill="#A89A7A" stroke={EDGE} strokeWidth={0.2} />
          </g>
        </g>
      )}
    </g>
  )
}

/**
 * Andaime de bambu (ashiba) armado atrás do mecha estacionado: varas amarradas com corda preta de palmeira, as
 * tábuas e um mecânico soldando a mochila, com o maçarico azul e as faíscas. Acordado, ele derruba o andaime, que
 * fica espalhado na rua.
 */
const POLES = [44, 72]
const LEDGERS = [24, -14, -52]
// Shichirin: o fogareiro de barro com a grade e o carvão aceso por dentro.
const Shichirin = () => (
  <g>
    <path d="M-3 0L-3.4 -5H3.4L3 0Z" fill="#B88A5A" stroke={EDGE} strokeWidth={0.3} />
    <rect x={-1.4} y={-3} width={2.8} height={1.6} fill="#1A0A04" />
    <rect className="hm-glow" x={-1} y={-2.6} width={2} height={0.8} fill="#FF6A2A" />
    <path d="M-3.6 -5.4H3.6" stroke="#3A3C42" strokeWidth={0.5} />
  </g>
)

// Varas, travessas e tábuas do andaime em pé, no lugar em que encosta na mochila (dentro do translate(-12 0)).
const Frame = ({ ground }: { ground: number }) => (
  <>
    {POLES.map((x) => (
      <g key={x}>
        <path d={`M${x} ${ground}L${x + 1} -96`} stroke="#8A9A4A" strokeWidth={2.2} strokeLinecap="round" />
        {/* Nós do bambu, a cada gomo da vara. */}
        <path d={Array.from({ length: 9 }, (_, i) => `M${num(x - 1.1 + i * 0.12)} ${num(ground - 8 - i * 18)}h2.2`).join('')} stroke="#5A6A2A" strokeWidth={0.6} />
        <path d={`M${x - 0.5} ${ground}L${x + 0.5} -96`} stroke="#C8D88A" strokeWidth={0.4} strokeOpacity={0.6} />
      </g>
    ))}
    {LEDGERS.map((y) => (
      <g key={y}>
        <path d={`M38 ${y}L80 ${y - 1}`} stroke="#8A9A4A" strokeWidth={1.8} strokeLinecap="round" />
        {/* Amarras de shuro-nawa, a corda preta de fibra de palmeira, em cruz em cada encontro. */}
        {POLES.map((x) => <path key={x} d={`M${x - 1.6} ${y - 1.6}l3.2 3.2M${x + 1.6} ${y - 1.6}l-3.2 3.2`} stroke="#14100C" strokeWidth={0.8} />)}
      </g>
    ))}
    {/* Travessas em X, que seguram o andaime contra o vento do giro. */}
    <path d={`M44 ${ground}L73 -14M44 -14L73 ${ground}`} stroke="#7A8A3A" strokeWidth={1.2} />
    {[-14, -52].map((y) => <P key={y} d={`M36 ${y - 2.4}L82 ${y - 3.4}L82 ${y - 1}L36 ${y}Z`} fill="#8A6A3A" sw={0.4} />)}
  </>
)

function Scaffold({ ground, sealed, waking }: { ground: number; sealed: boolean; waking: boolean }) {
  if (!sealed) {
    return (
      <g>
        {/* No tranco do despertar, o andaime balança, tomba para trás em volta do pé da vara de lá e se desmancha na rua. */}
        {waking && (
          <g transform="translate(-12 0)">
            <g className="hm-topple" style={{ transformOrigin: `72px ${ground}px` }}><Frame ground={ground} /></g>
          </g>
        )}
        {/* Varas caídas, cruzadas no chão, e as tábuas soltas; ao cair, entram sob o pó do baque. */}
        <g className={waking ? 'hm-pile' : undefined}>
          <path d={`M58 ${ground - 1}L204 ${ground - 5}M64 ${ground}L192 ${ground - 2}M140 ${ground - 1}L170 ${ground - 12}`} stroke="#8A9A4A" strokeWidth={2} strokeLinecap="round" />
          <path d={`M58 ${ground - 1}L204 ${ground - 5}M64 ${ground}L192 ${ground - 2}`} stroke="#B8C87A" strokeWidth={0.5} strokeDasharray="0.6 14" />
          <P d={`M96 ${ground - 2}L128 ${ground - 4}L128 ${ground - 2}L96 ${ground}Z`} fill="#8A6A3A" sw={0.4} />
          <P d={`M150 ${ground - 1}L178 ${ground - 3}L178 ${ground - 1}L150 ${ground + 1}Z`} fill="#7A5A2A" sw={0.4} />
          <circle cx={152} cy={ground - 6} r={1.2} fill="#1A1612" />
        </g>
        {waking && [70, 100, 130, 160, 190].map((x, i) => <circle key={x} className="hm-pile-dust" cx={x} cy={ground - 4} r={6} fill="url(#hm-dust)" style={delay(i)} />)}
      </g>
    )
  }
  // Encostado na mochila: o maçarico do mecânico de cima toca a chapa do radiador.
  return (
    <g transform="translate(-12 0)">
      <Frame ground={ground} />
      {/* Mecânico de máscara de solda, ajoelhado na tábua de cima, com o maçarico na mochila. */}
      <g transform="translate(52 -54) scale(0.9)">
        <Person suit="#3A5A7A" arm={110} fore={30}>
          <rect x={-2.4} y={-18} width={3} height={2.6} rx={0.4} fill="#1A1C20" />
          <rect x={-2.2} y={-17.2} width={1.4} height={0.8} fill="#4A8A4A" />
        </Person>
      </g>
      <g className="hm-weld" transform="translate(42 -70)">
        <circle r={3} fill="#9AD8FF" fillOpacity={0.5} />
        <circle r={1} fill="#FFFFFF" />
        {[200, 230, 260, 290, 320].map((a, i) => (
          <path key={a} d={`M0 0L${num(Math.cos((a * Math.PI) / 180) * 7)} ${num(Math.sin((a * Math.PI) / 180) * -7 + 4)}`} stroke="#FFE6A0" strokeWidth={0.5} strokeLinecap="round" style={delay(i / 5)} />
        ))}
      </g>
      {/* Cabo da máquina de solda, descendo pela vara até o chão. */}
      <path d={`M48 -56C56 -40 70 0 74 ${ground}`} fill="none" stroke="#14171C" strokeWidth={0.8} />
    </g>
  )
}

/**
 * Entranhas do tronco à mostra na derrota: as placas da frente voaram com as explosões e aparecem a armação, o
 * gerador rachado em brasa, os dutos e os feixes de cabo partidos.
 */
function Gut() {
  return (
    // Aberto à direita do mon, onde o braço caído não cobre.
    <g className="hm-gut" transform="translate(16 4)">
      <path d="M-24 -44C-26 -36 -25 -28 -22 -22L-8 -20L-2 -26L-4 -38L-12 -46Z" fill="#07090C" stroke="#2A0A04" strokeWidth={0.8} />
      {/* Armação: as costelas de aço e a longarina do meio. */}
      <path d="M-23 -40L-5 -38M-24 -34L-3 -32M-23.4 -28L-3 -27M-14 -45L-12 -21" stroke="#3A3D46" strokeWidth={1.2} />
      {/* Gerador: o cilindro de núcleo rachado, com o brilho de dentro pulsando. */}
      <rect x={-19} y={-37} width={9} height={12} rx={2} fill="#2A2C32" stroke={EDGE} strokeWidth={0.5} />
      <path d="M-16 -37L-15 -32L-17 -28L-15 -25" fill="none" stroke="#FF8A2A" strokeWidth={0.8} className="hm-ember" />
      <ellipse className="hm-core" cx={-14.5} cy={-31} rx={6} ry={7} fill="url(#hm-boom)" fillOpacity={0.6} />
      {/* Dutos de refrigerante e os cabos partidos que pendem para fora, um ainda faiscando. */}
      <path d="M-8 -40C-6 -34 -9 -30 -6 -24M-6 -42C-3 -36 -6 -30 -3 -26" fill="none" stroke="#14171C" strokeWidth={1.4} />
      <path d="M-22 -24C-26 -20 -27 -16 -25 -12M-20 -23C-21 -18 -19 -15 -21 -11" fill="none" stroke="#7A2A22" strokeWidth={0.9} />
      <path d="M-25 -12l-0.6 1.4M-21 -11l0.4 1.4" stroke="#E8A050" strokeWidth={0.8} strokeLinecap="round" />
      <Zap at={[-24, -12]} len={5} deg={110} />
      {/* Bordas das placas arrancadas, entortadas para fora. */}
      <path d="M-24 -44L-28 -47L-26 -42M-2 -26L2 -24L-1 -22M-8 -20L-9 -16L-6 -18" fill="none" stroke="#8494AC" strokeWidth={0.8} />
    </g>
  )
}

/**
 * Faísca de impacto no lugar da peça que acabou de ser atingida, em coordenadas do quadril (pose em pé): cabeça,
 * ombro, escudo, perna e mochila. As do peito ficam nas faíscas do tronco.
 */
const IMPACTS: Partial<Record<keyof typeof DMG, Pt>> = {
  brim: [-24, -104],
  visor: [-20, -92],
  sode: [-18, -70],
  forearm: [-36, -34],
  shield: [18, -54],
  thigh: [-14, 22],
  banner: [34, -124],
  fire: [30, -70],
  hose: [-20, -72],
}
const Impact = ({ at: [x, y] }: { at: Pt }) => (
  <g className="hm-impact" style={{ translate: `${x}px ${y}px` }}>
    {[10, 60, 130, 200, 250, 320].map((a) => <path key={a} d={`M0 0L${num(Math.cos((a * Math.PI) / 180) * 9)} ${num(Math.sin((a * Math.PI) / 180) * 9)}`} stroke="#FFE6A0" strokeWidth={0.9} strokeLinecap="round" />)}
    <circle r={3} fill="#FFF6D0" />
    <circle r={6} fill="url(#hm-muzzle)" />
    {SHARDS.map(([x, y], i) => <path key={i} className="hm-shard" d="M0 -1L1.4 0L0.4 1.2L-1 0.4Z" fill={NEAR.armor} stroke={EDGE} strokeWidth={0.2} style={{ '--to': `${x}px ${y}px` } as CSSProperties} />)}
  </g>
)
const SHARDS: Pt[] = [[14, -10], [10, 8], [18, 2], [6, -16]]

// Granada de fumaça que os tubos do braço lançam quando ele apanha de joelho: voa, cai na rua e abre a cortina cinza.
function SmokeScreen({ ground }: { ground: number }) {
  return (
    <g className="hm-screen">
      <circle className="hm-grenade" cx={-30} cy={-40} r={1.4} fill="#2A2C30" stroke="#C83A2A" strokeWidth={0.5} />
      <g transform={`translate(-96 ${ground - 4})`}>
        <g className="hm-canister">
          <rect x={-2} y={2} width={4} height={2} rx={0.6} fill="#2A2C30" stroke="#C83A2A" strokeWidth={0.4} />
          <path d="M2 3h1.4" stroke="#5A5E66" strokeWidth={0.6} />
        </g>
        {Array.from({ length: 12 }, (_, i) => <circle key={i} className="hm-screen-puff" cx={(i - 6) * 6} cy={-(i % 3) * 5} r={8 + (i % 4) * 2} fill="url(#hm-screen)" style={delay(i)} />)}
      </g>
    </g>
  )
}

/**
 * Lançador de foguetes hōroku nas costas: três tubos empilhados num estojo de chapa, com a tampa basculante, o cabo
 * de disparo e o aviso 火気厳禁 (proibido fogo). Cada rajada do fuzil leva um foguete junto, que sai com o rastro de
 * fumaça; o estojo esvazia junto com o tambor, e nos tubos vazios sobra a fuligem.
 */
const TUBES = [-3.2, 0, 3.2]
function RocketPod({ t, w, dead }: { t: Tone; w: number; dead: boolean }) {
  const loaded = Math.max(0, 3 - Math.floor((w / DMG.rifle) * 3))
  if (w >= DMG.rifle) {
    return (
      <g transform="translate(22 -66) rotate(18)">
        <P d="M-3 5L5 5L6 9L-4 9Z" fill={t.frame} sw={0.5} />
        <path d="M-2 5V3M4 5V3" stroke={t.metal} strokeWidth={0.8} />
      </g>
    )
  }
  return (
    <g transform="translate(22 -66) rotate(18)">
      {/* Suporte do estojo, aparafusado no alto da mochila. */}
      <P d="M-3 5L5 5L6 9L-4 9Z" fill={t.frame} sw={0.5} />
      <Bolts at={[[-2, 7.4], [4, 7.4]]} fill={t.metal} r={0.6} />
      <P d="M-8 -5L8 -5L9 5L-8 5Z" fill={t.dark} />
      <path d="M-7.4 -4.4H8.2" stroke={t.light} strokeWidth={0.5} strokeOpacity={0.5} />
      {TUBES.map((y, i) => (
        <g key={y}>
          <path d={`M-8 ${y}H8`} stroke="#05070A" strokeWidth={0.4} strokeOpacity={0.4} />
          <ellipse cx={-8} cy={y} rx={0.8} ry={1.3} fill="#05070A" stroke={EDGE} strokeWidth={0.3} />
          {i < loaded ? <path d={`M-8 ${y - 0.9}L-10 ${y}L-8 ${y + 0.9}Z`} fill="#C83A2A" /> : <ellipse cx={-9} cy={y} rx={1.6} ry={1} fill="url(#hm-scorch)" />}
        </g>
      ))}
      {/* Tampa basculante de trás, com a dobradiça, e o aviso de fogo em estêncil. */}
      <P d="M8 -5.4L10 -5L10 5.4L8.6 5.4Z" fill={t.armor} sw={0.5} />
      <circle cx={9} cy={-5} r={0.6} fill={t.metal} />
      <text x={0.6} y={-1.2} fontSize={2.2} fill="#E8C83A" fillOpacity={0.85} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">火気厳禁</text>
      {/* Cabo de disparo, do estojo até o colar, por onde a cabine manda a faísca. */}
      <path d="M-2 5C-6 9 -10 8 -14 12" fill="none" stroke="#14171C" strokeWidth={0.7} />
      {w >= DMG.fire && <ellipse cx={2} cy={0} rx={6} ry={4} fill="url(#hm-scorch)" />}
      {!dead && loaded > 0 && (
        <g className="hm-salvo">
          <path className="hm-trail" d="M-10 0L-130 0" stroke="#B8B4AC" strokeWidth={2.4} strokeOpacity={0.5} strokeLinecap="round" />
          <g className="hm-rocket">
            <path d="M-6 -0.9L-10 0L-6 0.9Z" fill="#C83A2A" />
            <rect x={-6} y={-0.9} width={6} height={1.8} fill="#5A626C" />
            <path d="M-1 -0.9L1 -2L1 2L-1 0.9Z" fill="#3A3D46" />
            <path d="M0 0L5 -1.4L5 1.4Z" fill="url(#hm-flame)" />
          </g>
        </g>
      )}
    </g>
  )
}

/**
 * Gancho do guindaste da doca, que segura a mochila enquanto ela é soldada: o moitão de polias, a corrente que sobe
 * para fora da tela e as duas lingas de cabo até os olhais. O moitão gira ao contrário do tronco para a corrente ficar
 * a prumo.
 */
function Crane({ lean }: { lean: number }) {
  return (
    <g>
      {/* Olhais de içamento, soldados no alto da mochila. */}
      {[16, 26].map((x) => <circle key={x} cx={x} cy={-61} r={1.3} fill="none" stroke={NEAR.metal} strokeWidth={0.7} />)}
      <J at={[21, -61]} deg={-lean}>
        <path d="M-5 0L0 -16M5 0L0 -16" stroke="#2A2C30" strokeWidth={0.7} />
        {/* Gancho com a trava de segurança e o giro em cima. */}
        <path d="M0 -16C3 -16 3 -20 0 -21C-2 -21 -2.6 -19 -1.6 -18" fill="none" stroke="#C8A02A" strokeWidth={1.2} />
        <path d="M-1.6 -18L0.4 -19.6" stroke="#1A1C20" strokeWidth={0.4} />
        <rect x={-0.8} y={-24} width={1.6} height={3} fill="#3A3D46" />
        {/* Moitão: a caixa das polias, pintada de amarelo e preto, com o peso de trava. */}
        <P d="M-4 -34L4 -34L4.6 -24L-4.6 -24Z" fill="#D8A82A" sw={0.6} />
        <path d="M-3.6 -33L3.8 -25M-1 -34L4.4 -28M-4.4 -30L0.6 -24" stroke="#14171C" strokeWidth={1} />
        <circle cx={0} cy={-31} r={2.2} fill="#3A3D46" stroke={EDGE} strokeWidth={0.4} />
        <circle cx={0} cy={-31} r={0.6} fill="#8A929E" />
        <text x={0} y={-25} fontSize={1.8} fill="#14171C" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">10t</text>
        {/* Corrente: os elos alternados, um de frente e outro de lado, subindo para fora da tela. */}
        <path d="M0 -34V-320" stroke="#5A5E66" strokeWidth={1.6} strokeDasharray="2.2 1" />
        <path d="M0 -34V-320" stroke="#2A2C30" strokeWidth={0.5} strokeDasharray="1 2.2" />
      </J>
    </g>
  )
}

/**
 * Reflexos na rua molhada, um palmo à frente dos pés: o holofote do peito, as lâmpadas da mochila e, na derrota, o
 * fogo, esticados em listras como na água parada.
 */
function Puddle({ ground, on, dead }: { ground: number; on: boolean; dead: boolean }) {
  return (
    <g className="hm-puddle">
      <ellipse cx={-40} cy={ground + 2} rx={30} ry={2.2} fill="#0A1018" fillOpacity={0.5} />
      {on && <path d="M-46 1.6h14M-44 3.4h9M-42 5h5" transform={`translate(0 ${ground})`} stroke="#FFF4D0" strokeWidth={0.8} strokeOpacity={0.3} />}
      {on && <path d="M22 2h4M23 3.6h2" transform={`translate(0 ${ground})`} stroke="#4AE07A" strokeWidth={0.6} strokeOpacity={0.4} />}
      {dead && <path className="hm-ember" d="M-30 2h40M-24 3.6h28M-16 5.2h14" transform={`translate(0 ${ground})`} stroke="#FF8A2A" strokeWidth={1} strokeOpacity={0.35} />}
    </g>
  )
}

// Pegadas das botas no asfalto mole, da direita, por onde ele veio: a sola com as travas e o esporão do calcanhar.
const PRINTS: Pt[] = [[62, 0], [104, 1], [146, 0], [188, 1]]
const Footprints = ({ ground }: { ground: number }) => (
  <g>
    {PRINTS.map(([x, dy]) => (
      <g key={x} transform={`translate(${x} ${ground + 1 + dy})`}>
        <ellipse cx={0} cy={0} rx={22} ry={1.4} fill="#08090B" fillOpacity={0.55} />
        <path d="M-18 0h2M-12 0h2M-6 0h2M0 0h2M6 0h2M12 0h2" stroke="#000000" strokeWidth={0.8} strokeOpacity={0.6} />
        <path d="M22 0l5 0.8" stroke="#08090B" strokeWidth={1} strokeOpacity={0.6} />
      </g>
    ))}
  </g>
)

/**
 * Ni-ban-ki, o mecha número dois da esquadra, patrulhando do outro lado do cilindro: de cabeça para baixo no céu,
 * miúdo na névoa, só a silhueta, o olho vermelho e a bandeira, andando devagar pela rua de lá.
 */
function Wingman({ alert }: { alert: boolean }) {
  return (
    <g className="hm-wingman" transform="translate(176 10) rotate(180) scale(0.16)">
      <g className="hm-wing-walk">
        <g fill="#2A3040" fillOpacity={0.55}>
          <path d="M-12 0L-16 -40L-6 -42L-2 0Z" />
          <path d="M4 0L2 -42L12 -40L14 0Z" />
          <path d="M-18 -40L18 -40L16 -78L-16 -78Z" />
          <path d="M-26 -76L-14 -76L-16 -48L-24 -48Z" />
          <path d="M14 -76L26 -76L24 -50L16 -50Z" />
          <path d="M-60 -60L-20 -64L-20 -60L-60 -56Z" />
          <path d="M-14 -78L14 -78L10 -90L-10 -90Z" />
          <path d="M-22 -88C-14 -96 -6 -102 0 -104C8 -100 16 -94 22 -88Z" />
          <path d="M10 -80L12 -130L14 -130L13 -80Z" />
        </g>
        <path d="M14 -128L30 -126L28 -104L14 -106Z" fill="#B83226" fillOpacity={0.5} />
        <text x={22} y={-112} fontSize={10} fill="#F2ECE0" fillOpacity={0.6} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">二</text>
        {/* Holofote do peito, varrendo a rua de lá. */}
        <path className={alert ? undefined : 'hm-wing-beam'} d={alert ? 'M-18 -70L-150 -10L-120 20Z' : 'M-18 -70L-90 10L-40 10Z'} fill="#FFF4D0" fillOpacity={alert ? 0.2 : 0.12} />
        {/* Lâmpada âmbar de alerta no ombro, acesa quando o companheiro pede socorro. */}
        {alert && <circle className="hm-blink" cx={-20} cy={-78} r={4} fill="#FFB030" />}
        <circle className="hm-wing-eye" cx={-6} cy={-84} r={3} fill="#FF2E3E" />
        <circle cx={-6} cy={-84} r={9} fill="url(#hm-eye-glow)" />
      </g>
    </g>
  )
}

/**
 * Extintor automático da mochila: quando o fogo pega, os dois bicos de 消火 (extinção) soltam o pó branco por cima do
 * radiador, em jatos que falham, e deixam a crosta de espuma escorrendo pela chapa.
 */
function Extinguisher({ w, dead }: { w: number; dead: boolean }) {
  return (
    <g>
      {[[34, -56], [38, -40]].map(([x, y]) => (
        <g key={y}>
          <rect x={x - 1} y={y - 1.4} width={2.4} height={2.8} rx={0.5} fill="#C83A2A" stroke={EDGE} strokeWidth={0.3} />
          <path d={`M${x + 1.4} ${y}h1.6`} stroke="#8A929E" strokeWidth={0.8} />
        </g>
      ))}
      <text x={36} y={-50} fontSize={1.8} fill="#F2ECE0" fillOpacity={0.8} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">消火</text>
      {w >= DMG.fire && (
        <g>
          <path d="M35 -54.6Q34 -50 36 -46Q35 -42 37 -38" fill="none" stroke="#F2F2EC" strokeWidth={1.4} strokeOpacity={0.7} strokeLinecap="round" />
          {!dead && (
            <g className="hm-foam">
              {[[[36, -56], [42, -60]], [[40, -40], [46, -38]]].map(([[x, y], [dx, dy]], k) => (
                <g key={k}>
                  {[0, 1, 2, 3].map((i) => <circle key={i} cx={x + ((dx - x) * (i + 1)) / 4} cy={y + ((dy - y) * (i + 1)) / 4} r={1.2 + i * 0.6} fill="#F2F2EC" fillOpacity={0.6} style={delay(i + k)} />)}
                </g>
              ))}
            </g>
          )}
        </g>
      )}
    </g>
  )
}

/**
 * Horagai, a trombeta de concha das tropas a pé, montada de lado na mochila: ao acordar ele sopra o chamado, e as
 * ondas do som saem em arcos pela boca da concha.
 */
function Horagai({ blow }: { blow: boolean }) {
  return (
    <g transform="translate(40 -32) rotate(-20)">
      <path d="M0 0C2 -4 7 -5 10 -2C12 0 11 4 8 5C5 6 2 4 0 0Z" fill="#E8D8C0" stroke={EDGE} strokeWidth={0.5} />
      <path d="M2 -1C4 -3 7 -3 8 -1C9 1 7 3 5 3" fill="none" stroke="#B89A78" strokeWidth={0.5} />
      <path d="M3 0.4Q6 -1 8 1" fill="none" stroke="#8A6A4A" strokeWidth={0.4} />
      {/* Bocal de latão e o tubo que vem do compressor da mochila. */}
      <rect x={-2.6} y={-0.8} width={2.8} height={1.6} fill={BRASS} stroke={EDGE} strokeWidth={0.3} />
      <path d="M-2.6 0C-5 0 -6 2 -6 4" fill="none" stroke="#14171C" strokeWidth={0.8} />
      {/* Cordão com borla de seda, como na concha de verdade. */}
      <path d="M4 4.6Q4 8 6 9" fill="none" stroke="#C83A2A" strokeWidth={0.5} />
      <path d="M6 9l-0.6 2M6 9l0.6 2M6 9l0 2.2" stroke="#C83A2A" strokeWidth={0.4} />
      {blow && (
        <g className="hm-call">
          {[0, 1, 2].map((i) => <path key={i} d="M12 -5Q16 0 12 5" fill="none" stroke="#F2ECE0" strokeWidth={0.6} strokeOpacity={0.7} style={delay(i)} />)}
        </g>
      )}
    </g>
  )
}

/**
 * Estouros secundários da derrota: o tanque da mochila e a caixa dos foguetes explodem depois da bola de fogo, e
 * os pedaços em brasa voam em arco, cada um com o rastro de fumaça.
 */
const CHUNKS = [[-60, -80, 30], [-30, -110, -40], [40, -90, 60], [80, -60, -20], [10, -120, 90]]
function Secondary() {
  return (
    <g>
      {[[26, -50, 12, 0], [22, -70, 9, 1]].map(([x, y, r, i]) => (
        <g key={i} className="hm-pop" transform={`translate(${x} ${y})`} style={delay(i)}>
          <circle r={r} fill="url(#hm-boom)" />
          <circle cx={-r / 3} cy={-r / 3} r={r / 2} fill="#FFFDE8" fillOpacity={0.6} />
        </g>
      ))}
      <g transform="translate(20 -60)">
        {CHUNKS.map(([dx, dy, rot], i) => (
          <g key={i} className="hm-chunk" style={{ ...delay(i), '--dx': `${dx}px`, '--dy': `${dy}px`, '--rot': `${rot}deg` } as CSSProperties}>
            <path d="M-2 -1.4L2 -2L2.6 1.2L-1.6 1.8Z" fill="#3A3D46" stroke="#FF9A4A" strokeWidth={0.4} />
            <circle r={1.4} fill="url(#hm-flame)" />
          </g>
        ))}
      </g>
    </g>
  )
}

/**
 * Tiros que erram o mecha e batem no asfalto: a cada golpe três esguichos de poeira e lascas em volta dos pés, e as
 * marcas de bala que vão ficando na rua conforme a luta se arrasta.
 */
const MISSES = [-58, -34, 30]
const POCKS = Array.from({ length: 14 }, (_, i): Pt => [-90 + noise(i + 300) * 160, noise(i + 320) * 2.4])
function Misses({ ground, w }: { ground: number; w: number }) {
  return (
    <g>
      {POCKS.slice(0, Math.floor(w * POCKS.length)).map(([x, dy]) => (
        <g key={x} transform={`translate(${num(x)} ${num(ground + dy)})`}>
          <ellipse rx={1.4} ry={0.5} fill="#05070A" fillOpacity={0.8} />
          <path d="M-2 0.2l-1 0.4M2 -0.2l1.2 0.2" stroke="#6A6E76" strokeWidth={0.3} />
        </g>
      ))}
      <g className="hm-misses">
        {MISSES.map((x, i) => (
          <g key={x} transform={`translate(${x} ${ground})`} style={delay(i)}>
            <path d="M0 0L-2 -7M0 0L1 -8M0 0L3 -5" stroke="#8A8478" strokeWidth={0.6} strokeLinecap="round" />
            <circle cy={-3} r={3} fill="url(#hm-dust)" />
          </g>
        ))}
      </g>
    </g>
  )
}

// Sinalizador de socorro: de joelho, ele dispara do ombro a bala vermelha que sobe, abre o paraquedinho e desce acesa.
const Flare = () => (
  <g className="hm-flare" transform="translate(-4 -70)">
    <path className="hm-flare-trail" d="M0 0Q-10 -60 -30 -120" fill="none" stroke="#B8B4AC" strokeWidth={1.4} strokeOpacity={0.4} />
    <g className="hm-flare-ball">
      <circle r={5} fill="url(#hm-muzzle)" />
      <circle r={1.6} fill="#FF4A3A" />
      <path d="M0 -1.6L-3 -6L3 -6Z" fill="#F2ECE0" fillOpacity={0.8} />
    </g>
  </g>
)

// Cinzas que descem devagar sobre a rua depois da explosão.
const ASH = Array.from({ length: 18 }, (_, i): Pt => [40 + noise(i + 500) * 400, noise(i + 520) * 80])
const Ash = () => (
  <g className="hm-ash">
    {ASH.map(([x, y], i) => <rect key={i} x={num(x)} y={num(y)} width={1} height={0.6} fill="#8A8A86" style={delay(i)} />)}
  </g>
)

/**
 * Gato malhado da rua, enrodilhado dormindo na ponta morna do pé do mecha estacionado. Quando o mecha acorda, ele
 * pula de susto, de rabo eriçado, e some para o lado do beco.
 */
const Cat = ({ awake }: { awake: boolean }) => (
  <g transform="translate(-64 49.4)">
    <g className={awake ? 'hm-cat-leap' : 'hm-cat-sleep'}>
      <path d={awake ? 'M3 -2C4 -6 6 -7 7 -5' : 'M4 0C7 -1 8 1 6 2'} fill="none" stroke="#C8882A" strokeWidth={awake ? 1.6 : 1} strokeLinecap="round" />
      {/* Bigodes, e no salto o pelo do lombo arrepiado. */}
      <path d="M-5.2 -1.8L-7 -1.4M-5.2 -1.4L-6.8 -0.6" stroke="#F2ECE0" strokeWidth={0.15} />
      {awake && <path d="M-2 -3.4l0.4 -0.8l0.4 0.7l0.4 -0.8l0.4 0.7l0.4 -0.8l0.4 0.7" fill="none" stroke="#9A5A1A" strokeWidth={0.3} />}
      <ellipse cx={0} cy={-1.6} rx={4} ry={2} fill="#D89A3A" stroke="#5A3A14" strokeWidth={0.3} />
      <path d="M-1 -3.4Q-0.6 -2 -1.4 -0.4M1.2 -3.6Q1.6 -2 1 -0.2M3 -3Q3.2 -2 2.8 -0.8" fill="none" stroke="#9A5A1A" strokeWidth={0.4} />
      <circle cx={-3.8} cy={-2.2} r={1.6} fill="#D89A3A" stroke="#5A3A14" strokeWidth={0.3} />
      <path d="M-4.8 -3.4L-5 -4.8L-4 -3.8M-3.2 -3.6L-2.6 -4.8L-2.4 -3.4" fill="#D89A3A" stroke="#5A3A14" strokeWidth={0.3} />
      {awake ? <circle cx={-4.4} cy={-2.4} r={0.35} fill="#1A1A1E" /> : <path d="M-4.8 -2.2q0.4 0.3 0.8 0" fill="none" stroke="#1A1A1E" strokeWidth={0.25} />}
    </g>
  </g>
)

// Giroflex âmbar que sobe da mochila no alerta de pane, girando: a cúpula, a lâmpada e os dois fachos que varrem o céu.
const Beacon = () => (
  <g className="hm-beacon" transform="translate(34 -62)">
    <rect x={-1.4} y={-4} width={2.8} height={4} fill="#3A3D46" stroke={EDGE} strokeWidth={0.3} />
    <path d="M-2.6 -4Q-2.6 -9 0 -9Q2.6 -9 2.6 -4Z" fill="#E8A030" fillOpacity={0.85} stroke={EDGE} strokeWidth={0.3} />
    <circle className="hm-blink" cx={0} cy={-6} r={1} fill="#FFE6A0" />
    {/* O uivo da sirene, em ondas que saem da cúpula. */}
    <g className="hm-call">
      <path d="M4 -10Q6 -6 4 -2" fill="none" stroke="#FFB030" strokeWidth={0.5} strokeOpacity={0.7} style={delay(0)} />
      <path d="M6 -12Q9 -6 6 0" fill="none" stroke="#FFB030" strokeWidth={0.5} strokeOpacity={0.7} style={delay(1)} />
    </g>
    <g className="hm-beacon-spin" transform="translate(0 -6)">
      <path d="M0 0L60 -8L60 8Z" fill="#FFB030" fillOpacity={0.18} />
      <path d="M0 0L-60 -8L-60 8Z" fill="#FFB030" fillOpacity={0.18} />
    </g>
  </g>
)

/**
 * Corvo da rua que, passada a explosão, pousa no chapéu caído do mecha, olha em volta e bica o metal; quando a fumaça
 * baixa, é o primeiro a voltar.
 */
const Crow = ({ ground }: { ground: number }) => (
  <g className="hm-crow" transform={`translate(95 ${ground - 22})`}>
    <g className="hm-crow-peck">
      <path d="M-3 0Q-4 -3 -1 -4L2 -4Q4 -3 3.6 -1L5 1L2 0Z" fill="#14161C" stroke="#05070A" strokeWidth={0.2} />
      <circle cx={-2} cy={-4.6} r={1.6} fill="#14161C" />
      <path d="M-3.6 -4.8L-5.6 -4.2L-3.4 -4Z" fill="#2A2C30" />
      <circle cx={-2.4} cy={-5} r={0.3} fill="#C8D0D8" />
      <path d="M0 -3Q2 -2.4 3 -0.6" fill="none" stroke="#3A4050" strokeWidth={0.3} />
    </g>
    <path d="M-1 0V2M0.6 0V2" stroke="#2A2C30" strokeWidth={0.3} />
    {/* O grasnado, カァ, quando ele levanta a cabeça entre uma bicada e outra. */}
    <text className="hm-caw" x={-4} y={-8} fontSize={3} fill="#E8E4DA" fontFamily="'Noto Sans JP', sans-serif">カァ</text>
  </g>
)

// Pó acumulado nos dias parado, que escorre dos ombros e da aba do chapéu quando ele se ergue.
const DUSTFALL = Array.from({ length: 14 }, (_, i): Pt => [-40 + noise(i + 600) * 70, -150 + noise(i + 620) * 60])
const DustFall = () => (
  <g className="hm-dust-fall">
    {DUSTFALL.map(([x, y], i) => <rect key={i} x={num(x)} y={num(y)} width={0.8} height={2.4} fill="#B8B0A0" fillOpacity={0.6} style={delay(i / 3)} />)}
  </g>
)

/**
 * Bandeira de 安全第一 (segurança em primeiro lugar) da obra: a cruz verde no pano branco, num bambu fincado no balde
 * de areia, como em todo canteiro; cai quando ele acorda e chuta tudo.
 */
const Anzen = ({ ground, fallen }: { ground: number; fallen: boolean }) => (
  <g transform={`translate(-140 ${ground})`}>
    <g transform={fallen ? 'rotate(-80 0 -2)' : undefined}>
      <path d="M-2 0L-2.4 -4H2.4L2 0Z" fill="#5A6A7A" stroke={EDGE} strokeWidth={0.3} />
      <path d="M0 -4V-30" stroke="#8AA05A" strokeWidth={0.8} />
      <g className={fallen ? undefined : 'hm-anzen'}>
        <rect x={0.4} y={-30} width={10} height={7} fill="#F2F2EC" stroke="#3A3C42" strokeWidth={0.2} />
        <path d="M5.4 -28.6V-24.4M3.4 -26.5H7.4" stroke="#2A8A3A" strokeWidth={1.2} />
      </g>
    </g>
  </g>
)

// Retículo da mira travada que o olho projeta sobre o alvo a cada ataque: os quatro cantos fechando e o ロックオン.
const LockOn = () => (
  <g className="hm-lock" transform="translate(-190 -40)">
    {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => (
      <path key={`${x} ${y}`} className="hm-lock-corner" d={`M${x * 10} ${y * 6}h${-x * 4}M${x * 10} ${y * 6}v${-y * 4}`} stroke="#FF3A4A" strokeWidth={0.8} style={{ '--to': `${x * 4}px ${y * 4}px` } as CSSProperties} />
    ))}
    <circle r={1} fill="none" stroke="#FF3A4A" strokeWidth={0.4} />
    <text x={0} y={-12} fontSize={3} fill="#FF3A4A" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>ロックオン</text>
    {/* Distância até o alvo em metros e a régua de elevação ao lado do retículo. */}
    <text x={0} y={11} fontSize={2.4} fill="#FF3A4A" textAnchor="middle" fontFamily="monospace">距離 0120</text>
    <path d="M14 -6V6M14 -6h1.4M14 -3h0.8M14 0h1.4M14 3h0.8M14 6h1.4" stroke="#FF3A4A" strokeWidth={0.3} />
  </g>
)

/* ---------------------------------------------------------------- destroços */

/**
 * Peças que caíram e ficam no chão, na posição de repouso (x, y, giro), cada uma a partir do estrago que a solta;
 * aparecem com a queda de .hm-drop.
 */
const DEBRIS: { from: number; at: Pt; rot: number; piece: ReactNode }[] = [
  // Lâminas de baixo da ombreira, ainda presas umas às outras pelos cordões de laca.
  {
    from: DMG.sode,
    at: [232, 207],
    rot: 10,
    piece: (
      <g>
        {SODE_LAMES.slice(3).map((d) => <P key={d} d={d} fill={NEAR.armor} sw={0.9} />)}
        <L d="M-11 14v4M-5 13.7v4M1 13.5v4M7 13.3v4M12 13v4" c={NEAR.lacquer} sw={1.2} />
        <path d="M-11 18q-1 3 0.6 4M7 17.3q1.4 2 0.4 4" fill="none" stroke={NEAR.lacquer} strokeWidth={0.7} />
      </g>
    ),
  },
  // Metade arrancada do escudo, com o grão da tábua, a cinta de ferro e os cravos.
  {
    from: DMG.shield,
    at: [206, 204],
    rot: -84,
    piece: (
      <g>
        <P d="M-16 -31L2 -33L-2 31L-15 34L-12 21L-17 9L-13 -3L-17 -15Z" fill={FAR.armor} />
        <path d="M-12 -30C-13 -10 -12 10 -11 32M-6 -32C-7 -10 -6 10 -6 31" fill="none" stroke="#1A1F28" strokeWidth={0.4} strokeOpacity={0.55} />
        <L d="M-16.6 -14L1.4 -17M-15 16L-0.6 13" c="#5E6672" sw={2} />
        {[-12, -4].map((x) => <circle key={x} cx={x} cy={-15.6} r={0.6} fill="#8A929E" stroke={EDGE} strokeWidth={0.2} />)}
        <path d="M-12 21L-17 9L-13 -3L-17 -15" fill="none" stroke="#8A7A5A" strokeWidth={0.5} />
      </g>
    ),
  },
  // Placa da coxa, com a quina acesa, os parafusos arrancados e os riscos de bala.
  {
    from: DMG.thigh,
    at: [262, 209],
    rot: 84,
    piece: (
      <g>
        <P d="M-6 -20C-8 -6 -7 8 -3 20L3 21C1 8 0 -6 1 -19Z" fill={NEAR.light} />
        <path d="M-4.6 -16C-6 -4 -5.4 8 -2 18" fill="none" stroke="#E8EEF6" strokeWidth={0.4} strokeOpacity={0.5} />
        <Bolts at={[[-3, -16], [-1, 17]]} fill={NEAR.metal} r={0.6} />
        <circle cx={-1} cy={2} r={1} fill="#05070A" />
        <path d="M-5 -6l4 1M-4 10l3.6 0.6" stroke="#C8D0DC" strokeWidth={0.4} strokeOpacity={0.7} />
      </g>
    ),
  },
  { from: DMG.brim, at: [276, 211], rot: 24, piece: <g transform="translate(22 24)"><P d={BRIM_CHIP} fill={NEAR.armor} /></g> },
  // Chapa da mochila que o fogo soltou, empenada e preta de fuligem.
  {
    from: DMG.fire,
    at: [362, 210],
    rot: 6,
    piece: (
      <g>
        <P d="M-9 -4L8 -3L10 3L-8 4Z" fill={NEAR.armor} />
        <ellipse cx={0} cy={0} rx={8} ry={3.4} fill="url(#hm-scorch)" />
        <path d="M8 -3L11 -5M10 3L12.6 4" stroke={NEAR.armor} strokeWidth={1.2} />
      </g>
    ),
  },
  {
    from: 1,
    at: [142, 211],
    rot: -3,
    piece: (
      <g>
        <path d="M-30 0L28 -1" stroke="#2A2420" strokeWidth={1.4} />
        <P d="M-24 -1L18 -2L20 2L-22 3Z" fill="#B83226" sw={0.6} />
        <ellipse cx={-14} cy={0.4} rx={3.4} ry={1.4} fill="#F2ECE0" />
        <ellipse cx={-14} cy={0.4} rx={1.6} ry={0.6} fill="#1A1A1E" />
        {/* A ponta da bandeira pega fogo com as faíscas da explosão e vai queimando devagar. */}
        <ellipse cx={14} cy={0} rx={8} ry={2.4} fill="url(#hm-scorch)" />
        <path className="hm-lick" d="M10 0Q9 -4 12 -6Q12 -3 14 -3Q15 -6 17 -6Q18 -2 16 0Z" fill="url(#hm-flame)" />
        <path className="hm-lick slow" d="M16 0Q15.4 -3 17.4 -4.6Q17.6 -2 19 -2Q20 -3.6 21 -4Q21.4 -1 20 0Z" fill="url(#hm-flame)" />
      </g>
    ),
  },
  // Placa do antebraço, ainda com as plaquinhas de laca e um retalho de malha preso na borda.
  {
    from: DMG.forearm,
    at: [348, 209],
    rot: -16,
    piece: (
      <g>
        <P d="M-9 -12C-11 -2 -10 6 -7 14L0 14L-1 -14C-5 -15 -7 -14 -9 -12Z" fill={NEAR.armor} />
        {[[-7, -8], [-7, 0], [-6, 7]].map(([x, y]) => <P key={y} d={`M${x} ${y}L${x + 4} ${y}L${x + 4} ${y + 4}L${x} ${y + 4}Z`} fill={NEAR.lacquer} sw={0.3} />)}
        <path d="M0 -10Q3 -6 1 -2" fill="none" stroke="url(#hm-kusari)" strokeWidth={2} />
      </g>
    ),
  },
  // Parafusos e porcas que saltam das chapas amassadas logo nos primeiros golpes.
  {
    from: DMG.dents,
    at: [250, 212],
    rot: 0,
    piece: (
      <g>
        {[[-6, 0], [-2, 0.4], [3, -0.2], [7, 0.3], [10, 0]].map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${i * 37})`}>
            <path d="M-1 -0.6L1 -0.6L1.2 0.6L-1.2 0.6Z" fill={i % 2 ? BRASS : NEAR.metal} stroke={EDGE} strokeWidth={0.2} />
            <circle r={0.3} fill="#05070A" />
          </g>
        ))}
      </g>
    ),
  },
  // Lasca chamuscada de chapa, com a tinta descascada e a borda escurecida.
  {
    from: DMG.scorch,
    at: [318, 211],
    rot: -12,
    piece: (
      <g>
        <P d="M-7 -1L4 -2.4L7 0L5 1.6L-6 1.4Z" fill={NEAR.armor} sw={0.5} />
        <ellipse cx={0} cy={0} rx={6} ry={1.8} fill="url(#hm-scorch)" />
        <path d="M-5 0.4L-2 -0.8M1 0.6L3 -0.6" stroke={NEAR.light} strokeWidth={0.4} strokeOpacity={0.5} />
      </g>
    ),
  },
  // Pedaço rasgado da bandeira, com a borda do olho pintado e os fios soltos.
  {
    from: DMG.banner,
    at: [330, 211],
    rot: 4,
    piece: (
      <g>
        <path d="M-8 0L-6 -3L0 -3.6L7 -2L8 0.6L-7 1Z" fill="#B83226" stroke="#5A140E" strokeWidth={0.4} />
        <path d="M-3 -2.2Q0 -3.4 3 -2" fill="none" stroke="#F2ECE0" strokeWidth={0.8} />
        <path d="M-8 0l-1.6 0.8M-7.6 -1l-1.8 -0.4M8 0.6l1.4 0.8" stroke="#B83226" strokeWidth={0.3} />
      </g>
    ),
  },
  // Lâmina da ombreira arrancada, ainda com um nó do cordão de odoshi pendurado.
  {
    from: DMG.sode,
    at: [240, 212],
    rot: -2,
    piece: (
      <g>
        <path d="M-6 0Q-3 -2 0 -1Q2 0 5 -1.4" fill="none" stroke={NEAR.lacquer} strokeWidth={0.9} />
        <circle cx={5} cy={-1.4} r={0.8} fill={NEAR.lacquer} stroke={EDGE} strokeWidth={0.2} />
      </g>
    ),
  },
  // Pedaço da mangueira de refrigeração cortada, com a braçadeira e a poça azul do líquido.
  {
    from: DMG.hose,
    at: [300, 211],
    rot: -8,
    piece: (
      <g>
        <ellipse cx={-2} cy={1.4} rx={9} ry={1.2} fill="#5AB8C8" fillOpacity={0.35} />
        <path d="M-8 0C-4 -2 2 -2 7 0" fill="none" stroke="#14171C" strokeWidth={3.2} strokeLinecap="round" />
        <path d="M-8 0C-4 -2 2 -2 7 0" fill="none" stroke="#4A525E" strokeWidth={2.2} strokeDasharray="0.8 1.1" />
        <rect x={5.4} y={-1.6} width={2.4} height={2.6} rx={0.4} fill={NEAR.metal} stroke={EDGE} strokeWidth={0.3} />
      </g>
    ),
  },
  // Cacos do vidro blindado do visor, espalhados e brilhando com a luz do holofote.
  {
    from: DMG.visor,
    at: [226, 212],
    rot: 0,
    piece: (
      <g>
        {[[-6, 0, 10], [-2, 0.4, -30], [1, -0.2, 50], [4, 0.2, 80], [8, 0, -60]].map(([x, y, r]) => (
          <path key={x} d="M-1.4 0L0 -1L1.6 -0.2L0.4 0.8Z" fill="#9AB8D8" fillOpacity={0.6} stroke="#E8F2FF" strokeWidth={0.2} transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
      </g>
    ),
  },
  // Chapa do peito arrancada pela explosão, ainda com a lâmina de laca e os rebites.
  {
    from: DMG.chest,
    at: [214, 210],
    rot: 172,
    piece: (
      <g>
        <P d="M-8 -3L8 -4L9 2L-7 3Z" fill={NEAR.armor} sw={0.6} />
        <path d="M-7 1.4L8 0.4" stroke={NEAR.lacquer} strokeWidth={1} />
        <Bolts at={[[-5, -1], [0, -1.4], [5, -1.8]]} fill={NEAR.metal} r={0.6} />
      </g>
    ),
  },
  // Retalho da malha kusari do antebraço, embolado como um pano de ferro.
  {
    from: DMG.forearm,
    at: [184, 212],
    rot: 0,
    piece: <path d="M-6 0Q-5 -3 -1 -2.4Q2 -3.6 5 -2Q7 -0.6 6 1L-5 1.2Z" fill="url(#hm-kusari)" stroke="#2A2C30" strokeWidth={0.4} />,
  },
  // Ponta da antena de lâmina, partida quando o fogo pegou na cabeça.
  {
    from: DMG.fire,
    at: [292, 212],
    rot: 78,
    piece: <path d="M-1 -6L1 -6L0.6 4L-0.6 4Z" fill={NEAR.dark} stroke={EDGE} strokeWidth={0.4} />,
  },
  // Estojo de foguetes vazio, largado das costas quando acabou a munição, com a fuligem nas bocas.
  {
    from: DMG.rifle,
    at: [300, 205],
    rot: 172,
    piece: (
      <g>
        <P d="M-8 -5L8 -5L9 5L-8 5Z" fill={NEAR.dark} />
        {TUBES.map((y) => <ellipse key={y} cx={-8} cy={y} rx={0.8} ry={1.3} fill="#05070A" />)}
        <ellipse cx={-8} cy={0} rx={3} ry={5} fill="url(#hm-scorch)" />
      </g>
    ),
  },
  // Cartuchos que caíram do tambor partido, alguns ainda com a bala, rolando para o meio-fio.
  {
    from: DMG.rifle,
    at: [208, 212],
    rot: 0,
    piece: (
      <g>
        {[[-4, 0, 80], [0, 0.4, 100], [3, -0.2, 70], [7, 0.2, 95], [11, 0, 88]].map(([x, y, r], i) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect x={-0.7} y={-1.8} width={1.4} height={3.6} rx={0.4} fill={BRASS} />
            {i % 2 === 0 && <path d="M-0.6 -1.8Q0 -3.2 0.6 -1.8Z" fill="#8A5A2A" />}
          </g>
        ))}
      </g>
    ),
  },
]

/* ---------------------------------------------------------------- criatura */

export function Hitotsume({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const w = max > 0 ? 1 - hp / max : 1
  const lure = max > 0 && hp / max > LURE
  const sealed = max > 0 && hp >= max
  const dead = s === 4
  const axe = w >= DMG.rifle
  const name = lure ? 'parked' : ['stand', 'stand', 'limp', 'kneel', 'dead'][s]
  const pose = POSES[name]
  // Pose da primeira pintura: a poeira só sobe quando ela muda.
  const first = useRef(name)
  const ground = GROUND - pose.hip[1]
  const dock = GROUND - POSES.parked.hip[1]
  // O andaime só volta a ficar de pé com a vida cheia: curado de 14 para 15, continua caído em vez de tombar de novo.
  const [fell, setFell] = useState(!lure)
  if (sealed && fell) setFell(false)
  if (!lure && !fell) setFell(true)
  const knee = add(ik(pose.hip, pose.near.ankle, THIGH, SHIN, 1), [-pose.hip[0], -pose.hip[1]])
  const near = legJoints(pose.hip, pose.near)
  const far = legJoints(add(pose.hip, FAR_HIP), pose.far)
  const reach = pose.lean + pose.arm[0] + pose.arm[1]
  const stride = s === 2 ? 0.5 : 1
  const gait = useMemo(() => (lure || s > 2 ? undefined : gaitOf(pose, stride, s === 2 ? 0.15 : 1)), [lure, s, pose, stride])
  const svg = useRef<SVGSVGElement>(null)
  const fx = useRef<SVGGElement>(null)
  useEffect(() => {
    if (STILL) svg.current?.pauseAnimations()
  }, [s])
  // O golpe troca a classe do grupo dos efeitos sem remontá-lo, para as juntas seguirem na transição da pose.
  useEffect(() => {
    const g = fx.current
    if (g == null || event == null || (lure && event.kind === 'attack') || dead) return
    g.classList.remove('hit', 'attack')
    void g.getBoundingClientRect()
    g.classList.add(event.kind)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event])

  // O tronco aparece em várias camadas (costas, frente, braço de cá), sempre com a mesma junta e o mesmo fôlego.
  const torso = (children: ReactNode) => (
    <J at={[0, WAIST]} deg={pose.lean}>
      <g {...spin(gait?.pitch)}>
        <g className="hm-breathe"><g className="hm-flinch">{children}</g></g>
      </g>
    </J>
  )
  const casings = lure ? 0 : Math.floor(Math.min(w, DMG.rifle) * 40)
  // O que fica no chão dentro da junta do quadril: desfaz a altura dele com a mesma transição, para não subir nem afundar
  // quando a pose muda.
  const floor = (children: ReactNode) => <J at={[0, -pose.hip[1]]}>{children}</J>
  // O que o rádio diz: a derrota e o despertar valem mesmo sem golpe; o resto responde ao último evento.
  let say: string[] | null = null
  if (dead) say = RADIO.eject
  else if (lure && !sealed) say = RADIO.wake
  else if (event?.kind === 'attack' && !lure) say = axe ? RADIO.slash : RADIO.fire
  else if (event?.kind === 'hit' && !lure) say = CALLS[lastDamage(w) ?? 'dents']
  const impact = lure || dead ? undefined : IMPACTS[lastDamage(w) ?? 'dents']

  return (
    <svg ref={svg} className={`hm s${s} ${lure ? 'lure' : ''} ${sealed ? 'sealed' : ''} ${axe ? 'axe' : ''} ${w >= DMG.visor ? 'flicker' : ''}`} viewBox="0 0 480 240" role="img" aria-label={sealed ? `Hitotsume estacionado e desligado diante do mekago, com ${hp} de ${max} pontos de vida` : lure ? `Hitotsume acordando, de olho aceso, com ${hp} de ${max} pontos de vida` : `Hitotsume com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="hm-eye" cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#FFE8EC" />
          <stop offset=".35" stopColor={EYE} />
          <stop offset="1" stopColor="#6A0612" />
        </radialGradient>
        <radialGradient id="hm-eye-glow">
          <stop offset="0" stopColor="#FF4A5A" stopOpacity={0.9} />
          <stop offset=".4" stopColor="#FF2E3E" stopOpacity={0.35} />
          <stop offset="1" stopColor="#FF2E3E" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="hm-smoke">
          <stop offset="0" stopColor="#3A3C42" stopOpacity={0.85} />
          <stop offset=".6" stopColor="#2A2C30" stopOpacity={0.5} />
          <stop offset="1" stopColor="#2A2C30" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="hm-scorch">
          <stop offset="0" stopColor="#0A0808" stopOpacity={0.75} />
          <stop offset=".6" stopColor="#2A1A10" stopOpacity={0.4} />
          <stop offset="1" stopColor="#2A1A10" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="hm-flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFF0A0" />
          <stop offset=".45" stopColor="#FF9A2A" />
          <stop offset="1" stopColor="#C8300A" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id="hm-jet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".3" stopColor="#9AD8FF" />
          <stop offset="1" stopColor="#3A6AFF" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="hm-muzzle">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".4" stopColor="#FFD060" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FF7A1A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="hm-boom">
          <stop offset="0" stopColor="#FFFDE8" />
          <stop offset=".3" stopColor="#FFC24A" />
          <stop offset=".65" stopColor="#E0461A" stopOpacity={0.8} />
          <stop offset="1" stopColor="#3A1A10" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="hm-dust">
          <stop offset="0" stopColor="#8A8478" stopOpacity={0.7} />
          <stop offset="1" stopColor="#8A8478" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="hm-spot">
          <stop offset="0" stopColor="#F0F6FF" stopOpacity={0.32} />
          <stop offset=".7" stopColor="#F0F6FF" stopOpacity={0.12} />
          <stop offset="1" stopColor="#F0F6FF" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="hm-beam" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#FFF4D0" stopOpacity={0.4} />
          <stop offset="1" stopColor="#FFF4D0" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="hm-screen">
          <stop offset="0" stopColor="#C8C4BA" stopOpacity={0.9} />
          <stop offset=".6" stopColor="#9A968E" stopOpacity={0.6} />
          <stop offset="1" stopColor="#9A968E" stopOpacity={0} />
        </radialGradient>
        <clipPath id="hm-visor"><path d={VISOR} /></clipPath>
        <clipPath id="hm-tate"><path d="M-46 -13L-12 -18L-10 44L-44 48Z" /></clipPath>
        <clipPath id="hm-tate-split"><path d="M-30 -15L-12 -18L-10 44L-29 47L-26 34L-31 22L-27 10L-31 -2Z" /></clipPath>
        <pattern id="hm-kusari" width={1.8} height={1.8} patternUnits="userSpaceOnUse">
          <rect width={1.8} height={1.8} fill="#1A1C22" />
          <circle cx={0.9} cy={0.9} r={0.6} fill="none" stroke="#6A727C" strokeWidth={0.3} />
          <circle cx={0} cy={0} r={0.6} fill="none" stroke="#4A525C" strokeWidth={0.25} />
        </pattern>
      </defs>

      <Colony s={s} lure={lure} sealed={sealed} w={w} />
      <Wingman alert={!lure && s >= 3} />

      <g transform={`translate(300 ${GROUND}) scale(0.86) translate(-300 ${-GROUND})`}>
        {Array.from({ length: casings }, (_, i) => (
          <rect key={i} x={196 + noise(i + 700) * 96} y={GROUND - 1.6 - noise(i + 710) * 1.4} width={1.6} height={3.4} rx={0.5} fill={BRASS} transform={`rotate(${num(noise(i + 720) * 180)} ${num(196 + noise(i + 700) * 96)} ${GROUND - 1})`} opacity={0.85} />
        ))}
        {DEBRIS.filter((d) => w >= d.from).map(({ at: [x, y], rot, piece }, i) => (
          <g key={i} transform={`translate(${x} ${y})`}><g className="hm-drop"><g transform={`rotate(${rot})`}>{piece}</g></g></g>
        ))}
        {dead && (
          <g transform={`translate(252 ${GROUND - 3})`}>
            <g className="hm-drop"><g transform="rotate(-96)"><Axe hot={false} /></g></g>
          </g>
        )}
        {/* Sem o tambor, o fuzil fica largado na rua e o tambor rola para perto. */}
        {axe && (
          <g transform={`translate(176 ${GROUND - 4})`}>
            <g className="hm-drop"><g transform="rotate(3)"><Rifle t={NEAR} dropped /></g></g>
          </g>
        )}
        {axe && (
          <g transform={`translate(196 ${GROUND - 9})`}>
            <g className="hm-drop">
              <circle r={10} fill={NEAR.dark} stroke={EDGE} strokeWidth={1} />
              <path d="M-6 -4L-2 -1L-4 3L1 2L4 6" fill="none" stroke="#05070A" strokeWidth={1.2} />
              <circle r={2.4} fill={NEAR.metal} stroke={EDGE} strokeWidth={0.5} />
            </g>
          </g>
        )}

        <ellipse {...shift(gait?.hip.map(([x]): Pt => [x, 0]))} className={gait ? 'hm-gait-t hm-shadow' : 'hm-shadow'} cx={pose.hip[0] + 2} cy={GROUND + 1} rx={dead ? 64 : 52} ry={4} fill="#000000" opacity={0.35} />

        <g ref={fx} className="hm-fx">
          {/* O canteiro fica preso ao quadril estacionado, não à junta: na troca de pose, não sobe nem afunda com ele. */}
          <g transform={`translate(${POSES.parked.hip.join(' ')})`}>
            <Scaffold ground={dock} sealed={sealed} waking={lure && !sealed && !fell} />
            <Crew ground={dock} sealed={sealed} waking={lure && !sealed} />
            {lure && <Anzen ground={dock} fallen={!sealed} />}
          </g>
          <J at={pose.hip}>
            {!lure && !dead && <LockOn />}
            {floor(
              <>
                {!lure && s < 3 && <Footprints ground={GROUND} />}
                {!lure && !dead && <Misses ground={GROUND} w={w} />}
                {/* Luz do clarão da rajada, que pisca na rua molhada embaixo do cano. */}
                {!axe && !lure && <ellipse className="hm-flashlight" cx={-96} cy={GROUND + 1} rx={36} ry={3} fill="#FFB050" fillOpacity={0.3} />}
                {/* Sopro da rajada no chão embaixo da boca do cano, que levanta a poeira da rua. */}
                {!axe && !lure && (
                  <g className="hm-blast" transform={`translate(-96 ${GROUND})`}>
                    {[-8, 0, 8].map((x, i) => <circle key={x} cx={x} cy={-3} r={5} fill="url(#hm-dust)" style={delay(i)} />)}
                  </g>
                )}
                {/* Pó que o coice da rajada levanta embaixo de cada pé fincado no asfalto. */}
                {!axe && !lure && !dead && [pose.near.ankle, pose.far.ankle].map(([x], i) => (
                  <g key={i} className="hm-kick" transform={`translate(${num(x - pose.hip[0])} ${GROUND})`}>
                    <circle cx={-6} cy={-2} r={3} fill="url(#hm-dust)" />
                    <circle cx={6} cy={-2} r={3} fill="url(#hm-dust)" />
                  </g>
                ))}
              </>,
            )}
            {lure && !sealed && <DustFall />}
            <g {...shift(gait?.hip)}>
              {torso(
                <>
                  <Sashimono w={w} live={!dead} />
                  <Backpack t={NEAR} w={w} s={s} dead={dead} sealed={sealed} />
                  <RocketPod t={NEAR} w={w} dead={dead} />
                  {!lure && s === 3 && <Beacon />}
                  <Extinguisher w={w} dead={dead} />
                  <Horagai blow={lure && !sealed} />
                  {sealed && <Crane lean={pose.lean} />}
                  <J at={FAR_SHOULDER}>
                    <g transform="translate(0 10)"><Shield w={w} /></g>
                  </J>
                  <J at={FAR_SHOULDER} deg={pose.farArm[0]}>
                    <UpperArm t={FAR} w={w * 0.6} />
                    <Ram top={[7, 8]} foot={[6, 8]} bend={pose.farArm[1]} at={[0, UPPER]} t={FAR} body={14} rod={20} />
                    <J at={[0, UPPER]} deg={pose.farArm[1]}>
                      <Forearm t={FAR} w={w * 0.6} />
                      <J at={[0, FORE]}>{s >= 2 && !lure ? <g className={dead ? 'hm-twitch' : undefined}><LimpHand t={FAR} /></g> : <Fist t={FAR} />}</J>
                    </J>
                  </J>
                  {w >= DMG.banner && !dead && <Smoke at={[26, -62]} />}
                </>,
              )}
              <J at={FAR_HIP}><Leg ticket={lure} angles={far} toe={pose.far.toe} t={FAR} w={w * 0.6} gait={gait?.far} /></J>
              <PelvisBack t={NEAR} />
              {torso(
                <>
                  <Chest t={NEAR} w={w} dead={dead} on={!sealed && !dead} />
                  {dead && <Gut />}
                  <J at={NECK} deg={pose.head}>
                    <g className="hm-look"><Head w={w} dead={dead} shut={sealed} waking={lure && !sealed} /></g>
                  </J>
                  <g className="hm-sparks">
                    {[[-20, -30], [-12, -46], [6, -36], [-8, -20]].map(([x, y], k) => (
                      <g key={k} style={{ ...delay(k), translate: `${x}px ${y}px` }}>
                        {[0, 50, 110, 170, 230, 300].map((a) => <path key={a} d={`M0 0L${num(Math.cos((a * Math.PI) / 180) * 7)} ${num(Math.sin((a * Math.PI) / 180) * 7)}`} stroke="#FFE6A0" strokeWidth={0.8} strokeLinecap="round" />)}
                        <circle r={2.4} fill="#FFF6D0" />
                        {CHIPS.map(([dx, dy], c) => <rect key={c} className="hm-chip" x={-1} y={-0.6} width={2} height={1.2} fill={NEAR.light} style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />)}
                      </g>
                    ))}
                  </g>
                  {w >= DMG.chest && <Smoke at={[-12, -46]} n={5} big={w >= DMG.fire || dead} />}
                  {/* Destroço em chamas: depois das explosões, o fogo fica no peito aberto e na mochila. */}
                  {dead && (
                    <g className="hm-wreck">
                      <path className="hm-lick" d="M-16 -40Q-19 -52 -13 -58Q-13 -50 -9 -48Q-8 -56 -4 -58Q-3 -46 -7 -36Z" fill="url(#hm-flame)" />
                      <path className="hm-lick slow" d="M16 -50Q14 -62 20 -68Q20 -60 24 -57Q26 -64 29 -66Q30 -54 25 -46Z" fill="url(#hm-flame)" />
                      <path className="hm-lick" d="M-2 -20Q-4 -28 0 -32Q1 -26 4 -25Q5 -29 7 -30Q7 -22 3 -17Z" fill="url(#hm-flame)" />
                      <ellipse cx={-6} cy={-40} rx={18} ry={14} fill="url(#hm-boom)" opacity={0.35} className="hm-ember" />
                    </g>
                  )}
                </>,
              )}
              <Leg angles={near} toe={pose.near.toe} t={NEAR} w={w} bare={w >= DMG.thigh} thrown={!lure && s >= 3} gait={gait?.near} />
              {lure && <Cat awake={!sealed} />}
              <PelvisFront t={NEAR} axe={axe} w={w} />
              {torso(
                <>
                  {/* Feixe de cabos da axila, do tronco ao braço, que passa por baixo da ombreira. */}
                  <path d="M-10 -40C-16 -34 -12 -28 -6 -30M-6 -42C-10 -36 -6 -30 -2 -32" fill="none" stroke="#14171C" strokeWidth={2.4} strokeLinecap="round" />
                  <path d="M-10 -40C-16 -34 -12 -28 -6 -30" fill="none" stroke="#7A2A22" strokeWidth={0.8} />
                  <J at={NEAR_SHOULDER} deg={pose.arm[0]}>
                    <g className="hm-swing">
                      <g className={gait ? 'hm-aim' : undefined}>
                        <UpperArm t={NEAR} w={w} />
                        <Ram top={[7, 8]} foot={[6, 8]} bend={pose.arm[1]} at={[0, UPPER]} t={NEAR} body={14} rod={20} />
                        <J at={[0, UPPER]} deg={pose.arm[1]}>
                          <Forearm t={NEAR} torn={w >= DMG.forearm} w={w} />
                          <J at={[0, FORE]}>
                            <J at={[0, 7]} deg={(axe ? 0 : pose.aim) - reach}>
                              {axe ? !dead && <Axe hot /> : <g className="hm-recoil"><Rifle t={NEAR} capped={sealed} rounds={Math.max(9, Math.round(72 * (1 - w / DMG.rifle)))} /><Burst /></g>}
                            </J>
                            <Fist t={NEAR} tagged={sealed} />
                          </J>
                        </J>
                      </g>
                    </g>
                  </J>
                  <J at={NEAR_SHOULDER}><g transform="translate(2 -6) scale(0.84)"><Sode t={NEAR} w={w} /></g></J>
                  {w >= DMG.sode && !dead && <Smoke at={[-4, -62]} n={3} />}
                </>,
              )}
            </g>
            {floor(
              <>
                {/* Pó que cada pé levanta ao assentar no asfalto, no ponto e no instante do ciclo em que pisa. */}
                {gait && PLANTS.map(([k, foot, at]) => {
                  const x = (foot ? pose.far.ankle : pose.near.ankle)[0] + GAIT[k][foot ? 2 : 1][0] * stride - pose.hip[0]
                  return (
                    <g key={at} className="hm-plant" transform={`translate(${num(x)} ${GROUND})`} style={{ '--at': at } as CSSProperties}>
                      <circle cx={-10} cy={-2} r={3.4} fill="url(#hm-dust)" />
                      <circle cx={8} cy={-2} r={3} fill="url(#hm-dust)" />
                    </g>
                  )
                })}
                {/* Poça do óleo que pinga da junta do joelho de cá desde que a placa da coxa caiu. */}
                {w >= DMG.thigh && <ellipse cx={knee[0] + 2} cy={GROUND} rx={6 + (w - DMG.thigh) * 30} ry={1.6} fill="#0A0A0C" opacity={0.85} />}
                {/* Cratera onde o joelho de cá bateu no chão, com os cacos de pedra em volta. */}
                {!lure && s >= 3 && (
                  <g>
                    <ellipse cx={knee[0]} cy={GROUND + 0.5} rx={14} ry={2.2} fill="#08090B" opacity={0.8} />
                    <path d={`M${num(knee[0] - 14)} ${GROUND}l-8 2l-5 -1M${num(knee[0] + 13)} ${GROUND}l7 2.4l6 -1.2M${num(knee[0] - 4)} ${GROUND + 1}l-3 4`} fill="none" stroke="#08090B" strokeWidth={0.8} />
                    {[-18, -11, 12, 19].map((dx) => <path key={dx} d={`M${num(knee[0] + dx)} ${GROUND - 1}l2 -1.6l2 1.2l-1 1.4Z`} fill="#3A3C42" />)}
                  </g>
                )}
                {/* Rachaduras no asfalto sob os pés plantados. */}
                {!lure && !dead && s < 3 && [pose.near.ankle[0], pose.far.ankle[0] + 4].map((x) => (
                  <path key={x} d={`M${num(x - pose.hip[0] - 22)} ${GROUND}l6 1.6l5 -1l7 2.4M${num(x - pose.hip[0] + 6)} ${GROUND}l5 2l6 -0.6l4 1.8`} fill="none" stroke="#08090B" strokeWidth={0.8} />
                ))}
                {/* Mancando, a perna de cá arrasta: o risco claro no asfalto atrás da bota e as faíscas da ponta do pé. */}
                {!lure && s === 2 && (
                  <g>
                    <path d={`M${num(pose.near.ankle[0] - pose.hip[0] + 4)} ${GROUND + 0.6}l46 1.2`} stroke="#8A8E96" strokeWidth={0.8} strokeOpacity={0.6} />
                    <g className="hm-drag" transform={`translate(${num(pose.near.ankle[0] - pose.hip[0] - 30)} ${GROUND})`}>
                      {[200, 230, 260].map((a, i) => <path key={a} d={`M0 0L${num(Math.cos((a * Math.PI) / 180) * 6)} ${num(Math.sin((a * Math.PI) / 180) * 6)}`} stroke="#FFE6A0" strokeWidth={0.6} strokeLinecap="round" style={delay(i)} />)}
                    </g>
                  </g>
                )}
                {/* Poeira que sobe a cada mudança de pose (levantar, ajoelhar, desabar). */}
                {name !== first.current && (
                  <g key={name} className="hm-dust">
                    {samples(9).map((u, i) => <circle key={i} cx={num(-60 + u * 120)} cy={GROUND - 3} r={5 + noise(i + 900) * 5} fill="url(#hm-dust)" style={{ ...delay(i), '--dx': `${num((u - 0.5) * 40)}px` } as CSSProperties} />)}
                  </g>
                )}
                {/* Reflexo vermelho do olho na pedra molhada diante dos pés. */}
                <Puddle ground={GROUND} on={!sealed && !dead} dead={dead} />
                {w >= DMG.hose && !dead && <ellipse className="hm-coolant" cx={-26} cy={GROUND + 1} rx={10} ry={1.2} fill="#5AB8C8" fillOpacity={0.35} />}
                {!sealed && !dead && <ellipse className="hm-eye-glint" cx={-30} cy={GROUND + 1} rx={20} ry={1.6} fill="#FF2E3E" opacity={0.18} />}
              </>,
            )}
            {/* Gotas de óleo que pingam do joelho de cá até a poça. */}
            {w >= DMG.thigh && !dead && [0, 1, 2].map((i) => <circle key={i} className="hm-oil" cx={knee[0] + 2} cy={knee[1] + 6} r={0.9} fill="#14120E" style={{ ...delay(i / 3), '--fall': `${num(ground - knee[1] - 6)}px` } as CSSProperties} />)}
            {/* Estacionado, a escada de corda do piloto desce da escotilha até a rua; ao acordar, ela é recolhida. */}
            {sealed && (
              <g>
                <path d="M-23 -30L-27 58M-17 -30L-21 58" stroke="#5A4A36" strokeWidth={0.8} />
                <path d={samples(10).slice(1).map((u) => `M${num(-23 - 4 * u)} ${num(-30 + 88 * u)}h6`).join('')} stroke="#8A7A5A" strokeWidth={1.1} />
              </g>
            )}
            {/* Traçantes de quem atira nele, que chegam da esquerda e batem no peito a cada golpe. */}
            {!lure && !dead && (
              <g className="hm-incoming">
                {[[-48, 0], [-34, 1], [-58, 2]].map(([y, i]) => <path key={i} d={`M-320 ${y - 14}L-26 ${y}`} stroke="#BFE4FF" strokeWidth={1} strokeDasharray="18 400" style={delay(i)} />)}
                {/* Ricochete: a bala que pega de raspão no escudo e sobe espirrando para trás. */}
                <path className="hm-ricochet" d="M-26 -58L40 -150" stroke="#FFE6A0" strokeWidth={0.8} strokeDasharray="10 200" />
              </g>
            )}
            {/* Facho do holofote da guarnição, que passa pelo corpo dele. */}
            {!lure && s >= 1 && s < 4 && <ellipse className="hm-spot" cx={0} cy={-50} rx={26} ry={34} fill="url(#hm-spot)" />}
            {/* Ao acordar, o vapor escapa do colar e das juntas antes de ele se levantar. */}
            {lure && !sealed && [[-12, -78], [20, -70], [-6, -14]].map(([x, y], i) => (
              <circle key={i} className="hm-steam" cx={x} cy={y} r={4} fill="url(#hm-dust)" style={delay(i)} />
            ))}
            {dead && <Pilot />}
            {dead && <RescueFlare />}
            {impact && <Impact at={impact} />}
            {!lure && s === 3 && <SmokeScreen ground={ground} />}
            {!lure && s === 3 && <Flare />}
            {axe && <path className="hm-arc" d="M-70 -120Q-100 -60 -60 -10" fill="none" stroke="#FF9A4A" strokeWidth={4} strokeLinecap="round" />}
            {/* Destroço: poças de óleo preto e de refrigerante azul que escorrem por baixo, e fumaça fina das juntas. */}
            {dead && (
              <g className="hm-seep">
                <ellipse cx={-30} cy={ground + 1} rx={16} ry={1.4} fill="#0A0A0C" fillOpacity={0.85} />
                <ellipse cx={30} cy={ground + 1.2} rx={10} ry={1} fill="#5AB8C8" fillOpacity={0.4} />
                {[[-20, 10], [14, -4], [-6, -62]].map(([x, y], i) => <circle key={i} className="hm-wisp" cx={x} cy={y} r={3} fill="url(#hm-smoke)" style={delay(i)} />)}
              </g>
            )}
            {dead && <Seat land={ground + 7} />}
            {dead && <Death ground={ground} w={w} />}
            {dead && <Crow ground={ground} />}
            {dead && <Secondary />}
            {axe && !dead && <AxeStrike />}
            {dead && (
              <g className="hm-boom">
                {[[-18, -60, 22], [10, -40, 16], [-30, -30, 14], [0, -80, 12], [20, -70, 18]].map(([x, y, r], i) => (
                  <circle key={i} cx={x} cy={y} r={r} fill="url(#hm-boom)" style={delay(i)} />
                ))}
                <circle className="hm-shock" cx={-6} cy={-50} r={30} fill="none" stroke="#FFE8B0" strokeWidth={2} />
              </g>
            )}
          </J>
        </g>
      </g>
      <Passersby s={s} lure={lure} />
      {dead && <Ash />}
      {dead && <rect className="hm-whiteout" x={0} y={0} width={480} height={240} fill="#FFF4DC" />}
      {say && <CutIn key={`c-${event?.id}-${name}`} mood={MOOD.get(say) ?? 'hurt'} />}
      {say && <Radio key={`${event?.id}-${name}`} say={say} status={statusOf(w, s, lure)} axe={axe} ammo={Math.max(0, 1 - w / DMG.rifle)} />}
    </svg>
  )
}
