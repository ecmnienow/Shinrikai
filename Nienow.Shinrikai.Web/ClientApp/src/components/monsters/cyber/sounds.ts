import { audio, connect, crackle, duck, filterOf, fm, gainOf, loopOf, metal, noise, noiseSource, preload, sample, thump, tone } from '../../sound'

// Sons do dragão cibernético e de Keihin. at: segundos a partir de agora; pan: -1 (esquerda) a 1. A cabeça fica à
// esquerda do quadro (x ≈ 166 de 680), a torreta no meio e o flare à direita.
const HEAD = -0.45
export const panOf = (x: number) => x / 340 - 1

/**
 * As gravações (public/sounds/<nome>.ogg), todas em domínio público (CC0), do Freesound: título, autor e número. Salvo as
 * marcadas com *, foram recortadas e niveladas: o trecho mais alto de cada uma fica em -10 dB RMS.
 */
const FILES = [
  'arcs', // sete arcos a cada 0,6 s: "Electricity Sound", NachtmahrTV (556717); "Welding_Electric Sparks", weaveofkev (396240)
  'arm-motor', // * "Electric motor engine start stop", kentspublicdomain (476943); firme de 0,1 a 5 s, depois para
  'arm-turret', // * "Tank Turret Rotate", KieranKeegan (418881); um giro de 1,1 s que para no fim, 11 dB mais baixo
  'boom-1', // "explosion_big_02", derplayer (587193)
  'boom-2', // "explosion_big_01", derplayer (587194)
  'boom-far', // "Huge Explosion Part 3 - Long Crash", bevibeldesign (366086)
  'boom-rubble', // "Explosion and Rubble/Debris" (132929); de 3 s em diante, só os destroços
  'crush-boom', // * "dumpster 1", Logicogonist (812069); o oco grave de uma caçamba vazia
  'crush-car', // "Car body crushed by machine", craigsmith (675480); a chapa amassa a partir de 0,15 s
  'fire', // laço: "Fire Burning Loop", midimagician (249418)
  'flamethrower', // * "Blast + Flamethrower cooldown", Breviceps (447941); estouro em 50 ms, jato de ~1 s, cauda até 1,8 s
  'groan', // "Metallic Groan", hinchinbrook (496836)
  'heli', // laço: "UH-60 Black Hawk Helicopter Hover Loop 1", qubodup (854493)
  'hit-crash', // "Large hard metal crash; optical", craigsmith (675462)
  'hit-tank', // três batidas a cada 0,7 s: "Debris Falling on Tank 1", Richard27 (530209)
  'hit-thud', // "Heavy Metal Thud on Ground", 7of9Designs (640204)
  'jaw-close', // * "single big impact, industrial press", vestibule-door (668993); o golpe cai em 0,3 s
  'laser-charge', // "Laser Charge Up (Stronger)", magnuswaker (592573)
  'laser-shot', // "Ion Cannon", qubodup (814049)
  'mech-step-1', // * "mech_step_001", pgi (211957)
  'mech-step-2', // * "mech_step_002", pgi (213041); zumbe depois de 0,5 s
  'metal-drops', // doze quedas a cada 0,7 s: "Toolbox_Metal_Drop", Nox_Sound (556648); "Dropping Metal on Concrete" (383458)
  'power-down', // "Machine Shutdown", Qvantor (886830)
  'roar-dragon', // "Dragon Roar", qubodup (442964)
  'roar-robot', // "Robotic Monster Roar", ItsThatRoboGuy (528772)
  'robot-steps', // * "Heavy Robot Footsteps", Artem_Zaitsev (837389); onze pisadas isoladas por silêncio
  'siren', // laço: "air_raid.R", torn.rugged.audio.35 (45933); um lamento de 5,2 s
  'splash', // "Big Water Splash", qubodup (442773)
  'steam', // "Large burst of steam", craigsmith (675574)
  'turbine', // laço: "Idle F-22 Jet Plane", qubodup (187734)
  'wreck', // "Large Metal Vehicle Crashes", craigsmith (487143)
]
/** Decodifica as gravações de antemão, para o primeiro som de cada não sair mudo. */
export const warmUp = () => FILES.forEach(preload)

type Play = Parameters<typeof sample>[1]

// Sorteia de 0 a n - 1 sem repetir o último daquele nome: o mesmo som duas vezes seguidas denuncia a gravação.
const last = new Map<string, number>()
function pick(name: string, n: number) {
  let k = Math.floor(Math.random() * n)
  if (k === last.get(name)) k = (k + 1) % n
  last.set(name, k)
  return k
}
// Um dos n trechos de uma gravação que os traz a cada grid segundos.
const take = (name: string, n: number, grid: number, o: Play) =>
  sample(name, { ...o, offset: pick(name, n) * grid, dur: Math.min(o.dur ?? Infinity, (grid - 0.02) / (o.rate ?? 1)) })

// Arco elétrico: de um estalo a uma descarga de meio segundo.
const arc = (at: number, gain: number, pan = 0, rate = 1) => take('arcs', 7, 0.6, { at, gain: gain * 2, pan, rate: rate * (0.85 + Math.random() * 0.3), wet: 0.2 })

// Fogo queimando por dur segundos (até 6 / rate), nascendo e morrendo aos poucos.
const burn = (at: number, dur: number, gain: number, pan: number) =>
  sample('fire', { at, dur, rate: 0.85, gain, pan, wet: 0.2, attack: 0.5, fade: dur * 0.6, muffle: 4000 })

// Massa por baixo das gravações, que sozinhas soam a máquina de porte humano: o grave abafado de algo de várias
// toneladas se mexendo. size (0 a 1) é o quanto.
const mass = (at: number, dur: number, size: number, pan: number) =>
  noise({ at, color: 'brown', filter: 'lowpass', from: 140, q: 1.2, dur, attack: Math.min(0.15, dur / 3), hold: dur / 3, gain: 0.35 * size, pan, wet: 0.35 })

/**
 * O motor elétrico grande e engrenado num trecho sorteado da parte em que ele roda firme: todas as juntas usam ele, cada
 * uma no seu giro, para o corpo soar uma máquina só. rate e rateTo: o giro no começo e no fim (subindo, o motor força;
 * cedendo, perde giro).
 */
const motor = (at: number, dur: number, { rate = 0.7, rateTo, gain = 0.25, pan = 0 }: { rate?: number; rateTo?: number; gain?: number; pan?: number } = {}) =>
  sample('arm-motor', { at, offset: 0.3 + Math.random() * (4.3 - dur), dur, rate, rateTo, gain, pan, wet: 0.3, attack: Math.min(0.1, dur / 3), fade: Math.min(0.25, dur / 3), muffle: 2200 })

// ——— Partida ———

/** Relé da bateria fechando com um arco e o motor de partida ganhando giro. */
export function boot(at = 0) {
  sample('hit-thud', { at, rate: 1.1, gain: 0.3, wet: 0.3 })
  arc(at + 0.02, 0.3)
  sample('arm-motor', { at: at + 0.1, dur: 1.3, rate: 0.35, rateTo: 0.8, gain: 0.3, wet: 0.3, fade: 0.4, muffle: 2200 })
  mass(at + 0.1, 1.3, 0.6, 0)
}

/** Bipe do console (起動): dois parciais, abafado como alto-falante pequeno. */
export function beep(at = 0, from = 1320) {
  tone({ at, from, dur: 0.1, gain: 0.02, filter: ['lowpass', 2500], pan: -0.3, wet: 0.15 })
  tone({ at, from: from * 2, dur: 0.06, gain: 0.006, pan: -0.3 })
}

/** Bomba hidráulica enchendo o acumulador, com o manômetro subindo (cyber-pressure, 0,9 s), e a válvula aliviando no fim. */
export function pump(at = 0) {
  motor(at, 0.95, { rate: 0.6, rateTo: 1.05, gain: 0.25 })
  sample('steam', { at: at + 0.85, offset: 1, dur: 0.45, rate: 1.2, gain: 0.12, wet: 0.3, attack: 0.01, fade: 0.35 })
}

/** Neon despertando: o reator estala, pisca (70% a 84% do cyber-wake de 1 s) e o transformador zumbe. */
export function neon(at = 0) {
  ;[0.7, 0.78, 0.84].forEach((dt) => arc(at + dt, 0.12))
  fm({ at: at + 0.9, from: 120, ratio: 1, index: 200, dur: 0.7, attack: 0.05, hold: 0.3, gain: 0.02, filter: ['bandpass', 1200, 1.5], drive: 2 })
}

/** Plugue saltando do conector com a faísca (cyber-burst na doca). */
export function plug(at = 0) {
  take('metal-drops', 12, 0.7, { at, rate: 1.1, gain: 0.2, wet: 0.3 })
  arc(at, 0.35)
}

/** Talha recolhendo os cabos (cyber-unplug, 0,9 s): o motor e a catraca. */
export function winch(at = 0) {
  motor(at, 0.95, { rate: 0.85, rateTo: 1.05, gain: 0.25 })
  for (let k = 0; k < 9; k++) metal({ at: at + k * 0.1, f0: 420, decay: 0.05, gain: 0.004, modes: 8 })
}

/** Cabo que cai no concreto molhado (fim do cyber-drop). */
export function cableFlop(at = 0) {
  sample('hit-thud', { at, rate: 1.3, gain: 0.15, wet: 0.2 })
  noise({ at, color: 'pink', filter: 'lowpass', from: 900, dur: 0.2, gain: 0.1 })
}

// ——— Servos, passos e postura ———

/** Atuador de uma junta: o motor erguendo (up, ganha giro) ou cedendo (perde giro) dur segundos, e o batente no fim. */
export function servo(at = 0, dur = 0.4, up = true, pan = 0) {
  motor(at, dur + 0.1, up ? { rate: 0.55, rateTo: 0.7, pan } : { rate: 0.6, rateTo: 0.45, pan })
  mass(at, dur + 0.2, 0.6, pan)
  metal({ at: at + dur * 0.95, f0: 110, decay: 0.2, gain: 0.03, modes: 14, damp: 0.4, hard: 0.006, pan, wet: 0.3 })
}

/** Tranco de calibração de uma junta (cyber-calibrate): um toque curto do motor e o batente. */
export function tick(at = 0, pan = 0) {
  motor(at, 0.14, { rate: 0.75, gain: 0.3, pan })
  metal({ at: at + 0.12, f0: 160, decay: 0.12, gain: 0.03, modes: 12, damp: 0.5, hard: 0.005, pan })
}

// Passos gravados: arquivo, início, duração e o ganho que iguala o volume deles.
type Step = [string, number, number, number]
const STEPS: Step[] = [
  ['mech-step-1', 0, 1.1, 0.35],
  ['mech-step-2', 0, 0.5, 0.64],
  ...[0.34, 1.6, 2.97, 4.42, 5.78, 7.16, 8.52, 9.9, 11.27, 12.6, 13.96].map((t): Step => ['robot-steps', t - 0.01, 0.8, 1]),
]

/**
 * Pata de várias toneladas pousando: uma das treze pisadas gravadas, tocada bem mais grave e sem os agudos, que dão o
 * tamanho; por baixo, o impacto que se sente no peito e o chão tremendo um instante, com a cauda de um galpão grande.
 * weight (0 a 1) é o peso que ela leva; as de lá soam mais baixas e longe.
 */
export function stomp(at = 0, weight = 1, pan = 0) {
  const [name, offset, dur, gain] = STEPS[pick('step', STEPS.length)]
  const wet = 0.3 + (1 - weight) * 0.3
  sample(name, { at, offset, dur: dur * 1.3, gain: gain * weight * 0.3, pan, wet, rate: 0.7 + Math.random() * 0.08, fade: 0.3, muffle: weight < 0.5 ? 700 : 2600 })
  tone({ at, from: 42, to: 30, dur: 0.5, gain: 0.2 * weight, pan, filter: ['lowpass', 100] })
  noise({ at, color: 'brown', filter: 'lowpass', from: 90, q: 1.2, dur: 0.9, attack: 0.02, gain: 0.45 * weight, pan, wet })
}

/**
 * Corpo subindo nos pistões (cyber-stand, 0,8 s): o motor ganhando giro sob a carga, a massa subindo e, no fim, a trava
 * batendo como prensa.
 */
export function lift(at = 0) {
  motor(at, 0.85, { rate: 0.42, rateTo: 0.68, gain: 0.35 })
  mass(at, 1, 1, 0)
  sample('jaw-close', { at: at + 0.8, offset: 0.27, rate: 0.65, gain: 0.8, wet: 0.4, attack: 0.002, fade: 0.25, muffle: 2500 })
}

/** De pé: o olho acende com o sinal de pronto. */
export function online(at = 0) {
  tone({ at, from: 1320, dur: 0.25, gain: 0.022, pan: HEAD, wet: 0.3 })
  tone({ at: at + 0.12, from: 1980, dur: 0.5, gain: 0.018, pan: HEAD, wet: 0.3 })
}

// ——— Combate ———

/**
 * Golpe que acerta: a pancada no casco (um tanque de aço, mais grave), a chapa amassando, o peso por baixo, o
 * curto-circuito por dentro e o motor do pescoço forçando no tranco.
 */
export function clang(at = 0) {
  take('hit-tank', 3, 0.7, { at, rate: 0.6 + Math.random() * 0.08, gain: 0.55, wet: 0.35, muffle: 4500 })
  sample('hit-crash', { at: at + 0.02, rate: 0.75, gain: 0.45, wet: 0.35, muffle: 5000 })
  sample('hit-thud', { at, rate: 0.6, gain: 0.5, wet: 0.2 })
  arc(at + 0.12, 0.3)
  motor(at + 0.1, 0.5, { rate: 0.95, rateTo: 0.6, gain: 0.2, pan: HEAD })
  duck(0.5, 1, at)
}

/** Ataque: o rugido de máquina e, por baixo, o de bicho, os dois mais graves que as gravações, com o peito roncando junto. */
export function roar(at = 0, pan = HEAD) {
  const rate = 0.72 + Math.random() * 0.08
  sample('roar-robot', { at, rate, gain: 0.6, pan, wet: 0.4, fade: 0.4 })
  sample('roar-dragon', { at, rate: rate * 0.85, gain: 0.4, pan, wet: 0.5, fade: 0.8 })
  mass(at, 1.8, 0.8, pan)
  duck(0.3, 1.2, at)
}

/** Mandíbula abrindo (de 1 a 1,25 s do ciclo da baforada): a trava soltando, um estalo grave, e o motor dela, curto. */
export function jaw(at = 0, pan = HEAD) {
  metal({ at, f0: 140, decay: 0.15, gain: 0.03, modes: 14, damp: 0.5, hard: 0.005, pan, wet: 0.3 })
  motor(at + 0.02, 0.3, { rate: 0.6, rateTo: 0.72, gain: 0.2, pan })
}

/**
 * Mandíbula fechando (de 2,3 a 2,6 s): o motor puxando e, no fim, as mandíbulas se encontrando num baque grave e
 * abafado, como peças maciças que assentam (o golpe de prensa soava exagerado para um gesto tão pequeno).
 */
export function jawShut(at = 0, pan = HEAD) {
  motor(at, 0.3, { rate: 0.68, rateTo: 0.55, gain: 0.2, pan })
  noise({ at: at + 0.29, color: 'brown', filter: 'lowpass', from: 260, to: 80, q: 1, dur: 0.35, gain: 0.35, pan, wet: 0.3, drive: 1.5 })
  metal({ at: at + 0.29, f0: 70, decay: 0.12, gain: 0.015, modes: 16, damp: 0.6, hard: 0.008, pan })
}

/**
 * Braço do canhão se movendo (move: 'up' erguendo, 'aim' mirando, 'down' deitando), dur segundos: o motor elétrico
 * grande engrenado, num trecho sorteado da gravação, mais grave; a mira é o giro da torreta, que já tem a parada; ao
 * deitar, o motor desacelera até parar. O batente fecha cada um.
 */
export function arm(at: number, dur: number, move: 'up' | 'aim' | 'down') {
  const pan = -0.05
  const base = { at, pan, wet: 0.3, muffle: 2500 }
  if (move === 'aim') sample('arm-turret', { ...base, rate: 0.7, gain: 0.9, attack: 0.03, fade: 0.1 })
  else if (move === 'up') sample('arm-motor', { ...base, offset: 0.3 + Math.random() * 3.4, dur, rate: 0.75, gain: 0.25, attack: 0.12, fade: 0.25 })
  else sample('arm-motor', { ...base, offset: 4.4, dur: dur + 0.6, rate: 0.75, gain: 0.32, attack: 0.12, fade: 0.2 })
  mass(at, dur, 0.4, pan)
  metal({ at: at + dur, f0: 120, decay: 0.2, gain: 0.03, modes: 14, damp: 0.4, hard: 0.006, pan, wet: 0.3 })
}

/**
 * Baforada de plasma (Breath: acende 1,15 s depois do ciclo, arde até 2,2 e some em 2,55): a gravação, tocada 50 ms
 * antes para o estouro cair no quadro em que a labareda acende. Repete a cada 5 s, então fica bem abaixo do golpe e das
 * explosões; a altura varia um pouco a cada uma, para não soar sempre igual.
 */
export const plasma = (at = 0) => sample('flamethrower', { at: at - 0.05, gain: 0.2, pan: HEAD, wet: 0.25, rate: 0.94 + Math.random() * 0.1 })

/** Estouro de uma placa de armadura (cyber-burst): uma explosão pequena e curta, a chapa arrancada e o arco. */
export function blast(at = 0, pan = 0) {
  sample(`boom-${pick('boom', 2) + 1}`, { at, dur: 0.9, rate: 1.15 + Math.random() * 0.2, gain: 0.35, pan, wet: 0.3, fade: 0.7 })
  take('hit-tank', 3, 0.7, { at, rate: 0.8, gain: 0.2, pan, wet: 0.3 })
  arc(at + 0.08, 0.3, pan)
  duck(0.35, 0.6, at)
}

// Com o corpo em ruínas faíscam mais de vinte pontos por segundo: soa no máximo um a cada 0,4 s, senão vira zumbido.
let lastZap = 0
/** Faísca de onde uma peça saiu (Sparks). */
export function zap(at = 0, pan = 0) {
  const t = performance.now() / 1000 + at
  if (Math.abs(t - lastZap) < 0.4) return
  lastZap = t
  arc(at, 0.12, pan)
}

let lastVolt = 0
/** Corrente nos espinhos do Sangōki, estalo baixo e agudo na cabeça: cada espinho anuncia o seu, mas soa um a cada 0,35 s. */
export function volt(at = 0) {
  const t = performance.now() / 1000 + at
  if (Math.abs(t - lastVolt) < 0.35) return
  lastVolt = t
  arc(at, 0.045, HEAD, 1.4)
}

/**
 * Peça batendo no concreto: uma das doze quedas gravadas, mais grave quanto maior a peça (a do esqueleto, viga maciça,
 * mais que a placa), com o baque das grandes e, rebound segundos depois, o quique. size (0,25 a 2,5) é o tamanho dela.
 */
export function land(at = 0, pan = 0, size = 1, frame = false, rebound = 0.15) {
  const rate = ((frame ? 0.6 : 0.85) / size ** 0.25) * (0.9 + Math.random() * 0.2)
  const gain = 0.14 + size * 0.08
  take('metal-drops', 12, 0.7, { at, rate, gain, pan, wet: 0.3 })
  if (size > 0.8) sample('hit-thud', { at, rate: 0.9 / size ** 0.25, gain: size * 0.12, pan, wet: 0.25 })
  take('metal-drops', 12, 0.7, { at: at + rebound, rate: rate * 1.1, gain: gain * 0.35, pan, wet: 0.3 })
}

/** Casco desmoronando na derrota: a ferragem inteira batendo, o baque que treme o chão e o chassi gemendo ao assentar. */
export function crash(at = 0) {
  sample('wreck', { at, dur: 3.8, rate: 0.75, gain: 0.6, wet: 0.35, fade: 2.8 })
  sample('hit-thud', { at, rate: 0.45, gain: 0.7, wet: 0.4 })
  noise({ at, color: 'brown', filter: 'lowpass', from: 200, to: 60, dur: 2.5, gain: 0.5, wet: 0.45 })
  sample('groan', { at: at + 2.2, rate: 0.6, dur: 3, gain: 0.2, wet: 0.5, attack: 0.5, fade: 1.5, muffle: 1500 })
  duck(0.5, 2, at)
}

// ——— Gestos do segundo dragão (CyberDragonII) ———

/** Batida de asa: o ar empurrado pela membrana, num sopro grave que sobe e cede, e o motor do ombro. size (0 a 1) é a força. */
export function wing(at = 0, size = 1, pan = 0) {
  noise({ at, color: 'pink', filter: 'bandpass', from: 180, to: 700, q: 0.8, dur: 0.5, attack: 0.16, hold: 0.05, gain: 0.5 * size, pan, wet: 0.35 })
  mass(at, 0.5, size, pan)
  motor(at, 0.45, { rate: 0.55, rateTo: 0.85, gain: 0.16 * size, pan })
}

/** Bufada: o vapor curto saindo das narinas. */
export const snort = (at = 0, pan = HEAD) => sample('steam', { at, offset: 0.9, dur: 0.6, rate: 1.05, gain: 0.12, pan, wet: 0.25, attack: 0.02, fade: 0.45 })

/** Rosnado: o rugido de máquina, bem mais grave e baixo, com o peito roncando por baixo. */
export function growl(at = 0, pan = HEAD) {
  sample('roar-robot', { at, dur: 1.7, rate: 0.5, gain: 0.16, pan, wet: 0.35, attack: 0.25, fade: 0.8, muffle: 1400 })
  mass(at, 1.8, 0.45, pan)
}

// ——— Falhas do corpo ———

/** Desliga: a máquina perde a rotação até parar e o relé abre. */
export function shutdown(at = 0) {
  sample('power-down', { at, rate: 1.5, rateTo: 0.8, gain: 0.4, wet: 0.3, fade: 1 })
  sample('hit-thud', { at: at + 3.2, rate: 1.4, gain: 0.12, wet: 0.3 })
}

/** Ruptura da linha hidráulica e do arrefecimento (degrau 15): o cano estourando e o jato de vapor, com o alarme. */
export function rupture(at = 0) {
  sample('hit-crash', { at, rate: 0.9, gain: 0.5, wet: 0.35 })
  sample('steam', { at: at + 0.03, dur: 4.5, rate: 0.85, gain: 0.35, wet: 0.35, attack: 0.02, fade: 3 })
  ;[0.4, 0.8, 1.2].forEach((dt) => beep(at + dt, 880))
}

/** Barramento ou regulador caindo: o curto-circuito, uma rajada de arcos, os primeiros mais graves. */
export function short(at = 0) {
  ;[0, 0.12, 0.3, 0.55].forEach((dt, k) => arc(at + dt, 0.36 - k * 0.05, 0, 0.6 + k * 0.15))
}

/** Pescoço cedendo: o aço torcendo sob o peso da cabeça. */
export function groan(at = 0, pan = HEAD) {
  sample('groan', { at, dur: 2.4, rate: 0.75, rateTo: 0.62, gain: 0.35, pan, wet: 0.4, attack: 0.15, fade: 1, muffle: 2500 })
  mass(at, 2, 0.5, pan)
}

/** Brownout das células auxiliares (cyber-drain): a tensão caindo aos soluços. */
export function drain(at = 0) {
  sample('power-down', { at, offset: 1, dur: 1.6, rate: 1.1, rateTo: 0.5, gain: 0.25, wet: 0.2, attack: 0.05, fade: 0.8 })
  ;[0, 0.35, 0.88].forEach((dt) => arc(at + dt, 0.12))
}

/** O olho alaranjado piscando sem a turbina: o alerta fraco. */
export const warn = (at = 0) => tone({ at, type: 'triangle', from: 660, to: 640, dur: 0.16, gain: 0.015, filter: ['lowpass', 2000], pan: HEAD, wet: 0.2 })

/** Pulso de luz descendo pelas escamas (Dragão cibernético III): a bobina ao longe, da garganta à cauda em 2,2 s. */
export const surge = (at = 0) => [-0.35, 0, 0.45].forEach((pan, i) =>
  sample('laser-charge', { at: at + i * 0.7, dur: 0.9, rate: 0.5 + i * 0.05, gain: 0.035, pan, wet: 0.4, attack: 0.35, fade: 0.5, muffle: 1400 }))

// ——— Canhão de laser e alvos ———

/** O pescoço se voltando para o alvo (out) ou voltando ao passo, em dur segundos: os motores das vértebras em fila e o batente no fim. */
export function crane(at: number, dur: number, out = true) {
  ;[0, 0.12, 0.26].forEach((late, i) => motor(at + late, dur - late, { rate: out ? 0.6 + i * 0.08 : 0.75 - i * 0.06, rateTo: out ? 0.74 + i * 0.08 : 0.5, gain: 0.13, pan: HEAD + 0.12 - i * 0.06 }))
  mass(at, dur, 0.5, HEAD)
  metal({ at: at + dur, f0: 120, decay: 0.18, gain: 0.025, modes: 14, damp: 0.4, hard: 0.006, pan: HEAD, wet: 0.3 })
}

/** Bobina carregando nos 1,3 s antes do tiro: a gravação, esticada para acabar nele. */
export const charge = (at = 0) => sample('laser-charge', { at, rate: 0.83, gain: 0.35, wet: 0.25, attack: 0.3, fade: 0.05 })

/** Disparo: o canhão de íons, com o chiado do ar ionizado enquanto o feixe dura (0,85 s) e o recuo. */
export function laser(at = 0, mouth = false) {
  const pan = mouth ? HEAD : 0
  sample('laser-shot', { at, dur: 2.4, gain: 0.55, pan, wet: 0.35, fade: 1.6 })
  noise({ at, color: 'pink', from: 4000, q: 0.8, dur: 0.9, hold: 0.5, gain: 0.08, pan, wet: 0.35 })
  // Da boca, o tiro sai junto com o rugido da máquina, mais grave e atrás dele.
  if (mouth) sample('roar-robot', { at: at - 0.05, dur: 1.4, rate: 0.72, gain: 0.16, pan, wet: 0.4, attack: 0.05, fade: 0.7, muffle: 2600 })
  thump(at, 0.6, 0.4)
  duck(0.3, 1, at)
}

/** Cano esfriando em brasa: o vapor e os estalos do metal contraindo. */
export function cool(at = 0) {
  sample('steam', { at, offset: 1, dur: 2.2, rate: 1.15, gain: 0.07, wet: 0.2, attack: 0.15, fade: 1.8 })
  ;[0.4, 1.1, 1.7].forEach((dt) => metal({ at: at + dt, f0: 2500, decay: 0.04, gain: 0.01, modes: 4 }))
}

/**
 * Explosão: o soco da onda de choque, uma das duas gravadas de perto, mais grave quanto maior (size), a pressão que se
 * sente no peito e, depois, os destroços chovendo. far (0 a 1) a afasta: a gravada de longe no lugar, abafada, sem destroços.
 */
export function explosion(at = 0, size = 1, pan = 0, far = 0) {
  const rate = (1.08 - size * 0.14) * (0.95 + Math.random() * 0.1)
  if (far < 0.5) {
    sample('boom-rubble', { at, dur: 0.6, rate, gain: 1.1 - far * 0.6, pan, wet: 0.3, attack: 0.001, fade: 0.5 })
    sample(`boom-${pick('boom', 2) + 1}`, { at, rate, gain: 0.55 - far * 0.3, pan, wet: 0.3 + far * 0.4, fade: 1 })
    sample('boom-rubble', { at: at + 0.6, offset: 3, rate, gain: 1.6 * (1 - far), pan, wet: 0.3, attack: 0.2, fade: 0.8 })
  } else sample('boom-far', { at, rate, gain: 0.6, pan, wet: 0.4, fade: 3, muffle: 4000 * (1.2 - far) })
  tone({ at, from: 55, to: 32, dur: 0.9 + size * 0.4, gain: 0.2 * (1 - far * 0.4), pan, filter: ['lowpass', 120] })
  duck(0.6, 2 + size, at)
}

/** Destroço do helicóptero caindo no canal: a água e o fogo boiando. */
export function splash(at = 0, pan = 0) {
  sample('splash', { at, rate: 0.7, gain: 0.6, pan, wet: 0.35, fade: 0.8 })
  burn(at + 0.4, 5, 0.25, pan)
}

/** Petroleiro: a onda de choque chega com o estouro, os tanques de bordo logo atrás e o fogo longo. */
export function ship(at = 0, pan = 0) {
  explosion(at, 2.5, pan, 0.6)
  explosion(at + 0.7, 1.4, pan + 0.1, 0.8)
  thump(at, 3, 0.6, pan, 0.5)
  burn(at + 1.5, 7, 0.2, pan)
}

/** As metades do petroleiro afundando: o casco gemendo ao empinar e a água fechando sobre a proa e, depois, sobre a popa. */
export function founder(at = 0, pan = 0) {
  sample('groan', { at: at + 1, dur: 3, rate: 0.5, gain: 0.25, pan, wet: 0.5, attack: 0.5, fade: 1.5, muffle: 1500 })
  ;[6.8, 9.8].forEach((dt, k) => sample('splash', { at: at + dt, rate: 0.5, gain: 0.3, pan: pan + k * 0.1, wet: 0.4, fade: 1, muffle: 2500 }))
}

/**
 * Tambor de 200 L esmagado pela pata: o oco grave do tambor cedendo e a chapa grossa amassando (sem os agudos, que soavam
 * a latinha). O vermelho, de combustível, explode logo em seguida: a explosão perto, o "vuump" do fogo subindo (o
 * lança-chamas, mais grave) e o fogo que segue ardendo; aí a chapa amassando fica curta, por baixo do estouro.
 */
export function crush(at = 0, fuel = false) {
  const pan = -0.2
  sample('crush-boom', { at, rate: 0.75, gain: 0.08, pan, wet: 0.35, fade: 0.3, muffle: 1500 })
  sample('crush-car', { at: at + 0.02, offset: 0.12, dur: fuel ? 0.5 : 1.2, rate: 0.85, gain: 0.2, pan, wet: 0.3, attack: 0.005, fade: fuel ? 0.2 : 0.45, muffle: 3500 })
  if (!fuel) return
  // A bola de fogo acende de 0,04 a 0,1 s depois do esmagamento (Fire, em KeihinRampage) e o chão arde até 5 s.
  explosion(at + 0.05, 1, pan, 0.1)
  sample('flamethrower', { at: at + 0.06, rate: 0.75, gain: 0.18, pan, wet: 0.4, muffle: 2500 })
  burn(at + 0.6, 5, 0.25, pan)
}

// ——— Camadas contínuas ———

// Laços soando juntos, com um volume geral que stop esvazia em fade segundos.
const layer = (c: AudioContext, sources: AudioScheduledSourceNode[], loops: { stop: (t: number) => void }[], out: GainNode) => {
  // Cada ruído começa num ponto sorteado: em fase, os dois lados da chuva soariam a mono.
  sources.forEach((n) => (n instanceof AudioBufferSourceNode ? n.start(0, Math.random() * 3) : n.start()))
  return {
    stop(fade: number) {
      out.gain.cancelScheduledValues(c.currentTime)
      out.gain.setTargetAtTime(0, c.currentTime, fade / 4)
      ;[...sources, ...loops].forEach((n) => n.stop(c.currentTime + fade))
    },
  }
}

/**
 * Helicóptero de TV: chega em 8 s (o filtro abre), paira e, em to segundos do voo, vai embora nos 12 s finais ou corta, se
 * explode (cut). from é o ponto do voo em que ele está agora: a cena pode começar com ele já no ar. O giro cai um pouco na
 * chegada e na partida, como no efeito Doppler.
 */
export function rotor(from: number, to: number, pan: number, cut: boolean) {
  const c = audio()
  if (c == null) return null
  const now = c.currentTime
  const end = now + to - from
  const leave = end - (cut ? 0.02 : 12)
  const arrive = Math.min(now + Math.max(0.5, 8 - from), leave)
  const close = Math.min(1, from / 8)
  const env = c.createGain()
  const near = filterOf(c, 'lowpass', 400)
  near.connect(env)
  connect(env, pan, 0.35)
  const blades = loopOf(c, 'heli', near)
  env.gain.setValueAtTime(0, now)
  env.gain.linearRampToValueAtTime(0.18 * close, now + 0.3)
  near.frequency.setValueAtTime(400 * 12.5 ** close, now)
  blades.rate.setValueAtTime(1.04 - 0.04 * close, now)
  if (arrive > now + 0.3) {
    env.gain.linearRampToValueAtTime(0.18, arrive)
    near.frequency.exponentialRampToValueAtTime(5000, arrive)
    blades.rate.linearRampToValueAtTime(1, arrive)
    env.gain.setValueAtTime(0.18, leave)
    near.frequency.setValueAtTime(5000, leave)
    blades.rate.setValueAtTime(1, leave)
  }
  env.gain.linearRampToValueAtTime(0, end)
  if (!cut) {
    near.frequency.exponentialRampToValueAtTime(350, end)
    blades.rate.linearRampToValueAtTime(0.95, end)
  }
  blades.stop(end)
  return () => {
    env.gain.cancelScheduledValues(c.currentTime)
    env.gain.setTargetAtTime(0, c.currentTime, 0.1)
    blades.stop(c.currentTime + 0.5)
  }
}

/**
 * Drone da segurança perto da câmera: os quatro motores pequenos, dois a dois desafinados, com a oitava por cima e o ar das
 * pás. Chega em 3 s, sobe o giro quando recua (nos últimos 1,2 s) e corta na explosão (cut) ou vai embora nos 5 s finais.
 */
export function buzz(from: number, to: number, pan: number, cut: boolean) {
  const c = audio()
  if (c == null) return null
  const now = c.currentTime
  const end = now + to - from
  const env = c.createGain()
  const near = filterOf(c, 'lowpass', 2600)
  near.connect(env)
  connect(env, pan, 0.2)
  const motors = [168, 174, 337, 349].map((hz, i) => {
    const motor = c.createOscillator()
    motor.type = 'sawtooth'
    motor.frequency.setValueAtTime(hz, now)
    motor.frequency.setValueAtTime(hz, Math.max(now, end - (cut ? 1.2 : 5)))
    motor.frequency.linearRampToValueAtTime(hz * (cut ? 1.22 : 0.9), end)
    motor.connect(gainOf(i < 2 ? 0.5 : 0.28)).connect(near)
    motor.start(now)
    return motor
  })
  const air = noiseSource(c, 'pink')
  const hiss = filterOf(c, 'bandpass', 1700, 1.2)
  air.connect(hiss).connect(gainOf(0.7)).connect(near)
  air.start(now)
  env.gain.setValueAtTime(0, now)
  env.gain.linearRampToValueAtTime(0.045, now + Math.max(0.3, 3 - from))
  env.gain.setValueAtTime(0.045, Math.max(now + Math.max(0.3, 3 - from), end - (cut ? 0.02 : 5)))
  env.gain.linearRampToValueAtTime(0, end)
  ;[...motors, air].forEach((src) => src.stop(end))
  return () => {
    env.gain.cancelScheduledValues(c.currentTime)
    env.gain.setTargetAtTime(0, c.currentTime, 0.1)
    ;[...motors, air].forEach((src) => src.stop(c.currentTime + 0.5))
  }
}

/** O drone abatido batendo no concreto, embaixo do quadro: a lataria leve e o fogo. */
export function tumble(at = 0, pan = 0) {
  sample('hit-crash', { at, rate: 1.35, gain: 0.3, pan, wet: 0.25, fade: 0.6 })
  thump(at, 0.5, 0.25, pan)
  take('metal-drops', 12, 0.7, { at: at + 0.35, gain: 0.2, pan, wet: 0.2 })
  burn(at + 0.1, 3, 0.18, pan)
}

/**
 * Microturbina do peito: um jato em marcha lenta, bem mais grave e abafado que a gravação, e o ronco do eixo. set
 * acompanha o dano: sem armadura o giro cai; sem arrefecimento (15) entra em surto; sem regulador (17) oscila mais. Na
 * partida o giro sobe de quase parado e, sem chama, cai pela inércia.
 */
export function turbine() {
  const c = audio()
  if (c == null) return null
  const out = gainOf(0)
  connect(out, 0.1, 0.12, true)
  const muffle = filterOf(c, 'lowpass', 1800)
  muffle.connect(out)
  const jet = loopOf(c, 'turbine', muffle)
  const shaft = noiseSource(c, 'brown')
  shaft.connect(filterOf(c, 'lowpass', 110)).connect(gainOf(0.4)).connect(out)
  // Surto: dois LFOs fora de fase mexem no volume e no giro, irregulares como os pulsos da chama.
  const depth = gainOf(0)
  const sway = gainOf(0)
  const surge = [1.16, 2.9].map((hz) => {
    const o = c.createOscillator()
    o.frequency.value = hz
    o.connect(depth)
    o.connect(sway)
    return o
  })
  depth.connect(out.gain)
  sway.connect(jet.rate)
  jet.rate.value = 0.1
  const glide = (p: AudioParam, v: number, s: number) => p.setTargetAtTime(v, c.currentTime, s)
  return {
    ...layer(c, [shaft, ...surge], [jet], out),
    set(n: number, spinning: boolean) {
      glide(jet.rate, spinning ? (n >= 12 ? 0.5 : 0.6) : 0.08, spinning ? 0.8 : 1.4)
      glide(out.gain, spinning ? 0.08 : 0, spinning ? 0.6 : 1.2)
      glide(depth.gain, spinning && n >= 15 ? (n >= 17 ? 0.035 : 0.02) : 0, 0.3)
      glide(sway.gain, spinning && n >= 15 ? 0.04 : 0, 0.3)
    },
  }
}

/**
 * Keihin: a chuva fina em estéreo (ruído rosa, sem os pingos virarem bipe), o ronco distante da zona industrial e a
 * chama do flare, que cresce com o alarme (size 0,6 a 2).
 */
export function ambience() {
  const c = audio()
  if (c == null) return null
  const out = gainOf(0)
  connect(out, 0, 0.2, true)
  const rain = [-0.7, 0.7].map((pan) => {
    const src = noiseSource(c, 'pink')
    const side = c.createStereoPanner()
    side.pan.value = pan
    src.connect(filterOf(c, 'highpass', 700)).connect(filterOf(c, 'lowpass', 6500)).connect(gainOf(0.08)).connect(side).connect(out)
    return src
  })
  const hum = noiseSource(c, 'brown')
  hum.connect(filterOf(c, 'lowpass', 90)).connect(gainOf(0.25)).connect(out)
  const flare = gainOf(0.05)
  const side = c.createStereoPanner()
  side.pan.value = 0.66
  const roar = filterOf(c, 'lowpass', 700)
  roar.connect(flare).connect(side).connect(out)
  const flame = loopOf(c, 'fire', roar)
  flame.rate.value = 0.55
  out.gain.setTargetAtTime(0.3, c.currentTime, 1)
  return {
    ...layer(c, [...rain, hum], [flame], out),
    set(size: number) {
      flare.gain.setTargetAtTime(0.12 * size, c.currentTime, 0.8)
    },
  }
}

/** Sirene da fábrica, ao longe: o lamento gravado, mais grave e abafado, com o giroflex (0,9 s) varrendo o som. */
export function siren() {
  const c = audio()
  if (c == null) return null
  const out = gainOf(0)
  connect(out, -0.25, 0.8, true)
  const spin = gainOf(0.6)
  const far = filterOf(c, 'lowpass', 1100)
  far.connect(spin).connect(out)
  const beacon = c.createOscillator()
  beacon.frequency.value = 1 / 0.9
  beacon.connect(gainOf(0.3)).connect(spin.gain)
  const horn = loopOf(c, 'siren', far)
  horn.rate.value = 0.7
  return {
    ...layer(c, [beacon], [horn], out),
    set(level: number) {
      out.gain.setTargetAtTime(level, c.currentTime, 0.5)
    },
  }
}

/** Transformador soltando faíscas (Keihin, do fim da faixa 2 em diante). */
export function transformer(at = 0) {
  arc(at, 0.3, 0.55, 0.7)
  arc(at + 0.15, 0.2, 0.55)
}

/** Cano rompido em chamas (faixa 3). */
export const fire = (at = 0) => crackle({ at, dur: 0.1, rate: 40, gain: 0.06, pan: 0.2, wet: 0.2, from: 1500, background: true })

/** Gota grossa batendo numa poça: um tique de ruído, sem tom. */
export const drip = (at = 0) => crackle({ at, dur: 0.01, rate: 100, gain: 0.04, pan: (Math.random() - 0.5) * 1.6, from: 4500, background: true })
