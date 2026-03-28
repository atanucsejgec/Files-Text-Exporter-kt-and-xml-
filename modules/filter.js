/**
 * filter.js
 *
 * Implements the "Smart Line Removal" feature.
 *
 * Features:
 *  • Accepts one or more comma-separated keywords
 *  • Removes every line containing ANY of the keywords
 *  • Case-insensitive matching
 *  • Undo stack (up to 30 levels) to revert removals
 *  • Visual keyword tags that can be dismissed
 *  • Enter key triggers filter (no need to click button)
 */

import { showNotification } from '../utils/helpers.js';

/** Undo history — stores snapshots of editor content before each filter */
const history = [];

/** Maximum undo levels to prevent unbounded memory growth */
const MAX_HISTORY = 30;

/**
 * Initialise the filter controls.
 *
 * @param {Object} cfg
 *   cfg.inputId             – keyword input field id
 *   cfg.filterBtnId         – "Remove Lines" button id
 *   cfg.undoBtnId           – "Undo" button id
 *   cfg.keywordsContainerId – container for keyword tags
 *   cfg.editor              – editor API object
 */
export function initFilter(cfg) {
    const input     = document.getElementById(cfg.inputId);
    const filterBtn = document.getElementById(cfg.filterBtnId);
    const undoBtn   = document.getElementById(cfg.undoBtnId);
    const tagsBox   = document.getElementById(cfg.keywordsContainerId);
    const editor    = cfg.editor;

    /**
     * Apply the keyword filter to the editor content.
     * Called when user clicks the button or presses Enter.
     */
    const applyFilter = () => {
        // Get and validate keywords
        const raw = input.value.trim();
        if (!raw) {
            showNotification('Enter at least one keyword.', 'warning');
            return;
        }

        // Split on commas, trim each, remove empties
        const keywords = raw
            .split(',')
            .map(k => k.trim())
            .filter(k => k.length > 0);

        if (keywords.length === 0) {
            showNotification('Enter valid keyword(s).', 'warning');
            return;
        }

        // Check editor has content
        const content = editor.getContent();
        if (!content) {
            showNotification('The editor is empty — nothing to filter.', 'warning');
            return;
        }

        // Save current content for undo
        pushHistory(content);

        // Remove matching lines
        const result = removeLines(content, keywords);
        editor.setContent(result.text);

        // Update UI
        undoBtn.disabled = false;
        input.value      = '';
        addKeywordTags(tagsBox, keywords);

        showNotification(
            `Removed ${result.removed} line(s) matching: ${keywords.join(', ')}`,
            'success'
        );
    };

    // Button click triggers filter
    filterBtn.addEventListener('click', applyFilter);

    // Enter key also triggers filter
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') applyFilter();
    });

    // Undo button restores previous content
    undoBtn.addEventListener('click', () => {
        const previous = popHistory();
        if (previous !== null) {
            editor.setContent(previous);
            undoBtn.disabled = history.length === 0;
            showNotification('Last filter undone.', 'info');
        } else {
            showNotification('Nothing to undo.', 'warning');
        }
    });
}

/* ================================================================
   INTERNAL HELPERS
   ================================================================ */

/**
 * Remove every line that contains any of the keywords.
 * Matching is case-insensitive.
 *
 * @param {string}   text     – full editor text
 * @param {string[]} keywords – keywords to match
 * @returns {{ text: string, removed: number }}
 */
function removeLines(text, keywords) {
    const lines = text.split('\n');
    let removed = 0;

    const kept = lines.filter(line => {
        const lowerLine = line.toLowerCase();
        const hasMatch  = keywords.some(kw =>
            lowerLine.includes(kw.toLowerCase())
        );

        if (hasMatch) {
            removed++;
            return false; // remove this line
        }
        return true; // keep this line
    });

    return {
        text:    kept.join('\n'),
        removed: removed
    };
}

/**
 * Push a snapshot onto the undo stack.
 * Evicts the oldest entry if the stack exceeds MAX_HISTORY.
 *
 * @param {string} snapshot – editor content to save
 */
function pushHistory(snapshot) {
    history.push(snapshot);
    if (history.length > MAX_HISTORY) {
        history.shift(); // remove oldest
    }
}

/**
 * Pop the most recent snapshot from the undo stack.
 *
 * @returns {string|null} The snapshot, or null if stack is empty
 */
function popHistory() {
    return history.length > 0 ? history.pop() : null;
}

/**
 * Render clickable keyword tags in the UI.
 * Each tag shows the keyword text and can be dismissed by clicking.
 *
 * @param {HTMLElement} container – tag container element
 * @param {string[]}   keywords  – keywords to render
 */
function addKeywordTags(container, keywords) {
    keywords.forEach(kw => {
        const tag = document.createElement('span');
        tag.className   = 'keyword-tag';
        tag.textContent = kw;
        tag.title       = 'Click to dismiss this tag';

        tag.addEventListener('click', () => {
            tag.remove();
        });

        container.appendChild(tag);
    });
}