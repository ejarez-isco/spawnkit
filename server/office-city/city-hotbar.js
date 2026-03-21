/* city-hotbar.js — Office City bottom hotbar toolbar (IIFE) */
(function() {
    'use strict';

    var hotbar = document.getElementById('city-hotbar');
    if (!hotbar) return;

    // Guard: only run once (prevents duplicate slots on script re-injection)
    if (hotbar._hotbarInited) return;
    hotbar._hotbarInited = true;

    // ── Hotbar Items Configuration ──
    var items = [
        // PRIMARY: Always visible
        { 
            key: '1', 
            icon: '🗡️', 
            label: 'Missions', 
            action: function() {
                if (typeof window.openCityPanel === 'function') {
                    window.openCityPanel('missions');
                }
            }
        },
        { 
            key: '2', 
            icon: '💬', 
            label: 'Chat', 
            action: function() {
                if (typeof window.openCityPanel === 'function') {
                    window.openCityPanel('chat');
                }
            }
        },
        { 
            key: '3', 
            icon: '📊', 
            label: 'Dashboard', 
            action: function() {
                if (typeof window.openCityPanel === 'function') {
                    window.openCityPanel('dashboard');
                }
            }
        },
        { 
            key: '4', 
            icon: '🗺️', 
            label: 'Map', 
            action: function() {
                if (window.CityMinimap && window.CityMinimap.toggle) {
                    window.CityMinimap.toggle();
                } else {
                    if (window.cityApp) window.cityApp.resetCamera();
                }
            }
        },
        // SECONDARY: Behind More button
        { 
            key: '5', 
            icon: '🔨', 
            label: 'Edit', 
            secondary: true,
            action: function() {
                if (window.cityApp && window.cityApp.toggleEditMode) {
                    window.cityApp.toggleEditMode();
                }
                showToast('Edit mode toggled', 'info');
            }
        },
        { 
            key: '6', 
            icon: '📋', 
            label: 'Skills', 
            secondary: true,
            action: function() {
                if (typeof window.openCityPanel === 'function') {
                    window.openCityPanel('skills');
                }
            }
        },
        { 
            key: '7', 
            icon: '⚡', 
            label: 'Arena', 
            secondary: true,
            action: function() {
                if (typeof window.openCityPanel === 'function') {
                    window.openCityPanel('arena');
                }
            }
        },
        { 
            key: '8', 
            icon: '🏘️', 
            label: 'Districts', 
            secondary: true,
            action: function() {
                if (typeof window.openCityPanel === 'function') {
                    window.openCityPanel('districts');
                }
            }
        },
        { 
            key: '9', 
            icon: '🔊', 
            label: 'Sound', 
            secondary: true,
            action: function() {
                toggleSound();
            }
        },
        { 
            key: '0', 
            icon: '🌙', 
            label: 'Night', 
            secondary: true,
            action: function() {
                toggleDayNight();
            }
        }
    ];

    // ── Weather States ──
    var weatherStates = ['☀️', '⛅', '🌧️', '❄️', '🌫️'];
    var weatherLabels = ['Clear', 'Cloudy', 'Rain', 'Snow', 'Fog'];
    var currentWeatherIndex = 0;

    // ── Notification State ──
    var notificationDropdownVisible = false;

    // ── Inject Hotbar CSS ──
    var style = document.createElement('style');
    style.textContent = 
        '#city-hotbar { position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); ' +
        'display: flex; gap: 8px; padding: 12px; background: rgba(15,23,42,0.9); ' +
        'border: 1px solid rgba(148,163,184,0.3); border-radius: 16px; backdrop-filter: blur(10px); z-index: 100; }' +
        
        '.hotbar-slot { width: 52px; height: 52px; background: rgba(15,23,42,0.85); ' +
        'border: 1px solid rgba(148,163,184,0.2); border-radius: 10px; ' +
        'display: flex; flex-direction: column; align-items: center; justify-content: center; ' +
        'cursor: pointer; position: relative; transition: all 0.2s ease; font-size: 20px; }' +
        
        '.hotbar-slot:hover { border-color: rgba(59,130,246,0.6); transform: translateY(-2px); ' +
        'box-shadow: 0 8px 25px rgba(59,130,246,0.2); }' +
        
        '.hotbar-slot.active { border-color: rgba(59,130,246,0.8); background: rgba(59,130,246,0.1); }' +
        
        '.hotbar-key { position: absolute; top: 2px; left: 4px; font-size: 9px; ' +
        'color: rgba(148,163,184,0.6); font-weight: 500; }' +
        
        '.hotbar-more { background: rgba(30,41,59,0.8) !important; }' +
        '.hotbar-more:hover { background: rgba(51,65,85,0.9) !important; }' +
        
        '.hotbar-secondary { display: none; }' +
        '.hotbar-secondary.visible { display: flex; }' +
        
        '.notification-dropdown { position: absolute; bottom: 60px; right: 0; width: 280px; ' +
        'background: rgba(15,23,42,0.95); border: 1px solid rgba(148,163,184,0.2); ' +
        'border-radius: 12px; padding: 12px; backdrop-filter: blur(15px); display: none; }' +
        
        '.notification-item { padding: 8px; border-radius: 8px; margin-bottom: 6px; ' +
        'background: rgba(30,41,59,0.4); border: 1px solid rgba(148,163,184,0.1); }' +
        
        '.notification-header { font-weight: 600; color: #f8fafc; font-size: 12px; }' +
        '.notification-text { color: #cbd5e1; font-size: 11px; margin-top: 2px; }' +
        '.notification-time { color: #64748b; font-size: 10px; }';
    
    document.head.appendChild(style);

    // ── Primary Items Render ──
    function renderPrimaryItems() {
        var primaryItems = items.filter(function(item) { return !item.secondary; });
        
        primaryItems.forEach(function(item) {
            var slot = document.createElement('div');
            slot.className = 'hotbar-slot';
            slot.innerHTML = '<span class="hotbar-key">' + item.key + '</span>' + item.icon;
            slot.title = item.label;
            slot.addEventListener('click', item.action);
            hotbar.appendChild(slot);
        });

        // Weather cycle button
        var weatherSlot = document.createElement('div');
        weatherSlot.className = 'hotbar-slot';
        weatherSlot.innerHTML = weatherStates[currentWeatherIndex];
        weatherSlot.title = 'Weather: ' + weatherLabels[currentWeatherIndex];
        weatherSlot.addEventListener('click', cycleWeather);
        hotbar.appendChild(weatherSlot);

        // Notification bell
        var notificationSlot = document.createElement('div');
        notificationSlot.className = 'hotbar-slot';
        notificationSlot.style.position = 'relative';
        notificationSlot.innerHTML = '🔔';
        notificationSlot.title = 'Notifications';
        
        var dropdown = document.createElement('div');
        dropdown.className = 'notification-dropdown';
        dropdown.innerHTML = renderNotifications();
        notificationSlot.appendChild(dropdown);
        
        notificationSlot.addEventListener('click', function(e) {
            e.stopPropagation();
            toggleNotifications();
        });
        
        hotbar.appendChild(notificationSlot);

        // More button
        var moreSlot = document.createElement('div');
        moreSlot.className = 'hotbar-slot hotbar-more';
        moreSlot.innerHTML = '•••';
        moreSlot.title = 'More Tools';
        moreSlot.addEventListener('click', toggleSecondary);
        hotbar.appendChild(moreSlot);
    }

    // ── Secondary Items Render ──
    function renderSecondaryItems() {
        var secondaryItems = items.filter(function(item) { return item.secondary; });
        
        secondaryItems.forEach(function(item) {
            var slot = document.createElement('div');
            slot.className = 'hotbar-slot hotbar-secondary';
            slot.innerHTML = '<span class="hotbar-key">' + item.key + '</span>' + item.icon;
            slot.title = item.label;
            slot.addEventListener('click', function() {
                item.action();
                hideSecondary();
            });
            hotbar.appendChild(slot);
        });
    }

    // ── Toggle Functions ──
    function toggleSecondary() {
        var secondarySlots = hotbar.querySelectorAll('.hotbar-secondary');
        var isVisible = secondarySlots[0] && secondarySlots[0].classList.contains('visible');
        
        secondarySlots.forEach(function(slot) {
            if (isVisible) {
                slot.classList.remove('visible');
            } else {
                slot.classList.add('visible');
            }
        });
    }

    function hideSecondary() {
        var secondarySlots = hotbar.querySelectorAll('.hotbar-secondary');
        secondarySlots.forEach(function(slot) {
            slot.classList.remove('visible');
        });
    }

    function cycleWeather() {
        currentWeatherIndex = (currentWeatherIndex + 1) % weatherStates.length;
        var weatherSlot = hotbar.querySelector('[title^="Weather"]');
        if (weatherSlot) {
            weatherSlot.innerHTML = weatherStates[currentWeatherIndex];
            weatherSlot.title = 'Weather: ' + weatherLabels[currentWeatherIndex];
        }
        
        // Apply weather effect
        var weatherId = weatherLabels[currentWeatherIndex].toLowerCase();
        if (window.CityWeather && window.CityWeather.setWeather) {
            window.CityWeather.setWeather(weatherId);
        }
        
        showToast('Weather: ' + weatherLabels[currentWeatherIndex], 'info');
    }

    function toggleNotifications() {
        var dropdown = hotbar.querySelector('.notification-dropdown');
        if (!dropdown) return;
        
        notificationDropdownVisible = !notificationDropdownVisible;
        dropdown.style.display = notificationDropdownVisible ? 'block' : 'none';
    }

    function renderNotifications() {
        return '<div class="notification-item">' +
               '<div class="notification-header">System Status</div>' +
               '<div class="notification-text">All systems operational</div>' +
               '<div class="notification-time">2 min ago</div>' +
               '</div>' +
               '<div class="notification-item">' +
               '<div class="notification-header">Mission Update</div>' +
               '<div class="notification-text">New task assigned</div>' +
               '<div class="notification-time">5 min ago</div>' +
               '</div>';
    }

    // ── Sound & Day/Night Functions ──
    function toggleSound() {
        var soundEnabled = localStorage.getItem('citySound') !== 'false';
        soundEnabled = !soundEnabled;
        localStorage.setItem('citySound', soundEnabled);
        
        if (window.CityAudio && window.CityAudio.setMuted) {
            window.CityAudio.setMuted(!soundEnabled);
        }
        if (window.cityApp) {
            window.cityApp.soundEnabled = soundEnabled;
        }
        
        showToast('Sound ' + (soundEnabled ? 'enabled' : 'disabled'), 'info');
    }

    function toggleDayNight() {
        if (window.CitySky && window.CitySky.toggleNight) {
            window.CitySky.toggleNight();
        }
        showToast('Day/Night toggled', 'info');
    }

    // ── Keyboard Handler ──
    document.addEventListener('keydown', function(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        var key = e.key;
        var item = items.find(function(item) { return item.key === key; });
        
        if (item) {
            e.preventDefault();
            item.action();
            
            // Visual feedback - flash the corresponding slot
            var slots = hotbar.querySelectorAll('.hotbar-slot');
            var index = items.indexOf(item);
            if (index < slots.length) {
                var slot = slots[index];
                slot.classList.add('active');
                setTimeout(function() {
                    slot.classList.remove('active');
                }, 150);
            }
        }
    });

    // ── Click Outside Handler ──
    document.addEventListener('click', function(e) {
        if (!hotbar.contains(e.target)) {
            hideSecondary();
            notificationDropdownVisible = false;
            var dropdown = hotbar.querySelector('.notification-dropdown');
            if (dropdown) dropdown.style.display = 'none';
        }
    });

    // ── Toast Helper ──
    function showToast(message, type) {
        if (window.showToast) {
            window.showToast(message, type);
        } else {
            console.log('🏙️ [Hotbar] ' + message);
        }
    }

    // ── Initialize Hotbar ──
    function initHotbar() {
        hotbar.innerHTML = ''; // Clear any existing content
        renderPrimaryItems();
        renderSecondaryItems();
        console.log('🏙️ [City Hotbar] Initialized with ' + items.length + ' items');
    }

    // ── Auto-initialize on DOM ready ──
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHotbar);
    } else {
        initHotbar();
    }

    // ── Export API ──
    window.CityHotbar = {
        init: initHotbar
    };

})();