#!/bin/bash
# SpawnKit — New Theme Scaffold Generator
# Usage: ./scripts/new-theme.sh <theme-id> [display-name]
#
# Examples:
#   ./scripts/new-theme.sh cyberpunk "Cyberpunk Office"
#   ./scripts/new-theme.sh minimal

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TEMPLATE_DIR="$REPO_ROOT/server/theme-template"

# ── Args ─────────────────────────────────────────────────────────────────

THEME_ID="${1:-}"
DISPLAY_NAME="${2:-}"

if [ -z "$THEME_ID" ]; then
    echo "Usage: $0 <theme-id> [display-name]"
    echo ""
    echo "Examples:"
    echo "  $0 cyberpunk \"Cyberpunk Office\""
    echo "  $0 minimal"
    echo ""
    echo "This creates server/office-<theme-id>/ from the theme template."
    exit 1
fi

# Sanitize: lowercase, alphanumeric + hyphens only
THEME_ID=$(echo "$THEME_ID" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9-]/-/g')

if [ -z "$DISPLAY_NAME" ]; then
    # Auto-generate display name from ID: cyberpunk → Cyberpunk
    DISPLAY_NAME=$(echo "$THEME_ID" | sed 's/-/ /g' | awk '{for(i=1;i<=NF;i++) $i=toupper(substr($i,1,1)) tolower(substr($i,2))}1')
fi

TARGET_DIR="$REPO_ROOT/server/office-$THEME_ID"

# ── Checks ───────────────────────────────────────────────────────────────

if [ ! -d "$TEMPLATE_DIR" ]; then
    echo "❌ Template not found at $TEMPLATE_DIR"
    exit 1
fi

if [ -d "$TARGET_DIR" ]; then
    echo "❌ Theme already exists: $TARGET_DIR"
    exit 1
fi

# ── Create ───────────────────────────────────────────────────────────────

echo "🎨 Creating theme: office-$THEME_ID ($DISPLAY_NAME)"

cp -r "$TEMPLATE_DIR" "$TARGET_DIR"

# Replace placeholders in all files
find "$TARGET_DIR" -type f \( -name "*.html" -o -name "*.js" -o -name "*.json" -o -name "*.css" -o -name "*.md" \) -exec sed -i "s/THEME_NAME/$THEME_ID/g" {} +
find "$TARGET_DIR" -type f \( -name "*.html" -o -name "*.js" -o -name "*.json" -o -name "*.css" -o -name "*.md" \) -exec sed -i "s/THEME_DISPLAY_NAME/$DISPLAY_NAME/g" {} +

echo ""
echo "✅ Theme created at: server/office-$THEME_ID/"
echo ""
echo "Files:"
ls -1 "$TARGET_DIR"
echo ""
echo "Next steps:"
echo "  1. cd server/office-$THEME_ID/"
echo "  2. Edit theme.json (icon, features, description)"
echo "  3. Customize styles.css and app.js"
echo "  4. Test: node server/server.js → visit http://localhost:8765/office-$THEME_ID/"
echo "  5. See docs/THEME-DEV-GUIDE.md for the full guide"
echo ""
echo "Happy building! 🏗️"
