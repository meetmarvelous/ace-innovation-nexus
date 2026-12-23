# SEO & GEO Action Plan: aceinnovationnexus.com

This plan responds to the SEOptimer audit. Part 1 lists what is now in the codebase. Part 2 lists what has to be done outside the code: DNS, accounts and outreach.

## Part 1: Done in code

| Audit item | What changed |
|---|---|
| robots.txt | `public/robots.txt` allows all crawlers, including GPTBot, ClaudeBot, PerplexityBot and Google-Extended. It blocks `/admin` and links the sitemap. |
| XML sitemap | `public/sitemap.xml` lists all 8 public URLs. |
| llms.txt | `public/llms.txt` holds a plain-text company summary, services, leadership, contacts and pages for LLMs. |
| Title too long | Home title is now 56 chars. Each route has its own title of 60 chars or fewer (`src/seo.ts`). |
| Meta description too long | Each description is 155 chars or fewer, unique per route. |
| Duplicate H1 | Home, 1% Club and Our Work each have exactly one `<h1>`. |
| Canonical tag | Set in the static HTML for every route and kept in sync on client-side navigation. |
| Schema / Identity / Local Business | JSON-LD `@graph` in `index.html` includes Organization (logo, founder, team, contact, sameAs), ProfessionalService (LocalBusiness subtype, Jericho, Ibadan address, phone, services), WebSite and WebPage. `/work` has CollectionPage schema. |
| Keywords across tags | Titles, descriptions, H1/H2s, alt text and schema use the core terms: digital marketing agency, Ibadan, Nigeria, branding, web development and so on. |
| Thin content / rendered content (GEO) | `index.html` and `work.html` now ship about 400 words of real, crawlable HTML inside `#root`, which React replaces on load. At build time each route gets its own HTML file (`dist/about.html` etc.) with the correct title, description, canonical and H1. `vercel.json` rewrites clean URLs to them. |
| Crawlable navigation | Header and footer nav are now real `<a href>` links instead of `<button>`s, so crawlers can follow them. |
| Address & phone on site | The footer shows the address, phone/WhatsApp and email. |
| X Cards / Open Graph | Full `twitter:*` and `og:*` tags, plus a new 1200×630 share image (`/images/og-image.jpg`). |
| Analytics / Facebook Pixel | `src/lib/analytics.ts` adds GA4 and Meta Pixel, loaded after page load and only when `VITE_GA_MEASUREMENT_ID` / `VITE_FB_PIXEL_ID` are set. It tracks SPA page views and a `generate_lead` / `Lead` event when the consultation form is submitted. |
| Optimize images | Team photos are downsized from up to 2560px to 512px, about 90% smaller. Large PNGs have WebP versions, about 90% smaller, and the code uses them. |
| Image width/height | Every `<img>` has explicit `width`/`height`. Images below the fold use `loading="lazy"`, and the hero uses `fetchpriority="high"`. |
| Render-blocking resources | Google Fonts moved from a CSS `@import` to a non-blocking `<link>`. The hero image is preloaded. Admin and secondary views are lazy-loaded, so the 68 KB admin portal no longer ships to visitors. |
| Caching | Long-lived cache headers for `/assets`, `/images` and `/logos` in `vercel.json`, plus `X-Robots-Tag: noindex` on `/admin`. |

### Turn on analytics
In Vercel → Project → Settings → Environment Variables, add:
- `VITE_GA_MEASUREMENT_ID`: from Google Analytics → Admin → Data Streams (format `G-XXXXXXXXXX`)
- `VITE_FB_PIXEL_ID`: from Meta Events Manager → Data Sources

Then redeploy.

## Part 2: Do outside the code

### 1. Submit to search engines (do first, about 15 min)
- Google Search Console: add the `https://www.aceinnovationnexus.com` property, verify it with a DNS TXT record, submit `sitemap.xml`, and request indexing for `/`, `/about` and `/our-work`.
- Bing Webmaster Tools: import from Search Console. Bing feeds ChatGPT search and Copilot, so it matters for GEO.

### 2. Email DNS records: SPF and DMARC (at your domain registrar or DNS host)
The site uses a Gmail address. If you set up Google Workspace on the domain, add the records below. If no mail is sent from the domain at all, use the "no mail" SPF instead.

| Type | Host | Value |
|---|---|---|
| TXT | `@` | `v=spf1 include:_spf.google.com ~all` (Google Workspace) **or** `v=spf1 -all` (domain sends no email) |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@aceinnovationnexus.com; fo=1` |

Start DMARC at `p=none`. After 2–4 weeks of clean reports, move it to `p=quarantine`. Keep only one SPF record per domain.

### 3. Google Business Profile (highest-value local SEO step)
Create or claim a profile at business.google.com:
- Category: Marketing agency, with secondary categories Advertising agency and Website designer
- Address: Jericho, Ibadan, the same wording as the site
- Phone: +234 813 391 5634
- Website: https://www.aceinnovationnexus.com
- Add photos and services, and ask happy clients for reviews.

Keep the name, address and phone (NAP) identical everywhere.

### 4. Social profiles (Facebook, LinkedIn, YouTube)
1. Create a Facebook Page and a YouTube channel, and recover or recreate the LinkedIn Company Page. A company page is better than the current personal `/in/` profile.
2. Use the same name, logo, description, website link and NAP on each.
3. Add each URL to `sameAs` in the JSON-LD in `index.html`, and to the footer icons in `src/components/Footer.tsx`. The LinkedIn icon is already there, commented out.

### 5. Link building strategy (high priority)
Aim for 3–5 quality links a month. Ordered by effort and payoff:
1. **Client credits:** ask every associated brand (Coxwell, Academy Suites, Bellagio, BBFRESH, Tolu Medical Centre and the others) to add a "Website/Marketing by Ace Innovation Nexus" footer link or a partners mention. These are relevant local links, and you already have the relationships.
2. **Nigerian business directories:** VConnect, BusinessList.com.ng, Finelib, Nigeria Galleria, plus Clutch, GoodFirms, DesignRush and Sortlist for agencies.
3. **Partners and training:** the ACEDEMY and 1% Club partners, the HP LIFE program and any schools you train with. Ask for a link on their partner pages.
4. **Publish linkable content:** turn the existing "Insights" topics (SEO vs paid ads, fast websites in Nigeria, branding and sales) into full blog posts on the site. Share them on LinkedIn and Nairaland, and pitch data-led pieces to TechCabal, Techpoint Africa and BusinessDay.
5. **PR:** pitch founder stories and client results to Ibadan and Nigerian business media. Use HARO alternatives such as Qwoted or Featured.com for expert quotes.
6. **Avoid** paid link farms and PBNs. They risk a Google penalty.

### 6. Keep GEO strong
- Update `public/llms.txt` and the JSON-LD when services, team or contacts change.
- Add new pages to `public/sitemap.xml`, to `PAGES` in `src/seo.ts`, which generates their static HTML, and to the rewrites in `vercel.json`.
- Next step for the biggest content gain: add a blog or insights route with full articles, and an FAQ section with `FAQPage` schema. LLMs quote both readily.
