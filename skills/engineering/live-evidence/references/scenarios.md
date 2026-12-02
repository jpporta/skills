# Writing scenarios

A scenario is one claim of the change, shown happening. The template `kit/templates/run.cjs` and `kit/lib/run-kit.cjs` handle the recording, HUD, diagnostics and `result.json`. You write the steps and the checks.

## Deterministic triggers

Reproduce the trigger on purpose, never by hoping for timing or luck. Shape the network with `page.route`:

- **Hold** a request for a fixed time, then release all held copies together. This simulates a stall or a race.
- **Duplicate** it: send the same request twice at once with `context.request.fetch(req)`, then fulfil the page with one copy.
- **Fake** the answer with `route.fulfill({ status, body })`: an error code, an empty reply, or rows the local database can't hold.

Count only the request under test: match its exact path and method, not a prefix that also matches sub-routes. For time-based behaviour, prefer the app's own clock hooks or `page.clock` to long sleeps.

When the local stack can't produce a dependency (a cloud model, a third-party API), run a local **fake** on loopback, and point the app at it through env. Make the fake refuse anything that isn't loopback.

## HUD

The video must explain itself. `ctx.hud(lines)` burns a panel into the page showing:

- the change, variant, branch and SHA, and the scenario title;
- the counters that decide the verdict (requests sent, responses with status, toasts, rows);
- the last few events with timestamps (`ctx.note`).

Update it at every step that matters, so a paused frame shows the state.

## Ground truth

End every scenario on something the UI can't fake: a database row (`ctx.check('open sessions', rows.length)`), a log line slice taken from a byte offset at scenario start, or the final screen. Record each in `ctx.check(label, value)`; they land in `result.json` and the report.

## Verdicts

`ctx.verdict(text, pass)` writes one line per scenario, in plain words that a reader can match against the screenshot, for example "1 launch request · 1 open session · entered the group". Write `pass` as `true` or `false` against what the change claims, and `null` when the before run is only there to show the old behaviour. Never write a verdict the screen doesn't show.

## Hygiene

- Clean up the leftovers of earlier runs at the start of each scenario, and log it on the HUD.
- Screenshots at each decisive moment: `ctx.shot('02-after-second-click')`.
- One scenario per process run is fine. `node run.cjs A C` runs a subset.
- Keep the gaps honest: what the evidence can't show live (an outage, a cloud-only path) goes in the report's notes with where it is covered instead (a unit test, for example).
