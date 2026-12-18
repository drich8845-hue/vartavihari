// Approve drafts: moves drafts/<file>.md into posts/ so it goes live on the next build.
// Usage:
//   node publish.js                 -> list drafts
//   node publish.js <file-or-part>  -> publish matching draft(s)
//   node publish.js --all           -> publish every draft
const fs = require("fs");
const path = require("path");

const drafts = path.join(__dirname, "drafts");
const posts = path.join(__dirname, "posts");
fs.mkdirSync(drafts, { recursive: true });
fs.mkdirSync(posts, { recursive: true });

const files = fs.readdirSync(drafts).filter((f) => f.endsWith(".md"));
const arg = process.argv[2];

if (!arg) {
  if (!files.length) return console.log("No drafts waiting.");
  console.log("Drafts waiting for approval:");
  files.forEach((f) => console.log("  " + f));
  console.log('\nPublish one:  node publish.js <name>    Publish all:  node publish.js --all');
  return;
}

const pick = arg === "--all" ? files : files.filter((f) => f.includes(arg));
if (!pick.length) return console.log(`No draft matches "${arg}".`);

const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
for (const f of pick) {
  // Re-date the file to today so it is published as fresh news.
  const name = f.replace(/^\d{4}-\d{2}-\d{2}-/, `${today}-`);
  let text = fs.readFileSync(path.join(drafts, f), "utf8");
  text = text.replace(/^date:.*$/m, `date: ${new Date().toISOString()}`);
  fs.writeFileSync(path.join(posts, name), text);
  fs.unlinkSync(path.join(drafts, f));
  console.log(`Published: posts/${name}`);
}
