# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Order number generator for Digital Access Card orders.

Format: DAC-YYYYMMDD-XXXX
  - DAC: Digital Access Card prefix
  - YYYYMMDD: Date of order creation
  - XXXX: 4 random hex characters (uppercase)
"""
import secrets
from datetime import datetime, timezone


def generate_order_number() -> str:
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    random_part = secrets.token_hex(2).upper()
    return f"DAC-{date_part}-{random_part}"
