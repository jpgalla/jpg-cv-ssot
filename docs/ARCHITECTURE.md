# Low-Level Architecture — `jpg-cv-ssot`

This document details the software stack, internal components, data flows, storage boundaries, and security model behind the **Digital Profile Single Source of Truth (`jpg-cv-ssot`)** system.

---

## 1. Software Stack & Runtime Dependencies

| Layer | Software / Package | Version / Runtime | Role |
|---|---|---|---|
| **Runtime** | Node.js (ESM `"type": "module"`) | `24.x` (local & Ubuntu CI) | Unified execution runtime for validation, generators, tests, and web bundling. |
| **Schema & Parsing** | `js-yaml` + `zod` | `^4.1.0` / `^3.24.2` | Loads `data/profile.yaml`, derives unified skills & interpolated briefings, enforces strict typing and LinkedIn field limits. |
| **Static Site Generator** | `astro` | `^5.7.0` (`output: "static"`) | Compiles `src/pages/*.astro` at build time into zero-runtime-overhead HTML + static assets (`dist/web/`). |
| **Styling Engine** | `tailwindcss` + `@tailwindcss/vite` | `^4.1.0` | Build-time utility CSS compilation (~12 KB output) bound to CSS custom properties injected from `profile.yaml`. |
| **LaTeX Templating** | `nunjucks` | `^3.2.4` | Renders `templates/cv.tex.njk` (editorial) and `templates/cv-ats.tex.njk` (single-column ATS) with custom delimiters (`<< >>`, `<% %>`) to prevent LaTeX `{}` / `%` collisions. |
| **PDF Compilation** | **Tectonic** (CI, pinned `tectonic@0.17.0`, cached `~/.cache/Tectonic`) / `pdflatex` (local MiKTeX) | Static Linux musl binary / MiKTeX | Metric-identical output via `texgyreheros` + `lmroman10`, deterministic `SOURCE_DATE_EPOCH`, automated `meta.max_cv_pages` guard (2 pages), and `pdftotext` ATS verification. |
| **ATS & AI Format Engine** | `docx` + Node.js ESM (`build-ats.mjs`) | `^9.5.0` | Generates private `.docx`, `.txt`, `_llm.md`, `.json` (JSON Resume v1.0) for Releases, plus privacy-filtered public `public/llms.txt` & `public/cv.json`. |
| **Dynamic OG Image Renderer** | `@resvg/resvg-js` (`build-og.mjs`) | `^2.6.2` | Renders `public/og-card.png` (1200×630) dynamically from `data/profile.yaml` theme tokens, certification count, and career span using SVG + system/DejaVu fonts. |
| **Test Suite** | Node.js native test runner (`node --test`) | `tests/pipeline.test.mjs` | 13 automated tests verifying LaTeX escaping, unified skills, Prompt Bar word-boundary matching, JSON Resume v1.0, 2-page PDF limits, `pdftotext` ATS integrity, and zero-leak privacy checks. |
| **CI/CD & Releases** | GitHub Actions (`ubuntu-latest`) + `gh` CLI | Actions v4 / v7 | PR verification-only mode; on merge to `main`: deploys to GitHub Pages, publishes SHA-256 deduplicated GitHub Releases (`v<version>-<YYYY.MM.DD>`), and manages LinkedIn sync Issues. |
| **Cross-Repo Publisher** | `peaceiris/actions-gh-pages` | `@v4` | Pushes `dist/web/` to public `jpgalla/jpgalla.github.io` (`main`) using a narrowly scoped Fine-grained PAT. |
| **Notion Integration** | Notion REST API (`2025-09-03`) / Notion MCP | Native `fetch` / `API-update-page-markdown` | Idempotent full-page Markdown replacement (`type: "replace_content"`) on page `428e545e-1ddb-81e4-a230-ee3eaa522065` (on-demand via MCP or optional CI secret). |

---

## 2. System Topology & Artifact Storage Boundaries

```mermaid
flowchart LR
    subgraph Private["Private Repo: jpgalla/jpg-cv-ssot (Git · PR Ruleset)"]
        YAML["data/profile.yaml\n(SSOT + Theme + Privacy)"]
        TPL["templates/cv*.tex.njk"]
        ASTRO_SRC["src/ (Astro + Tailwind v4)"]
        SCRIPTS["scripts/*.mjs + tests/*.mjs"]
        STATE["state/linkedin_synced.json"]
    end

    subgraph CI["GitHub Actions Runner (ubuntu-latest · ~1m 40s)"]
        VAL["validate.mjs\n(Zod + LinkedIn limits)"]
        TEX["build-latex.mjs\n(Nunjucks + pinned Tectonic 0.17.0\n+ 2-page guard)"]
        ATS["build-ats.mjs\n(DOCX · TXT · LLM MD · JSON Resume)"]
        OG["build-og.mjs\n(@resvg/resvg-js OG card)"]
        LI_GEN["build-linkedin.mjs"]
        WEB_BUILD["astro build"]
        TESTS["npm test (13 checks)\npdftotext ATS + privacy anti-leak"]
    end

    subgraph Targets["External Targets (Push to main only; skipped on PR)"]
        PAGES["Public Repo: jpgalla/jpgalla.github.io\n(index.html · /cv.pdf · /llms.txt\n/cv.json · /og-card.png)"]
        LIVE["https://jpgalla.github.io\n(GitHub Pages CDN)"]
        REL["GitHub Releases (Private, Permanent)\nv<ver>-<YYYY.MM.DD> (SHA-256 deduped)\n9 CV/ATS/AI artifacts + SHA256SUMS.txt"]
        ISSUE["GitHub Issue (label: linkedin-sync)\nin jpg-cv-ssot"]
        LINKEDIN["LinkedIn Profile\n(Manual Copy-Paste)"]
    end

    YAML --> VAL --> TEX & ATS & OG & LI_GEN
    TPL --> TEX
    TEX -- "public/cv.pdf" --> WEB_BUILD
    ATS -- "public/llms.txt & cv.json" --> WEB_BUILD
    OG -- "public/og-card.png" --> WEB_BUILD
    ASTRO_SRC --> WEB_BUILD
    YAML --> WEB_BUILD
    WEB_BUILD --> TESTS

    TESTS -- "PAGES_DEPLOY_TOKEN" --> PAGES --> LIVE
    TESTS -- "if CV SHA-256 changed" --> REL
    STATE --> LI_GEN
    LI_GEN -- "github-script (if hasChanges)" --> ISSUE
    ISSUE -. "Close issue -> mark-linkedin-synced.yml PR" .-> LINKEDIN
```

### What Is Stored Where?

1. **`jpgalla/jpg-cv-ssot` (Private Git Repo):**
   - Stores **only source code, templates, `data/profile.yaml`, docs, AI skills, and `state/linkedin_synced.json`**.
   - `.gitignore` excludes `dist/`, `public/cv.pdf`, `public/cv.json`, `public/llms.txt`, and `public/og-card.png` so Git history never accumulates generated binaries or redundant HTML.
2. **`jpgalla/jpgalla.github.io` (Public Git Repo):**
   - Stores every deployed static snapshot (`index.html`, `_astro/*.css`, `cv.pdf`, `cv.json`, `llms.txt`, `og-card.png`, `favicon.svg`, `robots.txt`, `.nojekyll`) with full Git commit history (`force_orphan: false`, `keep_files: false`).
   - **Never receives** private data (`phone`, `juan_perez_cv_private.pdf`, or `data/profile.yaml`), enforced by automated privacy anti-leak tests.
3. **GitHub Releases in `jpgalla/jpg-cv-ssot` (Private, Permanent):**
   - Publishes a version+date tagged release (`v<meta.version>-<YYYY.MM.DD>`, auto-suffixed `.2`, `.3` on same-day changes) **only when CV/ATS outputs actually change** (SHA-256 fingerprint comparison of `.tex`, `.txt`, `.md`, `.json` against the latest release, or manual `force_release: true`).
   - Attaches all 9 generated CV/ATS/AI artifacts (`private.pdf`, `public.pdf`, `ats.pdf`, `ats.docx`, `ats.txt`, `llm.md`, `.json`, `private.tex`, `ats.tex`) plus `SHA256SUMS.txt`. Full selection rules live in [`docs/FORMATS.md`](FORMATS.md).
4. **GitHub Actions Artifacts (Private, 30-day backup):**
   - Stores the release bundle plus `cv_maestro.md` and `linkedin_sync.md` for each main-branch workflow run.

---

## 3. Component-by-Component Specification

### 3.1 Data & Validation Layer (`data/profile.yaml` + `scripts/lib/load-profile.mjs`)

- **`findRootDir()`**: Resolves repository root using `process.cwd()` first, falling back to `import.meta.url`. Guarantees identical resolution in Node CLI scripts, `node --test`, and Vite-bundled Astro SSR entrypoints.
- **`ProfileSchema` (Zod)**: Enforces semantic `meta.version`, `meta.max_cv_pages` (default `2`), ISO `meta.last_updated`, 6-digit hex theme tokens, valid URLs/email, unified `skills.categories` (each assigned `cv_column: 1 | 2 | 3` and `web_group`), and LinkedIn headline length ≤ 220.
- **`enrichProfile()`**:
  - Derives 3-column `skills.cv_columns` and 4-group `skills.web_groups` from the single `skills.categories` list (zero duplication).
  - Interpolates `{{cert_count}}`, `{{years_exp}}`, `{{email}}`, `{{website_display}}`, `{{github_handle}}`, and `{{linkedin_handle}}` in `briefings` and `briefing_fallback`.
- **`checkLinkedInLimits(profile)`**: Validates Headline (≤ 220), About (≤ 2,600), and every Experience block (≤ 2,000).

### 3.2 LaTeX & PDF Engine (`scripts/build-latex.mjs`, `scripts/lib/latex-escape.mjs`, `scripts/lib/pdf-utils.mjs`)

- **Single-Pass LaTeX Escaper (`latexEscape`)**: Uses a single regex pass over `LATEX_CHAR_MAP` (`\`, `&`, `%`, `$`, `#`, `_`, `{`, `}`, `~`, `^`) followed by typographic dash/quote normalization — prevents double-escaping bugs like `\textbackslash\{\}`.
- **Custom Nunjucks Delimiters**: `<< expr >>`, `<% tag %>`, `<# comment #>` avoid collisions with LaTeX braces and `%`.
- **Cross-Engine Font Parity (`pdflatex` ↔ `tectonic`)**: Uses `texgyreheros` (metric-identical Helvetica clone) and `lmroman10` (Latin Modern Roman) in the XeTeX/Tectonic branch so Tectonic produces visually identical 2-page PDFs to MiKTeX `pdflatex` without OS font dependencies.
- **Deterministic Builds & Page Guard**: Sets `SOURCE_DATE_EPOCH` from `meta.last_updated` and parses `Output written on ... (N pages)` from the compiler `.log` via `countPdfPages()` (works cleanly with PDF 1.5 compressed ObjStm emitted by Tectonic), failing the build if any PDF exceeds `meta.max_cv_pages`.

### 3.3 ATS, AI Discovery & Dynamic OG Layer (`scripts/build-ats.mjs`, `scripts/build-og.mjs`)

- **`build-ats.mjs`**: Produces private variants (`dist/ats/juan_perez_cv_ats.docx`, `.txt`, `_llm.md`, `.json`) for GitHub Releases AND privacy-filtered public variants (`public/llms.txt`, `public/cv.json`) respecting `privacy.show_phone_on_web`.
- **`build-og.mjs`**: Builds a 1200×630 *Atelier Terracotta* SVG using `profile.theme.light.*`, `identity`, dynamic career span, and live certification count, then rasterizes it to `public/og-card.png` via `@resvg/resvg-js`.

### 3.4 Astro Editorial Web Layer (`src/`, `astro.config.mjs`)

- **Build-Time SSOT Injection (`src/pages/index.astro`, `src/layouts/Layout.astro`)**:
  - Injects CSS theme variables for light/dark modes, no-FOUC theme restoration script, OpenGraph `og:image`, `schema.org/Person` JSON-LD, and `<link rel="alternate">` discovery links for `/llms.txt` and `/cv.json`.
- **Prompt Bar & Accessibility**:
  - `resolveQuery()` uses word-boundary regexes + specificity scoring (mirroring `scripts/lib/prompt-matcher.mjs`) to prevent substring false positives (e.g., `"ai"` inside `"email"` or `"Spain"`).
  - Editorial Dossier Drawer implements keyboard focus trapping (`Tab`/`Shift+Tab`), `ESC` close, and focus restoration to the triggering card.

### 3.5 Zero-CLI LinkedIn State Machine (`build-linkedin.mjs`, `mark-linkedin-synced.mjs`, Workflows)

```mermaid
sequenceDiagram
    actor User
    participant PR as Pull Request -> main
    participant SyncWF as sync-profile.yml
    participant Issue as GitHub Issue (linkedin-sync)
    participant MarkWF as mark-linkedin-synced.yml

    User->>PR: Open PR with data/profile.yaml edit
    PR->>SyncWF: Verification-only CI run (build + 13 tests)
    User->>PR: Merge PR into main (head branch auto-deleted)
    PR->>SyncWF: Production run (deploy Pages + deduped Release)
    alt LinkedIn hasChanges == true
        SyncWF->>Issue: Create/update issue with dist/linkedin/linkedin_sync.md
        User->>Issue: Copy changed blocks -> paste into LinkedIn
        User->>Issue: Close issue as completed
        Issue->>MarkWF: Trigger on issues.closed (state_reason == completed)
        MarkWF->>MarkWF: build-linkedin.mjs && mark-linkedin-synced.mjs
        MarkWF->>PR: Auto-open PR chore/linkedin-baseline-<run> (main protected by Ruleset)
        MarkWF->>Issue: Post PR link confirmation comment
    end
```

---

## 4. Security, Governance & Secrets Model

| Control / Secret | Scope | Enforcement / Least Privilege |
|---|---|---|
| **Repository Ruleset (`28761577`)** | `jpgalla/jpg-cv-ssot` (`main`) | Active with **zero bypass actors** (`current_user_can_bypass: "never"`): requires Pull Request, requires passing `build-and-sync` status check, blocks force pushes & branch deletion. `delete_branch_on_merge: true` cleans up merged branches automatically. |
| **`GITHUB_TOKEN` (ephemeral)** | `jpgalla/jpg-cv-ssot` only | `sync-profile.yml`: `contents: write`, `issues: write`. `mark-linkedin-synced.yml`: `contents: write`, `issues: write`, `pull-requests: write`. |
| **`PAGES_DEPLOY_TOKEN`** | `jpgalla/jpgalla.github.io` only | Fine-grained PAT restricted to a single target repo (`Contents: Read & Write` only). Never executes on `pull_request` events. |
| **`NOTION_TOKEN` (optional)** | Single shared Notion page | Optional Internal Integration secret; step skipped cleanly when unset. |
| **Privacy Anti-Leak Tests** | `dist/web/*` & `juan_perez_cv_public.pdf` | `tests/pipeline.test.mjs` fails CI if any phone number format appears in `index.html`, `llms.txt`, `cv.json`, or `pdftotext` output of `juan_perez_cv_public.pdf` when `privacy.show_phone_*` is `false`. |
