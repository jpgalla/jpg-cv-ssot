import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { loadProfile, ROOT_DIR } from './lib/load-profile.mjs';

function escXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const profile = loadProfile();
const { light } = profile.theme;
const currentYear = new Date().getFullYear();
const yearsBucket = Math.floor((currentYear - profile.meta.career_start_year) / 5) * 5;
const certCount = profile.certifications.length;

const pills = [
  'Kubernetes & GitOps',
  'Netskope NewEdge',
  'CUDA / PyTorch',
  'Multi-Cloud IaC',
  `${certCount} Certifications`,
];

// Build dynamic pill SVG elements with deterministic monospace widths
let cursorX = 96;
const pillSvg = pills
  .map((label) => {
    const width = Math.round(label.length * 10.2 + 30);
    const x = cursorX;
    cursorX += width + 14;
    return `
      <rect x="${x}" y="382" width="${width}" height="40" rx="6" fill="${light.surface}" stroke="${light.divider}" stroke-width="1.5" />
      <text x="${x + width / 2}" y="407" text-anchor="middle" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="16" fill="${light.ink}">${escXml(label)}</text>
    `;
  })
  .join('');

const eyebrow = `${profile.identity.short_title.toUpperCase()}  ·  ${yearsBucket}+ YEARS`;
const subtitle = `Architecting resilient systems — from bare metal to global edge & AI.`;
const footerRight = `github.com/${profile.identity.links.github_handle}  ·  linkedin.com/in/${profile.identity.links.linkedin_handle}`;

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${light.canvas}" />
  <rect x="48" y="48" width="1104" height="534" fill="none" stroke="${light.divider}" stroke-width="2" />
  <rect x="48" y="48" width="1104" height="8" fill="${light.accent}" />

  <!-- Monogram badge -->
  <circle cx="123" cy="129" r="27" fill="${light.ink}" />
  <text x="123" y="136" text-anchor="middle" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="21" font-weight="700" fill="${light.canvas}">${escXml(profile.identity.monogram)}</text>

  <!-- Live dot + eyebrow -->
  <circle cx="176" cy="129" r="6" fill="#10B981" />
  <text x="196" y="135" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="17" fill="${light.muted}">${escXml(eyebrow)}</text>

  <!-- Main editorial title -->
  <text x="96" y="254" font-family="Georgia, 'DejaVu Serif', serif" font-size="68" font-weight="700" fill="${light.ink}">${escXml(profile.identity.full_name)}</text>

  <!-- Terracotta italic subtitle -->
  <text x="96" y="324" font-family="Georgia, 'DejaVu Serif', serif" font-size="30" font-style="italic" fill="${light.accent}">${escXml(subtitle)}</text>

  <!-- Capability pills -->
  ${pillSvg}

  <!-- Bottom hairline & links -->
  <line x1="96" y1="484" x2="1104" y2="484" stroke="${light.divider}" stroke-width="1.5" />
  <text x="96" y="534" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="22" font-weight="700" fill="${light.ink}">${escXml(profile.identity.links.website_display)}</text>
  <text x="1104" y="534" text-anchor="end" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="17" fill="${light.muted}">${escXml(footerRight)}</text>
</svg>`;

const resvg = new Resvg(svg, {
  fitTo: { mode: 'width', value: 1200 },
  font: { loadSystemFonts: true },
});
const pngData = resvg.render().asPng();

const outPath = path.join(ROOT_DIR, 'public', 'og-card.png');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, pngData);
console.log(`✔ Generated ${path.relative(ROOT_DIR, outPath)} (${pngData.length} bytes)`);
