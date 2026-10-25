# Staff Help Agent and Support Overview: Design

Date: 2026-10-24
Status: draft, pending Sam's approval

## Intent

L30 is meant to be an all-in-one system for small libraries, many of which
have one or two staff and no IT department. When something in L30 confuses
or breaks for them, there is nobody down the hall to ask.

This project gives every L30 library a staff-facing help agent that is the
first line of defense: it walks staff through their problem, can look at
their settings and errors, can fix settings with their permission, and opens
a ticket only when there is a REAL issue. The goal is zero tickets.

Sam (Luminary Nerds) runs a central hub that holds the AI key, receives
tickets and stats from every library, and shows a support overview that
answers one question first: which libraries have open tickets, and what is
stuck.

## Background (verified 2026-10-24)

- L30 previously had an AI support agent (chat, doc retrieval, ticket
  generation). It never worked: it called the Anthropic API and
  `ANTHROPIC_API_KEY` was never configured. PR #1345 disabled it ("per
  decision to disable rather than wire a weak local model"); PR #1347
  (commit `30361e6e8`, 2026-06-01) deleted the code. `agent_support_tickets`
  on prod has 0 rows.
- Recoverable from git (`30361e6e8^`): `services/support_agent/` (chat.py,
  retrieval.py, chunker.py, embedder.py, escalation.py, pipeline.py,
  ticket_generator.py, prompts/), `api/v1/support_agent.py`,
  `models/support_agent.py`, `StaffSupportAgentPage.tsx`,
  `AiSupportTicketsPage.tsx`. The tables `doc_chunks`,
  `agent_support_tickets`, `agent_support_ticket_replies` still exist in the
  schema (migration `support_agent_001`, kept because `carbon_metrics_001`
  chains off it).
- Still live: human ticketing (`/staff/support/tickets`,
  `/staff/support/triage`, `api/v1/support.py`, `support_tickets` table).
  That table is patron tech-help shaped (`guide_title`, `step_number`), not
  staff-support shaped. Its 14 prod rows are leftovers (10 sample-looking
  patron tickets, 4 deploy probes).
- The patron-facing conversation agents (Donna Fay and 7 others,
  `api/v1/library_agents.py`, `/staff/admin/ai`) are separate and stay
  patron-facing and local. Out of scope here.
- Each library runs its own L30 instance. `docs/l30-architecture-brief.md`
  line 50: "There is no central L30 cloud collecting patron data across
  libraries." Line 56: "No patron query is sent to OpenAI, Anthropic,
  Google, or any other third-party AI provider."
- `services/anonymization_service.py` exists (regex + Ollama NER). The old
  brief notes its limit: if Ollama is down, names can survive regex-only
  scrubbing.

## Decisions Sam made

1. **Two kinds of agents.** Patron agents (Donna Fay etc.) stay as they are.
   This project is the staff tech-support agent only.
2. **Real AI model, central key.** Use Claude via one API key Sam holds on
   her hub, not a key per library and not a local model.
3. **Privacy promise gets reworded**, from "nothing goes to a third-party AI"
   to, in substance, "patron questions stay local; staff tech-support chats
   go to Anthropic with patron details removed first." Same for the
   "no central L30 cloud" line: staff help chats and tickets go to Sam's
   hub; patron records never do.
4. **The line between "agent handles it" and "open a ticket":**
   - Agent handles: how-to, settings, user error (e.g. how to change loan
     periods, receipt printer stopped, why a patron can't place a hold).
   - Ticket: L30 itself is broken (error pages, feature down, data wrong or
     missing); anything touching patron data, privacy, or money (records
     merged wrong, fines total off, records request); the agent has tried
     twice and the problem persists; staff ask for a human (one click, no
     arguing).
5. **Overview layout A, "Needs you" list:** libraries with open tickets at
   the top, each showing what's stuck, how long it's been open, and what the
   agent already tried; then "Agent handled this week" (questions solved,
   top topics); then all-clear libraries, collapsed. Mockup:
   `overview-layout.html` (brainstorm session, 2026-10-24).
6. **On by default, library can turn it off.** When off, nothing leaves the
   library's server for this feature.
7. **The agent can read the library's settings and error logs**, not just
   the docs.
8. **The agent can change settings after staff say yes.**
9. **Pricing: both free and paid.** The agent is free and included, with a
   monthly conversation cap. A paid support tier adds Sam behind it
   (guaranteed human response time on tickets) and a higher or no cap.

10. **Patron-specific questions stay local.** For questions like "why can't
    this patron place a hold?", the library's L30 looks up the patron
    itself and sends the agent only plain facts with no name, card number,
    or contact details ("card expired; fines over the $10 limit"). If staff
    type a patron's name into the chat and full name-removal isn't
    available (e.g. Ollama not running), nothing is sent; the agent asks
    them to describe it without the name. Fail closed, never send anyway.
11. **"On by default" means on once connected.** The agent switches on when
    a library connects to Sam's hub with a credential Sam issues at setup.
    Public installs (the `l30-library` release) ship with it off and no hub
    credential. Libraries already running L30 see a one-time notice of
    what gets sent before it turns on.

## Calls I made (Claude), for Sam to check

- **Hub lives on `stacks`**, beside L30, as its own service.
- **Patron details are removed on the library's server** before anything
  (chat text, settings excerpts, log lines) is sent to the hub. The agent
  never gets a direct database connection to a library.
- **Write scope is settings only.** Never patron records, fines/money,
  or deletes; those go to a ticket per decision 4.
- **Permission check:** the agent can only change what the staff member
  asking could change themselves.
- **Every agent change is written to L30's audit log with one-click undo.**
- **The overview also shows what the agent solved**, not just tickets, so
  Sam can see whether it's working.
- **Cap number is unset.** Price it from real usage after a couple of
  libraries are on it.
- **The hub is a separate private project**, not part of the public L30
  repo. L30 ships only the library-side client and the protocol it speaks.
- **Tier and cap are enforced on the hub.** The library's copy is display
  only. At the cap, the agent stops answering but the "talk to a human"
  ticket button still works.
- **Ticket replies go by email in v1.** Sam answers from the hub; the reply
  goes to the reporting staff member's email. In-app replies (hub to
  library channel) are a later step.
- **Staff names and emails go to the hub with tickets** (needed to reply),
  but are stripped from anything sent to Anthropic.
- **There is no error-log table today** (Sentry is optional,
  `backend/app/core/config.py:109`), and settings changes have no undo in
  the audit log yet (revert covers users, fines, privacy, patron merges).
  The builder adds both for the settings the agent can read and change.

## Goals

- A staff member at a small library can get unstuck without waiting on Sam.
- When a real issue happens, Sam gets a ticket that already says what's
  wrong and what was tried, without a back-and-forth.
- Sam can see, in one screen, which libraries are stuck and on what.

## Non-goals

- Changing the patron-facing agents.
- Patron-facing tech help (the `support_tickets` / Tech Help guides flow).
  The leftover rows suggest a patron-side helper could be valuable; separate
  project.
- Billing/payment collection for the paid tier. This project needs to know
  a library's tier; how money is collected is separate.
- Cleaning up the 14 leftover `support_tickets` rows.

## Anti-goals (would be a failure even if it works)

- Patron records, or patron details inside chats or logs, reaching Anthropic
  or Sam's hub.
- The agent arguing with, or stalling, a staff member who asks for a human.
- The agent quietly changing something staff didn't approve, or changing
  something it can't undo.
- The agent "fixing" something in the ticket category (patron data, money,
  broken L30) instead of escalating it.
- A library that turns the agent off still sending anything to the hub.
- Shipping another agent that silently doesn't work because a key or
  service isn't configured (the June failure). If the hub is unreachable,
  staff see that plainly and can still open a ticket.

## Constraints

- L30 is AGPL-3.0, FastAPI + React + PostgreSQL, self-hosted per library.
- Deploy L30 changes only via `scripts/deploy-frontend.sh` /
  `scripts/deploy-backend.sh`.
- Accessibility gate (axe + a11y-checker criteria) on all new UI.
- Touches patron-data handling and privacy promises: merge is held for Sam
  per policy, even after deploy verification.
- Brief rewording (decision 3) ships with the feature, not after it.

## Left to the builder

- Hub stack and how libraries authenticate to it (per-library credential
  issued at setup is the obvious shape).
- How much of the deleted `support_agent` code to restore vs rewrite.
- Which Claude model and how prompts/doc retrieval work.
- Whether hub tickets reuse the orphaned `agent_support_tickets` shape or a
  new one; whether the library sees its own tickets in its L30.
- Exactly which settings and log sources the agent can read and write
  first (start with what the four example problems need: email/notices,
  loan rules, holds/blocks, printing).
- How "tried twice" is detected.
- Where the on/off switch and tier live in a library's admin settings.
