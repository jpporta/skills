# Writing a project profile

The profile is `.evidence/PROJECT.md` plus `.evidence/config.cjs`. `init.sh` creates both from templates. Fill them by **discovery**: read the README, `package.json` scripts, `docker-compose*`, `.env.example`, `Makefile`, launch configs, and the agent docs (`AGENTS.md`, `CLAUDE.md`). Then run each answer once. Ask the user only for what no file tells you: which test account to use, and which data is safe to create or delete.

Every answer is a command or a fact you ran or saw. "Probably `npm run dev`" doesn't count.

## PROJECT.md headings

- **Stack.** Every process the change needs, with the exact start command, its port, where its log goes (`.evidence/logs/<name>.log`), and env overrides. Cover each service that serves pages, answers the API, or holds the data.
- **Probe.** One or more commands that pass only when the stack is ready, for example `curl -skf https://localhost:3000` or `ss -ltn | grep :8443`.
- **Sign-in.** How a human signs in locally, which test account, and what "signed in" looks like on screen: an element only the signed-in app shows. A cookie is not proof. Mirror it in `config.cjs` `isSignedIn`. Write "none" when the app has no sign-in.
- **Ground truth.** Where the real outcome can be read: a database query (with how to get read access locally), a log file and the lines to grep for, a queue, an API. A scenario ends on one of these, not only on what the UI claims.
- **Test data and cleanup.** Which fixtures (users, groups, orgs) are for tests, how to reset them, and what a run must clean up.
- **Switching before/after.** How to run the base: a `git worktree` with its own ports if the project supports it, otherwise `git checkout --detach <ref>` in the main checkout, plus which processes need a restart (anything that builds on start), and which hot-reload.
- **Publishing.** Where evidence gets uploaded when the user asks, and how.
- **Gotchas.** Each surprise, one line, with its fix. Start empty; grow it every run.

## config.cjs

The kit's scripts read it. Set:

- `web`: the app URL the browser opens.
- `playwright`: leave unset when `playwright` or `@playwright/test` resolves from the repo root; otherwise the absolute path of the package folder (in a monorepo, often `<app>/node_modules/@playwright/test`).
- `chromium`: unset for Playwright's bundled browser; an absolute path when that doesn't run (NixOS, for one, needs the system Chromium).
- `isSignedIn(page)`: returns true when the signed-in screen shows. `null` for no sign-in.
- `launchArgs`, `viewport`, `ignoreHTTPSErrors`: adjust for self-signed local TLS or media devices.

Done when `node .evidence/kit/sign-in.cjs` gives the right answer and every Probe command passes.
