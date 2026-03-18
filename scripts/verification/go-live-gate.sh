#!/usr/bin/env bash
set -u

# L30 go-live gate
# - Produces deterministic PASS/FAIL output
# - Optionally emits a JSON report for release evidence

FAILURES=0
WARNINGS=0
STRICT_LOG_SCAN=0
JSON_REPORT_PATH=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --strict-log-scan)
      STRICT_LOG_SCAN=1
      shift
      ;;
    --json-report)
      JSON_REPORT_PATH="${2:-}"
      if [[ -z "$JSON_REPORT_PATH" ]]; then
        echo "ERROR: --json-report requires a file path"
        exit 2
      fi
      shift 2
      ;;
    *)
      echo "ERROR: unknown argument: $1"
      echo "Usage: $0 [--strict-log-scan] [--json-report <path>]"
      exit 2
      ;;
  esac
done

CHECKS_JSON=()

record_check() {
  local name="$1"
  local status="$2"
  local detail="$3"
  # Escape special characters for JSON
  name="${name//\\/\\\\}"
  name="${name//\"/\\\"}"
  status="${status//\\/\\\\}"
  status="${status//\"/\\\"}"
  detail="${detail//\\/\\\\}"
  detail="${detail//\"/\\\"}"
  CHECKS_JSON+=("{\"name\":\"$name\",\"status\":\"$status\",\"detail\":\"$detail\"}")
}

pass() {
  local label="$1"
  echo "PASS: $label"
  record_check "$label" "pass" ""
}

warn() {
  local label="$1"
  local detail="${2:-}"
  echo "WARN: $label${detail:+ - $detail}"
  WARNINGS=$((WARNINGS + 1))
  record_check "$label" "warn" "$detail"
}

fail() {
  local label="$1"
  local detail="${2:-}"
  echo "FAIL: $label${detail:+ - $detail}"
  FAILURES=$((FAILURES + 1))
  record_check "$label" "fail" "$detail"
}

check_cmd() {
  local label="$1"
  shift
  echo "==> $label"
  if "$@"; then
    pass "$label"
  else
    fail "$label"
  fi
  echo
}

check_required_binary() {
  local cmd="$1"
  if command -v "$cmd" >/dev/null 2>&1; then
    pass "binary available: $cmd"
  else
    fail "binary available: $cmd"
  fi
}

check_compose_service() {
  local service="$1"
  echo "==> service status: $service"
  # Match both uppercase "State" (older versions) and lowercase "state" (newer versions)
  if docker compose ps "$service" --format json 2>/dev/null | rg -q '"[Ss]tate"\s*:\s*"(running|healthy)"'; then
    pass "service status: $service"
  else
    fail "service status: $service"
  fi
  echo
}

check_file_no_placeholders() {
  local file="$1"
  local label="env placeholders cleared: $file"
  echo "==> $label"
  if [[ ! -f "$file" ]]; then
    fail "$label" "file not found"
    echo
    return
  fi

  if rg -n "CHANGE_ME|TODO|FIXME" "$file" >/dev/null 2>&1; then
    fail "$label" "placeholder values present"
  else
    pass "$label"
  fi
  echo
}

resolve_env_file() {
  # Prefer compose-aligned file, but keep backward compatibility with older docs.
  if [[ -f .env.prod ]]; then
    echo ".env.prod"
    return 0
  fi

  if [[ -f .env.production ]]; then
    echo ".env.production"
    return 0
  fi

  return 1
}


# Prerequisite binaries
check_required_binary rg
check_required_binary curl

if ! command -v rg >/dev/null 2>&1 || ! command -v curl >/dev/null 2>&1; then
  echo
  echo "GO-LIVE GATE: FAIL (required binaries missing)"
  exit 1
fi

DOCKER_AVAILABLE=1
if ! command -v docker >/dev/null 2>&1; then
  DOCKER_AVAILABLE=0
  fail "binary available: docker" "docker is not installed or not in PATH"
fi

# Environment hygiene checks
ENV_FILE=""
if ENV_FILE="$(resolve_env_file)"; then
  check_file_no_placeholders "$ENV_FILE"
else
  fail "env placeholders cleared" "neither .env.prod nor .env.production found"
fi

# Containerized checks
if [[ $DOCKER_AVAILABLE -eq 1 ]]; then
  check_cmd "docker compose config" docker compose config
  check_cmd "docker compose ps" docker compose ps

  for svc in backend frontend nginx database redis; do
    check_compose_service "$svc"
  done

  echo "==> backend logs sanity"
  if docker compose logs --tail=200 backend 2>/dev/null | rg -qi "error|exception|traceback"; then
    if [[ $STRICT_LOG_SCAN -eq 1 ]]; then
      fail "backend logs sanity" "error-like patterns found"
    else
      warn "backend logs sanity" "error-like patterns found (review required)"
    fi
  else
    pass "backend logs sanity"
  fi
  echo
fi

# Health endpoints
check_cmd "API health endpoint" curl -fsS http://localhost:8000/health
check_cmd "Nginx/Frontend root response" curl -fsSI http://localhost:8080/

# Optional API docs endpoint check (good live-sanity signal)
check_cmd "OpenAPI docs endpoint" curl -fsSI http://localhost:8000/docs

if [[ -n "$JSON_REPORT_PATH" ]]; then
  mkdir -p "$(dirname "$JSON_REPORT_PATH")"
  {
    echo "{"
    echo "  \"failures\": $FAILURES,"
    echo "  \"warnings\": $WARNINGS,"
    echo "  \"checks\": ["
    first=1
    for item in "${CHECKS_JSON[@]}"; do
      if [[ $first -eq 1 ]]; then
        first=0
      else
        echo ","
      fi
      echo -n "    $item"
    done
    echo
    echo "  ]"
    echo "}"
  } > "$JSON_REPORT_PATH"
  echo "Wrote report: $JSON_REPORT_PATH"
fi

echo
if [[ $FAILURES -eq 0 ]]; then
  echo "GO-LIVE GATE: PASS (warnings=$WARNINGS)"
  exit 0
fi

echo "GO-LIVE GATE: FAIL ($FAILURES checks failed, warnings=$WARNINGS)"
exit 1
