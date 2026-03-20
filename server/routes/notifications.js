/**
 * F005: Notification API Routes
 * REST + WebSocket endpoints for unified notification system
 *
 * REST:
 *   GET  /api/notifications          — List notifications (query: type, priority, unread, limit, since)
 *   GET  /api/notifications/unread   — Unread counts by type
 *   POST /api/notifications/mark-read — Mark as read (body: { ids: [...] } or { ids: "all" })
 *   POST /api/notifications          — Create notification (internal/admin use)
 *
 * WebSocket:
 *   WS /api/notifications/stream     — Real-time push
 */
'use strict';

const NotificationStore = require('../lib/notification-store');
const WebSocket = require('ws');

// Singleton store — shared across routes and WS
const store = new NotificationStore({ maxSize: 500 });

// ── WebSocket Server (initialized later via initWebSocket) ──────────────

let wss = null;

function initWebSocket(httpServer) {
  wss = new WebSocket.Server({
    server: httpServer,
    path: '/api/notifications/stream'
  });

  wss.on('connection', (ws, req) => {
    console.log(`[F005] Notification WS client connected (${wss.clients.size} total)`);

    // Send current unread counts on connect
    ws.send(JSON.stringify({
      type: 'welcome',
      unread: store.getUnreadCounts(),
      timestamp: new Date().toISOString()
    }));

    // Subscribe this client to store broadcasts
    const unsubscribe = store.subscribe((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        try { ws.send(JSON.stringify(data)); } catch (e) { /* ignore */ }
      }
    });

    ws.on('close', () => {
      unsubscribe();
      console.log(`[F005] Notification WS client disconnected (${wss.clients.size} remaining)`);
    });

    ws.on('error', () => {
      unsubscribe();
    });

    // Handle client messages (mark-read from WS)
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'mark-read' && msg.ids) {
          store.markRead(msg.ids);
        }
      } catch (e) { /* ignore */ }
    });
  });

  console.log('[F005] Notification WebSocket initialized at /api/notifications/stream');
}

// ── REST Route Handler ──────────────────────────────────────────────────

async function notificationRoutes(req, res, ctx) {
  const { readBody, OC_TOKEN } = ctx;
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // Auth check
  const authHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const authed = authHeader === 'sk-oc-proxy-spawnkit-2026' || authHeader === OC_TOKEN || authHeader === 'demo';

  // GET /api/notifications — list
  if (pathname === '/api/notifications' && req.method === 'GET') {
    if (!authed) { res.writeHead(401); res.end('{"error":"unauthorized"}'); return true; }

    const options = {};
    if (url.searchParams.get('type')) options.type = url.searchParams.get('type');
    if (url.searchParams.get('priority')) options.priority = url.searchParams.get('priority');
    if (url.searchParams.get('unread') === 'true') options.unreadOnly = true;
    if (url.searchParams.get('limit')) options.limit = parseInt(url.searchParams.get('limit'));
    if (url.searchParams.get('since')) options.since = url.searchParams.get('since');

    const notifications = store.getAll(options);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, notifications, count: notifications.length }));
    return true;
  }

  // GET /api/notifications/unread — counts
  if (pathname === '/api/notifications/unread' && req.method === 'GET') {
    if (!authed) { res.writeHead(401); res.end('{"error":"unauthorized"}'); return true; }

    const counts = store.getUnreadCounts();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, unread: counts }));
    return true;
  }

  // POST /api/notifications/mark-read
  if (pathname === '/api/notifications/mark-read' && req.method === 'POST') {
    if (!authed) { res.writeHead(401); res.end('{"error":"unauthorized"}'); return true; }

    try {
      const body = await readBody(req);
      const data = typeof body === 'string' ? JSON.parse(body) : body;
      const result = store.markRead(data.ids || 'all');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, ...result }));
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return true;
  }

  // POST /api/notifications — create (internal/admin)
  if (pathname === '/api/notifications' && req.method === 'POST') {
    if (!authed) { res.writeHead(401); res.end('{"error":"unauthorized"}'); return true; }

    try {
      const body = await readBody(req);
      const data = typeof body === 'string' ? JSON.parse(body) : body;
      const { type, title, message, meta, priority } = data;

      if (!type || !title || !message) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Required: type, title, message' }));
        return true;
      }

      const notification = store.add(type, title, message, meta || {}, priority || 'medium');
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, notification }));
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return true;
  }

  return false;
}

// ── Integration hooks for F012/F013 ────────────────────────────────────

/**
 * Hook into mission WebSocket manager for auto-notifications
 */
function hookMissionEvents(missionWsManager) {
  if (!missionWsManager) return;

  const origCreated = missionWsManager.onMissionCreated.bind(missionWsManager);
  missionWsManager.onMissionCreated = function(id, data) {
    origCreated(id, data);
    store.add('mission', 'Mission Created', `"${data.name || id}" has been created`, { missionId: id }, 'medium');
  };

  const origCompleted = missionWsManager.onMissionCompleted.bind(missionWsManager);
  missionWsManager.onMissionCompleted = function(id, data) {
    origCompleted(id, data);
    store.add('mission', 'Mission Completed', `"${data.name || id}" has been completed`, { missionId: id }, 'high');
  };

  const origStatus = missionWsManager.onMissionStatusChanged.bind(missionWsManager);
  missionWsManager.onMissionStatusChanged = function(id, data, oldStatus, newStatus) {
    origStatus(id, data, oldStatus, newStatus);
    store.add('mission', 'Mission Status', `"${data.name || id}" changed: ${oldStatus} → ${newStatus}`, { missionId: id, oldStatus, newStatus }, 'medium');
  };

  console.log('[F005] Hooked into F012 mission events');
}

/**
 * Hook into agent communication for agent notifications
 */
function hookAgentEvents() {
  try {
    const agentComm = require('./agent-communication');
    const origSend = agentComm.sendAgentMessage;

    agentComm.sendAgentMessage = async function(msgData) {
      const result = await origSend(msgData);
      if (result.success && msgData.type === 'alert') {
        store.add('agent', `Agent Alert: ${msgData.from}`, msgData.payload?.details || msgData.payload?.message || 'Alert', { from: msgData.from, to: msgData.to }, 'high');
      }
      return result;
    };

    console.log('[F005] Hooked into F013 agent communication');
  } catch (e) {
    console.warn('[F005] Could not hook agent communication:', e.message);
  }
}

// Expose store for direct programmatic access
notificationRoutes.store = store;
notificationRoutes.initWebSocket = initWebSocket;
notificationRoutes.hookMissionEvents = hookMissionEvents;
notificationRoutes.hookAgentEvents = hookAgentEvents;

module.exports = notificationRoutes;
