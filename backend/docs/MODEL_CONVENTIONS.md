<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Backend Model Conventions

## TimestampMixin usage

Use `TimestampMixin` for persistence models that need standard lifecycle timestamps.

### Expected semantics

- `created_at` is set once at insert time via `server_default=func.now()`.
- `updated_at` is initialized at insert time via `server_default=func.now()`.
- `updated_at` is expected to change on every update.
  - ORM models enforce this using `onupdate=func.now()`.
  - Databases that support automatic update behavior at DDL level (for example MySQL `ON UPDATE`) should use it.
  - For engines that do not support a column-level `ON UPDATE` expression (for example PostgreSQL), migrations should provide equivalent DB-level behavior (for example triggers), and SQLAlchemy write paths keep a fallback consistency touch in `TimestampMixin`.

### Guidance for new models

- Prefer `TimestampMixin` over duplicating `created_at` and `updated_at` definitions.
- If a model intentionally does not update `updated_at` during writes, document that exception in the model docstring.
