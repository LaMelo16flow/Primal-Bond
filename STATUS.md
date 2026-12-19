# Status

Read this first. Last updated: 2026-12-19.

## Now

- Version 0.8 (2026-12-19) on `main`
- Regions: the Drowned Coast (Brinehollow), the Thornwood (Sylvara boss), the Ashveil Wastes (Kharnox boss, `js/ashveil.js`)
- Windows PC app: `desktop/` (Electron). Build the Windows zip with `cd desktop && npx electron-builder --win zip -c.win.signAndEditExecutable=false` after copying the game into `desktop/game/`. A GitHub Actions build could not be added: the push token is not allowed to write workflow files. Three.js is bundled in `vendor/`, so the game runs offline
- 10 Kin now use Tripo AI sculpts from `models/tripo/` (loaded first in `models.js`, Blender models are the fallback)

## Done

- 0.8: heavier combat (knockback, hit-stop, interrupts, perfect dodge, spam penalty, clear attack warnings), code-driven limb motion for Tripo Kin, camera fix, painterly world/people shading, herds, birds and fish, elite Kin, 6 treasures, 6 lore stones, 4 trainer duels; Chapter 2 and side quests tested end to end; fixed a bug that threw players out of the Ashveil Wastes and a Solvyrm crash

- 0.7: Tripo creatures, Chapter 2 Ashveil Wastes, 8 new Kin, Kin Dex, side quests, Old Teo
- 0.6: Lineage combat effects, day and night, rain, painted models, facial expressions
- 0.5: people remodeled with real animation, cutscenes, quality setting
- 0.4: painted look, new village, forest and sea
- 0.3: Thornwood, combos, sound and music

## Next

- Tripo credits ran out. Still on Blender models: Ashwisp, Quartzback, Geyserpup, Solflare, Thornling, Bastion, Kharnox, world pieces, people. Continue when the owner has credits again
- Owner wants many more creatures later: agree the designs with him first
- Not yet run on a real Windows PC or a real phone
- Rigging with Tripo when credits are back would replace the code-driven motion

## History

| Date | Change |
|---|---|
| 2026-12-19 | Free agent: an issue titled "Agent: ..." by the owner starts it |
| 2026-12-19 | v0.8: combat feel, creature motion, camera, world activities, Chapter 2 tested |
| 2026-12-19 | Windows PC app (Electron, zip build), Three.js bundled offline |
| 2026-12-19 | v0.7: Tripo creatures, Ashveil Wastes, Kin Dex, side quests |
| 2026-12-19 | Added `CLAUDE.md` and this file |
