#!/usr/bin/env bash
set -uo pipefail

TARGET="/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/lib/spawnkit-sdk.js"

if ! node --check "$TARGET" 2>/dev/null; then
  echo "0"
  exit 0
fi

# 1. Size & Duplication (30%)
LINES=$(wc -l < "$TARGET" | tr -d ' ')
BASELINE=2035
SIZE_SCORE=15
if [ "$LINES" -lt "$BASELINE" ]; then
  SIZE_SCORE=$((15 + (BASELINE - LINES) / 10))
  [ "$SIZE_SCORE" -gt 30 ] && SIZE_SCORE=30
fi

# 2. Modernization (40%) - reward async/await, penalize raw .then() chains
PROMISE_CHAINS=$(grep -c "\.then(" "$TARGET" || true)
MODERN_SCORE=$((40 - PROMISE_CHAINS * 2))
[ "$MODERN_SCORE" -lt 0 ] && MODERN_SCORE=0

# 3. Complexity (30%) - fewer long functions
LONG_FUNCS=$(awk '/function /{start=NR} /^[[:space:]]*\}/{if(start && NR-start>40){count++; start=0}}END{print count+0}' "$TARGET")
COMP_SCORE=$((30 - LONG_FUNCS * 2))
[ "$COMP_SCORE" -lt 0 ] && COMP_SCORE=0

TOTAL=$((SIZE_SCORE + MODERN_SCORE + COMP_SCORE))
SCORE=$(echo "scale=4; $TOTAL / 100" | bc)
echo "$SCORE"
