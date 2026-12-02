# skills

Joao Porta's agent skills, in one repo. Each skill is a folder with a `SKILL.md`, grouped by category: `skills/<category>/<name>/`.

## Install

With the [skills CLI](https://github.com/vercel-labs/skills), for Claude Code, Codex, Cursor and other agents:

```sh
npx skills add jpporta/skills --list                    # see what's here
npx skills add jpporta/skills --skill live-evidence -g  # one skill, globally
npx skills add jpporta/skills -g                        # pick from all of them
```

As a Claude Code plugin (all public skills at once):

```
/plugin marketplace add jpporta/skills
/plugin install jpporta-skills@jpporta
```

## Skills

<!-- skills-index:start -->

### engineering

| Skill | What it does |
|---|---|
| [`live-evidence`](skills/engineering/live-evidence) | Live evidence: record before/after videos and screenshots of a change running on the project's real local stack, with ground truth on screen. |

<!-- skills-index:end -->

## Working on this repo

See [AGENTS.md](AGENTS.md). In short:

- `scripts/new-skill.sh <category> <name>` scaffolds a skill.
- `scripts/adopt-skill.sh <category> <path>` moves a skill you already have into the bank.
- `scripts/link-skills.sh` symlinks every skill into `~/.claude/skills`, so edits here are live.
- `node scripts/sync.mjs` validates the skills and regenerates the index above and `.claude-plugin/plugin.json`. CI runs it with `--check`.

Prompts that teach other agents a skill's practice live in [`docs/teach/`](docs/teach).

## License

MIT, see [LICENSE](LICENSE).
