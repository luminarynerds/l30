# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Introspect the live FastAPI app to enumerate the testable API surface."""
from dataclasses import dataclass, field

from app.main import app

_SKIP_EXACT = {"/openapi.json", "/docs", "/redoc", "/docs/oauth2-redirect"}


@dataclass
class Endpoint:
    path: str
    methods: set
    name: str
    body_field: object = field(default=None)  # pydantic field or None

    @property
    def needs_path_param(self) -> bool:
        return "{" in self.path


def iter_endpoints() -> list[Endpoint]:
    out = []
    for route in app.routes:
        path = getattr(route, "path", None)
        methods = getattr(route, "methods", None)
        if not path or not methods:
            continue
        if path in _SKIP_EXACT or not path.startswith("/api/"):
            continue
        out.append(
            Endpoint(
                path=path,
                methods={m for m in methods if m not in ("HEAD", "OPTIONS")},
                name=getattr(route, "name", "") or "",
                body_field=getattr(route, "body_field", None),
            )
        )
    return [e for e in out if e.methods]
