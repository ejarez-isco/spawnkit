# Dashboard UI

Standalone admin and metrics dashboard for SpawnKit system monitoring and management.

## Core Files

**Main Interface:**
- `index.html` — Dashboard entry point and main layout
- `dashboard-init.js` — Initialization, bootstrap, and configuration loading

**Data Management:**
- `data-store.js` — Client-side data store for real-time metrics and state

**Dashboard Panels:**
- `panel-agents.js` — Agent overview, status monitoring, and management
- `panel-metrics.js` — Usage metrics, performance data, and analytics
- `panel-missions.js` — Mission tracking, progress monitoring, and management

**Documentation:**
- `CONTRACT.md` — Dashboard design contract and API specifications (already exists)

## Features

**Real-time Monitoring:**
- Agent status and activity tracking
- System performance metrics
- Mission progress and completion rates
- Live updates via WebSocket connections

**Management Interface:**
- Agent lifecycle management (start/stop/configure)
- Mission creation and monitoring
- System configuration and settings
- User and permission management

**Analytics Dashboard:**
- Usage statistics and trends
- Performance metrics and bottlenecks
- Agent productivity analytics
- System health monitoring

## Architecture

**Client-side Application:**
- Pure JavaScript implementation for maximum compatibility
- Modular panel system for extensibility
- Real-time data synchronization
- Responsive design for desktop and mobile

**Data Flow:**
- `data-store.js` manages all client-side state
- Individual panels subscribe to relevant data streams
- WebSocket connections provide real-time updates
- REST API calls for configuration and control operations

**Panel System:**
- Each panel is self-contained and independently loadable
- Common interface for data binding and UI updates
- Event-driven communication between panels
- Configurable layout and panel arrangement

## Usage

Access the dashboard through the web interface at `/dashboard` when the SpawnKit server is running. The dashboard provides comprehensive system monitoring and management capabilities for administrators and power users.