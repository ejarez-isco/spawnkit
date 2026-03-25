#!/usr/bin/env bash
set -uo pipefail

TARGET="/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/index.html"

# 1. Accessibility (40%)
# Count interactive elements without aria-label
BUTTONS_NO_ARIA=$(grep -c "<button[^>]*>" "$TARGET" || true)
BUTTONS_WITH_ARIA=$(grep -c "<button[^>]*aria-label" "$TARGET" || true)
MISSING_ARIA=$((BUTTONS_NO_ARIA - BUTTONS_WITH_ARIA))
[ "$MISSING_ARIA" -lt 0 ] && MISSING_ARIA=0

# Semantic HTML5 usage (reward)
SEMANTIC=$(grep -cE "<(main|nav|section|header|footer|article|aside)[^>]*>" "$TARGET" || true)

A11Y_SCORE=20
A11Y_SCORE=$((A11Y_SCORE + SEMANTIC * 2))
A11Y_SCORE=$((A11Y_SCORE - MISSING_ARIA))
[ "$A11Y_SCORE" -gt 40 ] && A11Y_SCORE=40
[ "$A11Y_SCORE" -lt 0 ] && A11Y_SCORE=0

# 2. Best practices (30%)
BP_SCORE=15
# Has viewport meta?
grep -q 'name="viewport"' "$TARGET" && BP_SCORE=$((BP_SCORE + 5))
# Has description meta?
grep -q 'name="description"' "$TARGET" && BP_SCORE=$((BP_SCORE + 5))
# Has theme-color?
grep -q 'name="theme-color"' "$TARGET" && BP_SCORE=$((BP_SCORE + 5))
[ "$BP_SCORE" -gt 30 ] && BP_SCORE=30

# 3. Cleanliness (30%)
INLINE_STYLES=$(grep -c 'style="' "$TARGET" || true)
CLEAN_SCORE=$((30 - INLINE_STYLES / 2))
[ "$CLEAN_SCORE" -lt 0 ] && CLEAN_SCORE=0

TOTAL=$((A11Y_SCORE + BP_SCORE + CLEAN_SCORE))
SCORE=$(echo "scale=4; $TOTAL / 100" | bc)
# Cap at 1.0
if [ "$(echo "$SCORE > 1" | bc)" -eq 1 ] 2>/dev/null; then SCORE="1.0000"; fi
echo "$SCORE"
