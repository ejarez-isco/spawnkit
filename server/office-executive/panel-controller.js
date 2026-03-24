/**
 * SpawnKit Panel Controller v1.0
 * Manages open/close for ALL overlay panels
 * Ensures single-panel-open rule and proper close on backdrop/escape
 * Debug logging: [PanelCtrl] prefix
 */
(function() {
  "use strict";

  console.log("[PanelCtrl] Initializing panel controller v1.0");

  // All overlay IDs and their classes
  var PANELS = {
    mailbox:        { id: "mailboxOverlay",        cls: "open" },
    todo:           { id: "todoOverlay",           cls: "open" },
    meeting:        { id: "meetingOverlay",         cls: "open" },
    detail:         { id: "detailOverlay",          cls: "open" },
    chat:           { id: "chatOverlay",            cls: "open" },
    cron:           { id: "cronOverlay",            cls: "open" },
    memory:         { id: "memoryOverlay",          cls: "open" },
    missions:       { id: "missionsOverlay",        cls: "open" },
    settings:       { id: "settingsOverlay",        cls: "open" },
    remote:         { id: "remoteOverlay",          cls: "open" },
    chatHistory:    { id: "chatHistoryOverlay",     cls: "open" },
    addAgent:       { id: "addAgentOverlay",        cls: "open" },
    orchestration:  { id: "orchestrationOverlay",   cls: "open" },
    themePicker:    { id: "themePickerOverlay",      cls: "open" },
    missionControl: { id: "missionControlOverlay",  cls: "visible" }
  };

  var currentPanel = null;

  /**
   * Close ALL panels
   */
  function closeAll(except) {
    console.log("[PanelCtrl] closeAll (except: " + (except || "none") + ")");
    Object.keys(PANELS).forEach(function(key) {
      if (key === except) return;
      var cfg = PANELS[key];
      var el = document.getElementById(cfg.id);
      if (el) {
        el.classList.remove(cfg.cls);
        // BUG-007 fix: missionControl uses both "open" + "visible" + inline display
        if (key === "missionControl") {
          el.classList.remove("open", "visible");
          el.style.display = "none";
          console.log("[PanelCtrl] Force-closed missionControl overlay");
        }
        el.setAttribute("aria-hidden", "true");
      }
    });
    if (!except) {
      currentPanel = null;
      document.body.style.overflow = "";
    }
  }

  /**
   * Open a specific panel (closes all others first)
   */
  function openPanel(name) {
    var cfg = PANELS[name];
    if (!cfg) {
      console.warn("[PanelCtrl] Unknown panel: " + name);
      return;
    }
    var el = document.getElementById(cfg.id);
    if (!el) {
      console.warn("[PanelCtrl] Panel element not found: " + cfg.id);
      return;
    }

    // Close all other panels first
    closeAll(name);

    // Open this one
    console.log("[PanelCtrl] Opening panel: " + name + " (" + cfg.id + ")");
    el.classList.add(cfg.cls);
    el.setAttribute("aria-hidden", "false");
    currentPanel = name;
  }

  /**
   * Close a specific panel
   */
  function closePanel(name) {
    var cfg = PANELS[name];
    if (!cfg) return;
    var el = document.getElementById(cfg.id);
    if (!el) return;

    console.log("[PanelCtrl] Closing panel: " + name);
    el.classList.remove(cfg.cls);
    el.setAttribute("aria-hidden", "true");
    if (currentPanel === name) {
      currentPanel = null;
      document.body.style.overflow = "";
    }
  }

  /**
   * Toggle a panel
   */
  function togglePanel(name) {
    var cfg = PANELS[name];
    if (!cfg) return;
    var el = document.getElementById(cfg.id);
    if (!el) return;
    if (el.classList.contains(cfg.cls)) {
      closePanel(name);
    } else {
      openPanel(name);
    }
  }

  // === Register global open/close functions ===

  // Mailbox
  window.openMailbox = function(tab) {
    console.log("[PanelCtrl] openMailbox tab=" + (tab || "default"));
    openPanel("mailbox");
  };
  window.closeMailbox = function() { closePanel("mailbox"); };

  // Todo
  window.openTodoPanel = function() { openPanel("todo"); };
  window.closeTodoPanel = function() { closePanel("todo"); };

  // Meeting / Boardroom
  window.openMeetingPanel = function() { openPanel("meeting"); };
  window.closeMeetingPanel = function() { closePanel("meeting"); };

  // Agent Detail
  window.openDetailPanel = function(agentId) {
    console.log("[PanelCtrl] openDetailPanel agent=" + (agentId || "unknown"));
    openPanel("detail");
  };
  window.closeDetailPanel = function() { closePanel("detail"); };

  // Chat
  window.openChatPanel = function() { openPanel("chat"); };
  window.closeChatPanel = function() { closePanel("chat"); };

  // Cron / Scheduled Tasks
  window.openCronPanel = function() { openPanel("cron"); };
  window.openCronsPanel = window.openCronPanel; // alias
  window.closeCronPanel = function() { closePanel("cron"); };

  // Memory
  window.openMemoryPanel = function() { openPanel("memory"); };
  window.closeMemoryPanel = function() { closePanel("memory"); };

  // Missions
  window.openMissionsPanel = function() { openPanel("missions"); if (typeof window._renderMissions === "function") window._renderMissions(); };
  window.closeMissionsPanel = function() { closePanel("missions"); };

  // Settings
  window.openSettingsPanel = function() { openPanel("settings"); };
  window.closeSettingsPanel = function() { closePanel("settings"); };

  // Remote Offices
  window.openRemotePanel = function() { openPanel("remote"); };
  window.closeRemotePanel = function() { closePanel("remote"); };

  // Chat History
  window.openChatHistory = function() { openPanel("chatHistory"); };
  window.closeChatHistory = function() { closePanel("chatHistory"); };

  // Add Agent
  window.openAddAgentWizard = function() { openPanel("addAgent"); };
  window.closeAddAgentWizard = function() { closePanel("addAgent"); };

  // Orchestration
  window.openOrchestrationPanel = function() { openPanel("orchestration"); };
  window.closeOrchestrationPanel = function() { closePanel("orchestration"); };

  // Theme Picker
  window.openThemePicker = function() { openPanel("themePicker"); };
  window.closeThemePicker = function() { closePanel("themePicker"); };

  // Mission Control
  window.openMissionControl = function() { if (window.openActiveMissions) window.openActiveMissions(); };
  window.closeMissionControl = function() { /* v1.77.0: no-op */ };

  // Communications (alias for mailbox)
  window.openCommunicationsPanel = function() { openPanel("mailbox"); };

  // Keep closeAllPanels working
  window.closeAllPanels = closeAll;

  // === Escape key handler ===
  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape" && currentPanel) {
      console.log("[PanelCtrl] Escape pressed, closing: " + currentPanel);
      closePanel(currentPanel);
    }
  });

  // === Backdrop click handler for all overlays ===
  function setupBackdropClicks() {
    Object.keys(PANELS).forEach(function(key) {
      var cfg = PANELS[key];
      var el = document.getElementById(cfg.id);
      if (!el) return;

      el.addEventListener("click", function(e) {
        // Only close if clicking the overlay backdrop itself (not panel content)
        if (e.target === el) {
          console.log("[PanelCtrl] Backdrop click on: " + key);
          closePanel(key);
        }
      });
    });
  }

  // === Wire up close buttons ===
  function setupCloseButtons() {
    // Find all × close buttons inside overlays
    Object.keys(PANELS).forEach(function(key) {
      var cfg = PANELS[key];
      var el = document.getElementById(cfg.id);
      if (!el) return;

      var closeBtns = el.querySelectorAll("[onclick*=close], [onclick*=remove]");
      closeBtns.forEach(function(btn) {
        // Override onclick to use our controller
        btn.addEventListener("click", function(e) {
          e.stopPropagation();
          closePanel(key);
        });
      });
    });
  }

  // === Initialize ===
  function init() {
    console.log("[PanelCtrl] Setting up backdrop clicks and close buttons");
    setupBackdropClicks();
    setupCloseButtons();

    // Wire quick action buttons
    wireQuickActions();
    
    console.log("[PanelCtrl] Panel controller ready. Panels registered:", Object.keys(PANELS).length);
  }

  function wireQuickActions() {
    // Wire the "Add Agent" button
    var addAgentBtns = document.querySelectorAll("[onclick*=addAgent], [data-action=addAgent]");
    addAgentBtns.forEach(function(btn) {
      btn.addEventListener("click", function() {
        window.openAddAgentWizard();
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Expose controller for debugging
  window.PanelCtrl = {
    open: openPanel,
    close: closePanel,
    toggle: togglePanel,
    closeAll: closeAll,
    current: function() { return currentPanel; },
    panels: PANELS
  };

})();
