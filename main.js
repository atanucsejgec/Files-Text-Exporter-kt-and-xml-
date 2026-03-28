/**
 * main.js — Application entry-point.
 *
 * This file initialises all modules after the DOM is ready.
 * Each module receives the IDs of the DOM elements it needs,
 * keeping modules decoupled from the HTML structure.
 *
 * Module Initialization Order:
 *  1. Theme toggle (light/dark)
 *  2. Editor (textarea wrapper)
 *  3. File handler (upload, drag-drop, process)
 *  4. Line filter (keyword removal, undo)
 *  5. PDF exporter (all PDF options, export, preview, copy)
 */

import { initFileHandler }  from './modules/fileHandler.js';
import { processFiles }      from './modules/processor.js';
import { initEditor }        from './modules/editor.js';
import { initFilter }        from './modules/filter.js';
import { initPDFExporter }   from './modules/pdfExporter.js';
import { initThemeToggle }   from './utils/helpers.js';

document.addEventListener('DOMContentLoaded', () => {

    /* ── 1. Theme Toggle ── */
    initThemeToggle();

    /* ── 2. Editor ── */
    const editor = initEditor('outputEditor');

    /* ── 3. File Handler ──
       When user clicks "Process Files", the callback formats
       the file data via processor.js and sets it in the editor. */
    initFileHandler({
        dropZoneId:        'dropZone',
        fileInputId:       'fileInput',
        fileListId:        'fileList',
        fileCountId:       'fileCount',
        fileListSectionId: 'fileListSection',
        clearBtnId:        'clearFiles',
        processBtnId:      'processBtn',
        onProcess(filesData) {
            const formatted = processFiles(filesData);
            editor.setContent(formatted);
        }
    });

    /* ── 4. Line Filter ── */
    initFilter({
        inputId:             'filterInput',
        filterBtnId:         'filterBtn',
        undoBtnId:           'undoBtn',
        keywordsContainerId: 'activeKeywords',
        editor
    });

    /* ── 5. PDF Exporter ──
       Receives IDs for ALL configurable options so it can
       read user preferences at export time. */
    initPDFExporter({
        /* Buttons */
        exportBtnId:       'exportBtn',
        previewBtnId:      'previewBtn',
        copyBtnId:         'copyBtn',

        /* Filename */
        filenameBtnId:     'pdfFilename',

        /* Header / Footer options */
        enableHeaderId:    'enableHeader',
        headerTextId:      'headerText',
        headerAlignId:     'headerAlign',
        headerFontSizeId:  'headerFontSize',
        showDateTimeId:    'showDateTime',
        addPageNumbersId:  'addPageNumbers',
        pageNumPositionId: 'pageNumPosition',

        /* Appearance options */
        fontStyleId:       'fontStyle',
        bgColorId:         'bgColor',
        textColorId:       'textColor',

        /* Typography options */
        sizeModeId:        'sizeMode',
        baseFontSizeId:    'baseFontSize',
        lineHeightId:      'lineHeight',

        /* Page setup options */
        columnsId:         'columns',
        paperSizeId:       'paperSize',
        marginTopId:       'marginTop',
        marginBottomId:    'marginBottom',
        marginLeftId:      'marginLeft',
        marginRightId:     'marginRight',

        /* Compression */
        compressionId:     'compression',

        /* Editor reference */
        editor
    });
});