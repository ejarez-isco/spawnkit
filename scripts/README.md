# Utility Scripts

Development and maintenance scripts for SpawnKit.

## Scripts

- `lint.js` — Custom JavaScript linter
- `new-theme.sh` — Theme scaffold generator from template
- `port-feature.sh` — Feature porting script (port features between themes)
- `validate-port.sh` — Validates ported features

## Usage

**New Theme Creation:**
```bash
./scripts/new-theme.sh cyberpunk "Cyberpunk Office"
./scripts/new-theme.sh minimal
```

Creates a new theme from the template with automatic placeholder replacement.

**Feature Porting:**
The porting scripts help maintain feature parity between the executive and medieval themes by copying and adapting code between them.