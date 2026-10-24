# Staff Help Agent, Support Hub: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private service Sam runs that holds the Claude key, answers staff help chats for every connected L30 library, files tickets, enforces each library's tier and cap, and shows the "Needs you" overview.

**Architecture:** FastAPI + Postgres, in its own private repo `~/Projects/l30-support-hub` (GitHub `luminarynerds/l30-support-hub`, private). Libraries call it; it never calls them. Each `/v1/turns` call advances one conversation by one model step using a manual tool loop: hub-side tools (`search_docs`, `open_ticket`, `set_topic`) run inline; library-side tools end the request with `status: tool_calls` and resume when the library posts `tool_results`. The full message history, including every `response.content` block exactly as returned, is stored per conversation (append-only).

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy async + asyncpg, Alembic, `anthropic` SDK, Jinja2, pytest, Docker Compose.

**Spec:** `docs/specs/2026-10-24-staff-help-agent-design.md` (L30 repo). Protocol and library tool definitions: "Hub protocol v1" in `docs/specs/2026-10-24-staff-help-agent-plan-library.md`; that section is the contract and this plan does not restate it.

## Global Constraints

- Private repo. Nothing from it ships in public L30.
- Model from env `HELP_AGENT_MODEL`, default `claude-opus-5-5`; `output_config={"effort": "low"}` (chat route); omit `thinking` (adaptive is always on for this model); `tool_choice={"type": "auto"}` (forced tool choice 400s on this model); `strict: true` on every tool; `max_tokens=16000`, non-streaming.
- Refusal fallback on by default: `client.beta.messages.create(..., betas=["server-side-fallback-2026-07-01"], fallbacks="default")`. Check `stop_reason` before reading `content`; on `"refusal"` reply "I can't help with that one. Want me to open a ticket?" and keep the conversation open.
- System prompt is a frozen string with `cache_control: {"type": "ephemeral"}`; nothing per-request (dates, library names, staff names) goes in it. Library and staff context go in the first user turn.
- History is append-only: append `response.content` as returned (as `model_dump()` dicts); never edit or drop earlier messages.
- Staff name and email are stored on the conversation and ticket (for Sam's reply) but never sent to the model; the model sees only staff role.
- Library credentials: 32-byte random token shown once at creation; stored as sha256 only.
- Tier and cap enforced here only (spec call): a conversation counts against the cap when it is created; at the cap `/v1/turns` with no `conversation_id` returns `status: cap_reached`; existing conversations continue; `/v1/tickets` always works. Paid tier: `monthly_cap` null means no cap.
- Sam replies to tickets by email in v1: ticket creation emails `HUB_SUPPORT_INBOX` via Resend (`RESEND_API_KEY`) with reporter name/email as reply-to.
- Overview at `/admin` behind HTTP basic auth (`HUB_ADMIN_USER`, `HUB_ADMIN_PASSWORD_HASH`, bcrypt).
- New UI passes the a11y gate.

## Review Focus

1. **Two requests for the same conversation at once** (double-click, retry after timeout): the second waits or gets 409; history never gets two interleaved model turns. Test in Task 4 (row lock on the conversation).
2. **Library posts `tool_results` whose ids don't match the pending `tool_use` blocks** (stale tab, replay): 409, history unchanged. Test in Task 4.
3. **Anthropic API down or rate-limited:** the turn returns 503 with a plain message; no partial assistant turn is stored. Test in Task 4.
4. **Revoked or disabled library keeps calling:** 401 on every route, including `/v1/tickets`. Test in Task 2.
5. **Ticket email fails to send:** the ticket is still saved and shows on the overview; the failure is logged. Test in Task 5.

---

### Task 1: Repo, schema, and library admin CLI

**Files:**
- Create: `pyproject.toml`, `hub/__init__.py`, `hub/config.py`, `hub/db.py`, `hub/models.py`, `hub/cli.py`, `alembic.ini`, `alembic/env.py`, `alembic/versions/0001_initial.py`, `tests/conftest.py`
- Test: `tests/test_cli.py`

**Interfaces:**
- Produces:
  - `Library(id, slug unique, name, credential_sha256, tier 'free'|'paid', monthly_cap int|None, enabled bool, created_at)`
  - `Conversation(id uuid, library_id, staff_name, staff_email, staff_role, l30_version, messages JSONB list, pending_tool_use_ids JSONB list, topic str|None, status 'open'|'resolved'|'ticketed', created_at, updated_at)`
  - `Ticket(id, public_id 'T-' + 6 base32 chars, library_id, conversation_id|None, summary, description, attempted_steps, category, severity 'low'|'normal'|'high', status 'open'|'closed', email_sent bool, created_at, closed_at)`
  - `DocChunk(id, source_path, heading, content, tsv tsvector generated from heading+content, GIN index)`
  - `UsageMonth(library_id, month 'YYYY-MM', conversations int, input_tokens int, output_tokens int, cache_read_tokens int; unique(library_id, month))`
  - CLI: `python -m hub.cli add-library <slug> <name> --tier free|paid [--cap N]` prints the credential once; `revoke-library <slug>`; `set-tier <slug> free|paid [--cap N]`.

- [ ] **Step 1: Write the failing tests**

```python
def test_add_library_prints_credential_once_and_stores_hash(cli_db, capsys):
    run_cli(["add-library", "millbrook", "Millbrook PL", "--tier", "free", "--cap", "200"])
    token = capsys.readouterr().out.strip().splitlines()[-1]
    lib = get_library("millbrook")
    assert lib.credential_sha256 == sha256(token.encode()).hexdigest() and token not in str(lib.__dict__)

def test_duplicate_slug_fails(cli_db): ...  # exit code 1, message "slug exists"
def test_revoke_disables(cli_db): ...      # enabled False
```

- [ ] **Step 2: Run to verify they fail** — `pytest tests/test_cli.py -v` → FAIL, module not found.
- [ ] **Step 3: Implement config, models, migration, CLI.** Tests use a throwaway Postgres (`docker run --rm -p 55432:5432 postgres:16`), URL from `TEST_DATABASE_URL`.
- [ ] **Step 4: Run** — `pytest tests/test_cli.py -v` → 3 passed.
- [ ] **Step 5: Commit** — `git init`, add files, `git commit -m "feat: hub schema and library admin CLI"`.

### Task 2: Auth, status, cap accounting

**Files:**
- Create: `hub/app.py`, `hub/auth.py`, `hub/usage.py`, `hub/routes/status.py`
- Test: `tests/test_auth_status.py`

**Interfaces:**
- Produces:
  - `async def require_library(authorization: str = Header(...)) -> Library` (401 on missing, unknown, or `enabled=False`)
  - `async def start_conversation_allowed(db, library) -> bool`; `async def record_usage(db, library_id, *, conversations=0, input_tokens=0, output_tokens=0, cache_read_tokens=0)`
  - `GET /v1/status` per protocol v1

- [ ] **Step 1: Failing tests:** unknown token 401; revoked library 401 on `/v1/status`, `/v1/turns`, `/v1/tickets`; `used_this_month` counts conversations created this UTC month only; free library at cap → `start_conversation_allowed` False; paid with `monthly_cap=None` → always True.
- [ ] **Step 2: Run** — `pytest tests/test_auth_status.py -v` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → all pass.
- [ ] **Step 5: Commit** — `feat: library auth, status and monthly cap`.

### Task 3: Docs ingest and `search_docs`

**Files:**
- Create: `hub/docs_search.py`, `scripts/ingest_docs.py`
- Test: `tests/test_docs_search.py`

**Interfaces:**
- Produces: `async def search_docs(db, query: str, limit: int = 5) -> list[dict]` returning `{"source_path", "heading", "excerpt"}` ranked by `ts_rank` on `websearch_to_tsquery('english', query)`; `python scripts/ingest_docs.py <path-to-public-l30-library-checkout>` replaces all `DocChunk` rows.

Ingest reads the **public** `l30-library` tree (already stripped of operator-only docs by `scripts/public-release/release.sh`), takes `*.md` files, and splits on headings. Start from the deleted L30 chunker (`git -C ~/Projects/l30 show 30361e6e8^:backend/app/services/support_agent/chunker.py`); drop its embedding step.

- [ ] **Step 1: Failing tests:** ingesting a fixture tree with `# Loan rules` / `## Changing loan periods` returns that chunk first for "how do I change loan periods"; re-ingest doesn't duplicate; empty query returns `[]`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → pass. Then ingest the real public tree and spot-check three queries ("overdue notices", "receipt printer", "place a hold").
- [ ] **Step 5: Commit** — `feat: docs ingest and full-text search`.

### Task 4: The turn loop

**Files:**
- Create: `hub/agent/prompt.py`, `hub/agent/tools.py`, `hub/agent/loop.py`, `hub/routes/turns.py`
- Test: `tests/test_turns.py`

**Interfaces:**
- Consumes: protocol v1, `search_docs`, `create_ticket` (Task 5, stub until then), `record_usage`.
- Produces:
  - `SYSTEM_PROMPT: str` (frozen)
  - `HUB_TOOLS`: `search_docs {query: str}`, `open_ticket {summary: str, description: str, attempted_steps: str, category: enum[broken_l30, patron_data, money, privacy, still_broken_after_two_tries, staff_asked], severity: enum[low, normal, high]}`, `set_topic {topic: enum[email_notices, loan_rules, holds, printing, accounts, catalog, other]}`
  - `LIBRARY_TOOLS`: the four library tool definitions, schemas exactly as protocol v1's table
  - `async def advance(db, conversation: Conversation, client: anthropic.AsyncAnthropic) -> TurnResponse` (protocol response shape)
  - `POST /v1/turns`

System prompt must state (plain, short; final wording is the builder's):
- Who it helps: staff at small public libraries using L30, often with no IT person.
- Answer from `search_docs` and library tools; don't guess L30 behavior.
- The ticket line, verbatim from spec decision 4: handle how-to, settings and user error; call `open_ticket` when L30 itself is broken, when it touches patron data, privacy or money, when it has tried twice and the problem persists, or as soon as staff ask for a person (no arguing).
- Settings changes only through `propose_loan_rule_change`, after explaining the change; never claim a change is made until a `proposal_decided` event says `applied: true`.
- Never ask for or repeat patron names; ask staff to use "Ask about a patron", which yields a `patron_ref`.
- Call `set_topic` once per conversation.

Loop, per request (manual, not the SDK tool runner, because library tools must suspend across HTTP requests):
1. Lock the conversation row (`SELECT ... FOR UPDATE`).
2. Append the incoming user content: `message` → text block; `tool_results` → `tool_result` blocks, rejected with 409 unless ids equal `pending_tool_use_ids` exactly; `event` → a text block like `[event] proposal p_123 decided: approved, applied` or `[event] staff marked this resolved` (and set `status='resolved'`, return `reply` with no model call for `resolved`).
3. Call the model with `HUB_TOOLS + LIBRARY_TOOLS`. Append `response.content`. Record usage.
4. If `stop_reason == "refusal"` → reply with the refusal line. If `tool_use` blocks: run every hub tool inline; if any library tools are present, store their ids in `pending_tool_use_ids` and return `tool_calls` (hub tool results wait in a pending list and are sent together with the library results in the next model call, so all results for one assistant turn go back in one user message). If only hub tools, append their results and repeat step 3 (max 6 inline rounds). If `open_ticket` ran, return `ticket_opened` with the text and public id. Otherwise return `reply`.
5. On `anthropic.RateLimitError`, `APIStatusError` >= 500, `APIConnectionError`: roll back the transaction (nothing appended) and return 503.

- [ ] **Step 1: Failing tests** (fake `AsyncAnthropic` returning scripted `Message` objects):

```python
async def test_new_conversation_at_cap_returns_cap_reached(...)
async def test_library_tool_call_suspends_and_resumes(...)       # status tool_calls, then reply after tool_results
async def test_mismatched_tool_result_ids_409(...)
async def test_hub_tool_runs_inline_without_library_roundtrip(...)  # search_docs then reply in one request
async def test_mixed_hub_and_library_tools_return_all_results_in_one_user_message(...)
async def test_staff_name_and_email_never_in_model_request(...)  # inspect fake client's received kwargs
async def test_refusal_reply_keeps_conversation_open(...)
async def test_api_down_returns_503_and_history_unchanged(...)
async def test_concurrent_turns_serialize(...)                    # two gathered requests, history has 2 clean turns
async def test_history_is_append_only(...)                        # messages[:n] identical before/after each turn
async def test_request_uses_fallbacks_default_and_cached_system(...)  # betas, fallbacks, cache_control present
```

- [ ] **Step 2: Run** — `pytest tests/test_turns.py -v` → FAIL.
- [ ] **Step 3: Implement prompt, tools, loop, route.**
- [ ] **Step 4: Run** → all pass. Then one live smoke test with Sam's key against a seeded library: "how do I change the loan period for DVDs?" must call `search_docs` and/or `list_loan_rules`; check `usage.cache_read_input_tokens > 0` on the second turn.
- [ ] **Step 5: Commit** — `feat: turn loop with suspended library tools`.

### Task 5: Tickets and email

**Files:**
- Create: `hub/tickets.py`, `hub/email.py`, `hub/routes/tickets.py`
- Test: `tests/test_tickets.py`

**Interfaces:**
- Produces: `async def create_ticket(db, library, conversation: Conversation | None, *, summary, description, attempted_steps="", category="staff_asked", severity="normal", staff: dict) -> Ticket`; `POST /v1/tickets` per protocol v1; `async def send_ticket_email(ticket, library, staff) -> bool`.

Email: to `HUB_SUPPORT_INBOX`, reply-to the staff email, subject `[{library.name}] {ticket.public_id}: {summary}`, body with category, severity, attempted steps, and a link `/admin/tickets/{public_id}`. No transcript in the email.

- [ ] **Step 1: Failing tests:** direct ticket works when the library is at its cap; ticket from `open_ticket` links to the conversation and sets its status `ticketed`; email failure leaves the ticket saved with `email_sent=False`; public ids are unique across 1,000 creations.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** (Resend over `httpx`; replace Task 4's stub).
- [ ] **Step 4: Run** → pass.
- [ ] **Step 5: Commit** — `feat: tickets with email to support inbox`.

### Task 6: "Needs you" overview (layout A)

**Files:**
- Create: `hub/routes/admin.py`, `hub/templates/base.html`, `hub/templates/overview.html`, `hub/templates/ticket.html`, `hub/static/hub.css`
- Test: `tests/test_admin.py`

**Interfaces:**
- Produces: `GET /admin` (overview), `GET /admin/tickets/{public_id}` (ticket with the conversation transcript, staff name/email, a "Close ticket" form), `POST /admin/tickets/{public_id}/close`.

Overview, top to bottom (spec decision 5, mockup `overview-layout.html`):
1. **Needs you (N):** one card per library with open tickets, most urgent first (paid tier first, then severity, then oldest). Card: library name, tier ("Paid" / "Free"), "open X days/hours", "Stuck:" summary, "Agent tried:" attempted steps, a "Patron data: handed straight to you" note when category is `patron_data` or `privacy`, link "Open ticket".
2. **Agent handled this week:** count of conversations resolved without a ticket in the last 7 days, tickets opened, and the top three topics.
3. **All clear (N libraries):** collapsed `<details>` list with each library's conversations this week and tier/cap usage.
Status shown in words, never color alone. Works at 320 px width.

- [ ] **Step 1: Failing tests:** 401 without basic auth; a library with an open ticket appears under Needs you and not under All clear; resolved-without-ticket count excludes ticketed conversations; closing a ticket moves the library to All clear when it was its last open ticket.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run tests, then the a11y-checker skill on `/admin` and a ticket page** (axe clean, keyboard pass, 320 px).
- [ ] **Step 5: Commit** — `feat: needs-you overview`.

### Task 7: Deploy on stacks

**Files:**
- Create: `Dockerfile`, `docker-compose.yml` (services `hub`, `hub-db` with a named volume), `deploy/nginx-support.conf`, `.env.example`, `README.md` (runbook: add a library, rotate a credential, re-ingest docs, back up `hub-db`)

**Needs Sam:** a DNS record for `support.l30.org` pointing at stacks (same way she added `demo.l30.org` on 2026-10-24), and the real `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `HUB_SUPPORT_INBOX` values for the server's `.env`.

- [ ] **Step 1: Build and run locally:** `docker compose up -d --build && curl -s 127.0.0.1:8095/healthz` → `{"ok": true}`.
- [ ] **Step 2: Deploy to `/opt/l30-support-hub`** on stacks, run migrations, ingest docs from the current public release tree, add nginx vhost + TLS the same way as `demo.l30.org`.
- [ ] **Step 3: Verify live:** `curl -s https://support.l30.org/healthz` → ok; `/admin` asks for auth; create a test library with the CLI and run one full staff conversation from the demo L30 (`demo.l30.org`, configured with that credential): reply, a proposal approved and undone, a "Talk to a human" ticket that lands in the inbox and on the overview.
- [ ] **Step 4: Commit and push** the private repo.
