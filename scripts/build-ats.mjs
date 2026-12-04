import fs from 'node:fs';
import path from 'node:path';
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { loadProfile, ROOT_DIR } from './lib/load-profile.mjs';

const profile = loadProfile();
const outDir = path.join(ROOT_DIR, 'dist', 'ats');
const publicDir = path.join(ROOT_DIR, 'public');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

const allSkillEntries = profile.skills.cv_columns.flat();
const includePhonePrivate = profile.privacy.show_phone_in_private_cv;
const includePhonePublic = profile.privacy.show_phone_on_web;

// =============================================================================
// 1. PLAIN TEXT ATS (.txt) — Zero special glyphs, linear reading order
// =============================================================================
function buildAtsTxt(withPhone = includePhonePrivate) {
  const sep = '='.repeat(78);
  const sub = '-'.repeat(78);
  const lines = [];

  lines.push(profile.identity.ascii_name.toUpperCase());
  lines.push(profile.identity.headline);
  lines.push(
    [
      `Location: ${profile.identity.location_badge}`,
      ...(withPhone ? [`Phone: ${profile.identity.phone_display}`] : []),
      `Email: ${profile.identity.email}`,
    ].join(' | ')
  );
  lines.push(
    [
      `Portfolio: ${profile.identity.links.website}`,
      `GitHub: ${profile.identity.links.github}`,
      `LinkedIn: ${profile.identity.links.linkedin}`,
    ].join(' | ')
  );
  lines.push(sep);
  lines.push('');

  lines.push('SUMMARY');
  lines.push(sub);
  for (const p of profile.summary.paragraphs) {
    lines.push(p);
    lines.push('');
  }

  lines.push('TECHNICAL SKILLS');
  lines.push(sub);
  for (const s of allSkillEntries) {
    lines.push(`- ${s.category}: ${s.items}`);
  }
  lines.push('');

  lines.push('KEY ACHIEVEMENTS');
  lines.push(sub);
  for (const a of profile.key_achievements) {
    lines.push(`- ${a.label}: ${a.text}`);
  }
  lines.push('');

  lines.push('WORK EXPERIENCE');
  lines.push(sub);
  for (const job of profile.experience) {
    lines.push(`${job.role} | ${job.company}`);
    lines.push(`${job.location} | ${job.start_date} - ${job.end_date}`);
    lines.push(job.summary);
    for (const h of job.highlights) {
      lines.push(`  * ${h.label}: ${h.text}`);
    }
    lines.push('');
  }

  lines.push('EDUCATION');
  lines.push(sub);
  for (const edu of profile.education) {
    lines.push(`${edu.degree} | ${edu.institution} (${edu.location})`);
    for (const h of edu.highlights) {
      lines.push(`  * ${h.label}: ${h.text}`);
    }
    if (edu.thesis) {
      lines.push(`  * Bachelor Thesis: "${edu.thesis.title}" (${edu.thesis.url}) - ${edu.thesis.description}`);
    }
    lines.push('');
  }

  lines.push('CERTIFICATIONS');
  lines.push(sub);
  for (const c of profile.certifications) {
    lines.push(`- ${c.name} | ${c.issuer} (${c.year})`);
  }
  lines.push('');

  return lines.join('\n');
}

// =============================================================================
// 2. LLM / AI RECRUITMENT AGENT MARKDOWN (_llm.md) — Semantic + YAML Frontmatter
// =============================================================================
function buildLlmMarkdown(withPhone = includePhonePrivate) {
  const lines = [];
  lines.push('---');
  lines.push(`name: "${profile.identity.full_name}"`);
  lines.push(`headline: "${profile.identity.headline}"`);
  lines.push(`version: "${profile.meta.version}"`);
  lines.push(`last_updated: "${profile.meta.last_updated}"`);
  lines.push(`location: "${profile.identity.location_badge}"`);
  lines.push(`experience_since: ${profile.meta.career_start_year}`);
  lines.push(`email: "${profile.identity.email}"`);
  if (withPhone) {
    lines.push(`phone: "${profile.identity.phone_display}"`);
  }
  lines.push(`website: "${profile.identity.links.website}"`);
  lines.push(`github: "${profile.identity.links.github}"`);
  lines.push(`linkedin: "${profile.identity.links.linkedin}"`);
  lines.push(`certifications_count: ${profile.certifications.length}`);
  lines.push('---');
  lines.push('');
  lines.push(`# ${profile.identity.full_name}`);
  lines.push(`**${profile.identity.headline}**`);
  lines.push('');
  lines.push('## Summary');
  for (const p of profile.summary.paragraphs) {
    lines.push('');
    lines.push(p);
  }
  lines.push('');
  lines.push('## Key Achievements');
  for (const a of profile.key_achievements) {
    lines.push(`- **${a.label}:** ${a.text}`);
  }
  lines.push('');
  lines.push('## Technical Skills');
  for (const s of allSkillEntries) {
    lines.push(`- **${s.category}:** ${s.items}`);
  }
  lines.push('');
  lines.push('## Work Experience');
  for (const job of profile.experience) {
    lines.push('');
    lines.push(`### ${job.role} — ${job.company} (${job.start_date} – ${job.end_date}, ${job.location})`);
    lines.push(job.summary);
    for (const h of job.highlights) {
      lines.push(`- **${h.label}:** ${h.text}`);
    }
  }
  lines.push('');
  lines.push('## Education');
  for (const edu of profile.education) {
    lines.push('');
    lines.push(`### ${edu.degree} — ${edu.institution} (${edu.location})`);
    for (const h of edu.highlights) {
      lines.push(`- **${h.label}:** ${h.text}`);
    }
    if (edu.thesis) {
      lines.push(
        `- **Bachelor Thesis:** [${edu.thesis.title}](${edu.thesis.url}) — ${edu.thesis.description}`
      );
    }
  }
  lines.push('');
  lines.push(`## Certifications (${profile.certifications.length})`);
  for (const c of profile.certifications) {
    lines.push(`- **${c.year}** — ${c.name} (${c.issuer})`);
  }
  lines.push('');
  return lines.join('\n');
}

// =============================================================================
// 3. JSON RESUME v1.0 (.json) — Standard Open Machine-Readable Schema
// =============================================================================
function buildJsonResume(withPhone = includePhonePrivate) {
  return {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: {
      name: profile.identity.full_name,
      label: profile.identity.headline,
      email: profile.identity.email,
      ...(withPhone ? { phone: profile.identity.phone_display } : {}),
      url: profile.identity.links.website,
      summary: profile.summary.paragraphs.join('\n\n'),
      location: {
        countryCode: 'ES',
        region: profile.identity.location,
      },
      profiles: [
        {
          network: 'GitHub',
          username: profile.identity.links.github_handle,
          url: profile.identity.links.github,
        },
        {
          network: 'LinkedIn',
          username: profile.identity.links.linkedin_handle,
          url: profile.identity.links.linkedin,
        },
      ],
    },
    work: profile.experience.map((job) => ({
      name: job.company,
      position: job.role,
      location: job.location,
      startDate: job.start_date,
      ...(job.end_date.toLowerCase() !== 'present' ? { endDate: job.end_date } : {}),
      summary: job.summary,
      highlights: job.highlights.map((h) => `${h.label}: ${h.text}`),
    })),
    education: profile.education.map((edu) => ({
      institution: edu.institution,
      studyType: edu.degree,
      area: edu.short_degree,
      courses: [
        ...edu.highlights.map((h) => `${h.label}: ${h.text}`),
        ...(edu.thesis ? [`Bachelor Thesis: ${edu.thesis.title} (${edu.thesis.url})`] : []),
      ],
    })),
    certificates: profile.certifications.map((c) => ({
      name: c.name,
      date: String(c.year),
      issuer: c.issuer,
    })),
    skills: allSkillEntries.map((s) => ({
      name: s.category,
      keywords: s.items
        .replace(/\.$/, '')
        .split(/,\s*/)
        .map((k) => k.trim())
        .filter(Boolean),
    })),
    projects: profile.dossiers.map((d) => ({
      name: d.drawer_title,
      description: d.context,
      highlights: [d.outcome, ...d.bullets],
      keywords: d.stack,
      ...(d.external_link ? { url: d.external_link.url } : {}),
    })),
    meta: {
      canonical: `${profile.identity.links.website}/cv.pdf`,
      version: profile.meta.version,
      lastModified: profile.meta.last_updated,
    },
  };
}

// =============================================================================
// 4. ATS WORD DOCUMENT (.docx) — Single-column OOXML with semantic styles
// =============================================================================
function sectionHeading(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 80 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 6, color: '333333', space: 2 },
    },
    children: [
      new TextRun({
        text: text.toUpperCase(),
        bold: true,
        size: 21,
        font: 'Calibri',
        color: '111111',
      }),
    ],
  });
}

function bulletItem(label, text) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 50 },
    children: [
      ...(label
        ? [new TextRun({ text: `${label}: `, bold: true, size: 20, font: 'Calibri', color: '111111' })]
        : []),
      new TextRun({ text, size: 20, font: 'Calibri', color: '222222' }),
    ],
  });
}

async function buildAtsDocx() {
  const children = [];

  // Header
  children.push(
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: profile.identity.full_name,
          bold: true,
          size: 34,
          font: 'Calibri',
          color: '111111',
        }),
      ],
    })
  );
  children.push(
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: profile.identity.headline,
          bold: true,
          size: 21,
          font: 'Calibri',
          color: '333333',
        }),
      ],
    })
  );
  children.push(
    new Paragraph({
      spacing: { after: 30 },
      children: [
        new TextRun({
          text: [
            profile.identity.location_badge,
            ...(includePhonePrivate ? [profile.identity.phone_display] : []),
            profile.identity.email,
          ].join('  |  '),
          size: 19,
          font: 'Calibri',
          color: '444444',
        }),
      ],
    })
  );
  children.push(
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: [
            profile.identity.links.website,
            profile.identity.links.github,
            profile.identity.links.linkedin,
          ].join('  |  '),
          size: 19,
          font: 'Calibri',
          color: '444444',
        }),
      ],
    })
  );

  // Summary
  children.push(sectionHeading('Summary'));
  for (const p of profile.summary.paragraphs) {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: p, size: 20, font: 'Calibri', color: '222222' })],
      })
    );
  }

  // Technical Skills
  children.push(sectionHeading('Technical Skills'));
  for (const s of allSkillEntries) {
    children.push(bulletItem(s.category, s.items));
  }

  // Key Achievements
  children.push(sectionHeading('Key Achievements'));
  for (const a of profile.key_achievements) {
    children.push(bulletItem(a.label, a.text));
  }

  // Work Experience
  children.push(sectionHeading('Work Experience'));
  for (const job of profile.experience) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 20 },
        children: [
          new TextRun({
            text: `${job.role} — ${job.company}`,
            bold: true,
            size: 21,
            font: 'Calibri',
            color: '111111',
          }),
        ],
      })
    );
    children.push(
      new Paragraph({
        spacing: { after: 50 },
        children: [
          new TextRun({
            text: `${job.location}  |  ${job.start_date} – ${job.end_date}`,
            italics: true,
            size: 19,
            font: 'Calibri',
            color: '555555',
          }),
        ],
      })
    );
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [new TextRun({ text: job.summary, size: 20, font: 'Calibri', color: '222222' })],
      })
    );
    for (const h of job.highlights) {
      children.push(bulletItem(h.label, h.text));
    }
  }

  // Education
  children.push(sectionHeading('Education'));
  for (const edu of profile.education) {
    children.push(
      new Paragraph({
        spacing: { before: 100, after: 30 },
        children: [
          new TextRun({
            text: `${edu.degree} — ${edu.institution} (${edu.location})`,
            bold: true,
            size: 20,
            font: 'Calibri',
            color: '111111',
          }),
        ],
      })
    );
    for (const h of edu.highlights) {
      children.push(bulletItem(h.label, h.text));
    }
    if (edu.thesis) {
      children.push(
        bulletItem(
          'Bachelor Thesis',
          `"${edu.thesis.title}" (${edu.thesis.url}). ${edu.thesis.description}`
        )
      );
    }
  }

  // Certifications
  children.push(sectionHeading('Certifications'));
  for (const c of profile.certifications) {
    children.push(bulletItem(null, `${c.name} — ${c.issuer} (${c.year})`));
  }

  const doc = new Document({
    creator: profile.identity.full_name,
    title: `${profile.identity.full_name} — Resume (ATS)`,
    description: profile.identity.headline,
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

// Write private ATS & AI-agent outputs (for GitHub Releases)
const txtPath = path.join(outDir, 'juan_perez_cv_ats.txt');
fs.writeFileSync(txtPath, buildAtsTxt(includePhonePrivate), 'utf8');
console.log(`✔ Generated ${path.relative(ROOT_DIR, txtPath)}`);

const llmPath = path.join(outDir, 'juan_perez_cv_llm.md');
fs.writeFileSync(llmPath, buildLlmMarkdown(includePhonePrivate), 'utf8');
console.log(`✔ Generated ${path.relative(ROOT_DIR, llmPath)}`);

const jsonPath = path.join(outDir, 'juan_perez_cv.json');
fs.writeFileSync(jsonPath, JSON.stringify(buildJsonResume(includePhonePrivate), null, 2), 'utf8');
console.log(`✔ Generated ${path.relative(ROOT_DIR, jsonPath)}`);

const docxPath = path.join(outDir, 'juan_perez_cv_ats.docx');
const docxBuffer = await buildAtsDocx();
fs.writeFileSync(docxPath, docxBuffer);
console.log(`✔ Generated ${path.relative(ROOT_DIR, docxPath)}`);

// Write public AI-discoverable outputs (respecting privacy.show_phone_on_web)
const publicLlmsPath = path.join(publicDir, 'llms.txt');
fs.writeFileSync(publicLlmsPath, buildLlmMarkdown(includePhonePublic), 'utf8');
console.log(`✔ Generated ${path.relative(ROOT_DIR, publicLlmsPath)}`);

const publicJsonPath = path.join(publicDir, 'cv.json');
fs.writeFileSync(publicJsonPath, JSON.stringify(buildJsonResume(includePhonePublic), null, 2), 'utf8');
console.log(`✔ Generated ${path.relative(ROOT_DIR, publicJsonPath)}`);
