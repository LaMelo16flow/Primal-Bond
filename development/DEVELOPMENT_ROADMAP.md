# Development roadmap

Order follows the directive. A stage passes only when its acceptance criteria are met and tested.

| Stage | Goal | State |
|---|---|---|
| 0 | Audit and baseline | Passed 2026-12-23 |
| 1 | Foundation: saves, errors, settings, tests in the repo | Passed 2026-12-24 (splitting `main.js` carried forward) |
| 2 | Player and movement | In progress: jump done; next swimming in shallow water, then the Stage 2 pass check |
| 3 | Kin system: personalities, all clips for four-legged Kin | Partial |
| 4 | Bonding, Resonance, trust unlocks, rejection | Partial |
| 5 | Chaining for the player, Hollow spread | Partial (enemy side only) |
| 6 | World: Shrieking Peaks, Sunspire, Gloamfen, Rift | Missing; needs owner decision on Stonecrown and Mirrormere |
| 7 | Story Acts 2 (second half) to 4, endings | Missing; dialogue not in the Bible needs owner approval |
| 8 | Bosses: Vael, Solvane, Umbriel, Thalassor, Crane | Missing |
| 9 | Interface: journal, game over, credits, controller | Partial |
| 10 | Accessibility: text size, colour options | Missing |
| 11 | Release: performance, phone and Windows checks, notes | Not started |

## Stage 1 remaining

1. Done in 0.31: text size and high contrast.
2. Done in 0.32: failure screens and model fallbacks.
3. Split `main.js`: persistence first (done by `save.js`), then features (arena, races, fishing, cooking) into `js/features.js`.
