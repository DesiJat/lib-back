const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT_DIR = path.join(__dirname, "data");
const PATH_PREFIX = "assets"; // ✅ change this if your folder is different "assets" || ""

/**
 * ✅ Allowed content types (whitelist)
 */
const ALLOWED_EXTENSIONS = [".pdf", ".mp3", ".mp4", ".md", ".txt"];
// const IGNORE_EXTENSIONS = [".js", ".json", ".html", ".css"];
const IGNORE_EXTENSIONS = [".js", ".html", ".css"];

/**
 * Get file extension
 */
function getFileType(filePath) {
    return path.extname(filePath).toLowerCase();
}

/**
 * Get file name WITHOUT extension
 */
function getFileName(filePath) {
    return path.basename(filePath, path.extname(filePath));
}

/**
 * Optional: Beautify name for UI
 */
function formatName(name) {
    return name
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * Generate unique ID
 */
function generateId(input) {
    return crypto.createHash("md5").update(input).digest("hex");
}

/**
 * Recursively build tree
 */
function buildTree(dirPath) {
    const stats = fs.statSync(dirPath);

    const isDirectory = stats.isDirectory();

    const node = {
        // id: generateId(dirPath),
        name: formatName(getFileName(dirPath)), // ✅ cleaned name
        originalName: path.basename(dirPath),   // keep original if needed
        // path: dirPath.replace(process.cwd(), "").replace(/\\/g, "/"),
        path: PATH_PREFIX + dirPath.replace(process.cwd(), "").replace(/\\/g, "/"),
        type: isDirectory ? "directory" : "file",
        createdAt: stats.birthtime,
        updatedAt: stats.mtime
    };

    if (isDirectory) {
        const files = fs.readdirSync(dirPath);

        node.children = files
            .filter(f => f !== "index.json")
            .map(file => buildTree(path.join(dirPath, file)))
            .filter(Boolean); // ✅ removes null/undefined

        // Write index.json for this directory
        /*
        // create index.json for this directory
        const indexPath = path.join(dirPath, "index.json");
        fs.writeFileSync(indexPath, JSON.stringify(node, null, 2));
        */

    } else {
        const ext = getFileType(dirPath);

        // skip unwanted files
        // if (!ALLOWED_EXTENSIONS.includes(ext)) { return null; }

        // skip unwanted files
        // if (IGNORE_EXTENSIONS.includes(ext)) { return null; }
        if (IGNORE_EXTENSIONS.includes(ext)) { return null; }

        node.id = generateId(dirPath);
        node.ext = ext;
        node.size = stats.size;

        // categorize file type
        if ([".pdf"].includes(ext)) node.category = "document";
        else if ([".mp3"].includes(ext)) node.category = "audio";
        else if ([".mp4"].includes(ext)) node.category = "video";
        else if ([".md", ".txt"].includes(ext)) node.category = "text";
        else if ([".jpg", ".jpeg", ".png", ".gif", ".webp"].includes(ext)) node.category = "image";
        else node.category = "other";
    }

    return node;
}

/**
 * Generate full tree
 */
function generate() {
    console.log("📁 Generating directory tree...");

    const tree = buildTree(ROOT_DIR);

    // Root index.json
    fs.writeFileSync(
        path.join(ROOT_DIR, "index.json"),
        JSON.stringify(tree, null, 2)
    );

    console.log("✅ Done!");
}

generate();