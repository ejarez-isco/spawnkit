#!/bin/bash

# SpawnKit Feature Validation Script
# Usage: ./validate-port.sh [FEATURE_ID]
# Example: ./validate-port.sh F009

set -e  # Exit on any error

# Configuration
SCRIPTS_DIR="$(dirname "$0")"
REPO_DIR="$(cd "$SCRIPTS_DIR/.." && pwd)"
SERVER_PORT="8765"
TEST_TIMEOUT="30"
HEALTH_CHECK_RETRIES="10"

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging
log() {
    echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

# Test result tracking
TESTS_PASSED=0
TESTS_FAILED=0
FAILED_TESTS=()

# Record test result
record_test() {
    local test_name="$1"
    local result="$2"
    
    if [[ "$result" == "pass" ]]; then
        success "$test_name"
        ((TESTS_PASSED++))
    else
        error "$test_name"
        FAILED_TESTS+=("$test_name")
        ((TESTS_FAILED++))
    fi
}

# Restart server via PM2 (production-safe)
start_server() {
    log "Restarting SpawnKit server via PM2..."
    
    cd "$REPO_DIR"
    
    pm2 restart spawnkit 2>/dev/null || pm2 start npm --name spawnkit -- start
    
    # Wait for server to be ready
    local retries=0
    while [[ $retries -lt $HEALTH_CHECK_RETRIES ]]; do
        if curl -sf "http://localhost:$SERVER_PORT/" > /dev/null 2>&1; then
            success "Server is ready"
            return 0
        fi
        
        log "Waiting for server to start... (attempt $((retries + 1))/$HEALTH_CHECK_RETRIES)"
        sleep 3
        ((retries++))
    done
    
    error "Server failed to start within $((HEALTH_CHECK_RETRIES * 3)) seconds"
    return 1
}

# Stop server (no-op for PM2 managed)
stop_server() {
    log "Server managed by PM2 — leaving running"
}

# Test server startup
test_server_startup() {
    log "Testing server startup..."
    
    if start_server; then
        record_test "Server Startup" "pass"
    else
        record_test "Server Startup" "fail"
        return 1
    fi
}

# Test npm test suite
test_npm_tests() {
    log "Running npm test suite..."
    
    cd "$REPO_DIR"
    
    if npm test > test.log 2>&1; then
        record_test "NPM Test Suite" "pass"
    else
        record_test "NPM Test Suite" "fail"
        warning "Test failures logged to test.log"
    fi
}

# Test 3D engine loads
test_3d_engine() {
    log "Testing 3D engine loading..."
    
    # Test medieval office
    if curl -sf "http://localhost:$SERVER_PORT/office-medieval/" > /dev/null; then
        record_test "3D Engine - Medieval Office" "pass"
    else
        record_test "3D Engine - Medieval Office" "fail"
    fi
    
    # Test executive office
    if curl -sf "http://localhost:$SERVER_PORT/office-executive/" > /dev/null; then
        record_test "3D Engine - Executive Office" "pass"
    else
        record_test "3D Engine - Executive Office" "fail"
    fi
}

# Test API endpoints
test_api_endpoints() {
    log "Testing core API endpoints..."
    
    local endpoints=(
        "/api/oc/"
        "/api/oc/missions"
        "/api/oc/agents"
        "/api/oc/chat"
    )
    
    for endpoint in "${endpoints[@]}"; do
        if curl -sf "http://localhost:$SERVER_PORT$endpoint" > /dev/null; then
            record_test "API Endpoint: $endpoint" "pass"
        else
            record_test "API Endpoint: $endpoint" "fail"
        fi
    done
}

# Test feature-specific endpoints
test_feature_endpoints() {
    local feature_id="$1"
    
    case "$feature_id" in
        "F009")
            log "Testing F009 - Shared Memory endpoints..."
            if curl -sf "http://localhost:$SERVER_PORT/api/memory" > /dev/null; then
                record_test "F009 - Memory API" "pass"
            else
                record_test "F009 - Memory API" "fail"
            fi
            ;;
        "F002"|"F002-F003")
            log "Testing F002 - Live Logs endpoints..."
            if curl -sf "http://localhost:$SERVER_PORT/api/logs" > /dev/null; then
                record_test "F002 - Logs API" "pass"
            else
                record_test "F002 - Logs API" "fail"
            fi
            ;;
        "F003"|"F002-F003")
            log "Testing F003 - Metrics endpoints..."
            if curl -sf "http://localhost:$SERVER_PORT/api/metrics" > /dev/null; then
                record_test "F003 - Metrics API" "pass"
            else
                record_test "F003 - Metrics API" "fail"
            fi
            ;;
        "F010")
            log "Testing F010 - Persistent Agents endpoints..."
            if curl -sf "http://localhost:$SERVER_PORT/api/agents" > /dev/null; then
                record_test "F010 - Agents API" "pass"
            else
                record_test "F010 - Agents API" "fail"
            fi
            ;;
        "F011")
            log "Testing F011 - Request Routing endpoints..."
            if curl -sf "http://localhost:$SERVER_PORT/api/f011" > /dev/null; then
                record_test "F011 - Routing API" "pass"
            else
                record_test "F011 - Routing API" "fail"
            fi
            ;;
        "F013")
            log "Testing F013 - Agent Communication endpoints..."
            if curl -sf "http://localhost:$SERVER_PORT/api/oc/agents/active" > /dev/null; then
                record_test "F013 - Agent Communication API" "pass"
            else
                record_test "F013 - Agent Communication API" "fail"
            fi
            ;;
        "F012")
            log "Testing F012 - Mission Dashboards endpoints..."
            if curl -sf "http://localhost:$SERVER_PORT/api/missions/stream" > /dev/null; then
                record_test "F012 - Mission Stream API" "pass"
            else
                record_test "F012 - Mission Stream API" "fail"
            fi
            ;;
        "F006-F008")
            log "Testing F006-F008 - AI Course..."
            if curl -sf "http://localhost:$SERVER_PORT/course/" > /dev/null; then
                record_test "F006-F008 - Course Platform" "pass"
            else
                record_test "F006-F008 - Course Platform" "fail"
            fi
            ;;
        "F005")
            log "Testing F005 - Notifications..."
            if curl -sf "http://localhost:$SERVER_PORT/shared/spawnkit-notifications.js" > /dev/null; then
                record_test "F005 - Notifications JS" "pass"
            else
                record_test "F005 - Notifications JS" "fail"
            fi
            ;;
        "F004")
            log "Testing F004 - 3D Assets stability..."
            # Additional 3D stability tests for F004
            test_3d_stability
            ;;
    esac
}

# Test 3D stability (critical for F004)
test_3d_stability() {
    log "Running 3D stability tests..."
    
    # Test medieval office asset loading
    if curl -sf "http://localhost:$SERVER_PORT/office-medieval/assets/" > /dev/null; then
        record_test "3D Assets - Medieval Directory" "pass"
    else
        record_test "3D Assets - Medieval Directory" "fail"
    fi
    
    # Test for memory leaks (basic check)
    local memory_before=$(ps -p $SERVER_PID -o rss= 2>/dev/null || echo "0")
    sleep 5  # Let server run for a bit
    local memory_after=$(ps -p $SERVER_PID -o rss= 2>/dev/null || echo "0")
    
    # Check for significant memory increase (>50MB in 5 seconds = potential leak)
    local memory_diff=$((memory_after - memory_before))
    if [[ $memory_diff -lt 50000 ]]; then
        record_test "3D Memory Stability" "pass"
    else
        record_test "3D Memory Stability" "fail"
        warning "Memory increased by ${memory_diff}KB in 5 seconds"
    fi
}

# Test for console errors
test_console_errors() {
    log "Checking server logs for errors..."
    
    if [[ -f "$REPO_DIR/server.log" ]]; then
        local error_count=$(grep -i "error\|exception\|failed" "$REPO_DIR/server.log" | wc -l)
        
        if [[ $error_count -eq 0 ]]; then
            record_test "Server Console Errors" "pass"
        else
            record_test "Server Console Errors" "fail"
            warning "Found $error_count potential errors in server.log"
        fi
    else
        warning "Server log file not found"
    fi
}

# Test performance baseline
test_performance() {
    log "Testing performance baseline..."
    
    # Test API response time
    local start_time=$(date +%s%3N)
    curl -sf "http://localhost:$SERVER_PORT/api/oc/missions" > /dev/null
    local end_time=$(date +%s%3N)
    local response_time=$((end_time - start_time))
    
    if [[ $response_time -lt 1000 ]]; then  # Less than 1 second
        record_test "API Response Time (<1s)" "pass"
    else
        record_test "API Response Time (<1s)" "fail"
        warning "API response time: ${response_time}ms"
    fi
    
    # Test 3D page load time
    start_time=$(date +%s%3N)
    curl -sf "http://localhost:$SERVER_PORT/office-medieval/" > /dev/null
    end_time=$(date +%s%3N)
    response_time=$((end_time - start_time))
    
    if [[ $response_time -lt 5000 ]]; then  # Less than 5 seconds
        record_test "3D Page Load Time (<5s)" "pass"
    else
        record_test "3D Page Load Time (<5s)" "fail"
        warning "3D page load time: ${response_time}ms"
    fi
}

# Test rollback capability
test_rollback() {
    log "Testing rollback capability..."
    
    local current_branch=$(git branch --show-current)
    local base_branch="v1.70.4-clean"
    
    # Ensure we can switch back to base
    if git checkout "$base_branch" > /dev/null 2>&1; then
        if git checkout "$current_branch" > /dev/null 2>&1; then
            record_test "Rollback Capability" "pass"
        else
            record_test "Rollback Capability" "fail"
            error "Cannot return to feature branch: $current_branch"
        fi
    else
        record_test "Rollback Capability" "fail"
        error "Cannot switch to base branch: $base_branch"
    fi
}

# Feature-specific validation
run_feature_validation() {
    local feature_id="$1"
    
    case "$feature_id" in
        "F004")
            warning "F004 requires manual 3D stability validation:"
            echo "  1. Load medieval office in browser"
            echo "  2. Check for WebGL errors in console"
            echo "  3. Verify 3D assets load correctly"
            echo "  4. Test for memory leaks (leave open 30 seconds)"
            echo "  5. Check FPS remains >30"
            ;;
        "F012")
            warning "F012 requires manual mission system validation:"
            echo "  1. Create a test mission"
            echo "  2. Verify 3D mission house appears"
            echo "  3. Check real-time updates work"
            echo "  4. Ensure existing missions still function"
            ;;
        "F013")
            warning "F013 requires manual UI validation:"
            echo "  1. Check Medieval hotbar for Council button (key 8)"
            echo "  2. Check Executive Quick Actions for Agent Chat"
            echo "  3. Verify agent communication panel loads"
            ;;
    esac
}

# Generate validation report
generate_report() {
    local feature_id="$1"
    
    echo ""
    echo "=========================================="
    echo "SPAWNKIT FEATURE VALIDATION REPORT"
    echo "=========================================="
    echo "Feature: $feature_id"
    echo "Date: $(date)"
    echo "Branch: $(git branch --show-current)"
    echo "Commit: $(git rev-parse --short HEAD)"
    echo ""
    echo "Results:"
    echo "  ✅ Tests Passed: $TESTS_PASSED"
    echo "  ❌ Tests Failed: $TESTS_FAILED"
    echo "  📊 Total Tests: $((TESTS_PASSED + TESTS_FAILED))"
    
    if [[ ${#FAILED_TESTS[@]} -gt 0 ]]; then
        echo ""
        echo "Failed Tests:"
        for test in "${FAILED_TESTS[@]}"; do
            echo "  - $test"
        done
    fi
    
    echo ""
    if [[ $TESTS_FAILED -eq 0 ]]; then
        echo "🎉 ALL TESTS PASSED - Feature validation successful!"
        echo ""
        echo "Next steps:"
        echo "1. Review any manual validation items above"
        echo "2. Merge feature branch to base branch"
        echo "3. Proceed with next feature or phase"
        return 0
    else
        echo "❌ VALIDATION FAILED - Do not deploy to production"
        echo ""
        echo "Next steps:"
        echo "1. Review failed tests above"
        echo "2. Fix issues and re-run validation"
        echo "3. Consider rollback if issues persist"
        return 1
    fi
}

# Main validation function
main() {
    local feature_id="$1"
    
    echo "SpawnKit Feature Validation"
    echo "Feature: ${feature_id:-"Generic Validation"}"
    echo "Time: $(date)"
    echo "===================="
    
    # Trap to ensure cleanup
    trap 'stop_server' EXIT INT TERM
    
    # Core validation tests
    test_server_startup || exit 1
    
    test_npm_tests
    test_3d_engine
    test_api_endpoints
    test_console_errors
    test_performance
    test_rollback
    
    # Feature-specific tests
    if [[ -n "$feature_id" ]]; then
        test_feature_endpoints "$feature_id"
    fi
    
    # Stop server
    stop_server
    
    # Feature-specific manual validation notes
    if [[ -n "$feature_id" ]]; then
        run_feature_validation "$feature_id"
    fi
    
    # Generate final report
    generate_report "$feature_id"
}

# Run main function with all arguments
main "$@"