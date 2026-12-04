import fs from 'node:fs';
import path from 'node:path';
import { loadProfile, ROOT_DIR } from './lib/load-profile.mjs';

const profile = loadProfile();
const outDir = path.join(ROOT_DIR, 'dist', 'linkedin');
const statePath = path.join(ROOT_DIR, 'state', 'linkedin_synced.json');
fs.mkdirSync(outDir, { recursive: true });

// Build canonical LinkedIn projection
const projection = {
  headline: profile.identity.headline,
  about: [
    ...profile.summary.paragraphs,
    ['Key Impact:', ...profile.key_achievements.map((a) => `• ${a.label}: ${a.text}`)].join('\n'),
  ].join('\n\n'),
  experience: profile.experience.map((job) => ({
    id: job.id,
    company: job.company,
    role: job.role,
    period: `${job.start_date} – ${job.end_date}`,
    location: job.location,
    description: [
      job.summary,
      '',
      ...job.highlights.map((h) => `• ${h.label}: ${h.text}`),
    ].join('\n'),
  })),
  education: profile.education.map((edu) => ({
    institution: edu.institution,
    degree: edu.degree,
    description: [
      ...edu.highlights.map((h) => `${h.label}: ${h.text}`),
      ...(edu.thesis ? [`Bachelor Thesis: "${edu.thesis.title}" (${edu.thesis.url}) — ${edu.thesis.description}`] : []),
    ].join('\n'),
  })),
  certifications: profile.certifications.map((c) => `${c.year} | ${c.name} (${c.issuer})`),
  skills: profile.skills.web_groups.flatMap((g) => g.items),
};

fs.writeFileSync(
  path.join(outDir, 'linkedin_projection.json'),
  JSON.stringify(projection, null, 2),
  'utf8'
);

// Compare with last synced state (if any)
let prev = null;
if (fs.existsSync(statePath)) {
  prev = JSON.parse(fs.readFileSync(statePath, 'utf8'));
}

const changedSections = [];
if (!prev) {
  changedSections.push('Initial baseline (no prior LinkedIn sync recorded — run `npm run linkedin:mark-synced` once applied).');
} else {
  if (prev.headline !== projection.headline) changedSections.push('Headline');
  if (prev.about !== projection.about) changedSections.push('About');
  for (const job of projection.experience) {
    const oldJob = (prev.experience || []).find((j) => j.id === job.id);
    if (!oldJob) changedSections.push(`Experience (NEW): ${job.company}`);
    else if (JSON.stringify(oldJob) !== JSON.stringify(job)) changedSections.push(`Experience (UPDATED): ${job.company}`);
  }
  if (JSON.stringify(prev.education) !== JSON.stringify(projection.education)) changedSections.push('Education');
  if (JSON.stringify(prev.certifications) !== JSON.stringify(projection.certifications)) changedSections.push('Certifications');
  if (JSON.stringify(prev.skills) !== JSON.stringify(projection.skills)) changedSections.push('Skills');
}

const hasChanges = changedSections.length > 0;
fs.writeFileSync(
  path.join(outDir, 'linkedin_status.json'),
  JSON.stringify({ hasChanges, changedSections }, null, 2),
  'utf8'
);

const badge = (len, max) => (len <= max ? `✅ ${len}/${max} chars` : `⚠️ ${len}/${max} chars (OVER LIMIT)`);

const md = [];
md.push(`# LinkedIn Copy-Ready Sync Pack — ${profile.identity.full_name}`);
md.push(`_Generated from \`data/profile.yaml\` (${profile.meta.last_updated})_`);
md.push('');
md.push('## Sync Diff Status');
if (!hasChanges) {
  md.push('✅ **LinkedIn is 100% up to date with `profile.yaml`. No manual edits needed.**');
} else {
  md.push('The following sections differ from your last recorded LinkedIn sync:');
  for (const s of changedSections) md.push(`- [ ] ${s}`);
  md.push('');
  md.push(
    'After pasting the updated sections into LinkedIn, **close this issue as completed** (or run the **Mark LinkedIn Synced** workflow in GitHub Actions) to automatically commit `state/linkedin_synced.json`.'
  );
}
md.push('');
md.push('---');
md.push('');

md.push(`## 1. Headline (${badge(projection.headline.length, 220)})`);
md.push('```text');
md.push(projection.headline);
md.push('```');
md.push('');

md.push(`## 2. About (${badge(projection.about.length, 2600)})`);
md.push('```text');
md.push(projection.about);
md.push('```');
md.push('');

md.push('## 3. Experience');
for (const job of projection.experience) {
  md.push(`### ${job.company} — ${job.role} (${job.period} · ${job.location}) — ${badge(job.description.length, 2000)}`);
  md.push('```text');
  md.push(job.description);
  md.push('```');
  md.push('');
}

md.push('## 4. Education');
for (const edu of projection.education) {
  md.push(`### ${edu.institution} — ${edu.degree}`);
  md.push('```text');
  md.push(edu.description);
  md.push('```');
  md.push('');
}

md.push(`## 5. Licenses & Certifications (${projection.certifications.length})`);
for (const c of projection.certifications) {
  md.push(`- ${c}`);
}
md.push('');

md.push(`## 6. Skills (${projection.skills.length})`);
md.push(projection.skills.join(' · '));
md.push('');

md.push('## 7. Featured Media Reminder');
md.push(`- Portfolio URL: ${profile.identity.links.website}`);
md.push(`- Public CV PDF: ${profile.identity.links.website}/cv.pdf`);
md.push('');

const outPath = path.join(outDir, 'linkedin_sync.md');
fs.writeFileSync(outPath, md.join('\n'), 'utf8');
console.log(`✔ Generated ${path.relative(ROOT_DIR, outPath)} (${changedSections.length} pending change(s))`);
