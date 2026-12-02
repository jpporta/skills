// Live evidence for <CHANGE>: <one line on what the change does>.
// Usage: EVIDENCE_VARIANT=before|after node run.cjs [scenario ...]
// Put setup notes, what is simulated, and gaps in ./notes.md: the report appends it.
const { main } = require("../kit/lib/run-kit.cjs");

const CHANGE = "<CHANGE>";

// Count only the request under test: exact method and path.
const isTarget = (req) => req.method() === "POST" && new URL(req.url()).pathname === "/api/example";

const SCENARIOS = {
  A: {
    title: "A. <the claim, in the user's words>",
    steps: async ({ page, web, note, hud, shot, check, verdict, sleep }) => {
      let sent = 0;
      const statuses = [];
      const counters = () => hud([`requests sent: ${sent}`, ...statuses.map((s) => `  → ${s}`)]);
      page.on("request", (req) => isTarget(req) && (sent++, note(`request #${sent} sent`), counters()));
      page.on("response", (res) => isTarget(res.request()) && (statuses.push(res.status()), counters()));

      // Deterministic trigger: shape the network instead of hoping for timing.
      // await page.route("**/api/example", (route) => route.fulfill({ status: 500, body: "{}" }));

      await page.goto(web);
      await counters();
      note("page loaded");
      await shot("01-start");

      // ... the user's actions ...
      await sleep(500);
      await shot("02-after-action");

      // Ground truth: a database row, a log line, the final screen.
      const rows = 0; // e.g. await query(...)
      await check("rows created", rows);
      verdict(`${sent} request(s) · ${rows} row(s)`, sent === 1 && rows === 1);
    },
  },
};

main({ changeDir: __dirname, change: CHANGE, scenarios: SCENARIOS }).catch((e) => {
  console.error(e);
  process.exit(1);
});
