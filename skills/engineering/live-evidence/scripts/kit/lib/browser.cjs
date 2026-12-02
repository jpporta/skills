// Browser launcher for evidence runs: persistent profile (the one-time sign-in is
// reused), video recording, settings from <repo>/.evidence/config.cjs.
const fs = require("fs");
const path = require("path");

const EVIDENCE_ROOT = path.resolve(__dirname, "..", "..");
const REPO_ROOT = path.resolve(EVIDENCE_ROOT, "..");
const CONFIG_FILE = path.join(EVIDENCE_ROOT, "config.cjs");
if (!fs.existsSync(CONFIG_FILE)) throw new Error(`missing ${CONFIG_FILE}: run the skill's init.sh`);
const config = require(CONFIG_FILE);

const PROFILE_DIR = path.join(EVIDENCE_ROOT, "profile");
const WEB = process.env.EVIDENCE_WEB ?? config.web;

function loadPlaywright() {
  const tries = [config.playwright, "playwright", "@playwright/test"].filter(Boolean);
  for (const t of tries) {
    try {
      const resolved = path.isAbsolute(t) ? t : require.resolve(t, { paths: [REPO_ROOT, process.cwd()] });
      return require(resolved);
    } catch {}
  }
  throw new Error(
    "Playwright not found. Install it in the repo (npm i -D playwright) or set `playwright` in .evidence/config.cjs to the package folder."
  );
}

async function launch({ headless = false, videoDir } = {}) {
  // Some environments (nix shells) set a library path that breaks Chromium.
  delete process.env.LD_LIBRARY_PATH;
  const { chromium } = loadPlaywright();
  const viewport = config.viewport ?? { width: 1440, height: 900 };
  return chromium.launchPersistentContext(PROFILE_DIR, {
    ...(config.chromium ? { executablePath: config.chromium } : {}),
    headless,
    ignoreHTTPSErrors: config.ignoreHTTPSErrors ?? true,
    viewport,
    args: config.launchArgs ?? [],
    ...(videoDir ? { recordVideo: { dir: videoDir, size: viewport } } : {}),
  });
}

// true / false, or null when the app has no sign-in.
async function isSignedIn(page) {
  if (typeof config.isSignedIn !== "function") return null;
  if (!page || !page.url().startsWith(WEB)) return false;
  return Boolean(await config.isSignedIn(page).catch(() => false));
}

module.exports = { launch, isSignedIn, loadPlaywright, config, WEB, EVIDENCE_ROOT, REPO_ROOT };
