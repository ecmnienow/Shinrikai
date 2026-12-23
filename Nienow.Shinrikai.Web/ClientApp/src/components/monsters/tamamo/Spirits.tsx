import type { CSSProperties } from 'react'
import { add, at, blob, frame, noise, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import type { DragonEvent, StudyCard } from '../Dragon'
import { GOLD } from './look'

/*
 * Os espíritos e a magia em volta da Tamamo: o céu do disfarce (lua e estrelas), a sombra da raposa de nove caudas que
 * se projeta atrás dela, o hagoromo, os kitsunebi, os ataques dela e os golpes do aluno. A luz vem da lua, no alto à
 * esquerda (116, 46), e do fogo-fátuo, que é laranja por fora e quase branco no miolo. Tudo que anima já tinha classe no
 * TamamoNoMae.css; o detalhe novo vai dentro dos mesmos grupos, para mover junto.
 */

// Kitsunebi em volta dela, que ela perde um a um, em proporção à vida que resta fora da isca.
const FLAME_SPOTS: Pt[] = [[176, 62], [606, 118], [212, 232], [138, 166]]
export const FLAME = 'M0 -30C3 -18 9 -10 9 0C9 7 4.5 11 0 11C-4.5 11 -9 7 -9 0C-9 -10 -3 -18 0 -30Z'
export const ARROW = 'M-40 0H0M-6 -2.6L0 0L-6 2.6M-36 -3.6L-30 0L-36 3.6M-32 -3.6L-26 0L-32 3.6'
// Kitsunebi com as palavras erradas: saem dela um a um e flutuam até o aluno.
const WISPS = 4
const WISP_GAP = 0.8
// Golpes e ataques por faixa: ofuda em branco (sem itens, nos atalhos do professor), flechas, folhas do vento do leque.
const THROWS: Pt[] = [[318, 128], [334, 160], [322, 192]]
const ARROW_HITS: Pt[] = [[338, 140], [364, 196], [394, 116]]
const GUST = 'M276 118C232 100 176 110 112 96M284 150C230 144 168 158 90 146M276 184C232 194 178 188 112 204'
const GUST_LEAVES = [0, 1, 2, 3, 4, 5].map((k) => ({ at: [262 - noise(k + 300) * 30, 104 + k * 18] as Pt, dx: -170 - noise(k + 310) * 90, dy: (noise(k + 320) - 0.5) * 70 }))
const MIASMA_PUFFS: [number, number, number][] = [[250, 150, 40], [196, 128, 34], [204, 186, 30], [146, 158, 38]]

// Lua crescente (no lugar dela, antes do giro de -30°): o disco inteiro com a luz cinérea, o halo, os mares e a
// borda da sombra. MOON_DISC é o círculo todo; o crescente é a parte acesa à esquerda.
const MOON = 'M0 -12A12 12 0 1 0 0 12A14 14 0 0 1 0 -12Z'
const MOON_DISC = 'M-12 0A12 12 0 1 0 12 0A12 12 0 1 0 -12 0Z'
// Mares escuros (maria) que caem dentro do crescente.
const MARIA = [blob([-7.6, -4], 2.2, 1.6, 41, 0.4, 20), blob([-9, 2.4], 1.6, 2.4, 53, 0.4), blob([-5.4, 6.6], 2, 1.3, 67, 0.4, -15), blob([-3.6, -8.6], 1.3, 0.9, 79, 0.3)].join('')
// Crateras pequenas com a borda clara, no lado aceso.
const CRATERS: [number, number, number][] = [[-10.2, -1.2, 0.7], [-6.4, 9, 0.6], [-8.8, 6, 0.45], [-4.8, -10, 0.5], [-10.6, 3.8, 0.4]]
// A borda da sombra (terminador), que não é um corte seco: o arco de dentro do crescente.
const TERMINATOR = 'M0 -12A14 14 0 0 0 0 12'
// Anéis do halo em volta da lua (raio, espessura, opacidade).
const MOON_RINGS: [number, number, number][] = [[17, 3, 0.08], [24, 1.2, 0.06], [31, 0.6, 0.05]]
const STAR = 'M0 -5Q.6 -.6 5 0Q.6 .6 0 5Q-.6 .6 -5 0Q-.6 -.6 0 -5Z'
// Cruz de difração das estrelas mais fortes, girada 45° da estrela.
const GLINT = 'M-3.4 -3.4L3.4 3.4M3.4 -3.4L-3.4 3.4'
const STARS: Pt[] = [[82, 92], [152, 24], [252, 16], [528, 28], [602, 58], [644, 184], [96, 236], [480, 14]]
// Cor de cada estrela: ouro, branco-azulado ou âmbar.
const STAR_TINT = ['#E8C66A', '#F2EEDC', '#E8C66A', '#D8E2F6', '#F0B860', '#E8C66A', '#F2EEDC', '#E8C66A']

/**
 * Sombra da raposa de nove caudas, projetada atrás dela: a cabeça vista de perfil, olhando para a esquerda, com o
 * focinho comprido, as orelhas altas, a gola de pelo e, atrás, as nove caudas abertas em leque como chamas.
 */
const FOX_SHADOW = 'M200 128C222 120 248 112 270 104C284 98 296 92 304 86L318 22L338 78C342 77 346 77 350 78L366 26L376 90C392 104 400 126 402 150C404 168 404 182 404 196C380 190 356 182 334 174C314 166 296 158 280 152C262 146 246 142 232 140C218 138 206 136 200 132Z'
const FOX_EYE = 'M292 106Q300 100 311 103Q301 108 292 106Z'
// Pupila em fenda e o brilho em volta do olho.
const FOX_PUPIL = 'M301.6 102.6Q302.6 104.4 301.8 106.4Q300.8 104.4 301.6 102.6Z'
// Concha de dentro das orelhas e os tufos de pelo que saem dela.
const FOX_EAR_INNER = 'M320 34L333 76C330 76 327 77 324 78L318 44Z M366 38L372 86C369 85 366 85 363 85L362 46Z'
const FOX_EAR_TUFTS = 'M322 70L316 62M326 72L321 60M366 80L360 70M369 82L366 68'
// Gola de pelo da bochecha e do pescoço, em mechas pontudas que varrem para trás.
const FOX_RUFF = 'M262 140L270 150L274 142L284 154L288 144L298 158L302 148L314 162L318 152L330 168L334 158L346 172L350 162L362 178L364 168L378 184L380 174L394 190'
// Testa, cana do focinho, lábio com a comissura subindo, o nariz e as presas.
const FOX_BROW = 'M286 98C294 94 304 92 314 94C320 96 326 98 330 102'
const FOX_MUZZLE = 'M206 126C224 120 246 114 268 110C278 108 288 106 292 106'
const FOX_LIP = 'M204 132C220 134 240 138 256 140C264 140 272 136 278 128'
const FOX_NOSE = 'M198 128C200 125 204 125 206 127C205 130 202 131 199 131Z'
const FOX_FANGS = 'M232 137L234 143L236 138Z M248 139L250 146L252 140Z'
// Bigodes finos saindo do focinho.
const FOX_WHISKERS = 'M226 128C214 132 200 140 188 150M232 130C222 138 212 148 204 160M230 124C216 122 200 122 186 126'
// Raiz das caudas, na anca da sombra, e o leque delas (ângulo de -98° a -8°).
const TAIL_BASE: Pt = [398, 176]
const foxTail = (k: number) => {
  const a = -98 + k * 11.25 + (noise(k + 600) - 0.5) * 5
  const len = 118 + noise(k + 610) * 34
  const curl = (noise(k + 620) - 0.5) * 50 + 18
  const spine: Pt[] = [TAIL_BASE, add(TAIL_BASE, polar(len * 0.35, a + curl * 0.2)), add(TAIL_BASE, polar(len * 0.75, a - curl * 0.4)), add(TAIL_BASE, polar(len, a - curl))]
  const width = 15 + noise(k + 630) * 6
  const side = (s: number) => samples(14).map((t, i) => {
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    // Lóbulos de pelo: a cada dois pontos a borda sai um pouco, como as caudas em chama das pinturas.
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(0.999, Math.pow(t, 0.7))), 0.6) * (i % 2 ? 1.12 : 0.94) + 2 * (1 - t)
    return pt([x + nx * w * s, y + ny * w * s])
  })
  const tip = at(spine, 1.04)
  // Fios de pelo por dentro: correm da raiz para a ponta a uma fração s da largura, puxados para o eixo no fim.
  const strand = (s: number, t0: number, t1: number) => `M${samples(6).map((u) => {
    const t = t0 + (t1 - t0) * u
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(0.999, Math.pow(t, 0.7))), 0.6) * s * (1 - 0.35 * u)
    return pt([x + nx * w, y + ny * w])
  }).join('L')}`
  const strands = [[-0.6, 0.12, 0.62], [0.55, 0.2, 0.7], [-0.25, 0.4, 0.9], [0.3, 0.46, 0.94]].map(([s, a, b]) => strand(s, a, b)).join('')
  // A ponta em chama: duas línguas que se soltam da cauda e se curvam para o lado do giro.
  const [tx, ty] = tip
  const { nx, ny } = frame(spine, 0.98)
  const flick = `M${pt(tip)}q${num(nx * 6 - ny * 4)} ${num(ny * 6 + nx * 4)} ${num(nx * 3 - ny * 12)} ${num(ny * 3 + nx * 12)}M${num(tx - nx * 3)} ${num(ty - ny * 3)}q${num(-nx * 5 - ny * 3)} ${num(-ny * 5 + nx * 3)} ${num(-nx * 2 - ny * 9)} ${num(-ny * 2 + nx * 9)}`
  return { outline: `M${side(1).join('L')}L${pt(tip)}L${side(-1).reverse().join('L')}Z`, spine, strands, flick }
}
const FOX_TAILS = Array.from({ length: 9 }, (_, k) => foxTail(k))
const FOX_TAIL_PATH = FOX_TAILS.map((t) => t.outline).join('')
// A espinha de cada cauda, mais clara: o brilho maligno que corre por dentro delas.
const FOX_TAIL_SPINES = FOX_TAILS.map(({ spine }) => `M${pt(at(spine, 0.2))}C${pt(at(spine, 0.45))} ${pt(at(spine, 0.7))} ${pt(at(spine, 0.95))}`).join('')
const FOX_TAIL_STRANDS = FOX_TAILS.map((t) => t.strands).join('')
const FOX_TAIL_FLICKS = FOX_TAILS.map((t) => t.flick).join('')
// Patas da frente esticadas para a esquerda, de bote, saindo por baixo da gola de pelo (à esquerda da figura): o
// antebraço, o pulso dobrado e a pata espalmada com as garras.
const FOX_LEGS = 'M296 160C284 182 268 210 254 236C248 248 242 258 236 266L228 270C224 272 222 276 226 278L250 278C256 276 258 272 256 268L262 256C276 230 292 204 308 180Z M318 170C310 196 298 226 288 252C284 262 280 272 276 280L268 284C264 286 262 290 266 292L290 292C296 290 298 286 296 282L300 270C310 244 322 214 334 186Z'
const FOX_CLAWS = 'M228 276l-6 3M234 278l-5 4M241 278l-3 5M248 278l-1 5M268 290l-6 3M274 292l-5 4M281 292l-3 5M288 292l-1 5'
// Músculos e o pelo da perna, em traços que descem.
const FOX_LEG_FUR = 'M290 172C280 192 270 212 260 232M300 182L294 194M312 182C304 206 296 228 288 250M318 196L312 208M262 244L256 252M292 256L286 264'

/**
 * Hagoromo: a faixa de seda que flutua em volta dela, passando por cima da cabeça. A largura segue o cosseno ao longo
 * do caminho, então a fita parece torcer e mostrar o lado estreito; nas pontas ela afina.
 */
const RIBBON_PATH: Pt[][] = [
  [[404, 140], [440, 110], [474, 62], [446, 34]],
  [[446, 34], [416, 8], [334, 18], [282, 38]],
  [[282, 38], [232, 58], [208, 98], [224, 128]],
  [[224, 128], [236, 150], [220, 176], [192, 188]],
]
// Cada ponto da fita: o centro, a normal, a meia largura e o lado que está para cima (o sinal do cosseno da torção).
const RIBBON_STEPS = 30
const RIBBON_POINTS = RIBBON_PATH.flatMap((c, k) => Array.from({ length: RIBBON_STEPS }, (_, i) => {
  const t = i / RIBBON_STEPS
  const u = (k + t) / RIBBON_PATH.length
  const center = at(c, t)
  const { nx, ny } = frame(c, t)
  const twist = Math.cos(u * Math.PI * 3)
  const w = (1.2 + 5.5 * Math.abs(twist)) * Math.pow(Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, u))), 0.35)
  return { center, nx, ny, w, twist, u }
}))
type RibbonPoint = (typeof RIBBON_POINTS)[number]
const edge = ({ center: [x, y], nx, ny }: RibbonPoint, w: number) => pt([x + nx * w, y + ny * w])
// Fita com a meia largura dada por ponto (fração da largura toda), de um lado ao outro.
const band = (scale: (p: RibbonPoint) => number) => {
  const top = RIBBON_POINTS.map((p) => edge(p, p.w * scale(p)))
  const bottom = RIBBON_POINTS.map((p) => edge(p, -p.w * scale(p))).reverse()
  return `M${top.join('L')}L${bottom.join('L')}Z`
}
const RIBBON = band(() => 1)
// O avesso, mais claro: só onde a torção vira a fita (cosseno negativo) ele aparece.
const RIBBON_LINING = band((p) => (p.twist < 0 ? 1 : 0))
// A sombra do lado de baixo da fita, onde ela se dobra para longe da lua.
const RIBBON_SHADE = band((p) => (p.twist > 0 ? 0.45 : 0))
// Barra dourada tecida rente a cada borda e o brilho da seda onde a fita torce (|cos| no meio do caminho).
const RIBBON_TRIM = ['top', 'bottom'].map((s) => `M${RIBBON_POINTS.map((p) => edge(p, p.w * (s === 'top' ? 0.72 : -0.72))).join('L')}`).join('')
const RIBBON_SHEEN = RIBBON_POINTS.map((p, i) => {
  const lit = (q?: RibbonPoint) => q != null && Math.abs(q.twist) > 0.25 && Math.abs(q.twist) < 0.7
  if (!lit(p)) return ''
  return `${lit(RIBBON_POINTS[i - 1]) ? 'L' : 'M'}${edge(p, p.w * 0.25)}`
}).join('')
// Padrão tecido: losangos (hishi) ao longo do meio, só onde a fita está larga e de frente.
const RIBBON_DIAMONDS = RIBBON_POINTS.filter((p, i) => i % 4 === 2 && Math.abs(p.twist) > 0.75 && p.u > 0.04 && p.u < 0.96).map(({ center: [x, y], nx, ny }) => {
  const [tx, ty] = [ny, -nx]
  const r = 2
  return `M${pt([x + tx * r, y + ty * r])}L${pt([x + nx * r * 0.8, y + ny * r * 0.8])}L${pt([x - tx * r, y - ty * r])}L${pt([x - nx * r * 0.8, y - ny * r * 0.8])}Z`
}).join('')
// Fio de luar: a borda da fita cuja normal aponta para a lua (alto à esquerda) pega o brilho frio, em trechos.
const MOON_DIR: Pt = [-0.6, -0.8]
const RIBBON_RIM = RIBBON_POINTS.map((p, i) => {
  const side = p.nx * MOON_DIR[0] + p.ny * MOON_DIR[1] > 0 ? 1 : -1
  const facing = Math.abs(p.nx * MOON_DIR[0] + p.ny * MOON_DIR[1]) > 0.35
  const prev = RIBBON_POINTS[i - 1]
  const was = prev != null && Math.abs(prev.nx * MOON_DIR[0] + prev.ny * MOON_DIR[1]) > 0.35
  return facing ? `${was ? 'L' : 'M'}${edge(p, p.w * side * 0.96)}` : ''
}).join('')
// Bordado de nuvens (kumo) em fio de ouro: uma espiral dupla a cada trecho largo e de frente, entre os losangos.
const RIBBON_CLOUDS = RIBBON_POINTS.filter((p, i) => i % 8 === 6 && Math.abs(p.twist) > 0.8 && p.u > 0.06 && p.u < 0.94).map(({ center: [x, y], nx, ny }) => {
  const [tx, ty] = [ny, -nx]
  const at2 = (a: number, b: number) => pt([x + tx * a + nx * b, y + ty * a + ny * b])
  return `M${at2(-3, 0.6)}C${at2(-3, -1.6)} ${at2(-0.6, -1.6)} ${at2(-0.8, 0)}C${at2(-1, 0.8)} ${at2(-1.8, 0.6)} ${at2(-1.6, 0)}M${at2(-0.8, 0)}C${at2(0.6, -1.4)} ${at2(3, -1)} ${at2(3, 0.6)}C${at2(3, 1.2)} ${at2(2, 1.2)} ${at2(2, 0.4)}`
}).join('')
// A ponta de baixo passa entre os kitsunebi da esquerda e pega o reflexo laranja deles.
const RIBBON_WARM = band((p) => (p.u > 0.72 ? Math.min(1, (p.u - 0.72) * 5) : 0))
// Franja de fios nas duas pontas da fita.
const RIBBON_FRINGE = [RIBBON_POINTS[0], RIBBON_POINTS[RIBBON_POINTS.length - 1]].map(({ center: [x, y] }, k) => {
  const dir = k ? polar(1, 150) : polar(1, 20)
  return [-1.6, -0.6, 0.4, 1.4].map((o) => `M${num(x + o)} ${num(y)}l${num(dir[0] * 6)} ${num(dir[1] * 6 + 2)}`).join('')
}).join('')
// Traço ao longo da fita só nos pontos que passam em keep, a off meias larguras do centro (sobe e desce com a torção).
const along = (keep: (p: RibbonPoint) => boolean, off: (p: RibbonPoint) => number) => RIBBON_POINTS.map((p, i) => {
  if (!keep(p)) return ''
  return `${i && keep(RIBBON_POINTS[i - 1]) ? 'L' : 'M'}${edge(p, p.w * off(p))}`
}).join('')
// Caimento da seda: onde a fita se abre larga, o peso dela a enruga em vincos compridos que ondulam de leve; onde a
// torção a vira, a seda se dobra em leque a partir do ponto mais estreito.
const RIBBON_FOLDS = [-0.42, 0.08, 0.5].map((o, j) => along((p) => Math.abs(p.twist) > 0.55, (p) => (o + 0.1 * Math.sin(p.u * 46 + j * 2)) * Math.sign(p.twist))).join('')
const RIBBON_CREASES = RIBBON_POINTS.flatMap((p, i) => {
  if (i < 4 || i > RIBBON_POINTS.length - 5 || Math.sign(p.twist) === Math.sign(RIBBON_POINTS[i - 1].twist)) return []
  return [-4, 4].flatMap((d) => [0.85, -0.85].map((k) => `M${pt(p.center)}L${edge(RIBBON_POINTS[i + d], RIBBON_POINTS[i + d].w * k)}`))
}).join('')
// A borda virada para o kitsunebi que paira baixo, à esquerda: a seda pega o laranja dele.
const LOW_WISP: Pt = [212, 232]
const nearWisp = ({ center: [x, y] }: RibbonPoint) => Math.hypot(LOW_WISP[0] - x, LOW_WISP[1] - y) < 120
const RIBBON_FIRELIT = along(nearWisp, ({ center: [x, y], nx, ny }) => 0.9 * Math.sign(nx * (LOW_WISP[0] - x) + ny * (LOW_WISP[1] - y)))

// Kitsunebi: as línguas de lado, a chama e o miolo, a base quente e a ponta que se solta em voluta.
const TONGUE = 'M0 -20C2 -12 6 -6 6 0C6 5 3 7 0 7C-3 7 -6 5 -6 0C-6 -6 -2 -12 0 -20Z'
const FLAME_CURL = 'M0 -29C-1.4 -32 -0.6 -35 1.6 -36C3 -36.4 3.6 -35 3 -34'
// Fios de calor que sobem por dentro da chama, mais claros.
const FLAME_VEINS = 'M-3 6C-4 -2 -2 -10 0 -18M3 5C3.6 -2 2.6 -8 1 -14'
// Anel de fogo-fátuo que gira em volta da chama, achatado em perspectiva, e as brasas que se soltam dela.
const EMBERS: [number, number, number][] = [[-12, -26, 0.9], [10, -34, 0.7], [-4, -44, 0.6], [14, -18, 0.8], [-16, -8, 0.5], [6, -52, 0.45]]

// Folha de bordo de sete lóbulos com o pecíolo, para o vento do leque (raio 1: escala pelo uso).
const MOMIJI = (() => {
  const lobes = [-225, -180, -135, -90, -45, 0, 45]
  const len = [0.55, 0.8, 0.95, 1, 0.95, 0.8, 0.55]
  const p = (deg: number, r: number) => pt(polar(r * 3.2, deg))
  return `${lobes.map((d, i) => `${i ? 'L' : 'M'}${p(d - 18, 0.34)}L${p(d, len[i])}`).join('')}L${p(63, 0.34)}L${p(84, 0.3)}L${p(90, 0.95)}L${p(96, 0.3)}Z`
})()
// Correntes do vento: redemoinhos e fios finos que acompanham as três rajadas.
const GUST_CURLS = 'M240 112C226 104 214 110 216 120C218 128 230 126 230 118M196 150C182 142 168 150 172 160C176 168 188 164 186 156M222 190C210 182 196 188 198 198C200 206 212 204 212 196'
const GUST_THREADS = 'M268 128C230 118 186 126 140 118M272 168C236 164 196 172 150 168M262 106C228 92 190 98 150 88M270 198C238 204 198 204 160 214'
// Rajada de kitsunebi (≤50%): o leque de fogo da mão até o aluno. Tudo fica dentro do cone (x 92..250, y 92..196),
// porque a animação escala a partir da borda direita da caixa dele.
const BLAST_CONE = 'M250 136L92 92Q64 144 92 196L250 160Z'
const BLAST_CORE = 'M250 142L118 118Q104 144 118 170L250 154Z'
const BLAST_STREAKS = 'M244 140C206 132 160 122 110 108M244 148C200 146 156 146 104 144M244 156C206 162 160 170 110 182M236 138C210 128 180 116 150 104M236 158C210 168 180 178 150 188'
const BLAST_FLAMES: [number, number, number][] = [[160, 128, 0.5], [118, 150, 0.5], [170, 168, 0.5], [134, 118, 0.38], [140, 178, 0.4], [196, 146, 0.42], [104, 132, 0.32], [108, 168, 0.34]]
const BLAST_SPARKS: Pt[] = [[226, 130], [210, 162], [184, 120], [150, 106], [128, 186], [100, 150], [176, 186], [204, 138]]
// Cabeça de raposa que se forma no fogo da rajada, olhando para o aluno: a silhueta das orelhas e do focinho, os olhos
// e a boca abertos no clarão. Fica dentro do cone, no meio dele.
const BLAST_FOX = 'M196 140C184 136 172 136 160 140L150 142C146 142 142 144 140 146C144 148 148 150 152 150L162 152C172 156 184 158 194 154L204 158L208 146L214 134L204 138Z'
const BLAST_FOX_EARS = 'M190 138L198 124L204 138Z M200 140L212 128L212 144Z'
const BLAST_FOX_EYES = 'M170 142Q175 139 180 142Q175 143.6 170 142Z'
const BLAST_FOX_MOUTH = 'M146 147C154 148 162 149 172 150'
// Ondas de calor que tremem por cima do cone.
const BLAST_HEAT = 'M236 126C226 122 220 128 210 124C200 120 194 126 184 122M232 170C222 174 214 168 204 172C194 176 186 170 176 174M200 112C192 108 186 112 178 108'
// Fumaça de fuligem rolando nas bordas do cone, que o fogo deixa para trás, e o choque onde a rajada bate no aluno: os
// arcos da onda de calor e o clarão na boca do cone.
const BLAST_SMOKE = [[224, 132, 6], [200, 124, 7], [174, 116, 8], [146, 108, 8], [120, 102, 7], [218, 164, 6], [192, 172, 7], [164, 180, 8], [134, 186, 7]].map(([x, y, r], k) => blob([x, y], r, r * 0.7, 1600 + k, 0.35)).join('')
const BLAST_SMOKE_CURLS = 'M212 128C206 122 198 124 198 130M160 112C154 106 146 108 146 114M206 168C200 174 192 172 192 166M150 184C144 190 136 188 136 182'
const BLAST_SHOCK = 'M104 112Q94 144 104 176M112 118Q104 144 112 170M98 124Q92 144 98 164'

// Anel de nove chamas pequenas que se abre com a cura, uma por cauda (simétrico em volta de 370, 170).
const HEAL_FLAMES = Array.from({ length: 9 }, (_, k) => add([370, 170], polar(90, -90 + k * 40)))
// Ondas de pressão que saem do leque no golpe de vento, e a areia e as agulhas de pinheiro levantadas no rasante.
const GUST_ARCS = [18, 28, 38].map((r) => `M${pt(add([286, 150], polar(r, 140)))}A${r} ${r} 0 0 1 ${pt(add([286, 150], polar(r, 220)))}`).join('')
const GUST_DUST = Array.from({ length: 22 }, (_, k) => `M${num(120 + noise(k + 340) * 150)} ${num(196 + noise(k + 350) * 18)}h${num(-2 - noise(k + 360) * 5)}`).join('')
const GUST_NEEDLES = Array.from({ length: 8 }, (_, k) => {
  const [x, y] = [130 + noise(k + 370) * 130, 110 + noise(k + 380) * 90]
  const a = noise(k + 390) * 180
  return `M${pt([x, y])}l${pt(polar(4, a))}M${pt([x, y])}l${pt(polar(4, a + 24))}`
}).join('')
// Folha de ginkgo, em leque, entre as de bordo.
const GINKGO = 'M0 3L-0.4 0C-3 -0.6 -4 -2.6 -3.4 -4.2C-1.6 -3.2 -0.6 -3.8 0 -4.6C0.6 -3.8 1.6 -3.2 3.4 -4.2C4 -2.6 3 -0.6 0.4 0Z'
// Gavinhas do miasma que se esticam das nuvens (raio 1) e as gotas pesadas que pingam delas.
const TENDRILS = 'M-0.9 0.2C-1.1 0.5 -1.3 0.5 -1.4 0.3C-1.45 0.15 -1.3 0.1 -1.25 0.2M0.8 -0.4C1.1 -0.7 1.3 -0.6 1.3 -0.4C1.3 -0.25 1.15 -0.25 1.15 -0.35M-0.3 0.7C-0.35 0.95 -0.5 1.05 -0.65 1'
const DRIPS = 'M-0.2 0.68C-0.24 0.78 -0.22 0.86 -0.18 0.88C-0.14 0.86 -0.12 0.78 -0.16 0.68Z M0.36 0.6C0.33 0.68 0.35 0.74 0.38 0.75C0.41 0.74 0.43 0.68 0.4 0.6Z'
// Rastro do kitsunebi da palavra errada: a esteira que fica à direita (ele voa para a esquerda) com as brasas nela.
const WAKE = 'M4 -6C14 -8 26 -6 40 -12C30 -2 16 4 4 4Z'
const WAKE_SPARKS: Pt[] = [[16, -6], [24, -4], [32, -9], [38, -6], [12, 0]]
// Volutas do miasma, em coordenadas da nuvem (raio 1), e a caveira sutil que se forma nelas.
const VOLUTE = 'M-0.7 0.1C-0.7 -0.4 -0.3 -0.6 0 -0.4C0.3 -0.2 0.2 0.2 -0.1 0.2M0.2 0.4C0.5 0.4 0.7 0.1 0.6 -0.2M-0.4 -0.55C-0.1 -0.75 0.4 -0.7 0.6 -0.45'
const SKULL = 'M-0.3 -0.1C-0.34 -0.4 0.34 -0.4 0.3 -0.1C0.29 0 0.22 0.05 0.2 0.1C0.2 0.18 0.14 0.24 0 0.25C-0.14 0.24 -0.2 0.18 -0.2 0.1C-0.22 0.05 -0.29 0 -0.3 -0.1Z'
const SKULL_HOLES = 'M-0.2 -0.14C-0.2 -0.22 -0.06 -0.22 -0.06 -0.12C-0.08 -0.06 -0.18 -0.06 -0.2 -0.14Z M0.2 -0.14C0.2 -0.22 0.06 -0.22 0.06 -0.12C0.08 -0.06 0.18 -0.06 0.2 -0.14Z M0 -0.04L-0.03 0.04H0.03Z'
const SKULL_TEETH = 'M-0.14 0.2V0.26M-0.05 0.2V0.27M0.05 0.2V0.27M0.14 0.2V0.26'

// Ofuda arremessado: o papel com a borda, as pinceladas do encantamento em cima e o selo vermelho embaixo.
const OFUDA_WRITING = 'M-1 -9.4C0.4 -9 1 -8.4 0.6 -7.6M-1.8 -6.6H1.6M0 -6.6V-3.4C-0.8 -2.6 -1.6 -2.4 -2 -2.6M0.2 -4.8C1 -4.2 1.6 -3.4 1.8 -2.6M-1.6 -1H1.4M-1.2 0.4C-0.4 1.2 0.6 1.4 1.6 1M0 -1V3.6C-0.6 4.2 -1.2 4.4 -1.8 4.2'
const OFUDA_SEAL = 'M-0.9 7.7H0.9M-0.9 8.5H0.9M0 7.4V9.6'
// Flecha dos caçadores (a mesma de ARROW, em peças): haste de bambu com os nós, a ponta de ferro, as penas de gavião
// listradas (takanoha) e o entalhe.
const SHAFT = 'M-40 0H-6'
const SHAFT_NODES = 'M-22 -0.8V0.8M-12 -0.8V0.8'
const HEAD = 'M-7 -1.6L0 0L-7 1.6L-6 0Z'
const VANE_TOP = 'M-37.6 -0.4C-36 -3.6 -31 -4.4 -26 -3.8L-28.4 -0.4Z'
const VANE_BOTTOM = 'M-37.6 0.4C-36 3.6 -31 4.4 -26 3.8L-28.4 0.4Z'
const VANE_BARS = 'M-35 -0.6L-34.2 -3.6M-32 -0.6L-31.2 -4M-29.6 -0.6L-29 -3.9M-35 0.6L-34.2 3.6M-32 0.6L-31.2 4M-29.6 0.6L-29 3.9'
const NOCK = 'M-40 -1L-41.6 -1.6M-40 1L-41.6 1.6'
// Rastro do voo: riscos finos atrás das penas, que a flecha arrasta.
const ARROW_TRAIL = 'M-44 -1.6H-64M-44 0H-74M-44 1.6H-60'
// A corda de cânhamo enrolada na haste junto das penas e da ponta (o hazu-maki e o ne-maki).
const WRAPS = 'M-38.6 -0.8V0.8M-38 -0.8V0.8M-37.4 -0.8V0.8M-9 -0.8V0.8M-8.4 -0.8V0.8'

/*
 * Ofuda pregado no palácio, em papel washi de fibra de kōzo: a borda irregular (mimi) de papel feito à mão, as fibras
 * longas que aparecem contra a luz, a dobra de quando foi guardado no quimono, a tachinha de bronze que o prende no
 * alto, as pinceladas do encantamento acima e abaixo da palavra (em tinta clara, para não competir com ela) e o selo
 * vermelho do santuário com os caracteres em relevo branco. O papel tem 14 x 48 em volta da origem.
 */
const WASHI_W = 7
const WASHI_H = 24
// Borda de papel feito à mão: cada lado ondula e se desfia um pouco, sem cantos vivos.
const WASHI_EDGE = (() => {
  const side = (from: Pt, to: Pt, n: number, seed: number) => samples(n).slice(1).map((u, i) => {
    const [x, y] = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u]
    const j = (noise(seed + i) - 0.5) * 0.7
    return to[0] === from[0] ? `L${num(x + j)} ${num(y)}` : `L${num(x)} ${num(y + j)}`
  }).join('')
  const [l, r, t, b] = [-WASHI_W, WASHI_W, -WASHI_H, WASHI_H]
  return `M${l} ${t}${side([l, t], [r, t], 7, 1100)}${side([r, t], [r, b], 20, 1120)}${side([r, b], [l, b], 7, 1150)}${side([l, b], [l, t], 20, 1170)}Z`
})()
// Fibras de kōzo: fios curtos e curvos espalhados no papel, mais visíveis na borda, onde o papel é mais fino.
const WASHI_FIBERS = Array.from({ length: 34 }, (_, k) => {
  const [x, y] = [(noise(k + 1200) - 0.5) * 9, (noise(k + 1240) - 0.5) * 42]
  const a = noise(k + 1280) * 180
  // Mais na vertical (a fibra corre no sentido da folha) e sem passar da borda.
  const len = 1.4 + noise(k + 1320) * 2
  const [dx, dy] = polar(len, 60 + a * 0.33)
  const [cx, cy] = polar(len * 0.5, 75 + a * 0.33)
  return `M${num(x)} ${num(y)}q${num(cx)} ${num(cy)} ${num(dx)} ${num(dy)}`
}).join('')
// Pó e manchas do tempo: o papel amarela nos cantos e onde a mão segurou.
const WASHI_STAINS = [blob([-4.6, 20], 2.4, 3.2, 1360, 0.4), blob([5, -20.6], 1.8, 2.2, 1370, 0.4), blob([4.2, 12], 1.2, 1.6, 1380, 0.5)].join('')
// A dobra horizontal: o vinco aceso de um lado e na sombra do outro, e o canto de baixo que levanta com o vento.
const WASHI_FOLD = `M${-WASHI_W} 6.2${samples(6).slice(1).map((u, i) => `L${num(-WASHI_W + u * 2 * WASHI_W)} ${num(6.2 + (noise(i + 1390) - 0.5) * 0.4)}`).join('')}`
const WASHI_CURL = 'M3.4 24L7 20.4L7 24Z'
const WASHI_CURL_BACK = 'M3.4 24C4.6 23.6 6 22.4 7 20.4C6.2 22.6 5.4 23.6 3.4 24Z'
// Encantamento: as pinceladas do alto (o nome do kami, em cima) e de baixo (a fórmula de selar), em tinta diluída.
const SPELL_TOP = 'M-2.6 -20.4C-1 -20.8 1 -20.8 2.6 -20.2M0 -21.6V-17.6C-0.6 -17 -1.4 -16.8 -2 -17M-2 -19C-1 -18.6 1.2 -18.6 2.2 -19.2M1.2 -18.2C1.8 -17.6 2.2 -17 2.4 -16.4'
const SPELL_BOTTOM = 'M-2.4 9.2H2.2M-1.6 10.6C-0.6 11.2 0.8 11.2 1.8 10.6M0 9.2V14.4M-2.2 12.8C-1 12.4 1 12.4 2.4 12.8M-1.8 14.6L-0.6 13.6M1.8 14.6L0.6 13.6'
// Linhas finas dos lados da palavra (os dois fios do kekkai que a cercam).
const SPELL_SIDES = 'M-4.6 -15V7M4.6 -15V7M-4.6 -15L-3.6 -16M4.6 -15L3.6 -16M-4.6 7L-3.6 8M4.6 7L3.6 8'
// Selo do santuário (6 x 5 em 17): a borda dupla e os traços em relevo branco, com a tinta que vazou nas fibras.
const SEAL_CARVE = 'M-2.2 17.8H2.2M-1.4 18.8V21.2M1.4 18.8V21.2M-1.4 20H1.4M-2.2 21.4H2.2M0 18.2V19.4'
const SEAL_BLEED = [blob([-3, 17.6], 0.6, 0.4, 1400, 0.5), blob([3.2, 21.6], 0.5, 0.6, 1410, 0.5), blob([-2.4, 22.2], 0.4, 0.3, 1420, 0.5)].join('')
// Tachinha de bronze: a cabeça redonda com o brilho e a sombra que joga no papel.
const TACK: Pt = [0, -21.4]

// Kitsunebi por índice: escala, giro do anel em perspectiva, tom do brilho e se carrega a hoshi-no-tama, a joia da raposa
// que arde no miolo do fogo (a do primeiro, o mais perto da lua).
const WISP_LOOK: { scale: number; tilt: number; tint: string; ring: string; jewel: boolean }[] = [
  { scale: 1, tilt: -8, tint: '#FFD98A', ring: '#FFD98A', jewel: true },
  { scale: 0.86, tilt: 10, tint: '#FFB45A', ring: '#FFC46A', jewel: false },
  { scale: 0.92, tilt: -4, tint: '#BFE0FF', ring: '#D8ECFF', jewel: false },
  { scale: 0.78, tilt: 14, tint: '#FF9A5A', ring: '#FFB45A', jewel: false },
]
// Luz dos kitsunebi na areia (o chão fica em y 292): a poça encolhe e esmaece quanto mais alto o fogo paira, e as
// cristas do ancinho mais perto pegam o brilho em arcos.
const GROUND = 292
const poolOf = (y: number) => Math.max(0, 1 - (GROUND - y) / 260)
const RAKE_GLINTS = 'M-22 -2Q-11 -4 0 -2.4Q11 -4 22 -2M-16 3Q-6 1.4 4 3Q12 1.6 18 3M-8 -6Q0 -7.4 8 -6'
// Faíscas do impacto (direção e alcance) para os golpes do aluno; na mesma animação das da mão.
const IMPACT_SPARKS: Pt[] = [[14, -10], [18, 4], [8, 14], [-6, -16], [12, -20], [-4, 12], [20, -4]]
const SPARK = 'M0 -2.6Q1 0 0 2.6Q-1 0 0 -2.6Z'
// Hoshi-no-tama: a joia em forma de cebola (hōju) com a ponta em chama e o anel de luz.
const JEWEL = 'M0 -6C1.6 -4.4 3.6 -2.6 3.6 0C3.6 2.4 2 3.6 0 3.6C-2 3.6 -3.6 2.4 -3.6 0C-3.6 -2.6 -1.6 -4.4 0 -6Z'
const JEWEL_LINES = 'M-2.6 -0.6C-1 -1.4 1 -1.4 2.6 -0.6M-3 1.2C-1 0.4 1 0.4 3 1.2'
// Brasas que cada kitsunebi solta, sorteadas por índice (além das fixas de todos).
const wispEmbers = (i: number) => Array.from({ length: 5 }, (_, k): [number, number, number] => [(noise(i * 13 + k + 1500) - 0.5) * 30, -20 - noise(i * 13 + k + 1520) * 36, 0.35 + noise(i * 13 + k + 1540) * 0.5])
// Fios de fumaça clara que sobem da ponta da chama e se enrolam (por índice, em tons diferentes).
const wispSmoke = (i: number) => {
  const sway = (noise(i + 1560) - 0.5) * 10
  return `M0 -32C${num(sway * 0.4)} -40 ${num(sway)} -44 ${num(sway * 0.6)} -50C${num(sway * 0.2)} -54 ${num(sway * 0.8)} -58 ${num(sway * 1.2)} -60`
}

// A lua do disfarce perde a cor conforme ele cai: o halo fica avermelhado e um fiapo de nuvem escura atravessa o disco.
const MOON_WISP = 'M-22 2C-14 -1 -6 1 2 -1C8 -2.4 14 -1 20 -3C14 1 6 3 -2 3C-10 4 -16 3 -22 2Z'
// Estrela cadente (nagareboshi) do alto à direita, só com o disfarce inteiro: o rastro afinando e a cabeça.
const SHOOTING = 'M452 24L486 10'
// Grupo de estrelas fracas ligadas (a Plêiade, subaru), à esquerda da lua: pontinhos sem animação.
const SUBARU: Pt[] = [[42, 60], [46, 57.6], [49.4, 59.4], [45.2, 61.4], [50.6, 62.4], [47.6, 64.6], [43.4, 64]]

// A sombra da raposa no fim (≤25%): o pelo do lombo eriçado, o segundo olho do outro lado, o hálito que sai da boca,
// as pontas das caudas pegando fogo e o arranhão das garras no chão. A orla roxa do ódio contorna tudo.
const FOX_BRISTLES = 'M376 90L382 84L384 92L390 86L392 96L398 90L398 102L404 98L402 112L408 110L404 124L410 124L404 136L410 140L404 150'
const FOX_FAR_EYE = 'M318 98Q323 95 328 97Q323 99.6 318 98Z'
const FOX_BREATH = 'M200 134C190 136 180 132 172 136C164 140 156 136 148 140M204 140C194 144 186 142 176 148C168 152 160 150 152 156'
const FOX_SCRATCHES = 'M222 286L210 300M230 288L220 302M238 288L230 302M264 296L252 310M272 298L264 312M280 298L274 312'
const FOX_TAIL_FIRES = FOX_TAILS.map(({ spine }) => at(spine, 1))

/** Item de estudo legível sobre o cenário: leitura em cima (furigana), texto e significado embaixo, com contorno escuro. */
export function Gloss({ card, size }: { card: StudyCard; size: number }) {
  return (
    <g textAnchor="middle" fill="#FFF4D6" stroke="#1A1020" strokeWidth={num(size * 0.14)} strokeLinejoin="round" paintOrder="stroke">
      {card.reading && <text y={num(-size * 0.68)} fontSize={num(size * 0.42)} lang="ja">{card.reading}</text>}
      <text y={num(size * 0.36)} fontSize={size} lang="ja">{card.text}</text>
      {card.meaning && <text y={num(size * 0.92)} fontSize={num(size * 0.42)} lang="pt-BR">{card.meaning}</text>}
    </g>
  )
}

/**
 * A lua crescente e as estrelas do disfarce, que se apagam com ele (opacity). Conforme o disfarce cai (fading), a lua
 * avermelha e um fiapo de nuvem escura a atravessa; com ele inteiro, uma estrela cadente risca o alto e a Plêiade brilha
 * à esquerda da lua.
 */
export function NightSky({ opacity }: { opacity: number }) {
  const def = useDef()
  const fading = 1 - opacity
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={def.id('spirit-moon-halo')}>
          <stop offset=".3" stopColor="#FFF2C8" stopOpacity={0.4} />
          <stop offset="1" stopColor="#FFF2C8" stopOpacity={0} />
        </radialGradient>
        {/* O crescente é mais claro na borda de fora (o limbo) e amarela para o terminador. */}
        <radialGradient id={def.id('spirit-moon')} gradientUnits="userSpaceOnUse" cx="-10" cy="-2" r="16">
          <stop offset="0" stopColor="#FFF6D2" />
          <stop offset=".55" stopColor="#F3D27A" />
          <stop offset="1" stopColor="#C8A050" />
        </radialGradient>
        <clipPath id={def.id('spirit-moon-clip')}><path d={MOON} /></clipPath>
        <linearGradient id={def.id('spirit-meteor')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFF6D8" stopOpacity={0} />
          <stop offset=".8" stopColor="#FFF6D8" stopOpacity={0.6} />
          <stop offset="1" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>
      {opacity > 0.9 && (
        <g>
          <path d={SHOOTING} stroke={def.url('spirit-meteor')} strokeWidth={0.9} strokeLinecap="round" />
          <circle cx="486" cy="10" r="1.1" fill="#FFFFFF" />
          <circle cx="486" cy="10" r="3" fill="#FFF6D8" opacity={0.25} />
        </g>
      )}
      <g fill="#D8E2F6">
        {SUBARU.map(([x, y], k) => <circle key={x} cx={x} cy={y} r={k % 3 ? 0.45 : 0.7} opacity={0.7} />)}
        <circle cx="46.4" cy="61.2" r="5.6" fill="#B8C8F0" opacity={0.06} />
      </g>
      <g transform="translate(116 46) rotate(-30)">
        <circle r="30" fill={def.url('spirit-moon-halo')} />
        {MOON_RINGS.map(([r, w, o]) => <circle key={r} r={r} fill="none" stroke="#F6E7C0" strokeWidth={w} opacity={o} />)}
        {/* Luz cinérea: a parte escura do disco, acesa de leve pela Terra. */}
        <path d={MOON_DISC} fill="#2E2C48" opacity={0.3} />
        <path d={MOON} fill={def.url('spirit-moon')} />
        <g clipPath={def.url('spirit-moon-clip')}>
          <path d={MARIA} fill="#B8975A" opacity={0.35} />
          {CRATERS.map(([x, y, r]) => (
            <g key={x}>
              <circle cx={x} cy={y} r={r} fill="#B8975A" opacity={0.4} />
              <path d={`M${num(x - r)} ${y}A${r} ${r} 0 0 1 ${num(x + r)} ${y}`} fill="none" stroke="#FFF8DC" strokeWidth={0.25} opacity={0.7} />
            </g>
          ))}
          <path d={TERMINATOR} fill="none" stroke="#8A6A30" strokeWidth={2.4} opacity={0.35} />
          {/* A lua da raposa: avermelha conforme o disfarce cai. */}
          <path d={MOON} fill="#D8603A" opacity={num(fading * 0.45)} />
        </g>
        {fading > 0.2 && <path d={MOON_WISP} fill="#1C1A34" opacity={num(Math.min(0.85, fading * 1.1))} transform="rotate(30) translate(0 3)" />}
        {/* O fiapo tem a borda de cima acesa pela lua que ele cobre. */}
        {fading > 0.2 && <path d="M-20 1.4C-12 -1.4 -4 0.6 2 -1.4C8 -2.8 14 -1.4 19 -3.2" fill="none" stroke="#F6E7C0" strokeWidth={0.3} opacity={num(fading * 0.4)} transform="rotate(30) translate(0 3)" />}
        <path d="M0 -12A12 12 0 1 0 0 12" fill="none" stroke="#FFFBEA" strokeWidth={0.6} opacity={0.6} />
      </g>
      {STARS.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${num(0.6 + noise(i + 70) * 0.6)})`}>
          <circle r="4" fill={STAR_TINT[i]} opacity={0.12} />
          <path className="tamamo-star" d={STAR} fill={STAR_TINT[i]} style={{ animationDelay: `${num(-noise(i + 80) * 3)}s` }} />
          {i % 3 === 0 && <path className="tamamo-star" d={GLINT} stroke={STAR_TINT[i]} strokeWidth={0.4} strokeLinecap="round" opacity={0.6} style={{ animationDelay: `${num(-noise(i + 80) * 3)}s` }} />}
          <circle r="0.9" fill="#FFFFFF" opacity={0.85} />
        </g>
      ))}
    </g>
  )
}

/**
 * A sombra da raposa projetada atrás dela, com as nove caudas, o olho aceso e a boca. No fim (fierce, ≤25%, quando a
 * sombra passa de 0,15) ela fica mais presente: a aura roxa atrás, o lombo eriçado, o segundo olho, o hálito, as pontas
 * das caudas em fogo e o arranhão das garras no chão.
 */
export function FoxShadow({ opacity }: { opacity: number }) {
  const def = useDef()
  const fierce = opacity > 0.15
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={def.id('spirit-fox-aura')} gradientUnits="userSpaceOnUse" cx="320" cy="140" r="190">
          <stop offset="0" stopColor="#7A1F5C" stopOpacity={0.7} />
          <stop offset=".6" stopColor="#4A1240" stopOpacity={0.3} />
          <stop offset="1" stopColor="#4A1240" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('spirit-fox-eye')}>
          <stop offset="0" stopColor="#FFD36A" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FF8A2A" stopOpacity={0} />
        </radialGradient>
      </defs>
      {fierce && <circle cx="320" cy="140" r="190" fill={def.url('spirit-fox-aura')} />}
      <path d={FOX_TAIL_PATH} fill="#3B1530" />
      <path d={FOX_TAIL_PATH} fill="none" stroke={fierce ? '#C04A9A' : '#7A2A60'} strokeWidth={fierce ? 1.4 : 0.8} opacity={0.6} />
      <path d={FOX_TAIL_SPINES} fill="none" stroke="#A04A84" strokeWidth={2.2} strokeLinecap="round" opacity={0.35} />
      <path d={FOX_TAIL_STRANDS} fill="none" stroke="#24091C" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
      <path d={FOX_TAIL_FLICKS} fill="none" stroke="#5A2048" strokeWidth={1.4} strokeLinecap="round" />
      <path d={FOX_LEGS} fill="#3B1530" />
      <path d={FOX_LEG_FUR} fill="none" stroke="#5A2048" strokeWidth={0.8} strokeLinecap="round" />
      <path d={FOX_CLAWS} fill="none" stroke="#1C0614" strokeWidth={1} strokeLinecap="round" />
      <path d={FOX_SHADOW} fill="#3B1530" />
      <path d={FOX_SHADOW} fill="none" stroke={fierce ? '#C04A9A' : '#7A2A60'} strokeWidth={fierce ? 1.4 : 0.8} opacity={0.5} />
      {fierce && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={FOX_BRISTLES} stroke="#3B1530" strokeWidth={2.4} />
          <path d={FOX_BRISTLES} stroke="#A04A84" strokeWidth={0.6} opacity={0.6} />
          <path d={FOX_BREATH} stroke="#8E5AA8" strokeWidth={2.6} opacity={0.25} />
          <path d={FOX_BREATH} stroke="#C9A6D8" strokeWidth={0.7} opacity={0.35} />
          <path d={FOX_SCRATCHES} stroke="#1C0614" strokeWidth={1.2} opacity={0.5} />
          <path d={FOX_SCRATCHES} stroke="#A04A84" strokeWidth={0.4} opacity={0.4} transform="translate(0.8 -0.6)" />
        </g>
      )}
      {fierce && FOX_TAIL_FIRES.map(([x, y]) => (
        <g key={x} transform={`translate(${num(x)} ${num(y)}) scale(.28)`}>
          <circle cy="-4" r="22" fill={def.url('tamamo-flame-glow')} />
          <path d={FLAME} fill={def.url('tamamo-flame-0')} />
          <path d={FLAME} fill={def.url('tamamo-flame-1')} transform="translate(0 4) scale(.6)" />
        </g>
      ))}
      <path d={FOX_EAR_INNER} fill="#24091C" />
      <path d={FOX_EAR_TUFTS} fill="none" stroke="#7A2A60" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
      <path d={FOX_RUFF} fill="none" stroke="#5A2048" strokeWidth={1.4} strokeLinejoin="round" />
      <path d={FOX_BROW} fill="none" stroke="#5A2048" strokeWidth={1.6} strokeLinecap="round" />
      <path d={FOX_MUZZLE} fill="none" stroke="#6A2858" strokeWidth={1} strokeLinecap="round" opacity={0.7} />
      <path d={FOX_LIP} fill="none" stroke="#1C0614" strokeWidth={1.6} strokeLinecap="round" />
      <path d={FOX_FANGS} fill="#C8A0B8" opacity={0.5} />
      <path d={FOX_NOSE} fill="#1C0614" />
      <path d={FOX_WHISKERS} fill="none" stroke="#6A2858" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
      <ellipse cx="301" cy="104.4" rx="16" ry="9" fill={def.url('spirit-fox-eye')} />
      <path d={FOX_EYE} fill="#FFB52A" />
      <path d={FOX_PUPIL} fill="#3B1530" />
      <path d="M293 106Q301 108.4 310 103.6" fill="none" stroke="#FFF0B0" strokeWidth={0.5} opacity={0.8} />
      {fierce && (
        <g>
          <ellipse cx="323" cy="97.4" rx="10" ry="6" fill={def.url('spirit-fox-eye')} opacity={0.7} />
          <path d={FOX_FAR_EYE} fill="#E8902A" />
          <path d="M323 95.8Q323.6 97.4 323.1 99Q322.5 97.4 323 95.8Z" fill="#3B1530" />
        </g>
      )}
    </g>
  )
}

/** O hagoromo flutuando em volta dela: a seda malva com o avesso claro, a barra dourada, o brilho da torção e os losangos. */
export function Hagoromo({ opacity }: { opacity: number }) {
  return (
    <g className="tamamo-ribbon" opacity={num(opacity)}>
      {/* Véu de luz em volta da seda celeste, que a faz parecer leve. */}
      <path d={RIBBON} fill="none" stroke="#C9A4E0" strokeWidth={5} strokeLinejoin="round" opacity={0.12} />
      <path d={RIBBON} fill="#7A5274" />
      <path d={RIBBON_SHADE} fill="#3E2440" opacity={0.35} />
      <path d={RIBBON_LINING} fill="#C9A4C4" opacity={0.85} />
      {/* Os vincos do peso da seda: a sombra de um lado, o fio de luz do outro. */}
      <path d={RIBBON_FOLDS} fill="none" stroke="#3E2440" strokeWidth={0.6} strokeLinecap="round" opacity={0.4} />
      <path d={RIBBON_FOLDS} fill="none" stroke="#E8D4F0" strokeWidth={0.3} strokeLinecap="round" opacity={0.3} transform="translate(0.5 -0.5)" />
      <path d={RIBBON_CREASES} fill="none" stroke="#3E2440" strokeWidth={0.45} strokeLinecap="round" opacity={0.45} />
      <path d={RIBBON_DIAMONDS} fill="none" stroke="#E6C878" strokeWidth={0.4} opacity={0.65} />
      <path d={RIBBON_WARM} fill="#FF9A3A" opacity={0.16} />
      <path d={RIBBON_CLOUDS} fill="none" stroke="#E6C878" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
      <path d={RIBBON_TRIM} fill="none" stroke={GOLD} strokeWidth={0.5} opacity={0.7} />
      <path d={RIBBON_SHEEN} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.3} />
      <path d={RIBBON} fill="none" stroke={GOLD} strokeWidth={0.9} strokeLinejoin="round" />
      <path d={RIBBON_RIM} fill="none" stroke="#E8EEFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.55} />
      <path d={RIBBON_FIRELIT} fill="none" stroke="#FFB45A" strokeWidth={1} strokeLinecap="round" opacity={0.45} />
      <path d={RIBBON_FRINGE} fill="none" stroke={GOLD} strokeWidth={0.5} strokeLinecap="round" />
    </g>
  )
}

/** Chama de kitsunebi em camadas: as línguas de lado, o corpo laranja, o meio amarelo, o miolo branco e a ponta que se solta. */
export function Flame() {
  const def = useDef()
  return (
    <g>
      <path d={TONGUE} fill={def.url('tamamo-flame-0')} transform="translate(-5 4) rotate(-16)" opacity={0.75} />
      <path d={TONGUE} fill={def.url('tamamo-flame-0')} transform="translate(5 5) rotate(14) scale(.85)" opacity={0.7} />
      <path d={FLAME} fill={def.url('tamamo-flame-0')} />
      <path d={FLAME_CURL} fill="none" stroke="#F7A040" strokeWidth={0.7} strokeLinecap="round" opacity={0.35} />
      <path d={FLAME} fill={def.url('tamamo-flame-1')} transform="translate(0 4) scale(.65)" />
      <path d={FLAME_VEINS} fill="none" stroke="#FFF1B0" strokeWidth={0.6} strokeLinecap="round" opacity={0.3} />
      <path d={FLAME} fill={def.url('tamamo-flame-2')} transform="translate(0 7) scale(.35)" />
      <ellipse cy="8" rx="5" ry="2.2" fill="#FFF6D8" opacity={0.5} />
    </g>
  )
}

/** Os kitsunebi em volta dela, count deles; na revelação acendem um a um. */
export function Kitsunebi({ count, reveal }: { count: number; reveal: boolean }) {
  const def = useDef()
  return (
    <g>
      {FLAME_SPOTS.slice(0, count).map(([x, y], i) => {
        const look = WISP_LOOK[i]
        const pool = poolOf(y)
        return (
        <g key={x}>
        {/* A luz que o fogo joga na areia, fora do brilho filtrado para não pesar no compositor. */}
        <g transform={`translate(${x} ${GROUND})`} className={reveal ? 'tamamo-ignite' : undefined} style={{ animationDelay: `${num(0.9 + i * 0.15)}s` }}>
          <ellipse rx={num(20 + pool * 26)} ry={num(3 + pool * 4)} fill={def.url('tamamo-flame-glow')} opacity={num(0.25 + pool * 0.5)} />
          <ellipse rx={num(8 + pool * 8)} ry={num(1.2 + pool * 1.4)} fill={look.tint} opacity={num(pool * 0.3)} />
          <path d={RAKE_GLINTS} fill="none" stroke={look.tint} strokeWidth={0.5} strokeLinecap="round" opacity={num(0.1 + pool * 0.35)} transform={`scale(${num(0.7 + pool * 0.6)} 1)`} />
        </g>
        <g transform={`translate(${x} ${y})`} filter={def.url('tamamo-glow')} className={reveal ? 'tamamo-ignite' : undefined} style={{ animationDelay: `${num(0.9 + i * 0.15)}s` }}>
          {/* Os que pairam baixo acendem a areia embaixo deles (o chão fica a uns 58 abaixo). */}
          {y > 200 && <ellipse cy="58" rx="34" ry="6" fill={def.url('tamamo-flame-glow')} />}
          <g className="tamamo-flame" style={{ animationDelay: `${-i * 0.6}s` }}>
            <g transform={`scale(${look.scale})`}>
              <circle cy="-4" r="26" fill={def.url('tamamo-flame-glow')} />
              {/* Cada fogo-fátuo tem o seu tom: o terceiro arde pálido, quase azul, como os onibi dos cemitérios. */}
              <circle cy="-8" r="14" fill={look.tint} opacity={0.14} />
              <path d={wispSmoke(i)} fill="none" stroke={look.tint} strokeWidth={0.8} strokeLinecap="round" opacity={0.22} />
              {/* O anel de fogo-fátuo: a metade de trás passa atrás da chama, a da frente por cima. */}
              <g transform={`rotate(${look.tilt} 0 6)`}>
                <path d="M-15 6A15 4.6 0 0 1 15 6" fill="none" stroke={look.ring} strokeWidth={0.9} opacity={0.45} />
              </g>
              {EMBERS.map(([ex, ey, r], k) => <circle key={k} cx={ex} cy={ey} r={r} fill={k % 2 ? '#FFE29A' : '#FF9A3A'} opacity={0.4 + r * 0.4} />)}
              {wispEmbers(i).map(([ex, ey, r], k) => <circle key={k} cx={num(ex)} cy={num(ey)} r={num(r)} fill={look.tint} opacity={0.55} />)}
              <g className="tamamo-flicker" style={{ animationDelay: `${-i * 0.3}s` }}><Flame /></g>
              {look.jewel && (
                <g transform="translate(0 -2) scale(.9)">
                  <circle r="6" fill="#FFFFFF" opacity={0.25} />
                  <path d={JEWEL} fill="#FFF6E0" opacity={0.85} />
                  <path d={JEWEL_LINES} fill="none" stroke="#E8A040" strokeWidth={0.4} opacity={0.6} />
                  <path d="M-1.6 -2.4C-1 -3.4 -0.4 -4 0 -4.4" fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" />
                </g>
              )}
              <g transform={`rotate(${look.tilt} 0 6)`}>
                <path d="M-15 6A15 4.6 0 0 0 15 6" fill="none" stroke={look.ring} strokeWidth={1.1} opacity={0.6} />
              </g>
            </g>
          </g>
        </g>
        </g>
        )
      })}
    </g>
  )
}
export const FLAMES = FLAME_SPOTS.length

/**
 * Ataques dela, que também a curam: o vento do leque com folhas (até 50%), a rajada de kitsunebi (≤50%) e o miasma
 * (≤25%); a aura pulsa em volta dela e cada palavra errada sai num kitsunebi.
 */
export function Attack({ s, event }: { s: number; event: DragonEvent }) {
  const def = useDef()
  return (
    <g>
      <circle className="tamamo-heal" cx="370" cy="170" r="96" fill={def.url('tamamo-aura')} />
      <circle className="tamamo-heal tamamo-heal-ring" cx="370" cy="170" r="70" fill="none" stroke="#FFD98A" strokeWidth={2.4} />
      <circle className="tamamo-heal" cx="370" cy="170" r="84" fill="none" stroke="#FFF1B0" strokeWidth={0.8} strokeDasharray="2 6" />
      {/* Nove chamas, uma por cauda, se abrindo em roda com a aura. */}
      <g className="tamamo-heal">
        {HEAL_FLAMES.map(([x, y]) => (
          <g key={x} transform={`translate(${num(x)} ${num(y)}) scale(.32)`}>
            <circle cy="-4" r="20" fill={def.url('tamamo-flame-glow')} />
            <Flame />
          </g>
        ))}
      </g>
      {s < 2 && (
        <g className="tamamo-gust">
          {/* As opacidades ficam no traço: a animação controla a do elemento. */}
          <path d={GUST} fill="none" stroke="#F4EFE2" strokeWidth={9} strokeLinecap="round" strokeOpacity={0.12} />
          <path d={GUST} fill="none" stroke="#F4EFE2" strokeWidth={2.2} strokeLinecap="round" strokeDasharray="46 26" />
          <path d={GUST_THREADS} fill="none" stroke="#E6E2F2" strokeWidth={0.7} strokeLinecap="round" strokeDasharray="20 14" strokeOpacity={0.7} />
          <path d={GUST_CURLS} fill="none" stroke="#F4EFE2" strokeWidth={1.2} strokeLinecap="round" strokeOpacity={0.8} />
          <path d={GUST_ARCS} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" strokeOpacity={0.5} />
          <path d={GUST_DUST} fill="none" stroke="#C8C8D8" strokeWidth={0.8} strokeLinecap="round" strokeOpacity={0.6} />
          <path d={GUST_NEEDLES} fill="none" stroke="#4A6A3A" strokeWidth={0.5} strokeLinecap="round" />
          {GUST_LEAVES.map(({ at: [x, y], dx, dy }, k) => (
            <g key={k} transform={`translate(${num(x)} ${num(y)})`}>
              <path className="tamamo-gust-leaf" d={k % 3 === 2 ? GINKGO : MOMIJI} fill={k % 3 === 2 ? '#E7C64A' : k % 3 ? '#C8402A' : '#E28A2A'} stroke={k % 3 === 2 ? '#8A6A1A' : '#7A1E10'} strokeWidth={0.2} transform={`scale(1.8) rotate(${num(noise(k + 330) * 360)})`} style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, animationDelay: `${k * 0.06}s` } as CSSProperties} />
            </g>
          ))}
        </g>
      )}
      {s === 2 && (
        <g className="tamamo-blast">
          <path d={BLAST_SMOKE} fill="#2E2228" opacity={0.3} />
          <path d={BLAST_SMOKE_CURLS} fill="none" stroke="#5A4A50" strokeWidth={0.8} strokeLinecap="round" opacity={0.4} />
          <path d={BLAST_CONE} fill={def.url('tamamo-blast')} />
          <path d={BLAST_CORE} fill="#FFF1B0" opacity={0.35} />
          <path d={BLAST_STREAKS} fill="none" stroke="#FFE29A" strokeWidth={1} strokeLinecap="round" opacity={0.6} />
          {BLAST_FLAMES.map(([x, y, k]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(-90) scale(${k})`}>
              <path d={FLAME} fill={def.url('tamamo-flame-0')} />
              <path d={FLAME} fill={def.url('tamamo-flame-1')} transform="translate(0 4) scale(.65)" />
              <path d={FLAME} fill={def.url('tamamo-flame-2')} transform="translate(0 7) scale(.3)" />
            </g>
          ))}
          {/* A cabeça da raposa no fogo, de boca aberta para o aluno. */}
          <path d={BLAST_FOX} fill="#FFF1B0" opacity={0.3} />
          <path d={BLAST_FOX_EARS} fill="#FFF1B0" opacity={0.3} />
          <path d={BLAST_FOX_EYES} fill="#C0401A" opacity={0.7} />
          <path d={BLAST_FOX_MOUTH} fill="none" stroke="#C0401A" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
          <path d={BLAST_HEAT} fill="none" stroke="#FFD98A" strokeWidth={0.6} strokeLinecap="round" opacity={0.4} />
          {/* O choque na boca do cone, onde o fogo bate no aluno. */}
          <ellipse cx="102" cy="144" rx="10" ry="30" fill="#FFF1B0" opacity={0.3} />
          <path d={BLAST_SHOCK} fill="none" stroke="#FFF6D8" strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />
          {BLAST_SPARKS.map(([x, y], k) => <circle key={x} cx={x} cy={y} r={k % 3 ? 0.9 : 1.4} fill={k % 2 ? '#FFFFFF' : '#FFC94D'} />)}
        </g>
      )}
      {s === 3 && MIASMA_PUFFS.map(([x, y, r], k) => (
        <g key={x} className="tamamo-miasma-puff" style={{ animationDelay: `${k * 0.12}s` }}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.7} fill={def.url('tamamo-miasma')} />
          <g transform={`translate(${x} ${y}) scale(${r} ${num(r * 0.7)})`} fill="none" strokeLinecap="round">
            <path d={VOLUTE} stroke="#C9A6D8" strokeWidth={num(1.2 / r)} opacity={0.45} />
            <path d={VOLUTE} stroke="#4A1240" strokeWidth={num(0.8 / r)} opacity={0.3} transform="rotate(140) scale(.7)" />
            <path d={TENDRILS} stroke="#8E5AA8" strokeWidth={num(1.4 / r)} opacity={0.4} />
            <path d={DRIPS} fill="#5A2A6E" stroke="none" opacity={0.45} />
            {k % 2 === 0 && (
              <g opacity={0.16}>
                <path d={SKULL} fill="#C9A6D8" stroke="none" />
                <path d={SKULL_HOLES} fill="#3A0E34" stroke="none" />
                <path d={SKULL_TEETH} stroke="#3A0E34" strokeWidth={num(0.6 / r)} />
              </g>
            )}
          </g>
        </g>
      ))}
      {(event.wrong ?? []).slice(0, WISPS).map((card, k) => (
        <g key={k} transform={`translate(214 ${96 + k * 44})`}>
          <g className="tamamo-wisp" style={{ animationDelay: `${k * WISP_GAP}s` }}>
            <g transform="translate(-30 4) scale(.7)">
              <path d={WAKE} fill={def.url('tamamo-flame-1')} opacity={0.45} />
              {WAKE_SPARKS.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 2 ? 0.8 : 1.2} fill={i % 2 ? '#FFE29A' : '#FF9A3A'} />)}
              <circle cy="-4" r="22" fill={def.url('tamamo-flame-glow')} />
              <path d="M-12 6A12 3.6 0 0 1 12 6" fill="none" stroke="#FFB45A" strokeWidth={0.9} opacity={0.5} />
              <Flame />
              <path d="M-12 6A12 3.6 0 0 0 12 6" fill="none" stroke="#FFD98A" strokeWidth={1.1} opacity={0.6} />
            </g>
            <g transform="translate(20 0)"><Gloss card={card} size={16} /></g>
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * Golpes do aluno: ofuda em branco (blank, sem itens) e, a partir de 25%, as flechas dos caçadores de Nasu. Onde cada um
 * chega ela solta faíscas e fica um rolo de fumaça (o papel queima em luz; a flecha levanta a poeira da seda).
 */
export function Strike({ s, blank }: { s: number; blank: boolean }) {
  const def = useDef()
  const hits = s === 3 ? ARROW_HITS.map((p, k) => ({ p, delay: 0.38 + k * 0.12, color: '#FFE29A' })) : blank ? THROWS.map((p, k) => ({ p, delay: 0.52 + k * 0.08, color: '#FFFFFF' })) : []
  return (
    <g>
      {hits.map(({ p: [x, y], delay, color }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse className="tamamo-poof" rx="9" ry="7" fill={def.url('tamamo-puff')} style={{ animationDelay: `${num(delay)}s` }} />
          <g transform="scale(8 6)"><path className="tamamo-poof" d={VOLUTE} fill="none" stroke="#C8C0D0" strokeWidth={0.08} strokeLinecap="round" style={{ animationDelay: `${num(delay + 0.1)}s` }} /></g>
          <g className="tamamo-sparks">
            {IMPACT_SPARKS.map(([dx, dy], k) => (
              <path key={k} d={SPARK} fill={k % 2 ? color : '#FF9A3A'} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${num(delay)}s` } as CSSProperties} />
            ))}
          </g>
        </g>
      ))}
      {s < 3 && blank && THROWS.map(([x, y], k) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className="tamamo-throw" style={{ animationDelay: `${k * 0.08}s` }}>
            <rect x="-6" y="-14.5" width="12" height="29" rx="5" fill="#FFF1B0" opacity={0.25} />
            <rect x="-3.5" y="-12" width="7" height="24" fill="#F4EFE2" stroke="#B9B0A0" strokeWidth={0.4} />
            <rect x="-2.7" y="-11.2" width="5.4" height="17.6" fill="none" stroke="#C8243A" strokeWidth={0.25} />
            <path d={OFUDA_WRITING} fill="none" stroke="#2A2222" strokeWidth={0.45} strokeLinecap="round" />
            <rect x="-1.6" y="7" width="3.2" height="3" fill="#C8243A" />
            <path d={OFUDA_SEAL} fill="none" stroke="#F4EFE2" strokeWidth={0.25} />
            <path d="M-3.5 -12H3.5V-10.6H-3.5Z" fill="#D9AE4E" opacity={0.6} />
          </g>
        </g>
      ))}
      {s === 3 && ARROW_HITS.map(([x, y], k) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${-8 + k * 6})`}>
          <g className="tamamo-arrow" style={{ animationDelay: `${k * 0.12}s` }}>
            <path d={SHAFT} fill="none" stroke="#8C6C4C" strokeWidth={1.4} strokeLinecap="round" />
            <path d={SHAFT} fill="none" stroke="#C8A878" strokeWidth={0.4} strokeLinecap="round" transform="translate(0 -0.4)" />
            <path d={ARROW_TRAIL} fill="none" stroke="#F4EFE2" strokeWidth={0.5} strokeLinecap="round" opacity={0.3} />
            <path d={SHAFT_NODES} fill="none" stroke="#5A4430" strokeWidth={0.6} />
            <path d={WRAPS} fill="none" stroke="#2A1E14" strokeWidth={0.35} />
            <path d={VANE_TOP} fill="#F4F1EA" stroke="#9A9488" strokeWidth={0.2} />
            <path d={VANE_BOTTOM} fill="#E6E1D6" stroke="#9A9488" strokeWidth={0.2} />
            <path d={VANE_BARS} fill="none" stroke="#2A2222" strokeWidth={0.9} />
            <path d={NOCK} fill="none" stroke="#5A4430" strokeWidth={0.6} strokeLinecap="round" />
            <path d="M-7.6 -1.2H-5.6V1.2H-7.6Z" fill="#B8322B" />
            <path d={HEAD} fill="#4A4A52" stroke="#2A2A30" strokeWidth={0.3} />
            <path d="M-6.4 -0.8L-0.6 0" fill="none" stroke="#B8B8C8" strokeWidth={0.3} />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * Ofuda de papel com a palavra escrita na vertical (a letra encolhe nas palavras longas) e o selo vermelho embaixo. A
 * leitura ao lado, como furigana vertical, e o significado embaixo só aparecem enquanto ele se mostra grande.
 */
export function Ofuda({ card }: { card: StudyCard }) {
  const size = Math.min(9, 36 / card.text.length)
  return (
    <g>
      {/* A sombra do papel na madeira, caindo para a direita (o luar vem da esquerda). */}
      <path d={WASHI_EDGE} fill="#120C0A" opacity={0.3} transform="translate(1.4 1.2)" />
      <path d={WASHI_EDGE} fill="#F4EFE2" stroke="#B9B0A0" strokeWidth={0.4} />
      {/* O papel é mais grosso no meio e afina na borda, onde a fibra aparece contra a luz. */}
      <path d={WASHI_EDGE} fill="none" stroke="#FFFFFF" strokeWidth={1.4} opacity={0.35} />
      <path d={WASHI_FIBERS} fill="none" stroke="#C8BEA8" strokeWidth={0.2} strokeLinecap="round" opacity={0.5} />
      <path d={WASHI_FIBERS} fill="none" stroke="#FFFFFF" strokeWidth={0.18} strokeLinecap="round" opacity={0.5} transform="translate(0.3 0.3) scale(-1 1)" />
      <path d={WASHI_STAINS} fill="#D8C49A" opacity={0.18} />
      {/* A metade de baixo, depois da dobra, fica um tom mais escura: o vinco pega luz em cima e sombra embaixo. */}
      <path d={`M${-WASHI_W} 6.2H${WASHI_W}V${WASHI_H}H${-WASHI_W}Z`} fill="#C8BEA8" opacity={0.12} />
      <path d={WASHI_FOLD} fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.7} transform="translate(0 -0.3)" />
      <path d={WASHI_FOLD} fill="none" stroke="#9A9080" strokeWidth={0.35} opacity={0.6} transform="translate(0 0.3)" />
      <rect x="-5.6" y="-22.6" width="11.2" height="38" fill="none" stroke="#C8243A" strokeWidth={0.35} />
      <rect x="-5" y="-22" width="10" height="36.8" fill="none" stroke="#C8243A" strokeWidth={0.15} opacity={0.6} />
      {/* O encantamento em tinta diluída, acima e abaixo da palavra, e os dois fios que a cercam. */}
      <g fill="none" stroke="#6A5A5A" strokeLinecap="round" opacity={0.55}>
        <path d={SPELL_TOP} strokeWidth={0.4} />
        <path d={SPELL_BOTTOM} strokeWidth={0.4} />
        <path d={SPELL_SIDES} strokeWidth={0.2} />
      </g>
      <text y="-3.4" fontSize={num(size)} fill="#2A2222" writingMode="vertical-rl" textAnchor="middle" fontFamily="serif" lang="ja">{card.text}</text>
      {/* Selo do santuário: a tinta vermelha vazando nas fibras, a borda e os caracteres em relevo. */}
      <path d={SEAL_BLEED} fill="#C8243A" opacity={0.5} />
      <rect x="-3" y="17" width="6" height="5" fill="#C8243A" />
      <rect x="-2.6" y="17.4" width="5.2" height="4.2" fill="none" stroke="#F4EFE2" strokeWidth={0.25} />
      <path d={SEAL_CARVE} fill="none" stroke="#F4EFE2" strokeWidth={0.35} strokeLinecap="square" />
      <path d={SEAL_CARVE} fill="none" stroke="#7A0E1E" strokeWidth={0.2} transform="translate(0.2 0.2)" opacity={0.6} />
      {/* O canto de baixo levanta com o vento e mostra o verso, mais escuro. */}
      <path d={WASHI_CURL} fill="#120C0A" opacity={0.25} />
      <path d={WASHI_CURL_BACK} fill="#D8CCB4" stroke="#B9B0A0" strokeWidth={0.2} />
      {/* A tachinha de bronze que o prende, com a sombra e o brilho. */}
      <circle cx={TACK[0] + 0.5} cy={TACK[1] + 0.5} r="1.6" fill="#120C0A" opacity={0.35} />
      <circle cx={TACK[0]} cy={TACK[1]} r="1.5" fill="#8A6A2A" stroke="#4A3410" strokeWidth={0.3} />
      <circle cx={TACK[0] - 0.4} cy={TACK[1] - 0.4} r="0.5" fill="#F3D27A" />
      <path d={`M${TACK[0] - 1.2} ${TACK[1] + 1.4}C${TACK[0] - 0.4} ${TACK[1] + 2.4} ${TACK[0] + 0.6} ${TACK[1] + 2.4} ${TACK[0] + 1.4} ${TACK[1] + 1.2}`} fill="none" stroke="#9A9080" strokeWidth={0.25} opacity={0.6} />
      <g className="tamamo-gloss" textAnchor="middle" fill="#FFF4D6" stroke="#1A1020" strokeWidth={0.6} strokeLinejoin="round" paintOrder="stroke">
        {card.reading && <text x="10.6" y="-3.4" fontSize="3.6" writingMode="vertical-rl" lang="ja">{card.reading}</text>}
        {card.meaning && <text y="30" fontSize="4.4" lang="pt-BR">{card.meaning}</text>}
      </g>
    </g>
  )
}
