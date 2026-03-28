/**
 * fileHandler.js
 *
 * Complete file upload module with:
 *  • Drag-and-drop (FIXED with dragCounter for child elements)
 *  • File picker (Browse button)
 *  • Binary blacklist — accepts ANY text file
 *  • Binary content detection (null byte safety check)
 *  • Language-specific file icons (60+ types)
 *  • Duplicate detection (name + size)
 *  • Individual file removal
 *  • Clear all files
 *  • File count & size display
 *  • Read all files as UTF-8 text
 *
 * DRAG & DROP FIX EXPLANATION:
 *  When dragging over a parent element, moving the cursor onto a
 *  child element fires: dragenter(child) + dragleave(parent).
 *  This falsely removes the active highlight. The fix uses a
 *  dragCounter: increment on every dragenter, decrement on every
 *  dragleave. Only remove highlight when counter reaches 0.
 */

import { formatFileSize, showNotification } from '../utils/helpers.js';

/* ================================================================
   MODULE STATE
   ================================================================ */

/** @type {File[]} All files the user has uploaded */
let uploadedFiles = [];

/* ================================================================
   BINARY EXTENSION BLACKLIST
   ────────────────────────────────────────────────────────────────
   Files with these extensions are REJECTED because reading them
   as text produces garbled output.
   Everything NOT in this list is ACCEPTED — this means any text
   file with any extension (even custom ones) will work.
   ================================================================ */
const BINARY_EXTENSIONS = new Set([
    /* ── Images ── */
    'png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'icns',
    'webp', 'avif', 'tiff', 'tif', 'psd', 'ai', 'eps',
    'raw', 'cr2', 'nef', 'orf', 'sr2', 'heic', 'heif',
    'dng', 'arw', 'jfif', 'exr', 'hdr',

    /* ── Video ── */
    'mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv', 'webm',
    'm4v', 'mpg', 'mpeg', '3gp', '3g2', 'ogv', 'vob',
    'mts', 'm2ts', 'divx', 'asf', 'rm', 'rmvb',
    'f4v', 'swf',

    /* ── Audio ── */
    'mp3', 'wav', 'flac', 'aac', 'ogg', 'oga', 'wma',
    'm4a', 'opus', 'aiff', 'aif', 'alac', 'ape', 'mid',
    'midi', 'amr', 'ac3', 'dts', 'pcm', 'au', 'ra',

    /* ── Archives / Compressed ── */
    'zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'zst',
    'lz', 'lz4', 'lzma', 'cab', 'iso', 'dmg', 'img',
    'tgz', 'tbz2', 'txz', 'war', 'ear', 'jar',
    'apk', 'ipa', 'deb', 'rpm', 'snap', 'flatpak',
    'appimage', 'pkg', 'msi', 'msix',

    /* ── Executables / Object Files ── */
    'exe', 'dll', 'so', 'dylib', 'bin', 'dat',
    'com', 'sys', 'drv', 'ocx', 'cpl', 'scr',
    'elf', 'o', 'obj', 'lib', 'a', 'ko',
    'class', 'pyc', 'pyo', 'pyd',
    'wasm',

    /* ── Binary Document Formats ── */
    'pdf',
    'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'odt', 'ods', 'odp', 'odg',
    'pages', 'numbers', 'key',
    'rtf',

    /* ── Fonts ── */
    'ttf', 'otf', 'woff', 'woff2', 'eot', 'fon',

    /* ── Database Files ── */
    'db', 'sqlite', 'sqlite3', 'mdb', 'accdb', 'dbf',
    'frm', 'ibd', 'myd', 'myi',

    /* ── 3D / CAD ── */
    'blend', 'fbx', 'stl', '3ds', 'dae',
    'glb', 'gltf', 'usdz', 'step', 'stp', 'iges',
    'dwg', 'dxf',

    /* ── Disk Images / Virtual ── */
    'vdi', 'vhd', 'vhdx', 'vmdk', 'qcow2', 'ova', 'ovf',

    /* ── Game / Misc Binary ── */
    'unity', 'unitypackage', 'asset',
    'pak', 'bsp', 'wad', 'vpk',
    'rom', 'nes', 'snes', 'gba', 'nds',

    /* ── Certificates (binary forms) ── */
    'p12', 'pfx', 'der', 'keystore', 'jks', 'bks',

    /* ── Editor Swap Files ── */
    'swp', 'swo',
]);

/* ================================================================
   FILE ICON MAP
   ────────────────────────────────────────────────────────────────
   Maps file extensions to emoji icons for the file list.
   Falls back to 📄 for any extension not listed.
   ================================================================ */
const ICON_MAP = {
    /* Kotlin */
    'kt': '🟣',
    'kts': '🟣',

    /* Java / JVM */
    'java': '☕',
    'groovy': '🐘',
    'gradle': '🐘',
    'scala': '🔺',
    'clj': '🟢',
    'cljs': '🟢',

    /* XML / SVG */
    'xml': '🟢',
    'svg': '🟢',
    'xhtml': '🟢',

    /* Python */
    'py': '🐍',
    'pyw': '🐍',
    'pyi': '🐍',
    'pyx': '🐍',

    /* JavaScript */
    'js': '🟡',
    'mjs': '🟡',
    'cjs': '🟡',
    'jsx': '🟡',

    /* TypeScript */
    'ts': '🔵',
    'tsx': '🔵',
    'mts': '🔵',
    'cts': '🔵',

    /* C */
    'c': '🔷',
    'h': '🔷',

    /* C++ */
    'cpp': '🔶',
    'cxx': '🔶',
    'cc': '🔶',
    'hpp': '🔶',
    'hxx': '🔶',
    'hh': '🔶',

    /* C# / .NET */
    'cs': '💜',
    'csx': '💜',
    'fs': '💙',
    'fsx': '💙',
    'vb': '💎',

    /* Go */
    'go': '🩵',

    /* Rust */
    'rs': '🦀',

    /* Ruby */
    'rb': '🔴',
    'erb': '🔴',
    'rake': '🔴',
    'gemspec': '🔴',

    /* PHP */
    'php': '🐘',
    'phtml': '🐘',

    /* Swift */
    'swift': '🧡',

    /* Dart */
    'dart': '🎯',

    /* HTML */
    'html': '🌐',
    'htm': '🌐',

    /* CSS / Preprocessors */
    'css': '🎨',
    'scss': '🎨',
    'sass': '🎨',
    'less': '🎨',
    'styl': '🎨',
    'stylus': '🎨',
    'pcss': '🎨',

    /* Shell / Scripts */
    'sh': '⬛',
    'bash': '⬛',
    'zsh': '⬛',
    'fish': '⬛',
    'csh': '⬛',
    'ksh': '⬛',
    'bat': '⬛',
    'cmd': '⬛',
    'ps1': '⬛',
    'psm1': '⬛',

    /* SQL */
    'sql': '🗃️',
    'mysql': '🗃️',
    'pgsql': '🗃️',

    /* JSON */
    'json': '📋',
    'jsonc': '📋',
    'json5': '📋',

    /* YAML */
    'yaml': '📝',
    'yml': '📝',

    /* TOML / Config */
    'toml': '⚙️',
    'ini': '⚙️',
    'cfg': '⚙️',
    'conf': '⚙️',
    'config': '⚙️',
    'env': '⚙️',
    'properties': '⚙️',

    /* Markdown / Docs */
    'md': '📖',
    'mdx': '📖',
    'markdown': '📖',
    'rst': '📖',
    'adoc': '📖',
    'asciidoc': '📖',

    /* LaTeX */
    'tex': '📐',
    'latex': '📐',

    /* Plain Text / Logs */
    'txt': '📄',
    'text': '📄',
    'log': '📄',
    'out': '📄',

    /* Vue */
    'vue': '💚',

    /* Svelte */
    'svelte': '🧡',

    /* Astro */
    'astro': '🚀',

    /* Lua */
    'lua': '🌙',

    /* R */
    'r': '📊',
    'rmd': '📊',

    /* Haskell */
    'hs': '🟪',
    'lhs': '🟪',

    /* Elixir / Erlang */
    'ex': '💧',
    'exs': '💧',
    'erl': '💧',
    'hrl': '💧',

    /* Perl */
    'pl': '🐪',
    'pm': '🐪',
    'perl': '🐪',

    /* Docker */
    'dockerfile': '🐳',

    /* Makefile / Build */
    'makefile': '🔧',
    'cmake': '🔧',

    /* GraphQL */
    'graphql': '🔗',
    'gql': '🔗',

    /* Protocol Buffers */
    'proto': '📡',

    /* CSV / TSV */
    'csv': '📊',
    'tsv': '📊',

    /* Diff / Patch */
    'diff': '🔀',
    'patch': '🔀',

    /* Terraform / HCL */
    'tf': '🏗️',
    'tfvars': '🏗️',
    'hcl': '🏗️',

    /* Assembly */
    'asm': '🔩',
    's': '🔩',

    /* Zig */
    'zig': '⚡',

    /* Nim */
    'nim': '👑',

    /* Julia */
    'jl': '🟣',

    /* Template engines */
    'pug': '🐶',
    'jade': '🐶',
    'ejs': '🌐',
    'hbs': '🌐',
    'handlebars': '🌐',
    'mustache': '🌐',
    'njk': '🌐',
};

/**
 * Get the emoji icon for a file based on its extension.
 * Returns 📄 for unknown extensions.
 *
 * @param {string} filename
 * @returns {string} emoji
 */
function getFileIcon(filename) {
    const ext = getExtension(filename);
    return ICON_MAP[ext] || '📄';
}

/* ================================================================
   PUBLIC: initFileHandler
   ================================================================ */

/**
 * Initialise the complete file upload subsystem.
 *
 * @param {Object} cfg
 *   cfg.dropZoneId        – drop zone element id
 *   cfg.fileInputId       – hidden file input id
 *   cfg.fileListId        – <ul> for file items
 *   cfg.fileCountId       – <span> showing count
 *   cfg.fileListSectionId – wrapper section (toggled)
 *   cfg.clearBtnId        – "Clear" button
 *   cfg.processBtnId      – "Process" button
 *   cfg.onProcess         – callback receiving [{name, content}]
 */
export function initFileHandler(cfg) {
    const dropZone        = document.getElementById(cfg.dropZoneId);
    const fileInput       = document.getElementById(cfg.fileInputId);
    const fileList        = document.getElementById(cfg.fileListId);
    const fileCount       = document.getElementById(cfg.fileCountId);
    const fileListSection = document.getElementById(cfg.fileListSectionId);
    const clearBtn        = document.getElementById(cfg.clearBtnId);
    const processBtn      = document.getElementById(cfg.processBtnId);

    /* ── 1. Setup drag & drop with fixed implementation ── */
    setupDragDrop(dropZone, (files) => {
        addFiles(files, fileList, fileCount, fileListSection);
    });

    /* ── 2. Click on drop zone opens file picker ──
       The Browse button is a <label for="fileInput"> so it
       already opens the picker. We handle clicks on the rest
       of the drop zone by programmatically opening the input. */
    dropZone.addEventListener('click', (e) => {
        // Don't double-trigger if user clicked the Browse button
        if (e.target.closest('.btn-file')) return;
        fileInput.click();
    });

    /* ── 3. File picker change ── */
    fileInput.addEventListener('change', () => {
        addFiles(fileInput.files, fileList, fileCount, fileListSection);
        // Reset input so same file can be selected again
        fileInput.value = '';
    });

    /* ── 4. Clear all files ── */
    clearBtn.addEventListener('click', () => {
        uploadedFiles = [];
        renderFileList(fileList, fileCount, fileListSection);
        showNotification('All files cleared.', 'info');
    });

    /* ── 5. Process files ── */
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

            showNotification(
                `${data.length} file(s) processed successfully!`,
                'success'
            );
        } catch (err) {
            showNotification(`Error: ${err.message}`, 'error');
        } finally {
            processBtn.disabled    = false;
            processBtn.textContent = '⚙️ Process Files';
        }
    });
}

/* ================================================================
   DRAG & DROP — FIXED IMPLEMENTATION
   ================================================================ */

/**
 * Set up drag-and-drop with proper child-element handling.
 *
 * THE PROBLEM:
 *   Moving the cursor from the drop zone onto a child element fires
 *   dragleave(zone) + dragenter(child). The old code removed the
 *   active highlight on dragleave, breaking the visual feedback.
 *
 * THE FIX:
 *   dragCounter increments on every dragenter, decrements on every
 *   dragleave. We only remove the active state when counter === 0
 *   (cursor truly left the entire drop zone).
 *
 * ALSO:
 *   - Document-level handlers prevent browser from opening dropped files
 *   - dropEffect = 'copy' shows the correct cursor icon
 *   - Fallback to dataTransfer.items when .files is empty
 *
 * @param {HTMLElement} zone    – the drop zone element
 * @param {Function}    onFiles – callback receiving FileList or File[]
 */
function setupDragDrop(zone, onFiles) {
    let dragCounter = 0;

    /* ── Document-level: prevent browser from opening files ── */
    document.addEventListener('dragover', (e) => {
        e.preventDefault();
    }, false);

    document.addEventListener('drop', (e) => {
        e.preventDefault();
    }, false);

    /* ── Zone: dragenter ── */
    zone.addEventListener('dragenter', (e) => {
        e.preventDefault();
        e.stopPropagation();

        dragCounter++;
        zone.classList.add('drop-zone--active');
    }, false);

    /* ── Zone: dragover ──
       MUST call preventDefault() or the drop event will never fire.
       This is the #1 cause of "drop not working". */
    zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Show "copy" cursor to indicate files will be added
        if (e.dataTransfer) {
            e.dataTransfer.dropEffect = 'copy';
        }
    }, false);

    /* ── Zone: dragleave ── */
    zone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();

        dragCounter--;

        // Only remove highlight when cursor truly left the zone
        if (dragCounter <= 0) {
            dragCounter = 0;
            zone.classList.remove('drop-zone--active');
        }
    }, false);

    /* ── Zone: drop ── */
    zone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Reset counter and visual state
        dragCounter = 0;
        zone.classList.remove('drop-zone--active');

        // Extract files from the drop event
        let files = null;

        // Try dataTransfer.files first (standard)
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            files = e.dataTransfer.files;
        }
        // Fallback: dataTransfer.items (Chromium sometimes uses this)
        else if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
            const extracted = [];
            for (let i = 0; i < e.dataTransfer.items.length; i++) {
                const item = e.dataTransfer.items[i];
                if (item.kind === 'file') {
                    const file = item.getAsFile();
                    if (file) extracted.push(file);
                }
            }
            files = extracted;
        }

        // Process the files or show an error
        if (files && (Array.isArray(files) ? files.length > 0 : files.length > 0)) {
            onFiles(files);
        } else {
            showNotification(
                'No files detected in drop. Try using the Browse button.',
                'warning'
            );
        }
    }, false);
}

/* ================================================================
   EXTENSION EXTRACTION
   ================================================================ */

/**
 * Extract the lowercase extension from a filename.
 *
 * Handles these cases:
 *  "main.py"         → "py"
 *  "app.test.js"     → "js"
 *  ".gitignore"      → "gitignore"
 *  "Dockerfile"      → "dockerfile"
 *  "README"          → ""
 *
 * @param {string} filename
 * @returns {string} lowercase extension without dot, or ""
 */
function getExtension(filename) {
    const name = filename.toLowerCase().trim();

    // Special filenames that are text files without standard extensions
    const specialNames = {
        'dockerfile':      'dockerfile',
        'makefile':        'makefile',
        'vagrantfile':     'vagrantfile',
        'procfile':        'procfile',
        'gemfile':         'gemfile',
        'rakefile':        'rakefile',
        'justfile':        'justfile',
        'brewfile':        'brewfile',
        'guardfile':       'guardfile',
        'berksfile':       'berksfile',
        'cmakelists.txt':  'cmake',
    };

    if (specialNames[name]) return specialNames[name];

    // Dotfiles: ".gitignore" → "gitignore"
    if (name.startsWith('.') && !name.includes('.', 1)) {
        return name.substring(1);
    }

    // Standard: take everything after the last dot
    const lastDot = name.lastIndexOf('.');
    if (lastDot === -1 || lastDot === name.length - 1) return '';
    return name.substring(lastDot + 1);
}

/* ================================================================
   FILE VALIDATION
   ================================================================ */

/**
 * Determine whether a file should be accepted or rejected.
 *
 * Uses a BLACKLIST approach:
 *  1. Extension in BINARY_EXTENSIONS → REJECT
 *  2. MIME starts with image/video/audio/font → REJECT
 *  3. Specific binary application/ MIME types → REJECT
 *  4. application/octet-stream: only reject if ext is binary
 *  5. Everything else → ACCEPT ✅
 *
 * This means ANY text file works, even with custom extensions.
 *
 * @param {File} file
 * @returns {boolean} true if accepted
 */
function isValidFile(file) {
    const ext  = getExtension(file.name);
    const mime = (file.type || '').toLowerCase();

    // 1. Known binary extension
    if (ext && BINARY_EXTENSIONS.has(ext)) return false;

    // 2. Binary MIME categories
    if (mime.startsWith('image/'))  return false;
    if (mime.startsWith('video/'))  return false;
    if (mime.startsWith('audio/'))  return false;
    if (mime.startsWith('font/'))   return false;

    // 3. Specific binary application/ MIMEs
    const binaryMimes = [
        'application/pdf',
        'application/zip',
        'application/x-rar',
        'application/x-7z-compressed',
        'application/gzip',
        'application/x-tar',
        'application/x-msdownload',
        'application/x-executable',
        'application/x-sharedlib',
        'application/java-archive',
        'application/vnd.android.package-archive',
        'application/x-iso9660-image',
        'application/x-apple-diskimage',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ];

    if (binaryMimes.includes(mime)) return false;

    // 4. application/octet-stream — only reject if extension is also binary
    //    Browsers assign this MIME to unknown files, which may be text
    if (mime === 'application/octet-stream') {
        return !(ext && BINARY_EXTENSIONS.has(ext));
    }

    // 5. Accept everything else
    return true;
}

/* ================================================================
   FILE LIST MANAGEMENT
   ================================================================ */

/**
 * Add new files to the upload list.
 * Skips duplicates and rejected binary files.
 * Shows notifications for added/rejected counts.
 *
 * @param {FileList|File[]} filesList
 * @param {HTMLElement}     fileListEl
 * @param {HTMLElement}     fileCountEl
 * @param {HTMLElement}     sectionEl
 */
function addFiles(filesList, fileListEl, fileCountEl, sectionEl) {
    let added    = 0;
    let rejected = 0;
    const rejectedNames = [];

    Array.from(filesList).forEach(file => {
        // Validate file type
        if (!isValidFile(file)) {
            rejected++;
            rejectedNames.push(file.name);
            return;
        }

        // Check for duplicates (same name AND same size)
        const isDuplicate = uploadedFiles.some(
            f => f.name === file.name && f.size === file.size
        );

        if (!isDuplicate) {
            uploadedFiles.push(file);
            added++;
        }
    });

    // Show rejection notification with file names
    if (rejected > 0) {
        const names = rejectedNames.length <= 3
            ? rejectedNames.join(', ')
            : `${rejectedNames.slice(0, 3).join(', ')} +${rejectedNames.length - 3} more`;
        showNotification(
            `${rejected} file(s) rejected (binary/non-text): ${names}`,
            'warning'
        );
    }

    // Show success notification
    if (added > 0) {
        showNotification(`${added} file(s) added.`, 'success');
    }

    // Re-render the file list UI
    renderFileList(fileListEl, fileCountEl, sectionEl);
}

/**
 * Re-render the file list <ul> from the current uploadedFiles array.
 * Each item shows an icon, name, extension badge, size, and remove button.
 *
 * @param {HTMLElement} listEl    – the <ul>
 * @param {HTMLElement} countEl   – the count <span>
 * @param {HTMLElement} sectionEl – the wrapper section
 */
function renderFileList(listEl, countEl, sectionEl) {
    // Update count badge
    countEl.textContent = uploadedFiles.length;

    // Hide section if no files
    if (uploadedFiles.length === 0) {
        sectionEl.style.display = 'none';
        return;
    }

    // Show section and rebuild list
    sectionEl.style.display = 'block';
    listEl.innerHTML = '';

    uploadedFiles.forEach((file, idx) => {
        const icon = getFileIcon(file.name);
        const ext  = getExtension(file.name).toUpperCase() || 'FILE';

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
                    data-index="${idx}" title="Remove this file">✕</button>
        `;

        // Individual file removal
        li.querySelector('.file-remove').addEventListener('click', () => {
            uploadedFiles.splice(idx, 1);
            renderFileList(listEl, countEl, sectionEl);
            showNotification('File removed.', 'info');
        });

        listEl.appendChild(li);
    });
}

/* ================================================================
   FILE READING
   ================================================================ */

/**
 * Read a single File as UTF-8 text.
 * Includes a binary content safety check — if more than 1% of the
 * first 8 KB contains null bytes, the file is likely binary despite
 * passing the extension check. We warn but still include it.
 *
 * @param {File} file
 * @returns {Promise<{name: string, content: string, size: number, type: string}>}
 */
function readFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            const content = reader.result;

            // Binary content detection (safety net)
            const sampleSize = Math.min(content.length, 8192);
            const sample     = content.substring(0, sampleSize);
            const nullCount  = (sample.match(/\0/g) || []).length;
            const nullPct    = sampleSize > 0 ? nullCount / sampleSize : 0;

            if (nullPct > 0.01) {
                showNotification(
                    `⚠️ "${file.name}" may contain binary data — output may be garbled.`,
                    'warning'
                );
            }

            resolve({
                name:    file.name,
                content: content,
                size:    file.size,
                type:    getExtension(file.name)
            });
        };

        reader.onerror = () => {
            reject(new Error(`Could not read ${file.name}`));
        };

        reader.readAsText(file);
    });
}

/**
 * Read every file in the array concurrently using Promise.all.
 *
 * @param {File[]} files
 * @returns {Promise<Array<{name, content, size, type}>>}
 */
function readAllFiles(files) {
    return Promise.all(files.map(readFile));
}