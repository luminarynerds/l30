#!/usr/bin/env node
/**
 * Request-body drift checker: compares each @/lib/api-client fetchApi call's body
 * field set against the backend OpenAPI request schema.
 *
 * Usage: node scripts/check-api-request-bodies.mjs --openapi ../backend/openapi.json
 * Exit 1 iff any ERROR (extra field on an extra="forbid" schema).
 *
 * Note: ts-morph type resolution loads referenced files on demand; if memory is
 * tight on the VPS, run with: node --max-old-space-size=2048 scripts/...
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildOracle, normalizePath } from './lib/openapi-oracle.mjs'

const API_BASE = '/api/v1'

/** Pure comparison — unit-tested without ts-morph or disk. */
export function compareCallsToOracle(calls, oracle) {
  const errors = []
  const warnings = []
  for (const c of calls) {
    if (c.status !== 'resolved') continue
    const key = `${c.method} ${normalizePath(API_BASE + c.path)}`
    const entry = oracle.get(key)
    if (!entry) {
      warnings.push({ kind: 'endpoint-not-in-spec', ...c })
      continue
    }
    if (!entry.hasJsonBody) continue
    for (const f of c.bodyFields) {
      if (!entry.properties.has(f.name) && entry.strict) {
        errors.push({ kind: 'extra-field', field: f.name, schemaName: entry.schemaName, ...c })
      }
    }
    const sent = new Set(c.bodyFields.filter((f) => !f.optional).map((f) => f.name))
    for (const req of entry.required) {
      if (!sent.has(req)) warnings.push({ kind: 'missing-required', field: req, schemaName: entry.schemaName, ...c })
    }
  }
  return { errors, warnings }
}

function loadOracle(argv) {
  const i = argv.indexOf('--openapi')
  if (i < 0) throw new Error('Missing --openapi <file>')
  const p = path.isAbsolute(argv[i + 1]) ? argv[i + 1] : path.resolve(process.cwd(), argv[i + 1])
  return buildOracle(JSON.parse(fs.readFileSync(p, 'utf8')))
}

async function main() {
  const { Project } = await import('ts-morph')
  const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const oracle = loadOracle(process.argv)

  const { scanWrappers } = await import('./lib/wrapper-scan.mjs')
  const project = new Project({
    tsConfigFilePath: path.join(frontendRoot, 'tsconfig.json'),
    skipAddingFilesFromTsConfig: true,
  })
  project.addSourceFilesAtPaths(path.join(frontendRoot, 'src/api/**/*.ts'))
  const calls = scanWrappers(project)

  const { errors, warnings } = compareCallsToOracle(calls, oracle)
  const counts = calls.reduce((a, c) => ((a[c.status] = (a[c.status] || 0) + 1), a), {})

  for (const e of errors) {
    console.error(`ERROR ${e.kind}: '${e.field}' not allowed on ${e.schemaName} (${e.method} ${e.path}) — ${path.relative(frontendRoot, e.file)}:${e.line}`)
  }
  for (const w of warnings) {
    console.warn(`WARN ${w.kind}: ${w.field ?? ''} (${w.method} ${w.path}) — ${path.relative(frontendRoot, w.file)}:${w.line}`)
  }
  console.log(`\nchecked: resolved=${counts.resolved || 0} unresolved-path=${counts['unresolved-path'] || 0} unresolved-body=${counts['unresolved-body'] || 0}`)
  console.log(`errors=${errors.length} warnings=${warnings.length}`)
  if (errors.length > 0) process.exit(1)
}

// Run main() only as a CLI, not when imported by tests.
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => { console.error(err); process.exit(2) })
}
