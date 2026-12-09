# ITCOG — Astro Rebuild

WordPress → Astro migration for inthecompanyofguides.com. Static site on Cloudflare Pages,
lead capture via Pages Function → Supabase + Google Sheets + email (triple sink).

## Quick start
    npm install
    npm run dev        # local dev at localhost:4321
    npm run build      # static build to dist/

## Deploy (Cloudflare Pages)
1. Push this folder to a Git repo (GitHub).
2. Cloudflare dashboard → Workers & Pages → Create → Pages → connect repo.
   Build command: `npm run build` · Output directory: `dist`
3. Set environment variables (Settings → Environment variables):
   - SUPABASE_URL, SUPABASE_SERVICE_KEY  (leads table per the existing schema)
   - SHEETS_WEBHOOK_URL  (Apps Script web app that appends a row — see below)
   - RESEND_API_KEY, LEAD_NOTIFY_EMAIL
   - TURNSTILE_SECRET + PUBLIC_TURNSTILE_SITE_KEY (create at CF → Turnstile)
4. Custom domain: add inthecompanyofguides.com (DNS already on Cloudflare → instant cutover, instant rollback).

## Google Sheets sink
Create a Sheet → Extensions → Apps Script → paste:
    function doPost(e){const d=JSON.parse(e.postData.contents);
      SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow(
      [new Date(),d.name,d.email,d.phone,d.topic,d.dates_of_interest,d.message,d.newsletter,d.trip,d.page,d.referrer,JSON.stringify(d.utm)]);
      return ContentService.createTextOutput('ok');}
Deploy → New deployment → Web app → execute as Me, access: Anyone → copy URL into SHEETS_WEBHOOK_URL.

## Content
- `src/content/trips/*.md` — 35 trips migrated from the WP export (frontmatter merged with the
  corrected SEO metadata). Trips whose WP content lived only in page-builder tabs have a
  `TODO` marker in the Overview — fill from the VOICE docs.
- `src/content/posts/*.md` — 23 blog posts (HTML bodies preserved; tidy as you touch them).
- Taxonomy fixes already applied: Kilimanjaro → Africa, Elbrus → Europe, etc.

## Images
Currently hotlinked to the live WP site so everything renders pre-migration. Before launch:
1. Get the originals locally — either run `bash download-itcog-media.sh` from the project root,
   or download the SiteGround zip of `wp-content/uploads` and extract into `src/assets/uploads/`.
2. Run `node scripts/localize-media.mjs` — copies files to `public/uploads/`, rewrites all
   content URLs to local paths, and reports anything still missing.
3. `npm run build` — done. (Later upgrade: move to astro:assets imports for AVIF/WebP variants.)

## Redirects
`public/_redirects` is generated from the migration map (old WP URLs → new IA, 301s).
Cloudflare Pages reads this file natively.

## Structure
    src/content.config.ts        zod schemas for trips + posts collections
    src/layouts/Base.astro       header / footer / sticky CTA
    src/pages/itinerary/[slug]   trip template (validated Haute Route design)
    src/pages/[hub]/             ski · climb · seven-summits · rock-climbing · trek
    src/components/LeadForm      posts JSON to /api/lead with UTM + referrer capture
    functions/api/lead.js        Pages Function — Turnstile + 3 sinks, succeeds if ≥1 delivers
