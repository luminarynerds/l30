#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# release.sh
#
# Cut a public release of L30 into a checkout of luminarynerds/l30-library.
# The public repo never receives this repo's history: each release is one
# snapshot commit of HEAD, minus the paths in strip.txt, and only after a
# secret scan and a content scan both come back clean.
#
# Usage:
#   scripts/public-release/release.sh <path-to-l30-library-checkout> [--push]
#
# Without --push it commits locally and stops, so the result can be looked
# at first. Needs: git, rsync, rg, gitleaks.
set -euo pipefail
shopt -s nullglob globstar

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$(git -C "$HERE" rev-parse --show-toplevel)"
DEST="${1:?usage: release.sh <l30-library checkout> [--push]}"
PUSH="${2:-}"

die() { printf 'release: %b\n' "$*" >&2; exit 1; }

[ -d "$DEST/.git" ] || die "$DEST is not a git checkout"
[ -z "$(git -C "$SRC" status --porcelain)" ] || die "source tree has uncommitted changes"
[ -z "$(git -C "$DEST" status --porcelain)" ] || die "public checkout has uncommitted changes"
for tool in rsync rg gitleaks; do command -v "$tool" >/dev/null || die "missing $tool"; done

SHA="$(git -C "$SRC" rev-parse --short HEAD)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
TREE="$WORK/tree"
mkdir "$TREE"

echo "== export $SHA"
git -C "$SRC" archive HEAD | tar -x -C "$TREE"

echo "== strip"
while IFS= read -r line; do
  case "$line" in ''|'#'*) continue ;; esac
  matches=("$TREE"/$line)
  if [ ${#matches[@]} -eq 0 ]; then
    echo "   (no match) $line"
    continue
  fi
  rm -rf "${matches[@]}"
done < "$HERE/strip.txt"

echo "== secret scan"
printf '[extend]\nuseDefault = true\n' > "$WORK/gitleaks.toml"
# Positive control: a planted token must be caught, or the scan proves nothing.
mkdir "$WORK/control"
printf 'token = "ghp_%s"\n' "$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 36)" > "$WORK/control/planted.txt"
if gitleaks dir "$WORK/control" --no-banner --config "$WORK/gitleaks.toml" >/dev/null 2>&1; then
  die "gitleaks missed the planted control token; scanner is not working"
fi
gitleaks dir "$TREE" --no-banner --redact --config "$WORK/gitleaks.toml" \
  --report-format json --report-path "$WORK/gitleaks.json" >/dev/null 2>&1 || true
# Known-safe findings (test fixtures, UI storage-key names) live in
# gitleaks-baseline.txt as "file:rule:hash", where hash is the first 12 hex
# chars of the sha256 of the flagged line. Keying on the line's content, not
# just the file, means a new secret in a baselined file still stops the
# release, while unrelated edits that move the line do not.
new_findings="$(python3 - "$WORK/gitleaks.json" "$TREE" "$HERE/gitleaks-baseline.txt" <<'PY'
import hashlib, json, sys
findings, tree, baseline = sys.argv[1:]
known = {l.strip() for l in open(baseline) if l.strip() and not l.startswith('#')}
for f in json.load(open(findings)):
    path = f['File'].removeprefix(tree + '/')
    with open(f['File'], encoding='utf-8', errors='replace') as src:
        line = src.read().splitlines()[f['StartLine'] - 1].strip()
    digest = hashlib.sha256(line.encode()).hexdigest()[:12]
    key = f"{path}:{f['RuleID']}:{digest}"
    if key not in known:
        print(key)
PY
)"
[ -z "$new_findings" ] || die "gitleaks found new secrets:\n$new_findings"

echo "== content scan"
rg -q AGPL "$TREE" || die "content scan control (AGPL) found nothing; scanner is not working"
blocked=0
while IFS= read -r pat; do
  case "$pat" in ''|'#'*) continue ;; esac
  if hits="$(rg -n --hidden -e "$pat" "$TREE" | sed "s#^$TREE/##")"; [ -n "$hits" ]; then
    printf 'blocked pattern %s:\n%s\n' "$pat" "$hits"
    blocked=1
  fi
done < "$HERE/blocked-patterns.txt"
[ "$blocked" -eq 0 ] || die "content scan found blocked patterns"

echo "== sync into $DEST"
rsync -a --delete --exclude .git "$TREE"/ "$DEST"/
git -C "$DEST" add -A -f
if git -C "$DEST" diff --cached --quiet; then
  # Not an exit: a --push rerun after a local-only run lands here and
  # still has to push the commit that run made.
  echo "nothing changed since the last release"
else
  git -C "$DEST" commit -q -m "Release $(date -u +%Y-%m-%d) from $SHA"
  git -C "$DEST" log --oneline -1
fi

if [ "$PUSH" = "--push" ]; then
  git -C "$DEST" push -q origin HEAD
  echo "pushed"
else
  echo "committed locally; rerun with --push or push $DEST yourself"
fi
