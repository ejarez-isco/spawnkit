(function() {
  var overlay = null;

  function injectStyles() {
    if (document.getElementById('dw-styles')) return;
    var s = document.createElement('style');
    s.id = 'dw-styles';
    s.textContent = [
      '.dw-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);z-index:500;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box}',
      '.dw-container{background:#1a1a2e;border:1px solid rgba(255,255,255,0.1);border-radius:20px;max-width:800px;width:100%;max-height:90vh;overflow-y:auto;box-shadow:0 24px 80px rgba(0,0,0,0.6)}',
      '.dw-header{padding:32px 32px 0;position:relative}',
      '.dw-header h2{margin:0 0 8px;font-size:26px;font-weight:700;color:#fff}',
      '.dw-header p{margin:0;color:rgba(255,255,255,0.55);font-size:15px}',
      '.dw-close{position:absolute;top:0;right:32px;background:rgba(255,255,255,0.08);border:none;color:#fff;font-size:20px;width:36px;height:36px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background 0.2s}',
      '.dw-close:hover{background:rgba(255,255,255,0.18)}',
      '.dw-paths{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:28px 32px 32px}',
      '.dw-path-card{-webkit-tap-highlight-color:rgba(0,122,255,0.3);touch-action:manipulation;background:rgba(255,255,255,0.05);border:1.5px solid rgba(255,255,255,0.08);border-radius:16px;padding:24px;cursor:pointer;transition:border-color 0.2s,background 0.2s,box-shadow 0.2s}',
      '.dw-path-card:hover{border-color:#007AFF;background:rgba(0,122,255,0.08);box-shadow:0 0 0 3px rgba(0,122,255,0.15)}',
      '.dw-path-icon{font-size:32px;margin-bottom:12px}',
      '.dw-path-title{font-size:16px;font-weight:700;color:#fff;margin-bottom:6px}',
      '.dw-path-desc{font-size:13px;color:rgba(255,255,255,0.5);margin-bottom:12px;line-height:1.5}',
      '.dw-path-tag{display:inline-block;font-size:11px;font-weight:600;padding:3px 10px;border-radius:20px;letter-spacing:0.3px}',
      '.dw-tag-green{background:rgba(52,199,89,0.18);color:#34c759}',
      '.dw-tag-blue{background:rgba(0,122,255,0.18);color:#5ac8fa}',
      '.dw-tag-orange{background:rgba(255,159,10,0.18);color:#ff9f0a}',
      '.dw-tag-purple{background:rgba(175,82,222,0.18);color:#af52de}',
      '.dw-detail{padding:28px 32px 32px}',
      '.dw-back{background:rgba(255,255,255,0.07);border:none;color:rgba(255,255,255,0.7);font-size:13px;padding:8px 16px;border-radius:10px;cursor:pointer;margin-bottom:24px;transition:background 0.2s}',
      '.dw-back:hover{background:rgba(255,255,255,0.13)}',
      '.dw-detail-title{font-size:20px;font-weight:700;color:#fff;margin:0 0 6px}',
      '.dw-detail-sub{font-size:14px;color:rgba(255,255,255,0.5);margin:0 0 24px}',
      '.dw-input{width:100%;background:rgba(255,255,255,0.07);border:1.5px solid rgba(255,255,255,0.1);border-radius:12px;color:#fff;font-size:14px;padding:12px 16px;box-sizing:border-box;margin-bottom:12px;outline:none;transition:border-color 0.2s}',
      '.dw-input:focus{border-color:#007AFF}',
      '.dw-input::placeholder{color:rgba(255,255,255,0.3)}',
      '.dw-btn{display:inline-block;padding:12px 24px;border-radius:12px;font-size:14px;font-weight:600;cursor:pointer;border:none;transition:opacity 0.2s,transform 0.1s}',
      '.dw-btn:active{transform:scale(0.97)}',
      '.dw-btn-primary{background:#007AFF;color:#fff}',
      '.dw-btn-primary:hover{opacity:0.88}',
      '.dw-btn-secondary{background:rgba(255,255,255,0.1);color:#fff}',
      '.dw-btn-secondary:hover{background:rgba(255,255,255,0.16)}',
      '.dw-dl-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px}',
      '.dw-dl-card{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:20px 16px;text-align:center}',
      '.dw-dl-icon{font-size:28px;margin-bottom:8px}',
      '.dw-dl-label{font-size:13px;font-weight:600;color:#fff;margin-bottom:6px}',
      '.dw-dl-cs{font-size:11px;font-weight:600;background:rgba(255,159,10,0.18);color:#ff9f0a;padding:3px 10px;border-radius:20px;display:inline-block}',
      '.dw-msg{padding:14px 16px;border-radius:12px;font-size:14px;margin-bottom:12px}',
      '.dw-msg-success{background:rgba(52,199,89,0.12);border:1px solid rgba(52,199,89,0.3);color:#34c759}',
      '.dw-msg-error{background:rgba(255,69,58,0.12);border:1px solid rgba(255,69,58,0.3);color:#ff453a}',
      '.dw-msg-info{background:rgba(255,159,10,0.1);border:1px solid rgba(255,159,10,0.25);color:#ff9f0a}',
      '.dw-preview{font-size:13px;color:#5ac8fa;margin-bottom:12px;min-height:20px}',
      '.dw-label{font-size:12px;font-weight:600;color:rgba(255,255,255,0.4);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.5px}',
      '.dw-section{margin-bottom:18px}',
      '.dw-row{display:flex;gap:10px;align-items:center}',
      '.dw-link{color:#5ac8fa;font-size:12px;text-decoration:none}',
      '.dw-link:hover{text-decoration:underline}',
      '.dw-waitlist-wrap{margin-top:20px}',
      '.dw-waitlist-wrap .dw-row{margin-top:8px}',
      '@media(max-width:600px){.dw-paths{grid-template-columns:1fr}.dw-dl-grid{grid-template-columns:1fr}.dw-header,.dw-detail{padding-left:20px;padding-right:20px}.dw-paths{padding-left:20px;padding-right:20px}}'
    ].join('');
    document.head.appendChild(s);
  }

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function buildPaths() {
    var cards = [
      { path:'demo',    icon:'🖥️',  title:'Try the Demo',        desc:'Explore the live instance right now. No account needed.', tag:'No setup',    tagCls:'dw-tag-green' },
      { path:'local',   icon:'💻',  title:'Install Locally',      desc:'Install OpenClaw on your own machine in one command.',    tag:'Free & private', tagCls:'dw-tag-green' },
      { path:'connect', icon:'🌐',  title:'Connect Remote Instance',desc:'Already running OpenClaw on a server? Link it here.',   tag:'Recommended', tagCls:'dw-tag-blue' },
      { path:'deploy',  icon:'🚀',  title:'Deploy & Launch',      desc:'Spin up your own SpawnKit server on Hetzner in 90 seconds.',tag:'From €4.51/mo',tagCls:'dw-tag-purple' }
    ];
    var grid = el('div', {class:'dw-paths', id:'dwPaths'});
    cards.forEach(function(c) {
      var card = el('div', {class:'dw-path-card',role:'button',tabindex:'0', 'data-path':c.path});
      card.innerHTML = '<div class="dw-path-icon">'+c.icon+'</div><div class="dw-path-title">'+c.title+'</div><div class="dw-path-desc">'+c.desc+'</div><div class="dw-path-tag '+c.tagCls+'">'+c.tag+'</div>';
      card.addEventListener('click', function() { showDetail(c.path); });
      grid.appendChild(card);
    });
    return grid;
  }

  function showDetail(path) {
    var paths = overlay.querySelector('#dwPaths');
    var detail = overlay.querySelector('#dwDetail');
    paths.style.display = 'none';
    detail.style.display = 'block';
    detail.innerHTML = '';
    var back = el('button', {class:'dw-back'}, '← Back');
    back.addEventListener('click', function() { paths.style.display = 'grid'; detail.style.display = 'none'; });
    detail.appendChild(back);
    if (path === 'demo') renderDemo(detail);
    else if (path === 'local') renderLocalInstall(detail);
    else if (path === 'connect') renderConnect(detail);
    else if (path === 'deploy') renderDeploy(detail);
  }

  function renderDemo(d) {
    d.appendChild(el('h3', {class:'dw-detail-title'}, '🖥️ You\'re already here!'));
    d.appendChild(el('p', {class:'dw-detail-sub'}, 'Explore the SpawnKit dashboard — your AI team is ready to go.'));
    var msg = el('div', {class:'dw-msg dw-msg-success'}, '✅ This is the live demo. No setup required. Click around and explore!');
    d.appendChild(msg);
    var btn = el('button', {class:'dw-btn dw-btn-primary'}, 'Start Exploring →');
    btn.addEventListener('click', function() {
      // Use SpawnKit.authMode instead of window.__skDemoMode
      if (window.SpawnKit) {
        window.SpawnKit.authMode = 'demo';
      }
      localStorage.setItem('spawnkit-demo-mode', '1');
      localStorage.setItem('spawnkit-onboarded', 'true');
      window.DeployWizard.close();
      // Resolve auth gate so app initializes in demo mode
      if (typeof window.__skAuthResolve === 'function') {
        window.__skAuthResolve();
        window.__skAuthResolve = null;
      }
      // Signal onboarding can start now + remove auth gate directly
      document.body.classList.remove('sk-auth-pending');
      window.dispatchEvent(new Event('skAuthResolved'));
    });
    d.appendChild(btn);
  }

  function renderLocalInstall(d) {
    d.appendChild(el('h3', {class:'dw-detail-title'}, '💻 Install Locally'));
    d.appendChild(el('p', {class:'dw-detail-sub'}, 'Run OpenClaw on your own machine. Works on macOS, Linux, and Windows (WSL).'));

    // Step 1: Install command
    var sec1 = el('div', {class:'dw-section'});
    sec1.appendChild(el('div', {class:'dw-label'}, 'Step 1 — Open your terminal and run'));
    var cmdWrap = el('div', {style:'position:relative;margin-bottom:12px'});
    var cmdText = 'npm install -g openclaw && openclaw setup';
    var cmdBox = el('div', {style:'background:rgba(0,0,0,0.4);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:14px 16px;font-family:"SF Mono","Fira Code",monospace;font-size:14px;color:#5ac8fa;user-select:all;cursor:text;word-break:break-all'}, cmdText);
    var copyBtn = el('button', {class:'dw-btn dw-btn-secondary', style:'position:absolute;top:8px;right:8px;padding:6px 10px;font-size:11px'}, '📋 Copy');
    copyBtn.addEventListener('click', function() {
      navigator.clipboard.writeText(cmdText).then(function() { copyBtn.textContent = '✅ Copied!'; setTimeout(function(){ copyBtn.textContent = '📋 Copy'; }, 2000); });
    });
    cmdWrap.appendChild(cmdBox);
    cmdWrap.appendChild(copyBtn);
    sec1.appendChild(cmdWrap);
    sec1.appendChild(el('div', {style:'font-size:12px;color:rgba(255,255,255,0.35);margin-bottom:4px'}, 'ℹ️ Requires <a class="dw-link" href="https://nodejs.org" target="_blank">Node.js 18+</a>. The installer will guide you through API keys and channel setup.'));
    d.appendChild(sec1);

    // Step 2: Connect
    var sec2 = el('div', {class:'dw-section'});
    sec2.appendChild(el('div', {class:'dw-label'}, 'Step 2 — Connect to this dashboard'));
    sec2.appendChild(el('p', {style:'font-size:13px;color:rgba(255,255,255,0.5);margin:0 0 12px'}, 'After installation, OpenClaw gives you a URL and token. Enter them below to connect:'));

    // Mixed-content warning for HTTPS pages connecting to localhost
    var isHTTPS = location.protocol === 'https:';
    if (isHTTPS) {
      var mcWarn = el('div', {class:'dw-msg dw-msg-info', style:'margin-bottom:12px;font-size:13px'});
      mcWarn.innerHTML = '⚠️ <strong>Browser security note:</strong> This page is served over HTTPS but your local instance runs on HTTP. ' +
        'To connect, open the SpawnKit dashboard directly at <strong>http://localhost:8765</strong> in a new tab, or access this dashboard via HTTP.';
      sec2.appendChild(mcWarn);
    }

    var urlInp = el('input', {class:'dw-input', type:'url', placeholder:'http://localhost:8765', id:'dwLocalUrl'});
    urlInp.value = 'http://localhost:8765';
    var tokInp = el('input', {class:'dw-input', type:'password', placeholder:'your-gateway-token', id:'dwLocalTok'});
    var status = el('div');
    var testBtn = el('button', {class:'dw-btn dw-btn-primary', style:'width:100%;margin-top:4px'}, 'Test & Connect');
    testBtn.addEventListener('click', function() {
      var url = urlInp.value.trim().replace(/\/$/, '');
      var tok = tokInp.value.trim();
      if (!url) { status.innerHTML = '<div class="dw-msg dw-msg-error">❌ Enter your OpenClaw URL.</div>'; return; }
      // Warn about mixed content before attempting
      if (location.protocol === 'https:' && url.startsWith('http://')) {
        status.innerHTML = '<div class="dw-msg dw-msg-error">❌ Cannot connect to HTTP from an HTTPS page (mixed content). Open <a href="' + url + '" target="_blank" style="color:#5ac8fa">' + url + '</a> directly instead.</div>';
        return;
      }
      testBtn.textContent = 'Testing…'; testBtn.disabled = true; status.innerHTML = '';
      fetch(url + '/api/oc/health', { headers: tok ? { Authorization: 'Bearer ' + tok } : {}, signal: AbortSignal.timeout(7000), mode: 'cors' })
        .then(function(r) {
          if (r.status === 401 || r.status === 403) throw new Error('Authentication failed. Check your token.');
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json().then(function(data) {
            if (!data || !data.ok) throw new Error('Not a valid OpenClaw instance.');
            localStorage.setItem('spawnkit-instance-url', url);
            localStorage.setItem('spawnkit-api-token', tok);
            localStorage.setItem('spawnkit-token', tok);
            localStorage.setItem('spawnkit-onboarded', 'true');
            status.innerHTML = '<div class="dw-msg dw-msg-success">✅ Connected to OpenClaw! Reloading…</div>';
            setTimeout(function() { location.reload(); }, 1200);
          });
        })
        .catch(function(e) {
          var msg = e.message;
          if (msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('TypeError')) {
            msg = 'Cannot reach ' + url + '. Check that OpenClaw is running and the URL is correct.';
            if (location.protocol === 'https:') msg += ' (Mixed content may be blocking the request — try opening ' + url + ' directly.)';
          }
          status.innerHTML = '<div class="dw-msg dw-msg-error">❌ ' + msg + '</div>';
          testBtn.textContent = 'Test & Connect'; testBtn.disabled = false;
        });
    });
    sec2.appendChild(el('div', {class:'dw-label', style:'margin-bottom:6px'}, 'OpenClaw URL'));
    sec2.appendChild(urlInp);
    sec2.appendChild(el('div', {class:'dw-label', style:'margin-bottom:6px'}, 'Gateway Token'));
    sec2.appendChild(tokInp);
    sec2.appendChild(testBtn);
    sec2.appendChild(status);
    d.appendChild(sec2);

    // Requirements
    var reqBox = el('div', {style:'margin-top:20px;padding:16px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid rgba(255,255,255,0.06)'});
    reqBox.innerHTML = '<div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.4);margin-bottom:8px">REQUIREMENTS</div>' +
      '<div style="font-size:13px;color:rgba(255,255,255,0.6);line-height:1.6">' +
      '✅ Node.js 18+ &nbsp;&nbsp; ✅ macOS / Linux / Windows (WSL)<br>' +
      '✅ 4 GB RAM &nbsp;&nbsp; ✅ An AI API key (Anthropic, OpenAI, or Google)' +
      '</div>';
    d.appendChild(reqBox);
  }

  function renderConnect(d) {
    d.appendChild(el('h3', {class:'dw-detail-title'}, '🌐 Connect Your Instance'));
    d.appendChild(el('p', {class:'dw-detail-sub'}, 'Already running OpenClaw? Point this dashboard at your server.'));

    // Mixed-content warning
    if (location.protocol === 'https:') {
      var mcWarn = el('div', {class:'dw-msg dw-msg-info', style:'margin-bottom:12px;font-size:13px'});
      mcWarn.innerHTML = '⚠️ If your instance runs on HTTP, use <strong>https://</strong> with a reverse proxy (Caddy, nginx), or open this dashboard via HTTP to avoid mixed-content blocking.';
      d.appendChild(mcWarn);
    }

    var urlInp = el('input', {class:'dw-input', type:'url', placeholder:'https://your-server.com:8765', id:'dwConnUrl'});
    urlInp.value = localStorage.getItem('spawnkit-instance-url') || '';
    var tokInp = el('input', {class:'dw-input', type:'password', placeholder:'your-api-token', id:'dwConnTok'});
    tokInp.value = localStorage.getItem('spawnkit-api-token') || '';
    var status = el('div');
    var btn = el('button', {class:'dw-btn dw-btn-primary'}, 'Test Connection');
    btn.addEventListener('click', function() {
      var url = urlInp.value.trim().replace(/\/$/, '');
      var tok = tokInp.value.trim();
      if (!url) { status.innerHTML = '<div class="dw-msg dw-msg-error">❌ Please enter a URL.</div>'; return; }
      // Block mixed content explicitly with helpful message
      if (location.protocol === 'https:' && url.startsWith('http://')) {
        status.innerHTML = '<div class="dw-msg dw-msg-error">❌ Cannot connect to HTTP from an HTTPS page. Use <strong>https://</strong> for your server URL, or open this dashboard via HTTP.</div>';
        return;
      }
      btn.textContent = 'Testing…'; btn.disabled = true; status.innerHTML = '';
      console.log('[DeployWizard] Testing connection to:', url);
      fetch(url + '/api/oc/health', { headers: tok ? { Authorization: 'Bearer ' + tok } : {}, signal: AbortSignal.timeout(7000), mode: 'cors' })
        .then(function(r) {
          console.log('[DeployWizard] Response status:', r.status);
          if (r.status === 401 || r.status === 403) {
            throw new Error('Authentication failed (HTTP ' + r.status + '). Check your API token.');
          }
          if (!r.ok) { throw new Error('HTTP ' + r.status); }
          return r.json().then(function(data) {
            if (!data || !data.ok) {
              console.error('[DeployWizard] Invalid response:', data);
              throw new Error('Server responded but doesn\'t look like OpenClaw.');
            }
            console.log('[DeployWizard] ✅ Valid OpenClaw instance');
            localStorage.setItem('spawnkit-instance-url', url);
            localStorage.setItem('spawnkit-api-token', tok);
            localStorage.setItem('spawnkit-token', tok);
            localStorage.setItem('spawnkit-onboarded', 'true');
            status.innerHTML = '<div class="dw-msg dw-msg-success">✅ Connected! Reloading…</div>';
            setTimeout(function() { location.reload(); }, 1200);
          });
        })
        .catch(function(e) {
          console.error('[DeployWizard] Connection failed:', e.message);
          var msg = e.message;
          if (msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('TypeError')) {
            msg = 'Cannot reach ' + url + '. Is OpenClaw running? Is the URL correct?';
            if (location.protocol === 'https:' && url.startsWith('http://')) msg += ' (Mixed content blocking may apply.)';
          }
          status.innerHTML = '<div class="dw-msg dw-msg-error">❌ ' + msg + '</div>';
          btn.textContent = 'Test Connection'; btn.disabled = false;
        });
    });
    d.appendChild(el('div', {class:'dw-label'}, 'OpenClaw API URL'));
    d.appendChild(urlInp);
    d.appendChild(el('div', {class:'dw-label'}, 'API Token'));
    d.appendChild(tokInp);
    d.appendChild(btn);
    d.appendChild(status);
  }

  function renderDeploy(d) {
    d.appendChild(el('h3', {class:'dw-detail-title'}, '🚀 One-Click Deploy'));
    d.appendChild(el('p', {class:'dw-detail-sub'}, 'Your own SpawnKit server on Hetzner Cloud. Choose your path:'));

    // ── Sub-path picker: BYOT vs Managed ──
    var subPicker = el('div', {class:'dw-paths', style:'padding:0;margin-bottom:24px'});

    var byotCard = el('div', {class:'dw-path-card',role:'button',tabindex:'0'});
    byotCard.innerHTML = '<div class="dw-path-icon">🔑</div>' +
      '<div class="dw-path-title">Bring Your Own Token</div>' +
      '<div class="dw-path-desc">Use your Hetzner API token. Full control over your server. Best price.</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
        '<div class="dw-path-tag dw-tag-blue">Advanced</div>' +
        '<div class="dw-path-tag dw-tag-green">From €4.51/mo</div>' +
      '</div>';
    byotCard.addEventListener('click', function() {
      subPicker.style.display = 'none';
      renderDeployBYOT(d);
    });

    var managedCard = el('div', {class:'dw-path-card',role:'button',tabindex:'0'});
    managedCard.innerHTML = '<div class="dw-path-icon">✨</div>' +
      '<div class="dw-path-title">Deploy for Me</div>' +
      '<div class="dw-path-desc">We handle everything — server, SSL, updates, DNS. Just pick a name and go.</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
        '<div class="dw-path-tag dw-tag-purple">Recommended</div>' +
        '<div class="dw-path-tag dw-tag-orange">€9.99/mo</div>' +
      '</div>';
    managedCard.addEventListener('click', function() {
      subPicker.style.display = 'none';
      renderDeployManaged(d);
    });

    subPicker.appendChild(byotCard);
    subPicker.appendChild(managedCard);
    d.appendChild(subPicker);
  }

  // ── BYOT: Bring Your Own Hetzner Token ──
  function renderDeployBYOT(d) {
    var wrap = el('div', {id:'dwByotFlow'});
    var subBack = el('button', {class:'dw-back'}, '← Back to options');
    subBack.addEventListener('click', function() {
      wrap.remove();
      d.querySelector('.dw-paths').style.display = 'grid';
    });
    wrap.appendChild(subBack);
    wrap.appendChild(el('h3', {class:'dw-detail-title', style:'font-size:17px'}, '🔑 Deploy with Your Hetzner Token'));
    wrap.appendChild(el('p', {class:'dw-detail-sub'}, 'You provide the API token, we provision everything else automatically.'));

    var sec1 = el('div', {class:'dw-section'});
    sec1.appendChild(el('div', {class:'dw-label'}, 'Step 1 — Hetzner API Token'));
    var hInp = el('input', {class:'dw-input', type:'password', placeholder:'hv1-xxxxxxxxxxxx'});
    sec1.appendChild(hInp);
    sec1.appendChild(el('div', {style:'margin-top:4px'}, '<a class="dw-link" href="https://console.hetzner.cloud" target="_blank">Get your token at console.hetzner.cloud ↗</a>'));
    sec1.appendChild(el('div', {style:'margin-top:4px;font-size:11px;color:rgba(255,255,255,0.25)'}, 'Create a project in Hetzner, then generate an API token under Security → API Tokens.'));

    var sec2 = el('div', {class:'dw-section'});
    sec2.appendChild(el('div', {class:'dw-label'}, 'Step 2 — Choose a username'));
    var uInp = el('input', {class:'dw-input', type:'text', placeholder:'yourname (3–20 chars, lowercase)'});
    var uPrev = el('div', {class:'dw-preview'});
    uInp.addEventListener('input', function() {
      var v = uInp.value.trim().toLowerCase().replace(/[^a-z0-9-]/g,'');
      uInp.value = v;
      uPrev.textContent = v ? 'Your instance: ' + v + '.spawnkit.ai' : '';
    });
    sec2.appendChild(uInp);
    sec2.appendChild(uPrev);

    var sec3 = el('div', {class:'dw-section'});
    sec3.appendChild(el('div', {class:'dw-label'}, 'Step 3 — Server location'));
    var sel = el('select', {class:'dw-input', style:'cursor:pointer'});
    [['nbg1','Nuremberg, Germany'],['hel1','Helsinki, Finland'],['ash','Ashburn, Virginia']].forEach(function(o) {
      sel.appendChild(el('option', {value:o[0]}, o[1]));
    });
    sec3.appendChild(sel);

    var status = el('div');
    var deployBtn = el('button', {class:'dw-btn dw-btn-primary', style:'width:100%;margin-top:8px'}, '🚀 Deploy Now');
    deployBtn.addEventListener('click', function() {
      var token = hInp.value.trim();
      var username = uInp.value.trim();
      var location = sel.value;
      if (!token) { status.innerHTML = '<div class="dw-msg dw-msg-error">❌ Please enter your Hetzner API token or deploy code.</div>'; return; }
      if (!username || username.length < 3) { status.innerHTML = '<div class="dw-msg dw-msg-error">❌ Username must be at least 3 characters.</div>'; return; }
      deployBtn.textContent = '⏳ Provisioning…'; deployBtn.disabled = true;
      status.innerHTML = '<div class="dw-msg dw-msg-info">🔄 Creating server ' + username + '.spawnkit.ai in ' + location + '…</div>';
      // Call provisioning API — pass client's Hetzner token as hetznerToken, use server bypass for auth
      fetch('/api/deploy/managed', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username: username, location: location, hetznerToken: token, useServerBypass: true})
      }).then(function(r) { return r.json(); }).then(function(data) {
        if (data.error) {
          status.innerHTML = '<div class="dw-msg dw-msg-error">❌ ' + data.error + '</div>';
          deployBtn.textContent = '🚀 Deploy Now'; deployBtn.disabled = false;
          return;
        }
        status.innerHTML = '<div class="dw-msg dw-msg-success">🚀 Provisioning started!</div>';
        deployBtn.textContent = '⏳ Deploying…';
        var pollCount = 0;
        var pollInterval = setInterval(function() {
          pollCount++;
          if (pollCount > 120) { clearInterval(pollInterval); status.innerHTML += '<div class="dw-msg dw-msg-info">⏱ Taking longer than expected. Check ' + data.url + '</div>'; return; }
          fetch('/api/deploy/status/' + data.deployId).then(function(r) { return r.json(); }).then(function(s) {
            var pct = s.progress || 0;
            status.innerHTML = '<div class="dw-msg dw-msg-info">🔄 ' + (s.message || 'Provisioning…') + ' (' + pct + '%)</div>' +
              '<div style="background:rgba(255,255,255,0.05);border-radius:8px;height:6px;margin-top:8px;overflow:hidden"><div style="background:linear-gradient(90deg,#5b5bf0,#af52de);height:100%;width:' + pct + '%;transition:width 0.5s"></div></div>';
            if (s.status === 'ready') {
              clearInterval(pollInterval);
              deployBtn.textContent = '✅ Deployed!';
              status.innerHTML = '<div class="dw-msg dw-msg-success">✅ SpawnKit deployed!<br><br>' +
                '🌐 <strong><a href="' + (s.url || data.url) + '" target="_blank" style="color:#7c7cff">' + (s.url || data.url) + '</a></strong><br>' +
                (s.accessCode ? '🔑 Access Code: <code style="background:#1a1a2f;padding:2px 8px;border-radius:4px;user-select:all">' + s.accessCode + '</code><br>' : '') +
                '<br>Open the URL and enter the access code.</div>';
            } else if (s.status === 'error') {
              clearInterval(pollInterval);
              deployBtn.textContent = '❌ Failed'; deployBtn.disabled = false;
              status.innerHTML = '<div class="dw-msg dw-msg-error">❌ ' + (s.message || 'Deploy failed') + '</div>';
            }
          }).catch(function() {});
        }, 5000);
      }).catch(function(err) {
        status.innerHTML = '<div class="dw-msg dw-msg-error">❌ Connection error: ' + err.message + '</div>';
        deployBtn.textContent = '🚀 Deploy Now'; deployBtn.disabled = false;
      });
    });

    wrap.appendChild(sec1); wrap.appendChild(sec2); wrap.appendChild(sec3);
    wrap.appendChild(deployBtn); wrap.appendChild(status);

    var pricing = el('div', {style:'margin-top:20px;padding:16px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid rgba(255,255,255,0.06)'});
    pricing.innerHTML = '<div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.4);margin-bottom:8px">PRICING</div>' +
      '<div style="font-size:14px;color:#fff;margin-bottom:4px">CX22 — €4.51/mo <span style="color:rgba(255,255,255,0.35)">(2 vCPU, 4 GB RAM, 40 GB SSD)</span></div>' +
      '<div style="font-size:12px;color:rgba(255,255,255,0.4)">Billed directly by Hetzner to your account. SpawnKit charges nothing extra.</div>';
    wrap.appendChild(pricing);
    d.appendChild(wrap);
  }

  // ── Managed: We handle everything ──
  function renderDeployManaged(d) {
    var wrap = el('div', {id:'dwManagedFlow'});
    var subBack = el('button', {class:'dw-back'}, '← Back to options');
    subBack.addEventListener('click', function() {
      wrap.remove();
      d.querySelector('.dw-paths').style.display = 'grid';
    });
    wrap.appendChild(subBack);
    wrap.appendChild(el('h3', {class:'dw-detail-title', style:'font-size:17px'}, '✨ Managed Deploy'));
    wrap.appendChild(el('p', {class:'dw-detail-sub'}, 'Pick a name, pay, and we handle everything — server, SSL, updates, backups, DNS.'));

    var sec1 = el('div', {class:'dw-section'});
    sec1.appendChild(el('div', {class:'dw-label'}, 'Step 1 — Choose your subdomain'));
    var uInp = el('input', {class:'dw-input', type:'text', placeholder:'yourname (3–20 chars, lowercase)'});
    var uPrev = el('div', {class:'dw-preview'});
    uInp.addEventListener('input', function() {
      var v = uInp.value.trim().toLowerCase().replace(/[^a-z0-9-]/g,'');
      uInp.value = v;
      uPrev.textContent = v ? '🌐 ' + v + '.spawnkit.ai' : '';
    });
    sec1.appendChild(uInp);
    sec1.appendChild(uPrev);

    var sec2 = el('div', {class:'dw-section'});
    sec2.appendChild(el('div', {class:'dw-label'}, 'Step 2 — Server location'));
    var sel = el('select', {class:'dw-input', style:'cursor:pointer'});
    [['nbg1','Nuremberg, Germany'],['hel1','Helsinki, Finland'],['ash','Ashburn, Virginia']].forEach(function(o) {
      sel.appendChild(el('option', {value:o[0]}, o[1]));
    });
    sec2.appendChild(sel);

    // ── Pricing card ──
    var pricingCard = el('div', {style:'margin:20px 0;padding:20px;background:linear-gradient(135deg,rgba(175,82,222,0.12),rgba(0,122,255,0.08));border:1.5px solid rgba(175,82,222,0.25);border-radius:16px'});
    pricingCard.innerHTML =
      '<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:12px">' +
        '<span style="font-size:32px;font-weight:800;color:#fff">€9.99</span>' +
        '<span style="font-size:14px;color:rgba(255,255,255,0.5)">/month</span>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px;color:rgba(255,255,255,0.7)">' +
        '<div>✅ Hetzner CX22 server</div>' +
        '<div>✅ Auto SSL certificates</div>' +
        '<div>✅ yourname.spawnkit.ai</div>' +
        '<div>✅ Automatic updates</div>' +
        '<div>✅ Daily backups</div>' +
        '<div>✅ Priority support</div>' +
      '</div>' +
      '<div style="margin-top:12px;font-size:11px;color:rgba(255,255,255,0.35)">Cancel anytime. No lock-in. Server is yours to export.</div>';

    var status = el('div');
    var payBtn = el('button', {class:'dw-btn dw-btn-primary', style:'width:100%;margin-top:8px;background:linear-gradient(135deg,#af52de,#007AFF);font-size:15px;padding:14px 24px'}, '💳 Subscribe & Deploy — €9.99/mo');
    payBtn.addEventListener('click', function() {
      var username = uInp.value.trim();
      if (!username || username.length < 3) { status.innerHTML = '<div class="dw-msg dw-msg-error">❌ Choose a subdomain first (min 3 chars).</div>'; return; }
      payBtn.textContent = '⏳ Connecting to Stripe…'; payBtn.disabled = true;
      // Call provisioning API with access code
      fetch('/api/deploy/managed', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username: username, location: sel.value, useServerBypass: true})
      }).then(function(r) { return r.json(); }).then(function(data) {
        if (data.error) {
          status.innerHTML = '<div class="dw-msg dw-msg-error">❌ ' + data.error + '</div>';
          payBtn.textContent = '💳 Subscribe & Deploy — €9.99/mo'; payBtn.disabled = false;
          return;
        }
        payBtn.style.display = 'none';
        // Poll for completion
        var pollCount = 0;
        var pollInterval = setInterval(function() {
          pollCount++;
          if (pollCount > 120) { clearInterval(pollInterval); return; }
          fetch('/api/deploy/status/' + data.deployId).then(function(r) { return r.json(); }).then(function(s) {
            var pct = s.progress || 0;
            status.innerHTML = '<div class="dw-msg dw-msg-info">🔄 ' + (s.message || 'Provisioning…') + ' (' + pct + '%)</div>' +
              '<div style="background:rgba(255,255,255,0.05);border-radius:8px;height:6px;margin-top:8px;overflow:hidden"><div style="background:linear-gradient(90deg,#af52de,#007AFF);height:100%;width:' + pct + '%;transition:width 0.5s"></div></div>';
            if (s.status === 'ready') {
              clearInterval(pollInterval);
              status.innerHTML = '<div class="dw-msg dw-msg-success">✅ SpawnKit deployed!<br><br>' +
                '🌐 <strong><a href="' + (s.url || data.url) + '" target="_blank" style="color:#7c7cff">' + (s.url || data.url) + '</a></strong><br>' +
                (s.accessCode ? '🔑 Access Code: <code style="background:#1a1a2f;padding:2px 8px;border-radius:4px;user-select:all">' + s.accessCode + '</code><br>' : '') +
                '</div>';
            } else if (s.status === 'error') {
              clearInterval(pollInterval);
              status.innerHTML = '<div class="dw-msg dw-msg-error">❌ ' + (s.message || 'Deploy failed') + '</div>';
              payBtn.style.display = 'block'; payBtn.disabled = false;
            }
          }).catch(function() {});
        }, 5000);
      }).catch(function(err) {
        status.innerHTML = '<div class="dw-msg dw-msg-error">❌ ' + err.message + '</div>';
        payBtn.textContent = '💳 Subscribe & Deploy — €9.99/mo'; payBtn.disabled = false;
      });
    });

    wrap.appendChild(sec1); wrap.appendChild(sec2); wrap.appendChild(pricingCard);
    wrap.appendChild(payBtn); wrap.appendChild(status);

    // Comparison note
    var compare = el('div', {style:'margin-top:16px;padding:12px 16px;background:rgba(255,255,255,0.03);border-radius:10px;border:1px solid rgba(255,255,255,0.06)'});
    compare.innerHTML = '<div style="font-size:12px;color:rgba(255,255,255,0.4)">💡 <strong>Want to save?</strong> Use "Bring Your Own Token" to pay Hetzner directly at €4.51/mo — you just need a <a class="dw-link" href="https://console.hetzner.cloud" target="_blank">Hetzner account</a>.</div>';
    wrap.appendChild(compare);
    d.appendChild(wrap);
  }

  function buildOverlay() {
    var ov = el('div', {class:'dw-overlay', id:'dwOverlay'});
    var container = el('div', {class:'dw-container'});
    var header = el('div', {class:'dw-header'});
    header.innerHTML = '<h2>🚀 Get Started with SpawnKit</h2><p>Choose how you want to run your AI team</p>';
    var closeBtn = el('button', {class:'dw-close'}, '×');
    closeBtn.addEventListener('click', window.DeployWizard.close);
    header.appendChild(closeBtn);
    var detail = el('div', {class:'dw-detail', id:'dwDetail', style:'display:none'});
    container.appendChild(header);
    container.appendChild(buildPaths());
    container.appendChild(detail);
    ov.appendChild(container);
    ov.addEventListener('click', function(e) { if (e.target === ov) window.DeployWizard.close(); });
    return ov;
  }

  function onKeyDown(e) { if (e.key === 'Escape') window.DeployWizard.close(); }

  window.DeployWizard = {
    open: function() {
      if (overlay) return;
      injectStyles();
      overlay = buildOverlay();
      document.body.appendChild(overlay);
      document.addEventListener('keydown', onKeyDown);
    },
    close: function() {
      if (!overlay) return;
      document.removeEventListener('keydown', onKeyDown);
      overlay.parentNode && overlay.parentNode.removeChild(overlay);
      overlay = null;
    }
  };
})();
