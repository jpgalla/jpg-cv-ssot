# TO-DO & Future Improvements — `jpg-cv-ssot`

All core SSOT, ATS/AI formats, automated versioned GitHub Releases, privacy anti-leak tests, pinned Tectonic CI, dynamic OG card, and PR Ruleset guardrails are **complete and live**.

The items below track optional polish, future feature extensions, and pending manual actions.

---

## Pending Manual Action

- [ ] **Complete initial LinkedIn sync (Issue #1):** Copy-paste the baseline blocks from [Issue #1](https://github.com/jpgalla/jpg-cv-ssot/issues/1) into LinkedIn and close the issue as **completed**. `mark-linkedin-synced.yml` will automatically open a PR to record `state/linkedin_synced.json`.

---

## Quality & Maintenance Improvements

- [ ] **Clickable hyperlinks in ATS Word `.docx`:** Replace plain-text URL runs in `scripts/build-ats.mjs` with OOXML `ExternalHyperlink` elements so portfolio, GitHub, LinkedIn, and UOC thesis links are clickable in Word while staying 100% ATS-parseable.
- [ ] **Automated external link checker in CI:** Add a lightweight URL probe (e.g., Node `HEAD` test or `lychee`) in `tests/` or CI to catch dead external links in `data/profile.yaml` before publishing.
- [ ] **Upgrade GitHub Actions to Node 24 native majors:** Update `actions/checkout`, `actions/setup-node`, `actions/cache`, `actions/upload-artifact`, and `actions/github-script` once Node 24 native majors are finalized to eliminate runner deprecation annotations.
- [ ] **Routine dependency audits:** Periodically run `npm update` / `npm audit` via Pull Request as upstream `astro` / transitive dependency security patches are released.

---

## Future Feature Extensions

- [ ] **Blog & Technical Architecture Notes (`/writing` or `/docs`):** Install `@astrojs/mdx` + `@astrojs/sitemap` and add Astro Content Collections for publishing SRE/AI infrastructure articles and diagrams directly from this repo (see guide in [`README.md`](README.md)).
- [ ] **Role-Tailored CV Variants:** Add optional tag-based filtering in `scripts/build-latex.mjs` and `scripts/build-ats.mjs` (e.g., `sre`, `ai-infra`, `architect`) to generate targeted 2-page PDFs/DOCX from the same `data/profile.yaml`.
- [ ] **Optional Unattended Notion CI Sync:** Add `NOTION_TOKEN` as a repository secret if unattended Notion updates on every merge to `main` are ever desired (`scripts/sync-notion.mjs` is already wired and ready).
- [ ] **Custom Domain (optional):** If migrating from `jpgalla.github.io` to a custom domain later, add `public/CNAME`, update `site` in `astro.config.mjs`, and update `identity.links.website` in `data/profile.yaml`.
