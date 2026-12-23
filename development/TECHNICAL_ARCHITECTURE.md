# Technical architecture

## Runtime

- ES modules loaded directly by the browser (no bundler). `index.html` maps `three` and `three/addons/` to `vendor/three`.
- One `requestAnimationFrame` loop in `main.js` (`frame()`): read input, update the world and game state by phase (`menu`, `play`, `cutscene`, …), render (with bloom on Medium and above), clear one-frame input.
- Game state lives in one `state` object (party, flags, choices, inventory, dex, position, time), saved as JSON in `localStorage` (`pb_save_v2`).

## Main systems (all in `js/main.js` unless noted)

| System | Where |
|---|---|
| Graphics quality (Minimum, Low, Medium, High, Ultra, Auto) | `applyQuality`, `autoQuality`; `world.setQuality` |
| Player movement (acceleration, roll, riding, sitting) | `updatePlayer`, `place` |
| Partner Kin, Echo every 18 s, Tether meter, Tether Burst | `updateComp`, `ECHO_CD`, `tetherStrike`, `tetherBurst` |
| Wild Kin AI, zones, night spawns, bosses | `spawnWild`, `updateWild`, `ZONES` in `world.js` |
| Damage, Lineage multiplier (1.5 / 0.67) | `hitWild`, `lineageMult` in `data.js` |
| Calming, bonding, purifying Hollow Kin, freeing Chained Kin | `tryBond`, `corinYields`, related flags |
| Awakening (level 8 / trust 20 / 1 shard; level 16 / trust 50 / 3 shards; Calm or Fury) | `AWAKEN` in `data.js`, `awakenState` |
| Story flags, choices, objectives, cutscenes | `state.flags`, `state.choices`, `objectiveGoal`, cutscene helpers |
| Open-world travel, roads, regions | `canWalkZ`, `checkTravel`, `world.js` |
| Collisions | `world.colliders` (circles) on a grid, `resolveCollisions`, `propColliders` in `models.js`; dock decks |
| Caves | `DUNGEONS`, `PADS` in `world.js` |
| Features: arena, rival, races, fishing, cooking, benches | `buildArena`, `RIVAL`, `RACES`, `FISH_SPOTS`, `cookMenu`, `BENCHES` |
| People animation (weights, seated pose, reaching) | `tripoHuman`, `seatBody`, `reachArms` in `models.js` |

## Test hook

`window.__pb` exposes the state, player, partner, wild Kin and helper functions so tests can jump to any situation.

## Known structural debt

- `main.js` is too large. Splitting it into modules (combat, story, features, persistence) is planned for Stage 1, one module at a time with tests after each move.
