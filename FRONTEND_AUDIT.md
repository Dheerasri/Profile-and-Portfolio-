# Frontend review — 28 December 2026

Scope: all 17 public HTML routes, the hash-based phenoregions case study, the CSS/JS used by them, and the 322-entry repository tree. The original academic content, project identifiers, public source links, firm/team credits, archived reproduction data and approved original assets were not rewritten.

## Completed

- Kept the existing semantic main, section, article, nav and footer elements; added missing main IDs, skip navigation, navigation labels/control relationships, footer landmark roles and keyboard-accessible table regions.
- Added each public page's title, unique description, canonical URL, Open Graph and Twitter metadata. Existing approved artwork is used as social imagery; a JPEG fallback is provided for WebP primary previews. No unregistered domain or invented artwork is used.
- Generated sitemap.xml and robots.txt for the existing GitHub Pages project path. The original #project/phenoregions hash route remains intact; social crawlers generally share the homepage preview for hash URLs. GitHub Pages project sites cannot control the origin-level /robots.txt from this repository; a custom domain would remove that limitation.
- Verified header dimensions of 261 repository raster assets, including those with existing dimensions. All 219 static img nodes were inspected; local content images now carry intrinsic pixel dimensions and loading hints. First case-study hero is deliberately eager with high fetch priority; below-fold content is lazy. Dynamic local maps and cards receive intrinsic dimensions; modal display images are controlled by their viewer, and externally hosted original reproduction figures are lazy but their external dimensions were not independently verified. No source artwork was modified.
- Added a shared focus treatment, mobile touch target sizing, narrow-screen wrapping, scrollable and focusable tables, native dialog keyboard focus cycling, Escape handling for mobile navigation/disclosures, full-screen graph fallback focus isolation, and keyboard opening for unlinked case-study images.
- Preserved the palette. Computed contrast ratios: light ink 16.07:1, muted 5.32:1, accent 5.40:1 against paper; dark ink 15.12:1, muted 8.06:1, accent 7.30:1 against paper. Fixed dark map attribution and text contrast using theme variables. These checks cover theme tokens, not every rendered state.
- Structured the homepage content in data/profile.json and data/projects.json, with data/image-dimensions.json and a static template, generated with dependency-free Python. The existing library-data.json already holds structured papers/books, and research entries remain in the projects catalogue. The knowledge graph reads the embedded project catalogue and published DOM, preserving automatic graph updates.

## Asset findings

The single local raster over 1 MB is **assets/malpe/combined-issues.webp (1.59 MB)**. It is the owner's requested exact annotated map, so keep the original and consider creating a smaller responsive preview in the future rather than recompressing the only source.

Large authorized documents/media: retain the original downloads (decimal MB):

| Asset | Size |
|---|---:|
| assets/doddanekundi/doddanekundi-thesis-portfolio.pdf | 7.61 MB |
| assets/doddanekundi/doddanekundi-thesis-report-excerpt.pdf | 3.61 MB |
| assets/internship/internship-portfolio-public.pdf | 2.78 MB |
| assets/malpe/stage-1-public.pdf | 8.08 MB |
| assets/malpe/worker-housing-public.pdf | 5.29 MB |
| assets/mangalore/presentation.pdf | 3.74 MB |
| assets/zaranyu/zaranyu-d3-presentation.mp4 | 4.72 MB |
| assets/zaranyu/zaranyu-intermediate-report-part-1.pdf | 7.37 MB |
| assets/zaranyu/zaranyu-intermediate-report-part-2.pdf | 8.59 MB |

Large documents are download/source assets, not decorative imagery. No compression or deletion of original reports, evidence or figures was attempted.

## Verification and limitations

Local static checks passed: 17 HTML pages, 219 static images, 868 repository-relative paths, required metadata and skip links, zero missing image alt attributes, no inline or standalone JavaScript syntax errors. Homepage main content, all 7 project records (apart from adding existing card summaries) and the original phenoregions archive were checked against the previous version and retained. The generated index reproducibly matches the template and data via `python3 scripts/build_content.py --check`.

The local browser executable was missing, so rendered mobile overflow, actual modal interactions and full computed contrast were **not** verified locally. A PR browser test is included, covering four widths (320, 375, 768, 1280), both themes, all pages, the phenoregions route, keyboard menu and photo dialog behavior, and automated WCAG rules. Review that check's results before merging. An automated audit does not establish full WCAG AA conformance; a manual screen reader, touch, accessible map/graph and multilingual review is still recommended. Third-party live tile services and country lookup cannot be validated by offline tests.

## Files

- All 17 root HTML pages: index.html, ayan-sen-internship.html, doddanekundi-materials.html, doddanekundi.html, keres-materials.html, keres-paper.html, keres.html, knowledge-graph.html, lake-toba.html, library.html, malpe.html, mangaluru-solar.html, photography.html, running.html, sketchbook.html, tropic-responses.html, zaranyu.html — semantics, metadata and local images where applicable.
- accessibility.css, accessibility.js — shared keyboard, responsive and accessibility refinements.
- portfolio-v2.js, knowledge-graph.js — interactive viewer and fullscreen keyboard handling.
- data/profile.json, data/projects.json, data/image-dimensions.json, templates/index.tmpl, scripts/build_content.py — structured data and static generation.
- sitemap.xml, robots.txt — crawling.
- scripts/check_frontend.cjs, .github/workflows/frontend-review.yml — browser test setup.
- CONTENT_GUIDE.md, FRONTEND_AUDIT.md — owner instructions and this audit.

## Domain and social preview

Keep the deployed GitHub Pages URL until the owner actually purchases and configures a domain. A future dedicated branded 1200×630 JPEG can replace the existing representative artwork; no placeholder needs immediate filling. Link previews depend on each platform's caching and image format support, and were not tested on LinkedIn or X.

## Browser review follow-up
The initial hosted Chromium run completed 144 layout checks without overflow, runtime errors or missing image alt attributes. It identified a photo viewer keyboard conflict, an unnamed-role route map region and undersized desktop graph filters. The follow-up fixes avoid duplicate image viewers, give the map a labelled region role and increase graph checkbox target size to 24px. Browser tests are rerun before merging.
