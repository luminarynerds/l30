#!/usr/bin/env node
/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * CI check: verify that the generated TypeScript API types are up to date
 * with the backend OpenAPI specification.
 *
 * Usage:
 *   node scripts/check-api-types-freshness.mjs
 *
 * Exit codes:
 *   0 — types are up to date
 *   1 — types are stale (regeneration needed)
 *
 * How it works:
 *   1. Runs openapi-typescript against the backend spec
 *   2. Compares the output to the committed schema.d.ts
 *   3. Fails if they differ (someone changed the backend without regenerating)
 *
 * Prerequisites:
 *   The backend openapi.json must already exist. In CI this is produced by:
 *     cd backend && DATABASE_URL=... SECRET_KEY=... python scripts/generate_openapi.py --format json
 */

import { execSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const frontendRoot = resolve(__dirname, '..')
const backendSpec = resolve(frontendRoot, '..', 'backend', 'openapi.json')
const committedTypes = resolve(frontendRoot, 'src', 'api', 'generated', 'schema.d.ts')

// ---------------------------------------------------------------------------
// Preflight
// ---------------------------------------------------------------------------

if (!existsSync(backendSpec)) {
  console.error(
    '❌ backend/openapi.json not found.\n' +
    '   Run "npm run api:generate-spec" first (or generate it in CI).'
  )
  process.exit(1)
}

if (!existsSync(committedTypes)) {
  console.error(
    '❌ src/api/generated/schema.d.ts not found.\n' +
    '   Run "npm run api:generate-types" to create it.'
  )
  process.exit(1)
}

// ---------------------------------------------------------------------------
// Generate fresh types to a temp location and compare
// ---------------------------------------------------------------------------

const tmpOutput = resolve(frontendRoot, 'src', 'api', 'generated', '.schema.d.ts.check')

// openapi-typescript emits no license header; api:generate-types prepends an SPDX block
// afterward. Strip a leading SPDX header from both sides so the comparison is
// apples-to-apples — otherwise this check reports STALE on every run.
function stripLeadingSpdx(s) {
  const m = s.match(/^\/\*\*[\s\S]*?\*\/\n/)
  return m && m[0].includes('SPDX') ? s.slice(m[0].length) : s
}

let result // 'fresh' | 'stale' | 'error'
try {
  execSync(
    `npx openapi-typescript ${backendSpec} -o ${tmpOutput}`,
    { cwd: frontendRoot, stdio: 'pipe' }
  )

  const committed = stripLeadingSpdx(readFileSync(committedTypes, 'utf8'))
  const fresh = stripLeadingSpdx(readFileSync(tmpOutput, 'utf8'))
  result = committed === fresh ? 'fresh' : 'stale'
} catch (err) {
  console.error('❌ Failed to generate fresh types for comparison:', err.message)
  result = 'error'
} finally {
  // Clean up temp file. (Runs before the exits below, which would otherwise skip it.)
  try {
    execSync(`rm -f ${tmpOutput}`, { stdio: 'pipe' })
  } catch {
    // ignore cleanup errors
  }
}

if (result === 'fresh') {
  console.log('✅ API types are up to date with the backend spec.')
  process.exit(0)
}
if (result === 'stale') {
  console.error(
    '❌ API types are STALE — the backend spec has changed.\n' +
    '   Run "npm run api:generate" to regenerate, then commit the result.'
  )
  process.exit(1)
}
process.exit(1) // generation error already logged above
