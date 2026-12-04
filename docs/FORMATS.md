# Output Formats & ATS / AI Recruitment Strategy Guide

Every push to `main` generates **9 versioned CV artifacts** from `data/profile.yaml` and publishes them permanently to **GitHub Releases** under tag `v<meta.version>-<YYYY.MM.DD>` (auto-suffixed `.2`, `.3` if rebuilt multiple times on the same day).

---

## 1. Why One Format Is Not Enough

Modern hiring pipelines split into **three distinct consumers**, each with conflicting parsing mechanics:

1. **Human Readers (Hiring Managers, Staff/Principal Engineers, VPs, Direct Contacts):**
   - Value visual hierarchy, scannability, typography, and brand cohesion with `https://jpgalla.github.io/`.
   - **Editorial 2-page PDF** wins here.
2. **Legacy Enterprise ATS Parsers (Workday, Taleo, iCIMS, SuccessFactors, Bullhorn, Greenhouse, Lever):**
   - Often extract text via `pdftotext`, Apache Tika, or Sovren/Textkernel parsers.
   - **What breaks them in design-forward PDFs:**
     - **Multi-column tables** (e.g., 3-column skills, 2-column certifications) can be read horizontally across columns, garbling keywords.
     - **Icon fonts (`fontawesome5`)** use Unicode Private Use Area codepoints that extract as garbage symbols (`#`, `Ñ`, `§`, `ï`) directly next to your email/links.
     - **Non-standard headings** or decorative split headings can prevent section classifiers from detecting Experience or Education blocks.
   - **Single-column ATS PDF (`glyphtounicode` enabled, zero icons)** and **native `.docx`** achieve near-100% field extraction accuracy.
3. **AI Recruitment Agents & Automated Matching Pipelines (LLM Screeners, Sourcing Copilots, API-Driven Platforms):**
   - Consume either raw text/Markdown or structured JSON schemas.
   - **Structured Markdown with YAML frontmatter (`_llm.md`)** maximizes token signal-to-noise ratio for LLM evaluators, while **JSON Resume v1.0 (`.json`)** enables lossless programmatic ingestion.

---

## 2. Format Decision Matrix — When to Use Each File

| Artifact | Format | Phone? | Primary Audience | Exact Use Cases |
|---|---|---|---|---|
| **`juan_perez_cv_private.pdf`** | Editorial PDF (Terracotta, 2 pages) | Yes | **Humans** | Direct email introductions, hiring managers, referrals, recruiter calls you already trust, interviews. |
| **`juan_perez_cv_public.pdf`** | Editorial PDF (Terracotta, 2 pages) | No | **Public Web** | Automatically deployed to `https://jpgalla.github.io/cv.pdf`, LinkedIn *Featured*, GitHub bio, conference bios. |
| **`juan_perez_cv_ats.pdf`** | Single-column ATS PDF (white bg, no icons, `glyphtounicode`) | Yes | **Online Job Portals** | Workday, Greenhouse, Lever, Ashby, Taleo, iCIMS, SuccessFactors — any portal where you upload a PDF into an automated form. |
| **`juan_perez_cv_ats.docx`** | Native Word `.docx` (single-column, Calibri, semantic headings) | Yes | **Agencies & Legacy ATS** | Headhunters / staffing agencies (Bullhorn, Salesforce CRM) that request Word format, or portals known to parse `.docx` cleaner than `.pdf` (Taleo/Workday). |
| **`juan_perez_cv_ats.txt`** | Plain UTF-8 Text (linear, ASCII dividers) | Yes | **Textboxes & Raw Parsers** | Pasting into plain-text application fields, CLI/email bodies, or quick keyword-density checks against a job description. |
| **`juan_perez_cv_llm.md`** | Semantic Markdown + YAML frontmatter | Yes | **AI Recruitment Agents** | Feeding into LLM screening agents, AI career copilots, automated role-fit evaluators, or developer-first hiring platforms accepting Markdown. |
| **`juan_perez_cv.json`** | **JSON Resume v1.0** (`basics`, `work`, `education`, `certificates`, `skills`, `projects`) | Yes | **APIs & Structured Agents** | Machine-readable recruiting APIs, JSON Resume registries, portfolio/aggregator imports, and deterministic AI agent tool inputs. |
| **`juan_perez_cv_private.tex` / `_ats.tex`** | Reproducible LaTeX sources | Yes | **Archival / Rebuilds** | Long-term archival snapshot matching the exact release tag, or one-off manual TeX tweaks. |
| **`SHA256SUMS.txt`** | SHA-256 manifest | — | **Integrity Verification** | Cryptographic checksums for every file attached to the release. |

---

## 3. Quick Rule of Thumb

- **Sending to a person?** → `juan_perez_cv_private.pdf`
- **Posting publicly online?** → `https://jpgalla.github.io/cv.pdf` (`juan_perez_cv_public.pdf`)
- **Public AI discovery (no phone)?** → `https://jpgalla.github.io/llms.txt` and `https://jpgalla.github.io/cv.json` (auto-linked via `<link rel="alternate">` in HTML)
- **Uploading to a corporate job portal (Workday / Greenhouse / Lever / Taleo)?** → `juan_perez_cv_ats.pdf` (or `juan_perez_cv_ats.docx` if the portal asks for Word)
- **Recruiting agency asks for an editable CV?** → `juan_perez_cv_ats.docx`
- **Pasting into a plain-text form or quick prompt?** → `juan_perez_cv_ats.txt`
- **Interacting with an AI recruitment agent or LLM screener?** → `juan_perez_cv_llm.md` (narrative) or `juan_perez_cv.json` (structured schema)

---

## 4. Versioning & Release Lifecycle

- Set the logical CV version in `data/profile.yaml` under `meta.version` (e.g., `"2.0"`, bump to `"2.1"` or `"3.0"` on major career milestones).
- On every push to `main` (or manual `workflow_dispatch`), `.github/workflows/sync-profile.yml` automatically creates a permanent GitHub Release tagged:
  - **`v<meta.version>-<YYYY.MM.DD>`** (e.g., `v2.0-2026.12.04`)
  - If a release already exists for that version + UTC date, it appends an incremental revision: `v2.0-2026.12.04.2`, `v2.0-2026.12.04.3`, etc.
- GitHub Releases retain all attached files indefinitely without bloating the Git object database of `jpg-cv-ssot`.
