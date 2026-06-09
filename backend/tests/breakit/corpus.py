# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Generate labeled adversarial payloads from a (possibly absent) sample body."""
from dataclasses import dataclass

_BIG = "A" * 100_000
_NASTY_STRINGS = [
    "../../../../etc/passwd",
    "'; DROP TABLE users;--",
    "\x00﻿💩",   # null, BOM, emoji
    "‮​",           # RTL override, zero-width
]


@dataclass
class Mutation:
    label: str
    payload: object


def _type_swaps(sample: dict):
    for key, val in sample.items():
        swapped = dict(sample)
        swapped[key] = [] if not isinstance(val, list) else "x"
        yield Mutation(f"type_swap:{key}", swapped)


def mutations(sample):
    # Generic garbage that applies to any endpoint.
    yield Mutation("empty_object", {})
    yield Mutation("garbage_object", {" zzz": _NASTY_STRINGS[2]})
    yield Mutation("array_for_object", [1, 2, 3])
    yield Mutation("oversized_string", {"x": _BIG})
    for i, s in enumerate(_NASTY_STRINGS):
        yield Mutation(f"nasty_string_{i}", {"x": s})

    if isinstance(sample, dict) and sample:
        # Missing-required: drop each key.
        for key in sample:
            reduced = {k: v for k, v in sample.items() if k != key}
            yield Mutation(f"missing:{key}", reduced)
        # Extra unexpected field.
        yield Mutation("extra_field", {**sample, "__unexpected__": _NASTY_STRINGS[0]})
        # Type swaps.
        yield from _type_swaps(sample)
        # Oversize each string field.
        for key, val in sample.items():
            if isinstance(val, str):
                yield Mutation(f"oversize:{key}", {**sample, key: _BIG})
        # Numeric overflow / negatives.
        for key, val in sample.items():
            if isinstance(val, (int, float)) and not isinstance(val, bool):
                yield Mutation(f"overflow:{key}", {**sample, key: 10**50})
                yield Mutation(f"negative:{key}", {**sample, key: -(10**9)})
