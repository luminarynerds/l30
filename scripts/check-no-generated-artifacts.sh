#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
set -euo pipefail

tracked_artifacts="$(git ls-files \
  'coverage-report.html' \
  'route_analysis_report.json' \
  'route_analysis_*.json' \
  '*coverage*.html' \
  '*report*.html' \
  '*report*.json' \
  'backups/**' \
  'docs/e2e-reports/**' \
  'frontend/playwright-report/**' || true)"

if [[ -n "${tracked_artifacts}" ]]; then
  echo "❌ Generated artifacts are tracked in git. Remove them before committing:"
  printf ' - %s\n' ${tracked_artifacts}
  exit 1
fi

echo "✅ No known generated artifacts are tracked."
