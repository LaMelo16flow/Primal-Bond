# Primal Bond — Dev log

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
