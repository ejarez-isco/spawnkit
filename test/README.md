# SpawnKit Test Suite

## Test categories

- **e2e/** — Playwright end-to-end tests (basic-flows.spec.js, quality-fixes.spec.js)
- **unit/** — Node.js unit tests (routines, oc-reader, proxy-client, mission-orchestrator, data-integrity, hotbar-integrity, server-structure, theme-discovery, theme-manifest, spawnkit-sdk)
- **smoke/** — API smoke tests (api-endpoints.test.js)
- **integration/** — Integration tests
- **csl/** — Consciousness/village tests (coverage, core-functionality, consciousness-simple, consciousness-resonance, performance, village-customizer, integration)

## Running tests

```bash
npm test                    # All unit + integration + csl
npm run test:unit           # Unit only
npm run test:smoke          # Smoke only
npm run test:themes         # Theme discovery and SDK tests
npx playwright test         # E2E (requires browser)
npm run test:csl            # CSL suite
```

## Configuration

Config: `playwright.config.js` at project root.