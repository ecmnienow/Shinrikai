import { useSyncExternalStore } from 'react'
import type { Recording } from './recordings'

/**
 * Sonoplastia na Web Audio API: gravações (public/sounds) e, por baixo delas ou onde são pequenas, síntese. Grafo: voz →
 * panorâmico → barramento de efeitos ou de fundo (e envio ao reverb) → compressor → volume geral. O fundo (chuva,
 * turbina, sirene) abaixa sozinho sob as explosões (duck), para o que importa aparecer.
 *
 * Na síntese, para não soar a brinquedo: o corpo dos impactos é ruído marrom filtrado, não senoide descendo (que vira
 * bumbo de desenho), e metal é síntese modal, com as parciais inarmônicas de uma chapa decaindo cada uma no seu tempo.
 */
const KEY = 'shinrikai.sound.muted'
let muted = localStorage.getItem(KEY) === 'true'
const listeners = new Set<() => void>()
let ctx: AudioContext | null = null
let master: GainNode
let fx: GainNode
let bed: GainNode
let send: GainNode
type Color = 'white' | 'pink' | 'brown'
const buffers = {} as Record<Color, AudioBuffer>
const curves = new Map<number, Float32Array>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const useMuted = () => useSyncExternalStore(subscribe, () => muted)
export const isMuted = () => muted
/** Se um som pedido agora sai: sem gesto do usuário o contexto fica suspenso. */
export const sounding = () => !muted && ctx?.state === 'running'

export function setMuted(value: boolean) {
  muted = value
  localStorage.setItem(KEY, String(value))
  if (ctx != null) master.gain.setTargetAtTime(value ? 0 : 0.9, ctx.currentTime, 0.02)
  listeners.forEach((listener) => listener())
}

// Só toca com a aba à vista; e o contexto, se nasceu antes de um gesto, fica suspenso até o primeiro clique ou tecla.
const wake = () => (document.hidden ? ctx?.suspend() : ctx?.resume())?.catch(() => {})

// Ruídos de 3 s: branco; rosa (Paul Kellet), o de chuva; marrom (integrado), o de ronco e corpo de impacto. O fim se funde
// no começo (0,1 s), senão o laço dá um estalo a cada volta.
function noiseBuffers(c: AudioContext) {
  const make = (fill: (data: Float32Array) => void) => {
    const size = c.sampleRate * 3
    const seam = Math.round(c.sampleRate / 10)
    const data = new Float32Array(size + seam)
    fill(data)
    for (let i = 0; i < seam; i++) data[i] = data[i] * Math.sqrt(i / seam) + data[size + i] * Math.sqrt(1 - i / seam)
    const buffer = c.createBuffer(1, size, c.sampleRate)
    buffer.copyToChannel(data.subarray(0, size), 0)
    return buffer
  }
  buffers.white = make((d) => d.forEach((_, i) => (d[i] = Math.random() * 2 - 1)))
  buffers.pink = make((d) => {
    let [b0, b1, b2, b3, b4, b5, b6] = [0, 0, 0, 0, 0, 0, 0]
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + w * 0.0555179
      b1 = 0.99332 * b1 + w * 0.0750759
      b2 = 0.969 * b2 + w * 0.153852
      b3 = 0.8665 * b3 + w * 0.3104856
      b4 = 0.55 * b4 + w * 0.5329522
      b5 = -0.7616 * b5 - w * 0.016898
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
      b6 = w * 0.115926
    }
  })
  buffers.brown = make((d) => {
    let last = 0
    for (let i = 0; i < d.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      d[i] = last * 3.5
    }
  })
}

// Reverb de pátio de concreto: reflexões iniciais esparsas e a cauda difusa, mais curta nos agudos (filtrada depois).
function impulse(c: AudioContext, seconds: number) {
  const buffer = c.createBuffer(2, c.sampleRate * seconds, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4 * 0.6
    for (let k = 0; k < 14; k++) d[Math.floor(c.sampleRate * (0.012 + Math.random() * 0.09))] += (Math.random() - 0.5) * 1.6
  }
  return buffer
}

/** O contexto, criado no primeiro som; nulo no mudo, para nada ser agendado. */
export function audio() {
  if (muted) return null
  if (ctx == null) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.9
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.knee.value = 8
    comp.ratio.value = 6
    comp.attack.value = 0.003
    comp.release.value = 0.2
    fx = ctx.createGain()
    bed = ctx.createGain()
    send = ctx.createGain()
    const room = ctx.createConvolver()
    room.buffer = impulse(ctx, 2.8)
    fx.connect(comp)
    bed.connect(comp)
    send.connect(room).connect(filterOf(ctx, 'lowpass', 2800, 0.5)).connect(filterOf(ctx, 'highpass', 90)).connect(comp)
    comp.connect(master).connect(ctx.destination)
    noiseBuffers(ctx)
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {})
  return ctx
}

/** Liga o nó à saída, com panorâmica (-1 a 1), quanto vai ao reverb e se é fundo (que abaixa sob as explosões). */
export function connect(node: AudioNode, pan = 0, wet = 0, background = false) {
  const p = ctx!.createStereoPanner()
  p.pan.value = Math.max(-1, Math.min(1, pan))
  node.connect(p).connect(background ? bed : fx)
  if (wet > 0) p.connect(gainOf(wet)).connect(send)
}

/** Abaixa o fundo em depth (0 a 1) e o devolve em back segundos. */
export function duck(depth: number, back: number, at = 0) {
  if (ctx == null || muted) return
  const t = ctx.currentTime + at
  bed.gain.cancelScheduledValues(t)
  bed.gain.setTargetAtTime(1 - depth, t, 0.03)
  bed.gain.setTargetAtTime(1, t + 0.2, back / 3)
}

export const gainOf = (value: number) => {
  const g = ctx!.createGain()
  g.gain.value = value
  return g
}

/** Ruído em laço. Começá-lo num ponto sorteado do buffer evita duas fontes em fase (que soam a mono). */
export function noiseSource(c: AudioContext, color: Color = 'white') {
  const src = c.createBufferSource()
  src.buffer = buffers[color]
  src.loop = true
  return src
}

export function filterOf(c: AudioContext, type: BiquadFilterType, freq: number, q = 0.7) {
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  return f
}

// Saturação (tanh): corpo e sujeira no rugido, nas explosões e no zumbido elétrico.
function shaper(c: AudioContext, drive: number) {
  if (!curves.has(drive)) curves.set(drive, Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(((i / 511.5) - 1) * drive) / Math.tanh(drive)))
  const s = c.createWaveShaper()
  s.curve = curves.get(drive)!
  s.oversample = '2x'
  return s
}

export interface Voice {
  /** Segundos a partir de agora. */
  at?: number
  /** Duração total; o decaimento começa depois de attack + hold. */
  dur: number
  gain: number
  attack?: number
  hold?: number
  pan?: number
  wet?: number
  drive?: number
}
type Filter = [BiquadFilterType, number, number?]

// Envelope (subida linear, sustentação e cauda exponencial natural), filtro que desliza até sweep e saturação.
function chain(c: AudioContext, o: Voice, filter?: Filter, sweep?: number) {
  const t = c.currentTime + Math.max(0, o.at ?? 0)
  const attack = o.attack ?? 0.004
  const hold = o.hold ?? 0
  const g = c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(o.gain, t + attack)
  g.gain.setValueAtTime(o.gain, t + attack + hold)
  g.gain.setTargetAtTime(0, t + attack + hold, Math.max(0.005, (o.dur - attack - hold) / 5))
  connect(g, o.pan, o.wet)
  let head: AudioNode = g
  if (o.drive) {
    const s = shaper(c, o.drive)
    s.connect(head)
    head = s
  }
  if (filter) {
    const f = filterOf(c, filter[0], filter[1], filter[2])
    // Sem fixar o valor em t, o deslize começaria já, antes de o som agendado tocar.
    f.frequency.setValueAtTime(filter[1], t)
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + o.dur)
    f.connect(head)
    head = f
  }
  return { input: head, t }
}

/** Oscilador que desliza de from a to Hz, num filtro opcional. Só para o que é tonal de fato (bipes, alarmes). */
export function tone(o: Voice & { type?: OscillatorType; from: number; to?: number; filter?: Filter; sweep?: number; detune?: number }) {
  const c = audio()
  if (c == null) return
  const { input, t } = chain(c, o, o.filter, o.sweep)
  const osc = c.createOscillator()
  osc.type = o.type ?? 'sine'
  osc.detune.value = o.detune ?? 0
  osc.frequency.setValueAtTime(o.from, t)
  osc.frequency.exponentialRampToValueAtTime(o.to ?? o.from, t + o.dur)
  osc.connect(input)
  osc.start(t)
  osc.stop(t + o.dur + 0.05)
}

/**
 * FM: a portadora (from a to Hz) modulada por outra em ratio vezes ela, com desvio index Hz. Ratio inteiro dá zumbido
 * harmônico (motor, feixe); quebrado, rosnado áspero.
 */
export function fm(o: Voice & { from: number; to?: number; ratio: number; index: number; indexTo?: number; filter?: Filter; sweep?: number }) {
  const c = audio()
  if (c == null) return
  const { input, t } = chain(c, o, o.filter, o.sweep)
  const end = t + o.dur
  const carrier = c.createOscillator()
  const mod = c.createOscillator()
  const depth = c.createGain()
  carrier.frequency.setValueAtTime(o.from, t)
  carrier.frequency.exponentialRampToValueAtTime(o.to ?? o.from, end)
  mod.frequency.setValueAtTime(o.from * o.ratio, t)
  mod.frequency.exponentialRampToValueAtTime((o.to ?? o.from) * o.ratio, end)
  depth.gain.setValueAtTime(o.index, t)
  depth.gain.linearRampToValueAtTime(o.indexTo ?? o.index, end)
  mod.connect(depth).connect(carrier.frequency)
  carrier.connect(input)
  ;[carrier, mod].forEach((osc) => {
    osc.start(t)
    osc.stop(end + 0.05)
  })
}

/** Ruído colorido num filtro que desliza de from a to Hz. */
export function noise(o: Voice & { color?: Color; filter?: BiquadFilterType; from: number; to?: number; q?: number }) {
  const c = audio()
  if (c == null) return
  const { input, t } = chain(c, o, [o.filter ?? 'bandpass', o.from, o.q], o.to)
  const src = noiseSource(c, o.color)
  src.connect(input)
  src.start(t, Math.random() * 2.5)
  src.stop(t + o.dur + 0.05)
}

// Modos de uma chapa de aço apoiada (razões às frequências da fundamental), do mais grave ao mais agudo; acima deles,
// modos sorteados, que adensam o espectro.
const PLATE = [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501, 4.15, 4.82, 5.4, 6.27]

/**
 * Metal batido, por síntese modal: um estalo de ruído excita filtros ressonantes, um por modo, cada um decaindo no seu
 * tempo (os agudos antes). Senoides limpas e longas soam a sino; o estalo dá o grão do aço, e muitos modos curtos dão o
 * "clanc" de peça pesada. f0 dá o tamanho; decay, quanto ela ressoa; hard, a duração do estalo (menor, mais seco).
 */
export function metal({ at = 0, f0, decay, gain, pan = 0, wet = 0.25, modes = 9, damp = 0.5, hard = 0.004 }: { at?: number; f0: number; decay: number; gain: number; pan?: number; wet?: number; modes?: number; damp?: number; hard?: number }) {
  const c = audio()
  if (c == null) return
  const t = c.currentTime + Math.max(0, at)
  const out = gainOf(gain)
  connect(out, pan, wet)
  const hit = noiseSource(c)
  const strike = c.createGain()
  strike.gain.setValueAtTime(1, t)
  strike.gain.setTargetAtTime(0, t, hard)
  hit.connect(strike)
  for (let k = 0; k < modes; k++) {
    const f = f0 * (PLATE[k] ?? 6.5 + Math.random() * 7) * (1 + (Math.random() - 0.5) * 0.03)
    if (f > 15000) break
    const tau = decay / 5 / (1 + k * damp)
    // Um estalo curto num ressonador estreito rende pouco: o ganho compensa a largura de banda (τ) e o estalo (hard).
    strike.connect(filterOf(c, 'bandpass', f, Math.min(500, Math.PI * f * tau))).connect(gainOf((270 * tau) / Math.sqrt(hard) / Math.sqrt(k + 1))).connect(out)
  }
  hit.start(t, Math.random() * 2.5)
  hit.stop(t + decay + 0.1)
  noise({ at, dur: 0.02, gain: gain * 0.6, filter: 'highpass', from: Math.min(8000, f0 * 4), pan, wet })
}

/** Corpo de um impacto: ruído marrom abafado, sem tom. size (0,2 a 3) alonga e engrossa. */
export const thump = (at: number, size: number, gain: number, pan = 0, wet = 0.2) =>
  noise({ at, dur: 0.12 + size * 0.22, gain, color: 'brown', filter: 'lowpass', from: 420 / Math.sqrt(size), to: 60, q: 1.2, pan, wet, drive: 1.5 })

// Gravações já decodificadas, por endereço; a promessa fica no mapa para dois pedidos não baixarem duas vezes.
const samples = new Map<string, Promise<AudioBuffer | null>>()

/** Baixa e decodifica uma gravação de public/sounds antes de ela ser pedida, para tocar sem atraso. */
export function preload(name: Recording) {
  const c = audio()
  if (c == null) return null
  if (!samples.has(name)) samples.set(name, fetch(`/sounds/${name}.ogg`).then((r) => r.arrayBuffer()).then((data) => c.decodeAudioData(data)).catch(() => null))
  return samples.get(name)!
}

/**
 * Toca uma gravação (public/sounds): at como nas vozes; offset, de onde no arquivo começa (um trecho dele); rate muda a
 * altura e a duração junto, e rateTo a faz deslizar até o fim (motor ganhando ou perdendo giro); dur corta com fade de
 * fade segundos; attack evita o clique ao entrar no meio de um som; muffle abafa (passa-baixa, em Hz), para o que está
 * longe ou é grande. Se ainda não chegou, não toca: atrasado é pior que mudo.
 */
export function sample(name: Recording, { at = 0, gain = 1, pan = 0, wet = 0, rate = 1, rateTo, offset = 0, dur = Infinity, fade = 0.15, attack = 0.003, muffle }: { at?: number; gain?: number; pan?: number; wet?: number; rate?: number; rateTo?: number; offset?: number; dur?: number; fade?: number; attack?: number; muffle?: number }) {
  const c = audio()
  const loading = preload(name)
  if (c == null || loading == null) return
  const due = c.currentTime + Math.max(0, at)
  loading.then((buffer) => {
    // Mesmo já baixada, a promessa resolve um instante depois: sem a folga, o que é pedido para já perderia a vez.
    if (buffer == null || c.currentTime > due + 0.1) return
    const t = Math.max(due, c.currentTime)
    const src = c.createBufferSource()
    src.buffer = buffer
    const g = c.createGain()
    const end = t + Math.min(dur, (buffer.duration - offset) / Math.max(rate, rateTo ?? rate))
    src.playbackRate.setValueAtTime(rate, t)
    if (rateTo) src.playbackRate.linearRampToValueAtTime(rateTo, end)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + attack)
    g.gain.setValueAtTime(gain, Math.max(t + attack, end - fade))
    g.gain.linearRampToValueAtTime(0, end)
    ;(muffle ? src.connect(filterOf(c, 'lowpass', muffle)) : src).connect(g)
    connect(g, pan, wet)
    src.start(t, offset)
    src.stop(end)
  })
}

// Sorteia de 0 a n - 1 sem repetir o último daquele nome: o mesmo som duas vezes seguidas denuncia a gravação.
const last = new Map<string, number>()
export function pick(name: string, n: number) {
  let k = Math.floor(Math.random() * n)
  if (k === last.get(name)) k = (k + 1) % n
  last.set(name, k)
  return k
}
/** Um dos n trechos de uma gravação que os traz a cada grid segundos. */
export const take = (name: Recording, n: number, grid: number, o: NonNullable<Parameters<typeof sample>[1]>) =>
  sample(name, { ...o, offset: pick(name, n) * grid, dur: Math.min(o.dur ?? Infinity, (grid - 0.02) / (o.rate ?? 1)) })

/**
 * Gravação em laço (emendada no arquivo), ligada a dest a partir de at (instante do contexto) até o stop. Começa num ponto
 * sorteado, assim que ela chega; rate é o giro, para deslizar (turbina).
 */
export function loopOf(c: AudioContext, name: Recording, dest: AudioNode, at = 0) {
  const src = c.createBufferSource()
  src.loop = true
  let end = Infinity
  let playing = false
  preload(name)?.then((buffer) => {
    if (buffer == null || c.currentTime >= end) return
    src.buffer = buffer
    src.connect(dest)
    src.start(at, Math.random() * buffer.duration)
    playing = true
    if (end < Infinity) src.stop(end)
  })
  return {
    rate: src.playbackRate,
    stop(t: number) {
      end = t
      if (playing) src.stop(t)
    },
  }
}

/** Estalos soltos (fogo, faíscas, destroços): rate por segundo, cada um um clique de ruído rosa com cor e força variadas. */
export function crackle({ at = 0, dur, rate, gain, pan = 0, wet = 0, from = 2500, background = false }: { at?: number; dur: number; rate: number; gain: number; pan?: number; wet?: number; from?: number; background?: boolean }) {
  const c = audio()
  if (c == null) return
  for (let k = 0, n = Math.round(dur * rate); k < n; k++) {
    const u = Math.random()
    const t = c.currentTime + at + u * dur
    // Força em lei de potência: muitos estalos fracos e poucos fortes, como fogo de verdade.
    const g = c.createGain()
    g.gain.setValueAtTime(gain * Math.random() ** 3 * (1 - u * 0.5), t)
    g.gain.setTargetAtTime(0, t, 0.002 + Math.random() * 0.006)
    connect(g, pan + (Math.random() - 0.5) * 0.4, wet, background)
    const src = noiseSource(c, 'pink')
    src.connect(filterOf(c, 'bandpass', from * (0.4 + Math.random() * 1.6), 1.5)).connect(g)
    src.start(t, Math.random() * 2.5)
    src.stop(t + 0.04)
  }
}
