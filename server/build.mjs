// Produce a standalone Worker with a pinned public data source. Never forward browser headers to GitHub.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'docs');
const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
const code = (name) => fs.readFileSync(path.join(root, 'server', name), 'utf8');
const [revision, output] = process.argv.slice(2);
if (!/^[0-9a-f]{40}$/.test(revision) || !output)
  throw Error('Expected the public Git commit and a separate output folder.');
const guide = vm.runInNewContext(read('data/entries.en.js') + '\nLEONIDA');
const limits = Array.from({ length: 200 }, (_, i) => guide.details['m' + (i + 1)].steps.length);
const assets = fs
  .readdirSync(dir, { recursive: true })
  .filter((name) => fs.statSync(path.join(dir, name)).isFile())
  .map((name) => '/' + name.replaceAll('\\', '/'));
const inline = { '/checkpoint.js': code('checkpoint.js') };
for (const asset of [
  '/guide.js',
  '/atlas-blood.js',
  '/public.css',
  '/guia.css',
  '/bitacora.css',
  '/en.js',
  '/index.html',
  '/es.html',
]) {
  const contents = read(asset.slice(1));
  inline[asset] = asset.endsWith('.html')
    ? contents
        .replace("connect-src 'none'", "connect-src 'self'")
        .replace(
          '<script defer="" src="guide.js">',
          '<script defer="" src="checkpoint.js"></script>\n<script defer="" src="guide.js">',
        )
    : contents;
}
if (!inline['/index.html'].includes('checkpoint.js')) throw Error('The sign-in UI must be included.');
const build =
  'const REVISION=' +
  JSON.stringify(revision) +
  ', LIMITS=' +
  JSON.stringify(limits) +
  ', INLINE=' +
  JSON.stringify(inline) +
  ', PATHS=new Set(' +
  JSON.stringify(assets) +
  ');\n';
fs.mkdirSync(path.resolve(output), { recursive: true });
fs.writeFileSync(path.resolve(output, 'index.js'), build + code('progress.mjs').replace(/^export /gm, '') + '\n' + code('worker.mjs'));
console.log('Bundled', assets.length, 'assets at', revision);
