# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Data retention service bridge for scheduler package.

Re-exports run_all_retention_jobs from the main data_retention_service
so that retention_jobs.py can import it with a relative import.
"""

from ..data_retention_service import run_all_retention_jobs

__all__ = ["run_all_retention_jobs"]
