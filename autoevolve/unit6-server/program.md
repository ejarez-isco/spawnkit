# AutoEvolve Program — server.js

## What this file does
Main Node.js entry point for SpawnKit API (Fastify/Express equivalent). Handles routing, middleware, error catching, and startup.

## What the metric measures
Composite (0-1): 40% error handling safety, 30% middleware modularity, 30% duplicate route definitions.

## Strategies
1. Extract inline route handlers into separate functions
2. Consolidate error response formatting into a single utility
3. Ensure all async routes have try/catch blocks
4. Remove commented-out legacy endpoints

## Constraints
- Do NOT change any route paths (e.g., `/api/v1/agents`)
- Do NOT alter JSON response schemas
- Ensure the server still starts cleanly
