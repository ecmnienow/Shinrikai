import { blob, glide, noise, num, useDef } from '../../battle/art'
import { H, MOON, W, type Garden } from './layout'

/*
 * Céu do jardim. A noite é vista por cima dos pavilhões: na prática só aparece em x < 436 (à direita fica o beiral do
 * Seiryōden) e acima das montanhas (y < ~190), com a Tamamo no meio (x 240..500). Por isso o que tem contraste fica à
 * esquerda, em volta da lua (116, 46, desenhada pela Tamamo), e o miolo atrás dela fica em meio-tom.
 *
 * Nuvem de contorno é um bando de bolotas (blob): primeiro a mesma silhueta deslocada para cima e para a esquerda com a
 * cor do forro de prata (degradê radial centrado na lua, que acende a borda mais perto dela), depois o corpo por cima,
 * mais claro no alto e com a barriga escura. Névoa, halo e véus são elipses de degradê radial, sem filtro de desfoque.
 *
 * Derrotada (s 4), o palácio some e o céu inteiro aparece: o dia encoberto de Nasu, com faixas de estrato, a claridade
 * do sol escondido à direita e o vapor baixo do vulcão.
 */

// Luz da lua por faixa de dano (glide): o halo, a claridade larga, a coroa e o forro das nuvens.
const MOON_HALO = [0.65, 0.45, 0.18, 0.05, 0]
const MOON_WASH = [0.55, 0.45, 0.25, 0.12, 0]
// O anel (tsuki-gasa) fica mais nítido logo antes das nuvens chegarem: anuncia o tempo virando.
const MOON_RING = [0.3, 0.55, 0.22, 0.06, 0]
const LINING = [0.75, 0.7, 0.6, 0.42, 0]
const STAR_FIELD = [0.9, 0.75, 0.4, 0.15, 0]

// Estrelas fracas pintadas (as que piscam são da Tamamo): fora do brilho da lua, raleando para o horizonte e mais
// apagadas atrás da figura.
const FIELD = Array.from({ length: 140 }, (_, k): [number, number, number] => [noise(k + 700) * 436, noise(k + 900) * 150, k])
  .filter(([x, y, k]) => Math.hypot(x - MOON[0], y - MOON[1]) > 62 && noise(k + 1100) > y / 190)
const stars = (bright: boolean, inner: boolean) => FIELD
  .filter(([x, , k]) => (k % 6 === 0) === bright && (x > 232) === inner)
  .map(([x, y]) => `M${num(x)} ${num(y)}h.01`).join('')
// As mais brilhantes ganham uma cruz de difração mínima.
const GLINTS: [number, number][] = [[18, 22], [212, 14], [62, 128], [228, 104]]

// Cirros finos no alto, penteados pelo vento de oeste, com o lado da lua aceso.
const CIRRUS = [
  'M182 22C204 15 232 16 258 13C280 11 300 8 322 4',
  'M196 31C222 25 248 27 276 23C296 20 314 19 334 14',
  'M214 41C236 36 262 38 288 34C302 32 318 31 334 27',
  'M4 16C18 11 36 12 52 8C62 6 72 4 82 1',
  'M232 52C250 49 268 50 286 47',
  'M300 40C318 36 340 37 362 30C380 25 398 24 418 17',
]
// Fiapos caídos dos cirros (virga de gelo), em gancho.
const HOOKS = ['M258 13c3 2 4 6 3 10', 'M276 23c3 2 4 5 3 9', 'M288 34c2 2 3 5 2 8', 'M52 8c3 2 4 5 3 8', 'M362 30c3 2 4 6 3 9']

// Céu de escamas (uroko-gumo) de outono, abaixo e à direita da lua: células pequenas em fileiras que encolhem ao longe.
const SCALES = Array.from({ length: 5 }, (_, row) => Array.from({ length: 9 - row }, (_, n): [number, number, number, number, number] => {
  const y = 84 + row * 7
  const rx = 6.4 - row * 0.8
  return [158 + row * 6 + n * (rx * 2.6) + noise(row * 11 + n + 1300) * 5, y + noise(row * 11 + n + 1400) * 3, rx * (0.7 + noise(row * 11 + n + 1450) * 0.5), rx * 0.4, row * 11 + n + 1500]
})).flat()

type Puff = [number, number, number, number, number]
const puffs = (list: Puff[]) => list.map(([x, y, rx, ry, k]) => blob([x, y], rx, ry, k, 0.22)).join('')

// Altocúmulos distantes, rentes às montanhas, de noite clara: borda de cima acesa, base apagada na névoa.
const FAR: Puff[] = [
  [18, 136, 20, 7, 1600], [44, 131, 24, 9, 1612], [74, 135, 20, 7, 1624], [98, 139, 16, 5, 1636],
  [138, 128, 18, 6, 1648], [160, 124, 22, 8, 1660], [186, 129, 18, 6, 1672],
  [258, 140, 30, 6, 1684], [300, 137, 34, 7, 1696], [344, 142, 26, 5, 1708], [392, 136, 30, 6, 1720],
]
// Os dois bancos que chegam com o ritual (s ≥ 2): o grosso a oeste da lua e a língua por cima dela.
const COVER_WEST: Puff[] = [
  [40, 64, 22, 13, 1800], [62, 56, 20, 14, 1812], [88, 58, 18, 12, 1824], [108, 52, 22, 13, 1836],
  [132, 60, 20, 12, 1848], [150, 70, 16, 10, 1860], [30, 76, 20, 9, 1872], [70, 76, 34, 10, 1884], [122, 78, 34, 9, 1896],
]
const COVER_TONGUE: Puff[] = [
  [154, 30, 12, 8, 1900], [170, 24, 14, 9, 1912], [190, 27, 13, 8, 1924], [208, 31, 14, 7, 1936], [180, 36, 30, 6, 1948],
]
// Na última faixa o banco engrossa e engole a lua: só o forro de prata em volta denuncia onde ela está.
const COVER_DEEP: Puff[] = [
  [8, 40, 26, 18, 2000], [36, 30, 28, 20, 2012], [70, 26, 26, 20, 2024], [104, 24, 30, 22, 2036], [138, 30, 26, 18, 2048],
  [166, 42, 24, 16, 2060], [190, 52, 22, 12, 2072], [22, 66, 30, 16, 2084], [62, 70, 34, 18, 2096], [104, 72, 32, 17, 2108],
  [146, 70, 30, 14, 2120], [96, 92, 70, 10, 2132], [40, 94, 50, 9, 2144],
]
// Rasgos no banco grosso por onde ainda escapa um fio de luar.
const RIFTS = ['M88 46C102 42 118 44 132 40', 'M58 58C72 55 84 57 96 54', 'M120 58C134 56 148 58 160 55']

// Gansos selvagens (karigane) cruzando a lua em V, rumo ao sul, com o vento: o símbolo do outono (tsuki ni kari).
const GOOSE = 'M-5.2 -2.4C-3.4 -2.6 -1.6 -1.4 -0.4 -0.2L1.6 -0.6L3.4 -0.4L1.6 0.4C0.6 0.8 -0.6 0.8 -1.4 0.4C-2.4 0.2 -3.8 -0.8 -5.2 -2.4Z'
const GOOSE_FAR_WING = 'M-0.6 -0.2C-1.4 -2 -2.2 -3.6 -3.6 -4.6C-2 -4.2 -0.6 -2.8 0.4 -0.6Z'
const FLOCK: [number, number, number, number][] = [
  [146, 58, 1, 0], [156, 52, 0.95, 1], [166, 47, 0.9, 2], [176, 43, 0.85, 3], [186, 40, 0.8, 4],
  [154, 66, 0.95, 5], [164, 72, 0.9, 6], [173, 77, 0.85, 7],
  [204, 36, 0.7, 8], [212, 34, 0.65, 9],
]

// Névoa sobre a cumeeira das montanhas (perspectiva aérea): o pé do céu clareia em malva onde a lua bate.
const HAZE: [number, number, number, number, number][] = [
  [70, 166, 130, 18, 0.55], [220, 160, 150, 14, 0.38], [380, 156, 120, 12, 0.3], [560, 150, 160, 14, 0.4],
  [150, 182, 170, 12, 0.45], [330, 176, 160, 10, 0.3], [20, 150, 70, 10, 0.4],
]

// Nasu, dia encoberto: faixas de estrato (x, y, rx, ry, claro?) em perspectiva, mais finas e juntas para o horizonte.
const STRATUS: [number, number, number, number, boolean][] = [
  [120, 18, 220, 22, false], [470, 10, 260, 26, false], [300, 46, 280, 16, true], [80, 60, 160, 12, false],
  [600, 54, 150, 14, true], [240, 80, 260, 10, false], [520, 86, 200, 9, false], [120, 100, 180, 8, true],
  [390, 108, 220, 7, true], [640, 112, 120, 6, false], [200, 124, 240, 6, false], [470, 132, 200, 5, true],
]
// Rasgo claro do sol escondido acima do Chausu-dake e a franja iluminada das nuvens em volta.
const SUN_BREAK: [number, number] = [548, 62]
const SUN_EDGES = ['M480 74C506 66 532 70 556 66C578 62 600 66 620 60', 'M500 52C520 46 544 50 568 46C584 44 598 46 612 42']

/** Céu de outono sobre o palácio: a noite de lua com o halo, os cirros e as escamas, os gansos, as nuvens que a cobrem
 * a partir de 50% e a névoa rente às montanhas; derrotada, o dia encoberto de Nasu. */
export function Sky({ g }: { g: Garden }) {
  const def = useDef()
  const { s, f, exposed } = g
  const nasu = s === 4
  const lining = glide(LINING, f)
  return (
    <g>
      <defs>
        <linearGradient id={def.id('garden-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={nasu ? '#3A383E' : '#0F1129'} />
          <stop offset=".22" stopColor={nasu ? '#4E4B50' : '#181A38'} />
          <stop offset=".45" stopColor={nasu ? '#6A6560' : '#28284A'} />
          <stop offset=".62" stopColor={nasu ? '#7C7468' : '#3A3558'} />
          <stop offset=".8" stopColor={nasu ? '#8C8070' : '#544468'} />
          <stop offset="1" stopColor={nasu ? '#9A8C7A' : '#6A5674'} />
        </linearGradient>
        {/* O zênite a leste, longe da lua, mais fundo. */}
        <radialGradient id={def.id('garden-zenith')} gradientUnits="userSpaceOnUse" cx="520" cy="-40" r="380">
          <stop offset="0" stopColor="#05061A" stopOpacity={0.7} />
          <stop offset=".6" stopColor="#05061A" stopOpacity={0.25} />
          <stop offset="1" stopColor="#05061A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('garden-dusk')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A6A8C" stopOpacity={0} />
          <stop offset=".55" stopColor="#8A6A8C" stopOpacity={0.28} />
          <stop offset=".85" stopColor="#B48A8E" stopOpacity={0.22} />
          <stop offset="1" stopColor="#B48A8E" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('garden-moonwash')} gradientUnits="userSpaceOnUse" cx={MOON[0]} cy={MOON[1]} r="250">
          <stop offset="0" stopColor="#9C98C8" stopOpacity={0.5} />
          <stop offset=".35" stopColor="#6E6AA0" stopOpacity={0.22} />
          <stop offset="1" stopColor="#6E6AA0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('garden-halo')}>
          <stop offset="0" stopColor="#FFFDF4" stopOpacity={0.9} />
          <stop offset=".25" stopColor="#F6E7C0" stopOpacity={0.45} />
          <stop offset="1" stopColor="#F6E7C0" stopOpacity={0} />
        </radialGradient>
        {/* Anel de gelo em volta da lua: vermelho por dentro, azulado por fora, com o miolo mais escuro. */}
        <radialGradient id={def.id('garden-ring')}>
          <stop offset="0" stopColor="#1A1A38" stopOpacity={0} />
          <stop offset=".6" stopColor="#1A1A38" stopOpacity={0.12} />
          <stop offset=".7" stopColor="#E8B898" stopOpacity={0.2} />
          <stop offset=".76" stopColor="#F4ECD8" stopOpacity={0.24} />
          <stop offset=".83" stopColor="#A8B4E8" stopOpacity={0.14} />
          <stop offset="1" stopColor="#A8B4E8" stopOpacity={0} />
        </radialGradient>
        {/* Forro de prata: a borda das nuvens acende mais perto da lua. */}
        <radialGradient id={def.id('garden-lining')} gradientUnits="userSpaceOnUse" cx={MOON[0]} cy={MOON[1]} r="190">
          <stop offset="0" stopColor="#FFF8E6" />
          <stop offset=".25" stopColor="#E6E0F0" />
          <stop offset=".6" stopColor="#8C88B4" />
          <stop offset="1" stopColor="#4A4870" />
        </radialGradient>
        <linearGradient id={def.id('garden-cloud')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A4668" />
          <stop offset=".45" stopColor="#2C2A44" />
          <stop offset="1" stopColor="#17162A" />
        </linearGradient>
        <linearGradient id={def.id('garden-cloud-far')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E5880" />
          <stop offset=".6" stopColor="#3E3A5C" />
          <stop offset="1" stopColor="#4E4468" stopOpacity={0.2} />
        </linearGradient>
        <radialGradient id={def.id('garden-haze')}>
          <stop offset="0" stopColor="#A493B4" stopOpacity={0.6} />
          <stop offset=".6" stopColor="#8E7EA4" stopOpacity={0.2} />
          <stop offset="1" stopColor="#8E7EA4" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nasu-stratus-light')}>
          <stop offset="0" stopColor="#C8C0B2" stopOpacity={0.55} />
          <stop offset=".6" stopColor="#B2AA9C" stopOpacity={0.22} />
          <stop offset="1" stopColor="#B2AA9C" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nasu-stratus-dark')}>
          <stop offset="0" stopColor="#2E2C32" stopOpacity={0.55} />
          <stop offset=".6" stopColor="#2E2C32" stopOpacity={0.2} />
          <stop offset="1" stopColor="#2E2C32" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nasu-sun')} gradientUnits="userSpaceOnUse" cx={SUN_BREAK[0]} cy={SUN_BREAK[1]} r="200">
          <stop offset="0" stopColor="#FFF4DC" stopOpacity={0.75} />
          <stop offset=".18" stopColor="#E8DCC0" stopOpacity={0.4} />
          <stop offset=".5" stopColor="#C8BCA4" stopOpacity={0.12} />
          <stop offset="1" stopColor="#C8BCA4" stopOpacity={0} />
        </radialGradient>
      </defs>

      <rect width={W} height={H} fill={def.url('garden-sky')} />
      {nasu ? (
        <g>
          {/* Nasu: teto de estrato cinza, o sol só uma claridade atrás do véu, a faixa pálida rente ao horizonte. */}
          <rect width={W} height="200" fill={def.url('nasu-sun')} />
          {STRATUS.map(([x, y, rx, ry, light]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry={ry} fill={def.url(light ? 'nasu-stratus-light' : 'nasu-stratus-dark')} />
          ))}
          <path d={SUN_EDGES.join('')} fill="none" stroke="#F4EAD2" strokeWidth={1.4} strokeLinecap="round" opacity={0.35} />
          <ellipse cx={SUN_BREAK[0]} cy={SUN_BREAK[1]} rx="26" ry="9" fill="#FFF6E2" opacity={0.3} />
          <rect y="150" width={W} height="70" fill={def.url('garden-dusk')} opacity={0.6} />
          {HAZE.map(([x, y, rx, ry, o]) => <ellipse key={x} cx={x} cy={y + 30} rx={rx} ry={ry * 1.4} fill={def.url('nasu-stratus-light')} opacity={o + 0.2} />)}
        </g>
      ) : (
        <g>
          <rect width={W} height={H} fill={def.url('garden-zenith')} />
          <rect y="96" width={W} height="110" fill={def.url('garden-dusk')} />
          <circle cx={MOON[0]} cy={MOON[1]} r="250" fill={def.url('garden-moonwash')} opacity={glide(MOON_WASH, f)} />

          <g opacity={glide(STAR_FIELD, f)}>
            <path d={stars(false, false)} stroke="#C8C8E8" strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />
            <path d={stars(true, false)} stroke="#EEEAFA" strokeWidth={1.2} strokeLinecap="round" opacity={0.75} />
            <path d={stars(false, true)} stroke="#B8B8D8" strokeWidth={0.6} strokeLinecap="round" opacity={0.3} />
            <path d={stars(true, true)} stroke="#DCD8F0" strokeWidth={1} strokeLinecap="round" opacity={0.4} />
            <path d={GLINTS.map(([x, y]) => `M${x - 2.2} ${y}h4.4M${x} ${y - 2.2}v4.4`).join('')} stroke="#EEEAFA" strokeWidth={0.4} opacity={0.6} />
          </g>

          <circle cx={MOON[0]} cy={MOON[1]} r="104" fill={def.url('garden-ring')} opacity={glide(MOON_RING, f)} />
          <circle cx={MOON[0]} cy={MOON[1]} r="64" fill={def.url('garden-halo')} opacity={glide(MOON_HALO, f)} />

          {/* Cirros: o pincel largo e apagado, o fio aceso por cima e os ganchos de gelo caindo. */}
          <g fill="none" strokeLinecap="round" opacity={s < 2 ? 1 : 0.5}>
            <path d={CIRRUS.join('')} stroke="#7A76A8" strokeWidth={4.2} opacity={0.12} />
            <path d={CIRRUS.join('')} stroke="#C8C2E4" strokeWidth={0.6} opacity={0.16} transform="translate(-0.4 -0.6)" />
            <path d={HOOKS.join('')} stroke="#A8A2CC" strokeWidth={0.5} opacity={0.18} />
          </g>

          {/* Escamas: cada célula com a borda da lua acesa e o miolo em meio-tom; somem quando o tempo fecha. */}
          {s < 2 && (
            <g>
              <path d={puffs(SCALES)} fill="#A8A2CC" opacity={0.1} transform="translate(-0.6 -0.7)" />
              <path d={puffs(SCALES)} fill="#36335A" opacity={0.24} />
            </g>
          )}

          {/* Altocúmulos baixos, em fila sobre as montanhas. */}
          <g opacity={s < 2 ? 0.9 : 0.6}>
            <path d={puffs(FAR)} fill={def.url('garden-lining')} opacity={lining * 0.6} transform="translate(-1 -1.4)" />
            <path d={puffs(FAR)} fill={def.url('garden-cloud-far')} />
          </g>

          {/* Karigane cruzando o halo: o corpo com o pescoço esticado e a asa do outro lado erguida, alternando. */}
          {s < 2 && (
            <g fill="#141228">
              {FLOCK.map(([x, y, k, n]) => (
                <g key={n} transform={`translate(${x} ${y}) scale(${k})`}>
                  <path d={GOOSE} />
                  <path d={GOOSE_FAR_WING} transform={n % 2 ? 'scale(1 -0.6)' : undefined} />
                </g>
              ))}
            </g>
          )}

          {exposed && (
            <g className="garden-clouds">
              {/* Os bancos do ritual: forro de prata deslocado para a lua, o corpo e, em cima, os rasgos acesos. */}
              <path d={puffs(COVER_WEST) + puffs(COVER_TONGUE)} fill={def.url('garden-lining')} opacity={lining} transform="translate(-1.6 -2.2)" />
              <path d={puffs(COVER_WEST) + puffs(COVER_TONGUE)} fill={def.url('garden-cloud')} opacity={0.94} />
              {s === 3 && (
                <g>
                  <path d={puffs(COVER_DEEP)} fill={def.url('garden-lining')} opacity={lining} transform="translate(-1.2 -2)" />
                  <path d={puffs(COVER_DEEP)} fill={def.url('garden-cloud')} opacity={0.92} />
                  <path d={RIFTS.join('')} fill="none" stroke="#C8C0E0" strokeWidth={1.6} strokeLinecap="round" opacity={0.16} />
                  <ellipse cx={MOON[0]} cy={MOON[1]} rx="36" ry="18" fill={def.url('garden-halo')} opacity={0.18} />
                </g>
              )}
            </g>
          )}

          {/* Névoa sobre a cumeeira: o pé do céu clareando, mais forte do lado da lua. */}
          {HAZE.map(([x, y, rx, ry, o]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('garden-haze')} opacity={o} />)}
        </g>
      )}
    </g>
  )
}
