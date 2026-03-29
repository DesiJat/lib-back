document.addEventListener('DOMContentLoaded', () => {
    const libraryGrid = document.getElementById('libraryGrid');
    const categoryList = document.getElementById('categoryList');
    const searchInput = document.getElementById('searchInput');
    const themeToggle = document.getElementById('themeToggle');
    const breadcrumbs = document.getElementById('breadcrumbs');
    
    let rootData = null;
    let pathStack = []; // array of node objects
    let topLevelCategories = [];

    // Helper to find a node by path and return the stack of nodes leading to it
    function findPathStack(node, targetPath, currentStack = []) {
        const newStack = [...currentStack, node];
        if (node.path === targetPath) return newStack;
        if (node.children) {
            for (const child of node.children) {
                if (child.type === 'directory') {
                    const res = findPathStack(child, targetPath, newStack);
                    if (res) return res;
                }
            }
        }
        return null; // Not found in this branch
    }

    // Fetch data
    fetch('assets/data/index.json')
        .then(response => response.json())
        .then(data => {
            rootData = data;
            
            // Extract top level categories for sidebar
            if (rootData && rootData.children) {
                topLevelCategories = rootData.children.filter(c => c.type === 'directory');
            }
            
            renderSidebar(topLevelCategories);
            
            // Restore state if available
            const savedPath = sessionStorage.getItem('activeLibraryPath');
            if (savedPath) {
                const restoredStack = findPathStack(rootData, savedPath);
                if (restoredStack) {
                    pathStack = restoredStack;
                    renderBreadcrumbs();
                    highlightSidebar();
                    renderCurrentNode();
                    return; // Skip initial navigateTo
                }
            }
            
            // Initial view: the root node
            navigateTo(rootData);
        })
        .catch(error => {
            console.error('Error loading library data:', error);
            libraryGrid.innerHTML = `
                <div class="col-span-full py-20 text-center">
                    <p class="text-on-surface-variant text-lg">Failed to load the library. Please ensure index.json is present.</p>
                </div>
            `;
        });

    function navigateTo(node) {
        if (!node) return;
        
        // Find if this node is already in stack
        const index = pathStack.indexOf(node);
        if (index !== -1) {
            // Cut stack down
            pathStack = pathStack.slice(0, index + 1);
        } else {
            // New navigation, push to stack
            pathStack.push(node);
        }
        
        // Save current path to sessionStorage so we can return here
        if (node.path) {
            sessionStorage.setItem('activeLibraryPath', node.path);
        }
        
        renderBreadcrumbs();
        highlightSidebar();
        
        if (searchInput) searchInput.value = ''; // clear search when navigating
        renderCurrentNode();
    }
    
    // allow clicking on cards
    window.navigateTo = navigateTo;

    function renderBreadcrumbs() {
        if (!breadcrumbs) return;
        
        breadcrumbs.innerHTML = '';
        
        pathStack.forEach((node, idx) => {
            const isLast = idx === pathStack.length - 1;
            
            const item = document.createElement('div');
            item.className = 'flex items-center gap-2';
            
            const btn = document.createElement('button');
            btn.className = `hover:text-primary transition-colors ${isLast ? 'text-primary font-bold' : ''}`;
            btn.textContent = node.name === 'Data' ? 'Collections' : node.name;
            btn.addEventListener('click', () => navigateTo(node));
            
            item.appendChild(btn);
            
            if (!isLast) {
                const separator = document.createElement('span');
                separator.className = 'material-symbols-outlined text-sm opacity-50';
                separator.textContent = 'chevron_right';
                item.appendChild(separator);
            }
            
            breadcrumbs.appendChild(item);
        });
    }

    function renderSidebar(categories) {
        if (!categoryList) return;
        categoryList.innerHTML = '';
        
        // Add "Home/All" option
        const allLi = document.createElement('li');
        allLi.innerHTML = `
            <button class="w-full text-left px-4 py-2 rounded-lg transition-colors font-medium sidebar-btn text-on-surface hover:bg-surface-container-low" data-category="root">
                All Collections
            </button>
        `;
        allLi.querySelector('button').addEventListener('click', () => navigateTo(rootData));
        categoryList.appendChild(allLi);

        categories.sort((a,b) => a.name.localeCompare(b.name)).forEach(cat => {
            const li = document.createElement('li');
            li.innerHTML = `
                <button class="w-full text-left px-4 py-2 rounded-lg transition-colors font-medium sidebar-btn text-on-surface hover:bg-surface-container-low" data-category="${cat.name}">
                    ${cat.name}
                </button>
            `;
            li.querySelector('button').addEventListener('click', () => navigateTo(cat));
            categoryList.appendChild(li);
        });
    }

    function highlightSidebar() {
        if (!categoryList) return;
        
        // Determine what is the active top-level collection we are in
        let activeCatKey = 'root';
        if (pathStack.length > 1) {
            // pathStack[0] is root, pathStack[1] is the top-level collection
            activeCatKey = pathStack[1].name;
        }
        
        const btns = categoryList.querySelectorAll('.sidebar-btn');
        btns.forEach(btn => {
            if (btn.dataset.category === activeCatKey) {
                btn.className = "w-full text-left px-4 py-2 rounded-lg transition-colors font-medium sidebar-btn bg-primary text-on-primary";
            } else {
                btn.className = "w-full text-left px-4 py-2 rounded-lg transition-colors font-medium sidebar-btn text-on-surface hover:bg-surface-container-low";
            }
        });
    }

    function getItemsFromNode(node) {
        if (!node || node.type !== 'directory' || !node.children) return [];
        
        let dirs = node.children.filter(c => c.type === 'directory');
        let files = node.children.filter(c => c.type === 'file');
        
        // Map directories
        let parsedItems = dirs.map(d => ({
            isDir: true,
            nodeRef: d,
            id: d.name.toLowerCase().replace(/\s+/g, '-'),
            title: d.name,
            category: 'Folder',
            image: '',
            url: ''
        }));
        
        // Map files and combine with same-name images
        const fileItemsMap = {};
        files.forEach(fileNode => {
            const itemName = fileNode.originalName.replace(/\.[^/.]+$/, ""); // name without extension
            
            if (!fileItemsMap[itemName]) {
                fileItemsMap[itemName] = {
                    isDir: false,
                    id: fileNode.id,
                    title: fileNode.name, // formatted name
                    category: 'File',
                    url: '',
                    image: '',
                    type: ''
                };
            }
            
            const item = fileItemsMap[itemName];
            
            if (fileNode.ext.match(/\.(png|jpe?g|gif|webp)$/i)) {
                item.image = fileNode.path;
                item.category = item.url ? item.category : 'Image';
            } else if (fileNode.ext.match(/\.(mp4|webm)$/i)) {
                item.url = fileNode.path;
                item.type = 'video';
                item.category = 'Video';
            } else if (fileNode.ext.match(/\.(mp3|m4a|wav)$/i)) {
                item.url = fileNode.path;
                item.type = 'audio';
                item.category = 'Audio';
            } else if (fileNode.ext.match(/\.(pdf)$/i)) {
                item.url = fileNode.path;
                item.type = 'pdf';
                item.category = 'Document';
            } else if (fileNode.ext.match(/\.(html)$/i)) {
                item.url = fileNode.path;
                item.type = 'html';
                item.category = 'HTML';
            } else if (fileNode.ext.match(/\.(txt)$/i)) {
                item.url = fileNode.path;
                item.type = 'txt';
                item.category = 'Text';
            } else if (fileNode.ext.match(/\.(md)$/i)) {
                item.url = fileNode.path;
                item.type = 'md';
                item.category = 'Markdown';
            }
        });
        
        Object.values(fileItemsMap).forEach(item => {
            if (item.url || item.image) {
                // Determine main category
                if (item.url) {
                    // It has content, leave category as is
                } else if (item.image) {
                    item.category = 'Image';
                    // We can view standalone images too by just loading image path
                    item.url = item.image;
                    item.type = 'image';
                }
                parsedItems.push(item);
            }
        });
        
        return parsedItems;
    }

    function renderCurrentNode() {
        const currentNode = pathStack[pathStack.length - 1];
        let items = getItemsFromNode(currentNode);
        
        const query = searchInput ? searchInput.value.toLowerCase() : '';
        if (query) {
            items = items.filter(item => item.title.toLowerCase().includes(query));
        }
        
        renderLibrary(items);
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            renderCurrentNode();
        });
    }

    function renderLibrary(items) {
        libraryGrid.innerHTML = '';
        if (items.length === 0) {
            libraryGrid.innerHTML = `
                <div class="col-span-full py-20 text-center">
                    <p class="text-on-surface-variant text-lg font-headline italic">No items found.</p>
                </div>
            `;
            return;
        }

        items.forEach(item => {
            const card = document.createElement(item.isDir ? 'div' : 'a');
            
            if (item.isDir) {
                card.onclick = () => navigateTo(item.nodeRef);
            } else {
                card.href = `viewer.html#${item.id}`;
            }
            
            card.className = 'content-card block bg-surface-container-lowest rounded-xl overflow-hidden cursor-pointer flex flex-col h-full relative group';
            card.style.boxShadow = '0 8px 30px rgba(0,0,0,0.03)';
            
            let imageHtml = '';
            let iconHtml = '';
            
            if (item.isDir) {
                iconHtml = `<div class="relative w-full aspect-[4/3] flex items-center justify-center bg-surface-container"><span class="material-symbols-outlined text-6xl text-primary/30">folder</span></div>`;
            } else if (item.image) {
                imageHtml = `
                <div class="relative w-full aspect-[4/3] bg-surface-container overflow-hidden">
                    <img src="${item.image}" alt="${item.title}" class="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-105" />
                    <div class="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
                </div>`;
            } else {
                // File fallback icon based on type
                let icon = 'article';
                if (item.category === 'Audio') icon = 'audiotrack';
                else if (item.category === 'Video') icon = 'videocam';
                else if (item.category === 'Document') icon = 'description';
                
                iconHtml = `<div class="relative w-full aspect-[4/3] flex items-center justify-center bg-surface-container"><span class="material-symbols-outlined text-6xl text-primary/30">${icon}</span></div>`;
            }
            
            card.innerHTML = `
                ${imageHtml || iconHtml}
                <div class="p-4 flex flex-col flex-1">
                    <div class="flex items-center gap-2 mb-3 text-xs font-label uppercase tracking-widest text-on-secondary-container">
                        <span>${item.category}</span>
                    </div>
                    <h3 class="text-2xl font-headline font-semibold text-primary mb-2 line-clamp-2 leading-tight">${item.title}</h3>
                    <div class="mt-auto pt-4 flex items-center justify-end">
                        <div class="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors hover:scale-110 active:scale-95">
                            <span class="material-symbols-outlined text-sm">${item.isDir ? 'folder_open' : 'arrow_forward'}</span>
                        </div>
                    </div>
                </div>
            `;
            libraryGrid.appendChild(card);
        });
    }

    // Theme toggle logic (Light -> Dark -> E-Paper -> cycle)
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
