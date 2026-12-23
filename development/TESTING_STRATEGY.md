# Testing strategy

See `tests/README.md` for how to run each test.

- Logic tests in Node (no browser): save system, text keys. Run on every change to those parts.
- Browser tests (Playwright, software 3D at 1280×720 and 390×760): random input (`monkey.py`, must report `ERRORS 0`), feature bots (arena, cave, slots), frame rate (`prof_coast.py`).
- Visual review: screenshots of every changed screen at phone and desktop size, stored in `development/screenshots/` with the version in the name.
- Not covered yet: real phones, real Windows PC, controllers, sound by ear.
- Results are recorded only when a test was actually run; a test that was not run is written as "not run".
