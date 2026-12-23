import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { add, DefsScope, noise, num, polar, pt, scoped, useDef, useScope, steadyLoops, type Pt } from '../battle/art'
import { stageOf, type DragonEvent } from './Dragon'
import { Settle } from '../scenes/joren/Settle'
import { JorenFalls, JorenFront } from '../scenes/JorenFalls'
import { Abdomen, Drops, HemoPools } from './joro/Abdomen'
import { Carapace } from './joro/Carapace'
import { Legs, LostLegs } from './joro/Legs'
import { Bun, FallenPins, Fringe, LooseStrands, Nape } from './joro/Coiffure'
import { AMPLITUDE, CHITIN, CYCLE, EDGE, GOLD, RED, SKIN, YELLOW } from './joro/look'
import { Farewell, Guests } from './joro/Guests'
import { Claws, Spinning } from './joro/Hands'
import { Mask } from './joro/Mask'
import { FallenObi, Obi } from './joro/Obi'
import { Bodice, Collars, FarSleeve, LureSkirt, NearSleeve, RobeDefs, Scrap, Silk, Skirt } from './joro/Robe'
import { Shadow } from './joro/Shadow'
import { Strike } from './joro/Strikes'
import { LowerCut, UpperCut } from './joro/Sunder'
import { Web } from './joro/Web'
import { Throat } from './Kitsune'
import { GLOW, NOTCH } from './NureOnna'
import { Face, FACES, type Expression, type FacePalette } from './parts/Face'
import { Hand, LEFT_CUFF, LEFT_CUFF_MOUTH, LEFT_HAND, LURE, NECK } from './TamamoNoMae'
import { Fingers, framesOf, Hair, HAND, HAND_FIT, lock, TORSO, wave } from './YukiOnna'

const AURA = [0.6, 0.45, 0.3, 0.15, 0]
const HEAD_TILT = [0, 0, -3, -10, -8]
// Expressão por faixa fora da isca: desdém, raiva, raiva, exaustão e olhos fechados.
const MOOD: Expression[] = ['smirk', 'fierce', 'fierce', 'weary', 'closed']
const JORO_FACE = { ...FACES[0], mole: true }
const JORO_PALETTE: FacePalette = { skin: '#F7E9E1', lid: '#C42C4A', iris: ['#F2C14E', '#A8641A'], lips: '#C0203C', blush: '#F07F92', brow: '#2A1A1E' }

// A partir da faixa LOOSE o obi se desata e cai e o kimono se abre da gola à barra, como quem afrouxou sem querer:
// mais aberto no peito (o vale e a face de dentro de cada seio, as golas cobrindo o resto) e fechando para baixo, só
// uma fresta na barriga e, na saia, a emenda, onde a pele escurece em pintas e termina numa borda serrilhada de placas
// de quitina que crescem sobre ela, em fileiras, até o cefalotórax.
const LOOSE = 3
const BELLY = 'M346 116C345.5 132 346.8 146 346.8 158C346.8 172 346.8 184 348.2 194H383.3C380.6 184 376.5 172 375.2 158C375.2 146 369.8 132 361.5 116Z'
const BELLY_EDGES = 'M346 116C345.5 132 346.8 146 346.8 158C346.8 172 346.8 184 348.2 194M361.5 116C369.8 132 375.2 146 375.2 158C376.5 172 380.6 184 383.3 194'
const JOIN = 'M348.2 192C345.5 210 344.1 228 345.5 250H394.1C395.4 228 390 210 383.3 192Z'
const JOIN_EDGES = 'M348.2 192C345.5 210 344.1 228 345.5 250M383.3 192C390 210 395.4 228 394.1 250'
const SEAM = 'M332 214L338 207L343 212L349 205L355 211L361 204L367 210L373 204L379 210L385 205L391 211L397 206L404 213V256H332Z'
const PLATES = 'M334 220Q344 213 354 220Q364 213 374 220Q384 213 394 220Q399 217 404 220M332 231Q342 225 352 231Q362 225 372 231Q382 225 392 231Q398 228 404 231M334 242Q344 236 354 242Q364 236 374 242Q384 236 394 242'
const PORES: Pt[] = [[348, 200], [356, 198], [364, 197], [372, 198], [380, 200], [352, 203], [368, 202], [377, 204]]
// Derrotada, o tronco de mulher se solta da aranha (joro/Sunder.tsx) e o sangue se empoça entre as duas metades.
const BLOOD = '#7A0A14'
const SPLATTER: Pt[] = [[286, 298], [300, 302], [392, 300], [408, 297], [322, 304], [376, 304]]
// Fora da isca a mão esquerda sai pela boca da manga de lá e pousa na frente da saia (a mão da Tamamo,
// virada com os dedos para baixo e para a frente e o punho escondido na manga).
const FAR_HAND = 'translate(413 233) rotate(-70) translate(-301 -150)'

// A cabeça da Tamamo-no-Mae é desenhada menor que o tronco da Yuki-onna: crescida 14% a partir do queixo e baixada até a
// gola, sem pescoço comprido.
const HEAD = 'translate(350 109) scale(1.14) translate(-350 -104)'
// Isca: com a vida quase cheia (acima de 87,5%, como a Tamamo-no-Mae) ela se mostra humana, sem patas, abdome nem
// teia, com o kimono descendo até o chão; só a sombra no chão tem patas. A mão direita segue estendida e a esquerda
// abre o lado esquerdo da gola, cuja borda puxada corta o seio pela metade.
// Pele por baixo da aba puxada, que a cobre até a borda e a revela ao girar.
const OPEN = 'M344 118C352 132 358 144 364 152L363 166C376 168 390 164 398 158L396 138C394 132 388 126 381 124C376 121 371 119 366 118Z'
// Os dois seios, simétricos ao esterno, para posição e proporção: o do lado de cá fica sob o kimono (só o volume no
// tecido aparece) e o outro, onde a gola se abre.
const BUST: Pt[] = [[343, 152], [380, 152]]
const BUST_R = 17.9
const LAPEL = 'M344 118C352 132 358 144 364 152'
const PULLED = 'M364 152C372 154 384 152 392 147C395 140 391 130 381 124'
const LINING = 'M364 152C372 154 384 152 392 147C395 140 391 130 381 124L385 122C396 130 399 142 395 150C386 158 372 160 362 157Z'
// Passa da borda de baixo e do lado de cá para o giro não abrir fresta junto ao obi.
const FLAP = 'M364 152C372 154 384 152 392 147C395 140 391 130 381 124L386 121L402 130L404 178L346 178L354 160Z'
// Aréola e mamilo, os mesmos na isca e na aranha, como os da Nure-onna: a aréola em degradê, pregas finas que irradiam
// do mamilo, as glândulas de Montgomery em volta (graus), a sombra do mamilo e o brilho no canto de cima.
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]
const PLEATS = Array.from({ length: 12 }, (_, i) => i * 30 + 9)
function Teat({ at: [x, y] }: { at: Pt }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx={x} cy={y} rx="6" ry="6" fill={def.url('areola-realista')} />
      {PLEATS.map((a) => (
        <path key={a} d={`M${pt(add([x, y], polar(2.8, a)))}L${pt(add([x, y], polar(3.4 + 1.6 * noise(a + x), a)))}`} stroke="#B86A68" strokeWidth={0.25} opacity={0.2} />
      ))}
      {GLANDS.map((a) => {
        const [gx, gy] = add([x, y], polar(4.9 + 0.8 * noise(a + x), a))
        return <circle key={a} cx={gx} cy={gy} r="0.32" fill="#C47C78" opacity={0.55} />
      })}
      <circle cx={x + 0.4} cy={y + 0.5} r="2.7" fill="#873c3f" opacity={0.3} />
      <circle cx={x} cy={y} r="2.5" fill={def.url('mamilo-realista')} />
      <path d={`M${num(x - 1.7)} ${num(y + 0.8)}Q${x} ${num(y + 1.9)} ${num(x + 1.7)} ${num(y + 0.8)}`} fill="none" stroke="#944345" strokeWidth={0.35} opacity={0.4} />
      <circle cx={x - 0.8} cy={y - 0.8} r="0.8" fill="#fad7d4" opacity={0.65} />
    </g>
  )
}
// Colo à mostra na isca (o tronco e o pescoço são os da Kitsune e da Nure-onna): a fúrcula, o rubor do colo e uma pinta
// junto ao seio; na aranha, as costelas e a luz no ventre. Sem luz e sombra na clavícula: coberta em parte pelo cabelo,
// elas viravam riscos soltos.
const MOLE: Pt = [372.4, 137.4]
const BELLY_RIBS = 'M348 170C350.4 171.4 353 172 355.4 171.8M374.6 170C372.4 171.6 370 172.2 367.6 172'

const sideLock = (i: number, amp: number, root: Pt, end: Pt, seed: number) => lock([
  root,
  [root[0] + 3, root[1] + 24],
  [end[0] - 2 + 2 * amp * wave(i, 1, seed * 0.1), end[1] - 24],
  [end[0] + 4 * amp * wave(i, 1, seed * 0.1 + 0.3), end[1]],
], 3.5, 5.5, 4, seed)

/**
 * Verdadeiro só por ms depois de on virar verdadeiro: marca uma passagem que anima uma vez. A troca é guardada no próprio
 * render, senão o estado novo aparece um quadro antes da animação; os golpes remontam a pose, então a passagem não pode
 * morar nela.
 */
function useTurnOn(on: boolean, ms: number) {
  const [was, setWas] = useState(on)
  const [fresh, setFresh] = useState(false)
  if (was !== on) {
    setWas(on)
    setFresh(on)
  }
  useEffect(() => {
    if (!fresh) return
    const timer = setTimeout(() => setFresh(false), ms)
    return () => clearTimeout(timer)
  }, [fresh, ms])
  return fresh
}

/**
 * Jorōgumo da batalha, alternativa ao dragão com o mesmo contrato: mulher de beleza sedutora cujo quadril vira o corpo de
 * uma aranha-jorō, diante da teia dourada, na cachoeira de Jōren (`JorenFalls`). As partes ficam em joro/: patas (Legs),
 * carapaça, abdome, kimono (Robe), obi, penteado (Coiffure), o que a aranha faz no rosto (Mask) e nas mãos (Hands), a teia
 * (Web) com quem mora nela (Guests), a sombra (Shadow) e os golpes (Strikes).
 *
 * Acima de 87,5% da vida ela é a isca: humana, de kimono até o chão, sem aranha nem teia (só a sombra tem patas), chamando
 * com a mão direita e abrindo a gola com a esquerda, no ciclo da Tamamo-no-Mae: cinco puxões com o seio balançando, a aba
 * escorrega, ela se assusta, segura, cora e fecha os olhos virando o rosto, e se recompõe com uma piscadela. Ao sair da
 * isca ela se revela: a saia cai em fumaça, as patas se desdobram, o abdome incha e a teia se tece.
 *
 * Cada ponto perdido (hits, de 12) deixa uma marca: ferida no abdome, rasgo no kimono, buraco na teia, mecha solta, veia de
 * quitina no rosto. A cada faixa os olhos a mais se abrem na testa, as unhas viram garras, o ouro e as cores se apagam e os
 * enfeites caem no chão: a flor (≤75%), uma pata e a barra da manga (≤50%), outra pata, o leque e o pente (≤25%).
 * Derrotada, o corpo desaba com as patas encolhidas, ela tomba para a frente e os filhotes partem no vento. Censurada
 * (censored), a isca fica de kimono fechado, sem gola puxada (só cora e pisca), e o kimono não se solta no peito com o
 * dano; derrotada, ela tomba inteira, sem se partir ao meio nem sangrar.
 */
export function Jorogumo({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  // Pontos já perdidos numa escala de 12: cada um deixa uma marca nova no corpo de aranha.
  const hits = Math.round((1 - hp / max) * 12)
  const lure = hp > max * LURE
  // lure é o disfarce humano; bare, a gola puxada da isca; loose, o kimono aberto no peito a partir de LOOSE.
  const bare = lure && !censored
  const loose = s >= LOOSE && !censored
  // Derrotada sem censura, o tronco se solta da aranha e as duas metades sangram; censurada, ela tomba inteira.
  const torn = s === 4 && !censored
  // Ao sair da isca ela se revela uma vez (Jorogumo.css): a saia de mulher cai em fumaça, as patas se desdobram do quadril,
  // o abdome incha, a teia se tece e o corpo de aranha a ergue. Na faixa LOOSE o kimono se abre uma vez e fica aberto
  // (censurada, fica fechado).
  const reveal = useTurnOn(!lure, 3000)
  const opening = useTurnOn(loose, 1700)
  const amp = AMPLITUDE[s]
  const skin = SKIN[s]
  const face = { ...JORO_PALETTE, skin }
  const yellow = YELLOW[s]
  const dur = `${CYCLE[s] * 2}s`
  const art = useMemo(() => ({
    near: framesOf(amp, (i) => sideLock(i, amp, [374, 80], [370, 128], 3)),
    far: framesOf(amp, (i) => sideLock(i, amp, [340, 74], [335, 116], 5)),
  }), [amp])
  const motion = { '--amp': amp, '--cycle': `${CYCLE[s]}s` } as CSSProperties

  return (
    <DefsScope.Provider value={scope}>
      <svg className={`joro s${s} ${s === 4 ? 'dead' : ''} ${torn ? 'torn' : ''} ${reveal ? 'reveal' : ''} ${opening ? 'opening' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Jorōgumo com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('joro-smoke')}>
            <stop offset="0" stopColor="#E9DDF6" stopOpacity={0.95} />
            <stop offset=".55" stopColor="#7A4FA3" stopOpacity={0.6} />
            <stop offset="1" stopColor="#3A2452" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('joro-flash')}>
            <stop offset="0" stopColor="#FFF4D0" stopOpacity={1} />
            <stop offset=".4" stopColor="#F3C85A" stopOpacity={0.7} />
            <stop offset="1" stopColor="#8E4FC2" stopOpacity={0} />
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
          <radialGradient id={def.id('joro-blush')}>
            <stop offset="0" stopColor="#F08A8E" stopOpacity={0.28} />
            <stop offset="1" stopColor="#F08A8E" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('joro-aura')}>
            <stop offset="0" stopColor="#F3C85A" stopOpacity={0.4} />
            <stop offset=".5" stopColor="#8E4FC2" stopOpacity={0.14} />
            <stop offset="1" stopColor="#8E4FC2" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('joro-join')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4A3550" stopOpacity={0} />
            <stop offset=".22" stopColor="#4A3550" stopOpacity={0.5} />
          </linearGradient>
          <clipPath id={def.id('joro-join-clip')}><path d={JOIN} /></clipPath>
          <clipPath id={def.id('joro-belly-clip')}><path d={BELLY} /></clipPath>
          {/* Continua a sombra da base do pescoço na pele da abertura, para não marcar uma emenda. */}
          <linearGradient id={def.id('joro-neck-fade')} gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="134">
            <stop offset="0" stopColor="#8A5E62" stopOpacity={0.2} />
            <stop offset="1" stopColor="#8A5E62" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('joro-belly')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8A5E62" stopOpacity={0.22} />
            <stop offset=".45" stopColor="#8A5E62" stopOpacity={0} />
            <stop offset="1" stopColor="#8A5E62" stopOpacity={0.18} />
          </linearGradient>
          <linearGradient id={def.id('joro-obi')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F7DE8A" />
            <stop offset=".5" stopColor="#D9A93A" />
            <stop offset="1" stopColor="#9C6F1E" />
          </linearGradient>
          <radialGradient id={def.id('joro-highlight')}>
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.75} />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('joro-bust')} cy="0.2" r="0.85">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
            <stop offset="0.3" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="0.65" stopColor="#A86A5E" stopOpacity={0} />
            <stop offset="1" stopColor="#A86A5E" stopOpacity={0.32} />
          </radialGradient>
          <radialGradient id={def.id('joro-gloss')} cx=".35" cy=".3" r=".75">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
            <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.45} />
          </radialGradient>
          <linearGradient id={def.id('joro-silk')} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#FFF4D0" stopOpacity={0.95} />
            <stop offset="1" stopColor="#F3D27A" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id={def.id('joro-gold-silk')} gradientUnits="userSpaceOnUse" x1="230" y1="240" x2="570" y2="0">
            <stop offset="0" stopColor="#B8954A" />
            <stop offset=".5" stopColor="#EFD48C" />
            <stop offset="1" stopColor="#FFF6DA" />
          </linearGradient>
          <linearGradient id={def.id('joro-bekko')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F2C56A" />
            <stop offset=".5" stopColor="#B0641C" />
            <stop offset="1" stopColor="#5E2A0A" />
          </linearGradient>
          <radialGradient id={def.id('joro-eye')} cx=".6" cy=".35" r=".8">
            <stop offset="0" stopColor="#FF6A4A" />
            <stop offset=".4" stopColor="#C40E22" />
            <stop offset="1" stopColor="#38020A" />
          </radialGradient>
          <radialGradient id={def.id('joro-eye-dead')}>
            <stop offset="0" stopColor="#5A4448" />
            <stop offset="1" stopColor="#1E1216" />
          </radialGradient>
          <radialGradient id={def.id('joro-eye-glow')}>
            <stop offset="0" stopColor="#FF3A3A" stopOpacity={0.6} />
            <stop offset="1" stopColor="#FF3A3A" stopOpacity={0} />
          </radialGradient>
          <RobeDefs s={s} />
          <radialGradient id={def.id('joro-shade')}>
            <stop offset="0" stopColor="#04050B" stopOpacity={0.62} />
            <stop offset=".55" stopColor="#04050B" stopOpacity={0.3} />
            <stop offset="1" stopColor="#04050B" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('joro-clearing')}>
            <stop offset="0" stopColor="#9FB2DC" stopOpacity={0.5} />
            <stop offset=".6" stopColor="#8296C4" stopOpacity={0.26} />
            <stop offset="1" stopColor="#8296C4" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('joro-fingertip')}>
            <stop offset="0" stopColor="#2A1420" />
            <stop offset="1" stopColor="#2A1420" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('joro-strand')} gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="236">
            <stop offset="0" stopColor="#FFF1C8" stopOpacity={0.95} />
            <stop offset="1" stopColor="#F3D27A" stopOpacity={0} />
          </linearGradient>
          <clipPath id={def.id('joro-open-clip')}><path d={OPEN} /></clipPath>
          <clipPath id={def.id('joro-torso-clip')}><path d={TORSO} /></clipPath>
          {/* Derrotada, ela desaba: o que passa do chão não aparece. */}
          <clipPath id={def.id('joro-ground')}><rect width="680" height="302" /></clipPath>
        </defs>

        <JorenFalls s={s} lure={lure} event={event} />
        <circle cx="380" cy="140" r="190" fill={def.url('joro-aura')} opacity={AURA[s]} />
        {!lure && (
          <g clipPath={def.url('joro-ground')} opacity={GOLD[s] * 0.5 + 0.5}>
            <Web hits={hits} s={s} />
            <Guests s={s} />
          </g>
        )}

        <Shadow lure={lure} down={s === 4} />

        {!lure && <LostLegs side="far" s={s} />}

        {torn && <ellipse className="joro-pool" cx="344" cy="299" rx="86" ry="6" fill={BLOOD} opacity={0.9} />}
        {!lure && <HemoPools s={s} hits={hits} />}

        <g clipPath={def.url('joro-ground')}>
          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
            <g className="joro-pose">
              <g className="joro-body">
                {!lure && (
                  <g>
                    <Legs side="far" s={s} />
                    <Abdomen s={s} hits={hits} />
                    <Drops s={s} hits={hits} />
                    <Carapace s={s} />
                  </g>
                )}

                {lure ? (
                  <g>
                    <LureSkirt s={s} />
                  </g>
                ) : (
                  <g>
                    <Skirt s={s} hits={hits} />
                    {loose && (
                      <g className="joro-open">
                        <g clipPath={def.url('joro-join-clip')}>
                          <path d={JOIN} fill={skin} />
                          <path d="M330 192H406V214H330Z" fill={def.url('joro-join')} />
                          <path d="M365 192C365 196 365 200 365 202" fill="none" stroke="#8A5E62" strokeWidth={0.6} opacity={0.35} />
                          {PORES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.7 + (k % 3) * 0.3} fill="#2E2238" opacity={0.6} />)}
                          <path d={SEAM} fill={CHITIN.base} />
                          <path d={SEAM} fill={def.url('joro-gloss')} opacity={0.6} />
                          <path d="M332 214L338 207L343 212L349 205L355 211L361 204L367 210L373 204L379 210L385 205L391 211L397 206L404 213" fill="none" stroke="#8A93AC" strokeWidth={0.7} />
                          <path d={PLATES} fill="none" stroke="#6C7894" strokeWidth={0.8} />
                          <path d="M332 224Q368 218 404 224L404 228Q368 222 332 228Z" fill={yellow} opacity={0.75} />
                        </g>
                        <path d={JOIN_EDGES} fill="none" stroke={RED} strokeWidth={2.6} />
                        <path d={JOIN_EDGES} fill="none" stroke="#E3B54A" strokeWidth={0.7} opacity={GOLD[s]} transform="translate(0 -1)" />
                      </g>
                    )}
                    {torn && <LowerCut />}
                    <Legs side="near" s={s} />
                  </g>
                )}

                {reveal && (
                  <g>
                    <g className="joro-shed"><LureSkirt s={0} /></g>
                    <circle className="joro-flash" cx="372" cy="250" r="110" fill={def.url('joro-flash')} />
                    {[[318, 270], [346, 250], [372, 240], [400, 252], [428, 270], [336, 292], [372, 296], [410, 292]].map(([cx, cy], k) => (
                      <circle key={k} className="joro-smoke" cx={cx} cy={cy} r="26" fill={def.url('joro-smoke')} style={{ animationDelay: `${k * 0.07}s` }} />
                    ))}
                  </g>
                )}
                <g className="joro-upper">
                  <g className="joro-far-sleeve">
                    {!bare && <g transform={FAR_HAND}><Hand skin={skin} nail={RED} /><Claws hand="far" s={s} lure={lure} /></g>}
                    <FarSleeve s={s} hits={hits} />
                  </g>

                  <g className={lure ? 'joro-head joro-coy' : 'joro-head'} style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                    <g transform={HEAD}>
                      <Hair frames={art.far} dur={dur} />
                      <Nape />
                    </g>
                  </g>
                  <path d={NECK} fill={skin} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.5} />
                  <path d="M344 112C350 116 358 117 364 112L364 124H343Z" fill="#8A5E62" opacity={0.2} />
                  <Throat />
                  <Bodice s={s} hits={hits} closed={!bare && !loose} />
                  {loose && (
                    <g className="joro-open">
                      <path d={BELLY} fill={skin} />
                      <path d={BELLY} fill={def.url('joro-belly')} />
                      <path d={BELLY} fill={def.url('joro-neck-fade')} />
                      <g clipPath={def.url('joro-belly-clip')}>
                        {BUST.map(([x, y]) => (
                          <g key={x}>
                            <circle cx={x} cy={y} r={BUST_R} fill={def.url('joro-bust')} />
                            <path d={`M${x - BUST_R} ${y + 2}A${BUST_R} ${BUST_R} 0 0 0 ${x + BUST_R} ${y + 2}`} fill="none" stroke="#8A5E62" strokeWidth={0.7} opacity={0.45} />
                            <ellipse cx={x - 2} cy={y - 6} rx="8" ry="4.6" fill={def.url('joro-highlight')} opacity={0.5} />
                            <Teat at={[x, y + BUST_R * 0.2]} />
                          </g>
                        ))}
                        <path d="M361 140C361 146 361 152 362 158" fill="none" stroke="#8A5E62" strokeWidth={0.9} opacity={0.3} />
                      </g>
                      <path d="M361 162C363 170 364 176 365 180" fill="none" stroke="#8A5E62" strokeWidth={0.6} opacity={0.35} />
                      <path d={BELLY_RIBS} fill="none" stroke="#8A5E62" strokeWidth={0.6} strokeLinecap="round" opacity={0.25} />
                      <ellipse cx="364" cy="176" rx="4" ry="7" fill={GLOW} opacity={0.16} />
                      {/* Umbigo: covinha suave, fenda curta com a dobra de cima fazendo sombra e luz na borda de baixo. */}
                      <ellipse cx="365" cy="184.4" rx="2.8" ry="3.4" fill="#8A5E62" opacity={0.12} />
                      <path d="M364.5 182.6C364 183.8 364.2 185.2 365 186C365.8 185.2 366 183.8 365.5 182.6C365.2 182.3 364.8 182.3 364.5 182.6Z" fill="#6E4248" opacity={0.5} />
                      <path d="M363.2 182.8C364 181.9 366 181.9 366.8 182.8" fill="none" stroke="#6E4248" strokeWidth={0.5} opacity={0.35} />
                      <path d="M363.8 186.8C364.5 187.4 365.5 187.4 366.2 186.8" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.3} />
                      <path d={BELLY_EDGES} fill="none" stroke={RED} strokeWidth={3} />
                      <path d={BELLY_EDGES} fill="none" stroke="#E3B54A" strokeWidth={0.7} opacity={GOLD[s]} transform="translate(0 -1)" />
                    </g>
                  )}
                  {bare ? (
                    <g>
                      <g clipPath={def.url('joro-torso-clip')}>
                        <g className="joro-jiggle">
                          <ellipse cx={BUST[0][0] - 3} cy={BUST[0][1] - 5} rx="8.5" ry="4" fill="#B795E8" opacity={0.14} />
                          <path d={`M${BUST[0][0] - BUST_R} ${BUST[0][1] + 2}A${BUST_R} ${BUST_R} 0 0 0 ${BUST[0][0] + BUST_R} ${BUST[0][1] + 2}`} fill="none" stroke="#000000" strokeWidth={0.9} opacity={0.25} />
                          {/* <g id="mamilo-direito">
                            <circle cx={BUST[0][0]} cy={BUST[0][1] + BUST_R * 0.2} r="6" fill="#d99b82" />
                            <circle cx={BUST[0][0]} cy={BUST[0][1] + BUST_R * 0.2} r="2.5" fill="#b56e54" />
                          </g> */}
                        </g>
                      </g>
                      <path d={OPEN} fill={skin} />
                      <g clipPath={def.url('joro-open-clip')}>
                        <g className="joro-jiggle">
                          {BUST.map(([x, y]) => (
                            <g key={x}>
                              <circle cx={x} cy={y} r={BUST_R} fill={def.url('joro-bust')} />
                              <ellipse cx={x + 1} cy={y + 12} rx="16" ry="6.5" fill="#A86A5E" opacity={0.26} />
                              <ellipse cx={x + 14} cy={y + 1} rx="7" ry="15" fill="#A86A5E" opacity={0.2} />
                              <path d={`M${x - 17} ${y - 2}Q${x - 15} ${y + 14} ${x} ${y + 17}`} fill="none" stroke="#A86A5E" strokeWidth={0.9} strokeLinecap="round" opacity={0.4} />
                              {/* Só o quarto de cima, junto ao vale, ganha contorno: o resto vem da sombra, sem virar bola. */}
                              <path d={`M${x - 17.5} ${y + 1}C${x - 17} ${y - 8} ${x - 12} ${y - 15} ${x - 4} ${y - 17.5}`} fill="none" stroke="#A86A5E" strokeWidth={1.1} strokeLinecap="round" opacity={0.35} />
                              <ellipse cx={x - 2} cy={y - 4} rx="9" ry="6" fill={def.url('joro-highlight')} opacity={0.7} />
                              <ellipse cx={x + 7} cy={y - 10} rx="7" ry="3.4" fill={def.url('joro-highlight')} opacity={0.6} />
                              {/* <g id="mamilo-esquerdo">
                                <circle cx={x} cy={y + BUST_R * 0.2} r="6" fill="#d99b82" />
                                <circle cx={x} cy={y + BUST_R * 0.2} r="2.5" fill="#b56e54" />
                              </g> */}
                              <Teat at={[x, y + BUST_R * 0.2]} />
                            </g>
                          ))}
                          {/* Vale entre os seios e a sombra que a gola projeta na pele: dão volume ao seio à mostra. */}
                          <path d="M361.5 138C362.5 146 362.5 156 362 166" fill="none" stroke="#A86A5E" strokeWidth={4} strokeLinecap="round" opacity={0.12} />
                          <path d="M361.5 140C362.3 147 362.3 156 362 164" fill="none" stroke="#A86A5E" strokeWidth={1} strokeLinecap="round" opacity={0.45} />
                          <path d={LAPEL} fill="none" stroke="#5A3A40" strokeWidth={3} opacity={0.14} transform="translate(1.5 0)" />
                        </g>
                      </g>
                      <path d="M358 124Q368 121.6 382 123.6" fill="none" stroke="#C99A8E" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
                      <g clipPath={def.url('joro-open-clip')} fill="none" strokeLinecap="round">
                        <path d={NOTCH} fill="#A86A5E" opacity={0.3} />
                        <ellipse cx="366" cy="138" rx="16" ry="9" fill={def.url('joro-blush')} />
                        <circle cx={MOLE[0]} cy={MOLE[1]} r="0.6" fill="#5A3A34" opacity={0.75} />
                      </g>
                      {/* A aba puxada gira no ombro: a cada puxão abre um pouco; na sexta escorrega além da mão. Aba e mão balançam
                          junto com o seio, que elas seguram. */}
                      <g clipPath={def.url('joro-torso-clip')}>
                        <g className="joro-bounce">
                          <g className="joro-collar">
                            <Silk d={FLAP} s={s} light="joro-falls-light" />
                            <path d={LINING} fill={RED} stroke={EDGE} strokeWidth={0.5} />
                            <path d={PULLED} fill="none" stroke="#E3B54A" strokeWidth={0.9} opacity={GOLD[s]} transform="translate(0 3)" />
                          </g>
                        </g>
                      </g>
                      <path d={LAPEL} fill="none" stroke={RED} strokeWidth={3.4} />
                      <path d={LAPEL} fill="none" stroke="#E3B54A" strokeWidth={0.9} opacity={GOLD[s]} transform="translate(-3 1)" />
                    </g>
                  ) : (
                    !loose && <Collars s={s} />
                  )}
                  {!loose && <Obi s={s} />}
                  {torn && <UpperCut />}
                  {bare && (
                    <g className="joro-bounce">
                      <g className="joro-collar joro-grip">
                        <g transform="translate(8 -2)">
                          <Silk d={LEFT_CUFF} s={s} light="joro-hang" />
                          <path d={LEFT_CUFF_MOUTH} stroke={RED} strokeWidth={2.2} strokeLinecap="round" />
                          <g transform={LEFT_HAND}><Hand skin={skin} nail={RED} /></g>
                        </g>
                      </g>
                    </g>
                  )}

                  <g className={lure ? 'joro-head joro-coy' : 'joro-head'} style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                    <g transform={HEAD}>
                      <Bun s={s} hits={hits} />
                      <Hair frames={art.near} dur={dur} />
                      {/* Rosto moe padrão, com a pinta da sedutora: na isca, de olhar pesado e de canto, o ciclo de 24 s
                          passa por susto, vergonha, lábio mordido e piscadela; fora dela a expressão segue a faixa, e golpe
                          e ataque mostram dor e grito. */}
                      <Face shape={JORO_FACE} palette={face} expression={lure ? 'sultry' : MOOD[s]} id="joro-face" />
                      {lure && (
                        <g>
                          {bare && <g className="face-gasp"><Face shape={JORO_FACE} palette={face} expression="gasp" id="joro-gasp" /></g>}
                          <g className="face-shy"><Face shape={JORO_FACE} palette={face} expression="shy" id="joro-shy" /></g>
                          {bare && <g className="face-smirk"><Face shape={JORO_FACE} palette={face} expression="bite" id="joro-smirk" /></g>}
                          <g className="face-wink"><Face shape={JORO_FACE} palette={face} expression="wink" id="joro-wink" /></g>
                        </g>
                      )}
                      {s < 4 && (
                        <g>
                          <g className="face-react face-hurt"><Face shape={JORO_FACE} palette={face} expression="pain" id="joro-hurt" /></g>
                          <g className="face-react face-shout"><Face shape={JORO_FACE} palette={face} expression="shout" id="joro-shout" /></g>
                        </g>
                      )}
                      {!lure && <Mask s={s} hits={hits} />}

                      <Fringe s={s} />
                      {!lure && <LooseStrands hits={hits} fallen={s === 4} />}
                    </g>
                  </g>

                  <g className="joro-arm">
                    <g transform={HAND_FIT}>
                      <path d={HAND} fill={skin} stroke="#9C8176" strokeWidth={0.6} strokeOpacity={0.6} />
                      <Fingers tone="#B08A80" nail={RED} />
                      <Claws hand="near" s={s} lure={lure} />
                      {s < 4 && <Spinning helper={s < 3} />}
                    </g>
                    <g className="joro-arm-cloth"><NearSleeve s={s} hits={hits} /></g>
                  </g>
                </g>
              </g>
            </g>

            <Strike event={event} human={lure} />
          </g>
        </g>
        {s === 4 && <Settle />}
        {!lure && <LostLegs side="near" s={s} />}
        {torn && SPLATTER.map(([x, y], k) => <ellipse key={k} className="joro-pool" cx={x} cy={y} rx={2 + (k % 3)} ry={1 + (k % 2) * 0.5} fill={BLOOD} />)}
        {loose && (
          <g className="joro-obi-fall">
            <FallenObi s={s} />
          </g>
        )}
        {!lure && <FallenPins s={s} />}
        {s >= 2 && <Scrap at={[312, 304]} />}
        {s === 4 && <Farewell />}
        <JorenFront s={s} lure={lure} />
      </svg>
    </DefsScope.Provider>
  )
}
