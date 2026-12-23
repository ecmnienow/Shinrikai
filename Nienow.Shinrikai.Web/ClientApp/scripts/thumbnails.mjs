// Gera, num Chrome (ou Edge) headless, as miniaturas das páginas de criaturas e de lugares. Em src/assets/creatures, o
// primeiro quadro de cada criatura com a vida cheia (bancada thumbnail.html), sempre na versão censurada, porque as
// imagens vão para o repositório; a 18+ não ganha imagem. Em src/assets/places, cada lugar de dia, na primavera (bancada
// place.html). Rodar de novo ao mudar um desenho: npm run thumbnails [-- criatura ou lugar ...]
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const only = process.argv.slice(2)
const browser = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome']
  .find((path) => path && existsSync(path))
if (browser == null) throw new Error('Chrome ou Edge não encontrado: informe o executável em CHROME.')

// Sem HMR nem watch: outra edição no meio recarregaria a bancada antes do print.
const vite = await createServer({ server: { port: 5199, hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' })
await vite.listen()
const profile = mkdtempSync(join(tmpdir(), 'shinrikai-thumbnails-'))
const chrome = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' })

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const portFile = join(profile, 'DevToolsActivePort')
while (!existsSync(portFile)) await sleep(100)
const port = readFileSync(portFile, 'utf8').split('\n')[0]
let targets = []
while (!targets.some((t) => t.type === 'page')) targets = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json(), () => [])
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((resolve) => ws.addEventListener('open', resolve))

let seq = 0
let loaded = () => {}
const waiting = new Map()
ws.addEventListener('message', ({ data }) => {
  const { id, method, result, error } = JSON.parse(data)
  if (method === 'Page.loadEventFired') loaded()
  waiting.get(id)?.(error ? Promise.reject(new Error(error.message)) : result)
})
const send = (method, params = {}) => new Promise((resolve) => {
  waiting.set(++seq, resolve)
  ws.send(JSON.stringify({ id: seq, method, params }))
})
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value
// Abre a bancada e devolve a caixa da arte quando ela estiver parada.
const open = async (page) => {
  const load = new Promise((resolve) => (loaded = resolve))
  await send('Page.navigate', { url: `${vite.resolvedUrls.local[0]}${page}` })
  await load
  return evaluate(`new Promise((resolve) => { const wait = () => document.body.dataset.ready ? resolve(document.querySelector('#root > div')?.getBoundingClientRect().toJSON()) : setTimeout(wait, 50); wait() })`)
}

await send('Page.enable')
// Tela 2x e tema escuro; o fundo transparente deixa os cantos da arte valerem nos dois temas.
await send('Emulation.setDeviceMetricsOverride', { width: 600, height: 800, deviceScaleFactor: 2, mobile: false })
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
await open('thumbnail.html')
const { creatures, places } = await evaluate('window.drawings')
const shots = [
  ...creatures.map((name) => ({ name, dir: 'src/assets/creatures', page: `thumbnail.html?c=${name}` })),
  ...places.map((name) => ({ name, dir: 'src/assets/places', page: `place.html?p=${name}&t=6` })),
]
for (const { name, dir, page } of shots) {
  if (only.length > 0 && !only.includes(name)) continue
  const { x, y, width, height } = await open(page)
  const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 85, clip: { x, y, width, height, scale: 1 }, captureBeyondViewport: true })
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `${name}.webp`)
  writeFileSync(file, Buffer.from(data, 'base64'))
  console.log(file)
}

ws.close()
chrome.kill()
await new Promise((resolve) => chrome.once('exit', resolve))
await vite.close()
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
