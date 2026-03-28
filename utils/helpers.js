/**
 * helpers.js
 *
 * Shared utility functions used across all modules.
 *
 * Exports:
 *  • formatFileSize    – bytes → human-readable string
 *  • showNotification  – toast notification system
 *  • escapeHTML        – prevent HTML injection
 *  • generateId        – random id generator
 *  • debounce          – classic debounce function
 *  • initThemeToggle   – dark/light mode with persistence
 */

/* ================================================================
   FORMAT FILE SIZE
   ================================================================ */

/**
 * Convert a byte count into a human-readable string.
 *
 * Examples:
 *   formatFileSize(0)       → "0 B"
 *   formatFileSize(1024)    → "1 KB"
 *   formatFileSize(1536)    → "1.5 KB"
 *   formatFileSize(1048576) → "1 MB"
 *
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';

    const k     = 1024;
    const units = ['B', 'KB', 'MB', 'GB'];
    const i     = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${units[i]}`;
}

/* ================================================================
   TOAST NOTIFICATIONS
   ================================================================ */

/**
 * Show a small toast notification in the top-right corner.
 * Slides in from the right, auto-dismisses after 4 seconds.
 * Can also be dismissed manually by clicking the close button.
 *
 * @param {string} message – notification text
 * @param {'success'|'error'|'warning'|'info'} type – determines colour and icon
 */
export function showNotification(message, type = 'info') {
    const container = document.getElementById('notifications');

    // Icon map for each notification type
    const icons = {
        success: '✅',
        error:   '❌',
        warning: '⚠️',
        info:    'ℹ️'
    };

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span class="notification-icon">${icons[type] || icons.info}</span>
        <span class="notification-message">${escapeHTML(message)}</span>
        <button class="notification-close" title="Dismiss">✕</button>
    `;

    // Manual dismiss on close button click
    notification.querySelector('.notification-close')
        .addEventListener('click', () => dismissNotification(notification));

    // Add to container
    container.appendChild(notification);

    // Trigger slide-in animation on next frame
    requestAnimationFrame(() => {
        notification.classList.add('notification-show');
    });

    // Auto-dismiss after 4 seconds
    setTimeout(() => {
        dismissNotification(notification);
    }, 4000);
}

/**
 * Animate a notification out and remove it from the DOM.
 *
 * @param {HTMLElement} el – the notification element
 */
function dismissNotification(el) {
    // Don't try to dismiss if already being removed
    if (!el || !el.parentNode) return;

    el.classList.remove('notification-show');
    el.classList.add('notification-hide');

    // Remove from DOM after animation completes
    setTimeout(() => {
        if (el.parentNode) {
            el.remove();
        }
    }, 350);
}

/* ================================================================
   HTML ESCAPING
   ================================================================ */

/**
 * Escape special HTML characters to prevent accidental injection
 * when using innerHTML. Converts &, <, >, ", ' to HTML entities.
 *
 * @param {string} str – raw string
 * @returns {string} escaped string safe for innerHTML
 */
export function escapeHTML(str) {
    const entityMap = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    };

    return str.replace(/[&<>"']/g, char => entityMap[char]);
}

/* ================================================================
   UNIQUE ID GENERATOR
   ================================================================ */

/**
 * Generate a short pseudo-random id string.
 * Useful for creating unique keys or identifiers.
 *
 * @returns {string} e.g. "_k3x7m9p2q"
 */
export function generateId() {
    return '_' + Math.random().toString(36).substring(2, 11);
}

/* ================================================================
   DEBOUNCE
   ================================================================ */

/**
 * Classic debounce — delays execution of a function until the
 * caller stops invoking it for the specified wait period.
 *
 * Useful for search inputs, resize handlers, scroll handlers.
 *
 * @param {Function} fn   – function to debounce
 * @param {number}   wait – delay in milliseconds
 * @returns {Function} debounced version of fn
 */
export function debounce(fn, wait) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), wait);
    };
}

/* ================================================================
   THEME TOGGLE (light ↔ dark)
   ================================================================ */

/**
 * Initialise the dark-mode toggle button.
 * Reads the saved preference from localStorage on load.
 * Saves the new preference to localStorage on toggle.
 *
 * Applies the theme by setting data-theme="light" or "dark"
 * on the <html> element, which activates the CSS custom
 * properties defined for each theme.
 */
export function initThemeToggle() {
    const btn      = document.getElementById('themeToggle');
    const iconSpan = btn.querySelector('.theme-icon');
    const root     = document.documentElement;

    // Restore saved preference (default: light)
    const savedTheme = localStorage.getItem('theme') || 'light';
    root.setAttribute('data-theme', savedTheme);
    iconSpan.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

    // Toggle on click
    btn.addEventListener('click', () => {
        const currentTheme = root.getAttribute('data-theme');
        const newTheme     = currentTheme === 'light' ? 'dark' : 'light';

        root.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        iconSpan.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    });
}