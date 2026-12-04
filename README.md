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
└─────────────────────┘        │  jpgalla.github.io      │      │    (Copy-ready + Diff) │
                               └─────────────────────────┘      └────────────────────────┘
```

---

## Channels Managed

1. **Editorial Portfolio Website (`https://jpgalla.github.io/`)**
   - Built with **Astro 5 + Tailwind CSS v4** using the unified *Atelier Terracotta* palette (`#FAF9F5` / `#C85A28` light, `#0E0E0D` / `#E28052` dark).
   - 100% data-driven from `data/profile.yaml`: Hero, Interactive Architect's Prompt Bar, Bento Grid Dossiers + Slide-Over Drawer, Career Ledger accordion, filterable Technical Matrix, Education (with UOC thesis link), and dynamically counted Certifications.
   - Deployed automatically to the public `jpgalla/jpgalla.github.io` repository on every push to `main`.
2. **LaTeX CV & Compiled PDFs**
   - Rendered from `templates/cv.tex.njk` with shared theme colors and automatic LaTeX escaping.
   - Produces two variants:
     - `dist/cv/juan_perez_cv_private.pdf` — full private CV (includes phone number).
     - `dist/cv/juan_perez_cv_public.pdf` — privacy-filtered CV (omits phone by default) automatically bundled as `https://jpgalla.github.io/cv.pdf`.
3. **Notion (`CV Maestro`)**
   - Generates clean Notion-compatible Markdown at `dist/notion/cv_maestro.md`.
   - Syncable directly via **Antigravity Notion MCP** (zero extra tokens) or automatically in **GitHub Actions** via `NOTION_TOKEN`.
4. **LinkedIn (Safe, Semi-Automated Diff Sync)**
   - LinkedIn does not provide a public write API for personal profiles, and browser automation violates LinkedIn Terms of Service.
   - Generates `dist/linkedin/linkedin_sync.md` with **character-limit validation** (`Headline ≤ 220`, `About ≤ 2,600`, `Experience ≤ 2,000`) and an **incremental diff** against `state/linkedin_synced.json` so you only copy-paste sections that actually changed.

---

## Prerequisites & Local Setup

- **Node.js 22+** (tested on Node 24)
- **LaTeX compiler** (optional for web-only work; required for local PDF compilation): `tectonic`, `pdflatex` (MiKTeX / TeX Live), or `xelatex` on `PATH`.

Install dependencies:

```bash
npm install
```

> **Windows PowerShell note:** If PowerShell blocks `npm.ps1` due to execution policy, use `npm.cmd` instead of `npm` (for example `npm.cmd run build:all`).

---

## Command Reference

| Command | Description |
|---|---|
| `npm run validate` | Validates `data/profile.yaml` against the Zod schema and enforces LinkedIn character limits. |
| `npm run build:latex` | Renders private & public `.tex` files, compiles both PDFs, and copies the public PDF to `public/cv.pdf`. |
| `npm run build:latex:tex-only` | Renders `.tex` files without invoking a LaTeX compiler. |
| `npm run build:notion` | Generates `dist/notion/cv_maestro.md`. |
| `npm run sync:notion` | Pushes `dist/notion/cv_maestro.md` to Notion via API (requires `NOTION_TOKEN` env var). |
| `npm run build:linkedin` | Generates `dist/linkedin/linkedin_sync.md` and `dist/linkedin/linkedin_projection.json` with incremental diff. |
| `npm run linkedin:mark-synced` | Saves the current LinkedIn projection to `state/linkedin_synced.json` as the new synced baseline. |
| `npm run dev` | Starts local Astro dev server (`http://localhost:4321`) for live preview. |
| `npm run build:web` | Builds static portfolio into `dist/web/`. |
| `npm run build:all` | Runs the complete pipeline: `validate` → `build:latex` → `build:notion` → `build:linkedin` → `build:web`. |

---

## Day-to-Day Update Workflow

1. Edit **`data/profile.yaml`** (and update `meta.last_updated`).
2. Run the full build and validation locally:
   ```bash
   npm run build:all
   ```
3. Preview the updated portfolio locally (optional):
   ```bash
   npm run dev
   ```
4. Commit and push to `main`:
   ```bash
   git add data/profile.yaml
   git commit -m "chore(profile): update experience / certifications"
   git push origin main
   ```
5. GitHub Actions automatically:
   - Validates `data/profile.yaml`.
   - Compiles the updated public & private PDFs.
   - Builds the Astro site and deploys `dist/web/` (including `/cv.pdf`) to `jpgalla/jpgalla.github.io`.
   - Syncs Notion automatically if `NOTION_TOKEN` is configured.
   - Uploads `juan_perez_cv_private.pdf`, `cv_maestro.md`, and `linkedin_sync.md` as workflow artifacts.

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

## Privacy & Theme Configuration

Both privacy rules and editorial colors live in `data/profile.yaml`:

- **`privacy`**:
  - `show_phone_on_web`: `false` (hides phone from `jpgalla.github.io`)
  - `show_phone_in_public_cv`: `false` (hides phone from `jpgalla.github.io/cv.pdf`)
  - `show_phone_in_private_cv`: `true` (includes phone in `dist/cv/juan_perez_cv_private.pdf`)
- **`theme`**:
  - Changing `theme.light.accent` (default `#C85A28`) or canvas colors updates **both** the Astro portfolio and the compiled LaTeX PDF automatically.

---

## Repository Structure

```text
├── .github/workflows/
│   ├── mark-linkedin-synced.yml  # Auto-records LinkedIn baseline (issue close / 1-click)
│   └── sync-profile.yml          # CI/CD: validate -> PDF -> Astro -> deploy -> Notion -> LinkedIn issue
├── data/
│   └── profile.yaml           # ⭐ Single Source of Truth (edit only this file)
├── public/
│   ├── .nojekyll              # Ensures GitHub Pages serves _astro/ assets
│   ├── favicon.svg            # Monogram SVG favicon
│   └── robots.txt             # Search engine rules
├── scripts/
│   ├── lib/
│   │   ├── latex-escape.mjs   # Safe LaTeX escaping & hex formatting
│   │   └── load-profile.mjs   # YAML loader + Zod schema + LinkedIn limit checks
│   ├── build-latex.mjs        # Renders & compiles private + public LaTeX CVs
│   ├── build-linkedin.mjs     # Generates copy-ready LinkedIn pack + diff
│   ├── build-notion.mjs       # Generates Notion Markdown
│   ├── mark-linkedin-synced.mjs
│   ├── sync-notion.mjs        # Direct Notion API push
│   └── validate.mjs           # CLI validator
├── src/
│   ├── layouts/Layout.astro   # HTML shell, theme token injection, SEO & JSON-LD
│   ├── pages/index.astro      # Editorial portfolio (100% SSOT-driven)
│   └── styles/global.css      # Tailwind v4 + tactile transitions & motion
├── state/                     # Tracks last synced LinkedIn projection
├── templates/
│   └── cv.tex.njk             # Awesome-CV Terracotta Nunjucks -> LaTeX template
├── .env.example
├── .gitignore
├── astro.config.mjs
├── package.json
├── tsconfig.json
└── README.md
```
