# Intake feeds

Scheduled deterministic intake for this repo. The thin caller is `.github/workflows/intake-feeds.yml`. It calls `CodyTVWeber/Public-AI/.github/workflows/intake-feeds.yml@main` with `.ai/intake/config.json`.

## Schedule

Daily at `15 14 * * *` UTC, plus `workflow_dispatch`.

## What it collects

Omit `roots` so exporters discover nested npm apps and `tools/anki` pip. With `.automation.yml` `clean_code.enabled: true`, the reusable workflow also exports clean-code findings. `production_read` stays false (see `.automation.yml`).

Sources in config: vuln, deps, perf, clean-code, logs.

## Artifact

Each run uploads `intake-signals` (signals JSONL plus feed files under `.ai/intake/`). Retention is set by the Public-AI reusable workflow.

## Runtime paths

Committed: `.ai/intake/config.json`. Untracked: `.ai/intake/feeds/`, `.ai/intake/unparsed/`, `.ai/intake/signals.jsonl`.
