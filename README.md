# Digital Profile — Single Source of Truth (`jpg-cv-ssot`)

Private GitOps repository acting as the **Single Source of Truth (SSOT)** for Juan Pérez Gallardo's digital presence. Every edit is made once in [`data/profile.yaml`](data/profile.yaml) and deterministically propagates across all four channels:

```text
                       ┌──────────────────────────────────────────┐
                       │    SSOT: data/profile.yaml (Private)     │
                       │  Content · Privacy Flags · Theme Tokens  │
                       └────────────────────┬─────────────────────┘
                                            │
                            npm run build:all / GitHub Actions
           ┌────────────────────────────────┼────────────────────────────────┐
           ▼                                ▼                                ▼
┌─────────────────────┐        ┌─────────────────────────┐      ┌────────────────────────┐
│  LaTeX CV & PDFs    │        │  Astro Editorial Web    │      │  Notion & LinkedIn     │
│  templates/cv.tex   │        │  Tailwind v4 + Tokens   │      │  • dist/notion/*.md    │
│  • private.pdf      │──cv.pdf─►  dist/web/             │      │    (MCP or Notion API) │
│  • public.pdf       │        │          ↓              │      │  • dist/linkedin/*.md  │
└─────────────────────┘        │  jpgalla.github.io      │      │    (Issue + 1-click)   │
                               └─────────────────────────┘      └────────────────────────┘
```

- **Output formats & ATS / AI recruitment guide:** [`docs/FORMATS.md`](docs/FORMATS.md)
- **Low-level system design & diagrams:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **AI Agent Harness Instructions & Skill:** [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md), and [`.agents/skills/cv-ssot-admin/SKILL.md`](.agents/skills/cv-ssot-admin/SKILL.md) (compatible with **Antigravity (`agy`)**, **OpenCode**, and **Claude Code**)

---

## Channels & Artifact Storage Model

| Channel | Source / Generator | Where Outputs Are Stored |
|---|---|---|
| **Private SSOT (`jpg-cv-ssot`)** | `data/profile.yaml`, `templates/`, `src/`, `scripts/` | Versioned in Git (`main`). Generated `dist/` and `public/cv.pdf` are **gitignored** to avoid binary PDF bloat. |
| **Versioned GitHub Releases** | `sync-profile.yml` (`v<version>-<YYYY.MM.DD>`) | **Permanently archived** in private `jpg-cv-ssot` Releases: Editorial PDFs (private & public), ATS PDF, ATS `.docx`, ATS `.txt`, LLM Markdown (`_llm.md`), JSON Resume v1.0 (`.json`), `.tex` sources, and `SHA256SUMS.txt`. |
| **Public Web (`jpgalla.github.io`)** | Astro 5 + Tailwind v4 (`dist/web/`) | Deployed automatically to `jpgalla/jpgalla.github.io` (`main`) — `index.html`, compiled CSS, `/cv.pdf` (public), `/llms.txt`, `/cv.json` (public JSON Resume), and dynamic `/og-card.png`. |
| **Notion (`CV Maestro`)** | `scripts/build-notion.mjs` → `dist/notion/cv_maestro.md` | Pushed live to Notion page `428e545e-1ddb-81e4-a230-ee3eaa522065` via Antigravity Notion MCP or optional CI `NOTION_TOKEN`. |
| **LinkedIn** | `scripts/build-linkedin.mjs` → `dist/linkedin/linkedin_sync.md` | Published automatically into a `linkedin-sync` GitHub Issue; synced baseline stored in `state/linkedin_synced.json`. |

See [`docs/FORMATS.md`](docs/FORMATS.md) for the complete decision guide on **when to use each CV format** (Human Editorial PDF vs. ATS PDF vs. Word `.docx` vs. `.txt` vs. LLM Markdown vs. JSON Resume).

---

## Prerequisites & Local Setup

- **Node.js 24+**
- **LaTeX compiler** (optional for web-only work; required for local PDF compilation): `tectonic`, `pdflatex` (MiKTeX / TeX Live), or `xelatex` on `PATH`.

Install dependencies:

```bash
npm install
```

> **Windows PowerShell note:** If PowerShell blocks `npm.ps1` due to execution policy, use `npm.cmd` instead of `npm` (e.g., `npm.cmd run build:all`).

---

## Command Reference

| Command | Description |
|---|---|
| `npm run validate` | Validates `data/profile.yaml` against the Zod schema and enforces LinkedIn character limits. |
| `npm test` | Runs automated test suite (`latexEscape`, unified skills, Prompt Bar matching, JSON Resume v1.0, 2-page PDF guard, `pdftotext` ATS check). |
| `npm run build:latex` | Renders private, public, and ATS `.tex` files, compiles all 3 PDFs (enforcing `meta.max_cv_pages`), and copies the public PDF to `public/cv.pdf`. |
| `npm run build:latex:tex-only` | Renders `.tex` files without invoking a LaTeX compiler. |
| `npm run build:ats` | Generates private ATS/AI formats (`docx`, `txt`, `llm.md`, `json`) plus public `public/llms.txt` & `public/cv.json` (no phone). |
| `npm run build:og` | Dynamically renders `public/og-card.png` (1200×630) from `data/profile.yaml` via `@resvg/resvg-js`. |
| `npm run build:notion` | Generates `dist/notion/cv_maestro.md`. |
| `npm run sync:notion` | Pushes `dist/notion/cv_maestro.md` to Notion via API (requires `NOTION_TOKEN` env var). |
| `npm run build:linkedin` | Generates `dist/linkedin/linkedin_sync.md`, `linkedin_projection.json`, and `linkedin_status.json`. |
| `npm run linkedin:mark-synced` | Saves the current LinkedIn projection to `state/linkedin_synced.json` as the new synced baseline. |
| `npm run dev` | Starts local Astro dev server (`http://localhost:4321`) for live preview. |
| `npm run build:web` | Builds static portfolio into `dist/web/`. |
| `npm run build:all` | Runs the complete pipeline: `validate` → `build:latex` → `build:ats` → `build:notion` → `build:linkedin` → `build:web`. |

---

## Content Editing & Extension Guide

### 1. Editing Existing Profile Content

All day-to-day edits happen in **`data/profile.yaml`**:

- **Experience:** Add or update entries under `experience[]` (`company`, `role`, `location`, `start_date`, `end_date`, `summary`, `highlights[]`). Set `default_open: true` on the role you want expanded by default in the web Career Ledger.
- **Certifications:** Add entries under `certifications[]` with `vendor_group` (`gcp`, `aws`, or `sec`). Website filter counters (`All`, `Google Cloud`, `AWS`, `Security & Net`) and the 2-column LaTeX table rebalance automatically.
- **Editorial Dossiers (Bento Grid + Drawer):** Edit `dossiers[]` (`col_span: 5 | 7 | 6 | 12`, `metric`, `drawer_title`, `outcome`, `bullets`, `stack`, optional `external_link`).
- **Architect's Prompt Bar:** Edit `briefings[]` (`keywords[]`, `pill_label`, `title`, `body`, `tags[]`, optional `link`). Entries with `pill_label` appear as quick-click pills below the prompt bar.
- **Theme & Privacy:** Edit `theme.light` / `theme.dark` (propagates to **both** Web and LaTeX) or toggle `privacy.show_phone_*`.
- **Metadata:** Bump `meta.last_updated` (`YYYY-MM-DD`).

After editing, run `npm run build:all` locally to verify schema validation, LinkedIn limits, PDF layout (2 pages), and Astro compilation, then commit and push to `main`.

### 2. Adding a New Section to the Landing Page & CV

1. **Extend the schema** in `scripts/lib/load-profile.mjs` (add the new field to `ProfileSchema` with Zod types).
2. **Add the data** to `data/profile.yaml`.
3. **Render on the web** in `src/pages/index.astro` (and add a nav anchor in `<nav>` if desired).
4. **Render in LaTeX / Notion / LinkedIn (optional):**
   - LaTeX: add a `\cvsection{...}{...}` block in `templates/cv.tex.njk` (remember Nunjucks uses `<< >>` and `<% %>` delimiters to avoid LaTeX `{}`/`%` collisions).
   - Notion: add a Markdown section in `scripts/build-notion.mjs`.
   - LinkedIn: add projection fields in `scripts/build-linkedin.mjs` if relevant.
5. Run `npm run build:all` and verify all outputs.

### 3. Adding a Blog, Articles, or Technical Documents (Astro Content Collections + MDX)

Because the website runs on **Astro 5**, adding a blog or technical architecture notes requires zero changes to the SSOT pipeline:

1. **Install MDX support:**
   ```bash
   npm install @astrojs/mdx
   ```
   Register `mdx()` in `astro.config.mjs` (`integrations: [mdx()]`).
2. **Define typed content collections** in `src/content.config.ts`:
   ```ts
   import { defineCollection, z } from 'astro:content';
   import { glob } from 'astro/loaders';

   const writing = defineCollection({
     loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/writing' }),
     schema: z.object({
       title: z.string(),
       description: z.string(),
       publishedAt: z.coerce.date(),
       category: z.enum(['article', 'architecture', 'runbook', 'rfc']),
       tags: z.array(z.string()).default([]),
       draft: z.boolean().default(false),
     }),
   });

   export const collections = { writing };
   ```
3. **Create Markdown/MDX documents** under `src/content/writing/` (e.g. `src/content/writing/zero-downtime-gitops-migration.mdx`) or a separate `src/content/docs/` collection for long-form technical docs.
4. **Add routes:**
   - `src/pages/writing/index.astro` — index listing all published posts/docs filtered by `draft !== true`, reusing `src/layouts/Layout.astro` and the shared *Atelier Terracotta* tokens.
   - `src/pages/writing/[id].astro` — article/doc reader page using `getStaticPaths()` and `render(entry)`.
5. **Link from the navbar** in `src/pages/index.astro` (`<a href="/writing">Writing</a>`).
6. **Ensure CI watches the new folder:** `src/**` is already included in `.github/workflows/sync-profile.yml` `on.push.paths`, so pushing a new `.mdx` post automatically rebuilds and deploys `jpgalla.github.io/writing/...`.

---

## How to Update LinkedIn (Zero-CLI Workflow)

Whenever you edit `data/profile.yaml` and push to `main`:

1. **Open the automatically created GitHub Issue** labeled `linkedin-sync` in `jpgalla/jpg-cv-ssot` (created/updated automatically by `sync-profile.yml` whenever LinkedIn-relevant sections change).
   - The issue body contains the full copy-ready `dist/linkedin/linkedin_sync.md` pack, with a **Sync Diff Status** checklist at the top and live character counters (`✅ 71/220 chars`, `✅ 1577/2600 chars`, etc.).
2. **Copy and paste only the changed sections into LinkedIn:**
   - **Headline:** Profile header → Edit intro → *Headline*.
   - **About:** *About* section → Edit.
   - **Experience:** Edit only the specific roles flagged as `NEW` or `UPDATED`.
   - **Education / Licenses & Certifications / Skills:** Add any new items listed.
   - **Featured (optional):** Link `https://jpgalla.github.io/cv.pdf` or upload the newly compiled public PDF.
3. **Mark LinkedIn as synced (1 click, no CLI needed):**
   - **Close the `linkedin-sync` issue as completed** — this automatically triggers [`.github/workflows/mark-linkedin-synced.yml`](.github/workflows/mark-linkedin-synced.yml), which updates and commits `state/linkedin_synced.json` on `main`.
   - Alternatively, go to **Actions → Mark LinkedIn Synced → Run workflow** (this also commits `state/linkedin_synced.json` and closes any open `linkedin-sync` issue).
   - *(Local CLI fallback, if preferred: `npm run linkedin:mark-synced` and commit `state/linkedin_synced.json`.)*

---

## How to Sync Notion (`CV Maestro`)

Two supported modes (use either or both):

### Mode A — Direct via Antigravity Notion MCP (No Extra Tokens)
1. Ensure the Notion page (`CV Maestro — Juan Pérez Gallardo`, ID `428e545e-1ddb-81e4-a230-ee3eaa522065`) is shared with the **Antigravity** integration (`⋯ → Connections → Antigravity`).
2. After running `npm run build:notion`, ask Antigravity to sync `dist/notion/cv_maestro.md` to Notion.

### Mode B — Unattended via GitHub Actions (Optional)
1. Create or reuse a Notion Internal Integration token with read/update content access to the `CV Maestro` page.
2. Add `NOTION_TOKEN` (and optionally `NOTION_PAGE_ID`) to `jpg-cv-ssot` repository secrets.
3. Every push to `main` automatically runs `npm run sync:notion`.

---

## GitHub Actions Setup (One-Time Configuration)

In **`jpgalla/jpg-cv-ssot` → Settings → Secrets and variables → Actions**, add:

| Secret | Required | How to Create |
|---|---|---|
| `PAGES_DEPLOY_TOKEN` | **Yes** | GitHub → *Settings → Developer settings → Personal access tokens → Fine-grained tokens* → select **Only select repositories: `jpgalla/jpgalla.github.io`** → Repository permissions: **Contents: Read and write**. |
| `NOTION_TOKEN` | Optional | Notion Internal Integration secret (only needed for unattended CI Notion sync). |
| `NOTION_PAGE_ID` | Optional | Defaults to `428e545e-1ddb-81e4-a230-ee3eaa522065`. |

---

## Planned Improvements / TO-DO

See [`TODO.md`](TODO.md) for the tracked backlog of optional enhancements, future extensions (blog/MDX, role-tailored CV variants, clickable `.docx` hyperlinks, external link checker), and pending manual actions.

---

## Repository Structure

```text
├── .agents/skills/cv-ssot-admin/
│   └── SKILL.md                  # Canonical AI agent skill (Antigravity, OpenCode, Codex)
├── .claude/skills/cv-ssot-admin/
│   └── SKILL.md                  # Claude Code skill entrypoint
├── .github/workflows/
│   ├── mark-linkedin-synced.yml  # Auto-records LinkedIn baseline (with PR fallback for protected main)
│   └── sync-profile.yml          # CI/CD: PR verification + main deploy, deduped Releases & LinkedIn issue
├── data/
│   └── profile.yaml              # ⭐ Single Source of Truth (edit only this file)
├── docs/
│   ├── ARCHITECTURE.md           # Low-level architecture, component specs, Ruleset & sequence flows
│   └── FORMATS.md                # ATS, AI recruitment agent & human CV format decision guide
├── public/
│   ├── .nojekyll                 # Ensures GitHub Pages serves _astro/ assets
│   ├── favicon.svg               # Monogram SVG favicon
│   └── robots.txt                # Search engine rules
├── scripts/
│   ├── lib/
│   │   ├── latex-escape.mjs      # Single-pass LaTeX escaping & hex formatting
│   │   ├── load-profile.mjs      # YAML loader + Zod schema + unified skills + LinkedIn limit checks
│   │   ├── pdf-utils.mjs         # Cross-engine PDF page counter (Tectonic/pdflatex/xelatex)
│   │   └── prompt-matcher.mjs    # Word-boundary & specificity scoring for Prompt Bar
│   ├── build-ats.mjs             # Generates DOCX, TXT, LLM MD, JSON Resume + public /llms.txt & /cv.json
│   ├── build-latex.mjs           # Renders & compiles private, public & ATS PDFs (2-page guard)
│   ├── build-linkedin.mjs        # Generates copy-ready LinkedIn pack + diff status
│   ├── build-notion.mjs          # Generates Notion Markdown
│   ├── build-og.mjs              # Dynamically renders public/og-card.png via @resvg/resvg-js
│   ├── mark-linkedin-synced.mjs  # Snapshots LinkedIn baseline into state/
│   ├── sync-notion.mjs           # Optional direct Notion API push
│   └── validate.mjs              # CLI validator
├── src/
│   ├── layouts/Layout.astro      # HTML shell, theme tokens, SEO/OG, JSON-LD & AI discovery links
│   ├── pages/index.astro         # Editorial portfolio (100% SSOT-driven, accessible Drawer)
│   └── styles/global.css         # Tailwind v4 + tactile transitions & motion
├── state/
│   └── linkedin_synced.json      # Tracks last synced LinkedIn projection (managed via CI)
├── templates/
│   ├── cv-ats.tex.njk            # Single-column ATS LaTeX template (no icons, glyphtounicode)
│   └── cv.tex.njk                # Awesome-CV Terracotta Nunjucks -> LaTeX template
├── tests/
│   └── pipeline.test.mjs         # Automated suite: escaping, skills, Prompt Bar, ATS pdftotext & privacy anti-leak
├── AGENTS.md                     # Universal agent rules (Antigravity / OpenCode / Codex)
├── CLAUDE.md                     # Claude Code rules entrypoint
├── TODO.md                       # Tracked backlog & future improvements
├── astro.config.mjs
├── package.json
├── tsconfig.json
└── README.md
```
