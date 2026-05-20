<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Plan — Pre-compressed `.br` / `.gz` static assets

**Spec:** [2026-05-16-l30-precompressed-static-assets-design.md](../specs/2026-05-16-l30-precompressed-static-assets-design.md)
**Branch:** `feat/precompressed-static-assets`
**Status:** ready

## Tasks

### 1. Install plugin

- Verify not present: `grep vite-plugin-compression2 frontend/package.json` (none expected).
- `cd frontend && npm install -D vite-plugin-compression2`
- Commit `package.json` + `package-lock.json`.

### 2. Test first — assertion that build emits twins

Write `frontend/test/build-output.test.ts`:

- Setup: assumes `dist/` was built (skip with `it.skipIf` if `dist/` missing).
- Walk `dist/`, group files by base name.
- For every `.js`, `.css`, `.svg`, `.json`, `.html` over 1024 bytes:
  - Assert `<file>.br` exists and is smaller than original.
  - Assert `<file>.gz` exists and is smaller than original.
- Tiny files (≤ 1024 B) excluded from the assertion.

Run: `npx vitest run test/build-output.test.ts` — expect failure (no twins yet).

### 3. Wire plugin into vite.config.ts

Add to `vite.config.ts` plugins array:

```ts
import { compression } from 'vite-plugin-compression2'
import { constants as zlibConstants } from 'node:zlib'

// in plugins:
compression({
  algorithm: 'brotliCompress',
  exclude: [/\.(br|gz|webp|avif|jpe?g|png|gif|mp3|mp4|webm|woff2?)$/i],
  threshold: 1024,
  deleteOriginalAssets: false,
  compressionOptions: {
    params: {
      [zlibConstants.BROTLI_PARAM_QUALITY]: 11,
    },
  },
}),
compression({
  algorithm: 'gzip',
  exclude: [/\.(br|gz|webp|avif|jpe?g|png|gif|mp3|mp4|webm|woff2?)$/i],
  threshold: 1024,
  deleteOriginalAssets: false,
  compressionOptions: { level: 9 },
}),
```

(Verify exact API against installed plugin version's TypeScript types.)

### 4. Build + verify

- `npm run build` (expect noticeable extra time at the end for brotli-11).
- `find dist -name '*.br' | wc -l` and `find dist -name '*.gz' | wc -l` — both should be > 600.
- `ls dist/index.html*` — both twins present.
- Spot check: compare sizes of a representative chunk:
  ```
  ls -l dist/assets/index-*.js dist/assets/index-*.js.br dist/assets/index-*.js.gz
  ```
- Re-run `npx vitest run test/build-output.test.ts` — green.

### 5. tsc check

`npx tsc -p tsconfig.json --noEmit 2>&1 | grep 'error TS' | wc -l` — confirm no new errors introduced. (Existing TS debt unchanged.)

### 6. Add `gzip_static on` to nginx.conf

In `frontend/nginx.conf`, next to the existing `brotli_static on;` line, add:

```nginx
gzip_static on;
```

Place it inside the `gzip on; …` block alongside `gzip_vary on`. Keep all
existing dynamic compression directives — they remain the fallback for
non-static responses (sub_filter rewrites, anything generated at request time).

### 7. Verify Dockerfile compatibility

- Read `frontend/Dockerfile.prod`. The existing build stage runs `npm run build`,
  which will now produce twins — they get copied into stage 3 with the rest
  of `dist/`.
- The existing RUN-stage compression step uses `brotli -k` (no overwrite) and
  `gzip -9 -k`. With pre-existing twins, `brotli -k` errors on `.br` already
  present; the `|| true` in the xargs sh-c keeps the build green. Confirm
  by reading the RUN line.
- No Dockerfile changes needed for this PR.

### 8. Commit + push + PR

- Commits to keep:
  - `chore(frontend): add vite-plugin-compression2 dependency`
  - `feat(frontend): pre-compress dist with brotli-11 + gzip-9 at build`
  - `feat(nginx): enable gzip_static alongside brotli_static`
  - `test(frontend): assert build emits .br + .gz twins for compressible assets`
  - `docs: spec + plan for precompressed static assets`
- Push: `git push -u origin feat/precompressed-static-assets`
- `gh pr create` with body covering: problem (cite audit + memory), what
  changed (Vite plugin + nginx static directive), measured savings (level-11
  br vs runtime level-6 br), test plan, out of scope.

## Verification gates (pre-PR)

- `npx tsc --noEmit` — no new errors
- `npx vitest run test/build-output.test.ts` — green
- `npm run build` — succeeds, produces twins
- Spot check: `ls -lh dist/assets/index-*.js*` shows br < gz < original

## Non-goals (won't be in this PR)

- Removing the Dockerfile RUN-stage compression (followup, after one clean prod deploy)
- AVIF/WebP image pipeline
- Backend (FastAPI) response compression
- CDN / edge work
