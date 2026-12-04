# InternationalSchools.ae

Static directory of international schools in the United Arab Emirates (all seven emirates), built for GitHub Pages.

- `index.html` – home + searchable directory (filters: emirate, curriculum, inspection rating, entry-fee budget, published-fees toggle, international-only toggle; sort by rating / name / fees)
- `school.html?id=<id>` – school profile (key facts, fees by grade where published, rating history, group affiliation, contact, map, sources)
- `compare.html` – side-by-side comparison of up to 4 schools
- `about.html` – data sources and methodology
- `data/schools.json` – the dataset (one record per licensed school, with source URLs per school)
- `assets/img/logo.svg`, `logo-light.svg`, `logo-mark.svg` – brand assets

No build step: plain HTML, CSS and JavaScript. To preview locally run `python3 -m http.server` in this folder and open http://localhost:8000.

## Data sources
| Emirate | Source |
|---|---|
| Dubai | KHDA Dubai Private Schools Open Data (2024-25 edition) – fees by grade 2024-25, DSIB rating history |
| Abu Dhabi | ADEK private schools layer, Abu Dhabi SDI open data (snapshot Q4/2024) – average tuition, Irtiqaa result |
| Sharjah | SPEA private schools directory – min/max fee, rating, website |
| Ras Al Khaimah | RAKDOK official schools list – fee range, 2025-26 rating |
| Ajman, Umm Al Quwain, Fujairah | Independent guide (Relocate2UAE 2026/27) – MoE does not publish a directory; marked indicative |

Fields that a source does not publish are left empty and shown as “Not published”. Nothing is estimated.

## Custom domain
Not configured yet. When ready: add a `CNAME` file containing `internationalschools.ae`, set the DNS records at the registrar, and set the custom domain in Settings → Pages.
