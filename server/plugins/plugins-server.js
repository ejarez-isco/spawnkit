#!/usr/bin/env node
/**
 * plugins.spawnkit.ai - Plugin Marketplace & Directory
 * A curated directory of AI agent plugins, tools, and integrations for SpawnKit
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

// Plugin categories and featured plugins
const PLUGIN_CATEGORIES = {
  'productivity': {
    name: 'Productivity',
    description: 'Task management, note-taking, and workflow automation',
    icon: '🚀'
  },
  'development': {
    name: 'Development',
    description: 'Code generation, debugging, and development tools',
    icon: '💻'
  },
  'data': {
    name: 'Data & Analytics',
    description: 'Data processing, visualization, and analysis tools',
    icon: '📊'
  },
  'communication': {
    name: 'Communication',
    description: 'Email, messaging, and social media integrations',
    icon: '💬'
  },
  'content': {
    name: 'Content Creation',
    description: 'Writing, design, and multimedia generation',
    icon: '✍️'
  },
  'business': {
    name: 'Business',
    description: 'CRM, finance, and business automation tools',
    icon: '💼'
  },
  'research': {
    name: 'Research & Learning',
    description: 'Information gathering, analysis, and knowledge management',
    icon: '🔍'
  },
  'utilities': {
    name: 'Utilities',
    description: 'System tools, file management, and general utilities',
    icon: '🛠️'
  }
};

// Featured plugins (this would come from a database in production)
const FEATURED_PLUGINS = [
  {
    id: 'github-integration',
    name: 'GitHub Integration',
    description: 'Complete GitHub workflow automation - issues, PRs, CI/CD monitoring',
    category: 'development',
    author: 'SpawnKit Team',
    version: '2.1.0',
    downloads: 15420,
    rating: 4.8,
    verified: true,
    keywords: ['github', 'git', 'ci-cd', 'automation'],
    install_command: 'spawnkit install github-integration',
    documentation: 'https://docs.spawnkit.ai/plugins/github',
    repository: 'https://github.com/spawnkit/plugin-github',
    license: 'MIT',
    updated_at: '2026-03-14T10:30:00Z',
    features: [
      'Automated issue management',
      'PR review automation',
      'CI/CD pipeline monitoring',
      'Code quality analysis',
      'Release management'
    ]
  },
  {
    id: 'real-estate-analyzer',
    name: 'Real Estate Investment Analyzer',
    description: 'Advanced real estate investment analysis with market data integration',
    category: 'business',
    author: 'Kira',
    version: '1.0.0',
    downloads: 1250,
    rating: 4.9,
    verified: true,
    keywords: ['real-estate', 'investment', 'analysis', 'france'],
    install_command: 'spawnkit install real-estate-analyzer',
    documentation: '/plugins/real-estate-analyzer/docs',
    repository: 'https://github.com/kira/spawnkit-real-estate',
    license: 'MIT',
    updated_at: '2026-03-16T18:00:00Z',
    features: [
      'Multi-city apartment search',
      'Investment scoring algorithm',
      'Energy efficiency analysis',
      'Yield calculation',
      'Market trend analysis'
    ]
  },
  {
    id: 'content-creator',
    name: 'AI Content Creator',
    description: 'Generate blog posts, social media content, and marketing copy',
    category: 'content',
    author: 'ContentCorp',
    version: '3.2.1',
    downloads: 8900,
    rating: 4.6,
    verified: true,
    keywords: ['content', 'writing', 'marketing', 'social-media'],
    install_command: 'spawnkit install content-creator',
    features: [
      'Blog post generation',
      'Social media scheduling',
      'SEO optimization',
      'Brand voice matching'
    ]
  },
  {
    id: 'data-visualizer',
    name: 'Advanced Data Visualizer',
    description: 'Create stunning charts, dashboards, and data presentations',
    category: 'data',
    author: 'DataViz Inc',
    version: '2.0.5',
    downloads: 5670,
    rating: 4.7,
    verified: false,
    keywords: ['data', 'charts', 'dashboard', 'visualization'],
    install_command: 'spawnkit install data-visualizer',
    features: [
      'Interactive charts',
      'Real-time dashboards',
      'Export to multiple formats',
      'Custom themes'
    ]
  },
  {
    id: 'email-automation',
    name: 'Email Automation Suite',
    description: 'Intelligent email management, templates, and automation',
    category: 'communication',
    author: 'EmailPro',
    version: '1.8.3',
    downloads: 12300,
    rating: 4.5,
    verified: true,
    keywords: ['email', 'automation', 'templates', 'marketing'],
    install_command: 'spawnkit install email-automation',
    features: [
      'Smart email categorization',
      'Template management',
      'Automated responses',
      'Campaign tracking'
    ]
  },
  {
    id: 'task-orchestrator',
    name: 'Advanced Task Orchestrator',
    description: 'Complex workflow automation with dependencies and scheduling',
    category: 'productivity',
    author: 'TaskFlow',
    version: '4.1.0',
    downloads: 7800,
    rating: 4.8,
    verified: true,
    keywords: ['tasks', 'workflow', 'automation', 'scheduling'],
    install_command: 'spawnkit install task-orchestrator',
    features: [
      'Dependency management',
      'Parallel execution',
      'Error handling',
      'Resource optimization'
    ]
  }
];

// Search and filter functions
function searchPlugins(query, category = null, verified = null) {
  let results = FEATURED_PLUGINS;
  
  if (category && category !== 'all') {
    results = results.filter(plugin => plugin.category === category);
  }
  
  if (verified !== null) {
    results = results.filter(plugin => plugin.verified === verified);
  }
  
  if (query) {
    const searchTerm = query.toLowerCase();
    results = results.filter(plugin => 
      plugin.name.toLowerCase().includes(searchTerm) ||
      plugin.description.toLowerCase().includes(searchTerm) ||
      plugin.keywords.some(keyword => keyword.includes(searchTerm))
    );
  }
  
  return results.sort((a, b) => {
    // Verified plugins first, then by downloads
    if (a.verified !== b.verified) {
      return b.verified - a.verified;
    }
    return b.downloads - a.downloads;
  });
}

// Generate HTML pages
function generateHomePage() {
  const categories = Object.entries(PLUGIN_CATEGORIES).map(([key, cat]) => `
    <div class="category-card" onclick="window.location.href='/category/${key}'">
      <div class="category-icon">${cat.icon}</div>
      <h3>${cat.name}</h3>
      <p>${cat.description}</p>
      <span class="plugin-count">${FEATURED_PLUGINS.filter(p => p.category === key).length} plugins</span>
    </div>
  `).join('');
  
  const featuredPlugins = FEATURED_PLUGINS.slice(0, 6).map(plugin => `
    <div class="plugin-card ${plugin.verified ? 'verified' : ''}" onclick="window.location.href='/plugin/${plugin.id}'">
      <div class="plugin-header">
        <h3>${plugin.name}</h3>
        ${plugin.verified ? '<span class="verified-badge">✓</span>' : ''}
      </div>
      <p class="plugin-description">${plugin.description}</p>
      <div class="plugin-meta">
        <span class="category">${PLUGIN_CATEGORIES[plugin.category].icon} ${PLUGIN_CATEGORIES[plugin.category].name}</span>
        <span class="downloads">↓ ${plugin.downloads.toLocaleString()}</span>
        <span class="rating">⭐ ${plugin.rating}</span>
      </div>
      <div class="plugin-keywords">
        ${plugin.keywords.slice(0, 3).map(kw => `<span class="keyword">${kw}</span>`).join('')}
      </div>
    </div>
  `).join('');
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SpawnKit Plugins - AI Agent Marketplace</title>
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23007AFF'/%3E%3Ctext x='16' y='23' text-anchor='middle' font-family='system-ui' font-size='18' font-weight='bold' fill='white'%3ES%3C/text%3E%3C/svg%3E">
    ${getStyles()}
</head>
<body>
    <header class="header">
        <div class="container">
            <div class="nav">
                <h1 class="logo">🔌 SpawnKit Plugins</h1>
                <nav>
                    <a href="/">Home</a>
                    <a href="/browse">Browse</a>
                    <a href="/docs">Docs</a>
                    <a href="https://spawnkit.ai">Main Site</a>
                </nav>
            </div>
        </div>
    </header>

    <main class="main">
        <div class="container">
            <section class="hero">
                <h1>Supercharge Your AI Agents</h1>
                <p>Discover powerful plugins and integrations for SpawnKit - the ultimate AI agent orchestration platform</p>
                <div class="hero-stats">
                    <div class="stat">
                        <span class="stat-number">${FEATURED_PLUGINS.length}+</span>
                        <span class="stat-label">Plugins</span>
                    </div>
                    <div class="stat">
                        <span class="stat-number">${Object.keys(PLUGIN_CATEGORIES).length}</span>
                        <span class="stat-label">Categories</span>
                    </div>
                    <div class="stat">
                        <span class="stat-number">${FEATURED_PLUGINS.reduce((sum, p) => sum + p.downloads, 0).toLocaleString()}+</span>
                        <span class="stat-label">Downloads</span>
                    </div>
                </div>
            </section>

            <section class="search-section">
                <div class="search-container">
                    <input type="search" id="searchInput" placeholder="Search plugins..." onkeyup="handleSearch(event)">
                    <button onclick="performSearch()">🔍</button>
                </div>
            </section>

            <section class="categories">
                <h2>Browse Categories</h2>
                <div class="categories-grid">
                    ${categories}
                </div>
            </section>

            <section class="featured">
                <h2>Featured Plugins</h2>
                <div class="plugins-grid">
                    ${featuredPlugins}
                </div>
            </section>
        </div>
    </main>

    <footer class="footer">
        <div class="container">
            <p>&copy; 2026 SpawnKit. Open-source AI agent orchestration.</p>
            <div class="footer-links">
                <a href="https://github.com/spawnkit/spawnkit">GitHub</a>
                <a href="https://docs.spawnkit.ai">Documentation</a>
                <a href="mailto:plugins@spawnkit.ai">Submit Plugin</a>
            </div>
        </div>
    </footer>

    <script>
        function handleSearch(event) {
            if (event.key === 'Enter') {
                performSearch();
            }
        }

        function performSearch() {
            const query = document.getElementById('searchInput').value;
            if (query.trim()) {
                window.location.href = '/search?q=' + encodeURIComponent(query);
            }
        }
    </script>
</body>
</html>`;
}

function generatePluginPage(pluginId) {
  const plugin = FEATURED_PLUGINS.find(p => p.id === pluginId);
  if (!plugin) {
    return generate404Page();
  }
  
  const features = plugin.features.map(feature => `<li>${feature}</li>`).join('');
  const keywords = plugin.keywords.map(kw => `<span class="keyword">${kw}</span>`).join('');
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${plugin.name} - SpawnKit Plugins</title>
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23007AFF'/%3E%3Ctext x='16' y='23' text-anchor='middle' font-family='system-ui' font-size='18' font-weight='bold' fill='white'%3ES%3C/text%3E%3C/svg%3E">
    ${getStyles()}
</head>
<body>
    <header class="header">
        <div class="container">
            <div class="nav">
                <h1 class="logo">🔌 SpawnKit Plugins</h1>
                <nav>
                    <a href="/">Home</a>
                    <a href="/browse">Browse</a>
                    <a href="/docs">Docs</a>
                    <a href="https://spawnkit.ai">Main Site</a>
                </nav>
            </div>
        </div>
    </header>

    <main class="main">
        <div class="container">
            <div class="plugin-detail">
                <div class="plugin-header-section">
                    <div class="plugin-info">
                        <h1>${plugin.name} ${plugin.verified ? '<span class="verified-badge">✓ Verified</span>' : ''}</h1>
                        <p class="plugin-subtitle">${plugin.description}</p>
                        <div class="plugin-meta-detail">
                            <span class="category">${PLUGIN_CATEGORIES[plugin.category].icon} ${PLUGIN_CATEGORIES[plugin.category].name}</span>
                            <span class="author">By ${plugin.author}</span>
                            <span class="version">v${plugin.version}</span>
                            <span class="downloads">↓ ${plugin.downloads.toLocaleString()}</span>
                            <span class="rating">⭐ ${plugin.rating}/5</span>
                        </div>
                        <div class="keywords-section">
                            ${keywords}
                        </div>
                    </div>
                    <div class="plugin-actions">
                        <button class="install-btn" onclick="copyInstallCommand()">📦 Install Plugin</button>
                        <code class="install-command" id="installCommand">${plugin.install_command}</code>
                        <div class="action-links">
                            ${plugin.documentation ? `<a href="${plugin.documentation}" target="_blank">📖 Documentation</a>` : ''}
                            ${plugin.repository ? `<a href="${plugin.repository}" target="_blank">💻 Source Code</a>` : ''}
                        </div>
                    </div>
                </div>

                <div class="plugin-content">
                    <section class="features-section">
                        <h2>Features</h2>
                        <ul class="features-list">
                            ${features}
                        </ul>
                    </section>

                    <section class="installation-section">
                        <h2>Installation</h2>
                        <div class="code-block">
                            <pre><code># Install via SpawnKit CLI
${plugin.install_command}

# Or install manually
git clone ${plugin.repository || 'https://github.com/spawnkit/plugins'}
cd plugins/${plugin.id}
spawnkit plugin install .</code></pre>
                        </div>
                    </section>

                    <section class="details-section">
                        <h2>Plugin Details</h2>
                        <div class="details-grid">
                            <div class="detail-item">
                                <label>License:</label>
                                <span>${plugin.license || 'MIT'}</span>
                            </div>
                            <div class="detail-item">
                                <label>Last Updated:</label>
                                <span>${new Date(plugin.updated_at).toLocaleDateString()}</span>
                            </div>
                            <div class="detail-item">
                                <label>Downloads:</label>
                                <span>${plugin.downloads.toLocaleString()}</span>
                            </div>
                            <div class="detail-item">
                                <label>Rating:</label>
                                <span>⭐ ${plugin.rating}/5.0</span>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    </main>

    <script>
        function copyInstallCommand() {
            const command = document.getElementById('installCommand').textContent;
            navigator.clipboard.writeText(command).then(() => {
                const btn = document.querySelector('.install-btn');
                const originalText = btn.textContent;
                btn.textContent = '✓ Copied!';
                btn.style.background = '#28a745';
                setTimeout(() => {
                    btn.textContent = originalText;
                    btn.style.background = '';
                }, 2000);
            });
        }
    </script>
</body>
</html>`;
}

function generateSearchPage(query, category) {
  const results = searchPlugins(query, category);
  const pluginCards = results.map(plugin => `
    <div class="plugin-card ${plugin.verified ? 'verified' : ''}" onclick="window.location.href='/plugin/${plugin.id}'">
      <div class="plugin-header">
        <h3>${plugin.name}</h3>
        ${plugin.verified ? '<span class="verified-badge">✓</span>' : ''}
      </div>
      <p class="plugin-description">${plugin.description}</p>
      <div class="plugin-meta">
        <span class="category">${PLUGIN_CATEGORIES[plugin.category].icon} ${PLUGIN_CATEGORIES[plugin.category].name}</span>
        <span class="downloads">↓ ${plugin.downloads.toLocaleString()}</span>
        <span class="rating">⭐ ${plugin.rating}</span>
      </div>
    </div>
  `).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${query ? `Search: ${query}` : 'Browse Plugins'} - SpawnKit Plugins</title>
    ${getStyles()}
</head>
<body>
    <header class="header">
        <div class="container">
            <div class="nav">
                <h1 class="logo">🔌 SpawnKit Plugins</h1>
                <nav>
                    <a href="/">Home</a>
                    <a href="/browse">Browse</a>
                    <a href="/docs">Docs</a>
                    <a href="https://spawnkit.ai">Main Site</a>
                </nav>
            </div>
        </div>
    </header>

    <main class="main">
        <div class="container">
            <div class="search-header">
                <h1>${query ? `Search Results for "${query}"` : 'Browse All Plugins'}</h1>
                <p>${results.length} plugin${results.length !== 1 ? 's' : ''} found</p>
            </div>
            
            <div class="search-filters">
                <select id="categoryFilter" onchange="filterByCategory()">
                    <option value="all">All Categories</option>
                    ${Object.entries(PLUGIN_CATEGORIES).map(([key, cat]) => 
                      `<option value="${key}" ${category === key ? 'selected' : ''}>${cat.icon} ${cat.name}</option>`
                    ).join('')}
                </select>
            </div>

            <div class="plugins-grid">
                ${pluginCards}
            </div>

            ${results.length === 0 ? `
                <div class="no-results">
                    <h3>No plugins found</h3>
                    <p>Try adjusting your search terms or browse our categories</p>
                    <a href="/" class="btn">← Back to Home</a>
                </div>
            ` : ''}
        </div>
    </main>

    <script>
        function filterByCategory() {
            const category = document.getElementById('categoryFilter').value;
            const url = new URL(window.location);
            if (category === 'all') {
                url.searchParams.delete('category');
            } else {
                url.searchParams.set('category', category);
            }
            window.location.href = url.toString();
        }
    </script>
</body>
</html>`;
}

function generate404Page() {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Page Not Found - SpawnKit Plugins</title>
    ${getStyles()}
</head>
<body>
    <div class="container">
        <div class="error-page">
            <h1>🔍 Plugin Not Found</h1>
            <p>The plugin you're looking for doesn't exist or has been moved.</p>
            <a href="/" class="btn">← Back to Home</a>
        </div>
    </div>
</body>
</html>`;
}

function getStyles() {
  return `<style>
    :root {
        --primary: #007AFF;
        --secondary: #5856D6;
        --success: #28a745;
        --warning: #ffc107;
        --danger: #dc3545;
        --dark: #1a1a1a;
        --gray: #6c757d;
        --light-gray: #f8f9fa;
        --border: #e9ecef;
        --radius: 12px;
        --shadow: 0 4px 6px rgba(0,0,0,0.1);
        --shadow-lg: 0 10px 25px rgba(0,0,0,0.15);
    }
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        line-height: 1.6;
        color: var(--dark);
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        min-height: 100vh;
    }
    
    .container {
        max-width: 1200px;
        margin: 0 auto;
        padding: 0 20px;
    }
    
    .header {
        background: rgba(255,255,255,0.95);
        backdrop-filter: blur(10px);
        border-bottom: 1px solid var(--border);
        position: sticky;
        top: 0;
        z-index: 100;
    }
    
    .nav {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1rem 0;
    }
    
    .logo {
        font-size: 1.5rem;
        font-weight: bold;
        color: var(--primary);
        text-decoration: none;
    }
    
    .nav nav {
        display: flex;
        gap: 2rem;
    }
    
    .nav a {
        color: var(--dark);
        text-decoration: none;
        font-weight: 500;
        transition: color 0.2s;
    }
    
    .nav a:hover {
        color: var(--primary);
    }
    
    .main {
        background: white;
        margin: 2rem auto;
        border-radius: var(--radius);
        box-shadow: var(--shadow-lg);
        overflow: hidden;
    }
    
    .hero {
        text-align: center;
        padding: 4rem 0;
        background: linear-gradient(135deg, var(--primary), var(--secondary));
        color: white;
    }
    
    .hero h1 {
        font-size: 3rem;
        font-weight: bold;
        margin-bottom: 1rem;
    }
    
    .hero p {
        font-size: 1.2rem;
        opacity: 0.9;
        margin-bottom: 3rem;
        max-width: 600px;
        margin-left: auto;
        margin-right: auto;
    }
    
    .hero-stats {
        display: flex;
        justify-content: center;
        gap: 4rem;
    }
    
    .stat {
        text-align: center;
    }
    
    .stat-number {
        display: block;
        font-size: 2.5rem;
        font-weight: bold;
    }
    
    .stat-label {
        opacity: 0.8;
        font-size: 0.9rem;
    }
    
    .search-section {
        padding: 3rem 0;
        background: var(--light-gray);
    }
    
    .search-container {
        display: flex;
        max-width: 500px;
        margin: 0 auto;
        background: white;
        border-radius: var(--radius);
        overflow: hidden;
        box-shadow: var(--shadow);
    }
    
    .search-container input {
        flex: 1;
        padding: 1rem;
        border: none;
        font-size: 1rem;
        outline: none;
    }
    
    .search-container button {
        padding: 1rem 1.5rem;
        background: var(--primary);
        color: white;
        border: none;
        cursor: pointer;
        font-size: 1.2rem;
    }
    
    .categories, .featured {
        padding: 4rem 0;
    }
    
    .categories h2, .featured h2 {
        font-size: 2rem;
        margin-bottom: 2rem;
        text-align: center;
    }
    
    .categories-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 2rem;
    }
    
    .category-card {
        background: white;
        padding: 2rem;
        border-radius: var(--radius);
        box-shadow: var(--shadow);
        text-align: center;
        cursor: pointer;
        transition: transform 0.2s, box-shadow 0.2s;
    }
    
    .category-card:hover {
        transform: translateY(-4px);
        box-shadow: var(--shadow-lg);
    }
    
    .category-icon {
        font-size: 3rem;
        margin-bottom: 1rem;
    }
    
    .category-card h3 {
        margin-bottom: 0.5rem;
        color: var(--dark);
    }
    
    .category-card p {
        color: var(--gray);
        margin-bottom: 1rem;
    }
    
    .plugin-count {
        background: var(--primary);
        color: white;
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.8rem;
        font-weight: bold;
    }
    
    .plugins-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
        gap: 2rem;
    }
    
    .plugin-card {
        background: white;
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 1.5rem;
        cursor: pointer;
        transition: transform 0.2s, box-shadow 0.2s;
    }
    
    .plugin-card:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow);
    }
    
    .plugin-card.verified {
        border-left: 4px solid var(--success);
    }
    
    .plugin-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0.75rem;
    }
    
    .plugin-header h3 {
        color: var(--dark);
        font-size: 1.2rem;
    }
    
    .verified-badge {
        background: var(--success);
        color: white;
        padding: 0.2rem 0.5rem;
        border-radius: 4px;
        font-size: 0.7rem;
        font-weight: bold;
    }
    
    .plugin-description {
        color: var(--gray);
        margin-bottom: 1rem;
        line-height: 1.5;
    }
    
    .plugin-meta {
        display: flex;
        gap: 1rem;
        margin-bottom: 1rem;
        font-size: 0.85rem;
        color: var(--gray);
    }
    
    .plugin-meta span {
        display: flex;
        align-items: center;
        gap: 0.25rem;
    }
    
    .plugin-keywords {
        display: flex;
        gap: 0.5rem;
        flex-wrap: wrap;
    }
    
    .keyword {
        background: var(--light-gray);
        color: var(--gray);
        padding: 0.2rem 0.5rem;
        border-radius: 4px;
        font-size: 0.75rem;
    }
    
    .plugin-detail {
        padding: 3rem 0;
    }
    
    .plugin-header-section {
        display: grid;
        grid-template-columns: 1fr 300px;
        gap: 3rem;
        margin-bottom: 3rem;
        padding-bottom: 2rem;
        border-bottom: 1px solid var(--border);
    }
    
    .plugin-info h1 {
        font-size: 2.5rem;
        margin-bottom: 1rem;
        color: var(--dark);
    }
    
    .plugin-subtitle {
        font-size: 1.2rem;
        color: var(--gray);
        margin-bottom: 1.5rem;
    }
    
    .plugin-meta-detail {
        display: flex;
        gap: 1rem;
        margin-bottom: 2rem;
        flex-wrap: wrap;
    }
    
    .plugin-meta-detail span {
        background: var(--light-gray);
        padding: 0.5rem 1rem;
        border-radius: var(--radius);
        font-size: 0.9rem;
        color: var(--dark);
    }
    
    .plugin-actions {
        text-align: center;
    }
    
    .install-btn {
        background: var(--primary);
        color: white;
        border: none;
        padding: 1rem 2rem;
        border-radius: var(--radius);
        font-size: 1.1rem;
        font-weight: bold;
        cursor: pointer;
        margin-bottom: 1rem;
        width: 100%;
        transition: background 0.2s;
    }
    
    .install-btn:hover {
        background: var(--secondary);
    }
    
    .install-command {
        display: block;
        background: var(--dark);
        color: #00ff00;
        padding: 0.75rem;
        border-radius: 4px;
        font-family: 'Courier New', monospace;
        font-size: 0.9rem;
        margin-bottom: 1rem;
        word-break: break-all;
    }
    
    .action-links {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    
    .action-links a {
        color: var(--primary);
        text-decoration: none;
        font-size: 0.9rem;
    }
    
    .features-list {
        list-style: none;
        padding-left: 0;
    }
    
    .features-list li {
        padding: 0.5rem 0;
        border-bottom: 1px solid var(--border);
    }
    
    .features-list li:before {
        content: '✅ ';
        margin-right: 0.5rem;
    }
    
    .code-block {
        background: var(--dark);
        color: #00ff00;
        padding: 1.5rem;
        border-radius: var(--radius);
        overflow-x: auto;
    }
    
    .code-block pre {
        margin: 0;
        font-family: 'Courier New', monospace;
    }
    
    .details-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
    }
    
    .detail-item {
        background: var(--light-gray);
        padding: 1rem;
        border-radius: var(--radius);
    }
    
    .detail-item label {
        font-weight: bold;
        display: block;
        margin-bottom: 0.5rem;
        color: var(--gray);
    }
    
    .detail-item span {
        color: var(--dark);
    }
    
    .footer {
        background: var(--dark);
        color: white;
        text-align: center;
        padding: 2rem 0;
    }
    
    .footer-links {
        margin-top: 1rem;
        display: flex;
        justify-content: center;
        gap: 2rem;
    }
    
    .footer-links a {
        color: white;
        text-decoration: none;
        opacity: 0.8;
        transition: opacity 0.2s;
    }
    
    .footer-links a:hover {
        opacity: 1;
    }
    
    .error-page {
        text-align: center;
        padding: 4rem 0;
    }
    
    .error-page h1 {
        font-size: 3rem;
        margin-bottom: 1rem;
        color: var(--gray);
    }
    
    .error-page p {
        font-size: 1.2rem;
        color: var(--gray);
        margin-bottom: 2rem;
    }
    
    .btn {
        background: var(--primary);
        color: white;
        padding: 0.75rem 1.5rem;
        border-radius: var(--radius);
        text-decoration: none;
        display: inline-block;
        font-weight: bold;
        transition: background 0.2s;
    }
    
    .btn:hover {
        background: var(--secondary);
    }
    
    .search-header {
        text-align: center;
        padding: 3rem 0 2rem;
    }
    
    .search-header h1 {
        margin-bottom: 0.5rem;
    }
    
    .search-filters {
        margin-bottom: 2rem;
        text-align: center;
    }
    
    .search-filters select {
        padding: 0.5rem 1rem;
        border: 1px solid var(--border);
        border-radius: var(--radius);
        background: white;
        font-size: 1rem;
    }
    
    .no-results {
        text-align: center;
        padding: 3rem 0;
        color: var(--gray);
    }
    
    @media (max-width: 768px) {
        .plugin-header-section {
            grid-template-columns: 1fr;
            gap: 2rem;
        }
        
        .hero h1 {
            font-size: 2rem;
        }
        
        .hero-stats {
            gap: 2rem;
        }
        
        .nav nav {
            gap: 1rem;
        }
    }
</style>`;
}

// Main request handler
function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  
  const pathname = url.pathname;
  
  // API routes
  if (pathname.startsWith('/api/')) {
    handleAPI(pathname, url.searchParams, res);
    return;
  }
  
  // Static routes
  let html;
  
  if (pathname === '/') {
    html = generateHomePage();
  } else if (pathname.startsWith('/plugin/')) {
    const pluginId = pathname.split('/')[2];
    html = generatePluginPage(pluginId);
  } else if (pathname === '/search' || pathname === '/browse') {
    const query = url.searchParams.get('q') || '';
    const category = url.searchParams.get('category') || 'all';
    html = generateSearchPage(query, category);
  } else if (pathname.startsWith('/category/')) {
    const category = pathname.split('/')[2];
    html = generateSearchPage('', category);
  } else {
    html = generate404Page();
    res.writeHead(404);
  }
  
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (!res.headersSent) {
    res.writeHead(200);
  }
  res.end(html);
}

function handleAPI(pathname, params, res) {
  res.setHeader('Content-Type', 'application/json');
  
  if (pathname === '/api/plugins') {
    const query = params.get('q') || '';
    const category = params.get('category') || null;
    const verified = params.get('verified') ? params.get('verified') === 'true' : null;
    
    const results = searchPlugins(query, category, verified);
    
    res.writeHead(200);
    res.end(JSON.stringify({
      success: true,
      plugins: results,
      total: results.length,
      categories: PLUGIN_CATEGORIES
    }));
  } else if (pathname.startsWith('/api/plugin/')) {
    const pluginId = pathname.split('/')[3];
    const plugin = FEATURED_PLUGINS.find(p => p.id === pluginId);
    
    if (plugin) {
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, plugin }));
    } else {
      res.writeHead(404);
      res.end(JSON.stringify({ success: false, error: 'Plugin not found' }));
    }
  } else if (pathname === '/api/categories') {
    res.writeHead(200);
    res.end(JSON.stringify({
      success: true,
      categories: PLUGIN_CATEGORIES
    }));
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ success: false, error: 'API endpoint not found' }));
  }
}

module.exports = { handleRequest };

// If run directly
if (require.main === module) {
  const PORT = process.env.PLUGINS_PORT || 3002;
  
  const server = http.createServer(handleRequest);
  
  server.listen(PORT, () => {
    console.log(`🔌 SpawnKit Plugins server running on http://localhost:${PORT}`);
    console.log(`   API: http://localhost:${PORT}/api/plugins`);
    console.log(`   Docs: http://localhost:${PORT}/docs`);
  });
}