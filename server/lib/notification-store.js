/**
 * F005: Notification Store — In-memory notification aggregator
 * Collects events from F012 (missions), F013 (agent comms), and system health
 */
'use strict';

class NotificationStore {
  constructor(options = {}) {
    this.notifications = [];
    this.maxSize = options.maxSize || 500;
    this.counter = 0;
    this.listeners = new Set(); // WebSocket broadcast callbacks

    // Auto-prune every 10 minutes
    this.pruneInterval = setInterval(() => this.prune(), 10 * 60 * 1000);
  }

  /**
   * Add a notification
   * @param {string} type - mission|agent|system|error
   * @param {string} title - Short title
   * @param {string} message - Description
   * @param {object} meta - Extra data (missionId, agentId, etc.)
   * @param {string} priority - low|medium|high|critical
   */
  add(type, title, message, meta = {}, priority = 'medium') {
    const notification = {
      id: `notif_${++this.counter}_${Date.now()}`,
      type,
      title,
      message,
      meta,
      priority,
      read: false,
      timestamp: new Date().toISOString()
    };

    this.notifications.push(notification);

    // Enforce max size
    if (this.notifications.length > this.maxSize) {
      this.notifications = this.notifications.slice(-this.maxSize);
    }

    // Broadcast to WebSocket listeners
    this.broadcast({
      type: 'notification',
      notification
    });

    return notification;
  }

  /**
   * Get notifications with optional filters
   */
  getAll(options = {}) {
    let results = [...this.notifications];

    if (options.type) {
      results = results.filter(n => n.type === options.type);
    }
    if (options.priority) {
      results = results.filter(n => n.priority === options.priority);
    }
    if (options.unreadOnly) {
      results = results.filter(n => !n.read);
    }
    if (options.since) {
      const sinceDate = new Date(options.since);
      results = results.filter(n => new Date(n.timestamp) > sinceDate);
    }

    // Most recent first
    results.reverse();

    if (options.limit) {
      results = results.slice(0, options.limit);
    }

    return results;
  }

  /**
   * Get unread count by type
   */
  getUnreadCounts() {
    const counts = { total: 0, mission: 0, agent: 0, system: 0, error: 0 };
    for (const n of this.notifications) {
      if (!n.read) {
        counts.total++;
        if (counts[n.type] !== undefined) counts[n.type]++;
      }
    }
    return counts;
  }

  /**
   * Mark notifications as read
   * @param {string|string[]} ids - Notification IDs or 'all'
   */
  markRead(ids) {
    if (ids === 'all') {
      for (const n of this.notifications) n.read = true;
      this.broadcast({ type: 'read', ids: 'all' });
      return { marked: this.notifications.length };
    }

    const idSet = new Set(Array.isArray(ids) ? ids : [ids]);
    let marked = 0;
    for (const n of this.notifications) {
      if (idSet.has(n.id) && !n.read) {
        n.read = true;
        marked++;
      }
    }
    this.broadcast({ type: 'read', ids });
    return { marked };
  }

  /**
   * Register a broadcast listener (WebSocket send callback)
   */
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Broadcast to all listeners
   */
  broadcast(data) {
    const payload = { ...data, timestamp: new Date().toISOString() };
    for (const cb of this.listeners) {
      try { cb(payload); } catch (e) { /* ignore dead listeners */ }
    }
  }

  /**
   * Prune old read notifications (keep last 24h of read, all unread)
   */
  prune() {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    this.notifications = this.notifications.filter(n =>
      !n.read || new Date(n.timestamp).getTime() > cutoff
    );
  }

  /**
   * Cleanup
   */
  shutdown() {
    clearInterval(this.pruneInterval);
    this.listeners.clear();
    this.notifications = [];
  }
}

module.exports = NotificationStore;
