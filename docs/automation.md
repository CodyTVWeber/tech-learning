# Automation facts

Current. Target: `docs/automation.md` in https://github.com/CodyTVWeber/tech-learning (public). Rules: `CodyTVWeber/Public-AI` `shared/automations.md` and each job's `references/cursor-automation.md`.

## All jobs

- Follow repo `AGENTS.md`.
- Time zone: America/Chicago.
- Public repo: the Public-AI privacy section and this repo's public-content rule apply.
- Production: none.

## deps

- Cadence: weekly Wed 03:00 CST (`0 9 * * 3` UTC). Automation: Tech Learning Weekly Dependency Updates.
- Manifests: npm `tools/homeschool/package.json` + `package-lock.json` (`@playwright/test`); pip `tools/anki/requirements.txt` (`genanki`).
- Bump: npm `npm install --save-dev <pkg>@<ver>` in `tools/homeschool`. pip: update the pinned version in `tools/anki/requirements.txt`.
- Majors: attempt (shared policy; no skip).
- All checks (run by the automation in its own environment; same steps as `.github/workflows/homeschool.yml`):
  1. `pip install -r tools/anki/requirements.txt` then `python3 tools/anki/build_decks.py`
  2. `python3 tools/homeschool/build_assets.py --check`
  3. generated files not stale: `git add -A && git diff --cached --exit-code -- . ":(exclude)*.apkg"`; deck note counts = `homeschool/decks/catalog.json` (inline check in the workflow)
  4. `python3 tools/homeschool/check_privacy.py` (extra blocked terms come from a CI secret; unset → that extra check is skipped)
  5. `cd tools/homeschool && npm ci && npx playwright install --with-deps chromium && npx playwright test`
  6. any check `AGENTS.md` names
- Test coverage: THIN. 2 Playwright spec files for about 31 HTML pages; `tools/anki` has no tests. Add `Needs more tests: 2 Playwright specs; tools/anki untested`.

## clean-code

- Cadence: monthly 1st 06:00 CST (`0 12 1 * *` UTC). Automation: Tech Learning Monthly Clean Code.
- Mode: `report` (findings only, draft PR `clean/findings`, file `docs/clean-code-findings.md`, never merged).
- Areas: whole tree (single-area scan). Top-level folders: `homeschool/`, `tools/`, `examples/`, root site files.
- Clean-code script (check 8): none tracked in this repo → thresholds from Public-AI `shared/clean-code.md`.
- Copies list: none.
- Protected paths: shared list only.
- Open `dry/findings` draft PRs: the clean-code job finishes them first (clean-code job file).

## speed

- Not scheduled.

## sweep

- Not scheduled.

## fix-from-logs

- Not scheduled.
