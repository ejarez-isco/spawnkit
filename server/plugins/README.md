# Plugin System

SpawnKit's plugin system for extending AI agent capabilities.

## Core Files

- `plugins-server.js` — Plugin system server and runtime
- `README.md` — This file

## Architecture

The plugin system provides a framework for extending SpawnKit with custom functionality. Plugins can add new behaviors, integrations, and processing capabilities to the agent platform.

**Plugin Loading:**
- Plugins are discovered and registered at startup
- Each plugin exports a standard interface
- Plugin metadata includes capabilities and version info

**Plugin Execution:**
- Event-driven invocation through hooks
- Async execution with timeout handling
- Error isolation prevents plugin failures from affecting core system

## Status

The plugin system is actively evolving. Current implementation is in `plugins-server.js`. See `docs/ARCHITECTURE.md` for how plugins fit into the overall system architecture.
