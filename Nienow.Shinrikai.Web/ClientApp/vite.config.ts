import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { creatureLines, placeLines } from './scripts/code-lines.mjs'

// Em dev, /api é encaminhado para a API .NET (Nienow.Shinrikai.Api, porta 5080) — sem CORS.
export default defineConfig({
  plugins: [react(), creatureLines(), placeLines()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5080',
        // Responde 502 como o YARP (o Vite responderia 500), para a API parada abrir a tela de reconexão.
        configure: (proxy) =>
          proxy.on('error', (_err, _req, res) => {
            if ('writeHead' in res && !res.headersSent) res.writeHead(502).end()
          }),
      },
    },
  },
  build: {
    // `npm run build` grava no wwwroot do Nienow.Shinrikai.Web, que serve o SPA e encaminha /api para a API.
    outDir: '../wwwroot',
    emptyOutDir: true,
  },
})
