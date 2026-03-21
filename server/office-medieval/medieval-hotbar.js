(function() {
    const hotbar = document.getElementById('roblox-hotbar');
    if (!hotbar) return;
    // Guard: only run once (prevents duplicate slots on script re-injection)
    if (hotbar._hotbarInited) return;
    hotbar._hotbarInited = true;
    // U3v2: Hotbar — Primary: Missions, Chat, Summon, Map | Secondary: rest | More at end
    const items = [
        // ── PRIMARY: Always visible ──
        { key: '1', icon: '🗡️', label: 'Missions', action: function() {
            if (typeof window.openBuildingPanel === 'function') window.openBuildingPanel('⚔️ Mission Hall');
            else if (typeof openMissionControl === 'function') openMissionControl();
        }},
        { key: '2', icon: '💬', label: 'Chat', action: function() {
            var chatEl = document.getElementById('medievalChat');
            if (chatEl) {
                if (chatEl.style.display === 'none' || !chatEl.style.display) {
                    chatEl.style.display = 'flex';
                    chatEl.style.flexDirection = 'column';
                    if (window.ThemeChat) ThemeChat.show();
                } else {
                    chatEl.style.display = 'none';
                    if (window.ThemeChat) ThemeChat.hide();
                }
            }
        }},
        { key: '3', icon: '⚔️', label: 'Summon', action: function() {
            if (window.SummonWizard && typeof window.SummonWizard.open === 'function') {
                window.SummonWizard.open();
                return;
            }
            var overlay = document.getElementById('summonOverlay');
            if (!overlay) return;
            overlay.style.display = 'flex';
            setTimeout(function() { overlay.classList.add('visible'); }, 50);
        }},
        { key: '4', icon: '🗺️', label: 'Map', action: function() {
            var minimap = document.getElementById('minimap-overlay');
            if (minimap) {
                minimap.style.display = minimap.style.display === 'none' ? 'block' : 'none';
            } else {
                if (window.castleApp) window.castleApp.resetCamera();
            }
        }},
        // ── SECONDARY: Between Map and More ──
        { key: '5', icon: '🔨', label: 'Edit', secondary: true, action: function() {
            // Toggle Village Customizer edit button visibility + trigger edit mode
            var editBtn = document.getElementById('edit-mode-toggle');
            if (editBtn) {
                var isHidden = editBtn.style.display === 'none' || !editBtn.style.display;
                editBtn.style.display = isHidden ? 'block' : 'none';
                // If showing, also activate edit mode; if hiding, deactivate
                if (window.villageCustomizer && typeof window.villageCustomizer.toggleEditMode === 'function') {
                    if (isHidden && !window.villageCustomizer.isEditMode) {
                        window.villageCustomizer.toggleEditMode();
                    } else if (!isHidden && window.villageCustomizer.isEditMode) {
                        window.villageCustomizer.toggleEditMode();
                    }
                }
            }
            if (window.MissionHouses && typeof window.MissionHouses.toggleEditMode === 'function') {
                window.MissionHouses.toggleEditMode();
            }
        }},
        { key: '6', icon: '📜', label: 'Skills', secondary: true, action: function() {
            if (typeof window.openBuildingPanel === 'function') window.openBuildingPanel('🏪 Market');
        }},
        { key: '7', icon: '⚡', label: 'Arena', secondary: true, action: function() {
            if (typeof window.openBuildingPanel === 'function') window.openBuildingPanel('🏟️ Arena');
            else if (window.showToast) window.showToast('Arena battles coming soon!', 'info');
        }},
        { key: '8', icon: '🏰', label: 'Allies', secondary: true, action: function() {
            if (typeof window.openBuildingPanel === 'function') window.openBuildingPanel('🏰 Rookery');
        }},
        { key: '9', icon: '🔊', label: 'Sound', secondary: true, action: function() {
            var isMuted = window.castleApp && window.castleApp.soundEnabled === false;
            if (window.castleAudio) {
                window.castleAudio.setMuted(!isMuted);
            } else {
                // Fallback — toggle via castleApp
                if (window.castleApp) window.castleApp.soundEnabled = isMuted;
            }
            // Update icon + scene toggle
            var btn = document.getElementById('btn-toggle-sound');
            if (btn) btn.textContent = isMuted ? '🔊' : '🔇';
            // Update hotbar slot icon (Weather is children[0], items start at children[1])
            var slot = hotbar.children[9]; // items[8] = Sound = children[9]
            if (slot) {
                slot.querySelector('span:first-child').textContent = isMuted ? '🔊' : '🔇';
                slot.querySelector('span:nth-child(2)').textContent = isMuted ? 'Sound' : 'Muted';
            }
        }},
        { key: '0', icon: '🌙', label: 'Night', secondary: true, action: function() {
            // Toggle forced day/night override
            window._forcedDayNight = window._forcedDayNight === 'night' ? 'day' : 'night';
            var isNight = window._forcedDayNight === 'night';
            // Weather is children[0], items start at children[1], Night is items[9] = children[10]
            var slot = hotbar.children[10];
            if (slot) {
                slot.querySelector('span:first-child').textContent = isNight ? '☀️' : '🌙';
                slot.querySelector('span:nth-child(2)').textContent = isNight ? 'Day' : 'Night';
            }
            // Apply lighting immediately
            if (window.castleApp && window.castleApp.applyForcedDayNight) {
                window.castleApp.applyForcedDayNight(window._forcedDayNight);
            } else if (window.castleApp) {
                var app = window.castleApp;
                if (app.sunLight) {
                    app.sunLight.intensity = isNight ? 0.15 : 1.8;
                    app.sunLight.color.setHex(isNight ? 0x334466 : 0xffe8cc);
                }
                if (app.ambientLight) {
                    app.ambientLight.intensity = isNight ? 0.06 : 0.45;
                    app.ambientLight.color.setHex(isNight ? 0x223355 : 0xfff5e0);
                }
                if (app.hemiLight) app.hemiLight.intensity = isNight ? 0.08 : 0.25;
                if (app.torchLights) app.torchLights.forEach(function(t) { t.intensity = isNight ? 5 : 2; });
                if (app.bloomPass) app.bloomPass.strength = isNight ? 0.7 : 0.25;
                var skyBg = document.getElementById('scene-container');
                if (skyBg) skyBg.style.background = isNight ? 'linear-gradient(180deg,#060b1a 0%,#0d1b3a 60%,#1a2040 100%)' : '';
            }
        }},
    ];

    // ── Weather button ──────────────────────────────────────────
    var WEATHER_CYCLE = [
        { id: 'clear',  icon: '☀️',  label: 'Clear'  },
        { id: 'cloudy', icon: '⛅',  label: 'Cloudy' },
        { id: 'rain',   icon: '🌧️', label: 'Rain'   },
        { id: 'snow',   icon: '❄️',  label: 'Snow'   },
        { id: 'fog',    icon: '🌫️', label: 'Fog'    },
    ];
    var _weatherIdx = 0;

    var weatherSlot = document.createElement('div');
    weatherSlot.id = 'hotbar-weather';
    weatherSlot.style.cssText = 'width:52px;height:52px;background:rgba(30,30,30,0.85);border:2px solid rgba(255,255,255,0.15);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:all 0.15s;position:relative;';
    weatherSlot.innerHTML = '<span id="hotbar-weather-icon" style="font-size:20px;line-height:1;">☀️</span>' +
        '<span id="hotbar-weather-label" style="font-size:8px;color:rgba(255,255,255,0.5);margin-top:1px;">Weather</span>';
    weatherSlot.addEventListener('mouseenter', function() { weatherSlot.style.borderColor = 'rgba(100,200,255,0.6)'; weatherSlot.style.transform = 'translateY(-2px)'; });
    weatherSlot.addEventListener('mouseleave', function() { weatherSlot.style.borderColor = 'rgba(255,255,255,0.15)'; weatherSlot.style.transform = 'none'; });
    weatherSlot.addEventListener('click', function() {
        _weatherIdx = (_weatherIdx + 1) % WEATHER_CYCLE.length;
        var w = WEATHER_CYCLE[_weatherIdx];
        document.getElementById('hotbar-weather-icon').textContent = w.icon;
        document.getElementById('hotbar-weather-label').textContent = w.label;
        weatherSlot.style.borderColor = 'rgba(100,200,255,0.8)';
        setTimeout(function() { weatherSlot.style.borderColor = 'rgba(255,255,255,0.15)'; }, 300);
        if (window.castleWeather && typeof window.castleWeather.setWeather === 'function') {
            window.castleWeather.setWeather(w.id);
        }
    });
    hotbar.appendChild(weatherSlot);

    var _hotbarExpanded = false;
    var secondarySlots = [];
    items.forEach(function(item) {
        var slot = document.createElement('div');
        slot.style.cssText = 'width:52px;height:52px;background:rgba(30,30,30,0.85);border:2px solid rgba(255,255,255,0.15);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:all 0.15s;position:relative;';
        if (item.secondary) slot.style.display = 'none';
        slot.innerHTML = '<span style="font-size:20px;line-height:1;">' + item.icon + '</span><span style="font-size:8px;color:rgba(255,255,255,0.5);margin-top:1px;">' + item.label + '</span><span style="position:absolute;top:2px;left:4px;font-size:9px;color:rgba(255,255,255,0.3);">' + item.key + '</span>';
        slot.title = item.label + ' [' + item.key + ']';
        slot.addEventListener('mouseenter', function() { slot.style.borderColor = 'rgba(255,200,50,0.6)'; slot.style.transform = 'translateY(-2px)'; });
        slot.addEventListener('mouseleave', function() { slot.style.borderColor = 'rgba(255,255,255,0.15)'; slot.style.transform = 'none'; });
        slot.addEventListener('click', function() { item.action(); });
        if (item.secondary) secondarySlots.push(slot);
        hotbar.appendChild(slot);
    });
    // More button to expand secondary items
    var moreSlot = document.createElement('div');
    moreSlot.style.cssText = 'width:52px;height:52px;background:rgba(30,30,30,0.85);border:2px solid rgba(255,255,255,0.1);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:all 0.15s;position:relative;';
    moreSlot.innerHTML = '<span style="font-size:16px;line-height:1;opacity:0.5;">•••</span><span style="font-size:8px;color:rgba(255,255,255,0.3);margin-top:1px;">More</span>';
    moreSlot.title = 'Toggle extra controls';
    moreSlot.addEventListener('mouseenter', function() { moreSlot.style.borderColor = 'rgba(255,200,50,0.4)'; });
    moreSlot.addEventListener('mouseleave', function() { moreSlot.style.borderColor = 'rgba(255,255,255,0.1)'; });
    moreSlot.addEventListener('click', function() {
        _hotbarExpanded = !_hotbarExpanded;
        secondarySlots.forEach(function(s) { s.style.display = _hotbarExpanded ? 'flex' : 'none'; });
        moreSlot.querySelector('span').textContent = _hotbarExpanded ? '✕' : '•••';
    });
    hotbar.appendChild(moreSlot);

    // ── U6: Notification Bell ──────────────────────────────────────────
    var bellSlot = document.createElement('div');
    bellSlot.id = 'hotbar-bell';
    bellSlot.style.cssText = 'width:52px;height:52px;background:rgba(30,30,30,0.85);border:2px solid rgba(255,255,255,0.15);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:all 0.15s;position:relative;';
    bellSlot.innerHTML = '<span style="font-size:20px;line-height:1;">🔔</span>' +
        '<span style="font-size:9px;color:rgba(255,255,255,0.6);line-height:1;margin-top:2px;">Notifs</span>' +
        '<span id="notif-bell-badge" style="display:none;position:absolute;top:2px;right:2px;' +
        'background:#ef4444;color:white;font-size:9px;font-weight:700;min-width:16px;height:16px;' +
        'border-radius:8px;align-items:center;justify-content:center;font-family:sans-serif;"></span>';
    bellSlot.addEventListener('mouseenter', function() { bellSlot.style.borderColor = 'rgba(201,169,89,0.6)'; });
    bellSlot.addEventListener('mouseleave', function() { bellSlot.style.borderColor = 'rgba(255,255,255,0.15)'; });

    // Bell dropdown
    bellSlot.addEventListener('click', function(e) {
        e.stopPropagation();
        var existing = document.getElementById('notif-dropdown');
        if (existing) { existing.remove(); return; }

        var log = (window.NotificationLog && window.NotificationLog.getLog) ? window.NotificationLog.getLog() : [];
        if (window.NotificationLog && window.NotificationLog.markAllRead) window.NotificationLog.markAllRead();

        var dropdown = document.createElement('div');
        dropdown.id = 'notif-dropdown';
        dropdown.style.cssText = 'position:fixed;bottom:72px;right:20px;width:320px;max-height:400px;' +
            'background:rgba(15,25,50,0.96);border:1px solid rgba(201,169,89,0.4);border-radius:10px;' +
            'z-index:1500;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.5);backdrop-filter:blur(12px);' +
            'font-family:Crimson Text,serif;';

        var header = '<div style="padding:10px 14px;border-bottom:1px solid rgba(201,169,89,0.2);' +
            'display:flex;align-items:center;justify-content:space-between;">' +
            '<span style="font-family:MedievalSharp,Cinzel,serif;font-size:13px;color:#c9a959;">🔔 Royal Notices</span>' +
            '<span style="font-size:10px;color:rgba(168,162,153,0.5);">' + log.length + ' total</span></div>';

        var body = '';
        if (log.length === 0) {
            body = '<div style="padding:20px;text-align:center;color:rgba(168,162,153,0.5);font-size:12px;">No notifications yet.<br>The realm is quiet.</div>';
        } else {
            body = '<div style="max-height:340px;overflow-y:auto;">';
            var typeIcons = { success:'⚔️', info:'📜', warning:'⚠️', error:'🔴', agent:'🛡️', mission:'🏰' };
            log.forEach(function(n, idx) {
                var icon = typeIcons[n.type] || '📜';
                var ago = _relativeTime(n.timestamp);
                var preview = n.message;
                if (n.fullContent) {
                    var snip = n.fullContent.substring(0, 80).replace(/\n/g, ' ');
                    if (n.fullContent.length > 80) snip += '…';
                    preview += ' — ' + snip;
                }
                var unreadDot = !n.read ? '<span style="width:6px;height:6px;border-radius:3px;background:#c9a959;flex-shrink:0;"></span>' : '';
                body += '<div class="notif-row" data-idx="' + idx + '" style="padding:8px 14px;border-bottom:1px solid rgba(201,169,89,0.08);' +
                    'cursor:pointer;transition:background 0.15s;display:flex;gap:8px;align-items:flex-start;" ' +
                    'onmouseenter="this.style.background=\'rgba(201,169,89,0.06)\'" ' +
                    'onmouseleave="this.style.background=\'transparent\'">' +
                    '<span style="font-size:14px;flex-shrink:0;margin-top:1px;">' + icon + '</span>' +
                    '<div style="flex:1;min-width:0;">' +
                        '<div style="font-size:12px;color:rgba(220,210,195,0.9);line-height:1.4;overflow:hidden;text-overflow:ellipsis;' +
                        'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">' + _escHtml(preview) + '</div>' +
                        '<div style="font-size:9px;color:rgba(168,162,153,0.4);margin-top:2px;">' + ago + '</div>' +
                    '</div>' +
                    unreadDot +
                '</div>';
            });
            body += '</div>';
        }

        dropdown.innerHTML = header + body;
        document.body.appendChild(dropdown);

        // Wire click on rows → show full content
        dropdown.querySelectorAll('.notif-row').forEach(function(row) {
            row.addEventListener('click', function() {
                var idx = parseInt(row.dataset.idx);
                var entry = log[idx];
                if (entry && entry.fullContent && window.NotificationLog && window.NotificationLog.showPopup) {
                    dropdown.remove();
                    window.NotificationLog.showPopup(entry.fullContent);
                }
            });
        });

        // Close on outside click
        setTimeout(function() {
            document.addEventListener('click', function _closeNotif(ev) {
                if (!dropdown.contains(ev.target) && ev.target !== bellSlot && !bellSlot.contains(ev.target)) {
                    dropdown.remove();
                    document.removeEventListener('click', _closeNotif);
                }
            });
        }, 100);
    });

    function _relativeTime(ts) {
        var diff = Date.now() - ts;
        if (diff < 60000) return 'just now';
        if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
        if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
        return Math.floor(diff / 86400000) + 'd ago';
    }
    function _escHtml(s) {
        return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    hotbar.appendChild(bellSlot);

    document.addEventListener('keydown', function(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        var idx = parseInt(e.key) - 1;
        if (idx >= 0 && idx < items.length) {
            hotbar.children[idx].click();
            hotbar.children[idx].style.borderColor = 'rgba(255,200,50,0.9)';
            setTimeout(function() { hotbar.children[idx].style.borderColor = 'rgba(255,255,255,0.15)'; }, 200);
        }
    });

    // Remove floating buttons on the right side (they duplicate hotbar)
    setTimeout(function() {
        var floatingBtns = document.querySelectorAll('.theme-floating-btn, .floating-actions');
        floatingBtns.forEach(function(btn) { btn.style.display = 'none'; });
    }, 1000);
})();
