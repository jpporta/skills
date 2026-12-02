// Records a command running in a real terminal: ttyd serves it on loopback,
// Playwright records it with a banner. Writes <out-dir>/terminal.webm,
// terminal-final.png, and exit-code.txt.
//   node record-terminal.cjs <out-dir> "<banner>" -- <command...>
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { launch } = require("./lib/browser.cjs");

const sep = process.argv.indexOf("--");
const [outDir, banner] = process.argv.slice(2, sep);
const command = process.argv.slice(sep + 1);
if (sep < 0 || !outDir || !command.length) {
  console.error('usage: record-terminal.cjs <out-dir> "<banner>" -- <command...>');
  process.exit(2);
}
const OUT = path.resolve(outDir);
fs.mkdirSync(OUT, { recursive: true });
const done = path.join(OUT, ".terminal-done");
fs.rmSync(done, { force: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const quoted = command.map((a) => `'${a.replace(/'/g, `'\\''`)}'`).join(" ");
const script = `clear; echo '$ ${command.join(" ").replace(/'/g, "")}'; ${quoted}; echo $? > '${done}'; sleep 5`;

(async () => {
  const port = 7700 + Math.floor(Math.random() * 200);
  const env = { ...process.env, FORCE_COLOR: "1" };
  delete env.LD_LIBRARY_PATH;
  const ttyd = spawn(
    "ttyd",
    ["-p", String(port), "-i", "lo", "-o", "-t", "fontSize=16", "-t", "disableLeaveAlert=true",
     "-t", 'theme={"background":"#0b1020","foreground":"#e5e7eb"}', "bash", "-c", script],
    { env, stdio: ["ignore", "ignore", "pipe"] }
  );
  ttyd.on("error", (e) => {
    console.error("ttyd failed to start (is it installed?):", e.message);
    process.exit(1);
  });
  await sleep(1000);

  const context = await launch({ headless: true, videoDir: OUT });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.addInitScript((text) => {
    const add = () => {
      if (!document.body || document.getElementById("evidence-hud")) return;
      const el = document.createElement("div");
      el.id = "evidence-hud";
      el.textContent = text;
      el.style.cssText =
        "position:fixed;left:0;right:0;top:0;height:44px;z-index:2147483647;background:#1d4ed8;color:#fff;" +
        "font:600 16px/44px ui-monospace,Menlo,monospace;padding:0 16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      document.body.appendChild(el);
      const st = document.createElement("style");
      st.textContent =
        "html,body{height:100%;margin:0} #terminal-container{position:absolute!important;top:48px!important;left:6px;right:6px;bottom:4px;height:auto!important;width:auto!important}";
      document.head.appendChild(st);
    };
    document.addEventListener("DOMContentLoaded", add);
    setInterval(add, 200);
  }, banner ?? "");
  await page.goto(`http://127.0.0.1:${port}/`);
  await sleep(1500);
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));

  const deadline = Date.now() + Number(process.env.EVIDENCE_TERMINAL_TIMEOUT_MS ?? 10 * 60_000);
  while (!fs.existsSync(done) && Date.now() < deadline) await sleep(1000);
  await sleep(3000);
  await page.screenshot({ path: path.join(OUT, "terminal-final.png") });
  const code = fs.existsSync(done) ? fs.readFileSync(done, "utf8").trim() : "timeout";
  const video = page.video();
  await context.close();
  if (video) fs.renameSync(await video.path(), path.join(OUT, "terminal.webm"));
  ttyd.kill("SIGTERM");
  fs.rmSync(done, { force: true });
  fs.writeFileSync(path.join(OUT, "exit-code.txt"), code + "\n");
  console.log(`recorded ${path.join(OUT, "terminal.webm")} (command exit ${code})`);
  process.exitCode = code === "0" ? 0 : 1;
})().catch((e) => {
  console.error("ERROR", e.message);
  process.exit(1);
});
