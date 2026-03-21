# Agent Blueprints

Preconfigured OpenClaw agent templates that provide ready-to-use agent configurations for different use cases.

## Available Blueprints

**Full-featured Agent:**
- `lord-commander/` — Complete agent setup with advanced capabilities
  - Skills: `large-build`, `systematic-debugging`, `two-stage-review`, `verify-before-done`
  - Includes `MEMORY.md` with comprehensive agent context and personality
  - Suitable for complex development, debugging, and project management tasks

**Lightweight Assistant:**
- `personal-assistant/` — Streamlined agent for general assistance
  - Skills: `verify-before-done`
  - Basic `MEMORY.md` with assistant personality
  - Ideal for personal productivity and simple task automation

## Blueprint Structure

Each blueprint directory contains:

**Agent Memory:**
- `MEMORY.md` — Agent personality, context, and behavioral instructions
- Defines the agent's role, communication style, and operational parameters

**Agent Skills:**
- `skills/` — Agent-specific skill overrides and configurations
- Custom skill implementations that extend or modify core OpenClaw skills
- Skill-specific configuration and behavioral customizations

## Usage

**Setup Wizard Integration:**
- Blueprints are automatically available in the SpawnKit setup wizard
- Users can select a blueprint during agent creation
- Blueprint files are copied to create new agent configurations
- Customization options allow modification of default settings

**Manual Installation:**
```bash
# Copy blueprint to create new agent
cp -r blueprints/lord-commander/ agents/my-agent/
# Customize MEMORY.md and skills as needed
```

## Blueprint Development

**Creating New Blueprints:**
1. Create a new directory with descriptive name
2. Add `MEMORY.md` with agent personality and instructions
3. Include `skills/` directory with any custom skills
4. Test the configuration with a real agent
5. Document the blueprint's intended use case

**Best Practices:**
- Keep blueprints focused on specific use cases
- Provide clear documentation in `MEMORY.md`
- Include only essential skills to avoid complexity
- Test blueprints thoroughly before distribution

Blueprints provide a foundation for rapid agent deployment while allowing full customization for specific needs.