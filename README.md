# Portfolio — Rolando III Ebuenga

My personal portfolio: a small, dependency-free static site with two case studies,
a self-hosted tech-stack marquee, certificates, and contact links.

**Live site:** https://rolandoisenzmedical.github.io/Portfolio/

## What is in here

| Path | Purpose |
| --- | --- |
| `index.html` | Home page: intro, featured work, tools, about, certificates, contact |
| `i-senz-medical.html` | I-Senz Medical catalog case study |
| `operations-dashboard.html` | KPI & Operations Dashboard case study |
| `404.html` | Branded not-found page for GitHub Pages |
| `style.css` | All styles (self-hosted fonts, no build step) |
| `scroll-reveal.js` | Optional scroll-reveal enhancement (content stays visible without it) |
| `fonts/` | Self-hosted Geist and IBM Plex Mono (latin subsets) |
| `scripts/check.mjs` | Dependency-free quality gate used locally and in CI |
| `.github/workflows/qa.yml` | Runs the quality gate on every push and pull request |

Images are WebP (with a JPEG social card), the résumé and certificates are PDFs, and
there are no third-party scripts, trackers, or runtime dependencies.

## Run locally

Any static file server works. For example:

```powershell
npx --yes serve .
```

Then open the printed URL. Opening `index.html` directly from disk also works.

## Quality checks

```powershell
node scripts/check.mjs    # or: npm run check
```

The check verifies:

- valid page scaffolding (doctype, `lang`, title, description, canonical, single `h1`)
- unique IDs, `alt` text on every image, no empty or broken internal links
- heading order without skipped levels
- a fresh `style.css?v=<sha256>` fingerprint on every page
- self-hosted fonts (no Google Fonts requests)
- CSP presence, manifest and icon files, `robots.txt`, sitemap with `<lastmod>`
- valid JSON-LD with a matching CSP hash
- no unreferenced media files

GitHub Actions runs the same check on every push and pull request.

## Design and accessibility notes

- Dark theme with text contrast between 6.7:1 and 16.7:1 (WCAG AAA for body text).
- Visible focus rings, a working skip link, and 44 px contact buttons.
- The tech marquee is CSS-only and pauses on hover; it can be paused with a
  keyboard-accessible control and is disabled entirely under
  `prefers-reduced-motion: reduce`.
- Scroll reveal is progressive enhancement: without JavaScript, all content is
  visible.
- The inline JSON-LD block is allow-listed in the CSP with a SHA-256 hash.
  **If you edit it, recompute the hash** or the browser will block it.

## Deployment

The site is deployed with GitHub Pages from the `master` branch root. There is no
build step; pushing to `master` publishes the site.

- `404.html` uses root-absolute `/Portfolio/` paths because GitHub Pages serves it
  for unknown paths at any depth. If the site moves to a custom domain, update
  those paths (and `start_url`/`scope` in `site.webmanifest`).
- After editing `style.css`, update the `?v=` hash in all three pages. Running
  `node scripts/check.mjs` will tell you the expected value.

## License

All rights reserved. See [LICENSE](LICENSE). Third-party logos and trademarks
belong to their respective owners.
