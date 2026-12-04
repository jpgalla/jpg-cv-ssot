# AGENTS.md — `jpg-cv-ssot` Engineering & Operations Rules

This private repository is the **Single Source of Truth (SSOT)** for Juan Pérez Gallardo's digital profile across four channels:

1. **Portfolio Website** (`https://jpgalla.github.io/`, deployed to public repo `jpgalla/jpgalla.github.io`)
2. **LaTeX & ATS / AI CV Suite** (Editorial private & public PDFs, single-column ATS PDF/DOCX/TXT, LLM Markdown, and JSON Resume v1.0 — permanently archived via automatic versioned GitHub Releases `v<meta.version>-<YYYY.MM.DD>`)
3. **Notion (`CV Maestro`)** (page ID `428e545e-1ddb-81e4-a230-ee3eaa522065`)
4. **LinkedIn** (copy-ready sync pack published to a `linkedin-sync` GitHub Issue + zero-CLI baseline workflow)

---

## Mandatory Invariants

1. **All code, comments, templates, documentation, commit messages, and skills in this repository MUST be written in English.**
2. **Single Source of Truth:** Never manually edit generated files (`dist/**`, `public/cv.pdf`) or push directly to `jpgalla/jpgalla.github.io`. Always edit `data/profile.yaml`, `templates/`, or `src/` here and let the build/CI pipeline propagate changes.
3. **Privacy Guardrails:** Never expose `identity.phone_*` on the public website or public `/cv.pdf` unless the user explicitly asks to flip `privacy.show_phone_on_web` or `privacy.show_phone_in_public_cv` in `data/profile.yaml`.
4. **Always Validate Before Committing:** Run `npm run build:all` (on Windows PowerShell use `npm.cmd run build:all` if `npm.ps1` is blocked) and confirm:
   - Zod schema validation passes (`npm run validate`).
   - All LinkedIn character limits pass (Headline ≤ 220, About ≤ 2,600, each Experience ≤ 2,000).
   - Compiled PDFs remain cleanly formatted (target: 2 pages) with zero LaTeX errors.
   - Astro builds cleanly into `dist/web/`.
5. **Nunjucks LaTeX Delimiters:** `templates/cv.tex.njk` uses `<< expr >>`, `<% block %>`, and `<# comment #>` (NOT `{{ }}` / `{% %}`) to avoid collisions with LaTeX braces and `%`.
6. **Pull Request Workflow (Mandatory):** Always create a descriptive feature branch (`feat/...`, `fix/...`, `chore/...`, `docs/...`) and open a Pull Request targeting `main` (`gh pr create`). Never push directly to `main`. Wait for the PR CI check (`build-and-sync`) to pass before merging.
7. **GitHub Actions Safety:** Never reference `secrets.*` directly inside step-level `if:` expressions (pass booleans via job-level `env:`). Never commit `state/linkedin_synced.json` without `[skip ci]` from automated workflows.

---

## Agent Skill & Architecture Reference

- **Operational Runbook Skill:** Activate and follow [`.agents/skills/cv-ssot-admin/SKILL.md`](.agents/skills/cv-ssot-admin/SKILL.md) for any request involving editing CV/profile content, updating design/theme, adding sections/blog/docs, syncing Notion/LinkedIn, or releasing a new version.
- **Low-Level Architecture:** Read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) before modifying scripts, schemas, Astro layouts, or GitHub Actions workflows.
