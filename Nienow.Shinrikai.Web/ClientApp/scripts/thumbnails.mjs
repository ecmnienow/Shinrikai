// Gera as miniaturas da página de criaturas em src/assets/creatures: o primeiro quadro de cada criatura com a vida
// cheia, desenhado pela bancada thumbnail.html num Chrome (ou Edge) headless. Sempre a versão censurada, porque as
// imagens vão para o repositório; a 18+ não ganha imagem. Rodar de novo ao mudar o desenho de uma criatura:
// npm run thumbnails [-- criatura ...]
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const OUT = 'src/assets/creatures'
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
const open = async (query) => {
  const load = new Promise((resolve) => (loaded = resolve))
  await send('Page.navigate', { url: `${vite.resolvedUrls.local[0]}thumbnail.html?${query}` })
  await load
  return evaluate(`new Promise((resolve) => { const wait = () => document.body.dataset.ready ? resolve(document.querySelector('.thumbnail')?.getBoundingClientRect().toJSON()) : setTimeout(wait, 50); wait() })`)
}

await send('Page.enable')
// Tela 2x e tema escuro; o fundo transparente deixa os cantos da arte valerem nos dois temas.
await send('Emulation.setDeviceMetricsOverride', { width: 600, height: 800, deviceScaleFactor: 2, mobile: false })
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
await open('')
mkdirSync(OUT, { recursive: true })
for (const creature of await evaluate('window.creatures')) {
  if (only.length > 0 && !only.includes(creature)) continue
  const { x, y, width, height } = await open(`c=${creature}`)
  const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 85, clip: { x, y, width, height, scale: 1 }, captureBeyondViewport: true })
  const file = join(OUT, `${creature}.webp`)
  writeFileSync(file, Buffer.from(data, 'base64'))
  console.log(file)
}

ws.close()
chrome.kill()
await new Promise((resolve) => chrome.once('exit', resolve))
await vite.close()
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
