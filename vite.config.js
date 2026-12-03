import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { websiteContentPlugin } from './scripts/website-content-compiler.mjs'
import tailwindcss from '@tailwindcss/vite'
import { isLocalApiUrl } from './src/config/api-url.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const productionApiUrl = env.VITE_API_URL?.trim()
  const target = mode === 'production'
    ? (productionApiUrl && !/REPLACE_WITH_PUBLIC_API_DOMAIN/i.test(productionApiUrl)
      ? productionApiUrl
      : 'https://api.ragnutrition.in')
    : (productionApiUrl || 'http://localhost:3005')
  const siteUrl = env.VITE_SITE_URL?.trim() || 'https://ragnutrition.in'
  if (mode === 'production') {
    for (const [name, value] of [['VITE_API_URL', target], ['VITE_SITE_URL', siteUrl]]) {
      let url
      try { url = new URL(value) } catch { throw new Error(`${name} must be a valid public HTTPS URL for production.`) }
      if (url.protocol !== 'https:' || isLocalApiUrl(value) || /REPLACE_WITH_/i.test(value)) {
        throw new Error(`${name} must be a public HTTPS URL for production; localhost and placeholders are not allowed.`)
      }
    }
  }
  const proxy = isLocalApiUrl(target) ? {
    '/api': {
      target,
      changeOrigin: true,
      rewrite: path => path.replace(/^\/api(?=\/|$)/, ''),
    },
  } : undefined

  return {
    plugins: [websiteContentPlugin(process.cwd()), react(), tailwindcss()],
    server: { host: true, proxy },
    preview: { host: true, proxy },
  }
})
