/**
 * processor.js
 *
 * Takes an array of file-data objects produced by fileHandler
 * and returns a single formatted string ready for the editor.
 *
 * Output format:
 *   <File Name 1>
 *
 *   <Code Content of File 1>
 *
 *   ────────────────────────────────
 *
 *   <File Name 2>
 *   ...
 */

const SEPARATOR = '─'.repeat(60);

/**
 * Format all files into a single output string.
 *
 * @param {Array<{name:string, content:string}>} filesData
 * @returns {string}
 */
export function processFiles(filesData) {
    if (!filesData || filesData.length === 0) return '';

    return filesData
        .map((file, i) => formatEntry(file.name, file.content, i < filesData.length - 1))
        .join('\n');
}

/**
 * Format a single file entry block.
 *
 * @param {string}  name      – file name
 * @param {string}  content   – raw file text
 * @param {boolean} addSep    – append separator after this block?
 * @returns {string}
 */
function formatEntry(name, content, addSep) {
    let block = `${name}\n\n${content.trimEnd()}\n`;
    if (addSep) block += `\n${SEPARATOR}\n`;
    return block;
}