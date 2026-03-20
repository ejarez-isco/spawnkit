/**
 * F002 Live Agent Logs & Streaming UI
 * Handles WebSocket connection and log display
 */

class LogStreamUI {
  constructor() {
    this.ws = null;
    this.logs = [];
    this.currentAgent = null;
    this.reconnectAttempts = 0;
    this.maxReconnects = 5;
    
    // Inject styles
    this.injectStyles();
    
    // Create UI
    this.createUI();
    
    // Auto-connect after brief delay
    setTimeout(() => this.connect(), 1000);
  }
  
  injectStyles() {
    const style = document.createElement('style');
    style.innerHTML = `
      .log-stream-panel {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 400px;
        height: 300px;
        background: var(--bg-primary, #1C1C1E);
        border: 1px solid var(--border-medium, #3A3A3C);
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        z-index: 9999;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        font-family: 'Inter', sans-serif;
        overflow: hidden;
        transition: transform 0.3s ease, opacity 0.3s ease;
      }
      
      .log-stream-panel.minimized {
        transform: translateY(calc(100% - 40px));
      }
      
      .log-stream-header {
        height: 40px;
        padding: 0 16px;
        background: var(--bg-secondary, #2C2C2E);
        border-bottom: 1px solid var(--border-medium, #3A3A3C);
        display: flex;
        align-items: center;
        justify-content: space-between;
        cursor: pointer;
      }
      
      .log-stream-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--text-primary, #FFFFFF);
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .log-stream-status {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #FF453A; /* Red disconnected */
      }
      
      .log-stream-status.connected {
        background: #30D158; /* Green connected */
        box-shadow: 0 0 8px #30D158;
      }
      
      .log-stream-controls {
        display: flex;
        gap: 8px;
      }
      
      .log-stream-btn {
        background: none;
        border: none;
        color: var(--text-secondary, #8E8E93);
        cursor: pointer;
        font-size: 16px;
        padding: 4px;
        border-radius: 4px;
      }
      
      .log-stream-btn:hover {
        background: var(--bg-tertiary, #3A3A3C);
        color: var(--text-primary, #FFFFFF);
      }
      
      .log-stream-body {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
        background: #000000;
        font-family: monospace;
        font-size: 11px;
      }
      
      .log-entry {
        margin-bottom: 6px;
        line-height: 1.4;
        word-wrap: break-word;
        border-bottom: 1px solid rgba(255,255,255,0.05);
        padding-bottom: 4px;
      }
      
      .log-time { color: #8E8E93; margin-right: 8px; }
      .log-agent { color: #0A84FF; font-weight: bold; margin-right: 8px; }
      
      .log-level-info { color: #FFFFFF; }
      .log-level-debug { color: #8E8E93; }
      .log-level-warn { color: #FF9F0A; }
      .log-level-error { color: #FF453A; font-weight: bold; }
      
      .log-stream-input-area {
        height: 40px;
        padding: 8px;
        background: var(--bg-secondary, #2C2C2E);
        border-top: 1px solid var(--border-medium, #3A3A3C);
        display: flex;
        gap: 8px;
      }
      
      .log-stream-select {
        background: var(--bg-primary, #1C1C1E);
        border: 1px solid var(--border-medium, #3A3A3C);
        color: var(--text-primary, #FFFFFF);
        border-radius: 4px;
        padding: 4px 8px;
        font-size: 12px;
        flex: 1;
      }
    `;
    document.head.appendChild(style);
  }
  
  createUI() {
    this.panel = document.createElement('div');
    this.panel.className = 'log-stream-panel minimized';
    
    this.panel.innerHTML = `
      <div class="log-stream-header" id="lsHeader">
        <div class="log-stream-title">
          <div class="log-stream-status" id="lsStatus"></div>
          Live Agent Logs
        </div>
        <div class="log-stream-controls">
          <button class="log-stream-btn" id="lsClear" title="Clear logs">🗑️</button>
          <button class="log-stream-btn" id="lsToggle">▲</button>
        </div>
      </div>
      <div class="log-stream-body" id="lsBody">
        <div class="log-entry"><span class="log-time">System</span><span class="log-level-info">Waiting for connection...</span></div>
      </div>
      <div class="log-stream-input-area">
        <select class="log-stream-select" id="lsAgentSelect">
          <option value="">All Agents</option>
          <option value="chief-of-staff">Chief of Staff</option>
          <option value="qa-agent">QA Agent</option>
          <option value="cfo-agent">CFO Agent</option>
        </select>
        <button class="log-stream-btn" id="lsSimulate" style="background: var(--exec-blue); color: white; padding: 4px 12px; font-size: 12px;">Test Log</button>
      </div>
    `;
    
    document.body.appendChild(this.panel);
    
    // Bind events
    document.getElementById('lsHeader').addEventListener('click', (e) => {
      if (e.target.id !== 'lsClear') {
        this.togglePanel();
      }
    });
    
    document.getElementById('lsClear').addEventListener('click', () => {
      document.getElementById('lsBody').innerHTML = '';
      this.logs = [];
    });
    
    document.getElementById('lsAgentSelect').addEventListener('change', (e) => {
      const agentId = e.target.value;
      if (agentId) {
        this.subscribe(agentId);
      } else {
        // Subscribe to main topics if empty
        this.addLog('System', 'info', 'Filtered to All Agents', 'system');
      }
    });
    
    document.getElementById('lsSimulate').addEventListener('click', () => {
      this.simulateLog();
    });
  }
  
  togglePanel() {
    const isMinimized = this.panel.classList.contains('minimized');
    if (isMinimized) {
      this.panel.classList.remove('minimized');
      document.getElementById('lsToggle').textContent = '▼';
      // Scroll to bottom
      const body = document.getElementById('lsBody');
      body.scrollTop = body.scrollHeight;
    } else {
      this.panel.classList.add('minimized');
      document.getElementById('lsToggle').textContent = '▲';
    }
  }
  
  connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/api/logs/stream`;
    
    this.addLog('System', 'info', `Connecting to ${wsUrl}...`, 'system');
    
    try {
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        document.getElementById('lsStatus').classList.add('connected');
        this.addLog('System', 'info', 'Connected to log stream', 'system');
        this.reconnectAttempts = 0;
        
        // Subscribe to all by default initially
        this.subscribe('chief-of-staff');
        this.subscribe('qa-agent');
        this.subscribe('cfo-agent');
      };
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (e) {
          console.error('Failed to parse WebSocket message', e);
        }
      };
      
      this.ws.onclose = () => {
        document.getElementById('lsStatus').classList.remove('connected');
        this.addLog('System', 'warn', 'Connection lost', 'system');
        
        if (this.reconnectAttempts < this.maxReconnects) {
          this.reconnectAttempts++;
          setTimeout(() => this.connect(), 2000 * this.reconnectAttempts);
        }
      };
      
      this.ws.onerror = (err) => {
        console.error('WebSocket error:', err);
      };
    } catch (e) {
      this.addLog('System', 'error', 'WebSocket not supported or failed', 'system');
    }
  }
  
  subscribe(agentId) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        action: 'subscribe',
        agentId: agentId
      }));
    }
  }
  
  handleMessage(data) {
    switch (data.action) {
      case 'new_log':
        this.addLog(
          new Date(data.timestamp).toLocaleTimeString(),
          data.log.level,
          data.log.message,
          data.agentId
        );
        break;
      case 'recent_logs':
        if (data.logs && data.logs.length > 0) {
          data.logs.forEach(log => {
            this.addLog(
              new Date(log.timestamp).toLocaleTimeString(),
              log.level,
              log.message,
              data.agentId
            );
          });
        }
        break;
      case 'subscribed':
        // this.addLog('System', 'info', `Subscribed to ${data.agentId}`, 'system');
        break;
    }
  }
  
  addLog(time, level, message, source) {
    const body = document.getElementById('lsBody');
    const isAtBottom = body.scrollHeight - body.scrollTop <= body.clientHeight + 20;
    
    const div = document.createElement('div');
    div.className = 'log-entry';
    div.innerHTML = `
      <span class="log-time">[${time}]</span>
      <span class="log-agent">${source}</span>
      <span class="log-level-${level}">${message}</span>
    `;
    
    body.appendChild(div);
    
    // Auto-scroll if was at bottom
    if (isAtBottom && !this.panel.classList.contains('minimized')) {
      body.scrollTop = body.scrollHeight;
    }
    
    // Keep max 200 logs
    while (body.children.length > 200) {
      body.removeChild(body.firstChild);
    }
  }
  
  simulateLog() {
    const agents = ['chief-of-staff', 'qa-agent', 'cfo-agent'];
    const agent = agents[Math.floor(Math.random() * agents.length)];
    
    fetch(`/api/logs/agent/${agent}/simulate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer sk-oc-proxy-spawnkit-2026'
      },
      body: JSON.stringify({
        message: 'Test simulated log message: ' + Math.random().toString(36).substring(7),
        level: ['info', 'debug', 'warn'][Math.floor(Math.random() * 3)]
      })
    }).catch(e => console.error(e));
  }
}

// Initialize when ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.logStream = new LogStreamUI();
  });
} else {
  window.logStream = new LogStreamUI();
}