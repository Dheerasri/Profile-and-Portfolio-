# Updating the portfolio

The homepage is generated from readable JSON. It is still an ordinary static HTML website; GitHub Pages, Netlify and Vercel can serve the committed files without Python or a build server.

## Update your bio (under a minute)

1. Open `data/profile.json` in GitHub or your editor.
2. Edit `bio.intro`, `bio.about`, `bio.greeting`, or `skills`. Experience, education, credentials, professional work, collaborators, independent initiatives and social links are in the same file.
3. Run `python3 scripts/build_content.py` from the repository. Commit the JSON **and** regenerated `index.html`. Preview before merging. You don't need to edit HTML, CSS or JavaScript.

## Add a project

1. Open `data/projects.json`, copy an existing project object and give it a unique, stable lowercase ID.
2. Set `title`, `category` (architecture, spatial, or research), `label`, `location`, `year`, `sortDate` (YYYY-MM when known), `summary`, and `cardSummary`.
3. Optional: set `image` to an approved repository-relative image, `imageAlt` to a meaningful description, `details` to a list of objects with `heading` and `text`, and `links` to objects with `label` and `url`. Use `url` only if a separate case-study page already exists. Always include public, authorized source materials, attribution and collaborators when applicable. For new local images, record intrinsic pixel dimensions in `data/image-dimensions.json` as `"assets/example.webp": [width,height]`.
4. Run `python3 scripts/build_content.py`, check the project index and commit the data, approved new assets and generated `index.html`.

The knowledge graph reads the embedded project catalogue and published homepage; it sees additions automatically after publishing. Dates sort by time of the work, not upload order. Keep existing project IDs and URLs stable.

## Research and publications, including the reading library

- Your own research and unpublished manuscripts are project entries in `data/projects.json`. Set their category to `research` and retain the distinction between unpublished and peer-reviewed work.
- Papers and books you have read are in the existing `library-data.json`. Use the owner-authenticated reading progress workflow; the graph reads this catalogue directly. Do not copy restricted papers or books into the repository.
- Long-form case-study pages and exact archived research content remain authored HTML and unchanged; a new standard project overview can be created from `details` above. The external phenoregions archive remains intact.
- Existing Dutch and Kannada translation files remain in `i18n-nl.json` and `i18n-kn.json`. When original text changes, add/update translations there for the new precise source string.

## Build and verification

```sh
python3 scripts/build_content.py
python3 scripts/build_content.py --check
python3 -m http.server 8000
```

Open http://localhost:8000. Commit the generated homepage; static hosting requires no build command. Do not edit the generated JS catalogue inside index.html directly.

SEO tags use the current GitHub Pages URL. When your own domain is purchased and configured, update canonical, Open Graph and Twitter image URLs in all public HTML and `templates/index.tmpl`, and update `sitemap.xml` and `robots.txt`. Existing project hash links should continue to resolve. A dedicated branded 1200×630 JPEG social preview can replace the existing representative artwork; no placeholder or unregistered domain is configured.
