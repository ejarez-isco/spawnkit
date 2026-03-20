/**
 * F003 Usage Metrics UI
 */
'use strict';

class UsageMetricsPanel {
  constructor() {
    this.injectStyles();
    this.createPanel();
    this.bindEvents();
    this.refreshMetrics();
    
    // Auto refresh every 30s when open
    setInterval(() => {
      if (this.panel && this.panel.classList.contains('open')) {
        this.refreshMetrics();
      }
    }, 30000);
  }

  injectStyles() {
    const style = document.createElement('style');
    style.innerHTML = `
      .metrics-overlay {
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        z-index: 10005;
        display: none;
        align-items: center; justify-content: center;
      }
      .metrics-overlay.open { display: flex; }
      .metrics-backdrop {
        position: absolute; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.6);
        backdrop-filter: blur(8px);
      }
      .metrics-panel {
        position: relative;
        width: 100%; max-width: 800px;
        background: var(--bg-primary, #1C1C1E);
        border: 1px solid var(--border-medium, #3A3A3C);
        border-radius: 16px;
        box-shadow: 0 20px 40px rgba(0,0,0,0.5);
        display: flex; flex-direction: column;
        max-height: 85vh;
        animation: panelFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        font-family: 'Inter', sans-serif;
      }
      
      .metrics-header {
        padding: 20px 24px;
        border-bottom: 1px solid var(--border-subtle, rgba(255,255,255,0.05));
        display: flex; justify-content: space-between; align-items: center;
      }
      .metrics-title {
        font-size: 18px; font-weight: 600; color: #FFF;
        display: flex; align-items: center; gap: 8px;
      }
      .metrics-close {
        background: none; border: none; color: #8E8E93;
        font-size: 24px; cursor: pointer; padding: 4px;
      }
      .metrics-close:hover { color: #FFF; }
      
      .metrics-body {
        padding: 24px;
        overflow-y: auto;
        display: flex; flex-direction: column; gap: 24px;
      }

      .kpi-row {
        display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;
      }
      .kpi-card {
        background: var(--bg-secondary, #2C2C2E);
        border: 1px solid var(--border-medium, #3A3A3C);
        border-radius: 12px;
        padding: 16px;
      }
      .kpi-label { font-size: 13px; color: #8E8E93; margin-bottom: 8px; font-weight: 500; }
      .kpi-value { font-size: 28px; font-weight: 700; color: #FFF; display: flex; align-items: baseline; gap: 4px;}
      .kpi-sub { font-size: 14px; color: #8E8E93; font-weight: 400; }
      
      .chart-container {
        height: 200px;
        display: flex; align-items: flex-end; gap: 8px;
        padding: 20px 0; border-bottom: 1px solid var(--border-medium);
        position: relative;
      }
      .chart-bar-wrap {
        flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; height: 100%;
        justify-content: flex-end; position: relative;
      }
      .chart-bar {
        width: 100%; background: var(--exec-blue, #0A84FF);
        border-radius: 4px 4px 0 0; min-height: 4px;
        transition: height 0.5s ease;
      }
      .chart-label { font-size: 11px; color: #8E8E93; }
      .chart-tooltip {
        position: absolute; top: -30px; background: #000; color: #fff;
        padding: 4px 8px; border-radius: 4px; font-size: 11px;
        opacity: 0; transition: opacity 0.2s; pointer-events: none;
        white-space: nowrap; z-index: 10;
      }
      .chart-bar-wrap:hover .chart-tooltip { opacity: 1; }

      .agent-usage-list {
        display: flex; flex-direction: column; gap: 12px;
      }
      .agent-usage-item {
        display: flex; align-items: center; justify-content: space-between;
        background: var(--bg-secondary); padding: 12px 16px;
        border-radius: 10px; border: 1px solid var(--border-medium);
      }
      .agent-usage-info { display: flex; align-items: center; gap: 12px; }
      .agent-usage-avatar {
        width: 32px; height: 32px; border-radius: 50%;
        background: #3A3A3C; display: flex; align-items: center; justify-content: center;
        font-size: 16px;
      }
      .agent-usage-name { font-size: 14px; font-weight: 600; color: #FFF; }
      .agent-usage-stats { display: flex; gap: 24px; text-align: right; }
      .stat-block { display: flex; flex-direction: column; }
      .stat-val { font-size: 15px; font-weight: 600; color: #FFF; }
      .stat-lbl { font-size: 11px; color: #8E8E93; text-transform: uppercase; letter-spacing: 0.5px;}

      .quota-bar {
        height: 8px; background: #3A3A3C; border-radius: 4px; overflow: hidden;
        margin-top: 8px;
      }
      .quota-fill {
        height: 100%; background: #30D158; transition: width 0.5s ease;
      }
      .quota-fill.warning { background: #FF9F0A; }
      .quota-fill.danger { background: #FF453A; }
    `;
    document.head.appendChild(style);
  }

  createPanel() {
    this.panel = document.createElement('div');
    this.panel.className = 'metrics-overlay';
    this.panel.innerHTML = `
      <div class="metrics-backdrop"></div>
      <div class="metrics-panel">
        <div class="metrics-header">
          <div class="metrics-title">📊 Usage & Metrics</div>
          <button class="metrics-close">×</button>
        </div>
        <div class="metrics-body" id="metricsBody">
          <div style="text-align:center; padding:40px; color:#8E8E93;">Loading metrics...</div>
        </div>
      </div>
    `;
    document.body.appendChild(this.panel);

    // Add trigger button to Mission Desk actions
    const mdActions = document.getElementById('missionDeskActions');
    if (mdActions) {
      const btn = document.createElement('button');
      btn.className = 'md-action';
      btn.innerHTML = `<span class="md-action-icon">📊</span><span class="md-action-label">Metrics</span><span class="md-action-hint">Costs & usage</span>`;
      btn.addEventListener('click', () => this.open());
      mdActions.appendChild(btn);
    }
  }

  bindEvents() {
    this.panel.querySelector('.metrics-close').addEventListener('click', () => this.close());
    this.panel.querySelector('.metrics-backdrop').addEventListener('click', () => this.close());
  }

  open() {
    this.panel.classList.add('open');
    this.refreshMetrics();
  }

  close() {
    this.panel.classList.remove('open');
  }

  async refreshMetrics() {
    try {
      const res = await fetch('/api/metrics/usage', {
        headers: { 'Authorization': 'Bearer sk-oc-proxy-spawnkit-2026' }
      });
      const data = await res.json();
      if (data.ok) {
        this.renderMetrics(data);
      }
    } catch (e) {
      console.error('Failed to load metrics:', e);
    }
  }

  renderMetrics(data) {
    const body = document.getElementById('metricsBody');
    
    // Quota colors
    const pct = data.quota.percentage;
    const qClass = pct > 90 ? 'danger' : pct > 75 ? 'warning' : '';
    
    // Find max token for chart scaling
    const maxTokens = Math.max(...data.charts.tokens, 1);

    body.innerHTML = `
      <div class="kpi-row">
        <div class="kpi-card">
          <div class="kpi-label">Total Cost</div>
          <div class="kpi-value"><span class="kpi-sub">$</span>${data.summary.totalCost}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tokens Used</div>
          <div class="kpi-value">${(data.summary.totalTokens / 1000).toFixed(1)}<span class="kpi-sub">k</span></div>
        </div>
        <div class="kpi-card" style="grid-column: span 2;">
          <div class="kpi-label" style="display:flex; justify-content:space-between;">
            <span>Budget Quota</span>
            <span>$${data.quota.used.toFixed(2)} / $${data.quota.limit.toFixed(2)}</span>
          </div>
          <div class="quota-bar">
            <div class="quota-fill ${qClass}" style="width: ${Math.min(pct, 100)}%"></div>
          </div>
        </div>
      </div>

      <div>
        <div class="kpi-label" style="margin-bottom:0;">7-Day Usage Trend (Tokens)</div>
        <div class="chart-container">
          ${data.charts.dates.map((d, i) => {
            const val = data.charts.tokens[i];
            const h = Math.max((val / maxTokens) * 100, 2);
            return `
              <div class="chart-bar-wrap">
                <div class="chart-tooltip">${val.toLocaleString()} tokens</div>
                <div class="chart-bar" style="height: ${h}%"></div>
                <div class="chart-label">${d}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div>
        <div class="kpi-label">Usage by Agent</div>
        <div class="agent-usage-list">
          ${Object.entries(data.usageByAgent).sort((a,b) => b[1].cost - a[1].cost).map(([id, stats]) => `
            <div class="agent-usage-item">
              <div class="agent-usage-info">
                <div class="agent-usage-avatar">${id === 'ceo' ? '👑' : id === 'cfo-agent' ? '💰' : id === 'qa-agent' ? '🛡️' : '🤖'}</div>
                <div class="agent-usage-name">${id.split('-').map(w=>w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}</div>
              </div>
              <div class="agent-usage-stats">
                <div class="stat-block">
                  <span class="stat-val">${stats.requests}</span>
                  <span class="stat-lbl">Reqs</span>
                </div>
                <div class="stat-block">
                  <span class="stat-val">${((stats.inTokens + stats.outTokens) / 1000).toFixed(1)}k</span>
                  <span class="stat-lbl">Tokens</span>
                </div>
                <div class="stat-block" style="min-width:60px;">
                  <span class="stat-val" style="color:#30D158;">$${stats.cost.toFixed(3)}</span>
                  <span class="stat-lbl">Cost</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }
}

// Init
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => window.usageMetrics = new UsageMetricsPanel());
} else {
  window.usageMetrics = new UsageMetricsPanel();
}