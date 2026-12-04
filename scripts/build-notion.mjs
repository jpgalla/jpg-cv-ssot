import fs from 'node:fs';
import path from 'node:path';
import { loadProfile, ROOT_DIR } from './lib/load-profile.mjs';

const profile = loadProfile();
const outDir = path.join(ROOT_DIR, 'dist', 'notion');
fs.mkdirSync(outDir, { recursive: true });

const lines = [];

lines.push(`**${profile.identity.headline}**`);
lines.push('');
lines.push(
  `> 📍 ${profile.identity.location_badge} · ✉️ ${profile.identity.email} · 📱 ${profile.identity.phone_display}`
);
lines.push(
  `> 🌐 [Portfolio](${profile.identity.links.website}) · 📄 [CV PDF](${profile.identity.links.website}/cv.pdf) · 💻 [GitHub](${profile.identity.links.github}) · 🔗 [LinkedIn](${profile.identity.links.linkedin}) · 🔒 [SSOT Repo](https://github.com/jpgalla/jpg-cv-ssot)`
);
lines.push(`> _Synced from SSOT (\`data/profile.yaml\`) — Last updated: ${profile.meta.last_updated}_`);
lines.push('');

lines.push('---');
lines.push('');
lines.push('## Summary');
lines.push('');
for (const p of profile.summary.paragraphs) {
  lines.push(p);
  lines.push('');
}

lines.push('## Key Achievements');
lines.push('');
for (const ach of profile.key_achievements) {
  lines.push(`- **${ach.label}:** ${ach.text}`);
}
lines.push('');

lines.push('## Experience');
lines.push('');
for (const job of profile.experience) {
  lines.push(`### ${job.company} — ${job.role}`);
  lines.push(`_${job.location} | ${job.start_date} – ${job.end_date}_`);
  lines.push('');
  lines.push(job.summary);
  lines.push('');
  for (const h of job.highlights) {
    lines.push(`- **${h.label}:** ${h.text}`);
  }
  lines.push('');
}

lines.push('## Skills');
lines.push('');
for (const col of profile.skills.cv_columns) {
  for (const s of col) {
    lines.push(`- **${s.category}:** ${s.items}`);
  }
}
lines.push('');

lines.push('## Education');
lines.push('');
for (const edu of profile.education) {
  lines.push(`### ${edu.institution} (${edu.location})`);
  lines.push(`**${edu.degree}**`);
  lines.push('');
  for (const h of edu.highlights) {
    lines.push(`- **${h.label}:** ${h.text}`);
  }
  if (edu.thesis) {
    lines.push(
      `- **Bachelor Thesis:** [${edu.thesis.title}](${edu.thesis.url}). ${edu.thesis.description}`
    );
  }
  lines.push('');
}

lines.push(`## Certifications (${profile.certifications.length})`);
lines.push('');
lines.push('| Year | Certification | Issuer |');
lines.push('| :--- | :--- | :--- |');
for (const c of profile.certifications) {
  lines.push(`| ${c.year} | ${c.name} | ${c.issuer} |`);
}
lines.push('');

const outPath = path.join(outDir, 'cv_maestro.md');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`✔ Generated ${path.relative(ROOT_DIR, outPath)}`);
