/**
 * helpers.js
 *
 * Shared utility functions used across multiple modules.
 * Kept framework-free. Only side-effects are DOM helpers
 * (showNotification, initThemeToggle).
 */

/* ==============================================================
   FORMAT FILE SIZE
   ============================================================== */

/**
 * Convert a byte count into a human-readable string.
 *
 * @param {number} bytes
 * @returns {string}  e.g. "1.4 KB"
 */
export function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k     = 1024;
    const units = ['B', 'KB', 'MB', 'GB'];
    const i     = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${units[i]}`;
}

/* ==============================================================
   TOAST NOTIFICATIONS
   ============================================================== */

/**
 * Show a small toast notification in the top-right corner.
 * Auto-dismisses after 4 seconds; can also be closed manually.
 *
 * @param {string} message
 * @param {'success'|'error'|'warning'|'info'} type
 */
export function showNotification(message, type = 'info') {
    const container = document.getElementById('notifications');

    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

    const el = document.createElement('div');
    el.className = `notification notification-${type}`;
    el.innerHTML = `
        <span class="notification-icon">${icons[type] || icons.info}</span>
        <span class="notification-message">${escapeHTML(message)}</span>
        <button class="notification-close" title="Dismiss">✕</button>
    `;

    el.querySelector('.notification-close')
      .addEventListener('click', () => dismiss(el));

    container.appendChild(el);

    /* Trigger the CSS slide-in on the next frame */
    requestAnimationFrame(() => el.classList.add('notification-show'));

    /* Auto-dismiss after 4 s */
    setTimeout(() => dismiss(el), 4000);
}

/**
 * Animate a notification out then remove it from the DOM.
 *
 * @param {HTMLElement} el
 */
function dismiss(el) {
    el.classList.remove('notification-show');
    el.classList.add('notification-hide');
    setTimeout(() => el.remove(), 350);
}

/* ==============================================================
   HTML ESCAPING
   ============================================================== */

/**
 * Escape special HTML characters to prevent accidental injection.
 *
 * @param {string} str
 * @returns {string}
 */
export function escapeHTML(str) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return str.replace(/[&<>"']/g, ch => map[ch]);
}

/* ==============================================================
   UNIQUE ID GENERATOR
   ============================================================== */

/**
 * Generate a short pseudo-random id string.
 *
 * @returns {string}  e.g. "_k3x7m9p2q"
 */
export function generateId() {
    return '_' + Math.random().toString(36).substring(2, 11);
}

/* ==============================================================
   DEBOUNCE
   ============================================================== */

/**
 * Classic debounce — delays execution until the caller stops
 * invoking for `wait` milliseconds.
 *
 * @param {Function} fn
 * @param {number}   wait – ms
 * @returns {Function}
 */
export function debounce(fn, wait) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), wait);
    };
}

/* ==============================================================
   THEME TOGGLE  (light ↔ dark)
   ============================================================== */

/**
 * Initialise the dark-mode toggle button.
 * Persists the user's preference in localStorage.
 */
export function initThemeToggle() {
    const btn       = document.getElementById('themeToggle');
    const iconSpan  = btn.querySelector('.theme-icon');
    const root      = document.documentElement;

    /* Restore saved preference (default: light) */
    const saved = localStorage.getItem('theme') || 'light';
    root.setAttribute('data-theme', saved);
    iconSpan.textContent = saved === 'dark' ? '☀️' : '🌙';

    btn.addEventListener('click', () => {
        const current = root.getAttribute('data-theme');
        const next    = current === 'light' ? 'dark' : 'light';

        root.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        iconSpan.textContent = next === 'dark' ? '☀️' : '🌙';
    });
}