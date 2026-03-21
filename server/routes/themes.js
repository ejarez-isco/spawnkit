/**
 * Theme Discovery API
 * 
 * GET /api/themes - List all installed themes (auto-discovered from office-[name]/theme.json)
 * GET /api/themes/:themeId - Get specific theme manifest
 */
'use strict';
const fs = require('fs');
const path = require('path');

const STATIC_DIR = path.join(__dirname, '..');

// Discover all themes by scanning for office-[name]/theme.json
// Results are cached for 30 seconds to avoid repeated filesystem scans.
let _themeCache = null;
let _themeCacheTime = 0;
const CACHE_TTL = 30000; // 30 seconds

function discoverThemes() {
    const now = Date.now();
    if (_themeCache && (now - _themeCacheTime) < CACHE_TTL) {
        return _themeCache;
    }

    const themes = [];

    try {
        const entries = fs.readdirSync(STATIC_DIR, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isDirectory()) continue;
            if (!entry.name.startsWith('office-')) continue;
            if (entry.name === 'office-medieval-v2') continue; // Skip development themes

            const manifestPath = path.join(STATIC_DIR, entry.name, 'theme.json');
            try {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

                // Validate required fields
                if (!manifest.id || !manifest.name || !manifest.entryPoint) {
                    console.warn(`[themes] Invalid manifest in ${entry.name}: missing required fields`);
                    continue;
                }

                themes.push({
                    id: manifest.id,
                    name: manifest.name,
                    version: manifest.version || '0.0.0',
                    description: manifest.description || '',
                    icon: manifest.icon || '🎨',
                    engine: manifest.engine || 'unknown',
                    features: manifest.features || [],
                    entryPoint: manifest.entryPoint,
                    sdkVersion: manifest.sdkVersion || '1.0',
                    author: manifest.author || 'Unknown',
                    path: '/' + entry.name + '/',
                    status: manifest.status || 'production'
                });
            } catch (e) {
                // No theme.json or invalid JSON — skip silently
            }
        }
    } catch (e) {
        console.error('[themes] Failed to scan themes directory:', e.message);
    }

    // Sort: production first, then by name
    themes.sort(function(a, b) {
        if (a.status === 'production' && b.status !== 'production') return -1;
        if (a.status !== 'production' && b.status === 'production') return 1;
        return a.name.localeCompare(b.name);
    });

    _themeCache = themes;
    _themeCacheTime = now;
    return themes;
}

module.exports = async function themesRoutes(req, res) {
    // GET /api/themes — List all themes
    if (req.url === '/api/themes' && req.method === 'GET') {
        const themes = discoverThemes();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ themes: themes, count: themes.length }));
        return;
    }

    // GET /api/themes/:id — Get specific theme
    var match = req.url.match(/^\/api\/themes\/([a-zA-Z0-9_-]+)$/);
    if (match && req.method === 'GET') {
        var themeId = match[1];
        var themes = discoverThemes();
        var theme = themes.find(function(t) { return t.id === themeId || t.id === 'office-' + themeId; });
        if (theme) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(theme));
        } else {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Theme not found', id: themeId }));
        }
        return;
    }

    return false;
};

// Export for other modules that need theme discovery
module.exports.discoverThemes = discoverThemes;
