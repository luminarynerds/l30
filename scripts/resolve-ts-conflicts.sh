#!/bin/bash
set -e

echo "=== Resolving TypeScript merge conflicts ==="

# Phase 1: Delete obsolete migrations
echo "Resolving migration conflicts..."
git rm backend/alembic/versions/c8d9e0f1a2b3_add_unified_compliance_audit_tables.py 2>/dev/null || true
git rm backend/alembic/versions/cc2950407a76_seed_library_agents.py 2>/dev/null || true
git rm backend/alembic/versions/e79c7270d8fe_add_genealogy_research_platform.py 2>/dev/null || true
git rm backend/alembic/versions/fix_missing_columns.py 2>/dev/null || true
echo "✅ Migration deletions queued"

# Phase 2: Keep panic alert code (CRITICAL)
echo "Preserving panic alert code..."
git checkout --ours \
  backend/app/models/panic_alert.py \
  backend/app/models/notification.py \
  backend/app/services/panic_alert_service.py \
  backend/app/services/unified_notification_service.py \
  backend/app/api/v1/__init__.py \
  backend/app/models/__init__.py

git add \
  backend/app/models/panic_alert.py \
  backend/app/models/notification.py \
  backend/app/services/panic_alert_service.py \
  backend/app/services/unified_notification_service.py \
  backend/app/api/v1/__init__.py \
  backend/app/models/__init__.py
echo "✅ Panic alert files preserved (6 files)"

# Phase 3: Apply type fixes to other models
echo "Applying type fixes to backend models..."
for file in $(git diff --name-only --diff-filter=U backend/app/models/*.py 2>/dev/null || echo ""); do
  # Skip panic alert files (already handled)
  if [[ ! "$file" =~ (panic_alert|notification) ]]; then
    git checkout --theirs "$file" 2>/dev/null && git add "$file"
    echo "  ✅ $file"
  fi
done
echo "✅ Type fixes applied to models"

# Phase 4: Apply type fixes to frontend
echo "Applying type fixes to frontend..."
for file in $(git diff --name-only --diff-filter=U frontend/ 2>/dev/null || echo ""); do
  git checkout --theirs "$file" 2>/dev/null && git add "$file"
done
echo "✅ Frontend type fixes applied"

# Phase 5: Apply type fixes to services
echo "Applying type fixes to services..."
for file in $(git diff --name-only --diff-filter=U backend/app/services/*.py 2>/dev/null || echo ""); do
  # Skip panic alert services (already handled)
  if [[ ! "$file" =~ panic_alert ]]; then
    git checkout --theirs "$file" 2>/dev/null && git add "$file"
    echo "  ✅ $file"
  fi
done
echo "✅ Service type fixes applied"

# Phase 6: Handle .gitignore
echo "Resolving .gitignore..."
if git status --short | grep -q "UU .gitignore"; then
  git checkout --ours .gitignore
  git add .gitignore
  echo "✅ .gitignore resolved"
fi

# Phase 7: Handle other common conflicts
echo "Resolving other conflicts..."

# API v1 registry - keep ours (has panic alert routes)
if git status --short | grep -q "UU backend/app/api/v1/registry.py"; then
  git checkout --ours backend/app/api/v1/registry.py
  git add backend/app/api/v1/registry.py
  echo "  ✅ backend/app/api/v1/registry.py"
fi

# Rate limit - take theirs (type fixes)
if git status --short | grep -q "UU backend/app/core/rate_limit.py"; then
  git checkout --theirs backend/app/core/rate_limit.py
  git add backend/app/core/rate_limit.py
  echo "  ✅ backend/app/core/rate_limit.py"
fi

# pyproject.toml - keep ours (has panic alert dependencies)
if git status --short | grep -q "UU backend/pyproject.toml"; then
  git checkout --ours backend/pyproject.toml
  git add backend/pyproject.toml
  echo "  ✅ backend/pyproject.toml"
fi

# Final check
echo
echo "=== Conflict Resolution Complete ==="
remaining=$(git diff --name-only --diff-filter=U | wc -l)
if [ "$remaining" -eq 0 ]; then
  echo "✅ All conflicts resolved"
  echo
  echo "Next step: git commit -m \"merge: Integrate TypeScript fixes\""
else
  echo "⚠️  Warning: $remaining unresolved conflicts remain"
  echo "Review with: git status"
fi
