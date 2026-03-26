// BUG #2 FIX: Remove duplicate provider cards in onboarding
// Delete lines 772-826 (duplicate hardcoded cards)

const fs = require('fs');
const content = fs.readFileSync('onboarding.js', 'utf8');
const lines = content.split('\n');

// Find the start of duplicates - look for the first hardcoded Anthropic status div
let startIdx = -1;
let endIdx = -1;

for (let i = 0; i < lines.length; i++) {
  // Look for the duplicate Anthropic status div that comes after the generated cards
  if (lines[i].includes('sk-ob-model-status') && lines[i].includes('skObStatusAnthropic') && 
      i > 700 && // Must be after line 700 to be the duplicate
      !lines[i].includes('${')) { // Not the template string version
    startIdx = i;
    break;
  }
}

// Find the end - look for the closing of the last Ollama card (second one)
if (startIdx !== -1) {
  for (let i = startIdx; i < lines.length; i++) {
    if (lines[i].includes('</div>') && 
        i > startIdx + 40 && // Should be well after start
        lines[i - 1] && lines[i - 1].includes('</div>') &&
        lines[i - 10] && lines[i - 10].includes('ollama')) {
      endIdx = i;
      break;
    }
  }
}

if (startIdx !== -1 && endIdx !== -1) {
  console.log(`[BUG #2] Removing duplicate cards from line ${startIdx + 1} to ${endIdx + 1}`);
  
  // Remove the duplicate lines
  const newLines = [
    ...lines.slice(0, startIdx),
    ...lines.slice(endIdx + 1)
  ];
  
  const newContent = newLines.join('\n');
  fs.writeFileSync('onboarding.js', newContent);
  console.log('BUG #2 FIXED: Removed duplicate provider cards');
} else {
  console.log('Could not find duplicate cards to remove');
  console.log(`startIdx: ${startIdx}, endIdx: ${endIdx}`);
}
