#!/usr/bin/env bash
set -euo pipefail

TARGET="/Users/apocys/.openclaw/workspace/spawnkit/server/office-executive/styles.css"
BASELINE_LINES=5017

# 1. Size reduction (40%) — smaller = better
LINES=$(wc -l < "$TARGET")
REDUCTION=$(echo "scale=4; ($BASELINE_LINES - $LINES) / $BASELINE_LINES" | bc)
# Cap between 0 and 0.4
SIZE_SCORE=$(echo "scale=4; if ($REDUCTION > 1) 0.40 else if ($REDUCTION < 0) 0 else $REDUCTION * 0.40" | bc 2>/dev/null || echo "0")

# 2. Duplication health (30%) — fewer duplicate properties
DUPES=$(sort "$TARGET" | grep -v "^$\|^/\|^*\|^[[:space:]]*$" | uniq -d | wc -l)
TOTAL_RULES=$(grep -c ";" "$TARGET" 2>/dev/null || echo "1")
DUPE_RATIO=$(echo "scale=4; $DUPES / $TOTAL_RULES" | bc 2>/dev/null || echo "0.5")
DUPE_SCORE=$(echo "scale=4; (1 - $DUPE_RATIO) * 0.30" | bc 2>/dev/null || echo "0.15")

# 3. Specificity health (30%) — fewer deep selectors
DEEP_SELECTORS=$(grep -cE "^\s*\S+\s+\S+\s+\S+\s+\S+\s*\{" "$TARGET" 2>/dev/null || echo "0")
SPEC_PENALTY=$(echo "scale=4; $DEEP_SELECTORS * 0.01" | bc 2>/dev/null || echo "0")
SPEC_SCORE=$(echo "scale=4; 0.30 - $SPEC_PENALTY" | bc 2>/dev/null || echo "0.25")
if (( $(echo "$SPEC_SCORE < 0" | bc -l) )); then SPEC_SCORE="0"; fi

TOTAL=$(echo "scale=4; $SIZE_SCORE + $DUPE_SCORE + $SPEC_SCORE" | bc 2>/dev/null || echo "0.5")
echo "$TOTAL"
