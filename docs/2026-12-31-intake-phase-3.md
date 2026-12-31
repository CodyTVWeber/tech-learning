Date: 2026-12-31

# Intake Phase 3 consumer wiring

Owner approval (2026-12-31): wire per-repo deps/findings feeds through the shared Public-AI reusable workflow (Public-AI #255, #257, #258).

This repo added a thin `intake-feeds` caller and committed `.ai/intake/config.json` from the Public-AI consumer template. Pack exporter and intake-run logic stay in Public-AI; this tree does not vendor them.
