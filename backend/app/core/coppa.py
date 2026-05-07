# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
COPPA (Children's Online Privacy Protection Act) compliance utilities.

Provides age verification functions used by the card application
and registration flows to ensure PII is not collected from children
under 13 without verifiable parental consent.
"""

from datetime import date

# Federal COPPA threshold: operators must obtain verifiable parental
# consent before collecting personal information from children under 13.
COPPA_AGE_THRESHOLD = 13


def calculate_age(date_of_birth: date) -> int:
    """Calculate age in whole years from date of birth.

    Uses the standard birthday rule: a person turns N on the
    anniversary of their birth date, not the day before.

    Args:
        date_of_birth: The subject's date of birth.

    Returns:
        Age in completed years as of today.
    """
    today = date.today()
    age = today.year - date_of_birth.year
    if (today.month, today.day) < (date_of_birth.month, date_of_birth.day):
        age -= 1
    return age


def is_under_coppa_age(date_of_birth: date) -> bool:
    """Check whether a date of birth indicates the person is under the COPPA threshold.

    Args:
        date_of_birth: The subject's date of birth.

    Returns:
        True if the person is younger than COPPA_AGE_THRESHOLD.
    """
    return calculate_age(date_of_birth) < COPPA_AGE_THRESHOLD
