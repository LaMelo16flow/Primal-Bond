# Development roadmap

Order follows the directive. A stage passes only when its acceptance criteria are met and tested.

| Stage | Goal | State |
|---|---|---|
| 0 | Audit and baseline | Passed 2026-12-23 |
| 1 | Foundation: saves, errors, settings, tests in the repo, split `main.js` | In progress: save slots done |
| 2 | Core playable loop polish (player, camera, combat feel) | Mostly built earlier; recheck against criteria |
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

1. Text size setting and high-contrast option (small, testable) — moved here from Stage 10 because they are settings work.
2. Error screen for a failed model or script load, with a reload button.
3. Split `main.js`: persistence first (done by `save.js`), then features (arena, races, fishing, cooking) into `js/features.js`.
