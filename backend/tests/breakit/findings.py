# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Finding model + markdown report rendering for the break-it suite."""
from dataclasses import dataclass

_SEVERITY_ORDER = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3, "INFO": 4}

_SCOPE_CAVEAT = (
    "> A green run does NOT mean the system is secure. It means the dangerous "
    "classes this suite checks did not fire. NOT covered: infra/network, "
    "dependency CVEs, secrets-at-rest, frontend/XSS, business-logic leaks a "
    "fuzzer won't imagine. Pair with /security-review and a manual authz read."
)


@dataclass
class Finding:
    severity: str          # CRITICAL | HIGH | MEDIUM | LOW | INFO
    klass: str             # crash | authz | idor | pii | drift | workflow | abuse
    where: str             # "METHOD /path"
    evidence: str          # what was observed
    actor: str             # anon | patron_a | patron_b | staff


def _is_blocker(f: Finding) -> bool:
    return f.severity in ("CRITICAL", "HIGH") and f.klass in (
        "authz", "idor", "pii",
    )


def render_report(findings: list[Finding], run_id: str) -> str:
    ordered = sorted(findings, key=lambda f: _SEVERITY_ORDER.get(f.severity, 99))
    blockers = [f for f in ordered if _is_blocker(f)]

    lines = [
        f"# Break-It Findings -- run {run_id}",
        "",
        _SCOPE_CAVEAT,
        "",
        "## GO/NO-GO",
    ]
    if blockers:
        lines.append(f"**NO-GO: {len(blockers)} patron-data launch blocker(s).**")
        for f in blockers:
            lines.append(f"- [{f.severity}/{f.klass}] {f.where} -- {f.evidence}")
    else:
        lines.append("No patron-data launch blocker(s) in checked classes.")
    lines += ["", f"## All findings ({len(ordered)})"]
    if not ordered:
        lines.append("No findings.")
    for f in ordered:
        lines.append(f"- {f.severity} [{f.klass}] {f.where} ({f.actor}) -- {f.evidence}")
    return "\n".join(lines) + "\n"
