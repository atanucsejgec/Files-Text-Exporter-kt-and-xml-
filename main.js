/**
 * main.js — Application entry-point.
 *
 * Wires every module together after the DOM is ready.
 * Each module is initialised with the IDs / references it needs
 * so modules stay decoupled from the HTML structure.
 */

import { initFileHandler }  from './modules/fileHandler.js';
import { processFiles }      from './modules/processor.js';
import { initEditor }        from './modules/editor.js';
import { initFilter }        from './modules/filter.js';
import { initPDFExporter }   from './modules/pdfExporter.js';
import { initThemeToggle }   from './utils/helpers.js';

document.addEventListener('DOMContentLoaded', () => {

    /* 1 — Dark / light theme toggle */
    initThemeToggle();

    /* 2 — Output editor (textarea wrapper) */
    const editor = initEditor('outputEditor');

    /* 3 — File upload & drag-drop
           When the user clicks "Process Files" the callback receives
           an array of { name, content } objects that we format via
           the processor module and push into the editor. */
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

    /* 4 — Keyword-based line filter with undo support */
    initFilter({
        inputId:             'filterInput',
        filterBtnId:         'filterBtn',
        undoBtnId:           'undoBtn',
        keywordsContainerId: 'activeKeywords',
        editor
    });

    /* 5 — PDF export + preview + clipboard copy
           Passes ALL option element IDs so pdfExporter
           can read user preferences at export time.
           Includes the RESTORED compression control. */
    initPDFExporter({
        exportBtnId:      'exportBtn',
        previewBtnId:     'previewBtn',
        copyBtnId:        'copyBtn',
        filenameBtnId:    'pdfFilename',

        /* Header / Footer */
        enableHeaderId:   'enableHeader',
        headerTextId:     'headerText',
        headerAlignId:    'headerAlign',
        headerFontSizeId: 'headerFontSize',
        showDateTimeId:   'showDateTime',
        addPageNumbersId: 'addPageNumbers',
        pageNumPositionId:'pageNumPosition',

        /* Appearance */
        fontStyleId:      'fontStyle',
        bgColorId:        'bgColor',
        textColorId:      'textColor',

        /* Typography */
        sizeModeId:       'sizeMode',
        baseFontSizeId:   'baseFontSize',
        lineHeightId:     'lineHeight',

        /* Page Setup */
        columnsId:        'columns',
        paperSizeId:      'paperSize',
        marginTopId:      'marginTop',
        marginBottomId:   'marginBottom',
        marginLeftId:     'marginLeft',
        marginRightId:    'marginRight',

        /* Export options (RESTORED) */
        compressionId:    'compression',

        editor
    });
});