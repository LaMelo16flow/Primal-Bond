# Tests

- `node tests/save_test.mjs`: save slots, repair, backup, migration (no browser needed)
- `node tests/i18n_check.mjs`: every English text has a French text and the reverse
- Browser tests (Playwright + Chrome, software 3D): `python3 tests/browser/run.py tests/browser/<script>.py`
  - `monkey.py`: random input in 11 places; must end with `ERRORS 0`
  - `slots.py`: save slot screen, old save migration, damaged save, delete
  - `prof_coast.py`: frame rate on the coast at Minimum (target 30 or more)
  - `bot3.py`: arena cup run; `bot4.py`: full cave run
- Screenshots go to `/tmp/pb_shots` (or `PB_SHOTS`).
