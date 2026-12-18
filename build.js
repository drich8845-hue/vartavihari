// Builds the static site from posts/*.md and pages/*.md into dist/.
// Run: node build.js
const fs = require("fs");
const path = require("path");
const { marked } = require("marked");
const site = require("./site.config.js");

const ROOT = __dirname;
const OUT = path.join(ROOT, "dist");
const catBySlug = Object.fromEntries(site.categories.map((c) => [c.slug, c]));

// ---------- helpers ----------
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function parseFrontMatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data = {};
  let listKey = null;
  for (const line of m[1].split(/\r?\n/)) {
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) {
      data[listKey].push(item[1].trim().replace(/^["']|["']$/g, ""));
      continue;
    }
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!kv) continue;
    const [, k, v] = kv;
    if (v === "") {
      data[k] = [];
      listKey = k;
    } else {
      data[k] = v.trim().replace(/^["']|["']$/g, "");
      listKey = null;
    }
  }
  return { data, body: m[2] };
}

const knDate = (d) =>
  new Intl.DateTimeFormat("kn-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);

function write(rel, content) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function readingTime(text) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 90)); // Kannada words are long; ~90 words a minute
}

// ---------- load content ----------
function loadPosts() {
  const dir = path.join(ROOT, "posts");
  if (!fs.existsSync(dir)) return [];
  const posts = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".md"))) {
    const { data, body } = parseFrontMatter(fs.readFileSync(path.join(dir, f), "utf8"));
    const fm = f.match(/^(\d{4}-\d{2}-\d{2})-(.+)\.md$/);
    if (!fm) {
      console.warn(`Skipping ${f}: file name must look like YYYY-MM-DD-slug.md`);
      continue;
    }
    const date = new Date(data.date || `${fm[1]}T08:00:00+05:30`);
    if (date > new Date()) continue; // scheduled for later
    const category = catBySlug[data.category] ? data.category : "news";
    posts.push({
      ...data,
      slug: fm[2],
      date,
      category,
      url: `/posts/${fm[2]}/`,
      html: marked.parse(body),
      minutes: readingTime(body),
      sources: Array.isArray(data.sources) ? data.sources : [],
      tags: Array.isArray(data.tags) ? data.tags : []
    });
  }
  return posts.sort((a, b) => b.date - a.date);
}

function loadPages() {
  const dir = path.join(ROOT, "pages");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const { data, body } = parseFrontMatter(fs.readFileSync(path.join(dir, f), "utf8"));
      const slug = f.replace(/\.md$/, "");
      return { ...data, slug, url: `/${slug}/`, html: marked.parse(body) };
    });
}

// ---------- templates ----------
function layout({ title, description, url, image, body, type = "website", jsonld }) {
  const fullTitle = title ? `${title} | ${site.title}` : `${site.title} — ${site.tagline}`;
  const canonical = site.url + url;
  const ogImage = image ? (image.startsWith("http") ? image : site.url + image) : `${site.url}/assets/og-default.svg`;
  const nav = site.categories
    .map((c) => `<a href="/category/${c.slug}/" style="--c:${c.color}">${esc(c.name)}</a>`)
    .join("");
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || site.description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title || site.title)}">
<meta property="og:description" content="${esc(description || site.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta property="og:locale" content="kn_IN">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="${esc(site.title)}" href="/feed.xml">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Kannada:wght@400;600;700&family=Noto+Serif+Kannada:wght@600;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ""}
</head>
<body>
<header class="masthead">
  <div class="wrap top">
    <span class="today">${knDate(new Date())}</span>
    <a class="brand" href="/"><span class="brand-kn">${esc(site.title)}</span><span class="brand-en">${esc(site.titleLatin)}</span></a>
    <a class="rss" href="/feed.xml">RSS</a>
  </div>
  <nav class="wrap nav"><a href="/">ಮುಖಪುಟ</a>${nav}</nav>
</header>
<main class="wrap">
${body}
</main>
<footer class="footer">
  <div class="wrap">
    <p class="f-brand">${esc(site.title)}</p>
    <p>${esc(site.tagline)}</p>
    <p class="f-links"><a href="/about/">ನಮ್ಮ ಬಗ್ಗೆ</a> · <a href="/contact/">ಸಂಪರ್ಕ</a> · <a href="/privacy/">ಗೌಪ್ಯತಾ ನೀತಿ</a> · <a href="/disclaimer/">ಹಕ್ಕು ನಿರಾಕರಣೆ</a></p>
    <p class="copy">© ${year} ${esc(site.domain)}</p>
  </div>
</footer>
</body>
</html>`;
}

function card(p, big = false) {
  const c = catBySlug[p.category];
  const thumb = p.image
    ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">`
    : `<div class="ph" style="--c:${c.color}"><span>${esc(c.name)}</span></div>`;
  return `<article class="card${big ? " big" : ""}">
  <a class="thumb" href="${p.url}">${thumb}</a>
  <div class="card-body">
    <a class="cat" href="/category/${c.slug}/" style="--c:${c.color}">${esc(c.name)}</a>
    <h2><a href="${p.url}">${esc(p.title)}</a></h2>
    ${p.summary ? `<p class="sum">${esc(p.summary)}</p>` : ""}
    <p class="meta">${knDate(p.date)} · ${p.minutes} ನಿಮಿಷ ಓದು</p>
  </div>
</article>`;
}

function pager(base, page, pages) {
  if (pages <= 1) return "";
  const href = (n) => (n === 1 ? base : `${base}page/${n}/`);
  return `<nav class="pager">${page > 1 ? `<a href="${href(page - 1)}">← ಹಿಂದಿನ</a>` : "<span></span>"}<span>ಪುಟ ${page} / ${pages}</span>${
    page < pages ? `<a href="${href(page + 1)}">ಮುಂದಿನ →</a>` : "<span></span>"
  }</nav>`;
}

function listPages(base, posts, heading, intro, featured) {
  const per = site.postsPerPage;
  const pages = Math.max(1, Math.ceil(posts.length / per));
  for (let i = 1; i <= pages; i++) {
    const slice = posts.slice((i - 1) * per, i * per);
    let body = heading ? `<section class="sec-head"><h1>${esc(heading)}</h1>${intro ? `<p>${esc(intro)}</p>` : ""}</section>` : "";
    if (!slice.length) body += `<p class="empty">ಶೀಘ್ರದಲ್ಲೇ ಹೊಸ ಲೇಖನಗಳು ಬರಲಿವೆ.</p>`;
    else if (featured && i === 1) {
      body += `<section class="lead">${card(slice[0], true)}<div class="lead-side">${slice
        .slice(1, 4)
        .map((p) => card(p))
        .join("")}</div></section>`;
      body += featured(slice.slice(4));
    } else body += `<section class="grid">${slice.map((p) => card(p)).join("")}</section>`;
    body += pager(base, i, pages);
    write(path.join(base, i === 1 ? "" : `page/${i}/`, "index.html"), layout({
      title: heading && i === 1 ? heading : heading ? `${heading} — ಪುಟ ${i}` : i > 1 ? `ಪುಟ ${i}` : "",
      description: intro,
      url: i === 1 ? base : `${base}page/${i}/`,
      body
    }));
  }
}

function postPage(p, all) {
  const c = catBySlug[p.category];
  const shareUrl = encodeURIComponent(site.url + p.url);
  const shareText = encodeURIComponent(p.title);
  const related = all.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 3);
  const sources = p.sources.length
    ? `<aside class="sources"><h3>ಮೂಲಗಳು</h3><ul>${p.sources
        .map((s) => `<li><a href="${esc(s)}" rel="nofollow noopener" target="_blank">${esc(new URL(s).hostname.replace(/^www\./, ""))}</a></li>`)
        .join("")}</ul></aside>`
    : "";
  const body = `<article class="post">
  <a class="cat" href="/category/${c.slug}/" style="--c:${c.color}">${esc(c.name)}</a>
  <h1>${esc(p.title)}</h1>
  ${p.summary ? `<p class="dek">${esc(p.summary)}</p>` : ""}
  <p class="meta">${esc(p.author || "ವಾರ್ತಾ ವಿಹಾರಿ ಡೆಸ್ಕ್")} · ${knDate(p.date)} · ${p.minutes} ನಿಮಿಷ ಓದು</p>
  ${p.image ? `<figure class="hero"><img src="${esc(p.image)}" alt="${esc(p.title)}">${p.image_credit ? `<figcaption>${esc(p.image_credit)}</figcaption>` : ""}</figure>` : ""}
  <div class="content">${p.html}</div>
  ${sources}
  <div class="share">ಹಂಚಿಕೊಳ್ಳಿ:
    <a href="https://wa.me/?text=${shareText}%20${shareUrl}" target="_blank" rel="noopener">WhatsApp</a>
    <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener">Facebook</a>
    <a href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" target="_blank" rel="noopener">X</a>
  </div>
</article>
${related.length ? `<section class="related"><h2>ಇನ್ನಷ್ಟು ${esc(c.name)}</h2><div class="grid">${related.map((r) => card(r)).join("")}</div></section>` : ""}`;
  const jsonld = {
    "@context": "https://schema.org",
    "@type": p.category === "news" ? "NewsArticle" : "BlogPosting",
    headline: p.title,
    description: p.summary || "",
    datePublished: p.date.toISOString(),
    inLanguage: "kn",
    author: { "@type": "Organization", name: p.author || site.title },
    publisher: { "@type": "Organization", name: site.title, url: site.url },
    mainEntityOfPage: site.url + p.url,
    ...(p.image ? { image: p.image.startsWith("http") ? p.image : site.url + p.image } : {})
  };
  write(path.join(p.url, "index.html"), layout({ title: p.title, description: p.summary, url: p.url, image: p.image, body, type: "article", jsonld }));
}

// ---------- build ----------
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

function build() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  copyDir(path.join(ROOT, "assets"), path.join(OUT, "assets"));
  copyDir(path.join(ROOT, "images"), path.join(OUT, "images"));

  const posts = loadPosts();
  const pages = loadPages();

  // Home: lead story + latest, then a strip per category
  listPages("/", posts, "", site.description, (rest) => {
    let html = rest.length ? `<section class="grid">${rest.map((p) => card(p)).join("")}</section>` : "";
    for (const c of site.categories) {
      const inCat = posts.filter((p) => p.category === c.slug).slice(0, 3);
      if (!inCat.length) continue;
      html += `<section class="strip"><h2 style="--c:${c.color}"><a href="/category/${c.slug}/">${esc(c.name)} →</a></h2><div class="grid">${inCat
        .map((p) => card(p))
        .join("")}</div></section>`;
    }
    return html;
  });

  for (const c of site.categories) listPages(`/category/${c.slug}/`, posts.filter((p) => p.category === c.slug), c.name, c.desc);
  for (const p of posts) postPage(p, posts);
  for (const pg of pages)
    write(path.join(pg.url, "index.html"), layout({ title: pg.title, description: pg.summary, url: pg.url, body: `<article class="post page"><h1>${esc(pg.title)}</h1><div class="content">${pg.html}</div></article>` }));

  write("404.html", layout({ title: "ಪುಟ ಸಿಗಲಿಲ್ಲ", url: "/404.html", body: `<section class="sec-head"><h1>ಕ್ಷಮಿಸಿ, ಈ ಪುಟ ಸಿಗಲಿಲ್ಲ</h1><p><a href="/">ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ</a></p></section>` }));

  // RSS
  const items = posts.slice(0, 30).map((p) => `<item><title>${esc(p.title)}</title><link>${site.url}${p.url}</link><guid>${site.url}${p.url}</guid><pubDate>${p.date.toUTCString()}</pubDate><category>${esc(catBySlug[p.category].name)}</category><description>${esc(p.summary || "")}</description></item>`).join("");
  write("feed.xml", `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.title)}</title><link>${site.url}</link><description>${esc(site.description)}</description><language>kn</language>${items}</channel></rss>`);

  // Sitemap
  const urls = ["/", ...site.categories.map((c) => `/category/${c.slug}/`), ...pages.map((p) => p.url), ...posts.map((p) => p.url)];
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${site.url}${u}</loc></url>`).join("")}</urlset>`);
  write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
  // Web server settings for Hostinger (Apache): HTTPS, 404 page, caching
  fs.copyFileSync(path.join(ROOT, "htaccess.txt"), path.join(OUT, ".htaccess"));

  console.log(`Built ${posts.length} posts, ${pages.length} pages into dist/`);
}

build();
