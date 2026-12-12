// Offline Single-File Exporter (inspired by HKUDS/Game-Anything `ga export`)
// Bundles HTML, CSS, all 13 JS modules, and all 6 original regional backdrop images into one double-click play-offline.html.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MODULE_ORDER = [
  'src/data/shards.js',
  'src/data/regions.js',
  'src/data/propositions.js',
  'src/data/encounters.js',
  'src/engine/historySim.js',
  'src/engine/audio.js',
  'src/engine/saveStore.js',
  'src/art/portraits.js',
  'src/engine/worldRenderer.js',
  'src/ui/dialogueUI.js',
  'src/ui/atlasUI.js',
  'src/ui/loomUI.js',
  'src/main.js',
];

const BG_FILES = [
  'assets/bg/hub_courtyard.jpg',
  'assets/bg/luoyang.jpg',
  'assets/bg/jiankang.jpg',
  'assets/bg/yecheng_wubao.jpg',
  'assets/bg/pingcheng_liuzhen.jpg',
  'assets/bg/guanzhong_hexi.jpg',
];

function stripModuleSyntax(code) {
  // Remove single-line and multi-line ES imports
  let out = code.replace(/^\s*import\s+[\s\S]*?\s+from\s+['"][^'"]+['"];?\s*$/gm, '');
  // Strip `export ` keywords on declarations
  out = out.replace(/^(\s*)export\s+(?=(const|let|var|function|class|async\s+function)\b)/gm, '$1');
  return out;
}

// 1. Encode all 6 regional backdrops once as Base64 data URIs
const assetMap = {};
for (const rel of BG_FILES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) throw new Error(`Missing backdrop asset: ${rel}`);
  const b64 = fs.readFileSync(full).toString('base64');
  assetMap[rel] = `data:image/jpeg;base64,${b64}`;
}

// 2. Concatenate all JS modules in topological order
const chunks = [
  `const OFFLINE_ASSETS = ${JSON.stringify(assetMap)};`,
];

for (const rel of MODULE_ORDER) {
  const raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  chunks.push(`// ===== ${rel} =====\n${stripModuleSyntax(raw)}`);
}

// Hydrate region bgImages and title backdrop synchronously (script runs at end of <body>)
chunks.push(`
// ===== Offline Asset Hydration =====
for (const reg of Object.values(REGIONS)) {
  if (OFFLINE_ASSETS[reg.bgImage]) {
    reg.bgImage = OFFLINE_ASSETS[reg.bgImage];
  }
}
(function hydrateTitleBackdrop() {
  const applyBg = () => {
    const titleBg = document.querySelector('.title-bg');
    if (titleBg && OFFLINE_ASSETS['assets/bg/hub_courtyard.jpg']) {
      titleBg.style.backgroundImage = "url('" + OFFLINE_ASSETS['assets/bg/hub_courtyard.jpg'] + "')";
    }
  };
  applyBg();
  window.addEventListener('DOMContentLoaded', applyBg);
})();
`);

const bundledJs = `(function () {\n'use strict';\n${chunks.join('\n\n')}\n})();`;

// 3. Validate JS syntax rigorously via Node vm.Script
new vm.Script(bundledJs, { filename: 'play-offline.bundle.js' });

// Escape closing </script> inside JS payload just in case
const safeBundledJs = bundledJs.replace(/<\/script>/gi, '<\\/script>');

// 4. Read HTML & CSS and produce single self-contained file
const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

html = html.replace(
  /<link\s+rel="stylesheet"\s+href="styles\.css"\s*\/?>/i,
  `<style>\n${css}\n</style>`
);

// Replace inline hub_courtyard url in HTML so zero broken relative paths exist on file://
html = html.replace(
  `style="background-image:url('assets/bg/hub_courtyard.jpg')"`,
  `style="background-image:none"`
);

html = html.replace(
  /<script\s+type="module"\s+src="src\/main\.js"><\/script>/i,
  `<script>\n${safeBundledJs}\n</script>`
);

// Guard checks
if (/type="module"/i.test(html)) throw new Error('Offline export still contains type="module"');
if (/assets\/bg\/[a-z_]+\.jpg/.test(html.replace(/OFFLINE_ASSETS[\s\S]*?;/, ''))) {
  // Expected inside REGIONS/hydration keys, verify no CSS url('assets/bg/...') remains
  if (/url\(['"]?assets\/bg\//.test(html)) {
    throw new Error('Offline export still has unresolved CSS url(assets/bg/...)');
  }
}

const siblingReleaseDir = path.resolve(ROOT, '..', 'release-assets');
const outPath = fs.existsSync(siblingReleaseDir)
  ? path.join(siblingReleaseDir, 'play-offline.html')
  : path.join(ROOT, 'play-offline.html');
fs.writeFileSync(outPath, html, 'utf8');

const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
console.log(`[export-offline] Built ${outPath} (${sizeMb} MB) — syntax & asset checks PASSED.`);
