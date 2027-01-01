import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SKIP_DIRS = new Set(['node_modules', '.git', '.aistudio', 'dist', 'uploads', 'media']);
const SKIP_FILES = new Set(['secret-scan.mjs', 'package-lock.json']);
const EXT_OK = new Set(['.js', '.mjs', '.cjs', '.json', '.html', '.css', '.sql', '.md', '.yml', '.yaml', '.txt', '.xml', '.env', '.example']);

const PATTERNS = [
  { name: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Private Key Header', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'OpenAI/Anthropic/Stripe-style Secret Key', re: /\b(?:sk-[a-zA-Z0-9]{20,}|sk_live_[a-zA-Z0-9]{16,})\b/ },
  { name: 'Hardcoded Postgres URI with password', re: /postgres(?:ql)?:\/\/[^:\s/'"]+:[^@\s/'"]{4,}@(?!(?:localhost|127\.0\.0\.1|HOST)\b)/i },
  { name: 'Hardcoded ADMIN_PASSWORD assignment', re: /^ADMIN_PASSWORD=(?!\s*$|\s*<|\s*your[_-])/m }
];

const findings = [];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walk(full);
      continue;
    }
    if (SKIP_FILES.has(ent.name)) continue;
    const ext = path.extname(ent.name).toLowerCase();
    if (!EXT_OK.has(ext) && !ent.name.startsWith('.env')) continue;
    let text = '';
    try {
      text = fs.readFileSync(full, 'utf8');
    } catch {
      continue;
    }
    const rel = path.relative(ROOT, full);
    for (const pat of PATTERNS) {
      if (pat.re.test(text)) {
        findings.push(`${rel}: matched ${pat.name}`);
      }
    }
  }
}

walk(ROOT);

if (findings.length > 0) {
  console.error('Secret scan failed:');
  for (const f of findings) console.error(' -', f);
  process.exit(1);
}
console.log('Secret scan passed (0 potential secrets found).');
