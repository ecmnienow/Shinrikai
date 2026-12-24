import type { ReactNode } from 'react'
import { angleOf, curveOf, pathOf, useDef, type Pt } from '../../battle/art'
import { flowOf, litBy, pelt, ruff } from '../kitsune/fur'
import { Fringe, Fur, Soft } from './Pelt'
import { back, BLOOD, both, CREAM, EDGE, FUR, FUR_FAR, INK, inkOf, insideOf, PAD, PAD_DARK, STRIPE, rimmed, striped, tabby, white, type Stripe } from './coat'
import { band, limb } from './limb'

/*
 * Braço (pata da frente) erguido na dança: ombro, cotovelo e pulso; o desenho está com ele pendurado e o CSS gira as
 * juntas. Erguido, a borda da frente vira a de cima e pega o luar; a de trás fica na sombra. No ombro o pelo
 * do tronco cai por cima da raiz (Cape, em Torso.tsx), e o cotovelo tem o mesmo pelo dos dois lados: a junta some.
 */
const SHOULDER: Pt = [322, 152]
const ELBOW: Pt = [314, 192]
const WRIST: Pt = [300, 220]
const PAW_TURN = angleOf(ELBOW, WRIST) - 90
export const FAR_ARM = 'translate(16 -2)'

// Braço: o ombro cheio, o tríceps atrás e a ponta do cotovelo (olécrano), que no gato é ossuda e marca o pelo.
const UPPER = limb(SHOULDER, ELBOW, [[-0.32, 4, 4], [-0.2, 9, 9], [0.04, 12, 12.8], [0.32, 10.4, 12], [0.62, 8.2, 9.6], [0.88, 7.4, 8.8], [1.06, 6.4, 8.6], [1.2, 2.6, 4]])
// Antebraço: o músculo logo abaixo do cotovelo e o pulso fino, antes de a pata abrir.
const FORE = limb(ELBOW, WRIST, [[-0.3, 2.4, 3], [-0.16, 6, 7], [0.08, 7.8, 8.6], [0.3, 7.6, 8.2], [0.58, 6.2, 6.4], [0.84, 5.2, 5.2], [1.02, 5.4, 5.4], [1.16, 4, 4]])
export const UPPER_ARM = pathOf(UPPER)
export const FOREARM = pathOf(FORE)
const [inUpper, inFore] = [insideOf(UPPER), insideOf(FORE)]
const DOWN = flowOf([[322, 146, 96], [328, 166, 84], [314, 170, 116], [320, 190, 80], [310, 188, 108], [308, 206, 120], [300, 218, 116]], 12)

// O tigrado do braço dá a volta nele em faixas; o branco da meia começa logo abaixo do cotovelo, em pontas de pelo.
const BANDS: Stripe[] = [
  [band(SHOULDER, ELBOW, 0.12, 12, 8), 2.5, 0.7], [band(SHOULDER, ELBOW, 0.36, 11.4, 9), 2.6], [band(SHOULDER, ELBOW, 0.6, 9.6, 8), 2.4, 0.55],
  [band(SHOULDER, ELBOW, 0.84, 8.8, 7), 2.2], [band(ELBOW, WRIST, 0.02, 8.4, 5), 1.7],
]
const onBand = striped(BANDS)
const RISKS = inkOf(BANDS)
const CUFF = [ELBOW, WRIST] as const
const inSock = (x: number, y: number) => (x - ELBOW[0]) * (CUFF[1][0] - ELBOW[0]) + (y - ELBOW[1]) * (CUFF[1][1] - ELBOW[1]) > 31 ** 2 * 0.2
const upperLit = litBy((x, y) => 0.62 - (x - 322 + (y - 152) * 0.2) * 0.022, [[318, 160, 6, 14, 10, 0.2], [328, 178, 6, 12, 10, -0.2]])
const foreLit = litBy((x, y) => 0.7 - (x - 307 + (y - 206) * 0.5) * 0.03, [[306, 202, 4, 10, 26, 0.16]])
const UPPER_FUR = pelt([302, 136, 340, 204], DOWN, { step: 2.5, len: () => 5.6, seed: 41, width: 0.8, within: inUpper, lit: upperLit })
const UPPER_INK = pelt([302, 136, 340, 204], DOWN, { step: 1.9, len: () => 5, seed: 42, width: 0.8, within: both(inUpper, onBand), lit: upperLit })
const FORE_FUR = pelt([288, 180, 326, 204], DOWN, { step: 2.4, len: () => 4.8, seed: 43, width: 0.75, within: inFore, lit: foreLit })
const FORE_INK = pelt([288, 180, 326, 204], DOWN, { step: 1.9, len: () => 4.4, seed: 44, width: 0.75, within: both(inFore, onBand), lit: foreLit })
const SOCK = pelt([288, 192, 320, 228], DOWN, { step: 2.5, len: () => 4.6, seed: 45, width: 0.85, within: both(inFore, inSock), lit: foreLit })
const SOCK_TOP = ruff([[303, 194], [306, 199], [312, 202], [319, 202]], 22, () => 118, () => 6.4, 46, 0.42, 4)

// A crina curta da borda: o ombro se desfaz no pelo do tronco, atrás do cotovelo sai o tufo e a meia fica mais felpuda.
const EDGES = (shape: typeof UPPER, front: number[], rear: number[], size: number, seed: number) => ({
  front: rimmed(front.map((k) => back(curveOf(shape, k))), 5, size, -1, seed, 0.9),
  rear: rimmed(rear.map((k) => back(curveOf(shape, k))), 5, size, 1, seed + 200, 0.9),
})
const UPPER_EDGE = EDGES(UPPER, [1, 2, 3, 4], [9, 10, 11, 12], 2.6, 47)
const FORE_EDGE = EDGES(FORE, [2, 3, 4, 5], [9, 10, 11, 12], 2.4, 48)
const ELBOW_TUFT = ruff([[321, 187], [323, 191], [322, 195], [319, 199]], 9, (t) => 40 + t * 60, () => 6, 50, 0.4, 1)

// Pata de palma para a frente, na pose do maneki: quatro dedos separados, cada um com o seu "feijãozinho" (nikukyū), a
// almofada grande de três lóbulos, a do carpo no pulso e o ergô com a garra do lado de dentro.
const PALM = 'M-5 -3C-7.4 1 -8.4 5 -8 9C-7.4 13.4 -4 15 0 15C4 15 7.4 13.4 8 9C8.4 5 7.4 1 5 -3C3 -4.4 -3 -4.4 -5 -3Z'
const TOE = 'M0 -3.8C2.6 -3.8 3.7 -1 3.5 1.5C3.3 4.2 1.7 5.3 0 5.3C-1.7 5.3 -3.3 4.2 -3.5 1.5C-3.7 -1 -2.6 -3.8 0 -3.8Z'
const TOES: [number, number, number][] = [[-6.2, 11.2, 24], [-2.2, 14.6, 7], [2.3, 14.6, -7], [6.2, 11.2, -24]]
const BEAN = 'M0 -0.9C1.5 -0.9 2 0.6 1.9 1.9C1.8 3.3 1 4 0 4C-1 4 -1.8 3.3 -1.9 1.9C-2 0.6 -1.5 -0.9 0 -0.9Z'
const PAD_MAIN = 'M0 2.8C2.4 2.8 3 4.4 4.6 5.8C6.2 7.2 5.6 9.9 3.5 9.9C2.1 9.9 1.4 9.1 0 9.1C-1.4 9.1 -2.1 9.9 -3.5 9.9C-5.6 9.9 -6.2 7.2 -4.6 5.8C-3 4.4 -2.4 2.8 0 2.8Z'
const PAD_FOLDS = 'M-1.7 9.2Q-1.5 7.4 -2.2 6.2M1.7 9.2Q1.5 7.4 2.2 6.2'
const PAD_GLOSS = 'M-2.6 5Q0 3.2 2.4 4.8'
const CARPAL_PAD = 'M-2.2 -5.4C-2.2 -7.2 2.2 -7.2 2.2 -5.4C2.2 -3.6 -2.2 -3.6 -2.2 -5.4Z'
const CARPAL_WHISKERS = 'M-1.6 -6.6Q-7 -13 -9 -22M0 -7Q-2.6 -15 -2 -24M1.4 -6.8Q3 -13 7 -19'
const DEWCLAW = 'M-4.6 -4.4C-7.8 -4.6 -10 -1.8 -9.2 0.8C-8.4 2.4 -6.6 1.6 -5.2 0Z'
const DEWCLAW_NAIL = 'M-9.4 0Q-11.4 1.6 -10.6 4.2Q-9.6 2.4 -8.2 1.4Z'
const PAW_FUR = pelt([-9, -4, 9, 15], () => 90, { step: 2.3, len: () => 3.6, seed: 52, width: 0.7, within: (x, y) => Math.abs(x) < 7.4 && y < 13 - Math.abs(x) * 0.4, lit: (x) => 0.75 - x * 0.03 })
// Os tufos entre os dedos e em volta da almofada, que em gato velho crescem para fora.
const PAW_TUFTS = ruff([[-8, 6], [-7, 18], [7, 18], [8, 6]], 24, (t) => 150 - t * 120, () => 3.6, 53, 0.26, 2)
const PAD_TUFTS = ruff([[-5.6, 9.6], [-2, 11.4], [2, 11.4], [5.6, 9.6]], 12, () => 90, () => 3, 54, 0.24, 1)
// Garra de gata velha: grossa e curva demais, já não se recolhe inteira; a ponta aparece mesmo na dança. A parte viva é rosada.
const CLAW = 'M-1 4.2C-1.2 7 -0.4 9.6 1.8 11.4C1 9 1 6.6 1.1 4.2Z'
const CLAW_LIVE = 'M-0.2 4.6Q-0.2 6.8 0.6 8.4'
const NAIL_TIP = 'M-0.7 4.8Q-0.4 6.6 0.9 7.4Q0.6 6 0.7 4.8Z'

function Paw({ s, near, moody }: { s: number; near: boolean; moody: boolean }) {
  const cream = white(CREAM[near ? s : 4])
  const pad = near ? PAD : PAD_DARK
  return (
    <g transform={`translate(${WRIST[0]} ${WRIST[1]}) rotate(${PAW_TURN})`}>
      <path d={DEWCLAW} fill={cream.light} stroke={EDGE} strokeWidth={0.4} strokeOpacity={0.6} />
      <path className="neko-claws" d={DEWCLAW_NAIL} fill="#F4EEE2" stroke="#8A7E6A" strokeWidth={0.3} />
      <path d={PAW_TUFTS.fill} fill={cream.light} />
      <path d={PALM} fill={cream.skin} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.5} />
      <Fur of={PAW_FUR} tones={cream} />
      {TOES.map(([x, y, turn], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <path className="neko-claws" d={CLAW} fill={near && s >= 2 ? '#D8B8A4' : '#F4EEE2'} stroke="#8A7E6A" strokeWidth={0.3} />
          <path className="neko-claws" d={CLAW_LIVE} fill="none" stroke="#E8A0A0" strokeWidth={0.6} strokeLinecap="round" />
          {/* A garra quebrada na briga fica no toco. */}
          {(i !== 2 || s < 2) && <path d={NAIL_TIP} fill="#E8E0D0" stroke="#8A7E6A" strokeWidth={0.2} />}
          <path d={TOE} fill={cream.light} stroke={EDGE} strokeWidth={0.45} strokeOpacity={0.55} />
          <path d="M-2.6 -1.4Q0 -3.6 2.6 -1.4" fill="none" stroke={cream.bright} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
          <path d={BEAN} fill={pad} />
          <path d="M-1.4 2.6Q0 4 1.5 2.4" fill="none" stroke={PAD_DARK} strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
          <path d="M-0.9 0.4Q0 -0.5 0.9 0.2" fill="none" stroke="#FFF0EC" strokeWidth={0.45} strokeLinecap="round" opacity={near ? 0.7 : 0.3} />
        </g>
      ))}
      <path d={PAD_MAIN} fill={pad} stroke={PAD_DARK} strokeWidth={0.3} />
      <path d={PAD_FOLDS} fill="none" stroke={PAD_DARK} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
      <path d={PAD_GLOSS} fill="none" stroke="#FFF0EC" strokeWidth={0.7} strokeLinecap="round" opacity={near ? 0.55 : 0.2} />
      {/* O gato sua pelas almofadas quando se cansa ou se assusta. */}
      {moody && <path d="M-3.6 6.8h.1M3.4 7.4h.1M0.4 5.4h.1" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />}
      <path d={PAD_TUFTS.fill} fill={cream.light} />
      <path d={CARPAL_PAD} fill={pad} stroke={PAD_DARK} strokeWidth={0.3} />
      {near && <path d={CARPAL_WHISKERS} fill="none" stroke="#F4F0E6" strokeWidth={0.35} strokeLinecap="round" opacity={0.8} />}
      {near && s >= 2 && <path d="M3.4 -1.6l-6 1.4M3.8 0.6l-5 1.2" fill="none" stroke={BLOOD} strokeWidth={0.7} strokeLinecap="round" />}
    </g>
  )
}

/** Um braço inteiro: o de cá, com feridas no antebraço (children), ou o de lá, na sombra do corpo. */
export function Arm({ s, near, children }: { s: number; near: boolean; children?: ReactNode }) {
  const def = useDef()
  const fur = tabby(near ? FUR[s] : FUR_FAR[s])
  const cream = white(CREAM[near ? s : 4])
  const far = near ? '' : 'far-'
  return (
    <g className={`neko-${far}strike`}>
      <g className={`neko-${far}arm`}>
        {/* A sombra do braço no peito vai com ele. */}
        {near && <Soft at={[326, 172]} r={[17, 34]} turn={12} opacity={0.6} />}
        <path d={UPPER_EDGE.rear.fill} fill={fur.dark} />
        <Fringe of={UPPER_EDGE.front} color={fur.light} moon={near ? 0.5 : 0} />
        <path d={UPPER_ARM} fill={fur.skin} />
        <g clipPath={def.url('neko-upper-clip')}>
          <Fur of={UPPER_FUR} tones={fur} />
          <path d={RISKS} fill={STRIPE} opacity={near ? 0.8 : 0.6} />
          <Fur of={UPPER_INK} tones={INK} />
          <Soft at={[331, 176]} r={[8, 26]} turn={11} opacity={0.8} />
          <Soft at={[315, 162]} r={[5, 22]} turn={11} light opacity={near ? 0.35 : 0.15} />
        </g>
        <g className={`neko-${far}elbow`}>
          <path d={ELBOW_TUFT.fill} fill={fur.dark} />
          <path d={FORE_EDGE.rear.fill} fill={cream.dark} />
          <Fringe of={FORE_EDGE.front} color={cream.light} moon={near ? 0.5 : 0} />
          <path d={FOREARM} fill={fur.skin} />
          <g clipPath={def.url('neko-forearm-clip')}>
            <Fur of={FORE_FUR} tones={fur} />
            <path d={RISKS} fill={STRIPE} opacity={near ? 0.8 : 0.6} />
            <Fur of={FORE_INK} tones={INK} />
            <path d="M296 200L324 210L312 234L284 226Z" fill={cream.skin} />
            <Fur of={SOCK} tones={cream} />
            <path d={SOCK_TOP.shade} fill={cream.deep} opacity={0.6} />
            <path d={SOCK_TOP.fill} fill={cream.light} />
            <Soft at={[314, 210]} r={[5, 18]} turn={27} opacity={0.6} />
            {children}
          </g>
          <g className={`neko-${far}wrist`}><Paw s={s} near={near} moody={s >= 2 && s < 4} /></g>
        </g>
      </g>
    </g>
  )
}
