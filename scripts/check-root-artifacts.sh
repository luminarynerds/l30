#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
set -euo pipefail

ROOT_DIR="$(git rev-parse --show-toplevel)"
cd "$ROOT_DIR"

WHITELIST_FILE=".root-artifact-whitelist"
PATTERN='(SUMMARY|VERIFICATION|ANALYSIS|REPORT|DELIVERABLE|CHECKLIST)'

mapfile -t matches < <(find . -maxdepth 1 -type f \
  | sed 's|^\./||' \
  | rg -i "$PATTERN" || true)

if [[ ! -f "$WHITELIST_FILE" ]]; then
  touch "$WHITELIST_FILE"
fi

if ((${#matches[@]} == 0)); then
  echo "No root-level artifact-style files found."
  exit 0
fi

mapfile -t unexpected < <(
  printf '%s\n' "${matches[@]}" \
    | while IFS= read -r file; do
        [[ -z "$file" ]] && continue
        if ! rg -qx --fixed-strings "$file" "$WHITELIST_FILE"; then
          printf '%s\n' "$file"
        fi
      done
)

if ((${#unexpected[@]} > 0)); then
  echo "WARNING: Root-level artifact-style files detected (not whitelisted):"
  printf ' - %s\n' "${unexpected[@]}"
  echo
  echo "Move long-lived docs under docs/, scripts under scripts/, or whitelist intentional files in $WHITELIST_FILE."
  exit 1
fi

echo "Root-level artifact files are all whitelisted."
