# LifeLibrary — The Digital Sanctuary

> A premium, offline-first digital library with a 3D flipbook reader, multilingual support, and multi-format content playback.

---

## 📚 Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Getting Started](#3-getting-started)
4. [Data Schema — index.json](#4-data-schema--indexjson)
5. [File & Asset Structure](#5-file--asset-structure)
6. [Feature Deep Dive](#6-feature-deep-dive)
   - [Library Browser (index.html + app.js)](#61-library-browser)
   - [Universal Reader (viewer.html + viewer.js)](#62-universal-reader)
   - [3D Flipbook Engine](#63-3d-flipbook-engine)
   - [Content Pagination Algorithm](#64-content-pagination-algorithm)
   - [Theme System](#65-theme-system)
   - [Multilingual Translation](#66-multilingual-translation)
   - [Search System](#67-search-system)
7. [Supported Content Formats](#7-supported-content-formats)
8. [Offline Infrastructure](#8-offline-infrastructure)
9. [Utility Scripts](#9-utility-scripts)
10. [Design System](#10-design-system)
11. [API Reference](#11-api-reference)
12. [Flutter Reference (GyaanSetu)](#12-flutter-reference-gyaansetu)

---

## 1. Project Overview

LifeLibrary is a **fully offline-capable**, browser-based digital library app. It serves curated content — books (PDFs), notes (Markdown), texts, audiobooks, videos, and images — through an elegant, distraction-free reading interface inspired by the design philosophy of **"The Digital Sanctuary"**.

### Core Principles
- **Offline-First**: All JS libraries (PDF.js, Marked.js, StPageFlip, TailwindCSS), fonts, and icons are bundled locally. No CDN dependencies at runtime.
- **Zero-Server**: Runs directly from a static file server (`serve -l 3001`).
- **Multi-Format**: One unified viewer handles 7+ content types.
- **3D Flipbook**: Every readable document (PDF, MD, TXT) is rendered as a realistic 3D book with page-turn animations.

---

## 2. Architecture

```
LifeLibrary/
├── index.html              ← Main library browser
├── viewer.html             ← Universal document reader  
├── DESIGN.md               ← Design system specification
├── flutter.md              ← Flutter app specification (GyaanSetu)
├── assets/
│   ├── css/
│   │   ├── fonts.css       ← 100+ locally-hosted font slices (Inter, Newsreader)
│   │   └── icons.css       ← Localized Material Symbols icon font
│   ├── js/
│   │   ├── app.js          ← Library browser logic
│   │   ├── viewer.js       ← Universal reader / flipbook engine
│   │   └── libs/           ← All offline JS dependencies
│   │       ├── tailwindcss.js
│   │       ├── marked.min.js
│   │       ├── pdf.min.js
│   │       ├── pdf.worker.min.js
│   │       └── page-flip.browser.js
│   ├── data/
│   │   ├── index.json      ← Master content index (auto-generated)
│   │   ├── audiobook/      ← Audio + cover images
│   │   ├── documentary/    ← Video content
│   │   ├── monu/           ← Sanskrit texts, .md files
│   │   ├── poetry/         ← Poetry collections
│   │   └── [14 categories total]
│   ├── fonts/              ← Font files (.woff2)
│   ├── generateTree.js     ← Node.js script to rebuild index.json
│   └── cleanIndex.js       ← Cleanup script for index.json + .DS_Store
```

### Data Flow

```
index.json (static file)
     │
     ▼
app.js  ──── parses JSON tree ──── renders browse grid ──── navigateTo()
                                                                  │
           user clicks card                                       │
                 │                                                │
                 ▼                                                │
     viewer.html#<item-id>                                        │
                 │                                                ▼
           viewer.js ── findItemInTree() ── renderItem() ─── type router
                                                   │
                  ┌────────────────────────────────┼──────────────────────┐
                  │                                │                      │
               renderPdf()              setupTextFlipbook()         renderAudio()
               (PDF.js + PageFlip)      (marked.js + PageFlip)      renderVideo()
                                                                    renderImage()
```

---

## 3. Getting Started

### Prerequisites
- Node.js (v16+ recommended) — for running utility scripts
- `serve` package — for local file serving

### Installation & Run

```bash
# Install serve globally
npm install -g serve

# Start the local file server
serve -l 3001
```

Open your browser at: **http://localhost:3001**

### Rebuild the Index (after adding new content)

```bash
# In the assets/ directory:
cd assets

# Clean stale index and .DS_Store files
node cleanIndex.js

# Regenerate index.json from the data/ directory
node generateTree.js
```

---

## 4. Data Schema — index.json

The entire library is described by a single, auto-generated `assets/data/index.json` file.

### Root Node (Directory)
```json
{
  "name": "Data",
  "originalName": "data",
  "path": "assets/data",
  "type": "directory",
  "createdAt": "ISO 8601 timestamp",
  "updatedAt": "ISO 8601 timestamp",
  "children": [ ...nodes ]
}
```

### File Node
```json
{
  "name": "Patanjali Yogsutr",
  "originalName": "patanjaliYogsutr.md",
  "path": "assets/data/monu/mds/patanjaliYogsutr.md",
  "type": "file",
  "createdAt": "2025-12-07T16:09:12.993Z",
  "updatedAt": "2025-12-07T16:47:56.361Z",
  "id": "9644c23a17faa9e0333c27c08644d880",
  "ext": ".md",
  "size": 289480,
  "category": "text"
}
```

### Key Fields

| Field | Type | Description |
|---|---|---|
| `name` | string | Human-readable title (title-cased, hyphens/underscores replaced with spaces) |
| `originalName` | string | The actual filename on disk |
| `path` | string | Relative path from the project root. Used to `fetch()` the file. |
| `type` | `"directory"` \| `"file"` | Node type |
| `id` | string | MD5 hash of the full file path. Used for deep-linking via URL hash |
| `ext` | string | Lowercase file extension (e.g., `.pdf`, `.mp3`) |
| `category` | string | `document`, `audio`, `video`, `text`, `image`, `other` |
| `children` | array | Only on directory nodes. Contains child file/directory nodes |

### Item Merging Logic (Same-Name Rule)
Files sharing the same base name in the same directory are merged into one "Library Item":

```
assets/data/audiobook/audio/culinary-alchemy.mp3   → url = mp3 path
assets/data/audiobook/img/culinary-alchemy.png    → image = cover art
```

Both `app.js` and `viewer.js` implement this merging — they scan all `file` nodes in a directory, group by `originalName` (minus extension), and produce a single combined item with both `url` and `image` properties.

---

## 5. File & Asset Structure

### Content Categories (Top-Level Directories in `assets/data/`)

| Directory | Content Type |
|---|---|
| `audiobook/` | MP3 audio files + PNG cover art |
| `documentary/` | MP4 video files |
| `historical-romance/` | PDF books |
| `monu/` | Markdown & TXT Sanskrit/philosophy texts |
| `mystery-thriller/` | PDF books |
| `philosophy-existence/` | PDF books |
| `poetry/` | Markdown poems |
| `political-thriller/` | PDF books |
| `psychology/` | PDF books |
| `science-content/` | PDF/HTML documents |
| `science-fiction/` | PDF books |
| `self-help/` | PDF books |
| `travel-log/` | PDF/Image content |
| `urban-fiction/` | Markdown stories |

### Offline Libraries (`assets/js/libs/`)

| File | Library | Purpose |
|---|---|---|
| `tailwindcss.js` | TailwindCSS v3 | Utility-first CSS framework |
| `marked.min.js` | Marked.js | Markdown → HTML parser |
| `pdf.min.js` | PDF.js | PDF parsing & rendering |
| `pdf.worker.min.js` | PDF.js Worker | Background PDF processing |
| `page-flip.browser.js` | StPageFlip | 3D page-flip animation engine |

---

## 6. Feature Deep Dive

### 6.1 Library Browser

**Files:** `index.html`, `assets/js/app.js`

The browser is a single-page application that renders the `index.json` tree into an interactive card grid.

#### State Management

- `rootData`: The full JSON tree loaded once on startup.
- `pathStack`: An array of directory node objects representing the current navigation path. Used for breadcrumbs and sidebar highlighting.
- `topLevelCategories`: Top-level directories used to populate the sidebar.
- `sessionStorage.activeLibraryPath`: Persists the current directory path across page reloads.

#### Navigation Flow

1. `fetch('assets/data/index.json')` → loads full tree
2. `navigateTo(rootData)` → sets initial view
3. `renderBreadcrumbs()` → renders clickable breadcrumb path
4. `highlightSidebar()` → highlights active top-level collection
5. `renderCurrentNode()` → calls `getItemsFromNode()` then `renderLibrary()`

#### `getItemsFromNode(node)`

Converts a directory node's children into display items:
- Directories → Folder cards
- Files → merged with same-name images. Sets `type`, `url`, `image` fields.

#### Card Rendering

Cards are `<div>` (directories) or `<a>` (files) elements. Clicking a file card navigates to `viewer.html#<item-id>`.

#### Search

Real-time title search. Filters `items` array on every `input` event. Clears on directory navigation.

---

### 6.2 Universal Reader

**Files:** `viewer.html`, `assets/js/viewer.js`

A context-aware viewer that routes to the correct renderer based on file type.

#### URL Scheme
```
viewer.html#<item-id>
```
The `item-id` is the MD5 hash of the file path, stored in `index.json` as the `id` field. The viewer reads `window.location.hash` to extract it.

#### Routing (`renderItem`)

```javascript
switch (type) {
  case 'pdf'   → renderPdf(src, title)
  case 'txt'   → renderText(src)
  case 'md'    → renderMarkdown(src)
  case 'audio' → renderAudio(src, item)
  case 'video' → renderVideo(src, title)
  case 'image' → renderImage(src, title)
  case 'html'  → renderIframe(src)
}
```

#### `findItemInTree(node, targetId)`

Recursively searches the JSON tree for the item matching `targetId`. Implements the same same-name merging as `app.js`.

---

### 6.3 3D Flipbook Engine

**Library:** StPageFlip (`page-flip.browser.js`)

Both PDF and text-based files use the same flipbook engine.

#### Initialization (`initFlipbook`)

```javascript
function initFlipbook(container, options = {}) {
    // Destroys any existing instance first (prevents leaks)
    if (currentFlipBook) { currentFlipBook.destroy(); }
    
    const defaultOptions = {
        width: 800, height: 1000,
        size: 'stretch',               // → scales to container
        minWidth: 300,  maxWidth: 1000,
        minHeight: 400, maxHeight: 1400,
        showCover: true,
        maxShadowOpacity: 0.2,
        usePortrait: true,             // → auto single-page on mobile
        mobileScrollSupport: false,
        startPage: 0
    };
    currentFlipBook = new St.PageFlip(container, { ...defaultOptions, ...options });
}
```

#### PDF Flipbook

- Pre-creates empty `.my-page` `<div>` elements for all pages.
- Each div contains a `<canvas>` element (initially invisible).
- **Lazy rendering**: Only renders pages near the current view. Pages 1, 2, 3 load on init. On `flip` event, renders `[current-1, current, current+1, current+2]`.
- Uses retina-aware scaling: `scale = devicePixelRatio > 1 ? 2.0 : 1.5`.

#### Text/Markdown Flipbook

- Content is first paginated by `paginateContent()`.
- Pre-populated `.my-page` divs are loaded into the flipbook all at once via `fb.loadFromHTML(querySelectorAll('.my-page'))`.

---

### 6.4 Content Pagination Algorithm

**Function:** `paginateContent(html, targetContainer)` in `viewer.js`

This is the key algorithm for Markdown and Text rendering. It converts a long HTML string into discrete page-sized chunks.

#### Algorithm

1. **Detect viewport**: Reads `viewerContainer.clientWidth` to know available space.
2. **Create a hidden measurer `<div>`**: Sized to match real page content width.
3. **Iterate DOM nodes** from the parsed HTML:
   - Clone each child node into the measurer.
   - If `measurer.offsetHeight > maxPageHeight` (80% of viewport height), the current block overflows → **seal the current page**, start a new page with the overflowing block.
4. **Build final page `<div>`s**: Each gets class `my-page` and contains:
   - The paginated HTML content
   - A footer with "Digital Sanctuary" branding and page number `(i+1 / total)`
5. Returns the total page count.

#### Key Parameters

| Parameter | Value | Notes |
|---|---|---|
| `contentWidth` | `500px` (desktop) / `availableWidth - 60` (mobile) | Content column width |
| `maxPageHeight` | `window.innerHeight * 0.8` | Max content height per page |
| Padding | `3.5rem` (desktop) / `2rem` (mobile) | Applied to measurer |

---

### 6.5 Theme System

Three themes cycle on button click (persisted in `localStorage`):

| Theme Key | Appearance | Icon |
|---|---|---|
| `light` | White/grey surfaces, dark navy text | `light_mode` |
| `dark` | Deep navy (#091426) background, white text | `dark_mode` |
| `e-paper` | Warm beige (#F4ECD8) background, sepia text | `auto_stories` |

Applied via `document.documentElement.className = theme`. TailwindCSS `darkMode: "class"` handles `dark:` variants. Custom CSS overrides handle the `e-paper` look.

---

### 6.6 Multilingual Translation

**Widget**: Google Translate JavaScript API (internet required)

Supported languages: **Hindi (`hi`)**, **English (`en`)**, **Punjabi (`pa`)**

```javascript
new google.translate.TranslateElement({
    pageLanguage: 'en',
    includedLanguages: 'hi,en,pa',
    layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
    autoDisplay: false
}, 'google_translate_element');
```

**Visibility Rules:**
- **PDF** → Translate widget **hidden** (canvas-based rendering is not DOM text, so translation is ineffective)
- **Markdown / TXT** → Translate widget **visible** (DOM content is real text)
- **Audio / Video / Image** → Translate widget **hidden**

**Mobile Optimization**: On screens `< 640px`, the "Select Language" text is hidden via CSS and replaced by a globe icon (`\e894` Material Symbol) to preserve header space.

---

### 6.7 Search System

Two search mechanisms exist in the app:

#### Global Title Search (Library Browser)

- Input: `#searchInput` in `index.html`
- Filters `items` array by `item.title.toLowerCase().includes(query)`
- Event: `input` (real-time)
- Scope: Current directory only

#### In-Document Search (Reader)

| Format | Mechanism |
|---|---|
| **PDF** | Iterates all pages via `pdf.getPage(i).getTextContent()`. Extracts text via `tc.items.map(s => s.str).join(' ')`. Jumps to first matching page. |
| **MD / TXT** | Iterates all `.my-page` DOM elements via `p.textContent.toLowerCase().includes(query)`. Jumps to first match. |

---

## 7. Supported Content Formats

| Extension | Category | Viewer | Features |
|---|---|---|---|
| `.pdf` | Document | PDF.js + StPageFlip | 3D flipbook, lazy page rendering, text search, retina rendering |
| `.md` | Text | Marked.js + StPageFlip | Markdown → HTML, 3D flipbook, pagination, search, translation |
| `.txt` | Text | Native + StPageFlip | Paragraph-split pagination, 3D flipbook, search, translation |
| `.mp3` | Audio | HTML5 `<audio>` | Cover art, native controls |
| `.m4a` | Audio | HTML5 `<audio>` | Cover art, native controls |
| `.wav` | Audio | HTML5 `<audio>` | Cover art, native controls |
| `.mp4` | Video | HTML5 `<video>` | Edge-to-edge player, native controls |
| `.webm` | Video | HTML5 `<video>` | Edge-to-edge player, native controls |
| `.png` | Image | Native `<img>` | Full-resolution display |
| `.jpg`/`.jpeg` | Image | Native `<img>` | Full-resolution display |
| `.gif` | Image | Native `<img>` | Full-resolution display |
| `.webp` | Image | Native `<img>` | Full-resolution display |
| `.html` | Web | `<iframe>` | Full embedded page render |

---

## 8. Offline Infrastructure

All external dependencies have been downloaded and served locally. The app runs without any internet connection for all core features.

| Dependency | Local Path | Original Source |
|---|---|---|
| TailwindCSS v3 | `assets/js/libs/tailwindcss.js` | cdn.tailwindcss.com |
| Marked.js | `assets/js/libs/marked.min.js` | cdn.jsdelivr.net/marked |
| PDF.js | `assets/js/libs/pdf.min.js` | cdnjs.cloudflare.com/pdfjs |
| PDF.js Worker | `assets/js/libs/pdf.worker.min.js` | cdnjs.cloudflare.com/pdfjs |
| StPageFlip | `assets/js/libs/page-flip.browser.js` | unpkg.com/page-flip |
| Inter Font | `assets/fonts/Inter-*.woff2` | Google Fonts |
| Newsreader Font | `assets/fonts/Newsreader-*.woff2` | Google Fonts |
| Material Symbols | `assets/css/icons.css` | fonts.googleapis.com |

> **Exception**: Google Translate requires an active internet connection. Without it, the "Select Language" widget will not initialize, but all other features remain fully functional.

---

## 9. Utility Scripts

### `assets/generateTree.js`

Recursively scans the `assets/data/` directory and generates `assets/data/index.json`.

**Key Logic:**
- Skips `.js`, `.html`, `.css` files
- Generates an MD5 `id` from the full file path
- Beautifies names: `patricio-yoga-sutr` → `Patricio Yoga Sutr`
- Sets category based on extension: `.pdf` → `document`, `.mp3` → `audio`, etc.
- Writes the full tree to `assets/data/index.json`

**Run:** `node generateTree.js` from `assets/` directory.

### `assets/cleanIndex.js`

Removes `index.json` and all `.DS_Store` files from the data directory before a regeneration.

**Run:** `node cleanIndex.js` from `assets/` directory.

---

## 10. Design System

Full specification in `DESIGN.md`. Key principles:

### Color Token Reference

| Token | Light Value | Purpose |
|---|---|---|
| `primary` | `#091426` | Deep navy. Headings, key UI elements |
| `primary-container` | `#1e293b` | Dark mode backgrounds |
| `surface` | `#f9f9f9` | Page background |
| `surface-container-lowest` | `#ffffff` | Card face |
| `surface-container-low` | `#f3f3f3` | Card background |
| `surface-container` | `#eeeeee` | Subtle grouping |
| `on-surface` | `#1a1c1c` | Body text |
| `on-surface-variant` | `#45474c` | Secondary/muted text |
| `secondary-container` | `#d3e2ed` | Accent/chip backgrounds |
| `outline-variant` | `#c5c6cd` | Ghost borders |

### Typography

| Role | Font | Usage |
|---|---|---|
| Headlines | Newsreader (serif) | Content titles, book text |
| Body/UI | Inter (sans-serif) | Labels, navigation, buttons |

### The "No-Line" Rule
No 1px dividers. Separation is achieved through background color tonal shifts (`surface` → `surface-container-low` → `surface-container-lowest`).

---

## 11. API Reference

### Base API Endpoint

```
BASE_URL = http://localhost:3001
```

### Endpoints

| Method | URL | Description |
|---|---|---|
| `GET` | `/assets/data/index.json` | Fetch the full library tree |
| `GET` | `/{file.path}` | Fetch any content file (PDF, MD, TXT, MP3, etc.) using the `path` field from `index.json` |

### Example: Fetch Document List

```
GET http://localhost:3001/assets/data/index.json
```

Returns the full nested JSON tree. Parse recursively to find items.

### Example: Open a Specific Document

1. Find item in `index.json` by `id`.
2. Navigate to `viewer.html#{id}` (web).
3. The viewer fetches the file at `BASE_URL/{item.path}`.

### Deep Link Format

```
http://localhost:3001/viewer.html#{item.id}
```

Example:
```
http://localhost:3001/viewer.html#9644c23a17faa9e0333c27c08644d880
```
→ Opens `assets/data/monu/mds/patanjaliYogsutr.md` in the 3D flipbook reader.

---

## 12. Flutter Reference (GyaanSetu)

See `flutter.md` for the comprehensive Flutter app specification.

**Project name:** `GyaanSetu`

**API Endpoints used:**
```
Base URL: http://localhost:3001
Index:    http://localhost:3001/assets/data/index.json
Content:  http://localhost:3001/{item.path}
```

**Platforms:** Android, iOS, macOS, Linux, Windows


```bash
npm install -g serve
serve -l 3001

npx serve --help

lsof -i :3001 -t | xargs kill -9 && serve -l 3001 --cors 2>&1 &
```