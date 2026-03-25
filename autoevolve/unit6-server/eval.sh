#!/usr/bin/env bash
set -uo pipefail

TARGET="/Users/apocys/.openclaw/workspace/spawnkit/server/server.js"

if ! node --check "$TARGET" 2>/dev/null; then
  echo "0"
  exit 0
fi

# 1. Error Handling (40%) - async routes need try/catch
ASYNC_ROUTES=$(grep -c "app\.\(get\|post\|put\|delete\).*async" "$TARGET" || true)
CATCH_BLOCKS=$(grep -c "catch.*(" "$TARGET" || true)
# If catch blocks >= async routes, good. Otherwise penalty.
ERR_SCORE=40
if [ "$CATCH_BLOCKS" -lt "$ASYNC_ROUTES" ]; then
  ERR_SCORE=$((40 - (ASYNC_ROUTES - CATCH_BLOCKS) * 5))
  [ "$ERR_SCORE" -lt 0 ] && ERR_SCORE=0
fi

# 2. Modularity (30%) - penalize giant inline handler functions
LONG_INLINE=$(awk '/app\.(get|post|put|delete)/{start=NR} /^[[:space:]]*\}/{if(start && NR-start>30){count++; start=0}}END{print count+0}' "$TARGET" 2>/dev/null || echo "0")
MOD_SCORE=$((30 - LONG_INLINE * 3))
[ "$MOD_SCORE" -lt 0 ] && MOD_SCORE=0

# 3. Cleanliness (30%) - remove commented out routes and code
COMMENTED=$(grep -cE "^[[:space:]]*//[[:space:]]*app\." "$TARGET" || true)
CLEAN_SCORE=$((30 - COMMENTED * 5))
[ "$CLEAN_SCORE" -lt 0 ] && CLEAN_SCORE=0

TOTAL=$((ERR_SCORE + MOD_SCORE + CLEAN_SCORE))
SCORE=$(echo "scale=4; $TOTAL / 100" | bc)
echo "$SCORE"
