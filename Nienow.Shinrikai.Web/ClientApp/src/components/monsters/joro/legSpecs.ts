import type { LegKind, Spec, Spine } from './limb'

/**
 * Anéis e espinhos de cada pata, da raiz à garra. A aranha-jorō tem o fêmur e a tíbia anelados de amarelo e os espinhos
 * em fileiras: os do dorso eriçados, os do ventre voltados para a ponta, que são os que seguram a presa. A primeira pata,
 * a mais comprida, tateia a teia e tem mais espinhos; a terceira é curta e quase lisa.
 */
const femurSpines = (n: number, len: number): Spine[] => Array.from({ length: n }, (_, i): Spine[] => {
  const x = 0.2 + (i / n) * 0.7
  return [[x, -1, len * (0.8 + (i % 3) * 0.16), 46 - (i % 2) * 10], [x + 0.055, 1, len * (1.05 - (i % 2) * 0.2), 38 + (i % 3) * 6]]
}).flat()

type LegSpec = Record<LegKind, Spec>
const NEAR: LegSpec[] = [
  {
    femur: { rings: [[0.13, 0.17], [0.56, 0.72]], spines: femurSpines(9, 5.4), hairs: 66, hair: [1.6, 3.4] },
    patella: { rings: [], spines: [[0.4, -1, 5.4, 52], [0.7, 1, 3.4, 44]], hairs: 10, hair: [1.4, 2.8] },
    tibia: {
      rings: [[0.16, 0.44], [0.8, 0.86]],
      spines: [[0.12, -1, 5.6, 50], [0.27, 1, 5.2, 36], [0.42, -1, 5, 44], [0.55, 1, 5.6, 34], [0.68, -1, 4.6, 40], [0.78, 1, 5, 32], [0.92, 1, 4.2, 28], [0.94, -1, 3.8, 36]],
      hairs: 34, hair: [1.6, 3.2],
    },
    meta: {
      rings: [[0.03, 0.14], [0.52, 0.57]],
      spines: [[0.1, 1, 4.6, 30], [0.18, -1, 4.2, 36], [0.32, 1, 4.4, 28], [0.45, -1, 3.6, 32], [0.62, 1, 3.8, 26], [0.8, 1, 3.2, 24], [0.97, 1, 2.8, 30], [0.97, -1, 2.6, 30]],
      hairs: 58, hair: [1.1, 2.4],
    },
    tarsus: { rings: [], spines: [[0.3, 1, 2, 26], [0.6, 1, 1.8, 24]], hairs: 28, hair: [0.9, 2] },
  },
  {
    femur: { rings: [[0.15, 0.2], [0.57, 0.76]], spines: femurSpines(6, 4.8), hairs: 46, hair: [1.5, 3.2] },
    patella: { rings: [], spines: [[0.45, -1, 4.8, 54]], hairs: 8, hair: [1.3, 2.6] },
    tibia: {
      rings: [[0.18, 0.5]],
      spines: [[0.14, -1, 4.8, 48], [0.34, 1, 4.6, 36], [0.52, -1, 4.2, 42], [0.66, 1, 4.6, 32], [0.9, 1, 3.8, 28], [0.92, -1, 3.4, 38]],
      hairs: 26, hair: [1.4, 2.8],
    },
    meta: {
      rings: [[0.03, 0.17]],
      spines: [[0.14, 1, 4, 30], [0.26, -1, 3.4, 36], [0.44, 1, 3.8, 26], [0.66, 1, 3.2, 24], [0.96, 1, 2.4, 30], [0.96, -1, 2.4, 30]],
      hairs: 42, hair: [1, 2.2],
    },
    tarsus: { rings: [], spines: [[0.4, 1, 1.8, 26]], hairs: 20, hair: [0.8, 1.8] },
  },
  {
    femur: { rings: [[0.6, 0.79]], spines: [[0.3, -1, 4.2, 44], [0.46, 1, 3.8, 40], [0.62, -1, 4.4, 42], [0.84, -1, 3.8, 38], [0.88, 1, 3.2, 40]], hairs: 50, hair: [1.5, 3.4] },
    patella: { rings: [], spines: [[0.5, -1, 4.2, 56]], hairs: 9, hair: [1.3, 2.8] },
    tibia: {
      rings: [[0.2, 0.55]],
      spines: [[0.2, -1, 4, 48], [0.5, 1, 3.8, 34], [0.72, -1, 3.6, 40], [0.92, 1, 3.2, 28]],
      hairs: 30, hair: [1.5, 3],
    },
    meta: { rings: [[0.02, 0.16]], spines: [[0.2, 1, 3.2, 30], [0.5, -1, 2.8, 32], [0.74, 1, 2.8, 24], [0.97, 1, 2.2, 30]], hairs: 42, hair: [1, 2.3] },
    tarsus: { rings: [], spines: [[0.45, 1, 1.6, 26]], hairs: 18, hair: [0.8, 1.8] },
  },
  {
    femur: { rings: [[0.1, 0.13], [0.53, 0.68]], spines: femurSpines(8, 5.2), hairs: 78, hair: [1.6, 3.6] },
    patella: { rings: [], spines: [[0.42, -1, 5.2, 50], [0.74, 1, 3.4, 42]], hairs: 11, hair: [1.4, 3] },
    tibia: {
      rings: [[0.18, 0.42], [0.84, 0.89]],
      spines: [[0.1, -1, 5.4, 50], [0.24, 1, 4.8, 38], [0.38, -1, 4.8, 44], [0.5, 1, 5.2, 34], [0.62, -1, 4.4, 42], [0.74, 1, 4.8, 32], [0.94, 1, 4, 28], [0.95, -1, 3.8, 36]],
      hairs: 42, hair: [1.6, 3.3],
    },
    meta: {
      rings: [[0.02, 0.12], [0.5, 0.55]],
      spines: [[0.08, 1, 4.4, 30], [0.2, -1, 4, 36], [0.3, 1, 4.2, 28], [0.42, -1, 3.4, 34], [0.6, 1, 3.8, 26], [0.76, 1, 3.4, 24], [0.98, 1, 2.8, 30], [0.98, -1, 2.6, 30]],
      hairs: 70, hair: [1.1, 2.5],
    },
    tarsus: { rings: [], spines: [[0.3, 1, 2, 26], [0.62, 1, 1.8, 24]], hairs: 30, hair: [0.9, 2] },
  },
]
// As de lá, contra a bruma: mais finas, com o anel largo e apagado e os espinhos só na silhueta.
const far = (femur: Spec['rings'], tibia: Spec['rings'], meta: Spec['rings'], spines: Spine[], hairs: number): LegSpec => ({
  femur: { rings: femur, spines: spines.map(([x, side, len, lean]) => [x, side, len * 1.25, lean + 6]), hairs, hair: [1.4, 2.8] },
  patella: { rings: [], spines: [[0.5, -1, 4.4, 58]], hairs: 6, hair: [1.2, 2.2] },
  tibia: { rings: tibia, spines, hairs: Math.round(hairs * 0.5), hair: [1.2, 2.6] },
  meta: { rings: meta, spines: spines.map(([x, side, len]) => [x * 0.96 + 0.03, side, len * 0.7, 28]), hairs: Math.round(hairs * 0.7), hair: [0.9, 1.9] },
  tarsus: { rings: [], spines: [[0.5, 1, 1.6, 26]], hairs: 12, hair: [0.8, 1.6] },
})
const FAR: LegSpec[] = [
  far([[0.5, 0.63]], [[0.24, 0.5]], [[0.04, 0.12]], [[0.16, -1, 4.6, 46], [0.38, 1, 4.2, 38], [0.6, -1, 4.4, 42], [0.86, 1, 3.6, 30]], 40),
  far([[0.58, 0.74]], [[0.22, 0.56]], [[0.03, 0.15]], [[0.26, -1, 3.8, 48], [0.58, 1, 3.4, 36], [0.84, -1, 3.2, 40]], 26),
  far([[0.52, 0.7]], [[0.26, 0.6]], [[0.02, 0.18]], [[0.3, 1, 3.4, 40], [0.64, -1, 3.6, 44]], 26),
  far([[0.12, 0.16], [0.6, 0.72]], [[0.14, 0.36], [0.76, 0.82]], [[0.03, 0.1], [0.55, 0.6]], [[0.2, -1, 4.8, 50], [0.34, 1, 4.4, 36], [0.56, -1, 4.6, 44], [0.72, 1, 4.2, 32], [0.9, -1, 3.6, 38]], 48),
]
export const LEG_SPECS = [...NEAR, ...FAR]
