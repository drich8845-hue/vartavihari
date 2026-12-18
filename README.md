# ವಾರ್ತಾ ವಿಹಾರಿ — vaartavihari.in

A Kannada news and blog site. Posts are Markdown files. GitHub builds and publishes the site for free on GitHub Pages.

## Folders
- `posts/` — live articles (`YYYY-MM-DD-slug.md`)
- `drafts/` — articles waiting for your approval (kept private, not uploaded)
- `pages/` — About, Contact, Privacy, Disclaimer
- `images/` — post photos. Add one with `node tools/photo.js search "words"`, then `node tools/photo.js get "File:Name.jpg" <post-file-name>`. Free-licensed Wikimedia Commons photos only, with the credit line it prints.
- `site.config.js` — site name, tagline, categories

## Daily routine
1. Every morning at about 6:35, the scheduled task "ವಾರ್ತಾ ವಿಹಾರಿ – daily Kannada drafts" writes 3 drafts to `drafts/`, plus a `_REVIEW-<date>.txt` summary.
2. Read each draft, fix anything wrong, and delete the `<!-- REVIEW NOTE -->` line.
3. Publish:
   ```
   node publish.js              # list drafts
   node publish.js films        # publish drafts whose name contains "films"
   node publish.js --all        # publish all drafts
   ```
4. Upload to the live site:
   ```
   git add -A
   git commit -m "New posts"
   git push
   ```
   GitHub rebuilds the site within about a minute.

Preview locally: `npm run preview`, then open http://localhost:4000

## How it is hosted
- Source code: https://github.com/drich8845-hue/vartavihari (branch `main`)
- Hostinger Premium Web Hosting (plan to 2030) has a "Web app" for vaartavihari.in connected to this GitHub repository.
- On every push to `main`, Hostinger runs `npm run build` and publishes the `dist` folder automatically. Settings: hPanel → Websites → vaartavihari.in.
- DNS is managed by Hostinger (`@` ALIAS and `www` CNAME to `vaartavihari.in.cdn.hstgr.net`). Don't change these.
- The GitHub Action also builds a copy into the `deploy` branch. It's only a backup and isn't used by Hostinger.

## After going live
- Add the site to Google Search Console and submit `https://vaartavihari.in/sitemap.xml`.
- Change `contact@vaartavihari.in` in `pages/contact.md` to an email you actually read.
- Apply for AdSense once you have about 25–30 quality posts.
