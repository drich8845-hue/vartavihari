// Fetches today's gold and silver rates from IBJA (India Bullion and Jewellers Association)
// and arecanut prices from Agmarknet (Govt of India), and saves them to data/rates.json,
// which build.js shows in the side panel. Each part updates on its own.
// Run: node tools/rates.js
// If the fetch or the checks fail, the old file is kept (the panel then shows its older date),
// so a bad page can never put wrong numbers on the site.
const fs = require("fs");
const path = require("path");

const SOURCE = "https://ibjarates.com/";
const OUT = path.join(__dirname, "..", "data", "rates.json");

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const hidden = (html, id) => {
  const m = html.match(new RegExp(`id="${id}" value="([^"]*)"`));
  return m ? JSON.parse(decode(m[1])) : null;
};
const label = (html, id) => {
  const m = html.match(new RegExp(`id="${id}">\\s*([0-9]+)`));
  return m ? Number(m[1]) : null;
};

async function gold() {
  const res = await fetch(SOURCE, { headers: { "User-Agent": "Mozilla/5.0 (vaartavihari.in rates panel)" }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`IBJA answered ${res.status}`);
  const html = await res.text();

  const gold = hidden(html, "HdnGold");
  const silver = hidden(html, "HdnSilver");
  if (!gold || !silver) throw new Error("rate data not found on the page");
  const n = gold.labels.length;
  const [d, m, y] = gold.labels[n - 1].split("/");
  const date = `${y}-${m}-${d}`;
  if (silver.labels[silver.labels.length - 1] !== gold.labels[n - 1]) throw new Error("gold and silver dates differ");

  const pick = (arr) => ({ now: arr[arr.length - 1], prev: arr[arr.length - 2] });
  const data = {
    date,
    gold24: pick(gold.purity999), // ₹ per 10 g, 999 purity
    gold22: pick(gold.purity916), // ₹ per 10 g, 916 purity
    silver: pick(silver.silverRate), // ₹ per kg, 999 purity
    session: label(html, "lblGold999_PM") ? "PM" : "AM", // IBJA publishes an afternoon and an evening rate
    source: "IBJA",
    source_url: SOURCE,
    fetched_at: new Date().toISOString(),
  };

  // The chart's last value must match the "today" table (latest of AM/PM), or something changed on the page.
  const latest = (id) => label(html, `${id}_PM`) || label(html, `${id}_AM`);
  const checks = [["lblGold999", data.gold24.now], ["lblGold916", data.gold22.now], ["lblSilver999", data.silver.now]];
  for (const [id, v] of checks) {
    const t = latest(id);
    if (t && t !== v) throw new Error(`${id}: table ${t} vs chart ${v}`);
  }
  // Sanity ranges, so a broken page can't show nonsense.
  const ok = (v, lo, hi) => Number.isFinite(v) && v > lo && v < hi;
  if (!ok(data.gold24.now, 30000, 1000000) || !ok(data.gold22.now, 25000, data.gold24.now) || !ok(data.silver.now, 30000, 2000000))
    throw new Error("rates out of expected range");

  console.log(`gold ${date}: 24K ₹${data.gold24.now}/10g, 22K ₹${data.gold22.now}/10g, silver ₹${data.silver.now}/kg`);
  return data;
}

// ---------- arecanut (Agmarknet, Govt of India; Rs per quintal, modal price) ----------
const AGM = "https://api.agmarknet.gov.in/v1/prices-and-arrivals/market-price/lastweek";
const ARECA = [
  { market: 753, variety: "Rashi", name: "ಶಿವಮೊಗ್ಗ — ರಾಶಿ" },
  { market: 721, variety: "Rashi", name: "ಚನ್ನಗಿರಿ — ರಾಶಿ" },
  { market: 768, variety: "Chali", name: "ಶಿರಸಿ — ಚಾಲಿ" },
  { market: 717, variety: "Old Variety", name: "ಪುತ್ತೂರು — ಹಳೆ ಅಡಿಕೆ" },
];
async function areca() {
  const rows = [];
  for (const a of ARECA) {
    const res = await fetch(`${AGM}?marketId=${a.market}&stateId=16&commodityId=118&includeExcel=false`, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`Agmarknet answered ${res.status}`);
    const j = await res.json();
    if (!/Rs\.\/Quintal/.test(JSON.stringify(j))) throw new Error("unexpected price unit");
    const r = (j.data || []).find((x) => String(x.variety).endsWith(" - " + a.variety));
    if (!r) continue;
    // Newest day with a reported price, and the one before it.
    const days = Object.keys(r).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && typeof r[k] === "number").sort().reverse();
    if (!days.length) continue;
    const price = r[days[0]];
    if (!(price > 5000 && price < 200000)) throw new Error(`${a.name}: price ${price} out of range`);
    rows.push({ name: a.name, date: days[0], price, prev: days[1] ? r[days[1]] : null });
  }
  if (!rows.length) throw new Error("no arecanut prices found");
  console.log("areca:", rows.map((r) => `${r.name} ${r.date} ₹${r.price}`).join("; "));
  return { rows, source: "Agmarknet", source_url: "https://agmarknet.gov.in/", fetched_at: new Date().toISOString() };
}

async function main() {
  let old = {};
  try { old = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch {}
  // Older files kept the gold data at the top level.
  if (old.gold24) old = { gold: old };
  const out = { ...old };
  try { out.gold = await gold(); } catch (e) { console.error("gold not updated:", e.message); }
  try { out.areca = await areca(); } catch (e) { console.error("arecanut not updated:", e.message); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
}

main().catch((e) => console.error("rates not updated:", e.message)); // never break the site build
