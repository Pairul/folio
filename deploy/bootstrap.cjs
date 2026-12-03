// Direct Railway deployment using the official Node image, without a source repository.
// FOLIO_BUNDLE is application code, not a secret. Build it with create-bundle.mjs.
const fs = require('node:fs');
const path = require('node:path');
const { gunzipSync } = require('node:zlib');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const root = '/app';
fs.mkdirSync(root, { recursive: true });
process.chdir(root);
const bundle = Array.from({ length: Number(process.env.FOLIO_BUNDLE_PARTS) }, (_, i) => process.env[`FOLIO_BUNDLE_${i}`]).join('');
const files = JSON.parse(gunzipSync(Buffer.from(bundle, 'base64')));
for (const [name, contents] of Object.entries(files)) {
  const target = path.resolve(root, name);
  if (!target.startsWith(root + path.sep)) throw new Error('Invalid bundle path');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents);
}
execFileSync('npm', ['install', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], { stdio: 'inherit' });
fs.mkdirSync('/data', { recursive: true });
if (process.getuid?.() === 0) {
  fs.chownSync('/data', 1000, 1000);
  process.setgid(1000);
  process.setuid(1000);
}
import(pathToFileURL(path.join(root, 'server/index.js')).href).catch(error => { console.error(error); process.exit(1); });
