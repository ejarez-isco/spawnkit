/**
 * Shared Memory Manager - SpawnKit F009
 * Atomic file operations for cross-agent collaboration
 */
'use strict';

const fs = require('fs');
const path = require('path');

class MemoryManager {
  constructor(dataDir) {
    this.dataDir = dataDir || path.join(__dirname, '..', 'shared-memory');
    this.locks = new Map(); // In-memory file locks
    this.ensureDirectories();
  }

  ensureDirectories() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  getPoolPath(pool) {
    return path.join(this.dataDir, `${pool}.json`);
  }

  // ── Atomic Operations ─────────────────────────────────────────────────

  async readPool(pool) {
    const filePath = this.getPoolPath(pool);
    
    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`Memory pool '${pool}' does not exist`);
      }
      
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error(`[MemoryManager] Error reading pool '${pool}':`, error.message);
      throw error;
    }
  }

  async writePool(pool, data) {
    const filePath = this.getPoolPath(pool);
    
    // Simple file locking (in-process only)
    const lockKey = filePath;
    while (this.locks.has(lockKey)) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    
    this.locks.set(lockKey, true);
    
    try {
      // Add metadata
      const poolData = {
        ...data,
        version: (data.version || 0) + 1,
        lastUpdate: new Date().toISOString()
      };
      
      // Atomic write via temp file
      const tempPath = filePath + '.tmp';
      fs.writeFileSync(tempPath, JSON.stringify(poolData, null, 2), 'utf8');
      fs.renameSync(tempPath, filePath);
      
      return poolData;
    } catch (error) {
      console.error(`[MemoryManager] Error writing pool '${pool}':`, error.message);
      throw error;
    } finally {
      this.locks.delete(lockKey);
    }
  }

  async mergePool(pool, updates) {
    const current = await this.readPool(pool);
    const merged = this.deepMerge(current, updates);
    return await this.writePool(pool, merged);
  }

  // ── Utility Functions ─────────────────────────────────────────────────

  deepMerge(target, source) {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }

  async listPools() {
    try {
      const files = fs.readdirSync(this.dataDir);
      return files
        .filter(file => file.endsWith('.json'))
        .map(file => file.replace('.json', ''));
    } catch (error) {
      console.error('[MemoryManager] Error listing pools:', error.message);
      return [];
    }
  }

  async getPoolStats(pool) {
    try {
      const filePath = this.getPoolPath(pool);
      if (!fs.existsSync(filePath)) {
        return null;
      }
      
      const stats = fs.statSync(filePath);
      const data = await this.readPool(pool);
      
      return {
        pool,
        exists: true,
        size: stats.size,
        modified: stats.mtime.toISOString(),
        version: data.version || 1,
        lastUpdate: data.lastUpdate || stats.mtime.toISOString()
      };
    } catch (error) {
      return {
        pool,
        exists: false,
        error: error.message
      };
    }
  }
}

module.exports = MemoryManager;
