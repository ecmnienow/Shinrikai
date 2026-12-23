import { add, angleOf, type Pt } from '../../../../battle/art'
import type { Mark } from '../ink'
import { bone, type Bone } from './bone'
import { fangs, flat, gem, hollow, pin, shaded, socket, stroke, tusk, type Tooth } from './sculpt'

/*
 * Crânio de dragão, na boca aberta do rugido e nas medidas do elmo, que dita o formato: o focinho termina no bico dele, a
 * crista da sobrancelha corre por baixo da testa, a gola óssea ocupa o capuz e cada chifre nasce num alvéolo dela e corre por
 * dentro da lâmina que o cobria.
 */
const FAR: Pt = [7, -5]
const beyond = (ps: Pt[], by = FAR) => ps.map((p) => add(p, by))

// ——— Chifres: a linha da raiz à ponta, a grossura e o degrau em que cai a lâmina que o cobre ———
const HORNS = {
  high: { line: [[349, 38], [333, 34.4], [314, 32], [296, 31], [277, 30.2]], w: 3.6, bare: 6 },
  middle: { line: [[341, 48], [324, 47.2], [306, 46.8], [289, 43.8], [270, 38.2]], w: 3.8, bare: 8 },
  long: { line: [[328, 57], [308, 57], [286, 54.4], [262, 52.4], [243, 52.8], [229, 55.2]], w: 5, bare: 7 },
  brow: { line: [[361, 34.4], [351, 30.8], [339, 26.4]], w: 3, bare: 10 },
  cheek: { line: [[345, 64], [333, 67.8], [318, 74.6], [299, 83]], w: 3.8, bare: 7 },
  spur: { line: [[350, 78], [340, 81], [326, 88.6]], w: 3, bare: 6 },
} satisfies Record<string, { line: Pt[]; w: number; bare: number }>
const horn = ({ line, w, bare }: { line: Pt[]; w: number; bare: number }, far = false): Bone => {
  const run = far ? beyond(line, [9, -7]) : line
  const marks = [...tusk(run, w, { rings: 7, groove: w === 5 }), ...socket(run[0], angleOf(run[0], run[1]), w)]
  return bone('head', far ? shaded(marks) : marks, { opens: bare })
}

// ——— Dentes: os de cima para trás, os de baixo quase em pé ———
const UPPER: Tooth[] = [[373.6, 60.2, 4.4, 1.3], [378.6, 59.6, 5.4, 1.4], [384, 58.6, 7.2, 1.7], [389.4, 57.2, 5, 1.4], [394.8, 56, 9, 2], [400.4, 55, 6, 1.5], [405.6, 54.6, 9.6, 2.1], [410.8, 55.6, 6, 1.5], [415.2, 56.2, 7.4, 1.7]]
const LOWER: Tooth[] = [[373.4, 74.6, 4, 1.2], [378, 77.4, 5, 1.3], [383, 80.8, 6, 1.5], [388.2, 84.2, 5, 1.3], [393, 87, 8, 1.8], [397.8, 89.4, 5.6, 1.4], [402, 91.6, 8.6, 1.9]]

const BRAINCASE: Mark[] = [
  // Fundo: a caixa do cérebro, escura, que aparece pelas fenestras
  ...hollow([[330, 50], [344, 42], [362, 39], [382, 42], [394, 46], [396, 54], [376, 60], [360, 66], [340, 74], [326, 70]]),
  ['wire', stroke([[334, 62], [346, 60], [356, 64]], [[332, 66], [345, 65], [354, 69]])], ['glow', stroke([[336, 58], [347, 55], [357, 58]])],
]
const CRANIUM: Mark[] = [
  // Quadrado: a coluna que desce até a junta da mandíbula
  ...flat([[331, 60], [338, 57], [344, 62], [350, 69], [358, 73.6], [359, 79], [352, 81], [344, 77], [336, 70]]),
  // Gola: do alto da testa à nuca, com o côndilo que assenta no pescoço
  ...flat([[360, 33], [350, 33.4], [340, 37], [330, 43.4], [321, 53], [314.6, 64], [310.6, 74], [308, 82], [313, 86.6], [319.6, 88], [322.4, 82], [327.6, 76], [327, 69], [333, 60.6], [341, 52.4], [350, 46.6], [359, 42.6], [363, 37]], { deep: 0.8 }),
  ['seam', stroke([[344, 35.4], [347, 48]], [[327, 46.4], [335.4, 58]], [[315.6, 63], [328.4, 69]])], ['hair', stroke([[352, 37], [338, 42], [326, 53], [319, 68]], [[355, 40.6], [342, 47], [331, 57.6]])],
  // Arco da bochecha, da órbita ao quadrado
  ...flat([[355, 50.6], [360, 53.6], [368, 55.4], [377, 55.6], [379, 59.4], [371.6, 62.4], [364.6, 65.6], [360, 71], [353.6, 71.4], [347, 66], [345, 60.6], [350.6, 57.4]]),
  // Barra atrás da órbita
  ...flat([[352, 41.4], [358.4, 38.6], [362, 42.6], [361.4, 48.4], [359, 54], [353, 54.4], [350.6, 48]]),
  // Maxila, com a fenestra acesa, e o lacrimal
  ...flat([[371.6, 57], [378, 52.4], [386, 48.6], [394, 46.4], [401.6, 45], [408, 45.4], [411.4, 49.6], [410, 55], [403, 55.6], [395, 57], [386, 59.2], [377, 61], [371, 61]]),
  ...hollow([[383.6, 53.4], [389, 50.2], [396, 49], [399.6, 50], [395, 53], [388, 55.2]]), ['glow', stroke([[386, 53.6], [391, 51.4], [396.4, 50.6]])],
  ...flat([[380, 41.6], [386.6, 43], [389.4, 47], [385, 50], [379, 53], [374.6, 54.4], [377, 50.6], [380.6, 47]]),
  // Nasal, com a cumeeira e o chifrinho do focinho
  ...tusk([[404.6, 39], [402, 36.4], [397.6, 34.2]], 2, { rings: 2 }),
  ...flat([[384, 40.6], [391, 41.4], [398, 39.4], [405, 37.2], [411, 37.8], [409.4, 41.6], [403, 43.6], [395, 45.4], [388, 45.8]]),
  // Pré-maxila: o bico, com a narina
  ...flat([[405, 42.4], [409.6, 38.4], [415, 41.2], [418.6, 47], [419.6, 53.4], [416.6, 57.4], [412, 56], [409.4, 51], [406, 47.4]], { deep: 0.6 }),
  ...hollow([[408.6, 44], [411.6, 42.2], [414.6, 45], [414.4, 48], [411, 47.6]]), ['wire', stroke([[410, 45.4], [413.4, 46]])],
  // Suturas, forames e o uso
  ['hair', stroke([[391, 48.4], [392.4, 56.4]], [[402.6, 46.2], [404, 54.4]], [[366, 56], [364, 62]], [[340, 60], [350, 73]])],
  ['hole', '382.4 57 .7 387.6 56.4 .6 398.6 53.4 .6 405.6 50.4 .7 356.6 61.6 .8 341 65.4 .8'], ['scar', stroke([[395, 47.6], [400, 46.4]], [[362, 58], [369, 58.4]], [[337, 41.4], [331, 46]], [[413, 40.6], [417, 46.6]])],
  ...gem([[318, 70], [320.4, 65.6], [323.6, 66.4], [324, 71], [321.6, 75], [318.6, 75]]),
]
/** Por cima do olho: a crista grossa da sobrancelha, em três gomos, que avança até o focinho. */
const BROW: Mark[] = [
  ...tusk([[374, 35.4], [370, 31.6], [364.6, 29.6]], 1.8, { rings: 2 }), ...tusk([[382, 38], [379, 34.6], [374.4, 32.4]], 1.6, { rings: 2 }),
  ...flat([[352.6, 42.6], [357, 37], [365, 33.8], [374, 34], [382, 37], [389, 41.6], [394, 46.8], [386.6, 46], [379, 43.4], [370.6, 41.8], [363, 42.2], [357.4, 45.4]], { deep: 0.86 }),
  ['seam', stroke([[364.6, 34], [366.4, 41.6]], [[375.4, 34.4], [375, 42.2]], [[384, 38.4], [382.4, 44.4]])], ['hair', stroke([[357, 41], [368, 37.6], [380, 39.6]])],
]
// Maxila de lá e o palato, que se veem pela boca aberta
const PALATE: Mark[] = shaded([
  ...fangs(UPPER.slice(1, 7).map(([x, y, len, w]): Tooth => [x + 3.4, y - 0.6, len * 0.84, w * 0.9]), 92, 10), ...flat([[362, 63], [372, 58.6], [386, 56.6], [400, 53.6], [414, 54], [408, 57.6], [394, 59.6], [382, 62.6], [372, 66], [364, 68.4]]),
  ['seam', stroke([[374, 59.4], [375, 64.4]], [[384, 57.6], [385, 61.6]], [[394, 56], [395, 59]])],
])

const DENTARY: Pt[] = [[366, 71.6], [372, 73.8], [379, 78], [386, 82.8], [393, 86.8], [400, 90], [406.4, 93.4], [406, 99.6], [402.6, 107], [398.4, 111.4], [396.4, 107], [396, 101], [389, 98.4], [381, 94], [373, 89], [366, 86.4], [361, 82], [361.4, 75]]
const JAW: Mark[] = [
  // Ramo de trás, com o processo que sobe por dentro da bochecha e o esporão da nuca
  ...flat([[349.6, 77], [352, 71.4], [357, 72.6], [360.4, 66.4], [365.6, 66.8], [369, 72.6], [371, 80], [368, 88], [360, 90.6], [353, 88.4], [345.6, 92.4], [338.6, 93.4], [344.6, 87.4], [349, 83]]),
  ...hollow([[360, 77.6], [366, 77], [370.6, 80.4], [368, 84], [362, 83.4]]), ['glow', stroke([[362, 80.4], [368.6, 80.8]])],
  ...flat(DENTARY), ['seam', stroke([[375.6, 76], [371, 88]], [[386.6, 83.2], [381, 94]], [[397, 88.8], [395.6, 100.6]])],
  ['hair', stroke([[372, 80], [384, 87.4], [398, 95.4]], [[374, 85], [385, 91.6], [394, 96.6]])], ['hole', '379.4 84.8 .8 389.6 90.8 .8 400.4 97 .9 356 82.6 .8'], ['scar', stroke([[378, 81], [384, 84.8]], [[400, 101], [399, 106]])],
  ...pin([357, 77], 3.2),
]
const FAR_JAW: Mark[] = shaded([...fangs(LOWER.map(([x, y, len, w]): Tooth => [x + 4, y - 1.6, len * 0.84, w * 0.9]), -72, -8), ...flat(beyond(DENTARY, [4.4, -2.6]))])

export const SKULL: Bone[] = [
  bone('jaw', [...FAR_JAW, ...fangs(LOWER, -74, -10), ...JAW], { opens: 11 }),
  ...(['long', 'middle', 'high'] as const).map((name) => horn(HORNS[name], true)), horn(HORNS.brow), horn(HORNS.high),
  bone('head', [...PALATE, ...BRAINCASE, ...fangs(UPPER, 94, 12), ...CRANIUM]), bone('brow', BROW, { opens: 11 }),
  horn(HORNS.spur), horn(HORNS.cheek), horn(HORNS.middle), horn(HORNS.long),
]
