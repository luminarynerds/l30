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
    """
    Generate a unique order number for a digital access order.

    Returns:
        Order number string like "DAC-20260307-A1B2"
    """
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    random_part = secrets.token_hex(2).upper()
    return f"DAC-{date_part}-{random_part}"
