# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Drift check: verify all router lazy imports resolve and expose .router."""

import importlib
import re
import sys
from pathlib import Path
from typing import List

backend_dir = str(Path(__file__).parent.parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from drift_checks.suppressions import Rule, is_suppressed

_LAZY_PATTERN = re.compile(r"_lazy_import\(['\"]([^'\"]+)['\"]\)")

REGISTRY_PATH = Path(__file__).parent.parent.parent / "app" / "api" / "v1" / "registry.py"


def parse_lazy_imports(content: str) -> List[str]:
    """Extract all module paths from _lazy_import('...') calls."""
    return _LAZY_PATTERN.findall(content)


async def check_import_health(rules: List[Rule]) -> list:
    """Verify every lazy-imported router module resolves and has .router."""
    findings = []

    registry_path = REGISTRY_PATH
    if not registry_path.exists():
        findings.append({
            "level": "error",
            "msg": f"Registry file not found: {registry_path}",
        })
        return findings

    content = registry_path.read_text()
    module_paths = parse_lazy_imports(content)

    if not module_paths:
        findings.append({
            "level": "warning",
            "msg": "No lazy imports found in registry.py",
        })
        return findings

    for module_path in sorted(set(module_paths)):
        if is_suppressed(rules, "import_health", "ignore_module", module_path):
            continue

        try:
            mod = importlib.import_module(module_path)
        except (ModuleNotFoundError, ImportError) as exc:
            findings.append({
                "level": "error",
                "msg": f"Cannot import '{module_path}': {exc}",
            })
            continue

        if not hasattr(mod, "router"):
            findings.append({
                "level": "error",
                "msg": f"Module '{module_path}' has no .router attribute",
            })

    return findings
