const fs = require('fs');

// Read the file
const filePath = 'server/office-executive/mission-desk.js';
let content = fs.readFileSync(filePath, 'utf8');

// ITERATION 1: Chain fmt function operations instead of using intermediate variable
const oldFmt = `  function fmt(text) {
    // Use MarkdownRenderer if available (v1.81.2+)
    if (window.MarkdownRenderer && window.MarkdownRenderer.render) {
      return window.MarkdownRenderer.render(text);
    }
    // Fallback: basic formatting
    var s = esc(text);
    s = s.replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>');
    s = s.replace(/\`([^\`]+)\`/g, '<code>$1</code>');
    s = s.replace(/(https?:\\/\\/[^\\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    return s.replace(/\\n/g, '<br>');
  }`;

const newFmt = `  function fmt(text) {
    // Use MarkdownRenderer if available (v1.81.2+)
    if (window.MarkdownRenderer && window.MarkdownRenderer.render) {
      return window.MarkdownRenderer.render(text);
    }
    // Fallback: basic formatting
    return esc(text)
      .replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>')
      .replace(/\`([^\`]+)\`/g, '<code>$1</code>')
      .replace(/(https?:\\/\\/[^\\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
      .replace(/\\n/g, '<br>');
  }`;

content = content.replace(oldFmt, newFmt);

// Write back
fs.writeFileSync(filePath, content);
console.log('ITERATION 1: Optimized fmt function chaining');
