#!/usr/bin/env bash
set -uo pipefail

TARGET="/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/onboarding.js"

if ! node --check "$TARGET" 2>/dev/null; then
  echo "0"
  exit 0
fi

# 1. Safety (40%)
UNGUARDED=$(grep "document\.getElementById" "$TARGET" | grep -E "\.addEventListener|\.click|\.focus" | grep -v "if (" | wc -l | tr -d ' ')
SAFETY_SCORE=$((40 - UNGUARDED * 4))
[ "$SAFETY_SCORE" -lt 0 ] && SAFETY_SCORE=0

# 2. Complexity (30%) - Count functions > 50 lines
LONG_FUNCS=$(awk '/function /{start=NR} /^[[:space:]]*\}/{if(start && NR-start>50){count++; start=0}}END{print count+0}' "$TARGET")
COMPLEXITY_SCORE=$((30 - LONG_FUNCS * 2))
[ "$COMPLEXITY_SCORE" -lt 0 ] && COMPLEXITY_SCORE=0

# 3. Deduplication (30%)
LINES=$(wc -l < "$TARGET" | tr -d ' ')
BASELINE=1638
DEDUP=15
if [ "$LINES" -lt "$BASELINE" ]; then
  BONUS=$(( (BASELINE - LINES) / 15 ))
  DEDUP=$((15 + BONUS))
  [ "$DEDUP" -gt 30 ] && DEDUP=30
fi

TOTAL=$((SAFETY_SCORE + COMPLEXITY_SCORE + DEDUP))
SCORE=$(echo "scale=4; $TOTAL / 100" | bc)
echo "$SCORE"
