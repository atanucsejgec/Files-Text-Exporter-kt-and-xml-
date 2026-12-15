<p align="center">
  <img src="docs/hero.svg" alt="CodeFile Processor and PDF Exporter: MainActivity.kt, activity_main.xml, build.gradle.kts and strings.xml are dropped in and merged into one document with a filename header per file; typing import and package and pressing Remove Lines strikes out every line that contains them, 248 lines down to 196, with undo; Export PDF then builds a two-column A4 page with a header and Page 1 of 4, saved to Downloads" width="100%">
</p>

<div align="center">

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
[![jsPDF](https://img.shields.io/badge/jsPDF-2.5.1-EF4444?style=for-the-badge)](https://github.com/parallax/jsPDF)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**CodeFile Processor & PDF Exporter: drop in your `.kt`, `.xml` or any text files, merge them into one document, strip the lines you don't need, and export a print-ready PDF — all in the browser**

<a href="https://atanu.tech/Files-Text-Exporter-kt-and-xml-/"><img src="docs/website.svg" alt="Open CodeFile Processor and PDF Exporter" width="266"></a>

[🌐 Open Exporter](https://atanu.tech/Files-Text-Exporter-kt-and-xml-/) • [🐛 Report Bug](https://github.com/atanucsejgec/Files-Text-Exporter-kt-and-xml-/issues/new) • [💡 Request Feature](https://github.com/atanucsejgec/Files-Text-Exporter-kt-and-xml-/issues/new)

</div>

---

## ✨ Features

### 🧩 Many files in, one clean text out

<p align="center"><img src="docs/merge.svg" alt="Four files merged into one document, each starting with its filename and separated by a line; Smart Line Removal with the keywords import and package strikes out the matching lines, 248 lines down to 196, with undo up to 30 steps" width="100%"></p>

### ⚙️ Your PDF, laid out your way

<p align="center"><img src="docs/options.svg" alt="The PDF options in four groups: page (columns, paper, orientation, margins), header and footer (header text, date stamp, Page X of Y), look (font, colours, spacing) and export (compression, download, preview, copy, stats)" width="100%"></p>

### 🧰 In detail

| Feature | What it does |
|---|---|
| 📂 **Upload** | Drag and drop or browse; any text file works (`.kt`, `.xml`, `.java`, `.js`, `.py`, `.gradle`, `.md` …) with icons for 60+ types |
| 🛡️ **Safe input** | Binary files are refused (extension list + null-byte check); duplicates (same name and size) are skipped |
| 🧩 **Merge** | One document — filename, a blank line, the content, and a separator line between files |
| 🔍 **Smart Line Removal** | Comma-separated keywords, case-insensitive; every line containing any of them goes. Undo up to 30 steps |
| 📝 **Output editor** | Edit the merged text by hand, with live word, character and line counts |
| 📐 **Page setup** | 1, 2 or 3 columns · A3, A4, A5, Letter, Legal · portrait or landscape · four margins in cm |
| 🏷️ **Header & footer** | Header text, alignment and size · date and time stamp · underline · "Page X of Y" in three positions |
| 🎨 **Appearance** | Times New Roman, Courier New or Helvetica · background and text colours · uniform, compact or comfortable spacing |
| 📄 **Export** | Compression (none → high) · custom filename · download, preview in a new tab or copy the text · page count and file size |
| 🌙 **Dark mode** | One toggle in the header |

---

## 📲 Setup

Nothing to install — open **[the Exporter online](https://atanu.tech/Files-Text-Exporter-kt-and-xml-/)**.

To run your own copy:

```bash
git clone https://github.com/atanucsejgec/Files-Text-Exporter-kt-and-xml-.git
cd Files-Text-Exporter-kt-and-xml-
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

> 💡 The app uses ES modules, which browsers don't load from `file://` — serve the folder (any static server works) instead of double-clicking `index.html`.

---

## 🚀 How to Use

1. **Drop files** onto *Upload Files* (or click to browse) — they appear in the *Files* list
2. The merged text fills the **Output Editor**
3. *(Optional)* type keywords in **Line Filter** — e.g. `import, package` — and press **Remove Lines** (or `Enter`); **↩ Undo** brings them back
4. Set **header/footer**, **appearance** and **page setup**
5. Name the file, pick a **compression** level and press **📄 Export PDF**

---

## 🏗️ Tech Stack

<div align="center">

[![My Skills](https://skillicons.dev/icons?i=html,css,js&theme=dark)](https://skillicons.dev)

</div>

Vanilla JavaScript in ES modules, plain CSS, and [jsPDF](https://github.com/parallax/jsPDF) 2.5.1 (from cdnjs) for the PDF. Files are read with the browser's `FileReader` — nothing is uploaded anywhere.

---

## 🏛️ Architecture

```mermaid
flowchart LR
    U[Files<br/>drag & drop · browse] --> FH[fileHandler.js<br/>validate · read UTF-8]
    FH --> PR[processor.js<br/>merge with headers]
    PR --> ED[editor.js<br/>output + counts]
    FI[filter.js<br/>keyword removal · undo] --> ED
    ED --> PDF[pdfExporter.js<br/>jsPDF · columns · header/footer]
    PDF --> D[(PDF download)]
```

---

## 📁 Project Structure

```text
Files-Text-Exporter-kt-and-xml-/
├── index.html            # layout: upload, files, filter, options, editor
├── style.css             # light / dark theme
├── main.js               # wires the modules together
├── modules/
│   ├── fileHandler.js    # upload, binary check, duplicates, file icons
│   ├── processor.js      # merges files into one formatted text
│   ├── filter.js         # Smart Line Removal + undo stack
│   ├── editor.js         # output textarea + live counts
│   └── pdfExporter.js    # every PDF option, built with jsPDF
├── utils/
│   └── helpers.js        # file size, notifications, theme toggle
├── LICENSE
└── docs/                 # README pictures (animated SVG)
```

---

## ❓ FAQ

**Is it only for Kotlin and XML?**
No — any text file works. Kotlin and Android XML were the first use: putting a whole app's source into one PDF to read, print or share.

**Are my files uploaded?**
No. They're read and turned into a PDF entirely in your browser.

**Why did a file not appear?**
It was either detected as binary (images, archives, APKs…) or already in the list with the same name and size.

---

## 👨‍💻 Developer

<div align="center">

**Atanu Biswas**

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/atanucsejgec)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/atanu-biswas-58aa0b28b/)
[![Instagram](https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/atanubiswas7450/)

</div>

---

## 👥 Contributors

<div align="center">

[![Contributors](https://contrib.rocks/image?repo=atanucsejgec/Files-Text-Exporter-kt-and-xml-)](https://github.com/atanucsejgec/Files-Text-Exporter-kt-and-xml-/graphs/contributors)

</div>

---

## 📄 License

Released under the [MIT License](LICENSE).

---

## 🙏 Acknowledgements

* [jsPDF](https://github.com/parallax/jsPDF) (MIT) — PDF generation in the browser

---

<div align="center">

⭐ If this saves you some copy-pasting, please star the repository! ⭐

[🌐 Open Exporter](https://atanu.tech/Files-Text-Exporter-kt-and-xml-/) • [🐛 Report Bug](https://github.com/atanucsejgec/Files-Text-Exporter-kt-and-xml-/issues/new)

</div>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F172A,50:6366F1,100:EF4444&height=120&section=footer&animation=fadeIn" width="100%"/>
</p>
