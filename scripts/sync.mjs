#!/usr/bin/env node
// Validates every skills/<category>/<name>/SKILL.md and regenerates what is
// derived from them: the README index and the plugin manifest's skill list.
//   node scripts/sync.mjs           write the derived files
//   node scripts/sync.mjs --check   fail if anything is invalid or out of date (CI)
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SKILLS = path.join(ROOT, "skills");
const README = path.join(ROOT, "README.md");
const PLUGIN = path.join(ROOT, ".claude-plugin", "plugin.json");
const CHECK = process.argv.includes("--check");
const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Minimal frontmatter reader: top-level `key: value` lines plus `metadata.internal`.
function frontmatter(file) {
  const text = fs.readFileSync(file, "utf8");
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const fm = {};
  let block = null;
  for (const line of m[1].split("\n")) {
    const top = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (top) {
      block = top[1];
      fm[block] = top[2].replace(/^(["'])(.*)\1$/, "$2");
      continue;
    }
    const nested = line.match(/^\s+([A-Za-z_-]+):\s*(.*)$/);
    if (nested && block) fm[`${block}.${nested[1]}`] = nested[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return fm;
}

const errors = [];
const skills = [];
for (const category of fs.readdirSync(SKILLS).sort()) {
  const cdir = path.join(SKILLS, category);
  if (!fs.statSync(cdir).isDirectory()) continue;
  if (fs.existsSync(path.join(cdir, "SKILL.md"))) {
    errors.push(`skills/${category}: skills go one level down, in skills/<category>/<name>/`);
    continue;
  }
  for (const name of fs.readdirSync(cdir).sort()) {
    const dir = path.join(cdir, name);
    if (!fs.statSync(dir).isDirectory()) continue;
    const rel = `skills/${category}/${name}`;
    const file = path.join(dir, "SKILL.md");
    if (!fs.existsSync(file)) {
      errors.push(`${rel}: missing SKILL.md`);
      continue;
    }
    const fm = frontmatter(file);
    if (!fm) {
      errors.push(`${rel}/SKILL.md: missing frontmatter`);
      continue;
    }
    if (fm.name !== name) errors.push(`${rel}/SKILL.md: name "${fm.name}" must equal the folder name "${name}"`);
    if (!NAME_RE.test(name)) errors.push(`${rel}: name must be lowercase words joined by hyphens`);
    if (!fm.description) errors.push(`${rel}/SKILL.md: missing description`);
    const internal = ["true", "1"].includes(fm["metadata.internal"]);
    skills.push({ category, name, rel, description: fm.description ?? "", internal });
  }
}
const seen = new Map();
for (const s of skills) {
  if (seen.has(s.name)) errors.push(`duplicate skill name "${s.name}": ${seen.get(s.name)} and ${s.rel}`);
  seen.set(s.name, s.rel);
}

// README index, between markers.
const firstSentence = (d) => (d.match(/^.*?[.!?](\s|$)/)?.[0] ?? d).trim();
let index = "";
for (const category of [...new Set(skills.map((s) => s.category))]) {
  index += `\n### ${category}\n\n| Skill | What it does |\n|---|---|\n`;
  for (const s of skills.filter((x) => x.category === category)) {
    index += `| [\`${s.name}\`](${s.rel})${s.internal ? " (internal)" : ""} | ${firstSentence(s.description).replace(/\|/g, "\\|")} |\n`;
  }
}
const START = "<!-- skills-index:start -->";
const END = "<!-- skills-index:end -->";
const readme = fs.readFileSync(README, "utf8");
if (!readme.includes(START) || !readme.includes(END)) errors.push(`README.md: missing ${START} / ${END} markers`);
const nextReadme = readme.replace(new RegExp(`${START}[\\s\\S]*?${END}`), `${START}\n${index}\n${END}`);

// Plugin manifest: every public skill.
const plugin = JSON.parse(fs.readFileSync(PLUGIN, "utf8"));
plugin.skills = skills.filter((s) => !s.internal).map((s) => `./${s.rel}`);
const nextPlugin = JSON.stringify(plugin, null, 2) + "\n";

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join("\n"));
  process.exit(1);
}
const stale = [];
if (nextReadme !== readme) stale.push("README.md");
if (nextPlugin !== fs.readFileSync(PLUGIN, "utf8")) stale.push(".claude-plugin/plugin.json");
if (CHECK) {
  if (stale.length) {
    console.error(`✗ out of date: ${stale.join(", ")}. Run: node scripts/sync.mjs`);
    process.exit(1);
  }
  console.log(`✓ ${skills.length} skill(s) valid, derived files up to date`);
} else {
  fs.writeFileSync(README, nextReadme);
  fs.writeFileSync(PLUGIN, nextPlugin);
  console.log(`✓ ${skills.length} skill(s); ${stale.length ? `updated ${stale.join(", ")}` : "nothing to update"}`);
}
