const fs = require('fs');
const path = require('path');

const contentDir = path.join(__dirname, '../../content');

function walk(dir, callback) {
    const files = fs.readdirSync(dir);
    files.forEach((file) => {
        const filepath = path.join(dir, file);
        const stats = fs.statSync(filepath);
        if (stats.isDirectory()) {
            walk(filepath, callback);
        } else if (stats.isFile() && file.endsWith('.md')) {
            callback(filepath);
        }
    });
}

walk(contentDir, (filepath) => {
    let content = fs.readFileSync(filepath, 'utf-8');
    let original = content;

    // Remove {% raw %} and {% endraw %}
    content = content.replace(/{% raw %}/g, '');
    content = content.replace(/{% endraw %}/g, '');

    // Remove other liquid tags if necessary, but be careful about code blocks
    // For now, raw/endraw are the main culprits for this file

    if (content !== original) {
        console.log(`Cleaning ${filepath}`);
        fs.writeFileSync(filepath, content);
    }
});
