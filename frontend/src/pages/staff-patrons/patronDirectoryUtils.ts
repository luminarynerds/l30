/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { Patron } from "../../api/api"
import type { StatusFilter } from "./types"

export function filterPatronsByStatus(patrons: Patron[], statusFilter: StatusFilter): Patron[] {
  if (statusFilter === "active") {
    return patrons.filter((patron) => patron.is_active)
  }

  if (statusFilter === "blocked") {
    return patrons.filter((patron) => !patron.is_active)
  }

  return patrons
}
