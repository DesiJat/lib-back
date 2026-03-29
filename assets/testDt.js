const fs = require('fs');
const data = JSON.parse(fs.readFileSync('data/index.json'));
const targetId = 'bb7dcce1d905eda0b0fdcc43352677cc';

function findItemInTree(node, targetId) {
    if (!node) return null;
    if (node.type === 'directory') {
        const itemsMap = {};
        const files = node.children ? node.children.filter(c => c.type === 'file') : [];
        files.forEach(fileNode => {
            const itemName = fileNode.originalName.replace(/\.[^/.]+$/, '');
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

        for (const key in itemsMap) {
            const item = itemsMap[key];
            const matchesId = item.matchedId || String(item.id) === String(targetId) || (item.url && item.url.includes(targetId));
            if ((item.url || item.image) && matchesId) {
                if (!item.url && item.image) {
                    item.url = item.image;
                    item.type = 'image';
                }
                return item;
            }
        }

        const dirs = node.children ? node.children.filter(c => c.type === 'directory') : [];
        for (const dir of dirs) {
            const found = findItemInTree(dir, targetId);
            if (found) return found;
        }
    }
    return null;
}

const item = findItemInTree(data, targetId);
console.log(item);
