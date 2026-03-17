#!/bin/bash
# Auto-update version info in medieval-version-logger.js
# Called during deployment to inject current commit hash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VERSION_FILE="$SCRIPT_DIR/server/office-medieval/medieval-version-logger.js"

if [ -f "$VERSION_FILE" ]; then
    # Get current commit hash (short form)
    COMMIT_HASH=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")
    
    # Get current timestamp in ISO format
    TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
    
    # Get current branch
    BRANCH=$(git branch --show-current 2>/dev/null || echo "main")
    
    # Update the version file with current build info
    sed -i.bak \
        -e "s/commit: '[^']*'/commit: '$COMMIT_HASH'/" \
        -e "s/timestamp: '[^']*'/timestamp: '$TIMESTAMP'/" \
        -e "s/branch: '[^']*'/branch: '$BRANCH'/" \
        "$VERSION_FILE"
    
    # Remove backup file
    rm -f "$VERSION_FILE.bak"
    
    echo "Updated medieval-version-logger.js:"
    echo "  Commit: $COMMIT_HASH"
    echo "  Time: $TIMESTAMP" 
    echo "  Branch: $BRANCH"
else
    echo "Warning: medieval-version-logger.js not found at $VERSION_FILE"
fi