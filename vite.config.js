import { Buffer } from 'node:buffer'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function createBasicAuthMiddleware(username, password) {
  const expectedCredentials = Buffer.from(`${username}:${password}`).toString('base64')

  return (req, res, next) => {
    const authorizationHeader = req.headers.authorization

    if (authorizationHeader === `Basic ${expectedCredentials}`) {
      next()
      return
    }

    res.statusCode = 401
    res.setHeader('WWW-Authenticate', 'Basic realm="Absen App"')
    res.end('Authentication required')
  }
}

function basicAuthPlugin(env) {
  const username = env.VITE_BASIC_AUTH_USERNAME
  const password = env.VITE_BASIC_AUTH_PASSWORD

  if (!username || !password) {
    return null
  }

  const middleware = createBasicAuthMiddleware(username, password)

  return {
    name: 'basic-auth-protection',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const authPlugin = basicAuthPlugin(env)

  return {
    plugins: [react(), tailwindcss(), authPlugin].filter(Boolean),
  }
})
