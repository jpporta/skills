# Skill bank

This repo publishes agent skills through `npx skills add jpporta/skills` and as a Claude Code plugin (`.claude-plugin/`).

- A skill is `skills/<category>/<name>/SKILL.md`, exactly two levels under `skills/`. Its frontmatter `name` equals the folder name, which is lowercase and hyphenated and unique across the repo. Reuse a category when one fits; a new category is just a new folder.
- Start one with `scripts/new-skill.sh <category> <name>`. Bring in an existing local one with `scripts/adopt-skill.sh <category> <path>`, which moves it here and symlinks it back. Before committing an adopted skill, read it for private details (customer names, internal URLs, credentials, personal paths): the repo is public. Move project specifics out of the skill into a per-project file the skill reads, as `live-evidence` does with `.evidence/PROJECT.md`.
- Set `metadata.internal: true` in a skill's frontmatter for work in progress. The CLI hides it unless `INSTALL_INTERNAL_SKILLS=1` is set, and the plugin leaves it out.
- `README.md`'s skills index and `.claude-plugin/plugin.json`'s `skills` list are generated: run `node scripts/sync.mjs` after adding, renaming or removing a skill, or after changing a description. CI fails when they are stale.
- Everything in a skill's folder gets installed. Human-facing material that isn't for the agent (teaching prompts, demos) goes in `docs/`.
- Bump `version` in `.claude-plugin/plugin.json` when a release changes what plugin users get.
- Write skills following the `writing-for-agents` skill when it's available.
