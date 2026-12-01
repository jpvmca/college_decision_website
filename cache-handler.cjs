'use strict';
/**
 * Next.js `cacheHandler` (see next.config.ts): the stock file-system ISR cache, plus a size cap.
 * Pages are cached/served/revalidated exactly as before (same files, same 50 MB memory LRU); after
 * writes, the oldest runtime-written cache entries are deleted once the total passes
 * CD_NEXT_CACHE_MAX_MB (default 1024 MB). See lib/next-cache/prune.cjs for exactly what is eligible.
 */
const path = require('path');
const FileSystemCache = require('next/dist/server/lib/incremental-cache/file-system-cache.js').default;
const { pruneNextCache } = require('./lib/next-cache/prune.cjs');

const MAX_MB = Number(process.env.CD_NEXT_CACHE_MAX_MB) || 1024;
const CHECK_EVERY_MS = 5 * 60 * 1000;
const CHECK_EVERY_SETS = 200;

const state = globalThis.__cdNextCacheCap || (globalThis.__cdNextCacheCap = { distDir: null, sets: 0, last: 0, running: null, timer: null });

function enabled() {
  return process.env.NEXT_PHASE !== 'phase-production-build' && process.env.NODE_ENV === 'production' && process.env.CD_NEXT_CACHE_CAP !== 'off';
}

function runPrune() {
  if (!state.distDir || state.running || !enabled()) return state.running;
  state.last = Date.now();
  state.sets = 0;
  state.running = pruneNextCache({ distDir: state.distDir, maxBytes: MAX_MB * 1048576, log: (m) => console.log(m) })
    .catch((e) => console.error('[next-cache-cap] prune failed:', e && e.message))
    .finally(() => { state.running = null; });
  return state.running;
}

class CappedFileSystemCache extends FileSystemCache {
  constructor(ctx) {
    super(ctx);
    if (!state.distDir && ctx && ctx.serverDistDir && !ctx.dev) {
      state.distDir = path.join(ctx.serverDistDir, '..');
      if (enabled() && !state.timer) {
        state.timer = setInterval(runPrune, CHECK_EVERY_MS);
        if (state.timer.unref) state.timer.unref();
        setTimeout(runPrune, 30 * 1000).unref?.();
      }
    }
  }

  async set(key, data, ctx) {
    // Keep Next's 2 MB per-entry limit for the data cache (Next skips that check for custom handlers).
    if (data && data.kind === 'FETCH' && ctx && ctx.fetchCache && !ctx.isImplicitBuildTimeCache) {
      const size = JSON.stringify(data).length;
      if (size > 2 * 1024 * 1024) {
        console.warn(`Failed to set Next.js data cache for ${ctx.fetchUrl || key}, items over 2MB can not be cached (${size} bytes)`);
        return;
      }
    }
    await super.set(key, data, ctx);
    if (data && ++state.sets >= CHECK_EVERY_SETS && Date.now() - state.last > 60 * 1000) runPrune();
  }
}

module.exports = CappedFileSystemCache;
module.exports.default = CappedFileSystemCache;
