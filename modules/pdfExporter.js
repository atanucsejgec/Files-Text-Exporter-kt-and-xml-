/**
 * pdfExporter.js
 *
 * Generates a downloadable (or previewable) PDF from the editor
 * content using jsPDF.
 *
 * COMPLETE feature set:
 *  ─ Header text with alignment, font size, date/time stamp
 *  ─ Page numbers with configurable position
 *  ─ Font style (Times / Courier / Helvetica)
 *  ─ Background colour & text colour
 *  ─ Size mode (Uniform / Compact / Comfortable)
 *  ─ Base font size & line-height multiplier
 *  ─ Column count (1 / 2 / 3)
 *  ─ Paper size (A3, A4, A5, Letter, Legal)
 *  ─ Orientation (portrait / landscape)
 *  ─ Independent margins (top / bottom / left / right) in cm
 *  ─ Custom filename
 *  ─ PDF Compression (none / low / medium / high) — RESTORED
 *  ─ Preview in new tab
 *  ─ Copy text to clipboard
 *  ─ Export stats (page count, approx size)
 */

import { showNotification, formatFileSize } from '../utils/helpers.js';

/**
 * Map user-facing compression levels to jsPDF image quality values.
 * jsPDF "compress" is a boolean — it enables DEFLATE on streams.
 * For finer control we also reduce image quality (if any images were
 * embedded) and line-drawing precision via decimal places.
 *
 * none   → compression disabled
 * low    → compression on, high precision
 * medium → compression on, medium precision
 * high   → compression on, low precision (smaller file)
 */
const COMPRESSION_MAP = {
    none:   { compress: false, precision: 16 },
    low:    { compress: true,  precision: 16 },
    medium: { compress: true,  precision: 5  },
    high:   { compress: true,  precision: 2  }
};

/**
 * Human-readable descriptions for the compression hint label.
 */
const COMPRESSION_HINTS = {
    none:   '📦 None — no compression, largest file',
    low:    '📦 Low — light compression, high fidelity',
    medium: '📦 Medium — balanced file size and quality',
    high:   '📦 High — maximum compression, smallest file'
};

/**
 * Initialise all export-related controls.
 *
 * @param {Object} cfg – element IDs + editor API reference
 */
export function initPDFExporter(cfg) {
    const exportBtn     = document.getElementById(cfg.exportBtnId);
    const previewBtn    = document.getElementById(cfg.previewBtnId);
    const copyBtn       = document.getElementById(cfg.copyBtnId);
    const compressionSel = document.getElementById(cfg.compressionId);
    const hintLabel     = document.getElementById('compressionHint');
    const exportStats   = document.getElementById('exportStats');
    const exportInfo    = document.getElementById('lastExportInfo');
    const editor        = cfg.editor;

    /* ── Live compression hint update ── */
    compressionSel.addEventListener('change', () => {
        hintLabel.textContent = COMPRESSION_HINTS[compressionSel.value] || '';
    });

    /**
     * Collect every user-chosen option from the DOM into one object.
     * Called at export / preview time so it reads the latest values.
     */
    const gatherOptions = () => ({
        /* Header / Footer */
        enableHeader:    el(cfg.enableHeaderId).checked,
        headerText:      el(cfg.headerTextId).value.trim(),
        headerAlign:     el(cfg.headerAlignId).value,
        headerFontSize:  num(cfg.headerFontSizeId, 9),
        showDateTime:    el(cfg.showDateTimeId).checked,
        addPageNumbers:  el(cfg.addPageNumbersId).checked,
        pageNumPosition: el(cfg.pageNumPositionId).value,

        /* Appearance */
        fontStyle:       el(cfg.fontStyleId).value,
        bgColor:         el(cfg.bgColorId).value,
        textColor:       el(cfg.textColorId).value,

        /* Typography */
        sizeMode:        el(cfg.sizeModeId).value,
        baseFontSize:    num(cfg.baseFontSizeId, 10),
        lineHeight:      numF(cfg.lineHeightId, 1),

        /* Page Setup */
        columns:         num(cfg.columnsId, 1),
        paperSize:       el(cfg.paperSizeId).value,
        orientation:     document.querySelector('input[name="orientation"]:checked').value,
        marginTop:       numF(cfg.marginTopId, 1)    * 10,   // cm → mm
        marginBottom:    numF(cfg.marginBottomId, 1)  * 10,
        marginLeft:      numF(cfg.marginLeftId, 1)    * 10,
        marginRight:     numF(cfg.marginRightId, 1)   * 10,

        /* Export / Compression (RESTORED) */
        filename:        el(cfg.filenameBtnId).value.trim() || 'code-output',
        compression:     el(cfg.compressionId).value
    });

    /* ────────────────────────────────────
       EXPORT (download)
       ──────────────────────────────────── */
    exportBtn.addEventListener('click', () => {
        const content = editor.getContent();
        if (!content.trim()) {
            showNotification('Editor is empty — nothing to export.', 'warning');
            return;
        }

        try {
            setButtonLoading(exportBtn, true, '⏳ Generating…');
            const opts = gatherOptions();
            const doc  = buildPDF(content, opts);

            /* Show export stats */
            const blob = doc.output('blob');
            showExportStats(exportStats, exportInfo, doc, blob.size);

            doc.save(`${opts.filename}.pdf`);
            showNotification('PDF exported successfully!', 'success');
        } catch (err) {
            showNotification(`PDF export failed: ${err.message}`, 'error');
            console.error(err);
        } finally {
            setButtonLoading(exportBtn, false, '📥 Export as PDF');
        }
    });

    /* ────────────────────────────────────
       PREVIEW (open in new tab)
       ──────────────────────────────────── */
    previewBtn.addEventListener('click', () => {
        const content = editor.getContent();
        if (!content.trim()) {
            showNotification('Editor is empty — nothing to preview.', 'warning');
            return;
        }

        try {
            setButtonLoading(previewBtn, true, '⏳ Building…');
            const opts = gatherOptions();
            const doc  = buildPDF(content, opts);

            const blob = doc.output('blob');
            showExportStats(exportStats, exportInfo, doc, blob.size);

            const url = URL.createObjectURL(blob);
            window.open(url, '_blank');

            showNotification('PDF preview opened in new tab.', 'success');
        } catch (err) {
            showNotification(`Preview failed: ${err.message}`, 'error');
            console.error(err);
        } finally {
            setButtonLoading(previewBtn, false, '👁️ Preview PDF (new tab)');
        }
    });

    /* ────────────────────────────────────
       COPY TO CLIPBOARD
       ──────────────────────────────────── */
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
            fallbackCopy(content);
            showNotification('Copied to clipboard!', 'success');
        }
    });
}

/* ==============================================================
   PDF GENERATION ENGINE
   ============================================================== */

/**
 * Build the jsPDF document with all user options applied.
 *
 * @param {string} content – plain text from the editor
 * @param {Object} opts    – gathered options object
 * @returns {jsPDF}
 */
function buildPDF(content, opts) {
    const { jsPDF } = window.jspdf;

    /* ── 1. Compression settings ── */
    const compCfg = COMPRESSION_MAP[opts.compression] || COMPRESSION_MAP.medium;

    /* ── 2. Create the jsPDF document ── */
    const doc = new jsPDF({
        orientation: opts.orientation,
        unit:        'mm',
        format:      opts.paperSize,
        compress:    compCfg.compress,
        precision:   compCfg.precision        // fewer decimals → smaller file
    });

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    /* ── 3. Margins ── */
    const mTop    = opts.marginTop;
    const mBottom = opts.marginBottom;
    const mLeft   = opts.marginLeft;
    const mRight  = opts.marginRight;

    /* ── 4. Size-mode adjustments ── */
    let fontSize  = opts.baseFontSize;
    let lineMulti = opts.lineHeight;

    if (opts.sizeMode === 'compact') {
        fontSize  = Math.max(6, fontSize - 1);
        lineMulti = Math.max(0.7, lineMulti - 0.15);
    } else if (opts.sizeMode === 'comfortable') {
        fontSize  += 1;
        lineMulti += 0.2;
    }

    /* pt → mm conversion: 1 pt = 0.3528 mm */
    const lineH = fontSize * 0.3528 * lineMulti;

    /* ── 5. Column geometry ── */
    const usableW  = pageW - mLeft - mRight;
    const colCount = opts.columns;
    const colGap   = colCount > 1 ? 5 : 0;
    const colW     = (usableW - colGap * (colCount - 1)) / colCount;

    /* ── 6. Header / footer reserved space ── */
    const headerSpace = opts.enableHeader ? (opts.headerFontSize * 0.4 + 4) : 0;
    const footerSpace = opts.addPageNumbers ? 8 : 0;

    const bodyTop    = mTop + headerSpace;
    const bodyBottom = pageH - mBottom - footerSpace;

    /* ── 7. Parse colours ── */
    const fontName = opts.fontStyle;
    const bgRGB    = hexToRGB(opts.bgColor);
    const textRGB  = hexToRGB(opts.textColor);

    /* ── 8. Helper: fill page background ── */
    const drawBg = () => {
        if (opts.bgColor !== '#ffffff') {
            doc.setFillColor(bgRGB[0], bgRGB[1], bgRGB[2]);
            doc.rect(0, 0, pageW, pageH, 'F');
        }
    };

    /* ── 9. Helper: draw page header ── */
    const drawHeader = (pageNum) => {
        if (!opts.enableHeader) return;

        doc.setFont(fontName, 'bold');
        doc.setFontSize(opts.headerFontSize);
        doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);

        /* Build header string */
        let hdrText = opts.headerText;
        if (opts.showDateTime) {
            const dt = new Date().toLocaleString();
            hdrText = hdrText ? `${hdrText}  •  ${dt}` : dt;
        }

        /* Alignment */
        let x     = mLeft;
        let align = 'left';
        if (opts.headerAlign === 'center') {
            x = pageW / 2;
            align = 'center';
        } else if (opts.headerAlign === 'right') {
            x = pageW - mRight;
            align = 'right';
        }

        if (hdrText) {
            doc.text(hdrText, x, mTop + opts.headerFontSize * 0.35, { align });
        }

        /* Thin underline beneath header */
        doc.setDrawColor(textRGB[0], textRGB[1], textRGB[2]);
        doc.setLineWidth(0.2);
        doc.line(mLeft, mTop + headerSpace - 1.5, pageW - mRight, mTop + headerSpace - 1.5);

        /* Page number in header-right position (provisional) */
        if (opts.addPageNumbers && opts.pageNumPosition === 'header-right') {
            doc.setFont(fontName, 'normal');
            doc.setFontSize(7);
            doc.text(`Page ${pageNum}`, pageW - mRight, mTop + opts.headerFontSize * 0.35, { align: 'right' });
        }
    };

    /* ── 10. First page setup ── */
    drawBg();
    drawHeader(1);

    doc.setFont(fontName, 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);

    /* ── 11. Paginate content across columns and pages ── */
    let currentPage = 1;
    let col         = 0;
    let y           = bodyTop + 2;

    /** Advance to next column or, if last column, to a new page */
    const nextColumn = () => {
        col++;
        if (col >= colCount) {
            doc.addPage();
            currentPage++;
            drawBg();
            drawHeader(currentPage);
            doc.setFont(fontName, 'normal');
            doc.setFontSize(fontSize);
            doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);
            col = 0;
        }
        y = bodyTop + 2;
    };

    /** X position for the current column */
    const colX = () => mLeft + col * (colW + colGap);

    const lines = content.split('\n');

    for (const line of lines) {
        /* Wrap long lines to fit the column width */
        const wrapped = line === ''
            ? ['']
            : doc.splitTextToSize(line, colW);

        for (const seg of wrapped) {
            if (y + lineH > bodyBottom) nextColumn();
            doc.text(seg || ' ', colX(), y);
            y += lineH;
        }
    }

    /* ── 12. Second pass: page numbers with correct totals ── */
    const totalPages = doc.getNumberOfPages();

    if (opts.addPageNumbers) {
        for (let p = 1; p <= totalPages; p++) {
            doc.setPage(p);
            doc.setFont(fontName, 'normal');
            doc.setFontSize(7);
            doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);

            const txt = `Page ${p} of ${totalPages}`;

            if (opts.pageNumPosition === 'footer-center') {
                doc.text(txt, pageW / 2, pageH - mBottom + 4, { align: 'center' });
            } else if (opts.pageNumPosition === 'footer-right') {
                doc.text(txt, pageW - mRight, pageH - mBottom + 4, { align: 'right' });
            } else if (opts.pageNumPosition === 'header-right') {
                /*
                 * Overwrite the provisional "Page X" text (drawn in drawHeader)
                 * with the correct "Page X of Y" now that we know totalPages.
                 * We paint a small rect in the bg colour to cover the old text.
                 */
                doc.setFillColor(bgRGB[0], bgRGB[1], bgRGB[2]);
                doc.rect(pageW - mRight - 30, mTop - 1, 31, opts.headerFontSize * 0.45 + 2, 'F');
                doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);
                doc.text(txt, pageW - mRight, mTop + opts.headerFontSize * 0.35, { align: 'right' });
            }
        }
    }

    return doc;
}

/* ==============================================================
   UTILITY FUNCTIONS
   ============================================================== */

/** Shorthand: get element by id */
function el(id) {
    return document.getElementById(id);
}

/** Read element value as integer with fallback */
function num(id, def) {
    return parseInt(document.getElementById(id).value, 10) || def;
}

/** Read element value as float with fallback */
function numF(id, def) {
    return parseFloat(document.getElementById(id).value) || def;
}

/**
 * Convert a hex colour string "#rrggbb" → [r, g, b].
 *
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
 *
 * @param {HTMLButtonElement} btn
 * @param {boolean} loading
 * @param {string}  text
 */
function setButtonLoading(btn, loading, text) {
    btn.disabled    = loading;
    btn.textContent = text;
}

/**
 * Display export statistics (page count, file size) after generation.
 *
 * @param {HTMLElement} container – wrapper element
 * @param {HTMLElement} label     – text element inside wrapper
 * @param {jsPDF}       doc      – the generated document
 * @param {number}      blobSize – blob size in bytes
 */
function showExportStats(container, label, doc, blobSize) {
    const pages = doc.getNumberOfPages();
    label.textContent = `📊 Last export: ${pages} page(s), ~${formatFileSize(blobSize)}`;
    container.style.display = 'block';
}

/**
 * Clipboard fallback using a temporary off-screen <textarea>.
 * Used when the Clipboard API is unavailable (e.g. http://).
 *
 * @param {string} text
 */
function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    Object.assign(ta.style, { position: 'fixed', opacity: '0' });
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
}