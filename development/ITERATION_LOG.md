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

## Iteration 2 — Stage 1: text size and high contrast (2026-12-23, v0.31.0)

- Problem: no way to make text bigger or easier to read; large text would also break the HUD.
- Built: Settings has a new Display tab with Text size (Normal, Large, Extra large) and High contrast. All CSS font sizes follow one scale value. High contrast gives black and white panels with yellow edges. On phones the joystick, action and item buttons keep their size; the party card widens with the text; the landscape item column moves aside.
- Fixed on the way: the party card name and level wrapped onto two lines at large sizes; the landscape item column covered the party card.
- Tests: `display.py` at 1, 1.2 and 1.4 with and without contrast, desktop 1280×720 and touch phone 390×760 and 844×390: no text overflow found, screenshots checked. Regression `monkey.py` ERRORS 0, save tests 19/19, texts 492/492.
- Screenshots: `screenshots/0.31_*`.
- Known limits: the objective banner on a portrait phone sits between the party card and the map and wraps to two lines at Extra large; readable, not overlapping.

## Iteration 3 — Stage 1: load failures (2026-12-23, v0.32.0)

- Problem: a missing game script left the loading text forever (the error never reached the page handler); the start-up message had no Reload button; if the 3D context was lost during play the screen froze with no message and no save; failed model files were not reported.
- Built: start-up failure screen with a Reload button (English or French, from the saved language); the main script tag reports a failed file; a note with Reload appears if loading takes over 90 s; losing the 3D context saves the game and shows a Reload screen; every model file that fails is logged (`LOAD_FAILS` in `js/models.js`) and the game uses the simpler fallback shape.
- Tests: `failsafe.py`: blocked rigged Kharnling model, the game started and played with the fallback, file logged; forced context loss during play, the screen appeared and slot 1 was saved; blocked `js/fx.js`, the failure screen appeared and Reload worked. Regression `monkey.py` ERRORS 0, `slots.py` no page errors.
- Not tested: the 90 s slow-loading note (timer only).
