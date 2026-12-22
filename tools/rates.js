// Fetches today's gold and silver rates from IBJA (India Bullion and Jewellers Association)
// and saves them to data/rates.json, which build.js shows in the "ಇಂದಿನ ದರಗಳು" panel.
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

async function main() {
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

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(data, null, 2) + "\n");
  console.log(`rates ${date}: 24K ₹${data.gold24.now}/10g, 22K ₹${data.gold22.now}/10g, silver ₹${data.silver.now}/kg`);
}

main().catch((e) => {
  console.error("rates not updated:", e.message);
  process.exitCode = 0; // never break the site build
});
