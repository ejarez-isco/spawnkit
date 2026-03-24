/**
 * MemoryViewer — Rich memory viewer with file tree sidebar + markdown content pane
 * @module MemoryViewer
 * @version 1.81.6
 */
(function () {
  'use strict';

  console.log('[MemoryViewer] Loading...');

  var esc = (window.Exec && window.Exec.esc) || function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };

  /**
   * Create a memory viewer in a container.
   * @param {HTMLElement} container
   * @param {Object} options - { files, content, agentId, onFileSelect }
   * @returns {Object} Controller { selectFile, refresh }
   */
  function create(container, options) {
    options = options || {};
    var _files = options.files || [];
    var _selectedFile = null;
    var _content = options.content || '';

    function renderView() {
      var html = '<div class="mv-container">';

      // Sidebar — file tree
      html += '<div class="mv-sidebar">';
      html += '<div class="mv-sidebar-title">📁 Files</div>';
      if (_files.length === 0) {
        html += '<div class="mv-empty">No files available</div>';
      } else {
        html += '<div class="mv-tree">';
        _files.forEach(function(f, idx) {
          var icon = getFileIcon(f.name || f);
          var name = typeof f === 'string' ? f : (f.name || 'file');
          var size = f.size ? ' <span class="mv-size">' + formatSize(f.size) + '</span>' : '';
          var selected = _selectedFile === idx ? ' mv-file--selected' : '';
          html += '<div class="mv-file' + selected + '" data-file-idx="' + idx + '">';
          html += '<span class="mv-file-icon">' + icon + '</span>';
          html += '<span class="mv-file-name">' + esc(name) + '</span>' + size;
          html += '</div>';
        });
        html += '</div>';
      }
      html += '</div>';

      // Content pane
      html += '<div class="mv-content">';
      if (_content) {
        var rendered = window.MarkdownRenderer
          ? window.MarkdownRenderer.render(_content)
          : '<pre style="white-space:pre-wrap;font-family:inherit;">' + esc(_content) + '</pre>';
        html += '<div class="mv-content-body markdown-body">' + rendered + '</div>';
      } else {
        html += '<div class="mv-content-empty">Select a file to view its contents</div>';
      }
      html += '</div>';

      html += '</div>'; // close mv-container
      container.innerHTML = html;

      // Bind file clicks
      container.querySelectorAll('.mv-file').forEach(function(el) {
        el.addEventListener('click', function() {
          var idx = parseInt(el.dataset.fileIdx);
          _selectedFile = idx;
          if (typeof options.onFileSelect === 'function') {
            options.onFileSelect(_files[idx], idx);
          }
          renderView();
        });
      });
    }

    function getFileIcon(name) {
      if (!name) return '📄';
      if (name.endsWith('.md')) return '📝';
      if (name.endsWith('.json')) return '📋';
      if (name.endsWith('.js')) return '⚙️';
      if (name.endsWith('.css')) return '🎨';
      if (name.endsWith('.html')) return '🌐';
      if (name.endsWith('.log')) return '📃';
      return '📄';
    }

    function formatSize(bytes) {
      if (bytes < 1024) return bytes + ' B';
      return (bytes / 1024).toFixed(1) + ' KB';
    }

    renderView();

    return {
      selectFile: function(idx) {
        _selectedFile = idx;
        renderView();
      },
      setContent: function(content) {
        _content = content;
        renderView();
      },
      setFiles: function(files) {
        _files = files || [];
        renderView();
      },
      refresh: function() { renderView(); }
    };
  }

  window.MemoryViewer = { create: create };
  console.log('[MemoryViewer] Loaded ✓');
})();
