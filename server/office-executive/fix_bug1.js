// BUG #1 FIX: Add input event listeners to initBeat2 function
// Replace lines 1105-1113 with the fixed version

const fs = require('fs');
const content = fs.readFileSync('onboarding.js', 'utf8');

const newInitBeat2 = `  function initBeat2() {
    console.log('[Onboarding] Initializing beat 2 - Setup form');
    var nameInput = document.getElementById('skObYourName');
    var ceoInput  = document.getElementById('skObCeoName');
    var continueBtn = document.getElementById('skObContinueSetup');
    bindSkip('skObSkipSetup', 15);

    // Function to check if both fields are filled and enable/disable button
    function checkFormCompletion() {
      if (nameInput && ceoInput && continueBtn) {
        var nameValue = nameInput.value.trim();
        var ceoValue = ceoInput.value.trim();
        if (nameValue && ceoValue) {
          continueBtn.disabled = false;
          continueBtn.classList.remove('disabled');
        } else {
          continueBtn.disabled = true;
          continueBtn.classList.add('disabled');
        }
      }
    }

    // Add input event listeners to both fields
    if (nameInput) {
      nameInput.addEventListener('input', checkFormCompletion);
    }
    if (ceoInput) {
      ceoInput.addEventListener('input', checkFormCompletion);
    }

    // Add click handler for continue button
    if (continueBtn) {
      continueBtn.addEventListener('click', function() {
        var nameValue = nameInput.value.trim();
        var ceoValue = ceoInput.value.trim();
        if (nameValue && ceoValue) {
          console.log('[Onboarding] Saving config and advancing to beat 15');
          saveConfig(nameValue, ceoValue);
          goToBeat(15);
        }
      });
    }

    // Initial check to set button state
    checkFormCompletion();

    // Focus name input
    setTimeout(function() { if (nameInput) nameInput.focus(); }, 450);
  }`;

// Find and replace the initBeat2 function
const regex = /  function initBeat2\(\) \{[\s\S]*?^  \}/m;
const newContent = content.replace(regex, newInitBeat2);

fs.writeFileSync('onboarding.js', newContent);
console.log('BUG #1 FIXED: Added event listeners to initBeat2 function');
