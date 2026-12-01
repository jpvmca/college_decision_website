#!/usr/bin/env node
'use strict';
// Manual / cron fallback for the same cap the running server applies.
// Usage: node scripts/prune-next-cache.cjs [--dist .next] [--max-mb 1024] [--dry-run]
const path = require('path');
const { pruneNextCache } = require('../lib/next-cache/prune.cjs');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const distDir = path.resolve(__dirname, '..', arg('--dist', '.next'));
const maxMb = Number(arg('--max-mb', process.env.CD_NEXT_CACHE_MAX_MB || 1024));
pruneNextCache({ distDir, maxBytes: maxMb * 1048576, dryRun: process.argv.includes('--dry-run'), log: console.log })
  .then((r) => console.log(JSON.stringify(r)))
  .catch((e) => { console.error(e); process.exit(1); });
