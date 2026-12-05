import { defineConfig } from '@playwright/test'

const preview = 'http://127.0.0.1:4173'
const deployed = process.env.VOYAGER_E2E_URL

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 180_000,
  use: {
    baseURL: deployed ?? preview,
    channel: 'chrome',
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
  },
  webServer: deployed ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: preview,
    reuseExistingServer: false,
  },
})
