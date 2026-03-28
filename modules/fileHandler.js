/**
 * fileHandler.js
 *
 * Responsibilities:
 *  • Set up drag-and-drop on the drop zone
 *  • Set up the <input type="file"> picker
 *  • Validate file extensions (.kt, .xml only)
 *  • Maintain an internal list of uploaded File objects
 *  • Render the file list UI (with individual remove buttons)
 *  • Read all files as text and hand them to the callback
 */

import { formatFileSize, showNotification } from '../utils/helpers.js';

/* Module-level state: the list of files the user has added */
let uploadedFiles = [];

/**
 * Initialise the file-upload subsystem.
 *
 * @param {Object} cfg – element IDs and the onProcess callback
 */
export function initFileHandler(cfg) {
    const dropZone        = document.getElementById(cfg.dropZoneId);
    const fileInput       = document.getElementById(cfg.fileInputId);
    const fileList        = document.getElementById(cfg.fileListId);
    const fileCount       = document.getElementById(cfg.fileCountId);
    const fileListSection = document.getElementById(cfg.fileListSectionId);
    const clearBtn        = document.getElementById(cfg.clearBtnId);
    const processBtn      = document.getElementById(cfg.processBtnId);

    /* — Drag & drop events — */
    setupDragDrop(dropZone, files => {
        addFiles(files, fileList, fileCount, fileListSection);
    });

    /* — Clicking drop zone (outside the button label) opens picker — */
    dropZone.addEventListener('click', e => {
        if (!e.target.closest('.btn-file')) fileInput.click();
    });

    /* — File picker change — */
    fileInput.addEventListener('change', e => {
        addFiles(e.target.files, fileList, fileCount, fileListSection);
        fileInput.value = '';
    });

    /* — Clear all uploaded files — */
    clearBtn.addEventListener('click', () => {
        uploadedFiles = [];
        renderFileList(fileList, fileCount, fileListSection);
        showNotification('All files cleared.', 'info');
    });

    /* — Process button — */
    processBtn.addEventListener('click', async () => {
        if (uploadedFiles.length === 0) {
            showNotification('No files to process — upload some first!', 'error');
            return;
        }

        try {
            processBtn.disabled    = true;
            processBtn.textContent = '⏳ Processing…';

            const data = await readAllFiles(uploadedFiles);
            cfg.onProcess(data);

            showNotification(`${data.length} file(s) processed successfully!`, 'success');
        } catch (err) {
            showNotification(`Error: ${err.message}`, 'error');
        } finally {
            processBtn.disabled    = false;
            processBtn.textContent = '⚙️ Process Files';
        }
    });
}

/* ==============================================================
   INTERNAL HELPERS
   ============================================================== */

/**
 * Wire drag events to add visual feedback and capture drops.
 */
function setupDragDrop(zone, onFiles) {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt =>
        zone.addEventListener(evt, e => { e.preventDefault(); e.stopPropagation(); })
    );

    ['dragenter', 'dragover'].forEach(evt =>
        zone.addEventListener(evt, () => zone.classList.add('drop-zone--active'))
    );

    ['dragleave', 'drop'].forEach(evt =>
        zone.addEventListener(evt, () => zone.classList.remove('drop-zone--active'))
    );

    zone.addEventListener('drop', e => onFiles(e.dataTransfer.files));
}

/**
 * Check that a file has an accepted extension.
 */
function isValidFile(file) {
    const name = file.name.toLowerCase();
    return name.endsWith('.kt') || name.endsWith('.xml');
}

/**
 * Merge new files into the module array, skip dupes & invalid exts.
 */
function addFiles(filesList, fileListEl, fileCountEl, sectionEl) {
    let added    = 0;
    let rejected = 0;

    Array.from(filesList).forEach(file => {
        if (!isValidFile(file)) { rejected++; return; }

        const dup = uploadedFiles.some(f => f.name === file.name && f.size === file.size);
        if (!dup) { uploadedFiles.push(file); added++; }
    });

    if (rejected) showNotification(`${rejected} file(s) rejected — only .kt and .xml accepted.`, 'warning');
    if (added)    showNotification(`${added} file(s) added.`, 'success');

    renderFileList(fileListEl, fileCountEl, sectionEl);
}

/**
 * Re-render the file list <ul> from the current uploadedFiles array.
 */
function renderFileList(listEl, countEl, sectionEl) {
    countEl.textContent = uploadedFiles.length;

    if (uploadedFiles.length === 0) {
        sectionEl.style.display = 'none';
        return;
    }

    sectionEl.style.display = 'block';
    listEl.innerHTML = '';

    uploadedFiles.forEach((file, idx) => {
        const icon = file.name.endsWith('.kt') ? '🟣' : '🟢';
        const ext  = file.name.split('.').pop().toUpperCase();

        const li = document.createElement('li');
        li.className = 'file-item';
        li.innerHTML = `
            <div class="file-info">
                <span class="file-icon">${icon}</span>
                <span class="file-name" title="${file.name}">${file.name}</span>
                <span class="file-badge">${ext}</span>
                <span class="file-size">${formatFileSize(file.size)}</span>
            </div>
            <button class="btn btn-icon btn-sm file-remove"
                    data-index="${idx}" title="Remove">✕</button>
        `;

        li.querySelector('.file-remove').addEventListener('click', () => {
            uploadedFiles.splice(idx, 1);
            renderFileList(listEl, countEl, sectionEl);
            showNotification('File removed.', 'info');
        });

        listEl.appendChild(li);
    });
}

/**
 * Read a single File object as UTF-8 text.
 * Returns a Promise resolving to { name, content, size, type }.
 */
function readFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload  = () => resolve({
            name:    file.name,
            content: reader.result,
            size:    file.size,
            type:    file.name.split('.').pop()
        });
        reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
        reader.readAsText(file);
    });
}

/**
 * Read every file in the array concurrently via Promise.all.
 */
function readAllFiles(files) {
    return Promise.all(files.map(readFile));
}