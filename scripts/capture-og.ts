import { chromium } from 'playwright-core'

// Renders the 1200x630 Open Graph image from the running app, with the sample icon already generated.
const address = 'http://127.0.0.1:4173/'
const output = 'public/og-image.png'

async function waitForServer() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const response = await fetch(address)
      if (response.ok) return
    } catch {
      // The development server is still starting.
    }
    await Bun.sleep(100)
  }
  throw new Error(`Faviconka did not start at ${address}`)
}

const server = Bun.spawn(['bunx', 'vite', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdout: 'ignore',
  stderr: 'inherit',
})

try {
  await waitForServer()
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' })
  await page.goto(address, { waitUntil: 'networkidle' })
  await page.addStyleTag({
    content: '*, *::before, *::after { animation: none !important; transition: none !important; }',
  })
  await page.getByRole('button', { name: 'Try a sample icon' }).click()
  await page.getByText('2. How it looks').waitFor({ timeout: 15000 })
  // Leave out the upload card and the options so the hero and the previews fit the card.
  await page.addStyleTag({ content: '[aria-labelledby="source-heading"], .options { display: none; }' })
  await page.screenshot({ path: output })
  await browser.close()
} finally {
  server.kill()
}
