/* js/ui.js – UI utility helpers */

const UI = (() => {

  // ── Loading spinner ──────────────────────────

  function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (!overlay) return;
    if (show) {
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
  }

  // ── Alert notifications ──────────────────────

  /**
   * Display a dismissible alert at the top-right corner.
   * @param {string} message
   * @param {'success'|'error'|'warning'} type
   * @param {number} duration  ms before auto-dismiss (0 = no auto-dismiss)
   */
  function showAlert(message, type = 'success', duration = 5000) {
    const container = document.getElementById('alertContainer');
    if (!container) return;

    const icons = { success: '✅', error: '❌', warning: '⚠️' };

    const el = document.createElement('div');
    el.className = `alert alert-${type}`;
    el.innerHTML = `
      <span>${escapeHtml(icons[type] || 'ℹ️')}</span>
      <span>${escapeHtml(String(message))}</span>
      <button class="alert-close" aria-label="Fechar">×</button>
    `;
    el.querySelector('.alert-close').addEventListener('click', () => el.remove());
    container.appendChild(el);

    if (duration > 0) {
      setTimeout(() => { if (el.parentNode) el.remove(); }, duration);
    }
  }

  // ── Formatting helpers ───────────────────────

  /**
   * Format a Firestore Timestamp, JS Date, or date string as dd/mm/yyyy.
   */
  function formatDate(date) {
    if (!date) return '—';
    let d;
    if (date && typeof date.toDate === 'function') {
      // Firestore Timestamp
      d = date.toDate();
    } else if (date instanceof Date) {
      d = date;
    } else {
      d = new Date(date);
    }
    if (isNaN(d.getTime())) return String(date);
    return d.toLocaleDateString('pt-BR');
  }

  /**
   * Format a number as Brazilian currency (R$ 1.234,56).
   */
  function formatCurrency(value) {
    if (value == null || isNaN(value)) return '—';
    return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  // ── Modal helpers ────────────────────────────

  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('hidden');
  }

  // ── Render page content ──────────────────────

  /**
   * Replace the content of #app with the given HTML string.
   * Scrolls to the top of the page after rendering.
   */
  function renderTemplate(html) {
    const app = document.getElementById('app');
    if (app) {
      app.innerHTML = html;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // ── Security ─────────────────────────────────

  /**
   * Escape HTML special characters to prevent XSS.
   * Always use this when inserting user-generated text into innerHTML.
   */
  function escapeHtml(text) {
    if (text == null) return '';
    return String(text)
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;')
      .replace(/'/g,  '&#x27;');
  }

  // ── Tabs helper ───────────────────────────────

  /**
   * Wire up tab buttons inside a container.
   * Expects [data-tab="panelId"] buttons and panels with id matching those values.
   * @param {HTMLElement} container
   */
  function initTabs(container) {
    const buttons = container.querySelectorAll('.tab-btn');
    const panels  = container.querySelectorAll('.tab-panel');

    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;

        buttons.forEach(b => b.classList.remove('active'));
        panels.forEach(p  => p.classList.remove('active'));

        btn.classList.add('active');
        const panel = container.querySelector(`#${target}`);
        if (panel) panel.classList.add('active');
      });
    });

    // Activate first tab by default
    if (buttons.length) buttons[0].click();
  }

  // ── Accordion helper ──────────────────────────

  /**
   * Wire up accordion items inside a container.
   */
  function initAccordion(container) {
    container.querySelectorAll('.accordion-header').forEach(header => {
      header.addEventListener('click', () => {
        const item = header.closest('.accordion-item');
        item.classList.toggle('open');
      });
    });
  }

  return {
    showLoading, showAlert,
    formatDate, formatCurrency,
    openModal, closeModal,
    renderTemplate, escapeHtml,
    initTabs, initAccordion
  };
})();
