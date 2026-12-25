# Feature matrix

Status: **Done** works and was tested · **Partial** exists but incomplete · **Missing** not built · **Conflict** the directive and the owner's decisions disagree.
Test: the test that last checked it (see `TESTING_STRATEGY.md`), or `none`.
Last full check: 2026-12-23 on v0.29.0.

## A. Core engine

| Feature | Status | Test | Notes |
|---|---|---|---|
| Initialization, game loop | Done | monkey | |
| Scene / state management | Partial | ui1 | phases in one variable, no separate scene objects |
| Rendering pipeline, quality levels, Auto quality | Done | perfa | Minimum to Ultra |
| Camera | Done | nat, hero | collision with trees, auto-follow |
| Input (keys, mouse, touch, rebinding, controller) | Done | ui1, pad | |
| Physics and collision | Done | pier, cave2 | circles; long props get rows |
| Animation management | Done | loco | weight blending |
| Asset loading, loading messages | Done | err | |
| Resource disposal | Partial | none | not audited |
| Event system | Missing | none | direct calls |
| Save system | Done | save_test, slots | 3 slots, backup, repair, migration (0.30) |
| Error recovery | Done | failsafe | start-up failure, slow load, 3D context lost, missing models (0.32) |
| Audio management | Done | none | not checked by ear |
| Performance monitoring | Done | prof_coast | `window.__prof` |

## B. Player

| Feature | Status | Test | Notes |
|---|---|---|---|
| Gender, looks (6), creator | Done | ui1 | hair and outfit not separate options |
| Walk, run, sprint, acceleration | Done | loco | |
| Jump | Done | jump | rig-posed tuck, no clip yet (0.34) |
| Dodge roll | Done | monkey | |
| Swim, wade | Done | swim | near shore to 2.2 m depth (0.35) |
| Climb | Missing | none | no climbable places in the current regions |
| Interaction prompts | Done | bot | |
| Damage, knockback, recovery, faint | Done | bot | |
| Riding (per creature), sitting | Done | ride3, bench | |

## C. World

| Feature | Status | Test | Notes |
|---|---|---|---|
| Drowned Coast, Brinehollow | Done | tour | |
| Thornwood | Done | s20 | |
| Ashveil Wastes | Done | s21 | |
| Shrieking Peaks | Missing | none | |
| Sunspire Highlands | Missing | none | |
| Gloamfen | Missing | none | |
| Central Rift | Missing | none | |
| Stonecrown Highlands, Mirrormere | Conflict | road | not in the Story Bible; owner to decide |
| Caves with puzzles | Done | bot4 | 2 caves |
| Day and night, rain | Done | none | |
| NPC populations, benches | Done | bench | |
| Roads, region transitions | Done | road | |
| Fast travel | Partial | none | camps only respawn |
| Collectibles, chests, vaults | Done | items | |

## D. Kin

| Feature | Status | Test | Notes |
|---|---|---|---|
| Database (17 species), stats, Lineages | Done | none | data checks to add |
| Personalities, moods | Partial | none | moods; no per-Kin personality data |
| Locomotion animation | Done | none | 4-legged Kin have walk only |
| Attack, hit, knockout motion | Done | dbg_fight | |
| Victory, resting animations | Partial | none | cheer mood only |
| Awakening Calm / Fury | Done | none | needs a test |
| Night-only Kin | Done | none | |
| Grimfang, Wisp (Bible story Kin) | Missing | none | |

## E. Combat

| Feature | Status | Test | Notes |
|---|---|---|---|
| Real-time combat, 4 moves, cooldowns | Done | monkey | |
| Lineage multiplier 1.5 / 0.67 | Done | none | needs a unit test |
| Critical hits | Missing | none | |
| Status effects | Missing | none | |
| Tether meter, Tether Strike, Tether Burst | Done | look | |
| Echo every 18 s | Done | none | needs a test |
| Party of 3, auto replacement on faint | Partial | none | to verify |
| Enemy telegraphs | Done | none | wind-up |
| Bosses: Sylvara, Kharnox | Done | s20, s21 | |
| Bosses: Vael, Solvane, Umbriel, Thalassor, Crane | Missing | none | |
| Arena, rival | Done | bot3 | |

## F–H. Bonding, Chaining, Hollow

| Feature | Status | Test | Notes |
|---|---|---|---|
| Calm, bond | Done | bot | |
| Resonance (food, protection, rhythm) | Partial | none | to inspect |
| Trust growth and unlocks | Partial | none | |
| Bond rejection | Missing | none | |
| Chain crystals for the player | Missing | none | Bible: later in the game |
| Enemy Chained Kin, freeing them | Done | s20 | |
| Hollow Kin, purification | Partial | s19 | quiet healing scene to check |

## I. Progression

| Feature | Status | Test | Notes |
|---|---|---|---|
| XP, levels | Done | none | |
| Primal Shards | Done | items | Bible: 8 hidden Drowned Coast Shards, to verify |
| Inventory (berry, potion, ore, fish, treat) | Done | items | |
| Kin Dex and Lineage sets | Done | none | |

## J. Story

| Feature | Status | Test | Notes |
|---|---|---|---|
| Act 1 | Done | s19, s20 | |
| Act 2 (Ashveil part) | Partial | s21 | Shrieking Peaks half missing |
| Act 3, Act 4 | Missing | none | |
| Choices recorded | Partial | none | sylvara, corin, tavi, voss, kharnox, chain, scout, why |
| Four endings | Missing | none | |
| Side quests | Partial | none | |

## K. Interface

| Feature | Status | Test | Notes |
|---|---|---|---|
| Main menu, creator, starter pick | Done | ui1 | |
| HUD, minimap, objective trail | Done | hud | |
| Inventory bar, Kin Dex | Done | items | |
| Quest journal | Partial | none | objective line only |
| Save slots, load screen | Done | slots | 0.30 |
| Pause menu, settings | Done | ui1 | |
| Game over, victory, credits | Missing | none | faint respawns at camp |

## L–M. Audio and graphics

| Feature | Status | Test | Notes |
|---|---|---|---|
| Music (town, wild, battle), sounds | Done | none | no boss or region-specific themes |
| Cel shading | Done | none | |
| Outlines | Conflict | none | the owner asked for no outlines; kept off |
| Particles, Lineage effects, weather | Done | none | |

## N–O. Platforms, language, accessibility

| Feature | Status | Test | Notes |
|---|---|---|---|
| Desktop browser, Windows app | Done | release | |
| Phone controls | Done | tester pass | no real phone test yet |
| Controller | Done | pad | standard layout, menus with focus ring (0.33); not tried on a real pad |
| English and French | Done | i18n check | dynamic keys checked by prefix |
| Text scaling | Done | display | 3 sizes (0.31) |
| Colour accessibility | Partial | display | high contrast (0.31); no colour-blind palettes yet |
| Input remapping, audio volumes, camera sensitivity | Done | ui1 | |
