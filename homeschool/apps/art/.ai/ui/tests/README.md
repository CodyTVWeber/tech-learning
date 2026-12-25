# Harbor Studio UI checks

Config: `../config.json` (all 8 critics enabled).

```bash
# From homeschool/apps/art after PUBLIC_AI_SYNC_SKIP_HOOKS=1 npm ci && npm run public-ai:sync
node .public-ai/skills/ui-config/scripts/check-ui-config.mjs --path . --require
```

Playwright (repo): `cd tools/homeschool && npx playwright test tests/art.spec.js`

Mascot rule: Kingfisher PNGs are static pose swaps only — no CSS bounce/wobble/float on `img.kingfisher`.
