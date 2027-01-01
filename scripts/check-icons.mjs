import fs from 'node:fs';
import path from 'node:path';

const FILES = ['public/index.html', 'public/admin.html'];
const FORBIDDEN_CALLS = [
  { name: 'window.alert / alert()', re: /\b(?:window\.)?alert\s*\(/ },
  { name: 'window.confirm / confirm()', re: /\b(?:window\.)?confirm\s*\(/ },
  { name: 'window.prompt / prompt()', re: /\b(?:window\.)?prompt\s*\(/ },
  { name: 'window.open()', re: /\bwindow\.open\s*\(/ }
];

const errors = [];

for (const rel of FILES) {
  const full = path.join(process.cwd(), rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing file: ${rel}`);
    continue;
  }
  const html = fs.readFileSync(full, 'utf8');

  // Verify inline <svg> tags have viewBox
  const svgMatches = html.match(/<svg\b[^>]*>/gi) || [];
  for (const tag of svgMatches) {
    if (!/\bviewBox\s*=\s*["'][^"']+["']/i.test(tag)) {
      errors.push(`${rel}: <svg> missing viewBox -> ${tag.slice(0, 80)}`);
    }
  }

  // Verify inline scripts contain no forbidden blocking browser dialogs or window.open
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of scripts) {
    const body = m[1] || '';
    for (const rule of FORBIDDEN_CALLS) {
      if (rule.re.test(body)) {
        errors.push(`${rel}: forbidden ${rule.name} inside inline <script>`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('Icon & dialog safety check failed:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log(`Icon & dialog safety check passed (${FILES.length} HTML files verified).`);
