#!/usr/bin/env bash
set -euo pipefail

TARGET="/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/mission-desk.js"

# 1. Syntax check (30%)
SYNTAX_SCORE=0
if node --check "$TARGET" 2>/dev/null; then
  SYNTAX_SCORE=30
  # Bonus: check for unguarded getElementById().addEventListener
  UNGUARDED=$(grep -c "document\.getElementById.*\.addEventListener" "$TARGET" 2>/dev/null | grep -v "if (" || echo "0")
  if [ "$UNGUARDED" = "0" ] || [ -z "$UNGUARDED" ]; then
    SYNTAX_SCORE=30
  else
    SYNTAX_SCORE=$((30 - UNGUARDED * 3))
    [ $SYNTAX_SCORE -lt 0 ] && SYNTAX_SCORE=0
  fi
fi

# 2. Code quality (40%)
QUALITY_SCORE=40
# Count lines
LINES=$(wc -l < "$TARGET")
# Penalty for very long functions (>50 lines between function/})
LONG_FUNCS=$(awk '/function /{start=NR} /^[[:space:]]*\}/{if(start && NR-start>50){count++; start=0}}END{print count+0}' "$TARGET")
QUALITY_SCORE=$((40 - LONG_FUNCS * 3))
[ $QUALITY_SCORE -lt 0 ] && QUALITY_SCORE=0

# Penalty for console.log (not console.error/warn)
CONSOLE_LOGS=$(grep -c "console\.log" "$TARGET" 2>/dev/null || echo "0")
if [ "$CONSOLE_LOGS" -gt 10 ]; then
  QUALITY_SCORE=$((QUALITY_SCORE - (CONSOLE_LOGS - 10)))
  [ $QUALITY_SCORE -lt 0 ] && QUALITY_SCORE=0
fi

# 3. Code hygiene (30%)
HYGIENE_SCORE=30
# Penalty for commented-out code blocks (// old code, /* disabled */)
COMMENTED=$(grep -cE "^[[:space:]]*//" "$TARGET" 2>/dev/null || echo "0")
if [ "$COMMENTED" -gt 20 ]; then
  HYGIENE_SCORE=$((30 - (COMMENTED - 20) / 2))
  [ $HYGIENE_SCORE -lt 0 ] && HYGIENE_SCORE=0
fi

# Penalty for empty catch blocks
EMPTY_CATCH=$(grep -c "catch.*{}" "$TARGET" 2>/dev/null || echo "0")
HYGIENE_SCORE=$((HYGIENE_SCORE - EMPTY_CATCH * 5))
[ $HYGIENE_SCORE -lt 0 ] && HYGIENE_SCORE=0

TOTAL=$((SYNTAX_SCORE + QUALITY_SCORE + HYGIENE_SCORE))
# Normalize to 0-1
SCORE=$(echo "scale=4; $TOTAL / 100" | bc)

echo "$SCORE"
