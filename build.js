// Builds the static site from posts/*.md and pages/*.md into dist/.
// Run: node build.js
const fs = require("fs");
const path = require("path");
const { marked } = require("marked");
const site = require("./site.config.js");

const ROOT = __dirname;
const OUT = path.join(ROOT, "dist");
// The site's design is inlined into every page, so a page can never show without its layout
// (an external stylesheet can fail on slow mobile networks or be held by the host's security filter).
// Version tag for site.js, so browsers fetch a fresh copy whenever the script changes.
const JS_VER = require("crypto").createHash("md5").update(fs.readFileSync(path.join(ROOT, "assets", "site.js"))).digest("hex").slice(0, 8);
const CSS = fs
  .readFileSync(path.join(ROOT, "assets", "style.css"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s*\n\s*/g, "\n")
  .trim();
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

const fmt = (opts) => new Intl.DateTimeFormat("kn-IN", { timeZone: "Asia/Kolkata", ...opts });
const knDate = (d) => fmt({ day: "numeric", month: "long", year: "numeric" }).format(d);
const dayKey = (d) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD in IST
const knDay = (d) => fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
const knTime = (d) => fmt({ hour: "numeric", minute: "2-digit" }).format(d);

function write(rel, content) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function readingTime(text) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 90)); // Kannada words are long; ~90 words a minute
}

// ---------- icons ----------
const ICON = {
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2V5Z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12h7M7 15h4"/>',
  tech: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  entertainment: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M7 5l2 4M12 5l2 4M17 5l2 4"/><path d="m10.5 12.5 4 2-4 2z"/>',
  culture: '<path d="M12 3c1.6 2.2 2.4 3.8 2.4 5.1A2.4 2.4 0 0 1 12 10.5a2.4 2.4 0 0 1-2.4-2.4C9.6 6.8 10.4 5.2 12 3Z"/><path d="M4 13h16c-.8 3.6-4 6-8 6s-7.2-2.4-8-6Z"/><path d="M8 21h8"/>',
  farming: '<path d="M12 21V11"/><path d="M12 11c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5Z"/><path d="M12 14c0-3-2.4-5-6-5 0 3 2.4 5 6 5Z"/><path d="M4 21h16"/>',
  gadgets: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20M9 19l.5-3h5l.5 3"/>',
  astrology: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  rss: '<path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14"/><circle cx="6" cy="18" r="1.4"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  wa: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.1Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2Z"/>',
  fb: '<path d="M14 8h2V5h-2a3 3 0 0 0-3 3v2H9v3h2v6h3v-6h2l.5-3H14V8.5c0-.3.2-.5.5-.5Z"/>',
  x: '<path d="M5 5l14 14M19 5 5 19"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
};
const icon = (name, cls = "i") =>
  `<svg class="${cls}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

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
      html: wrapTables((/^rashi-/.test(data.series || "") ? rashiAnchors : (h) => h)(marked.parse(body.replace(/<!--[\s\S]*?-->/g, "")))),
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

// ---------- analytics ----------
// Google Analytics 4. Runs only on the live domain, so local previews are not counted.
// Advertising features stay off: it only counts visits.
const ANALYTICS = site.gaId
  ? `<script>if(["${site.domain}","www.${site.domain}"].includes(location.hostname)){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${site.gaId}",{allow_google_signals:false,allow_ad_personalization_signals:false});var gs=document.createElement("script");gs.async=true;gs.src="https://www.googletagmanager.com/gtag/js?id=${site.gaId}";document.head.appendChild(gs)}</script>`
  : "";

// ---------- components ----------
// AI-generated illustrations are always labelled (front matter: image_ai: true).
const isAI = (p) => String(p.image_ai || "").toLowerCase() === "true";
const AI_CREDIT = "ಸಾಂಕೇತಿಕ ಚಿತ್ರ · AI ರಚಿತ";

// Designed cover art used when a post has no photo.
function cover(p, cls = "") {
  const c = catBySlug[p.category];
  if (p.image) return `<div class="media ${cls}"><img src="${esc(p.image)}" alt="${esc(p.image_alt || p.title)}" loading="${cls.includes("eager") ? "eager" : "lazy"}" decoding="async">${isAI(p) ? `<span class="ai-badge">AI ಚಿತ್ರ</span>` : ""}</div>`;
  return `<div class="media cover ${cls}" style="--c:${c.color}" aria-hidden="true">
  ${icon(c.slug, "cover-bg")}
  <span class="cover-tag">${icon(c.slug, "cover-ic")}${esc(c.name)}</span>
  <span class="cover-mark">ವಾರ್ತಾ ವಿಹಾರಿ</span>
</div>`;
}

const kicker = (p) => {
  const c = catBySlug[p.category];
  return `<a class="kicker" href="/category/${c.slug}/" style="--c:${c.color}">${esc(c.name)}</a>`;
};
const meta = (p) => `<span class="meta">${icon("clock")}${knDate(p.date)}<span class="dot"></span>${p.minutes} ನಿಮಿಷ ಓದು</span>`;

function storyLead(p) {
  return `<article class="lead-story">
  <a href="${p.url}" class="lead-link">${cover(p, "r-16x9")}</a>
  <div class="lead-body">
    ${kicker(p)}
    <h2 class="h-xl"><a href="${p.url}">${esc(p.title)}</a></h2>
    ${p.summary ? `<p class="dek">${esc(p.summary)}</p>` : ""}
    ${meta(p)}
  </div>
</article>`;
}

function storyCard(p, opts = {}) {
  return `<article class="card${opts.flat ? " flat" : ""}">
  <a href="${p.url}">${cover(p, "r-16x9")}</a>
  <div class="card-body">
    ${kicker(p)}
    <h3 class="h-md"><a href="${p.url}">${esc(p.title)}</a></h3>
    ${opts.sum && p.summary ? `<p class="sum">${esc(p.summary)}</p>` : ""}
    ${meta(p)}
  </div>
</article>`;
}

// Small thumbnail + headline, used to fill the front block under the lead story.
function storyMini(p) {
  return `<article class="mini">
  <a href="${p.url}" class="mini-thumb">${cover(p, "r-16x9")}</a>
  <div>
    ${kicker(p)}
    <h4 class="h-sm"><a href="${p.url}">${esc(p.title)}</a></h4>
  </div>
</article>`;
}

function storyRow(p, n) {
  return `<li class="row">
  ${n ? `<span class="num">${n}</span>` : ""}
  <div>
    ${kicker(p)}
    <h4 class="h-sm"><a href="${p.url}">${esc(p.title)}</a></h4>
    <span class="meta">${knDate(p.date)}</span>
  </div>
</li>`;
}

function sectionHead(title, color, href) {
  return `<div class="sec-title" style="--c:${color || "var(--brand)"}"><h2>${esc(title)}</h2>${
    href ? `<a href="${href}" class="more">ಎಲ್ಲಾ ನೋಡಿ ${icon("arrow")}</a>` : ""
  }</div>`;
}

function pager(base, page, pages) {
  if (pages <= 1) return "";
  const href = (n) => (n === 1 ? base : `${base}page/${n}/`);
  return `<nav class="pager">${page > 1 ? `<a href="${href(page - 1)}">← ಹಿಂದಿನ</a>` : "<span></span>"}<span>ಪುಟ ${page} / ${pages}</span>${
    page < pages ? `<a href="${href(page + 1)}">ಮುಂದಿನ →</a>` : "<span></span>"
  }</nav>`;
}

// Tables scroll sideways inside their own box on phones instead of squeezing the text.
const wrapTables = (html) => html.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, "</table></div>");

// ---------- daily rashi bhavishya ----------
const RASHIS = ["ಮೇಷ", "ವೃಷಭ", "ಮಿಥುನ", "ಕರ್ಕಾಟಕ", "ಸಿಂಹ", "ಕನ್ಯಾ", "ತುಲಾ", "ವೃಶ್ಚಿಕ", "ಧನು", "ಮಕರ", "ಕುಂಭ", "ಮೀನ"];
const isRashi = (p) => p.series === "rashi-weekly" || p.series === "rashi-daily";

// Give each rashi heading an id so the home-page box can link straight to it.
function rashiAnchors(html) {
  return html.replace(/<h([23])>([^<]*)<\/h\1>/g, (m, lvl, text) => {
    const i = RASHIS.findIndex((r) => text.trim().startsWith(r));
    return i === -1 ? m : `<h${lvl} id="rashi-${i + 1}" class="rashi-h">${text}</h${lvl}>`;
  });
}

// A scrolling strip at the top of the home page: this week's rashi bhavishya, one link per rashi.
function rashiStrip(posts) {
  const p = posts.find(isRashi);
  if (!p || Date.now() - p.date.getTime() > 7 * 86400000) return "";
  const items = RASHIS.map((r, i) => `<a href="${p.url}#rashi-${i + 1}">${r}</a>`).join('<span class="sep">◆</span>');
  return `<div class="ticker rashi-strip"><div class="wrap ticker-in"><a class="ticker-label" href="${p.url}">${icon("astrology")}ವಾರ ಭವಿಷ್ಯ · ${esc(p.week || knDate(p.date))}</a><div class="ticker-track"><div class="ticker-move">${items}<span class="sep">◆</span>${items}<span class="sep">◆</span></div></div></div></div>`;
}
function rashiBox(posts) {
  const p = posts.find(isRashi);
  if (!p || Date.now() - p.date.getTime() > 7 * 86400000) return ""; // hide once the week is over
  return `<div class="rashi-box">
  <a class="rb-head" href="${p.url}">${icon("astrology", "rb-ic")}<span><strong>ಈ ವಾರದ ರಾಶಿ ಭವಿಷ್ಯ</strong><small>${esc(p.week || knDate(p.date))}</small></span></a>
  <div class="rb-grid">${RASHIS.map((r, i) => `<a href="${p.url}#rashi-${i + 1}">${r}</a>`).join("")}</div>
</div>`;
}

// ---------- "ಇಂದು" side panel: panchanga, gold & silver, arecanut, petrol ----------
// Rates come from data/rates.json (tools/rates.js, refreshed by the daily build); petrol from
// data/fuel.json when present; panchanga is calculated (tools/panchanga.js) for 8 days, and
// site.js shows the reader's current day, so the panel stays right even between builds.
const readJSON = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8")); } catch { return null; } };
const RATES = readJSON("rates.json") || {};
const FUEL = readJSON("fuel.json");
const { panchanga } = require("./tools/panchanga.js");
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const istParts = (d) => { const x = new Date(d.getTime() + 5.5 * 3600000); return { h: x.getUTCHours(), m: x.getUTCMinutes(), day: x.toISOString().slice(0, 10) }; };
function knClock(d, onDay) {
  const { h, m, day } = istParts(d);
  const part = h < 4 ? "ರಾತ್ರಿ" : h < 12 ? "ಬೆಳಿಗ್ಗೆ" : h < 16 ? "ಮಧ್ಯಾಹ್ನ" : h < 19 ? "ಸಂಜೆ" : "ರಾತ್ರಿ";
  const t = `${part} ${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}`;
  return onDay && day > onDay ? `${t} (ಮರುದಿನ)` : t;
}
const shortDate = (ymd) => knDate(new Date(ymd + "T12:00:00+05:30")).replace(/,? \d{4}$/, "");
function change(now, prev) {
  const d = now - prev;
  if (!prev || !d) return `<span class="sp-ch same">—</span>`;
  return `<span class="sp-ch ${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${inr(Math.abs(d)).slice(1)}</span>`;
}
const row = (name, sub, val, extra = "") => `<li><div class="sp-k"><strong>${name}</strong>${sub ? `<small>${sub}</small>` : ""}</div><div class="sp-v">${val}${extra}</div></li>`;

function panchangaPane(ymd, visible) {
  const p = panchanga(ymd);
  const until = (x) => (x.end > p.nextSunrise ? "ಇಡೀ ದಿನ" : `${knClock(x.end, ymd)}ರವರೆಗೆ`);
  return `<div class="sp-day" data-day="${ymd}"${visible ? "" : " hidden"}>
  <p class="sp-lead"><strong>${p.vara}, ${shortDate(ymd)}</strong><span>${p.samvatsara} ಸಂವತ್ಸರ · ${p.masa} ಮಾಸ · ${p.paksha} ಪಕ್ಷ</span></p>
  <ul class="sp-list">
    ${row("ತಿಥಿ", until(p.tithi), `<b>${p.tithi.name}</b>`)}
    ${row("ನಕ್ಷತ್ರ", until(p.nakshatra), `<b>${p.nakshatra.name}</b>`)}
    ${row("ಯೋಗ", until(p.yoga), `<b>${p.yoga.name}</b>`)}
    ${row("ಸೂರ್ಯೋದಯ / ಅಸ್ತ", "", `<b>${knClock(p.sunrise).replace("ಬೆಳಿಗ್ಗೆ ", "")} / ${knClock(p.sunset).replace(/^\S+ /, "")}</b>`)}
    ${row("ರಾಹು ಕಾಲ", "", `<b class="warn">${knClock(p.rahu[0]).replace(/^\S+ /, "")} – ${knClock(p.rahu[1]).replace(/^\S+ /, "")}</b>`)}
    ${row("ಯಮಗಂಡ", "", `<b>${knClock(p.yamaganda[0]).replace(/^\S+ /, "")} – ${knClock(p.yamaganda[1]).replace(/^\S+ /, "")}</b>`)}
    ${row("ಗುಳಿಕ ಕಾಲ", "", `<b>${knClock(p.gulika[0]).replace(/^\S+ /, "")} – ${knClock(p.gulika[1]).replace(/^\S+ /, "")}</b>`)}
  </ul>
</div>`;
}

let PANEL_HTML = "";
function sidePanel() {
  return PANEL_HTML || (PANEL_HTML = buildSidePanel());
}
function buildSidePanel() {
  const today = dayKey(new Date());
  const days = Array.from({ length: 8 }, (_, i) => new Date(Date.parse(today + "T12:00:00Z") + i * 86400000).toISOString().slice(0, 10));
  const tabs = [];
  tabs.push({ id: "panchanga", name: "ಪಂಚಾಂಗ", title: "ಇಂದಿನ ಪಂಚಾಂಗ", html: `${days.map((d, i) => panchangaPane(d, i === 0)).join("")}
  <p class="sp-note">ಬೆಂಗಳೂರಿನ ಸಮಯ. ಲಾಹಿರಿ ಅಯನಾಂಶದ ಗಣನೆ; ಊರಿನಿಂದ ಊರಿಗೆ ಕೆಲವು ನಿಮಿಷ ವ್ಯತ್ಯಾಸ ಇರಬಹುದು.</p>` });
  const g = RATES.gold;
  if (g) {
    tabs.push({ id: "gold", name: "ಚಿನ್ನ", title: "ಇಂದಿನ ಚಿನ್ನ, ಬೆಳ್ಳಿ ದರ", html: `<p class="sp-lead"><span>${shortDate(g.date)}, ${g.session === "PM" ? "ಸಂಜೆಯ" : "ಮಧ್ಯಾಹ್ನದ"} ದರ</span></p>
  <ul class="sp-list">
    ${row("ಚಿನ್ನ 24K", "10 ಗ್ರಾಂ · 1 ಗ್ರಾಂ " + inr(g.gold24.now / 10), `<b>${inr(g.gold24.now)}</b>`, change(g.gold24.now, g.gold24.prev))}
    ${row("ಚಿನ್ನ 22K", "10 ಗ್ರಾಂ · 1 ಗ್ರಾಂ " + inr(g.gold22.now / 10), `<b>${inr(g.gold22.now)}</b>`, change(g.gold22.now, g.gold22.prev))}
    ${row("ಬೆಳ್ಳಿ", "1 ಕೆ.ಜಿ", `<b>${inr(g.silver.now)}</b>`, change(g.silver.now, g.silver.prev))}
  </ul>
  <p class="sp-note">ಮೂಲ: <a href="${esc(g.source_url)}" target="_blank" rel="nofollow noopener">IBJA</a>. ಸಗಟು ದರ — 3% GST, ಮೇಕಿಂಗ್ ಶುಲ್ಕ ಸೇರಿಲ್ಲ; ಅಂಗಡಿ ದರ ಬೇರೆ ಇರಬಹುದು. ▲▼ ಹಿಂದಿನ ದಿನಕ್ಕೆ ಹೋಲಿಸಿ.</p>` });
  }
  const a = RATES.areca;
  if (a && a.rows.length) {
    tabs.push({ id: "areca", name: "ಅಡಿಕೆ", title: "ಇಂದಿನ ಅಡಿಕೆ ಧಾರಣೆ", html: `<p class="sp-lead"><span>ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್, ಮಾದರಿ (ಸರಾಸರಿ) ದರ</span></p>
  <ul class="sp-list">${a.rows.map((r) => row(r.name, shortDate(r.date), `<b>${inr(r.price)}</b>`, change(r.price, r.prev))).join("")}</ul>
  <p class="sp-note">ಮೂಲ: <a href="${esc(a.source_url)}" target="_blank" rel="nofollow noopener">Agmarknet</a> (ಭಾರತ ಸರ್ಕಾರ), APMC ವರದಿ. ದಿನಾಂಕ = ಕೊನೆಯ ವಹಿವಾಟಿನ ದಿನ.</p>` });
  }
  if (FUEL && FUEL.rows && FUEL.rows.length) {
    tabs.push({ id: "fuel", name: "ಪೆಟ್ರೋಲ್", title: "ಪೆಟ್ರೋಲ್, ಡೀಸೆಲ್ ದರ", html: `<p class="sp-lead"><strong>ಪೆಟ್ರೋಲ್, ಡೀಸೆಲ್ ದರ</strong><span>ಪ್ರತಿ ಲೀಟರ್ · ${shortDate(FUEL.date)}ರಂದು ಪರಿಶೀಲಿಸಿದ್ದು</span></p>
  <ul class="sp-list">${FUEL.rows.map((r) => row(r.name, r.sub || "", `<b>₹${Number(r.price).toFixed(2)}</b>`)).join("")}</ul>
  <p class="sp-note">ಮೂಲ: ${esc(FUEL.source || "")}</p>` });
  }
  // Gadget buying guides (posts with `panel:`), grouped by budget (`panel_price:` in rupees).
  const KIND = { laptop: "LAPTOP", gaming: "GAMING", mac: "MAC", gpu: "GPU", pc: "PC" };
  const allGuides = LATEST.filter((p) => p.panel);
  if (allGuides.length) {
    const price = (p) => Number(p.panel_price) || 0;
    const bands = [
      { name: "₹50,000 ಒಳಗೆ", test: (v) => v > 0 && v <= 50000 },
      { name: "₹50,000 – ₹1 ಲಕ್ಷ", test: (v) => v > 50000 && v <= 100000 },
      { name: "₹1 ಲಕ್ಷಕ್ಕಿಂತ ಹೆಚ್ಚು", test: (v) => v > 100000 },
      { name: "ಹೋಲಿಕೆ ಮತ್ತು ಹೊಸ ಬಿಡುಗಡೆ", test: (v) => !v },
    ];
    const item = (p) => `<li><a href="${p.url}"><span class="sp-kind k-${esc(p.panel)}">${esc(KIND[p.panel] || p.panel)}</span><span class="sp-gname">${esc(p.panel_label || p.title)}</span><span class="sp-arr" aria-hidden="true">›</span></a></li>`;
    const html = bands
      .map((bd) => {
        const list = allGuides.filter((p) => bd.test(price(p))).sort((x, y) => price(x) - price(y));
        return list.length ? `<p class="sp-band">${bd.name}</p><ul class="sp-guides">${list.map(item).join("")}</ul>` : "";
      })
      .join("");
    tabs.push({ id: "gadgets", name: "ಗ್ಯಾಜೆಟ್", title: "ಲ್ಯಾಪ್‌ಟಾಪ್, Mac, ಗೇಮಿಂಗ್ ಗೈಡ್", html: `${html}<p class="sp-note"><a href="/category/gadgets/">ಎಲ್ಲ ಗ್ಯಾಜೆಟ್ ಲೇಖನಗಳು ›</a></p>` });
  }
  // Separate boxes, prices first, so readers see the rates at a glance (no hidden tabs).
  const box = (t) => `<section class="side-panel sp-${t.id}" aria-label="${t.name}"><div class="sp-top"><span class="sp-title">${t.title}</span></div>${t.html}</section>`;
  const order = ["gold", "areca", "fuel", "panchanga", "gadgets"];
  const sorted = order.map((id) => tabs.find((t) => t.id === id)).filter(Boolean);
  return `<div class="side-stack" id="today-panel" data-fetched="${esc((g && g.fetched_at) || "")}">${sorted.map(box).join("")}</div>`;
}
// One line for phones, where the side panel sits further down the page.
function panelStrip() {
  const g = RATES.gold;
  const ar = RATES.areca && RATES.areca.rows[0];
  const p = panchanga(dayKey(new Date()));
  const bits = [`<span data-strip="tithi">${p.paksha} ${p.tithi.name}</span>`];
  if (g) bits.push(`<span>ಚಿನ್ನ 22K <b>${inr(g.gold22.now / 10)}</b>/ಗ್ರಾಂ</span>`);
  if (ar) bits.push(`<span>ಅಡಿಕೆ ರಾಶಿ <b>${inr(ar.price)}</b>/ಕ್ವಿಂ.</span>`);
  return `<a class="rates-strip" href="#today-panel"><div class="wrap rs-in"><span class="rs-label">ಇಂದು</span>${bits.join("")}<span class="rs-more">ಎಲ್ಲಾ ನೋಡಿ ›</span></div></a>`;
}

// ---------- layout ----------
let LATEST = [];

function layout({ title, description, url, image, body, type = "website", jsonld, active, bodyClass = "", topStrip = "" }) {
  const fullTitle = title ? `${title} | ${site.title}` : `${site.title} — ${site.tagline}`;
  const canonical = site.url + url;
  const ogImage = image ? (image.startsWith("http") ? image : site.url + image) : `${site.url}/assets/og-default.png`; // PNG: WhatsApp and Facebook do not show SVG
  const nav = site.categories
    .map((c) => `<a href="/category/${c.slug}/" style="--c:${c.color}"${active === c.slug ? ' class="on"' : ""}>${esc(c.name)}</a>`)
    .join("");
  const ticker = LATEST.slice(0, 8)
    .map((p) => `<a href="${p.url}">${esc(p.title)}</a>`)
    .join('<span class="sep">◆</span>');
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || site.description)}">
<meta name="theme-color" content="#0e1a2b">
<link rel="canonical" href="${canonical}">
<meta property="og:site_name" content="${esc(site.title)}">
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
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Kannada:wght@400;500;600;700&family=Noto+Serif+Kannada:wght@600;700;800&family=Inter:wght@500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ""}
${ANALYTICS}
${site.adsenseId ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${site.adsenseId}" crossorigin="anonymous"></script>` : ""}
</head>
<body class="${bodyClass}">
<div class="topbar">
  <div class="wrap topbar-in">
    <span class="today">${knDay(new Date())}</span>
    <span class="topbar-links"><a href="/about/">ನಮ್ಮ ಬಗ್ಗೆ</a><a href="/contact/">ಸಂಪರ್ಕ</a><a href="/feed.xml" class="rss">${icon("rss")}RSS</a></span>
  </div>
</div>
<header class="masthead">
  <div class="wrap mast-in">
    <a class="brand" href="/" aria-label="${esc(site.title)} ಮುಖಪುಟ">
      <span class="logo-mark">ವಾ</span>
      <span class="logo-text"><span class="logo-kn">${esc(site.title)}</span><span class="logo-en">${esc(site.titleLatin)} · ಕನ್ನಡ ಸುದ್ದಿ ಮತ್ತು ವಿಚಾರ</span></span>
    </a>
    <p class="mast-tag">${esc(site.tagline)}</p>
  </div>
</header>
<nav class="navbar" aria-label="ವಿಭಾಗಗಳು">
  <div class="wrap nav-in">
    <a href="/" class="home${active === "home" ? " on" : ""}">ಮುಖಪುಟ</a>${nav}
    <a href="/search/" class="search-btn${active === "search" ? " on" : ""}" aria-label="ಹುಡುಕಿ">${icon("search")}</a>
  </div>
</nav>
${
  // The home page already opens with the headline bar, so the ticker would only repeat it.
  ticker && active !== "home"
    ? `<div class="ticker"><div class="wrap ticker-in"><span class="ticker-label"><span class="pulse"></span>ತಾಜಾ</span><div class="ticker-track"><div class="ticker-move">${ticker}<span class="sep">◆</span>${ticker}</div></div></div></div>`
    : ""
}
${topStrip}
${panelStrip()}
<main class="wrap main">
${body.includes('id="today-panel"') ? body : `<div class="rail-wrap"><div class="rail-main">${body}</div><aside class="rail">${sidePanel()}</aside></div>`}
</main>
<section class="follow">
  <div class="wrap follow-in">
    <div><h2>ಪ್ರತಿದಿನ ಹೊಸ ಸುದ್ದಿ, ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ</h2><p>ವಿಶ್ವಾಸಾರ್ಹ ಮೂಲಗಳಿಂದ ಪರಿಶೀಲಿಸಿದ ಕನ್ನಡ ಲೇಖನಗಳು — ಸುದ್ದಿ, ತಂತ್ರಜ್ಞಾನ, ಮನರಂಜನೆ ಮತ್ತು ಸಂಸ್ಕೃತಿ.</p></div>
    <a class="btn" href="/feed.xml">${icon("rss")}RSS ಮೂಲಕ ಅನುಸರಿಸಿ</a>
  </div>
</section>
<footer class="footer">
  <div class="wrap foot-grid">
    <div class="foot-brand">
      <a class="brand light" href="/"><span class="logo-mark">ವಾ</span><span class="logo-text"><span class="logo-kn">${esc(site.title)}</span><span class="logo-en">${esc(site.domain)}</span></span></a>
      <p>${esc(site.description)}</p>
    </div>
    <div><h3>ವಿಭಾಗಗಳು</h3><ul>${site.categories.map((c) => `<li><a href="/category/${c.slug}/">${esc(c.name)}</a></li>`).join("")}</ul></div>
    <div><h3>ವಾರ್ತಾ ವಿಹಾರಿ</h3><ul><li><a href="/about/">ನಮ್ಮ ಬಗ್ಗೆ</a></li><li><a href="/contact/">ಸಂಪರ್ಕ</a></li><li><a href="/editorial-policy/">ಸಂಪಾದಕೀಯ ನೀತಿ</a></li><li><a href="/privacy/">ಗೌಪ್ಯತಾ ನೀತಿ</a></li><li><a href="/disclaimer/">ಹಕ್ಕು ನಿರಾಕರಣೆ</a></li></ul></div>
  </div>
  <div class="wrap foot-bottom"><span>© ${year} ${esc(site.title)}. ಎಲ್ಲ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.</span><span>${esc(site.domain)}</span></div>
</footer>
<script src="/assets/site.js?v=${JS_VER}" defer></script>
</body>
</html>`;
}

// ---------- pages ----------
function homePage(posts) {
  if (!posts.length) {
    write("index.html", layout({ url: "/", active: "home", body: `<p class="empty">ಶೀಘ್ರದಲ್ಲೇ ಹೊಸ ಲೇಖನಗಳು ಬರಲಿವೆ.</p>` }));
    return;
  }
  // The newest publishing day's stories ("today's headlines") always take the top of the page:
  // a headline bar, then the lead and the cards beside it. News comes first, then the rest.
  // Weekly horoscope posts get their own box instead of competing for the lead.
  const news = posts.filter((p) => !isRashi(p));
  const topPost = news.find((p) => p.front !== "hide") || news[0]; // posts kept off the front page do not reset the headline bar
  const topDay = topPost ? dayKey(topPost.date) : "";
  // A post with `featured_until: YYYY-MM-DD` stays at the very top (first headline and lead)
  // through that IST date, even after newer days are published — e.g. a festival article.
  const todayIST = dayKey(new Date());
  const isFeatured = (p) => /^\d{4}-\d{2}-\d{2}$/.test(String(p.featured_until || "")) && String(p.featured_until) >= todayIST;
  const todays = news.filter((p) => dayKey(p.date) === topDay || isFeatured(p));
  const rank = (p) => (isFeatured(p) ? -1 : p.category === "news" ? 0 : 1);
  // Between two pinned posts, the one pinned longer (the upcoming festival) comes first.
  const pinEnd = (p) => (isFeatured(p) ? String(p.featured_until) : "");
  const todaysSorted = [...todays].sort((a, b) => rank(a) - rank(b) || pinEnd(b).localeCompare(pinEnd(a)) || b.date - a.date);
  // Every story appears on the front page only once: the headline bar first, then the lead
  // block, then the section blocks and "more" with whatever has not been shown yet.
  const shown = new Set();
  const take = (list, n) => {
    const out = [];
    for (const p of list) {
      if (out.length >= n) break;
      if (!shown.has(p)) { shown.add(p); out.push(p); }
    }
    return out;
  };
  const photoFirst = (list) => [...list.filter((p) => p.image), ...list.filter((p) => !p.image)];
  const rashiPost = posts.find(isRashi);
  if (rashiPost) shown.add(rashiPost); // it has its own scroller at the top
  for (const p of posts) if (p.panel) shown.add(p); // buying guides live in the laptop & gaming box
  for (const p of posts) if (p.front === "hide") shown.add(p); // owner took it off the front page (still in its section)
  // A post with `lead_until: YYYY-MM-DD` is the big lead story under the headline bar through that IST date.
  const pinnedLead = news.find((p) => /^\d{4}-\d{2}-\d{2}$/.test(String(p.lead_until || "")) && String(p.lead_until) >= todayIST);
  if (pinnedLead) shown.add(pinnedLead);

  const headlines = take(todaysSorted, 6);
  // The #1 headline is the primary story: its whole 16:9 poster (never cropped) beside its title,
  // then the other headlines in a numbered list below (owner's request, 2027-01-02).
  const tbTop = headlines[0];
  const primary = tbTop
    ? `<article class="tb-primary">
    ${tbTop.image ? `<a class="tb-poster" href="${tbTop.url}" aria-hidden="true" tabindex="-1">${cover(tbTop, "r-16x9 eager")}</a>` : ""}
    <div class="tb-primary-text">${kicker(tbTop)}<h2><a class="tb-link" href="${tbTop.url}">${esc(tbTop.title)}</a></h2>${tbTop.summary ? `<p class="tb-dek">${esc(tbTop.summary)}</p>` : ""}</div>
  </article>`
    : "";
  const others = headlines.slice(1);
  const headlineBar = headlines.length
    ? `<section class="today-bar" data-day="${topDay}" aria-label="ಇಂದಿನ ಮುಖ್ಯಾಂಶಗಳು">
  <div class="tb-head"><span class="tb-label"><span class="pulse"></span><span class="tb-text">ಇಂದಿನ ಮುಖ್ಯಾಂಶಗಳು</span></span><span class="tb-date">${knDate(topPost.date)}</span></div>
  ${primary}
  ${others.length ? `<ol class="tb-list" start="2">${others.map((p) => `<li>${kicker(p)}<a class="tb-link" href="${p.url}">${esc(p.title)}</a>${p.summary ? `<p class="tb-sum">${esc(p.summary)}</p>` : ""}</li>`).join("")}</ol>` : ""}
</section>`
    : "";

  // Newspaper layout: one lead story with its picture, then stories in ruled text columns
  // (headline, summary, date) — no repeated picture-card blocks.
  // Below the headline bar the front page changes every day: the lead is a "main interest" story
  // (films, tech, gadgets, festivals) from the last few days, and the six stories under it rotate
  // through the last two weeks — so a reader coming back the next day sees different topics.
  const daySeed = Math.floor((Date.now() + 5.5 * 3600000) / 86400000);
  const rotate = (list) => (list.length ? [...list.slice(daySeed % list.length), ...list.slice(0, daySeed % list.length)] : list);
  const ageDays = (p) => (Date.now() - p.date.getTime()) / 86400000;
  const rest = news.filter((p) => !shown.has(p));
  const INTEREST = ["entertainment", "tech", "gadgets", "culture"];
  const leadPool = rest.filter((p) => p.image && INTEREST.includes(p.category) && ageDays(p) <= 3);
  const lead = pinnedLead || take(rotate(leadPool.length ? leadPool : rest.filter((p) => p.image).slice(0, 6)), 1)[0];
  const under = take(rotate(rest.filter((p) => !shown.has(p) && ageDays(p) <= 14)), 6);
  const paper = (p, i) => `<article class="np-item">
    ${kicker(p)}
    <h3 class="np-h"><a href="${p.url}">${esc(p.title)}</a></h3>
    ${p.summary ? `<p class="np-sum">${esc(p.summary)}</p>` : ""}
    <span class="meta">${knDate(p.date)}</span>
  </article>`;
  let body = `${headlineBar}<section class="front np-front">
  <div class="np-main">
    ${lead ? storyLead(lead) : ""}
    ${under.length ? `<div class="np-cols np-cols-3">${under.map(paper).join("")}</div>` : ""}
  </div>
  <aside class="front-side">
    ${sidePanel()}
  </aside>
</section>`;

  // Everything else, newest first, in four ruled columns like the inside of a newspaper.
  const more = take(posts.filter((p) => !isRashi(p)), 40);
  if (more.length) {
    // A slider at the bottom: readers move through the rest with the arrow buttons or by swiping.
    const slide = (p) => `<article class="sl-card"><a href="${p.url}" tabindex="-1" aria-hidden="true">${cover(p, "r-16x9")}</a>${kicker(p)}<h3 class="sl-h"><a href="${p.url}">${esc(p.title)}</a></h3><span class="meta">${knDate(p.date)}</span></article>`;
    body += `<section class="np-more slider" aria-label="ಇನ್ನಷ್ಟು ಸುದ್ದಿಗಳು">
  <div class="sl-top"><div class="sec-title" style="--c:var(--brand)"><h2>ಇನ್ನಷ್ಟು ಸುದ್ದಿಗಳು</h2></div>
  <div class="sl-btns"><button type="button" class="sl-prev" aria-label="ಹಿಂದಿನವು">‹</button><button type="button" class="sl-next" aria-label="ಮುಂದಿನವು">›</button></div></div>
  <div class="sl-track">${more.map(slide).join("")}</div>
</section>`;
  }
  // Search engines only: a main heading that is read by screen readers but not drawn, and
  // structured data that names the site and its publisher.
  const h1 = `<h1 style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">${esc(site.title)} — ${esc(site.tagline)}</h1>`;
  const org = { "@type": "NewsMediaOrganization", "@id": `${site.url}/#publisher`, name: site.title, alternateName: site.titleLatin, url: `${site.url}/`, logo: { "@type": "ImageObject", url: `${site.url}/assets/logo.png`, width: 512, height: 512 }, publishingPrinciples: `${site.url}/editorial-policy/` };
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${site.url}/#website`, url: `${site.url}/`, name: site.title, alternateName: [site.titleLatin, site.domain], description: site.description, inLanguage: site.lang, publisher: { "@id": org["@id"] } },
      org
    ]
  };
  write("index.html", layout({ url: "/", description: site.description, active: "home", body: h1 + body, jsonld, topStrip: rashiStrip(posts) }));
}

function listPages(base, posts, cat) {
  const per = site.postsPerPage;
  const pages = Math.max(1, Math.ceil(posts.length / per));
  for (let i = 1; i <= pages; i++) {
    const slice = posts.slice((i - 1) * per, i * per);
    let body = `<header class="cat-hero" style="--c:${cat.color}">
  <span class="cat-hero-ic">${icon(cat.slug)}</span>
  <div><p class="crumbs"><a href="/">ಮುಖಪುಟ</a> / ${esc(cat.name)}</p><h1>${esc(cat.name)}</h1><p>${esc(cat.desc)}</p></div>
</header>`;
    if (!slice.length) body += `<p class="empty">ಈ ವಿಭಾಗದಲ್ಲಿ ಶೀಘ್ರದಲ್ಲೇ ಹೊಸ ಲೇಖನಗಳು ಬರಲಿವೆ.</p>`;
    else if (i === 1) {
      body += `<div class="cat-top">${storyLead(slice[0])}</div>`;
      if (slice.length > 1) body += `<div class="grid">${slice.slice(1).map((p) => storyCard(p, { sum: true })).join("")}</div>`;
    } else body += `<div class="grid">${slice.map((p) => storyCard(p, { sum: true })).join("")}</div>`;
    body += pager(base, i, pages);
    write(path.join(base, i === 1 ? "" : `page/${i}/`, "index.html"), layout({
      title: i === 1 ? cat.name : `${cat.name} — ಪುಟ ${i}`,
      description: cat.desc,
      url: i === 1 ? base : `${base}page/${i}/`,
      active: cat.slug,
      body
    }));
  }
}

function postPage(p, all) {
  const c = catBySlug[p.category];
  const shareUrl = encodeURIComponent(site.url + p.url);
  const shareText = encodeURIComponent(p.title);
  const related = all.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 3);
  const more = related.length ? related : all.filter((x) => x.slug !== p.slug).slice(0, 3);
  const latest = all.filter((x) => x.slug !== p.slug).slice(0, 5);
  const host = (s) => {
    try { return new URL(s).hostname.replace(/^www\./, ""); } catch { return s; }
  };
  const sources = p.sources.length
    ? `<aside class="sources"><h3>ಮೂಲಗಳು</h3><ul>${p.sources
        .map((s) => `<li><a href="${esc(s)}" rel="nofollow noopener" target="_blank">${esc(host(s))}</a></li>`)
        .join("")}</ul></aside>`
    : "";
  const share = `<div class="share">
  <span class="share-label">ಹಂಚಿಕೊಳ್ಳಿ</span>
  <a class="s-wa" href="https://wa.me/?text=${shareText}%20${shareUrl}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon("wa")}</a>
  <a class="s-fb" href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener" aria-label="Facebook">${icon("fb")}</a>
  <a class="s-x" href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" target="_blank" rel="noopener" aria-label="X">${icon("x")}</a>
  <button class="s-copy" type="button" data-copy="${site.url + p.url}" aria-label="ಲಿಂಕ್ ನಕಲಿಸಿ">${icon("link")}</button>
</div>`;
  const body = `<div class="progress" aria-hidden="true"><span></span></div>
<div class="article-wrap">
<article class="article">
  <p class="crumbs"><a href="/">ಮುಖಪುಟ</a> / <a href="/category/${c.slug}/">${esc(c.name)}</a></p>
  ${kicker(p)}
  <h1 class="h-article">${esc(p.title)}</h1>
  ${p.summary ? `<p class="standfirst">${esc(p.summary)}</p>` : ""}
  <div class="byline">
    <span class="avatar">ವಾ</span>
    <div><strong>${esc(p.author || "ವಾರ್ತಾ ವಿಹಾರಿ ಡೆಸ್ಕ್")}</strong><span class="meta">${knDate(p.date)}, ${knTime(p.date)}<span class="dot"></span>${p.minutes} ನಿಮಿಷ ಓದು</span></div>
    ${share}
  </div>
  ${p.image ? `<figure class="hero">${cover(p, "r-16x9 eager")}${isAI(p) ? `<figcaption>${p.image_alt ? `<span>${esc(p.image_alt)}</span>` : ""}<em class="ai-credit">${AI_CREDIT}</em></figcaption>` : p.image_credit ? `<figcaption>${p.image_alt ? `<span>${esc(p.image_alt)}</span>` : ""}${p.image_source ? `<a href="${esc(p.image_source)}" target="_blank" rel="nofollow noopener">${esc(p.image_credit)}</a>` : esc(p.image_credit)}</figcaption>` : ""}</figure>` : ""}
  <div class="prose">${p.html}</div>
  ${p.tags.length ? `<div class="tags">${p.tags.map((t) => `<span>#${esc(t)}</span>`).join("")}</div>` : ""}
  ${sources}
  <div class="end-share">${share}</div>
</article>
<aside class="article-side">
  <div class="sticky">${sidePanel()}</div>
</aside>
</div>
${more.length ? `<section class="related">${sectionHead(related.length ? `ಇನ್ನಷ್ಟು ${c.name}` : "ಇನ್ನಷ್ಟು ಓದಿ", c.color)}<div class="grid">${more.map((r) => storyCard(r)).join("")}</div></section>` : ""}`;
  const jsonld = {
    "@context": "https://schema.org",
    "@type": p.category === "news" ? "NewsArticle" : "BlogPosting",
    headline: p.title,
    description: p.summary || "",
    datePublished: p.date.toISOString(),
    inLanguage: "kn",
    author: { "@type": "Organization", name: p.author || site.title },
    publisher: { "@type": "Organization", name: site.title, url: site.url, logo: { "@type": "ImageObject", url: `${site.url}/assets/logo.png` } },
    mainEntityOfPage: site.url + p.url,
    ...(p.image ? { image: p.image.startsWith("http") ? p.image : site.url + p.image } : {})
  };
  write(path.join(p.url, "index.html"), layout({ title: p.title, description: p.summary, url: p.url, image: p.image, body, type: "article", jsonld, active: c.slug, bodyClass: "is-article" }));
}

function searchPage() {
  const body = `<header class="cat-hero" style="--c:var(--brand)">
  <span class="cat-hero-ic">${icon("search")}</span>
  <div><p class="crumbs"><a href="/">ಮುಖಪುಟ</a> / ಹುಡುಕಿ</p><h1>ಹುಡುಕಿ</h1><p>ಶೀರ್ಷಿಕೆ ಅಥವಾ ವಿಷಯದ ಮೂಲಕ ಲೇಖನಗಳನ್ನು ಹುಡುಕಿ</p></div>
</header>
<div class="search-box">${icon("search")}<input id="q" type="search" placeholder="ಉದಾ: AI, ಸಿನಿಮಾ, ಹಬ್ಬ…" autocomplete="off" autofocus></div>
<p id="search-count" class="meta"></p>
<ul id="results" class="rows search-results"></ul>`;
  write("search/index.html", layout({ title: "ಹುಡುಕಿ", url: "/search/", active: "search", body }));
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
  LATEST = posts;

  homePage(posts);
  for (const c of site.categories) listPages(`/category/${c.slug}/`, posts.filter((p) => p.category === c.slug), c);
  for (const p of posts) postPage(p, posts);
  for (const pg of pages)
    write(path.join(pg.url, "index.html"), layout({
      title: pg.title,
      description: pg.summary,
      url: pg.url,
      body: `<div class="page"><p class="crumbs"><a href="/">ಮುಖಪುಟ</a> / ${esc(pg.title)}</p><h1 class="h-article">${esc(pg.title)}</h1><div class="prose">${pg.html}</div></div>`
    }));
  searchPage();

  write("404.html", layout({ title: "ಪುಟ ಸಿಗಲಿಲ್ಲ", url: "/404.html", body: `<div class="page notfound"><p class="big">404</p><h1 class="h-article">ಕ್ಷಮಿಸಿ, ಈ ಪುಟ ಸಿಗಲಿಲ್ಲ</h1><p><a class="btn" href="/">ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ</a></p></div>` }));

  // Search index
  write("search.json", JSON.stringify(posts.map((p) => ({ t: p.title, s: p.summary || "", u: p.url, c: catBySlug[p.category].name, d: knDate(p.date), g: p.tags.join(" ") }))));

  // RSS
  const items = posts.slice(0, 30).map((p) => `<item><title>${esc(p.title)}</title><link>${site.url}${p.url}</link><guid>${site.url}${p.url}</guid><pubDate>${p.date.toUTCString()}</pubDate><category>${esc(catBySlug[p.category].name)}</category><description>${esc(p.summary || "")}</description></item>`).join("");
  write("feed.xml", `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.title)}</title><link>${site.url}</link><description>${esc(site.description)}</description><language>kn</language>${items}</channel></rss>`);

  // Sitemap (each article also lists its photos, for Google Images)
  const postImages = (p) => [...new Set([p.image, ...[...p.html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1])])].filter((s) => s && !/\.svg$/i.test(s)).map((s) => (s.startsWith("http") ? s : site.url + s));
  const newest = posts.length ? posts[0].date.toISOString() : new Date().toISOString();
  const urls = [
    { u: "/", m: newest },
    ...site.categories.map((c) => {
      const p = posts.find((x) => x.category === c.slug);
      return { u: `/category/${c.slug}/`, m: p ? p.date.toISOString() : newest };
    }),
    ...pages.map((p) => ({ u: p.url })),
    ...posts.map((p) => ({ u: p.url, m: p.date.toISOString(), img: postImages(p) }))
  ];
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${urls.map(({ u, m, img = [] }) => `<url><loc>${site.url}${u}</loc>${m ? `<lastmod>${m}</lastmod>` : ""}${img.map((i) => `<image:image><image:loc>${esc(i)}</image:loc></image:image>`).join("")}</url>`).join("")}</urlset>`);
  // Google News sitemap: only stories from the last two days are allowed in it.
  const fresh = posts.filter((p) => !isRashi(p) && Date.now() - p.date.getTime() < 2 * 86400000);
  write("news-sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${fresh.map((p) => `<url><loc>${site.url}${p.url}</loc><news:news><news:publication><news:name>${esc(site.title)}</news:name><news:language>${site.lang}</news:language></news:publication><news:publication_date>${p.date.toISOString()}</news:publication_date><news:title>${esc(p.title)}</news:title></news:news></url>`).join("")}</urlset>`);
  if (site.adsenseId) write("ads.txt", `google.com, ${site.adsenseId}, DIRECT, f08c47fec0942fa0\n`);
  write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\nSitemap: ${site.url}/news-sitemap.xml\n`);
  // Web server settings for Hostinger (Apache): HTTPS, 404 page, caching
  fs.copyFileSync(path.join(ROOT, "htaccess.txt"), path.join(OUT, ".htaccess"));

  console.log(`Built ${posts.length} posts, ${pages.length} pages into dist/`);
}

build();
