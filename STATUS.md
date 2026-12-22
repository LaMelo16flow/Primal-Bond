# Status

Read this first. Last updated: 2026-12-21.

## Now

- Version 0.26 (2026-12-22) on `main`; every push to main builds a public GitHub release (Windows + web zips)
- Regions: the Drowned Coast (Brinehollow), the Thornwood (Sylvara boss), the Ashveil Wastes (Kharnox boss, `js/ashveil.js`)
- Windows PC app: `desktop/` (Electron). Build the Windows zip with `cd desktop && npx electron-builder --win zip -c.win.signAndEditExecutable=false` after copying the game into `desktop/game/`. A GitHub Actions build could not be added: the push token is not allowed to write workflow files. Three.js is bundled in `vendor/`, so the game runs offline
- 10 Kin now use Tripo AI sculpts from `models/tripo/` (loaded first in `models.js`, Blender models are the fallback)

## Done

- 0.10: all people are Tripo models, rigged and animated (`models/tripo/people/`): 6 player looks (boy1-3, girl1-3: idle, walk, run, wave, cheer) and 15 NPCs (idle, wave). Creator: gender + Look 1-3. Performance: Minimum graphics level (no outlines/shadows/grass/bloom, half resolution), auto starts on Low, far people hidden, collision grid, PC app forces the graphics chip

- 0.9.2: graphics are Auto by default: every 2 s the game measures frame rate, lowers resolution then the level when slow (<30 fps), raises them again when smooth (>55 fps), never retries a too-slow level for a minute. Menu: Auto → Low → Medium → High → Auto

- 0.9.1 performance: scenery merged into one mesh per material per 48 m area (6130 → 2685 meshes), camera view distance follows quality so other regions are culled, far wild Kin sleep and far zones stop spawning, 6 lava lights → 1, cheaper painted shading (off on Low), less grass, pixel ratio capped, phones start on Low, auto quality drops a level if it runs under 28 fps (unless the player chose quality by hand). Measured in the test browser: ~45–50% more frames

- 0.9: all 17 Kin are Tripo sculpts; 15 are rigged and animated by Tripo (`models/tripo/rigged/`, clips idle/walk/run/slash/hurt for two-legged Kin, walk for the rest). Umbrisk and Ashwisp (birds/moths: Tripo has no flying motion) keep the code-driven wing motion

- 0.8: heavier combat (knockback, hit-stop, interrupts, perfect dodge, spam penalty, clear attack warnings), code-driven limb motion for Tripo Kin, camera fix, painterly world/people shading, herds, birds and fish, elite Kin, 6 treasures, 6 lore stones, 4 trainer duels; Chapter 2 and side quests tested end to end; fixed a bug that threw players out of the Ashveil Wastes and a Solvyrm crash

- 0.7: Tripo creatures, Chapter 2 Ashveil Wastes, 8 new Kin, Kin Dex, side quests, Old Teo
- 0.6: Lineage combat effects, day and night, rain, painted models, facial expressions
- 0.5: people remodeled with real animation, cutscenes, quality setting
- 0.4: painted look, new village, forest and sea
- 0.3: Thornwood, combos, sound and music

## Next

- All 11 fun ideas are built. Melo still has to approve the 4 new creature designs and the Chapter 3 outline
- Not yet run on the owner's Windows PC (it has no separate graphics card: Auto should settle on Minimum or Low)
- Four-legged and six-legged Kin only have a walk clip from Tripo (no attack/idle presets for them yet)
- Owner wants many more creatures later: agree the designs with him first
- Not yet run on a real Windows PC or a real phone

## History

| Date | Change |
|---|---|
| 2026-12-20 | Free agent moved to LaMelo16flow/workspace-, which holds the key: start jobs there or from My workplace |
| 2026-12-19 | Free agent: an issue titled "Agent: ..." by the owner starts it |
| 2026-12-20 | v0.10: Tripo people, Minimum graphics, more speed-ups |
| 2026-12-20 | v0.9.2: automatic graphics up and down |
| 2026-12-20 | v0.9.1: performance pass |
| 2026-12-20 | v0.9: every Kin a Tripo sculpt, 15 rigged and animated |
| 2026-12-19 | v0.8: combat feel, creature motion, camera, world activities, Chapter 2 tested |
| 2026-12-19 | Windows PC app (Electron, zip build), Three.js bundled offline |
| 2026-12-19 | v0.7: Tripo creatures, Ashveil Wastes, Kin Dex, side quests |
| 2026-12-19 | Added `CLAUDE.md` and this file |

- 2026-12-20: v0.11 WIP — settings menu (graphics/sound/controls/language, key rebinding), United Warriors Studio intro with whoosh+hit, FPS counter, first 11 Tripo scenery models (cottages, lighthouse, well, lamp, fence, dock, oak, pine). Next: rocks, bushes, palms, ruins, Ashveil props, then rebuild Windows zip.
- 2026-12-20: v0.11 — edge smoothing off on PCs without a graphics card (biggest win: coast 8→24 fps, Ashveil 28→55 in the no-GPU test), shorter draw distance for people at Low/Minimum, 22 Tripo scenery models in. Next: Ashveil props (obsidian, dead trees, lava rocks, camp), new creature designs (ask Melo), Chapter 3 outline.
- 2026-12-20: v0.11.1 — all 41 scenery pieces now Tripo-made (Ashveil obsidian, dead trees, lava rocks, tent, brazier, anvil, camp walls added); PCs without a GPU start at Minimum. No console errors in Ch.1–2 tests. Next: Melo's FPS reading from his PC, creature designs (ask first), Chapter 3 outline.
- 2026-12-20: v0.11.2 terrain — height() now reads the drawn ground triangles (feet, Kin and props match the mesh exactly), every prop is seated on its footprint (no floating or sinking on slopes), steep ground shows rock, coast has small rolls. No-GPU test: coast 30 fps, Ashveil 60.
- 2026-12-20: v0.12 — no ink outlines anywhere; path finding (js/path.js, A* on 1.2 m cells): tap/click the ground to walk there, partner and wild Kin walk around obstacles, glowing quest trail to the next goal; camera follows smoother, swings behind you when walking and frames fights; walk/run step speed matches movement (people and Kin), smoothed Kin clip switching, faster attack clips; villagers wave and cheer. All Ch.1–2 tests pass, no-GPU 28/60 fps. Next: Melo's feedback on his PC, creature designs (ask first), Chapter 3 outline.
- 2026-12-20: v0.12.1 — movement/camera fix: people (Tripo) were facing 90° off their walking direction, now turned and centred; camera no longer turns by itself (keys always mean the same screen directions) and follows tighter; solid props (well, houses, ruins) get colliders matching the Tripo model size. Tests pass, no-GPU 32/60 fps.
- 2026-12-20: v0.12.2 — animation/direction fix: Tripo walk/run clips had root motion (body ran ahead of its real spot and snapped back, looked sideways); clips now play in place for people and Kin. Camera follows the player exactly when exploring. Checked frames walking S/W/A/D: faces the right way.
- 2026-12-20: v0.12.3 — animation fix: root-motion removal now works in each bone's own axes (Tripo armatures are turned), so the body stays exactly on the character (hip was drawn up to 1.4 m off); walk 4.8 m/s with walk clip, run 8.5 m/s (Shift) with run clip, step speed matched; villagers only wave when you come close. Frames checked in 4 directions.
- 2026-12-20: v0.12.4 — partner Kin always faces the foe in fights (checked: within 3°); Kin walk and attack lunges checked up close; ground has a hand-painted texture (grass blades, moss, ash cracks, pebbles) to match the Tripo look, off on Minimum; earthier path stones.
- 2026-12-20: v0.12.5 — soft round shadows under people and Kin when real shadows are off; Auto graphics now keeps 32+ fps (no-GPU test in Auto: coast 37 fps, Ashveil 40 fps on Low).
- 2026-12-20: v0.12.6 — camera swings behind the hero as they turn (waits 0.8 s after a manual camera move, not in fights, never spins when walking toward the camera). Melo chose this style.
- 2026-12-20: v0.13 — houses set down on the ground (Tripo cottages stood on posts and looked like they hovered); fights: each move kind looks and moves differently (melee swipe arc + lunge, dash stretch + streak + dust, projectile recoil + glowing orb, area leap-and-slam with delayed blast + shake, heal spin + rising light, guard brace + shield bubble), wild Kin swipe/heal effects; town: 5 townsfolk walk a loop round the village, villagers stroll near their spot and stop to look at you, chatter lines (EN/FR), folk talkable. Auto fps: coast 37, Ashveil 56.
- 2026-12-20: v0.13.1 — real music (ElevenLabs): town theme on the coast with sea waves, exploration theme in Thornwood/Ashveil, battle theme crossfades in fights (audio/*.mp3, synth music kept as fallback). Web zip for itch.io made.
- 2026-12-20: builds/PrimalBond-0.13.1-web.zip committed (browser build for itch.io). docs/build.yml = GitHub Actions build (Windows + web zips, Release on v* tags); Melo must copy it into .github/workflows/ because this session can't push workflows, tags or releases. Windows zip (137 MB) is over GitHub's 100 MB file limit, so it's not in the repo.
- 2026-12-20: GitHub Actions now publishes a release on every push to main (tag = desktop/package.json version): v0.13.1 is live at https://github.com/LaMelo16flow/Primal-Bond/releases/tag/v0.13.1
- 2026-12-20: v0.14 — playable without reading: js/voice.js reads every dialogue line, choice, goal and message aloud (built-in English voices, a different voice per character, Settings → Sound → Read text aloud); pictures on moves (kind + Lineage), actions and menu buttons, 📍 on the goal; bouncing arrow over the next goal; first fight makes the attack buttons glow with a pointing hand; sound cues (new goal, quest done, danger, something to do here). Next: Melo may want ElevenLabs voices for the main story lines.
- 2026-12-20: v0.14.1 — no emoji anywhere (Melo's rule): js/icons.js line icons (moves, Lineages, actions, menu buttons, goal pin, pointing hand) replace them.
- 2026-12-20: v0.15 — regions joined by walkable roads (no fade, no teleport): coast north gate → 236 m valley road → Thornwood; Thornwood north → 221 m road → Ashveil (opens after Sylvara). Road ends blend into each region's ground; region music and name change as you walk in. New cutscenes: camera flies ahead the first time you step on each road (EN/FR lines). Auto fps: coast 30, Ashveil 54.
- 2026-12-20: v0.16 open world — go anywhere from the start (north gate always open, no story locks; only road valleys keep you on paths); two new lands joined to the Thornwood by roads: Stonecrown Highlands (west, mesa, temple ruins, camp, Kin Lv 14-19) and Mirrormere (east, lake with two islands, jetty, camp, Kin Lv 10-14); 4 rest camps (heal), 6 more chests, 4 more lore stones (EN/FR), Kin on the roads. World about 2x. Auto fps: coast ~28-30, Ashveil 54.
- 2026-12-20: v0.16.1 — coast back above 30 fps on Minimum (37 in the no-GPU test; 3 townsfolk hidden on Minimum); new lands richer: greener highlands, colour patches, flower meadows, bare rock, more undergrowth, pine groves, lakeside fences/lamps/boats.
- 2026-12-20: v0.17 — bold toon look (Melo's choice): three hard light bands with cool shadows, extra colour saturation and contrast in tone mapping (CustomToneMapping), no outlines.
- 2026-12-20: v0.18 — fixes and depth: waving/cheering now move only the upper body (people no longer 'sit on air'); knocked-out Kin are thrown back and crash down (slow-mo, shake, dust); wild Kin can hurt the hero (health bar, dodge with Space, knocked out = wake at nearest camp); items: Berries (H, heal partner), Potions (G, heal all), Primal Ore (at a camp fire: partner +5% power each); berry bushes and ore veins that grow back, village well heals, Odo sells items for shards; no loose shards: they come from chests, and 5 vault chests are guarded by elite Kin; floor plates removed and every solid prop blocks you; 5 more travellers on the roads, camps and far lands; new girl3 made in Tripo (teal dress). Auto fps: coast 34, Ashveil 59.
- 2026-12-20: v0.18.1 — play-through check: random-input test across all 11 areas (coast, roads, Thornwood, highlands, lake, Ashveil, vaults) with no errors; wild Kin now aim about 30% of melee/shots/charges at the hero (before, they almost always hit the Kin, so the hero was rarely hurt); charges through the hero hurt. Next: Melo to approve new creature designs and the Chapter 3 outline.
- 2026-12-20: v0.18.2 — sky fixed: on Minimum/Low the sky dome was beyond the view distance and vanished (peach background); it now scales inside the view; clear blue day sky and haze; new games start at 10 h.
- 2026-12-20: v0.18.3 — fix: a fight left far behind (after fainting, fast travel or running) kept the camera pulled toward that far Kin (camera stared at the ground or sky); fights now end when you are 28 m+ away.
- 2026-12-20: v0.18.4 — no more white sea puddles inside the island (low dips filled; they were also holes you couldn't walk on); camera keeps out of tree crowns and giant roots; footsteps (grass, sand, ash, water) and birdsong in green lands. Random-input test and Ch.2 tests: no errors.
- 2026-12-20: v0.18.5 — round minimap (top right, turns with the camera): land, sea, sand, ash, roads, camps (orange), unopened chests (light), the next goal (gold), the Kin you're fighting (red), and an arrow for you. js/minimap.js.
- 2026-12-20: v0.18.6 — Mirrormere and the highlands get the coast's living sea (shallow/deep colour, moving foam at the shore) instead of a flat blue sheet; hero damage checked in a test (hits take ~10-12 health).
- 2026-12-20: v0.19 — more fun: Radiant Kin (rare golden glow, shown on the minimap, +3 shards when bonded); Shard Showers (random event: shards fall nearby for a minute, blue dot on the map); achievements in tiers (bonds, wins, chests, Radiant, gathering, lore) paying shards; sky always drawn behind everything (a peach patch could cover part of the sky).
- 2026-12-21: v0.20 — ideas 1-4 built: every cutscene skippable (Skip button, Esc or Enter; lines with a choice still ask); hero dodge-roll on Space (rolls the way you move, safe while rolling); three different moves in a row = a Lineage finisher (big blast, slow-mo, camera pulls back, EN/FR name); partner personality: growls at strong Kin, shivers in rain, plays/chases when you stand still, looks around, jumps for joy after a win. Trailer made (43 s, PrimalBond-Trailer.mp4, sent to Melo). Next ideas list (5-11) waiting for Melo's pick.
- 2026-12-21: v0.21 — ideas 5-8 built: weekly arena at the village (Tobin; Bronze/Silver/Gold cups, 3 battles in a row, open by Kin level, prizes, resets each week); ride your partner at level 12+ (V or the new button, 75% faster; tide Kin swim, forge Kin cross lava); fishing at the coast pier and Mirrormere jetty (E when it bites; fish heals Kin, rare glowing fish); camp fire cooking (Kin Treat = berry + fish, +20% hits for 3 min; 3 berries = potion); two Kin races (rings + timer); rival Kael in coast, Thornwood, highlands and Ashveil with a team of 1 to 3 that grows. Next: Melo's pick from ideas 9-11.
- 2026-12-21: v0.22 — Tether Burst (press B or the button when the shrinking gold ring turns white: next hit x1.7); two caves (Stonecrown Hollow in the highlands: push the stone onto the plate; Ember Vault in Ashveil: light 3 braziers with a Forge Kin), each with a cave guardian mini-boss and a vault chest; night-only Kin (Umbrisk and Ashwisp only after dark; at night zones may bring Umbrisk, Solvyrm or Kharnling); lore stones glow at night and reveal an extra line (+1 shard); Kin Dex Lineage sets with rewards. Next: Melo's feedback.
- 2026-12-21: v0.23 — hero animations: all 6 hero looks got 5 new Tripo clips (sit, hit_to_body, fall, cast_a_spell, pitch_baseball). The hero now sits on the Kin when riding, flinches when hit, falls when fainting, casts on Tether Burst / Tether Strike / finishers / lighting cave fires, throws the line when fishing and cheers on a catch or vault chest. Tripo task ids in /home/claude/tripo/tasks.txt (hanim3). Next: 1080p trailer at best quality.
- 2026-12-21: v0.24 — new Ultra graphics level for PCs with a real graphics card (sharper image up to 2x pixels, SMAA edge smoothing, 4096 shadows over a wider area, full grass, longer view and fog distance, stronger glow); Auto climbs to it only when the game stays above 55 FPS, so PCs without a GPU keep Minimum/Low (no-GPU test still 42-56 FPS). Settings menu has Ultra. Next: 1080p trailer recorded at Ultra.
- 2026-12-21: v0.24.1 — cave guardians are bigger (scale 2.3). 1080p trailer recorded at Ultra (57 s, PrimalBond-Trailer-1080p.mp4, sent to Melo): ride, fishing, night, cave and fight scenes.
- 2026-12-21: v0.25 — caves rebuilt (rocky bumpy floor you walk on, lumpy layered walls, stalactites, stalagmites, glowing crystals, water or lava pools, dark coloured fog, cold iron braziers, all solid); collision fixes (long props like fences, walls, boats and houses block along their whole length; docks are walkable so the coast pier and lake jetty fishing spots can be reached); more natural motion (hero speeds up and slows down, softer turns, leans into turns, eased walk/run blends for people and Kin); riding: Kin grows 1.4x and the hero sits astride; benches in the village and log seats at camps: E to sit, villagers sit on some. Next: trailer with all features.
- 2026-12-22: v0.26 — riding adapted to each creature (tall two-legged Kin carry you on their shoulders, four-legged on the back, Solvyrm behind its head, Umbrisk and Ashwisp fly with you); the seat is measured on the creature's real body and the legs open as wide as the body there, so nothing goes through it; creatures grow to fit a rider; the hero leans into the ride. Bodies no longer pass through each other (hero, partner and wild Kin push apart). Sitting holds the best seated frame of the clip and keeps breathing, looking around and moving the arms and legs. Hero textures back to 1024 px (lighter on PCs without a GPU). Next: full-feature trailer (stopped, ask Melo).
