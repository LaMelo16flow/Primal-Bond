# Iteration log

## Iteration 0 — Stage 0 audit (2026-12-23)

- Inspected: repository at v0.29.0 (commit 4a27844), all code entry points, Story Bible rev 18.
- Created: `development/` documents, feature matrix, roadmap, test notes, `tests/i18n_check.mjs`.
- Baseline: random-input test `ERRORS 0`; coast frame rate at Minimum 37.7 FPS (software 3D, no GPU); English 471 / French 471 texts, none missing.
- Result: Stage 0 passed (audit done, baseline measured, documents created).

## Iteration 1 — Stage 1: save slots (2026-12-23, v0.30.0)

- Problem: one save only, no check of saved data, no backup; a damaged save could break loading.
- Built: `js/save.js` with 3 slots, a backup per slot, repair of bad values, fallback to the backup, migration of the old 0.29 save into slot 1 (old save kept). Title screen: New Game asks for a slot, Load Game lists slots with Load and Delete (tap twice to erase or delete). A toast says when saving fails, when the backup was used, or when a save was repaired.
- Tests: `node tests/save_test.mjs` 19/19 passed. Browser `slots.py`: migration, new game in slot 2, reload, damaged slot 2 loads its backup with the message, delete slot 1; phone and desktop screenshots checked. Regression `monkey.py` ERRORS 0. Texts 486/486.
- Screenshots: `screenshots/0.30_slots_phone.png`, `screenshots/0.30_slots_desktop.png`.
- Known limits: saves live in the browser storage only (no cloud); the Windows app keeps its own storage.

## Iteration 2 — Stage 1: text size and high contrast (2026-12-23, v0.31.0)

- Problem: no way to make text bigger or easier to read; large text would also break the HUD.
- Built: Settings has a new Display tab with Text size (Normal, Large, Extra large) and High contrast. All CSS font sizes follow one scale value. High contrast gives black and white panels with yellow edges. On phones the joystick, action and item buttons keep their size; the party card widens with the text; the landscape item column moves aside.
- Fixed on the way: the party card name and level wrapped onto two lines at large sizes; the landscape item column covered the party card.
- Tests: `display.py` at 1, 1.2 and 1.4 with and without contrast, desktop 1280×720 and touch phone 390×760 and 844×390: no text overflow found, screenshots checked. Regression `monkey.py` ERRORS 0, save tests 19/19, texts 492/492.
- Screenshots: `screenshots/0.31_*`.
- Known limits: the objective banner on a portrait phone sits between the party card and the map and wraps to two lines at Extra large; readable, not overlapping.

## Iteration 3 — Stage 1: load failures (2026-12-23, v0.32.0)

- Problem: a missing game script left the loading text forever (the error never reached the page handler); the start-up message had no Reload button; if the 3D context was lost during play the screen froze with no message and no save; failed model files were not reported.
- Built: start-up failure screen with a Reload button (English or French, from the saved language); the main script tag reports a failed file; a note with Reload appears if loading takes over 90 s; losing the 3D context saves the game and shows a Reload screen; every model file that fails is logged (`LOAD_FAILS` in `js/models.js`) and the game uses the simpler fallback shape.
- Tests: `failsafe.py`: blocked rigged Kharnling model, the game started and played with the fallback, file logged; forced context loss during play, the screen appeared and slot 1 was saved; blocked `js/fx.js`, the failure screen appeared and Reload worked. Regression `monkey.py` ERRORS 0, `slots.py` no page errors.
- Not tested: the 90 s slow-loading note (timer only).

## Iteration 4 — Stage 1: controller support (2026-12-23, v0.33.0)

- Problem: no controller support.
- Built: `js/gamepad.js` reads a standard controller. In play the left stick moves (pushed fully or L3 runs), the right stick turns the camera, and buttons act as their keyboard keys (so rebinding keys moves them too): A talk, B dodge, X Y LB RB moves 1-4, LT call back, RT Tether Strike, R3 Echo, Start menu, Select ride, D-pad berry, potion, Burst, fishing. On any screen with buttons (title, slots, menus, settings, dialogue choices) the D-pad or stick moves a yellow focus ring to the nearest button, A presses, sliders change with left and right, B uses the screen's Back or Close button, Start closes the menu. The button list is in Settings > Controls in both languages.
- Tests: `pad.py` with a simulated controller: title focus starts on New Game, A opens the slot list, A starts the creator; the stick moved the hero 5.5 m in 1.2 s; the right stick turned the camera 1.4 rad in 0.7 s; X Y LB RB B RT sent Digit1-4, Space, KeyF; Start opened the menu with focus on its first tab; B closed it. Regression `monkey.py` ERRORS 0; texts 493/493.
- Not tested: a real controller (owner's device), vibration (not built).

## Stage 1 pass check (2026-12-24, on v0.34.0)

Pass conditions and evidence: stable start and loading (`failsafe.py`: missing model, lost 3D, missing script all handled), stable loop and scene changes (`monkey.py` ERRORS 0 across 11 places), input abstraction (keyboard, touch, controller: `pad.py`, `ui1.py`), saves (`save_test.mjs` 19/19, `slots.py`). **Stage 1 passed.**
Carried forward (not a pass condition): splitting `main.js` into modules; it is done as code is touched in later stages.

## Iteration 5 — Stage 2: jump (2026-12-24, v0.34.0)

- Problem: the hero could not jump (Stage 2.2 requires it).
- Built: jump on C (rebindable), the Jump touch button, and L3 on a controller. The jump goes about 1 m high: fast rise, short float, quicker fall. The shadow stays on the ground. The legs tuck in the air, posed from the rig with the same leg-direction check the seated pose uses (no new animation file, no credits). The hero dips slightly on landing, with a step sound and a small dust ring. No jumping while riding, sitting or in a dialogue. Controller run is now the fully pushed stick only.
- Tests: `jump.py`: peak 1.05 m, lands back at 0, tuck 1.0 at the top, a running jump lands, no jump while riding. Regression `monkey.py` ERRORS 0, `failsafe.py`, `slots.py`, `pad.py` passed, texts 495/495.
- Screenshot: `screenshots/0.34_jump.png`.
- Limits: no real jump animation clip (Tripo has jump motions, but making them costs credits, so the owner must approve first). Jumping does not cross fences or water: the same walk checks apply.

## Iteration 6 — Stage 2: wading and swimming (2026-12-24, v0.35.0)

- Problem: the sea was a wall; the hero stopped at the waterline.
- Built: the hero can wade into shallow water (slower, splash rings on the surface) and swim near the shore down to 2.2 m depth (slower still). Deeper sea stays closed. Swimming leans the body forward so the walk clip becomes a kick, with the head and shoulders above the surface; standing still treads water. No jumping or rolling in deep water. The partner Kin follows through the shallows.
- Fixed on the way: a 0.15 m strip at the waterline was neither land nor water and blocked the hero.
- Tests: `swim.py` at the Brinehollow beach on a path clear of the pier: depth went 0 to 1.54 m with swimming on; a path toward the deep sea stopped at exactly 2.2 m; no jump while swimming; walking back lowers the depth and ends the swim lean. Regression `monkey.py` ERRORS 0, `jump.py`, `bot4.py` cave run passed.
- Limits: no swim animation clip (Tripo credits need the owner's approval); the camera can sit inside the pier when swimming under it.

## Iteration 7 — owner request: visuals, animation, story (2026-12-24, v0.36.0)

- Built: see `DEVLOG.md` v0.36.
- Tests: `looks.py` pictures checked at High for every region, three conversations and the Choir scene; French act card and conversation on a 390×760 touch page; `monkey.py` ERRORS 0; arena, cave, swim, jump, controller and slot tests pass; texts 504/504. Coast at Minimum: 34 FPS (same session, version 0.35: 35 and 39).
- Connecting narration in the Choir scene (five short lines) is new; the spoken line is from the Bible. The owner should review it.
- Still not in line with the Bible: Corin's partner is Stormrend, not Grimfang (needs a new Kin model); Bastion can be freed in Act 2 (the Bible has it in the true ending).
- Screenshots: `screenshots/0.36_*`.

## Iteration 8 — owner request: free world, autonomous Kin, index, sizes, action animation (2026-12-25, v0.38.0)

- Built: see `DEVLOG.md` v0.38.
- Tests: `story.py` finished all 18 steps with no move key pressed; `auto.py` 14 species and both bosses calmed with 0 move keys (before the boss health increase); boss fights in the story run: Sylvara 30 s, Bastion 44 s, Kharnox 34 s. In one earlier run the bot lost to Kharnox, so the fight can be lost. `roam.py`: every camp and Kin area reachable, no height seams. `monkey.py` ERRORS 0; arena, cave, swim, jump, controller, slot and save tests pass; texts 539/539.
- Foot slide (m/s): stroll 3.6 to 0.2, jog about 1.0, sprint about 2.6 (a sprint this fast has no matching clip).
- Animations were compared with standard key poses by eye, frame by frame. They were not compared with a video file.
- Kin clips were not calibrated this way yet.

## Iteration: 0.39.0 (2026-12-25), graphics card level and PC only

- Tests: story.py all 18 steps passed; it showed one page error (the act card had been removed with the touch block), fixed after that run and checked by itself; monkey.py 0 errors; speed at Minimum in software 3D 35.5 and 33.6 FPS; display.py at 1280x720 and 1920x1080 no text overflow; controller and save tests passed; texts 536/536
- Limits: no graphics card on the test machine, so Ultra was checked by pictures only, not by frame rate

## Iteration: 0.40.0 (2026-12-25), caves

- Tests: `cave.py` at Minimum in software 3D: 53 solid spots, none let the hero in; both puzzles, bosses, chests and exits passed; 30.8 and 32.0 FPS (19 before the lighter copy). `monkey.py` 0 errors. Pictures at Ultra, 1920x1080
- Limits: not run on a real graphics card; story.py was not repeated (the caves are not part of it)

## Iteration: 0.41.0 (2026-12-25), hero attacks and items

- Fixed while testing: the hurt timer never ran down, so the hero could not attack after the first hit; the sweeping arcs were turned 90 degrees
- Tests: `items.py` 12 checks passed; monkey, controller, save, text size passed; texts 587/587. Speed the same as 0.40 side by side (three runs each, 26 FPS average on a slow machine that day; 0.39 measured 34)
- `story.py`: all steps passed except one missed Corin win; six repeats of that fight recorded it every time. Likely the test clicking early, not proven

## Iteration: 0.42.0 (2026-12-26), recorded sounds

- Tests: `sound.py` in Chromium: 53 of 53 files load, right music and nature in each place, no clipping with seven loud sounds at once (peak 0.76), silent when muted. monkey.py 0 errors. Speed at Minimum 35 and 45 FPS
- Limits: checked by measurement and spectrogram, not by ear; the owner still has to listen. story.py was not repeated

## Iteration: 0.43.0 (2026-12-26), free movement and living Kin

- Tests: story.py to the end of Chapter 2 with no page errors (before the last change, which only moved the goal arrow; that was checked in 8 places on the road), monkey 0 errors, items passed, caves 37 and 38 FPS and coast 48 FPS at Minimum, `roam43.py` (camp work through the menu, partner gathering, lava lift, save and reload), `kinstrips.py` pictures of the Kin
- `walls.py`: 7 empty solids before; the 3 it still flags are mushrooms that are really there (photographed), plus one buried stone since removed
- Found while testing: a missing import hid the message after a win; a won fight paid nothing unless you bonded or knocked the Kin out; the arrow pointed back to a gate you had passed
- Limits: not tested on a real graphics card or Windows PC. The message at the edge of the sea was not seen in the test. Boss balance with the extra strength was only checked by the story bot

## Iteration: 0.44.0 (2026-12-26), taming, giants and sizes

- Tests: `tame.py` wins a Kin in every way with real key presses, all seven giants appear, sneaking works from behind and not from the front; thrown off a giant, second try, won; sizes and giants kept after save and reload; story.py to the end, monkey 0 errors, items 12 of 12, coast 47 FPS at Minimum
- Found while testing: the chase could not be won, riders sat on the heads, giants stood among trees
- Limits: played by a bot, so how hard and how fun it feels needs a person. Giant health was raised by half after the last fight test. Not tested on a real graphics card or Windows PC
