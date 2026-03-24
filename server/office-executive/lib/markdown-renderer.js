/**
 * MarkdownRenderer — Wrapper around marked.js with XSS protection
 * Converts markdown to sanitized HTML with syntax highlighting and copy buttons.
 * @module MarkdownRenderer
 * @version 1.81.0
 */
(function () {
  'use strict';

  console.log('[MarkdownRenderer] Loading...');

  /* ── XSS Sanitizer ──────────────────────────────────────── */

  /**
   * Sanitize HTML string — strips dangerous elements and attributes.
   * @param {string} html - Raw HTML string
   * @returns {string} Sanitized HTML
   */
  function sanitize(html) {
    // Remove script tags and their content
    html = html.replace(/<script[\s\S]*?<\/script>/gi, '');
    // Remove event handler attributes (onclick, onerror, onload, etc.)
    html = html.replace(/\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '');
    // Remove javascript: protocol links
    html = html.replace(/href\s*=\s*["']?\s*javascript:/gi, 'href="');
    // Remove data: URIs in src attributes (potential XSS vector)
    html = html.replace(/src\s*=\s*["']?\s*data:\s*text\/html/gi, 'src="');
    return html;
  }

  /* ── Copy Button Injector ───────────────────────────────── */

  var _copyCounter = 0;

  /**
   * Wraps code blocks with a container that includes a "Copy" button.
   * @param {string} html - HTML containing <pre><code> blocks
   * @returns {string} HTML with copy buttons added
   */
  function addCopyButtons(html) {
    return html.replace(/<pre><code([^>]*)>([\s\S]*?)<\/code><\/pre>/g, function (match, attrs, code) {
      var id = 'md-code-' + (++_copyCounter);
      return '<div class="md-code-block">' +
        '<button class="md-code-copy" data-copy-target="' + id + '" title="Copy code">Copy</button>' +
        '<pre><code id="' + id + '"' + attrs + '>' + code + '</code></pre>' +
        '</div>';
    });
  }

  /* ── Configure marked.js ────────────────────────────────── */

  function configureMarked() {
    if (typeof marked === 'undefined') {
      console.warn('[MarkdownRenderer] marked.js not loaded — falling back to plain text');
      return false;
    }

    marked.setOptions({
      gfm: true,
      breaks: true,
      headerIds: false,
      mangle: false,
      highlight: function (code, lang) {
        if (typeof hljs !== 'undefined' && lang && hljs.getLanguage(lang)) {
          try {
            return hljs.highlight(code, { language: lang }).value;
          } catch (e) {
            console.warn('[MarkdownRenderer] highlight error:', e.message);
          }
        }
        if (typeof hljs !== 'undefined') {
          try {
            return hljs.highlightAuto(code).value;
          } catch (e) { /* fall through */ }
        }
        return code;
      }
    });

    console.log('[MarkdownRenderer] marked.js configured');
    return true;
  }

  var _markedReady = false;

  /* ── Public API ─────────────────────────────────────────── */

  /**
   * Render markdown text to sanitized HTML.
   * @param {string} text - Markdown source text
   * @returns {string} Sanitized HTML
   */
  function render(text) {
    if (!text) return '';
    text = String(text);

    // Lazy-init marked config
    if (!_markedReady) {
      _markedReady = configureMarked();
    }

    var html;
    if (_markedReady && typeof marked !== 'undefined') {
      try {
        html = typeof marked.parse === 'function' ? marked.parse(text) : marked(text);
      } catch (e) {
        console.error('[MarkdownRenderer] Parse error:', e.message);
        html = '<pre style="white-space:pre-wrap;font-family:inherit;">' + escapeHtml(text) + '</pre>';
      }
    } else {
      // Fallback: basic formatting
      html = escapeHtml(text)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
    }

    html = sanitize(html);
    html = addCopyButtons(html);
    return html;
  }

  /**
   * Escape HTML entities.
   * @param {string} s
   * @returns {string}
   */
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ── Global Copy Handler ────────────────────────────────── */

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.md-code-copy');
    if (!btn) return;
    var targetId = btn.dataset.copyTarget;
    var codeEl = document.getElementById(targetId);
    if (!codeEl) return;

    var text = codeEl.textContent || codeEl.innerText;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = '✓ Copied';
        setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
      }).catch(function () {
        btn.textContent = '✗ Failed';
        setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
      });
    } else {
      // Fallback for older browsers
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); btn.textContent = '✓ Copied'; }
      catch (e2) { btn.textContent = '✗ Failed'; }
      document.body.removeChild(ta);
      setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
    }
  });

  /* ── Export ──────────────────────────────────────────────── */

  window.MarkdownRenderer = { render: render, sanitize: sanitize };
  // Legacy compat alias
  window.renderMarkdown = render;

  console.log('[MarkdownRenderer] Loaded ✓');
})();
