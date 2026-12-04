import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './lib/load-profile.mjs';

const token = process.env.NOTION_TOKEN;
const pageId = process.env.NOTION_PAGE_ID || '428e545e-1ddb-81e4-a230-ee3eaa522065';
const mdPath = path.join(ROOT_DIR, 'dist', 'notion', 'cv_maestro.md');

if (!token) {
  console.log('ℹ NOTION_TOKEN is not set — skipping direct Notion API sync.');
  console.log('  Tip: You can sync directly via Antigravity Notion MCP, or set NOTION_TOKEN in GitHub Secrets.');
  process.exit(0);
}

if (!fs.existsSync(mdPath)) {
  throw new Error(`Missing ${mdPath}. Run "npm run build:notion" first.`);
}

const markdown = fs.readFileSync(mdPath, 'utf8');

const res = await fetch(`https://api.notion.com/v1/pages/${pageId}/markdown`, {
  method: 'PATCH',
  headers: {
    Authorization: `Bearer ${token}`,
    'Notion-Version': '2025-09-03',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    type: 'replace_content',
    replace_content: {
      new_str: markdown,
    },
  }),
});

if (!res.ok) {
  const errText = await res.text();
  throw new Error(`Notion API sync failed (${res.status}): ${errText}`);
}

console.log(`✔ Synced dist/notion/cv_maestro.md to Notion page ${pageId}`);
