import { offlineBuild } from './pwa/build.ts'
import metadata from './package.json' with { type: 'json' }
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  define: { __AGENDA_VERSION__: JSON.stringify(metadata.version) },
  plugins: [react(), tailwindcss(), offlineBuild()],
})
