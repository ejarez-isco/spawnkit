// SpawnKit "Upgrade to Pro" Button Integration - IIFE Version
(function() {
    'use strict';
    
    const upgradeButtonHTML = `
<div id="upgrade-banner" style="
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    cursor: pointer;
    font-weight: 600;
    z-index: 1000;
    transition: all 0.3s ease;
">
    ✨ Upgrade to Pro - €29.99/mo
</div>`;

    const upgradeModalHTML = `
<div id="upgrade-modal" style="
    display: none;
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.7);
    z-index: 2000;
">
    <div style="
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        border-radius: 12px;
        padding: 30px;
        max-width: 450px;
        width: 90%;
        text-align: center;
    ">
        <h2 style="margin: 0 0 20px 0; color: #333;">SpawnKit Pro</h2>
        <p style="color: #666; margin-bottom: 25px;">
            Unlock unlimited agents, advanced features, and priority support for €29.99/month.
        </p>
        <div style="margin: 20px 0;">
            <div style="margin: 10px 0;">✅ Unlimited AI Agents</div>
            <div style="margin: 10px 0;">✅ Advanced Missions</div>
            <div style="margin: 10px 0;">✅ Priority Support</div>
            <div style="margin: 10px 0;">✅ Custom Integrations</div>
        </div>
        <button onclick="proceedToCheckout()" style="
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 15px 30px;
            border-radius: 6px;
            font-weight: 600;
            cursor: pointer;
            font-size: 16px;
            margin: 10px 5px;
        ">Subscribe Now - €29.99/mo</button>
        <button onclick="closeUpgradeModal()" style="
            background: #f5f5f5;
            color: #666;
            border: none;
            padding: 15px 30px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 16px;
            margin: 10px 5px;
        ">Maybe Later</button>
    </div>
</div>`;

    // Global functions
    window.initiateUpgrade = function() {
        document.getElementById('upgrade-modal').style.display = 'block';
    };

    window.closeUpgradeModal = function(event) {
        if (!event || event.target.id === 'upgrade-modal') {
            document.getElementById('upgrade-modal').style.display = 'none';
        }
    };

    window.proceedToCheckout = function() {
        window.open('https://spawnkit.lemonsqueezy.com/checkout', '_blank');
    };

    // Initialize immediately
    function init() {
        // Add upgrade banner
        document.body.insertAdjacentHTML('beforeend', upgradeButtonHTML);
        
        // Add upgrade modal
        document.body.insertAdjacentHTML('beforeend', upgradeModalHTML);
        
        // Add click handler
        document.getElementById('upgrade-banner').onclick = window.initiateUpgrade;
        
        console.log('[UPGRADE] Pro upgrade flow initialized ✅');
    }

    // Run immediately if DOM ready, otherwise wait
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
