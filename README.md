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

## How it is hosted
- Source code: https://github.com/drich8845-hue/vartavihari (branch `main`)
- On every push, GitHub Actions builds the site and commits the finished files to the `deploy` branch.
- Hostinger (Premium Web Hosting) pulls the `deploy` branch into `public_html` through hPanel → Advanced → **Git**, triggered by a webhook on the GitHub repository.
- `htaccess.txt` becomes `.htaccess` on the server (HTTPS, no-www redirect, 404 page).

### One-time Hostinger setup
1. hPanel → Websites → **Add website** → empty / custom website → domain `vaartavihari.in` → on the Premium Web Hosting plan (renews 2030).
2. File Manager → `public_html` → delete the default files so the folder is empty.
3. Website → Advanced → **Git** → Repository `https://github.com/drich8845-hue/vartavihari.git`, Branch `deploy`, Directory empty → Create → **Deploy**.
4. On the same page turn on **Auto deployment** and copy the webhook URL. On GitHub: repository → Settings → Webhooks → Add webhook → paste it into Payload URL → Add.
5. Security → **SSL** → install the free SSL for vaartavihari.in.
6. DNS (Domains → vaartavihari.in → DNS records): the `A` record for `@` must point to the hosting plan's IP address (hPanel shows it), with `www` as a CNAME to `vaartavihari.in`. Remove any GitHub addresses (185.199.x.x).

## After going live
- Add the site to Google Search Console and submit `https://vaartavihari.in/sitemap.xml`.
- Change `contact@vaartavihari.in` in `pages/contact.md` to an email you actually read.
- Apply for AdSense once you have about 25–30 quality posts.
