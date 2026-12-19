# Status

Read this first. Last updated: 2026-12-19.

## Now

- Version 0.7 (2026-12-19) on `main`
- Regions: the Drowned Coast (Brinehollow), the Thornwood (Sylvara boss), the Ashveil Wastes (Kharnox boss, `js/ashveil.js`)
- Windows PC app: `desktop/` (Electron). Build the Windows zip with `cd desktop && npx electron-builder --win zip -c.win.signAndEditExecutable=false` after copying the game into `desktop/game/`. A GitHub Actions build could not be added: the push token is not allowed to write workflow files. Three.js is bundled in `vendor/`, so the game runs offline
- 10 Kin now use Tripo AI sculpts from `models/tripo/` (loaded first in `models.js`, Blender models are the fallback)

## Done

- 0.7: Tripo creatures, Chapter 2 Ashveil Wastes, 8 new Kin, Kin Dex, side quests, Old Teo
- 0.6: Lineage combat effects, day and night, rain, painted models, facial expressions
- 0.5: people remodeled with real animation, cutscenes, quality setting
- 0.4: painted look, new village, forest and sea
- 0.3: Thornwood, combos, sound and music

## Next

- Tripo credits ran out. Still on Blender models: Ashwisp, Quartzback, Geyserpup, Solflare, Thornling, Bastion, Kharnox, world pieces, people. Continue when the owner has credits again
- Owner wants many more creatures later: agree the designs with him first
- Play Chapter 2 and the side quests through end to end (not done yet)

## History

| Date | Change |
|---|---|
| 2026-12-19 | Free agent: an issue titled "Agent: ..." by the owner starts it |
| 2026-12-19 | Windows PC app (Electron, zip build), Three.js bundled offline |
| 2026-12-19 | v0.7: Tripo creatures, Ashveil Wastes, Kin Dex, side quests |
| 2026-12-19 | Added `CLAUDE.md` and this file |
