import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { loadProfile, checkLinkedInLimits, ROOT_DIR } from '../scripts/lib/load-profile.mjs';
import { latexEscape, stripHash } from '../scripts/lib/latex-escape.mjs';
import { resolveBriefing } from '../scripts/lib/prompt-matcher.mjs';
import { countPdfPages } from '../scripts/lib/pdf-utils.mjs';

describe('latexEscape & stripHash', () => {
  it('escapes all LaTeX special characters and normalizes typographic punctuation', () => {
    assert.equal(latexEscape('50% & $100 #1 _a {b}'), '50\\% \\& \\$100 \\#1 \\_a \\{b\\}');
    assert.equal(latexEscape('2021–2025 — “AI Agents”'), "2021--2025 --- ``AI Agents''");
    assert.equal(latexEscape('a\\b ~ ^'), 'a\\textbackslash{}b \\textasciitilde{} \\textasciicircum{}');
    assert.equal(stripHash('#c85a28'), 'C85A28');
  });
});

describe('SSOT profile.yaml & enrichment', () => {
  const profile = loadProfile();

  it('derives unified skills into 3 CV columns and 4 web groups without duplication', () => {
    assert.equal(profile.skills.cv_columns.length, 3);
    for (const col of profile.skills.cv_columns) {
      assert.ok(col.length > 0);
    }
    assert.equal(profile.skills.web_groups.length, 4);
    for (const grp of profile.skills.web_groups) {
      assert.ok(grp.items.length > 0, `web_group "${grp.id}" should have derived items`);
    }
  });

  it('interpolates dynamic variables cleanly in briefings and fallback', () => {
    assert.ok(!profile.briefing_fallback.body.includes('{{'));
    assert.ok(profile.briefing_fallback.body.includes(`${profile.certifications.length} certifications`));
    for (const b of profile.briefings) {
      assert.ok(!b.body.includes('{{'), `Unresolved placeholder in briefing "${b.key}"`);
      assert.ok(!b.title.includes('{{'), `Unresolved placeholder in briefing title "${b.key}"`);
    }
  });

  it('uses HTTPS for UOC thesis links', () => {
    const uoc = profile.education.find((e) => e.thesis);
    assert.ok(uoc?.thesis?.url.startsWith('https://'), 'UOC thesis URL must use HTTPS');
    const aiDossier = profile.dossiers.find((d) => d.id === 'ai-security');
    assert.ok(aiDossier?.external_link?.url.startsWith('https://'));
  });

  it('respects all LinkedIn character limits and catches synthetic overflows', () => {
    assert.deepEqual(checkLinkedInLimits(profile), []);
    const broken = structuredClone(profile);
    broken.identity.headline = 'x'.repeat(221);
    assert.ok(checkLinkedInLimits(broken).length > 0);
  });
});

describe('Prompt Bar word-boundary matching', () => {
  const profile = loadProfile();

  it('avoids substring false positives like "ai" inside "email", "Spain", or "available"', () => {
    assert.equal(resolveBriefing('email', profile.briefings, profile.briefing_fallback).key, 'contact');
    assert.equal(resolveBriefing('available for remote work?', profile.briefings, profile.briefing_fallback).key, 'contact');
    assert.notEqual(resolveBriefing('Based in Spain', profile.briefings, profile.briefing_fallback).key, 'cuda');
  });

  it('routes domain queries accurately to their expected briefings', () => {
    assert.equal(resolveBriefing('How did he cut cloud costs by 50%?', profile.briefings, profile.briefing_fallback).key, 'cost');
    assert.equal(resolveBriefing('Tell me about CUDA and PyTorch clusters', profile.briefings, profile.briefing_fallback).key, 'cuda');
    assert.equal(resolveBriefing('Netskope NewEdge greenfield architecture', profile.briefings, profile.briefing_fallback).key, 'netskope');
    assert.equal(resolveBriefing('AI Agents in Offensive Security thesis', profile.briefings, profile.briefing_fallback).key, 'thesis');
    assert.equal(resolveBriefing('random unrelated bananas', profile.briefings, profile.briefing_fallback), profile.briefing_fallback);
  });
});

describe('Generated artifacts integrity (ATS, JSON Resume & PDF page guard)', () => {
  const profile = loadProfile();

  it('validates generated JSON Resume v1.0 structure', () => {
    const jsonPath = path.join(ROOT_DIR, 'dist', 'ats', 'juan_perez_cv.json');
    assert.ok(fs.existsSync(jsonPath), 'dist/ats/juan_perez_cv.json must exist (run npm run build:ats)');
    const resume = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    assert.equal(resume.basics.email, profile.identity.email);
    assert.equal(resume.work.length, profile.experience.length);
    assert.equal(resume.certificates.length, profile.certifications.length);
    assert.equal(resume.education.length, profile.education.length);
    assert.ok(resume.skills.length >= 8);
    assert.equal(resume.meta.version, profile.meta.version);
  });

  it('verifies all generated PDFs stay within meta.max_cv_pages', () => {
    for (const file of ['juan_perez_cv_private.pdf', 'juan_perez_cv_public.pdf', 'juan_perez_cv_ats.pdf']) {
      const pdfPath = path.join(ROOT_DIR, 'dist', 'cv', file);
      assert.ok(fs.existsSync(pdfPath), `${file} must exist`);
      const pages = countPdfPages(pdfPath);
      assert.ok(
        pages >= 1 && pages <= profile.meta.max_cv_pages,
        `${file} has ${pages} pages (expected 1..${profile.meta.max_cv_pages})`
      );
    }
  });

  it('verifies ATS PDF text extraction has zero icon-font garbage when pdftotext is installed', () => {
    const check = spawnSync('pdftotext', ['-v'], { stdio: 'ignore' });
    if (check.status !== 0) return; // Skip gracefully on hosts without poppler-utils
    const atsPdf = path.join(ROOT_DIR, 'dist', 'cv', 'juan_perez_cv_ats.pdf');
    const extracted = execFileSync('pdftotext', [atsPdf, '-'], { encoding: 'utf8' });
    assert.ok(!/[\uE000-\uF8FF]/.test(extracted), 'ATS PDF must not contain Private Use Area icon glyphs');
    assert.ok(extracted.includes(profile.identity.email));
    assert.ok(extracted.includes(profile.identity.links.website));
    for (const job of profile.experience) {
      assert.ok(extracted.includes(job.company), `ATS PDF missing company: ${job.company}`);
    }
  });
});
