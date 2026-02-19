import fs from 'node:fs'
import path from 'node:path'

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const srcRoot = path.join(repoRoot, 'src')
const apiRoot = path.join(srcRoot, 'api')

const apiExcludes = [
  `${path.sep}__tests__${path.sep}`,
  `${path.sep}types.ts`,
  `${path.sep}index.ts`,
  `${path.sep}client.ts`,
  `${path.sep}api-client.ts`,
  `${path.sep}MANIFEST.md`,
  `${path.sep}API_REORGANIZATION.md`,
]

const uiRoots = ['components', 'pages', 'routes', 'features', 'hooks', 'services'].map((p) => path.join(srcRoot, p))

function walkFiles(dir, extensions) {
  if (!fs.existsSync(dir)) return []
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const out = []

  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, extensions))
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      out.push(full)
    }
  }

  return out
}

function read(file) {
  return fs.readFileSync(file, 'utf8')
}

function getExportedFunctions(content) {
  const functions = []
  const regex = /export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(/g
  let match
  while ((match = regex.exec(content))) {
    functions.push({ name: match[1], index: match.index })
  }
  return functions
}

function extractEndpoints(content, functions) {
  const endpoints = []
  const regex = /fetchApi(?:<[^>]+>)?\(\s*(["'`])(\/[A-Za-z0-9_\-/:${}.]+)\1/g
  let match

  while ((match = regex.exec(content))) {
    const endpoint = match[2]
    const callIndex = match.index
    let functionName = 'unknown'

    for (const fn of functions) {
      if (fn.index <= callIndex) functionName = fn.name
      else break
    }

    endpoints.push({ endpoint, functionName })
  }

  return endpoints
}

function toRelative(file) {
  return path.relative(repoRoot, file)
}

const apiFiles = walkFiles(apiRoot, ['.ts', '.tsx']).filter((file) => !apiExcludes.some((fragment) => file.includes(fragment)))
const uiFiles = uiRoots.flatMap((dir) => walkFiles(dir, ['.ts', '.tsx']))
const uiSources = uiFiles.map((file) => ({ file, content: read(file) }))

const endpoints = new Map()

for (const apiFile of apiFiles) {
  const content = read(apiFile)
  const functions = getExportedFunctions(content)

  for (const row of extractEndpoints(content, functions)) {
    if (!endpoints.has(row.endpoint)) {
      endpoints.set(row.endpoint, {
        endpoint: row.endpoint,
        sources: [],
        functionNames: new Set(),
        uiReferences: new Set(),
      })
    }

    const entry = endpoints.get(row.endpoint)
    entry.sources.push(toRelative(apiFile))
    entry.functionNames.add(row.functionName)
  }
}

for (const entry of endpoints.values()) {
  const fnPatterns = [...entry.functionNames].map((fn) => new RegExp(`\\b${fn}\\b`))
  const endpointEscaped = entry.endpoint.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const endpointPattern = new RegExp(endpointEscaped)

  for (const { file, content } of uiSources) {
    if (fnPatterns.some((pattern) => pattern.test(content)) || endpointPattern.test(content)) {
      entry.uiReferences.add(toRelative(file))
    }
  }
}

const rows = [...endpoints.values()]
  .map((entry) => ({
    endpoint: entry.endpoint,
    sourceFiles: [...new Set(entry.sources)].sort(),
    functionNames: [...entry.functionNames].sort(),
    uiReferences: [...entry.uiReferences].sort(),
  }))
  .sort((a, b) => a.endpoint.localeCompare(b.endpoint))

const covered = rows.filter((r) => r.uiReferences.length > 0)
const uncovered = rows.filter((r) => r.uiReferences.length === 0)

const report = {
  generatedAt: new Date().toISOString(),
  totalApiFilesScanned: apiFiles.length,
  uniqueEndpointsDiscovered: rows.length,
  endpointsWithUiReferences: covered.length,
  endpointsWithoutUiReferences: uncovered.length,
  endpointCoveragePct: rows.length ? Number(((covered.length / rows.length) * 100).toFixed(2)) : 0,
  uncovered,
}

const reportDir = path.join(repoRoot, 'reports')
fs.mkdirSync(reportDir, { recursive: true })
fs.writeFileSync(path.join(reportDir, 'ui-api-coverage.json'), JSON.stringify(report, null, 2))

const md = [
  '# UI Component Coverage for API Endpoints',
  '',
  `Generated: ${report.generatedAt}`,
  '',
  `- API files scanned: **${report.totalApiFilesScanned}**`,
  `- Unique endpoints discovered via fetchApi(...): **${report.uniqueEndpointsDiscovered}**`,
  `- Endpoints with at least one UI-layer reference: **${report.endpointsWithUiReferences}**`,
  `- Endpoints with no UI-layer reference found: **${report.endpointsWithoutUiReferences}**`,
  `- Coverage: **${report.endpointCoveragePct}%**`,
  '',
  'UI layer includes: `src/components`, `src/pages`, `src/routes`, `src/features`, `src/hooks`, `src/services`.',
  '',
  '## Endpoints missing UI references',
  '',
  '| Endpoint | API Function(s) | API Source File(s) |',
  '| --- | --- | --- |',
  ...uncovered.map(
    (r) =>
      `| \`${r.endpoint}\` | \`${r.functionNames.join(', ') || 'unknown'}\` | \`${r.sourceFiles.join(', ')}\` |`
  ),
  '',
  '> Static analysis note: this checks for direct endpoint-string or API function-name references in UI-layer files. Dynamic indirection can still require manual verification.',
  '',
]

fs.writeFileSync(path.join(reportDir, 'ui-api-coverage.md'), md.join('\n'))

console.log(`Wrote ${toRelative(path.join(reportDir, 'ui-api-coverage.json'))}`)
console.log(`Wrote ${toRelative(path.join(reportDir, 'ui-api-coverage.md'))}`)
console.log(`Coverage: ${report.endpointCoveragePct}% (${report.endpointsWithUiReferences}/${report.uniqueEndpointsDiscovered})`)
