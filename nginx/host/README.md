# Host nginx vhosts (source of truth)

These are the **host-level** nginx server blocks that live on the VPS at
`/etc/nginx/sites-enabled/` and terminate TLS, enforce the Cloudflare
origin-IP allowlist, and proxy into the Docker containers. They are distinct
from the **container** nginx config (`../nginx.prod.conf`, baked into the
`l30-nginx` image) and the frontend container config (`../../frontend/nginx.conf`).

## Why this is here

The host vhosts were never under version control: hand-edited, root-owned files
in `/etc/`, with `.bak-<timestamp>` / `.pre-aop` copies as the only history. A
rebuild or hand-edit could silently drop changes (e.g. the Umami analytics
`location = /script.js` + `location = /api/send` proxies, which broke l30.org
analytics on 2026-05-12 when an unsaved edit was wiped). This directory is the
tracked source of truth so any drift shows up as a real diff.

## Not auto-applied (yet)

There is **no deploy step that pushes these to the host**. They are applied by
hand:

```bash
sudo cp nginx/host/l30.conf /etc/nginx/sites-enabled/l30
sudo nginx -t && sudo systemctl reload nginx
```

If you edit the live `/etc/nginx/...` file directly, copy it back here and
commit, or this snapshot drifts. Wiring an idempotent apply/check (CI diff of
live-vs-repo, or an Ansible task) is the obvious next step.

## Files

- `l30.conf` — `l30.org` / `www.l30.org`. TLS, Cloudflare allowlist, proxies to
  `l30-nginx` on `127.0.0.1:8081`, `/daily/` static alias, and the Umami
  first-party analytics proxies (`/script.js`, `/api/send` -> `umami:3000`).

Not yet tracked here (follow-up): `logs.l30.org`, `metislib`, and the other
sites-enabled vhosts.
