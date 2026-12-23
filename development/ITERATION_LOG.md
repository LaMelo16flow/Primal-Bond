# Iteration log

## Iteration 0 — Stage 0 audit (2026-12-23)

- Inspected: repository at v0.29.0 (commit 4a27844), all code entry points, Story Bible rev 18.
- Created: `development/` documents, feature matrix, roadmap, test notes, `tests/i18n_check.mjs`.
- Baseline: random-input test `ERRORS 0`; coast frame rate at Minimum 37.7 FPS (software 3D, no GPU); English 471 / French 471 texts, none missing.
- Result: Stage 0 passed (audit done, baseline measured, documents created).

## Iteration 1 — Stage 1: save slots (2026-12-23, v0.30.0)

- Problem: one save only, no check of saved data, no backup; a damaged save could break loading.
- Built: `js/save.js` with 3 slots, a backup per slot, repair of bad values, fallback to the backup, migration of the old 0.29 save into slot 1 (old save kept). Title screen: New Game asks for a slot, Load Game lists slots with Load and Delete (tap twice to erase or delete). A toast says when saving fails, when the backup was used, or when a save was repaired.
- Tests: `node tests/save_test.mjs` 19/19 passed. Browser `slots.py`: migration, new game in slot 2, reload, damaged slot 2 loads its backup with the message, delete slot 1; phone and desktop screenshots checked. Regression `monkey.py` ERRORS 0. Texts 486/486.
- Screenshots: `screenshots/0.30_slots_phone.png`, `screenshots/0.30_slots_desktop.png`.
- Known limits: saves live in the browser storage only (no cloud); the Windows app keeps its own storage.
