# Professor Title — ProfessorTitle.com

Static marketing site for Professor Title (title insurance, North & South Carolina), served as static assets on Cloudflare. Every Order Title button opens an email to orders@professortitle.com; there is no order form.

## Structure

```
src/pages/        Page bodies (one .html per page, with a <!--meta {...}--> block on top)
scripts/build.mjs Wraps pages in the shared head/header/footer -> public/, writes sitemap.xml
public/           Deployable site (generated HTML + assets, _headers, robots.txt, icons)
worker/index.js   Static asset passthrough (Workers deploy only)
brand/originals/  Original logo files
wrangler.jsonc    Cloudflare config
```

Edit content in `src/pages/*.html`, shared header/footer in `scripts/build.mjs`, styles in `public/assets/css/site.css`. Always run the build after editing pages.

## Commands

```bash
npm install          # first time only (installs wrangler)
npm run dev          # build + local server at http://localhost:8787
npm run check        # build + wrangler deploy --dry-run
npm run deploy       # build + deploy to Cloudflare
```

## Custom domain

Once the `professortitle.com` zone is on Cloudflare, uncomment the `routes` block in `wrangler.jsonc` (or add the custom domain in the dashboard under Workers & Pages → professor-title → Settings → Domains).

## Content rules (from the build spec)

- WFG National Title Insurance Company appears only in the homepage underwriter section and the footer.
- No public address; no 24/7, guaranteed turnaround/closing/clear-title, awards, years-in-business or volume claims.
- Services is a single nav link; the three service pages are linked from /services/.
- The four-step process appears on the homepage only.

## Photography

Initial photography is from Unsplash (free license, no attribution required): hero home at dusk, shingle-style porch home, painted brick home, Carolina meadow and wooded land, modern office buildings, and document-review imagery. Swap files in `public/assets/img/` (keep the same names and sizes) to replace any image.

## Cloudflare Pages (alternative to Workers)

The repo also deploys as a Pages project. Settings: Framework preset **None**, Build command **`npm run build`**, Build output directory **`public`**, Root directory blank.
