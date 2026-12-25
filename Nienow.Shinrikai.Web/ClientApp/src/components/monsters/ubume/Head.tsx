import { blob, noise, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { mixPt } from '../body/kin'
import { Fibres, Run } from './flesh'
import { BLOOD, BONE, FLESH, VEIN } from './look'
import { trace } from './shapes'

/*
 * Feridas da cabeça, no espaço do rosto (200×240, como em parts/Face.tsx): olho de cá em (118, 128), olho de lá em (67, 129),
 * boca em (90, 182), queixo em (88, 200). O lado de lá fica inteiro até o fim; tudo se abre no de cá, o que o aluno vê.
 */
const CHEEK_AT = 4
export const SCALP_AT = 7
const FLAYED_AT = 9
const EYE_AT = 10
const JAW_AT = 11
const FACE_FIT = 'translate(325.34 46.51) scale(.29)'

// Olhos e boca que sangram desde que ela se revela.
const TEARS: [string, number, number][] = [
  ['M116 143C119 152 116 161 121 170C124 177 121 183 122 190', 2.6, 0], ['M126 141C131 150 129 158 134 165', 1.7, 1.1],
  ['M66 143C63 153 66 163 67 172C68 180 72 187 76 194', 2.4, 0.6], ['M61 141C58 149 60 154 59 160', 1.4, 1.9],
]
const DROOL: [string, number, number][] = [['M85 183C83 190 86 195 84 203', 2.8, 0.3], ['M95 183C97 190 94 197 96 206', 2.2, 1.5]]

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
const CHEEK = 'M96 180C100 175 107 174 112 170C117 169 121 164 127 164C133 160 139 159 146 153C150 153 151 158 148 162C147 168 141 169 137 174C130 176 127 181 120 182C113 187 105 187 98 184Z'
function Cheek({ worse }: { worse: boolean }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx="124" cy="172" rx="36" ry="21" fill={def.url('ubume-livid')} />
      <path d={CHEEK} fill={def.url('ubume-pit')} stroke="#A88E80" strokeWidth={2.4} strokeLinejoin="round" />
      <clipPath id={def.id('ubume-cheek')}><path d={CHEEK} /></clipPath>
      <g clipPath={def.url('ubume-cheek')}>
        <path d="M98 186C108 180 122 178 136 172L140 180L100 194Z" fill="#7E2C36" />
        <Teeth from={[98, 175]} to={[143, 157]} count={8} tall={8} up seed={3} />
        <Teeth from={[100, 187]} to={[143, 168]} count={8} tall={6.4} up={false} seed={31} />
        <path d="M112 169C113 174 111 178 113 184M126 163C125 168 128 172 126 179M138 158C137 163 140 166 138 172" fill="none" stroke={FLESH.muscle} strokeWidth={2.2} strokeLinecap="round" />
        <path d="M112.6 169C113.6 174 111.8 178 113.4 184M126.6 163C125.8 168 128.6 172 126.8 179" fill="none" stroke={FLESH.fibre} strokeWidth={0.7} strokeLinecap="round" />
      </g>
      <path d={CHEEK} fill="none" stroke={FLESH.muscle} strokeWidth={1.4} strokeLinejoin="round" />
      {/* Gordura só no lábio de baixo do corte, onde a pele virou para fora. */}
      <path d="M137 175C130 177.4 127 182 120 183.4C113 188 106 188.4 100 186" fill="none" stroke={FLESH.fat} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="4 1.4 2.4 1" />
      <Run d="M108 187C108 194 112 199 110 208C109 215 112 220 111 228" w={3} dur={2.8} />
      <Run d="M126 181C128 189 125 194 128 203C130 210 127 216 129 224" w={2.4} dur={3.6} delay={1.2} />
      {worse && <Run d="M142 172C144 181 141 188 144 198C146 208 142 214 144 222" w={2.8} dur={2.4} delay={0.5} />}
    </g>
  )
}

/** O sangue que desce do couro aberto (ScalpWound) por baixo do cabelo e cruza o olho. */
function ScalpBlood() {
  return (
    <g>
      <path d="M124 70C120 84 124 96 116 108C112 118 117 128 114 140C113 150 118 158 117 170L130 172C132 158 128 148 134 138C138 124 134 114 141 104C146 92 142 82 148 72Z" fill={BLOOD.wet} opacity={0.34} />
      <Run d="M126 66C122 82 127 96 119 110C115 124 121 138 118 152C116 162 120 170 118 178" w={4} dur={3.2} />
      <Run d="M134 66C131 80 136 94 129 108C127 122 133 134 129 146C127 158 131 166 129 174" w={5.4} dur={2.7} delay={0.9} />
      <Run d="M143 70C141 86 146 98 140 112C138 124 142 132 139 142" w={3} dur={3.7} delay={1.7} />
      <path d="M130 74C127 88 131 100 124 112C120 124 126 136 122 150" fill="none" stroke={BLOOD.deep} strokeWidth={3} opacity={0.7} />
      <path d="M140 76C138 90 141 98 136 110" fill="none" stroke={BLOOD.gleam} strokeWidth={1.1} strokeLinecap="round" opacity={0.6} />
    </g>
  )
}
/**
 * O pedaço de couro arrancado na linha do cabelo, por cima dele e no espaço da cabeça: aberto para a testa, com o osso rachado no
 * fundo, a carne em volta e os fios partidos da borda.
 */
const TORN = 'M121 66C119 60 113 57 114 50C116 46 113 41 118 37C123 38 125 33 131 34C134 29 140 32 143 36C148 35 150 41 154 45C152 50 158 54 157 60C161 65 158 71 161 77C155 76 153 82 148 78C144 80 141 73 136 75C132 70 126 72 121 66Z'
const SKULL = 'M124 64C124 58 119 56 120 50C122 47 120 43 124 41C128 42 131 38 135 39C139 37 142 41 146 43C147 48 152 50 151 56C154 61 152 66 154 71C149 71 147 74 143 71C139 71 137 67 132 68C129 66 127 66 124 64Z'
export function ScalpWound() {
  const def = useDef()
  return (
    <g transform={FACE_FIT} strokeLinecap="round" strokeLinejoin="round">
      <path d={TORN} fill={def.url('ubume-meat')} stroke="#22040A" strokeWidth={3} />
      <path d={SKULL} fill={def.url('ubume-bone')} stroke="#5A1014" strokeWidth={1.6} />
      <path d="M128 41L131 49L127 54L136 57L139 66M136 57L145 54L151 57M131 49L138 46" fill="none" stroke={BONE.edge} strokeWidth={1.1} />
      <path d="M131 49L127 54L136 57Z" fill={FLESH.pit} />
      <path d="M133 41C137 40 141 43 144 45" fill="none" stroke="#FFFBEC" strokeWidth={1.4} opacity={0.6} />
      <path d="M116 38C119 43 118 46 121 50M126 30C127 35 129 37 130 42M140 28C141 33 140 37 142 41M152 38C150 42 151 46 149 49M160 52C156 54 155 57 152 58M110 50C114 52 116 55 120 56" fill="none" stroke="#13161D" strokeWidth={1.6} />
      <path d="M122 66C122 71 120 74 121 80M133 72C134 78 131 82 133 88M145 77C146 82 143 86 145 92" fill="none" stroke={BLOOD.wet} strokeWidth={2.6} />
    </g>
  )
}

/*
 * Metade de cá sem pele (≤25%): o crânio, a órbita, o malar, os dentes e a mandíbula, com o temporal, o masseter e as tiras do
 * bucinador. A borda da pele desce ao lado do nariz, e o resto do rosto continua o dela.
 */
const EDGE: Pt[] = [[110, 36], [115, 48], [107, 60], [112, 74], [103, 86], [106, 98], [97, 110], [100, 124], [94, 136], [99, 148], [93, 158], [97, 168], [92, 178], [97, 188], [93, 199]]
const HALF = `${trace(EDGE)}C100 200 116 194 127 187C140 178 150 166 152 160C158 150 163 138 162 126C163 112 162 98 158 84C154 66 150 54 144 48C134 38 122 34 110 36Z`
const ORBIT = blob([120, 127], 21, 18, 7, 0.12)
function Flayed({ eyeOut, jaw }: { eyeOut: boolean; jaw: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d={HALF} fill={def.url('ubume-meat')} />
      {/* Frontal e parietal. */}
      <path d="M112 42C124 38 138 44 146 54C153 64 156 78 155 92C150 100 146 106 142 110C134 104 118 103 104 110C106 102 104 96 108 88C112 80 108 72 113 62C116 54 112 48 112 42Z" fill={def.url('ubume-bone')} stroke={BONE.edge} strokeWidth={1} />
      <path d="M130 44C128 52 133 58 129 66C127 74 133 78 131 86M129 66L120 70M131 78L141 82L139 90" fill="none" stroke={BONE.edge} strokeWidth={1} strokeLinejoin="round" opacity={0.85} />
      <path d="M116 52C124 46 134 50 141 58" fill="none" stroke="#FFFBEC" strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />
      <path d="M114 66C118 72 112 82 116 92L108 100C109 88 112 78 114 66Z" fill={BLOOD.wet} opacity={0.6} />
      {/* Temporal: o leque que entra por trás do malar. */}
      <path d="M155 74C160 88 163 106 162 124L148 136C146 124 148 108 146 100C152 94 155 84 155 74Z" fill={def.url('ubume-meat')} />
      <Fibres from={[[153, 76], [162, 118]]} to={[[146, 132], [152, 138]]} count={16} seed={21} width={1.1} bow={2} />
      {/* Malar e maxilar. */}
      <path d="M98 146C106 150 116 148 126 149C138 148 150 140 161 129L160 139C150 150 140 156 128 158C124 164 126 168 124 172L97 176C99 166 94 158 98 146Z" fill={def.url('ubume-bone')} stroke={BONE.edge} strokeWidth={1} />
      <path d="M104 152C114 154 126 153 136 149" fill="none" stroke="#FFFBEC" strokeWidth={1.8} strokeLinecap="round" opacity={0.6} />
      <circle cx="107" cy="160" r="1.8" fill={FLESH.pit} />
      {/* Órbita: o osso em volta, o fundo e os restos da pálpebra. */}
      <path d={ORBIT} fill={BONE.shade} stroke={BONE.edge} strokeWidth={1.4} />
      <path d={blob([120, 128], 18, 15.4, 19, 0.14)} fill={def.url('ubume-pit')} />
      <path d="M104 120C108 126 106 132 110 138M136 118C133 124 136 131 131 138M112 113C115 117 121 116 125 113" fill="none" stroke={FLESH.muscle} strokeWidth={2.6} strokeLinecap="round" />
      {!eyeOut && (
        <g>
          {/* Sem pálpebra, o olho fica escancarado. */}
          <circle cx="119" cy="127" r="13" fill="#EFE6DC" stroke={FLESH.muscle} strokeWidth={1.4} />
          <path d="M107 122Q111 125 113 124M131 121Q127 123 126 126M108 133Q112 130 114 131M129 135Q126 132 124 132M119 139Q118 135 119 133" fill="none" stroke="#B8323A" strokeWidth={0.9} />
          <circle cx="115" cy="127" r="5.8" fill="#9AACB4" stroke="#39464E" strokeWidth={1} />
          <circle cx="115" cy="127" r="1.9" fill="#0C1216" />
          <circle cx="112.6" cy="124" r="1.6" fill="#FFFFFF" />
        </g>
      )}
      <g>
        {jaw && !STILL && <animateTransform attributeName="transform" type="rotate" values="0 150 156;5 150 156;1.5 150 156;4 150 156;0 150 156" dur="3.4s" repeatCount="indefinite" />}
        <g transform={jaw ? 'rotate(9 150 156)' : undefined}>
          <path d="M96 176L130 170L128 188L98 194Z" fill={def.url('ubume-pit')} />
          {jaw && <path d="M98 186C106 180 118 178 128 176C131 180 126 184 118 187C110 190 102 192 98 190Z" fill="#8E3A44" stroke="#4A141C" strokeWidth={0.8} />}
          <path d="M93 193C104 194 118 188 130 178C138 172 142 162 144 150L157 146C156 158 152 168 143 178C132 190 112 201 95 202Z" fill={def.url('ubume-bone')} stroke={BONE.edge} strokeWidth={1} />
          <path d="M98 198C112 197 126 189 137 178" fill="none" stroke="#FFFBEC" strokeWidth={1.6} strokeLinecap="round" opacity={0.5} />
          <Teeth from={[94, 193]} to={[130, 178]} count={7} tall={7} up={false} seed={61} />
          <Run d="M104 200C103 208 107 214 105 224" w={3} dur={2.2} />
          <Run d="M122 193C124 202 121 210 124 222" w={2.6} dur={2.9} delay={0.8} />
        </g>
      </g>
      <Teeth from={[95, 173]} to={[128, 167]} count={7} tall={8.4} up seed={51} />
      {/* Masseter: do malar ao ângulo da mandíbula, com um feixe solto. */}
      <Fibres from={[[134, 154], [156, 142]]} to={[[133, 178], [152, 164]]} count={18} seed={71} width={1.2} bow={2.4} />
      <path d="M130 156C126 164 132 170 127 180C126 186 129 190 127 195" fill="none" stroke={FLESH.muscle} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M104 172C106 178 103 184 105 190M116 170C114 177 118 181 116 187" fill="none" stroke={FLESH.fibre} strokeWidth={1.5} strokeLinecap="round" />
      {/* A pele acaba aqui: a borda grossa virada para fora, a gordura por baixo dela e a sombra que ela deita. */}
      <path d={trace(EDGE)} fill="none" stroke={FLESH.pit} strokeWidth={5} strokeLinecap="round" opacity={0.5} transform="translate(3 1)" />
      <path d={trace(EDGE)} fill="none" stroke={FLESH.fat} strokeWidth={1.7} strokeLinecap="round" strokeDasharray="4 19 7 26 3 14" opacity={0.85} transform="translate(1.9 .4)" />
      <path d={trace(EDGE)} fill="none" stroke="#A88E80" strokeWidth={1.7} strokeLinecap="round" />
      <path d={trace(EDGE)} fill="none" stroke={BLOOD.wet} strokeWidth={0.9} strokeLinecap="round" transform="translate(-1.2 0)" />
      <Run d="M99 148C95 156 97 164 90 170C86 176 88 184 84 190" w={2.2} dur={3} delay={0.4} />
      <Run d="M107 60C99 70 101 80 94 90C89 98 91 104 86 112" w={2} dur={4} delay={1.4} />
      {eyeOut && <HangingEye />}
    </g>
  )
}

/** O olho caído, pendurado pelo nervo óptico, balançando sobre o malar. */
function HangingEye() {
  return (
    <g>
      {!STILL && <animateTransform attributeName="transform" type="rotate" values="-7 120 134;6 120 134;-4 120 134;7 120 134;-7 120 134" dur="4.3s" repeatCount="indefinite" />}
      <path d="M118 132C122 142 114 150 119 160C121 164 120 166 121 169" fill="none" stroke="#5A0E16" strokeWidth={4.4} strokeLinecap="round" />
      <path d="M118 132C122 142 114 150 119 160C121 164 120 166 121 169" fill="none" stroke="#D88A84" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M121 134C126 144 120 154 125 166" fill="none" stroke={BLOOD.wet} strokeWidth={1.4} strokeLinecap="round" />
      <circle cx="121" cy="180" r="12.4" fill="#EFE6DC" stroke="#6A1A20" strokeWidth={1.4} />
      <path d="M121 168Q118 173 113 174M121 168Q124 173 130 173M121 168Q121 174 119 178M110 184Q114 183 115 186" fill="none" stroke="#B8323A" strokeWidth={0.9} />
      <circle cx="117" cy="184" r="5.6" fill="#9AACB4" stroke="#39464E" strokeWidth={1} />
      <circle cx="116.4" cy="184.6" r="2.4" fill="#0C1216" />
      <circle cx="114" cy="180.4" r="1.7" fill="#FFFFFF" />
      <path d="M121 192.6C121 197 122 200 121 205" stroke={BLOOD.wet} strokeWidth={2} strokeLinecap="round" />
    </g>
  )
}

/** Tudo que se abre no rosto até o degrau n, por cima da expressão e por baixo do cabelo. */
export function FaceWounds({ n }: { n: number }) {
  const def = useDef()
  const flayed = n >= FLAYED_AT
  return (
    <g transform={FACE_FIT}>
      <ellipse cx="118" cy="140" rx="25" ry="15" fill={def.url('ubume-livid')} />
      <ellipse cx="66" cy="141" rx="15" ry="12" fill={def.url('ubume-livid')} />
      <path d="M70 66C76 76 73 86 79 96M76 80C82 83 85 90 84 98M64 158C70 164 69 172 75 178M70 166C75 166 79 170 80 175M58 112C62 118 61 124 64 130" fill="none" stroke={VEIN} strokeWidth={1.1} strokeLinecap="round" opacity={0.42} />
      {!flayed && <path d="M146 70C141 82 146 92 140 104M143 88C149 95 148 104 152 112M150 140C143 146 144 156 137 162" fill="none" stroke={VEIN} strokeWidth={1.2} strokeLinecap="round" opacity={0.42} />}
      {/* O branco dos olhos tomado de sangue. */}
      <path d="M103 138Q118 146 133 137Q118 141 103 138ZM58 138Q67 145 77 138Q67 141 58 138Z" fill={BLOOD.wet} />
      {TEARS.slice(flayed ? 2 : 0).map(([d, w, delay]) => <Run key={d} d={d} w={w} delay={delay} dur={4.4} />)}
      <path d="M78 181C84 178 94 178 101 181C98 188 82 188 78 181Z" fill={BLOOD.deep} opacity={0.85} />
      {DROOL.map(([d, w, delay]) => <Run key={d} d={d} w={w} delay={delay} dur={2.6} />)}
      <path d="M80 186C78 192 82 198 88 201C94 203 100 199 101 192C102 188 98 184 92 185C88 183 83 183 80 186Z" fill={BLOOD.wet} opacity={0.5} />
      {n >= SCALP_AT && !flayed && <ScalpBlood />}
      {n >= CHEEK_AT && !flayed && <Cheek worse={n >= SCALP_AT - 1} />}
      {flayed && <Flayed eyeOut={n >= EYE_AT} jaw={n >= JAW_AT} />}
    </g>
  )
}
