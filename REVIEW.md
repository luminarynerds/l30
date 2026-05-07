<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Review Instructions

## What Important means here

Reserve Important for findings that would break behavior, corrupt data, or
cause security issues in a production library system: incorrect query logic,
unscoped database operations, patron data exposure, broken auth checks,
enum value drift, and migrations that are not backward compatible. Style,
naming, and refactoring suggestions are Nit at most.

## Cap the nits

Report at most five Nits per review. If you found more, say "plus N similar
items" in the summary. If everything you found is a Nit, lead the summary
with "No blocking issues."

## Do not report

- Formatting and lint issues (not enforced by CI, but not review-blocking)
- The ~99 remaining `any` TypeScript types (known tech debt, tracked separately)
- The 318 cascade definitions flagged for review (known backlog item)
- Bare except clauses in Pokemon exception handling (delegated to another team)
- API client consolidation issues (delegated to another team)
- Test-only code that intentionally violates production patterns

## Always check

- Enum values are lowercase strings (`ACTIVE = "active"`, not `ACTIVE = "ACTIVE"`)
- New SQLEnum columns use `EnumColumn()` from `app.core.enum_helpers`
- Services use `flush()` not `commit()` (transaction boundaries)
- Financial operations write to both audit systems (ops_audit + HMAC file log)
- Seeds are idempotent (SELECT COUNT guard or ON CONFLICT)
- Migrations are one concern each (no mixed schema + data changes)
- No hardcoded enum string literals in services or seeds
- Docker container names, ports, and volume names are unchanged
- Rate limiting remains disabled (intentional for testing phase)

## Security-specific checks

- No patron PII in logs or error responses
- Auth decorators present on all new endpoints
- No raw SQL without parameterized queries
- No secrets or credentials in committed code

## Verification bar

Behavior claims need a `file:line` citation in the source, not an inference
from naming. Do not flag something as a bug unless you can point to the
specific line where the behavior diverges from intent.
