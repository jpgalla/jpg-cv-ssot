import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './lib/load-profile.mjs';

const src = path.join(ROOT_DIR, 'dist', 'linkedin', 'linkedin_projection.json');
const dstDir = path.join(ROOT_DIR, 'state');
const dst = path.join(dstDir, 'linkedin_synced.json');

if (!fs.existsSync(src)) {
  throw new Error('Run "npm run build:linkedin" first to generate linkedin_projection.json');
}

fs.mkdirSync(dstDir, { recursive: true });
fs.copyFileSync(src, dst);
console.log(`✔ Recorded LinkedIn sync baseline at ${path.relative(ROOT_DIR, dst)}`);
