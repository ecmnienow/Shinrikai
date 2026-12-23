import { useDef } from '../../battle/art'

/*
 * As raposas do cortejo, de pé e de perfil para a direita, desenhadas em 100 unidades de altura com os pés em (0, 0).
 * Toda a luz delas vem da lanterna à frente: pelo e tecido são degradês que acendem para a direita (focinho, peito,
 * manga); o luar é só o fio frio nas orelhas, no ombro e no lombo da cauda.
 */
export type Dress = 'hakama' | 'haori' | 'kamishimo' | 'tomesode' | 'happi'
export type Cloth = 'black' | 'navy' | 'brown' | 'plum' | 'moss'
export type Load = 'box' | 'parasol' | 'cane' | undefined

const HEAD = 'M-9 -73C-12 -81 -8 -89 0 -91C6 -92 11 -89 14 -85C19 -83 25 -80 29 -77C30 -75 29 -73 27 -72C21 -70 15 -69 10 -65C4 -61 -7 -63 -9 -73Z'
const CHEEK = 'M29 -76C23 -74 17 -75 13 -78C9 -74 4 -70 1 -64C8 -63 13 -67 20 -70C25 -71.4 29 -72.6 29 -76Z'
const FAR_EAR = 'M-6 -86C-9 -93 -10 -99 -9 -105C-4 -101 -1 -96 1 -90Z'
const NEAR_EAR = 'M0 -89C0 -96 2 -103 5 -108C9 -102 11 -95 10 -87Z'
const TAIL = 'M-13 -24C-28 -20 -43 -30 -45 -46C-46 -56 -41 -63 -35 -66C-36 -57 -31 -49 -24 -44C-20 -41 -16 -39 -12 -39Z'
const TAIL_TIP = 'M-45 -46C-46 -56 -41 -63 -35 -66C-36 -60 -34 -54 -31 -50C-34 -51 -37 -48 -39 -49C-41 -47 -43 -47 -45 -46Z'

const ROBE = 'M-9 -66C-15 -62 -16 -50 -15 -39L-18 -3H13L11 -39C13 -52 12 -62 7 -66C2 -68 -4 -68 -9 -66Z'
const HAKAMA = 'M-15 -42H11L18 -3C6 -1 -12 -1 -23 -3Z'
const PLEATS = 'M-10 -40L-14 -3M-4 -40L-5 -2M2 -40L4 -2M7 -40L12 -3'
const HAORI = 'M-9 -66C-17 -62 -20 -46 -21 -22L-3 -20L1 -58L5 -20L14 -22C15 -46 13 -61 7 -66C2 -68 -4 -68 -9 -66Z'
const WINGS = 'M-19 -65L-2 -69L14 -65L10 -41H-12Z'
const HAPPI = 'M-9 -66C-15 -62 -16 -44 -16 -29H12C13 -46 12 -61 7 -66C2 -68 -4 -68 -9 -66Z'
const LEGS = 'M-12 -31L-21 -12L-17 -3H-10L-12 -12L-1 -29ZM-1 -30L6 -14L5 -3H13L13 -15L11 -30Z'
const SLEEVE = 'M-5 -62C4 -61 11 -55 20 -53L20 -47C15 -44 13 -37 11 -30L-2 -32C-7 -44 -9 -55 -5 -62Z'
const LONG_SLEEVE = 'M-5 -62C4 -61 11 -55 20 -53L20 -47C16 -42 16 -28 13 -16L0 -18C-4 -36 -9 -54 -5 -62Z'
const FEET = 'M-15 -3H-4L-3 0H-16ZM1 -3H12L16 0H1Z'
const COLLAR = 'M-1 -67L8 -56L6 -52L-5 -65Z'

/** Raposa que carrega no ombro e na mão; sem lanterna (os carregadores do kago) o braço sobe para o varal. */
export function Fox({ dress, cloth, load, bearer }: { dress: Dress; cloth: Cloth; load?: Load; bearer?: boolean }) {
  const def = useDef()
  const fabric = def.url(`inari-procession-${cloth}`)
  const fur = def.url('inari-procession-fur')
  return (
    <g>
      {load === 'box' && (
        <g>
          <path d="M-46 -76L14 -60" stroke="#120D12" strokeWidth={2.4} strokeLinecap="round" />
          <path d="M-46 -88H-22V-70H-46Z" fill={def.url('inari-procession-lacquer')} />
          <path d="M-46 -82H-22M-34 -88V-70" stroke="#B98A48" strokeWidth={1.2} />
        </g>
      )}
      <path d={TAIL} fill={fur} />
      <path d={TAIL_TIP} fill="#C9C4D2" />
      <path d="M-24 -44C-31 -49 -36 -57 -35 -66" fill="none" stroke="#B9C9F6" strokeWidth={1.4} opacity={0.7} />
      {dress === 'happi' ? <path d={LEGS} fill={def.url('inari-procession-navy')} /> : <path d={ROBE} fill={fabric} />}
      <path d={FEET} fill="#D8CDBC" />
      {dress === 'happi' && <path d={HAPPI} fill={fabric} />}
      {(dress === 'hakama' || dress === 'kamishimo') && (
        <g>
          <path d={HAKAMA} fill={def.url('inari-procession-stripe')} />
          <path d={PLEATS} fill="none" stroke="#0A0A14" strokeWidth={1.2} />
        </g>
      )}
      {dress === 'haori' && (
        <g>
          <path d={HAORI} fill={fabric} />
          <path d="M1 -58L-3 -20M1 -58L5 -20" stroke="#0A0A14" strokeWidth={1.2} />
          <path d="M-1 -43H4" stroke="#F0E2C8" strokeWidth={1.8} />
        </g>
      )}
      {dress === 'kamishimo' && <path d={WINGS} fill={fabric} stroke="#0A0A14" strokeWidth={0.8} />}
      {dress === 'tomesode' && (
        <g>
          {/* Obi com o nó atrás e o desenho dourado que só existe na barra. */}
          <path d="M-15.5 -47H12V-34H-15Z" fill="#B0803E" />
          <path d="M-15 -50C-23 -51 -26 -42 -22 -35L-14 -36Z" fill="#8A5F34" />
          <path d="M-14 -7q4 -5 8 -1M-3 -6q4 -6 8 -1M7 -9q3 -3 5 0" fill="none" stroke="#E0B45C" strokeWidth={1.6} />
          <path d="M-18 -3H13" stroke="#A8342A" strokeWidth={2} />
        </g>
      )}
      {dress === 'happi' && <path d="M-16 -44H12" stroke="#E8DCC8" strokeWidth={3} />}
      <path d={COLLAR} fill="#EDE2D0" />
      {bearer
        ? <path d="M-4 -60C2 -52 10 -50 17 -56L12 -66L6 -64L8 -58L0 -64Z" fill={fabric} />
        : <path d={dress === 'tomesode' ? LONG_SLEEVE : SLEEVE} fill={fabric} stroke="#0A0A14" strokeWidth={0.8} />}
      <path d={bearer ? 'M10 -68a3.4 3.4 0 1 0 6 1Z' : 'M18 -53a3.6 3.6 0 1 1 2 6Z'} fill="#E9B878" />
      {dress !== 'happi' && <path d="M-6 -57a2 2 0 1 0 0.1 0ZM5 -47a1.8 1.8 0 1 0 0.1 0Z" fill="#EFE6D6" />}

      <path d={FAR_EAR} fill="#5A3826" />
      <path d={HEAD} fill={fur} />
      <path d={NEAR_EAR} fill={fur} />
      <path d="M3 -91C3 -96 4 -101 5.4 -104C8 -99 8.6 -94 8 -89Z" fill="#3A1F18" />
      <path d={CHEEK} fill={def.url('inari-procession-muzzle')} />
      <path d="M27 -78.4a1.9 1.9 0 1 1 1 3.6Z" fill="#140C0E" />
      <path d="M12 -82L17.4 -80.4" stroke="#140C0E" strokeWidth={1.7} strokeLinecap="round" />
      <path d="M22 -72.6L15 -71.6" stroke="#6A4030" strokeWidth={0.8} />
      {dress === 'happi' && <path d="M-8 -84C0 -86 8 -86 14 -84" fill="none" stroke="#EDE6DA" strokeWidth={2.8} />}
      <path d="M-9 -105C-10 -98 -8 -92 -6 -87M5 -108C2 -103 0 -96 0 -90M-11 -80C-11 -75 -10 -71 -8 -67C-13 -65 -16 -60 -17 -52" fill="none" stroke="#B9C9F6" strokeWidth={1.2} strokeLinecap="round" opacity={0.75} />

      {load === 'cane' && <path d="M-22 -48L-26 0" stroke="#4A3426" strokeWidth={2.2} strokeLinecap="round" />}
      {load === 'parasol' && (
        <g>
          {/* Nodate-gasa: o guarda-sol vermelho do cortejo, inclinado sobre a noiva. */}
          <path d="M14 -34L58 -142" stroke="#1A1014" strokeWidth={2.4} strokeLinecap="round" />
          <path d="M16 -140C28 -160 48 -166 66 -160C86 -154 98 -142 102 -124C74 -136 44 -142 16 -140Z" fill={def.url('inari-procession-parasol')} />
          <path d="M66 -160L34 -141M66 -160L56 -138M66 -160L78 -132" stroke="#7A1A16" strokeWidth={1.2} />
          <path d="M16 -140C44 -142 74 -136 102 -124L101 -119C74 -130 44 -136 17 -135Z" fill="#6E1814" />
          <path d="M40 -160C48 -164 58 -163.4 66 -160C84 -154.6 96 -144 101 -128" fill="none" stroke="#C9B4DC" strokeWidth={1.3} opacity={0.7} />
        </g>
      )}
      {!bearer && <path d="M13 -34L33 -80Q35 -83 35 -79" fill="none" stroke="#1A1014" strokeWidth={2} strokeLinecap="round" />}
    </g>
  )
}

/** O kago da noiva: cabine de laca com a esteira erguida, a noiva de wataboshi dentro, entre os dois carregadores. */
export function Kago() {
  const def = useDef()
  return (
    <g>
      <g transform="translate(-60 0)"><Fox dress="happi" cloth="moss" bearer /></g>
      <path d="M-33 -56H33V-12H-33Z" fill={def.url('inari-procession-cabin')} />
      <path d="M-26 -10C-27 -24 -18 -32 -2 -32C12 -32 20 -24 23 -10Z" fill={def.url('inari-procession-bride')} />
      <path d="M-2 -31L6 -18L14 -30M4 -10L6 -18" fill="none" stroke="#C8402A" strokeWidth={1.6} />
      <path d="M4 -42C11 -43 18 -40 22 -36C19 -33 12 -31 5 -32Z" fill="#FFE9C6" />
      <path d="M21 -37.4a1.3 1.3 0 1 1 0.6 2.6Z" fill="#241014" />
      <path d="M10 -39l4 1" stroke="#241014" strokeWidth={1.2} strokeLinecap="round" />
      <path d="M-17 -29C-22 -43 -14 -53 -2 -53C8 -53 14 -47 13 -41C9 -42 6 -40 5 -36C4 -32 2 -29 -1 -28C-7 -26 -13 -26 -17 -29Z" fill={def.url('inari-procession-bride')} />
      <path d="M13 -41C9 -42 6 -40 5 -36C4 -32 2 -29 -1 -28" fill="none" stroke="#D8573E" strokeWidth={1.2} />
      {/* Esteira enrolada, esteios, saia de laca com o filete dourado e o telhado de duas águas. */}
      <path d="M-33 -55H33" stroke="#B9914E" strokeWidth={4.4} />
      <path d="M-34 -56V-10M34 -56V-10" stroke="#160E14" strokeWidth={3.6} />
      <path d="M-38 -16H38V-6H-38Z" fill={def.url('inari-procession-lacquer')} />
      <path d="M-38 -14.6H38M-6 -11a5 3 0 1 0 12 0a5 3 0 1 0 -12 0" fill="none" stroke="#D3A254" strokeWidth={1.1} />
      <path d="M-46 -56C-30 -58 -14 -68 0 -72C14 -68 30 -58 46 -56L42 -52H-42Z" fill={def.url('inari-procession-lacquer')} />
      <path d="M-44 -57C-30 -59 -14 -68 0 -72C14 -68 30 -59 44 -57" fill="none" stroke="#B9C9F6" strokeWidth={1.2} opacity={0.7} />
      <path d="M-42 -52V-42M42 -52V-42" stroke="#C8402A" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-82 -66Q0 -76 82 -66" fill="none" stroke="#2A1A16" strokeWidth={4} strokeLinecap="round" />
      <path d="M-82 -67.4Q0 -77.4 82 -67.4" fill="none" stroke="#8E7A78" strokeWidth={0.9} />
      <g transform="translate(60 0)"><Fox dress="happi" cloth="moss" bearer /></g>
    </g>
  )
}

const CLOTHS: Record<Cloth, [string, string]> = {
  black: ['#0D0C16', '#5E3A2C'], navy: ['#121A38', '#6A4A44'], brown: ['#241A1C', '#9A6236'], plum: ['#26142E', '#96504A'], moss: ['#16242C', '#7A6638'],
}

/** Degradês das raposas: da sombra das costas ao lado da lanterna. */
export function ProcessionDefs() {
  const def = useDef()
  const across = (id: string, from: string, mid: string, to: string) => (
    <linearGradient id={def.id(`inari-procession-${id}`)}>
      <stop offset="0" stopColor={from} />
      <stop offset=".5" stopColor={mid} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  )
  return (
    <defs>
      {Object.entries(CLOTHS).map(([id, [dark, lit]]) => <linearGradient key={id} id={def.id(`inari-procession-${id}`)}><stop offset=".35" stopColor={dark} /><stop offset="1" stopColor={lit} /></linearGradient>)}
      {across('fur', '#4A2E2A', '#A65E30', '#FFC06C')}
      {across('muzzle', '#D9C0A4', '#FFE4B8', '#FFF6DC')}
      {across('stripe', '#1B1D30', '#3A3646', '#A8805C')}
      {across('lacquer', '#0E0810', '#2C1216', '#8A3A22')}
      {across('parasol', '#7E1E1C', '#C8402A', '#E8683C')}
      {across('cabin', '#4A2614', '#B9702E', '#FFC670')}
      {across('bride', '#C9C2D2', '#F6EEE6', '#FFF8E6')}
      <radialGradient id={def.id('inari-procession-glow')}>
        <stop offset="0" stopColor="#FFDD96" stopOpacity={0.85} />
        <stop offset=".3" stopColor="#FFB04E" stopOpacity={0.36} />
        <stop offset="1" stopColor="#F29A3A" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('inari-procession-blaze')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#FFF3C0" />
        <stop offset=".4" stopColor="#FFB040" />
        <stop offset="1" stopColor="#E8502A" stopOpacity={0.4} />
      </linearGradient>
      <radialGradient id={def.id('inari-procession-paper')} cy=".56">
        <stop offset="0" stopColor="#FFFBE6" />
        <stop offset=".55" stopColor="#FFDD90" />
        <stop offset="1" stopColor="#EE9A40" />
      </radialGradient>
    </defs>
  )
}
