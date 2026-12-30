# geography — agent notes

Follow `homeschool/AGENTS.md` (and root `AGENTS.md`). Subject agents write only this folder and related `homeschool/decks/` files.

`public-ai-sync` is agent tooling only. After `PUBLIC_AI_SYNC_SKIP_HOOKS=1 npm ci`, gitignored `.public-ai/` and skill links fill in from `CodyTVWeber/Public-AI` `main` (includes `ui-config`). There is no site bundler and no Public-AI git hooks from this package.

UI look for this app lives in `.ai/ui/config.json` (see Public-AI `ui-config`). Keep it valid with `node .public-ai/skills/ui-config/scripts/check-ui-config.mjs --path . --require` after sync.
