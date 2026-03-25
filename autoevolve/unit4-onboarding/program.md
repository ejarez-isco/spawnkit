# AutoEvolve Program — onboarding.js

## What this file does
Manages the interactive onboarding flow (1638 LOC). It handles the beat-by-beat reveal, input collection, state transitions, skip logic, and API configuration.

## What the metric measures
Composite (0-1): 40% syntax/safety, 30% function complexity, 30% code duplication.

## Strategies
1. Extract the repetitive step-reveal logic into a state machine helper
2. Consolidate error handling and skip-button wiring
3. Remove nested try/catch blocks that can be flattened
4. Standardize the way DOM elements are queried and cached

## Constraints
- Do NOT alter the visual sequence or timing of beats
- Do NOT remove skip buttons
- Do NOT change the final data payload sent to API
