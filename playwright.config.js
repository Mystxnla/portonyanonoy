import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  workers: 1,
  use: {baseURL:'http://127.0.0.1:4289', channel:process.env.CI ? undefined : 'chrome'},
  webServer: {
    command:'npm run build && npm run preview -- --host 127.0.0.1 --port 4289 --strictPort --bypass-lock',
    url:'http://127.0.0.1:4289'
  }
})
