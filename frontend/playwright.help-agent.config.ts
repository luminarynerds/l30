/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Runs only the staff "Get help" browser pass. Every API call is mocked in the
 * spec, so no backend or auth setup is needed. 127.0.0.1, never localhost
 * (IPv6 loopback is broken on this machine).
 */
import { defineConfig, devices } from "@playwright/test"

const baseURL = "http://127.0.0.1:5173"

export default defineConfig({
  testDir: "./e2e",
  testMatch: /help-agent\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL, actionTimeout: 10000 },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5173 --strictPort",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120 * 1000,
  },
  timeout: 60 * 1000,
  outputDir: "test-results/",
})
