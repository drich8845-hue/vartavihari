// Free-licensed photos from Wikimedia Commons, with proper credit.
//
// Search:   node tools/photo.js search "Udupi Krishna temple"
// Download: node tools/photo.js get "File:Udupi Krishna Mutt.jpg" 2026-12-16-dhanurmasa-significance
//
// "get" saves a 1280px-wide JPEG to images/<name>.jpg and prints the three front-matter
// lines to paste into the post (image, image_credit, image_source).
// Only public-domain, CC0, CC BY and CC BY-SA files are accepted.
const fs = require("fs");
const path = require("path");

const API = "https://commons.wikimedia.org/w/api.php";
const UA = { "User-Agent": "vaartavihari-site/1.0 (static news site; photo credit tool)" };
const OK_LICENSE = /^(public domain|pd|cc0|cc by(-sa)? \d(\.\d)?( [a-z]+)?|cc-by(-sa)?-\d(\.\d)?|godl-india)$/i;

const strip = (html = "") =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(params) {
  const url = API + "?" + new URLSearchParams({ format: "json", maxlag: "5", ...params });
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: UA });
    if (res.status === 429 || res.status === 503) {
      await sleep(5000 * (attempt + 1)); // Commons asks clients to slow down
      continue;
    }
    if (!res.ok) throw new Error(`Commons API ${res.status}`);
    const data = await res.json();
    if (data.error) {
      // e.g. "cirrussearch-too-busy-error" or "maxlag": temporary, so wait and retry
      if (attempt < 4) {
        await sleep(8000 * (attempt + 1));
        continue;
      }
      throw new Error(`Commons is busy (${data.error.code}). Wait a few minutes and try again.`);
    }
    return data;
  }
  throw new Error("Commons is busy (rate limited). Wait a minute and try again.");
}

function describe(page) {
  const ii = page.imageinfo[0];
  const m = ii.extmetadata || {};
  const v = (k) => (m[k] && m[k].value) || "";
  const license = strip(v("LicenseShortName"));
  return {
    title: page.title,
    width: ii.width,
    height: ii.height,
    license,
    licenseOk: OK_LICENSE.test(license),
    artist: strip(v("Artist")).slice(0, 80) || "Unknown",
    thumb: ii.thumburl || ii.url,
    page: ii.descriptionurl
  };
}

async function search(q) {
  const r = await api({ action: "query", generator: "search", gsrsearch: `${q} filetype:bitmap`, gsrnamespace: 6, gsrlimit: 40, prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: 1280 });
  const pages = Object.values((r.query && r.query.pages) || {}).map(describe).filter((p) => p.licenseOk && p.width >= 1000 && p.width > p.height);
  if (!pages.length) return console.log("No suitable landscape, free-licensed photos found. Try other words.");
  for (const p of pages.slice(0, 10)) console.log(`${p.title}\n   ${p.width}x${p.height} · ${p.license} · ${p.artist}\n   ${p.page}`);
}

async function get(title, name) {
  if (!title.startsWith("File:")) title = "File:" + title;
  const r = await api({ action: "query", titles: title, prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: 1280 });
  const page = Object.values(r.query.pages)[0];
  if (!page.imageinfo) throw new Error("File not found on Commons: " + title);
  const p = describe(page);
  if (!p.licenseOk) throw new Error(`License "${p.license}" is not allowed. Pick another photo.`);
  const res = await fetch(p.thumb, { headers: UA });
  if (!res.ok) throw new Error("Download failed: " + res.status);
  const type = res.headers.get("content-type") || "";
  if (!/^image\/(jpeg|png|webp)/.test(type)) throw new Error("Not an image: " + type);
  const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  const dir = path.join(__dirname, "..", "images");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${name}.${ext}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  console.log(`Saved images/${name}.${ext}\n`);
  console.log(`image: /images/${name}.${ext}`);
  console.log(`image_credit: ಚಿತ್ರ: ${p.artist} / Wikimedia Commons (${p.license})`);
  console.log(`image_source: ${p.page}`);
}

const [cmd, a, b] = process.argv.slice(2);
(cmd === "search" && a ? search(a) : cmd === "get" && a && b ? get(a, b) : Promise.resolve(console.log('Usage:\n  node tools/photo.js search "words"\n  node tools/photo.js get "File:Name.jpg" output-name')))
  .catch((e) => {
    console.error("Error: " + e.message);
    process.exit(1);
  });
