import { useEffect, useRef, useState, type ReactNode } from 'react'

/*
 * Trecho parado de um cenário, desenhado uma vez só. O dragão anima tudo por SMIL no mesmo svg, e a cada quadro o navegador
 * repinta o cenário inteiro junto: em Náströnd isso levava o Firefox de 26 para 16 quadros por segundo e tirava o Chrome dos
 * 60. Aqui o trecho entra vivo, é rasterizado no tamanho da tela e dá lugar a um <image>; o que se mexe fica fora dele.
 * O name identifica o conteúdo: mudou o desenho, muda o name. As duas cópias de uma camada usam a mesma imagem.
 */
type Box = [x: number, y: number, width: number, height: number]
const MAX_SCALE = 2.5
const cache = new Map<string, Promise<string | null>>()
// Um de cada vez, com uma folga entre eles, para a tela não engasgar na entrada.
let queue: Promise<unknown> = Promise.resolve()

// Degradês e recortes que o trecho usa, com os que eles usam: dentro da imagem a página não existe.
const defsOf = (markup: string, seen = new Set<string>()): string => [...markup.matchAll(/url\(#([^)]+)\)/g)].map(([, id]) => {
  const def = document.getElementById(id)
  if (def == null || seen.has(id)) return ''
  seen.add(id)
  const text = new XMLSerializer().serializeToString(def)
  return text + defsOf(text, seen)
}).join('')

// Codifica fora da tela: o toBlob da página espera um momento ocioso, e com o dragão animando ele quase não vem.
let encoder: Worker | undefined
const encode = (bitmap: ImageBitmap) => new Promise<Blob>((done, fail) => {
  encoder ??= new Worker(URL.createObjectURL(new Blob([`onmessage = async ({ data }) => {
    const canvas = new OffscreenCanvas(data.width, data.height)
    canvas.getContext('bitmaprenderer').transferFromImageBitmap(data)
    postMessage(await canvas.convertToBlob())
  }`])))
  encoder.onmessage = ({ data }) => done(data)
  encoder.onerror = fail
  encoder.postMessage(bitmap, [bitmap])
})

async function raster(source: string, width: number, height: number) {
  const image = new Image()
  image.src = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml' }))
  try {
    await image.decode()
    const canvas = new OffscreenCanvas(width, height)
    canvas.getContext('2d')?.drawImage(image, 0, 0, width, height)
    return URL.createObjectURL(await encode(canvas.transferToImageBitmap()))
  } catch {
    // Sem a imagem, o trecho segue vivo.
    return null
  } finally {
    URL.revokeObjectURL(image.src)
  }
}

export function Still({ name, box, children }: { name: string; box: Box; children: ReactNode }) {
  const live = useRef<SVGGElement>(null)
  const [drawn, setDrawn] = useState<{ name: string; href: string }>()
  const [loaded, setLoaded] = useState<string>()
  const [x, y, w, h] = box

  useEffect(() => {
    const redraw = () => {
      setDrawn(undefined)
      setLoaded(undefined)
    }
    window.addEventListener('resize', redraw)
    return () => window.removeEventListener('resize', redraw)
  }, [])

  const waiting = drawn?.name !== name
  useEffect(() => {
    const node = live.current
    const matrix = node?.getScreenCTM()
    if (node == null || matrix == null) return
    let current = true
    const scale = Math.min(MAX_SCALE, Math.ceil(Math.hypot(matrix.a, matrix.b) * devicePixelRatio * 4) / 4)
    const key = `${name} ${scale}`
    if (!cache.has(key)) {
      const body = new XMLSerializer().serializeToString(node)
      const [width, height] = [Math.ceil(w * scale), Math.ceil(h * scale)]
      const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box.join(' ')}" preserveAspectRatio="none"><defs>${defsOf(body)}</defs>${body}</svg>`
      const job = queue.then(() => new Promise((next) => setTimeout(next, 16))).then(() => raster(source, width, height))
      cache.set(key, job)
      queue = job
    }
    void cache.get(key)?.then((href) => current && href && setDrawn({ name, href }))
    return () => {
      current = false
    }
    // box é literal em quem chama; o que o identifica é o name.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, waiting])

  // O trecho vivo só sai depois que a imagem carregou: trocados de uma vez, o cenário some por um quadro.
  return (
    <>
      {!waiting && <image href={drawn?.href} x={x} y={y} width={w} height={h} preserveAspectRatio="none" onLoad={() => setLoaded(drawn?.href)} />}
      {(waiting || loaded !== drawn?.href) && <g ref={live}>{children}</g>}
    </>
  )
}
