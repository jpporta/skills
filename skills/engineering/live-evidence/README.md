# live-evidence

Before/after videos and screenshots of a change running on a project's real local stack, with ground truth on screen and a report that compares them side by side. It works in any repo. The skill is the method plus a small Playwright/ffmpeg kit. Each project keeps its specifics in a local profile, `.evidence/PROJECT.md`, which the agent writes the first time it uses the skill there.

```
SKILL.md          the method (steps, done criteria, rules)
references/       profile writing, scenario craft, terminal (no-UI) evidence
scripts/init.sh   sets up <repo>/.evidence (kit, config, profile, git exclude)
scripts/kit/      copied into each project: runner, HUD, sign-in, terminal recorder, assemble, report
```

Install: `npx skills add jpporta/skills --skill live-evidence -g`.

Requirements: Node 18+, `ffmpeg`, and Playwright in the project or anywhere `.evidence/config.cjs` can point to. `ttyd` is needed only for terminal recordings.

First use in a project: ask the agent for "live evidence" for a change. With no `.evidence/PROJECT.md`, it runs `init.sh` and fills the profile by reading the repo and running each answer. Then it records. Later runs reuse the profile, and add to its Gotchas.

To teach an agent the practice without installing first, paste [`docs/teach/live-evidence.md`](../../../docs/teach/live-evidence.md) into it.
