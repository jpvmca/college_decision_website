'use strict';
/**
 * Size cap for the Next.js on-disk cache (CollegeDecision, 1 Dec 2026).
 *
 * Why: `next start` keeps every ISR page it renders (html + rsc + meta + segment files, ~0.5-1 MB per
 * page) under `<distDir>/server/app`, plus data-cache entries under `<distDir>/cache/fetch-cache` and
 * optimised images under `<distDir>/cache/images`. Nothing ever removes them, so crawlers walking the
 * ~thousands of college/listing pages grew the cache by ~6.5 MB/min and filled the prod disk.
 *
 * What this deletes (and nothing else):
 *   - runtime ISR entries in server/app: only *.html / *.rsc / *.meta / *.body files and *.segments/
 *     folders, only if EVERY file of the entry was written after BUILD_ID (i.e. not build output), and
 *     never an entry of a build-time prerendered route (prerender-manifest.json `routes`);
 *   - files in cache/fetch-cache and cache/images.
 * Oldest-written entries go first, until the total is back under `targetRatio * maxBytes`.
 * A deleted entry is just a cache miss: Next renders that page again on the next request (same URL,
 * same HTML), so serving/ISR/SEO are unchanged. Code (*.js, manifests) is never touched.
 */
const fs = require('fs');
const path = require('path');
const fsp = fs.promises;

const ENTRY_EXT = ['.html', '.rsc', '.meta', '.body'];

async function walk(dir, out) {
  let items;
  try { items = await fsp.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const it of items) {
    const p = path.join(dir, it.name);
    if (it.isDirectory()) await walk(p, out);
    else if (it.isFile()) out.push(p);
  }
  return out;
}

function addFile(groups, key, file, st) {
  let g = groups.get(key);
  if (!g) { g = { key, files: [], bytes: 0, newest: 0, oldest: Infinity }; groups.set(key, g); }
  g.files.push(file);
  g.bytes += st.size;
  g.newest = Math.max(g.newest, st.mtimeMs);
  g.oldest = Math.min(g.oldest, st.mtimeMs);
}

function isUnder(file, root) {
  const rel = path.relative(root, file);
  return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

async function collect(distDir) {
  const buildIdFile = path.join(distDir, 'BUILD_ID');
  const buildTime = (await fsp.stat(buildIdFile)).mtimeMs; // throws if no finished build -> caller skips
  const appDir = path.join(distDir, 'server', 'app');

  const protectedKeys = new Set();
  try {
    const manifest = JSON.parse(await fsp.readFile(path.join(distDir, 'prerender-manifest.json'), 'utf8'));
    for (const route of Object.keys(manifest.routes || {})) {
      protectedKeys.add(path.join(appDir, route === '/' ? 'index' : route.replace(/^\//, '')));
    }
  } catch {
    return { buildTime, groups: [], note: 'no prerender-manifest; skipped' };
  }

  const groups = new Map();
  for (const file of await walk(appDir, [])) {
    let key = null;
    const seg = file.indexOf('.segments' + path.sep);
    if (seg !== -1) key = file.slice(0, seg);
    else {
      const ext = ENTRY_EXT.find((e) => file.endsWith(e));
      if (ext) key = file.slice(0, -ext.length);
    }
    if (!key || protectedKeys.has(key)) continue;
    let st; try { st = await fsp.stat(file); } catch { continue; }
    addFile(groups, 'app:' + key, file, st);
  }
  const fetchDir = path.join(distDir, 'cache', 'fetch-cache');
  for (const file of await walk(fetchDir, [])) {
    let st; try { st = await fsp.stat(file); } catch { continue; }
    addFile(groups, 'fetch:' + file, file, st);
  }
  const imgDir = path.join(distDir, 'cache', 'images');
  for (const file of await walk(imgDir, [])) {
    let st; try { st = await fsp.stat(file); } catch { continue; }
    addFile(groups, 'img:' + path.dirname(file), file, st);
  }
  // Only runtime-written entries are eligible (all files newer than the build).
  const list = [...groups.values()].filter((g) => g.oldest > buildTime + 1000);
  return { buildTime, groups: list, appDir, fetchDir, imgDir };
}

/**
 * @param {{distDir:string,maxBytes:number,targetRatio?:number,dryRun?:boolean,log?:Function}} opts
 */
async function pruneNextCache(opts) {
  const { distDir, maxBytes, targetRatio = 0.8, dryRun = false, log = () => {} } = opts;
  if (!distDir || !(maxBytes > 0)) return { skipped: 'bad options' };
  let info;
  try { info = await collect(path.resolve(distDir)); } catch (e) { return { skipped: 'no BUILD_ID (' + e.code + ')' }; }
  const total = info.groups.reduce((s, g) => s + g.bytes, 0);
  const res = { totalBytes: total, entries: info.groups.length, maxBytes, deletedEntries: 0, deletedBytes: 0, dryRun };
  if (total <= maxBytes) return res;

  const target = maxBytes * targetRatio;
  info.groups.sort((a, b) => a.newest - b.newest);
  let left = total;
  const roots = [info.appDir, info.fetchDir, info.imgDir];
  for (const g of info.groups) {
    if (left <= target) break;
    // html first, so a half-deleted entry is already a plain cache miss
    g.files.sort((a, b) => (b.endsWith('.html') ? 1 : 0) - (a.endsWith('.html') ? 1 : 0));
    for (const f of g.files) {
      if (!roots.some((r) => isUnder(f, r))) continue; // paranoia: never outside the cache roots
      if (!dryRun) { try { await fsp.unlink(f); } catch { /* already gone */ } }
    }
    if (!dryRun) {
      // remove now-empty folders (segments dirs, image hash dirs), deepest first; rmdir fails if not empty
      const dirs = [...new Set(g.files.map((f) => path.dirname(f)))].sort((a, b) => b.length - a.length);
      for (let d of dirs) {
        while (roots.some((r) => isUnder(d, r)) && (d.includes('.segments') || d.startsWith(info.imgDir))) {
          try { await fsp.rmdir(d); } catch { break; }
          d = path.dirname(d);
        }
      }
    }
    left -= g.bytes;
    res.deletedEntries += 1;
    res.deletedBytes += g.bytes;
  }
  res.totalAfterBytes = left;
  log(`[next-cache-cap] ${dryRun ? 'would prune' : 'pruned'} ${res.deletedEntries} entries, ${(res.deletedBytes / 1048576).toFixed(1)} MB; cache ${(total / 1048576).toFixed(1)} -> ${(left / 1048576).toFixed(1)} MB (cap ${(maxBytes / 1048576).toFixed(0)} MB)`);
  return res;
}

module.exports = { pruneNextCache };
