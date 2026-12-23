import { noise, num, type Pt } from '../../battle/art'

/*
 * Acabamento do rosto da moça, por cima de todas as expressões (que trocam olho e boca): só o que não muda com elas. A luz
 * da lua vem do alto, à direita; a da lanterna, azul, de baixo, à esquerda.
 */
const SHADE = '#A86A5E'
const HAIR = '#F4F2F8'

// Franja rala: fios que caem da risca para os lados da testa e param acima das sobrancelhas.
const strand = ([x0, y0]: Pt, [x1, y1]: Pt, bow: number, w: number) => {
  const [mx, my] = [(x0 + x1) / 2 + bow, (y0 + y1) / 2]
  return `M${num(x0)} ${num(y0)}Q${num(mx)} ${num(my)} ${num(x1)} ${num(y1)}Q${num(mx + w)} ${num(my - w * 0.3)} ${num(x0 + w * 0.8)} ${num(y0)}Z`
}
const FRINGE = [
  ...Array.from({ length: 6 }, (_, k) => strand([357 - k * 0.9, 58.6 + k * 0.5], [350.6 - k * 1.9, 75 + 3.6 * noise(9501 + k)], -2.6 - k * 0.3, 1.1)),
  ...Array.from({ length: 7 }, (_, k) => strand([359.4 + k * 1, 58.6 + k * 0.5], [366 + k * 1.5, 74 + 5 * noise(9521 + k)], 2.6 + k * 0.3, 1.1)),
].join('')

export function Visage() {
  return (
    <g>
      {/* Sombra do cabelo na testa e dos dois lados do rosto. */}
      <path d="M343 74C346 66 352 61.6 358 61C365 61.4 371 67 373 77C369.6 70 364.6 66.4 358.6 66.2C352.4 66.4 347 69 343 74Z" fill={SHADE} opacity={0.2} />
      <path d="M371.6 78C372 86 368.6 93 363.6 98.6C366.4 92 368 85 367.6 78Z" fill={SHADE} opacity={0.1} />
      {/* Luz na ponte e na ponta do nariz e na maçã do rosto. */}
      <path d="M350.4 81C350.2 84.6 350 88 349.8 91" fill="none" stroke="#FFFFFF" strokeWidth={1.1} strokeLinecap="round" opacity={0.3} />
      <ellipse cx="349.7" cy="92.2" rx="0.8" ry="0.6" fill="#FFFFFF" opacity={0.5} />
      <ellipse cx="362.6" cy="88" rx="3.2" ry="1.7" fill="#FFFFFF" opacity={0.24} transform="rotate(-24 362.6 88)" />
      {/* Sombra sob a boca e a luz do queixo. */}
      <path d="M349.6 102.4C350.8 103 352.4 103 353.4 102.3" fill="none" stroke={SHADE} strokeWidth={0.7} strokeLinecap="round" opacity={0.22} />
      <ellipse cx="352" cy="104.6" rx="1.7" ry="0.9" fill="#FFFFFF" opacity={0.3} />
      {/* Pintura vermelha do canto dos olhos (mebari), esfumada para a têmpora. */}
      <path d="M366.4 80.4C368.6 79.6 370.6 79.8 372.2 81C370.6 81.4 368.6 82.2 367 83.4Z" fill="#C8402A" opacity={0.22} />
      <path d="M342 81.4C340.6 81 339.4 81.4 338.4 82.6C339.6 83 340.8 83.6 341.6 84.4Z" fill="#C8402A" opacity={0.22} />
      <path d={FRINGE} fill="#8E88A8" opacity={0.22} transform="translate(-.5 1.1)" />
      <path d={FRINGE} fill={HAIR} stroke="#BDB6CC" strokeWidth={0.2} />
    </g>
  )
}
