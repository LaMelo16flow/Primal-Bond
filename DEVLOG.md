# Primal Bond — Dev log

## v0.6 — 2026-12-14: effects, day and night, weather, finer models

**Combat effects** (`js/fx.js`)
- Each Lineage has its own particles: Forge embers, fire and smoke · Dawn rays and golden rings · Grief violet wisps · Storm lightning bolts · Tide splashes and droplets · Bloom leaves and petals
- Effects when a move starts, sparkling trails behind projectiles, impact bursts with a white flash, shockwave rings for area moves and boss slams
- Strong hits freeze the action for a split second; the screen flashes red when your Kin is hurt and gold on a Tether Strike

**Day, night and weather**
- A full day lasts 20 minutes: midday, golden sunset, then night with stars, a moon and pale blue moonlight
- Windows, lanterns and runes glow brighter at night; fireflies float around you
- Rain comes and goes: streaks of rain, a grey sky and shorter view distance

**Finer models**
- Every Kin, person and outfit now has painted shading baked in: soft gradients, darker undersides and brushed-paint mottling
- People: knee, hip and elbow joints are rounded (no more seams), layered hair with side locks and a cowlick
- Facial expressions: happy (cheering after a bond), surprised (when your Kin is hit), sad and angry for story characters while they talk

## v0.5 — 2026-12-14: people, animation, cutscenes, quality

**People remodeled in Blender** (`blender/build_human.py`)
- Jointed anime-style bodies for boys and girls: big expressive eyes with irises and shine, brows, lashes, nose, mouth, blush
- Real clothes: tunic with collar and buttons, belt and buckle, cuffs, boots; girls have a flared tunic skirt
- 4 hair styles with bangs and side locks; accessories: travel pack with lantern and bedroll, Corin's cape, scarves, Maren's shawl and glasses, Covenant armor and helmet
- The character creator recolours everything live (skin, hair, outfit, trims)

**Animations**
- Walk and run with knee bends, swinging arms, body bounce, lean and twist; idle breathing, looking around and blinking
- Gestures: your tamer points when commanding a move, cheers after a bond; people gesture while talking
- Kin lunge into attacks, recoil when hit and topple over when exhausted

**Cutscenes** (letterbox and camera moves)
- New game: a flight over the sea to the lighthouse
- Maren's intro, the village bell and the first look at the Hollow on the beach
- Arrival in the Thornwood: a crane shot down through the canopy
- Sylvara rising, seen from a low angle; Awakening with the camera circling your Kin; the chapter's end looking north

**Quality setting** (menu): Low / Medium / High
- Changes resolution, shadows, glow and grass density; phones start on Medium, computers on High

## v0.4 — 2026-12-14: painterly fantasy makeover

**Look and light**
- Painterly rendering: softer shading ramp, ACES colour, bloom so lanterns, runes, crystals and the sun glow softly
- Painted sky with a sun glow and drifting clouds; different sky and fog for the coast (golden) and the Thornwood (misty teal)
- Softer, larger shadows; the camera no longer clips into houses, trees or ruins

**Environment (31 new pieces modeled in Blender, `blender/build_env.py`)**
- Oaks in three colours, pines, palms, giant forest trees with roots, flowering bushes, mossy rocks
- Timber-frame cottages with glowing windows and flower boxes, a detailed lighthouse, a covered well, lamp posts, fences
- A wooden dock with sailing boats bobbing on the water, ruined columns and arches with glowing runes, standing stones, glowing mushroom clusters
- Painterly colour baked into every piece (darker at the base, lighter at the top)

**Layout**
- Village rebuilt around a paved plaza with the well, lamps and six cottages; stone-tile roads to the lighthouse, beach, meadow, cove and north gate
- Beach with a pier, boats and palms; the meadow is a sea of tall grass and flowers around the ruins
- Thornwood: a winding stream with a log bridge, shafts of light through the canopy, the shrine with a still pool

**Grass, flowers and water**
- Over 100,000 grass blades swaying in the wind, plus thousands of flowers
- New sea: shallow turquoise to deep blue, sparkles, and foam that moves along the shore

**Kin and people**
- All Kin rebuilt with smooth, rounded bodies (subdivided in Blender)
- Thinner, warmer outlines

**Menus and HUD**
- Parchment panels with gold trim, serif titles, gem-style buttons, ornate bars and a banner-style objective

## v0.3 — 2026-12-14: the Thornwood

**New region and story**
- After 2 bonds on the coast, the north gate opens onto the Thornwood: giant ancient trees, glowing mushrooms, standing stones and darker teal fog
- Covenant camp: a soldier guards a Chained Fawnroot in a cage. Free it (fight it, break the Chain and it joins you) or walk away
- Corin Vale, the rival: battle his Awakened Stormrend, then learn about the hidden collar; 3 answers shape him later
- Tavi and his half-Hollow Wisp lead you to the shrine and give the first real clue about Elara
- Boss: Sylvara, the Verdant Stag. Two phases (roots burst under your Kin, then Forest Wrath). Calm it, then answer its Primal question
- Ending of the chapter: Elara's sun pendant, and her trail north toward the Ashveil Wastes
- All choices are saved for the endings (chain, corin, tavi, sylvara)

**Combat and Kin**
- New Kin: Mossgrim (moss-stone bear cub, Bloom) and Gloamkit (mourning fox-cat, Grief), each with Calm and Fury Awakened names
- Combos: 3 different moves within 3.5 s give ×1.3 damage for 2.5 s and fill the Tether
- Smarter enemies: they sidestep your projectiles and get faster and angrier below 45% HP
- A Kin never gets knocked out while still fighting; it always calms first

**Visuals**
- Blender models for Mossgrim, Gloamkit and Sylvara (a stag with a forest for antlers)
- Hit flashes, projectile trails, dash dust, a cool rim light
- People: belts, collars, the player's travel pack with a lantern, Corin's cape, Tavi's and Maren's scarves, soldiers' shoulder plates, Tavi's Wisp beside him

**Sound and music** (synthesized live, no audio files)
- Sounds for hits, strong hits, dodges, each Lineage's moves, bonding, combos, shards, Awakening and the boss's roar
- Music for the coast and the forest; drums and bass join during battles, faster for the boss
- Sound on/off in the menu

## v0.2 — 2026-12-14: its own identity

Reworked so the game no longer feels like Pokémon.

**New Kin: Primal fragments, modeled in Blender**
- Starters: Kharnling (forge hound, Kharnox), Solvyrm (dawn serpent, Solvane), Umbrisk (grief moth, Umbriel)
- Wild: Vaelynx (storm lynx, meadow), Thalossk (coral-ruin crab, beach; also the Hollow Kin in the story), Fawnroot (bark-and-jade fawn, cove)
- Built with Blender 5.3 scripts (`blender/build_kin.py`): chiseled stone, beveled armor, glowing rune seams, mask faces; separate head, legs, tail, wings and segments so the game animates them
- Hollow Kin turn dark with violet glow; the code-built versions stay as a fallback

**New systems**
- Primal Lineage replaces types: Storm > Forge > Tide > Dawn > Grief > Bloom > Storm
- Awakening replaces evolution: 2 Awakenings per Kin (level + trust + Primal Shards); choose Calm or Fury at the first one; each path has its own names, look (crystal halo and wings, or spikes and horns), stats and moves; choices are recorded for the endings
- Partner + Echoes replace the party of 3: one Partner fights, any other bonded Kin can be the Echo, called with R for a big assist every 18 s; if the Partner faints, an Echo steps in
- 8 Primal Shards hidden around the coast, plus shards from purifying and sometimes from bonding

**World**
- Epic fantasy look: golden sky, ancient ruins and rune pillars, a stone gate on the north path, a fallen Primal's giant bones in the eastern sea, floating crystal islands

**Removed**
- The cute starter trio and the AI-generated (Shap-E) models

## v0.1.1 — 2026-12-14

**Improved models (free, built in code)**
- Anime eyes with colored irises, pupils and two shine dots on every Kin and person
- Blinking, breathing idle motion, blush cheeks
- Cindrel: inner ears, cheek fluff, chest tuft, nose, bigger two-tone tail flame
- Ripplit: whiskers; Mossback: leaf sprout; people: mouths and blush
- Smoother shapes; Hollow Kin keep glowing eyes and lose the blush

## v0.1 — 2026-12-13

First playable build.

**Added**
- Three.js browser game with anime cel shading (toon materials and ink outlines), low-poly so it runs on weak PCs and phones
- Title screen, character creator (boy / girl, 6 skin tones, 4 hair styles, 7 hair colors, 6 outfits), name entry
- English / French text everywhere, switchable from the title screen and the menu
- Map: Brinehollow village, Maren's lighthouse, the beach, an eastern meadow and a western cove; north path blocked until v0.2
- Story: wake at the lighthouse, the bell rings, choose a starter, calm and purify a Hollow Shellgrub, receive Elara's letter and a tamer's license
- NPCs: Maren, Odo the fisher, Pip, and an Iron Covenant scout with a dialogue choice
- Choices stored for later endings: why Ren wants to find Elara, the answer to the Covenant scout
- Real-time combat: 4 moves per Kin with cooldowns (melee, projectile, area, dash, heal, guard), type chart, red ground warnings before enemy attacks, dodge with perfect-dodge bonus, call back, Tether meter and Tether Strike
- Taming: wild Kin turn calm at 25% HP, Resonance timing minigame, party of 3 plus Sanctuary storage
- Levels, XP, trust, fainting and auto-switch, blackout back to the lighthouse
- Save on the device (localStorage), autosave every 30 seconds
- Phone controls: joystick, move buttons labeled with move names, camera drag

**Next (v0.2 ideas)**
- The Thornwood region, Iron Covenant soldiers Chaining Kin, Sylvara boss fight
- Corin Vale and Tavi introductions
- Kin evolutions driven by trust

## v0.7 — Tripo creatures + Chapter 2 (Dec 2026)
**Done**
- 10 Kin re-sculpted with Tripo AI (Melo's Tripo Studio account): Kharnling, Solvyrm, Umbrisk, Vaelynx, Thalossk, Fawnroot, Mossgrim, Gloamkit, Sylvara (boss), Magmaw. Files in `models/tripo/`. The game loads these first and sizes them to the old Blender model (longest side); Blender models stay as fallback.
- Chapter 2 — the Ashveil Wastes (`js/ashveil.js`): lava rivers, ash fall, obsidian, Covenant fortress, Elara's camp, hot springs, Great Forge. Reached north of Sylvara's shrine after the Thornwood.
- Story: Director Halden Voss + Bastion (free or keep the Chain), Elara's journal, Wren of the Choir + Hollow surge, Kharnox the Ember Titan boss, chapter-end cutscene.
- 8 new Kin in data (Magmaw, Ashwisp, Quartzback, Geyserpup, Solflare, Thornling, Bastion, Kharnox) with moves, Awakened names and spawn zones.
- Kin Dex (menu tab, seen/bonded, portraits, lore) and Quests tab.
- Side quests: Odo's Lost Net, Pip wants a Thalossk, Lune's glowcaps, Bram's Chained Magmaw; lore villager Old Teo. All text EN + FR.
- `showcase.html`: dev page that lines up the Kin models.

**Checked**: Ashveil travel + objective, Kin Dex/menu tabs, all Tripo models render in game shading.
**Not yet checked**: a full Chapter 2 playthrough (Voss fight, surge, Kharnox), side quests end to end.

**Next**
- Tripo credits ran out after 10 models. Still Blender-made: Ashwisp, Quartzback, Geyserpup, Solflare, Thornling, Bastion, Kharnox, all world pieces and people.
- Melo wants many more creatures in the future: designs to be agreed with him first.

## v0.7.0 PC app (Dec 2026)
- Windows desktop app with Electron (`desktop/main.js`): 1600x900 window, F11 fullscreen, no menu bar, game files served inside the app.
- Three.js 0.170 copied into `vendor/three` (only the files used), so the game no longer needs the internet.
- Built `PrimalBond-0.7.0-win.zip` (unzip and run `Primal Bond.exe`). GitHub Actions workflow was blocked: the push token cannot write `.github/workflows`.
- Checked: the app starts on Linux with Electron and shows the title screen with no console errors. Not yet run on a real Windows PC.

## v0.8 — fixing the weak spots (Dec 2026)
- Combat: hit-stop and screen shake on every hit, knockback, big hits interrupt enemy wind-ups, using the same move 3 times in a row does 40% less ("Predictable"), perfect dodge (dodge just before a hit) gives slow motion and +60% on the next hit. Enemy wind-ups are ~35% longer with a filling red circle, a bright edge and a flashing "!" over the enemy.
- Creatures: Tripo Kin get code-driven motion in the vertex shader (legs in a diagonal gait, arms/claws, tails, serpent wave, wing flaps, head bob, breathing), outlines follow it. Body plans in `BODY` in `models.js`.
- Camera: smaller trunks and hills now block it, it eases in fast and back out slowly instead of snapping.
- Style: painterly shading (world-space grain, warm rim light) on the world and people so they sit closer to the textured Kin.
- Activities: passive herds that flee, birds and leaping fish, 8% elite Kin (gold ring, tougher, drop Shards), 6 treasure chests, 6 lore stones, 4 trainer duels (Nia, Rook, Ivy, Sera). EN + FR.
- Tests (`window.__pbAutoBond` skips the bonding mini-game in automated tests only): full Chapter 2 (Voss, journal, surge, Kharnox), Bram, Odo, Pip quests, a duel, a chest and a lore stone all pass.
- Bugs fixed: the north-gate check sent players from the Ashveil Wastes back to the Thornwood; Solvyrm's Tripo model crashed the animation.

## v0.9 — rigged and animated Kin (Dec 2026)
- New Tripo sculpts: Ashwisp, Quartzback, Geyserpup, Solflare, Thornling, Bastion, Kharnox. All 17 Kin are now Tripo models.
- Rigged with Tripo (biped, quadruped, hexapod, serpentine) and animated with Tripo motion presets. Files: `models/tripo/rigged/<id>.glb` with the clips baked in.
  - Kharnling: idle, walk, run, slash, hurt. Mossgrim, Kharnox: idle, walk, slash. Thornling: idle, walk. Others: walk (Tripo has only walk for non-bipeds).
- `models.js`: `RIGGED_KIN` list, `fromRig()` uses SkeletonUtils clone + AnimationMixer, picks idle/walk/run/slash/hurt from speed, attacks and hits; walk slowed to a near-stop stands in for idle where there is no idle clip. Skinned ink outline. Clip names like `preset:quadruped:walk` are mapped to `walk`.
- Umbrisk and Ashwisp have no rig (no flying presets) and keep the shader wing flap.
- `vendor/three/examples/jsm/utils/SkeletonUtils.js` added.

## v0.9.1 — performance (Dec 2026)
- `js/bake.js`: at load, every static scenery piece (`userData.static`, set by the `put` helpers) is merged per material and per 48 m cell. Gate rocks stay separate (they get removed).
- Camera far plane 125/170/210 m by quality (was 400): the Thornwood and Ashveil are no longer drawn from the coast.
- Wild Kin more than 75 m away are hidden and skip AI/animation; zones more than 70 m away despawn their wandering Kin and do not spawn.
- Ashveil: one point light follows the player along the lava instead of six fixed ones (every light costs every pixel of every material).
- Painterly shading: one noise lookup instead of three, switched off on Low.
- Grass 15/45/85 %, smaller shadow area below High, pixel ratio max 0.7/1/1.5.
- Phones start on Low, computers on Medium. Auto quality: under 28 fps for 4 s while playing → one level lower, with a toast. Choosing quality in the menu turns it off.
- Test browser (software rendering, 960×540, Medium): coast 2.6 → 4.3 fps, Ashveil 5.3 → 7.8 fps. Real devices are much faster; the relative gain is what counts.

## v0.9.2 — automatic graphics (Dec 2026)
- New default mode Auto (`autoMode` in `main.js`, saved as `pb_quality_mode`). Checks the frame rate every 2 s on the title screen and while playing.
- Under 30 fps: render resolution steps down (to 70 %), then the level drops (High → Medium → Low). A level that was too slow is blocked for 60 s.
- Over 55 fps: after 6 s the resolution goes back up, after 10 s the next level is tried.
- Menu button shows "Quality: Auto (Low)" etc. and cycles Auto → Low → Medium → High → Auto; any fixed level turns Auto off.
- Tested: from a fresh start it settled on Low at 70 % in the slow test browser, and the menu cycles correctly.

## v0.10 — Tripo people and more speed (Dec 2026)
- People: 21 Tripo models, rigged biped, in `models/tripo/people/<id>.glb`. Player looks boy1-3 / girl1-3 with idle, walk, run, wave, cheer; NPCs (maren, odo, pip, corin, soldier (also the scout), tavi, voss, bram, wren, lune, teo, nia, rook, ivy, sera) with idle and wave. `tripoHuman()` in `models.js` plays idle/walk/run from speed and maps gestures (talk/command → wave, cheer → cheer). Face expressions are no-ops on these models. Pip and Tavi are scaled down as children. The old Blender people stay as fallback.
- Creator: Gender + Look 1/2/3 (skin, hair and outfit colour pickers are hidden when Tripo people are loaded). Old saves get Look 1 of their gender.
- Speed: new Minimum level (outlines off, no shadows, no grass, no bloom pass, half resolution, 75 m view). Low and Minimum render without post-processing. Auto now starts on Low. People more than 70 m away are hidden. Collisions go through an 8 m grid (a small temporary list no longer rebuilds it every frame). The Electron app asks Windows for the fast graphics chip and ignores Chromium's GPU blocklist.
- Measured in the software-rendering test browser on Low: coast ~5.7 fps, Ashveil ~16.7 fps (before this round: 2.6 / 5.3). The old 80-part people were the biggest cost on the coast.

## v0.11 (WIP, 2026-12-20)
- Settings panel, studio intro with sound, FPS box.
- Tripo scenery loader with variant aliases; 11 pieces in.
- SwiftShader test: coast 8.3 fps, Ashveil 33.7 fps. Old Blender rock/bush chunks (up to 76k tris) still dominate; replacing next.
- Found the real slowdown: MSAA in software rendering. Now detected (SwiftShader/WARP/llvmpipe) and turned off, also at Low/Minimum.
- People and Kin drawn to 24 m at Minimum, 40 m at Low. Scenery cells 24 m with distance cull. 22 Tripo scenery pieces.
- No-GPU test: coast 24 fps, Ashveil 55 fps (was 8 / 28).

## v0.11.1 (2026-12-20)
- Last 7 Tripo props (Ashveil + camp); every scenery name now uses a Tripo model or a sibling.
- Software-GPU PCs start in Auto at Minimum.
- No-GPU test: coast 23 fps, Ashveil 58 fps.

## v0.11.2 (2026-12-20) terrain
- world.js: ground grids per region; height() interpolates the same triangles the GPU draws.
- models.js seat(): lowest footprint point on the ground, sinks slightly into slopes. slopeTint(): rock colour on steep faces.
- Coast heights get a small extra roll.

## v0.12 (2026-12-20)
- Outlines removed (models.js INK=false).
- path.js: findPath (A*, string-pulled), steer() for walkers; tap-to-move with a ring marker; quest trail dots (objectiveGoal/trailTarget in main.js).
- Camera: exp. follow (y slower), auto-swing behind after 1.2 s without manual turn, fight framing by angle.
- Animation: timeScale from speed, smoothed rig clip choice, slash x1.35, NPC greetings/gestures.

## v0.12.1 (2026-12-20)
- tripoHuman: model turned -90° and recentred (it faced +X).
- Removed camera auto-swing; follow k=16/6.
- solidRadius() for colliders of non-tree props.

## v0.12.2 (2026-12-20)
- models.js inPlace(): strips x/z travel from every position track of loaded clips.
- Camera xz follow exact outside fights.

## v0.12.3 (2026-12-20)
- inPlace(clip, scene): keeps only the parent-space 'up' part of position keys, from the rest pose.
- Player walk 4.8 / run 8.5; human run clip above 6.5.
- NPC random gestures removed.

## v0.12.4 (2026-12-20)
- updateComp: yaw to engaged foe whenever engaged.
- models.js groundTexture(kind) canvas texture on all three grounds; setGroundDetail() off at min.

## v0.12.5 (2026-12-20)
- place(): blob shadow per walker (hidden when sun casts shadows).
- autoQuality: drop below 32 fps, extra 0.55 render step on Minimum.
- Auto test: coast 36.9 (min 0.35 px), Ashveil 39.6 (low).

## v0.12.6 (2026-12-20)
- updateCamera: follow-behind swing, rate 2.2/s scaled by speed, skipped if >137° off.

## v0.13 (2026-12-20)
- seat(): cottages sink 17% of height. envObj tags userData.envName.
- useMove: comp.flair per kind, comp.slam for area; fx.js slash/streak/rise.
- Town: TOWN_ROUTE walkers (folk1-5, tid looks), stroll for villagers, chat1-8 i18n.

## v0.13.1 (2026-12-20)
- audio.js initRecorded/recMix: HTMLAudio through Web Audio gains, 0.6 s crossfades.
- Electron scheme: stream:true for media.

## v0.14 (2026-12-20) accessibility
- voice.js: speechSynthesis, PROFILE per speaker; UI.setSpeakerId via speaker().
- i18n ICON prefixes; ui.js LIN_ICON/KIND_ICON; showMoveHint(); goalArrow in main.js.
- audio.js FX goal/quest/warn/near.

## v0.14.1 (2026-12-20)
- icons.js SVG line icons; emoji removed from UI. Rule: never use emoji in the game.

## v0.15 (2026-12-20) roads
- world.js ROADS, roadHeight, buildRoads, rectangular height grids; thornwood/ashveil ramps at road ends.
- main.js: region detector replaces travel triggers (travel(..., walk=true)), canWalkZ gate rules, roadIntro cutscenes.

## v0.16 (2026-12-20) open world
- world.js REGIONS2 (highHeight, lakeHeight), XROADS (east-west), buildOpenWorld, CAMPS; grids take an x centre.
- main.js canWalkZ open, region names for new lands, camp rest, SPOTS t7-t12 / l7-l10.

## v0.16.1 (2026-12-20)
- Minimum hides folk3-5. buildOpenWorld: noise colour patches, extra scatter passes.

## v0.17 (2026-12-20) bold toon
- models.js grad(): 3-band Nearest ramp. main.js CustomToneMapping = ACES + saturation 1.25 + contrast 1.07.

## v0.18 (2026-12-20)
- models.js upperOnly gesture clips, layered gesture action. main.js: w.down knockout, hurtPlayer/faintPlayer, inv/addItem/useItem, PICKS, wells, VAULTS/guards, Odo shop, ROUTES walkers. world/thornwood/ashveil put(): default colliders. girl3 re-made (Tripo).

## v0.18.1 (2026-12-20)
- wild wind.atPlayer targeting; dash hits hero. monkey.py random test: 0 errors.

## v0.18.2 (2026-12-20)
- world.setSkyRadius(camera.far*0.92); daySky/coastFog bluer; freshState time 10.

## v0.18.3 (2026-12-20)
- disengage engaged wild beyond 28 m (non-boss).

## v0.18.4 (2026-12-20)
- coastHeight inland floor; collider camR for trees; SFX step/bird.

## v0.18.5 (2026-12-20)
- minimap.js: world painted once (4 m/px), 90 m radius view, 10 updates/s.

## v0.18.6 (2026-12-20)
- buildOpenWorld: waterMaterial with per-region depth texture.

## v0.19 (2026-12-20)
- makeRadiant, FEATS/feat(), updateEvents shower; sky depthTest off, renderOrder -1000, background blue.

## v0.20 (2026-12-21)
- skipCutscene/cutSkip + UI.setSkip; player.rollT roll; finisher(); comp.mood/moodFx.

## v0.21 (2026-12-21)
- Arena (ARENA, BRACKETS, arenaTalk/arenaNext/arenaYields, trainer 'arena:'), weekly reset via week().
- Riding: riding flag, toggleRide (V / item bar button), rideCanCross for tide water and forge lava, speed x1.75, Kin follows under the hero.
- Fishing (FISH_SPOTS, startFishing/updateFishing/reelIn), cooking menu at camps (cookMenu), new items fish (J) and treat (K), treatT buff.
- Kin races (RACES, startRace/updateRace, gold rings). Rival Kael (RIVAL, rivalCheck within 12 m, rivalMeet/rivalNext/rivalYields, trainer 'rival:').
- All new texts EN/FR. Test f58.py: ride, fishing, arena menu checked; no page errors.

## v0.22 (2026-12-21)
- Tether Burst: updateBurst/tetherBurst, burstNext x1.7 on the next hitWild (key B, item bar button).
- Dungeons: world.js PADS (flat floors at x 1200/1300, z -400); DUNGEONS, buildCaveMouth/buildCave, enterCave/leaveCave, puzzles (push stone, braziers need a Forge Kin), dgnBoss (trainer 'dgn:', elite, scale 1.5), dgnYields, openCaveChest; camera kept inside the dome; hemisphere light while inside; save stores the cave mouth position.
- Night: isNight(), NIGHT_ONLY species, nightKin() pool, loreN_* lines, night lore glow and +1 shard.
- Kin Dex Lineage sets: setOf/checkSets, sets row in the Dex.
- Test d911.py: cave entry, stone puzzle, guardian spawn; monkey 0 errors.

## v0.23 (2026-12-21)
- models/tripo/people boy1-3, girl1-3 re-exported from Tripo with 10 clips: idle, walk, run, wave, cheer + sit, hit_to_body_01, fall, cast_a_spell, pitch_baseball (presets retargeted on the rigged models).
- models.js tripoHuman: userData.act(clip, dur) full-body one-shots (clamped), userData.pose held pose ('sit'), userData.has(clip).
- main.js heroAct(): hurt, faint (fall, then fade), riding pose (seat offset 0.62), Tether Burst / Strike / finisher / brazier cast, fishing throw, cheer on catch and cave chest.

## v0.24 (2026-12-21)
- 'ultra' quality: pixel ratio min(dpr, 2), VIS_D 110, camera.far 290, bloom 0.5, SMAAPass (vendored SMAAPass.js + shaders/SMAAShader.js), exposure 1.05; world.setQuality: grass 100%, shadow map 4096 over 110 m, fog 270/120.
- LEVELS now ends with 'ultra'; auto quality can step up to it. Settings: Ultra choice; EN/FR labels.

## v0.24.1 (2026-12-21)
- dgnBoss scale 1.5 -> 2.3. New 1080p Ultra trailer (not in the repo).

## v0.25 (2026-12-21)
- Caves: caveFloor() height (PADS.fn), vertex-coloured floor grid and displaced dome, stalactites/stalagmites/crystals/pools, D.cols colliders, cave fog and dimmed sun/hemi (world.sun/world.hemi getters), custom brazier bowls.
- Collisions: models.js propShape/propColliders (rows of circles for long props) used by world, thornwood, ashveil; docks -> DECKS (walkable, height = deck top).
- Motion: player.vel acceleration, place() turn rate 9 + lean, easeMotion() wraps buildHuman/buildKin anim speed, people blends 0.35 s.
- Riding: straddle (thighs rotated outward in world space), seat height from pelvis, Kin scale x1.4 while ridden.
- BENCHES/addBench, sitting villagers folksit1-3, 'sit' interaction (sitDown EN/FR).

## v0.26 (2026-12-22)
- RIDE_STYLE + rideConfig(): style per species (shoulders/back/serpent/fly), fit scale, seat offset, lean, leg spread; seat height from raycast relative to the Kin; flying Kin hover 1.1 m.
- updateBodies(): bodyR() measured once, separate() between hero, partner and wild Kin.
- models.js: sitHold() picks the seated frame with the lowest hands; held poses get breathing, head look, arm and leg motion.
- People glbs re-encoded with gltf-transform (1024 textures, meshopt). Optional frame profiler: window.__prof.

## v0.27 (2026-12-22)
- models.js reachArms()/hasArms(): two-bone aim of Upperarm then Forearm at a world point.
- main.js rideHolds(): hero rideHold (grip ray ahead of the seat), mount rideHold (rider's shins); both run at the end of the riding update after updateMatrixWorld.
- Shoulder seat from side probes (±0.28 of body width); shoulder fit 1.95 m; fawnroot -> shoulders. __pb exposes THREE and reachArms for tests.

## v0.27.1 (2026-12-22)
- startRace snaps rings to roadCenter / xroadCenter. __pb exposes engage for trailer scripts.

## v0.28 (2026-12-22)
- Heroes boy1-3, girl1-3 re-exported with standing_relax and look_around (Tripo task ids: tasks.txt hanim4), textures 1024 + meshopt.
- models.js tripoHuman: weight-driven mixing (W/TW), locomotion blend by speed, walk/run phase sync, act() blends one-shots and ignores repeats, look-around idle, seatBody() procedural sitting (thigh/calf rotation in world space, body drop to a 0.58 m pelvis, hands to thighs via reachArms).
- main.js: attackMotion() for wild Kin (gather, lunge/slam/recoil, knockback), partner lunge offset, partner spacing in updateBodies, turn lean skipped for downed Kin.

## v0.28.1 (2026-12-22)
- Studio intro auto-starts (setTimeout go), tapstart text removed; SFX.start on first pointer/key; Electron autoplayPolicy no-user-gesture-required.
- voice.js voiceOn() returns false; read-aloud toggle removed from settings.

## v0.28.2 (2026-12-22)
- i18n rivalNext; cave entry toast when engaged; input 'moveTap' pressed action stands up from benches; ride seat eases up from the ground.
- New test bots: bot.py, bot3.py (arena), bot4.py (cave).

## v0.28.3 (2026-12-22): tester fixes
- Phones: item buttons (berry, potion, ore, fish, treat, ride, burst) now take taps (`#hud` let every tap through); all stay on screen upright and sideways; prompt, tether bar and enemy bar no longer sit under other buttons
- Kin Dex opens again (`AWAKEN_NAMES` was not imported); New Game asks before erasing a save
- Fainting in a cave really takes you out; arena and Kael fights end when you are knocked out (`dropRuns`); late hits after your Kin faints no longer raise errors; the Chain soldier can't spawn a second Kin; wild heals never lower health
- Race timer shows; right message when you are knocked out; missing Kael text; potions and fish are not used at full health; two actions can't share a key
- Loading text shows above the studio intro; a message instead of a black screen when 3D is missing or the start fails
- Visuals: sky centred on the camera (no blue hole), no shadows without a body, elites keep their size, boss camera looks higher and further, partner stands beside the hero, brighter night and Ashveil, attack bar stays centred, band behind messages
## v0.29 (2026-12-22)
- buildArena(), ARENA_C/ARENA_R/ARENA_DIR; fxUpd per-frame list; raceGate(); fishGear(); burstZone; bench slats; camp pot.
- world.js addDeck: ray-measured plank height, sunken piers raised; separate() checks walkable.

## v0.30 — 2026-12-23: save slots and project audit

**Saves** (`js/save.js`)
- Three save slots. New Game asks for a slot (a used slot needs a second tap to erase); Load Game lists each slot with hero name, partner, level, team size and date, with Load and Delete (second tap to delete)
- Every save is read back after writing. The previous good save is kept as a backup; a damaged save is never copied over the backup
- On load, bad values are repaired (levels, trust, stage, time, position, missing parts); if the save cannot be read the backup is loaded and a message says so
- The 0.29 save (`pb_save_v2`) moves into slot 1 once and stays untouched
- A message appears when the browser storage is full or blocked

**Project**
- `development/`: audit, architecture, design reference (Story Bible summary), feature matrix, roadmap, iteration log, bug list, tests, performance, languages, assets, release notes, next iteration
- `tests/`: save tests and an English/French text check in Node, and the main browser tests

**Checked**: save tests 19/19, slot screen test in the browser (migration, damaged save, delete) at phone and desktop size, random-input test ERRORS 0, 486 texts in both languages, coast 37.7 FPS at Minimum (software 3D)

## v0.31 — 2026-12-23: text size and high contrast

- Settings has a Display tab: Text size (Normal, Large, Extra large) and High contrast. Saved with the other settings and applied at once
- Every font size in `css/style.css` follows one value (`--ts`); high contrast is the `hc` class on the page: black and white panels, yellow edges, no faded text shadows
- Phones: joystick, action, move and item buttons keep their size; the party card widens with the text and stays on one line; in landscape the item column moves right of the card
- Test `tests/browser/display.py` (set `PB_TOUCH=1` for phone sizes)

**Checked**: 3 sizes with and without contrast on desktop, portrait phone and landscape phone, no text overflow; random-input test ERRORS 0; save tests 19/19; 492 texts in both languages

## v0.32 — 2026-12-23: failure screens

- `index.html`: start-up failure shows a message and a Reload button in the saved language; the main script tag reports a file that could not load (before, this left the loading text forever); a note with Reload appears after 90 s of loading; a missing picture or sound no longer counts as a failure
- `js/main.js`: when the browser drops the 3D context the game saves and shows the Reload screen
- `js/models.js`: each model file that fails is logged in `LOAD_FAILS` and the console; the fallback shape is used
- Test `tests/browser/failsafe.py`

**Checked**: missing rigged model (game plays with the fallback), 3D context lost (screen shown, slot saved), missing script (screen shown, Reload works); random-input test ERRORS 0

## v0.33 — 2026-12-23: controller support

- `js/gamepad.js`, polled each frame from `main.js`. Play: left stick moves (fully pushed or L3 runs), right stick turns the camera, buttons send their keyboard keys (A Enter, B dodge, X Y LB RB moves 1-4, LT call back, RT Tether Strike, R3 Echo, Start menu, Select ride, D-pad H G B J)
- Screens with buttons: yellow focus ring, D-pad or stick picks the nearest button in that direction, A presses, left and right move sliders, B presses Back or Close, Start sends Escape; a new screen starts on its first button
- Settings > Controls lists the controller buttons (English and French)
- Test `tests/browser/pad.py` with a simulated controller

**Checked**: menus, walking, camera, buttons, pause menu open and close with the simulated controller; random-input test ERRORS 0; 493 texts in both languages

## v0.34 — 2026-12-24: jump

- Jump on C (in the key list, rebindable), a Jump touch button (Call back is now a single-width button beside it), L3 on a controller; controller run is the fully pushed stick
- `main.js`: jump arc about 1 m (rise 17, fall 22 m/s²), shadow stays on the ground, landing dip with a step sound and dust ring; no jump while riding, sitting or in dialogue
- `models.js`: `tuckBody` bends thighs and shins in the air, using the leg-direction check shared with the seated pose
- Stage 1 pass check run and recorded in `development/ITERATION_LOG.md`
- Test `tests/browser/jump.py`

**Checked**: peak 1.05 m and landing, tuck at the top, running jump, blocked while riding; random-input ERRORS 0; failure, slot and controller tests pass; 495 texts in both languages

## v0.35 — 2026-12-24: wading and swimming

- `main.js`: `heroWater` lets the hero enter water down to 2.2 m below the water line (deeper stays closed; riding still uses its own rule); wading 0.65 times speed, swimming 0.55 (0.42 running); splash rings drawn on the surface (`ringFx` takes an optional height)
- Swimming: the body leans forward 1.1 rad while moving (0.22 treading), feet set so the head is about 0.3 m above the surface; walk clip slowed; no jump or roll in water deeper than 0.5 m
- `models.js`: the lean is applied to the inner model group, so it turns with the hero
- Fixed: the strip right at the waterline blocked the hero
- Test `tests/browser/swim.py`

**Checked**: swim on, depth limit 2.2 m held, no jump while swimming, back to shore; random-input ERRORS 0; jump and cave tests pass

## v0.36 — 2026-12-24: graphics, animation and story pass

- Colour: Medium and above never got the game's colour curve (three's OutputPass leaves out CustomToneMapping), so highlights burned to white. `vendor/three` OutputPass and OutputShader now support it (two marked lines each); one softer curve is used on every level. Road and new-land ground colours were set in the wrong colour space (far too pale); the prop rim light had a sign error (flat orange wash); cross roads now receive shadows
- Light and life (`LIGHTFX` in `models.js`): drifting cloud shadows, sun-side rim light on people and Kin, trees and bushes bend in the wind (`sway` attribute made in `bake.js`), grass and flowers on the roads and new lands, grass bends away from characters, soft light shafts in the Thornwood
- Animation: `borrowClips` converts the hero's walk, relaxed stand, look and cast clips to the 15 villagers and story characters at load (no Tripo credits). People turn their heads to look, hold their heads up, and gesture while speaking. Kin with only a walk clip now stand naturally, look about and move their tails
- Conversations: over-the-shoulder camera on the speaker, cut to the hero for choices, partner steps aside, HUD and touch buttons hide; text types by the clock with short breaths
- Story: act title cards; the Thornwood and Ashveil opening scenes now also play when you walk in; the Story Bible's Act 1 hook (masked Choir member, "Go home, little one") is in the game; Voss's past matches the Bible; the end of Chapter 2 points to the Shrieking Peaks; Elara's journal uses the player's own name; "Pacte" everywhere in French
- Fixed: characters who should be hidden were drawn in a T-pose
- Test `tests/browser/looks.py`

## v0.37 — 2026-12-25: creations from My workplace

- `js/creations.js` reads `models/workplace/list.json` at the start. A **thing** stands still and is solid, a **friend** walks about and looks at you, an **enemy** is a wild creature with the moves and strength of its place. It is beaten at 0 health, returns after 45 s, and cannot be bonded with or enter the Kin Dex
- `models/workplace/places.json` lists 12 places. Places marked `safe` take no enemies
- Models face +Z, clips are named idle, walk, run, slash, hurt. A missing file is skipped
- `window.__try = { name }` starts a game beside that creation, for the Try it button in My workplace
- Test `tests/browser/creations.py` (needs three test models in the list, see its first line)

**Checked**: enemy fights, falls and leaves; friend walks; thing is solid; empty list changes nothing

## v0.38 — 2026-12-25: open country, Kin that fight by themselves, Kin Index

- World (`world.js`): `wildHeight` replaces the road valleys. The roads are paths through 240 m wide open country, and 160 m wide east and west of the Thornwood, that melts into every region; no walk limits except the sea. `buildWilds`: groves, six ruins, five camps, one sea; 12 new Kin areas, 8 chests. About 22 ha can be reached on foot. Camps are found by walking up to them; any camp fire can take you to a found camp
- Combat (`autoFight` in `main.js`): the partner picks moves by distance, Lineage, its health and the enemy's wind-up, dodges more often with more trust, and calls the Echo. Setting in Controls (on by default); 1-4 still give an order. Bosses have 2.6 times the health, other Kin 1.25 times
- Kin Index: a page per creature (home, stats, moves, goals), mastery reward, Achievements tab with stars
- Sizes (`SIZE` in `models.js`): trees, houses, lighthouse, lamps, braziers, boats, walls set against the 1.75 m hero; colliders follow; shorter grass; real flowers instead of balls; Bastion is larger
- Animation: steps matched to ground speed (hero 4.6 and 7.6 m/s), front crawl and treading water, curled roll round the body's middle, jump with arm swing and landing bend, wave, talking hands
- Fixed: partial arm reaches were cancelled by a maths slip (seated hands, riding grip, talking); the roll went under the ground; rival Kael blocked Corin's fight; a berry bush beside Tavi took the talk button; villagers walked through water; benches and chests inside props
- Tests: `story.py` (New Game to the end of Chapter 2), `auto.py`, `roam.py`, `strips.py`
- Owner's decision: the game is for PC. Touch controls stay in the code but are no longer developed or tested

## v0.39.0 — 2026-12-25: graphics for real graphics cards, touch version removed

- Auto looks at the graphics card before the world is built: separate NVIDIA, Radeon RX/Pro or Intel Arc cards start on Ultra (it steps down below 48 FPS), built-in laptop chips on Low, no card on Minimum as before. Settings > Graphics shows what was found
- `js/cine.js`, High and Ultra: contact shadows (violet, from the depth), sun rays, soft background while talking. Ultra: the world mirrored in the sea and lakes, sun glitter on the water
- Ultra also: 4-sample edges, view to 430 m, people and Kin to 150 m, shadows to 64 m that stay still while you walk, sharp textures at a slant, 1.6 times more grass on PCs with a card
- All levels: water is dark at night, open country is brighter, cave rock has texture and smooth glowing veins, the puzzle block is carved stone
- Removed: joystick, touch buttons, touch camera and their styles and texts
- Tests: `ultra.py` pictures with `pb_force_gpu` in software 3D. Not tested on a real graphics card: its frame rate is unknown

## v0.40.0 — 2026-12-25: caves rebuilt

- `js/cave.js` dresses both caves; the puzzle, boss and chest code stays in `main.js`. The room went from 13 to 18 m and the camera starts lower, so the cave is seen and not only its floor
- Stonecrown Hollow: waterfall and pool, glowing mushrooms, glow-worm threads, blue and violet crystals. Ash cave: lava fall, embers, lava rock, amber crystals, basalt floor
- Both: stepped rock walls, six columns from floor to roof, stalactites, a paved ring with faint runes and a path, ruined pillars, monoliths, a shaft of light, daylight in the way out
- Light on the rock is painted into the geometry. Minimum and Low use a lighter copy: the paving is drawn once into a picture, simpler rocks, light per corner. It is chosen when the cave is first entered
- The camera now avoids cave columns
- Test: `cave.py`

## v0.41.0 — 2026-12-25: hero attacks and items

- Hero: throws Tether light. X or a click in a fight (or on a wild Kin): right hand, left hand, both hands. Hold X or the button for a strong shot that stops the target for a moment and breaks a wind-up. Weaker than the Kin's moves; it cannot hit calm Kin or quiet herds. Poses in `models.js` (`userData.strike`), rules in `main.js` (`heroStrike`, `updateHero`)
- Effects in `fx.js` for hero and Kin: `blade` (sweeping arc, three cuts for clawed Kin), `ribbon` (behind anything thrown), `scorch` (ground bursts), a star flash where a blow lands
- Items in `js/items.js`: 18 items with their pictures, 12 recipes. Bag and Craft tabs in the menu; crafting only within 5 m of a camp fire. Quick keys H G J K L are chosen in the bag
- New: ember bomb, Tether net, ward and gale tonics, 3 hero gear and 3 Kin charms (one worn each). Kin leave thread and a material of their Lineage; new herb and ember plants to gather
- Controller: X is now the hero's attack (it was Kin move 1)
- Test: `items.py`

## v0.42.0 — 2026-12-26: recorded sounds

- 53 sounds, 6 nature loops and 3 music tracks made with ElevenLabs on the owner's account (2,410 credits), cut, trimmed and brought to one level
- `js/audio.js`: `play(name)` uses the recorded file with a small pitch change each time; the old live sound is the fallback. `kin(species, distance)` is a Kin's voice: when a fight starts, now and then with its attacks, when it is beaten, fed or ridden, and wild Kin calling nearby. `place(track, nature)` sets the music and nature of a place. A limiter stops many loud sounds from crackling
- `soundPlace` in `main.js` chooses by region, day or night, rain and caves
- Test: `sound.py`

## v0.43.0 — 2026-12-26: free movement and living Kin

- Walls: rocks of the north gate left their solids behind on the main road, one stone was buried under a cave mouth. Both fixed. `slideMove` turns a blocked step along the edge of water, lava and slopes instead of stopping it. The hero swims in any depth. Solids know their height (`top`), so a jump clears low ones and they never block the camera
- Kin bodies (`models.js`): each blow is gather, hit, settle (`userData.atk`, set by `startAtk` in `main.js`), different for bite, charge, shot and slam. `rigFacts` measures step speed, how far a walk clip sinks and the hit moment. Standing Kin sniff, look round and shake. Hits push them into a spring. Kin speed up, slow down and turn gradually. Shots leave when the head comes forward
- Way to go: arrow with distance (`updateMark`), also while you still have to bond; T changes it to camps, chests or wind springs. The trail follows the road when the goal is far
- Wind springs (20) throw you up, the wing opens; hold the jump key after a jump off a hill to glide. Hot air over lava lifts you
- Levels: a won battle pays when the wild Kin is calmed or driven off (before, only a bond or a knockout paid). Partner 100%, Echo 60%, others 35%. Each win makes the partner 1% stronger, up to 30%
- Camps: send up to three Kin to work from the camp fire menu; they gather by Lineage while you play. The partner gathers plants and ore near you
- Tests: `walls.py`, `kinstrips.py`, `roam43.py`

## v0.44.0 — 2026-12-26: taming, giants and sizes

- The owner chose: climb on and hold on, sneak and surprise, each Kin its own way, giant Kin you can tame, sizes from tiny to giant
- `js/tame.js`: ways are climb (size 1.45 and up), chase, quiet, stand and food (`wayOf`). Rings stay for the story, trainers, Hollow Kin and when you have no gift. `__pbAutoBond` skips the ways in the story test; `__pbTameReal` plays them
- Sneaking: Z, slow and low. Kin notice you in front, not behind (`w.notice`). Close and unseen: E surprises it
- Sizes: `k.size` 0.58 to 1.85 for wild Kin, saved, changes health, attack and speed (`sizeStats`); reach grows with the body (`wide`)
- `GIANTS` in `main.js`: seven stone circles on the flattest open ground near a wanted place, kept in `state.giants` ('mine', or the time it was driven off; back after ten minutes). T can point to the nearest one
- Tests: `tame.py`
