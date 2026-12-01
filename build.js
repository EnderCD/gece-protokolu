const fs = require('node:fs');
const path = require('node:path');

const base = path.join(__dirname, 'dist');
let html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(base, 'styles.css'), 'utf8');
html = html.replace('<link rel="stylesheet" href="styles.css">', `<style>\n${css}\n</style>`);
let scripts = '';
for (const name of ['levels.js', 'interpreter.js', 'game.js']) {
  const script = fs.readFileSync(path.join(base, name), 'utf8').replace(/<\/script/gi, '<\\/script');
  html = html.replace(`  <script src="${name}" defer></script>\n`, '');
  scripts += `<script>\n${script}\n</script>\n`;
}
html = html.replace('</body>', `${scripts}</body>`);
fs.writeFileSync(path.join(__dirname, 'index.html'), html, 'utf8');
console.log('Tek dosyalık index.html hazır.');
