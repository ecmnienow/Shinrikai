import { noise, num, samples } from './art'

// Cenário da Jorōgumo: a cachoeira de Jōren, em Izu, onde a lenda diz que ela mora, ao entardecer entre montanhas,
// com o poço de névoa ao pé da queda, cedros com a corda sagrada (shimenawa) e o chão de musgo.
const W = 680
const MOUNTAINS_FAR = 'M0 150L40 128L92 140L150 104L206 132L260 118L320 140L380 112L446 136L506 100L566 126L620 112L680 130V330H0Z'
const MOUNTAINS_NEAR = 'M0 196L56 172L118 186L176 164L240 190L300 178L368 196L430 180L494 198L556 176L618 190L680 178V330H0Z'
const CLIFF = 'M0 30C30 26 58 34 78 30L84 34C88 90 92 160 96 250L42 262L0 258Z'
const CLIFF_RIGHT = 'M134 32C152 28 170 36 196 34C206 80 214 150 222 248L172 262L130 254C132 180 132 100 134 32Z'
const FALLS = 'M82 32H136C134 100 134 180 132 256H96C92 180 88 100 82 32Z'
const STREAKS = 'M90 34C93 110 96 180 100 254M102 34C104 110 106 180 108 254M114 34C115 110 116 180 116 254M126 34C126 110 124 180 124 254'
const MOSS = 'M0 40C20 46 40 40 62 48C72 52 80 46 84 52M140 44C160 52 180 44 198 50'
const GROUND = 'M0 288C60 282 120 292 200 286C280 282 360 290 440 286C520 282 600 290 680 284V330H0Z'
const CEDARS = [588, 640]

export function JorenFalls() {
  return (
    <g>
      <defs>
        <linearGradient id="joren-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#262B48" />
          <stop offset=".55" stopColor="#5A5F82" />
          <stop offset="1" stopColor="#A48FA8" />
        </linearGradient>
        <linearGradient id="joren-falls" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9FB8CC" />
          <stop offset=".5" stopColor="#EAF3FA" />
          <stop offset="1" stopColor="#A9C2D4" />
        </linearGradient>
        <linearGradient id="joren-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A4A36" />
          <stop offset="1" stopColor="#1C231B" />
        </linearGradient>
        <radialGradient id="joren-mist">
          <stop offset="0" stopColor="#EEF4F8" stopOpacity={0.7} />
          <stop offset="1" stopColor="#EEF4F8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="joren-moon-halo">
          <stop offset=".3" stopColor="#F6E7C0" stopOpacity={0.35} />
          <stop offset="1" stopColor="#F6E7C0" stopOpacity={0} />
        </radialGradient>
        <clipPath id="joren-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#joren-frame)">
        <rect width={W} height={330} fill="url(#joren-sky)" />
        {samples(14).map((u, k) => <circle key={k} cx={num(200 + u * 360)} cy={num(8 + noise(k + 900) * 70)} r={num(0.4 + noise(k + 920) * 0.6)} fill="#F2ECF8" opacity={num(0.25 + noise(k + 940) * 0.4)} />)}
        <circle cx="470" cy="52" r="56" fill="url(#joren-moon-halo)" />
        <circle cx="470" cy="52" r="16" fill="#F6EBD0" />
        <circle cx="477" cy="47" r="14" fill="#4A4F72" opacity={0.85} />
        <path d={MOUNTAINS_FAR} fill="#4B4F70" opacity={0.75} />
        <path d={MOUNTAINS_NEAR} fill="#3A3F58" opacity={0.85} />

        <path d={CLIFF} fill="#2A2E38" />
        <path d={CLIFF_RIGHT} fill="#2A2E38" />
        <path d={MOSS} fill="none" stroke="#4F6A48" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
        <path d={FALLS} fill="url(#joren-falls)" />
        <path className="joren-water" d={STREAKS} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeDasharray="14 22" opacity={0.7} />
        <ellipse cx="114" cy="262" rx="96" ry="12" fill="#5F7A92" />
        <ellipse cx="114" cy="260" rx="70" ry="6" fill="#9DB4C6" opacity={0.6} />
        {[[90, 250, 40], [130, 246, 46], [110, 236, 34], [60, 256, 30], [168, 254, 30]].map(([x, y, r], k) => (
          <circle key={k} className="joren-mist" cx={x} cy={y} r={r} fill="url(#joren-mist)" style={{ animationDelay: `${-k * 1.3}s` }} />
        ))}

        {CEDARS.map((x) => (
          <g key={x}>
            <path d={`M${x - 7} 300L${x - 4} 0H${x + 4}L${x + 7} 300Z`} fill="#2B231F" />
            <path d={`M${x - 40} 90L${x} 40L${x + 40} 90ZM${x - 46} 140L${x} 80L${x + 46} 140ZM${x - 34} 40L${x} 0L${x + 34} 40Z`} fill="#22302A" opacity={0.95} />
          </g>
        ))}
        <path d="M580 188Q588 196 596 188" fill="none" stroke="#D9C9A0" strokeWidth={3} />
        <path d="M584 194V206M592 194V208" stroke="#E8E0CC" strokeWidth={1.4} />

        <path d={GROUND} fill="url(#joren-ground)" />
        <ellipse cx="380" cy="292" rx="300" ry="10" fill="url(#joren-mist)" opacity={0.35} />
      </g>
    </g>
  )
}
