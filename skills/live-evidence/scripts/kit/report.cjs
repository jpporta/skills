// Writes report/README.md and report/index.html from out/{before,after}/<key>/result.json.
// Optional <change-dir>/notes.md is appended (setup, what is simulated, gaps).
//   node report.cjs <change-dir> "<title>"
const fs = require("fs");
const path = require("path");

const dir = path.resolve(process.argv[2] ?? ".");
const title = process.argv[3] ?? path.basename(dir);
const rep = path.join(dir, "report");
fs.mkdirSync(rep, { recursive: true });

const load = (v, k) => {
  const f = path.join(dir, "out", v, k, "result.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
};
const keys = [...new Set(["before", "after"].flatMap((v) => {
  const d = path.join(dir, "out", v);
  return fs.existsSync(d) ? fs.readdirSync(d).filter((k) => fs.statSync(path.join(d, k)).isDirectory()) : [];
}))].sort();
const rows = keys.map((k) => ({ k, b: load("before", k), a: load("after", k) }));
const has = (f) => fs.existsSync(path.join(rep, f));
const mark = (r) => (!r ? "" : r.error ? "⚠️ " : r.pass === true ? "✅ " : r.pass === false ? "❌ " : "");
const line = (r) => (!r ? "not run" : r.error ? `harness error: ${r.error.split("\n")[0]}` : r.verdict);
const ref = (r) => (r ? `\`${r.branch} @ ${r.sha}\`` : "—");
const anyB = rows.find((r) => r.b)?.b;
const anyA = rows.find((r) => r.a)?.a;
const notesFile = path.join(dir, "notes.md");
const notes = fs.existsSync(notesFile) ? fs.readFileSync(notesFile, "utf8").trim() : "";

let md = `# ${title}\n\nBefore = ${ref(anyB)}. After = ${ref(anyA)}. Recorded on the local stack.\n\n`;
md += `| Scenario | Before | After | Video |\n|---|---|---|---|\n`;
for (const { k, b, a } of rows) {
  const t = (a ?? b).title;
  const vid = has(`${k}-side-by-side.mp4`) ? `[side by side](${k}-side-by-side.mp4)` : "";
  md += `| ${t} | ${mark(b)}${line(b)} | ${mark(a)}${line(a)} | ${vid} |\n`;
}
md += `\nPer-run videos: \`<scenario>-{before,after}.mp4\`. Screenshots: \`<scenario>-<variant>-*.png\`. Raw events, checks and browser diagnostics: \`../out/<variant>/<scenario>/result.json\`.\n`;
if (notes) md += `\n${notes}\n`;
fs.writeFileSync(path.join(rep, "README.md"), md);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const checks = (r) =>
  r && r.checks.length
    ? `<ul>${r.checks.map((c) => `<li>${esc(c.label)}: <code>${esc(typeof c.value === "string" ? c.value : JSON.stringify(c.value))}</code></li>`).join("")}</ul>`
    : "";
const video = (f) => (has(f) ? `<video controls preload="metadata" src="${f}"></video>` : `<p class="m">no video</p>`);
let html = `<!doctype html><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:24px auto;max-width:1500px;padding:0 16px;color:#111}
h2{margin-top:40px}video{width:100%;border:1px solid #ddd;border-radius:6px}.v{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.b{color:#b91c1c}.a{color:#15803d}.m{color:#6b7280}code{background:#f3f4f6;padding:1px 4px;border-radius:4px}pre{white-space:pre-wrap;background:#f9fafb;padding:12px;border-radius:6px}</style>
<h1>${esc(title)}</h1>
<p>Before = <code>${esc(anyB ? `${anyB.branch} @ ${anyB.sha}` : "—")}</code>, after = <code>${esc(anyA ? `${anyA.branch} @ ${anyA.sha}` : "—")}</code>. Local stack.</p>`;
for (const { k, b, a } of rows) {
  html += `<h2>${esc((a ?? b).title)}</h2>
<div class="v"><div><p class="b"><b>Before:</b> ${esc(mark(b) + line(b))}</p>${checks(b)}</div><div><p class="a"><b>After:</b> ${esc(mark(a) + line(a))}</p>${checks(a)}</div></div>
${has(`${k}-side-by-side.mp4`) ? video(`${k}-side-by-side.mp4`) : ""}
<div class="v">${video(`${k}-before.mp4`)}${video(`${k}-after.mp4`)}</div>`;
}
if (notes) html += `<h2>Notes</h2><pre>${esc(notes)}</pre>`;
fs.writeFileSync(path.join(rep, "index.html"), html);
console.log(md);
console.log(path.join(rep, "index.html"));
