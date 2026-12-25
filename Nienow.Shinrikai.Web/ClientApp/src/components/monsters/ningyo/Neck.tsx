import { shade, useDef, type Pt } from '../../battle/art'
import { blend, brush, swell } from '../face/pen'

/*
 * Pescoço da Ningyo, no espaço do tronco, que é nu e quase de frente: nasce atrás do queixo, sob a mandíbula, e assenta entre as
 * clavículas. O contorno (NECK_EDGE) continua no do tronco e vai com os ombros, no rig.
 */
export const NECK = 'M351 97C352.6 102 353.2 107.5 352.4 112.6C351.8 115.8 349.6 117.8 346.1 119.1L362 121L377.9 119.3C374.6 118 372.4 115.8 371.8 112.4C371 107 371.8 98 374.6 87L356 85Z'
export const NECK_EDGE = 'M351.6 99C353 104 353.2 108 352.4 112.6C351.8 115.8 349.6 117.8 346.1 119.1M373 94C371.6 101 371.2 107 371.8 112.4C372.4 115.8 374.6 118 377.9 119.3'

/** Volume: a sombra da mandíbula, cheia sob o queixo e rala junto à orelha, e o músculo que desce dela à fúrcula. warm é o tom para onde a pele escurece. */
export function NeckRelief({ skin, warm }: { skin: string; warm: string }) {
  const def = useDef()
  const [shadow, light] = [blend(shade(skin, 0.7), warm, 0.36), blend(skin, '#FFFFFF', 0.6)]
  const soft = (p: Pt[], widths: number[], fill: string, opacity: number) => widths.map((w) => <path key={fill + w} d={brush(p, swell(w))} fill={fill} opacity={opacity} />)
  return (
    <g>
      <clipPath id={def.id('ningyo-throat')}><path d={NECK} /></clipPath>
      <radialGradient id={def.id('ningyo-jaw')}>
        <stop offset="0" stopColor={shade(shadow, 0.84)} stopOpacity={0.95} />
        <stop offset=".45" stopColor={shade(shadow, 0.9)} stopOpacity={0.62} />
        <stop offset="1" stopColor={shadow} stopOpacity={0} />
      </radialGradient>
      {/* O tronco é pintado por cima a partir de 117 e sobe com a respiração: o volume some antes, para não cortar reto. */}
      <linearGradient id={def.id('ningyo-neck-fade')} gradientUnits="userSpaceOnUse" x1="0" y1="103" x2="0" y2="113.4">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#000" />
      </linearGradient>
      <mask id={def.id('ningyo-neck-mask')} maskUnits="userSpaceOnUse" x="330" y="80" width="64" height="40"><path d="M330 80H394V120H330Z" fill={def.url('ningyo-neck-fade')} /></mask>
      <g clipPath={def.url('ningyo-throat')} mask={def.url('ningyo-neck-mask')}>
        <ellipse cx="356" cy="101.6" rx="17" ry="9" fill={def.url('ningyo-jaw')} transform="rotate(-24 356 101.6)" />
        {soft([[375, 90], [373.6, 102], [373.6, 112]], [4, 3.2, 2.4, 1.6, 0.8], shadow, 0.08)}
        {soft([[372.6, 93], [370, 103], [366.6, 113]], [6, 5, 4, 3, 2, 1], light, 0.07)}
        {soft([[369, 99], [366.4, 107], [363.4, 115]], [2.6, 2, 1.4, 0.8], shadow, 0.09)}
      </g>
    </g>
  )
}
