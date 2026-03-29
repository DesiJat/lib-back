document.addEventListener('DOMContentLoaded', () => {
    const viewerContainer = document.getElementById('viewerContainer');
    const viewerTitle = document.getElementById('viewerTitle');
    const themeToggle = document.getElementById('themeToggle');

    // Get ID from URL hash instead of query param to avoid 'serve' stripping it
    const hash = window.location.hash;
    const itemId = hash ? hash.substring(1) : null;

    if (!itemId) {
        showError('No document specified in the URL.');
        return;
    }

    // Fetch data 
    fetch('assets/data/index.json')
        .then(res => res.json())
        .then(data => {
            const item = findItemInTree(data, itemId);
            if (!item) {
                showError('Document not found in the library database.');
                return;
            }

            viewerTitle.textContent = item.title;
            renderItem(item);
        })
        .catch(err => {
            console.error('Error fetching index.json', err);
            showError('Failed to load library data.');
        });

    function findItemInTree(node, targetId) {
        if (!node) return null;

        if (node.type === 'directory') {
            // Process files in this directory to handle same-name merging
            const itemsMap = {};
            const files = node.children ? node.children.filter(c => c.type === 'file') : [];

            files.forEach(fileNode => {
                const itemName = fileNode.originalName.replace(/\.[^/.]+$/, ""); // name without extension

                if (!itemsMap[itemName]) {
                    itemsMap[itemName] = {
                        id: fileNode.id,
                        title: fileNode.name,
                        url: '',
                        image: '',
                        type: ''
                    };
                }

                const item = itemsMap[itemName];

                if (fileNode.ext.match(/\.(png|jpe?g|gif|webp)$/i)) {
                    item.image = fileNode.path;
                    // If we only have an image, it uses the image id, else it might have been overwritten, 
                    // but we ensure it matches any id from the grouped files
                    if (!item.matchedId) {
                        if (String(fileNode.id) === String(targetId)) item.matchedId = true;
                    }
                } else if (fileNode.ext.match(/\.(mp4|webm)$/i)) {
                    item.url = fileNode.path;
                    item.type = 'video';
                    if (String(fileNode.id) === String(targetId)) item.matchedId = true;
                } else if (fileNode.ext.match(/\.(mp3|m4a|wav)$/i)) {
                    item.url = fileNode.path;
                    item.type = 'audio';
                    if (String(fileNode.id) === String(targetId)) item.matchedId = true;
                } else if (fileNode.ext.match(/\.(pdf)$/i)) {
                    item.url = fileNode.path;
                    item.type = 'pdf';
                    if (String(fileNode.id) === String(targetId)) item.matchedId = true;
                } else if (fileNode.ext.match(/\.(html)$/i)) {
                    item.url = fileNode.path;
                    item.type = 'html';
                    if (String(fileNode.id) === String(targetId)) item.matchedId = true;
                } else if (fileNode.ext.match(/\.(txt)$/i)) {
                    item.url = fileNode.path;
                    item.type = 'txt';
                    if (String(fileNode.id) === String(targetId)) item.matchedId = true;
                } else if (fileNode.ext.match(/\.(md)$/i)) {
                    item.url = fileNode.path;
                    item.type = 'md';
                    if (String(fileNode.id) === String(targetId)) item.matchedId = true;
                }
            });

            // Check if we found it in this level
            for (const key in itemsMap) {
                const item = itemsMap[key];
                const matchesId = item.matchedId || String(item.id) === String(targetId) || (item.url && item.url.includes(targetId));

                if ((item.url || item.image) && matchesId) {
                    // If no main content URL but has image, it means it's an image viewer request
                    if (!item.url && item.image) {
                        item.url = item.image;
                        item.type = 'image';
                    }
                    return item;
                }
            }

            // Not found, recurse into directories
            const dirs = node.children ? node.children.filter(c => c.type === 'directory') : [];
            for (const dir of dirs) {
                const found = findItemInTree(dir, targetId);
                if (found) return found;
            }
        }

        return null; // Not found recursively
    }

    function renderItem(item) {
        viewerContainer.innerHTML = ''; // clear

        const type = item.type;
        const src = item.url;

        switch (type) {
            case 'html':
                renderIframe(src);
                break;
            case 'pdf':
                renderPdf(src, item.title);
                break;
            case 'txt':
                renderText(src);
                break;
            case 'md':
                renderMarkdown(src);
                break;
            case 'audio':
                renderAudio(src, item);
                break;
            case 'video':
                renderVideo(src, item.title);
                break;
            case 'image':
                renderImage(src, item.title);
                break;
            default:
                showError('Unsupported format type: ' + type);
        }
    }

    function renderIframe(src) {
        viewerContainer.innerHTML = `<iframe src="${src}" class="w-full min-h-[80vh] bg-surface-container-lowest rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.04)] border-none"></iframe>`;
        viewerContainer.classList.remove('justify-center');
    }

    const readerToolbar = document.getElementById('readerToolbar');
    const readerPrev = document.getElementById('readerPrev');
    const readerNext = document.getElementById('readerNext');
    const readerPageInp = document.getElementById('readerPageInp');
    const readerTotalPages = document.getElementById('readerTotalPages');
    const readerSearch = document.getElementById('readerSearch');
    const readerSearchBtn = document.getElementById('readerSearchBtn');
    const translateElement = document.getElementById('google_translate_element');

    let currentFlipBook = null;
    let isRenderingPage = {};

    // Helper: Initialize 3D Flipbook locally
    function initFlipbook(container, options = {}) {
        if (currentFlipBook) {
            try { currentFlipBook.destroy(); } catch (e) { }
        }

        const defaultOptions = {
            width: 800,
            height: 1000,
            size: 'stretch',
            minWidth: 300,
            maxWidth: 1000,
            minHeight: 400,
            maxHeight: 1400,
            showCover: true,
            maxShadowOpacity: 0.2,
            usePortrait: true,
            mobileScrollSupport: false,
            startPage: 0
        };

        currentFlipBook = new St.PageFlip(container, { ...defaultOptions, ...options });
        return currentFlipBook;
    }

    // Helper: Paginate HTML content into discrete divs
    function paginateContent(html, targetContainer) {
        // Use actual container width or default to a reasonable mobile width
        const availableWidth = viewerContainer.clientWidth || 360;
        // Padding for the measurer (matching p-8 / p-14 in the real page)
        const contentWidth = availableWidth > 640 ? 500 : availableWidth - 60;

        // Create a temporary measurer
        const measurer = document.createElement('div');
        measurer.className = 'prose prose-lg dark:prose-invert font-headline opacity-0 absolute pointer-events-none';
        measurer.style.width = contentWidth + 'px';
        measurer.style.padding = availableWidth > 640 ? '3.5rem' : '2rem';
        document.body.appendChild(measurer);
        measurer.innerHTML = html;

        const pages = [];
        let currentPageHtml = "";
        const maxPageHeight = window.innerHeight * 0.8; // Responsive height limit
        // const maxPageHeight = window.innerHeight * 0.7; // Responsive height limit

        const nodes = Array.from(measurer.childNodes);
        measurer.innerHTML = "";

        nodes.forEach(node => {
            const temp = node.cloneNode(true);
            measurer.appendChild(temp);

            if (measurer.offsetHeight > maxPageHeight && measurer.childNodes.length > 1) {
                pages.push(currentPageHtml);
                measurer.innerHTML = "";
                measurer.appendChild(temp);
                currentPageHtml = temp.outerHTML || temp.textContent;
            } else {
                currentPageHtml += (temp.outerHTML || temp.textContent);
            }
        });

        if (currentPageHtml) pages.push(currentPageHtml);
        document.body.removeChild(measurer);

        // Build the actual page divs
        const pageDivs = pages.map((content, i) => {
            const div = document.createElement('div');
            div.className = 'my-page bg-surface-container-lowest overflow-hidden shadow-inner flex flex-col p-6 sm:p-10 md:p-14';
            div.innerHTML = `
                <div class="prose prose-sm sm:prose-lg dark:prose-invert font-headline flex-1 overflow-hidden pointer-events-none reader-content">
                    ${content}
                </div>
                <div class="mt-4 pt-4 border-t border-outline-variant/30 flex justify-between items-center text-[0.6rem] sm:text-[0.7rem] text-on-surface-variant/40 font-label uppercase tracking-widest">
                    <span>Digital Sanctuary</span>
                    <span>${i + 1} / ${pages.length}</span>
                </div>
            `;
            return div;
        });

        pageDivs.forEach(div => targetContainer.appendChild(div));
        return pages.length;
    }

    async function renderPdf(src, title) {
        if (readerToolbar) readerToolbar.classList.remove('hidden');
        if (translateElement) translateElement.classList.add('hidden'); // PDF translate is limited

        viewerContainer.innerHTML = `
            <div id="readerLoader" class="text-center py-20 w-full flex flex-col items-center">
                <span class="material-symbols-outlined text-primary text-5xl animate-spin mb-4">settings</span>
                <p class="text-on-surface-variant font-medium text-lg">Assembling chapters...</p>
            </div>
            <div id="flipbookWrapper" class="w-full flex-1 flex justify-center items-center opacity-0 transition-opacity duration-1000 h-[calc(100vh-110px)] relative md:py-4">
                <div id="flipbookContainer" class="max-w-full"></div>
            </div>
        `;

        try {
            const loadingTask = pdfjsLib.getDocument(src);
            const pdf = await loadingTask.promise;
            const numPages = pdf.numPages;
            if (readerTotalPages) readerTotalPages.textContent = numPages;

            const fbContainer = document.getElementById('flipbookContainer');
            for (let i = 1; i <= numPages; i++) {
                const pageDiv = document.createElement('div');
                pageDiv.className = 'my-page bg-surface-container-lowest overflow-hidden flex items-center justify-center relative';
                pageDiv.dataset.page = i;
                pageDiv.innerHTML = `<canvas class="absolute top-0 left-0 w-full h-full object-contain z-10 opacity-0 transition-opacity duration-500"></canvas>`;
                fbContainer.appendChild(pageDiv);
            }

            const firstPage = await pdf.getPage(1);
            const vp = firstPage.getViewport({ scale: 1.0 });

            document.getElementById('readerLoader').style.display = 'none';
            document.getElementById('flipbookWrapper').classList.remove('opacity-0');

            const fb = initFlipbook(fbContainer, { width: vp.width, height: vp.height });
            fb.loadFromHTML(document.querySelectorAll('.my-page'));

            const loadPage = async (pageNum) => {
                if (pageNum < 1 || pageNum > numPages || isRenderingPage[pageNum]) return;
                const pageDiv = fbContainer.querySelector('.my-page[data-page="' + pageNum + '"]');
                if (!pageDiv) return;
                const canvas = pageDiv.querySelector('canvas');
                if (canvas.classList.contains('rendered')) return;

                isRenderingPage[pageNum] = true;
                try {
                    const page = await pdf.getPage(pageNum);
                    const scale = window.devicePixelRatio > 1 ? 2.0 : 1.5;
                    const vp = page.getViewport({ scale });
                    canvas.width = vp.width; canvas.height = vp.height;
                    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
                    canvas.classList.add('rendered');
                    canvas.classList.remove('opacity-0');
                } finally { isRenderingPage[pageNum] = false; }
            };

            [1, 2, 3].forEach(loadPage);
            fb.on('flip', (e) => {
                const p = e.data + 1;
                if (readerPageInp) readerPageInp.value = p;
                [p - 1, p, p + 1, p + 2].forEach(loadPage);
            });

            readerPrev.onclick = () => fb.flipPrev();
            readerNext.onclick = () => fb.flipNext();
            readerPageInp.onchange = (e) => fb.turnToPage(parseInt(e.target.value) - 1);

            readerSearchBtn.onclick = async () => {
                const query = readerSearch.value.toLowerCase().trim();
                if (!query) return;
                readerSearchBtn.innerHTML = '<span class="material-symbols-outlined text-[1rem] animate-spin">sync</span>';
                let found = -1;
                for (let i = 1; i <= numPages; i++) {
                    const p = await pdf.getPage(i);
                    const tc = await p.getTextContent();
                    if (tc.items.map(s => s.str).join(' ').toLowerCase().includes(query)) { found = i; break; }
                }
                readerSearchBtn.innerHTML = '<span class="material-symbols-outlined text-[1rem]">search</span>';
                if (found !== -1) fb.turnToPage(found - 1);
            };

        } catch (err) { showError('Failed to assemble PDF book.'); }
    }

    function renderText(src) {
        fetch(src).then(res => res.text()).then(text => {
            // Split by double newlines to create paragraph blocks for the flipbook engine
            const blocks = text.split(/\n\s*\n/).filter(b => b.trim());
            const html = blocks.map(b => `<p class="whitespace-pre-wrap font-body text-lg leading-relaxed text-on-surface-variant mb-6">${escapeHtml(b)}</p>`).join('');
            setupTextFlipbook(html);
        }).catch(() => showError('Failed to load text.'));
    }

    function renderMarkdown(src) {
        fetch(src).then(res => res.text()).then(text => {
            const html = marked.parse(text);
            setupTextFlipbook(html);
        }).catch(() => showError('Failed to load markdown.'));
    }

    function setupTextFlipbook(html) {
        if (readerToolbar) readerToolbar.classList.remove('hidden');
        if (translateElement) translateElement.classList.remove('hidden');

        viewerContainer.innerHTML = `
            <div id="flipbookWrapper" class="w-full flex-1 flex justify-center items-center h-[calc(100vh-110px)] relative md:py-4">
                <div id="flipbookContainer"></div>
            </div>
        `;

        const fbContainer = document.getElementById('flipbookContainer');
        const numPages = paginateContent(html, fbContainer);
        if (readerTotalPages) readerTotalPages.textContent = numPages;
        if (readerPageInp) readerPageInp.value = 1;

        const fb = initFlipbook(fbContainer, { width: 600, height: 800 });
        fb.loadFromHTML(document.querySelectorAll('.my-page'));

        fb.on('flip', (e) => {
            if (readerPageInp) readerPageInp.value = e.data + 1;
        });

        readerPrev.onclick = () => fb.flipPrev();
        readerNext.onclick = () => fb.flipNext();
        readerPageInp.onchange = (e) => fb.turnToPage(parseInt(e.target.value) - 1);

        readerSearchBtn.onclick = () => {
            const query = readerSearch.value.toLowerCase().trim();
            if (!query) return;
            const pages = fbContainer.querySelectorAll('.my-page');
            let found = -1;
            pages.forEach((p, index) => {
                if (found === -1 && p.textContent.toLowerCase().includes(query)) found = index;
            });
            if (found !== -1) fb.turnToPage(found);
            else alert('Not found');
        };
    }

    function renderAudio(src, item) {
        if (readerToolbar) readerToolbar.classList.add('hidden');
        if (translateElement) translateElement.classList.add('hidden');
        viewerContainer.innerHTML = `
            <div class="max-w-md mx-auto w-full bg-surface-container-lowest rounded-xl p-8 text-center shadow-[0_12px_40px_rgba(0,0,0,0.08)]">
                <div class="w-32 h-32 mx-auto rounded-full bg-surface-container-high mb-6 overflow-hidden shadow-inner flex items-center justify-center relative">
                    <img src="${item.image}" alt="cover" class="w-full h-full object-cover" onerror="this.style.display='none'" />
                    <span class="material-symbols-outlined text-6xl text-primary opacity-20 absolute">audiotrack</span>
                </div>
                <h2 class="text-2xl font-headline font-bold text-primary mb-6">${item.title}</h2>
                <audio controls class="w-full outline-none">
                    <source src="${src}" type="audio/mpeg">
                </audio>
            </div>
        `;
    }

    function renderVideo(src, title) {
        if (readerToolbar) readerToolbar.classList.add('hidden');
        if (translateElement) translateElement.classList.add('hidden');
        viewerContainer.innerHTML = `
            <div class="w-full bg-black rounded-xl overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.15)] max-w-4xl mx-auto">
                <video controls class="w-full aspect-video outline-none">
                    <source src="${src}" type="video/mp4">
                </video>
            </div>
            <div class="mt-6 text-center">
                <h2 class="text-3xl font-headline font-bold text-primary">${title}</h2>
            </div>
        `;
    }

    function renderImage(src, title) {
        if (readerToolbar) readerToolbar.classList.add('hidden');
        if (translateElement) translateElement.classList.add('hidden');
        viewerContainer.innerHTML = `
            <div class="w-full rounded-xl overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.15)] bg-surface-container-lowest max-w-4xl mx-auto p-4 flex flex-col items-center">
                <img src="${src}" alt="${title}" class="max-w-full h-auto object-contain rounded-lg max-h-[70vh]" />
                <h2 class="mt-6 text-2xl font-headline font-bold text-primary">${title}</h2>
            </div>
        `;
    }

    function showError(msg) {
        viewerContainer.innerHTML = `
            <div class="text-center p-8 bg-error-container text-on-error-container rounded-xl max-w-md mx-auto shadow-sm border border-error/20 inline-block">
                <span class="material-symbols-outlined text-4xl mb-2 text-error">error</span>
                <p class="font-medium">${msg}</p>
                <a href="index.html" class="inline-block mt-4 px-6 py-2 bg-error text-on-error rounded-full font-medium hover:bg-error/90 transition-colors">Return to Library</a>
            </div>
        `;
    }

    function escapeHtml(unsafe) {
        return unsafe.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    // Theme toggle
    const themes = ['light', 'dark', 'e-paper'];
    const themeIcons = { 'light': 'light_mode', 'dark': 'dark_mode', 'e-paper': 'auto_stories' };


    function applyTheme(theme) {
        document.documentElement.className = theme;
        if (themeToggle) themeToggle.innerHTML = `<span class="material-symbols-outlined">${themeIcons[theme]}</span>`;
        localStorage.setItem('siteTheme', theme);
    }

    if (themeToggle) {
        // Init icon
        const currentTheme = localStorage.getItem('siteTheme') || 'light';
        themeToggle.innerHTML = `<span class="material-symbols-outlined">${themeIcons[currentTheme]}</span>`;

        themeToggle.addEventListener('click', () => {
            const activeTheme = document.documentElement.className || 'light';
            let nextIndex = (themes.indexOf(activeTheme) + 1) % themes.length;
            applyTheme(themes[nextIndex]);
        });
    }
});
