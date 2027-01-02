import fs from 'node:fs/promises';
import path from 'node:path';
import { writeStoreAsync, getStorageInfo, normalize } from '../lib/store.js';

const inArg = process.argv[2];
if (!inArg) {
  console.error('Usage: node scripts/restore-pg.mjs <backup-file.json>');
  process.exit(1);
}
const inPath = path.resolve(process.cwd(), inArg);

async function main() {
  const raw = await fs.readFile(inPath, 'utf8');
  const parsed = JSON.parse(raw);
  const candidate = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  if (!candidate || !Array.isArray(candidate.categories) || !Array.isArray(candidate.products)) {
    console.error('[restore] Invalid backup shape: expected categories and products arrays.');
    process.exit(1);
  }
  const normalized = normalize(candidate);
  const info = getStorageInfo();
  const res = await writeStoreAsync(normalized);
  if (!res.ok) {
    console.error(`[restore] Failed to write store (${info.mode}):`, res.error);
    process.exit(1);
  }
  console.log(`[restore] Restored ${inPath} into ${info.mode} store (categories=${normalized.categories.length}, products=${normalized.products.length}, leads=${normalized.leads.length})`);
}

main().catch((err) => {
  console.error('[restore] Error:', err.message);
  process.exit(1);
});
