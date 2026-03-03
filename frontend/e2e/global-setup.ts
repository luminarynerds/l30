import { chromium, type FullConfig } from '@playwright/test'

const TEST_USERS = {
  admin: { email: 'admin@library.test', password: 'Admin123!' },
  staff: { email: 'staff.main@library.test', password: 'Admin123!' },
  patron: { email: 'patron.good-standing@library.test', password: 'Admin123!' },
}

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL || 'http://localhost:5173'

  for (const [role, creds] of Object.entries(TEST_USERS)) {
    const browser = await chromium.launch()
    const context = await browser.newContext({ baseURL })
    const page = await context.newPage()

    await page.goto('/login')
    await page.waitForLoadState('domcontentloaded')

    // Fill login form
    const emailField = page.getByLabel(/email/i)
    const passwordField = page.getByLabel(/password/i)

    if (await emailField.count() > 0) {
      await emailField.fill(creds.email)
      await passwordField.fill(creds.password)
      await page.getByRole('button', { name: /log in|sign in/i }).click()

      // Wait for redirect away from login
      try {
        await page.waitForURL(url => !url.toString().includes('/login'), { timeout: 15000 })
      } catch {
        console.warn(`Auth setup for ${role} may have failed - saving state anyway`)
      }
    }

    // Save storage state
    await context.storageState({ path: `e2e/.auth/${role}.json` })
    await browser.close()
  }
}

export default globalSetup
