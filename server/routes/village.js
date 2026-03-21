/**
 * U4 Phase 2: Village Persistence API
 * 
 * GET  /api/oc/village       — Load village data for current user
 * POST /api/oc/village       — Save village data for current user
 * 
 * Data stored as JSON files in server/data/villages/<userId>.json
 * Falls back gracefully — if no saved data, returns empty object
 */

const fs = require('fs');
const path = require('path');

const VILLAGE_DIR = path.join(__dirname, '..', 'data', 'villages');

// Ensure directory exists
if (!fs.existsSync(VILLAGE_DIR)) {
    fs.mkdirSync(VILLAGE_DIR, { recursive: true });
}

function getUserId(req) {
    // Extract user ID from auth token or session
    // For now, use a hash of the auth header or default to 'default'
    const auth = req.headers.authorization || '';
    if (auth) {
        // Simple hash of token for file naming
        let hash = 0;
        for (let i = 0; i < auth.length; i++) {
            hash = ((hash << 5) - hash) + auth.charCodeAt(i);
            hash = hash & hash; // Convert to 32bit integer
        }
        return 'user_' + Math.abs(hash).toString(36);
    }
    return 'default';
}

module.exports = async function villageRoutes(req, res) {
    const userId = getUserId(req);
    const filePath = path.join(VILLAGE_DIR, userId + '.json');

    if (req.method === 'GET' && req.url === '/api/oc/village') {
        try {
            if (fs.existsSync(filePath)) {
                const data = fs.readFileSync(filePath, 'utf8');
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(data);
            } else {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ objects: [], buildings: {}, version: 1 }));
            }
            return true;
        } catch (e) {
            console.error('[Village] Load error:', e.message);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Failed to load village data' }));
            return true;
        }
    }

    if (req.method === 'POST' && req.url === '/api/oc/village') {
        try {
            let body = '';
            for await (const chunk of req) { body += chunk; }
            const data = JSON.parse(body);

            // Validate structure
            if (!data || typeof data !== 'object') {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid village data' }));
                return true;
            }

            // Add metadata
            data.updatedAt = new Date().toISOString();
            data.userId = userId;

            fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true, saved: filePath.replace(/.*\//, '') }));
            return true;
        } catch (e) {
            console.error('[Village] Save error:', e.message);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Failed to save village data' }));
            return true;
        }
    }

    return false;
};
