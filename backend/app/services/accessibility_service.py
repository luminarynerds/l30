# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""EPUB/PDF accessibility validation service using Ace by DAISY."""
import asyncio
import json
import logging
import os
import tempfile
from datetime import datetime, timezone
from typing import Optional

from ..core.config import get_settings

logger = logging.getLogger(__name__)

# Score deductions by severity
SEVERITY_DEDUCTIONS = {
    "critical": 25,
    "serious": 10,
    "minor": 3,
}


class AccessibilityService:
    """Runs Ace by DAISY for EPUB and lightweight checks for PDF."""

    async def check_epub(self, file_path: str) -> dict:
        """Run Ace by DAISY on an EPUB file and return structured report."""
        settings = get_settings()
        ace_cmd = settings.ace_binary_path or "npx"
        ace_timeout = settings.ace_timeout_seconds or 120

        with tempfile.TemporaryDirectory() as tmpdir:
            output_dir = os.path.join(tmpdir, "report")

            if ace_cmd == "npx":
                cmd = ["npx", "@daisy/ace", "--silent", "-o", output_dir, file_path]
            else:
                cmd = [ace_cmd, "--silent", "-o", output_dir, file_path]

            try:
                proc = await asyncio.create_subprocess_exec(
                    *cmd,
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                )
                stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=ace_timeout)

                report_path = os.path.join(output_dir, "report.json")
                if os.path.exists(report_path):
                    with open(report_path) as f:
                        ace_report = json.load(f)
                    return self._parse_ace_report(ace_report)
                else:
                    logger.warning("Ace did not produce report.json, stderr: %s", stderr.decode()[:500])
                    return {"score": None, "error": "Ace did not produce a report", "violations": []}

            except asyncio.TimeoutError:
                logger.error("Ace timed out after %ds for %s", ace_timeout, file_path)
                return {"score": None, "error": f"Ace timed out after {ace_timeout}s", "violations": []}
            except FileNotFoundError:
                logger.error("Ace binary not found at: %s", ace_cmd)
                return {"score": None, "error": "Ace not installed", "violations": []}
            except Exception as e:
                logger.error("Ace check failed: %s", e)
                return {"score": None, "error": str(e), "violations": []}

    def _parse_ace_report(self, report: dict) -> dict:
        """Parse Ace JSON report into structured result with score."""
        violations = []
        score = 100.0

        for assertion in report.get("assertions", []):
            for test in assertion.get("assertions", []):
                severity = test.get("earl:test", {}).get("dct:severity", "minor")
                severity_key = severity.lower().replace("earl:", "")
                if severity_key not in SEVERITY_DEDUCTIONS:
                    severity_key = "minor"

                violations.append({
                    "rule": test.get("earl:test", {}).get("dct:title", "Unknown"),
                    "severity": severity_key,
                    "message": test.get("earl:result", {}).get("dct:description", ""),
                    "location": test.get("earl:subject", {}).get("earl:pointer", ""),
                })
                score -= SEVERITY_DEDUCTIONS[severity_key]

        score = max(0.0, score)

        # Extract accessibility metadata
        metadata = {}
        data = report.get("data", {})
        if data:
            metadata = {
                "access_modes": data.get("accessModes", []),
                "accessibility_features": data.get("accessibilityFeatures", []),
                "accessibility_hazards": data.get("accessibilityHazards", []),
            }

        return {
            "score": round(score, 1),
            "violations": violations,
            "metadata": metadata,
            "violation_count": len(violations),
            "critical_count": sum(1 for v in violations if v["severity"] == "critical"),
            "serious_count": sum(1 for v in violations if v["severity"] == "serious"),
            "minor_count": sum(1 for v in violations if v["severity"] == "minor"),
        }

    async def check_pdf(self, file_path: str) -> dict:
        """Lightweight PDF accessibility check."""
        try:
            import pikepdf

            pdf = pikepdf.open(file_path)

            is_tagged = False
            has_lang = False
            has_title = False
            text_extractable = True

            # Check for tagged PDF (MarkInfo)
            root = pdf.Root
            if "/MarkInfo" in root:
                mark_info = root["/MarkInfo"]
                is_tagged = bool(mark_info.get("/Marked", False))

            # Check metadata
            with pdf.open_metadata() as meta:
                has_lang = bool(meta.get("dc:language"))
                has_title = bool(meta.get("dc:title"))

            # Check text extractability
            try:
                page = pdf.pages[0]
                if not page.get("/Contents"):
                    text_extractable = False
            except Exception:
                text_extractable = False

            score = 100.0
            violations = []

            if not is_tagged:
                score -= 25
                violations.append({"rule": "Tagged PDF", "severity": "critical", "message": "PDF is not tagged for accessibility"})
            if not has_lang:
                score -= 10
                violations.append({"rule": "Document Language", "severity": "serious", "message": "No language specified"})
            if not has_title:
                score -= 3
                violations.append({"rule": "Document Title", "severity": "minor", "message": "No title in metadata"})
            if not text_extractable:
                score -= 25
                violations.append({"rule": "Text Extractable", "severity": "critical", "message": "Text cannot be extracted (image-only PDF)"})

            pdf.close()

            return {
                "score": max(0.0, round(score, 1)),
                "violations": violations,
                "metadata": {"is_tagged": is_tagged, "has_lang": has_lang, "has_title": has_title},
                "violation_count": len(violations),
                "critical_count": sum(1 for v in violations if v["severity"] == "critical"),
                "serious_count": sum(1 for v in violations if v["severity"] == "serious"),
                "minor_count": sum(1 for v in violations if v["severity"] == "minor"),
            }
        except ImportError:
            return {"score": None, "error": "pikepdf not installed", "violations": []}
        except Exception as e:
            return {"score": None, "error": str(e), "violations": []}


_service: AccessibilityService | None = None


def get_accessibility_service() -> AccessibilityService:
    global _service
    if _service is None:
        _service = AccessibilityService()
    return _service
