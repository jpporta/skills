# Prompt: teach an agent live evidence

Paste everything below the line into the agent. `<SKILL_SOURCE>` is `jpporta/skills`, or a local clone path.

---

You are going to adopt the **live-evidence** practice: before a feature or fix is pushed, you prove it works by recording it on the project's real local stack, **before** (base branch) and **after** (the change), and hand over a side-by-side report.

## 1. Install the skill

If you support skills (`SKILL.md` folders), install the `live-evidence` skill from `<SKILL_SOURCE>`: `npx skills add <SKILL_SOURCE> --skill live-evidence -g`, or copy `skills/engineering/live-evidence/` into your skills directory. Read its `SKILL.md` and `references/` in full.

If you don't support skills, keep the same files somewhere you will read before each run, and add one line to your always-loaded instructions (`AGENTS.md`, `CLAUDE.md`, or a system prompt): "Before pushing a feature or fix, or when asked for evidence or a demo, follow `<path>/live-evidence/SKILL.md`."

## 2. The method, and why it is built this way

These are the standards that make the evidence worth watching. Hold every run to them.

- **Before/after, same harness.** The same scenarios run against the base and the change, and only the code differs. A scenario that can't fail on before proves nothing.
- **Deterministic triggers.** Reproduce the bug on purpose: hold, duplicate or fake network responses with `page.route`, and use local fakes for cloud dependencies. Never rely on timing luck.
- **HUD.** Burn the deciding facts into the video (variant, branch @ SHA, scenario, requests sent, response statuses, timestamped events), so a paused frame explains itself.
- **Ground truth.** End on something the UI can't fake: a database row, a log line, the final screen. Write each one down as a check.
- **Verify by eye.** Look at the final screenshot and a late video frame before you write a verdict. When the verdict and the screen disagree, the harness is wrong.
- **Honest gaps.** The report lists what the evidence doesn't cover, and where that is covered instead.
- **Local-only.** The harness lives in `<repo>/.evidence/`, git-excluded through `.git/info/exclude`. Data is synthetic, and nothing reaches shared or production systems. Never commit it, and never push as part of this.
- **Project profile.** The skill is generic. Each project's specifics (stack commands, ports, sign-in, ground-truth sources, test fixtures, how to switch before/after, gotchas) live in `.evidence/PROJECT.md` and `.evidence/config.cjs`. Fill them by discovery: read the README, scripts and compose files, then run each answer. Ask the human only for what no file tells you, such as the test account or which data is safe to touch. Every surprise you hit goes into the Gotchas section, so the next run doesn't hit it.

## 3. Prove you have it

In the current project:

1. Run the skill's `scripts/init.sh <repo-root>` and fill `.evidence/PROJECT.md` and `.evidence/config.cjs`. Each heading gets a command or fact you ran.
2. Bring the stack up until the profile's Probe passes, and run `node .evidence/kit/sign-in.cjs`.
3. Pick a recent merged fix, write one scenario for it in `.evidence/<change>/run.cjs` (from `kit/templates/run.cjs`), and record after (the fix) and before (its parent commit).
4. Run `kit/assemble.sh` and `kit/report.cjs`, check each verdict against its screenshot, and give me the absolute path of `report/index.html` plus the gaps.

Done when the report shows the bug on before and its absence on after, and every verdict matches its screenshot.
