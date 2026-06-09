# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from tests.breakit.findings import Finding, render_report

pytestmark = pytest.mark.breakit


def test_finding_orders_by_severity():
    findings = [
        Finding("LOW", "drift", "GET /x", "404 on known route", "anon"),
        Finding("CRITICAL", "idor", "GET /patrons/2", "returned other patron", "patron_a"),
        Finding("HIGH", "crash", "POST /y", "500 unhandled", "anon"),
    ]
    report = render_report(findings, run_id="t1")
    crit_idx = report.index("CRITICAL")
    high_idx = report.index("HIGH")
    low_idx = report.index("- LOW")
    assert crit_idx < high_idx < low_idx


def test_report_has_honest_scope_and_blocker_header():
    report = render_report([], run_id="t2")
    assert "does NOT mean" in report
    assert "launch blocker" in report.lower()
    assert "No findings" in report


def test_blocker_list_lists_critical_and_high():
    findings = [Finding("CRITICAL", "pii", "GET /public/x", "email leaked", "anon")]
    report = render_report(findings, run_id="t3")
    assert "GO/NO-GO" in report
    assert "email leaked" in report
