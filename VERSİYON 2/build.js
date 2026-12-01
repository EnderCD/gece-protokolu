const fs = require('node:fs');
const path = require('node:path');

const base = path.join(__dirname, 'dist');
const assets = path.join(base, 'assets');
let html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const wallpaper = fs.readFileSync(path.join(assets, 'siberpunk-wallpaper.png')).toString('base64');
const earth = fs.readFileSync(path.join(assets, 'earth.jpg')).toString('base64');
const css = fs.readFileSync(path.join(base, 'styles.css'), 'utf8')
  .replaceAll('./assets/siberpunk-wallpaper.png', 'data:image/png;base64,' + wallpaper);
html = html.replace('<link rel="stylesheet" href="styles.css">', `<style>\n${css}\n</style>`);
let scripts = '';
for (const name of ['levels.js', 'interpreter.js', 'game.js']) {
  const script = fs.readFileSync(path.join(base, name), 'utf8').replace(/<\/script/gi, '<\\/script');
  html = html.replace(`  <script src="${name}" defer></script>\n`, '');
  const embedded = name === 'game.js' ? script.replace("'./assets/earth.jpg'", "'data:image/jpeg;base64," + earth + "'") : script;
  scripts += `<script>\n${embedded}\n</script>\n`;
}
html = html.replace('</body>', `${scripts}</body>`);
fs.writeFileSync(path.join(__dirname, 'index.html'), html, 'utf8');
for (const name of ['manifest.webmanifest', 'service-worker.js']) {
  fs.copyFileSync(path.join(base, name), path.join(__dirname, name));
}
fs.cpSync(assets, path.join(__dirname, 'assets'), {recursive:true});
console.log('Tek dosyalık index.html hazır.');
