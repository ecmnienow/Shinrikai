import type { Motion } from './mass'

/** x, y, largura e altura no espaço de 200×240 do rosto, com folga para onde a rajada e a queda levam o cabelo. */
export type Box = [number, number, number, number]
/** O que se pinta num canvas (Locks.tsx): pose muda o desenho de instante, e quem não tem still é repintado a cada quadro; head é a escala da cabeça, 1,14 em quase todas. */
export type Hair = { box: Box; pose(motion: Motion): void; draw(ctx: CanvasRenderingContext2D): void; still?: boolean; head?: number }

/** Tamanho de uma unidade do rosto na tela, por figura de cabeça em escala 1 (o viewBox é 680×330 em todas). */
const FACE_UNIT = 0.29
const units = new WeakMap<Element, number>()
const unitOf = ({ width, height }: { width: number; height: number }) => Math.min(width / 680, height / 330) * FACE_UNIT
/** Refaz a última pintura de cada figura: com o relógio parado, só ela acompanha a mudança de tamanho. */
const repaint = new WeakMap<Element, () => void>()
const sizes = new ResizeObserver((all) => all.forEach(({ target, contentRect }) => {
  if (!target.isConnected) return sizes.unobserve(target)
  units.set(target, unitOf(contentRect))
  repaint.get(target)?.()
}))
/** Pinta maior que a tela: a caixa nunca cai exata na grade de pixels, e sem a sobra o fio amacia. */
const sharpness = () => Math.max(1.5, Math.min(2, devicePixelRatio))

/** Folha pintada uma vez por tamanho: a cada quadro, ou a cada golpe que remonta a figura, o canvas só copia dela. */
export function sheetOf(paint: (ctx: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement('canvas')
  return (ctx: CanvasRenderingContext2D) => {
    const { width, height } = ctx.canvas
    if (sheet.width !== width || sheet.height !== height) {
      Object.assign(sheet, { width, height })
      const fresh = sheet.getContext('2d', { willReadFrequently: true })!
      fresh.setTransform(ctx.getTransform())
      fresh.lineCap = 'round'
      paint(fresh)
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    return sheet
  }
}

/** Recolhe os canvas de uma figura e devolve quem os pinta num instante. O cabelo parado só é repintado quando ela muda de tamanho. */
export function brushesOf(root: Element, hairs: Record<string, Hair>) {
  if (!units.has(root)) {
    units.set(root, unitOf(root.getBoundingClientRect()))
    sizes.observe(root)
  }
  const canvases = [...root.querySelectorAll<HTMLCanvasElement>('[data-locks]')].map((canvas) => ({
    canvas, hair: hairs[canvas.dataset.locks!],
    // Pelo processador: a placa de vídeo pontilha os fios de menos de um pixel.
    ctx: canvas.getContext('2d', { willReadFrequently: true })!,
  }))
  const paint = (motion: Motion) => {
    repaint.set(root, () => paint(motion))
    const unit = units.get(root)! * sharpness()
    if (!unit) return
    for (const { canvas, hair, ctx } of canvases) {
      const scale = unit * (hair.head ?? 1.14)
      const [x, y, w, h] = hair.box
      const [width, height] = [Math.ceil(w * scale), Math.ceil(h * scale)]
      const fits = canvas.width === width && canvas.height === height
      if (fits && hair.still) continue
      if (!fits) Object.assign(canvas, { width, height })
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, width, height)
      ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale)
      ctx.lineCap = 'round'
      hair.pose(motion)
      hair.draw(ctx)
    }
  }
  return paint
}
