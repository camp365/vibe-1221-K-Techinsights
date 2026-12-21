import { defineConfig } from 'nitro'

export default defineConfig({
  serverDir: './server',
  vercel: { functions: { maxDuration: 300 } },
})
