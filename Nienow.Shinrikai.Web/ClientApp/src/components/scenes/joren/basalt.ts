import { add, noise, polar, type Pt } from '../../battle/art'
import { line, mix, pick, poly } from './layout'

/*
 * Basalto colunar (柱状節理) dos paredões de Jōren: prismas largos de seis lados, de larguras desiguais, que se partem em
 * alturas diferentes. De cada um aparecem o topo e três faces, e o valor de cada face vem da luz (0 a 1) que o paredão
 * manda. Cada face racha sozinha: junta que dá a volta na coluna inteira faz o basalto parecer bambu.
 */
export const TONES = ['#090C14', '#10151F', '#19202D', '#252E3F', '#354157', '#4C5C77', '#6B7E9F', '#98ADCD']
export const DAY_TONES = ['#15121B', '#201C28', '#2E2937', '#433C4C', '#5E5262', '#857082', '#B8958F', '#F0C49A']
const tone = (light: number) => Math.max(0, Math.min(TONES.length - 1, Math.round(light * (TONES.length - 1))))

export type Face = -1 | 0 | 1
const FACES: Face[] = [-1, 0, 1]
export type Drum = { x: number; w: number; y: number }
type Tier = {
  span: [number, number]
  width: [number, number]
  top: (x: number) => number
  foot: number
  // Quanto o pé varia, nas colunas que pendem partidas.
  ragged?: number
  lean?: number
  light: (x: number, face: Face, y: number) => number
  seed: number
}

/** Fileira de colunas: faces e topos separados por valor, rachaduras, quinas acesas, lascas e o alto de cada coluna. */
export function colonnade({ span, width, top, foot, ragged = 0, lean = 0, light, seed }: Tier) {
  const faces = TONES.map(() => '')
  const [cracks, edges, chips, gaps]: string[][] = [[], [], [], []]
  const tops: Drum[] = []
  for (let x = span[0], k = seed; x < span[1]; k += 31) {
    // Uma em cada quatro é lasca estreita entre duas largas.
    const w = pick(k, ...width) * (noise(k + 1) < 0.25 ? 0.55 : 1)
    const [left, center] = [x, x + w / 2]
    const [a, b, dip] = [w * pick(k + 2, 0.12, 0.42), w * pick(k + 3, 0.6, 0.88), w * pick(k + 4, 0.11, 0.18)]
    const [head, end] = [top(center), foot - ragged * noise(k + 5)]
    // Quina i (0 a 3) na altura y: as duas da frente ficam mais baixas, porque o topo é visto um pouco de cima.
    const corner = (i: number, y: number): Pt => [left + [0, a, b, w][i] + lean * (y - foot), y + (i % 3 ? dip : 0)]
    tops.push({ x: corner(0, head)[0], w, y: head })
    faces[tone(light(center, 1, head) + 0.22)] += poly([corner(0, head), corner(1, head), corner(2, head), corner(3, head), add(corner(2, head), [w * 0.05, -dip * 2]), add(corner(1, head), [w * 0.05, -dip * 2])])
    FACES.forEach((face, i) => {
      for (let y = head, tilt = 0, n = k + 6 + i * 0.31; y < end; n += 1.7) {
        const next = noise(n) < 0.16 ? y + pick(n + 0.2, 10, 24) : y + pick(n + 0.2, 34, 120)
        const [stop, slope] = next > end - 6 ? [end, 0] : [next, (noise(n + 0.4) - 0.5) * 7]
        const worn = (noise(n + 0.6) - 0.5) * 0.15
        faces[tone(light(center, face, (y + stop) / 2) + worn)] += poly([corner(i, y - tilt), corner(i + 1, y + tilt), corner(i + 1, stop + slope), corner(i, stop - slope)])
        if (stop < end) {
          const [p, q] = [corner(i, stop - slope), corner(i + 1, stop + slope)]
          cracks.push(line([p, add(mix(p, q, pick(n + 0.8, 0.3, 0.7)), [0, (noise(n + 0.9) - 0.5) * 3]), q]))
        }
        y = stop
        tilt = slope
      }
    })
    for (let y = head, n = k + 14; y < end - 4; n += 1.3) {
      const stop = Math.min(end, y + pick(n, 9, 44))
      const wear = (noise(n + 0.3) - 0.5) * 0.8
      if (light(center, 1, y) > 0.42) edges.push(line([add(corner(2, y), [wear, 0]), add(corner(2, (y + stop) / 2), [-wear * 0.6, 0]), add(corner(2, stop), [wear * 0.4, 0])]))
      // Quina quebrada: o pedaço que saltou deixa um buraco escuro e uma face nova embaixo.
      if (noise(n + 0.5) < 0.3) {
        const [p, r, deep] = [corner(noise(n + 0.6) < 0.7 ? 2 : 1, stop), w * pick(n + 0.7, 0.1, 0.24), pick(n + 0.8, 3, 9)]
        chips.push(poly([add(p, [-r, 0.6]), add(p, [r * 0.8, -0.8]), add(p, [r * 0.5, deep * 0.5]), add(p, [0, deep]), add(p, [-r * 0.7, deep * 0.6])]))
      }
      y = stop + pick(n + 0.9, 2, 16)
    }
    for (let y = head, n = k + 22; y < end - 8; n += 1.1) {
      const stop = Math.min(end, y + pick(n, 18, 70))
      gaps.push(poly([corner(0, y), add(corner(0, (y + stop) / 2), [pick(n + 0.3, 0.5, 1.6), 0]), corner(0, stop), add(corner(0, (y + stop) / 2), [-0.4, 0])]))
      y = stop
    }
    x += w
  }
  return { faces, cracks: cracks.join(''), edges: edges.join(''), chips: chips.join(''), gaps: gaps.join(''), tops }
}

/** Coluna tombada: boca hexagonal em c com raio r, corpo de comprimento len no ângulo deg, só com os lados à vista. */
export function prism(c: Pt, r: number, len: number, deg: number, seed: number) {
  const hex = Array.from({ length: 6 }, (_, i): Pt => {
    const [x, y] = polar(r * pick(seed + i, 0.88, 1.06), i * 60 + pick(seed, 0, 40))
    return add(c, [x * 0.6, y])
  })
  const body = polar(len, deg)
  const seen = hex.map((p, i) => ({ p, q: hex[(i + 1) % 6] })).filter(({ p, q }) => (q[1] - p[1]) * body[0] - (q[0] - p[0]) * body[1] > 0)
  return {
    // O valor de cada lado vem da inclinação: o que olha para cima pega a lua.
    sides: seen.map(({ p, q }): [string, number] => [poly([p, q, add(q, body), add(p, body)]), Math.max(0, Math.round(3 - ((p[1] + q[1]) / 2 - c[1]) / r * 2.6))]),
    mouth: poly(hex),
    cracks: seen.map(({ p, q }, i) => line([p, q].map((v, j) => add(v, [body[0] * pick(seed + i * 5 + j, 0.4, 0.6), body[1] * 0.5])))).join(''),
    rim: poly(hex.map((p) => mix(p, c, 0.14))),
  }
}
