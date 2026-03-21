#!/bin/bash
# SpawnKit Documentation Freshness Checker
# Runs as a Sonnet cron job — checks git diff since last run,
# identifies which doc files may need updates based on changed source files.
#
# Usage: Called by OpenClaw cron. Outputs a report for the agent to act on.
# The agent reads this report and updates stale docs accordingly.

set -euo pipefail

REPO="/home/apocyz_runner/spawnkit"
LAST_CHECK_FILE="/tmp/.doc-freshness-last-commit"
cd "$REPO"

# Get current HEAD
CURRENT=$(git rev-parse HEAD)

# Get last checked commit (or empty if first run)
LAST=""
if [ -f "$LAST_CHECK_FILE" ]; then
  LAST=$(cat "$LAST_CHECK_FILE" 2>/dev/null || true)
fi

# If no previous check or same commit, nothing to do
if [ "$CURRENT" = "$LAST" ]; then
  echo "NO_CHANGES"
  exit 0
fi

# Get changed files since last check (or last 5 commits if first run)
if [ -n "$LAST" ]; then
  CHANGED=$(git diff --name-only "$LAST" "$CURRENT" 2>/dev/null || git diff --name-only HEAD~5 HEAD)
else
  CHANGED=$(git diff --name-only HEAD~5 HEAD 2>/dev/null || echo "")
fi

if [ -z "$CHANGED" ]; then
  echo "NO_CHANGES"
  echo "$CURRENT" > "$LAST_CHECK_FILE"
  exit 0
fi

echo "CHANGES_DETECTED"
echo "Last checked: ${LAST:-'(first run)'}"
echo "Current: $CURRENT"
echo ""
echo "=== Changed files ==="
echo "$CHANGED"
echo ""

# Map changed files to affected documentation
echo "=== Documentation impact analysis ==="

# Track which docs need review
NEEDS_UPDATE=""

# Check each category
if echo "$CHANGED" | grep -q "^server/server\.js"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- README.md (server entry point changed)"
  NEEDS_UPDATE="$NEEDS_UPDATE\n- docs/ARCHITECTURE.md (server architecture)"
fi

if echo "$CHANGED" | grep -q "^server/routes/"; then
  AFFECTED_ROUTES=$(echo "$CHANGED" | grep "^server/routes/" | sed 's|server/routes/||')
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/routes/README.md (route files changed: $AFFECTED_ROUTES)"
  NEEDS_UPDATE="$NEEDS_UPDATE\n- docs/API.md (API endpoints may have changed)"
fi

if echo "$CHANGED" | grep -q "^server/lib/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/lib/README.md (library files changed)"
  NEEDS_UPDATE="$NEEDS_UPDATE\n- docs/ARCHITECTURE.md (dependency graph may need update)"
fi

if echo "$CHANGED" | grep -q "^server/auth/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/auth/README.md (auth system changed)"
fi

if echo "$CHANGED" | grep -q "^server/office-executive/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/office-executive/README.md (executive theme changed)"
fi

if echo "$CHANGED" | grep -q "^server/office-medieval/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/office-medieval/README.md (medieval theme changed)"
fi

if echo "$CHANGED" | grep -q "^server/office-medieval-v2/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/office-medieval-v2/README.md (medieval v2 changed)"
fi

if echo "$CHANGED" | grep -q "^server/skills/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/skills/README.md (skills changed)"
fi

if echo "$CHANGED" | grep -q "^server/dashboard/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/dashboard/README.md (dashboard changed)"
fi

if echo "$CHANGED" | grep -q "^server/plugins/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/plugins/README.md (plugins changed)"
fi

if echo "$CHANGED" | grep -q "^server/blueprints/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/blueprints/README.md (blueprints changed)"
fi

if echo "$CHANGED" | grep -q "^server/shared-memory/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- server/shared-memory/README.md (shared memory changed)"
fi

if echo "$CHANGED" | grep -q "^test/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- test/README.md (test files changed)"
fi

if echo "$CHANGED" | grep -q "^scripts/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- scripts/README.md (scripts changed)"
fi

if echo "$CHANGED" | grep -q "^arena/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- arena/README.md (arena changed)"
fi

if echo "$CHANGED" | grep -q "^landing/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- landing/README.md (landing page changed)"
fi

if echo "$CHANGED" | grep -q "^package\.json"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- README.md (package.json changed — check deps/scripts)"
fi

if echo "$CHANGED" | grep -q "^deploy\.sh\|^\.github/"; then
  NEEDS_UPDATE="$NEEDS_UPDATE\n- docs/ARCHITECTURE.md (deployment pipeline may have changed)"
fi

if [ -n "$NEEDS_UPDATE" ]; then
  echo -e "Docs that may need updating:$NEEDS_UPDATE"
else
  echo "No documentation impact detected from these changes."
fi

# Save current commit as last checked
echo "$CURRENT" > "$LAST_CHECK_FILE"
