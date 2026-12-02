// Live-evidence settings for this project. Read by .evidence/kit/*.
// See the live-evidence skill's references/project-profile.md.
module.exports = {
  // The URL the browser opens.
  web: "http://localhost:3000",

  // Absolute path of the playwright or @playwright/test package folder, when it
  // does not resolve from the repo root (monorepos often have it in one app).
  playwright: undefined,

  // Absolute path of a Chromium binary, when Playwright's bundled one doesn't run.
  chromium: undefined,

  viewport: { width: 1440, height: 900 },
  ignoreHTTPSErrors: true,
  launchArgs: ["--ignore-certificate-errors", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],

  // True when the signed-in app is on screen (an element only it shows, not a
  // cookie). Delete this function when the app has no sign-in.
  isSignedIn: async (page) => page.getByRole("navigation").first().isVisible(),
};
