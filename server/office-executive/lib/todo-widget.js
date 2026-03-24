/**
 * TodoWidget — Reusable interactive TODO component
 * Renders checkboxes, add/delete, drag-to-reorder.
 * @module TodoWidget
 * @version 1.81.1
 */
(function () {
  'use strict';

  console.log('[TodoWidget] Loading...');

  var esc = (window.Exec && window.Exec.esc) || function(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  };

  /**
   * Create an interactive TODO widget inside a container.
   * @param {HTMLElement} container - DOM element to render into
   * @param {Array<{text:string, done:boolean, priority?:string}>} items - Todo items
   * @param {Object} [options] - Configuration
   * @param {boolean} [options.editable=true] - Allow add/delete/reorder
   * @param {string} [options.emptyText='No items yet'] - Empty state text
   * @param {Function} [options.onChange] - Callback on any change
   * @returns {Object} Controller with getItems(), setItems(), refresh()
   */
  function create(container, items, options) {
    options = options || {};
    var editable = options.editable !== false;
    var emptyText = options.emptyText || 'No items yet';
    var _items = (items || []).map(function(it) {
      return { text: it.text || '', done: !!it.done, priority: it.priority || null };
    });
    var _dragIdx = -1;

    function emit() {
      var ev = new CustomEvent('todowidget:change', { detail: { items: _items.slice() } });
      container.dispatchEvent(ev);
      if (typeof options.onChange === 'function') {
        try { options.onChange(_items.slice()); } catch(e) { console.error('[TodoWidget] onChange error:', e); }
      }
    }

    function render() {
      if (_items.length === 0 && !editable) {
        container.innerHTML = '<div class="tw-empty">' + esc(emptyText) + '</div>';
        return;
      }

      var html = '<div class="tw-list">';
      _items.forEach(function(item, idx) {
        var pClass = item.priority === 'high' ? ' tw-item--high' : item.priority === 'low' ? ' tw-item--low' : '';
        html += '<div class="tw-item' + (item.done ? ' tw-item--done' : '') + pClass + '"' +
          (editable ? ' draggable="true"' : '') + ' data-idx="' + idx + '">';
        html += '<label class="tw-check">';
        html += '<input type="checkbox"' + (item.done ? ' checked' : '') + ' data-toggle="' + idx + '">';
        html += '<span class="tw-checkmark"></span>';
        html += '</label>';
        html += '<span class="tw-text">' + esc(item.text) + '</span>';
        if (editable) {
          html += '<button class="tw-delete" data-delete="' + idx + '" title="Remove">×</button>';
        }
        html += '</div>';
      });
      html += '</div>';

      if (editable) {
        html += '<div class="tw-add">';
        html += '<input type="text" class="tw-add-input" placeholder="Add a task..." />';
        html += '<button class="tw-add-btn">+</button>';
        html += '</div>';
      }

      container.innerHTML = html;
      bindEvents();
    }

    function bindEvents() {
      // Toggle checkboxes
      container.querySelectorAll('[data-toggle]').forEach(function(cb) {
        cb.addEventListener('change', function() {
          var idx = parseInt(cb.dataset.toggle);
          if (_items[idx]) {
            _items[idx].done = cb.checked;
            render();
            emit();
          }
        });
      });

      // Delete buttons
      container.querySelectorAll('[data-delete]').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
          e.stopPropagation();
          var idx = parseInt(btn.dataset.delete);
          _items.splice(idx, 1);
          render();
          emit();
        });
      });

      // Add input
      var addInput = container.querySelector('.tw-add-input');
      var addBtn = container.querySelector('.tw-add-btn');
      if (addInput && addBtn) {
        function addItem() {
          var text = addInput.value.trim();
          if (!text) return;
          _items.push({ text: text, done: false, priority: null });
          render();
          emit();
          // Re-focus the new input
          var newInput = container.querySelector('.tw-add-input');
          if (newInput) newInput.focus();
        }
        addBtn.addEventListener('click', addItem);
        addInput.addEventListener('keydown', function(e) {
          if (e.key === 'Enter') { e.preventDefault(); addItem(); }
        });
      }

      // Drag-to-reorder
      if (!editable) return;
      var draggables = container.querySelectorAll('[draggable="true"]');
      draggables.forEach(function(el) {
        el.addEventListener('dragstart', function(e) {
          _dragIdx = parseInt(el.dataset.idx);
          el.classList.add('tw-item--dragging');
          e.dataTransfer.effectAllowed = 'move';
        });
        el.addEventListener('dragend', function() {
          el.classList.remove('tw-item--dragging');
          _dragIdx = -1;
        });
        el.addEventListener('dragover', function(e) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          el.classList.add('tw-item--dragover');
        });
        el.addEventListener('dragleave', function() {
          el.classList.remove('tw-item--dragover');
        });
        el.addEventListener('drop', function(e) {
          e.preventDefault();
          el.classList.remove('tw-item--dragover');
          var toIdx = parseInt(el.dataset.idx);
          if (_dragIdx >= 0 && _dragIdx !== toIdx) {
            var moved = _items.splice(_dragIdx, 1)[0];
            _items.splice(toIdx, 0, moved);
            render();
            emit();
          }
        });
      });
    }

    // Initial render
    render();

    // Controller API
    return {
      getItems: function() { return _items.slice(); },
      setItems: function(newItems) {
        _items = (newItems || []).map(function(it) {
          return { text: it.text || '', done: !!it.done, priority: it.priority || null };
        });
        render();
      },
      refresh: function() { render(); }
    };
  }

  /* ── Export ──────────────────────────────────────────────── */

  window.TodoWidget = { create: create };

  console.log('[TodoWidget] Loaded ✓');
})();
