import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const pages = ['/', '/catalog', '/events', '/login', '/contact', '/digital', '/accessibility']

for (const path of pages) {
  test(`axe contrast: ${path}`, async ({ page }) => {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .analyze()
    const contrastViolations = results.violations.filter(v => v.id === 'color-contrast')
    if (contrastViolations.length > 0) {
      for (const v of contrastViolations) {
        for (const node of v.nodes) {
          console.log(`CONTRAST_FAIL|${path}|${node.html.slice(0, 150)}|${node.failureSummary}`)
        }
      }
    }
    expect(contrastViolations.length).toBe(0)
  })
}
