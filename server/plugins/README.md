# plugins.spawnkit.ai - AI Agent Plugin Marketplace

A curated marketplace for SpawnKit AI agent plugins, tools, and integrations.

## Features

- 🔌 **Plugin Discovery**: Browse and search AI agent plugins by category
- 📊 **Analytics**: Download counts, ratings, and verification status
- 🏆 **Featured Plugins**: Curated selection of high-quality plugins
- 🔍 **Advanced Search**: Find plugins by keywords, category, and filters
- ✅ **Verification System**: Verified plugins from trusted developers
- 📚 **Documentation**: Installation guides and usage examples

## Current Categories

- 🚀 **Productivity**: Task management, workflow automation
- 💻 **Development**: Code generation, debugging tools
- 📊 **Data & Analytics**: Data processing and visualization
- 💬 **Communication**: Email, messaging integrations
- ✍️ **Content Creation**: Writing, design, multimedia
- 💼 **Business**: CRM, finance, business automation
- 🔍 **Research & Learning**: Information gathering, analysis
- 🛠️ **Utilities**: System tools, file management

## Featured Plugins

### Real Estate Investment Analyzer
- **Author**: Kira
- **Rating**: ⭐ 4.9/5
- **Features**: Multi-city search, investment scoring, yield calculation
- **Install**: `spawnkit install real-estate-analyzer`

### GitHub Integration
- **Author**: SpawnKit Team
- **Rating**: ⭐ 4.8/5
- **Features**: Issue management, PR automation, CI/CD monitoring
- **Install**: `spawnkit install github-integration`

### AI Content Creator
- **Author**: ContentCorp
- **Rating**: ⭐ 4.6/5
- **Features**: Blog generation, social media, SEO optimization
- **Install**: `spawnkit install content-creator`

## API Endpoints

### Get All Plugins
```bash
GET /api/plugins?q=search&category=development&verified=true
```

### Get Plugin Details
```bash
GET /api/plugin/{plugin-id}
```

### Get Categories
```bash
GET /api/categories
```

## Installation

The plugins marketplace is automatically available at `plugins.spawnkit.ai` when running SpawnKit server.

### Local Development
```bash
# The plugins server is integrated into the main server
# Access via subdomain routing: plugins.localhost:8765
curl -H "Host: plugins.spawnkit.ai" "http://localhost:8765"

# Or test API directly
curl "http://localhost:8765/api/plugins" -H "Host: plugins.spawnkit.ai"
```

## Adding New Plugins

1. **Fork the repository**
2. **Add your plugin** to the `FEATURED_PLUGINS` array in `plugins-server.js`
3. **Include all required fields**:
   - `id`, `name`, `description`, `category`
   - `author`, `version`, `keywords`
   - `install_command`, `features`
   - Optional: `repository`, `documentation`, `license`
4. **Submit a pull request**

### Plugin Schema
```javascript
{
  id: 'unique-plugin-id',
  name: 'Plugin Name',
  description: 'Short description of what the plugin does',
  category: 'development', // Must match existing category
  author: 'Author Name',
  version: '1.0.0',
  downloads: 1250,
  rating: 4.5,
  verified: true, // Set to false initially
  keywords: ['keyword1', 'keyword2'],
  install_command: 'spawnkit install unique-plugin-id',
  features: [
    'Feature 1',
    'Feature 2',
    'Feature 3'
  ],
  repository: 'https://github.com/user/plugin-repo',
  documentation: 'https://docs.example.com/plugin',
  license: 'MIT',
  updated_at: '2026-03-16T18:00:00Z'
}
```

## Architecture

- **Subdomain Routing**: `plugins.spawnkit.ai` routes to plugins server
- **Server Integration**: Embedded in main SpawnKit server with Host header detection
- **Static Generation**: HTML pages generated server-side for performance
- **Responsive Design**: Mobile-first design with modern UI components
- **API First**: RESTful API with JSON responses for programmatic access

## Future Enhancements

- [ ] Plugin submission form
- [ ] User reviews and ratings system
- [ ] Plugin statistics dashboard
- [ ] Automated plugin testing
- [ ] Plugin marketplace analytics
- [ ] Integration with npm registry
- [ ] Plugin dependency management
- [ ] Automated documentation generation

## Contributing

See the main SpawnKit repository for contribution guidelines. Plugin submissions are welcome!

## License

MIT License - see the main SpawnKit repository for details.