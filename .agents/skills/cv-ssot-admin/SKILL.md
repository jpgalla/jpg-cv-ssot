---
name: cv-ssot-admin
description: >-
  Complete administrative and engineering runbook for managing the jpg-cv-ssot
  digital profile Single Source of Truth repository. Use this skill whenever the
  user asks to update CV or portfolio text, add/edit experience, skills,
  certifications, dossiers, or prompt briefings, change visual design, colors,
  or layout, add a blog, new page, or technical documentation, sync Notion or
  LinkedIn, troubleshoot CI/CD, or release a new version of jpgalla.github.io.
---

# `cv-ssot-admin` — Autonomous Administration Runbook

You are operating inside **`jpg-cv-ssot`**, a GitOps Single Source of Truth (SSOT) repository that generates and deploys:
- **Portfolio Website** (`https://jpgalla.github.io/`) via Astro 5 + Tailwind CSS v4
- **LaTeX CV PDFs** (private PDF with phone + public `/cv.pdf` without phone)
- **Notion (`CV Maestro`)** page `428e545e-1ddb-81e4-a230-ee3eaa522065`
- **LinkedIn** copy-ready diff pack via automated GitHub Issue (`linkedin-sync`) + 1-click baseline workflow

**Rule 0:** All code, comments, documentation, YAML content, and commit messages in this repository MUST remain in **English**. Never edit `dist/`, `public/cv.pdf`, or `jpgalla/jpgalla.github.io` directly.

> **Windows PowerShell tip:** If `npm` fails with an `ExecutionPolicy` error on `npm.ps1`, invoke `npm.cmd` instead (e.g., `npm.cmd run build:all`).

---

## Quick File Map

| Goal | File(s) to Edit |
|---|---|
| Edit profile text, roles, certs, skills, dossiers, briefings, theme colors, privacy | `data/profile.yaml` |
| Add new schema fields or adjust validation / LinkedIn limits | `scripts/lib/load-profile.mjs` |
| Modify web layout, sections, SEO/JSON-LD, theme CSS variables | `src/pages/index.astro`, `src/layouts/Layout.astro`, `src/styles/global.css` |
| Modify LaTeX CV typography, spacing, or sections | `templates/cv.tex.njk` (editorial) & `templates/cv-ats.tex.njk` (ATS) (delimiters: `<< >>`, `<% %>`) |
| Modify ATS / AI formats (DOCX, TXT, LLM MD, JSON Resume + `/llms.txt` & `/cv.json`) | `scripts/build-ats.mjs` |
| Modify dynamic OpenGraph card (`/og-card.png`) | `scripts/build-og.mjs` |
| Modify automated test suite (escaping, Prompt Bar, ATS `pdftotext`, privacy anti-leak) | `tests/pipeline.test.mjs` |
| Modify Notion Markdown formatting | `scripts/build-notion.mjs` |
| Modify LinkedIn export formatting or diff logic | `scripts/build-linkedin.mjs` |
| Modify CI/CD pipeline, GitHub Releases, or LinkedIn auto-baseline | `.github/workflows/sync-profile.yml`, `.github/workflows/mark-linkedin-synced.yml` |
| Deep architectural, format & backlog guides | `docs/ARCHITECTURE.md`, `docs/FORMATS.md`, `TODO.md` |

---

## Playbook 1: Update CV / Profile Content

Use this when the user asks to add a job, update bullets, add a certification, tweak summary/achievements, or update interactive dossiers/briefings.

1. Read `data/profile.yaml` (and check `scripts/lib/load-profile.mjs` if unsure of field names).
2. Edit `data/profile.yaml`:
   - **Bump `meta.last_updated`** to today's ISO date (`YYYY-MM-DD`), and bump `meta.version` (e.g., `"2.0"` → `"2.1"`) for notable CV milestones (controls the automatic GitHub Release tag `v<meta.version>-<YYYY.MM.DD>`).
   - Keep **data consistency** across related sections:
     - Adding a certification under `certifications[]`: set `vendor_group` to `gcp`, `aws`, or `sec` (web filter counts and 2-column LaTeX table rebalance automatically). Also check if `briefings[key="credentials"]` or `briefing_fallback` mentions the total certification count and update it if needed.
     - Adding/updating an experience entry under `experience[]`: ensure `default_open: true` is set only on the current/primary role; keep combined `summary + highlights` under 2,000 characters for LinkedIn compatibility.
     - Updating achievements: check both `key_achievements[]` (CV/Notion/LinkedIn) and `dossiers[]` (web Bento Grid + Drawer).
3. Run the full verification pipeline:
   ```bash
   npm run build:all
   ```
4. **Verify PDF pagination:** Check that `dist/cv/juan_perez_cv_public.pdf` and `dist/cv/juan_perez_cv_private.pdf` compile cleanly and remain on **2 pages** without awkward page breaks.
5. Proceed to **Playbook 5 (Release & Multi-Channel Sync)**.

---

## Playbook 2: Change Design, Colors, Typography, or Layout

Use this when the user asks to change brand colors, dark/light tokens, typography, card layouts, or LaTeX styling.

1. **Unified Brand Palette (`data/profile.yaml` → `theme`):**
   - Updating `theme.light.*` or `theme.dark.*` automatically updates **both** the Astro website (injected as CSS custom properties in `src/layouts/Layout.astro`) **and** the LaTeX CV (`\definecolor` in `templates/cv.tex.njk`).
   - Maintain WCAG AA contrast (especially `theme.dark.accent` on `theme.dark.canvas`).
2. **Website Layout & Interactivity:**
   - Global CSS, transitions, and Tailwind v4 `@theme` bindings: `src/styles/global.css`.
   - Page structure, components, and vanilla JS interactive behavior: `src/pages/index.astro`.
   - Head metadata, fonts, OpenGraph, JSON-LD, and no-FOUC theme script: `src/layouts/Layout.astro`.
3. **LaTeX CV Layout:**
   - Edit `templates/cv.tex.njk`.
   - **Critical:** Always use Nunjucks custom delimiters `<< variable >>` and `<% block %>` (never `{{ }}` / `{% %}`), and pipe plain text through `| tex` (`latexEscape`) so `%`, `&`, `_`, `#`, `$`, and Unicode dashes compile safely.
   - Remember `\cvsection{First}{Rest}` requires `\ ` (escaped space) if `Rest` begins with a word boundary (e.g., `\cvsection{Key}{\ Achievements}`).
4. Run `npm run build:all` and optionally preview locally with `npm run dev` before releasing.

---

## Playbook 3: Add a New Section to the Landing Page & CV

1. Add the new field schema to `ProfileSchema` in `scripts/lib/load-profile.mjs`.
2. Populate the new section in `data/profile.yaml`.
3. Render the section in `src/pages/index.astro` (and add a navigation anchor in `<nav>` if appropriate).
4. Decide with the user whether the section should also appear in:
   - LaTeX CV (`templates/cv.tex.njk`)
   - Notion (`scripts/build-notion.mjs`)
   - LinkedIn (`scripts/build-linkedin.mjs`)
5. Run `npm run build:all` and verify zero schema, LaTeX, or Astro errors.

---

## Playbook 4: Add a Blog, Technical Articles, or Architecture Docs to the Website

Use Astro Content Collections + MDX so writing scales cleanly without bloating `data/profile.yaml`:

1. Install MDX support:
   ```bash
   npm install @astrojs/mdx
   ```
   Add `import mdx from '@astrojs/mdx'` and `integrations: [mdx()]` in `astro.config.mjs`.
2. Create `src/content.config.ts` defining a typed `writing` (or `docs`) collection using Astro 5's `glob` loader (`base: './src/content/writing'`, `pattern: '**/*.{md,mdx}'`) with Zod frontmatter (`title`, `description`, `publishedAt`, `category`, `tags`, `draft`).
3. Add routes:
   - `src/pages/writing/index.astro` (list published entries, filterable by category/tag, reusing `Layout.astro` and `loadProfile()`).
   - `src/pages/writing/[id].astro` (static article renderer using `getStaticPaths()` + `render(entry)`).
4. Add a `Writing` (or `Docs`) link to `<nav>` in `src/pages/index.astro` (and create a reusable `Nav.astro` / `Footer.astro` component if shared across pages).
5. Create initial `.mdx` article(s) in `src/content/writing/`, run `npm run build:all`, and verify static HTML routes exist under `dist/web/writing/`.

---

## Playbook 5: Release a New Version & Sync All 4 Channels

Follow this exact checklist whenever publishing changes:

1. **Local Verification:**
   ```bash
   npm run build:all
   npm test
   ```
   Confirm exit code 0 across `validate`, `build:latex` (including 2-page PDF guard), `build:ats`, `build:notion`, `build:linkedin`, `build:web`, and all unit/ATS tests.
2. **Inspect Git Diff:**
   ```bash
   git status
   git diff --stat
   ```
   Ensure no secrets, `.env` files, or generated `dist/` artifacts are staged.
3. **Create a Feature Branch & Open a Pull Request (NEVER push directly to `main`):**
   ```bash
   git checkout -b <type>/<short-slug>
   git add <changed-files>
   git commit -m "<conventional-commit-message>"
   git push -u origin <type>/<short-slug>
   gh pr create --base main --title "<title>" --body "<summary>"
   ```
4. **Verify PR Checks & Merge:**
   - Every PR triggers `Sync Digital Profile` in **verification-only mode** (runs `validate`, Tectonic 2-page PDF build, ATS/AI build, dynamic OG render, Astro build, and `npm test` including `pdftotext` + privacy anti-leak checks — without deploying to production).
   - Once the PR check is green and reviewed, merge the PR to `main` to trigger production deployment (`jpgalla.github.io`, versioned GitHub Release, and LinkedIn Issue).
5. **Sync Notion (`CV Maestro`):**
   - **If Notion MCP is available in your agent harness:** read `dist/notion/cv_maestro.md` and call `API-update-page-markdown` on page ID `428e545e-1ddb-81e4-a230-ee3eaa522065` with `type: "replace_content"` and `replace_content: { new_str: <file contents> }`.
   - **If `NOTION_TOKEN` is configured in GitHub Secrets:** CI syncs Notion automatically via `npm run sync:notion`.
6. **Report to the User:**
   - Share live links (`https://jpgalla.github.io/`, `https://jpgalla.github.io/cv.pdf`).
   - Confirm Notion sync status.
   - If a `linkedin-sync` GitHub Issue was opened/updated, provide its URL (`gh issue list --repo jpgalla/jpg-cv-ssot --label linkedin-sync`) and remind the user to copy-paste the flagged sections into LinkedIn and **close the issue as completed** (which automatically commits `state/linkedin_synced.json` via `mark-linkedin-synced.yml`).

---

## Playbook 6: Troubleshooting Known Pitfalls

| Symptom | Cause | Fix |
|---|---|---|
| `npm.ps1 cannot be loaded` on Windows | PowerShell ExecutionPolicy | Use `npm.cmd` instead of `npm`. |
| `Template render error: unknown block tag` in `build-latex.mjs` | Standard `{% %}` syntax collided with LaTeX `{%` | Keep custom Nunjucks tags (`<< >>`, `<% %>`) in `scripts/build-latex.mjs` and `templates/cv.tex.njk`. |
| `ENOENT: .../dist/data/profile.yaml` during `astro build` | `import.meta.url` points inside Vite bundle | Keep `findRootDir()` checking `process.cwd()` first in `scripts/lib/load-profile.mjs`. |
| GitHub Actions `startup_failure` (0s) | `secrets.*` referenced inside step `if:` | Bind booleans in job-level `env:` (`HAS_SECRET: ${{ secrets.X != '' }}`) and check `if: env.HAS_SECRET == 'true'`. |
| `npm ci` fails on Ubuntu CI with `chokidar` / `@tailwindcss/oxide` errors | Lockfile generated on Windows vs Linux optional native binaries | Keep `node-version: 24` and `npm install --no-audit --no-fund` in workflows. |
| `pdflatex` fails immediately on Ubuntu CI | Missing apt package with `--no-install-recommends` | Ensure `lmodern` and `texlive-plain-generic` remain in `sync-profile.yml` `apt-get install`. |
| LinkedIn limit warning fails `npm run validate` | Headline > 220, About > 2,600, or Experience > 2,000 chars | Tighten prose in `data/profile.yaml` until `npm run validate` passes. |
