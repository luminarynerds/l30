<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Pre-compressed `.br` / `.gz` static assets at build time

**Status:** draft
**Date:** 2026-05-16
**Owner:** sam
**Branch:** `feat/precompressed-static-assets`

## Why

The 2026-05-16 catalog audit observed `/opt/l30/frontend/dist/assets/` on the
build host has 652 raw assets and **zero pre-compressed twins**. Sam's
`feedback_l30_brotli_runtime_regression` memory is clear: *L30 nginx brotli
without pre-compressed `.br` files makes perf WORSE; always pre-compress at
build (level 11) so `brotli_static` serves directly.*

State of the world today (2026-05-16):

| Where | `.br` twins | `.gz` twins | Compression source |
|---|---|---|---|
| Build host `dist/` (`npm run build`) | 1 | 0 | nothing — Vite has no compression plugin |
| Prod container `/usr/share/nginx/html/` | 1216 | 1216 | Dockerfile RUN-stage `find … brotli … gzip` step |
| Prod nginx config | `brotli_static on` present | `gzip_static on` **missing** | level-11 br is being served; gzip-only clients fall through to runtime `gzip on` (level 6) |
| `index.html` twins | absent in container | absent | top-level html skipped by Dockerfile compression step |

So prod is *partly* doing the right thing — `ngx_brotli` is compiled in
(`Dockerfile.prod` builder stage), `brotli_static on` is set, and most
JS/CSS chunks have brotli twins. But:

1. The build-host `dist/` lies. Local perf audits, bundle-size reviews, and
   any CI workflow that inspects the built tree see zero twins and reach
   wrong conclusions ("brotli isn't on").
2. `gzip_static on` is missing. The ~3-5% of clients that don't accept br
   (older corporate proxies, some bots) hit runtime gzip level 6, not the
   pre-built level-9 twin.
3. `index.html` (the SPA entry point) is fetched on every cold load and
   is currently runtime-compressed every time. It's small (~7 KB) but it's
   on the critical path for every navigation that misses the SW.

## What changes

### 1. Vite-side compression

Add `vite-plugin-compression2` (canonical pick: maintained fork, supports
brotli + gzip, threshold filter, regex exclude). Configure:

- `brotliCompress` at quality 11 (max). Build-time cost is acceptable;
  builds happen at deploy, not per-request.
- `gzip` at level 9.
- `threshold: 1024` — files <1 KB compress poorly and the brotli header
  cost dominates.
- `exclude: [/\.(br|gz|webp|avif|jpg|jpeg|png|gif|mp3|mp4|webm)$/i]` —
  already-compressed media don't get double-compressed.
- `deleteOriginalAssets: false` (default) — we keep originals as the
  fallback for `Accept-Encoding: identity`.

This emits twins for `.js`, `.css`, `.svg`, `.json`, and `.html` (including
`index.html`).

### 2. nginx-side static fallthrough

Add `gzip_static on;` next to the existing `brotli_static on;` in
`frontend/nginx.conf`. Keep the existing dynamic `gzip on;` / `brotli on;`
directives — they remain as fallback for paths nginx serves dynamically
(API proxy responses, `sub_filter` rewrites of `index.html`, etc.).

### 3. Dockerfile cleanup

The Dockerfile currently has its own RUN-time compression step that runs
`brotli --best` and `gzip -9` over `/usr/share/nginx/html`. Once Vite emits
twins, this step is redundant. We **keep it** in this PR as belt-and-
suspenders (the dist tarball coming from the builder stage will already
have twins; the RUN step's `brotli -k` will see them, error harmlessly, and
move on with `|| true`).

Followup PR can delete the RUN-time compression step and the
`brotli-tools` apk install once we've watched a deploy or two and confirmed
the Vite-emitted twins are byte-equivalent or smaller.

### 4. `sub_filter` interaction

`nginx.conf` rewrites `index.html` via `sub_filter` for SEO meta tags on
`/ebooks`, `/indie`, `/indie/author/register`, and `/about`. `sub_filter`
requires decompressed input, so nginx will **not** serve `index.html.br`
for those locations — it'll grab `index.html`, rewrite it, then runtime-
brotli the result. That's fine: those are 4 specific URLs, not the SPA
fallback. The root `location /` will serve `index.html.br` directly.

This is automatic nginx behavior; we don't need to special-case anything.

## Plugin choice rationale

| Option | Why considered | Decision |
|---|---|---|
| `vite-plugin-compression2` | Active fork, ESM-friendly, supports brotli + gzip in one plugin block, threshold + regex filter, no peer-dep on rollup version | **Chosen** |
| `vite-plugin-compression` | Original, less active, identical API | Skip — fork has bug fixes |
| Native rollup output plugin | Zero deps | Skip — re-implementing what plugin already does |
| Keep Dockerfile-only compression | Status quo | Skip — leaves host dist empty, breaks local perf audits |

## Testing

1. **Build output assertion** (new test in `frontend/test/build-output.spec.ts`):
   After `npm run build`, walk `dist/`, count compressible originals (`.js`,
   `.css`, `.svg`, `.json`, `.html` over threshold), assert matching counts
   for `.br` and `.gz` twins.
2. **Manual curl** post-deploy: `curl -sI -H 'Accept-Encoding: br' …/assets/index-*.js`
   should return `Content-Encoding: br`. Same with `Accept-Encoding: gzip`
   after `gzip_static` is on.
3. **Size sanity check**: compare `wc -c` on the index chunk's `.br` (Vite
   level 11) vs the same chunk runtime-compressed by nginx level 6 —
   expect 15-30% smaller for the level-11 twin.

## Out of scope

- AVIF / WebP conversion for raster images (separate PR; image pipeline is
  its own concern).
- CDN / edge compression (no CDN in front of L30 today).
- HTTP/3 priorities, server push, early hints — orthogonal.
- Removing the Dockerfile RUN-time compression step (followup PR after a
  clean deploy validates Vite twins).
- Compression for backend API responses (FastAPI middleware; different file).

## Risk and rollback

- Build time grows: brotli-11 on the JS bundle adds 30-90 seconds on the
  Vite host. Acceptable — deploys are not hot-path.
- If the plugin produces broken `.br` files, nginx serves the original
  (Vary: Accept-Encoding handles negotiation). Worst case: rollback by
  reverting the `vite.config.ts` change.
- The `Dockerfile.prod` compression RUN step uses `brotli -k` which won't
  overwrite existing `.br` (would error and skip). The `|| true` in the
  xargs sh-c keeps the build green.
