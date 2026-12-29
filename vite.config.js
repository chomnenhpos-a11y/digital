import path from "path"
import { fileURLToPath, pathToFileURL } from "url"
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const readJsonBody = (req) =>
  new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })

const telegramApiDevPlugin = (env) => ({
  name: 'telegram-api-dev',
  configureServer(server) {
    const botToken = env.TELEGRAM_BOT_TOKEN || env.VITE_TELEGRAM_BOT_TOKEN
    if (botToken && !process.env.TELEGRAM_BOT_TOKEN) {
      process.env.TELEGRAM_BOT_TOKEN = botToken
    }
    if (env.ALLOWED_ORIGINS && !process.env.ALLOWED_ORIGINS) {
      process.env.ALLOWED_ORIGINS = env.ALLOWED_ORIGINS
    }

    const routes = {
      '/api/telegram/verify': 'api/telegram/verify.js',
      '/api/telegram/send': 'api/telegram/send.js',
    }

    server.middlewares.use(async (req, res, next) => {
      const urlPath = req.url?.split('?')[0]
      const modulePath = urlPath ? routes[urlPath] : null
      if (!modulePath) return next()

      try {
        req.body = await readJsonBody(req)
      } catch {
        res.statusCode = 400
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ success: false, message: 'Invalid JSON request body.' }))
        return
      }

      const wrappedRes = {
        status(code) {
          res.statusCode = code
          return this
        },
        json(payload) {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(payload))
          return this
        },
      }

      try {
        const absolutePath = path.resolve(process.cwd(), modulePath)
        const mod = await import(pathToFileURL(absolutePath).href)
        await mod.default(req, wrappedRes)
      } catch (err) {
        console.error(`[telegram-api-dev] Error handling ${urlPath}:`, err)
        if (!res.writableEnded) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ success: false, message: 'Local Telegram API handler failed.' }))
        }
      }
    })
  },
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), telegramApiDevPlugin(env)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      allowedHosts: true,
      proxy: {
        '/api': {
          // target: env.VITE_API_URL,
          target: 'http://localhost:3000',
          changeOrigin: true,
          secure: true,
        }
      }
    }
  }
})
