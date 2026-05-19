# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Base classes for input/request schemas.

`StrictInputSchema` enforces `extra="forbid"` so that silently-dropped
fields surface as HTTP 422 instead of inconsistent persisted state
(see `l30_cataloging_silent_drop` postmortem).

Convention: every `*Create`, `*Update`, `*Request`, `*Filter`, and
`*SearchParams` schema (any schema that accepts client input) should
inherit from `StrictInputSchema`. Response schemas (`*Response`) keep
the default forgiving behavior.
"""

from pydantic import BaseModel, ConfigDict


class StrictInputSchema(BaseModel):
    """Pydantic base for input schemas. Rejects unknown fields with 422."""

    model_config = ConfigDict(extra="forbid")
