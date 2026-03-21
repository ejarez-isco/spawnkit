# Data Directory

This directory contains runtime data files that are not committed to git. The data is generated and managed by the SpawnKit server during operation.

## Subdirectories

**Village Templates:**
- `villages/` — Village template data files for U4 village customization system
  - Contains JSON templates for different village layouts
  - Theme-specific village configurations 
  - Building placement data and asset references
  - Used by the village persistence system for creating custom agent environments

## Data Characteristics

**Runtime Generated:**
- All files in this directory are created and managed by the server
- Content is generated based on user interactions and system state
- Files are excluded from version control via `.gitignore`

**Not Version Controlled:**
- These files contain user-specific or runtime-specific data
- Content varies between deployments and users
- Should not be committed to the repository

## Usage

The data directory provides a structured location for:
- Template storage for dynamic content generation
- User customization data that persists across sessions
- System-generated assets that support the core functionality
- Runtime caches that improve performance

Files in this directory are automatically created when needed and can be safely deleted to reset to default configurations.