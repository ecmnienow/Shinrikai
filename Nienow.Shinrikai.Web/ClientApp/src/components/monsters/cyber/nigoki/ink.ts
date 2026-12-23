/** Marca do traço do dragão cibernético II, também usada no III: [pena, caminho]. bolt, hole e led levam trincas "x y raio". */
export type Mark = [keyof typeof PENS, string]

const line = (color: string, w: number, opacity = 1) => `fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}`
const fill = (color: string, opacity = 1) => `fill="${color}"${opacity < 1 ? ` opacity="${opacity}"` : ''}`

const PENS = {
  // Chapas
  face: fill('url(#nigo-face)'), mid: fill('url(#nigo-mid)'), panel: fill('url(#nigo-panel)'), gun: fill('url(#nigo-gun)'), slab: fill('url(#nigo-slab)'), dark: fill('#2B2A32'), deep: fill('#0B0C10'), bone: fill('url(#nigo-bone)'),
  // Aço azul da cabeça, do claro ao escuro (só o III tem os degradês)
  iris: fill('url(#nigo-iris)'), dusk: fill('url(#nigo-dusk)'), night: fill('url(#nigo-night)'), abyss: fill('#232A3E'), slate: fill('#6A7391'), glass: fill('#6291C6'), haze: fill('#B9C3E0', 0.45),
  violet: fill('#5B5F8C', 0.55), navy: fill('#12316F'), azure: fill('url(#nigo-azure)'), ice: fill('#C8F1FF'), rust: fill('#8A5A48', 0.55),
  shade: fill('#07080B', 0.38), glint: fill('#FFFFFF', 0.55), hazard: fill('#E3AF31', 0.85), ink: fill('#17171C'),
  cobalt: fill('#1C4E9C'),
  // Traços
  bound: line('#101115', 1.7), tendon: line('#8D8692', 1.9), muscle: line('#24232B', 3.4),
  rim: line('#F3EFF6', 0.95), edge: line('#C9C2CF', 0.55), dim: line('#6E6975', 0.6), seam: line('#121318', 0.5), hair: line('#1D1D24', 0.3, 0.6), scar: line('#F6F3F9', 0.32, 0.75),
  vein: line('#7E83B4', 0.5, 0.7), stitch: `${line('#9CA1CE', 0.45, 0.8)} stroke-dasharray="1.1 1.3"`, hose: line('#3A414D', 1.5), wire: line('#2B6FD0', 0.7),
  neon: `${line('#45BEFF', 0.85)} class="nigo-hum"`, glow: line('#45BEFF', 0.85), aura: line('#1F7DFF', 2.6, 0.28),
  // Pontos
  bolt: '', hole: '', led: '',
}

const triples = (d: string) => (d.match(/-?[\d.]+ -?[\d.]+ [\d.]+/g) ?? []).map((t) => t.split(' ').map(Number))
const DOTS: Partial<Record<keyof typeof PENS, (x: number, y: number, r: number) => string>> = {
  // Parafuso sextavado: rebaixo, cabeça, fenda e o reflexo.
  bolt: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 1.35}" fill="#17171C"/><circle cx="${x}" cy="${y}" r="${r}" fill="#A8A2AE"/><path d="M${x - r * 0.6} ${y + r * 0.35}L${x + r * 0.6} ${y - r * 0.35}" stroke="#2A2930" stroke-width="${r * 0.32}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.24}" fill="#FFF"/>`,
  hole: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#0B0C10"/><path d="M${x - r} ${y}a${r} ${r} 0 0 0 ${r * 2} 0" fill="none" stroke="#CFC9D3" stroke-width="${r * 0.3}"/>`,
  led: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="#1F7DFF" opacity=".3"/><circle class="nigo-led" style="animation-delay:${-((x * 7 + y * 3) % 30) / 10}s" cx="${x}" cy="${y}" r="${r}" fill="#9BE2FF"/>`,
}

/** Marcas de uma peça como texto SVG. */
export const inked = (marks: Mark[] = []) => marks.map(([pen, d]) => {
  const dot = DOTS[pen]
  return dot ? triples(d).map(([x, y, r]) => dot(x, y, r)).join('') : `<path ${PENS[pen]} d="${d}"/>`
}).join('')
