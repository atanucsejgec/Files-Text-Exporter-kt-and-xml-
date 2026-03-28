/**
 * processor.js
 *
 * Formats an array of file-data objects (produced by fileHandler.js)
 * into a single formatted string ready for the editor.
 *
 * WHY THIS IS A SEPARATE MODULE:
 *   The formatting logic is independent of both file reading and
 *   editor display. Keeping it separate means:
 *   - fileHandler.js only handles upload/validation/reading
 *   - editor.js only handles display/editing
 *   - processor.js only handles formatting
 *   Each can be changed independently.
 *
 * OUTPUT FORMAT:
 * ──────────────
 *   FileName1.kt
 *
 *   (content of file 1)
 *
 *   ────────────────────────────────────────────────────────────────
 *
 *   FileName2.xml
 *
 *   (content of file 2)
 *
 * NOTES:
 *   - Each file gets a header line (its filename)
 *   - A blank line separates the filename from the content
 *   - Content is trimmed of trailing whitespace
 *   - A visual separator line appears BETWEEN files
 *   - No separator appears after the LAST file
 *   - Works with any number of files (1, 2, 100, etc.)
 */

/**
 * Visual separator between file blocks.
 * 60 horizontal box-drawing characters (U+2500).
 * Chosen because it's visually distinct from code content.
 */
const SEPARATOR = '─'.repeat(60);

/**
 * Format all files into a single output string.
 *
 * @param {Array<{name: string, content: string}>} filesData
 *   Array of objects with at least `name` and `content` properties.
 *   Produced by fileHandler.js readAllFiles().
 *
 * @returns {string}
 *   Formatted concatenation of all files, ready for the editor.
 *   Returns empty string if filesData is null/empty.
 *
 * @example
 *   const data = [
 *     { name: 'Main.kt', content: 'fun main() {}' },
 *     { name: 'layout.xml', content: '<LinearLayout/>' }
 *   ];
 *   const output = processFiles(data);
 *   // output:
 *   // "Main.kt\n\nfun main() {}\n\n──────…──────\n\nlayout.xml\n\n<LinearLayout/>\n"
 */
export function processFiles(filesData) {
    /* Guard: null, undefined, or empty array */
    if (!filesData || filesData.length === 0) {
        return '';
    }

    return filesData
        .map((file, index) => {
            /* Determine if this is the last file.
               We add a separator after every file EXCEPT the last. */
            const isLastFile = index === filesData.length - 1;

            return formatEntry(file.name, file.content, !isLastFile);
        })
        .join('\n');
}

/**
 * Format a single file entry block.
 *
 * Structure:
 *   FileName.ext        ← file name header
 *                       ← blank line
 *   (code content)      ← file content (trailing whitespace trimmed)
 *                       ← trailing newline
 *   ──────────────      ← separator (only if addSep is true)
 *
 * @param {string}  name    – file name (e.g. "MainActivity.kt")
 * @param {string}  content – raw file text content
 * @param {boolean} addSep  – whether to append separator after this block
 * @returns {string} formatted block
 */
function formatEntry(name, content, addSep) {
    /* Build the block:
       Line 1: filename
       Line 2: blank
       Lines 3+: content (trim trailing whitespace/newlines)
       Final: trailing newline */
    let block = `${name}\n\n${content.trimEnd()}\n`;

    /* Add separator between files (not after the last file) */
    if (addSep) {
        block += `\n${SEPARATOR}\n`;
    }

    return block;
}