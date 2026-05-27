# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Enum helper utilities for L30.

Ensures SQLAlchemy SQLEnum always uses Python enum VALUES (lowercase),
not NAMES (uppercase). Every new SQLEnum column should use EnumColumn.

The root cause of enum drift: SQLAlchemy's SQLEnum.enums returns member
NAMES (e.g., 'ACTIVE') not VALUES (e.g., 'active') for (str, Enum)
subclasses. This module provides the correct values_callable and a
Column shorthand that bakes it in.
"""

from enum import Enum
from typing import Type

from sqlalchemy import Column
from sqlalchemy import Enum as SQLEnum


def enum_values(enum_cls: Type[Enum]) -> list[str]:
    return [m.value for m in enum_cls]


def EnumColumn(enum_cls: Type[Enum], **kwargs) -> Column:
    pg_type_name = kwargs.pop("pg_type_name", enum_cls.__name__.lower())
    create_type = kwargs.pop("create_type", False)
    return Column(
        SQLEnum(
            enum_cls,
            name=pg_type_name,
            create_type=create_type,
            values_callable=lambda x: [m.value for m in x],
        ),
        **kwargs,
    )
