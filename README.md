# ವಾರ್ತಾ ವಿಹಾರಿ — vaartavihari.in

A Kannada news and blog site. Posts are Markdown files. GitHub builds and publishes the site for free on GitHub Pages.

## Folders
- `posts/` — live articles (`YYYY-MM-DD-slug.md`)
- `drafts/` — articles waiting for your approval (kept private, not uploaded)
- `pages/` — About, Contact, Privacy, Disclaimer
- `images/` — put photos here and use `image: /images/photo.jpg` in a post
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

## Going live (one time)
1. Create a free account at github.com and a new **public** repository named `vartavihari`.
2. In this folder:
   ```
   git remote add origin https://github.com/<your-username>/vartavihari.git
   git push -u origin main
   ```
3. On GitHub: repository → Settings → Pages → Source: **GitHub Actions**.
4. Settings → Pages → Custom domain: `vaartavihari.in` → Save. Once it's verified, tick **Enforce HTTPS**.
5. At your domain registrar's DNS settings for vaartavihari.in, add:
   - four `A` records for `@`: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
   - a `CNAME` record for `www` pointing to `<your-username>.github.io`
   - Delete any old A/CNAME records left over from your previous host.
6. DNS can take a few hours to update.

### DNS at Hostinger (vaartavihari.in)
hPanel → Domains → vaartavihari.in → DNS / Nameservers → DNS records.
- The nameservers must be Hostinger's (`ns1.dns-parking.com`, `ns2.dns-parking.com`), or your changes here won't apply.
- Delete the old `A` record for `@`, any `AAAA` records for `@`, and the old `CNAME` for `www`.
- Add: `A` · `@` → 185.199.108.153 / .109.153 / .110.153 / .111.153 (4 records, TTL 3600)
- Add: `CNAME` · `www` → `<your-username>.github.io`
- Recommended: on GitHub, open your profile Settings → Pages → Add a domain. Add the `TXT` record it gives you in Hostinger. This stops anyone else from using your domain on GitHub.

## After going live
- Add the site to Google Search Console and submit `https://vaartavihari.in/sitemap.xml`.
- Change `contact@vaartavihari.in` in `pages/contact.md` to an email you actually read.
- Apply for AdSense once you have about 25–30 quality posts.
