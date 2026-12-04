# Low-Level Architecture — `jpg-cv-ssot`

This document details the software stack, internal components, data flows, storage boundaries, and security model behind the **Digital Profile Single Source of Truth (`jpg-cv-ssot`)** system.

---

## 1. Software Stack & Runtime Dependencies

| Layer | Software / Package | Version / Runtime | Role |
|---|---|---|---|
| **Runtime** | Node.js (ESM `"type": "module"`) | `24.x` (local & Ubuntu CI) | Unified execution runtime for validation, generators, and web bundling. |
| **Schema & Parsing** | `js-yaml` + `zod` | `^4.1.0` / `^3.24.2` | Loads `data/profile.yaml`, enforces strict structural typing, URL/hex checks, and LinkedIn field length limits. |
| **Static Site Generator** | `astro` | `^5.7.0` (`output: "static"`) | Compiles `src/pages/*.astro` at build time into zero-runtime-overhead HTML + static assets (`dist/web/`). |
| **Styling Engine** | `tailwindcss` + `@tailwindcss/vite` | `^4.1.0` | Build-time utility CSS compilation (~12 KB output) bound to CSS custom properties injected from `profile.yaml`. |
| **LaTeX Templating** | `nunjucks` | `^3.2.4` | Renders `templates/cv.tex.njk` (editorial) and `templates/cv-ats.tex.njk` (single-column ATS) with custom delimiters (`<< >>`, `<% %>`) to prevent LaTeX `{}` / `%` collisions. |
| **ATS & AI Format Engine** | `docx` + Node.js ESM (`build-ats.mjs`) | `^9.5.0` | Generates native single-column OOXML `.docx`, plain-text `.txt`, semantic LLM Markdown (`_llm.md`), and JSON Resume v1.0 (`.json`). |
| **PDF Compilation** | **Tectonic** (CI, cached `~/.cache/Tectonic`) / `pdflatex` (local MiKTeX) | Tectonic `0.17+` / MiKTeX | Metric-identical output via `texgyreheros` + `lmroman10`, deterministic `SOURCE_DATE_EPOCH`, automated `meta.max_cv_pages` guard (2 pages), and `pdftotext` ATS verification. |
| **Test Suite** | Node.js native test runner (`node --test`) | `tests/pipeline.test.mjs` | Verifies LaTeX escaping, unified skills derivation, Prompt Bar word-boundary matching, JSON Resume v1.0, 2-page PDF limits, and zero-PUA ATS text extraction. |
| **CI/CD & Releases** | GitHub Actions (`ubuntu-latest`) + `gh` CLI | Actions v4 / v7 | Automated build, tests, cross-repo GitHub Pages deploy, SHA-256 deduplicated versioned GitHub Releases (`v<version>-<YYYY.MM.DD>`), optional Notion sync, and LinkedIn issue state machine. |
| **Cross-Repo Publisher** | `peaceiris/actions-gh-pages` | `@v4` | Pushes `dist/web/` to public `jpgalla/jpgalla.github.io` (`main`) using a narrowly scoped Fine-grained PAT. |
| **Notion Integration** | Notion REST API (`2025-09-03`) / Notion MCP | Native `fetch` / `API-update-page-markdown` | Idempotent full-page Markdown replacement (`type: "replace_content"`) on page `428e545e-1ddb-81e4-a230-ee3eaa522065`. |

---

## 2. System Topology & Artifact Storage Boundaries

```mermaid
flowchart LR
    subgraph Private["Private Repo: jpgalla/jpg-cv-ssot (Git)"]
        YAML["data/profile.yaml\n(SSOT + Theme + Privacy)"]
        TPL["templates/cv.tex.njk"]
        ASTRO_SRC["src/ (Astro + Tailwind v4)"]
        SCRIPTS["scripts/*.mjs"]
        STATE["state/linkedin_synced.json"]
    end

    subgraph CI["GitHub Actions Runner (Ephemeral ubuntu-latest)"]
        VAL["validate.mjs\n(Zod + LinkedIn limits)"]
        TEX["build-latex.mjs\n(Nunjucks + 2-pass pdflatex)"]
        NOTION_GEN["build-notion.mjs"]
        LI_GEN["build-linkedin.mjs"]
        WEB_BUILD["astro build"]
        ART["Workflow Artifacts (30d)\nprivate.pdf · public.pdf · .tex\ncv_maestro.md · linkedin_sync.md"]
    end

    subgraph Targets["External Targets"]
        PAGES["Public Repo: jpgalla/jpgalla.github.io\n(index.html · _astro/* · /cv.pdf)"]
        LIVE["https://jpgalla.github.io\n(GitHub Pages CDN)"]
        NOTION["Notion: CV Maestro\n(428e545e-1ddb-81e4-a230-ee3eaa522065)"]
        ISSUE["GitHub Issue (label: linkedin-sync)\nin jpg-cv-ssot"]
        LINKEDIN["LinkedIn Profile\n(Manual Copy-Paste)"]
    end

    YAML --> VAL --> TEX & NOTION_GEN & LI_GEN
    TPL --> TEX
    TEX -- "public/cv.pdf" --> WEB_BUILD
    ASTRO_SRC --> WEB_BUILD
    YAML --> WEB_BUILD

    WEB_BUILD -- "PAGES_DEPLOY_TOKEN" --> PAGES --> LIVE
    NOTION_GEN -- "Optional NOTION_TOKEN\nor Antigravity MCP" --> NOTION
    STATE --> LI_GEN
    LI_GEN -- "github-script (if hasChanges)" --> ISSUE
    ISSUE -. "User copies & closes issue" .-> LINKEDIN
    TEX & NOTION_GEN & LI_GEN --> ART
```

### What Is Stored Where?

1. **`jpgalla/jpg-cv-ssot` (Private Git Repo):**
   - Stores **only source code, templates, `data/profile.yaml`, and `state/linkedin_synced.json`**.
   - `.gitignore` intentionally excludes `dist/` and `public/cv.pdf` so Git history never accumulates large binary PDFs or redundant generated HTML.
2. **`jpgalla/jpgalla.github.io` (Public Git Repo):**
   - Stores every deployed static snapshot (`index.html`, `_astro/*.css`, `cv.pdf`, `favicon.svg`, `robots.txt`, `.nojekyll`) with full Git commit history (`force_orphan: false`, `keep_files: false`).
   - **Never receives** private data (`phone`, `juan_perez_cv_private.pdf`, or `data/profile.yaml`).
3. **GitHub Releases in `jpgalla/jpg-cv-ssot` (Private, Permanent):**
   - On every CI build, `sync-profile.yml` publishes a version+date tagged release (`v<meta.version>-<YYYY.MM.DD>`, auto-suffixed `.2`, `.3` on same-day rebuilds) attaching all 9 generated CV/ATS/AI artifacts (`private.pdf`, `public.pdf`, `ats.pdf`, `ats.docx`, `ats.txt`, `llm.md`, `.json`, `private.tex`, `ats.tex`) plus `SHA256SUMS.txt`.
   - Full format selection rules live in [`docs/FORMATS.md`](FORMATS.md).
4. **GitHub Actions Artifacts (Private, 30-day backup):**
   - Stores the release bundle plus `cv_maestro.md` and `linkedin_sync.md` for each workflow run.

---

## 3. Component-by-Component Specification

### 3.1 Data & Validation Layer (`data/profile.yaml` + `scripts/lib/load-profile.mjs`)

- **`findRootDir()`**: Resolves repository root using `process.cwd()` first, falling back to `import.meta.url`. This guarantees identical resolution both in direct Node CLI invocations and when Vite bundles `load-profile.mjs` into Astro SSR entrypoints (`dist/web/pages/index.astro.mjs`).
- **`ProfileSchema` (Zod)**: Enforces:
  - `meta.last_updated` ISO date format (`YYYY-MM-DD`).
  - `theme.light.*` / `theme.dark.*` 6-digit hex color syntax (`#RRGGBB`).
  - `identity.email` valid email, `identity.links.*` valid URLs, `identity.headline` ≤ 220 characters.
  - `skills.cv_columns` exact 3-column tuple for the LaTeX tabular layout.
  - `certifications[].vendor_group` enum (`gcp | aws | sec`) used for dynamic web filter tabs.
- **`checkLinkedInLimits(profile)`**: Computes exact string lengths for Headline (≤ 220), About (≤ 2,600), and every Experience block (≤ 2,000), returning non-zero exit code on overflow before any downstream artifact is produced.

### 3.2 LaTeX & PDF Engine (`scripts/build-latex.mjs`, `scripts/lib/latex-escape.mjs`, `templates/cv.tex.njk`)

- **Custom Nunjucks Delimiters**:
  - Variables: `<< expr >>`
  - Blocks: `<% tag %>`
  - Comments: `<# comment #>`
  - Prevents syntax conflicts with LaTeX braces (`\newcommand{\cvsection}[2]{%`).
- **Custom Filters**:
  - `tex` (`latexEscape`): Escapes `\`, `&`, `%`, `$`, `#`, `_`, `{`, `}`, `~`, `^`, and normalizes typographic dashes (`—`, `–`, `−`) and curly quotes (`“`, `”`, `’`, `‘`) into idiomatic LaTeX equivalents (`---`, `--`, `` `` ``, `''`).
  - `hex` (`stripHash`): Converts `#C85A28` → `C85A28` for `\definecolor{accent}{HTML}{...}`.
  - `ascii`: Strips Unicode diacritics (`NFD` normalization) for `pdflatex` title font compatibility.
- **2-Column Certification Balancing (`buildCertRows`)**: Splits `certifications[]` into two balanced columns (`floor(n/2)` left, remainder right) so adding/removing certifications never breaks the `\begin{tabularx}` grid.
- **Compiler Discovery & Dual Variants**:
  - Auto-detects `tectonic` → `pdflatex` → `xelatex`.
  - Executes 2 passes for `pdflatex`/`xelatex` so `\pageref{LastPage}` resolves cleanly.
  - Renders `juan_perez_cv_private.tex` (`includePhone = privacy.show_phone_in_private_cv`) and `juan_perez_cv_public.tex` (`includePhone = privacy.show_phone_in_public_cv`), copying `juan_perez_cv_public.pdf` → `public/cv.pdf`.

### 3.3 Astro Editorial Web Layer (`src/`, `astro.config.mjs`)

- **Build-Time Data Injection (`src/pages/index.astro`)**:
  - Calls `loadProfile()` once at build time.
  - Computes dynamic certification counts (`totalCerts`, `gcpCount`, `awsCount`, `secCount`) and current year.
  - Serializes only public interactive data (`email`, `timezone`, `briefings`, `fallback`, `dossiers`) into `<script id="ssot-data" type="application/json">` — zero external API calls at runtime.
- **Shared Theme Tokens (`src/layouts/Layout.astro` + `src/styles/global.css`)**:
  - Injects CSS custom properties (`--bg-canvas`, `--bg-surface`, `--bg-subtle`, `--text-ink`, `--text-muted`, `--accent`, `--accent-soft`) for both `:root` (Atelier Terracotta Light) and `html.dark` (Nocturne Dark) directly from `profile.yaml`.
  - Runs a tiny synchronous inline script in `<head>` to restore `localStorage['jpg-theme']` before first paint (zero FOUC).
  - Emits OpenGraph tags, canonical URL, and `schema.org/Person` JSON-LD structured data.
- **Client Interactivity (Vanilla JS, zero framework runtime)**:
  - Theme toggle, live `Europe/Madrid` clock (`Intl.DateTimeFormat`), `IntersectionObserver` scroll reveals, keyword-matched Architect's Prompt Bar, slide-over Dossier Drawer (`ESC`/backdrop close), Career Ledger accordion, Capability Matrix & Certification vendor filters, and clipboard copy with toast.

### 3.4 Notion Pipeline (`scripts/build-notion.mjs`, `scripts/sync-notion.mjs`)

- **`build-notion.mjs`**: Emits clean Notion-flavored Markdown (`dist/notion/cv_maestro.md`) with top metadata callout (links to Portfolio, `/cv.pdf`, GitHub, LinkedIn, SSOT repo) and a Markdown table for certifications (rendered natively as a Notion table).
- **`sync-notion.mjs`**: Calls `PATCH https://api.notion.com/v1/pages/{pageId}/markdown` (`Notion-Version: 2025-09-03`) with `{ type: "replace_content", replace_content: { new_str } }`. Exits cleanly with code 0 when `NOTION_TOKEN` is absent.

### 3.5 Zero-CLI LinkedIn State Machine (`build-linkedin.mjs`, `mark-linkedin-synced.mjs`, Workflows)

```mermaid
sequenceDiagram
    actor User
    participant Repo as jpg-cv-ssot (main)
    participant SyncWF as sync-profile.yml
    participant Issue as GitHub Issue (linkedin-sync)
    participant MarkWF as mark-linkedin-synced.yml

    User->>Repo: Edit data/profile.yaml & push to main
    Repo->>SyncWF: Trigger on push (paths filter)
    SyncWF->>SyncWF: build-linkedin.mjs compares projection vs state/linkedin_synced.json
    alt hasChanges == true
        SyncWF->>Issue: Create or update issue with dist/linkedin/linkedin_sync.md
        User->>Issue: Copy changed blocks -> paste into LinkedIn
        User->>Issue: Click "Close issue" (state_reason: completed)
        Issue->>MarkWF: Trigger on issues.closed
        MarkWF->>MarkWF: build-linkedin.mjs && mark-linkedin-synced.mjs
        MarkWF->>Repo: Commit & push state/linkedin_synced.json [skip ci]
        MarkWF->>Issue: Post confirmation comment
    else hasChanges == false
        SyncWF->>SyncWF: No issue action needed
    end
```

**Loop-Prevention Guarantees (3 independent layers):**
1. `sync-profile.yml` `on.push.paths` excludes `state/**`.
2. `mark-linkedin-synced.yml` commits with `[skip ci]`.
3. Commits pushed using the default `GITHUB_TOKEN` do not trigger downstream GitHub Actions workflows.
4. Closing a `linkedin-sync` issue as `not_planned` is ignored; only `state_reason == 'completed'` (or manual `workflow_dispatch`) updates `state/linkedin_synced.json`.

---

## 4. Security & Secrets Model

| Secret / Token | Scope | Principle of Least Privilege |
|---|---|---|
| `GITHUB_TOKEN` (ephemeral) | `jpgalla/jpg-cv-ssot` only | `sync-profile.yml`: `contents: read`, `issues: write`. `mark-linkedin-synced.yml`: `contents: write`, `issues: write`. |
| `PAGES_DEPLOY_TOKEN` | `jpgalla/jpgalla.github.io` only | Fine-grained PAT restricted to a single target repository with `Contents: Read & Write` only. Passed via job `env` boolean check (`HAS_PAGES_DEPLOY_TOKEN`) so workflows never fail when unset. |
| `NOTION_TOKEN` (optional) | Single shared Notion page | Internal Integration scoped strictly to pages explicitly shared with the integration. |
| **Privacy Boundary** | `data/profile.yaml` (`privacy.*`) | Phone number is omitted from `jpgalla.github.io` HTML and `jpgalla.github.io/cv.pdf` while preserved in private `juan_perez_cv_private.pdf` and private Notion `CV Maestro`. |
