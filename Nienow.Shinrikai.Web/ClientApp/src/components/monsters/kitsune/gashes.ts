import { at, type Pt } from '../../battle/art'

/**
 * Golpe de garra: abre no degrau from (damageOf), corre por curve com meia largura w e o sangue empapa o pelo no sentido fall
 * (graus); run é até onde ele escorre.
 */
export type Gash = { from: number; curve: Pt[]; w: number; fall: number; run?: [number, number]; seed: number }

// Costela, coxa, peito, flanco e garupa, na ordem em que se abrem.
export const BODY: Gash[] = [
  { from: 3, curve: [[402, 174], [406, 182], [412, 188], [418, 197]], w: 1.5, fall: 48, seed: 2001 },
  { from: 3, curve: [[412, 172], [416, 179], [421, 185], [428, 193]], w: 1.2, fall: 48, seed: 2031 },
  { from: 4, curve: [[422, 172], [426, 178], [430, 183], [436, 190]], w: 1.3, fall: 44, run: [1, 12], seed: 2061 },
  { from: 6, curve: [[486, 193], [492, 199], [497, 206], [500, 215]], w: 2.2, fall: 70, run: [-1, 17], seed: 2091 },
  { from: 7, curve: [[322, 192], [321, 200], [324, 208], [330, 215]], w: 2, fall: 88, run: [0, 18], seed: 2121 },
  { from: 9, curve: [[366, 200], [374, 206], [384, 209], [396, 208]], w: 2.6, fall: 62, run: [2, 20], seed: 2151 },
  { from: 10, curve: [[446, 176], [452, 184], [456, 192], [457, 201]], w: 2.1, fall: 40, run: [1, 11], seed: 2181 },
  { from: 11, curve: [[342, 172], [350, 176], [358, 184], [361, 194]], w: 2.8, fall: 70, run: [-2, 24], seed: 2211 },
]
export const NECK: Gash[] = [{ from: 8, curve: [[306, 150], [310, 158], [312, 166], [310, 175]], w: 2.4, fall: 86, run: [-3, 20], seed: 2241 }]
// No espaço da cabeça (HEAD_OFFSET por conta de quem chama).
export const FACE: Gash[] = [
  { from: 5, curve: [[290, 111], [294, 116], [295, 122], [292, 128]], w: 1.3, fall: 80, run: [-1, 11], seed: 2271 },
  { from: 7, curve: [[240, 124], [244, 127], [249, 128.6], [254, 128]], w: 0.8, fall: 60, seed: 2301 },
  { from: 9, curve: [[262, 109], [266, 113], [269, 119], [270, 126]], w: 1.2, fall: 86, run: [-2, 11], seed: 2331 },
]
export const FORELEG: Gash[] = [{ from: 8, curve: [[324, 236], [327, 242], [331, 246], [335, 247]], w: 1.4, fall: 92, run: [-4, 30], seed: 2361 }]
export const THIGH: Gash[] = [{ from: 10, curve: [[484, 226], [489, 231], [495, 234], [502, 234]], w: 1.6, fall: 80, run: [6, 26], seed: 2391 }]

// As mesmas duas feridas nas patas deitadas da derrota, que têm outro desenho.
export const LAID_FORELEG: Gash[] = [
  { from: 8, curve: [[312, 230], [307, 235], [300, 238.6], [292, 240]], w: 1.4, fall: 168, run: [-26, 5], seed: 2421 },
]
export const LAID_THIGH: Gash[] = [
  { from: 10, curve: [[520, 226], [518, 232], [513, 237], [506, 239.6]], w: 1.6, fall: 164, run: [-22, 5], seed: 2451 },
]

/** Onde estão as feridas do corpo que existem em before e já não existem em d: as que a cura fecha. */
export const woundSpots = (d: number, before: number): Pt[] => [...BODY, ...NECK, ...THIGH].filter((g) => g.from > d && g.from <= before).map((g) => at(g.curve, 0.5))
