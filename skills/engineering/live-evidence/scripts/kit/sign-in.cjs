// One-time manual sign-in. Prints NO_SIGN_IN (config has no isSignedIn),
// ALREADY_SIGNED_IN, or opens a window and waits up to 15 min for SIGNED_IN.
const { launch, isSignedIn, config, WEB } = require("./lib/browser.cjs");

(async () => {
  if (typeof config.isSignedIn !== "function") {
    console.log("NO_SIGN_IN");
    return;
  }
  const context = await launch({ headless: false });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(WEB);
  await page.waitForTimeout(config.signInSettleMs ?? 5000);
  if (await isSignedIn(page)) {
    console.log("ALREADY_SIGNED_IN");
  } else {
    console.log("WAITING_FOR_SIGN_IN");
    const deadline = Date.now() + 15 * 60_000;
    while (!(await isSignedIn(page))) {
      if (Date.now() > deadline) {
        console.log("TIMEOUT");
        await context.close();
        process.exit(1);
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
    console.log("SIGNED_IN");
    await page.waitForTimeout(3000);
  }
  console.log("URL", page.url());
  await context.close();
})().catch((e) => {
  console.error("ERROR", e.message);
  process.exit(1);
});
