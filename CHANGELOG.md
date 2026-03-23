# SpawnKit Changelog

## v4.1.1 — 2026-03-23 16:25
### Fixed
- **ONB-001**: Onboarding flow never triggered for new users
  - Root cause: `auth.js` set `spawnkit-onboarded=true` during token verification, before onboarding could run
  - Fix: Removed premature flag set from auth.js; added `connected-once` guard in onboarding.js for returning users
  - Files: `office-executive/auth.js`, `office-executive/onboarding.js`
  - Tested: New user → onboarding visible (Beat 2 shown) ✅ | Returning user → onboarding skipped ✅
