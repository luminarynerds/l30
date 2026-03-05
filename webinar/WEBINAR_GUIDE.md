# Fork Your Own ILS — Webinar Presenter Guide

A step-by-step guide for running a webinar that teaches participants how to
fork the LSC Library System and configure it as their own ILS.

---

## Pre-Webinar Checklist

### Attendee Prerequisites (send with registration confirmation)

```
To participate in the live workshop, please have the following ready:

1. A GitHub account (free): https://github.com/signup
2. Docker Desktop installed: https://www.docker.com/products/docker-desktop
3. Git installed: https://git-scm.com/downloads
4. A terminal (Terminal on Mac, PowerShell/WSL on Windows)
5. A code editor (VS Code recommended)
6. At least 4 GB of free RAM and 5 GB of disk space

Optional but helpful:
- Basic familiarity with the command line
- A text editor you're comfortable with
```

### Presenter Setup (do before going live)

- [ ] Pre-build Docker images so `docker compose up` is fast during demo
- [ ] Pre-record a video of the `docker compose up --build` step (3-5 min build)
- [ ] Have `webinar/.env.webinar` open in editor, ready to show
- [ ] Have `backend/app/api/v1/registry.py` open in another tab
- [ ] Have `FORK_GUIDE.md` open as a reference
- [ ] Test the full fork flow on a clean machine to find gotchas
- [ ] Have the seed script ready: `webinar/seed_anytown.py`
- [ ] Prepare a browser with `http://localhost:8080` bookmarked
- [ ] Have slides ready for the architecture overview (or use the README)

---

## Webinar Agenda (90 minutes)

### Part 1: Welcome & Architecture Overview (10 min)

**Talking points:**

- What is an ILS? (catalog, circulation, patron management, reporting)
- Why fork instead of starting from scratch?
  - 940+ database tables, 114 feature modules, years of development
  - Everything you need is already built — you just configure it
- Architecture at a glance:
  - **Backend**: FastAPI + PostgreSQL + Redis (Python)
  - **Frontend**: React + Vite + Tailwind (TypeScript)
  - **Deployment**: Docker Compose — one command to run everything
- Show the repo on GitHub, point out `FORK_GUIDE.md`

**Slide suggestion:** A simple diagram showing:
```
┌──────────────┐     ┌──────────────┐
│   Frontend   │────▶│  Backend API │
│  React/Vite  │     │   FastAPI    │
└──────────────┘     └──────┬───────┘
                            │
                    ┌───────┴───────┐
                    │               │
               ┌────▼────┐   ┌─────▼────┐
               │PostgreSQL│   │  Redis   │
               └──────────┘   └──────────┘
```

---

### Part 2: Live Demo — Fork & Run (15 min)

**Do this live. It's the wow moment.**

```bash
# Step 1: Fork on GitHub (show the button)
# Then clone YOUR fork:
git clone https://github.com/YOUR-USERNAME/lsc.git my-library
cd my-library

# Step 2: Use the webinar env file
cp webinar/.env.webinar .env

# Step 3: Start everything
docker compose up -d --build
```

> **Tip:** While Docker builds (3-5 min), switch to your pre-built
> environment or show the pre-recorded video. Fill the time by walking
> through what Docker is doing: "It's setting up PostgreSQL, Redis,
> building the Python backend, building the React frontend..."

```bash
# Step 4: Verify it's running
docker compose ps

# Step 5: Open your library
# Open browser to http://localhost:8080
```

**Demo moment:** Show the running library. "This is your library. Every feature
you see here is already built and ready to use."

---

### Part 3: Rebranding Your Library (15 min)

Open `webinar/.env.webinar` and walk through the identity section:

```bash
# Open the env file in your editor
code webinar/.env.webinar
```

**Live edits to make:**

```env
# Change these to your library's name
PRODUCT_NAME=Springfield Public Library
PRODUCT_SLUG=springfield-library
PRODUCT_FULL_NAME=Springfield Public Library System
PRODUCT_TAGLINE=Books and Beyond
ORG_NAME=Springfield Public Library
ORG_SLUG=springfield

API_TITLE=Springfield Library API
CARD_PREFIX=SPL
```

```bash
# Restart the backend to pick up changes
docker compose restart backend
```

**Demo moment:** Refresh `http://localhost:8080` — the UI now shows your
library name instead of LSC Library.

**Explain the branding architecture:**
- All these values come from `backend/app/core/branding.py`
- The code reads environment variables, so you never edit source code
- This same pattern applies to email addresses, URLs, card prefixes

---

### Part 4: Module Selection (15 min)

Open `backend/app/api/v1/registry.py` and explain:

**Key concept:** "This file controls which features are active. Each
`register_*_routers()` call enables a group of API endpoints. Comment out
what you don't need."

**Show the webinar reference file:**

```bash
# Show the minimal configuration
cat webinar/registry_minimal.py
```

**Walk through the categories:**

| Category | What It Does | Small Library Needs It? |
|----------|-------------|------------------------|
| Auth, Catalog, Circulation, Admin | Core ILS | Yes — always keep |
| Events & Programs | Event calendar, registration | Probably yes |
| Meeting Rooms | Room booking | If you have rooms |
| Acquisitions | Purchase orders, vendors | If you buy materials |
| Learning Platform | Online courses, certificates | Probably not at first |
| Indie Platform | Self-publishing for authors | Niche — disable |
| AI Tools | LLM-powered features | Needs Ollama — disable for now |
| Home Delivery | ADA delivery service | If you offer delivery |
| Legal Resources | Court forms, legal guides | Specialized — disable |

**Live demo:** Comment out a few router groups, restart, show that the
API has fewer features.

```python
# In registry.py, comment out:
# register_indie_platform_routers(app)
# register_legal_routers(app)
# register_wellness_routers(app)
# register_ai_routers(app)
```

```bash
docker compose restart backend
# Refresh the UI — those features are gone
```

---

### Part 5: Seed Data & Customization (15 min)

**Run the seed script:**

```bash
# Copy the seed script into the container and run it
docker compose exec backend python /app/webinar/seed_anytown.py
```

> Note: If the webinar directory isn't mounted in Docker, copy it first:
> ```bash
> docker compose cp webinar/seed_anytown.py backend:/app/webinar/seed_anytown.py
> docker compose exec backend python /app/webinar/seed_anytown.py
> ```

**Demo moments:**

1. Show the test accounts were created (try logging in via the UI)
2. Browse the catalog via the library UI
3. Show the events via the calendar

**Walk through customizable policies:**

```env
# In .env — these control your library's rules:
LOAN_PERIOD_DAYS=21        # How long can patrons keep books?
HOLD_EXPIRY_DAYS=7         # How long do holds last?
FINE_BASE_DAILY_RATE=0.25  # Daily overdue fine
FINE_MAX_PER_USER=25.00    # Maximum total fines
```

**Explain what to customize:**
- The seed script data (edit the CATALOG_ITEMS list for your books)
- Fine structure (edit the FINE_* env vars)
- Circulation policies (loan periods, hold limits)
- Optional integrations (SIP2, OverDrive, Z39.50)

---

### Part 6: What's Next & Production (10 min)

**Frontend customization (brief overview):**

- The React frontend reads branding from translation files
- Key files to edit:
  - `frontend/src/i18n/translations/en.json` — library name, contact info
  - `frontend/index.html` — page title, meta tags
  - `frontend/public/manifest.json` — PWA app name
- Colors come from the design system (already configurable)
- Or: build your own frontend — the backend is a pure REST API

**Going to production:**

1. Get a VPS (DigitalOcean, Linode, Hetzner — $20-40/month)
2. Point your domain to the server
3. Set up SSL with Let's Encrypt (nginx config included)
4. Use `docker-compose.prod.yml` for production settings
5. Generate real secrets (never use the webinar demo values!)
6. Enable PII encryption (`PII_ENCRYPTION_ENABLED=true`)
7. Set up backups using standard PostgreSQL tools (`pg_dump`, `pg_restore`)

**Staying in sync with upstream:**
```bash
# Add the original repo as upstream
git remote add upstream https://github.com/luminarynerds/lsc.git

# Periodically pull updates
git fetch upstream
git merge upstream/main
```

---

### Part 7: Q&A (10 min)

**Common questions to prepare for:**

- **"How much does hosting cost?"**
  A small VPS with 4 GB RAM runs the full stack. ~$20-40/month.

- **"Can I use this with my existing OPAC?"**
  Yes — the backend is a standard REST API. Any frontend can call it.

- **"Does it support MARC records?"**
  Yes — there's Z39.50 copy cataloging from Library of Congress and OCLC,
  plus BIBFRAME/RDF support.

- **"What about SIP2 for self-checkout machines?"**
  Built in. Set `SIP2_ENABLED=true` and configure your terminal.

- **"Is this production-ready?"**
  The system includes PII encryption, audit logging, rate limiting, and
  GDPR/CCPA compliance features. Enable them for production.

- **"What if I just want the backend and build my own frontend?"**
  That's explicitly supported. The backend generates an OpenAPI spec you
  can use to auto-generate typed API clients.

---

## Files Reference

| File | Purpose |
|------|---------|
| `webinar/.env.webinar` | Pre-filled env for workshop attendees |
| `webinar/seed_anytown.py` | Generic seed script (Anytown Public Library) |
| `webinar/registry_minimal.py` | Minimal router config reference |
| `FORK_GUIDE.md` | Full fork documentation (already in repo) |
| `backend/app/core/branding.py` | Branding config (env-overridable) |
| `backend/app/api/v1/registry.py` | Module enable/disable |
| `.env.example` | Complete env var reference (467 lines) |

---

## Recording & Distribution

After the webinar:

1. Upload the recording to YouTube (unlisted or public)
2. Share the repo link with the `FORK_GUIDE.md` highlighted
3. Share the `webinar/` directory as a quick-start kit
4. Consider a follow-up office hours session for hands-on help
