'use strict';
/**
 * ModelConfig — Manages AI model configuration for SpawnKit.
 * 
 * Handles loading, saving, validating, and encrypting model API keys.
 * Stores config in WORKSPACE/.spawnkit-models.json.
 * Supports providers: OpenAI, Anthropic, Google, Ollama (local).
 * Implements fallback chain: primary → secondary → tertiary model.
 * 
 * @module model-config
 * @version 1.0.0
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Encryption constants
const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

/**
 * Derive encryption key from machine-specific seed.
 * Uses hostname + username as seed for deterministic key per machine.
 * @returns {Buffer} 32-byte encryption key
 */
function deriveKey() {
  const seed = (process.env.SPAWNKIT_ENCRYPTION_KEY ||
    require('os').hostname() + ':' + require('os').userInfo().username + ':spawnkit-v2');
  return crypto.createHash('sha256').update(seed).digest();
}

/**
 * Encrypt a plaintext string.
 * @param {string} plaintext - The text to encrypt
 * @returns {string} Encrypted string in format: iv:tag:ciphertext (all hex)
 */
function encrypt(plaintext) {
  if (!plaintext) return '';
  const key = deriveKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + tag.toString('hex') + ':' + encrypted;
}

/**
 * Decrypt an encrypted string.
 * @param {string} encryptedStr - String in format: iv:tag:ciphertext (all hex)
 * @returns {string} Decrypted plaintext
 */
function decrypt(encryptedStr) {
  if (!encryptedStr || !encryptedStr.includes(':')) return '';
  try {
    const parts = encryptedStr.split(':');
    if (parts.length !== 3) return '';
    const key = deriveKey();
    const iv = Buffer.from(parts[0], 'hex');
    const tag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (e) {
    console.error('[ModelConfig] Decryption failed:', e.message);
    return '';
  }
}

/**
 * Mask an API key for safe display.
 * Shows first 7 and last 4 characters, masks the rest.
 * @param {string} key - The API key to mask
 * @returns {string} Masked key like "sk-ant-...xYz9"
 */
function maskKey(key) {
  if (!key || key.length < 12) return '••••••••';
  return key.slice(0, 7) + '•••' + key.slice(-4);
}

/** @type {Object} Provider definitions with validation endpoints */
const PROVIDERS = {
  openai: {
    name: 'OpenAI',
    icon: '🟢',
    validateUrl: 'https://api.openai.com/v1/models',
    authHeader: (key) => ({ 'Authorization': 'Bearer ' + key }),
    keyPattern: /^sk-/,
    keyPlaceholder: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  anthropic: {
    name: 'Anthropic',
    icon: '🟣',
    validateUrl: 'https://api.anthropic.com/v1/models',
    authHeader: (key) => ({
      'x-api-key': key,
      'anthropic-version': '2023-06-01'
    }),
    keyPattern: /^sk-ant-/,
    keyPlaceholder: 'sk-ant-...',
    keyUrl: 'https://console.anthropic.com/settings/keys',
  },
  google: {
    name: 'Google AI',
    icon: '🔵',
    validateUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    authHeader: (key) => ({}),
    authParam: (key) => '?key=' + key,
    keyPattern: /^AI/,
    keyPlaceholder: 'AIza...',
    keyUrl: 'https://aistudio.google.com/app/apikey',
  },
  ollama: {
    name: 'Ollama (Local)',
    icon: '🦙',
    validateUrl: 'http://localhost:11434/v1/models',
    authHeader: () => ({}),
    keyPattern: null,
    keyPlaceholder: '',
    keyUrl: '',
    local: true,
  }
};

/**
 * ModelConfig class — load, save, validate, encrypt/decrypt model configuration.
 */
class ModelConfig {
  /**
   * @param {string} workspace - Path to the workspace directory
   */
  constructor(workspace) {
    this.workspace = workspace;
    this.configPath = path.join(workspace, '.spawnkit-models.json');
    this._config = null;
    console.log('[ModelConfig] Initialized for workspace:', workspace);
  }

  /**
   * Load model configuration from disk.
   * Creates default config if file doesn't exist.
   * @returns {Object} The model configuration
   */
  load() {
    try {
      if (fs.existsSync(this.configPath)) {
        this._config = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
        console.log('[ModelConfig] Loaded config with', Object.keys(this._config.providers || {}).length, 'providers');
      } else {
        this._config = this._defaultConfig();
        console.log('[ModelConfig] No config found, using defaults');
      }
    } catch (e) {
      console.error('[ModelConfig] Failed to load config:', e.message);
      this._config = this._defaultConfig();
    }
    return this._config;
  }

  /**
   * Save model configuration to disk.
   * @param {Object} config - The configuration to save
   */
  save(config) {
    this._config = config || this._config;
    this._config.updatedAt = new Date().toISOString();
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this._config, null, 2));
      console.log('[ModelConfig] Saved config to', this.configPath);
    } catch (e) {
      console.error('[ModelConfig] Failed to save config:', e.message);
      throw e;
    }
  }

  /**
   * Get config with API keys masked for safe frontend display.
   * @returns {Object} Config with masked keys
   */
  getMasked() {
    const config = this.load();
    const masked = JSON.parse(JSON.stringify(config));
    for (const [id, provider] of Object.entries(masked.providers || {})) {
      if (provider.encryptedKey) {
        const realKey = decrypt(provider.encryptedKey);
        provider.keyMasked = maskKey(realKey);
        provider.hasKey = !!realKey;
        delete provider.encryptedKey;
      }
    }
    return masked;
  }

  /**
   * Set a provider's API key (encrypts before storing).
   * @param {string} providerId - Provider identifier
   * @param {string} apiKey - The raw API key
   * @param {string} [modelId] - Optional default model for this provider
   */
  setProviderKey(providerId, apiKey, modelId) {
    const config = this.load();
    if (!config.providers) config.providers = {};
    if (!config.providers[providerId]) {
      config.providers[providerId] = { enabled: true };
    }
    config.providers[providerId].encryptedKey = encrypt(apiKey);
    config.providers[providerId].enabled = true;
    config.providers[providerId].configuredAt = new Date().toISOString();
    if (modelId) {
      config.providers[providerId].defaultModel = modelId;
    }
    this.save(config);
    console.log('[ModelConfig] Set key for provider:', providerId, '(masked:', maskKey(apiKey) + ')');
  }

  /**
   * Get a provider's decrypted API key.
   * @param {string} providerId - Provider identifier
   * @returns {string} The raw API key, or empty string
   */
  getProviderKey(providerId) {
    const config = this.load();
    const provider = (config.providers || {})[providerId];
    if (!provider || !provider.encryptedKey) return '';
    return decrypt(provider.encryptedKey);
  }

  /**
   * Set the fallback chain order.
   * @param {string[]} chain - Array of provider IDs in priority order
   */
  setFallbackChain(chain) {
    const config = this.load();
    config.fallbackChain = chain;
    this.save(config);
    console.log('[ModelConfig] Fallback chain set:', chain.join(' → '));
  }

  /**
   * Get the active model based on fallback chain.
   * Returns the first provider in the chain that has a valid key configured.
   * @returns {{ providerId: string, modelId: string, apiKey: string } | null}
   */
  getActiveModel() {
    const config = this.load();
    const chain = config.fallbackChain || ['anthropic', 'openai', 'google', 'ollama'];
    for (const providerId of chain) {
      const provider = (config.providers || {})[providerId];
      if (!provider || !provider.enabled) continue;
      if (providerId === 'ollama') {
        return { providerId, modelId: provider.defaultModel || 'llama3.3', apiKey: '' };
      }
      const key = this.getProviderKey(providerId);
      if (key) {
        return { providerId, modelId: provider.defaultModel || '', apiKey: key };
      }
    }
    return null;
  }

  /**
   * Check if models are configured (at least one provider has a key or is Ollama enabled).
   * @returns {boolean}
   */
  isConfigured() {
    const config = this.load();
    for (const [id, provider] of Object.entries(config.providers || {})) {
      if (!provider.enabled) continue;
      if (id === 'ollama') return true;
      if (provider.encryptedKey && decrypt(provider.encryptedKey)) return true;
    }
    return false;
  }

  /**
   * Validate an API key against the provider's endpoint.
   * @param {string} providerId - Provider identifier
   * @param {string} apiKey - The raw API key to validate
   * @returns {Promise<{ valid: boolean, models?: Array, error?: string }>}
   */
  async validateKey(providerId, apiKey) {
    const providerDef = PROVIDERS[providerId];
    if (!providerDef) {
      return { valid: false, error: 'Unknown provider: ' + providerId };
    }

    if (providerId === 'ollama') {
      return this._validateOllama();
    }

    if (providerDef.keyPattern && !providerDef.keyPattern.test(apiKey)) {
      return { valid: false, error: 'Key format invalid. Expected: ' + providerDef.keyPlaceholder };
    }

    try {
      let url = providerDef.validateUrl;
      if (providerDef.authParam) {
        url += providerDef.authParam(apiKey);
      }
      const headers = providerDef.authHeader(apiKey);
      const proto = url.startsWith('https') ? require('https') : require('http');

      const result = await new Promise((resolve) => {
        const req = proto.get(url, { headers, timeout: 8000 }, (resp) => {
          let data = '';
          resp.on('data', (c) => { data += c; });
          resp.on('end', () => {
            if (resp.statusCode >= 200 && resp.statusCode < 300) {
              try {
                const parsed = JSON.parse(data);
                const models = parsed.data || parsed.models || [];
                resolve({
                  valid: true,
                  models: models.slice(0, 10).map((m) => ({ id: m.id || m.name, name: m.id || m.name }))
                });
              } catch (e) {
                resolve({ valid: true, models: [] });
              }
            } else if (resp.statusCode === 401 || resp.statusCode === 403) {
              resolve({ valid: false, error: 'Invalid API key (HTTP ' + resp.statusCode + ')' });
            } else {
              resolve({ valid: false, error: 'Provider returned HTTP ' + resp.statusCode });
            }
          });
        });
        req.on('error', (e) => resolve({ valid: false, error: 'Connection failed: ' + e.message }));
        req.on('timeout', () => { req.destroy(); resolve({ valid: false, error: 'Connection timeout (8s)' }); });
      });

      console.log('[ModelConfig] Validated', providerId, ':', result.valid ? '✅' : '❌', result.error || '');
      return result;
    } catch (e) {
      console.error('[ModelConfig] Validation error for', providerId, ':', e.message);
      return { valid: false, error: e.message };
    }
  }

  /**
   * Validate Ollama is running locally.
   * @private
   */
  async _validateOllama() {
    try {
      const http = require('http');
      const result = await new Promise((resolve) => {
        const req = http.get('http://localhost:11434/v1/models', { timeout: 3000 }, (resp) => {
          let data = '';
          resp.on('data', (c) => { data += c; });
          resp.on('end', () => {
            if (resp.statusCode === 200) {
              try {
                const parsed = JSON.parse(data);
                const models = (parsed.data || parsed.models || []).map((m) => ({
                  id: m.id || m.name || m.model,
                  name: m.id || m.name || m.model
                }));
                resolve({ valid: true, models });
              } catch (e) {
                resolve({ valid: true, models: [] });
              }
            } else {
              resolve({ valid: false, error: 'Ollama returned HTTP ' + resp.statusCode });
            }
          });
        });
        req.on('error', () => resolve({ valid: false, error: 'Ollama not running on localhost:11434' }));
        req.on('timeout', () => { req.destroy(); resolve({ valid: false, error: 'Ollama connection timeout' }); });
      });
      return result;
    } catch (e) {
      return { valid: false, error: 'Ollama check failed: ' + e.message };
    }
  }

  /**
   * Generate default configuration.
   * @returns {Object}
   * @private
   */
  _defaultConfig() {
    return {
      version: 1,
      fallbackChain: ['anthropic', 'openai', 'google', 'ollama'],
      providers: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
}

module.exports = { ModelConfig, PROVIDERS, maskKey, encrypt, decrypt };
