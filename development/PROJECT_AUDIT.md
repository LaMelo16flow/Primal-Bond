# Project audit

Audit of the real repository on 2026-12-23, game version 0.29.0 (`desktop/package.json`).
Story reference: the Story Bible doc "Monster-taming game — Story bible" (rev 18), summarised in `GAME_DESIGN_REFERENCE.md`.

## What the project is

- A browser game in plain JavaScript modules, no build step. Three.js r170 is vendored in `vendor/three` and loaded by an import map in `index.html`.
- A Windows app wraps the same files with Electron (`desktop/`). GitHub Actions (`.github/workflows/build.yml`) builds the Windows and web zips and publishes a release for each version in `desktop/package.json`.
- 6,500 lines of game code in 17 files (`js/`). `main.js` (2,700 lines) holds the game loop, story, combat and most systems.

## Entry points

| File | Role |
|---|---|
| `index.html` | Page, HUD markup, import map, loads `js/main.js` |
| `js/main.js` | Boot, game loop, player, partner, wild Kin, combat, story, quests, saving, all features |
| `js/world.js` | Drowned Coast, roads, open-world lands, height map, water, sky, colliders, docks |
| `js/thornwood.js`, `js/ashveil.js` | The two other story regions |
| `js/models.js` | Loading Tripo models, people animation, Kin animation, materials |
| `js/data.js` | Kin species, moves, Lineages, Awakening rules, stats |
| `js/ui.js`, `js/settings.js`, `js/i18n.js` | HUD, menus, settings, English and French texts |
| `js/input.js` | Keyboard, mouse, touch, rebinding |
| `js/audio.js`, `js/fx.js` | Music and sound, visual effects |

## Assets

- `models/tripo/`: Tripo AI models. 17 Kin (15 rigged), 6 player looks and 15 NPCs (rigged), 41 scenery models.
- `models/*.glb`: older Blender models (fallbacks), made by the scripts in `blender/`.
- `audio/`: 4 recorded music tracks (ElevenLabs); most sound effects are synthesised in `audio.js`.

## Testing that exists

Playwright scripts in the working folder (`/home/claude/test`, not in the repo): random-input fuzzing in 11 areas, chapter walk-throughs, menu test, FPS test, and bots for the arena, a full cave, riding, benches, fishing, fainting and races. They are moved into the repo in Stage 1 (see `TESTING_STRATEGY.md`).

## Main gaps against the Story Bible

1. Regions: 3 of the 6 Bible regions exist (Drowned Coast, Thornwood, Ashveil Wastes). Shrieking Peaks, Sunspire Highlands, Gloamfen and the Central Rift are missing.
2. Two extra lands exist that are not in the Bible: "Stonecrown Highlands" and "Mirrormere". The owner must decide whether they become Bible regions (for example the Shrieking Peaks) or stay as side areas.
3. Story: Act 1 is playable, and Act 2 is partly there (Ashveil, Voss, Kharnox). The second half of Act 2, Acts 3 and 4, and all four endings are missing.
4. Chaining as a player choice (Chain crystals, Chained partners, corruption) is missing. Enemy Chained Kin and freeing them exist.
5. Bosses: Sylvara and Kharnox exist. Vael, Solvane, Umbriel, Thalassor and Crane are missing.
6. Persistence: one save, no slots, no validation, no backup, no migration.
7. Accessibility: no text scaling, no colour-blind options, no controller support.
8. The game shell has no credits, game-over screen or ending screens.
