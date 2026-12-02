// Scenario runner: records one browser scenario with a HUD, collects events,
// diagnostics, checks and a verdict, and writes out/<variant>/<key>/result.json
// plus <key>-<variant>.webm. See templates/run.cjs.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { launch, WEB, REPO_ROOT } = require("./browser.cjs");
const { HUD_INIT, setHud } = require("./hud.cjs");

const VARIANT = process.env.EVIDENCE_VARIANT ?? "after";
if (!["before", "after"].includes(VARIANT)) throw new Error("EVIDENCE_VARIANT must be before or after");

const git = (dir, ...args) => {
  try {
    return execFileSync("git", ["-C", dir, ...args], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "?";
  }
};

// The checkout whose code is running: EVIDENCE_CHECKOUT (a worktree) or the repo.
const CHECKOUT = process.env.EVIDENCE_CHECKOUT ?? REPO_ROOT;
const SHA = git(CHECKOUT, "rev-parse", "--short", "HEAD");
const BRANCH = git(CHECKOUT, "rev-parse", "--abbrev-ref", "HEAD");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runScenario({ changeDir, change, key, title, headless = true, steps }) {
  const dir = path.join(changeDir, "out", VARIANT, key);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const context = await launch({ headless, videoDir: dir });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.addInitScript(HUD_INIT);

  const t0 = Date.now();
  const stamp = () => `${((Date.now() - t0) / 1000).toFixed(1).padStart(5)}s`;
  const events = [];
  const diagnostics = [];
  const checks = [];
  let counters = [];
  let verdict = { text: "(no verdict)", pass: null };

  const render = () =>
    setHud(page, [`${change} · ${VARIANT.toUpperCase()} · ${BRANCH} @ ${SHA}`, title, "", ...counters, "", ...events.slice(-8)]);

  const ctx = {
    page,
    context,
    variant: VARIANT,
    web: WEB,
    dir,
    sleep,
    note: (line) => {
      events.push(`${stamp()} ${line}`);
      return render();
    },
    // Lines that decide pass/fail, shown above the event log.
    hud: (lines) => {
      counters = [].concat(lines);
      return render();
    },
    shot: (name) => page.screenshot({ path: path.join(dir, `${name}.png`) }),
    check: (label, value) => {
      checks.push({ label, value });
      events.push(`${stamp()} check · ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);
      return render();
    },
    verdict: (text, pass = null) => {
      verdict = { text, pass };
    },
  };

  page.on("console", (m) => m.type() === "error" && diagnostics.push(`${stamp()} console: ${m.text().slice(0, 300)}`));
  page.on("pageerror", (e) => diagnostics.push(`${stamp()} pageerror: ${e.message.slice(0, 300)}`));
  page.on("response", (r) => r.status() >= 400 && diagnostics.push(`${stamp()} http ${r.status()} ${r.url().split("?")[0]}`));

  let error = null;
  try {
    await render();
    await steps(ctx);
    await sleep(1500); // let the last state sit on screen
    await ctx.shot("99-final");
  } catch (e) {
    error = e.stack ?? String(e);
    events.push(`${stamp()} ERROR ${e.message}`);
    await render();
    await sleep(1000);
    await ctx.shot("99-error").catch(() => {});
  }

  const video = page.video();
  await context.close();
  if (video) fs.renameSync(await video.path(), path.join(dir, `${key}-${VARIANT}.webm`));
  const result = { change, key, title, variant: VARIANT, branch: BRANCH, sha: SHA, verdict: verdict.text, pass: verdict.pass, checks, events, diagnostics, error };
  fs.writeFileSync(path.join(dir, "result.json"), JSON.stringify(result, null, 2));
  console.log(`${key} ${VARIANT}: ${error ? "ERROR " + error.split("\n")[0] : verdict.text}`);
  return result;
}

// Runs the scenarios named on the command line, or all of them.
async function main({ changeDir, change, scenarios, headless }) {
  const keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(scenarios);
  let failed = false;
  for (const key of keys) {
    const sc = scenarios[key];
    if (!sc) throw new Error(`unknown scenario ${key}`);
    const r = await runScenario({ changeDir, change, key, title: sc.title, headless, steps: sc.steps });
    if (r.error) failed = true;
  }
  process.exitCode = failed ? 1 : 0;
}

module.exports = { runScenario, main, VARIANT, SHA, BRANCH, CHECKOUT, sleep };
