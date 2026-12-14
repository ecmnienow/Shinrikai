import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { add, angleOf, at, capsule, frame, noise, num, polar, pt, samples, STILL, type Pt } from './art'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import { Oeyama } from './Oeyama'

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
// A noite do Ōeyama é fria: o bafo sai a cada respiração, mais curta conforme ele cansa (0 = morto, sem bafo).
const BREATH = [2.6, 2.4, 1.7, 1.1, 0]
// Luz das fogueiras da caverna (à direita) no contorno do corpo; baixa com elas a cada faixa (Oeyama.tsx, FIRE).
const FIRELIGHT = [0.9, 0.75, 0.55, 0.32, 0]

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
    // A sombra encolhe quando o corpo sobe no meio do passo.
    shadow: ts.map((t) => (62 - 1.6 * (THIGH + SHIN - ankleOf(stance(t))[1])).toFixed(1)).join(';'),
    // Calcanhar de cada pé no instante em que pousa (o de cá no começo do ciclo, o de lá na metade).
    heels: [NEAR_HIP, FAR_HIP].map((hip, i) => ({ x: hip[0] + ankleOf(legAt(0, k))[0] + 7 * FOOT, begin: i / 2 })),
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
    shadow: null,
    heels: [],
  }
}
const GAITS = [gait(1), gait(1), gait(0.75), kneel(), null]

// Fundo que rola para a direita (o oni anda para a esquerda): pedras e tufos no chão, colinas ao longe mais devagar.
const ground = (step: number) => Array.from({ length: Math.ceil(560 / step) * 3 + 3 }, (_, i) => {
  const x = -95 - step + (i * step) / 3
  const v = i % 3
  return v === 0 ? `M${x} ${GROUND + 3.5}a5 2.4 0 1 0 10 0a5 2.4 0 1 0 -10 0Z` : v === 1 ? `M${x} ${GROUND}l-3 -6l4 4l1 -7l2 7l3 -5l-2 7Z` : `M${x} ${GROUND + 7}h14l3 2`
}).join('')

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
// Fundo da garganta, atrás do queixo: aparece quando ele abre a boca no rugido.
// Veia da têmpora que pulsa de raiva, a dobra de dentro da orelha e o último bafo, que sobe e some na derrota.
const TEMPLE_VEIN = 'M-3 -35q-3.4 3 -1.2 6.4q2 3 -1.6 6.6'
const EAR_FOLD = 'M7.5 -19.5L15 -27.5L11.5 -18.5'
// Fios da juba arrancados no golpe, que voam para trás e caem (CSS, oni-loose-hair).
const LOOSE_HAIR = [[4, -36, 18, -44], [8, -30, 24, -34], [10, -22, 22, -20]].map(([x0, y0, x1, y1], i) => ({
  d: `M${x0} ${y0}Q${num((x0 + x1) / 2 + 2)} ${num((y0 + y1) / 2 - 4)} ${x1} ${y1}`,
  i,
}))
// Poeira que sobe do chão quando as costas batem, ao longo do corpo deitado (CSS, oni-death-dust).
const DEATH_DUST = [[150, 7], [176, 9], [204, 10], [232, 9], [262, 8], [290, 6]].map(([x, r], i) => ({ x, r, i }))
// Rachadura na presa da frente (≤25%).
const TUSK_CRACK = 'M-37 -10l1.4 3l-1 2.4l1.2 3'
const LAST_BREATH = [[-44, -4, 4], [-50, -9, 6], [-57, -15, 8]]
const THROAT = 'M-39 -10L-17 -6L4 2L-22 16L-38 6Z'
// Pálpebra de cima: fechada, cobre o olho até a borda de baixo (pisca em CSS, oni-lid).
const LID = 'M-34.6 -22.3C-30 -25.4 -25 -25.4 -20.6 -23.2C-25 -20.6 -30 -20.4 -34.6 -22.3Z'
// Bafo no frio (boca à esquerda), suor na testa e na têmpora e o fio de baba no canto da boca (≤50%).
const BREATH_PUFFS = [[-42, -2, 2.6], [-45, -4, 3.4], [-48, -7, 4.2]]
const SWEAT = [[-6, -30, 0], [2, -22, 1], [-14, -27, 2]]
const DROOL = 'M-31.5 4q-0.8 5 0.2 9q0.9 1.4 1.6 0q0.6 -4 -0.2 -9Z'
// Rugido no ataque: nuvem de bafo maior e os riscos do grito saindo da boca.
const ROAR = [[-46, 0, 4], [-53, -3, 5.5], [-61, -6, 7], [-50, 5, 4.5]]
const SHOUT = 'M-44 -14l-9 -5M-46 -6l-11 -1M-45 3l-10 4'
// Respingos de sangue no golpe, saindo do peito.
const SPRAY = [[-14, -10], [-20, -2], [-10, -16], [-18, 6], [-6, -8], [-24, -6]]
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
    // O pedaço que se solta quando o chifre quebra, da fratura até a ponta.
    piece: end < 1 ? `M${[...jag, ...run(end, 1, 1), ...run(end, 1, -1).reverse()].map(pt).join('L')}Z` : null,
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
// Onde a ponta do chifre cai ao quebrar: vem da cabeça girando, quica e fica para trás com o chão (CSS, oni-horn-fall).
const HORN_REST: Pt = [44, GROUND - 3]
const HORN_PIECE = BROKEN_HORN.piece ?? ''
const HORN_PIECE_AT = at(HORN_SPINE.map(([x, y]) => add(NEAR_ROOT, [x * 1.2, y * 1.2])), 0.7)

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
// Sangue dos golpes na cabeça do kanabō (a partir da primeira faixa): manchas e um escorrido.
const CLUB_BLOOD = [[0.8, 0.5, 2.6], [0.86, -0.4, 2.1], [0.93, 0.2, 3], [0.72, -0.6, 1.6]].map(([k, o, r]) => ({ c: along(k, o * clubRadius(k)), r }))
const CLUB_DRIP = `M${pt(along(0.9, clubRadius(0.9) * 0.3))}L${pt(along(0.84, clubRadius(0.84) * 0.5))}`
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
/** Pelos grossos espalhados no osso a→b, entre t0 e t1 e entre os afastamentos o0 e o1, deitados lean graus do eixo. */
const hairs = (a: Pt, b: Pt, t0: number, t1: number, o0: number, o1: number, n: number, seed: number, lean: number) =>
  Array.from({ length: n }, (_, i) => {
    const p = beside(a, b, t0 + (t1 - t0) * noise(seed + i), o0 + (o1 - o0) * noise(seed + i + 40))
    return `M${pt(p)}l${pt(polar(1.8 + noise(seed + i + 80) * 1.8, angleOf(a, b) + lean + (noise(seed + i + 120) - 0.5) * 24))}`
  }).join('')

/**
 * Bracelete de ferro batido no osso a→b em t, de raio r: a faixa em volta do membro, o fio de brilho curvo (ela é
 * redonda) e três cravos.
 */
const cuff = (a: Pt, b: Pt, t: number, r: number) => ({
  band: `M${pt(beside(a, b, t, r))}L${pt(beside(a, b, t + 0.11, r))}L${pt(beside(a, b, t + 0.11, -r))}L${pt(beside(a, b, t, -r))}Z`,
  shine: `M${pt(beside(a, b, t + 0.035, r * 0.85))}Q${pt(beside(a, b, t + 0.075, 0))} ${pt(beside(a, b, t + 0.035, -r * 0.85))}`,
  studs: [-0.55, 0, 0.55].map((o) => beside(a, b, t + 0.055, o * r)),
})
type Cuff = ReturnType<typeof cuff>

/**
 * Flecha do bando de Raikō cravada no corpo, da entrada para fora na direção dir: haste de bambu com os nós, as penas
 * de falcão listradas (de perfil, duas das três) e o entalhe; em volta da entrada, o sangue que escorre.
 */
const arrow = ([x, y]: Pt, dir: number, len: number) => {
  const p = (d: number, o = 0) => add(add([x, y], polar(d, dir)), polar(o, dir + 90))
  return {
    at: [x, y] as Pt,
    shaft: `M${pt(p(-2))}L${pt(p(len))}`,
    nodes: [0.3, 0.62].map((k) => `M${pt(p(len * k, -1.1))}L${pt(p(len * k, 1.1))}`).join(''),
    vanes: [1, -1].map((side) => `M${pt(p(len - 1.5))}L${pt(p(len - 2.5, side * 3.4))}L${pt(p(len - 11, side * 2.8))}L${pt(p(len - 12, 0))}Z`),
    bars: [len - 4.5, len - 8].map((d) => `M${pt(p(d, -3))}L${pt(p(d - 1, -0.6))}M${pt(p(d, 3))}L${pt(p(d - 1, 0.6))}`).join(''),
    nock: `M${pt(p(len, -1.2))}L${pt(p(len + 1.8))}L${pt(p(len, 1.2))}`,
    wound: `M${x - 2.2} ${y}q-0.6 4 0.6 9q1 1.6 1.6 0q-0.4 -5 1.4 -9Z`,
  }
}
// Entrada, direção e comprimento de cada flecha do tronco e a partir de que faixa ela aparece: nas costas, de quem
// cercou o oni por trás (a da coxa, de frente, vem da trilha).
const ARROWS = ([[[159, 86], -8, 28, 1], [[154, 110], -22, 26, 2], [[151, 72], -52, 30, 3]] as const)
  .map(([at, dir, len, from]) => ({ ...arrow([at[0], at[1]], dir, len), from }))
const THIGH_ARROW = arrow([105, 138], 192, 26)

// Cicatrizes antigas, claras e repuxadas, de outras brigas: um X nas costas com os pontos e um risco no rosto.
const SCARS = 'M139 75l9 13M147 74l-7 13M110 106l8 -3'
const STITCHES = 'M140.6 77.6l2.4 -1.6M142.6 80.6l2.4 -1.6M144.6 83.6l2.4 -1.6'
const FACE_SCAR = 'M-31 -33l5 13'
// Brilho do suor nos ombros, nas costas e no peito quando ele cansa (≤50%): riscos de luz curvos que acompanham o volume.
const SHEEN = [[[118, 60], [126, 58], [132, 61]], [[150, 66], [155, 72], [157, 80]], [[100, 80], [103, 76], [108, 74]], [[146, 108], [150, 104], [152, 98]]]
  .map(([a, c, b]) => `M${a[0]} ${a[1]}Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`).join('')
// Hematomas roxos nas costelas e no ombro (≤50%).
const BRUISES = [[147, 86, 9, 6], [153, 102, 7, 5], [134, 66, 6, 4]]
// De quatro, as garras da mão de cá riscam o chão à frente, e um pouco de terra sobe.
const SCRATCHES = 'M28 199l-10 1M30 201l-11 2.4M32 203l-10 3'
// No tranco do ataque de quatro, as mãos e os joelhos batem no chão e levantam terra (CSS, oni-kneel-dust).
const KNEEL_DUST = [[36, 6], [62, 5], [92, 4], [116, 6], [146, 5]].map(([x, r], i) => ({ x, r, i }))

// Pelos do peito, entre o peitoral e o esterno.
const CHEST_HAIR = hairs([98, 74], [108, 98], 0.1, 0.95, -6, 8, 22, 700, 70)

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
    hair: hairs(elbow, wrist, 0.12, 0.62, -f * 9.5, -f * 3, 16, Math.round(shoulder[0] + elbow[1] * 3), 155),
    // Veias saltadas no antebraço e no bíceps; incham na pancada (CSS, oni-vein).
    veins: `${groove(elbow, wrist, 0.18, 0.62, f * 3.5, f * 2)}${groove(elbow, wrist, 0.3, 0.6, f * 6, -f * 1.6)}${groove(shoulder, elbow, 0.48, 0.86, f * 6.5, f * 2.2)}`,
    // O bracelete acima do punho, onde o antebraço já afinou.
    cuff: cuff(elbow, wrist, 0.68, 9.2),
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
    shinHair: hairs(knee, ankle, 0.12, 0.72, 4, 12, 16, hip[0] * 7, 160),
    thighHair: hairs(hip, knee, 0.3, 0.9, 6, 16, 12, hip[0] * 11, 150),
    anklet: cuff(knee, ankle, 0.74, 11.6),
    toes,
  }
}
const NEAR_LEG = legShapes(NEAR_HIP)
const FAR_LEG = legShapes(FAR_HIP)
const FAR_ELBOW = add(FAR_SHOULDER, [0, UPPER_ARM])
const FAR_WRIST = add(FAR_ELBOW, [0, FOREARM])
const FAR_ARM = arm(FAR_SHOULDER, FAR_ELBOW, FAR_WRIST, 1)
const NEAR_ARM = arm(NEAR_SHOULDER, NEAR_ELBOW, NEAR_WRIST, 1)
// Derrotado, o braço de cá cai para trás do corpo: deitado de costas, fica estendido no chão, com a mão espalmada.
const FALLEN_ELBOW: Pt = [140, 98]
const FALLEN_WRIST: Pt = [152, 122]
const FALLEN_ARM = arm(NEAR_SHOULDER, FALLEN_ELBOW, FALLEN_WRIST, 1)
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

/**
 * Tanga de pele de tigre (koshimaki): a pele dá a volta no quadril presa por uma corda torcida com o nó na frente; a
 * barra é o pelo branco da barriga do tigre, em tufos pontudos que balançam com o passo (quadros SMIL, phase de 0 a 1),
 * e as listras são pinceladas que afinam nas pontas. Atrás pende a cauda listrada, que balança com o passo.
 * Rasgada (≤50%), a barra perde um pedaço.
 */
const LOIN_TOP = 119
const HEM_XS = samples(16).map((u) => 158 - u * 55)
const loincloth = (torn: boolean, phase: number) => {
  const hem = HEM_XS.map((x, i) => {
    const sway = 2.2 * Math.sin(2 * Math.PI * phase + x / 9)
    const rip = torn && i >= 6 && i <= 8
    const y = (rip ? 125.5 : 131) + (i % 2 ? 4 : 0) + sway * (i % 2 ? 1 : 0.5)
    return `L${num(x + (i % 2 ? sway * 0.5 : 0))} ${num(y)}`
  }).join('')
  return `M103 ${LOIN_TOP}L157 ${LOIN_TOP}L158 130${hem}L103 130Z`
}
const LOIN_FRAMES = [false, true].map((torn) => [0, 0.25, 0.5, 0.75, 1].map((ph) => loincloth(torn, ph)))
// Parte de cima, laranja, por cima do pelo branco da barra: a divisa é um zigue-zague de pelo.
const LOIN_ORANGE = `M102 ${LOIN_TOP}L158 ${LOIN_TOP}L158 127${samples(18).map((u, i) => `L${num(158 - u * 56)} ${num(127 + (i % 2 ? 2.4 : 0) + noise(i + 640) * 1.2)}`).join('')}Z`
/** Pincelada de listra: lente fina que afina nas duas pontas, centrada em c, com len de comprimento e w de largura. */
const brush = (c: Pt, len: number, w: number, dir: number, bend: number) => {
  const [a, b] = [add(c, polar(-len / 2, dir)), add(c, polar(len / 2, dir))]
  const mid = (o: number) => add(c, polar(o, dir + 90))
  return `M${pt(a)}Q${pt(mid(w + bend))} ${pt(b)}Q${pt(mid(-w + bend))} ${pt(a)}Z`
}
const LOIN_STRIPES = [106, 112.5, 119, 125.5, 132, 138.5, 145, 151.5].flatMap((x, i) => [
  brush([x, 123 + noise(i + 600) * 2], 9 + noise(i + 610) * 3, 1.5, 78 + (noise(i + 620) - 0.5) * 22, 1.4),
  ...(i % 2 ? [] : [brush([x + 3.2, 130.5], 5.5, 1.1, 72, 0.9)]),
]).join('')
const LOIN_FUR = Array.from({ length: 46 }, (_, k) => `M${num(104 + noise(k + 660) * 53)} ${num(120 + noise(k + 670) * 8)}l-0.9 2.2`).join('')
const LOIN_FOLDS = 'M111 120q2.5 5 0.5 10M129 120q-1.5 4 0.5 8M146 120q2 5 -0.5 10'
// Corda torcida: os fios em diagonal e o nó na frente, com as duas pontas desfiadas pendendo.
const ROPE = `M101 ${LOIN_TOP - 3}H159V${LOIN_TOP + 2.6}H101Z`
const ROPE_TWIST = Array.from({ length: 19 }, (_, k) => `M${num(102 + k * 3)} ${LOIN_TOP - 3}l2.4 5.6`).join('')
const KNOT: Pt = [104, LOIN_TOP]
const ROPE_ENDS = ['M102 120q-3 6 -2 13', 'M106 120q0 7 2 12']
const FRAYS = 'M100 133l-1.4 2.2M100 133l0.4 2.6M108 132l-0.6 2.6M108 132l1.6 2'
// Cauda do tigre, da costura de trás até a ponta preta, em anéis listrados.
const TAIL_PTS: Pt[] = [[157, 123], [163, 131], [164.5, 142], [161, 152], [156, 158]]
const TAIL = TAIL_PTS.slice(1).map((p, i) => capsule(TAIL_PTS[i], p, 3.6 - i * 0.45, 3.6 - (i + 1) * 0.45))
const TAIL_RINGS = [0.3, 0.55, 0.8].flatMap((k) => TAIL_PTS.slice(1, 4).map((p, i) => {
  const a = TAIL_PTS[i]
  const c = lerp(a, p, k)
  const n = angleOf(a, p) + 90
  return `M${pt(add(c, polar(3.4 - i * 0.45, n)))}L${pt(add(c, polar(-(3.4 - i * 0.45), n)))}`
})).join('')

/** Parte do corpo com contorno único: o contorno de todas as peças por baixo, o preenchimento e o volume por cima. */
function Part({ d, fill, sw = 2.4 }: { d: string[]; fill: string; sw?: number }) {
  return (
    <g>
      {d.map((p) => <path key={`o${p}`} d={p} fill={EDGE} stroke={EDGE} strokeWidth={sw} strokeLinejoin="round" />)}
      {d.map((p) => <path key={`f${p}`} d={p} fill={fill} />)}
      {d.map((p) => <path key={`s${p}`} d={p} fill="url(#oni-shade)" />)}
      {d.map((p) => <path key={`l${p}`} className="oni-firelit" d={p} fill="url(#oni-firelight)" />)}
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

function GripHand({ fill, s }: { fill: string; s: number }) {
  return (
    <g>
      <Part d={GRIP_FIST} fill={fill} />
      <Lines d={GRIP_LINES} />
      <path d={GRIP_KNUCKLES} fill="none" stroke="#F0A088" strokeWidth={1} strokeLinecap="round" opacity={0.55} />
      {/* Nós esfolados de tanto bater (≤50%). */}
      {s >= 2 && KNUCKLE_BLOOD.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={1.8} ry={1.2} fill={BLOOD} opacity={0.8} />)}
    </g>
  )
}

const Veins = ({ d }: { d: string }) => <path className="oni-vein" d={d} fill="none" stroke="#7A1E16" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
const BodyHair = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#3A120C" strokeWidth={0.55} strokeLinecap="round" opacity={0.55} />

function Cuff({ c }: { c: Cuff }) {
  return (
    <g>
      <path d={c.band} fill={IRON} stroke={EDGE} strokeWidth={1} strokeLinejoin="round" />
      <path d={c.shine} fill="none" stroke="#C8C8D0" strokeWidth={0.7} opacity={0.65} />
      {c.studs.map(([x, y]) => <circle key={x} cx={x} cy={y} r={0.95} fill="#2A2A30" stroke="#8A8A92" strokeWidth={0.3} />)}
    </g>
  )
}

/** Flecha cravada; num golpe, treme presa pela ponta (CSS, oni-arrow). */
function Arrow({ a }: { a: ReturnType<typeof arrow> }) {
  return (
    <g>
      <path d={a.wound} fill={BLOOD} />
      <g className="oni-arrow" style={{ transformOrigin: `${a.at[0]}px ${a.at[1]}px` }}>
        <path d={a.shaft} stroke={EDGE} strokeWidth={2.4} strokeLinecap="round" />
        <path d={a.shaft} stroke="#C8B078" strokeWidth={1.3} strokeLinecap="round" />
        <path d={a.nodes} stroke="#6A5A30" strokeWidth={0.6} />
        {a.vanes.map((v) => <path key={v} d={v} fill="#E8E0D0" stroke={EDGE} strokeWidth={0.5} strokeLinejoin="round" />)}
        <path d={a.bars} stroke="#3A2A1A" strokeWidth={0.9} />
        <path d={a.nock} fill="none" stroke="#2A1A10" strokeWidth={0.8} />
      </g>
    </g>
  )
}

/** Poeira que sobe do calcanhar quando cada pé pousa e corre para trás com o chão (SMIL, no ritmo do passo). */
function HeelDust({ heels, step, cycle }: { heels: { x: number; begin: number }[]; step: number; cycle: number }) {
  const keys = { keyTimes: '0;0.06;0.45;1', dur: `${cycle}s`, repeatCount: 'indefinite' }
  return (
    <g>
      {heels.flatMap(({ x, begin }) => [0, 1, 2].map((i) => (
        <circle key={`${x}-${i}`} cx={x + i * 4 - 4} cy={GROUND - 2 - i} r={2.5 + i} fill="url(#oni-dust)" opacity={0}>
          <animate attributeName="opacity" values="0;0.55;0;0" begin={`${begin * cycle}s`} {...keys} />
          <animate attributeName="r" values={`${2 + i};${3 + i};${6 + i * 1.5};${6 + i * 1.5}`} begin={`${begin * cycle}s`} {...keys} />
          <animateTransform attributeName="transform" type="translate" values={`0 0;0 0;${num(step * 0.4)} -3;${num(step * 0.4)} -3`} begin={`${begin * cycle}s`} {...keys} />
        </circle>
      )))}
    </g>
  )
}

/** Cauda da pele de tigre, que balança com o passo (SMIL) enquanto ele anda. */
function TigerTail({ live, dur }: { live: boolean; dur: string }) {
  return (
    <g>
      {live && <Turn values={samples(12).map((t) => `${num(9 * Math.sin(2 * Math.PI * t))} ${pt(TAIL_PTS[0])}`).join(';')} dur={dur} />}
      <Part d={TAIL} fill="#D9902E" sw={1.6} />
      <path d={TAIL_RINGS} stroke="#2A1A0C" strokeWidth={1.6} strokeLinecap="round" />
      <path d={capsule(TAIL_PTS[3], TAIL_PTS[4], 2.2, 2)} fill="#1E140C" />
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
      {s >= 1 && CLUB_BLOOD.map(({ c, r }) => <ellipse key={c[0]} cx={c[0]} cy={c[1]} rx={r} ry={r * 0.7} fill={BLOOD} opacity={0.75} />)}
      {s >= 1 && <path d={CLUB_DRIP} stroke={BLOOD} strokeWidth={1.4} strokeLinecap="round" opacity={0.75} />}
    </g>
  )
}

// Pose final da derrota por perna (CSS, oni-die-*), relativa ao corpo deitado de costas: o joelho de cá dobrado para
// cima, de leve, com a sola no chão e a perna de lá estendida, de dedos para cima. Giros como os da caminhada: coxa no quadril,
// canela no joelho e pé no tornozelo.
const DEAD_LEGS = new Map([[NEAR_HIP, { th: 22, sh: -66, ft: -30 }], [FAR_HIP, { th: -8, sh: 4, ft: 0 }]])
// Origem só na derrota (index.css, .oni.dead): fora dela o giro das juntas é SMIL, com o centro no próprio rotate, e
// uma transform-origin deslocaria esse giro.
const joint = (p: Pt, vars: Record<string, string> = {}) => ({ '--at': `${p[0]}px ${p[1]}px`, ...vars }) as CSSProperties

function Leg({ hip, fill, moves, dur, s }: { hip: Pt; fill: string; moves: ReturnType<typeof gait>['near'] | null; dur: string; s: number }) {
  const leg = hip === NEAR_HIP ? NEAR_LEG : FAR_LEG
  const dead = DEAD_LEGS.get(hip)!
  return (
    <g className="oni-thigh" style={joint(hip, { '--th': `${dead.th}deg` })}>
      {moves && <Turn values={moves.thigh} dur={dur} />}
      <g className="oni-shin" style={joint(add(hip, [0, THIGH]), { '--sh': `${dead.sh}deg` })}>
        {moves && <Turn values={moves.shin} dur={dur} />}
        <g className="oni-foot" style={joint(add(hip, [0, THIGH + SHIN]), { '--ft': `${dead.ft}deg` })}>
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
        <BodyHair d={leg.shinHair} />
        <Cuff c={leg.anklet} />
      </g>
      <Part d={leg.thigh} fill={fill} />
      <Lines d={leg.thighLines} />
      <BodyHair d={leg.thighHair} />
      {s >= 2 && hip === NEAR_HIP && <Arrow a={THIGH_ARROW} />}
      {s >= 1 && hip === NEAR_HIP && <path d={`M${hip[0] - 12} ${hip[1] + 10}l12 8`} stroke={BLOOD} strokeWidth={2.4} strokeLinecap="round" />}
    </g>
  )
}

// Ponto onde a ponta do kanabō bate no chão na pancada (pose do impacto no index.css).
const IMPACT: Pt = [2, GROUND]
const CRACKS = ['l-9 3l-7 -1l-8 4', 'l6 4l9 0l5 4', 'l-2 5l-6 4', 'l14 -1l8 2'].map((c) => `M${pt(IMPACT)}${c}`).join('')
const ROCKS = [[-26, -30], [-12, -42], [6, -46], [20, -34], [34, -20], [-38, -14]].map(([dx, dy], i) => ({ dx, dy, d: `M${IMPACT[0] + i - 3} ${GROUND - 2}l2.5 -2.2l2.6 0.8l0.6 2.4l-2.2 1.6l-2.8 -0.6Z` }))

const DRAG_DUST = [0, 1, 2].map((i) => ({ cx: 168 + i * 4, r: 3 + i, delay: i / 3 }))
// Sulco que a ponta do kanabō arrastado (faixa de 50%) deixa na terra, correndo para trás com o chão.
const FURROW = (step: number) => Array.from({ length: Math.ceil(240 / step) + 2 }, (_, i) => {
  const x = 170 - step + i * step
  return `M${num(x)} ${GROUND + 1.5}q${num(step * 0.25)} 1.2 ${num(step * 0.55)} 0.2M${num(x + step * 0.62)} ${GROUND + 2.2}h${num(step * 0.3)}`
}).join('')
const KNUCKLE_BLOOD = GRIP_KS.slice(0, 3).map((k) => along(k, -8))
// Fagulhas dos cravos de ferro batendo na pedra: riscos curtos que saem do impacto em leque, para cima.
const SPARKS = Array.from({ length: 9 }, (_, i) => {
  const dir = -165 + i * 18 + (noise(i + 900) - 0.5) * 10
  const [dx, dy] = polar(18 + noise(i + 910) * 22, dir)
  return { d: `M${pt(IMPACT)}l${pt(polar(3.2, dir))}`, dx: num(dx), dy: num(dy) }
})

/** Pancada no chão: onda de choque, poeira subindo, rachaduras e pedras voando do ponto do impacto (CSS, uma vez). */
function Impact() {
  return (
    <g className="oni-impact">
      <ellipse className="oni-shock" cx={IMPACT[0]} cy={GROUND} rx={40} ry={7} fill="none" stroke="#E8D8B8" strokeWidth={2} />
      <path className="oni-crack" d={CRACKS} fill="none" stroke={EDGE} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      {[[-30, 11, 0], [-14, 16, 1], [4, 18, 2], [20, 15, 3], [34, 10, 4]].map(([dx, r, i]) => (
        <circle key={i} className="oni-dust" cx={IMPACT[0] + dx} cy={GROUND - r * 0.6} r={r} fill="url(#oni-dust)" style={{ '--i': i } as CSSProperties} />
      ))}
      {SPARKS.map(({ d, dx, dy }) => (
        <path key={d} className="oni-spark" d={d} stroke="#FFD27A" strokeWidth={1.1} strokeLinecap="round" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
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
 * juba castanha, tanga de pele de tigre e kanabō apoiado no ombro. Desce a trilha para a esquerda, afastando-se da
 * caverna: o chão e o cenário rolam para trás em paralaxe, as pernas acompanham junta a junta (o pé de apoio não
 * desliza) e o cabelo ondula ao vento. Até 50% anda em pé; abaixo disso, curvado e mais lento, arrasta o kanabō pela cabeça no chão; abaixo de 25%
 * fica parado de quatro, ofegando, com o kanabō largado à frente. De tempos em tempos (cada vez mais espaçado) e a cada ataque,
 * enquanto ainda está de pé, para, arma o kanabō atrás da cabeça e o crava no chão à frente, levantando poeira e pedras;
 * de quatro, só se lança num tranco. A cada faixa: cortes (≤75%), chifre quebrado, espigões arrancados, kanabō rachado,
 * tanga rasgada e sangue (≤50%), olho fechando (≤25%). Derrotado, ainda de quatro, ergue-se de joelhos num último
 * rugido, cambaleia para a frente e tomba de costas: as pernas dobram no tombo, o braço se lança para trás, o corpo
 * quica e a poeira sobe; fica deitado com o joelho dobrado e a cabeça pendida para trás, de boca aberta.
 *
 * O cenário é o Ōeyama (Oeyama.tsx), e as fogueiras da caverna, à direita, avermelham a borda de trás do corpo
 * enquanto ardem. Na noite fria o bafo sai a cada respiração, mais curta conforme cansa; ele pisca, olha de relance
 * para trás e a veia da têmpora pulsa; a cada passo sobe poeira do calcanhar e a cauda da pele de tigre, a barra da
 * tanga, as pontas da corda e o brinco balançam. Na pancada ruge de queixo aberto, as veias dos braços incham e os
 * cravos tiram fagulhas da pedra. Golpeado, a cabeça recua, o sangue espirra e as flechas cravadas tremem: o bando de
 * Raikō crava uma a mais por faixa (costas e coxa). Ferido, sua, baba, os nós dos dedos e o kanabō se sujam de sangue,
 * surgem hematomas, a ponta do chifre quebrado cai girando e fica para trás, e o kanabō arrastado risca a terra; de
 * quatro, as garras arranham o chão; derrotado, o último bafo sobe e some.
 */
// Acima desta fração da vida é a isca: de vida cheia ele dorme atrás dos portões trancados; no primeiro ponto perdido
// eles se abrem e ele encara lá de dentro; abaixo dela sai andando da boca da caverna (CSS).
const LURE = 0.875
const REVEAL_MS = 2400
const HIDE_MS = 1400

export function Oni({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const lure = max > 0 && hp / max > LURE
  const sealed = max > 0 && hp >= max
  const reveal = useTurnOn(!lure, REVEAL_MS)
  const hide = useTurnOn(lure, HIDE_MS)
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
  const live = !!g && s < 3
  const vars = { '--breath': `${BREATH[s]}s`, '--firelight': FIRELIGHT[s] } as CSSProperties
  // Bate o kanabō no chão de tempos em tempos, cada vez mais espaçado, e sempre que ataca.
  useEffect(() => {
    if (STILL || lure || SLAM_EVERY[s] === 0) return
    const t = setInterval(() => setSlam((n) => n + 1), SLAM_EVERY[s] * 1000)
    return () => clearInterval(t)
  }, [s, lure])
  useEffect(() => {
    if (event?.kind === 'attack' && s < 3 && !lure) setSlam((n) => n + 1)
  }, [event])
  useEffect(() => {
    if (STILL) svg.current?.pauseAnimations()
  }, [s])
  // Ele desce a trilha: cada camada do cenário (data-depth no Oeyama.tsx) corre para a direita a uma fração da
  // velocidade do chão, as que se repetem voltando a cada período e as outras (a caverna) parando depois de sair do
  // quadro. A distância continua de uma faixa para outra; na isca ele volta para a caverna (zero). --away apaga a luz
  // das fogueiras nas costas conforme a caverna fica para trás. Congela junto com o SMIL (pancada, movimento reduzido).
  const trek = useRef(0)
  const moving = !!g && g.step > 0 && !lure && !reveal && !STILL
  useEffect(() => {
    const el = svg.current
    if (el == null) return
    if (lure) trek.current = 0
    // Aberto já de quatro (batalha retomada), ele está na trilha, longe da caverna, e não na porta dela.
    else if (s >= 3 && trek.current === 0) trek.current = 700
    const layers = Array.from(el.querySelectorAll<SVGGElement>('[data-depth]'))
    const place = () => {
      for (const layer of layers) {
        const x = trek.current * Number(layer.dataset.depth)
        const period = Number(layer.dataset.period ?? 0)
        layer.setAttribute('transform', `translate(${num(period > 0 ? x % period : Math.min(x, 600))} 0)`)
      }
      el.style.setProperty('--away', num(Math.min(1, trek.current / 260)))
    }
    place()
    if (!moving) return
    const speed = g.step / CYCLE[s]
    let last = performance.now()
    let id = 0
    const tick = (now: number) => {
      if (!el.animationsPaused()) trek.current += (speed * (now - last)) / 1000
      last = now
      place()
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [s, lure, moving])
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
            <BodyHair d={NEAR_ARM.hair} />
            <Veins d={NEAR_ARM.veins} />
            <Cuff c={NEAR_ARM.cuff} />
          </g>
          <Part d={NEAR_ARM.upper} fill={skin} />
          <Lines d={NEAR_ARM.upperLines} />
          {/* Mão e kanabō seguem o antebraço por cima do braço: o mesmo giro de cotovelo, em outro grupo. */}
          <g className="oni-elbow">
            <g className="oni-wrist">
              <Part d={GRIP_THUMB} fill={skin} sw={1.8} />
              <Club s={s} />
              <GripHand fill={skin} s={s} />
            </g>
          </g>
        </g>
      </g>
    </g>
  )

  return (
    <svg ref={svg} className={`oni s${s} ${s === 4 ? 'dead' : ''}`} style={vars} viewBox="-95 -17 470 238" role="img" aria-label={sealed ? `Portões de ferro trancados na caverna do Ōeyama, com o oni dormindo lá dentro, com ${hp} de ${max} pontos de vida` : lure ? `Oni desperto na caverna do Ōeyama, de portões abertos, com ${hp} de ${max} pontos de vida` : `Oni com ${hp} de ${max} pontos de vida`}>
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
        {/* Luz das fogueiras, que estão à direita do oni: esquenta só a borda de trás de cada peça. */}
        <linearGradient id="oni-firelight" x1=".45" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FF8A2A" stopOpacity={0} />
          <stop offset=".7" stopColor="#FF9A3A" stopOpacity={0.12} />
          <stop offset="1" stopColor="#FFB050" stopOpacity={0.5} />
        </linearGradient>
        <radialGradient id="oni-fur" cx=".35" cy=".25" r=".9">
          <stop offset="0" stopColor="#F2B24A" />
          <stop offset=".6" stopColor="#D9902E" />
          <stop offset="1" stopColor="#A85E1A" />
        </radialGradient>
        <radialGradient id="oni-bruise">
          <stop offset="0" stopColor="#4A1A44" stopOpacity={0.55} />
          <stop offset="1" stopColor="#4A1A44" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="oni-breath">
          <stop offset="0" stopColor="#E8ECF4" stopOpacity={0.7} />
          <stop offset="1" stopColor="#E8ECF4" stopOpacity={0} />
        </radialGradient>
        <clipPath id="oni-loin-clip"><path d={LOIN_FRAMES[0][0]} /></clipPath>
        <radialGradient id="oni-eye" cx=".45" cy=".5" r=".6">
          <stop offset="0" stopColor="#FFF4A8" />
          <stop offset=".55" stopColor="#FFB21E" />
          <stop offset="1" stopColor="#B83A0C" />
        </radialGradient>
      </defs>

      <Oeyama s={s} lure={lure} sealed={sealed} event={event} trek={moving} />
      {lure && <g transform={`translate(364 ${GROUND + 8 - 0.12 * CLUB_LEN}) rotate(${-82 - CLUB_DIR}) translate(${-GRIP[0]} ${-GRIP[1]})`}><Club s={0} /></g>}
      <g key={s} fill="#9A8A74" clipPath="url(#oeyama-frame)">
        <path d={ground(step)} opacity={0.35} stroke="#9A8A74" strokeWidth={0.6}>
          {g && g.step > 0 && !lure && <animateTransform attributeName="transform" type="translate" values={`0 0;${g.step.toFixed(1)} 0`} dur={dur} repeatCount="indefinite" />}
        </path>
      </g>
      {(!lure || hide) && (
      <g className={reveal ? 'oni-arrive' : hide ? 'oni-leave' : undefined}>
      <ellipse className="oni-shadow" cx={s === 4 ? 150 : 130} cy={GROUND + 1} rx={s === 4 ? 90 : 62} ry="4" fill="#000000" opacity={0.3}>
        {g?.shadow && !lure && <animate attributeName="rx" values={g.shadow} dur={dur} repeatCount="indefinite" />}
      </ellipse>
      {g && g.step > 0 && !lure && <HeelDust heels={g.heels} step={g.step} cycle={CYCLE[s]} />}
      {s === 2 && !lure && (
        <g className="oni-horn-fall">
          <g transform={`translate(${HORN_REST[0]} ${HORN_REST[1]}) rotate(96) scale(0.96) translate(${-HORN_PIECE_AT[0]} ${-HORN_PIECE_AT[1]})`}>
            <path d={HORN_PIECE} fill="url(#oni-horn)" stroke={EDGE} strokeWidth={1.2} strokeLinejoin="round" />
            <path d={HORN_PIECE} fill="#2A1808" opacity={0.25} />
          </g>
        </g>
      )}
      {s === 2 && !lure && (
        <path d={FURROW(g?.step ?? 40)} fill="none" stroke="#120E0A" strokeWidth={0.9} strokeLinecap="round" opacity={0.6} clipPath="url(#oeyama-frame)">
          {g && <animateTransform attributeName="transform" type="translate" values={`0 0;${num(g.step)} 0`} dur={dur} repeatCount="indefinite" />}
        </path>
      )}
      {s === 3 && <path d={SCRATCHES} stroke="#120E0A" strokeWidth={1} strokeLinecap="round" opacity={0.7} />}
      {s === 3 && (
        <g className="oni-dropped">
          <g transform={`translate(32 ${GROUND - 4}) rotate(${186 - CLUB_DIR}) translate(${-GRIP[0]} ${-GRIP[1]})`}><Club s={s} /></g>
        </g>
      )}
      {s === 4 && <g transform={`translate(32 ${GROUND - 4}) rotate(${186 - CLUB_DIR}) translate(${-GRIP[0]} ${-GRIP[1]})`}><Club s={s} /></g>}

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
                <g className="oni-far-arm" style={joint(FAR_SHOULDER)}>
                  {g && <Turn values={g.shoulder} dur={dur} />}
                  <g>
                    {g && <Turn values={g.elbow} dur={dur} />}
                    <Part d={farArm.lower} fill={far} />
                    <Lines d={farArm.lowerLines} />
                    <BodyHair d={farArm.hair} />
                    <Veins d={farArm.veins} />
                    <Cuff c={farArm.cuff} />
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
                <BodyHair d={CHEST_HAIR} />
                <path d={SCARS} stroke="#E0907E" strokeWidth={1.5} strokeLinecap="round" opacity={0.75} />
                <path d={STITCHES} stroke="#3A120C" strokeWidth={0.6} strokeLinecap="round" />
                {s >= 2 && s < 4 && <path className="oni-sheen" d={SHEEN} fill="none" stroke="#FFE8D8" strokeWidth={1.2} strokeLinecap="round" />}
                {s >= 2 && BRUISES.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#oni-bruise)" />)}
                <g className="oni-back-arrows">{ARROWS.filter((a) => s >= a.from).map((a) => <Arrow key={a.shaft} a={a} />)}</g>
                <g className="oni-spray">
                  {SPRAY.map(([dx, dy], i) => <circle key={i} cx="122" cy="92" r={1.2 + (i % 3) * 0.5} fill={BLOOD} style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />)}
                </g>
                {s >= 1 && <path d="M96 84l18 16M104 80l16 15M142 90l8 14" stroke={BLOOD} strokeWidth={2.4} strokeLinecap="round" />}
                {s >= 2 && <path d="M112 100q2 7 -1 11q-3 -4 1 -11ZM118 95q2 6 -1 10q-3 -4 1 -10Z" fill={BLOOD} />}
              </g>

              {s === 3 && (
                <g className="oni-hunch">
                  <g transform={`rotate(92 ${NEAR_SHOULDER[0]} ${NEAR_SHOULDER[1]})`}>
                    <Part d={KNEEL_ARM.lower} fill={skin} />
                    <Lines d={KNEEL_ARM.lowerLines} />
                    <BodyHair d={KNEEL_ARM.hair} />
                    <Veins d={KNEEL_ARM.veins} />
                    <Cuff c={KNEEL_ARM.cuff} />
                    <FlatHand at={KNEEL_WRIST} turn={-20} fill={skin} />
                    <Part d={KNEEL_ARM.upper} fill={skin} />
                    <Lines d={KNEEL_ARM.upperLines} />
                  </g>
                </g>
              )}
              <Leg hip={NEAR_HIP} fill={skin} moves={g?.near ?? null} dur={dur} s={s} />
              <g className="oni-pelvis">
                {s < 4 && <TigerTail live={live} dur={dur} />}
                <path d={LOIN_FRAMES[s >= 2 ? 1 : 0][0]} fill="#EFE6D2" stroke={EDGE} strokeWidth={1.4} strokeLinejoin="round">
                  {live && <animate attributeName="d" values={LOIN_FRAMES[s >= 2 ? 1 : 0].join(';')} dur={dur} repeatCount="indefinite" />}
                </path>
                <g clipPath="url(#oni-loin-clip)">
                  <path d={LOIN_ORANGE} fill="url(#oni-fur)" />
                  <path d={LOIN_STRIPES} fill="#1E140C" opacity={0.92} />
                  <path d={LOIN_FUR} stroke="#7A4612" strokeWidth={0.45} opacity={0.55} />
                  <path d={LOIN_FOLDS} fill="none" stroke="#7A4612" strokeWidth={1} strokeLinecap="round" opacity={0.6} />
                  {s >= 1 && <path d="M130 121l6 7M134 120l5 6" stroke={BLOOD} strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />}
                </g>
                <path d={ROPE} fill="#8A6A3A" stroke={EDGE} strokeWidth={1} />
                <path d={ROPE_TWIST} stroke="#4A3418" strokeWidth={0.9} />
                <path d={`M101 ${LOIN_TOP - 2.2}H159`} stroke="#C8A870" strokeWidth={0.5} opacity={0.6} />
                <g>
                  {live && <Turn values={samples(12).map((t) => `${num(5 * Math.sin(2 * Math.PI * t + 2))} ${pt(KNOT)}`).join(';')} dur={dur} />}
                  {ROPE_ENDS.map((d) => <path key={d} d={d} fill="none" stroke={EDGE} strokeWidth={3.4} strokeLinecap="round" />)}
                  {ROPE_ENDS.map((d) => <path key={d} d={d} fill="none" stroke="#8A6A3A" strokeWidth={2} strokeLinecap="round" />)}
                  <path d={FRAYS} stroke="#8A6A3A" strokeWidth={0.6} strokeLinecap="round" />
                </g>
                <circle cx={KNOT[0]} cy={KNOT[1]} r="3.6" fill="#8A6A3A" stroke={EDGE} strokeWidth={1} />
                <path d={`M${KNOT[0] - 2.4} ${KNOT[1] - 1.2}q2.4 2 4.8 0`} fill="none" stroke="#4A3418" strokeWidth={0.8} />
              </g>

              <g className="oni-hunch">
                <g transform={head}>
                  <g className="oni-flinch">
                  <Horn shapes={FAR_HORN} skin={skin} far s={s} />
                  <path d={THROAT} fill="#1A0302" />
                  <g className="oni-jaw">
                    <Part d={[JAW]} fill={skin} />
                  </g>
                  <Part d={[SKULL]} fill={skin} />
                  <path d={MOUTH} fill="#2A0504" />
                  <g className="oni-jaw">
                    <path d={TONGUE} fill="#7A1E22" />
                    <path d={LOWER_TEETH} fill="#EFE4CC" stroke={EDGE} strokeWidth={0.4} />
                  </g>
                  <path d={UPPER_TEETH} fill="#F4EAD2" stroke={EDGE} strokeWidth={0.4} />
                  {/* Dente lascado (≤25%): falta a ponta do segundo. */}
                  {s >= 3 && <path d="M-32.2 -7.6L-31 -5L-29.8 -7.2L-31 -6.4Z" fill="#2A0504" />}
                  <g className="oni-jaw">
                    <path d={TUSKS} fill="#EDE0C0" stroke={EDGE} strokeWidth={1} />
                    {s >= 3 && <path d={TUSK_CRACK} fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinejoin="round" />}
                    {s >= 2 && s < 4 && <path className="oni-drool" d={DROOL} fill="#D8E0E8" opacity={0.6} />}
                  </g>
                  <path d={WRINKLES} fill="none" stroke={SHADE} strokeWidth={1.1} strokeLinecap="round" />
                  <path d={SOCKET} fill="#1A0403" />
                  {s < 3 && <path d={EYE} fill="url(#oni-eye)" />}
                  {s < 3 && <path className="oni-pupil" d={PUPIL} fill="#120402" />}
                  {/* Reflexo das fogueiras no olho, que treme com o fogo. */}
                  {s < 3 && <circle className="oni-firelit" cx="-24.6" cy="-23" r="0.7" fill="#FFF4D0" />}
                  {s < 3 && <path className="oni-lid" d={LID} fill={skin} stroke={EDGE} strokeWidth={0.5} />}
                  {s === 3 && <path d={SQUINT} fill="url(#oni-eye)" />}
                  {s === 4 && <path d="M-34 -22q6 2.5 13 -0.5" stroke="#C88070" strokeWidth={1.1} fill="none" />}
                  <path d={FACE_SCAR} stroke="#E0907E" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
                  <path d={BROW} fill={SHADE} stroke={EDGE} strokeWidth={0.8} />
                  {s < 4 && <path className="oni-temple" d={TEMPLE_VEIN} fill="none" stroke="#6A140E" strokeWidth={1.1} strokeLinecap="round" />}
                  <path d={BROW_HAIR} fill={HAIR[0]} />
                  <ellipse cx="-43.5" cy="-12.6" rx="2" ry="1.1" fill="#1A0403" />
                  <path d="M4 -22L19 -32L12 -18C10 -13 6 -12 4 -14Z" fill={skin} stroke={EDGE} strokeWidth={1.4} />
                  <path d={EAR_FOLD} fill="none" stroke={SHADE} strokeWidth={1} strokeLinejoin="round" opacity={0.85} />
                  <g>
                    {live && <Turn values={samples(12).map((t) => `${num(14 * Math.sin(2 * Math.PI * t + 0.6))} 8 -10.6`).join(';')} dur={dur} />}
                    <circle cx="8" cy="-8" r="2.6" fill="none" stroke="#D8B040" strokeWidth={1.3} />
                    <path d="M6.4 -9.6a2.2 2.2 0 0 1 2.8 -0.4" fill="none" stroke="#FFF0B0" strokeWidth={0.6} opacity={0.8} />
                  </g>
                  <Hair layer={hair[1]} fill={HAIR[1]} live={!!g} edge />
                  <Hair layer={hair[2]} fill={HAIR[2]} live={!!g} />
                  <Horn shapes={s < 2 ? NEAR_HORN : BROKEN_HORN} skin={skin} s={s} />
                  {s >= 2 && <path d="M-14 -37q2 7 -1 10q-3 -4 1 -10Z" fill={BLOOD} />}
                  {s >= 2 && s < 4 && SWEAT.map(([x, y, i]) => (
                    <path key={i} className="oni-sweat" d={`M${x} ${y}q-1.4 2.4 0 3.4q1.4 -1 0 -3.4Z`} fill="#D8E6F0" opacity={0.8} style={{ '--i': i } as CSSProperties} />
                  ))}
                  {BREATH[s] > 0 && BREATH_PUFFS.map(([x, y, r], i) => (
                    <circle key={i} className="oni-breath" cx={x} cy={y} r={r} fill="url(#oni-breath)" style={{ '--i': i } as CSSProperties} />
                  ))}
                  {s === 4 && LAST_BREATH.map(([x, y, r], i) => (
                    <circle key={i} className="oni-last-breath" cx={x} cy={y} r={r} fill="url(#oni-breath)" style={{ '--i': i } as CSSProperties} />
                  ))}
                  <g className="oni-loose-hair">
                    {LOOSE_HAIR.map(({ d, i }) => <path key={d} d={d} fill="none" stroke={HAIR[1]} strokeWidth={1.4} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />)}
                  </g>
                  <g className="oni-roar">
                    {ROAR.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="url(#oni-breath)" />)}
                    <path d={SHOUT} stroke="#F2E8D8" strokeWidth={1.1} strokeLinecap="round" opacity={0.8} />
                  </g>
                  </g>
                </g>
              </g>
              {s < 3 && nearArm}
              {s === 4 && (
                <g className="oni-hunch">
                  <Part d={[...FALLEN_ARM.lower, ...FALLEN_ARM.upper]} fill={skin} />
                  <Lines d={FALLEN_ARM.upperLines + FALLEN_ARM.lowerLines} />
                  <BodyHair d={FALLEN_ARM.hair} />
                  <Cuff c={FALLEN_ARM.cuff} />
                  <OpenHand at={FALLEN_WRIST} dir={angleOf(FALLEN_ELBOW, FALLEN_WRIST)} fill={skin} palm={skin} dur={null} />
                </g>
              )}
            </g>
          </g>
          {slam > 0 && s < 3 && <Impact />}
          {s === 4 && (
            <g className="oni-death-dust">
              {DEATH_DUST.map(({ x, r, i }) => (
                <circle key={x} cx={x} cy={GROUND - r * 0.5} r={r} fill="url(#oni-dust)" style={{ '--i': i } as CSSProperties} />
              ))}
            </g>
          )}
          {s === 3 && (
            <g className="oni-kneel-dust">
              {KNEEL_DUST.map(({ x, r, i }) => (
                <circle key={x} cx={x} cy={GROUND - r * 0.5} r={r} fill="url(#oni-dust)" style={{ '--i': i } as CSSProperties} />
              ))}
            </g>
          )}
        </g>
      </g>
      </g>
      )}
    </svg>
  )
}
