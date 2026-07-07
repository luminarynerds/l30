#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * tsc-delta.mjs — compare current `tsc --noEmit` output to a baseline.
 * Exits 1 if NEW error signatures appear vs baseline. Exits 0 if existing
 * errors persist or were fixed (fixes don't auto-shrink the baseline;
 * run --rebaseline deliberately after intentional cleanup, same convention
 * as knip-delta.mjs).
 *
 * Signature = "file::code" (line/col deliberately excluded — unrelated
 * edits shift line numbers and would otherwise false-positive as "new").
 *
 * Modes:
 *   --warn        Print delta, always exit 0 (rollout phase / non-blocking runs).
 *   --rebaseline  Write current signatures to .tsc-baseline.json and exit 0.
 */
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const frontendDir = resolve(__dirname, '..')
const baselinePath = resolve(frontendDir, '.tsc-baseline.json')

const args = new Set(process.argv.slice(2))
const WARN = args.has('--warn')
const REBASE = args.has('--rebaseline')

const ERROR_RE = /^(.+?)\((\d+),(\d+)\): error (TS\d+):/

function runTsc() {
  try {
    execSync('npx tsc --noEmit -p tsconfig.json', { cwd: frontendDir, encoding: 'utf8' })
    return ''
  } catch (e) {
    return (e.stdout || '').toString()
  }
}

function parseSignatures(output) {
  const sigs = new Set()
  for (const line of output.split('\n')) {
    const m = ERROR_RE.exec(line)
    if (m) sigs.add(`${m[1]}::${m[4]}`)
  }
  return sigs
}

const current = parseSignatures(runTsc())

if (REBASE) {
  writeFileSync(baselinePath, JSON.stringify([...current].sort(), null, 2) + '\n')
  console.log(`tsc-delta: baseline written to ${baselinePath} (${current.size} known errors)`)
  process.exit(0)
}

if (!existsSync(baselinePath)) {
  console.error(`tsc-delta: baseline missing at ${baselinePath}; run with --rebaseline first.`)
  process.exit(2)
}

const baseline = new Set(JSON.parse(readFileSync(baselinePath, 'utf8')))
const added = [...current].filter((s) => !baseline.has(s))

if (added.length > 0) {
  console.error(`tsc-delta: ${added.length} NEW type error(s) not in baseline:`)
  for (const s of added) console.error(`  ${s}`)
  if (!WARN) process.exit(1)
}
console.log(`tsc-delta: ${current.size} total errors, 0 new vs baseline` + (added.length ? ` (warn-only, ${added.length} ignored)` : ''))
process.exit(0)
