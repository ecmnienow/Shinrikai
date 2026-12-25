import { noise, num, type Pt } from '../../battle/art'

/*
 * Franja da moça, por cima de todas as expressões, com a sombra que ela deita na testa.
 */
const SHADE = '#A86A5E'
const HAIR = '#F4F2F8'
const HAIRLINE = 'M341.6 70C344.6 66 349 63.6 353.4 63.4L360 64.9C366 67 371 70 376 75'

// Franja rala: fios que caem da risca para os lados da testa e param acima das sobrancelhas.
const strand = ([x0, y0]: Pt, [x1, y1]: Pt, bow: number, w: number) => {
  const [mx, my] = [(x0 + x1) / 2 + bow, (y0 + y1) / 2]
  return `M${num(x0)} ${num(y0)}Q${num(mx)} ${num(my)} ${num(x1)} ${num(y1)}Q${num(mx + w)} ${num(my - w * 0.3)} ${num(x0 + w * 0.8)} ${num(y0)}Z`
}
const FRINGE = [
  ...Array.from({ length: 6 }, (_, k) => strand([357 - k * 0.9, 61.4 + k * 0.4], [350.6 - k * 1.9, 72.6 + 3 * noise(9501 + k)], -2.6 - k * 0.3, 1.1)),
  ...Array.from({ length: 7 }, (_, k) => strand([359.4 + k * 1, 61.4 + k * 0.4], [366 + k * 1.5, 71.8 + 4.2 * noise(9521 + k)], 2.6 + k * 0.3, 1.1)),
].join('')

export function Visage() {
  return (
    <g>
      {/* A sombra se esfuma na testa e some sob o cabelo antes da têmpora, onde uma borda viraria máscara. */}
      {[8, 6, 4, 2.4].map((w) => <path key={w} d={HAIRLINE} fill="none" stroke={SHADE} strokeWidth={w} opacity={0.07} />)}
      <path d={FRINGE} fill="#8E88A8" opacity={0.22} transform="translate(-.5 1.1)" />
      <path d={FRINGE} fill={HAIR} stroke="#BDB6CC" strokeWidth={0.2} />
    </g>
  )
}
