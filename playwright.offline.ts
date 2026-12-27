import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir:'./tests/offline', testMatch:'*.pw.ts', workers:1, timeout:90000,
  outputDir:'./node_modules/.cache/agenda-offline-results',
  use:{channel:'msedge'}
})
