// ============================================================================
// SEVA-LINK Build Post-Processor
// Generates a fully self-contained standalone HTML that works offline via file://
// in all browsers (Chrome, Edge, Firefox, Safari) without any CORS or server needed.
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const assetsDir = path.join(distDir, 'assets');
if (fs.existsSync(assetsDir)) {
  const files = fs.readdirSync(assetsDir);
  const cssFile = files.find(f => f.endsWith('.css'));
  const jsFile = files.find(f => f.endsWith('.js'));

  let cssContent = '';
  if (cssFile) {
    cssContent = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');
  }

  let jsContent = '';
  if (jsFile) {
    jsContent = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');
    
    // 1. Polyfill/replace import.meta so standard <script> can execute in classic mode on file://
    // Replace import.meta.resolve calls
    jsContent = jsContent.replace(/import\.meta\.resolve\b/g, 'undefined');
    // Replace import.meta.url with window.location.href
    jsContent = jsContent.replace(/import\.meta\.url\b/g, 'window.location.href');
    // Replace any remaining import.meta with an object
    jsContent = jsContent.replace(/import\.meta\b/g, '{url:window.location.href}');
    // Replace any dynamic import(...) with a safe rejected promise
    jsContent = jsContent.replace(/import\s*\(([^)]+)\)/g, 'Promise.reject(new Error("Dynamic import not supported in standalone offline mode: " + $1))');

    // 2. Escape any closing script tag inside string literals
    jsContent = jsContent.replace(/<\/script/gi, '<\\/script');
  }

  // Construct a clean, self-contained standalone HTML document
  const standaloneHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="./vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="SEVA-LINK — Civic Assistance Coordination Network across India. One Need. The Right Help. No Dead End." />
    <title>SEVA-LINK — One Need. The Right Help. No Dead End.</title>
    ${cssContent ? `<style id="seva-link-inline-styles">\n${cssContent}\n</style>` : ''}
  </head>
  <body>
    <div id="root"></div>
    ${jsContent ? `<script id="seva-link-inline-app">\n${jsContent}\n</script>` : ''}
  </body>
</html>`;

  fs.writeFileSync(indexPath, standaloneHtml, 'utf8');
  console.log(`[SEVA-LINK] Successfully bundled self-contained dist/index.html:`);
  console.log(` - Inlined CSS: ${cssFile || 'none'} (${(cssContent.length / 1024).toFixed(1)} KB)`);
  console.log(` - Inlined JS: ${jsFile || 'none'} (${(jsContent.length / 1024).toFixed(1)} KB)`);
  console.log(` - Standalone file size: ${(standaloneHtml.length / 1024).toFixed(1)} KB`);
}
