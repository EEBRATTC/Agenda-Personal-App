import { defineConfig } from '@playwright/test'

const preview = process.env.AGENDA_PREVIEW === '1'
const port = preview ? 4181 : 5181
const url = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests/browser',
  outputDir: preview ? './node_modules/.cache/agenda-playwright-preview' : './node_modules/.cache/agenda-playwright',
  workers: 1,
  timeout: 35000,
  use: { baseURL: url, channel: 'msedge', viewport: { width: 1440, height: 900 } },
  webServer: {
    command: `npm run ${preview ? 'preview' : 'dev'} -- --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`,
    url,
    reuseExistingServer: false,
    timeout: 60000,
  },
})
