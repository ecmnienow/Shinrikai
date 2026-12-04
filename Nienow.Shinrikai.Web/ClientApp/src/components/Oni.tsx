import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { add, angleOf, at, capsule, frame, noise, polar, pt, samples, STILL, type Pt } from './art'
import { stageOf, type DragonEvent } from './Dragon'

// Pele vermelha que escurece e perde o calor a cada faixa.
const SKIN = ['#C0412E', '#B43F2E', '#A03C2F', '#87392F', '#6E352F']
const FAR_SKIN = ['#842819', '#7C281B', '#6E291E', '#5C2A22', '#4A2822']
const SHADE = '#6A1A10'
// Palma da mão de lá, mais clara que o dorso.
const PALM_SKIN = ['#A84A3A', '#A0493B', '#90473C', '#7A423A', '#643C36']
const EDGE = '#1C0806'
// Cabelo castanho-escuro, claro o bastante para aparecer no tema escuro; mechas mais claras por cima.
const HAIR = ['#3A2219', '#6B4232', '#A8795A']
const BLOOD = '#5E0F0B'
// A cabeça compensa o tronco curvado (faixa de 50%) e deitado (25%), para continuar olhando à frente.
const HEAD_TILT = [0, 0, 6, 55, 0]
const CYCLE = [1.5, 1.6, 2.1, 2.6, 2.4]
// Duração da pancada no index.css (oni-slam) e de quanto em quanto tempo ela vem sozinha por faixa (0 = nunca).
const SLAM_MS = 1300
const SLAM_EVERY = [6, 8, 11, 0, 0]

const smooth = (p: Pt[]) => {
  const n = p.length
  const seg = (i: number) => {
    const [a, b, c, e] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]]
    return `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
  }
  return `M${pt(p[0])}${p.map((_, i) => seg(i)).join('')}Z`
}

// Esqueleto (coordenadas da cena; chão em GROUND). Pernas e braço livre pendem retos; a caminhada só gira as juntas.
const GROUND = 200
const THIGH = 34
const SHIN = 32
// Pé maior que o desenho base, para as pernas sustentarem o tronco.
const FOOT = 1.25
const NEAR_HIP: Pt = [122, 124]
const FAR_HIP: Pt = [138, 121]
const FAR_SHOULDER: Pt = [150, 74]
const UPPER_ARM = 27
const FOREARM = 25
const NEAR_SHOULDER: Pt = [124, 72]
const NEAR_ELBOW: Pt = [122, 108]
const GRIP: Pt = [99, 86]
const TIP: Pt = [176, 18]
const NECK: Pt = [112, 64]

// Tronco em V: costas largas, peitoral saltado na frente e cintura recolhida; o abdômen em grade de gomos (a coluna da
// frente acompanha o perfil) desce até o cinto, com os oblíquos saltando por cima dele.
const TORSO = smooth([[124, 56], [148, 62], [161, 82], [157, 104], [149, 126], [110, 130], [103, 119], [99, 105], [95, 90], [92, 78], [99, 66], [110, 58]])
const PEC = smooth([[94, 75], [106, 66], [123, 70], [127, 84], [115, 94], [97, 92]])
const ABS = [[94, 96.5], [101.5, 98], [109, 99.5], [116.5, 101.5]].flatMap(([y, x]) => [0, 11].map((dx) => smooth([[x + dx + 1, y - 3.4], [x + dx + 9.5, y - 3.7], [x + dx + 10.8, y], [x + dx + 9.5, y + 3.3], [x + dx + 1.5, y + 3.3], [x + dx, y]])))
const OBLIQUE = smooth([[124, 109], [137, 105.5], [148, 109], [151, 116], [138, 117.5], [125, 117]])
const MUSCLE_LINES = 'M128 92l8 4M127 98l9 4M126 103l8 2M150 70q8 14 6 30M112 62q10 -2 20 2M127 84q12 6 24 4M131 110q8 2 14 7M115 113q4 4 6 8M107 118q4 1 7 3'

/**
 * Passada de uma perna em t (0 = calcanhar da frente tocando o chão): coxa e canela giram (positivo leva o pé para a
 * esquerda) e o pé fica rente ao chão no apoio e cai de ponta no balanço. k é o tamanho da passada.
 */
function legAt(t: number, k: number) {
  const u = t % 1
  if (u < 0.5) {
    const v = u / 0.5
    const th = k * (22 - 42 * v)
    const sh = -4 - 6 * Math.sin(Math.PI * v)
    return { th, sh, foot: -(th + sh) }
  }
  const v = (u - 0.5) / 0.5
  const th = k * (-20 + 21 * (1 - Math.cos(Math.PI * v)))
  const sh = -4 - 50 * k * Math.sin(Math.PI * Math.pow(v, 0.8))
  return { th, sh, foot: -(th + sh) - 14 * k * Math.sin(Math.PI * v) }
}
const rad = (deg: number) => (deg * Math.PI) / 180
const ankleOf = ({ th, sh }: { th: number; sh: number }): Pt =>
  [-(THIGH * Math.sin(rad(th)) + SHIN * Math.sin(rad(th + sh))), THIGH * Math.cos(rad(th)) + SHIN * Math.cos(rad(th + sh))]

/**
 * Ciclo de caminhada amostrado para as animações SMIL: giros de cada junta, o quadril que desce para o pé de apoio
 * continuar no chão e o passo do chão (o quanto o pé de apoio recua num ciclo), para o fundo rolar sem o pé deslizar.
 */
function gait(k: number) {
  const ts = samples(24)
  const rot = (f: (t: number) => number, [x, y]: Pt) => ts.map((t) => `${f(t).toFixed(1)} ${x} ${y}`).join(';')
  const leg = (hip: Pt, phase: number) => ({
    thigh: rot((t) => legAt(t + phase, k).th, hip),
    shin: rot((t) => legAt(t + phase, k).sh, add(hip, [0, THIGH])),
    foot: rot((t) => legAt(t + phase, k).foot, add(hip, [0, THIGH + SHIN])),
  })
  const stance = (t: number) => (t % 1 < 0.5 ? legAt(t, k) : legAt(t + 0.5, k))
  return {
    near: leg(NEAR_HIP, 0),
    far: leg(FAR_HIP, 0.5),
    // O braço livre (do lado de lá) balança junto com a perna de cá.
    shoulder: rot((t) => 1.1 * legAt(t, k).th, FAR_SHOULDER),
    elbow: rot((t) => 14 + 0.5 * legAt(t, k).th, add(FAR_SHOULDER, [0, UPPER_ARM])),
    body: ts.map((t) => `0 ${(THIGH + SHIN - ankleOf(stance(t))[1]).toFixed(1)}`).join(';'),
    step: 2 * (ankleOf(legAt(0.4999, k))[0] - ankleOf(legAt(0, k))[0]),
  }
}

/**
 * De quatro, sem forças para se levantar (faixa de 25%): parado, joelhos no chão com as canelas e o peito do pé para
 * trás, as duas mãos espalmadas no chão e o kanabō largado à frente; só ofega (CSS). Mesma forma da caminhada, com
 * cada giro fixo e o chão parado.
 */
const KNEEL_DROP = 28
const fixed = (deg: number, [x, y]: Pt) => `${deg} ${x} ${y}`
function kneel() {
  // Joelho rente ao chão; a canela desce 9° até o tornozelo, para a borda de baixo encostar nele, e o pé fica deitado.
  const leg = (hip: Pt, th: number) => ({ thigh: fixed(th, hip), shin: fixed(-81 - th, add(hip, [0, THIGH])), foot: fixed(-99, add(hip, [0, THIGH + SHIN])) })
  return {
    near: leg(NEAR_HIP, 6),
    far: leg(FAR_HIP, -6),
    // O braço de lá (mais longo nesta pose, ver KNEEL_FAR_ARM) desfaz a inclinação do tronco e desce à mão no chão.
    shoulder: fixed(70, FAR_SHOULDER),
    elbow: fixed(0, add(FAR_SHOULDER, [0, UPPER_ARM])),
    body: `0 ${KNEEL_DROP}`,
    step: 0,
  }
}
const GAITS = [gait(1), gait(1), gait(0.75), kneel(), null]

// Fundo que rola para a direita (o oni anda para a esquerda): pedras e tufos no chão, colinas ao longe mais devagar.
const ground = (step: number) => Array.from({ length: Math.ceil(560 / step) * 3 + 3 }, (_, i) => {
  const x = -95 - step + (i * step) / 3
  const v = i % 3
  return v === 0 ? `M${x} ${GROUND + 3.5}a5 2.4 0 1 0 10 0a5 2.4 0 1 0 -10 0Z` : v === 1 ? `M${x} ${GROUND}l-3 -6l4 4l1 -7l2 7l3 -5l-2 7Z` : `M${x} ${GROUND + 7}h14l3 2`
}).join('')
const hills = (step: number) => `M${-95 - step} ${GROUND}${samples(60).map((t) => {
  const x = -95 - step + t * (470 + 2 * step)
  return `L${x.toFixed(1)} ${(GROUND - 40 - 12 * Math.sin((2 * Math.PI * x) / step) - 6 * Math.sin((4 * Math.PI * x) / step + 1)).toFixed(1)}`
}).join('')}L${375 + step} ${GROUND}Z`

// Mechas de cabelo: espinha que sai da raiz, cai com o peso e ondula com uma onda que corre até a ponta.
const LOCK_ROOTS: Pt[] = [[-14, -38], [-6, -40], [2, -37], [8, -32], [11, -24], [12, -15], [11, -6], [10, 3], [12, 12]]
function lock(root: Pt, dir: number, len: number, w: number, amp: number, phase: number) {
  const spine = samples(10).map((u) => add(add(root, polar(len * u, dir + 30 * u * u)), polar(amp * u * Math.sin(2 * Math.PI * (1.3 * u - phase)), dir + 90)))
  const side = (k: number) => spine.map((p, i) => {
    const a = i < spine.length - 1 ? angleOf(p, spine[i + 1]) : angleOf(spine[i - 1], p)
    return pt(add(p, polar(k * ((w / 2) * Math.pow(1 - i / 10, 0.7) + 0.3), a + 90)))
  })
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}
const locks = (n: number, lenK: number, w: number, seed: number, bend = 0, roots = LOCK_ROOTS, spread = 85) => Array.from({ length: n }, (_, i) => {
  const t = i / (n - 1)
  const root = add(roots[Math.round(t * (roots.length - 1))], [(noise(seed + i) - 0.5) * 3, (noise(seed + i + 50) - 0.5) * 3])
  const dir = -50 + bend + t * spread + (noise(seed + i + 100) - 0.5) * 14
  const len = (36 + noise(seed + i + 150) * 26) * lenK
  const amp = 3 + noise(seed + i + 200) * 3
  const shift = noise(seed + i + 250)
  return { frames: [0, 0.25, 0.5, 0.75, 1].map((ph) => lock(root, dir, len, w, amp, ph + shift)), dur: 0.8 + noise(seed + i + 300) * 0.5 }
})
/**
 * A juba em três camadas: a de baixo, grossa e escura, sai da nuca inteira e fica atrás do corpo, aparecendo só onde
 * passa do contorno das costas; as de cima saem só do crânio e voam para trás, mais curtas e mais deitadas, para não
 * caírem por cima das costas e do braço.
 */
const SKULL_ROOTS = LOCK_ROOTS.slice(0, 6)
const hairLocks = (bend: number) => [locks(11, 1.55, 10, 1, bend, LOCK_ROOTS, 62), locks(9, 1.05, 6, 400, bend, SKULL_ROOTS, 50), locks(8, 0.95, 1.6, 800, bend, SKULL_ROOTS, 50)]
const HAIR_LOCKS = hairLocks(0)
// Derrotado e deitado de costas, as mechas se espalham pelo chão em vez de atravessá-lo.
const FALLEN_LOCKS = hairLocks(-75)

// Cabeça em coordenadas locais (pescoço na origem, rosto para a esquerda): testa baixa, arcada da sobrancelha
// saltada, nariz largo franzido e boca escancarada num rugido, com o lábio de cima repuxado.
const SKULL = 'M8 2C15 -12 14 -30 2 -38C-8 -44 -22 -42 -30 -35L-36 -30C-40 -29 -42 -26 -40 -24L-38 -23C-41 -21 -44 -19 -47 -14.5L-45 -11.5C-43.5 -10.5 -41.5 -10.5 -40 -11.5L-38 -9L-18 -6L2 3Z'
const JAW = 'M-18 -6L-35.5 2.5C-37.5 8 -34 13.5 -27 14.5L-6 13.5C2 11 7 5 8 2L2 3Z'
const MOUTH = 'M-38.5 -9.5L-17 -6L-36 3Z'
const TONGUE = 'M-34 2Q-27 -3 -19 -5L-22 -1Q-28 2.5 -34 2Z'
const UPPER_TEETH = 'M-37 -9L-35.5 -1.5L-34 -8.6ZM-32 -8.2L-31 -5L-30 -7.9ZM-28.5 -7.6L-27.6 -4.8L-26.8 -7.4ZM-25 -7.1L-24.3 -4.6L-23.6 -6.9ZM-21.6 -6.6L-21 -4.5L-20.4 -6.4Z'
const LOWER_TEETH = 'M-32 1.6L-31 -1.4L-30 0.8ZM-28.5 0.5L-27.7 -2L-26.9 0ZM-25 -0.6L-24.4 -2.8L-23.8 -1Z'
// Presas de baixo, para fora do lábio, subindo na frente do focinho.
const TUSKS = 'M-35.5 3.5C-38.5 -2 -38.5 -9 -34.5 -15C-34 -8 -33 -2 -31.5 3.5ZM-24 1.5C-25.5 -1.5 -25.5 -5.5 -23.5 -8.5C-23 -4.5 -22.5 -1.5 -21.5 1.5Z'
// Sobrancelha em V de raiva: grossa atrás, baixando até o nariz, com os pelos eriçados para trás.
const BROW = 'M-42 -25C-37 -33 -24 -36 -12 -31L-14 -27C-22 -30 -31 -28 -37 -21Z'
const BROW_HAIR = [-39, -34, -29, -24, -19].map((x) => {
  const y = -26 - ((x + 41) * 5) / 29
  return `M${x - 2.5} ${y.toFixed(1)}L${x + 2} ${(y + 1.5).toFixed(1)}L${x + 11} ${(y - 6).toFixed(1)}Z`
}).join('')
const SOCKET = 'M-38 -22C-32 -26.5 -24 -26.5 -17.5 -23C-24 -18.5 -32 -18 -38 -22Z'
const EYE = 'M-34 -22.2C-30 -24.4 -25 -24.4 -21 -23C-25 -21 -30 -20.6 -34 -22.2Z'
const SQUINT = 'M-33 -22C-29 -23.2 -25 -23.2 -22 -22.6C-25 -21.8 -29 -21.6 -33 -22Z'
const PUPIL = 'M-27.5 -24.1L-26.9 -22.4L-27.5 -20.9L-28.1 -22.4Z'
const WRINKLES = 'M-42.5 -20q2.5 -1.2 5 0M-44 -17q2.5 -1.2 5 0M-38 -13C-34 -14.5 -30 -12 -28.5 -7.5M-31 -16.5C-25 -18 -17 -16 -11 -11' +
  'M-31 -38q4.5 -2 9 0M-27 -41q4 -1.5 7.5 0M-10 -4C-8 3 -10 9 -14 13M-35 -19.5q4 1.5 9 0.5'
/**
 * Chifre: espinha em curva cúbica que sobe recuando e volta a ponta para a frente, afinando até ela; o contorno estreita
 * em cada anel de crescimento (mais juntos perto da base), os anéis envolvem o chifre arqueados para a ponta, e o volume vem do brilho na frente e
 * da sombra atrás. A base nasce de um calo de pele. Quebrado (end < 1), termina numa fratura lascada com o miolo claro.
 */
const HORN_SPINE: Pt[] = [[0, 0], [3, -15], [17, -24], [8, -38]]
const HORN_RINGS_AT = [0.05, 0.11, 0.18, 0.26, 0.35, 0.45, 0.56, 0.68]
function hornShapes(root: Pt, size: number, end: number) {
  const spine = HORN_SPINE.map(([x, y]) => add(root, [x * size, y * size]))
  const radius = (t: number) => (8 * Math.pow(1 - t, 0.8) + 0.3) * size * (1 - 0.14 * (1 - t) * Math.max(...HORN_RINGS_AT.map((r) => Math.exp(-(((t - r) / 0.014) ** 2)))))
  const side = (t: number, o: number): Pt => {
    const { nx, ny } = frame(spine, t)
    const [x, y] = at(spine, t)
    return [x + nx * o * radius(t), y + ny * o * radius(t)]
  }
  const run = (t0: number, t1: number, o: number) => samples(24).map((k) => side(t0 + (t1 - t0) * k, o))
  const strip = (t0: number, t1: number, o0: number, o1: number) => `M${[...run(t0, t1, o0), ...run(t0, t1, o1).reverse()].map(pt).join('L')}Z`
  const along = (t: number, o: number, d: number): Pt => {
    const { tx, ty } = frame(spine, t)
    return add(side(t, o), [tx * d * size, ty * d * size])
  }
  const jag = [[-1, 0], [-0.55, 2.6], [-0.15, -0.8], [0.25, 3.2], [0.65, 0.4], [1, 1.6]].map(([o, d]) => along(end, o, d))
  const base = (o: number, d: number) => along(0, o, d)
  return {
    body: end < 1 ? `M${[...run(0, end, -1), ...jag, ...run(0, end, 1).reverse()].map(pt).join('L')}Z` : strip(0, 1, -1, 1),
    shadow: strip(0, end * 0.98, 0.3, 1),
    light: `M${run(0.06, Math.min(end, 0.86), -0.5).map(pt).join('L')}`,
    tip: end < 1 ? null : strip(0.83, 1, -1, 1),
    rings: HORN_RINGS_AT.filter((t) => t < end - 0.04).map((t) => `M${pt(side(t, -1))}Q${pt(along(t, 0, 3.2))} ${pt(side(t, 1))}`).join(''),
    ringLights: HORN_RINGS_AT.filter((t) => t < end - 0.06).map((t) => `M${pt(along(t, -0.85, 1.4))}Q${pt(along(t, -0.3, 3.8))} ${pt(along(t, 0.4, 3.4))}`).join(''),
    scratches: `M${pt(side(0.28, -1))}L${pt(along(0.3, -0.2, 3))}M${pt(side(0.36, -1))}L${pt(along(0.37, -0.4, 2))}`,
    core: `M${jag.slice(1, 5).map(pt).join('L')}L${pt(along(end, 0.45, -1.6))}L${pt(along(end, -0.4, -1.4))}Z`,
    crack: `M${pt(jag[3])}L${pt(along(end - 0.07, 0.1, 0))}L${pt(along(end - 0.13, 0.4, 0))}L${pt(along(end - 0.2, 0.15, 0))}`,
    mound: smooth([base(-1.3, -2), base(-1.15, 1.6), base(-0.4, 3.2), base(0.4, 3), base(1.15, 1.4), base(1.3, -2), base(0, -4)]),
    rim: `M${pt(base(-1.3, -0.5))}C${pt(base(-1.2, 2.4))} ${pt(base(-0.5, 3.6))} ${pt(base(0, 3.4))}C${pt(base(0.5, 3.4))} ${pt(base(1.2, 2.2))} ${pt(base(1.3, -0.5))}`,
    creases: `M${pt(base(-0.9, 0.4))}Q${pt(base(0, 2.2))} ${pt(base(0.9, 0.2))}M${pt(base(-0.6, -1.4))}Q${pt(base(0, -0.2))} ${pt(base(0.6, -1.5))}`,
  }
}
// O de cá nasce na lateral da testa, acima do olho; o de lá, mais atrás e mais alto, some na base atrás do crânio.
const NEAR_ROOT: Pt = [-13, -39]
const NEAR_HORN = hornShapes(NEAR_ROOT, 1.2, 1)
const BROKEN_HORN = hornShapes(NEAR_ROOT, 1.2, 0.42)
const FAR_HORN = hornShapes([-4, -42], 1.08, 1)

function Horn({ shapes, skin, far, s }: { shapes: ReturnType<typeof hornShapes>; skin: string; far?: boolean; s: number }) {
  return (
    <g>
      <path d={shapes.body} fill="url(#oni-horn)" stroke={EDGE} strokeWidth={1.4} strokeLinejoin="round" />
      <path d={shapes.shadow} fill="#2A1808" opacity={0.35} />
      {shapes.tip && <path d={shapes.tip} fill="#2E1E10" opacity={0.75} />}
      <path d={shapes.rings} fill="none" stroke="#5A3C1E" strokeWidth={0.9} opacity={0.85} strokeLinecap="round" />
      <path d={shapes.ringLights} fill="none" stroke="#FFF4DA" strokeWidth={0.6} strokeLinecap="round" opacity={0.5} />
      <path d={shapes.light} fill="none" stroke="#FFF6E0" strokeWidth={1.3} strokeLinecap="round" opacity={0.4} />
      {!shapes.tip && <path d={shapes.core} fill="#EFE2C2" stroke={EDGE} strokeWidth={0.5} strokeLinejoin="round" />}
      {!shapes.tip && <path d={shapes.crack} fill="none" stroke={EDGE} strokeWidth={0.7} strokeLinecap="round" />}
      {s >= 1 && <path d={shapes.scratches} fill="none" stroke={EDGE} strokeWidth={0.7} strokeLinecap="round" />}
      {far && <path d={shapes.body} fill="#140604" opacity={0.4} />}
      {!far && <path d={shapes.mound} fill={skin} />}
      {!far && <path d={shapes.rim} fill="none" stroke={EDGE} strokeWidth={1.4} strokeLinecap="round" />}
      {!far && <path d={shapes.creases} fill="none" stroke={SHADE} strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />}
    </g>
  )
}

/**
 * Kanabō apoiado no ombro: cabo de couro enrolado em espiral com pomo de ferro; a cabeça, octogonal, engrossa até a
 * ponta, com as faces marcadas (luz de um lado, sombra do outro) e os veios da madeira, presa por aros de ferro
 * rebitados, coroada por uma tampa de ferro com espigão e cravada de espigões de duas faces nas bordas e de cravos em
 * pirâmide no meio. Na faixa de 50%, parte dos espigões fica só no toco.
 */
const CLUB_LEN = Math.hypot(TIP[0] - GRIP[0], TIP[1] - GRIP[1])
const CLUB_DIR = angleOf(GRIP, TIP)
const along = (k: number, o: number) => add(add(GRIP, polar(CLUB_LEN * k, CLUB_DIR)), polar(o, CLUB_DIR + 90))
const clubRadius = (k: number) => 3.6 + 7.4 * (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, (k - 0.28) / 0.36)))) / 2
const CLUB_KS = samples(30).map((u) => -0.1 + 1.1 * u)
const HEAD_KS = samples(20).map((u) => 0.37 + 0.6 * u)
const run = (ks: number[], o: (k: number) => number) => ks.map((k) => pt(along(k, o(k)))).join('L')
const band = (ks: number[], o0: number, o1: number) => `M${run(ks, (k) => o0 * clubRadius(k))}L${run([...ks].reverse(), (k) => o1 * clubRadius(k))}Z`
const CLUB = `M${run(CLUB_KS, clubRadius)}L${pt(along(1.012, 8.2))}L${pt(along(1.024, 0))}L${pt(along(1.012, -8.2))}L${run([...CLUB_KS].reverse(), (k) => -clubRadius(k))}Z`
const CLUB_LIGHT = band(HEAD_KS, -0.88, -0.38)
const CLUB_DARK = band(HEAD_KS, 0.45, 1)
const FACETS = [-0.42, 0.45].map((o) => `M${run(HEAD_KS, (k) => o * clubRadius(k))}`).join('')
const GRAIN = [-0.65, -0.12, 0.25, 0.72].map((o, i) => `M${run(HEAD_KS.slice(2, 18), (k) => (o + 0.07 * Math.sin(k * 38 + i * 2)) * clubRadius(k))}`).join('')
// Aros de ferro: na base da cabeça e na ponta, com rebites e um fio de brilho.
const RINGS = [0.335, 0.962].map((k) => ({
  d: `M${pt(along(k, clubRadius(k) + 1))}L${pt(along(k + 0.036, clubRadius(k) + 1))}L${pt(along(k + 0.036, -clubRadius(k) - 1))}L${pt(along(k, -clubRadius(k) - 1))}Z`,
  shine: `M${pt(along(k + 0.012, -clubRadius(k)))}L${pt(along(k + 0.012, clubRadius(k)))}`,
  rivets: [-0.55, 0, 0.55].map((o) => along(k + 0.018, o * clubRadius(k))),
}))
const CAP_SPIKE = `M${pt(along(1.018, 3))}L${pt(along(1.09, 0))}L${pt(along(1.018, -3))}Z`
const SPIKES = [0.42, 0.51, 0.6, 0.69, 0.78, 0.87].flatMap((k, row) => [1, -1].map((s, i) => {
  const [a, m, b] = [along(k - 0.026, s * clubRadius(k)), along(k, s * clubRadius(k)), along(k + 0.026, s * clubRadius(k))]
  const faces = (h: number) => {
    const tip = along(k, s * (clubRadius(k) + h))
    return [`M${pt(a)}L${pt(tip)}L${pt(m)}Z`, `M${pt(m)}L${pt(tip)}L${pt(b)}Z`]
  }
  return { lost: noise(row * 7 + i) > 0.7, whole: faces(6.5), stub: faces(2) }
}))
// Cravos em pirâmide vistos de frente, entre as fileiras de espigões.
const STUDS = [0.465, 0.555, 0.645, 0.735, 0.825, 0.915].flatMap((k, i) => (i % 2 ? [0] : [-0.5, 0.5]).map((f) => {
  const o = f * clubRadius(k)
  const [n, e, s, w, c] = [along(k + 0.02, o), along(k, o + 2.3), along(k - 0.02, o), along(k, o - 2.3), along(k, o)]
  return { body: `M${pt(n)}L${pt(e)}L${pt(s)}L${pt(w)}Z`, light: `M${pt(w)}L${pt(n)}L${pt(c)}Z`, dark: `M${pt(c)}L${pt(e)}L${pt(s)}Z` }
}))
// Couro do cabo em tiras diagonais; o meio fica sob a mão.
const WRAP = samples(11).map((u) => -0.08 + 0.36 * u).map((k) => ({
  d: `M${pt(along(k, 3.9))}L${pt(along(k + 0.022, 3.9))}L${pt(along(k + 0.042, -3.9))}L${pt(along(k + 0.02, -3.9))}Z`,
  edge: `M${pt(along(k + 0.003, 3.4))}L${pt(along(k + 0.023, -3.4))}`,
}))
const POMMEL = along(-0.12, 0)
const POMMEL_RING = `M${pt(along(-0.1, 4.6))}L${pt(along(-0.085, 4.6))}L${pt(along(-0.085, -4.6))}L${pt(along(-0.1, -4.6))}Z`
const IRON = '#5C5C64'

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
// Ponto no osso a→b em t, afastado o do eixo (o > 0 para a frente, o lado de side = 1).
const beside = (a: Pt, b: Pt, t: number, o: number) => add(lerp(a, b, t), polar(o, angleOf(a, b) + 90))
/** Ventre de músculo saltando da cápsula do osso a→b entre t0 e t1: borda r até o pico r + h, base para dentro. */
const bulge = (a: Pt, b: Pt, t0: number, t1: number, r: number, h: number) =>
  `M${pt(beside(a, b, t0, r - 3 * Math.sign(r)))}Q${pt(beside(a, b, (t0 + t1) / 2, r + 2 * h * Math.sign(r)))} ${pt(beside(a, b, t1, r - 3 * Math.sign(r)))}Q${pt(beside(a, b, (t0 + t1) / 2, r - 9 * Math.sign(r)))} ${pt(beside(a, b, t0, r - 3 * Math.sign(r)))}Z`
const groove = (a: Pt, b: Pt, t0: number, t1: number, o: number, bow: number) =>
  `M${pt(beside(a, b, t0, o))}Q${pt(beside(a, b, (t0 + t1) / 2, o + bow))} ${pt(beside(a, b, t1, o))}`

/**
 * Braço musculoso: cápsulas de úmero e antebraço com deltoide, bíceps, tríceps e o ventre do antebraço saltando do
 * contorno, e os sulcos entre eles. front é o lado do bíceps (1 ou -1, conforme o braço aponta).
 */
function arm(shoulder: Pt, elbow: Pt, wrist: Pt, front: number) {
  const f = front
  return {
    upper: [
      capsule(shoulder, elbow, 13.5, 10.5),
      bulge(shoulder, elbow, 0.3, 0.88, f * 11, 4.5),
      bulge(shoulder, elbow, 0.12, 0.78, -f * 12, 4),
      smooth([beside(shoulder, elbow, -0.22, 0), beside(shoulder, elbow, 0.1, f * 17), beside(shoulder, elbow, 0.5, f * 9), beside(shoulder, elbow, 0.42, -f * 14), beside(shoulder, elbow, 0.05, -f * 15)]),
    ],
    upperLines: `M${pt(beside(shoulder, elbow, 0.52, f * 10))}Q${pt(beside(shoulder, elbow, 0.36, 0))} ${pt(beside(shoulder, elbow, 0.46, -f * 12))}${groove(shoulder, elbow, 0.5, 0.95, -f * 2, f * 3)}`,
    lower: [capsule(elbow, wrist, 11, 7.5), bulge(elbow, wrist, 0.05, 0.6, -f * 9.5, 3.2), bulge(elbow, wrist, 0.08, 0.5, f * 9, 2.4)],
    lowerLines: `${groove(elbow, wrist, 0.08, 0.7, f * 1.5, -f * 2.5)}${groove(elbow, wrist, -0.05, 0.12, f * 8, -f * 4)}`,
  }
}
const NEAR_WRIST = along(0.05, 13)
/**
 * Perna musculosa na posição de repouso (reta, do quadril para baixo; frente à esquerda): coxa com quadríceps na
 * frente e posteriores atrás, joelho redondo com a borda da patela, canela com a panturrilha saltando atrás e o
 * tibial na frente, tornozelo marcado e pé grande de calcanhar alto, peito do pé e três dedos de duas falanges
 * deitados no chão (o da frente por cima dos outros dois), com garras.
 */
function legShapes(hip: Pt) {
  const knee = add(hip, [0, THIGH])
  const ankle = add(knee, [0, SHIN])
  const at = (dx: number, dy: number) => add(ankle, [dx * FOOT, dy * FOOT])
  const toes = ([[[-11, 1], [-15.5, 0.6], [-19, 1.8], 2.6], [[-12, 2.5], [-17.5, 2.2], [-21.5, 3.4], 3], [[-13, 4.5], [-19, 5], [-23.5, 6.2], 3.4]] as const)
    .map(([b, m, t, r]) => {
      const [base, mid, tip] = [at(b[0], b[1]), at(m[0], m[1]), at(t[0], t[1])]
      const dir = angleOf(mid, tip)
      return {
        bones: [capsule(base, mid, r, r * 0.88), capsule(mid, tip, r * 0.88, r * 0.74)],
        claw: `M${pt(add(tip, polar(r * 0.7, dir - 90)))}L${pt(add(tip, polar(5, dir + 22)))}L${pt(add(tip, polar(r * 0.7, dir + 90)))}Z`,
      }
    })
  return {
    knee,
    ankle,
    thigh: [capsule(hip, knee, 20.5, 14.5), bulge(hip, knee, 0.15, 0.8, 17.5, 4.5), bulge(hip, knee, 0.1, 0.72, -18.5, 4)],
    thighLines: `${groove(hip, knee, 0.35, 0.9, -3, 3)}M${pt(beside(hip, knee, 0.7, 15))}Q${pt(beside(hip, knee, 0.9, 10))} ${pt(beside(hip, knee, 0.84, 4))}` +
      `M${pt(beside(hip, knee, 0.86, 10))}Q${pt(beside(hip, knee, 1.02, 14))} ${pt(beside(hip, knee, 1.12, 8))}`,
    shin: [capsule(knee, ankle, 14.5, 9.5), bulge(knee, ankle, 0.1, 0.62, -13, 5.5)],
    shinLines: `${groove(knee, ankle, 0.15, 0.6, -6, -3)}${groove(knee, ankle, 0.25, 0.8, 7, 1)}M${pt(at(-3.5, -1))}q3.5 -3.5 7 0`,
    foot: smooth([at(-6, -4), at(5, -6), at(10, -1), at(11, 5), at(8, 8), at(-12, 8), at(-15, 4), at(-12, 0)]),
    toes,
  }
}
const NEAR_LEG = legShapes(NEAR_HIP)
const FAR_LEG = legShapes(FAR_HIP)
const FAR_ELBOW = add(FAR_SHOULDER, [0, UPPER_ARM])
const FAR_WRIST = add(FAR_ELBOW, [0, FOREARM])
const FAR_ARM = arm(FAR_SHOULDER, FAR_ELBOW, FAR_WRIST, 1)
const NEAR_ARM = arm(NEAR_SHOULDER, NEAR_ELBOW, NEAR_WRIST, 1)
const FALLEN_ARM = arm(NEAR_SHOULDER, [120, 100], [110, 124], 1)
const KNEEL_ELBOW = add(NEAR_SHOULDER, [0, UPPER_ARM])
const KNEEL_WRIST = add(KNEEL_ELBOW, [0, FOREARM])
const KNEEL_ARM = arm(NEAR_SHOULDER, KNEEL_ELBOW, KNEEL_WRIST, 1)
// Com o tronco deitado, o ombro de lá fica alto demais para o braço alcançar o chão: de quatro ele é desenhado mais
// longo (fica quase todo atrás do peito; só o antebraço e a mão aparecem).
const KNEEL_FAR_ELBOW = add(FAR_SHOULDER, [0, 37])
const KNEEL_FAR_WRIST = add(KNEEL_FAR_ELBOW, [0, 36])
const KNEEL_FAR_ARM = arm(FAR_SHOULDER, KNEEL_FAR_ELBOW, KNEEL_FAR_WRIST, 1)

// Mão esquerda (a de cá, num oni de perfil para a esquerda) fechada no cabo, vista pelo dorso: o dorso cobre o cabo
// do punho até a fileira de nós, os tendões correm para cada nó, as falanges de cima dobram para trás do cabo e o
// polegar fica por trás do cabo. O cabo sai acima e abaixo da mão.
const GRIP_KS = [0.165, 0.118, 0.071, 0.024]
const GRIP_FIST = [
  ...GRIP_KS.map((k) => capsule(along(k, -4), along(k + 0.008, -10), 3.2, 2.8)),
  smooth([along(-0.03, 9), along(-0.035, -1), along(-0.01, -6), along(0.1, -7), along(0.19, -6), along(0.215, 0), along(0.2, 9), along(0.12, 14), along(0.02, 13)]),
]
const GRIP_LINES = GRIP_KS.slice(0, 3).map((k) => `M${pt(along(k - 0.0235, -6.5))}L${pt(along(k - 0.0235, -11))}`).join('') +
  GRIP_KS.map((k) => `M${pt(along(0.09, 12))}Q${pt(along((k + 0.09) / 2, 4))} ${pt(along(k, -3))}`).join('')
const GRIP_KNUCKLES = GRIP_KS.map((k) => `M${pt(along(k - 0.016, -5))}Q${pt(along(k, -8))} ${pt(along(k + 0.016, -5))}`).join('')
// O polegar fica do lado da palma: dá a volta por trás do cabo e só a base aparece na borda do indicador.
const GRIP_THUMB = [capsule(along(0.16, 5), along(0.235, -3), 4.6, 3.4)]
// Mão direita (a de lá) solta, levemente virada para mostrar a palma (local: punho na origem, apontando para baixo,
// frente à esquerda): palma com as linhas, polegar à frente e quatro dedos de três falanges abertos em leque, do
// indicador, na frente, ao mínimo, menor, atrás.
type FingerSpec = { base: Pt; dir: number; lens: number[]; radii: number[]; curl: number[] }
const THUMB: FingerSpec = { base: [-6, 4], dir: 125, lens: [5, 4], radii: [3, 2.5], curl: [-6, -10] }
const FINGERS: FingerSpec[] = [0, 1, 2, 3].map((i) => ({
  base: [-4.2 + i * 2.8, 11 - Math.abs(i - 1.5) * 0.6],
  dir: 99 - i * 6,
  lens: [5.5, 4, 3.2].map((l) => l * (i === 3 ? 0.8 : i === 0 ? 0.92 : 1)),
  radii: [2.6, 2.3, 1.9],
  curl: [3, 7, 5],
}))
const PALM = smooth([[-6, 0], [5, 0], [7, 6], [6, 12], [0, 13.5], [-6, 12], [-7.5, 6]])
const PALM_LINES = 'M-5 6q5 3 10 1M-4 9.5q4 1.5 8 0M-2 2q-2 5 -1 9'
/**
 * Mão espalmada no chão, de perfil (local: punho na origem, dedos para a esquerda, chão em y = 9): o dorso desce em
 * cúpula do punho aos nós, a base da palma assenta no chão e os quatro dedos se deitam nele, do indicador, atrás, ao
 * mínimo, mais curto, na frente; o polegar fica do outro lado, quase todo escondido.
 */
const FLAT_DORSUM = smooth([[5, -7], [-6, -8], [-15, -3.5], [-19, 3], [-18, 9], [-4, 9], [4, 6]])
const FLAT_THUMB = [capsule([-6, 4], [-12, 7.5], 3, 2.6), capsule([-12, 7.5], [-17, 8.2], 2.6, 2.1)]
const FLAT_FINGERS = [0, 1, 2, 3].map((i) => {
  // Só a primeira falange desce do nó; as outras duas deitam no chão (centro a um raio dele).
  const joints: Pt[] = [[-15 + i * 1.2, -0.5 + i * 1.2], [-21.5 + i * 2, 5.6], [-27 + i * 2.8, 6.4], [-31 + i * 3.4, 6.8]]
  const tip = joints[3]
  return {
    bones: [0, 1, 2].map((k) => capsule(joints[k], joints[k + 1], [3.4, 2.9, 2.6][k], [2.9, 2.6, 2.2][k])),
    claw: `M${pt(add(tip, [-1.2, -1.4]))}L${pt(add(tip, [-4.6, 2]))}L${pt(add(tip, [-1, 2.1]))}Z`,
  }
})
const FLAT_LINES = 'M2 -3.5Q-5 -4 -12 -1.5M1 -1Q-5 -1.5 -12.5 1M-3 7.5q4 1 7 -1'
const FLAT_KNUCKLES = 'M-17 -2.5q2 -2.5 4 -0.5M-16 0.5q2 -2.5 4 -0.5'

const LOIN_TOP = 119
// Barra de pelo em tufos arredondados; rasgada, um tufo some.
const loincloth = (torn: boolean) => {
  const hem = Array.from({ length: 6 }, (_, i) => {
    const x = 156 - ((i + 1) * 52) / 6
    const y = torn && i === 2 ? 126 : 130 + (i % 2) * 3
    return `Q${(x + 52 / 12).toFixed(1)} ${y + 8} ${x.toFixed(1)} ${y}`
  }).join('')
  return `M104 ${LOIN_TOP}L156 ${LOIN_TOP}L156 130${hem}Z`
}
const STRIPES = [109, 118, 127, 136, 145, 152].map((x, i) => `M${x} ${LOIN_TOP + 4}q${i % 2 ? 4 : -3} 5 0 ${8 + (i % 3) * 2}`).join('')

/** Parte do corpo com contorno único: o contorno de todas as peças por baixo, o preenchimento e o volume por cima. */
function Part({ d, fill, sw = 2.4 }: { d: string[]; fill: string; sw?: number }) {
  return (
    <g>
      {d.map((p) => <path key={`o${p}`} d={p} fill={EDGE} stroke={EDGE} strokeWidth={sw} strokeLinejoin="round" />)}
      {d.map((p) => <path key={`f${p}`} d={p} fill={fill} />)}
      {d.map((p) => <path key={`s${p}`} d={p} fill="url(#oni-shade)" />)}
    </g>
  )
}

const Lines = ({ d }: { d: string }) => <path d={d} fill="none" stroke={SHADE} strokeWidth={1.2} strokeLinecap="round" opacity={0.75} />

/**
 * Dedo em cadeia: cada falange gira na junta com a anterior (grupos aninhados) e a unha em garra acompanha a última.
 * Vivo, o dedo abre e fecha um pouco no ritmo do passo.
 */
function Finger({ spec, fill, dur }: { spec: FingerSpec; fill: string; dur: string | null }) {
  const joints = spec.lens.reduce((ps, l) => [...ps, add(ps[ps.length - 1], polar(l, spec.dir))], [spec.base])
  const tip = joints[joints.length - 1]
  const chain = (i: number): JSX.Element => {
    const [x, y] = joints[i]
    const last = i === spec.lens.length - 1
    return (
      <g transform={`rotate(${spec.curl[i]} ${x} ${y})`}>
        {dur && <Turn values={samples(24).map((t) => `${(spec.curl[i] * (1 + 0.35 * Math.sin(2 * Math.PI * t))).toFixed(1)} ${x} ${y}`).join(';')} dur={dur} />}
        <Part d={[capsule(joints[i], joints[i + 1], spec.radii[i], spec.radii[i + 1] ?? spec.radii[i] * 0.85)]} fill={fill} sw={1.4} />
        {last ? <path d={`M${pt(add(tip, polar(1.6, spec.dir + 90)))}L${pt(add(tip, polar(4.5, spec.dir + 28)))}L${pt(add(tip, polar(1.6, spec.dir - 90)))}Z`} fill="#EDE3CC" stroke={EDGE} strokeWidth={0.5} /> : chain(i + 1)}
      </g>
    )
  }
  return chain(0)
}

function OpenHand({ at, dir, fill, palm, dur }: { at: Pt; dir: number; fill: string; palm: string; dur: string | null }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) rotate(${dir - 90}) scale(1.25)`}>
      <Part d={[capsule([0, -4], [0, 4], 6.5, 6.5)]} fill={fill} />
      <Part d={[PALM]} fill={palm} />
      <path d={PALM_LINES} fill="none" stroke={SHADE} strokeWidth={0.8} opacity={0.8} />
      {[...FINGERS].reverse().map((f) => <Finger key={f.base[0]} spec={f} fill={palm} dur={dur} />)}
      <Finger spec={THUMB} fill={palm} dur={dur} />
    </g>
  )
}

function FlatHand({ at, turn, fill }: { at: Pt; turn: number; fill: string }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) rotate(${turn}) scale(1.25)`}>
      <Part d={FLAT_THUMB} fill={fill} sw={1.4} />
      <Part d={[FLAT_DORSUM]} fill={fill} />
      <Lines d={FLAT_LINES} />
      <path d={FLAT_KNUCKLES} fill="none" stroke="#F0A088" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
      {FLAT_FINGERS.map(({ bones, claw }) => (
        <g key={claw}>
          <Part d={bones} fill={fill} sw={1.4} />
          <path d={claw} fill="#EDE3CC" stroke={EDGE} strokeWidth={0.5} />
        </g>
      ))}
    </g>
  )
}

function GripHand({ fill }: { fill: string }) {
  return (
    <g>
      <Part d={GRIP_FIST} fill={fill} />
      <Lines d={GRIP_LINES} />
      <path d={GRIP_KNUCKLES} fill="none" stroke="#F0A088" strokeWidth={1} strokeLinecap="round" opacity={0.55} />
    </g>
  )
}

// Giro de junta ao longo do ciclo (SMIL), em sincronia com o fundo.
const Turn = ({ values, dur }: { values: string; dur: string }) =>
  <animateTransform attributeName="transform" type="rotate" values={values} dur={dur} repeatCount="indefinite" />

function Club({ s }: { s: number }) {
  return (
    <g>
      {SPIKES.map((p) => (s >= 2 && p.lost ? p.stub : p.whole)).map(([light, dark]) => (
        <g key={light} stroke={EDGE} strokeWidth={0.7} strokeLinejoin="round">
          <path d={light} fill="#B8ACA4" />
          <path d={dark} fill="#5E524C" />
        </g>
      ))}
      <path d={CAP_SPIKE} fill="#8A8A92" stroke={EDGE} strokeWidth={0.8} strokeLinejoin="round" />
      <circle cx={POMMEL[0]} cy={POMMEL[1]} r={4.8} fill={IRON} stroke={EDGE} strokeWidth={1.4} />
      <circle cx={POMMEL[0] - 1.3} cy={POMMEL[1] - 1.3} r={1.5} fill="#C8C8D0" opacity={0.6} />
      <path d={CLUB} fill="#5A3626" stroke={EDGE} strokeWidth={1.7} strokeLinejoin="round" />
      <path d={CLUB_LIGHT} fill="#A0705A" opacity={0.4} />
      <path d={CLUB_DARK} fill="#120806" opacity={0.4} />
      <path d={GRAIN} fill="none" stroke="#2A140C" strokeWidth={0.6} opacity={0.6} />
      <path d={FACETS} fill="none" stroke="#1C0C06" strokeWidth={0.8} opacity={0.7} />
      {WRAP.map(({ d, edge }) => (
        <g key={d}>
          <path d={d} fill="#3A2216" stroke={EDGE} strokeWidth={0.5} />
          <path d={edge} stroke="#9A7656" strokeWidth={0.5} opacity={0.6} />
        </g>
      ))}
      <path d={POMMEL_RING} fill={IRON} stroke={EDGE} strokeWidth={0.8} />
      {RINGS.map(({ d, shine, rivets }) => (
        <g key={d}>
          <path d={d} fill={IRON} stroke={EDGE} strokeWidth={1} />
          <path d={shine} stroke="#C8C8D0" strokeWidth={0.7} opacity={0.7} />
          {rivets.map(([x, y]) => <circle key={x} cx={x} cy={y} r={0.9} fill="#2A2A30" />)}
        </g>
      ))}
      {STUDS.map(({ body, light, dark }) => (
        <g key={body}>
          <path d={body} fill="#7A7A82" stroke={EDGE} strokeWidth={0.5} />
          <path d={light} fill="#D0D0D8" opacity={0.8} />
          <path d={dark} fill="#2A2A30" opacity={0.6} />
        </g>
      ))}
      {s >= 2 && <path d={`M${pt(along(0.55, 8))}L${pt(along(0.62, 2))}L${pt(along(0.68, 6))}L${pt(along(0.78, -4))}`} fill="none" stroke="#120806" strokeWidth={1.2} />}
    </g>
  )
}

function Leg({ hip, fill, moves, dur, s }: { hip: Pt; fill: string; moves: ReturnType<typeof gait>['near'] | null; dur: string; s: number }) {
  const leg = hip === NEAR_HIP ? NEAR_LEG : FAR_LEG
  return (
    <g>
      {moves && <Turn values={moves.thigh} dur={dur} />}
      <g>
        {moves && <Turn values={moves.shin} dur={dur} />}
        <g>
          {moves && <Turn values={moves.foot} dur={dur} />}
          {leg.toes.map(({ bones, claw }, i) => (
            <g key={claw}>
              {i === 2 && <Part d={[leg.foot]} fill={fill} />}
              <Part d={bones} fill={fill} sw={1.4} />
              <path d={claw} fill="#EDE3CC" stroke={EDGE} strokeWidth={0.5} />
            </g>
          ))}
        </g>
        <Part d={leg.shin} fill={fill} />
        <Lines d={leg.shinLines} />
      </g>
      <Part d={leg.thigh} fill={fill} />
      <Lines d={leg.thighLines} />
      {s >= 1 && hip === NEAR_HIP && <path d={`M${hip[0] - 12} ${hip[1] + 10}l12 8`} stroke={BLOOD} strokeWidth={2.4} strokeLinecap="round" />}
    </g>
  )
}

// Ponto onde a ponta do kanabō bate no chão na pancada (pose do impacto no index.css).
const IMPACT: Pt = [2, GROUND]
const CRACKS = ['l-9 3l-7 -1l-8 4', 'l6 4l9 0l5 4', 'l-2 5l-6 4', 'l14 -1l8 2'].map((c) => `M${pt(IMPACT)}${c}`).join('')
const ROCKS = [[-26, -30], [-12, -42], [6, -46], [20, -34], [34, -20], [-38, -14]].map(([dx, dy], i) => ({ dx, dy, d: `M${IMPACT[0] + i - 3} ${GROUND - 2}l2.5 -2.2l2.6 0.8l0.6 2.4l-2.2 1.6l-2.8 -0.6Z` }))

const DRAG_DUST = [0, 1, 2].map((i) => ({ cx: 168 + i * 4, r: 3 + i, delay: i / 3 }))

/** Pancada no chão: onda de choque, poeira subindo, rachaduras e pedras voando do ponto do impacto (CSS, uma vez). */
function Impact() {
  return (
    <g className="oni-impact">
      <ellipse className="oni-shock" cx={IMPACT[0]} cy={GROUND} rx={40} ry={7} fill="none" stroke="#E8D8B8" strokeWidth={2} />
      <path className="oni-crack" d={CRACKS} fill="none" stroke={EDGE} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      {[[-30, 11, 0], [-14, 16, 1], [4, 18, 2], [20, 15, 3], [34, 10, 4]].map(([dx, r, i]) => (
        <circle key={i} className="oni-dust" cx={IMPACT[0] + dx} cy={GROUND - r * 0.6} r={r} fill="url(#oni-dust)" style={{ '--i': i } as CSSProperties} />
      ))}
      {ROCKS.map(({ dx, dy, d }) => (
        <path key={d} className="oni-rock" d={d} fill="#5A4A3E" stroke={EDGE} strokeWidth={0.6} style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
      ))}
    </g>
  )
}

function Hair({ layer, fill, live, edge }: { layer: ReturnType<typeof locks>; fill: string; live: boolean; edge?: boolean }) {
  return (
    <g fill={fill} stroke={edge ? EDGE : undefined} strokeWidth={0.7} strokeLinejoin="round">
      {layer.map(({ frames, dur }) => (
        <path key={frames[0]} d={frames[0]}>
          {live && <animate attributeName="d" values={frames.join(';')} dur={`${dur.toFixed(2)}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}

/**
 * Oni da batalha, alternativa ao dragão com o mesmo contrato: brutamontes vermelho de tronco em V, chifres, presas,
 * juba castanha, tanga de pele de tigre e kanabō apoiado no ombro. Caminha para a esquerda sem sair do lugar: o chão
 * e as colinas rolam para trás, as pernas acompanham junta a junta (o pé de apoio não desliza) e o cabelo ondula ao
 * vento. Até 50% anda em pé; abaixo disso, curvado e mais lento, arrasta o kanabō pela cabeça no chão; abaixo de 25%
 * fica parado de quatro, ofegando, com o kanabō largado à frente. De tempos em tempos (cada vez mais espaçado) e a cada ataque,
 * enquanto ainda está de pé, para, arma o kanabō atrás da cabeça e o crava no chão à frente, levantando poeira e pedras;
 * de quatro, só se lança num tranco. A cada faixa: cortes (≤75%), chifre quebrado, espigões arrancados, kanabō rachado,
 * tanga rasgada e sangue (≤50%), olho fechando (≤25%); derrotado, para, tomba de costas e larga o kanabō.
 */
export function Oni({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const skin = SKIN[s]
  const far = FAR_SKIN[s]
  const g = GAITS[s]
  const dur = `${CYCLE[s]}s`
  const step = (GAITS[0] ?? gait(1)).step
  const hair = s === 4 ? FALLEN_LOCKS : HAIR_LOCKS
  const fingers = g ? dur : null
  // De quatro, o braço de lá é o longo e a mão fica espalmada no chão (FlatHand desfaz os giros do braço e do tronco).
  const farArm = s === 3 ? KNEEL_FAR_ARM : FAR_ARM
  const head = `translate(${NECK[0]} ${NECK[1]}) rotate(${HEAD_TILT[s]}) scale(0.8)`
  const svg = useRef<SVGSVGElement>(null)
  const [slam, setSlam] = useState(0)
  // Bate o kanabō no chão de tempos em tempos, cada vez mais espaçado, e sempre que ataca.
  useEffect(() => {
    if (STILL || SLAM_EVERY[s] === 0) return
    const t = setInterval(() => setSlam((n) => n + 1), SLAM_EVERY[s] * 1000)
    return () => clearInterval(t)
  }, [s])
  useEffect(() => {
    if (event?.kind === 'attack' && s < 3) setSlam((n) => n + 1)
  }, [event])
  useEffect(() => {
    if (STILL) svg.current?.pauseAnimations()
  }, [s])
  // Durante a pancada a caminhada (SMIL) congela: ele para, bate e volta a andar.
  useEffect(() => {
    const el = svg.current
    if (slam === 0 || el == null || STILL) return
    el.pauseAnimations()
    const t = setTimeout(() => el.unpauseAnimations(), SLAM_MS)
    return () => {
      clearTimeout(t)
      el.unpauseAnimations()
    }
  }, [slam])

  // Braço de cá com o kanabō, por cima de tudo.
  const nearArm = (
    <g className="oni-hunch">
      <g className="oni-swing">
        <g>
          <g className="oni-elbow">
            <Part d={NEAR_ARM.lower} fill={skin} />
            <Lines d={NEAR_ARM.lowerLines} />
          </g>
          <Part d={NEAR_ARM.upper} fill={skin} />
          <Lines d={NEAR_ARM.upperLines} />
          {/* Mão e kanabō seguem o antebraço por cima do braço: o mesmo giro de cotovelo, em outro grupo. */}
          <g className="oni-elbow">
            <g className="oni-wrist">
              <Part d={GRIP_THUMB} fill={skin} sw={1.8} />
              <Club s={s} />
              <GripHand fill={skin} />
            </g>
          </g>
        </g>
      </g>
    </g>
  )

  return (
    <svg ref={svg} className={`oni s${s} ${s === 4 ? 'dead' : ''}`} viewBox="-95 -17 470 238" role="img" aria-label={`Oni com ${hp} de ${max} pontos de vida`}>
      <defs>
        <linearGradient id="oni-shade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC0A0" stopOpacity={0.22} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
        </linearGradient>
        <linearGradient id="oni-horn" x1="0" y1="1" x2=".25" y2="0">
          <stop offset="0" stopColor="#5A4226" />
          <stop offset=".3" stopColor="#A2845A" />
          <stop offset=".7" stopColor="#E2D2A8" />
          <stop offset="1" stopColor="#F0E6C8" />
        </linearGradient>
        <radialGradient id="oni-dust">
          <stop offset="0" stopColor="#C8B89C" stopOpacity={0.95} />
          <stop offset=".55" stopColor="#B8A88C" stopOpacity={0.7} />
          <stop offset="1" stopColor="#C8B89C" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="oni-eye" cx=".45" cy=".5" r=".6">
          <stop offset="0" stopColor="#FFF4A8" />
          <stop offset=".55" stopColor="#FFB21E" />
          <stop offset="1" stopColor="#B83A0C" />
        </radialGradient>
      </defs>

      <g key={s} fill="currentColor">
        <path d={hills(step)} opacity={0.06}>
          {g && g.step > 0 && <animateTransform attributeName="transform" type="translate" values={`0 0;${step} 0`} dur={`${CYCLE[s] * 4}s`} repeatCount="indefinite" />}
        </path>
        <path d={`M-95 ${GROUND}H375`} stroke="currentColor" strokeWidth={0.8} opacity={0.3} />
        <path d={ground(step)} opacity={0.22} stroke="currentColor" strokeWidth={0.6}>
          {g && g.step > 0 && <animateTransform attributeName="transform" type="translate" values={`0 0;${g.step.toFixed(1)} 0`} dur={dur} repeatCount="indefinite" />}
        </path>
      </g>
      <ellipse cx={s === 4 ? 150 : 130} cy={GROUND + 1} rx={s === 4 ? 90 : 62} ry="4" fill="#000000" opacity={0.3} />
      {s === 3 && (
        <g className="oni-dropped">
          <g transform={`translate(32 ${GROUND - 4}) rotate(${186 - CLUB_DIR}) translate(${-GRIP[0]} ${-GRIP[1]})`}><Club s={s} /></g>
        </g>
      )}
      {s === 4 && <g transform={`translate(30 ${GROUND - 4}) rotate(${-CLUB_DIR - 6}) translate(${-GRIP[0]} ${-GRIP[1]})`}><Club s={s} /></g>}

      <g key={`${s}-${event?.id}`} className={event?.kind}>
        <g key={slam} className={slam > 0 && s < 3 ? 'slam' : undefined}>
          {s === 2 && g && DRAG_DUST.map(({ cx, r, delay }) => (
            <circle key={cx} className="oni-drag-dust" cx={cx} cy={GROUND - r} r={r} fill="url(#oni-dust)" opacity={0}>
              <animate attributeName="opacity" values="0;0.8;0" dur={dur} begin={`${delay * CYCLE[s]}s`} repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="translate" values={`0 0;${(g.step * 0.6).toFixed(1)} -3`} dur={dur} begin={`${delay * CYCLE[s]}s`} repeatCount="indefinite" />
            </circle>
          ))}
          <g className="oni-pose">
            <g>
              {g && <animateTransform attributeName="transform" type="translate" values={g.body} dur={dur} repeatCount="indefinite" />}
              <g className="oni-hunch">
                <g transform={head}>
                  <Hair layer={hair[0]} fill={HAIR[0]} live={!!g} edge />
                </g>
                <g>
                  {g && <Turn values={g.shoulder} dur={dur} />}
                  <g>
                    {g && <Turn values={g.elbow} dur={dur} />}
                    <Part d={farArm.lower} fill={far} />
                    <Lines d={farArm.lowerLines} />
                    {s === 3 ? <FlatHand at={KNEEL_FAR_WRIST} turn={2} fill={far} /> : <OpenHand at={FAR_WRIST} dir={90} fill={far} palm={PALM_SKIN[s]} dur={fingers} />}
                  </g>
                  <Part d={farArm.upper} fill={far} />
                  <Lines d={farArm.upperLines} />
                </g>
              </g>
              <Leg hip={FAR_HIP} fill={far} moves={g?.far ?? null} dur={dur} s={s} />

              <g className="oni-hunch">
                <Part d={[TORSO]} fill={skin} />
                <path d={MUSCLE_LINES} fill="none" stroke={SHADE} strokeWidth={1.3} strokeLinecap="round" opacity={0.75} />
                <Part d={[OBLIQUE]} fill={skin} sw={1.5} />
                <Part d={ABS} fill={skin} sw={1.3} />
                <Part d={[PEC]} fill={skin} sw={1.6} />
                {s >= 1 && <path d="M96 84l18 16M104 80l16 15M142 90l8 14" stroke={BLOOD} strokeWidth={2.4} strokeLinecap="round" />}
                {s >= 2 && <path d="M112 100q2 7 -1 11q-3 -4 1 -11ZM118 95q2 6 -1 10q-3 -4 1 -10Z" fill={BLOOD} />}
              </g>

              {s === 3 && (
                <g className="oni-hunch">
                  <g transform={`rotate(92 ${NEAR_SHOULDER[0]} ${NEAR_SHOULDER[1]})`}>
                    <Part d={KNEEL_ARM.lower} fill={skin} />
                    <Lines d={KNEEL_ARM.lowerLines} />
                    <FlatHand at={KNEEL_WRIST} turn={-20} fill={skin} />
                    <Part d={KNEEL_ARM.upper} fill={skin} />
                    <Lines d={KNEEL_ARM.upperLines} />
                  </g>
                </g>
              )}
              <Leg hip={NEAR_HIP} fill={skin} moves={g?.near ?? null} dur={dur} s={s} />
              <g className="oni-pelvis">
                <path d={loincloth(s >= 2)} fill="#D9902E" stroke={EDGE} strokeWidth={1.4} strokeLinejoin="round" />
                <path d={STRIPES} fill="none" stroke="#2A1A0C" strokeWidth={2.2} strokeLinecap="round" />
                <path d={`M102 ${LOIN_TOP - 3}H158V${LOIN_TOP + 3}H102Z`} fill="#D8C8A0" stroke={EDGE} strokeWidth={1} />
              </g>

              <g className="oni-hunch">
                <g transform={head}>
                  <Horn shapes={FAR_HORN} skin={skin} far s={s} />
                  <Part d={[JAW]} fill={skin} />
                  <Part d={[SKULL]} fill={skin} />
                  <path d={MOUTH} fill="#2A0504" />
                  <path d={TONGUE} fill="#7A1E22" />
                  <path d={LOWER_TEETH} fill="#EFE4CC" stroke={EDGE} strokeWidth={0.4} />
                  <path d={UPPER_TEETH} fill="#F4EAD2" stroke={EDGE} strokeWidth={0.4} />
                  <path d={TUSKS} fill="#EDE0C0" stroke={EDGE} strokeWidth={1} />
                  <path d={WRINKLES} fill="none" stroke={SHADE} strokeWidth={1.1} strokeLinecap="round" />
                  <path d={SOCKET} fill="#1A0403" />
                  {s < 3 && <path d={EYE} fill="url(#oni-eye)" />}
                  {s < 3 && <path d={PUPIL} fill="#120402" />}
                  {s === 3 && <path d={SQUINT} fill="url(#oni-eye)" />}
                  {s === 4 && <path d="M-34 -22q6 2.5 13 -0.5" stroke="#C88070" strokeWidth={1.1} fill="none" />}
                  <path d={BROW} fill={SHADE} stroke={EDGE} strokeWidth={0.8} />
                  <path d={BROW_HAIR} fill={HAIR[0]} />
                  <ellipse cx="-43.5" cy="-12.6" rx="2" ry="1.1" fill="#1A0403" />
                  <path d="M4 -22L19 -32L12 -18C10 -13 6 -12 4 -14Z" fill={skin} stroke={EDGE} strokeWidth={1.4} />
                  <circle cx="8" cy="-8" r="2.6" fill="none" stroke="#D8B040" strokeWidth={1.3} />
                  <Hair layer={hair[1]} fill={HAIR[1]} live={!!g} edge />
                  <Hair layer={hair[2]} fill={HAIR[2]} live={!!g} />
                  <Horn shapes={s < 2 ? NEAR_HORN : BROKEN_HORN} skin={skin} s={s} />
                  {s >= 2 && <path d="M-14 -37q2 7 -1 10q-3 -4 1 -10Z" fill={BLOOD} />}
                </g>
              </g>
              {s < 3 && nearArm}
              {s === 4 && (
                <g>
                  <Part d={[...FALLEN_ARM.lower, ...FALLEN_ARM.upper]} fill={skin} />
                  <Lines d={FALLEN_ARM.upperLines + FALLEN_ARM.lowerLines} />
                  <OpenHand at={[110, 124]} dir={angleOf([120, 100], [110, 124])} fill={skin} palm={skin} dur={null} />
                </g>
              )}
            </g>
          </g>
          {slam > 0 && s < 3 && <Impact />}
        </g>
      </g>
    </svg>
  )
}
