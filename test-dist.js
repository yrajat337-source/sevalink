import fs from 'node:fs';

const html = fs.readFileSync('dist/index.html', 'utf8');
const scriptStart = html.indexOf('<script id="seva-link-inline-app">');
const scriptEnd = html.indexOf('</script>', scriptStart);
const scriptBody = html.substring(scriptStart + '<script id="seva-link-inline-app">'.length, scriptEnd);

try {
  new Function(scriptBody);
  console.log('Script syntax: OK!');
} catch (err) {
  console.error('Script syntax ERROR:', err.message);
}
