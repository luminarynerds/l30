#!/usr/bin/env node
/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Static i18n key-existence check.
 *
 * Scans frontend/src for literal-key calls to t() and getTranslation()
 * and asserts each dotted key exists in src/i18n/translations/en.json.
 *
 * Dynamic calls (variable arg) are skipped. Lines with `// i18n-dynamic-ok`
 * are skipped entirely.
 *
 * Exit codes:
 *   0  no missing keys (or warn-only mode)
 *   1  missing keys found (strict mode)
 *
 * Flags:
 *   --warn   report but exit 0
 *   --json   JSON output
 *   --staged scan only files staged for commit (pre-commit hook use)
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, resolve, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const FRONTEND_ROOT = resolve(__dirname, '..')
const SRC_ROOT = join(FRONTEND_ROOT, 'src')
const EN_JSON_PATH = join(FRONTEND_ROOT, 'src/i18n/translations/en.json')

const args = new Set(process.argv.slice(2))
const WARN_ONLY = args.has('--warn')
const JSON_OUT = args.has('--json')
const STAGED = args.has('--staged')

// Match t('key.path') / t("key.path") / getTranslation('key', ...)
// Excludes template literals and variables. Allows optional whitespace.
const CALL_RE = /(?<![A-Za-z0-9_$.])(t|getTranslation)\s*\(\s*(['"])([A-Za-z_][A-Za-z0-9_.-]*)\2/g

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry)
    const s = statSync(p)
    if (s.isDirectory()) {
      if (entry === 'node_modules' || entry === '__tests__' || entry === 'translations') continue
      walk(p, out)
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.(test|spec|stories)\.(ts|tsx)$/.test(entry) && !entry.endsWith('.d.ts')) {
      out.push(p)
    }
  }
  return out
}

function loadEn() {
  const raw = readFileSync(EN_JSON_PATH, 'utf8')
  return JSON.parse(raw)
}

function hasKey(obj, dotted) {
  const parts = dotted.split('.')
  let cur = obj
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in cur) {
      cur = cur[p]
    } else {
      return false
    }
  }
  return typeof cur === 'string'
}

function fileList() {
  if (STAGED) {
    const out = execSync('git diff --cached --name-only --diff-filter=ACM', { cwd: FRONTEND_ROOT, encoding: 'utf8' })
    return out
      .split('\n')
      .filter(Boolean)
      .map((p) => resolve(FRONTEND_ROOT, '..', p))
      .filter((p) => p.startsWith(SRC_ROOT) && /\.(ts|tsx)$/.test(p) && !/\.(test|spec|stories|d)\.(ts|tsx)$/.test(p) && !/__tests__/.test(p))
      .filter(existsSync)
  }
  return walk(SRC_ROOT)
}

function main() {
  const en = loadEn()
  const files = fileList()
  const missing = []
  let totalCalls = 0

  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    const lines = text.split('\n')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.includes('i18n-dynamic-ok')) continue
      CALL_RE.lastIndex = 0
      let m
      while ((m = CALL_RE.exec(line)) !== null) {
        totalCalls++
        const key = m[3]
        if (!hasKey(en, key)) {
          missing.push({ file: relative(FRONTEND_ROOT, file), line: i + 1, key, fn: m[1] })
        }
      }
    }
  }

  if (JSON_OUT) {
    process.stdout.write(JSON.stringify({ totalCalls, missing }, null, 2) + '\n')
  } else {
    if (missing.length === 0) {
      console.log(`[lint:i18n] OK -- ${totalCalls} literal t()/getTranslation() calls, 0 missing keys`)
    } else {
      console.log(`[lint:i18n] ${missing.length} missing key${missing.length === 1 ? '' : 's'} across ${totalCalls} literal calls:`)
      const byKey = new Map()
      for (const r of missing) {
        if (!byKey.has(r.key)) byKey.set(r.key, [])
        byKey.get(r.key).push(`${r.file}:${r.line}`)
      }
      for (const [k, locs] of [...byKey.entries()].sort()) {
        console.log(`  ${k}`)
        for (const l of locs) console.log(`    ${l}`)
      }
    }
  }

  if (missing.length > 0 && !WARN_ONLY) process.exit(1)
}

main()
