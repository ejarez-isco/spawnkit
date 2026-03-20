/**
 * Medieval Chat Submenu
 * Shows options: Kingdom, Allies, Council
 */
(function() {
    'use strict';

    function showChatSubmenu() {
        // Remove existing submenu if any
        const existing = document.getElementById('medievalChatSubmenu');
        if (existing) {
            existing.remove();
        }

        const submenuHTML = `
            <div id="medievalChatSubmenu" class="medieval-submenu">
                <div class="submenu-backdrop" onclick="hideChatSubmenu()"></div>
                <div class="submenu-panel">
                    <div class="submenu-header">
                        <h3>💬 Communications</h3>
                        <button class="submenu-close" onclick="hideChatSubmenu()">×</button>
                    </div>
                    <div class="submenu-options">
                        <button class="submenu-option" onclick="openKingdomChat()">
                            <span class="option-icon">🏰</span>
                            <div class="option-content">
                                <div class="option-title">Kingdom</div>
                                <div class="option-desc">Local realm chat</div>
                            </div>
                        </button>
                        
                        <button class="submenu-option" onclick="openAlliesPanel()">
                            <span class="option-icon">⚔️</span>
                            <div class="option-content">
                                <div class="option-title">Allies</div>
                                <div class="option-desc">Fleet communication</div>
                            </div>
                        </button>
                        
                        <button class="submenu-option" onclick="openCouncilChat()">
                            <span class="option-icon">🤝</span>
                            <div class="option-content">
                                <div class="option-title">Council</div>
                                <div class="option-desc">Agent coordination</div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', submenuHTML);
        
        setTimeout(() => {
            document.getElementById('medievalChatSubmenu').classList.add('visible');
        }, 10);
    }

    function hideChatSubmenu() {
        const submenu = document.getElementById('medievalChatSubmenu');
        if (submenu) {
            submenu.classList.remove('visible');
            setTimeout(() => {
                submenu.remove();
            }, 300);
        }
    }

    function openKingdomChat() {
        hideChatSubmenu();
        
        // Original chat functionality
        var chatEl = document.getElementById('medievalChat');
        if (chatEl) {
            chatEl.style.display = 'flex';
            chatEl.style.flexDirection = 'column';
            if (window.ThemeChat) ThemeChat.show();
        }
    }

    function openAlliesPanel() {
        hideChatSubmenu();
        
        // FleetKit / Allies
        if (typeof window.openBuildingPanel === 'function') {
            window.openBuildingPanel('🏰 Rookery');
        }
    }

    function openCouncilChat() {
        hideChatSubmenu();
        
        // F013: Agent Communication
        if (window.AgentComm && typeof window.AgentComm.showCommunicationPanel === 'function') {
            window.AgentComm.showCommunicationPanel();
        }
    }

    // Global functions
    window.showChatSubmenu = showChatSubmenu;
    window.hideChatSubmenu = hideChatSubmenu;
    window.openKingdomChat = openKingdomChat;
    window.openAlliesPanel = openAlliesPanel;
    window.openCouncilChat = openCouncilChat;

    // Inject styles
    if (!document.getElementById('medieval-submenu-styles')) {
        const style = document.createElement('style');
        style.id = 'medieval-submenu-styles';
        style.textContent = `
            .medieval-submenu {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 15000;
                display: flex;
                align-items: center;
                justify-content: center;
                opacity: 0;
                transition: opacity 0.3s ease;
                pointer-events: none;
            }

            .medieval-submenu.visible {
                opacity: 1;
                pointer-events: all;
            }

            .submenu-backdrop {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.6);
                backdrop-filter: blur(4px);
            }

            .submenu-panel {
                background: linear-gradient(135deg, #F5DEB3, #DEB887);
                border: 4px solid #8B4513;
                border-radius: 20px;
                width: 400px;
                max-width: 90vw;
                box-shadow: 
                    0 20px 40px rgba(0, 0, 0, 0.4),
                    inset 0 2px 10px rgba(255, 255, 255, 0.3);
                position: relative;
                transform: scale(0.9);
                transition: transform 0.3s ease;
            }

            .medieval-submenu.visible .submenu-panel {
                transform: scale(1);
            }

            .submenu-header {
                padding: 20px 24px 16px;
                border-bottom: 3px solid #8B4513;
                background: linear-gradient(135deg, #D2B48C, #DEB887);
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-radius: 16px 16px 0 0;
            }

            .submenu-header h3 {
                margin: 0;
                font-size: 20px;
                font-weight: bold;
                color: #654321;
                text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
                font-family: 'Cinzel', 'Times New Roman', serif;
            }

            .submenu-close {
                background: rgba(139, 69, 19, 0.2);
                border: 2px solid #8B4513;
                border-radius: 50%;
                width: 32px;
                height: 32px;
                font-size: 18px;
                color: #654321;
                cursor: pointer;
                transition: all 0.2s ease;
                font-weight: bold;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            .submenu-close:hover {
                background: rgba(139, 69, 19, 0.4);
                transform: scale(1.1);
            }

            .submenu-options {
                padding: 24px;
                display: flex;
                flex-direction: column;
                gap: 16px;
            }

            .submenu-option {
                display: flex;
                align-items: center;
                padding: 16px;
                background: rgba(245, 222, 179, 0.8);
                border: 2px solid #8B4513;
                border-radius: 12px;
                cursor: pointer;
                transition: all 0.2s ease;
                font-family: 'Cinzel', 'Times New Roman', serif;
            }

            .submenu-option:hover {
                background: linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 165, 0, 0.1));
                border-color: #FFD700;
                transform: translateY(-2px);
                box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
            }

            .option-icon {
                font-size: 28px;
                margin-right: 16px;
                width: 40px;
                text-align: center;
            }

            .option-content {
                flex: 1;
                text-align: left;
            }

            .option-title {
                font-size: 16px;
                font-weight: bold;
                color: #654321;
                margin-bottom: 4px;
            }

            .option-desc {
                font-size: 13px;
                color: #8B4513;
                font-style: italic;
            }

            /* Mobile responsive */
            @media (max-width: 480px) {
                .submenu-panel {
                    width: 320px;
                }

                .submenu-options {
                    padding: 16px;
                    gap: 12px;
                }

                .submenu-option {
                    padding: 12px;
                }

                .option-icon {
                    font-size: 24px;
                    margin-right: 12px;
                }

                .option-title {
                    font-size: 14px;
                }

                .option-desc {
                    font-size: 12px;
                }
            }
        `;
        document.head.appendChild(style);
    }

})();