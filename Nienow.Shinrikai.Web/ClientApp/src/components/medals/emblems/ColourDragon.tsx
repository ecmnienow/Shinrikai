/** O dragão cinzento de galhada debruçado sobre o meteorito aberto, onde está o glóbulo da cor que não existe. */

type Point = [number, number]
type Tine = [Point, Point, Point, number]

/** Galhada, à direita: [raiz, curva, ponta, meia largura]. As pontas saem da haste, a última. */
const TINES: Tine[] = [
  [[30, -45], [36, -60], [25, -77], 3.6], [[50, -63], [64, -67], [77, -60], 3], [[40, -51], [62, -40], [86, -43], 3.8], [[14, -38], [31, -29], [49, -31], 3], [[8, -40], [47, -43], [56, -82], 5.6],
]

const branch = ([[x, y], [cx, cy], [tx, ty], w]: Tine, side = 1) => {
  const long = Math.hypot(tx - x, ty - y)
  const [nx, ny] = [(-(ty - y) / long) * w * side, ((tx - x) / long) * w * side]
  return `M${x + nx} ${y + ny}Q${cx + nx * 0.85} ${cy + ny * 0.85} ${tx} ${ty}Q${cx - nx * 0.85} ${cy - ny * 0.85} ${x - nx} ${y - ny}Z`
}

/** Face de baixo do galho, da linha do meio para a borda. */
const underside = ([[x, y], [cx, cy], [tx, ty], w]: Tine, side: number) => {
  const long = Math.hypot(tx - x, ty - y)
  const [nx, ny] = [(-(ty - y) / long) * w * side, ((tx - x) / long) * w * side]
  return `M${x} ${y}Q${cx} ${cy} ${tx} ${ty}Q${cx + nx * 0.85} ${cy + ny * 0.85} ${x + nx} ${y + ny}Z`
}

/** Facetas da casca, da luz à sombra. */
const SHELL: [string, string][] = [
  ['M-53 17L-40 30L-45 47L-56 33Z', '#d8d2e0'], ['M-40 30L-27 33L-30 50L-45 47Z', '#aaa3b6'], ['M-27 33L-15 45L-16 58L-30 50Z', '#8b8398'], ['M-15 45L-1 41L2 57L-16 58Z', '#6e667b'],
  ['M-1 41L12 48L17 58L2 57Z', '#564e63'], ['M12 48L25 37L32 51L17 58Z', '#423b4e'], ['M25 37L39 33L46 46L32 51Z', '#312b3b'], ['M39 33L53 15L57 32L46 46Z', '#25202d'],
  ['M-56 33L-45 47L-46 55Z', '#8b8398'], ['M-45 47L-30 50L-27 65L-46 55Z', '#5f576c'], ['M-30 50L-16 58L2 57L-4 71L-27 65Z', '#3d3648'], ['M2 57L17 58L24 67L-4 71Z', '#292432'], ['M17 58L32 51L46 46L43 56L24 67Z', '#18141f'],
]

/** Marcas de dedo da crosta fundida: [x, y, raio, giro]. */
const PITS = [[-46, 33, 4.4, 60], [-36, 41, 4, 10], [-23, 45, 3.6, 40], [-8, 51, 4, 0], [31, 43, 4, -30], [46, 31, 4.4, -60], [12, 54, 3, 0], [-34, 57, 3.6, 20], [22, 60, 3.6, -20]]

const HEAD = 'M0-47C6-47 13-45 18-40C24-37 28-32 29-26L41-21L31-17L37-7L25-8C18-2 13 3 11 10C9 17 5 21 0 23C-5 21-9 17-11 10C-13 3-18-2-25-8L-37-7L-31-17L-41-21L-29-26C-28-32-24-37-18-40C-13-45-6-47 0-47Z'

export const ColourDragonEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-colourDragon-globe" cx={0.4} cy={0.36} r={0.68}>
        <stop offset={0} stopColor="#ffffff" /><stop offset={0.2} stopColor="#ffd0f4" /><stop offset={0.42} stopColor="#ff5fd2" /><stop offset={0.64} stopColor="#8f55ff" /><stop offset={0.82} stopColor="#2fd8c4" /><stop offset={1} stopColor="#b9ff7a" />
      </radialGradient>
      <radialGradient id="medal-colourDragon-glow"><stop offset={0} stopColor="#ff9be8" stopOpacity={0.95} /><stop offset={0.45} stopColor="#b15cff" stopOpacity={0.5} /><stop offset={0.75} stopColor="#3df0b4" stopOpacity={0.22} /><stop offset={1} stopColor="#3df0b4" stopOpacity={0} /></radialGradient>
      <linearGradient id="medal-colourDragon-lit" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#8dffc4" /><stop offset={0.5} stopColor="#c06bff" /><stop offset={1} stopColor="#ff62cf" /></linearGradient>
      <linearGradient id="medal-colourDragon-cavity" gradientUnits="userSpaceOnUse" x1={-40} y1={10} x2={40} y2={40}><stop offset={0} stopColor="#2f7f78" /><stop offset={0.35} stopColor="#6d2fa8" /><stop offset={0.7} stopColor="#b03ba6" /><stop offset={1} stopColor="#34134e" /></linearGradient>
      <linearGradient id="medal-colourDragon-ash" gradientUnits="userSpaceOnUse" x1={-26} y1={-44} x2={22} y2={16}><stop offset={0} stopColor="#f3f0f6" /><stop offset={0.35} stopColor="#bcb5c5" /><stop offset={0.7} stopColor="#746c80" /><stop offset={1} stopColor="#332d3c" /></linearGradient>
      <linearGradient id="medal-colourDragon-neck" x1={0} y1={0} x2={1} y2={0}><stop offset={0} stopColor="#6e667b" /><stop offset={0.4} stopColor="#4b4456" /><stop offset={1} stopColor="#17131d" /></linearGradient>
    </defs>
    <circle cy={24} r={66} fill="url(#medal-colourDragon-glow)" opacity={0.6} />
    {[-1, 1].map((side) => <g key={side} transform={`translate(4 6) scale(${side} 1)`} fill="#05020a" opacity={0.45}>{TINES.map((tine) => <path key={`${tine}`} d={branch(tine)} />)}</g>)}
    <path d={HEAD} fill="#05020a" opacity={0.5} transform="translate(5 6)" />
  </>
)

export const ColourDragonOver = () => (
  <>
    {/* Galhada seca, cor de cinza, com a Cor subindo pelas pontas. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        {TINES.map((tine) => {
          const [[x, y], [cx, cy], [tx, ty], w] = tine
          return (
            <g key={`${tine}`}>
              <path d={branch(tine)} fill={side < 0 ? '#cfc9d8' : '#968ea2'} stroke="#17121d" strokeWidth={0.9} strokeLinejoin="round" /><path d={underside(tine, 1)} fill="#2a2333" opacity={side < 0 ? 0.45 : 0.6} />
              <path d={`M${tx} ${ty}Q${tx * 0.78 + cx * 0.22} ${ty * 0.78 + cy * 0.22} ${tx * 0.56 + cx * 0.38 + x * 0.06} ${ty * 0.56 + cy * 0.38 + y * 0.06}`} fill="none" stroke="url(#medal-colourDragon-lit)" strokeWidth={w * 0.3} strokeLinecap="round" opacity={0.85} />
              <path d={`M${x + 1} ${y - w * 0.5}Q${cx} ${cy - w * 0.55} ${(tx * 2 + cx) / 3} ${(ty * 2 + cy) / 3}`} fill="none" stroke="#fff" strokeWidth={0.8} strokeLinecap="round" opacity={side < 0 ? 0.9 : 0.4} />
            </g>
          )
        })}
      </g>
    ))}

    {/* Pescoço que entra na pedra e a parede do fundo do geodo. */}
    <path d="M-20-24C-24-4-24 12-30 34H26C24 12 24-4 20-24Z" fill="url(#medal-colourDragon-neck)" stroke="#120d17" strokeWidth={0.8} /><path d="M-22-6L-13 0L-23 6M-23 10L-14 14L-26 20M22-6L14 0L23 6M23 10L15 14L25 20" fill="none" stroke="#a29aae" strokeWidth={1} opacity={0.5} />
    <path d="M-53 17L-45 5L-35 11L-27 3L-18 13L-8 8L4 14L15 7L24 12L33 2L42 9L53 15L46 40L20 58L-24 56L-46 40Z" fill="url(#medal-colourDragon-cavity)" stroke="#12071c" strokeWidth={1.4} strokeLinejoin="round" />
    <path d="M-53 17L-45 5L-41 16L-38 26ZM-35 11L-27 3L-24 18L-29 28ZM33 2L42 9L38 26L31 16ZM15 7L24 12L25 28L19 20Z" fill="#c9ffe6" opacity={0.4} /><path d="M-45 5L-35 11L-30 30L-41 16ZM-27 3L-18 13L-20 28L-24 18ZM24 12L33 2L31 16L26 28ZM42 9L53 15L40 32L38 26Z" fill="#1c0830" opacity={0.6} />

    {/* Glóbulo: magenta, violeta e verde trocando de lugar conforme a volta da esfera. */}
    <circle cy={32} r={34} fill="url(#medal-colourDragon-glow)" />
    <g transform="translate(-1 18)">
      <circle cx={1} cy={14} r={18.4} fill="url(#medal-colourDragon-globe)" />
      <path d="M-15.4 21C-8 12 2 24 17.6 6.4C22 18 15 32 1 32.4C-7 32-13 27-15.4 21Z" fill="#3dffb4" opacity={0.5} /><path d="M-17 12C-10 4-2 14 6 6C10 2 11-1 9-2.6C-3-8-16 0-17 12Z" fill="#fff" opacity={0.35} />
      <path d="M-12 15C-4 8 4 20 14 9M-9 22C-2 16 6 24 16 15" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinecap="round" opacity={0.75} /><ellipse cx={-7} cy={7} rx={4.6} ry={2.6} transform="rotate(-36 -7 7)" fill="#fff" />
    </g>

    {/* Casca da frente: facetas, crosta marcada e as rachaduras acesas a partir da beira. */}
    <path d="M-53 17L-40 30L-27 33L-15 45L-1 41L12 48L25 37L39 33L53 15L57 32L43 56L24 67L-4 71L-27 65L-46 55L-56 33Z" fill="#17131d" stroke="#0c0911" strokeWidth={1.8} strokeLinejoin="round" />
    {SHELL.map(([d, fill]) => <path key={d} d={d} fill={fill} stroke={fill} strokeWidth={0.4} />)}
    {PITS.map(([x, y, r, turn]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}><ellipse rx={r} ry={r * 0.6} fill="#0c0911" opacity={0.5} /><path d={`M${-r * 0.8} ${r * 0.36}Q0 ${r} ${r * 0.8} ${r * 0.36}`} fill="none" stroke="#f1ecf7" strokeWidth={0.8} opacity={x < 6 ? 0.6 : 0.28} /></g>
    ))}
    <path d="M-53 17L-40 30L-27 33L-15 45L-1 41L12 48L25 37L39 33L53 15L50 22L40 37L26 41L13 52L-1 45L-15 49L-28 37L-42 34Z" fill="url(#medal-colourDragon-lit)" /><path d="M-52 18L-40 30.6L-27 33.6L-15 45.6L-1 41.6L12 48.6L25 37.6L39 33.6L52 16.6" fill="none" stroke="#fdf3ff" strokeWidth={1.1} strokeLinejoin="round" />
    <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d="M-28 36L-33 45L-30 52L-37 60M13 50L10 57L15 63M39 36L38 44L43 49M-8 47L-11 55L-6 62" stroke="#1a0626" strokeWidth={3.2} opacity={0.75} /><path d="M-28 36L-33 45L-30 52L-37 60M13 50L10 57L15 63M39 36L38 44L43 49M-8 47L-11 55L-6 62" stroke="#ff8fe2" strokeWidth={1.5} /></g>
    <path d="M-55 32L-52.6 18" stroke="#fff" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />

    {/* Cabeça de frente, quebradiça, acesa por baixo pelo glóbulo. */}
    <path d={HEAD} fill="url(#medal-colourDragon-ash)" stroke="#17121d" strokeWidth={1.2} strokeLinejoin="round" />
    <path d="M0-47C6-47 13-45 18-40C24-37 28-32 29-26L41-21L31-17L37-7L25-8C18-2 13 3 11 10C9 17 5 21 0 23C4 12 6 4 5-6C8-18 6-34 0-47Z" fill="#1c1624" opacity={0.45} />
    <path d="M-29-26L-41-21L-31-17L-37-7L-25-8L-21-17ZM29-26L41-21L31-17L37-7L25-8L21-17Z" fill="#17121d" opacity={0.4} /><path d="M-29-25.4L-40-21M-31-16.6L-36-8" stroke="#fff" strokeWidth={0.9} opacity={0.8} />
    {/* Testa rachada e o dorso do focinho. */}
    <path d="M-4-44C-7-34-7-24-5-14L0-9V-46Z" fill="#fff" opacity={0.6} /><path d="M-7-10L0-14L7-10L8 4L6 13L0 18L-6 13L-8 4Z" fill="#c9c2d2" /><path d="M0-14L7-10L8 4L6 13L0 18Z" fill="#6b6377" /><path d="M-6-9L-7.4 4L-5.6 12" fill="none" stroke="#fff" strokeWidth={1} opacity={0.9} />
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M5-13L13-24L28-25L25-15L14-9Z" fill="#110b18" /><circle cx={17} cy={-18} r={11} fill="url(#medal-colourDragon-glow)" opacity={0.8} /><path d="M8.6-13.6L15-20.6L25-21.6L22.6-16L14-11.8Z" fill="#7dffc0" /><path d="M12-14.6L16.6-19L23-19.8L21-16.8L15-13.6Z" fill="#fff0fb" /><path d="M17.6-20.6L18.6-16.6L16.4-13.4L15.8-17Z" fill="#5a1470" />
        <path d="M2-14L12-28L29-30L27-24L14-22.6L6-11Z" fill={side < 0 ? '#e6e1ec' : '#827a8e'} stroke="#17121d" strokeWidth={0.8} strokeLinejoin="round" /><path d="M3-15L12.6-27.4L28-29.4" fill="none" stroke="#fff" strokeWidth={0.9} opacity={side < 0 ? 0.95 : 0.4} />
        <path d="M9-9L15-5L13 3M22-9L18-3" fill="none" stroke="#2a2333" strokeWidth={0.9} opacity={0.6} /><path d="M3 11.6C4 8 7 5.6 9.6 5.4C9 8.6 6.6 11.6 3 11.6Z" fill="#110b18" /><path d="M10 12.6L9.4 21L5.6 16.8Z" fill="#fbf8ff" stroke="#17121d" strokeWidth={0.5} />
        <path d="M6-39L7-46L10-44L12-50L15-45L19-46L18-40L21-36L13-34Z" fill={side < 0 ? '#e6e1ec' : '#746c80'} stroke="#17121d" strokeWidth={0.8} strokeLinejoin="round" />
      </g>
    ))}
    <path d="M-10.6 12L0 19.6L10.6 12" fill="none" stroke="#17121d" strokeWidth={1.4} strokeLinecap="round" /><path d="M-8.6 17.4L0 22.6L8.6 17.4" fill="none" stroke="#ff9be8" strokeWidth={1.3} strokeLinecap="round" opacity={0.9} />
    {/* Crista e o chifre do focinho. */}
    {[[-7.6, -44, -14, -58, 3.4], [7.6, -44, 14, -58, 3.4], [0, -43, 0, -67, 4.6], [0, 1, 0, -14, 3.4]].map(([x, y, u, v, w]) => <g key={`${x}${y}`}><path d={`M${x - w} ${y}L${u} ${v}L${x + w} ${y}L${x} ${y + w * 1.3}Z`} fill="#ece8f1" stroke="#17121d" strokeWidth={0.8} strokeLinejoin="round" /><path d={`M${u} ${v}L${x + w} ${y}L${x} ${y + w * 1.3}Z`} fill="#5b5367" /></g>)}
    <path d="M0-36L-2-32L2-28L-1-23L0-18M-14-36L-11-32L-15-28" fill="none" stroke="#1a0626" strokeWidth={2.4} strokeLinejoin="round" opacity={0.6} /><path d="M0-36L-2-32L2-28L-1-23L0-18M-14-36L-11-32L-15-28" fill="none" stroke="url(#medal-colourDragon-lit)" strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round" />
  </>
)
