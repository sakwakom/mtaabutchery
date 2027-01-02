import fs from 'node:fs/promises';
import path from 'node:path';
import { readStoreAsync, getStorageInfo } from '../lib/store.js';

const outArg = process.argv[2] || `backup-mtaabutchery-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
const outPath = path.resolve(process.cwd(), outArg);

async function main() {
  const info = getStorageInfo();
  const res = await readStoreAsync();
  if (!res.ok) {
    console.error(`[backup] Failed to read store (${info.mode}):`, res.error);
    process.exit(1);
  }
  const snapshot = {
    version: 1,
    exportedAt: new Date().toISOString(),
    sourceMode: info.mode,
    data: res.data
  };
  await fs.writeFile(outPath, JSON.stringify(snapshot, null, 2), 'utf8');
  console.log(`[backup] Saved ${outPath} (categories=${res.data.categories?.length || 0}, products=${res.data.products?.length || 0}, leads=${res.data.leads?.length || 0})`);
}

main().catch((err) => {
  console.error('[backup] Error:', err.message);
  process.exit(1);
});
