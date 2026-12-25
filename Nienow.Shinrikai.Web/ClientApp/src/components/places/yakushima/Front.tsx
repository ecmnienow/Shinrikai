import { add, at, noise, polar, pt, type Pt } from '../../battle/art'
import { bunch, LIMBS, mass, pinnate, rosette, tip, TONES, twig, whorl, type Bunch } from './frontLeaves'
import { lineAt, mix, PALETTE, type Season } from './layout'

/**
 * Primeiro plano, à beira do mirante: embaixo, da esquerda para a direita, o haze-no-ki de folhas compostas (que avermelha
 * no inverno), a azaleia sakura-tsutsuji (em flor na primavera), a himeyuzuriha de folhas compridas e as copas de sudajii
 * vistas de cima; no alto, à direita, o galho escuro do sudajii contra o céu.
 */
// Seis tons por planta e estação, da folha na sombra à folha acesa.
const ramp = (dark: string, body: string, light: string, tipInk: string) => [dark, mix(dark, body, 0.55), body, mix(body, light, 0.5), light, tipInk]
const HAZE_LEAF = [
  ramp('#26401E', '#54782F', '#8FAE4A', '#C6D67E'), ramp('#22361A', '#56701F', '#93A038', '#D2CC6A'),
  ramp('#2E4020', '#6A8430', '#B4AC44', '#ECD070'), ramp('#3A1E1C', '#8C3426', '#C85A34', '#EE9A5C'),
]
const AZALEA_LEAF = [
  ramp('#22401F', '#4C7C36', '#90B858', '#CCE08C'), ramp('#1F351B', '#47632A', '#7F9440', '#C4C878'),
  ramp('#22381E', '#54702E', '#98A044', '#DCCC7C'), ramp('#20342A', '#46603E', '#809468', '#B4C09C'),
]
const LAUREL = [
  ramp('#1C3E22', '#386E34', '#76A64E', '#BCD488'), ramp('#1C3A1E', '#3F6E28', '#86A83C', '#DCDC84'),
  ramp('#1E3C20', '#4A762C', '#96AC42', '#ECDC8C'), ramp('#1C3628', '#3C6440', '#789C68', '#BCD0A4'),
]
const SHII = [
  ramp('#1A3018', '#40682C', '#789A44', '#B8C47C'), ramp('#172410', '#3C521F', '#6C7E34', '#A8A458'),
  ramp('#1A2C14', '#486226', '#88903C', '#CCBC6C'), ramp('#182822', '#3A5236', '#6A7E58', '#9CA888'),
]
// Contra a luz do céu, o galho de cima é quase silhueta: só a beirada pega cor, e o verso dourado das folhas aparece.
const BOUGH = [
  ramp('#12201A', '#243A24', '#4C6A34', '#8EA85C'), ramp('#14160F', '#26301A', '#4A4C26', '#947444'),
  ramp('#141C12', '#2A3A1C', '#5C6430', '#A8904C'), ramp('#141C1C', '#27352C', '#48584A', '#74846C'),
]
const BLOOM = ['#F2A8C4', '#C86A8A', '#C86A8A', '#C86A8A']

// Contorno do alto de cada moita.
const LEFT_TOP: Pt[] = [[-10, 556], [30, 548], [70, 566], [110, 572], [150, 598], [190, 640], [236, 676], [290, 724]]
const MID_TOP: Pt[] = [[338, 724], [366, 690], [396, 660], [428, 634], [456, 640], [490, 648], [522, 622], [552, 600], [580, 594], [612, 616], [640, 646], [668, 676], [700, 724]]

const layers = (n: number, f: (b: Bunch, depth: number, k: number) => void) => Array.from({ length: n }, (_, k) => {
  const b = bunch()
  f(b, k / (n - 1), k)
  return b
})
// Haze-no-ki: cada roseta é um maço próprio, das de trás para as da frente, para as folhas de uma cobrirem as da outra.
const SUMAC = [
  [8, 588, 40, 0.3], [62, 586, 42, 0.36], [118, 606, 42, 0.34], [170, 634, 40, 0.3], [-4, 622, 50, 0.44], [40, 618, 52, 0.66], [96, 636, 54, 0.6], [150, 660, 50, 0.44],
  [206, 684, 44, 0.34], [14, 664, 60, 0.5], [74, 676, 64, 0.78], [136, 700, 60, 0.62], [196, 722, 54, 0.42], [-6, 716, 66, 0.36], [48, 728, 70, 0.56], [108, 742, 70, 0.5],
].map(([x, y, len, base], i) => {
  const b = bunch()
  rosette(b, [x, y], len, base, 300 + i * 57)
  return b
})
// Duas folhas soltas que passam da moita e recortam a mata.
const SHOOTS = layers(2, (b, depth, k) => {
  for (let i = 0; i < 6; i++) pinnate(b, [18 + i * 24 + k * 11, 566 + i * 8 + k * 10], -122 + i * 13 + noise(700 + i + k * 9) * 20, 42 + noise(720 + i) * 16, 0.5 + depth * 0.2, 740 + i * 17 + k * 90)
})
const AZALEA = layers(5, (b, depth, k) => {
  for (let i = 0; i < 118; i++) {
    const seed = 2000 + k * 900 + i * 7
    const x = 346 + noise(seed) * 346
    const top = lineAt(MID_TOP, x)
    const deep = depth * 0.86 + noise(seed + 1) * 0.2
    const p: Pt = [x, top + 4 + deep * (726 - top) - noise(seed + 2) * 8]
    // Lombadas da moita: tufos inteiros acesos ou na sombra.
    const swell = 0.5 + 0.5 * Math.sin(x / 19 + k * 1.9) * Math.cos(p[1] / 17 + k)
    tip(b, p, 9 + depth * 3.4, 0.16 + 0.34 * swell + 0.22 * (1 - Math.abs(depth - 0.45)) + noise(seed + 3) * 0.1, seed, 7, noise(seed + 4) < 0.34)
  }
})
// Varas finas que saem do alto da azaleia.
const WANDS = layers(2, (b, depth, k) => {
  for (let i = 0; i < 17; i++) {
    const seed = 6400 + k * 300 + i * 7
    const x = 380 + (i + noise(seed)) * 17
    const p: Pt = [x, lineAt(MID_TOP, x) + 26]
    const lean = -90 + (x - 540) * 0.16 + (noise(seed + 1) - 0.5) * 34
    const l = 34 + noise(seed + 2) * 34
    twig(b, [p, add(p, polar(l * 0.35, lean)), add(p, polar(l * 0.7, lean + 4)), add(p, polar(l, lean + 12))], 9.5, 0.52 + depth * 0.16, seed, 0.1)
  }
})
const YUZURIHA = layers(2, (b, depth, k) => {
  const heads: Pt[][] = [[[640, 700], [676, 684], [716, 692], [748, 712]], [[612, 716], [654, 712], [694, 704], [730, 716]]]
  heads[k].forEach((p, i) => whorl(b, p, 27 + noise(i + k * 5) * 7, 0.4 + depth * 0.14, 9000 + k * 100 + i * 31))
})
/*
 * Copas de sudajii logo abaixo do mirante: cada uma é um domo coberto de tufos, acesos no alto e à direita e escuros na
 * barriga, que cobre o domo de trás. [x, y do centro, raio, luz].
 */
const DOMES = [
  [1290, 664, 44, 0.34], [1222, 684, 38, 0.27], [1150, 674, 44, 0.35], [1086, 692, 36, 0.27], [1022, 698, 34, 0.3], [972, 722, 30, 0.26],
  [1262, 706, 46, 0.4], [1186, 712, 46, 0.38], [1116, 722, 42, 0.34], [1048, 736, 40, 0.36], [1240, 744, 44, 0.4], [1294, 742, 36, 0.36],
].map(([x, y, r, base], i) => {
  const b = bunch()
  const tufts = Array.from({ length: Math.round(r * 4.2) }, (_, k) => {
    const [a, d] = [noise(12000 + i * 900 + k * 3) * 2 * Math.PI, Math.sqrt(noise(12001 + i * 900 + k * 3))]
    // Beirada em gomos, para o domo não sair redondo.
    const lobe = 1 + 0.13 * Math.sin(a * 5 + i * 1.7) + 0.07 * Math.sin(a * 9 + i)
    return { p: [x + Math.cos(a) * d * r * 1.12 * lobe, y + Math.sin(a) * d * r * 0.84 * lobe] as Pt, a, d, k }
  }).sort((p, q) => p.p[1] - q.p[1])
  for (const { p, a, d, k } of tufts) {
    const lit = base - 0.04 + d * (0.3 * Math.cos(a) - 0.52 * Math.sin(a)) + 0.14 * Math.sin(p[0] / 6.1 + i) * Math.cos(p[1] / 5.3)
    if (p[1] < 730) tip(b, p, 5.4 + noise(k + i) * 1.8, lit, 13000 + i * 900 + k * 11, 6, false, 0.3)
  }
  return { b, x, y, r }
})

const OAK = layers(4, (b, depth, k) => {
  LIMBS.forEach(([p, a, c, q], j) => {
    if (j === 6 && k > 1) return
    const n = j > 6 ? 17 : 14
    for (let i = 0; i < n; i++) {
      const seed = 20000 + k * 2000 + j * 131 + i * 7
      const t = 0.3 + 0.72 * ((i + noise(seed)) / n)
      const o = add(at([p, a, c, q], Math.min(1, t)), [(noise(seed + 1) - 0.5) * 20, (noise(seed + 2) - 0.5) * 18])
      const deg = 180 + (noise(seed + 3) - 0.5) * 210 - (j === 6 ? 80 : 0)
      const l = 17 + noise(seed + 4) * 20
      twig(b, [o, add(o, polar(l * 0.36, deg)), add(add(o, polar(l * 0.7, deg)), [0, 3]), add(add(o, polar(l, deg)), [0, 8])], 9.6 + noise(seed + 5) * 3, 0.06 + depth * 0.3 + (o[1] < lineAt([[1000, 40], [1280, 60]], o[0]) ? 0.12 : 0), seed, 0.16)
    }
  })
})
const LIMB_D = LIMBS.map(([p, a, c, q, w]): [string, number] => [`M${pt(p)}C${pt(a)} ${pt(c)} ${pt(q)}`, w])
// Raminho que entra pelo alto, solto do resto.
const SPRIG = layers(2, (b, depth, k) => {
  for (let i = 0; i < 6; i++) {
    const o: Pt = [898 + i * 7 + k * 3, -9 + noise(30 + i + k * 8) * 7]
    twig(b, [o, add(o, [-2, 6]), add(o, [2, 11]), add(o, [6 - i * 2.4, 17])], 9, 0.1 + depth * 0.3, 900 + i * 13 + k * 70, 0.2)
  }
})

function Foliage({ list, inks, stem, vein, bloom, stemWidth = 0.8 }: { list: Bunch[]; inks: string[]; stem: string; vein?: string; bloom?: string; stemWidth?: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      {list.map((b, k) => (
        <g key={k}>
          <path d={b.stems.join('')} stroke={stem} strokeWidth={stemWidth} />
          {Array.from({ length: TONES }, (_, t) => b.leaves[t] && <path key={t} d={b.leaves[t]} fill={inks[t]} />)}
          {vein && b.veins.length > 0 && <path d={b.veins.join('')} stroke={vein} strokeWidth="0.5" opacity="0.5" />}
          {bloom && b.blooms.length > 0 && <path d={b.blooms.join('')} fill={k % 2 ? bloom : mix(bloom, '#FFFFFF', 0.35)} />}
        </g>
      ))}
    </g>
  )
}

export function Front({ s }: { s: Season }) {
  const gap = PALETTE.gap[s]
  return (
    <g>
      {DOMES.map(({ b, x, y, r }, k) => (
        <g key={k}>
          <ellipse cx={x} cy={y + r * 0.1} rx={r} ry={r * 0.74} fill={gap} />
          <Foliage list={[b]} inks={SHII[s]} stem={gap} />
        </g>
      ))}
      <path d={mass(LEFT_TOP.map(([x, y]): Pt => [x, y + 44]), 724, 52, 14)} fill={gap} />
      <Foliage list={[...SHOOTS, ...SUMAC]} inks={HAZE_LEAF[s]} stem={['#8A5A44', '#7A4A34', '#8A4A34', '#7A3A34'][s]} vein={HAZE_LEAF[s][5]} />
      <path d={mass(MID_TOP.map(([x, y]): Pt => [x, y + 14]), 724, 53, 12)} fill={gap} />
      <Foliage list={[...WANDS, ...AZALEA]} inks={AZALEA_LEAF[s]} stem={PALETTE.bark[s]} bloom={s === 0 ? BLOOM[s] : undefined} />
      <Foliage list={YUZURIHA} inks={LAUREL[s]} stem="#A8443C" stemWidth={1.3} vein={LAUREL[s][5]} />
      <g fill="none" strokeLinecap="round">
        {LIMB_D.map(([d, w], k) => <path key={k} d={d} stroke={mix(PALETTE.bark[s], '#100C0C', 0.62)} strokeWidth={w} />)}
        {LIMB_D.map(([d, w], k) => <path key={k} d={d} stroke={PALETTE.light[s]} strokeWidth={w * 0.2} opacity="0.3" transform={`translate(0 ${-w * 0.34})`} />)}
      </g>
      <Foliage list={[...SPRIG, ...OAK]} inks={BOUGH[s]} stem={mix(PALETTE.bark[s], '#100C0C', 0.6)} stemWidth={1} />
    </g>
  )
}
