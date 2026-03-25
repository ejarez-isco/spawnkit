#!/usr/bin/env bash
set -uo pipefail

TARGET="/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/modules/overlays.js"

# Syntax check — instant fail
if ! node --check "$TARGET" 2>/dev/null; then
  echo "0"
  exit 0
fi

# 1. Safety (30%) — null guards
UNGUARDED=$(grep "document\.getElementById" "$TARGET" | grep -E "\.addEventListener|\.click|\.focus" | grep -v "if (" | wc -l | tr -d ' ')
SAFETY_SCORE=$((30 - UNGUARDED * 5))
[ "$SAFETY_SCORE" -lt 0 ] && SAFETY_SCORE=0

# 2. Deduplication (40%) — reward line reduction
BASELINE_LINES=1385
LINES=$(wc -l < "$TARGET" | tr -d ' ')
DEDUP_SCORE=20
if [ "$LINES" -lt "$BASELINE_LINES" ]; then
  BONUS=$(( (BASELINE_LINES - LINES) / 10 ))
  DEDUP_SCORE=$((20 + BONUS))
  [ "$DEDUP_SCORE" -gt 40 ] && DEDUP_SCORE=40
fi

# Count open/close pattern repetitions
OPEN_PATTERNS=$(grep -c "classList.add('open')" "$TARGET" || true)
if [ "$OPEN_PATTERNS" -gt 3 ]; then
  DEDUP_SCORE=$((DEDUP_SCORE - (OPEN_PATTERNS - 3) * 2))
  [ "$DEDUP_SCORE" -lt 0 ] && DEDUP_SCORE=0
fi

# 3. Complexity (30%) — fewer empty catch, long functions
EMPTY_CATCH=$(grep -c "catch.*{}" "$TARGET" || true)
COMPLEXITY_SCORE=$((30 - EMPTY_CATCH * 5))
[ "$COMPLEXITY_SCORE" -lt 0 ] && COMPLEXITY_SCORE=0

TOTAL=$((SAFETY_SCORE + DEDUP_SCORE + COMPLEXITY_SCORE))
SCORE=$(echo "scale=4; $TOTAL / 100" | bc)
echo "$SCORE"
