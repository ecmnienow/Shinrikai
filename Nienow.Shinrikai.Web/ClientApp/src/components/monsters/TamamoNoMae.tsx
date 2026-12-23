import { useEffect, useState, type CSSProperties } from 'react'
import { add, DefsScope, glide, noise, num, polar, pt, scoped, STILL, useDef, useScope, steadyLoops, type Pt } from '../battle/art'
import { stageOf, type DragonEvent, type StudyCard } from './Dragon'
import { ImperialGarden } from '../scenes/ImperialGarden'
import { Face, FACES, type Expression, type FacePalette } from './parts/Face'
import { Cords, FanArt, FanDefs, CORDS_SHUT, SLATS } from './tamamo/Fan'
import { BackHair, FaceDamage, FarEar, FrontLocks, HeadHair, LILY, LooseStrands, NearEar } from './tamamo/Hair'
import { EDGE, GOLD } from './tamamo/look'
import { Bell, FarSleeve, Kasane, Hakama, Karaginu, LeftSleeve, Sleeve, SwingSleeve, Train, Uchiki } from './tamamo/Robes'
import { Sesshoseki } from './tamamo/Sesshoseki'
import { Attack, FLAMES, FoxShadow, Gloss, Hagoromo, Kitsunebi, NightSky, Ofuda, Strike } from './tamamo/Spirits'
import { TAIL_ROOT, TAIL_SHAPES, TailArt } from './tamamo/Tails'

export { CAP } from './tamamo/Hair'

// Fora da isca ela perde as caudas e as chamas uma a uma, em proporção à vida que resta.
const TAILS = 9
// Movimento parado (caudas, cabeça, leque): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [2.4, 2.8, 3.4, 4.2, 4.2]
const HEAD_TILT = [0, 0, -3, -9, -9]
// Expressão por faixa fora da isca: desdém, desdém, raiva, raiva e olhos fechados.
const MOOD: Expression[] = ['smirk', 'smirk', 'fierce', 'fierce', 'closed']
const TAMAMO_PALETTE: FacePalette = { skin: '#FBEDE4', lid: '#C0405A', iris: ['#C08A6A', '#5A3020'], lips: '#C8243A', blush: '#F07F92', brow: '#3A2626' }
const FOX_IRIS: [string, string] = ['#F6D27A', '#C0801C']
// O disfarce perde a cor aos poucos (glide); a aura dourada dá lugar à sombra da raposa.
const SATURATION = [1, 0.9, 0.78, 0.62, 0.62]
const AURA = [0.55, 0.42, 0.26, 0.12, 0]
const MALICE = [0, 0, 0.22, 0.4, 0]
const SHADOW = [0, 0, 0.1, 0.2, 0]
const SKIN = ['#FCEEE6', '#F6E8DF', '#EEDFD4', '#E5D6C8', '#E5D6C8']
const SKY = [1, 0.6, 0.25, 0, 0]
const RIBBON_FADE = [0.85, 0.5, 0, 0, 0]

// Ofuda pregados com as palavras acertadas (x, y, giro): na cerca à esquerda e nos pilares e na sudare à direita, longe
// da figura e das caudas.
const SLOTS: [number, number, number][] = [[24, 236, -5], [62, 230, 4], [100, 238, -3], [138, 232, 5], [628, 96, -3], [650, 148, 4], [668, 98, -2], [670, 152, -4]]
// Onde cada ofuda novo se mostra grande, com a leitura e o significado, antes de voar para o seu lugar.
const SHOW: Pt[] = [[150, 84], [226, 70], [112, 156], [200, 150], [76, 96]]
const FLIGHT_GAP = 0.45
// Rótulos N5 de cada virada da lenda: a lua da isca, o fogo da revelação, o vento que apaga as luzes, as nuvens sobre a
// lua, o bambu das flechas e a pedra. Ficam no alto à direita, fora de onde os ofuda se mostram (a vida cai num golpe).
const LABELS: (StudyCard & { at: Pt })[] = [
  { text: '月', reading: 'つき', meaning: 'lua', at: [160, 44] },
  { text: '火', reading: 'ひ', meaning: 'fogo', at: [500, 40] },
  { text: '風', reading: 'かぜ', meaning: 'vento', at: [560, 40] },
  { text: '雲', reading: 'くも', meaning: 'nuvem', at: [440, 36] },
  { text: '竹', reading: 'たけ', meaning: 'bambu', at: [540, 40] },
  { text: '石', reading: 'いし', meaning: 'pedra', at: [520, 214] },
]

// Desce até o fundo do decote em V da gola, que a cobre dos lados.
export const NECK = 'M347 98C348.4 108 347.8 114 344 120L352 134L364 120C359 114 358 108 360.6 96Z'
const SLEEVE = 'M336 126C322 130 310 137 302 146C298 152 296 160 296 170C294 196 294 222 298 246C320 256 348 256 370 246C374 218 372 182 364 154C358 138 348 129 336 126Z'
const SLEEVE_TORN = 'M336 126C322 130 310 137 302 146C298 152 296 160 296 170C294 196 294 222 298 246L310 238L317 252L329 243L341 255C352 253 362 250 370 246C374 218 372 182 364 154C358 138 348 129 336 126Z'
// Mão fechada no cabo do leque: dorso, quatro dedos dobrados em volta das varetas e o polegar por cima, ao longo delas.
const HAND = 'M300.8 144.2C297 143.4 293.4 144.4 290.6 146.2C288.4 145.6 285.6 145.8 284.2 147.4C283.2 148.8 284 150.4 285.6 150.8C283.6 151.4 283.2 153.6 284.8 154.4C283.4 155.2 283.8 157.4 285.6 157.8C285 158.8 285.8 160.4 287.6 160.2C291.4 160 296 158.6 300.2 157Z'
const HAND_LINES = 'M291 150.8Q288.4 150.6 285.6 150.8M291.2 154.2Q288.4 154 284.8 154.4M291.4 157.4Q289 157.4 285.6 157.8M290.6 146.4Q289.6 153 291.8 159.6'
const THUMB = 'M300.8 144.4C296.4 142.6 290.6 140.8 285.4 140.6C283 140.6 282.6 142.8 284.2 143.8C287.2 145.2 289.8 146.6 291.6 148.4'
// Isca: com a vida quase cheia ela se mostra humana, sem orelhas, caudas nem chamas, com o kimono caído dos ombros.
// No primeiro golpe que a tira dessa faixa, ela se cobre.
export const LURE = 0.875
// A pele desce 14 abaixo da borda do kimono, escondida pela gola, para aparecer quando ela escorrega.
const DECOLLETE = 'M348.2 108C347.6 113 344 117 336 120C330 122 324 123 320 125C314 129 312.6 135 312.6 142L314 164C330 168 346 171 364 169C378 167 390 163 400 160L400 146C401.4 134 396 123 386 120C376 117 366 116 362 113C360 111 359 109 358.8 107Z'
const SHOULDERS = 'M348.2 108C347.6 113 344 117 336 120C330 122 324 123 320 125C314 129 312.6 135 312.6 142L314 150M358.8 107C359 109 360 111 362 113C366 116 376 117 386 120C396 123 401.4 134 400 146'
const NECKLINE = 'M313 150C330 154 346 157 364 155C378 153 390 149 401 146'
// Tudo abaixo da borda do decote: a gola girando não sobe sobre a pele do outro lado.
const BELOW_NECKLINE = `M290 144L${NECKLINE.slice(1)}L420 140V210H290Z`
// O kimono caído desce até o meio do braço: as mangas continuam vestidas e começam na mesma borda do decote, que
// atravessa o braço. A borda de fora da manga é a do braço; a boca fica do lado de dentro, embaixo, e por ela sai a mão
// do leque, espelhada e girada 20° (pivô em 376 194): o antebraço vem do cotovelo, na altura da cintura, quase na
// horizontal, e o leque abre para o lado do corpo, ao lado do colo. Os cordões giram de volta para continuar pendendo.
const LURE_ARM = 'translate(664 42) scale(-1 1) rotate(-20 288 152)'
// Só o kimono caído sobre o braço, até a borda de cima da manga em repouso: quando ela sobe, aparece o vestido.
const SLEEVE_LURE = 'M313 150C322 152 331 154.4 340 156.4C352 164 360 174 364 186C340 192 318 198 298 204C297 192 298 182 301 174C303 166 307 156 313 150Z'
// Mão esquerda puxando a gola: o antebraço sobe vestido na manga e a mão, a mesma do leque girada, pinça a borda.
export const LEFT_HAND = 'translate(91 2) rotate(10 291 152)'
export const LEFT_CUFF = 'M394.6 147.6C402 160 408 174 414 190C410 198 404 204 398 208C395 192 392 178 389.4 163Z'
export const LEFT_CUFF_MOUTH = 'M394.6 147.6L389.4 163'
// Na sexta puxada ela se esconde atrás do leque: a manga larga escorrega e o antebraço aparece despido, na linha do
// cotovelo ao pulso, até a mão no rosto. Vai por baixo da manga, que sobe junto e cobre a parte dentro dela. Em repouso é só o
// pulso, que sai da manga sob a mão. Os dois ficam por cima das mechas da frente, que senão cruzariam o braço.
const FOREARM = 'M363 188L364 186Q366 184 368 185L368 192Z'
const FOREARM_RAISED = 'M350 199L361 135Q365 132 369 139L362 201Z'
const SPARKS: Pt[] = [[-28, -20], [-36, 4], [-14, 28], [16, -30], [30, 12], [4, -38]]

// Anatomia do colo da isca, à maneira da Nure-onna no tronco da Tamamo (esterno em 353,6): os músculos do pescoço que
// descem até a fúrcula, a garganta, o trapézio caindo para os ombros, o acrômio na ponta de cada ombro, o rubor do colo
// e o vale do esterno até os seios; a fogueira do jardim, à esquerda, doura a borda do ombro de cá e tremula com ela.
const NECK_MUSCLES = 'M347.6 100C348.6 107 350.2 113.4 352.4 120.4M359.8 98.6C359 105 357.8 112 355.4 120.2'
const NECK_LIGHT = 'M347.2 102C348 108 349.4 114 351 119.6'
const THROAT = 'M348.6 99.4C351 103 355 104 359.4 102.4'
const TRAPEZIUS = 'M347.8 112C342 117 334 120 324 123.4M359.4 111.6C365 115.6 374 118 386 120.6'
const ACROMION = 'M318.4 127.8Q320.4 125.6 323 126.4M386.6 122.4Q389.4 121.6 391.4 123.6'
const STERNUM = 'M353.6 125C353.2 132 352.6 138 351.4 144.6'
const FIRELIT = 'M336 120C330 122 324 123 320 125C314 129 312.6 135 312.6 142'
function Throat() {
  const def = useDef()
  return (
    <g fill="none" stroke="#C99A8E" strokeLinecap="round">
      <path d={THROAT} strokeWidth={2.4} opacity={0.14} />
      <path d={NECK_MUSCLES} strokeWidth={0.7} opacity={0.4} />
      <path d={NECK_LIGHT} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.35} />
      <path d={TRAPEZIUS} strokeWidth={0.7} opacity={0.3} />
      <path d={ACROMION} strokeWidth={0.6} opacity={0.5} />
      <ellipse cx="353" cy="138" rx="22" ry="11" fill={def.url('tamamo-blush')} stroke="none" />
      <path d={STERNUM} strokeWidth={3} opacity={0.12} />
      <path d={FIRELIT} stroke="#FFC48A" strokeWidth={1.4} opacity={0.3}>
        {!STILL && <animate attributeName="opacity" values="0.3;0.18;0.34;0.22;0.3" dur="1.4s" repeatCount="indefinite" />}
      </path>
    </g>
  )
}

// Clavículas com a luz em cima e a sombra no vão de baixo, a fúrcula funda e uma pinta sob a clavícula de cá.
const CLAVICLE_LIGHT = 'M349.4 121.2Q341 119.2 330.4 123M357.6 121Q367 118.2 379.6 120.2'
const CLAVICLE_HOLLOW = 'M349.2 125.4Q341 123.6 331 127.4M357.6 125.2Q367 122.6 379.4 124.6'
const NOTCH = 'M351.2 121.8C352.2 124.6 354.8 124.8 356 122C354.8 123.2 352.4 123.2 351.2 121.8Z'
const MOLE: Pt = [342.6, 134.6]
function Collarbones() {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={CLAVICLE_HOLLOW} stroke="#C99A8E" strokeWidth={1.6} opacity={0.2} />
      <path d={CLAVICLE_LIGHT} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.55} />
      <path d={NOTCH} fill="#C99A8E" opacity={0.4} />
      <circle cx={MOLE[0]} cy={MOLE[1]} r="0.6" fill="#5A3A34" opacity={0.75} />
    </g>
  )
}

// Detalhe dos seios (círculos de raio 13 em 336,6 e 365): o brilho no alto, a luz refletida na borda de baixo, as
// glândulas de Montgomery em volta da aréola (graus) e as pregas finas que irradiam do mamilo.
const TEATS: Pt[] = [[336.6, 158.1], [365, 158.1]]
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]
const PLEATS = Array.from({ length: 12 }, (_, i) => i * 30 + 9)
function BustDetail() {
  const def = useDef()
  return (
    <g>
      {TEATS.map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x - 3} cy={y - 10} rx="5" ry="2.2" fill={def.url('tamamo-highlight')} opacity={0.45} />
          <path d={`M${num(x - 9)} ${num(y + 6)}Q${x} ${num(y + 11)} ${num(x + 9)} ${num(y + 6)}`} fill="none" stroke="#FFE2CC" strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
          {PLEATS.map((a) => {
            const r = 3 + 1.4 * noise(a + x)
            return <path key={a} d={`M${pt(add([x, y], polar(2.6, a)))}L${pt(add([x, y], polar(r, a)))}`} stroke="#B86A68" strokeWidth={0.25} opacity={0.18} />
          })}
          {GLANDS.map((a) => {
            const [gx, gy] = add([x, y], polar(4.8 + 0.8 * noise(a + x), a))
            return <circle key={a} cx={gx} cy={gy} r="0.32" fill="#C47C78" opacity={0.55} />
          })}
        </g>
      ))}
    </g>
  )
}


// Mão fechada com contorno quente na pele para integrar melhor com o sombreado: a fileira dos nós com luz por cima e
// sombra no vão dos dedos, os tendões do dorso até o pulso, a dobra do polegar e as unhas (x, y, giro, tamanho) nas
// pontas dobradas, viradas para a ponta de cada dedo; nail tinge a unha (laca da Jorōgumo) e nails=false as tira.
const HAND_NAILS: [number, number, number, number][] = [[284.8, 149, 4, 0.8], [284.6, 152.6, 0, 0.8], [284.9, 156.2, -4, 0.8], [286.5, 159.2, -20, 0.75]]
const HAND_TENDONS = 'M292.6 148.6C295 148.2 297.6 147.6 300.2 147M293 152.4C295.6 152.2 298 151.8 300.4 151.2M292.8 155.6C295.4 155.8 297.8 155.4 300.2 154.8'
const HAND_KNUCKLES = 'M291.2 147.6Q292.4 149 291.6 150.2M291.6 151.4Q292.8 152.8 292 154M291.8 155Q292.8 156.4 292 157.6'
const HAND_GAPS = 'M286.4 150.8Q288.6 151.6 290.8 151M285.8 154.4Q288.4 155.2 291 154.6M286.4 157.8Q288.8 158.6 291.2 158'
const THUMB_FOLD = 'M287.6 141.4Q289 142.6 288.6 144'
export function Hand({ skin, nail = '#F2DEDA', nails = true }: { skin: string; nail?: string; nails?: boolean }) {
  return (
    <g>
      <path d={HAND} fill={skin} />
      <path d={HAND_GAPS} fill="none" stroke="#9C6B62" strokeWidth={1} strokeLinecap="round" opacity={0.12} />
      <path d={HAND.slice(0, -1)} fill="none" stroke="#9C6B62" strokeWidth={0.5} strokeOpacity={0.55} />
      <path d={HAND_TENDONS} fill="none" stroke="#B8887E" strokeWidth={0.4} strokeLinecap="round" opacity={0.3} />
      <path d={HAND_KNUCKLES} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.45} />
      <path d={HAND_LINES} fill="none" stroke="#B8887E" strokeWidth={0.45} strokeLinecap="round" opacity={0.85} />
      <path d={THUMB} fill={skin} stroke="#9C6B62" strokeWidth={0.5} strokeOpacity={0.55} />
      <path d={THUMB_FOLD} fill="none" stroke="#B8887E" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
      <ellipse cx="284.8" cy="142.4" rx="1.3" ry="0.8" fill={nails ? nail : '#EFC3BC'} transform="rotate(15 284.8 142.4)" />
      {nails &&
        HAND_NAILS.map(([x, y, a, r]) => (
          <g key={y} transform={`rotate(${a} ${x} ${y})`}>
            <ellipse cx={x} cy={y} rx={1.4 * r} ry={0.75 * r} fill={nail} stroke="#9C6B62" strokeWidth={0.3} strokeOpacity={0.5} />
            <ellipse cx={x - 0.3 * r} cy={y - 0.25 * r} rx={0.6 * r} ry={0.2 * r} fill="#FFFFFF" opacity={0.6} />
          </g>
        ))}
    </g>
  )
}

/**
 * Verdadeiro por ms depois que key muda, e na montagem: marca uma passagem que anima uma vez. A troca é guardada no
 * próprio render, senão o estado novo aparece um quadro antes da animação; o prazo recomeça a cada troca.
 */
function useFresh(key: unknown, ms: number) {
  const [seen, setSeen] = useState<unknown>(undefined)
  const [fresh, setFresh] = useState(false)
  if (seen !== key) {
    setSeen(key)
    setFresh(true)
  }
  useEffect(() => {
    const timer = setTimeout(() => setFresh(false), ms)
    return () => clearTimeout(timer)
  }, [seen, ms])
  return fresh
}

/**
 * Ofuda pregados com as palavras acertadas na rodada, numerados para cada novo tomar o lugar seguinte (o mais antigo
 * sai quando os lugares acabam); a rodada nova, com o evento nulo, limpa o palácio.
 */
function useOfuda(event: DragonEvent | null) {
  const [seen, setSeen] = useState(event)
  const [stuck, setStuck] = useState<{ card: StudyCard; n: number }[]>([])
  if (seen !== event) {
    setSeen(event)
    const next = (stuck[stuck.length - 1]?.n ?? -1) + 1
    setStuck(event ? [...stuck, ...(event.right ?? []).map((card, k) => ({ card, n: next + k }))].slice(-SLOTS.length) : [])
  }
  return stuck
}




/**
 * Tamamo-no-Mae da batalha, alternativa ao dragão com o mesmo contrato, no jardim do Seiryōden (`ImperialGarden`): a
 * dama da corte de jūnihitoe (karaginu vermelho com flores douradas sobre kimono lavanda estampado, kasane de ouro,
 * oliva e lavanda nas bordas, guizo dourado com borla na cintura, mo branco arrastando atrás e hakama escarlate), cabelo
 * negro com mechas sobre o ombro e higanbana
 * no cabelo, rosto oval maquiado (contorno, iluminador, sombra, delineado em asa, lábios com brilho), hiōgi com
 * cordões de seda, orelhas e nove caudas douradas de pontas brancas, hagoromo flutuando em volta, céu de lua e
 * estrelas e kitsunebi alaranjado. Acima de 87,5% da vida ela é a isca: humana, sem orelhas, caudas nem chamas, com o
 * kimono caído dos ombros e o colo à mostra: puxa a gola cinco vezes, e os seios balançam; na sexta a gola
 * escorrega e fica caída por um instante, ela se assusta, a segura, cora e se esconde atrás do leque, e se recompõe
 * com uma piscadela. Abaixo disso se cobre. Na isca ela se abana com o leque sempre aberto; depois o segura fechado e o abre só nos ataques.
 * Fora da isca ela perde as caudas e as chamas uma a uma conforme a vida cai, a cor do disfarce, a aura, o céu e o
 * hagoromo se apagam aos poucos (glide), as rachaduras se abrem e, a cada faixa, a raposa aparece: os enfeites caem, o hagoromo esmaece e o rosto racha como porcelana (≤75%), o hagoromo some, olhos
 * dourados de pupila em fenda, marcas vermelhas, manga rasgada e a sombra da raposa ao fundo (≤50%), presas, garras,
 * orelhas para trás e um pedaço do rosto caído mostrando o pelo (≤25%). Derrotada (0), some numa nuvem e vira a
 * Sesshō-seki, partida ao meio com a corda sagrada e o miasma em volta, sobre as roupas caídas.
 * Os itens corrigidos (StudyCard, de qualquer modalidade) entram na lenda: cada acerto é um ofuda que se mostra grande
 * com a leitura e o significado e voa para o palácio, onde fica pregado; cada erro sai dela num kitsunebi com a palavra,
 * a leitura e o significado. Ao sair da isca ela se revela (clarão, caudas, orelhas e chamas) e cada virada da lenda
 * mostra um rótulo N5 (月, 火, 風, 雲, 竹, 石). Golpes do aluno: ofuda, as flechas dos caçadores a partir de 25% e a
 * flecha final; ataques dela, que a curam com a aura pulsando: o vento do leque com folhas, a rajada de kitsunebi
 * (≤50%) e o miasma (≤25%). As animações ficam no TamamoNoMae.css. Censurada (censored), a isca fica vestida como fora dela,
 * sem colo à mostra nem gola puxada: só cora e pisca no mesmo ciclo.
 */
export function TamamoNoMae({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const f = max > 0 ? hp / max : 0
  const lure = hp > max * LURE
  // lure é o disfarce humano (sem orelhas, caudas nem chamas); bare, o kimono caído e a gola puxada, que a censura tira.
  const bare = lure && !censored
  // Ao sair da isca ela se revela uma vez (TamamoNoMae.css): um clarão, as caudas se abrem da lombar, as orelhas saltam e as
  // chamas acendem. Cada virada da lenda mostra o seu rótulo N5.
  const reveal = useFresh(lure, 2600) && !lure
  const phase = lure ? 0 : s + 1
  const announce = useFresh(phase, 3200)
  const stuck = useOfuda(event)
  const fresh = event?.right?.length ?? 0
  const first = (stuck[stuck.length - 1]?.n ?? 0) - fresh + 1
  const sleeve = bare ? SLEEVE_LURE : s < 2 ? SLEEVE : SLEEVE_TORN
  const skin = SKIN[s]
  const fox = s >= 2
  const face: FacePalette = { ...TAMAMO_PALETTE, skin, iris: fox ? FOX_IRIS : TAMAMO_PALETTE.iris }
  const count = lure || s === 4 ? 0 : Math.max(1, Math.ceil((TAILS * f) / LURE))
  const tails = Array.from({ length: count }, (_, i) => (count === 1 ? 30 : -18 + (i * 96) / (count - 1) + (noise(i + 3) - 0.5) * 14))
  const open = bare
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties
  const sky = glide(SKY, f)
  const shadow = glide(SHADOW, f)
  const ribbon = glide(RIBBON_FADE, f)

  return (
    <DefsScope.Provider value={scope}>
      <svg className={`tamamo ${s === 4 ? 'dead' : ''} ${reveal ? 'reveal' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Tamamo-no-Mae com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('tamamo-aura')}>
            <stop offset="0" stopColor="#FFD98A" stopOpacity={0.55} />
            <stop offset=".55" stopColor="#F2A93B" stopOpacity={0.16} />
            <stop offset="1" stopColor="#F2A93B" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-malice')}>
            <stop offset="0" stopColor="#7A1F5C" stopOpacity={0.5} />
            <stop offset=".6" stopColor="#4A1240" stopOpacity={0.18} />
            <stop offset="1" stopColor="#4A1240" stopOpacity={0} />
          </radialGradient>
          {/* Gradiente da Aréola: rosa-pêssego suave que desaparece na pele clara */}
          <radialGradient id={def.id('areola-realista')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#cf7674" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#e0948e" stopOpacity="0.82" />
            <stop offset="82%" stopColor="#ebb2ac" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#f5ccc7" stopOpacity="0" />
          </radialGradient>
          {/* Gradiente do Mamilo: volume em tons de rosa queimado e malva */}
          <radialGradient id={def.id('mamilo-realista')} cx="42%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#e69793" />
            <stop offset="55%" stopColor="#bd6463" />
            <stop offset="100%" stopColor="#944345" />
          </radialGradient>
          {/* Cauda: dourado na raiz clareando até a ponta branca, no sentido da espinha (antes da rotação). */}
          <linearGradient id={def.id('tamamo-tail')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#C26A14" />
            <stop offset=".45" stopColor="#E99A2E" />
            <stop offset=".78" stopColor="#F6C766" />
            <stop offset=".91" stopColor="#FFF6E4" />
            <stop offset="1" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient id={def.id('tamamo-tail-side')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5A3208" stopOpacity={0.22} />
            <stop offset=".35" stopColor="#FFFFFF" stopOpacity={0.16} />
            <stop offset="1" stopColor="#5A3208" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-cloth')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
            <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#14060C" stopOpacity={0.38} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-sleeve')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#14060C" stopOpacity={0.35} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-mo')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8C8278" stopOpacity={0.35} />
            <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#8C8278" stopOpacity={0.25} />
          </linearGradient>
          <radialGradient id={def.id('tamamo-contour')}>
            <stop offset="0" stopColor="#A86A5E" stopOpacity={0.32} />
            <stop offset="1" stopColor="#A86A5E" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-bust')} cy="0.3" r="0.6">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
            <stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="0.55" stopColor="#A86A5E" stopOpacity={0} />
            <stop offset="1" stopColor="#A86A5E" stopOpacity={0.36} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-blush')}>
            <stop offset="0" stopColor="#F07F92" stopOpacity={0.3} />
            <stop offset="1" stopColor="#F07F92" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-highlight')}>
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.75} />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-bell')} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFF1B0" />
            <stop offset=".45" stopColor="#E2B040" />
            <stop offset="1" stopColor="#8A5A1C" />
          </radialGradient>
          <linearGradient id={def.id('tamamo-flame-0')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#E0582A" stopOpacity={0.7} />
            <stop offset=".4" stopColor="#E86A2A" stopOpacity={0.9} />
            <stop offset="1" stopColor="#F7A040" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-flame-1')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#FFC94D" />
            <stop offset=".6" stopColor="#FFD877" stopOpacity={0.75} />
            <stop offset="1" stopColor="#FFE9A8" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-flame-2')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#FFF6D8" stopOpacity={0} />
          </linearGradient>
          <radialGradient id={def.id('tamamo-flame-glow')}>
            <stop offset="0" stopColor="#FF9A2A" stopOpacity={0.45} />
            <stop offset="1" stopColor="#FF9A2A" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('tamamo-blast')} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#FFF1B0" stopOpacity={0.95} />
            <stop offset=".45" stopColor="#FF9A2A" stopOpacity={0.6} />
            <stop offset="1" stopColor="#E0582A" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('tamamo-rock')} x1="0" y1="0" x2=".6" y2="1">
            <stop offset="0" stopColor="#8A847D" />
            <stop offset=".5" stopColor="#5E5953" />
            <stop offset="1" stopColor="#36322E" />
          </linearGradient>
          <radialGradient id={def.id('tamamo-miasma')}>
            <stop offset="0" stopColor="#8E5AA8" stopOpacity={0.45} />
            <stop offset="1" stopColor="#8E5AA8" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('tamamo-puff')}>
            <stop offset="0" stopColor="#FFF3D6" stopOpacity={0.95} />
            <stop offset=".6" stopColor="#C9A6D8" stopOpacity={0.5} />
            <stop offset="1" stopColor="#C9A6D8" stopOpacity={0} />
          </radialGradient>
          <filter id={def.id('tamamo-soft-shadow')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <linearGradient id={def.id('tamamo-hair-grad')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0D0B12" />
            <stop offset=".55" stopColor="#1B1624" />
            <stop offset="1" stopColor="#2F233B" />
          </linearGradient>
          <linearGradient id={def.id('tamamo-ear-inner')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#F5C6B8" />
            <stop offset="1" stopColor="#FFF6E5" />
          </linearGradient>
          {/* Brocado shippō: círculos entrelaçados. */}
          <pattern id={def.id('tamamo-brocade')} width="14" height="14" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="#FFE29A" strokeWidth={0.45} opacity={0.16}>
              <circle cx="7" cy="7" r="5.5" />
              <circle r="5.5" />
              <circle cx="14" cy="14" r="5.5" />
            </g>
          </pattern>
          <filter id={def.id('tamamo-layer-shadow')} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="1.2" dy="2.2" stdDeviation="1.8" floodColor="#180710" floodOpacity="0.38" />
          </filter>
          <filter id={def.id('tamamo-glow')} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id={def.id('tamamo-neckline-clip')}><path d={BELOW_NECKLINE} /></clipPath>
        </defs>
        <FanDefs />

        <ImperialGarden s={s} f={f} />
        <circle cx="380" cy="150" r="190" fill={def.url('tamamo-aura')} opacity={glide(AURA, f)} />
        <circle cx="320" cy="120" r="180" fill={def.url('tamamo-malice')} opacity={glide(MALICE, f)} />
        {sky > 0 && <NightSky opacity={sky} />}
        {shadow > 0 && <FoxShadow opacity={shadow} />}

        <ellipse cx="400" cy="300" rx="150" ry="6" fill="#161313" opacity={0.28} filter={def.url('tamamo-soft-shadow')} />

        <g key={event?.id} ref={steadyLoops} className={event?.kind}>
          <g className="tamamo-figure" style={{ filter: `saturate(${num(glide(SATURATION, f))})` }}>
            <g className="tamamo-breathe">
              {ribbon > 0 && <Hagoromo opacity={ribbon} />}
              {tails.map((angle, i) => {
                const tail = TAIL_SHAPES[i % TAIL_SHAPES.length]
                // Raízes espalhadas pela lombar, não num ponto só.
                const root = `${num(TAIL_ROOT[0] + (noise(i + 11) - 0.5) * 12)} ${num(TAIL_ROOT[1] + (noise(i + 13) - 0.5) * 10)}`
                // Caudas alternadas mais escuras ficam para trás e dão profundidade ao leque.
                return (
                  <g key={i} transform={`translate(${root}) rotate(${num(angle)}) scale(${num(0.9 + noise(i + 7) * 0.12)})`} style={{ filter: i % 2 ? 'brightness(0.86)' : undefined }}>
                    <g className={reveal ? 'tamamo-unfurl' : undefined} style={{ animationDelay: `${0.35 + i * 0.08}s` }}>
                    <g className="tamamo-tail" style={{ animationDelay: `${-i * 0.22}s` }}>
                      <TailArt tail={tail} i={i} s={s} />
                    </g>
                    </g>
                  </g>
                )
              })}

              <Train s={s} />

              {!bare && <FarSleeve s={s} />}

              <Hakama s={s} />

              <path d={NECK} fill={skin} stroke="#9C6B62" strokeWidth={0.5} strokeOpacity={0.45} />
              <path d="M347.6 101C351 105 356 105 360 100L359.6 106C355 108.4 351 108.4 347.8 106Z" fill="#7A5248" opacity={0.18} />
              <Uchiki s={s} />

              <Karaginu bare={bare} s={s} />
              {bare && (
                <g>
                  {/* Ombros e colo à mostra, com as camadas da gola caídas em faixas logo abaixo. */}
                  <path d={DECOLLETE} fill={skin} />
                  <path d={SHOULDERS} fill="none" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.35} />
                  <Throat />
                  <ellipse cx="322" cy="133" rx="6" ry="3" fill={def.url('tamamo-highlight')} opacity={0.6} />
                  <ellipse cx="390" cy="130" rx="6" ry="3" fill={def.url('tamamo-highlight')} opacity={0.5} />
                  {/* Seios redondos e do mesmo tamanho, um círculo cada: o degradê dá a luz no alto, que se funde ao colo, e a
                      sombra nos lados e embaixo. A gola, desenhada por cima, esconde a metade de baixo até escorregar. */}
                 {/*  <g className="tamamo-jiggle">
                    <circle cx="336.6" cy="155.5" r="13" fill={def.url('tamamo-bust')} />
                    <circle cx="365" cy="155.5" r="13" fill={def.url('tamamo-bust')} />
                    <ellipse cx="350.8" cy="156" rx="2.2" ry="5" fill={def.url('tamamo-contour')} />
                    <path d="M345 145.5A13 13 0 0 1 349.4 153.2M356.6 145.5A13 13 0 0 0 352.2 153.2M350.6 153Q351.2 158 350.2 162.4M349.6 155.5A13 13 0 0 1 323.6 155.5M378 155.5A13 13 0 0 1 352 155.5" fill="none" stroke="#C99A8E" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
                  </g> */}
                  <g className="tamamo-jiggle">
                    <circle cx="336.6" cy="155.5" r="13" fill={def.url('tamamo-bust')} />
                    <circle cx="365" cy="155.5" r="13" fill={def.url('tamamo-bust')} />
                    <ellipse cx="350.8" cy="156" rx="2.2" ry="5" fill={def.url('tamamo-contour')} />
                    <path d="M345 145.5A13 13 0 0 1 349.4 153.2M356.6 145.5A13 13 0 0 0 352.2 153.2M350.6 153Q351.2 158 350.2 162.4M349.6 155.5A13 13 0 0 1 323.6 155.5M378 155.5A13 13 0 0 1 352 155.5" fill="none" stroke="#C99A8E" strokeWidth={0.8} strokeLinecap="round" opacity={0.9} />
                    <BustDetail />
                    {/* Mamilo e Aréola Esquerdos */}
                    <g id="mamilo-esquerdo">
                      <ellipse cx="336.6" cy="158.1" rx="6.2" ry="5.8" fill={def.url('areola-realista')} />
                      {/* Sombra ajustada para um tom malva-rosado */}
                      <circle cx="336.7" cy="158.5" r="2.5" fill="#873c3f" opacity="0.30" />
                      <circle cx="336.6" cy="158.1" r="2.3" fill={def.url('mamilo-realista')} />
                      {/* Reflexo de luz rosado claro */}
                      <circle cx="336.0" cy="157.5" r="0.6" fill="#fad7d4" opacity="0.65" />
                    </g>
                    {/* Mamilo e Aréola Direitos */}
                    <g id="mamilo-direito">
                      <ellipse cx="365" cy="158.1" rx="6.2" ry="5.8" fill={def.url('areola-realista')} />
                      <circle cx="365.1" cy="158.5" r="2.5" fill="#873c3f" opacity="0.30" />
                      <circle cx="365" cy="158.1" r="2.3" fill={def.url('mamilo-realista')} />
                      <circle cx="364.4" cy="157.5" r="0.6" fill="#fad7d4" opacity="0.65" />
                    </g>
                  </g>
                  {/* A gola puxada pela mão esquerda gira e desce; a pele e os seios aparecem por baixo. */}
                  <g clipPath={def.url('tamamo-neckline-clip')}>
                    <g className="tamamo-collar">
                      <Kasane d={NECKLINE} dx={0} dy={2.6} />
                      <path d={NECKLINE} fill="none" stroke={GOLD} strokeWidth={1.2} transform="translate(0 15.6)" />
                    </g>
                  </g>
                  {/* Clavículas logo abaixo da base do pescoço, seguindo a linha dos ombros. */}
                  <path d="M349.6 122.6Q341 120.6 330 124.6M357.4 122.4Q367 119.6 380 121.6" fill="none" stroke="#C99A8E" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
                  <path d="M351 121.6Q353.6 124 356.4 121.6" fill="none" stroke="#C99A8E" strokeWidth={0.6} opacity={0.6} />
                  <Collarbones />
                </g>
              )}

              <BackHair s={s} />

              <g className={lure ? 'tamamo-head tamamo-shy' : 'tamamo-head'} style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                {!lure && <FarEar tilt={s >= 3} reveal={reveal} />}

                {/* Rosto moe padrão: na isca o ciclo de 24 s passa por susto, vergonha, sorriso de canto e piscadela; fora
                    dela a expressão segue a faixa, e golpe e ataque mostram dor e grito. A partir de 50% os olhos viram os da
                    raposa, dourados e de pupila em fenda. */}
                <Face shape={FACES[0]} palette={face} expression={lure ? 'sultry' : MOOD[s]} slit={fox} id="tamamo-face" />
                {/* Censurada, sem a gola escorregando, não há susto nem sorriso de canto: só a vergonha e a piscadela. */}
                {lure && (
                  <g>
                    {bare && <g className="face-gasp"><Face shape={FACES[0]} palette={face} expression="gasp" slit={fox} id="tamamo-gasp" /></g>}
                    <g className="face-shy"><Face shape={FACES[0]} palette={face} expression="shy" slit={fox} id="tamamo-shy" /></g>
                    {bare && <g className="face-smirk"><Face shape={FACES[0]} palette={face} expression="smirk" slit={fox} id="tamamo-smirk" /></g>}
                    <g className="face-wink"><Face shape={FACES[0]} palette={face} expression="wink" slit={fox} id="tamamo-wink" /></g>
                  </g>
                )}
                {s < 4 && (
                  <g>
                    <g className="face-react face-hurt"><Face shape={FACES[0]} palette={face} expression="pain" slit={fox} id="tamamo-hurt" /></g>
                    <g className="face-react face-shout"><Face shape={FACES[0]} palette={face} expression="shout" slit={fox} id="tamamo-shout" /></g>
                  </g>
                )}
                <FaceDamage s={s} f={f} lure={lure} />

                <HeadHair s={s} />
                {!lure && <NearEar tilt={s >= 3} reveal={reveal} />}
              </g>

              <Sleeve d={sleeve} bare={bare} torn={!bare && s >= 2} s={s} />
              <FrontLocks s={s} />
              {bare && <path d={FOREARM} fill={skin} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.4} className="tamamo-forearm" style={{ '--rest': `path('${FOREARM}')`, '--up': `path('${FOREARM_RAISED}')` } as CSSProperties} />}
              {bare && (
                <g className="tamamo-sleeve-swing">
                  <g className="tamamo-dangle"><Bell /></g>
                  <SwingSleeve />
                </g>
              )}
              {!bare && <Bell />}
              {bare && (
                <g className="tamamo-collar tamamo-grip">
                  <LeftSleeve />
                  <g transform={LEFT_HAND}><Hand skin={skin} /></g>
                </g>
              )}
              <LooseStrands s={s} />

              <g transform={bare ? LURE_ARM : undefined}>
              <g className={bare ? 'tamamo-raise' : undefined}>
              <g className={open ? 'tamamo-fan tamamo-fanning' : 'tamamo-fan'}>
                <g className={open ? undefined : 'tamamo-follow'} style={open ? undefined : ({ '--shut': CORDS_SHUT } as CSSProperties)}>
                <g className={bare ? 'tamamo-hang' : undefined} transform={bare ? 'rotate(20)' : undefined}>
                <g className="tamamo-cords"><Cords /></g>
                </g>
                </g>
                {open ? <FanArt /> : SLATS.map(({ fold }, k) => (
                  <g key={fold} className="tamamo-slat" style={{ '--fold': `${fold}deg` } as CSSProperties}>
                    <g clipPath={def.url(`tamamo-slat-${k}`)}><FanArt /></g>
                  </g>
                ))}
                <Hand skin={skin} />
                {s === 3 && <path d="M284 148q-3.4 -.6 -5 2M283.4 151.6q-3.6 0 -4.6 3M284.4 155q-3 .8 -3.6 3.6" fill="none" stroke="#2A1E1A" strokeWidth={1} strokeLinecap="round" />}
              </g>
              </g>
              </g>
            </g>
          </g>

          {event?.kind === 'attack' && <Attack s={s} event={event} />}
          {/* Golpes do aluno: ofuda (os das palavras voam para o palácio; sem itens, voam em branco) e, a partir de 25%, flechas. */}
          {event?.kind === 'hit' && <Strike s={s} blank={fresh === 0} />}
          <g className="tamamo-sparks" transform="translate(356 176)">
            {SPARKS.map(([dx, dy], k) => (
              <path key={k} d="M0 -5Q2 0 0 5Q-2 0 0 -5Z" fill={k % 2 ? '#F3CF7E' : '#FFFFFF'} style={{ '--dx': `${dx * 1.6}px`, '--dy': `${dy * 1.6}px` } as CSSProperties} />
            ))}
          </g>
        </g>

        {s < 4 && stuck.map(({ card, n }) => {
          const [x, y, a] = SLOTS[n % SLOTS.length]
          const [sx, sy] = SHOW[n % SHOW.length]
          const flying = n >= first
          return (
            <g key={n} transform={`translate(${x} ${y})`}>
              <g
                className={flying ? 'tamamo-ofuda tamamo-flying' : 'tamamo-ofuda'}
                style={{ '--fx': `${sx - x}px`, '--fy': `${sy - y}px`, '--delay': `${num((n - first) * FLIGHT_GAP)}s` } as CSSProperties}
              >
                <g transform={`rotate(${a})`}><Ofuda card={card} /></g>
              </g>
            </g>
          )
        })}
        {announce && (
          <g key={`label-${phase}`} transform={`translate(${pt(LABELS[phase].at)})`}>
            <g className="tamamo-label"><Gloss card={LABELS[phase]} size={20} /></g>
          </g>
        )}
        {reveal && <ellipse className="tamamo-flash" cx="370" cy="160" rx="200" ry="150" fill={def.url('tamamo-puff')} />}

        {s >= 1 && (
          <g transform="translate(236 297) rotate(-8)">
            <path d="M-10 0Q0 -6 14 -4" fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinecap="round" />
            <circle cx="2" cy="-4.6" r="1.6" fill="#C8243A" />
            <g transform="translate(26 -3) rotate(70) scale(.8)">
              <path d={LILY.stamens} fill="none" stroke="#C8243A" strokeWidth={0.5} strokeLinecap="round" />
              <path d={LILY.petals} fill="#C8243A" />
            </g>
          </g>
        )}

        <Kitsunebi count={lure ? 0 : Math.ceil((FLAMES * f) / LURE)} reveal={reveal} />

        {s === 4 && <Sesshoseki />}
      </svg>
    </DefsScope.Provider>
  )
}
