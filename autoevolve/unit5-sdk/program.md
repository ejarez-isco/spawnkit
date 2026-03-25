# AutoEvolve Program — spawnkit-sdk.js

## What this file does
Core frontend library for interacting with SpawnKit API (2035 LOC). Handles fetch wrappers, retries, auth injection, and data formatting.

## What the metric measures
Composite (0-1): 40% syntax/safety, 30% complexity, 30% size reduction.

## Strategies
1. Replace manual Promises with async/await where possible
2. Extract common `fetch` boilerplate (headers, error checking) into a single internal helper
3. Remove redundant console.log statements
4. Deduplicate error throwing logic

## Constraints
- Do NOT break `window.SpawnKit` or `window.skFetch` exports
- Keep backward compatibility for all API methods
