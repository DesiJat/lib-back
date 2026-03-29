const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.join(__dirname, "data");

const FILES_TO_DELETE = [
    "index.json",
    ".DS_Store", // Mac junk
    "Thumbs.db" // Windows junk
];

/**
 * Recursively delete unwanted files
 */
function cleanFiles(dirPath) {
    const files = fs.readdirSync(dirPath);

    files.forEach(file => {
        const fullPath = path.join(dirPath, file);
        const stats = fs.statSync(fullPath);

        if (stats.isDirectory()) {
            cleanFiles(fullPath); // recurse
        } else if (FILES_TO_DELETE.includes(file)) {
            fs.unlinkSync(fullPath);
            console.log(`🗑️ Deleted: ${fullPath}`);
        }
    });
}

/**
 * Run cleaner
 */
function clean() {
    console.log("🧹 Cleaning index.json & .DS_Store files...");

    cleanFiles(ROOT_DIR);

    console.log("✅ Cleanup complete!");
}

clean();