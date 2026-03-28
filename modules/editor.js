/**
 * editor.js
 *
 * Wraps the output <textarea> and exposes a small API
 * so other modules never touch the DOM element directly.
 *
 * Features:
 *  • setContent / getContent / appendContent / clear
 *  • Live line-count, character-count, and word-count badges
 *  • Tab-key inserts 4 spaces instead of moving focus
 */

/**
 * Initialise the editor module.
 *
 * @param {string} textareaId – id of the <textarea>
 * @returns {Object}  Public API
 */
export function initEditor(textareaId) {
    const textarea  = document.getElementById(textareaId);
    const lineLabel = document.getElementById('lineCount');
    const charLabel = document.getElementById('charCount');
    const wordLabel = document.getElementById('wordCount');

    /**
     * Update all three stat badges (lines, chars, words).
     */
    const refreshCounts = () => {
        const text  = textarea.value;
        const lines = text.split('\n').length;
        const chars = text.length;

        /* Word count: split on whitespace, filter empties */
        const words = text.trim() === ''
            ? 0
            : text.trim().split(/\s+/).length;

        lineLabel.textContent = `${lines} line${lines !== 1 ? 's' : ''}`;
        charLabel.textContent = `${chars.toLocaleString()} char${chars !== 1 ? 's' : ''}`;
        wordLabel.textContent = `${words.toLocaleString()} word${words !== 1 ? 's' : ''}`;
    };

    textarea.addEventListener('input', refreshCounts);

    /* Tab key → 4 spaces */
    textarea.addEventListener('keydown', e => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = textarea.selectionStart;
            const end   = textarea.selectionEnd;
            textarea.value =
                textarea.value.substring(0, start) +
                '    ' +
                textarea.value.substring(end);
            textarea.selectionStart = textarea.selectionEnd = start + 4;
            refreshCounts();
        }
    });

    /* Public API */
    return {
        /** Replace the entire editor content */
        setContent(text) {
            textarea.value = text;
            refreshCounts();
        },

        /** Return the current editor text */
        getContent() {
            return textarea.value;
        },

        /** Append text at the end */
        appendContent(text) {
            textarea.value += text;
            refreshCounts();
        },

        /** Empty the editor */
        clear() {
            textarea.value = '';
            refreshCounts();
        },

        /** Escape hatch — direct DOM element access */
        getElement() {
            return textarea;
        }
    };
}