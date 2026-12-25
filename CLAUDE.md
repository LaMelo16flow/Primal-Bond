# Primal Bond

A 3D anime-style monster-taming game for PC (Windows app and desktop browser). Three.js, no build step. The owner decided on 2026-12-25: PC only. The touch version was removed in 0.39: do not add it back.

## Every time

1. Read `STATUS.md` first. Trust it, and check again only what the new task changes.
2. If something needed is missing or unclear, ask. Do not invent it.
3. After a change, update `STATUS.md` in the same commit: the date, what is done, what is next, one line of history.
4. The owner works from a phone, so give results that open there: a link, a picture or a short summary.
5. Never commit passwords, keys or personal details.

## Where to look

- `js/main.js` game loop and play, `world.js` and `thornwood.js` regions, `fx.js` effects, `ui.js` menus, `data.js` Kin and moves, `models.js` loading models, `input.js` controls, `items.js` items and recipes, `cave.js` caves, `audio.js` sound
- `js/i18n.js`: texts. Every new text needs French and English
- `models/*.glb` are made by the Python scripts in `blender/`: change the script, then export again
- `DEVLOG.md`: full notes per version. Read only the newest entry unless you need more

## Design decisions to keep

- Kin are fragments of the Primals: no cute round creatures. The game must not look like Pokemon
- Six Lineages instead of types, Calm or Fury Awakening instead of evolution, one partner plus Echoes
- Player chooses gender and looks. Dialogue is text only for now

## Check before pushing

Serve the folder (`python3 -m http.server`) and open it in a real browser at desktop size (1280x720 and 1920x1080). No console errors. Add an entry to `DEVLOG.md` for each version.

## Save tokens

- Search for the exact place first, then read only those lines. Do not read whole long files or list the whole repository
- Do not read again what is already in this chat or in `STATUS.md`
- Skip `node_modules`, built files, `lib/`, models, pictures and lock files
- Change only what the task needs, test once at the end, and reply in a few short lines
- No helper agents, long reports or extra features unless asked
