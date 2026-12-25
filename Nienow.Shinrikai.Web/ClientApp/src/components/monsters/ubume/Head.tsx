import { blob, noise, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { line, mixPt } from '../body/kin'
import { bone } from '../face/bone'
import { FACE_FIT } from '../face/features'
import { Fibres, Run } from './flesh'
import { BLOOD, BONE, FLESH, UBUME_FACE, VEIN } from './look'
import { trace } from './shapes'

/*
 * Feridas da cabeça, no espaço do rosto (200×240, como em face/Face.tsx): olho de cá em (116, 118), olho de lá em (73, 119),
 * boca em (84, 168), queixo em (95, 193). O lado de lá fica inteiro até o fim; tudo se abre no de cá, o que o aluno vê.
 */
const CHEEK_AT = 4
export const SCALP_AT = 7
export const FLAYED_AT = 9
const EYE_AT = 10
const JAW_AT = 11

// Olhos e boca que sangram desde que ela se revela.
const TEARS: [string, number, number][] = [
  ['M116.6 126C119 135 116 144 121 154C124 162 121 170 122.4 179', 2.6, 0], ['M125.6 124.8C131 133 129 143 134 151.4', 1.7, 1.1],
  ['M73.4 126C69.6 135 70.6 145 72 155C73 164 75.6 172 81 182', 2.4, 0.6], ['M67.6 123.6C64.6 130 66.6 137 65.4 144.6', 1.4, 1.9],
]
const DROOL: [string, number, number][] = [['M83 174C81 181 84.4 187 82.4 196.6', 2.8, 0.3], ['M94 173.6C96.4 181 93.4 189 95.4 200', 2.2, 1.5]]

/** Dente visto de lado, na gengiva: x e y da raiz, largura, altura e a inclinação da fileira. */
function Teeth({ from, to, count, tall, up, seed }: { from: Pt; to: Pt; count: number; tall: number; up: boolean; seed: number }) {
  const dir = up ? 1 : -1
  return (
    <g>
      <path d={`M${pt(from)}L${pt(to)}`} stroke="#7E2830" strokeWidth={4.4} strokeLinecap="round" transform={`translate(0 ${-dir * 1.2})`} />
      {Array.from({ length: count }, (_, i) => {
        const [x, y] = mixPt(from, to, (i + 0.5) / count)
        // Os do fundo são mais largos e mais baixos, e a perspectiva os estreita de novo.
        const [w, h] = [(Math.abs(to[0] - from[0]) / count) * 0.88, tall * (1 - 0.32 * (i / count)) * (0.9 + 0.2 * noise(seed + i))]
        const d = `M${num(x - w / 2)} ${num(y)}Q${num(x - w * 0.56)} ${num(y + dir * h * 0.8)} ${num(x - w * 0.3)} ${num(y + dir * h)}Q${num(x)} ${num(y + dir * h * 1.08)} ${num(x + w * 0.3)} ${num(y + dir * h * 0.96)}Q${num(x + w * 0.56)} ${num(y + dir * h * 0.7)} ${num(x + w / 2)} ${num(y)}Z`
        return (
          <g key={i}>
            <path d={d} fill={noise(seed + i) > 0.7 ? '#C8B48C' : '#EADFC4'} stroke="#4A2A22" strokeWidth={0.7} />
            <path d={`M${num(x - w * 0.18)} ${num(y + dir * 1.4)}V${num(y + dir * h * 0.7)}`} stroke="#FFFDF2" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
            <path d={`M${num(x - w * 0.4)} ${num(y)}Q${num(x)} ${num(y + dir * 2.6)} ${num(x + w * 0.4)} ${num(y)}`} fill="#8E2A32" />
          </g>
        )
      })}
    </g>
  )
}

/** Bochecha rasgada da boca à orelha: os molares, a língua no escuro e as tiras de carne que ainda ligam os dois lados. */
const CHEEK = 'M95.6 167.6C99.4 162 106.4 160.8 111.4 156.4C116.6 155 120.6 149.6 126.8 149.2C132.8 145 139.4 143.6 148 136.6C152.6 136 154 141.4 150.6 146.4C149.4 153 143 155.4 138.4 161C131.4 163.4 128 169.2 120.8 170.8C113.6 176.6 105 177.2 97.6 172.6Z'
function Cheek({ worse }: { worse: boolean }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx="124" cy="160" rx="36" ry="20" fill={def.url('ubume-livid')} />
      <path d={CHEEK} fill={def.url('ubume-pit')} stroke="#A88E80" strokeWidth={2.4} strokeLinejoin="round" />
      <clipPath id={def.id('ubume-cheek')}><path d={CHEEK} /></clipPath>
      <g clipPath={def.url('ubume-cheek')}>
        <path d="M98 175C108 169 122 166 136 159.6L141 168L100 183Z" fill="#7E2C36" />
        <Teeth from={[97.6, 163]} to={[145.6, 142.6]} count={8} tall={8} up seed={3} />
        <Teeth from={[99.6, 176.4]} to={[146, 154]} count={8} tall={6.6} up={false} seed={31} />
        <path d="M112 155.4C113 161 111 166 113 173M126.4 148.6C125.4 154 128.4 159 126.4 167M140 142.4C139 148 142 152 140 159" fill="none" stroke={FLESH.muscle} strokeWidth={2.2} strokeLinecap="round" />
        <path d="M112.6 155.4C113.6 161 111.8 166 113.4 173M127 148.6C126.2 154 129 159 127.2 167" fill="none" stroke={FLESH.fibre} strokeWidth={0.7} strokeLinecap="round" />
      </g>
      <path d={CHEEK} fill="none" stroke={FLESH.muscle} strokeWidth={1.4} strokeLinejoin="round" />
      {/* Gordura só no lábio de baixo do corte, onde a pele virou para fora. */}
      <path d="M138.8 162.4C131.6 164.8 128.4 170.4 121 172C114 177.8 106 178.6 99.6 174.8" fill="none" stroke={FLESH.fat} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="4 1.4 2.4 1" />
      <Run d="M108 177C108 184 112 191 110 201C109 209 112 216 111 226" w={3} dur={2.8} />
      <Run d="M126 169.6C128 178 125 185 128 195C130 205 127 212 129 222" w={2.4} dur={3.6} delay={1.2} />
      {worse && <Run d="M144 156.6C146 166 142 176 145 188C147 200 143 210 145 220" w={2.8} dur={2.4} delay={0.5} />}
    </g>
  )
}

/** O sangue que desce do couro aberto (ScalpWound) por baixo do cabelo e cruza o olho. */
function ScalpBlood() {
  return (
    <g>
      <path d="M124 70C120 80 124 89 116 99C112 108 117 118 114 129C113 138 118 146 117 157L130 159C132 146 128 137 134 127C138 114 134 104 141 95C146 85 142 78 148 71Z" fill={BLOOD.wet} opacity={0.34} />
      <Run d="M126 68C122 80 127 89 119.6 101C115.4 114 121 127 118 140C116 149 120 157 118 166" w={4} dur={3.2} />
      <Run d="M134 70C131 80 136 88 129 99C127 112 133 124 129 135C127 146 131 154 129 162" w={5.4} dur={2.7} delay={0.9} />
      <Run d="M143 74C141 84 146 92 140 103C138 114 142 122 139 131" w={3} dur={3.7} delay={1.7} />
      <path d="M130 74C127 83 131 91 124 102C120 114 126 125 122 138" fill="none" stroke={BLOOD.deep} strokeWidth={3} opacity={0.7} />
      <path d="M140 77C138 85 141 91 136 101" fill="none" stroke={BLOOD.gleam} strokeWidth={1.1} strokeLinecap="round" opacity={0.6} />
    </g>
  )
}
/**
 * O pedaço de couro arrancado na linha do cabelo, por cima dele e no espaço da cabeça: aberto para a testa, com o osso rachado no
 * fundo, a carne em volta e os fios partidos da borda.
 */
const TORN = 'M121.7 67.9C119.8 62.6 114 60 115 53.8C116.9 50.3 114 45.9 118.8 42.4C123.6 43.3 125.5 38.9 131.3 39.8C134.2 35.4 139.9 38 142.8 41.5C147.6 40.6 149.5 45.9 153.4 49.4C151.4 53.8 157.2 57.4 156.2 62.6C160.1 67 157.2 72.3 160.1 77.6C154.3 76.7 152.4 82 147.6 78.5C143.8 80.2 140.9 74.1 136.1 75.8C132.2 71.4 126.5 73.2 121.7 67.9Z'
const SKULL = 'M124.6 66.2C124.6 60.9 119.8 59.1 120.7 53.8C122.6 51.2 120.7 47.7 124.6 45.9C128.4 46.8 131.3 43.3 135.1 44.2C139 42.4 141.8 45.9 145.7 47.7C146.6 52.1 151.4 53.8 150.5 59.1C153.4 63.5 151.4 67.9 153.4 72.3C148.6 72.3 146.6 75 142.8 72.3C139 72.3 137 68.8 132.2 69.7C129.4 67.9 127.4 67.9 124.6 66.2Z'
export function ScalpWound() {
  const def = useDef()
  return (
    <g transform={FACE_FIT} strokeLinecap="round" strokeLinejoin="round">
      <path d={TORN} fill={def.url('ubume-meat')} stroke="#22040A" strokeWidth={3} />
      <path d={SKULL} fill={def.url('ubume-bone')} stroke="#5A1014" strokeWidth={1.6} />
      <path d="M128.4 45.9L131.3 53L127.4 57.4L136.1 60L139 67.9M136.1 60L144.7 57.4L150.5 60M131.3 53L138 50.3" fill="none" stroke={BONE.edge} strokeWidth={1.1} />
      <path d="M131.3 53L127.4 57.4L136.1 60Z" fill={FLESH.pit} />
      <path d="M133.2 45.9C137 45 140.9 47.7 143.8 49.4" fill="none" stroke="#FFFBEC" strokeWidth={1.4} opacity={0.6} />
      <path d="M116.9 43.3C119.8 47.7 118.8 50.3 121.7 53.8M126.5 36.2C127.4 40.6 129.4 42.4 130.3 46.8M139.9 34.5C140.9 38.9 139.9 42.4 141.8 45.9M151.4 43.3C149.5 46.8 150.5 50.3 148.6 53M159.1 55.6C155.3 57.4 154.3 60 151.4 60.9M111.1 53.8C115 55.6 116.9 58.2 120.7 59.1" fill="none" stroke="#13161D" strokeWidth={1.6} />
      <path d="M122.6 67.9C122.6 72.3 120.7 75 121.7 80.2M133.2 73.2C134.2 78.5 131.3 82 133.2 87.3M144.7 77.6C145.7 82 142.8 85.5 144.7 90.8" fill="none" stroke={BLOOD.wet} strokeWidth={2.6} />
    </g>
  )
}

/*
 * Metade de cá sem pele (≤25%): o crânio, a órbita, o malar, os dentes e a mandíbula, com o temporal, o masseter e as tiras do
 * bucinador. A borda da pele desce ao lado do nariz, e o resto do rosto continua o dela.
 */
const EDGE: Pt[] = [[110, 37], [115, 48], [107, 59], [112, 71], [103.6, 80.6], [106.6, 90], [98.4, 101], [101, 113.6], [95.6, 125], [101, 136.4], [97.4, 146.4], [99.6, 156], [94.4, 165.6], [98.6, 177], [95.4, 189.6]]
const HALF = `${trace(EDGE)}L${line([...bone(UBUME_FACE).near.reverse(), [160, 78], [144, 48], [110, 37]]).slice(1)}Z`
const ORBIT = blob([118.6, 117.4], 21, 17.6, 7, 0.12)
function Flayed({ eyeOut, jaw }: { eyeOut: boolean; jaw: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d={HALF} fill={def.url('ubume-meat')} />
      {/* Frontal e parietal. */}
      <path d="M112 42C124 39 138 45 146 54C153.4 62 157.4 73 156.4 84C151 90.4 146.6 96 142.4 100C134 94 118 93.4 104 100.4C106 92 104 87 108 81C112 75 108 69 113 61C116 54 112 48 112 42Z" fill={def.url('ubume-bone')} stroke={BONE.edge} strokeWidth={1} />
      <path d="M130 46C128 53 133 58 129 65C127 71 133 74 131 81M129 65L120 69M131 74.6L141 78L139 85" fill="none" stroke={BONE.edge} strokeWidth={1} strokeLinejoin="round" opacity={0.85} />
      <path d="M116 53C124 48 134 51 141 58" fill="none" stroke="#FFFBEC" strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />
      <path d="M114 65C118 70 112 77 116 85L108 92C109 82 112 74 114 65Z" fill={BLOOD.wet} opacity={0.6} />
      {/* Temporal: o leque que entra por trás do malar. */}
      <path d="M155.6 70C162 81 165.4 96 164.6 113L148.4 125.4C146.4 114 148.6 98 146.6 90.4C152.6 85.6 156 78 155.6 70Z" fill={def.url('ubume-meat')} />
      <Fibres from={[[153.6, 72], [164, 108]]} to={[[146.6, 121.6], [152.8, 127.6]]} count={16} seed={21} width={1.1} bow={2} />
      {/* Malar e maxilar. */}
      <path d="M99.6 134.6C107 138.4 117 136.8 127 137.6C139 136.6 152 129.6 164.2 117.6L163 128C152 139 141 144.4 129 146.2C125 151.6 127 155.6 125 160L98 163.6C100.4 153.4 96 145.4 99.6 134.6Z" fill={def.url('ubume-bone')} stroke={BONE.edge} strokeWidth={1} />
      <path d="M105 140.4C115 142.4 127 141.4 137 137.6" fill="none" stroke="#FFFBEC" strokeWidth={1.8} strokeLinecap="round" opacity={0.6} />
      <circle cx="107.6" cy="148" r="1.8" fill={FLESH.pit} />
      {/* Órbita: o osso em volta, o fundo e os restos da pálpebra. */}
      <path d={ORBIT} fill={BONE.shade} stroke={BONE.edge} strokeWidth={1.4} />
      <path d={blob([118.6, 118.2], 18, 15, 19, 0.14)} fill={def.url('ubume-pit')} />
      <path d="M102.6 110C106.6 116 104.6 122 108.6 128M134.6 108C131.6 114 134.6 121 129.6 128M110.6 103.4C113.6 107.4 119.6 106.4 123.6 103.4" fill="none" stroke={FLESH.muscle} strokeWidth={2.6} strokeLinecap="round" />
      {!eyeOut && (
        <g>
          {/* Sem pálpebra, o olho fica escancarado. */}
          <circle cx="117.6" cy="117" r="12.8" fill="#EFE6DC" stroke={FLESH.muscle} strokeWidth={1.4} />
          <path d="M105.6 112Q109.6 115 111.6 114M129.6 111Q125.6 113 124.6 116M106.6 123Q110.6 120 112.6 121M127.6 125Q124.6 122 122.6 122M117.6 129Q116.6 125 117.6 123" fill="none" stroke="#B8323A" strokeWidth={0.9} />
          <circle cx="113.6" cy="117" r="5.8" fill="#9AACB4" stroke="#39464E" strokeWidth={1} />
          <circle cx="113.6" cy="117" r="1.9" fill="#0C1216" />
          <circle cx="111.2" cy="114" r="1.6" fill="#FFFFFF" />
        </g>
      )}
      <g>
        {jaw && !STILL && <animateTransform attributeName="transform" type="rotate" values="0 151 144;-5 151 144;-1.5 151 144;-4 151 144;0 151 144" dur="3.4s" repeatCount="indefinite" />}
        <g className={jaw ? undefined : 'ubume-jaw'} transform={jaw ? 'rotate(-9 151 144)' : undefined}>
          <path d="M97 163.6L131 157.4L130 176L99 184Z" fill={def.url('ubume-pit')} />
          {jaw && <path d="M99 175C107 168.6 119 166.6 129 164C132 168 127 172.6 119 176C111 179.4 103 181.6 99 179.6Z" fill="#8E3A44" stroke="#4A141C" strokeWidth={0.8} />}
          <path d="M94.6 182C106 183 120 176 131.4 166.4C139.6 159.6 143.4 150 145.4 139L159.4 135C158.8 145.4 155 155 149.4 161.6C137.6 172 121.4 181.8 107.4 189C103.4 191 99.4 192 95.4 192L98.6 189.4L95 187.6L97.6 184.6Z" fill={def.url('ubume-bone')} stroke={BONE.edge} strokeWidth={1} />
          <path d="M99 188C113 186.4 127 177.8 138.6 167" fill="none" stroke="#FFFBEC" strokeWidth={1.6} strokeLinecap="round" opacity={0.5} />
          <Teeth from={[95.6, 182]} to={[131.6, 166]} count={7} tall={7.2} up={false} seed={61} />
          <Run d="M104 190C103 199 107 208 105 221" w={3} dur={2.2} />
          <Run d="M122 182C124 192 121 203 124 219" w={2.6} dur={2.9} delay={0.8} />
        </g>
      </g>
      <Teeth from={[96.4, 160.8]} to={[129.4, 154.6]} count={7} tall={8.4} up seed={51} />
      {/* Masseter: do malar ao ângulo da mandíbula, com um feixe solto. */}
      <Fibres from={[[135, 142.4], [159, 129.6]]} to={[[134, 166.6], [153, 153]]} count={18} seed={71} width={1.2} bow={2.4} />
      <path d="M131 144.4C127 152 133 158 128 168C127 172 129.4 175 128.4 179" fill="none" stroke={FLESH.muscle} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M105 159.6C107 166 104 172 106 179M117 157.6C115 165 119 169 117 176" fill="none" stroke={FLESH.fibre} strokeWidth={1.5} strokeLinecap="round" />
      {/* A pele acaba aqui: a borda grossa virada para fora, a gordura por baixo dela e a sombra que ela deita. */}
      <path d={trace(EDGE)} fill="none" stroke={FLESH.pit} strokeWidth={5} strokeLinecap="round" opacity={0.5} transform="translate(3 1)" />
      <path d={trace(EDGE)} fill="none" stroke={FLESH.fat} strokeWidth={1.7} strokeLinecap="round" strokeDasharray="4 19 7 26 3 14" opacity={0.85} transform="translate(1.9 .4)" />
      <path d={trace(EDGE)} fill="none" stroke="#A88E80" strokeWidth={1.7} strokeLinecap="round" />
      <path d={trace(EDGE)} fill="none" stroke={BLOOD.wet} strokeWidth={0.9} strokeLinecap="round" transform="translate(-1.2 0)" />
      <Run d="M100.6 137C96.6 144 98 152 95.4 159C93.6 166 95 174 91.4 184" w={2.2} dur={3} delay={0.4} />
      <Run d="M107 59C99 68 101 76 94 84C89 91 92 97 88 104" w={2} dur={4} delay={1.4} />
      {eyeOut && <HangingEye />}
    </g>
  )
}

/** O olho caído, pendurado pelo nervo óptico, balançando sobre o malar. */
function HangingEye() {
  return (
    <g>
      {!STILL && <animateTransform attributeName="transform" type="rotate" values="-7 118.6 123;6 118.6 123;-4 118.6 123;7 118.6 123;-7 118.6 123" dur="4.3s" repeatCount="indefinite" />}
      <path d="M116.6 121C120.6 131 112.6 139 118 149C120 153 119 155 120 158" fill="none" stroke="#5A0E16" strokeWidth={4.4} strokeLinecap="round" />
      <path d="M116.6 121C120.6 131 112.6 139 118 149C120 153 119 155 120 158" fill="none" stroke="#D88A84" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M119.6 123C124.6 133 118.6 143 124 155" fill="none" stroke={BLOOD.wet} strokeWidth={1.4} strokeLinecap="round" />
      <circle cx="120" cy="168.6" r="12" fill="#EFE6DC" stroke="#6A1A20" strokeWidth={1.4} />
      <path d="M120 157Q117 162 112 163M120 157Q123 162 129 162M120 157Q120 163 118 167M109.4 172.6Q113 171.6 114 174.6" fill="none" stroke="#B8323A" strokeWidth={0.9} />
      <circle cx="116" cy="172.6" r="5.6" fill="#9AACB4" stroke="#39464E" strokeWidth={1} />
      <circle cx="115.4" cy="173.2" r="2.4" fill="#0C1216" />
      <circle cx="113" cy="169" r="1.7" fill="#FFFFFF" />
      <path d="M120 180.8C120 186 121 190 120 196" stroke={BLOOD.wet} strokeWidth={2} strokeLinecap="round" />
    </g>
  )
}

/** Boca cheia de sangue: a de repouso e, enquanto o grito cobre o rosto, a escancarada, com os fios que ligam os lábios. */
function Mouth() {
  return (
    <g>
      <g className="ubume-lips">
        <path d="M76.8 168.6C82 167.4 92.6 167.2 98.6 168.4C97.4 173.6 92 176.4 86.4 176.4C81.4 176.2 78 173 76.8 168.6Z" fill={BLOOD.deep} opacity={0.85} />
        {DROOL.map(([d, w, delay]) => <Run key={d} d={d} w={w} delay={delay} dur={2.6} />)}
        <path d="M79.6 174C78 180.4 81.6 187 87 190.4C93 192.6 99 189 99.8 181.6C100.6 177 97 173 91.4 173.6C87.4 172 82.6 171.4 79.6 174Z" fill={BLOOD.wet} opacity={0.5} />
      </g>
      <g className="face-react ubume-gape">
        <path d="M77.8 176.6C82 180.4 93 180.2 97.8 176.4C96 181 90.4 183 85.4 182.8C81.4 182.4 78.8 180.2 77.8 176.6Z" fill={BLOOD.deep} opacity={0.9} />
        <path d="M81 181.4C85 183.8 92 183.4 95.6 180.4C97 186 95.4 192 91.4 194C86.4 195.4 82 190.6 81 181.4Z" fill={BLOOD.wet} opacity={0.6} />
        <path d="M82.6 166.4C81.8 171 83.4 176 82.2 181M92.4 166.6C93.6 172 91.6 176.6 92.8 181" fill="none" stroke={BLOOD.wet} strokeWidth={1.2} strokeLinecap="round" />
        <Run d="M83.4 185C81.8 193 84.8 199 82.8 209" w={2.8} dur={2.6} />
        <Run d="M93 184.6C95.4 193 92.4 200 94.6 212" w={2.2} dur={2.2} delay={0.7} />
      </g>
    </g>
  )
}

/** Tudo que se abre no rosto até o degrau n, por cima da expressão e por baixo do cabelo. */
export function FaceWounds({ n }: { n: number }) {
  const def = useDef()
  const flayed = n >= FLAYED_AT
  return (
    <g transform={FACE_FIT}>
      <ellipse cx="117" cy="129" rx="25" ry="14" fill={def.url('ubume-livid')} />
      <ellipse cx="72" cy="129" rx="13" ry="11" fill={def.url('ubume-livid')} />
      <path d="M70 65C76 72 73 79 79 87M76 75C82 77 85 82 84 88M65 147C70.4 152 69.6 159 74.6 164.4M70 154C74.6 153.6 77.6 157 78.6 161M61.4 126C64 130 63 134 65 138" fill="none" stroke={VEIN} strokeWidth={1.1} strokeLinecap="round" opacity={0.42} />
      {!flayed && <path d="M147 68C142 77 147 85 141 95M144 82C150 87 149 95 153.6 103M156 128C149 134 150 144 143 150" fill="none" stroke={VEIN} strokeWidth={1.2} strokeLinecap="round" opacity={0.42} />}
      {/* O branco dos olhos tomado de sangue. */}
      <path d="M100.6 118.6C104 122.6 110 125 117 125.8C123.6 125.8 128.6 123.4 131 121C129.8 125.4 124 128.6 117 128.8C109.4 128.2 103.4 124.6 100.6 118.6ZM81 119C79.4 122.6 76.6 124.8 73 125C69.4 124.8 66.8 123 65.4 120.8C66 124.8 69 127.4 73 127.6C77.2 127.4 80.2 123.6 81 119Z" fill={BLOOD.wet} />
      {TEARS.slice(flayed ? 2 : 0).map(([d, w, delay]) => <Run key={d} d={d} w={w} delay={delay} dur={4.4} />)}
      <Mouth />
      {n >= SCALP_AT && !flayed && <ScalpBlood />}
      {n >= CHEEK_AT && !flayed && <Cheek worse={n >= SCALP_AT - 1} />}
      {flayed && <Flayed eyeOut={n >= EYE_AT} jaw={n >= JAW_AT} />}
    </g>
  )
}
