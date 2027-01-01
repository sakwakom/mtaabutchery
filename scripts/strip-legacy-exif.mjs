import fs from 'node:fs';
import path from 'node:path';
import { detectImageKind, stripImageMetadata, sha256Hex } from '../lib/media.js';

const uploadDir = path.join(process.cwd(), 'uploads');
const dataPath = path.join(process.cwd(), 'data.json');
if (!fs.existsSync(uploadDir)) { console.log('No uploads/ directory found.'); process.exit(0); }

const files = fs.readdirSync(uploadDir).filter((f) => !f.endsWith('.tmp'));
const hashByKey = new Map();
for (const file of files) {
  const full = path.join(uploadDir, file);
  const kind = detectImageKind(fs.readFileSync(full));
  if (!kind) continue;
  const stripped = stripImageMetadata(fs.readFileSync(full), kind);
  const tmp = `${full}.tmp`;
  fs.writeFileSync(tmp, stripped);
  fs.renameSync(tmp, full);
  hashByKey.set(file, { sha256: sha256Hex(stripped), sizeBytes: stripped.length });
}
if (fs.existsSync(dataPath)) {
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  if (Array.isArray(data.media)) {
    for (const m of data.media) {
      const meta = hashByKey.get(m.storageKey);
      if (meta) { m.sha256 = meta.sha256; m.sizeBytes = meta.sizeBytes; m.exifStripped = true; }
    }
    const tmpData = `${dataPath}.tmp`;
    fs.writeFileSync(tmpData, JSON.stringify(data, null, 2));
    fs.renameSync(tmpData, dataPath);
  }
}
console.log(`Stripped & backfilled ${hashByKey.size} image(s).`);
