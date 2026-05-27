# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

from pydantic import BaseModel, ConfigDict


class StrictInputSchema(BaseModel):

    model_config = ConfigDict(extra="forbid")
