/**
 * editor.js
 *
 * Wraps the output <textarea> with a clean API so other modules
 * never need to touch the DOM element directly.
 *
 * Features:
 *  • setContent / getContent / appendContent / clear
 *  • Live word count badge
 *  • Live character count badge
 *  • Live line count badge
 *  • Tab key inserts 4 spaces instead of moving focus
 *
 * WHY THIS MODULE EXISTS:
 *   Instead of every module (fileHandler, filter, pdfExporter)
 *   reaching into the DOM to read/write the textarea, they all
 *   go through this API. If the textarea element ever changes
 *   (e.g. becomes a contenteditable div), only this file needs
 *   updating — all other modules keep working.
 *
 * BADGE ELEMENTS REQUIRED IN HTML:
 *   <span id="wordCount">0 words</span>
 *   <span id="charCount">0 chars</span>
 *   <span id="lineCount">0 lines</span>
 *
 * @param {string} textareaId – id of the <textarea> element
 * @returns {Object} Public API with setContent, getContent, etc.
 */
export function initEditor(textareaId) {
    /* ── Grab DOM references ── */
    const textarea  = document.getElementById(textareaId);
    const lineLabel = document.getElementById('lineCount');
    const charLabel = document.getElementById('charCount');
    const wordLabel = document.getElementById('wordCount');

    /**
     * Update all three stat badges based on current textarea content.
     *
     * Called automatically on every input event AND after any
     * programmatic change (setContent, appendContent, clear).
     *
     * Line count:  split on \n, count segments
     * Char count:  string.length
     * Word count:  split on whitespace, filter empties
     */
    const refreshCounts = () => {
        const text = textarea.value;

        /* ── Line count ── */
        const lines = text.split('\n').length;

        /* ── Character count ── */
        const chars = text.length;

        /* ── Word count ──
           Trim first to avoid counting leading/trailing whitespace.
           If the string is empty after trim, word count is 0.
           Otherwise split on any whitespace sequence. */
        const words = text.trim() === ''
            ? 0
            : text.trim().split(/\s+/).length;

        /* ── Update badge text ── */
        lineLabel.textContent = `${lines} line${lines !== 1 ? 's' : ''}`;
        charLabel.textContent = `${chars.toLocaleString()} char${chars !== 1 ? 's' : ''}`;
        wordLabel.textContent = `${words.toLocaleString()} word${words !== 1 ? 's' : ''}`;
    };

    /* ── Listen for user typing ── */
    textarea.addEventListener('input', refreshCounts);

    /* ── Tab key → insert 4 spaces ──
       By default, pressing Tab moves focus to the next element.
       For a code editor, we want Tab to insert indentation instead.
       We intercept the keydown event and insert 4 spaces at the
       cursor position, then move the cursor after the spaces. */
    textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();

            const start = textarea.selectionStart;
            const end   = textarea.selectionEnd;

            /* Insert 4 spaces at cursor position */
            textarea.value =
                textarea.value.substring(0, start) +
                '    ' +
                textarea.value.substring(end);

            /* Move cursor to after the inserted spaces */
            textarea.selectionStart = textarea.selectionEnd = start + 4;

            /* Update badges since content changed */
            refreshCounts();
        }
    });

    /* ══════════════════════════════════
       PUBLIC API
       ══════════════════════════════════ */
    return {
        /**
         * Replace the entire editor content with new text.
         * Used by: fileHandler (after processing), filter (after undo)
         *
         * @param {string} text – new content
         */
        setContent(text) {
            textarea.value = text;
            refreshCounts();
        },

        /**
         * Return the current editor text.
         * Used by: filter (to get content for filtering),
         *          pdfExporter (to get content for PDF generation)
         *
         * @returns {string} current textarea value
         */
        getContent() {
            return textarea.value;
        },

        /**
         * Append text at the end of the current editor content.
         * Could be used for adding additional files without replacing.
         *
         * @param {string} text – text to append
         */
        appendContent(text) {
            textarea.value += text;
            refreshCounts();
        },

        /**
         * Clear the editor completely (empty string).
         */
        clear() {
            textarea.value = '';
            refreshCounts();
        },

        /**
         * Get the raw textarea DOM element.
         * Escape hatch for cases where direct access is needed.
         *
         * @returns {HTMLTextAreaElement}
         */
        getElement() {
            return textarea;
        }
    };
}