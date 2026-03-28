/**
 * filter.js
 *
 * Implements the "Smart Line Removal" feature.
 *
 *  • Accepts one or more comma-separated keywords.
 *  • Removes every line containing ANY of the keywords (case-insensitive).
 *  • Keeps an undo stack so the user can revert the last N operations.
 */

import { showNotification } from '../utils/helpers.js';

/* Undo history stack */
const history     = [];
const MAX_HISTORY = 30;

/**
 * Initialise the filter controls.
 *
 * @param {Object} cfg – element IDs + editor API
 */
export function initFilter(cfg) {
    const input     = document.getElementById(cfg.inputId);
    const filterBtn = document.getElementById(cfg.filterBtnId);
    const undoBtn   = document.getElementById(cfg.undoBtnId);
    const tagsBox   = document.getElementById(cfg.keywordsContainerId);
    const editor    = cfg.editor;

    /** Run the keyword filter */
    const applyFilter = () => {
        const raw = input.value.trim();
        if (!raw) {
            showNotification('Enter at least one keyword.', 'warning');
            return;
        }

        const keywords = raw
            .split(',')
            .map(k => k.trim())
            .filter(k => k.length > 0);

        if (keywords.length === 0) {
            showNotification('Enter valid keyword(s).', 'warning');
            return;
        }

        const content = editor.getContent();
        if (!content) {
            showNotification('The editor is empty — nothing to filter.', 'warning');
            return;
        }

        /* Save current state for undo */
        pushHistory(content);

        const result = removeLines(content, keywords);
        editor.setContent(result.text);

        undoBtn.disabled = false;
        input.value      = '';
        addKeywordTags(tagsBox, keywords);

        showNotification(
            `Removed ${result.removed} line(s) matching: ${keywords.join(', ')}`,
            'success'
        );
    };

    filterBtn.addEventListener('click', applyFilter);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') applyFilter(); });

    /* Undo last filter */
    undoBtn.addEventListener('click', () => {
        const prev = popHistory();
        if (prev !== null) {
            editor.setContent(prev);
            undoBtn.disabled = history.length === 0;
            showNotification('Last filter undone.', 'info');
        } else {
            showNotification('Nothing to undo.', 'warning');
        }
    });
}

/* ==============================================================
   INTERNAL HELPERS
   ============================================================== */

/**
 * Remove every line that contains any keyword (case-insensitive).
 *
 * @param {string}   text
 * @param {string[]} keywords
 * @returns {{ text: string, removed: number }}
 */
function removeLines(text, keywords) {
    const lines = text.split('\n');
    let removed = 0;

    const kept = lines.filter(line => {
        const lower = line.toLowerCase();
        const hit   = keywords.some(kw => lower.includes(kw.toLowerCase()));
        if (hit) removed++;
        return !hit;
    });

    return { text: kept.join('\n'), removed };
}

function pushHistory(snapshot) {
    history.push(snapshot);
    if (history.length > MAX_HISTORY) history.shift();
}

function popHistory() {
    return history.length > 0 ? history.pop() : null;
}

/**
 * Render clickable keyword tags. Clicking removes the tag.
 */
function addKeywordTags(container, keywords) {
    keywords.forEach(kw => {
        const tag       = document.createElement('span');
        tag.className   = 'keyword-tag';
        tag.textContent = kw;
        tag.title       = 'Click to dismiss tag';
        tag.addEventListener('click', () => tag.remove());
        container.appendChild(tag);
    });
}