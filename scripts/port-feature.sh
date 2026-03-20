#!/bin/bash

# SpawnKit Feature Porting Script v2
# Usage: ./port-feature.sh <FEATURE_ID>
# 
# This script handles file copying from backup branch only.
# server.js modifications are done MANUALLY (no sed) for safety.

set -e

BACKUP_BRANCH="backup-v1.71.2-agent"
BASE_BRANCH="v1.70.4-clean"
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log()     { echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"; }
success() { echo -e "${GREEN}✅ $1${NC}"; }
warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
fail()    { echo -e "${RED}❌ $1${NC}"; exit 1; }

# ── Feature Definitions ──
# Files to copy from backup branch (NO server.js — that's manual)

declare -A FILES DEPS DESC

FILES["F009"]="server/lib/memory-manager.js server/routes/memory.js server/shared-memory/"
DESC["F009"]="Shared Memory System"
DEPS["F009"]=""

FILES["F002-F003"]="server/lib/websocket-logs.js server/routes/logs-routes.js server/routes/metrics-routes.js server/office-executive/log-stream-ui.js server/office-executive/usage-metrics-ui.js"
DESC["F002-F003"]="Live Logs + Metrics UI"
DEPS["F002-F003"]=""

FILES["F010"]="server/lib/agent-lifecycle.js server/routes/agents.js server/shared-memory/roster.json"
DESC["F010"]="Persistent Agent Roles"
DEPS["F010"]="F009"

FILES["F011"]="server/lib/intent-classifier.js server/lib/request-router.js server/routes/f011-simple.js server/routes/f011-test-routes.js"
DESC["F011"]="Request Routing System"
DEPS["F011"]="F010"

FILES["F013"]="server/routes/agent-communication.js server/shared/agent-communication-client.js server/agent-demo-data.js"
DESC["F013"]="Agent-to-Agent Communication"
DEPS["F013"]="F010"

FILES["F012"]="server/lib/mission-websocket.js server/shared/mission-realtime-client.js"
DESC["F012"]="Real-Time Mission Dashboards"
DEPS["F012"]=""

FILES["F004"]="server/office-medieval/assets/ server/office-medieval/medieval-*.js"
DESC["F004"]="3D Assets + Agent Management UI"
DEPS["F004"]=""

# ── Validation ──

validate() {
    cd "$REPO_DIR"
    [[ -f "package.json" ]] || fail "Not in SpawnKit root"
    
    current=$(git branch --show-current)
    [[ "$current" == "$BASE_BRANCH" ]] || fail "Must be on $BASE_BRANCH (currently: $current)"
    
    git show-ref --verify --quiet refs/heads/$BACKUP_BRANCH || fail "Backup branch $BACKUP_BRANCH not found"
    
    if [[ -n $(git status --porcelain) ]]; then
        warning "Uncommitted changes detected"
        git status --short
        read -p "Continue? [y/N]: " confirm
        [[ "$confirm" =~ ^[Yy]$ ]] || fail "Aborted"
    fi
    success "Environment OK"
}

# ── Dependency Check ──

check_deps() {
    local feature="$1"
    local deps="${DEPS[$feature]}"
    [[ -z "$deps" ]] && return 0
    
    for dep in $deps; do
        if ! git tag --list "port-$dep-*" | grep -q .; then
            fail "Dependency $dep not ported yet. Run: ./port-feature.sh $dep"
        fi
    done
    success "Dependencies OK ($deps)"
}

# ── Port Feature ──

port() {
    local feature="$1"
    local files="${FILES[$feature]}"
    local desc="${DESC[$feature]}"
    
    [[ -z "$files" ]] && fail "Unknown feature: $feature"
    
    log "═══════════════════════════════════════"
    log "Porting: $feature — $desc"
    log "═══════════════════════════════════════"
    
    # Create branch
    local branch="feature/$feature"
    git checkout -b "$branch"
    log "Branch: $branch"
    
    # Copy files
    local copied=0
    for file in $files; do
        if git ls-tree -r --name-only "$BACKUP_BRANCH" -- "$file" > /dev/null 2>&1; then
            log "  📄 $file"
            git checkout "$BACKUP_BRANCH" -- "$file"
            ((copied++))
        elif git ls-tree -d "$BACKUP_BRANCH" -- "$file" > /dev/null 2>&1; then
            log "  📁 $file"
            git checkout "$BACKUP_BRANCH" -- "$file"
            ((copied++))
        else
            warning "Not found: $file"
        fi
    done
    
    success "$copied files/dirs copied"
    
    # Show what needs manual server.js work
    echo ""
    echo -e "${YELLOW}════════════════════════════════════════${NC}"
    echo -e "${YELLOW}  MANUAL STEP REQUIRED: server.js${NC}"
    echo -e "${YELLOW}════════════════════════════════════════${NC}"
    echo ""
    echo "Review the server.js diff for $feature:"
    echo "  git diff ba7f5e7..backup-v1.71.2-agent -- server/server.js"
    echo ""
    echo "Then manually add the required route imports and handlers."
    echo "See SERVER-DIFF-ANALYSIS.md for exact changes per feature."
    echo ""
    echo "After manual edits:"
    echo "  1. node --check server/server.js     # syntax check"
    echo "  2. pm2 restart spawnkit              # test startup"
    echo "  3. npm test                          # run tests"
    echo "  4. curl http://localhost:8765/        # health check"
    echo ""
    echo "If all good:"
    echo "  git add . && git commit -m 'feat: $feature $desc'"
    echo "  git tag port-$feature-$(date +%Y%m%d)"
    echo "  git checkout $BASE_BRANCH && git merge $branch"
    echo ""
    echo "If broken:"
    echo "  git checkout $BASE_BRANCH && git branch -D $branch"
    echo ""
}

# ── Main ──

main() {
    local feature="$1"
    
    if [[ -z "$feature" ]]; then
        echo "SpawnKit Feature Porting Script v2"
        echo "Usage: $0 <FEATURE_ID>"
        echo ""
        echo "Porting order:"
        echo "  Phase 1: F009          — Shared Memory (foundation)"
        echo "  Phase 2: F002-F003     — Live Logs + Metrics"  
        echo "  Phase 3: F010          — Persistent Agent Roles"
        echo "  Phase 3: F011          — Request Routing"
        echo "  Phase 3: F013          — Agent Communication"
        echo "  Phase 4: F012          — Mission Dashboards (HIGH RISK)"
        echo "  Phase 4: F004          — 3D Assets (CRITICAL RISK)"
        echo ""
        echo "  F005 — Notifications: BRAINSTORM REQUIRED (separate session)"
        echo ""
        echo "server.js changes are MANUAL (no sed). See SERVER-DIFF-ANALYSIS.md"
        exit 0
    fi
    
    cd "$REPO_DIR"
    validate
    check_deps "$feature"
    port "$feature"
}

main "$@"