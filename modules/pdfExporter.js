/**
 * pdfExporter.js
 *
 * Full-featured PDF generation using jsPDF with ALL options:
 *
 * HEADER / FOOTER:
 *  ✅ Enable/disable header toggle
 *  ✅ Custom header text
 *  ✅ Header alignment (left / center / right)
 *  ✅ Header font size (pt)
 *  ✅ Date/time stamp in header
 *  ✅ Header underline
 *  ✅ Page numbers toggle
 *  ✅ Page number position (footer-center / footer-right / header-right)
 *  ✅ "Page X of Y" format with correct totals
 *
 * APPEARANCE:
 *  ✅ Font style (Times New Roman / Courier / Helvetica)
 *  ✅ Background colour (colour picker)
 *  ✅ Text colour (colour picker)
 *
 * TYPOGRAPHY:
 *  ✅ Size mode (Uniform / Compact / Comfortable)
 *  ✅ Base font size (pt)
 *  ✅ Line height multiplier
 *
 * PAGE SETUP:
 *  ✅ Column count (1 / 2 / 3)
 *  ✅ Paper size (A3 / A4 / A5 / Letter / Legal)
 *  ✅ Orientation (Portrait / Landscape)
 *  ✅ Independent margins (Top / Bottom / Left / Right in cm)
 *
 * EXPORT:
 *  ✅ Compression (None / Low / Medium / High)
 *  ✅ Compression hint description
 *  ✅ Custom filename
 *  ✅ Download as PDF
 *  ✅ Preview in new tab
 *  ✅ Copy text to clipboard (with fallback)
 *  ✅ Export stats (page count + file size)
 */

import { showNotification, formatFileSize } from '../utils/helpers.js';

/* ================================================================
   COMPRESSION CONFIGURATION
   ────────────────────────────────────────────────────────────────
   Maps user-facing compression levels to jsPDF settings.

   jsPDF compress: boolean — enables DEFLATE on content streams
   precision: number — decimal places for coordinates (fewer = smaller file)

   none:   compression off, full precision
   low:    compression on, full precision
   medium: compression on, reduced precision
   high:   compression on, minimal precision (smallest file)
   ================================================================ */
const COMPRESSION_MAP = {
    none:   { compress: false, precision: 16 },
    low:    { compress: true,  precision: 16 },
    medium: { compress: true,  precision: 5  },
    high:   { compress: true,  precision: 2  }
};

/** Human-readable descriptions for the compression hint label */
const COMPRESSION_HINTS = {
    none:   '📦 None — no compression, largest file',
    low:    '📦 Low — light compression, high fidelity',
    medium: '📦 Medium — balanced file size and quality',
    high:   '📦 High — maximum compression, smallest file'
};

/* ================================================================
   PUBLIC: initPDFExporter
   ================================================================ */

/**
 * Initialise all export-related controls.
 *
 * @param {Object} cfg – element IDs + editor API
 */
export function initPDFExporter(cfg) {
    const exportBtn      = document.getElementById(cfg.exportBtnId);
    const previewBtn     = document.getElementById(cfg.previewBtnId);
    const copyBtn        = document.getElementById(cfg.copyBtnId);
    const compressionSel = document.getElementById(cfg.compressionId);
    const hintLabel      = document.getElementById('compressionHint');
    const exportStats    = document.getElementById('exportStats');
    const exportInfo     = document.getElementById('lastExportInfo');
    const editor         = cfg.editor;

    /* ── Live compression hint update ── */
    compressionSel.addEventListener('change', () => {
        hintLabel.textContent = COMPRESSION_HINTS[compressionSel.value] || '';
    });

    /**
     * Collect ALL user-chosen options from the DOM into one object.
     * Called at export/preview time so it reads the latest values.
     *
     * @returns {Object} Complete options object
     */
    const gatherOptions = () => ({
        /* Header / Footer */
        enableHeader:    getEl(cfg.enableHeaderId).checked,
        headerText:      getEl(cfg.headerTextId).value.trim(),
        headerAlign:     getEl(cfg.headerAlignId).value,
        headerFontSize:  getNum(cfg.headerFontSizeId, 9),
        showDateTime:    getEl(cfg.showDateTimeId).checked,
        addPageNumbers:  getEl(cfg.addPageNumbersId).checked,
        pageNumPosition: getEl(cfg.pageNumPositionId).value,

        /* Appearance */
        fontStyle:       getEl(cfg.fontStyleId).value,
        bgColor:         getEl(cfg.bgColorId).value,
        textColor:       getEl(cfg.textColorId).value,

        /* Typography */
        sizeMode:        getEl(cfg.sizeModeId).value,
        baseFontSize:    getNum(cfg.baseFontSizeId, 10),
        lineHeight:      getFloat(cfg.lineHeightId, 1),

        /* Page Setup */
        columns:         getNum(cfg.columnsId, 1),
        paperSize:       getEl(cfg.paperSizeId).value,
        orientation:     document.querySelector('input[name="orientation"]:checked').value,
        marginTop:       getFloat(cfg.marginTopId, 1) * 10,      // cm → mm
        marginBottom:    getFloat(cfg.marginBottomId, 1) * 10,
        marginLeft:      getFloat(cfg.marginLeftId, 1) * 10,
        marginRight:     getFloat(cfg.marginRightId, 1) * 10,

        /* Export */
        filename:        getEl(cfg.filenameBtnId).value.trim() || 'code-output',
        compression:     getEl(cfg.compressionId).value,
    });

    /* ════════════════════════════════════
       EXPORT — Download PDF
       ════════════════════════════════════ */
    exportBtn.addEventListener('click', () => {
        const content = editor.getContent();
        if (!content.trim()) {
            showNotification('Editor is empty — nothing to export.', 'warning');
            return;
        }

        try {
            setButtonState(exportBtn, true, '⏳ Generating…');
            const opts = gatherOptions();
            const doc  = buildPDF(content, opts);

            // Show export stats
            const blob = doc.output('blob');
            showExportStats(exportStats, exportInfo, doc, blob.size);

            // Trigger download
            doc.save(`${opts.filename}.pdf`);
            showNotification('PDF exported successfully!', 'success');
        } catch (err) {
            showNotification(`PDF export failed: ${err.message}`, 'error');
            console.error(err);
        } finally {
            setButtonState(exportBtn, false, '📥 Export as PDF');
        }
    });

    /* ════════════════════════════════════
       PREVIEW — Open PDF in new tab
       ════════════════════════════════════ */
    previewBtn.addEventListener('click', () => {
        const content = editor.getContent();
        if (!content.trim()) {
            showNotification('Editor is empty — nothing to preview.', 'warning');
            return;
        }

        try {
            setButtonState(previewBtn, true, '⏳ Building…');
            const opts = gatherOptions();
            const doc  = buildPDF(content, opts);

            // Show export stats
            const blob = doc.output('blob');
            showExportStats(exportStats, exportInfo, doc, blob.size);

            // Open in new tab
            const url = URL.createObjectURL(blob);
            window.open(url, '_blank');
            showNotification('PDF preview opened in new tab.', 'success');
        } catch (err) {
            showNotification(`Preview failed: ${err.message}`, 'error');
            console.error(err);
        } finally {
            setButtonState(previewBtn, false, '👁️ Preview PDF (new tab)');
        }
    });

    /* ════════════════════════════════════
       COPY — Text to clipboard
       ════════════════════════════════════ */
    copyBtn.addEventListener('click', async () => {
        const content = editor.getContent();
        if (!content.trim()) {
            showNotification('Nothing to copy.', 'warning');
            return;
        }

        try {
            await navigator.clipboard.writeText(content);
            showNotification('Copied to clipboard!', 'success');
        } catch {
            // Fallback for insecure contexts (http://)
            fallbackCopy(content);
            showNotification('Copied to clipboard!', 'success');
        }
    });
}

/* ================================================================
   PDF GENERATION ENGINE
   ================================================================ */

/**
 * Build a complete jsPDF document with all user options applied.
 *
 * @param {string} content – plain text from the editor
 * @param {Object} opts    – all gathered options
 * @returns {jsPDF} The built document (not yet saved/downloaded)
 */
function buildPDF(content, opts) {
    const { jsPDF } = window.jspdf;

    /* ── 1. Get compression settings ── */
    const compCfg = COMPRESSION_MAP[opts.compression] || COMPRESSION_MAP.medium;

    /* ── 2. Create the jsPDF document ── */
    const doc = new jsPDF({
        orientation: opts.orientation,
        unit:        'mm',
        format:      opts.paperSize,
        compress:    compCfg.compress,
        precision:   compCfg.precision
    });

    /* ── 3. Page dimensions ── */
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    /* ── 4. Margins (already in mm from gatherOptions) ── */
    const mTop    = opts.marginTop;
    const mBottom = opts.marginBottom;
    const mLeft   = opts.marginLeft;
    const mRight  = opts.marginRight;

    /* ── 5. Typography adjustments based on size mode ── */
    let fontSize  = opts.baseFontSize;
    let lineMulti = opts.lineHeight;

    if (opts.sizeMode === 'compact') {
        fontSize  = Math.max(6, fontSize - 1);
        lineMulti = Math.max(0.7, lineMulti - 0.15);
    } else if (opts.sizeMode === 'comfortable') {
        fontSize  += 1;
        lineMulti += 0.2;
    }

    // Convert pt to mm and apply line height multiplier
    // 1 pt = 0.3528 mm
    const lineH = fontSize * 0.3528 * lineMulti;

    /* ── 6. Column geometry ── */
    const usableW  = pageW - mLeft - mRight;
    const colCount = opts.columns;
    const colGap   = colCount > 1 ? 5 : 0;  // 5mm gap between columns
    const colW     = (usableW - colGap * (colCount - 1)) / colCount;

    /* ── 7. Reserve space for header and footer ── */
    const headerSpace = opts.enableHeader
        ? (opts.headerFontSize * 0.4 + 4)
        : 0;
    const footerSpace = opts.addPageNumbers ? 8 : 0;

    const bodyTop    = mTop + headerSpace;
    const bodyBottom = pageH - mBottom - footerSpace;

    /* ── 8. Parse colours ── */
    const fontName = opts.fontStyle;    // 'times', 'courier', 'helvetica'
    const bgRGB    = hexToRGB(opts.bgColor);
    const textRGB  = hexToRGB(opts.textColor);

    /* ── 9. Helper: draw page background ── */
    const drawBackground = () => {
        if (opts.bgColor !== '#ffffff') {
            doc.setFillColor(bgRGB[0], bgRGB[1], bgRGB[2]);
            doc.rect(0, 0, pageW, pageH, 'F');
        }
    };

    /* ── 10. Helper: draw page header ── */
    const drawHeader = (pageNum) => {
        if (!opts.enableHeader) return;

        // Header font
        doc.setFont(fontName, 'bold');
        doc.setFontSize(opts.headerFontSize);
        doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);

        // Build header text string
        let headerText = opts.headerText;
        if (opts.showDateTime) {
            const dateStr = new Date().toLocaleString();
            headerText = headerText
                ? `${headerText}  •  ${dateStr}`
                : dateStr;
        }

        // Calculate alignment position
        let xPos  = mLeft;
        let align = 'left';
        if (opts.headerAlign === 'center') {
            xPos  = pageW / 2;
            align = 'center';
        } else if (opts.headerAlign === 'right') {
            xPos  = pageW - mRight;
            align = 'right';
        }

        // Draw header text
        if (headerText) {
            doc.text(
                headerText,
                xPos,
                mTop + opts.headerFontSize * 0.35,
                { align: align }
            );
        }

        // Draw underline beneath header
        doc.setDrawColor(textRGB[0], textRGB[1], textRGB[2]);
        doc.setLineWidth(0.2);
        doc.line(
            mLeft,
            mTop + headerSpace - 1.5,
            pageW - mRight,
            mTop + headerSpace - 1.5
        );

        // If page numbers go in header-right, draw provisional number
        if (opts.addPageNumbers && opts.pageNumPosition === 'header-right') {
            doc.setFont(fontName, 'normal');
            doc.setFontSize(7);
            doc.text(
                `Page ${pageNum}`,
                pageW - mRight,
                mTop + opts.headerFontSize * 0.35,
                { align: 'right' }
            );
        }
    };

    /* ── 11. Set up first page ── */
    drawBackground();
    drawHeader(1);

    // Set body text font
    doc.setFont(fontName, 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);

    /* ── 12. Flow text into columns and pages ── */
    let currentPage = 1;
    let currentCol  = 0;
    let y           = bodyTop + 2;

    /**
     * Move to the next column or (if last column) to a new page.
     */
    const advanceColumn = () => {
        currentCol++;

        if (currentCol >= colCount) {
            // Start a new page
            doc.addPage();
            currentPage++;
            drawBackground();
            drawHeader(currentPage);

            // Reset body text font (new page resets context)
            doc.setFont(fontName, 'normal');
            doc.setFontSize(fontSize);
            doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);

            currentCol = 0;
        }

        y = bodyTop + 2;
    };

    /**
     * Calculate X position for the current column.
     * @returns {number} X coordinate in mm
     */
    const getColumnX = () => {
        return mLeft + currentCol * (colW + colGap);
    };

    // Split content into lines and render
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Wrap long lines to fit column width
        const wrappedSegments = line === ''
            ? ['']
            : doc.splitTextToSize(line, colW);

        for (let j = 0; j < wrappedSegments.length; j++) {
            const segment = wrappedSegments[j];

            // Check if we need to advance to next column/page
            if (y + lineH > bodyBottom) {
                advanceColumn();
            }

            // Draw the text segment
            doc.text(segment || ' ', getColumnX(), y);
            y += lineH;
        }
    }

    /* ── 13. Second pass: add page numbers with correct totals ── */
    const totalPages = doc.getNumberOfPages();

    if (opts.addPageNumbers) {
        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
            doc.setPage(pageNum);
            doc.setFont(fontName, 'normal');
            doc.setFontSize(7);
            doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);

            const pageText = `Page ${pageNum} of ${totalPages}`;

            if (opts.pageNumPosition === 'footer-center') {
                doc.text(
                    pageText,
                    pageW / 2,
                    pageH - mBottom + 4,
                    { align: 'center' }
                );
            } else if (opts.pageNumPosition === 'footer-right') {
                doc.text(
                    pageText,
                    pageW - mRight,
                    pageH - mBottom + 4,
                    { align: 'right' }
                );
            } else if (opts.pageNumPosition === 'header-right') {
                // Overwrite the provisional "Page X" text from drawHeader
                // with the correct "Page X of Y" now that we know totalPages.
                // First cover the old text with a background-coloured rectangle.
                doc.setFillColor(bgRGB[0], bgRGB[1], bgRGB[2]);
                doc.rect(
                    pageW - mRight - 32,
                    mTop - 1,
                    33,
                    opts.headerFontSize * 0.45 + 2,
                    'F'
                );
                doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);
                doc.text(
                    pageText,
                    pageW - mRight,
                    mTop + opts.headerFontSize * 0.35,
                    { align: 'right' }
                );
            }
        }
    }

    return doc;
}

/* ================================================================
   UTILITY FUNCTIONS
   ================================================================ */

/**
 * Get a DOM element by id.
 * @param {string} id
 * @returns {HTMLElement}
 */
function getEl(id) {
    return document.getElementById(id);
}

/**
 * Read an element's value as an integer with a fallback default.
 * @param {string} id
 * @param {number} defaultVal
 * @returns {number}
 */
function getNum(id, defaultVal) {
    const val = parseInt(document.getElementById(id).value, 10);
    return isNaN(val) ? defaultVal : val;
}

/**
 * Read an element's value as a float with a fallback default.
 * @param {string} id
 * @param {number} defaultVal
 * @returns {number}
 */
function getFloat(id, defaultVal) {
    const val = parseFloat(document.getElementById(id).value);
    return isNaN(val) ? defaultVal : val;
}

/**
 * Convert a hex colour string like "#ff00aa" to [r, g, b] array.
 * @param {string} hex
 * @returns {number[]}
 */
function hexToRGB(hex) {
    const h = hex.replace('#', '');
    return [
        parseInt(h.substring(0, 2), 16),
        parseInt(h.substring(2, 4), 16),
        parseInt(h.substring(4, 6), 16)
    ];
}

/**
 * Toggle a button between loading and normal state.
 * @param {HTMLButtonElement} btn
 * @param {boolean}           loading
 * @param {string}            text
 */
function setButtonState(btn, loading, text) {
    btn.disabled    = loading;
    btn.textContent = text;
}

/**
 * Display export statistics after PDF generation.
 * Shows page count and approximate file size.
 *
 * @param {HTMLElement} container
 * @param {HTMLElement} label
 * @param {jsPDF}       doc
 * @param {number}      blobSize – blob size in bytes
 */
function showExportStats(container, label, doc, blobSize) {
    const pages = doc.getNumberOfPages();
    label.textContent = `📊 Last export: ${pages} page(s), ~${formatFileSize(blobSize)}`;
    container.style.display = 'block';
}

/**
 * Clipboard fallback for insecure contexts (http://) or older browsers.
 * Creates a temporary off-screen textarea, copies from it, then removes it.
 *
 * @param {string} text
 */
function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    Object.assign(textarea.style, {
        position: 'fixed',
        left: '-9999px',
        top: '-9999px',
        opacity: '0'
    });
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
}