---
name: live-evidence
description: "Live evidence: record before/after videos and screenshots of a change running on the project's real local stack, with ground truth on screen. Use before pushing a feature or fix, or when asked for evidence, a demo, a recording or a before/after comparison."
---

Evidence is a **before/after** recording of the change doing its job on the real local stack, with **ground truth** on screen. Video first; screenshots back it up. A reviewer who never runs the code should be able to watch the side-by-side and see that the change works.

Everything lives in `<repo>/.evidence/`, **local-only**: git-excluded, synthetic data, nothing reaches a shared or production system. The project's specifics (how to start the stack, sign in, read ground truth, clean up) live in its **profile**, `.evidence/PROJECT.md`. This skill is the method; the profile is the project.

## Steps

1. **Profile.** Read `.evidence/PROJECT.md`. If it is missing, run `scripts/init.sh <repo-root>` from this skill's folder, then fill the profile following [`references/project-profile.md`](references/project-profile.md). Done when every heading in the profile has a tested answer, and `.evidence/config.cjs` points at the app.
2. **Stack up.** Start what the profile lists, logs into `.evidence/logs/`. Done when the profile's probe passes.
3. **Signed in.** `node .evidence/kit/sign-in.cjs` prints `ALREADY_SIGNED_IN`, `NO_SIGN_IN` (the app has none), or opens a window: ask the user to sign in there and wait for `SIGNED_IN`. The session persists in `.evidence/profile/`.
4. **Scenarios.** Copy `.evidence/kit/templates/run.cjs` to `.evidence/<change>/run.cjs` (`<change>` is the ticket ID or branch slug) and write one scenario per behaviour the change claims. Each scenario is **deterministic**, shows on the **HUD** what decides pass or fail, and ends on **ground truth**. Read [`references/scenarios.md`](references/scenarios.md) before writing the first one. A change with no UI (a CLI, a job, a lambda) is recorded in a terminal: [`references/non-browser.md`](references/non-browser.md).
5. **After, then before.** Run `EVIDENCE_VARIANT=after node run.cjs` on the branch and `EVIDENCE_VARIANT=before` on the base, switching the code the way the profile says (a worktree, or a detached checkout plus restarts). Leave every checkout on the branch it started on.
6. **Verify by eye.** Read each scenario's final screenshot, and one late frame of each video (`ffmpeg -sseof -2 -i <video> -frames:v 1 <png>`). Every verdict's wording must match what the screen shows; fix the harness, not the wording, when they disagree.
7. **Assemble.** `bash .evidence/kit/assemble.sh .evidence/<change>` (MP4s and side-by-sides), then `node .evidence/kit/report.cjs .evidence/<change> "<title>"`. Give the user the absolute path of `report/index.html`, and list what the evidence does not cover.

Done when every scenario has a before and an after video, every verdict was checked against a screenshot, and the report names its gaps.

Publishing is a separate ask. Upload where the profile says (the issue tracker, usually). A PR description gets links, since GitHub plays only videos uploaded through its web editor.

## Rules that hold in every project

- **Before is the base branch, unchanged.** Same harness, same scenarios, same data; only the code differs. A scenario that can't fail on before proves nothing: say so in the report.
- The harness and outputs never get committed. `init.sh` adds `/.evidence/` to `.git/info/exclude`, leaving `.gitignore` alone.
- Data is synthetic, and any cleanup touches only rows the run created or the test fixtures the profile names.
- Stop servers by PID (`ss -ltnp`), never by a `pkill -f` pattern that can match your own shell.
- When something in the project surprises you (a sign-in quirk, a stale env file, a flaky selector), add it to the profile's Gotchas before moving on. The profile is where the next run learns.
