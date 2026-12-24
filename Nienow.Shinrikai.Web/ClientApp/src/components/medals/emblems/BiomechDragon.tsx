/** Crânio alongado do dragão biomecânico, ligado à nave por vértebras e mangueiras corrugadas. */

const SKULL = 'M64 15C60 5 48 3 39-2C33-5 31-12 23-17C15-29-4-39-26-41C-44-43-62-46-90-34C-74-31-64-25-55-15C-50-9-44-4-38 4C-33 11-26 15-17 17L4 18C24 20 44 24 60 25C65 23 66 19 64 15Z'
const JAW = 'M-27 11C-25 24-15 34 2 39C20 44 42 43 58 35C62 33 62 29 59 27C44 31 22 29 4 25C-6 23-12 19-16 15Z'

/** Dentes finos: [x, y da gengiva, comprimento]. */
const UPPER = [[58, 24, 10], [51, 24, 7], [45, 23.4, 9], [38, 22.6, 6.6], [32, 21.8, 8], [25, 20.8, 6], [18, 20, 7], [11, 19, 5.4]]
const LOWER = [[55, 30, 7], [48, 31, 9], [41, 31.4, 6.4], [35, 31.2, 8], [28, 30.6, 6], [21, 29.6, 7], [14, 28.4, 5]]

/** Vértebras do pescoço, da nuca ao aro: [x, y, giro, escala]. */
const SPINE = [[-38, 12, 22, 0.8], [-45, 22, 32, 0.88], [-51, 33, 24, 0.95], [-54, 45, 12, 1], [-55, 58, 4, 1.05]]

/** Mangueira corrugada: borda, corpo, gomos e o reflexo molhado. */
const Hose = ({ d, width, lit = false }: { d: string; width: number; lit?: boolean }) => (
  <g fill="none">
    <path d={d} stroke="#020504" strokeWidth={width + 2} opacity={0.9} /><path d={d} stroke={lit ? '#7ff0d8' : '#6b7f79'} strokeWidth={width} />
    <path d={d} stroke={lit ? '#1f8f80' : '#18211f'} strokeWidth={width} strokeDasharray="1.3 1.9" /><path d={d} stroke={lit ? '#f2fffb' : '#cfe4dd'} strokeWidth={width * 0.26} strokeDasharray="1.9 1.3" strokeDashoffset={-1.3} transform={`translate(${-width * 0.16} ${-width * 0.2})`} opacity={0.85} />
  </g>
)

/** Flange aparafusada onde a mangueira entra no osso. */
const Port = ({ x, y, turn }: { x: number; y: number; turn: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <path d="M-6 2.4L-5-3H5L6 2.4Q0 5-6 2.4Z" fill="#020504" opacity={0.7} transform="translate(0.8 1.4)" /><path d="M-6 2.4L-5-3H5L6 2.4Q0 4.6-6 2.4Z" fill="url(#medal-biomechDragon-bone)" stroke="#050908" strokeWidth={0.7} /><path d="M-4.6-1.8H4.6" stroke="#e9fbf5" strokeWidth={0.8} opacity={0.8} />
  </g>
)

export const BiomechDragonEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-biomechDragon-bone" gradientUnits="objectBoundingBox" x1={0.2} y1={0} x2={0.7} y2={1}>
        <stop offset={0} stopColor="#dcebe5" /><stop offset={0.3} stopColor="#8ea49d" /><stop offset={0.65} stopColor="#3d4d48" /><stop offset={1} stopColor="#0c1312" />
      </linearGradient>
      <linearGradient id="medal-biomechDragon-skull" gradientUnits="userSpaceOnUse" x1={-20} y1={-44} x2={6} y2={24}>
        <stop offset={0} stopColor="#c8dcd5" /><stop offset={0.22} stopColor="#7f958f" /><stop offset={0.55} stopColor="#35443f" /><stop offset={0.85} stopColor="#111a18" /><stop offset={1} stopColor="#3f5f58" />
      </linearGradient>
      <radialGradient id="medal-biomechDragon-cold"><stop offset={0} stopColor="#d9fff5" stopOpacity={0.95} /><stop offset={0.35} stopColor="#6fe8d0" stopOpacity={0.5} /><stop offset={1} stopColor="#2aa892" stopOpacity={0} /></radialGradient>
      <linearGradient id="medal-biomechDragon-pool" x1={0} y1={0} x2={0} y2={1}><stop offset={0} stopColor="#b6fff0" /><stop offset={0.3} stopColor="#43b8a4" /><stop offset={1} stopColor="#0b3a35" /></linearGradient>
      <linearGradient id="medal-biomechDragon-tooth" x1={0} y1={0} x2={1} y2={0}><stop offset={0} stopColor="#ffffff" /><stop offset={1} stopColor="#7d948d" /></linearGradient>
    </defs>

    {/* Nave: dois arcos em ogiva feitos de vértebras e, entre eles, os tubos de órgão. */}
    {[-26, -17, -8, 1, 10, 19, 28].map((x) => <path key={x} d={`M${x} 72V${-34 + Math.abs(x) * 0.7}`} stroke="#0b1211" strokeWidth={6.4} opacity={0.7} />)}{[-26, -17, -8, 1, 10, 19, 28].map((x) => <path key={x} d={`M${x - 1.6} 72V${-34 + Math.abs(x) * 0.7}`} stroke="#8fb0a6" strokeWidth={1.3} opacity={0.4} />)}
    <g opacity={0.72}><Hose d="M-40 74C-42 10-28-34 1-58C30-34 44 10 42 74" width={8} /></g><g opacity={0.9}><Hose d="M-60 74C-64 0-40-52 1-78C42-52 66 0 62 74" width={11} /></g>

    {/* Poça do fluido de luz fria. */}
    <circle cy={56} r={50} fill="url(#medal-biomechDragon-cold)" opacity={0.6} />
    <path d="M-72 54Q-40 47-6 51Q36 45 72 53V74H-72Z" fill="url(#medal-biomechDragon-pool)" /><path d="M-10 56Q8 53 26 56M-2 60.6Q12 58.6 34 61M30 52.4Q42 51 54 53.4" fill="none" stroke="#f0fffb" strokeWidth={1.1} strokeLinecap="round" opacity={0.8} />

    {/* Coluna do pescoço: corpo da vértebra, apófise e o disco escuro entre elas. */}
    <path d="M-34 8C-44 18-54 34-54 74" fill="none" stroke="#020504" strokeWidth={17} opacity={0.6} transform="translate(4 2)" /><path d="M-34 8C-44 18-54 34-54 74" fill="none" stroke="#0d1513" strokeWidth={11} />
    {SPINE.map(([x, y, turn, size]) => (
      <g key={y} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
        <path d="M-7-4C-13-5-18-3-23 3C-17 2-12 3-7 4Z" fill="url(#medal-biomechDragon-bone)" stroke="#050908" strokeWidth={0.7} /><path d="M7-4C11-6 14-5 17-1C13 0 10 2 7 4Z" fill="#26332f" stroke="#050908" strokeWidth={0.7} />
        <path d="M-9-5.4Q0-8.4 9-5.4Q6.4 0 9 5.4Q0 8-9 5.4Q-6.4 0-9-5.4Z" fill="url(#medal-biomechDragon-bone)" stroke="#050908" strokeWidth={0.8} /><path d="M-7-4.6Q-1-6.6 5-5.4" fill="none" stroke="#f4fffb" strokeWidth={1.1} strokeLinecap="round" opacity={0.85} /><path d="M-3-1.4Q-1.6 1-3 3.6M3-1.6Q1.6 1 3 3.4" fill="none" stroke="#0c1312" strokeWidth={0.9} opacity={0.7} />
      </g>
    ))}
    <path d={SKULL} fill="#010303" opacity={0.6} transform="translate(5 8)" /><path d={JAW} fill="#010303" opacity={0.5} transform="translate(4 8)" />
  </>
)

export const BiomechDragonOver = () => (
  <>
    {/* Mangueiras da nuca, por cima do aro, e a de fluido que desce da mandíbula. */}
    <Hose d="M-46-10C-62-4-68 5-84 3" width={7} /><Hose d="M-40-2C-54 8-62 20-81 25" width={6} />
    <Hose d="M-30-38C-32-54-24-68-34-79" width={7} /><Hose d="M-12-34C-12-54 8-62 26-82" width={6} /><Hose d="M4-29C8-46 26-50 47-71" width={5} />
    {/* Bocais parafusados no aro, um para cada mangueira. */}
    {[[-86, 3.2, 92], [-83, 26, 73], [-35.4, -81, 157], [27.4, -84, 198], [48.6, -72.6, 214]].map(([x, y, turn]) => <g key={x} transform={`translate(${x} ${y}) scale(1.25) translate(${-x} ${-y})`}><Port x={x} y={y} turn={turn} /></g>)}
    {/* A acesa mergulha na poça: cortada na linha do líquido, com o vulto submerso e os anéis em volta. */}
    <clipPath id="medal-biomechDragon-dry"><path d="M-50 15H10V51H-17Q-22.4 53.4-28 51H-50Z" /></clipPath>
    <path d="M-26.4 52H-18.8C-20 56-24 60-31 63.4C-28.4 59.6-27 56-26.4 52Z" fill="#e6fff9" opacity={0.16} />
    <g fill="none" stroke="#f0fffb"><ellipse cx={-22.4} cy={52.4} rx={8.6} ry={1.9} strokeWidth={1.1} opacity={0.85} /><ellipse cx={-22.4} cy={54.2} rx={14} ry={3.5} strokeWidth={0.8} opacity={0.5} /></g>
    <g clipPath="url(#medal-biomechDragon-dry)"><Hose d="M-14 27C-22 40-20 52-30 62" width={6} lit /></g>

    {/* Mandíbula. */}
    <path d="M-26 12L-14 16C2 22 26 26 60 25L58 29C36 32 10 30-8 24Z" fill="#050807" /><path d={JAW} fill="url(#medal-biomechDragon-bone)" stroke="#050908" strokeWidth={1} />
    <path d="M-25 18C-20 30-8 36 6 39C24 43 44 42 58 35C60 34 61 32 60.6 30C46 37 24 38 6 34C-8 31-18 26-25 18Z" fill="#050908" opacity={0.55} /><path d="M-18 25C-8 32 4 35 18 36.6M24 37.2C36 37.6 46 36 55 32.6" fill="none" stroke="#9ff5e2" strokeWidth={0.9} opacity={0.7} strokeLinecap="round" />
    {[-8, -2, 4, 10].map((x, i) => <path key={x} d={`M${x} ${25.6 + i * 1.1}Q${x - 2.4} ${30 + i} ${x + 1} ${36 + i * 0.9}`} fill="none" stroke="#0a100f" strokeWidth={1.3} opacity={0.75} />)}
    {LOWER.map(([x, y, tall]) => <path key={x} d={`M${x - 1.9} ${y}Q${x - 0.4} ${y - tall * 0.6} ${x + 1.2} ${y - tall}Q${x + 1.6} ${y - tall * 0.5} ${x + 1.9} ${y}Z`} fill="url(#medal-biomechDragon-tooth)" stroke="#050908" strokeWidth={0.4} />)}

    {/* Crânio: superfície única e molhada, clara no alto, com o fluido refletido por baixo. */}
    <path d={SKULL} fill="url(#medal-biomechDragon-skull)" stroke="#040706" strokeWidth={1.1} />
    {UPPER.map(([x, y, tall]) => <path key={x} d={`M${x - 2.1} ${y - 1.4}Q${x - 1} ${y + tall * 0.5} ${x - 0.6} ${y + tall}Q${x + 1.6} ${y + tall * 0.5} ${x + 2.1} ${y - 1}Z`} fill="url(#medal-biomechDragon-tooth)" stroke="#050908" strokeWidth={0.4} />)}
    <path d="M6 14.6C26 15.4 46 19 62.6 20C62 23.6 61 24.6 59 24.8C44 23.6 24 19.6 4 18Z" fill="#8ba29b" /><path d="M7 15C26 16 46 19.4 62 20.4" fill="none" stroke="#e6fbf4" strokeWidth={0.9} opacity={0.85} />

    {/* Crista: espinhos deitados para trás. */}
    <path d="M-30-41C-42-50-54-54-70-55C-60-50-54-46-49-41ZM-12-38C-20-46-30-50-42-52C-36-47-32-43-29-39ZM4-31C-1-39-9-43-19-46C-15-42-13-38-11-34.6Z" fill="url(#medal-biomechDragon-bone)" stroke="#050908" strokeWidth={0.7} />
    <path d="M-84-35C-64-42-44-40-27-37C-7-34 8-27 17-16" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} /><path d="M-58-36C-40-36-22-33-8-27" fill="none" stroke="#fff" strokeWidth={0.9} strokeLinecap="round" opacity={0.6} />
    <path d="M27-10C32-1 42 4 54 7" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />

    {/* Condutos fundidos ao osso, da arcada à nuca. */}
    <path d="M10-16C-4-27-24-31-46-29C-56-28-64-29-74-32" fill="none" stroke="#070c0b" strokeWidth={4} opacity={0.75} /><path d="M10-16.6C-4-27.6-24-31.6-46-29.6C-56-28.6-64-29.6-74-32.6" fill="none" stroke="#8ba39b" strokeWidth={2} /><path d="M10-16.6C-4-27.6-24-31.6-46-29.6C-56-28.6-64-29.6-74-32.6" fill="none" stroke="#1c2725" strokeWidth={2} strokeDasharray="0.8 1.8" />
    {/* Têmpora em costelas, com o fundo aceso. */}
    <path d="M-4-10C-18-20-36-21-50-16C-44-8-36 2-28 8C-18 10-8 6-4-10Z" fill="#040807" /><path d="M-8-9C-18-15-34-16-44-13C-38-6-32 0-26 4.6C-18 6-11 2-8-9Z" fill="#2f8f7e" opacity={0.75} />
    {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${-9 - i * 6.6} ${-15.4 - i * 0.7}Q${-15 - i * 6} ${-6 + i * 0.4} ${-9 - i * 4.4} ${6.4 - i * 1.6}`} fill="none" stroke="url(#medal-biomechDragon-bone)" strokeWidth={3.4} strokeLinecap="round" />)}
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${-10.4 - i * 6.6} ${-14 - i * 0.7}Q${-15.4 - i * 6} ${-8 + i * 0.4} ${-13 - i * 5} ${-2 - i}`} fill="none" stroke="#eafff8" strokeWidth={0.9} strokeLinecap="round" opacity={0.75} />)}

    {/* Órbita funda com a luz fria e a arcada por cima. */}
    <path d="M1-6C6-15 18-16 27-8C25 1 14 6 6 4C1 3-1-1 1-6Z" fill="#010302" /><circle cx={14.6} cy={-4.6} r={14} fill="url(#medal-biomechDragon-cold)" opacity={0.8} /><path d="M7-3.4C11-9 18-9.4 23-6C20-1.4 12 1 7-3.4Z" fill="#dffff6" /><path d="M14.6-8.4Q17-5 14.4-1.4Q12.6-5 14.6-8.4Z" fill="#06231e" />
    <path d="M-3-7C2-19 18-21 30-9C20-14 8-13 1-3Z" fill="url(#medal-biomechDragon-bone)" stroke="#050908" strokeWidth={0.8} /><path d="M-1-8.6C5-17 17-17.6 26-11.4" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinecap="round" opacity={0.9} />
    {/* Fenestra do focinho e a narina. */}
    <path d="M28 6C36 4 46 9 51 14C44 17 34 15 28 6Z" fill="#010302" /><path d="M31 8.4C37 11.6 43 13.6 48.6 13.8" fill="none" stroke="#6fe8d0" strokeWidth={1.3} opacity={0.8} strokeLinecap="round" /><path d="M56 11.4Q60.6 11.6 61.4 15Q57.6 15.6 56 11.4Z" fill="#010302" />
    <path d="M-34 6C-28 12-20 15 4 16.4" fill="none" stroke="#8ff0dc" strokeWidth={1.1} strokeLinecap="round" opacity={0.8} />

    {/* Junta da mandíbula e as flanges das mangueiras. */}
    <path d="M-30 6L-21 3L-12 8L-13 17L-22 21L-30 15Z" fill="url(#medal-biomechDragon-bone)" stroke="#050908" strokeWidth={0.9} /><path d="M-29 6.6L-21 4L-13.4 8.2" fill="none" stroke="#fff" strokeWidth={0.9} opacity={0.85} /><path d="M-25 8L-17 9L-17.6 15L-22.6 17.4L-26 14Z" fill="#0b1211" /><path d="M-23.6 10L-19 10.6L-19.6 14L-22.6 15Z" fill="#7ff0d8" />
    <Port x={-30} y={-39.6} turn={2} /><Port x={-12} y={-35.4} turn={12} /><Port x={4} y={-28.6} turn={24} /><Port x={-14} y={27} turn={208} />
    {/* Gotas do fluido na ponta dos dentes. */}
    <path d="M57.4 33.4Q59.4 37 57.6 39Q55 38.6 55.8 36.4ZM44.4 32Q46 35 44.6 36.6Q42.4 36.2 43.2 34.4Z" fill="#b6fff0" />
  </>
)
