import type { ReactNode } from 'react'
import { noise, num, STILL, useDef, type Pt } from '../../battle/art'
import { Fibres, Gut, Run, Shaft } from './flesh'
import { LOOP_AT, TRAIL_AT } from './guts'
import { BLOOD, BONE, FLESH } from './look'
import { rip, trace } from './shapes'

/*
 * Feridas do tronco e do braço. O corte do ventre é o do mi-futatsu ("ficar em dois corpos"): para a morta de parto não virar
 * ubume, abriam-lhe o ventre antes do enterro e costuravam de volta. Aqui, a cada golpe, a costura cede mais.
 */
const OPEN_AT = LOOP_AT[0]
export const RIBS_AT = 6
export const THROAT_AT = 8
const SPINE_AT = 11

// Centro da barriga: o umbigo fica em (365, 184), as costelas acabam em 172 e o osso do quadril, em 206.
const WOUND: Pt = [363, 190]
/** Costura ainda fechada, que desce do estômago ao baixo-ventre contornando o umbigo, com a pele roxa em volta. */
const SEAM = 'M363 174.4C361.8 178 362 180.6 360.8 183.6C360.4 187 362.4 189 362.6 192C362 196 363.4 200 362.8 204.6'
const STITCHES = [176.6, 180.4, 184.2, 188, 191.8, 195.6, 199.4, 203].map((y, i) => `M${num(357.4 + noise(i))} ${num(y + noise(i + 9))}L${num(366 + noise(i + 3))} ${num(y - 0.8 + 1.8 * noise(i + 5))}`).join('')
function Seam() {
  const def = useDef()
  return (
    <g>
      <ellipse cx="363" cy="192" rx="24" ry="24" fill={def.url('ubume-soak')} />
      <path d={rip([363, 191], 15, 16.4, 5, 0.2, 34)} fill="#3E060B" />
      <path d={rip([363, 191], 12.6, 14.6, 15, 0.14, 34)} fill="#B9ABA6" />
      <ellipse cx="362" cy="190" rx="10" ry="15" fill={def.url('ubume-livid')} />
      <ellipse cx="363" cy="194" rx="9" ry="13" fill={def.url('ubume-soak')} opacity={0.7} />
      <path d="M368 181.8C367.4 183.2 367.6 184.8 368.4 185.8C369.4 184.8 369.6 183.2 369.2 181.8C368.8 181.4 368.4 181.4 368 181.8Z" fill="#4A2A34" />
      <path d="M366.8 187Q368.6 188 370.4 187" fill="none" stroke="#F0E6DE" strokeWidth={0.5} opacity={0.6} />
      <g fill="none" strokeLinecap="round">
        <path d={SEAM} stroke={FLESH.muscle} strokeWidth={2.6} />
        <path d={SEAM} stroke={FLESH.pit} strokeWidth={1.1} />
        <path d={STITCHES} stroke="#2A2018" strokeWidth={1} />
        <path d={STITCHES} stroke="#A8987A" strokeWidth={0.4} />
      </g>
      <Run d="M362.4 192C361 200 364 208 362 217C361 224 363 230 362 237" w={1.6} dur={1.9} />
      <Run d="M361 183C359 190 360 198 358 206C357 212 358.6 217 357.6 223" w={1.1} dur={2.7} delay={0.8} />
    </g>
  )
}

/** Alças apertadas dentro da cavidade, de trás para a frente. */
const COILS_AT: Pt = [363, 217]
const COILS = [
  'M349 211C355 205 363 208 369 205C376 203 380 209 375 213', 'M377 216C371 212 365 217 358 214C351 212 347 219 352 223',
  'M351 226C357 220 364 225 370 221C377 218 380 225 376 229', 'M354 232C360 227 366 232 373 230',
]
const CAVITY = rip([0, 0], 19, 20, 27, 0.2)
const PIT = rip([1.4, -0.4], 14.6, 15.4, 127, 0.24)

/*
 * Coluna lombar no fundo da cavidade, na linha média do tronco (362, a do esterno). Na escala dela uma vértebra tem 8 de largura
 * e 4 de altura; a fileira some atrás da parede em cima e das alças embaixo.
 */
const VERTEBRAE = [172.6, 178.4, 184.2, 190, 195.8, 201.6]
const PROCESSES = VERTEBRAE.map((y) => `M358.6 ${num(y + 1.8)}L355 ${num(y + 1.2)}M365.4 ${num(y + 1.8)}L369 ${num(y + 1.2)}`).join('')
function Spine({ place }: { place: string }) {
  const def = useDef()
  return (
    <g clipPath={def.url('ubume-pit-clip')} fill="none" strokeLinecap="round">
      <clipPath id={def.id('ubume-pit-clip')}><path d={PIT} transform={place} /></clipPath>
      {/* Os psoas, que descem dos dois lados e se afastam para o quadril. */}
      <path d="M357.6 170C354 180 351 192 348 208H358.4V170ZM366.4 170C370 180 373 192 376 208H365.6V170Z" fill="#5E1218" stroke={FLESH.pit} strokeWidth={0.6} />
      <Fibres from={[[355.6, 172], [358, 172]]} to={[[349, 207], [357, 207]]} count={8} seed={61} />
      <Fibres from={[[366, 172], [368.4, 172]]} to={[[367, 207], [375, 207]]} count={8} seed={71} />
      <path d={PROCESSES} stroke={BONE.edge} strokeWidth={1.9} />
      <path d={PROCESSES} stroke={BONE.shade} strokeWidth={1.2} />
      {/* Os discos: a faixa de trás, que só aparece entre uma vértebra e outra. */}
      <path d="M358.8 170H365.2V208H358.8Z" fill="#8C5A58" stroke={BONE.edge} strokeWidth={0.5} />
      {VERTEBRAE.map((y) => (
        <g key={y} transform={`translate(362 ${y})`}>
          <path d="M-4 0Q0 -0.7 4 0Q4.3 0.6 3.2 2Q4.3 3.4 4 4Q0 4.7 -4 4Q-4.3 3.4 -3.2 2Q-4.3 0.6 -4 0Z" fill={def.url('ubume-bone')} stroke={BONE.edge} strokeWidth={0.5} />
          <path d="M-3 3.5Q0 4 3 3.5" stroke={BONE.shade} strokeWidth={0.7} />
        </g>
      ))}
      {/* A sombra da parede de cima e o sangue que molha o osso. */}
      <ellipse cx="363" cy="172" rx="19" ry="11" fill={def.url('ubume-clot')} />
      <path d="M360.4 172C359.8 180 361 188 360 196C359.8 200 360.4 204 360 207M364.4 176C365 182 363.8 187 364.6 192" stroke={BLOOD.wet} strokeWidth={0.8} opacity={0.85} />
    </g>
  )
}

/** Ventre aberto: a mortalha rasgada em volta, a parede do ventre em corte, a cavidade e o que ainda está nela. */
function Open({ n, children }: { n: number; children: ReactNode }) {
  const def = useDef()
  const size = [0.62, 0.74, 0.84, 0.92, 0.98, 1.02, 1.07, 1.12, 1.18][Math.min(8, n - OPEN_AT)]
  const place = `translate(${WOUND[0]} ${WOUND[1]}) scale(${size} ${num(size * 0.94)})`
  return (
    <g>
      {/* O rasgo não passa da silhueta dela nem do cordão, enquanto ele aguenta. */}
      <g clipPath={def.url('ubume-trunk')}><g clipPath={n < RIBS_AT ? def.url('ubume-below-cord') : undefined}><g transform={place}>
        <ellipse rx="33" ry="34" fill={def.url('ubume-soak')} />
        <path d={rip([0, 0], 25, 26, 81, 0.3, 34)} fill="#3E060B" />
        <path d={rip([0, 0], 22.6, 23.4, 83, 0.24, 34)} fill="#7A0C14" />
        <path d={CAVITY} fill={def.url('ubume-meat')} stroke="#A88E80" strokeWidth={1.3} strokeLinejoin="round" />
        {/* Gordura só no lado de cá, onde a parede virou. */}
        <path d="M-16.6 -9C-18.4 -3 -17.6 4 -14.6 9.6C-12 14 -8 16.6 -3 17.4" fill="none" stroke="#B98444" strokeWidth={1.9} strokeLinecap="round" strokeDasharray="3 1.6 5 2 1.6 2.4" />
        <path d={PIT} fill={def.url('ubume-pit')} />
      </g></g></g>
      <g transform={place}>
        <Fibres from={[[11, -14], [18, -2]]} to={[[8.6, -8], [12.6, 2]]} count={9} seed={6} width={0.5} />
        <Fibres from={[[-10, -15], [4, -19]]} to={[[-7, -10], [3, -13]]} count={9} seed={16} width={0.5} />
        <Fibres from={[[17, 4], [8, 17]]} to={[[12, 3], [5, 12]]} count={9} seed={26} width={0.5} />
      </g>
      {n >= SPINE_AT && <Spine place={place} />}
      {/* O que pende nasce lá dentro, atrás das alças apertadas, e passa por cima da borda de baixo. */}
      {children}
      <ellipse cx="364" cy="207" rx="17" ry="5" fill={def.url('ubume-clot')} />
      <g transform={place}>
        <g transform={`translate(${-COILS_AT[0]} ${-COILS_AT[1]})`}>
          {/* Fígado escuro no alto e o epíploo, a renda de gordura sobre as alças. */}
          {n < SPINE_AT && <path d="M351 205C357 200 368 199 376 204C378 210 372 214 364 212C357 213 351 211 351 205Z" fill="#4A1418" stroke="#22060A" strokeWidth={0.6} />}
          {n < SPINE_AT && <path d="M354 204.6C360 202 366 201.8 371 203.6" fill="none" stroke="#B8606A" strokeWidth={0.8} strokeLinecap="round" />}
          {COILS.slice(n >= SPINE_AT ? 2 : 0).map((d, i) => <Gut key={d} d={d} w={5.4 - i * 0.2} />)}
          <path d="M352 219Q356 224 361 220Q365 225 370 221Q374 226 378 222M356 228Q361 232 366 228Q370 233 374 229" fill="none" stroke={FLESH.fat} strokeWidth={1.3} strokeLinecap="round" strokeDasharray="1.2 1.6" />
        </g>
      </g>
      {/* A linha de cânhamo arrebentada, ainda presa num lado. */}
      <g fill="none" stroke="#A8987A" strokeWidth={0.55} strokeLinecap="round">
        <path d="M350 178q-4 3 -3 8M352 202q-5 1 -6 6M378 181q4 2 3 7" />
      </g>
    </g>
  )
}

/** Ventre e o que pende dele, no grupo da saia. */
export function Belly({ n }: { n: number }) {
  return (
    <g>
      {n < OPEN_AT ? <Seam /> : (
        <Open n={n}>
          {LOOP_AT.map((at, i) => n >= at && (
            <g key={at}>
              <Gut id={`gut.${i}`} w={[6, 6.4, 5.4, 6.2][i]} />
              <path data-r={`gut.${i}.drip`} fill="none" stroke={BLOOD.wet} strokeWidth={1.1} strokeLinecap="round" />
            </g>
          ))}
          {n >= TRAIL_AT && <Gut id="gut.trail" w={5.8} />}
        </Open>
      )}
      {n >= OPEN_AT && (
        <g>
          <Run d="M352 204C349 218 354 232 350 248C347 262 352 278 350 292" w={2.4} dur={1.8} />
          <Run d="M373 206C377 220 372 236 377 252C380 266 375 280 378 292" w={2.8} dur={1.5} delay={0.4} />
          <Run d="M362 208C359 224 365 240 361 258C359 272 364 284 362 294" w={3.4} dur={1.3} delay={0.9} />
        </g>
      )}
      {n >= RIBS_AT && (
        <g>
          <Run d="M339.6 187C338.6 194 341.6 201 339.6 210C338.4 219 341 228 339 238" w={1.5} dur={2.1} />
          <Run d="M343.6 187C344.4 192 342 198 343.4 206" w={1} dur={1.7} delay={0.6} />
        </g>
      )}
    </g>
  )
}

/*
 * Caixa torácica do lado de cá, medida no corpo dela: a fúrcula em (362, 124), o umbigo em (365, 184). O esterno desce pelo meio
 * do peito até 149 e acaba no apêndice xifoide, em 153. Cada costela desce da lateral até a junta e dali a cartilagem, mais
 * clara, sobe: a da 4ª à 7ª até o esterno; a da 8ª à 10ª só até a cartilagem de cima, e é isso que desenha o arco costal.
 */
type Rib = { bone: [Pt, Pt, Pt]; joint: Pt; end: Pt }
const RIBS: Rib[] = [
  { bone: [[326, 139], [336, 144.6], [346, 149.4]], joint: [347, 149.8], end: [360, 139.6] },
  { bone: [[326, 145.6], [335.6, 151.4], [345, 156.4]], joint: [346, 156.8], end: [360, 144] },
  { bone: [[327, 152.2], [335.4, 158], [343.6, 162.8]], joint: [344.6, 163.2], end: [360.4, 147.4] },
  { bone: [[328, 158.6], [335, 164.2], [341.8, 168.6]], joint: [342.8, 169], end: [361, 150] },
  { bone: [[329, 164.8], [334.6, 169.8], [339.8, 173.6]], joint: [340.6, 174], end: [350.6, 162.4] },
  { bone: [[330.4, 170.8], [334.8, 175], [338.4, 178]], joint: [339, 178.4], end: [346, 169] },
  { bone: [[332, 176.4], [335, 179.4], [337.6, 181.4]], joint: [338.2, 181.8], end: [342.6, 174.4] },
]
const STERNUM = 'M358.6 130C358.8 134 358.4 138 359 142C359.2 145 359.6 147.6 360.6 149.4C361 151 361.4 152.6 362.2 153.8C363.2 152.6 363.8 151 364.2 149.4C365.2 147.6 365.4 145 365.6 142C366 138 365.6 134 365.8 130Z'
/** Pele aberta: do esterno à lateral e, embaixo, rente ao arco costal. */
const FLANK = 'M329.6 143.4C333 141 336.4 143.6 340 141C344 142.4 347 138.6 351.4 140C355.4 137.4 359 140 363 137.6C365.4 139.6 368.4 138.4 368.6 142C367 145 369.6 148 367.6 151.4C368 155 364 156 362.6 158.8C359 159.6 359.2 163.4 356 164.6C354.6 168.4 351 168.6 350.4 172.6C346.8 173.8 347.4 178.4 344 179.6C343 183 339.8 182.6 338 185C335.4 182 334.4 178 333.4 172.6C331.6 163 330 153 329.6 143.4Z'
/** A mortalha rasgada em volta: um pouco maior que a pele, com pontas soltas viradas para fora. */
const SHREDS = 'M328 140.6C332 138.4 335.6 141 339.4 138.2C343.6 139.8 346.6 135.4 351 137C355 134.2 359.4 137 363.4 134.2C366.6 136.8 370.4 134.4 371.6 139.4L376.4 139L371.4 144.4C370.4 147 372.4 149.6 370.8 153C371 157.4 366.8 158.6 365.2 161.4L366.8 166.4L360.6 164.4C359.6 168 357 169.4 354.2 171.2C354 175.4 350.6 176.4 349.2 178.8L350.4 184.4L345.8 182.2C344.4 185 341 185.4 338.6 187.2C336.6 187 335 186 334.2 184C330.6 171 328.4 156 328 140.6Z'
export function Flank({ n }: { n: number }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx="350" cy="160" rx="29" ry="31" fill={def.url('ubume-soak')} />
      <path d={SHREDS} fill="#3E060B" stroke="#8E1A20" strokeWidth={0.7} strokeLinejoin="round" />
      <path d={FLANK} fill={def.url('ubume-pit')} stroke="#A88E80" strokeWidth={1.1} strokeLinejoin="round" />
      <clipPath id={def.id('ubume-flank')}><path d={FLANK} /></clipPath>
      <g clipPath={def.url('ubume-flank')}>
        {/* O pulmão, a cúpula do diafragma embaixo dele e a borda do fígado sob o arco costal. */}
        <path d="M328 138H358C360 148 358 158 350 163C343 165 336 170 332 176Z" fill={def.url('ubume-lung')} />
        <path d="M331 175C337 166 346 163 354 161C360 158 364 156 370 154V190H331Z" fill="#4A1218" />
        <path d="M332 175C338 167 346 164 354 162" fill="none" stroke="#B8606A" strokeWidth={0.7} opacity={0.7} />
        {/* Intercostais, rasgados aqui e ali: por eles se vê o pulmão. */}
        {RIBS.slice(0, -1).map(({ bone }, i) => (
          <Fibres key={i} from={[bone[0], bone[2]]} to={[[RIBS[i + 1].bone[0][0] + 3, RIBS[i + 1].bone[0][1] + 1], RIBS[i + 1].bone[2]]} count={(n >= SPINE_AT ? [6, 0, 5, 7, 5, 4] : [14, 8, 13, 11, 9, 7])[i]} seed={i * 30 + 3} width={0.55} bow={0.6} />
        ))}
        {RIBS.slice(0, 4).map((r, i) => <Cartilage key={i} {...r} />)}
        <path d={STERNUM} fill={def.url('ubume-bone')} stroke={BONE.edge} strokeWidth={0.8} strokeLinejoin="round" />
        <path d="M359.4 141.8Q362.2 142.8 365 141.8M360.2 146Q362.2 146.8 364.4 146M360.8 149.6Q362.4 150.4 364 149.6" fill="none" stroke={BONE.edge} strokeWidth={0.5} opacity={0.7} />
        <path d="M360.4 131V147" stroke={BONE.light} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
        {/* De baixo para cima: a cartilagem de cada uma encosta na de cima. */}
        {RIBS.slice(4).map((r, i) => <Cartilage key={i} {...r} />)}
        {RIBS.map(({ bone }, i) => {
          // A sexta está partida, com a ponta quebrada para fora.
          const d = i === 2 ? 'M327 152.2C329.6 154 331.6 155.4 334 156.6M337.4 157.6C339.4 159.6 341.4 161.4 343.6 162.8' : trace(bone)
          return (
            <g key={i} fill="none" strokeLinecap="round">
              <path d={d} stroke={BONE.edge} strokeWidth={3} />
              <path d={d} stroke={BONE.shade} strokeWidth={2.4} />
              <path d={d} stroke={BONE.skin} strokeWidth={1.6} transform="translate(0 -0.35)" />
              <path d={d} stroke={BONE.light} strokeWidth={0.55} transform="translate(0 -0.8)" />
            </g>
          )
        })}
        <path d="M333.4 155L337.8 153.6L335.6 157.4Z" fill={BONE.light} stroke={BONE.edge} strokeWidth={0.4} />
        <path d="M340 141C341 146 339 151 340.6 156M352 139C351 144 353 150 351.4 156M362 153.4C361.4 157 363 160 361.8 163" fill="none" stroke={BLOOD.wet} strokeWidth={0.8} strokeLinecap="round" />
        <path d={FLANK} fill="none" stroke="#120204" strokeWidth={2.8} opacity={0.5} />
      </g>
      <path d="M361.6 159.6C359.6 160.4 359 162.6 357 164M350.8 172.8L348.4 176" fill="none" stroke={FLESH.fat} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  )
}
/** Cartilagem costal: da junta com o osso até o esterno (ou até a cartilagem de cima), em curva aberta para baixo. */
function Cartilage({ joint, end }: Rib) {
  const d = `M${joint}Q${joint[0] + (end[0] - joint[0]) * 0.42} ${joint[1] + 0.6} ${end}`
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#3A2A2C" strokeWidth={2.7} />
      <path d={d} stroke="#B4AEA8" strokeWidth={2} />
      <path d={d} stroke="#E6E4DC" strokeWidth={0.7} transform="translate(-0.2 -0.5)" />
    </g>
  )
}

/** Garganta aberta: a traqueia em anéis entre os dois tendões, com o ar que ainda borbulha o sangue. */
export function Throat() {
  const def = useDef()
  return (
    <g>
      <path d="M353.2 113C356.6 110.6 363.6 110 369.2 111.4C370.6 113.6 368.6 117.4 365.6 119.4C360.6 121.6 356.2 120.4 353.6 117.6Z" fill={def.url('ubume-pit')} stroke={FLESH.rim} strokeWidth={0.9} />
      <path d="M359 111.2C358.6 114.6 359 118 360 120.6L364.6 120.4C365.4 117 365.4 114 364.6 110.8Z" fill="#C89A94" />
      <path d="M358.9 112.8Q361.6 114 364.9 112.6M358.9 115Q361.8 116.2 365.2 114.8M359.2 117.2Q362 118.4 365.1 117M359.6 119.4Q362.2 120.4 364.8 119.2" fill="none" stroke="#7A3A3C" strokeWidth={0.6} />
      <path d="M356 112C356.2 115 356.8 118 357.6 120.2M367.6 111.6C367.6 114.6 367 117.4 366 119.6" fill="none" stroke={FLESH.muscle} strokeWidth={1.5} strokeLinecap="round" />
      {!STILL && [0, 1].map((k) => (
        <circle key={k} cx={360.6 + k * 2.6} cy={112} r="0.8" fill={BLOOD.gleam} fillOpacity={0.4} stroke={BLOOD.wet} strokeWidth={0.4}>
          <animate attributeName="r" values="0.2;1.5;0.1" keyTimes="0;0.9;1" dur={`${1.3 + k * 0.4}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <Run d="M356.6 119.4C357.2 126 355.2 132 357.6 140C359 146 357.6 152 359 158" w={0.9} dur={1.7} />
      <Run d="M363.2 121C364 128 362.4 136 364.2 144C365.2 154 363.2 164 364.6 176" w={1.3} dur={1.4} delay={0.5} />
    </g>
  )
}

/** Antebraço de lá em carne viva, ao longo do eixo x (cotovelo em -19, pulso em 19): os dois ossos entre os feixes. */
export function Forearm({ bare }: { bare: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d="M-15 -4.6C-8 -5.8 0 -5 8 -3.9C12 -3.4 16 -3 19 -2.7L19 2.7C14 3 8 3.8 0 4.8C-7 5.6 -12 5 -16 3.4C-14 0.8 -16.6 -1.8 -15 -4.6Z" fill={def.url('ubume-meat')} stroke={FLESH.dark} strokeWidth={0.5} />
      <Shaft a={[-12, -1.7]} b={[18, -1.3]} w={2} />
      <Shaft a={[-10, 1.9]} b={[18, 1.5]} w={1.7} />
      {!bare && <Fibres from={[[-15, -4], [-15, 3.4]]} to={[[4, -3.6], [2, 3.6]]} count={13} seed={41} width={0.6} bow={0.8} />}
      <Fibres from={[[-15, -4.2], [-15, -2]]} to={[[17, -2.6], [17, -1.4]]} count={5} seed={52} width={0.5} bow={0.5} />
      <Fibres from={[[-14, 2.4], [-14, 4]]} to={[[17, 1.4], [17, 2.6]]} count={5} seed={57} width={0.5} bow={0.5} />
      {/* A pele arrancada, enrolada junto do cotovelo como um punho de luva. */}
      <path d="M-17 -5.4C-14 -6.8 -12.6 -5 -13.4 -2.6C-11.8 -0.4 -13.4 1.6 -12.6 3.6C-13.6 6 -16.4 6 -18 4.6Z" fill="#B9B4A8" stroke={FLESH.dark} strokeWidth={0.6} />
      <path d="M-13.4 -4.6C-12.4 -2 -12.6 1.6 -13 4.4" fill="none" stroke={FLESH.fat} strokeWidth={1.1} strokeLinecap="round" strokeDasharray="1.6 0.7" />
    </g>
  )
}

/*
 * O que caiu da boca, da garganta e das feridas no pano: manchas sem borda, que o algodão molhado espalha, e salpicos miúdos,
 * mais juntos perto da gola e do ventre.
 */
const SPOTS = Array.from({ length: 70 }, (_, i): [number, number, number] => {
  const low = i % 3 === 0
  return [359 + (noise(i * 3.7) - 0.5) * (low ? 60 : 46), low ? 186 - 40 * noise(i * 6.1 + 4) ** 2 : 124 + 50 * noise(i * 6.1 + 4) ** 1.8, 0.2 + 0.6 * noise(i * 2.3 + 8) ** 3]
})
// [x, y, largura, altura, degrau]
const SOAKS: [number, number, number, number, number][] = [[360, 128, 15, 22, 1], [371, 146, 14, 25, 4], [350, 140, 15, 20, 7], [381, 160, 13, 24, 9], [342, 150, 13, 30, 10]]
export function Spatter({ n }: { n: number }) {
  const def = useDef()
  return (
    <g>
      {SOAKS.filter(([, , , , at]) => n >= at).map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('ubume-soak')} opacity={0.9} />)}
      <g fill={BLOOD.deep}>
        {SPOTS.slice(0, 16 + n * 5).map(([x, y, r]) => (
          <path key={x} d={`M0 ${num(-r * 3.4)}Q${num(r * 1.1)} ${num(-r * 0.4)} ${num(r * 0.9)} ${num(r * 0.6)}Q0 ${num(r * 2)} ${num(-r * 0.9)} ${num(r * 0.6)}Q${num(-r * 1.1)} ${num(-r * 0.4)} 0 ${num(-r * 3.4)}Z`} transform={`translate(${num(x)} ${num(y)}) rotate(${num((361 - x) * 1.3)})`} />
        ))}
      </g>
    </g>
  )
}
