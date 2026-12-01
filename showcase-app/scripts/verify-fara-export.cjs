const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const project = path.resolve(__dirname, '..');
const source = path.join(project, 'public/fara');
const output = path.join(project, 'out/fara');

for (const name of ['index.html', 'legacy.html', '.htaccess']) {
  assert.deepEqual(
    fs.readFileSync(path.join(output, name)),
    fs.readFileSync(path.join(source, name)),
    'Fara export must match its authoritative source: ' + name
  );
}
const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
assert.match(html, /Made for <em>your day\.<\/em>/);
assert.match(fs.readFileSync(path.join(output, '.htaccess'), 'utf8'), /RewriteRule \^ legacy\.html/);
console.log('Paper & Vow V2 export and legacy route fallback verified.');
